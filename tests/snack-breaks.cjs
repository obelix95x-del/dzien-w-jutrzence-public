"use strict";
const assert=require("node:assert/strict"),path=require("node:path");
global.window=global;const dist=path.resolve(__dirname,"../dist");
for(const f of ["faculty.js","world.js","player.js"])require(path.join(dist,f));
const W=SchoolWorld,e={addEventListener(){},removeEventListener(){}};
let now=0;
const doc={...e,hidden:false,getElementById:()=>null,defaultView:{...e,navigator:{getGamepads:()=>[]},performance:{now:()=>now},matchMedia:()=>({matches:false})}};
const p=SchoolPlayer.create({...e,ownerDocument:doc},W,{canInput:()=>true});
const n=p.npcs.find(x=>x.id==="student-k"),source=W.npcs.find(x=>x.id==="student-k");
assert(source?.fictional&&source.snackBreaks===true&&source.name==="Kacper");
const snacks=new Set();let moved=false,previous={...n};
for(let i=0;i<60*90;i++){
 now+=1000/60;p.update(1/60,true);
 if(n.snackKind){snacks.add(n.snackKind);assert.equal(n.moveSpeed,0);if(previous.snackKind===n.snackKind)assert(Math.hypot(n.x-previous.x,n.z-previous.z)<1e-8);}
 if(n.moveSpeed>.05)moved=true;
 assert(p.npcs.filter(x=>x!==n).every(x=>x.snackKind===null));
 previous={...n};
}
assert.deepEqual([...snacks].sort(),["burger","chips","fries"]);
assert(moved,"Fictional NPC still walks between snack pauses");
p.dispose();console.log("Frequent snack breaks: chips, fries and burger; motion pauses and resumes; other avatars unchanged.");
