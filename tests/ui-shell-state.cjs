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
assert.equal(UI.atlasCategory("lesson"),"learn");assert.equal(UI.atlasCategory("unknown"),null);
console.log("Screen transition matrix, focus-independent atlas shortcut, coalescing animation scheduler and atlas predicates passed.");
