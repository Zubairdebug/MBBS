// Links are literal overlaps in stems, never inferred from distractors or explanations.
((root) => {
  'use strict';
  const ref = q => q.chapter.id + '/' + q.id;
  const eligible = (q, track) => q.t === 'both' ||
    (track === 'us' ? q.t === 'us' : track === 'mbbs' && ['bd','prof'].includes(q.t));
  const words = s => s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];

  // Index the vocabulary by first word so switching tracks needs no text search.
  function catalogue(items, graph) {
    const vocab = new Map();
    const ambiguous = /^(SAME|LAST|Medicine|Absence|Dependent|Cavity|Flare|DGHS|Depot|Plateau|Trough|Distribution|Compensation|Extraction|Induction|Adherence|Relapse|Pain|Pregnancy)$/i;
    for (const [name,drug] of graph.names) {
      const tokens = words(name);
      if (!tokens.length || tokens[0].length < 2 || name.length < 4 || ambiguous.test(name) || !/\p{L}/u.test(name)) continue;
      if (!vocab.has(tokens[0])) vocab.set(tokens[0], []);
      vocab.get(tokens[0]).push({name,drug,tokens});
    }
    const rows = items.map(q => {
      const tokens = words(q.q.replace(/<[^>]*>/g, ' ')), terms = new Set();
      tokens.forEach((word,i) => {
        for (const term of vocab.get(word) || []) {
          if (term.tokens.every((w,j) => tokens[i+j] === w)) terms.add(term);
        }
      });
      return {q, terms};
    });
    return {graph,rows};
  }

  // The last submitted answer wins. A retry cannot inflate coverage and an
  // edited stem, option or key does not inherit an older question's result.
  function progress({graph,rows}, track, blocks, exams, read) {
    const latest = new Map(), previous = new Map(), practised = new Map();
    const submitted = blocks.filter(b => b.done && !b.deleted).sort((a,b) => b.completed-a.completed);
    for (const b of submitted) {
      // Keep the chosen term on the line after a drill, even if another
      // term now ranks higher as a suggestion.
      if (b.track === track && b.mapFocus && b.mapPeer && typeof b.mapTerm === 'string') {
        const key = [b.mapFocus,b.mapPeer].sort().join('/');
        if (!practised.has(key)) practised.set(key,b.mapTerm);
      }
      for (const e of b.entries) {
        if (e.answer == null) continue;
        const id = exams.identity(e.q);
        if (!latest.has(id)) latest.set(id, {
          time:b.completed, correct:e.answer === e.q.a, last:b === submitted[0]
        });
        if (b !== submitted[0] && !previous.has(id)) previous.set(id,e.answer === e.q.a);
      }
    }
    const chapters = new Map(), terms = new Map();
    const list = key => {
      try { const a = JSON.parse(read(key)); return Array.isArray(a) ? a : []; }
      catch { return []; }
    };
    graph.chapters.forEach((c,i) => {
      const fresh = !c.build || read(c.build[0]) === c.build[1];
      const done = new Set(fresh ? list(c.key).map(v => Number(String(v).match(/\d+/)?.[0])) : []);
      const shaky = new Set(fresh ? list(c.shaky+'sbas') : []);
      const modules = new Map(graph.modules.filter(m => m.c === i).map(m => [m.m, {...m,rows:[]}]));
      chapters.set(c.id,{...c,done,shaky,modules,rows:[],terms:new Map()});
    });
    for (const {q,terms:names} of rows) {
      if (!eligible(q,track)) continue;
      const c = chapters.get(q.chapter.id);
      if (!c) continue;
      c.subject = q.chapter.subject;
      const id = exams.identity(q);
      const row = {q,read:c.done.has(q.m),shaky:c.shaky.has(q.id),before:previous.get(id),...latest.get(id)};
      c.rows.push(row);
      if (!c.modules.has(q.m)) c.modules.set(q.m,{m:q.m,title:'Module '+q.m,rows:[]});
      c.modules.get(q.m).rows.push(row);
      for (const term of names) {
        if (!terms.has(term)) terms.set(term,new Map());
        if (!c.terms.has(term)) {
          c.terms.set(term,[]);
          terms.get(term).set(c.id,c.terms.get(term));
        }
        c.terms.get(term).push(row);
      }
    }
    for (const c of chapters.values()) if (!c.rows.length) chapters.delete(c.id);
    return {chapters,terms,practised};
  }
  function summary(rows) {
    const total = rows.length, right = rows.filter(r => r.correct).length;
    const missed = rows.filter(r => r.correct === false).length;
    const ready = rows.filter(r => r.read && r.correct == null).length;
    return {total,right,missed,ready,answered:right+missed};
  }
  // A connection is only as strong as its less practised end.
  function links(model,c) {
    const pairs = new Map();
    for (const [term,left] of c.terms) {
      const peers = model.terms.get(term);
      for (const [id,right] of peers) {
        if (id === c.id) continue;
        const a = summary(left), b = summary(right);
        const strength = Math.min(a.right/a.total,b.right/b.total);
        const breadth = Math.min(a.total,b.total);
        const score = (a.missed+b.missed ? 12 : 0) + (a.ready+b.ready ? 4 : 0)
          + (a.right+b.right && !strength ? 5 : 0) + Math.min(breadth,5)
          + (term.drug ? 2 : 0) - Math.log2(peers.size) - 4*strength;
        if (!pairs.has(id)) pairs.set(id,{peer:model.chapters.get(id),choices:[]});
        const before = left.some(r => r.last) || right.some(r => r.last)
          ? Math.min(left.filter(r => r.before).length/a.total,right.filter(r => r.before).length/b.total) : null;
        pairs.get(id).choices.push({name:term.name,left,right,a,b,score,strength,before});
      }
    }
    const ranked = [...pairs.values()];
    for (const pair of ranked) {
      const saved = model.practised.get([c.id,pair.peer.id].sort().join('/'));
      pair.choices.sort((a,b) => Number(b.name === saved)-Number(a.name === saved) ||
        b.score-a.score || a.name.localeCompare(b.name));
    }
    return ranked.sort((a,b) => b.choices[0].score-a.choices[0].score);
  }
  function priority(row) {
    return row.correct === false ? 0 : row.shaky ? 1 : row.correct ? 4 : row.read ? 2 : 3;
  }
  function drill(groups, size = 6) {
    const queues = groups.map(rows => [...rows].sort((a,b) =>
      priority(a)-priority(b) || (a.time || 0)-(b.time || 0)));
    const ids = [];
    while (ids.length < size && queues.some(q => q.length)) {
      for (const queue of queues) if (queue.length && ids.length < size) ids.push(ref(queue.shift().q));
    }
    return ids;
  }
  function resolve(items,track,ids) {
    if (!['us','mbbs'].includes(track) || !ids.length || ids.length > 40 || new Set(ids).size !== ids.length) return [];
    const index = new Map(items.map((q,i) => [ref(q),i]));
    const indices = ids.map(id => index.get(id));
    return indices.every(i => i != null && eligible(items[i],track)) ? indices : [];
  }
  const api = {catalogue,progress,summary,links,drill,resolve};
  if (typeof module !== 'undefined') module.exports = api;
  else root.qbMapModel = api;
})(globalThis);
