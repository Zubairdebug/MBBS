/* The deck is derived from QBank mistakes and the device's own pack.
   Only attempt IDs, answer positions, dates and compact card states travel. */
(function (root) {
  'use strict';
  const key = 'mbbs_anking_mistakes_v1';
  const intervals = [1, 3, 7, 14, 30];
  const today = () => {
    const d = new Date();
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  };
  const runId = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  const qid = q => q.chapter.id + '/' + q.id;
  // Do not silently attribute an old answer to a revised option or question.
  function edition(q) {
    let value = 0;
    for (const c of [q.q, ...q.o.map(x => x[0])].join('\n')) value = (Math.imul(value, 31) + c.charCodeAt(0)) >>> 0;
    return value;
  }
  function read() {
    const data = JSON.parse(localStorage.getItem(key) || '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Cannot read saved mistakes.');
    return data;
  }
  function write(data) {
    localStorage.setItem(key, JSON.stringify(data));
    dispatchEvent(new Event('mistakes:changed'));
  }
  function histories(data) {
    const result = new Map();
    for (const [name, row] of Object.entries(data)) {
      if (!name.startsWith('q/') || !Array.isArray(row)) continue;
      const [, chapter, id] = name.split('/');
      const ref = chapter + '/' + id;
      if (!result.has(ref)) result.set(ref, []);
      result.get(ref).push(row);
    }
    for (const rows of result.values()) rows.sort((a, b) => b[0] - a[0] || Number(b[1] !== b[2]) - Number(a[1] !== a[2]));
    return result;
  }
  let cached, pending = new Map();
  function unresolved(chapter) {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== cached) {
        pending = new Map();
        for (const [ref, [last]] of histories(JSON.parse(raw || '{}'))) {
          if (last[1] === last[2]) continue;
          const [c, id] = ref.split('/');
          if (!pending.has(c)) pending.set(c, []);
          pending.get(c).push(id);
        }
        cached = raw;
      }
      return pending.get(chapter) || [];
    } catch { return []; }
  }

  // One optional reminder per source question. Store no lesson or question
  // text. A zero date cancels it, including when a backup is merged later.
  const tracks = ['all','mbbs','us'];
  function retest(data,q) {
    const row = data['t/' + qid(q)];
    if (!row?.[3] || row[1] !== edition(q) || row[2] !== q.a || !tracks[row[4]]) return null;
    return {ref:qid(q), stamp:row[0], due:row[3], track:tracks[row[4]]};
  }
  function schedule(q,track,on) {
    const data = read(), name = 't/' + qid(q);
    if (!tracks.includes(track) || !questions(data,{items:[q]}).length) throw Error('Unavailable mistake');
    data[name] = [Math.max(Date.now(), (data[name]?.[0] || 0) + 1),edition(q),q.a,
      on ? today()+1 : 0, tracks.indexOf(track)];
    write(data);
  }
  // One immutable event per question per block. Tutor locks immediately,
  // exam answers become final only on submission. Skips are not attempts.
  function capture(attempts, run = runId(), followUp) {
    const data = read(), history = histories(data);
    let changed = false;
    for (const [q, choice] of attempts) {
      if (!Number.isInteger(choice) || !q.o[choice]) continue;
      const ref = qid(q), name = 'q/' + ref + '/' + run;
      if (data[name]) continue;
      // A related attempt belongs to its own question. It consumes this
      // reminder, but can never mark the source question as answered.
      if (followUp && followUp.ref !== ref && followUp.target === ref) {
        const plan = data['t/' + followUp.ref];
        if (plan?.[3] && plan[0] === followUp.stamp) {
          data['t/' + followUp.ref] = [Math.max(Date.now(),plan[0]+1),plan[1],plan[2],0,plan[4]];
          changed = true;
        }
      }
      const prev = history.get(ref)?.[0];
      if (choice === q.a && (!prev || prev[1] === prev[2])) continue;
      data[name] = [Math.max(Date.now(), (prev?.[0] || 0) + 1), choice, q.a, edition(q)];
      changed = true;
    }
    if (changed) write(data);
    return changed;
  }

  function questions(data, bank) {
    const indexed = new Map(bank.items.map(q => [qid(q), q]));
    const out = [];
    for (const [ref, rows] of histories(data)) {
      const q = indexed.get(ref);
      if (!q) continue;
      const version = edition(q);
      const attempts = rows.filter(r => r[3] === version && r[2] === q.a && q.o[r[1]]);
      const misses = attempts.filter(r => r[1] !== r[2]);
      if (misses.length) out.push({ ref, q, attempts, misses, resolved: attempts[0][1] === q.a });
    }
    return out.sort((a,b) => Number(a.resolved) - Number(b.resolved) ||
      b.misses.length - a.misses.length || b.misses[0][0] - a.misses[0][0]);
  }
  // Pick the strongest match for each side and for the whole question.
  // Multiple pathways to one card count each triggering attempt only once.
  function collect(questions, rank, pack) {
    const cards = new Map();
    for (const source of questions) {
      const byChoice = new Map();
      for (const row of source.misses) {
        if (!byChoice.has(row[1])) byChoice.set(row[1], []);
        byChoice.get(row[1]).push(row);
      }
      for (const [choice, attempts] of byChoice) {
        const groups = rank(source.q, choice);
        const used = new Set();
        for (const group of [groups[source.q.a + 1], groups[choice + 1], groups[0]]) {
          const hit = group[0];
          if (!hit || used.has(hit.id)) continue;
          used.add(hit.id);
          if (!cards.has(hit.id)) cards.set(hit.id, {
            id: hit.id, ref: pack + '/' + hit.id, links: [], count: 0, last: 0
          });
          const card = cards.get(hit.id);
          card.links.push({ source, choice, attempts, why: hit.why });
          card.count += attempts.length;
          card.last = Math.max(card.last, attempts[0][0]);
        }
      }
    }
    return [...cards.values()];
  }

  // A card may explain misses from several exams. Filter the visible history
  // and priority count, but keep the same card ref and latest miss for ratings.
  function scopedCards(cards, include) {
    const result = [];
    for (const card of cards) {
      const links = card.links.filter(link => include(link.source));
      if (!links.length) continue;
      result.push({ ...card, links, count:links.reduce((n,link) => n + link.attempts.length,0) });
    }
    return result;
  }

  function progress(data, card, day = today()) {
    const row = data['r/' + card.ref];
    const control = data['s/' + card.ref]?.[1] || 0;
    const [, step, due] = row && row[3] === card.last ? row : [0, 0, 0];
    const mastered = step > intervals.length;
    const status = control === 2 ? 'Removed' : control === 1 ? 'Suspended'
      : mastered ? 'Mastered' : step ? 'Learning' : 'Unresolved';
    return { step, status, due, ready: !control && !mastered && due <= day, control };
  }
  function control(card, value) {
    const data = read(), name = 's/' + card.ref;
    data[name] = [Math.max(Date.now(), (data[name]?.[0] || 0) + 1), value];
    write(data);
  }
  function rate(card, grade, day = today()) {
    const data = read(), name = 'r/' + card.ref;
    const prev = progress(data, card, day);
    if (prev.control) throw Error('Card unavailable.');
    // An early success cannot skip a scheduled check. A lapse restarts it.
    const step = grade === 0 ? 0 : !prev.step || prev.ready ? prev.step + 1 : prev.step;
    const due = !grade ? day + 1 : step > intervals.length ? 0 :
      step === prev.step ? prev.due : day + intervals[step - 1];
    data[name] = [Math.max(Date.now(), (data[name]?.[0] || 0) + 1), step, due, card.last];
    write(data);
  }
  const api = { key, today, intervals, runId, edition, read, histories, unresolved, capture, questions, collect, scopedCards, progress, control, rate, retest, schedule };
  if (typeof module !== 'undefined') module.exports = api;
  else root.mbbsMistakes = api;
})(globalThis);
