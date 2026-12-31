/* Builds the study map from every chapter in the root hub's CHAPTERS list:

     node brain/build.js          rebuild graph.js, sentences.js and home.js
     node brain/build.js --check  only say whether they are up to date (exit 1 if not)

   Run it after adding or editing any chapter. A chapter needs nothing special to be included.
   Every link is automatic: two names share a sentence or a table row. It claims nothing medical.
   Hand-checked links will live in their own file, so a rebuild never touches them. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const WORDS = require('./names.js');

const ROOT = path.join(__dirname, '..');
const problems = [];

// ── Reading JavaScript values out of a page ────────────────────────
const { literal } = require('./literal.js');

// ── What the hub knows ─────────────────────────────────────────────
const hub = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const BINDINGS = literal(hub, 'BINDINGS') || {};
const CLOTHS = Object.fromEntries([...hub.matchAll(/^\s+'?([\w ]+?)'?: \{ cloth: '(#\w+)',(?: ink: '#\w+',)? foil: '(#\w+)'/gm)].map((m) => [m[1], [m[2], m[3]]]));
const chapters = literal(hub, 'CHAPTERS').map((c, i) => {
  const subject = c.subject || 'Pharmacology';
  return { ...c, i, subject, group: `${subject} ${parseInt(c.code, 10)}`, path: (c.dir || 'pharma/') + c.file };
});
// Volumes are bound exactly as the hub's shelf binds them.
const byCode = (a, b) => a.code.localeCompare(b.code, 'en', { numeric: true });
const volSlug = (subject, code) => `${subject.toLowerCase().slice(0, 6)}_vol${String(parseInt(code, 10)).padStart(2, '0')}`;
const volumes = [...new Set(chapters.map((c) => c.group))].map((group) => {
  const parts = chapters.filter((c) => c.group === group).sort(byCode), [c] = parts, many = parts.length > 1;
  return {
    id: many ? volSlug(c.subject, c.code) : c.id,
    clothKey: many ? `vol ${group}` : c.id,
    title: (many && BINDINGS[group]?.title) || c.title,
    subject: c.subject,
    code: many ? c.code.replace(/\D+$/, '') : c.code,
    parts
  };
}).sort((a, b) => b.subject.localeCompare(a.subject) || byCode(a, b));
volumes.forEach((v, i) => v.parts.forEach((c) => { c.vol = i; }));

// ── Reading a chapter ──────────────────────────────────────────────
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rarr: '→', larr: '←', uarr: '↑', darr: '↓', times: '×', minus: '−', ndash: '–', mdash: '—', middot: '·', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', deg: '°', plusmn: '±', le: '≤', ge: '≥', alpha: 'α', beta: 'β', gamma: 'γ', micro: 'µ', trade: '™', bull: '·' };
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|[a-z]+\d?);/gi, (all, e) => {
  if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
  return NAMED[e] ?? all;
});
const VOID = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'source', 'wbr', 'area', 'col']);
const BLOCK = new Set(['p', 'li', 'tr', 'h2', 'h3', 'h4', 'h5', 'dd', 'dt', 'div', 'summary', 'figcaption', 'article', 'section', 'ul', 'ol', 'table', 'details', 'aside', 'header', 'figure', 'dl', 'tbody', 'blockquote']);
const DROP = new Set(['script', 'style', 'svg', 'button', 'select', 'textarea', 'thead', 'label', 'nav']);
const QUIET = /(^| )(src|micro|ly-n|done-row|mono|m3-eyebrow|chip-[\w-]+)( |$)/;
// Revision, exam, bedside-lab and contents modules repeat the whole chapter, so they would link everything to everything.
// Keep local protocols reachable by module, outside shared recall and cross-chapter examples.
const SKIP = /^bangladesh clinical practice \(divergent from usmle\)|can i close|^recall|exam room|exam (&|and) |exam vault|exam suite|question bank|mastery room|practice room|^write it, order it|^defend it|^search|^outline|^keyboard|cheat sheet|^at the bedside|^the bedside:|prescriber\b|\bward lab\b/i;
const digits = (s) => Number(/\d+/.exec(s)?.[0]);

/** Turns markup into modules and sentences. A table row counts as one sentence. */
function readMarkup(html, only) {
  html = html.replace(/<!--[\s\S]*?-->|<(script|style|svg)\b[\s\S]*?<\/\1>/g, ' ')
    // A bold label set on its own line has no space after it in the markup.
    .replace(/<(b|strong)([^>]*)>([^<]+)<\/\1>(?=[A-Z])/g, '$3. ');
  const tags = /<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+|<)/g;
  const modules = only ? [only] : [], sentences = [], models = new Map();
  // The map historically associates trailing print sheets with the last
  // module. Search needs a real module boundary for passage links.
  let searchDepth = 0;
  let module = only || null, anchor = only ? only.anchor : '', buffer = '', title = null, hidden = null, t;
  const flush = (tag) => {
    const text = decode(buffer).replace(/\s+/g, ' ').replace(/^(?:· *)+|(?: *·)+ *$/g, '').trim();
    buffer = '';
    if (!module || text.length < 8) return;
    const parts = tag === 'tr' ? [text] : text.split(/(?<=[.!?])\s+(?=[A-Z0-9“])/);
    parts.forEach((s) => sentences.push({ text: s, module, anchor, row: tag === 'tr', outside: !only && !searchDepth }));
  };
  while ((t = tags.exec(html))) {
    const [, close, rawTag, attrs, text] = t;
    if (text !== undefined) {
      if (hidden) continue;
      if (title !== null) title += text; else buffer += text;
      continue;
    }
    const tag = rawTag.toLowerCase();
    if (hidden) { // skip everything until the matching close of the hidden element
      if (tag === hidden.tag && !VOID.has(tag)) { hidden.depth += close ? -1 : 1; if (!hidden.depth) hidden = null; }
      continue;
    }
    const cls = /\bclass="([^"]*)"/.exec(attrs)?.[1] || '', id = /\bid="([^"]*)"/.exec(attrs)?.[1] || '';
    if (!close && !only && /^(section|article)$/.test(tag) && /(^| )mod(ule)?( |$)/.test(cls)) {
      flush();
      const n = digits(/data-m="(\d+)"/.exec(attrs)?.[1] || id);
      if (!n) { hidden = { tag, depth: 1 }; module = null; continue; } // a printed sheet, not a module
      // Chapters built before the shared layout open a module by #m3, not by the section's own id.
      anchor = /^module-/.test(id) ? `m${n}` : id;
      searchDepth = 1;
      module = { m: n, title: '', anchor };
      modules.push(module);
      continue;
    }
    // Keep the original provenance at section level, separate from the
    // searchable prose. A section reference is not a glossary citation.
    if (!close && module && searchDepth && /(?:^| )src(?: |$)/.test(cls) && !VOID.has(tag)) {
      const end = html.indexOf('</' + tag + '>', tags.lastIndex);
      if (end > tags.lastIndex && end - tags.lastIndex < 2000) {
        const ref = decode(html.slice(tags.lastIndex, end).replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
        const refs = module.references ||= new Map();
        if (!refs.has(anchor)) refs.set(anchor, new Set());
        if (ref) refs.get(anchor).add(ref);
      }
    }
    // Keep local ward guidance out of shared sentences and self-tests.
    if (!close && (DROP.has(tag) || QUIET.test(cls) || /\bdata-local-practice\b/.test(attrs))) { if (!VOID.has(tag)) hidden = { tag, depth: 1 }; continue; }
    // A module is named by its h1 if it has one (NSAIDs), else by its first h2.
    if (module && (tag === 'h1' || (tag === 'h2' && (title !== null || !module.title)))) {
      if (!close) { flush(); title = ''; } else if (title !== null) { module.title ||= decode(title).replace(/\s+/g, ' ').trim(); title = null; }
      continue;
    }
    if (!close && /^m\d+-/.test(id) && /^h[234]$/.test(tag)) { flush(); anchor = id; }
    // Keep an exact model target for the dictionary. A figure belongs only
    // to the section where it appears, even if another module reuses its ID.
    if (!close && module && (only || searchDepth) && (tag === 'figure' || /\bcell-wrap\b/.test(cls))) {
      const model = /\bdata-(?:stage|cell)="([\w-]+)"/.exec(attrs)?.[1];
      if (model && !/\b(?:data-bd|BD Practice|Bangladesh)\b/i.test(attrs)) {
        const key = module.m + '/' + anchor;
        if (!models.has(key)) models.set(key, []);
        models.get(key).push({ model, at: sentences.length });
        // Index the actual target even if no nearby sentence mentions it.
        const caption = /^\s*<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i.exec(html.slice(tags.lastIndex,tags.lastIndex+1200));
        (module.figures ||= []).push({model,anchor,caption:caption?.[1]});
      }
    }
    if (tag === 'td' || tag === 'th') { if (close) buffer += ' · '; continue; }
    if (BLOCK.has(tag)) flush(close ? tag : undefined); else if (tag === 'br') buffer += ' ';
    if (searchDepth && /^(section|article)$/.test(tag)) searchDepth += close ? -1 : 1;
  }
  flush();
  sentences.forEach((s, i) => {
    const nearby = models.get(s.module.m + '/' + s.anchor);
    if (!nearby || s.outside) return;
    const distance = item => Math.abs(item.at - i - 0.5);
    const closest = nearby.reduce((a, b) => distance(a) <= distance(b) ? a : b);
    if (distance(closest) < (s.anchor === s.module.anchor ? 6 : 10)) s.diagram = closest.model;
  });
  return { modules, sentences };
}

/** The CNS chapters write each module from JavaScript. Run their script against a page that is not
    there, and keep what it would have written. */
function readRendered(source) {
  const script = [...source.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => /const map = \{ m1: renderM1/.test(s));
  const names = script.match(/const map = \{([^}]*)\}/)[1];
  const nothing = new Proxy(function () {}, {
    get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : k === 'length' ? 0 : nothing),
    apply: () => nothing, construct: () => nothing, set: () => true, has: () => true
  });
  const idle = () => 0;
  const box = {
    document: nothing, window: nothing, location: { hash: '' }, navigator: {}, localStorage: { getItem: () => null, setItem: idle }, console: { log: idle, warn: idle, error: idle },
    setTimeout: idle, setInterval: idle, clearInterval: idle, clearTimeout: idle, requestAnimationFrame: idle, addEventListener: idle, matchMedia: () => ({ matches: false }), out: null
  };
  vm.runInNewContext(script.replace('function renderActiveModule()', `out = {${names}}; function renderActiveModule()`), box);
  const list = literal(source, 'MODULES'), modules = [], sentences = [];
  Object.entries(box.out).forEach(([id, render]) => {
    const module = { m: digits(id), title: list.find((m) => m.id === id).title, anchor: id }, seen = new Set();
    // What the module shows at first, then everything its switches and tables hold.
    const tables = [...new Set(String(render).match(/\b[A-Z][A-Z0-9]+(?:_[A-Z0-9]+)+\b/g) || [])].filter((n) => !/SBA|FLASH|GLOSSARY|STORAGE|FLAGS|PRESETS/.test(n));
    const held = [];
    const walk = (v) => { if (typeof v === 'string') { if (/\s/.test(v)) held.push(`<p>${v}</p>`); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    tables.forEach((n) => walk(literal(source, n)));
    modules.push(module);
    readMarkup(render() + held.join(''), module).sentences.forEach((s) => { if (!seen.has(s.text)) { seen.add(s.text); sentences.push(s); } });
  });
  return { modules, sentences };
}

const ITEM_BANKS = [
  ['SBA', 'q'], ['SBAS', 'q'], ['SBA_BANK', 'q'], ['QUESTIONS', 'q'],
  ['CARDS', 'fc'], ['FLASHCARDS', 'fc'], ['VIVA', 'v'], ['VIVA_CARDS', 'v'], ['ORAL', 'v'], ['CHK', 'ck']
];

const books = chapters.map((c) => {
  const source = fs.readFileSync(path.join(ROOT, c.path), 'utf8');
  const start = source.search(/<(section|article)[^>]*class="mod(ule)?[ "]/);
  let read = { modules: [], sentences: [] };
  if (/const map = \{ m1: renderM1/.test(source)) read = readRendered(source);
  else if (start >= 0) read = readMarkup(source.slice(start, Math.max(source.lastIndexOf('</section>'), source.lastIndexOf('</article>')) + 10));
  read.modules.forEach((m) => { m.skip = SKIP.test(m.title); m.c = c.i; });
  if (read.modules.length !== c.modules) problems.push(`${c.path}: found ${read.modules.length} modules, but the hub says ${c.modules}`);
  // Which module each question and card belongs to, so a shaky mark can point somewhere.
  const items = {};
  ITEM_BANKS.forEach(([bank, prefix]) => {
    const rows = literal(source, bank);
    if (!Array.isArray(rows)) return;
    rows.forEach((x, idx) => {
      if (!x || typeof x !== 'object') return;
      const modVal = x.m ?? x.mod ?? x.module ?? x.moduleId;
      const modNum = modVal !== undefined ? digits(String(modVal)) : NaN;
      const id = x.id || (Number.isFinite(modNum) ? `${prefix}${idx + 1}` : null);
      if (id && Number.isFinite(modNum)) items[id] = modNum;
      if (bank === 'VIVA' && Number.isFinite(modNum) && Array.isArray(x.s)) {
        for (const step of x.s) if (step && typeof step.id === 'string') items[step.id] = modNum;
      }
    });
  });
  if (/const BANK = SBAS\.map/.test(source)) [...source.matchAll(/^\s*Q\((\d+),/gm)].forEach((m, n) => { items[`q${n + 1}`] = Number(m[1]); });
  return { c, source, items, ...read };
});

// ── Names ──────────────────────────────────────────────────────────
const SUB_SUP = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
  '⁺': '+', '⁻': '-', '′': "'", '−': '-'
};
const foldSub = (s) => s.replace(/[₀-₉⁰-⁹⁺⁻′−]/g, (c) => SUB_SUP[c] || c);
// Preserve numeric % ranges in definitions (do not strip trailing "50%").
const tidy = (s) => decode(String(s ?? '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
// British and American spellings of one word share a key.
const SPELLING = [[/oe/g, 'e'], [/ae/g, 'e'], [/our\b/g, 'or'], [/sulph/g, 'sulf'], [/isation/g, 'ization'], [/grey/g, 'gray']];
const keyOf = (s) => SPELLING.reduce((v, [a, b]) => v.replace(a, b), foldSub(tidy(s)).toLowerCase())
  .replace(/[’']/g, '')
  .replace(/[-–—]/g, ' ')
  .replace(/\s+/g, ' ')
  .replace(/^the /, '')
  .trim();

const BUILTIN_ALSO = [
  ['GP IIb/IIIa', 'GPIIb/IIIa'],
  ['P2Y₁₂', 'P2Y12'],
  ['PGE₂', 'PGE2'],
  ['PGF₂α', 'PGF2α'],
  ['PGI₂', 'PGI2'],
  ['Phospholipase A₂', 'Phospholipase A2'],
  ['Thromboxane A₂', 'Thromboxane A2', 'TXA₂', 'TXA2'],
  ['Vitamin K₁', 'Vitamin K1'],
  ['Grey baby syndrome', 'Gray baby syndrome'],
  ['Valproate', 'Valproic acid'],
  ['Stevens–Johnson syndrome', 'SJS'],
  ['Heparin-induced thrombocytopenia', 'HIT'],
  ['Direct oral anticoagulant', 'DOAC'],
  ['Wolff-Parkinson-White syndrome', 'WPW syndrome'],
  ['C1 esterase inhibitor', 'C1 inhibitor'],
  ['Zero-order kinetics', 'Zero-order'],
  ['TNF-α', 'TNF'],
  ['Four-factor PCC', '4-factor PCC'],
  ['Protamine sulfate', 'Protamine'],
  ['Annexin A1', 'Annexin-1']
];
const FALLBACK_DEFS = new Map([
  ['alirocumab', 'PCSK9 monoclonal antibody: prevents LDL-receptor degradation and lowers LDL by ~50–60%.']
]);

const STOP = new Set(WORDS.stop.map(keyOf)), QUIET_NAMES = new Set(WORDS.quiet.map(keyOf)), ORDINARY = new Set(WORDS.ordinary);
const ALSO = new Map();
const CANON = new Map();
[...BUILTIN_ALSO, ...(WORDS.also || [])].forEach(([canon, ...rest]) => {
  const ck = keyOf(canon);
  ALSO.set(ck, [...new Set([...(ALSO.get(ck) || []), ...rest])]);
  rest.forEach((alias) => { const ak = keyOf(alias); if (ak !== ck) CANON.set(ak, canon); });
});

const TERM = 0, DRUG = 1;
const entities = new Set(), owner = new Map();

function fixCorruptedGloss(name, def) {
  const d = tidy(def || '');
  if (name === 'Antifungal' && /^The first, strong phase/i.test(d)) return 'Induction therapy (antifungal)';
  if (name === 'Malaria' && /^Return from hypnozoites/i.test(d)) return 'Relapse (malaria)';
  if (name === 'Hereditary' && /C1 inhibitor/i.test(d)) return 'Hereditary angioedema';
  if (name === 'Floppy' && /^Floppy infant syndrome/i.test(d)) return 'Floppy infant syndrome';
  if (name === 'Spinal' && /^Spinal = subarachnoid/i.test(d)) return 'Spinal vs epidural';
  return name;
}

function add(raw, kind, def, rank, chapter) {
  let name = tidy(raw).replace(/^the /i, '').replace(/[.:;,]+$/, '').replace(/^([^,()]+), ([a-z]+)$/, '$2 $1'); // "Angioedema, hereditary"
  name = fixCorruptedGloss(name, def);
  // Only strip trailing parenthetical when no earlier "(" exists, so "Tet(A), Tet(K), Tet(M)" stays intact.
  const extra = [], paren = /^([^()]+?)\s*\(([^()]*)\)$/.exec(name);
  if (paren) {
    name = tidy(paren[1]);
    paren[2].split(/[/,]\s*/).forEach((p) => { if (/^[\w⁺²⁻+α-ω-]{2,9}$/.test(p) && /[A-Z]/.test(p)) extra.push(p); });
  }
  let key = keyOf(name);
  if (CANON.has(key)) {
    extra.push(name);
    name = CANON.get(key);
    key = keyOf(name);
  }
  if (name.length < 2 || name.length > 48 || STOP.has(key) || !/\p{L}/u.test(name)) return;
  let e = owner.get(key) || (key.endsWith('s') && owner.get(key.slice(0, -1))) || owner.get(`${key}s`);
  if (!e) {
    e = { name: /^[a-z]{1,3}[A-Z]|^p[HK]|^[α-ω]/.test(name) ? name : name[0].toUpperCase() + name.slice(1), kind, def: '', rank: 99, names: new Set(), listed: new Set() };
    entities.add(e);
  }
  if (kind === DRUG) e.kind = DRUG;
  if (chapter) e.listed.add(chapter.i);
  [name, ...extra, ...(ALSO.get(key) || [])].filter((n) => !ORDINARY.has(n.toLowerCase())).forEach((n) => {
    if (!owner.has(keyOf(n))) owner.set(keyOf(n), e);
    if (owner.get(keyOf(n)) === e) e.names.add(n);
  });
  if (def && rank < e.rank) { e.def = tidy(def); e.rank = rank; }
  if (!e.def && FALLBACK_DEFS.has(key)) e.def = FALLBACK_DEFS.get(key);
}

// What a drug table says about a drug, for chapters whose columns are known. Any other table gives names only.
const stop = (s) => { const t = tidy(s); return /[.!?]$/.test(t) ? t : `${t}.`; };
const classTargetEffect = (p) => `${stop(`${p[2]}: ${p[3]}`)} ${stop(p[4])}`, classTarget = (a, b) => (p) => (p[b] === 'None' ? stop(p[a]) : `${stop(p[a])} Target: ${stop(p[b])}`);
const DESCRIBE = {
  endo_ch08c: classTarget(1, 2),
  gi_pharma: classTarget(1, 2),
  resp_pharma: classTarget(1, 2),
  thyroid_adrenal_ch08: classTarget(1, 2),
  ans_part1: p => stop(p[1]) + ' ' + stop(p[2]),
  ans_part2: p => stop(p[1]) + ' ' + stop(p[2]),
  cvs_part1: classTargetEffect, cvs_part2: classTargetEffect, autacoids_ch11: classTargetEffect, diabetes_ch08: classTargetEffect,
  renal_p1: classTarget(1, 2), blood_ch07: classTarget(1, 2), nsaid: classTarget(1, 2), cns_part1: classTarget(1, 2), cns_part2: classTarget(1, 2), cns_part3: classTarget(1, 2), abx_part1: classTarget(6, 7), abx_part2: classTarget(6, 7),
  renal_p2: (p) => `${stop(p[2])} Used for: ${stop(p[1])}`, gen_ch01: (p) => stop(p[1])
};
const splitDrug = (s) => tidy(s).split(/,\s+|\s+\+\s+|\s+or\s+|\s+and\s+|\s*\/\s*(?=[A-Za-z]{4})/).map((x) => x.trim()).filter((x) => x.length > 1);
WORDS.drugs.forEach((n) => add(n, DRUG));
// Drugs first, so a glossary entry with the same name joins the drug instead of making a second one.
books.forEach(({ c, source }) => Object.values(literal(source, 'PF') || {}).forEach((p) => splitDrug(p[0]).forEach((n, i) => {
  const cells = i || !DESCRIBE[c.id] ? '' : DESCRIBE[c.id](p);
  add(n, DRUG, cells, 5 + c.i / 100, c);
})));
const KEEP_WHOLE = /^(glove\s+and\s+stocking|culture\s+and\s+sensitivity|spinal\s+vs\.?\s+epidural)$/i;
books.forEach((book) => {
  const { c, source } = book;
  const g = literal(source, 'GLOSS') || literal(source, 'GLOSSARY_TERMS') || literal(source, 'termDefs');
  const rows = typeof g === 'string' ? g.trim().split('\n').map((l) => l.split('|')) : Array.isArray(g) ? g.map((x) => (x.term ? [x.term, x.def] : x)) : Object.entries(g || {});
  if (!rows.length) problems.push(`${c.path}: no glossary found`);
  book.glossary = rows.map(([name, def, clue]) => [fixCorruptedGloss(tidy(name), def), def, clue]);
  // The older chapters set their glossaries in Title Case.
  const calm = (n) => (/^(cns_|thyroid)/.test(c.id) ? n.replace(/(?<=[\p{L})] )[A-Z](?=[a-z]{3,}\b)/gu, (x) => x.toLowerCase()) : n);
  // "AT1 and AT2 receptors" and "Exudate vs transudate" are two names each. Leave brackets and fixed phrases whole.
  const both = (n) => (KEEP_WHOLE.test(n) || /\(.*(?: vs\.? |\/| and ).*\)/.test(n) ? [n] : n.split(/\s+(?:vs\.?|\/)\s+|(?<=^\S+)\s+(?:and|&)\s+(?=\S+$)|(?<=^\S+),\s+(?=\S+$)/));
  rows.forEach(([term, def]) => both(calm(tidy(term))).forEach((n) => add(n, TERM, def, 1 + c.i / 100, c)));
});
WORDS.extra.forEach((n) => add(n, TERM));

// ── Finding names in sentences ─────────────────────────────────────
const longest = (a, b) => b.length - a.length || (a < b ? -1 : 1);
const spelt = (n) => { // "oedema" also finds "edema", "PGE₂" finds "PGE2", and "beta-blocker" finds "beta blocker"
  const all = new Set([n, foldSub(n)]);
  [...SPELLING, [/-/g, ' '], [/ /g, '-']].forEach(([a, b]) => [...all].forEach((x) => all.add(x.replace(a, b))));
  return [...all];
};
const spellings = [...new Set([...entities].filter((e) => !QUIET_NAMES.has(keyOf(e.name))).flatMap((e) => [...e.names].flatMap(spelt)))].sort(longest);
// Short capitals (ACE, TAL, IKr) must match their case exactly, or "ace" and "tal" would count.
const exact = new Map();
spellings.filter((s) => s.length <= 6 && /[A-Z].*[A-Z]|^[a-z]+[A-Z]|^[A-Z][a-z]?\d*$/.test(s)).forEach((s) => exact.set(s.toLowerCase(), new Set([...(exact.get(s.toLowerCase()) || []), s])));
// Every spelling, filed under its first word, longest first. Looking up a word beats searching for 5,000 names.
const filed = new Map();
const WORD = /[\p{L}\p{N}]+/u;
spellings.forEach((n) => { const low = n.toLowerCase(), first = WORD.exec(low); if (first && !first.index) filed.set(first[0], [...(filed.get(first[0]) || []), low]); else problems.push(`cannot look up "${n}"`); });
const JOINED = /[\p{L}\p{N}⁺⁻]/u;
/** Calls hit(name, start, end) for each name in the text, taking the longest at each point. */
function scan(text, hit) {
  const folded = foldSub(text);
  const low = folded.toLowerCase();
  let from = 0;
  for (const m of low.matchAll(/[\p{L}\p{N}]+/gu)) {
    if (m.index < from) continue;
    // "statins" is filed under "statin"
    const near = [m[0], m[0].replace(/s$/, ''), m[0].replace(/es$/, '')].filter((w, i, all) => all.indexOf(w) === i).flatMap((w) => filed.get(w) || []);
    for (const n of near.sort(longest)) {
      if (!low.startsWith(n, m.index)) continue;
      const end = m.index + n.length, tail = ['', 's', 'es'].find((x) => low.startsWith(x, end) && !JOINED.test(low[end + x.length] || ' '));
      if (tail === undefined) continue;
      const only = exact.get(n), e = owner.get(keyOf(n));
      if (!e || (only && !only.has(folded.slice(m.index, end)) && !only.has(text.slice(m.index, end)))) continue;
      hit(e, m.index, from = end + tail.length);
      break;
    }
  }
}
const find = (text) => { const found = new Set(); scan(text, (e) => found.add(e)); return [...found]; };

// ── Counting ───────────────────────────────────────────────────────
const modules = [], sentences = [], pairs = new Map();
let total = 0;
books.forEach((b) => {
  b.modules.sort((x, y) => x.m - y.m).forEach((m) => { m.i = modules.push(m) - 1; });
  b.sentences.forEach((s) => {
    if (s.module.skip) return;
    const found = find(s.text);
    if (!found.length) return;
    total++;
    const id = sentences.push({ ...s, c: b.c.i, found }) - 1;
    found.forEach((e) => {
      e.count = (e.count || 0) + 1;
      (e.said ||= []).push(id);
      e.places ||= new Map();
      const at = e.places.get(s.module.i) || new Map();
      at.set(s.anchor, (at.get(s.anchor) || 0) + 1);
      e.places.set(s.module.i, at);
    });
    if (found.length < 2 || found.length > 12) return;
    const weight = 1 / Math.sqrt(found.length - 1); // a long list says less about any one pair
    found.forEach((x, i) => found.slice(i + 1).forEach((y) => {
      const [a, z] = x.name < y.name ? [x, y] : [y, x], key = `${a.name}\u0000${z.name}`;
      if (!pairs.has(key)) pairs.set(key, { a, b: z, w: 0, n: 0, ids: [] });
      const pair = pairs.get(key);
      pair.w += weight; pair.n++; pair.ids.push(id);
    }));
  });
});

const listedOnly = [...entities].filter((e) => !e.count && e.listed.size);
const nodes = [...entities].filter((e) => e.count || e.listed.size).sort((a, b) => a.name.localeCompare(b.name, 'en'));
nodes.forEach((e, i) => {
  e.i = i; e.links = []; e.count ||= 0; e.places ||= new Map(); e.perVol = new Map();
  e.places.forEach((anchors, m) => { const v = chapters[modules[m].c].vol; e.perVol.set(v, (e.perVol.get(v) || 0) + [...anchors.values()].reduce((x, y) => x + y, 0)); });
  // Its home is the volume that says most about it.
  const home = [...e.perVol].sort((x, y) => y[1] - x[1])[0];
  e.vol = home ? home[0] : chapters[[...e.listed][0]].vol;
});
pairs.forEach((p) => { p.score = p.w * Math.log(1 + (p.w * total) / (p.a.count * p.b.count)); p.a.links.push(p); p.b.links.push(p); });
// Keep each name's strongest fourteen, so common words do not bury the rest.
const kept = new Set();
nodes.forEach((e) => e.links.sort((x, y) => y.score - x.score).slice(0, 14).forEach((p) => kept.add(p)));

// ── How the volumes are tied together ──────────────────────────────
// A name ties two volumes if both use it more than in passing. One found everywhere says little.
const ties = [];
const spread = (e) => [...e.perVol.values()].filter((n) => n > 1).length;
volumes.forEach((_, a) => volumes.forEach((__, b) => {
  if (b <= a) return;
  const both = (e) => Math.min(e.perVol.get(a) || 0, e.perVol.get(b) || 0);
  const shared = nodes.filter((e) => both(e) > 1).map((e) => [e, Math.sqrt(both(e)) * Math.log(1 + volumes.length / spread(e)) * (e.kind === DRUG ? 1.25 : 1)]).sort((x, y) => y[1] - x[1]);
  if (shared.length) ties.push({ a, b, n: shared.length, names: shared.slice(0, 40).map(([e]) => e.i), pull: shared.reduce((s, [, w]) => s + w, 0) });
}));
const tiesOf = (v) => ties.filter((t) => t.a === v || t.b === v).sort((x, y) => y.pull - x.pull);
// The lines worth drawing: each volume's two strongest.
const drawn = [...new Set(volumes.flatMap((_, v) => tiesOf(v).slice(0, 2)))];

const homes = volumes.map((_, i) => nodes.filter((e) => e.vol === i).length);

// ── Sentences for the self-test ────────────────────────────────────
// One sentence of prose that stands by itself, and does not give its own answer away.
function fair(s, e) {
  if (s.row || s.text.length < 45 || s.text.length > 230 || s.found.length < 2) return false;
  if (s.text.split(' ').length < 8 || !/^[A-Z0-9].*[.!]$/.test(s.text) || /[•]| · |examples?\b/i.test(s.text)) return false;
  if (/[?:]$|^(It|This|These|They|That|He|She|His|Her|Here|So|Both|Its|Their|Then|And|But|You|One|Another)\b|Module \d|→.*→/.test(s.text)) return false;
  // A sentence has a verb or a joining word. Without one it is a list or a label.
  if (!/\b(is|are|was|were|has|have|had|can|cannot|may|must|will|does|do|did|not|because|when|which|that|who|if|so|by|than|until|while|gives?|makes?|blocks?|causes?|raises?|lowers?|stops?|kills?|binds?|opens?|needs?)\b/i.test(s.text)) return false;
  let left = s.text, cut = 0;
  scan(s.text, (x, from, to) => { if (x === e) { left = left.slice(0, from - cut) + left.slice(to - cut); cut += to - from; } });
  left = left.toLowerCase();
  const root = e.name.toLowerCase().slice(0, 5);
  return left.length < s.text.length && !(root.length > 4 && left.includes(root));
}

// ── Writing ────────────────────────────────────────────────────────
const used = new Map(), texts = [];
const keep = (id) => {
  if (!used.has(id)) {
    const s = sentences[id];
    used.set(id, texts.push([s.text.length > 260 ? `${s.text.slice(0, 257).replace(/\s+\S*$/, '')}…` : s.text, s.c, s.anchor]) - 1);
  }
  return used.get(id);
};
const volOf = (id) => chapters[sentences[id].c].vol;
const links = [...kept].map((p) => {
  // Shortest, least crowded sentences make the clearest evidence. Every volume gets one before any gets two.
  const rank = [...new Map(p.ids.map((id) => [sentences[id].text, id])).values()].sort((x, y) => sentences[x].found.length - sentences[y].found.length || Math.abs(sentences[x].text.length - 120) - Math.abs(sentences[y].text.length - 120));
  const first = rank.filter((id, i) => rank.findIndex((o) => volOf(o) === volOf(id)) === i);
  return [p.a.i, p.b.i, Math.round(p.score * 10) / 10, p.n, [...new Set([...first, ...rank])].slice(0, Math.max(3, Math.min(5, first.length))).map(keep)];
});
const quiz = nodes.map((e) => (e.said || []).filter((id) => fair(sentences[id], e)).sort((x, y) => Math.abs(sentences[x].text.length - 105) - Math.abs(sentences[y].text.length - 105) + (sentences[x].found.length - sentences[y].found.length) * 4).slice(0, 3).map(keep));
// ── Explained links: bridges.js is written by hand. This only checks it and finds its evidence. ──
const BRIDGES = require('./bridges.js');
const bridges = BRIDGES.map((b, i) => {
  const ends = [b.a, b.b].map((n) => owner.get(keyOf(n)));
  const lost = ends.findIndex((e) => !e || e.i === undefined);
  if (lost >= 0) { problems.push(`bridges.js card ${i + 1}: "${[b.a, b.b][lost]}" is not a name on the map`); return null; }
  if (!['phys', 'mech', 'bridge', 'clin', 'tox'].includes(b.type) || !b.q || !Array.isArray(b.chain) || !b.pearl) problems.push(`bridges.js card ${i + 1}: needs type, q, chain and pearl`);
  const [x, y] = ends[0].name < ends[1].name ? ends : [ends[1], ends[0]], pair = pairs.get(`${x.name}\u0000${y.name}`);
  const ids = pair ? [...new Map(pair.ids.map((id) => [sentences[id].text, id])).values()].sort((p, q) => sentences[p].found.length - sentences[q].found.length || Math.abs(sentences[p].text.length - 120) - Math.abs(sentences[q].text.length - 120)).slice(0, 2) : [];
  if (!ids.length && !b.std && !b.seen) problems.push(`bridges.js card ${i + 1}: no chapter sentence names both "${b.a}" and "${b.b}". Find it in the chapter and mark it seen: true, or mark it std: true`);
  if (process.argv.includes('--bridges')) console.log(`\n${i + 1}. ${ends[0].name} <> ${ends[1].name} [${b.type}]${ids.map((id) => `\n     ${sentences[id].text.slice(0, 230)}`).join('') || '\n     (no sentence)'}`);
  return [ends[0].i, ends[1].i, ids.map(keep)];
});

const aliases = (e) => [...e.names].filter((n) => keyOf(n) !== keyOf(e.name));
const graph = {
  volumes: volumes.map((v, i) => ({ id: v.id, title: v.title, subject: v.subject, code: v.code, cloth: CLOTHS[v.clothKey]?.[0] || CLOTHS[v.id]?.[0] || (v.subject === 'Pathology' ? '#7E1B3A' : '#0F766E'), foil: CLOTHS[v.clothKey]?.[1] || CLOTHS[v.id]?.[1] || '#F0D9A8', parts: v.parts.map((c) => c.i), short: v.parts.length > 1 ? v.title : v.parts[0].short, names: homes[i] })),
  chapters: books.map(({ c, items }) => ({ id: c.id, code: c.code, title: c.title, short: c.short, path: c.path, vol: c.vol, modules: c.modules, key: c.key, shaky: c.shaky, build: c.build, items })),
  modules: modules.map((m) => ({ c: m.c, m: m.m, title: m.title, a: m.anchor, skip: m.skip ? 1 : undefined })),
  // name, drug?, definition, home volume, sentences, places [module, anchor, sentences], other spellings, test sentences, chapters that list it
  names: nodes.map((e, i) => [e.name, e.kind, e.def, e.vol, e.count,
    [...e.places].map(([m, a]) => { const l = [...a].sort((x, y) => y[1] - x[1]); return [m, l[0][0], l.reduce((s, x) => s + x[1], 0)]; }).sort((x, y) => y[2] - x[2]).slice(0, 14),
    aliases(e), quiz[i], [...e.listed]]),
  links,
  bridges,
  ties: ties.map((t) => [t.a, t.b, t.n, t.names, drawn.includes(t) ? 1 : 0]),
};
// Only reviewed explanations make a clinical claim. A shared sentence or a graph
// location can supply a missing destination, never a diagnosis or a rationale.
function endpoint(ref, node, quotes) {
  const [id, anchor] = (ref || '').split('#');
  const chapter = id && chapters.find((c) => c.id === id);
  if (id && !chapter) return null;
  const matches = (c) => chapter ? c === chapter.i : chapters[c].vol === node[3];
  const place = node[5].map(([i]) => graph.modules[i]).find((m) => matches(m.c));
  const quote = quotes.map((i) => texts[i]).find(([, c]) => matches(c));
  const c = chapter || chapters[place?.c ?? quote?.[1]];
  if (!c || (anchor && !books[c.i].modules.some((m) => m.anchor === anchor))) return null;
  const section = anchor || place?.a || quote?.[2];
  const v = volumes[c.vol];
  return { vol: c.vol, book: `${v.title} · Vol. ${v.code}`, href: './' + c.path + (section ? '#' + section : '') };
}

const connections = volumes.map(() => []);
BRIDGES.forEach((b, i) => {
  const h = b.home;
  if (!h || !bridges[i]) return;
  const [a, z, quotes] = bridges[i];
  const left = endpoint(h.from, graph.names[a], quotes), right = endpoint(h.to, graph.names[z], quotes);
  if (!left || !right || left.vol === right.vol || !['mechanism', 'toxicity', 'pharma_patho'].includes(h.type)
      || !h.why || !/[.!]$/.test(h.why) || h.why.split(/\s+/).length < 6 || b.std) {
    problems.push(`bridges.js card ${i + 1}: check the clinical type, explanation and cross-volume destinations`);
    return;
  }
  function add(from, to, fromLabel, toLabel) {
    connections[from.vol].push({
      fromLabel, toLabel, sourceBook: from.book, sourceHref: from.href,
      targetId: volumes[to.vol].id, targetBook: to.book, targetHref: to.href,
      type: h.type, why: h.why, puzzle: h.puzzle || `What connects ${fromLabel} to ${toLabel} (${to.book})?`
    });
  }
  const x = h.fromLabel || b.a, y = h.toLabel || b.b;
  add(left, right, x, y);
  add(right, left, y, x);
});

// Give different topics and destinations a turn before repeating a bucket.
function varied(cards) {
  const pool = cards.slice(), result = [];
  while (pool.length) {
    const group = result.slice(result.length - result.length % 3);
    const score = (c) => Number(group.some((g) => g.type === c.type)) + 2 * Number(group.some((g) => g.targetId === c.targetId));
    const next = pool.reduce((best, c) => score(c) < score(best) ? c : best);
    result.push(pool.splice(pool.indexOf(next), 1)[0]);
  }
  return result;
}
const home = {
  names: nodes.map((e) => [e.name, e.vol, e.kind, aliases(e).join(' ')]),
  vols: volumes.map((v, i) => ({
    id: v.id, title: v.title, code: v.code, n: homes[i],
    parts: v.parts.map((c) => ({ id: c.id, path: c.path })),
    bridges: varied(connections[i])
  }))
};
const files = { 'graph.js': `window.BRAIN=${JSON.stringify(graph)};`, 'sentences.js': `window.BRAIN_TEXT=${JSON.stringify(texts)};`, 'home.js': `window.BRAIN_HOME=${JSON.stringify(home)};` };
const searchData = require('./build-search.js')(books, graph, decode);
files['search-data.js'] = 'window.MBBS_SEARCH_DATA=' + JSON.stringify(searchData) + ';';
if (process.argv.includes('--search-only')) {
  for (const name of Object.keys(files)) if (name !== 'search-data.js') delete files[name];
}
Object.keys(files).forEach((f) => { files[f] = `/* Built by brain/build.js. Do not edit by hand. */\n${files[f]}\n`; });

// ── Report & Audit ─────────────────────────────────────────────────
books.forEach(({ c, modules: ms, sentences: ss, items }) => {
  const names = nodes.filter((e) => e.listed.has(c.i) || [...e.places.keys()].some((m) => modules[m].c === c.i)).length;
  const empty = ms.filter((m) => !m.skip && !nodes.some((e) => e.places.has(m.i)));
  if (names < 30) problems.push(`${c.path}: only ${names} names`);
  if (empty.length) problems.push(`${c.path}: nothing found in module ${empty.map((m) => m.m).join(', ')}`);
  console.log(`${c.code.padEnd(4)}${c.short.padEnd(17)} modules ${String(ms.length).padStart(2)} (${ms.filter((m) => m.skip).length} revision)  sentences ${String(ss.length).padStart(5)}  names ${String(names).padStart(4)}  questions placed ${Object.keys(items).length}`);
});
console.log(`\n${nodes.length} names (${nodes.filter((e) => e.kind).length} drugs; ${listedOnly.length} only in a glossary or drug table), ${links.length} links, ${texts.length} sentences, ${quiz.filter((q) => q.length).length} names can be tested, ${bridges.filter(Boolean).length} explained links, ${volumes.length} volumes`);
console.log(Object.entries(files).map(([f, s]) => `${f} ${Math.round(Buffer.byteLength(s) / 1024)} KB`).join(', '));

const spacedVols = graph.volumes.filter((v) => /\s/.test(v.id)).length;
const zeroItemChaps = graph.chapters.filter((c) => !Object.keys(c.items).length).map((c) => c.id);
const truncDefs = nodes.filter((e) => /\bto\.$/.test(e.def)).length;
const emptyChapDefs = nodes.filter((e) => e.listed.size && !e.def).length;
const unmatchedParens = nodes.filter((e) => (e.name.match(/\(/g) || []).length !== (e.name.match(/\)/g) || []).length).length;
const emptyBridges = bridges.filter((b) => b && !b[2].length).length;
console.log(`Audit: spacedVols=${spacedVols} | zeroItemChaps=${zeroItemChaps.length ? zeroItemChaps.join(',') : '0'} | truncDefs=${truncDefs} | emptyChapDefs=${emptyChapDefs} | unmatchedParens=${unmatchedParens} | emptyBridges=${emptyBridges}`);
problems.forEach((p) => console.warn(`! ${p}`));

if (process.argv.includes('--check')) {
  const old = Object.keys(files).filter((f) => { try { return fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r\n/g, '\n') !== files[f]; } catch (e) { return true; } });
  console.log(old.length ? `\nOut of date: ${old.join(', ')}. Run: node brain/build.js` : '\nUp to date.');
  process.exitCode = old.length || problems.length ? 1 : 0;
} else if (problems.length) process.exitCode = 1;
else Object.entries(files).forEach(([f, s]) => fs.writeFileSync(path.join(__dirname, f), s));
