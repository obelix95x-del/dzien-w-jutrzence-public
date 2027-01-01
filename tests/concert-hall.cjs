'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;const dist=process.env.SCHOOL_DIST||path.join(__dirname,'../docs');
require(path.join(dist,'faculty.js'));require(path.join(dist,'world.js'));
const w=SchoolWorld;const old={boxes:w.boxes.slice(),colliders:w.colliders.slice(),signs:w.signs.slice(),rooms:w.rooms.slice(),stations:w.interactables.slice(),npcs:JSON.stringify(w.npcs),seats:JSON.stringify(w.seats),spawn:JSON.stringify(w.spawn),stair:JSON.stringify(w.stair),zone:w.floorZones[0].maxZ};
const oldFence=old.boxes.find(q=>q.floor===0&&q.z===46.6&&q.w===39.6&&q.h===.7&&q.kind==='wall'),oldCollider=old.colliders.find(q=>q.floor===0&&q.z===46.6&&q.w===39.6&&q.d===.2);
assert(oldFence&&oldCollider);
require(path.join(dist,'concert-hall.js'));const H=SchoolConcertHall,S=H.stats();
assert(S.active);assert.equal(S.roomId,'party-hall');assert.equal(S.stationId,'party-hall');assert.equal(w.concertHall.roomId,H.roomId);assert(w.concertHall===w.concertHall);
assert(S.boxes>=250&&S.boxes<=540);assert(S.signs<=7&&S.signs>=3);assert(S.colliders<=24&&S.colliders>=8);
assert(w.floorZones[0].maxZ===104&&old.zone<47);
assert.deepEqual(w.boxes.slice(0,old.boxes.length-1),old.boxes.filter(q=>q!==oldFence));assert.deepEqual(w.colliders.slice(0,old.colliders.length-1),old.colliders.filter(q=>q!==oldCollider));
assert.deepEqual(w.signs.slice(0,old.signs.length),old.signs);assert.deepEqual(w.rooms.slice(0,old.rooms.length),old.rooms);
assert.deepEqual(w.interactables.slice(0,old.stations.length),old.stations);
assert.equal(JSON.stringify(w.npcs),old.npcs);assert.equal(JSON.stringify(w.seats),old.seats);assert.equal(JSON.stringify(w.spawn),old.spawn);assert.equal(JSON.stringify(w.stair),old.stair);
const added=w.boxes.filter(q=>q.eventDecor==='concert-hall-v40');
assert.equal(added.length,S.totalBoxes);assert.equal(added.filter(o=>o.hallPresentation!=='daily').length,S.eventBoxes);
for(const o of added){
 assert.equal(o.floor,0);assert([o.x,o.y,o.z,o.w,o.h,o.d].every(Number.isFinite));
 assert(o.w>0&&o.h>0&&o.d>0);assert.match(o.color,/^#[a-f0-9]{6}$/i);
 assert(o.x>=-20&&o.x<=20&&o.z>=46.3&&o.z<=86.2&&o.y>=-.2&&o.y<=9.4);
}
const zone=w.floorZones[0], colliders=w.colliders.filter(x=>x.floor===0),r=.27;
function blocked(x,z){return colliders.some(b=>{const dx=Math.max(0,Math.abs(x-b.x)-b.w/2),dz=Math.max(0,Math.abs(z-b.z)-b.d/2);return dx*dx+dz*dz<r*r-1e-8;});}
for(let z=46.15;z<57;z+=.2)assert(!blocked(H.gate.x,z),'gate path blocked at '+z);
for(let z=H.dance.minZ;z<=H.dance.maxZ;z+=.5)for(let x=H.dance.minX;x<=H.dance.maxX;x+=.5)assert(!blocked(x,z),'dance floor has obstacle at '+x+','+z);
assert(!blocked(H.performers.director.x,H.performers.director.z));assert(!blocked(H.performers.canteenHost.x,H.performers.canteenHost.z));assert(!blocked(H.concession.x,H.concession.z));
assert(blocked(0,81.7),'raised stage collider missing');assert(blocked(16,65),'wall collider missing');
const station=w.interactables.find(x=>x.id===ID());function ID(){return H.stationId;}assert(station&&!blocked(station.x,station.z));
const step=.34,NX=Math.floor((zone.maxX-zone.minX)/step)+1,NZ=Math.floor((zone.maxZ-zone.minZ)/step)+1,data=new Uint8Array(NX*NZ),seen=new Uint8Array(data.length);
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)data[j*NX+i]=blocked(zone.minX+i*step,zone.minZ+j*step)?0:1;
const cell=(x,z)=>Math.round((z-zone.minZ)/step)*NX+Math.round((x-zone.minX)/step);
const start=cell(w.spawn.x,w.spawn.z);assert(data[start]);const q=[start];seen[start]=1;
for(let i=0;i<q.length;i++){const k=q[i],x=k%NX,z=Math.floor(k/NX);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Z=z+dz;if(X<0||X>=NX||Z<0||Z>=NZ)continue;const n=Z*NX+X;if(data[n]&&!seen[n]){seen[n]=1;q.push(n);}}}
for(const [x,z] of [[H.gate.x,H.gate.z],[H.entry.x,H.entry.z],[0,70],[station.x,station.z],[-9.5,74],[9.5,74],[11.6,65.5]])assert(seen[cell(x,z)],'unreachable from spawn '+x+','+z);
const before=JSON.stringify(added);assert.deepEqual(H.apply(w),S);assert.equal(JSON.stringify(w.boxes.filter(q=>q.eventDecor==='concert-hall-v40')),before);
assert.equal(w.rooms.filter(q=>q.id==='party-hall').length,1);assert.equal(w.interactables.filter(q=>q.id==='party-hall').length,1);
console.log(JSON.stringify({version:'V40',room:S.roomId,station:S.stationId,boxes:S.boxes,signs:S.signs,colliders:S.colliders,triangles:S.triangles,reachable:q.length,danceClear:true,existingPreserved:true,idempotent:true}));
