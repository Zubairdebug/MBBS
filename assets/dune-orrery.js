/* The Arrakis desk. Positions, the camera and hit tests all use CSS pixels at
   galaxy scale. Only the final projection depends on the device pixel ratio. */
(() => {
  'use strict';
  const tau = Math.PI * 2;
  const amber = '#D48A3B', blue = '#5CA9FF', orbit = 'rgba(212,155,84,0.22)';
  const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
  const mix = (a, b, t) => a + (b - a) * t;
  const fade = (lo, hi, n) => {
    const t = clamp((n - lo) / (hi - lo));
    return t * t * (3 - 2 * t);
  };
  const wrap = (x, size) => x - Math.floor(x / size) * size;
  function random(seed) {
    return () => (seed = seed * 16807 % 2147483647) / 2147483647;
  }
  function surface(w, h = w) {
    const tile = document.createElement('canvas');
    tile.width = w;
    tile.height = h;
    return tile.getContext('2d');
  }

  // A seamless longitude map. Broad strata break into finer rock and sand.
  // Sample the same relief on each turn so the lit face never flickers.
  function terrain() {
    const rand = random(3091), grid = Float32Array.from({length: 65536}, rand);
    function noise(x, y, period = 256) {
      const i = Math.floor(x), j = Math.floor(y);
      const u = fade(i, i + 1, x), v = fade(j, j + 1, y);
      const row = k => mix(grid[(k & 255) * 256 + (i % period)], grid[(k & 255) * 256 + ((i + 1) % period)], u);
      return mix(row(j), row(j + 1), v);
    }
    const map = new Uint8Array(512 * 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) {
      const t = y + 39 * noise(x / 32, y / 45, 16) + 9 * noise(x / 8, y / 10, 64);
      const base = noise(x / 32, t / 20, 16) * .37 + noise(x / 8, t / 6, 64) * .26 +
        noise(x / 4, t / 2, 128) * .16 + noise(x / 2, t) * .1 + rand() * .11;
      map[y * 512 + x] = clamp(128 + (base - .5) * 380, 0, 255);
    }
    return map;
  }

  // Precompute the inverse projection and diffuse light once per resolution.
  // A moving longitude offset gives real foreshortening at the limbs. Palette
  // lookups keep the per-frame work on the large, focused globe inexpensive.
  function makePalettes() {
    return [
      [[14, 12, 12], [155, 132, 109]], [[22, 13, 10], [232, 149, 65]],
      [[10, 15, 21], [151, 202, 247]], [[178, 77, 22], [255, 241, 195]]
    ].map(([dark, sun], kind) => {
      const colors = new Uint8ClampedArray(256 * 256 * 4);
      for (let light = 0; light < 256; light++) for (let rock = 0; rock < 256; rock++) {
        const a = light / 255, n = rock / 255 - .5;
        for (let k = 0; k < 3; k++) {
          colors[(light * 256 + rock) * 4 + k] = kind === 3
            ? mix(sun[k], dark[k], (1 - a) * .62 + n * .41)
            : mix(dark[k], sun[k], a * (.97 + n * .94)) + Math.pow(a, 8) * [60, 42, 25][k];
        }
      }
      return new Uint32Array(colors.buffer);
    });
  }
  function globe(size, map, palettes) {
    const g = surface(size), image = g.createImageData(size, size);
    const pixels = new Uint32Array(image.data.buffer), uv = new Int32Array(size * size);
    const shade = new Uint16Array(uv.length), edge = new Uint8ClampedArray(uv.length);
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const x = (2 * i + 1) / size - 1, y = (2 * j + 1) / size - 1;
      const p = j * size + i, d = Math.hypot(x, y);
      if (d > 1) continue;
      const z = Math.sqrt(1 - d * d), light = -.82 * x - .52 * y + .14 * z;
      const day = fade(-.2, .93, light);
      uv[p] = (128 + Math.floor(Math.asin(y) * 256 / Math.PI)) * 512 + Math.floor(256 + Math.atan2(x, z) * 512 / tau);
      shade[p] = Math.round(255 * clamp(.055 + .79 * day + (.18 + .6 * day) * d ** 24 + .07 * d ** 4)) * 256;
      edge[p] = 255 * clamp((1 - d) * size / 2 + .5);
    }
    let previous = -1;
    return (kind, angle) => {
      const phase = angle * 512 / tau, offset = Math.floor(phase) & 511;
      const fraction = size > 80 ? phase % 1 : 0;
      const key = kind * 512 + offset + fraction;
      if (key !== previous) {
        previous = key;
        const palette = palettes[kind];
        for (let i = 0; i < uv.length; i++) {
          if (!edge[i]) continue;
          const row = uv[i] & ~511, x = (uv[i] + offset) & 511;
          const tone = map[row + x];
          const grain = fraction ? Math.round(mix(tone, map[row + ((x + 1) & 511)], fraction)) : tone;
          pixels[i] = palette[shade[i] + grain] | (edge[i] << 24);
        }
        g.putImageData(image, 0, 0);
      }
      return g.canvas;
    };
  }

  function haze(g, x, y, r, color, alpha) {
    const light = g.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(.36, color + '46');
    light.addColorStop(1, color + '00');
    g.globalAlpha = alpha;
    g.fillStyle = light;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // The dust lanes are rendered once, then inclined as a single plane.
  function dustLanes() {
    const g = surface(1024), rand = random(971);
    haze(g, 512, 512, 495, '#9D5323', .16);
    for (let i = 0; i < 27000; i++) {
      const d = rand() ** .78, r = d * 475;
      const a = 4.5 * d + i % 3 * tau / 3 + (rand() + rand() + rand() - 1.5) * .94;
      const s = .5 + 2.2 * rand() ** 4;
      g.globalAlpha = (.045 + rand() ** 4 * .5) * (1 - d * d);
      g.fillStyle = i % 4 ? '#CA813E' : '#FFE1AC';
      g.fillRect(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, s, s);
    }
    haze(g, 512, 512, 148, amber, .34);
    haze(g, 512, 512, 43, '#F5B967', .68);
    haze(g, 512, 512, 12, '#FFF2D0', .95);
    return g.canvas;
  }

  // Assign evenly spaced neighbours to inclined rings. All members of one
  // ring share a period. The smaller orbits complete a revolution sooner.
  function rings(parent, moons) {
    const n = parent.children.length;
    if (!n) return;
    const count = moons ? Math.min(3, Math.ceil(Math.sqrt(n / 2))) : Math.min(n, Math.ceil(Math.sqrt(n * .8)));
    let first = 0;
    for (let j = 0; j < count; j++) {
      const f = count === 1 ? .72 : j / (count - 1);
      const end = Math.round(n * (j + 1) * (j + count) / (count * (2 * count - 1)));
      const ring = {
        parent, band: f, rx: mix(moons ? .195 : .165, .422, f), ry: mix(.158, .394, f),
        tilt: moons ? -.19 + f * .1 : -.105, speed: (moons ? .065 : .032) / (1 + f),
        start: (moons ? .24 : -.5) + j * 2.4
      };
      parent.rings.push(ring);
      for (let k = first; k < end; k++) {
        const node = parent.children[k];
        node.ring = ring;
        node.phase = ring.start + tau * (k - first) / (end - first);
      }
      first = end;
    }
  }

  window.createDuneOrrery = function (canvas, { subjects, chapters, selected, onFocus }) {
    const g = canvas.getContext('2d');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const galaxy = { x: 0, y: 0, z: 0, zoom: 1, depth: 0, children: [], rings: [] };
    const systems = galaxy.children, planets = new Map(), nodes = [];
    function body(parent, name, zoom, radius) {
      const node = { name, parent, zoom, radius, depth: parent.depth + 1,
        index: parent.children.length, children: [], rings: [], spin: nodes.length * 1.75 };
      parent.children.push(node);
      nodes.push(node);
      return node;
    }
    const live = subjects.filter(s => s.status === 'Live');
    const planned = subjects.filter(s => s.status !== 'Live');
    const names = { pharma: 'Arrakis', path: 'Caladan', physio: 'Kaitain' };
    for (const group of [live, planned]) {
      const dim = group === planned;
      const ring = { parent: galaxy, rx: dim ? .425 : .296, ry: dim ? .414 : .294,
        tilt: -.045, speed: dim ? .0032 : .005, start: dim ? .02 : -2.62 };
      galaxy.rings.push(ring);
      group.forEach((s, i) => {
        const parts = chapters.filter(c => c.tone === s.tone);
        const system = body(galaxy, names[s.tone] || s.title, 4.5, dim ? .036 : .092);
        system.ring = ring;
        system.phase = ring.start + i * tau / group.length;
        system.subject = s.title;
        system.caption = s.title.replace('Forensic Medicine & Toxicology', 'Forensic Medicine')
          .replace('Obstetrics & Gynaecology', 'Obstetrics & Gyn.');
        system.dim = dim;
        const radius = parts.length > 8 ? .042 : .066;
        for (const c of parts) {
          const planet = body(system, c.code, system.zoom * .206 / radius, .206);
          planet.id = c.id;
          planets.set(c.id, planet);
          const moonSize = c.modules > 30 ? .019 : .028;
          for (let m = 1; m <= c.modules; m++) {
            const moon = body(planet, String(m).padStart(2, '0'), planet.zoom * .17 / moonSize, .17);
            moon.m = m;
          }
          rings(planet, true);
        }
        rings(system, false);
      });
    }
    const rand = random(120);
    const dust = Array.from({length: 510}, () => ({
      x: rand(), y: rand(), d: rand() ** 2, bright: rand() ** 5
    }));
    const lanes = dustLanes(), rock = terrain(), palettes = makePalettes();
    const small = [0, 1, 2, 3].map(() => globe(80, rock, palettes));
    const large = globe(384, rock, palettes);
    let backdrop;
    const camera = { x: 0, y: 0, scale: 1 };
    let width, height, w, h, unit, ratio;
    let compact, tilt;
    const dense = node => node.children.length > 30;
    const labelSpace = 18;
    let time = 0, last = 0, raf = 0, speed = 1, enabled = false, visible = true, paused = false;
    let level = 0, target = 0, flight;
    let planet = planets.get(selected), system = planet.parent, moon = planet.children[0];
    let hover, pointer, gesture, pinch, wheelTimer;
    const tooltip = document.getElementById('dune-hover');
    let pointedBody, named, tipWidth, tipHeight;
    const fingers = new Map(), hits = [], obstacles = [];
    let route = [galaxy, system, planet, moon];
    const tracking = () => flight?.from || route;
    const depth = () => Math.round(target);
    const frozen = () => paused || reduced.matches;
    const running = () => enabled && visible && !document.hidden && document.documentElement.dataset.theme === 'arrakis';

    function resize() {
      if (!enabled || !canvas.clientWidth) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      named = null;
      ratio = Math.min(3, devicePixelRatio || 1);
      const px = Math.round(width * ratio), py = Math.round(height * ratio);
      if (backdrop && canvas.width === px && canvas.height === py) return;
      canvas.width = px;
      canvas.height = py;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      w = Math.min(width, height * 2.7);
      // Leave room for captions below the lowest orbit, inside the canvas fade.
      h = Math.max(1, Math.min(height - labelSpace, width * 1.15));
      unit = Math.min(w, h);
      compact = width < 620;
      tilt = compact ? -.52 * Math.min(1, h / w) : -.16;
      // Project a tilted circular orbit onto an ellipse. Perspective shifts
      // its centre towards the viewer. Cache the axes and the two horizon
      // crossings so the painted paths and the moving tap targets agree.
      for (const parent of [galaxy, ...systems, ...planets.values()]) {
        for (const r of parent.rings) {
          const moons = parent.depth === 2;
          const angle = compact ? tilt * (moons ? .8 : 1) : r.tilt * Math.min(1, h * 1.55 / w);
          const inner = parent.children.length > 8 ? .185 : .235;
          const radius = compact && parent.depth === 1 ? mix(inner, .445, r.band) : r.rx;
          const k = moons ? radius * .21 : compact ? radius * .56 : 0;
          r.cos = Math.cos(angle);
          r.sin = Math.sin(angle);
          r.angle = angle;
          r.k = k;
          r.horizon = Math.asin(k);
          r.axis = Math.sqrt(1 - k * k);
          r.a = radius * w;
          r.b = moons ? radius * unit * .86
            : compact ? radius * unit * (parent === galaxy ? .54 : .64) : r.ry * h;
        }
      }
      // Bake the tilted dust lanes at display resolution. Only the stars
      // and the fine foreground grains need to move independently.
      backdrop = surface(canvas.width, canvas.height);
      backdrop.scale(ratio, ratio);
      backdrop.translate(width / 2, height / 2);
      backdrop.rotate(tilt);
      const disk = compact ? unit * .46 : h * .84;
      backdrop.drawImage(lanes, -w * .56, -disk / 2, w * 1.12, disk);
      if (compact) {
        backdrop.scale(1, .22);
        haze(backdrop, 0, 0, w * .48, '#C46D26', .32);
        haze(backdrop, 0, 0, w * .17, '#FFCE82', .82);
      }
      request();
    }
    // Share the projection between the drawn orbits and their tappable bodies.
    function locate() {
      for (const node of nodes) {
        const r = node.ring, parent = r.parent, angle = node.phase + time * r.speed;
        const side = Math.sin(angle);
        node.perspective = 1 / (1 - r.k * side);
        const scale = node.perspective * r.axis / parent.zoom;
        const dx = r.a * Math.cos(angle) * scale, dy = r.b * side * r.axis * scale;
        node.x = parent.x + dx * r.cos - dy * r.sin;
        node.y = parent.y + dx * r.sin + dy * r.cos;
        node.z = parent.z + r.a * side / parent.zoom;
      }
    }
    // Interpolate along the live parent-child vector, in logarithmic zoom.
    // At a resting stop the camera shares the body's position exactly.
    function destination(at) {
      const stops = tracking(), i = Math.min(Math.floor(at), stops[1].dim ? 0 : 2);
      const from = stops[i], to = stops[i + 1], k = to.zoom / from.zoom;
      const scale = k ** clamp(at - i), t = (1 - 1 / scale) / (1 - 1 / k);
      return { x: mix(from.x, to.x, t), y: mix(from.y, to.y, t), scale: from.zoom * scale };
    }
    function track(dt) {
      if (frozen()) {
        flight = null;
        level = target;
      } else if (flight) {
        // On a lateral flight, keep tracking the old moving body until the
        // two paths meet. Both routes give the same projection at the join.
        const f = flight;
        f.elapsed += dt;
        const t = fade(0, f.duration, f.elapsed);
        level = mix(f.start, f.join, t);
        if (t === 1) flight = null;
      } else {
        level = mix(target, level, Math.exp(-dt * 8.8));
        if (Math.abs(level - target) < .0005) level = target;
      }
      Object.assign(camera, destination(level));
    }
    function notify() {
      onFocus({ depth: depth(), system, planet, moon, systems });
    }
    function fly(node, at = node.depth) {
      if (!node) return;
      clearTimeout(wheelTimer);
      const from = tracking();
      if (node.depth === 3) { moon = node; node = moon.parent; }
      if (node.depth === 2) { planet = node; node = planet.parent; }
      if (node.depth === 1) {
        system = node;
        if (!system.dim && planet.parent !== system) planet = system.children[0];
        if (moon.parent !== planet) moon = planet.children[0];
      }
      target = clamp(at, 0, system.dim ? 1 : 3);
      route = [galaxy, system, planet, moon];
      const split = route.findIndex((body, i) => body !== from[i]);
      const join = split - 1;
      flight = split > 0 && level > join
        ? { from, join, start: level, elapsed: 0, duration: .23 + (level - join) * .15 } : null;
      hover = pointer = null;
      notify();
      request();
    }
    function step(by) {
      const at = depth();
      const current = at === 0 || system.dim ? system : at === 1 ? planet : moon;
      const group = current === system ? systems : current.parent.children;
      fly(group[wrap(current.index + by, group.length)]);
    }
    function update(records) {
      named = null; // The module index may have supplied a full name since the last frame.
      for (const s of systems) {
        let done = 0, total = 0;
        for (const p of s.children) {
          const c = records.get(p.id);
          p.title = c.title;
          p.short = c.short;
          p.pct = c.pct;
          p.missed = c.missed;
          total += c.modules;
          done += c.done;
          for (const m of p.children) {
            m.title = c.names?.get(m.m) || 'Module ' + m.m;
            m.pct = Number(c.completed.has(m.m));
            m.missed = c.shaky.has(m.m);
          }
        }
        s.pct = total ? done / total : 0;
      }
      notify();
      request();
    }

    const sx = n => width / 2 + (n.x - camera.x) * camera.scale;
    const sy = n => (height - labelSpace) / 2 + (n.y - camera.y) * camera.scale;
    function radius(n) {
      const base = unit * n.radius * camera.scale / n.zoom;
      if (!compact && n.depth < 2) return base;
      const approaching = fade(n.depth - 1, n.depth, level);
      // Leave space around the central body for the innermost ring.
      const far = n.depth === 3 && dense(n.parent) ? 1.58
        : compact && n.depth === 2 && n.parent.children.length > 8 ? .76 : 1;
      const near = n.depth === 1 ? .76 : n.depth === 2 ? (compact ? .53 : .65) : 1;
      return base * mix(far * n.perspective, near, approaching);
    }
    function space() {
      const alpha = 1 - fade(.05, 1, level);
      g.clearRect(0, 0, width, height);
      if (alpha && backdrop) {
        g.globalAlpha = alpha;
        const dw = width * camera.scale, dh = height * camera.scale;
        g.drawImage(backdrop.canvas, sx(galaxy) - dw/2, sy(galaxy) - dh/2, dw, dh);
      }
      if (compact && level > 0 && level < 2) {
        const s = tracking()[1], size = w * camera.scale / s.zoom;
        g.save();
        g.translate(sx(s), sy(s));
        g.rotate(tilt);
        g.globalAlpha = .58 * fade(0, 1, level) * (1 - fade(1, 2, level));
        g.drawImage(lanes, -size * .64, -size * .32, size * 1.28, size * .64);
        g.restore();
      }
      for (const p of dust) {
        const dx = p.d * (time * 1.6 - camera.x * .36), dy = p.d * (time * .24 - camera.y * .4);
        const x = wrap(p.x * width + dx, width), y = wrap(p.y * height + dy, height);
        const sz = .5 + p.d * .8 + p.bright * .8;
        g.globalAlpha = (.13 + p.bright * .61) * fade(0, 28, Math.min(x, width - x, y, height - y));
        g.fillStyle = p.d > .66 ? amber : '#EFCD99';
        g.fillRect(x, y, sz, sz);
      }
      if (!alpha) return;
      // Guild routes connect actual systems. The endpoints move with them.
      g.globalAlpha = alpha * .8;
      g.strokeStyle = orbit;
      g.beginPath();
      systems.forEach((s, i) => {
        const near = s.dim ? systems.slice(0, live.length).reduce((best, n) =>
          Math.hypot(n.x - s.x, n.y - s.y) < Math.hypot(best.x - s.x, best.y - s.y) ? n : best)
          : systems[(i + 1) % live.length];
        g.moveTo(sx(s), sy(s));
        g.lineTo(sx(near), sy(near));
      });
      g.stroke();
    }
    function rails(parent, alpha, front = false) {
      if (alpha <= 0) return;
      g.strokeStyle = compact ? (front ? 'rgba(231,169,93,.42)' : 'rgba(212,155,84,.16)') : orbit;
      g.globalAlpha = alpha;
      for (const r of parent.rings) {
        const size = camera.scale / parent.zoom, offset = r.b * r.k * size;
        g.beginPath();
        g.ellipse(sx(parent) - offset * r.sin, sy(parent) + offset * r.cos,
          r.a * size, r.b * size, r.angle, front ? -r.horizon : Math.PI + r.horizon,
          front ? Math.PI + r.horizon : tau - r.horizon);
        g.stroke();
      }
    }
    function arc(x, y, r, color, opacity, start = 0, end = tau) {
      g.globalAlpha = opacity;
      g.strokeStyle = color;
      g.beginPath();
      g.arc(x, y, r, start, end);
      g.stroke();
    }
    function drawStar(s, alpha) {
      const x = sx(s), y = sy(s), r = radius(s);
      checkPointer(s, x, y, r, alpha);
      const power = s.dim ? .22 : .66 + s.pct * .34;
      const aura = r * (5.9 + s.pct * 2);
      haze(g, x, y, aura, amber, alpha * power * .76);
      haze(g, x, y, r * 2.35, '#FFBD6A', alpha * power);
      g.globalAlpha = alpha * (s.dim ? .6 : .93);
      g.drawImage(small[3](3, time * .04), x - r, y - r, 2 * r, 2 * r);
      haze(g, x, y, 1.42 * r, '#FFF4CD', alpha * power);
      arc(x, y, r, '#FFDA99', alpha * power * .78);
    }
    function drawStone(node, alpha) {
      const x = sx(node), y = sy(node), r = radius(node);
      if (alpha <= 0 || x < -2*r || y < -2*r || x > width + 2*r || y > height + 2*r) return;
      if (alpha > .4 && node.depth !== depth() + 1 && r > 1.5) obstacles.push({node,x,y,r});
      checkPointer(node, x, y, r, alpha);
      const isMoon = node.depth === 3, focus = node === tracking()[node.depth];
      if (compact && node.perspective < 1 && level < node.depth) {
        alpha *= 1 - (1 - node.perspective) * 1.2 * clamp(node.depth - level);
      }
      const clean = node.pct === 1 && !node.missed, kind = clean ? 2 : node.pct ? 1 : 0;
      const tint = clean ? blue : amber;
      if (clean || node.pct) haze(g, x, y, r * 1.57, tint, alpha * (clean ? .66 : .32));
      const angle = Math.atan2(node.parent.y - node.y, node.parent.x - node.x);
      const spin = node.spin + time * .095;
      g.save();
      g.translate(x, y);
      g.rotate((isMoon ? -.3 : angle + Math.PI - .56) + .09 * Math.sin(spin));
      g.globalAlpha = alpha;
      const image = r > 34 && focus && (isMoon || level < 2.5)
        ? large(kind, spin) : small[kind](kind, time * .09);
      g.drawImage(image, -r, -r, 2 * r, 2 * r);
      arc(0, 0, r, kind ? tint : '#C19770', alpha * (kind ? .86 : .34));
      arc(0, 0, r, clean ? '#D0E8FF' : '#FFCE8C', alpha * .78, 2.84, 4.5);
      g.restore();
      if (node.missed) {
        arc(x, y, r + (isMoon ? 3 : 5), '#D3584C', alpha * (.75 + .21 * Math.sin(time * 2)),
          isMoon ? 0 : -.76, isMoon ? tau : 1.52);
      }
      if (isMoon && focus && level > 2.4) arc(x, y, r + 10, '#E8C28F', alpha * fade(2.4, 3, level));
      else if (!isMoon && focus && level > .5 && level < 1.45) {
        arc(x, y, r + 8, '#E5B879', alpha * .68 * fade(.5, 1, level) * (1 - fade(1, 1.45, level)));
      }
    }
    function hit(node) {
      const x = sx(node), y = sy(node), r = radius(node);
      if (x < 0 || y < 0 || x > width || y > height) return;
      hits.push({ node, x, y, r });
    }
    function satellites(p, alpha) {
      if (alpha <= 0) return;
      const detail = fade(1.24, 1.92, level);
      const moons = p === tracking()[2] && detail > 0;
      if (moons) {
        const a = detail * (1 - fade(2.1, 3, level) * .85);
        rails(p, a);
        const sorted = p.children.slice().sort((a, b) => a.z - b.z);
        function side(front) {
          for (const m of sorted) {
            if ((m.z >= p.z) !== front) continue;
            drawStone(m, detail * (m === tracking()[3] ? 1 : a) * (front ? 1 : .86));
            const covered = !front && Math.hypot(sx(p) - sx(m), sy(p) - sy(m)) < radius(p);
            if (depth() >= 2 && !covered) hit(m);
          }
        }
        side(false);
        drawStone(p, alpha * (1 - fade(2.13, 2.89, level) * .91));
        rails(p, a, true);
        side(true);
      } else drawStone(p, alpha);
      if (depth() === 1 && p.parent === system) hit(p);
    }
    function cluster(s) {
      const active = s === tracking()[1];
      const alpha = active ? 1 : 1 - fade(.12, .86, level);
      if (!alpha) return;
      if (depth() === 0) hit(s);
      const wide = alpha * (1 - fade(1.05, 1.94, level));
      if (wide) rails(s, wide * (.7 + .3 * fade(.1, 1, level)));
      const sorted = s.children.slice().sort((a, b) => a.z - b.z);
      const focus = tracking()[2];
      for (const p of sorted) if (p.z < s.z) satellites(p, p === focus ? alpha : wide);
      if (wide) {
        drawStar(s, wide);
        rails(s, wide * (.7 + .3 * fade(.1, 1, level)), true);
      }
      for (const p of sorted) if (p.z >= s.z) satellites(p, p === focus ? alpha : wide);
    }

    // Follow the paint order for names, including the small planets in the
    // overview. The larger tap targets still belong to the current zoom level.
    function checkPointer(node, x, y, r, alpha) {
      if (!pointer || alpha < .25) return;
      if (Math.hypot(pointer.x - x, pointer.y - y) <= Math.max(5, r)) pointedBody = node;
    }
    function showName(node) {
      if (!node) {
        if (!tooltip.hidden) tooltip.hidden = true;
        named = null;
        return;
      }
      if (node !== named) {
        named = node;
        tooltip.firstElementChild.textContent = node.depth === 1
          ? (node.dim ? 'Planned subject' : node.subject)
          : node.depth === 2 ? node.parent.subject + ' · ' + node.name
          : node.parent.short + ' · M' + node.name;
        tooltip.lastElementChild.textContent = node.title || node.name;
        tooltip.hidden = false;
        tipWidth = tooltip.offsetWidth;
        tipHeight = tooltip.offsetHeight;
      }
      const left = clamp(pointer.x - tipWidth / 2, 8, width - tipWidth - 8);
      const above = Math.min(pointer.y - 16, sy(node) - radius(node) - 9) - tipHeight;
      const below = Math.max(pointer.y + 20, sy(node) + radius(node) + 9);
      const top = above >= 6 ? above : Math.min(below, height - tipHeight - 6);
      const position = 'translate(' + Math.round(left) + 'px, ' + Math.round(top) + 'px)';
      if (tooltip.style.transform !== position) tooltip.style.transform = position;
    }

    // Try the space directly below the body first. Keep the same bounds for taps.
    function caption(b, text, y, tall, occupied, extended = false) {
      const half = g.measureText(text).width / 2 + 2;
      const edge = width * .045 + half;
      if (edge > width / 2) return;
      const fit = x => clamp(x, edge, width - edge);
      const cx = fit(b.x);
      const star = b.node.depth === 1;
      if (extended && Math.abs(cx - b.x) > half / 2) return;
      const test = (x, cy) => {
        if (x < edge || x > width - edge || cy - tall < height * .05 || cy + tall > height * .95) return;
        if (occupied.some(o => Math.abs(o.x - x) < o.w + half && Math.abs(o.y - cy) < o.h + tall)) return;
        if (extended && !b.central && Math.abs(sx(system) - x) < radius(system) + half &&
          Math.abs(sy(system) - cy) < radius(system) + tall) return;
        if (obstacles.some(o => {
          const dx = Math.max(0, Math.abs(o.x - x) - half), dy = Math.max(0, Math.abs(o.y - cy) - tall);
          return dx * dx + dy * dy < (o.r + 1) ** 2;
        })) return;
        return {node: b.node, text, x, y: cy, w: half, h: tall};
      };
      const above = b.y - b.r - tall - 4;
      const direct = test(cx, y) || test(cx, above);
      if (direct || b.central || (extended && !compact)) return direct;
      // Work outwards from the planet. Use a short leader when the closest
      // clear space isn't directly above or below it.
      const shift = star ? half * .64 : half * .82;
      const side = half + b.r + 4;
      for (const sign of [-1, 1]) {
        const x = fit(b.x + sign * shift);
        const label = test(x, y) || test(x, above) || test(b.x + sign * side, b.y);
        if (label) return label;
      }
      const step = tall + 2;
      for (let i = 1; i <= (star ? 9 : extended ? 3 : 6); i++) {
        for (let j = -i; j <= i; j++) {
          const dx = j * step, dy = (i - Math.abs(j)) * step;
          const label = test(cx + dx, y + dy) || test(cx + dx, above - dy);
          if (label) return label;
        }
      }
    }

    function labels() {
      const at = depth(), opacity = 1 - fade(.16, .63, Math.abs(level - at));
      if (!opacity) return;
      const occupied = [];
      obstacles.push(...hits);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const priority = b => b.node.dim ? 3 : b.node === hover ? 0 : b.node === planet ? 1 : 2;
      const bodies = hits.slice().sort((a, b) => priority(a) - priority(b));
      // Name the central star or planet only after its satellites have labels.
      // This caption doesn't add a zoom target or intercept a tap on an orbit.
      if (at === 1 || at === 2) {
        const node = at === 1 ? system : planet;
        const center = {node, x: sx(node), y: sy(node), r: radius(node), central: true};
        bodies.push(center);
        if (at === 1) obstacles.push(center);
      }
      for (const b of bodies) {
        const n = b.node, pointed = n === hover;
        const star = n.depth === 1, major = star && !n.dim && !b.central;
        if (pointed && at !== 3) arc(b.x, b.y, b.r + 5, '#F9DAA8', opacity * .8);
        if (at === 3 && n !== moon) continue;
        const size = major ? (compact ? 13 : 15) : compact && (n.dim || at === 2) ? 11 : 12;
        const font = star ? (major ? '650 ' : '550 ') + size + 'px Inter, sans-serif'
          : '600 ' + size + 'px "Geist Mono", monospace';
        g.font = font;
        const tall = size / 2 + 1;
        // A live subject includes its entire cluster of little planets.
        let bottom = b.y + b.r;
        if (major) for (const p of n.children) bottom = Math.max(bottom, sy(p) + radius(p));
        const gap = at === 3 ? 14 : n === planet ? 10 : n.missed ? 6 : 3;
        const y = bottom + gap + tall;
        let name = n.name;
        if (star) name = compact ? n.caption.replace('Medicine', 'Med.').replace('Obstetrics & Gyn.', 'OB/GYN') : n.caption;
        if (at === 3) name = 'Module ' + n.name;
        if (b.central && at === 2) name = 'Ch. ' + name;
        // In a large module set the number belongs on the moon. Placing it
        // between two close rings makes the target ambiguous on a phone.
        if (at === 2 && n.depth === 3 && dense(n.parent)) {
          const half = g.measureText(name).width / 2 + 1;
          if (b.x - half >= width * .04 && b.x + half <= width * .96 &&
            b.y - tall >= height * .05 && b.y + tall <= height * .95 &&
            !occupied.some(o => Math.abs(o.x - b.x) < o.w + half && Math.abs(o.y - b.y) < o.h + tall)) {
            b.label = {node:n, text:name, x:b.x, y:b.y, w:half, h:tall};
          }
        } else if (n.short && (b.central || (at === 1 && (!compact || system.children.length < 6)))) {
          b.label = caption(b, name + '  ' + n.short, y, tall, occupied, true);
        }
        b.label ||= caption(b, name, y, tall, occupied);
        if (!b.label && major) b.label = caption(b, name, b.y + b.r + gap + tall, tall, occupied);
        if (!b.label && n.dim) {
          const short = name.split(' ')[0].replace('Community', 'Comm.').replace('OB/GYN', 'O&G');
          b.label = caption(b, short, y, tall, occupied);
        }
        if (!b.label) continue;
        b.label.font = font;
        b.label.color = pointed || major || n === planet ? '#FFE9BD' : n.dim ? '#D7B794' : '#F1D6AC';
        occupied.push(b.label);
      }
      for (const b of bodies) {
        const label = b.label;
        if (!label || b.central) continue;
        const dx = label.x - b.x, dy = label.y - b.y, d = Math.hypot(dx, dy);
        if (!d) continue;
        const edge = Math.min(label.w / Math.abs(dx), label.h / Math.abs(dy)) * d;
        if (d < b.r + edge + 6) continue;
        g.globalAlpha = opacity * .62;
        g.strokeStyle = '#DAAF79';
        g.beginPath();
        g.moveTo(b.x + dx * (b.r + 1) / d, b.y + dy * (b.r + 1) / d);
        g.lineTo(label.x - dx * edge / d, label.y - dy * edge / d);
        g.stroke();
      }
      for (const label of occupied) {
        g.font = label.font;
        g.globalAlpha = opacity;
        g.lineWidth = 3.5;
        g.strokeStyle = '#16120F';
        g.strokeText(label.text, label.x, label.y);
        g.lineWidth = 1;
        g.fillStyle = label.color;
        g.fillText(label.text, label.x, label.y);
      }
    }
    function draw() {
      hover = pointer && pick(pointer, 7);
      pointedBody = null;
      hits.length = 0;
      obstacles.length = 0;
      space();
      const wide = 1 - fade(.06, .67, level);
      rails(galaxy, wide * .64);
      rails(galaxy, wide * .64, true);
      for (const s of systems) cluster(s);
      if (pointedBody) hover = pointedBody;
      const selectable = hover && hits.some(b => b.node === hover);
      const cursor = selectable ? 'pointer' : 'default';
      if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
      labels();
      if (pointedBody && !selectable && depth() === 0) {
        arc(sx(pointedBody), sy(pointedBody), radius(pointedBody) + 4, '#F9DAA8', .8);
      }
      showName(fingers.size ? null : hover);
    }
    function frame(now) {
      raf = 0;
      if (!running()) return;
      const dt = last ? clamp((now - last) / 1000, 0, .064) : 1 / 60;
      last = now;
      speed = mix(speed, fingers.size ? .18 : pointer ? .44 : 1, 1 - Math.exp(-dt * 7));
      if (!frozen()) time += dt * speed;
      locate();
      track(dt);
      draw();
      if (!frozen()) request();
    }
    function request() {
      if (!raf && width && running()) raf = requestAnimationFrame(frame);
    }
    function sync() {
      cancelAnimationFrame(raf);
      last = raf = 0;
      if (!running()) {
        fingers.clear();
        gesture = pinch = hover = pointer = null;
        showName(null);
        clearTimeout(wheelTimer);
      } else request();
    }

    function pick({x, y}, distance = 23) {
      let closest;
      // Test front faces before expanded touch targets.
      for (let i = hits.length - 1; i >= 0; i--) {
        const b = hits[i], d = Math.hypot(x - b.x, y - b.y);
        if (d <= b.r) return b.node;
        if (d < distance) { distance = d; closest = b.node; }
      }
      for (const {label} of hits) if (label && Math.abs(x - label.x) <= label.w && Math.abs(y - label.y) <= label.h) return label.node;
      return closest;
    }
    function point(e) {
      const box = canvas.getBoundingClientRect();
      return { x: e.clientX - box.left, y: e.clientY - box.top };
    }
    function pair() {
      const [a, b] = fingers.values();
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)) };
    }
    function zoom(delta, center) {
      // Acquire a new target only when crossing a stop. Keep it locked as
      // the pointer moves relative to the body during the rest of a pinch.
      const next = clamp(target + delta, 0, system.dim ? 1 : 3);
      const at = depth(), candidate = delta > 0 && target <= at + .01 && next > at && pick(center);
      if (candidate && candidate.depth > at) fly(candidate, next);
      else {
        target = next;
        if (depth() !== at) notify();
        request();
      }
    }
    function settle() {
      const at = depth();
      if (Math.abs(target - at) < .21) {
        target = at;
        request();
      }
    }
    canvas.addEventListener('wheel', e => {
      if (!running()) return;
      const delta = -e.deltaY * (e.deltaMode === 1 ? .08 : e.deltaMode === 2 ? 1 : e.ctrlKey ? .014 : .0045);
      if (!delta || (delta < 0 && !target && !e.ctrlKey)) return;
      e.preventDefault();
      zoom(clamp(delta, -.65, .65), point(e));
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(settle, 190);
    }, {passive: false});
    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !running()) return;
      clearTimeout(wheelTimer);
      canvas.setPointerCapture(e.pointerId);
      const p = point(e);
      fingers.set(e.pointerId, p);
      if (e.pointerType === 'touch') pointer = hover = null;
      showName(null);
      gesture = fingers.size === 1 ? { ...p, node: pick(p) } : null;
      pinch = fingers.size === 2 ? pair() : null;
    });
    canvas.addEventListener('pointermove', e => {
      const p = point(e);
      if (e.pointerType === 'mouse' || e.pointerType === 'pen' && !e.buttons) {
        pointer = p;
        request();
      }
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, p);
      if (pinch && fingers.size === 2) {
        const next = pair();
        zoom(Math.log2(next.gap / pinch.gap), pinch);
        pinch = next;
      }
    });
    canvas.addEventListener('pointerleave', () => { pointer = hover = null; request(); });
    function release(e) {
      if (!fingers.delete(e.pointerId)) return;
      const start = gesture;
      gesture = null;
      if (pinch) settle();
      pinch = fingers.size === 2 ? pair() : null;
      if (!start || e.type !== 'pointerup') return;
      const p = point(e), dx = p.x - start.x, dy = p.y - start.y;
      if (Math.abs(dx) > 42 && Math.abs(dx) > 1.5 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
      else if (Math.hypot(dx, dy) < 12 && start.node) fly(start.node);
    }
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, release);
    // Resize the bitmap after layout settles, outside WebKit's observer delivery.
    new ResizeObserver(() => requestAnimationFrame(resize)).observe(canvas);
    new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    }).observe(canvas);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    document.fonts?.ready.then(request);
    return {
      update, step, fly,
      setActive(value) {
        enabled = value;
        if (value) { resize(); locate(); }
        sync();
      },
      setPaused(value) { paused = value; sync(); },
      subject(title) { fly(systems.find(s => s.subject === title) || galaxy); },
      chapter(id) { fly(planets.get(id)); },
      goTo(at) { fly(route[clamp(at, 0, system.dim ? 1 : 3)]); },
      back() { fly(route[Math.max(0, depth() - 1)]); },
      enter() { fly(route[Math.min(depth() + 1, system.dim ? 1 : 3)]); }
    };
  };
})();
