// Fast state-machine test, plus optional Chromium integration with --browser.
// No rendering dependencies are necessary for the ordinary node run.
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path"),{pathToFileURL}=require("node:url");
const dist=path.resolve(__dirname,"../dist"),script=fs.readFileSync(path.join(dist,"character-gallery.js"),"utf8");
class Element {
 constructor(tag="div"){this.tagName=tag.toUpperCase();this.handlers={};this.children=[];this.value="";this.open=false;this.textContent="";this.hidden=false;this.width=300;this.clientWidth=300;this.clientHeight=400;}
 addEventListener(type,fn){(this.handlers[type]??=[]).push(fn);}
 emit(type,e={}){for(const fn of this.handlers[type]||[])fn(e);}
 appendChild(child){this.children.push(child);child.parentElement=this;if(!this.value&&child.value)this.value=child.value;return child;}
 insertBefore(child,ref){this.children.splice(this.children.indexOf(ref),0,child);child.parentElement=this;return child;}
 replaceChildren(...cs){this.children=[];cs.forEach(c=>this.appendChild(c));}
 setAttribute(k,v){this[k]=String(v);}
 showModal(){this.open=true;}
 close(){this.open=false;this.emit("close");}
 remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this);this.removed=true;}
 focus(){this.focused=true;}
}
const ids={};for(const id of ["character-gallery-btn","character-gallery","gallery-person","gallery-angle","gallery-zoom","gallery-stage","gallery-role","gallery-error","gallery-close","gallery-reset","gallery-light","gallery-walk"])ids[id]=new Element();
ids["gallery-angle"].value="0";ids["gallery-zoom"].value="portrait";
const controls=new Element();for(const id of ["gallery-person","gallery-angle","gallery-zoom","gallery-light"]){const l=new Element("label");l.appendChild(ids[id]);controls.appendChild(l);}
const find=(root,predicate)=>predicate(root)?root:root.children.map(c=>find(c,predicate)).find(Boolean);
let now=100,pending=null,token=0,frames=[],motions=[],dispose=0,resize=0;
const media=new Element();media.matches=false;
const actors=Object.freeze([{id:"a",name:"Awatar A",role:"Uczeń",x:2,z:5},{id:"b",name:"Awatar B",role:"Nauczyciel",x:3,z:-2}].map(Object.freeze));
const initial=JSON.stringify(actors);
const document=new Element();document.createElement=tag=>new Element(tag);document.getElementById=id=>ids[id];
const window=new Element();window.matchMedia=()=>media;window.SchoolWorld={npcs:actors};window.SchoolRenderer={create(){return {setDaylight(){},resize(){resize++;},setReducedMotion(value){motions.push(value);},render(cam,p,t){frames.push({cam,p:p[0],t});},dispose(){dispose++;}};}};
vm.runInNewContext(script,{window,SchoolRenderer:window.SchoolRenderer,performance:{now:()=>now},document,requestAnimationFrame:fn=>{assert.equal(pending,null,"only one RAF may be pending");pending=fn;return ++token;},cancelAnimationFrame:()=>{pending=null;}});
const btn=find(controls,x=>x.id==="gallery-snack"),select=find(controls,x=>x.id==="gallery-snack-kind"),status=find(controls,x=>x.id==="gallery-snack-status");
assert.ok(btn&&select&&status);assert.equal(btn["aria-pressed"],"false");assert.equal(btn["aria-describedby"],"gallery-snack-status");assert.deepEqual(select.children.map(o=>o.value),["chips","fries","burger"]);
function render(ms){assert.ok(pending,"expected redraw");const fn=pending;pending=null;now+=ms;fn(now);return frames.at(-1);}
function sampleActive(kind){const frame=render(100);assert.equal(frame.p.snackDemo,true);assert.equal(frame.p.snackKind,kind);assert.ok(frame.p.snackTime>0);assert.equal(frame.p.walkBlend,0);assert.equal(motions.at(-1),false);return frame;}
ids["character-gallery-btn"].emit("click");assert.equal(render(1).p.snackDemo,false);assert.equal(pending,null,"idle gallery");
btn.emit("click");assert.equal(btn["aria-pressed"],"true");assert.equal(ids["gallery-zoom"].value,"snack");
const shot=sampleActive("chips");assert.ok(shot.cam.z<-.68&&shot.cam.y<1.6);assert.ok(render(90).p.snackTime>shot.p.snackTime);
for(const kind of ["fries","burger"]){select.value=kind;select.emit("change");assert.equal(sampleActive(kind).p.snackKind,kind);}
ids["gallery-person"].value="1";ids["gallery-person"].emit("change");assert.equal(sampleActive("burger").p.id,"b");
ids["gallery-walk"].emit("click");let walk=render(100);assert.equal(walk.p.snackDemo,false);assert.equal(walk.p.snackKind,null);assert.equal(walk.p.walkBlend,.88);assert.equal(btn["aria-pressed"],"false");
btn.emit("click");sampleActive("burger");assert.equal(ids["gallery-walk"]["aria-pressed"],"false");
let last=render(100);document.hidden=true;document.emit("visibilitychange");assert.equal(pending,null);now+=20000;document.hidden=false;document.emit("visibilitychange");let back=render(100);assert.ok(back.p.snackTime>=last.p.snackTime&&back.p.snackTime<last.p.snackTime+.2,"hidden tab pauses animation clock");
media.matches=true;media.emit("change");let still=render(1000);assert.equal(still.p.snackDemo,true);assert.equal(still.p.snackTime,0);assert.equal(motions.at(-1),true);assert.equal(pending,null);assert.match(status.textContent,/Statyczny/);
media.matches=false;media.emit("change");sampleActive("burger");
btn.emit("click");assert.equal(render(100).p.snackDemo,false);assert.equal(pending,null);
btn.emit("click");sampleActive("burger");ids["gallery-stage"].emit("keydown",{key:"Home",preventDefault(){}});assert.equal(render(100).p.snackDemo,false);assert.equal(select.value,"chips");assert.equal(ids["gallery-zoom"].value,"portrait");assert.equal(pending,null);
btn.emit("click");sampleActive("chips");ids["gallery-close"].emit("click");assert.equal(pending,null);assert.equal(dispose,1);assert.equal(ids["gallery-stage"].children.length,0);assert.equal(btn["aria-pressed"],"false");assert.equal(ids["character-gallery-btn"].focused,true);
ids["character-gallery-btn"].emit("click");assert.equal(render(2).p.snackDemo,false);btn.emit("click");sampleActive("chips");window.emit("pagehide");assert.equal(dispose,2);assert.equal(pending,null);assert.equal(ids["character-gallery"].open,false);assert.equal(JSON.stringify(actors),initial);
console.log("Snack gallery: options, framing, independent animation clock, switching, hiding, reduced motion, reset, disposal and immutable avatar data — pass.");

if(!process.argv.includes("--browser"))return;
const {chromium}=require("playwright");
const url=pathToFileURL(path.join(dist,"index.html")).href;
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:["--enable-unsafe-swiftshader","--disable-dev-shm-usage"]});
 try {
  for(const [width,height,touch] of [[1280,800,false],[360,640,true]]){
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:"no-preference"});
   try{
    const page=await ctx.newPage(),errors=[];
    page.on("pageerror",error=>errors.push(String(error)));
    // Observe the REAL renderer call, without replacing the renderer. The stage
    // still receives its actual 3D image and failures still propagate.
    await page.route("**/character-gallery.js",r=>r.fulfill({contentType:"text/javascript",body:`
      window.__snackRender=[];
      const orig=window.SchoolRenderer;
      window.SchoolRenderer={...orig,create(canvas,...args){
       const result=orig.create(canvas,...args);
       if(canvas.parentElement?.id==="gallery-stage"){
        const draw=result.render.bind(result);
        return {...result,render(camera,people,time){
         const result=draw(camera,people,time);
         const p=people[0];
         window.__snackRender.push({snack:p.snackDemo,kind:p.snackKind,time:p.snackTime,walk:p.walkBlend});
         if(window.__snackRender.length>120)window.__snackRender.shift();
         return result;
        }};
       }
       return result;
      }};
      `+script}));
    await page.goto(url);await page.locator("#character-gallery-btn").click();
    await page.waitForFunction(()=>window.__snackRender?.length>0);const button=page.locator("#gallery-snack"),choice=page.locator("#gallery-snack-kind");
    assert.equal(await button.getAttribute("aria-pressed"),"false");assert.equal(await page.locator("#character-gallery").evaluate(x=>x.scrollWidth>x.clientWidth+1),false);
    assert.ok((await button.boundingBox()).height>=44);assert.ok((await choice.boundingBox()).height>=44);
    const latest=await page.evaluate(()=>window.__snackRender.at(-1));assert.equal(latest.snack,false);
    await choice.selectOption("burger");if(touch)await button.tap();else await button.click();
    await page.waitForFunction(()=>window.__snackRender.at(-1)?.kind==="burger"&&window.__snackRender.at(-1)?.time>.02);
    assert.equal(await page.locator("#gallery-zoom").inputValue(),"snack");
    assert.equal(await button.getAttribute("aria-pressed"),"true");
    for(const kind of ["fries","chips"]){await choice.selectOption(kind);await page.waitForFunction(k=>window.__snackRender.at(-1)?.kind===k,kind);}
    await page.locator("#gallery-walk").click();await page.waitForFunction(()=>window.__snackRender.at(-1)?.walk===.88);
    assert.equal(await button.getAttribute("aria-pressed"),"false");
    await button.click();await page.emulateMedia({reducedMotion:"reduce"});
    await page.waitForFunction(()=>window.__snackRender.at(-1)?.snack&&window.__snackRender.at(-1)?.time===0);
    await page.waitForTimeout(100);const count=await page.evaluate(()=>window.__snackRender.length);
    await page.waitForTimeout(180);assert.equal(await page.evaluate(()=>window.__snackRender.length),count,"reduced animation must stop RAF");
    await page.getByRole("button",{name:"Przywróć ustawienia kamery"}).click();
    assert.equal(await button.getAttribute("aria-pressed"),"false");assert.equal(await page.locator("#gallery-zoom").inputValue(),"portrait");
    assert.equal(await page.locator("#gallery-error").isVisible(),false);assert.deepEqual(errors,[]);
    await page.locator("#gallery-close").click();assert.equal(await page.locator("#gallery-stage canvas").count(),0);
    await page.locator("#character-gallery-btn").click();assert.equal(await button.getAttribute("aria-pressed"),"false");
    await page.locator("#gallery-close").click();
    console.log("Rendered snack gallery controls:",width+"x"+height,"OK");
   }finally{await ctx.close();}
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
