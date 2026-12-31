/* A reading position belongs to a chapter, never to a particular exam.
   The synced record contains layout hints and text fingerprints, no notes,
   question responses, clinical text or interactive model state. */
(() => {
  'use strict';
  const script=document.currentScript, chapter=script.dataset.chapter;
  const key='mbbs_reading_places_v1', trips='mbbs.reading.returns';
  const url=new URL(location.href), params=url.searchParams;
  const sheet=document.createElement('link');
  sheet.rel='stylesheet';
  sheet.href=new URL('resume.css',script.src).href;
  document.head.append(sheet);
  const tokens=()=>{
    try {return JSON.parse(sessionStorage.getItem(trips)||'{}')||{};} catch {return {};}
  };
  const tokenValue=name=>{
    const token=params.get(name);
    return /^[a-z0-9]{4,50}$/.test(token||'') ? tokens()[token] : null;
  };
  const bar=document.createElement('aside');
  bar.className='rp-prompt';
  bar.setAttribute('aria-label','Reading position');
  bar.hidden=true;
  document.body.append(bar);
  function button(text,action){
    const el=document.createElement('button');
    el.type='button';el.textContent=text;el.onclick=action;
    return el;
  }
  function prompt(label,actions,onDismiss){
    const name=document.createElement('span');
    name.textContent=label;
    const dismiss=button('×',()=>{bar.hidden=true;onDismiss?.();});
    dismiss.setAttribute('aria-label','Dismiss reading prompt');
    bar.replaceChildren(name,...actions,dismiss);
    bar.hidden=false;
  }
  const back=tokenValue('backread');
  if(back && /^[\w-]+\/[\w-]+\.html$/.test(back.path) && Number.isSafeInteger(back.place?.m)){
    const goBack=()=>{
      const target=new URL('../'+back.path,script.src);
      target.searchParams.set('resume',params.get('backread'));
      target.hash='m'+back.place.m;
      location.assign(target.href);
    };
    prompt('Module '+back.place.m,[button('← Back to reading',goBack)]);
    function attachReturn(){
      const view=document.querySelector('dialog.us-single[open]');
      if(!view || view.querySelector('.rp-back'))return;
      const b=button('← Back to reading',goBack);
      b.className='rp-back';
      view.querySelector('.us-top')?.after(b);
    }
    addEventListener('study:preview',attachReturn);
    attachReturn();
  }
  if(!chapter) return;

  const root=document.documentElement;
  const modules=[...document.querySelectorAll('.mod')].filter(el=>/^m\d+$/.test(el.id));
  const getModule=m=>modules.find(el=>el.id==='m'+m);
  if(!modules.length) return;
  const records=()=>window.hubSync.mergePlaces(localStorage.getItem(key));
  function saved(){
    try {return records()[chapter];} catch {return null;}
  }
  const depth=()=>root.dataset.depth || (document.body.classList.contains('core')?'core':'deep');
  function setDepth(value){
    if(!value || depth()===value)return;
    document.querySelector('#b-depth,button[data-depth-toggle],button[data-depth],button#depth')?.click();
  }
  // Identify paragraphs even when a new table or section is inserted above
  // them. Prefix and suffix matches survive edits to the middle of a passage.
  function fingerprint(text){
    let hash=2166136261;
    for(const ch of text) hash=Math.imul(hash^ch.codePointAt(0),16777619);
    return (hash>>>0).toString(36);
  }
  const textOf=el=>(el?.textContent||'').toLowerCase().replace(/\s+/g,' ').trim();
  const selector='h1,h2,h3,h4,h5,p,li,dt,dd,tr,blockquote,summary,figcaption';
  function blocks(m){
    return [...m.querySelectorAll(selector)].filter(el=>
      !el.closest('dialog,nav,form,svg,.ak,.read-bar,.read-visual,.read-cue,[contenteditable="true"]'));
  }
  const isHeading=el=>/^H[1-5]$/.test(el.tagName);
  const sectionId=el=>fingerprint(el.id || textOf(el));
  function details(m){
    const counts=new Map();
    return [...m.querySelectorAll('details')].filter(d=>!d.closest('dialog,.ak,form')).map(el=>{
      const id=fingerprint(el.id || textOf(el.querySelector('summary')));
      counts.set(id,(counts.get(id)||0)+1);
      return [id+'-'+counts.get(id),el];
    });
  }
  const line=()=>Math.min(235,Math.round(innerHeight*.3));
  function currentModule(){
    let best=null,distance=Infinity;
    const y=line();
    for(const m of modules){
      const r=m.getBoundingClientRect();
      if(!r.height || r.bottom<0 || r.top>=innerHeight)continue;
      const d=Math.max(0,r.top-y,y-r.bottom);
      if(d<distance){best=m;distance=d;}
    }
    return best;
  }
  function capture(preferred){
    const m=preferred?.getClientRects().length ? preferred : currentModule();
    if(!m)return null;
    const top=Math.round(m.getBoundingClientRect().top);
    const y=line(), items=blocks(m);
    let best=Infinity,index=-1,offset=0,section='',head='';
    for(let i=0;i<items.length;i++){
      const el=items[i],rect=el.getBoundingClientRect();
      if(!rect.height)continue;
      if(isHeading(el))head=sectionId(el);
      const distance=Math.max(0,rect.top-y,y-rect.bottom);
      if(distance<best){
        index=i;best=distance;section=head;offset=Math.round(rect.top);
        if(!distance)break;
      }
    }
    // When the student is inside a tall illustration or between passages,
    // preserve the module offset instead of seeking a distant paragraph.
    if(best>innerHeight/2){index=-1;offset=0;}
    const text=textOf(items[index]);
    return {m:Number(m.id.slice(1)),top,offset,index,section,depth:depth(),
      mark:fingerprint(text),first:fingerprint(text.slice(0,52)),last:fingerprint(text.slice(-52)),
      opened:details(m).filter(([,el])=>el.open).map(([id])=>id)};
  }
  function findBlock(m,value){
    if(value.index<0)return null;
    const items=blocks(m);
    const exact=items[value.index];
    if(exact && fingerprint(textOf(exact))===value.mark && exact.getClientRects().length)return exact;
    let score=-1,found=null,head='',heading;
    for(const [i,el] of items.entries()){
      if(isHeading(el))head=sectionId(el);
      if(!el.getClientRects().length)continue;
      if(isHeading(el) && head===value.section)heading=el;
      const text=textOf(el);
      if(!text)continue;
      const full=fingerprint(text)===value.mark;
      const sameStart=fingerprint(text.slice(0,52))===value.first;
      const sameEnd=fingerprint(text.slice(-52))===value.last;
      if(!full && !sameStart && !sameEnd)continue;
      const rank=(full?10:0)+Number(sameStart)+Number(sameEnd)+(head===value.section?3:0)+1/(1+Math.abs(i-value.index));
      if(rank>score){score=rank;found=el;}
    }
    return found || heading || null;
  }
  let warningShown=false;
  function store(value){
    if(!value)return;
    try{
      const all=records(),old=all[chapter];
      const updated=Math.max(Date.now(),(old?.updated||0)+1);
      // Save coarse reading landmarks, never infer a completion tick from
      // scroll depth. Opening a chapter without interacting records nothing.
      if(!value.reset){
        const height=getModule(value.m)?.getBoundingClientRect().height||1;
        const level=1+Math.floor(4*Math.max(0,-value.top)/height);
        const trail={...old?.trail};
        if(old?.m&&!trail[old.m])trail[old.m]=1;
        trail[value.m]=Math.min(4,Math.max(trail[value.m]||0,level));
        value={...value,trail,since:old?.reset?old.updated:old?.since||0};
      }
      const item=window.hubSync.mergePlaces({[chapter]:{...value,updated}})[chapter];
      if(!item)throw Error('Invalid reading position');
      all[chapter]=item;
      localStorage.setItem(key,JSON.stringify(all));
    }catch{
      if(!warningShown){
        warningShown=true;
        const warning=document.createElement('div');
        warning.className='rp-warning';
        warning.setAttribute('role','status');
        warning.textContent='Reading position unavailable. Check browser storage.';
        document.body.append(warning);
        setTimeout(()=>warning.remove(),4800);
      }
    }
  }
  const destination=['passage','figure','studycard','annotation','backread'].some(name=>params.has(name));
  let ready=false,dirty=false,waiting=false,changed=false,suspended=destination;
  let timer,restoring=false,stopRestore=false,showing=0;
  function settle(){
    clearTimeout(timer);
    if(!dirty || !ready || restoring || waiting || suspended)return;
    dirty=false;
    const value=capture();
    if(value) store(value);
  }
  function schedule(){
    if(!ready || restoring || waiting || suspended || document.querySelector('dialog[open]'))return;
    changed=dirty=true;
    clearTimeout(timer);
    timer=setTimeout(settle,460);
  }
  function remember(token,m){
    const value=capture(m);
    if(!value)return null;
    if(!suspended && !waiting)store(value);
    const path=location.pathname.split('/').slice(-2).join('/');
    try{
      const previous=Object.entries(tokens()).slice(-9);
      sessionStorage.setItem(trips,JSON.stringify({...Object.fromEntries(previous),
        [token]:{place:value,chapter,path}}));
      history.replaceState({...history.state,readingToken:token},'');
    }catch{}
    dirty=false;
    return value;
  }
  window.readingResume={remember};
  // Search previews and revision dialogs stay in place. Only a real link
  // out of the dialog needs a temporary, tab-local return address.
  document.addEventListener('click',event=>{
    const a=event.target.closest('.us-preview a[href],a.us-jump[href],.nb-entry a[href],#chapter-preview .cp-open,#term-dictionary a[href]');
    if(!a || event.defaultPrevented || event.button!==0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
    const target=new URL(a.href);
    if(!target.href.startsWith(new URL('../',script.src).href))return;
    const token=Date.now().toString(36);
    if(!remember(token))return;
    target.searchParams.set('backread',token);
    a.href=target.href;
  },true);
  function go(m,action){
    const target=new URL(location.href);
    target.search='';
    target.searchParams.set(action,'1');
    target.hash='m'+m;
    // Let each chapter activate its own module, including ones that build
    // their teaching panels only when that module becomes active.
    dirty=false;waiting=true;
    location.replace(target.href);
  }
  function offer(){
    if(changed || suspended || restoring || back || params.has('continue') || params.has('begin'))return;
    const value=saved();
    if(!value?.m || !getModule(value.m) || (location.hash && location.hash!=='#m'+value.m))return;
    if(value.updated===showing)return;
    showing=value.updated;
    waiting=true;
    prompt('Module '+value.m,[
      button('Resume',()=>go(value.m,'continue')),
      button('Start from beginning',()=>{
        store({reset:true,depth:value.depth});
        go(1,'begin');
      })
    ],()=>{waiting=false;changed=true;});
  }
  function clearParams(){
    const here=new URL(location.href);
    for(const name of ['continue','begin','resume','readY'])here.searchParams.delete(name);
    const {readingToken,...rest}=history.state||{};
    history.replaceState(rest,'',here.href);
  }
  function restore(value,begin=false){
    const m=getModule(begin?1:value.m);
    if(!m)return;
    restoring=true;
    stopRestore=false;
    setDepth(value.depth);
    if(!begin && m.getClientRects().length){
      const open=new Set(value.opened);
      for(const [id,el] of details(m))el.open=open.has(id);
    }
    let block=begin?null:findBlock(m,value);
    const place=()=>{
      if(stopRestore || !m.getClientRects().length)return;
      if(block && !block.getClientRects().length)block=findBlock(m,value);
      const top=begin?0:scrollY+(block?block.getBoundingClientRect().top-value.offset:m.getBoundingClientRect().top-value.top);
      scrollTo({top,behavior:'instant'});
    };
    const align=()=>requestAnimationFrame(()=>requestAnimationFrame(place));
    align();
    document.fonts.ready.then(align);
    if(document.readyState!=='complete')addEventListener('load',align,{once:true});
    setTimeout(()=>{
      place();
      restoring=false;
      stopRestore=true;
    },640);
  }
  function interrupt(e){
    if(e.type==='keydown' && !['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))return;
    if(e.target.closest?.('.rp-prompt,dialog'))return;
    if(restoring){stopRestore=true;restoring=false;}
    if(waiting && e.type!=='pointerdown'){
      bar.hidden=true;waiting=false;changed=true;
    }
    if(destination && !back && !document.querySelector('dialog[open]'))suspended=false;
  }
  for(const name of ['wheel','touchmove','pointerdown','keydown'])addEventListener(name,interrupt,{passive:true,capture:true});
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('hashchange',()=>{
    if(waiting && !back){bar.hidden=true;waiting=false;}
    schedule();
  });
  document.addEventListener('toggle',e=>{
    if(e.target.matches?.('.mod details') && !e.target.closest('dialog'))schedule();
  },true);
  // Several older chapters select modules with replaceState, which
  // intentionally does not dispatch a hashchange event.
  const observer=new MutationObserver(()=>{
    if(!ready || restoring)return;
    if(waiting && !back){bar.hidden=true;waiting=false;}
    schedule();
  });
  for(const m of modules)observer.observe(m,{attributes:true,attributeFilter:['hidden']});
  observer.observe(root,{attributes:true,attributeFilter:['data-depth']});
  if(chapter==='nsaid')observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)settle();});
  addEventListener('pagehide',settle);
  addEventListener('hubsync:places',offer);
  addEventListener('storage',e=>{if(e.key===key)offer();});
  const nav=performance.getEntriesByType('navigation')[0];
  const savedTrip=tokenValue('resume') || (nav?.type!=='navigate' && tokens()[history.state?.readingToken]);
  const trip=savedTrip?.chapter===chapter ? savedTrip.place : null;
  const recent=saved();
  const continuing=params.has('continue') || nav?.type==='back_forward';
  const returning=trip || (continuing && !destination && recent?.m ? recent:null);
  if(!destination && (returning || params.has('begin'))){
    clearParams();
    const value=returning || recent || {depth:depth()};
    restore(value,params.has('begin'));
  }else if(!destination && !params.has('readY')){
    if(recent?.depth)setDepth(recent.depth);
    offer();
  }
  // The first native hash scroll and initial disclosure events belong to
  // the page, not the reader. Keep an untouched visit out of recency.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ready=true;}));
})();
