/* One catalogue for the QBank, its history and its mistake deck. Keep
   the Step 1 indices first for saved sessions from earlier versions. */
(() => {
  'use strict';
  const bank = window.MBBS_QBANK, data = window.MBBS_PRACTICE;
  const graph = window.BRAIN, chapters = graph?.chapters || [];
  const $ = id => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const origin = chapters.find(c => c.id === params.get('chapter'));
  const actions = ['exam','cards','mistakes'];
  if (bank && data) {
    const items = bank.items.concat(data.prof);
    window.MBBS_QBANK = {...bank, items, total:items.length, includesProf:true};
  }
  function modules() {
    const id = $('chapter').value, field = $('practiceModule');
    field.replaceChildren(new Option(id ? 'Whole chapter' : 'Select a chapter first',''));
    field.disabled = !id;
    if (!id) return;
    const topics = new Map(graph?.modules.filter(m => chapters[m.c].id === id).map(m => [m.m,m.title]));
    for (const q of window.MBBS_QBANK.items) {
      if (q.chapter.id === id && !topics.has(q.m)) topics.set(q.m,'');
    }
    for (const [m,title] of [...topics].sort(([a],[b])=>a-b)) {
      field.add(new Option('Module ' + m + (title ? ' · ' + title : ''),m));
    }
  }
  function scope() {
    // Multi-chapter picks belong to the question block only. Companion
    // dialogs must not inherit a hidden chapter from the single selectors.
    if ($('singleScope')?.hidden) return {chapter:'', module:0, subject:''};
    return {chapter:$('chapter').value, module:Number($('practiceModule').value), subject:$('subject').value};
  }
  const names = {us:'USMLE Step 1',mech:'Mechanism',viva:'Prof Viva',dose:'Dose',morph:'Morphology'};
  const text = s => {
    const template = document.createElement('template');
    template.innerHTML = String(s).replace(/<\/?(?:p|br|li)\b[^>]*>/gi,'\n');
    return template.content.textContent.trim().replace(/\n{3,}/g,'\n\n');
  };
  function revision(initial='') {
    const dialog=$('revision'), filter=$('cardFilter'), track=$('cardTrack');
    const subject=$('cardSubject'), chapter=$('cardChapter'), topic=$('cardModule');
    const reason=$('cardReason'), why=$('cardReasonFilter'), warning=$('cardWarning');
    const flip=$('cardFlip'), skip=$('cardSkip'), shaky=$('cardShaky'), known=$('cardKnown');
    const review=window.mbbsCardReview, start=scope();
    const subjects=new Map(window.MBBS_QBANK.items.map(q=>[q.chapter.id,q.chapter.subject]));
    const byId=new Map(chapters.map(c=>[c.id,c]));
    const keyOf=r=>review.reasonId(r.c.shaky,r.x.id,r.personal);
    let deck=[], pos=0, storage;
    const select=(field,label,rows,value)=>{
      field.replaceChildren(new Option(label,''));
      for(const [id,title] of rows) field.add(new Option(title,id));
      if(value && Array.from(field.options).some(o=>o.value===String(value)))field.value=value;
    };
    function modulesFor(value){
      const ci=chapters.findIndex(c=>c.id===chapter.value);
      const topics=graph.modules.filter(m=>m.c===ci).map(m=>[m.m,m.m+' · '+m.title]);
      select(topic,'All modules',topics,value);
      topic.disabled=ci<0;
      $('linkedCards').hidden=!chapter.value || !window.ankingScope;
      $('linkedCards').textContent=topic.value?'Study this module in AnKing':'Study this chapter in AnKing';
    }
    function chaptersFor(value,module){
      const options=chapters.filter(c=>!subject.value||subjects.get(c.id)===subject.value);
      select(chapter,'All chapters',options.map(c=>[c.id,c.title]),value);
      modulesFor(module);
    }
    function info(){
      $('collectionHint').textContent=filter.value==='shaky'
        ? 'Cards you marked Shaky. Choose Got it to remove a mark.'
        : filter.value==='notes' ? 'Your flashcards made from highlighted passages.'
        : 'Chapter flashcards. Mark difficult cards Shaky to practise them again.';
      const c=byId.get(chapter.value);
      const labels=[c?.short||subject.value||'All subjects'];
      if(topic.value)labels.push('Module '+topic.value);
      labels.push(track.selectedOptions[0].textContent);
      if(why.value)labels.push(review.reasons[why.value]);
      $('revisionScope').textContent=labels.join(' · ');
    }
    const matches=(c,x)=>{
      if(!c || (subject.value && subjects.get(c.id)!==subject.value) ||
         (chapter.value && c.id!==chapter.value) || (topic.value && +topic.value!==x.m)) return false;
      const t=review.track(x);
      return !track.value || t==='both' || t===track.value;
    };
    function collect(){
      const result=[], seen=new Set(), reasons=storage.allReasons();
      function include(r){
        const key=keyOf(r);
        if(seen.has(key) || (filter.value==='shaky' && !r.marked))return;
        r.why=r.marked && Object.hasOwn(review.reasons,reasons[key]) ? reasons[key] : '';
        if(why.value && r.why!==why.value)return;
        seen.add(key);
        result.push(r);
      }
      if(filter.value!=='notes')for(const c of chapters){
        if(chapter.value && c.id!==chapter.value)continue;
        if(subject.value && subjects.get(c.id)!==subject.value)continue;
        const ids=storage.flags(c.shaky);
        for(const x of data.flashcards[c.id]||[]){
          if(matches(c,x))include({c,x,marked:ids.has(x.id)});
        }
      }
      if(filter.value==='notes'||filter.value==='shaky'){
        for(const x of window.mbbsNotebook?.cards()||[]){
          const c=byId.get(x.chapter);
          if(matches(c,x))include({c,x,personal:true,marked:x.shaky});
        }
      }
      return result;
    }
    function draw(open=false){
      const row=deck[pos];
      warning.textContent='';
      flip.hidden=false;
      skip.hidden=!row;
      shaky.hidden=known.hidden=$('cardBack').hidden=true;
      $('cardReasonRow').hidden=true;
      $('cardCount').textContent='';
      $('cardBack').textContent='';
      if(!row){
        const finished=!!deck.length;
        $('cardFront').textContent=finished?'Review complete':filter.value==='shaky'?'No shaky cards match these filters.':'No cards match these filters.';
        flip.textContent=finished?'Review again':'Reset filters';
        flip.onclick=finished?()=>reset():clear;
        if(!finished)warning.textContent=filter.value==='shaky'?'Mark a flashcard shaky in a chapter or here to add it to this collection.':'Try another subject or include both exams.';
        if(!finished && !filter.value && !why.value && chapter.value){
          const assigned=(data.flashcards[chapter.value]||[]).some(x=>!topic.value || x.m===Number(topic.value));
          if(!assigned && topic.value){
            warning.textContent='This module has no built-in cards. You can review the rest of this chapter.';
            flip.textContent='Use whole chapter';
            flip.onclick=()=>{topic.value='';reset();};
          }else if(assigned && track.value){
            warning.textContent='No cards match this exam filter here.';
            flip.textContent='Show both exams here';
            flip.onclick=()=>{track.value='';reset();};
          }
        }
        return;
      }
      const {c,x,personal,marked}=row;
      const label=names[x.tag] || [x.tag].flat().join(' · ');
      const tag=track.value && review.track(x)==='both' && !personal && !Array.isArray(x.tag) ? label+' · Both exams' : label;
      $('cardCount').textContent=(pos+1)+' / '+deck.length+' · '+c.short+' · Module '+x.m+' · '+tag+(marked?' · Shaky':'');
      $('cardFront').textContent=personal?x.f:text(x.f);
      $('cardBack').textContent=personal?x.b:text(x.b)+(x.src?'\n\n'+text(x.src):'');
      reason.value=row.why;
      $('cardReasonRow').hidden=!marked;
      $('reasonHint').textContent=marked?'':'Saved when you choose Shaky.';
      $('reasonHint').hidden=marked;
      shaky.textContent=marked?'Still shaky':'Shaky';
      flip.textContent='Show answer';
      function reveal(){
        flip.hidden=true;
        shaky.hidden=known.hidden=$('cardBack').hidden=$('cardReasonRow').hidden=false;
      }
      flip.onclick=()=>{reveal();shaky.focus({preventScroll:true});};
      if(open)reveal();
    }
    function reset(preserve=false){
      const previous=preserve&&deck[pos], revealed=previous&&flip.hidden;
      const resume=preserve?pos:0;
      info();
      try{
        storage=review.store(localStorage);
        deck=collect();
        const found=previous?deck.findIndex(r=>keyOf(r)===keyOf(previous)):-1;
        pos=found>=0?found:Math.min(resume,Math.max(0,deck.length-1));
        draw(revealed&&found>=0);
      }catch{
        pos=0;deck=[];draw();warning.textContent='Cannot read saved ratings. Check browser storage and retry.';
      }
    }
    function clear(){
      filter.value=track.value=subject.value=why.value='';
      chaptersFor();
      reset();
    }
    function next(mark){
      const row=deck[pos];
      if(!row)return;
      const {c,x,personal}=row;
      if(mark!==undefined){
        try{
          if(personal){
            window.mbbsNotebook.rate(x,mark);
            storage.explain(c.shaky,x.id,mark?reason.value:'',true);
          }else storage.rate(c.shaky,x,mark,mark?reason.value:'');
          dispatchEvent(new Event('cards:changed'));
        }catch(error){
          warning.textContent=error.message==='OLD_EDITION'
            ? 'Open this chapter once to update its older progress, then try again.'
            : 'Could not save this rating. Check storage or reopen the deck and retry.';
          return;
        }
      }
      pos++;draw();dialog.scrollTop=0;flip.focus({preventScroll:true});
    }
    function refresh(e){
      if(!dialog.open)return;
      if(e.type==='storage' && e.key && !e.key.endsWith('_shaky_cards') && e.key!=='physio_ch01_shaky_viva' &&
         e.key!==review.reasonsKey && e.key!=='mbbs_annotations_v1')return;
      reset(true);
    }
    filter.value=initial==='shaky'?'shaky':'';
    const exam=$('examFilter').value;
    // A direct "all shaky cards" link stays global unless it supplied an exam.
    const scoped=initial!=='shaky' || params.has('track');
    track.value=scoped && (exam==='mbbs'||exam==='us') ? exam : '';
    review.options(reason,'No reason selected');
    review.options(why,'All reasons');
    select(subject,'All subjects',Array.from(new Set(subjects.values())).sort().map(s=>[s,s]),start.subject||subjects.get(start.chapter));
    chaptersFor(start.chapter,start.module);
    $('cardFilters').open=false;
    subject.onchange=()=>{chaptersFor();reset();};
    chapter.onchange=()=>{modulesFor();reset();};
    topic.onchange=filter.onchange=track.onchange=why.onchange=()=>reset();
    $('cardReset').onclick=clear;
    reason.onchange=()=>{
      const row=deck[pos];
      if(!row?.marked)return;
      try{
        storage.explain(row.c.shaky,row.x.id,reason.value,row.personal);
        row.why=reason.value;
        $('reasonHint').hidden=false;
        $('reasonHint').textContent=row.why?'Reason saved.':'Reason removed.';
        warning.textContent='';
        dispatchEvent(new Event('cards:changed'));
        if(why.value && row.why!==why.value)reset(true);
      }catch{reason.value=row.why;warning.textContent='Could not save the reason. Check browser storage.';}
    };
    $('linkedCards').onclick=()=>{dialog.close();window.ankingScope(chapter.value,Number(topic.value));};
    $('revisionClose').onclick=()=>dialog.close();
    shaky.onclick=()=>next(true);
    known.onclick=()=>next(false);
    skip.onclick=()=>next();
    dialog.onkeydown=e=>{
      if(e.code==='Space'&&!e.repeat&&!flip.hidden&&!e.target.closest('button,select,summary')){e.preventDefault();flip.click();}
    };
    const events=['storage','hubsync:cards','hubsync:annotations'];
    events.forEach(name=>addEventListener(name,refresh));
    dialog.addEventListener('close',()=>events.forEach(name=>removeEventListener(name,refresh)),{once:true});
    reset();
    dialog.showModal();
    dialog.scrollTop=0;
  }
  function init(beforeReturn, retry) {
    window.practiceRetry = retry;
    $('flashcards').onclick = () => revision();
    const back = $('returnChapter');
    if (!data || !window.mbbsCardReview || !graph) {
      $('flashcards').disabled=true;
      $('bankInfo').textContent='Flashcards unavailable. Reconnect and reload.';
    }
    if (!data) {
      const exam=$('setup').elements.track;
      exam.value='us';
      exam.disabled=true;
      $('bankInfo').textContent='MBBS and cards unavailable. Reconnect and reload.';
    }
    if (!origin && !$('flashcards').disabled && location.hash==='#shaky-cards') {
      revision('shaky');
      history.replaceState(history.state,'',location.pathname+location.search);
      return true;
    }
    if (!origin) return false;
    // A disease lesson borrows a real chapter scope. Only a known lesson
    // can override the return destination, never a URL from the query.
    const disease = params.get('disease') === 'tuberculosis' &&
      origin.id === 'abx_part2' && params.get('module') === '2';
    if (disease) back.textContent = '← Return to tuberculosis';
    for (const id of ['revision','mistakes']) {
      const button = back.cloneNode(true);
      button.removeAttribute('id');
      button.hidden = false;
      button.onclick = () => back.click();
      $(id).append(button);
    }
    back.hidden = false;
    back.onclick = async () => {
      if (!await beforeReturn()) return;
      if (disease) {
        location.assign('./diseases/tuberculosis.html#practice');
        return;
      }
      const target = new URL('./'+origin.path,location.href);
      const m = Number(params.get('reading'));
      if (m>0 && m<=origin.modules) target.hash='m'+m;
      if (/^\d+$/.test(params.get('y'))) target.searchParams.set('readY',params.get('y'));
      if (/^[a-z0-9]+$/.test(params.get('from') || '')) target.searchParams.set('resume',params.get('from'));
      location.assign(target.href);
    };
    $('chapter').value = origin.id;
    modules();
    const m = params.get('module');
    if (m && /^\d+$/.test(m)) {
      const field = $('practiceModule');
      if (![...field.options].some(o=>o.value===m)) field.add(new Option('Module '+m,m));
      field.value = m;
    }
    const action = params.get('practice');
    if (!actions.includes(action)) return false;
    // A reload during a block should resume it, never restart the launch.
    const url = new URL(location.href);
    url.searchParams.delete('practice');
    // Direct lesson links can lack a reader token. Give each launch its own
    // session identity so a reload cannot restore a different chapter's block.
    if (!url.searchParams.has('from')) url.searchParams.set('from',Date.now().toString(36));
    addEventListener('pageshow',()=>history.replaceState(history.state,'',url),{once:true});
    if (action === 'cards' && !$('flashcards').disabled) revision('chapter');
    if (action === 'mistakes') window.openMistakeDeck?.(origin.id,Number(m));
    return true;
  }
  window.studyPractice = {modules, scope, init, openCards:revision};
})();
