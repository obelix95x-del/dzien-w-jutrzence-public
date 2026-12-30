/* All authored stations, real walkable inter-chart seams, continuous projected motion. */
'use strict';
const assert=require('node:assert/strict');global.window=global;for(const f of ['faculty','world','player'])require('../dist/'+f+'.js');
const w=SchoolWorld,st=w.stair,keys=new Map();assert(st?.stacked);assert.equal(w.interactables.length,60);assert.equal(w.npcs.length,33);assert.equal(w.floorZones.length,3);
const events={addEventListener(k,f){(keys.get(k)||keys.set(k,[]).get(k)).push(f);},removeEventListener(){}};
const doc={...events,defaultView:{...events,navigator:{getGamepads:()=>[]},performance},getElementById:()=>null};const p=SchoolPlayer.create({...events,ownerDocument:doc},w,{reducedMotion:true});
function guide(){for(const f of keys.get('keydown'))f({code:'KeyG',target:{tagName:'CANVAS'},preventDefault(){}});}
const R=.27,boxes=w.colliders.map(b=>[b.x-b.w*.5,b.z-b.d*.5,b.x+b.w*.5,b.z+b.d*.5]);let collisionSamples=0;
function capsule(x,z){collisionSamples++;for(const [x0,z0,x1,z1] of boxes){if(x<x0-R||x>x1+R||z<z0-R||z>z1+R)continue;const dx=Math.max(0,x0-x,x-x1),dz=Math.max(0,z0-z,z-z1);assert(dx*dx+dz*dz>=R*R-2e-8,'Capsule cut a corner');}}
function segment(x,z,tx,tz){const n=Math.max(1,Math.ceil(Math.hypot(tx-x,tz-z)/.03));for(let i=1;i<=n;i++)capsule(x+(tx-x)*i/n,z+(tz-z)*i/n);}
const shifts=[0,st.upperX-st.lowerX,st.stairX-st.lowerX];
let cases=0,steps=0,seams=0;const pairs=new Map();
function observe(before){const after={...p.camera,floor:p.getFloor()},a=w.physical(before),b=w.physical(after);assert(Math.hypot(b.x-a.x,b.z-a.z)<.10,'Visible horizontal discontinuity');assert(Math.abs(after.y-before.y)<.13,'Unexpected vertical discontinuity');assert(Math.abs(Math.atan2(Math.sin(after.yaw-before.yaw),Math.cos(after.yaw-before.yaw)))<.10,'Guide turned too fast');
 if(before.floor===after.floor){segment(before.x,before.z,after.x,after.z);return;}
 assert([0,2].includes(before.floor)&&[0,2].includes(after.floor)||[1,2].includes(before.floor)&&[1,2].includes(after.floor),'Nonadjacent chart jump');
 const seam=before.floor===0||after.floor===0?st.entryZ:st.exitZ;assert((before.z-seam)*(after.z-seam)<=1e-10,'Crossing outside seam plane');const t=(seam-before.z)/(after.z-before.z);assert(t>=-1e-6&&t<=1+1e-6);const px=a.x+(b.x-a.x)*t;assert(Math.abs(px-st.lowerX)<=st.width/2-R-.10+1e-7,'Crossing outside capsule aperture');
 segment(before.x,before.z,px+shifts[before.floor],seam);capsule(px+shifts[after.floor],seam);segment(px+shifts[after.floor],seam,after.x,after.z);seams++;const key=before.floor+'→'+after.floor;pairs.set(key,(pairs.get(key)||0)+1);
}
function reach(target,startLabel){if(p.getNear()!==target)guide();for(let n=0;n<5500;n++){
 if(p.getNear()===target){cases++;return;}
 if(!p.getNavigationStatus().active)assert.fail('Unreachable '+target.id+' from '+startLabel+' floor '+p.getFloor()+' pose '+JSON.stringify(p.getPose())+' route '+JSON.stringify(p.getRoute(target)));
 const before={...p.camera,floor:p.getFloor()};p.update(1/30,true);steps++;observe(before);
 }assert.fail('Guide stalled on '+target.id+' from '+startLabel);}
const item=id=>w.interactables.find(q=>q.id===id);
const origins=[w.spawn,item('ogrod-odpoczynek'),item('pietro-physics'),{id:'mid-stair',x:st.stairX,z:(st.entryZ+st.exitZ)/2}];
for(const start of origins){for(const target of w.interactables){assert(p.setRoom(start.x,start.z,0));p.update(0);assert(p.setNavigationTarget(target));reach(target,start.id||'spawn');}console.log('Complete origin',start.id||'spawn',cases);}
// Subject routes can change charts. The live station follows the symbolic actor;
// a stale cross-chart guide must be canceled and rebuilt from an explicit target.
p.reset();const a=item('teacher-alfa'),k=item('teacher-kappa');p.setNavigationTarget(a);guide();for(let i=0;i<15;i++)p.update(1/30,true);
assert(p.setTeachingSubject('it')>0);assert(!p.getNavigationStatus().active);reach(a,'subject-it');p.setNavigationTarget(k);guide();for(let i=0;i<20;i++)p.update(1/30,true);
assert(p.setTeachingSubject('biology')>0);assert(!p.getNavigationStatus().active);reach(k,'subject-biology');assert(p.getInteractionPosition(k).floor===0);
p.setNavigationTarget(k);assert(p.setTeachingSubject('art')>0);assert(!p.getNavigationStatus().active);assert(p.getInteractionPosition(k).floor===1);reach(k,'subject-art');p.setTeachingSubject(null);
assert.equal(cases,w.interactables.length*origins.length+3);assert.equal(pairs.size,4);assert(!p.useStairs(item('stairs-down')));p.dispose();console.log({guidedArrivals:cases,destinations:w.interactables.length,origins:origins.length,seams,chartPairs:Object.fromEntries(pairs),simulationSteps:steps,collisionSamples});
