/* Frame partition and lifecycle tests for pure movement core and public API. */
'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const core=require('../dist/movement-core.js');
global.window=global;
for(const f of ['faculty','world','player'])require('../dist/'+f+'.js');

function rig(world=SchoolWorld,{pad,pose}={}){
  const events=new Map(),listener={addEventListener(k,f){(events.get(k)||events.set(k,[]).get(k)).push(f);},removeEventListener(){}};
  let milliseconds=0,polls=0;
  const doc={...listener,hidden:false,defaultView:{...listener,navigator:{getGamepads(){polls++;return pad?[pad]:[];}},performance:{now:()=>milliseconds}},getElementById:()=>null};
  const p=SchoolPlayer.create({...listener,ownerDocument:doc},world,{reducedMotion:true});
  if(pose)p.setRoom(pose.x,pose.z,0);
  const tick=(dt,active=true)=>{milliseconds+=dt*1000;p.update(dt,active);};
  const emit=(type,event={})=>{for(const f of events.get(type)||[])f(event);};
  const key=(type,code)=>emit(type,{code,target:{tagName:'CANVAS'},preventDefault(){}});
  tick(0);
  return {p,tick,doc,key,emit,polls:()=>polls};
}
const empty={colliders:[],rooms:[],interactables:[],npcs:[],spawn:{x:0,z:0},floorZones:[{id:0,minX:-30,maxX:30,minZ:-30,maxZ:30}]};
const step=1/core.profile.timeHz;
// An irregular mix of 1/120, 1/60, 1/24 etc; exact 120Hz tick count.
function partition(seconds,parts){
  const out=[];let remaining=seconds*120;
  for(let i=0;remaining>0;i++){const n=Math.min(remaining,parts[i%parts.length]);out.push(n*step);remaining-=n;}
  return out;
}
const partitions=[[8],[4],[2],[1],[1,8,2,7,5,3],[12,3,11,1]];

test('step clock bounds stalled frames, ignores invalid values and resets fractional time',()=>{
  const c=core.createStepClock(),calls=[];
  assert.equal(c.advance(step/2,t=>calls.push(t)),0);
  c.reset();assert.equal(c.advance(step/2,t=>calls.push(t)),0);
  assert.equal(c.advance(step/2,t=>calls.push(t)),1);
  assert.equal(c.advance(NaN,t=>calls.push(t)),0);
  assert.equal(c.advance(-1,t=>calls.push(t)),0);
  assert.equal(c.advance(500,t=>calls.push(t)),12);
  assert.equal(c.advance(.1,t=>{calls.push(t);c.reset();}),1); // callback boundary
  assert(calls.every(t=>t===step));
});
test('held keyboard direction and turn are bit-identical across regular and jittered render partitions',()=>{
  function run(parts){
    const r=rig(empty);r.key('keydown','KeyW');r.key('keydown','ArrowRight');
    for(const dt of partition(5,parts))r.tick(dt);
    r.key('keyup','KeyW');r.key('keyup','ArrowRight');
    for(const dt of partition(1,parts))r.tick(dt);
    const pose={...r.p.camera};r.p.dispose();return pose;
  }
  const baseline=run([1]);
  for(const parts of partitions)assert.deepEqual(run(parts),baseline,'partition '+parts);
});
test('all fictional NPC poses and gait states are bit-identical after 30 seconds',()=>{
  function run(parts){
    const r=rig();
    for(const dt of partition(30,parts))r.tick(dt);
    const snapshots=JSON.parse(JSON.stringify(r.p.npcs));r.p.dispose();return snapshots;
  }
  const baseline=run([2]);assert.equal(baseline.length,34);
  for(const parts of partitions)assert.deepEqual(run(parts),baseline,'partition '+parts);
});
test('pad is sampled once per frame; jump edge does not fire twelve times in catch-up',()=>{
  const pad={index:0,id:'test',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array(16).fill(0)};
  const r=rig(empty,{pad});assert(r.p.getInputStatus().gamepadReady);
  pad.axes[1]=-1;pad.buttons[1]=1;const before=r.polls();
  r.tick(.1);assert.equal(r.polls(),before+1);assert(r.p.camera.y>1.65);
  for(let i=0;i<8;i++)r.tick(.1);
  assert.equal(r.p.camera.y,1.65);assert.equal(r.polls(),before+9);
  pad.buttons[1]=0;r.tick(step);pad.buttons[1]=1;r.tick(.1);
  assert(r.p.camera.y>1.65);
  r.p.dispose();
});
test('clear and teleport discard accumulated fractional ticks; no restart motion after background pause',()=>{
  const r=rig(empty);r.key('keydown','KeyW');r.tick(step/2);
  assert.equal(r.p.camera.z,0);r.p.clearInput();r.p.setRoom(0,2,0);
  r.key('keydown','KeyW');r.tick(step/2);assert.equal(r.p.camera.z,2);
  r.tick(step/2);assert(r.p.camera.z>2);r.doc.hidden=true;r.emit('visibilitychange');
  const z=r.p.camera.z;r.tick(600,true);assert.equal(r.p.camera.z,z);
  r.doc.hidden=false;r.tick(.1);assert.equal(r.p.camera.z,z);
  r.key('keydown','KeyW');r.tick(300);const delta=r.p.camera.z-z;
  assert(delta>0&&delta<core.profile.walkSpeed*.1);
  r.p.dispose();
});
test('shell readiness accepts the first keyboard input without polling or advancing a frame',()=>{
  const r=rig(empty);r.p.setActive(false);
  const before=r.polls();assert(r.p.setActive(true));assert.equal(r.polls(),before);assert.equal(r.p.camera.z,0);
  r.key('keydown','KeyW');r.tick(1/60);
  assert(r.p.camera.z>0);r.p.dispose();
});
test('guided arrival leaves selected walking teacher available on following frames',()=>{
  const teacher={id:'teacher-test',kind:'teacher',x:0,z:5,yaw:0,speed:.7,waypoints:[{x:0,z:11}]};
  const station={id:teacher.id,npcId:teacher.id,kind:'teacher',x:0,z:5,radius:1.45};
  const r=rig({...empty,npcs:[teacher],interactables:[station]});
  r.p.setNavigationTarget(station);r.key('keydown','KeyG');
  for(let i=0;i<200&&r.p.getNavigationStatus().active;i++)r.tick(1/15);
  assert(!r.p.getNavigationStatus().active);assert.equal(r.p.getNear(),station);
  const position=r.p.getInteractionPosition(station);
  for(let i=0;i<90;i++)r.tick(1/30);
  assert.equal(r.p.getNear(),station);assert.deepEqual(r.p.getInteractionPosition(station),position);
  r.p.dispose();
});

test('dynamic avatar station uses live npcId pose and remains available after guided arrival',()=>{
  const actor={id:'support-test',kind:'adult',x:0,z:5,yaw:0,speed:.7,waypoints:[{x:0,z:11}]};
  const station={id:'dialog-test',npcId:actor.id,kind:'npc',x:0,z:5,radius:1.55};
  const r=rig({...empty,npcs:[actor],interactables:[station]});
  for(let i=0;i<180;i++)r.tick(1/60);
  const position=r.p.getInteractionPosition(station);
  assert(position.z>6,'actor must leave its authored starting point');
  r.p.setNavigationTarget(station);r.key('keydown','KeyG');
  for(let i=0;i<220&&r.p.getNavigationStatus().active;i++)r.tick(1/15);
  assert(!r.p.getNavigationStatus().active);assert.equal(r.p.getNear(),station);
  const arrival=r.p.getInteractionPosition(station);
  for(let i=0;i<120;i++)r.tick(1/30);
  assert.deepEqual(r.p.getInteractionPosition(station),arrival,'selected actor walked away');
  assert.equal(r.p.getNear(),station);r.p.setNavigationTarget(null);
  assert(r.p.setRoom(0,0,0));assert(r.p.goToInteraction(station));
  assert.equal(r.p.getNear(),station);r.p.dispose();
});

test('new fictional pupil has a moving live target and an exactly restorable safe standing pose',()=>{
  const station=SchoolWorld.interactables.find(q=>q.id==='student-k');
  const actor=SchoolWorld.npcs.find(n=>n.id===station?.npcId);
  assert(actor?.fictional&&actor.kind==='student'&&station.kind==='npc'&&actor.waypoints.length>=3);
  const r=rig();const start=r.p.getInteractionPosition(station);
  // v28 deliberately starts this fictional pupil on a five-second snack pause.
  const live=r.p.npcs.find(n=>n.id===actor.id);
  assert.equal(live.snackKind,'chips');
  for(let i=0;i<240;i++)r.tick(1/60);
  assert.deepEqual(r.p.getInteractionPosition(station),start);
  assert.equal(live.snackKind,'chips');
  for(let i=0;i<360;i++)r.tick(1/60);
  const moved=r.p.getInteractionPosition(station);
  assert(Math.hypot(moved.x-start.x,moved.z-start.z)>2,'pupil must leave the authored station');
  assert.equal(moved.floor,0);
  assert(r.p.setNavigationTarget(station));r.key('keydown','KeyG');
  for(let i=0;i<2200&&r.p.getNavigationStatus().active;i++)r.tick(1/30);
  assert(!r.p.getNavigationStatus().active);assert.equal(r.p.getNear(),station);
  const arrival=r.p.getInteractionPosition(station);
  for(let i=0;i<120;i++)r.tick(1/30);
  assert.deepEqual(r.p.getInteractionPosition(station),arrival,'selected pupil walked away after arrival');
  assert(r.p.goToInteraction(station));assert.equal(r.p.getNear(),station);
  const saved=JSON.parse(JSON.stringify(r.p.getPose()));
  r.p.setNavigationTarget(null);r.p.reset();
  const recovered=r.p.restorePose(saved);
  assert.equal(recovered.kind,'exact');assert(recovered.restored);assert.deepEqual(recovered.pose,saved);
  // A fresh instance restores the player position, not transient actor or target state.
  const fresh=rig(),newRun=fresh.p.restorePose(saved);
  assert(newRun.restored);assert.equal(newRun.kind,'exact');assert.deepEqual(newRun.pose,saved);
  assert.equal(fresh.p.getNavigationStatus().targetId,null);
  fresh.p.dispose();r.p.dispose();
});
test('crouch transitions and slow walking remain exact across fixed-step render partitions',()=>{
  function run(parts){
    const r=rig(empty);r.p.setReducedMotion(false);
    r.key('keydown','KeyC');r.key('keydown','KeyW');r.key('keydown','ShiftLeft');
    for(const dt of partition(1,parts))r.tick(dt);
    assert(r.p.camera.z<1.7);assert(r.p.isCrouched());
    r.key('keyup','KeyW');r.key('keyup','ShiftLeft');r.key('keyup','KeyC');
    for(const dt of partition(1,parts))r.tick(dt);
    const pose={...r.p.camera};r.p.dispose();return pose;
  }
  const baseline=run([1]);
  for(const parts of partitions)assert.deepEqual(run(parts),baseline,'partition '+parts);
});
