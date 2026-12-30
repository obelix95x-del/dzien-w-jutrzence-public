// Driver-call accounting, not an image test. Existing characters.cjs exercises
// the CPU rasterizer; a real browser is still needed for shader compilation.
'use strict';
const assert = require('node:assert/strict');
require('../dist/render-lighting.js');
require('../dist/render-pacer.js');
require('../dist/renderer.js');

function fixture(mode) {
  const handles = new Map(), events = new Map(), stats = { uploads: [], pointers: 0, draws: [], fields: [], dynamic: [] };
  let id = 0, deletes = 0, bytes = 0;
  let activeBuffer,activeVAO=null,syncResult=11;const elements=new Map(),storage=new Map();
  const make = kind => { const h = {kind, id: ++id}; handles.set(h, kind); return h; };
  const drop = (kind,h) => {
    assert.equal(handles.get(h), kind, 'deleted an invalid '+kind);
    handles.delete(h); deletes++;storage.delete(h);if(kind==='VertexArray')elements.delete(h);
  };
  const gl = {
    MAX_VIEWPORT_DIMS: 1, MAX_TEXTURE_SIZE: 2, MAX_RENDERBUFFER_SIZE: 3,
    FRAMEBUFFER_COMPLETE: 4, ARRAY_BUFFER: 5,ELEMENT_ARRAY_BUFFER: 6, UNSIGNED_SHORT: 7, DYNAMIC_DRAW: 8,SYNC_GPU_COMMANDS_COMPLETE: 10,TIMEOUT_EXPIRED:11,ALREADY_SIGNALED:12,CONDITION_SATISFIED:13,WAIT_FAILED:14, getParameter(n) { return n===1?[4096,4096]:2048; },
    getShaderParameter:()=>true, getProgramParameter:()=>true,
    checkFramebufferStatus:()=>4,
    getAttribLocation:(_,n)=>['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'].indexOf(n),
    getUniformLocation:(_,n)=>n, vertexAttribPointer(){ stats.pointers++; },
    bindBuffer(target,b){if(target===6){elements.set(activeVAO,b);}else activeBuffer=b;},
    bufferData(target,data,usage){const b=target===6?elements.get(activeVAO):activeBuffer;assert(handles.has(b));bytes+=data.byteLength;stats.uploads.push(data.byteLength);storage.set(b,data);if(usage===8)stats.dynamic.push(data);},
    getExtension(n){
      if(n!=='OES_vertex_array_object'||mode!=='oes')return null;
      return { createVertexArrayOES:()=>make('VertexArray'), deleteVertexArrayOES:h=>drop('VertexArray',h),bindVertexArrayOES(v){activeVAO=v;} };
    }
  };
  for (const kind of ['Shader','Program','Texture','Buffer','Framebuffer','Renderbuffer',...(mode==='webgl2'?['VertexArray']:[])]) {
    gl['create'+kind]=()=>make(kind);
    gl['delete'+kind]=h=>drop(kind,h);
  }
  for(const name of ['shaderSource','compileShader','attachShader','linkProgram','useProgram','bindVertexArray',
    'bindTexture','texImage2D','texParameteri','bindFramebuffer','framebufferTexture2D','bindRenderbuffer','framebufferRenderbuffer',
    'renderbufferStorage','enable','disable','clearColor','clear','viewport','depthFunc','enableVertexAttribArray','disableVertexAttribArray',
    'activeTexture','drawArrays','uniform1f','uniform2f','uniform3f','uniform4f','uniform1i','uniform4fv','uniform2fv','uniform3fv','pixelStorei'])gl[name]=()=>{};
  if(mode==='webgl2'){
   gl.bindVertexArray=v=>{activeVAO=v;};
   gl.fenceSync=(kind,flags)=>{assert.equal(kind,10);assert.equal(flags,0);return make('Sync');};
   gl.clientWaitSync=(h,flags,timeout)=>{assert.equal(handles.get(h),'Sync');assert.equal(flags,0);assert.equal(timeout,0);return syncResult;};
   gl.deleteSync=h=>drop('Sync',h);gl.flush=()=>{};
  }
  gl.drawArrays=(_,start,count)=>stats.draws.push(count);
  gl.drawElements=(_,count,type,offset)=>{
   assert.equal(type,7);assert.equal(offset,0);const data=storage.get(elements.get(activeVAO));
   assert(data instanceof Uint16Array&&count<=data.length,'draw has wrong or stale element buffer');
   stats.draws.push(count);
  };
  gl.texImage2D=(target,level,internal,w,h,border,format,type,data)=>{if(data instanceof Uint8Array)stats.fields.push({w,h,data});};
  gl.uniform2fv=(name,v)=>{if(name==='uFeet[0]')stats.feet=Array.from(v);};
  gl.uniform3f=(name,x,y,z)=>{if(name==='uEye')stats.eye=[x,y,z];};
  const canvas = {
    clientWidth: 320, clientHeight: 200, width: 0,height: 0,
    getContext:(type)=>type===(mode==='webgl2'?'webgl2':'webgl')?gl:null,
    addEventListener:(type,fn)=>events.set(type,fn), removeEventListener:(type)=>events.delete(type),
  };
  return {canvas,events,stats,handles,finish(){syncResult=12;},get deletes(){return deletes;},get bytes(){return bytes;}};
}
const world = {boxes:[
  {kind:'wall',x:0,y:1,z:4,w:1,h:2,d:1,color:'#aaa'},
  {kind:'plant',x:1,y:2,z:5,w:1,h:1,d:1,color:'#438235'}
],npcs:[]};
for(const mode of ['webgl2','oes','manual']) {
  const f=fixture(mode), camera={x:0,y:1.55,z:0,pitch:0,yaw:0};
  const r=SchoolRenderer.create(f.canvas,world);
  assert.equal(r.mode,mode==='webgl2'?'WebGL 2':'WebGL 1');
  for(const kind of ['Framebuffer','Renderbuffer'])assert(![...f.handles.values()].includes(kind),'bake target retained');
  const bootBytes=f.bytes; r.render(camera);
  assert.equal(f.bytes,bootBytes,'balanced foliage should already share the shadow mesh');
  assert.equal(f.stats.fields.length,1);
  const field=f.stats.fields[0];assert(field.data.length===field.w*field.h&&field.w<=384&&field.h<=384);
  assert(field.data.some(x=>x<240)&&field.data.includes(255),'field needs contact and unobstructed floor');
  const warm=f.stats.pointers; r.render(camera);assert.equal(f.stats.fields.length,1,'contact field rebaked every frame');
  if(mode==='manual')assert(f.stats.pointers>warm);
  else assert.equal(f.stats.pointers,warm,'unchanged buffers should reuse their VAOs');
  const behind=[-48,-13,-32,-12,-19,-7,-24,-14,-21,-8,NaN].map((z,id)=>({id,x:0,z}));
  r.render(camera,behind);
  assert.deepEqual(f.stats.feet.filter((_,i)=>i%2),[-7,-8,-12,-13,-14,-19,-21,-24]);
  r.render(camera,[]);assert(f.stats.feet.every(x=>x===8192),'old contacts retained in a smaller crowd');
  const before=f.stats.uploads.length;
  r.setQuality('high');r.render(camera);r.setQuality('eco');r.render(camera);
  // Only 20x11 and 8x5 leaf grids. The 36 static wall vertices never duplicate.
  const uploads=f.stats.uploads.slice(before);
  assert.equal(uploads.length,4);
  assert(uploads[0]+uploads[1]<20*11*6*12*4&&uploads[2]+uploads[3]<8*5*6*12*4);
  assert.equal(uploads[1],20*11*6*2);assert.equal(uploads[3],8*5*6*2);
  r.render(camera);r.setQuality('high');r.render(camera);
  assert.equal(f.stats.uploads.length,before+4);
  // The driver invalidates every old handle on loss. No GL calls should try to
  // delete them, submit another frame, or use these handles on restoration.
  const prev=f.deletes,bytes=f.bytes; f.handles.clear();let cancelled=false;
  f.events.get('webglcontextlost')({preventDefault(){cancelled=true;}});assert(cancelled);
  r.render(camera);assert.equal(f.bytes,bytes);assert.equal(f.deletes,prev);
  f.events.get('webglcontextrestored')();assert.equal(r.getQuality(),'high');r.render(camera);
  assert(f.bytes>bytes);r.dispose();r.dispose();assert.equal(f.events.size,0);
  assert.equal(f.handles.size,0,'renderer retained a GPU handle on disposal');
}
// A tall sheet centered outside the camera plane rotates into view. Using
// unrotated width for chunk culling used to drop its visible tip.
{
  const f=fixture('webgl2');
  const r=SchoolRenderer.create(f.canvas,{boxes:[{kind:'roof',x:13,y:0,z:4,w:.1,h:23,d:.2,rotZ:Math.PI/2,color:'#667'}],npcs:[]});
  f.stats.draws.length=0; r.render({x:0,y:1.55,z:0,pitch:0,yaw:0});
  assert(f.stats.draws.includes(36),'rotated tile culled while its roof edge is visible');
  r.dispose();
}
// A valid authored bevel shares the indexed world path; invalid parameters
// still produce a plain box rather than partial or missing geometry.
{
  require('../dist/art-assets.js');
  const f=fixture('webgl2');
  const room={boxes:[{kind:'furniture',x:0,y:1,z:4,w:1,h:.4,d:1,color:'#aaa',shape:'bevel',bevel:.10}],npcs:[]};
  const r=SchoolRenderer.create(f.canvas,room);
  f.stats.draws.length=0;r.render({x:0,y:1.55,z:0,pitch:0,yaw:0});
  assert(f.stats.draws.includes(44*3),'authored shape did not reach indexed renderer');
  r.dispose();
  const refused=fixture('webgl2');room.boxes[0].bevel=.22;
  const fallback=SchoolRenderer.create(refused.canvas,room);
  refused.stats.draws.length=0;fallback.render({x:0,y:1.55,z:0,pitch:0,yaw:0});
  assert(refused.stats.draws.includes(36),'invalid shape must draw the original box');
  fallback.dispose();
}
// Named fictional adult support NPCs use distinct nameplate slots just like
// teachers. Verify actual atlas paint calls and sampled UVs, not just inclusion
// in the gallery menu. Gallery previews deliberately omit floating badges.
{
  global.window=global;
  for(const name of ['faculty','world','character-profiles','character-head','character-body'])require('../dist/'+name+'.js');
  const staff=SchoolWorld.npcs.filter(p=>p.staffName),support=staff.filter(p=>p.kind==='adult'),newStudent=SchoolWorld.npcs.find(p=>p.id==='student-k');
  assert.equal(SchoolWorld.npcs.length,33);assert.equal(staff.length,16);assert.equal(support.length,3);
  assert(newStudent?.fictional&&newStudent.kind==='student'&&!SchoolCharacterProfiles.get(newStudent).adult&&!newStudent.staffName);
  const names=new Map();let atlasCanvas;
  global.document={createElement(type){
    assert.equal(type,'canvas');
    const el={width:0,height:0,getContext(){
      return {measureText:s=>({width:s.length*8}),fillRect(){},fillText(s,x,y){names.set(s,{x,y});}};
    }};
    atlasCanvas=el;return el;
  }};
  const f=fixture('webgl2'), camera={x:0,y:1.55,z:0,pitch:0,yaw:0};
  try{
    const r=SchoolRenderer.create(f.canvas,{boxes:[],npcs:[...staff,newStudent]});
    const visible=support.map((p,i)=>({...p,x:0,z:2+i*.7,y:0,floor:0,yaw:0}));
    r.render(camera,[...visible,{...newStudent,x:0,y:0,z:1.2,floor:0}],0);
    assert.equal(names.size,18,'17 unique badge labels including generic, plus their repeated subtitle');assert(!names.has(newStudent.name));
    const markers=f.stats.dynamic.at(-1);assert(markers instanceof Float32Array);assert.equal(markers.length,3*6*5);
    for(const [i,p] of visible.entries()){
      const painted=names.get(p.staffName);assert(painted,'missing badge text for '+p.id);
      // Exact half-texel inset around each 256x64 atlas slot, in sorted depth order.
      const piece=markers.slice(i*30,i*30+30),u=[0,1,2,3,4,5].map(k=>piece[k*5+3]),v=[0,1,2,3,4,5].map(k=>piece[k*5+4]),
       expectedLeft=painted.x-128,expectedTop=painted.y-64*.34;
      assert(Math.abs(Math.min(...u)-(expectedLeft+.5)/atlasCanvas.width)<1e-6);
      assert(Math.abs(Math.max(...u)-(expectedLeft+255.5)/atlasCanvas.width)<1e-6);
      assert(Math.abs(Math.min(...v)-(expectedTop+.5)/atlasCanvas.height)<1e-6);
      assert(Math.abs(Math.max(...v)-(expectedTop+63.5)/atlasCanvas.height)<1e-6);
    }
    const before=f.stats.dynamic.length;
    r.render(camera,visible.map(p=>({...p,galleryPreview:true})),0);
    assert.equal(f.stats.dynamic.length,before,'portrait gallery must suppress support nameplates');
    r.dispose();assert.equal(f.handles.size,0,'nameplate atlas/buffers leaked');
  }finally{delete global.document;}
}
// Integration: a live frame holds a real renderer-resize request until its
// sync signals. The caller supplies the newest camera, not an enqueued pose.
{
 const f=fixture('webgl2'), camera={x:0,y:1.55,z:0,pitch:0,yaw:0};
 const r=SchoolRenderer.create(f.canvas,world);
 assert.equal(r.renderFrame(camera),'drawn');
 const draws=f.stats.draws.length,w=f.canvas.width;
 r.setQuality('high');r.setDaylight('08:00');r.setReducedMotion(true);f.canvas.clientWidth=420;r.resize();
 assert.equal(f.canvas.width,w,'backing surface changed while the prior frame is pending');
 for(let i=0;i<10;i++)assert.equal(r.renderFrame({...camera,x:i}),'deferred');
 assert.equal(f.stats.draws.length,draws);assert.equal(r.getRenderStats().inFlight,true);
 f.finish();assert.equal(r.renderFrame({...camera,x:11}),'drawn');
 assert(f.canvas.width>w);assert.equal(r.getRenderStats().completed,1);
 assert.deepEqual(f.stats.eye,[11,camera.y,camera.z],'renderer must accept newest camera, not an old deferred pose');
 // Diagnostic draws replace the completion marker, not accumulate handles.
 r.render({...camera,x:12});assert.equal([...f.handles.values()].filter(k=>k==='Sync').length,1);
 assert.equal(r.getRenderStats().inFlight,true);
 f.handles.clear();f.events.get('webglcontextlost')({preventDefault(){}});
 assert.equal(r.renderFrame(camera),'unavailable');f.events.get('webglcontextrestored')();assert.equal(r.renderFrame(camera),'drawn');
 assert.equal(r.getQuality(),'high');assert.equal(r.getDaylight(),'08:00');assert.equal(r.getReducedMotion(),true);
 assert.equal(r.getRenderStats().submitted,1,'restore begins a fresh gate epoch');
 r.dispose();assert.equal(f.handles.size,0);
}
// A room-bearing scene uses the packed RGBA field, while the pure portrait
// fixture above remains on its original single-channel contact texture.
{
 const f=fixture('webgl2'), camera={x:0,y:1.55,z:0,pitch:0,yaw:0};
 const indoors={boxes:[{kind:'floor',x:0,y:0,z:4,w:4,h:.1,d:4,color:'#abc'},
  {kind:'light',x:0,y:3,z:4,w:1,h:.08,d:.4,color:'#fff'}],
  rooms:[{id:'room',x:0,z:4,w:4,d:4}],npcs:[]};
 const r=SchoolRenderer.create(f.canvas,indoors);r.render(camera);
 const field=f.stats.fields[0];assert.equal(field.data.length,field.w*field.h*4);
 assert(field.data.some((v,i)=>i%4===1&&v>150),'no practical light energy in uploaded field');
 assert(field.data.some((v,i)=>i%4===3&&v===255),'missing interior mask');
 r.dispose();assert.equal(f.handles.size,0);
}
// The conservative proof only applies with explicit current standing state.
// This measures submitted actor meshes, not browser FPS or GPU completion.
{
 require('../dist/render-visibility.js');
 const f=fixture('webgl2'), camera={x:0,y:1.55,z:0,pitch:0,yaw:0,renderStanding:true};
 const actor=SchoolWorld.npcs.find(p=>p.id==='student-k'),
   hidden={...actor,x:0,y:0,z:6,walkBlend:0},visible={...actor,id:'unknown-visible',x:0,y:0,z:1,walkBlend:0},
   box={kind:'wall',x:0,y:1.5,z:3,w:5,h:3,d:.2,color:'#ddd'};
 const r=SchoolRenderer.create(f.canvas,{boxes:[box],npcs:[hidden,visible]});
 const assertCounts=(expected)=>assert.deepEqual(r.getRenderStats().actors,expected);
 const counts={proofEnabled:true,input:2,invalid:0,broadSkipped:0,frustumSkipped:0,wallSkipped:1,drawn:1};
 assert.equal(r.renderFrame(camera,[hidden,visible]),'drawn');assertCounts(counts);
 assert.equal(r.renderFrame({...camera,renderStanding:false},[hidden,visible]),'deferred');assertCounts(counts);
 f.finish();assert.equal(r.renderFrame({...camera,renderStanding:false},[hidden,visible]),'drawn');
 assertCounts({...counts,proofEnabled:false,wallSkipped:0,drawn:2});
 r.render({...camera,renderStanding:undefined},[hidden,visible]);assertCounts({...counts,proofEnabled:false,wallSkipped:0,drawn:2});
 r.render(camera,[{...hidden,seated:true},visible]);assertCounts({...counts,wallSkipped:0,drawn:2});
 r.render(camera,[{...hidden,galleryPreview:true},visible]);assertCounts({...counts,wallSkipped:0,drawn:2});
 r.render(camera,[{...hidden,id:'unknown-hidden'},visible]);assertCounts({...counts,wallSkipped:0,drawn:2});
 r.render(camera,[{...hidden,x:NaN},visible]);assertCounts({...counts,invalid:1,wallSkipped:0,drawn:1});
 r.render(camera,[hidden,visible]);assertCounts(counts);
 f.handles.clear();f.events.get('webglcontextlost')({preventDefault(){}});
 assert.equal(r.getRenderStats(),null);f.events.get('webglcontextrestored')();assert.equal(r.getRenderStats().actors,null);
 assert.equal(r.renderFrame(camera,[hidden,visible]),'drawn');assertCounts(counts);
 r.dispose();assert.equal(f.handles.size,0);
}
console.log('Renderer lifecycle: native VAO, OES and manual layouts passed; lazy foliage, shadow bake, context restore and disposal.');
