// Regression checks for the non-sequential lesson routes in Pharmacology 12.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {literal} = require('../brain/literal');
const read = name => fs.readFileSync(path.resolve(__dirname, '..', name), 'utf8');
const desk = read('index.html'), subject = read('pharma/index.html');
const chapter = structuredClone(literal(desk, 'CHAPTERS').find(c => c.id === 'nsaid'));
assert.equal(chapter.file, 'Nsaid.html');
const html = read('pharma/' + chapter.file);
const [K, modules, SBA, CARDS, CHK, VIVA, RXC, ANAT] =
  ['K', 'MODS', 'SBA', 'CARDS', 'CHK', 'VIVA', 'RXC', 'ANAT'].map(k => literal(html, k));
assert.deepEqual(chapter.build, [K.build, '4']);
assert.equal(chapter.key, K.mods);
assert.deepEqual([K.sbas, K.cards, K.viva], ['sbas','cards','viva'].map(k => chapter.shaky + k));
for (const key of [K.mis, K.seen, K.forms]) assert(desk.includes(key) && subject.includes(key), key);
assert.deepEqual(chapter.lessonOrder, Array.from(modules, m => Number(m[0].slice(1))));
assert.deepEqual([...html.matchAll(/<article class="mod" id="m(\d+)"/g)].map(m => +m[1]), chapter.lessonOrder);
assert.equal(new Set(chapter.lessonOrder).size, chapter.modules);
const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
assert.deepEqual(chapter.lessonOrder,[1,2,3,4,5,6,8,7]);
for (const [id,title] of modules) {
  assert(ids.has(id));
  if (id==='m7') continue;
  const checks = CHK.filter(q=>q.m===id);
  assert(checks.length>=2 && checks.some(x=>x.p),title);
}
const stages = new Set([...html.matchAll(/STAGES\.(\w+) = \{/g)].map(m=>m[1]));
assert.equal(stages.size,17);
for (const key of stages) assert(ids.has('fig-'+key),key);
for (const [key, point] of Object.entries(ANAT)) {
  if (point.stage) assert(stages.has(point.stage) && point.xy.length===2 && point.label,key);
  for (const field of ['etymology','location','normalFn','clinical']) assert(point[field],key);
}
for(let n=9;n<=18;n++) assert(ids.has('m'+n));
assert.match(html,/data-local-practice id="m17"/);
assert.match(html,/Where sources differ/);
assert.match(html,/data-chapter="nsaid"/);
assert.match(html,/Normal first, in five steps/);
assert.match(html,/30-second beginner primer/);
assert.match(html,/Level 1: the cell[\s\S]*Level 2: the tissue[\s\S]*Level 3: the patient/);
assert.match(html,/<dialog id="dlg-reset"/);
assert.doesNotMatch(html,/\b(?:alert|confirm|prompt)\s*\(/);
assert(ids.has('p-cards'));
assert(ids.has('p-exam') && ids.has('sba') && ids.has('m4-bd-dengue'));
assert.equal(chapter.sba, SBA.length);
assert.equal(chapter.cards, CARDS.length);
assert.doesNotMatch(JSON.stringify([SBA, CARDS, CHK, VIVA, RXC]), /\[BD Practice\]|dengue|DGHS|BDNF|\bNTP\b/i);
const answers = [0,0,0,0,0];
for (const item of SBA) {
  assert(item.o.length === 5 && item.o.every(([o,w]) => o && w), item.id);
  assert(item.o[item.a] && item.e && item.src, item.id);
  answers[item.a]++;
}
assert(Math.max(...answers) - Math.min(...answers) <= 1);
// Check the chart's actual treatment boundary and when plotting must stop.
const chart = html.slice(html.indexOf('const line = t =>'), html.indexOf('STAGES.nomogram ='));
const readExposure = vm.runInNewContext(chart + '\nreadExposure');
for (const [t,l] of [[4,150],[8,75],[24,4.6875]]) {
  assert.equal(readExposure({hx:'acute',t,l}).action,'Start NAC');
  assert.equal(readExposure({hx:'acute',t,l:l-0.1}).action,'Below line');
}
for (const hx of ['unknown','extended','repeat'])
  assert.equal(readExposure({hx,t:8,l:100}).limit,undefined);
for (const t of [2,25])
  assert.equal(readExposure({hx:'acute',t,l:100}).limit,undefined);
for (const item of CARDS) {
  assert(item.f && item.b && item.src, item.id);
  if (item.t === 'viva') assert.equal(item.tag, 'Prof Viva', item.id);
}
for (const item of [...SBA,...CARDS,...CHK,...VIVA]) {
  const n = Number(String(item.m).replace(/^m/,''));
  assert(n!==7 && chapter.lessonOrder.includes(n),item.id);
  assert((item.id + '|confused|m' + n).length <= 80, item.id);
}
// Run the production migration against isolated storage. An interrupted write
// must leave the old marker and marks intact so the next visit can retry.
const start = html.indexOf('function migrateLesson()');
const end = html.indexOf('const writable=', start);
assert(start >= 0 && end > start);
const data = new Map([[K.build,'2'],[K.mods,'["m1","m7"]'],[K.active,'m6'],
  [K.sbas, '["q1","retired"]'], [K.viva,'["nv1","nv3"]'],
  [K.mis,'["q1|confused|m1"]'], ['diabetes_ch08_build','2']]);
let fail = true;
const store = {get: k => data.get(k), arr: k => JSON.parse(data.get(k) || '[]')};
const localStorage = {
  getItem: store.get,
  setItem(k, v) {
    if (fail && k === K.build) throw Error('test quota');
    data.set(k, v);
  },
  removeItem: k => data.delete(k)
};
const migrate = vm.runInNewContext(html.slice(start,end) + '\nmigrateLesson',
  {K, EDITION:chapter.build[1], get:store.get,arr:store.arr,localStorage,SBA,CARDS,VIVA,CHK});
assert.equal(migrate(), false);
assert.equal(data.get(K.build), '2');
assert.deepEqual(store.arr(K.mods), ['m1','m7']);
fail = false;
assert.equal(migrate(), true);
assert.equal(data.get(K.build), '4');
assert.deepEqual(store.arr(K.mods), ['m1','m7']);
assert.equal(data.get(K.active), 'm6');
assert.deepEqual(store.arr(K.sbas), ['q1']);
assert.deepEqual(store.arr(K.viva), ['nv1']);
assert.deepEqual(store.arr(K.mis), ['q1|confused|m1']);
assert(migrate());
assert.deepEqual(store.arr(K.mods), ['m1','m7']);
data.set(K.build,'3');
data.set(K.mods,'[2,10,11,6,15]');
data.set(K.active,'m12');
assert(migrate());
assert.deepEqual(store.arr(K.mods), ['m1','m2','m6','m7']);
assert.equal(data.get(K.active),'m4');
assert(data.has('nsaid_previous_3'));
data.set(K.build,'5');
assert.equal(migrate(),false);
assert.equal(data.get(K.build),'5');
assert.equal(data.get('diabetes_ch08_build'), '2');
console.log('Chapter 12 routes, model references, practice separation and edition migration passed.', answers);
