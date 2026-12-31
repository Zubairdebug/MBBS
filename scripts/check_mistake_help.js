// node scripts/check_mistake_help.js
'use strict';
const assert = require('node:assert/strict');
const help = require('../brain/mistake-help.js');
const model = require('../brain/mistakes.js');
const map = require('../brain/qbmap-model.js');
const question = {chapter:{id:'one'}, m:2, t:'both', id:'first', q:'How does the coloured prism work?',
  o:[['Refraction','Light bends.'],['Reflection','A mirror reverses the path.']], a:0, e:'A ray bends in the prism.'};
const another = {...question, id:'second', q:'What causes refraction in a prism?', t:'us'};
const shared = {...question, id:'shared', q:'Why does a prism cause refraction?', t:'both'};
// One pair can recur with different letters, stems and rationales. Same
// letter, reverse direction, another chapter and revised stems do not match.
{
  const swapped = {...another,o:[['Reflection','Second rationale.'],question.o[0]],a:1};
  const reverse = {...shared,a:1};
  const elsewhere = {...question,chapter:{id:'other'}};
  const alternative = {...question,id:'third',o:[question.o[0],['Diffraction','Edges.']]};
  const retired = {...shared,id:'older'};
  const items = [question,swapped,reverse,elsewhere,alternative,{...retired,q:'Updated'}];
  const ledger = {};
  function record(q,choice,time) {
    ledger['q/'+help.ref(q)+'/run'+time] = [time,choice,q.a,model.edition(q)];
  }
  record(question,1,1);
  record(question,1,2);
  record(question,0,3);
  record(swapped,0,4);
  record(reverse,0,5);
  record(elsewhere,1,6);
  record(alternative,1,7);
  record(alternative,1,8);
  record(retired,1,9);
  const sources = model.questions(ledger,{items});
  const before = JSON.stringify(sources);
  const pairs = help.repeatedChoices(sources);
  assert.deepEqual(pairs.map(p=>[p.picked,p.answer,p.count]),[
    ['Reflection','Refraction',3],['Diffraction','Refraction',2]]);
  const [first,second] = pairs[0].examples;
  assert(first.source.resolved && !second.source.resolved);
  assert.equal(first.count,2);
  assert.equal(second.choice,0);
  assert.equal(help.comparison(second.source.q,second.choice).wrong,'Second rationale.');
  const prof = sources.filter(s=>map.eligible(s.q,'mbbs'));
  assert.deepEqual(help.repeatedChoices(prof).map(p=>p.picked),['Diffraction','Reflection']);
  assert.deepEqual(help.repeatedChoices(sources,new Set([help.ref(question)])).map(p=>p.picked),['Diffraction']);
  assert.deepEqual(help.repeatedChoices(sources.filter(s=>s.q===swapped)),[]);
  assert.equal(JSON.stringify(sources),before);
  assert.deepEqual(help.repeatedChoices(['A<sup>+</sup>','A<sup>−</sup>'].map(text=>({
    q:{...question,o:[question.o[0],[text,'']]},misses:[[0,1]]
  }))),[]);
}
const match = items => help.matcher({items},map,model);
assert.equal(help.plain('10<sup>−9</sup> and O<sub>2</sub>'),'10⁻⁹ and O₂');
assert.equal(help.comparison(question,null),null);
assert.equal(help.comparison(question,0),null);
assert.equal(help.comparison(question,1).wrong,question.o[1][1]);
assert.equal(help.comparison({...question,o:[question.o[0],['Other','Compare this option with the governing mechanism. '+question.e]]},1).wrong,'');
const candidates=[question,{...question,id:'copy'}, {...another,id:'otherModule',m:5},
  {...another,id:'otherChapter',chapter:{id:'two'}},
  {...another,id:'distractor',q:'How many edges?',o:[['One','One edge.'],['Refraction in a coloured prism','']],e:''},another];
const test=match(candidates);
assert.equal(test.related(question,'all'),another);
assert.equal(test.related(question,'mbbs'),null);
assert.equal(test.related(question,'all','mbbs'),null);
assert.equal(test.related(question,'us','us',new Set([help.ref(another)])),null);
assert.equal(match([...candidates,shared]).related(question,'mbbs'),shared);
assert.equal(test.related({...question,a:1},'all'),null);
const lib={chapters:[question.chapter],rows:[
  [0,2,'Textbook','m2','Refraction in a coloured prism bends light.','','BD Practice'],
  [0,3,'Textbook','m3','Refraction in a coloured prism bends light.','','Both'],
  [0,2,'Tables','m2','A prism bends light through refraction.','','Both'],
  [0,2,'Modules','m2','Refraction in a coloured prism bends light.','','Both']
],dictionary:{diagrams:{2:'rays'}}};
assert.equal(test.lesson(question,1,lib).index,2);
assert.equal(test.lesson(question,1,lib).diagram,'rays');
assert.equal(test.lesson({...question,q:'Older stem'},1,lib),null);
assert.equal(test.lesson(question,1,{...lib,rows:[lib.rows[0]]}),null);

const storage = new Map();
global.localStorage={getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)};
global.dispatchEvent=()=>{};
const plan=()=>model.retest(model.read(),question);
assert.throws(()=>model.schedule(question,'all',true));
model.capture([[question,1]],'tutor');
model.schedule(question,'us',true);
assert.equal(plan().due,model.today()+1);
assert.equal(plan().track,'us');
assert.equal(model.retest(model.read(),{...question,q:'Changed'}),null);
const attempt=()=>({...plan(),target:help.ref(another)});
const prior=attempt();
model.schedule(question,'us',false);
assert.equal(plan(),null);
model.schedule(question,'us',true);
model.capture([[another,0]],'stale',prior);
assert(plan());
model.capture([[another,null]],'skip',attempt());
assert(plan());
model.capture([[another,0]],'related',attempt());
assert.equal(plan(),null);
assert.deepEqual(model.unresolved('one'),['first']);
model.schedule(question,'us',true);
model.capture([[another,1]],'anotherMiss',attempt());
assert.equal(plan(),null);
assert.equal(model.unresolved('one').length,2);
model.capture([[question,0]],'retry');
assert.deepEqual(model.unresolved('one'),['second']);

global.window={};
require('../brain/qbank.js');
require('../brain/practice-data.js');
require('../brain/graph.js');
require('../brain/search-data.js');
const {MBBS_QBANK,MBBS_PRACTICE,BRAIN,MBBS_SEARCH_DATA}=window;
const items=MBBS_QBANK.items.concat(MBBS_PRACTICE.prof);
const full=help.matcher({items},map,model,BRAIN);
let related=0, passages=0, diagrams=0;
for (const q of items) {
  const choice=(q.a+1)%q.o.length;
  assert(help.comparison(q,choice).right);
  for (const track of ['all','mbbs','us']) {
    const r=full.related(q,track);
    if (!r) continue;
    if (track==='all') related++;
    assert(map.eligible(r,track) && map.eligible(q,track));
    assert.notEqual(help.ref(q),help.ref(r));
    assert.notEqual(q.q,r.q);
    assert.equal(q.chapter.id,r.chapter.id);
    assert.equal(q.m,r.m);
  }
  const hit=full.lesson(q,choice,MBBS_SEARCH_DATA);
  if (!hit) continue;
  passages++;
  const [,m,kind,,,,track]=MBBS_SEARCH_DATA.rows[hit.index];
  assert.equal(hit.chapter.id,q.chapter.id);
  assert.equal(m,q.m);
  assert.equal(track,'Both');
  assert(['Textbook','Tables'].includes(kind));
  if (hit.diagram) diagrams++;
}
assert(related && passages && diagrams);
console.log('Mistake help OK', {questions:items.length, related, passages, diagrams});
