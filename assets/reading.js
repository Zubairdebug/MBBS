/* Shared chapter reading controls. Leave lesson markup, card state and
   model playback under the chapter's own event handlers. */
(() => {
  'use strict';
  const root=document.documentElement;
  const modules=[...document.querySelectorAll('.mod[id^="m"]')].filter(m=>/^m\d+$/.test(m.id));
  if (!modules.length || document.getElementById('reading-options')) return;
  const storageKey='mbbs_reading_v1';
  const defaults={size:17,leading:1.8,width:64,auto:true};
  const fields=[
    ['size','Text size',16,24,1,' px'],
    ['leading','Line spacing',1.75,2.15,0.05,'×'],
    ['width','Line width',42,68,2,' ch']
  ];
  function load(){
    const prefs={...defaults};
    try {
      const saved=JSON.parse(localStorage.getItem(storageKey));
      for(const [key,,min,max] of fields){
        if(Number.isFinite(saved?.[key]) && saved[key]>=min && saved[key]<=max) prefs[key]=saved[key];
      }
      if(typeof saved?.auto==='boolean') prefs.auto=saved.auto;
    } catch { /* Preferences are optional, including on disk. */ }
    return prefs;
  }
  let settings=load();
  const node=(tag,cls,text)=>{
    const n=document.createElement(tag);
    n.className=cls;
    if(text) n.textContent=text;
    return n;
  };
  function button(name,run,cls='read-btn'){
    const b=node('button',cls,name);
    b.type='button';
    b.addEventListener('click',run);
    return b;
  }
  const dialog=node('dialog','read-panel');
  dialog.id='reading-options';
  dialog.setAttribute('aria-labelledby','read-title');
  const title=node('h2','','Reading');
  title.id='read-title';
  const head=node('div','read-head');
  const close=button('Done',()=>dialog.close(),'read-btn read-primary');
  head.append(title,close);
  const sample=node('p','read-sample','Follow one idea at a time. Pause between paragraphs and see how the pieces fit together.');
  const controls=node('div','read-controls');
  const notice=node('span','read-note','Saved on this device for every chapter.');
  notice.setAttribute('role','status');
  const inputs=new Map();
  for(const [key,name,min,max,step,unit] of fields){
    const label=node('label','read-field');
    const input=node('input','');
    Object.assign(input,{type:'range',min,max,step,id:'read-'+key});
    input.setAttribute('aria-label',name);
    const value=node('output','');
    value.setAttribute('for',input.id);
    label.append(node('span','',name),value,input);
    inputs.set(key,{input,value,unit});
    input.oninput=()=>{settings[key]=input.valueAsNumber;apply(true);};
    controls.append(label);
  }
  const auto=node('input','');
  auto.type='checkbox';
  const autoLabel=node('label','read-auto');
  autoLabel.append(auto,'Hide navigation when scrolling down');
  auto.onchange=()=>{settings.auto=auto.checked;apply(true);};
  const reset=button('Reset',()=>{settings={...defaults};apply(true);});
  const foot=node('div','read-foot');
  foot.append(notice,reset);
  dialog.append(head,sample,controls,autoLabel,foot);
  document.body.append(dialog);
  const mast=document.querySelector('header.top,header.mast');
  mast?.classList.add('read-mast');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function showNav(){root.removeAttribute('data-nav-away');}
  function apply(save=false){
    root.style.setProperty('--read-size',settings.size+'px');
    root.style.setProperty('--read-line',settings.leading);
    root.style.setProperty('--read-width',settings.width+'ch');
    for(const [key,{input,value,unit}] of inputs){
      input.value=settings[key];
      value.value=settings[key]+unit;
      input.setAttribute('aria-valuetext',value.value);
    }
    auto.checked=settings.auto;
    if(!settings.auto) showNav();
    if(save) {
      try {localStorage.setItem(storageKey,JSON.stringify(settings));}
      catch {notice.textContent='Storage unavailable. Changes last until reload.';}
    }
  }
  apply();
  addEventListener('storage',event=>{
    if(!event.key || event.key===storageKey) {settings=load();apply();}
  });
  // Keep the same passage in view when the reading column changes shape.
  let anchor;
  function remember(target){
    anchor={target,y:target.getBoundingClientRect().top};
  }
  function restore(){
    if(anchor?.target.getClientRects().length) {
      scrollBy({top:anchor.target.getBoundingClientRect().top-anchor.y,behavior:'instant'});
    }
    anchor=null;
  }
  dialog.onclose=restore;
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.onclick=e=>{
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dialog.close();
  };
  function preferences(e){
    remember(e.currentTarget);
    dialog.showModal();
  }
  const exit=button('Exit focus',()=>focus(false),'read-btn read-exit');
  exit.hidden=true;
  document.body.append(exit);
  let origin;
  function focus(on,trigger){
    if(on) origin=trigger;
    const middle=document.elementFromPoint(innerWidth/2,innerHeight*0.4);
    const target=middle?.closest('.mod p,.mod h3,.mod figure,.mod table,.mod li') || trigger || middle;
    if(target) remember(target);
    showNav();
    root.toggleAttribute('data-reading-focus',on);
    exit.hidden=!on;
    document.querySelectorAll('.read-focus').forEach(b=>{
      b.setAttribute('aria-pressed',String(on));
      b.textContent=on?'Exit focus':'Focus';
    });
    restore();
    (on ? exit : origin)?.focus({preventScroll:true});
  }
  addEventListener('keydown',e=>{
    if(e.key==='Escape' && !exit.hidden && !document.querySelector('dialog[open]') && !document.fullscreenElement){
      e.preventDefault();e.stopImmediatePropagation();focus(false);
    }
  },true);
  for(const m of modules){
    const h=m.querySelector('h2');
    if(!h) continue;
    const bar=node('div','read-bar');
    const options=button('Reading',preferences);
    const monogram=node('span','read-type','Aa');
    monogram.setAttribute('aria-hidden','true');
    options.prepend(monogram);
    options.setAttribute('aria-haspopup','dialog');
    options.setAttribute('aria-controls',dialog.id);
    const quiet=button('Focus',e=>focus(exit.hidden,e.currentTarget),'read-btn read-focus');
    quiet.setAttribute('aria-pressed','false');
    quiet.title='Hide navigation and study prompts until you exit focus';
    bar.append(options,quiet);
    h.after(bar);
  }
  // Scroll direction hysteresis keeps small trackpad movements from
  // constantly switching the navigation. Keyboard focus always wins.
  let last=scrollY, frame=0;
  function onScroll(){
    frame=0;
    const y=Math.max(0,scrollY);
    if(!settings.auto || reduced.matches || y<120 || y<last-8 || !exit.hidden ||
       mast?.matches(':focus-within,:has([aria-expanded="true"])') || document.querySelector('dialog[open]')){
      showNav();
      last=y;
    } else if(y>last+54){
      root.setAttribute('data-nav-away','');
      last=y;
    }
  }
  if(mast) {
    addEventListener('scroll',()=>{if(!frame)frame=requestAnimationFrame(onScroll);},{passive:true});
    mast.addEventListener('focusin',showNav);
    addEventListener('pointermove',e=>{if(e.clientY<28)showNav();},{passive:true});
    addEventListener('pageshow',showNav);
    reduced.addEventListener?.('change',showNav);
  }

  // Preserve all native stage controls, landmarks and the original SVG.
  // Magnification changes the viewport scale only, even on a lazy stage.
  function stageTools(fig){
    const viewport=fig.querySelector('.st-v,.scroller,.pan,.screen');
    if(!viewport || !viewport.querySelector('svg[viewBox]')) return false;
    if(fig.querySelector('.read-zoom,[data-a="zoom"],[data-act="zoom"],[aria-label*="zoom" i]')) return true;
    const tools=node('div','read-visual');
    const zoom=button('Enlarge diagram',()=>{
      const large=viewport.classList.toggle('read-large');
      zoom.textContent=large?'Original size':'Enlarge diagram';
      zoom.setAttribute('aria-pressed',String(large));
      if(!large) viewport.scrollLeft=0;
    },'read-btn read-zoom');
    zoom.setAttribute('aria-pressed','false');
    viewport.classList.add('read-viewport');
    if(!viewport.hasAttribute('tabindex')) viewport.tabIndex=0;
    if(!viewport.hasAttribute('role')) viewport.setAttribute('role','group');
    if(!viewport.hasAttribute('aria-label')) viewport.setAttribute('aria-label','Scrollable diagram');
    tools.append(zoom);
    viewport.before(tools);
    return true;
  }
  const stages=document.querySelectorAll('.mod figure[data-stage],.mod figure.stage');
  for(const fig of stages) {
    if(stageTools(fig)) continue;
    const observer=new MutationObserver(()=>{if(stageTools(fig))observer.disconnect();});
    observer.observe(fig,{childList:true});
  }

  // An overflow cue appears only when more columns are actually offscreen.
  // Sticky headings and row labels stay in the same native table.
  const tables=new Map();
  const resize=new ResizeObserver(entries=>{
    for(const e of entries) tables.get(e.target)?.();
  });
  for(const table of document.querySelectorAll('.mod .scroll > table,.mod .tw > table,.mod .tablebox > table')){
    if(table.closest('.ak')) continue;
    const wrap=table.parentElement;
    wrap.classList.add('read-table');
    const cue=node('div','read-cue');
    const left=button('←',()=>pan(-1)),right=button('→',()=>pan(1));
    left.setAttribute('aria-label','Scroll table left');
    right.setAttribute('aria-label','Scroll table right');
    function pan(dir){
      wrap.scrollBy({left:dir*wrap.clientWidth*.7,behavior:reduced.matches?'instant':'smooth'});
    }
    cue.append(left,node('span','','More columns'),right);
    cue.hidden=true;
    wrap.before(cue);
    const original=wrap.getAttribute('tabindex');
    function measure(){
      const max=wrap.scrollWidth-wrap.clientWidth;
      const scrollable=wrap.clientWidth>0 && max>2;
      cue.hidden=!scrollable;
      if(scrollable){
        wrap.tabIndex=0;
        if(!wrap.hasAttribute('aria-label')) wrap.setAttribute('aria-label','Scrollable comparison table');
      } else if(original===null) wrap.removeAttribute('tabindex');
      else wrap.setAttribute('tabindex',original);
      const label=table.rows[0]?.cells[0];
      wrap.classList.toggle('read-freeze',!!(scrollable && label && label.colSpan===1 && label.offsetWidth<wrap.clientWidth*.55));
      edges();
    }
    function edges(){
      const first=wrap.scrollLeft<=1, last=wrap.scrollLeft+wrap.clientWidth>=wrap.scrollWidth-2;
      left.disabled=first; right.disabled=last;
      wrap.classList.toggle('read-more',!last);
    }
    wrap.addEventListener('scroll',edges,{passive:true});
    tables.set(wrap,measure);tables.set(table,measure);
    resize.observe(wrap);resize.observe(table);
  }
})();
