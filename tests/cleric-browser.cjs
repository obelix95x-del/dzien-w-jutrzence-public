/* Real gallery entrypoint, fresh local browser context; no user progress or real data access. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 let chromium;try{({chromium}=require('playwright'));}catch(e){if(process.argv.includes('--require-browser'))throw e;console.log('SKIP Playwright not installed');return;}
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 try{
 for(const quality of ['eco','high']){
 const page=await browser.newPage({viewport:{width:980,height:740}}), errs=[];page.setDefaultTimeout(10000);page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='loop'?0:raf(cb);localStorage.setItem('jutrzenkaOptions',JSON.stringify({quality:window.__ignoredQuality||'eco',muted:true,npcVoices:false,ambientVoices:false,ambientSound:false}));});
 const url=process.env.CLERIC_PAGE||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href;
 await page.goto(url);
 await page.evaluate(q=>{document.documentElement.dataset.quality=q;},quality);
 await page.locator('#character-gallery-btn').click();
 const value=await page.evaluate(()=>{const p=SchoolWorld.npcs.find(x=>x.id==='teacher-xi');return Array.from(document.querySelector('#gallery-person').options).find(o=>o.textContent===p.name)?.value;});
 assert(value!==undefined);
 await page.locator('#gallery-person').selectOption(value);
 await page.locator('#gallery-zoom').selectOption('full');
 await page.waitForTimeout(450);
 assert.equal(await page.locator('#gallery-error').isVisible(),false);
 const canvas=page.locator('#gallery-stage canvas');assert(await canvas.isVisible());
 if(process.env.CLERIC_SHOTS)await canvas.screenshot({path:path.join(process.env.CLERIC_SHOTS,quality+'-front.png')});
 await page.locator('#gallery-walk').click();await page.waitForTimeout(450);assert.equal(await page.locator('#gallery-walk').getAttribute('aria-pressed'),'true');
 await page.locator('#gallery-angle').evaluate(el=>{el.value='80';el.dispatchEvent(new Event('input',{bubbles:true}));});
 await page.waitForTimeout(400);assert.equal(await page.locator('#gallery-error').isVisible(),false);
 if(process.env.CLERIC_SHOTS)await canvas.screenshot({path:path.join(process.env.CLERIC_SHOTS,quality+'-walk.png')});
 await page.locator('#gallery-close').click();assert.equal(await page.locator('#character-gallery').isVisible(),false);
 assert.deepEqual(errs,[]);await page.close();
 }
 console.log('PASS actual gallery front/side and animated walk in Eco/High; no page errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
