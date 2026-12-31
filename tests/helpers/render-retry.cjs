/** Run: CHROME_PATH=/path/to/chrome node tests/helpers/render-retry.cjs [standalone.html]
 * Real game entry and Canvas presentation. Only the deliberate renderer fault and
 * its timeout are synthetic: record requested delays, then release them by hand. */
"use strict";
const path=require("node:path"),assert=require("node:assert/strict"),{pathToFileURL}=require("node:url");
const {chromium}=require("playwright-core");
(async()=>{
 const file=path.resolve(process.argv[2]||path.join(__dirname,"../../dist/index.html"));
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:["--disable-webgl","--mute-audio"]});
 try{
  const ctx=await browser.newContext({viewport:{width:800,height:640},reducedMotion:"reduce",offline:true});
  const external=[],errors=[];await ctx.route(/^https?:\/\//,r=>{external.push(r.request().url());return r.abort();});
  const p=await ctx.newPage();p.on("pageerror",e=>errors.push(String(e)));
  p.on("console",m=>{if(m.type()==="error"&&!m.text().includes("synthetic: retry proof"))errors.push(m.text());});
  await p.goto(pathToFileURL(file).href);await p.waitForFunction(()=>window.SchoolGame?.renderer?.mode?.startsWith("Canvas"));
  await p.evaluate(()=>{
   const r=SchoolGame.renderer,render=r.renderFrame.bind(r),later=window.setTimeout.bind(window),clear=window.clearTimeout.bind(window);
   let recording=false,token=-1;
   const h=window.__retryProof={remaining:0,attempts:0,accepted:0,delays:[],pending:new Map()};
   r.renderFrame=(...args)=>{
    if(h.remaining>0){h.remaining--;h.attempts++;recording=true;queueMicrotask(()=>{recording=false;});throw Error("synthetic: retry proof");}
    const result=render(...args);if(result==="drawn")h.accepted++;return result;
   };
   window.setTimeout=(fn,ms,...args)=>{
    if(!recording)return later(fn,ms,...args);
    const id=token--;h.delays.push(ms);h.pending.set(id,()=>fn(...args));return id;
   };
   window.clearTimeout=id=>{if(id<0)h.pending.delete(id);else clear(id);};
  });
  await p.click("#free-btn");await p.waitForFunction(()=>__retryProof.accepted>0);
  for(const manual of ["resize","quality"]){
   await p.evaluate(()=>{const h=__retryProof;h.remaining=5;h.attempts=h.accepted=0;h.delays=[];});
   for(let i=1;i<=5;i++){
    await p.waitForFunction(i=>__retryProof.attempts===i,i);
    assert.equal(await p.evaluate(()=>document.querySelector("#render-status").hidden),false);
    assert.equal(await p.evaluate(()=>__retryProof.pending.size),i===5?0:1,"one pending retry at most; no timer after final attempt");
    if(i<5)await p.evaluate(()=>{const h=__retryProof,[[id,resume]]=h.pending;h.pending.delete(id);resume();});
   }
   assert.deepEqual(await p.evaluate(()=>__retryProof.delays),[1000,2000,4000,8000]);
   assert.match(await p.locator("#render-status").textContent(),/po czterech próbach/);
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))));
   assert.equal(await p.evaluate(()=>__retryProof.accepted),0,"the game didn't spin the renderer after exhausting retries");
   if(manual==="resize")await p.setViewportSize({width:820,height:650});
   else{
    await p.click("#menu-btn");await p.click("#tab-settings");
    await p.getByRole("combobox",{name:"Jakość grafiki",exact:true}).selectOption("eco");
   }
   await p.waitForFunction(()=>__retryProof.accepted>0&&document.querySelector("#render-status").hidden);
   if(manual==="quality")await p.click("#close-menu");
   await p.locator("#game").focus();const old=await p.evaluate(()=>SchoolGame.player.camera.z);
   await p.keyboard.down("w");try{await p.waitForFunction(z=>Math.abs(SchoolGame.player.camera.z-z)>.01,old,{timeout:3500});}finally{await p.keyboard.up("w");}
  }
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  console.log("PASS: actual game entry; two five-fault sequences, exact 1/2/4/8 s retry schedule, zero timers after cap, normal presentation + walking after resize and journal quality change, no network/errors other than expected injected faults.");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
