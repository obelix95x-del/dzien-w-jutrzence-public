'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;const dist=process.env.SCHOOL_DIST||path.join(__dirname,'../docs');
for(const f of ['faculty','world','concert-hall'])require(path.join(dist,f+'.js'));
const w=SchoolWorld,h=w.concertHall,o=h.roofOpening,c=h.showConsole,m=h.performers.canteenHost,A=c.approach;
assert(SchoolConcertHall.stats().active);assert(o.openAir);
assert.equal(c.label,'START POKAZU');assert.equal(c.kind,'digital-light-art');assert.deepEqual(A,{x:5.5,z:77.15,floor:0,yaw:0});
assert(c.z-c.d/2>h.dance.maxZ);assert(c.z+c.d/2<h.stage.minZ);assert(Math.hypot(m.x-A.x,m.z-A.z)>=2&&Math.hypot(m.x-A.x,m.z-A.z)<=3);
const s=w.signs.filter(s=>s.text===c.label);assert.equal(s.length,1);assert(s[0].normal.z===-1&&s[0].floor===0);
assert(w.colliders.some(b=>b.x===c.x&&b.z===c.z&&b.w===c.w&&b.d===c.d&&b.floor===0));
const R=.27,blocks=w.colliders.filter(b=>b.floor===0);
const blocked=(x,z)=>blocks.some(b=>{const X=Math.max(0,Math.abs(x-b.x)-b.w/2),Z=Math.max(0,Math.abs(z-b.z)-b.d/2);return X*X+Z*Z<R*R-1e-8});
for(let i=0;i<=100;i++){const f=i/100,x=m.x+(A.x-m.x)*f,z=m.z+(A.z-m.z)*f;assert(!blocked(x,z),'Marek approach obstructed');}
for(let x=h.dance.minX;x<=h.dance.maxX;x+=1)for(let z=h.dance.minZ;z<=h.dance.maxZ;z+=1)assert(!blocked(x,z));
const counts=SchoolConcertHall.stats();
assert.equal(counts.colliders,17);assert.equal(counts.signs,7);assert(counts.boxes>=500&&counts.boxes<=539);assert.equal(w.interactables.length,62);
console.log(JSON.stringify({console:c,boxCount:counts.boxes,colliders:counts.colliders,signs:counts.signs,routeSamples:101,danceClear:true,openRoof:true,walkDistance:Math.hypot(m.x-A.x,m.z-A.z)}));
