import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker, { cleanEmail } from '../worker.mjs';

const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('../migrations/0001_create_leads.sql',import.meta.url),'utf8'));
const dbBinding = {
  prepare(sql){
    return {bind(...args){
      return {
        async first(){return db.prepare(sql).get(...args)??null;},
        async run(){return db.prepare(sql).run(...args);}
      };
    },async all(){return {results:db.prepare(sql).all()};}};
  }
};
const sent = [];
let failEmail=false;
const env={
  LEADS_DB:dbBinding,
  EMAIL:{async send(message){if(failEmail)throw Error('simulated email failure');sent.push(message);}},
  LEAD_NOTIFICATION_TO:'sushiairways2016@gmail.com',
  LEAD_NOTIFICATION_FROM:'leads@sushiairways.com',
  TURNSTILE_SECRET:'test-secret',
  TURNSTILE_SITE_KEY:'test-public-sitekey',
  ASSETS:{fetch:()=>new Response('static')}
};
const originalFetch=globalThis.fetch;
globalThis.fetch=async(url,options)=>{
  assert.equal(url,'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.equal(options.body.get('secret'),'test-secret');
  return Response.json({success:options.body.get('response')==='good',hostname:'sushiairways.example',action:'newsletter_signup'});
};
const base='https://sushiairways.example';
const pending=[];
const ctx={waitUntil(p){pending.push(p);}};
async function settle(){await Promise.all(pending.splice(0));}
async function post(data,origin=base){
  const res=await worker.fetch(new Request(base+'/api/leads/subscribe',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(data)}),env,ctx);
  await settle();
  return res;
}
try {
  assert.equal(cleanEmail('  Demo@Example.com '),'demo@example.com');
  assert.equal(cleanEmail('bad-address'),null);
  const missing=await worker.fetch(new Request(base+'/api/leads/status'),{},ctx);
  assert.deepEqual(await missing.json(),{enabled:false});
  const ready=await worker.fetch(new Request(base+'/api/leads/status'),env,ctx);
  assert.deepEqual(await ready.json(),{enabled:true,turnstileSiteKey:'test-public-sitekey'});
  assert.equal((await post({email:'demo@example.com',consent:false,token:'good'})).status,400);
  assert.equal((await post({email:'demo@example.com',consent:true,token:'good'},'https://other.example')).status,403);
  assert.equal((await post({email:'demo@example.com',consent:true,token:'bad'})).status,400);
  assert.equal((await post({email:'Demo@example.com',consent:true,token:'good'})).status,200);
  assert.equal(sent.length,1);
  assert.equal(sent[0].to,'sushiairways2016@gmail.com');
  assert.match(sent[0].text,/demo@example.com/);
  assert.equal(db.prepare('SELECT count(*) AS n FROM email_leads').get().n,1);
  assert.equal(db.prepare('SELECT notification_status AS s FROM email_leads').get().s,'sent');
  assert.equal((await post({email:'demo@example.com',consent:true,token:'good'})).status,200);
  assert.equal(sent.length,1);
  failEmail=true;
  assert.equal((await post({email:'retry@example.com',consent:true,token:'good'})).status,200);
  assert.equal(db.prepare("SELECT notification_status AS s FROM email_leads WHERE email='retry@example.com'").get().s,'failed');
  failEmail=false;
  await worker.scheduled({},env,ctx);await settle();
  assert.equal(sent.length,2);
  assert.equal(db.prepare("SELECT notification_status AS s FROM email_leads WHERE email='retry@example.com'").get().s,'sent');
  const noPublicList=await worker.fetch(new Request(base+'/api/leads'),env,ctx);
  assert.equal(noPublicList.status,404);
  console.log('Passed: consent, origin, Turnstile, email validation, private D1 storage, deduplication, recipient, notification retry and absence of public list.');
} finally {globalThis.fetch=originalFetch;db.close();}
