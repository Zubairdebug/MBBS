// Offline Drive fixtures. No real Google endpoints or user content.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=name=>fs.readFileSync(require.resolve('../'+name),'utf8');
const server=new Map(), requests=[];
const daily='mbbs_anking_daily_v1', tokenKey='hubsync_drive_token';
let seq=0,blob,stopOnce=true;
function storage(values={}) {
  return Object.defineProperties(values,{
    getItem:{value:k=>values[k]??null},
    setItem:{value:(k,v)=>{values[k]=v;}},
    removeItem:{value:k=>{delete values[k];}}
  });
}
function reply(value,status=200,headers={}) {
  return new Response(value===null?null:JSON.stringify(value),{status,headers});
}
function add(meta,body) {
  assert.deepEqual(meta.parents,['appDataFolder']);
  const f={...meta,id:'item'+(++seq),size:String(body.size),createdTime:new Date(seq*1000).toISOString()};
  server.set(f.id,{meta:f,body});
  return reply(f);
}
let uploading;
async function driveAPI(user,url,o={}) {
  requests.push(url);
  assert.equal(o.headers.Authorization,'Bearer fixture-'+user);
  assert.equal(o.cache,'no-store');
  if(url.includes('openidconnect.'))return reply({email:user+'@example.org',sub:user,email_verified:true});
  const u=new URL(url),p=u.searchParams;
  assert.equal(u.origin,'https://www.googleapis.com');
  if(p.get('uploadType')==='multipart') {
    const raw=(await o.body.text()).split('\r\n');
    return add(JSON.parse(raw[3]),new Blob([raw[7]]));
  }
  if(p.get('uploadType')==='resumable') {
    uploading=JSON.parse(o.body);
    blob=new Blob();
    return reply(null,200,{Location:'https://www.googleapis.com/upload/drive/v3/files?upload_id=abc'});
  }
  if(p.has('upload_id')) {
    const range=o.headers['Content-Range'];
    if(!range.includes('*/')) {
      if(stopOnce && blob.size) {stopOnce=false;throw new Error('network');}
      const [,start,,total]=/bytes (\d+)-(\d+)\/(\d+)/.exec(range);
      assert.equal(+start,blob.size);
      blob=new Blob([blob,o.body]);
      if(blob.size===+total)return add(uploading,blob);
    }
    return reply(null,308,{Range:'bytes=0-'+(blob.size-1)});
  }
  if(p.has('spaces')) {
    assert.equal(p.get('spaces'),'appDataFolder');
    const prefix=p.get('q').split("'")[1];
    return reply({files:[...server.values()].map(f=>f.meta).filter(f=>f.name.startsWith(prefix))});
  }
  const id=u.pathname.split('/').pop(), f=server.get(id);
  if(!f)return reply({},404);
  if(o.method==='DELETE'){server.delete(id);return reply(null,204);}
  if(o.headers.Range) {
    const [,a,b]=/bytes=(\d+)-(\d+)/.exec(o.headers.Range);
    return new Response(f.body.slice(+a,+b+1),{status:206});
  }
  return new Response(f.body);
}
function browser(values={},direct=false,session={}) {
  const local=storage(values),tab=storage(session);
  const env={localStorage:local,sessionStorage:tab,Blob,URL,URLSearchParams,ReadableStream,Response,
    crypto,atob,Event,navigator:{},addEventListener(){},dispatchEvent(){},user:'alice',
    mbbsExams:require('../brain/exams'),
    setInterval(){},
    document:{currentScript:{dataset:{role:direct?'':'hub'}},addEventListener(){},
      getElementById:id=>direct && id==='anking'?{}:null},
    fetch:(...args)=>driveAPI(env.user,...args),
    google:{accounts:{oauth2:{
      hasGrantedAllScopes:()=>true,
      initTokenClient:opts=>({requestAccessToken(){
        assert.equal(opts.scope,'openid email https://www.googleapis.com/auth/drive.appdata');
        opts.callback({access_token:'fixture-'+env.user,expires_in:3600});
      }})
    }}},
    ankingDaily:{async drivePack(drive,remote) {
      env.library=remote;
      env.drive=drive;
      return remote?'Ready':'Empty';
    }}
  };
  env.window=env;
  vm.createContext(env);
  for(const file of ['brain/account-decks.js','sync.js'])vm.runInContext(src(file),env);
  const api=env.hubSync;
  if(!local.hubsync_session)api.start(['path','mbbs']);
  return {api,env,local,tab};
}
async function main() {
  const pc=browser({path_ch01_v1:'[1]',[daily]:'{"bookmark/pack/12":[1,1]}'});
  assert.equal((await pc.api.signInDrive()).confirmEmail,'alice@example.org');
  assert.equal(server.size,0);
  assert(!pc.local.hubsync_session);
  pc.api.cancelLink();
  await assert.rejects(pc.api.link(),{code:'SIGNED_OUT'});
  await pc.api.signInDrive();
  await pc.api.link();
  assert(!JSON.stringify(pc.local).includes('fixture-'));
  assert.equal(pc.api.profile().provider,'drive');
  assert.equal(server.size,1);
  const drive=pc.env.drive;
  const file=new Blob([new Uint8Array(8*1024*1024),'12345']);
  const upload=()=>drive.upload(file,'built',()=>{});
  await assert.rejects(upload(),{code:'OFFLINE'});
  assert.equal(await drive.latest(),null);
  const id=await upload();
  const mobile=browser({path_ch01_v1:'[2]'});
  await mobile.api.signInDrive();
  await mobile.api.link();
  assert.equal(mobile.env.library.id,id);
  assert.deepEqual(JSON.parse(mobile.local.path_ch01_v1).sort(),[1,2]);
  assert.deepEqual(JSON.parse(mobile.local[daily]),{'bookmark/pack/12':[1,1]});
  const arc=mobile.env.drive.archive(mobile.env.library);
  assert.equal(await new Response(arc.slice(file.size-4,file.size).stream()).text(),'2345');
  assert.equal((await arc.slice(1,4).arrayBuffer()).byteLength,3);
  await assert.rejects(drive.range({...mobile.env.library,uid:'bob'},0,1),{code:'DRIVE_DATA'});
  await pc.api.run();
  pc.local.path_ch01_v1='[1,2,3]';
  mobile.local.path_ch01_v1='[1,2,4]';
  await Promise.all([mobile.api.run(),pc.api.run()]);
  await pc.api.run();
  await mobile.api.run();
  for(const b of [pc,mobile])assert.deepEqual(JSON.parse(b.local.path_ch01_v1).sort(),[1,2,3,4]);
  assert.equal(server.size,2);
  const exam={run:'run1',updated:30,deleted:true,rev:'r2'};
  await pc.api.exams().put('run1',exam);
  assert.equal((await mobile.api.exams().list()).get('run1').rev,'r2');
  assert.equal((await mobile.api.exams().get('run1')).updated,30);
  // A reset on desktop wins over an offline phone's pre-reset reviews.
  // Topic changes, QBank attempts and bookmarks survive in either direction.
  const classic='mbbs_anking_srs_v1', mistakes='mbbs_anking_mistakes_v1';
  pc.local[classic]=JSON.stringify({5:{due:22000,ivl:4,reps:3,lapses:1}});
  pc.local[mistakes]=JSON.stringify({'q/ans/q1/try':[50,2,1,0],'r/pack/5':[57,2,21990,2],'s/pack/5':[58,1]});
  pc.local[daily]=JSON.stringify({...JSON.parse(pc.local[daily]),plan:[20,17,100,0,0,0],
    'd/21990/device':[17,1,0,0,1,0,0,0],session:[22,'pack',[[5,1,0]],0,0,[],0],
    'f/pack/3':[23,22000,0,2,5,2,1,4,1,3,0,0,0],topics:[25,1],'topic/ans/1':[25,1]});
  await pc.api.run();
  await mobile.api.run();
  assert.equal(JSON.parse(mobile.local[classic])[5].reps,3);
  const before={...pc.local};
  const direct=browser({...pc.local},true,{...pc.tab});
  await direct.api.run();
  assert(!direct.env.library);
  const reset=direct.api.resetAnking();
  await direct.api.run();
  mobile.local[daily]=JSON.stringify({...JSON.parse(mobile.local[daily]),'topic/ans/2':[26,1]});
  await mobile.api.run();
  await pc.api.run();
  const returning=browser(before,true,{...pc.tab});
  await returning.api.run();
  assert.equal(JSON.parse(returning.local[daily]).reset[0],reset);
  assert.deepEqual(JSON.parse(returning.local[classic]),{});
  assert.equal(JSON.parse(returning.local[daily])['topic/ans/2'][1],1);
  for (const b of [pc,mobile]) {
    const state=JSON.parse(b.local[daily]), errors=JSON.parse(b.local[mistakes]);
    assert.equal(state.reset[0],reset);
    assert(!state.session && !state['f/pack/3'] && !state['d/21990/device']);
    assert.equal(state.plan[1],17);
    assert.equal(state['bookmark/pack/12'][1],1);
    assert.equal(state['topic/ans/1'][1]+state['topic/ans/2'][1],2);
    assert.deepEqual(JSON.parse(b.local[classic]),{});
    assert(errors['q/ans/q1/try'] && errors['s/pack/5'] && !errors['r/pack/5']);
    assert.deepEqual(JSON.parse(b.local.path_ch01_v1).sort(),[1,2,3,4]);
  }
  mobile.local[classic]=JSON.stringify({5:{due:21001,ivl:1,reps:1,lapses:0}});
  await mobile.api.run();
  await pc.api.run();
  assert.equal(JSON.parse(pc.local[classic])[5].reps,1);
  mobile.tab.removeItem(tokenKey);
  await assert.rejects(mobile.api.run(),{code:'DRIVE_EXPIRED'});
  mobile.env.user='bob';
  await assert.rejects(mobile.api.signInDrive(),{code:'OTHER_OWNER'});
  mobile.env.user='alice';
  await mobile.api.signInDrive();
  assert.equal(mobile.api.error,null);
  pc.api.signOut();
  assert(!pc.tab[tokenKey]);
  await assert.rejects(drive.latest(),{code:'SIGNED_OUT'});
  const s={uid:'old',email:'alice@example.org',provider:'google',id:'x.'+btoa(JSON.stringify({
    sub:'old',email:'alice@example.org',email_verified:true,firebase:{identities:{'google.com':['alice']}}
  }))+'.x'};
  const old=browser({hubsync_session:JSON.stringify(s)});
  old.env.user='bob';
  await assert.rejects(old.api.signInDrive(),{code:'OTHER_OWNER'});
  old.env.user='alice';
  assert.equal((await old.api.signInDrive()).drive,true);
  await old.api.link();
  assert.equal(old.api.exams().uid,'old');
  assert(requests.every(url=>!url.includes('firebase') && !url.includes('firestore')));
  console.log('Drive checks passed. Consent, restore, interrupted upload, ranges, parallel edits, exams, expiry, account ownership and sign-out.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
