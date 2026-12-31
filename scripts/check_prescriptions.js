'use strict';
const assert = require('node:assert/strict');
const {compare,fields} = require('../brain/prescription');
global.window = {};
require('../brain/graph');
require('../brain/prescription-data');
const {BRAIN, MBBS_PRESCRIPTIONS:exercises} = window;
const chapters = new Set(BRAIN.chapters.map(ch=>ch.id));
assert(exercises.some(e=>e.bd) && exercises.some(e=>!e.bd));
assert(exercises.some(e=>!e.lines.length) && exercises.some(e=>e.lines.length>1));
for (const {chapter,bd,...e} of exercises) {
  assert(chapters.has(chapter) && e.title && e.credit,chapter);
  if (!bd) assert(!/\[BD Practice\]|Bangladesh|\b(?:DGHS|NTP|BDNF|NKEP|NASP)\b/i.test(JSON.stringify(e)),e.title);
  for (const row of e.lines) {
    assert.equal(row.length,fields.length);
    for (const value of row) if (value) assert.equal(compare(value,value),'Same wording');
  }
}
assert.equal(compare('  ','example'),'Missing');
assert.equal(compare('A',''),'Self-check');
for (const [a,b] of [['1','10'],['0.5','5'],['mg','µg'],['mL','ML'],['once','twice']])
  assert.equal(compare(a,b),'Compare wording');
console.log('Prescription examples and comparison checks passed for',exercises.length,'cases.');
