'use strict';
const assert = require('node:assert/strict');
const matcher = require('../brain/ankimatch.js');
const {rank,moduleMatches,correct,combine,stats,queue} = require('../brain/teaching.js');
const {index,add} = matcher();
['{{c1::Atropine}} and acetylcholine', 'Atropine and {{c1::blood}}', '{{c1::acetylcholine}}',
  '{{c1::atropine}} and {{c1::acetylcholine}}'].forEach((Text,id)=>add({id,fields:{Text},cloze:1}));
const find=matcher.passage(index.terms);
const match=text=>rank(text,find,index.terms,new Set([0,1]));
assert.equal(match('Blood, pressure and pain').length,0);
// A module preview uses exact topic terms, even if the prose has no hits.
const vascular = matcher();
['Poiseuille and laminar flow', 'Laminar flow', 'Pressure'].forEach((Text,id)=>
  vascular.add({id,fields:{Text},cloze:1}));
const fallback = moduleMatches(matcher.topics.physio_ch01[13],vascular.index.terms,new Set([0,2]));
assert.deepEqual(fallback.map(row=>row.id),[0]);
assert.deepEqual(fallback[0].hits.map(hit=>hit.term),['laminar flow','poiseuille']);
const p={matches:match('Atropine and acetylcholine')};
const table={matches:match('Atropine')};
correct(p);
correct(table);
assert.equal(p.rows[0].id,3);
assert.equal(combine([p,table]).length,4);
assert.equal(combine([table,p]).find(r=>r.id===0).source,p);
correct(table,new Map([[3,2],[2,1]]));
assert(!table.rows.some(r=>r.id===3));
assert.equal(table.rows[0].id,2);
assert.equal(combine([table,p])[0].manual,true);
correct(table,new Map([[3,0]]));
assert(table.rows.some(r=>r.id===3));
const state={
  cards:{0:{due:20},1:{due:20,at:501},3:{due:21,lapses:3}},
  records:new Map([[0,[0,0,0,0,3,2]]]),fs:{recall:()=>0.7},day:20,now:500,goal:0.9,engine:{}
};
assert.deepEqual(stats(p.rows,state),{due:1,fresh:1,weak:2,reviewed:3,recall:70});
assert.deepEqual(queue(p.rows,state,()=>true),[0,2]);
assert.deepEqual(queue(p.rows,state,id=>id!==0),[2]);
assert.deepEqual(queue(p.rows,state,()=>true,new Set([2])),[0]);
state.now++;
assert.deepEqual(queue(p.rows,state,()=>true),[0,1,2]);
console.log('Teaching links, ranking, corrections, deduplication, recall and eligibility passed.');
