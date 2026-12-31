/* Rank only teaching text and existing, eligible questions. The comparison
   always uses the answer and rationales from the attempt being viewed. */
(function (root) {
  'use strict';
  const search = typeof module !== 'undefined' ? require('./search.js') : root.studySearch;
  const ref = q => q.chapter.id + '/' + q.id;
  // Keep powers and chemical indices unambiguous in text-only comparisons.
  const plain = text => String(text || '')
    .replace(/<(sup|sub)>([0-9+−-]+)<\/\1>/gi,(_,tag,n)=>Array.from(n,c=>
      (tag.toLowerCase()==='sup'?'⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻':'₀₁₂₃₄₅₆₇₈₉₊₋₋')['0123456789+−-'.indexOf(c)]).join(''))
    .replace(/<\/?(?:sub|sup|i|strong|em|b)>/gi, '');
  const fold = text => {
    const s=plain(text).replace(/non[- ]proprietary/gi,'nonproprietary');
    return search?.fold ? search.fold(s) : s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  };
  // Common stem wording, units and nonspecific signs make poor topic anchors.
  const skip = new Set(`the and for from into through after before with without when which what whose that
    this these those because rather than why how was has had have are can could may might does would should
    will not but only more less most least much many other another both under over within during about
    therefore also then here where same between still their they there them each been being often one two
    three four five next daily days day hours weeks minutes years year old early later long time initial
    initially recent recently months week first second third man woman child male female adult boy girl
    infant person people young older elderly pregnant patient patients nurse doctor clinic history previous
    given taking takes receives started treatment treated drug drugs therapy prescribed prescribing cause
    causes caused develops develop presents presentation reports shows confirmed following answer option
    correct statement feature finding findings clinical effect effects mechanism change changes class type
    increases decreases increased decreased leads results result likely best important common high low
    normal higher lower option compare governing explains explanation example used use disease illness
    symptoms signs onset sudden acute chronic needs seen due syndrome prolonged test diagnosis examination
    level levels medicine give start receiving dose doses regimen recommended appropriate accurate indicates
    complication risk typical improves useful except primary secondary cell cells tissue heart blood body
    pressure longer rapid severe control response term new along pain fever having taken per single associated
    include select different well route oral intravenous administered administration action acts problem active
    name kind usual laboratory biopsy mmol units litre mmhg tender serum fits agent directly becomes while
    despite loss must reduced falls exposure`.split(/\s+/));
  const words = text => new Set(fold(text).split(' ').filter(w =>
    w.length >= 3 && !skip.has(w) && /\p{L}/u.test(w)));

  function comparison(q, choice) {
    if (!Number.isInteger(choice) || choice === q.a || !q.o[choice]) return null;
    const [picked,why] = q.o[choice], [answer,reason] = q.o[q.a];
    const shared = plain(why).replace(/^Compare this option with the governing mechanism\.\s*/i,'');
    const repeated = [q.e,reason].some(s => fold(s) === fold(shared));
    return { picked:plain(picked), answer:plain(answer),
      wrong:repeated ? '' : shared, right:plain(reason || q.e), explanation:plain(q.e) };
  }

  // Only compare complete, directional answer pairs in this chapter. Keep
  // signs, case and units intact, and keep each stem's own teaching text.
  function repeatedChoices(sources, pending = new Set()) {
    const groups = new Map();
    const label = text => plain(text).replace(/\s+/g,' ').trim();
    for (const source of sources) {
      const {q,misses} = source;
      if (pending.has(ref(q))) continue;
      const answer = label(q.o[q.a][0]);
      const choices = new Map();
      for (const [time,choice] of misses) {
        if (!Number.isInteger(choice) || !q.o[choice] || choice === q.a) continue;
        const picked = label(q.o[choice][0]);
        if (!picked || !answer || picked === answer) continue;
        const key = JSON.stringify([q.chapter.id,picked,answer]);
        if (!groups.has(key)) groups.set(key,{picked,answer,count:0,last:0,examples:[]});
        const pair = groups.get(key);
        if (!choices.has(choice)) {
          const example = {source,choice,count:0,last:0};
          choices.set(choice,example);
          pair.examples.push(example);
        }
        const example = choices.get(choice);
        example.count++;
        example.last = Math.max(example.last,time);
        pair.count++;
        pair.last = Math.max(pair.last,time);
      }
    }
    const ranked = (a,b) => b.count-a.count || b.last-a.last;
    const result = [...groups.values()].filter(pair => pair.count > 1);
    for (const pair of result) pair.examples.sort(ranked);
    return result.sort(ranked);
  }

  function matcher(bank, map, model, graph=root.BRAIN) {
    const names=new Set((graph?.names || []).map(([name])=>fold(name)));
    const byId = new Map(), groups = new Map(), counts = new Map();
    const group = q => q.chapter.id + '/' + q.m;
    // Keep distractors out of the concept index. A false alternative by
    // itself must never link two questions or select a lesson.
    function profile(q) {
      const key = words(q.o[q.a][0]);
      const main = new Set([...key,...words(q.q)]);
      const terms = new Set([...main,...words(q.e),...words(q.o[q.a][1])]);
      return {q, key, main, terms, stem:fold(q.q)};
    }
    for (const q of bank.items) {
      const row = profile(q);
      byId.set(ref(q), row);
      if (!groups.has(group(q))) groups.set(group(q), []);
      groups.get(group(q)).push(row);
      for (const term of row.terms) counts.set(term,(counts.get(term)||0)+1);
    }
    function current(q) {
      const row = byId.get(ref(q));
      return row && row.q.a === q.a && row.q.m === q.m && model.edition(row.q) === model.edition(q) ? row : null;
    }
    // Give specific terms more weight than common findings. A lone word
    // needs to be distinctive and central on both sides.
    function overlap(a,b,passage=false) {
      let score=0, central=0, distinctive=false, keyed=false, named=false;
      for (const word of a.terms) {
        if (!b.terms.has(word)) continue;
        const frequency = counts.get(word);
        const weight = Math.max(1, Math.log((bank.items.length+1)/(frequency+1)));
        if (a.main.has(word) && b.main.has(word)) {
          central++;
          if (a.key.has(word) || b.key.has(word)) keyed=true;
          if (names.has(word)) named=true;
          if (word.length >= 5 && frequency <= 18 && (a.key.has(word) || b.key.has(word)) &&
              (passage || names.has(word) || (a.key.has(word) && b.key.has(word)))) distinctive=true;
        }
        score += weight * (a.key.has(word) ? 2 : a.main.has(word) ? 1 : .6);
      }
      if (!central || (!passage && central<2 && !named && !distinctive)) return 0;
      return distinctive || (keyed && score>=8) || (central>=2 && score>=9) ? score : 0;
    }
    function related(q, track, saved=track, exclude=new Set()) {
      const row=current(q);
      const allowed = item => map.eligible(item,track) && map.eligible(item,saved);
      if (!row || !allowed(row.q)) return null;
      let best=null, high=0;
      for (const other of groups.get(group(q))) {
        if (other === row || other.stem === row.stem || exclude.has(ref(other.q)) || !allowed(other.q)) continue;
        const score = Math.min(overlap(row,other),overlap(other,row));
        if (score > high) { best=other.q; high=score; }
      }
      return best;
    }

    function lesson(q, choice, library) {
      const row=current(q);
      if (!row) return null;
      const ci=library.chapters.findIndex(c=>c.id===q.chapter.id);
      if (ci<0) return null;
      const picked=words(q.o[choice]?.[0]);
      let best=null, high=0;
      library.rows.forEach(([c,m,kind,anchor,title,,track],index)=>{
        if (c!==ci || m!==q.m || track!=='Both' || !['Textbook','Tables'].includes(kind) ||
            !anchor || title.length < 24 || /\[BD Practice\]|Bangladesh Clinical Practice|^30-second primer/i.test(title)) return;
        const terms=words(title);
        const score=overlap(row,{main:terms,terms,key:new Set()},true);
        if (!score) return;
        const rank=(score + (Array.from(picked).some(w=>terms.has(w)) ? 2 : 0)) /
          Math.sqrt(Math.max(10,terms.size));
        if (rank > high) {
          high=rank;
          best={chapter:library.chapters[c],index,title,diagram:library.dictionary?.diagrams?.[index]};
        }
      });
      return best;
    }
    return {current,related,lesson};
  }
  const api={comparison,repeatedChoices,matcher,ref,plain};
  if (typeof module !== 'undefined') module.exports=api;
  else root.mistakeHelp=api;
})(globalThis);
