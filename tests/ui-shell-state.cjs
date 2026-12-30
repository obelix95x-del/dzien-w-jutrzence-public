const assert=require("node:assert/strict");
require("../dist/ui-core.js");require("../dist/ui-shell.js");
const UI=global.SchoolUI,S=global.SchoolShell;
for(const view of ["home","play","menu","lesson"]){
 assert.equal(S.transition(view,"home"),"home");
 assert.equal(S.transition(view,"start"),view==="home"?"play":view);
 assert.equal(S.transition(view,"menu"),view==="home"?"home":"menu");
 assert.equal(S.transition(view,"lesson"),view==="home"?"home":"lesson");
 assert.equal(S.transition(view,"close"),["menu","lesson"].includes(view)?"play":view);
 assert.equal(S.transition(view,"other"),view);
}
assert.throws(()=>S.transition("invalid","start"),/Unknown screen/);
const key={code:"KeyM",target:{tagName:"CANVAS"}};
assert.equal(S.isAtlasShortcut(key,"play"),true);
for(const view of ["home","menu","lesson"])assert.equal(S.isAtlasShortcut(key,view),false);
for(const flag of ["repeat","ctrlKey","altKey","metaKey","isComposing","defaultPrevented"])
 assert.equal(S.isAtlasShortcut({...key,[flag]:true},"play"),false);
for(const tagName of ["INPUT","TEXTAREA","SELECT"]) assert.equal(S.isAtlasShortcut({...key,target:{tagName}},"play"),false);
assert.equal(S.isAtlasShortcut({...key,target:{isContentEditable:true}},"play"),false);
let allowed=false,next=0;const waiting=new Map(),calls=[];
const pump=S.createFramePump({request:fn=>{waiting.set(++next,fn);return next},cancel:id=>waiting.delete(id),allowed:()=>allowed,onFrame:t=>calls.push(t)});
pump.schedule();assert.equal(waiting.size,0);
allowed=true;pump.schedule();pump.schedule();assert.equal(waiting.size,1);assert.equal(pump.pending,true);
let fn=waiting.get(1);waiting.delete(1);fn(20);assert.deepEqual(calls,[20]);assert.equal(pump.pending,false);
pump.schedule();assert.equal(waiting.size,1);pump.stop();assert.equal(waiting.size,0);assert.equal(pump.pending,false);
pump.schedule();allowed=false;fn=waiting.get(3);waiting.delete(3);fn(30);assert.deepEqual(calls,[20]);
assert.equal(UI.safe('<a title="x">&\'</a>'),"&lt;a title=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;");
const row={search:"Świetlica · Kółko plastyczne",floor:1,category:"break"};
assert.equal(UI.matchesRoom(row,{text:"swietlica",floor:"1",category:"break"}),true);
assert.equal(UI.matchesRoom(row,{text:"kolko",floor:"1"}),true);
assert.equal(UI.matchesRoom(row,{text:"swietlica",floor:"0"}),false);
assert.equal(UI.matchesRoom(row,{text:"swietlica",category:"learn"}),false);
assert.equal(UI.atlasCategory("lesson"),"learn");assert.equal(UI.atlasCategory("staffroom"),"campus");assert.equal(UI.atlasCategory("unknown"),null);
console.log("Screen transition matrix, focus-independent atlas shortcut, coalescing animation scheduler and atlas predicates passed.");
assert.equal(UI.atlasCategory("constructor"),null);
assert.equal(UI.atlasCategory("toString"),null);
assert.equal(UI.matchesRoom({floor:1},{floor:0}),false);
assert.equal(UI.matchesRoom({floor:0},{floor:0}),true);
let allowLate=true,countLate=0,idLate=0;const lateCallbacks=new Map();
const race=S.createFramePump({request:cb=>{lateCallbacks.set(++idLate,cb);return idLate;},cancel:()=>{},allowed:()=>allowLate,onFrame:()=>countLate++});
race.schedule();race.stop();race.schedule();lateCallbacks.get(1)(10);
assert.equal(race.pending,true);assert.equal(countLate,0);
lateCallbacks.get(2)(20);assert.equal(race.pending,false);assert.equal(countLate,1);
// Fake typed ports demonstrate no dependency on ambient document/window/HTMLElement.
const elements=new Map();let active=null,callbacks=[];
function element(id){
 const node={id,hidden:false,inert:false,isConnected:true,tabIndex:0,getClientRects:()=>node.hidden?[]:[{}],
  focus(){active=node;},contains(other){return other===node;},
  querySelector(){return {scrollTop:99};},querySelectorAll(){return [];}
 };
 elements.set(id,node);return node;
}
for(const id of ["start-screen","game","game-stage","hud","menu-modal","lesson-modal","touch-pad","interact-hint","close-menu","close-lesson"])element(id);
const mockDoc={getElementById:id=>elements.get(id)||null,get activeElement(){return active;}};
const mockWin={matchMedia:()=>({matches:false}),navigator:{maxTouchPoints:0},requestAnimationFrame:cb=>{callbacks.push(cb);return callbacks.length;}};
const screen=S.createScreen({document:mockDoc,window:mockWin});
screen.sync();assert.equal(elements.get("game").inert,true);assert.equal(elements.get("game-stage").inert,true);assert.equal(elements.get("hud").hidden,true);
screen.change("start");screen.sync();assert.equal(elements.get("game").inert,false);assert.equal(elements.get("hud").hidden,false);
elements.get("hud").focus();screen.change("menu");screen.sync();screen.focusDialog();
assert.equal(elements.get("game").inert,true);assert.equal(elements.get("menu-modal").hidden,false);
screen.change("close");screen.sync();screen.focusWorld(true);assert.equal(active.id,"hud");
screen.change("lesson");screen.sync();screen.focusDialog();callbacks.shift()(0);assert.equal(active.id,"hud");
callbacks.shift()(1);assert.equal(active.id,"close-lesson");
console.log("Inherited-key rejection, numeric floor filtering, stale-callback generation guards, injected DOM lifecycle: pass");
const scene=S.createSceneGate();
assert.equal(scene.needsFrame(false),true);
scene.accept("drawn");assert.equal(scene.needsFrame(false),false);
scene.invalidate();assert.equal(scene.needsFrame(false),true);
scene.accept("deferred");assert.equal(scene.dirty,true);assert.equal(scene.needsFrame(false),true);
scene.accept("unavailable");assert.equal(scene.blocked,true);assert.equal(scene.needsFrame(false),false);
scene.invalidate();assert.equal(scene.needsFrame(false),false);
assert.equal(scene.needsFrame(true),false);
scene.invalidate(true);assert.equal(scene.needsFrame(false),true);
scene.accept("drawn");assert.equal(scene.needsFrame(false),false);
console.log("Scene draw/defer/unavailable lifecycle: pass");
const camera={x:0,z:0,yaw:0},target={id:"math",label:"Matematyka"},routeBase={mode:"school",phase:"lesson",camera,target};
const straight=UI.routeView({...routeBase,route:{next:{x:0,z:2},distance:11.2}});
assert.deepEqual(straight,{kicker:"DO NASTĘPNEJ LEKCJI",title:"Matematyka",detail:"12 m · prosto",angle:0,kind:"route"});
for(const [x,z,fragment,sign] of [[2,0,"w prawo",1],[-2,0,"w lewo",-1],[0,-2,"zawróć",1]]){
 const data=UI.routeView({...routeBase,route:{next:{x,z},distance:4}});
 assert.match(data.detail,new RegExp(fragment));assert.equal(Math.sign(data.angle),sign);
}
assert.equal(UI.routeView({...routeBase,nearId:"math"}).kind,"near");
const stair=UI.routeView({...routeBase,nearId:"stairs",route:{needsStairs:true,via:{id:"stairs",label:"Na piętro"}}});
assert.equal(stair.detail,"E · Na piętro");assert.equal(stair.angle,null);
const physicalNear=UI.routeView({...routeBase,physicalStairs:true,target:{id:"stairs-up",kind:"stairs",label:"Schody na piętro"},nearId:"stairs-up"});
assert.equal(physicalNear.detail,"Idź pieszo po stopniach");assert.equal(physicalNear.kind,"stairs");assert.equal(physicalNear.angle,null);
for(const [stairStage,fragment] of [["approach","Do schodów"],["crossing","Idź po schodach"],["landing","Opuść klatkę"]]){
 const walked=UI.routeView({...routeBase,physicalStairs:true,nearId:"stairs",route:{walkingStairs:true,stairStage,targetFloor:1,nextFloor:2,next:{x:0,z:2},distance:2.1}});
 assert.equal(walked.detail,fragment+" · 3 m · prosto");assert.equal(walked.angle,0);assert.equal(walked.kind,"stairs");assert(!walked.detail.startsWith("E"));
}
assert.equal(UI.routeView({...routeBase,physicalStairs:true,route:{walkingStairs:true,stairStage:"crossing"}}).detail,"Idź po schodach · G / Prowadź");
for(const nextFloor of [0,1]){
 const walked=UI.routeView({...routeBase,physicalStairs:true,route:{walkingStairs:true,stairStage:"approach",nextFloor,targetFloor:nextFloor,next:{x:0,z:2},distance:6.5}});
 assert.equal(walked.detail,"Idź po schodach · 7 m · prosto");assert.equal(walked.kind,"stairs");
}
assert.equal(UI.routeView({...routeBase,physicalStairs:true,route:{walkingStairs:true,stairStage:"approach"}}).detail,"Do schodów · G / Prowadź");
assert.equal(UI.routeView({...routeBase,route:{next:{x:0,z:2},distance:NaN}}).kind,"unknown");
assert.equal(UI.routeView({mode:"school",phase:"break",camera,breakTitle:"Długa przerwa",breakMinutes:15}).detail,"15 min · wybierz miejsce");
console.log("Accessible route labels and heading direction boundaries: pass");
