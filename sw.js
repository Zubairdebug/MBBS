/* MBBS Study Hub service worker.
   Pages: network first, so a pushed update shows on the next load. The saved copy is for when
   there is no connection, or it takes too long to answer.
   Icons, fonts and libraries: saved copy first.
   Version the static assets separately so a refresh keeps downloaded chapters. */
const PAGES = 'mbbs-pages-v1';
const ASSETS = 'mbbs-assets-v2';
const PATIENCE = 5000;

const HOME = new URL('index.html', registration.scope).href;
const STUDY_TOOLS = ['assets/study.css', 'assets/reading.js', 'brain/resume.js', 'brain/resume.css', 'brain/pronounce.js', 'brain/pronounce.css', 'brain/chapter-preview.js', 'brain/chapter-preview.css', 'brain/dictionary.js', 'brain/dictionary.css', 'qbank.html', 'tools/biostats.html', 'tools/ethics.html', 'brain/graph.js', 'brain/qbank.js', 'brain/practice-data.js', 'brain/practice.js', 'brain/notebook.js', 'brain/notebook.css', 'brain/search.js', 'brain/search.css', 'brain/search-data.js', 'brain/exams.js', 'brain/exam-history.js', 'brain/exam-history.css', 'brain/anki.js', 'brain/ankimatch.js', 'brain/teaching.js', 'brain/mistakes.js', 'brain/mistakedeck.js', 'brain/daily.js', 'brain/decks.js', 'brain/decks.css', 'brain/analytics-model.js', 'brain/analytics-export.js', 'brain/analytics.js', 'brain/analytics.css', 'brain/fsrs.js', 'brain/ts-fsrs.js', 'brain/ts-fsrs.LICENSE.txt', 'brain/srs-kit.LICENSE.txt'];
STUDY_TOOLS.push('qbmap.html', 'brain/qbmap-model.js', 'brain/qbmap.js', 'brain/qbmap.css', 'brain/qbmap-anki.js', 'brain/qbmap-canvas.js', 'brain/bridges.js', 'brain/home.js');
STUDY_TOOLS.push('brain/index.html', 'brain/web.js', 'brain/sentences.js', 'brain/mistake-help.js', 'brain/question-mix.js', 'brain/qbank-session.js', 'brain/anking-tab.js', 'brain/account-decks.js', 'brain/review-panels.js', 'brain/daily.css', 'brain/anking-tab.css', 'brain/viva.js');
STUDY_TOOLS.push('brain/encounters.js','brain/patients.js','brain/encounters.css');
STUDY_TOOLS.push('revision.html','brain/revision.js','brain/revision.css');
STUDY_TOOLS.push('diseases/tuberculosis.html', 'pharma/antimicrobials_part2.html');
STUDY_TOOLS.push('tools/prescription.html', 'brain/prescription.js', 'brain/prescription-data.js');
// Include the foundation chapters linked from the Chapter 04 review.
STUDY_TOOLS.push('physiology/index.html', 'physiology/human_physiology.html', 'brain/card-review.js');
const PATHOLOGY_SHELL = [
  'pathology/index.html', 'pathology/gen_01_cell_injury.html', 'pathology/gen_02_inflammation_repair.html',
  'pathology/hemodynamic_disorders.html', 'pathology/gen_04_immunopathology_amyloidosis.html',
  'pathology/gen_05_neoplasia.html'
];
STUDY_TOOLS.push('assets/horizon.css', 'assets/atlas.css', 'assets/typography.css', 'assets/subjects.css', 'assets/subjects.js', 'assets/actions.css', 'assets/notation.js', 'assets/diagrams.css', 'assets/diagrams.js', 'assets/desk-imprint.css');
STUDY_TOOLS.push('assets/study-labels.js', 'assets/object-history.js');
const SHELL = ['index.html', 'pharma/index.html', 'pharma/ans_part1.html', 'pharma/ans_part2.html', 'pharma/cns_part3.html', 'pharma/respiratory_pharmacology.html', ...PATHOLOGY_SHELL, 'sync.js', ...STUDY_TOOLS];
const STATIC = [
  'manifest.webmanifest', 'icons/mark.svg', 'icons/icon-192.png?v=2', 'icons/icon-512.png?v=2',
  'icons/icon-maskable-192.png?v=2', 'icons/icon-maskable-512.png?v=2', 'icons/apple-touch-icon.png',
  'assets/desk.css?v=2', 'assets/desk.css?v=3', 'assets/desk.css?v=4', 'assets/desk.css?v=5', 'assets/desk.css?v=6', 'assets/spice.js',
  'assets/med-resurrection.svg', 'assets/dune-orrery.js?v=7',
  'assets/desk-theme.js',
  'fonts/grenze-gotisch-latin-wght-normal.woff2', 'fonts/grenze-gotisch-LICENSE.txt',
  'fonts/pinyon-script-latin-400-normal.woff2', 'fonts/pinyon-script-LICENSE.txt',
  'fonts/space-grotesk-latin-wght-normal.woff2', 'fonts/space-grotesk-LICENSE.txt',
  'fonts/instrument-serif-latin-400-normal.woff2', 'fonts/instrument-serif-latin-400-italic.woff2',
  'fonts/source-serif-4-latin-standard-normal.woff2', 'fonts/inter-latin-wght-normal.woff2',
  'fonts/geist-mono-latin-wght-normal.woff2',
  'fonts/dune-rise.ttf', 'fonts/dune-rise-LICENSE.txt',
  'fonts/newsreader-latin-wght-normal.woff2', 'fonts/jetbrains-mono-latin-wght-normal.woff2',
  'fonts/newsreader-LICENSE.txt', 'fonts/jetbrains-mono-LICENSE.txt', 'fonts/inter-LICENSE.txt',
  'fonts/instrument-serif-LICENSE.txt', 'fonts/source-serif-4-LICENSE.txt', 'fonts/geist-mono-LICENSE.txt'
];
const inScope = (url) => url.href.startsWith(registration.scope) &&
  !/\/(?:private|references)\//i.test(url.pathname);
// sync.js and the map's data go with the pages: a saved copy older than the page calling it would break.
const isPage = (url) => inScope(url) && /(\/|\.html|\/sync\.js|\/brain\/[\w-]+\.(?:js|css|LICENSE\.txt)|\/assets\/(?:(?:study|typography|subjects|actions|diagrams|atlas|horizon|desk-imprint)\.css|(?:reading|notation|diagrams|subjects|study-labels|object-history)\.js))$/.test(url.pathname);
const isAsset = (url) => inScope(url) && !isPage(url) &&
  /^(?:(?:assets|fonts|icons)\/|manifest\.webmanifest$)/.test(url.href.slice(registration.scope.length));

// One entry per page: a folder and its index.html are the same page, whatever the query.
function pageKey(url) {
  const key = new URL(url);
  key.search = key.hash = '';
  if (key.pathname.endsWith('/')) key.pathname += 'index.html';
  return key.href;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const pages = await caches.open(PAGES);
    await pages.add(new Request(HOME, { cache: 'no-cache' }));
    // The rest is a head start. One of them failing must not stop the install.
    await Promise.allSettled([
      ...SHELL.slice(1).map((path) => pages.add(new Request(new URL(path, registration.scope), { cache: 'no-cache' }))),
      ...STATIC.map((path) => keep(new URL(path, registration.scope).href, true))
    ]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Other projects share this origin and its caches, so only old ones of ours are removed.
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('mbbs-') && n !== PAGES && n !== ASSETS).map((n) => caches.delete(n)));
    // The first navigation happened before registration, so it never
    // passed through the fetch handler. Save that lesson on this visit.
    const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    await save(tabs.map(tab => tab.url), true);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const urls = Array.isArray(event.data?.keep) ? event.data.keep : [];
  const pages = Array.isArray(event.data?.save) ? event.data.save : [];
  event.waitUntil(Promise.allSettled([
    ...urls.map(async u => {
      const url = new URL(u, registration.scope);
      if (isAsset(url)) await keep(url.href);
    }),
    ...(pages.length ? [
      save([...pages, ...SHELL]),
      ...STATIC.map(path => keep(new URL(path, registration.scope).href))
    ] : [])
  ]));
});

// Fill holes first, then revalidate saved copies. A failed download leaves
// its last working copy in place. Bound concurrent downloads on mobile.
const downloads = new Map();
async function save(paths, missingOnly = false) {
  const cache = await caches.open(PAGES);
  const saved = new Set((await cache.keys()).map(r => r.url));
  const missing = new Set(), refresh = new Set();
  for (const path of paths) {
    let url;
    try { url = new URL(path, registration.scope); } catch { continue; }
    if (!isPage(url)) continue;
    const key = pageKey(url);
    if (!saved.has(key)) missing.add(key);
    else if (!missingOnly) refresh.add(key);
  }
  const queue = [...missing, ...refresh].values();
  async function next() {
    for (const key of queue) {
      if (!downloads.has(key)) {
        const job = cache.add(new Request(key, { cache: 'no-cache' }))
          .catch(() => {}).finally(() => downloads.delete(key));
        downloads.set(key, job);
      }
      await downloads.get(key);
    }
  }
  await Promise.all([next(), next(), next()]);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (isPage(url)) event.respondWith(page(event, url));
  else if (isAsset(url)) event.respondWith(asset(event, url));
});

async function page(event, url) {
  const cache = await caches.open(PAGES), key = pageKey(url);
  // no-cache asks the server whether the page changed instead of trusting the browser's own copy.
  const live = fetch(event.request, { cache: 'no-cache' }).then(async (response) => {
    if (response.ok) await cache.put(key, response.clone()).catch(() => {});
    return response;
  });
  event.waitUntil(live.catch(() => {}));
  const saved = await cache.match(key);
  try {
    if (!saved) return await live;
    const late = new Promise((done) => { setTimeout(done, PATIENCE); });
    const response = await Promise.race([live, late]);
    return response && response.status < 500 ? response : saved;
  } catch (error) {
    return saved || offline();
  }
}

async function asset(event, url) {
  const saved = await (await caches.open(ASSETS)).match(url.href);
  if (!saved) return keep(url.href);
  // Our own files keep their names, so look for a newer one for next time.
  event.waitUntil(keep(url.href, true).catch(() => {}));
  return saved;
}

async function keep(href, again = false) {
  const cache = await caches.open(ASSETS);
  if (!again) { const saved = await cache.match(href); if (saved) return saved; }
  const response = await fetch(href, { credentials: 'omit', cache: again ? 'no-cache' : 'default' });
  if (response.ok) await cache.put(href, response.clone()).catch(() => {});
  return response;
}

function offline() {
  return new Response(`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Not saved yet</title>
<style>:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-content:center;padding:32px;background:#F6ECDA;color:#1D150D;font:400 17px/1.6 system-ui,sans-serif}h1{margin:0;font:400 34px/1.15 Georgia,serif}p{max-width:44ch}a{color:inherit}@media(prefers-color-scheme:dark){body{background:#0A0A0C;color:#F4F3EE}}</style>
<h1>This page is not on this device yet.</h1><p>You are offline. Pages you have opened before still work. Open this one once with a connection and it will be saved.</p><p><a href="${HOME}">Back to the shelf</a></p></html>`,
  { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
