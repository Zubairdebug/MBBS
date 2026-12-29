// Run after scripts/build_qbank.js. Exercise the same records used by both tracks.
'use strict';
const assert = require('node:assert/strict');
global.window = {};
require('../brain/graph.js');
require('../brain/qbank.js');
require('../brain/practice-data.js');
const exams = require('../brain/exams.js');
const mistakes = require('../brain/mistakes.js');
const { BRAIN, MBBS_QBANK:bank, MBBS_PRACTICE:{prof,flashcards} } = window;
const ids = new Set(), rows = bank.items.concat(prof);
const localOnly = /\[BD Practice\]|Bangladesh Clinical Practice \(Divergent from USMLE\)/i;
const topics = new Map(BRAIN.modules.map(m=>[BRAIN.chapters[m.c].id+'/'+m.m,m.title]));
for (const [index,q] of rows.entries()) {
  const key = q.chapter.id+'/'+q.id;
  assert(!ids.has(key),key);
  ids.add(key);
  assert((index < bank.items.length ? ['us','both'] : ['bd','prof']).includes(q.t),key);
  assert(!localOnly.test(JSON.stringify(q)) && !localOnly.test(topics.get(q.chapter.id+'/'+q.m)),key);
  assert(exams.valid(exams.start(bank.built,'tutor',[{index,q}])),key);
}
for (const c of BRAIN.chapters) {
  const cards = flashcards[c.id];
  assert(cards.length && new Set(cards.map(x=>x.id)).size===cards.length,c.id);
  for (const x of cards) {
    assert(x.f && x.b && x.m && x.m<=c.modules,c.id+'/'+x.id);
    assert(!localOnly.test(JSON.stringify(x)) && !localOnly.test(topics.get(c.id+'/'+x.m)),c.id);
  }
}
let raw = '{}';
global.localStorage = {getItem:()=>raw, setItem:(_,v)=>{raw=v;}};
global.dispatchEvent = ()=>{};
for (const q of [prof.reduce((a,b)=>a.o.length>b.o.length?a:b),bank.items.find(q=>q.t==='both')]) {
  const wrong = q.a===q.o.length-1 ? 0 : q.o.length-1;
  assert(mistakes.capture([[q,wrong]],'first'));
  assert(!mistakes.capture([[q,wrong]],'first'));
  assert(mistakes.capture([[q,q.a]],'retry'));
}
const sources = mistakes.questions(mistakes.read(),{items:rows});
assert.equal(sources.length,2);
assert(sources.every(s=>s.resolved && s.misses.length===1 && s.attempts.length===2));
console.log('Practice OK:',ids.size,'unique questions,',prof.length,'Prof-only,',
  Object.values(flashcards).flat().length,'cards across',BRAIN.chapters.length,'chapters.');
