'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;for(const mod of ['faculty','world'])require(path.join(__dirname,'../dist',mod));
const {boxes,interactables,signs}=SchoolWorld;
for(const b of boxes){
 assert([b.x,b.y,b.z,b.w,b.h,b.d,b.rotX??0,b.rotZ??0].every(Number.isFinite));
 assert(b.w>0&&b.h>0&&b.d>0);
}
// v32 replaces the 32 pitched strips with one uninterrupted tilted sheet.
// Test its physical endpoints as well as both opposing gable planes: there
// must be no seam between them at the ridge or gap at the ends of the apron.
const upper=boxes.filter(b=>b.floor===1&&b.kind==='roof');
const [slope]=upper.filter(b=>b.roofArt==='slope');assert(slope&&slope.w>44.4-29.9);
const close=(a,b,tol=1e-8)=>Math.abs(a-b)<tol;
for(const sign of [-1,1]){
 const z=slope.z+sign*slope.d*.5*Math.cos(slope.rotX);
 const y=slope.y-sign*slope.d*.5*Math.sin(slope.rotX);
 assert(close(z,sign<0?-2.57:.10,.001)&&close(y,sign<0?3.98:7.80,.001),'sloped roof must close fascia and upper wall');
}
const planes=upper.filter(b=>b.roofArt==='gable-plane').sort((a,b)=>a.x-b.x);
assert.equal(planes.length,2);
const [a,b]=planes;
assert(a.rotZ>0&&b.rotZ<0&&close(a.rotZ,-b.rotZ)&&close(a.y,b.y));
assert(close(a.z,b.z)&&close(a.d,b.d)&&a.d>=2.95,'gable must extend behind the facade');
const apex=a.x+a.w*.5*Math.cos(a.rotZ),leftOfRight=b.x-b.w*.5*Math.cos(b.rotZ);
assert(apex>=leftOfRight&&apex-leftOfRight<=.05,'paired sloping roofs meet at ridge');
const ridge=upper.find(q=>q.roofArt==='ridge');
assert(ridge&&ridge.x>=leftOfRight&&ridge.x<=apex&&close(ridge.z,a.z)&&ridge.d>=a.d);
const oldSlices=upper.filter(q=>Math.abs(q.x-37.15)<.01&&Math.abs(q.w-14.86)<.01&&Math.abs(q.h-.18)<.001&&Math.abs(q.d-.119)<.002);
assert.equal(oldSlices.length,0,'replaced layered pitch must not remain inside the new continuous metal sheet');
assert(boxes.some(b=>b.floor===1&&b.kind==='roof'&&b.x===50.25&&b.y===8.48&&b.w===12.16&&b.d===42.55),'fresh flat wing roof missing');
assert(!boxes.some(b=>b.gableSheet),'retired former facade geometry survived');
assert(signs.some(s=>s.text==='OBWÓD • 12 V'));
assert.match(interactables.find(s=>s.activitySlug==='library').label,/chronologii/i);
assert.match(interactables.find(s=>s.activitySlug==='canteen').description,/resztę/i);
console.log('Campus: finite positive scene geometry, fresh contiguous pitched/flat facade and coherent workshop signs pass.');
