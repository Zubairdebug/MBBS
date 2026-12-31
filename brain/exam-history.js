/* Permanent QBank history. Review uses the same question, explanation,
   chapter and AnKing views as the live examination. */
(() => {
  'use strict';
  const X=window.mbbsExams;
  const el=(tag,text,cls)=>{
    const n=document.createElement(tag);
    if(text!=null)n.textContent=text;
    if(cls)n.className=cls;
    return n;
  };
  const div=(cls,...nodes)=>{const box=el('div',null,cls);box.append(...nodes);return box;};
  const row=(...nodes)=>div('eh-row',...nodes);
  const note=s=>el('p',s,'eh-note');
  const btn=(text,action,cls)=>{
    const b=el('button',text,cls);b.type='button';b.onclick=action;return b;
  };
  const details=(label,...children)=>{
    const d=el('details');d.append(el('summary',label),...children);return d;
  };
  const field=(type,label,value='')=>{
    const n=el('input');
    n.type=type;n.placeholder=label;n.value=value;n.setAttribute('aria-label',label);
    return n;
  };
  const select=(label,items)=>{
    const s=el('select');s.setAttribute('aria-label',label);
    for(const [id,name] of items)s.add(new Option(name,id));
    return s;
  };
  const seconds=e=>e.ms>0 && e.ms<1000?'<1':Math.round(e.ms/1000);
  const blocks=n=>n+(n===1?' block':' blocks');
  const duration=entries=>{
    const n=Math.round(X.elapsed(entries)/1000);
    return Math.floor(n/60)+'m '+n%60+'s';
  };
  const date=b=>new Date(b.completed||b.started).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
  const choices=i=>i==null?'—':String.fromCharCode(65+i);
  const plain=text=>text.replace(/<\/?(?:sub|sup|i|strong)>/gi,'');
  function download(blob,name){
    const a=el('a');
    a.href=URL.createObjectURL(blob);a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  // Draw pages locally using the hub's offline PDF writer. Browser text
  // shaping preserves non-Latin personal notes and medical symbols.
  async function pdf(records){
    const canvas=el('canvas'), pages=[];
    canvas.width=1190;canvas.height=1684;
    const ctx=canvas.getContext('2d');
    let y;
    function page(){
      ctx.fillStyle='#fcfaf5';ctx.fillRect(0,0,1190,1684);
      ctx.fillStyle='#155f58';ctx.font='bold 21px monospace';
      ctx.fillText('MED RESURRECTION    /    EXAM HISTORY',72,74);
      ctx.fillText(String(pages.length+1),1060,74);
      y=145;
    }
    async function finish(){
      const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));
      pages.push(new Uint8Array(await image.arrayBuffer()));
    }
    async function write(text,heading=false){
      const font=heading?'bold 31px Georgia':'24px Arial';
      ctx.font=font;
      let line='';
      async function flush(){
        if(y>1580){await finish();page();ctx.font=font;}
        ctx.fillStyle=heading?'#155f58':'#202522';
        ctx.fillText(line,72,y);y+=heading?48:36;line='';
      }
      for(const word of String(text).split(/\s+/)){
        if(line && ctx.measureText(line+' '+word).width>1040)await flush();
        if(ctx.measureText(word).width>1040){
          for(const ch of word){if(ctx.measureText(line+ch).width>1040)await flush();line+=ch;}
        }else line+=(line?' ':'')+word;
      }
      if(line)await flush();
    }
    page();
    for(const {b,entries} of records){
      await write(X.title(b)+' · '+X.score(entries)+'%',true);
      await write(date(b)+'   /   '+X.modes[b.mode]+'   /   '+entries.length+' questions   /   '+duration(entries)+(b.folder?'   /   '+b.folder:''));
      for(const e of entries){
        const q=e.q;
        y+=18;
        await write((b.entries.indexOf(e)+1)+'. '+plain(q.q));
        await write('Your choice '+choices(e.answer)+'   /   Key '+choices(q.a)+'   /   '+X.ordinal(e)+'   /   '+seconds(e)+'s'+(e.flag?'   /   flagged':'')+(e.bookmark?'   /   bookmarked':''));
        await write(q.chapter.title+' · Module '+q.m+' · '+plain(q.o[q.a][0]));
        if(e.note)await write('Note · '+e.note);
      }
      y+=40;
    }
    await finish();
    return window.mbbsReport.pdf(pages);
  }
  function exportsFor(records){
    const completed=records.filter(r=>r.b.done);
    const status=note('Completed attempts only. PDF includes scores and answer keys. CSV and JSON include full choices, explanations and notes.');
    status.setAttribute('role','status');
    const actions=row();
    for(const type of ['PDF','CSV','JSON']){
      const action=btn(type,async()=>{
        try{
          action.disabled=true;status.textContent='Preparing '+type+'…';
          let blob;
          if(type==='PDF')blob=await pdf(completed);
          if(type==='JSON'){
            const attempts=completed.map(({b,entries})=>{
              const {owner,...rest}=b;
              return {...rest,entries,originalCount:b.entries.length,positions:entries.map(e=>b.entries.indexOf(e)+1)};
            });
            blob=new Blob([JSON.stringify({version:1,attempts},null,2)],{type:'application/json'});
          }
          if(type==='CSV'){
            const rows=completed.flatMap(({b,entries})=>entries.map(e=>({
              attempt:b.run,parent:b.parent,name:X.title(b),folder:b.folder,mode:b.mode,completed:new Date(b.completed).toISOString(),
              score:X.score(entries),position:b.entries.indexOf(e)+1,subject:e.q.chapter.subject,chapter:e.q.chapter.title,
              module:e.q.m,question_id:e.q.id,question:e.q.q,selected:choices(e.answer),correct:choices(e.q.a),
              result:X.ordinal(e),milliseconds:e.ms,flagged:e.flag,bookmarked:!!e.bookmark,note:e.note,
              explanation:e.q.e,...Object.fromEntries(e.q.o.flatMap(([v,why],i)=>[[choices(i),v],[choices(i)+' reason',why]]))
            })));
            blob=new Blob([window.mbbsReport.csv(rows)],{type:'text/csv;charset=utf-8'});
          }
          download(blob,'Exam-history-'+X.day(Date.now())+'.'+type.toLowerCase());
          status.textContent='Prepared '+type+' for '+completed.length+' completed blocks.';
        }catch{status.textContent='Could not create this file. Narrow the dates or choose another format.';}
        finally{action.disabled=false;}
      });
      actions.append(action);
    }
    return details('Export history',status,actions);
  }

  window.examHistory=callbacks=>{
    const dialog=document.getElementById('exam-history');
    const header=div('eh-head'),heading=el('h2','Exam history');
    heading.id='eh-title';heading.tabIndex=-1;
    const back=btn('All attempts',()=>home());
    header.append(back,heading,btn('Close',()=>dialog.close()));
    const status=note(''),syncNote=note(''),body=div('eh-body');
    status.setAttribute('role','status');
    dialog.replaceChildren(header,status,body);
    let rows=[],view='list',filter={},month=X.day(Date.now()).slice(0,7);
    const lookup=run=>rows.find(b=>b.run===run);
    const problem=()=>{status.textContent='Could not update exam history. Check browser storage and try again.';};
    function reset(){filter={};month=X.day(Date.now()).slice(0,7);home();}
    function top(){
      dialog.scrollTop=0;
      heading.focus({preventScroll:true});
    }
    function study(b,pos){
      dialog.close();
      callbacks.resume(b,pos);
    }
    async function reload(id){
      rows=await X.list();
      for(let i=0;i<rows.length;i++){
        const b=rows[i];
        if(!b.done && b.end && b.end<=Date.now())rows[i]=await callbacks.expire(b);
      }
      rows=rows.filter(b=>!b.deleted).sort((a,b)=>(b.completed||b.started)-(a.completed||a.started));
      if(id && lookup(id))detail(lookup(id));
      else home();
    }
    async function open(id){
      status.textContent='Reading history…';
      if(!dialog.open)dialog.showModal();
      try{
        await reload(id);
        status.textContent='';
      }catch{
        problem();
        body.replaceChildren(btn('Retry',()=>open(id)));
      }
    }
    function syncStatus(){
      syncNote.textContent=X.enabled()?(X.status()||'History sync is on.'):'History is saved on this device.';
    }
    addEventListener('exams:status',syncStatus);
    function syncControls(){
      syncStatus();
      const account=X.account();
      if(!account){
        const link=el('a','Open study hub');link.href='./index.html';
        return details('Storage & sync',syncNote,note('Sign in on the study hub to enable history sync. Clearing site data removes local attempts.'),link);
      }
      const actions=row();
      async function act(fn){
        try{
          for(const child of actions.children)child.disabled=true;
          await fn();
          if(dialog.open)await reload();
        }catch{problem();}
        finally{for(const child of actions.children)child.disabled=false;}
      }
      const enabled=X.enabled();
      actions.append(btn(enabled?'Turn sync off':'Enable history sync',()=>act(()=>X.optIn(!enabled))));
      if(enabled)actions.append(btn('Sync now',()=>act(X.sync)));
      return details('Storage & sync',syncNote,
        note('Sync all local blocks, saved questions and notes with '+window.hubSync.user()+'. Finish a block on one device at a time. Completed attempts take priority, then the latest edit. Deleting a synced attempt removes it across devices.'),
        actions);
    }
    function home(){
      back.hidden=true;
      heading.textContent='Exam history';
      const list=div('eh-list');
      const tabs=row();
      for(const [id,name] of [['list','Attempts'],['calendar','Calendar'],['stats','Progress']]){
        const tab=btn(name,()=>{view=id;home();});
        tab.setAttribute('aria-pressed',String(view===id));tabs.append(tab);
      }
      const find=field('search','Search questions, notes and blocks',filter.find||'');
      find.oninput=()=>{filter.find=find.value;render();};
      const resetButton=btn('Reset',reset);
      const fields=div('eh-fields');
      function add(key,caption,options){
        const input=select(caption,[['',caption],...options]);
        input.value=filter[key]||'';
        input.onchange=()=>{filter[key]=input.value;render();};
        fields.append(input);
      }
      const entries=rows.flatMap(b=>b.entries);
      const options=values=>[...new Set(values)].filter(Boolean).sort().map(x=>[x,x]);
      add('mode','All modes',Object.entries(X.modes));
      add('state','All attempts',[['done','Completed'],['draft','Unfinished']]);
      add('subject','All subjects',options(entries.map(e=>e.q.chapter.subject)));
      add('chapter','All chapters',options(entries.map(e=>e.q.chapter.title)));
      add('folder','All folders',options(rows.map(b=>b.folder)));
      add('result','All questions',[['incorrect','Incorrect'],['skipped','Skipped'],['correct','Correct'],['flag','Flagged'],['bookmark','Bookmarked']]);
      for(const key of ['from','to']){
        const label=el('label',key==='from'?'From':'Through');
        const input=field('date',label.textContent,filter[key]||'');
        input.onchange=()=>{filter[key]=input.value;render();};
        label.append(input);fields.append(label);
      }
      const filters=details('Filter attempts',fields);
      filters.open=Object.keys(filter).some(k=>k!=='find' && filter[k]);
      body.replaceChildren(tabs,div('eh-search',find,resetButton),filters,list,syncControls());
      function render(){
        const needle=find.value.toLowerCase().trim();
        const records=[];
        for(const b of rows){
          const d=X.label(b);
          if(filter.from&&d<filter.from || filter.to&&d>filter.to || filter.mode&&filter.mode!==b.mode ||
             filter.folder&&filter.folder!==b.folder || filter.state&&filter.state!==(b.done?'done':'draft'))continue;
          const whole=!needle || [X.title(b),b.folder].join(' ').toLowerCase().includes(needle);
          const subset=b.entries.filter(e=>{
            const q=e.q,f=filter.result;
            if(filter.subject&&q.chapter.subject!==filter.subject || filter.chapter&&q.chapter.title!==filter.chapter)return false;
            if(f && (f==='flag'||f==='bookmark' ? !e[f] : !b.done||X.ordinal(e)!==f))return false;
            if(whole)return true;
            if(!b.done)return false;
            return [q.q,q.e,q.chapter.title,q.topic,e.note,...q.o.flat()].join(' ').toLowerCase().includes(needle);
          });
          if(subset.length)records.push({b,entries:subset});
        }
        list.replaceChildren();
        if(!records.length){
          list.append(note(rows.length?'No attempts match. Try a different date or question.':'Your blocks will appear here as you study. You can leave an unfinished block with Save & exit.'),rows.length?btn('Clear filters',reset):btn('Back to QBank',()=>dialog.close()));
          return;
        }
        const count=records.reduce((n,x)=>n+x.entries.length,0);
        list.append(note(blocks(records.length)+' · '+count+' matching '+(count===1?'question':'questions')));
        if(view==='stats')progress(list,records);
        else if(view==='calendar')calendar(list,records);
        else attempts(list,records);
        if(records.some(r=>r.b.done))list.append(exportsFor(records));
      }
      render();top();
    }
    function attempts(list,records){
      let offset=0;
      const more=btn('Show more attempts',append);
      function append(){
        more.remove();
        for(const {b,entries} of records.slice(offset,offset+20)){
          const info=div('eh-description',el('strong',X.title(b)),note([date(b),b.folder,b.parent?'Retry':'',b.expired?'Time expired':''].filter(Boolean).join(' · ')));
          const count=b.entries.filter(e=>e.answer!==null).length;
          const result=b.done?X.score(b.entries)+'%':count+'/'+b.entries.length;
          const right=div('eh-score',el('strong',result),note(b.done?duration(b.entries):'Resume'));
          const link=btn('',()=>detail(b,entries),'eh-attempt');
          if(entries.length<b.entries.length)info.append(note(entries.length+' matching questions'));
          link.append(info,right);list.append(link);
        }
        offset+=20;
        if(offset<records.length)list.append(more);
      }
      append();
    }
    function calendar(list,records){
      const grid=div('eh-calendar'),content=div('eh-list');
      const start=new Date(month+'-01T12:00:00');
      function move(n){
        start.setDate(1);start.setMonth(start.getMonth()+n);
        month=X.day(start).slice(0,7);home();
      }
      const prev=btn('←',()=>move(-1)),next=btn('→',()=>move(1));
      prev.setAttribute('aria-label','Previous month');next.setAttribute('aria-label','Next month');
      const label=start.toLocaleDateString(undefined,{month:'long',year:'numeric'});
      for(const name of ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])grid.append(el('span',name));
      for(let i=0;i<start.getDay();i++)grid.append(el('span'));
      const days=records.filter(r=>X.label(r.b).startsWith(month));
      const summary=note('Choose a study day.');
      for(let i=1;X.day(start).startsWith(month);i++,start.setDate(i)){
        const date=X.day(start);
        const group=days.filter(r=>X.label(r.b)===date);
        const cell=btn(String(i),()=>{
          grid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===cell)));
          summary.textContent=date+' · '+blocks(group.length);
          content.replaceChildren();attempts(content,group);
        });
        cell.disabled=!group.length;
        cell.setAttribute('aria-label',date+' · '+blocks(group.length));
        if(group.length)cell.append(el('small',String(group.length)));
        grid.append(cell);
      }
      list.append(row(prev,el('strong',label),next),grid,summary,content);
      if(!days.length){
        summary.textContent='No matching blocks this month.';
        content.append(btn('Jump to latest match',()=>{month=X.label(records[0].b).slice(0,7);home();}));
      }else attempts(content,days);
    }
    function progress(list,records){
      const stats=X.stats(records),series=stats.series;
      if(!series.length){list.append(note('Complete a block to see your trends.'));return;}
      const delta=series.at(-1).value-series[0].value;
      list.append(el('h3','Accuracy over time'),note(series.length<2?'Complete another block to compare scores.':
        (delta>0?'+':'')+delta+' percentage points from first to latest. Scores use matching questions. Skipped answers count as incorrect.'));
      const chart=div('eh-chart');
      for(const {b,value} of series){
        const bar=btn('',()=>detail(b),'eh-bar');
        bar.setAttribute('aria-label',date(b)+' · '+value+'%');
        const fill=el('i');fill.style.height=value+'%';
        bar.append(el('strong',value+'%'),div('eh-column',fill),el('span',X.label(b).slice(5)));
        chart.append(bar);
      }
      list.append(chart);
      requestAnimationFrame(()=>{chart.scrollLeft=chart.scrollWidth;});
      for(const [name,items] of [['Subjects',stats.subjects],['Chapters',stats.chapters],['Concepts to revisit',stats.weak],['Repeated mistakes',stats.repeated]]){
        const section=details(name+' · '+items.length);
        if(name==='Subjects')section.open=true;
        if(name==='Concepts to revisit')section.append(note('Topics with missed or skipped answers, lowest accuracy first. Open a row to review the latest miss.'));
        if(!items.length)section.append(note('No misses in this selection.'));
        for(const item of items){
          const b=lookup(item.run);
          const repeated=name==='Repeated mistakes';
          const label=repeated?plain(b.entries[item.pos].q.q):item.name;
          const line=b?btn('',()=>study(b,item.pos),'eh-line'):div('eh-line');
          const ratio=Math.round(100*item.correct/item.total);
          const value=el('strong',repeated?item.total+' misses':item.correct+'/'+item.total+' · '+ratio+'%');
          line.append(el('span',label),value);
          if(!repeated){
            const meter=el('progress');meter.max=item.total;meter.value=item.correct;
            meter.setAttribute('aria-label',label+' accuracy');line.append(meter);
          }
          section.append(line);
        }
        list.append(section);
      }
    }
    function detail(b,subset=b.entries){
      back.hidden=false;
      heading.textContent='Attempt';
      const main=div('eh-main');
      const inputs=div('eh-fields');
      const name=field('text','Block name',b.name||''),folder=field('text','Folder',b.folder||'');
      name.maxLength=100;folder.maxLength=80;
      inputs.append(name,folder,btn('Save changes',async()=>{
        try{
          const changed=await X.save(X.stamp({...b,name:name.value.trim(),folder:folder.value.trim()}));
          callbacks.updated(changed);
          await reload(changed.run);
        }catch{problem();}
      }));
      main.append(el('h3',X.title(b)),note([date(b),X.modes[b.mode],b.folder,b.expired?'Time expired':'',b.legacy?'Imported from an older tab. Earlier time was unavailable.':''].filter(Boolean).join(' · ')),
        details('Name & folder',inputs));
      if(!b.done){
        main.append(note(b.entries.filter(e=>e.answer!==null).length+' of '+b.entries.length+' answered · '+duration(b.entries)+' active'),
          note(b.end?'Timer continues until '+new Date(b.end).toLocaleString()+'.':'No time limit.'),
          btn('Resume block',()=>study(b),'primary'));
      }else{
        const wrong=b.entries.filter(e=>X.ordinal(e)!=='correct');
        const skipped=wrong.filter(e=>e.answer==null).length;
        main.append(el('div',X.score(b.entries)+'%','eh-grade'),
          note((b.entries.length-wrong.length)+' correct · '+(wrong.length-skipped)+' incorrect · '+skipped+' skipped · '+b.entries.filter(e=>e.flag).length+' flagged · '+duration(b.entries)+' active'));
        const review=btn('Review answers',()=>study(b,b.entries.indexOf(subset[0])),'primary');
        const retry=(entries,mode)=>{if(callbacks.retry(b,entries,mode))dialog.close();};
        const actions=row(review,btn('Reattempt all',()=>retry(b.entries,b.mode)));
        if(wrong.length)actions.append(btn('Retry wrong & skipped',()=>retry(wrong,'tutor')));
        main.append(actions);
        const prior=lookup(b.parent);
        if(prior?.done){
          const comparison=X.compare(b,prior);
          if(comparison)main.append(note('Same '+comparison.count+' questions · '+comparison.then+'% → '+comparison.now+'% · '+comparison.recovered+' corrected'),btn('Original attempt',()=>detail(prior)));
        }
        for(const child of rows.filter(x=>x.parent===b.run)){
          const result=child.done&&X.compare(child,b);
          main.append(btn('Retry · '+date(child)+' · '+(result?result.then+'% → '+result.now+'%':'Unfinished'),()=>detail(child)));
        }
        main.append(el('h3','Questions'),note('Open a question for choices, explanations, notes, the teaching module and related AnKing cards.'));
        if(subset.length<b.entries.length)main.append(btn('Show all questions',()=>detail(b)));
        for(const e of subset){
          const i=b.entries.indexOf(e);
          const item=btn('',()=>study(b,i),'eh-question');
          const previous=prior?.entries.find(x=>X.identity(x.q)===X.identity(e.q));
          const line=[X.ordinal(e),seconds(e)+'s',e.flag?'Flagged':'',e.bookmark?'Bookmarked':'',
            previous?'Previously '+X.ordinal(previous):''].filter(Boolean).join(' · ');
          item.append(el('strong',(i+1)+' · '+line),el('span',plain(e.q.q)),
            note('Your choice '+choices(e.answer)+' · Correct '+choices(e.q.a)+' · '+e.q.chapter.title+' / '+e.q.m));
          if(e.note)item.append(note(e.note));
          main.append(item);
        }
        main.append(exportsFor([{b,entries:b.entries}]));
      }
      const remove=btn('Delete attempt',()=>{
        const confirm=btn('Confirm deletion',async()=>{
          try{
            confirm.disabled=true;
            const deleted=await X.remove(b);
            callbacks.updated(deleted);
            await reload();
          }catch{problem();confirm.disabled=false;}
        });
        const warning=div('eh-delete',note('Permanently delete this attempt and its notes? Separate retries and AnKing progress stay intact.'),
          row(btn('Cancel',()=>{warning.replaceWith(remove);remove.focus();}),confirm));
        remove.replaceWith(warning);
        warning.querySelector('button').focus();
      });
      main.append(remove);
      body.replaceChildren(main);
      top();
    }
    return {open};
  };
})();
