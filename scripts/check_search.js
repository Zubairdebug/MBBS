// Build with node brain/build.js, then run node scripts/check_search.js.
'use strict';
const assert=require('node:assert/strict');
const {fold,plain,distance,vocabulary}=require('../brain/search.js');
global.window={};
require('../brain/search-data.js');
require('../brain/graph.js');
const {chapters,terms,rows}=window.MBBS_SEARCH_DATA;
const lex=vocabulary(terms);
assert.deepEqual(chapters.map(c=>c.id),window.BRAIN.chapters.map(c=>c.id));
assert.equal(rows.filter(r=>r[2]==='Modules').length,window.BRAIN.modules.length);
const seen=new Set();
for (const [i,m,kind,anchor,title,body,track] of rows){
  const c=chapters[i];
  assert(c && title && (!m || c.topics[m]));
  if (/\[BD Practice\]|divergent from USMLE/i.test([c.topics[m],title,body].join(' '))) assert.equal(track,'BD Practice');
  if(['Written','Viva','OSPE'].includes(kind)){
    assert(body && !body.includes('[object Object]'));
    assert(['BD Practice','MBBS'].includes(track));
  }
  if(kind==='Textbook'||kind==='Modules')lex.add(title);
  seen.add(i+'/'+kind);
}
for(const [i,c] of chapters.entries()){
  for(const kind of ['Textbook','Viva'])assert(seen.has(i+'/'+kind),c.id+' missing '+kind);
}
assert(!rows.some(([i,m,,,text])=>chapters[i].id==='ans_part1' && m===14 && text==='Atropine reduces secretions.'));
for(const [a,b] of [['MI','myocardial infarction'],['ACh','acetylcholine'],['oedema','edema'],['paracetamol','acetaminophen']]){
  assert(lex.query(a).score(' '+b+' ')>=0);
  assert(lex.query(b).score(' '+fold(a)+' ')>=0);
}
assert.equal(lex.query('MI').score(' mitochondrial membrane '),-1);
assert.equal(fold('β₂–agonist'),fold('beta 2 agonist'));
assert.equal(distance('atropien','atropine'),1);
assert.equal(lex.suggest('atroppine'),'atropine');
assert.equal(lex.suggest('hypertensoin'),'hypertension');
assert.equal(plain('One <img src=x> <strong>two</strong>'),'One two');
console.log('Search OK:',chapters.length,'chapters,',rows.length,'indexed rows,',terms.length,'map terms.');
