(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const api=window.qbMapModel, exams=window.mbbsExams;
  const params=new URLSearchParams(location.search);
  const embedded=document.documentElement.dataset.atlas==='embedded';
  if(!embedded)$('conceptLink').href='./brain/index.html'+location.search+'#map';
  const pct=n=>n==null?'—':n>0&&n<.01?'<1%':n>.99&&n<1?'>99%':Math.round(n*100)+'%';
  const num=n=>n.toLocaleString('en');
  const date=ms=>new Date(ms).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  const read=k=>{try{return localStorage.getItem(k);}catch{return null;}};
  const json=k=>{try{return JSON.parse(read(k))||{};}catch{return {};}};
  const states={lead:'Weak spot',fog:'Untested',gap:'Illusion gap',learning:'Learning',cleared:'Cleared'};
  const types={mechanism:'Shared mechanism',pharma_patho:'Pharma ↔ Pathology',toxicity:'Toxicity / interaction'};
  const controls=['fog','gaps','clinical','shared','confusion','density'];
  const narrow=matchMedia('(max-width:940px)');
  let track=api?.readFilter?.(params.get('track')) || 'all', focus=params.get('focus'), lens='atlas';
  let data, clinical, chart, model, chapter, shared, bridges, pairs, suggestions, registry;
  let blocks=[], history=[], extra, reviews, generation=0, current=null, first=true, view='', returnTo;
  let visible, recallPos=-1, indexGroup='all', query='', indexLimit=60, replayTimer;
  const settings=()=>Object.fromEntries(controls.map(id=>[id,id==='density'?$(id).value:$(id).checked]));
  function warn(message){
    $('notice').hidden=!message;
    $('notice').textContent=message;
    if(message){
      const retry=document.createElement('button');
      retry.textContent='Reload';retry.onclick=()=>location.reload();$('notice').append(retry);
    }
  }
  if(!api?.readFilter||!exams||!window.qbCardBrowser||!window.qbCanvas||!window.BRAIN||!window.BRAIN_BRIDGES||!window.MBBS_QBANK||!window.MBBS_PRACTICE) {
    $('track').disabled=true;
    $('coverage').textContent='Map unavailable';
    warn('Reconnect to load the question bank and clinical bridges.');return;
  }
  const items=MBBS_QBANK.items.concat(MBBS_PRACTICE.prof);
  data=api.catalogue(items,BRAIN);
  clinical=api.clinicalIndex(data,BRAIN_BRIDGES,window.BRAIN_HOME);
  // The embedded atlas and its two tabs share the phone's Back stack.
  // A local file may have an opaque origin and needs its own frame history.
  let owner=window;
  if(embedded){
    try{if(parent.location.origin===location.origin)owner=parent;}catch{}
  }
  const navigation=window.mbbsObjectHistory('mbbsProgressMap',{
    owner,active:()=>owner===window||owner.location.hash==='#qbank',
    same:(a,b)=>a.id===b.id&&a.term===b.term,
    restore:restoreProgress,dismiss:dismissTools
  });
  chart=window.qbCanvas($('plot'),item=>inspect(item),()=>browse(),navigation);
  const browser=window.qbCardBrowser({esc,num,panel,details:$('details'),model:()=>model,current:()=>current});
  const rated=new Set();
  let deferred=false,dueTimer;
  function schedules(){
    clearTimeout(dueTimer);
    const snap=window.ankingMap?.snapshot(items);
    if(!snap?.pack)return null;
    const index=api.reviewIndex(snap,ankingMatcher.plain);
    const tomorrow=new Date();tomorrow.setHours(24,0,0,0);
    let next=tomorrow.getTime();
    for(const c of index.all)if(c.at>Date.now())next=Math.min(next,c.at);
    dueTimer=setTimeout(refresh,Math.max(200,next-Date.now()+100));
    return index;
  }
  async function refresh(){
    if(document.querySelector('dialog.ak[open]')){deferred=true;return;}
    deferred=false;
    const id=++generation;
    const known=new Set();
    const saved=await exams.list(known).catch(()=>null);
    if(generation!==id)return;
    if(document.querySelector('dialog.ak[open]')){deferred=true;return;}
    let index;
    try{index=schedules();}catch(error){console.warn('AnKing schedule unavailable',error);}
    const run=model&&!model.live ? history[model.end-1]?.block.run || 'start' : null;
    blocks=saved||[];
    reviews=index;
    extra=saved&&window.mbbsMistakes?api.extraMistakes(data,known,json(mbbsMistakes.key),mbbsMistakes.edition):new Map();
    warn(saved?'':'Exam history is unavailable. Practice still works but scores may be incomplete.');
    rebuild(first?params.get('replay'):run);
    if(first){
      first=false;
      if(navigation.current)restoreProgress(navigation.current);
      else if(params.has('replay')){
        if(model.end && history[model.end-1].block.run===params.get('replay'))replay();
        else warn('This block has no saved answers matching the current bank and exam filter.');
      }else if(params.get('item')&&registry.has(params.get('item')))inspect(registry.get(params.get('item')));
      else if(params.has('peer')) {
        const edge=shared.find(e=>[e.a,e.b].includes(focus)&&[e.a,e.b].includes(params.get('peer')));
        if(edge)inspect(edge,params.get('term'));
      }else if(params.has('focus'))inspect(chapter);
    }
  }
  function rebuild(run){
    if(!exams)return;
    history=api.timeline(data,track,blocks,exams);
    const pos=run==='start'?0:history.findIndex(b=>b.block.run===run)+1;
    const end=run==='start'?0:pos||history.length;
    $('time').max=history.length;
    $('focus').replaceChildren();
    const previous=model,oldLinks=bridges;
    snapshot(end,true);
    let feedback='';
    if(rated.size&&previous?.deck&&model.deck?.stamp===previous.deck.stamp){
      const revealed=[...model.modules.values()].filter(m=>m.stats.reveal&&!previous.modules.get(m.id)?.stats.reveal).length;
      const stronger=bridges.filter((e,i)=>e.ends.some((end,j)=>end.signal>oldLinks[i].ends[j].signal)).length;
      feedback=rated.size+' card'+(rated.size===1?'':'s')+' rated'+
        (revealed?' · '+revealed+' module'+(revealed===1?'':'s')+' revealed':'')+
        (stronger?' · '+stronger+' clinical link'+(stronger===1?'':'s')+' strengthened':'');
    }
    rated.clear();
    if(!$('drawer').hidden){
      if(view==='index')indexResults();
      else if(view==='replay'&&end)replay();
      else if(view==='recall')recall(recallPos,false);
      else if(view==='cards'&&model.live){
        if(current){
          const term=current.choice?.name;
          current=registry.get(current.id);
          const choice=current?.choices?.find(c=>c.name===term);
          if(choice)current=api.sharedChoice(model,current,choice);
        }
        browser.render(feedback);
      }
      else if(current&&registry.has(current.id))inspect(registry.get(current.id),current.choice?.name,false);
      else close();
      if(feedback&&view==='inspect'){
        const note=document.createElement('p');
        note.textContent=feedback;note.className='good';note.setAttribute('role','status');
        $('details').prepend(note);
      }
    }
  }
  function at(end,past=false){
    const places=window.hubSync?.mergePlaces?.(read('mbbs_reading_places_v1'));
    return api.progress(data,track,blocks,exams,read,{history,end,extra,reviews,past,places});
  }
  function snapshot(end,init=false){
    model=at(end);
    const all=[...model.chapters.values()];
    if(!all.length){warn('No questions match this exam filter.');return;}
    bridges=api.clinicalLinks(model,clinical);
    pairs=api.confusions(model);
    shared=api.sharedLinks(model);
    suggestions=api.moves(model,bridges);
    registry=new Map([...all,...model.modules.values(),...bridges,...pairs,...shared].map(x=>[x.id,x]));
    if(init){
      for(const subject of new Set(all.map(c=>c.subject))){
        const group=document.createElement('optgroup');group.label=subject;
        for(const c of all.filter(c=>c.subject===subject))group.append(new Option(c.short,c.id));
        $('focus').append(group);
      }
    }
    const s=api.summary([...model.byId.values()]);
    $('content').hidden=false;
    $('coverage').textContent='QBank · '+num(s.answered)+' / '+num(s.total)+' tested · '+(s.answered?pct(s.right/s.answered)+' accuracy':all.length+' chapters');
    const cards=model.deck?.all, due=cards?.filter(c=>c.isDue).length;
    const state=window.ankingMap?.status();
    $('cardCoverage').textContent=!model.live ? 'Replay · QBank answers only'
      : cards ? 'AnKing · '+num(cards.filter(c=>c.reviewed).length)+' / '+num(cards.length)+' reviewed · '+num(due)+' due'
      : !state || state.error ? 'AnKing unavailable' : state.ready ? 'AnKing · Load your pack to see card progress' : 'Checking AnKing…';
    $('ankiBtn').disabled=!model.live;
    $('ankiBtn').textContent=cards?'AnKing cards':'AnKing';
    $('cardLegend').hidden=!model.deck;
    $('track').value=track;
    $('bankLink').href='./qbank.html?track='+track;
    $('time').value=end;
    $('time').disabled=!history.length;
    $('prev').disabled=$('replay').disabled=!end;
    $('next').disabled=$('live').disabled=model.live;
    $('date').textContent=model.live?'Live map':end?date(history[end-1].block.completed):'Before practice';
    $('step').textContent=history.length?'Block '+end+' / '+history.length:'Submit a block to replay';
    $('time').setAttribute('aria-valuetext',$('date').textContent+' · '+$('step').textContent);
    for(const option of $('filter').options)option.disabled=!model.live&&['ready','shaky'].includes(option.value);
    if($('filter').selectedOptions[0]?.disabled)$('filter').value='all';
    setFocus(model.chapters.has(focus)?focus:suggestions[0]?.m.parent||all[0].id);
    draw(init);
  }
  function setFocus(id){
    if(!model.chapters.has(id))return;
    if(focus!==id)resetFilters();
    chapter=model.chapters.get(id);focus=id;
    $('focus').value=id;
    $('subject').textContent=chapter.subject+' · '+chapter.code;
    $('chapter').textContent=chapter.title;
    modules();
  }
  function draw(fit=false){
    const cfg=settings(), leads=lens==='leads';
    const explored=[...model.modules.values()].filter(m=>m.stats.reveal>0).length;
    $('discovery').textContent=(cfg.fog?'Fog on':'Fog off')+' · '+explored+'/'+model.modules.size+' modules explored';
    const ids=new Set(),leadModules=new Set(),edges=[],offsets=new Map(),bundles=new Map();
    const add=e=>{
      const key=[e.a,e.b].sort().join('/');
      if(!bundles.has(key))bundles.set(key,[]);
      bundles.get(key).push(e);edges.push(e);
      ids.add(e.a);ids.add(e.b);
      for(const r of e.rows)leadModules.add(r.q.chapter.id+'#m'+r.q.m);
    };
    const picks=new Set(suggestions.map(s=>s.m.parent));
    const moves=lens==='moves'&&picks.size;
    const shown=c=>moves?picks.has(c.id):!leads || c.stats.open || c.stats.due;
    const related=e=>!moves||picks.has(e.a)||picks.has(e.b);
    for(const c of model.chapters.values())if(shown(c))ids.add(c.id);
    for(const m of model.modules.values())if(m.stats.open||m.stats.due)leadModules.add(m.id);
    if(cfg.clinical)for(const e of bridges)if(e.a&&e.b&&(!leads||e.broken)&&related(e)&&
      (!moves||e.rows.some(r=>suggestions.some(x=>x.m.rows.includes(r)))))add(e);
    if(cfg.confusion)for(const e of pairs)if(e.count>=2 && e.open && related(e))add(e);
    // One faint representative per chapter. The index keeps all alternatives.
    if(cfg.shared&&!leads){
      const covered=new Set();
      for(const e of shared){
        if(!related(e)||covered.has(e.a)&&covered.has(e.b))continue;
        if(moves&&covered.has(picks.has(e.a)?e.a:e.b))continue;
        if(bundles.has([e.a,e.b].sort().join('/')))continue;
        covered.add(e.a);covered.add(e.b);add(e);
      }
    }
    for(const group of bundles.values())group.forEach((e,i)=>offsets.set(e.id,e.a===e.b?i:i-(group.length-1)/2));
    const chapters=[...model.chapters.values()].filter(c=>ids.has(c.id));
    visible={...cfg,chapters,edges,offsets,lens,leadModules,moves:suggestions,volumes:BRAIN.volumes};
    $('empty').hidden=!!chapters.length;
    if(!chapters.length)$('empty').innerHTML='<h3>No weak spots</h3><p>There are no open misses, shaky questions or weak bridges in this view.</p><button class="pill" data-action="atlas">Show mastery atlas</button>';
    $('moves').hidden=lens!=='moves';
    $('moves').innerHTML=suggestions.map(({m,why},i)=>'<button data-id="'+esc(m.id)+'"><span class="tag accent">0'+(i+1)+'</span><span>'+esc(m.short)+'<small>'+esc(why)+'</small></span></button>').join('')||'<p>No outstanding reviews.</p><button data-action="atlas">Back to atlas</button>';
    chart.set(visible,fit);
  }
  function url(groups,item=null){
    const rows=groups.flat();
    const p=new URLSearchParams({track,focus:item?.a||rows[0]?.q.chapter.id||focus});
    if(item && item.kind!=='confusion')p.set('item',item.id);
    if(item?.b && item.b!==item.a){
      p.set('peer',item.b);
      if(item.kind==='shared')p.set('term',item.name);
    }
    api.drill(groups).forEach(id=>p.append('drill',id));
    return './qbank.html?'+p;
  }
  function launch(groups,item,label='Launch targeted block'){
    const n=api.drill(groups).length;
    if(!n)return '';
    return '<a id="drill" class="pill primary" href="'+esc(url(groups,item))+'">'+label+' →</a>'+
      '<div class="mono">Learn · '+n+' question'+(n===1?'':'s')+(groups.length>1?' · Alternating sides':'')+'</div>';
  }
  function entry(item,title,subtitle){
    return '<button class="entry" data-id="'+esc(item.id)+'"><span>'+esc(title)+'<small>'+esc(subtitle)+'</small></span></button>';
  }
  const name=item=>item.kind==='chapter'?item.short:item.kind==='module'?item.short+' · '+item.title:item.name;
  function note(item){
    if(item.kind==='confusion')return model.chapters.get(item.a).short+' · '+item.count+(item.count===1?' error':' errors')+' · '+(item.open?'Open':'Resolved');
    if(item.sides)return item.sides.map(side=>model.chapters.get(side.id)?.short).join(' ↔ ')+
      (item.kind==='shared'?' · Shared term':item.card.std?'Standard teaching':' · Clinical bridge')+
      (item.paired?' · '+pct(item.strength):' · Reading only');
    return states[item.stats.state]+' · '+item.stats.answered+'/'+item.stats.total+' tested';
  }
  function leaveReplay(){
    clearTimeout(replayTimer);
    if(view==='replay')chart.set(visible,true);
  }
  function panel(mode,html){
    if(mode!=='replay')leaveReplay();
    if($('drawer').hidden)returnTo=document.activeElement;
    view=mode;
    $('display').hidden=true;$('displayBtn').setAttribute('aria-expanded','false');
    $('drawer').hidden=false;$('stage').classList.add('open');
    $('back').hidden=mode==='index';
    $('details').innerHTML=html;
    $('details').scrollTop=0;
    $('details').focus({preventScroll:true});
    const rect=$('stage').getBoundingClientRect();
    if(rect.top<-20||rect.top>innerHeight*.4)$('stage').scrollIntoView({block:'start'});
    $('stage').querySelector('.viewport').inert=narrow.matches;
  }
  function close(){
    leaveReplay();
    const open=!$('drawer').hidden;
    $('drawer').hidden=true;$('stage').classList.remove('open');
    $('stage').querySelector('.viewport').inert=false;
    chart.highlight(null);current=null;view='';
    if(open&&returnTo?.isConnected)returnTo.focus({preventScroll:true});
  }
  const path=(c,m)=>'./'+c.path+'#m'+m;
  function resetFilters(){$('search').value='';$('filter').value='all';}
  function modules(){
    const match={all:()=>true,missed:r=>r.issue,ready:r=>r.read && r.correct==null,
      shaky:r=>r.shaky,unseen:r=>r.correct==null}[$('filter').value];
    const text=$('search').value.trim().toLowerCase();
    const selected=[];
    let html='';
    for(const m of chapter.modules.values()){
      if(!('m'+m.m+' '+m.title).toLowerCase().includes(text))continue;
      const rows=m.rows.filter(match);
      if(!rows.length&&($('filter').value!=='all'||!m.cards.length))continue;
      selected.push(...rows);
      const s=api.summary(rows);
      html+='<div class="module"><span class="tag">M'+m.m+(chapter.done.has(m.m)?' · Read':'')+'</span>'+
        '<button data-id="'+esc(m.id)+'">'+esc(m.title)+' ↗</button><span>'+s.answered+'/'+s.total+' tested · '+rows.filter(r=>r.issue).length+' missed'+
        (m.cards.length?'<br>'+m.stats.scheduled+'/'+m.cards.length+' AnKing · '+m.stats.due+' due':'')+'</span>'+
        (rows.length?'<a class="pill" aria-label="Practise module '+m.m+'" href="'+esc(url([rows],m))+'">Practise '+Math.min(6,rows.length)+'</a>':
        '<a class="pill" href="'+esc(path(chapter,m.m))+'">Read ↗</a>')+'</div>';
    }
    $('chapterDrill').hidden=!selected.length;
    $('chapterDrill').href=selected.length?url([selected],chapter):$('bankLink').href;
    $('chapterDrill').textContent='Practise selection · '+Math.min(6,selected.length)+' →';
    $('list').innerHTML=html||'<p>No matching questions. <button class="pill" data-action="filters">Reset filters</button></p>';
  }
  function browse(group='all',text=''){
    current=null;chart.highlight(null);
    indexGroup=group;query=text;indexLimit=60;
    panel('index','<div class="tag">Map index</div><h2>Find a connection</h2>'+
      '<input type="search" id="query" placeholder="Chapter, term or module" aria-label="Search map">'+
      '<select id="kind" aria-label="Item type"><option value="all">All items</option><option value="chapter">Chapters</option>'+
      '<option value="module">Modules</option><option value="clinical">Clinical bridges</option>'+
      '<option value="shared">Shared terms</option><option value="confusion">Confused options</option><option value="leads">Weak spots</option></select>'+
      '<div id="matches"></div>');
    $('query').value=query;$('kind').value=indexGroup;
    $('query').oninput=$('kind').onchange=()=>{
      query=$('query').value;indexGroup=$('kind').value;indexLimit=60;indexResults();
    };
    indexResults();
    $('query').focus({preventScroll:true});
  }
  function indexResults(){
    const q=query.trim().toLowerCase();
    const all=[...model.chapters.values(),...bridges,...pairs,...model.modules.values(),...shared];
    let count=0,html='';
    for(const item of all){
      if(indexGroup==='leads'){
        if(item.kind==='clinical'?!item.broken:item.kind==='confusion'?!item.open:!item.stats?.open&&!item.stats?.due)continue;
      }else if(indexGroup!=='all'&&item.kind!==indexGroup)continue;
      const key=[name(item),item.title,item.subject,item.card?.q,...(item.sides||[]).map(s=>model.chapters.get(s.id)?.short)].join(' ').toLowerCase();
      let alt;
      if(!key.includes(q)){
        alt=item.choices?.find(t=>t.name.toLowerCase().includes(q));
        if(!alt)continue;
      }
      if(++count<=indexLimit)html+=alt?entry(item,alt.name,'Shared term · '+item.sides.map(s=>model.chapters.get(s.id).short).join(' ↔ '))
        .replace('data-id=', 'data-term="'+esc(alt.name)+'" data-id='):entry(item,name(item),note(item));
    }
    $('matches').innerHTML='<div role="status" class="mono">'+count+' results · all map views</div>'+
      (html||'<p>No items match. Try a chapter name or reset the search.</p><button class="pill" data-action="index">Reset search</button>')+
      (count>indexLimit?'<button data-action="more" class="link">Show more ↓</button>':'');
  }
  const line=(label,value)=>'<div class="line"><span>'+esc(label)+'</span><span class="mono">'+esc(value)+'</span></div>';
  function bar(s){
    if(!s.total)return '';
    return '<div class="bar"><i style="width:'+100*s.right/s.total+'%"></i><i style="width:'+100*s.missed/s.total+'%"></i></div>';
  }
  function age(s){
    return s.age==null?'Untested':s.age===0?'Today':s.age===1?'1 day ago':s.age+' days ago';
  }
  function breakdown(s,cards){
    return line('QBank accuracy',s.answered?pct(s.accuracy)+' · '+s.right+'/'+s.answered:'Untested')+bar(s)+
      line('QBank tested',s.answered+' / '+s.total+' · '+pct(s.coverage))+
      (model.deck?line('AnKing',num(s.scheduled)+' / '+num(cards.length)+' reviewed · '+num(s.due)+' due'):'')+
      line('Fog',s.reveal?'Explored':'Unexplored')+
      line('Marked read',s.read==null?'Unavailable':pct(s.read))+
      (s.started?'<p class="mono">Reading in progress · Saved position</p>':'')+
      line('Last test',age(s))+line('Later recall',s.retests?s.retained+' / '+s.retests:'No retests')+
      line('Correct on successive days',s.repeated+' questions')+
      (s.gap?'<p class="accent">Illusion gap · You’ve read at least half this material. '+(s.answered?'Accuracy is below 65%.':'Try your first test.')+'</p>':'')+
      (s.scheduled?'<p class="mono">'+s.fsrs+' on FSRS · '+(s.scheduled-s.fsrs)+' on classic review</p>':'')+
      (s.refresh?'<p class="accent">Due for refresh'+(s.due?' · Linked card schedule':' · Estimated from QBank activity')+'</p>':'');
  }
  function questions(rows,all=false){
    const leads=rows.filter(r=>all||r.issue||r.shaky);
    if(!leads.length)return '';
    let html='<h3>'+(all?'Matched questions':'Missed & shaky')+' · '+leads.length+'</h3>';
    for(const r of leads){
      const q=r.q, c=model.chapters.get(q.chapter.id);
      const flags=[r.issue?(r.pending?'Mistake deck':'Missed'):'',r.shaky?'Shaky':''].filter(Boolean);
      html+='<details><summary>'+esc(c.short+' · '+q.id+(flags.length?' · '+flags.join(' · '):''))+'</summary>'+
        '<p>'+esc(api.clean(q.q))+'</p><div class="actions"><a href="'+esc(url([[r]]))+'">Test this question →</a>'+
        '<a href="'+esc(q.chapter.href)+'">Read M'+q.m+' ↗</a>'+
        (model.deck?'<button data-cards="question" data-question="'+esc(r.id)+'">Related AnKing cards →</button>':'')+'</div></details>';
    }
    return html;
  }
  function errors(rows){
    const ids=new Set(rows.map(r=>r.id));
    const items=pairs.filter(p=>p.rows.some(r=>ids.has(r.id)));
    if(!items.length)return '';
    return '<details><summary>Confused options · '+items.length+'</summary>'+
      items.map(p=>entry(p,p.name,note(p))).join('')+'</details>';
  }
  function why(e){
    const b=e.card;
    return '<ol>'+b.chain.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>'+
      '<p class="accent">'+esc(b.pearl)+'</p>'+(b.std?'<div class="mono">Standard teaching</div>':'');
  }
  function recall(i,remember=true){
    recallPos=(i+bridges.length)%bridges.length;
    const item=bridges[recallPos];
    if(remember)navigation.visit({id:item.id,recall:true});
    current=item;chart.highlight(null);
    panel('recall','<span class="tag">Blind bridge recall · '+(recallPos+1)+' / '+bridges.length+'</span>'+
      '<h2>'+esc(item.card.q)+'</h2><p>Explain the chain aloud before revealing it.</p>'+
      '<button class="pill primary" data-action="reveal">Reveal explanation</button>'+
      '<div id="answer" hidden><h3>'+esc(item.name)+'</h3>'+why(item)+entry(item,'Inspect bridge',note(item))+'</div>'+
      '<div class="actions"><button data-action="skip">Next bridge →</button></div>');
  }
  function nodeDetails(item){
    const c=model.chapters.get(item.parent||item.id), module=item.kind==='module';
    const s=item.stats, action=suggestions.find(x=>x.m.id===item.id);
    const ids=new Set(item.rows.map(r=>r.id));
    const related=bridges.filter(e=>module?e.rows.some(r=>ids.has(r.id)):[e.a,e.b].includes(item.id));
    const terms=shared.filter(e=>[e.a,e.b].includes(c.id));
    return '<div class="tag">'+esc(states[s.state]+' · '+(module?item.short:c.subject))+'</div>'+
      '<h2>'+esc(item.title)+'</h2>'+
      (action?'<p>'+esc(action.why)+'</p>':'')+
      breakdown(s,item.cards)+browser.controls(item)+launch([action?.rows||item.rows],item)+
      '<div class="actions"><a href="'+esc(module?path(c,item.m):'./'+c.path)+'">Read '+(module?'module':'chapter')+' ↗</a>'+
      (module&&item.cards.length?'<button data-action="locate">Zoom to cards</button>':'')+
      '<button data-action="modules">Module list ↓</button></div>'+
      (s.open?'<a class="link" href="'+esc(url([item.rows.filter(r=>r.shaky||r.issue)],item))+'">Practise weak spots · '+Math.min(6,s.open)+' →</a>':'')+
      questions(item.rows)+errors(item.rows)+
      (related.length?'<h3>Clinical bridges</h3>'+related.map(e=>entry(e,e.name,note(e))).join(''):'')+
      (!module?'<details><summary>Shared terms · '+terms.length+' chapter pairs</summary>'+terms.map(e=>entry(e,e.name,note(e))).join('')+'</details>':'');
  }
  function edgeDetails(item){
    if(item.kind==='confusion'){
      return '<span class="tag">Confusion thread · '+(item.open?'Open':'Resolved')+'</span><h2>'+item.count+' wrong '+(item.count===1?'choice':'choices')+'</h2>'+
        '<div class="mono">Your choice</div><p class="bad">'+esc(item.chosen)+'</p><div class="mono">Correct option</div><p class="good">'+esc(item.correct)+'</p>'+
        line('Last error',date(item.time))+browser.controls(item)+launch(item.groups,item,'Retry confused questions')+questions(item.rows,true);
    }
    const clinical=item.kind==='clinical';
    let html='<div class="tag">'+(clinical?types[item.card.home?.type]||'Standard teaching':'Shared term')+'</div><h2>'+esc(item.name)+'</h2>';
    if(clinical){
      html+='<button class="link" data-action="recall">Try blind recall →</button>'+
        '<details><summary>Why are these connected?</summary>'+why(item)+'</details>';
    }else{
      html+='<select id="term" aria-label="Shared term">'+item.choices.map((t,i)=>'<option value="'+i+'" '+(t.name===item.name?'selected':'')+'>'+esc(t.name)+'</option>').join('')+
        '</select><p class="mono">Both question stems mention this term. The overlap alone makes no clinical claim.</p>';
    }
    html+=browser.controls(item);
    if(item.paired){
      html+=line(item.weak?'Weak link':item.broken?'One side untested':item.reinforced?'Reinforced':'QBank strength',pct(item.strength))+
        (item.cooled?'<p class="mono">Refresh suggested · Cards are due or a side was last tested 30 or more days ago.</p>':'');
    }
    item.sides.forEach((side,i)=>{
      const c=model.chapters.get(side.id),s=item.stats[i],rows=item.groups[i];
      const href=side.href||rows[0]?.q.chapter.href;
      html+='<div class="side"><h3>'+esc(c.short+(side.label?' · '+side.label:''))+'</h3>'+
        (s?line('Accuracy',s.answered?pct(s.accuracy)+' · '+s.right+'/'+s.answered:'Untested')+bar(s)+
          line('Tested',s.answered+' / '+s.total)+line('Last test',age(s)):'<p>No questions match this exam filter.</p>')+
        (item.ends[i].cards.length?line('Cloze targets recalled',num(item.ends[i].recalled)):'')+
        line('Chapter read',c.stats.read==null?'Unavailable':pct(c.stats.read))+
        '<div class="actions"><a href="'+esc(href)+'">Read section ↗</a><button data-id="'+esc(c.id)+'">Chapter →</button></div></div>';
    });
    if(item.paired)html+=launch(item.groups,item,'Practise both sides');
    else html+='<p>Reading bridge only. A paired block needs matching questions in both chapters.</p>';
    if(clinical&&item.rows.length){
      html+='<details><summary>Question matches · '+item.rows.length+'</summary><p class="mono">Mentions in the assigned chapter. A match tests one endpoint and may not test the entire explanation.</p>';
      item.sides.forEach((side,i)=>{
        for(const r of item.groups[i]){
          const where=side.questions.find(q=>q.id===r.id).where;
          html+=line(r.q.id,where);
        }
      });
      html+='</details>';
    }
    return html+questions(item.rows)+errors(item.rows);
  }
  function inspect(item,term,remember=true){
    if(!item)return;
    if(item.kind==='anki'){
      current=model.modules.get(item.scope);
      if(!current)return;
      setFocus(current.parent);chart.highlight(item.id);browser.open('scope',item.cardId);return;
    }
    if(item.kind==='shared'&&term){
      const choice=item.choices.find(c=>c.name===term);
      if(choice)item=api.sharedChoice(model,item,choice);
    }
    current=item;
    if(remember)navigation.visit({id:item.id,term:item.choice?.name});
    const node=['chapter','module'].includes(item.kind);
    const id=node?item.parent||item.id:item.a;
    if(id)setFocus(id);
    chart.highlight(item.id);
    panel('inspect',node?nodeDetails(item):edgeDetails(item));
    if($('term'))$('term').onchange=()=>{
      inspect(item,item.choices[$('term').selectedIndex].name);
      $('term').focus({preventScroll:true});
    };
  }
  // Rebuild both frames from the same ordered history. Never use today's
  // flags or card schedule to infer how a previous block changed a score.
  function replay(){
    if(!model.end)return;
    clearTimeout(replayTimer);
    const last=history[model.end-1],before=at(model.end-1,true);
    const after=model.live?at(model.end,true):model;
    const prev=new Map(api.clinicalLinks(before,clinical).map(e=>[e.id,e]));
    const touched=[...after.chapters.values()].filter(c=>c.rows.some(r=>r.last));
    const affected=api.clinicalLinks(after,clinical).filter(e=>e.paired&&e.touched);
    const oldTerms=new Map();
    const changed=[];
    for(const edge of shared){
      const matches=edge.choices.filter(t=>t.before!=null);
      if(matches.length)oldTerms.set(edge.id,matches);
    }
    for(const item of affected){
      const old=prev.get(item.id);
      const delta=item.strength-old.strength;
      changed.push({item,old:old.strength,delta,reinforced:item.reinforced&&!old.reinforced});
    }
    const links=changed.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
    const result=last.block;
    const recent=touched.flatMap(c=>c.rows.filter(r=>r.last));
    const wins=recent.filter(r=>r.correct&&r.before===false).length;
    const misses=recent.filter(r=>!r.correct).length;
    let html='<div class="tag">Block replay · '+date(result.completed)+'</div><h2>'+wins+' recovered · '+misses+' missed</h2>'+
      '<p class="mono">'+recent.length+' answers · '+esc($('track').selectedOptions[0].textContent)+' · Before → after</p>';
    const target=registry.get(result.mapItem)||(result.run===params.get('replay')&&registry.get(params.get('item')));
    if(target)html+='<button class="link" data-action="source">Return to '+esc(name(target))+' →</button>';
    html+='<h3>Chapters</h3>';
    for(const c of touched){
      const from=before.chapters.get(c.id).stats,to=c.stats;
      html+=entry(c,c.short,'Correct '+from.right+' → '+to.right+' · Tested '+from.answered+' → '+to.answered+' / '+to.total);
    }
    html+='<details><summary>Modules affected</summary>'+[...model.modules.values()].filter(m=>m.rows.some(r=>r.last)).map(m=>
      entry(m,m.short,'Correct '+before.modules.get(m.id).stats.right+' → '+m.stats.right+' / '+m.stats.total)).join('')+'</details>';
    if(links.length)html+='<h3>Clinical bridges</h3>'+links.map(({item,old,reinforced})=>entry(item,item.name,
      pct(old)+' → '+pct(item.strength)+(reinforced?' · Reinforced':item.broken?' · Still weak':''))).join('');
    if(oldTerms.size){
      html+='<details><summary>Shared terms affected</summary>';
      for(const [id,choices] of oldTerms)for(const t of choices){
        const item=registry.get(id);
        html+='<button class="entry" data-id="'+esc(id)+'" data-term="'+esc(t.name)+'"><span>'+esc(t.name)+
          '<small>'+esc(model.chapters.get(item.a).short+' ↔ '+model.chapters.get(item.b).short)+' · '+pct(t.before)+' → '+pct(t.strength)+'</small></span></button>';
      }
      html+='</details>';
    }
    html+=questions(recent)+errors(recent);
    current=null;view='replay';
    panel('replay',html);
    if(target)$('details').querySelector('[data-action="source"]').onclick=()=>inspect(target,result.mapTerm);
    if(lens!=='atlas')setLens('atlas');
    const replayFrame=old=>{
      const chapters=touched.map(c=>old?before.chapters.get(c.id):c);
      const edges=affected.map(e=>old?prev.get(e.id):e);
      for(const e of edges)for(const id of [e.a,e.b])if(!chapters.some(c=>c.id===id))chapters.push((old?before:after).chapters.get(id));
      chart.set({...visible,chapters,edges},true);
    };
    chart.highlight(null);
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
      replayFrame(true);
      replayTimer=setTimeout(()=>{if(view==='replay')replayFrame(false);},1000);
    }else replayFrame(false);
  }
  function dismissTools(place){
    if(!$('display').hidden){display(false);$('displayBtn').focus();return true;}
    if(['index','cards','replay'].includes(view)){
      if(place)restoreProgress(place);
      else close();
      return true;
    }
    return false;
  }
  function restoreProgress(place){
    if(!registry)return;
    display(false);close();
    const item=place&&registry.get(place.id);
    if(item){
      if(place.recall)recall(bridges.indexOf(item),false);
      else if(place.focus){setFocus(item.id);chart.highlight(item.id);}
      else inspect(item,place.term,false);
      return;
    }
    setLens('atlas');
    $('plot').focus({preventScroll:true});
  }
  function setLens(value){
    lens=value;
    for(const b of $('lens').children)b.setAttribute('aria-pressed',b.value===value);
    draw(true);
  }
  function jump(n){
    navigation.reset();
    close();
    snapshot(Math.max(0,Math.min(n,history.length)));
  }
  function display(on){
    $('display').hidden=!on;$('displayBtn').setAttribute('aria-expanded',on);
  }
  function switchLens(value){
    if(value==='atlas')navigation.reset();else navigation.visit(null);
    close();setLens(value);
  }
  $('lens').onclick=e=>{const b=e.target.closest('button');if(b)switchLens(b.value);};
  function changeExam(value) {
    if(track===value || !api.validFilter(value))return;
    close();track=value;resetFilters();rebuild();
    // Update the overview entry after unwinding any object selections.
    navigation.reset(()=>{
      const p=new URLSearchParams({track});
      window.history.replaceState(window.history.state,'','?'+p);
      if(embedded)parent.postMessage({type:'atlas:exam',track},location.protocol==='file:'?'*':location.origin);
      else $('conceptLink').href='./brain/index.html?'+p+'#map';
    });
  }
  $('track').onchange=()=>{
    api.rememberFilter($('track').value);
    changeExam($('track').value);
  };
  $('prev').onclick=()=>jump(model.end-1);
  $('next').onclick=()=>jump(model.end+1);
  $('live').onclick=()=>jump(history.length);
  let scrubTimer;
  $('time').oninput=()=>{
    clearTimeout(scrubTimer);
    const n=+$('time').value;
    $('step').textContent='Block '+n+' / '+history.length;
    scrubTimer=setTimeout(()=>jump(n),65);
  };
  $('time').onchange=()=>{
    clearTimeout(scrubTimer);
    if(model.end!==+$('time').value)jump(+$('time').value);
  };
  $('replay').onclick=replay;
  $('blind').onclick=()=>recall(recallPos<0?Math.floor(Math.random()*bridges.length):recallPos+1);
  $('close').onclick=close;
  $('back').onclick=()=>browse(indexGroup,query);
  $('ankiBtn').onclick=()=>{current=null;chart.highlight(null);browser.open(null);};
  $('indexBtn').onclick=()=>browse();
  $('displayBtn').onclick=()=>display($('display').hidden);
  $('display').onchange=()=>draw();
  $('defaults').onclick=()=>{
    for(const id of controls)if(id==='density')$(id).value='auto';else $(id).checked=true;
    draw(true);display(false);
  };
  $('in').onclick=()=>chart.zoom(1.4);
  $('out').onclick=()=>chart.zoom(1/1.4);
  $('reset').onclick=()=>chart.reset();
  $('search').oninput=$('filter').onchange=modules;
  $('focus').onchange=e=>{
    close();setFocus(e.target.value);chart.highlight(focus);
    navigation.visit({id:focus,focus:true});
  };
  $('content').addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button)return;
    if(button.dataset.cards==='return'){
      if(current)inspect(current,current.choice?.name);else close();
      return;
    }
    if(button.dataset.cards||button.dataset.card!=null){browser.action(button);return;}
    if(button.dataset.id){inspect(registry.get(button.dataset.id),button.dataset.term);return;}
    switch(button.dataset.action){
      case 'index':browse();break;
      case 'more':indexLimit+=60;indexResults();break;
      case 'filters':resetFilters();modules();$('search').focus();break;
      case 'atlas':switchLens('atlas');break;
      case 'locate':{
        const target=current;
        close();
        if($('density').value==='quiet')$('density').value='auto';
        setLens('atlas');
        chart.locate(target);
        $('plot').focus({preventScroll:true});
        break;
      }
      case 'modules':close();$('modules').scrollIntoView();break;
      case 'recall':recall(bridges.findIndex(b=>b.id===current.id));break;
      case 'skip':recall(recallPos+1);break;
      case 'reveal':$('answer').hidden=!$('answer').hidden;
        button.textContent=$('answer').hidden?'Reveal explanation':'Hide explanation';break;
    }
  });
  addEventListener('pointerdown',e=>{if(!e.target.closest('#display,#displayBtn'))display(false);});
  addEventListener('keydown',e=>{
    if(!model||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='Escape'){
      if(!$('display').hidden){display(false);$('displayBtn').focus();}
      else close();
    }else if(e.key==='/'&&!e.target.matches('input,select,textarea')){
      e.preventDefault();browse();
    }
  });
  narrow.addEventListener('change',()=>{$('stage').querySelector('.viewport').inert=narrow.matches&&!$('drawer').hidden;});
  refresh();
  addEventListener('pageshow',e=>{if(e.persisted){changeExam(api.readFilter());refresh();}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
  let timer;
  const schedule=()=>{clearTimeout(timer);timer=setTimeout(refresh,125);};
  addEventListener('anking:maprated',e=>{
    if(e.detail.stamp===reviews?.stamp)rated.add(e.detail.id);
  });
  addEventListener('anking:pause',()=>{
    if((deferred||rated.size)&&!document.querySelector('dialog.ak[open]'))schedule();
  });
  for(const event of ['anking:ready','exams:status','hubsync:changed','hubsync:places','anking:review','mistakes:changed'])addEventListener(event,schedule);
  addEventListener('storage',e=>{
    if(!e.key||e.key===api.filterKey)changeExam(api.readFilter());
    if(!e.key||e.key==='hubsync_session'||e.key==='mbbs_reading_places_v1'||e.key.startsWith('mbbs_anking_')||
      data.graph.chapters.some(c=>[c.key,c.shaky+'sbas',c.build?.[0]].includes(e.key)))schedule();
  });
  if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(()=>{});
})();
