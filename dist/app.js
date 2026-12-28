const panel=document.querySelector('#menu-panel'),tabs=[...document.querySelectorAll('[role="tab"]')];
const categories=[...document.querySelectorAll('[data-menu-category]')], search=document.querySelector('#menu-search'),select=document.querySelector('#menu-category'),clear=document.querySelector('#clear-search'),status=document.querySelector('#menu-status'),highlights=document.querySelector('#menu-highlights'),fullAction=document.querySelector('#full-menu-action'),empty=document.querySelector('#menu-empty');
let active='highlights';
function updateMenu(key=active,focus=false){
  active=key;
  const query=search.value.trim().toLowerCase(),terms=query.split(/\s+/).filter(Boolean),searching=terms.length>0;
  const tab=tabs.find(t=>t.dataset.filter===key);
  tabs.forEach(t=>{t.setAttribute('aria-selected',String(t===tab));t.tabIndex=t===tab?0:-1});
  panel.setAttribute('aria-labelledby',tab.id);select.value=key;clear.hidden=!search.value;
  document.querySelector('label[for="menu-search"]').textContent=key==='bar'?'Search the alcoholic beverage menu':'Search the dining menu';
  search.placeholder=key==='bar'?'Try sake, wine or cocktails':'Try salmon, donburi or gyoza';
  const emptyAction=empty.querySelector('[data-category]');
  emptyAction.dataset.category=key==='bar'?'bar':'all';
  emptyAction.textContent=key==='bar'?'View alcoholic beverage menu':'View dining menu';
  highlights.hidden=key!=='highlights'||searching;fullAction.hidden=highlights.hidden;
  let visibleCount=0;
  categories.forEach(c=>{
    let count=0;
    const eligible=(key==='all'&&c.dataset.menuCategory!=='bar')||key===c.dataset.menuCategory;
    c.querySelectorAll('.dish-group').forEach(g=>{
      let matches=0;
      g.querySelectorAll('.dish-row').forEach(row=>{
        const haystack=(row.textContent+' '+g.querySelector('h4').textContent).toLowerCase();
        const match=eligible&&terms.every(term=>haystack.includes(term));
        row.hidden=!match;if(match)matches++;
      });
      g.hidden=matches===0;count+=matches;
    });
    c.hidden=count===0;visibleCount+=count;
  });
  empty.hidden=highlights.hidden?visibleCount!==0:true;
  status.textContent=highlights.hidden?(visibleCount+' menu '+(visibleCount===1?'item':'items')+(searching?' matching your search':'')):'';
  if(focus){if(tab.getClientRects().length){tab.focus();tab.scrollIntoView({block:'nearest',inline:'nearest'});}else{select.focus();}}
}
function chooseMenu(key,focus=false){search.value='';updateMenu(key,focus);}
tabs.forEach((tab,i)=>{tab.addEventListener('click',()=>chooseMenu(tab.dataset.filter));tab.addEventListener('keydown',e=>{let n=i;if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i-1+tabs.length)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();chooseMenu(tabs[n].dataset.filter,true);})});
select.addEventListener('change',()=>chooseMenu(select.value));
search.addEventListener('input',()=>updateMenu(active==='bar'?'bar':search.value.trim()?'all':active));
clear.addEventListener('click',()=>{search.value='';updateMenu(active==='bar'?'bar':'all');search.focus();});
panel.addEventListener('click',e=>{const btn=e.target.closest('[data-category]');if(btn)chooseMenu(btn.dataset.category,true);});
function applyMenuRoute(){
  if(location.hash==='#dining-menu')chooseMenu('all');
  else if(location.hash==='#omakase-menu')chooseMenu('omakase');
  else if(location.hash==='#alcohol-menu')chooseMenu('bar');
  else if(location.hash==='#menu')chooseMenu('highlights');
}
updateMenu('highlights');applyMenuRoute();
window.addEventListener('hashchange',applyMenuRoute);
document.querySelectorAll('[data-menu-route]').forEach(link=>link.addEventListener('click',()=>{
  chooseMenu(link.dataset.menuRoute);
  // Same-hash links must still reset the catalogue if the visitor browsed elsewhere.
}));
const navToggle=document.querySelector('.nav-toggle'),nav=document.querySelector('#navlinks');
const menuNav=document.querySelector('#menu-nav'),menuTrigger=document.querySelector('#menu-nav-trigger'),menuLinks=document.querySelector('#menu-nav-links');
function closeMenuNav(){menuLinks.hidden=true;menuTrigger.setAttribute('aria-expanded','false');}
function closeNav(){nav.classList.remove('open');navToggle.setAttribute('aria-expanded','false');navToggle.setAttribute('aria-label','Open menu');closeMenuNav();}
menuTrigger.addEventListener('click',()=>{const open=menuLinks.hidden;menuLinks.hidden=!open;menuTrigger.setAttribute('aria-expanded',String(open));});
navToggle.addEventListener('click',()=>{const isOpen=nav.classList.toggle('open');navToggle.setAttribute('aria-expanded',String(isOpen));navToggle.setAttribute('aria-label',isOpen?'Close menu':'Open menu');if(!isOpen)closeMenuNav();});
nav.addEventListener('click',e=>{if(e.target.closest('a,[data-reserve]'))closeNav();});
document.addEventListener('click',e=>{if(!menuNav.contains(e.target))closeMenuNav();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menuLinks.hidden){closeMenuNav();menuTrigger.focus();}});
const dialog=document.querySelector('#reservation'), form=document.querySelector('#reservation-form'), dateInput=form.elements.date, result=document.querySelector('#booking-result'), fallback=document.querySelector('#booking-wa-fallback');
const BOOKING_WHATSAPP='6596480362';
function singaporeToday(){
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Singapore',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const values=Object.fromEntries(parts.map(({type,value})=>[type,value]));
  return values.year+'-'+values.month+'-'+values.day;
}
function updateDateLimit(){
  const today=singaporeToday();
  dateInput.min=today;
  if(!dateInput.value||dateInput.value<today)dateInput.value=today;
}
updateDateLimit();
let trigger;
document.querySelectorAll('[data-reserve]').forEach(b=>b.addEventListener('click',()=>{
  trigger=b;result.hidden=true;updateDateLimit();dialog.showModal();
}));
dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
dialog.addEventListener('close',()=>{if(trigger)trigger.focus()});
function makeBookingUrl(data){
  const formatted=new Date(data.date+'T12:00:00+08:00').toLocaleDateString('en-SG',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Singapore'});
  const message=[
    'Hello Sushi Airways! I would like to request a table reservation.',
    '',
    'Name: '+data.guestName.trim(),
    'Date: '+formatted,
    'Preferred time: '+data.time,
    'Number of guests: '+data.guests,
    'Special requests: '+(data.requests.trim()||'None'),
    '',
    'Please confirm availability. Thank you!'
  ].join('\n');
  return 'https://wa.me/'+BOOKING_WHATSAPP+'?text='+encodeURIComponent(message);
}
form.elements.guestName.addEventListener('input',()=>form.elements.guestName.setCustomValidity(''));
form.addEventListener('submit',e=>{
  e.preventDefault();
  dateInput.min=singaporeToday();
  const data=Object.fromEntries(new FormData(form));
  if(!data.guestName.trim())form.elements.guestName.setCustomValidity('Please enter your name.');
  if(!form.reportValidity())return;
  const url=makeBookingUrl(data);
  fallback.href=url;
  result.hidden=false;
  window.open(url,'_blank','noopener,noreferrer');
});

// The private Sites preview intentionally has no lead-collection endpoint.
// Enable the form only when the deployed Cloudflare backend reports readiness.
(() => {
  const form = document.querySelector('#newsletter-form');
  if (!form) return;
  const email = form.elements.email, consent = form.elements.consent;
  const submit = document.querySelector('#newsletter-submit');
  const status = document.querySelector('#newsletter-status');
  let token = '', widgetId, busy = false, enabled = false;
  const message = (text, state='') => { status.textContent=text; status.dataset.state=state; };
  const sync = () => {
    email.disabled = consent.disabled = !enabled || busy;
    submit.disabled = !enabled || busy || !token;
  };
  async function initialise() {
    try {
      const response = await fetch('/api/leads/status', {cache:'no-store',credentials:'same-origin'});
      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return;
      const settings = await response.json();
      if (!settings.enabled || typeof settings.turnstileSiteKey!=='string') return;
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = () => {
        if (!window.turnstile) return message('Signup is temporarily unavailable. Please try again later.','error');
        window.turnstile.ready(() => {
          try {
            widgetId = window.turnstile.render('#newsletter-turnstile', {
              sitekey:settings.turnstileSiteKey, action:'newsletter_signup', size:'flexible',
              callback:value=>{token=value;sync();},
              'expired-callback':()=>{token='';sync();},
              'error-callback':()=>{token='';sync();message('Please retry the security check.','error');}
            });
            enabled=true;sync();message('We look forward to welcoming you aboard.');
          } catch {message('Signup is temporarily unavailable. Please try again later.','error');}
        });
      };
      script.onerror=()=>message('Signup is temporarily unavailable. Please try again later.','error');
      document.head.appendChild(script);
    } catch { /* Keep the non-collecting preview state. */ }
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if (!enabled || busy || !token || !form.reportValidity()) return;
    busy=true;sync();message('Submitting...');
    try {
      const response=await fetch('/api/leads/subscribe',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email.value,consent:consent.checked,token})});
      const result=await response.json();
      if (!response.ok || !result.ok) throw new Error(result.message||'Unable to submit. Please try again.');
      form.reset();
      message('Thank you! Your request has been received.','success');
    } catch (err) {
      message(typeof err.message==='string'?err.message:'Unable to submit. Please try again.','error');
    } finally {
      token='';busy=false;sync();
      window.turnstile?.reset(widgetId);
    }
  });
  initialise();
})();

// Dedicated gallery reservation links open the existing booking form.
if (location.hash === '#reservation') {
  trigger = document.querySelector('header [data-reserve]');
  updateDateLimit();
  if (!dialog.open) dialog.showModal();
}


// Enlarge the approved menu photographs without leaving the menu or losing the selected category.
(() => {
  const viewer=document.querySelector('#dish-photo-viewer');
  if(!viewer)return;
  const image=document.querySelector('#dish-photo-image'),caption=document.querySelector('#dish-photo-caption'),close=viewer.querySelector('.gallery-close');
  let previous;
  document.querySelector('#catalogue').addEventListener('click',event=>{
    const button=event.target.closest('[data-dish-photo]');
    if(!button)return;
    previous=button;
    image.src=button.dataset.dishPhoto;
    image.alt=button.querySelector('img').alt;
    caption.textContent=button.dataset.photoCaption;
    viewer.showModal();close.focus();
  });
  close.addEventListener('click',()=>viewer.close());
  viewer.addEventListener('click',event=>{if(event.target===viewer)viewer.close();});
  viewer.addEventListener('close',()=>{image.removeAttribute('src');previous?.focus();});
})();
