'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;for(const mod of ['faculty','world'])require(path.join(__dirname,'../dist',mod));
const {boxes,interactables,signs}=SchoolWorld;
for(const b of boxes){
 assert([b.x,b.y,b.z,b.w,b.h,b.d,b.rotX??0,b.rotZ??0].every(Number.isFinite));
 assert(b.w>0&&b.h>0&&b.d>0);
}
// Both halves of each roof rise to the same point after mirroring the facade.
const roofs=new Map();
for(const b of boxes.filter(b=>b.gableSheet&&b.d>1)){
 const end=(delta)=>[b.x+delta*b.w*.5*Math.cos(b.rotZ),b.y+delta*b.w*.5*Math.sin(b.rotZ)];
 const high=end(Math.sign(b.rotZ)),low=end(-Math.sign(b.rotZ));(roofs.get(b.y)||roofs.set(b.y,[]).get(b.y)).push({high,low});
}
assert.equal(roofs.size,2);
for(const pair of roofs.values()){
 assert.equal(pair.length,2);
 const [l,r]=pair.sort((a,b)=>a.low[0]-b.low[0]);
 assert(l.high[0]>r.high[0]&&l.high[0]-r.high[0]<.2,'small ridge overlap; no open seam');
 assert(Math.abs(l.high[1]-r.high[1])<.001,'ridge must be level');
 assert(l.low[1]<l.high[1]&&r.low[1]<r.high[1],'roof must rise toward shared ridge');
}
assert(signs.some(s=>s.text==='OBWÓD • 12 V'));
assert.match(interactables.find(s=>s.activitySlug==='library').label,/chronologii/i);
assert.match(interactables.find(s=>s.activitySlug==='canteen').description,/resztę/i);
console.log('Campus: finite positive scene geometry, two closed pitched ridges and coherent workshop signs pass.');
