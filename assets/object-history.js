// Phone Back visits the last distinct object and then the overview. Each
// screen supplies small serializable locations, never the underlying records.
(() => {
  'use strict';
  const mobile = matchMedia('(pointer: coarse), (max-width: 760px)');
  window.mbbsObjectHistory = (key, {restore, dismiss, same, active = () => true, owner = window}) => {
    const history = owner.history;
    let step = history.state?.[key], restoring = false, resetting = false, afterReset;
    function visit(current) {
      if (restoring || resetting || !active()) return;
      if (!step && !mobile.matches && !window.AndroidApp && !owner.AndroidApp) return;
      if (step && (!current || JSON.stringify(current) === JSON.stringify(step.current))) return;
      // Switching detail modes on one object should not displace its predecessor.
      const update = step?.current && same?.(current, step.current);
      const next = {current, previous: update ? step.previous : step?.current};
      const state = {...history.state, [key]: next};
      // An initial pan or zoom can be undone, but isn't a previous object.
      if (step && (update || !step.current || step.previous)) history.replaceState(state, '');
      else history.pushState(state, '');
      step = next;
    }
    function reset(done) {
      if (resetting) { if (done) afterReset = done; return; }
      if (!step || restoring || !active()) return done?.();
      resetting = true;
      afterReset = done;
      history.go(step.previous ? -2 : -1);
    }
    function closeOverlay(current) {
      const dialog = document.activeElement?.closest('dialog[open]') || document.querySelector('dialog[open]');
      if (!dialog) return dismiss?.(current);
      if (dialog.requestClose) dialog.requestClose();
      else if (dialog.dispatchEvent(new Event('cancel', {cancelable:true}))) dialog.close();
      return true;
    }
    function pop(event) {
      const next = event.state?.[key];
      const from = step;
      step = next;
      if (resetting) {
        resetting = false;
        afterReset?.();
        afterReset = undefined;
        return;
      }
      if (!active() || (!from && !next)) return;
      const back = from && (!next || (from.previous && !next.previous));
      restoring = true;
      try {
        if (back && closeOverlay(from.current)) {
          history.pushState({...history.state, [key]: from}, '');
          step = from;
          return;
        }
        if (back && next) {
          // The lower entry can predate several swipes or selections.
          step = {current: from.previous};
          history.replaceState({...history.state, [key]: step}, '');
        }
        restore(step?.current);
      } finally {
        restoring = false;
      }
    }
    owner.addEventListener('popstate', pop);
    return {
      visit, reset, get current() { return step?.current; },
      destroy() { owner.removeEventListener('popstate', pop); }
    };
  };
})();
