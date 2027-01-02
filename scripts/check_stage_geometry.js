// Run in a browser test after mounting a chapter module. Never load this on the study page.
// Each call inspects the current frame only. Review the drawing itself in both themes.
async function checkStageGeometry(root = document) {
  await document.fonts.ready;
  const report = {theme: document.documentElement.dataset.theme, diagrams: [], issues: [], manualPins: []};
  const visible = el => {
    for (let node = el; node instanceof SVGElement; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
      if (node.matches('defs, clipPath, mask, marker, pattern, symbol')) return false;
    }
    return true;
  };
  for (const svg of root.querySelectorAll('#hero-art, .stage :is(.st-v,.scroller,.pan,.screen,.model-window) > svg[viewBox]')) {
    if (!svg.getClientRects().length || !svg.clientWidth || !visible(svg)) continue;
    const hero = svg.id === 'hero-art';
    const name = hero ? svg.id : svg.closest('.stage').dataset.stage || svg.closest('.stage').id;
    const issue = message => report.issues.push(`${name} — ${message}`);
    const vb = svg.viewBox.baseVal;
    if (!hero && (vb.x || vb.y || vb.width !== 840 || vb.height !== 380)) issue('Expected viewBox 0 0 840 380');

    // Map nested transforms, including mirrored halves, into the outer SVG's units.
    const toView = svg.getScreenCTM().inverse();
    const bounds = el => {
      const {x, y, width, height} = el.getBBox();
      const m = toView.multiply(el.getScreenCTM());
      const corners = [x, x + width].flatMap(u =>
        [y, y + height].map(v => new DOMPoint(u, v).matrixTransform(m)));
      const xs = corners.map(p => p.x), ys = corners.map(p => p.y);
      return {left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys)};
    };
    const clearance = (a, b) => Math.hypot(
      Math.max(0, a.left - b.right, b.left - a.right),
      Math.max(0, a.top - b.bottom, b.top - a.bottom));
    const labels = [];
    for (const text of svg.querySelectorAll('text')) {
      if (!visible(text)) continue;
      const box = bounds(text);
      const label = text.cloneNode(true);
      label.querySelectorAll('title,desc').forEach(el => el.remove());
      const value = label.textContent.trim();
      if (!value || box.right <= box.left) continue;
      if (!hero && Math.min(box.left, box.top, vb.width - box.right, vb.height - box.bottom) < 23.99)
        issue(`Label “${value}” enters the 24 px margin`);
      for (const prior of labels) {
        if (clearance(box, prior.box) < 9.99) issue(`Check spacing between “${prior.value}” and “${value}”`);
      }
      labels.push({value, box});
    }
    const targets = [...svg.querySelectorAll('[data-landmark]')].filter(visible);
    const pins = [...svg.querySelectorAll(':is([data-structure], [data-anat], [data-pin]) .pin')].filter(visible);
    const overlays = [...svg.parentElement.querySelectorAll(':scope > .model-pin[data-xy]')].filter(el => el.getClientRects().length);
    for (const el of overlays) {
      const box = el.getBoundingClientRect();
      const [x, y] = el.dataset.xy.split(' ').map(Number);
      const actual = new DOMPoint(box.left + box.width / 2, box.top + box.height / 2).matrixTransform(toView);
      if (Math.hypot(x - actual.x, y - actual.y) > 1.5) issue('Selection ring moved off ' + el.dataset.point);
      if (box.width < 44 || box.height < 44) issue('Small tap target for ' + el.dataset.point);
      if (!el.getAttribute('aria-label')) issue('Unnamed pin ' + el.dataset.point);
    }
    for (const pin of pins) {
      const control = pin.closest('[data-structure], [data-anat], [data-pin]');
      const owner = control.dataset;
      const id = owner.structure || owner.anat || owner.pin;
      // Fit can shrink a 44-unit SVG circle to a much smaller touch target.
      const hitArea = control.querySelector(':scope > .hit');
      if (hitArea) {
        const rect = hitArea.getBoundingClientRect();
        if (rect.width < 43.99 || rect.height < 43.99) issue(`Small tap target for ${id}`);
      }
      const b = bounds(pin);
      const centre = new DOMPoint((b.left + b.right)/2, (b.top + b.bottom)/2);
      if (centre.x < vb.x || centre.y < vb.y || centre.x > vb.x + vb.width || centre.y > vb.y + vb.height)
        issue(`Pin ${id} falls outside the viewBox`);
      for (const label of labels) {
        if (clearance(b, label.box) < 9.99) issue(`Check pin ${id} near “${label.value}”`);
      }
      // Use real painted geometry, never the transparent tap area around a pin.
      const shapes = targets.filter(el => el instanceof SVGGeometryElement &&
        el.dataset.landmark.split(/\s+/).includes(id) && !el.matches('.pin, [fill="transparent"]'));
      if (!shapes.length) {
        report.manualPins.push(`${name}/${id}`);
        continue;
      }
      const hit = shapes.some(el => {
        const point = centre.matrixTransform(svg.getScreenCTM()).matrixTransform(el.getScreenCTM().inverse());
        const style = getComputedStyle(el);
        return (style.fill !== 'none' && +style.fillOpacity > 0 && el.isPointInFill(point)) ||
          (style.stroke !== 'none' && +style.strokeOpacity > 0 && el.isPointInStroke(point));
      });
      if (!hit) issue(`Pin ${id} misses its marked geometry`);
    }
    report.diagrams.push({name, labels: labels.length, pins: pins.length + overlays.length});
  }
  if (!report.diagrams.length) report.issues.push('No visible diagrams. Mount the module before checking.');
  return report;
}
