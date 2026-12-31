const assert=require('node:assert/strict'),path=require('node:path');global.window=global;const dist=path.resolve(__dirname,'../docs');for(const f of ['faculty.js','world.js','player.js'])require(path.join(dist,f));
const W=SchoolWorld,st=W.stair,events=new Map(),eventTarget={addEventListener(k,f){(events.get(k)||events.set(k,[]).get(k)).push(f);},removeEventListener(){}};
const doc={...eventTarget,hidden:false,getElementById:()=>null,defaultView:{...eventTarget,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...eventTarget,ownerDocument:doc},W,{canInput:()=>true});const emit=(type,code)=>{for(const cb of events.get(type)||[])cb({code,repeat:false,preventDefault(){},target:{tagName:'CANVAS'}});};
assert(st.stacked&&st.entryZ>=33&&st.exitZ>40);assert.deepEqual([0,1].map(f=>W.rooms.filter(q=>q.floor===f&&q.subject).length),[5,5]);
for(const subject of ['history','civics','religion','art','music','it','technology'])assert.equal(W.interactables.find(q=>q.id===subject).floor,1);
assert.equal(W.rooms.find(q=>q.id==='pietro-kadra').floor,1);const staff=W.interactables.find(q=>q.kind==='staffroom');assert(staff&&staff.floor===1);
for(const b of W.boxes.filter(b=>b.floor===1&&b.kind==='floor')){const q=W.physical(b);assert(Math.abs(q.x)<14.5&&q.z>=-1&&q.z<42.5,'upper floor outside building footprint');}
const sample=()=>W.physical(p.camera);function continuity(prev,c){assert(Math.hypot(c.x-prev.x,c.z-prev.z)<.10,'visible horizontal jump');assert(Math.abs(c.y-prev.y)<.13,'height jump');}
p.update(0,true);assert(p.setRoom(0,st.entryZ-.70,0));const start=sample();let maxY=start.y,levels=new Set([p.getFloor()]),prev=start;emit('keydown','KeyW');
for(let i=0;i<620&&!(p.getFloor()===1&&p.camera.z>st.exitZ+.6);i++){p.update(1/60,true);const c=sample();continuity(prev,c);maxY=Math.max(maxY,c.y);levels.add(p.getFloor());prev=c;}
emit('keyup','KeyW');assert.equal(p.getFloor(),1,JSON.stringify(p.camera));assert(p.camera.z>st.exitZ+.6);assert.deepEqual([...levels],[0,2,1]);assert(maxY-start.y>3.7);assert(!p.useStairs(W.interactables.find(q=>q.id==='stairs-down')));
assert(p.setRoom(43,st.exitZ+.70,Math.PI));emit('keydown','KeyW');levels=new Set([p.getFloor()]);prev=sample();
for(let i=0;i<620&&!(p.getFloor()===0&&p.camera.z<st.entryZ-.50);i++){p.update(1/60,true);const c=sample();continuity(prev,c);levels.add(p.getFloor());prev=c;}
emit('keyup','KeyW');assert.equal(p.getFloor(),0);assert(p.camera.z<st.entryZ-.50);assert.deepEqual([...levels],[1,2,0]);
// Assisted routing crosses aligned floor charts without visible displacement or a key-triggered jump.
assert(p.setRoom(-.75,st.entryZ-1.6,0));let route=p.getRoute(staff);assert(route&&!route.needsStairs);
p.setNavigationTarget(staff);emit('keydown','KeyG');let last=sample(),seen=new Set();for(let i=0;i<3600;i++){p.update(1/60,true);seen.add(p.getFloor());const c=sample();continuity(last,c);last=c;if(p.getNear()===staff)break;}emit('keyup','KeyG');assert(seen.has(1)&&seen.has(2),JSON.stringify([...seen]));assert.equal(p.getNear()?.id,staff.id);
assert(p.setRoom(st.stairX,(st.entryZ+st.exitZ)/2,0));const pose=p.getPose(),height=p.camera.y;assert(p.restorePose(pose).restored);assert.equal(p.getFloor(),2);assert(Math.abs(p.camera.y-height)<.001);assert(p.restorePose({x:43,z:st.exitZ+.7,yaw:0}).restored);assert.equal(p.getFloor(),1);
// Side and far end can't enter the stair from ground or fall into the opening upstairs.
p.setRoom(2.07,(st.entryZ+st.exitZ)/2,-Math.PI/2);emit('keydown','KeyW');for(let i=0;i<70;i++)p.update(1/60,true);emit('keyup','KeyW');assert.equal(p.getFloor(),0);assert(p.camera.x>1.60);
p.setRoom(45.08,(st.entryZ+st.exitZ)/2,-Math.PI/2);emit('keydown','KeyW');for(let i=0;i<70;i++)p.update(1/60,true);emit('keyup','KeyW');assert.equal(p.getFloor(),1);assert(p.camera.x>44.6);
p.dispose();console.log({classesPerFloor:[5,5],stackedFootprint:true,continuousSteps:st.steps,verticalRise:maxY-start.y,keyboardBothWays:true,assistedWalking:true,stairsSave:true,guardedOpening:true,staffroom:true});
