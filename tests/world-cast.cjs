'use strict';
// Stable pose readability at both mesh extremes: carried props move with
// their supporting side, a relaxed arm is separate and both feet stay planted.
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['faculty','world','character-profiles','character-head','character-body','renderer'])require('../dist/'+name);
for(const id of ['maks','tamara','kalina']){
 const person=SchoolWorld.npcs.find(p=>p.id===id);assert(person);
 const handDepths=[];
 for(const detail of [.52,1.34]){
  const {mesh}=SchoolRenderer.inspectCharacterMesh(person,detail,0);
  const reach=[-Infinity,-Infinity,-Infinity,-Infinity,-Infinity],sole=[Infinity,Infinity,Infinity];
  for(let i=0;i<mesh.length;i+=12){
   const bone=mesh[i+11];
   if(bone>=1&&bone<=4)reach[bone]=Math.max(reach[bone],mesh[i+2]);
   if(bone===1||bone===2)sole[bone]=Math.min(sole[bone],mesh[i+1]);
  }
  assert(Math.abs(sole[1]-sole[2])<.001,'both feet on ground');
  assert(Math.abs(reach[1]-reach[2])>.06,'feet should not be parallel mirror copies');
  if(id!=='kalina')assert(reach[4]>reach[3]+.10,'book or clipboard clears the torso');
  handDepths.push(reach[4]);
 }
 assert(Math.abs(handDepths[0]-handDepths[1])<.018,'switching LOD must not change the pose');
}
// The three support actors came from upstream. Explicit stable profiles must
// already identify adults before a game/world visit and stay synthetic in all views.
assert.equal(SchoolWorld.npcs.length,32);
assert.equal(SchoolWorld.interactables.length,58);
let supportRouteSamples=0;
for(const id of ['canteen-worker','cleaner-one','cleaner-two']){
 const first=SchoolCharacterProfiles.get({id}),p=SchoolWorld.npcs.find(a=>a.id===id);
 assert(p&&p.fictional&&p.kind==='adult');
 assert(first.adult&&first.fictional);
 assert.equal(first,SchoolCharacterProfiles.get(p),'stable identity before visit');
 const floor=SchoolWorld.floorZones.find(f=>f.id===(p.floor||0));
 const points=p.waypoints?.length?p.waypoints:[p];
 // Include the end-to-start wrap. Physical geometry does not become an
 // obstacle for the existing avatar navigation footprint.
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],steps=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.1));
  for(let n=0;n<=steps;n++){
   const x=a.x+(b.x-a.x)*n/steps,z=a.z+(b.z-a.z)*n/steps;
   assert(x>floor.minX&&x<floor.maxX&&z>floor.minZ&&z<floor.maxZ,id+' outside assigned fictional floor');
   assert(!SchoolWorld.colliders.some(o=>Math.hypot(Math.max(0,Math.abs(x-o.x)-o.w/2),Math.max(0,Math.abs(z-o.z)-o.d/2))<.27),id+' route intersects collision');
   supportRouteSamples++;
  }
 }
}
console.log('Character poses, support avatar identity and '+supportRouteSamples+' support-route geometry samples pass.');
