'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 let chromium;try{({chromium}=require('playwright'));}catch(e){if(process.argv.includes('--require-browser'))throw e;console.log('SKIP Playwright not installed');return;}
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:980,height:740}}),errs=[];page.setDefaultTimeout(10000);page.on('pageerror',e=>errs.push(String(e)));
 await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);let frame,ts;window.requestAnimationFrame=cb=>cb.name==='loop'?(frame=cb,0):raf(cb);window.stepGame=(n=1)=>{ts??=performance.now();for(let i=0;i<n;i++){const f=frame;frame=null;if(f){ts+=300;f(ts);}}};HTMLMediaElement.prototype.play=function(){return Promise.resolve()};HTMLMediaElement.prototype.pause=function(){};localStorage.setItem('jutrzenkaOptions',JSON.stringify({quality:'eco',muted:true,npcVoices:false,ambientVoices:false,ambientSound:false}));});
 const url=process.env.ARENA_MODE_PAGE||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href;
 await page.goto(url);await page.locator('#free-btn').click();await page.evaluate(()=>window.stepGame(3));
 const status=()=>page.evaluate(()=>SchoolGame.renderer.getRenderStats().hallEventActive);
 assert.equal(await status(),false);
 await page.locator('#party-open').click({force:true});await page.getByRole('button',{name:'Idź na imprezę',exact:true}).click({force:true});
 await page.evaluate(()=>window.stepGame(5));assert.equal(await status(),true);
 await page.locator('#party-open').click({force:true});await page.getByRole('button',{name:'Pauza',exact:true}).click({force:true});
 await page.evaluate(()=>window.stepGame(5));assert.equal(await status(),false);
 assert.deepEqual(errs,[]);await page.close();
 console.log('PASS real start entrypoint + party controls: daily → deliberate event → daily; no page errors');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
