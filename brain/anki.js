/* Study from IndexedDB. A Drive-backed pack keeps an index locally and
   caches original illustrations as they are needed. */
(() => {
  'use strict';
  const chapter = document.currentScript.dataset.chapter;
  const nativeReader = document.currentScript.hasAttribute('data-native-reader');
  const mapPage = document.currentScript.hasAttribute('data-qbmap');
  const matcherURL = new URL('ankimatch.js', document.currentScript.src).href;
  // The hub loads type up front. Other pages may import it via study.css.
  if(mapPage)document.documentElement.dataset.study='qbmap';
  if(!chapter && !document.querySelector('link[href$="assets/study.css"],link[href$="assets/typography.css"]')){
    const type=document.createElement('link');
    type.rel='stylesheet';
    type.href=new URL('../assets/typography.css',matcherURL).href;
    document.head.append(type);
  }
  if (chapter) {
    // Local patient encounters run without a card pack, also in the native reader.
    const cases = document.createElement('script');
    cases.src = new URL('encounters.js',matcherURL).href;
    cases.dataset.chapter = chapter;
    document.head.append(cases);
    // Keep the full sheet and its print action intact. Only the personal
    // sheet loads the question bank, after the reader chooses to open it.
    const sheetTarget = nativeReader ? '#deck' :
      '#b-print,button#print,#p-print button[onclick*="print"],button[data-print],button[data-act="print"]';
    if (chapter === 'resp_pharma' && new URLSearchParams(location.search).has('revision')) {
      document.querySelector('#practiceTabs button[data-room="8"]')?.click();
    }
    function linkSheet() {
      for (const control of document.querySelectorAll(sheetTarget)) {
        if (control.nextElementSibling?.hasAttribute('data-personal-sheet')) continue;
        const link = document.createElement('a');
        link.dataset.personalSheet = '';
        link.className = nativeReader ? 'btn' : 'pill';
        link.textContent = 'Last-night revision';
        const target = new URL('../revision.html', matcherURL);
        target.searchParams.set('chapter', chapter);
        if (control.closest('#export')) target.searchParams.set('from','export');
        if (control.closest('#p-print')) target.searchParams.set('from','print');
        if (control.closest('#practiceBody')) target.searchParams.set('from','practice');
        if (control.hasAttribute('data-print')) target.searchParams.set('from','night');
        link.href = target.href;
        link.addEventListener('click', event => {
          if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          if (['export','print','practice'].includes(target.searchParams.get('from'))) return;
          const token = Date.now().toString(36);
          const place = window.readingResume?.remember(token);
          const m = place?.m || Number(control.closest('.mod')?.id.slice(1)) || Number(location.hash.match(/^#m(\d+)/)?.[1]);
          if (m) target.searchParams.set('from', m);
          if (place) target.searchParams.set('resume', token);
          link.href = target.href;
        });
        control.after(link);
      }
    }
    linkSheet();
    if (nativeReader && document.getElementById('deck')) {
      const rx = document.createElement('a');
      rx.className = 'btn';
      rx.textContent = 'Prescription practice';
      const target = new URL('../tools/prescription.html',matcherURL);
      target.searchParams.set('chapter',chapter);
      rx.href = target.href;
      rx.addEventListener('click',()=>{
        target.searchParams.set('reading',new URL(document.getElementById('bank').href).searchParams.get('module') || '');
        rx.href = target.href;
      });
      document.getElementById('deck').after(rx);
    }
    for (const holder of document.querySelectorAll('#p-cheat,#practiceBody,#p-review')) {
      new MutationObserver(linkSheet).observe(holder, {childList:true});
    }
  }
  if (!nativeReader) {
    const notation=document.createElement('script');
    notation.src=new URL('../assets/notation.js',matcherURL).href;
    document.head.append(notation);
  }
  const resume=document.createElement('script');
  resume.src=new URL('resume.js',matcherURL).href;
  if(chapter) resume.dataset.chapter=chapter;
  else if(new URLSearchParams(location.search).has('backread')) document.head.append(resume);
  // Every chapter already includes this deferred entry point. Reading
  // controls are independent of pack loading and IndexedDB availability.
  // Physiology already has its own outline, keyboard handling and search.
  if (chapter && !nativeReader) {
    document.documentElement.dataset.study='chapter';
    const sheet=document.createElement('link'), reading=document.createElement('script');
    sheet.rel='stylesheet';
    sheet.href=new URL('../assets/study.css',matcherURL).href;
    reading.src=new URL('../assets/reading.js',matcherURL).href;
    const diagrams=document.createElement('script');
    diagrams.src=new URL('../assets/diagrams.js',matcherURL).href;
    diagrams.dataset.chapter=chapter;
    const notebook=document.createElement('script');
    notebook.src=new URL('notebook.js',matcherURL).href;
    notebook.dataset.chapter=chapter;
    // Some early chapters predate the deferred sync include. Install it
    // once before the notebook reads or validates any progress records.
    reading.addEventListener('load',()=>{
      if (window.hubSync || document.querySelector('script[src*="sync.js"]')) {
        document.head.append(resume,notebook);
        return;
      }
      const sync=document.createElement('script');
      sync.src=new URL('../sync.js',matcherURL).href;
      sync.onload=()=>document.head.append(resume,notebook);
      document.head.append(sync);
    },{once:true});
    const search=document.createElement('script');
    search.src=new URL('search.js',matcherURL).href;
    search.dataset.chapter=chapter;
    const speech=document.createElement('script');
    speech.src=new URL('pronounce.js',matcherURL).href;
    const preview=document.createElement('script');
    preview.src=new URL('chapter-preview.js',matcherURL).href;
    const dictionary=document.createElement('script');
    dictionary.src=new URL('dictionary.js',matcherURL).href;
    dictionary.dataset.chapter=chapter;
    const viva=document.createElement('script');
    viva.src=new URL('viva.js',matcherURL).href;
    document.head.append(sheet,reading,diagrams,search,speech,preview,dictionary,viva);
  }
  const dailyHub = document.getElementById('daily-review');
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const element = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const button = (label, action, cls) => {
    const el = element('button', label, cls);
    el.type = 'button';
    el.onclick = action;
    return el;
  };
  function check(ok, reason = 'Invalid or incomplete AnKing pack.') {
    if (!ok) throw new Error(reason);
  }

  // A pack is a seekable Python ZIP. The central directory fits in memory even
  // when the media don't. Read media as Blob slices, including ZIP64 offsets.
  async function openZip(file) {
    const bytes = async (at, length) => {
      check(at >= 0 && at + length <= file.size);
      return new DataView(await file.slice(at, at + length).arrayBuffer());
    };
    const u16 = (d, i) => d.getUint16(i, true);
    const u32 = (d, i) => d.getUint32(i, true);
    const u64 = (d, i) => Number(d.getBigUint64(i, true));
    const end = await bytes(file.size - 22, 22);
    check(u32(end, 0) === 0x06054b50, 'Select a .mbbs file made by the AnKing packer.');
    let length = u32(end, 12), start = u32(end, 16);
    if (start === 0xffffffff || length === 0xffffffff || u16(end, 10) === 65535) {
      const locator = await bytes(file.size - 42, 20);
      check(u32(locator, 0) === 0x07064b50);
      const large = await bytes(u64(locator, 8), 56);
      check(u32(large, 0) === 0x06064b50);
      length = u64(large, 40);
      start = u64(large, 48);
    }
    check(length <= 64 * 1024 * 1024);
    const directory = await bytes(start, length), decoder = new TextDecoder('utf-8', { fatal: true });
    const records = [];
    for (let p = 0; p < length;) {
      check(u32(directory, p) === 0x02014b50 && !(u16(directory, p + 8) & 9));
      const n = u16(directory, p + 28), extra = u16(directory, p + 30);
      const name = decoder.decode(new Uint8Array(directory.buffer, p + 46, n));
      let size = u32(directory, p + 24), packed = u32(directory, p + 20), offset = u32(directory, p + 42);
      for (let k = p + 46 + n; k < p + 46 + n + extra; k += 4 + u16(directory, k + 2)) {
        if (u16(directory, k) !== 1) continue;
        let z = k + 4;
        if (size === 0xffffffff) { size = u64(directory, z); z += 8; }
        if (packed === 0xffffffff) { packed = u64(directory, z); z += 8; }
        if (offset === 0xffffffff) offset = u64(directory, z);
      }
      records.push({ name, n, offset, packed, size, method: u16(directory, p + 10) });
      p += 46 + n + extra + u16(directory, p + 32);
    }
    const files = new Map(), media = new Map();
    const types = { webp: 'webp', png: 'png', jpg: 'jpeg', jpeg: 'jpeg', gif: 'gif', svg: 'svg+xml', avif: 'avif', bmp: 'bmp' };
    records.sort((a, b) => a.offset - b.offset);
    for (const [i, entry] of records.entries()) {
      const { name, n, offset, packed, size, method } = entry;
      // The writer appends each new local header immediately after the data.
      const stop = records[i + 1]?.offset ?? start, at = stop - packed;
      check(at >= offset + 30 + n && at <= offset + 30 + n + 65535);
      if (name.startsWith('media/')) {
        const key = name.slice(6);
        check(method === 0 && size === packed && !media.has(key) && !/[/\\]/.test(key));
        const type = types[key.split('.').pop().toLowerCase()];
        media.set(key, {at, stop, type:type ? 'image/' + type : 'application/octet-stream'});
      } else {
        check(method === 8 && size < 512 * 1024 * 1024 && !files.has(name));
        files.set(name, { data: file.slice(at, stop), size });
      }
    }
    async function json(name) {
      const entry = files.get(name + '.json');
      check(entry);
      let inflater;
      try { inflater = new DecompressionStream('deflate-raw'); }
      catch { throw new Error('This browser needs an update to open ZIP files offline.'); }
      const stream = entry.data.stream().pipeThrough(inflater);
      const buf = await new Response(stream).arrayBuffer();
      check(buf.byteLength === entry.size);
      return JSON.parse(decoder.decode(buf));
    }
    const manifest = await json('manifest');
    check(manifest.version === 1 && manifest.images === media.size &&
      ['cards', 'concepts', 'chapters', 'unsorted'].every(k => Number.isSafeInteger(manifest[k]) && manifest[k] >= 0));
    const cards = await json('cards');
    check(Array.isArray(cards) && cards.length > 0 && cards.length === manifest.cards);
    for (const [i, card] of cards.entries()) {
      check(card.id === i && Number.isInteger(card.cloze) && typeof card.fields.Text === 'string'
        && Object.values(card.fields).every(v => typeof v === 'string')
        && typeof card.topic === 'string' && typeof card.chapter === 'string'
        && Array.isArray(card.tags) && card.tags.every(t => typeof t === 'string'));
    }
    const chapters = await json('by_chapter'), names = await json('by_name');
    for (const index of [chapters, names]) {
      check(index && typeof index === 'object' && !Array.isArray(index));
      for (const ids of Object.values(index)) {
        check(Array.isArray(ids) && ids.every(i => Number.isInteger(i) && i >= 0 && i < cards.length));
      }
    }
    check(chapters.unsorted?.length === manifest.unsorted && Object.keys(names).length === manifest.concepts);
    const linked = new Set();
    for (const [id, ids] of Object.entries(chapters)) {
      for (const i of ids) {
        check(cards[i].chapter === id && !linked.has(i));
        linked.add(i);
      }
    }
    check(linked.size === cards.length);
    const decks=manifest.decks ? await json('decks') : {};
    if (manifest.decks) {
      check(Object.keys(decks).length===manifest.decks);
      const members=new Set(), sources=new Set();
      for (const [did,deck] of Object.entries(decks)) {
        check(/^\d+$/.test(did) && typeof deck.name==='string' && Array.isArray(deck.ids));
        for (const id of deck.ids) {
          const c=cards[id];
          check(Number.isInteger(id) && c?.deck===did && typeof c.source==='string' && !sources.has(c.source));
          members.add(id);
          sources.add(c.source);
        }
      }
      for (const id of manifest.retired || []) {
        check(Number.isInteger(id) && cards[id]?.retired===true && !members.has(id));
        members.add(id);
      }
      check(members.size===cards.length);
    }
    if (manifest.identity) {
      const {identity,parent}=manifest;
      for (const ancestor of [identity,parent]) {
        check(typeof ancestor?.built==='string' && ancestor.built && Number.isInteger(ancestor.cards) &&
          ancestor.cards>0 && ancestor.cards<=cards.length);
      }
      check(identity.cards<=parent.cards);
      for (const [id,r] of Object.entries(manifest.reviews || {})) {
        check(/^\d+$/.test(id) && +id<cards.length && [r.due,r.ivl,r.reps,r.lapses,r.at].every(Number.isSafeInteger));
      }
    }
    return { manifest, cards, chapters, names, media, decks, file };
  }

  const DB = 'MBBS_ANKING_V1';
  let database, pack, channel;
  const stores = ['info', 'cards', 'media'];
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => stores.forEach(key => req.result.createObjectStore(key));
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
  }
  function read(store, key) {
    return new Promise((resolve, reject) => {
      const req = database.transaction(store).objectStore(store).get(key);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
  }
  // Store a single local archive, with an offset per illustration. This avoids
  // copying thousands of multi-GB parent File objects in one transaction.
  async function illustration(key) {
    const current=pack, entry=await read('media',key);
    if (!entry || current!==pack || entry instanceof Blob) return entry;
    if (current.drive) {
      const bytes=await window.hubSync.driveImage(current.drive,entry.at,entry.stop);
      const image=new Blob([bytes],{type:entry.type});
      // A second tab may have replaced the pack while the image loaded.
      if(current===pack) {
        const tx=database.transaction(['info','media'],'readwrite');
        const req=tx.objectStore('info').get('pack');
        req.onsuccess=()=>{
          if(req.result?.drive?.id===current.drive.id)tx.objectStore('media').put(image,key);
        };
      }
      return image;
    }
    const file=await (current.archive ||= read('media',0));
    return file?.slice(entry.at, entry.stop, entry.type);
  }
  // One atomic transaction keeps the previous pack usable on quota or IO errors.
  function replace(data,guard) {
    return new Promise((resolve, reject) => {
      const tx = database.transaction(stores, 'readwrite');
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || new Error('Storage update cancelled.'));
      try {
        for (const key of stores) tx.objectStore(key).clear();
        if (!data) return;
        const { manifest, cards, names, chapters, media, decks, file } = data;
        tx.objectStore('info').put({ manifest, chapters, names, decks, drive:file.drive }, 'pack');
        const cardStore = tx.objectStore('cards'), imageStore = tx.objectStore('media');
        cards.forEach(card => cardStore.put(card, card.id));
        if (media.size && !file.drive) imageStore.put(file,0);
        media.forEach((entry, name) => imageStore.put(entry, name));
        if(guard) {
          const last=tx.objectStore('info').getKey('pack');
          last.onsuccess=()=>{try{guard();}catch{tx.abort();}};
        }
      } catch (error) { tx.abort(); reject(error); }
    });
  }

  // Keep the original card numbers reserved for old schedules and deck pins.
  // A pack saved before tutorial removal is filtered without rewriting its media.
  function studyOnly(info) {
    const retired=info.retired=new Set(info.manifest.retired || []);
    for (const [key,d] of Object.entries(info.decks || {})) {
      if (!/(?:^|::)(?:instructions|getting started(?: with anki)?)(?:$|::)/i.test(d.name.trim())) continue;
      for (const id of d.ids) retired.add(id);
      delete info.decks[key];
    }
    info.count=info.manifest.cards-retired.size;
    if (retired.size) {
      for (const index of [info.chapters,info.names]) {
        for (const [key,ids] of Object.entries(index)) index[key]=ids.filter(id=>!retired.has(id));
      }
    }
    return info;
  }

  // Older packs have only coarse chapter assignments. Build the module
  // index once on device in bounded batches, without touching the schedule.
  async function matchPack(info, questions = !!related || mapPage) {
    await dependency('ankimatch.js','ankingMatcher');
    // New registry entries and module titles must also invalidate a cached index.
    if (!window.BRAIN) await dependency('graph.js','BRAIN').catch(()=>{});
    const syllabus=window.ankingMatcher.outline(window.BRAIN);
    const version = window.ankingMatcher.version + ':' + JSON.stringify(syllabus) + ':' + [...info.retired].join(',');
    const bank = questions ? (window.MBBS_QBANK?.built || 'local') + ':' + (window.BRAIN?.names?.length || 0) : null;
    const cached = await read('info', 'modules');
    if (cached && cached.version === version && cached.built === info.manifest.built &&
        (!bank || cached.bank === bank)) return cached.index;
    const { add, index } = window.ankingMatcher(info.names || {}, bank ? window.BRAIN?.names : [], syllabus, info.decks);
    let count = 0;
    while (count < info.manifest.cards) {
      const batch = await new Promise((resolve, reject) => {
        const store = database.transaction('cards').objectStore('cards');
        const request = store.getAll(IDBKeyRange.lowerBound(count), 250);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      check(batch.length);
      for (const card of batch) {
        check(card.id === count++);
        if (!info.retired.has(card.id)) add(card);
      }
    }
    // Another tab may have changed packs while this tab was reading.
    const tx = database.transaction('info', 'readwrite');
    const store = tx.objectStore('info');
    const current = store.get('pack');
    current.onsuccess = () => {
      if (current.result?.manifest.built === info.manifest.built)
        store.put({ version, bank, built: info.manifest.built, index }, 'modules');
    };
    return index;
  }

  const style = element('style');
  style.textContent = `
    [data-anki-name][hidden], .ak [hidden], [data-ak-off] {display:none!important}
    .ak {
      --ak-bg:#fbfaf6; --ak-fg:#191a17; --ak-muted:#55564f; --ak-line:#18181125;
      --ak-mark:#08675f; --ak-tint:#0f766e12;
      color:var(--ak-fg); background:var(--ak-bg); font:400 16px/1.6 Inter,system-ui,sans-serif;
      text-align:left; letter-spacing:normal; text-transform:none; overflow-wrap:anywhere; box-sizing:border-box;
    }
    [data-theme=dark] .ak {--ak-bg:#19191c; --ak-fg:#f4f3ee; --ak-muted:#c0c0b8; --ak-line:#ffffff30; --ak-mark:#5ce0cb; --ak-tint:#2dd4bf17}
    html[data-theme=arrakis] :is(dialog.ak,.ak) {
      --ak-bg:var(--rd-paper);--ak-fg:var(--rd-fg);--ak-muted:var(--rd-dim);--ak-line:var(--rd-line);
      --ak-mark:var(--positive);--ak-tint:color-mix(in srgb,var(--ak-mark) 10%,var(--ak-bg));
    }
    dialog.ak {margin:auto; width:min(760px,calc(100% - 24px)); max-width:none; max-height:90vh; max-height:90dvh;
      color:var(--ak-fg); background:var(--ak-bg); padding:0 24px 28px; border:var(--tool-frame,0); border-radius:var(--tool-panel,22px); box-shadow:var(--tool-shadow,0 20px 70px #0003); overflow:auto}
    dialog.ak:not([open]) {display:none}
    dialog.ak::backdrop {background:var(--tool-backdrop,#08090b75)}
    .ak .ak-head {position:sticky; top:0; z-index:2; padding:12px 0; gap:12px; flex-wrap:nowrap;
      background:var(--ak-bg); border-bottom:1px solid var(--ak-line); justify-content:space-between}
    .ak .ak-title {font:400 clamp(24px,4vw,34px)/1.15 Newsreader,Georgia,serif; margin:0; color:inherit; letter-spacing:-.03em}
    .ak .ak-row {display:flex; flex-wrap:wrap; align-items:center; gap:8px}
    .ak button,.ak summary {
      min-width:44px; min-height:44px; padding:8px 15px; color:inherit; background:transparent;
      border:1px solid var(--ak-line); border-radius:var(--tool-control,28px); font:500 14px/1.4 Inter,system-ui,sans-serif;
      cursor:pointer; text-transform:none; letter-spacing:normal; white-space:normal; overflow-wrap:anywhere
    }
    .ak button:disabled {opacity:.5; cursor:default}
    .ak button:focus-visible,.ak summary:focus-visible {outline:3px solid var(--ak-mark); outline-offset:2px}
    .ak button[aria-pressed=true],.ak .ak-main {color:var(--ak-bg); background:var(--ak-fg)}
    html[data-theme=arrakis] .ak button[aria-pressed=true] {color:var(--rd-canvas);background:var(--crimson)}
    html[data-theme=arrakis] .ak input::placeholder {color:var(--ak-muted);opacity:1}
    .ak p {font:inherit; color:inherit; margin:16px 0}
    .ak .ak-meta {font:400 13px/1.6 "JetBrains Mono",Consolas,monospace; color:var(--ak-muted); margin:16px 0}
    .ak .ak-deck {font:400 clamp(18px,2.4vw,23px)/1.65 Inter,system-ui,sans-serif; padding:18px 0 26px; color:var(--ak-fg)}
    .ak .ak-cloze {border:0; background:var(--ak-tint); color:var(--ak-mark); border-radius:var(--tool-field,8px); font-size:inherit; font-weight:600; padding:4px 10px; max-width:100%}
    .ak .ak-answer {color:var(--ak-mark); font-weight:650}
    .ak img {display:block; width:auto; max-width:100%; height:auto; margin:14px auto; border-radius:var(--tool-field,8px)}
    .ak details {margin:12px 0 0; padding:0; background:none; border:0; border-top:1px solid var(--ak-line); border-radius:0}
    .ak summary {display:list-item; padding:12px 2px; border:0; border-radius:var(--tool-control,4px); color:var(--ak-mark)}
    .ak .ak-filters {max-height:190px; overflow:auto; padding:4px}
    .ak .ak-tabs {padding:8px 0; margin-bottom:12px}
    .ak.ak-inline {padding:18px; border-radius:var(--tool-panel,20px); background:var(--rd-soft,var(--glass-elevated,var(--ak-bg)))}
    .ak .ak-nav {margin:0 0 14px}
    .ak .ak-plan {margin:22px 0; display:grid; gap:16px}
    .ak .ak-plan .ak-meta {display:block; margin:0 0 6px}
    .ak .ak-plan label {min-width:0}
    .ak select {display:block; width:100%; min-height:48px; padding:8px 10px; font:inherit;
      border:1px solid var(--ak-line); border-radius:var(--tool-field,8px); color:var(--ak-fg); background:var(--ak-bg)}
    .ak select:focus-visible {outline:3px solid var(--ak-mark); outline-offset:2px}
    .ak .ak-caps button {min-width:62px}
    html[data-theme=arrakis] .ak .ak-caps button {border-radius:var(--tool-control)}
    .ak .ak-review {position:sticky; bottom:0; padding:12px 0; background:var(--ak-bg); border-top:1px solid var(--ak-line)}
    .ak .ak-review .ak-meta {margin:8px 0 0; text-align:center}
    .ak .ak-review > button {width:100%}
    .ak .ak-ratings {display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px}
    .ak .ak-ratings button {padding:8px 2px; border-radius:var(--tool-control,10px)}
    .ak .ak-ratings small {display:block; margin-top:3px}
    .ak .ak-meta + .ak-ratings {margin-top:12px}
    .ak .ak-ratings button:last-child {background:var(--ak-tint); border-color:var(--ak-mark)}
    .ak .ak-deck,.ak .ak-extra {overflow-x:auto;line-height:1.75;max-width:68ch}
    .ak .ak-deck {padding:24px 0;font-size:clamp(19px,2.2vw,24px);letter-spacing:-.012em}
    .ak .ak-deck > :first-child {margin-top:0}
    .ak .ak-deck > :last-child {margin-bottom:0}
    .ak .ak-deck .ak-answer {border-radius:var(--tool-control,5px);background:var(--ak-tint);padding:0 .15em;box-decoration-break:clone}
    .ak .ak-review {padding-bottom:max(12px,env(safe-area-inset-bottom))}
    .ak .ak-ratings button {min-height:60px;font-weight:600;font-variant-numeric:tabular-nums}
    .ak .ak-ratings small {font-weight:400}
    .ak .ak-ratings button:first-child {border-style:dashed}
    .ak .ak-row.ak-nav {padding-block:10px}
    .ak .ak-row.ak-nav button {flex:1 1 auto}
    .ak .ak-deck img {display:block;margin:16px auto}
    @media(prefers-reduced-motion:no-preference){
      .ak button {transition:background-color 180ms var(--ease,ease),border-color 180ms var(--ease,ease)}
      .ak button:enabled:active {scale:.98}
      .ak .ak-answer {animation:ak-answer-in 180ms var(--ease,cubic-bezier(.22,1,.36,1))}
      @keyframes ak-answer-in {from {opacity:.45}}
    }
    @media(max-width:420px){.ak .ak-ratings:has(button:nth-child(4)){grid-template-columns:repeat(2,minmax(0,1fr))!important}}
    .ak .ak-extra {font-size:16px; padding:6px 0 12px}
    .ak.ak-switch {background:none; margin:12px 0}
    .ak.ak-module {display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin:24px 0 12px; padding:14px 0; border-top:1px solid var(--ak-line); background:transparent; color:inherit}
    .ak.ak-module .ak-meta {margin:0; flex:1 1 155px; color:inherit}
    .ak.ak-count {display:block; background:transparent; color:inherit; margin:6px 0 12px; font:400 13px/1.6 "JetBrains Mono",monospace}
    .ak.ak-count[hidden], .ak.ak-inline[hidden] {display:none!important}
    .ak .ak-plan select {box-sizing:border-box; min-width:0; max-width:100%}
    .ak .ak-plan {grid-template-columns:minmax(0,1fr)}
    .ak.ak-switch ~ #p-cards {scroll-margin-top:170px}
    .ak-fallback {position:fixed; right:16px; bottom:72px; z-index:30; border-radius:var(--tool-control,30px); box-shadow:var(--tool-shadow,0 4px 20px #0002)}
    @media(max-width:580px) {dialog.ak {padding:0 15px 18px} .ak button {padding-inline:12px} .ak.ak-inline {padding:12px}}
    @media print {.ak,[data-anki-settings],[data-anki-name] {display:none!important}}
  `;
  document.head.append(style);
  const modal = element('dialog', undefined, 'ak');
  const head = element('div', undefined, 'ak-row ak-head');
  const title = element('h2', 'AnKing', 'ak-title');
  title.id = 'ak-title';
  modal.setAttribute('aria-labelledby', title.id);
  const content = element('div');
  head.append(title, button('Close', () => modal.close()));
  modal.append(head, content);
  document.body.append(modal);

  // Never attach imported markup to the document. Rebuild allowed formatting
  // from an inert template, dropping links, styles, scripts and remote assets.
  const allowed = new Set('B STRONG I EM U S SUB SUP DIV P BR HR UL OL LI SPAN MARK TABLE THEAD TBODY TR TD TH'.split(' '));
  const drawers = ['Extra', 'First Aid', 'Sketchy', 'Pathoma', 'Boards and Beyond', 'Pixorize'];
  function clozes(text, selected, revealed) {
    let cursor = 0;
    const start = /\{\{c(\d+)::/iy;
    function parse(depth) {
      let result = '', hint = '', inHint = false;
      while (cursor < text.length) {
        if (depth && text.startsWith('}}', cursor)) { cursor += 2; break; }
        if (depth && !inHint && text.startsWith('::', cursor)) { cursor += 2; inHint = true; continue; }
        start.lastIndex = cursor;
        const match = depth < 30 && start.exec(text);
        let value;
        if (match) {
          cursor = start.lastIndex;
          const parts = parse(depth + 1);
          value = Number(match[1]) !== selected ? parts.result : revealed
            ? '<ak-answer>' + parts.result + '</ak-answer>'
            : '<ak-hole>[' + (parts.hint || '…') + ']</ak-hole>';
        } else value = text[cursor++];
        if (inHint) hint += value;
        else result += value;
      }
      return { result, hint };
    }
    return parse(0).result;
  }

  const SRS = 'mbbs_anking_srs_v1';
  const fsDay = d => Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()) / 86400000);
  const today = () => fsDay(new Date());
  function storedSchedule() {
    const data = JSON.parse(localStorage.getItem(SRS) || '{}');
    check(data && typeof data === 'object' && !Array.isArray(data), 'Cannot read the review schedule.');
    return data;
  }
  function legacySchedule() {
    // A website reset also suppresses the imported defaults on future restores.
    const result={...(!dailyRead().reset && pack?.manifest.reviews), ...storedSchedule()};
    for (const id of pack?.retired || []) delete result[id];
    return result;
  }
  let fs;
  function schedule() {
    const base = legacySchedule();
    const result=fs && pack ? fs.overlay(base,fs.rows(dailyRead(),packStamp())) : base;
    for (const id of pack?.retired || []) delete result[id];
    return result;
  }
  function adaptive(data = dailyRead()) { return fs && fs.prefs(data)[1]; }
  function policy(data = dailyRead()) {
    const records = fs.rows(data,packStamp()), day = today();
    return {
      records, enabled:adaptive(data),
      allow:fs.gate(pack.siblings,records,day,adaptive(data) && fs.prefs(data)[7]),
      progress:(p,c) => fs.mistake(p,c,records,day)
    };
  }
  const DAILY = 'mbbs_anking_daily_v1';
  const identity = manifest => manifest.identity || manifest;
  const packStamp = () => {
    const {built,cards}=identity(pack.manifest);
    return String(built).replace(/[^a-zA-Z0-9]/g, '') + '-' + cards;
  };
  const dailyRead = () => {
    const data=JSON.parse(localStorage.getItem(DAILY) || '{}'), saved=data.session;
    if (pack?.retired.size && saved?.[1]===packStamp()) {
      const [time,key,items,pos,face,retries,elapsed]=saved;
      const keep=id=>!pack.retired.has(id);
      const ids=items.map(item=>item[0]).concat(retries);
      const next=ids.slice(0,pos).filter(keep).length;
      data.session=next<ids.filter(keep).length ?
        [time,key,items.filter(item=>keep(item[0])),next,keep(ids[pos])?face:0,retries.filter(keep),elapsed] : [time];
    }
    return data;
  };
  const stamp = row => Math.max(Date.now(), (row?.[0] || 0) + 1);
  function dailyWrite(change) {
    const data = dailyRead();
    change(data);
    localStorage.setItem(DAILY, JSON.stringify(data));
    dispatchEvent(new Event('anking:review'));
  }
  // Detailed events stay in a separate local database. Replacing an AnKing
  // pack never erases analytics, and a failed log write cannot undo a rating.
  let historyDB, logFailed=false;
  function historyStore() {
    if (!historyDB) historyDB=new Promise((resolve,reject)=>{
      const req=indexedDB.open('MBBS_ANKING_ANALYTICS_V1',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('events',{autoIncrement:true});
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
    return historyDB;
  }
  async function logEvents(events) {
    if (!events.length) return;
    try {
      const db=await historyStore();
      const tx=db.transaction('events','readwrite');
      tx.onabort=()=>{logFailed=true;};
      for(const [event,key] of events) tx.objectStore('events').put(event,key);
    } catch { logFailed=true; }
  }
  async function historyEvents() {
    const db=await historyStore();
    const rows=await new Promise((resolve,reject)=>{
      const req=db.transaction('events').objectStore('events').getAll();
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
    // Review events remain private on this device. Preserve QBank outcomes.
    const reset=dailyRead().reset?.[0];
    return {rows:reset?rows.filter(e=>e.ref || e.reset===reset):rows,logFailed};
  }
  // Called only for locked Tutor answers or submitted exam blocks. Do not
  // retain question text, answer positions or skipped questions.
  window.ankingOutcomes=(entries,run)=>{
    const day=today();
    logEvents(entries.filter(([q,i])=>Number.isInteger(i) && q.o[i]).map(([q,i])=>{
      const ref=q.chapter.id+'/'+q.id;
      return [{ref,day,correct:i===q.a,edition:window.mbbsMistakes.edition(q)},run+'/'+ref];
    }));
  };
  function activity(data, grade, fresh, tested, retry, elapsed) {
    let device = localStorage.getItem('hubsync_activity_id');
    if (!device) {
      device = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
      localStorage.setItem('hubsync_activity_id', device);
    }
    // Timestamp, ratings, recalled, tested, new, reviews, timed ms, samples.
    const key = 'd/' + today() + '/' + device;
    const r = data[key] ||= [0,0,0,0,0,0,0,0];
    r[0] = stamp(r);
    r[1]++;
    if (!retry) {
      if (tested) { r[2] += Number(grade !== 0); r[3]++; }
      r[fresh ? 4 : 5]++;
    }
    if (elapsed >= 500 && elapsed <= 120000) { r[6] += Math.round(elapsed); r[7]++; }
    return device;
  }
  function intervals(row) {
    const last = row?.ivl || 0;
    const good = [1, 3, 7, 16, 35, 75].find(n => n > last) || Math.round(last * 2.1);
    const easy = [4, 10, 25, 60].find(n => n > good) || Math.round(last * 2.4);
    return [1, good, Math.max(good + 1, easy)];
  }
  function record(id, grade) {
    // Re-read before every write in case another tab or sync advanced a card.
    const data = storedSchedule(), prev = data[id] || (!dailyRead().reset && pack?.manifest.reviews?.[id]);
    const ivl = intervals(prev)[grade];
    data[id] = { due: today() + ivl, ivl, reps: (prev?.reps || 0) + 1,
      lapses: (prev?.lapses || 0) + Number(grade === 0) };
    localStorage.setItem(SRS, JSON.stringify(data));
    dispatchEvent(new Event('anking:review'));
  }

  // Use the hub's live chapter registry or the study map's offline copy.
  function linkedChapters() {
    const registry = window.ankingChapters?.() || window.BRAIN?.chapters || [];
    const byId = new Map(registry.map(c => [c.id, c]));
    return Object.keys(pack.chapters).filter(id => id !== 'unsorted').map(id => {
      const c = byId.get(id);
      if (!c) return { id, label: id.replaceAll('_', ' '), active: false };
      let done = c.done;
      if (done === undefined) {
        try {
          const modules = JSON.parse(localStorage.getItem(c.key));
          if (Array.isArray(modules) && (!c.build || localStorage.getItem(c.build[0]) === c.build[1])) done = modules.length;
        } catch { /* only reviewed cards can activate this chapter */ }
      }
      return { id, label: c.code + ' · ' + c.title, active: done > 0 };
    }).sort((a, b) => a.label.localeCompare(b.label));
  }

  let cap = 25;
  const modes = { auto: 'Due first, then new', new: 'New', due: 'Due', learning: 'Learning', reviewed: 'Previously reviewed' };
  function queue(scope, mode, moduleIds, data = schedule()) {
    const day = today(), due = [], unseen = [], seen = new Set();
    const specific = scope === 'module' ? moduleIds : scope.startsWith('deck:') ? pack.decks?.[scope.slice(5)]?.ids
      : scope.startsWith('subject:') ? pack.subjects?.[scope.slice(8)] : scope.startsWith('original:')
      ? pack.original[scope.slice(9)] : null;
    const chapters = specific ? [{ id: scope }] : linkedChapters();
    if (!specific) chapters.push({ id: 'unsorted', active: false });
    for (const { id, active } of chapters) {
      if (scope !== 'due' && scope !== 'all' && scope !== id) continue;
      const ids = specific || pack.chapters[id];
      const introduce = scope !== 'due' || active || (id !== 'unsorted' && ids.some(i => data[i]));
      const fresh = [];
      for (const i of ids) {
        if (seen.has(i)) continue;
        const row = data[i];
        if (row) {
          if (mode === 'new' || (mode === 'learning' && !(row.learning ?? (row.ivl === 1))) ||
              ((mode === 'due' || mode === 'auto') && (row.due > day || row.at > Date.now()))) continue;
          due.push(i);
        } else {
          if (!introduce || (mode !== 'auto' && mode !== 'new')) continue;
          fresh.push(i);
        }
        seen.add(i);
      }
      if (fresh.length) unseen.push(fresh);
    }
    const list = due.sort((a, b) => data[a].due - data[b].due);
    for (let i = 0; unseen.some(group => i < group.length); i++) {
      for (const group of unseen) if (i < group.length) list.push(group[i]);
    }
    return list.filter(policy().allow);
  }

  let teaching, passageIndex;
  // Local reverse links hold chapter paths and passage keys only. The pack
  // replacement transaction clears them along with the other derived indexes.
  function cachePassages(links) {
    const path = location.pathname.match(/([\w-]+\/[\w-]+\.html)$/)?.[1];
    if (!path) return;
    const store = database.transaction('info','readwrite').objectStore('info');
    const request = store.get('pack');
    request.onsuccess = () => {
      if (request.result?.manifest.built === pack?.manifest.built) {
        store.put({path,links}, 'passages/'+chapter);
        passageIndex = null;
      }
    };
  }
  async function passageButton(id, target) {
    const local = teaching?.locate(id);
    if (local) {
      target.append(button('Back to explanation', () => {
        if (modal.open) modal.close();
        local();
      }));
      return;
    }
    passageIndex ||= new Promise(resolve => {
      const request = database.transaction('info').objectStore('info')
        .getAll(IDBKeyRange.bound('passages/','passages/\uffff'));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve([]);
    });
    for (const {path,links} of await passageIndex) {
      const key = links.get(id);
      if (!key || !/^[\w-]+\/[\w-]+\.html$/.test(path)) continue;
      if (!target.isConnected || location.pathname.endsWith('/'+path)) continue;
      target.append(button('Open explanation · '+path.split('/')[1].slice(0,-5).replaceAll('_',' '), () => {
        const reader = document.documentElement.dataset.atlas === 'embedded' ? window.top : window;
        reader.location.href = new URL('../'+path+'#ak-'+encodeURIComponent(key), matcherURL).href;
      }));
      break;
    }
  }

  async function mountTeaching(signal) {
    await dependency('teaching.js','ankingTeaching');
    if (signal.aborted) return;
    teaching = window.ankingTeaching.mount({
      chapter, nativeReader, pack, packStamp, fs, dailyRead, dailyWrite, legacySchedule, policy, stamp,
      today, element, button, read, cachePassages, signal,
      batch(start) {
        return new Promise((resolve,reject) => {
          const request = database.transaction('cards').objectStore('cards').getAll(IDBKeyRange.lowerBound(start),250);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      },
      show(host,ids,rated,context) {
        if (activeReader?.teaching) stopReader();
        reader(host,ids,false,rated,null,null,null,null,context);
      },
      close(host) {
        if (activeReader?.teaching && (!host || host === activeReader.host)) stopReader();
      }
    });
  }

  // All study surfaces commit the same prediction, schedule and analytics event.
  function commitRating(id,grade,elapsed,prediction,{miss,normal,progress},options={}) {
    const state = dailyRead(), {deck,retry=false} = options;
    if (!!prediction !== !!adaptive(state)) throw Error('changed');
    let leech = false;
    const legacy = legacySchedule()[id], key = fs.key(packStamp(),id);
    const saved = state[key];
    const fresh = normal && !legacy && !(saved?.length>1 && prediction);
    const tested = prediction ? prediction.probability != null : normal ? !fresh : progress?.step > 0;
    if (prediction) {
      if (saved?.[0] !== prediction.version || state.fsrs?.[0] !== prediction.config ||
          state.plan?.[0] !== prediction.plan || !prediction.choices[grade]) throw Error('changed');
    } else {
      grade = Math.min(grade,2);
      if (miss) window.mbbsMistakes.rate(miss,grade);
      if (normal) record(id,grade);
    }
    options.advance?.();
    try {
      dailyWrite(data => {
        const device = activity(data,grade,fresh,tested,retry,elapsed);
        if (deck?.id) {
          const counts = data['deckstats/'+deck.id+'/'+device] ||= [0,0,0,0];
          counts[0] = stamp(counts);
          counts[1]++;
          if (!retry && tested) { counts[2]++; counts[3]+=Number(grade!==0); }
        }
        if (prediction) {
          const row = prediction.choices[grade].row.slice();
          // Time the learning step from the click, even after a long explanation.
          if (row[2]) {
            row[2] += Date.now()-row[0];
            row[1] = fsDay(new Date(row[2]));
          } else row[1] = today()+row[9];
          row[0] = stamp(saved);
          data[key] = row;
          fs.fit(data,device,prediction.sample,grade!==0,row[0]);
          if (!grade && row[11] >= prediction.leech) leech = true;
        } else if (saved) data[key] = [stamp(saved)];
        options.checkpoint?.(data);
      });
      const now=new Date();
      logEvents([[{pack:packStamp(),id,reset:state.reset?.[0],day:fsDay(now),hour:now.getHours(),
        rating:prediction ? grade+1 : !grade ? 1 : !normal ? 5 : grade===1 ? 3 : 4,
        test:!!tested && !retry, fresh:!!fresh && !retry, retry,
        ms:elapsed>=500 && elapsed<=120000 ? Math.round(elapsed) : 0,
        deck:deck?.id || ''}]]);
    } catch (error) {
      if (prediction) throw error;
      // Classic has committed the rating even if the separate activity write failed.
      options.report?.();
    }
    return leech;
  }

  let activeReader, tabReader;
  function reader(host, ids, filters = false, session = false, reasons = null, drill = null, daily = null, deck = null, teaching = null, linked = false) {
    const reviewGeneration = dailyRead().reset?.[0];
    const initial = [...new Set(ids)];
    const missed = new Set(daily?.[5] || []);
    let prediction = null, leeches = 0;
    const listById = new Map(daily?.[2].map(item => [item[0],item]) || []);
    let list = [...initial, ...missed], pos = daily?.[3] || 0, revealed = !!daily?.[4], revision = 0, ready = false;
    let elapsed = daily?.[6] || 0, started = null;
    function time() {
      if (started !== null) elapsed += performance.now() - started;
      started = null;
    }
    function checkpoint(data) {
      if (!daily) return;
      check(data.session?.[0] === daily[0], 'Session changed on another device. Reopen Daily review.');
      const t = stamp(daily);
      data.session = pos === list.length ? [t] : [t,daily[1],daily[2],pos,Number(revealed),[...missed],Math.round(elapsed)];
      daily = data.session;
    }
    function pause() {
      time();
      if (daily && pos < list.length && dailyReadSafe()) {
        try { dailyWrite(checkpoint); } catch { report(); }
      }
    }
    function dailyReadSafe() {
      try { return dailyRead().session?.[0] === daily[0]; } catch { return false; }
    }
    function report() {
      if (dailyHub) dailyHub.dataset.storageWarning = '1';
    }
    function mistake(id) {
      const item = listById.get(id);
      return item && (item[1] & 2) ? { id, ref: daily[1] + '/' + id, last: item[2] } : null;
    }
    const urls = new Set();
    function release() {
      revision++;
      urls.forEach(url => URL.revokeObjectURL(url));
      urls.clear();
    }
    function dispose() { pause(); release(); host.replaceChildren(); if (tabReader === api) tabReader = null; }
    const filterBox = element('div');
    const cardBox = element('div');
    host.replaceChildren(filterBox, cardBox);
    function toggle() {
      if (!ready || (session && revealed)) return;
      revealed = !revealed;
      if (daily) pause();
      render();
    }
    function target(id) {
      const miss = deck?.mistakes.get(id) || drill?.card?.(id) || mistake(id);
      const normal = deck ? !miss || deck.regular.has(id) : !drill && (!miss || listById.get(id)[1] === 3);
      const progress = miss && window.mbbsMistakes.progress(window.mbbsMistakes.read(),miss);
      if (progress?.control) throw Error('Card unavailable. Reopen the deck.');
      return {miss,normal,progress};
    }
    function rate(grade) {
      if (!ready || !revealed || !session) return;
      const id = list[pos], retry = pos >= initial.length;
      time();
      try {
        if (dailyRead().reset?.[0]!==reviewGeneration || (daily && !dailyReadSafe())) throw Error('changed');
        const previous = daily, before = pos;
        try {
          const leech = commitRating(id,grade,elapsed,prediction,target(id),{
            retry, deck, checkpoint, report,
            advance() {
              if (!prediction && grade === 0 && !missed.has(id)) {
                missed.add(id);
                list.push(id);
              }
              pos++;
              revealed = false;
            }
          });
          if (leech) leeches++;
        } catch (error) {
          pos = before; revealed = true; daily = previous;
          throw error;
        }
      } catch (error) {
        $('.ak-review .ak-meta', cardBox).textContent = error.message === 'changed'
          ? 'Session or plan changed. Close and reopen the review.'
          : 'Rating not saved. Check storage and reopen the deck.';
        return;
      }
      if (mapPage) dispatchEvent(new CustomEvent('anking:maprated',{ detail:{ id, stamp:packStamp() } }));
      elapsed = 0;
      render();
    }
    function move(delta) {
      if (pos + delta < 0 || pos + delta >= list.length) return;
      pos += delta;
      revealed = false;
      render();
    }
    function shuffle() {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      pos = 0;
      revealed = false;
      render();
    }
    const api = { host, dispose, move, toggle, shuffle, session, rate, reasons, pause, teaching,
      wake() { if (ready && session && started === null) started = performance.now(); } };
    activeReader = api;
    if (host === inline) tabReader = api;

    async function reviewBar(id,token) {
      prediction = null;
      const bar = element('div', undefined, 'ak-review');
      if (!revealed) bar.append(button('Reveal answer', toggle, 'ak-main'));
      else {
        const ratings = element('div', undefined, 'ak-ratings');
        const card = deck?.mistakes.get(id) || mistake(id);
        const data = dailyRead();
        const steps = drill || card || adaptive(data) ? null : intervals(legacySchedule()[id]);
        if (adaptive(data)) {
          const base = legacySchedule();
          const plan = data.plan?.[0];
          if (deck?.date>today()) {
            data.plan = (data.plan || [0,0,0,0,0,0]).slice();
            data.plan[4] = deck.date;
          }
          const result = await fs.preview({data,stamp:packStamp(),id,schedule:base,legacy:base[id],...target(id)});
          if (token !== revision) return;
          prediction = {...result,version:data[fs.key(packStamp(),id)]?.[0],config:data.fsrs?.[0],plan};
          if (result.probability != null) bar.append(element('p',
            'Estimated recall '+Math.round(result.probability*100)+'% · Difficulty '+result.difficulty.toFixed(1)+
            '/10 · Stability '+result.stability.toFixed(1)+' days','ak-meta'));
          if (result.misses >= result.leech) bar.append(element('p',
            'Leech · '+result.misses+' misses. Revisit the explanation and say the answer in your own words.','ak-meta'));
        }
        const labels = prediction ? ['Again','Hard','Good','Easy'] : steps ? ['Again', 'Good', 'Easy'] : ['Again', 'Recalled'];
        if (prediction) ratings.style.gridTemplateColumns = 'repeat(4,minmax(0,1fr))';
        else if (!steps) ratings.style.gridTemplateColumns = 'repeat(2,minmax(0,1fr))';
        const step = !prediction && card ? window.mbbsMistakes.progress(window.mbbsMistakes.read(),card).step : 0;
        labels.forEach((name, grade) => {
          const choice = button(name, () => rate(grade), grade === (prediction ? 2 : 1) ? 'ak-main' : '');
          const when = prediction ? prediction.choices[grade].label : !grade && !missed.has(id) ? 'Retry' : drill ? drill.when(id, grade)
            : !steps ? (!grade ? '1d' : window.mbbsMistakes.intervals[step] ? window.mbbsMistakes.intervals[step] + 'd' : 'Mastered') : steps[grade] + 'd';
          choice.append(element('small', (grade + 1) + ' · ' + when));
          ratings.append(choice);
        });
        bar.append(ratings);
      }
      const hint = element('p', prediction ? 'FSRS · Press 1–4 to rate' : revealed ? (drill || mistake(id) ? '1 Again · 2 Recalled' : '1 Again · 2 Good · 3 or 4 Easy') : 'Space or Enter to reveal · Esc to close', 'ak-meta');
      hint.setAttribute('role', 'status');
      bar.append(hint);
      return bar;
    }

    function format(source, target, token, masks) {
      const template = document.createElement('template');
      template.innerHTML = source;
      function copy(node, dest) {
        if (node.nodeType === 3) { dest.append(node.nodeValue); return; }
        const tag = node.tagName;
        if (!tag || ['SCRIPT', 'STYLE', 'IFRAME', 'SVG', 'OBJECT', 'TEMPLATE'].includes(tag)) return;
        if (tag === 'IMG') {
          const key = node.getAttribute('src');
          const img = element('img');
          const description=node.getAttribute('alt') || 'Card illustration';
          img.alt = key ? 'Loading card image…' : 'Card image unavailable';
          img.addEventListener('load',()=>{img.alt=description;});
          img.addEventListener('error',()=>{img.alt='Card image unavailable';});
          if (masks?.length) {
            const wrap=element('span');
            wrap.style.cssText='position:relative;display:inline-block;max-width:100%;line-height:0';
            img.style.cssText='margin:0;display:block;max-width:100%;height:auto';
            wrap.append(img);
            dest.append(wrap);
            img.onload=()=>{
              if (!img.naturalWidth || token!==revision) return;
              for (const [x,y,w,h] of masks) {
                const mask=element('span');
                const percent=(v,n)=>100*v/n+'%';
                Object.assign(mask.style,{position:'absolute',background:'#36383b',
                  left:percent(x,img.naturalWidth),top:percent(y,img.naturalHeight),
                  width:percent(w,img.naturalWidth),height:percent(h,img.naturalHeight)});
                wrap.append(mask);
              }
            };
          } else dest.append(img);
          if (key) illustration(key).then(blob => {
            if (token !== revision || !img.isConnected) return;
            if (!blob) { img.alt='Card image unavailable'; return; }
            const url = URL.createObjectURL(blob);
            urls.add(url);
            img.src = url;
          }).catch(error => {
            img.alt = error.code==='OFFLINE' ? 'Connect to the internet to load this image.'
              : pack?.drive ? 'Reconnect Google Drive in Account to load this image.' : 'Could not read this image.';
          });
          return;
        }
        let child = dest;
        if (tag === 'AK-HOLE') child = button('', toggle, 'ak-cloze');
        else if (tag === 'AK-ANSWER') child = element('span', undefined, 'ak-answer');
        else if (allowed.has(tag)) child = element(tag.toLowerCase());
        if (child !== dest) dest.append(child);
        node.childNodes.forEach(n => copy(n, child));
      }
      template.content.childNodes.forEach(n => copy(n, target));
    }

    async function render() {
      release();
      ready = false;
      const token = revision;
      // Keep arrow keys inside the preview when a clicked control is rebuilt.
      if ((teaching || reasons) && !session && cardBox.contains(document.activeElement)) {
        host.tabIndex = -1;
        host.focus({ preventScroll: true });
      }
      cardBox.replaceChildren();
      if (session && !teaching) modal.scrollTop = 0;
      if (session && pos === list.length) {
        if (linked) { modal.close(); return; }
        const done = element('p', 'Session complete', 'ak-title');
        done.setAttribute('role', 'status');
        const back = teaching ? button('Back to explanation',teaching.back) : mapPage ? button('Back to map',()=>modal.close()) : deck ? button('Back to deck',()=>modal.close()) : daily ? button('Back to Daily review', () => modal.close()) : reasons ? button(drill ? 'Back to mistakes' : 'Back to QBank', () => modal.close())
          : button('Choose another session', () => settings());
        cardBox.append(done, element('p', initial.length + (initial.length === 1 ? ' card reviewed.' : ' cards reviewed.') +
          ' Your progress is saved on this device.'), back);
        if (adaptive()) cardBox.insertBefore(element('p','Timed learning steps return in Daily review when due.'+
          (leeches ? ' Check Activity for cards that need focused revision.' : ''),'ak-meta'),back);
        back.focus({ preventScroll: true });
        dispatchEvent(new Event('anking:pause'));
        return;
      }
      if (!list.length) {
        cardBox.append(element('p', 'No cards in this selection.'), button('Reset', () => select(initial)));
        return;
      }
      try {
        const card = await read('cards', list[pos]);
        if (revision !== token) return;
        check(card, 'Pack changed. Reopen the reader.');
        const progress = session && pos >= initial.length
          ? 'Retry ' + (pos + 1 - initial.length) + ' / ' + missed.size
          : (pos + 1) + ' / ' + (session ? initial.length : list.length);
        const source = deck?.mistakes.has(card.id) ? 'QBank mistake · ' : mistake(card.id) ? (listById.get(card.id)[1] === 3 ? 'Mistake + scheduled review · ' : 'Mistake · ') : '';
        const meta = element('p', progress + '  ·  ' + source + card.topic, 'ak-meta');
        meta.setAttribute('role', 'status');
        const face = element('div', undefined, 'ak-deck');
        if (card.missingCloze && !revealed) {
          face.append(element('p','This Anki card is missing its numbered blank. Reveal the original note to review it.'));
        } else format(clozes(card.fields.Text, card.cloze, revealed), face, token, revealed?null:card.masks);
        cardBox.append(meta);
        if (reasons && (!drill || revealed)) cardBox.append(matchInfo(card.id, reasons.get(card.id)));
        cardBox.append(face);
        if (teaching) teaching.actions(cardBox, card.id, revealed);
        else if (revealed) {
          const links = element('div',undefined,'ak-row');
          cardBox.append(links);
          passageButton(card.id,links).catch(()=>{});
        }
        if (!session) {
          const nav = element('div', undefined, 'ak-row ak-nav');
          const prev = button('Prev', () => move(-1)), next = button('Next', () => move(1));
          prev.disabled = !pos;
          next.disabled = pos === list.length - 1;
          const random = button('Shuffle', shuffle);
          random.disabled = list.length < 2;
          nav.append(prev, button(revealed ? 'Hide' : 'Reveal', toggle, 'ak-main'), next, random);
          if (mapPage) nav.append(button('Review',()=>window.ankingMap.open(packStamp(),[card.id],'single')));
          else if (!teaching && !drill && (!reasons || host === content || list.length > cap))
            nav.append(button(reasons ? 'Study from here' : 'Review', () => startSession(list.slice(pos, pos + cap), reasons)));
          cardBox.append(nav);
        }
        if (revealed) {
          for (const field of drawers) {
            if (!card.fields[field]) continue;
            const details = element('details'), body = element('div', undefined, 'ak-extra');
            details.append(element('summary', field), body);
            details.ontoggle = () => {
              if (details.open && !body.hasChildNodes() && token === revision) {
                format(clozes(card.fields[field], -1, true), body, token);
              }
            };
            cardBox.append(details);
          }
        }
        if (session) {
          const bar = await reviewBar(card.id,token);
          if (token !== revision) return;
          cardBox.append(bar);
          face.tabIndex = -1;
          face.focus({ preventScroll: true });
        } else cardBox.append(element('p', 'Space · reveal   /   ← → · move   /   S · shuffle', 'ak-meta'));
        ready = true;
        if (!document.hidden) api.wake();
      } catch (error) { if (revision === token) cardBox.textContent = error.message; }
    }
    function select(subset) {
      list = subset.slice();
      pos = 0;
      revealed = false;
      render();
    }

    if (filters) {
      const topics = new Map(), tags = new Map();
      // Load chapter cards only, in one read transaction for the filter chips.
      const tx = database.transaction('cards'), store = tx.objectStore('cards');
      for (const id of initial) {
        store.get(id).onsuccess = event => {
          const card = event.target.result;
          if (!card) return;
          const add = (map, label) => {
            if (!map.has(label)) map.set(label, []);
            map.get(label).push(id);
          };
          add(topics, card.topic);
          const sources = new Set(card.tags.map(tag => tag.split('::')[1]).filter(Boolean));
          sources.forEach(tag => add(tags, tag));
        };
      }
      tx.oncomplete = () => {
        if (activeReader !== api) return;
        const details = element('details'), summary = element('summary', 'Subtopics & tags · All');
        const chips = element('div', undefined, 'ak-row ak-filters');
        details.append(summary, chips);
        for (const [label, subset] of [['All', initial], ...tags, ...topics]) {
          const chip = button(label + ' (' + subset.length + ')', () => {
            all('button', chips).forEach(b => b.setAttribute('aria-pressed', String(b === chip)));
            summary.textContent = 'Subtopics & tags · ' + label;
            details.open = false;
            select(subset);
          });
          chip.setAttribute('aria-pressed', String(subset === initial));
          chips.append(chip);
        }
        filterBox.append(details);
      };
    }
    render();
    return api;
  }
  let inline, switcher, original, floating, browsing, busy = false, dbError = '';
  function stopReader() {
    activeReader?.dispose();
    activeReader = null;
  }
  function showDialog(label) {
    stopReader();
    title.textContent = label;
    content.replaceChildren();
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
  }
  modal.addEventListener('close', () => {
    if (modal.open) return;
    if (activeReader?.host === content) stopReader();
    content.replaceChildren();
    if (browsing?.host.isConnected) activeReader = browsing;
    browsing = null;
    dispatchEvent(new Event('anking:pause'));
  });
  function startSession(ids, reasons, drill, deck) {
    if (activeReader && activeReader.host !== content) {
      browsing = activeReader;
      activeReader = null;
    }
    showDialog(drill ? 'Mistake review' : 'AnKing review');
    if (!drill?.preview) ids = ids.filter(policy().allow);
    if (!ids.length) {
      content.replaceChildren(element('p','Related clozes are buried until tomorrow. Preview them or change sibling burying in Daily review.'));
      return;
    }
    reader(content, ids, false, !drill?.preview, reasons, drill, null, deck);
  }
  function sessionPlan(moduleIds, scopeChapter = chapter, initialMode = 'auto') {
    const plan = element('div', undefined, 'ak-plan');
    const scopeLabel = element('label'), scope = element('select');
    scopeLabel.append(element('span', 'Chapter / Scope', 'ak-meta'), scope);
    if (moduleIds) {
      scope.add(new Option('This module', 'module'));
      scope.add(new Option('Whole chapter', scopeChapter));
    } else {
      scope.add(new Option('Active chapters and all due reviews', 'due'));
      const linked = linkedChapters();
      for (const c of linked) scope.add(new Option(c.label, c.id));
      scope.add(new Option('All Cards', 'all'));
      scope.add(new Option('Unsorted', 'unsorted'));
      if (pack.original) {
        const group = element('optgroup');
        group.label = 'Original pack assignments';
        for (const c of linked) if (pack.original[c.id]?.length)
          group.append(new Option(c.label + ' · Original', 'original:' + c.id));
        if (group.children.length) scope.append(group);
      }
      for (const [title,options] of [
        ['Subjects',Object.keys(pack.subjects || {}).map(name=>[name,'subject:'+name])],
        ['Anki decks',Object.entries(pack.decks || {}).map(([id,d])=>[d.name,'deck:'+id])]
      ]) {
        if (!options.length) continue;
        const group=element('optgroup');
        group.label=title;
        for (const [label,value] of options.sort(([a],[b])=>a.localeCompare(b))) group.append(new Option(label,value));
        scope.append(group);
      }
      if (scopeChapter && Array.from(scope.options).some(o=>o.value===scopeChapter)) scope.value = scopeChapter;
    }
    const filterLabel = element('label'), filter = element('select');
    filterLabel.append(element('span', 'Review status', 'ak-meta'), filter);
    for (const [key, label] of Object.entries(modes)) filter.add(new Option(label, key));
    filter.value = initialMode;
    const limit = element('div'), pills = element('div', undefined, 'ak-row ak-caps');
    pills.setAttribute('role', 'group');
    pills.setAttribute('aria-label', 'Session cap');
    limit.append(element('span', 'Session cap', 'ak-meta'), pills);
    for (const n of [15, 25, 40]) {
      const pill = button(String(n), () => {
        cap = n;
        for (const b of pills.children) b.setAttribute('aria-pressed', String(b === pill));
      });
      pill.setAttribute('aria-pressed', String(cap === n));
      pills.append(pill);
    }
    const note = element('div', undefined, 'ak-meta');
    note.setAttribute('role', 'status');
    function explain() {
      let ids;
      try { ids = queue(scope.value, filter.value, moduleIds); }
      catch {
        start.disabled = true;
        note.textContent = 'Cannot read your schedule. Check browser storage and try again.';
        return [];
      }
      start.disabled = !ids.length;
      const hint = {
        auto: 'Due reviews first, then new cards.',
        new: 'Cards never rated in this app.',
        due: 'Due today or overdue.',
        learning: 'Cards in learning or relearning and older one-day reviews.',
        reviewed: 'All rated cards, including upcoming reviews.'
      }[filter.value];
      note.textContent = ids.length
        ? ids.length + ' available. ' + hint + (adaptive() ? ' FSRS steps return when due.' : ' Again adds one retry.')
        : 'No cards for this selection. ' + hint;
      if (!ids.length) note.append(' ', button('Reset', () => {
        scope.value = moduleIds ? 'module' : 'all';
        filter.value = 'auto';
        if (!explain().length) { filter.value = 'reviewed'; explain(); }
        filter.focus();
      }));
      return ids;
    }
    const start = button('Start session', () => {
      const ids = explain();
      if (ids.length) startSession(ids.slice(0, cap));
    }, 'ak-main');
    scope.onchange = filter.onchange = explain;
    explain();
    plan.append(scopeLabel, filterLabel, limit, note, start);
    return plan;
  }
  const study = (label, ids) => {
    showDialog(label);
    reader(content, ids);
  };
  function settings(note = '') {
    showDialog('Private AnKing pack');
    const manifest = pack?.manifest;
    const status = element('p', note || dbError, 'ak-meta');
    status.setAttribute('role', 'status');
    const actions = element('div', undefined, 'ak-row');
    const input = element('input');
    input.type = 'file';
    input.hidden = true;
    // Some mobile pickers disable unknown extensions when accept is set.
    const load = button('Load AnKing Pack', () => input.click(), manifest ? '' : 'ak-main');
    load.disabled = busy || !database;
    actions.append(load);
    let plan;
    if (manifest && !busy) {
      content.append(element('p',pack.count.toLocaleString()+' cards'+
        (manifest.decks?' · '+Object.keys(pack.decks).length+' original decks':'')+
        (manifest.missing?' · '+manifest.missing+' missing images':''),'ak-meta'));
      plan = sessionPlan();
      content.append(plan);
    }
    // A signed-in device can reset the schedule even before restoring the media.
    const hub=window.hubSync;
    if (!busy && dailyHub && hub?.resetAnking && (manifest || hub.user())) {
      actions.append(button('Reset AnKing progress', () => {
        const user=hub.user(), expected=pack && packStamp();
        if (plan) plan.hidden=true;
        status.textContent='Make every AnKing card new? This clears review dates, ratings, streaks and the paused daily session. '+
          'Your decks, bookmarks, topics, QBank answers, chapter progress and original Anki collection stay intact. '+
          (user?'This reset will sync to '+user+' and its other devices.':'Signed out. This reset will sync when you connect an account. Sign in first to confirm which account.');
        const cancel=button('Cancel',()=>settings());
        const confirm=button(user?'Reset all AnKing cards':'Reset on this device',async()=>{
          if ((pack && packStamp())!==expected || hub.user()!==user) return settings('Account or pack changed. Check it before resetting.');
          confirm.disabled=cancel.disabled=true;
          try { hub.resetAnking(); }
          catch { return settings('Could not reset AnKing. Check storage and try again.'); }
          const done='AnKing progress reset. All cards are new. Choose topics in AnKing to build your daily queue.';
          status.textContent=done;
          if (user) {
            status.textContent='Reset on this device. Syncing…';
            try {
              await hub.run();
              status.textContent=hub.user()===user?done+' Reset synced.':'Reset saved locally. Check the account before syncing.';
            } catch { status.textContent=done+' Saved locally. Reconnect the same account to sync this reset.'; }
          }
          actions.replaceChildren(button('Done',()=>modal.close(),'ak-main'));
          actions.firstChild.focus();
        },'ak-main');
        actions.replaceChildren(cancel,confirm);
        cancel.focus();
      }));
    }
    if (plan) {
      actions.append(button('Clear Pack', () => {
        plan.hidden = true;
        status.textContent = 'Remove cards and images from this browser? Your schedule and original file will stay intact.';
        actions.replaceChildren(button('Cancel', () => settings()), button('Remove from device', () => change(null), 'ak-main'));
        actions.firstChild.focus();
      }));
    } else if (!manifest && !busy) content.append(element('p', related
      ? 'Load your AnKing pack to start a new block or retry questions. You can still resume saved blocks and review past answers.'
      : 'No pack loaded in this browser.'));
    if (!busy) {
      const link=element('a','Google Drive sync');
      link.href=new URL('../index.html#account',matcherURL).href;
      actions.append(link);
    }
    content.append(status, actions, input,
      element('p', 'Sign in with Google Drive to restore your collection and progress automatically. Loading a file replaces the copy on this device.', 'ak-meta'));
    input.onchange = () => { if (input.files[0]) change(input.files[0]); };
  }

  async function change(file) {
    if (busy) return;
    const firstQBankImport = related && file && !pack;
    busy = true;
    settings(file ? 'Reading pack…' : 'Removing pack…');
    let message;
    try {
      const data = file ? await openZip(file) : null;
      if (data?.manifest.identity && pack && data.manifest.built!==pack.manifest.built) {
        const same=m=>m.built===pack.manifest.built && m.cards===pack.manifest.cards;
        check(same(data.manifest.parent) || same(data.manifest.identity),
          'This collection was built from a different pack. Keep the installed pack and expand from that file to preserve your progress.');
      }
      if (file && modal.open) settings('Saving ' + data.manifest.cards.toLocaleString() + ' cards and their media…');
      await replace(data);
      await refresh();
      channel?.postMessage('changed');
      if (firstQBankImport && pack && modal.open) modal.close();
      message = file ? 'Saved on this device.' : 'Pack removed from this device.';
    } catch (error) {
      message = error.name === 'QuotaExceededError' ? 'Insufficient browser storage. Free space or make a smaller pack.'
        : 'Could not update the pack. ' + error.message;
    } finally {
      busy = false;
      if (modal.open) settings(message);
    }
  }

  async function drivePack(drive,remote,upload,notify) {
    if (!packReady && !dbError) await new Promise(resolve=>addEventListener('anking:ready',resolve,{once:true}));
    if(dbError || !database)throw Object.assign(new Error(),{code:'STORAGE'});
    drive.check();
    const ready=()=>{
      const data=dailyRead(), missing=[...bookmarks()].filter(id=>!data[markKey(id)]);
      if(missing.length)dailyWrite(rows=>{
        for(const id of missing)rows[markKey(id)] ||= [1,1];
      });
      return pack.count.toLocaleString()+' cards ready'+(pack.drive?' · Images download as you study.':'.');
    };
    if(remote && pack?.manifest.built===remote.built && (!pack.drive || pack.drive.id===remote.id))return ready();
    if(!remote && !upload)return 'No collection in Drive yet. Add it once from your computer.';
    const conflict=()=>Object.assign(new Error(),{code:'DRIVE_CONFLICT'});
    if(busy || activeReader)throw Object.assign(new Error(),{code:'BUSY'});
    const before=pack;
    busy=true;
    try {
      let data;
      if(!remote) {
        const file=upload===true?await read('media',0):upload;
        if(!(file instanceof Blob))throw Object.assign(new Error(),{code:'DRIVE_CHOOSE'});
        notify('Checking the collection…');
        data=await openZip(file);
      } else {
        notify('Restoring cards and decks…');
        data=await openZip(drive.archive(remote));
        if(remote.built!==data.manifest.built)throw conflict();
      }
      const {manifest}=data;
      if(!manifest.built || typeof manifest.built!=='string')throw conflict();
      if(before && before.manifest.built!==manifest.built &&
          !(manifest.parent?.built===before.manifest.built && manifest.parent.cards===before.manifest.cards))throw conflict();
      drive.check();
      if(!remote) {
        const id=await drive.upload(data.file,manifest.built,(sent,total)=>
          notify('Saving decks to Drive · '+Math.floor(100*sent/total)+'% · Keep this tab open.'));
        if(before?.manifest.built===manifest.built && !before.drive)return ready();
        data.file=drive.archive({id,built:manifest.built,uid:drive.uid,size:data.file.size});
      }
      const guard=()=>{
        drive.check();
        if(before!==pack || activeReader)throw conflict();
      };
      guard();
      notify('Saving your cards on this device…');
      await replace(data,guard);
      await refresh();
      channel?.postMessage('changed');
      return ready();
    } finally { busy=false; }
  }

  function mapButton(el) {
    const ids = pack?.names[el.dataset.ankiName];
    el.hidden = !Array.isArray(ids) || !ids.length;
    if (!el.hidden) {
      el.textContent = 'ANKING (' + ids.length + ')';
      el.onclick = () => study(el.dataset.ankiName, ids);
    } else {
      el.onclick = null;
      el.textContent = '';
    }
  }
  if ($('#view') && window.BRAIN) {
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches('[data-anki-name]')) mapButton(node);
        else all('[data-anki-name]', node).forEach(mapButton);
      }
    }).observe($('#view'), { childList: true, subtree: true });
  }

  // The map and deck library only read the visible batch of card fronts.
  // The searchable catalog contains answers, so never use it as a prompt.
  const validSelection = (expected, ids) => pack && expected === packStamp() &&
    ids.every(id => Number.isInteger(id) && id >= 0 && id < pack.manifest.cards && !pack.retired.has(id));
  async function fronts(expected, ids) {
    check(validSelection(expected,ids));
    const cards = await Promise.all(ids.map(id => read('cards',id)));
    check(validSelection(expected,ids));
    const template = document.createElement('template');
    return cards.map(card => {
      template.innerHTML = clozes(card.fields.Text,card.cloze,false);
      template.content.querySelectorAll('script,style,svg,iframe,object').forEach(el => el.remove());
      return template.content.textContent.replace(/\s+/g,' ').trim().slice(0,180) || 'Image card';
    });
  }

  // The map shares the reader, schedule and sibling policy with Daily review.
  if (mapPage) {
    let bank, cache;
    function snapshot(items) {
      if (!pack) return { ready:packReady, error:dbError };
      if (items) bank={items};
      const rules=policy(), records=rules.records, data=fs.overlay(legacySchedule(),records);
      const mistakes=new Map(), regular=new Set(), ledger=window.mbbsMistakes;
      // Daily review has a separate schedule for cards picked from wrong
      // options. Route those ratings to the same source without touching
      // a paused daily session or scheduling a duplicate normal review.
      if (bank && ledger && pack.rank) {
        const raw=localStorage.getItem(ledger.key);
        if (cache?.pack!==pack || cache.raw!==raw) {
          const errors=ledger.read();
          cache={pack,raw,errors,links:ledger.collect(ledger.questions(errors,bank),pack.rank,packStamp())};
        }
        for (const card of cache.links) {
          const {id}=card;
          const info=rules.progress(ledger.progress(cache.errors,card),card);
          if (info.control) continue;
          mistakes.set(id,card);
          if (data[id]) regular.add(id);
          const mastered=info.status==='Mastered';
          const due=mastered ? Infinity : info.due||today();
          if (data[id] && (data[id].due<due || (data[id].due===due && (data[id].at||0)<=(info.at||0)))) continue;
          const record=info.adaptive&&records.get(id);
          const ivl=record?record[9]:ledger.intervals[info.step-1]||1;
          data[id]={due,at:info.at||0,ivl,reps:info.step,lapses:0,adaptive:!!record,
            pending:!info.step&&!info.due&&!regular.has(id),mastered,learning:!mastered};
        }
      }
      return { pack, stamp:packStamp(), schedule:data, records, mistakes, regular };
    }
    window.ankingMap = {
      settings: () => settings(),
      status: () => ({ready:packReady,error:dbError}),
      snapshot,
      fronts,
      open(expected, ids, mode) {
        if (!validSelection(expected,ids)) return settings('Card pack changed. Reopen the map to refresh the list.');
        if (mode === 'preview') return study('AnKing · Preview',ids);
        const state=snapshot();
        const next = mode === 'single' ? ids : queue('module',mode,ids,state.schedule).slice(0,10);
        if (!next.length) {
          showDialog('AnKing review');
          content.append(element('p','No eligible cards right now. Related clozes may be buried until tomorrow. You can still preview any card.'));
          return;
        }
        startSession(next,null,null,state);
      }
    };
  }

  window.ankingScope = async (id,m) => {
    try {
      if (!packReady || pack?.pending) await refresh(true);
      if (!pack) return settings();
      const ids = m ? pack.modules?.[id]?.[m] : pack.chapters[id];
      if (!ids?.length) return settings('No matching AnKing cards here. Choose a different scope.');
      showDialog(m ? 'AnKing · Module ' + m : 'AnKing · Chapter');
      content.append(sessionPlan(m ? ids : null,id));
    } catch { settings('Could not load these cards. Check browser storage and reload.'); }
  };

  function moduleControls() {
    if (!chapter) return;
    all('.ak-module,.ak-count').forEach(el => el.remove());
    const groups = pack?.modules?.[chapter];
    for (const section of all('.mod[id^="m"]')) {
      const n = section.id.slice(1);
      if (!/^\d+$/.test(n)) continue;
      const ids = groups?.[n] || [];
      const matched = ids.length > 0;
      const count = ids.length + (ids.length === 1 ? ' AnKing card' : ' AnKing cards');
      const message = dbError || (!pack ? 'Load your pack to see module cards.'
        : !groups ? 'Module matching unavailable. Reload to retry.'
        : !window.ankingMatcher.topics[chapter]?.[n] ? 'No module deck here. Chapter review is available separately.'
        : matched ? count : 'No matching AnKing cards for this module.');
      const footer = element('div', undefined, 'ak ak-module');
      const open = button(!pack ? 'Load AnKing Pack' : 'Study AnKing', () => {
        if (!pack) return settings();
        if (!matched) return settings(message + ' Choose a chapter or another scope.');
        showDialog('AnKing · Module ' + n);
        content.append(element('p', count, 'ak-meta'), sessionPlan(ids));
      });
      open.setAttribute('aria-label', open.textContent + ' · Module ' + n);
      footer.append(element('span', message, 'ak-meta'), open);
      const end = $(nativeReader ? '.exam' : '.finish, .done-row, .spread.done', section);
      if (end) end.before(footer);
      else section.append(footer);
      const heading = $('h2', section);
      if (groups && heading) heading.after(element('span', count, 'ak ak-count'));
    }
  }

  function chapterTabs() {
    switcher?.remove();
    inline?.remove();
    floating?.remove();
    original?.removeAttribute('data-ak-off');
    moduleControls();
    if (!chapter || !pack) return;
    const ids = pack.chapters[chapter] || [];
    // Chapter 12 keeps #cards as a bookmarked heading above its actual deck.
    original = chapter === 'nsaid' ? $('#p-cards') :
      $('#p-cards, #flashcards, #cards, #flashcard-container, #card-deck, #flashcard-app, #flashcard');
    if (!original) {
      // Older chapter layouts may create their card view only on demand.
      floating = element('div', undefined, 'ak ak-fallback');
      if (!ids.length) return;
      floating.append(button('AnKing (' + ids.length + ')', () => {
        showDialog('AnKing');
        reader(content, ids, true);
      }));
      document.body.append(floating);
      return;
    }
    switcher = element('div', undefined, 'ak ak-switch');
    const tabs = element('div', undefined, 'ak-row ak-tabs');
    inline = element('section', undefined, 'ak ak-inline');
    inline.setAttribute('aria-label', 'AnKing cards');
    const local = button('Cards', () => select(false));
    const anki = button('AnKing (' + ids.length + ')', () => select(true));
    tabs.append(local, anki);
    switcher.append(tabs);
    original.before(switcher, inline);
    function select(show) {
      local.setAttribute('aria-pressed', String(!show));
      anki.setAttribute('aria-pressed', String(show));
      original.toggleAttribute('data-ak-off', show);
      inline.hidden = !show;
      if (activeReader?.host === inline || (show && activeReader?.teaching)) stopReader();
      tabReader?.dispose();
      if (show) {
        if (ids.length) reader(inline, ids, true);
        else inline.replaceChildren(element('p', 'This pack has no cards matched to this chapter.'),
          button('Browse pack', () => settings()));
      }
    }
    inline.addEventListener('focusin', () => {
      if (activeReader?.teaching) stopReader();
      if (tabReader) activeReader = tabReader;
    });
    select(false);
    const jump = $('[data-jump="p-cards"]');
    if (jump) jump.addEventListener('click', () => local.click(), { capture: true, signal: hooks.signal });
  }
  let hooks = new AbortController();
  // The QBank passes a question only when it also reveals the explanation.
  // Never read the question from the rendered answers or cache it between blocks.
  const related = $('#ak-related'), savedButton = $('#ak-saved');
  let questionView, rankQuestion, packReady = false;
  // Read pack text in bounded batches. Imported HTML is never attached to
  // search results and a preview does not grade or advance a review.
  window.ankingSearch={
    async scan(accept,active) {
      if (!packReady && !dbError) await new Promise(resolve=>addEventListener('anking:ready',resolve,{once:true}));
      if(dbError) throw Error(dbError);
      const current=pack;
      if(!current) return false;
      const membership=new Map();
      for(const [id,ids] of Object.entries(current.chapters)){
        if(id==='unsorted') continue;
        for(const i of ids){
          if(!membership.has(i)) membership.set(i,[]);
          membership.get(i).push(id);
        }
      }
      for(let i=0;active() && current===pack && i<current.manifest.cards;i+=250){
        const batch=await new Promise((resolve,reject)=>{
          const req=database.transaction('cards').objectStore('cards').getAll(IDBKeyRange.lowerBound(i),250);
          req.onsuccess=()=>resolve(req.result);
          req.onerror=()=>reject(req.error);
        });
        if(!active() || current!==pack) break;
        for(const card of batch){
          if (current.retired.has(card.id)) continue;
          const {Text,...extra}=card.fields;
          accept(card.id,membership.get(card.id)||[card.chapter],clozes(Text,card.cloze,true),
            Object.values(extra).join(' '),card.topic,card.tags);
        }
      }
      return true;
    },
    preview(id){showDialog('AnKing · Preview');reader(content,[id]);}
  };
  const bookmarkKey = () => {
    const {built,cards}=identity(pack.manifest);
    return 'mbbs_anking_bookmarks_v1:' + built + ':' + cards;
  };
  const markKey=id=>'bookmark/'+packStamp()+'/'+id;
  function bookmarks() {
    const ids = JSON.parse(localStorage.getItem(bookmarkKey()) || '[]');
    check(Array.isArray(ids));
    const saved=new Set(ids),prefix=markKey('');
    for(const [key,row] of Object.entries(dailyRead()))if(key.startsWith(prefix)) {
      const id=Number(key.slice(prefix.length));
      if(row[1])saved.add(id);
      else saved.delete(id);
    }
    return new Set([...saved].filter(id => Number.isInteger(id) && id >= 0 && id < pack.manifest.cards && !pack.retired.has(id)));
  }
  function savedCount() {
    if (!savedButton) return;
    let count = 0;
    try { if (pack) count = bookmarks().size; } catch { /* show errors on save */ }
    savedButton.hidden = !count;
    savedButton.textContent = 'Saved AnKing cards (' + count + ')';
    for (const b of all('[data-ak-saved]')) {
      b.hidden = !count;
      b.textContent = 'Saved (' + count + ')';
    }
  }
  function showSaved() {
    let ids;
    try { ids = [...bookmarks()]; }
    catch { return settings('Could not read bookmarks. Check browser storage.'); }
    if (!ids.length) return savedCount();
    if (activeReader && activeReader.host !== content) {
      browsing = activeReader;
      activeReader = null;
    }
    showDialog('Saved AnKing cards');
    reader(content, ids, false, false, new Map());
  }
  function matchInfo(id, why) {
    const row = element('div', undefined, 'ak-match');
    const description = element('span', why || 'Saved on this device.', 'ak-meta');
    const save = button('Bookmark', () => {
      try {
        const ids = bookmarks();
        if (ids.has(id)) ids.delete(id);
        else ids.add(id);
        localStorage.setItem(bookmarkKey(), JSON.stringify([...ids]));
        const key=markKey(id);
        if(window.hubSync?.profile()?.provider==='drive' || dailyRead()[key])
          dailyWrite(data=>{data[key]=[stamp(data[key]),Number(ids.has(id))];});
        savedCount();
        updateBookmarks();
      } catch {
        description.textContent = 'Bookmark could not be saved. Check browser storage.';
      }
    });
    save.dataset.akBookmark = id;
    save.title = 'Save for later';
    row.append(description, save);
    paintBookmark(save);
    return row;
  }
  function paintBookmark(b) {
    try {
      const saved = bookmarks().has(+b.dataset.akBookmark);
      b.setAttribute('aria-pressed', String(saved));
      b.textContent = saved ? 'Bookmarked' : 'Bookmark';
      b.title = saved ? 'Remove bookmark' : 'Save for later';
    } catch { b.title = 'Browser storage unavailable'; }
  }
  function updateBookmarks() {
    all('[data-ak-bookmark]').forEach(paintBookmark);
  }

  function showRelated() {
    if (!related) return;
    const drawer = related.closest('#relatedCards');
    if (drawer) {
      drawer.hidden = !questionView || !pack;
      drawer.querySelector('summary').textContent = 'Related AnKing cards';
    }
    if (activeReader && related.contains(activeReader.host)) stopReader();
    related.replaceChildren();
    related.hidden = !questionView;
    if (!questionView) return;
    const { q, picked } = questionView;
    const heading = element('div', undefined, 'row spread');
    if (!drawer) heading.append(element('h3', 'Related AnKing cards'));
    const status = element('p', undefined, 'ak-state');
    status.setAttribute('role', 'status');
    related.append(heading, status);
    if (packReady && pack?.pending && !dbError) {
      packReady = false;
      refresh().catch(() => {
        dbError = 'Could not read your pack. Check browser storage and reload.';
        dispatchEvent(new Event('anking:ready'));
        showRelated();
      });
    }
    if (!packReady || dbError) {
      status.textContent = dbError || 'Checking the pack on this device…';
      return;
    }
    if (!pack) {
      status.textContent = 'Load your private pack to see related cards here.';
      related.append(button('Load AnKing Pack', () => settings()));
      return;
    }
    const saved = button('Saved', showSaved);
    saved.dataset.akSaved = '';
    saved.setAttribute('aria-haspopup', 'dialog');
    heading.append(saved);
    savedCount();
    if (!rankQuestion) {
      status.textContent = 'Card matching is unavailable. Reconnect and reload to update the local index.';
      related.append(button('Reload', () => location.reload()));
      return;
    }
    const groups = rankQuestion(q, picked);
    if (drawer && groups[0].length) drawer.querySelector('summary').textContent += ' · ' + groups[0].length;
    const label = element('label', undefined, 'ak-picker');
    const scope = element('select');
    label.append(element('span', 'Match by', 'label'), scope);
    scope.add(new Option('Question and explanation (' + groups[0].length + ')', '0'));
    q.o.forEach(([text], i) => {
      const option = 'Option ' + String.fromCharCode(65 + i) +
        (i === q.a ? ' · Correct' : '') + (i === picked ? ' · Your choice' : '');
      scope.add(new Option(option + ' (' + groups[i + 1].length + ') — ' + text.replace(/<[^>]*>/g, ''), i + 1));
    });
    const actions = element('div', undefined, 'row ak-actions');
    const preview = element('div', undefined, 'ak ak-preview');
    preview.hidden = true;
    preview.id = 'ak-preview';
    preview.tabIndex = -1;
    preview.setAttribute('role','region');
    preview.setAttribute('aria-label', 'AnKing preview');
    const open = button('Preview', () => toggle(preview.hidden));
    open.setAttribute('aria-controls', preview.id);
    const start = button('Study related cards', () => startSession(ids.slice(0, cap), reasons), 'primary');
    start.setAttribute('aria-haspopup', 'dialog');
    const reset = button('Reset', () => { scope.value = '0'; select(); scope.focus(); });
    actions.append(start, open, reset);
    const note = element('p', 'Matches use shared terms. Preview freely or rate a card to schedule its next review.', 'soft ak-note');
    related.append(label, status, actions, note, preview);
    let ids, reasons;
    function toggle(show) {
      if (activeReader?.host === preview) stopReader();
      open.textContent = show ? 'Close preview' : 'Preview';
      open.setAttribute('aria-expanded', String(show));
      preview.hidden = !show;
      if (show) {
        reader(preview, ids, false, false, reasons);
        preview.focus({ preventScroll: true });
      }
    }
    function counts() {
      if (!ids.length) {
        status.textContent = scope.value !== '0'
          ? 'No close match for this option. Try another option or reset to the question.'
          : 'No close match for this question. Try an answer option or review the linked chapter.';
        return;
      }
      try {
        const data = schedule(), day = today();
        let due = 0, fresh = 0, learning = 0, reviewed = 0;
        for (const id of ids) {
          const row = data[id];
          if (!row) fresh++;
          else if (row.due <= day && !(row.at>Date.now())) due++;
          else if (row.learning ?? (row.ivl === 1)) learning++;
          else reviewed++;
        }
        status.textContent = due + ' Due · ' + fresh + ' New · ' + learning + ' Learning · ' + reviewed + ' Previously reviewed';
        start.disabled = false;
      } catch {
        start.disabled = true;
        status.textContent = 'Schedule unavailable. You can still preview these cards.';
      }
    }
    function select() {
      toggle(false);
      const results = groups[+scope.value];
      ids = results.map(r => r.id);
      reasons = new Map(results.map(r => [r.id, r.why]));
      start.hidden = open.hidden = !ids.length;
      note.hidden = !ids.length;
      start.textContent = ids.length > cap ? 'Study top ' + cap + ' cards' : 'Study related cards';
      reset.hidden = !!ids.length || scope.value === '0';
      counts();
    }
    scope.onchange = select;
    questionView.counts = counts;
    select();
  }
  if (related) {
    window.ankingMistakes = {
      status: () => ({ready:packReady || !!dbError,loaded:!!pack && !dbError,error:dbError,stamp:pack && packStamp()}),
      policy,
      load: () => settings(),
      async prepare() {
        if (!packReady && !dbError) await new Promise(resolve =>
          addEventListener('anking:ready', resolve, { once: true }));
        if (dbError) throw Error(dbError);
        if (!pack) return null;
        if (pack.pending) await refresh(true);
        if (!rankQuestion) throw Error('The card index is unavailable. Reconnect and reload to try again.');
        return { rank: rankQuestion, stamp: packStamp() };
      },
      // Only references cross into the session plan. Private prompts stay in this browser.
      async practice(scope) {
        if (!pack || dbError) throw Error('Load your AnKing pack before starting.');
        if (!packReady) await new Promise(resolve=>addEventListener('anking:ready',resolve,{once:true}));
        if (pack?.pending && !dbError) await refresh(true);
        if (!pack || dbError) throw Error('The pack changed. Reopen the session.');
        const expected = packStamp(), data = schedule();
        const ids = scope.length ? scope.flatMap(([chapter,m]) =>
          (m ? pack.modules?.[chapter]?.[m] : pack.chapters[chapter]) || []) : null;
        const available = queue(ids ? 'module' : 'all','auto',ids,data);
        return {
          stamp:expected, due:available.filter(i=>data[i]), fresh:available.filter(i=>!data[i]),
          rank:rankQuestion, allow:policy().allow, adaptive:!!adaptive(),
          eligible(id) {
            const row = data[id];
            return !row || (row.due<=today() && !(row.at>Date.now()));
          }
        };
      },
      // One front and one answer, without exposing the topic, pack or note fields.
      async recall(expected,id) {
        check(validSelection(expected,[id]),'Reopen the original pack to continue this session.');
        const card = await read('cards',id);
        check(card && validSelection(expected,[id]),'The pack changed. Reopen the session.');
        const template = document.createElement('template');
        template.innerHTML = clozes(card.fields.Text,card.cloze,true);
        const body = template.content;
        body.querySelectorAll('script,style,svg,iframe,object,template').forEach(n=>n.remove());
        if (body.querySelector('img,audio,video') || /\[sound:/i.test(body.textContent)) return null;
        body.querySelectorAll('br,p,div,li').forEach(n=>n.before(' '));
        const answers = [];
        for (const slot of body.querySelectorAll('ak-answer')) {
          if (!body.contains(slot)) continue;
          answers.push(slot.textContent.trim());
          slot.replaceWith(' ____ ');
        }
        const prompt = body.textContent.replace(/\s+/g,' ').replace(/\s+([.,!?])/g,'$1').trim();
        if (!prompt.replace(/[_\s.,?!]/g,'') || !answers.length || answers.some(a=>!a)) return null;
        return {prompt,answer:answers.join(' · ')};
      },
      async gradeRecall(expected,id,grade,elapsed,useAdaptive) {
        const available = () => validSelection(expected,[id]) && policy().allow(id);
        check(available(),'The review plan changed. Reopen your session.');
        const data = dailyRead(), base = legacySchedule(), legacy = base[id];
        check(useAdaptive===!!adaptive(data),'The schedule changed. Reopen your session.');
        const prediction = useAdaptive ? {
          ...await fs.preview({data,stamp:expected,id,normal:true,schedule:base,legacy}),
          version:data[fs.key(expected,id)]?.[0],config:data.fsrs?.[0],plan:data.plan?.[0]
        } : null;
        check(available() && dailyRead().reset?.[0]===data.reset?.[0],'The pack or schedule changed. Reopen your session.');
        commitRating(id,grade,elapsed,prediction,{normal:true});
      },
      linked(expected,ids,reasons,complete) {
        check(validSelection(expected,ids),'The pack changed. Reopen your session.');
        showDialog('AnKing review');
        modal.addEventListener('close',complete,{once:true});
        reader(content,ids,false,true,reasons,null,null,null,null,true);
      },
      study(ids, reasons, drill) { startSession(ids, reasons, drill); }
    };
    window.ankingQuestion = (q, picked) => {
      questionView = q ? { q, picked } : null;
      showRelated();
    };
    savedButton.onclick = showSaved;
    addEventListener('anking:review', () => questionView?.counts?.());
    addEventListener('storage', e => {
      if (e.key === SRS || e.key === DAILY) questionView?.counts?.();
      if (pack && e.key === bookmarkKey()) { savedCount(); updateBookmarks(); }
    });
  }

  // Load the full question vocabulary on the hub only when mistakes exist.
  // The ordinary queue needs just the local chapter index.
  const loading=new Map();
  async function dependency(file, symbol) {
    if (window[symbol]) return;
    if (!loading.has(file)) loading.set(file,new Promise((resolve, reject) => {
      const s = element('script');
      s.src = new URL(file, matcherURL).href;
      s.onload = resolve;
      s.onerror = reject;
      document.head.append(s);
    }).finally(()=>loading.delete(file)));
    await loading.get(file);
    check(window[symbol]);
  }
  // The hub loads questions only when a review actually needs them.
  async function practiceBank() {
    await Promise.all([dependency('qbank.js','MBBS_QBANK'),dependency('graph.js','BRAIN')]);
    const bank = window.MBBS_QBANK;
    if (bank.includesProf) return bank;
    await dependency('practice-data.js','MBBS_PRACTICE');
    const items = bank.items.concat(window.MBBS_PRACTICE.prof);
    return {...bank, items, total:items.length, includesProf:true};
  }
  if (dailyHub) window.ankingDaily = {
    drivePack,localPack:()=>!!pack && !pack.drive,
    read: dailyRead, today, schedule, fronts, settings: () => settings(),
    scheduler:() => fs, policy,
    custom(scope='all', mode='auto') {
      if (!pack) return settings();
      showDialog('Custom study');
      content.append(sessionPlan(null,scope,mode));
    },
    inspect(ids) { showDialog('Focused revision'); reader(content,ids); },
    historyEvents,
    async linkOutcomes(events) {
      if (!events.length || !pack) return [];
      const current=pack;
      const bank=await practiceBank();
      if (!current.rank) {
        const index=await matchPack(current,true);
        current.rank=window.ankingMatcher.questions(index,window.BRAIN.names);
      }
      const source=new Map(bank.items.map(q=>[q.chapter.id+'/'+q.id,q]));
      const links=new Map(),result=[];
      for (const e of events) {
        const q=source.get(e.ref);
        if (!q || window.mbbsMistakes.edition(q)!==e.edition) continue;
        if (!links.has(e.ref)) {
          const groups=current.rank(q,q.a);
          links.set(e.ref,[...new Set([groups[q.a+1][0]?.id,groups[0][0]?.id].filter(Number.isInteger))]);
        }
        result.push({...e,ids:links.get(e.ref)});
      }
      return result;
    },
    async library() {
      const info = await this.prepare();
      if (!info) return null;
      const current = pack;
      try { await dependency('graph.js','BRAIN'); } catch { /* Module numbers remain available offline. */ }
      if (!current.catalog) {
        const cards = [];
        while (cards.length < info.total) {
          const batch = await new Promise((resolve,reject)=>{
            const req = database.transaction('cards').objectStore('cards').getAll(IDBKeyRange.lowerBound(cards.length),300);
            req.onsuccess = ()=>resolve(req.result);
            req.onerror = ()=>reject(req.error);
          });
          check(batch.length && current===pack,'Card pack changed. Reopen the library.');
          for (const c of batch) {
            check(c.id===cards.length);
            if (current.retired.has(c.id)) { cards.length++; continue; }
            const text = c.fields.Text.replace(/<[^>]*>/g,' ').replace(/\{\{c\d+::|\}\}/gi,'').replace(/\s+/g,' ').trim();
            cards.push({id:c.id,subject:c.subject,chapter:c.chapter,topic:c.topic,tags:c.tags,text});
          }
        }
        current.catalog = cards;
      }
      check(current===pack,'Card pack changed. Reopen the library.');
      return {...info, catalog:current.catalog, modules:current.modules || {}, bookmarks:bookmarks()};
    },
    samePack:expected => !!pack && expected===packStamp(),
    previewDeck(ids) {
      showDialog('Deck preview');
      reader(content,ids,false,false,null,{preview:true});
    },
    studyDeck(expected,ids,deck) {
      check(pack && expected===packStamp() && ids.length,'Reopen the library to refresh this deck.');
      showDialog(deck.name);
      reader(content,ids,false,true,null,null,null,deck);
    },
    plan(values,options) {
      dailyWrite(data => {
        data.plan = [stamp(data.plan), ...values];
        if (options) data.fsrs = [stamp(data.fsrs),...options];
      });
    },
    saveTopics(expected,changes,enabled) {
      check(pack && expected===packStamp(),'Pack changed. Reopen the topic picker.');
      dailyWrite(data=>{
        for (const [key,active] of changes) {
          const [,chapter,m]=key.split('/');
          check(/^topic\/[\w-]{1,80}\/[1-9]\d{0,5}$/.test(key) && (!active || pack.modules?.[chapter]?.[m]?.length),
            'Topic changed. Reopen the topic picker.');
          data[key]=[stamp(data[key]),Number(active)];
        }
        data.topics=[stamp(data.topics),Number(enabled)];
      });
      if (window.hubSync?.user()) window.hubSync.run().catch(()=>{ /* retry with normal sync */ });
    },
    discard() { dailyWrite(data => { data.session = [stamp(data.session)]; }); },
    async prepare() {
      if (!packReady && !dbError) await new Promise(resolve => addEventListener('anking:ready', resolve, { once:true }));
      if (dbError) throw Error(dbError);
      if (!pack) return null;
      // A direct QBank visit delays indexing until card study or the first revealed answer.
      if (pack.pending) await refresh(true);
      check(pack,'Pack changed. Reopen Daily review.');
      const current = pack;
      const mistakes = window.mbbsMistakes, errors = mistakes.read();
      let cards = [], unavailable = false;
      if (Object.keys(errors).some(k => k.startsWith('q/'))) {
        try {
          const bank=await practiceBank();
          if (!current.rank) {
            const index = await matchPack(current,true);
            current.rank = window.ankingMatcher.questions(index, window.BRAIN.names);
          }
          const sources = mistakes.questions(errors, bank);
          cards = mistakes.collect(sources, current.rank, packStamp()).map(c => ({
            ...c, ...mistakes.progress(errors,c), chapter:c.links[0].source.q.chapter.id
          }));
        } catch { unavailable = true; }
      }
      check(current === pack, 'Pack changed. Reopen Daily review.');
      const registry = window.ankingChapters?.() || window.BRAIN?.chapters || [];
      const linked = new Map(linkedChapters().map(c => [c.id,c.active]));
      const chapters = registry.map(c => ({ id:c.id, label:c.short || c.title, title:c.title,
        subject:c.subject || window.BRAIN?.volumes?.[c.vol]?.subject || 'Pharmacology',
        active:linked.get(c.id), ids:current.chapters[c.id] || [] }));
      return { stamp:packStamp(), chapters, total:current.manifest.cards, cards, unavailable, errors,
        subjects:current.subjects, decks:current.decks, modules:current.modules || {}, count:current.count, retired:current.retired,
        unsorted:current.chapters.unsorted || [], siblings:current.siblings };
    },
    start(expected, items) {
      check(pack && packStamp() === expected, 'Pack changed. Reopen Daily review.');
      if (items) dailyWrite(data => { data.session = [stamp(data.session),expected,items,0,0,[],0]; });
      const saved = dailyRead().session;
      check(saved?.[1] === expected && saved[2].every(i => i[0] < pack.manifest.cards), 'Load the same pack to continue.');
      showDialog('Daily review');
      reader(content,saved[2].map(i => i[0]),false,true,null,null,saved);
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) activeReader?.pause();
    else activeReader?.wake();
  });
  window.addEventListener('pagehide', () => activeReader?.pause());
  let generation = 0;
  async function refresh(force = false) {
    const token = ++generation;
    const next = await read('info', 'pack');
    if (next) studyOnly(next);
    if (next && related && !questionView && !force) next.pending = true;
    // Fetch the independent vocabulary while the scheduler starts. Timed
    // questions do not need the matcher until their answers are visible.
    const vocabulary=next && !next.pending && dependency('ankimatch.js','ankingMatcher').catch(()=>{});
    if (next || dailyHub) {
      await dependency('ts-fsrs.js','FSRS');
      await dependency('fsrs.js','ankingFSRS');
      fs = window.ankingFSRS;
    }
    if (next && !next.pending) {
      await vocabulary;
      try {
        const matched = await matchPack(next);
        // Old tags remain available as a fallback for unlisted new chapters.
        next.original = next.chapters;
        next.chapters = { ...next.original, ...matched.chapters };
        next.modules = matched.modules;
        next.subjects = matched.subjects;
        if (chapter || mapPage) next.terms = matched.terms;
        next.siblings = matched.siblings;
        if (related || mapPage) next.rank = window.ankingMatcher.questions(matched, window.BRAIN?.names);
      } catch (error) {
        console.warn('AnKing module index unavailable', error);
      }
    }
    if (token !== generation) return;
    hooks.abort();
    teaching = passageIndex = null;
    if (tabReader && tabReader !== activeReader) tabReader.dispose();
    hooks = new AbortController();
    browsing?.dispose();
    browsing = null;
    stopReader();
    pack = next;
    packReady = true;
    rankQuestion = next?.rank;
    dispatchEvent(new Event('anking:ready'));
    savedCount();
    showRelated();
    all('[data-anki-settings]').forEach(el => {
      const label = pack ? 'Review AnKing' : 'Load AnKing Pack';
      el.setAttribute('aria-label', label);
      if (!el.closest('.mast')) el.textContent = label;
    });
    all('[data-anki-name]').forEach(mapButton);
    chapterTabs();
    if (chapter && pack?.terms) mountTeaching(hooks.signal).catch(error =>
      console.warn('AnKing teaching links unavailable',error));
    if (modal.open && !busy) settings();
  }

  all('[data-anki-settings]').forEach(el => el.addEventListener('click', () => settings()));
  window.addEventListener('keydown', event => {
    if (modal.open && event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) modal.close();
      return;
    }
    if (modal.open && activeReader?.host !== content) {
      event.stopImmediatePropagation();
      return;
    }
    const deck = activeReader;
    if (!deck || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.target.matches('input,textarea,select,[contenteditable]')) return;
    if (deck.teaching && deck.host.contains(event.target) && event.key === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      deck.teaching.back();
      return;
    }
    if ((deck.teaching || deck.reasons) && deck.host !== content && !deck.host.contains(event.target)) return;
    if (deck.host !== content) {
      const rect = deck.host.getBoundingClientRect();
      if (!rect.height || rect.bottom < 0 || rect.top > innerHeight || $('dialog[open]')) return;
    }
    const reveal = event.key === ' ' || event.key === 'Enter';
    if (reveal && (deck.session || deck.reasons || deck.teaching) && event.target.closest('button, summary')) return;
    const fn = reveal ? deck.toggle : deck.session
      ? (/^[1-4]$/.test(event.key) ? () => deck.rate(Number(event.key) - 1) : null)
      : { ArrowRight: () => deck.move(1), ArrowLeft: () => deck.move(-1), s: deck.shuffle }[event.key];
    if (fn) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) fn();
    }
  }, true);

  (async () => {
    try {
      database = await openDB();
      if ('BroadcastChannel' in window) {
        channel = new BroadcastChannel(DB);
        channel.onmessage = () => refresh();
      }
      await refresh();
      addEventListener('pageshow', e => { if (e.persisted) refresh(); });
    } catch {
      dbError = database && !fs ? 'AnKing scheduling files are missing. Reconnect and reload to save them offline.' : 'Private storage is unavailable. Enable browser storage and reload this page.';
      dispatchEvent(new Event('anking:ready'));
      showRelated();
      moduleControls();
      if (modal.open) settings();
    }
  })();
})();
