// Offline regression checks. Use synthetic cards, dates, storage and account copies.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const model = require('../brain/mistakes.js');
const store = new Map();
global.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k,v) => store.set(k,v) };
global.dispatchEvent = () => {};
const q = { chapter: { id:'ans_part1' }, id:'q1', q:'First', o:[['A'],['B'],['C']], a:0, t:'us' };
const q2 = { ...q, chapter:{id:'ans_part2'}, q:'Second', t:'bd' };
const bank = {items:[q,q2]};
const count = () => Object.keys(model.read()).length;
model.capture([[q,null],[q2,0]],'skipped');
assert.equal(count(),0);
model.capture([[q,1],[q2,2]],'first');
model.capture([[q,1]],'first');
assert.equal(count(),2);
model.capture([[q,2]],'second');
assert.deepEqual(model.unresolved('ans_part1'),['q1']);
const rank = () => [[{id:1}],[{id:1}],[{id:2}],[{id:3}]];
const cards = () => model.collect(model.questions(model.read(),bank),rank,'test-4');
const first = cards()[0];
assert.equal(cards().length,3);
assert.equal(first.count,3);
assert.equal(first.links.length,3);
const {eligible}=require('../brain/qbmap-model.js');
const scoped=filter=>model.scopedCards(cards(),s=>eligible(s.q,filter));
assert.equal(scoped('all').length,3);
assert.equal(scoped('us')[0].count,2);
const mbbs=scoped('mbbs')[0];
assert.equal(mbbs.count,1);
assert.equal(mbbs.links.length,1);
assert.equal(mbbs.links[0].source.q.id,q2.id);
assert.equal(mbbs.links[0].source.q.t,'bd');
assert.equal(mbbs.last,first.last);
assert.equal(mbbs.ref,first.ref);
assert.equal(first.links.length,3);
assert.equal(model.questions(model.read(),{items:[{...q,o:[['X'],['Y']]}]}).length,0);
const state = day => model.progress(model.read(),first,day);
assert.equal(state(10).status,'Unresolved');
model.rate(first,1,10);
assert.equal(model.progress(model.read(),mbbs,10).step,1);
assert.equal(state(10).status,'Learning');
assert.equal(state(10).due,11);
model.rate(first,1,10);
assert.equal(state(10).step,1);
for (const [day,due] of [[11,14],[14,21],[21,35],[35,65]]) {
  assert(state(day).ready);
  model.rate(first,1,day);
  assert.equal(state(day).due,due);
}
model.rate(first,1,65);
assert.equal(state(65).status,'Mastered');
assert(!state(66).ready);
model.control(first,1);
assert.equal(state(66).status,'Suspended');
assert.throws(()=>model.rate(first,1,66));
model.control(first,2);
assert.equal(state(66).status,'Removed');
model.control(first,0);
assert.equal(state(66).status,'Mastered');
model.capture([[q,0]],'retry');
assert.deepEqual(model.unresolved('ans_part1'),[]);
assert.equal(cards()[0].count,3);
model.capture([[q,1]],'newmiss');
assert.equal(model.progress(model.read(),cards()[0],67).status,'Unresolved');
model.rate(cards()[0],0,67);
assert.equal(model.progress(model.read(),cards()[0],67).due,68);
assert.equal(model.progress(model.read(),{...first,ref:'another-4/1'},67).step,0);

// Run the production merge and request path with a memory-only Firestore stand-in.
let remote = {}, writes = 0;
function device(initial) {
  const storage = { hubsync_session:JSON.stringify({uid:'test',until:Date.now()+60000,id:'fake'}),
    [model.key]:JSON.stringify(initial), mbbs_anking_bookmarks_v1:'private' };
  Object.defineProperties(storage,{
    getItem:{value:k=>storage[k]??null},setItem:{value:(k,v)=>{storage[k]=v}}
  });
  const window = {};
  const context = { window, localStorage:storage, navigator:{}, document:{currentScript:{dataset:{role:'hub'}},addEventListener(){}},
    Event, addEventListener(){},dispatchEvent(){}, fetch:async (url,options) => {
      assert(url.includes('/documents/progress/test'));
      if (options.method === 'PATCH') {
        remote = JSON.parse(JSON.parse(options.body).fields.state.stringValue);
        writes++;
      }
      return {ok:true,json:async()=>({updateTime:'rev'+writes,fields:{state:{stringValue:JSON.stringify(remote)}}})};
    }};
  vm.runInNewContext(fs.readFileSync(require.resolve('../sync.js'),'utf8'),context);
  return {storage,api:window.hubSync};
}
(async()=>{
  const a=device(model.read()), b=device({'q/ans_part2/q2/other':[101,2,0,100], 's/test-4/1':[1,2]});
  const key = 'mbbs_anking_daily_v1';
  a.storage[key] = JSON.stringify({plan:[10,20,50,5,0,1],session:[1,'test-4',[[0,1,0]],0,0,[],0],'d/20000/a':[1,2,1,1,1,1,6000,2]});
  b.storage[key] = JSON.stringify({plan:[9,10,50,0,0,0],session:[2,'test-4',[[0,1,0]],0,1,[],1200],'d/20000/b':[2,1,0,1,0,1,3000,1]});
  const decks='mbbs_anking_decks_v1';
  const d={name:'Revision',folder:'Prof/ANS',star:true,smart:true,date:0,limit:20,exam:'Prof',pack:'test-4',
    rules:[['AND',false,'topic','sample']],add:[],remove:[]};
  a.storage[decks]=JSON.stringify({'d/a':[4,d],'d/b':[1,d]});
  b.storage[decks]=JSON.stringify({'d/b':[2],'u/a':[5],'d/c':[3,{...d,name:'Exam'}]});
  assert(!a.api.validDeck({...d,add:[-2]}));
  assert(!a.api.validDeck({...d,rules:[['AND',false,'bogus','x']]}));
  const card = [100,20005,0,4.7,5.2,2,0,3,1,5,99,1,1];
  const fsrs = [7,1,91,365,[2,10],[5],5,1,1,1,1];
  a.storage[key] = JSON.stringify({...JSON.parse(a.storage[key]), fsrs, teaching:[1,'compact'],
    'teach/test-4/ans_part1/m1-Passage-term-0/1':[102,1],
    'f/test-4/0':card,'fit/phone':[3,10,7,85000],'deckstats/a/phone':[10,5,3,2]});
  b.storage[key] = JSON.stringify({...JSON.parse(b.storage[key]),
    teaching:[2,'auto'],'teach/test-4/ans_part1/m1-Passage-term-0/1':[103,2],
    'f/test-4/0':[88], 'f/test-4/1':card,'fit/tablet':[5,11,9,91000]});
  await a.api.run();
  await b.api.run();
  await a.api.run();
  const both=JSON.parse(a.storage[decks]);
  assert.deepEqual(both,JSON.parse(b.storage[decks]));
  assert.deepEqual(both['d/a'],[4,d]);
  assert.deepEqual(both['d/b'],[2]);
  assert.equal(both['d/c'][1].name,'Exam');
  assert.equal(both['u/a'][0],5);
  assert.deepEqual(JSON.parse(b.storage[key])['deckstats/a/phone'],[10,5,3,2]);
  const mine = JSON.parse(a.storage[model.key]);
  assert.deepEqual(mine, JSON.parse(b.storage[model.key]));
  assert.equal(mine['s/test-4/1'][1],0);
  assert.equal(mine['q/ans_part2/q2/other'][1],2);
  assert(!remote.mbbs_anking_bookmarks_v1);
  assert.equal(Object.keys(mine).length,count()+1);
  assert.deepEqual(Object.keys(a.api.mergeMistakes({bad:[1],'q/a/b/c':[1,11,2,3]})),[]);
  assert.deepEqual(Object.keys(a.api.mergeMistakes({'q/a/b/c':[1,10,7,3]})),['q/a/b/c']);
  const reminder={'t/ans_part1/q1':[30,model.edition(q),0,20240,2]};
  const cancelled={'t/ans_part1/q1':[31,model.edition(q),0,0,2]};
  assert.deepEqual(a.api.mergeMistakes(cancelled,reminder)['t/ans_part1/q1'],cancelled['t/ans_part1/q1']);
  assert.deepEqual(Object.keys(a.api.mergeMistakes({'t/a/b':[9,1,0,30,7],'t/b/c':[1,2,3],
    't/../bad':[1,2,3,4,1],'t/a/d':[1,2,3,-1,0]})),[]);
  const daily = JSON.parse(a.storage[key]);
  assert.deepEqual(daily, JSON.parse(b.storage[key]));
  assert.deepEqual(daily.fsrs,fsrs);
  assert.deepEqual(daily.teaching,[2,'auto']);
  const link='teach/test-4/ans_part1/m1-Passage-term-0/1';
  assert.deepEqual(daily[link],[103,2]);
  assert.equal(a.api.mergeDaily(daily,{[link]:[104,0]})[link][1],0);
  assert.deepEqual(Object.keys(a.api.mergeDaily({teaching:[3,'invalid'],[link]:[1,4],'teach/../../bad':[1,2]})),[]);
  assert.deepEqual(daily['f/test-4/0'],card);
  assert.deepEqual(daily['f/test-4/1'],card);
  assert.equal(daily['fit/phone'][1]+daily['fit/tablet'][1],21);
  assert.deepEqual(Object.keys(a.api.mergeDaily({'f/test-4/2':[1,2,3],fsrs:[8,1,900,...fsrs.slice(3)],'fit/a':[1,2,3,4]})),[]);
  assert.deepEqual(daily.plan,[10,20,50,5,0,1]);
  assert.deepEqual(daily.session,[2,'test-4',[[0,1,0]],0,1,[],1200]);
  assert.equal(daily['d/20000/a'][1] + daily['d/20000/b'][1],3);
  assert.deepEqual(Object.keys(a.api.mergeDaily({bad:[1],plan:[2],session:[2,'bad',[],0,0,[],0]})),[]);
  b.storage[key] = JSON.stringify({...daily,session:[3],'f/test-4/0':[101]});
  await b.api.run();
  await a.api.run();
  assert.deepEqual(JSON.parse(a.storage[key]).session,[3]);
  assert.deepEqual(JSON.parse(a.storage[key])['f/test-4/0'],[101]);
  console.log('Mistakes OK: capture, priority, deduplication, retry, dates, controls, new misses and two-device sync.');
})().catch(e=>{ console.error(e);process.exitCode=1; });
