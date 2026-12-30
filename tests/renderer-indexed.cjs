'use strict';
// Exact Float32 triangle round trip (including seams and differing bones)
// and 16-bit partitions. No CPU renderer behavior is altered by this packer.
const assert=require('node:assert/strict');
require('../dist/renderer.js');
const pack=SchoolRenderer.inspectIndexedMesh;
function roundTrip(data) {
  const values=Float32Array.from(data),original=new Uint32Array(values.buffer),parts=pack(values);
  let count=0,i=0,totalBytes=0;
  for(const p of parts){
    assert.equal(p.first,count);assert.equal(p.count,p.indices.length);assert.equal(p.count%3,0);
    assert(p.vertices.length/12<=65536);
    const bits=new Uint32Array(p.vertices.buffer);
    for(const n of p.indices){
      assert(n<p.vertices.length/12);
      for(let j=0;j<12;j++)assert.equal(bits[n*12+j],original[i++]);
    }
    count+=p.count;
    totalBytes+=p.vertices.byteLength+p.indices.byteLength;
  }
  assert.equal(count*12,values.length);
  return {parts,totalBytes,oldBytes:values.byteLength};
}
assert.deepEqual(pack([]),[]);
assert.throws(()=>pack([1]),/triangle geometry/);
const same=Array(12).fill(0), different=same.slice(),other=same.slice();
different[11]=1;other[3]=-0;
const seams=roundTrip([...same,...same,...other,...same,...different,...different]);
assert.equal(seams.parts[0].vertices.length,3*12,'attribute seams (including signed zero) must survive');
assert(seams.totalBytes<seams.oldBytes);
const unshared=new Float32Array(70002*12);
for(let n=0;n<70002;n++)unshared[n*12]=n;
assert.equal(roundTrip(unshared).parts.length,2);
const repeated=new Float32Array(200001*12);
assert.equal(roundTrip(repeated).parts.length,2,'cap index count as well as unique vertices');
global.window=global;
for(const f of ['faculty','world','character-profiles','face-material','character-head','character-body'])require('../dist/'+f+'.js');
assert.equal(SchoolWorld.npcs.length,33);
const summary=[0,0,0].map(()=>({raw:0,packed:0}));
for(const [i,npc] of SchoolWorld.npcs.entries())for(const [level,detail] of [.52,.83,1.34].entries()){
  const m=SchoolRenderer.inspectCharacterMesh(npc,detail,i).mesh,result=roundTrip(m),row=summary[level];
  row.raw+=result.oldBytes;row.packed+=result.totalBytes;
}
assert(summary.every(row=>row.packed/row.raw<.45),'actor mesh budget exceeded');
console.log(JSON.stringify({actors:SchoolWorld.npcs.length,bytesByDetail:summary}));
