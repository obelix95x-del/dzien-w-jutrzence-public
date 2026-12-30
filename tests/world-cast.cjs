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
console.log('Character poses: planted feet, carried props and LOD continuity pass.');
