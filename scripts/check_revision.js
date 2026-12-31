// Personal revision uses submitted attempts plus independent local flags.
'use strict';
const assert = require('node:assert/strict');
global.window = {};
require('../brain/graph.js');
require('../brain/qbank.js');
require('../brain/practice-data.js');
const {BRAIN:graph, MBBS_QBANK:bank, MBBS_PRACTICE:data} = window;
const {histories,collect,group} = require('../brain/revision.js');
const {ref,eligible} = require('../brain/qbmap-model.js');
const {edition} = require('../brain/mistakes.js');
const cards = require('../brain/card-review.js');
const items = bank.items.concat(data.prof);
const flashcards = data.flashcards;
const state = new Map();
const storage = {getItem:k => state.get(k) ?? null};
const save = (k,v) => state.set(k, JSON.stringify(v));
const warn = msg => assert.fail(msg);
const all = {track:'all',personal:true,corrected:true};
const sheet = (rows,options={}) => group(graph,rows,{...all,...options}).flatMap(t => t.rows);
const targets = ['both','us','bd'].map(t => items.find(q => q.t === t || (t === 'bd' && q.t === 'prof')));
const [q,us,prof] = targets;
const wrong = x => (x.a+1)%x.o.length;
const c = graph.chapters.find(c => c.id === q.chapter.id);
const block = (question, time, answer, done=true) => ({
  run:'r'+time,completed:time,done,entries:[{q:question,answer}]
});
const blocks = [block(q,1,wrong(q)),block(q,2,q.a),block(q,4,q.a,false),
  block({...q,q:'Revised stem'},5,q.a),block(q,6,null),block(us,7,wrong(us)),block(us,8,us.a)];
const known = new Set([...blocks.map(b => b.run),'removed','private']);
const ledger = {};
const event = (run,t,x,choice,version=edition(x)) => {
  ledger['q/'+ref(x)+'/'+run] = [t,choice,x.a,version];
};
event('r1',1,q,wrong(q));
event('synced',3,q,wrong(q));
event('stale',4,q,q.a,edition(q)+1);
event('removed',5,q,q.a);
event('private',6,q,q.a);
event('r4',4,q,q.a);
event('a',5,prof,wrong(prof));
event('b',6,prof,wrong(prof));
event('c',7,prof,prof.a);
const events = histories(items,blocks,known,ledger);
assert.deepEqual(events.get(ref(q)).map(x => x.time),[1,2,3]);
const scan = (notes=[]) => collect({graph,items,flashcards,events,storage,notes,warn});
let rows = scan();
assert.equal(rows.length,2,'Single corrected miss must leave the sheet');
assert.equal(sheet(rows)[0].q,q);
assert.equal(sheet(rows)[0].count,2);
assert(sheet(rows)[0].forgot && sheet(rows)[0].open);
assert.deepEqual(sheet(rows,{corrected:false}).map(r => r.q),[q]);
assert.deepEqual(sheet(rows,{track:'us'}).map(r => r.q),[q]);
assert.equal(sheet(rows,{track:'mbbs'}).length,2);
save(c.shaky+'sbas',[q.id,q.id]);
const card = flashcards[c.id][0];
save(c.shaky+'cards',[card.id]);
save(cards.reasonsKey,{[cards.reasonId(c.shaky,card.id)]:'concept'});
const note = {chapter:c.id,id:'my-note',shaky:true,m:q.m,f:'Test',b:'Local note',track:'USMLE'};
rows = scan([note,{...note,track:'BD Practice'},{...note,b:'[BD Practice] local'},{...note,shaky:false}]);
assert.equal(rows.length,4);
assert.equal(rows.find(r => r.card === card).reason,cards.reasons.concept);
assert.equal(rows.filter(r => r.q === q && r.marked).length,1);
assert.equal(sheet(rows,{personal:false}).length,3);
assert(!sheet(rows,{track:'mbbs'}).some(r => r.personal));
assert.equal(sheet(rows,{track:'us'}).filter(r => r.personal).length,1);
assert(!sheet(rows,{chapter:'unknown'}).length);
assert.equal(scan().length,3);
events.get(ref(q)).push({time:8,choice:q.a});
assert(scan().some(r => r.q === q && r.marked && !r.open),'Manual marks survive corrections');
state.clear();
for (const ch of graph.chapters) {
  if (ch.build) state.set(...ch.build);
  save(ch.shaky+'sbas',items.filter(x => x.chapter.id === ch.id).map(x => x.id));
  save(ch.shaky+'cards',flashcards[ch.id].map(x => x.id));
}
const before = [...state];
rows = scan();
const expected = items.length+Object.values(flashcards).flat().length;
assert.equal(rows.length,expected);
assert.equal(sheet(rows).length,expected);
for (const track of ['mbbs','us','all']) {
  const filtered = sheet(rows,{track});
  assert.equal(filtered.filter(r => r.q).length,items.filter(x => eligible(x,track)).length);
  assert(filtered.every(r => r.q || track === 'all' || ['both',track].includes(r.track)));
}
assert.deepEqual([...state],before);
console.log('Revision passed · '+graph.chapters.length+' chapters, '+expected+' prompts, attempt identity, repeat misses, lapses, flags, privacy and exam filters.');
