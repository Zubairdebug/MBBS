// Build with node brain/build.js, then run node scripts/check_search.js.
'use strict';
const assert=require('node:assert/strict');
const {fold,plain,distance,vocabulary,findTools,targetQuery,findFeatures,guideQuery}=require('../brain/search.js');
const fs=require('node:fs');
const path=require('node:path');
global.window={};
require('../brain/search-data.js');
require('../brain/graph.js');
const {chapters,terms,rows,figures,dictionary}=window.MBBS_SEARCH_DATA;
const lex=vocabulary(terms);
assert.deepEqual(chapters.map(c=>c.id),window.BRAIN.chapters.map(c=>c.id));
assert.equal(rows.filter(r=>r[2]==='Modules').length,window.BRAIN.modules.length);
const seen=new Set();
for (const [i,m,kind,anchor,title,body,track] of rows){
  const c=chapters[i];
  assert(c && title && (!m || c.topics[m]));
  if (/\[BD Practice\]|divergent from USMLE/i.test([c.topics[m],title,body].join(' '))) assert.equal(track,'BD Practice');
  if(['Written','Viva','OSPE'].includes(kind)){
    assert(body && !body.includes('[object Object]'));
    assert(['BD Practice','MBBS'].includes(track));
  }
  if(kind==='Textbook'||kind==='Modules')lex.add(title);
  seen.add(i+'/'+kind);
}
for(const [i,c] of chapters.entries()){
  for(const kind of ['Textbook','Viva'])assert(seen.has(i+'/'+kind),c.id+' missing '+kind);
}
assert(!rows.some(([i,m,,,text])=>chapters[i].id==='ans_part1' && m===14 && text==='Atropine reduces secretions.'));
for(const [a,b] of [['MI','myocardial infarction'],['ACh','acetylcholine'],['oedema','edema'],['paracetamol','acetaminophen']]){
  assert(lex.query(a).score(' '+b+' ')>=0);
  assert(lex.query(b).score(' '+fold(a)+' ')>=0);
}
assert.equal(lex.query('MI').score(' mitochondrial membrane '),-1);
assert.equal(fold('β₂–agonist'),fold('beta 2 agonist'));
assert.equal(distance('atropien','atropine'),1);
assert.equal(lex.suggest('atroppine'),'atropine');
assert.equal(lex.suggest('hypertensoin'),'hypertension');
assert.equal(plain('One <img src=x> <strong>two</strong>'),'One two');
const tools=findTools('>');
assert.equal(new Set(tools.map(t=>t.id)).size,tools.length);
for(const t of tools){
  assert.equal(findTools(t.title)[0]?.id,t.id,t.title);
  assert(fs.existsSync(path.join(__dirname,'..',t.page.split('#')[0])),t.page);
}
for(const [input,id] of [['wrong answers','mistakes'],['Open Mistake Review','mistakes'],
  ['TB','tuberculosis'],['one disease','tuberculosis'],['pulmonary tuberculosis','tuberculosis'],
  ['rx','prescription'],['prescribing','prescription'],
  ['Sietch Library','archive'],['Case Archive','archive'],['Mentat Links','bridges'],['Evidence Board','bridges'],
  ['Chapter list','archive'],['Library','archive'],['Clinical links','bridges'],['Links','bridges'],
  ['Browse','browse'],['Orrery','browse'],['Chapter details','browse'],['Mentat dossier','browse'],
  ['Guild Atlas','map'],['Evidence Map','map'],['QBank map','qbmap'],['Active Leads','leads'],
  ['Progress map','qbmap'],['Weak concepts','leads'],['Mentat Review','leads'],
  ['Fill the gap','quiz'],['Quiz','quiz'],['AnKing daily review','daily'],['Tutor','modes'],
  ['revision sheets','revision'],['last-night revision','revision'],['shaky cards','shaky'],
  ['> exam history','history'],['go to QBank','bank'],['my notes','notebook']]){
  assert.equal(findTools(input)[0]?.id,id,input);
}
assert.deepEqual(findTools('MI'),[]);
assert.equal(targetQuery('chapter list').text,'chapter list');
assert.equal(targetQuery('Open chapter details').kind,undefined);
assert.equal(findTools('Concept map')[0].page,'brain/index.html#map');
assert.equal(findTools('QBank map')[0].page,'brain/index.html#qbank');
assert.deepEqual(findTools('> https://example.org'),[]);
assert.equal(findTools('Study AnKing')[0].page,'qbank.html#anking');
const guide=findFeatures('');
assert.equal(new Set(guide.map(f=>f.id)).size,guide.length);
assert.deepEqual(guide.filter(f=>f.page),tools);
const insideSearch=['reading','practice','dictionary','diagrams','tables','viva','written','ospe','search'];
for(const f of guide){
  assert(f.section && f.tip && f.title,f.id);
  assert.equal(findFeatures(f.title)[0],f,f.title);
  assert(f.page || insideSearch.includes(f.id),f.id+' has no action');
  if(f.selector){
    const html=fs.readFileSync(path.join(__dirname,'..',f.page),'utf8');
    const marker=f.selector.startsWith('#')?'id="'+f.selector.slice(1)+'"':f.selector.slice(1,-1);
    assert(html.includes(marker),f.title+' control');
  }
}
for(const q of ['guide','Feature guide','> help','?'])assert.equal(guideQuery(q),'');
for(const q of ['open angle glaucoma','guidelines','how to treat asthma','MI'])assert.equal(guideQuery(q),null);
for(const [q,id] of [
  ['How do I make a mixed test?','mix'],['guide review wrong answers','mistakes'],
  ['help: switch between MBBS and USMLE','exam'],['?save my progress','backup'],
  ['how can I look up a word?','dictionary'],['> guide pronunciation','dictionary'],
  ['help hide labels','diagrams'],['guide larger text size','reading'],
  ['where are my saved tests','history'],['how do I create a deck','decks'],
  ['when are my cards due','daily'],['how to print notes','notebook'],
  ['help study anking','anking-tab'],['help load anking pack','anking'],['guide clinical cases','case'],['help viva','viva']
])assert.equal(findFeatures(guideQuery(q)??q)[0]?.id,id,q);
assert.deepEqual(findFeatures('noSuchTool987'),[]);
assert.deepEqual(findFeatures('https://example.org'),[]);
assert.deepEqual(targetQuery('open angle glaucoma'),{text:'open angle glaucoma'});
for(const [input,kind,text] of [['diagram nephron','Diagrams','nephron'],['notes: my term','Notes','my term'],
  ['chapter renal 2','Chapters','renal 2'],['flashcards β₂','Flashcards','β₂'],['> exam','Study tools','exam']]){
  assert.deepEqual(targetQuery(input),{kind,text});
}
const targets=new Set();
for(const [i,m,key,title,anchor,track] of figures){
  assert(chapters[i].topics[m] && title.trim() && /^[\w-]+$/.test(key));
  const ref=[i,m,key].join('/');
  assert(!targets.has(ref),ref);
  targets.add(ref);
  assert(['Both','BD Practice'].includes(track));
  if(dictionary.excluded[i].includes(anchor) || /\[BD Practice\]|divergent from USMLE/i.test(title))
    assert.equal(track,'BD Practice',ref);
}
for(const [i,c] of chapters.entries())assert(figures.some(x=>x[0]===i && x[5]==='Both'),c.id);
console.log('Search OK:',chapters.length,'chapters,',rows.length,'indexed rows,',terms.length,'map terms,',figures.length,'diagram links,',tools.length,'tools,',guide.length,'guide entries.');
