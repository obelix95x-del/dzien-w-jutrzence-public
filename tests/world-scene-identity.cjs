'use strict';
// Selected v21 original decorative scene fixtures. Guard actual emitted
// surface bounds in both first-bay banks and the existing science studio;
// no new collision, room, seat, station or sign dependencies.
const assert=require('node:assert/strict'),crypto=require('node:crypto');
global.window=global;for(const m of ['faculty','world','art-assets'])require('../dist/'+m+'.js');
const w=SchoolWorld,e=SchoolArtAssets.emitShape,eps=.002;
const sha=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
assert.equal(sha(w.seats),'84fa8921f5c957b3dda94ff7e46806e9f7a0f403a6b763aa096604411299da07');
assert.equal(sha(w.signs),'574bb60b84cb0e8c56d229aa1ac352a2bd56f7aa623cfe46ffb6118f0edaca0d');
assert.equal(w.boxes.length,4595);
assert.equal(w.boxes.filter(b=>b.shape).length,98);

const bank=w.colliders.filter(b=>Math.abs(b.z-6.97)<1e-8&&Math.abs(Math.abs(b.x)-2.57)<1e-8);
assert.equal(bank.length,2);
assert(bank.every(b=>b.w===.46&&b.d===1.55));
function bounds(box){
 let pts=[];
 if(box.shape){assert(e(box,1,(v,n)=>{assert(v.every(Number.isFinite)&&n.every(Number.isFinite));assert(v.every((q,i)=>Math.abs(q)<=[box.w,box.h,box.d][i]/2+1e-8));assert(Math.abs(Math.hypot(...n)-1)<1e-5);pts.push(v);}));}
 else for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1])pts.push([sx*box.w/2,sy*box.h/2,sz*box.d/2]);
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],rz=box.rotZ||0,rx=box.rotX||0;
 for(let [x,y,z] of pts){if(rz){const c=Math.cos(rz),s=Math.sin(rz);[x,y]=[c*x-s*y,s*x+c*y];}if(rx){const c=Math.cos(rx),s=Math.sin(rx);[y,z]=[c*y-s*z,s*y+c*z];}
  const p=[box.x+x,box.y+y,box.z+z];for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}}
 return [...lo,...hi];
}
const inside=(b,c)=>b[0]>=c.x-c.w*.5-eps&&b[3]<=c.x+c.w*.5+eps&&b[2]>=c.z-c.d*.5-eps&&b[5]<=c.z+c.d*.5+eps;
const cabinets=w.boxes.filter(b=>['furniture','board'].includes(b.kind)&&bank.some(c=>Math.abs(b.x-c.x)<c.w*.5+eps&&Math.abs(b.z-c.z)<c.d*.5+eps&&inside(bounds(b),c)));
assert.equal(cabinets.length,48);assert.equal(cabinets.filter(b=>b.shape==='bevel').length,6);
assert(cabinets.every(b=>bank.some(c=>inside(bounds(b),c))));
const roof=w.boxes.filter(b=>b.kind==='roof'&&Math.abs(b.x)<.95&&b.y>3.32&&b.z>=5.25&&b.z<=7.60&&b.d<2);
assert.equal(roof.length,10);assert(roof.every(b=>bounds(b)[1]>=3.32-1e-8));
const prop=w.boxes.filter(b=>b.x>=-8.885&&b.x<=-8.075&&b.z>=10.59&&b.z<=10.945&&b.y>=.8325&&b.y<=1.50);
assert.equal(prop.length,11);
for(const b of prop){const q=bounds(b);assert(q[0]>=-8.885-eps&&q[3]<=-8.075+eps&&q[2]>=10.56-eps&&q[5]<=11.025+eps&&q[1]>=.8325-eps&&q[4]<=1.50+eps);}
const base=prop.find(b=>b.shape==='bevel'&&Math.abs(b.x+8.46)<1e-8);
assert(base&&Math.abs(bounds(base)[1]-.8325)<.002,'decorative base floating above worktop');
const relief=w.boxes.filter(b=>b.kind==='board'&&b.x>=-12.225&&b.x<=-9.495&&b.z>=8.44&&b.z<=8.64&&b.y>=1.34&&b.y<=2.74);
assert.equal(relief.length,14);
for(const b of relief){const q=bounds(b);assert(q[0]>=-12.225-eps&&q[3]<=-9.495+eps&&q[2]>=8.44-eps&&q[5]<=8.64+eps&&q[1]>=1.34-eps&&q[4]<=2.74+eps);}
assert.equal(prop.filter(b=>b.shape).length,9);assert.equal(relief.filter(b=>b.shape).length,5);
const fixtures=[...cabinets,...roof,...prop,...relief],set=new Set(fixtures);
assert.equal(set.size,83);
const additions=fixtures.map(b=>{const q=bounds(b);return{x:(q[0]+q[3])/2,y:(q[1]+q[4])/2,z:(q[2]+q[5])/2,w:q[3]-q[0],h:q[4]-q[1],d:q[5]-q[2]};});
function hit(p,q,b){let lo=0,hi=1;for(const [i,k,dim] of [[0,'x','w'],[1,'y','h'],[2,'z','d']]){
 const delta=q[i]-p[i],low=b[k]-b[dim]*.5,high=b[k]+b[dim]*.5;
 if(Math.abs(delta)<1e-9){if(p[i]<low||p[i]>high)return false;}else{const u=(low-p[i])/delta,v=(high-p[i])/delta;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>hi)return false;}
}return lo<.99999&&hi>0;}
const rest=w.boxes.filter(b=>!set.has(b)&&!b.rotX&&!b.rotZ);
// Exact 25 retired authored v19 fixture AABBs (18 locker pieces, first
// lintel, six microscope blocks) establish a *comparison* baseline for
// visibility. They are never emitted or added to the actual scene. One
// low close-up chemistry label ray was already blocked by the old optic;
// do not misclassify that old obstruction as a new visual regression.
const retired=[
 [-8.46,0.89,10.77,0.35,0.052,0.32],
 [-8.57,1.09,10.77,0.075,0.36,0.076],
 [-8.5,1.29,10.77,0.2,0.07,0.07],
 [-8.41,1.29,10.77,0.078,0.24,0.078],
 [-8.46,1.04,10.77,0.24,0.037,0.24],
 [-8.44,1.068,10.76,0.14,0.012,0.07],
 [0,3.43,7.6,5.8,0.22,0.27],
 [-2.57,0.92,6.45,0.41,1.64,0.49],
 [-2.335,1.1,6.59,0.042,0.14,0.037],
 [-2.34,1.57,6.45,0.035,0.038,0.2],
 [-2.57,0.92,6.97,0.41,1.64,0.49],
 [-2.335,1.1,7.11,0.042,0.14,0.037],
 [-2.34,1.57,6.97,0.035,0.038,0.2],
 [-2.57,0.92,7.49,0.41,1.64,0.49],
 [-2.335,1.1,7.63,0.042,0.14,0.037],
 [-2.34,1.57,7.49,0.035,0.038,0.2],
 [2.57,0.92,6.45,0.41,1.64,0.49],
 [2.335,1.1,6.59,0.042,0.14,0.037],
 [2.34,1.57,6.45,0.035,0.038,0.2],
 [2.57,0.92,6.97,0.41,1.64,0.49],
 [2.335,1.1,7.11,0.042,0.14,0.037],
 [2.34,1.57,6.97,0.035,0.038,0.2],
 [2.57,0.92,7.49,0.41,1.64,0.49],
 [2.335,1.1,7.63,0.042,0.14,0.037],
 [2.34,1.57,7.49,0.035,0.038,0.2]
].map(([x,y,z,w,h,d])=>({x,y,z,w,h,d}));
const baselineOccluders=rest.concat(retired);
const cases=[
 {eyes:[[0,1.60,1.75],[.56,1.62,4.52],[0,1.72,3.8],[0,1.62,6.0]],signs:w.signs.filter(s=>s.z>0&&s.z<16.8&&Math.abs(s.x)<3&&s.y>1.5)},
 {eyes:[[-4.3,1.60,10.8],[-9.2,1.64,11.5],[-6.9,1.42,10.63],[-7.15,1.42,9.20]],signs:w.signs.filter(s=>s.z>8.3&&s.z<16.9&&s.x<-2.9)}
];
let clear=0,newlyBlocked=0;
for(const {eyes,signs} of cases)for(const c of eyes)for(const s of signs){
 if((c[0]-s.x)*s.normal.x+(c[2]-s.z)*s.normal.z<=0)continue;
 for(let i=-2;i<=2;i++){const q=[s.x+s.normal.z*i*s.width*.12+s.normal.x*.001,s.y,s.z-s.normal.x*i*s.width*.12+s.normal.z*.001];
  if(baselineOccluders.some(b=>hit(c,q,b)))continue;
  clear++;
  if(additions.some(b=>hit(c,q,b)))newlyBlocked++;
 }
}
assert.equal(clear,546,'retained old-clear approach/close-up sign samples');
assert.equal(newlyBlocked,0,'fixture occludes an otherwise-clear sign sightline');
console.log(JSON.stringify({cabinetFixtures:cabinets.length,ceilingFixtures:roof.length,propPieces:prop.length,wallReliefPieces:relief.length,clearStaticSamples:clear,newlyBlocked,actors:w.npcs.length,stations:w.interactables.length,seats:w.seats.length,colliders:w.colliders.length}));
