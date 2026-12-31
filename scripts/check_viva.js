// Check the chapter data contracts without running the chapter applications.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {literal, closing} = require('../brain/literal.js');
const {round, foundation} = require('../brain/viva.js');
const registry = literal(fs.readFileSync('index.html','utf8'),'CHAPTERS');
let chapters = 0, rounds = 0, questions = 0, completions = 0;

function vivaDeck(html) {
  const deck = literal(html,'VIVA');
  if (deck) return deck;
  // Renal uses the keyed-first VQ helper. Antimicrobials spreads VIVA2.
  const at = html.search(/const VIVA\s*=\s*\[/);
  if (at < 0) return null;
  const start = html.indexOf('[',at);
  return vm.runInNewContext('(' + html.slice(start,closing(html,start)) + ')',{
    VQ:(q,w,...o) => ({q,o,a:0,w}), VIVA2:literal(html,'VIVA2')
  });
}

for (const c of registry) {
  const html = fs.readFileSync((c.dir || 'pharma/') + c.file,'utf8');
  const deck = vivaDeck(html);
  if (!deck && c.id === 'physio_ch01') continue; // Standalone cards.
  assert(deck?.length,c.id);
  assert(html.includes('brain/anki.js'),c.id);
  const cards = deck[0].steps ? literal(html,'CARDS') : [];
  chapters++;
  for (const list of [deck,literal(html,'ORAL') || []]) {
    assert.equal(new Set(list.map(v=>v.id)).size,list.length,c.id);
    for (const v of list) {
      const before = JSON.stringify(v);
      const run = round(v,cards);
      const ref = c.id + '/' + v.id;
      assert(run.steps.length > 1,ref);
      assert.deepEqual(run.revision(),[]);
      for (const [i,step] of run.steps.entries()) {
        assert(step.q && step.answer,ref);
        assert(html.includes('id="m'+step.m+'"'),ref);
        if (step.alternatives) {
          const source = v.s[i];
          assert.equal(step.choice,source.o[source.a ?? 0][0],ref);
          assert(step.alternatives.length && step.alternatives.every(o=>o[0] && o[1] && o!==source.o[source.a ?? 0]),ref);
        }
        const text = step.answer.replace(/<[^>]+>/g,' ').trim();
        const gap = foundation(text,step.choice);
        if (gap) {
          assert(text.includes(gap.target) && gap.prompt.includes('____'),ref);
          completions++;
        }
        questions++;
      }
      run.miss(0,1);
      run.miss(1);
      run.miss(1);
      run.miss(1,1); // Revisiting the display cannot downgrade a repeated miss.
      assert.deepEqual(run.revision(),[1,0]);
      assert.equal(run.misses.get(1),2);
      assert.deepEqual(round(v,cards).revision(),[]);
      assert.equal(JSON.stringify(v),before,ref);
      rounds++;
    }
  }
}
assert.equal(foundation('Yes.'),null);
assert.equal(foundation('The important part is contraction.','Contraction').target,'contraction');
console.log('Viva checks passed', {chapters,rounds,questions,completions});
