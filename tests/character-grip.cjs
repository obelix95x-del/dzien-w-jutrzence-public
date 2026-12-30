'use strict';
// V18 isolated rigid accessory proof. A book/clipboard remains an orthogonal
// solid under the relaxed wrist pose and reaches the synthetic hand instead
// of floating or being sheared with a sleeve.
const assert=require('node:assert/strict');
global.window=global;for(const mod of ['faculty','world','character-profiles','character-body'])require('../dist/'+mod+'.js');
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=v=>Math.hypot(...v),unit=v=>v.map(x=>x/length(v)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rows=[];
for(const actor of SchoolWorld.npcs){
 const p=SchoolCharacterProfiles.get(actor),book=p.accessory==='book';
 if(!book&&p.accessory!=='clipboard')continue;
 for(const detail of [.52,.83,1.34]){
  const emitted=[];SchoolCharacterBody.build({put:(pos,n,col,kind,ao,bone)=>emitted.push({pos,n,kind,bone})},p,detail);
  const fine=detail>=.92,solids=book?(fine?6:4):(fine?7:3),prop=emitted.slice(-36*solids),prism=prop.slice(0,36).map(v=>v.pos),O=prism[0],
   X=sub(prism[1],O),Y=sub(prism[5],O),W=length(X),H=length(Y),x=unit(X),y=unit(Y),z=cross(x,y);
  const D=Math.max(...prism.map(P=>Math.abs(dot(sub(P,O),z))));
  const target=book?[.030,.216,.162]:[.020,.235,.174];
  assert(Math.abs(W-target[0])<1e-8&&Math.abs(H-target[1])<1e-8&&Math.abs(D-target[2])<1e-8,'rigid dimensions changed');
  assert(Math.abs(dot(x,y))<1e-8&&Math.abs(length(z)-1)<1e-8,'prop shear/skew');
  const hands=emitted.slice(0,-36*solids).filter(v=>v.kind===24&&v.bone===4).map(v=>v.pos);
  let nearest=Infinity;
  for(const P of hands){
   const delta=sub(P,O),u=dot(delta,x),v=dot(delta,y),w=dot(delta,z);
   // Distance to the actual held book's top plane rectangle.
   const dist=Math.hypot(u-clamp(u,0,W),v-H,w-clamp(w,-D,0));
   nearest=Math.min(nearest,dist);
  }
  assert(nearest<.018,actor.id+' prop not within grasp at LOD '+detail+' distance '+nearest);
  rows.push({id:actor.id,detail,topContactMetres:nearest});
 }
}
assert(rows.length>=12);
console.log(JSON.stringify({carriers:rows.length/3,variants:rows.length,maxContactGap:Math.max(...rows.map(r=>r.topContactMetres)),rows},null,2));
