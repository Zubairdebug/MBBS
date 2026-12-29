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
    return {chapter:$('chapter').value, module:Number($('practiceModule').value), subject:$('subject').value};
  }
  const names = {us:'USMLE Step 1',mech:'Mechanism',viva:'Prof Viva',dose:'Dose',morph:'Morphology'};
  const text = s => {
    const template = document.createElement('template');
    template.innerHTML = String(s).replace(/<\/?(?:p|br|li)\b[^>]*>/gi,'\n');
    return template.content.textContent.trim().replace(/\n{3,}/g,'\n\n');
  };
  function revision() {
    const dialog = $('revision'), filter = $('cardFilter'), {chapter,module,subject} = scope();
    const allowed = new Set(window.MBBS_QBANK.items.filter(q=>!subject || q.chapter.subject === subject).map(q=>q.chapter.id));
    const all = chapters.flatMap(c => !allowed.has(c.id) || (chapter && c.id !== chapter) ? [] :
      (data?.flashcards[c.id] || []).filter(x=>!module || x.m===module).map(x=>({c,x, key:c.shaky+'cards'})));
    $('revisionScope').textContent = $('scopeLabel').textContent || 'All chapters';
    $('linkedCards').hidden = !chapter || !window.ankingScope;
    $('linkedCards').onclick = () => {dialog.close(); window.ankingScope(chapter,module);};
    $('revisionClose').onclick = () => dialog.close();
    const flip = $('cardFlip'), skip = $('cardSkip'), shaky = $('cardShaky'), known = $('cardKnown');
    let pos, deck;
    function flags(key) {
      const rows = JSON.parse(localStorage.getItem(key) || '[]');
      if (!Array.isArray(rows)) throw Error();
      return new Set(rows);
    }
    function draw() {
      const item = deck[pos];
      shaky.hidden = known.hidden = $('cardBack').hidden = true;
      skip.hidden = !item;
      flip.hidden = false;
      flip.textContent = item ? 'Show answer' : deck.length ? 'Review again' : 'Reset filters';
      $('cardCount').textContent = '';
      $('cardWarning').textContent = '';
      if (!item) {
        $('cardFront').textContent = !data ? 'Cards unavailable. Reconnect and reload.' : deck.length ?
          'Review complete' : 'No cards match this selection.';
        flip.onclick = () => {
          if (!deck.length) {
            filter.value = '';
            if (!all.length) { dialog.close(); $('resetFilters').click(); return; }
          }
          reset();
        };
        return;
      }
      const {c,x,key,personal} = item;
      const tag = names[x.tag] || [x.tag].flat().join(' · ');
      $('cardCount').textContent = (pos+1)+' / '+deck.length+' · '+c.short+' · Module '+x.m+' · '+tag;
      try { if (personal ? x.shaky : flags(key).has(x.id)) $('cardCount').textContent += ' · Shaky'; } catch {}
      $('cardFront').textContent = personal ? x.f : text(x.f);
      $('cardBack').textContent = personal ? x.b : text(x.b) + (x.src ? '\n\n'+text(x.src) : '');
      flip.onclick = () => {
        flip.hidden = true;
        shaky.hidden = known.hidden = $('cardBack').hidden = false;
        shaky.focus({preventScroll:true});
      };
    }
    function next(mark) {
      const {key,x,c,personal} = deck[pos];
      if (mark !== undefined && personal) {
        try { window.mbbsNotebook.rate(x,mark); }
        catch { $('cardWarning').textContent='Could not update this highlight. Reopen your cards to retry.';return; }
      } else if (mark !== undefined) {
        try {
          const ids = flags(key);
          if (mark) ids.add(x.id); else ids.delete(x.id);
          localStorage.setItem(key,JSON.stringify([...ids]));
          if (c.id==='ans_part1' || c.id==='ans_part2') {
            const knownKey=c.shaky.replace(/shaky_$/, 'known');
            const learned=flags(knownKey);
            if (mark) learned.delete(x.id); else learned.add(x.id);
            localStorage.setItem(knownKey,JSON.stringify([...learned]));
          }
        } catch { $('cardWarning').textContent = 'Could not save the rating. Check storage or skip this card.'; return; }
      }
      pos++; draw(); dialog.scrollTop=0; flip.focus({preventScroll:true});
    }
    function reset() {
      pos = 0;
      const cache = new Map();
      try {
        const selected=$('setup').elements.track.value==='us'?'USMLE':'MBBS';
        const personal=(window.mbbsNotebook?.cards() || []).filter(x=>allowed.has(x.chapter) &&
          (!chapter || x.chapter===chapter) && (!module || module===x.m) &&
          (x.track==='Both' || x.track===selected)).map(x=>({x,c:chapters.find(c=>c.id===x.chapter),personal:true}));
        $('revisionScope').textContent=($('scopeLabel').textContent || 'All chapters')+
          (filter.value==='notes'?' · '+selected:'');
        deck = filter.value==='notes' ? personal : all.filter(({key,x})=>{
          if (!filter.value) return true;
          if (filter.value === 'shaky') {
            if (!cache.has(key)) cache.set(key,flags(key));
            return cache.get(key).has(x.id);
          }
          return (filter.value === 'us' ? /^(us$)|USMLE/i : /viva/i).test(String(x.tag));
        });
        if (filter.value==='shaky') deck.push(...personal.filter(({x})=>x.shaky));
        draw();
        if(filter.value==='notes' && !deck.length) $('cardWarning').textContent='Add a flashcard question to a highlight or switch exam tracks.';
      } catch { deck=[]; draw(); $('cardWarning').textContent='Cannot read saved ratings. Check browser storage.'; }
    }
    filter.value = '';
    filter.onchange = reset;
    shaky.onclick = () => next(true);
    known.onclick = () => next(false);
    skip.onclick = () => next();
    dialog.onkeydown = e => {
      if (e.code==='Space' && !e.repeat && !flip.hidden && !e.target.closest('button,select')) {e.preventDefault();flip.click();}
    };
    reset();
    dialog.showModal();
  }
  function init(beforeReturn, retry) {
    window.practiceRetry = retry;
    $('flashcards').onclick = revision;
    const back = $('returnChapter');
    if (!data) {
      $('flashcards').disabled=true;
      $('setup').elements.track[1].disabled=true;
      $('bankInfo').textContent='MBBS and cards unavailable. Reconnect and reload.';
    }
    if (!origin) return false;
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
    addEventListener('pageshow',()=>history.replaceState(history.state,'',url),{once:true});
    if (action === 'cards') revision();
    if (action === 'mistakes') window.openMistakeDeck?.(origin.id,Number(m));
    return true;
  }
  window.studyPractice = {modules, scope, init};
})();
