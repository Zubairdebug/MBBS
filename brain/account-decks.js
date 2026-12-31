/* Only this app's private Drive space. No Firebase credentials, client secret
   or persistent refresh token. Called from sync.js after explicit consent. */
((root) => {
  'use strict';
  const origin='https://www.googleapis.com';
  const files=origin+'/drive/v3/files', uploads=origin+'/upload/drive/v3/files';
  const scope='https://www.googleapis.com/auth/drive.appdata';
  const progress='study-progress-v1.json', collection='study-collection-v1.mbbs';
  const fail=code=>Object.assign(new Error(code),{code});
  const requireValue=(ok,code='DRIVE_DATA')=>{if(!ok)throw fail(code);};
  const validId=id=>typeof id==='string' && /^[\w-]{1,200}$/.test(id);
  const mime='application/octet-stream';

  function authorize(client_id,hint) {
    return new Promise((resolve,reject)=>{
      const oauth=root.google?.accounts?.oauth2;
      if (!oauth) return reject(fail('DRIVE_SETUP'));
      const client=oauth.initTokenClient({
        client_id,scope:'openid email '+scope,include_granted_scopes:false,
        ...(hint?{hint}:{}),prompt:hint?'':'select_account',
        error_callback:()=>reject(fail('CANCELLED')),
        callback:async result=>{
          try {
            requireValue(result.access_token && oauth.hasGrantedAllScopes(result,scope),'DRIVE_PERMISSION');
            const response=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{
              cache:'no-store',headers:{Authorization:'Bearer '+result.access_token}
            });
            requireValue(response.ok,'DRIVE_PERMISSION');
            const {sub,email,email_verified}=await response.json();
            requireValue(validId(sub) && email && email_verified===true,'DRIVE_PERMISSION');
            resolve({sub,email,id:result.access_token,until:Date.now()+(Number(result.expires_in)-60)*1000});
          } catch (error) {reject(error);}
        }
      });
      client.requestAccessToken();
    });
  }

  function client(uid,check,token) {
    async function request(url,options={},allowed=[]) {
      check();
      const headers={...options.headers,Authorization:'Bearer '+token()};
      let response;
      try {response=await fetch(url,{...options,cache:'no-store',headers});}
      catch {throw fail('OFFLINE');}
      check();
      if(response.ok || allowed.includes(response.status))return response;
      if(response.status===401)throw fail('DRIVE_EXPIRED');
      if(response.status===404)throw fail('NOT_FOUND');
      const reason=await response.json().then(data=>data.error?.errors?.[0]?.reason,()=>null);
      if(reason==='storageQuotaExceeded')throw fail('DRIVE_FULL');
      if(reason==='accessNotConfigured')throw fail('DRIVE_SETUP');
      throw fail(response.status===403?'DRIVE_PERMISSION':'DRIVE_RETRY');
    }
    async function list(name,prefix=false) {
      requireValue(/^[\w.-]+$/.test(name));
      const params=new URLSearchParams({
        spaces:'appDataFolder',q:"trashed = false and name "+(prefix?'contains':'=')+" '"+name+"'",
        fields:'nextPageToken,files(id,name,size,createdTime,appProperties)',pageSize:'1000'
      });
      const rows=[];
      do {
        const page=await (await request(files+'?'+params)).json();
        for(const f of page.files||[]) {
          if(prefix?!f.name.startsWith(name):f.name!==name)continue;
          requireValue(validId(f.id));
          rows.push(f);
        }
        if(!page.nextPageToken)break;
        params.set('pageToken',page.nextPageToken);
      }while(true);
      return rows.sort((a,b)=>b.createdTime.localeCompare(a.createdTime)||b.id.localeCompare(a.id));
    }
    function download(id,options) {
      requireValue(validId(id));
      return request(files+'/'+id+'?alt=media',options);
    }
    async function json(file) {
      requireValue(+file.size>0 && +file.size<32*1024*1024);
      const value=await (await download(file.id)).json();
      check();
      return value;
    }
    // Publish first, then retire only the immutable revisions read by this
    // writer. Simultaneous edits produce two heads for the next merge.
    async function publish(name,data,previous,appProperties={}) {
      const boundary='mbbs-'+crypto.randomUUID();
      const part='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n';
      const body=new Blob([part,JSON.stringify({name,parents:['appDataFolder'],appProperties}),
        '\r\n'+part,JSON.stringify(data),'\r\n--'+boundary+'--']);
      const result=await request(uploads+'?uploadType=multipart&fields=id',{
        method:'POST',body,headers:{'Content-Type':'multipart/related; boundary='+boundary}
      });
      const saved=await result.json();
      requireValue(validId(saved.id));
      for(const old of previous) {
        requireValue(validId(old.id) && old.name===name && old.id!==saved.id);
        await request(files+'/'+old.id,{method:'DELETE'},[404]);
      }
    }
    async function pull(combine) {
      const rows=await list(progress);
      let state={};
      for (const row of rows) {
        const copy=await json(row);
        requireValue(copy?.version===1 && copy.state && typeof copy.state==='object' &&
          !Array.isArray(copy.state) && Object.values(copy.state).every(v=>typeof v==='string'));
        state=combine({},state,copy.state);
      }
      return {at:rows.length?rows:null,state};
    }
    async function push(at,state) {
      await publish(progress,{version:1,state},at||[]);
      return true;
    }
    // Exam sync keeps the existing separate opt-in and snapshot winner rules.
    const examName=run=>{
      requireValue(validId(run));
      return 'study-exam-'+run+'.json';
    };
    function examIndex(rows) {
      const index=new Map();
      for (const row of rows) {
        const run=/^study-exam-([\w-]+)\.json$/.exec(row.name)?.[1];
        if(!run)continue;
        const meta=index.get(run)||{at:[]};
        meta.at.push(row);
        meta.rev=meta.at.length===1?row.appProperties?.rev:'';
        index.set(run,meta);
      }
      return index;
    }
    const exams={
      uid,
      async list(){return examIndex(await list('study-exam-',true));},
      async revision(run){return examIndex(await list(examName(run))).get(run);},
      async get(run) {
        const rows=await list(examName(run));
        if(!rows.length)throw fail('NOT_FOUND');
        let winner;
        for (const row of rows) {
          const attempt=await json(row);
          requireValue(attempt?.run===run && root.mbbsExams.valid(attempt));
          winner=root.mbbsExams.newest(winner,attempt);
        }
        return winner;
      },
      async put(run,b,at=[]) {
        await publish(examName(run),b,at,{rev:b.rev});
      }
    };

    async function latest() {
      const [item]=await list(collection);
      if(!item)return null;
      const size=Number(item.size), built=item.appProperties?.built;
      requireValue(Number.isSafeInteger(size) && size>=22 && typeof built==='string' && !!built);
      return {id:item.id,size,built,uid};
    }
    // The ZIP directory gives exact byte ranges. Never fetch the whole file
    // into a phone's memory, even if a proxy ignores Range.
    async function range(file,start,end) {
      requireValue(file.uid===uid && Number.isSafeInteger(start) && Number.isSafeInteger(end) &&
        start>=0 && start<end && end<=file.size && end-start<=128*1024*1024);
      const r=await download(file.id,{headers:{Range:'bytes='+start+'-'+(end-1)}});
      if(r.status!==206) {
        await r.body?.cancel();
        throw fail('DRIVE_RANGE');
      }
      const bytes=await r.arrayBuffer();
      check();
      requireValue(bytes.byteLength===end-start);
      return bytes;
    }
    function archive(file) {
      return {size:file.size,drive:file,slice:(start,end)=>({
        arrayBuffer:()=>range(file,start,end),
        stream:()=>new ReadableStream({
          async start(controller) {
            controller.enqueue(new Uint8Array(await range(file,start,end)));
            controller.close();
          }
        })
      })};
    }
    async function upload(file,built,notify) {
      const total=file.size, key='hubsync_drive_upload';
      const tag=JSON.stringify([uid,built,total,file.lastModified||0]);
      const saved=JSON.parse(sessionStorage.getItem(key)||'null');
      let url=saved?.tag===tag?saved.url:null, sent=0;
      const safe=()=>requireValue(typeof url==='string' && url.startsWith(uploads+'?') &&
        new URL(url).searchParams.has('upload_id'));
      const received=r=>{
        const m=/^bytes=0-(\d+)$/.exec(r.headers.get('Range'));
        return m?Number(m[1])+1:0;
      };
      const finish=async r=>{
        const f=await r.json();
        requireValue(validId(f.id) && +f.size===total);
        sessionStorage.removeItem(key);
        notify(total,total);
        return f.id;
      };
      if(url) {
        safe();
        const r=await request(url,{method:'PUT',headers:{'Content-Range':'bytes */'+total},body:new Blob()},[308,404,410]);
        if(r.ok)return finish(r);
        if(r.status===308)sent=received(r);
        else url=null;
      }
      if(!url) {
        const r=await request(uploads+'?uploadType=resumable&fields=id,size',{
          method:'POST',headers:{'Content-Type':'application/json','X-Upload-Content-Type':mime,
            'X-Upload-Content-Length':String(total)},
          body:JSON.stringify({name:collection,parents:['appDataFolder'],appProperties:{built}})
        });
        url=r.headers.get('Location');
        safe();
        sessionStorage.setItem(key,JSON.stringify({tag,url}));
      }
      while(sent<total) {
        notify(sent,total);
        const end=Math.min(sent+8*1024*1024,total);
        const r=await request(url,{method:'PUT',headers:{'Content-Type':mime,
          'Content-Range':'bytes '+sent+'-'+(end-1)+'/'+total},body:file.slice(sent,end)},[308]);
        if(r.ok)return finish(r);
        const next=received(r);
        requireValue(next>sent && next<=end,'DRIVE_RETRY');
        sent=next;
      }
      throw fail('DRIVE_RETRY');
    }
    return {uid,check,pull,push,exams,upload,latest,archive,range};
  }
  root.studyDrive={authorize,client};
})(globalThis);
