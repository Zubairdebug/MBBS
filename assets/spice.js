// Windblown spice sits behind the desk, between the setting sun and the dunes.
(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const print = matchMedia('print');
  const sky = document.querySelector('.ambience-layer');
  const orrery = document.getElementById('slide-tray');
  const classic = document.currentScript.hasAttribute('data-classic');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'spice';
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
  // Some chapters use a wash on the body instead of the desert landscape.
  if (!sky) canvas.style.zIndex = '-1';

  let ctx, grain, width, height, frame, last;
  const motes = [];
  let wind = 0;

  // Paint the soft amber edge once. Only the closest grains catch a bright highlight.
  function makeGrain() {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 32;
    const brush = tile.getContext('2d');
    const light = brush.createRadialGradient(16, 16, 0, 16, 16, 16);
    light.addColorStop(0, '#fff0ac');
    light.addColorStop(.14, '#ffb552');
    light.addColorStop(.30, '#ff913637');
    light.addColorStop(1, '#ed702000');
    brush.fillStyle = light;
    brush.fillRect(0, 0, 32, 32);
    return tile;
  }

  function resize() {
    const oldWidth = width, oldHeight = height;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio, 1.5);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    // Keep the same sky when a phone's address bar slides out of view.
    const count = Math.min(600, Math.ceil(width * height / 2300));
    if (motes.length > count) motes.length = count;
    for (const m of motes) {
      m.x *= width / oldWidth;
      m.y *= height / oldHeight;
    }
    while (motes.length < count) {
      const depth = Math.random() ** 2;
      motes.push({
        x: Math.random() * width, y: Math.random() * height,
        size: 4 + depth * 6, speed: 7 + depth * 25,
        phase: Math.random() * Math.PI * 2, alpha: .28 + Math.random() * .5
      });
    }
    paint(0);
  }

  function paint(dt) {
    wind += dt;
    ctx.clearRect(0, 0, width, height);
    for (const m of motes) {
      // A shared gust lifts each stream. Nearer grains travel faster and farther.
      const gust = Math.sin(wind * .7 - m.y * .012);
      m.x += dt * m.speed * (1 + .28 * gust);
      if (m.x > width + 12) m.x -= width + 24;
      const eddy = Math.sin(wind * .9 + m.phase + m.x * .009);
      const y = m.y + m.size * (gust + eddy * .7);
      ctx.globalAlpha = m.alpha * (.78 + .22 * eddy);
      ctx.drawImage(grain, m.x - m.size / 2, y - m.size * .4, m.size, m.size * .8);
      // Small trails of fine dust follow a few of the coarser grains.
      if (m.phase < 1.6) {
        ctx.globalAlpha *= .7;
        ctx.drawImage(grain, m.x - 9 - gust * 3, y + eddy * 3, 4, 3);
        ctx.drawImage(grain, m.x - 18 + eddy * 4, y + gust * 5, 3, 3);
      }
    }
  }

  function tick(now) {
    if (now - last >= 1000 / 30 - 1) {
      paint(Math.min(now - last, 80) / 1000);
      last = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function isArrakis() {
    if (root.dataset.theme === 'arrakis') return true;
    // Day/Night chapters keep their own palette when opened from Arrakis.
    if (!classic) return false;
    try {
      return (localStorage.getItem('pharma_theme') || localStorage.getItem('mbbs_theme')) === 'arrakis';
    } catch { return false; }
  }

  function sync() {
    cancelAnimationFrame(frame);
    if ((orrery && !orrery.hidden) || !isArrakis() || root.dataset.stillsuit === 'true' ||
        root.hasAttribute('data-reading-focus') || print.matches) {
      if (!canvas.isConnected) return;
      removeEventListener('resize', resize);
      canvas.remove();
      canvas.width = canvas.height = 0;
      return;
    }
    if (!canvas.isConnected) {
      ctx = canvas.getContext('2d');
      if (!ctx) return;
      grain ??= makeGrain();
      (sky || document.body).append(canvas);
      resize();
      addEventListener('resize', resize);
    }
    if (!still.matches && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  const observer = new MutationObserver(sync);
  observer.observe(root, { attributeFilter: ['data-theme', 'data-stillsuit', 'data-reading-focus'] });
  // The galaxy has its own sky. Stop drawing dust until another desk tab opens.
  if (orrery) observer.observe(orrery, { attributeFilter: ['hidden'] });
  if (classic) addEventListener('storage', event => {
    if (!event.key || event.key === 'pharma_theme' || event.key === 'mbbs_theme') sync();
  });
  document.addEventListener('visibilitychange', sync);
  still.addEventListener('change', sync);
  print.addEventListener('change', sync);
  sync();
})();
