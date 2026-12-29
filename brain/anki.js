/* The pack stays in this origin's IndexedDB. Only numeric review schedules
   enter localStorage, progress backups and optional account sync. */
(() => {
  'use strict';
  const chapter = document.currentScript.dataset.chapter;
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
        media.set(key, file.slice(at, stop, type ? 'image/' + type : 'application/octet-stream'));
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
    return { manifest, cards, chapters, names, media };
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
  // One atomic transaction keeps the previous pack usable on quota or IO errors.
  function replace(data) {
    return new Promise((resolve, reject) => {
      const tx = database.transaction(stores, 'readwrite');
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || new Error('Storage update cancelled.'));
      try {
        for (const key of stores) tx.objectStore(key).clear();
        if (!data) return;
        const { manifest, cards, names, chapters, media } = data;
        tx.objectStore('info').put({ manifest, chapters, names }, 'pack');
        const cardStore = tx.objectStore('cards'), imageStore = tx.objectStore('media');
        cards.forEach(card => cardStore.put(card, card.id));
        media.forEach((blob, name) => imageStore.put(blob, name));
      } catch (error) { tx.abort(); reject(error); }
    });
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
    dialog.ak {margin:auto; width:min(760px,calc(100% - 24px)); max-width:none; max-height:90vh; max-height:90dvh;
      color:var(--ak-fg); background:var(--ak-bg); padding:0 24px 28px; border:0; border-radius:22px; box-shadow:0 20px 70px #0003; overflow:auto}
    dialog.ak:not([open]) {display:none}
    dialog.ak::backdrop {background:#08090b75}
    .ak .ak-head {position:sticky; top:0; z-index:2; padding:12px 0; gap:12px; flex-wrap:nowrap;
      background:var(--ak-bg); border-bottom:1px solid var(--ak-line); justify-content:space-between}
    .ak .ak-title {font:400 clamp(24px,4vw,34px)/1.15 Newsreader,Georgia,serif; margin:0; color:inherit; letter-spacing:-.03em}
    .ak .ak-row {display:flex; flex-wrap:wrap; align-items:center; gap:8px}
    .ak button,.ak summary {
      min-width:44px; min-height:44px; padding:8px 15px; color:inherit; background:transparent;
      border:1px solid var(--ak-line); border-radius:28px; font:500 14px/1.4 Inter,system-ui,sans-serif;
      cursor:pointer; text-transform:none; letter-spacing:normal; white-space:normal; overflow-wrap:anywhere
    }
    .ak button:disabled {opacity:.5; cursor:default}
    .ak button:focus-visible,.ak summary:focus-visible {outline:3px solid var(--ak-mark); outline-offset:2px}
    .ak button[aria-pressed=true],.ak .ak-main {color:var(--ak-bg); background:var(--ak-fg)}
    .ak p {font:inherit; color:inherit; margin:16px 0}
    .ak .ak-meta {font:400 13px/1.6 "JetBrains Mono",Consolas,monospace; color:var(--ak-muted); margin:16px 0}
    .ak .ak-deck {font:400 clamp(18px,2.4vw,23px)/1.65 Inter,system-ui,sans-serif; padding:18px 0 26px; color:var(--ak-fg)}
    .ak .ak-cloze {border:0; background:var(--ak-tint); color:var(--ak-mark); border-radius:8px; font-size:inherit; font-weight:600; padding:4px 10px; max-width:100%}
    .ak .ak-answer {color:var(--ak-mark); font-weight:650}
    .ak img {display:block; width:auto; max-width:100%; height:auto; margin:14px auto; border-radius:8px}
    .ak details {margin:12px 0 0; padding:0; background:none; border:0; border-top:1px solid var(--ak-line); border-radius:0}
    .ak summary {display:list-item; padding:12px 2px; border:0; border-radius:4px; color:var(--ak-mark)}
    .ak .ak-filters {max-height:190px; overflow:auto; padding:4px}
    .ak .ak-tabs {padding:8px 0; margin-bottom:12px}
    .ak.ak-inline {padding:18px; border-radius:20px; background:var(--glass-elevated,var(--ak-bg))}
    .ak .ak-nav {margin:0 0 14px}
    .ak .ak-plan {margin:22px 0; display:grid; gap:16px}
    .ak .ak-plan .ak-meta {display:block; margin:0 0 6px}
    .ak .ak-plan label {min-width:0}
    .ak select {display:block; width:100%; min-height:48px; padding:8px 10px; font:inherit;
      border:1px solid var(--ak-line); border-radius:8px; color:var(--ak-fg); background:var(--ak-bg)}
    .ak select:focus-visible {outline:3px solid var(--ak-mark); outline-offset:2px}
    .ak .ak-caps button {min-width:62px}
    .ak .ak-review {position:sticky; bottom:0; padding:12px 0; background:var(--ak-bg); border-top:1px solid var(--ak-line)}
    .ak .ak-review .ak-meta {margin:8px 0 0; text-align:center}
    .ak .ak-review > button {width:100%}
    .ak .ak-ratings {display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px}
    .ak .ak-ratings button {padding:8px 2px; border-radius:10px}
    .ak .ak-ratings small {display:block; margin-top:3px}
    .ak .ak-ratings button:last-child {background:var(--ak-tint); border-color:var(--ak-mark)}
    .ak .ak-deck,.ak .ak-extra {overflow-x:auto}
    .ak .ak-extra {font-size:16px; padding:6px 0 12px}
    .ak.ak-switch {background:none; margin:12px 0}
    .ak.ak-switch ~ #p-cards {scroll-margin-top:170px}
    .ak-fallback {position:fixed; right:16px; bottom:72px; z-index:30; border-radius:30px; box-shadow:0 4px 20px #0002}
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
  const today = () => {
    const now = new Date();
    return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  };
  function schedule() {
    const data = JSON.parse(localStorage.getItem(SRS) || '{}');
    check(data && typeof data === 'object' && !Array.isArray(data), 'Cannot read the review schedule.');
    return data;
  }
  function intervals(row) {
    const last = row?.ivl || 0;
    const good = [1, 3, 7, 16, 35, 75].find(n => n > last) || Math.round(last * 2.1);
    const easy = [4, 10, 25, 60].find(n => n > good) || Math.round(last * 2.4);
    return [1, good, Math.max(good + 1, easy)];
  }
  function record(id, grade) {
    // Re-read before every write in case another tab or sync advanced a card.
    const data = schedule(), prev = data[id];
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
  function queue(scope) {
    const data = schedule(), day = today(), due = [], unseen = [];
    const chapters = linkedChapters();
    chapters.push({ id: 'unsorted', active: false });
    for (const { id, active } of chapters) {
      if (scope !== 'due' && scope !== 'all' && scope !== id) continue;
      const ids = pack.chapters[id];
      // Unsorted reviews can come due, but never unlock unrelated new cards.
      const introduce = scope !== 'due' || active || (id !== 'unsorted' && ids.some(i => data[i]));
      const fresh = [];
      for (const i of ids) {
        if (data[i]) {
          if (data[i].due <= day) due.push(i);
        } else if (introduce && fresh.length < cap) fresh.push(i);
      }
      if (fresh.length) unseen.push(fresh);
    }
    const list = due.sort((a, b) => data[a].due - data[b].due).slice(0, cap);
    // Share spare places across chapters so a large chapter cannot monopolise them.
    for (let i = 0; list.length < cap && unseen.some(group => i < group.length); i++) {
      for (const group of unseen) if (i < group.length && list.length < cap) list.push(group[i]);
    }
    return list;
  }

  let activeReader;
  function reader(host, ids, filters = false, session = false) {
    const initial = ids.slice();
    let list = ids.slice(), pos = 0, revealed = false, revision = 0, ready = false;
    const missed = new Set();
    const urls = new Set();
    function release() {
      revision++;
      urls.forEach(url => URL.revokeObjectURL(url));
      urls.clear();
    }
    function dispose() { release(); host.replaceChildren(); }
    const filterBox = element('div');
    const cardBox = element('div');
    host.replaceChildren(filterBox, cardBox);
    function toggle() {
      if (!ready || (session && revealed)) return;
      revealed = !revealed;
      render();
    }
    function rate(grade) {
      if (!ready || !revealed || !session) return;
      const id = list[pos];
      try { record(id, grade); }
      catch {
        $('.ak-review .ak-meta', cardBox).textContent = 'Rating not saved. Check browser storage and try again.';
        return;
      }
      if (grade === 0 && !missed.has(id)) {
        missed.add(id);
        list.push(id);
      }
      pos++;
      revealed = false;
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
    const api = { host, dispose, move, toggle, shuffle, session, rate };
    activeReader = api;

    function reviewBar(id) {
      const bar = element('div', undefined, 'ak-review');
      if (!revealed) bar.append(button('Reveal answer', toggle, 'ak-main'));
      else {
        const ratings = element('div', undefined, 'ak-ratings');
        const steps = intervals(schedule()[id]);
        ['Again', 'Good', 'Easy'].forEach((name, grade) => {
          const choice = button(name, () => rate(grade), grade === 1 ? 'ak-main' : '');
          const when = !grade && !missed.has(id) ? 'Retry' : steps[grade] + 'd';
          choice.append(element('small', (grade + 1) + ' · ' + when));
          ratings.append(choice);
        });
        bar.append(ratings);
      }
      const hint = element('p', revealed ? '1 Again · 2 Good · 3 or 4 Easy' : 'Space or Enter to reveal · Esc to pause', 'ak-meta');
      hint.setAttribute('role', 'status');
      bar.append(hint);
      return bar;
    }

    function format(source, target, token) {
      const template = document.createElement('template');
      template.innerHTML = source;
      function copy(node, dest) {
        if (node.nodeType === 3) { dest.append(node.nodeValue); return; }
        const tag = node.tagName;
        if (!tag || ['SCRIPT', 'STYLE', 'IFRAME', 'SVG', 'OBJECT', 'TEMPLATE'].includes(tag)) return;
        if (tag === 'IMG') {
          const key = node.getAttribute('src');
          const img = element('img');
          img.alt = node.getAttribute('alt') || 'Card image unavailable';
          dest.append(img);
          if (key) read('media', key).then(blob => {
            if (!blob || token !== revision || !img.isConnected) return;
            const url = URL.createObjectURL(blob);
            urls.add(url);
            img.src = url;
          }).catch(() => { img.alt = 'Could not read this image.'; });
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
      cardBox.replaceChildren();
      if (session) modal.scrollTop = 0;
      if (session && pos === list.length) {
        const done = element('p', 'Session complete', 'ak-title');
        done.setAttribute('role', 'status');
        const back = button('Choose another session', () => settings());
        cardBox.append(done, element('p', initial.length + (initial.length === 1 ? ' card reviewed.' : ' cards reviewed.') +
          ' Your progress is saved on this device.'), back);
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
        const meta = element('p', progress + '  ·  ' + card.topic, 'ak-meta');
        meta.setAttribute('role', 'status');
        const face = element('div', undefined, 'ak-deck');
        format(clozes(card.fields.Text, card.cloze, revealed), face, token);
        cardBox.append(meta, face);
        if (!session) {
          const nav = element('div', undefined, 'ak-row ak-nav');
          const prev = button('Prev', () => move(-1)), next = button('Next', () => move(1));
          prev.disabled = !pos;
          next.disabled = pos === list.length - 1;
          const random = button('Shuffle', shuffle);
          random.disabled = list.length < 2;
          nav.append(prev, button(revealed ? 'Hide' : 'Reveal', toggle, 'ak-main'), next, random);
          nav.append(button('Review', () => startSession(list.slice(pos, pos + cap))));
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
          cardBox.append(reviewBar(card.id));
          face.tabIndex = -1;
          face.focus({ preventScroll: true });
        } else cardBox.append(element('p', 'Space · reveal   /   ← → · move   /   S · shuffle', 'ak-meta'));
        ready = true;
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
  function startSession(ids) {
    if (inline && activeReader?.host === inline) {
      browsing = activeReader;
      activeReader = null;
    }
    showDialog('AnKing review');
    reader(content, ids, false, true);
  }
  function sessionPlan() {
    const plan = element('div', undefined, 'ak-plan');
    const scopeLabel = element('label'), scope = element('select');
    scopeLabel.append(element('span', 'Chapter / Scope', 'ak-meta'), scope);
    scope.add(new Option('Due Today (Active Chapters)', 'due'));
    for (const c of linkedChapters()) scope.add(new Option(c.label, c.id));
    scope.add(new Option('All Cards', 'all'));
    scope.add(new Option('Unsorted', 'unsorted'));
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
      note.textContent = scope.value === 'due'
        ? 'Due reviews first, then new cards from chapters you’ve started. Missed cards get one retry.'
        : 'Due reviews first, then new cards. Missed cards get one retry.';
    }
    scope.onchange = explain;
    explain();
    const start = button('Start session', () => {
      let ids;
      try { ids = queue(scope.value); }
      catch {
        note.textContent = 'Cannot read your schedule. Check browser storage and try again.';
        return;
      }
      if (ids.length) return startSession(ids);
      note.textContent = scope.value === 'due'
        ? 'Nothing due here. Finish a module or choose a chapter to start.'
        : 'You’re caught up here. Choose another chapter or come back tomorrow.';
      note.append(' ', button('Reset', () => { scope.value = 'due'; explain(); scope.focus(); }));
    }, 'ak-main');
    plan.append(scopeLabel, limit, note, start);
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
    if (manifest && !busy) {
      const plan = sessionPlan();
      content.append(plan);
      actions.append(button('Clear Pack', () => {
        plan.hidden = true;
        status.textContent = 'Remove cards and images from this browser? Your schedule and original file will stay intact.';
        actions.replaceChildren(button('Cancel', () => settings()), button('Remove from device', () => change(null), 'ak-main'));
        actions.firstChild.focus();
      }));
    } else if (!manifest && !busy) content.append(element('p', 'No pack loaded in this browser.'));
    content.append(status, actions, input,
      element('p', 'Load the same anking_pack.mbbs on each device. Only review schedules travel with progress. Cards and images stay here. Loading replaces the local pack.', 'ak-meta'));
    input.onchange = () => { if (input.files[0]) change(input.files[0]); };
  }

  async function change(file) {
    if (busy) return;
    busy = true;
    settings(file ? 'Reading pack…' : 'Removing pack…');
    let message;
    try {
      const data = file ? await openZip(file) : null;
      if (file && modal.open) settings('Saving ' + data.manifest.cards.toLocaleString() + ' cards and their media…');
      await replace(data);
      await refresh();
      channel?.postMessage('changed');
      message = file ? 'Saved on this device.' : 'Pack removed from this device.';
    } catch (error) {
      message = error.name === 'QuotaExceededError' ? 'Insufficient browser storage. Free space or make a smaller pack.'
        : 'Could not update the pack. ' + error.message;
    } finally {
      busy = false;
      if (modal.open) settings(message);
    }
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

  function chapterTabs() {
    switcher?.remove();
    inline?.remove();
    floating?.remove();
    original?.removeAttribute('data-ak-off');
    if (!chapter || !pack) return;
    const ids = pack.chapters[chapter] || [];
    original = $('#p-cards, #flashcards, #cards, #flashcard-container, #card-deck, #flashcard-app, #flashcard');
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
      if (activeReader?.host === inline) stopReader();
      if (show) {
        if (ids.length) reader(inline, ids, true);
        else inline.replaceChildren(element('p', 'This pack has no cards matched to this chapter.'),
          button('Browse pack', () => settings()));
      }
    }
    select(false);
    const jump = $('[data-jump="p-cards"]');
    if (jump) jump.addEventListener('click', () => local.click(), { capture: true, signal: hooks.signal });
  }
  let hooks = new AbortController();
  async function refresh() {
    const next = await read('info', 'pack');
    hooks.abort();
    hooks = new AbortController();
    browsing?.dispose();
    browsing = null;
    stopReader();
    pack = next;
    all('[data-anki-settings]').forEach(el => {
      const label = pack ? 'Review AnKing' : 'Load AnKing Pack';
      el.setAttribute('aria-label', label);
      if (!el.closest('.mast')) el.textContent = label;
    });
    all('[data-anki-name]').forEach(mapButton);
    chapterTabs();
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
    const deck = activeReader;
    if (!deck || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.target.matches('input,textarea,select,[contenteditable]')) return;
    if (deck.host !== content) {
      const rect = deck.host.getBoundingClientRect();
      if (!rect.height || rect.bottom < 0 || rect.top > innerHeight || $('dialog[open]')) return;
    }
    const reveal = event.key === ' ' || event.key === 'Enter';
    if (reveal && deck.session && event.target.closest('button, summary')) return;
    const fn = reveal ? deck.toggle : deck.session
      ? (/^[1-4]$/.test(event.key) ? () => deck.rate(Math.min(3, Number(event.key)) - 1) : null)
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
      dbError = 'Private storage is unavailable. Enable browser storage and reload this page.';
      if (modal.open) settings();
    }
  })();
})();
