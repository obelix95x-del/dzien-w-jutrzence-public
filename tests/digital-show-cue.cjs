/* The actual game player moves the fictional host, without modifying time, position
   shortcuts, school geometry or saves. The console is purely virtual stage art. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const DIST=path.resolve(process.argv[2]||path.join(__dirname,'../docs'));
const PLAYER=path.resolve(process.argv[3]||path.join(DIST,'player.js'));
const HALL=path.resolve(process.argv[4]||path.join(DIST,'concert-hall.js'));
const AUD=path.resolve(process.argv[5]||path.join(DIST,'concert-audience.js'));
global.window=global;for(const f of ['faculty.js','world.js'])require(path.join(DIST,f));
require(HALL);require(AUD);require(PLAYER);
const W=SchoolWorld,H=W.concertHall;assert(H?.showConsole);
const e={addEventListener(){},removeEventListener(){}},doc={...e,hidden:false,getElementById:()=>null,defaultView:{...e,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...e,ownerDocument:doc},W,{canInput:()=>true});p.update(0,true);
assert(!p.beginDigitalShowCue(),'No fabricated cue outside the event');
p.setPartyActive(true,118);assert(!p.beginDigitalShowCue(),'Marek must physically reach the hall first');
const host=p.npcs.find(n=>n.id==='canteen-worker'),target=H.showConsole.approach,dt=1/30;
assert(p.setRoom(0,73.4,0));const pose=p.getPose();
let at=-1;
for(let i=0;i<420/dt;i++){p.update(dt,true);if(host.partyPresent){at=i*dt;break;}}
assert(at>=0,'Existing host reaches his real fictional position');
const origin={x:host.x,y:host.y,z:host.z};
assert(p.beginDigitalShowCue());assert.deepEqual([host.x,host.y,host.z],[origin.x,origin.y,origin.z]);assert.equal(p.getDigitalShowCueStatus().phase,'walk');
let maxStep=0,distance=0,gesture=false,readyAt=-1,last={...host};
for(let i=0;i<6/dt;i++){
 assert(p.updateDigitalShowCue(dt,{demoActive:true}));p.update(dt,false); // dialog open: only host cue moves
 const d=Math.hypot(host.x-last.x,host.z-last.z);maxStep=Math.max(maxStep,d);distance+=d;assert(d<=.039);assert.equal(host.y,origin.y);last={...host};
 if(host.digitalShowCue){gesture=true;assert(Math.abs(host.digitalShowCueAge)<=.82);assert(Math.abs(host.yaw)<.12);}
 if(p.getDigitalShowCueStatus().ready){readyAt=i*dt;break;}
}
assert(gesture&&readyAt>=0&&readyAt<5.9);assert(Math.abs(distance-2.5)<.2);assert(Math.hypot(host.x-target.x,host.z-target.z)<.02);
const showPos=[host.x,host.y,host.z];host.celebrating=true;
for(let i=0;i<11/dt;i++)p.updateDigitalShowCue(dt,{showActive:true,demoActive:false});
assert.deepEqual([host.x,host.y,host.z],showPos);host.celebrating=false;
assert(!p.getDigitalShowCueStatus().ready,'A used cue cannot be claimed by a new demo');
let returned=false;
for(let i=0;i<8/dt;i++){p.updateDigitalShowCue(dt,{showActive:false,demoActive:false});p.update(dt,true);if(!p.getDigitalShowCueStatus().active){returned=true;break;}}
assert(returned&&Math.hypot(host.x-origin.x,host.z-origin.z)<.025);assert.deepEqual(p.getPose(),pose);
p.dispose();console.log({arrivalSeconds:at,cueSeconds:readyAt,walkingMetres:+distance.toFixed(3),maxFrameStep:+maxStep.toFixed(4),gesture,returned,modalWorldPaused:true,savedPoseUnchanged:true});
