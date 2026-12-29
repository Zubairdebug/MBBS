// Search is separate from map sentences. Keep table rows, unlinked paragraphs
// and examination material even when they contain no named map entities.
'use strict';
const {literal}=require('./literal.js');
module.exports=function buildSearch(books,graph,decode) {
  const chapters=[], rows=[], seen=new Set();
  const local=/\[BD Practice\]|Divergent from USMLE/i;
  function clean(text) {
    return decode(String(text).replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();
  }
  function prose(x){
    if (typeof x==='string') return clean(x);
    if (!x || typeof x!=='object') return '';
    if (Array.isArray(x)) return x.map(prose).filter(Boolean).join(' · ');
    if(x.o && Number.isInteger(x.a)) return [x.q,prose(x.o[x.a]),x.w].map(prose).filter(Boolean).join(' ');
    return Object.entries(x).filter(([k])=>!['id','g','tag','src','k'].includes(k))
      .map(([,v])=>prose(v)).filter(Boolean).join(' ');
  }
  for(const {c,source,sentences,modules} of books){
    const topics=Object.fromEntries(modules.map(m=>[m.m,m.title]));
    const i=chapters.push({id:c.id,title:c.title,subject:c.subject,path:c.path,short:c.short,code:c.code,topics})-1;
    const add=(kind,m,anchor,title,body='',track='Both')=>{
      if(!topics[m]) m=0;
      if(!title || title.length<2) return;
      if(local.test([topics[m],title,body].join(' '))) track='BD Practice';
      const key=[i,m,kind,title,body].join('|');
      if(seen.has(key))return;
      seen.add(key);
      rows.push([i,m,kind,anchor||'',title,body,track]);
    };
    for(const m of modules) add('Modules',m.m,m.anchor,m.title);
    for(const s of sentences){
      if(s.outside || !s.text || /^\W*\d+\W*$/.test(s.text)) continue;
      add(s.row?'Tables':'Textbook',s.module.m,s.anchor,s.text);
    }
    const cards=new Map((literal(source,'CARDS')||literal(source,'cards')||[]).map(r=>[r.id,r]));
    const banks={VIVA:'Viva',VIVA2:'Viva',ORAL:'Viva',WRITE:'Written',writePrompts:'Written',SAQ:'Written',
      RXC:'OSPE',RX:'OSPE',SPOT:'OSPE'};
    for (const [name,kind] of Object.entries(banks)){
      // Early renal chapters use a small VQ constructor inside VIVA.
      const items=literal(name==='VIVA' && source.includes('const VQ=') ?
        source.replace(/\bVQ\(/g,'((q,w,...o)=>({q,o,a:0,w}))(') : source,name);
      if(!Array.isArray(items)) continue;
      for (const x of items) {
        if (!x || typeof x!=='object') continue;
        let title,body;
        if(Array.isArray(x)){
          title=prose(name==='SPOT'?x[3]:x[0]);
          body=prose(name==='SPOT'?x.slice(4):x.slice(1));
        } else if(kind==='Viva'){
          title=clean(x.q || x.st || x.t || '');
          body=prose(x.s || (x.steps||[]).map(id=>{const r=cards.get(id);return r && [r.q||r.f,r.a||r.b];}));
          if(x.t && x.st && !['bd','Prof Viva'].includes(x.t)) title=clean(x.t)+' · '+title;
        } else if(kind==='Written'){
          title=clean(x.q || x.t || x.n || '');
          body=prose(x.r || x.a || x.c);
        } else {
          title=clean(x.t || x.p || '');
          body=prose([x.p,x.l,x.plan,x.order,x.monitor,x.w,x.c,x.note]);
        }
        const bd=local.test(JSON.stringify(x));
        add(kind,typeof x.m==='number'?x.m:0,'',title,body,bd?'BD Practice':'MBBS');
      }
    }
    if(c.subject==='Pathology' && !literal(source,'SPOT')){
      for(const values of Object.values(literal(source,'LES')||{})){
        if(Array.isArray(values)) add('OSPE',0,'',prose(values[0]),prose(values.slice(1)),'MBBS');
      }
    }
  }
  const terms=graph.names.map(([name,,def,,,,also])=>[name,also,def]);
  const dictionary=require('./build-dictionary.js')(books,graph,decode);
  return {chapters,rows,terms,dictionary};
};
