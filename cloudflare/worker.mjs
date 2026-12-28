const CONSENT_VERSION = 'sushi-newsletter-v1';
const SOURCE = 'website_signup';
const EMAIL_RE = /^[^\s@\u0000-\u001f\u007f]+@[^\s@.]+(?:\.[^\s@.]+)+$/u;
const MAX_BODY = 8192;
const reply = (body,status=200) => new Response(JSON.stringify(body), {
  status, headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
});
function ready(env) {
  return Boolean(env.LEADS_DB && env.EMAIL && env.TURNSTILE_SECRET &&
    env.TURNSTILE_SITE_KEY && !env.TURNSTILE_SITE_KEY.startsWith('REPLACE_') &&
    env.LEAD_NOTIFICATION_FROM && env.LEAD_NOTIFICATION_TO);
}
export function cleanEmail(value) {
  if(typeof value !== 'string') return null;
  const normalized=value.trim().toLowerCase();
  return normalized.length<=254 && EMAIL_RE.test(normalized)?normalized:null;
}
async function verifyTurnstile(token,env,hostname) {
  if(typeof token!=='string'||!token||token.length>2048)return false;
  const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
    method:'POST',body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token})
  });
  const result=await response.json();
  return result.success===true && result.action==='newsletter_signup' && result.hostname===hostname;
}
export async function notifyLead(env,id) {
  // Claim a pending/failed row atomically; duplicates never create new email notifications.
  const lead=await env.LEADS_DB.prepare(
    "UPDATE email_leads SET notification_status='sending', notification_attempts=notification_attempts+1 WHERE id=? AND notification_status IN ('pending','failed') AND notification_attempts<5 RETURNING email, consent_at, source, consent_version"
  ).bind(id).first();
  if(!lead)return;
  const text=[
    'New Sushi Airways email signup request',
    '',
    'Email: '+lead.email,
    'Consent recorded: '+lead.consent_at,
    'Consent version: '+lead.consent_version,
    'Source: '+lead.source,
    '',
    'The lead has been saved to your private Cloudflare D1 database.',
    'The subscriber supplied this email; ownership has not been independently verified.'
  ].join('\n');
  try {
    await env.EMAIL.send({from:env.LEAD_NOTIFICATION_FROM,to:env.LEAD_NOTIFICATION_TO,subject:'New Sushi Airways email subscriber',text});
  } catch {
    // Retry provider failures; never log customer email addresses or token values.
    await env.LEADS_DB.prepare("UPDATE email_leads SET notification_status='failed' WHERE id=? AND notification_status='sending'").bind(id).run();
    return;
  }
  // If this fails after delivery, leave 'sending' for manual reconciliation rather than re-send.
  await env.LEADS_DB.prepare("UPDATE email_leads SET notification_status='sent', notified_at=? WHERE id=? AND notification_status='sending'").bind(new Date().toISOString(),id).run();
}
async function subscribe(request,env,ctx,url) {
  if(request.method!=='POST')return reply({ok:false,message:'Method not allowed.'},405);
  if(!ready(env))return reply({ok:false,message:'Signup is temporarily unavailable.'},503);
  if(request.headers.get('Origin')!==url.origin)return reply({ok:false,message:'Invalid request origin.'},403);
  if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return reply({ok:false,message:'Invalid request format.'},415);
  if(Number(request.headers.get('Content-Length')||0)>MAX_BODY)return reply({ok:false,message:'Request too large.'},413);
  let input;
  try {
    const reader=request.body.getReader(), chunks=[];
    let size=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>MAX_BODY){await reader.cancel();return reply({ok:false,message:'Request too large.'},413);}
      chunks.push(value);
    }
    const buffer=new Uint8Array(size);
    let offset=0;
    for(const chunk of chunks){buffer.set(chunk,offset);offset+=chunk.byteLength;}
    input=JSON.parse(new TextDecoder().decode(buffer));
  } catch {return reply({ok:false,message:'Invalid signup request.'},400);}
  const email=cleanEmail(input?.email);
  if(!email||input?.consent!==true)return reply({ok:false,message:'Enter a valid email and agree to receive updates.'},400);
  try {
    if(!await verifyTurnstile(input.token,env,url.hostname))return reply({ok:false,message:'Security check expired or invalid. Please try again.'},400);
  } catch {return reply({ok:false,message:'Security check is temporarily unavailable. Please try again.'},503);}
  let record;
  try {
    const id=crypto.randomUUID();
    record=await env.LEADS_DB.prepare(
      "INSERT INTO email_leads (id,email,consent_version,consent_at,source) VALUES (?,?,?,?,?) ON CONFLICT(email) DO NOTHING RETURNING id"
    ).bind(id,email,CONSENT_VERSION,new Date().toISOString(),SOURCE).first();
  } catch {return reply({ok:false,message:'We could not save your signup. Please try again.'},503);}
  // For privacy, duplicates (including withdrawn subscribers) receive the same neutral response.
  if(record?.id)ctx.waitUntil(notifyLead(env,record.id).catch(()=>{}));
  return reply({ok:true});
}
export default {
  async fetch(request,env,ctx) {
    const url=new URL(request.url);
    if(url.pathname==='/api/leads/status' && request.method==='GET')return reply(ready(env)?{enabled:true,turnstileSiteKey:env.TURNSTILE_SITE_KEY}:{enabled:false});
    if(url.pathname==='/api/leads/subscribe')return subscribe(request,env,ctx,url);
    if(url.pathname.startsWith('/api/'))return reply({ok:false,message:'Not found.'},404);
    return env.ASSETS.fetch(request);
  },
  async scheduled(_event,env,ctx) {
    if(!ready(env))return;
    const batch=await env.LEADS_DB.prepare("SELECT id FROM email_leads WHERE notification_status IN ('pending','failed') AND notification_attempts<5 ORDER BY consent_at LIMIT 20").all();
    ctx.waitUntil(Promise.allSettled(batch.results.map(row=>notifyLead(env,row.id))));
  }
};
