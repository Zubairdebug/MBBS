// Native details handles tapping, Enter and Space. Dismiss it like a dropdown.
(() => {
  const picker = document.querySelector('.subject-switch');
  if (!picker) return;

  function dismissOutside(event) {
    if (picker.open && !picker.contains(event.target)) picker.open = false;
  }
  document.addEventListener('click', dismissOutside);
  document.addEventListener('focusin', dismissOutside);
  document.addEventListener('keydown', event => {
    if (!picker.open || event.key !== 'Escape') return;
    // Leave any expanded chapter groups on the underlying page alone.
    event.preventDefault();
    picker.open = false;
    picker.querySelector('summary').focus();
  }, true);
  window.addEventListener('pagehide', () => { picker.open = false; });
})();
