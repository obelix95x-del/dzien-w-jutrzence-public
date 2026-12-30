'use strict';
// The studio draws once when static, once for coalesced edits, and only loops
// for explicit walk animation. This also covers bfcache and a hidden tab.
const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const path=require('node:path');
class Target{
 constructor(){this.listeners={};this.hidden=false;this.value='0';this.open=false;}
 addEventListener(name,fn){(this.listeners[name]??=[]).push(fn);}
 emit(name,event={}){for(const fn of this.listeners[name]||[])fn(event);}
 appendChild(){} replaceChildren(){} setAttribute(){} focus(){} remove(){}
 showModal(){this.open=true;} close(){this.open=false;this.emit('close');}
}
const ids=new Map(),d=new Target(),w=new Target(),callbacks=new Map();let count=0,time=100,creates=0,disposes=0;
d.getElementById=id=>{if(!ids.has(id))ids.set(id,new Target());return ids.get(id);};d.createElement=()=>new Target();
const pupil={id:'pupil',role:'Gość',x:3,z:-2};
w.SchoolWorld={npcs:[pupil]};let frames=0,lastActor;
w.SchoolRenderer={create:(c,scene)=>{
 creates++;assert(scene.boxes.every(b=>b.w>0&&b.d>0&&b.h>0));
 return {render:(_,people)=>{frames++;lastActor=people[0]},resize(){},dispose(){disposes++;}};
}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/character-gallery.js'),'utf8'),{
 document:d,window:w,SchoolRenderer:w.SchoolRenderer,performance:{now:()=>time},
 requestAnimationFrame:cb=>{callbacks.set(++count,cb);return count;},cancelAnimationFrame:id=>callbacks.delete(id)
});
const flush=()=>{time+=100;const ready=[...callbacks.values()];callbacks.clear();ready.forEach(cb=>cb(time));};
const emit=(id,ev)=>ids.get(id).emit(ev);
emit('character-gallery-btn','click');flush();
assert.equal(frames,1);assert.equal(callbacks.size,0,'idle studio must sleep');
for(let i=0;i<30;i++)emit('gallery-angle','input');
assert.equal(callbacks.size,1);flush();assert.equal(frames,2);assert.equal(callbacks.size,0);
emit('gallery-walk','click');flush();assert(lastActor.walkBlend>0);assert.equal(callbacks.size,1);
d.hidden=true;d.emit('visibilitychange');flush();assert.equal(frames,3);assert.equal(callbacks.size,0);
d.hidden=false;d.emit('visibilitychange');flush();assert.equal(frames,4);assert.equal(callbacks.size,1);
emit('gallery-walk','click');flush();assert.equal(lastActor.walkBlend,0);assert.equal(callbacks.size,0);
w.emit('pagehide',{persisted:true});assert.equal(disposes,1);
w.emit('pageshow',{persisted:true});assert.equal(creates,2);flush();assert.equal(frames,6);assert.equal(callbacks.size,0);
emit('gallery-close','click');w.emit('pageshow',{persisted:true});assert.equal(disposes,2);assert.equal(creates,2);
assert.equal(pupil.x,3);assert.equal(pupil.z,-2);
console.log('Studio: idle frame budget, edit batching, explicit walk, visibility and bfcache lifecycle pass.');
