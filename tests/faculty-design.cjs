'use strict';
// The same test applies to the private and anonymized editions: neither a name nor
// a face reference is used. Gallery-only staff must be adults even when queried by ID.
const assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto');
global.window=global;
const dist=path.resolve(__dirname,'../docs');
for(const k of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer'])require(path.join(dist,k+'.js'));
const subject=SchoolWorld.npcs.filter(x=>x.kind==='teacher');
const director=subject.find(x=>SchoolCharacterProfiles.get(x).formalTie);
assert(director,'the unchanged director still has a suit and tie');
assert(!SchoolCharacterProfiles.get(director).design,'director must not be overwritten');
const others=subject.filter(x=>x!==director);
const slots=['02','03','04','05','06','07','15','21','22','23','24','25','26'];
const cast=[...others,...slots.map(n=>({id:'staff-support-'+n}))];
assert.equal(others.length,12);
const meshes=new Set(),styles=new Set(),cuts=new Set(),summary=[];
for(const actor of cast){
 const p=SchoolCharacterProfiles.get(actor);assert.equal(p.adult,true);assert.equal(p.fictional,true);assert(p.design,actor.id);
 assert.equal(p,SchoolCharacterProfiles.get({id:actor.id,x:333,role:'other'},88));assert(Object.isFrozen(p.design));
 styles.add(p.design.hairFinish);cuts.add(p.design.cut);
 for(const key of ['skin','hair','shirt','pants','shoes','jacket','accent'])assert.match(p[key],/^#[0-9a-f]{6}$/i);
 let lo=0,hi=0;
 for(const detail of [.52,1.34]){
  const m=SchoolRenderer.inspectCharacterMesh(actor,detail),n=m.mesh.length/12;assert(!m.fallback);assert(n<52000);
  assert(m.mesh.every(Number.isFinite));
  if(detail<1)lo=n;else{hi=n;meshes.add(crypto.createHash('sha256').update(Buffer.from(Float32Array.from(m.mesh).buffer)).digest('hex'));}
 }
 assert(hi>lo);summary.push(hi);
}
assert.equal(meshes.size,25);assert(cuts.size>=8);assert(styles.size>=10);
console.log('PASS:',cast.length,'unique designed adult meshes at 2 LODs,',styles.size,'hair finishes,',cuts.size,'signature garment cuts, max',Math.max(...summary),'vertices.');
