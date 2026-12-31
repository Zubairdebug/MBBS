/* The daily queue is a view of the two existing schedules. No card text or
   media is copied into progress. The plan and checkpoint use the same local
   calendar days as AnKing. Item flags: 1 normal, 2 mistake, 3 both. */
(() => {
  'use strict';
  const defaults = [0,20,100,0,0,0];
  const categories = ['Overdue','Mistakes','Learning','Due today','New'];
  const empty = () => ({ ratings:0, hits:0, tests:0, fresh:0, reviews:0, ms:0, samples:0 });
  function add(target, row) {
    for (const k in target) target[k] += row[k];
    return target;
  }
  function activity(state, today) {
    const days = new Map();
    for (const [key, row] of Object.entries(state)) {
      if (!key.startsWith('d/')) continue;
      const day = Number(key.split('/')[1]);
      if (day > today) continue;
      const [, ratings, hits, tests, fresh, reviews, ms, samples] = row;
      if (!days.has(day)) days.set(day, empty());
      add(days.get(day), { ratings, hits, tests, fresh, reviews, ms, samples });
    }
    function period(length, offset = 0) {
      const total = empty();
      for (const [day, row] of days) if (day <= today-offset && day > today-offset-length) add(total,row);
      return total;
    }
    let best = 0, streak = 0, last;
    for (const day of [...days.keys()].sort((a,b) => a-b)) {
      if (!days.get(day).ratings) continue;
      streak = last === day-1 ? streak+1 : 1;
      best = Math.max(best,streak);
      last = day;
    }
    if (last < today-1) streak = 0;
    const month = period(30);
    const seconds = month.samples ? Math.max(1,month.ms / month.samples / 1000) : 20;
    return { days, period, streak, best, seconds, month, now:days.get(today) || empty() };
  }

  // Saved IDs follow the chapter registry through pack and curriculum updates.
  // Each module gets a turn introducing cards. Shared cards enter only once.
  function topicPlan(pack,state) {
    const selected=Object.keys(state).filter(k=>k.startsWith('topic/') && state[k]?.[1]===1);
    const enabled=state.topics?.[1]===1, chapters=new Map(pack.chapters.map(c=>[c.id,c]));
    const ids=new Set(), groups=[];
    for (const key of selected) {
      const [,id,m]=key.split('/'), chapter=chapters.get(id), list=pack.modules?.[id]?.[m];
      if (!chapter || !list?.length) continue;
      const cards=list.filter(i=>!pack.retired?.has(i));
      if (!cards.length) continue;
      groups.push({chapter,ids:cards});
      for (const i of cards) ids.add(i);
    }
    return {selected,enabled,ids,groups};
  }
  function build(pack, data, state, today) {
    const stats = activity(state,today);
    const [,newLimit,reviewLimit,minutes,exam,all] = state.plan || defaults;
    const fs = typeof module !== 'undefined' ? require('./fsrs.js') : window.ankingFSRS;
    const config = fs.prefs(state), records = fs.rows(state,pack.stamp);
    const allow = fs.gate(pack.siblings,records,today,config[1] && config[7]);
    const now = Date.now();
    const topics=topicPlan(pack,state);
    const allowed=id=>!topics.enabled || topics.ids.has(id);
    const cards = pack.cards.filter(c=>allowed(c.id)).map(c => fs.mistake(c,c,records,today,now));
    const cardMap = new Map(cards.map(c => [c.id,c]));
    let nextAt = Infinity, buried = 0;
    const homes = new Map(), eligible = [], seen = new Set();
    const sources=topics.enabled ? topics.groups : pack.chapters.map(chapter=>({chapter,ids:chapter.ids}));
    for (const {chapter:c,ids:list} of sources) {
      const ids = [];
      for (const id of list) {
        if (!homes.has(id)) homes.set(id,c);
        if ((!topics.enabled && !all && !c.active) || seen.has(id) || data[id] || cardMap.has(id)) continue;
        seen.add(id);
        ids.push(id);
        homes.set(id,c);
      }
      if (ids.length) eligible.push(ids);
    }
    const chapters = new Map(pack.chapters.map(c => [c.id,c]));
    const due = new Map(), forecast = Array.from({length:7},() => new Set());
    function schedule(id, day, flag, source) {
      const at = source ? source.at : data[id].at;
      if (at > now && day <= today) { nextAt = Math.min(nextAt,at); return; }
      if (day > today) {
        if (day <= today+7) forecast[day-today-1].add(id);
        return;
      }
      const entry = due.get(id) || {id, day, flags:0, last:0, count:0};
      entry.flags |= flag;
      entry.day = Math.min(day,entry.day);
      if (source) {
        entry.last = source.last;
        entry.count = source.count;
        if (chapters.has(source.chapter)) homes.set(id, chapters.get(source.chapter));
      }
      due.set(id,entry);
    }
    for (const [id, r] of Object.entries(data)) {
      if (allowed(+id) && Number.isInteger(+id) && +id >= 0 && +id < pack.total && !pack.retired?.has(+id) && Number.isInteger(r?.due)) schedule(+id,r.due,1);
    }
    for (const c of cards) if (!c.control && c.status !== 'Mastered') schedule(c.id,c.due || today,2,c);
    function category(id, flags) {
      if ((flags & 1 && data[id]?.due < today) || (flags & 2 && cardMap.get(id)?.due && cardMap.get(id).due < today)) return 0;
      if (flags & 2) return 1;
      return !data[id] ? 4 : (data[id].learning ?? (data[id].ivl === 1)) ? 2 : 3;
    }
    const sorted = [...due.values()].sort((a,b) => category(a.id,a.flags)-category(b.id,b.flags)
      || b.count-a.count || a.day-b.day || a.id-b.id);
    const capacity = minutes ? Math.max(1,Math.floor(minutes*60/stats.seconds)) : Infinity;
    const reviews = Math.min(capacity,Math.max(0,reviewLimit-stats.now.reviews));
    const items = [];
    let dueCount = 0;
    for (const c of sorted) {
      if (!allow(c.id)) { buried++; continue; }
      dueCount++;
      if (items.length<reviews) items.push([c.id,c.flags,c.last]);
    }
    const remaining = exam - today;
    const pace = remaining > 0 ? Math.ceil((seen.size+stats.now.fresh)/remaining) : remaining === 0 ? 0 : null;
    const fresh = Math.min(capacity-items.length, Math.max(0,Math.min(newLimit,pace ?? newLimit)-stats.now.fresh));
    const goal = items.length + Math.min(seen.size,fresh);
    // Round-robin across chapters so a long chapter doesn't own the queue.
    for (let i=0; items.length<goal && eligible.some(ids=>ids.length>i); i++) {
      for (const ids of eligible) if (i < ids.length && items.length < goal) {
        if (allow(ids[i])) items.push([ids[i],1,0]);
        else buried++;
      }
    }
    const session = state.session?.length > 1 ? state.session : null;
    const different = !!session && session[1] !== pack.stamp;
    const resume = session && !different ? session : null;
    const planned = resume ? resume[2].slice(resume[3]) : items;
    const retries = resume ? Math.min(resume[5].length, resume[2].length+resume[5].length-resume[3]) : 0;
    const groups = new Map(), counts = categories.map(()=>0);
    function tally(id) {
      const c = homes.get(id), name = c?.subject || 'Unsorted';
      if (!groups.has(name)) groups.set(name,new Map());
      const parts = groups.get(name), label = c?.label || 'No chapter assignment';
      parts.set(label,(parts.get(label)||0)+1);
    }
    for (const [id,flag] of planned) { counts[category(id,flag)]++; tally(id); }
    if (retries) resume[5].slice(-retries).forEach(tally);
    const size = planned.length + retries;
    return { items, groups, counts, topics, forecast:forecast.map(set => set.size), stats, size, retries, minutes, resume,
      pace, newLimit, reviewLimit, available:seen.size, due:dueCount, buried, nextAt, different, remaining,
      estimated:Math.ceil(size*stats.seconds/60) };
  }

  if (typeof module !== 'undefined') { module.exports = { activity, build, defaults, topicPlan }; return; }
  const $ = id => document.getElementById('dr-' + id);
  const api = window.ankingDaily;
  if (api) {
    api.seconds = () => activity(api.read(),api.today()).seconds;
    api.activity = activity;
    api.queue = pack => build(pack,api.schedule(),api.read(),api.today());
  }
  const dialog = document.getElementById('daily-review'), opener = document.getElementById('daily-open');
  if (!dialog || !api) return;
  const element = (tag,text,cls) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const date = day => new Date(day*86400000);
  const iso = day => date(day).toISOString().slice(0,10);
  const format = (day,options) => date(day).toLocaleDateString(undefined,{...options,timeZone:'UTC'});
  const number = n => n.toLocaleString();
  const plural = (n,unit) => number(n)+' '+unit+(n===1?'':'s');
  const pct = r => r.tests ? Math.round(100*r.hits/r.tests)+'%' : '—';
  let active, pack, queue, day, stats, token = 0;
  function error(message) {
    $('error').hidden = !message;
    $('error').textContent = message || '';
  }
  function setView(name) {
    active = name;
    for (const button of dialog.querySelectorAll('[data-dr]')) {
      const selected = button.dataset.dr === name;
      button.setAttribute('aria-pressed',String(selected));
      $(button.dataset.dr).hidden = !selected;
    }
    $('confirm').hidden = true;
    dialog.scrollTop = 0;
  }
  const flags = ['bury','balance','adapt','before'];
  function engine() {
    const classic = $('engine').value === '0';
    $('options').hidden = classic;
    for (const input of $('options').querySelectorAll('input')) input.disabled = classic;
  }
  $('engine').onchange = engine;
  $('form').addEventListener('invalid',e=>{
    if ($('advanced').contains(e.target)) $('advanced').open = true;
  },true);
  function planFields(plan,config = api.read().fsrs || api.scheduler()?.defaults) {
    if (config) {
      $('engine').value = config[1];
      $('goal').value = config[2];
      $('max').value = config[3];
      $('learn').value = config[4].join(', ');
      $('relearn').value = config[5].join(', ');
      $('leech').value = config[6];
      flags.forEach((name,i)=>$(name).checked = !!config[i+7]);
      engine();
    }
    $('new').value = plan[1];
    $('limit').value = plan[2];
    $('scope').value = String(plan[5]);
    const selected=api.read().topics?.[1]===1;
    $('scope').disabled=selected;
    $('scope').closest('label').hidden=selected;
    $('topic-note').hidden=!selected;
    $('exam').min = iso(day);
    $('exam').value = plan[4] >= day ? iso(plan[4]) : '';
  }
  function plan(values,options) {
    try { api.plan(values,options); error(''); setView('today'); paint(); }
    catch { error('The plan could not be saved. Check browser storage and try again.'); }
  }
  function inspect() {
    const d = $('day').valueAsNumber / 86400000;
    const r = stats.days.get(d);
    $('inspect').textContent = !Number.isFinite(d) || d > day || d < day-364 ? 'Choose a day in the last year.' :
      !r ? 'No ratings recorded on this day.' :
      plural(r.ratings,'rating')+' · '+r.fresh+' new · '+r.reviews+' reviews · '+(r.tests ? pct(r)+' recall' : 'No repeat tests');
  }
  function paintActivity() {
    $('streak').textContent = stats.streak ? plural(stats.streak,'day')+' in a row' : 'Review activity';
    $('best').textContent = 'Best · '+plural(stats.best,'day');
    const year = stats.period(365);
    $('year').textContent = plural(year.ratings,'rating')+' in the past 365 days · '+plural(stats.now.ratings,'rating')+' today';
    const heat = $('heat');
    heat.replaceChildren();
    const offset = (date(day-364).getUTCDay()+6)%7;
    for (let d=day-364-offset; d<=day; d++) {
      const n = stats.days.get(d)?.ratings || 0;
      const dot = element('i');
      if (d < day-364) dot.style.visibility = 'hidden';
      else {
        dot.dataset.level = n===0 ? 0 : n<10 ? 1 : n<30 ? 2 : n<60 ? 3 : 4;
        dot.title = iso(d)+' · '+plural(n,'rating');
      }
      heat.append(dot);
    }
    $('day').max = iso(day);
    $('day').min = iso(day-364);
    if (!$('day').value) $('day').value = iso(day);
    inspect();
    const retention = $('retention');
    retention.replaceChildren();
    for (const [label,r] of [['Last 7 days',stats.period(7)],['Prior 7 days',stats.period(7,7)],['Last 30 days',stats.month]]) {
      const line = element('div',null,'dr-row');
      line.append(element('span',label), element('span',pct(r)+' · '+r.hits+'/'+r.tests+' · '+plural(r.tests-r.hits,'lapse'),'dr-meta'));
      retention.append(line);
    }
  }
  function paintQueue() {
    const q = queue;
    $('size').textContent = q.different ? 'Saved session on another pack' :
      q.size ? plural(q.size,'card')+' · ~'+q.estimated+' min' : 'No cards in this session';
    $('done').textContent = plural(stats.now.ratings,'rating')+' today';
    $('pace').textContent = stats.month.samples
      ? 'Based on '+Math.round(stats.seconds)+' seconds per rating across '+plural(stats.month.samples,'timed review')+' in the last 30 days.'
      : 'Estimated at 20 seconds per card until your first timed rating.';
    const legend = $('legend'), meter = $('meter');
    legend.replaceChildren();
    meter.replaceChildren();
    meter.hidden = !q.size;
    const counts = [...q.counts, q.retries];
    [...categories,'Retries'].forEach((label,i) => {
      if (!counts[i] && i===5) return;
      const part = element('i');
      part.dataset.kind = i;
      const line = element('span');
      const title = counts[i] === 1 && (i === 1 || i === 5) ? (i === 1 ? 'Mistake' : 'Retry') : label;
      line.append(part,document.createTextNode(number(counts[i])+' '+title));
      legend.append(line);
      if (counts[i]) {
        const slice = part.cloneNode();
        slice.style.flex = String(counts[i]);
        meter.append(slice);
      }
    });
    const notes = [];
    clearTimeout(stepTimer);
    if (q.buried) notes.push('Sibling clozes deferred until tomorrow.');
    if (Number.isFinite(q.nextAt)) {
      notes.push('Next learning step at '+new Date(q.nextAt).toLocaleTimeString([], {hour:'numeric',minute:'2-digit',second:'2-digit'})+'.');
      stepTimer = setTimeout(changed,Math.max(100,q.nextAt-Date.now()+100));
    }
    if (q.topics.enabled) notes.push('My topics · '+plural(q.topics.groups.length,'topic')+' · '+plural(q.topics.ids.size,'card')+'. Edit topics in AnKing.');
    if (q.resume) notes.push('Paused at '+(q.resume[3]+1)+' of '+(q.resume[2].length+q.resume[5].length)+'. Your original queue is saved.');
    if (q.different) notes.push('Your paused session uses a different pack. Load that pack to resume, or end the saved session.');
    if (pack.unavailable) notes.push('Mistake matching is unavailable. Reconnect and reopen to include those cards.');
    if (q.remaining > 0) notes.push(plural(q.remaining,'day')+' to your exam. '+q.pace+' new per day to finish.'+
      (q.pace>q.newLimit?' Your daily limit is lower.':''));
    else if (q.remaining === 0) notes.push('Exam day · reviews only.');
    if (!q.resume && !q.size && q.remaining !== 0 && !Number.isFinite(q.nextAt) && !q.buried) {
      notes.push(!q.due && !q.available ? (q.topics.enabled?'Your selected topics are clear. Add more topics in AnKing.':'No due cards or eligible new cards. Start a chapter or change the scope in Plan.')
        : 'You’ve reached the daily limits for available cards. Change your plan to study more.');
    }
    if (!q.resume && q.due > q.size) notes.push(plural(q.due-q.size,'due card')+' beyond this session.');
    if (q.retries) notes.push('Estimated time includes retries.');
    $('notes').textContent = notes.join(' ');
    $('notes').hidden = !notes.length;
    $('go').disabled = !q.size || q.different;
    $('go').textContent = q.resume ? 'Resume review' : 'Begin daily review';
    $('reset').hidden = !q.resume && !q.different;
    $('confirm').hidden = true;
    for (const b of $('times').children) {
      b.disabled = !!q.resume || q.different;
      b.setAttribute('aria-pressed',String(Number(b.value)===q.minutes));
    }
    const week = $('week'), max = Math.max(...q.forecast,1);
    week.replaceChildren();
    q.forecast.forEach((n,i) => {
      const d=day+i+1, bar=element('div',null,'dr-column'), fill=element('i');
      fill.style.height = (n ? Math.max(3, Math.round(n*64/max)):0)+'px';
      bar.append(element('span',number(n)),fill,element('span',format(d,{weekday:'short'})),element('span',format(d,{day:'numeric'})));
      week.append(bar);
    });
    const subjects = $('subjects');
    subjects.replaceChildren();
    for (const [label,parts] of q.groups) {
      const details = element('details'), summary = element('summary',null,'dr-row');
      summary.append(element('span',label),element('span',number([...parts.values()].reduce((a,b)=>a+b,0))+' +','dr-meta'));
      details.append(summary);
      for (const [title,count] of parts) {
        const line=element('div',null,'dr-row');
        line.append(element('span',title),element('span',number(count),'dr-meta'));
        details.append(line);
      }
      subjects.append(details);
    }
    if (!q.groups.size) subjects.append(element('p','Nothing queued.','dr-help'));
  }
  let stepTimer;
  async function memory(state) {
    const fs = api.scheduler(), generation = token;
    $('memory').hidden = !pack || !fs?.prefs(state)[1];
    if ($('memory').hidden) return;
    const config = fs.prefs(state), {n,factor} = fs.calibration(state);
    const records = fs.rows(state,pack.stamp);
    $('model').textContent = 'FSRS 6 · '+config[2]+'% target. '+(!config[9] ? 'Personal calibration off.' :
      n<20 ? 'Personal calibration starts after 20 later-day reviews ('+n+'/20).' :
      'Personal interval multiplier '+factor.toFixed(2)+'× from '+plural(n,'later-day review')+'.');
    const metrics = $('metrics');
    metrics.replaceChildren();
    const leeches = [...records].filter(([,r])=>r[11]>=config[6]).sort((a,b)=>b[1][11]-a[1][11]).map(([id])=>id);
    $('focus').hidden = !leeches.length;
    $('focus').onclick = () => api.inspect(leeches);
    $('hard').textContent = !records.size ? 'Rate a card to start tracking its memory estimates.' :
      number(leeches.length)+(leeches.length===1?' leech':' leeches')+' · Flagged after '+config[6]+' misses. Revisit the explanation and try recalling the answer aloud.';
    if (!records.size) return;
    const s = await fs.scheduler(state);
    if (generation !== token || !dialog.open) return;
    let difficulty = 0, stability = 0, recall = 0;
    for (const r of records.values()) {
      difficulty += r[4]; stability += r[3]; recall += fs.recall(s,r,day);
    }
    for (const [name,value] of [['Cards rated with FSRS',number(records.size)],
      ['Estimated recall now',Math.round(100*recall/records.size)+'%'],
      ['Mean difficulty',(difficulty/records.size).toFixed(1)+' / 10'],
      ['Mean stability',(stability/records.size).toFixed(1)+' days']]) {
      const line = element('div',null,'dr-row');
      line.append(element('span',name),element('span',value,'dr-meta'));
      metrics.append(line);
    }
  }
  function paint() {
    day = api.today();
    const state = api.read();
    queue = pack ? build(pack,api.schedule(),state,day) : null;
    stats = queue?.stats || activity(state,day);
    $('date').textContent = 'AnKing  /  '+format(day,{weekday:'short',month:'short',day:'numeric'});
    $('pack').textContent = pack ? 'Pack & custom sessions' : 'Load AnKing pack';
    $('loaded').hidden = !pack;
    $('empty').hidden = !!pack;
    $('loading').hidden = true;
    if (pack) paintQueue();
    memory(state).catch(()=>error('Memory estimates are unavailable.'));
    paintActivity();
    if (active !== 'plan') planFields(state.plan || defaults);
  }
  async function refresh() {
    const mine = ++token;
    $('go').disabled = true;
    error(dialog.dataset.storageWarning ? 'Some activity or resume data could not be saved. Check available storage.' : '');
    try {
      const result = await api.prepare();
      if (mine !== token || !dialog.open) return;
      pack = result;
      paint();
    } catch (e) {
      if (mine !== token) return;
      $('loading').hidden = $('loaded').hidden = true;
      error(e.message || 'Could not prepare the session. Reload and check browser storage.');
    }
  }
  api.openDaily = () => {
    dialog.showModal();
    setView('today');
    day = api.today();
    $('date').textContent = 'AnKing';
    $('loaded').hidden = $('empty').hidden = true;
    $('loading').hidden = false;
    $('day').value = iso(day);
    try {
      const state = api.read();
      planFields(state.plan || defaults);
      stats = activity(state,day);
      paintActivity();
    } catch { error('Browser storage unavailable.'); }
    refresh();
  };
  if (opener) {
    opener.hidden = false;
    opener.onclick = api.openDaily;
  }
  $('close').onclick = () => dialog.close();
  $('day').onchange = inspect;
  $('pack').onclick = api.settings;
  $('adjust').onclick = () => setView('plan');
  for (const b of dialog.querySelectorAll('[data-dr]')) b.onclick = () => setView(b.dataset.dr);
  for (const minutes of [0,5,10,15,30,60]) {
    const b = element('button', minutes ? minutes+' min' : 'Full', 'ctl');
    b.value = minutes;
    b.onclick = () => {
      const values = (api.read().plan || defaults).slice(1);
      values[2] = minutes;
      plan(values);
      b.focus({preventScroll:true});
    };
    $('times').append(b);
  }
  $('defaults').onclick = () => planFields(defaults,api.scheduler()?.defaults);
  $('form').onsubmit = e => {
    e.preventDefault();
    const values = [Number($('new').value),Number($('limit').value)];
    if (!values.every(Number.isSafeInteger)) return error('Choose whole numbers within the supported range.');
    const time = (api.read().plan || defaults)[3];
    const fs = api.scheduler();
    if (!fs) return error('Reload to finish loading the scheduler.');
    const options = fs.prefs(api.read()).slice(1);
    options[0] = Number($('engine').value);
    if (options[0]) {
      const steps = id => $(id).value.split(',').map(v=>Number(v.trim()));
      const learn = steps('learn'), relearn = steps('relearn');
      if (![learn,relearn].every(a=>a.every((v,i)=>Number.isInteger(v) && v>(a[i-1]||0) && v<1440))) {
        $('advanced').open = true;
        return error('Use increasing steps from 1 to 1439 minutes, separated by commas.');
      }
      options.splice(1,9,+$('goal').value,+$('max').value,learn,relearn,+$('leech').value,...flags.map(k=>Number($(k).checked)));
    }
    plan([...values,time,$('exam').valueAsNumber/86400000 || 0,Number($('scope').value)],options);
  };
  $('go').onclick = () => {
    try { api.start(pack.stamp,queue.resume ? null : queue.items); }
    catch(e) { error(e.message); }
  };
  $('reset').onclick = () => { $('confirm').hidden = false; $('keep').focus(); };
  $('keep').onclick = () => { $('confirm').hidden = true; $('reset').focus(); };
  $('end').onclick = () => {
    try { api.discard(); paint(); $('adjust').focus(); } catch { error('Could not clear the queue. Check browser storage.'); }
  };
  dialog.addEventListener('close', () => { clearTimeout(stepTimer); token++; pack = queue = null; });
  function changed() {
    if (dialog.open && !document.querySelector('dialog.ak[open]')) refresh();
  }
  addEventListener('anking:pause',changed);
  addEventListener('hubsync:changed',changed);
  addEventListener('storage',e => { if (!e.key || e.key.startsWith('mbbs_anking_')) changed(); });
  document.addEventListener('visibilitychange',()=>{ if (!document.hidden) changed(); });
})();
