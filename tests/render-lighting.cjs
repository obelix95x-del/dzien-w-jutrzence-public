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
assert.equal(authored.length,22);assert.equal(authored.filter(q=>q.interior).length,18);
assert.equal(authored.reduce((n,q)=>n+q.lamps,0),36);
assert.equal(authored.reduce((n,q)=>n+q.windows,0),34);
assert.deepEqual(authored.filter(q=>!q.interior).map(q=>q.id).sort(),['aleja-wschod','aleja-zachod','dziedziniec','ogrod-zaciszny']);
console.log('33/59 actual world light classification: 18 interior, 4 exterior, 36 luminous fixtures, 34 floor-local windows.');
