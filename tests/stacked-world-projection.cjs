'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');global.window=global;for(const f of ['faculty','world','render-lighting','renderer'])require('../dist/'+f+'.js');
const w=SchoolWorld,map=w.physical,hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex'),before=hash({boxes:w.boxes,rooms:w.rooms,signs:w.signs,floors:w.floorZones});
assert(w.stair.stacked&&typeof map==='function');const projected={...w,boxes:w.boxes.map(map),rooms:w.rooms.map(map),signs:w.signs.map(map)};assert.equal(hash({boxes:w.boxes,rooms:w.rooms,signs:w.signs,floors:w.floorZones}),before,'projection mutated logical source');
for(const key of ['boxes','rooms','signs']){
 assert.equal(projected[key].length,w[key].length);
 for(let i=0;i<w[key].length;i++){const source=w[key][i],target=projected[key][i],shift=target.floor===1?43:target.floor===2?72:0;assert.equal(target.x,source.x-shift);assert.equal(target.y,source.y);assert.equal(target.z,source.z);assert.equal(target.floor,source.floor??0);}
}
const counts={};for(const level of [0,1,2])counts[level]={boxes:projected.boxes.filter(p=>p.floor===level).length,rooms:projected.rooms.filter(p=>p.floor===level).length,signs:projected.signs.filter(p=>p.floor===level).length};assert.equal(counts[1].boxes,1324);assert.equal(counts[0].boxes,3748);assert.equal(counts[2].boxes,196);assert.equal(counts[1].signs,53);
const lighting=SchoolRenderer.inspectLighting(projected),byLevel={};for(const level of [0,1,2]){const rows=lighting.filter(r=>r.floor===level);byLevel[level]={rooms:rows.length,interior:rows.filter(r=>r.interior).length,lamps:rows.reduce((n,r)=>n+r.lamps,0),windows:rows.reduce((n,r)=>n+r.windows,0)};}
assert(byLevel[1].interior>8&&byLevel[1].lamps>8&&byLevel[1].windows>5,'upper lamps/windows lost in logical room chart');
assert.deepEqual(byLevel[2],{rooms:1,interior:1,lamps:1,windows:0},'shaft has its own actual fixture and covered room');
// CPU raster's floor texture must include the narrow physical stair treads.
// A floor without >.4m components formerly fell back to huge ±45m extents.
const stairFloor=projected.boxes.filter(p=>p.floor===2&&p.kind==='floor'&&p.w>.20&&p.d>.20),oldFloor=projected.boxes.filter(p=>p.floor===2&&p.kind==='floor'&&p.w>.4&&p.d>.4);assert(stairFloor.length>=24);
const x0=Math.min(...stairFloor.map(b=>b.x-b.w*.5))-1,x1=Math.max(...stairFloor.map(b=>b.x+b.w*.5))+1,z0=Math.min(...stairFloor.map(b=>b.z-b.d*.5))-1,z1=Math.max(...stairFloor.map(b=>b.z+b.d*.5))+1,cells=Math.min(36,1650/Math.max(x1-x0,z1-z0)),texels=Math.ceil((x1-x0)*cells)*Math.ceil((z1-z0)*cells);assert(texels<100000);
const report={logicalHash:before,counts,lighting:byLevel,stairPlanarFloors:stairFloor.length,oldLargeFloors:oldFloor.length,stairTextureBounds:[x0,z0,x1,z1],stairTextureTexels:texels};console.log(JSON.stringify(report));
