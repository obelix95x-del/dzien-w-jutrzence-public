const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
class Element{
 constructor(){this.handlers={};this.children=[];this.value="";this.open=false;this.hidden=false;this.textContent="";}
 addEventListener(k,f){(this.handlers[k]??=[]).push(f)}
 emit(k,e={}){for(const f of this.handlers[k]||[])f(e)}
 appendChild(c){this.children.push(c);if(!this.value)this.value=c.value}
 replaceChildren(...cs){this.children=cs}
 setAttribute(k,v){this[k]=v}
 showModal(){this.open=true}
 close(){this.open=false;this.emit("close")}
 remove(){this.removed=true}
 focus(){this.focused=true}
}
const ids={};for(const id of ["character-gallery-btn","character-gallery","gallery-person","gallery-angle","gallery-zoom","gallery-stage","gallery-role","gallery-error","gallery-close","gallery-reset","gallery-light","gallery-walk"])ids[id]=new Element();
ids["gallery-angle"].value="0";ids["gallery-zoom"].value="full";
let rendererCount=0,disposed=0,frames=[],resizes=0,callback,token=0,lights=[],motions=[],qualities=[];
const actors=[{id:"one",name:"Osoba A",role:"Nauczyciel",x:6,z:10,y:2,kind:"teacher"},{id:"two",name:"Osoba B",role:"Uczeń",x:3,z:-2}];
const window={SchoolWorld:{npcs:actors},SchoolRenderer:{create(canvas,preview){rendererCount++;assert.equal(preview.npcs.length,2);assert.equal(preview.npcs[0].x,0);return {setQuality(q){qualities.push(q)},setDaylight(v){lights.push(v)},setReducedMotion(q){motions.push(q)},resize(){resizes++},render(cam,p,t){frames.push({cam,p,t})},dispose(){disposed++}}}},addEventListener(){}};
vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,"../docs/character-gallery.js"),"utf8"),{window,SchoolRenderer:window.SchoolRenderer,performance:{now:()=>200},document:{documentElement:{dataset:{quality:"eco"}},getElementById:id=>ids[id],createElement:()=>new Element()},requestAnimationFrame:f=>{callback=f;return ++token},cancelAnimationFrame:()=>{callback=null}});
assert.equal(ids["gallery-person"].children.length,2);
ids["character-gallery-btn"].emit("click");assert(ids["character-gallery"].open);assert.equal(rendererCount,1);
callback(120);assert.equal(frames[0].p[0].id,"one");assert.equal(frames[0].p[0].yaw,Math.PI);assert.equal(frames[0].cam.z,-1.72*1.25);
ids["gallery-person"].value="1";ids["gallery-person"].emit("change");assert.equal(ids["gallery-role"].textContent,"Uczeń");
ids["gallery-angle"].value="90";ids["gallery-angle"].emit("input");ids["gallery-zoom"].value="portrait";ids["gallery-zoom"].emit("change");callback(140);
assert.equal(frames[1].p[0].id,"two");assert.equal(frames[1].p[0].yaw,Math.PI*1.5);assert.equal(frames[1].cam.z,-.68);
ids["gallery-reset"].emit("click");callback(150);assert.equal(frames[2].p[0].yaw,Math.PI);
ids["gallery-light"].value="08:00";ids["gallery-light"].emit("change");assert.equal(lights.at(-1),"08:00");callback(160);
ids["gallery-walk"].emit("click");assert.equal(motions.at(-1),false);callback(300);assert.equal(frames.at(-1).p[0].walkBlend,.88);callback(360);assert(frames.at(-1).p[0].walkPhase>0);ids["gallery-walk"].emit("click");callback(380);assert.equal(frames.at(-1).p[0].walkBlend,0);assert.equal(motions.at(-1),true);
ids["gallery-stage"].emit("pointerdown",{pointerId:1,button:0,clientX:0});ids["gallery-stage"].emit("pointermove",{pointerId:1,clientX:100});callback(400);assert.equal(ids["gallery-angle"].value,"80");ids["gallery-stage"].emit("pointerup",{pointerId:1});
ids["gallery-close"].emit("click");assert.equal(disposed,1);assert.equal(callback,null);assert(ids["character-gallery-btn"].focused);assert.equal(actors[0].x,6);assert.equal(actors[0].z,10);
ids["character-gallery-btn"].emit("click");assert.equal(rendererCount,2);ids["gallery-close"].emit("click");assert.equal(disposed,2);assert.equal(resizes,2);assert.deepEqual(qualities,["eco","eco"]);assert.equal(frames[1].p[0].galleryFinePortrait,true);assert(frames.some(x=>x.p[0].walkBlend>0&&!x.p[0].galleryFinePortrait));
console.log("Gallery: switch actors, rotate & drag, portrait zoom, lighting, walk, reset, close/reopen, immutable game world — pass.");
