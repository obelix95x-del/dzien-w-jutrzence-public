/* Clothing contract for fictional, synthetic adult mannequins only.
 * Test the generated mesh, not a string search or visual screenshot hash.
 */
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
require(path.join(__dirname,'../dist/character-body.js'));
const base={id:'synthetic-wardrobe-fixture',adult:true,build:1.04,skin:'#cd9d86',shirt:'#d4d7de',jacket:'#284c68',
  pants:'#526375',shoes:'#4a4232',accent:'#daa638',shoeSole:'#b9b2ad',accessory:'none'};
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const shade=(color,m)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(color.slice(i,i+2),16)*m))).toString(16).padStart(2,'0')).join('');
function wardrobe(profile,detail){
 const vertices=[];
 SchoolCharacterBody.build({put(p,n,c,k,ao,b){vertices.push({p,n,c,k,ao,b});}},profile,detail);
 assert.equal(vertices.length%3,0);
 for(const e of vertices){
  assert(e.p.every(Number.isFinite));
  assert(Math.abs(Math.hypot(...e.n)-1)<1e-8||Math.hypot(...e.n)<1e-8);
  assert(/^#[\da-f]{6}$/i.test(e.c));assert(e.ao>=0&&e.ao<=1);
  assert([0,1,2,3,4].includes(e.b));assert([24,26,27,28].includes(e.k));
 }
 return vertices;
}
function clothColors(mesh){return new Set(mesh.filter(v=>v.k===27).map(v=>v.c));}
function triangles(mesh,pred){const tris=[];for(let i=0;i<mesh.length;i+=3){let t=mesh.slice(i,i+3);if(t.every(pred))tris.push(t);}return tris;}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((v,k,i)=>v+k*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function onTriangle(p,t){
 const [a,b,c]=t.map(v=>v.p),u=sub(b,a),v=sub(c,a),w=sub(p,a),n=cross(u,v),n2=dot(n,n);
 if(n2<1e-14)return false;
 const plane=dot(n,w)/Math.sqrt(n2);if(Math.abs(plane)>.0022)return false;
 const uu=dot(u,u),uv=dot(u,v),vv=dot(v,v),wu=dot(w,u),wv=dot(w,v),den=uu*vv-uv*uv;
 const s=(wu*vv-wv*uv)/den,t0=(wv*uu-wu*uv)/den;
 // Allow ~1.4mm normal extrusion at the edge, including smooth normals.
 return s>=-.12&&t0>=-.12&&s+t0<=1.12;
}
function verifySeams(mesh,profile){
 const hem=shade(profile.pants,.88),seams=triangles(mesh,v=>v.k===27&&v.c===hem&&(v.b===1||v.b===2));
 const base=triangles(mesh,v=>v.k===27&&v.c!==hem&&v.c!==shade(profile.pants,.95)&&(v.b===1||v.b===2));
 assert(seams.length>=80&&seams.length<180,'two fitted trouser seams, bounded tessellation');
 for(const t of seams){
  // True narrow strips, not decorative polygons floating a long way
  // off the garment or geometry covering the surface.
  assert(t.every(v=>v.b===t[0].b),'all vertices stitched to the same leg rig');
  const area2=Math.hypot(...cross(sub(t[1].p,t[0].p),sub(t[2].p,t[0].p))),maxEdge=Math.max(distance(t[0].p,t[1].p),distance(t[0].p,t[2].p),distance(t[1].p,t[2].p));assert(area2/maxEdge<.004);
  assert(t.every(v=>v.p[1]>.11&&v.p[1]<.81),'stitch stays between trouser hem and waist');
  // Each emitted vertex must remain on the actual garment triangle,
  // including when it crosses a tessellation diagonal.
  for(const a of t){
   const nearby=base.some(v=>v[0].b===a.b&&onTriangle(a.p,v));
   assert(nearby,'no detached trouser stitch');
  }
 }
 const fox=triangles(mesh,v=>v.k===28&&v.c===shade(profile.shoeSole,.82));
 assert.equal(fox.length,80,'continuous sole trim follows all ten sections on both shoes');
 for(const t of fox)assert(t.every(v=>v.p[1]<.05),'sole detailing stays on the sole');
}
const results=[];
for(const outfit of ['tee','shirt','sports','hoodie','blazer','cardigan','polo','sweater']){
 const p={...base,outfit};
 const lo=wardrobe(p,.52),mid=wardrobe(p,.83),hi=wardrobe(p,1.34);
 assert(lo.length<mid.length&&mid.length<hi.length&&hi.length<=24000,'strict wardrobe-only LOD budget');
 assert(!lo.some(e=>e.c===shade(p.pants,.88)&&e.k===27),'distant LOD leaves out tiny stitch geometry');
 assert(clothColors(hi).size>=clothColors(mid).size+8,'close-up includes graduated fabric tones');
 verifySeams(hi,p);
 results.push({outfit,vertices:[lo.length,mid.length,hi.length],clothColors:clothColors(hi).size});
}
const a=wardrobe({...base,outfit:'cardigan',fabric:'rib-knit'},1.34),
 b=wardrobe({...base,outfit:'cardigan',fabric:'softshell'},1.34);
assert.deepEqual(a.filter(v=>v.k===24),b.filter(v=>v.k===24),'changing a textile must not alter skin or anatomy');
assert.notDeepEqual(a.filter(v=>v.k===27).map(v=>v.c),b.filter(v=>v.k===27).map(v=>v.c),'fabric matters visually');
assert.deepEqual(a,wardrobe({...base,outfit:'cardigan',fabric:'rib-knit'},1.34),'wardrobe deterministic across repeated loads');
console.log(JSON.stringify({status:'OK',fixtures:results,noChangedSkin:true,conformingSeams:true,deterministic:true},null,2));
