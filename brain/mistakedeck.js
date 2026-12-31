/* QBank mistake review. The original block remains untouched during retries. */
(() => {
  'use strict';
  const model = window.mbbsMistakes;
  const help = window.mistakeHelp;
  const dialog = document.getElementById('mistakes'), body = document.getElementById('md-body');
  if (!dialog || !model) return;
  const triggers = [...document.querySelectorAll('[data-mistakes]')];
  const exam = document.getElementById('examFilter');
  const matchesExam = ({q}) => !exam || !window.qbMapModel?.eligible || window.qbMapModel.eligible(q,exam.value);
  function selectExam(value) {
    if (!exam || exam.disabled || exam.value === value) return;
    exam.value = value;
    // Keep one preference and the same pool, map link and reset behaviour.
    exam.dispatchEvent(new Event('change', {bubbles:true}));
  }
  const chapters = window.BRAIN?.chapters || [];
  const modules = new Map((window.BRAIN?.modules || []).map(m => [chapters[m.c].id + '/' + m.m, m.title]));
  const topic = q => modules.get(q.chapter.id + '/' + q.m) || 'Module ' + q.m;
  const letter = i => String.fromCharCode(65 + i);
  const dayLabel = day => new Date(day * 86400000).toLocaleDateString(undefined, { timeZone:'UTC', day:'numeric', month:'short', year:'numeric' });
  const plain = help?.plain || (s => String(s || '').replace(/<\/?(?:sub|sup|i|strong|b)>/gi, ''));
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
  let matches;
  const matcher = () => matches ||= help.matcher(window.MBBS_QBANK,window.qbMapModel,model);
  const trackNow = () => exam?.value || 'all';
  const due = plan => plan && plan.due <= model.today();
  function badges() {
    const scope = window.studyPractice?.scope();
    let total = 0, pending = 0, ready = 0, scoped = 0, reminders = 0;
    try {
      const saved = model.read();
      for (const source of model.questions(saved,window.MBBS_QBANK)) {
        if (!matchesExam(source)) continue;
        total++;
        if (!source.resolved) pending++;
        if (due(model.retest?.(saved,source.q))) ready++;
        const q = source.q;
        if ((!scope?.subject || q.chapter.subject===scope.subject) &&
            (!scope?.chapter || q.chapter.id===scope.chapter) &&
            (!scope?.module || q.m===scope.module)) {
          if (!source.resolved) scoped++;
          if (due(model.retest?.(saved,q))) reminders++;
        }
      }
    } catch { /* The dialog explains unavailable storage. */ }
    for (const trigger of triggers) {
      trigger.hidden = false;
      if (trigger.closest('.bank-nav')) {
        trigger.textContent = 'Mistakes';
        if (scoped) trigger.append(el('small',String(scoped)));
        trigger.setAttribute('aria-label','Mistakes · '+scoped+' need a retry · '+reminders+' retests due');
        trigger.title = scoped+' need a retry · '+reminders+' retests due';
        continue;
      }
      trigger.textContent = 'Mistakes' + (total ? ' · ' + pending + ' need a retry' : '') +
        (ready ? ' · ' + ready + (ready===1?' retest due':' retests due') : '');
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
  function inScope(source) {
    const {q} = source;
    return matchesExam(source) && (!selected.subject || q.chapter.subject === selected.subject) &&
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
    if (selected.subject) subjects.add(selected.subject);
    for (const source of sources) {
      if (!matchesExam(source)) continue;
      const {q} = source;
      subjects.add(q.chapter.subject);
      if (selected.subject && q.chapter.subject !== selected.subject) continue;
      fields.set(q.chapter.id,q.chapter.title);
      if (!selected.chapter || q.chapter.id === selected.chapter) topics.add(topic(q));
    }
    if (selected.chapter && !fields.has(selected.chapter)) fields.set(selected.chapter,chapters.find(c=>c.id===selected.chapter)?.title || selected.chapter);
    if (selected.topic) topics.add(selected.topic);
    const result = el('div', null, 'md-filters');
    const states = view === 'cards' ? [['','Active'],['Due','Due now'], ...['Unresolved','Learning','Mastered','Suspended','Removed'].map(s => [s,s])]
      : [['','All questions'],['Open','Needs retry'],['Passed','Passed retry'],['Retests','Scheduled retests'], ...['Unresolved','Learning','Mastered'].map(s => [s,s])];
    result.append(
      filter('subject','Subject',[['','All subjects'], ...[...subjects].sort().map(t => [t,t])]),
      filter('chapter','Chapter',[['','All chapters'], ...fields]),
      filter('topic','Topic',[['','All topics'], ...[...topics].sort().map(t => [t,t])]),
      filter('state','Status',states)
    );
    const drawer = el('details');
    drawer.className = 'md-refine';
    drawer.open = filterOpen;
    const scope = [selected.chapter ? fields.get(selected.chapter) : selected.subject, selected.topic,
      selected.state && states.find(([key])=>key===selected.state)?.[1]].filter(Boolean);
    drawer.append(el('summary',['Filters',...scope].join(' · ')),result,button('Reset filters',reset));
    drawer.ontoggle = () => { if (drawer.isConnected) filterOpen = drawer.open; };
    return drawer;
  }
  function reset() {
    selected = defaults();
    selectExam('all');
    render(true);
    document.getElementById('md-exam')?.focus({preventScroll:true});
  }
  function chooseView(target) {
    view = target;
    selected.state = '';
    render(true);
    document.getElementById('md-' + target)?.focus({ preventScroll:true });
  }
  function questionLabel(source) {
    const q = source.q;
    return [window.qbMapModel?.questionExam?.(q), q.chapter.title, topic(q), q.id].filter(Boolean).join(' · ');
  }
  // Match passages only when opened. Reuse the search reader's passage
  // fingerprint, highlighting, diagram navigation and offline fallback.
  async function relearn(host,q,choice) {
    const link = (href,label) => {
      const a = el('a',label+' ↗');
      a.href=href; a.target='_blank'; a.rel='noopener';
      return a;
    };
    host.replaceChildren(message('Looking for a teaching passage…'));
    try {
      const search=window.studySearch;
      const found=matcher().lesson(q,choice,await search.library());
      if (found) {
        const {chapter,index,title,diagram}=found;
        const dest=stage=>search.passage(chapter,q.m,index,title,stage);
        const actions=row(link(dest(),'Relearn in context'));
        if (diagram) actions.append(link(dest(diagram),'Open nearby diagram'));
        host.replaceChildren(actions,el('p',title));
        return;
      }
    } catch { /* The chapter itself can still be cached without the search index. */ }
    host.replaceChildren(link(q.chapter.href,'Relearn in module '+q.m),
      message('No close passage was available. Open the module for the full lesson.'));
  }
  function reminder(host,q,track,source) {
    const info=message('');
    host.replaceChildren(info);
    let saved;
    try { saved=model.read(); }
    catch { info.textContent='Storage unavailable. Retests need a saved mistake.'; return; }
    if (!window.qbMapModel || !matcher().current(q) || !model.questions(saved,{items:[q]}).length) {
      info.textContent='Retests need a saved mistake from the current question bank.';
      return;
    }
    const plan=model.retest(saved,q);
    const target=matcher().related(q,track,plan?.track,help.pending?.());
    const actions=row();
    host.append(actions);
    if (plan) {
      info.textContent=(due(plan)?'Retest due':'Retest scheduled for '+dayLabel(plan.due))+' · Mistake Review';
    } else {
      info.textContent=target ? 'Practise a different question from this module in Mistake Review.' : '';
    }
    if (!target) {
      host.prepend(message('No different question is available for this topic with the current filters. You can still retry the original.'));
      if (!plan) return;
    }
    if (target && source && selected.state!=='Retests') actions.append(button('Try related question',()=>retry(source,target,plan)));
    const toggle=button(plan?'Cancel retest':'Retest tomorrow',()=>{
      try {
        model.schedule(q,track,!plan);
        if (source) {
          data=model.read();
          if (selected.state==='Retests' && plan) { render(); return; }
          retestButton();
          const label=host.closest('.mistake-help')?.firstElementChild;
          if (label) label.textContent=summaryText(model.retest(data,q));
        }
        reminder(host,q,track,source);
        (host.querySelector('button:last-child') || host.closest('details')?.querySelector('summary'))?.focus({preventScroll:true});
      } catch { info.textContent='Could not save this retest. Check browser storage and try again.'; }
    });
    actions.append(toggle);
  }
  const summaryText=plan=>'Explain my mistake'+(plan?' · '+(due(plan)?'Retest due':'Retest '+dayLabel(plan.due)):'');
  function showComparison(host,q,choice,pair,source) {
    const compare=el('div',null,'mh-compare');
    const misses=source?.misses;
    const frequency=misses?.length>1 ? ' · '+misses.filter(r=>r[1]===choice).length+' of '+misses.length+' misses here' : '';
    for (const [label,answer,why] of [
      ['You chose '+letter(choice)+frequency,pair.picked,pair.wrong],
      ['Correct · '+letter(q.a),pair.answer,pair.right]
    ]) {
      const side=el('div');
      side.append(el('small',label),el('strong',answer));
      if (why) side.append(el('p',why));
      compare.append(side);
    }
    host.append(compare);
    if (source && pair.explanation && ![pair.wrong,pair.right].includes(pair.explanation))
      host.append(el('p',pair.explanation));
  }
  function explain(q,choice,track,source) {
    const pair=help?.comparison(q,choice);
    if (!pair) return;
    const box=el('details',null,'mistake-help');
    box.append(el('summary','Explain my mistake'));
    box.ontoggle=()=>{
      if (!box.open) return;
      while (box.childElementCount>1) box.lastElementChild.remove();
      showComparison(box,q,choice,pair,source);
      const lesson=el('div',null,'mh-lesson'), actions=el('div',null,'mh-actions');
      box.append(lesson,actions);
      relearn(lesson,q,choice);
      actions.refresh=()=>reminder(actions,q,track || trackNow(),source);
      actions.refresh();
    };
    return box;
  }
  if (help) help.explain=explain;

  // Keep answers out of the collapsed summary. Use the filtered question
  // list before pagination, never the pack's question-card links.
  function repeatedChoices(list) {
    const pairs=help?.repeatedChoices?.(list,help.pending?.());
    if (!pairs?.length) return;
    const box=el('details',null,'md-repeats');
    box.append(el('summary','Repeated wrong choices · '+pairs.length+(pairs.length===1?' pair':' pairs')));
    box.ontoggle=()=>{
      if (!box.open || box.childElementCount>1) return;
      let index=0;
      const position=message('');
      const picker=el('select');
      picker.setAttribute('aria-label','Question for this answer pair');
      const example=el('div');
      function showQuestion() {
        const {source,choice}=pairs[index].examples[picker.selectedIndex];
        const {q}=source;
        const status=source.resolved?'Passed retry':'Needs retry';
        example.replaceChildren(el('p',questionLabel(source)+' · '+status,'md-meta'),el('h3',plain(q.q)));
        showComparison(example,q,choice,help.comparison(q,choice),source);
        const lesson=el('div',null,'mh-lesson');
        example.append(lesson,button('Retry question',()=>retry(source)));
        relearn(lesson,q,choice);
      }
      function showPair(step) {
        index=(index+step+pairs.length)%pairs.length;
        const {examples,count}=pairs[index];
        const number=pairs.length>1 ? 'Pair '+(index+1)+' of '+pairs.length+' · ' : '';
        position.textContent=number+'Chosen '+count+' times '+(examples.length===1 ?
          'on one question' : 'across '+examples.length+' questions');
        picker.replaceChildren();
        examples.forEach(({source,count},i)=>{
          const track=window.qbMapModel?.questionExam(source.q) || source.q.id;
          picker.add(new Option('Question '+(i+1)+' · '+track+' · '+count+'×',i));
        });
        picker.hidden=examples.length===1;
        showQuestion();
      }
      picker.onchange=showQuestion;
      box.append(position);
      if (pairs.length>1) box.append(row(button('Previous pair',()=>showPair(-1)),button('Next pair',()=>showPair(1))));
      box.append(picker,example);
      showPair(0);
    };
    body.append(box);
  }

  function retry(source,related,plan) {
    if (!window.requireQBankPack()) return;
    const q = related || source.q;
    const followUp = related && plan ? {ref:plan.ref,stamp:plan.stamp,target:help.ref(q)} : undefined;
    if (window.practiceRetry?.(q,followUp)) { dialog.close(); return; }
    const heading = el('h3', related ? 'Related question' : 'Retry original question');
    heading.tabIndex = -1;
    body.replaceChildren(button('Back to mistakes', () => render(true)), heading, el('p', questionLabel({q}), 'md-meta'), el('p', plain(q.q)));
    const buttons = q.o.map(([answer], i) => button(letter(i) + '. ' + plain(answer), () => {
      if (!save(() => model.capture([[q,i]],model.runId(),followUp))) return;
      buttons.forEach((b,j) => { b.disabled = true; b.setAttribute('aria-pressed', String(i === j)); });
      const result = el('p', (i === q.a ? 'Correct. ' : 'Incorrect. ') + 'Answer ' + letter(q.a) + ' · ' + plain(q.o[q.a][0]));
      result.setAttribute('role','status');
      result.tabIndex = -1;
      body.append(result);
      const detail=explain(q,i,trackNow(),{q});
      if (detail) body.append(detail);
      for (const text of new Set(detail?[q.e]:[q.e, q.o[i][1], q.o[q.a][1]])) if (text) body.append(el('p', plain(text)));
      rebuild();
      body.append(button('Back to mistakes', () => render(true), 'primary'));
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
    const seen = new Set(choice===undefined ? [source.misses[0][1]] : []);
    for (const [time, answer] of attempts) {
      const when = new Date(time).toLocaleString();
      parent.append(el('p', when + ' · ' + (answer === q.a ? 'Correct' : 'Chose') + ' ' +
        letter(answer) + ' · ' + plain(q.o[answer][0]), 'md-meta'));
      if (answer!==q.a && !seen.has(answer)) {
        seen.add(answer);
        const detail=explain(q,answer,trackNow(),source);
        if (detail) parent.append(detail);
      }
    }
    parent.append(el('p','Correct answer · ' + letter(q.a) + ' · ' + plain(q.o[q.a][0])),
      button('Retry original question', () => retry(source)));
  }
  function questionRow(source) {
    const item = el('div', null, 'md-row');
    const count = source.misses.length;
    item.append(el('div', questionLabel(source), 'md-meta'), el('h3', plain(source.q.q)),
      el('p', (source.resolved ? 'Passed retry' : 'Needs retry') + ' · ' + count +
        (count === 1 ? ' miss' : ' misses'), 'md-meta'));
    const lesson=el('a','Open lesson ↗');
    lesson.href=source.q.chapter.href;
    lesson.target='_blank';
    lesson.rel='noopener';
    item.append(row(button('Retry question', () => retry(source)),lesson));
    const details = el('details');
    details.append(el('summary','Show answer history'));
    details.ontoggle = () => {
      if (details.open && details.childElementCount === 1) history(source, details);
    };
    const helpBox=explain(source.q,source.misses[0][1],trackNow(),source);
    if (helpBox) {
      const plan=model.retest(data,source.q);
      helpBox.firstElementChild.textContent=summaryText(plan);
      if (plan && selected.state==='Retests') {
        const target=matcher().related(source.q,trackNow(),plan.track,help.pending?.());
        if (target) item.append(button('Try related question',()=>retry(source,target,plan),'primary md-related'));
        else item.append(message('No different question matches the saved and current exam filters outside this block.'));
      }
      item.append(helpBox);
    }
    item.append(details);
    if (source.total) {
      const linked=el('details');
      linked.append(el('summary','Related AnKing cards · '+source.completed+'/'+source.total+' mastered'));
      linked.ontoggle=()=>{
        if (!linked.open || linked.childElementCount>1) return;
        const list=cards.filter(c=>c.links.some(l=>l.source===source));
        for (const card of sortCards(model.scopedCards(list,s=>s===source))) {
          if (card.control!==2) linked.append(cardRow(card));
        }
      };
      item.append(linked);
    }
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
    const reasons = new Map(list.map(c => [c.id,c.links[0].why]));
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
    const lead = card.links[0];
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
  function retestButton() {
    const b=document.getElementById('md-retests');
    if (!b) return;
    const list=sources.filter(inScope).map(s=>model.retest?.(data,s.q)).filter(Boolean);
    const ready=list.filter(due).length;
    b.hidden=!list.length || (view==='questions' && selected.state==='Retests');
    b.textContent='Retests ('+list.length+')'+(ready?' · '+ready+' due':'');
  }
  function render(top = false) {
    const scroll = top ? 0 : dialog.scrollTop;
    body.replaceChildren();
    if (!sources.length) {
      body.append(el('p', 'No incorrect answers yet. Learn saves mistakes immediately. Exams save them after submission. Skipped questions stay in Exam history.'));
      if (model.histories(data).size) body.append(message('Older questions that changed or were retired are excluded from review.'));
      return;
    }
    const tabs = row();
    const visibleCards = model.scopedCards(cards,inScope);
    const visibleQuestions = sources.filter(inScope);
    for (const [name, count] of [['questions',visibleQuestions.length], ['cards',visibleCards.length]]) {
      if (name==='cards' && !matched) continue;
      const b = button((name === 'cards' ? 'AnKing cards' : 'Questions') + ' (' + count + ')', () => chooseView(name));
      b.id = 'md-' + name;
      b.setAttribute('aria-pressed', String(name === view));
      tabs.append(b);
    }
    if (exam && !exam.disabled) {
      const picker = exam.cloneNode(true);
      picker.id = 'md-exam';
      picker.removeAttribute('name');
      picker.setAttribute('aria-label','Exam filter');
      picker.value = exam.value;
      picker.onchange = () => {
        selectExam(picker.value);
        render(true);
        document.getElementById('md-exam')?.focus({preventScroll:true});
      };
      tabs.append(picker);
    }
    body.append(tabs);
    if (packError) body.append(message(packError));
    else if (!matched && window.ankingMistakes) {
      body.append(message('Load AnKing to retry questions and study related cards. You can review past answers below.'),
        button('Load AnKing pack',window.ankingMistakes.load));
    }
    policy = matched && window.ankingMistakes.policy();
    const isCards = view === 'cards';
    if (!isCards) questionProgress();
    const filtered = isCards ? sortCards(visibleCards).filter(c =>
      !selected.state ? !c.control && c.status !== 'Mastered' : selected.state === 'Due' ? c.ready : c.status === selected.state)
      : visibleQuestions.filter(s => !selected.state || selected.state === s.status ||
          selected.state === (s.resolved ? 'Passed' : 'Open') ||
          (selected.state==='Retests' && model.retest(data,s.q)));
    if (!isCards && selected.state==='Retests')
      filtered.sort((a,b)=>model.retest(data,a.q).due-model.retest(data,b.q).due);
    const due = isCards ? filtered.filter(c => c.ready && policy.allow(c.id)) : [];
    const actions = row();
    const pending = filtered.filter(s=>!s.resolved);
    if (!isCards && selected.state!=='Retests' && pending.length>1 && !document.getElementById('setup').hidden) {
      // Respect the saved exam format's 40-question maximum.
      const batch = pending.slice(0,40).map(s=>s.q);
      actions.append(button(pending.length>40 ? 'Retry next 40 of '+pending.length : 'Retry incorrect questions (' + batch.length + ')',()=>{
        if (window.practiceRetry?.(batch)) dialog.close();
      },'primary'));
    }
    const reminders=button('Retests',()=>{
      view='questions';
      selected.state='Retests';
      filterOpen=false;
      render(true);
      body.querySelector('.md-related, .mistake-help summary')?.focus();
    });
    reminders.id='md-retests';
    actions.prepend(reminders);
    if (due.length) actions.prepend(button('Review due (' + due.length + ')', () => study(due), 'primary'));
    body.append(filters(), actions);
    retestButton();
    if (isCards) {
      const about = el('details');
      about.append(el('summary','How reviews work'), message(policy?.enabled ? 'Repeated misses come first. FSRS uses your ratings across sessions. A linked card is mastered at a review interval of 30 days or longer. A new mistake reopens it.' : 'Repeated misses come first. After initial recall, review again after 1, 3, 7, 14 and 30 days. Passing the last check marks the card Mastered. This schedule is separate from regular AnKing reviews.'));
      body.append(about);
    } else {
      body.append(message('A correct retry clears the mistake. Shaky marks you add yourself stay until you remove them.'));
      repeatedChoices(filtered);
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
  async function open(chapter, module, subject, initialView='questions') {
    const token = ++generation;
    selected = defaults();
    selected.chapter = chapter || '';
    selected.subject = subject || '';
    if (chapter && module) selected.topic = modules.get(chapter+'/'+module) || 'Module '+module;
    filterOpen = false;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    body.replaceChildren(message('Opening your missed questions…'));
    try {
      matched = null;
      packError = '';
      rebuild();
      if (sources.length) {
        try {
          const result = await window.ankingMistakes.prepare();
          if (token !== generation || !dialog.open) return;
          matched = result;
        } catch {
          if (token !== generation || !dialog.open) return;
          packError = 'Card matching is unavailable. Check storage or reconnect and reload. Your questions are available below.';
        }
        rebuild();
      }
      view = initialView==='cards' && matched ? 'cards' : 'questions';
      render(true);
    } catch { body.replaceChildren(); warn('Could not open the deck. Check browser storage and reload.'); }
  }
  document.getElementById('md-close').onclick = () => dialog.close();
  window.openMistakeDeck = open;
  for (const trigger of triggers) trigger.onclick = () => {
    const scope = trigger.closest('#setup') && window.studyPractice?.scope();
    open(scope?.chapter,scope?.module,scope?.subject);
  };
  dialog.addEventListener('close', () => {
    generation++;
    body.replaceChildren();
    document.querySelector('#explanation .mistake-help[open] .mh-actions')?.refresh?.();
    if (location.hash.startsWith('#mistakes')) historyRemove();
  });
  function historyRemove() {
    try { window.history.replaceState(null,'',location.pathname + location.search); } catch { /* file URL */ }
  }
  addEventListener('mistakes:changed', badges);
  addEventListener('qbank:scope', badges);
  addEventListener('qbank:filter', () => {
    badges();
    const picker = document.getElementById('md-exam');
    if (picker && picker.value !== exam.value && !document.querySelector('dialog.ak[open]')) render();
  });
  addEventListener('storage', e => {
    if (e.key && e.key !== model.key && e.key !== 'mbbs_anking_daily_v1') return;
    badges();
    document.querySelector('#explanation .mistake-help[open] .mh-actions')?.refresh?.();
    if (dialog.open && !document.querySelector('dialog.ak[open]')) { rebuild(); render(); }
  });
  addEventListener('anking:pause', () => {
    if (!dialog.open || document.querySelector('dialog.ak[open]')) return;
    if (!matched) {
      const m = selected.topic && sources.find(inScope)?.q.m;
      return open(selected.chapter,m,selected.subject);
    }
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
