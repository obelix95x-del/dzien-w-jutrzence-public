'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
class Element{
 constructor(){this.handlers={};this.children=[];this.value='';this.open=false;this.hidden=false;this.textContent='';this.captured=new Set();this.parent=null;}
 addEventListener(k,f){(this.handlers[k]??=[]).push(f);}
 emit(k,e={}){for(const f of this.handlers[k]||[])f(e);}
 appendChild(c){this.children.push(c);c.parent=this;if(!this.value)this.value=c.value;}
 setAttribute(k,v){this[k]=String(v);}
 contains(x){return this===x||this.children.some(c=>c.contains(x));}
 showModal(){this.open=true;}
 close(){this.open=false;this.emit('close');}
 remove(){if(this.parent){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null;}}
 focus(){this.focused=true;}
 setPointerCapture(id){this.captured.add(id);}
 hasPointerCapture(id){return this.captured.has(id);}
 releasePointerCapture(id){this.captured.delete(id);this.emit('lostpointercapture',{pointerId:id});}
}
const ids={};for(const id of ['character-gallery-btn','character-gallery','gallery-person','gallery-angle','gallery-angle-value','gallery-zoom','gallery-stage','gallery-role','gallery-error','gallery-close','gallery-reset','gallery-light','gallery-walk'])ids[id]=new Element();
const elem=id=>ids[id],angle=elem('gallery-angle'),angleValue=elem('gallery-angle-value'),stage=elem('gallery-stage'),error=elem('gallery-error'),walk=elem('gallery-walk'),trigger=elem('character-gallery-btn');
angle.value='20';elem('gallery-zoom').value='full';elem('gallery-light').value='10:30';stage.appendChild(error);error.hidden=true;
const document=new Element();document.hidden=false;document.getElementById=elem;document.createElement=()=>new Element();
const window=new Element();window.SchoolWorld={npcs:[{id:'one',name:'A',kind:'teacher'}]};
let now=1000,raf=null,serial=0,outcome='drawn',created=0,disposed=0,frames=[],motions=[];
window.SchoolRenderer={create(){created++;return {setQuality(){},setDaylight(){},setReducedMotion(value){motions.push(value);},resize(){},renderFrame(cam,p,t){frames.push({cam,p,t});return outcome;},dispose(){disposed++;}}}};
vm.runInNewContext(fs.readFileSync(require.resolve('../dist/character-gallery.js'),'utf8'),{document,window,SchoolRenderer:window.SchoolRenderer,performance:{now:()=>now},
 requestAnimationFrame:f=>{assert.equal(raf,null,'duplicate RAF');raf=f;return ++serial;},cancelAnimationFrame:()=>{raf=null;}});
const tick=(time,rafTime=time)=>{now=time;assert(raf,'expected requested frame');const f=raf;raf=null;f(rafTime);};
const expectAngle=value=>{assert.equal(Number(angle.value),value);assert.equal(angleValue.textContent,value+'°');assert.equal(angle['aria-valuetext'],value+' stopni');};
const pointer=(kind,pointerId,clientX,clientY,extra={})=>stage.emit(kind,{pointerId,clientX,clientY,button:0,pointerType:'touch',isPrimary:true,target:stage,...extra});
trigger.emit('click');assert.equal(stage.children.length,2);assert.equal(stage.children[0],error);expectAngle(20);assert.equal(motions.at(-1),true,'still preview uses reduced motion');tick(1000);assert.equal(raf,null);
angle.value='-45';angle.emit('input');expectAngle(-45);tick(1010);
elem('gallery-reset').emit('click');expectAngle(0);tick(1020);
// Touch slop and vertical scroll intent never rotate the model. A subsequent
// deliberate horizontal gesture remains available after capture is released.
pointer('pointerdown',1,20,20);pointer('pointermove',1,23,23);expectAngle(0);assert.equal(raf,null);
pointer('pointermove',1,32,55);assert.equal(stage.hasPointerCapture(1),false);pointer('pointermove',1,120,56);expectAngle(0);
pointer('pointerdown',2,20,20);pointer('pointerdown',3,20,20,{isPrimary:false});pointer('pointermove',3,200,20,{isPrimary:false});expectAngle(0);
pointer('pointermove',2,120,24);expectAngle(80);assert.equal(stage.hasPointerCapture(2),true);tick(1030);
pointer('pointercancel',2,120,24);stage.releasePointerCapture(2);pointer('pointermove',2,200,24);expectAngle(80);
pointer('pointerdown',4,20,20,{target:error});assert.equal(stage.hasPointerCapture(4),false);
pointer('pointerdown',5,20,20);assert.equal(stage.hasPointerCapture(5),true);document.hidden=true;document.emit('visibilitychange');assert.equal(stage.hasPointerCapture(5),false);assert.equal(raf,null);
now=2030;document.hidden=false;document.emit('visibilitychange');tick(2030);expectAngle(80);
// Actual clock values in synthetic RAF: no hidden/context-lost wall-time
// catch-up in either the requested walk phase or renderer animation time.
walk.emit('click');assert.equal(walk['aria-pressed'],'true');assert.equal(motions.at(-1),false);tick(2130);
const beforeHidden=frames.at(-1);assert(Math.abs(beforeHidden.p[0].walkPhase-.6)<1e-8);
now=2130;document.hidden=true;document.emit('visibilitychange');assert.equal(raf,null);
now=72130;document.hidden=false;document.emit('visibilitychange');tick(72130);
const resumed=frames.at(-1);assert.equal(resumed.p[0].walkPhase,beforeHidden.p[0].walkPhase);assert.equal(resumed.t,beforeHidden.t);assert.equal(walk['aria-pressed'],'true');
tick(72230);assert(Math.abs(frames.at(-1).p[0].walkPhase-1.2)<1e-8);
const beforeLoss=frames.at(-1),canvas=stage.children[1];canvas.emit('webglcontextlost');assert(error.hidden===false);assert.equal(raf,null);
now=82230;document.hidden=true;document.emit('visibilitychange');canvas.emit('webglcontextrestored');assert.equal(raf,null,'restored context in hidden page does not schedule');
// Restoration callback samples performance.now(); the next RAF can carry an
// earlier shared document-frame timestamp (observed browser clock regression).
now=92230;document.hidden=false;document.emit('visibilitychange');tick(92231,92229.5);assert(error.hidden);assert.equal(frames.at(-1).p[0].walkPhase,beforeLoss.p[0].walkPhase);assert.equal(frames.at(-1).t,beforeLoss.t);
// A renderer-reported unavailable frame (rather than a DOM loss event) also
// sleeps, keeps its adjacent status notice, and resumes without catch-up.
outcome='unavailable';tick(92330);assert(!raf);assert(!error.hidden);const beforeUnavailable=frames.at(-1);
now=102330;outcome='drawn';canvas.emit('webglcontextrestored');tick(102330);assert(error.hidden);assert.equal(frames.at(-1).t,beforeUnavailable.t);assert.equal(frames.at(-1).p[0].walkPhase,beforeUnavailable.p[0].walkPhase);
walk.emit('click');assert.equal(walk['aria-pressed'],'false');assert.equal(motions.at(-1),true);tick(102340);assert.equal(frames.at(-1).p[0].walkBlend,0);assert.equal(raf,null);
// Reopening and BFCache restoration preserve only a usable notice and one
// canvas; no old walk, pointer capture, or queued frame can leak through.
elem('gallery-close').emit('click');assert.equal(disposed,1);assert(trigger.focused);assert.deepEqual(stage.children,[error]);assert.equal(raf,null);
trigger.emit('click');assert.equal(created,2);tick(102350);assert.equal(stage.children.length,2);walk.emit('click');tick(102450);window.emit('pagehide',{persisted:true});assert.equal(disposed,2);assert.deepEqual(stage.children,[error]);assert.equal(raf,null);assert.equal(walk['aria-pressed'],'false');
now=202450;window.emit('pageshow',{persisted:true});assert.equal(created,3);tick(202450);assert.equal(stage.children.length,2);assert.equal(frames.at(-1).p[0].walkBlend,0);assert.equal(raf,null);
// A user action can land between the compositor's frame stamp and our RAF
// callback. The first accepted walk pose and its published presentation time
// must share a start epoch, including across a real context outage.
now=202500;walk.emit('click');tick(202501,202497.75);
const inputEpoch=frames.at(-1);assert.equal(inputEpoch.p[0].walkPhase,0);
const reCanvas=stage.children[1];reCanvas.emit('webglcontextlost');now+=2000;reCanvas.emit('webglcontextrestored');tick(204505,204502);
const recoveredInput=frames.at(-1);
assert(Math.abs((recoveredInput.p[0].walkPhase-inputEpoch.p[0].walkPhase)/6-(recoveredInput.t-inputEpoch.t))<1e-10,'walk start on stale RAF diverges from renderer clock after restore');
walk.emit('click');tick(204600);assert.equal(raf,null);
const html=fs.readFileSync(require.resolve('../dist/index.html'),'utf8'),css=fs.readFileSync(require.resolve('../dist/style.css'),'utf8');
assert.match(html,/<div id="gallery-stage"[^>]*><p id="gallery-error" role="status" hidden><\/p><\/div>/);
assert.match(html,/id="gallery-angle-value" aria-hidden="true">20°/);assert.match(html,/id="gallery-angle"[^>]*aria-valuetext="20 stopni"/);
assert.match(css,/\.gallery-controls input\[type=range\]\{[^}]*min-height:44px/);assert.match(css,/\.gallery-controls select\{[^}]*min-height:44px/);assert.match(css,/\.gallery-stage\{touch-action:pan-y pinch-zoom/);
console.log('Gallery synthetic units: degrees/accessibility, 44px declared targets, intent/capture, hidden and context-loss active clock, adjacent notice, close/BFCache PASS (actual geometry/gesture proof pending).');
