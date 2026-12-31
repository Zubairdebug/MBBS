/* The reader looks only in the local study index. A quotation, a word-root
   clue and a formal glossary definition have separate labels and sources. */
(() => {
  'use strict';
  const normalize=s=>String(s).normalize('NFKC').replace(/[‐‑‒–−]/g,'-').trim();
  const key=s=>normalize(s).toLowerCase().replace(/[\s-]+(?=[\p{L}\d])/gu,(m,i)=>i?' ':m).replace(/[.,;:!?]+$/,'');
  const words=s=>' '+key(s).replace(/[^\p{L}\p{M}\d+-]+/gu,' ').trim()+' ';
  function unique(list,by){
    const seen=new Set();
    return list.filter(x=>{
      const id=by(x);
      if(seen.has(id))return false;
      seen.add(id);
      return true;
    });
  }

  // Short reading aids. Keep the full chapter definition and the source of
  // each example separate. The source entry names also work offline.
  const simple=new Map(Object.entries({
    acetylcholine:'A chemical message that nerves send to other nerves, muscles or glands.',
    hypertension:'High blood pressure. Blood pushes against the walls of the arteries with too much force.',
    asthma:'A long-term condition in which the airways swell and narrow, making it harder to breathe.',
    'chronic obstructive pulmonary disease':'Long-lasting lung damage makes it harder to move air in and out.',
    'diabetes mellitus':'The body has trouble controlling how much sugar stays in the blood.',
    hemoglobin:'The protein in red blood cells that picks up oxygen in the lungs and takes it to the body’s tissues.',
    insulin:'A hormone from the pancreas that helps move sugar from the blood into cells.',
    apoptosis:'A cell follows a built-in series of steps to shut itself down. This helps the body remove cells it no longer needs.',
    hypoxia:'A tissue gets too little oxygen.',
    inflammation:'The body responds to injury or infection by sending signals that help fight infection and repair damage.',
    edema:'Fluid collects in the tissues and makes them swell.',
    synapse:'A meeting point where a nerve cell passes a message to another cell.',
    thrombus:'A blood clot that forms inside a blood vessel or the heart.',
    tachycardia:'The heart beats faster than normal.',
    anemia:'There are fewer red blood cells than normal.',
    ischemia:'Too little blood reaches part of the body, so that tissue gets less oxygen and fewer nutrients.',
    angiogenesis:'The process of growing new blood vessels.',
    homeostasis:'The body keeps its internal conditions within a working range even as things change around it.',
    sepsis:'The body’s response to an infection becomes so severe that it can damage its own organs.',
    histamine:'A chemical released during allergic reactions that can widen small blood vessels and let fluid leak out.',
    glucose:'A sugar that cells use for energy.'
  }).map(([name,text])=>[name,{text,source:'NCI Dictionary of Cancer Terms · '+name}]));
  simple.set('myocardial infarction',{text:'A heart attack. Blood flow to part of the heart is cut off, damaging the heart muscle.',source:'NHLBI · What Is a Heart Attack?'});
  simple.set('heart failure',{text:'The heart cannot pump enough blood to meet the body’s needs.',source:'NHLBI · What Is Heart Failure?'});
  simple.set('anaphylaxis',{text:'A severe allergic reaction that can affect the whole body and threaten life.',source:'MedlinePlus · Anaphylaxis'});

  function createIndex(data,chapter,equivalents){
    const {chapters,terms,rows,dictionary:d}=data;
    if(!d)throw Error('Missing dictionary');
    const here=chapters.findIndex(c=>c.id===chapter);
    const rank=i=>i===here?0:chapters[i]?.subject===chapters[here]?.subject?1:2;
    const nearest=items=>[...items].sort((a,b)=>rank(a[0])-rank(b[0]));
    const gloss=nearest(d.gloss),forms=nearest(d.forms),clues=nearest(d.clues);
    const byName=new Map(),same=new Map();
    terms.forEach(([name,aliases],i)=>{
      for(const term of [name,...aliases])if(!byName.has(key(term)))byName.set(key(term),i);
    });
    for(const [a,b] of equivalents){same.set(key(a),b);same.set(key(b),a);}
    // Only ordinary teaching passages may supply examples. Keep local
    // protocols, questions, personal notes and model answers out of the popup.
    const local=/\b(?:BD practice|Bangladesh|DGHS|BDNF|BADAS|NTP|icddr,b|DGDA)\b|Divergent from USMLE/i;
    const passages=[];
    const navigation=/^(?:see |compare |module \d|connects |try |↔|physio \d|ph \d)|↗|^\W*\d+\s*·/i;
    rows.forEach(([ci,m,kind,anchor,quote,,track],index)=>{
      if(!m || !['Textbook','Tables'].includes(kind) || track!=='Both' || d.skip[ci].includes(m) ||
         local.test(quote) || navigation.test(quote) || d.excluded[ci].includes(anchor))return;
      passages.push({ci,m,kind,anchor,quote,index,diagram:d.diagrams?.[index]});
    });
    const bySubject=list=>unique(list,p=>chapters[p.ci].subject);
    function examples(names,ambiguous){
      const needles=[...names].filter(x=>x.length>1).map(words).filter(x=>x.trim());
      if(!needles.length)return {};
      const matches=[];
      for(const p of passages){
        const line=p.line ||= words(p.quote);
        const hit=needles.find((q,i)=>line.includes(q) && (!ambiguous || p.ci===here || i>0) &&
          !(q===' diabetes ' && line.includes(' diabetes insipidus ')));
        if(!hit)continue;
        const clinical=/\b(patients?|presents? with|symptoms?|diagnos(?:is|ed)|clinical|develops?|year[- ]old|pregnancy|pregnant|fainting|myasthenia|asthma|diabetes|infarction|sepsis|shock|anaphylaxis|heart failure|kidney disease|CKD|poisoning|hypertension|hypotension|wheez\w*|dyspn[eo]+a|jaundice|weakness|breathless\w*|chest pain|bleeding|oedema|edema|tachycardia|bradycardia|hypoglyca?emia)\b/i.test(p.quote);
        const sources=d.sources[p.ci]?.[p.anchor]||[];
        const inTitle=needles.some(q=>words(chapters[p.ci].topics?.[p.m]||'').includes(q));
        const standalone=/^[A-Z].*[.!]$/.test(p.quote) && !/[?·;:“”]|\d\s*(?:mg|mcg|ml|µg|g|units?|hours?|days?)\b/i.test(p.quote) &&
          p.quote.replace(/\([^)]*\)/g,'').split(',').length<=3 &&
          !/^(?:it|its|they|that|this is why|these|those|he|she|his|her|one|the drug|avoid|give|use|check|start|treat|reduce|remember|review|ask|try|so|blueprint)\b/i.test(p.quote) &&
          !/\b(?:that flow|that answer|such|for them|best|preferred|reasonable|last column|at most risk|should|you|your|contraindicated)\b|\bat \d+\.$/i.test(p.quote);
        const score=(line.startsWith(hit)?4:0)+(hit===needles[0]?2:0)+(p.kind==='Textbook'?6:0)+
          (line.startsWith(hit) && /^(?:is|means|refers|describes|occurs|happens)\b/.test(line.slice(hit.length))?4:0)+
          (p.quote.length>=42 && p.quote.length<=340?4:0)+(inTitle?6:0)+(sources.length?2:0)+
          (standalone?7:0)-(/\?$/.test(p.quote)?8:0);
        matches.push({...p,sources,clinical,standalone,score:score-rank(p.ci)});
      }
      matches.sort((a,b)=>b.score-a.score);
      const best=unique(matches,p=>p.ci);
      if(!best.length)return {};
      const first=best.find(p=>p.ci===here && p.score>0)||best[0];
      const context=bySubject([first,...best]);
      // A clinical excerpt should stand on its own. Avoid quiz prompts,
      // headings, lists of indications and isolated dose instructions.
      const prose=matches.filter(p=>p.standalone && p.kind==='Textbook' && p.quote.length>=36 && p.quote.length<480);
      const caseScore=p=>(/^In |^A (patient|woman|man|child) /i.test(p.quote)?6:0)+
        (/\b(when|because|causes?|develops?|so|against)\b/i.test(p.quote)?3:0)+
        (p.sources.length?2:0);
      const clinical=bySubject(prose.filter(p=>p.clinical &&
        /\b(?:when|because|causes?|develops?|produces?|leads?|explains?|risk|results?|due|reduces?|increases?|presents?|after|during|against|can|may|makes?|if|falls?|rises?|promotes?|blocks?|has|have)\b/i.test(p.quote))
        .sort((a,b)=>caseScore(b)-caseScore(a)));
      const detail=prose.find(p=>!clinical.includes(p) && p.quote.length>=60 &&
        /\b(?:because|therefore|when|binds?|acts?|inhibits?|blocks?|triggers?|causes?|activates?|stimulates?|reduces?|increases?|prevents?|allows?|releases?|opens?|closes?|leads?|produces?|so that)\b/i.test(p.quote));
      const figures=bySubject(matches.filter(p=>p.diagram && p.standalone));
      return {context,clinical,detail,figures};
    }
    return term=>{
      const id=key(term);
      const names=new Set([id]);
      if(same.has(id))names.add(key(same.get(id)));
      // Respect case for acronyms that are also ordinary words or units.
      const expansions=unique(forms.filter(([,abbr])=>normalize(abbr)===normalize(term) ||
        (id.length>=2 && id.length<=4 && key(abbr)===id && (/^[A-Z0-9]+$/.test(abbr)||same.has(id)))),r=>key(r[2]));
      if(!expansions.length && id.length<=4 && same.get(id)?.includes(' '))expansions.push([-1,term,same.get(id)]);
      const ambiguous=expansions.length>1;
      // For ambiguous abbreviations, don't present one chapter's explanation
      // or a map profile as the definition of a different chapter's full form.
      if(ambiguous && (expansions[0][0]!==here || expansions[1][0]===here)){
        return {choose:true,expansions,entries:[],hints:[],context:[],clinical:[],figures:[],related:[],compare:[]};
      }
      if(expansions.length)names.add(key(expansions[0][2]));
      for(const [a,b] of [['haemoglobin','hemoglobin'],['ischaemia','ischemia'],['myocardial infarction','heart attack']]){
        if(names.has(a)||names.has(b)){names.add(a);names.add(b);}
      }
      if(names.has('diabetes'))names.add('diabetes mellitus');
      const plain=[...names].map(n=>simple.get(n)).find(Boolean);
      const node=[...names].map(n=>byName.get(n)).find(i=>i!==undefined);
      const mapped=terms[node];
      if(mapped && !expansions.length && id.length>3 &&
         (id===key(mapped[0])+'s' || key(mapped[0])===id+'s'))names.add(key(mapped[0]));
      const isName=s=>names.has(key(s));
      const formsOnly=new Set([...names,...expansions.map(x=>key(x[2]))]);
      const entries=unique(gloss.filter(r=>isName(r[1]) && !formsOnly.has(key(r[2])) &&
        (!ambiguous||r[0]===here||key(r[1])!==id))
        .sort((a,b)=>rank(a[0])-rank(b[0]) || Number(!!b[3])-Number(!!a[3])),r=>key(r[2]));
      const profile=!ambiguous && !entries.length && mapped?.[2] && !local.test(mapped[2]) && isName(mapped[0]) && !formsOnly.has(key(mapped[2]))
        ? mapped[2]:'';
      const hints=clues.filter(([ci,label,desc,eg])=>{
        if(ambiguous && ci!==here)return false;
        if(isName(label))return true;
        if(eg && eg.split(/\s*(?:[,·;/=]|\.\s+)\s*/).some(isName))return true;
        return label.split(/\s*[,/]\s*/).some(part=>{
          if(isName(part))return true;
          const k=key(part);
          if(!/^(?:-[\p{L}]{3,}|[\p{L}]{3,}-)$/u.test(k))return false;
          return [...names].some(n=>!n.includes(' ') && (k.startsWith('-')?n.endsWith(k.slice(1)):n.startsWith(k.slice(0,-1))));
        });
      });
      const contrasts=nearest(d.pairs).filter(([ci,...members])=>(!ambiguous||ci===here)&&members.some(isName));
      const compare=unique(contrasts.flatMap(([, ...members])=>members.filter(n=>n&&!isName(n))),key);
      const related=ambiguous?[]:(d.related[node]||[]).map(i=>terms[i][0]).filter(n=>!isName(n)&&!compare.includes(n));
      const {context=[],clinical=[],detail,figures=[]}=examples(names,ambiguous);
      return {entries,expansions,plain,profile,hints:unique(hints,r=>key(r[1])),compare,related,context,clinical,detail,figures};
    };
  }
  if(typeof module!=='undefined' && module.exports){module.exports={createIndex};return;}

  const script=document.currentScript;
  const css=document.createElement('link');
  css.rel='stylesheet';
  css.href=new URL('dictionary.css',script.src).href;
  document.head.append(css);
  function el(tag,cls,text){
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text)n.textContent=text;
    return n;
  }
  const button=(label,fn,cls)=>{
    const b=el('button',cls,label);
    b.type='button';
    b.onclick=fn;
    return b;
  };
  const dialog=el('dialog');
  dialog.id='term-dictionary';
  dialog.setAttribute('aria-labelledby','td-term');
  const bar=el('div','td-bar'),head=el('div','td-title'),body=el('div','td-body');
  const trail=[];
  let lookup,current,version=0;
  const back=button('← Back',()=>show(trail.pop()));
  const close=button('×',()=>dialog.close(),'td-close');
  close.setAttribute('aria-label','Close dictionary');
  close.autofocus=true;
  const title=el('h2');
  title.id='td-term';
  bar.append(back,el('span','td-micro','Medical dictionary'),close);
  const search=button('Search the library',()=>{
    const query=current;
    dialog.close();
    window.studySearch?.open(query);
  },'td-search');
  dialog.append(bar,head,body,search);
  document.body.append(dialog);
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('close',()=>{
    if(dialog.open)return;
    version++;trail.length=0;body.replaceChildren();head.replaceChildren();current='';
  });
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
  function section(name){
    const details=el('details');
    details.append(el('summary','',name));
    body.append(details);
    return details;
  }
  function chips(parent,label,values){
    if(!values.length)return;
    const row=el('div','td-chips');
    for(const name of values)row.append(button(name,()=>{trail.push(current);show(name);}));
    parent.append(el('p','td-credit',label),row);
  }
  function render(data,answer){
    const {entries,expansions,plain,profile,hints,compare,related,context,clinical,detail,figures}=answer;
    const chapter=i=>i<0?'Library search':data.chapters[i].subject+' · '+data.chapters[i].short;
    const credit=(i,kind)=>el('p','td-credit',kind+' · '+chapter(i));
    body.replaceChildren();
    if(answer.choose){
      body.append(el('p','','This abbreviation has several meanings. Choose the one you’re reading about.'));
      for(const [i,,meaning] of expansions)chips(body,chapter(i),[meaning]);
      return;
    }
    if(expansions.length){
      const [i,,meaning]=expansions[0];
      const full=el('div','td-expansion');
      full.append(el('p','td-full',meaning));
      if(window.studyPronunciation)full.append(window.studyPronunciation.speaker(meaning));
      body.append(full,credit(i,expansions.length>1?'One meaning':'Full form'));
      if(expansions.length>1){
        const more=section('Other meanings');
        for(const [ci,,text] of expansions.slice(1))more.append(el('p','',text),credit(ci,'Full form'));
      }
    }
    // Prefer a short complete glossary entry for the first reading. Never
    // truncate a definition or label an example as a definition.
    const primary=entries.find(r=>r[2].length<=115 && !/[;·]/.test(r[2])) || entries[0];
    if(plain){
      body.append(el('p','td-definition',plain.text),el('p','td-credit','In plain English · '+plain.source));
    }else if(primary){
      body.append(el('p','td-definition',primary[2]),credit(primary[0],'Glossary'));
    }else if(profile){
      body.append(el('p','td-definition',profile),el('p','td-credit','Study map'));
    }else if(!expansions.length){
      body.append(el('p','td-definition',context.length?'No glossary definition yet. Here’s how the chapters use this term.':
        hints.length?'No glossary definition yet. See the word clues below.':
        'No definition or matching passage found. Try a shorter term or search all study materials.'));
    }
    function linkTo(box,label,p,model){
      const link=el('a','',label);
      link.href=window.studySearch.passage(data.chapters[p.ci],p.m,p.index,p.quote,model);
      if(navigator.onLine!==false || location.protocol==='file:'){box.append(link);return;}
      const saved=new URL(link.href);
      saved.hash=saved.search='';
      const status=el('p','td-credit','Checking offline copy…');
      box.append(status);
      Promise.resolve().then(()=>caches.match(saved.href)).then(copy=>{
        if(copy?.ok)status.replaceWith(link);
        else status.textContent='Reconnect to open this chapter.';
      }).catch(()=>{status.textContent='Offline chapter unavailable.';});
    }
    const shown=new Set();
    function passage(parent,p){
      const {ci,m,quote,kind,sources}=p;
      shown.add(p.index);
      const box=el('div','td-passage');
      box.append(el('p','td-credit',chapter(ci)+' · Module '+m),el('p','',quote));
      if(sources.length){
        const refs=el('details','td-refs');
        refs.append(el('summary','','Section sources'));
        for(const source of sources)refs.append(el('p','td-source',source));
        box.append(refs);
      }
      linkTo(box,kind==='Tables'?'Open table →':'Open passage →',p);
      if(p.diagram)linkTo(box,'Nearby diagram →',p,p.diagram);
      parent.append(box);
    }
    const extra=entries.filter(r=>plain || r!==primary);
    if(extra.length || detail){
      const more=section('Advanced explanation');
      for(const [i,,definition] of extra)more.append(el('p','',definition),credit(i,'Glossary'));
      if(detail)passage(more,detail);
    }
    if(clinical.length){
      const more=section('Clinical examples · '+clinical.length);
      for(const p of clinical)passage(more,p);
    }
    const remaining=context.filter(p=>!shown.has(p.index));
    if(remaining.length){
      const more=section('In the chapters');
      more.open=!entries.length && !profile && !plain && !expansions.length;
      for(const p of remaining)passage(more,p);
    }
    const nearby=figures.filter(p=>!shown.has(p.index));
    if(nearby.length){
      const more=section('Passages with diagrams');
      for(const p of nearby)passage(more,p);
    }
    const roots=unique(entries.filter(r=>r[3]),r=>key(r[3]));
    if(roots.length||hints.length){
      const more=section('Word roots and name clues');
      for(const [i,,,root] of roots)more.append(el('p','',root),credit(i,'Word clue'));
      for(const [i,label,desc,examples,ref] of hints){
        more.append(el('h3','',label),el('p','',desc));
        if(examples)more.append(el('p','td-credit',examples));
        more.append(credit(i,'Decoder'));
        if(ref)more.append(el('p','td-source',ref));
      }
      if(!entries.length&&!profile&&!expansions.length&&!context.length)more.open=true;
    }
    if(compare.length||related.length){
      const more=section('Related terms and comparisons');
      chips(more,'Compare with',compare);
      chips(more,'Mentioned together',related);
    }
  }
  async function show(term){
    const id=++version;
    current=term;
    title.textContent=term;
    head.replaceChildren(title);
    if(window.studyPronunciation)head.append(window.studyPronunciation.speaker(term));
    back.hidden=!trail.length;
    const status=el('p','td-credit','Looking in your chapters…');
    status.setAttribute('role','status');
    body.replaceChildren(status);
    if(!dialog.open)dialog.showModal();
    else close.focus({preventScroll:true});
    dialog.scrollTop=0;
    try{
      const api=window.studySearch;
      const data=await api.library();
      if(id!==version)return;
      lookup ||= createIndex(data,script.dataset.chapter,api.equivalents);
      render(data,lookup(term));
    }catch{
      if(id!==version)return;
      status.textContent='Dictionary unavailable. Reconnect and reload to save the study index for offline use.';
      body.replaceChildren(status,button('Retry',()=>show(term)));
    }
  }
  window.studyDictionary={open:show};
})();
