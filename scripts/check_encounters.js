'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {literal} = require('../brain/literal.js');
const patients = require('../brain/patients.js');
const {encounter,stages} = require('../brain/encounters.js');
const registry = new Map(literal(fs.readFileSync('index.html','utf8'),'CHAPTERS').map(c=>[c.id,c]));
const pages = new Map();
let decisions = 0, options = 0, lessons = 0;
const before = JSON.stringify(patients);
assert.equal(new Set(patients.map(p=>p.id)).size,patients.length);
for (const p of patients) {
  assert(p.stem && p.title && p.setting && p.sources && p.outcome,p.id);
  assert(p.history.length && p.history.every(([question,reply])=>question && reply),p.id);
  assert.equal(p.decisions.length,stages.length-1,p.id);
  for (const [id,numbers] of Object.entries(p.lessons)) {
    const c = registry.get(id);
    assert(c,id);
    if (!pages.has(id)) pages.set(id,fs.readFileSync((c.dir||'pharma/')+c.file,'utf8'));
    const html = pages.get(id);
    assert(html.includes('data-chapter="'+id+'"') && html.includes('brain/anki.js'),id);
    for (const m of numbers) {
      assert(html.includes('id="m'+m+'"'),id + '/' + m);
      lessons++;
    }
  }
  const missed = encounter(p), clean = encounter(p);
  missed.next();
  assert.equal(missed.step,0);
  for (const run of [missed,clean]) {
    run.ask(0); run.ask(0);
    assert.equal(run.asked.size,1);
    run.next();
  }
  for (const [i,pairs] of p.decisions.entries()) {
    assert(pairs.length>=2 && pairs.every(([choice,why])=>choice && why),p.id);
    assert.equal(new Set(pairs.map(o=>o[0])).size,pairs.length);
    const r = missed.rounds[i];
    assert.deepEqual([...r.order].sort(),pairs.map((_,index)=>index));
    for (const n of r.order.filter(n=>n!==0)) {
      missed.choose(n);
      missed.choose(n);
      missed.next();
      assert(!missed.ready);
      assert.equal(missed.step,i+1);
    }
    for (const run of [missed,clean]) {
      run.choose(0);
      run.choose(1);
      assert(run.ready);
      run.next();
    }
    assert.equal(r.tried.length,pairs.length);
    assert.equal(clean.rounds[i].tried.length,1);
    decisions++;
    options+=pairs.length;
  }
  assert(missed.done && clean.done);
  assert.equal(missed.score,0);
  assert.equal(clean.score,p.decisions.length);
  assert.equal(encounter(p).step,0);
}
assert.equal(JSON.stringify(patients),before);
console.log('Encounters passed',{patients:patients.length,chapters:pages.size,lessons,decisions,options});
