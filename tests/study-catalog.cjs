"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const {pathToFileURL}=require("node:url");
const dist=path.resolve(__dirname,"../dist");
const controller=fs.readFileSync(path.join(dist,"ui-learning.js"),"utf8");
const index=fs.readFileSync(path.join(dist,"index.html"),"utf8");
assert(index.includes('id="study-start-btn"'));
assert(index.includes('href="projektant.html"'));
assert(controller.includes('if(activeLesson.quickPractice){finishStudyTopic();return;}'));
if(!process.argv.includes("--browser")){console.log("Study catalogue integration source checks passed.");process.exit(0);}
(async()=>{
 const {chromium}=require("playwright-core");
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||process.env.CHROMIUM_PATH||undefined,headless:true,args:["--no-sandbox","--disable-dev-shm-usage",...(process.env.QA_CANVAS==="1"?["--disable-webgl"]:["--use-angle=swiftshader","--enable-unsafe-swiftshader"])]});
 try{
 for(const viewport of [{width:1280,height:800},{width:375,height:720}]){
 const ctx=await browser.newContext({viewport});
 const p=await ctx.newPage(),errs=[];p.on("pageerror",e=>errs.push(e.message));
 await p.goto(pathToFileURL(path.join(dist,"index.html")).href);
 await p.waitForFunction(()=>window.SchoolGame?.debug);
 const snapshot=()=>p.evaluate(()=>JSON.stringify({progress:SchoolGame.sim.exportSave(),pose:SchoolGame.player.getPose(),disk:[localStorage.getItem("szkola-jutrzenka.sim.v2"),localStorage.getItem("jutrzenkaPose")]}));
 const before=await snapshot();
 await p.locator("#study-start-btn").click();
 await p.keyboard.press("Escape");assert(await p.locator("#start-screen").isVisible());assert.equal(await p.evaluate(()=>document.activeElement.id),"study-start-btn");
 await p.locator("#study-start-btn").click();
 assert.equal(await p.locator("#study-results button").count(),46);
 await p.locator("#study-subject").selectOption("math");
 assert((await p.locator("#study-results button").count())>0);
 await p.locator("#study-search").fill("ZZZZZZZ");assert.equal(await p.locator("#study-results button").count(),0);
 await p.getByRole("button",{name:"Wyczyść filtry",exact:true}).click();
 assert.equal(await p.locator("#study-results button").count(),46);

 await p.locator("#study-results button").first().click();
 await p.getByRole("button",{name:"Zacznij trening",exact:true}).click();
 let q=0;
 while(await p.locator("#answers").count()){
  q++;assert(q<30,"Quiz finished");
  await p.locator("#answers button").first().click();
  await p.locator("#answer-actions button").click();
 }
 assert(q>=3);assert.equal(await snapshot(),before);
 assert(await p.locator("#study-finish-actions").isVisible());
 await p.getByRole("button",{name:"Wróć do gry",exact:true}).click();
 await p.locator("#menu-btn").click();
 assert(await p.getByRole("heading",{name:"Szlak nauki"}).isVisible());
 assert.equal(await p.locator("#journal-trail + .subject-progress-grid article").count(),4);
 assert.equal(await p.locator("#trail-actions button").count()>=1,true);
 assert.deepEqual(errs,[]);
 await ctx.close();
 console.log("Catalog, quiz isolation, trail and modal tested:",viewport.width+"x"+viewport.height);
 }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
