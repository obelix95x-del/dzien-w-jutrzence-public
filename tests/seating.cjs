const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;const dist=path.resolve(__dirname,'../dist');
for(const f of ['faculty.js','world.js','player.js'])require(path.join(dist,f));
const listeners=new Map(),eventTarget={addEventListener(k,f){(listeners.get(k)||listeners.set(k,[]).get(k)).push(f);},removeEventListener(){}};
const doc={...eventTarget,hidden:false,getElementById:()=>null,defaultView:{...eventTarget,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...eventTarget,ownerDocument:doc},SchoolWorld,{canInput:()=>true});
p.update(0,true);const head=p.npcs.find(n=>n.id==='teacher-alfa');
assert(p.setRoom(head.x,head.z+.88,Math.PI));
assert.equal(p.getNear().id,head.id);
assert.equal(p.interact().id,head.id);
assert(!p.getFreeSeat());
p.reset();
const emit=(type,code)=>{for(const cb of listeners.get(type)||[])cb({code,repeat:false,preventDefault(){},target:{tagName:'CANVAS'}});};
const frames=(number=60)=>{for(let i=0;i<number;i++)p.update(1/60,true);};
const W=SchoolWorld;assert(W.seats.length>50);assert.equal(new Set(W.seats.map(s=>s.id)).size,W.seats.length);
p.update(0,true);
function attempt(seat){
 for(let j=0;j<16;j++)for(const d of [.57,.72,.90,1.08]){
  const a=j*Math.PI/8,x=seat.x+Math.sin(a)*d,z=seat.z+Math.cos(a)*d;
  if(!p.setRoom(x,z,0)||Math.hypot(p.camera.x-x,p.camera.z-z)>.001)continue;
  const before=p.getPose(),floor=p.getFloor();emit('keydown','KeyF');
  if(p.getFreeSeat()?.id!==seat.id){if(p.getFreeSeat())p.leaveFreeSeat();continue;}
  assert.equal(p.getFloor(),floor);assert.deepEqual(p.getPose(),before);
  const c={...p.camera};assert(Math.abs(c.x-seat.x)<1e-8&&Math.abs(c.z-seat.z)<1e-8);assert(Math.abs(c.y-W.floorZones.find(f=>f.id===floor).y-1.19)<1e-8);
  assert(!p.startJump());emit('keydown','KeyW');frames(20);assert.equal(p.camera.x,c.x);assert.equal(p.camera.z,c.z);emit('keyup','KeyW');
  assert.equal(p.getNear().kind,'stand');assert.equal(p.interact().kind,'stand');assert.deepEqual(p.getPose(),before);assert(!p.getFreeSeat());return true;
 }
 return false;
}
let chairs=0,benches=0,upstairs=0;
for(const s of W.seats){if(attempt(s)){if(s.kind==='bench')benches++;else chairs++;if(s.x>30)upstairs++;}}
assert(chairs>15&&benches>5&&upstairs>3,{chairs,benches,upstairs});
let viaE=false;
for(const s of W.seats){if(viaE)break;for(let j=0;j<16&&!viaE;j++){const a=j*Math.PI/8;if(!p.setRoom(s.x+Math.sin(a)*.72,s.z+Math.cos(a)*.72,0))continue;if(p.getNear()?.kind==='seat'){p.interact();assert(p.getFreeSeat());p.interact();assert(!p.getFreeSeat());viaE=true;}}}
assert(viaE,'E must also seat and stand');
p.dispose();console.log({furnitureSeats:W.seats.length,chairs,benches,upstairs,safeReturn:true});
