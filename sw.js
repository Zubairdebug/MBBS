/* MBBS Study Hub service worker.
   Pages: network first, so a pushed update shows on the next load. The saved copy is for when
   there is no connection, or it takes too long to answer.
   Icons, fonts and libraries: saved copy first.
   Raise VERSION only when the caching rules change. Chapters never need it. */
const VERSION = 'v1';
const PAGES = `mbbs-pages-${VERSION}`;
const ASSETS = `mbbs-assets-${VERSION}`;
const PATIENCE = 5000;

const HOME = new URL('index.html', registration.scope).href;
const STUDY_TOOLS = ['assets/study.css', 'assets/reading.js', 'brain/resume.js', 'brain/resume.css', 'brain/pronounce.js', 'brain/pronounce.css', 'brain/chapter-preview.js', 'brain/chapter-preview.css', 'brain/dictionary.js', 'brain/dictionary.css', 'qbank.html', 'tools/biostats.html', 'tools/ethics.html', 'brain/graph.js', 'brain/qbank.js', 'brain/practice-data.js', 'brain/practice.js', 'brain/notebook.js', 'brain/notebook.css', 'brain/search.js', 'brain/search.css', 'brain/search-data.js', 'brain/exams.js', 'brain/exam-history.js', 'brain/exam-history.css', 'brain/anki.js', 'brain/ankimatch.js', 'brain/teaching.js', 'brain/mistakes.js', 'brain/mistakedeck.js', 'brain/daily.js', 'brain/decks.js', 'brain/decks.css', 'brain/analytics-model.js', 'brain/analytics-export.js', 'brain/analytics.js', 'brain/analytics.css', 'brain/fsrs.js', 'brain/ts-fsrs.js', 'brain/ts-fsrs.LICENSE.txt', 'brain/srs-kit.LICENSE.txt'];
STUDY_TOOLS.push('qbmap.html', 'brain/qbmap-model.js', 'brain/qbmap.js', 'brain/qbmap.css', 'brain/qbmap-anki.js', 'brain/qbmap-canvas.js', 'brain/bridges.js', 'brain/home.js');
// Precache the desk chapters and their assessment tools even before the first library save.
// Include the foundation chapters linked from the Chapter 04 review.
const PATHOLOGY_SHELL = [
  'pathology/index.html', 'pathology/gen_01_cell_injury.html', 'pathology/gen_02_inflammation_repair.html',
  'pathology/hemodynamic_disorders.html', 'pathology/gen_04_immunopathology_amyloidosis.html'
];
STUDY_TOOLS.push('assets/typography.css', 'assets/notation.js');
const SHELL = ['index.html', 'brain/home.js', 'pharma/index.html', 'pharma/ans_part1.html', 'pharma/ans_part2.html', 'pharma/cns_part3.html', 'pharma/respiratory_pharmacology.html', ...PATHOLOGY_SHELL, 'sync.js', ...STUDY_TOOLS];
const STATIC = [
  'manifest.webmanifest', 'icons/mark.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'icons/icon-maskable-192.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'assets/desk.css?v=2', 'assets/desk.css?v=3', 'assets/desk.css?v=4', 'assets/desk.css?v=5', 'assets/desk.css?v=6', 'assets/spice.js',
  'assets/med-resurrection.svg', 'assets/slide-case.js?v=4', 'assets/nyc.css', 'assets/nyc-wrap.jpg',
  'fonts/instrument-serif-latin-400-normal.woff2', 'fonts/instrument-serif-latin-400-italic.woff2',
  'fonts/source-serif-4-latin-standard-normal.woff2', 'fonts/inter-latin-wght-normal.woff2',
  'fonts/geist-mono-latin-wght-normal.woff2',
  'fonts/newsreader-latin-wght-normal.woff2', 'fonts/jetbrains-mono-latin-wght-normal.woff2',
  'fonts/newsreader-LICENSE.txt', 'fonts/jetbrains-mono-LICENSE.txt'
];
// Only cache legacy dependencies declared by an older page's own script tags.
const legacyScripts = new Map([
  ['cdn.tailwindcss.com', '/3.4.17'],
  ['unpkg.com', '/lucide@0.460.0/dist/umd/lucide.min.js']
]);
const HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', ...legacyScripts.keys()];

const inScope = (url) => url.href.startsWith(registration.scope);
const isAsset = (url) => HOSTS.includes(url.hostname) || (inScope(url) && !isPage(url) && !url.pathname.endsWith('/sw.js'));
// sync.js and the map's data go with the pages: a saved copy older than the page calling it would break.
const isPage = (url) => inScope(url) && /(\/|\.html|\/sync\.js|\/brain\/[\w-]+\.(?:js|css)|\/assets\/(?:(?:study|typography)\.css|(?:reading|notation)\.js))$/.test(url.pathname);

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
      ...STATIC.map((path) => keep(new URL(path, registration.scope).href, null, true))
    ]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Other projects share this origin and its caches, so only old ones of ours are removed.
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('mbbs-') && n !== PAGES && n !== ASSETS).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const urls = event.data && Array.isArray(event.data.keep) ? event.data.keep : [];
  const pages = event.data && Array.isArray(event.data.save) ? event.data.save : [];
  event.waitUntil(Promise.allSettled([
    ...urls.filter((u) => /^https?:/.test(u) && isAsset(new URL(u))).map((u) => keep(u).then((response) => letters(u, response))),
    save(pages.length ? [...new Set([...STUDY_TOOLS, ...pages])] : [])
  ]));
});

// Save whole pages, with their fonts, before they are opened. An unchanged page costs only a short check.
async function save(paths) {
  const cache = await caches.open(PAGES);
  // One at a time, to go easy on a phone connection.
  for (const path of paths) {
    const url = new URL(path, registration.scope);
    if (!isPage(url)) continue;
    try {
      const response = await fetch(url.href, { cache: 'no-cache' });
      if (!response.ok) continue;
      await cache.put(pageKey(url), response.clone());
      if (!url.pathname.endsWith('.html')) continue;
      const html = await response.text();
      for (const [, src] of html.matchAll(/<script\b[^>]*?\ssrc=["'](https:\/\/[^"']+)["']/gi)) {
        const library = new URL(src);
        if (legacyScripts.get(library.host) === library.pathname && !library.search && !library.username && !library.password) {
          await keep(library.href).catch(() => {});
        }
      }
      const sheets = html.matchAll(/href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)"/g);
      for (const [, href] of sheets) {
        const sheet = href.replace(/&amp;/g, '&');
        await letters(sheet, await keep(sheet));
      }
    } catch (error) { /* no connection: the copy already saved stays */ }
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (inScope(url) && (request.mode === 'navigate' || isPage(url))) event.respondWith(page(event, url));
  else if (isAsset(url)) event.respondWith(asset(event, url));
});

async function page(event, url) {
  const cache = await caches.open(PAGES), key = pageKey(url);
  // no-cache asks the server whether the page changed instead of trusting the browser's own copy.
  const live = fetch(event.request, { cache: 'no-cache' }).then(async (response) => {
    if (response.ok) await cache.put(key, response.clone());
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
  if (!saved) {
    const response = await keep(url.href, event.request);
    event.waitUntil(letters(url.href, response.clone()).catch(() => {}));
    return response;
  }
  // Our own files keep their names, so look for a newer one for next time.
  if (inScope(url)) event.waitUntil(keep(url.href, null, true).catch(() => {}));
  return saved;
}

// Fetch and save. Tailwind's host refuses CORS, so its copy is saved unread ("opaque").
async function keep(href, request, again) {
  const cache = await caches.open(ASSETS);
  if (!again) { const saved = await cache.match(href); if (saved) return saved; }
  let response;
  try { response = await fetch(href, { mode: 'cors', credentials: 'omit', cache: again ? 'no-cache' : 'default' }); } catch (error) {
    response = await fetch(request || href, { mode: 'no-cors', credentials: 'omit' });
  }
  if (response.ok || response.type === 'opaque') await cache.put(href, response.clone());
  return response;
}

// A Google Fonts stylesheet only names its files. Save the Latin ones with it, or text falls back offline.
async function letters(href, response) {
  if (new URL(href).hostname !== 'fonts.googleapis.com' || !response.ok) return;
  const css = await response.text();
  const files = [...css.matchAll(/\/\* latin \*\/[^}]*?url\((https:[^)]+\.woff2)\)/g)].map((m) => m[1]);
  await Promise.allSettled([...new Set(files)].map((file) => keep(file)));
}

function offline() {
  return new Response(`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Not saved yet</title>
<style>:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-content:center;padding:32px;background:#F6ECDA;color:#1D150D;font:400 17px/1.6 system-ui,sans-serif}h1{margin:0;font:400 34px/1.15 Georgia,serif}p{max-width:44ch}a{color:inherit}@media(prefers-color-scheme:dark){body{background:#0A0A0C;color:#F4F3EE}}</style>
<h1>This page is not on this device yet.</h1><p>You are offline. Pages you have opened before still work. Open this one once with a connection and it will be saved.</p><p><a href="${HOME}">Back to the shelf</a></p></html>`,
  { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
