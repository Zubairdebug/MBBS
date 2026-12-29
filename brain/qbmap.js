(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const num = n => n.toLocaleString('en');
  const api = window.qbMapModel, exams = window.mbbsExams;
  const params = new URLSearchParams(location.search);
  let track = params.get('track') === 'mbbs' ? 'mbbs' : 'us';
  let focus = params.get('focus'), peer = params.get('peer'), term = params.get('term');
  let data, blocks = [], model, chapter, links, pair, choice, page, revision = 0;
  const positions = [[50,13],[82,29],[82,70],[50,86],[18,70],[18,29]];
  const size = positions.length;
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const label = c => c.subject+' · '+c.short;
  const path = (c,m) => './'+c.path+'#m'+m;
  function url(groups) {
    const p = new URLSearchParams({track,focus});
    if (groups.length > 1) { p.set('peer',peer); p.set('term',term); }
    api.drill(groups).forEach(id => p.append('drill',id));
    return './qbank.html?'+p;
  }
  function notice(message) {
    $('notice').hidden = !message;
    $('notice').textContent = message;
    if (message) {
      const retry = document.createElement('button');
      retry.textContent = 'Reload';
      retry.onclick = () => location.reload();
      $('notice').append(retry);
    }
  }
  async function refresh() {
    const request = ++revision;
    try {
      const saved = await exams.list();
      if (request !== revision) return;
      blocks = saved;
      notice('');
    } catch {
      if (request !== revision) return;
      blocks = [];
      notice('History unavailable. The map can offer practice but cannot show your saved answers.');
    }
    rebuild();
  }
  function rebuild() {
    model = api.progress(data,track,blocks,exams,read);
    const all = [...model.chapters.values()];
    if (!all.length) {
      $('content').hidden = true;
      $('coverage').textContent = 'No questions available for this track.';
      notice('Reconnect to load the current bank.');
      return;
    }
    const total = api.summary(all.flatMap(c => c.rows));
    $('coverage').textContent = num(total.answered)+' of '+num(total.total)+' answered · '+num(total.right)+' correct · '+num(total.missed)+' missed';
    for (const button of $('track').children) button.setAttribute('aria-pressed',button.value === track);
    $('content').hidden = false;
    $('focus').replaceChildren();
    for (const subject of new Set(all.map(c => c.subject))) {
      const group = document.createElement('optgroup');
      group.label = subject;
      for (const c of all.filter(c => c.subject === subject)) group.append(new Option(c.short,c.id));
      $('focus').append(group);
    }
    // Begin with a missed question, then a read module, then the chapter
    // with the most material for a paired drill on a fresh device.
    if (!model.chapters.has(focus)) {
      const rank = c => {
        const s = api.summary(c.rows);
        return s.missed*10000 + s.ready*100 + (api.links(model,c)[0]?.choices[0].score || 0);
      };
      focus = all.map(c => [c.id,rank(c)]).sort((a,b) => b[1]-a[1])[0][0];
    }
    openChapter(focus,peer,term);
  }
  function openChapter(id,other,name) {
    focus = id;
    chapter = model.chapters.get(id);
    $('focus').value = id;
    links = api.links(model,chapter);
    select(other,name);
    $('subject').textContent = chapter.subject+' · '+chapter.code;
    $('chapter').textContent = chapter.title;
    modules();
  }
  function select(other,name) {
    pair = links.find(p => p.peer.id === other) || links[0];
    choice = pair?.choices.find(t => t.name === name) || pair?.choices[0];
    peer = pair?.peer.id;
    term = choice?.name;
    page = Math.max(0,Math.floor(links.indexOf(pair)/size));
    const p = new URLSearchParams({track,focus});
    if (pair) { p.set('peer',peer); p.set('term',term); }
    history.replaceState(null,'','?'+p+location.hash);
    draw();
    detail();
  }
  // The tick order follows the bank and stays fixed as the answers change.
  function dial(c,center) {
    const s = api.summary(c.rows);
    const ticks = c.rows.map((r,i) =>
      '<path transform="rotate('+360*i/s.total+' 50 50)" d="M50 3V'+(center ? 10 : 13)+'" class="'+
      (r.correct == null ? 'new' : r.correct ? 'good' : 'bad')+'"/>').join('');
    return '<span class="disc"><svg viewBox="0 0 100 100" aria-hidden="true" style="stroke-width:'+
      Math.min(center ? 2 : 3.8,205/s.total)+'">'+ticks+'</svg><b>'+s.right+'<small>/'+s.total+'</small></b>'+
      (center ? '<em>correct</em>' : '')+'</span><span class="caption">'+esc(c.short)+'</span>';
  }
  function draw() {
    const pages = Math.ceil(links.length/size);
    $('page').textContent = (page+1)+' / '+pages;
    $('pager').hidden = pages < 2;
    const shown = links.slice(page*size,page*size+size);
    const plot = $('plot'), active = document.activeElement?.dataset.peer;
    let nodes = '';
    shown.forEach((p,i) => {
      const current = pair === p, t = current ? choice : p.choices[0], c = p.peer;
      const [x,y] = positions[i];
      nodes += '<button class="node" style="left:'+x+'%;top:'+y+'%" data-strength="'+t.strength+'" data-peer="'+esc(c.id)+'" aria-pressed="'+current+
        '" aria-label="'+esc(label(c))+' · '+esc(t.name)+' · '+Math.round(t.strength*100)+'% link strength">'+dial(c,false)+'</button>';
    });
    plot.innerHTML = '<svg class="web" aria-hidden="true"><ellipse cx="50%" cy="49.5%" rx="37.5%" ry="36.5%"/><g></g></svg>'+
      '<a class="node center" href="#modules" aria-label="View '+esc(chapter.short)+' modules">'+dial(chapter,true)+'</a>'+nodes;
    connect();
    if (active) [...plot.querySelectorAll('button')].find(b => b.dataset.peer === active)?.focus({preventScroll:true});
  }
  // Measure only the exposed span. Otherwise short progress strokes would
  // disappear beneath the central ring, particularly on small screens.
  function connect() {
    const plot = $('plot'), center = plot.querySelector('.center');
    if (!center || !plot.clientWidth) return;
    const x = plot.clientWidth/2, y = plot.clientHeight/2;
    plot.querySelector('.web g').innerHTML = [...plot.querySelectorAll('button')].map((button,i) => {
      const dx = (positions[i][0]-50)*x/50, dy = (positions[i][1]-50)*y/50;
      const length = Math.hypot(dx,dy);
      const start = (center.offsetWidth/2+5+(i===3 ? center.lastChild.offsetHeight+6 : 0))/length;
      const end = 1-(button.offsetWidth/2+7+(i===0 ? button.lastChild.offsetHeight+5 : 0))/length;
      const middle = (start+end)/2, bend = (end-start)*.22;
      const d = 'M'+(x+dx*start)+' '+(y+dy*start)+' Q'+(x+dx*middle-dy*bend)+' '+(y+dy*middle+dx*bend)+' '+(x+dx*end)+' '+(y+dy*end);
      const strength = Number(button.dataset.strength);
      return '<g class="'+(button.dataset.peer===peer?'selected':'')+'"><path d="'+d+'"/>'+
        (strength ? '<path class="solid" d="'+d+'" pathLength="100" stroke-dasharray="'+strength*100+' 100"/>' : '')+'</g>';
    }).join('');
  }
  new ResizeObserver(connect).observe($('plot'));
  function side(c,rows,s) {
    const m = rows.find(r => r.correct === false)?.q.m || rows.find(r => !r.correct)?.q.m || rows[0].q.m;
    return '<div class="side"><div><strong>'+esc(c.short)+'</strong><span>'+s.right+' / '+s.total+' correct</span></div>'+
      '<div class="bar"><i style="width:'+100*s.right/s.total+'%"></i><i style="width:'+100*s.missed/s.total+'%"></i></div>'+
      '<div><span>'+s.missed+' missed · '+(s.total-s.answered)+' untested</span><a href="'+path(c,m)+'">Read M'+m+' ↗</a></div></div>';
  }
  function detail() {
    const el = $('details');
    if (!pair) {
      el.innerHTML = '<h2>No shared terms</h2><p>Pick another chapter or practise the modules below.</p><a class="pill" href="#modules">View modules ↓</a>';
      return;
    }
    const {left,right,a,b,strength,before} = choice;
    const n = Math.min(6,left.length+right.length);
    const weak = a.right/a.total < b.right/b.total ? chapter : pair.peer;
    const hint = a.missed+b.missed ? 'Start with the questions you missed on this link.' :
      a.ready+b.ready ? 'You’ve read a module on this link. Test it while it’s fresh.' :
      strength === 1 ? 'You answered every question on both sides correctly. Try another term or repeat for recall.' :
      a.right/a.total !== b.right/b.total ? 'Practise '+esc(weak.short)+' to strengthen the weaker side.' :
      'Answer questions from both chapters to build this connection.';
    const reselect = document.activeElement?.id === 'term';
    const change = before == null ? 'Shared term · ' : 'Last block · '+Math.round(before*100)+'% → ';
    el.innerHTML = '<div class="tag">'+change+Math.round(strength*100)+'% connected</div>'+
      '<h2 aria-live="polite">'+esc(term)+'</h2>'+
      (pair.choices.length > 1 ? '<select id="term" aria-label="Choose a shared term">'+pair.choices.map((x,i) =>
        '<option value="'+i+'" '+(x===choice?'selected':'')+'>'+esc(x.name)+' · '+(x.a.total+x.b.total)+' questions</option>').join('')+'</select>' : '')+
      '<p class="hint">'+hint+'</p>'+side(chapter,left,a)+side(pair.peer,right,b)+
      '<a class="pill primary" id="drill" href="'+url([left,right])+'">Practise both · '+n+' questions <span>→</span></a>'+
      '<p class="sub">Tutor mode · Untimed</p><div class="more"><a href="./brain/index.html#n='+encodeURIComponent(term)+'">Look up term ↗</a>'+
      '<button id="refocus">Focus on '+esc(pair.peer.short)+' →</button></div>';
    if ($('term')) {
      $('term').onchange = e => select(peer,pair.choices[e.target.value].name);
      if (reselect) $('term').focus({preventScroll:true});
    }
    $('refocus').onclick = () => {
      resetFilters();
      openChapter(peer,focus,term);
      $('focus').focus();
    };
  }
  function resetFilters() { $('search').value = ''; $('filter').value = 'all'; }
  function modules() {
    const match = {all:()=>true,missed:r=>r.correct===false,ready:r=>r.read && r.correct==null,
      shaky:r=>r.shaky,unseen:r=>r.correct==null}[$('filter').value];
    const text = $('search').value.trim().toLowerCase();
    const selected = [];
    let html = '';
    for (const m of chapter.modules.values()) {
      if (!('m'+m.m+' '+m.title).toLowerCase().includes(text)) continue;
      const rows = m.rows.filter(match);
      if (!rows.length) continue;
      selected.push(...rows);
      const s = api.summary(rows);
      html += '<div class="module"><span class="tag">M'+m.m+(chapter.done.has(m.m)?' · Read':'')+'</span>'+
        '<a href="'+path(chapter,m.m)+'">'+esc(m.title)+' ↗</a><span>'+s.right+'/'+s.total+' correct · '+s.missed+' missed</span>'+
        '<a class="pill" aria-label="Practise module '+m.m+'" href="'+url([rows])+'">Practise '+Math.min(6,rows.length)+'</a></div>';
    }
    $('chapterDrill').hidden = !selected.length;
    $('chapterDrill').href = selected.length ? url([selected]) : './qbank.html';
    $('chapterDrill').textContent = 'Practise selection · '+Math.min(6,selected.length)+' →';
    $('list').innerHTML = html || '<p>No questions match these filters. <button id="reset" class="pill">Reset filters</button></p>';
    if ($('reset')) $('reset').onclick = () => { resetFilters(); modules(); $('search').focus(); };
  }
  $('plot').onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.peer !== peer) select(button.dataset.peer);
    if (matchMedia('(max-width: 900px)').matches) $('details').scrollIntoView({block:'nearest'});
  };
  function turn(step) {
    const count = Math.ceil(links.length/size);
    select(links[((page+step+count)%count)*size].peer.id);
  }
  $('prev').onclick = () => turn(-1);
  $('next').onclick = () => turn(1);
  $('search').oninput = $('filter').onchange = modules;
  $('focus').onchange = e => { resetFilters(); openChapter(e.target.value); };
  if (!api || !window.BRAIN || !window.MBBS_QBANK || !window.MBBS_PRACTICE) {
    $('coverage').textContent = 'Question bank unavailable.';
    notice('Reconnect to load the map.');
    return;
  }
  data = api.catalogue(MBBS_QBANK.items.concat(MBBS_PRACTICE.prof),BRAIN);
  $('track').onclick = e => {
    const button = e.target.closest('button');
    if (!button || track === button.value) return;
    track = button.value;
    resetFilters();
    rebuild();
  };
  refresh();
  addEventListener('pageshow',e => { if (e.persisted) refresh(); });
  document.addEventListener('visibilitychange',() => { if (!document.hidden) refresh(); });
  addEventListener('exams:status',refresh);
  addEventListener('hubsync:changed',rebuild);
  addEventListener('storage',e => {
    if (e.key === 'hubsync_session' || !e.key) refresh();
    else if (data.graph.chapters.some(c => [c.key,c.shaky+'sbas',c.build?.[0]].includes(e.key))) rebuild();
  });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
