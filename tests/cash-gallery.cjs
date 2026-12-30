// The optional prop preview must never modify the live game actor.
// Run with --browser to exercise the actual WebGL/Canvas renderer and controls.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),{pathToFileURL}=require("node:url");
const dist=path.resolve(__dirname,"../dist"),script=fs.readFileSync(path.join(dist,"character-gallery.js"),"utf8");
class Element {
 constructor(tag="div"){this.tagName=tag.toUpperCase();this.handlers={};this.children=[];this.value="";this.open=false;this.textContent="";this.hidden=false;this.clientWidth=300;this.clientHeight=400;}
 addEventListener(type,fn){(this.handlers[type]??=[]).push(fn);}
 emit(type,e={}){for(const fn of this.handlers[type]||[])fn(e);}
 appendChild(child){this.children.push(child);child.parentElement=this;if(!this.value&&child.value)this.value=child.value;return child;}
 insertBefore(child,ref){this.children.splice(this.children.indexOf(ref),0,child);child.parentElement=this;return child;}
 replaceChildren(...cs){this.children=[];cs.forEach(c=>this.appendChild(c));}
 setAttribute(k,v){this[k]=String(v);}
 showModal(){this.open=true;}
 close(){this.open=false;this.emit("close");}
 remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this);}
 focus(){}
}
const ids={};for(const id of ["character-gallery-btn","character-gallery","gallery-person","gallery-angle","gallery-zoom","gallery-stage","gallery-role","gallery-error","gallery-close","gallery-reset","gallery-light","gallery-walk"])ids[id]=new Element();
ids["gallery-angle"].value="0";ids["gallery-zoom"].value="portrait";
const controls=new Element();for(const id of ["gallery-person","gallery-angle","gallery-zoom","gallery-light"]){const l=new Element("label");l.appendChild(ids[id]);controls.appendChild(l);}
const find=(root,predicate)=>predicate(root)?root:root.children.map(c=>find(c,predicate)).find(Boolean);
let now=100,pending=null,token=0,frames=[],motions=[],dispose=0;
const media=new Element();media.matches=false;
const actors=Object.freeze([{id:"a",name:"Awatar A",role:"Uczeń",fictional:true,x:2,z:5},{id:"b",name:"Bolek",role:"Fikcyjny awatar",fictional:true,fictionalCash:true,x:3,z:-2}].map(Object.freeze));
const initial=JSON.stringify(actors);
const document=new Element();document.createElement=tag=>new Element(tag);document.getElementById=id=>ids[id];
const window=new Element();window.matchMedia=()=>media;window.SchoolWorld={npcs:actors};window.SchoolRenderer={create(){return {setDaylight(){},resize(){},setReducedMotion(value){motions.push(value);},render(cam,p,t){frames.push({cam,p:p[0],t});},dispose(){dispose++;}};}};
vm.runInNewContext(script,{window,SchoolRenderer:window.SchoolRenderer,performance:{now:()=>now},document,requestAnimationFrame:fn=>{assert.equal(pending,null,"only one RAF may be pending");pending=fn;return ++token;},cancelAnimationFrame:()=>{pending=null;}});
const cash=find(controls,x=>x.id==="gallery-cash"),status=find(controls,x=>x.id==="gallery-cash-status"),snack=find(controls,x=>x.id==="gallery-snack"),select=ids["gallery-person"],zoom=ids["gallery-zoom"];
assert.ok(cash&&status&&snack);assert.equal(cash.parentElement.hidden,true);assert.equal(cash.disabled,true);
function tick(ms=100){assert.ok(pending);const fn=pending;pending=null;now+=ms;fn(now);return frames.at(-1);}
function active(){const out=tick();assert.equal(out.p.id,"b");assert.equal(out.p.fictionalCash,true);assert.equal(out.p.cashDemo,true);assert.ok(out.p.cashTime>0);assert.equal(out.p.snackDemo,false);assert.equal(out.p.walkBlend,0);assert.equal(motions.at(-1),false);return out;}
function idle(out){assert.equal(out.p.fictionalCash,false);assert.equal(out.p.cashDemo,false);assert.equal(out.p.cashTime,0);}
ids["character-gallery-btn"].emit("click");idle(tick());assert.equal(pending,null);
cash.emit("click");idle(tick());assert.equal(pending,null,"hidden control cannot enable feature");
select.value="1";select.emit("change");idle(tick());assert.equal(cash.parentElement.hidden,false);assert.equal(cash.disabled,false);
cash.emit("click");const start=active();assert.equal(cash["aria-pressed"],"true");assert.equal(zoom.value,"full");assert.ok(start.cam.z<-1.9);assert.ok(active().p.cashTime>start.p.cashTime);
document.hidden=true;document.emit("visibilitychange");assert.equal(pending,null);now+=20000;document.hidden=false;document.emit("visibilitychange");assert.ok(active().p.cashTime<1);
media.matches=true;media.emit("change");const still=tick();assert.equal(still.p.cashDemo,true);assert.equal(still.p.cashTime,0);assert.equal(motions.at(-1),true);assert.equal(pending,null);assert.match(status.textContent,/wstrzymana/);
media.matches=false;media.emit("change");active();
snack.emit("click");let frame=tick();idle(frame);assert.equal(frame.p.snackDemo,true);assert.equal(cash["aria-pressed"],"false");
cash.emit("click");active();assert.equal(snack["aria-pressed"],"false");
ids["gallery-walk"].emit("click");frame=tick();idle(frame);assert.equal(frame.p.walkBlend,.88);cash.emit("click");active();assert.equal(ids["gallery-walk"]["aria-pressed"],"false");
select.value="0";select.emit("change");idle(tick());assert.equal(pending,null);assert.equal(cash.parentElement.hidden,true);assert.equal(cash["aria-pressed"],"false");cash.emit("click");idle(tick());assert.equal(pending,null);
select.value="1";select.emit("change");idle(tick());cash.emit("click");active();cash.emit("click");idle(tick());assert.equal(pending,null);assert.equal(zoom.value,"snack","stopping restores previous camera");
cash.emit("click");active();ids["gallery-stage"].emit("keydown",{key:"Home",preventDefault(){}});idle(tick());assert.equal(zoom.value,"portrait");assert.equal(pending,null);cash.emit("click");active();
ids["gallery-close"].emit("click");assert.equal(pending,null);assert.equal(dispose,1);assert.equal(zoom.value,"portrait");ids["character-gallery-btn"].emit("click");idle(tick());assert.equal(pending,null);assert.equal(cash["aria-pressed"],"false");
window.emit("pagehide");assert.equal(dispose,2);assert.equal(JSON.stringify(actors),initial);
console.log("Cash gallery: scoped toggle, normal default, framing, independent animation clock, switching, reducing motion, reset, disposal and immutable game actor — pass.");

if(!process.argv.includes("--browser")) return;
const {chromium}=require("playwright"),url=pathToFileURL(path.join(dist,"index.html")).href;
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:["--enable-unsafe-swiftshader","--disable-dev-shm-usage"]});
 try {
  for(const [width,height,touch] of [[1280,800,false],[360,640,true]]){
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:"no-preference"});
   try{
    const page=await ctx.newPage(),errors=[];page.on("pageerror",error=>errors.push(String(error)));
    await page.route("**/character-gallery.js",r=>r.fulfill({contentType:"text/javascript",body:`
      window.__cashFrame=null; window.__cashFrames=0;
      const orig=window.SchoolRenderer;
      window.SchoolRenderer={...orig,create(canvas,...args){
       const result=orig.create(canvas,...args);
       if(canvas.parentElement?.id==="gallery-stage"){
        const draw=result.render.bind(result);
        return {...result,render(camera,people,time){
         const result=draw(camera,people,time),p=people[0];
         window.__cashFrames++;window.__cashFrame={cash:p.cashDemo,kind:p.fictionalCash,time:p.cashTime};
         return result;
        }};
       }
       return result;
      }};
      `+script}));
    await page.goto(url);await page.locator("#character-gallery-btn").click();
    await page.waitForFunction(()=>window.__cashFrame!==null);
    const button=page.locator("#gallery-cash"),actor=page.locator("#gallery-person"),frame=()=>page.evaluate(()=>window.__cashFrame);
    const available=await page.evaluate(()=>SchoolWorld.npcs.findIndex(x=>x.fictionalCash===true));assert.ok(available>=0);
    const other=await page.evaluate(()=>SchoolWorld.npcs.findIndex(x=>x.fictionalCash!==true));assert.ok(other>=0);
    await actor.selectOption(String(other));assert.equal(await button.isVisible(),false);
    await actor.selectOption(String(available));assert.equal(await button.isVisible(),true);assert.ok((await button.boundingBox()).height>=44);
    assert.equal(await button.getAttribute("aria-pressed"),"false");assert.equal((await frame()).cash,false);
    if(touch)await button.tap();else await button.click();
    await page.waitForFunction(()=>window.__cashFrame?.cash===true&&window.__cashFrame?.time>.4);
    assert.equal(await page.locator("#gallery-zoom").inputValue(),"full");
    assert.equal(await page.locator("#character-gallery").evaluate(x=>x.scrollWidth>x.clientWidth+1),false);
    await page.emulateMedia({reducedMotion:"reduce"});await page.waitForFunction(()=>window.__cashFrame?.cash===true&&window.__cashFrame?.time===0);
    await page.waitForTimeout(100);const count=await page.evaluate(()=>window.__cashFrames);await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>window.__cashFrames),count);
    await actor.selectOption(String(other));await page.waitForFunction(()=>window.__cashFrame?.cash===false);assert.equal(await button.isVisible(),false);assert.equal(await page.locator("#gallery-zoom").inputValue(),"portrait");
    await actor.selectOption(String(available));assert.equal(await button.getAttribute("aria-pressed"),"false");assert.equal(await page.locator("#gallery-error").isVisible(),false);assert.deepEqual(errors,[]);
    await page.locator("#gallery-close").click();assert.equal(await page.locator("#gallery-stage canvas").count(),0);
    console.log("Rendered cash gallery controls:",width+"x"+height,"OK");
   }finally{await ctx.close();}
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
