// Optional read-only check for an actual private collection. Never print card content.
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const matcher = require('../brain/ankimatch');
const scheduler = require('../brain/fsrs');
const file = f => fs.readFileSync(path.resolve(__dirname,'../brain',f),'utf8');
const reader=file('anki.js');
const part=(start,end)=>{
  const from=reader.indexOf(start), to=reader.indexOf(end,from+1);
  assert(from>=0 && to>from,start);
  return reader.slice(from,to);
};
const parse = vm.runInNewContext(part('function check(ok','  const DB = ')+'\nopenZip',
  {TextDecoder,DecompressionStream,Response,DataView,Uint8Array});
const studyOnly=vm.runInNewContext(part('function studyOnly(info)','// Older packs')+'\nstudyOnly');
const keys = vm.runInNewContext('(pack)=>{'+part('const identity = manifest','const dailyRead =')+
  part('const bookmarkKey =','function bookmarks(')+'return [packStamp(),bookmarkKey()]}');
async function verify(base, expanded) {
  const old=await parse(await fs.openAsBlob(base));
  const source=await fs.openAsBlob(expanded);
  let transferred=0;
  const env={URL,ReadableStream,fetch:async(url,{headers})=>{
    assert.equal(url,'https://www.googleapis.com/drive/v3/files/test?alt=media');
    const [,start,end]=/^bytes=(\d+)-(\d+)$/.exec(headers.Range);
    const part=source.slice(+start,+end+1);
    transferred+=part.size;
    return new Response(part,{status:206});
  }};
  vm.runInNewContext(file('account-decks.js'),env);
  const drive=env.studyDrive.client('local',()=>{},()=>'fixture');
  const next=await parse(drive.archive({id:'test',uid:'local',size:source.size}));
  if (source.size>512*1024*1024) assert(transferred<source.size/4,'Unexpected full archive transfer');
  const [stamp,bookmarks]=keys(old);
  assert.equal(keys(next)[0],stamp,'Schedule identity changed');
  assert.equal(keys(next)[1],bookmarks,'Bookmark identity changed');
  assert.equal(next.manifest.parent.built,old.manifest.built);
  assert.equal(next.manifest.parent.cards,old.cards.length);
  for (const c of old.cards) {
    const after=next.cards[c.id];
    assert.equal(after.cloze,c.cloze);
    if (c.source) assert(c.source===after.source,'Source identity changed for '+c.id);
    else assert(after.fields.Text===c.fields.Text,'Prompt changed for '+c.id);
  }
  // A saved review under the original schedule must continue to win.
  const id=old.cards.length-1, row=[1,20000,0,10,3,2,0,8,1,3,0,0,1];
  const saved={[scheduler.key(stamp,id)]:row};
  assert.equal(scheduler.rows(saved,keys(next)[0]).get(id),row);
  const graph=JSON.parse(file('graph.js').split('window.BRAIN=')[1].trim().replace(/;$/,''));
  studyOnly(next);
  for (const deck of Object.values(next.decks)) {
    assert(!/(?:^|::)(?:instructions|getting started(?: with anki)?)(?:$|::)/i.test(deck.name));
    assert(deck.ids.every(id=>!next.retired.has(id)));
  }
  const {index,add}=matcher(next.names,graph.names,matcher.outline(graph),next.decks);
  for (const card of next.cards) if(!next.retired.has(card.id)) add(card);
  const covered = new Set(Object.values(index.chapters).flat());
  assert.equal(covered.size,next.count);
  for (const id of next.retired) assert(!covered.has(id));
  let unavailable=0;
  for (const c of next.cards) for (const field of Object.values(c.fields)) {
    for (const m of field.matchAll(/<img\b[^>]*?\bsrc="([^"]*)"/gi)) {
      if (!m[1]) {unavailable++;continue;}
      const name=m[1].replaceAll('&amp;','&').replaceAll('&#x27;',"'").replaceAll('&quot;','"');
      assert(next.media.has(name),'Image lookup failed for card '+c.id);
    }
  }
  const images=Array.from(next.media.values());
  for (const entry of [images[0],images[Math.floor(images.length/2)],images.at(-1)].filter(Boolean)) {
    const bytes=await next.file.slice(entry.at,entry.stop).arrayBuffer();
    assert(bytes.byteLength>0 && bytes.byteLength===entry.stop-entry.at);
  }
  console.log({preserved:old.cards.length,total:next.count,decks:Object.keys(next.decks).length,
    excluded:next.retired.size,transferred,
    matched:covered.size-index.chapters.unsorted.length,unsorted:index.chapters.unsorted.length,
    reviewed:Object.keys(next.manifest.reviews).length,images:next.media.size,
    missing:next.manifest.missing,emptyImageReferences:unavailable,
    noCloze:next.cards.filter(c=>c.missingCloze).length,
    imageOcclusions:next.cards.filter(c=>c.masks?.length).length,
    subjects:Object.fromEntries(Object.entries(index.subjects).map(([name,list])=>[name,list.length]))});
}
verify(...process.argv.slice(2)).catch(err=>{console.error(err.message);process.exitCode=1;});
