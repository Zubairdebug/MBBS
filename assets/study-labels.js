// Change only the presentation. The control, both names and keyboard focus
// stay in place, even for labels added later by the map or chapter viewer.
(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let timer;
  function restart() {
    clearInterval(timer);
    root.removeAttribute('data-dune-names');
    if (document.hidden || reduced.matches) return;
    timer = setInterval(() => root.toggleAttribute('data-dune-names'), 6000);
  }
  reduced.addEventListener('change', restart);
  document.addEventListener('visibilitychange', restart);
  restart();
})();
