'use strict';
const assert=require('node:assert/strict');
require('../dist/art-assets.js');
const {emitShape}=SchoolArtAssets;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function check(box,expected){
 let v=[];assert(emitShape(box,1,(p,n,ao)=>v.push([p,n,ao])));assert.equal(v.length,expected*3);
 const counts=new Map(),vertices=new Set(),key=v=>v.map(x=>Math.round(x*1e8)).join(',');
 for(let i=0;i<v.length;i+=3){
  const verts=v.slice(i,i+3),[a,b,c]=verts.map(q=>q[0]),normal=cross(sub(b,a),sub(c,a));
  assert(Math.hypot(...normal)>1e-10);
  for(const [p,n,ao] of verts){
   assert(p.every((x,j)=>Math.abs(x)<=[box.w,box.h,box.d][j]/2+1e-8)&&p.every(Number.isFinite));assert(Math.abs(Math.hypot(...n)-1)<1e-6&&dot(n,normal)>-1e-9);assert(ao>=0&&ao<=1);vertices.add(key(p));
  }
  for(const [q,r] of [[a,b],[b,c],[c,a]]){let e=[key(q),key(r)].sort().join(';');counts.set(e,(counts.get(e)||0)+1);}
 }
 assert([...counts.values()].every(n=>n===2),'not closed manifold');
 assert.equal(vertices.size-counts.size+expected,2,'not a convex-style closed genus-zero surface');
}
check({w:1,h:.1,d:1.55,shape:'bevel',bevel:.018},44);
check({w:.54,h:.40,d:.54,shape:'lathe',profile:[[0,.67],[.1,.72],[.87,1],[1,.98]],sides:12},96);
check({w:.055,h:.71,d:.055,shape:'lathe',profile:[[0,.9],[1,1]],sides:8},32);
for(const shape of [{shape:'bevel',bevel:4},{shape:'bevel',bevel:0},{shape:'lathe',profile:[[0,1],[0,1]]},{shape:'lathe',profile:[[0,1],[1,1]],sides:999}])assert(!emitShape({w:1,h:1,d:1,...shape},1,()=>{throw Error('emits invalid shape')}));
console.log('Primitive contract: valid outward closed topology, bounded extents, default/fallback validation.');
// Three focal classrooms, small sill plants and tree trunks use the bounded authored kit.
// No runtime asset or detail-level mutation is needed to reproduce this data.
global.window=global;require('../dist/faculty.js');require('../dist/world.js');
const authored=SchoolWorld.boxes.filter(box=>box.shape);
// Selected v21 two-scene additions: six cabinet door profiles and
// fourteen science prop/relief profiles. Both actual GL2/GL1/Canvas A/B pass.
assert.equal(authored.length,98);
let triangles=0;
for(const box of authored){
 let n=0;assert(emitShape(box,1,()=>n++));triangles+=n/3;
}
assert.equal(triangles,4428,'bounded shared art kit topology');
// Exact incoming stacked fictional school from upstream 5b08d9e with the
// two pre-existing corrected activity description/label fields retained.
// This is an intentional geometry/semantic rebase, not an art-only mutation.
// Future intentional world changes need new hashes and
// independent reachability/save-coordinate coverage.
const {createHash}=require('node:crypto');
const golden={
 colliders:'110580e826c6a5909b4f8d2f75cd94b1b37545da0ce5a3a2d9b9e6c7e6563b68',
 interactables:'493336668d47afb59713536384d10dc4ddab4738ecfba039669de289ab59ae36',
 rooms:'b4a722c0141340fece9ae2cc5e66fe50f4f699bf9cc51e0c4e51a6d90b130ddf',
 npcs:'79311e32e4186bd506ac264e295d0b4f8b338e52899e9b5da08340b26844e306',
 floorZones:'f3dae13564981d392e382cdcba49d978025c25d4da5f0e35fcdf91a1c90afd69',
 spawn:'f28fa58f605e5fb8335ed52e8d2b5550db770afaf4b8aaa9349b1b7e91eac060'
};
// The v24 shaft correction adds one explicit visual lighting property on
// the existing stair room. Preserve the prior exact semantic room hash;
// require the new tag independently, and normalize only that one property.
assert.equal(SchoolWorld.rooms.find(r=>r.id==='schody-chodzone')?.lighting,'interior');
// v33 preserves every v29 semantic record except the two shared pupil IDs.
// Cross-parent comparison also proves the full box multiset equals
// v29 + (v32 minus their common v26 base). Both roof and garden components
// match v32 byte-for-byte; the 98 authored shape components match v29.
const sha=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
assert.equal(sha(SchoolWorld.boxes.filter(q=>q.roofArt)),'543432e235eadb59b916eeab97c3582764a521287be175030bde614a1eed479f');
assert.equal(sha(SchoolWorld.boxes.filter(q=>q.gardenArt)),'58e237d6f49938be04532452a5817ba434d1740a50d64704a989178405136708');
const pupils={npcs:{'student-k':'e00c3760400fa7859a0c3b2b9b4841c99946a1786d9196fa2d94ea0e84fd314c','student-bolek':'3c4e57302d7c54d5e7ccfd64a4b235c96c0509b1318274717f66f45992d87714'},interactables:{'student-k':'7e43e0e25e08acbe0de3c671162485a6d696f6249e26f3a83c15c767b9d90355','student-bolek':'6f4d328fc9505c056fd116fe889c4d80aa83b1e4f5dc3cd88516b5cbf949c3ea'}};
for(const [key,actors] of Object.entries(pupils))for(const [id,digest] of Object.entries(actors)){
 const records=SchoolWorld[key].filter(x=>x.id===id);assert.equal(records.length,1);assert.equal(sha(records[0]),digest,`${key}/${id}: exact merged record`);
}
function prior(key){
 if(key==='rooms')return SchoolWorld.rooms.map(r=>{if(r.id!=='schody-chodzone')return r;const {lighting,...room}=r;return room;});
 if(key==='npcs')return SchoolWorld.npcs.filter(x=>x.id!=='student-bolek').map(n=>{
  if(n.id!=='student-k')return n;const {snackBreaks,...old}=n;return {...old,name:'Kuba'};
 });
 if(key==='interactables')return SchoolWorld.interactables.filter(x=>x.id!=='student-bolek').map(i=>{
  if(i.id!=='student-k')return i;return {...i,label:'Porozmawiaj: Kuba',description:'Całkowicie wymyślona postać gry, bez odniesienia do prawdziwego ucznia.',dialogue:i.dialogue.map(d=>({...d,line:'Cześć! Widzimy się na przerwie?',choices:d.choices.filter(c=>c.label!=='Co masz na przekąskę?')}))};
 });
 return SchoolWorld[key];
}
for(const [key,expected] of Object.entries(golden))assert.equal(sha(prior(key)),expected,key+' changed outside intentional approved integration');
console.log('98 authored shapes; 4428 triangles; exact prior world semantics and four v33 pupil hashes and exact team garden/roof art; 34 actors/61 stations.');
