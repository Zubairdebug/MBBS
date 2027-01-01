/* One collection of flashcard flags. The chapter's original list remains the
   source of truth. Separate viva exam chains have their own IDs and lists. */
(function (root) {
  'use strict';
  const reasonsKey = 'mbbs_card_reasons_v1';
  const reasons = {
    recall: 'Couldn’t recall it',
    concept: 'Need to understand why',
    confuse: 'Mixed up similar topics',
    detail: 'Missed a detail',
    apply: 'Couldn’t apply it to a case'
  };
  const physio = 'physio_ch01_shaky_';
  // On their first visit these chapters clear progress from an older edition.
  // A rating made in QBank on a fresh install already belongs to edition 2.
  const editions = {
    nsaid_shaky_: ['nsaid_build_version','nsaid_app_completed','nsaid_shaky_sbas'],
    diabetes_ch08_shaky_: ['diabetes_ch08_build','diabetes_ch08_v1','diabetes_ch08_shaky_sbas','diabetes_ch08_state_v1']
  };
  const numbered = new Set(['thyroid_adrenal_ch08_shaky_', 'endo_ch08c_shaky_', 'gi_ch09a_shaky_']);
  const normal = (prefix, id) => numbered.has(prefix) && /^\d+$/.test(id) ? 'fc' + (Number(id)+1) : id;
  const reasonId = (prefix,id,personal=false) => (personal?'note/':'card/') + prefix + '/' + id;
  function track(card) {
    const label = String(card.track || card.tag || '');
    const mbbs = /viva|mbbs|bangladesh prof/i.test(label);
    const us = /^us$|USMLE|step 1/i.test(label);
    return mbbs===us ? 'both' : mbbs ? 'mbbs' : 'us';
  }
  function store(storage) {
    function read(key, fallback) {
      const raw = storage.getItem(key);
      if (raw===null) return fallback;
      const value = JSON.parse(raw);
      if (!value || typeof value!=='object' || Array.isArray(value)!==Array.isArray(fallback)) throw Error('Invalid '+key);
      return value;
    }
    const list = key => read(key,[]);
    function flags(prefix) {
      const ids = list(prefix+'cards').map(id=>normal(prefix,id));
      // Older QBank releases also saved Physiology viva cards in _cards.
      if (prefix===physio) ids.push(...list(prefix+'viva'));
      return new Set(ids);
    }
    const allReasons = () => read(reasonsKey,{});
    function reason(prefix,id,personal=false) {
      const value=allReasons()[reasonId(prefix,id,personal)];
      return Object.hasOwn(reasons,value) ? value : '';
    }
    function reasonChange(prefix,id,value,personal=false) {
      const record=allReasons(), key=reasonId(prefix,id,personal);
      if (value && !Object.hasOwn(reasons,value)) throw Error('Unknown difficulty');
      if (value) record[key]=value;
      else if (Object.hasOwn(record,key)) delete record[key];
      else return {};
      return {[reasonsKey]:record};
    }
    // Prepare the complete change before writing. A quota error must not lose
    // the old viva flag when normalising a mark made by a previous release.
    function commit(changes) {
      const before=[];
      try {
        for (const [key,v] of Object.entries(changes)) {
          const raw=storage.getItem(key), next=JSON.stringify(v);
          if (raw===next) continue;
          storage.setItem(key,next);
          before.push([key,raw]);
        }
      } catch (error) {
        for(const [key,raw] of before.reverse()){
          try{if(raw===null) storage.removeItem(key);else storage.setItem(key,raw);}catch{}
        }
        throw error;
      }
    }
    function explain(prefix,id,value,personal=false) {
      commit(reasonChange(prefix,id,value,personal));
    }
    function rate(prefix,card,shaky,why) {
      const id=card.id, changes={};
      const edition=editions[prefix];
      const build=prefix==='nsaid_shaky_'?4:2;
      if(edition && storage.getItem(edition[0])!==String(build)){
        if(edition.some(k=>![null,'[]'].includes(storage.getItem(k)))) throw Error('OLD_EDITION');
        changes[edition[0]]=build;
      }
      const key=prefix+(prefix===physio && card.tag==='viva'?'viva':'cards');
      const update=(name,add)=>{
        const values=list(name), matches=x=>normal(prefix,x)===id;
        if(!add && !values.some(matches))return;
        const next=values.filter(x=>!matches(x));
        if(add)next.push(id);
        changes[name]=next;
      };
      update(key,shaky);
      if(prefix===physio) update(prefix+(key.endsWith('viva')?'cards':'viva'),false);
      if(prefix==='ans_p1_shaky_' || prefix==='ans_p2_shaky_') update(prefix.replace(/shaky_$/,'known'),!shaky);
      if(!shaky || why!==undefined) Object.assign(changes,reasonChange(prefix,id,shaky?why:''));
      commit(changes);
    }
    return {flags,reason,allReasons,explain,rate};
  }
  function options(select,none) {
    select.replaceChildren(new Option(none,''));
    for(const [value,name] of Object.entries(reasons)) select.add(new Option(name,value));
  }
  // Older chapters own their flip state, filters and progress lists. They
  // register a refresh callback when their flashcards are first mounted.
  function refresh(keys) {
    const chapter=root.mbbsChapterCards;
    if(chapter && (!keys || keys.some(k=>k===chapter.key || k===chapter.known))) chapter.refresh();
  }
  function changed(key,id) {
    try {
      const prefix=key.slice(0,-'cards'.length), state=store(root.localStorage);
      if(!state.flags(prefix).has(id)) state.explain(prefix,id,'');
    } catch { /* Keep the chapter usable when browser storage is unavailable. */ }
    root.dispatchEvent(new Event('cards:changed'));
  }
  const api={store,options,track,reasons,reasonsKey,reasonId,changed};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else {
    root.mbbsCardReview=api;
    root.addEventListener('storage',e=>refresh(e.key ? [e.key] : null));
    root.addEventListener('hubsync:cards',e=>refresh(e.detail));
  }
})(globalThis);
