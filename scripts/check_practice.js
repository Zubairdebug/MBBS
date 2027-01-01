// Run after scripts/build_qbank.js. Exercise the same records used by both tracks.
'use strict';
const assert = require('node:assert/strict');
global.window = {};
require('../brain/graph.js');
require('../brain/qbank.js');
require('../brain/practice-data.js');
const exams = require('../brain/exams.js');
const mistakes = require('../brain/mistakes.js');
const {eligible} = require('../brain/qbmap-model.js');
const mix = require('../brain/question-mix.js');
const sessions = require('../brain/qbank-session.js');
const { BRAIN, MBBS_QBANK:bank, MBBS_PRACTICE:{prof,flashcards} } = window;
const ids = new Set(), rows = bank.items.concat(prof);
const localOnly = /\[BD Practice\]|Bangladesh Clinical Practice \(Divergent from USMLE\)/i;
const topics = new Map(BRAIN.modules.map(m=>[BRAIN.chapters[m.c].id+'/'+m.m,m.title]));
const chapters = new Map(BRAIN.chapters.map(c=>[c.id,c]));
for (const [index,q] of rows.entries()) {
  const key = q.chapter.id+'/'+q.id;
  assert(!ids.has(key),key);
  ids.add(key);
  assert((index < bank.items.length ? ['us','both'] : ['bd','prof']).includes(q.t),key);
  const chapter=chapters.get(q.chapter.id);
  assert(chapter && topics.has(chapter.id+'/'+q.m),key+' has no chapter module');
  assert.equal(q.chapter.href,'./'+chapter.path+'#m'+q.m,key+' links to the wrong lesson');
  assert.equal(eligible(q,'all'),true,key);
  assert.equal(eligible(q,'mbbs'),q.t!=='us',key);
  assert.equal(eligible(q,'us'),q.t==='us'||q.t==='both',key);
  assert(!localOnly.test(JSON.stringify(q)) && !localOnly.test(topics.get(q.chapter.id+'/'+q.m)),key);
  assert(exams.valid(exams.start(bank.built,'tutor',[{index,q}])),key);
}
for (const c of BRAIN.chapters) {
  assert(rows.some(q=>q.chapter.id===c.id),c.id+' missing from the QBank chapter selector');
  const cards = flashcards[c.id];
  assert(cards.length && new Set(cards.map(x=>x.id)).size===cards.length,c.id);
  for (const x of cards) {
    assert(x.f && x.b && x.m && x.m<=c.modules,c.id+'/'+x.id);
    assert(topics.has(c.id+'/'+x.m),c.id+'/'+x.id+' has no card module');
    assert(!localOnly.test(JSON.stringify(x)) && !localOnly.test(topics.get(c.id+'/'+x.m)),c.id);
  }
}
// Neoplasia has ordinary Prof questions and a separate chapter-only service pathway.
// A "bd" exam track must not hide the former or publish the latter.
const neoplasia = rows.filter(q=>q.chapter.id==='path_ch05');
const neoCards = flashcards.path_ch05;
assert(neoplasia.some(q=>q.t==='bd') && neoplasia.some(q=>q.t==='both') && neoplasia.some(q=>q.t==='us'));
const letters = [0,0,0,0,0];
for (const q of neoplasia) {
  assert.equal(q.o.length,5,q.id);
  assert.equal(new Set(q.o.map(([label])=>label)).size,5,q.id);
  assert(q.o.every(([label,why])=>label && why) && q.src && q.o[q.a],q.id);
  letters[q.a]++;
}
assert.equal(new Set(letters).size,1,'Unbalanced Neoplasia answer positions');
assert(neoCards.some(c=>c.tag==='Prof Viva'));
for (const item of [...neoplasia,...neoCards]) {
  assert(item.m>=1 && item.m<=24 && item.src,'Check source and teaching module for '+item.id);
}
// Unified recall uses complete questions or private card IDs, never fabricated choices.
const independent=rows.filter(sessions.standalone);
assert(independent.length>100);
const sample=independent.slice(0,10);
assert(!sessions.standalone({...sample[0],q:'Which of the following statements is correct?'}));
assert.deepEqual(sessions.mix([], [1],10),[]);
assert.deepEqual(sessions.mix(sample,[],10),[]);
for (const available of [1,3,5,18]) {
  const shuffled=sessions.mix(sample,Array.from({length:available},(_,i)=>i),10);
  const cards=shuffled.filter(x=>!x.q);
  assert.equal(shuffled.length,10);
  assert.equal(cards.length,Math.min(5,available));
  assert.equal(new Set(cards.map(x=>x.id)).size,cards.length);
  assert(shuffled.every(x=>x.q ? sample.includes(x.q) : Object.keys(x).join()==='id'));
}
const linked=sessions.linkedPlan;
const studyPlan={rank:()=>[[{id:1,why:'future'},{id:2,why:'buried'},{id:3,why:'match'}]],
  eligible:id=>id!==1,allow:id=>id!==2,due:[2,3,4,4]};
const answers=sample.map(q=>({q,answer:q.a}));
assert.deepEqual([...linked([{q:sample[0],answer:null}],studyPlan,false)],[]);
assert.deepEqual([...linked(answers,studyPlan,false)],[[3,'match']]);
assert.deepEqual([...linked(answers,studyPlan,true).keys()],[3,4]);
assert.deepEqual(sessions.topics([sample[0],sample[0]]),[[sample[0].chapter.id,sample[0].m]]);
assert.deepEqual(sessions.topics([sample[0]],true),[[sample[0].chapter.id,0]]);
let loaded=false, prompts=0;
global.ankingMistakes={status:()=>({ready:true,loaded}),load:()=>prompts++};
assert(!sessions.requirePack());
assert.equal(prompts,1);
loaded=true;
assert(sessions.requirePack());
delete global.ankingMistakes;

// Mixing never renumbers a question, even when it comes from a Prof supplement.
const catalogue = mix.catalogue(rows, BRAIN);
const indices = [];
for (const c of catalogue) {
  for (const t of c.topics) {
    assert(t.title.includes(topics.get(c.id+'/'+t.m)));
    for (const i of t.indices) {
      assert.equal(rows[i].chapter.id,c.id);
      assert.equal(rows[i].m,t.m);
      indices.push(i);
    }
  }
}
assert.deepEqual(indices.sort((a,b)=>a-b),rows.map((_,i)=>i));
// Chapter copies stay in the catalogue but do not repeat in general practice.
const copies = ['abx_part1/q84','abx_part2/p2-7'].map(id=>rows.findIndex(q=>q.chapter.id+'/'+q.id===id));
assert(copies.every(i=>i>=0));
assert.deepEqual(mix.unique(rows,copies),[copies[0]]);
assert.deepEqual(mix.unique(rows,copies.slice().reverse()),[copies[1]]);
assert.deepEqual(mix.unique(rows,[copies[1]]),[copies[1]]);
for (const track of ['all','mbbs','us']) {
  const pool = indices.filter(i=>eligible(rows[i],track));
  const original = pool.slice();
  for (const size of [10,20,40]) {
    const balanced = mix.balanced(rows,mix.unique(rows,pool),size);
    const subjects = Object.values(balanced.reduce((counts,i)=>{
      const subject=rows[i].chapter.subject;
      counts[subject]=(counts[subject]||0)+1;
      return counts;
    },{}));
    assert.equal(subjects.length,3);
    assert(Math.max(...subjects)-Math.min(...subjects)<=1);
    assert.equal(mix.unique(rows,balanced).length,size);
    assert(balanced.every(i=>eligible(rows[i],track)));
    const drawn = mix.draw(rows,pool,size);
    assert.equal(new Set(drawn).size,size);
    assert.equal(new Set(drawn.map(i=>rows[i].chapter.id)).size,Math.min(size,catalogue.length));
    assert(drawn.every(i=>eligible(rows[i],track)));
    assert(exams.valid(exams.start(bank.built,'timed',drawn.map(index=>({index,q:rows[index]})))));
  }
  assert.deepEqual(pool,original);
}
const a = catalogue.find(c=>c.id==='cvs_part1'), b = catalogue.find(c=>c.id==='path_ch03');
const cardio = catalogue.find(c=>c.id==='physio_ch01').topics.find(t=>t.m===12);
const selected = [...a.topics.flatMap(t=>t.indices),...b.topics.flatMap(t=>t.indices),cardio.indices[0]];
const block = mix.draw(rows,selected,10);
assert(block.every(i=>selected.includes(i)));
assert(block.includes(cardio.indices[0]));
for (const c of [a,b]) {
  const part = block.filter(i=>rows[i].chapter.id===c.id);
  assert([4,5].includes(part.length));
  assert.equal(new Set(part.map(i=>rows[i].m)).size,part.length);
}
assert.deepEqual(mix.draw(rows,[],10),[]);
assert.deepEqual(new Set(mix.balanced(rows,selected,selected.length+1)),new Set(selected));
assert.deepEqual(new Set(mix.draw(rows,selected.slice(0,3),10)),new Set(selected.slice(0,3)));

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
