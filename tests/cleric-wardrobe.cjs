'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;for(const f of ['character-profiles','face-material','character-head','character-body','renderer'])require(path.join(__dirname,'../docs',f+'.js'));
const p={id:'teacher-xi',kind:'teacher'},c=SchoolCharacterProfiles.get(p);
assert.equal(c.fictional,true);assert.equal(c.outfit,'cassock');assert.equal(c.accessory,'book');
function meshChecks(m,level){
 const data=Array.from({length:m.length/12},(_,i)=>m.slice(i*12,(i+1)*12));
 const dark=r=>Math.max(...r.slice(6,9))<.22,light=r=>Math.min(...r.slice(6,9))>.7,
  robe=data.filter(v=>v[11]===0&&v[9]===27&&v[1]>.10&&v[1]<.82&&dark(v)),
  cuffs=data.filter(v=>(v[11]===1||v[11]===2)&&v[9]===27);
 assert(robe.length>100,level+': long cloth');assert(Math.min(...robe.map(v=>v[1]))<.16);assert(Math.max(...robe.map(v=>v[1]))>.5);
 assert(Math.max(...cuffs.map(v=>v[1]))<.27,level+': hidden trousers');
 assert(data.some(v=>v[11]===0&&v[9]===27&&v[1]>1.42&&v[1]<1.48&&light(v)),level+': visible collar');
 const cross=data.filter(v=>v[11]===3&&v[9]===27&&v[6]>.38&&v[6]<.83&&v[0]<-.10&&v[2]>.065&&v[1]>.79&&v[1]<1.06);
 assert(cross.length>=36,level+': cross attached to left wrist');
 assert(Math.max(...cross.map(v=>v[1]))-Math.min(...cross.map(v=>v[1]))>.19);
 assert(Math.max(...cross.map(v=>v[0]))-Math.min(...cross.map(v=>v[0]))>.11);
 assert(data.some(v=>v[11]===4&&v[9]===27&&v[0]>.19&&v[1]<.96&&light(v)),level+': book page block attached to right wrist');
 assert(data.every(v=>v.every(Number.isFinite)));
}
for(const detail of [.52,.83,1.34])meshChecks(SchoolRenderer.inspectCharacterMesh(p,detail).mesh,detail);
meshChecks(SchoolRenderer.inspectDistantCharacter(p).mesh,'far');
assert.notEqual(SchoolCharacterProfiles.get({id:'teacher-sigma',kind:'teacher'}).outfit,'cassock');
console.log('PASS generic cassock, collar, book/cross and low/medium/high/far meshes.');
