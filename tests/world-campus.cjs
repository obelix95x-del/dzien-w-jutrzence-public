'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;for(const mod of ['faculty','world'])require(path.join(__dirname,'../dist',mod));
const {boxes,interactables,signs}=SchoolWorld;
for(const b of boxes){
 assert([b.x,b.y,b.z,b.w,b.h,b.d,b.rotX??0,b.rotZ??0].every(Number.isFinite));
 assert(b.w>0&&b.h>0&&b.d>0);
}
// Upstream replaced the old freestanding twin gables with an original
// stacked pitched/flat elevation. Check exact new overlapping roof strips,
// ridge silhouette and closed horizontal roof, not obsolete gableSheet tags.
const slope=boxes.filter(b=>b.floor===1&&b.kind==='roof'&&Math.abs(b.x-37.15)<.01&&Math.abs(b.w-14.86)<.01&&Math.abs(b.h-.18)<.001&&Math.abs(b.d-.119)<.002).sort((a,b)=>a.z-b.z);
assert.equal(slope.length,32);
function overlap(a0,a1,b0,b1){return Math.min(a1,b1)-Math.max(a0,b0);}
for(let i=1;i<slope.length;i++){const a=slope[i-1],b=slope[i];assert(b.y>a.y);assert(overlap(a.z-a.d/2,a.z+a.d/2,b.z-b.d/2,b.z+b.d/2)>0);assert(overlap(a.y-a.h/2,a.y+a.h/2,b.y-b.h/2,b.y+b.h/2)>0);}
const gable=boxes.filter(b=>b.floor===1&&b.kind==='roof'&&Math.abs(b.z+2.62)<.001&&Math.abs(b.h-.17)<.001&&Math.abs(b.d-.55)<.001&&Math.abs(b.w-.23)<.001).sort((a,b)=>a.x-b.x);
assert.equal(gable.length,57);
for(let i=1;i<gable.length;i++){const a=gable[i-1],b=gable[i];assert(i<=28?b.y>a.y:b.y<a.y);assert(overlap(a.x-a.w/2,a.x+a.w/2,b.x-b.w/2,b.x+b.w/2)>0);assert(overlap(a.y-a.h/2,a.y+a.h/2,b.y-b.h/2,b.y+b.h/2)>0);}
assert(Math.abs(gable[0].y-gable.at(-1).y)<.001);
assert(boxes.some(b=>b.floor===1&&b.kind==='roof'&&b.x===50.25&&b.y===8.48&&b.w===12.16&&b.d===42.55),'fresh flat wing roof missing');
assert(!boxes.some(b=>b.gableSheet),'retired former facade geometry survived');
assert(signs.some(s=>s.text==='OBWÓD • 12 V'));
assert.match(interactables.find(s=>s.activitySlug==='library').label,/chronologii/i);
assert.match(interactables.find(s=>s.activitySlug==='canteen').description,/resztę/i);
console.log('Campus: finite positive scene geometry, fresh contiguous pitched/flat facade and coherent workshop signs pass.');
