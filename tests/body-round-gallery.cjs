/* Exercise the isolated studio preset through the real gallery button / selection
   and through the same actual mesh builders the full-body gallery uses. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const D=path.join(__dirname,'..','docs');global.window=global;
for(const f of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer'])require(path.join(D,f+'.js'));
const W=SchoolWorld,C=SchoolCharacterProfiles,R=SchoolRenderer,s=C.studioModel,p=C.get(s);
assert.ok(Object.isFrozen(s)&&p.fictional&&!p.adult);assert(!W.npcs.some(n=>n.id===s.id));
assert.equal(p.special,null);assert.equal(p.accessory,'none');assert.equal(p.portrait,undefined);
assert(s.name.includes('Fikcyjny model'));assert(p.build>1.3&&p.build<=1.38);
assert.equal(p.studioTorsoEase,.08);assert(p.waistRatio>1.07);
assert(!C.knownIds.includes(s.id));
assert(W.npcs.every((n,i)=>C.get(n,i).studioTorsoEase===undefined));
const html=fs.readFileSync(path.join(D,'index.html'),'utf8');
assert.equal((html.match(/<button[^>]+id="gallery-round-preset"/g)||[]).length,1);
// Measure the sample's actual sweater shell before and after the relaxed fit.
// This also catches an accidentally ignored profile override or excessive
// lateral enlargement (which would pull the silhouette into the sleeves).
function torsoExtent(profile,detail){let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
 SchoolCharacterBody.build({put([x,y,z],normal,tint,material,ao,bone){
  if(material!==27||bone!==0||y<.95||y>1.09)return;
  minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);
 }},profile,detail);return{width:maxX-minX,depth:maxZ-minZ,front:maxZ};}
const earlier={...p,build:1.35,waistRatio:1.07,hipRatio:1.045,studioTorsoEase:0};
let lastV=0;
for(const detail of [0,.52,.83,1.34]){
 const m=detail?R.inspectCharacterMesh(s,detail):R.inspectDistantCharacter(s);assert(!m.fallback);assert.equal(m.profile.id,s.id);
 const verts=m.mesh;assert.equal(verts.length%36,0);assert(verts.every(Number.isFinite));const vs=verts.length/12;assert(vs>lastV&&vs<52000);lastV=vs;
 const bones=new Set();let xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity;
 for(let i=0;i<verts.length;i+=12){bones.add(verts[i+11]);if(verts[i+9]!==27||verts[i+11]!==0||verts[i+1]<.95||verts[i+1]>1.09)continue;
 xmin=Math.min(xmin,verts[i]);xmax=Math.max(xmax,verts[i]);zmin=Math.min(zmin,verts[i+2]);zmax=Math.max(zmax,verts[i+2]);}
 assert.equal(bones.size,5);const width=xmax-xmin,depth=zmax-zmin;assert(width>.501&&width<.62&&depth>.31&&depth<.37,`${detail}: width/depth ${width}/${depth}`);
 if(detail){const old=torsoExtent(earlier,detail),relaxed=torsoExtent(p,detail);
  assert(relaxed.width>old.width&&relaxed.width<old.width*1.065,`${detail}: balanced lateral fit`);
  assert(relaxed.front>old.front*1.09&&relaxed.front<old.front*1.19,`${detail}: forward midsection ease`);
  assert(relaxed.depth>old.depth*1.06&&relaxed.depth<old.depth*1.16,`${detail}: bounded depth increase`);
 }else assert(depth>.342,`${detail}: distant silhouette retains rounded volume`);
}
class El{constructor(){this.handlers={};this.children=[];this.value='';this.open=false;}addEventListener(k,f){(this.handlers[k]??=[]).push(f)} emit(k,e={}){for(const h of this.handlers[k]||[])h(e)} appendChild(o){this.children.push(o);if(this.value==='')this.value=o.value}replaceChildren(...e){this.children=e}setAttribute(){}showModal(){this.open=true}close(){this.open=false;this.emit('close')}focus(){}remove(){}}
const ids={},el=id=>ids[id]??=new El();el('gallery-zoom').value='portrait';el('gallery-angle').value='0';let frame,shown;
const worldIDs=W.npcs.map(n=>n.id),w={SchoolWorld:W,SchoolFaculty,SchoolCharacterProfiles:C,addEventListener(){},SchoolRenderer:{create(){return{render(_cam,people){shown=people[0]},resize(){},dispose(){}}}}};
vm.runInNewContext(fs.readFileSync(path.join(D,'character-gallery.js'),'utf8'),{window:w,SchoolRenderer:w.SchoolRenderer,document:{getElementById:el,createElement:()=>new El()},requestAnimationFrame:f=>(frame=f,1),cancelAnimationFrame(){},performance:{now:()=>0}});
el('character-gallery-btn').emit('click');frame(0);const initial=shown.id,opts=el('gallery-person'),count=opts.children.length;
for(let i=0;i<3;i++){el('gallery-round-preset').emit('click');frame(40+i*40);assert.equal(shown.id,s.id);assert.equal(opts.children.length,count+1);assert.equal(el('gallery-zoom').value,'full');}
opts.value='0';opts.emit('change');frame(200);assert.equal(shown.id,initial);assert.equal(el('gallery-zoom').value,'portrait');assert.deepEqual(W.npcs.map(n=>n.id),worldIDs);
console.log('PASS isolated fictional studio preset: independent from roster and portrait assets, correctly rounded four LOD meshes, real gallery control, repeat selection and prior view restored.');
