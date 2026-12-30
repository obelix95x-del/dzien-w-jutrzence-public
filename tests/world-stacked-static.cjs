'use strict';
// Exact authored fictional stacked charts, visible opening and transferred
// floor cues. Navigation behavior and generated grid proofs are separate.
const assert=require('node:assert/strict'),crypto=require('node:crypto');global.window=global;
for(const m of ['faculty','world'])require('../dist/'+m+'.js');const w=SchoolWorld,{stair:st}=w,eps=.002,sha=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
assert.equal(w.rooms.length,29);assert.equal(w.floorZones.length,3);assert.equal(w.colliders.length,300);assert.equal(w.seats.length,89);assert.equal(w.interactables.length,60);assert.equal(w.npcs.length,33);
assert.equal(sha(w.stair),'2e783adb2653f48348ecd7d45f7a15d68b3fe49483e49cbf27bfe10bcb2371af');
assert.deepEqual([0,1].map(f=>w.rooms.filter(q=>q.floor===f&&q.subject).length),[5,5]);
for(const id of ['history','civics','religion','art','music','it','technology'])assert.equal(w.interactables.find(q=>q.id===id).floor,1);
assert(w.interactables.some(q=>q.kind==='staffroom'&&q.floor===1));
assert.equal(w.physical({x:0,z:36,floor:0}).x,0);
assert.equal(w.physical({x:43,z:36,floor:1}).x,0);
assert.equal(w.physical({x:72,z:36,floor:2}).x,0);
const overlap=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c);
for(const b of w.boxes){if(b.floor===0&&b.kind==='roof'&&b.y<4){
 assert(overlap(b.x-b.w*.5,b.x+b.w*.5,-1.47,1.47)<=eps||overlap(b.z-b.d*.5,b.z+b.d*.5,st.entryZ,st.exitZ)<=eps,'lower ceiling covers stair opening');
}
if(b.floor===1&&b.kind==='floor'&&b.y<4.10){
 assert(overlap(b.x-b.w*.5,b.x+b.w*.5,43-1.47,43+1.47)<=eps||overlap(b.z-b.d*.5,b.z+b.d*.5,st.entryZ,st.endZ)<=eps,'upper slab covers stair opening');
}}
const treads=w.boxes.filter(b=>b.floor===2&&b.kind==='floor'&&Math.abs(b.x-st.stairX)<eps&&Math.abs(b.w-2.83)<eps&&Math.abs(b.h-.024)<eps).sort((a,b)=>a.z-b.z);
assert.equal(treads.length,st.steps);for(let i=1;i<treads.length;i++){assert(treads[i].y>treads[i-1].y);assert(overlap(treads[i-1].z-treads[i-1].d/2,treads[i-1].z+treads[i-1].d/2,treads[i].z-treads[i].d/2,treads[i].z+treads[i].d/2)>0);}
for(const [id,x,z] of [['technology',-10.04,24.3],['religion',10.04,12.6]]){
 const q=w.interactables.find(p=>p.id===id);assert.equal(q.floor,1);
 const marker=b=>b.kind==='floor'&&b.w<.95&&b.d<.95;
 const old=w.boxes.filter(b=>b.floor===0&&marker(b)&&b.y>.016&&b.y<.042&&Math.abs(b.x-x)<.4&&Math.abs(b.z-z)<.001);
 assert.equal(old.length,0,id+' stale lower interaction marker');
 const next=w.boxes.filter(b=>b.floor===1&&marker(b)&&b.y>3.916&&b.y<3.942&&Math.abs(b.x-q.x)<.4&&Math.abs(b.z-q.z)<.001);
 assert.equal(next.length,3,id+' moved lesson marker missing');
 for(const b of next)assert(!w.colliders.some(o=>(o.floor||0)===1&&overlap(b.x-b.w/2,b.x+b.w/2,o.x-o.w/2,o.x+o.w/2)>0&&overlap(b.z-b.d/2,b.z+b.d/2,o.z-o.d/2,o.z+o.d/2)>0),id+' marker overlaps collider');
}
// Relocated adjacent subject plaques must leave a physical text gap.
// Preserve exact station label, floor and center; only the approved width
// was reduced after actual GL2/Canvas showed overlapping text upstream.
for(const group of [['history','civics','religion'],['it','technology'],['art','music']]){
 const tags=group.map(id=>{
  const p=w.interactables.find(q=>q.id===id);
  const s=w.signs.find(q=>q.floor===1&&q.y===5.25&&q.text===p.label&&Math.abs(q.z-p.z)<.001);
  assert(s&&s.width===1.36,id+' missing spaced upper subject plaque');
  assert(w.boxes.some(b=>b.floor===1&&b.kind==='sign'&&Math.abs(b.x-(s.x-s.normal.x*.036))<.001&&b.y===s.y&&Math.abs(b.z-s.z)<.001&&b.d===s.width),id+' backing plaque width');
  return s;
 }).sort((a,b)=>a.z-b.z);
 for(let j=1;j<tags.length;j++)assert(tags[j].z-tags[j-1].z-(tags[j].width+tags[j-1].width)/2>=.099,'upper subject labels overlap');
}
// Reused shaft lamp is mounted to the actual upper ceiling, not the
// removed ground ceiling. No physics collision or new fixture was added.
assert.equal(w.boxes.filter(b=>b.floor===0&&b.kind==='light'&&Math.abs(b.x)<.001&&b.z===37.8).length,0);
const shaftLights=w.boxes.filter(b=>b.floor===2&&b.kind==='light');assert.equal(shaftLights.length,2);
const [housing,diffuser]=[...shaftLights].sort((a,b)=>b.y-a.y);
assert(housing.x===st.stairX&&diffuser.x===st.stairX&&housing.z===37.8&&diffuser.z===37.8&&housing.color==='#c4c0ac'&&diffuser.color==='#fff5cd');
assert.deepEqual([housing.w,housing.h,housing.d,diffuser.w,diffuser.h,diffuser.d],[1.7,.1,.35,1.55,.04,.24]);
const upperRoof=w.boxes.find(b=>b.floor===1&&b.kind==='roof'&&Math.abs(b.x-st.upperX)<b.w/2&&Math.abs(b.z-housing.z)<b.d/2&&Math.abs((b.y-b.h/2)-(housing.y+housing.h/2))<eps);
assert(upperRoof,'shaft lamp must attach to actual ceiling');
assert(Math.abs((housing.y-housing.h/2)-(diffuser.y+diffuser.h/2))<eps,'diffuser floats below housing');
assert(diffuser.y-diffuser.h/2-st.rise>3.4,'stair lamp obstructs traversal headroom');
assert.equal(w.rooms.find(r=>r.id==='schody-chodzone')?.lighting,'interior');
console.log(JSON.stringify({floors:w.floorZones.length,classes:[5,5],treads:treads.length,transferredMarkers:6,rooms:w.rooms.length,actors:w.npcs.length,stations:w.interactables.length,seats:w.seats.length,colliders:w.colliders.length}));
