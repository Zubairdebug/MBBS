/* Open a teaching link without running the destination's progress, sync or
   annotation tools. Keep the original anchor intact for open-in-new-tab. */
(() => {
  'use strict';
  const root=new URL('../',document.currentScript.src);
  const sheet=document.createElement('link');
  sheet.rel='stylesheet';
  sheet.href=new URL('brain/chapter-preview.css',root).href;
  document.head.append(sheet);
  const dialog=document.createElement('dialog');
  dialog.id='chapter-preview';
  dialog.setAttribute('aria-labelledby','cp-title');
  dialog.innerHTML='<div class="cp-top"><div><div class="cp-label">Chapter preview</div><h2 id="cp-title"></h2></div>'+
    '<button type="button" class="cp-close" aria-label="Close chapter preview" autofocus>×</button></div>'+
    '<div class="cp-body"><div class="cp-state" role="status"><p></p><button type="button">Retry</button></div></div>'+
    '<div class="cp-foot"><button type="button" class="cp-size" aria-pressed="false">Expand</button>'+
    '<a class="cp-open">Open chapter <span aria-hidden="true">→</span></a></div>';
  document.body.append(dialog);
  const $=s=>dialog.querySelector(s);
  const open=$('.cp-open'),expand=$('.cp-size'),state=$('.cp-state'),retry=$('.cp-state button');
  let current;
  const text=el=>el?.textContent.trim().replace(/\s+/g,' ')||'';

  // Match a chapter-only link to the author's own headings and paragraphs.
  // Explicit destinations always win. No generated medical text is displayed.
  function destination(doc,url,link){
    const modules=[...doc.querySelectorAll('.mod')].filter(m=>/^m\d+$/.test(m.id));
    if(!modules.length)throw Error('No teaching modules');
    if(url.hash){
      const id=decodeURIComponent(url.hash.slice(1)),el=doc.getElementById(id);
      const module=el?.closest('.mod');
      if(module)return {module,id,label:'Linked section'};
      const fallback=doc.getElementById(id.match(/^m\d+/)?.[0]);
      return {module:fallback||modules[0],id:fallback?.id||modules[0].id,label:'Section unavailable · Showing module'};
    }
    const skip=/^(?:this|with|from|that|into|also|will|what|when|where|they|them|your|these|those|connects?|revisit|follow|pharmacology|pathology|chapter|part|drug|drugs|both|have|between|takes|under|same|more|than|other|about|through|their|here|there|over|after|before|which|because|does|each|shows|explains|only|first|read|next|like|then|different|cause|effect|effects|patient|full|back|review)$/;
    const words=s=>(s.toLowerCase().match(/[\p{L}\d]{3,}/gu)||[])
      .filter(w=>!skip.test(w) && !/^\d+$/.test(w) && (w.length>3 || s.includes(w.toUpperCase())))
      .map(w=>w.length>5?w.replace(/s$/,''):w);
    const context=link.closest('aside.bridge,.note,article.drug,.ly,aside');
    const terms=new Map();
    for(const word of words(text(context).slice(0,480)))terms.set(word,1);
    for(const word of words(text(context?.querySelector('strong,b,h4'))))terms.set(word,3);
    const labelWords=words(text(link));
    for(const word of labelWords)terms.set(word,5);
    // A topic named in the chapter link and the destination title is
    // stronger evidence than a passing mention of several drugs in a list.
    const phrases=labelWords.slice(1).map((w,i)=>labelWords[i]+' '+w);
    const headingMatch=el=>{
      const heading=' '+words(text(el)).join(' ')+' ';
      return phrases.some(phrase=>heading.includes(' '+phrase+' '));
    };
    const intro={module:modules[0],id:modules[0].id,label:'Chapter introduction'};
    if(!terms.size)return intro;
    const lessons=modules.filter(m=>!/(?:exam room|can i close|bangladesh clinical practice|exam and recall)/i.test(text(m.querySelector('h2'))));
    const titled=lessons.filter(m=>headingMatch(m.querySelector('h2')));
    const candidates=titled.length?titled:lessons;
    const content=candidates.map(m=>new Set(words(text(m))));
    for(const [w,weight] of terms){
      const count=content.filter(set=>set.has(w)).length;
      if(!count)terms.delete(w);
      else terms.set(w,weight*Math.log(1+modules.length/count)*(count>modules.length*.7 ? .35 : 1));
    }
    let result=intro, best=0;
    candidates.forEach((module,i)=>{
      if(![...terms.keys()].some(w=>content[i].has(w)))return;
      let id=module.id;
      for(const el of module.querySelectorAll('h2,h3,h4,p,li,td,dd')){
        if(el.matches('h3[id]'))id=el.id;
        if(el.closest('.bridge,.src,.mono,.chk,[data-chk],nav,.bd,[data-bd],.done-row'))continue;
        const tokens=new Set(words(text(el)));
        let score=0;
        for(const [w,weight] of terms)if(tokens.has(w))score+=weight;
        if(el.matches('h2,h3,h4'))score=score*1.65+(headingMatch(el)?10:0);
        if(score>best && score>=2){best=score;result={module,id,label:'Related section'};}
      }
    });
    return result;
  }

  // This runs in an opaque, sandboxed frame. Keep the chapter's own local
  // diagram renderer and table formatting. Suppress navigation and drills.
  function isolate(){
    const send=type=>parent.postMessage({chapterPreview:type},'*');
    addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();send('close');}
      else if(!e.target.closest('input,select,textarea,button,summary,[role=button]'))e.stopImmediatePropagation();
    },true);
    addEventListener('click',e=>{
      if(e.target.closest('a,[data-go],[data-room],[data-sec],[data-done]')){
        e.preventDefault();e.stopImmediatePropagation();
      }
    },true);
    addEventListener('load',()=>{
      const target=document.getElementById(document.documentElement.dataset.previewSection);
      const module=target?.closest('.mod');
      if(!module){send('missing');return;}
      document.documentElement.dataset.theme=document.documentElement.dataset.previewTheme;
      module.hidden=false;
      module.removeAttribute('inert');
      module.removeAttribute('aria-hidden');
      for(let el=module;el!==document.body;el=el.parentElement){
        el.classList.add('cp-path');
        for(const node of el.parentElement.children){
          if(node!==el && !node.matches('svg,style,script'))node.classList.add('cp-omit');
        }
      }
      for(const h of module.querySelectorAll('h3,h4')){
        if(/^(?:checkpoint|check yourself|module checkpoint|quick check)\b/i.test(h.textContent.trim()))h.classList.add('cp-omit');
      }
      for(const a of module.querySelectorAll('a'))a.removeAttribute('href');
      for(const button of module.querySelectorAll('button[aria-label] i[data-lucide]')){
        button.textContent=({play:'▶',pause:'Ⅱ','step-forward':'▷|','rotate-ccw':'↺',reset:'↺'})[button.dataset.lucide]||button.parentElement.getAttribute('aria-label');
      }
      for(let p=target.parentElement;p && p!==document.body;p=p.parentElement)if(p.matches('details'))p.open=true;
      // Re-align after a lazy model or embedded font changes the height of
      // the preceding text. Hand control to the reader on the first gesture.
      let moved=false;
      for(const event of ['wheel','touchstart','pointerdown','keydown']){
        addEventListener(event,()=>{moved=true;},{once:true,capture:true,passive:true});
      }
      const position=()=>{
        if(moved)return;
        if(target===module || target.matches('h2'))scrollTo(0,0);
        else scrollTo({top:scrollY+target.getBoundingClientRect().top-16,behavior:'instant'});
      };
      position();
      send('ready');
      requestAnimationFrame(position);
      document.fonts.ready.then(position);
      setTimeout(position,380);
      addEventListener('resize',()=>{
        requestAnimationFrame(position);
        setTimeout(position,260);
      });
      new ResizeObserver(position).observe(module);
    });
  }

  // A preview has an opaque origin and cannot request fonts. Prepare the
  // local type sheet once, keeping the frame's data-only font policy.
  let typeSheet;
  async function previewType(){
    const url=new URL('assets/typography.css',root);
    const response=await fetch(url,{redirect:'error'});
    if(!response.ok)throw Error('Type sheet unavailable');
    const css=await response.text();
    if(css.includes('<'))throw Error('Unexpected type sheet');
    const files=[...css.matchAll(/url\("(\.\.\/fonts\/[\w-]+\.woff2)"\)/g)];
    const sources=await Promise.all(files.map(async ([,path])=>{
      const res=await fetch(new URL(path,url),{redirect:'error'});
      if(!res.ok)throw Error('Font unavailable');
      const blob=await res.blob();
      return new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result);
        reader.onerror=reject;
        reader.readAsDataURL(blob);
      });
    }));
    return files.reduce((sheet,[,path],i)=>sheet.replace(path,sources[i]),css);
  }

  function render(doc,place,job,typography){
    // Never bring third-party libraries, app loaders, service workers or
    // remote assets into a preview. The sandbox has no origin storage.
    for(const el of doc.querySelectorAll('script[src],link,base,iframe,object,embed,meta[http-equiv]'))el.remove();
    for(const script of [...doc.scripts]){
      // The two ANS chapters register their worker inside the main reader.
      if(script.textContent.includes('serviceWorker.register')){
        script.textContent=script.textContent.replace(/(['"])serviceWorker\1\s+in\s+navigator/g,'false');
      }
    }
    const policy=doc.createElement('meta');
    policy.httpEquiv='Content-Security-Policy';
    policy.content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'";
    const init=doc.createElement('script');
    init.textContent='('+isolate.toString()+')();';
    doc.head.prepend(policy,init);
    doc.documentElement.dataset.previewTheme=document.documentElement.dataset.theme||'light';
    doc.documentElement.dataset.previewSection=place.id;
    doc.documentElement.dataset.study='chapter';
    for(const prop of ['--read-size','--read-line','--read-width']){
      doc.documentElement.style.setProperty(prop,document.documentElement.style.getPropertyValue(prop));
    }
    // Linked stylesheets are stripped from the isolated document. Give its
    // reading surface the same palette as the dialog without loading any URLs.
    if(doc.documentElement.dataset.previewTheme==='arrakis'){
      const theme=getComputedStyle(document.documentElement);
      for(const key of ['rd-paper','rd-fg','rd-dim','rd-line','rd-accent','rd-soft','r-sm','r-md','r-lg']){
        doc.documentElement.style.setProperty('--'+key,theme.getPropertyValue('--'+key));
      }
    }
    const style=doc.createElement('style');
    style.textContent=typography+`
      html[data-preview-theme=arrakis] {
        color-scheme:dark;--paper:var(--rd-paper);--canvas-bg:var(--rd-paper);
        --ink-primary:var(--rd-fg);--ink-secondary:var(--rd-dim);--ink-muted:var(--rd-dim);
        --hairline:var(--rd-line);--brand-red:var(--rd-accent);--crimson:var(--rd-accent);
        --glass-surface:var(--rd-soft);--glass-elevated:var(--rd-soft);
        background:var(--rd-paper);color:var(--rd-fg);
      }
      html[data-preview-theme=arrakis] body {background:var(--rd-paper);color:var(--rd-fg)}
      html[data-preview-theme=arrakis] .mod :is(.glass,figure.stage,.read-table) {border-radius:var(--r-lg)}
      html,body {scroll-behavior:auto!important;scroll-padding:0!important;overflow-x:clip!important;min-width:0!important}
      html body {padding:0!important;margin:0!important;overflow-y:visible!important;font-family:Inter,system-ui,sans-serif}
      html body .cp-path {display:block!important;max-width:100%!important;width:100%!important;min-width:0!important;
        padding:0!important;margin:0!important;position:static!important;opacity:1!important;transform:none!important;box-sizing:border-box!important}
      html body .mod.cp-path {padding:18px clamp(14px,4vw,34px) 40px!important;overflow-wrap:anywhere}
      html body .mod.cp-path :is(h2,.mhead .micro,.kicker:first-child),html body .mod.cp-path > .micro:first-child {display:none!important}
      html body .mod.cp-path .mhead {padding:0;margin:0 0 12px}
      html body .mod.cp-path .src {white-space:normal;overflow-wrap:anywhere;min-width:0}
      html body .cp-omit,html body .mod :is(.bridge,.done-row,.bottom,.chk,[data-chk],[data-done],[id^="p-chk"],.mod-end,.mfoot,.nav-row,nav,dialog,.toolbar) {display:none!important}
      html body .mod a:not([href]) {color:inherit;text-decoration:none;pointer-events:none}
      html body .mod :is(h3,h4,figure) {scroll-margin-top:16px!important}
      html body .mod :is(button,input,select,textarea):not(figure *,.stage *,.lab *,.model *,.vs *) {display:none!important}
      html body .mod :is(.tablebox,.table-wrap,.tbl,.scroll-x) {max-width:100%;overflow-x:auto}
      html body .mod table {max-width:100%}
      html body .mod img {max-width:100%;height:auto}
      html body .mod svg {max-width:100%}
    `;
    doc.head.append(style);
    const frame=document.createElement('iframe');
    frame.setAttribute('sandbox','allow-scripts');
    frame.title='Preview of '+text($('#cp-title'));
    job.frame=frame;
    job.blob=URL.createObjectURL(new Blob(['<!doctype html>',doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'}));
    // Let the native reader mount the module, without its full-page header
    // offset fighting the preview's own section position.
    frame.src=job.blob+'#'+encodeURIComponent(place.module.id);
    $('.cp-body').append(frame);
  }
  function dispose(){
    if(!current)return;
    clearTimeout(current.timer);
    current.abort.abort();
    current.frame?.remove();
    if(current.blob)URL.revokeObjectURL(current.blob);
    current=null;
  }
  function fail(job){
    if(job!==current)return;
    dispose();
    state.hidden=false;
    $('.cp-state p').textContent=navigator.onLine?'This preview couldn’t load. Try again or open the original link.':'This chapter isn’t available offline yet. Reconnect and try again.';
    retry.hidden=false;
  }
  function resize(big){
    dialog.classList.toggle('cp-wide',big);
    expand.textContent=big?'Collapse':'Expand';
    expand.setAttribute('aria-pressed',String(big));
  }
  async function show(link){
    dispose();
    const url=new URL(link.href),job=current={abort:new AbortController()};
    open.href=url.href;
    $('#cp-title').textContent=text(link).replace(/^↔\s*/,'')||'Chapter preview';
    $('.cp-label').textContent='Chapter preview';
    $('.cp-state p').textContent='Loading chapter…';
    state.hidden=false;
    retry.hidden=true;
    retry.onclick=()=>show(link);
    resize(false);
    if(!dialog.open)dialog.showModal();
    job.timer=setTimeout(()=>fail(job),16000);
    try{
      const response=await fetch(url,{signal:job.abort.signal,redirect:'error'});
      if(!response.ok)throw Error('Chapter unavailable');
      // Keep the original chapter's embedded styles if an older offline
      // installation does not yet have all the shared fonts.
      typeSheet??=previewType().catch(()=>{typeSheet=null;return '';});
      const [html,typography]=await Promise.all([response.text(),typeSheet]);
      if(job!==current)return;
      const doc=new DOMParser().parseFromString(html,'text/html');
      if(!doc.querySelector('script[data-chapter][src$="/anki.js"]'))throw Error('Not a chapter');
      const place=destination(doc,url,link);
      const title=text(place.module.querySelector('h2'))||doc.title;
      const subject=url.pathname.split('/').at(-2);
      const name=subject==='pharma'?'Pharmacology':subject.replace(/[_-]/g,' ');
      $('#cp-title').textContent=title;
      $('.cp-label').textContent=name+' · '+place.label+' · '+place.module.id.slice(1);
      if(!url.hash)url.hash=place.id;
      open.href=url.href;
      render(doc,place,job,typography);
    }catch{fail(job);}
  }
  addEventListener('message',e=>{
    if(!current?.frame || e.source!==current.frame.contentWindow)return;
    const action=e.data?.chapterPreview;
    if(action==='ready'){
      clearTimeout(current.timer);
      state.hidden=true;
      current.frame.classList.add('cp-ready');
    }else if(action==='close')dialog.close();
    else if(action==='missing')fail(current);
  });
  $('.cp-close').onclick=()=>dialog.close();
  expand.onclick=()=>resize(!dialog.classList.contains('cp-wide'));
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('close',()=>{if(!dialog.open)dispose();});
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)dialog.close();
  });
  addEventListener('pagehide',()=>{if(dialog.open)dialog.close();dispose();});
  document.addEventListener('click',e=>{
    if(e.defaultPrevented || e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || dialog.open)return;
    const link=e.target.closest('a[href]');
    if(!link || link.closest('dialog,nav,footer,.ak-module,.read-bar,.read-cue,[download],[data-no-preview]') ||
       !link.closest('.mod,.bridge,[data-chapter-preview]') || (link.target && link.target!=='_self'))return;
    const url=new URL(link.href);
    if(!url.href.startsWith(root.href) || url.pathname===location.pathname || url.search ||
       !/^[\w-]+\/(?!index\.html$)[\w-]+\.html$/.test(url.pathname.slice(root.pathname.length)) ||
       /^(?:brain|tools)\//.test(url.pathname.slice(root.pathname.length)) || location.protocol==='file:')return;
    e.preventDefault();e.stopImmediatePropagation();
    show(link);
  },true);
})();
