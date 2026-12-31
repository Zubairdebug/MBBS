/* Reader support for all generations of study diagrams. The chapter owns
   the path geometry, step state, controls, captions and native decoders. */
(() => {
  'use strict';
  const chapter=document.currentScript.dataset.chapter;
  const root=document.documentElement;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const stages=[...document.querySelectorAll('[data-stage].stage,figure.stage')];
  const playSelector='[data-a="play"],[data-player="play"],[data-play]:is(button)';
  const pinSelector='[data-structure],[data-anat],[data-pin]';
  const recall=()=>root.dataset.recall==='1';
  const smooth=()=>motion.matches?'instant':'smooth';
  const label=b=>(b?.getAttribute('aria-label')||b?.textContent||'').trim();
  function pause(fig){
    const play=fig.querySelector(playSelector);
    const stop=fig.querySelector('[data-player="pause"]:not(:disabled)');
    if(stop)stop.click();
    else if(play && (/^pause\b/i.test(label(play))||fig.dataset.play==='1'))play.click();
    else if(typeof fig.pause==='function'&&fig.dataset.motion==='playing')fig.pause();
    fig.dataset.motion='paused';
  }
  const visible=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting && entry.target.dataset.motion==='playing')pause(entry.target);
    }
  });
  const pauseAll=()=>stages.filter(f=>f.dataset.motion==='playing'||f.dataset.play==='1').forEach(pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAll()});
  addEventListener('pagehide',pauseAll);
  motion.addEventListener('change',pauseAll);

  function center(windowEl,target){
    if(!target?.isConnected||windowEl.clientWidth>=windowEl.scrollWidth)return;
    if(target.classList.contains('model-pin')){
      windowEl.scrollTo({left:target.offsetLeft-windowEl.clientWidth/2,behavior:smooth()});
      return;
    }
    const frame=windowEl.getBoundingClientRect(),r=target.getBoundingClientRect();
    windowEl.scrollBy({left:r.left+r.width/2-frame.left-frame.width/2,behavior:smooth()});
  }
  function selectedPin(fig,source){
    const key=source.dataset.pin||source.dataset.structure||source.dataset.anat;
    const marks=[...fig.querySelectorAll('svg [data-structure],svg [data-pin],svg [data-anat]')];
    return marks.find(mark=>[mark.dataset.structure,mark.dataset.pin,mark.dataset.anat].includes(key));
  }

  // Only fixed, reviewed native coordinates are used for legacy diagrams.
  // Chapter-supplied ANAT maps and dynamic pins take precedence.
  const renal='Costanzo 7e p. 247 fig 6.2 · Golan 4e pp. 36–37';
  const portal='Golan 4e p. 44 fig 4-1';
  const synaptic='Golan 4e pp. 105–108 · fig 8-8';
  const ANAT={
    glomerulus:{
      title:'Glomerulus',terms:['glomerulus','glomerular capillaries'],source:renal,
      etymology:'Glomerulus means a little ball, describing the tuft of capillaries.',
      location:'It sits inside Bowman’s capsule in the renal cortex, at the start of a nephron.',
      normalFn:'Water and small dissolved substances pass from blood into the capsule. Blood cells and most proteins stay in the vessels.',
      clinical:'Only the unbound fraction of a drug is available for glomerular filtration.',
      points:{gen_ch01:{neph:[90,118]},renal_p1:{nephron:[87,102]},cns_part2:{lithium:[81,116]}}
    },
    proximal:{
      title:'Proximal tubule',terms:['proximal convoluted tubule','proximal tubule'],source:renal,
      etymology:'Proximal means near. This is the tubule nearest the renal corpuscle.',
      location:'The first stretch of the tubule leaves the capsule and winds through the cortex before the descending limb.',
      normalFn:'Its cells return much of the filtered salt and water to blood and can secrete organic compounds into the tubule.',
      clinical:'Competition for a secretion transporter can reduce the renal clearance of another drug.',
      points:{gen_ch01:{neph:[217,206]},renal_p1:{nephron:[186,117]},cns_part2:{lithium:[186,116]}}
    },
    collecting:{
      title:'Collecting duct',terms:['collecting duct'],source:'Costanzo 7e p. 247 fig 6.2, pp. 304–306',
      etymology:'The duct collects fluid from several nephrons.',
      location:'It runs from the cortex toward the papilla, receiving fluid from connecting tubules.',
      normalFn:'Vasopressin changes how readily water crosses the duct wall and so helps determine urine concentration.',
      clinical:'When the duct responds poorly to vasopressin, the kidney loses more water in the urine.',
      points:{renal_p1:{nephron:[492,342]},gen_ch01:{neph:[681,220]}}
    },
    portal:{
      title:'Portal vein',terms:['hepatic portal vein','portal vein'],source:portal,
      etymology:'Porta means gate. This vein brings blood to the gateway of the liver.',
      location:'It carries venous blood from much of the digestive tract to the liver.',
      normalFn:'Substances absorbed into gut capillaries reach the liver before entering the general circulation.',
      clinical:'Liver metabolism on this first passage can reduce how much of an oral dose reaches the circulation.',
      points:{gen_ch01:{route:[218,205]}}
    },
    axon:{
      title:'Axon',terms:['axon','axon shaft'],source:synaptic,
      etymology:'The name comes from the Greek for axis, the long conducting part of a neuron.',
      location:'The shaft approaches the expanded nerve ending from the left.',
      normalFn:'An electrical impulse travels along the axon toward the presynaptic terminal.',
      clinical:'Sodium channel blockade can interrupt impulse conduction before the signal reaches the terminal.',
      points:{cns_part1:{synapse:[52,120]}}
    },
    vesicle:{
      title:'Synaptic vesicle',terms:['synaptic vesicles','synaptic vesicle','vesicles'],source:synaptic,
      etymology:'Vesicle means a small sac.',
      location:'These membrane-bound sacs lie inside the nerve ending, near the release surface.',
      normalFn:'Fusion with the presynaptic membrane releases stored transmitter into the cleft.',
      clinical:'Blocking vesicle fusion reduces transmitter release even when an impulse arrives.',
      points:{cns_part1:{synapse:[292,143]}}
    },
    cleft:{
      title:'Synaptic cleft',terms:['synaptic cleft'],source:synaptic,
      etymology:'A cleft is a narrow gap. Synapse describes the junction between communicating cells.',
      location:'The cleft lies between the releasing terminal and the receiving cell.',
      normalFn:'Released transmitter crosses the gap to reach receptors on the opposite membrane.',
      clinical:'Inhibiting reuptake can prolong the time a transmitter remains available to stimulate receptors.',
      points:{cns_part1:{synapse:[334,238]}}
    }
  };
  const landmarks=Object.entries(ANAT).filter(([,info])=>info.points[chapter]);
  const active=new Map();
  function make(tag,cls,text){
    const element=document.createElement(tag);
    element.className=cls;
    if(text)element.textContent=text;
    return element;
  }
  function reset(fig){
    const selected=active.get(fig);
    if(!selected)return;
    selected.setAttribute('aria-pressed','false');
    fig.querySelector('.model-card').hidden=true;
    active.delete(fig);
  }
  function show(fig,button,info){
    if(recall())return;
    pause(fig);
    reset(fig);
    // Keep the native site picker, caption and highlighted region together.
    const action=fig.dataset.stage==='nephron'?{glomerulus:'step:0',proximal:'step:1',collecting:'step:5'}:
      fig.dataset.stage==='synapse'?{axon:'n:s1',vesicle:'n:s3',cleft:'n:s7'}:null;
    const native=action?.[button.dataset.point];
    if(native){
      const target=fig.querySelector('[data-set="'+native+'"]');
      target?.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    }
    active.set(fig,button);
    button.setAttribute('aria-pressed','true');
    const card=fig.querySelector('.model-card');
    card.replaceChildren();
    const top=make('div','model-head');
    const close=make('button','read-btn','Close');
    close.type='button';
    close.onclick=()=>{reset(fig);button.focus({preventScroll:true})};
    top.append(make('h4','',info.title),close);
    card.append(top);
    for(const [field,title] of [['etymology','Name'],['location','Location'],['normalFn','Function'],['clinical','Clinical link']]){
      const p=make('p','');
      p.append(make('strong','',title+' · '),info[field]);
      card.append(p);
    }
    card.append(make('small','src',info.source));
    card.hidden=false;
    // Wait for the chapter's own picker and any pending zoom to finish
    // layout before centering. The active point can move with the viewport.
    requestAnimationFrame(()=>{
      if(active.get(fig)===button)center(button.parentElement,button);
    });
  }
  function addLandmarks(fig,viewport,svg,entries){
    const card=make('section','model-card');
    card.hidden=true;
    card.setAttribute('aria-label','Structure card');
    card.setAttribute('aria-live','polite');
    viewport.after(card);
    const pins=entries.map(([key,info])=>{
      const button=make('button','model-pin');
      button.type='button';
      button.dataset.point=key;
      button.dataset.xy=info.points[chapter][fig.dataset.stage].join(' ');
      button.setAttribute('aria-label',info.title);
      button.setAttribute('aria-pressed','false');
      button.onclick=()=>active.get(fig)===button?reset(fig):show(fig,button,info);
      viewport.append(button);
      return [button,info.points[chapter][fig.dataset.stage]];
    });
    // getScreenCTM accounts for aspect ratio, scroll, split view and zoom.
    function position(){
      const matrix=svg.getScreenCTM();
      if(!matrix||!svg.clientWidth)return;
      const frame=viewport.getBoundingClientRect();
      for(const [button,[x,y]] of pins){
        const pt=new DOMPoint(x,y).matrixTransform(matrix);
        button.style.left=pt.x-frame.left+viewport.scrollLeft-viewport.clientLeft+'px';
        button.style.top=pt.y-frame.top+viewport.scrollTop-viewport.clientTop+'px';
      }
      const selected=active.get(fig);
      if(selected)center(viewport,selected);
    }
    const size=new ResizeObserver(position);
    size.observe(svg);size.observe(viewport);
    position();
  }

  const installed=new WeakSet();
  function attach(fig){
    const svg=[...fig.querySelectorAll('svg[viewBox]')].find(s=>s.viewBox.baseVal.width>200);
    if(!svg)return;
    const viewport=svg.parentElement;
    if(installed.has(viewport))return;
    installed.add(viewport);
    fig.dataset.model=fig.dataset.stage||fig.id;
    viewport.classList.add('model-window');
    const vb=svg.viewBox.baseVal;
    // Use the smallest regular label to choose a legible zoom level.
    // Tiny symbols inside a molecule do not determine the zoom.
    const sizes=[...svg.querySelectorAll('text')].map(t=>parseFloat(getComputedStyle(t).fontSize)).filter(s=>s>=11);
    const minimum=Math.min(16,...sizes);
    viewport.style.setProperty('--model-width',Math.ceil(vb.width*17/minimum)+'px');
    if(!viewport.hasAttribute('tabindex'))viewport.tabIndex=0;
    if(!viewport.hasAttribute('aria-label'))viewport.setAttribute('aria-label','Scrollable diagram');
    if(!viewport.hasAttribute('role'))viewport.setAttribute('role','group');
    const entries=landmarks.filter(([,a])=>a.points[chapter][fig.dataset.stage]);
    if(entries.length)addLandmarks(fig,viewport,svg,entries);
    visible.observe(fig);
  }
  for(const fig of stages){
    attach(fig);
    // Some readers mount the figure after navigation. Do not observe the
    // thousands of attribute changes inside an animating SVG.
    new MutationObserver(()=>attach(fig)).observe(fig,{childList:true});
    fig.addEventListener('click',event=>{
      const target=event.target.closest('button,[data-pin],[data-anat],[data-structure],[data-set]');
      if(!target)return;
      if(target.matches(playSelector+', [data-player="pause"]')){
        queueMicrotask(()=>{
          const play=fig.querySelector(playSelector);
          const playing=fig.dataset.play==='1'||/pause/i.test(label(play))||
            !!fig.querySelector('[data-player="pause"]:not(:disabled)');
          fig.dataset.motion=playing?'playing':'paused';
        });
      }
      if(target.matches('[data-set],[data-a=next],[data-a=prev],[data-a=play]'))reset(fig);
      if(target.matches('[data-a=reset],[data-reset],[data-player=reset]')){
        reset(fig);
        fig.dataset.motion='paused';
      }
      if(target.matches(pinSelector)){
        requestAnimationFrame(()=>{
          const view=fig.querySelector('.model-window');
          if(view)center(view,selectedPin(fig,target));
        });
      }
    },true);
    fig.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&active.has(fig)){
        const pin=active.get(fig);
        reset(fig);pin.focus({preventScroll:true});event.stopPropagation();
      }
    });
  }
  if(!landmarks.length)return;
  // Bind only complete, unambiguous names. Never nest a link or replace
  // an existing Full Forms, notebook, dictionary or native ANAT target.
  const terms=landmarks.flatMap(([key,info])=>info.terms.map(term=>[key,term])).sort((a,b)=>b[1].length-a[1].length);
  const pattern=new RegExp('\\b('+terms.map(([,term])=>term.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).join('|')+')\\b','i');
  function linkParagraph(p){
    if(p.closest('figure,dialog,aside,button,summary,.ak,.src,.read-bar,.model-card,.mono,.micro,.q,.qs')||p.querySelector('.model-term'))return;
    const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const t=walker.currentNode;
      if(t.parentElement.closest('a,button,abbr,svg,mark,code,[tabindex],[role=button],.anat-term,.gl-in,[contenteditable]'))continue;
      if(t.parentElement.closest('dfn') && !p.closest('.mod')?.querySelector('[data-stage="synapse"]'))continue;
      const m=t.data.match(pattern);
      if(!m)continue;
      if(m[0].toLowerCase()==='vesicles'&&!p.closest('.mod')?.querySelector('[data-stage="synapse"]'))continue;
      const key=terms.find(([,term])=>term===m[0].toLowerCase())[0];
      const points=ANAT[key].points[chapter];
      const options=stages.filter(f=>points[f.dataset.stage]);
      const fig=options.find(f=>f.closest('.mod')===p.closest('.mod'))||options[0];
      if(!fig)continue;
      const term=make('span','model-term',m[0]);
      term.setAttribute('role','button');
      term.setAttribute('aria-label',m[0]+' — show on model');
      term.tabIndex=recall()?-1:0;
      term.onclick=()=>{
        if(recall()||!getSelection().isCollapsed)return;
        const mod=fig.closest('.mod');
        const visit=()=>{
          const button=fig.querySelector('[data-point="'+key+'"]');
          if(!button||!fig.offsetWidth)return false;
          show(fig,button,ANAT[key]);
          button.focus({preventScroll:true});
          button.parentElement.scrollIntoView({behavior:smooth(),block:'center'});
          return true;
        };
        if(visit())return;
        const jump=document.querySelector('[data-go="'+mod.id.slice(1)+'"]');
        if(jump)jump.click();
        else location.hash=mod.id;
        const start=performance.now();
        function ready(){
          if(!visit()&&performance.now()-start<1500)requestAnimationFrame(ready);
        }
        requestAnimationFrame(ready);
      };
      term.onkeydown=e=>{
        if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();term.click()}
      };
      const part=t.splitText(m.index);part.splitText(m[0].length);
      part.replaceWith(term);
      break;
    }
  }
  for(const mod of document.querySelectorAll('.mod')){
    mod.querySelectorAll('p,li').forEach(linkParagraph);
    new MutationObserver(changes=>{
      for(const change of changes)for(const el of change.addedNodes){
        if(el.nodeType!==1||el.namespaceURI!=='http://www.w3.org/1999/xhtml'||el.closest('figure,svg,.ak,.model-term'))continue;
        if(el.matches('p,li'))linkParagraph(el);
        else el.querySelectorAll('p,li').forEach(linkParagraph);
      }
    }).observe(mod,{subtree:true,childList:true});
  }
  new MutationObserver(()=>{
    if(recall())active.forEach((_,fig)=>reset(fig));
    document.querySelectorAll('.model-term').forEach(t=>{
      t.tabIndex=recall()?-1:0;
      t.setAttribute('aria-disabled',String(recall()));
    });
  }).observe(root,{attributes:true,attributeFilter:['data-recall']});
})();
