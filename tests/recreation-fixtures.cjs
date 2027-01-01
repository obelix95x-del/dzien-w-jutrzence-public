'use strict';
// Static art contact tests for the fictional gym and toy recreation set. There is
// deliberately no mechanism, new movement behavior, physical control or route change.
const A=require('node:assert/strict'),path=require('node:path');global.window=global;
require(path.resolve(process.env.SCHOOL_DIST||path.join(__dirname,'../docs'),'world.js'));const world=SchoolWorld;
const match=k=>world.boxes.filter(q=>q.fixtureFinish===k),near=(a,b,e=.003)=>Math.abs(a-b)<=e;
function overlap(a,b,e=0){return a.floor===b.floor&&['x','y','z'].every(k=>{const dim={x:'w',y:'h',z:'d'}[k];return Math.abs(a[k]-b[k])<=(a[dim]+b[dim])/2+e;});}
const legs=match('play-swing-leg');A.equal(legs.length,4);
const pads=world.boxes.filter(q=>near(q.w,.26)&&near(q.h,.12)&&near(q.d,.23)&&q.floor===0);
const swings=world.boxes.filter(q=>near(q.w,2.14)&&near(q.h,.13)&&near(q.d,.14)&&q.floor===0);A.equal(swings.length,1);
for(const q of legs){const dz=Math.sin(q.rotX),dy=Math.cos(q.rotX),top={x:q.x,y:q.y+q.h*dy/2,z:q.z+q.h*dz/2},bottom={x:q.x,y:q.y-q.h*dy/2,z:q.z-q.h*dz/2};
 A(pads.some(p=>Math.abs(p.x-bottom.x)<=p.w/2&&Math.abs(p.z-bottom.z)<=p.d/2&&bottom.y<p.y+p.h/2),'leg aligned with its decorative pad');A(swings.some(p=>['x','y','z'].every(k=>Math.abs(top[k]-p[k])<=p[{x:'w',y:'h',z:'d'}[k]]/2+.005)),'leg touches the top beam');}
const posts=match('play-canopy-post'),roof=world.boxes.filter(q=>q.playArt&&q.kind==='roof'&&q.rotZ);A.equal(posts.length,4);
for(const q of posts){const top=q.y+q.h/2;A(roof.some(b=>{const dx=q.x-b.x,dy=top-b.y,c=Math.cos(b.rotZ),s=Math.sin(b.rotZ),u=dx*c+dy*s,v=-dx*s+dy*c;return Math.abs(u)<=b.w/2+.004&&Math.abs(v)<=b.h/2+.004&&Math.abs(q.z-b.z)<=b.d/2+.004;}),'post meets the decorative pitched canopy');}
const bars=match('gym-wall-bar');A.equal(bars.length,20);const supports=bars.filter(q=>near(q.h,2.4));A.equal(supports.length,4);
const windows=world.boxes.filter(q=>q.kind==='window'||q.kind==='furniture'&&near(q.h,.1)&&near(q.d,1.82));
for(const q of bars){A(!windows.some(w=>overlap(q,w,.01)),'wall-bar silhouette clear of window and sill');if(supports.includes(q))A(world.boxes.some(w=>w.kind==='wall'&&overlap(q,w,.004)),'wall bar attached');else A(supports.filter(b=>overlap(q,b,.004)).length>=2,'decorative horizontal pieces join uprights');}
const titles=match('gym-assembly-sign');A.equal(titles.length,2);
for(const q of titles){A(!windows.some(w=>overlap(q,w,.005)),'assembly sign clear of windows');A(world.boxes.some(w=>w.kind==='wall'&&overlap(q,w,.005)),'assembly title flush to existing plaster');}
if(process.env.SCHOOL_RECREATION_BASELINE){delete global.SchoolWorld;require(path.join(process.env.SCHOOL_RECREATION_BASELINE,'world.js'));const old=SchoolWorld;for(const k of ['colliders','interactables','seats','rooms','npcs','floorZones','stair','spawn'])A.deepEqual(world[k],old[k],k+' unchanged');A.equal(world.boxes.length,old.boxes.length,'no geometry budget growth');A.equal(world.signs.length,old.signs.length);const labels=new Set(['APEL SZKOLNY','SZACUNEK · WSPÓŁPRACA']);let moved=0;for(let i=0;i<world.signs.length;i++){const a=world.signs[i],b=old.signs[i];if(JSON.stringify(a)!==JSON.stringify(b)){moved++;A.equal(a.text,b.text);A(labels.has(a.text));}}A.equal(moved,2);}
console.log('PASS: decorative recreation legs meet supports, canopy is attached, gym panels are window-clear, assembly signs wall-mounted; unchanged gameplay footprints and static geometry budget.');
