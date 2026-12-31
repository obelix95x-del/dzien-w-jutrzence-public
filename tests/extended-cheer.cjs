/* Extended original group movement: staged pose, strict bounds, real software
 * raster, and normal movement unaffected. No real names or external assets. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;const root=process.argv[2]||path.resolve(__dirname,'../docs');require(path.join(root,'renderer.js'));const R=SchoolRenderer;
const actor={id:'virtual-pupil',kind:'student',x:0,y:0,z:0,floor:0,yaw:0,walkBlend:0,walkPhase:0,color:'#446972'},pose=(age,extra={})=>R.inspectDancePose({...actor,celebrating:true,celebrateAge:age,...extra},123);
assert.equal(pose(0).style,4);assert.equal(pose(0,{celebrateLeader:true}).style,5);assert.equal(pose(1.3,{celebrateDelay:.18}).phase,1.12);
assert.equal(R.inspectDancePose({...actor,celebrating:true,celebrateAge:1.4},1,true).style,0);
assert.equal(R.inspectDancePose({...actor,celebrating:true,celebrateAge:1.4,walkBlend:.8},1,false,.8).style,0);
let maxHop=0,maxBob=0,minBob=0,lastTurn=-1,angles=new Set();
for(let i=0;i<=108;i++){
 const a=i/10,p=pose(a,{celebrateLeader:true});assert(p.hop>=0&&p.hop<=.24);assert(p.bob>=-.181&&p.bob<=.365);
 assert(p.turn>=lastTurn&&p.turn<=2*Math.PI+1e-8);lastTurn=p.turn;
 assert(p.angles.length===4&&p.angles.flat().every(Number.isFinite));assert(p.angles.flat().every(x=>Math.abs(x)<=1.95));
 maxHop=Math.max(maxHop,p.hop);maxBob=Math.max(maxBob,p.bob);minBob=Math.min(minBob,p.bob);angles.add(JSON.stringify(p.angles));
}
assert(angles.size>=85);assert(maxHop>.22);assert(Math.abs(lastTurn-2*Math.PI)<1e-8);assert(pose(10.8).angles.flat().every(x=>Math.abs(x)<.001),'returns to neutral pose');
assert(pose(1.45,{celebrateLeader:true}).hop>pose(1.45).hop,'leader gets subtly stronger pose');
const stage={boxes:[{kind:'floor',x:0,y:-.04,z:0,w:8,h:.08,d:8,color:'#d8d1c9',floor:0}],npcs:[],signs:[],floorZones:[]};
let frame;const ct={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(im){frame=new Uint8ClampedArray(im.data);},drawImage(){},fillText(){}};
const c={width:360,height:320,clientWidth:360,clientHeight:320,getContext:k=>k==='2d'?ct:null,addEventListener(){},removeEventListener(){}};
const r=R.create(c,stage);r.setAdaptiveResolution?.(false);
function draw(age,state={},reduced=false){r.setReducedMotion(reduced);r.render({x:0,y:.95,z:2.9,yaw:Math.PI,pitch:0},[{...actor,celebrateAge:age,celebrating:true,...state}],1);return frame;}
const delta=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>30)n++;return n;};
const results=[];
for(const q of ['eco','balanced','high']){
 r.setQuality(q);const off=draw(0,{celebrating:false}),frames=[.5,1.42,2.38,4.0,6.85,9.1].map(a=>draw(a));assert(frames.every(a=>delta(off,a)>50),q+' choreography visible');
 assert(frames.slice(1).every((a,i)=>delta(frames[i],a)>50),q+' distinct stages');
 assert.deepEqual(draw(1.5,{},true),draw(1.5,{celebrating:false},true),'reduced motion exact');
 assert.deepEqual(draw(1.5,{walkBlend:.8}),draw(1.5,{walkBlend:.8,celebrating:false}),'walking has priority');
 results.push([q,frames.map(a=>delta(off,a))]);
}
r.dispose();console.log(JSON.stringify({maxHop,maxBob,minBob,uniquePoses:angles.size,results,allTests:true},null,2));
