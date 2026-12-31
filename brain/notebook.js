/* Personal marginalia. Anchor to the chapter's text, without wrapping or
   replacing any nodes owned by the chapter, Recall or AnKing. */
(() => {
  'use strict';
  const script=document.currentScript, chapter=script.dataset.chapter;
  const key='mbbs_annotations_v1', hideKey='mbbs.annotations.hidden';
  const colors=['gold','mint','rose','blue'], tracks=['Both','MBBS','USMLE'];
  const url=file=>new URL(file,script.src).href;
  const node=(tag,cls='',text='')=>{
    const el=document.createElement(tag);
    el.className=cls;
    el.textContent=text;
    return el;
  };
  const button=(text,fn,cls='')=>{
    const b=node('button',cls,text);
    b.type='button';
    b.onclick=fn;
    return b;
  };
  const select=(label,values)=>{
    const el=node('select');
    el.setAttribute('aria-label',label);
    for (const value of values) el.add(new Option(value,value));
    return el;
  };
  const field=(name,input)=>{
    const label=node('label','nb-field',name);
    label.append(input);
    return label;
  };
  const link=node('link');
  link.rel='stylesheet';
  link.href=url('notebook.css');
  document.head.append(link);
  const deps=new Map();
  async function dependency(file,symbol){
    if (!window[symbol] && !deps.has(file)) deps.set(file,new Promise((resolve,reject)=>{
      const js=node('script');
      js.src=url(file);
      js.onload=resolve;
      js.onerror=()=>{deps.delete(file);reject(Error('Reconnect and reload to save the notebook tools.'));};
      document.head.append(js);
    }));
    if (!window[symbol]) await deps.get(file);
    return window[symbol];
  }
  function read(){
    const raw=JSON.parse(localStorage.getItem(key)||'{}');
    if (!raw || typeof raw!=='object' || Array.isArray(raw)) throw Error('Could not read saved notes.');
    if (!window.hubSync?.mergeAnnotations) throw Error('Reload the app to update notebook storage.');
    return window.hubSync.mergeAnnotations(raw);
  }
  function entries(){
    return Object.entries(read()).filter(([,r])=>!r.deleted).map(([id,r])=>({...r,id}));
  }
  function save(value){
    const records=read(), id=value.id || 'n'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
    const old=records[id];
    if (value.id && old?.updated!==value.updated) throw Error('This note changed on another device. Reopen it before saving.');
    const next={...value,updated:Math.max(Date.now(),(old?.updated||0)+1)};
    const row=window.hubSync.mergeAnnotations({[id]:next})[id];
    if (!row) throw Error('Check the passage and note length before saving.');
    records[id]=row;
    localStorage.setItem(key,JSON.stringify(records));
    dispatchEvent(new Event('annotations:changed'));
    return id;
  }
  function cards(){
    return entries().filter(r=>r.prompt && r.track!=='BD Practice').map(r=>({
      chapter:r.chapter,id:r.id,m:r.m,f:r.prompt,b:r.quote+(r.note?'\n\n'+r.note:''),
      tag:'My highlights · '+r.track,track:r.track,shaky:r.shaky,updated:r.updated
    }));
  }
  function rate(card,shaky){
    const r=read()[card.id];
    if (!r?.prompt || card.updated!==r.updated) throw Error('Reopen this card to see the latest version.');
    save({...r,id:card.id,shaky});
  }
  window.mbbsNotebook={cards,rate};
  if (script.hasAttribute('data-cards-only') || (!chapter && document.getElementById('revision'))) return;

  const toast=node('div','nb-toast');
  toast.setAttribute('role','status');
  toast.hidden=true;
  document.body.append(toast);
  let timer;
  function message(text){
    clearTimeout(timer);
    toast.textContent=text;
    toast.hidden=false;
    timer=setTimeout(()=>toast.hidden=true,4200);
  }
  const problem=e=>e?.name==='QuotaExceededError' ? 'Storage full. Free some space before saving.' :
    e?.name==='SecurityError' ? 'Browser storage is unavailable.' : e.message || 'Could not save this note.';
  function dialog(id,title){
    const d=node('dialog','nb-dialog');
    d.id=id;
    d.setAttribute('aria-labelledby',id+'-title');
    const head=node('div','nb-head'), h=node('h2','',title);
    h.id=id+'-title';
    head.append(h,button('Close',()=>d.close()));
    d.append(head);
    d.addEventListener('keydown',e=>e.stopPropagation());
    document.body.append(d);
    return d;
  }
  const book=dialog('nb-book','My notebook'), editor=dialog('nb-editor','Highlight');
  let muted=false;
  try {muted=localStorage.getItem(hideKey)==='1';} catch {}
  const toggles=[];
  function toggle(){
    const b=button('',()=>{
      muted=!muted;
      try {localStorage.setItem(hideKey,muted?'1':'0');} catch {}
      updateVisibility();
    });
    toggles.push(b);
    return b;
  }
  function updateVisibility(){
    for (const b of toggles) {
      b.textContent=muted?'Show highlights':'Hide highlights';
      b.setAttribute('aria-pressed',String(muted));
    }
    if (chapter) paint();
  }
  function swatches(current,choose){
    const wrap=node('div','nb-swatches');
    wrap.setAttribute('role','group');
    wrap.setAttribute('aria-label','Highlight color');
    for(const color of colors){
      const b=button('',()=>{
        for(const el of wrap.children) el.setAttribute('aria-pressed',String(el===b));
        choose(color);
      },'nb-swatch');
      b.dataset.color=color;
      b.title=color[0].toUpperCase()+color.slice(1);
      b.setAttribute('aria-label',b.title);
      b.setAttribute('aria-pressed',String(current===color));
      wrap.append(b);
    }
    return wrap;
  }
  function edit(r){
    editor.querySelector('.nb-form')?.remove();
    const form=node('form','nb-form');
    const excerpt=node('blockquote','',r.quote);
    let color=r.color;
    excerpt.dataset.color=color;
    const row=node('div','nb-row');
    const bd=r.track==='BD Practice';
    const track=select('Exam tag',bd?['BD Practice']:tracks);
    track.value=r.track;
    track.disabled=bd;
    row.append(swatches(color,v=>{color=v;excerpt.dataset.color=v;}),track);
    const note=node('textarea');
    note.value=r.note;
    note.maxLength=4000;
    note.rows=3;
    note.placeholder='Add a reminder in your own words';
    const prompt=node('textarea');
    prompt.maxLength=500;
    prompt.rows=2;
    prompt.value=r.prompt;
    prompt.placeholder='What do you want to recall?';
    const make=node('details');
    make.open=!!r.prompt;
    make.append(node('summary','',r.prompt?'Edit flashcard':'Make a flashcard'),
      field('Question',prompt),node('p','nb-help','The passage and note form the answer. Review in QBank → Flashcards → My highlights. Clear the question to remove the card.'));
    const status=node('p','nb-help');
    status.setAttribute('role','alert');
    const actions=node('div','nb-row');
    const submit=node('button','nb-primary','Save');
    submit.type='submit';
    actions.append(submit);
    const commit=value=>{
      try {
        save(value);
        editor.close();
        if (!book.open) message(value.deleted?'Highlight removed':muted?'Saved. Highlights are hidden.':'Saved to My notebook');
      } catch(e){status.textContent=problem(e);}
    };
    if (r.id){
      const remove=button('Delete',()=>{
        if(remove.dataset.confirm) commit({id:r.id,updated:r.updated,deleted:true});
        else {remove.dataset.confirm='1';remove.textContent='Confirm delete';}
      });
      actions.append(remove);
    }
    form.append(excerpt,row,field('Personal note',note));
    if (bd) form.append(node('p','nb-help','BD Practice stays separate from exam cards and PDF exports.'));
    else form.append(make);
    form.append(status,actions);
    form.onsubmit=e=>{
      e.preventDefault();
      commit({...r,color,note:note.value.trim(),track:track.value,prompt:bd?'':prompt.value.trim()});
    };
    editor.append(form);
    editor.showModal();
    editor.scrollTop=0;
  }
  // Read chapter paths only from the app's registry, never from a note or backup.
  const search=node('input');
  search.type='search';
  search.placeholder='Find a passage, note or chapter';
  search.setAttribute('aria-label','Search notebook');
  const filters=node('details','nb-filters'), fields=node('div','nb-fields');
  const subject=select('Subject',[]), volume=select('Chapter',[]), part=select('Module',[]);
  const track=select('Exam tag',[]), color=select('Highlight color',[]), kind=select('Type',[]);
  const selectors=[subject,volume,part,track,color,kind];
  for (const s of selectors) fields.append(field(s.getAttribute('aria-label'),s));
  filters.append(node('summary','','Filters'),fields);
  const actions=node('div','nb-row'), reset=button('Reset',()=>clear()), pdf=button('Export PDF',download);
  const status=node('p','nb-help'), list=node('div','nb-list');
  status.setAttribute('role','status');
  actions.append(reset,toggle(),pdf);
  book.append(search,filters,actions,status,list);
  let directory, selection=[];
  function options(el,title,choices){
    const value=el.value;
    el.replaceChildren(new Option(title,''));
    for (const [id,name] of choices) el.add(new Option(name,id));
    el.value=[...el.options].some(o=>o.value===value)?value:'';
  }
  function clear(){
    search.value='';
    for(const s of selectors) s.value='';
    draw();
  }
  function draw(){
    if (!book.open || !directory) return;
    let notes;
    try { notes=entries(); }
    catch(e){status.textContent=problem(e);pdf.disabled=true;return;}
    const {chapters,topics}=directory;
    const used=chapters.filter(c=>notes.some(n=>n.chapter===c.id));
    options(subject,'All subjects',[...new Set(used.map(c=>c.subject))].map(s=>[s,s]));
    options(volume,'All chapters',used.filter(c=>!subject.value || subject.value===c.subject).map(c=>[c.id,c.title]));
    options(part,'All modules',volume.value?[...new Set(notes.filter(n=>n.chapter===volume.value).map(n=>n.m))]
      .sort((a,b)=>a-b).map(m=>[m,m+' · '+(topics.get(volume.value+'/'+m)||'Module '+m)]):[]);
    part.disabled=!volume.value;
    options(track,'All exam tags',[...tracks,'BD Practice'].map(t=>[t,t]));
    options(color,'All colors',colors.map(t=>[t,t[0].toUpperCase()+t.slice(1)]));
    options(kind,'Everything',[['note','With notes'],['card','Flashcards'],['shaky','Shaky cards']]);
    const text=search.value.trim().toLowerCase();
    const title=n=>topics.get(n.chapter+'/'+n.m)||'';
    const lookup=new Map(chapters.map(c=>[c.id,c]));
    selection=notes.map(n=>({...n,c:lookup.get(n.chapter),topic:title(n)})).filter(n=>
      (!subject.value || subject.value===n.c?.subject) && (!volume.value || volume.value===n.chapter) &&
      (!part.value || +part.value===n.m) && (!color.value || color.value===n.color) &&
      (!track.value || track.value===n.track || (n.track==='Both' && tracks.includes(track.value))) &&
      (!kind.value || (kind.value==='note'?n.note:kind.value==='card'?n.prompt:n.prompt && n.shaky)) &&
      [n.quote,n.note,n.prompt,n.topic,n.c?.title,n.c?.subject,n.track].join(' ').toLowerCase().includes(text)
    ).sort((a,b)=>(a.c?.order??9999)-(b.c?.order??9999) || a.m-b.m || a.start-b.start);
    const count=selection.length, cards=selection.filter(n=>n.prompt).length;
    filters.firstChild.textContent='Filters'+(selectors.some(s=>s.value)?' · Applied':'');
    status.textContent=!notes.length?'Select text in a chapter to save your first highlight.':
      !count?'No matching highlights. Try another search or reset filters.':
      count+' highlight'+(count===1?'':'s')+' · '+cards+' flashcard'+(cards===1?'':'s');
    pdf.disabled=!selection.some(n=>n.track!=='BD Practice');
    if (selection.some(n=>n.track==='BD Practice')) status.textContent+=' · BD Practice excluded from PDF';
    list.replaceChildren();
    let last='',i=0;
    function more(){
      const end=Math.min(count,i+30);
      for(;i<end;i++){
        const n=selection[i];
        if(last!==n.chapter){
          list.append(node('h3','',(n.c?.subject||'Saved chapter')+' · '+(n.c?.title||n.chapter)));
          last=n.chapter;
        }
        const item=node('article','nb-entry'), text=node('blockquote','',n.quote);
        text.dataset.color=n.color;
        item.append(node('p','nb-meta','Module '+n.m+' · '+n.track+(n.topic?' · '+n.topic:'')),text);
        if (n.note) item.append(node('p','nb-note',n.note));
        if (n.prompt) item.append(node('p','nb-help',(n.shaky?'Shaky card · ':'Flashcard · ')+n.prompt));
        const row=node('div','nb-row');
        if(n.c){
          const a=node('a','','Open passage');
          const target=new URL('../'+n.c.path,script.src);
          target.searchParams.set('annotation',n.id);
          target.hash='m'+n.m;
          a.href=target.href;
          row.append(a);
        }
        row.append(button('Edit',()=>edit(n)));
        item.append(row);
        list.append(item);
      }
      if(i<count){
        const next=button('Show more',()=>{next.remove();more();});
        list.append(next);
      }
    }
    more();
  }
  search.oninput=draw;
  for(const s of selectors) s.onchange=()=>{
    if(s===subject) volume.value='';
    if(s===subject || s===volume) part.value='';
    draw();
  };
  async function openBook(){
    if(!book.open) book.showModal();
    status.textContent='Opening notebook…';
    try {
      if (!directory){
        const graph=await dependency('graph.js','BRAIN');
        directory={chapters:graph.chapters.map((c,order)=>({...c,order,subject:graph.volumes[c.vol].subject})),
          topics:new Map(graph.modules.map(m=>[graph.chapters[m.c].id+'/'+m.m,m.title]))};
      }
      draw();
      book.scrollTop=0;
    } catch(e){status.textContent=problem(e);}
  }
  for(const b of document.querySelectorAll('[data-notebook]')) b.onclick=openBook;
  window.mbbsNotebook.open=openBook;

  // The same on-device PDF writer used by exam history. Shape text in the
  // browser so notes can include Bengali, Greek symbols and mixed scripts.
  async function download(){
    const rows=selection.filter(n=>n.track!=='BD Practice');
    if(!rows.length) return;
    pdf.disabled=true;
    try{
      const report=await dependency('analytics-export.js','mbbsReport');
      await document.fonts.ready;
      const canvas=node('canvas'),pages=[];
      canvas.width=1190;canvas.height=1684;
      const ctx=canvas.getContext('2d');
      let y;
      function page(){
        ctx.fillStyle='#fffdf8';ctx.fillRect(0,0,1190,1684);
        ctx.fillStyle='#18594e';ctx.font='bold 22px monospace';
        ctx.fillText('MED RESURRECTION    /    MY NOTEBOOK',76,76);
        ctx.fillText(String(pages.length+1),1050,76);
        y=148;
      }
      async function finish(){
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));
        pages.push(new Uint8Array(await blob.arrayBuffer()));
      }
      async function paragraph(text,font,ink,height){
        ctx.font=font;
        for(const para of text.split(/\r?\n/)){
          let line='';
          async function flush(){
            if(y>1590){await finish();page();ctx.font=font;}
            ctx.fillStyle=ink;ctx.fillText(line,76,y);line='';y+=height;
          }
          for(const word of para.split(/\s+/)){
            if(line && ctx.measureText(line+' '+word).width>1030) await flush();
            if(ctx.measureText(word).width>1030){
              for(const ch of word){if(ctx.measureText(line+ch).width>1030) await flush();line+=ch;}
            }else line+=(line?' ':'')+word;
          }
          await flush();
        }
      }
      page();
      for(const n of rows){
        if(y>1390){await finish();page();}
        await paragraph([n.c?.subject,n.c?.title||n.chapter,'Module '+n.m,n.track].join(' · '),'bold 25px Arial','#18594e',37);
        if(n.topic) await paragraph(n.topic,'22px Arial','#505753',32);
        y+=12;
        ctx.fillStyle={gold:'#cb9118',mint:'#13866f',rose:'#bf556c',blue:'#5185c4'}[n.color];
        ctx.fillRect(54,y-25,6,32);
        await paragraph(n.quote,'29px Georgia','#1d2422',43);
        if(n.note) await paragraph(n.note,'25px Arial','#334541',38);
        if(n.prompt) await paragraph('Flashcard · '+n.prompt,'italic 24px Arial','#315869',36);
        y+=44;
      }
      await finish();
      const a=node('a');
      a.href=URL.createObjectURL(report.pdf(pages));
      a.download='study-notebook.pdf';
      book.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    } catch(e){status.textContent='Could not export. '+problem(e);}
    finally {pdf.disabled=false;}
  }
  const ranges=new Map(), css=!!window.CSS?.highlights && !!window.Highlight;
  const skip='script,style,svg,canvas,button,select,textarea,input,[contenteditable=true],.ak-module,.ak-count,.read-bar,.read-cue,.read-visual,dialog,nav';
  function indexText(m){
    const nodes=[],walker=document.createTreeWalker(m,NodeFilter.SHOW_TEXT);
    let text='',last;
    for(let n=walker.nextNode();n;n=walker.nextNode()){
      if(!n.length || n.parentElement.closest(skip)) continue;
      const block=n.parentElement.closest('p,li,td,th,blockquote,h2,h3,h4,summary,dt,dd,div');
      if(last && block!==last && !/\s$/.test(text) && !/^\s/.test(n.data)) text+=' ';
      last=block;
      const start=text.length;
      text+=n.data;
      nodes.push({n,start,end:text.length});
    }
    return {text,nodes};
  }
  function locate(index,r){
    const {text,nodes}=index;
    let best=-1,score=-1,tied=false;
    for(let i=text.indexOf(r.quote);i>=0;i=text.indexOf(r.quote,i+1)){
      const rank=Number(i===r.start)+2*Number(text.slice(Math.max(0,i-r.before.length),i)===r.before)
        +2*Number(text.slice(i+r.quote.length,i+r.quote.length+r.after.length)===r.after);
      if(rank>score){score=rank;best=i;tied=false;}
      else if(rank===score) tied=true;
    }
    if(best<0 || tied) return;
    const end=best+r.quote.length;
    const a=nodes.find(n=>n.start<=best && n.end>best), b=nodes.find(n=>n.start<end && n.end>=end);
    if(!a || !b) return;
    const range=new Range();
    range.setStart(a.n,best-a.start);range.setEnd(b.n,end-b.start);
    return range;
  }
  function paint(){
    ranges.clear();
    const indexes=new Map();
    let records=[];
    try {records=entries().filter(r=>r.chapter===chapter);} catch {}
    for (const r of records){
      const m=document.getElementById('m'+r.m);
      if(!m) continue;
      if(!indexes.has(m)) indexes.set(m,indexText(m));
      const range=locate(indexes.get(m),r);
      if(range) ranges.set(r.id,{range,r});
    }
    if(css){
      for(const color of colors){
        const name='nb-'+color;
        CSS.highlights.delete(name);
        const matches=[...ranges.values()].filter(x=>x.r.color===color);
        if(!muted && matches.length) CSS.highlights.set(name,new Highlight(...matches.map(x=>x.range)));
      }
    } else overlay();
  }
  // Older WebViews draw translucent rectangles without splitting text nodes.
  let layer;
  function overlay(){
    if(!layer){layer=node('div','nb-layer');layer.setAttribute('aria-hidden','true');document.body.append(layer);}
    layer.replaceChildren();
    if(muted) return;
    for(const {range,r} of ranges.values()) for(const box of range.getClientRects()){
      if(!box.width || box.bottom<0 || box.top>innerHeight) continue;
      const el=node('i');
      el.dataset.color=r.color;
      Object.assign(el.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
      layer.append(el);
    }
  }
  function refresh(){
    if (chapter) paint();
    if (book.open) draw();
  }
  for(const name of ['hubsync:annotations','hubsync:changed','annotations:changed']) addEventListener(name,refresh);
  addEventListener('storage',e=>{
    if(!e.key || e.key===key) refresh();
    if(e.key===hideKey){muted=e.newValue==='1';updateVisibility();}
  });
  if (!chapter){updateVisibility();return;}
  const prefs=document.getElementById('reading-options');
  const row=node('div','nb-row nb-access');
  row.append(button('My notebook',()=>{prefs.close();openBook();}),toggle());
  prefs?.querySelector('.read-foot')?.before(row);
  if(prefs && !row.isConnected) prefs.append(row);
  updateVisibility();
  const palette=node('div','nb-palette');
  palette.setAttribute('role','toolbar');
  palette.setAttribute('aria-label','Selection tools');
  palette.hidden=true;
  document.body.append(palette);
  let draft,delay,floating;
  function clearActions(){
    floating?.remove();
    floating=null;
    for(const b of palette.querySelectorAll('[data-term-action]'))b.remove();
  }
  // Reading tools also work inside a chapter dialog or a revision panel,
  // where there is no stable annotation anchor. Keep one selection toolbar.
  function termActions(range,annotate){
    const text=range.toString().replace(/\s+/g,' ').trim();
    if(!text || text.length>150 || !/\p{L}/u.test(text))return;
    const parent=range.startContainer.nodeType===3?range.startContainer.parentElement:range.startContainer;
    if(!parent.closest || parent.closest('#say-term,#term-dictionary,script,style,input,textarea,select,[contenteditable=true]'))return;
    const rect=range.getBoundingClientRect();
    if(!rect.height)return;
    const actions=[];
    if(window.studyDictionary){
      const lookup=button('Look up',()=>window.studyDictionary.open(text),'nb-lookup');
      lookup.setAttribute('aria-haspopup','dialog');
      actions.push(lookup);
    }
    if(window.studyPronunciation)actions.push(window.studyPronunciation.speaker(text));
    if(!actions.length)return;
    for(const action of actions){
      action.dataset.termAction='';
      action.addEventListener('pointerdown',e=>e.preventDefault());
      action.addEventListener('click',dismiss,true);
    }
    if(annotate){cancel.before(...actions);return;}
    const bar=floating=node('div','nb-palette nb-floating');
    if(bar.showPopover)bar.popover='manual';
    bar.append(...actions);
    (parent.closest('dialog[open]')||document.body).append(bar);
    bar.showPopover?.();
    bar.style.left=Math.max(8,Math.min(innerWidth-bar.offsetWidth-8,rect.right-bar.offsetWidth/2))+'px';
    bar.style.top=Math.max(8,rect.bottom+bar.offsetHeight+16<innerHeight?rect.bottom+10:rect.top-bar.offsetHeight-10)+'px';
  }
  function dismiss(){
    clearActions();
    palette.hidden=true;
    getSelection()?.removeAllRanges();
  }
  palette.append(swatches('',color=>{
    if(!draft) return;
    try {save({...draft,color});dismiss();message(muted?'Saved. Highlights are hidden.':'Highlight saved');}
    catch(e){message(problem(e));}
  }),button('Note',()=>{if(draft){dismiss();edit(draft);}},'nb-primary'));
  const cancel=button('×',dismiss);
  cancel.setAttribute('aria-label','Dismiss annotation tools');
  palette.append(cancel);
  palette.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse') e.preventDefault();});
  function selectionChanged(){
    if(palette.matches(':focus-within')) return;
    const sel=getSelection();
    clearActions();
    if(!sel?.rangeCount || sel.isCollapsed){
      palette.hidden=true;
      return;
    }
    const range=sel.getRangeAt(0);
    const parent=n=>n.nodeType===3?n.parentElement:n;
    const first=parent(range.startContainer),last=parent(range.endContainer);
    const m=first.closest('.mod');
    if(!m || !/^m\d+$/.test(m.id) || !m.contains(last) || first.closest(skip) || last.closest(skip)){
      palette.hidden=true;
      termActions(range,false);
      return;
    }
    const {text,nodes}=indexText(m);
    function offset(n,at){
      const point=nodes.find(x=>x.n===n);
      if(point) return point.start+at;
      const edge=new Range();
      edge.setStart(n,at);edge.collapse(true);
      return nodes.find(x=>edge.comparePoint(x.n,0)>=0)?.start??text.length;
    }
    const left=offset(range.startContainer,range.startOffset);
    const raw=text.slice(left,offset(range.endContainer,range.endOffset));
    const quote=raw.trim();
    if(!quote || quote.length>4000){
      palette.hidden=true;
      if(quote.length>4000) message('Choose a passage of up to 4,000 characters.');
      return;
    }
    const start=left+raw.indexOf(quote),end=start+quote.length;
    const match=[...ranges.values()].find(({r,range})=>r.m===+m.id.slice(1) && r.quote===quote &&
      offset(range.startContainer,range.startOffset)===start);
    const local=/\[BD Practice\]|Divergent from USMLE/i;
    const bd=local.test(m.querySelector('h2')?.textContent||'') || local.test(quote) ||
      !!first.closest('.bd,#bd-practice,#p-bd,#m9-ward,[data-bd]') ||
      local.test(first.closest('aside,article,details')?.querySelector('h3,h4,strong,summary')?.textContent||'');
    draft=match?.r || {chapter,m:+m.id.slice(1),start,quote,before:text.slice(Math.max(0,start-48),start),
      after:text.slice(end,end+48),note:'',prompt:'',track:bd?'BD Practice':'Both',color:'gold'};
    const rect=range.getBoundingClientRect();
    termActions(range,true);
    palette.hidden=false;
    const w=palette.offsetWidth,h=palette.offsetHeight;
    const x=Math.max(8,Math.min(innerWidth-w-8,(rect.left+rect.right-w)/2));
    const y=rect.bottom+h+24<innerHeight ? rect.bottom+12 : rect.top>h+18?rect.top-h-12:innerHeight-h-12;
    palette.style.left=x+'px';palette.style.top=Math.max(8,Math.min(y,innerHeight-h-8))+'px';
  }
  function schedule(){
    clearTimeout(delay);
    delay=setTimeout(selectionChanged,170);
  }
  document.addEventListener('selectionchange',schedule);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && (!palette.hidden || floating)){e.preventDefault();e.stopImmediatePropagation();dismiss();}
  },true);
  document.addEventListener('click',e=>{
    if(muted || !getSelection()?.isCollapsed || !e.target.closest('.mod') || e.target.closest(skip+',a,summary,label')) return;
    for(const {range,r} of ranges.values()){
      if([...range.getClientRects()].some(rect=>e.clientX>=rect.left && e.clientX<=rect.right && e.clientY>=rect.top && e.clientY<=rect.bottom)){
        edit(r);return;
      }
    }
  });
  let frame;
  function reposition(){
    if(frame) return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      if (!css) overlay();
      if(floating)clearActions();
      if(!palette.hidden && !palette.matches(':focus-within')) palette.hidden=true;
    });
  }
  addEventListener('resize',reposition);
  addEventListener('scroll',reposition,{capture:true,passive:true});
  let repaint;
  const watch=new MutationObserver(changes=>{
    if(!ranges.size || !changes.some(c=>c.removedNodes.length && !c.target.closest?.('svg,.ak,.read-bar'))) return;
    if([...ranges.values()].some(x=>x.range.collapsed || !x.range.startContainer.isConnected)){
      clearTimeout(repaint);
      repaint=setTimeout(paint,150);
    }
  });
  for (const m of document.querySelectorAll('.mod')) watch.observe(m,{childList:true,subtree:true});
  const target=new URLSearchParams(location.search).get('annotation');
  if(target){
    const jump=async()=>{
      await document.fonts.ready;
      paint();
      const hit=ranges.get(target);
      if(!hit){message('Passage unavailable. Your saved text is still in My notebook.');return;}
      const {range}=hit;
      for(let el=range.startContainer.parentElement;el;el=el.parentElement){
        if(el.tagName==='DETAILS') el.open=true;
      }
      const box=range.getBoundingClientRect();
      if(!box.height){message('Open this module in full depth to see the passage.');return;}
      scrollBy({top:box.top-innerHeight*.34,behavior:'instant'});
      if(!css) overlay();
      if(muted) message('At your passage. Highlights are hidden.');
      else if(css){
        CSS.highlights.set('nb-target',new Highlight(range));
        setTimeout(()=>CSS.highlights.delete('nb-target'),2200);
      }
    };
    const ready=()=>setTimeout(jump,420);
    if(document.readyState==='complete') ready();else addEventListener('load',ready,{once:true});
  }
})();
