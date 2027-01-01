/* Real public HTML, actual game entrypoint/rendering, isolated test clocks.
 * No external network and no modification to the user's game or browser. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const D=path.resolve(process.argv[2]||path.join(__dirname,'../docs'));
 let chromium,b;const strict=process.argv.includes('--require-browser');
 try{({chromium}=require('playwright'));}catch(e){if(strict||e.code!=='MODULE_NOT_FOUND')throw e;console.log('SKIP Chromium: Playwright not installed.');return;}
 try{b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'],headless:true});}
 catch(e){if(strict)throw e;console.log('SKIP Chromium:'+e.message);return;}
 try{
 const page=await b.newPage({viewport:{width:1080,height:650},reducedMotion:'no-preference'});page.setDefaultTimeout(7500);const errs=[];page.on('pageerror',e=>errs.push(String(e)));page.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
 await page.route(/https?:\/\//,r=>r.abort());
 await page.addInitScript(()=>{
  const raf=window.requestAnimationFrame.bind(window);let frame,ts=1000,partyAPI;
  Object.defineProperty(performance,'now',{value:()=>ts});Date.now=()=>Date.UTC(2027,0,1,1,0,0)+ts;
  window.requestAnimationFrame=cb=>cb.name==='loop'?(frame=cb,0):raf(cb);
  window.testFrames=(count,fps)=>{for(let i=0;i<count;i++){const f=frame;frame=null;if(!f)throw Error('Missing loop frame');ts+=1000/fps;f(ts);}};
  Object.defineProperty(window,'SchoolNewYearParty',{configurable:true,get:()=>partyAPI,set(value){partyAPI={...value,create:opts=>{const p=value.create(opts);window.__finaleParty=p;return p;}};}});
  localStorage.setItem('jutrzenkaOptions',JSON.stringify({quality:'eco',adaptiveResolution:false,muted:true,npcVoices:false,ambientVoices:false,ambientSound:false}));
 });
 await page.goto(pathToFileURL(path.join(D,'index.html')).href);
 await page.locator('#free-btn').click();await page.evaluate(()=>window.testFrames(1,30));
 // The fixture uses a valid fictional parkiet position, not a live-user teleport.
 const init=await page.evaluate(()=>{
  const {player:p,renderer:r}=SchoolGame; if(!p.setRoom(3.8,66.98,-.126))throw Error('Fixture location inaccessible');
  window.__draw=r.render;r.render=()=>{};window.testFrames(3,30);return {mode:r.mode,pose:p.getPose()};
 });
 await page.locator('#party-open').click();await page.getByRole('button',{name:'Idź na imprezę',exact:true}).click();
 const gather=await page.evaluate(()=>{
  window.testFrames(8100,30);const g=SchoolGame;g.renderer.render=window.__draw;
  const host=g.player.npcs.find(n=>n.id==='canteen-worker');return {host:{x:host.x,z:host.z,partyPresent:host.partyPresent},mode:g.renderer.mode,wants:__finaleParty.status().wants};
 });
 assert(gather.host.partyPresent,'host must physically reach hall');assert(gather.wants);
 await page.evaluate(()=>testFrames(2,30));if(process.env.FINALE_SHOTS)await page.screenshot({path:path.join(process.env.FINALE_SHOTS,'before.png')});
 await page.locator('#party-open').click();await page.getByRole('button',{name:'Próba pokazu w hali · 10 s',exact:true}).click();
 const beginning=await page.evaluate(()=>{const g=SchoolGame;g.renderer.render=()=>{};testFrames(300,30);g.renderer.render=window.__draw;testFrames(6,30);return {state:__finaleParty.status(),cue:g.player.getDigitalShowCueStatus(),pose:g.player.getPose(),host:g.player.npcs.find(n=>n.id==='canteen-worker').celebrating};});
 assert(beginning.state.celebrating);assert(beginning.state.celebrationElapsedSec<.5);assert(beginning.host);assert(await page.locator('#party-cheer-overlay').isVisible());assert(await page.getByRole('button',{name:'Spójrz w górę, na cyfrowe niebo hali'}).isVisible());
 if(process.env.FINALE_SHOTS)await page.screenshot({path:path.join(process.env.FINALE_SHOTS,'cue.png')});
 await page.getByRole('button',{name:'Spójrz w górę, na cyfrowe niebo hali'}).click();await page.evaluate(()=>testFrames(15,30));
 let aim=await page.evaluate(()=>SchoolGame.player.getPose());assert(Math.abs(aim.x-beginning.pose.x)<.001);assert(Math.abs(aim.z-beginning.pose.z)<.001);assert(aim.pitch>.6);
 const acts=[];
 for(const at of [6,16,27,36,39]){
  const result=await page.evaluate(at=>{const g=SchoolGame,r=g.renderer,s=__finaleParty.status();r.render=()=>{};testFrames(Math.round((at-s.celebrationElapsedSec)*30),30);r.render=window.__draw;testFrames(6,30);const state=__finaleParty.status(),a=g.player.npcs.filter(n=>n.celebrating);return {at:state.celebrationElapsedSec,act:document.querySelector('.party-finale-phase').textContent,triangles:r.getRenderStats().concertSkyTriangles,mode:r.mode,count:a.length,resident:a.filter(n=>n.concertAudience).length,pose:g.player.getPose(),wants:state.wants,local:state.local};},at);
  assert(result.triangles>0&&result.triangles<=224,'bounded Eco sky triangles');assert(result.wants&&result.resident===12);assert(result.count>12);assert(Math.abs(result.pose.x-aim.x)<.001&&Math.abs(result.pose.z-aim.z)<.001);
  if(process.env.FINALE_SHOTS)await page.screenshot({path:path.join(process.env.FINALE_SHOTS,`act-${at}.png`)});acts.push(result);
 }
 assert.equal(new Set(acts.map(a=>a.act)).size,4);
 const ending=await page.evaluate(()=>{const g=SchoolGame;g.renderer.render=()=>{};testFrames(100,30);g.renderer.render=window.__draw;testFrames(6,30);return {state:__finaleParty.status(),stats:g.renderer.getRenderStats(),count:g.player.npcs.filter(n=>n.celebrating).length};});
 assert.equal(ending.state.celebrating,false);assert.equal(ending.stats.concertSkyTriangles,0);assert.equal(ending.count,0);assert.equal(ending.state.wants,true,'music queue unaffected');
 assert.equal(await page.locator('#party-cheer-overlay').isVisible(),false);
 // New demo with reduced motion: same sky geometry for the full show; no pose motion.
 await page.locator('#party-open').click();await page.getByRole('button',{name:'Próba pokazu w hali · 10 s',exact:true}).click();
 const reduced=await page.evaluate(()=>{const g=SchoolGame;g.player.setReducedMotion(true);g.renderer.setReducedMotion(true);g.renderer.render=()=>{};testFrames(310,30);g.renderer.render=window.__draw;testFrames(4,30);const pose=SchoolRenderer.inspectDancePose(g.player.npcs.find(n=>n.concertAudience),12,true);return{celebrating:__finaleParty.status().celebrating,triangles:g.renderer.getRenderStats().concertSkyTriangles,pose,view:g.player.getPose()};});
 assert(reduced.celebrating&&reduced.triangles>0&&reduced.pose.style===0);
 const counts=await page.evaluate(()=>{const r=SchoolGame.renderer,r0=r.getRenderStats().concertSkyTriangles;r.render=()=>{};testFrames(800,30);r.render=window.__draw;testFrames(4,30);return [r0,r.getRenderStats().concertSkyTriangles];});assert.equal(counts[0],counts[1]);
 if(process.env.FINALE_SHOTS)await page.screenshot({path:path.join(process.env.FINALE_SHOTS,'reduced.png')});
 assert.deepEqual(errs,[]);console.log(JSON.stringify({entry:'public index.html, free, party, dedicated 10s demo, view button',init,gather,beginning:{pose:beginning.pose,cue:beginning.cue},aim,acts,ending:{celebrating:ending.state.celebrating,sky:ending.stats.concertSkyTriangles,count:ending.count,wants:ending.state.wants},reduced:counts,errors:errs},null,2));
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack||e);process.exit(1);});
