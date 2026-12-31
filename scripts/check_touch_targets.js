// Browser-only geometry check. Run after opening a chapter, dialog or practice block.
// Prose links and canvas or SVG landmarks need their own interaction checks.
async function checkTouchTargets(root = document) {
  await document.fonts.ready;
  const seen = new Set(), small = [];
  let inline = 0;
  const controls = 'button, a[href], input, select, textarea, summary, [role="button"], [role="tab"]';
  for (const control of root.querySelectorAll(controls)) {
    if (control.matches(':disabled') || control.closest('svg, [hidden], [inert], [aria-hidden="true"]')) continue;
    const label = control.matches('input[type=radio], input[type=checkbox]') && control.labels?.[0];
    const el = label || control;
    if (seen.has(el) || !el.getClientRects().length) continue;
    if (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const style = getComputedStyle(el);
    if (style.pointerEvents === 'none' || style.visibility !== 'visible') continue;
    if (style.display === 'inline' && (el.matches('abbr, dfn, span.term, span.anat-term, span.model-term') ||
        (el.matches('a') && el.closest('p, li, td, dd, figcaption')))) {
      inline++;
      continue;
    }
    seen.add(el);
    const {width, height} = el.getBoundingClientRect();
    if (width >= 44 && height >= 44) continue;
    const name = el.id || el.getAttribute('aria-label') || el.title || el.textContent.trim().slice(0, 48);
    small.push({control: el.localName, name, width, height});
  }
  return {tested: seen.size, inline, small, overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth)};
}
