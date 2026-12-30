/* Only an exactly upright, non-jumping presentation may use standing-only render acceleration. */
'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');global.window=global;
for(const f of ['faculty','world','player'])require('../dist/'+f+'.js');
function rig(reducedMotion=false){
 const events=new Map(),eventTarget={addEventListener(k,f){(events.get(k)||events.set(k,[]).get(k)).push(f);},removeEventListener(){}};
 const doc={...eventTarget,hidden:false,getElementById:()=>null,defaultView:{...eventTarget,navigator:{getGamepads:()=>[]},performance,matchMedia:()=>({matches:false})}};
 const p=SchoolPlayer.create({...eventTarget,ownerDocument:doc},SchoolWorld,{canInput:()=>true,reducedMotion,prewarmNavigation:false});p.setActive(true);
 const emit=(type,code)=>{for(const cb of events.get(type)||[])cb({code,repeat:false,preventDefault(){},target:{tagName:'CANVAS'}});};
 const frames=(n=1)=>{for(let i=0;i<n;i++)p.update(1/120,true);};
 return {p,doc,emit,frames};
}
const world=SchoolWorld;
test('render standing is false at the first key edge, in transition, and until completely upright',()=>{
 const {p,emit,frames}=rig();try{assert.equal(p.getRenderStanding(),true);const before=p.getPose(),keys=Object.keys(p.camera);
 emit('keydown','KeyC');assert.equal(p.getRenderStanding(),false);frames(7);assert.equal(p.getRenderStanding(),false);
 emit('keyup','KeyC');assert.equal(p.getRenderStanding(),false);frames(1);assert.equal(p.getRenderStanding(),false);frames(40);assert.equal(p.getRenderStanding(),true);
 assert.deepEqual(p.getPose(),before);assert.deepEqual(Object.keys(p.camera),keys);assert(!('renderStanding' in p.camera));assert(!('renderStanding' in p.getPose()));
 }finally{p.dispose();assert.equal(p.getRenderStanding(),false);}
});
test('normal and reduced jump are never considered standing, even at their start and low height',()=>{
 for(const reduced of [false,true]){const {p,frames}=rig(reduced);try{
 assert.equal(p.getRenderStanding(),true);assert(p.startJump());assert.equal(p.getRenderStanding(),false);
 frames(17);assert.equal(p.getRenderStanding(),false);if(reduced)assert(p.camera.y<1.78);
 frames(110);assert.equal(p.getRenderStanding(),true);
 }finally{p.dispose();}}
});
test('reduced crouch, hidden lifecycle, seated direct lesson and physical lesson cannot advertise standing',()=>{
 const {p,doc,emit,frames}=rig(true);try{
 emit('keydown','KeyC');assert.equal(p.getRenderStanding(),false);frames();assert.equal(p.getRenderStanding(),false);emit('keyup','KeyC');assert.equal(p.getRenderStanding(),false);frames();assert.equal(p.getRenderStanding(),true);
 const club=world.interactables.find(q=>q.id==='klub');assert(p.setRoom(club.x,club.z,0));const before=p.getPose();emit('keydown','KeyF');assert(p.getFreeSeat());assert.equal(p.getRenderStanding(),false);assert.deepEqual(p.getPose(),before);
 p.setActive(false);p.clearInput();doc.hidden=true;emit('visibilitychange');emit('pagehide');assert.equal(p.getRenderStanding(),false);assert.deepEqual(p.getPose(),before);
 doc.hidden=false;emit('pageshow');emit('visibilitychange');p.setActive(true);assert(p.getFreeSeat());assert.equal(p.getRenderStanding(),false);assert(p.leaveFreeSeat());assert.deepEqual(p.getPose(),before);assert.equal(p.getRenderStanding(),true);
 const math=world.interactables.find(q=>q.id==='math');assert(p.setRoom(math.x,math.z,0));const pose=p.getPose();assert(p.seatAtLesson(math));assert.equal(p.getRenderStanding(),false);assert.deepEqual(p.getPose(),pose);p.setActive(false);assert.equal(p.getRenderStanding(),false);assert(p.leaveLessonSeat());assert.deepEqual(p.getPose(),pose);assert.equal(p.getRenderStanding(),true);
 }finally{p.dispose();}
});
