'use strict';
// V17 sample expansion art invariants. Test placement and budget independently
// of rendering. Rebaseline intentionally if a later visual design changes.
const assert=require('node:assert/strict');
global.window=global;for(const mod of ['faculty','world','art-assets'])require('../dist/'+mod+'.js');
const W=SchoolWorld,{boxes,signs}=W;
const close=(a,b,tol=.0011)=>Math.abs(a-b)<=tol;
function one(filter,message){
 const a=boxes.filter(filter);assert.equal(a.length,1,message);return a[0];
}
function overlap(a0,a1,b0,b1){return Math.min(a1,b1)-Math.max(a0,b0);}
const desks=boxes.filter(b=>b.shape==='bevel'&&close(b.w,.81)&&close(b.h,.049)&&close(b.d,1.55));
assert.equal(desks.length,12);
for(const top of desks){
 const {x,z,w,d}=top;
 assert(close(top.y+top.h/2,.8325),'keeps old worktop for original props');
 const brace=one(b=>close(b.x,x)&&close(b.z,z)&&close(b.y,.712)&&close(b.w,w-.185)&&close(b.d,.045),'connected top cross brace');
 const edge=one(b=>close(b.x,x)&&close(b.z,z)&&close(b.y,.776)&&close(b.w,w-.025),'slim edge under worktop');
 assert(overlap(edge.y-edge.h/2,edge.y+edge.h/2,top.y-top.h/2,top.y+top.h/2)>0);
 for(const side of [-1,1]){
  const rail=one(b=>close(b.x,x+side*(w*.5-.092))&&close(b.z,z)&&close(b.y,.712)&&close(b.d,d-.26),'side rail');
  assert(overlap(rail.x-rail.w/2,rail.x+rail.w/2,brace.x-brace.w/2,brace.x+brace.w/2)>=0,'brace meets rail');
  for(const end of [-1,1]){
   const leg=one(b=>close(b.x,rail.x)&&close(b.z,z+end*(d*.5-.15))&&close(b.y,.406)&&close(b.h,.738),'desk leg');
   assert(leg.y+leg.h/2>=edge.y-edge.h/2,'desk leg reaches worktop edge');
  }
 }
}
// All twenty ground-room fixture mounts reach both housing and ceiling.
const mounts=boxes.filter(b=>close(b.y,3.625)&&close(b.w,1.66)&&close(b.h,.08)&&close(b.d,.28));
assert.equal(mounts.length,20);
for(const mount of mounts){
 const body=one(b=>close(b.x,mount.x)&&close(b.z,mount.z)&&close(b.y,3.55)&&close(b.w,1.70)&&close(b.h,.10),'fixture housing');
 assert(overlap(mount.y-mount.h/2,mount.y+mount.h/2,body.y-body.h/2,body.y+body.h/2)>0);
 assert(mount.y+mount.h/2>=3.64,'mount reaches roof slab');
}
// Seven sill pots rest on a real modelled saucer and a known wood sill;
// no visible decorative plant base is floating.
const pots=boxes.filter(b=>b.shape==='lathe'&&close(b.h,.146));
assert.equal(pots.length,7);
for(const pot of pots){
 const saucer=one(b=>close(b.x,pot.x)&&close(b.z,pot.z)&&close(b.h,.018)&&close(b.y,1.262),'saucer');
 assert(close(pot.y-pot.h/2,saucer.y+saucer.h/2));
 const sill=one(b=>close(b.x,pot.x)&&close(b.w,.36)&&close(b.h,.076)&&Math.abs(b.z-pot.z)<.70,'wood sill');
 assert(close(saucer.y-saucer.h/2,sill.y+sill.h/2));
 assert(Math.abs(sill.z-saucer.z)+saucer.d/2<=sill.d/2,'plant stays entirely within sill');
}
// Verify subject tags are separated, physically supported, and clear of
// the main board content. Language labels mount at top to clear its annex.
const pairs=[['Matematyka','Fizyka'],['Język polski','Język angielski'],['Chemia','Biologia'],['Historia','Wiedza o społeczeństwie'],['Plastyka','Muzyka']];
for(const [a,b] of pairs){
 const above=a==='Język polski',tagY=above?2.36:.73;
 const found=[a,b].map(label=>signs.find(s=>s.text===label&&close(s.y,tagY)));
 assert(found.every(Boolean),a+' and '+b+' must be mounted clear of main board');
 const [L,R]=found;
 assert(Math.abs(L.z-R.z)>(L.width+R.width)/2,'labels do not overlap');
 if(above){assert(L.y-L.height/2>1.91+.46/2,'labels above board caption');assert(L.y+L.height/2<=2.55,'labels below board top frame');}
 else assert(L.y+L.height/2<.90-.03,'labels below chalk ledge');
 for(const sign of found){
  const rail=one(t=>close(t.y,tagY)&&close(t.w,.29)&&close(t.d,3.40)&&Math.abs(t.z-sign.z)<1&&Math.abs(t.x-sign.x)<.30,'physical label rail');
  assert(Math.abs(sign.x-rail.x)<=rail.w/2+.065,'plaque physically attached to rail');
 }
}
// The German annex apron is physically connected to its original desk and
// cannot occlude the higher language-board notes in the reference room.
const deutsch=signs.find(s=>s.text==='DEUTSCH'),german=signs.find(s=>s.text==='Język niemiecki');
assert(deutsch&&german&&close(deutsch.y,.70)&&close(german.y,.53));
assert(deutsch.y+deutsch.height/2<=.82,'German annex heading below tabletop');
const apron=one(t=>close(t.x,11.34)&&close(t.z,4.2)&&close(t.w,.07)&&close(t.h,.35),'physical German annex apron');
assert(Math.abs(deutsch.x-apron.x)<.11&&apron.y+apron.h/2>=.82-.085/2);
const english=signs.find(s=>s.text==='ENGLISH CLUB');
assert(english&&english.x-english.width/2>8.94+.69/2,'club sign clears same-wall cards');
// Check deterministic authored mesh bound and unchanged canopy count using the
// existing renderer classifier/medium radial-segment budget. This is a raw
// topology estimate, not GPU memory or runtime FPS.
const isFoliage=b=>{
 const c=b.color.slice(1).match(/../g).map(x=>parseInt(x,16));
 return b.kind==='plant'&&b.y>.62&&c[1]>c[0]*1.07&&c[1]>c[2]*1.08;
};
const green=boxes.filter(isFoliage);
assert.equal(green.length,107,'incoming two upper foliage volumes only');
let tris=0,shapeCount=0;
for(const box of boxes){
 if(box.shape){let v=0;assert(SchoolArtAssets.emitShape(box,1,()=>v++));tris+=v/3;shapeCount++;}
 else tris+=isFoliage(box)?14*8*2:12;
}
assert.equal(shapeCount,98);
assert.equal(boxes.length,5268,'exact selected art plus incoming stacked wing/stairs');
// v16-relative cap was 73,652 ×1.08 =79,544.16; measured selected v19
// baseline 79,336. The reviewed v21 cabinet/science tranche adds exactly
// 1,316 raw triangles (1.659%), with no extra foliage, blocker or sign.
// Keep a strict <=2% scoped increment from that measured retained baseline;
// actual browser/fallback and reachability gates remain independent.
// The new upstream occupied floor/stair wing is a semantic expansion,
// not the v22 art-only tranche: deliberately rebaseline exact incoming
// geometry (v22 80,652 → merged 89,020). No gratuitous extra triangles.
assert.equal(tris,89152,'89,020 prior triangles plus 11 net boxes × 12 triangles');
assert.equal(signs.length,219,'exact incoming new upper/stair signage slots');
console.log(JSON.stringify({desks:desks.length,mounts:mounts.length,pots:pots.length,labelPairs:pairs.length,visualBoxes:boxes.length,signs:signs.length,foliage:green.length,rawBalancedTriangles:tris,authoredShapes:shapeCount}));
