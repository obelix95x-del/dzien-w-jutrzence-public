'use strict';
// Stable pose readability at both mesh extremes: carried props move with
// their supporting side, a relaxed arm is separate and both feet stay planted.
const assert=require('node:assert/strict');
global.window=global;
for(const name of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer'])require('../dist/'+name);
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
// Three support actors and two students came from upstream. Stable profiles
// must classify each fictional actor correctly before a first world visit.
assert.equal(SchoolWorld.npcs.length,34);
assert.equal(SchoolWorld.interactables.length,61);
let supportRouteSamples=0;
for(const id of ['canteen-worker','cleaner-one','cleaner-two','student-k','student-bolek']){
 const first=SchoolCharacterProfiles.get({id}),p=SchoolWorld.npcs.find(a=>a.id===id);
 const student=id.startsWith('student-');
 assert(p&&p.fictional&&p.kind===(student?'student':'adult'));
 assert(first.adult===!student&&first.fictional);
 if(student){
  const station=SchoolWorld.interactables.find(s=>s.id===id);
  assert(station?.npcId===id&&station.dialogue?.[0]?.choices.length===(id==='student-k'?3:5));
  assert.equal(first.build,id==='student-k'?1.62:.84);
  let prev=0;
  for(const detail of [.52,.83,1.34]){
   const m=SchoolRenderer.inspectCharacterMesh(p,detail,0);
   assert(m.profile===first&&!m.fallback&&m.mesh.length>=prev&&m.mesh.length/12<=30000);
   for(let i=0;i<m.mesh.length;i+=12)assert(Math.abs(Math.hypot(m.mesh[i+3],m.mesh[i+4],m.mesh[i+5])-1)<.0001);
   prev=m.mesh.length;
  }
 }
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
console.log('Character poses, incoming synthetic avatar identity and '+supportRouteSamples+' independent incoming route geometry samples pass.');
