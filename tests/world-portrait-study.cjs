'use strict';
// Three fictional wardrobe/portrait candidates; compare actual connected
// material-boundary edges, not screenshots or approximate overlay depths.
const assert=require('node:assert/strict');
global.window=global;
for(const m of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer'])require('../dist/'+m+'.js');
const studyIds=['student-k','tamara','teacher-kappa'];
const actors=SchoolWorld.npcs, details=[.52,.83,1.34];
assert.equal(actors.length,33);
assert.deepEqual(actors.filter(a=>SchoolCharacterProfiles.get(a).portraitStudy).map(a=>a.id).sort(),studyIds.slice().sort());
const shade=(c,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');
const key=v=>v.map(q=>Math.round(q*1e8)).join(',');
const edgeKey=(u,v)=>[key(u),key(v)].sort().join('|');
const rows=[];
for(const a of actors.filter(a=>studyIds.includes(a.id))){
 const p=SchoolCharacterProfiles.get(a);
 assert(Object.isFrozen(p.portraitStudy));assert.equal(p.fictional,true);
 for(const detail of details){
  const vertices=[];
  SchoolCharacterBody.build({put:(pos,n,col,kind,ao,bone)=>vertices.push({pos,col,kind,bone})},p,detail);
  const studyMesh=SchoolRenderer.inspectCharacterMesh(a,detail,actors.indexOf(a));
  assert(studyMesh.mesh.every(Number.isFinite));assert(studyMesh.mesh.length/12<30000);
  const record={id:a.id,detail,vertices:studyMesh.mesh.length/12};
  if(p.outfit==='blazer'||p.outfit==='cardigan'){
   const material=shade(p.shirt,.98),edges=new Map();
   for(let i=0;i<vertices.length;i+=3){
    const t=vertices.slice(i,i+3);
    if(!t.every(v=>v.bone===0&&v.kind===27&&v.pos[1]>=.78&&v.pos[1]<=1.434&&v.pos[2]>0))continue;
    for(let k=0;k<3;k++){
     const x=t[k],y=t[(k+1)%3];if(key(x.pos)===key(y.pos))continue;
     const e=edgeKey(x.pos,y.pos);
     if(!edges.has(e))edges.set(e,new Set());edges.get(e).add(x.col);
    }
   }
   const shared=[...edges.values()].filter(e=>e.has(material)&&e.size>1).length;
   // A disconnected painted plane has no shared geometric edges with the
   // alternate material. The tailored shirt must have several seam edges
   // attached to the existing torso in every LOD.
   assert(shared>=9,a.id+' isolated shirt overlay or seam missing at '+detail);
   record.connectedSeams=shared;
  }
  if(p.accessory==='book'||p.accessory==='clipboard'){
   const former=[];
   SchoolCharacterBody.build({put:(pos,n,col,kind,ao,bone)=>former.push({pos,col,kind,bone})},{...p,portraitStudy:null},detail);
   const fine=detail>=.92,solids=p.accessory==='book'?(fine?6:4):(fine?7:3);
   const count=36*solids;
   assert.deepEqual(vertices.slice(-count),former.slice(-count),a.id+' wrist prop shape or pose changed');
   record.rigidGripExact=true;
  }
  rows.push(record);
 }
}
console.log(JSON.stringify({studies:studyIds.length,meshVariants:rows.length,rows},null,2));
