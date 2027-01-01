/* Public game entrypoint using an isolated browser. No real user save. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 let chromium;try{({chromium}=require('playwright'));}catch(e){if(process.argv.includes('--require-browser'))throw e;console.log('SKIP Playwright not installed');return;}
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 try{
 for(const width of [1080,320]){
 const page=await browser.newPage({viewport:{width,height:760},reducedMotion:'reduce'}), errors=[];page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(()=>{localStorage.setItem('jutrzenkaOptions',JSON.stringify({quality:'eco',muted:true,npcVoices:false,ambientVoices:false,ambientSound:false}));});
 const url=process.env.MOTION_LAB_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href;
 await page.goto(url);await page.locator('#free-btn').click();await page.locator('#menu-btn').click();
 const saved=()=>page.evaluate(()=>{const s=SchoolGame.sim.state;return JSON.stringify([s.xp,s.grades,s.day,s.period,s.phase]);});
 const before=await saved();
 await page.getByRole('button',{name:'Laboratorium ruchu',exact:true}).click();
 const el=k=>page.locator('[data-ml="'+k+'"]'), choice=n=>page.locator('[data-choice="'+n+'"]');
 assert.equal(await el('velocity').textContent(),'−6 m/s');assert.equal(await el('prev').isDisabled(),true);
 await choice(-1).click();assert.match(await el('feedback').textContent(),/Jeszcze nie/);await choice(1).click();assert.match(await el('feedback').textContent(),/Trafione/);
 for(let i=0;i<3;i++)await el('next').click();assert.equal(await el('velocity').textContent(),'0 m/s');assert.equal(await el('position').textContent(),'−9 m');
 await el('slider').focus();await page.keyboard.press('End');assert.equal(await el('velocity').textContent(),'+4 m/s');assert.equal(await el('next').isDisabled(),true);
 await el('case').selectOption('1');await choice(-1).click();assert.equal(await el('slider').inputValue(),'0');await el('next').click();assert.equal(await el('velocity').textContent(),'−3 m/s');
 await el('case').selectOption('2');await choice(0).click();await el('slider').focus();await page.keyboard.press('End');assert.equal(await el('velocity').textContent(),'0 m/s');assert.equal(await el('position').textContent(),'+1 m');
 assert.ok(await page.locator('.motion-lab').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'lab overflow at '+width);
 await el('reset').click();assert.match(await el('clock').textContent(),/0 \/ 5/);await el('exit').click();
 await page.waitForFunction(()=>document.activeElement?.id==='journal-motion-lab');assert.equal(await saved(),before);
 await page.getByRole('button',{name:'Laboratorium ruchu',exact:true}).click();await page.keyboard.press('Escape');await page.locator('#lesson-modal').waitFor({state:'hidden'});
 assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS actual Chrome: three challenges, signed values, stop, replay, focus return, Escape, saves unchanged, widths 1080/320');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
