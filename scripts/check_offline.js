// Exercise the real worker at a GitHub Pages subpath, without network or user data.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { literal } = require('../brain/literal');

const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const hub = read('index.html');
const chapters = literal(hub, 'CHAPTERS').map(c => (c.dir || 'pharma/') + c.file);
const scope = 'https://offline.invalid/MBBS/';
const href = s => new URL(s, scope).href;
const nameOf = url => decodeURIComponent(url.slice(scope.length).split('?')[0]);
const events = {}, stores = new Map(), failures = new Set(), requested = new Set();
let connected = true, revision = 1;

async function network(input) {
  const url = input.url || input;
  if (!connected) throw new Error('Disconnected while requesting ' + url);
  requested.add(url);
  if (failures.has(url)) return new Response('Unavailable', { status: 503 });
  return new Response(String(revision));
}

const caches = {
  keys: async () => [...stores.keys()],
  async open(name) {
    if (!stores.has(name)) {
      const entries = new Map();
      stores.set(name, {
        keys: async () => [...entries.keys()].map(url => ({ url })),
        match: async key => entries.get(key.url || key)?.clone(),
        put: async (key, res) => entries.set(key.url || key, res),
        async add(req) {
          const res = await network(req);
          if (!res.ok) throw new Error('Unavailable');
          await this.put(req, res);
        }
      });
    }
    return stores.get(name);
  }
};
const first = chapters[0], missing = chapters[1], asset = 'assets/desk-theme.js';
const self = {
  addEventListener(type, fn) { events[type] = fn; },
  skipWaiting() {},
  clients: {
    matchAll: async () => [{ url: href(first + '?reading=3#m3') }],
    claim() {}
  }
};
vm.runInNewContext(read('sw.js'), {
  self, registration: { scope }, URL, Request, Response, caches, fetch: network,
  setTimeout(fn, ms) { return setTimeout(fn, ms).unref(); }
});
async function emit(type, extra = {}) {
  const work = [];
  let result;
  events[type]({ ...extra, waitUntil: p => work.push(p), respondWith: p => { result = p; } });
  const response = await result;
  await Promise.all(work);
  return response;
}
const get = url => emit('fetch', { request: new Request(href(url)) });
async function saved() {
  const keys = await Promise.all([...stores.values()].map(c => c.keys()));
  return new Set(keys.flat().map(req => req.url));
}

// Check actual page resources, including stylesheet imports and local font files.
// External hyperlinks in teaching text are not runtime dependencies.
async function checkResources(url) {
  const file = nameOf(url);
  assert(fs.statSync(path.join(root, file)).isFile(), file);
  if (!/\.(html|css)$/.test(file)) return;
  const source = read(file);
  // Browser navigation opt-in must arrive before the first render. Avoid
  // waiting for an imported stylesheet or a deferred reader script.
  if (file.endsWith('.html')) {
    const transition = /<style data-page-transition>[^<]+<\/style>/;
    const expected = hub.match(transition)?.[0];
    assert(expected?.includes('prefers-reduced-motion: no-preference') &&
      expected.includes('navigation: auto') && source.split('</head>')[0].includes(expected),
      file + ' needs the hub’s inline page transition');
  }
  const markup = source.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1');
  const refs = [
    ...markup.matchAll(/<(?:script|img|source|link)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi),
    ...markup.matchAll(/(?:url\(\s*|@import\s+(?!url\())["']?([^'"\s)]+)/gi)
  ];
  for (const [, ref] of refs) {
    if (/^(?:#|%23|data:)/i.test(ref)) continue;
    const target = new URL(ref, url);
    target.hash = '';
    assert.equal((await get(target.href))?.status, 200, file + ' needs ' + ref);
  }
  if (chapters.includes(file) && /const ICON=\{"/.test(source)) {
    const icons = literal(source, 'ICON');
    for (const [, icon] of source.matchAll(/(?:data-lucide=|\bib\(['"][^'"]+['"],['"][^'"]+['"],)['"]([\w-]+)['"]/g)) {
      assert(icons[icon], file + ' needs ' + icon);
    }
  }
}

async function run() {
  failures.add(href(missing));
  failures.add(href(asset));
  await emit('install');
  await emit('activate');
  connected = false;
  assert.equal(await (await get(first + '?mode=review')).text(), '1');
  assert.equal((await get(missing)).status, 503);
  connected = true;
  const excluded = ['private/cards.html', 'references/index.html', '../other/index.html', 'https://cdn.invalid/font.woff2'];
  const save = () => emit('message', { data: { save: [...chapters, ...excluded], keep: excluded } });
  await save();
  const partial = await saved();
  assert(!partial.has(href(missing)) && !partial.has(href(asset)));
  assert(partial.has(href(chapters.at(-1))));
  failures.clear();
  failures.add(href(first));
  revision++;
  await save();
  assert.equal(await (await get(first)).text(), '1');
  connected = false;
  assert.equal(await (await get(missing)).text(), '2');
  for (const url of excluded) {
    assert(!requested.has(href(url)), url);
    assert.equal(await get(url), undefined);
  }
  const keys = await saved();
  for (const url of keys) {
    assert.equal((await get(url))?.status, 200, 'Cannot serve saved file ' + url);
    await checkResources(url);
  }
  for (const file of [...chapters, '', 'brain/', 'pharma/', 'pathology/', 'physiology/', 'diseases/tuberculosis.html', 'qbank.html', 'qbmap.html', 'tools/biostats.html', 'tools/ethics.html', 'tools/prescription.html']) {
    assert.equal((await get(file + '?offline=1')).status, 200, file);
  }
  for (const file of ['brain/graph.js', 'brain/sentences.js', 'brain/web.js', 'brain/search-data.js', 'brain/practice-data.js', 'brain/qbank.js', 'brain/dictionary.js',
    'brain/search.js', 'brain/search.css', 'brain/encounters.js', 'brain/encounters.css', 'brain/patients.js',
    'assets/dune-orrery.js?v=6', 'assets/study-labels.js', 'assets/object-history.js', 'assets/desk-imprint.css', 'fonts/grenze-gotisch-latin-wght-normal.woff2',
    'fonts/pinyon-script-latin-400-normal.woff2', 'fonts/space-grotesk-latin-wght-normal.woff2', asset]) {
    assert.equal((await get(file)).status, 200, file);
  }
  console.log('Offline checks passed for', chapters.length, 'chapters and', keys.size, 'cached resources including pages.');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
