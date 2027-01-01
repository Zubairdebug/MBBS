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
  // Keep the native chapter button and its D shortcut, outline and resume hooks.
  const depthButton=mast?.querySelector('#b-depth,button[data-depth-toggle],button[data-depth],button#depth');
  if(depthButton){
    const syncDepth=()=>{
      const full=root.dataset.depth==='deep';
      depthButton.setAttribute('aria-pressed',String(full));
      depthButton.setAttribute('aria-label',full?'Full depth · switch to Core review':'Core review · switch to Full textbook depth');
      depthButton.title=full?'Full textbook depth · switch to Core review (D)':'Core review · switch to Full textbook depth (D)';
    };
    syncDepth();
    new MutationObserver(syncDepth).observe(root,{attributes:true,attributeFilter:['data-depth']});
  }
  // Older readers float the outline over the bottom of diagrams and answers.
  // Reuse the actual button so its live progress and dialog handlers survive.
  const outline=document.querySelector('body > #b-out:has(#out-t)');
  const outlineDock=mast?.querySelector(':scope > .tools');
  const hero=document.querySelector('.wrap > .hero');
  if(outline && outlineDock && hero){
    const narrow=matchMedia(outlineDock.querySelector('#b-forms')?'(max-width: 414px)':'(max-width: 369px)');
    outline.setAttribute('aria-label','Chapter outline');
    outline.setAttribute('aria-describedby','out-t');
    outline.title='Chapter outline';
    const placeOutline=()=>{
      if(narrow.matches) hero.after(outline);
      else outlineDock.prepend(outline);
    };
    placeOutline();
    narrow.addEventListener('change',placeOutline);
  }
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
  const chapter=document.querySelector('script[data-chapter]')?.dataset.chapter;
  const practice=node('dialog','read-panel');
  practice.id='chapter-practice';
  practice.setAttribute('aria-labelledby','practice-title');
  const heading=node('h2','','Practice');
  heading.id='practice-title';
  const header=node('div','read-head');
  header.append(heading,button('Close',()=>practice.close()));
  const scope=node('select','');
  scope.setAttribute('aria-label','Practice scope');
  scope.add(new Option('Whole chapter',''));
  for(const m of modules){
    const num=m.id.slice(1);
    const name=m.querySelector('h2')?.textContent.trim().replace(/\s+/g,' ') || '';
    scope.add(new Option('Module '+num+' · '+name,num));
  }
  let passage;
  function launch(action,part=''){
    const token=Date.now().toString(36);
    const link=new URL(action==='prescription'?'../tools/prescription.html':'../qbank.html',location.href);
    const place=window.readingResume?.remember(token,passage);
    const reading=String(place?.m || passage?.id.slice(1) || '');
    const y=Math.max(0,Math.round(scrollY));
    const opened=passage ? [...passage.querySelectorAll('details')].flatMap((el,i)=>el.open?[i]:[]) : [];
    const offset=passage?.getBoundingClientRect().top;
    try {
      sessionStorage.setItem('mbbs_practice_return',JSON.stringify({chapter,token,reading,opened,offset}));
    } catch {}
    link.search=new URLSearchParams({practice:action,chapter,from:token,reading,y});
    if(part) link.searchParams.set('module',part);
    location.assign(link.href);
  }
  const links=node('div','read-links');
  for(const [id,name] of [['exam','Questions'],['cards','Flashcards'],['mistakes','Mistakes']]){
    links.append(button(name,()=>launch(id,scope.value),id==='exam'?'read-btn read-primary':'read-btn'));
  }
  links.append(button('Prescription practice',()=>launch('prescription'),'read-btn'));
  practice.append(header,scope,links);
  // Reuse each chapter's own navigation for the local exam formats.
  const local=node('div','read-local');
  const chapterLinks=[...document.querySelectorAll('[data-jump],[data-tab],[data-room],a[href^="#"]')];
  function localLink(target){
    practice.close();
    target.click();
    if(target.hash) document.getElementById(target.hash.slice(1))?.scrollIntoView();
    if(target.hasAttribute('data-tab') || target.hasAttribute('data-room')){
      target.scrollIntoView({block:'center'});
    }
  }
  for(const [name,re,id] of [['Viva',/^(prof )?viva\b/i,'p-viva'],['Written',/^written\b/i,'p-write'],['OSPE',/^(OSPE|spotters)\b/i,'p-spot']]){
    const target=chapterLinks.find(el=>re.test(el.textContent.trim()));
    if(target) local.append(button(name,()=>localLink(target)));
    else if(document.getElementById(id)?.closest('.mod')){
      const link=button(name,()=>practice.close());
      link.dataset.jump=id;
      local.append(link);
    }
  }
  if(local.childElementCount) practice.append(node('p','read-note','In this chapter'),local);
  // Old saved blocks, manual notes and chapter-specific exports remain reachable.
  const tools=node('details','');
  tools.append(node('summary','','Chapter tools'));
  const legacy=node('div','read-local');
  for(const [name,pattern] of [['Exam tools',/^(SBAs?|Exam)$/i],['Card tools',/^(Flashcards|Cards|Cards & Anki)$/i],['Notebook',/^(Mistakes|Notebook|Saved · See notebook)$/i]]){
    const target=chapterLinks.find(el=>pattern.test(el.textContent.trim()));
    if(target) legacy.append(button(name,()=>localLink(target)));
  }
  if(legacy.childElementCount){ tools.append(legacy); practice.append(tools); }
  if(chapter) {
    document.body.append(practice);
    dispatchEvent(new Event('chapter:practice-ready'));
  }
  function restorePassage(){
    const url=new URL(location.href);
    if(!url.searchParams.has('readY')) return;
    // Older practice links only carry a pixel offset. New links carry a
    // passage, which the shared resume handler restores after layout.
    try {
      const token=url.searchParams.get('resume');
      if(JSON.parse(sessionStorage.getItem('mbbs.reading.returns')||'{}')[token]?.chapter===chapter) return;
    } catch {}
    const y=Number(url.searchParams.get('readY'));
    let saved;
    try { saved=JSON.parse(sessionStorage.getItem('mbbs_practice_return')); } catch {}
    const m=saved?.chapter===chapter && saved.token===url.searchParams.get('resume') &&
      modules.find(el=>el.id==='m'+saved.reading);
    if(m) [...m.querySelectorAll('details')].forEach((el,i)=>{el.open=saved.opened.includes(i);});
    url.searchParams.delete('resume');
    url.searchParams.delete('readY');
    history.replaceState(history.state,'',url);
    let stopped=false;
    const stop=()=>{stopped=true;};
    for(const type of ['pointerdown','touchstart','wheel','keydown']) addEventListener(type,stop,{once:true,passive:true});
    function restore(){
      if(stopped) return;
      const top=m && m.getClientRects().length ? scrollY+m.getBoundingClientRect().top-saved.offset : y;
      scrollTo({top,behavior:'instant'});
    }
    const settle=()=>requestAnimationFrame(()=>requestAnimationFrame(restore));
    settle(); document.fonts.ready.then(settle);
    if(document.readyState!=='complete') addEventListener('load',settle,{once:true});
    setTimeout(settle,450);
  }
  restorePassage();
  // Dedicated shortcuts share the same destination. Keep the chapter's
  // original panels, exam-room anchors, teaching checks and export tools.
  const routes={'p-exam':'exam','p-cards':'cards','p-mis':'mistakes','m7 sba':'exam','m7 cards':'cards','m7 mistakes':'mistakes',
    '#m13-question-bank':'exam','#m13-cards':'cards','#m13-misses':'mistakes','#m13-mistakes':'mistakes'};
  if(chapter) document.addEventListener('click',e=>{
    if(e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const trigger=e.target.closest('[data-jump],[data-room],[data-tab],a[href^="#m13-"]');
    if(!trigger) return;
    let action=routes[trigger.dataset.jump || trigger.getAttribute('href')];
    const label=trigger.textContent.trim();
    if(trigger.matches('[data-room],[data-tab]')){
      if(/^SBAs?$/i.test(label) || (trigger.dataset.room==='exam' && /^Practice$/i.test(label))) action='exam';
      if(/^Flashcards$/i.test(label)) action='cards';
      if(/^Mistakes$/i.test(label)) action='mistakes';
    }
    if(!action || /^Exam room/i.test(label) || !e.isTrusted) return;
    e.preventDefault(); e.stopImmediatePropagation();
    passage=modules.find(m=>m.getBoundingClientRect().bottom>90 && m.getBoundingClientRect().top<innerHeight);
    launch(action);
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
    if(chapter){
      const start=button('Practice',()=>{
        passage=m;
        // This control belongs to the module. Header shortcuts still call
        // launch without a module, and the student can choose Whole chapter.
        scope.value=m.id.slice(1);
        for(const option of scope.options){
          if(!option.value) continue;
          const label=option.text.replace(/^Current · /,'');
          option.text=option.value===m.id.slice(1) ? 'Current · '+label : label;
        }
        practice.showModal();
      });
      start.setAttribute('aria-haspopup','dialog');
      bar.append(start);
    }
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
    if(fig.querySelector('.read-zoom,[data-a="zoom"],[data-act="zoom"],[data-player="zoom"],[data-a="fit"],[data-fit],[aria-label*="zoom" i]')) return true;
    const tools=node('div','read-visual');
    const guide=node('span','read-pan-hint');
    guide.setAttribute('aria-hidden','true');
    const thumb=node('span','read-pan-thumb');
    guide.append(thumb);
    function update(){
      const width=viewport.clientWidth,full=viewport.scrollWidth;
      const cropped=full>width+2;
      guide.hidden=!cropped || !width;
      if(!width)return;
      if(cropped){
        thumb.style.width=(100*width/full)+'%';
        thumb.style.transform='translateX('+(100*viewport.scrollLeft/width)+'%)';
      }
      const name=cropped?'Fit diagram':'Enlarge diagram';
      if(zoom.textContent!==name)zoom.textContent=name;
      zoom.setAttribute('aria-pressed',String(cropped));
    }
    const zoom=button('Enlarge diagram',()=>{
      const center=viewport.scrollWidth?(viewport.scrollLeft+viewport.clientWidth/2)/viewport.scrollWidth:.5;
      const large=viewport.scrollWidth<=viewport.clientWidth+2;
      viewport.classList.toggle('read-large',large);
      viewport.classList.toggle('read-fit',!large);
      viewport.scrollLeft=large?center*viewport.scrollWidth-viewport.clientWidth/2:0;
      update();
    },'read-btn read-zoom');
    zoom.setAttribute('aria-pressed','false');
    viewport.classList.add('read-viewport');
    if(!viewport.hasAttribute('tabindex')) viewport.tabIndex=0;
    if(!viewport.hasAttribute('role')) viewport.setAttribute('role','group');
    if(!viewport.hasAttribute('aria-label')) viewport.setAttribute('aria-label','Scrollable diagram');
    tools.append(guide,zoom);
    viewport.before(tools);
    const resizeStage=new ResizeObserver(update);
    resizeStage.observe(viewport);
    resizeStage.observe(viewport.querySelector('svg[viewBox]'));
    viewport.addEventListener('scroll',update,{passive:true});
    // ResizeObserver measures the first visible frame. Measuring each figure
    // here would flush layout between consecutive DOM insertions.
    return true;
  }
  const stages=document.querySelectorAll('.mod figure[data-stage],.mod figure.stage,.mod .stage[data-stage]');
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
