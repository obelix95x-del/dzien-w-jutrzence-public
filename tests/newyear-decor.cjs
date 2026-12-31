'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;
const dist=process.env.SCHOOL_DIST||path.join(__dirname,'../docs');
require(path.join(dist,'faculty.js'));require(path.join(dist,'world.js'));
const world=SchoolWorld,original={
 boxes:world.boxes.slice(),signs:world.signs.slice(),rooms:JSON.stringify(world.rooms),
 colliders:JSON.stringify(world.colliders),interactions:JSON.stringify(world.interactables),
 spawn:JSON.stringify(world.spawn),npcs:JSON.stringify(world.npcs),stairs:JSON.stringify(world.stair),seats:JSON.stringify(world.seats)
};
require(path.join(dist,'newyear-decor.js'));
const D=SchoolNewYearDecor,desc=D.stats(world),gym=world.rooms.find(x=>x.id===D.roomId);
assert(desc.active);assert.equal(desc.year,2027);assert.equal(desc.stationId,'apel');assert(world.interactables.some(x=>x.id===desc.stationId));
assert(desc.boxes>=100&&desc.boxes<=165);assert(desc.signs>0&&desc.signs<=3);
assert(desc.triangles<=1986);
assert.equal(world.boxes.length,original.boxes.length+desc.boxes);assert.equal(world.signs.length,original.signs.length+desc.signs);
assert.deepEqual(world.boxes.slice(0,original.boxes.length),original.boxes);assert.deepEqual(world.signs.slice(0,original.signs.length),original.signs);
for(const [current,then] of [[world.rooms,original.rooms],[world.colliders,original.colliders],[world.interactables,original.interactions],[world.spawn,original.spawn],[world.npcs,original.npcs],[world.stair,original.stairs],[world.seats,original.seats]])assert.equal(JSON.stringify(current),then);
const added=world.boxes.slice(original.boxes.length);
const ext=b=>{
 const c=Math.abs(Math.cos(b.rotZ||0)),s=Math.abs(Math.sin(b.rotZ||0)),W=b.w*.5*c+b.h*.5*s,H=b.h*.5*c+b.w*.5*s;
 const cx=Math.abs(Math.cos(b.rotX||0)),sx=Math.abs(Math.sin(b.rotX||0));return [W,H*cx+b.d*.5*sx,b.d*.5*cx+H*sx];
};
let minY=Infinity,maxY=-Infinity;for(const b of added){
 assert.equal(b.floor,0);assert.equal(b.eventDecor,'newyear-2027');
 for(const k of ['x','y','z','w','h','d'])assert(Number.isFinite(b[k]));
 assert([b.w,b.h,b.d].every(n=>n>0));assert.match(b.color,/^#[a-f0-9]{6}$/i);
 const [x,y,z]=ext(b);
 assert(b.x-x>=gym.x-gym.w*.5+.02&&b.x+x<=gym.x+gym.w*.5-.02,'decoration left fictional room on X');
 assert(b.z-z>=gym.z-gym.d*.5+.02&&b.z+z<=gym.z+gym.d*.5-.02,'decoration left fictional room on Z');
 minY=Math.min(minY,b.y-y);maxY=Math.max(maxY,b.y+y);assert(b.y-y>=.02&&b.y+y<=3.64,'decoration leaves gym height');
}
const serialized=JSON.stringify(added),signSerialized=JSON.stringify(world.signs.slice(original.signs.length));
assert.deepEqual(D.apply(world),desc,'second call must not duplicate decorations');
assert(!D.remove(world).active);assert.deepEqual(world.boxes,original.boxes);assert.deepEqual(world.signs,original.signs);
assert.deepEqual(D.apply(world),desc);assert.equal(JSON.stringify(world.boxes.slice(original.boxes.length)),serialized);
assert.equal(JSON.stringify(world.signs.slice(original.signs.length)),signSerialized);
assert.equal(D.apply({boxes:[],signs:[],rooms:[]}).active,false);
console.log(JSON.stringify({version:'V39',room:D.roomId,station:D.stationId,boxes:desc.boxes,signs:desc.signs,triangles:desc.triangles,height:[minY,maxY],unchangedColliders:world.colliders.length,unchangedInteractions:world.interactables.length,idempotent:true,deterministic:true}));
