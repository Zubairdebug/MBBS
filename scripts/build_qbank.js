// Run node scripts/build_qbank.js after adding a chapter or changing its questions.
// Use --check to compare the full catalogue to the chapters without writing files.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { literal, closing } = require('../brain/literal.js');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const chapters = literal(read('index.html'), 'CHAPTERS');
assert(chapters?.length, 'Missing chapter registry');

// NSAIDs constructs the bank with Q() calls and a deterministic option shuffle.
// Run only those declarations and calls, preserving the chapter's answer order.
function nsaid(source) {
  const lines = source.match(/^const (?:SBAS|Q|hash|BANK) = .*$/gm);
  const calls = Array.from(source.matchAll(/^Q\(/gm), m =>
    source.slice(m.index, closing(source, m.index + 1)) + ';');
  assert.equal(lines?.length, 4, 'Check NSAID bank declarations');
  lines.splice(2, 0, ...calls);
  const bank = vm.runInNewContext(lines.join('\n') + '\nBANK', {}, { timeout: 1500 });
  return bank.map(x => ({
    id: x.id, m: Number(x.m.slice(1)), q: x.q, e: x.e,
    t: x.t.includes('usmle') ? (x.t.includes('bd') ? 'both' : 'us') : 'bd',
    o: x.o.map(o => [o.t, o.w]), a: x.o.findIndex(o => o.ok)
  }));
}

function questions(source, id) {
  const rows = literal(source, 'SBA');
  if (rows) return rows;
  if (id === 'nsaid') return nsaid(source);
  // The original thyroid exam has one overall rationale and no per-item
  // teaching module. Link to the exam itself instead of guessing a module.
  if (id === 'thyroid_adrenal_ch08') return literal(source, 'exam').map((x, i) => ({
    id: 'q' + (i + 1), m: 5, t: x.track === 'usmle' ? 'us' : x.track,
    q: x.q, o: x.opts.map(text => [text, '']), a: x.ans, e: x.why
  }));
  throw Error('No readable SBA bank for ' + id);
}

// Keep the original Step 1 payload and indices stable. The central practice
// page joins this supplement at runtime, reusing shared questions by ID.
const items = [], prof = [], flashcards = {};
const localOnly = /\[BD Practice\]|Bangladesh Clinical Practice \(Divergent from USMLE\)/i;
function deck(source, id, expected) {
  const cards = literal(source, 'CARDS') || literal(source, 'cards') || literal(source, 'FLASH');
  assert(Array.isArray(cards), 'Missing chapter cards for ' + id);
  // Some chapters append supplementary cards after the initial array.
  for (const match of source.matchAll(/\bCARDS\.push\(/g)) {
    const start = match.index + match[0].length - 1;
    const args = source.slice(start + 1, closing(source, start) - 1);
    const extra = literal('const extra = [' + args + ']', 'extra');
    assert(Array.isArray(extra), 'Cannot read additional cards for ' + id);
    cards.push(...extra);
  }
  assert.equal(cards.length, expected, id + ' card count differs from CHAPTERS');
  const ids = new Set();
  return cards.filter(x => !localOnly.test(JSON.stringify(x))).map(x => {
    const m = Number(String(x.m).replace(/^m/, ''));
    assert(x.id && !ids.has(x.id) && Number.isInteger(m) && m > 0, id + ' invalid card ' + x.id);
    ids.add(x.id);
    return { id:x.id, m, f:x.f || x.q, b:x.b || x.a, tag:x.tag || x.t, src:x.src || x.r || x.s };
  });
}
const seen = new Set();
for (const { id, title, subject = 'Pharmacology', dir = 'pharma/', file, sba, modules, cards } of chapters) {
  const source = read(dir + file);
  const rows = questions(source, id);
  flashcards[id] = deck(source, id, cards);
  assert.equal(rows.length, sba, id + ' SBA count differs from CHAPTERS');
  const before = items.length;
  for (const row of rows) {
    const { t, q, o, a, m } = row;
    if (localOnly.test(JSON.stringify(row))) continue;
    const isProf = t === 'bd' || t === 'prof';
    const key = id + '/' + row.id;
    assert(isProf || t === 'us' || t === 'both', key + ' unknown track');
    assert(row.id && !seen.has(key), key + ' missing or duplicate id');
    seen.add(key);
    assert(q && o.length >= 2 && o.every(([text]) => text), key + ' missing question or option');
    assert(Number.isInteger(a) && o[a] && (o[a][1] || row.e), key + ' invalid key or missing explanation');
    assert(Number.isInteger(m) && m >= 1 && m <= modules, key + ' invalid module');
    (isProf ? prof : items).push({ ...row, chapter: { id, title, subject, href: './' + dir + file + '#m' + m } });
  }
  console.log(id, items.length - before, 'of', rows.length);
}
if (process.argv.includes('--check')) {
  const snapshot = {};
  for (const file of ['brain/qbank.js','brain/practice-data.js'])
    vm.runInNewContext(read(file), { window:snapshot }, { timeout:5000 });
  const bank = snapshot.MBBS_QBANK, practice = snapshot.MBBS_PRACTICE;
  assert.equal(bank.total, items.length, 'QBank question count has changed');
  // Compare in order too. Saved blocks may still use the original indices.
  function compare(actual, expected, label) {
    assert.equal(actual?.length, expected.length, label + ' count has changed');
    expected.forEach((row,i) => {
      assert(JSON.stringify(actual[i]) === JSON.stringify(row),
        label + ' differs from ' + (row.chapter?.id || '') + '/' + row.id + ' at index ' + i);
    });
  }
  compare(bank.items, items, 'Step 1 and shared questions');
  compare(practice.prof, prof, 'Prof questions');
  assert.deepEqual(Object.keys(practice.flashcards).sort(), Object.keys(flashcards).sort());
  for (const [id, cards] of Object.entries(flashcards)) compare(practice.flashcards[id], cards, id + ' cards');
  console.log('All chapter questions and flashcards match the central catalogue.');
} else {
  fs.writeFileSync(path.join(root, 'brain/practice-data.js'),
    '// Generated by scripts/build_qbank.js\nwindow.MBBS_PRACTICE = ' + JSON.stringify({ prof, flashcards }) + ';\n');
  if (!process.argv.includes('--practice-only')) {
    const data = { built:new Date().toISOString(), total:items.length, items };
    fs.writeFileSync(path.join(root, 'brain/qbank.js'),
      '// Generated by scripts/build_qbank.js\nwindow.MBBS_QBANK = ' + JSON.stringify(data) + ';\n');
  }
}
console.log('Prof only:', prof.length, 'Cards:', Object.values(flashcards).flat().length);
console.log('Total:', items.length + prof.length);
