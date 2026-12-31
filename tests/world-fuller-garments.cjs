'use strict';
// Two authored fictional fuller profiles. The actual torso surface must not
// swallow either relaxed hand/clipboard or disconnect old garment details.
// This complements the existing all-cast, rigid-grip and formal-tie tests.
const assert=require('node:assert/strict');global.window=global;
for(const m of ['faculty','world','character-profiles','character-body'])require('../dist/'+m+'.js');
const profiles=SchoolWorld.npcs.map(n=>SchoolCharacterProfiles.get(n));
assert.deepEqual(profiles.filter(p=>p.build>1.18).map(p=>[p.id,p.build]).sort(),[['student-k',1.62],['teacher-alfa',1.38]]);
function segment(rows){const skin=rows.findIndex(v=>v[3]===24&&v[5]===0),start=rows.slice(0,skin).findLastIndex(v=>v[5]===2)+1;assert(start>0&&skin>start);const t=rows.slice(start,skin);assert(t.length%3===0&&t.every(v=>v[3]===27&&v[5]===0));return t;}
function zInterval(rows,x,y){const z=[];for(let i=0;i<rows.length;i+=3){const A=rows[i][0],B=rows[i+1][0],C=rows[i+2][0],u=B[0]-A[0],v=B[1]-A[1],w=C[0]-A[0],q=C[1]-A[1],det=u*q-v*w;if(Math.abs(det)<1e-10)continue;const j=((x-A[0])*q-(y-A[1])*w)/det,k=(u*(y-A[1])-v*(x-A[0]))/det;if(j>=-1e-6&&k>=-1e-6&&j+k<=1.000001)z.push(A[2]+j*(B[2]-A[2])+k*(C[2]-A[2]));}return z.length?[Math.min(...z),Math.max(...z)]:null;}
const inside=(t,p)=>{const d=zInterval(t,p[0],p[1]);return d&&p[2]>d[0]+.001&&p[2]<d[1]-.001;};
function samples(rows){const p=rows.map(v=>v[0]);for(let i=0;i<rows.length;i+=3)p.push(rows[i][0].map((x,j)=>(x+rows[i+1][0][j]+rows[i+2][0][j])/3));return p;}
const key=v=>v.map(q=>Math.round(q*1e8)).join(','),shade=(c,m)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*m))).toString(16).padStart(2,'0')).join('');
function connected(t,a,b){const edges=new Map();for(let i=0;i<t.length;i+=3)for(let j=0;j<3;j++){const v=t[i+j],u=t[i+(j+1)%3];if(key(v[0])===key(u[0]))continue;const k=[key(v[0]),key(u[0])].sort().join('|');if(!edges.has(k))edges.set(k,new Set());edges.get(k).add(v[2]);}return [...edges.values()].filter(x=>x.has(a)&&x.has(b)).length;}
const report=[];
const actual=profiles.filter(p=>p.build>1.18),k=actual.find(p=>p.id==='student-k');
// Retain the former v29 bag-only wardrobe check as a reference silhouette.
const classic={...k,build:1.38,accessory:'bag',special:null};
for(const p of [...actual,classic])for(const detail of [.52,.83,1.34]){
 const rows=[];SchoolCharacterBody.build({put:(...args)=>{assert(args[0].every(Number.isFinite)&&args[1].every(Number.isFinite));rows.push(args);}},p,detail);
 const t=segment(rows),widthPts=t.filter(v=>Math.abs(v[0][1]-.985)<.022).map(v=>v[0][0]),waistWidth=Math.max(...widthPts)-Math.min(...widthPts),z=zInterval(t,0,.985),waistDepth=z[1]-z[0];
 if(p.special==='snacks'){
  // Team v32 authored dimensions, sampled at the identical height and LOD.
  const widths={'.52':.7784568011,'.83':.7855955324,'1.34':.7879070589},depths={'.52':.4153070533,'.83':.4229706424,'1.34':.4254647784};
  const key=String(detail).replace(/^0/,'');assert(Math.abs(waistWidth-widths[key])<.003&&Math.abs(waistDepth-depths[key])<.001,'v32 fuller volume lost or excessive');
 }else assert(waistWidth>.54&&waistWidth<.62&&waistDepth>.30&&waistDepth<.36,'fuller waist volume lost or excessive');
 const hands=rows.filter(v=>v[3]===24&&(v[5]===3||v[5]===4)).map(v=>v[0]).filter(v=>v[1]<1.16);assert(hands.length>100);assert(!hands.some(v=>inside(t,v)),'hand buried in torso');
 const row={id:p.id,detail,waistWidth,waistDepth,handSamples:hands.length};
 if(p.accessory==='clipboard'){const prop=rows.slice(-36*(detail>=.92?7:3)),points=samples(prop);assert(!points.some(v=>inside(t,v)),'clipboard intersects torso');row.clipboardSamples=points.length;}
 else {assert.equal(p.accessory,p.special==='snacks'?'snacks':'bag');const bag=rows.slice(rows.findLastIndex(v=>v[5]===4)+1),rear=Math.min(...bag.filter(v=>v[0][1]>=1.0&&v[0][1]<=1.17).map(v=>v[0][2])),back=zInterval(t,0,1.078)[0],protrusion=back-rear;assert(protrusion>.04&&protrusion<.22,'backpack lost or detached');const seam=connected(t,p.jacket,shade(p.jacket,.87));assert(seam>=9,'hood hem detached from actual torso surface');row.bagProtrusion=protrusion;row.hemConnectedEdges=seam;}
 report.push(row);
}
assert.equal(report.length,9);console.log(JSON.stringify({fictionalFullerProfiles:2,variants:report.length,report}));
