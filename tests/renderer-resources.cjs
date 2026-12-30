// Driver-call accounting, not an image test. Existing characters.cjs exercises
// the CPU rasterizer; a real browser is still needed for shader compilation.
'use strict';
const assert = require('node:assert/strict');
require('../dist/render-lighting.js');
require('../dist/render-pacer.js');
require('../dist/renderer.js');

function fixture(mode) {
  const handles = new Map(), events = new Map(), stats = { uploads: [], pointers: 0, draws: [], fields: [], dynamic: [], projectedBinds: [], projectedActors: [], uploadedRefs: [], arrayDraws: [] };
  let id = 0, deletes = 0, bytes = 0;
  let activeBuffer,activeVAO=null,syncResult=11,activeTexture=100,currentBase=0,currentPools=[],currentField=null;const textureUnits=new Map();const elements=new Map(),storage=new Map();
  const make = kind => { const h = {kind, id: ++id}; handles.set(h, kind); return h; };
  const drop = (kind,h) => {
    assert.equal(handles.get(h), kind, 'deleted an invalid '+kind);
    handles.delete(h); deletes++;storage.delete(h);if(kind==='VertexArray')elements.delete(h);
  };
  const gl = {
    MAX_VIEWPORT_DIMS: 1, MAX_TEXTURE_SIZE: 2, MAX_RENDERBUFFER_SIZE: 3,
    TEXTURE0:100,TEXTURE1:101,TEXTURE_2D:102,FRAMEBUFFER_COMPLETE: 4, ARRAY_BUFFER: 5,ELEMENT_ARRAY_BUFFER: 6, UNSIGNED_SHORT: 7, DYNAMIC_DRAW: 8,SYNC_GPU_COMMANDS_COMPLETE: 10,TIMEOUT_EXPIRED:11,ALREADY_SIGNALED:12,CONDITION_SATISFIED:13,WAIT_FAILED:14, getParameter(n) { return n===1?[4096,4096]:2048; },
    getShaderParameter:()=>true, getProgramParameter:()=>true,
    checkFramebufferStatus:()=>4,
    getAttribLocation:(_,n)=>['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'].indexOf(n),
    getUniformLocation:(_,n)=>n, vertexAttribPointer(){ stats.pointers++; },
    bindBuffer(target,b){if(target===6){elements.set(activeVAO,b);}else activeBuffer=b;},
    bufferData(target,data,usage){const b=target===6?elements.get(activeVAO):activeBuffer;assert(handles.has(b));bytes+=data.byteLength;stats.uploads.push(data.byteLength);stats.uploadedRefs.push(data);storage.set(b,data);if(usage===8)stats.dynamic.push(data);},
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
  gl.drawArrays=(_,start,count)=>{stats.draws.push(count);stats.arrayDraws.push(count);};
  gl.drawElements=(_,count,type,offset)=>{
   assert.equal(type,7);assert.equal(offset,0);const data=storage.get(elements.get(activeVAO));
   assert(data instanceof Uint16Array&&count<=data.length,'draw has wrong or stale element buffer');
   stats.draws.push(count);
  };
  gl.activeTexture=unit=>{activeTexture=unit;};gl.bindTexture=(target,tex)=>{textureUnits.set(activeTexture,tex);};
  gl.texImage2D=(target,level,internal,w,h,border,format,type,data)=>{if(data instanceof Uint8Array)stats.fields.push({w,h,data,texture:textureUnits.get(activeTexture)});};
  gl.uniform1f=(name,v)=>{if(name==='uBaseY')currentBase=v;};
  gl.uniform4fv=(name,v)=>{if(name==='uPools[0]')currentPools=Array.from(v);};
  gl.uniform2fv=(name,v)=>{if(name==='uFeet[0]'){stats.feet=Array.from(v);currentField=textureUnits.get(gl.TEXTURE1);stats.projectedBinds.push({base:currentBase,feet:stats.feet,pools:currentPools,texture:currentField});}};
  gl.uniform4f=(name,x,y,z,w)=>{if(name==='uPerson'&&w===1)stats.projectedActors.push({position:[x,y,z],base:currentBase,texture:currentField});};
  gl.uniform3f=(name,x,y,z)=>{if(name==='uEye')stats.eye=[x,y,z];};
  const canvas = {
    clientWidth: 320, clientHeight: 200, width: 0,height: 0,
    getContext:(type)=>type===(mode==='webgl2'?'webgl2':'webgl')?gl:null,
    addEventListener:(type,fn)=>events.set(type,fn), removeEventListener:(type)=>events.delete(type),
  };
  return {canvas,gl,events,stats,handles,finish(){syncResult=12;},get deletes(){return deletes;},get bytes(){return bytes;}};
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
  for(const name of ['faculty','world','character-profiles','face-material','character-head','character-body'])require('../dist/'+name+'.js');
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
// Incoming stacked logical charts must project exactly once. Floor-specific
// texture/feet/pool context follows the drawn level, not the camera.
function stackedFixture(){
 const calls=[];
 const floorZones=[{id:0,minX:-10,maxX:10,minZ:-10,maxZ:20,y:0},{id:1,minX:33,maxX:53,minZ:-10,maxZ:20,y:3.9},{id:2,minX:70,maxX:74,minZ:-10,maxZ:20,y:0}];
 const physical=p=>{const floor=Number.isInteger(p.floor)?p.floor:floorZones.find(f=>p.x>=f.minX&&p.x<=f.maxX)?.id??0;calls.push({x:p.x,z:p.z,floor,camera:p.renderStanding!==undefined});return {...p,x:p.x-(floor===1?43:floor===2?72:0),floor};};
 const boxes=[],rooms=[],signs=[];
 for(const [floor,shift,y] of [[0,0,0],[1,43,3.9],[2,72,0]]){
  boxes.push({kind:'floor',x:shift,y:y-.06,z:4,w:floor===2?2.8:8,h:.12,d:floor===2?.28:8,color:floor===1?'#c2ae87':'#aec2b2',floor});
  boxes.push({kind:'wall',x:shift+1.5,y:y+1.5,z:7,w:2,h:3,d:.2,color:'#ddd',floor});
  if(floor!==2){boxes.push({kind:'light',x:shift,y:y+2.7,z:3+floor,w:1,h:.08,d:.4,color:'#fff',floor});boxes.push({kind:'window',x:shift+3.9,y:y+1.9,z:3+floor,w:.1,h:1.55,d:2,color:'#a7d6df',floor});}
  rooms.push({id:'r'+floor,x:shift,z:4,w:8,d:8,subject:'fictional',floor});
  signs.push({text:'F'+floor,x:shift+1.5,y:y+1.8,z:6.85,bg:'#235f62',color:'#ffffff',normal:{x:0,z:-1},width:1,height:.3,floor});
 }
 const student=SchoolWorld.npcs.find(p=>p.id==='student-k'),teacher=SchoolWorld.npcs.find(p=>p.kind==='teacher'),adult=SchoolWorld.npcs.find(p=>p.kind==='adult'&&p.staffName);
 const people=[{...student,x:.5,y:0,z:4,floor:0,walkBlend:0},{...teacher,x:43.75,y:undefined,z:5,floor:1,walkBlend:0},{...adult,x:72.125,y:1.95,z:5.2,floor:2,walkBlend:0}];
 const world={boxes,rooms,signs,npcs:people,stair:{stacked:true},physical,floorZones};
 return {world,people,calls,physical,camera:{x:43,y:5.55,z:0,pitch:0,yaw:0,floor:1,renderStanding:true}};
}
{
 const s=stackedFixture(),f=fixture('webgl2');global.document={createElement(type){assert.equal(type,'canvas');return rasterCanvas(256,64).canvas;}};
 try{const r=SchoolRenderer.create(f.canvas,s.world),staticCalls=s.world.boxes.length+s.world.signs.length+s.world.rooms.length;
 assert.equal(s.calls.length,staticCalls,'static projection not exactly once');assert(s.world.boxes.some(b=>b.floor===1&&b.x>40),'logical source mutated');
 const projectedBuffers=f.stats.uploadedRefs.filter(x=>x instanceof Float32Array&&x.length>=36&&x.length%12===0);assert(projectedBuffers.length>0);
 for(const a of projectedBuffers)for(let i=0;i<a.length;i+=12)assert(Math.abs(a[i])<10,'logical static chart leaked into render vertex');
 assert.equal(r.renderFrame(s.camera,s.people,0),'drawn');assert.equal(s.calls.length,staticCalls+4,'accepted frame projection not once');assert.deepEqual(f.stats.eye,[0,5.55,0]);
 const stats=r.getRenderStats().actors;assert.deepEqual(stats,{proofEnabled:false,input:3,invalid:0,broadSkipped:0,frustumSkipped:0,wallSkipped:0,drawn:3});
 assert.deepEqual(f.stats.projectedActors.map(a=>[a.position,a.base]),[[[.5,0,4],0],[[.75,3.9,5],3.9],[[.125,1.95,5.2],0]]);
 const actors=f.stats.projectedActors.slice();assert.equal(new Set(actors.map(a=>a.texture)).size,3,'cross-floor contact texture shared');
 const signGeometry=f.stats.uploadedRefs.filter(x=>x instanceof Float32Array&&x.length===30);assert(signGeometry.length>=3,'missing per-level sign geometry');
 for(const a of signGeometry)for(let i=0;i<a.length;i+=5)assert(Math.abs(a[i])<10,'logical sign XZ leaked into render data');
 assert(f.stats.arrayDraws.filter(n=>n===6).length>=3,'not all three visible sign levels drawn');
 const marker=f.stats.dynamic.at(-1);assert(marker instanceof Float32Array&&marker.length===60,'expected upper and stair staff marker quads');
 for(let i=0;i<marker.length;i+=5)assert(Math.abs(marker[i])<2,'logical marker chart leaked');
 const yAt=part=>Array.from({length:6},(_,i)=>marker[part*30+i*5+1]).reduce((a,b)=>a+b,0)/6;
 const expectedMarker=(p,y)=>y+1.88*Math.max(.75,Math.min(1.12,SchoolCharacterProfiles.get(p).height/1.76))+.16;
 assert(Math.abs(yAt(0)-expectedMarker(s.people[1],3.9))<1e-5,'upper marker own floor base');assert(Math.abs(yAt(1)-expectedMarker(s.people[2],1.95))<1e-5,'stair marker absolute base');
 const expectedFeet=[[.5,4],[.75,5],[.125,5.2]];for(let i=0;i<actors.length;i++){
  const bind=f.stats.projectedBinds.find(b=>b.texture===actors[i].texture&&b.base===actors[i].base);assert(bind,'missing per-level field bind');assert(Math.abs(bind.feet[0]-expectedFeet[i][0])<1e-6&&Math.abs(bind.feet[1]-expectedFeet[i][1])<1e-6);assert(bind.feet.slice(2).every(v=>v===8192),'another level cast foot shadow');
  if(i<2){assert(bind.pools[0]!==8192,'projected room window pool missing');const field=f.stats.fields.find(x=>x.texture===actors[i].texture);assert(field?.data.some((v,j)=>j%4===3&&v===255),'mapped room interior missing');assert(field?.data.some((v,j)=>j%4===1&&v>150),'mapped room practical missing');}
  else assert(bind.pools[0]===8192,'stair received another level light pool');
 }
 // Main/upper/stair field textures are cached and one draw gate prevents
 // allocation/projection during deferred RAF. Rejected frame stays latest-only.
 const after=f.stats.fields.length;assert.equal(after,3);
 for(let j=0;j<5;j++)assert.equal(r.renderFrame({...s.camera,z:j},s.people,1),'deferred');assert.equal(s.calls.length,staticCalls+4);
 f.finish();const seam={...s.camera,x:72,z:1,y:3.2,floor:2};assert.equal(r.renderFrame(seam,s.people,2),'drawn');assert.deepEqual(f.stats.eye,[0,3.2,1]);assert.equal(s.calls.length,staticCalls+8);assert.equal(f.stats.fields.length,after);
 f.handles.clear();f.events.get('webglcontextlost')({preventDefault(){}});assert.equal(r.renderFrame(seam,s.people,2),'unavailable');assert.equal(s.calls.length,staticCalls+8);
 f.events.get('webglcontextrestored')();assert.equal(r.renderFrame(seam,s.people,3),'drawn');assert.equal(s.calls.length,staticCalls+12,'restore remapped static world');assert.equal(r.getRenderStats().actors.proofEnabled,false);r.dispose();assert.equal(f.handles.size,0);
 console.log(JSON.stringify({stackedGL:{mappedStatic:staticCalls,perAccepted:4,fieldCount:3,actorPositions:actors.map(a=>a.position),levelBases:actors.map(a=>a.base),drawn:3,proofEnabled:false,signLevels:3,markerCenters:[yAt(0),yAt(1)]}}));
 }finally{delete global.document;}
}
// Actual CPU raster (minimal Canvas adapter), compare logical input projection
// against an independently preprojected source with identical physical basis.
function rasterCanvas(w=180,h=128){let image;const canvas={width:w,height:h,clientWidth:w,clientHeight:h,getContext(kind){return kind==='2d'?ctx:null;},addEventListener(){},removeEventListener(){}};
 const ctx={createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),putImageData:im=>{image={width:im.width,height:im.height,data:new Uint8ClampedArray(im.data)};},drawImage(src){if(src.__image)image=src.__image;},fillText(){},fillRect(){},measureText:v=>({width:String(v).length*8}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})};Object.defineProperty(canvas,'__image',{get:()=>image});return {canvas,read:()=>image};}
{
 const s=stackedFixture(),A=rasterCanvas(),B=rasterCanvas(),map=s.physical;
 // Project the independent reference before resetting call log. Do not retain
 // physical mapper on reference, since its data is already in render space.
 const projected={...s.world,physical:undefined,boxes:s.world.boxes.map(map),rooms:s.world.rooms.map(map),signs:s.world.signs.map(map)};
 const people=s.people.map(p=>{const q=map(p);return Number.isFinite(q.y)?q:{...q,y:s.world.floorZones.find(f=>f.id===q.floor).y};});const cam={...s.camera,x:72,y:3.2,floor:2,pitch:0},physicalCam=map(cam);s.calls.length=0;
 const a=SchoolRenderer.create(A.canvas,s.world),b=SchoolRenderer.create(B.canvas,projected);assert.equal(a.mode,'Canvas 3D');assert.equal(b.mode,'Canvas 3D');a.setQuality('eco');b.setQuality('eco');a.setReducedMotion(true);b.setReducedMotion(true);
 const statics=s.world.boxes.length+s.world.rooms.length+s.world.signs.length;assert.equal(s.calls.length,statics);
 assert.equal(a.renderFrame(cam,s.people,0),'drawn');assert.equal(b.renderFrame(physicalCam,people,0),'drawn');assert.equal(s.calls.length,statics+4);
 const first=A.read(),reference=B.read();assert(first&&reference&&first.data.length>0);assert.deepEqual(first.data,reference.data,'logical CPU raster differs from preprojected reference');
 a.render(cam,s.people,0);b.render(physicalCam,people,0);assert.equal(s.calls.length,statics+8);assert.deepEqual(A.read().data,B.read().data);
 a.dispose();b.dispose();
 // A separate open-shaft visual fixture: the original upper slab normally
 // occludes upper actors from below, so remove that slab for this test only.
 // This ensures actual visible cross-floor actors, not an occluded hypothesis.
 const C=rasterCanvas(),openWorld={...s.world,boxes:s.world.boxes.filter(b=>!(b.floor===1&&b.kind==='floor'))},open=SchoolRenderer.create(C.canvas,openWorld);open.setQuality('eco');open.setReducedMotion(true);const shaftCam={...cam,y:2.9};open.render(shaftCam,s.people,0);const all=C.read();
 const differences=(im)=>{let n=0;for(let i=0;i<im.data.length;i+=4)if(im.data[i]!==all.data[i]||im.data[i+1]!==all.data[i+1]||im.data[i+2]!==all.data[i+2])n++;return n;};
 open.render(shaftCam,s.people.filter(p=>p.floor!==0),0);const lowerPixels=differences(C.read());open.render(shaftCam,s.people.filter(p=>p.floor!==1),0);const upperPixels=differences(C.read());assert(lowerPixels>0&&upperPixels>0,JSON.stringify({lowerPixels,upperPixels}));open.dispose();
 console.log(JSON.stringify({stackedCanvas:{mappedStatic:statics,projectedPerDraw:4,renderAndFrameExact:true,pixels:first.width*first.height,openShaftLowerAndUpperActorPixels:[lowerPixels,upperPixels]}}));
}
// A shader init failure keeps the GL canvas but uses its internal CPU scratch
// renderer. The original public projection must not run a second time there.
{
 const s=stackedFixture(),f=fixture('webgl2'),scratch=[];let firstShader=true;
 f.gl.getShaderParameter=()=>{if(firstShader){firstShader=false;return false;}return true;};f.gl.getShaderInfoLog=()=> 'injected shader failure for fallback contract';
 global.document={createElement(type){assert.equal(type,'canvas');const c=rasterCanvas();scratch.push(c);return c.canvas;}};
 try{const r=SchoolRenderer.create(f.canvas,s.world);assert.equal(r.mode,'Canvas 3D');const statics=s.world.boxes.length+s.world.rooms.length+s.world.signs.length;assert.equal(s.calls.length,statics);assert.equal(r.renderFrame(s.camera,s.people,0),'drawn');assert.equal(s.calls.length,statics+4,'fallback remapped physical coordinates');assert(scratch.some(c=>c.read()?.data.length>0),'fallback never rasterized');r.dispose();assert.equal(f.handles.size,0);console.log(JSON.stringify({stackedGLCpuFallback:{projectedPerDraw:4,scratchRasters:scratch.filter(c=>c.read()).length,handles:0}}));}finally{delete global.document;}
}
// Later optional projected-basis proof is absent from the existing v23
// compatibility fixtures above. Exercise strict eligibility explicitly here.
{
 require('../dist/render-projection-proof.js');
 const s=stackedFixture(),world=s.world;world.stair={stacked:true,lowerX:0,upperX:43,stairX:72,entryZ:14,exitZ:19,startZ:14.3,endZ:18.7,width:2.86,rise:3.9,steps:24};
 world.boxes=[{kind:'wall',x:0,y:1.5,z:3,w:5,h:3,d:.2,color:'#ddd',floor:0},{kind:'wall',x:43,y:5.4,z:3,w:5,h:3,d:.2,color:'#bbb',floor:1}];world.rooms=[];world.signs=[];
 const student=SchoolWorld.npcs.find(x=>x.id==='student-k'),teacher=SchoolWorld.npcs.find(x=>x.kind==='teacher'),adult=SchoolWorld.npcs.find(x=>x.kind==='adult');
 const lower={...student,x:0,y:undefined,z:6,floor:0,walkBlend:0},upper={...teacher,x:43,y:undefined,z:6,floor:1,walkBlend:0},visible={...adult,x:2,y:0,z:1.2,floor:0,walkBlend:0},unknown={...student,id:'unknown-projected-fixture',x:.1,y:0,z:7,floor:0,walkBlend:0};
 const people=[lower,upper,visible,unknown];world.npcs=people;const cam={x:0,y:1.65,z:0,pitch:0,yaw:0,floor:0,renderStanding:true};
 const f=fixture('webgl2'),r=SchoolRenderer.create(f.canvas,world),baseMaps=s.calls.length;assert.equal(baseMaps,2);
 const stats=()=>r.getRenderStats().actors,positions=()=>f.stats.projectedActors.map(a=>a.position),levelProof=(expected)=>{const a=stats();assert.equal(a.proofEnabled,expected);assert.equal(a.input,a.invalid+a.broadSkipped+a.frustumSkipped+a.wallSkipped+a.drawn);if(!expected)assert(a.frustumSkipped===0&&a.wallSkipped===0);return a;};
 assert.equal(r.renderFrame(cam,people,0),'drawn');const low=levelProof(true);assert.deepEqual(low,{proofEnabled:true,input:4,invalid:0,broadSkipped:0,frustumSkipped:0,wallSkipped:1,drawn:3});assert.deepEqual(positions(),[[0,3.9,6],[2,0,1.2],[.1,0,7]]);
 assert.equal(s.calls.length,baseMaps+5);assert.equal(r.renderFrame({...cam,renderStanding:false},people,1),'deferred');assert.equal(s.calls.length,baseMaps+5);assert.deepEqual(stats(),low);
 const upperCam={...cam,x:43,y:5.55,floor:1};f.finish();f.stats.projectedActors.length=0;assert.equal(r.renderFrame(upperCam,people,1),'drawn');const high=levelProof(true);assert.deepEqual(high,{proofEnabled:true,input:4,invalid:0,broadSkipped:0,frustumSkipped:1,wallSkipped:1,drawn:2});
 // A nearby ground-level figure is entirely below the upper camera frustum;
 // the farther ground actor still has an intersecting bound and remains.
 const scale=Math.max(.75,Math.min(1.12,SchoolCharacterProfiles.get(visible).height/1.76));assert(!SchoolRenderVisibility.frustumVisible(SchoolRenderVisibility.actorBounds(visible,scale,0),SchoolRenderVisibility.cameraPlanes({...upperCam,x:0},f.canvas.width/f.canvas.height)));
 assert.deepEqual(positions(),[[0,0,6],[.1,0,7]]);
 const allDraw=(view,actors=people)=>{f.stats.projectedActors.length=0;r.render(view,actors,2);return positions();};
 for(const c of [{...cam,renderStanding:false},{...cam,y:1.62,renderStanding:false},{...cam,y:1.77,renderStanding:false},{...cam,pose:'jumping'},{...cam,floor:undefined},{...cam,x:72,y:3.6,z:16,floor:2},{...cam,z:14.1},{...upperCam,z:19}]){allDraw(c);levelProof(false);}
 for(const actor of [{...lower,pose:'jumping'},{...lower,floor:undefined},{...lower,y:.20},{...lower,galleryPreview:true}]){const drawn=allDraw(cam,[actor]);levelProof(true);assert.equal(drawn.length,1,'uncertain actor omitted');}
 // After context recreation the original static mapping/proxies are reused.
 let before=s.calls.length;f.handles.clear();f.events.get('webglcontextlost')({preventDefault(){}});assert.equal(r.renderFrame(cam,people,0),'unavailable');assert.equal(s.calls.length,before);f.events.get('webglcontextrestored')();f.stats.projectedActors.length=0;assert.equal(r.renderFrame(cam,people,0),'drawn');assert.deepEqual(levelProof(true),low);assert.equal(s.calls.length,before+5);r.dispose();assert.equal(f.handles.size,0);
 const badWorld={...world,physical:p=>{const q=s.physical(p);return p.kind==='wall'&&p.floor===1?{...q,w:q.w+.03}:q;}};
 const f2=fixture('webgl2'),bad=SchoolRenderer.create(f2.canvas,badWorld);bad.render(cam,people,0);assert.equal(bad.getRenderStats().actors.proofEnabled,false);assert.equal(bad.getRenderStats().actors.drawn,4);bad.dispose();assert.equal(f2.handles.size,0);
 const badCameraWorld={...world,physical:p=>{const q=s.physical(p);return p.renderStanding===true?{...q,x:q.x+.02}:q;}};
 const f3=fixture('webgl2'),badCamera=SchoolRenderer.create(f3.canvas,badCameraWorld);badCamera.render(cam,people,0);assert.equal(badCamera.getRenderStats().actors.proofEnabled,false);assert.equal(badCamera.getRenderStats().actors.drawn,4);badCamera.dispose();assert.equal(f3.handles.size,0);
 console.log(JSON.stringify({projectedCulling:{lower:low,upper:high,eligibleMapCalls:5,unknownTransform:'fail-open',shaft:'fail-open',unknownActors:'kept',restore:'pass',disposed:[f.handles.size,f2.handles.size,f3.handles.size]}}));
}
console.log('Renderer lifecycle: native VAO, OES and manual layouts passed; lazy foliage, shadow bake, context restore and disposal.');
