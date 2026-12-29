/* QBank mistake review. The original block remains untouched during retries. */
(() => {
  'use strict';
  const model = window.mbbsMistakes;
  const dialog = document.getElementById('mistakes'), body = document.getElementById('md-body');
  if (!dialog || !model) return;
  const triggers = [...document.querySelectorAll('[data-mistakes]')];
  const chapters = window.BRAIN?.chapters || [];
  const modules = new Map((window.BRAIN?.modules || []).map(m => [chapters[m.c].id + '/' + m.m, m.title]));
  const topic = q => modules.get(q.chapter.id + '/' + q.m) || 'Module ' + q.m;
  const letter = i => String.fromCharCode(65 + i);
  const dayLabel = day => new Date(day * 86400000).toLocaleDateString(undefined, { timeZone:'UTC', day:'numeric', month:'short', year:'numeric' });
  const plain = s => String(s || '').replace(/<\/?(?:sub|sup|i|strong|b)>/gi, '');
  function el(tag, label, cls) {
    const n = document.createElement(tag);
    if (label != null) n.textContent = label;
    if (cls) n.className = cls;
    return n;
  }
  function button(label, fn, cls) {
    const b = el('button', label, cls);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  const row = (...items) => {
    const r = el('div', null, 'row');
    r.append(...items);
    return r;
  };
  const message = text => {
    const p = el('p', text, 'md-meta');
    p.setAttribute('role','status');
    return p;
  };
  function warn(error) {
    const p = el('p', error, 'md-notice');
    p.setAttribute('role','alert');
    body.prepend(p);
    dialog.scrollTop = 0;
  }
  function save(action) {
    try { action(); return true; }
    catch { warn('Could not save this change. Check browser storage and try again.'); return false; }
  }
  let data, sources = [], cards = [], matched, packError, view, selected, generation = 0;
  const defaults = () => ({ subject:'', chapter:'', topic:'', state:'' });
  function badges() {
    let total = 0, pending = 0;
    try {
      for (const [,[last]] of model.histories(model.read())) {
        total++;
        if (last[1] !== last[2]) pending++;
      }
    } catch { /* The dialog explains unavailable storage. */ }
    for (const trigger of triggers) {
      trigger.hidden = false;
      trigger.textContent = 'Mistake review deck' + (total ? ' · ' + pending + ' unresolved' : '');
    }
  }
  function rebuild() {
    data = model.read();
    sources = model.questions(data, window.MBBS_QBANK);
    cards = matched ? model.collect(sources, matched.rank, matched.stamp) : [];
  }
  let policy;
  function sortCards(list) {
    const day = model.today();
    return list.map(card => ({ ...card, ...policy.progress(model.progress(data, card, day),card) }))
      .sort((a,b) => Number(b.ready) - Number(a.ready) || b.count - a.count || a.due - b.due || b.last - a.last || a.id - b.id);
  }
  function questionProgress() {
    const links = new Map(sources.map(s => [s,new Set()]));
    for (const card of cards) for (const {source} of card.links) links.get(source).add(card);
    for (const [source, list] of links) {
      const states = [...list].map(c => policy.progress(model.progress(data,c),c)).filter(s => s.control !== 2);
      source.total = states.length;
      source.completed = states.filter(s => s.status === 'Mastered').length;
      source.status = source.resolved && source.completed === source.total ? 'Mastered'
        : source.resolved || states.some(s => s.step) ? 'Learning' : 'Unresolved';
    }
  }
  function inScope({ q }) {
    return (!selected.subject || q.chapter.subject === selected.subject) &&
      (!selected.chapter || q.chapter.id === selected.chapter) &&
      (!selected.topic || topic(q) === selected.topic);
  }
  function filter(key, name, choices) {
    const label = el('label', name, 'md-meta'), select = el('select');
    select.id = 'md-' + key;
    for (const [value, text] of choices) select.add(new Option(text, value));
    select.value = selected[key];
    select.onchange = () => {
      selected[key] = select.value;
      if (key === 'subject') selected.chapter = '';
      if (key === 'subject' || key === 'chapter') selected.topic = '';
      render();
      document.getElementById(select.id)?.focus({ preventScroll:true });
    };
    label.append(select);
    return label;
  }
  function filters() {
    const subjects = new Set(), fields = new Map(), topics = new Set();
    for (const {q} of sources) {
      subjects.add(q.chapter.subject);
      if (selected.subject && q.chapter.subject !== selected.subject) continue;
      fields.set(q.chapter.id,q.chapter.title);
      if (!selected.chapter || q.chapter.id === selected.chapter) topics.add(topic(q));
    }
    if (selected.chapter && !fields.has(selected.chapter)) fields.set(selected.chapter,chapters.find(c=>c.id===selected.chapter)?.title || selected.chapter);
    if (selected.topic) topics.add(selected.topic);
    const result = el('div', null, 'md-filters');
    const states = view === 'cards' ? [['','Active'],['Due','Due now'], ...['Unresolved','Learning','Mastered','Suspended','Removed'].map(s => [s,s])]
      : [['','All questions'],['Open','Needs retry'],['Passed','Passed retry'], ...['Unresolved','Learning','Mastered'].map(s => [s,s])];
    result.append(
      filter('subject','Subject',[['','All subjects'], ...[...subjects].sort().map(t => [t,t])]),
      filter('chapter','Chapter',[['','All chapters'], ...fields]),
      filter('topic','Topic',[['','All topics'], ...[...topics].sort().map(t => [t,t])]),
      filter('state','Status',states)
    );
    const drawer = el('details');
    drawer.className = 'md-refine';
    drawer.open = filterOpen;
    drawer.append(el('summary','Filters' + (Object.values(selected).some(Boolean) ? ' · Applied' : '')),result);
    drawer.ontoggle = () => { if (drawer.isConnected) filterOpen = drawer.open; };
    return drawer;
  }
  function reset() { selected = defaults(); render(true); }
  function chooseView(target) {
    view = target;
    selected.state = '';
    render(true);
    document.getElementById('md-' + target)?.focus({ preventScroll:true });
  }
  function questionLabel(source) {
    const q = source.q;
    return q.chapter.title + ' · ' + topic(q) + ' · ' + q.id;
  }
  function retry(source) {
    const { q } = source;
    if (window.practiceRetry?.(q)) { dialog.close(); return; }
    const heading = el('h3', 'Retry original question');
    heading.tabIndex = -1;
    body.replaceChildren(button('Back to deck', () => render(true)), heading, el('p', plain(q.q)));
    const buttons = q.o.map(([answer], i) => button(letter(i) + '. ' + plain(answer), () => {
      if (!save(() => model.capture([[q,i]]))) return;
      buttons.forEach((b,j) => { b.disabled = true; b.setAttribute('aria-pressed', String(i === j)); });
      const result = el('p', (i === q.a ? 'Correct. ' : 'Incorrect. ') + 'Answer ' + letter(q.a) + ' · ' + plain(q.o[q.a][0]));
      result.setAttribute('role','status');
      result.tabIndex = -1;
      body.append(result);
      for (const text of new Set([q.e, q.o[i][1], q.o[q.a][1]])) if (text) body.append(el('p', plain(text)));
      rebuild();
      body.append(button('Back to deck', () => render(true), 'primary'));
      result.focus();
    }, 'md-option'));
    body.append(...buttons);
    dialog.scrollTop = 0;
    heading.focus({ preventScroll:true });
  }
  function history(source, parent, choice) {
    const {q} = source;
    parent.append(el('p', plain(q.q)));
    const attempts = choice === undefined ? source.attempts : source.attempts.filter(r => r[1] === choice);
    for (const [time, answer] of attempts) {
      const when = new Date(time).toLocaleString();
      parent.append(el('p', when + ' · ' + (answer === q.a ? 'Correct' : 'Chose') + ' ' +
        letter(answer) + ' · ' + plain(q.o[answer][0]), 'md-meta'));
    }
    parent.append(el('p','Correct answer · ' + letter(q.a) + ' · ' + plain(q.o[q.a][0])),
      button('Retry original question', () => retry(source)));
  }
  function questionRow(source) {
    const item = el('div', null, 'md-row');
    const count = source.misses.length;
    item.append(el('div', questionLabel(source), 'md-meta'), el('h3', plain(source.q.q)),
      el('p', source.status + (source.resolved ? ' · Passed retry' : ' · Needs retry') + ' · ' + count +
        (count === 1 ? ' miss' : ' misses') + (source.total ? ' · ' + source.completed + '/' + source.total + ' cards mastered' : ''), 'md-meta'));
    const details = el('details');
    details.append(el('summary','Show answer history'));
    details.ontoggle = () => {
      if (details.open && details.childElementCount === 1) history(source, details);
    };
    item.append(button('Retry question', () => retry(source)), details);
    return item;
  }

  function change(card, value) {
    if (!save(() => model.control(card,value))) return;
    data = model.read();
    render();
    const status = message(value === 2 ? 'Card removed. You can restore it under Removed.' :
      value === 1 ? 'Card suspended. You can restore it under Suspended.' : 'Card restored with its previous progress.');
    if (value) status.append(' ',button('Undo', () => change(card,0)));
    body.querySelector('.md-list').prepend(status);
    status.tabIndex = -1;
    status.focus();
  }
  function study(list, preview = false) {
    if (!list.length) return;
    const byId = new Map(list.map(c => [c.id, c]));
    const reasons = new Map(list.map(c => [c.id,(c.links.find(l => inScope(l.source)) || c.links[0]).why]));
    const drill = {
      preview,
      card:id => byId.get(id),
      tested(id) { return model.progress(model.read(),byId.get(id)).step > 0; },
      rate(id, grade) { model.rate(byId.get(id), grade); },
      when(id, grade) {
        if (!grade) return '1d';
        const step = model.progress(model.read(), byId.get(id)).step;
        return step >= model.intervals.length ? 'Mastered' : model.intervals[step] + 'd';
      }
    };
    window.ankingMistakes.study([...byId.keys()], reasons, drill);
  }
  function cardRow(card) {
    const item = el('div', null, 'md-row');
    const count = card.count;
    const due = card.control || card.status === 'Mastered' ? '' : card.ready ? ' · Due now' : ' · Next ' + dayLabel(card.due) +
      (card.at ? ' '+new Date(card.at).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}) : '');
    const checks = card.adaptive ? ' · FSRS' : card.status === 'Learning' ? ' · ' + (card.step - 1) + '/5 follow-ups' : '';
    item.append(el('div', card.status + due + checks + ' · ' + count + (count === 1 ? ' miss' : ' misses'), 'md-meta'));
    const lead = card.links.find(l => inScope(l.source)) || card.links[0];
    item.append(el('h3', topic(lead.source.q)), el('p',lead.why));
    const actions = row(button('Preview', () => study([card],true)));
    if (card.ready) actions.prepend(button('Review', () => study([card]),'primary'));
    if (card.control) actions.append(button('Restore', () => change(card,0)));
    else actions.append(button('Suspend', () => change(card,1)));
    if (card.control !== 2) actions.append(button('Remove', () => change(card,2)));
    const details = el('details');
    details.append(el('summary','Mistake history and retry'));
    details.ontoggle = () => {
      if (!details.open || details.childElementCount > 1) return;
      for (const link of card.links) {
        details.append(el('h3', questionLabel(link.source)), el('p', link.why, 'md-meta'));
        history(link.source, details, link.choice);
      }
    };
    item.append(actions,details);
    return item;
  }
  function render(top = false) {
    const scroll = top ? 0 : dialog.scrollTop;
    body.replaceChildren();
    if (!sources.length) {
      body.append(el('p', 'No missed questions in this edition yet. Incorrect Tutor answers appear here immediately. Timed answers appear after submission.'));
      if (model.histories(data).size) body.append(message('Older questions that changed or were retired are excluded from review.'));
      return;
    }
    const tabs = row();
    const cardCount = cards.filter(c=>c.links.some(l=>inScope(l.source))).length;
    for (const [name, count] of [['cards',cardCount], ['questions',sources.filter(inScope).length]]) {
      const b = button((name === 'cards' ? 'Cards' : 'Questions') + ' (' + count + ')', () => chooseView(name));
      b.id = 'md-' + name;
      b.setAttribute('aria-pressed', String(name === view));
      tabs.append(b);
    }
    body.append(tabs);
    if (!matched) {
      body.append(message(packError || 'Your questions are saved. Load the same AnKing pack on each device to review matching cards.'));
      if (!packError && window.ankingMistakes) body.append(button('Load AnKing Pack', window.ankingMistakes.load));
    }
    policy = matched && window.ankingMistakes.policy();
    const isCards = view === 'cards';
    if (!isCards) questionProgress();
    const filtered = isCards ? sortCards(cards.filter(c => c.links.some(l => inScope(l.source)))).filter(c =>
      !selected.state ? !c.control && c.status !== 'Mastered' : selected.state === 'Due' ? c.ready : c.status === selected.state)
      : sources.filter(s => inScope(s) && (!selected.state || selected.state === s.status ||
          selected.state === (s.resolved ? 'Passed' : 'Open')));
    const due = isCards ? filtered.filter(c => c.ready && policy.allow(c.id)) : [];
    const actions = row(button('Reset filters', reset));
    if (due.length) actions.prepend(button('Review due (' + due.length + ')', () => study(due), 'primary'));
    body.append(filters(), actions);
    if (isCards) {
      const about = el('details');
      about.append(el('summary','How reviews work'), message(policy?.enabled ? 'Repeated misses come first. FSRS uses your ratings across sessions. A linked card is mastered at a review interval of 30 days or longer. A new mistake reopens it.' : 'Repeated misses come first. After initial recall, review again after 1, 3, 7, 14 and 30 days. Passing the last check marks the card Mastered. This schedule is separate from regular AnKing reviews.'));
      body.append(about);
    } else {
      body.append(message('Retry correctly to clear the automatic Shaky mark. Master the linked cards to finish the question. Your own Shaky marks stay in place.'));
    }
    const list = el('div', null, 'md-list');
    body.append(list);
    if (!filtered.length) {
      list.append(message(isCards && !cards.length ? 'No matching cards yet. You can still retry your questions.' :
        'Nothing in this selection. Reset the filters or choose another status.'));
      if (isCards) list.append(button('View questions', () => chooseView('questions')));
    } else {
      const more = button('Show more', () => append());
      let n = 0;
      function append() {
        more.remove();
        const end = Math.min(n + 24, filtered.length);
        for (; n < end; n++) list.append(isCards ? cardRow(filtered[n]) : questionRow(filtered[n]));
        if (n < filtered.length) list.append(more);
      }
      append();
    }
    dialog.scrollTop = scroll;
  }
  let filterOpen;
  async function open(chapter, module) {
    const token = ++generation;
    selected = defaults();
    selected.chapter = chapter || '';
    if (chapter && module) selected.topic = modules.get(chapter+'/'+module) || 'Module '+module;
    filterOpen = !!chapter || innerWidth > 520;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    body.replaceChildren(message('Finding cards for your missed questions…'));
    try {
      matched = null;
      packError = '';
      rebuild();
      if (sources.length) {
        try {
          const result = await window.ankingMistakes.prepare();
          if (token !== generation || !dialog.open) return;
          matched = result;
        } catch { packError = 'Card matching is unavailable. Check storage or reconnect and reload. Your questions are available below.'; }
        rebuild();
      }
      view = cards.some(c=>c.links.some(l=>inScope(l.source))) ? 'cards' : 'questions';
      render(true);
    } catch { body.replaceChildren(); warn('Could not open the deck. Check browser storage and reload.'); }
  }
  document.getElementById('md-close').onclick = () => dialog.close();
  window.openMistakeDeck = open;
  for (const trigger of triggers) trigger.onclick = () => {
    const scope = trigger.closest('#setup') && window.studyPractice?.scope();
    open(scope?.chapter,scope?.module);
  };
  dialog.addEventListener('close', () => {
    generation++;
    body.replaceChildren();
    if (location.hash.startsWith('#mistakes')) historyRemove();
  });
  function historyRemove() {
    try { window.history.replaceState(null,'',location.pathname + location.search); } catch { /* file URL */ }
  }
  addEventListener('mistakes:changed', badges);
  addEventListener('storage', e => {
    if (e.key && e.key !== model.key && e.key !== 'mbbs_anking_daily_v1') return;
    badges();
    if (dialog.open && !document.querySelector('dialog.ak[open]')) { rebuild(); render(); }
  });
  addEventListener('anking:pause', () => {
    if (!dialog.open || document.querySelector('dialog.ak[open]')) return;
    if (!matched) return open(selected.chapter);
    rebuild();
    render();
  });
  document.addEventListener('DOMContentLoaded', () => {
    badges();
    if (/^#mistakes(?:=|$)/.test(location.hash) && document.getElementById('workspace').hidden) {
      const id = location.hash.split('=')[1];
      open(chapters.some(c => c.id === id) ? id : '');
    }
  });
})();
