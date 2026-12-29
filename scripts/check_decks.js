// Offline checks with an artificial pack, no personal cards or account.
'use strict';
const assert=require('node:assert/strict');
const {catalog,states,matches,plan,different,path}=require('../brain/decks');
const fs=require('../brain/fsrs');
const stamp='demo-5',day=21000,now=day*86400000;
const miss=[now-100,1,2,75];
const pack={
  stamp,bookmarks:new Set([1]),
  chapters:[{id:'a',label:'A',subject:'Pharmacology',ids:[0,1,2]},
    {id:'b',label:'B',subject:'Pathology',ids:[2,3]}],
  modules:{a:{1:[0,1]}},
  catalog:['A','B','shared','D','other'].map((text,id)=>({id,text,topic:id<2?'Drug effects':'Disease',
    subject:id===4?'pharma':null,tags:['Main::Group'+(id%2)+'::Child']})),
  cards:[{id:0,last:miss[0],ready:true,links:[{attempts:[miss],source:{
    ref:'a/q1',q:{chapter:{title:'A'},q:'Q',id:'q1'}
  }}]}]
};
const index=catalog(pack,null,{'q/a/q1/block':miss});
const normal={0:{ivl:1,due:day,lapses:1},1:{ivl:7,due:day+2}};
const def={name:'Sample',folder:'A/B',date:0,limit:2,exam:'Prof',smart:true,rules:[],pack:stamp,add:[],remove:[],star:false};
(async()=>{
  const engine=await fs.scheduler({});
  const state={'f/demo-5/1':[now-8*86400000,day+2,0,1,8,2,0,4,0,10,0,0,1]};
  const info=states(pack,normal,state,fs,engine,day,now);
  const match=(...rules)=>matches({...def,rules},index,info,stamp);
  const yes=(k,v)=>['AND',false,k,v];
  assert.deepEqual(match(yes('subject','Pharmacology')),[0,1,2,4]);
  assert.deepEqual(match(yes('subject','Pathology')),[2,3]);
  assert.deepEqual(match(yes('chapter','a'),yes('chapter','b')),[2]);
  assert.deepEqual(match(yes('module','a/1')),[0,1]);
  assert.deepEqual(match(yes('topic','Drug effects'),['AND',true,'status','bookmarked'],['OR',false,'chapter','b']),[0,2,3]);
  assert.deepEqual(match(yes('tag','Main::Group1')),[1,3]);
  assert.deepEqual(match(yes('tag','Main::Group')),[]);
  for(const rule of [yes('block','block'),yes('question','a/q1'),yes('status','mistake'),yes('status','due')])
    assert.deepEqual(match(rule),[0]);
  assert.deepEqual(match(yes('status','weak')),[0,1]);
  assert.deepEqual(match(yes('status','new')),[2,3,4]);
  assert.deepEqual(match(yes('status','low')),[1]);
  assert.deepEqual(matches({...def,add:[4],remove:[1],rules:[yes('chapter','a')]},index,info,stamp),[0,2,4]);
  const fixed={...def,smart:false,add:[1,2,4]};
  assert.deepEqual(matches(fixed,index,info,stamp),[1,2,4]);
  assert(different(fixed,'other'));
  assert.deepEqual(matches(fixed,index,info,'other'),[]);
  assert(!different(def,'other'));
  assert.equal(path(' A // B / '),'A/B');
  const queue=plan([1,3,0,2],info,()=>true,2);
  assert.deepEqual(queue.ids,[0,3]);
  assert.equal(queue.seen,2);
  assert.equal(queue.difficulty,8);
  assert(queue.regular.has(0) && queue.mistakes.has(0));
  const held=states(pack,normal,{...state,session:[1,stamp,[[0,3,miss[0]]],0,1,[],100]},fs,engine,day,now);
  assert.deepEqual(plan([0,2],held,()=>true,3).ids,[2]);
  console.log('Decks OK: rules, groups, tags, modules, weakness, QBank blocks, fixed membership, manual changes, shared ratings and paused cards.');
})().catch(e=>{console.error(e);process.exitCode=1;});
