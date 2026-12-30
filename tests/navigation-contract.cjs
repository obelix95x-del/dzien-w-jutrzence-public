/* Static geometry oracle, bounded prewarm, and explicit-origin planner contracts. */
'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const Geometry=require('../dist/navigation-geometry.js'),Planner=require('../dist/navigation-planner.js');
global.window=global;require('../dist/player.js');
const R=.27;
const scene=(colliders=[],extras={})=>({...extras,spawn:extras.spawn||{x:0,z:-5},colliders,npcs:[],rooms:[],interactables:[],
  floorZones:extras.floorZones||[{id:0,minX:-6,maxX:6,minZ:-6,maxZ:6,y:0}]});
function goal(x,z,r=.8){return {point:{x,z},r,key:[x,z,r].join(':'),moving:false,isGoal:(px,pz,margin=0)=>Math.hypot(px-x,pz-z)<=r-Math.min(margin,r*.65)};}

// Independent exact oracle: split the segment at AABB side-plane crossings.
// Inside each interval squared distance to the rectangle is a quadratic.
function segmentDistanceSquared(x,z,tx,tz,box){
  const l=box.x-box.w/2,r=box.x+box.w/2,n=box.z-box.d/2,f=box.z+box.d/2,dx=tx-x,dz=tz-z;
  const times=[0,1];
  for(const [a,d,edge] of [[x,dx,l],[x,dx,r],[z,dz,n],[z,dz,f]])if(d){
    const t=(edge-a)/d;if(t>0&&t<1)times.push(t);
  }
  times.sort((a,b)=>a-b);
  function d2(t){
    const a=x+t*dx,b=z+t*dz,ux=Math.max(0,l-a,a-r),uz=Math.max(0,n-b,b-f);
    return ux*ux+uz*uz;
  }
  let best=Infinity;
  for(let i=1;i<times.length;i++){
    const lo=times[i-1],hi=times[i],mid=(lo+hi)/2,px=x+mid*dx,pz=z+mid*dz;
    const ax=px<l?x-l:px>r?x-r:0,az=pz<n?z-n:pz>f?z-f:0;
    const bx=px<l||px>r?dx:0,bz=pz<n||pz>f?dz:0,den=bx*bx+bz*bz;
    const t=den?Math.max(lo,Math.min(hi,-(ax*bx+az*bz)/den)):lo;
    best=Math.min(best,d2(lo),d2(hi),d2(t));
  }
  return best;
}
test('exact collision agrees with independent geometric oracle at normal and large radii',()=>{
  let seed=903;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  const boxes=Array.from({length:18},()=>({x:random()*40-20,z:random()*40-20,w:.1+3*random(),d:.1+3*random()}));
  const g=Geometry.create(scene(boxes)),radii=[.028,.17,.27,.315,1.2,2.1];
  for(let i=0;i<3500;i++){
    const x=random()*50-25,z=random()*50-25,span=i%3?5:50,tx=x+(random()-.5)*span,tz=z+(random()-.5)*span,r=radii[i%radii.length];
    const expected=boxes.every(b=>segmentDistanceSquared(x,z,tx,tz,b)>=r*r-1e-10);
    assert.equal(g.lineClear(x,z,tx,tz,r),expected,'segment '+i);
    const empty=boxes.every(b=>segmentDistanceSquared(x,z,x,z,b)>=r*r-1e-10);
    assert.equal(g.blocked(x,z,r),!empty,'point '+i);
  }
  assert.equal(g.lineClear(NaN,0,0,0),false);
  assert.equal(g.blocked(Infinity,0),true);
  const a=Geometry.create(scene([{x:0,z:0,w:1,d:1}]));
  assert(a.lineClear(-1,-.77,1,-.77,R));assert(!a.lineClear(-1,-.769,1,-.769,R));
});
test('geometry snapshots its immutable colliders and floor zones; invalid slides fail closed',()=>{
  const w=scene([{x:0,z:0,w:1,d:1}]),g=Geometry.create(w);
  w.colliders[0].x=100;w.floorZones[0].maxZ=-100;
  assert(g.blocked(0,0));assert(g.zoneAt(0,0));assert(Object.isFrozen(g.colliders[0]));
  const a=g.slide(0,-2,.1,1.5);
  assert(Math.abs(a.x-.1)<1e-8&&a.z<=-.77&&a.blockedZ);
  assert.deepEqual(g.slide(0,-2,Infinity,0),{x:0,z:-2,blockedX:true,blockedZ:true});
});
test('partial preparation has a strict item budget and synchronous completion returns identical route',()=>{
  const w=scene([{x:0,z:0,w:6,d:.3}]);
  const g=Geometry.create(w),origin={x:0,z:-4},m=goal(0,4);
  const baseline=Planner.create(w,g),cold=baseline.findRoute(origin,m);
  const planner=Planner.create(w,g);
  const first=planner.prepare(origin,17);
  assert.deepEqual(first,{complete:false,ready:0,unavailable:0,total:1,worked:17});
  assert.equal(planner.stats().pendingGrids,1);
  assert.deepEqual(planner.findRoute(origin,m),cold);
  assert.equal(planner.stats().pendingGrids,0);assert.equal(planner.stats().readyGrids,1);
  assert.equal(planner.stats().searches,1);
  assert(planner.prepare(origin,0).complete);assert.equal(planner.prepare(origin,100).worked,0);
  planner.resetRoute();const other={x:4,z:-4};
  assert.deepEqual(planner.findRoute(other,m),Planner.create(w,g).findRoute(other,m));
  assert(planner.canReach(other,m));assert.equal(planner.findRoute({x:NaN,z:0},m),null);
  planner.dispose();assert.equal(planner.stats().fields,0);
});
test('prewarming both authored floors leaves exact route queries unchanged',()=>{
  const w=scene([{x:0,z:0,w:6,d:.3}],{floorZones:[
    {id:0,minX:-6,maxX:6,minZ:-6,maxZ:6,y:0},{id:1,minX:20,maxX:28,minZ:-4,maxZ:4,y:3.9}]});
  const g=Geometry.create(w),planner=Planner.create(w,g),origin={x:0,z:-4};
  let a,rounds=0,n=0;
  do{a=planner.prepare(origin,31);assert(a.worked<=31);n+=a.worked;assert(++rounds<2000);}while(!a.complete);
  assert.equal(a.ready,2);assert.equal(a.unavailable,0);
  assert.equal(planner.stats().workItems,n);assert.equal(planner.stats().searches,0);
  const queries=[[origin,goal(0,4)],[{x:23,z:-3},goal(26,3)]];
  for(const [from,m] of queries)assert.deepEqual(planner.findRoute(from,m),Planner.create(w,g).findRoute(from,m));
  assert.equal(planner.findRoute(origin,goal(26,3)),null);
});
test('browser idle preparation respects deadlines, hidden/page lifecycle, stale callbacks and disposal',()=>{
  let seq=0,queue=new Map();const events=new Map();
  const e={addEventListener(k,f){(events.get(k)||events.set(k,new Set()).get(k)).add(f);},removeEventListener(k,f){events.get(k)?.delete(f);}};
  const doc={...e,hidden:false,defaultView:{...e,performance,navigator:{getGamepads:()=>[]},
    requestIdleCallback(cb){queue.set(++seq,cb);return seq;},cancelIdleCallback(k){queue.delete(k);}},getElementById:()=>null};
  const emit=type=>{for(const f of events.get(type)||[])f({});};
  const w=scene([{x:0,z:0,w:6,d:.3}]);
  const p=SchoolPlayer.create({...e,ownerDocument:doc},w);
  assert.equal(queue.size,1);const run=time=>{
    const [id,cb]=queue.entries().next().value;queue.delete(id);cb({timeRemaining:()=>time});
  };
  run(0);assert.equal(p.prepareNavigation(0).ready,0);assert.equal(queue.size,1);
  const old=queue.values().next().value;
  doc.hidden=true;emit('visibilitychange');assert.equal(queue.size,0);
  doc.hidden=false;emit('visibilitychange');assert.equal(queue.size,1);
  old({timeRemaining:()=>20});assert.equal(queue.size,1);assert.equal(p.prepareNavigation(0).ready,0);
  emit('pagehide');assert.equal(queue.size,0);emit('pageshow');assert.equal(queue.size,1);
  let iterations=0;while(queue.size){run(3);assert(++iterations<100);}
  assert(p.prepareNavigation(0).complete);
  emit('pagehide');emit('pageshow');assert.equal(queue.size,0);
  p.dispose();assert.equal(queue.size,0);
  const a=SchoolPlayer.create({...e,ownerDocument:doc},w);assert.equal(queue.size,1);
  const interrupted=queue.values().next().value;a.dispose();assert.equal(queue.size,0);
  interrupted({timeRemaining:()=>10});assert.equal(queue.size,0);
});

test('seating visibility can ignore exactly its own furniture, not a partition; walking still uses all colliders',()=>{
  const geometry=Geometry.create(scene([{x:0,z:0,w:.49,d:.47},{x:0,z:.45,w:4,d:.10}]));
  const own=geometry.colliders[0];
  assert(geometry.blocked(0,0));
  assert(geometry.lineClear(0,-.8,0,0,.06,own));
  assert(!geometry.lineClear(0,.9,0,0,.06,own));
  assert(!geometry.lineClear(0,-.8,0,0,.06));
});
