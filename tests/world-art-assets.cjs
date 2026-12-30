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
// Art-only geometry from v16 (338bd87), after the deliberate upstream
// support-staff addition (1ba4e6a, exact 3 actors and 2 new interactions;
// bufet label), followed by one fictional student and one station (f08501c).
// Future intentional world changes need new hashes and
// independent reachability/save-coordinate coverage.
const {createHash}=require('node:crypto');
const golden={
 colliders:'c77e00d78e31c5f5cfa4e6cbf08d147dd71bcdb1e5a1f19c12b1203827d81d0f',
 interactables:'df065d329f08cc896109ea5957c7efb791595a03ff1ff1b4efe9fd8437d81468',
 rooms:'28c13a60003cc8fcd9dad1c9c4fea710b30603a581f791317b2a64ff796b3ed2',
 npcs:'a88e79cacc235cce93f34286592d5b2aaf94cc3b53a899fafb8fb302e5f848ef',
 floorZones:'710df96666735a46161e1e7327608e6f403b63afd9fce18560b3e73674db2a58',
 spawn:'f28fa58f605e5fb8335ed52e8d2b5550db770afaf4b8aaa9349b1b7e91eac060'
};
for(const [key,expected] of Object.entries(golden))
 assert.equal(createHash('sha256').update(JSON.stringify(SchoolWorld[key])).digest('hex'),expected,key+' changed in art-only checkpoint');
console.log('98 authored shapes; 4428 triangles; approved 33-actor/59-station semantic baseline preserved.');
