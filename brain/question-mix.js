/* A mix is a selection of existing bank indices. The normal block owns its
   questions, timing, answers and history once the student presses Start. */
(() => {
  'use strict';

  function catalogue(items, graph) {
    const names = new Map(graph?.chapters.map(c => [c.id, c.short]));
    const titles = new Map(graph?.modules.map(m => [graph.chapters[m.c].id + '/' + m.m, m.title]));
    const chapters = new Map();
    items.forEach(({chapter:c, m}, index) => {
      if (!chapters.has(c.id)) {
        chapters.set(c.id, {...c, short:names.get(c.id) || c.title, topics:new Map()});
      }
      const topics = chapters.get(c.id).topics;
      if (!topics.has(m)) {
        const title = titles.get(c.id + '/' + m);
        topics.set(m, {m, title:'Module ' + m + (title ? ' · ' + title : ''), indices:[]});
      }
      topics.get(m).indices.push(index);
    });
    return Array.from(chapters.values(), c => ({
      ...c, topics:[...c.topics.values()].sort((a,b) => a.m - b.m)
    }));
  }

  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // Equivalent teaching copies can have different IDs and option orders.
  // Only collapse them at draw time. Both source passages and all historical
  // attempts must remain addressable by their original ID and answer index.
  const identities = new WeakMap();
  function contentKey(q) {
    if (!identities.has(q)) {
      const plain = s => s.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim().toLowerCase();
      identities.set(q, JSON.stringify([plain(q.q), q.o.map(o=>plain(o[0])).sort(), plain(q.o[q.a][0])]));
    }
    return identities.get(q);
  }
  function unique(items, indices, seen = new Set()) {
    return indices.filter(i => {
      const key = contentKey(items[i]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // Mixed practice rotates subjects first, then topics within each subject.
  // Explicit chapter mixes instead give each selected chapter equal weight.
  function balanced(items, indices, limit) {
    const groups = new Map();
    for (const i of indices) {
      const subject = items[i].chapter.subject;
      if (!groups.has(subject)) groups.set(subject, []);
      groups.get(subject).push(i);
    }
    const queue = shuffle([...groups.values()].map(group => draw(items,group,limit)));
    const result = [];
    while (queue.length && result.length < limit) {
      const group = queue.shift();
      result.push(group.pop());
      if (group.length) queue.push(group);
    }
    return shuffle(result);
  }

  // Rotate through chapters and, within them, topics. Exhausted groups drop
  // out of the rotation. Each weak-spot tier gets its own independent draw.
  function draw(items, indices, limit) {
    const chapters = new Map();
    for (const i of indices) {
      const {chapter:{id}, m} = items[i];
      if (!chapters.has(id)) chapters.set(id, new Map());
      const topics = chapters.get(id);
      if (!topics.has(m)) topics.set(m, []);
      topics.get(m).push(i);
    }
    const queue = shuffle(Array.from(chapters.values(), topics =>
      shuffle(Array.from(topics.values(), shuffle))));
    const result = [];
    while (queue.length && result.length < limit) {
      const chapter = queue.shift(), topic = chapter.shift();
      result.push(topic.pop());
      if (topic.length) chapter.push(topic);
      if (chapter.length) queue.push(chapter);
    }
    return shuffle(result);
  }

  function mount(items, graph, filters, update) {
    const $ = id => document.getElementById(id);
    const panel = $('mixPanel'), toggle = $('mixToggle'), search = $('mixSearch');
    const list = $('mixList'), picked = $('mixPicked');
    const subjects = new Map();
    let chapters;
    function element(tag, parent, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text) node.textContent = text;
      if (tag === 'button') node.type = 'button';
      parent.append(node);
      return node;
    }
    function choice(parent, item) {
      const label = element('label', parent);
      item.box = element('input', label);
      item.box.type = 'checkbox';
      element('span', label, '', item.title);
      item.count = element('span', label, 'mono');
      return label;
    }
    function expand(c, open) {
      c.children.hidden = !open;
      c.toggle.setAttribute('aria-expanded', String(open));
    }
    function build() {
      chapters = catalogue(items, graph);
      for (const c of chapters) {
        if (!subjects.has(c.subject)) {
          const group = element('section', list);
          element('h3', group, 'label', c.subject);
          subjects.set(c.subject, group);
        }
        c.row = element('div', subjects.get(c.subject), 'mix-chapter');
        const head = element('div', c.row, 'row');
        choice(head, c);
        c.box.value = c.id;
        c.box.onchange = () => {
          for (const t of c.topics) t.box.checked = c.box.checked;
        };
        c.toggle = element('button', head, '', 'Topics');
        c.children = element('div', c.row, 'mix-topics');
        c.children.id = 'topics-' + c.id;
        c.children.setAttribute('role','group');
        c.children.setAttribute('aria-label',c.title);
        c.toggle.setAttribute('aria-controls', c.children.id);
        c.toggle.setAttribute('aria-label', 'Topics in ' + c.title);
        c.toggle.onclick = () => expand(c, c.children.hidden);
        expand(c, false);
        for (const t of c.topics) {
          t.row = choice(c.children, t);
          t.box.value = c.id + '/' + t.m;
        }
      }
    }
    function find() {
      const words = search.value.trim().toLowerCase().split(/\s+/);
      const hit = s => words.every(word => s.toLowerCase().includes(word));
      const visible = new Set();
      for (const c of chapters) {
        const name = [c.subject, c.title, c.short].join(' ');
        const whole = hit(name);
        for (const t of c.topics) t.row.hidden = !whole && !hit(name + ' ' + t.title);
        c.row.hidden = !whole && c.topics.every(t => t.row.hidden);
        if (!c.row.hidden) visible.add(c.subject);
        expand(c, !whole && !c.row.hidden);
      }
      for (const [subject, group] of subjects) group.hidden = !visible.has(subject);
      $('mixEmpty').hidden = !!visible.size;
      $('mixClearSearch').hidden = !search.value;
      list.scrollTop = 0;
    }
    function clear() {
      search.value = '';
      for (const c of chapters) for (const t of c.topics) t.box.checked = false;
      find();
    }
    function reset() {
      panel.hidden = true;
      $('singleScope').hidden = false;
      toggle.setAttribute('aria-expanded','false');
      toggle.textContent = 'Mix chapters';
    }
    function restore(ids) {
      if (!chapters) build();
      clear();
      const selected = new Set(ids);
      let any = false;
      for (const c of chapters) for (const t of c.topics) {
        t.box.checked = selected.has(t.box.value);
        if (t.box.checked) any = true;
      }
      if (!any) return;
      panel.hidden = false;
      $('singleScope').hidden = true;
      toggle.setAttribute('aria-expanded','true');
      toggle.textContent = 'Exit mix';
      $('advanced').open = true;
    }
    toggle.onclick = () => {
      if (panel.hidden) {
        if (!chapters) build();
        clear();
        const seed = chapters.find(c => c.id === $('chapter').value);
        const m = Number($('practiceModule').value);
        if (seed) for (const t of seed.topics) t.box.checked = !m || t.m === m;
        panel.hidden = false;
        $('singleScope').hidden = true;
        toggle.setAttribute('aria-expanded','true');
        toggle.textContent = 'Exit mix';
      } else reset();
      update();
    };
    toggle.hidden = false;
    search.oninput = find;
    search.onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
    $('mixClearSearch').onclick = () => { search.value = ''; find(); search.focus(); };
    $('mixClear').onclick = () => { clear(); update(); search.focus(); };

    // Only the chapter's children determine its selection. Search affects
    // visibility alone, and the shared exam filter controls eligibility.
    function refresh(track) {
      if (panel.hidden) return null;
      const pool = [], labels = [];
      let available = 0, unavailable = 0;
      picked.replaceChildren();
      for (const c of chapters) {
        const selected = c.topics.filter(t => t.box.checked);
        c.box.checked = selected.length === c.topics.length;
        c.box.indeterminate = !!selected.length && !c.box.checked;
        let total = 0, included = 0, empty = 0;
        for (const t of c.topics) {
          const eligible = t.indices.filter(i => !filters || filters.eligible(items[i], track));
          t.count.textContent = eligible.length;
          total += eligible.length;
          if (!t.box.checked) continue;
          pool.push(...eligible);
          included += eligible.length;
          if (!eligible.length) empty++;
        }
        c.count.textContent = c.box.indeterminate ? included + '/' + total : total;
        if (!selected.length) continue;
        if (included) available++;
        if (!included || (!c.box.checked && empty)) unavailable++;
        const suffix = c.box.checked ? '' : selected.length === 1 ? ' · M' + selected[0].m :
          ' · ' + selected.length + ' topics';
        const name = c.short + suffix;
        labels.push(name);
        const remove = element('button', picked, '', name + ' · ' + included);
        remove.setAttribute('aria-label', 'Remove ' + name + ' from mix');
        remove.onclick = () => {
          for (const t of c.topics) t.box.checked = false;
          update();
          (picked.firstElementChild || search).focus();
        };
      }
      const n = labels.length;
      const count = n + (n === 1 ? ' chapter' : ' chapters');
      $('mixCount').textContent = count + ' · ' + pool.length + (pool.length === 1 ? ' question' : ' questions');
      picked.hidden = $('mixClear').hidden = !n;
      return {pool, available, unavailable, count:n, label:'Mix · ' + (n && n <= 3 ? labels.join(' + ') : count)};
    }
    const picks = () => panel.hidden ? [] : chapters.flatMap(c=>c.topics.filter(t=>t.box.checked).map(t=>t.box.value));
    return {refresh, reset, picks, restore};
  }

  const api = {catalogue, draw, balanced, unique, mount};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.questionMix = api;
})();
