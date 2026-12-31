// Run after node brain/build.js --search-only. No network or user storage.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createIndex}=require('../brain/dictionary.js');
const {equivalents}=require('../brain/search.js');
global.window={};
require('../brain/search-data.js');
const data=window.MBBS_SEARCH_DATA;
const {chapters,rows,dictionary:d}=data;
const lookup=id=>createIndex(data,id,equivalents);
const ans=lookup('ans_part1');
for(const [i,c] of chapters.entries()){
  assert(d.gloss.some(r=>r[0]===i),c.id+' has no glossary');
  assert(d.sources[i] && d.skip[i] && d.excluded[i],c.id);
}
for(const row of [...d.gloss,...d.forms,...d.clues,...d.pairs]){
  assert(chapters[row[0]] && row[1] && row[2]);
  assert(!row.some(x=>/\[BD Practice\]|Divergent from USMLE|\[object Object\]/i.test(x)));
}
const ach=ans('ACh');
assert.equal(chapters[ach.entries[0][0]].id,'ans_part1');
assert.match(ach.expansions[0][2],/acetylcholine/i);
assert(ach.entries[0][3]);
assert(ach.context.some(p=>chapters[p.ci].subject==='Pathology'));
assert.deepEqual(new Set(ach.context.map(p=>chapters[p.ci].subject)),
  new Set(['Pharmacology','Pathology','Physiology']));
assert.match(ach.plain.text,/nerves/i);
assert(ach.detail && ach.clinical.some(p=>/myasthenia gravis/i.test(p.quote)));
assert(ach.figures.some(p=>chapters[p.ci].id==='physio_ch01' && p.m===5 && p.diagram==='junction'));
assert.equal(ans('PE').clinical.length,0);
assert.equal(ans('PE').figures.length,0);
assert(ans('insulin').clinical.some(p=>/type 1 diabetes/i.test(p.quote)));
assert.equal(ans('oedema').plain.text,ans('edema').plain.text);
assert.equal(ans('haemoglobin').plain.text,ans('hemoglobin').plain.text);
assert.equal(ans('MI').plain.text,ans('myocardial infarction').plain.text);
assert.equal(ans('zzzzneverfound').plain,undefined);
assert.equal(lookup('physio_ch01')('ACh').context[0].ci,chapters.findIndex(c=>c.id==='physio_ch01'));
for(const [index,name] of Object.entries(d.diagrams)){
  const [ci,m,kind,anchor,,,track]=rows[index];
  assert(/^[\w-]+$/.test(name) && m && track==='Both' && ['Textbook','Tables'].includes(kind));
  assert(!d.skip[ci].includes(m) && !d.excluded[ci].includes(anchor));
}
assert(ach.context.some(p=>p.sources.some(s=>/p{1,2}\.?\s*\d+/.test(s))));
assert.equal(ans('PE').choose,true);
assert.match(lookup('cns_part3')('PE').expansions[0][2],/phenytoin/i);
assert.match(lookup('gi_pharma')('SBP').expansions[0][2],/peritonitis/i);
assert(!lookup('gi_pharma')('SBP').entries.some(r=>/arterial pressure/i.test(r[2])));
assert.equal(ans('Fever').expansions.length,0);
assert.equal(ans('FEV1').expansions[0][2],ans('FEV₁').expansions[0][2]);
assert(ans('Lisinopril').hints.some(r=>r[1]==='-pril'));
assert(ans('appendicitis').hints.some(r=>r[1]==='-itis'));
assert(ans('Furosemide').compare.includes('Hydrochlorothiazide'));
assert(ans('Oedema').related.length>0);
assert.equal(ans('Edema').entries[0][2],ans('Oedema').entries[0][2]);
assert(ans('hypertension').context.length>0);
assert.equal(ans('zzzzneverfound').context.length,0);
for(const q of ['ACh','hypertension','COX','heart failure','PE','Anaphylaxis','MI','NSAID']){
  const {context,clinical,figures,detail}=ans(q);
  for(const p of [...context,...clinical,...figures,detail].filter(Boolean)){
    const [i,m,kind,anchor,quote,,track]=rows[p.index];
    assert.equal(quote,p.quote);
    assert.equal(i,p.ci);
    assert.equal(track,'Both');
    assert(['Textbook','Tables'].includes(kind));
    assert(!d.skip[i].includes(m) && !d.excluded[i].includes(anchor));
    assert.deepEqual(p.sources,d.sources[i][anchor]||[]);
    assert.equal(p.diagram,d.diagrams[p.index]);
  }
}
const cache=fs.readFileSync(require.resolve('../sw.js'),'utf8');
for(const path of ['brain/dictionary.js','brain/dictionary.css','brain/search-data.js'])assert(cache.includes(path));
console.log('Dictionary OK.',chapters.length,'chapters,',d.gloss.length,'glossary entries,',d.forms.length,'abbreviations,',d.clues.length,'name clues and',d.pairs.length,'comparisons.');
