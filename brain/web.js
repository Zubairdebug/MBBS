/* The Map view: a web of dots and lines where everything has a fixed place.
   Books stand clockwise in shelf order. Inside a book, each module takes its own slice, in module
   order, and its names fan out from it. A name always sits in the module that says most about it.
   The layout is worked out from the data, so a new chapter finds its own place.

   Static coastlines sit behind the canvases. The base holds the dots and only changes on redraw.
   The overlay carries explained links, the chosen name's links, a path and shaky pulses.

   window.brainWeb(host, ctx) draws into `host` and returns { destroy() }. */
(() => {
  'use strict';
  const TAU = Math.PI * 2, STEP = 15, MOD_R = 62, FIRST = 92;
  // Ink comes from the same --link-* tokens as the filter and dossier.
  const TYPES = {
    phys: { label: 'Physiology foundation', dash: [] },
    mech: { label: 'Mechanism or pathway', dash: [9, 5] },
    bridge: { label: 'Drug and pathology', dash: [2, 5] },
    clin: { label: 'Clinical overlap', dash: [13, 4, 2, 4] },
    tox: { label: 'Toxicity or interaction', dash: [5, 5] }
  };
  const built = new Map();         // positions, made once for each shape of screen
  const keep = { view: null, sel: null, only: false, all: false, mentat: false, shape: 0, intro: false, off: new Set() };   // survives leaving and coming back
  const ease = (t) => 1 - (1 - t) ** 3;

  function layout(ctx, shape) {
    const { names, vols, chs, mods } = ctx;
    const books = vols.map((v, i) => {
      const own = names.filter((n) => n.vol === i);
      const groups = v.parts.flatMap((c) => mods.filter((m) => m.c === c)).map((m) => ({ mod: m, list: [] }));
      const spare = { mod: null, list: [] };
      own.forEach((n) => {
        const place = n.places.find((p) => chs[mods[p[0]].c].vol === i);
        (groups.find((g) => place && g.mod.i === place[0]) || spare).list.push(n);
      });
      const used = [...groups, spare].filter((g) => g.list.length);
      // Each slice is as wide as its share of the names, with a little air between slices.
      const total = used.reduce((s, g) => s + g.list.length + 3, 0);
      let at = -Math.PI / 2, radius = FIRST;
      used.forEach((g) => {
        const span = (g.list.length + 3) / total * TAU, air = Math.min(0.05, span * 0.18), mid = at + span / 2;
        g.x = Math.cos(mid) * MOD_R; g.y = Math.sin(mid) * MOD_R;
        g.list.sort((a, b) => b.drug - a.drug || b.links.length - a.links.length);
        g.spots = []; g.from = at + air * 0.6; g.till = at + span - air * 0.6;
        let r = FIRST, k = 0;
        while (k < g.list.length) {
          const room = Math.max(1, Math.floor((span - air * 2) * r / STEP)), here = Math.min(room, g.list.length - k);
          for (let j = 0; j < here; j++, k++) {
            const a = room === 1 ? mid : at + air + (span - air * 2) * (j + 0.5) / here;
            g.spots.push([g.list[k], Math.cos(a) * r, Math.sin(a) * r]);
          }
          radius = Math.max(radius, r);
          r += STEP;
        }
        g.rim = r - STEP + 11;
        at += span;
      });
      return { v, i, groups: used, r: radius + 12 };
    });

    // The books stand round one large ring, stretched to the shape of the screen. Each gets as much
    // of it as it needs, and the ring grows until no two clusters touch.
    const need = books.map((b) => b.r * 2 + 70), round = need.reduce((x, y) => x + y, 0);
    const path = [[0, -1, 0]];
    for (let i = 1; i <= 720; i++) {
      const a = -Math.PI / 2 + (i / 720) * TAU, p = [Math.cos(a) * shape, Math.sin(a)], last = path[i - 1];
      path.push([p[0], p[1], last[2] + Math.hypot(p[0] - last[0], p[1] - last[1])]);
    }
    const length = path[720][2], along = (f) => path.find((p) => p[2] >= (((f % 1) + 1) % 1) * length);
    const fractions = [];
    let at = -need[0] / round / 2;
    need.forEach((x) => { fractions.push(at + x / round / 2); at += x / round; });
    let R = round / length;
    const place = () => books.forEach((b, i) => { const p = along(fractions[i]); b.x = p[0] * R; b.y = p[1] * R; b.angle = Math.atan2(b.y, b.x); });
    const touching = () => books.some((b, i) => books.some((c, j) => j > i && Math.hypot(b.x - c.x, b.y - c.y) < b.r + c.r + 34));
    for (place(); touching(); place()) R *= 1.03;

    // x and y are where a thing is drawn now. hx and hy are where it belongs.
    const dots = new Array(names.length), hubs = [];
    books.forEach((b) => b.groups.forEach((g) => {
      const hub = { x: b.x + g.x, y: b.y + g.y, hx: b.x + g.x, hy: b.y + g.y, book: b, mod: g.mod, list: g.list, slice: g };
      hubs.push(hub);
      g.spots.forEach(([n, x, y]) => { dots[n.i] = { n, x: b.x + x, y: b.y + y, hx: b.x + x, hy: b.y + y, hub, size: 2.6 + Math.min(4.4, Math.sqrt(n.n) * 0.34) }; });
    }));
    return { books, dots, hubs, ringX: R * shape, ringY: R };
  }

  window.brainWeb = (host, ctx) => {
    const { names, vols, chs, mods, ties, bridges, texts, byName, progress, esc, to, hrefOf, quote } = ctx;
    // The list and the controls take different amounts of room in expanded
    // and embedded views. Choose a cached layout from the actual drawing area.
    const geometry = shape => {
      if (!built.has(shape)) built.set(shape, layout(ctx, shape));
      return built.get(shape);
    };
    let { books, dots, hubs, ringX, ringY } = geometry(keep.shape || .5);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let calm = motion.matches;
    let { done, shaky } = ctx;
    const learned = new Set(), unsure = new Set();
    const other = (l, n) => (l.a === n ? l.b : l.a);
    function readMarks(state) {
      ({ done, shaky } = state);
      learned.clear(); unsure.clear();
      const finished = new Set(chs.flatMap((c, i) => mods.every(m => m.c !== i || m.skip || done.has(m.i)) ? [i] : []));
      names.forEach(n => {
        if (n.places.some(([i]) => done.has(i)) || (!n.places.length && n.listed.some(c => finished.has(c)))) learned.add(n.i);
      });
      shaky.forEach(x => {
        const mod = mods.find(m => m.c === x.c && m.m === x.m);
        if (mod) unsure.add(mod.i);
      });
      books.forEach((b) => {
        const all = mods.filter((m) => b.v.parts.includes(m.c));
        b.done = all.length ? all.filter((m) => done.has(m.i)).length / all.length : 0;
        b.shaky = shaky.some((x) => b.v.parts.includes(x.c));
      });
    }
    readMarks(ctx);
    // Explained links, by the names they join.
    const explained = new Map();
    bridges.forEach((b) => [[b.a.i, b.b.i], [b.b.i, b.a.i]].forEach(([x, y]) => explained.set(x, [...(explained.get(x) || []), { to: y, b }])));
    const between = (i, j) => (explained.get(i) || []).find((x) => x.to === j)?.b;
    const neighbours = n => new Set([...n.links.map(l => other(l, n).i), ...(explained.get(n.i) || []).map(x => x.to)]);
    const taughtIn = (m) => names.filter((n) => n.places.some((p) => p[0] === m));

    host.innerHTML = `<div class="web">
      <nav class="tree" aria-label="Books and modules"><label class="vh" for="web-filter">Filter books and modules</label><input id="web-filter" type="search" placeholder="Filter: a module or a drug" autocomplete="off" spellcheck="false" /><div class="leaves"></div></nav>
      <div class="pane">
        <canvas class="back" aria-hidden="true"></canvas>
        <canvas class="base" tabindex="0" role="application" aria-label="Guild Atlas concept map. Arrow keys move, plus and minus zoom, 0 shows everything. Use the list of books, the search box or the path finder to reach any name."></canvas>
        <canvas class="over" aria-hidden="true"></canvas>
        <p class="mentat-note mono" hidden></p>
        <div class="map-coords mono" aria-hidden="true">ARRAKIS · DUNE SEA</div>
        <form class="route" hidden>
          <label class="vh" for="web-from">Path from</label><input id="web-from" list="web-names" placeholder="From" autocomplete="off" />
          <label class="vh" for="web-to">Path to</label><input id="web-to" list="web-names" placeholder="To" autocomplete="off" />
          <button type="submit" class="ctl solid">Find path</button>
          <p class="mono" role="status"></p>
        </form>
        <datalist id="web-names">${names.map((n) => `<option value="${esc(n.name)}"></option>`).join('')}</datalist>
        <div class="sift" role="group" aria-label="What the map shows" hidden>
          ${Object.entries(TYPES).map(([k, t]) => `<label class="ty-${k}"><input type="checkbox" data-type="${k}"${keep.off.has(k) ? '' : ' checked'} /><i class="ln" aria-hidden="true"></i>${t.label}</label>`).join('')}
          <label><input type="checkbox" data-flag="all"${keep.all ? ' checked' : ''} />Every automatic link</label>
          <label><input type="checkbox" data-flag="only"${keep.only ? ' checked' : ''} />Drugs only</label>
        </div>
        <section class="prescience" id="prescience" aria-labelledby="prescience-title" hidden>
          <h2 id="prescience-title"><span class="study-name"><span>Review next</span> <span>Prescience</span></span></h2>
          <p class="mono" role="status"></p>
          <ol></ol>
        </section>
        <div class="tools" role="toolbar" aria-label="Map controls">
          <button type="button" class="ctl books-btn" data-act="tree" aria-expanded="false">Books</button>
          <button type="button" class="ctl" data-act="in" aria-label="Zoom in">+</button>
          <button type="button" class="ctl" data-act="out" aria-label="Zoom out">−</button>
          <button type="button" class="ctl" data-act="fit">Fit</button>
          <button type="button" class="ctl" data-act="sift" aria-expanded="false">Links</button>
          <button type="button" class="ctl" data-act="route" aria-expanded="false">Path</button>
          <button type="button" class="ctl" data-act="mentat" aria-pressed="${keep.mentat}" title="Trace up to three explained links"><span class="study-name"><span>Trace</span> <span>Mentat</span></span></button>
          <button type="button" class="ctl" data-act="prescience" aria-expanded="false" aria-controls="prescience"><span class="study-name"><span>Review</span> <span>Prescience</span></span></button>
          <button type="button" class="ctl" data-act="full" aria-pressed="false">Expand</button>
        </div>
        <aside class="peek" aria-live="polite" hidden></aside>
      </div></div>`;

    const $ = (q) => host.querySelector(q);
    const web = $('.web'), pane = $('.pane'), canvas = $('.base'), tree = $('.tree'), peek = $('.peek'), routeBox = $('.route'), siftBox = $('.sift');
    const ranking = $('.prescience'), note = $('.mentat-note'), pathButton = $('[data-act="route"]');
    const g = canvas.getContext('2d'), o = $('.over').getContext('2d'), bg = $('.back').getContext('2d');
    let w = 0, h = 0, frame = 0, glide = 0, loop = 0, moving = 0, intro = false, hover = null, hoverMod = null, hoverBridge = null, focusNow = null, grab = null, preview = null, pointer = null, tint = '', colour = {};
    const view = keep.view || { x: 0, y: 0, k: 0.3 };
    let plotTop = 24, plotBottom = 0, gutter = 0, hoverBook = null, zoomGoal = null;

    // A missed name or shaky module overrides completion. Use the chapter
    // for legacy IDs and review modules that have no names on the map.
    function rankConcepts({ missed }) {
      const misses = new Set(missed.map(n => n.i));
      const broad = new Set(shaky.filter(x => !mods.some(m => m.c === x.c && m.m === x.m && !m.skip)).map(x => x.c));
      const recorded = done.size || shaky.length || misses.size;
      const scored = names.map(n => {
        const weak = n.places.some(([i]) => unsure.has(i) || broad.has(mods[i].c)) || n.listed.some(c => broad.has(c));
        const reason = misses.has(n.i) ? 'Missed' : weak ? 'Shaky' : '';
        return { n, reason, degree: neighbours(n).size, count: explained.get(n.i)?.length || 0 };
      });
      const unresolved = recorded ? scored.filter(x => x.reason || !learned.has(x.n.i)) : [];
      const overall = !unresolved.length;
      const top = (overall ? scored : unresolved).sort((a, b) =>
        Number(!!b.reason) - Number(!!a.reason) || b.degree - a.degree || b.count - a.count || a.n.i - b.n.i
      ).slice(0, 5);
      ranking.querySelector('p').textContent = overall
        ? (recorded ? 'All mastered' : 'No progress yet') + ' · Most connected overall'
        : 'Most connected unresolved concepts · Missed and shaky first';
      ranking.querySelector('ol').innerHTML = top.map(({ n, degree, reason }, i) =>
        `<li><button type="button" data-jump="${n.i}" aria-label="Jump to ${esc(n.name)}, ${degree} connections${reason ? ', ' + reason : ''}">
          <span class="mono">0${i + 1}</span><span>${esc(n.name)}<small class="mono">${degree} connection${degree === 1 ? '' : 's'}${reason ? ' · ' + reason : ''}</small></span>
        </button></li>`).join('');
    }
    function refresh(state) {
      readMarks(state);
      if (!ranking.hidden) rankConcepts(state);
      leaves(); redraw();
    }

    // ── The side list: books, their modules, progress, and a filter that also finds drugs ──
    const teach = new Map(), opened = new Set();
    names.forEach((n) => n.places.forEach((p) => teach.set(p[0], [...(teach.get(p[0]) || []), n])));
    function leaves() {
      const term = $('#web-filter').value.trim().toLowerCase();
      let lastSubject = '';
      const rows = books.map((b) => {
        const hits = b.groups.filter((x) => x.mod).map((x) => {
          if (!term) return [x, ''];
          const found = term.length > 1 ? (teach.get(x.mod.i) || []).filter((n) => [n.name, ...n.also].some((t) => t.toLowerCase().startsWith(term))) : [];
          return x.mod.title.toLowerCase().includes(term) || found.length ? [x, found.slice(0, 3).map((n) => n.name).join(', ')] : null;
        }).filter(Boolean);
        if (term && !hits.length) return '';
        const open = term ? true : opened.has(b.i), marks = shaky.filter((x) => b.v.parts.includes(x.c)).reduce((sum, x) => sum + x.n, 0);
        const kin = books.filter((x) => x.v.subject === b.v.subject), title = b.v.subject === lastSubject ? '' : `<p class="shelf-name" style="--tone:${b.tone}">${esc(b.v.subject)}<small>${kin.length} ${kin.length === 1 ? 'book' : 'books'}</small></p>`;
        lastSubject = b.v.subject;
        return `${title}<div class="leaf${open ? ' on' : ''}" style="--tone:${b.tone};--cloth:${b.v.cloth}"><button type="button" class="bk" data-vol="${b.i}" aria-expanded="${open}"><i class="mini" aria-hidden="true">${esc(b.v.code)}</i><span>${esc(b.v.title)}<i class="bar" style="--p:${b.done}" aria-hidden="true"></i></span><small>${marks ? `<i class="dotty" aria-hidden="true"></i>${marks} shaky · ` : ''}${term ? hits.length : b.v.names}</small></button>
          <ol${open ? '' : ' hidden'}>${hits.map(([x, found]) => `<li><button type="button" data-mod="${x.mod.i}"><small>${b.v.parts.length > 1 ? `${esc(chs[x.mod.c].code)} · ` : ''}${x.mod.m}</small><span>${esc(x.mod.title)}${found ? `<em>${esc(found)}</em>` : ''}</span><small class="marks">${unsure.has(x.mod.i) ? '<i class="dotty" aria-label="shaky"></i>' : ''}${done.has(x.mod.i) ? '<b aria-label="finished">✓</b>' : ''}${x.list.length}</small></button></li>`).join('')}</ol></div>`;
      }).join('');
      $('.leaves').innerHTML = rows || '<p class="none">No module or drug matches. <button type="button" class="ctl br" data-clear>Clear</button></p>';
      markTree();
    }
    /** Shows in the list what is chosen on the map, opening its book and bringing its module into view. */
    function markTree(sel = keep.sel) {
      const vol = sel?.vol ?? (sel?.name !== undefined ? names[sel.name].vol : sel?.mod !== undefined ? chs[mods[sel.mod].c].vol : undefined);
      if (vol !== undefined && sel.vol === undefined && !opened.has(vol)) { opened.clear(); opened.add(vol); return leaves(); }
      tree.querySelectorAll('[aria-current]').forEach((b) => b.removeAttribute('aria-current'));
      const mod = sel?.mod ?? (sel?.name !== undefined ? dots[sel.name].hub.mod?.i : undefined);
      const el = (mod !== undefined && tree.querySelector(`[data-mod="${mod}"]`)) || (vol !== undefined && tree.querySelector(`[data-vol="${vol}"]`));
      if (!el) return;
      el.setAttribute('aria-current', 'true');
      if (el.offsetTop < tree.scrollTop + 60 || el.offsetTop > tree.scrollTop + tree.clientHeight - 70) tree.scrollTo({ top: el.offsetTop - tree.clientHeight / 2, behavior: calm ? 'auto' : 'smooth' });
    }

    function colours() {
      const s = getComputedStyle(document.documentElement), v = (n) => s.getPropertyValue(n).trim();
      colour = {
        edge: v('--map-edge'), mastery: v('--map-mastery'), gold: v('--gold') || '#E2AC46',
        bg: v('--map-ground') || v('--paper'), ink: v('--ink-primary'), soft: v('--ink-secondary'), term: v('--ink-muted'),
        hot: v('--brand-red'), wash: v('--map-wash') || v('--teal-glass'), shade: v('--ink-secondary')
      };
      for (const type of Object.keys(TYPES)) colour[type] = v(`--link-${type}`);
      // Use the readable foreground variants for dots, numbers and progress on paper.
      const subjects = { Pharmacology: v('--map-pharma') || v('--positive'), Pathology: v('--negative') };
      books.forEach(b => { b.tone = subjects[b.v.subject] || v('--gold'); });
    }
    const sx = (x) => (x - view.x) * view.k + w / 2, sy = (y) => (y - view.y) * view.k + h / 2;
    const sized = () => Math.max(0.55, Math.min(2.4, view.k * 1.3));
    const hubSize = () => Math.max(2, Math.min(10.5, 6 * sized())), bookSize = () => Math.max(w < 500 ? 10 : 12, 27 * view.k);
    const overview = () => !keep.mentat && !keep.sel && view.k <= fitted() * 1.18;
    const detail = () => Math.max(0, Math.min(1, (view.k / fitted() - 1.18) / 1.25));
    const redraw = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const shown = (d) => d && (!keep.only || d.n.drug || (keep.sel?.jump && keep.sel.name === d.n.i));
    // A link bows towards the middle of the map, more for a long one.
    const bow = (a, b) => {
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, far = Math.hypot(mx, my) || 1, pull = Math.min(far * 0.9, Math.hypot(a.x - b.x, a.y - b.y) * 0.3);
      return [mx * (1 - pull / far), my * (1 - pull / far)];
    };
    const along = (a, b, u) => { const [cx, cy] = bow(a, b), v = 1 - u; return [sx(v * v * a.x + 2 * v * u * cx + u * u * b.x), sy(v * v * a.y + 2 * v * u * cy + u * u * b.y)]; };
    const trace = (c, a, b) => { const [cx, cy] = bow(a, b); c.beginPath(); c.moveTo(sx(a.x), sy(a.y)); c.quadraticCurveTo(sx(cx), sy(cy), sx(b.x), sy(b.y)); c.stroke(); };

    // Long routes can compress two landmarks into the same few pixels. Spread
    // just their displayed pins, leaving the underlying map positions intact.
    const pins = new Map();
    const pin = i => pins.get(i) || dots[i];
    function spacePins(focus) {
      pins.clear();
      if (!focus?.path && !(focus?.lens && keep.sel?.name !== undefined)) return;
      const ids = focus.path || (focus.centre?.i === keep.sel.name ? focus.set : mentat(keep.sel).set);
      for (const i of ids) pins.set(i, { ...dots[i] });
      const gap = 26 / view.k;
      for (let pass = 0; pass < 5; pass++) {
        for (const [i, a] of pins) for (const [j, b] of pins) {
          if (i >= j) continue;
          const dx = b.x - a.x, dy = b.y - a.y, distance = Math.hypot(dx, dy);
          if (!distance || distance >= gap) continue;
          const push = (gap - distance) / (2 * distance);
          a.x -= dx * push; a.y -= dy * push;
          b.x += dx * push; b.y += dy * push;
        }
      }
    }

    // Only hand-written, explained links can extend a causal chain. Breadth
    // first keeps each name on its shortest branch and avoids cycles.
    function mentat(sel) {
      const centre = names[sel?.name], set = new Set(), edges = new Set(), trails = [];
      if (!centre) {
        for (const b of bridges) {
          if (!visible(b) || (sel?.bridge !== undefined && sel.bridge !== b.i)) continue;
          edges.add(b); set.add(b.a.i); set.add(b.b.i);
        }
      } else {
        const queue = [[centre.i]];
        set.add(centre.i);
        for (const trail of queue) {
          const last = trail[trail.length - 1], before = set.size;
          if (trail.length <= 3) for (const { to, b } of explained.get(last) || []) {
            if (set.has(to) || !visible(b)) continue;
            edges.add(b); set.add(to); queue.push([...trail, to]);
          }
          if (trail.length > 1 && set.size === before) trails.push(trail);
        }
      }
      return { lens: true, centre, set, edges, trails };
    }
    /** The names a selection lights up. A pinned route has priority over hover. */
    function lit(sel) {
      if (sel?.path) return { path: sel.path, ends: true, set: new Set(sel.path) };
      if (keep.mentat) return mentat(sel);
      if (!sel) return null;
      if (sel.name !== undefined) { const n = names[sel.name]; return { centre: n, set: new Set([n.i, ...neighbours(n)]) }; }
      if (sel.bridge !== undefined) return { ends: true, set: new Set([bridges[sel.bridge].a.i, bridges[sel.bridge].b.i]) };
      // A module lights every name it teaches, including those that live in another module or book.
      const list = sel.mod !== undefined ? taughtIn(sel.mod) : names.filter((n) => n.vol === sel.vol);
      return { set: new Set(list.map((n) => n.i)), hub: sel.mod !== undefined ? hubs.find((u) => u.mod && u.mod.i === sel.mod) : null };
    }

    // ── The lower layer ──
    function draw() {
      frame = 0;
      if (!w) return;
      pane.classList.toggle('overview', overview());
      const chosen = keep.sel?.path ? keep.sel : hover !== null ? { name: hover } :
        hoverBook !== null ? { vol: hoverBook } : preview || keep.sel;
      const focus = focusNow = lit(chosen), k = view.k, scale = sized();
      spacePins(focus);
      note.hidden = !focus?.lens || !!keep.sel;
      if (!note.hidden) {
        const hint = focus.centre ? focus.centre.name + ' · ' + focus.edges.size + ' explained links'
          : focus.set.size ? 'Pick a name to trace up to three links.' : 'No explained links match. Change the Links filters.';
        if (note.textContent !== hint) note.textContent = hint;
      }
      // Zoomed in, the page takes a little of the nearest book's colour.
      const near = k > fitted() * 1.5 ? books.reduce((a, b) => (Math.hypot(b.x - view.x, b.y - view.y) < Math.hypot(a.x - view.x, a.y - view.y) ? b : a)).tone : '';
      if (near !== tint) { tint = near; pane.style.setProperty('--tint', tint || 'var(--paper)'); }
      g.clearRect(0, 0, w, h);
      g.lineCap = 'round';
      const mine = (u) => chosen && (chosen.vol === u.book.i || (u.mod && chosen.mod === u.mod.i));
      if (!focus?.lens) scaffolding(chosen, focus, k, mine);
      if (!overview()) drawNames(focus, k, scale);
      if (!focus?.lens) drawHubs(chosen, focus, mine);
      labels(focus, scale);
      g.globalAlpha = 1;
      if (!loop) paint(performance.now());
    }

    function scaffolding(chosen, focus, k, mine) {
      const line = (a, b, cx, cy) => { g.beginPath(); g.moveTo(sx(a.x), sy(a.y)); if (cx === undefined) g.lineTo(sx(b.x), sy(b.y)); else g.quadraticCurveTo(sx(cx), sy(cy), sx(b.x), sy(b.y)); g.stroke(); };

      // Orbits: the ring the books stand on, with others inside and outside it. Then a field of points
      // that drifts more slowly than the map, which gives it depth.
      g.strokeStyle = g.fillStyle = colour.ink; g.lineWidth = 1;
      [[0.34, 0.1, [1, 7]], [0.66, 0.1, [2, 10]], [1, 0.2, []], [1.42, 0.1, [1, 9]]].forEach(([f, alpha, dash]) => {
        g.globalAlpha = alpha; g.setLineDash(k < fitted() * 2 ? dash : []);
        g.beginPath(); g.ellipse(sx(0), sy(0), ringX * f * k, ringY * f * k, 0, 0, TAU); g.stroke();
      });
      g.setLineDash([]);
      const gap = 44, drift = (v) => (((-v * k * 0.35) % gap) + gap) % gap;
      g.globalAlpha = 0.09;
      for (let x = drift(view.x); x < w; x += gap) for (let y = drift(view.y); y < h; y += gap) g.fillRect(x, y, 1.5, 1.5);

      // Each module's slice is a petal in its book's shade, inside two fine rings.
      if (!overview()) hubs.forEach((u) => {
        const b = u.book, x = sx(b.x), y = sy(b.y), open = Math.hypot(u.x - b.x, u.y - b.y) / MOD_R, inner = (MOD_R + 14) * k * open, rim = u.slice.rim * k * open;
        if (rim <= inner || x + rim < 0 || y + rim < 0 || x - rim > w || y - rim > h) return;
        const picked = chosen && (chosen.vol === b.i || (u.mod && chosen.mod === u.mod.i));
        const fill = g.createRadialGradient(x, y, inner, x, y, rim);
        fill.addColorStop(0, `${b.tone}0d`); fill.addColorStop(1, b.tone);
        g.globalAlpha = picked ? 0.36 : focus ? 0.06 : b.groups.indexOf(u.slice) % 2 ? 0.17 : 0.27;
        g.fillStyle = fill;
        g.beginPath(); g.arc(x, y, rim, u.slice.from, u.slice.till); g.arc(x, y, inner, u.slice.till, u.slice.from, true); g.closePath(); g.fill();
        g.globalAlpha = picked ? 0.9 : focus ? 0.12 : 0.5; g.strokeStyle = picked && colour.edge ? colour.hot : b.tone; g.lineWidth = picked ? 2 : 1.1;
        g.beginPath(); g.arc(x, y, rim, u.slice.from, u.slice.till); g.stroke();
      });
      if (!overview()) books.forEach((b) => {
        const x = sx(b.x), y = sy(b.y);
        g.strokeStyle = b.tone; g.lineWidth = 1; g.globalAlpha = focus ? 0.12 : 0.45;
        g.beginPath(); g.arc(x, y, (MOD_R + 14) * k, 0, TAU); g.stroke();
        g.setLineDash([1, 5]); g.beginPath(); g.arc(x, y, (b.r + 9) * k, 0, TAU); g.stroke(); g.setLineDash([]);
      });

      // Books that share the most names, joined through the middle.
      const most = Math.max(...ties.filter((t) => t.main).map((t) => t.n));
      g.strokeStyle = colour.soft;
      ties.forEach((t) => {
        if (!t.main) return;
        const mine = chosen && (chosen.vol === t.a || chosen.vol === t.b);
        g.globalAlpha = mine ? 0.65 : focus ? 0.06 : 0.18;
        g.lineWidth = .7 + 2 * (t.n / most) ** 1.6;
        if (colour.edge) g.strokeStyle = mine ? colour.hot : colour.edge;
        else {
          const [p, q] = [books[t.a], books[t.b]], blend = g.createLinearGradient(sx(p.x), sy(p.y), sx(q.x), sy(q.y));
          blend.addColorStop(0, p.tone); blend.addColorStop(1, q.tone); g.strokeStyle = blend;
        }
        line(books[t.a], books[t.b], (books[t.a].x + books[t.b].x) * 0.18, (books[t.a].y + books[t.b].y) * 0.18);
      });

      if (keep.all && (!focus || focus.path) && !intro) {
        g.globalAlpha = focus ? 0.018 : 0.12; g.lineWidth = 0.8; g.strokeStyle = colour.term; g.beginPath();
        names.forEach((n) => n.links.forEach((l) => {
          if (l.a !== n || !shown(dots[l.a.i]) || !shown(dots[l.b.i])) return;
          g.moveTo(sx(dots[l.a.i].x), sy(dots[l.a.i].y)); g.lineTo(sx(dots[l.b.i].x), sy(dots[l.b.i].y));
        }));
        g.stroke();
      }

      if (overview()) return;
      // The skeleton: book to module, module to its names. The chosen book or module keeps its own.
      g.lineWidth = Math.min(1.2, 0.35 + k * 0.6);
      hubs.forEach((u) => {
        g.strokeStyle = colour.edge ? (mine(u) ? colour.hot : colour.edge) : u.book.tone;
        g.globalAlpha = mine(u) ? 0.55 : focus ? 0.07 : 0.3;
        line(u.book, u);
        g.globalAlpha = mine(u) ? 0.32 : focus ? 0.05 : 0.17;
        g.beginPath();
        u.list.forEach((n) => { const d = dots[n.i]; if (shown(d)) { g.moveTo(sx(u.x), sy(u.y)); g.lineTo(sx(d.x), sy(d.y)); } });
        g.stroke();
      });
      if (focus?.hub) {
        g.strokeStyle = colour.edge ? colour.hot : focus.hub.book.tone; g.lineWidth = 1; g.globalAlpha = 0.45;
        focus.set.forEach((i) => { const d = dots[i]; if (shown(d) && d.hub !== focus.hub) trace(g, focus.hub, d); });
      }
    }
    function drawNames(focus, k, scale) {
      const alpha = .18 + .82 * detail();
      dots.forEach((dot, i) => {
        if (!shown(dot) || (focus?.lens && !focus.set.has(i))) return;
        const d = pin(i);
        const x = sx(d.x), y = sy(d.y);
        if (x < -20 || y < -20 || x > w + 20 || y > h + 20) return;
        const on = !focus || focus.set.has(d.n.i), r = focus?.lens ? Math.max(4, d.size * scale) : d.size * scale * 0.82 * (focus?.ends && on ? 1.5 : 1);
        g.globalAlpha = on ? focus ? 1 : alpha : 0.12;
        const mastered = learned.has(d.n.i);
        const ink = mastered && colour.mastery ? colour.mastery : d.n.drug ? d.hub.book.tone : colour.term;
        // A translucent halo avoids a separate blur for each of the thousands of names.
        if (on && mastered && colour.mastery && k > .55) {
          g.fillStyle = colour.mastery + '30';
          g.beginPath(); g.arc(x, y, r + 4, 0, TAU); g.fill();
        }
        g.fillStyle = focus?.path && on ? colour.gold : focus?.centre === d.n ? colour.hot : ink;
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
        if (mastered && k > 0.55) { g.strokeStyle = colour.mastery || colour.ink; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r + 2, 0, TAU); g.stroke(); }
      });
    }
    function drawHubs(chosen, focus, mine) {
      // A still glow for completed modules and volume rings, confined to these strokes.
      if (colour.mastery) g.shadowColor = colour.mastery + '78';
      // Numbered module hubs: filled once finished, ringed if marked shaky.
      const r = hubSize(), opacity = detail();
      if (!overview()) hubs.forEach((u) => {
        const x = sx(u.x), y = sy(u.y), finished = u.mod && done.has(u.mod.i);
        g.globalAlpha = focus?.path ? 0.15 : !focus ? opacity : mine(u) ? 1 : 0.35;
        const tone = finished && colour.mastery ? colour.mastery : u.book.tone;
        g.fillStyle = finished && r >= 8 ? tone : colour.bg;
        g.strokeStyle = colour.edge && u.mod && chosen?.mod === u.mod.i ? colour.hot : tone;
        g.lineWidth = 1.6;
        if (finished && colour.mastery) g.shadowBlur = 7;
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
        if (finished && r < 8) { g.fillStyle = tone; g.beginPath(); g.arc(x, y, r * 0.55, 0, TAU); g.fill(); }
        if (finished && colour.mastery) g.shadowBlur = 0;
        if (u.mod && unsure.has(u.mod.i)) { g.strokeStyle = colour.hot; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r + 3, 0, TAU); g.stroke(); }
        if (u.mod && r >= 8) { g.fillStyle = finished ? colour.bg : colour.ink; g.font = "500 10px 'JetBrains Mono', monospace"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(u.mod.m, x, y + 0.5); }
      });
      // Book hubs, each with a ring that fills as its modules are finished.
      const alpha = focus?.path ? 0.15 : 1;
      const compact = overview() && w < 500 && plotBottom - plotTop < 396;
      books.forEach((b) => {
        const x = sx(b.x), y = sy(b.y), size = bookSize();
        const active = chosen?.vol === b.i;
        g.globalAlpha = alpha;
        g.fillStyle = active ? colour.hot : b.done === 1 && colour.mastery ? colour.mastery : b.tone;
        g.beginPath(); g.arc(x, y, size, 0, TAU); g.fill();
        g.strokeStyle = colour.bg; g.lineWidth = Math.max(0.8, size * 0.045); g.globalAlpha = alpha * 0.9;
        g.beginPath(); g.arc(x, y, size * 0.84, 0, TAU); g.stroke();
        g.fillStyle = colour.bg; g.globalAlpha = alpha; g.font = `600 ${Math.round(size * 0.98)}px 'JetBrains Mono', monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.v.code, x, y + size * 0.05);
        if (!compact) {
          g.strokeStyle = b.tone; g.lineWidth = 1.2; g.globalAlpha = alpha * 0.6;
          g.beginPath(); g.arc(x, y, size + 3.5, 0, TAU); g.stroke();
        }
        if (b.done) {
          g.globalAlpha = alpha; g.lineWidth = 2.5; g.strokeStyle = colour.mastery || b.tone;
          if (colour.mastery) g.shadowBlur = 7;
          g.beginPath(); g.arc(x, y, size + (compact ? 1 : 3.5), -Math.PI / 2, -Math.PI / 2 + TAU * b.done); g.stroke();
          if (colour.mastery) g.shadowBlur = 0;
        }
      });

    }

    // Words, most important first. One that would sit on another waits until you zoom in.
    const labelRects = [];
    let labelRoom;
    // Keep the two sides in ring order. Label centres may move vertically,
    // but their leaders never have to cross to reach another book.
    function bookLabels() {
      const small = w < 500, font = small ? 11.5 : w < 760 ? 13 : 14;
      g.font = '580 ' + font + 'px Inter, system-ui, sans-serif';
      g.textBaseline = 'middle';
      for (const side of [-1, 1]) {
        const column = books.filter(b => (b.x < 0 ? -1 : 1) === side).sort((a,b) => a.y - b.y);
        const step = Math.min(small ? 46 : 58, (plotBottom - plotTop - 20) / Math.max(1, column.length));
        let last = plotTop + 10 - step / 2;
        column.forEach((b, i) => {
          const x = sx(b.x), y = sy(b.y);
          const edge = Math.min(w / 2 - 8, ringX * view.k + (small ? 22 : 29));
          const anchor = sx(0) + side * edge;
          const room = (side < 0 ? anchor : w - anchor) - 10;
          const cy = Math.min(plotBottom - 10 - step * (column.length - i - .5), Math.max(last + step, y));
          last = cy;
          if (room < 24 || y < 0 || y > plotBottom || x < 0 || x > w) return;
          const active = b.i === (hoverBook ?? preview?.vol);
          const text = b.v.short.replace(/ Pharmacology$/, '').replace('Gastrointestinal', 'GI')
            .replace('Central Nervous System','CNS');
          const lines = [''];
          for (const word of text.split(' ')) {
            const next = (lines.at(-1) + ' ' + word).trim();
            if (lines.length < 2 && lines[0] && g.measureText(next).width > room) lines.push(word);
            else lines[lines.length - 1] = next;
          }
          const line = font + 3, half = Math.min(step / 2, Math.max(14, line * lines.length / 2 + 4));
          const width = Math.min(room, Math.max(...lines.map(s => g.measureText(s).width)));
          const left = side < 0 ? anchor - width : anchor;
          labelRects.push([left - 4, cy - half, left + width + 4, cy + half, { vol:b.i }]);
          g.globalAlpha = active ? 1 : .52;
          g.strokeStyle = b.tone; g.lineWidth = active ? 1.6 : 1;
          g.beginPath(); g.moveTo(x + side * (bookSize() + 5), y);
          g.lineTo(anchor - side * 5, cy); g.stroke();
          g.globalAlpha = 1; g.fillStyle = active ? b.tone : colour.ink;
          g.textAlign = side < 0 ? 'right' : 'left';
          lines.forEach((s,j) => g.fillText(s, anchor, cy + line * (j - (lines.length - 1) / 2), room));
        });
      }
    }
    function labels(focus, scale) {
      labelRects.length = 0;
      if (overview()) { bookLabels(); return; }
      const k = view.k;
      const right = labelRoom?.width ?? w, top = labelRoom?.top ?? 0;
      const bottom = labelRoom ? Math.min(plotBottom, top + labelRoom.height) : plotBottom;
      g.lineJoin = 'round'; g.strokeStyle = colour.bg;
      const write = (text, x, y, font, fill, align = 'center', force = false, target = null) => {
        g.font = font; g.textAlign = align; g.textBaseline = 'middle';
        let wide = g.measureText(text).width;
        const size = parseFloat(/(\d+(\.\d+)?)px/.exec(font)[1]);
        if (force && wide > right - 12) {
          while (text.length > 1 && g.measureText(text + '…').width > right - 12) text = text.slice(0, -1);
          text += '…';
          wide = g.measureText(text).width;
        }
        if (force && align === 'center' && x >= 0 && x <= right) {
          const pad = Math.min(right / 2, wide / 2 + 6);
          x = Math.max(pad, Math.min(right - pad, x));
        }
        const left = align === 'center' ? x - wide / 2 : align === 'right' ? x - wide : x;
        const space = [left - 3, y - size * 0.62, left + wide + 3, y + size * 0.62];
        if (space[0] < 0 || space[2] > right || space[1] < top || space[3] > bottom) return false;
        if (labelRects.some((t) => space[0] < t[2] && space[2] > t[0] && space[1] < t[3] && space[3] > t[1])) return false;
        if (!force && !focus?.lens && books.some(b => sx(b.x) > space[0]-bookSize()-4 && sx(b.x) < space[2]+bookSize()+4 && Math.abs(sy(b.y)-y) < bookSize()+size)) return false;
        labelRects.push([...space, target]);
        g.globalAlpha = 1; g.lineWidth = 4.5; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y);
        return true;
      };
      const centre = focus?.centre;
      if (centre && shown(dots[centre.i])) write(centre.name, sx(pin(centre.i).x), sy(pin(centre.i).y) - 18, "600 14px Inter, system-ui, sans-serif", colour.hot, 'center', true, {name:centre.i});
      if (focus?.lens || focus?.path) {
        // On long routes adjacent landmarks can be close together. Try both
        // sides of each dot and keep the complete sequence in the dossier.
        const font = "600 13px Inter, system-ui, sans-serif";
        g.font = font;
        // Before a term is selected, Trace draws the original dots without pins.
        const landmarks = [...focus.set].map(pin);
        if (!intro) focus.set.forEach(i => {
          const d = pin(i), x = sx(d.x), y = sy(d.y);
          if (d.n === centre || x < 0 || x > right || y < 0 || y > h) return;
          const pad = g.measureText(d.n.name).width / 2 + 5;
          const left = Math.max(pad, Math.min(right - pad, x));
          for (const [cx, cy] of [[left, y - 17], [left, y + 17], [x - pad - 6, y], [x + pad + 6, y]]) {
            if (cx < pad || cx + pad > right || cy < 9 || cy > h - 9) continue;
            if (landmarks.some(p => Math.abs(sx(p.x) - cx) < pad && Math.abs(sy(p.y) - cy) < 14)) continue;
            if (write(d.n.name, cx, cy, font, colour.ink, 'center', false, {name:i})) break;
          }
        });
        return;
      }
      if (focus?.ends && !intro) focus.set.forEach((i) => { const d = dots[i]; write(d.n.name, sx(d.x), sy(d.y) - d.size * scale * 1.3 - 11, "600 13.5px Inter, system-ui, sans-serif", colour.ink, 'center', true, {name:i}); });

      // Keep book names clear of the cluster as you move in from the overview.
      books.forEach((b) => {
        const c = Math.cos(b.angle), s = Math.sin(b.angle), out = b.r * k + 14;
        let x = sx(b.x) + c * out, y = sy(b.y) + s * out;
        let align = c > 0.35 ? 'left' : c < -0.35 ? 'right' : 'center';
        g.font = `580 ${w < 620 ? 13 : 15}px Inter, system-ui, sans-serif`;
        const title = b.v.short.replace(/ Pharmacology$/, '').replace('Gastrointestinal', 'GI');
        if (write(title, x, y, g.font, colour.ink, align, false, {vol:b.i})) return;
        if (k < fitted() * 2.5) {
          const dx = c > 0 ? out : -out;
          write(title, sx(b.x) + dx, sy(b.y), g.font, colour.ink, c > 0 ? 'left' : 'right', false, {vol:b.i});
        }
      });
      if (intro || focus?.ends) return;
      if (centre) {
        focus.set.forEach(i => { const d = dots[i]; if (d.n !== centre && shown(d)) write(d.n.name, sx(d.x), sy(d.y) + 11, "530 12px Inter, system-ui, sans-serif", colour.ink, 'center', false, {name:i}); });
        return;
      }
      const named = hubs.find((u) => u.mod && u.mod.i === (hoverMod ?? preview?.mod ?? keep.sel?.mod));
      if (named) write(`${named.mod.m}. ${named.mod.title.length > 56 ? `${named.mod.title.slice(0, 54)}…` : named.mod.title}`, sx(named.x), sy(named.y) - 22, "600 13.5px Inter, system-ui, sans-serif", colour.ink, 'center', true, {mod:named.mod.i});
      // A whole book lit up from afar: its main names stand round the outside, each on a fine leader.
      const vol = preview?.vol ?? keep.sel?.vol ?? (preview?.mod !== undefined ? vols.findIndex((v) => v.parts.includes(mods[preview.mod].c)) : undefined);
      if (focus && k <= 0.6 && vol !== undefined) {
        const b = books[vol], cx = sx(b.x), cy = sy(b.y), rim = (b.r + 12) * k, small = w < 620;
        const main = dots.filter((d) => shown(d) && d.hub.book === b && focus.set.has(d.n.i)).sort((x, y) => y.n.links.length - x.n.links.length || y.n.n - x.n.n).slice(0, 60);
        let put = 0;
        for (const d of main) {
          if (put >= (small ? 6 : 10)) break;
          const a = Math.atan2(d.y - b.y, d.x - b.x), c = Math.cos(a), n = Math.sin(a), x = cx + c * (rim + 12), y = cy + n * (rim + 12);
          if (!write(d.n.name, x + (c < 0 ? -4 : 4), y, `${d.n.drug ? 600 : 520} ${small ? 11 : 12}px Inter, system-ui, sans-serif`, d.n.drug ? b.tone : colour.soft, c < 0 ? 'right' : 'left', false, {name:d.n.i})) continue;
          g.strokeStyle = b.tone; g.lineWidth = 0.8; g.globalAlpha = 0.35;
          g.beginPath(); g.moveTo(sx(d.x), sy(d.y)); g.lineTo(x, y); g.stroke();
          g.strokeStyle = colour.bg; put++;
        }
        return;
      }
      if (k > 0.6 || focus) {
        const pool = dots.filter((d) => shown(d) && (!focus || focus.set.has(d.n.i))).filter((d) => { const x = sx(d.x), y = sy(d.y); return x > 0 && x < w && y > 0 && y < h; });
        pool.sort((a, b) => b.n.links.length - a.n.links.length || b.n.n - a.n.n);
        let written = 0;
        for (const d of pool) { if (written > 140) break; if (write(d.n.name, sx(d.x), sy(d.y) + d.size * scale + 7, `${d.n.drug ? 600 : 520} 12.5px Inter, system-ui, sans-serif`, d.n.drug ? colour.ink : colour.soft, 'center', false, {name:d.n.i})) written++; }
      }
    }

    // ── The upper layer: everything that moves ──
    const visible = (b) => !keep.off.has(b.type) && shown(dots[b.a.i]) && shown(dots[b.b.i]);
    function goldenPath(path, t) {
      // Trace from start to finish, independent of the bridge's stored direction.
      // Canvas lineDashOffset is the equivalent of SVG stroke-dashoffset.
      o.save();
      o.strokeStyle = o.fillStyle = colour.gold;
      for (let i = 1; i < path.length; i++) {
        const from = pin(path[i - 1]), to = pin(path[i]);
        const explained = between(path[i - 1], path[i]);
        o.lineWidth = 2.5; o.globalAlpha = calm ? 1 : 0.5;
        o.setLineDash(explained ? [] : [2, 5]); o.lineDashOffset = 0;
        trace(o, from, to);
        if (!calm) {
          o.lineWidth = 3.5; o.globalAlpha = 1;
          o.setLineDash(explained ? [12, 13] : [4, 16]); o.lineDashOffset = -t * 36;
          trace(o, from, to);
        }
      }
      o.setLineDash([]); o.globalAlpha = 1; o.lineWidth = 2;
      path.forEach((id, i) => {
        const d = pin(id), x = sx(d.x), y = sy(d.y);
        o.beginPath(); o.arc(x, y, i && i < path.length - 1 ? 4 : 6, 0, TAU);
        o.fillStyle = colour.bg; o.fill(); o.stroke();
      });
      o.restore();
    }
    function paint(now) {
      loop = 0;
      if (!w) return;
      const t = calm ? 0 : now / 1000, focus = focusNow, path = focus?.path;
      // The page behind: slow washes of colour, and light from each book that breathes. All of it is soft,
      // so it is drawn on a canvas a fifth of the size and stretched.
      bg.clearRect(0, 0, w + 10, h + 10);   // its pixels are large, so clear past the edge
      if (w > 0) {
        const wash = (x, y, r, tint, alpha) => { const fill = bg.createRadialGradient(x, y, 0, x, y, r); fill.addColorStop(0, tint); fill.addColorStop(1, `${tint}00`); bg.globalAlpha = alpha; bg.fillStyle = fill; bg.fillRect(0, 0, w + 10, h + 10); };
        const far = Math.max(w, h), s = (v) => Math.sin(t * 0.09 + v);
        wash(w * (0.18 + 0.08 * s(0)), h * (0.2 + 0.1 * s(2)), far * 0.5, colour.wash, 0.065);
        wash(w * (0.84 + 0.07 * s(4)), h * (0.26 + 0.12 * s(1)), far * 0.46, colour.shade, 0.055);
        wash(w * (0.55 + 0.1 * s(3)), h * (0.95 + 0.06 * s(5)), far * 0.5, colour.wash, 0.045);
      }
      const picked = hoverBook !== null ? {vol:hoverBook} : hover === null ? preview || keep.sel : null;
      const light = (x, y, r, tone, alpha) => {
        if (x < -r || y < -r || x > w + r || y > h + r) return;
        const glow = bg.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, tone); glow.addColorStop(1, `${tone}00`);
        bg.globalAlpha = alpha; bg.fillStyle = glow;
        bg.beginPath(); bg.arc(x, y, r, 0, TAU); bg.fill();
      };
      books.forEach((b, i) => {
        const on = picked && picked.vol === b.i, breath = calm ? 0 : Math.sin(t * 0.7 + i * 1.3) * 0.12;
        light(sx(b.x), sy(b.y), b.r * view.k * (1.35 + breath) * (on ? 1.3 : 1), b.tone, on ? 0.3 : focus ? 0.05 : 0.14);
      });
      if (pointer && !calm) light(pointer[0], pointer[1], 230, colour.soft, 0.1);   // a soft light under the mouse
      bg.globalAlpha = 1;

      o.clearRect(0, 0, w, h);
      o.lineCap = 'round';
      if (!intro) {
        const flowing = (ink) => { o.setLineDash([3, 5]); o.lineDashOffset = -t * 14; o.strokeStyle = ink; };
        // The automatic links of the chosen name flow outwards from it.
        if (!focus?.lens && focus?.centre && shown(dots[focus.centre.i])) {
          const c = dots[focus.centre.i];
          flowing(colour.term); o.lineWidth = 1.25; o.globalAlpha = focus.set.size > 30 ? 0.45 : 0.82;
          focus.centre.links.forEach((l) => { const d = dots[other(l, focus.centre).i]; if (shown(d) && !between(c.n.i, d.n.i)) trace(o, c, d); });
        }
        const wide = overview();
        const drawn = new Set();
        bridges.forEach((b, i) => {
          if (!visible(b) || (focus?.lens && !focus.edges.has(b))) return;
          const a = wide ? books[b.a.vol] : pin(b.a.i), z = wide ? books[b.b.vol] : pin(b.b.i);
          if (wide) {
            const key = Math.min(a.i,z.i) + '/' + Math.max(a.i,z.i) + b.type;
            if (a === z || drawn.has(key)) return;
            drawn.add(key);
          }
          const chosen = !path && ((hover === null && keep.sel?.bridge === i) || hoverBridge === i);
          const near = wide ? picked?.vol === a.i || picked?.vol === z.i :
            focus?.centre && (focus.centre.i === b.a.i || focus.centre.i === b.b.i);
          o.globalAlpha = chosen || near || focus?.lens ? 1 : focus ? 0.12 : wide ? .35 : .52;
          o.strokeStyle = o.fillStyle = colour[b.type];
          o.lineWidth = chosen ? 3.2 : near ? 2 : wide ? 1 : 1.35;
          o.setLineDash(TYPES[b.type].dash); o.lineDashOffset = 0;
          trace(o, a, z);
          if (!calm && (chosen || near)) {
            const [x, y] = along(a, z, (t * 0.2 + i * 0.137) % 1);
            o.setLineDash([]); o.beginPath(); o.arc(x, y, chosen ? 4.2 : 2.6, 0, TAU); o.fill();
          }
        });
        if (path) goldenPath(path, t);
        // Keep animated links behind the labels and numbered book hubs.
        labelRects.forEach(([x, y, right, bottom]) => o.clearRect(x, y, right - x, bottom - y));
        o.save();
        o.globalCompositeOperation = 'destination-out';
        o.globalAlpha = 1;
        o.beginPath();
        if (!path && !focus?.lens) books.forEach(b => {
          const x = sx(b.x), y = sy(b.y), r = bookSize();
          o.moveTo(x + r, y); o.arc(x, y, r, 0, TAU);
        });
        o.fill();
        o.restore();
        o.setLineDash([]);
        const ring = (x, y, r, alpha) => { o.globalAlpha = alpha; o.beginPath(); o.arc(sx(x), sy(y), r, 0, TAU); o.stroke(); };
        if (!calm && !path && !focus?.lens) {   // shaky modules and their books pulse in crimson
          const beat = (t % 1.9) / 1.9;
          o.strokeStyle = colour.hot; o.lineWidth = 2;
          if (!wide) hubs.forEach((u) => { if (u.mod && unsure.has(u.mod.i)) ring(u.x, u.y, hubSize() + 3 + beat * 13, 1 - beat); });
          books.forEach((b) => { if (b.shaky) ring(b.x, b.y, bookSize() + 4 + beat * 18, (1 - beat) * 0.8); });
        }
        const c = focus?.centre && pin(focus.centre.i);
        if (c && shown(c)) { o.strokeStyle = colour.hot; o.lineWidth = 1.5; ring(c.x, c.y, c.size * sized() * 0.82 + 5 + (calm ? 0 : Math.sin(t * 3) * 1.6), 0.85); }
      }
      o.globalAlpha = 1;
      if (!calm && !document.hidden && (!overview() || picked || hoverBridge !== null || unsure.size)) loop = requestAnimationFrame(paint);
    }
    const wake = () => { if (!loop && !document.hidden) loop = requestAnimationFrame(paint); };
    document.addEventListener('visibilitychange', wake);

    // On the first visit, each book opens out from its centre.
    function bloom() {
      intro = true;
      const start = performance.now(), far = Math.max(...books.map((b) => b.r));
      const tick = (now) => {
        const t = Math.min(1, (now - start) / 1200);
        const put = (p, b) => { const e = ease(Math.max(0, Math.min(1, (t - Math.hypot(p.hx - b.x, p.hy - b.y) / far * 0.45) / 0.55))); p.x = b.x + (p.hx - b.x) * e; p.y = b.y + (p.hy - b.y) * e; };
        hubs.forEach((u) => put(u, u.book)); dots.forEach((d) => put(d, d.hub.book));
        if (t === 1) { intro = false; keep.intro = true; }
        draw();
        moving = t < 1 ? requestAnimationFrame(tick) : 0;
      };
      moving = requestAnimationFrame(tick);
    }
    const settle = () => { cancelAnimationFrame(moving); intro = false; [...dots, ...hubs].forEach((p) => { p.x = p.hx; p.y = p.hy; }); };
    const motionChanged = () => {
      calm = motion.matches;
      if (calm) settle();
      redraw();
    };
    motion.addEventListener('change', motionChanged);

    // ── Moving about ──
    // Everything in view, leaving room round the edge for the book titles.
    const fitted = () => Math.max(.01, Math.min((w / 2 - gutter) / ringX, (plotBottom - plotTop - 52) / (ringY * 2)));
    // Measure once on selection. The dossier docks below the graph or to its right.
    function freeSpace() {
      const docked = peek.offsetWidth > 0, below = docked && peek.offsetLeft < 20;
      const top = routeBox.hidden ? 0 : routeBox.offsetTop + routeBox.offsetHeight;
      return { top, width: !docked || below ? w : peek.offsetLeft, height: (below ? peek.offsetTop : $('.tools').offsetTop) - top };
    }
    function stopGlide() {
      cancelAnimationFrame(glide);
      glide = 0; zoomGoal = null;
    }
    function flyTo(x, y, k, space = keep.sel && freeSpace(), duration = 420) {
      stopGlide();
      if (space) {
        x += (w - space.width) / (2 * k);
        y += (h - space.height - 2 * space.top) / (2 * k);
      }
      const from = { ...view }, start = performance.now();
      const tick = (now) => {
        const t = calm ? 1 : Math.max(0, Math.min(1, (now - start) / duration)), e = ease(t);
        view.x = from.x + (x - from.x) * e; view.y = from.y + (y - from.y) * e; view.k = from.k * (k / from.k) ** e;
        redraw();
        if (t < 1) glide = requestAnimationFrame(tick);
        else { glide = 0; zoomGoal = null; }
      };
      glide = requestAnimationFrame(tick);
    }
    // Sits a little high, clear of the buttons along the bottom.
    const home = () => (h - plotBottom - plotTop) / (2 * fitted());
    const fit = () => flyTo(0, home(), fitted());
    /** Brings a set of points into view. */
    function show(points, most = 2) {
      const xs = points.map((p) => p.x), ys = points.map((p) => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const space = freeSpace();
      const k = Math.min(most, (space.width - 90) / (x1 - x0 || 1), (space.height - 82) / (y1 - y0 || 1));
      flyTo((x0 + x1) / 2, (y0 + y1) / 2, Math.max(0.01, k), space);
    }
    function zoom(by, x, y) {
      navigation.visit(null);
      const button = x === undefined;
      const floor = w < 500 && !keep.sel && !keep.mentat ? 1 : .7;
      const k = Math.min(3.2, Math.max(fitted() * floor, (button && zoomGoal || view.k) * by));
      if (button) {
        const space = keep.sel && freeSpace();
        x = space ? space.width / 2 : w / 2;
        y = space ? space.top + space.height / 2 : (plotBottom + plotTop) / 2;
      }
      const cx = view.x + (x - w / 2) * (1 / view.k - 1 / k);
      const cy = view.y + (y - h / 2) * (1 / view.k - 1 / k);
      if (button && !calm) {
        flyTo(cx, cy, k, null, 260);
        zoomGoal = k;
      } else {
        stopGlide();
        view.x = cx; view.y = cy; view.k = k; redraw();
      }
    }

    // ── Finding a path between two names ──
    // Shortest explained route first. Only fall back to shared text if the
    // explained graph is disconnected, with no frequency cutoff on reachability.
    function pathBetween(from, goal) {
      const walk = (next) => {
        const came = new Map([[from, -1]]), queue = [from];
        for (const i of queue) {
          if (i === goal) { const out = []; for (let j = goal; j !== -1; j = came.get(j)) out.unshift(j); return out; }
          next(i).forEach((j) => { if (!came.has(j)) { came.set(j, i); queue.push(j); } });
        }
        return null;
      };
      const sure = (i) => (explained.get(i) || []).map((x) => x.to);
      return walk(sure) || walk((i) => [...sure(i), ...names[i].links.map((l) => other(l, names[i]).i)]);
    }
    const guess = (text) => {
      const t = text.trim().toLowerCase();
      return !t ? null : byName.get(t) || names.filter((n) => [n.name, ...n.also].some((s) => s.toLowerCase().startsWith(t))).sort((a, b) => b.n - a.n)[0] || null;
    };
    routeBox.addEventListener('input', () => { routeBox.querySelector('p').textContent = ''; });
    routeBox.addEventListener('submit', (e) => {
      e.preventDefault();
      const a = guess($('#web-from').value), b = guess($('#web-to').value), say = routeBox.querySelector('p');
      if (!a || !b || a === b) { say.textContent = 'Choose two different names from the list.'; return; }
      const path = pathBetween(a.i, b.i);
      if (!path) { say.textContent = `No path found from ${a.name} to ${b.name}.`; return; }
      $('#web-from').value = a.name; $('#web-to').value = b.name; say.textContent = '';
      panel('', false);
      select({ path });
      peek.querySelector('[data-act="clear-path"]').focus({ preventScroll: true });
    });

    // ── The card ──
    const kind = (b) => `<p class="mono kind ty-${b.type}"><i class="ln" aria-hidden="true"></i>${TYPES[b.type].label}</p>`;
    const where = (n) => n.places.slice(0, 2).map(([m, anchor]) => `<a href="${hrefOf(mods[m].c, anchor)}">${esc(chs[mods[m].c].short)}, module ${mods[m].m} →</a>`).join('');
    function card(sel) {
      const close = '<button type="button" class="ctl br" data-act="close">Close</button>';
      if (sel.bridge !== undefined) {
        const b = bridges[sel.bridge];
        return `${kind(b)}<h2>${esc(b.a.name)} and ${esc(b.b.name)}</h2><p class="why">${esc(b.q)}</p>
          <div class="acts"><button type="button" class="ctl solid" data-act="reveal" aria-expanded="false">Show answer</button>${close}</div>
          <div class="answer ty-${b.type}" hidden><ol class="chain">${b.chain.map((s, i) => `<li style="--i:${i}">${esc(s)}</li>`).join('')}</ol>
            <p class="pearl" style="--i:${b.chain.length}"><b>Pearl.</b> ${esc(b.pearl)}</p>
            ${b.quotes.length ? `<h3>Your chapters say</h3>${b.quotes.map((id) => quote(id, b.a, b.b)).join('')}` : ''}
            <h3>${b.std ? 'Standard teaching. Not yet in a chapter' : 'Taught in'}</h3><p class="taught">${where(b.a)}${where(b.b)}</p>
            <div class="names"><button type="button" class="name" data-name="${b.a.i}">${esc(b.a.name)}</button><button type="button" class="name" data-name="${b.b.i}">${esc(b.b.name)}</button></div></div>`;
      }
      if (sel.path) {
        const hops = sel.path.slice(1).map((j, i) => [names[sel.path[i]], names[j]]), sure = hops.filter(([a, b]) => between(a.i, b.i)).length;
        return `<div class="path-head"><strong>Golden Path</strong><button type="button" class="ctl br" data-act="clear-path">Clear path</button></div>
          <h2>${sel.path.map(i => esc(names[i].name)).join(' → ')}</h2>
          <details><summary class="mono">${sure} explained · ${hops.length - sure} automatic</summary>
          ${sure < hops.length ? '<p class="mono">Dotted steps only share a sentence or table row. Check the passage for context.</p>' : ''}
          <ol class="hops">${hops.map(([a, b]) => {
            const link = between(a.i, b.i), auto = a.links.find((l) => other(l, a) === b);
            return link ? `<li><button type="button" class="ty-${link.type}" data-bridge="${link.i}"><i class="ln" aria-hidden="true"></i><span><b>${esc(a.name)} → ${esc(b.name)}</b>${esc(link.q)}</span></button></li>`
              : `<li><a href="${to(a)}"><i class="ln auto" aria-hidden="true"></i><span><b>${esc(a.name)} → ${esc(b.name)}</b>${esc(auto ? texts[auto.ids[0]][0] : '')}</span></a></li>`;
          }).join('')}</ol></details>`;
      }
      if (sel.name !== undefined) {
        const n = names[sel.name], d = dots[n.i];
        const actions = `<div class="acts"><a class="ctl solid" href="${to(n)}">Read sentences</a><button type="button" class="ctl line" data-act="from" data-from="${n.i}">Path from here</button><button type="button" class="ctl line" data-anki-name="${esc(n.name)}" hidden></button>${close}</div>`;
        if (keep.mentat) {
          const { trails } = mentat(sel);
          return `<p class="mono">Trace · Up to 3 steps</p><h2>${esc(n.name)}</h2>
            ${trails.length ? `<p class="mono">Choose a link to test the connection.</p>
            <ol class="mentat-list">${trails.map(trail => `<li>${esc(n.name)}${trail.slice(1).map((id, i) => {
              const link = between(trail[i], id);
              return `<button type="button" data-bridge="${link.i}" class="ty-${link.type}" aria-label="${esc(link.q)}"><i class="ln" aria-hidden="true"></i>${esc(names[id].name)}</button>`;
            }).join('')}</li>`).join('')}</ol>` : '<p class="def">No explained links here with the current filters. Check Links or turn off Trace (Mentat) to see shared passages.</p>'}${actions}`;
        }
        const why = explained.get(n.i) || [], linked = n.links.slice(0, 10).map((l) => other(l, n)).filter((x) => !between(n.i, x.i));
        return `<p class="mono">${n.drug ? 'Drug' : 'Term'} · ${esc(vols[n.vol].short)}${d.hub.mod ? `, module ${d.hub.mod.m}` : ''}</p><h2>${esc(n.name)}</h2>${n.def ? `<p class="def">${esc(n.def)}</p>` : ''}
          ${why.length ? `<h3>Explained links</h3><ol class="hops">${why.map((x) => `<li><button type="button" class="ty-${x.b.type}" data-bridge="${x.b.i}"><i class="ln" aria-hidden="true"></i><span><b>${esc(names[x.to].name)}</b>${esc(x.b.q)}</span></button></li>`).join('')}</ol>` : ''}
          ${linked.length ? `<h3>Appears with</h3><div class="names">${linked.map((x) => `<button type="button" class="name ${x.drug ? 'drug' : 'term'}" data-name="${x.i}">${esc(x.name)}</button>`).join('')}</div>` : why.length ? '' : '<p class="def">No links found for this name.</p>'}
          ${actions}`;
      }
      if (sel.mod !== undefined) {
        const m = mods[sel.mod], all = taughtIn(sel.mod).sort((a, b) => b.drug - a.drug || b.links.length - a.links.length);
        return `<p class="mono">${esc(chs[m.c].short)}, module ${m.m} · teaches ${all.length} names</p><h2>${esc(m.title)}</h2>
          <div class="names">${all.slice(0, 14).map((x) => `<button type="button" class="name ${x.drug ? 'drug' : 'term'}" data-name="${x.i}">${esc(x.name)}</button>`).join('')}</div>
          <div class="acts"><a class="ctl solid" href="${hrefOf(m.c, m.a)}">Open module</a>${close}</div>`;
      }
      const b = books[sel.vol], inside = bridges.filter((x) => x.a.vol === sel.vol || x.b.vol === sel.vol).length;
      return `<p class="mono">${b.v.names} names · ${b.groups.filter((x) => x.mod).length} modules · ${inside} explained links</p><h2>${esc(b.v.title)}</h2>
        <div class="acts"><a class="ctl solid" href="#v=${encodeURIComponent(b.v.id)}">Read as a list</a>${close}</div>`;
    }
    function select(sel, move = true) {
      if (intro) settle();
      if (sel && move) navigation.visit({sel, mentat: keep.mentat});
      keep.sel = sel; hover = hoverMod = hoverBridge = hoverBook = null;
      preview = null;
      pathButton.classList.toggle('active', !!sel?.path);
      peek.classList.toggle('golden', !!sel?.path);
      markTree();
      if (!sel) { peek.hidden = true; labelRoom = null; redraw(); return; }
      const heading = sel.path ? '' : '<div class="peek-heading"><span class="study-name"><span>MAP DETAILS</span> <span>MENTAT DOSSIER</span></span></div>';
      peek.innerHTML = heading + card(sel);
      peek.hidden = false;
      peek.classList.remove('in'); void peek.offsetWidth; peek.classList.add('in');
      peek.scrollTop = 0;
      labelRoom = freeSpace();
      if (move) {
        if (sel.bridge !== undefined) show([dots[bridges[sel.bridge].a.i], dots[bridges[sel.bridge].b.i]], 1.3);
        else if (sel.path) show(sel.path.map((i) => dots[i]), 1.3);
        else if (sel.name !== undefined && keep.mentat) show([...mentat(sel).set].map(i => dots[i]), 1.3);
        else if (sel.name !== undefined) flyTo(dots[sel.name].x, dots[sel.name].y, Math.max(sel.jump ? 0 : view.k, w < 620 ? 0.7 : 0.9));
        else if (sel.mod !== undefined) { const u = hubs.find((x) => x.mod && x.mod.i === sel.mod); if (u) show([u.book, u, ...u.list.map((n) => dots[n.i])]); }
        else {
          const space = labelRoom, b = books[sel.vol];
          flyTo(b.x, b.y, Math.min(2, Math.max(100, Math.min(space.width, space.height)) / (b.r * 2.3)), space);
        }
      }
      redraw();
    }
    function openBook(i, force) {
      if (force || !opened.has(i)) { opened.clear(); opened.add(i); } else opened.delete(i);
      leaves();
    }
    const panels = { tree: [web, null], sift: [null, siftBox], route: [null, routeBox], prescience: [null, ranking] };
    function panel(name, on) {
      Object.entries(panels).forEach(([k, [, el]]) => {
        const open = k === name && on;
        if (k === 'tree') web.classList.toggle('open', open); else el.hidden = !open;
        $(`[data-act="${k}"]`).setAttribute('aria-expanded', open);
      });
      if (!ranking.hidden) refresh(progress());
    }
    const isOpen = (name) => $(`[data-act="${name}"]`).getAttribute('aria-expanded') === 'true';

    tree.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if ('clear' in b.dataset) { $('#web-filter').value = ''; leaves(); $('#web-filter').focus(); }
      else if (b.dataset.vol) { const i = Number(b.dataset.vol); openBook(i); select({ vol: i }); tree.querySelector(`[data-vol="${i}"]`)?.focus({ preventScroll: true }); }
      else { select({ mod: Number(b.dataset.mod) }); panel('tree', false); }
    });
    $('#web-filter').addEventListener('input', leaves);
    // Pointing at a book or module lights it on the map before you choose it.
    const peekAt = (el) => {
      const b = el?.closest?.('button[data-vol], button[data-mod]'), next = !b ? null : b.dataset.vol ? { vol: Number(b.dataset.vol) } : { mod: Number(b.dataset.mod) };
      if (JSON.stringify(next) !== JSON.stringify(preview)) { preview = next; redraw(); }
    };
    tree.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') peekAt(e.target); });
    tree.addEventListener('pointerleave', () => peekAt(null));
    tree.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) peekAt(e.target); });
    tree.addEventListener('focusout', () => peekAt(null));
    tree.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && e.target.id === 'web-filter' && e.target.value) { e.target.value = ''; leaves(); e.stopPropagation(); return; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const stops = [...tree.querySelectorAll('input, button')].filter((x) => x.offsetParent), i = stops.indexOf(document.activeElement);
      e.preventDefault();
      stops[Math.max(0, Math.min(stops.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
    });
    function full(on) {
      web.classList.toggle('full', on);
      document.documentElement.classList.toggle('web-full', on);
      const b = $('[data-act="full"]');
      b.setAttribute('aria-pressed', on); b.textContent = on ? 'Shrink' : 'Expand';
    }
    function setMentat(on) {
      keep.mentat = on;
      $('[data-act="mentat"]').setAttribute('aria-pressed', on);
    }
    function closeTools() {
      const open = Object.keys(panels).find(isOpen);
      if (!open) return false;
      panel('', false);
      $(`[data-act="${open}"]`).focus({preventScroll:true});
      return true;
    }
    function restoreSelection(place) {
      panel('', false);
      let sel = place?.sel;
      // A restored tab may have been opened against an older graph.
      if (sel && !(books[sel.vol] || mods[sel.mod] || names[sel.name] ||
          bridges[sel.bridge] || sel.path?.every(i => names[i]))) sel = null;
      setMentat(!!sel && !!place.mentat);
      if (sel?.vol !== undefined) openBook(sel.vol, true);
      if (sel?.mod !== undefined) openBook(vols.findIndex(v => v.parts.includes(mods[sel.mod].c)), true);
      select(sel || null);
      if (!sel) fit();
    }
    const navigation = window.mbbsObjectHistory('mbbsConceptMap', {
      active: () => !location.hash || location.hash === '#map',
      same: (a, b) => a.sel.name !== undefined ? a.sel.name === b.sel.name : JSON.stringify(a.sel) === JSON.stringify(b.sel),
      restore: restoreSelection,
      dismiss: closeTools
    });
    function resetMap() {
      navigation.reset();
      restoreSelection(null);
    }
    pane.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.type === 'submit') return;
      const act = b.dataset.act;
      if (b.dataset.bridge) select({ bridge: Number(b.dataset.bridge) });
      else if (b.dataset.name) select({ name: Number(b.dataset.name) });
      else if (act === 'in') zoom(1.4);
      else if (act === 'out') zoom(1 / 1.4);
      else if (act === 'fit') resetMap();
      else if (act === 'full') full(!web.classList.contains('full'));
      else if (act === 'mentat') {
        panel('', false);
        setMentat(!keep.mentat);
        const sel = keep.sel?.path ? { name: keep.sel.path[0] } : keep.sel;
        select(sel);
        if (!sel) {
          if (keep.mentat) navigation.visit(null); else navigation.reset();
          fit();
        }
      }
      else if (b.dataset.jump !== undefined) {
        panel('', false);
        const name = Number(b.dataset.jump);
        // A jump always shows the immediate neighbourhood, including co-mentions.
        setMentat(false);
        select({ name, jump: true });
        canvas.focus({ preventScroll: true });
      }
      else if (act === 'clear-path') {
        routeBox.reset();
        routeBox.querySelector('p').textContent = '';
        resetMap();
        pathButton.focus({ preventScroll: true });
      }
      else if (Object.hasOwn(panels, act)) {
        panel(act, !isOpen(act));
        if (act === 'route' && isOpen(act)) $('#web-from').focus();
        if (act === 'prescience' && isOpen(act)) ranking.querySelector('button')?.focus({ preventScroll: true });
      }
      else if (act === 'from') { panel('route', true); $('#web-from').value = names[b.dataset.from].name; $('#web-to').value = ''; $('#web-to').focus(); }
      else if (act === 'reveal') { const a = peek.querySelector('.answer'); a.hidden = false; b.setAttribute('aria-expanded', 'true'); b.hidden = true; a.querySelector('li').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }
      else if (act === 'close') { select(null); canvas.focus({ preventScroll: true }); }
    });
    siftBox.addEventListener('change', (e) => {
      const { type, flag } = e.target.dataset;
      if (type) keep.off[e.target.checked ? 'delete' : 'add'](type); else keep[flag] = e.target.checked;
      if (keep.mentat && keep.sel?.name !== undefined) select(keep.sel);
      redraw();
    });

    const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    /** The book, dot, module or explained link under the finger. */
    function pickAt(x, y, slack) {
      const label = labelRects.find(([l,t,r,b]) => x >= l && x <= r && y >= t && y <= b);
      if (label) return label[4];
      let best = null, near = slack;
      const test = (px, py, what) => { const d = Math.hypot(sx(px) - x, sy(py) - y); if (d < near) { near = d; best = what; } };
      const lens = focusNow?.lens ? focusNow : null;
      const wide = overview();
      if (!lens) {
        near = Math.max(slack, bookSize() + 4);
        books.forEach(b => test(b.x,b.y,{vol:b.i}));
        if (best && (wide || near < bookSize())) return best;
      }
      if (!wide) {
        dots.forEach((d, i) => { if (shown(d) && (!lens || lens.set.has(i))) test(pin(i).x, pin(i).y, { name: i }); });
        if (!lens) hubs.forEach((u) => { if (u.mod) test(u.x, u.y, { mod: u.mod.i }); });
      }
      if (best) return best;
      near = Math.max(7, slack * 0.6);
      bridges.forEach((b, i) => {
        if (!visible(b) || (lens && !lens.edges.has(b))) return;
        const a = wide ? books[b.a.vol] : pin(b.a.i), z = wide ? books[b.b.vol] : pin(b.b.i);
        if (a === z) return;
        for (let u = .04; u < 1; u += .04) {
          const [px, py] = along(a, z, u), d = Math.hypot(px - x, py - y);
          if (d < near) { near = d; best = { bridge:i }; }
        }
      });
      if (best) return best;
      // Zoomed far out, a tap anywhere on a cluster means that book.
      if (!lens && view.k < fitted() * 1.6) { const b = books.find((c) => Math.hypot(sx(c.x) - x, sy(c.y) - y) < c.r * view.k + 4); if (b) return { vol: b.i }; }
      return null;
    }

    const fingers = new Map();
    let travelled = 0;
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      stopGlide();
      const p = at(e), got = fingers.size || e.pointerType === 'touch' || intro ? null : pickAt(...p, 9);
      // With a mouse or pen, a dot can be pulled aside to see what is tied to it. It goes home when let go.
      grab = got && got.name !== undefined && view.k > fitted() * 1.6 ? dots[got.name] : null;
      travelled = fingers.size ? 99 : 0;
      fingers.set(e.pointerId, p);
      if (routeBox.hidden) panel('', false);
    });
    canvas.addEventListener('pointermove', (e) => {
      const p = at(e), was = fingers.get(e.pointerId);
      if (!was) {
        if (e.pointerType !== 'mouse' || intro) return;
        pointer = p;
        const got = pickAt(...p, 10), name = got?.name ?? null, module = got?.mod ?? null, link = got?.bridge ?? null;
        canvas.style.cursor = got ? 'pointer' : 'grab';
        const book = got?.vol ?? null;
        if (name !== hover || module !== hoverMod || link !== hoverBridge || book !== hoverBook) {
          hover = name; hoverMod = module; hoverBridge = link; hoverBook = book; redraw();
        }
        return;
      }
      if (fingers.size === 2) {
        const [, q] = [...fingers].find(([id]) => id !== e.pointerId);
        const before = Math.hypot(was[0] - q[0], was[1] - q[1]), after = Math.hypot(p[0] - q[0], p[1] - q[1]);
        fingers.set(e.pointerId, p);
        if (before) zoom(after / before, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
        return;
      }
      travelled += Math.hypot(p[0] - was[0], p[1] - was[1]);
      if (travelled > 8) navigation.visit(null);
      const dx = (p[0] - was[0]) / view.k, dy = (p[1] - was[1]) / view.k;
      if (grab) { grab.x += dx; grab.y += dy; } else { view.x -= dx; view.y -= dy; }
      fingers.set(e.pointerId, p); redraw();
    });
    function goHome(d) {
      const from = [d.x, d.y], start = performance.now();
      const tick = (now) => {
        const t = calm ? 1 : Math.min(1, (now - start) / 380), e = ease(t);
        d.x = from[0] + (d.hx - from[0]) * e; d.y = from[1] + (d.hy - from[1]) * e;
        redraw();
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    const lift = (e) => {
      if (!fingers.delete(e.pointerId)) return;
      const held = grab;
      grab = null;
      if (held && travelled > 8) return goHome(held);
      if (e.type !== 'pointerup' || fingers.size || travelled > 8 || intro) return;
      const got = pickAt(...at(e), e.pointerType === 'mouse' ? 12 : 22);
      if (!routeBox.hidden) {
        // A book on the overview opens its terms without losing a path endpoint.
        if (got?.vol !== undefined) {
          const b = books[got.vol], space = freeSpace();
          flyTo(b.x, b.y, Math.max(fitted() * 3, Math.min(2, Math.min(space.width, space.height) / (b.r * 2))), space);
          return;
        }
        if (got?.name === undefined) { panel('', false); return; }
        const from = $('#web-from'), to = $('#web-to');
        if (!from.value || to.value) {
          from.value = names[got.name].name; to.value = '';
          routeBox.querySelector('p').textContent = 'Choose the end name.';
        } else {
          to.value = names[got.name].name;
          routeBox.requestSubmit();
        }
        return;
      }
      if (got?.vol !== undefined) openBook(got.vol, true);
      select(got);
    };
    canvas.addEventListener('pointerup', lift);
    canvas.addEventListener('pointercancel', lift);
    canvas.addEventListener('pointerleave', () => { pointer = null; if (hover !== null || hoverMod !== null || hoverBridge !== null || hoverBook !== null) { hover = hoverMod = hoverBridge = hoverBook = null; redraw(); } });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0016), ...at(e)); }, { passive: false });
    canvas.addEventListener('keydown', (e) => {
      const step = 80 / view.k, move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (move) { e.preventDefault(); navigation.visit(null); stopGlide(); view.x += move[0]; view.y += move[1]; redraw(); }
      else if (e.key === '+' || e.key === '=') zoom(1.3);
      else if (e.key === '-') zoom(1 / 1.3);
      else if (e.key === '0') resetMap();
    });
    const escape = (e) => {
      if (e.key !== 'Escape' || e.target.closest?.('#q')) return;
      if (closeTools()) return;
      if (keep.sel) select(null);
      else if (web.classList.contains('full')) full(false);
    };
    document.addEventListener('keydown', escape);

    const theme = new MutationObserver(() => { colours(); leaves(); redraw(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    let first = true;
    const size = new ResizeObserver(() => {
      if (!pane.clientWidth || !pane.clientHeight) return;
      const refit = !keep.view || (!keep.sel && (first || overview()));
      w = pane.clientWidth; h = pane.clientHeight;
      plotBottom = $('.tools').offsetTop - 6;
      gutter = Math.min(w * .36, w < 500 ? 132 : 194);
      const ratioOfAxes = (w - 2 * gutter) / Math.max(1, plotBottom - plotTop - 52);
      const shape = Math.max(.3, Math.min(2.6, Math.round(ratioOfAxes * 10) / 10));
      if ((first || refit || keep.sel) && shape !== keep.shape) {
        if (intro) settle();
        keep.shape = shape;
        ({ books, dots, hubs, ringX, ringY } = geometry(shape));
        readMarks({done,shaky}); colours();
      }
      if (refit) {
        stopGlide();
        view.x = 0; view.k = fitted(); view.y = home();
      }
      const ratio = Math.min(2, devicePixelRatio || 1);
      [[canvas, ratio], [$('.over'), ratio], [$('.back'), 0.2]].forEach(([c, r]) => { c.width = Math.ceil(w * r); c.height = Math.ceil(h * r); c.getContext('2d').setTransform(r, 0, 0, r, 0, 0); });
      if (first) {
        first = false;
        keep.view = view;
        if (navigation.current) restoreSelection(navigation.current);
        else if (keep.sel) { if (keep.sel.vol !== undefined) openBook(keep.sel.vol, true); select(keep.sel, false); }
        if (!keep.intro && !calm) {
          if (overview()) {
            keep.intro = true;
            pane.animate([{opacity:.35}, {opacity:1}], {duration:360, easing:'ease-out'});
          } else bloom();
        }
      } else if (keep.sel) select(keep.sel);
      draw();
    });
    colours();
    leaves();
    size.observe(pane);
    // A revealed answer or a route can change the room available for names.
    const panelsSize = new ResizeObserver(() => {
      labelRoom = peek.hidden && routeBox.hidden ? null : freeSpace();
      const top = labelRoom?.top || 24;
      if (top !== plotTop) {
        const atHome = overview();
        plotTop = top;
        if (atHome) {
          stopGlide();
          view.x = 0; view.k = fitted(); view.y = home();
        }
      }
      redraw();
    });
    panelsSize.observe(peek);
    panelsSize.observe(routeBox);
    document.fonts?.ready.then(redraw);

    return {
      refresh,
      destroy() {
        navigation.destroy();
        cancelAnimationFrame(frame); cancelAnimationFrame(glide); cancelAnimationFrame(loop);
        settle();
        size.disconnect(); panelsSize.disconnect(); theme.disconnect();
        motion.removeEventListener('change', motionChanged);
        document.removeEventListener('keydown', escape);
        document.removeEventListener('visibilitychange', wake);
        document.documentElement.classList.remove('web-full');
      }
    };
  };
})();
