'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 let chromium;try{({chromium}=require('playwright'));}catch(e){if(process.argv.includes('--require-browser'))throw e;console.log('SKIP Playwright not installed');return;}
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 try{
 for(const width of [1080,320]){
 const page=await browser.newPage({viewport:{width,height:760},reducedMotion:width===320?'reduce':'no-preference'}),errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);let frame,ts;window.requestAnimationFrame=cb=>cb.name==='loop'?(frame=cb,0):raf(cb);window.stepGame=(n=1)=>{ts??=performance.now();for(let i=0;i<n;i++){const f=frame;frame=null;if(f){ts+=300;f(ts);}}};localStorage.setItem('jutrzenkaOptions',JSON.stringify({quality:'eco',muted:true,npcVoices:false,ambientVoices:false,ambientSound:false}));});
 const url=process.env.OBJECT_LAB_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href;
 await page.goto(url);await page.locator('#free-btn').click();await page.evaluate(()=>window.stepGame(1));
 await page.locator('#menu-btn').click();const saved=()=>page.evaluate(()=>SchoolGame.sim.exportSave());
 const before=await saved();
 await page.locator('#journal-object-lab').click();const lab=page.locator('.object-lab'),el=k=>page.locator('[data-ol="'+k+'"]');
 assert.equal(await lab.isVisible(),true);await page.waitForFunction(()=>document.activeElement?.dataset.ol==='stage');
 assert.ok(await lab.evaluate(node=>node.scrollWidth<=node.clientWidth+1),'lab overflow '+width);
 await page.keyboard.press('e');assert.equal(await el('hand').getAttribute('visibility'),'visible');
 const old=await page.locator('[data-prop="book"]').getAttribute('transform');
 await page.keyboard.press('ArrowRight');assert.notEqual(await page.locator('[data-prop="book"]').getAttribute('transform'),old);
 await page.keyboard.press('f');assert.equal(await el('hand').getAttribute('visibility'),'hidden');await el('pick').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('[data-ol="pick"]').disabled);
 await page.locator('[data-select="ball"]').click();await el('pick').click();await page.keyboard.press('Space');await page.waitForFunction(()=>!document.querySelector('[data-ol="pick"]').disabled);
 await page.locator('[data-select="plant"]').click();await el('pick').click();if(process.env.OBJECT_LAB_SHOTS)await el('stage').screenshot({path:path.join(process.env.OBJECT_LAB_SHOTS,'object-stage-'+width+'.png')});
 await el('reset').click();assert.equal(await el('held').textContent(),'Na macie');assert.equal(await el('selected').textContent(),'Książka');
 await el('exit').click();await page.waitForFunction(()=>document.activeElement?.id==='journal-object-lab');assert.equal(await saved(),before);
 await page.locator('#journal-object-lab').click();assert.equal(await el('selected').textContent(),'Książka');await page.keyboard.press('Escape');await page.locator('#lesson-modal').waitFor({state:'hidden'});
 assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS actual start → journal → object lab; keyboard, hand, movement, release, toss, reset, return focus, save isolation, 1080/320 px');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
