/* Studio interaction regression: deterministic fake DOM and a one-shot RAF scheduler,
 * precisely matching the renderer interface without requiring an active GPU. */
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
class Element{
 constructor(){this.handlers={};this.children=[];this.value="";this.open=false;this.hidden=false;this.textContent="";this.captured=new Set();}
 addEventListener(event,fn){(this.handlers[event]??=[]).push(fn)}
 emit(event,args={}){for(const fn of this.handlers[event]||[])fn(args)}
 appendChild(child){this.children.push(child);child.parentElement=this;if(!this.value)this.value=child.value}
 replaceChildren(...cs){this.children=[];for(const child of cs)this.appendChild(child);}
 setAttribute(key,v){this[key]=v}
 showModal(){this.open=true}
 close(){this.open=false;this.emit("close")}
 remove(){this.removed=true}
 focus(){this.focused=true}
 setPointerCapture(id){this.captured.add(id)}
 hasPointerCapture(id){return this.captured.has(id)}
 releasePointerCapture(id){this.captured.delete(id)}
}
const files=fs.readFileSync(path.resolve(__dirname,"../dist/character-gallery.js"),"utf8");
const ids={};for(const id of ["character-gallery-btn","character-gallery","gallery-person","gallery-angle","gallery-zoom","gallery-stage","gallery-role","gallery-error","gallery-close","gallery-reset","gallery-light","gallery-walk"])ids[id]=new Element();
ids["gallery-angle"].value="0";ids["gallery-zoom"].value="portrait";ids["gallery-light"].value="10:30";
const controls=new Element(),zoomLabel=new Element();
controls.appendChild(zoomLabel);zoomLabel.appendChild(ids["gallery-zoom"]);
const stage=ids["gallery-stage"];stage.clientWidth=300;stage.clientHeight=400;
const document=new Element();document.getElementById=id=>ids[id];document.createElement=()=>new Element();
const window=new Element(),media={matches:false};window.matchMedia=()=>media;
const actors=[{id:"fiction-one",name:"Postać A",role:"Nauczyciel",x:9,z:8},{id:"fiction-two",name:"Postać B",role:"Uczeń",x:3,z:-2}];
window.SchoolWorld={npcs:actors};
window.SchoolCharacterProfiles={get:p=>({height:p.id==="fiction-two"?1.5:1.72,build:1})};
let now=0,callbacks=new Map(),sequence=0,latest,disposeCount=0,observed=0,disconnected=0,resizeCount=0,failRender=false;
class ResizeObserver{
 constructor(cb){this.cb=cb;latest=this}
 observe(node){assert.equal(node,stage);observed++}
 disconnect(){disconnected++}
}
const frames=[],lights=[],quality=[],reduced=[],instances=[];
const rendererFactory={create(canvas,preview){
 assert.equal(preview.rooms.length,0);assert(preview.npcs.every(p=>p.galleryPreview&&p.x===0&&p.z===0));
 const out={mode:"Test",canvas,render(camera,people){if(failRender)throw Error("GPU");frames.push({camera,people});},
  resize(){resizeCount++},setQuality(q){quality.push(q)},setDaylight(v){lights.push(v)},setReducedMotion(on){reduced.push(on)},
  dispose(){disposeCount++;},};instances.push(out);return out;
}};
window.SchoolRenderer=rendererFactory;
vm.runInNewContext(files,{window,document,SchoolRenderer:rendererFactory,ResizeObserver,performance:{now:()=>now},requestAnimationFrame:cb=>{callbacks.set(++sequence,cb);return sequence;},cancelAnimationFrame:id=>callbacks.delete(id)});
const tick=(ms=16)=>{now+=ms;const queue=[...callbacks];callbacks.clear();for(const [,cb] of queue)cb(now);};
const settle=()=>{for(let i=0;i<60&&callbacks.size;i++)tick();assert.equal(callbacks.size,0,"static frame should go to sleep");};
const delta=()=>((frames.at(-1).people[0].yaw-Math.PI)*180/Math.PI+540)%360-180;
const button=ids["character-gallery-btn"],dialog=ids["character-gallery"],angle=ids["gallery-angle"];
assert.equal(stage.tabIndex,0);
button.emit("click");tick();assert.equal(frames.length,1);assert.equal(callbacks.size,0);tick();assert.equal(frames.length,1);
assert.equal(observed,1);assert.equal(resizeCount,1);assert.equal(quality.at(-1),"high");
const initialDistance=frames.at(-1).camera.z;
// These controls must be addressed by identity, not sibling order. The
// gallery also includes optional pose/prop controls and may reorder them.
const controlById=(node,id)=>node.id===id?node:node.children.map(child=>controlById(child,id)).find(Boolean);
const precision=controlById(controls,"gallery-precision"),qualityPicker=controlById(controls,"gallery-quality"),reset=controlById(controls,"gallery-reset-view");
assert.ok(precision&&qualityPicker&&reset);
precision.value="125";precision.emit("input");tick();
assert(frames.at(-1).camera.z<initialDistance*.8&&frames.at(-1).camera.z>initialDistance);
settle();assert(Math.abs(frames.at(-1).camera.z-initialDistance*.8)<1e-8);
let prevented=0;stage.emit("wheel",{ctrlKey:true,deltaY:-300,preventDefault:()=>prevented++});assert.equal(callbacks.size,0);
stage.emit("wheel",{deltaY:-300,preventDefault:()=>prevented++});assert.equal(prevented,1);settle();assert.equal(precision.value,"130");
stage.emit("pointerdown",{pointerId:1,button:0,clientX:0});assert(stage.hasPointerCapture(1));
stage.emit("pointerdown",{pointerId:2,button:0,clientX:100});assert(!stage.hasPointerCapture(2));
stage.emit("pointermove",{pointerId:2,clientX:300});assert.equal(angle.value,"0");
stage.emit("pointermove",{pointerId:1,clientX:100});tick();
assert.equal(angle.value,"80");assert(delta()>0&&delta()<80);
stage.emit("pointerup",{pointerId:1});assert(!stage.hasPointerCapture(1));
settle();assert(Math.abs(delta()-80)<1e-8);
// Crossing the +/-180 angle seam takes the short route, not a spin backwards.
angle.value="175";angle.emit("input");tick();
stage.emit("pointerdown",{pointerId:3,button:0,clientX:10});
stage.emit("pointermove",{pointerId:3,clientX:35});tick();
assert.equal(angle.value,"-165");assert(delta()>175||delta()<-165);
stage.emit("pointercancel",{pointerId:3});settle();assert(Math.abs(delta()+165)<1e-8);
media.matches=true;stage.emit("keydown",{key:"ArrowRight",preventDefault:()=>prevented++});tick();
assert(Math.abs(delta()+150)<1e-8&&callbacks.size===0);
media.matches=false;qualityPicker.value="eco";qualityPicker.emit("change");tick();assert.equal(quality.at(-1),"eco");
ids["gallery-light"].value="16:00";ids["gallery-light"].emit("change");tick();assert.equal(lights.at(-1),"16:00");
ids["gallery-walk"].emit("click");tick(40);assert(frames.at(-1).people[0].walkPhase>0);assert(callbacks.size);
document.hidden=true;document.emit("visibilitychange");assert.equal(callbacks.size,0);const hiddenFrames=frames.length;tick(500);assert.equal(frames.length,hiddenFrames);
document.hidden=false;document.emit("visibilitychange");tick(40);assert(callbacks.size);
reset.emit("click");tick();assert.equal(callbacks.size,0);assert.equal(precision.value,"100");assert.equal(angle.value,"0");
assert.equal(lights.at(-1),"10:30");assert.equal(reduced.at(-1),true);
assert.equal(frames.at(-1).people[0].walkBlend,0);
const before=frames.length;latest.cb();tick();assert.equal(frames.length,before+1);
instances.at(-1).canvas.emit("webglcontextrestored");tick();assert.equal(frames.length,before+2);
ids["gallery-close"].emit("click");assert.equal(disposeCount,1);assert.equal(disconnected,1);assert(!callbacks.size);assert(button.focused);
button.emit("click");tick();assert.equal(quality.at(-1),"eco");assert.equal(instances.length,2);
failRender=true;ids["gallery-angle"].value="10";ids["gallery-angle"].emit("input");tick();assert.equal(disposeCount,2);assert(!ids["gallery-error"].hidden&&!callbacks.size);assert.equal(disconnected,2);
failRender=false;dialog.close();assert.equal(disposeCount,2);button.emit("click");tick();
window.emit("pagehide");assert.equal(disposeCount,3);assert.equal(disconnected,3);assert(!dialog.open&&!callbacks.size);
assert.deepEqual(actors.map(({x,z})=>[x,z]),[[9,8],[3,-2]]);
console.log("Gallery comfort: demand rendering, drag interpolation & wrap, bounded wheel/slider zoom, accessible keyboard/reset, quality, visibility/context recovery, resource cleanup — pass.");
