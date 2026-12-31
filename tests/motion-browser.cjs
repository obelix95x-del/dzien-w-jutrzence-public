/* Local Chromium through the shipped HTML start screen. Clock-controlled RAF, not an FPS benchmark. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 if(!process.argv.includes('--browser')){console.log('Optional: run with --browser and installed Playwright Chromium.');return;}
 const D=path.resolve(process.argv.slice(2).find(a=>!a.startsWith('--'))||path.join(__dirname,'../docs'));
 let chromium,b;const strict=process.argv.includes('--require-browser');
 try{({chromium}=require('playwright'));}catch(e){if(strict||e.code!=='MODULE_NOT_FOUND')throw e;console.log('SKIP browser smoke: Playwright is not installed.');return;}
 try{b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu','--autoplay-policy=no-user-gesture-required'],headless:true});}
 catch(e){if(strict||!/(executable (?:doesn't|does not) exist|executable doesn't exist at|exec: .*: not found|spawn .*ENOENT|no such file or directory)/i.test(String(e)))throw e;console.log('SKIP browser smoke: local Chromium executable not installed.');return;}
 try {
  const page=await b.newPage({viewport:{width:720,height:540}}),errs=[];page.on('pageerror',e=>errs.push(String(e)));
  await page.route(/https?:\/\//,r=>r.abort());
  await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);let frame,ts;
    window.requestAnimationFrame=cb=>cb.name==='loop'?(frame=cb,0):raf(cb);
    window.testFrames=(count,fps)=>{ts??=performance.now();for(let i=0;i<count;i++){const f=frame;frame=null;if(!f)throw Error('Missing game frame');ts+=1000/fps;f(ts);}};
  });
  await page.goto(pathToFileURL(path.join(D,'index.html')).href);
  await page.locator('#free-btn').click();await page.evaluate(()=>window.testFrames(1,60));
  // First frame uses the real renderer. Isolate input/sim after it so the numbers aren't GPU times.
  const distances=await page.evaluate(()=>{
    const {player:p,renderer}=SchoolGame,orig=renderer.render;let distances=[];
    renderer.render=()=>{};
    for(const fps of [15,30,60]){
      if(!p.setRoom(-16.8,11,0))throw Error('Missing fictional outdoor test lane');
      const start=p.camera.z;window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',bubbles:true}));
      window.testFrames(fps, fps);window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',bubbles:true}));
      distances.push(+(p.camera.z-start).toFixed(4));
    }
    renderer.render=orig;return distances;
  });
  assert.equal(errs.length,0,errs.join(';'));console.log(JSON.stringify({entry:'docs/index.html, free play + W',distanceAfter1SecAt15_30_60:distances,firstFrameRendered:true,pageErrors:errs}));
  assert(Math.max(...distances)-Math.min(...distances)<.005,'Low FPS must not slow game time');
 }finally{await b.close();}
})().catch(e=>{console.error(e.message);process.exit(1);});
