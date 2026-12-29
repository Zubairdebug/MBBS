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
    rows.forEach(([ci,m,kind,anchor,quote,,track],index)=>{
      if(!m || !['Textbook','Tables'].includes(kind) || track!=='Both' || d.skip[ci].includes(m) ||
         local.test(quote) || d.excluded[ci].includes(anchor))return;
      passages.push({ci,m,kind,anchor,quote,index});
    });
    function examples(names,ambiguous){
      const needles=[...names].filter(x=>x.length>1).map(words).filter(x=>x.trim());
      if(!needles.length)return [];
      const matches=[];
      for(const p of passages){
        const line=p.line ||= words(p.quote);
        const hit=needles.find((q,i)=>line.includes(q) && (!ambiguous || p.ci===here || i>0));
        if(!hit)continue;
        const clinical=/\b(patient|presents?|symptoms?|woman|child|man|case|signs?|history|example|causes?|treatment|diagnosis|clinic|clinical|develops?)\b/i.test(p.quote);
        const sources=d.sources[p.ci]?.[p.anchor]||[];
        const score=(line.startsWith(hit)?4:0)+(hit===needles[0]?2:0)+(p.kind==='Textbook'?6:0)+
          (line.startsWith(hit) && /^(?:is|means|refers|describes|occurs|happens)\b/.test(line.slice(hit.length))?4:0)+
          (p.quote.length>=42 && p.quote.length<=340?4:0)+(clinical?3:0)+(sources.length?2:0)-
          (/^(?:see |compare |module \d|connects |try |↔)|\?$|^\W*\d+\s*·/i.test(p.quote)?8:0);
        matches.push({...p,sources,score:score-rank(p.ci)});
      }
      const best=unique(matches.sort((a,b)=>b.score-a.score),p=>p.ci);
      const first=best.find(p=>p.ci===here && p.score>0)||best[0];
      const other=best.find(p=>chapters[p.ci].subject!==chapters[first.ci].subject);
      return unique([first,other,...best].filter(Boolean),p=>p.ci).slice(0,4);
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
        return {choose:true,expansions,entries:[],hints:[],context:[],related:[],compare:[]};
      }
      if(expansions.length)names.add(key(expansions[0][2]));
      const node=[...names].map(n=>byName.get(n)).find(i=>i!==undefined);
      const mapped=terms[node];
      if(mapped && !expansions.length && id.length>3 &&
         (id===key(mapped[0])+'s' || key(mapped[0])===id+'s'))names.add(key(mapped[0]));
      const isName=s=>names.has(key(s));
      const formsOnly=new Set(expansions.map(x=>key(x[2])));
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
      const context=examples(names,ambiguous);
      return {entries,expansions,profile,hints:unique(hints,r=>key(r[1])),compare,related,context};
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
    const {entries,expansions,profile,hints,compare,related,context}=answer;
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
      body.append(el('p','td-full',meaning),credit(i,expansions.length>1?'One meaning':'Full form'));
      if(expansions.length>1){
        const more=section('Other meanings');
        for(const [ci,,text] of expansions.slice(1))more.append(el('p','',text),credit(ci,'Full form'));
      }
    }
    if(entries.length){
      const [i,,definition]=entries[0];
      body.append(el('p','td-definition',definition),credit(i,'Glossary'));
    }else if(profile){
      body.append(el('p','td-definition',profile),el('p','td-credit','Study map'));
    }else if(!expansions.length){
      body.append(el('p','td-definition',context.length?'No glossary definition yet. Here’s how the chapters use this term.':
        hints.length?'No glossary definition yet. See the word clues below.':
        'No definition or matching passage found. Try a shorter term or search all study materials.'));
    }
    if(entries.length>1){
      const more=section('Other chapter definitions');
      for(const [i,,definition] of entries.slice(1))more.append(el('p','',definition),credit(i,'Glossary'));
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
    if(context.length){
      const more=section('In the chapters');
      more.open=!entries.length && !profile;
      for(const {ci,m,index,quote,kind,sources} of context){
        const box=el('div','td-passage');
        box.append(el('p','td-credit',chapter(ci)+' · Module '+m),el('p','',quote));
        const link=el('a','',kind==='Tables'?'Open table →':'Open passage →');
        link.href=window.studySearch.passage(data.chapters[ci],m,index,quote);
        if(sources.length){
          const refs=el('details','td-refs');
          refs.append(el('summary','','Section sources'));
          for(const source of sources)refs.append(el('p','td-source',source));
          box.append(refs);
        }
        // The offline index can contain excerpts from books the reader
        // hasn't downloaded. Keep the excerpt available in that case.
        if(navigator.onLine===false && location.protocol!=='file:'){
          const saved=new URL(link.href);
          saved.hash=saved.search='';
          const status=el('p','td-credit','Checking offline copy…');
          box.append(status);
          Promise.resolve().then(()=>caches.match(saved.href)).then(copy=>{
            if(copy?.ok)status.replaceWith(link);
            else status.textContent='Reconnect to open this chapter.';
          }).catch(()=>{status.textContent='Offline chapter unavailable.';});
        }else box.append(link);
        more.append(box);
      }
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
