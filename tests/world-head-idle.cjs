'use strict';
// V18 isolated head-idle proof, no DOM or source asset loading.
const assert=require('node:assert/strict');
global.window=global;for(const mod of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer'])require('../dist/'+mod+'.js');
const R=SchoolRenderer;
for(const t of [NaN,Infinity,-Infinity])assert.deepEqual(R.inspectHeadPose(t,0,0,false),[0,0]);
let samples=0;
for(let i=0;i<503;i+=7)for(let t=0;t<=18;t+=.25){
 const a=R.inspectHeadPose(t,i,0,false);
 assert.deepEqual(a,R.inspectHeadPose(t,i,0,false));
 assert(Math.abs(a[0])<=.06000001&&Math.abs(a[1])<=.03500001);
 assert.deepEqual(R.inspectHeadPose(t,i,0,true),[0,0]);
 assert.deepEqual(R.inspectHeadPose(t,i,1,false),[0,0]);
 const b=R.inspectHeadPose(t,i,.5,false);
 assert(Math.abs(b[0]-a[0]*.25)<1e-10&&Math.abs(b[1]-a[1]*.25)<1e-10);
 samples++;
}
const pose=[.060,-.035];
for(const [p,n,k,b] of [[[.2,1.4,.1],[0,1,0],27,0],[[0,1.6,.1],[0,0,1],24,1],[[0,1.410,.1],[0,0,1],24,0]]){
 const q=R.inspectHeadTransform(p,n,k,b,pose);
 assert.deepEqual(q.p,p);assert.deepEqual(q.n,n);
}
let maxShift=0;for(const actor of SchoolWorld.npcs){
 const {mesh}=R.inspectCharacterMesh(actor,1.34,0);
 for(let i=0;i<mesh.length;i+=12){
  const pos=mesh.slice(i,i+3),normal=mesh.slice(i+3,i+6),kind=mesh[i+9],bone=mesh[i+11];
  for(const a of [-.060,.060])for(const b of [-.035,.035]){
   const q=R.inspectHeadTransform(pos,normal,kind,bone,[a,b]);
   const dx=Math.hypot(...q.p.map((x,j)=>x-pos[j]));maxShift=Math.max(maxShift,dx);
   assert(q.p.every(Number.isFinite)&&q.n.every(Number.isFinite));
   assert(Math.abs(Math.hypot(...q.n)-Math.hypot(...normal))<1e-6);
  }
 }
}
assert(maxShift<.048,'idle bound exceeds conservative budget');
console.log(JSON.stringify({actors:SchoolWorld.npcs.length,poseSamples:samples,maxShiftMetres:maxShift,yawBound:.060,pitchBound:.035}));
