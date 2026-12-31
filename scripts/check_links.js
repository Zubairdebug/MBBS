// Run from any directory with node scripts/check_links.js. Read-only, offline.
// Optional --json produces a machine-readable report. Exit 1 on confirmed issues.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {literal} = require('../brain/literal');
const {findTools} = require('../brain/search');
const root = path.resolve(__dirname,'..');
const base = 'https://local.invalid/MBBS/';
const read = f => fs.readFileSync(path.join(root, f),'utf8');
// Match the published spelling even on case-insensitive Windows volumes.
const files = new Set();
for (const dir of ['','brain','assets','pharma','pathology','physiology','tools','diseases','icons','fonts']) {
  for (const entry of fs.readdirSync(path.join(root,dir),{withFileTypes:true})) {
    if (entry.isFile()) files.add(path.posix.join(dir,entry.name));
  }
}
const report = {pages:0,links:0,chapters:0,modules:0,questions:0,passages:0,diagrams:0,errors:[],review:[]};
const problems = new Map();
function issue(source,target,reason,review=false) {
  const key = [target,reason,review].join('\0');
  if (!problems.has(key)) {
    const entry = {target,reason,sources:[]};
    problems.set(key,entry);
    report[review?'review':'errors'].push(entry);
  }
  const sources = problems.get(key).sources;
  if (!sources.includes(source)) sources.push(source);
}
// Inspect literal template links separately. Do not turn fragments of
// concatenated expressions into fictitious destinations.
const markup = new Map();
const links = [];
for (const f of files) {
  if (!f.endsWith('.html')) continue;
  const source = read(f);
  for (const script of source.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi)) {
    for (const a of script[0].matchAll(/<a\b[^>]*?\shref=(["'])([^"'$\n{}]+)\1(?=[\s>])/gi)) {
      links.push([f,a[2],f+':'+source.slice(0,script.index+a.index).split('\n').length]);
    }
  }
  const html = source.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
    s=>s.startsWith('<!--')?' '.repeat(s.length):s.slice(0,s.indexOf('>')+1).padEnd(s.length));
  const anchors = new Map();
  if (source.includes('id="m${m}-${k}"')) {
    const stages = literal(source,'STAGES') || {};
    for (const [key,stage] of Object.entries(stages)) {
      if (html.includes('data-stage="'+key+'"')) anchors.set('m'+stage[0]+'-'+key,1);
    }
  }
  let start = 0, line = 1;
  for (const m of html.matchAll(/<([a-z][\w-]*)\b((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi)) {
    const tag=m[1].toLowerCase();
    if (!/\b(?:id|name|href|src)\s*=/i.test(m[2])) continue;
    line += source.slice(start,m.index).split('\n').length-1;
    start = m.index;
    for (const attr of m[2].matchAll(/(?:^|\s)(id|name|href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
      const key=attr[1].toLowerCase();
      const value=(attr[2]??attr[3]??attr[4]).replace(/&amp;/gi,'&').trim();
      if (!value) continue;
      if (key==='id' || (key==='name' && tag==='a')) {
        anchors.set(value,(anchors.get(value)||0)+1);
      } else if (key==='href' || key==='src') {
        links.push([f,value,f+':'+line]);
      }
    }
  }
  markup.set(f,anchors);
}
report.pages=markup.size;
const registry = literal(read('index.html'),'CHAPTERS');
const catalogue = new Map(registry.map(c=>[c.id,{...c,path:(c.dir||'pharma/')+c.file}]));
global.window={};
require('../brain/graph');
require('../brain/qbank');
require('../brain/practice-data');
require('../brain/search-data');
const {BRAIN:graph,MBBS_SEARCH_DATA:index,MBBS_QBANK:bank,MBBS_PRACTICE:data}=window;
const questions = new Map();
const routes = new Map([
  ['index.html#archive',['index.html',"hash === '#archive'"]],
  ['index.html#evidence',['index.html',"hash === '#evidence'"]],
  ['index.html#analytics',['brain/analytics.js','#analytics']],
  ['brain/index.html#map',['brain/index.html',"key === 'map'"]],
  ['brain/index.html#qbank',['brain/index.html',"key === 'qbank'"]],
  ['brain/index.html#weak',['brain/index.html',"key === 'weak'"]],
  ['brain/index.html#test',['brain/index.html',"drawTest(); tab = 'test'"]],
  ['physiology/index.html#cells',['physiology/index.html',"part==='cells'"]],
  ['physiology/index.html#blood',['physiology/index.html',"part==='blood'"]],
  ['pharma/gonadal_bone_pharmacology.html#pin-follicle',['pharma/gonadal_bone_pharmacology.html',"'cycle','follicle'"]],
  ['qbank.html#analytics',['brain/analytics.js','#analytics']],
  ['qbank.html#shaky-cards',['brain/practice.js','#shaky-cards']]
]);
function checkAnchor(source,file,id,required=false) {
  if (!id || !markup.has(file)) return;
  const target=file+'#'+id;
  const count=markup.get(file).get(id);
  if (count===1) return;
  const route=routes.get(target);
  if (route && files.has(route[0]) && read(route[0]).includes(route[1])) return;
  if (count>1) return issue(source,target,'Duplicate destination ID',true);
  issue(source,target,required?'Missing module anchor':'No static anchor. Check runtime routing',!required);
}
function checkLink(file,raw,source) {
  if (/^(?:[a-z]+:|\/\/)/i.test(raw)) return;
  let url, dest, fragment;
  try {
    url = new URL(raw,base+file);
    if (!url.href.startsWith(base)) return issue(source,raw,'Outside site root');
    dest=decodeURIComponent(url.pathname.slice(new URL(base).pathname.length));
    fragment=decodeURIComponent(url.hash.slice(1));
  } catch {return issue(source,raw,'Invalid URL');}
  report.links++;
  if (!dest||dest.endsWith('/')) dest+='index.html';
  if (!files.has(dest)) return issue(source,dest,'Missing local file or case mismatch');
  checkAnchor(source,dest,fragment,/^m\d+$/.test(fragment));
  const params=url.searchParams;
  const id=params.get('chapter');
  const ch=catalogue.get(id);
  if (id && !ch) issue(source,raw,'Unknown chapter');
  const module=params.get('module');
  if (module && ch && !/^\d+$/.test(module)) issue(source,raw,'Invalid module number');
  else if (module && ch) checkAnchor(source,ch.path,'m'+module,true);
  if (dest==='qbank.html') {
    for (const key of ['lookup','drill']) for (const ref of params.getAll(key)) {
      if (!questions.has(ref)) issue(source,raw,'Unknown QBank question '+ref);
    }
  }
}
for (const [id,c] of catalogue) {
  report.chapters++;
  const chapter=graph.chapters.find(ch=>ch.id===id);
  if (!markup.has(c.path)) issue('index.html',c.path,'Chapter file missing');
  if (!chapter || chapter.path!==c.path || chapter.modules!==c.modules) issue('brain/graph.js',id,'Chapter registry mismatch');
  for (let m=1;m<=c.modules;m++) {
    report.modules++;
    checkAnchor('index.html · '+id,c.path,'m'+m,true);
    const modules=graph.modules.filter(row=>graph.chapters[row.c]?.id===id && row.m===m);
    if (modules.length!==1||modules[0].a!=='m'+m) issue('brain/graph.js',id+'#m'+m,'Map module mismatch');
  }
}
for (const q of [...bank.items,...data.prof]) {
  report.questions++;
  const id=q.chapter.id, ref=id+'/'+q.id;
  const c=catalogue.get(id), g=graph.chapters.find(ch=>ch.id===id);
  if (questions.has(ref)) issue('QBank',ref,'Duplicate question ID');
  questions.set(ref,q);
  if (!c || !Number.isInteger(q.m) || q.m<1 || q.m>c.modules || q.chapter.href!=='./'+c.path+'#m'+q.m) {
    issue(ref,q.chapter.href,'Question points to wrong lesson');
  } else checkAnchor(ref,c.path,'m'+q.m,true);
  if (g?.items[q.id]!==q.m) issue('brain/graph.js',ref,'Question map mismatch');
}
// The map also stores viva steps, cards and chapter-only checkpoints.
// They share a module destination but are not central question IDs.
for (const c of graph.chapters) {
  for (const [ref,m] of Object.entries(c.items)) checkAnchor(c.id+'/'+ref,c.path,'m'+m,true);
}
function passage(i,m,anchor,source) {
  const c=index.chapters[i];
  if (!c || catalogue.get(c.id)?.path!==c.path) return issue(source,String(i),'Unknown search chapter');
  if (m) checkAnchor(source,c.path,'m'+m,true);
  if (anchor) checkAnchor(source,c.path,anchor);
}
for (const [i,m,kind,anchor] of index.rows) {
  if (!anchor) continue;
  report.passages++;
  passage(i,m,anchor,'Search · '+kind+' · m'+m);
}
for (const [i,m,key,,anchor] of index.figures) {
  report.diagrams++;
  passage(i,m,anchor,'Diagram · '+key);
}
for (const tool of findTools('>')) checkLink('index.html',tool.page,'Search · '+tool.title);
for (const args of links) checkLink(...args);
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report,null,2));
} else {
  const {errors,review,...counts}=report;
  console.log(counts);
  for (const [label,group] of [['Confirmed issues',errors],['Review',review]]) {
    console.log(label,group.length);
    for (const item of group) console.log(' ',item.target,'·',item.reason,'·',item.sources.join(', '));
  }
}
if (report.errors.length) process.exitCode=1;
