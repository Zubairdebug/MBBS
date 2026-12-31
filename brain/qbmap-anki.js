// Card browser in the map inspector. Scheduling and rendering answers stay
// with anki.js, including media, keyboard shortcuts and sibling burying.
(() => {
  'use strict';
  window.qbCardBrowser=({esc,num,panel,model,current,details})=>{
    const reader=window.ankingMap, api=window.qbMapModel;
    const size=8;
    let page=0,filter='all',query='',selected=null,scope=null,stamp,cards=[],version=0;
    function linked(item) {
      const deck=model().deck;
      if(!deck)return [];
      if(!item)return deck.all;
      if(item.kind==='confusion'){
        return [...new Set(item.rows.flatMap(row=>{
          const wrong=row.mistakes.find(e=>api.clean(row.q.o[e.choice][0])===item.chosen);
          return wrong?deck.question(row,wrong.choice):[];
        }))];
      }
      return item.cards||[];
    }
    function controls(item) {
      if(!model().live)return '';
      const deck=model().deck;
      if(!deck)return '<button class="link" data-cards="scope">Connect AnKing →</button>';
      const list=linked(item);
      if(!list.length)return '<p class="mono">No linked AnKing cards here.</p>';
      const due=list.filter(c=>c.isDue).length,newCount=list.filter(c=>!c.reviewed&&!c.isDue).length;
      const n=Math.min(10,due+newCount);
      return '<div class="actions cardLinks"><button data-cards="scope">AnKing · '+num(list.length)+(list.length===1?' card':' cards')+' ↗</button>'+
        (n?'<button data-cards="auto">Review up to '+n+' →</button>':'')+'</div>'+
        '<div class="mono">'+num(due)+' due · '+num(newCount)+' new · '+num(list.filter(c=>c.reviewed).length)+' reviewed</div>';
    }
    function open(where,cardId=null) {
      page=0;filter='all';query='';selected=cardId;scope=where;stamp=model().deck?.stamp;
      render();
    }
    function status(c) {
      if(c.isDue)return 'Due now';
      if(c.mastered)return 'Mastered';
      if(!c.reviewed)return 'New';
      if(c.at)return 'Due '+new Date(c.at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
      const days=c.due-api.day(Date.now());
      return days===1?'Tomorrow':'In '+days+' days';
    }
    function render(message='') {
      const token=++version, {deck}=model(), item=current();
      if(!deck){
        const info=reader?.status();
        const waiting=info&&!info.ready&&!info.error;
        const note=info?.error||(!reader?'Reconnect and reload to open the card reader.':waiting?
          'Indexing your cards on this device…':location.protocol==='file:'?
          'Your browser may store each local HTML file separately. Open QBank and the map on the same website to share your cards and progress.':
          'Load your private AnKing .mbbs pack here. If you already use Daily Review, open this map in the same browser and on the same site.');
        panel('cards','<div class="tag">AnKing</div><h2>Connect your cards</h2><p>'+esc(note)+'</p>'+
          (waiting||!reader?'':'<button class="primary pill" data-cards="settings">AnKing pack settings</button>'));
        return;
      }
      if(deck.stamp!==stamp){
        stamp=deck.stamp;selected=null;page=0;filter='all';query='';
      }
      const row=scope&&scope!=='scope'?model().byId.get(scope):null;
      const title=row?'Question '+row.q.id:scope&&item?item.title||item.name:'All cards';
      cards=deck.find(row?deck.question(row,row.mistakes.at(-1)?.choice):linked(scope?item:null),query);
      const due=cards.filter(c=>c.isDue), fresh=cards.filter(c=>!c.reviewed&&!c.isDue),later=cards.filter(c=>c.reviewed&&!c.isDue);
      due.sort((a,b)=>a.due-b.due||(a.at||0)-(b.at||0));
      const groups={all:[...due,...later,...fresh],due,new:fresh,scheduled:later};
      groups.mistakes=groups.all.filter(c=>c.mistake);
      if(!groups[filter].length)filter='all';
      if(selected!=null&&!groups[filter].some(c=>c.id===selected))filter='all';
      const list=groups[filter], index=selected==null?-1:list.findIndex(c=>c.id===selected);
      page=index>=0?Math.floor(index/size):Math.min(page,Math.max(0,Math.ceil(list.length/size)-1));
      const slice=list.slice(page*size,(page+1)*size);
      const count=Math.min(10,list.filter(c=>c.isDue||!c.reviewed).length);
      const help=row||item?.kind==='confusion'&&scope?'Matched to the question or its answer options.':
        scope&&item?.sides?'Matched by term. Only recall of a cloze target strengthens that end of the link.':
        scope?'Linked by the chapter matcher. A card can appear in more than one module.':'Includes cards outside the current exam filter and cards without a module.';
      let html='<div class="tag">AnKing · '+num(cards.length)+(cards.length===1?' card':' cards')+'</div><h2>'+esc(title)+'</h2>'+
        (message?'<p class="good" role="status">'+esc(message)+'</p>':'')+
        '<p class="mono">'+help+'</p>'+
        (!deck.indexed?'<p>Module matching is unavailable. Reload to rebuild the index.</p>':'')+
        '<div class="actions">'+(scope?'<button data-cards="return">← Back to map item</button><button data-cards="all">All cards</button>':'')+
        '<a href="./qbank.html#anking">Study AnKing →</a><button data-cards="settings">Pack settings</button></div>'+
        '<form id="cardSearch" role="search"><input type="search" aria-label="Indexed term or card number" placeholder="Term or card number" value="'+esc(query)+'">'+
        '<button class="link">Find</button>'+(query?'<button class="link" type="button" data-cards="clear">Reset</button>':'')+'</form>';
      function show(markup){
        panel('cards',markup);
        details.querySelector('#cardSearch').onsubmit=e=>{
          e.preventDefault();
          query=e.target.querySelector('input').value.trim();
          selected=null;filter='all';page=0;render();
          details.querySelector('#cardSearch input').focus({preventScroll:true});
        };
      }
      if(!cards.length){
        show(html+(query?'<p>No matching cards. Search an indexed term or reset the search.</p>':
          '<p>No matching cards. Try the full deck or another module.</p>'));return;
      }
      html+='<select aria-label="Filter AnKing cards" id="cardFilter">'+Object.entries(groups).map(([key,g])=>
        '<option value="'+key+'" '+(filter===key?'selected ':'')+(g.length?'':'disabled')+'>'+key[0].toUpperCase()+key.slice(1)+' · '+num(g.length)+'</option>').join('')+'</select>'+
        '<div class="mono">'+num(due.length)+' due · '+num(fresh.length)+' new · '+num(later.length)+' scheduled</div>'+
        (count?'<button class="primary pill" data-cards="start">Review up to '+count+' →</button><p class="mono">'+
          (filter==='all'?'Due first, then new. ':'')+'Related clozes follow your sibling settings.</p>':
          '<p>Nothing due in this selection. Preview a card or choose to review it early.</p>');
      const selectedCard=list[index];
      if(selectedCard){
        const mapped=selectedCard.modules.map(k=>model().modules.get(k)).filter(Boolean);
        html+='<div class="picked"><b>Card '+(selected+1)+' · '+esc(status(selectedCard))+'</b>'+
          (selectedCard.reviewed?'<div class="mono">'+(selectedCard.fsrs?'FSRS':'Classic')+' · '+(selectedCard.learning?'Learning':selectedCard.interval+' day interval')+'</div>':'')+
          '<p data-front="'+selected+'">Loading…</p><div class="actions"><button data-cards="preview">Preview</button>'+
          '<button data-cards="single">'+(selectedCard.reviewed&&!selectedCard.isDue?'Review early':'Review card')+' →</button></div>'+
          (mapped.length?'<div class="actions">'+mapped.map(m=>'<button data-id="'+esc(m.id)+'">'+esc(m.short)+' ↗</button>').join('')+'</div>':
          '<div class="mono">No linked module matches this exam filter.</div>')+'</div>';
      }
      html+='<div class="line cardPages"><button data-cards="prev" '+(!page?'disabled':'')+'>← Prev</button><span class="mono">'+
        num(page*size+1)+'–'+num(page*size+slice.length)+' / '+num(list.length)+'</span><button data-cards="next" '+
        ((page+1)*size>=list.length?'disabled':'')+'>Next →</button></div>';
      for(const c of slice){
        html+='<button class="cardRow" data-card="'+c.id+'" aria-pressed="'+(c.id===selected)+'"><span class="mono '+
          (c.isDue?'accent':c.credit?'good':'')+'">◇ '+(c.id+1)+' · '+esc(status(c))+'</span><span data-front="'+c.id+'">Loading…</span></button>';
      }
      show(html);
      const picked=details.querySelector('.picked');
      if(picked&&!message&&picked.getBoundingClientRect().bottom>details.getBoundingClientRect().bottom){
        details.scrollTop=picked.getBoundingClientRect().top-details.getBoundingClientRect().top-12;
      }
      details.querySelector('#cardFilter').onchange=e=>{
        filter=e.target.value;selected=null;page=0;render();
        details.querySelector('#cardFilter').focus({preventScroll:true});
      };
      const fill=fronts=>{
        if(token!==version||!details.querySelector('#cardFilter'))return;
        slice.forEach((c,i)=>details.querySelectorAll('[data-front="'+c.id+'"]').forEach(el=>{
          el.textContent=fronts[i]||'Preview to see the card.';
        }));
      };
      reader.fronts(stamp,slice.map(c=>c.id)).then(fill,()=>fill([]));
    }
    function action(button) {
      if(button.dataset.card!=null){
        const id=Number(button.dataset.card);
        selected=selected===id?null:id;render();
        details.querySelector('[data-cards="preview"]')?.focus({preventScroll:true});
        return;
      }
      const key=button.dataset.cards;
      switch(key){
        case 'scope':open('scope');break;
        case 'question':open(button.dataset.question);break;
        case 'all':open(null);break;
        case 'clear':query='';selected=null;filter='all';page=0;render();break;
        case 'auto':reader.open(model().deck.stamp,linked(current()).map(c=>c.id),'auto');break;
        case 'settings':reader.settings();break;
        case 'prev':case 'next':page+=key==='next'?1:-1;selected=null;render();break;
        case 'single':case 'preview':reader.open(stamp,[selected],key);break;
        case 'start':reader.open(stamp,cards.filter(c=>filter!=='mistakes'||c.mistake).map(c=>c.id),
          ['all','mistakes'].includes(filter)?'auto':filter);break;
      }
    }
    return {controls,open,render,action};
  };
})();
