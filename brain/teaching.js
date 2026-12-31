/* Contextual links into the installed pack. No chapter HTML or clinical
   annotations are rewritten. Only explicit corrections leave this browser. */
(function(root) {
  'use strict';
  function rank(text, find, terms, moduleIds) {
    return rankTerms(find(text),terms,moduleIds);
  }
  function moduleMatches(topic,terms,ids) {
    const hits=topic.split('|').filter(term=>terms.has(term));
    return rankTerms(hits,terms,ids).filter(row=>row.local);
  }
  function rankTerms(hits,terms,moduleIds) {
    const rows = new Map();
    for (const term of hits) {
      const {ids,focus} = terms.get(term);
      const phrase = term.includes(' ');
      for (const id of ids) {
        const answer = focus.has(id), local = moduleIds.has(id);
        const row = rows.get(id) || {id, score:0, hits:[], local};
        row.hits.push({term,answer});
        row.score += (answer ? 6 : 0) + (phrase ? 4 : 2) + (ids.length < 25 ? 2 : 0);
        rows.set(id,row);
      }
    }
    const matches = [];
    for (const row of rows.values()) {
      const specific = row.hits.some(h => h.answer || h.term.includes(' '));
      if (!specific && !row.local && row.hits.length < 2) continue;
      if (row.local) row.score += 4;
      row.hits.sort((a,b) => b.answer-a.answer || b.term.length-a.term.length);
      matches.push(row);
    }
    return matches;
  }
  const order = (a,b) => b.score-a.score || a.id-b.id;
  // A card can support several passages. Keep its strongest explanation for
  // the combined queue, and retain every source for explicit navigation.
  function combine(sources) {
    const best = new Map();
    for (const source of sources) for (const row of source.rows) {
      if (!best.has(row.id) || row.score > best.get(row.id).score) best.set(row.id,row);
    }
    return [...best.values()].sort(order);
  }
  function correct(source, changes) {
    const rows = new Map(source.matches.map(row=>[row.id,{...row,source}]));
    for (const [id,op] of changes || []) {
      if (op === 2) rows.delete(id);
      if (op === 1) rows.set(id,{id,source,score:Infinity,hits:[],manual:true});
    }
    source.rows = [...rows.values()].sort(order);
  }
  function stats(rows, state) {
    const {cards,records,engine,fs,day,now,goal} = state;
    let due=0, fresh=0, weak=0, total=0, estimates=0;
    for (const {id} of rows) {
      const card = cards[id], record = records.get(id);
      if (!card) { fresh++; continue; }
      if (card.due <= day && (!card.at || card.at <= now)) due++;
      let low = card.lapses >= 2;
      if (record && engine) {
        const recall = fs.recall(engine,record,day);
        low ||= recall < goal || record[4] >= 8 || record[5] === 3;
        total += recall;
        estimates++;
      }
      if (low) weak++;
    }
    return {due,fresh,weak,reviewed:rows.length-fresh,recall:estimates ? Math.round(total*100/estimates) : null};
  }
  function queue(rows, state, allow, offered = new Set()) {
    const due=[], fresh=[];
    for (const {id} of rows) {
      if (offered.has(id)) continue;
      const card = state.cards[id];
      if (!card) fresh.push(id);
      else if (card.due <= state.day && (!card.at || card.at <= state.now)) due.push(id);
    }
    return due.concat(fresh).filter(allow);
  }
  const localOnly = /\[BD Practice\]|Bangladesh Clinical Practice|Divergent from USMLE/i;
  const clean = value => String(value || '').replace(/\s+/g,' ').trim();
  const titleOf = node => clean(node?.textContent);
  const short = value => value.length>68 ? value.slice(0,65)+'…' : value;
  function keyFor(value) {
    let hash=2166136261;
    for (const ch of value) hash=Math.imul(hash ^ ch.charCodeAt(0),16777619);
    return (hash>>>0).toString(36);
  }
  function collect(section,find,terms,ids,nativeReader) {
    const groups = new Map(), keys = new Map();
    function source(container,kind,node,text,label,identity=text) {
      text = clean(text);
      if (!text || localOnly.test(text)) return;
      const base = section.id+'-'+kind+'-'+keyFor(identity);
      const occurrence = keys.get(base)||0;
      keys.set(base,occurrence+1);
      const key = base+'-'+occurrence;
      const group = groups.get(container) || {container,kind,sources:[]};
      groups.set(container,group);
      group.sources.push({key,group,node,label:short(label || text),matches:rank(text,find,terms,ids)});
    }
    for (const el of section.querySelectorAll('p,table,[data-stage]')) {
      // These live models are rebuilt on navigation. Their changing readouts
      // cannot serve as stable targets for a saved link.
      if (nativeReader && el.closest('.lab,.cell-wrap')) continue;
      if (el.closest('.ak,.src,.checks,.finish,.done-row,.bd,.bd-practice,[data-bd],[data-local-practice],#bd-practice,.quiz,.exam,.sba,.flashcard,nav,dialog,form,[hidden]:not(.mod),[data-chk],.quizbox,.sba-box')) continue;
      if (el.matches('[data-stage]')) {
        // Models are available even before lazy figures have mounted. Never
        // read moving SVG coordinates or run a chapter's drawing functions.
        const name = el.dataset.stage;
        const model = typeof STAGES === 'object' && STAGES?.[name];
        const heading = clean(model?.title || model?.t || model?.[1] || el.getAttribute('aria-label') ||
          titleOf(el.querySelector('h3,h4')) || name);
        if (localOnly.test(heading)) continue;
        const options = Array.isArray(model) ? model[2] : model?.options || model?.ctrls?.flatMap?.(c=>typeof c==='string' ? [c] : c.o?.map?.(v=>v[1]) || []);
        const labels = [...(Array.isArray(options)?options:[]),...(model?.key?.map?.(v=>v[0])||[])];
        source(el,'Diagram',el,[heading,...labels].join(' '),heading,name);
        const steps = model?.steps;
        if (Array.isArray(steps)) steps.forEach((s,i)=>{
          if (typeof s==='string') source(el,'Diagram',el,s,'Step '+(i+1)+' · '+s,name+'-'+s);
        });
      } else if (el.matches('table')) {
        const container = el.closest('.tbl,.tablebox,.scroll') || el;
        if (localOnly.test(titleOf(container))) continue;
        for (const row of el.rows) {
          if (row.closest('thead,tfoot')) continue;
          const text = [...row.cells].map(titleOf).join(' · ');
          source(container,'Table',row,text,'Row · '+titleOf(row.cells[0]));
        }
      } else {
        if (el.closest('table,.tbl,.tablebox,figure,[data-stage],.cap,button,summary,.ly-h,.micro,.meta,.controls,.st-c,.stagehead')) continue;
        const text = titleOf(el);
        if (text.length<16) continue;
        source(el.closest('.ly') || el,'Passage',el,text);
      }
    }
    return [...groups.values()];
  }
  function mount(api) {
    const {chapter, pack, packStamp, fs, dailyRead, dailyWrite, legacySchedule, policy,
      stamp, today, element:el, button, signal} = api;
    const matcher = root.ankingMatcher, find = matcher.passage(pack.terms);
    const prefix = 'teach/'+packStamp()+'/'+chapter+'/';
    const modules=[], sources=new Map(), offered=new Set(), visited=new WeakSet();
    const meta = text => el('div',text,'ak-meta');
    const bar = () => el('div',undefined,'ak-row');
    const field = (tag,label) => {
      const node=el(tag);
      node.setAttribute('aria-label',label);
      return node;
    };
    const style = el('style',`
      .ak.ak-teach,.ak.ak-teach-settings {box-sizing:border-box; width:100%; max-width:68ch; min-width:0; margin:12px 0 20px; padding:0 14px; border-radius:var(--tool-panel,16px); background:var(--rd-soft,var(--glass-surface,var(--ak-bg))); scroll-margin-top:142px; grid-column:1/-1}
      .ak.ak-teach-settings {flex:1 0 100%; padding:14px; margin:0}
      .ak.ak-teach[hidden],.ak.ak-teach-settings[hidden],.recall .ak-teach,[data-recall="1"] .ak-teach,.recall .ak-teach-settings,[data-recall="1"] .ak-teach-settings {display:none!important}
      .ak.ak-teach[open] {background:var(--ak-bg); padding-bottom:14px}
      .ak.ak-teach > summary {padding:12px 0; min-height:44px; font:500 14px/1.55 Inter,system-ui,sans-serif; color:var(--ak-mark)}
      .ak.ak-teach[data-weak] > summary {color:var(--signal-caution,var(--ak-fg))}
      .ak-teach .ak-row,.ak-teach-settings .ak-row {margin:8px 0; align-items:center}
      .ak-teach .ak-meta,.ak-teach-settings .ak-meta {margin:8px 0}
      .ak-teach input,.ak-teach-settings input {width:100%; padding:10px; border-radius:var(--tool-field,10px); min-height:44px; font:inherit; background:var(--ak-bg); color:var(--ak-fg); border:1px solid var(--ak-line)}
      .ak-teach :is(input,button,select),.ak-teach-settings :is(input,button,select) {box-sizing:border-box; min-width:0; max-width:100%; font-size:16px}
      .ak-teach button,.ak-teach-settings button {min-width:44px; font-size:14px}
      .ak-teach :focus-visible,.ak-teach-settings :focus-visible {outline:3px solid var(--ak-mark);outline-offset:2px}
      .ak-teach .ak-ratings button {padding:8px 2px}
      .ak-teach .ak-reader {scroll-margin-top:140px}
      .ak-teach .ak-reader:not(:empty) {border-top:1px solid var(--ak-line); margin-top:12px}
      .ak-teach .ak-review {position:static}
      .ak-teach .ak-review > button {width:100%}
      .ak-teach .ak-ratings small {font-size:11px}
      @media(max-width:520px){.ak-teach .ak-ratings {grid-template-columns:repeat(2,minmax(0,1fr))!important}}
    `);
    document.head.append(style);
    let data, state, mode, changes, engine, revision=0, timer, best=new Map();
    const top = node => {
      node.scrollIntoView({block:'center',behavior:'instant'});
      if (!node.hasAttribute('tabindex')) {
        node.tabIndex=-1;
        node.addEventListener('blur',()=>node.removeAttribute('tabindex'),{once:true});
      }
      node.focus({preventScroll:true});
    };
    function jump(source) {
      const section=source.node.closest('.mod');
      if (section && !section.getClientRects().length) {
        const n=section.id.slice(1);
        const link=document.querySelector('[data-go="'+section.id+'"],[data-go="'+n+'"],a[href="#'+section.id+'"]');
        if (link) link.click();
        else location.hash=section.id;
      }
      for (let node=source.node.parentElement;node;node=node.parentElement) {
        if (node.matches('details')) node.open=true;
      }
      requestAnimationFrame(()=>{
        if (signal.aborted) return;
        if (source.node.hidden && source.node.matches('tr')) source.node.closest('.tbl')?.querySelector('[data-f=""]')?.click();
        top(source.node.getClientRects().length ? source.node : section);
      });
    }
    function update(key,value) {
      try {
        dailyWrite(store=>{store[key]=[stamp(store[key]),value];});
        return true;
      } catch { return false; }
    }
    function saveCard(host,id) {
      const key='mbbs_anking_decks_v1', sync=root.hubSync;
      host.replaceChildren();
      if (!sync?.mergeDecks) { host.append(meta('Deck storage unavailable. Reload the chapter to try again.')); return; }
      const select=field('select','Custom deck'), name=field('input','New deck name');
      name.maxLength=100;
      name.placeholder='New deck name';
      const decks=sync.mergeDecks(localStorage.getItem(key));
      for (const [k,[,d]] of Object.entries(decks)) if (d?.pack===packStamp()) {
        select.add(new Option([d.folder,d.name].filter(Boolean).join(' / '),k));
      }
      select.add(new Option('Create a deck',''));
      select.onchange=()=>{name.hidden=!!select.value;};
      select.onchange();
      const note=meta('');
      note.setAttribute('role','status');
      const controls=bar();
      controls.append(button('Save card',()=>{
        try {
          const rows=sync.mergeDecks(localStorage.getItem(key));
          const k=select.value || 'd/'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
          const d=select.value ? rows[k]?.[1] : {
            name:name.value.trim(),folder:'',star:false,smart:false,limit:25,exam:'',date:0,
            pack:packStamp(),add:[],remove:[],rules:[]
          };
          if (!d || d.pack!==packStamp()) { note.textContent='Deck changed. Reopen this list.'; return; }
          if (!d.name) { name.focus(); note.textContent='Enter a deck name.'; return; }
          d.add=[...new Set([...d.add,id])];
          d.remove=d.remove.filter(i=>i!==id);
          if (!sync.validDeck(d)) throw Error();
          rows[k]=[stamp(rows[k]),d];
          localStorage.setItem(key,JSON.stringify(rows));
          host.replaceChildren(meta('Saved to '+d.name));
          dispatchEvent(new Event('anking:review'));
        } catch { note.textContent='Could not save the card. Check local storage and retry.'; }
      }),button('Cancel',()=>host.replaceChildren()));
      host.append(select,name,controls,note);
      select.focus();
    }
    function editor(host,list,start=list[0]) {
      host.replaceChildren();
      const pick=field('select','Teaching passage'), query=field('input','Card text or #ID');
      for (const s of list) pick.add(new Option(s.label,s.key));
      pick.value=start.key;
      query.type='search';
      query.placeholder='Card text or #ID';
      const results=el('div'), tools=bar();
      let token=0;
      const current=()=>sources.get(pick.value);
      function reset() {
        token++;
        query.value='';
        results.replaceChildren();
        for (const [id,op] of changes.get(current().key)||[]) {
          const row=bar();
          row.append(meta((op===1?'Added':'Excluded')+' #'+id),button('Undo',()=>map(id,0)));
          results.append(row);
        }
      }
      function map(id,op) {
        const s=current();
        if (update(prefix+s.key+'/'+id,op)) {
          results.replaceChildren(meta(op?'Linked card #'+id:'Restored automatic matching for #'+id));
          results.append(button('Show corrections',reset));
        } else results.replaceChildren(meta('Update failed. Check browser storage and retry.'));
      }
      async function search(offset=0) {
        const request=++token, text=query.value.trim().toLowerCase();
        results.replaceChildren(meta('Searching this device…'));
        if (!text) { reset(); return; }
        const matches=[];
        const byId=/^#\d+$/.test(text);
        try {
          while (offset<pack.manifest.cards) {
            const cards=byId ? [await api.read('cards',+text.slice(1))] : await api.batch(offset);
            if (signal.aborted || request!==token || !host.isConnected) return;
            if (!cards.length || !cards[0]) break;
            for (const card of cards) {
              offset=card.id+1;
              if (pack.retired?.has(card.id)) continue;
              const label=clean(card.fields.Text.replace(/<[^>]*>|\{\{c\d+::|\}\}/gi,' '));
              if (byId || (label+' '+card.topic).toLowerCase().includes(text)) matches.push([card.id,label]);
              if (matches.length===12) break;
            }
            if (byId || matches.length===12) break;
          }
          results.replaceChildren();
          for (const [id,label] of matches) {
            const row=bar();
            row.append(meta('#'+id+' · '+label.slice(0,180)),button('Link card',()=>map(id,1)));
            results.append(row);
          }
          if (!matches.length) results.append(meta('No more matching cards. Try another term or reset.'));
          if (!byId && offset<pack.manifest.cards && matches.length) results.append(button('Next results',()=>search(offset)));
        } catch { results.replaceChildren(meta('Search failed. Reopen the pack to retry.')); }
      }
      pick.onchange=reset;
      query.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();search();}};
      tools.append(button('Search',()=>search()),button('Reset',reset),button('Close',()=>{token++;host.replaceChildren();}));
      host.append(meta('Link a card or undo a correction'),pick,query,tools,results);
      reset();
      query.focus();
    }
    function eligible(rows,automatic=false) {
      return queue(rows,{...state,day:today(),now:Date.now()},policy(data).allow,automatic?offered:undefined);
    }
    function play(group,rows,rated,automatic=false) {
      const ids=rated ? eligible(rows,automatic) : rows.map(r=>r.id);
      prepare(group);
      const {host,drawer}=group;
      if (!ids.length) {
        group.note.textContent='No cards ready. Future reviews and buried siblings stay scheduled. Preview any time.';
        return;
      }
      group.note.textContent='';
      const byId=new Map(rows.map(row=>[row.id,row]));
      let current=byId.get(ids[0]);
      function back() {
        api.close(host);
        jump(current.source);
      }
      drawer.open=true;
      api.show(host,ids,rated,{
        back,
        actions(box,id,revealed) {
          current=byId.get(id);
          if (rated) offered.add(id);
          const tools=bar(), extra=el('div');
          if (!rated || revealed) {
            const why=current.manual ? 'Linked by you' :
              current.hits.map(h=>'“'+h.term+'”'+(h.answer?' in answer':'')).join(' · ')+
              (current.local?' · same module':'');
            box.append(meta(why+' · '+current.source.label));
            tools.append(button('Back to explanation',back),button('Add to deck',()=>saveCard(extra,id)));
            if (!rated) tools.append(button('Remove match',()=>{
              const key=prefix+current.source.key+'/'+id;
              const prior=data[key]?.[1] || 0;
              if (!update(key,2)) { extra.replaceChildren(meta('Could not save this change.')); return; }
              api.close(host);
              const box=group.module.message;
              const target=group.drawer.hidden ? box : group.edit;
              target.replaceChildren(meta('Removed match #'+id),button('Undo',()=>{
                if (update(key,prior)) target.replaceChildren();
              }));
              top(target);
            }));
          }
          tools.append(button('Close cards',()=>{api.close(host);group.summary.focus();}));
          box.append(tools,extra);
        }
      });
      top(host);
    }
    function paint(group) {
      const {rows,drawer,summary}=group;
      const has=rows.length>0;
      drawer.hidden=mode==='hidden' || !has;
      if (drawer.hidden) {
        if (group.host) api.close(group.host);
        drawer.open=false;
        return;
      }
      const {due,fresh,weak,reviewed,recall}=stats(rows,state);
      drawer.toggleAttribute('data-weak',weak>0);
      summary.textContent='AnKing · '+group.kind+' · '+rows.length+(rows.length===1?' card':' cards')+
        (due?' · '+due+' due':'')+(weak?' · '+weak+' weak':'');
      if (!drawer.open) return;
      prepare(group);
      const {detail,tools,keywords}=group;
      detail.textContent=due+' due · '+fresh+' new · '+reviewed+' reviewed of '+rows.length+
        (recall===null?'':' · '+recall+'% estimated recall on FSRS cards');
      if (!group.dirty && tools.childNodes.length) return;
      group.dirty=false;
      tools.replaceChildren(button('Preview',()=>play(group,group.rows,false)),
        button('Review due + new',()=>play(group,group.rows,true),'ak-main'),
        button('Edit links',()=>editor(group.edit,group.sources)));
      keywords.replaceChildren();
      // Expose exact paragraph, table row and step scopes without inserting
      // clickable markup into a chapter's prose, masked text, SVG or table.
      const byTerm=new Map();
      for (const source of group.sources) {
        if (!source.rows.length) continue;
        if (group.sources.length>1) {
          const b=button(source.label,()=>play(group,source.rows,false));
          keywords.append(b);
        }
        for (const r of source.rows) for (const h of r.hits) {
          if (!byTerm.has(h.term)) byTerm.set(h.term,new Map());
          const links=byTerm.get(h.term);
          if (!links.has(r.id) || links.get(r.id).score<r.score) links.set(r.id,r);
        }
      }
      for (const [term,links] of byTerm) {
        const label=term+' · '+links.size;
        keywords.append(button(label,()=>play(group,[...links.values()].sort(order),false),'ak-term'));
      }
    }
    const observer=typeof IntersectionObserver==='function' && new IntersectionObserver(entries=>{
      for (const entry of entries) {
        const node=entry.target, g=byDrawer.get(node);
        if (mode!=='auto' || !entry.isIntersecting || visited.has(node) || node.open ||
            document.querySelector('dialog[open],.ak-reader:not(:empty)')) continue;
        visited.add(node);
        const fresh=g.rows.filter(r=>best.get(r.id)===r.source.key);
        if (fresh.length && eligible(fresh,true).length) {
          prepare(g);
          node.open=true;
          g.note.textContent='Read → Recall · Ready to test this section?';
        }
      }
    },{threshold:0.75});
    const byDrawer=new WeakMap();
    function prepare(group) {
      if (group.host) return;
      const host=el('div',undefined,'ak-reader'), detail=meta(''), tools=bar(), keywords=bar(), edit=el('div'), note=meta('');
      note.setAttribute('role','status');
      Object.assign(group,{host,detail,tools,keywords,edit,note});
      group.drawer.append(detail,tools,note,edit,keywords,host);
    }
    function create(group,module) {
      const drawer=el('details',undefined,'ak ak-teach'), summary=el('summary');
      drawer.hidden=true;
      drawer.append(summary);
      group.container.after(drawer);
      Object.assign(group,{module,drawer,summary});
      drawer.ontoggle=()=>{
        if (!drawer.open) {
          if (group.host) api.close(group.host);
        } else paint(group);
      };
      byDrawer.set(drawer,group);
      if (observer) observer.observe(drawer);
    }
    function setup(section,groups) {
      const footer=section.querySelector('.ak-module');
      const panel=el('div',undefined,'ak ak-teach-settings'), select=field('select','Inline AnKing cards');
      const edit=el('div'), message=el('div'), prompt=bar(), controls=bar(), rollup=meta('');
      const all=groups.flatMap(g=>g.sources);
      const module={groups,all,panel,select,message,prompt,rollup};
      modules.push(module);
      for (const s of all) sources.set(s.key,s);
      for (const g of groups) create(g,module);
      for (const [value,label] of Object.entries({compact:'Compact',expanded:'Expanded',auto:'Automatic',hidden:'Hidden'})) {
        select.add(new Option(label,value));
      }
      select.onchange=()=>{
        if (!update('teaching',select.value)) {
          select.value=mode;
          message.textContent='Could not save display preferences.';
        }
      };
      const toggle=button('Inline cards',()=>{
        panel.hidden=!panel.hidden;
        toggle.setAttribute('aria-expanded',String(!panel.hidden));
      });
      panel.hidden=true;
      toggle.setAttribute('aria-expanded','false');
      controls.append(button('Link a card',()=>editor(edit,all)));
      panel.append(meta('Inline AnKing cards · all chapters'),select,meta(
        'Tap a matching term in the text or open a drawer to preview. Automatic opens a suggestion as you reach a section’s end. Preview leaves the schedule unchanged. Weak marks low estimated recall, high difficulty, relearning or repeated lapses.'),
        rollup,controls,edit);
      message.setAttribute('role','status');
      footer.append(toggle,panel,message,prompt);
      module.nodes=[toggle,panel,message,prompt];
      const done=section.querySelector('[data-done]');
      done?.addEventListener('click',()=>setTimeout(()=>{
        if (signal.aborted) return;
        prompt.replaceChildren();
        if (mode==='hidden' || (done.matches('input') ? !done.checked : done.getAttribute('aria-pressed')==='false' || /^mark |^complete module/i.test(done.textContent.trim()))) return;
        const rows=combine(all), ids=eligible(rows,true);
        if (!ids.length) return;
        const first=rows.find(r=>r.id===ids[0]).source.group;
        prompt.append(button('Read → Recall · '+ids.length+' ready',()=>play(first,combine(all),true,true),'ak-main'),
          button('Dismiss',()=>prompt.replaceChildren()));
      },0),{signal});
    }
    for (const section of document.querySelectorAll('.mod[id^="m"]')) {
      const n=section.id.slice(1), topics=matcher.topics[chapter];
      if (!section.querySelector('.ak-module') || (topics && !topics[n])) continue;
      const heading=titleOf(section.querySelector('h2'));
      if (localOnly.test(heading+' '+titleOf(section.querySelector('.kicker,.marker'))) || /^(exam room|revision|recall:|practice room)/i.test(heading)) continue;
      const ids=new Set(pack.modules[chapter]?.[n]);
      const groups=collect(section,find,pack.terms,ids,api.nativeReader);
      // A plain-language lesson may use the technical term only in a closed
      // primer. Offer its actual module matches without claiming a prose hit.
      if (api.nativeReader && ids.size && topics?.[n] && !groups.some(g=>
          !g.container.closest('details,.prof') && g.sources.some(s=>s.matches.length))) {
        const matches=moduleMatches(topics[n],pack.terms,ids);
        const node=section.querySelector('h2');
        if (node && matches.length) {
          const group={container:section.querySelector('.primer') || node,kind:'Module',sources:[]};
          group.sources.push({key:section.id+'-module',group,node,label:heading,matches});
          groups.push(group);
        }
      }
      if (groups.length) setup(section,groups);
    }
    // Use a read-only range to resolve taps on prose. The existing term
    // buttons provide the same action for keyboard and assistive technology.
    const byNode=new WeakMap();
    for (const source of sources.values()) if (source.node.matches('p,tr')) byNode.set(source.node,source);
    document.addEventListener('click',event=>{
      if (!event.detail || event.defaultPrevented || mode==='hidden' || !getSelection()?.isCollapsed ||
          event.target.closest('button,a,summary,input,label,abbr,[role=button],[data-anat],[data-pin],.ak,.recall,[data-recall="1"]')) return;
      const source=byNode.get(event.target.closest('p,tr'));
      if (!source?.rows.length || !source.group.drawer.getClientRects().length) return;
      const {clientX:x,clientY:y}=event;
      const point=document.caretPositionFromPoint?.(x,y);
      const node=point?.offsetNode || document.caretRangeFromPoint?.(x,y)?.startContainer;
      if (node?.nodeType!==3 || !source.node.contains(node)) return;
      const terms=new Set(source.rows.flatMap(r=>r.hits.map(h=>h.term)));
      const range=document.createRange();
      for (const term of [...terms].sort((a,b)=>b.length-a.length)) {
        // Match whole words only. Terms originate in the normalized index.
        if (!/^[a-z0-9 ]+$/.test(term)) continue;
        const pattern=new RegExp('\\b'+term.replaceAll(' ','[\\s-]+')+'s?\\b','ig');
        for (const match of node.data.matchAll(pattern)) {
          range.setStart(node,match.index);
          range.setEnd(node,match.index+match[0].length);
          if ([...range.getClientRects()].some(r=>r.left<=x && r.right>=x && r.top<=y && r.bottom>=y)) {
            play(source.group,source.rows.filter(row=>row.hits.some(h=>h.term===term)),false);
            return;
          }
        }
      }
    },{signal});
    function paintAll(reopen) {
      for (const m of modules) {
        m.select.value=mode;
        const rows=combine(m.all), {reviewed,recall}=stats(rows,state);
        m.rollup.textContent=reviewed+' of '+rows.length+' unique cards reviewed'+
          (recall==null?'':' · '+recall+'% estimated recall on FSRS cards');
        if (mode==='hidden' || !eligibleForPrompt(m)) m.prompt.replaceChildren();
        for (const g of m.groups) {
          paint(g);
          if (reopen && !g.drawer.hidden) g.drawer.open=mode==='expanded';
        }
      }
    }
    function eligibleForPrompt(m) {
      return m.prompt.childNodes.length && eligible(combine(m.all),true).length;
    }
    let previous='';
    function refresh() {
      const token=++revision;
      data=dailyRead();
      const nextMode=data.teaching?.[1] || 'compact';
      const reopen=mode!==nextMode;
      mode=nextMode;
      const overrides=Object.entries(data).filter(([key])=>key.startsWith(prefix));
      const fingerprint=JSON.stringify(overrides);
      if (previous!==fingerprint) {
        previous=fingerprint;
        changes=new Map();
        for (const [key,[,op]] of overrides) {
          const [passage,id]=key.slice(prefix.length).split('/');
          if (pack.retired?.has(+id) || !sources.has(passage) || !op || !(+id>=0 && +id<pack.manifest.cards)) continue;
          if (!changes.has(passage)) changes.set(passage,new Map());
          changes.get(passage).set(+id,op);
        }
        for (const s of sources.values()) correct(s,changes.get(s.key));
        for (const m of modules) for (const g of m.groups) {
          g.rows=combine(g.sources);
          g.dirty=true;
        }
        best=new Map(combine([...sources.values()]).map(row=>[row.id,row.source.key]));
        api.cachePassages(best);
      }
      const records=fs.rows(data,packStamp());
      const now=Date.now();
      state={records,fs,cards:fs.overlay(legacySchedule(),records),day:today(),now,goal:fs.prefs(data)[2]/100,engine};
      paintAll(reopen);
      if (records.size) fs.scheduler(data).then(s=>{
        if (!signal.aborted && token===revision) {
          state.engine=engine=s;
          paintAll(false);
        }
      }).catch(()=>{ /* Counts remain useful without estimates. */ });
      clearTimeout(timer);
      const midnight=new Date();
      midnight.setHours(24,0,0,50);
      let wake=+midnight;
      for (const r of records.values()) if (r[2]>now) wake=Math.min(wake,r[2]+50);
      timer=setTimeout(refresh,Math.max(100,wake-now));
    }
    function follow() {
      const s=sources.get(location.hash.slice(4));
      if (location.hash.startsWith('#ak-') && s) requestAnimationFrame(()=>jump(s));
    }
    signal.addEventListener('abort',()=>{
      clearTimeout(timer);
      if (observer) observer.disconnect();
      for (const m of modules) {
        for (const node of m.nodes) node.remove();
        for (const g of m.groups) g.drawer.remove();
      }
      style.remove();
    },{once:true});
    refresh();
    follow();
    root.addEventListener('hashchange',follow,{signal});
    root.addEventListener('anking:review',refresh,{signal});
    root.addEventListener('storage',e=>{
      if (!e.key || e.key==='mbbs_anking_daily_v1' || e.key==='mbbs_anking_srs_v1') refresh();
    },{signal});
    return {locate(id) {
      const source=sources.get(best.get(id));
      return source && (()=>jump(source));
    }};
  }
  if (typeof module!=='undefined') module.exports={rank,moduleMatches,correct,combine,stats,queue};
  else root.ankingTeaching={mount};
})(globalThis);
