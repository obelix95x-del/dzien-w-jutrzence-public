/* Exact generated grid parity, lazy budget, corruption and geometry mismatch fallback. */
'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');global.window=global;
for(const f of ['faculty','world','movement-core','navigation-geometry','navigation-planner'])require('../dist/'+f+'.js');
const data=require('../dist/navigation-baked.js'),Planner=SchoolNavigationPlanner,Geometry=SchoolNavigationGeometry,world=SchoolWorld,g=Geometry.create(world),origin=world.spawn;
const chartCount=world.floorZones.length,gridItems=data.grids.reduce((sum,q)=>sum+2*q.width*q.height,0);assert.equal(chartCount,3);assert.equal(data.grids.length,chartCount);
const target=world.interactables.find(q=>q.id==='math');
const goal={point:target,r:target.radius,key:'fixture-math',isGoal:(x,z,margin=0)=>Math.hypot(x-target.x,z-target.z)<=target.radius-Math.min(margin,target.radius*.65)&&g.sameZone(x,z,target.x,target.z)&&g.lineClear(x,z,target.x,target.z,.028),moving:false};
function prepare(p,budget=4096){let result,n=0;do{result=p.prepare(origin,budget);assert(result.worked<=budget);assert(++n<2000);}while(!result.complete);assert.equal(result.ready,chartCount);assert.equal(result.unavailable,0);return result;}
function clone(){return JSON.parse(JSON.stringify(data));}
function checksum(r){let h=0x811c9dc5;for(const c of JSON.stringify([r.id,r.left,r.top,r.width,r.height,r.step,r.free,r.links]))h=Math.imul(h^c.charCodeAt(0),0x01000193);return(h>>>0).toString(16).padStart(8,'0');}
function unpack(s,count){const a=Buffer.from(s,'base64'),out=[];for(let i=0;i<a.length;){const c=a[i++],n=(c&127)+1;if(c&128){const v=a[i++];for(let j=0;j<n;j++)out.push(v);}else for(let j=0;j<n;j++)out.push(a[i++]);}assert.equal(out.length,count);return out;}
function literal(bytes){const result=[];for(let i=0;i<bytes.length;i+=128){const b=bytes.slice(i,i+128);result.push(b.length-1,...b);}return Buffer.from(result).toString('base64');}
const cold=Planner.create(world,g,null);const expected=cold.findRoute(origin,goal);assert(expected&&expected.length>1);prepare(cold);assert.equal(cold.stats().bakedGrids,0);const canonical=cold.exportBaked();assert.deepEqual(canonical,data);cold.dispose();
function sameRouteFallback(corrupt,expectedBaked=chartCount-1){const p=Planner.create(world,g,corrupt);try{const first=p.prepare(origin,17);assert(first.worked<=17);assert.equal(first.ready,0);assert.deepEqual(p.findRoute(origin,goal),expected);prepare(p,128);assert.equal(p.stats().bakedGrids,expectedBaked);assert.deepEqual(p.exportBaked(),canonical);}finally{p.dispose();}}
test('generated JavaScript is byte-for-byte reproducible from the live deterministic builder',()=>{
 const {spawnSync}=require('node:child_process'),path=require('node:path'),r=spawnSync(process.execPath,[path.join(__dirname,'../scripts/bake-navigation.cjs'),'--check'],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);
});
test('baked grids are lazy, exact byte-parity and strictly budgeted, never use a partial decode',()=>{
 const p=Planner.create(world,g,data);try{assert.equal(p.stats().readyGrids,0);assert.equal(p.stats().workItems,0);assert.equal(p.exportBaked(),null);assert.equal(p.prepare(origin,0).worked,0);assert.equal(p.stats().readyGrids,0);
 const partial=p.prepare(origin,17);assert.deepEqual(partial,{complete:false,ready:0,unavailable:0,total:chartCount,worked:17});assert.equal(p.stats().bakedGrids,0);assert.equal(p.stats().pendingGrids,1);
 assert.deepEqual(p.findRoute(origin,goal),expected);assert.equal(p.stats().bakedGrids,1);prepare(p,128);assert.equal(p.stats().bakedGrids,chartCount);assert.equal(p.stats().workItems,gridItems);assert.deepEqual(p.exportBaked(),canonical);
 }finally{p.dispose();assert.equal(p.stats().bakedGrids,0);}
});
test('geometry/profile/version mismatch and missing metadata use the exact builder',()=>{
 for(const mut of [d=>{d.version='other';},d=>{d.signature='other';},d=>{const s=JSON.parse(d.signature);s[1].capsuleRadius+=.01;d.signature=JSON.stringify(s);},d=>{d.grids.pop();}]){const bad=clone();mut(bad);sameRouteFallback(bad,0);}
 const changed={...world,colliders:world.colliders.map((b,i)=>i===0?{...b,x:b.x+.001}:b)},cg=Geometry.create(changed),a=Planner.create(changed,cg,null),b=Planner.create(changed,cg,data);try{prepare(a);prepare(b);assert.equal(b.stats().bakedGrids,0);assert.deepEqual(b.exportBaked(),a.exportBaked());assert.notEqual(b.exportBaked().signature,data.signature);}finally{a.dispose();b.dispose();}
});
test('real stacked seam topology is part of the exact bake signature',()=>{
 const changed={...world,stair:{...world.stair,width:world.stair.width-.08}},cg=Geometry.create(changed);assert(cg.stair);
 const a=Planner.create(changed,cg,null),b=Planner.create(changed,cg,data);try{prepare(a);prepare(b);assert.equal(b.stats().bakedGrids,0);assert.deepEqual(b.exportBaked(),a.exportBaked());assert.notEqual(b.exportBaked().signature,data.signature);}finally{a.dispose();b.dispose();}
});
test('render-only cast, decorative props, stair tread count, reordered equivalent colliders and nonnavigation profile leave the bake valid',()=>{
 const decorative={...world,boxes:[],signs:[],npcs:world.npcs.map(n=>({...n,x:0,z:0})),seats:[],stair:{...world.stair,steps:world.stair.steps+3},colliders:world.colliders.slice().reverse()};
 const dg=Geometry.create(decorative),live=Planner.create(decorative,dg,null),baked=Planner.create(decorative,dg,data);try{prepare(live);prepare(baked);assert.equal(baked.stats().bakedGrids,chartCount);assert.deepEqual(live.exportBaked(),canonical);assert.deepEqual(baked.exportBaked(),canonical);}finally{live.dispose();baked.dispose();}
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),ctx=vm.createContext({btoa,atob,world,SchoolNavigationBaked:data,SchoolMovementCore:{...SchoolMovementCore,profile:{...SchoolMovementCore.profile,jumpPeak:42,walkSpeed:17}}});ctx.window=ctx;
 for(const f of ['navigation-geometry.js','navigation-planner.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',f),'utf8'),ctx);
 const result=vm.runInContext(`const p=SchoolNavigationPlanner.create(world,SchoolNavigationGeometry.create(world));let s;do{s=p.prepare(world.spawn,4096);}while(!s.complete);JSON.stringify({baked:p.stats().bakedGrids,data:p.exportBaked()})`,ctx);assert.deepEqual(JSON.parse(result),{baked:chartCount,data:canonical});
});
test('wrong dimensions, oversized and incorrect checksum records reject only affected floor',()=>{
 for(const mut of [r=>{r.width++;},r=>{r.free+='AAAA';},r=>{r.links='A'.repeat(500000);},r=>{r.checksum='00000000';}]){const bad=clone();mut(bad.grids[0]);sameRouteFallback(bad,chartCount-1);}
});
test('malformed RLE even with recomputed checksum never enters the planner and falls back',()=>{
 for(const text of ['AQ==','gA==','////','!invalid!',Buffer.from([127,...new Array(128).fill(1)]).toString('base64')]){const bad=clone(),r=bad.grids[0];r.free=text;r.checksum=checksum(r);sameRouteFallback(bad,chartCount-1);}
});
test('repacked structurally corrupt occupancy and links with matching checksum are rejected',()=>{
 for(const kind of ['nonbinary','blocked-link','asymmetric']){const bad=clone(),r=bad.grids[0],count=r.width*r.height,free=unpack(r.free,count),links=unpack(r.links,count);
 if(kind==='nonbinary')free[0]=2;else if(kind==='blocked-link')links[free.indexOf(0)]=1;else{const i=links.findIndex(value=>value&1);assert(i>=0);links[i]^=1;}
 r.free=literal(free);r.links=literal(links);r.checksum=checksum(r);sameRouteFallback(bad,chartCount-1);}
});
test('direct approach need not allocate or prepare any baked grid',()=>{
 const p=Planner.create(world,g,data);try{const entry=world.interactables.find(q=>q.id==='wejscie'),m={point:entry,r:entry.radius,key:'near',isGoal:(x,z)=>Math.hypot(x-entry.x,z-entry.z)<=entry.radius,moving:false};assert(p.findRoute(origin,m));assert.equal(p.stats().readyGrids,0);assert.equal(p.stats().workItems,0);}finally{p.dispose();}
});
