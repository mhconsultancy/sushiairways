(() => {
  'use strict';
  const nav=document.querySelector('#navlinks'),toggle=document.querySelector('.nav-toggle');
  const menuNav=document.querySelector('#menu-nav'),menuTrigger=document.querySelector('#menu-nav-trigger'),menuLinks=document.querySelector('#menu-nav-links');
  function closeMenu(){menuLinks.hidden=true;menuTrigger.setAttribute('aria-expanded','false');}
  function closeNav(){nav.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Open menu');closeMenu();}
  menuTrigger.addEventListener('click',()=>{const open=menuLinks.hidden;menuLinks.hidden=!open;menuTrigger.setAttribute('aria-expanded',String(open));});
  toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Close menu':'Open menu');if(!open)closeMenu();});
  nav.addEventListener('click',e=>{if(e.target.closest('a'))closeNav();});
  document.addEventListener('click',e=>{if(!menuNav.contains(e.target))closeMenu();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menuLinks.hidden){closeMenu();menuTrigger.focus();}});

  const grid=document.querySelector('#gallery-grid'),buttons=[...document.querySelectorAll('[data-gallery-filter]')],status=document.querySelector('#gallery-status');
  if(!grid)return; // The privacy page reuses the shared navigation only.
  const empty=document.querySelector('#gallery-empty'),emptyTitle=document.querySelector('#gallery-empty-title'),emptyText=document.querySelector('#gallery-empty-text');
  const dialog=document.querySelector('#gallery-viewer'),photo=document.querySelector('#viewer-image'),title=document.querySelector('#viewer-title'),prev=document.querySelector('#viewer-prev'),next=document.querySelector('#viewer-next');
  let items=[],filter='all',viewerIndex=0,viewerItems=[],returnFocus;
  function localPath(value,extensions){
    return typeof value==='string' && /^assets\/gallery\/[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(value) && extensions.some(ext=>value.toLowerCase().endsWith(ext));
  }
  function valid(item){
    if(!item||typeof item.title!=='string'||!item.title.trim())return false;
    return item.type==='photo'?localPath(item.src,['.webp','.jpg','.jpeg','.png','.avif'])&&typeof item.alt==='string':
      item.type==='video'&&localPath(item.src,['.mp4','.webm','.mov']);
  }
  function card(item){
    const article=document.createElement('article');article.className='gallery-card';article.dataset.type=item.type;
    const media=document.createElement(item.type==='photo'?'button':'div');media.className='gallery-media';
    if(item.type==='photo'){
      media.type='button';media.setAttribute('aria-label','View photo: '+item.title);
      const img=document.createElement('img');img.src=item.src;img.alt=item.alt;img.loading='lazy';img.decoding='async';media.append(img);
      media.addEventListener('click',()=>openPhoto(item,media));
    }else{
      const video=document.createElement('video');video.src=item.src;video.preload='metadata';video.controls=true;video.playsInline=true;video.setAttribute('aria-label',item.title);
      if(localPath(item.poster,['.webp','.jpg','.jpeg','.png','.avif']))video.poster=item.poster;
      if(localPath(item.captions,['.vtt'])){
        const track=document.createElement('track');track.kind='captions';track.label='English';track.srclang='en';track.src=item.captions;video.append(track);
      }
      video.addEventListener('play',()=>{grid.querySelectorAll('video').forEach(other=>{if(other!==video)other.pause();});});
      media.append(video);
    }
    const label=document.createElement('h2');label.className='gallery-card-title';label.textContent=item.title;
    article.append(media,label);return article;
  }
  function render(){
    grid.querySelectorAll('video').forEach(v=>v.pause());
    const selected=items.filter(item=>filter==='all'||item.type===filter);
    grid.replaceChildren(...selected.map(card));
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.galleryFilter===filter)));
    empty.hidden=selected.length>0;
    if(!selected.length){
      emptyTitle.textContent=filter==='video'?'Videos coming soon':'More moments coming soon';
      emptyText.textContent=filter==='video'?'Our latest dining and restaurant videos will appear here once published.':'Our gallery will grow as new moments are added.';
    }
    status.textContent=selected.length+' '+(filter==='photo'?(selected.length===1?'photo':'photos'):filter==='video'?(selected.length===1?'video':'videos'):(selected.length===1?'item':'items'));
  }
  function showPhoto(){
    const item=viewerItems[viewerIndex];photo.src=item.src;photo.alt=item.alt;title.textContent=item.title;
    prev.disabled=viewerIndex===0;next.disabled=viewerIndex===viewerItems.length-1;
  }
  function openPhoto(item,button){
    viewerItems=items.filter(x=>x.type==='photo');viewerIndex=viewerItems.indexOf(item);returnFocus=button;showPhoto();dialog.showModal();
    dialog.querySelector('.gallery-close').focus();
  }
  function step(delta){const index=viewerIndex+delta;if(index>=0&&index<viewerItems.length){viewerIndex=index;showPhoto();}}
  prev.addEventListener('click',()=>step(-1));next.addEventListener('click',()=>step(1));
  dialog.querySelector('.gallery-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();step(-1);}if(e.key==='ArrowRight'){e.preventDefault();step(1);}});
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>{photo.removeAttribute('src');returnFocus?.focus();});
  buttons.forEach(button=>button.addEventListener('click',()=>{filter=button.dataset.galleryFilter;render();}));
  async function load(){
    try{
      const response=await fetch('gallery-data.json',{cache:'no-cache'});
      if(!response.ok)throw new Error();
      const data=await response.json();if(!Array.isArray(data))throw new Error();
      items=data.filter(valid);render();
    }catch{empty.hidden=false;emptyTitle.textContent='Gallery temporarily unavailable';emptyText.textContent='Please check back later.';}
  }
  load();
})();
