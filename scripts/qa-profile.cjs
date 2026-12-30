/* Optional local benchmark. It never writes game data or promises device FPS.
 * Static fixture timing is separated from real entry-point animation cadence. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');
const root = path.resolve(process.env.QA_PROJECT || path.join(__dirname, '..'));
const dist = path.join(root, 'dist');
const backend = process.env.QA_PROFILE_BACKEND || 'webgl2';
const frames = Number(process.env.QA_PROFILE_FRAMES || 12);
const width = Number(process.env.QA_PROFILE_WIDTH || 720);
const height = Number(process.env.QA_PROFILE_HEIGHT || 480);
const hardware = process.env.QA_PROFILE_HARDWARE === '1';
const qualities = (process.env.QA_PROFILE_QUALITIES || 'eco,balanced,high').split(',');
const scenes=(process.env.QA_PROFILE_SCENES || 'spawn,facade,classroom').split(',');
assert(['webgl2','webgl1','canvas'].includes(backend));
assert([frames,width,height].every(Number.isInteger) && frames>=3 && frames<=120 && width>=320 && height>=200 && width<=3840 && height<=2160);
assert(qualities.length && qualities.every(x=>['eco','balanced','high'].includes(x)));
assert(scenes.length&&scenes.every(x=>['spawn','facade','classroom'].includes(x)));
const files=fs.readdirSync(dist,{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
  .map(x=>path.relative(dist,path.join(x.parentPath,x.name))).sort();
const sha=crypto.createHash('sha256');
for(const f of files){sha.update(f+'\0');sha.update(fs.readFileSync(path.join(dist,f)));sha.update('\0');}
const digest=sha.digest('hex');
const url=pathToFileURL(path.join(dist,'index.html')).href;
const args=['--mute-audio'];
if(backend==='canvas')args.push('--disable-webgl');
else if(!hardware)args.push('--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader');
const round = value=>Math.round(value*100)/100;
function quantiles(samples) {
  const sorted=[...samples].sort((a,b)=>a-b);
  return sorted.length?{samples:sorted.length,p50:round(sorted[Math.floor((sorted.length-1)*.5)]),
    p95:round(sorted[Math.ceil((sorted.length-1)*.95)]),max:round(sorted.at(-1))}:null;
}
function installAudit(requestedBackend) {
  const glAudit={draws:0,triangles:0,uploads:0,uploadBytes:0,bufferBytes:0,peakBufferBytes:0,buffers:0};
  window.__qaProfile=glAudit;
  if(requestedBackend==='webgl1'){
    const get=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function (type,...args){return type==='webgl2'?null:get.call(this,type,...args);};
  }
  const states=new WeakMap();
  const state=gl=>{let s=states.get(gl);if(!s){s={bind:new Map(),sizes:new Map()};states.set(gl,s);}return s;};
  const wrap=(proto,key,before)=>{
    if(!Object.prototype.hasOwnProperty.call(proto,key))return;
    const original=proto[key];
    proto[key]=function(...args){before.call(this,...args);return original.apply(this,args);};
  };
  for(const T of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){
    if(!T)continue;const p=T.prototype;
    // Requested GL buffers only (not GPU heap, driver copies, textures, or JS heap).
    wrap(p,'bindBuffer',function(target,buffer){state(this).bind.set(target,buffer);});
    wrap(p,'bufferData',function(target,data,_usage,offset=0,length=0){
      const available=typeof data==='number'?data:data?.byteLength||0;
      const bytes=typeof data==='number'?available:length&&data?.BYTES_PER_ELEMENT?length*data.BYTES_PER_ELEMENT: Math.max(0,available-offset*(data?.BYTES_PER_ELEMENT||1));
      glAudit.uploads++;glAudit.uploadBytes+=bytes;
      const s=state(this),b=s.bind.get(target);
      if(!b)return;
      if(!s.sizes.has(b))glAudit.buffers++;
      glAudit.bufferBytes+=bytes-(s.sizes.get(b)||0);s.sizes.set(b,bytes);
      glAudit.peakBufferBytes=Math.max(glAudit.peakBufferBytes,glAudit.bufferBytes);
    });
    wrap(p,'deleteBuffer',function(buffer){
      const s=state(this);if(s.sizes.has(buffer)){glAudit.bufferBytes-=s.sizes.get(buffer);glAudit.buffers--;s.sizes.delete(buffer);}
    });
    wrap(p,'drawArrays',function(mode,_first,count){glAudit.draws++;if(mode===this.TRIANGLES)glAudit.triangles+=count/3;});
    wrap(p,'drawElements',function(mode,count){glAudit.draws++;if(mode===this.TRIANGLES)glAudit.triangles+=count/3;});
  }
}
async function openPage(browser) {
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
  await context.setOffline(true);
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror', e=>errors.push(String(e)));
  page.on('console', m=>{if(m.type()==='error')errors.push(m.text());});
  await page.addInitScript(installAudit,backend);
  const started=Date.now();await page.goto(url);await page.waitForFunction(()=>window.SchoolGame?.renderer?.mode);
  const bootMs=Date.now()-started;
  return {context,page,errors,bootMs};
}
function expectedMode(mode){assert.match(mode,backend==='canvas'?/^Canvas/:backend==='webgl1'?/^WebGL 1$/:/^WebGL 2$/,`Unexpected renderer mode: ${mode}`);}
function validateActorFrame(row){const keys=['input','invalid','broadSkipped','frustumSkipped','wallSkipped','drawn'];assert.equal(typeof row.proofEnabled,'boolean');for(const key of keys)assert(Number.isInteger(row[key])&&row[key]>=0,`Invalid actor counter ${key}`);assert.equal(row.input,keys.slice(1).reduce((sum,key)=>sum+row[key],0),'Actor counter conservation');}
(async()=>{
 let browser;
 try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args});
  const fixed=await openPage(browser);
  let statics;
  try {statics=await fixed.page.evaluate(async ({frames,qualities,scenes})=>{
    const game=SchoolGame,r=game.renderer,canvas=document.querySelector('#game'),audit=window.__qaProfile;
    // Test-only presentation of the actual canvas. No user state is mutated.
    document.getElementById('start-screen').hidden=true;
    const gl=r.mode.startsWith('WebGL')?canvas.getContext('webgl2')||canvas.getContext('webgl'):null;
    const nativeQuery=gl?.getExtension('EXT_disjoint_timer_query_webgl2');
    const legacyQuery=nativeQuery?null:gl?.getExtension('EXT_disjoint_timer_query');
    const frame=()=>new Promise(ok=>requestAnimationFrame(ok));
    const debug=gl?.getExtension('WEBGL_debug_renderer_info');
    const gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null;
    const blank=new Uint8Array(4);
    function beginQuery(){
      if(nativeQuery){let q=gl.createQuery();gl.beginQuery(nativeQuery.TIME_ELAPSED_EXT,q);return q;}
      if(legacyQuery){let q=legacyQuery.createQueryEXT();legacyQuery.beginQueryEXT(legacyQuery.TIME_ELAPSED_EXT,q);return q;}return null;
    }
    function endQuery(){if(nativeQuery)gl.endQuery(nativeQuery.TIME_ELAPSED_EXT);else if(legacyQuery)legacyQuery.endQueryEXT(legacyQuery.TIME_ELAPSED_EXT);}
    function pollQuery(q){
      if(nativeQuery){if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;}
      else if(legacyQuery?.getQueryObjectEXT(q,legacyQuery.QUERY_RESULT_AVAILABLE_EXT))return legacyQuery.getQueryObjectEXT(q,legacyQuery.QUERY_RESULT_EXT)/1e6;
      return null;
    }
    function removeQuery(q){if(nativeQuery)gl.deleteQuery(q);else if(legacyQuery)legacyQuery.deleteQueryEXT(q);}
    const stat={bootBufferBytes:gl?audit.bufferBytes:null,bootBufferHandles:gl?audit.buffers:null};
    const copy=()=>({...audit});
    // These are explicit standing-camera diagnostics, not user motion.
    // The v19 culling proof requires the standing marker as well as a safe
    // eye height; baseline renderers ignore the additional camera property.
    const cases=[{name:'spawn',...game.player.camera,renderStanding:true},
      {name:'facade',x:0,z:-10.65,y:1.6,yaw:0,pitch:.25,renderStanding:true},
      {name:'classroom',x:-4.3,z:2.4,y:1.6,yaw:-1.33,pitch:-.1,renderStanding:true}].filter(c=>scenes.includes(c.name));
    const readback=()=>{if(gl)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,blank);};
    r.setReducedMotion(true);r.setDaylight('08:00');
    const rows=[];
    for(const c of cases)for(const quality of qualities){
      r.setQuality(quality);r.resize();await frame();
      const startCold=performance.now();r.render(c,game.player.npcs,0);readback();
      const cold=performance.now()-startCold;
      // Warm exactly three frames at the fixed camera before sampling.
      for(let i=0;i<3;i++){await frame();r.render(c,game.player.npcs,0);readback();}
      const before=copy(),submit=[],synchronized=[],gpuTimes=[],queries=[],actorFrames=[];
      let disjoint=false;
      for(let i=0;i<frames;i++){
        await frame(); const q=beginQuery(), t=performance.now();
        r.render(c,game.player.npcs,i/60);submit.push(performance.now()-t);
        const actorStats=r.getRenderStats?.()?.actors;if(actorStats)actorFrames.push({...actorStats});
        endQuery();readback();synchronized.push(performance.now()-t);
        if(q)queries.push(q);
        if(gl&&(nativeQuery||legacyQuery))disjoint ||= gl.getParameter((nativeQuery||legacyQuery).GPU_DISJOINT_EXT);
      }
      // Query results become visible asynchronously; never report absent results as zero.
      const until=performance.now()+1500;
      while(queries.length&&performance.now()<until){
        await frame();
        disjoint ||= gl.getParameter((nativeQuery||legacyQuery).GPU_DISJOINT_EXT);
        for(let i=queries.length-1;i>=0;i--){const result=pollQuery(queries[i]);if(result!==null){gpuTimes.push(result);removeQuery(queries[i]);queries.splice(i,1);}}
      }
      for(const q of queries)removeQuery(q);
      const after=copy(),count=k=>gl?(after[k]-before[k])/frames:null;
      rows.push({scene:c.name,quality,mode:r.mode,width:canvas.width,height:canvas.height,cold,diagnosticStanding:true,
        submit,synchronized:gl?synchronized:null,gpuTimes:disjoint?null:gpuTimes,disjoint,
        draws:count('draws'),triangles:count('triangles'),uploads:count('uploads'),uploadBytes:count('uploadBytes'),bufferBytes:gl?after.bufferBytes:null,actorFrames:actorFrames.length?actorFrames:null});
    }
    return {mode:r.mode,gpu,gpuTimer:!!(nativeQuery||legacyQuery),...stat,rows,peakBufferBytes:gl?audit.peakBufferBytes:null};
  },{frames,qualities,scenes});expectedMode(statics.mode);assert.deepEqual(fixed.errors,[]);
  }finally{await fixed.context.close();}
  // Separate new context: ordinary game entry, no sync readback/timer instrumentation.
  const live=await openPage(browser);
  let cadence;
  try {
    await live.page.evaluate(()=>{
      const g=SchoolGame,method=typeof g.renderer.renderFrame==='function'?'renderFrame':'render';
      const results=window.__qaCadence={method,renderStart:[],renderMs:[],submittedStart:[],submittedMs:[],deferred:0,unavailable:0,updateMs:[],longTasks:[],heapStart:null,
        pipelineStart:g.renderer.getRenderStats?.()??null,actorFrames:[]};
      const render=g.renderer[method],update=g.player.update;
      g.renderer[method]=function(...args){
        const start=performance.now();results.renderStart.push(start);
        let status;
        try{status=render.apply(this,args);return status;}
        finally{
          const elapsed=performance.now()-start;results.renderMs.push(elapsed);
          if(method==='render'||status==='drawn'){results.submittedStart.push(start);results.submittedMs.push(elapsed);const actorStats=g.renderer.getRenderStats?.()?.actors;if(actorStats)results.actorFrames.push({...actorStats});}
          else if(status==='deferred')results.deferred++;
          else results.unavailable++;
        }
      };
      g.player.update=function(...args){const start=performance.now();try{return update.apply(this,args);}finally{results.updateMs.push(performance.now()-start);}};
      if(window.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
        new PerformanceObserver(list=>results.longTasks.push(...list.getEntries().map(e=>({start:e.startTime,duration:e.duration})))).observe({type:'longtask'});results.hasLongTasks=true;
      }else results.hasLongTasks=false;
      results.heapStart=performance.memory?.usedJSHeapSize??null;results.startTime=performance.now();
    });
    await live.page.locator('#start-btn').click();
    // Fixed sampling window or sample count, not a threshold that fails slow hardware.
    await live.page.waitForFunction(n=>__qaCadence.submittedStart.length>=n || performance.now()-__qaCadence.startTime>12000,frames,{timeout:90000});
    await live.page.locator('#menu-btn').click();
    await live.page.locator('#menu-modal').waitFor({state:'visible'});
    const mark=await live.page.evaluate(()=>[__qaCadence.renderStart.length,__qaCadence.submittedStart.length]);
    await live.page.waitForTimeout(500);
    cadence=await live.page.evaluate(mark=>{
      const d=__qaCadence;return {...d,heapEnd:performance.memory?.usedJSHeapSize??null,pipelineEnd:SchoolGame.renderer.getRenderStats?.()??null,pausedAttempts:d.renderStart.length-mark[0],pausedSubmitted:d.submittedStart.length-mark[1]};
    },mark);
    assert.deepEqual(live.errors,[]);
  }finally{await live.context.close();}
  for(const row of statics.rows)if(row.actorFrames){assert.equal(row.actorFrames.length,frames);for(const frame of row.actorFrames)validateActorFrame(frame);}
  if(cadence.actorFrames.length){assert.equal(cadence.actorFrames.length,cadence.submittedStart.length);for(const frame of cadence.actorFrames)validateActorFrame(frame);}
  const result={revisionDigest:digest,files:files.length,browser:browser.version(),requestedBackend:backend,
    requestedSoftware:backend!=='canvas'&&!hardware,viewport:[width,height],warmFrames:frames,warmupPerCase:3,bootMs:{static:fixed.bootMs,live:live.bootMs},
    ...statics,rows:statics.rows.map(row=>({...row,cold:round(row.cold),submit:quantiles(row.submit),synchronized:row.synchronized?quantiles(row.synchronized):null,gpuTimes:row.gpuTimes?quantiles(row.gpuTimes):null})),
    live:{method:cadence.method,attempts:cadence.renderStart.length,submitted:cadence.submittedStart.length,deferred:cadence.deferred,unavailable:cadence.unavailable,
      attemptCadence:quantiles(cadence.renderStart.slice(1).map((t,i)=>t-cadence.renderStart[i])),submittedCadence:quantiles(cadence.submittedStart.slice(1).map((t,i)=>t-cadence.submittedStart[i])),
      attemptSubmitMs:quantiles(cadence.renderMs),acceptedSubmitMs:quantiles(cadence.submittedMs),simulationSubmit:quantiles(cadence.updateMs),
      pausedAttemptsIn500ms:cadence.pausedAttempts,pausedSubmittedIn500ms:cadence.pausedSubmitted,pipelineStart:cadence.pipelineStart,pipelineEnd:cadence.pipelineEnd,actorFrames:cadence.actorFrames.length?cadence.actorFrames:null,
      longTaskSupported:cadence.hasLongTasks,longTaskCount:cadence.hasLongTasks?cadence.longTasks.length:null,longTask:cadence.hasLongTasks?quantiles(cadence.longTasks.map(x=>x.duration)):null,heapStartApprox:cadence.heapStart,heapEndApprox:cadence.heapEnd}};
  console.log(JSON.stringify(result,null,2));
 }finally{await browser?.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
