// Reuse authored glossary and decoder material. Keep the source chapter on
// every entry, including abbreviations that have several different meanings.
'use strict';
const {literal}=require('./literal.js');
module.exports=function dictionary(books,graph,decode){
  const gloss=[],forms=[],clues=[],pairs=[],sources=[],skip=[],excluded=[];
  const clean=v=>typeof v==='string'?decode(v.replace(/<\/?[a-z][^>]*>/gi,''))
    .replace(/\*\*/g,'').replace(/\s+/g,' ').trim():'';
  const local=/\b(?:BD practice|Bangladesh|DGHS|BDNF|BADAS|NTP|icddr,b|DGDA)\b|Divergent from USMLE/i;
  for(const [i,{c,source,modules,glossary}] of books.entries()){
    const read=name=>literal(source,name);
    const keep=(list,...values)=>{
      const fields=values.map(clean);
      if(fields[0] && fields[1] && !fields.some(x=>local.test(x)))list.push([i,...fields]);
    };
    const decoder=read('DECODER')||[];
    const roots=new Set(decoder.filter(row=>row[0]==='Roots').map(row=>row[1]));
    for(const [term,def,hint] of glossary){
      if(roots.has(term) && def.includes(' · ')){
        const [word,...meaning]=def.split(' · ');
        keep(gloss,term,meaning.join(' · '),word);
      }else keep(gloss,term,def,hint);
    }
    for(const [term,long] of Object.entries({...read('fullForms'),...read('ABBR')}))keep(forms,term,long);
    for(const [term,root,meaning] of read('ROOTS')||[])keep(gloss,term,meaning,root);
    // Label, explanation, examples, source. Never treat decoder regexes
    // as examples, or infer a drug's identity from a spelling pattern.
    for(const [a,b,d,e] of decoder){
      if(c.id==='path_ch04')continue; // its entries point back to GLOSS
      if(c.id==='thyroid_adrenal_ch08'){
        if(a!=='Mnemonic')keep(clues,b,e,d);
      }else if(['endo_ch08c','gi_pharma'].includes(c.id))keep(clues,a,d,b);
      else keep(clues,a,b);
    }
    for(const [a,b,d,e] of read('STEMS')||[]){
      if(c.id==='nsaid')keep(clues,b,d,e);
      else keep(clues,b,e,d);
    }
    for(const [stem,names,desc,ref] of read('codes')||[]){
      if(stem.startsWith('-'))keep(clues,stem,desc,names,ref);
    }
    for(const [word,desc] of read('WORDS')||[])keep(clues,word,desc);
    if(c.id==='cns_part1'){
      for(const group of read('OLD').NAME_DECODER_GROUPS){
        if(!['Sedatives','Opioids'].includes(group.cat))continue;
        for(const {stem,root,example} of group.items)keep(clues,stem,root,example);
      }
    }
    const pf=read('PF')||{};
    for(const pair of read('TWINS')||[]){
      const names=Array.isArray(pair)?pair[2]:[pair.a,pair.b];
      if(Array.isArray(names))keep(pairs,...names.map(n=>pf[n]?.[0]||n));
    }
    const drugs=read('DRUGS')||[];
    for(const [a,b,d] of read('pairs')||[]){
      if(Number.isInteger(b))keep(pairs,drugs[b]?.[1],drugs[d]?.[1]);
      else keep(pairs,a,b);
    }
    const refs={},localSections=[];
    for(const m of modules){
      if(m.skip || local.test(m.title))continue;
      for(const [anchor,values] of m.references||[]){
        const tags=[...values];
        if(tags.some(x=>local.test(x)))localSections.push(anchor);
        else if(tags.length)refs[anchor]=tags;
      }
    }
    sources.push(refs);
    excluded.push(localSections);
    skip.push(modules.filter(m=>m.skip||local.test(m.title)).map(m=>m.m));
  }
  // A graph link is co-occurrence only. Reserve "compare" for chapter pairs.
  const related=graph.names.map(()=>[]);
  for(const [a,b] of [...graph.links].sort((x,y)=>y[2]-x[2])){
    if(related[a].length<5)related[a].push(b);
    if(related[b].length<5)related[b].push(a);
  }
  return {gloss,forms,clues,pairs,sources,skip,excluded,related};
};
