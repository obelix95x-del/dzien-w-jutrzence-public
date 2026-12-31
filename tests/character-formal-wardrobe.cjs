'use strict';
// Formal wardrobe retained for the fictional director and Bolek; actual connected
// material seam rather than a detached projected tie/collar overlay.
const assert=require('node:assert/strict');global.window=global;
for(const m of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer'])require('../dist/'+m+'.js');
const npc=SchoolWorld.npcs.find(a=>a.id==='teacher-alfa'),p=SchoolCharacterProfiles.get(npc);
assert(p.fictional&&p.formalTie==='#71303e'&&p.build===1.38&&p.jacket==='#24344b'&&p.shirt==='#f2f1e8');
assert.deepEqual(SchoolWorld.npcs.filter(a=>SchoolCharacterProfiles.get(a).formalTie).map(a=>a.id).sort(),['student-bolek','teacher-alfa']);
const hex=(c,m)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*m))).toString(16).padStart(2,'0')).join('');
const key=v=>v.map(q=>Math.round(q*1e8)).join(','),tieColors=new Set([p.formalTie,hex(p.formalTie,.83),hex(p.formalTie,.96)]),shirt=hex(p.shirt,.98),results=[];
for(const detail of [.52,.83,1.34]){
 const rows=[];SchoolCharacterBody.build({put:(pos,n,col,kind,ao,bone)=>{assert(pos.every(Number.isFinite)&&n.every(Number.isFinite));rows.push({pos,col,kind,bone});}},p,detail);
 const edges=new Map();let tieTriangles=0;
 for(let i=0;i<rows.length;i+=3){const t=rows.slice(i,i+3);if(t.length!==3||!t.every(v=>v.kind===27&&v.bone===0&&v.pos[1]>=1.035&&v.pos[1]<=1.43&&v.pos[2]>0))continue;
  if(tieColors.has(t[0].col))tieTriangles++;
  for(let k=0;k<3;k++){const a=t[k],b=t[(k+1)%3];if(key(a.pos)===key(b.pos))continue;const e=[key(a.pos),key(b.pos)].sort().join('|');if(!edges.has(e))edges.set(e,new Set());edges.get(e).add(a.col);}
 }
 const connected=[...edges.values()].filter(x=>x.has(shirt)&&[...tieColors].some(t=>x.has(t))).length;
 assert.equal(tieTriangles,44);assert.equal(connected,24,'tie must meet shirt material at same physical mesh edges');
 const mesh=SchoolRenderer.inspectCharacterMesh(npc,detail,SchoolWorld.npcs.indexOf(npc)).mesh;assert(mesh.every(Number.isFinite)&&mesh.length/12<30000);
 results.push({detail,tieTriangles,connected,fullVertices:mesh.length/12});
}
console.log(JSON.stringify({fictionalDirector:npc.id,wardrobe:results}));
