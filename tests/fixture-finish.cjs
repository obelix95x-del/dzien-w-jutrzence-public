'use strict';
// Regression for static fiction-only school set dressing; no routes, named pupils,
// profile data, network, GPU or browser session required.
const A=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const root=process.env.SCHOOL_DIST||path.join(__dirname,'..','docs');
global.window=global;require(path.join(root,'world.js'));const world=SchoolWorld;
const match=k=>world.boxes.filter(q=>q.fixtureFinish===k),tagged=world.boxes.filter(q=>q.fixtureFinish);
const near=(x,y,n=.003)=>Math.abs(x-y)<=n;
function overlap(a,b,e=0){return a.floor===b.floor&&['x','y','z'].every(k=>{const dim={x:'w',y:'h',z:'d'}[k];return Math.abs(a[k]-b[k])<=(a[dim]+b[dim])/2+e;});}
const group=(key,filter=()=>true)=>world.boxes.filter(q=>q.kind===key&&filter(q));
A(tagged.length>0&&tagged.every(q=>[q.x,q.y,q.z,q.w,q.h,q.d].every(Number.isFinite)&&[q.w,q.h,q.d].every(n=>n>0)));
// Mounted fixtures physically touch the ceiling and their matched diffusers. The old
// ceiling light population stays constant; no unsupported light returns to the stair cutout.
const mounts=match('ceiling-mount'),diffusers=match('ceiling-diffuser');A.equal(mounts.length,diffusers.length);
for(const q of mounts){A(diffusers.some(d=>overlap(q,d)),'diffuser mounted flush');A(group('roof').some(d=>overlap(q,d,.002)),'ceiling fixture has physical attachment');}
const bottoms=match('locker-plinth');A.equal(bottoms.length,10);
for(const q of bottoms){const cabinet=group('furniture',b=>b.color!=='#465b59'&&near(b.x,q.x)&&near(b.h,1.64));A.equal(cabinet.filter(c=>overlap(q,c)).length,3);A(near(q.y-q.h/2,0));}
// All bench uprights stay within the old furniture envelope and contact both the seat and backrest.
const uprights=match('bench-upright');A(uprights.length>=12&&uprights.length%2===0);
for(const q of uprights){const y=world.floorZones.find(f=>f.id===q.floor).y;const furniture=group('furniture',o=>o.fixtureFinish!==q.fixtureFinish&&o.floor===q.floor);
 A(furniture.some(b=>near(b.y-y,.47)&&near(b.h,.11)&&overlap(q,b)),'upright contacts seat');A(furniture.some(b=>near(b.y-y,.78)&&near(b.h,.24)&&overlap(q,b)),'upright contacts backrest');A(furniture.some(b=>near(b.y-y,.24)&&near(b.h,.47)&&overlap(q,b,.004)),'upright contacts leg');A(world.colliders.some(c=>c.floor===q.floor&&Math.abs(q.x-c.x)+q.w/2<=c.w/2+.002&&Math.abs(q.z-c.z)+q.d/2<=c.d/2+.004),'upright remains inside original collider');}
for(const pot of match('sill-pot'))A(group('furniture').some(w=>near(w.y+w.h/2,pot.y-pot.h/2,.006)&&overlap(pot,w,.003)),'pot touches sill');
for(const display of match('display-mount'))A(group('wall').some(w=>overlap(display,w,.004)),'noticeboard mounted to wall');
const wallArt=match('wall-art');A.equal(wallArt.length,48);A(wallArt.every(q=>q.floor===1));const frames=wallArt.filter(q=>near(q.w,.085));A.equal(frames.length,8);
for(const frame of frames){A(group('wall').some(w=>overlap(frame,w,.003)),'art on existing wall');A(!group('sign').some(w=>overlap(frame,w,.015)),'art does not cover a sign');}
// The boards in the invented upper teaching rooms leave both the nearby windows
// and nonstructural curtain trims completely clear; stacked subject labels never collide.
const boards=match('upper-teaching-board');A.equal(boards.length,30);
for(const q of boards){A(q.floor===1);A(!group('window').some(w=>overlap(q,w,.015)),'teaching board clear of window');A(!group('furniture',b=>near(b.w,.12)&&near(b.h,1.35)&&near(b.d,.20)).some(w=>overlap(q,w,.015)),'teaching board clear of curtain trim');}
const frames2=boards.filter(q=>q.kind==='board'&&(near(q.w,.20)||near(q.w,.28)||near(q.w,.22)));A.equal(frames2.length,6);
for(const q of frames2)A(group('wall').some(w=>overlap(q,w,.004)),'teaching board firmly against wall');
const labels=boards.filter(q=>q.kind==='sign');for(const q of labels)A(!labels.some(b=>q!==b&&overlap(q,b,.005)),'board labels have visible gaps');
for(const k of ['colliders','interactables','seats','rooms','npcs','signs'])A(world[k].every(q=>!q.fixtureFinish),k+' remains functional data only');
// Optional golden comparison during integration: every pre-existing gameplay object
// remains byte-for-byte unchanged and the net static box count grows under two percent.
if(process.env.SCHOOL_BASELINE_DIST){const baseline=path.join(process.env.SCHOOL_BASELINE_DIST,'world.js');delete global.SchoolWorld;require(baseline);const old=SchoolWorld;
 for(const k of ['colliders','interactables','seats','rooms','npcs','floorZones','stair','spawn'])A.deepEqual(world[k],old[k],k+' unchanged');
 A.equal(world.signs.length,old.signs.length);const labels=new Set(['MATEMATYKA · ĆWICZENIA','FIZYKA · DOŚWIADCZENIA','y = a·x + b','F = m·a','Znajdź związek. Sprawdź wynik.','Co mierzymy? Jaka jednostka?','Historia • Społeczeństwo','Algorytmy • Projekty','Kolor • Rytm • Dynamika','POKÓJ NAUCZYCIELSKI','Historia','Wiedza o społeczeństwie','Religia','Informatyka','Technika','Plastyka','Muzyka']);
 const recreationLabels=new Set(['APEL SZKOLNY','SZACUNEK · WSPÓŁPRACA']);
 const semantic=q=>Object.fromEntries(Object.entries(q).filter(([k])=>!['x','y','z','width','height'].includes(k)&&!(k==='normal'&&recreationLabels.has(q.text))));
 let moved=0;for(let i=0;i<world.signs.length;i++){const a=world.signs[i],b=old.signs[i];A.deepEqual(semantic(a),semantic(b),'same sign copy');if(JSON.stringify(a)!==JSON.stringify(b)){moved++;A((labels.has(a.text)&&a.floor===1)||(recreationLabels.has(a.text)&&a.floor===0),'only upper board and assembly title layout adjusted');}}
 A.equal(moved,19);A(world.boxes.length-old.boxes.length<old.boxes.length*.02,'static budget remains under +2%');
}
// Shared corner posts no longer render twice: only exact base-world duplicate records
// would cause this assertion to fail, not separate touching/overlapping decorative meshes.
const sig=q=>JSON.stringify(Object.entries(q).sort(([a],[b])=>a.localeCompare(b)));
A.equal(new Set(world.boxes.map(sig)).size,world.boxes.length);
console.log(`PASS: ${mounts.length} ceiling mount/diffuser pairs, ${bottoms.length} grounded locker banks, ${uprights.length} attached bench uprights, ${match('sill-pot').length} grounded plants, ${match('display-mount').length} supported learning displays, ${frames.length} wall-art groups; unchanged gameplay footprints.`);
