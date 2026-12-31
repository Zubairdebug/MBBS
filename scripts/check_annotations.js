// Two offline devices using the production upload/merge and a simulated account.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const key='mbbs_annotations_v1';
let remote={},version=0;
function device(role) {
  const store={hubsync_session:JSON.stringify({uid:'study',id:'stub',until:Date.now()+120000})};
  Object.defineProperties(store,{
    getItem:{value:k=>store[k]??null},
    setItem:{value:(k,v)=>store[k]=v}
  });
  const window={};
  const sandbox={window,localStorage:store,navigator:{},Event,CustomEvent,
    document:{currentScript:{dataset:{role}},addEventListener(){}},
    dispatchEvent(){},addEventListener(){},setInterval(){},
    fetch:async (url,opts)=>{
      assert(url.includes('/documents/progress/study'));
      if(opts.method==='PATCH'){
        remote=JSON.parse(JSON.parse(opts.body).fields.state.stringValue);
        version++;
      }
      return {ok:true,json:async()=>({updateTime:'v'+version,fields:{state:{stringValue:JSON.stringify(remote)}}})};
    }
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../sync.js'),'utf8'),sandbox);
  return {store,api:window.hubSync,read:()=>JSON.parse(store[key]||'{}')};
}
(async()=>{
  const a=device('hub'),b=device('hub');
  const first={updated:20,chapter:'ans_part1',m:1,quote:'A test passage',start:8,before:'',after:'more',
    note:'বাংলা',color:'mint',track:'MBBS',prompt:'Recall?',shaky:false};
  a.store[key]=JSON.stringify({nabcdef123:first});
  b.store[key]=JSON.stringify({nabcdef456:{...first,track:'USMLE'}});
  await a.api.run();await b.api.run();await a.api.run();
  assert.deepEqual(a.read(),b.read());
  assert.equal(Object.keys(a.read()).length,2);
  assert.equal(a.read().nabcdef123.note,first.note);
  a.store[key]=JSON.stringify({...a.read(),nabcdef123:{deleted:true,updated:30}});
  b.store[key]=JSON.stringify({...b.read(),nabcdef456:{...first,updated:35,shaky:true}});
  await a.api.run();await b.api.run();await a.api.run();
  assert.deepEqual(a.read(),b.read());
  assert.deepEqual(b.read().nabcdef123,{deleted:true,updated:30});
  assert.equal(a.read().nabcdef456.shaky,true);
  const chapter=device('chapter');
  await chapter.api.run();
  assert.deepEqual(chapter.read(),a.read());
  assert(!JSON.parse(a.store.hubsync_base).state[key]);
  assert.deepEqual(Object.keys(a.api.mergeAnnotations({nmalformed:{...first,color:'bad'},nabc:first})),[]);
  assert.equal(a.api.mergeAnnotations({nabcdef789:{...first,track:'BD Practice'}}).nabcdef789.prompt,'');
  console.log('Notebook sync passed. Two devices, chapter refresh, ratings, deletion and validation.');

  const places='mbbs_reading_places_v1';
  const row={updated:100,m:4,depth:'deep',top:-3320,offset:140,index:70,
    mark:'paragraph',first:'start',last:'end',section:'heading',opened:['why-0']};
  a.store[places]=JSON.stringify({ans_part1:row});
  b.store[places]=JSON.stringify({ans_part1:{...row,updated:90},path_ch01:{...row,m:5,depth:'core'}});
  await a.api.run();await b.api.run();await a.api.run();
  const synced=JSON.parse(a.store[places]);
  assert.deepEqual(synced,JSON.parse(b.store[places]));
  assert.deepEqual(synced.ans_part1,row);
  assert.equal(synced.path_ch01.depth,'core');
  assert.deepEqual(Object.keys(a.api.mergePlaces({bad:{...row,m:-1},invalid:{...row,opened:[{}]}})),[]);
  const here={ans_part1:{...row,trail:{1:3,4:2,5:8},since:0}};
  const there={ans_part1:{...row,updated:90,trail:{1:1,3:4},since:0}};
  assert.deepEqual({...a.api.mergePlaces(here,there).ans_part1.trail},{1:3,3:4,4:2});
  assert.deepEqual({...a.api.mergePlaces(there,here).ans_part1.trail},{1:3,3:4,4:2});
  const restarted={ans_part1:{...row,updated:121,trail:{1:1},since:120}};
  assert.deepEqual({...a.api.mergePlaces(here,restarted).ans_part1.trail},{1:1});
  a.store[places]=JSON.stringify({...synced,ans_part1:{updated:120,reset:true,depth:'core'}});
  await a.api.run();await b.api.run();await chapter.api.run();
  assert.equal(JSON.parse(b.store[places]).ans_part1.reset,true);
  assert.equal(JSON.parse(chapter.store[places]).ans_part1.reset,true);
  assert.equal(JSON.parse(chapter.store[places]).path_ch01.m,5);
  assert(!JSON.parse(a.store.hubsync_base).state[places]);
  console.log('Reading sync passed. Independent chapters, newest position, depth, disclosures and offline reset.');
  const review=require('../brain/card-review.js');
  const prefix='physio_ch01_shaky_',viva={id:'phy-v07',tag:'viva'},step={id:'phy-u07',tag:'us'};
  a.store.hubsync_prefixes=chapter.store.hubsync_prefixes='["mbbs","physio"]';
  const firstDevice=review.store(a.store),secondDevice=review.store(chapter.store);
  firstDevice.rate(prefix,viva,true,'recall');
  secondDevice.rate(prefix,step,true,'apply');
  await a.api.run();await chapter.api.run();await a.api.run();
  assert.deepEqual(firstDevice.flags(prefix),new Set([step.id,viva.id]));
  assert.deepEqual(firstDevice.allReasons(),secondDevice.allReasons());
  assert.equal(secondDevice.reason(prefix,viva.id),'recall');
  assert.equal(firstDevice.reason(prefix,step.id),'apply');
  firstDevice.rate(prefix,viva,false);
  secondDevice.explain(prefix,step.id,'concept');
  await a.api.run();await chapter.api.run();await a.api.run();
  assert.deepEqual(secondDevice.flags(prefix),new Set([step.id]));
  assert.deepEqual(firstDevice.allReasons(),secondDevice.allReasons());
  assert.equal(secondDevice.reason(prefix,viva.id),'');
  assert.equal(firstDevice.reason(prefix,step.id),'concept');
  console.log('Flashcard sync passed. Concurrent ratings, changed reasons and removals in an open chapter.');
})().catch(e=>{console.error(e);process.exitCode=1;});
