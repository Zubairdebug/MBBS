// Run after changing the bank, chapter map, or progress model.
'use strict';
const assert = require('node:assert/strict');
const api = require('../brain/qbmap-model.js');
const exams = require('../brain/exams.js');
global.window = {};
require('../brain/graph.js');
require('../brain/qbank.js');
require('../brain/practice-data.js');
const { BRAIN, MBBS_QBANK, MBBS_PRACTICE } = window;
const items = MBBS_QBANK.items.concat(MBBS_PRACTICE.prof);
const data = api.catalogue(items,BRAIN);
const view = (track,blocks=[]) => api.progress(data,track,blocks,exams,()=>null);
for (const track of ['us','mbbs']) {
  const model = view(track);
  const rows = [...model.chapters.values()].flatMap(c=>c.rows);
  assert.equal(rows.length, items.filter(q=>track==='us' ? ['us','both'].includes(q.t) : q.t!=='us').length);
  assert.equal(api.summary(rows).answered,0);
  for (const c of model.chapters.values()) {
    const links = api.links(model,c);
    assert(links.length,c.id);
    for (const {peer,choices} of links) {
      const {left,right,strength} = choices[0];
      assert.equal(strength,0);
      const ids = api.drill([left,right]);
      assert.equal(ids.length,Math.min(6,left.length+right.length));
      assert(ids[0].startsWith(c.id+'/') && ids[1].startsWith(peer.id+'/'));
      assert.equal(api.resolve(items,track,ids).length,ids.length);
    }
  }
  console.log(track,model.chapters.size,'chapters,',rows.length,'questions');
}
assert.deepEqual(api.resolve(items,'us',api.drill([[{q:MBBS_PRACTICE.prof[0]}]])),[]);
assert.deepEqual(api.resolve(items,'mbbs',['unknown']),[]);
const model = view('us'), c = [...model.chapters.values()][0];
const {peer,choices} = api.links(model,c)[0];
const {name,left,right} = choices[0];
const snapshot = (completed,rows) => ({
  done:true, completed, track:'us', mapFocus:c.id,mapPeer:peer.id,mapTerm:name,
  entries:rows.map(({q})=>({q,answer:q.a}))
});
const link = (...blocks) => {
  const current = view('us',blocks);
  return api.links(current,current.chapters.get(c.id)).find(p=>p.peer.id===peer.id).choices[0];
};
const first = snapshot(1,left), second = snapshot(2,right);
assert.equal(link(first).strength,0);
assert.equal(link(second,first).strength,1);
assert.equal(link(first,second).before,0);
const retry = snapshot(3,[left[0]]);
const e = retry.entries[0];
e.answer = (e.q.a+1)%e.q.o.length;
const changed = link(second,retry,first);
assert.equal(changed.before,1);
assert.equal(changed.a.missed,1);
assert.equal(changed.a.answered,left.length);
assert(changed.strength<1);
assert.equal(link(first,second,{...retry,deleted:true}).strength,1);
assert.equal(link(first,second,{...retry,done:false}).strength,1);
e.answer = null;
assert.equal(link(first,second,retry).strength,1);
e.answer = e.q.a;
e.q = {...e.q,q:e.q.q+' changed'};
assert.equal(link(retry).a.answered,0);
console.log('Paired drills, retries, revised questions and connection changes OK.');
