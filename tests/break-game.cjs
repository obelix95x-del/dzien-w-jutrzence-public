/* node tests/break-game.cjs [--browser] */
"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const dist=path.resolve(__dirname,"../dist"),api=require(path.join(dist,"break-game.js"));
const g=api.createGame(()=>0);let st=g.state();assert.equal(st.phase,"study");
assert.deepEqual(st.trail,[0,1,0]);st.trail[0]=99;assert.equal(g.state().trail[0],0);
assert.equal(g.step(0),"ignored");assert(!g.peek());assert(g.begin());assert(!g.begin());assert.equal(g.state().trail,null);
for(const invalid of [-1,4,0.5,"0",NaN,Infinity,null,{}])assert.equal(g.step(invalid),"ignored");
assert.equal(g.state().entered,0);assert.equal(g.step(0),"step");assert(g.peek());assert.equal(g.state().entered,0);assert(g.begin());
assert.equal(g.step(3),"retry");assert.equal(g.state().round,1);assert.equal(g.state().phase,"study");
for(let r=1;r<=3;r++){const {trail,length,round}=g.state();assert.equal(round,r);assert.equal(length,r+2);assert.equal(trail.length,length);assert(g.begin());
 for(const [i,id] of trail.entries())assert.equal(g.step(id),i<length-1?"step":r<3?"round":"finish");
}
assert.equal(g.state().phase,"done");assert.equal(g.step(1),"ignored");assert(!g.begin());assert(!g.peek());g.reset();assert.equal(g.state().phase,"study");assert.equal(g.state().round,1);
for(const p of [NaN,-1,0,.17,.5,.75,.99999,1,Infinity]){
 const k=api.createGame(()=>p);let old=[];
 for(let i=1;i<=3;i++){const arr=k.state().trail;assert(arr.every((n,j)=>Number.isInteger(n)&&n>=0&&n<4&&n!==arr[j-1]));assert.deepEqual(arr.slice(0,old.length),old);old=arr;k.begin();arr.forEach(k.step);}
}
console.log("Passed: three prefix-preserving rounds, actual solution, study/peek/retry/reset, invalid input, bounded RNG, completed state locked.");

// Exercise the live mount and actual simulator XP even on machines without Chromium.
function testMount(){
 const doc={createElement(tag){return new Node(tag);},activeElement:null};
 class Node {
   constructor(tag){Object.assign(this,{tag,children:[],dataset:{},events:new Map(),ownerDocument:doc,attrs:{},parentNode:null});}
   setAttribute(k,v){this.attrs[k]=v;}
   append(...kids){for(const k of kids){this.children.push(k);k.parentNode=this;}}
   replaceChildren(...kids){for(const k of this.children)k.parentNode=null;this.children=[];this.append(...kids);}
   remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null;}}
   focus(){doc.activeElement=this;}
   addEventListener(name,fn){this.events.set(name,fn);}
   removeEventListener(name,fn){if(this.events.get(name)===fn)this.events.delete(name);}
   click(){if(!this.disabled&&!this.hidden)this.events.get("click")?.();}
   all(){return [this,...this.children.flatMap(n=>n.all())];}
 }
 require(path.join(dist,"sim.js"));const sim=global.SchoolSim.create(null);
 const calls=[],credits=[],host=doc.createElement("main");
 const enter=()=>api.mount(host,{random:()=>0,onClose(){calls.push("exit");},onComplete(){calls.push("win");const r=sim.markActivity("playground");credits.push(r.xpEarned);return r;}});
 let widget=enter();
 const ix=i=>host.all().find(n=>n.dataset.shape===String(i));
 const txt=t=>host.all().find(n=>n.tag==="button"&&n.textContent===t);
 const keyboard=(key,extra={})=>{const e={key,preventDefault(){this.defaultPrevented=true;},stopPropagation(){},...extra};host.children[0].events.get("keydown")?.(e);return e;};
 function playRound(n){txt("Zakryj wzór i zagraj").click();assert.equal(doc.activeElement,ix(0));for(let i=0;i<n;i++)if(i%2)ix(1).click();else assert(keyboard("1").defaultPrevented);}
 const full=()=>[3,4,5].forEach(playRound);
 txt("Zakryj wzór i zagraj").click();assert(!keyboard("1",{repeat:true}).defaultPrevented);assert(!keyboard("1",{ctrlKey:true}).defaultPrevented);assert(!keyboard("6").defaultPrevented);
 ix(3).click();assert(host.all().some(n=>typeof n.textContent==="string"&&n.textContent.includes("Inny znak")));
 txt("Zakryj wzór i zagraj").click();keyboard("1");txt("Podejrzyj od początku").click();assert.equal(doc.activeElement,txt("Zakryj wzór i zagraj"));
 playRound(3);txt("Nowy szlak").click();full();assert.deepEqual(credits,[2]);txt("Nowy szlak").click();full();assert.deepEqual(credits,[2]);
 const staleReset=txt("Nowy szlak");txt("Wróć na dziedziniec").click();assert.equal(host.children.length,0);staleReset.click();widget.destroy();
 widget=enter();full();assert.deepEqual(credits,[2,0]);assert.deepEqual(calls,["win","exit","win"]);assert.equal(sim.state.grades.length,0);assert.equal(sim.state.xp,2);widget.destroy();
 console.log("Passed live component: reset/peek/error/success/cleanup, keyboard and buttons, no repeat award, actual simulator +2 then +0, no grade changes.");
}
testMount();

async function browser(){
 const {chromium}=require("playwright-core"),opts={headless:true,args:["--no-sandbox"]};
 if(process.env.CHROME_PATH||process.env.CHROMIUM_PATH)opts.executablePath=process.env.CHROME_PATH||process.env.CHROMIUM_PATH;else if(fs.existsSync("/usr/lib/chromium/chromium"))opts.executablePath="/usr/lib/chromium/chromium";
 const b=await chromium.launch(opts);try{
 const page=await b.newPage({viewport:{width:360,height:720},reducedMotion:"reduce"}),errs=[];page.on("pageerror",e=>errs.push(String(e)));
 await page.setContent('<html lang="pl"><meta name="viewport" content="width=device-width,initial-scale=1"><main style="width:100%;margin:0" id="host"></main></html>');
 for(const file of ["style.css","break-game.css"])await page.addStyleTag({path:path.join(dist,file)});
 for(const file of ["faculty.js","world.js","lessons.js","sim-domain.js","sim-codec.js","sim-storage.js","sim-selectors.js","sim.js","break-game.js"])await page.addScriptTag({path:path.join(dist,file)});
 await page.evaluate(()=>{
   const values=new Map();window.sim=SchoolSim.create({getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)});
   window.info={rewards:[],calls:0,closes:0};window.mountEcho=()=>{window.apiEcho=SchoolBreakGame.mount(document.querySelector("#host"),{random:()=>0,onClose(){info.closes++;},onComplete(){info.calls++;const r=sim.markActivity("playground");info.rewards.push(r.xpEarned);return r;}});};mountEcho();
 });
 const start=page.getByRole("button",{name:"Zakryj wzór i zagraj"}),next=page.getByRole("button",{name:"Nowy szlak"}),look=page.getByRole("button",{name:"Podejrzyj od początku"});
 const board=page.locator(".break-echo-marks"),status=page.getByRole("status");
 assert.equal(await start.evaluate(e=>document.activeElement===e),true);
 await start.press("Enter");let key=page.getByRole("button",{name:"Koło 1"});assert(await key.evaluate(e=>document.activeElement===e));
 await page.keyboard.press("Control+1");await page.keyboard.press("5");await key.dispatchEvent("keydown",{key:"1",repeat:true});assert.equal(await board.locator(".passed").count(),0);
 await page.keyboard.press("1");assert.equal(await board.locator(".passed").count(),1);await look.click();assert.equal(await board.locator(".passed").count(),0);
 await start.click();await page.getByRole("button",{name:"Romb 4"}).click();assert.match(await status.textContent(),/Inny znak/);
 async function completeRound(length){await start.click();for(let i=0;i<length;i++){
   if(i%2)await page.getByRole("button",{name:"Trójkąt 2"}).click();else await page.keyboard.press("1");
 }}
 await completeRound(3);await next.click();assert.match(await page.locator(".break-echo-round").textContent(),/1 \/ 3/);
 await completeRound(3);await completeRound(4);await completeRound(5);assert.match(await status.textContent(),/Udało się/);
 assert.equal(await page.locator(".break-echo").evaluate(e=>e.scrollWidth<=e.clientWidth),true);
 await page.keyboard.press("1");await next.click();await completeRound(3);await completeRound(4);await completeRound(5);
 assert.equal(await page.evaluate(()=>info.calls),1);
 await page.evaluate(()=>{window.stale=document.querySelector(".break-echo-key");});await page.getByRole("button",{name:"Wróć na dziedziniec"}).click();assert.equal(await page.locator(".break-echo").count(),0);
 await page.evaluate(()=>{stale.click();apiEcho.destroy();mountEcho();});await completeRound(3);await completeRound(4);await completeRound(5);
 assert.deepEqual(await page.evaluate(()=>info),{calls:2,rewards:[2,0],closes:1});assert.deepEqual(errs,[]);
 console.log("Passed Chromium: scoped keyboard, click/Enter, modified/held/invalid keys, wrong/retry/peek, reset, full 3 rounds, replay/remount/destroy, real simulator XP +2 then +0, no 360px overflow.");
 }finally{await b.close();}
}
if(process.argv.includes("--browser"))browser().catch(e=>{console.error(e);process.exitCode=1;});
