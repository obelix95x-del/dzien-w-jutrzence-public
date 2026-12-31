/* Soft yielding across fictional walk paths, never a new solid player obstacle. */
'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
global.window=global;
for(const f of ['faculty','world','player'])require('../dist/'+f+'.js');

function rig(world=SchoolWorld,x=world.spawn.x,z=world.spawn.z){
  const events=new Map(),listener={addEventListener(k,f){(events.get(k)||events.set(k,[]).get(k)).push(f);},removeEventListener(){}};
  const doc={...listener,defaultView:{...listener,navigator:{getGamepads:()=>[]},performance},getElementById:()=>null};
  const p=SchoolPlayer.create({...listener,ownerDocument:doc},world,{reducedMotion:true});
  assert(p.setRoom(x,z,0));p.update(0,true);
  const tick=(n=1,active=true)=>{for(let i=0;i<n;i++)p.update(1/60,active);};
  const key=(type,code)=>{for(const f of events.get(type)||[])f({code,target:{tagName:'CANVAS'},preventDefault(){}})};
  return {p,tick,key};
}
const synthetic=(actor,extras={})=>({...extras,spawn:extras.spawn||{x:0,z:0},npcs:[actor],colliders:extras.colliders||[],interactables:[],rooms:[],
  floorZones:extras.floorZones||[{id:0,minX:-6,maxX:6,minZ:-6,maxZ:6,y:0}]});

test('each authored nonteacher walker pauses outside a stationary camera and resumes after it moves',()=>{
  const cases=[];let frames=0;
  for(const w of SchoolWorld.npcs.filter(q=>q.waypoints?.length>0&&q.kind!=='teacher')){
    let i=w.waypoints.findIndex((q,i)=>i>0&&Math.hypot(q.x-w.waypoints[i-1].x,q.z-w.waypoints[i-1].z)>1);
    if(i<1)continue;
    const a=w.waypoints[i-1],b=w.waypoints[i],r=rig(SchoolWorld,(a.x+b.x)/2,(a.z+b.z)/2),n=r.p.npcs.find(x=>x.id===w.id);
    let min=Infinity,paused=0;
    for(let i=0;i<60*15;i++){r.tick();frames++;const d=Math.hypot(n.x-r.p.camera.x,n.z-r.p.camera.z);min=Math.min(min,d);if(d<.8&&!n.moving)paused++;}
    assert(min>=.68-1e-8,w.id+' approached too closely');assert(paused>60,w.id+' did not yield');
    const before={x:n.x,z:n.z};r.p.setActive(false);r.tick(120,false);assert.deepEqual({x:n.x,z:n.z},before);
    assert(r.p.setActive(true));assert.deepEqual({x:n.x,z:n.z},before);
    r.p.reset();let resumedDistance=0;
    for(let i=0;i<60*8;i++){const x=n.x,z=n.z;r.tick();frames++;resumedDistance+=Math.hypot(n.x-x,n.z-z);}
    assert(resumedDistance>1,w.id+' failed to resume');
    cases.push(w.id);r.p.dispose();
  }
  // The merged v32 Bolek is now mobile; pin all ten earlier walkers and this
  // new route so no old assertion or walker can accidentally be skipped.
  assert.deepEqual(cases.sort(),['kalina','maks','lena','tamara','jan','olo','pietro-mila','cleaner-one','cleaner-two','student-k','student-bolek'].sort());
  assert.equal(frames,15180);
});
test('a wall or a different floor prevents needless social yielding',()=>{
  const actor={id:'walker',x:-.26,z:-2,yaw:0,speed:.7,waypoints:[{x:-.26,z:2}]};
  const wall=rig(synthetic(actor,{spawn:{x:.33,z:0},colliders:[{x:0,z:0,w:.10,d:10}]}));
  let camePast=false;for(let i=0;i<720;i++){wall.tick();camePast||=wall.p.npcs[0].z>.6;}
  assert(camePast);wall.p.dispose();
  const floorZones=[{id:0,minX:-6,maxX:-.001,minZ:-6,maxZ:6,y:0},{id:1,minX:0,maxX:6,minZ:-6,maxZ:6,y:3.9}];
  const across=rig(synthetic({...actor,x:-.45,waypoints:[{x:-.45,z:2}]},{spawn:{x:.15,z:0},floorZones}));
  camePast=false;for(let i=0;i<720;i++){across.tick();camePast||=across.p.npcs[0].z>.6;}
  assert(camePast);across.p.dispose();
});
test('an actor is permitted to move away from an already nearby player',()=>{
  const actor={id:'walker',x:0,z:.35,yaw:0,speed:.7,waypoints:[{x:0,z:4}]};
  const r=rig(synthetic(actor));r.tick(240);assert(r.p.npcs[0].z>1.5);r.p.dispose();
});
test('an avatar does not become an invisible solid wall for manual movement',()=>{
  const actor={id:'walker',x:0,z:.9,yaw:0,waypoints:[]};
  const r=rig(synthetic(actor));r.key('keydown','KeyW');r.tick(60);
  assert(r.p.camera.z>3);assert.equal(r.p.npcs[0].z,.9);r.p.dispose();
});
