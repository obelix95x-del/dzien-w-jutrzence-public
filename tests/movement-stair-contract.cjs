/* Stacked movement contract: pure chart seams, legacy portal/pose safety and fixed-step continuity. */
'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');global.window=global;
for(const f of ['faculty','world','player'])require('../dist/'+f+'.js');
const W=SchoolWorld,st=W.stair,G=SchoolNavigationGeometry.create(W),R=.27;
const old=require('./fixtures/navigation-legacy-poses-v22.json');
function rig(world=W,{pad=null}={}){const events=new Map(),e={addEventListener(k,f){(events.get(k)||events.set(k,[]).get(k)).push(f);},removeEventListener(){}};let time=0;const doc={...e,hidden:false,defaultView:{...e,navigator:{getGamepads:()=>pad?[pad]:[]},performance:{now:()=>time}},getElementById:()=>null};const p=SchoolPlayer.create({...e,ownerDocument:doc},world,{reducedMotion:true,prewarmNavigation:false});const emit=(type,code)=>{for(const cb of events.get(type)||[])cb({code,repeat:false,preventDefault(){},target:{tagName:'CANVAS'}});};const tick=(dt,active=true)=>{time+=dt*1000;p.update(dt,active);};p.setActive(true);tick(0);return {p,doc,emit,tick};}
function near(a,b,epsilon=1e-8){assert(Math.abs(a-b)<epsilon,`${a} != ${b}`);}
function free(p){for(const b of W.colliders){const dx=Math.max(0,Math.abs(p.x-b.x)-b.w/2),dz=Math.max(0,Math.abs(p.z-b.z)-b.d/2);assert(dx*dx+dz*dz>=R*R-2e-8,'blocked standing pose');}}

test('all four validated stair seams are exact split sweeps and continuous in physical projection',()=>{
 assert(Object.isFrozen(G.stair));const legs=[[0,2,st.lowerX,st.entryZ,1],[2,1,st.stairX,st.exitZ,1],[1,2,st.upperX,st.exitZ,-1],[2,0,st.stairX,st.entryZ,-1]];
 for(const [from,to,center,seam,dir] of legs)for(const lateral of [-.8,0,.8]){
  const x=center+lateral,z=seam-dir*.02,tx=x,tz=seam+dir*.02,c=G.crossStair(x,z,tx,tz);assert(c,`${from}→${to}`);assert.equal(c.next,to);assert.equal(G.zoneAt(c.x,c.z).id,to);
  const a=W.physical({x,z,floor:from}),b=W.physical({x:c.x,z:c.z,floor:to});near(a.x,b.x);near(Math.abs(a.z-b.z),.04);near(G.physicalDistance(x,z,c.x,c.z),.04);near(G.baseY(x,z),G.baseY(c.x,c.z));free({x,z});free(c);
  const slid=G.slide(x,z,0,dir*.04);near(slid.x,c.x);near(slid.z,c.z);assert(!slid.blockedX&&!slid.blockedZ);
 }
 for(const [from,,center,seam,dir] of legs){const x=center+st.width*.5-R+.001,z=seam-dir*.02;assert.equal(G.crossStair(x,z,x,seam+dir*.02),null);assert.equal(G.crossStair(center+1.10,z,center+1.10,seam+dir*.02),null);const p=G.slide(x,z,0,dir*.04);assert.equal(G.zoneAt(p.x,p.z).id,from);}
});
test('invalid stair topology does not re-enable the old E portal or teleport',()=>{
 const malformed={...W,stair:{...st,width:.4}},g=SchoolNavigationGeometry.create(malformed);assert.equal(g.stair,null);const moved=g.slide(st.lowerX,st.entryZ-.02,0,.04);assert.equal(g.zoneAt(moved.x,moved.z).id,0);
 const {p}=rig(malformed);try{const up=W.interactables.find(q=>q.id==='stairs-up');assert(p.setRoom(up.x,up.z,0));assert.equal(p.getFloorTransition('pietro-physics'),null);assert(!p.useStairs(up));assert.equal(p.getRoute('pietro-physics'),null);assert.equal(p.restorePose({x:st.upperX,z:st.exitZ+.5,yaw:0}).kind,'spawn');}finally{p.dispose();}
});
test('explicit legacy virtual portal remains compatible only for a world without walkable stairs',()=>{
 const up={id:'up',kind:'stairs',x:0,z:0,floor:0,radius:1.6,targetId:'down',targetFloor:1,targetX:24,targetZ:0,targetYaw:0},down={id:'down',kind:'stairs',x:24,z:0,floor:1,radius:1.6,targetId:'up',targetFloor:0,targetX:0,targetZ:0,targetYaw:0},target={id:'lesson',kind:'lesson',x:24,z:3,floor:1,radius:1};
 const legacy={spawn:{x:0,z:-2},floorZones:[{id:0,minX:-6,maxX:6,minZ:-6,maxZ:6,y:0},{id:1,minX:20,maxX:30,minZ:-6,maxZ:6,y:3.9}],rooms:[],colliders:[],seats:[],npcs:[],interactables:[up,down,target]};const {p}=rig(legacy);
 try{p.setNavigationTarget(target);assert.equal(p.getFloorTransition(target),up);assert.equal(p.getRoute(target).needsStairs,true);assert(p.setRoom(0,0,0));assert.equal(p.getNear(),up);assert(p.useStairs(up));assert.equal(p.getFloor(),1);assert.equal(p.getFloorTransition(target),null);}finally{p.dispose();}
});
test('logical chart walking remains bit-identical across regular/jittered fixed-step partitions',()=>{
 function run(parts){const r=rig();try{assert(r.p.setRoom(st.lowerX,st.entryZ-.70,0));r.emit('keydown','KeyW');let remaining=360,i=0;while(remaining){const n=Math.min(remaining,parts[i++%parts.length]);remaining-=n;r.tick(n/120);}r.emit('keyup','KeyW');assert.equal(r.p.getFloor(),1);return {...r.p.camera};}finally{r.p.dispose();}}
 assert.deepEqual(run([1,8,2,7,5,3]),run([2]));
});
test('old v22 logical saves restore exactly or safely nearby on same chart; new stair saves roundtrip',()=>{
 const {p}=rig(),counts={exact:0,nearby:0,spawn:0},nonexact=[];try{for(const row of old.poses){const r=p.restorePose(JSON.parse(JSON.stringify(row.pose)));assert(r.restored,row.label);assert.equal(p.getFloor(),row.floor,row.label);assert.equal(p.getFreeSeat(),null);assert.equal(p.getLessonSeat(),null);free(r.pose);counts[r.kind]++;const d=Math.hypot(r.pose.x-row.pose.x,r.pose.z-row.pose.z);assert(d<=2.401);near(r.pose.yaw,row.pose.yaw);near(r.pose.pitch,row.pose.pitch);if(r.kind==='exact')assert.deepEqual(r.pose,row.pose);else nonexact.push([row.label,+d.toFixed(2)]);}
 assert.deepEqual(counts,{exact:34,nearby:2,spawn:0});assert.deepEqual(nonexact,[['klub',.72],['stairs-up',.6]]);
 assert(p.setRoom(st.stairX,(st.entryZ+st.exitZ)/2,.1));const saved=p.getPose(),height=p.camera.y;const fresh=rig().p;try{assert.deepEqual(fresh.restorePose(saved),{restored:true,kind:'exact',pose:saved});assert.equal(fresh.getFloor(),2);near(fresh.camera.y,height);}
 finally{fresh.dispose();}
 for(const bad of [{x:24.9,z:12.9,yaw:0},{x:1e6,z:99,yaw:0},{x:null,z:2},null]){const r=p.restorePose(bad);assert.equal(r.kind,'spawn');assert.equal(p.getFloor(),0);free(r.pose);}
 }finally{p.dispose();}
});
test('crouch/pause/guide and deliberate cross-floor shortcuts respect the current stair chart',()=>{
 const r=rig(),{p}=r,staff=W.interactables.find(q=>q.kind==='staffroom');try{assert(p.setRoom(st.stairX,(st.entryZ+st.exitZ)/2,0));const initial=p.getPose(),height=p.camera.y;assert(!p.goToInteraction(staff));assert.deepEqual(p.getPose(),initial);assert(p.setNavigationTarget(staff));r.emit('keydown','KeyC');r.tick(1/120);assert(p.isCrouched());near(height-p.camera.y,.58);assert.equal(p.getRoute(staff),null);r.emit('keydown','KeyG');assert(!p.getNavigationStatus().active);assert(!p.startJump());r.emit('keydown','KeyW');for(let i=0;i<30;i++)r.tick(1/120);assert.equal(p.getFloor(),2);assert(p.camera.z>initial.z);p.setActive(false);const stopped=p.getPose();r.tick(500,false);p.setActive(true);r.tick(.1);assert.deepEqual(p.getPose(),stopped);assert(!p.isCrouched());assert(!p.getNavigationStatus().active);r.emit('keyup','KeyC');r.emit('keyup','KeyW');r.emit('keyup','KeyG');r.emit('keydown','KeyG');assert(p.getNavigationStatus().active);r.emit('keyup','KeyG');assert(!p.getNavigationStatus().active);}finally{p.dispose();}
});
