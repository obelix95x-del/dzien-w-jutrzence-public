const assert=require('node:assert/strict'),path=require('node:path');global.window=global;const dist=path.resolve(__dirname,'../dist');for(const f of ['faculty.js','world.js','player.js'])require(path.join(dist,f));
const W=SchoolWorld,st=W.stair,events=new Map(),eventTarget={addEventListener(k,f){(events.get(k)||events.set(k,[]).get(k)).push(f);},removeEventListener(){}};
const doc={...eventTarget,hidden:false,getElementById:()=>null,defaultView:{...eventTarget,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...eventTarget,ownerDocument:doc},W,{canInput:()=>true});
const emit=(type,code)=>{for(const cb of events.get(type)||[])cb({code,repeat:false,preventDefault(){},target:{tagName:'CANVAS'}});};
assert.deepEqual([0,1].map(f=>W.rooms.filter(q=>q.floor===f&&q.subject).length),[5,5]);
for(const subject of ['history','civics','religion','art','music','it','technology'])assert.equal(W.interactables.find(q=>q.id===subject).floor,1);
assert.equal(W.rooms.find(q=>q.id==='pietro-kadra').floor,1);const staff=W.interactables.find(q=>q.kind==='staffroom');assert(staff&&staff.floor===1);
p.update(0,true);assert(p.setRoom(3.35,st.z,Math.PI/2));
const start={...p.camera};let maxY=start.y,levels=new Set([p.getFloor()]),prev={...p.camera};emit('keydown','KeyW');
for(let i=0;i<620&&p.camera.x<30.7;i++){p.update(1/60,true);const c=p.camera;assert(Math.hypot(c.x-prev.x,c.z-prev.z)<.10,'horizontal teleport');assert(Math.abs(c.y-prev.y)<.13,'height teleport');maxY=Math.max(maxY,c.y);levels.add(p.getFloor());prev={...c};}
emit('keyup','KeyW');assert(p.camera.x>=30.7,JSON.stringify(p.camera));assert.deepEqual([...levels],[0,2,1]);assert(maxY-start.y>3.7);assert(!p.useStairs(W.interactables.find(q=>q.id==='stairs-down')));
assert(p.setRoom(30.75,st.z,-Math.PI/2));emit('keydown','KeyW');levels=new Set([p.getFloor()]);prev={...p.camera};
for(let i=0;i<620&&p.camera.x>18.6;i++){p.update(1/60,true);assert(Math.hypot(p.camera.x-prev.x,p.camera.z-prev.z)<.10);assert(Math.abs(p.camera.y-prev.y)<.13);levels.add(p.getFloor());prev={...p.camera};}
emit('keyup','KeyW');assert(p.camera.x<=18.6);assert.deepEqual([...levels],[1,2,0]);
// Assisted routing now plans a continuous route spanning the same stairs; no floor button.
assert(p.setRoom(18.5,st.z,Math.PI/2));let route=p.getRoute(staff);assert(route&&route.distance>10&&!route.needsStairs);
p.setNavigationTarget(staff);emit('keydown','KeyG');let last={...p.camera},seen=new Set();for(let i=0;i<3600;i++){p.update(1/60,true);seen.add(p.getFloor());assert(Math.hypot(p.camera.x-last.x,p.camera.z-last.z)<.10);last={...p.camera};if(p.getNear()===staff)break;}emit('keyup','KeyG');assert(seen.has(1)&&seen.has(2),JSON.stringify([...seen]));assert.equal(p.getNear()?.id,staff.id);
assert(p.setRoom(24,st.z,Math.PI/2));const pose=p.getPose(),height=p.camera.y;assert(p.restorePose(pose).restored);assert.equal(p.getFloor(),2);assert(Math.abs(p.camera.y-height)<.001);assert(p.restorePose({x:31.1,z:st.z,yaw:0}).restored);assert.equal(p.getFloor(),1);
p.dispose();console.log({classesPerFloor:[5,5],continuousSteps:st.steps,verticalRise:maxY-start.y,keyboardBothWays:true,assistedWalking:true,stairsSave:true,staffroom:true});
