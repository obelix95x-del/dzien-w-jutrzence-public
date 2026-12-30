/* Authored, local-coordinate static prop primitives, generation only. No DOM,
 * no WebGL, no scene mutation. Callers transform and color using their common
 * render path. All vertices lie within the declared display box. */
(function(global){
'use strict';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,t)=>a.map(v=>v*t);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>mul(v,1/(Math.hypot(...v)||1));
const axis=(i,s=1)=>[+(i===0)*s,+(i===1)*s,+(i===2)*s];
function triangle(emit,a,b,c,n,ao=.96){
 // n is one flat vector or three smooth vectors.
 const normals=Array.isArray(n[0])?n:[n,n,n];
 const positive=dot(cross(sub(b,a),sub(c,a)),add(add(normals[0],normals[1]),normals[2]))>=0;
 emit(a,normals[0],ao);
 emit(positive?b:c,positive?normals[1]:normals[2],ao);
 emit(positive?c:b,positive?normals[2]:normals[1],ao);
}
function face(emit,a,b,c,d,n,ao){triangle(emit,a,b,c,n,ao);triangle(emit,a,c,d,n,ao);}
function bevel(emit,half,r){
 const v=(fixed,sign,outer)=>half.map((h,i)=>sign[i]*(i===fixed&&outer?h:h-r));
 const sides=[-1,1];
 // Central face quads.
 for(let i=0;i<3;i++)for(const d of sides){
  const u=(i+1)%3,k=(i+2)%3;
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([U,K])=>v(i,axis(i,d).map((w,j)=>j===u?U:j===k?K:w),true));
  face(emit,...corners,axis(i,d),d<0&&i===1?.93:.98);
 }
 // Twelve flat chamfers, each with a normal halfway between faces.
 for(let i=0;i<3;i++)for(let j=i+1;j<3;j++)for(const a of sides)for(const b of sides){
  const k=3-i-j;
  const vert=(fixed,c)=>v(fixed,[0,0,0].map((_,l)=>l===i?a:l===j?b:c),true);
  face(emit,vert(i,-1),vert(j,-1),vert(j,1),vert(i,1),norm(add(axis(i,a),axis(j,b))),.96);
 }
 // Eight trihedral corners close the manifold.
 for(const x of sides)for(const y of sides)for(const z of sides){
  const s=[x,y,z];triangle(emit,v(0,s,true),v(1,s,true),v(2,s,true),norm(s),.96);
 }
}
function lathe(emit,half,profile,sides){
 const [x,y,z]=half,angles=Array.from({length:sides},(_,i)=>i*Math.PI*2/sides);
 const ring=(row,a)=>[x*row[1]*Math.cos(a),y*(2*row[0]-1),z*row[1]*Math.sin(a)];
 const sideNormal=(j,a)=>{const prev=profile[Math.max(0,j-1)],next=profile[Math.min(j+1,profile.length-1)],dr=(next[1]-prev[1])/(2*y*(next[0]-prev[0]));
  return norm([Math.cos(a)/x,-dr,Math.sin(a)/z]);};
 for(let j=1;j<profile.length;j++)for(let i=0;i<sides;i++){
  const a=angles[i],b=angles[(i+1)%sides],v0=ring(profile[j-1],a),v1=ring(profile[j-1],b),v2=ring(profile[j],b),v3=ring(profile[j],a),n0=sideNormal(j-1,a),n1=sideNormal(j-1,b),n2=sideNormal(j,b),n3=sideNormal(j,a);
  triangle(emit,v0,v1,v2,[n0,n1,n2]);triangle(emit,v0,v2,v3,[n0,n2,n3]);
 }
 for(const j of [0,profile.length-1]){
  const n=axis(1,j===0?-1:1),row=profile[j],center=[0,y*(2*row[0]-1),0];
  for(let i=0;i<sides;i++)triangle(emit,center,ring(row,angles[i]),ring(row,angles[(i+1)%sides]),n);
 }
}
function emitShape(box,_detail,emit){
 if(!box||typeof emit!=='function'||![box.w,box.h,box.d].every(n=>Number.isFinite(n)&&n>0))return false;
 const half=[box.w/2,box.h/2,box.d/2];
 if(box.shape==='bevel'){
  // All authored radii are explicitly bounded and nonzero. Reject before
  // emitting anything, so the caller can draw its original box instead.
  const r=box.bevel;
  if(!Number.isFinite(r)||r<=0||r>=Math.min(...half)*.9)return false;
  bevel(emit,half,r);return true;
 }
 if(box.shape==='lathe'){
  const p=box.profile,n=box.sides??10;
  if(!Number.isInteger(n)||n<6||n>16||!Array.isArray(p)||p.length<2||p.length>5)return false;
  if(!p.every((r,i)=>Array.isArray(r)&&r.length===2&&r.every(Number.isFinite)&&r[0]>=0&&r[0]<=1&&r[1]>0&&r[1]<=1&&(!i||r[0]>p[i-1][0]))||p[0][0]!==0||p[p.length-1][0]!==1)return false;
  lathe(emit,half,p,n);return true;
 }
 return false;
}
global.SchoolArtAssets=Object.freeze({emitShape});
})(typeof window==='undefined'?globalThis:window);
