/* One roster in both private/public editions; no real names baked into this test. */
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs"),vm=require("node:vm");
const dist=path.resolve(process.argv[2]||path.resolve(__dirname,"../docs"));global.window=global;
for(const f of ["faculty","world","lessons","player","character-profiles"])require(path.join(dist,f+".js"));
const staff=SchoolFaculty.staff,world=SchoolWorld,npcCount=world.npcs.length;
assert.equal(staff.length,26);assert.equal(new Set(staff.map(p=>p.name)).size,26);
const linked=world.npcs.filter(p=>p.kind==="teacher");assert.equal(linked.length,13);
for(const npc of linked){const p=staff.find(p=>p.name===npc.staffName);assert(p);assert.deepEqual(p.subjects,npc.subjects);for(const id of p.subjects)assert(SchoolLessons.subjects.find(s=>s.id===id));}
assert.deepEqual(SchoolLessons.subjects.filter(s=>!SchoolFaculty.forSubject(s.id).length).map(s=>s.id),["civics"]);
const target={addEventListener(){},removeEventListener(){}},fixture={...target,hidden:false,getElementById:()=>null,defaultView:{...target,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
let chosen;const player=SchoolPlayer.create({...target,ownerDocument:fixture},world,{canInput:()=>true,onInteract:i=>{chosen=i;}});
const station=world.interactables.find(i=>i.kind==="staffroom");assert(station);player.update(0,true);assert(player.goToInteraction(station));player.interact();assert.equal(chosen.id,station.id);player.dispose();
class El{
 constructor(){this.handlers={};this.children=[];this.value="";this.open=false;this.hidden=false;this.textContent="";}
 addEventListener(k,f){(this.handlers[k]??=[]).push(f)} emit(k,e={}){for(const f of this.handlers[k]||[])f(e)}
 appendChild(c){this.children.push(c);if(!this.value)this.value=c.value}
 append(...c){this.children.push(...c)} replaceChildren(...cs){this.children=cs}
 setAttribute(k,v){this[k]=v} showModal(){this.open=true} close(){this.open=false;this.emit("close")}remove(){} focus(){this.focused=true}
}
const names=["character-gallery-btn","character-gallery","gallery-person","gallery-angle","gallery-zoom","gallery-stage","gallery-role","gallery-error","gallery-close","gallery-reset","gallery-light","gallery-walk","staff-room-person","staff-room-card","staffroom-actions","lesson-content"];
const els=Object.fromEntries(names.map(x=>[x,new El()])),doc={getElementById:id=>els[id],createElement:()=>new El()};let select=els["gallery-person"];els["gallery-angle"].value="0";els["gallery-zoom"].value="portrait";
let rendererCount=0,frame=null,cb=null;
const windowApi={SchoolWorld:world,SchoolFaculty,SchoolCharacterProfiles,SchoolRenderer:{create(_,view){rendererCount++;assert.equal(view.npcs.length,npcCount);return {render(_,actors){frame=actors[0]},resize(){},dispose(){}}}},addEventListener(){}};
vm.runInNewContext(fs.readFileSync(path.join(dist,"character-gallery.js"),"utf8"),{window:windowApi,SchoolRenderer:windowApi.SchoolRenderer,performance:{now:()=>200},document:doc,requestAnimationFrame:f=>{cb=f;return 1},cancelAnimationFrame:()=>{cb=null}});
const src=fs.readFileSync(path.join(dist,"main.js"),"utf8"),block=src.match(/function openStaffRoom\(\)\{[\s\S]*?\n\}/)?.[0];assert(block);
const makeButton=(txt,fn,_,parent)=>{const b=new El();b.textContent=txt;b.addEventListener("click",fn);parent.appendChild(b);return b;};
vm.runInNewContext(block+";openStaffRoom();",{window:windowApi,document:doc,showModal(){},closeModal(){},button:makeButton,faculty:SchoolFaculty,subj:id=>SchoolLessons.subjects.find(s=>s.id===id),$:id=>els[id]});
const rosterChoice=els["staff-room-person"],card=els["staff-room-card"],button=els["staffroom-actions"].children[0];
assert.equal(rosterChoice.children.length,26);assert.equal(select.children.length,npcCount+13);assert.equal(rendererCount,0);
let support=0;const ids=new Set();
for(const [i,p] of staff.entries()){
 rosterChoice.value=String(i);rosterChoice.emit("change");assert.equal(card.children[0].textContent,p.name);assert.equal(card.children[1].textContent,p.role);
 const teaches=p.subjects.length>0;
 if(teaches)for(const sid of p.subjects)assert(card.children[2].textContent.includes(SchoolLessons.subjects.find(s=>s.id===sid).label));else assert(card.children[2].textContent.includes("nie ma osobnej lekcji"));
 button.emit("click");assert(els["character-gallery"].open);assert.equal(els["gallery-role"].textContent,p.role);cb(200);
 assert.equal(frame.name,p.name);assert(SchoolCharacterProfiles.get(frame).adult);assert(frame.galleryPreview);assert.equal(frame.x,0);assert.equal(frame.floor,0);assert(!ids.has(frame.id));ids.add(frame.id);
 if(!teaches){assert.equal(frame.id,"staff-support-"+String(i+1).padStart(2,"0"));assert(!world.npcs.some(n=>n.id===frame.id));support++;}
 els["gallery-close"].emit("click");assert(!els["character-gallery"].open);assert(button.focused);assert.equal(cb,null);
}
assert.equal(support,13);assert.equal(world.npcs.length,npcCount);assert.equal(windowApi.SchoolStaffStudio.show("not part of roster"),false);
console.log("PASS: actual game staffroom reachable; 26 role cards, 26 unique previews, 13 studio-only, 15/16 subject assignments, no new simulated walkers; returns focus, preserves world.");
