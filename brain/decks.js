/* Custom AnKing decks. Rules refer to the local catalog. The portable file
   contains no card content, captured answers, schedules or activity totals. */
(() => {
  'use strict';
  const normalize = value => String(value || '').toLowerCase().replace(/[_\s]+/g,' ').trim();
  const iso = day => new Date(day*86400000).toISOString().slice(0,10);
  const path = value => value.split('/').map(s=>s.trim()).filter(Boolean).join('/');
  const bound = d => !d.smart || d.add.length>0 || d.remove.length>0;
  const different = (d,stamp) => bound(d) && d.pack!==stamp;
  function add(map,k,id) {
    if (!map.has(k)) map.set(k,new Set());
    map.get(k).add(id);
  }
  function localIndex(pack,graph) {
    const options = {subject:new Map(),chapter:new Map(),module:new Map(),tag:new Map(),
      question:new Map(),block:new Map(),status:new Map(Object.entries({
        new:'Unseen',due:'Due now',seen:'Already studied',bookmarked:'Bookmarked on this device',
        weak:'Weak cards',low:'Below target recall',hard:'Difficulty at least 7',forgotten:'Lapses or failed recall',
        leech:'Leeches',mistake:'QBank mistakes',open:'Unresolved QBank mistakes'
      }))};
    const sets = {subject:new Map(),chapter:new Map(),module:new Map(),question:new Map(),block:new Map()};
    const titles = new Map((graph?.modules || []).map(m=>[graph.chapters[m.c].id+'/'+m.m,m.title]));
    const tags = new Map();
    const subjects = new Map(pack.chapters.map(c=>[normalize(c.subject),c.subject]));
    for (const [key,name] of Object.entries({pharma:'Pharmacology',patho:'Pathology',physio:'Physiology',
      micro:'Microbiology',biochem:'Biochemistry',immuno:'Immunology',anatomy:'Anatomy',unsorted:'Unsorted'})) subjects.set(key,name);
    const cards = pack.catalog.map(c=>{
      if (c.subject) {
        const subject = subjects.get(normalize(c.subject)) || c.subject;
        options.subject.set(subject,subject);
        add(sets.subject,subject,c.id);
      }
      for (const tag of c.tags) {
        if (options.tag.has(tag)) continue;
        let parent = '';
        for (const part of tag.split('::')) {
          const full = parent ? parent+'::'+part : part;
          add(tags,parent,full);
          options.tag.set(full,full);
          parent = full;
        }
      }
      return {...c, search:normalize(c.topic+' '+c.text+' '+c.tags.join(' '))};
    });
    for (const c of pack.chapters) {
      options.subject.set(c.subject,c.subject);
      options.chapter.set(c.id,c.label);
      const ids = new Set(c.ids);
      for (const card of cards) if (card?.chapter===c.id) ids.add(card.id);
      sets.chapter.set(c.id,ids);
      for (const id of ids) add(sets.subject,c.subject,id);
      for (const [n,list] of Object.entries(pack.modules[c.id] || {})) {
        const k = c.id+'/'+n;
        options.module.set(k,c.label+' · '+n+' · '+(titles.get(k)||'Module '+n));
        sets.module.set(k,new Set(list));
      }
    }
    for (const [name,ids] of Object.entries(pack.subjects || {})) {
      options.subject.set(name,name);
      for (const id of ids) add(sets.subject,name,id);
    }
    return {cards,sets,tags,options};
  }
  // Pack membership is stable. Rebuild the smaller QBank indexes on each
  // refresh while keeping the text and tag tree local to this open dialog.
  function catalog(pack,graph,errors,cached) {
    const base=cached || localIndex(pack,graph);
    const {cards,tags}=base;
    const options={...base.options,question:new Map(),block:new Map()};
    const sets={...base.sets,question:new Map(),block:new Map()};
    // Match the original rows by identity. Revisions excluded by the mistake
    // model cannot leak back into a deck through a block filter.
    const runs = new Map();
    for (const [key,row] of Object.entries(errors)) if (key.startsWith('q/')) runs.set(row,key.split('/')[3]);
    const times = new Map();
    for (const c of pack.cards) {
      for (const link of c.links) {
        const {ref,q} = link.source;
        options.question.set(ref,q.chapter.title+' · '+q.id+' · '+q.q.replace(/<[^>]+>/g,'').slice(0,100));
        add(sets.question,ref,c.id);
        for (const attempt of link.attempts) {
          const run = runs.get(attempt);
          if (!run) continue;
          add(sets.block,run,c.id);
          times.set(run,Math.min(times.get(run) || Infinity,attempt[0]));
        }
      }
    }
    for (const [run,time] of [...times].sort((a,b)=>b[1]-a[1]))
      options.block.set(run,new Date(time).toLocaleString()+' · '+run.slice(-5)+' · '+sets.block.get(run).size+' cards');
    return {cards,sets,tags,options};
  }

  function matches(deck,index,metrics,stamp) {
    if (different(deck,stamp)) return [];
    const include = new Set(deck.add), exclude = new Set(deck.remove);
    const groups = [];
    // OR begins an alternative. Within a group every condition must hold.
    for (const [op,not,field,value] of deck.rules) {
      if (!value.trim()) continue;
      if (!groups.length || op==='OR') groups.push([]);
      const ids = index.sets[field]?.get(value);
      const term = normalize(value);
      groups.at(-1).push(card => {
        const found = field==='topic' ? card.search.includes(term) :
          field==='tag' ? card.tags.some(t=>t===value || t.startsWith(value+'::')) :
          field==='status' ? metrics[card.id].flags.has(value) : !!ids?.has(card.id);
        return found!==not;
      });
    }
    return index.cards.filter(c=>!exclude.has(c.id) &&
      (include.has(c.id) || groups.some(g=>g.every(test=>test(c))))).map(c=>c.id);
  }

  function states(pack,normal,state,fs,engine,today,now) {
    const records = fs.rows(state,pack.stamp);
    const config = fs.prefs(state);
    // Keep an interrupted Daily session intact. Its remaining cards already
    // have a place in the queue, including any pending Classic retries.
    const paused = state.session;
    const reserved = new Set(paused?.[1]===pack.stamp ?
      [...paused[2].map(row=>row[0]),...paused[5]].slice(paused[3]) : []);
    const linked = new Map(pack.cards.map(c=>[c.id,fs.mistake(c,c,records,today,now)]));
    return pack.catalog.map(({id})=>{
      const r = records.get(id), base = normal[id], miss = linked.get(id);
      const flags = new Set();
      const seen = !!(base || r || miss?.step);
      const due = base && base.due<=today && !(base.at>now);
      const mistake = miss && !miss.control && miss.status!=='Mastered';
      const fresh = !seen && !miss;
      const recall = r ? fs.recall(engine,r,today) : null;
      if (seen) flags.add('seen');
      if (fresh) flags.add('new');
      if (pack.bookmarks.has(id)) flags.add('bookmarked');
      if (due || miss?.ready) flags.add('due');
      if (miss) flags.add('mistake');
      if (mistake) flags.add('open');
      if (r && recall<config[2]/100) flags.add('low');
      if (r?.[4]>=7) flags.add('hard');
      if ((r?.[11] ?? base?.lapses ?? 0)>0) flags.add('forgotten');
      if ((r?.[11] ?? base?.lapses ?? 0)>=config[6]) flags.add('leech');
      if (['low','hard','forgotten','open'].some(k=>flags.has(k))) flags.add('weak');
      return {flags,recall,difficulty:r?.[4],fresh,due,reserved:reserved.has(id),
        nextAt:Math.min(...[base?.at,miss?.at].filter(t=>t>now)),miss:miss?.ready ? miss : null,
        order:Math.min(due?base.due:Infinity,miss?.ready?miss.due||today:Infinity)};
    });
  }
  function plan(ids,metrics,allow,limit) {
    const due=[],fresh=[],regular=new Set(),mistakes=new Map();
    let recall=0,diff=0,rated=0,seen=0,nextAt=Infinity;
    for (const id of ids) {
      const m=metrics[id];
      nextAt=Math.min(nextAt,m.nextAt);
      if (m.flags.has('seen')) seen++;
      if (m.recall!=null) { rated++; recall+=m.recall; diff+=m.difficulty; }
      if (m.due || m.miss) due.push(id);
      if (m.due) regular.add(id);
      if (m.miss) mistakes.set(id,m.miss);
      if (m.fresh) fresh.push(id);
    }
    due.sort((a,b)=>metrics[a].order-metrics[b].order || a-b);
    const ready=[...due,...fresh], pending=ready.filter(id=>!metrics[id].reserved);
    const available=pending.filter(allow);
    return {seen,rated,nextAt,reserved:ready.length-pending.length,recall:rated?recall/rated:null,difficulty:rated?diff/rated:null,
      due:due.length,fresh:fresh.length,available:available.length,regular,mistakes,ids:available.slice(0,limit)};
  }
  if (typeof module!=='undefined') { module.exports={catalog,matches,states,plan,different,path}; return; }
  const api=window.ankingDaily, hub=window.hubSync, key='mbbs_anking_decks_v1';
  const $=id=>document.getElementById(id), dialog=$('deck-library'), body=$('dk-body');
  if (!dialog || !api || !hub?.mergeDecks) return;
  const el=(tag,text,cls)=>{
    const n=document.createElement(tag);
    if (text!=null) n.textContent=text;
    if (cls) n.className=cls;
    return n;
  };
  const help=text=>el('p',text,'dk-help');
  const label=text=>el('div',text,'dk-label');
  function row(...items) {
    const r=el('div',null,'dk-row');
    r.append(...items);
    return r;
  }
  function error(msg='') {
    $('dk-error').hidden=!msg;
    $('dk-error').textContent=msg;
  }
  const safe=fn=>async (...args)=>{
    error();
    try { await fn(...args); }
    catch(e) { error(e.message || 'Unable to save. Check storage and try again.'); }
  };
  function button(name,fn,cls='br') {
    const b=el('button',name,'ctl '+cls);
    b.type='button';
    b.onclick=safe(fn);
    return b;
  }
  function input(name,value='',type='text') {
    const n=el('input');
    n.type=type;
    n.value=value;
    n.setAttribute('aria-label',name);
    return n;
  }
  function field(name,control) {
    const n=el('label',name);
    n.append(control);
    return n;
  }
  function select(name,opts,value) {
    const s=el('select');
    s.setAttribute('aria-label',name);
    for(const [v,text] of opts) s.add(new Option(text,v));
    s.value=value;
    return s;
  }
  function show(title,...items) {
    error();
    clearTimeout(timer);
    observer?.disconnect();
    observer=null;
    dialog.classList.toggle('dk-long',title.length>24);
    $('dk-title').textContent=title;
    body.replaceChildren(...items);
    dialog.scrollTop=0;
    $('dk-close').focus({preventScroll:true});
  }
  const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const read=()=>hub.mergeDecks(JSON.parse(localStorage.getItem(key)||'{}'));
  function save(name,value,version) {
    const data=read(), prev=data[name]?.[0];
    if (version!=null && prev!==version) throw Error('This deck changed elsewhere. Reopen it before editing.');
    const stamp=Math.max(Date.now(),(prev||0)+1);
    if (value && !hub.validDeck(value)) throw Error('Check the deck name, conditions, date and session size.');
    data[name]=value?[stamp,value]:[stamp];
    localStorage.setItem(key,JSON.stringify(data));
    shortcuts();
    dispatchEvent(new Event('anking:review'));
  }
  function definitions() {
    const data=read();
    return Object.keys(data).filter(k=>k.startsWith('d/') && data[k][1]).map(k=>({
      id:k.slice(2),version:data[k][0],deck:data[k][1],recent:data['u/'+k.slice(2)]?.[0]||0
    })).sort((a,b)=>Number(b.deck.star)-Number(a.deck.star) || b.recent-a.recent || a.deck.name.localeCompare(b.deck.name));
  }
  const count=n=>n.toLocaleString()+(n===1?' card':' cards');
  const pct=v=>v==null?'—':Math.round(v*100)+'%';
  const folderName=d=>d.folder.split('/').join(' / ');
  const kind=d=>[d.smart?'Smart':'Fixed',d.exam,d.date?iso(d.date):''].filter(Boolean).join(' · ');
  const description=d=>[folderName(d),kind(d)].filter(Boolean).join(' · ');
  function emblem() {
    const mark=el('span',null,'dk-mark');
    mark.setAttribute('aria-hidden','true');
    return mark;
  }
  function empty(message,action) {
    const box=el('div',null,'dk-empty'), sample=el('div',null,'dk-stack dk-sample');
    const cover=el('div',null,'dk-face');
    cover.append(emblem());
    sample.append(cover);
    box.append(sample,help(message));
    if(action) box.append(action);
    return box;
  }
  function shortcuts() {
    const host=$('dk-shortcuts');
    if (!host) return;
    host.replaceChildren();
    const list=definitions();
    const recent=list.filter(x=>x.recent).sort((a,b)=>b.recent-a.recent).slice(0,3);
    for (const [title,entries] of [['Favourites',list.filter(x=>x.deck.star)],['Recently studied',recent]]) {
      if (!entries.length) continue;
      const line=row(label(title));
      for (const item of entries) line.append(button(item.deck.name,()=>open(item.id),'dk-link'));
      host.append(line);
    }
    if (!host.childNodes.length) host.append(help('Build a study set from your chapters, topics and missed questions.'));
  }

  let pack,index,metrics,state,seconds,cached,cachedCards,editing=false,dirty=false,selected='',token=0;
  let folder='',view='all',search='',timer,observer,libraryTop=0,previewing=false;
  function library(note='',returnTo='') {
    dirty=editing=false;
    selected='';
    let list=definitions();
    const controls=row(button('New deck',()=>edit(),'solid'),button('Import deck',()=>file.click()),
      button('Manage pack',api.settings));
    controls.classList.add('dk-controls');
    const file=input('Import a deck','','file');
    file.accept='.json,application/json';
    file.hidden=true;
    file.onchange=safe(async()=>{
      const f=file.files[0];
      file.value='';
      if (!f) return;
      if (f.size>4*1024*1024) throw Error('Choose a deck definition smaller than 4 MB.');
      const data=JSON.parse(await f.text());
      if (data.format!=='mbbs-deck-1' || !hub.validDeck(data.deck)) throw Error('Choose a valid deck definition exported from this library.');
      if (different(data.deck,pack.stamp)) throw Error('Load the original pack before importing fixed or manually selected cards.');
      if ([...data.deck.add,...data.deck.remove].some(i=>i>=pack.total)) throw Error('Some selected cards are missing from this pack.');
      edit(null,{...data.deck,star:false,pack:pack.stamp});
    });
    const nav=el('div',null,'dk-stacks');
    const query=input('Search decks',search,'search');
    query.placeholder='Find a deck, exam or folder';
    const folders=new Set();
    for (const {deck} of list) {
      const parts=deck.folder.split('/').filter(Boolean);
      for (let i=1;i<=parts.length;i++) folders.add(parts.slice(0,i).join('/'));
    }
    if (!folders.has(folder)) folder='';
    const pick=select('Folder',[['','All folders'],...[...folders].sort().map(f=>[f,f.split('/').join(' / ')])],folder);
    const order=select('Show decks',[['all','All decks'],['star','Favourites'],['recent','Recent']],view);
    const reset=()=>{ folder=search='';view='all';library(); };
    // A smart deck may match the entire pack. Count each visible stack once
    // per library visit, without building or advancing any review queues.
    const totals=new Map();
    function summarize(face,d) {
      if (!totals.has(d)) {
        const ids=matches(d,index,metrics,pack.stamp);
        let seen=0,due=0;
        for (const id of ids) {
          const flags=metrics[id].flags;
          if (flags.has('seen')) seen++;
          if (flags.has('due')) due++;
        }
        totals.set(d,{size:ids.length,due,seen});
      }
      const {size,due,seen}=totals.get(d);
      const progress=size?seen/size:0;
      const info=face.querySelector('.dk-counts');
      info.replaceChildren(el('span',count(size)+' · '+due+' due'));
      if (size) info.append(el('span',pct(progress)+' seen'));
      face.style.setProperty('--seen',progress);
    }
    const pending=new WeakMap();
    function render(focusId='',fromStar=false) {
      observer?.disconnect();
      nav.replaceChildren();
      const found=list.filter(({deck:d,recent})=>(!folder||d.folder===folder||d.folder.startsWith(folder+'/')) &&
        (view==='all'||(view==='star'?d.star:recent)) && normalize(d.name+' '+description(d)).includes(normalize(search)));
      if(view==='recent') found.sort((a,b)=>b.recent-a.recent);
      if (!found.length) {
        nav.append(list.length?empty('No decks match these filters.',button('Reset filters',reset)):
          empty('Choose New deck to collect cards from a topic, chapter or missed question.'));
      }
      let target;
      for(const item of found) {
        const d=item.deck;
        const stack=el('div',null,'dk-stack');
        const go=button('',()=>{libraryTop=dialog.scrollTop;detail(item.id);},'dk-face');
        const tag=el('span',kind(d),'dk-kind');
        tag.prepend(emblem());
        const name=el('strong',d.name);
        go.append(tag,name);
        if (d.folder) go.append(el('span',folderName(d),'dk-folder'));
        const mismatch=different(d,pack.stamp);
        go.append(el('span',mismatch?'Original pack needed':'Counting cards…','dk-counts'));
        if (!mismatch) {
          if (observer) {pending.set(go,d);observer.observe(go);}
          else summarize(go,d);
        }
        const fav=button(d.star?'★':'☆',()=>{
          save('d/'+item.id,{...d,star:!d.star},item.version);
          list=definitions();
          totals.clear();
          render(item.id,true);
        },'dk-star');
        fav.setAttribute('aria-label',(d.star?'Unfavourite ':'Favourite ')+d.name);
        fav.setAttribute('aria-pressed',String(d.star));
        stack.append(go,fav);
        nav.append(stack);
        if (item.id===focusId) target=fromStar?fav:go;
      }
      if (focusId) {
        if (!fromStar) dialog.scrollTop=libraryTop;
        const control=target||nav.querySelector('button')||controls.firstChild;
        control.focus({preventScroll:true});
        control.scrollIntoView({block:'nearest'});
      }
    }
    query.oninput=()=>{search=query.value;render();};
    pick.onchange=()=>{folder=pick.value;render();};
    order.onchange=()=>{view=order.value;render();};
    const filters=row(query,pick,order);
    filters.classList.add('dk-search');
    show('Deck library',controls,file,help(note||count(pack.count ?? pack.total)+' in pack · One shared schedule'),filters,nav);
    filters.hidden=!list.length;
    if ('IntersectionObserver' in window) {
      observer=new IntersectionObserver(entries=>{
        for (const {target,isIntersecting} of entries) {
          if (!isIntersecting || !nav.contains(target) || !nav.isConnected) continue;
          observer.unobserve(target);
          summarize(target,pending.get(target));
        }
      },{root:dialog,rootMargin:'140px'});
    }
    if (pack.unavailable) body.prepend(help('QBank matching is unavailable. Reload to include missed questions.'));
    render(returnTo);
  }

  function download(d) {
    const blob=new Blob([JSON.stringify({format:'mbbs-deck-1',deck:{...d,star:false}},null,2)],{type:'application/json'});
    const link=el('a');
    link.href=URL.createObjectURL(blob);
    link.download=(d.name.replace(/[^\w-]+/g,'-')||'custom')+'.deck.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  function calculate(d) {
    const ids=matches(d,index,metrics,pack.stamp);
    const fs=api.scheduler(),config=fs.prefs(state);
    const allow=fs.gate(pack.siblings,fs.rows(state,pack.stamp),api.today(),config[1] && config[7]);
    const planData=plan(ids,metrics,allow,d.limit);
    return {ids,planData};
  }
  const estimate=n=>n?'~'+Math.max(1,Math.ceil(n*seconds/60))+' min':'0 min';
  function previewCards(ids) {
    if (!api.samePack(pack.stamp)) return error('Pack changed. Reopen the library to refresh the cards.');
    api.previewDeck(ids);
    previewing=true;
  }
  function cardList(ids) {
    const stamp=pack.stamp, section=el('section',null,'dk-browse');
    const query=input('Find a card in this deck','','search');
    query.placeholder='Find a card or topic';
    const list=el('div',null,'dk-fronts');
    const heading=el('h3','Cards');
    const more=button('Show more cards',()=>append(true));
    let filtered,shown;
    function render() {
      const term=normalize(query.value);
      filtered=term?ids.filter(id=>index.cards[id].search.includes(term)):ids;
      shown=0;
      heading.textContent=term?count(filtered.length):'Cards';
      list.replaceChildren();
      if (!filtered.length) {
        more.hidden=true;
        list.append(help('No cards match your search.'),button('Reset search',()=>{
          query.value='';render();query.focus();
        }));
      } else append(false);
    }
    async function append(focus) {
      const batch=filtered.slice(shown,shown+12);
      const rows=batch.map(id=>{
        const m=metrics[id];
        const status=m.reserved?'Daily review':m.flags.has('due')?'Due':m.fresh?'New':m.flags.has('seen')?'Studied':'Mistake';
        const front=button('',()=>previewCards([id]),'dk-front');
        const prompt=el('span','Card #'+id,'dk-prompt');
        front.append(el('span',(index.cards[id].topic||'Unsorted').replace(/_/g,' '),'dk-topic'),
          prompt,el('span',status,'dk-status'),el('span','Preview →','dk-open'));
        list.append(front);
        return prompt;
      });
      shown+=batch.length;
      more.hidden=shown===filtered.length;
      if (focus) rows[0].parentNode.focus();
      try {
        const prompts=await api.fronts(stamp,batch);
        rows.forEach((row,i)=>{row.textContent=prompts[i];});
      } catch {
        if (rows[0].isConnected) error('Card text unavailable. Reopen the library to refresh the pack.');
      }
    }
    query.oninput=render;
    section.append(row(heading,query),list,more);
    render();
    return section;
  }
  function detail(id) {
    const item=definitions().find(x=>x.id===id);
    if(!item) return library('This deck is no longer in the library.');
    selected=id;
    editing=dirty=false;
    const {deck:d,version}=item;
    const mismatch=different(d,pack.stamp);
    const {ids,planData:p}=calculate(d);
    const back=button('← Library',()=>library('',id),'dk-link');
    const manage=button('Manage deck',()=>{
      actions.hidden=!actions.hidden;
      manage.setAttribute('aria-expanded',String(!actions.hidden));
      if (actions.hidden) confirm.hidden=true;
    },'dk-link');
    manage.setAttribute('aria-expanded','false');
    const nav=row(back,manage);
    nav.classList.add('dk-nav');
    const actions=row(button('Edit',()=>edit(item)),button('Duplicate',()=>edit(null,{...d,name:(d.name+' copy').slice(0,100)})),
      button('Export',()=>download(d)),button('Delete',()=>{
        confirm.hidden=false;confirm.querySelector('button').focus();
      }));
    const confirm=row(help('Delete this deck? Cards and review history stay in your pack.'),
      button('Keep deck',()=>{confirm.hidden=true;actions.lastChild.focus();}),
      button('Delete deck',()=>{save('d/'+id,null,version);library('Deck deleted.');},'solid'));
    actions.hidden=confirm.hidden=true;
    show(d.name,nav,actions,confirm,help(description(d)));
    back.focus({preventScroll:true});
    if (mismatch) {
      actions.children[0].disabled=actions.children[1].disabled=true;
      body.append(help('This selection uses a different pack. Load the original to study or edit these cards.'),button('Manage pack',api.settings));
      return;
    }
    const run=button(p.ids.length?'Study '+count(p.ids.length):'No cards due',async()=>{
      run.disabled=true;
      try {
        if (!await refresh()) return;
        if (read()['d/'+id]?.[0]!==version || !pack || different(d,pack.stamp)) return library('Deck or pack changed. Reopen the deck.');
        const latest=calculate(d).planData;
        if (!latest.ids.length) return detail(id);
        save('u/'+id);
        api.studyDeck(pack.stamp,latest.ids,{...latest,id,name:d.name,date:d.date});
      } finally {run.disabled=false;}
    },'solid');
    const preview=button('Preview all',()=>previewCards(ids));
    run.disabled=!p.ids.length;
    preview.disabled=!ids.length;
    const start=row(run,preview,label(estimate(p.ids.length)));
    start.classList.add('dk-start');
    body.append(el('h3',count(ids.length)+' · '+p.due+' due · '+p.fresh+' new'),start);
    if (!ids.length) body.append(row(help('No matching cards.'),button('Edit deck',()=>edit(item))));
    else if (!p.available) body.append(help('No cards ready. Preview cards without changing their schedules.'));
    if(p.reserved) body.append(help(count(p.reserved)+' reserved for your paused Daily review. Resume or end it there to release those cards.'));
    if(Number.isFinite(p.nextAt)) {
      body.append(help('Next learning step at '+new Date(p.nextAt).toLocaleTimeString()+'.'));
      timer=setTimeout(changed,Math.min(2147483647,Math.max(100,p.nextAt-Date.now()+100)));
    }
    if(d.date>=api.today()) {
      const days=d.date-api.today();
      body.append(help(days?days+' days until the exam. '+Math.ceil(p.fresh/days)+' new cards a day to cover the unseen material.':'Exam day. Review your due cards first.'));
    }
    const stats=el('div',null,'dk-list');
    let attempts=0,hits=0,ratings=0;
    for (const [k,r] of Object.entries(state)) if (k.startsWith('deckstats/'+id+'/')) {
      ratings+=r[1];attempts+=r[2];hits+=r[3];
    }
    for (const [name,v] of [['Studied at least once',p.seen+' / '+ids.length+' · '+pct(ids.length?p.seen/ids.length:null)],
      ['Remaining unseen',String(ids.length-p.seen)],['Available workload',estimate(p.available)],
      ['Recall in this deck',attempts?pct(hits/attempts)+' · '+hits+'/'+attempts:'No repeat attempts'],
      ['Total ratings here',ratings],['Estimated recall now',pct(p.recall)],
      ['Mean difficulty',p.rated?p.difficulty.toFixed(1)+' / 10':'—']]) {
      stats.append(row(el('span',name),label(String(v))));
    }
    const report=el('details',null,'dk-report');
    report.append(el('summary','Progress & schedule'),stats,
      help('Due cards come first. '+p.available+' available after sibling burying. The session limit is '+d.limit+'.'),
      help('Recall counts first attempts on previously studied cards in this deck. Estimates use '+count(p.rated)+' with FSRS history. Custom sessions have their own limit and count toward daily activity.'));
    body.append(report);
    if (ids.length) body.append(cardList(ids));
  }
  const fields=Object.entries({topic:'Topic or text',subject:'Subject',chapter:'Chapter',module:'Module',tag:'AnKing tag',
    status:'Progress or weakness',question:'Missed question',block:'Mistake block'});
  function tagPicker(value,change) {
    const box=el('div',null,'dk-tags');
    let branch=value.split('::').slice(0,-1).join('::');
    const query=input('Search tags','','search');
    query.placeholder='Find a tag';
    const tree=el('div',null,'dk-tree');
    const current=help(value||'Choose a tag to include its descendants.');
    function render() {
      tree.replaceChildren();
      const term=normalize(query.value);
      if (branch && !term) tree.append(button('↑ '+branch,()=>{
        branch=branch.split('::').slice(0,-1).join('::');render();
      },'dk-link'));
      const tags=term?[...index.options.tag.keys()].filter(s=>normalize(s).includes(term)):[...(index.tags.get(branch)||[])].sort();
      if (!tags.length) {
        tree.append(help('No matching tags.'));
        if (branch || term) tree.append(button('Reset',()=>{branch=query.value='';render();}));
      }
      let shown=0;
      const more=button('Show more',append);
      function append() {
        more.remove();
        for (const tag of tags.slice(shown,shown+30)) {
          const use=button(term?tag:tag.split('::').at(-1),()=>{
            value=tag; current.textContent=tag; change(tag);render();
          },'dk-link');
          use.setAttribute('aria-pressed',String(value===tag));
          const line=row(use);
          if (index.tags.has(tag)) line.append(button('Browse →',()=>{branch=tag;query.value='';render();}));
          tree.append(line);
        }
        shown+=30;
        if(shown<tags.length) tree.append(more);
      }
      append();
    }
    query.oninput=render;
    render();
    box.append(current,query,tree);
    return box;
  }

  function edit(item,copy) {
    editing=true;dirty=!!copy;
    const d=structuredClone(item?.deck || copy || {name:'',folder:'',smart:true,star:false,limit:25,
      exam:'',date:0,rules:[],add:[],remove:[],pack:pack.stamp});
    const initial=JSON.stringify(d);
    const pins=new Set(d.add),hidden=new Set(d.remove);
    const form=el('form',null,'dk-form'),left=el('div'),right=el('div',null,'dk-preview');
    const name=input('Deck name',d.name),folderField=input('Folder path',d.folder);
    name.placeholder='e.g. Cardiovascular review';name.maxLength=100;name.required=true;
    folderField.placeholder='Prof / First term';folderField.maxLength=180;
    const existing=el('datalist');existing.id='dk-folders';
    for(const f of new Set(definitions().map(i=>i.deck.folder).filter(Boolean))) existing.append(new Option(f,f));
    folderField.setAttribute('list',existing.id);
    const exam=select('Exam',[['','General study'],...['Prof','Item','Card','Term','USMLE'].map(x=>[x,x])],d.exam);
    const date=input('Exam date',d.date?iso(d.date):'','date');
    const limit=input('Cards per session',d.limit,'number');
    limit.min=1;limit.max=1000;limit.required=true;
    const kind=select('Membership',[['smart','Smart · update matches'],['fixed','Fixed · save current cards']],d.smart?'smart':'fixed');
    const star=input('Favourite','','checkbox');
    star.checked=d.star;
    const pair=(...items)=>{const grid=el('div',null,'dk-pair');grid.append(...items);return grid;};
    const fav=field('Favourite on homepage',star);fav.className='dk-check';
    const rules=el('div',null,'dk-rules');
    const summary=el('p',null,'dk-total');
    summary.setAttribute('aria-live','polite');
    const details=help('');
    const mode=select('Card list',[['matches','Matches'],['all','All cards'],['changed','Manual choices']],'matches');
    const query=input('Search cards','','search');
    query.placeholder='Find cards to add or exclude';
    const list=el('div',null,'dk-cards');
    let ids=[],timer,shownLimit=12;
    function readForm() {
      Object.assign(d,{name:name.value.trim(),folder:path(folderField.value),smart:kind.value==='smart',star:star.checked,
        exam:exam.value,date:date.valueAsNumber/86400000||0,limit:+limit.value,add:[...pins],remove:[...hidden]});
    }
    function renderList() {
      const term=normalize(query.value), matched=new Set(ids);
      const visible=(mode.value==='matches'?ids:index.cards.map(c=>c.id)).filter(i=>
        (mode.value!=='changed'||pins.has(i)||hidden.has(i)) && (!term||index.cards[i].search.includes(term)));
      list.replaceChildren();
      if (!visible.length) {
        list.append(help('No cards in this view.'),button('Show all cards',()=>{mode.value='all';query.value='';renderList();}));
        return;
      }
      let shown=0;
      const more=button('Show more cards',append);
      function append() {
        more.remove();
        const stop=shown ? shown+12 : shownLimit;
        for(const id of visible.slice(shown,stop)) {
          const c=index.cards[id], card=el('div',null,'dk-card');
          card.append(label('#'+id+' · '+(c.topic||'Unsorted')+(pins.has(id)?' · Included':hidden.has(id)?' · Excluded':'')),
            el('p',c.text.slice(0,175)+(c.text.length>175?'…':'')));
          const actions=row(button('Preview',()=>api.previewDeck([id])));
          const included=matched.has(id);
          actions.append(button(included?'Exclude':'Include',()=>{
            if (included) {pins.delete(id);hidden.add(id);}
            else {pins.add(id);hidden.delete(id);}
            update();
          }));
          if(pins.has(id)||hidden.has(id)) actions.append(button('Clear choice',()=>{pins.delete(id);hidden.delete(id);update();}));
          card.append(actions);
          list.append(card);
        }
        shown=shownLimit=stop;
        if(shown<visible.length) list.append(more);
      }
      append();
    }
    function update() {
      clearTimeout(timer);
      if (!form.isConnected) return;
      readForm();
      dirty=!!copy || JSON.stringify(d)!==initial;
      const result=calculate(d), p=result.planData;
      ids=result.ids;
      summary.textContent=count(ids.length)+' · '+estimate(p.ids.length);
      details.textContent=p.due+' due · '+p.fresh+' new · '+p.ids.length+' in the next session. '+pins.size+' included, '+hidden.size+' excluded.';
      renderList();
    }
    function schedule() {dirty=true;clearTimeout(timer);timer=setTimeout(update,140);}
    function conditions() {
      rules.replaceChildren();
      d.rules.forEach((rule,i)=>{
        const box=el('div',null,'dk-rule');
        const op=select('Join condition',[['AND','AND'],['OR','OR']],rule[0]);
        op.onchange=()=>{rule[0]=op.value;update();};
        const negate=select('Match condition',[['yes','Is'],['no','Is not']],rule[1]?'no':'yes');
        negate.onchange=()=>{rule[1]=negate.value==='no';update();};
        const type=select('Filter type',fields,rule[2]);
        type.onchange=()=>{rule[2]=type.value;rule[3]='';conditions();update();};
        const remove=button('Remove',()=>{d.rules.splice(i,1);conditions();update();},'dk-link');
        const controls=row(...(i?[op]:[]),negate,type,remove);
        box.append(controls);
        const change=value=>{rule[3]=value;update();};
        if (rule[2]==='topic') {
          const value=input('Topic or text',rule[3]);
          value.maxLength=2048;
          value.placeholder='Drug, disease or concept';
          value.oninput=()=>{rule[3]=value.value;schedule();};
          box.append(value);
        } else if (rule[2]==='tag') box.append(tagPicker(rule[3],change));
        else {
          const opts=index.options[rule[2]];
          const choose=select('Filter value',[['','Choose…'],...opts],rule[3]);
          if (rule[3] && !opts.has(rule[3])) {
            choose.add(new Option('Unavailable · '+rule[3],rule[3]));choose.value=rule[3];
          }
          choose.onchange=()=>change(choose.value);
          box.append(choose);
          if (!opts.size) box.append(help('No matching records in this pack. Choose a different filter or remove this condition.'));
        }
        rules.append(box);
      });
    }
    const addRule=button('Add condition',()=>{
      d.rules.push(['AND',false,'topic','']);conditions();update();
      rules.lastChild.querySelector('input').focus();
    });
    const reset=button('Clear filters',()=>{d.rules=[];conditions();update();});
    const saveButton=el('button','Save deck','ctl solid');saveButton.type='submit';
    const cancel=button('Cancel',()=>leave(()=>item?detail(item.id):library()));
    const undo=button('Clear choices',()=>{pins.clear();hidden.clear();update();});
    left.append(field('Deck name',name),field('Folder / subfolder',folderField),existing,
      pair(field('Exam',exam),field('Exam date',date)),help('Choose the material below. The date sets the FSRS exam deadline for this deck.'),
      field('Membership',kind),field('Cards per session',limit),fav,
      el('h3','Conditions'),help('Use AND within a group. OR starts another group. “Is not” excludes matches in that group. Without conditions, only manually included cards are saved.'),
      rules,row(addRule,reset),help('Weak cards include failed recall, difficulty of 7 or higher, below-target recall and open mistakes. Bookmarks sync with Google Drive.'));
    right.append(label('Live preview'),summary,details,row(saveButton,cancel),mode,query,undo,list);
    form.append(left,right);
    for (const n of [name,folderField,exam,date,kind,limit,star]) n.oninput=schedule;
    mode.onchange=query.oninput=()=>{shownLimit=12;renderList();};
    form.onsubmit=e=>{
      e.preventDefault();
      safe(()=>{
        update();
        if (d.rules.some(r=>!r[3].trim())) throw Error('Fill in or remove each empty condition.');
        if (!ids.length && (!d.smart || !d.rules.length)) throw Error('Choose a condition or include at least one card.');
        if (!api.samePack(pack.stamp)) throw Error('Pack changed. Reopen the library to work with the current cards.');
        const def={...d,pack:pack.stamp};
        if (!d.smart) Object.assign(def,{add:ids,remove:[],rules:[]});
        const id=item?.id || uid();
        save('d/'+id,def,item?.version);
        detail(id);
      })();
    };
    show(item?'Edit deck':'New deck',form);
    conditions();update();name.focus({preventScroll:true});
  }
  let discardBox;
  function leave(next) {
    if (!dirty) { next(); return; }
    if (!discardBox) {
      discardBox=el('dialog',null,'dk dk-confirm');
      discardBox.setAttribute('aria-labelledby','dk-discard-title');
      const heading=el('h2','Discard unsaved changes?');
      heading.id='dk-discard-title';
      const note=help('Your edits to this deck have not been saved yet.');
      const keep=el('button','Keep editing','ctl br');
      keep.type='button';
      keep.autofocus=true;
      const drop=el('button','Discard changes','ctl solid');
      drop.type='button';
      keep.onclick=()=>discardBox.close();
      discardBox.append(heading,note,row(keep,drop));
      discardBox.addEventListener('click',e=>{
        if (e.target!==discardBox) return;
        const r=discardBox.getBoundingClientRect();
        if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) discardBox.close();
      });
      document.body.append(discardBox);
    }
    const drop=discardBox.querySelector('.solid');
    drop.onclick=()=>{discardBox.close();dirty=false;next();};
    if (!discardBox.open) discardBox.showModal();
  }
  async function refresh() {
    const turn=++token;
    const current=await api.library();
    if (turn!==token || !dialog.open) return false;
    pack=current;
    if (!current) {
      show('Deck library',empty('Load your AnKing pack on this device to build or study decks. Removing a pack keeps your saved decks.',button('Load AnKing pack',api.settings,'solid')));
      return false;
    }
    const fs=api.scheduler(),values=api.read(),engine=await fs.scheduler(values);
    if (turn!==token || !dialog.open) return false;
    state=values;
    if (cachedCards!==pack.catalog) {
      cached=localIndex(pack,window.BRAIN);
      cachedCards=pack.catalog;
    }
    index=catalog(pack,window.BRAIN,pack.errors,cached);
    metrics=states(pack,api.schedule(),state,fs,engine,api.today(),Date.now());
    seconds=api.seconds();
    return true;
  }
  async function open(id) {
    if (!dialog.open) {libraryTop=0;dialog.showModal();}
    selected=id||'';
    show('Deck library',help('Reading your local pack…'));
    if (await refresh()) id?detail(id):library();
  }
  function changed() {
    previewing=false;
    try { shortcuts(); } catch { /* Opening the library reports unavailable storage. */ }
    if (dialog.open && !editing && !document.querySelector('dialog.ak[open]')) safe(()=>open(selected))();
  }
  api.openDecks=safe(()=>open());
  for (const opener of document.querySelectorAll('[data-deck-open]')) {
    opener.hidden=false;
    opener.onclick=api.openDecks;
  }
  window.ankingDeckModel={catalog,matches,states,plan,different,definitions};
  const shelf=$('deck-shelf');
  if (shelf) shelf.hidden=false;
  $('dk-close').onclick=()=>leave(()=>dialog.close());
  dialog.oncancel=e=>{e.preventDefault();leave(()=>dialog.close());};
  dialog.onclose=()=>{
    token++;
    clearTimeout(timer);
    observer?.disconnect();
    observer=null;
    editing=dirty=previewing=false;
    pack=index=metrics=state=cached=cachedCards=null;
    body.replaceChildren();
  };
  addEventListener('anking:pause',()=>{
    // A read-only preview leaves the list, search and keyboard focus in place.
    // A rating, a timed step or changes from another tab still need a refresh.
    if (previewing && api.samePack(pack.stamp)) {previewing=false;return;}
    if (dialog.open) changed();
  });
  addEventListener('anking:ready',()=>{if(dialog.open && !pack) changed();});
  addEventListener('decks:changed',changed);
  addEventListener('hubsync:changed',changed);
  addEventListener('storage',e=>{if(!e.key || e.key.startsWith('mbbs_anking_')) changed();});
  changed();
})();
