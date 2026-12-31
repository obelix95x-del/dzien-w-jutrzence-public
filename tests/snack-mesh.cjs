/* Generic unbranded snack prop meshes for fictional avatars only.
 * All objects share the same arm rig and do not alter normal profiles.
 */
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
for(const f of ['character-profiles','character-body'])require(path.join(__dirname,'../dist/',f+'.js'));
const P=globalThis.SchoolCharacterProfiles, B=globalThis.SchoolCharacterBody;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function mesh(profile,detail){
 const data=[];B.build({put(p,n,c,k,ao,b){data.push({p,n,c,k,ao,b});}},profile,detail);return data;
}
// Pure synthetic fixtures at different garment widths + heights, no real data.
const base=P.get({id:'synthetic-avatar-1',kind:'adult'}),
 fixtures=[{...base,build:.86,shoulderRatio:.92,accessory:'bag'},
  {...base,build:1.04,shoulderRatio:1,accessory:'watch'},
  {...base,build:1.38,shoulderRatio:1.08,accessory:'clipboard'},
  {...P.get({id:'student-k',kind:'student'}),accessory:'bag'}];
const kinds=['snack-chips','snack-burger','snack-fries'],levels=[.52,.83,1.34];
const results={};
for(const [i,p] of fixtures.entries()){
 const before=JSON.stringify(p);
 for(const d of levels){
  const original=mesh(p,d);assert.equal(original.filter(v=>v.k===29).length,0);
  const x=.249*clamp(p.build,.84,p.special==='snacks'?1.62:1.38)*Math.sqrt(clamp(p.shoulderRatio,.9,1.10))-.035;
  for(const name of kinds){
   const variant={...p,accessory:name}, data=mesh(variant,d),prop=data.filter(v=>v.k===29);
   assert(prop.length>180&&prop.length<=2300&&prop.length%3===0,name+' bounded prop complexity');
   assert(data.length<26000,name+' body and prop vertex budget');
   assert.deepEqual(prop,mesh({...variant},d).filter(v=>v.k===29),'deterministic generic prop');
   assert(prop.every(v=>v.b===4&&v.p.every(Number.isFinite)&&v.n.every(Number.isFinite)),name+' one right-hand rig');
   assert(prop.every(v=>Math.abs(Math.hypot(...v.n)-1)<1e-8),name+' finite normals');
   assert(prop.every(v=>Math.abs(v.p[0]-x)<.062&&Math.abs(v.p[1]-.84)<.091&&Math.abs(v.p[2]-.065)<.101),name+' near hand; not a floating object');
   // The entire prop tilts as one piece with the grip, towards the forearm's
   // future raised direction. Check its food end leads forwards in bind.
   const top=prop.filter(v=>v.p[2]>.115);
   if(name!=='snack-burger')assert(top.length>0&&top.some(v=>v.p[1]<.84),name+' opening angles forwards');
   assert(new Set(prop.map(v=>v.c)).size>=4,name+' layered colours');
   // The outermost edge or base must be close to the right-hand mesh,
   // across all widths. Exact hand coordinates may change with accessories.
   const hand=data.filter(v=>v.k===24&&v.b===4&&v.p[1]<.93&&v.p[1]>.77);
   let nearest=Infinity;
   for(const a of prop)for(const b of hand)nearest=Math.min(nearest,Math.hypot(...a.p.map((q,j)=>q-b.p[j])));
   assert(nearest<.018,name+' physically grips hand, nearest '+nearest);
   if(i===0){results[name]??=[];results[name].push(prop.length);}
  }
 }
 assert.equal(JSON.stringify(p),before,'normal profile never overwritten');
}
const baseK=P.get({id:'student-k',kind:'student'}),model=mesh(baseK,.52);
assert(baseK.fictional&&baseK.special==='snacks'&&baseK.accessory==='snacks'&&baseK.build===1.62,'v32 native fictional set remains intact');
for(const d of levels){
 const native=mesh(baseK,d).filter(v=>v.k===29);
 assert(native.length>300&&native.length<=640,'bounded three-prop rig');
 for(const [bone,swatches] of [[3,['#e1a33f','#b84c47','#f2cf66']],[4,['#74452c','#6fa743','#edc955']]]){
  const vertices=native.filter(v=>v.b===bone);assert(swatches.every(c=>vertices.some(v=>v.c===c)));
 }
 assert(native.every(v=>[3,4].includes(v.b)&&v.p.every(Number.isFinite)&&v.n.every(Number.isFinite)));
}
// Production renderer's inspect API uses these same generated triangles;
// variants must not affect head pixels, nor the standard cached appearance.
for(const f of ['face-material','character-head','renderer'])require(path.join(__dirname,'../dist/',f+'.js'));
const R=globalThis.SchoolRenderer;
const actor={id:'synthetic-avatar-1',kind:'adult'};
const standard=R.inspectCharacterMesh(actor,1.34);
function select(data,condition){const out=[];for(let i=0;i<data.length;i+=12)if(condition(data,i))out.push(...data.slice(i,i+12));return out;}
const originalHead=select(standard.mesh,(a,i)=>a[i+1]>1.45&&a[i+9]!==29);
for(const snackKind of ['chips','burger','fries']){
 const variant=R.inspectCharacterMesh({...actor,snackKind},1.34);
 assert.equal(variant.profile.accessory,'snack-'+snackKind);
 const food=select(variant.mesh,(a,i)=>a[i+9]===29);
 assert(food.length>180*12&&food.length<=2300*12);
 assert(food.every((v,i)=>i%12!==11||v===4));
 assert(variant.mesh.length/12<=52000);
 assert.deepEqual(originalHead,select(variant.mesh,(a,i)=>a[i+1]>1.45&&a[i+9]!==29),'accessory cannot alter visible head geometry');
}
assert.strictEqual(R.inspectCharacterMesh(actor,1.34).profile,standard.profile,'renderer variants preserve original profile identity');
console.log(JSON.stringify({status:'OK',fixtures:fixtures.length,levels,props:results,grip:'bone 4',defaultAccessoriesPreserved:true},null,2));
