// Offline checks for daily planning, local-day boundaries and saved sessions.
'use strict';
const assert = require('node:assert/strict');
const { build, activity } = require('../brain/daily');
const today = 21000;
const {counts} = require('../brain/anking-tab');
assert.deepEqual(counts([0,1,2,3,4],{
  1:{due:today,learning:true}, 2:{due:today,ivl:5},
  3:{due:today+2,ivl:4}, 4:{due:today,ivl:3,at:101}
},today,100),{fresh:1,learning:1,due:1});
for (const file of ['index.html','qbank.html']) {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname,'..',file),'utf8');
  const panels=html.indexOf('brain/review-panels.js');
  assert(panels>=0 && panels<html.indexOf('brain/anki.js'),file+' needs shared panels before card setup');
  assert(!html.includes('id="daily-review"'),file+' should use the shared review dialog');
  if (file==='index.html') {
    const header=html.slice(html.indexOf('<header'),html.indexOf('</header>'));
    assert(!header.includes('id="cue"'),'Keep the saved reading shortcut out of the top bar');
    const footer=html.match(/<footer id="desk-footer">([\s\S]*?)<\/footer>/)?.[1];
    assert.match(footer,/<a id="cue"/,'Keep Resume reading available to Find via the footer');
    const routes=header.match(/<div class="desk-routes">([\s\S]*?)<\/div>/)?.[1];
    const shortcuts=[...routes.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map(([,attrs,body])=>{
      const label=body.replace(/<svg\b[\s\S]*?<\/svg>/g,'').trim();
      assert(label,'Each shortcut needs a visible label beside the icon');
      const name=attrs.match(/aria-label="([^"]+)"/)?.[1];
      assert(name?.toLowerCase().includes(label.toLowerCase()),'Keep the visible label in the link name');
      return [label,attrs.match(/href="([^"]+)"/)?.[1]];
    });
    assert.deepEqual(shortcuts,[
      ['AnKing','./qbank.html#anking'],['QBank','./qbank.html'],['Map','./brain/index.html#map']
    ],'Keep three separate shortcuts in the home header');
    assert.equal(header.match(/qbank\.html#anking/g)?.length,1,'Keep AnKing out of the desk tabs');
    assert(!html.includes('id="deck-shelf"'),'The home page should have only the AnKing shortcut');
  } else {
    for(const control of ['id="deck-shelf"','id="daily-open"','data-deck-open','id="dk-shortcuts"'])
      assert(html.includes(control),'Missing AnKing control '+control);
  }
}
const pack = {
  stamp:'sample-50', total:50,
  chapters:[
    { id:'a', subject:'Pharmacology', label:'ANS', ids:[0,1,2,3,4,5,6,7,8,9], active:true },
    { id:'b', subject:'Pathology', label:'Cell injury', ids:[1,5,10,11,12,13,14,15,16], active:false }
  ],
  cards:[
    {id:0,last:200,chapter:'a',due:today, count:2},
    {id:1,last:300,chapter:'a',due:0,count:4},
    {id:2,last:400,chapter:'a',due:0,count:2},
    {id:3,last:500,chapter:'a',due:today+1},
    {id:4,last:600,chapter:'a',due:0,control:2},
    {id:8,last:700,chapter:'a',due:0,status:'Mastered'}
  ]
};
const srs = {0:{due:today-2,ivl:1},3:{due:today+1,ivl:3},5:{due:today,ivl:3},
  7:{due:today,ivl:1},17:{due:today+7,ivl:7},18:{due:today+8,ivl:7},51:{due:today-2,ivl:3}};
const run = state => build(pack,srs,state,today);
// A growing topic list includes unstarted chapters without falling back to
// unrelated due cards or double counting a card shared by two modules.
{
  const topics={...pack,modules:{a:{1:[0,5,6,9]},b:{2:[5,10,11]}}};
  const selected={topics:[1,1],'topic/b/2':[2,1]};
  const result=state=>build(topics,srs,state,today);
  assert.deepEqual(result(selected).items.map(i=>i[0]),[5,10,11]);
  const more={...selected,'topic/a/1':[3,1]};
  assert.deepEqual(result(more).items.map(i=>i[0]),[0,5,10,6,11,9]);
  assert.equal(result(more).topics.ids.size,6);
  assert.deepEqual(result({...more,'topic/a/1':[4,0]}).items,result(selected).items);
  assert.deepEqual(result({...more,topics:[5,0]}).items,run({}).items);
  assert.equal(result({topics:[1,1],'topic/missing/1':[2,1]}).size,0);
  assert.equal(result({...selected,plan:[2,0,0,0,0,1]}).size,0);
  const session=[20,pack.stamp,[[7,1,0]],0,0,[],0];
  assert.equal(result({...selected,session}).resume,session);
  const list=require('../brain/anking-tab').topicList(topics,{chapters:topics.chapters,modules:[{c:1,m:2,title:'Example'}]});
  assert(list.some(t=>t.title==='Example' && t.key==='topic/b/2'));
}
const q = run({});
assert.deepEqual(q.items,[[0,3,200],[1,2,300],[2,2,400],[7,1,0],[5,1,0],[6,1,0],[9,1,0]]);
assert.deepEqual(q.counts,[1,2,1,1,2]);
assert.equal(q.estimated,3);
assert.deepEqual(q.forecast,[1,0,0,0,0,0,1]);
assert.equal(q.groups.get('Pharmacology').get('ANS'),7);
assert.deepEqual(run({plan:[0,2,2,0,0,1]}).items.map(x=>x[0]),[0,1,6,10]);
assert.equal(run({plan:[0,0,0,0,0,0]}).size,0);
assert.equal(run({plan:[0,20,20,0,today,1]}).size,5);
assert.equal(run({plan:[0,20,20,0,today+5,1]}).size,7);
const state = {plan:[1,2,4,0,0,1], 'd/21000/a':[1,3,1,2,1,2,30000,3], 'd/21000/b':[2,2,1,1,0,1,20000,2],
  'd/20999/a':[1,4,3,4,0,4,40000,4], 'd/20997/a':[1,1,0,0,1,0,10000,1]};
const stats = activity(state,today);
assert.equal(stats.now.ratings,5);
assert.equal(stats.streak,2);
assert.equal(stats.month.hits,5);
assert.equal(stats.month.tests,7);
assert.equal(stats.seconds,10);
assert.equal(activity(state,today+1).streak,2);
assert.equal(activity(state,today+2).streak,0);
assert.deepEqual(run(state).items.map(x=>x[0]),[0,6]);
const large = { ...pack, total:600, cards:[], chapters:[{...pack.chapters[0],ids:Array.from({length:600},(_,i)=>i)}] };
for (const min of [5,10,15,30,60]) {
  const result=build(large,{}, {...state,plan:[2,590,40,min,0,1]},today);
  assert.equal(result.size,min*6);
  assert.equal(result.estimated,min);
}
const session = [15,pack.stamp,q.items,4,1,[0],3100];
const paused = run({...state,session});
assert.deepEqual(paused.resume,session);
assert.equal(paused.size,4);
assert.equal(paused.retries,1);
assert.equal(run({session:[16]}).resume,null);
assert(run({session:[15,'another-pack',q.items,0,0,[],0]}).different);
console.log('Daily planning OK: priority, overlap, time budgets, limits, exam pacing, streaks, retention, forecast and resume.');
