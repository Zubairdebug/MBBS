/* Run with node scripts/check_analytics.js. No local account or study data. */
'use strict';
const assert=require('node:assert/strict');
const model=require('../brain/analytics-model');
const decks=require('../brain/decks');
const fs=require('../brain/fsrs');
const daily=require('../brain/daily');
(async()=>{
  const today=21000, stamp='demo-4',now=today*86400000;
  const pack={stamp,catalog:['A','B','A','C'].map((topic,id)=>({topic,id,tags:['Study::'+topic],text:'example'})),
    bookmarks:new Set(),cards:[{id:0,ready:true,due:today-1,links:[]},{id:3,ready:false,due:today+365,step:3,links:[]}],
    chapters:[{id:'a',label:'A',subject:'One',ids:[0,1,2]},{id:'b',label:'B',subject:'Two',ids:[1,3]}],modules:{}};
  const state={plan:[1,20,100,0,today+5,0],
    ['d/'+today+'/a']:[1,2,1,1,1,1,4000,2],['d/'+today+'/b']:[1,2,0,1,1,1,4000,2],
    ['d/'+(today-1)+'/b']:[1,1,1,1,0,1,5000,1],['d/'+(today-10)+'/b']:[1,1,0,1,0,1,900,1],
    ['f/'+stamp+'/0']:[now-86400000,today,0,31,8,2,0,14,8,31,0,8,1],
    ['f/'+stamp+'/1']:[now,today+7,0,9,4,2,0,4,0,7,0,0,1]};
  const engine=await fs.scheduler(state),normal=fs.overlay({},fs.rows(state,stamp));
  const metrics=decks.states(pack,normal,state,fs,engine,today,now);
  const cards=model.currentCards(pack,metrics,normal,fs,state,today);
  const events=[{id:0,day:today,hour:20,rating:1,ms:1200,test:true},
    {id:1,day:today,hour:1,rating:4,ms:2300,test:true},
    {id:1,day:today-1,hour:2,rating:3,ms:0,fresh:true},
    {id:1,day:today-1,hour:2,rating:3,ms:0,retry:true},
    {id:2,day:today-10,hour:12,rating:2,ms:500,test:true}];
  const ctx={today,pack,events,state,engine,fs,metrics,cards,index:decks.catalog(pack,null,{}),
    questions:[{day:today,ref:'a/q1',ids:[0,1],correct:false},{day:today,ref:'a/q1',ids:[0,1],correct:true},
      {day:today-9,ref:'a/q2',ids:[1],correct:true}],decks:[],deckIds:()=>new Set([1]),target:.9,activity:daily.activity(state,today)};
  const filter={start:today-6,end:today};
  const s=model.snapshot(ctx,filter);
  assert.deepEqual(s.streak,{run:2,best:2});
  assert.equal(s.stats.ratings,5);
  assert.equal(s.active,2);
  assert.equal(s.stats.rate,2/3);
  assert.equal(s.stats.speed,2600);
  assert.equal(s.previous.rate,0);
  assert.equal(s.due[0].length,1);
  assert.deepEqual(s.due[7],[1]);
  assert.deepEqual(s.due[365],[3]);
  assert.equal(s.rated.length,2);
  assert.equal(s.seen.length,3);
  assert.equal(s.finish,today+7);
  assert.equal(model.readiness(ctx,s).onTrack,false);
  assert.equal(s.questions.length,1);
  assert.equal(s.questions[0].tries,2);
  assert.equal(s.questions[0].correct,1);
  assert.equal(s.questions[0].card.tests,2);
  assert.equal(s.questions[0].card.hits,1);
  assert.equal(model.mastery(ctx,s,'subject').find(g=>g.name==='One').rate,.5);
  assert.equal(model.mastery(ctx,s,'topic').find(g=>g.name==='A').rate,0);
  assert.deepEqual(model.memory(ctx,s).Maturity.map(g=>g.ids.length),[1,1,1,1]);
  assert.equal(model.timeline(s,5).reduce((a,b)=>a+b.ratings,0),5);
  const curve=model.curve(ctx,s);
  assert(curve.at(-1).mean<curve[0].mean);
  const x=model.snapshot(ctx,{...filter,deck:'sample',chapter:'b',tag:'Study::B'});
  assert.deepEqual(x.ids,[1]);assert.equal(x.stats.tests,1);assert.equal(x.stats.rate,1);
  assert.equal(x.hours[0].stats.ratings,3);assert.equal(x.stats.speed,2300);
  const empty=model.snapshot(ctx,{...filter,subject:'Two',tag:'Study::A'});
  assert.equal(empty.stats.rate,null);assert.equal(empty.stats.speed,null);
  assert.equal(empty.ids.length,0);
  assert.deepEqual(model.curve(ctx,empty),[]);
  console.log('Analytics OK: dates, recall, timing, scoped filters, duplicate schedules, QBank links, memory, forecasts and missing samples.');
})().catch(e=>{console.error(e);process.exitCode=1;});
