/* Data-only face material integration contract. No rendering, GPU, browser,
 * image output or personal data. Actual authored profile/world/atlas scripts
 * in classic-script realms, optional dependency deliberately omitted. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const defaultDist=path.resolve(__dirname,'../dist'),dist=path.resolve(process.env.SCHOOL_DIST||defaultDist),
 entryDist=path.resolve(process.env.SCHOOL_ENTRY_DIST||dist),simDist=path.resolve(process.env.SCHOOL_SIM_DIST||dist),
 designerFile=path.resolve(process.env.SCHOOL_DESIGNER||path.join(entryDist,'projektant.html')),
 fixtureFile=path.resolve(process.env.SCHOOL_FIXTURE||path.join(__dirname,'fixtures/simulation-v2-upstream.json'));
const read=(dir,name)=>fs.readFileSync(path.join(dir,name),'utf8'),sha=text=>crypto.createHash('sha256').update(text).digest('hex');
const source=read(dist,'face-material.js'),maps=[...source.matchAll(/'([A-Za-z0-9+/=]{1000,})'/g)].map(m=>m[1]);
assert.equal(maps.length,16,'expected 16 independent neutral atlas tiles');assert.equal(new Set(maps).size,16);
for(const encoded of maps){const bytes=Buffer.from(encoded,'base64');assert.equal(bytes.length,56*64);assert.equal(bytes.toString('base64'),encoded,'noncanonical/truncated embedded atlas');}
assert(!/\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage|document\.createElement|Image)\s*\(/.test(source),'atlas must not require runtime fetch/storage/DOM');
const html=read(entryDist,'index.html'),ordered=[...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(m=>m[1]);
assert(ordered.length>0);assert.equal(ordered.filter(f=>f==='face-material.js').length,1);
for(const [a,b] of [['character-profiles.js','face-material.js'],['face-material.js','character-head.js'],['character-head.js','character-body.js'],['character-body.js','renderer.js'],['renderer.js','main.js']]){
 assert(ordered.indexOf(a)>=0&&ordered.indexOf(a)<ordered.indexOf(b),'classic module order '+a+' → '+b);
}
if(process.env.SCHOOL_STANDALONE){
 const standalone=fs.readFileSync(process.env.SCHOOL_STANDALONE,'utf8'),inline=[...standalone.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 assert(!/<script[^>]+\bsrc=/.test(standalone),'standalone still depends on external script');
 // The current bundler adds a newline and escapes literal closing script
 // tags. The known self-contained material bytes have no such sequence.
 const materialIndex=inline.findIndex(x=>x==='\n'+source+'\n');
 assert(materialIndex>=0);assert.equal(inline.filter(x=>x==='\n'+source+'\n').length,1);
 assert.equal(materialIndex,ordered.indexOf('face-material.js'));
 assert.equal(inline.length,ordered.length,'ordered inline script count differs from entry');
 for(let i=0;i<ordered.length;i++){
  const text=read(entryDist,ordered[i]).replace(/<\/(?=script\b)/gi,'<\\/');
  assert.equal(sha(inline[i]),sha('\n'+text+'\n'),'standalone script bytes/order '+ordered[i]);
 }
}
function realm(hasMaterial){
 const r=vm.createContext({});r.window=r;
 for(const f of ['faculty.js','world.js','character-profiles.js',...(hasMaterial?['face-material.js']:[]),'character-head.js'])vm.runInContext(read(dist,f),r,{filename:f});
 return r;
}
const current=realm(true),fallback=realm(false),W=current.SchoolWorld,P=current.SchoolCharacterProfiles,M=current.SchoolFaceMaterial;
assert.equal(W.npcs.length,33);assert.equal(new Set(W.npcs.map(n=>n.id)).size,33);
assert.equal(M.count,16);assert.equal(typeof M.sample,'function');assert(Object.isFrozen(M));assert.equal(fallback.SchoolFaceMaterial,undefined);
assert.deepEqual([...P.knownIds].sort(),[...W.npcs].map(n=>n.id).sort());
const npcBytes=JSON.stringify(W.npcs),stationBytes=JSON.stringify(W.interactables);
const profiles=W.npcs.map((n,i)=>P.get(n,i)),profileBytes=JSON.stringify(profiles);
assert(profiles.every(p=>Object.isFrozen(p)&&p.fictional&&Number.isFinite(p.seed)&&p.headWidth>0));
let min=Infinity,max=-Infinity,sampleCount=0;const indices=new Set(),variants=new Set();
for(const [i,p] of profiles.entries()){
 indices.add(((p.seed^(p.seed>>>11))>>>0)%M.count);
 const signature=[];
 for(const x of [-.10,-.075,-.04,0,.03,.06,.10])for(const y of [1.48,1.485,1.52,1.55,1.59,1.61,1.65,1.701,1.704,1.71])for(const front of [-.6,.02,.15,.65,1]){
  const a=M.sample(p,x*p.headWidth,y,front,p.headWidth),b=M.sample(p,x*p.headWidth,y,front,p.headWidth);
  if(front<.03||y<1.485||y>1.704){assert.equal(a,null);assert.equal(b,null);continue;}
  assert(Array.isArray(a)&&a.length===3&&a.every(Number.isFinite));assert.deepEqual([...a],[...b]);
  for(const g of a){assert(g>=.58&&g<=1.42,'relative luminance out of conservative channel bound');min=Math.min(min,g);max=Math.max(max,g);}
  if(Math.abs(x)>=.086)assert.deepEqual([...a],[1,1,1],'outside face mask must be neutral');
  signature.push(...a);sampleCount++;
 }
 variants.add(sha(JSON.stringify(signature)));
 const first=M.sample(p,.03*p.headWidth,1.59,1,p.headWidth),expected=[...first];first[0]=NaN;
 assert.deepEqual([...M.sample(p,.03*p.headWidth,1.59,1,p.headWidth)],expected,'returned gain leaked mutable atlas state');
 assert.equal(JSON.stringify(P.get(W.npcs[i],i)),JSON.stringify(p));
 // Same owned profile metadata without optional material module.
 const old=fallback.SchoolCharacterProfiles.get(fallback.SchoolWorld.npcs.find(n=>n.id===p.id),i);
 assert.equal(JSON.stringify(old),JSON.stringify(p));
}
assert(variants.size>1&&indices.size>1);assert(min<1&&max>1);
// The stable 33-actor cast need not select every tile. Cover the remaining
// atlas indices with deterministic synthetic seeds, not imagined actors.
const allTileIndices=new Set();
for(let seed=1;seed<=M.count;seed++){
 const p={seed,adult:true},idx=((seed^(seed>>>11))>>>0)%M.count;allTileIndices.add(idx);
 const gain=M.sample(p,.04,1.58,1,1);assert(gain.every(x=>Number.isFinite(x)&&x>=.58&&x<=1.42));
}
assert.equal(allTileIndices.size,M.count);
assert.equal(JSON.stringify(W.npcs),npcBytes);assert.equal(JSON.stringify(W.interactables),stationBytes);assert.equal(JSON.stringify(profiles),profileBytes);

// A narrow integration smoke, not duplicate geometry audit: one low detail
// head with/without optional material, all other emitted data must match.
// Compare exact geometry/normal/kind/AO/bone and only permit skin colors
// to differ. Two repeated builds with the module are deterministic.
function headProbe(r,id,detail=.52){
 const p=r.SchoolCharacterProfiles.get(r.SchoolWorld.npcs.find(n=>n.id===id)),geom=[],colors=[],kinds=[];
 r.SchoolCharacterHead.build({put(point,normal,color,kind,ao,bone){
  const rgb=typeof color==='string'?[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255):[...color];
  assert(point.length===3&&normal.length===3&&rgb.length===3&&[...point,...normal,...rgb,kind,ao,bone].every(Number.isFinite));
  assert(rgb.every(x=>x>=0&&x<=1));geom.push(...point,...normal,kind,ao,bone);colors.push(...rgb);kinds.push(kind);
 }},p,detail);
 assert(kinds.length>0&&kinds.length%3===0);
 return {geometry:sha(JSON.stringify(geom)),colors,kinds,profile:JSON.stringify(p)};
}
const actor='student-k',withAtlas=headProbe(current,actor),again=headProbe(current,actor),withoutAtlas=headProbe(fallback,actor);
assert.equal(withAtlas.profile,withoutAtlas.profile);assert.equal(withAtlas.geometry,withoutAtlas.geometry);
assert.deepEqual(withAtlas.kinds,withoutAtlas.kinds);assert.deepEqual(withAtlas.colors,again.colors);assert.equal(withAtlas.geometry,again.geometry);
let tinted=0;
for(let i=0;i<withAtlas.kinds.length;i++){const j=i*3;if(withAtlas.colors[j]!==withoutAtlas.colors[j]||withAtlas.colors[j+1]!==withoutAtlas.colors[j+1]||withAtlas.colors[j+2]!==withoutAtlas.colors[j+2]){assert.equal(withAtlas.kinds[i],24,'atlas tinted non-skin material');tinted++;}}
assert(tinted>0,'atlas script loaded but not applied to head');
assert.equal(JSON.stringify(profiles),profileBytes);assert.equal(JSON.stringify(W.npcs),npcBytes);

// Existing immutable local progress format and separate designer proposal
// must stay independent of all face material/profile data.
for(const f of ['lessons.js','sim-domain.js','sim-codec.js','sim-storage.js','sim-selectors.js','sim.js'])vm.runInContext(read(simDist,f),current,{filename:f});
const S=current.SchoolSim,fixture=fs.readFileSync(fixtureFile,'utf8'),K=S.storageKey;
let raw=fixture,writes=0,deletes=0;
const storage={getItem:k=>k===K?raw:null,setItem(k,v){assert.equal(k,K);raw=v;writes++;},removeItem(){deletes++;}};
const game=S.create(storage),before=game.state;
assert.equal(game.exportSave(),fixture);
for(let i=0;i<profiles.length;i++)M.sample(profiles[i],.024,1.57,1,profiles[i].headWidth);
game.getDayGuide();game.getOverview();assert.equal(game.state,before);assert.equal(game.exportSave(),fixture);assert.equal(raw,fixture);assert.equal(writes,0);assert.equal(deletes,0);
const proposalRealm=vm.createContext({structuredClone}),designer=fs.readFileSync(designerFile,'utf8'),core=designer.match(/<script id="core">([\s\S]*?)<\/script>/);
assert(core&&!/<script[^>]+\bsrc=/.test(designer));assert(!designer.includes('face-material.js'));
vm.runInContext(core[1],proposalRealm,{filename:'designer-core'});
vm.runInContext('example()',proposalRealm);
const proposal=vm.runInContext('JSON.stringify(state)',proposalRealm);
assert.equal(JSON.parse(proposal).format,'school-sim/furniture-v1');
for(const foreign of [proposal,JSON.stringify({format:'school-sim/furniture-raw-backup-v1',raw:proposal})]){
 assert(!S.inspectSaveFile(foreign).ok);assert(!game.importSave(foreign).ok);
}
assert.equal(game.state,before);assert.equal(writes,0);assert.equal(deletes,0);assert.equal(raw,fixture);
const gameRaw=current.SchoolSimCodec.encodeRawBackup({current:fixture,legacy:null});assert(gameRaw.ok);
for(const foreign of [fixture,gameRaw.text])assert.throws(()=>vm.runInContext('parseProject('+JSON.stringify(foreign)+')',proposalRealm));
const visitSession=S.create(null),baseKeys=Object.keys(visitSession.state).sort();
for(let i=0;i<profiles.length;i++){const p=profiles[i],r=visitSession.markActivity('npc',{id:p.id,profile:p,faceMaterial:M.sample(p,.03,1.59,1,p.headWidth)});assert(r.newlyVisited);}
assert.equal(visitSession.state.xp,2);assert.equal(Object.keys(visitSession.state.npcVisits).length,33);
assert(Object.values(visitSession.state.npcVisits).every(x=>x===true));
const exported=JSON.parse(visitSession.exportSave());
assert(!Object.hasOwn(exported,'profile')&&!Object.hasOwn(exported,'faceMaterial'));
assert.deepEqual(Object.keys(exported).sort(),baseKeys);
assert.deepEqual(Object.keys(exported.npcVisits).sort(),[...profiles].map(p=>'1|'+p.id).sort());
assert.equal(JSON.stringify(W.npcs),npcBytes);assert.equal(JSON.stringify(W.interactables),stationBytes);
console.log(JSON.stringify({atlasSha256:sha(source),maps:maps.length,mapBytes:56*64,cast:profiles.length,usedMapIndices:indices.size,allTilesSampled:allTileIndices.size,distinctSignatures:variants.size,finiteSamples:sampleCount,minGain:+min.toFixed(5),maxGain:+max.toFixed(5),headSmokeVertices:withAtlas.kinds.length,tintedSkinVertices:tinted,headFallbackGeometryEqual:true,classicOrder:true,standalone:!!process.env.SCHOOL_STANDALONE,oldSaveExact:true,hiddenWrites:0,designerSeparate:true,npcEvidenceOnly:true},null,2));
