/* Personal revision reads the same question snapshots, synced attempts and
   chapter flags as practice. No copied answers, ratings or new progress keys. */
((root) => {
  'use strict';
  const node = typeof module !== 'undefined';
  const map = node ? require('./qbmap-model.js') : root.qbMapModel;
  const exams = node ? require('./exams.js') : root.mbbsExams;
  const mistakes = node ? require('./mistakes.js') : root.mbbsMistakes;
  const cards = node ? require('./card-review.js') : root.mbbsCardReview;
  const localOnly = /\[BD Practice\]|Bangladesh Clinical Practice \(Divergent from USMLE\)/i;

  // The same attempt can also be in the synced mistake ledger. Exclude all
  // known runs there, including unfinished, inaccessible and deleted blocks.
  function histories(items, blocks, known, ledger) {
    const data = {rows:items.map(q => ({q}))};
    const events = map.extraMistakes(data, known, ledger, mistakes.edition);
    for (const {block, answers} of map.timeline(data, 'all', blocks, exams)) {
      for (const [key,choice] of answers) {
        if (!events.has(key)) events.set(key, []);
        events.get(key).push({time:block.completed, choice, run:block.run});
      }
    }
    for (const list of events.values()) {
      list.sort((a,b) => a.time-b.time || a.run.localeCompare(b.run));
    }
    return events;
  }

  function collect({graph, items, flashcards, events, storage, notes, warn}) {
    const result = [], flags = new Map(), review = cards.store(storage);
    let reasons = {};
    try { reasons = review.allReasons(); } catch { warn('Card difficulty labels are unavailable.'); }
    for (const c of graph.chapters) {
      try {
        if (c.build && storage.getItem(c.build[0]) !== c.build[1]) continue;
        const ids = JSON.parse(storage.getItem(c.shaky+'sbas') || '[]');
        if (Array.isArray(ids)) flags.set(c.id, new Set(ids));
        else throw Error();
      } catch { warn('Some question flags are unavailable.'); }
      try {
        const ids = review.flags(c.shaky);
        for (const x of flashcards[c.id] || []) if (ids.has(x.id)) addCard(c,x,false);
      } catch { warn('Some flashcard flags are unavailable.'); }
    }
    for (const x of notes) {
      const c = graph.chapters.find(c => c.id === x.chapter);
      if (c && x.shaky && x.track !== 'BD Practice') addCard(c,x,true);
    }
    function addCard(c,x,personal) {
      if (localOnly.test([x.tag,x.f,x.b].join(' '))) return;
      const reason = reasons[cards.reasonId(c.shaky,x.id,personal)];
      result.push({chapter:c.id, m:x.m, track:cards.track(x), card:x, personal,
        reason:Object.hasOwn(cards.reasons,reason) ? cards.reasons[reason] : '',
        priority:2, count:0, time:x.updated || 0});
    }
    for (const q of items) {
      const chapter = q.chapter.id, marked = flags.get(chapter)?.has(q.id);
      const list = events.get(map.ref(q)) || [];
      const missed = list.filter(e => e.choice !== q.a);
      const count = missed.length;
      const open = count > 0 && list.at(-1).choice !== q.a;
      // A single corrected miss stays out, unless independently flagged.
      if (!open && !marked && count < 2) continue;
      if (localOnly.test([q.q,q.e,...q.o.flat()].join(' '))) continue;
      const forgot = open && list.some(e => e.choice === q.a);
      const priority = open ? (forgot || count > 1 ? 0 : 1) : marked ? 2 : 3;
      result.push({chapter, m:q.m, q, count, open, marked, forgot,
        priority, time:missed.at(-1)?.time || 0});
    }
    return result;
  }

  function group(graph, rows, {chapter, track, personal, corrected}) {
    const modules = new Map(graph.modules.map(m => {
      const c = graph.chapters[m.c];
      return [c.id+'/'+m.m, {c, m, rows:[], active:0, misses:0}];
    }));
    for (const r of rows) {
      if (chapter && chapter !== r.chapter || r.personal && !personal || !corrected && r.priority === 3) continue;
      if (r.q ? !map.eligible(r.q,track) : track !== 'all' && r.track !== 'both' && r.track !== track) continue;
      const topic = modules.get(r.chapter+'/'+r.m);
      if (!topic) continue;
      topic.rows.push(r);
      if (r.priority < 3) topic.active++;
      topic.misses += r.count;
    }
    const ordered = Array.from(modules.values()).filter(t => t.rows.length);
    for (const t of ordered) t.rows.sort((a,b) =>
      a.priority-b.priority || b.count-a.count || b.time-a.time);
    return ordered.sort((a,b) => a.rows[0].priority-b.rows[0].priority ||
      b.active-a.active || b.misses-a.misses || b.rows[0].time-a.rows[0].time);
  }
  if (node) { module.exports = {histories, collect, group}; return; }

  const $ = id => document.getElementById(id);
  const graph = root.BRAIN, data = root.MBBS_PRACTICE;
  const params = new URLSearchParams(location.search);
  const make = (tag,cls,text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  const total = (n,unit) => n+' '+unit+(n === 1 ? '' : 's');
  const labels = {both:'Both exams', mbbs:'MBBS Prof', us:'USMLE Step 1'};
  // Only bundled study material contains markup. Notes are always literal.
  function plain(value) {
    const t = document.createElement('template');
    t.innerHTML = root.mistakeHelp.plain(value)
      .replace(/<(?:br|p|li|tr)\b[^>]*>/gi,'\n').replace(/<\/t[hd]>\s*<t[hd]\b[^>]*>/gi,' · ');
    return t.content.textContent.trim().replace(/\n\s*\n/g,'\n');
  }
  let rows = [], hidden = false, seq = 0, ready = false;
  const flipped = new Set();
  const exam = $('track'), chapter = $('chapter');
  const warnings = new Set();
  const warn = message => warnings.add(message);

  function prompt(row,index) {
    const entry = make('article','prompt'), q = row.q;
    const meta = [], answer = make('div','answer');
    let question;
    if (q) {
      if (row.forgot) meta.push('Missed after a correct answer');
      if (row.count) meta.push('Missed '+row.count+'×'+(row.open ? '' : ' · Corrected'));
      if (row.marked) meta.push('Flagged question');
      meta.push(map.questionExam(q));
      question = plain(q.q);
      const [correct,why] = q.o[q.a];
      const parts = [...new Set([correct,why,q.e].map(plain).filter(Boolean))];
      answer.append(make('strong','key',parts.shift()));
      if (parts.length) answer.append(make('span','',parts.join(' ')));
    } else {
      meta.push(row.personal ? 'My highlight' : 'Shaky card');
      if (row.reason) meta.push(row.reason);
      meta.push(labels[row.track]);
      question = row.personal ? row.card.f : plain(row.card.f);
      answer.textContent = row.personal ? row.card.b : plain(row.card.b);
    }
    const trigger = make('button','cue',question);
    trigger.type = 'button';
    answer.id = 'answer-'+index;
    trigger.setAttribute('aria-controls',answer.id);
    // Refreshing a synced attempt or returning to the tab must not reveal
    // an answer that the reader has deliberately covered.
    const key = q ? 'q/'+map.ref(q) : cards.reasonId(row.chapter,row.card.id,row.personal);
    trigger.setAttribute('aria-expanded',String(hidden === flipped.has(key)));
    trigger.onclick = () => {
      if (flipped.has(key)) flipped.delete(key);
      else flipped.add(key);
      trigger.setAttribute('aria-expanded',String(hidden === flipped.has(key)));
      foldLabel();
    };
    entry.append(make('p','meta',meta.join(' · ')),trigger,answer);
    return entry;
  }

  function draw() {
    const selected = {chapter:chapter.value, track:exam.value,
      personal:$('personal').checked, corrected:$('corrected').checked};
    const topics = group(graph,rows,selected);
    const content = document.createDocumentFragment();
    let count = 0, privateCount = 0;
    for (const t of topics) {
      const part = make('section','topic');
      const heading = make('header','topic-head');
      const name = make('h2','',t.m.title);
      const link = make('a','lesson','Open lesson ↗');
      link.href = './'+t.c.path+'#'+t.m.a;
      link.setAttribute('aria-label','Open lesson · '+t.c.short+' · Module '+t.m.m);
      const title = make('div');
      const list = $('short').checked ? t.rows.slice(0,1) : t.rows;
      const info = [t.c.short,'Module '+t.m.m];
      if (list.length < t.rows.length) info.push('1 of '+t.rows.length+' prompts');
      title.append(make('p','eyebrow',info.join(' · ')),name);
      heading.append(title,link);
      part.append(heading);
      for (const row of list) {
        if (row.personal) privateCount++;
        part.append(prompt(row,++count));
      }
      content.append(part);
    }
    $('topics').replaceChildren(content);
    foldLabel();
    $('summary').textContent = total(count,'prompt')+' · '+total(topics.length,'topic');
    $('scope').textContent = chapter.selectedOptions[0].text+' · '+exam.selectedOptions[0].text;
    $('empty').hidden = !!count;
    $('actions').hidden = !count;
    $('privacy').hidden = !privateCount;
    $('print').disabled = !count;
    const filtered = chapter.value || exam.value !== 'all' || !$('corrected').checked;
    $('reset').hidden = !filtered;
    $('emptyTitle').textContent = filtered && rows.length ? 'No prompts match this view' : 'Nothing to revise here yet';
    $('emptyText').textContent = filtered && rows.length ? 'Try another chapter or include both exams.' :
      'Finish a question block or mark a card shaky. Return here to review the questions and cards that need another look.';
    const target = new URL('./qbank.html',location.href);
    if (chapter.value) target.searchParams.set('chapter',chapter.value);
    target.searchParams.set('track',exam.value);
    $('practice').href = target.href;
    $('warning').textContent = [...warnings].join(' ');
    $('warning').hidden = !warnings.size;
  }

  function foldLabel() {
    $('fold').textContent = $('topics').querySelector('.cue[aria-expanded="true"]') ?
      'Hide all answers' : 'Show all answers';
  }
  function fold() {
    hidden = !!$('topics').querySelector('.cue[aria-expanded="true"]');
    flipped.clear();
    for (const el of document.querySelectorAll('.cue')) el.setAttribute('aria-expanded',String(!hidden));
    foldLabel();
  }

  async function load() {
    const id = ++seq;
    const known = new Set();
    const owner = exams.account();
    const blocks = await exams.list(known).catch(() => null);
    if (id !== seq) return;
    if (owner !== exams.account()) { schedule(); return; }
    warnings.clear();
    let ledger = {}, notes = [], storage;
    try { storage = localStorage; } catch { warn('Browser storage is unavailable.'); }
    if (!blocks) warn('Exam history is unavailable. Only flagged items can be shown.');
    else try { ledger = mistakes.read(); } catch { warn('Some synced mistakes are unavailable.'); }
    if ($('personal').checked) {
      try { notes = root.mbbsNotebook.cards(); } catch { warn('Your highlight cards are unavailable.'); }
    }
    const items = root.MBBS_QBANK.items.concat(data.prof);
    rows = collect({graph,items,flashcards:data.flashcards,storage,notes,warn,
      events:histories(items,blocks || [],known,ledger)});
    draw();
    ready = true;
    $('loading').hidden = true;
    $('controls').disabled = false;
  }

  function refresh() {
    load().catch(() => {
      $('loading').hidden = false;
      $('loading').textContent = 'The revision sheet could not load. Reconnect and reload this page.';
      $('print').disabled = true;
      $('topics').replaceChildren();
    });
  }
  if (!graph || !data || !root.MBBS_QBANK || !map || !exams || !mistakes || !cards || !root.mistakeHelp) {
    $('loading').textContent = 'Reconnect and reload to finish saving the revision tools.';
    return;
  }
  for (const c of graph.chapters) chapter.add(new Option(c.title,c.id));
  const origin = graph.chapters.find(c => c.id === params.get('chapter'));
  if (origin) {
    chapter.value = origin.id;
    const back = new URL('./'+origin.path,location.href);
    const from = params.get('from'), m = Number(from);
    if (Number.isInteger(m) && m >= 1 && m <= origin.modules) back.hash = 'm'+m;
    if (['export','print','night','practice'].includes(from)) back.hash = from;
    if (from === 'practice') back.searchParams.set('revision','1');
    if (/^[a-z0-9]{4,50}$/.test(params.get('resume') || '')) back.searchParams.set('resume',params.get('resume'));
    $('back').href = back.href;
    $('back').textContent = '← '+origin.short;
  }
  exam.value = map.readFilter(params.get('track'));
  for (const key of ['chapter','track','short','corrected']) $(key).onchange = draw;
  $('personal').onchange = () => {
    if (!$('personal').checked) {
      // Drop private content before the next print, even on a slow device.
      rows = rows.filter(r => !r.personal);
      draw();
    }
    refresh();
  };
  $('reset').onclick = () => {
    chapter.value = '';
    exam.value = 'all';
    $('corrected').checked = true;
    draw();
    chapter.focus();
  };
  $('fold').onclick = fold;
  $('print').onclick = () => root.print();
  let timer;
  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(refresh,100);
  }
  root.addEventListener('pageshow',e => { if (e.persisted) schedule(); });
  root.addEventListener('hubsync:changed',schedule);
  root.addEventListener('exams:status',schedule);
  root.addEventListener('storage',e => {
    if (e.key === 'hubsync_session' || e.key === null) {
      ++seq;
      rows = [];
      flipped.clear();
      $('personal').checked = false;
      $('topics').replaceChildren();
      $('print').disabled = true;
    }
    if (!e.key || e.key.includes('_shaky_') || ['hubsync_session',mistakes.key,cards.reasonsKey,'mbbs_annotations_v1'].includes(e.key)) schedule();
  });
  document.addEventListener('visibilitychange',() => {
    if (ready && document.visibilityState === 'visible') schedule();
  });
  refresh();
})(globalThis);
