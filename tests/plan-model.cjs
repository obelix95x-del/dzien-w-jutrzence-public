const assert=require('node:assert/strict');
require('../docs/plan-model.js');
const M=globalThis.PlanModel;
const demo=M.example(),parse=p=>M.parse(JSON.stringify(p));
assert.deepEqual(parse(demo),demo);
assert.deepEqual(parse(M.blank()),M.blank());
const ground=M.build(demo,0),upper=M.build(demo,1);
assert(ground.free(1,26),'entrance to corridor');
assert(ground.free(42,28),'connector');
assert(ground.free(46.5,28),'door into gym');
assert(!ground.free(46.5,29),'wall of gym');
assert(!ground.free(25,4),'courtyard');
assert(!upper.free(51,25),'no upper gym');
assert(ground.free(27,28)&&upper.free(27,28),'stairs');
assert(ground.free(7.5,3.5)&&!ground.free(7.5,5),'door through shared wall');
const copy=parse(demo);
copy.rooms[0].doors.length=0;
assert(!M.build(copy,0).free(7.5,3.5));
for(const bad of [{x:-1},{x:.25},{w:8},{floor:1},{type:'stairs'},{doors:[{side:'W',at:2}]}]){
 const p=parse(demo);Object.assign(p.rooms[0],bad);assert.throws(()=>parse(p));
}
const bad=parse(demo);bad.markers[0].x=49;assert.throws(()=>parse(bad));
console.log('Plan model OK');
global.window=global;
require('../docs/world.js');
for(const f of [0,1])for(const side of [0,1]){
 const expected=SchoolWorld.rooms.filter(r=>f?r.x===(side?50.95:35.05):r.x===(side?8.275:-8.275))
  .sort((a,b)=>a.z-b.z).map(r=>r.label.replace('Piętro 1 · ',''));
 const row=demo.rooms.filter(r=>r.floor===f&&r.y===(side?30:20.5)&&r.type!=='corridor');
 assert.equal(row.length,5);
 assert.deepEqual(row.map(r=>r.name),expected);
 for(const r of row){
  const pt=M.edge(r,r.doors[0]);assert((f?upper:ground).free(pt.x,pt.y));
 }
}
