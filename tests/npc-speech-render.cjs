/* Same production renderer via real Canvas raster and an instrumented WebGL entry.
 * No external/private photos, voices, network, GPU or DOM required.
 * Optional old checkout: SCHOOL_RENDER_BASELINE=.../docs node tests/npc-speech-render.cjs
 */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{performance}=require('node:perf_hooks'),cp=require('node:child_process'),crypto=require('node:crypto');
const baseline=process.env.SCHOOL_RENDER_BASELINE,root=process.argv[2]||path.resolve(__dirname,'../docs'),worker=process.argv[3]==='baseline';
global.window=global;for(const f of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer'])require(path.join(root,f+'.js'));
const R=SchoolRenderer,W=SchoolWorld,studio={boxes:[{kind:'floor',x:0,y:-.04,z:0,w:8,h:.08,d:8,color:'#d8d1c9',floor:0}],npcs:[],signs:[],floorZones:[]};
const actors=[W.npcs.find(x=>x.kind==='teacher'),W.npcs.find(x=>x.kind==='student')];
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const delta=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>30)n++;return n;};
const t=.44;
function decorate(n,extra){return {...n,x:0,y:0,z:0,yaw:0,floor:0,galleryPreview:true,walkPhase:0,walkBlend:0,...extra};}
function cameraFor(n,portrait=true){const sc=R.inspectCharacterMesh(n,.83).scale;return{x:0,y:sc*(portrait?1.6:.83),z:sc*(portrait?.40:2.4),yaw:Math.PI,pitch:0,floor:0};}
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
const baseHashes={},metrics={changedPixels:[],meshVertices:[],warmRasterMs:{}};
const c=makeCanvas(),r=R.create(c,studio);r.setAdaptiveResolution?.(false);
function draw(quality,n,state,time=t,reduced=false,walking=false,portrait=true){r.setQuality(quality);r.setReducedMotion(reduced);
 const p=decorate(n,{...state,walkPhase:walking?.8:0,walkBlend:walking?.8:0});r.render(cameraFor(n,portrait),[p],time);return c.frame;}
for(const quality of ['eco','balanced','high'])for(const n of actors){
 const a=draw(quality,n,{}),id=quality+':'+n.id;baseHashes[id]=hash(a);
 if(worker)continue;
 const b=draw(quality,n,{speaking:true,talkAmount:1}),z=draw(quality,n,{speaking:true,talkAmount:0});
 assert(delta(a,b)>12,id+' speaking must alter real raster');assert.deepEqual(a,z,id+' zero talk amount must not move');assert.deepEqual(a,draw(quality,n,{speaking:false,talkAmount:1}),id+' speaking=false must suppress effects');
 assert.deepEqual(draw(quality,n,{speaking:true},t,true),draw(quality,n,{},t,true),id+' reduced motion suppresses speech');
 assert(delta(draw(quality,n,{speaking:true},t,false,true),draw(quality,n,{},t,false,true))>10,id+' speech still works while walking');
 assert.deepEqual(draw(quality,n,{}),a,id+' must return exactly to original idle pixels');
 metrics.changedPixels.push([id,delta(a,b)]);
}
if(worker){console.log(JSON.stringify({baseHashes,counts:actors.map(n=>[n.id,...[.52,.83,1.34].map(d=>R.inspectCharacterMesh(n,d).mesh.length/12)])}));process.exit(0);}
for(const n of actors){const tagged=n;for(let i=0;i<64;i++){const time=i/13,v=R.inspectSpeechAmount({...tagged,speaking:true},time);assert(v>=0&&v<=1&&Number.isFinite(v));assert.equal(R.inspectSpeechAmount({...tagged,speaking:true,talkAmount:0},time),0);assert.equal(R.inspectSpeechAmount({...tagged,speaking:false,talkAmount:1},time),0);assert.equal(R.inspectSpeechAmount({...tagged,speaking:true,talkAmount:1},time,true),0);}}
const measure=state=>{const n=actors[0],arr=[];const cam=cameraFor(n,false);r.setQuality('eco');r.setReducedMotion(false);for(let i=0;i<36;i++){const start=performance.now();r.render(cam,[decorate(n,state)],.1*i);if(i>5)arr.push(performance.now()-start);}return +arr.sort((a,b)=>a-b)[Math.floor(arr.length/2)].toFixed(2);};
metrics.warmRasterMs={idle:measure({}),talk:measure({speaking:true,talkAmount:1})};r.dispose();
for(const mode of [1,2]){const cv=makeCanvas(mode),g=cv.gl,ren=R.create(cv,studio),n=actors[0],cam=cameraFor(n);ren.setQuality('high');ren.render(cam,[decorate(n)],t);g.draws=g.bytes=g.uploads=0;ren.render(cam,[decorate(n)],t);const d=g.draws;g.draws=g.bytes=g.uploads=0;ren.render(cam,[decorate(n,{speaking:true})],t);assert.equal(g.bytes,0,'speech must not upload mesh buffers');assert.equal(g.uploads,0);assert.equal(g.draws,d); // Only geometry, not an extra mouth draw.
 ren.dispose();}
metrics.meshVertices=actors.map(n=>[n.id,...[.52,.83,1.34].map(d=>R.inspectCharacterMesh(n,d).mesh.length/12)]);
if(baseline){const before=JSON.parse(cp.execFileSync(process.execPath,[__filename,path.resolve(baseline),'baseline'],{encoding:'utf8'}));assert.deepEqual(baseHashes,before.baseHashes,'all six original resting render hashes must match');for(let i=0;i<2;i++)for(let j=1;j<=3;j++)assert(metrics.meshVertices[i][j]-before.counts[i][j]<=108,'mouth topology budget');metrics.baselineEqual=6;}
console.log(JSON.stringify(metrics,null,2));
