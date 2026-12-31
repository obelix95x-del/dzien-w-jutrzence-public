/* Real SchoolPlayer in the installed, fictional concert venue. Run after concert-hall.js. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const DIST=path.resolve(process.argv[2]||path.join(__dirname,'../docs'));
const PLAYER=path.resolve(process.argv[3]||path.join(DIST,'player.js'));
const HALL=path.resolve(process.argv[4]||path.join(DIST,'concert-hall.js'));
global.window=global;for(const f of ['faculty.js','world.js'])require(path.join(DIST,f));
require(HALL);if(!SchoolWorld.concertHall&&global.SchoolConcertHall?.apply)SchoolConcertHall.apply(SchoolWorld);
if(process.argv[5])require(path.resolve(process.argv[5]));else if(require('node:fs').existsSync(path.join(DIST,'newyear-concert.js')))require(path.join(DIST,'newyear-concert.js'));
require(PLAYER);
const W=SchoolWorld,H=W.concertHall,station=W.interactables.find(q=>q.id===H.stationId),school=W.interactables.find(q=>q.id==='gazetka');assert(H&&station&&school);
const events=new Map(),event={addEventListener(k,f){(events.get(k)||events.set(k,[]).get(k)).push(f);},removeEventListener(){}};
const doc={...event,hidden:false,getElementById:()=>null,defaultView:{...event,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
let touched;const p=SchoolPlayer.create({...event,ownerDocument:doc},W,{canInput:()=>true,onInteract:i=>touched=i});
const emit=(type,code)=>{for(const cb of events.get(type)||[])cb({code,repeat:false,preventDefault(){},target:{tagName:'CANVAS'}});};
const map=a=>W.physical?W.physical(a):a,dt=1/30;
p.update(0,true);
function travel(item){
 const start={...p.camera};p.setNavigationTarget(item);assert(p.getRoute(item),'No walkable route');
 emit('keydown','KeyG');let prev=map(p.camera),walked=0;
 for(let i=0;i<150/dt;i++){
  p.update(dt,true);const c=map(p.camera),d=Math.hypot(c.x-prev.x,c.z-prev.z);assert(d<.095,'Player teleported during guided walk');walked+=d;prev=c;if(p.getNear()===item)break;
 }
 emit('keyup','KeyG');assert.equal(p.getNear()?.id,item.id,'Guide did not reach target '+item.id);return walked;
}
const inbound=travel(station);assert(inbound>40);assert(p.camera.z>54);p.interact();assert.equal(touched.id,station.id);
const hallPose=p.getPose();assert(p.restorePose(hallPose).restored);assert.deepEqual(p.getPose(),hallPose);
const outbound=travel(school);assert(outbound>40);assert(p.camera.z<46);
assert(p.setRoom(W.spawn.x,W.spawn.z,W.spawn.yaw));
const before=p.npcs.map(n=>[n.x,n.y,n.z]),saved=p.getPose();assert(p.setPartyActive(true,116)>0);assert.deepEqual(p.npcs.map(n=>[n.x,n.y,n.z]),before);
const guests=W.npcs.filter(n=>String(n.id).startsWith('apel-uczen-')||n.waypoints?.length&&n.kind!=='teacher'&&n.kind!=='adult'&&!/^(opiekun|nauczyciel)/i.test(n.role||''));
const performers=W.npcs.filter(n=>n.id==='canteen-worker'||n.kind==='teacher'&&/dyrektor/i.test(n.role||''));
let last=p.npcs.map(map),maxStep=0,arrived=-1,performersReady=0,dancersReady=0,minGap=Infinity;
for(let i=0;i<240/dt;i++){
 p.update(dt,true); const now=i*dt;
 if(i%500===0)assert.equal(p.setPartyActive(true,[116,124,132][Math.floor(i/500)%3]),0);
 for(let j=0;j<p.npcs.length;j++){const n=p.npcs[j],a=map(n),b=last[j],step=Math.hypot(a.x-b.x,a.z-b.z);maxStep=Math.max(maxStep,step);assert(step<.043,'NPC teleported');assert(Math.abs(a.y-b.y)<.076,'NPC height jump');last[j]=a;if(n.dancing){assert.equal(n.floor,0);assert(n.x>=H.dance.minX-.1&&n.x<=H.dance.maxX+.1&&n.z>=H.dance.minZ-.1&&n.z<=H.dance.maxZ+.1);for(let k=0;k<j;k++){const m=p.npcs[k];if(m.dancing)minGap=Math.min(minGap,Math.hypot(n.x-m.x,n.z-m.z));}}}
 dancersReady=guests.filter(n=>p.npcs.find(a=>a.id===n.id)?.dancing).length;performersReady=performers.filter(n=>p.npcs.find(a=>a.id===n.id)?.partyPresent).length;
 if(dancersReady===guests.length&&performersReady===performers.length){arrived=now;break;}
}
console.log({guidedIn:+inbound.toFixed(2),guidedOut:+outbound.toFixed(2),audienceDancing:dancersReady,audienceTotal:guests.length,hostsReady:performersReady,hostsTotal:performers.length,arrivedAt:arrived,maxStep:+maxStep.toFixed(4),minGap:+minGap.toFixed(3)});
if(dancersReady!==guests.length||performersReady!==performers.length)console.log('not present',p.npcs.filter(n=>(guests.some(a=>a.id===n.id)||performers.some(a=>a.id===n.id))&&!n.partyPresent).map(n=>({id:n.id,x:n.x,z:n.z,floor:n.floor,moving:n.moving})));
assert(dancersReady===guests.length,'Every fictional student should reach the venue');assert(performersReady===performers.length,'Performer actors should walk to front-stage positions');assert(minGap>.8);
for(const n of p.npcs.filter(a=>a.stageOnly))assert(n.y>1.0&&n.performerRole,'Stage-only actor elevation or role lost');
const preStop=p.npcs.map(n=>[n.x,n.y,n.z]);p.setPartyActive(false);assert(p.npcs.every(n=>!n.dancing&&!n.partyPresent));assert.deepEqual(preStop,p.npcs.map(n=>[n.x,n.y,n.z]));assert.deepEqual(p.getPose(),saved);
p.dispose();console.log('PASS continuous venue entry/exit, save/restore, party attendance and exit without teleport.');
