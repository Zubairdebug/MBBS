// Links are literal overlaps in stems, never inferred from distractors or explanations.
((root) => {
  'use strict';
  const ref = q => q.chapter.id + '/' + q.id;
  // "all" is a view of the complete catalogue. "both" is a tag on one question.
  const filterKey = 'mbbs_qbank_filter_v1';
  const validFilter = value => ['all','mbbs','us'].includes(value);
  function readFilter(requested) {
    if (validFilter(requested)) return requested;
    try {
      const saved = root.localStorage.getItem(filterKey);
      if (validFilter(saved)) return saved;
    } catch { /* The links also carry the selection when storage is off. */ }
    return 'all';
  }
  function rememberFilter(value) {
    if (!validFilter(value)) return;
    try { root.localStorage.setItem(filterKey,value); } catch {}
  }
  function questionExam(q) {
    if (q.t === 'both') return 'Both exams';
    if (q.t === 'us') return 'USMLE Step 1';
    if (q.t === 'bd' || q.t === 'prof') return 'MBBS Prof';
    return '';
  }
  const eligible = (q, track) => validFilter(track) && (q.t === 'both' ||
    (track !== 'mbbs' && q.t === 'us') || (track !== 'us' && (q.t === 'bd' || q.t === 'prof')));
  const words = s => s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];

  // Index the vocabulary by first word so switching tracks needs no text search.
  function catalogue(items, graph) {
    const vocab = new Map();
    const ambiguous = /^(SAME|LAST|Medicine|Absence|Dependent|Cavity|Flare|DGHS|Depot|Plateau|Trough|Distribution|Compensation|Extraction|Induction|Adherence|Relapse|Pain|Pregnancy)$/i;
    for (const [name,drug] of graph.names) {
      const tokens = words(name);
      if (!tokens.length || tokens[0].length < 2 || name.length < 4 || ambiguous.test(name) || !/\p{L}/u.test(name)) continue;
      if (!vocab.has(tokens[0])) vocab.set(tokens[0], []);
      vocab.get(tokens[0]).push({name,drug,tokens});
    }
    const rows = items.map(q => {
      const tokens = words(q.q.replace(/<[^>]*>/g, ' ')), terms = new Set();
      tokens.forEach((word,i) => {
        for (const term of vocab.get(word) || []) {
          if (term.tokens.every((w,j) => tokens[i+j] === w)) terms.add(term);
        }
      });
      return {q, terms};
    });
    return {graph,rows};
  }


  // Make one timeline per track from submitted, current-edition questions.
  // A 'both' item has one identity across tracks. Never resolve a saved option
  // by the position of a question in a newer bank.
  const day = time => {
    const d = new Date(time);
    return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()) / 86400000;
  };
  function timeline(data,track,blocks,exams) {
    const ids = new Map(data.rows.filter(r=>eligible(r.q,track)).map(r=>[exams.identity(r.q),ref(r.q)]));
    const history = [];
    for (const block of blocks) {
      if (!block.done || block.deleted) continue;
      const answers = new Map();
      for (const e of block.entries) {
        if (e.answer == null) continue;
        const key = ids.get(exams.identity(e.q));
        if (key) answers.set(key,e.answer);
      }
      if (answers.size) history.push({block,answers});
    }
    return history.sort((x,y)=>x.block.completed-y.block.completed ||
      String(x.block.run).localeCompare(String(y.block.run)));
  }
  // Full exam snapshots determine scores. Extra synced mistake rows can
  // supply leads without pretending that we know that device's full history.
  function progress(data,track,blocks,exams,read,options={}) {
    const {graph,rows}=data;
    const history=options.history || timeline(data,track,blocks,exams);
    const end=options.end ?? history.length, live=end===history.length && !options.past;
    const now=live ? (options.now ?? Date.now()) : history[end-1]?.block.completed || 0;
    const answers=new Map(), practised=new Map();
    for(let i=0;i<end;i++) {
      const {block:b,answers:entries}=history[i];
      if((track==='all' || b.track===track || b.track==='all') && b.mapFocus && b.mapPeer && typeof b.mapTerm==='string') {
        practised.set([b.mapFocus,b.mapPeer].sort().join('/'),b.mapTerm);
      }
      for(const [id,choice] of entries) {
        if(!answers.has(id))answers.set(id,[]);
        answers.get(id).push({choice,time:b.completed,run:b.run,last:i===end-1});
      }
    }
    const chapters=new Map(), terms=new Map(), byId=new Map(), modules=new Map();
    function list(key) {
      try { const v=JSON.parse(read(key)); return Array.isArray(v)?v:[]; } catch { return []; }
    }
    graph.chapters.forEach((c,i)=>{
      const fresh=live && (!c.build || read(c.build[0])===c.build[1]);
      const done=new Set(fresh ? list(c.key).map(v=>Number(String(v).match(/\d+/)?.[0])).filter(m=>m>=1 && m<=c.modules) : []);
      const shaky=new Set(fresh ? list(c.shaky+'sbas') : []);
      const place=fresh&&options.places?.[c.id];
      const trail=new Map();
      if(place&&!place.reset){
        if(place.m)trail.set(place.m,1);
        for(const [m,level] of Object.entries(place.trail||{})){
          if(Number.isInteger(level)&&level>=1&&level<=4)trail.set(Number(m),level);
        }
      }
      const chapter={...c,kind:'chapter',count:c.modules,done,trail,shaky,modules:new Map(),rows:[],terms:new Map()};
      for(const m of graph.modules.filter(m=>m.c===i))chapter.modules.set(m.m,{...m,rows:[]});
      chapters.set(c.id,chapter);
    });
    for(const {q,terms:names} of rows) {
      if(!eligible(q,track))continue;
      const c=chapters.get(q.chapter.id);
      if(!c)continue;
      c.subject=q.chapter.subject;
      const id=ref(q), events=answers.get(id)||[], latest=events.at(-1);
      const prior=events.at(latest?.last?-2:-1);
      const extra=live ? options.extra?.get(id) : null;
      const correct=latest && latest.choice===q.a;
      const mistakes=[...events,...(extra||[])].filter(e=>e.choice!==q.a);
      const lastExtra=extra?.at(-1);
      const pending=lastExtra && lastExtra.time>(latest?.time??0) && lastExtra.choice!==q.a;
      const days=new Map();
      for(const e of events)days.set(day(e.time),e.choice===q.a);
      const results=[...days.values()];
      // Retention requires a later-day test after a correct day. An
      // immediate retry neither creates a new day nor repairs a failed
      // first recall in the retention denominator.
      const first=new Map();
      for(const e of events)if(!first.has(day(e.time)))first.set(day(e.time),e.choice===q.a);
      const retests=[...first.values()].filter((v,i)=>i>0 && results[i-1]);
      const row={q,id,read:c.done.has(q.m),shaky:c.shaky.has(q.id),correct,
        time:latest?.time,last:latest?.last,before:prior && prior.choice===q.a,
        mistakes, pending:!!pending, issue:correct===false || !!pending,
        repeats:results.length>1 && results.at(-1) && results.at(-2) && [...first.values()].at(-1),
        retests:retests.length,retained:retests.filter(Boolean).length};
      byId.set(id,row);
      c.rows.push(row);
      if(!c.modules.has(q.m))c.modules.set(q.m,{m:q.m,title:'Module '+q.m,rows:[]});
      c.modules.get(q.m).rows.push(row);
      for(const name of names) {
        if(!terms.has(name))terms.set(name,new Map());
        if(!c.terms.has(name)) {
          c.terms.set(name,[]);
          terms.get(name).set(c.id,c.terms.get(name));
        }
        c.terms.get(name).push(row);
      }
    }
    const deck=live ? options.reviews : null;
    for(const c of chapters.values()) {
      if(!c.rows.length){chapters.delete(c.id);continue;}
      c.cards=deck?.scopes.get(c.id)||[];
      let progress=0;
      for(const m of c.modules.values()) {
        const key=c.id+'#m'+m.m;
        m.cards=deck?.scopes.get(key)||[];
        m.diamonds=m.cards.filter(c=>c.isDue).concat(m.cards.filter(c=>c.reviewed&&!c.isDue),
          m.cards.filter(c=>!c.reviewed&&!c.isDue)).slice(0,3);
        Object.assign(m,{kind:'module',id:key,parent:c.id,short:c.short+' · M'+m.m});
        const started=c.done.has(m.m)?0:(c.trail.get(m.m)||0)/4;
        progress+=started;
        m.stats=measure(m.rows,live?Number(c.done.has(m.m)):null,now,m.cards,started);
        modules.set(key,m);
      }
      c.stats=measure(c.rows,live?c.done.size/c.count:null,now,c.cards,progress/c.count);
    }
    return {deck,chapters,modules,byId,terms,practised,history,end,now,live,track};
  }
  function summary(rows) {
    const total=rows.length, right=rows.filter(r=>r.correct).length;
    const missed=rows.filter(r=>r.correct===false).length;
    const ready=rows.filter(r=>r.read && r.correct==null).length;
    return {total,right,missed,ready,answered:right+missed};
  }
  function measure(rows,read,now,cards,started=0) {
    const s=summary(rows);
    const sum=key=>rows.reduce((n,r)=>n+Number(r[key]||0),0);
    const coverage=s.total?s.answered/s.total:0, accuracy=s.answered?s.right/s.answered:null;
    const repeated=sum('repeats'),retests=sum('retests'),retained=sum('retained');
    const open=rows.filter(r=>r.issue||r.shaky).length;
    const tested=Math.max(0,...rows.map(r=>r.time||0));
    const age=tested ? day(now)-day(tested) : null;
    const reviews=cards?.filter(c=>c.reviewed)||[];
    const scheduled=reviews.length, due=cards?.filter(r=>r.isDue).length||0;
    // Discovery persists through a lapse. Retention, shown separately, can fade.
    const cardSignal=support(reviews);
    const explored=scheduled ? .1+.35*Math.sqrt(scheduled/cards.length) : 0;
    const tried=s.answered ? .12+.28*Math.sqrt(coverage)+.26*s.right/s.total+.08*repeated/s.total : 0;
    const reveal=clearedFraction((read||0)+.65*started,explored,tried);
    const refresh=due>0 || (!scheduled && age!=null && age>=30);
    const gap=!!s.total && read>=.5 && (accuracy==null || accuracy<.65);
    const cleared=read===1 && coverage>=.8 && accuracy>=.85 && s.answered>=Math.min(s.total,5) &&
      repeated>=Math.max(1,Math.ceil(s.answered/2)) && !open;
    const state=open?'lead':gap?'gap':cleared?'cleared':s.answered||scheduled?'learning':'fog';
    return {...s,read,started,cardSignal,reveal:cleared?1:reveal,coverage,accuracy,repeated,retests,retained,open,age,scheduled,due,refresh,gap,state,
      fsrs:reviews.filter(r=>r.fsrs).length,shaky:sum('shaky')};
  }

  // Independent sources reveal a portion of the remaining fog. This is a
  // drawing weight, never an estimate of recall or an input to accuracy.
  function clearedFraction(read,explored,tried) {
    return 1-(1-.38*(read||0))*(1-explored)*(1-tried);
  }
  function support(cards) {
    const credit=cards.reduce((sum,c)=>sum+c.credit,0);
    return credit/(credit+2);
  }
  // Use the reader's active, pack-scoped schedule, including legacy reviews.
  // One object per card, shared by all of its chapters and modules.
  function reviewIndex({pack,stamp,schedule,records,mistakes},normalize,now=Date.now()) {
    const today=day(now),scopes=new Map();
    const all=Array.from({length:pack.manifest.cards},(_,id)=>{
      const row=schedule[id], r=records.get(id);
      const reviewed=!!row?.mastered || (Number.isFinite(row?.due)&&!row.pending);
      const fsrs=!!(row?.adaptive??r?.[12]);
      const isDue=!!row && row.due<=today && (!row.at || row.at<=now);
      const interval=row?.ivl||0;
      const learning=fsrs && r[5]!==2;
      // A lapse or a first failed attempt discovers the card but earns no
      // support. A legacy one-day interval can also mean a first Good.
      const recalled=reviewed && (fsrs ? r[7]>r[11] && r[5]!==3 && (!learning||r[6]>0)
        : row.reps>row.lapses && (interval>1||!row.lapses));
      const overdue=reviewed?Math.max(0,today-row.due):0;
      const weight=learning?.32:.52+.48*Math.min(1,Math.log2(1+interval)/5);
      const credit=recalled ? weight*(isDue?.72:1)/(1+overdue/Math.max(1,interval)) : 0;
      return {id,reviewed,isDue,fsrs,learning,credit,interval,due:row?.due,at:row?.at,
        mistake:!!mistakes?.has(id),mastered:!!row?.mastered,modules:[]};
    });
    const get=ids=>[...new Set(ids)].map(id=>all[id]).filter(Boolean);
    for(const [id,ids] of Object.entries(pack.chapters||{}))scopes.set(id,get(ids));
    for(const [id,modules] of Object.entries(pack.modules||{})) {
      const chapter=new Set(scopes.get(id));
      for(const [m,ids] of Object.entries(modules)) {
        const key=id+'#m'+m,cards=get(ids);
        scopes.set(key,cards);
        for(const card of cards){chapter.add(card);card.modules.push(key);}
      }
      scopes.set(id,[...chapter]);
    }
    // A mention can be useful to practise. Only a tested cloze on this
    // concept earns support on a link. Broad module matches never do.
    function concept(label,chapter) {
      const terms=[label,...(aliases[label]||[])].map(s=>pack.terms?.get(normalize(s))).filter(Boolean);
      const cards=new Set(),direct=new Set();
      for(const term of terms)for(const id of term.ids) {
        const c=all[id];
        if(!c)continue;
        if(term.focus.has(id))direct.add(c);
        else if(c.modules.some(key=>key.startsWith(chapter+'#')))cards.add(c);
      }
      const targets=[...direct];
      return {cards:[...new Set([...targets,...cards])],signal:support(targets),recalled:targets.filter(c=>c.credit).length};
    }
    function question(row,choice) {
      const ranked=pack.rank?.(row.q,choice);
      if(!ranked)return [];
      const matches=choice==null?ranked[0]:[...ranked[row.q.a+1],...ranked[choice+1],...ranked[0]];
      return get(matches.map(x=>x.id));
    }
    function find(cards,text) {
      const query=normalize(text);
      if(!text)return cards;
      if(!query)return [];
      if(/^\d+$/.test(query))return cards.filter(c=>c.id+1===Number(query));
      const matches=new Set();
      for(const [term,entry] of pack.terms||[]){
        if(term.includes(query))for(const id of entry.ids)matches.add(id);
      }
      return cards.filter(c=>matches.has(c.id));
    }
    return {all:pack.retired?.size?all.filter(c=>!pack.retired.has(c.id)):all,scopes,stamp,concept,question,find,indexed:!!pack.modules};
  }

  function extraMistakes(data,known,ledger,edition) {
    const result=new Map();
    const items=new Map(data.rows.map(({q})=>[ref(q),q]));
    for(const [key,row] of Object.entries(ledger)) {
      if(!key.startsWith('q/') || !Array.isArray(row))continue;
      const [,chapter,id,run]=key.split('/'), k=chapter+'/'+id, q=items.get(k);
      if(!q || !run || known.has(run) || !Number.isSafeInteger(row[0]) || !Number.isInteger(row[1]) ||
          !q.o[row[1]] || row[2]!==q.a || row[3]!==edition(q))continue;
      if(!result.has(k))result.set(k,[]);
      result.get(k).push({choice:row[1],time:row[0],run});
    }
    for(const list of result.values())list.sort((a,b)=>a.time-b.time);
    return result;
  }
  // A connection is only as strong as its less practised end.
  function links(model,c) {
    const pairs = new Map();
    for (const [term,left] of c.terms) {
      const peers = model.terms.get(term);
      for (const [id,right] of peers) {
        if (id === c.id) continue;
        const a = summary(left), b = summary(right);
        const strength = Math.min(a.right/a.total,b.right/b.total);
        const breadth = Math.min(a.total,b.total);
        const score = (a.missed+b.missed ? 12 : 0) + (a.ready+b.ready ? 4 : 0)
          + (a.right+b.right && !strength ? 5 : 0) + Math.min(breadth,5)
          + (term.drug ? 2 : 0) - Math.log2(peers.size) - 4*strength;
        if (!pairs.has(id)) pairs.set(id,{peer:model.chapters.get(id),choices:[]});
        const before = left.some(r => r.last) || right.some(r => r.last)
          ? Math.min(left.filter(r => r.before).length/a.total,right.filter(r => r.before).length/b.total) : null;
        pairs.get(id).choices.push({name:term.name,left,right,a,b,score,strength,before});
      }
    }
    const ranked = [...pairs.values()];
    for (const pair of ranked) {
      const saved = model.practised.get([c.id,pair.peer.id].sort().join('/'));
      pair.choices.sort((a,b) => Number(b.name === saved)-Number(a.name === saved) ||
        b.score-a.score || a.name.localeCompare(b.name));
    }
    return ranked.sort((a,b) => b.choices[0].score-a.choices[0].score);
  }

  // The curated destinations choose the chapter. A question must explicitly
  // mention its endpoint in the stem or keyed response, never just a distractor.
  // Keep aliases as complete phrases (home.names concatenates them for search).
  const aliases={
    'Thromboxane A₂':['TXA2'], 'Antithrombin deficiency':['antithrombin III deficiency'],
    'ACE inhibitor':['ACE inhibitors','ACEI'], 'Kidney injury':['AKI','renal failure'],
    'Hypokalaemia':['hypokalemia','low potassium'], 'Hyperkalaemia':['hyperkalemia','high potassium'],
    'Thiazide':['thiazides'], 'NSAID':['NSAIDs'], 'SSRI':['SSRIs'],
    'Diabetic ketoacidosis':['DKA'],'Beta blocker':['beta blockers','β blocker','β blockers'],
    'Hypoglycaemia':['hypoglycemia'],'Oedema':['edema'],'Adrenaline':['epinephrine'],
    'Corticosteroid':['corticosteroids'],'Myocardial infarction':['MI'],
    'Tuberculosis':['TB'],'G6PD deficiency':['glucose 6 phosphate dehydrogenase deficiency'],
    'N-Acetylcysteine':['NAC'],'N-acetylcysteine':['NAC'],'Paracetamol':['acetaminophen'],
    'Acetaminophen':['paracetamol'],'Lignocaine':['lidocaine'],'Lidocaine':['lignocaine'],
    'Succinylcholine':['suxamethonium'],'Aminoglycoside':['aminoglycosides'],
    'Macrolide':['macrolides'],'Platelet':['platelets'],'Megaloblastic anaemia':['megaloblastic anemia'],
    'Cytochrome P450':['CYP450'],'Heparin':['UFH'],'Rifampicin':['rifampin']
  };
  const clean=s=>String(s).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  const tokens=s=>' '+words(clean(s)).join(' ')+' ';
  function clinicalIndex(data,bridges,home) {
    const destinations=(home?.vols||[]).flatMap(v=>v.bridges);
    const source=new Map(data.graph.chapters.map(c=>[c.id,c]));
    const bank=data.rows.map(({q})=>({q,stem:tokens(q.q),answer:tokens(q.o[q.a][0])}));
    return bridges.map((card,i)=>{
      const h=card.home;
      const name=card.a+' ↔ '+card.b;
      const base={id:'clinical:'+card.a+'|'+card.b,name,kind:'clinical',card};
      if(!h || card.std)return {...base,sides:[]};
      const dest=destinations.find(d=>d.why===h.why && d.fromLabel===(h.fromLabel||card.a));
      function side(place,href,label,j) {
        const [id,anchor]=place.split('#'),chapter=source.get(id);
        if(!chapter)return null;
        const graphName=data.graph.names[data.graph.bridges[i]?.[j]]?.[0];
        const keys=[label,...(aliases[label]||[])];
        if(graphName && graphName.toLowerCase()===label.toLowerCase())keys.push(graphName);
        const match=[...new Set(keys.map(tokens))];
        const questions=[];
        for(const {q,stem,answer} of bank) {
          if(q.chapter.id!==id)continue;
          const where=match.some(w=>stem.includes(w))?'Stem':match.some(w=>answer.includes(w))?'Correct option':null;
          if(where)questions.push({id:ref(q),where});
        }
        const target=anchor || href?.split('#')[1];
        return {id,label,href:'./'+chapter.path+(target?'#'+target:''),questions};
      }
      const sides=[side(h.from,dest?.sourceHref,card.a,0),side(h.to,dest?.targetHref,card.b,1)];
      return {...base,sides:sides.every(Boolean)?sides:[]};
    });
  }

  // An untested endpoint and an incorrect endpoint have distinct labels.
  function connection(model,base,groups) {
    const stats=groups.map(rows=>rows.length?measure(rows,null,model.now):null);
    const paired=stats.length===2 && stats.every(Boolean);
    const strength=paired ? Math.min(...stats.map(s=>s.right/s.total)) : null;
    const weak=paired && stats.some(s=>s.open || (s.answered && s.accuracy<.65));
    const broken=weak || (paired && stats.some(s=>s.answered) && stats.some(s=>!s.answered));
    const reinforced=paired && stats.every(s=>s.repeated>0) && strength>0;
    const rows=groups.flat();
    const ends=base.sides.map((side,i)=>{
      const match=model.deck?.concept(side.label||base.name,side.id);
      const chapter=model.chapters.get(side.id);
      const anchor=side.href?.match(/#m(\d+)/);
      const read=!!(anchor&&chapter?.done.has(+anchor[1]))||groups[i].some(r=>r.read);
      const started=anchor?chapter?.trail.has(+anchor[1]):groups[i].some(r=>chapter?.trail.has(r.q.m));
      const signal=match?.signal||0;
      const reveal=stats[i]?.answered||stats[i]?.open?1:read?.52:match?.cards.some(c=>c.reviewed)?.36:started?.18:0;
      return {signal,read,reveal,recalled:match?.recalled||0,cards:match?.cards||[]};
    });
    const cards=[...new Set(ends.flatMap(end=>end.cards))];
    const cooled=ends.some((end,i)=>end.cards.some(c=>c.isDue) ||
      (!end.cards.some(c=>c.reviewed) && stats[i]?.age>=30));
    return {...base,groups,rows,stats,paired,strength,broken,weak,reinforced,cooled,ends,cards,
      touched:rows.some(r=>r.last),a:base.sides[0]?.id,b:base.sides[1]?.id};
  }
  function clinicalLinks(model,index) {
    return index.map(base=>connection(model,base,base.sides.map(side=>
      side.questions.map(x=>model.byId.get(x.id)).filter(Boolean))));
  }
  function sharedLinks(model) {
    const result=[];
    for(const c of model.chapters.values())for(const {peer,choices} of links(model,c)) {
      if(peer.id<c.id)continue;
      const sides=[{id:c.id},{id:peer.id}];
      const base={kind:'shared',id:'shared:'+c.id+'|'+peer.id,sides,choices};
      result.push(sharedChoice(model,base,choices[0]));
    }
    return result.sort((a,b)=>b.choice.score-a.choice.score);
  }
  function sharedChoice(model,edge,choice) {
    return connection(model,{...edge,name:choice.name,choice},[choice.left,choice.right]);
  }
  // Keep the original option phrases. Do not mistake a drug mentioned in
  // a sentence for the whole answer, or infer a link to an unrelated chapter.
  function confusions(model) {
    const pairs=new Map();
    for(const row of model.byId.values())for(const {choice,time} of row.mistakes) {
      const q=row.q, correct=clean(q.o[q.a][0]), chosen=clean(q.o[choice][0]);
      const id='confusion:'+JSON.stringify([q.chapter.id,correct,chosen]);
      if(!pairs.has(id))pairs.set(id,{id,kind:'confusion',name:correct+' ← '+chosen,
        a:q.chapter.id,b:q.chapter.id,correct,chosen,count:0,time:0,rows:[]});
      const p=pairs.get(id);
      p.count++;
      p.time=Math.max(p.time,time);
      if(!p.rows.includes(row))p.rows.push(row);
    }
    return [...pairs.values()].map(p=>({...p,open:p.rows.some(r=>r.issue),groups:[p.rows]}))
      .sort((a,b)=>Number(b.open)-Number(a.open)||b.count-a.count||b.time-a.time);
  }
  function moves(model,edges) {
    const out=[];
    for(const m of model.modules.values()) {
      if(!m.rows.length&&!m.stats.due)continue;
      const s=m.stats, c=model.chapters.get(m.parent);
      const bridges=edges.filter(e=>e.broken && e.rows.some(r=>r.q.chapter.id===c.id &&
        r.q.m===m.m && (r.issue || r.shaky || r.correct==null)));
      const repeats=m.rows.filter(r=>r.issue && r.mistakes.length>1).length;
      const rows=m.rows.filter(r=>r.issue || r.shaky);
      const reasons=[];
      if(s.open)reasons.push(s.open+' to review');
      if(repeats)reasons.push(repeats+' repeatedly missed');
      if(s.ready)reasons.push(s.ready+' read but untested');
      if(s.refresh)reasons.push(s.due?s.due+(s.due===1?' card due':' cards due'):'refresh suggested');
      if(bridges.length)reasons.push(bridges.length+' weak '+(bridges.length===1?'bridge':'bridges'));
      if(!reasons.length) {
        if(s.coverage<1)reasons.push((s.total-s.answered)+' untested');
        else if(s.repeated<s.total)reasons.push('Check later recall');
        else continue;
      }
      // Additive signals keep a small, isolated chapter eligible.
      const score=8*Math.min(s.open,4)+10*Math.min(repeats,2)+5*Math.min(s.ready,3)+
        5*Number(s.refresh)+2*Math.min(s.due,5)+3*Math.min(bridges.length,3)+2*(1-s.coverage)+Math.log2(1+s.total);
      out.push({m,score,why:reasons.join(' · '),rows:rows.length?rows:m.rows});
    }
    return out.sort((a,b)=>b.score-a.score || a.m.id.localeCompare(b.m.id)).slice(0,3);
  }

  function priority(row) {
    return row.issue || row.correct === false ? 0 : row.shaky ? 1 : row.correct ? 4 : row.read ? 2 : 3;
  }
  function drill(groups, size = 6) {
    const queues = groups.map(rows => [...rows].sort((a,b) =>
      priority(a)-priority(b) || (a.time || 0)-(b.time || 0)));
    const ids = [];
    while (ids.length < size && queues.some(q => q.length)) {
      for (const queue of queues) if (queue.length && ids.length < size) ids.push(ref(queue.shift().q));
    }
    return ids;
  }
  function resolve(items,track,ids) {
    if (!validFilter(track) || !ids.length || ids.length > 40 || new Set(ids).size !== ids.length) return [];
    const index = new Map(items.map((q,i) => [ref(q),i]));
    const indices = ids.map(id => index.get(id));
    return indices.every(i => i != null && eligible(items[i],track)) ? indices : [];
  }
  const api = {filterKey,validFilter,readFilter,rememberFilter,questionExam,eligible,
    clinicalIndex,clinicalLinks,sharedLinks,sharedChoice,confusions,moves,clean,day,timeline,measure,reviewIndex,extraMistakes,ref,catalogue,progress,summary,links,drill,resolve};
  if (typeof module !== 'undefined') module.exports = api;
  else root.qbMapModel = api;
})(globalThis);
