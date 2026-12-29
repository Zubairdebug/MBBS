// Run node scripts/check_anking.js after node brain/build.js. No private pack required.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const matcher = require('../brain/ankimatch.js');
const dir = path.resolve(__dirname, '../brain');
const graph = JSON.parse(fs.readFileSync(path.join(dir, 'graph.js'), 'utf8')
  .split('window.BRAIN=')[1].trim().replace(/;$/, ''));
const { chapters, modules } = graph;
const issues = [];
for (const [i, chapter] of chapters.entries()) {
  const file = fs.readFileSync(path.resolve(dir, '..', chapter.path), 'utf8');
  const loader = file.match(/<script\b[^>]*src="\.\.\/brain\/anki\.js"[^>]*>/g) || [];
  if (loader.length !== 1 || !loader[0].includes('data-chapter="' + chapter.id + '"'))
    issues.push(chapter.path + ' needs one matching AnKing loader');
  const rules = matcher.topics[chapter.id] || {};
  for (const m of modules.filter(m => m.c === i)) {
    // A dedicated local-practice module is excluded even if the map
    // indexes its heading for navigation.
    const excluded = m.skip || /^\[BD Practice\]/i.test(m.title);
    if (!!rules[m.m] === !!excluded)
      issues.push(chapter.id + ' module ' + m.m + ': ' + (excluded ? 'exclude revision / local practice' : 'add topic anchors'));
  }
  for (const n of Object.keys(rules))
    if (!modules.some(m => m.c === i && m.m === +n)) issues.push(chapter.id + ' has stale module ' + n);
}
assert.deepEqual(issues, []);
const { add, index } = matcher();
['{{c1::<b>Atropine</b>}} and scopolamine', 'Epinephrine', 'Albuterol',
 'Kidney stones and urease', 'β₂ agonists', 'No matching term'].forEach((Text, id) => add({ id, fields: { Text } }));
assert.deepEqual(index.chapters.ans_part1, [0]);
assert.deepEqual(index.modules.ans_part2[4], [1]);
assert.deepEqual(index.modules.resp_pharma[3], [2, 4]);
assert.deepEqual(index.chapters.gi_pharma, [0]);
assert.deepEqual(index.chapters.unsorted, [3, 5]);
// The pack's older name index may lack new drugs and aliases. Test the
// question matcher against just the live vocabulary and synthetic clozes.
const sample = matcher({}, graph.names);
['{{c1::Atropine}} and scopolamine', 'Atropine and {{c1::scopolamine}}',
  '{{c1::Diazepam}}', '{{c1::Lorazepam}}', '{{c1::Albuterol}}',
  '{{c1::Dornase alfa}}', '{{c1::SAME}}'].forEach((Text, id) =>
  sample.add({ id, cloze: 1, fields: { Text } }));
const rank = matcher.questions(structuredClone(sample.index), graph.names);
const fixture = { q: 'Which is the same?', e: '', a: 0, m: 11, chapter: { id: 'ans_part1' },
  o: ['Atropine', 'Diazepam', 'Salbutamol', 'Dornase alfa', 'None'].map(t => [t, '']) };
const [overall, correct, distractor, alias, later, empty] = rank(fixture, null);
assert.deepEqual(overall.map(r => r.id), [0, 1]);
assert.deepEqual(correct.map(r => r.id), [0, 1]);
assert.match(correct[0].why, /Option A.*atropine.*card answer.*Same module/);
assert.deepEqual(distractor.map(r => r.id), [2]);
assert.deepEqual(alias.map(r => r.id), [4]);
assert.deepEqual(later.map(r => r.id), [5]);
assert.deepEqual(empty, []);
assert.deepEqual(rank({ ...fixture, q: 'Atropine', e: 'Atropine' }, 1)[0].map(r => r.id), [0, 1]);
console.log('AnKing OK:', chapters.length, 'chapters,', modules.length, 'modules,',
  Object.values(matcher.topics).reduce((count, rules) => count + Object.keys(rules).length, 0), 'topic lists.');
