'use strict';
// Preserve incoming seat identity/order and the existing, fictional authored
// furniture. V17 has two geometry styles; both must register the same chairs.
const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
global.window=global;for(const mod of ['faculty','world'])require('../dist/'+mod+'.js');
const W=SchoolWorld,{seats,boxes,colliders,floorZones}=W;
const close=(a,b)=>Math.abs(a-b)<.0011;
// Exact upstream 5b08d9e stacked semantic list: adding a style or adjusting artwork
// must not silently shift later IDs or omit any of the twelve atelier chairs.
assert.equal(createHash('sha256').update(JSON.stringify(seats)).digest('hex'),'9d31fcf5b1dfead4366cd6d0d94f7c64a6b61ae3a8d0b44c7e2512dbbbe570b5');
assert.equal(seats.length,89);
assert.equal(seats.filter(s=>s.kind==='chair').length,62);
assert.equal(seats.filter(s=>s.kind==='bench').length,27);
let atelier=0,upper=0;
for(const [i,s] of seats.entries()){
 assert.equal(s.id,'seat-'+i);
 const floor=floorZones.find(f=>s.x>f.minX&&s.x<f.maxX&&s.z>f.minZ&&s.z<f.maxZ);
 assert(floor,'seat not within its fictional floor: '+s.id);
 if(floor.id!==0)upper++;
 const cx=s.kind==='bench'?s.benchX:s.x;
 const collider=colliders.find(b=>close(b.x,cx)&&close(b.z,s.z)&&close(b.w,s.w)&&close(b.d,s.d));
 assert(collider,'seat has no matching existing obstacle '+s.id);
 assert(Math.abs(s.x-collider.x)<collider.w/2&&Math.abs(s.z-collider.z)<collider.d/2);
 // A visible horizontal seat surface must contain the centre at a plausible
 // height relative to its own floor. No collider is removed or added.
 const surface=boxes.find(b=>Math.abs(b.x-s.x)<b.w/2&&Math.abs(b.z-s.z)<b.d/2
   &&(b.floor||0)===floor.id&&b.h<=.12&&b.y>=floor.y+.40&&b.y<=floor.y+.56
   &&b.kind==='furniture'&&b.w>=.35&&b.d>=.35);
 assert(surface,'seat has no physical painted support '+s.id);
 if(s.kind==='chair'){
  assert(close(Math.abs(s.yaw),Math.PI/2));
  if(boxes.some(b=>b.shape==='bevel'&&close(b.x,s.x)&&close(b.z,s.z)&&close(b.y,.454)&&close(b.w,.422)))atelier++;
 }else{
  assert(close(s.yaw,Math.PI));
 }
}
assert.equal(atelier,12);
assert.equal(upper,37);
assert.equal(W.colliders.length,300);
assert.equal(W.npcs.length,34);
assert.equal(W.interactables.length,61);
console.log(JSON.stringify({seats:seats.length,chairs:62,benches:27,atelier,upper,colliders:300,actors:34,interactions:61}));
