'use strict';
const assert=require('node:assert/strict');
require('../dist/render-lighting.js');
const rooms=[
 {id:'a',floor:0,x:0,z:0,w:4,d:4,lighting:'interior'},
 {id:'b',floor:0,x:4,z:0,w:4,d:4,lighting:'interior'},
 {id:'open',floor:0,x:0,z:4,w:4,d:4,lighting:'exterior'},
 {id:'up',floor:1,x:0,z:0,w:4,d:4,lighting:'interior'}
],boxes=[
 {kind:'light',floor:0,x:1.75,z:0,w:.5,d:1,y:3,color:'lamp'},
 {kind:'light',floor:0,x:0,z:0,w:.5,d:1,y:3,color:'trim'},
 {kind:'light',floor:0,x:0,z:4,w:.5,d:1,y:3,color:'lamp'},
 {kind:'light',floor:1,x:0,z:0,w:.5,d:1,y:7,color:'lamp'}
],windows=[{floor:0,x:-2,z:0,nx:1,nz:0,w:1}];
const p=SchoolRoomLighting.create({rooms,boxes,windows,floorY:id=>id*4,color:s=>s==='lamp'?[1,1,1]:[.6,.6,.6]});
assert(p.enabled);
assert(p.sample(0,1.75,0)[0]>.95);assert.equal(p.sample(0,2.25,0)[0],0,'practical light leaked into next room');
assert(p.sample(0,-.35,0)[1]>.95);assert.equal(p.sample(0,2.25,0)[1],0,'window fill leaked into next room');
assert.deepEqual(p.sample(0,0,4),[0,0,0],'explicit exterior must remain exterior');
assert(p.sample(1,0,0)[0]>.95,'wrong floor selected');
const f=p.pack(0,{w:2,h:1,rect:[0,-.5,.25,1],data:new Uint8Array([128,255])});
assert.equal(f.data.length,8);assert.equal(f.data[0],128);assert.equal(f.data[4],255);assert.equal(f.data[5],0);
assert(!SchoolRoomLighting.create().enabled);
assert(p.diffuse([0,-1,0],1.75,0,0)>p.diffuse([0,-1,0],2.25,0,0),'ceiling response must follow local lamp');
console.log('Room probes: explicit exterior, bounded local practical/window fill, per-floor separation, atlas channels and ceiling response.');
// Integration: floor-local window classifier must ignore decorative upper
// facade glazing assigned to exterior ground geometry. The modeled upstairs
// room at the same fictitious coordinates still receives its own window.
require('../dist/renderer.js');
const glaz=(id,y)=>({floor:id,x:-2,y,z:0,w:.032,h:1.2,d:1.4,color:'#a9c8d0',kind:'window'});
const fixtures={rooms:[{id:'lower',floor:0,x:0,z:0,w:4,d:4,subject:'math',lighting:'interior'},
 {id:'upper',floor:1,x:0,z:0,w:4,d:4,subject:'math',lighting:'interior'}],
 floorZones:[{id:0,y:0},{id:1,y:3.9}],boxes:[glaz(0,2),glaz(0,5.6),glaz(1,5.6)]};
const classified=SchoolRenderer.inspectLighting(fixtures);
assert.equal(classified.find(q=>q.id==='lower').windows,1);
assert.equal(classified.find(q=>q.id==='upper').windows,1);
global.window=global;for(const f of ['faculty','world'])require('../dist/'+f+'.js');
const authored=SchoolRenderer.inspectLighting(SchoolWorld);
// Physical rendering overlaps the two stories in XZ. Classification must be
// unchanged by the accepted chart projection, not borrow lights/walls from
// the other story. The stair chart owns the relocated existing fixture.
const physical={...SchoolWorld,boxes:SchoolWorld.boxes.map(SchoolWorld.physical),
 rooms:SchoolWorld.rooms.map(SchoolWorld.physical),signs:SchoolWorld.signs.map(SchoolWorld.physical)};
assert.deepEqual(SchoolRenderer.inspectLighting(physical),authored);
const counts=floor=>{const rows=authored.filter(q=>q.floor===floor);return [rows.length,
 rows.filter(q=>q.interior).length,rows.reduce((n,q)=>n+q.lamps,0),rows.reduce((n,q)=>n+q.windows,0)];};
assert.equal(authored.length,29);
assert.deepEqual(counts(0),[15,11,24,24]); // 10 interior rooms and ground hall
assert.deepEqual(counts(1),[13,13,21,19]); // newly continuous upper campus
assert.deepEqual(counts(2),[1,1,1,0]);    // independent interior stair field
assert.deepEqual(authored.filter(q=>!q.interior).map(q=>q.id).sort(),['aleja-wschod','aleja-zachod','dziedziniec','ogrod-zaciszny']);
assert.deepEqual(authored.find(q=>q.id==='pietro-fizyka'),{floor:1,id:'pietro-fizyka',interior:true,lamps:2,windows:9});
assert.deepEqual(authored.find(q=>q.id==='schody-chodzone'),{floor:2,id:'schody-chodzone',interior:true,lamps:1,windows:0});
assert.deepEqual(authored.find(q=>q.id==='mechanika'),{floor:0,id:'mechanika',interior:true,lamps:2,windows:8});
console.log('33/60 stacked actual world light classification: 25 interior, 4 exterior, 46 luminous fixtures, 43 floor-local windows; exact physical projection parity.');
