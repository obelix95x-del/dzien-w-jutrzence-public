'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
class Element{
 constructor(){this.handlers={};this.children=[];this.value='';this.open=false;this.hidden=false;this.textContent='';}
 addEventListener(k,f){(this.handlers[k]??=[]).push(f);}
 emit(k,e={}){for(const f of this.handlers[k]||[])f(e);}
 appendChild(c){this.children.push(c);if(!this.value)this.value=c.value;}
 replaceChildren(...cs){this.children=cs;}setAttribute(k,v){this[k]=v;}
 showModal(){this.open=true;}close(){this.open=false;this.emit('close');}
 remove(){this.removed=true;}focus(){}
}
const ids={};for(const id of ['character-gallery-btn','character-gallery','gallery-person','gallery-angle','gallery-zoom','gallery-stage','gallery-role','gallery-error','gallery-close','gallery-reset','gallery-light','gallery-walk'])ids[id]=new Element();
ids['gallery-angle'].value='0';ids['gallery-zoom'].value='full';
let frame=null,serial=0,outcome='deferred',frames=[],disposed=0;
const actors=[{id:'one',name:'A',kind:'teacher'},{id:'two',name:'B'}];
const window={SchoolWorld:{npcs:actors},SchoolRenderer:{create(){return {setQuality(){},setDaylight(){},setReducedMotion(){},resize(){},
 renderFrame(cam,p,t){frames.push({cam,p,t});return outcome;},dispose(){disposed++;}}}},addEventListener(){}};
vm.runInNewContext(fs.readFileSync(require.resolve('../dist/character-gallery.js'),'utf8'),{window,SchoolRenderer:window.SchoolRenderer,performance:{now:()=>200},
 document:{getElementById:id=>ids[id],createElement:()=>new Element()},
 requestAnimationFrame:f=>{assert.equal(frame,null,'duplicate RAF');frame=f;return ++serial;},cancelAnimationFrame:()=>{frame=null;}});
const tick=t=>{assert(frame);const f=frame;frame=null;f(t);};
ids['character-gallery-btn'].emit('click');tick(120);assert(frame,'deferred still must be retried');
ids['gallery-person'].value='1';ids['gallery-person'].emit('change');ids['gallery-angle'].value='90';ids['gallery-angle'].emit('input');
outcome='drawn';tick(140);assert.equal(frames.at(-1).p[0].id,'two');assert.equal(frames.at(-1).p[0].yaw,Math.PI*1.5);assert(!frame,'stationary accepted gallery should sleep');
outcome='unavailable';ids['gallery-reset'].emit('click');tick(160);assert(!frame,'lost context must not spin stationary RAF');
ids['gallery-angle'].value='45';ids['gallery-angle'].emit('input');assert(!frame,'controls while lost must only mark dirty');
outcome='drawn';const canvas=ids['gallery-stage'].children[0];canvas.emit('webglcontextrestored');tick(180);assert.equal(frames.at(-1).p[0].yaw,Math.PI*1.25);assert(!frame);
outcome='deferred';ids['gallery-reset'].emit('click');tick(200);assert(frame);ids['gallery-close'].emit('click');assert(!frame);assert.equal(disposed,1);
console.log('Gallery coalesces edits, retries a deferred still, sleeps on lost context, resumes on restoration and cancels on close.');
