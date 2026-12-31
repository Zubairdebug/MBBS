/* The QBank AnKing tab owns navigation and presentation only. Daily review,
   deck definitions, the card reader and map still use the same schedules. */
((root) => {
  'use strict';
  const number=n=>n.toLocaleString('en');
  function counts(ids,schedule,day,now=Date.now()) {
    let fresh=0,learning=0,due=0;
    for (const id of ids) {
      const row=schedule[id];
      if (!row) fresh++;
      else if (row.learning ?? row.ivl===1) learning++;
      else if (row.due<=day && !(row.at>now)) due++;
    }
    return {fresh,learning,due};
  }
  if (typeof module!=='undefined') { module.exports={counts}; return; }

  const $=id=>document.getElementById(id);
  const panel=$('anking'), setup=$('setup'), api=root.ankingDaily;
  let generation=0, timer, savedInfo, pause=false;
  const title=document.title;
  const active=()=>!panel.hidden && !setup.hidden;
  const status=()=>root.ankingMistakes?.status();
  function updateMap() {
    $('akMap').href=$('setupMap').href;
  }
  function row(parent,name,id,values) {
    const button=document.createElement('button');
    button.type='button';
    button.className='ak-deck-row';
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-label',name+' · '+values.fresh+' new, '+values.learning+' learning, '+values.due+' due');
    for (const text of [name,...[values.fresh,values.learning,values.due].map(number)]) {
      const span=document.createElement('span');
      span.textContent=text;
      button.append(span);
    }
    button.onclick=()=>api.custom(id);
    parent.append(button);
  }
  function collection(pack) {
    const data=api.schedule(), day=api.today(), rows=$('akDeckRows');
    const all=counts(Array.from({length:pack.total},(_,i)=>i).filter(id=>!pack.retired?.has(id)),data,day);
    const expanded=new Set([...rows.querySelectorAll('details[open]')].map(d=>d.dataset.subject));
    const scope=root.studyPractice?.scope() || {};
    rows.replaceChildren();
    row(rows,'All cards','all',all);
    function section(key,name) {
      const group=document.createElement('details'),heading=document.createElement('summary');
      group.dataset.subject=key;
      group.open=expanded.has(key);
      heading.textContent=name;
      group.append(heading);
      rows.append(group);
      return group;
    }
    const decks=Object.entries(pack.decks || {}).sort(([,a],[,b])=>a.name.localeCompare(b.name));
    if (decks.length) {
      const group=section('original','Original Anki decks · '+number(decks.length));
      for (const [id,deck] of decks) {
        row(group,deck.name.replaceAll('::',' › '),'deck:'+id,counts(deck.ids,data,day));
      }
    }
    const subjects=new Set([...pack.chapters.map(c=>c.subject),...Object.keys(pack.subjects || {}).sort()]);
    for (const name of subjects) {
      const chapters=pack.chapters.filter(c=>c.subject===name && c.ids.length);
      const ids=pack.subjects?.[name];
      if (!chapters.length && !ids?.length) continue;
      if (!chapters.length) {
        row(rows,name,'subject:'+name,counts(ids,data,day));
        continue;
      }
      const group=section(name,name);
      if (ids?.length) row(group,'All '+name,'subject:'+name,counts(ids,data,day));
      for (const c of chapters) {
        if (scope.chapter===c.id && !expanded.size) group.open=true;
        row(group,c.label,c.id,counts(c.ids,data,day));
      }
    }
    if (pack.unsorted.length) row(rows,'Unsorted · No chapter match','unsorted',counts(pack.unsorted,data,day));
    const topic=$('akTopic');
    topic.hidden=!scope.chapter;
    topic.textContent=scope.module?'Study selected module':'Study selected chapter';
    topic.onclick=()=>root.ankingScope(scope.chapter,scope.module);
    return all;
  }
  function study(pack,queue,all) {
    const start=$('akStudy');
    const fresh=queue.counts[4], reviews=queue.size-fresh;
    $('akToday').textContent=queue.resume?'Continue your review':'Today';
    $('akPlan').textContent=queue.different ? 'Your saved session belongs to another pack. Load that pack or end the session in Daily plan.'
      : queue.size ? number(queue.size)+(queue.size===1?' card · ':' cards · ')+number(fresh)+' new · '+number(reviews)+' to review · About '+queue.estimated+' min'
      : queue.due ? 'Your daily limit is reached. Adjust your plan to include more reviews.'
      : all.fresh ? 'No cards in your daily queue. Study new cards or change the chapters in your plan.'
      : 'Your daily queue is clear. Choose a deck to keep studying.';
    $('akProgress').textContent=number(queue.stats.now.ratings)+(queue.stats.now.ratings===1?' rating today':' ratings today');
    start.textContent=queue.different?'Daily plan':queue.resume?'Resume review':queue.size?'Study now'
      :queue.due?'Daily plan':all.fresh?'Study new cards':'Custom study';
    start.disabled=false;
    start.onclick=()=>{
      if (queue.different || (!queue.size && queue.due)) return $('daily-open').click();
      if (!queue.size) return api.custom('all',all.fresh?'new':'reviewed');
      try {
        if (!api.samePack(pack.stamp)) return refresh();
        const current=api.queue(pack);
        if (current.different || !current.size) return refresh();
        api.start(pack.stamp,current.resume?null:current.items);
      } catch { $('akPlan').textContent='Could not start the review. Check this device’s storage and reopen the tab.'; }
    };
    const midnight=new Date();
    midnight.setHours(24,0,0,0);
    timer=setTimeout(changed,Math.max(500,Math.min(queue.nextAt,midnight.getTime())-Date.now()+100));
  }
  async function refresh() {
    clearTimeout(timer);
    if (!active()) return;
    const turn=++generation, state=status(), start=$('akStudy');
    updateMap();
    $('akCollection').hidden=true;
    $('akProgress').textContent='';
    $('akToday').textContent='Today';
    start.disabled=true;
    start.textContent='Study now';
    const loaded=!!state?.loaded;
    $('akManage').hidden=!loaded;
    $('akFind').hidden=!loaded || !root.studySearch?.openCards;
    $('akMistakes').hidden=!loaded;
    if (!api || !state || state.error) {
      $('bankInfo').textContent='AnKing';
      $('akPlan').textContent=state?.error || 'Card review is unavailable. Reconnect and reload.';
      return;
    }
    if (!state.ready) {
      $('bankInfo').textContent='Checking this device…';
      $('akPlan').textContent='Reading your schedule…';
      return;
    }
    if (!loaded) {
      $('bankInfo').textContent='No pack on this device';
      $('akToday').textContent='Restore your cards';
      $('akPlan').textContent='Sign in with Google Drive to restore your cards and progress, or open a local collection.';
      start.textContent='Sign in with Google Drive';
      start.disabled=false;
      start.onclick=()=>{location.href='./index.html#account';};
      $('akManage').hidden=false;
      return;
    }
    $('bankInfo').textContent='Reading your pack…';
    $('akPlan').textContent='Preparing your daily queue…';
    try {
      const pack=await api.prepare();
      if (turn!==generation || !active() || !pack) return;
      const queue=api.queue(pack);
      $('bankInfo').textContent=number(pack.count ?? pack.total)+' cards · '+(pack.decks && Object.keys(pack.decks).length?Object.keys(pack.decks).length+' decks · ':'')+(api.policy().enabled?'FSRS':'Classic')+' schedule';
      const all=collection(pack);
      $('akCollection').hidden=false;
      study(pack,queue,all);
    } catch (e) {
      if (turn!==generation || !active()) return;
      $('bankInfo').textContent='AnKing';
      $('akPlan').textContent=e.message || 'Could not prepare your cards. Reload to try again.';
    }
  }
  function changed() {
    if (!active()) return;
    if (document.querySelector('dialog[open]')) { pause=true; return; }
    pause=false;
    refresh();
  }
  function paint(show) {
    if (setup.hidden) return;
    if (show && panel.hidden) savedInfo=$('bankInfo').textContent;
    panel.hidden=!show;
    setup.classList.toggle('show-anking',show);
    $('bankTitle').textContent=show?'AnKing':'QBank';
    document.title=show?'AnKing | MED RESURRECTION':title;
    $(show?'questionsTab':'ankingTab').removeAttribute('aria-current');
    $(show?'ankingTab':'questionsTab').setAttribute('aria-current','page');
    if (show) refresh();
    else {
      generation++;
      clearTimeout(timer);
      if (savedInfo!=null) $('bankInfo').textContent=savedInfo;
      savedInfo=null;
    }
  }
  function route() {
    if (location.hash==='#analytics') return;
    paint(location.hash==='#anking');
  }
  function navigate(show) {
    if (active()===show) return;
    const url=new URL(location.href);
    url.hash=show?'anking':'';
    history.pushState(history.state,'',url);
    paint(show);
  }
  function init() {
    $('questionsTab').onclick=()=>navigate(false);
    $('ankingTab').onclick=()=>navigate(true);
    $('akManage').onclick=()=>api.settings();
    $('akFind').onclick=()=>root.studySearch.openCards();
    $('akMistakes').onclick=()=>root.openMistakeDeck?.('','','','cards');
    const mistakes=$('daily-review')?.querySelector('a[href="./qbank.html#mistakes"]');
    if (mistakes && root.openMistakeDeck) mistakes.onclick=e=>{
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      $('daily-review').close();
      root.openMistakeDeck();
    };
    for (const name of ['anking:ready','anking:pause','anking:review','hubsync:changed','mistakes:changed']) addEventListener(name,changed);
    addEventListener('storage',e=>{if(!e.key || e.key.startsWith('mbbs_anking_') || e.key===root.mbbsMistakes?.key) changed();});
    document.addEventListener('close',()=>{if(pause)changed();},true);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)changed();});
    addEventListener('hashchange',route);
    addEventListener('qbank:filter',updateMap);
    if (location.hash==='#anking' || location.hash==='#analytics') paint(true);
  }
  root.ankingStudyTab={init,leave(){if(active())navigate(false);}};
})(globalThis);
