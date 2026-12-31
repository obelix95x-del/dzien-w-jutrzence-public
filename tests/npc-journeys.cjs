/* Real SchoolPlayer, not a fictional route preview. All points belong to the invented game. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const DIST=path.resolve(process.argv.slice(2).find(a=>!a.startsWith('--'))||path.join(__dirname,'../docs'));
global.window=global;for(const f of ['faculty.js','world.js','player.js'])require(path.join(DIST,f));
const W=SchoolWorld,dt=1/30;
const listeners=new Map(),event={addEventListener(k,f){(listeners.get(k)||listeners.set(k,[]).get(k)).push(f);},removeEventListener(){}};
const doc={...event,hidden:false,getElementById:()=>null,defaultView:{...event,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...event,ownerDocument:doc},W,{canInput:()=>true});
const physical=a=>W.physical?W.physical(a):a;
const start=p.npcs.map(a=>({...a})),before=p.getPose();
const mobile=W.npcs.map(a=>(a.waypoints||[]).length>0);
const visits=start.map(()=>new Set()),rooms=start.map(()=>new Set()),journeys=start.map(()=>0);
let prev=start.map(physical),maxStep=0,maxY=0,noMove=0,violations=0,overlap=0,closest=Infinity,speedMax=0;
function blocked(a,r=.15){return W.colliders.some(c=>{const x=Math.max(0,Math.abs(a.x-c.x)-c.w/2),z=Math.max(0,Math.abs(a.z-c.z)-c.d/2);return x*x+z*z<r*r-1e-10;});}
const duration=process.argv.includes('--long')?360:125,t0=performance.now();
for(let n=0;n<Math.round(duration/dt);n++){
 p.update(dt,true);
 for(let i=0;i<p.npcs.length;i++){
  const a=p.npcs[i],phys=physical(a),pp=prev[i],d=Math.hypot(phys.x-pp.x,phys.z-pp.z);
  maxStep=Math.max(maxStep,d);maxY=Math.max(maxY,Math.abs(phys.y-pp.y));speedMax=Math.max(speedMax,a.moveSpeed||0);
  assert(d<=1.21*dt+.0001,'NPC displacement too fast');assert(Math.abs(phys.y-pp.y)<=.075,'Vertical discontinuity');
  journeys[i]+=d;prev[i]=phys;
  if(!mobile[i]){assert.equal(a.x,start[i].x);assert.equal(a.z,start[i].z);continue;}
  if(n%15!==0)continue;
  const zone=W.floorZones.find(q=>q.id===a.floor);
  assert(zone&&a.x>=zone.minX-1e-8&&a.x<=zone.maxX+1e-8&&a.z>=zone.minZ-1e-8&&a.z<=zone.maxZ+1e-8);
  if(blocked(a))violations++;
  visits[i].add(a.floor+':'+Math.floor(a.x)+':'+Math.floor(a.z));
  const room=W.rooms.filter(r=>(r.floor||0)===a.floor&&Math.abs(a.x-r.x)<=r.w/2&&Math.abs(a.z-r.z)<=r.d/2).sort((a,b)=>a.w*a.d-b.w*b.d)[0];if(room)rooms[i].add(room.id);
  for(let j=0;j<i;j++){const b=p.npcs[j];if(a.floor!==b.floor)continue;const d=Math.hypot(a.x-b.x,a.z-b.z);closest=Math.min(closest,d);if(d<.30)overlap++;}
 }
}
const elapsed=performance.now()-t0;
assert.deepEqual(p.getPose(),before);assert.equal(violations,0);assert.equal(overlap,0,'Crowd must not overlap');
const coverage=visits.map((v,i)=>mobile[i]?v.size:null).filter(n=>n!==null).sort((a,b)=>a-b);
const roomCoverage=rooms.map((v,i)=>mobile[i]?v.size:null).filter(n=>n!==null).sort((a,b)=>a-b);
console.log({mobiles:coverage.length,duration,medianCells:coverage[Math.floor(coverage.length/2)],minCells:coverage[0],medianRooms:roomCoverage[Math.floor(roomCoverage.length/2)],actorsThreeRooms:roomCoverage.filter(x=>x>=3).length,violations,overlap,closest:+closest.toFixed(3),maxStep:+maxStep.toFixed(4),maxY:+maxY.toFixed(4),elapsedMs:+elapsed.toFixed(1),coverage});
assert(coverage[Math.floor(coverage.length/2)]>=9,'Walking should explore more than original repeated short loops.'); assert(coverage.filter(n=>n>=5).length>=19);
const floorOf=q=>W.floorZones.find(f=>q.x>=f.minX&&q.x<=f.maxX&&q.z>=f.minZ&&q.z<=f.maxZ)?.id;
const crossing=W.npcs.find(a=>Object.values(a.subjectRoutes||{}).some(r=>floorOf(r[0])!==a.floor));
if(crossing){
 const desired=Object.entries(crossing.subjectRoutes).find(([s,r])=>floorOf(r[0])!==crossing.floor),n=p.npcs.find(q=>q.id===crossing.id),snapshot={...n};
 const changes=p.setTeachingSubject(desired[0]);assert(changes);assert.deepEqual([n.x,n.z,n.y],[snapshot.x,snapshot.z,snapshot.y],'Lesson changes cannot teleport teachers.');
 let floors=new Set([n.floor]),prev=physical(n),got=false;
 for(let i=0;i<220/dt;i++){
  p.update(dt,true);const q=physical(n);assert(Math.hypot(q.x-prev.x,q.z-prev.z)<=1.21*dt+.001,'Cross-floor teleport');assert(Math.abs(q.y-prev.y)<=.075,'Cross-floor y jump');prev=q;floors.add(n.floor);assert(!blocked(n));if(n.floor===floorOf(desired[1][0])){got=true;break;}
 }
 console.log({lessonCrossing:got,visitedFloors:[...floors]});
 assert(got&&floors.has(2),'Teacher reaches an assigned virtual floor through stairs without teleporting');
}
p.dispose();
