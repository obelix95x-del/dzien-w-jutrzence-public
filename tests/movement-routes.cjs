/* Exercise the public navigation API against the shipped, fictional 3D world. */
'use strict';
const assert=require('node:assert/strict');
global.window=global;
for(const script of ['faculty','world','player'])require('../dist/'+script+'.js');
const w=SchoolWorld,keys=new Map();
assert.equal(w.interactables.length,59);assert.equal(w.npcs.length,33);
const events={addEventListener(k,f){(keys.get(k)||keys.set(k,[]).get(k)).push(f);},removeEventListener(){}};
const doc={...events,defaultView:{...events,navigator:{getGamepads:()=>[]},performance},getElementById:()=>null};
const p=SchoolPlayer.create({...events,ownerDocument:doc},w,{reducedMotion:true});
function guide(){for(const f of keys.get('keydown'))f({code:'KeyG',target:{tagName:'CANVAS'},preventDefault(){}});}
const boxes=w.colliders.map(b=>[b.x-b.w*.5,b.z-b.d*.5,b.x+b.w*.5,b.z+b.d*.5]);
let collisionSamples=0;
function sampleCapsule(x,z){
  collisionSamples++;
  for(const [x0,z0,x1,z1] of boxes){
    if(x<x0-.27||x>x1+.27||z<z0-.27||z>z1+.27)continue;
    const dx=Math.max(0,x0-x,x-x1),dz=Math.max(0,z0-z,z-z1);
    assert(dx*dx+dz*dz>=.27*.27-2e-8,'Capsule cut a corner at '+x+', '+z);
  }
}
let cases=0,steps=0,stairs=0;
function reach(target){
  if(p.getNear()!==target)guide();
  for(let n=0;n<4000;n++){
    if(p.getNear()===target){cases++;return;}
    if(!p.getNavigationStatus().active){
      const via=p.getFloorTransition(target);
      assert(via&&p.getNear()===via&&p.useStairs(via),'Unreachable '+target.id);
      stairs++;guide();
    }
    const {x,z,yaw}=p.camera;
    p.update(1/30,true);steps++;
    const dx=p.camera.x-x,dz=p.camera.z-z,samples=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.03));
    for(let i=1;i<=samples;i++)sampleCapsule(x+dx*i/samples,z+dz*i/samples);
    assert(Math.abs(Math.atan2(Math.sin(p.camera.yaw-yaw),Math.cos(p.camera.yaw-yaw)))<.10,'Guide turned too fast');
  }
  assert.fail('Guide stalled on '+target.id);
}
const item=id=>w.interactables.find(q=>q.id===id);
const origins=[w.spawn,item('ogrod-odpoczynek'),item('pietro-physics')];
for(const start of origins){
  for(const target of w.interactables){
    assert(p.setRoom(start.x,start.z,0));p.update(0);assert(p.setNavigationTarget(target));
    reach(target);
  }
}
// A teacher can change route during guidance; the old trail must not outlive
// the subject change. Switching destination cannot retain another actor's trail.
p.reset();const a=item('teacher-alfa'),k=item('teacher-kappa');
p.setNavigationTarget(a);guide();for(let i=0;i<15;i++)p.update(1/30,true);
assert(p.setTeachingSubject('it')>0);assert(!p.getNavigationStatus().active);
reach(a);p.setNavigationTarget(k);guide();for(let i=0;i<20;i++)p.update(1/30,true);
assert(p.setTeachingSubject('biology')>0);assert(!p.getNavigationStatus().active);reach(k);
p.setTeachingSubject(null);assert.equal(cases,w.interactables.length*origins.length+2);p.dispose();
console.log({guidedArrivals:cases,destinations:w.interactables.length,origins:origins.length,stairs,simulationSteps:steps,collisionSamples});
