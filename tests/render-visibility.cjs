'use strict';
const assert=require('node:assert/strict');require('../dist/render-visibility.js');
const V=SchoolRenderVisibility,cam={x:0,y:1.55,z:0,pitch:0,yaw:0,renderStanding:true},view=V.cameraPlanes(cam,1.5);
const actor=(x,z,options={})=>V.actorBounds({x,z,...options},1,0);
const wall=(x,y,z,w,h,d,extra={})=>V.wallBox({kind:'wall',x,y,z,w,h,d,...extra});
assert(V.standingEye(view,0));
assert(!V.standingEye(V.cameraPlanes({...cam,renderStanding:false},1.5),0));
assert(!V.standingEye(V.cameraPlanes({...cam,renderStanding:undefined},1.5),0));
assert(!V.standingEye(V.cameraPlanes({...cam,renderStanding:false,y:1.77},1.5),0),'reduced-motion jump');
assert(!V.standingEye(V.cameraPlanes({...cam,renderStanding:false,y:1.62},1.5),0),'crouch transition');assert(!V.standingEye(V.cameraPlanes({...cam,y:1.19},1.5),0));
assert(!V.standingEye(V.cameraPlanes({...cam,y:2.08},1.5),0));
assert(!V.actorBounds({x:0,z:5,seated:true},1,0));
assert(!V.actorBounds({x:0,z:5,galleryPreview:true},1,0));
assert(V.frustumVisible(actor(0,5),view));assert(!V.frustumVisible(actor(0,-5),view));
assert(!V.frustumVisible(actor(15,5),view));assert(V.frustumVisible(actor(3.9,5),view),'partially visible actor');
assert(!V.frustumVisible(actor(0,5),V.cameraPlanes({...cam,pitch:1.4},1.5)));
assert(V.frustumVisible(actor(0,1),view),'near-plane crossing must keep actor');
assert.equal(V.cameraPlanes({...cam,pitch:Infinity},1.5),null);assert(V.frustumVisible(actor(0,5),null));
assert.equal(wall(0,1,3,4,3,.2,{rotZ:.1}),null);assert.equal(wall(0,1,3,4,3,.2,{shape:'bevel'}),null);
const full=wall(0,1.5,2,4,3,.2);assert(V.coveredBy(actor(0,5),view,[full]));
assert(!V.coveredBy(actor(0,5),view,[wall(0,.5,2,4,1,.2)]),'low wall cannot hide head');
assert(!V.coveredBy(actor(0,5),view,[wall(0,1.5,7,4,3,.2)]),'wall behind actor');
assert(!V.coveredBy(actor(0,1),view,[full]),'near actor');
assert(!V.coveredBy(actor(0,5),view,[wall(-1,1.5,2,2,3,.2),wall(1,1.5,2,2,3,.2)]),'two partial occluders must fail open');
assert(!V.coveredBy(actor(0,5),view,[wall(0,1.5,0,4,3,.2)]),'inside wall');
assert(!V.coveredBy(actor(0,5),null,[full]));
// Independent segment intersection via parametric axis boundary intersections,
// not the candidate slab implementation. For every admitted proof in a random
// test, interior samples throughout the covered actor AABB must cross an opaque
// actual (unshrunk) wall after the near plane and before the vertex.
let seed=12345678;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
function exactPointHit(p,eye,view,w){
 const d=p.map((v,i)=>v-eye[i]),forward=d.reduce((s,v,i)=>s+v*view.forward[i],0),ts=[0,1,(view.near+.01)/forward];
 for(let i=0;i<3;i++)if(Math.abs(d[i])>1e-8){ts.push((w.rawLo[i]-eye[i])/d[i],(w.rawHi[i]-eye[i])/d[i]);}
 ts.sort((a,b)=>a-b);
 for(let i=1;i<ts.length;i++){
  const t=(ts[i]+ts[i-1])*.5;if(t<=0||t>=1||t*forward<=view.near+.005)continue;
  if(eye.every((e,k)=>e+t*d[k]>w.rawLo[k]&&e+t*d[k]<w.rawHi[k]))return true;
 }return false;
}
let proofs=0;
for(let i=0;i<1000;i++){
 const c={x:rnd()*2-1,y:1.4+rnd()*.4,z:rnd()*.5,pitch:rnd()*.4-.2,yaw:rnd()*.3-.15},v=V.cameraPlanes(c,.8+rnd()*1.1),
  a=actor(rnd()*4-2,3+rnd()*7),w=wall(rnd()*4-2,1.65+rnd()*.4,1+rnd()*2,1.5+rnd()*5,2.2+rnd()*1.7,.1+rnd()*.15);
 if(!V.coveredBy(a,v,[w]))continue;
 proofs++;
 for(let k=0;k<100;k++){const p=a.lo.map((x,j)=>x+(a.hi[j]-x)*rnd());assert(exactPointHit(p,v.eye,v,w));}
}
assert(proofs>50);console.log(JSON.stringify({proofs,interiorRays:100*proofs,frustum:'pass',standingGate:'pass',fallbacks:'pass'}));
