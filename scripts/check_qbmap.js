// Run after changing the bank, chapter map, or progress model.
'use strict';
const assert = require('node:assert/strict');
const api = require('../brain/qbmap-model.js');
const exams = require('../brain/exams.js');
global.window = {};
require('../brain/graph.js');
require('../brain/qbank.js');
require('../brain/practice-data.js');
const { BRAIN, MBBS_QBANK, MBBS_PRACTICE } = window;
const items = MBBS_QBANK.items.concat(MBBS_PRACTICE.prof);
const data = api.catalogue(items,BRAIN);
const view = (track,blocks=[]) => api.progress(data,track,blocks,exams,()=>null);
const filters = ['all','mbbs','us'];
assert.equal(api.readFilter(),'all');
assert.equal(api.readFilter('invalid'),'all');
assert.equal(api.readFilter('mbbs'),'mbbs');
assert.equal(api.eligible({t:'BD Practice'},'all'),false);
assert.equal(api.eligible({t:'both'},'invalid'),false);
for (const track of filters) {
  const model = view(track);
  const rows = [...model.chapters.values()].flatMap(c=>c.rows);
  assert.equal(rows.length, items.filter(q=>track==='all' || (track==='us' ? ['us','both'].includes(q.t) : q.t!=='us')).length);
  assert.equal(new Set(rows.map(r=>api.ref(r.q))).size,rows.length);
  assert.equal(api.summary(rows).answered,0);
  for (const c of model.chapters.values()) {
    const links = api.links(model,c);
    assert(links.length,c.id);
    for (const {peer,choices} of links) {
      const {left,right,strength} = choices[0];
      assert.equal(strength,0);
      const ids = api.drill([left,right]);
      assert.equal(ids.length,Math.min(6,left.length+right.length));
      assert(ids[0].startsWith(c.id+'/') && ids[1].startsWith(peer.id+'/'));
      assert.equal(api.resolve(items,track,ids).length,ids.length);
    }
  }
  console.log(track,model.chapters.size,'chapters,',rows.length,'questions');
}
assert.deepEqual(api.resolve(items,'us',api.drill([[{q:MBBS_PRACTICE.prof[0]}]])),[]);
assert.deepEqual(api.resolve(items,'mbbs',['unknown']),[]);
const mixed = [items.find(q=>q.t==='us'),MBBS_PRACTICE.prof[0],items.find(q=>q.t==='both')];
assert.deepEqual(mixed.map(api.questionExam),['USMLE Step 1','MBBS Prof','Both exams']);
const refs = mixed.map(api.ref);
assert.equal(api.resolve(items,'all',refs).length,3);
for (const value of ['mbbs','us','unknown']) assert.deepEqual(api.resolve(items,value,refs),[]);
assert.deepEqual(api.resolve(items,'all',[refs[0],refs[0]]),[]);
const run = {track:'all',run:'mixed',completed:1,done:true,entries:mixed.map(q=>({q,answer:q.a}))};
for (const track of filters) {
  const summary=api.summary([...view(track,[run]).byId.values()]);
  assert.equal(summary.answered,track==='all'?3:2);
  assert.equal(summary.right,summary.answered);
}
const model = view('us'), c = [...model.chapters.values()][0];
const {peer,choices} = api.links(model,c)[0];
const {name,left,right} = choices[0];
const snapshot = (completed,rows) => ({
  done:true, completed, track:'us', mapFocus:c.id,mapPeer:peer.id,mapTerm:name,
  entries:rows.map(({q})=>({q,answer:q.a}))
});
const link = (...blocks) => {
  const current = view('us',blocks);
  return api.links(current,current.chapters.get(c.id)).find(p=>p.peer.id===peer.id).choices[0];
};
const first = snapshot(1,left), second = snapshot(2,right);
assert.equal(link(first).strength,0);
assert.equal(link(second,first).strength,1);
assert.equal(link(first,second).before,0);
const retry = snapshot(3,[left[0]]);
const e = retry.entries[0];
e.answer = (e.q.a+1)%e.q.o.length;
const changed = link(second,retry,first);
assert.equal(changed.before,1);
assert.equal(changed.a.missed,1);
assert.equal(changed.a.answered,left.length);
assert(changed.strength<1);
assert.equal(link(first,second,{...retry,deleted:true}).strength,1);
assert.equal(link(first,second,{...retry,done:false}).strength,1);
e.answer = null;
assert.equal(link(first,second,retry).strength,1);
e.answer = e.q.a;
e.q = {...e.q,q:e.q.q+' changed'};
assert.equal(link(retry).a.answered,0);
console.log('Paired drills, retries, revised questions and connection changes OK.');

require('../brain/home.js');
const cards = require('../brain/bridges.js');
const mistakes = require('../brain/mistakes.js');
const clinical = api.clinicalIndex(data,cards,window.BRAIN_HOME);
for (const track of filters) {
  const m=view(track), edges=api.clinicalLinks(m,clinical);
  assert.equal(edges.length,cards.length);
  assert.equal(new Set(edges.map(e=>e.id)).size,edges.length);
  for(const edge of edges){
    if(edge.card.std)assert(!edge.rows.length);
    for(const [i,side] of edge.sides.entries()) {
      assert(side.href.startsWith('./'+m.chapters.get(side.id).path));
      assert(edge.groups[i].every(r=>r.q.chapter.id===side.id));
    }
    if(!edge.paired){assert.equal(edge.strength,null);continue;}
    const ids=api.drill(edge.groups);
    assert.equal(api.resolve(items,track,ids).length,ids.length);
    assert.notEqual(ids[0].split('/')[0],ids[1].split('/')[0]);
  }
  console.log(track,edges.filter(e=>e.paired).length,'paired clinical bridges');
}
const day=86400000, now=Date.UTC(2026,5,15,12);
const rows=c.rows, q=rows[0].q, id=api.ref(q), key=c.id+'#m'+q.m;
const old=snapshot(now-4*day,rows), other=snapshot(now-day,rows);
const read=k=>k===c.key?JSON.stringify(Array.from({length:c.count},(_,i)=>'m'+(i+1))):null;
const sample=(blocks,options={})=>api.progress(data,'us',blocks,exams,read,{now,...options});
const stats=blocks=>sample(blocks).chapters.get(c.id).stats;
assert.equal(stats([]).state,'gap');
assert.equal(stats([snapshot(now,[rows[0]])]).state,'learning');
assert.equal(stats([old,{...old,completed:old.completed+10}]).retests,0);
assert.equal(stats([old,other]).state,'cleared');
assert.equal(stats([old,other]).repeated,rows.length);
assert.equal(sample([old,other],{end:1}).chapters.get(c.id).stats.read,null);
const wrong=(q.a+1)%q.o.length;
const miss=(run,completed)=>({...snapshot(completed,[]),run,entries:[{q,answer:wrong}]});
const errors=[miss('a',now-3*day),miss('b',now-day)];
const row=[now-2*day,wrong,q.a,mistakes.edition(q)];
const extra=api.extraMistakes(data,new Set(['a','b','deleted']),{
  ['q/'+id+'/a']:row,['q/'+id+'/deleted']:row,['q/'+id+'/remote']:row,
  ['q/'+id+'/stale']:[...row.slice(0,3),row[3]+1]
},mistakes.edition);
const leads=sample(errors,{extra});
const [pair]=api.confusions(leads);
assert.equal(pair.count,3);
assert.equal(pair.rows.length,1);
assert(pair.open && pair.chosen===api.clean(q.o[wrong][0]));
assert.equal(leads.chapters.get(c.id).stats.state,'lead');
assert.equal(api.moves(leads,[])[0].m.id,key);
const repaired=sample([...errors,snapshot(now,rows)],{extra});
assert(!api.confusions(repaired)[0].open);
const lapse=sample([old,miss('lapse',now-2000),snapshot(now,rows)]);
assert.equal(lapse.byId.get(id).repeats,false);
assert.equal(lapse.byId.get(id).retained,0);
const fsrs=require('../brain/fsrs.js');
const bridge=clinical.find(e=>e.sides.length===2);
const pack={manifest:{built:'test',cards:4},modules:{[c.id]:{[q.m]:[0,1,2,3],[q.m+1]:[1]}},
  terms:new Map([[bridge.sides[0].label,{ids:[0,1,2],focus:new Set([1])}]])};
const today=api.day(now);
const daily={'f/test-4/0':[now,today-1,0,1,1,1,1,2,0,1,0,0,1],
  'f/test-4/1':[now,today+4,0,4,3,2,0,2,0,4,0,0,1],
  'f/test-4/2':[now,today,now+1000,1,1,1,0,1,0,0,0,1,1],
  'f/other-4/3':[now,today,0,2,3,2,0,1,0,1,0,0,1]};
const deck=(data,time=now)=>{
  const records=fsrs.rows(data,'test-4');
  return api.reviewIndex({pack,stamp:'test-4',schedule:fsrs.overlay({},records),records},s=>s,time);
};
const reviews=deck(daily);
const cardsOnly=api.measure([],0,now,reviews.all);
assert.equal(cardsOnly.state,'learning');
assert.equal(cardsOnly.answered,0);
assert.equal(cardsOnly.accuracy,null);
assert.equal(cardsOnly.scheduled,3);
assert.equal(cardsOnly.due,1);
const empty=model.modules.get(key).stats, reading=sample([]).modules.get(key).stats;
const rated=sample([],{reviews}), learned=rated.modules.get(key).stats;
assert.equal(empty.reveal,0);
const exploring=level=>api.progress(data,'us',[],exams,()=>null,{
  places:{[c.id]:{m:q.m,trail:{[q.m]:level}}}
}).modules.get(key).stats;
assert(exploring(1).reveal>0 && exploring(4).reveal>exploring(1).reveal);
assert(exploring(4).reveal<reading.reveal);
assert.equal(exploring(4).read,0);
assert.equal(exploring(4).gap,false);
assert.equal(exploring(4).ready,0);
assert(reading.reveal>0 && learned.reveal>reading.reveal);
assert(sample([old],{reviews}).modules.get(key).stats.reveal>learned.reveal);
assert.equal(learned.answered,0);
assert.equal(learned.due,1);
assert.equal(learned.scheduled,3);
assert.equal(rated.chapters.get(c.id).stats.scheduled,3);
assert.equal(reviews.scopes.get(c.id+'#m'+(q.m+1))[0],reviews.all[1]);
assert.equal(reviews.all[2].credit,0);
assert.equal(reviews.all[3].reviewed,false);
const mistakesOnly=api.reviewIndex({pack,stamp:'test-4',records:new Map(),schedule:{
  0:{pending:true,due:today},1:{due:today+2,ivl:2,reps:2,lapses:0}
}},s=>s,now);
assert.equal(mistakesOnly.all[0].reviewed,false);
assert.equal(mistakesOnly.all[0].isDue,true);
assert.equal(mistakesOnly.all[0].credit,0);
assert(mistakesOnly.all[1].credit>0);
assert(deck(daily,now+1001).all[2].isDue);
assert(deck(daily,now+10*day).all[1].credit<reviews.all[1].credit);
assert.equal(deck({...daily,fsrs:[now,0]}).all[1].reviewed,false);
const supported=api.clinicalLinks(rated,[bridge])[0];
assert(supported.ends[0].signal>0);
assert.equal(supported.ends[1].signal,0);
assert.equal(supported.strength,bridge.sides.every(side=>side.questions.some(x=>rated.byId.has(x.id)))?0:null);
const past=sample([old],{reviews,past:true});
assert.equal(past.modules.get(key).stats.scheduled,0);
assert.equal(api.clinicalLinks(past,[bridge])[0].cards.length,0);
console.log('Anki deduplication, due times, fog, recall support and replay isolation OK.');
assert.equal(sample([old],{now:now+40*day}).modules.get(key).stats.refresh,true);
console.log('Recall days, reading, history, paired evidence, deduplication, priorities and schedules OK.');
