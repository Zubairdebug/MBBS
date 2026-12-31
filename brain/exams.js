/* QBank snapshots. IndexedDB keeps complete attempts outside the shared
   progress document. Never resolve old answer positions against a new bank. */
((root)=>{
  'use strict';
  const modes={timed:'Exam',tutor:'Learn',gom:'Weak-topic challenge'};
  const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  const stamp=b=>{ b.updated=Math.max(Date.now(),(b.updated||0)+1); b.rev=uid(); return b; };
  const ordinal=e=>e.answer==null?'skipped':e.answer===e.q.a?'correct':'incorrect';
  const identity=q=>JSON.stringify([q.chapter.id,q.id,q.q,q.o.map(x=>x[0]),q.a]);
  const day=time=>{
    const d=new Date(time);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  const score=entries=>Math.round(100*entries.filter(e=>ordinal(e)==='correct').length/entries.length);
  const elapsed=entries=>entries.reduce((sum,e)=>sum+(e.ms||0),0);
  const title=b=>b.name||(b.track==='mbbs'?'MBBS · ':'')+modes[b.mode]+' · '+b.entries.length+' questions';
  const label=b=>day(b.completed||b.started);
  const shortId=v=>typeof v==='string' && /^[\w-]{1,120}$/.test(v);
  const time=v=>Number.isSafeInteger(v) && v>=0 && v<8640000000000000;
  const text=(s,max=50000)=>typeof s==='string' && s.length<=max;
  function validQuestion(q) {
    const c=q?.chapter;
    return !!c && shortId(c.id) && text(c.title) && text(c.subject) &&
      text(c.href,300) && /^\.\/[\w-]+\/[\w-]+\.html#m\d+$/.test(c.href) &&
      shortId(q.id) && Number.isSafeInteger(q.m) && q.m>0 && text(q.q) && text(q.e) &&
      !/\[BD Practice\]|Bangladesh Clinical Practice \(Divergent from USMLE\)/i.test(q.q) &&
      Array.isArray(q.o) && q.o.length>=2 && q.o.length<=11 &&
      q.o.every(o=>Array.isArray(o) && o.length===2 && o.every(v=>text(v))) &&
      Number.isInteger(q.a) && q.a>=0 && q.a<q.o.length;
  }
  function valid(b) {
    if(!b || !shortId(b.run) || !shortId(b.rev) || !time(b.updated))return false;
    if(b.deleted===true)return true;
    return Object.hasOwn(modes,b.mode) && time(b.started) && typeof b.done==='boolean' &&
      (!b.done || time(b.completed)) && (b.mode==='tutor'?b.end==null:time(b.end)) &&
      text(b.name||'',100) && text(b.folder||'',80) && (!b.parent || shortId(b.parent)) &&
      Array.isArray(b.entries) && b.entries.length>0 && b.entries.length<=40 &&
      Number.isInteger(b.pos) && b.pos>=0 && b.pos<b.entries.length &&
      b.entries.every(e=>validQuestion(e?.q) && typeof e.flag==='boolean' &&
        (e.answer===null || Number.isInteger(e.answer) && e.answer>=0 && e.answer<e.q.o.length) &&
        Array.isArray(e.strikes) && e.strikes.every(i=>Number.isInteger(i)&&i>=0&&i<e.q.o.length) &&
        time(e.ms) && text(e.note||'',3000) && (e.bookmark==null||typeof e.bookmark==='boolean'));
  }
  function start(built,mode,items,parent=null) {
    const started=Date.now(), duration={timed:90000,tutor:0,gom:60000}[mode];
    const entries=items.map(({index,q})=>({index,q,answer:null,flag:false,strikes:[],ms:0}));
    return stamp({built,run:uid(),started,mode,parent,pos:0,done:false,entries,
      end:duration?started+duration*entries.length:null});
  }
  function fromSession(saved,bank){
    if(valid(saved))return saved;
    if(!saved || saved.rev || saved.built!==bank.built || !Array.isArray(saved.entries) ||
        !saved.entries.every(e=>e && Number.isInteger(e.index) && bank.items[e.index]))return null;
    const mode=Object.hasOwn(modes,saved.mode)?saved.mode:saved.end?'timed':'tutor';
    const b=stamp({...saved,mode,run:saved.run||uid(),started:Date.now(),legacy:true,
      entries:saved.entries.map(e=>({...e,q:bank.items[e.index],ms:0}))});
    if(b.done)b.completed=b.started;
    return valid(b)?b:null;
  }
  // Finished work outranks a stale autosave. Deletion is terminal. Concurrent
  // edits of the same block use the newest copy with a deterministic tie break.
  function newest(a,b){
    if(!a||!b)return a||b;
    for(const k of ['deleted','done'])if(!!a[k]!==!!b[k])return a[k]?a:b;
    if(a.updated!==b.updated)return a.updated>b.updated?a:b;
    return a.rev>b.rev?a:b;
  }
  function compare(b,prior){
    const before=new Map(prior.entries.map(e=>[identity(e.q),e]));
    const pairs=b.entries.map(e=>[e,before.get(identity(e.q))]).filter(x=>x[1]);
    if(!pairs.length)return null;
    return {count:pairs.length,now:score(pairs.map(x=>x[0])),then:score(pairs.map(x=>x[1])),
      recovered:pairs.filter(([e,old])=>ordinal(e)==='correct'&&ordinal(old)!=='correct').length};
  }
  function stats(records){
    const subjects=new Map(),chapters=new Map(),concepts=new Map(),misses=new Map(),series=[];
    function add(map,name,e,b,i){
      const item=map.get(name)||{name,correct:0,total:0};
      item.total++;
      if(ordinal(e)==='correct')item.correct++;
      else {item.run=b.run;item.pos=i;}
      map.set(name,item);
    }
    for(const {b,entries} of records.filter(x=>x.b.done).sort((a,b)=>a.b.completed-b.b.completed)){
      series.push({b,value:score(entries)});
      for(const e of entries){
        const q=e.q,c=q.chapter,i=b.entries.indexOf(e);
        add(subjects,c.subject,e,b,i);add(chapters,c.title,e,b,i);
        const topic=typeof q.topic==='string' && q.topic || root.BRAIN?.modules?.find(m=>m.m===q.m && root.BRAIN.chapters[m.c]?.id===c.id)?.title;
        add(concepts,c.title+' · '+(topic || 'Module '+q.m),e,b,i);
        if(ordinal(e)==='incorrect')add(misses,identity(q),e,b,i);
      }
    }
    const weakest=map=>[...map.values()].sort((a,b)=>a.correct/a.total-b.correct/b.total || b.total-a.total);
    return {series,subjects:weakest(subjects),chapters:weakest(chapters),
      weak:weakest(concepts).filter(x=>x.correct<x.total),repeated:weakest(misses).filter(x=>x.total>1)};
  }
  const model={modes,stamp,start,valid,fromSession,newest,ordinal,identity,score,day,elapsed,title,label,compare,stats};
  if(typeof module!=='undefined'){module.exports=model;return;}

  let opened;
  function db(){
    if(!opened)opened=new Promise((resolve,reject)=>{
      const r=indexedDB.open('MBBS_QBANK_HISTORY_V1',1);
      r.onupgradeneeded=()=>r.result.createObjectStore('attempts',{keyPath:'run'});
      r.onsuccess=()=>resolve(r.result);
      r.onerror=()=>reject(r.error);
    }).catch(err=>{opened=null;throw err;});
    return opened;
  }
  const account=()=>root.hubSync?.exams?.()?.uid || '';
  function enabled(){
    try {return !!account() && localStorage.getItem('mbbs_exam_sync_v1')===account();}
    catch {return false;}
  }
  const accessible=b=>!b.owner || b.owner===account();
  async function read(run){
    const d=await db();
    return new Promise((resolve,reject)=>{
      const s=d.transaction('attempts').objectStore('attempts');
      const r=run?s.get(run):s.getAll();
      r.onerror=()=>reject(r.error);
      r.onsuccess=()=>resolve(r.result);
    });
  }
  async function list(knownRuns){
    const rows=await read();
    // Avoid reviving deleted or inaccessible attempts from the mistake ledger.
    if(knownRuns instanceof Set)for(const row of rows)knownRuns.add(row.run);
    return rows.filter(b=>accessible(b)&&valid(b)&&!b.deleted)
      .sort((a,b)=>(b.completed||b.started)-(a.completed||a.started));
  }
  async function put(row,owner){
    const d=await db();
    return new Promise((resolve,reject)=>{
      const tx=d.transaction('attempts','readwrite'),s=tx.objectStore('attempts');
      const req=s.get(row.run);
      let winner;
      req.onsuccess=()=>{
        const old=req.result;
        if(!accessible(row) || old && !accessible(old) || owner && owner!==account()){tx.abort();return;}
        winner=newest(old,row);
        const assigned=old?.owner || owner || row.owner || '';
        if(winner!==old || old.owner!==assigned){
          winner={...winner,owner:assigned};
          s.put(winner);
        }
      };
      tx.oncomplete=()=>resolve(winner);
      tx.onabort=()=>reject(tx.error||Error('Storage or account changed.'));
    });
  }
  let timer, running, repeat=false;
  const dirty=new Set();
  function schedule(row){
    if(!enabled())return;
    dirty.add(row.run);
    if(timer && !row.done && !row.deleted)return;
    clearTimeout(timer);
    timer=setTimeout(()=>sync(true),row.deleted?0:row.done?1200:30000);
  }
  function save(b){
    const row=structuredClone(b);
    if(!valid(row))return Promise.reject(Error('Invalid exam snapshot.'));
    return put(row,enabled()?account():'').then(saved=>{
      schedule(saved);
      return saved;
    });
  }
  async function remove(b){
    return save(stamp({run:b.run,deleted:true,updated:b.updated}));
  }
  async function reconcile(cloud,changed){
    // Background autosaves only touch changed blocks. A full reconciliation
    // runs on page load, reconnect, opt-in and an explicit Sync now.
    const remote=changed?null:await cloud.list();
    const ids=changed || new Set([...remote.keys(),...(await read()).filter(accessible).map(b=>b.run)]);
    for(const run of ids){
      if(!enabled() || cloud.uid!==account())return;
      let b=await read(run);
      if(b && !accessible(b))continue;
      const meta=changed?await cloud.revision(run):remote.get(run);
      if(meta && meta.rev!==b?.rev){
        const incoming=await cloud.get(run);
        if(!valid(incoming)||incoming.run!==run)throw Error('Invalid remote attempt.');
        b=await put({...incoming,owner:cloud.uid},cloud.uid);
      }
      if(b && !b.owner)b=await put(b,cloud.uid);
      if(b && b.rev!==meta?.rev){
        if(!enabled() || cloud.uid!==account())return;
        const {owner,...payload}=b;
        await cloud.put(run,payload,meta?.at);
      }
    }
  }
  let status='';
  function report(msg){status=msg;root.dispatchEvent(new Event('exams:status'));}
  function sync(onlyChanged=false){
    if(!enabled())return Promise.resolve();
    if(running){repeat=true;return running;}
    clearTimeout(timer);timer=null;
    let changed=onlyChanged===true?new Set(dirty):null;
    dirty.clear();
    running=(async()=>{
      try{
        report('Syncing history…');
        let retries=0;
        do {
          repeat=false;
          try {await reconcile(root.hubSync.exams(),changed);}
          catch(e){
            if(['FAILED_PRECONDITION','ALREADY_EXISTS','ABORTED','NOT_FOUND'].includes(e.code)&&++retries<4)repeat=true;
            else throw e;
          }
          changed=null;
        }while(repeat&&enabled());
        report('History synced · '+new Date().toLocaleTimeString());
      }catch(e){
        report(e.code==='PERMISSION_DENIED'?'Saved locally. Exam history sync needs the updated account rules.':
          'Saved locally. Sync pending. Reconnect and try Sync now.');
      }finally{running=null;}
    })();
    return running;
  }
  function optIn(on){
    if(on&&!account())return;
    localStorage.setItem('mbbs_exam_sync_v1',on?account():'');
    report('');
    if(on)return sync();
  }
  root.addEventListener('online',()=>sync());
  root.addEventListener('pagehide',()=>{if(dirty.size)sync(true);});
  root.addEventListener('pageshow',()=>{if(enabled())sync();});
  root.addEventListener('storage',e=>{if(e.key==='hubsync_session')report('');});
  root.mbbsExams={...model,save,read,list,accessible,remove,enabled,sync,optIn,account,status:()=>status};
})(globalThis);
