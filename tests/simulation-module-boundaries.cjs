/* Each module can be exercised independently with no DOM, no I/O beyond a
 * supplied test port and no live clock. */
'use strict';
const assert=require('node:assert/strict'),D=require('../dist/sim-domain.js'),C=require('../dist/sim-codec.js'),
  S=require('../dist/sim-storage.js'),Q=require('../dist/sim-selectors.js');
const initial=D.immutableState(D.fresh());
for(const command of [null,[],{type:'unrecognized'},{type:'record-lesson',input:Object.assign([],{subject:'math',lessonId:'x',correct:1,total:1})}]){
 const r=D.transition(initial,command);assert.strictEqual(r.state,initial);assert.equal(r.changed,false);
}
assert(Object.isFrozen(D.cycle[0]));assert(Object.isFrozen(D.breaks[0]));assert(Object.isFrozen(D.badges[0]));
const next=D.transition(initial,{type:'finish-lesson',input:{subject:'math',lessonId:'x',correct:1,total:2}});
assert.equal(next.state.phase,'break');assert.equal(next.receipt.advanced,true);
assert(Object.isFrozen(next.state.grades[0]));assert.strictEqual(next.state.npcVisits,initial.npcVisits);
assert.strictEqual(next.state.activities,initial.activities);assert.notStrictEqual(next.state.grades,initial.grades);
const json=C.compact(next.state),bad=['',null,'not-json','{"version":3,"day":1}'];
for(const text of bad)assert.equal(C.readLocal(text),null);
const decoded=C.decodeImport(C.pretty(next.state));assert(decoded.ok);assert.equal(C.compact(decoded.state),json);
assert.equal(C.readLocal(json).xp,next.state.xp);
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const port=S.localSlot(storage,'fixture-current','fixture-legacy');assert.equal(port.read().text,null);
assert.equal(port.write(()=>({not:'raw'})),false);assert.equal(store.has('fixture-current'),false);
assert(port.write(()=>json));assert.equal(store.get('fixture-current'),json);
const q=Q.bind(()=>next.state);
assert.equal(q.getStats().completedCount,1);assert.equal(q.current().phase,'break');
assert.equal(q.getOverview(0).grades.length,0);assert.equal(q.getDayGuide().primary.kind,'advance-break');
console.log('Independent domain, codec, storage and selector contracts — pass.');
