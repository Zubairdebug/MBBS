// Load before styles. Desks always show Arrakis. Some readers also offer paper.
const deskTheme = (() => {
  const paper = document.currentScript.dataset.light;
  const night = document.currentScript.dataset.night || '#16120F';
  const keys = ['pharma_theme', 'mbbs_theme'];
  const valid = value => value === 'arrakis' || value === 'light';
  const normalize = value => ['light', 'paper', 'miami'].includes(value) ? 'light' : 'arrakis';
  let preference = 'arrakis';

  function applyTheme(value, save = false) {
    preference = normalize(value);
    const mode = paper ? preference : 'arrakis';
    document.documentElement.dataset.theme = mode;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = mode === 'light' ? paper : night;
    if (paper) {
      document.querySelectorAll('.theme-switch button').forEach(button => {
        button.setAttribute('aria-pressed', button.value === mode);
      });
      const picker = document.getElementById('b-theme');
      if (picker) picker.value = mode;
    }
    if (save) {
      try {
        for (const key of keys) {
          if (localStorage.getItem(key) !== preference) localStorage.setItem(key, preference);
        }
      } catch { /* The reader still works without storage. */ }
    }
  }

  function sync(event) {
    try {
      const primary = localStorage.getItem(keys[0]);
      const mirror = localStorage.getItem(keys[1]);
      const mirrored = event?.key === keys[1] && event.newValue === mirror && valid(mirror);
      // Migrate legacy settings on load. Leave live night-mode changes in classic readers alone.
      applyTheme(mirrored ? mirror : primary || mirror, !event || valid(event.newValue));
    } catch { applyTheme(preference); }
  }

  sync();
  if (paper) addEventListener('DOMContentLoaded', () => {
    applyTheme(preference);
    document.querySelector('.theme-switch')?.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (button && valid(button.value)) applyTheme(button.value, true);
    });
  });
  addEventListener('storage', event => {
    if (!event.key || keys.includes(event.key)) sync(event);
  });
  addEventListener('pageshow', event => { if (event.persisted) sync(); });
  return { applyTheme, sync, valid };
})();
