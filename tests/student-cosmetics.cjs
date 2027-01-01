/* Fictional pupil cosmetics: same entry points and render mesh in the game and gallery. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;const dist=path.resolve(__dirname,'../docs');
for(const f of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer','player'])require(path.join(dist,f+'.js'));
const W=SchoolWorld,R=SchoolRenderer,students=['student-k','student-bolek'].map(id=>W.npcs.find(n=>n.id===id));
for(const n of students)assert(n?.fictional&&n.kind==='student');
const [snacker,bol]=students,ps=SchoolCharacterProfiles.get(snacker),pb=SchoolCharacterProfiles.get(bol);
assert(ps.build===1.18&&ps.portrait===3&&ps.special==='snacks'&&!ps.adult);
assert(pb.build<.9&&pb.height<1.46&&pb.special==='money'&&pb.outfit==='blazer'&&pb.accessory==='watch'&&!pb.adult);
const bagMesh=R.inspectCharacterMesh(snacker,.83).mesh,notesMesh=R.inspectCharacterMesh(bol,.83).mesh;
for(const mesh of [bagMesh,notesMesh])assert(!mesh.some((v,i)=>i%12===9&&v>=31&&v<=33),'detached money must not remain in character mesh');
assert(R.inspectCosmeticMotion(snacker,2.3)[0]>.95);assert(R.inspectCosmeticMotion(snacker,0)[0]<.2);
for(const n of students)assert.deepEqual(R.inspectCosmeticMotion(n,0,true),R.inspectCosmeticMotion(n,80,true),'reduced motion must be stationary');
const trail=R.inspectBanknoteTrail(),actor={...bol,x:2,y:0,z:4,yaw:0,floor:0};
const born=trail.update([actor],0,false)[0];assert(born&&!born.landed&&born.y>.65);
const mid=trail.update([{...actor,x:5,z:8,yaw:2}],.5,false)[0];
assert(mid.y<born.y&&mid.y>.02,'paper should fall progressively');
assert(Math.hypot(mid.x-born.x,mid.z-born.z)<.5,'airborne note should not follow source');
const landed=trail.update([{...actor,x:10,z:12,yaw:3}],1.1,false).find(n=>n.birth===0);
assert(landed.landed&&landed.y>=0&&landed.y<.03&&Math.abs(landed.pitch-Math.PI/2)<1e-8,'paper must land level with floor');
const stayed=trail.update([{...actor,x:17,z:18,yaw:1}],3.6,false).find(n=>n.birth===0);
assert.deepEqual([stayed.x,stayed.y,stayed.z,stayed.yaw],[landed.x,landed.y,landed.z,landed.yaw],'landed note must retain exact world position after player moves');
const faded=trail.update([actor],4.4,false).find(n=>n.birth===0);
assert(faded&&faded.size<1&&faded.size>0,'old notes disappear gradually');
assert(!trail.update([actor],4.8,false).some(n=>n.birth===0),'expired notes must be removed');
for(let t=5;t<600;t+=.25)assert(trail.update([actor],t,false).length<=8,'trail must remain bounded');
assert.deepEqual(trail.update([actor],600,true),[],'reduced motion must clear falling notes');
assert(trail.update([actor],601,false).length===1,'resume starts with one note; no backlog');
assert.deepEqual(trail.update([snacker],602,false),[],'switching gallery actor must clear notes');
assert(trail.update([actor],603,false).length===1,'new gallery selection starts fresh');
const bolStation=W.interactables.find(q=>q.npcId===bol.id),dialogue=bolStation?.dialogue?.[0]?.choices;
assert(dialogue.some(o=>o.label==='Uważaj na kieszeń!'&&o.reply),'dialogue choice remains available');
assert(bolStation.dialogueNote?.includes('znikną z podłogi')&&bolStation.dialogueNote.includes('ozdobami w grze'),'separate visible note accurately describes the cosmetic effect');

const eventTarget={addEventListener(){},removeEventListener(){}};
const doc={...eventTarget,hidden:false,getElementById:()=>null,defaultView:{...eventTarget,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...eventTarget,ownerDocument:doc},W,{canInput:()=>true});p.update(0,true);
for(const n of students){const station=W.interactables.find(q=>q.npcId===n.id);assert(station?.dialogue?.[0]?.choices.length>0);assert(p.goToInteraction(station));assert.equal(p.getNear().id,n.id);}
p.dispose();

const studio={boxes:[{kind:'floor',x:0,y:-.04,z:0,w:8,h:.08,d:8,color:'#d8d1c9',floor:0}],npcs:[],signs:[],floorZones:[]};
let frame;const c={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(im){frame=new Uint8ClampedArray(im.data);},drawImage(){},fillText(){}};
const canvas={width:400,height:400,clientWidth:400,clientHeight:400,getContext:type=>type==='2d'?c:null,addEventListener(){},removeEventListener(){}};
const r=R.create(canvas,studio);assert.equal(r.mode,'Canvas 3D');r.setQuality('high');
const cam={x:0,y:.83,z:2.4,yaw:Math.PI,pitch:0};
function draw(n,t,reduced){r.setReducedMotion(reduced);r.render(cam,[{...n,x:0,y:0,z:0,yaw:0,floor:0,galleryPreview:true,walkPhase:0,walkBlend:0}],t);return frame;}
function delta(a,b){let changed=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>30)changed++;return changed;}
for(const n of students){
 const a=draw(n,0,false),b=draw(n,n===snacker?2.3:1.55,false);assert(delta(a,b)>30,n.id+' must visibly animate in same fixed-position render');
 const d=draw(n,0,true),e=draw(n,1.55,true);assert.equal(delta(d,e),0,n.id+' reduced-motion render must remain fixed');
}
r.dispose();console.log('Two fictional pupils: distinct profiles, routes/dialogues, detached bounded banknotes that land and stay, actual animated CPU raster and stationary reduced-motion raster — pass.');
