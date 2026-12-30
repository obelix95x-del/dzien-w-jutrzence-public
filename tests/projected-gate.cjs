'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');global.window=global;for(const f of ['faculty','world','render-projection-proof','render-visibility'])require('../dist/'+f+'.js');
const world=SchoolWorld,P=SchoolProjectedVisibility,V=SchoolRenderVisibility,gate=P.create(world),map=world.physical;assert(gate);
let boxes=0;for(const b of world.boxes){assert(gate.staticBox(b,map(b)),JSON.stringify(b));boxes++;}assert.equal(boxes,5257);
const lower={x:0,y:1.65,z:13,yaw:0,pitch:0,floor:0,renderStanding:true},upper={x:43,y:5.55,z:15,yaw:0,pitch:0,floor:1,renderStanding:true};
assert(gate.camera(lower,map(lower)));assert(gate.camera(upper,map(upper)));
for(const p of [{...lower,renderStanding:false},{...lower,renderStanding:undefined},{...lower,pose:'jumping'},{...lower,crouching:true},{...lower,seated:true},{...lower,y:1.19},{...lower,y:2.1},{...lower,floor:undefined},{...lower,floor:2,x:72,y:3.60,z:37.45},{...lower,z:33.5},{...upper,z:40.95},{...upper,x:0}, {...upper,pitch:undefined}])assert(!gate.camera(p,map(p)),JSON.stringify(p));
for(const bad of [{...map(upper),x:43},{...map(upper),floor:0},{...map(upper),y:4},{...map(upper),z:16},{...map(upper),yaw:.1},{...map(upper),renderStanding:false}])assert(!gate.camera(upper,bad));
const b=world.boxes.find(b=>b.kind==='wall'&&(b.floor??0)===1),q=map(b);assert(gate.staticBox(b,q));for(const bad of [{...q,x:q.x+43},{...q,y:q.y+.1},{...q,w:q.w+.01},{...q,rotZ:.1},{...q,kind:'window'},{...q,shape:'bevel'},{...q,floor:0}])assert(!gate.staticBox(b,bad));
const a={id:'teacher-alfa',kind:'teacher',x:46.42,y:3.9,z:18.85,floor:1,yaw:0};assert(gate.actor(a,map(a)));assert(gate.actor({...a,y:undefined},{...map(a),y:3.9}));
for(const p of [{...a,floor:undefined},{...a,floor:2,x:72,y:1.95,z:37.45},{...a,x:43,z:40.3},{...a,y:4.2},{...a,y:NaN},{...a,galleryPreview:true},{...a,pose:'jumping'},{...a,seated:true},{...a,crouchAmount:.3}])assert(!gate.actor(p,map(p)),JSON.stringify(p));
for(const bad of [{...map(a),id:'kalina'},{...map(a),x:46.42},{...map(a),y:0},{...map(a),floor:0},{...map(a),yaw:2}])assert(!gate.actor(a,bad));
for(const w of [{...world,physical:undefined},{...world,stair:undefined},{...world,stair:{...world.stair,stacked:false}},{...world,stair:{...world.stair,rise:5}},{...world,floorZones:world.floorZones.slice(0,2)},{...world,floorZones:world.floorZones.map(z=>z.id===1?{...z,minX:0}:z)}])assert.equal(P.create(w),null);
// Re-run pure conservative corner proof in *the projected basis*. Geometry
// inputs are physical coordinates, not chart offsets. Floor own Y is explicit.
const lowerActor=V.actorBounds({x:0,y:0,z:6},1,0),upperActor=V.actorBounds({x:0,y:3.9,z:6},1,3.9),lowerWall=V.wallBox({kind:'wall',x:0,y:1.5,z:3,w:5,h:3,d:.2}),upperWall=V.wallBox({kind:'wall',x:0,y:5.4,z:3,w:5,h:3,d:.2});
const lowerView=V.cameraPlanes({...map(lower),z:0},1.5),upperView=V.cameraPlanes({...map(upper),z:0},1.5);
assert(V.coveredBy(lowerActor,lowerView,[lowerWall]));assert(!V.coveredBy(upperActor,lowerView,[lowerWall,upperWall]),'cross-floor partial walls must not combine');
assert(V.coveredBy(upperActor,upperView,[upperWall]));assert(!V.coveredBy(lowerActor,upperView,[lowerWall,upperWall]),'cross-floor partial walls must not combine');
const report={actualStaticBoxes:boxes,cameraGate:'strict lower/upper plus outside shaft, explicit stable standing, known mapping',actorGate:'floor own Y, explicit known chart, exact identity/mapping, outside shaft',unknownTransforms:'fail-open',crossFloorPartialWalls:'fail-open'};console.log(JSON.stringify(report));
