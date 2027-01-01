'use strict';
const assert = require('node:assert/strict');
const review = require('../brain/card-review.js');
global.window = {};
require('../brain/practice-data.js');
const cards = window.MBBS_PRACTICE.flashcards;

const rows = new Map();
const storage = {
  getItem:key => rows.get(key) ?? null,
  setItem:(key,value) => rows.set(key,value),
  removeItem:key => rows.delete(key)
};
const deck = review.store(storage);
const phys='physio_ch01_shaky_', ans='ans_p1_shaky_', other='path_ch01_shaky_';
const viva = cards.physio_ch01.find(c=>c.tag==='viva');
const step = cards.physio_ch01.find(c=>c.tag==='us');
const put = (key,value)=>storage.setItem(key,JSON.stringify(value));
const get = key=>JSON.parse(storage.getItem(key));

assert.equal(review.track(step),'us');
assert.equal(review.track(viva),'mbbs');
assert.equal(review.track({tag:['Bangladesh Prof','USMLE Step 1']}),'both');
assert.equal(review.track({track:'MBBS'}),'mbbs');
assert.equal(review.track({track:'USMLE'}),'us');
assert.equal(review.track({tag:'mech'}),'both');
assert.equal(cards.nsaid.length,227);

// Previous QBank versions could leave an extra copy of a viva mark.
put(phys+'cards',[viva.id,step.id]);
put(phys+'viva',[viva.id]);
assert.deepEqual(deck.flags(phys),new Set([step.id,viva.id]));
deck.rate(phys,viva,true,'concept');
assert.deepEqual(get(phys+'cards'),[step.id]);
assert.deepEqual(get(phys+'viva'),[viva.id]);
assert.equal(deck.reason(phys,viva.id),'concept');
deck.explain(phys,viva.id,'confuse',true);
deck.explain(other,viva.id,'recall');
put(other+'viva',[viva.id]);
assert(!deck.flags(other).has(viva.id));
deck.rate(phys,viva,false);
assert.equal(deck.reason(phys,viva.id),'');
assert.equal(deck.reason(phys,viva.id,true),'confuse');
assert.equal(deck.reason(other,viva.id),'recall');
assert.deepEqual(deck.flags(phys),new Set([step.id]));
assert.throws(()=>deck.explain(other,viva.id,'unknown'));

const item=cards.ans_part1[0];
deck.rate(ans,item,false);
assert.deepEqual(get('ans_p1_known'),[item.id]);
deck.rate(ans,item,true);
assert.deepEqual(get('ans_p1_known'),[]);
const legacy='gi_ch09a_shaky_';
put(legacy+'cards',[0,'fc1',2]);
assert.deepEqual(deck.flags(legacy),new Set(['fc1','fc3']));
deck.rate(legacy,{id:'fc1'},false);
assert.deepEqual(get(legacy+'cards'),[2]);

deck.rate('nsaid_shaky_',cards.nsaid.at(-1),true);
assert.equal(get('nsaid_build_version'),4);
put('nsaid_build_version',2);
put('nsaid_app_completed',['m7']);
assert.throws(()=>deck.rate('nsaid_shaky_',cards.nsaid[0],true),/OLD_EDITION/);
assert.deepEqual(get('nsaid_app_completed'),['m7']);
put('nsaid_build_version',4);
deck.rate('nsaid_shaky_',cards.nsaid.at(-1),false);
assert.deepEqual(get('nsaid_shaky_cards'),[]);
put('diabetes_ch08_build',1);
assert.throws(()=>deck.rate('diabetes_ch08_shaky_',cards.diabetes_ch08[0],true),/OLD_EDITION/);
assert.equal(get('diabetes_ch08_build'),1);

// If normalising a flag fails halfway, keep both original lists intact.
put(phys+'cards',[step.id,viva.id]);
const before=new Map(rows);
const blocked=review.store({...storage,setItem(key,value){
  if(key===phys+'cards') throw Error('quota');
  storage.setItem(key,value);
}});
assert.throws(()=>blocked.rate(phys,viva,true),/quota/);
assert.deepEqual(rows,before);
storage.setItem(phys+'cards','{invalid');
assert.throws(()=>deck.rate(phys,step,true));
assert.equal(storage.getItem(phys+'cards'),'{invalid');
console.log('Card review passed. Exam tags, legacy flags, optional reasons, edition markers and failed writes.');
