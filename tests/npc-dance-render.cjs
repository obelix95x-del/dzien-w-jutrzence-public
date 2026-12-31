/* Actual software raster plus instrumented GL: stable idle, distinct party moves,
   walk/reduced-motion/galleries unchanged, no per-frame mesh uploads. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=process.argv[2]||path.resolve(__dirname,'../docs'),worker=process.argv[3]==='baseline';
global.window=global;
for(const f of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer'])require(path.join(root,f+'.js'));
const R=SchoolRenderer,W=SchoolWorld,studio={boxes:[{kind:'floor',x:0,y:-.04,z:0,w:8,h:.08,d:8,color:'#d8d1c9',floor:0}],npcs:[],signs:[],floorZones:[]};
const actors=['student-k','student-bolek'].map(id=>W.npcs.find(x=>x.id===id));actors.push(W.npcs.filter(x=>x.kind==='student'&&!actors.includes(x)).find(n=>worker||R.inspectDancePose({...n,dancing:true}).style===3)||W.npcs.find(n=>n.kind==='student'&&!actors.includes(n)));
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const delta=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>30)n++;return n;};
const t=.44;
function decorate(n,extra){return {...n,x:0,y:0,z:0,yaw:0,floor:0,galleryPreview:false,walkPhase:0,walkBlend:0,...extra};}
function cameraFor(n){const sc=R.inspectCharacterMesh(n,.83).scale;return{x:0,y:sc*.92,z:sc*2.35,yaw:Math.PI,pitch:0,floor:0};}
function makeCanvas(mode=0){
 let frame,gl=null,ct={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData(im){frame=new Uint8ClampedArray(im.data);},drawImage(){},fillText(){}};
 if(mode){
  const en={},state={draws:0,bytes:0,uploads:0};gl=new Proxy(state,{get(o,k){if(k in o)return o[k];if(k==='createVertexArray'&&mode===1)return undefined;if(k==='drawArrays'||k==='drawElements')return()=>state.draws++;
   if(k==='bufferData')return(t,d,h)=>{state.uploads++;state.bytes+=d.byteLength;};
   if(k==='getParameter')return(p)=>p===gl.MAX_VIEWPORT_DIMS?[4096,4096]:4096;if(k==='getExtension')return()=>null;if(k==='getAttribLocation')return(p,n)=>['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'].indexOf(n);
   if(k==='getProgramParameter'||k==='getShaderParameter')return()=>true;if(k==='checkFramebufferStatus')return()=>gl.FRAMEBUFFER_COMPLETE;
   if(k.startsWith('create')||k==='getUniformLocation')return()=>({});if(k.toUpperCase()===k)return en[k]??(en[k]=Object.keys(en).length+1);return ()=>{};}});
 }
 return {get frame(){return frame;},gl,width:340,height:340,clientWidth:340,clientHeight:340,getContext:k=>k==='2d'?ct:k===(mode===2?'webgl2':'webgl')?gl:null,addEventListener(){},removeEventListener(){}};
}
const c=makeCanvas(),r=R.create(c,studio);r.setAdaptiveResolution?.(false);
function draw(quality,n,state={},time=t,reduced=false,walking=false){r.setQuality(quality);r.setReducedMotion(reduced);
 if(n.id==='student-bolek'){r.setReducedMotion(true);r.render(cameraFor(n),[],time);r.setReducedMotion(reduced);}
 const p=decorate(n,{...state,walkPhase:walking?.8:0,walkBlend:walking?.8:0});r.render(cameraFor(n),[p],time);return c.frame;}
const idle={},moves=[],styles=new Set();
for(const q of ['eco','balanced','high'])for(const n of actors){
 const a=draw(q,n),id=q+':'+n.id; // fixed time per isolated renderer
 idle[id]=hash(a);if(worker)continue;
 const old=draw(q,n,{dancing:false}),b=draw(q,n,{dancing:true}),e=draw(q,n,{dancing:true},.75);
 assert.deepEqual(old,a,id+' dance flag false unchanged');assert(delta(a,b)>60,id+' dance should alter pose');assert(delta(b,e)>40,id+' dance should animate');
 assert.deepEqual(draw(q,n,{galleryPreview:true,dancing:true}),draw(q,n,{galleryPreview:true}),id+' gallery unchanged');
 assert.deepEqual(draw(q,n,{dancing:true},t,true),draw(q,n,{},t,true),id+' no dance during reduced motion');
 assert.deepEqual(draw(q,n,{dancing:true},t,false,true),draw(q,n,{},t,false,true),id+' walking wins over dance');
 moves.push([id,delta(a,b)]);
}
if(!worker){for(const n of [actors[0],actors[1],W.npcs.find(x=>x.id==='canteen-worker')]){
 const p=R.inspectDancePose({...n,celebrating:true,dancing:true,celebrateAge:.30},t);assert(p.style===4&&p.bob<=.24&&p.angles.every(a=>a.every(Number.isFinite)));
 const idle=draw('balanced',n),cheer=draw('balanced',n,{celebrating:true,celebrateAge:.30});assert(delta(idle,cheer)>80,'cheer must be visible');
 assert.deepEqual(draw('balanced',n,{celebrating:true},t,true),draw('balanced',n,{},t,true),'cheer respects reduced motion');
 }}
 r.dispose();
 if(worker){console.log(JSON.stringify(idle));process.exit(0);}
for(const n of actors){const profile=SchoolCharacterProfiles.get(n);let seen=[];for(let i=0;i<64;i++){const p=R.inspectDancePose({...n,dancing:true,danceBpm:116},i/16);assert(p.style>=1&&p.style<=3);styles.add(p.style);assert(p.bob>=-.18&&p.bob<=.13);assert(p.angles.length===4&&p.angles.flat().every(Number.isFinite));seen.push(JSON.stringify(p.angles));}
assert(new Set(seen).size>30);assert.equal(R.inspectDancePose({...n,dancing:true},1,true).style,0);assert.equal(R.inspectDancePose({...n,dancing:true},1,false,.8).style,0);assert.equal(R.inspectDancePose({...n,dancing:true,galleryPreview:true}).style,0);
 assert(R.inspectDancePose({...n,dancing:true,danceBpm:132},1).phase>R.inspectDancePose({...n,dancing:true,danceBpm:116},1).phase);}
assert.equal(styles.size,3,'all 3 choreography styles represented');
for(const mode of [1,2]){const cv=makeCanvas(mode),g=cv.gl,ren=R.create(cv,studio),n=actors[2],cam=cameraFor(n);ren.setQuality('high');ren.render(cam,[decorate(n)],t);g.draws=g.bytes=g.uploads=0;ren.render(cam,[decorate(n)],t);const d=g.draws;g.draws=g.bytes=g.uploads=0;ren.render(cam,[decorate(n,{dancing:true})],t);assert.equal(g.bytes,0,'dance must not upload meshes');assert.equal(g.uploads,0);assert.equal(g.draws,d,'dance must not add draw calls');ren.dispose();}
if(process.env.SCHOOL_DANCE_BASELINE){const old=JSON.parse(cp.execFileSync(process.execPath,[__filename,path.resolve(process.env.SCHOOL_DANCE_BASELINE),'baseline'],{encoding:'utf8'}));let count=0;for(const [id,h] of Object.entries(old))if(id in idle){assert.equal(h,idle[id],id+' old idle raster changed');count++;}assert(count>=6);}
console.log(JSON.stringify({styles:[...styles],moves,allTests:true},null,2));
