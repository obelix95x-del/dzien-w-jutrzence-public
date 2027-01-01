const assert=require('node:assert/strict');
require('../docs/plan-model.js');
const M=globalThis.PlanModel;
const demo=M.example(),parse=p=>M.parse(JSON.stringify(p));
assert.deepEqual(parse(demo),demo);
assert.deepEqual(parse(M.blank()),M.blank());
const ground=M.build(demo,0),upper=M.build(demo,1);
assert(ground.free(10.5,26.5),'entrance to corridor');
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
