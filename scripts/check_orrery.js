// Exercise the desk renderer and pointer handlers without a browser or a card
// pack. The mock estimates text widths. Check real fonts on devices as well.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {literal} = require('../brain/literal');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const hub = read('index.html');
const subjects = literal(hub, 'OTHERS').filter(s => s.group === 'Subjects');
const chapters = literal(hub, 'CHAPTERS').map(c => ({
  ...c, tone:subjects.find(s => s.title === (c.subject || 'Pharmacology')).tone,
  completed:new Set(), shaky:new Set(), done:0, pct:0
}));

const noop = () => {};
const labels = [], events = {};
const paint = {
  setTransform:noop, scale:noop, translate:noop, rotate:noop, save:noop, restore:noop,
  beginPath:noop, moveTo:noop, lineTo:noop, stroke:noop, ellipse:noop, arc:noop,
  fillRect:noop, drawImage:noop, putImageData:noop, strokeText:noop,
  createImageData:(w,h) => ({data:new Uint8ClampedArray(w*h*4)}),
  createRadialGradient:() => ({addColorStop:noop}),
  clearRect() { labels.length = 0; },
  measureText(text) {
    const size = Number(this.font.match(/(\d+)px/)[1]);
    return {width:text.length * size * .61};
  },
  fillText(text,x,y) { labels.push({text,x,y,half:this.measureText(text).width/2}); }
};
const canvas = {
  style:{}, getContext:() => paint, getBoundingClientRect:() => ({left:0, top:0}),
  setPointerCapture:noop, addEventListener:(key,fn) => { events[key]=fn; }
};
let frame, focus;
const window = {addEventListener:noop};
class Observer { observe() {} }
vm.runInNewContext(read('assets/dune-orrery.js'), {
  window, clearTimeout, devicePixelRatio:2, IntersectionObserver:Observer, ResizeObserver:Observer,
  document:{documentElement:{dataset:{theme:'arrakis'}}, addEventListener:noop,
    createElement:() => ({getContext:() => paint}), getElementById:() => ({hidden:true})},
  matchMedia:() => ({matches:true, addEventListener:noop}),
  requestAnimationFrame(fn) { frame=fn; return 1; },
  cancelAnimationFrame() { frame=null; }
});
const orrery = window.createDuneOrrery(canvas, {
  subjects, chapters, selected:chapters[0].id, onFocus:value => { focus=value; }
});
orrery.update(new Map(chapters.map(c => [c.id,c])));
function draw() {
  const render = frame;
  frame = null;
  render(0);
  assert(!frame, 'Reduced motion should stop after one frame');
  for (const [i,a] of labels.entries()) {
    assert(a.x-a.half >= 0 && a.x+a.half <= canvas.clientWidth && a.y >= 6 && a.y <= canvas.clientHeight-6, a.text);
    for (const b of labels.slice(0,i)) {
      assert(Math.abs(a.x-b.x) >= a.half+b.half || Math.abs(a.y-b.y) >= 12, a.text+' overlaps '+b.text);
    }
  }
}
function tap(text) {
  const label = labels.find(l => l.text === text);
  assert(label, 'Missing label '+text);
  const event = {button:0, pointerType:'touch', pointerId:1, clientX:label.x, clientY:label.y};
  events.pointerdown(event);
  events.pointerup({...event,type:'pointerup'});
  draw();
}
for (const [width,height] of [[304,259],[359,290],[377,420],[788,630]]) {
  Object.assign(canvas,{clientWidth:width, clientHeight:height});
  orrery.setActive(true);
  orrery.goTo(0);
  draw();
  assert.equal(labels.length,subjects.length);
  tap('Pharmacology');
  assert.equal(focus.system.subject,'Pharmacology');
  for (const chapter of chapters.filter(c => c.tone === 'pharma')) {
    assert(labels.some(l => l.text.split(' ')[0] === chapter.code), 'Missing chapter '+chapter.code);
  }
  const chapter = chapters.find(c => c.id === 'physio_ch01');
  orrery.chapter(chapter.id);
  draw();
  for (let m=1; m<=chapter.modules; m++) {
    assert(labels.some(l => l.text === String(m).padStart(2,'0')), 'Missing module '+m);
  }
  tap(String(chapter.modules));
  assert.equal(focus.depth,3);
  assert.equal(focus.moon.m,chapter.modules);
}
console.log('Orrery labels, touch selection and reduced motion passed.');
