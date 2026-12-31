/* Canonical phase → roaming teacher floor → actual Atlas row continuity.
 * Real sim/player, actual game handler and Atlas row code extracted into
 * a tiny DOM double; no browser, debug UI, renderer or real school data. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(process.env.SCHOOL_DIST||path.join(__dirname,'../dist'));
global.window=global;for(const f of ['faculty.js','world.js','player.js','lessons.js','sim.js','ui-core.js','room-filter.js'])require(path.join(dist,f));
const W=SchoolWorld,L=SchoolLessons,S=SchoolSim,UI=SchoolUI,kappa=W.interactables.find(i=>i.id==='teacher-kappa');
assert(W.stair?.stacked&&kappa);
const main=fs.readFileSync(path.join(dist,'main.js'),'utf8'),learning=fs.readFileSync(path.join(dist,'ui-learning.js'),'utf8'),journal=fs.readFileSync(path.join(dist,'ui-journal.js'),'utf8');
const segment=(text,a,b)=>{const from=text.indexOf(a),to=text.indexOf(b,from+1);assert(from>=0&&to>from,a);return text.slice(from,to);};
const worldActive=main.match(/const worldActive=.*?;/)?.[0];assert(worldActive);
const hud=segment(main,'function updateHUD(){','function releasePointer');
const showModal=segment(main,'function showModal(which){','function closeModal');
const showMenu=segment(main,'function showMenu(initial="today"){','function stopReading');
const finish=segment(learning,'function finishLesson(){','function handleKey');
const atlasCode=segment(journal,' const rlist=$("room-list");','\n}\nreturn Object.freeze({mount});');
const importBody=journal.match(/onImported\(result,message\)\{([\s\S]*?)\n   \}/)?.[1];assert(importBody);
function storage(initial=null){return {raw:initial,writes:0,deletes:0,getItem(k){return k===S.storageKey?this.raw:null;},setItem(k,v){assert.equal(k,S.storageKey);this.raw=v;this.writes++;},removeItem(){this.deletes++;}};}
function rig(){
 const events={addEventListener(){},removeEventListener(){}},doc={...events,hidden:false,getElementById:()=>null,defaultView:{...events,navigator:{getGamepads:()=>[]},performance:{now:()=>1000},matchMedia:()=>({matches:false})}};
 return SchoolPlayer.create({...events,ownerDocument:doc},W,{canInput:()=>true,reducedMotion:true});
}
function finishCurrent(sim){const c=sim.current(),sub=L.getSubject(c.subject),lesson=sub.lessons[0];assert(sim.finishLesson({subject:sub.id,lessonId:lesson.id,correct:1,total:lesson.questions.length}).advanced);}
function toArt(sim){for(let d=1;d<=2;d++){
 for(let period=0;period<5;period++){if(d===2&&period===4)return;finishCurrent(sim);if(period<4)sim.nextPeriod();}
 sim.startDay();
}throw Error('expected day2 art');}
function context(sim,p){
 const actions=new Map(),nodes=new Map(),atlas=[],calls={huds:0,saveStatus:0,focus:0,poseSaves:0,daylight:[]};
 class Element{
  constructor(tag=''){this.tag=tag;this.textContent='';this.value='';this.hidden=false;this.dataset={};this.attributes={};this.children=[];this.isConnected=true;this.classList={add(){},toggle(){}};}
  append(...children){this.children.push(...children);}
  appendChild(child){this.append(child);return child;}
  get childElementCount(){return this.children.length;}
  setAttribute(k,v){this.attributes[k]=String(v);}
  addEventListener(){}
  contains(){return true;}
  focus(){}
 }
 const node=id=>{if(!nodes.has(id))nodes.set(id,new Element(id));return nodes.get(id)};
 let focused=null;const screen={running:true,modal:'lesson',change(mode){this.modal=mode==='close'?null:mode;},focusDialog(){calls.focus++;focused='menu-dialog';}};
 const sub=L.getSubject('art'),lesson=sub.lessons[0],label=id=>L.getSubject(id)?.label||'',floorName=id=>W.floorZones.find(q=>q.id===id)?.label||'';
 const ctx=vm.createContext({sim,world:W,player:p,UI,screen,meetingDialog:{open:false},roomFilter:SchoolRoomFilter,renderer:{setDaylight(v){calls.daylight.push(v)}},current:()=>sim.current(),phase:()=>sim.state.phase,
  updateSaveStatus(){calls.saveStatus++},floorName:(id=p.getFloor())=>floorName(id),locationText:()=>'',label,$:node,
  learning:{disposeClassroom(){},clear(){}},disposeWorkshop(){},toastTimer:null,clearTimeout(){},releasePointer(){},showScreen(){},syncPlayerInput(){},
  document:{createElement:tag=>new Element(tag)},journalGeneration:1,isJournalOpen:()=>screen.modal==='menu',settings:()=>({autoAdvance:true}),setTravel(){},facultyText:()=>'',setTarget(){},
  pendingSaveNotice:'',savePose(){calls.poseSaves++},
  journal:{mount(initial){
   const focusedBefore=focused;node('room-rows').children=[];node('room-floor').children=[];
   vm.runInContext('mountAtlasRows()',ctx);
   const row=node('room-rows').children.find(r=>r.children.some(c=>c.textContent===kappa.label));assert(row,'actual Atlas teacher row missing');
   const travel=row.children.find(c=>c.attributes['aria-label']?.includes(kappa.label));assert(travel);
   atlas.push({initial,phase:sim.state.phase,subject:sim.current()?.subject??null,floor:Number(row.dataset.floor),badge:row.children[0].textContent,travel:travel.attributes['aria-label'],playerFloor:p.getFloor()});
   assert.equal(focused,focusedBefore);
  }},
  quest:{done:false,stage:'quiz',q:lesson.questions.length,correct:lesson.questions.length},activeLesson:{subject:sub,lesson,direct:true,returnTab:'today'},
  safe:x=>String(x),formatGrade:x=>String(x),button:(label,fn,classes,parent)=>{const b=new Element('button');b.textContent=label;b.onclick=fn;if(parent)parent.append(b);actions.set(label,fn);return b;},focusStage(){},chime(){},toast(){},closeModal(){},finishHomework(){throw Error('not expected')},finishReview(){throw Error('not expected')}
 });
 vm.runInContext(worldActive,ctx);vm.runInContext(hud,ctx);const oldHUD=ctx.updateHUD;ctx.updateHUD=()=>{calls.huds++;return oldHUD();};
 vm.runInContext(showModal,ctx);vm.runInContext(showMenu,ctx);vm.runInContext(finish,ctx);
 vm.runInContext('function mountAtlasRows(){const c=current(),generation=journalGeneration,m=$("menu-content");'+atlasCode+'}',ctx);
 vm.runInContext('function onImported(result,message){'+importBody+'}',ctx);
 return {ctx,actions,atlas,calls,focused:()=>focused};
}
function assertRow(row,expectedFloor){
 assert.equal(row.floor,expectedFloor,'actual Atlas Kappa row must reflect current canonical phase before mount');
 assert.equal(row.badge,W.floorZones.find(q=>q.id===expectedFloor).label);
 assert.equal(row.travel,(expectedFloor===row.playerFloor?'Przejdź do: ':'Wyznacz trasę pieszo: ')+kappa.label);
}
let activeArt;
{
 const st=storage(),sim=S.create(st),p=rig();toArt(sim);assert.equal(sim.current().subject,'art');p.setTeachingSubject('art');assert.equal(p.getInteractionPosition(kappa).floor,1);assert.equal(p.getFloor(),0);
 activeArt=sim.exportSave();const writes=st.writes,xp=sim.state.xp,grades=sim.state.grades.length,pose=p.getPose(),h=context(sim,p);
 vm.runInContext('finishLesson()',h.ctx);assert.equal(sim.state.phase,'done');assert.equal(st.writes,writes+1);assert.equal(sim.state.xp,xp+25);assert.equal(sim.state.grades.length,grades+1);
 const after=sim.state,rawAfter=st.raw,exportAfter=sim.exportSave();h.actions.get('Wróć do dziennika')();const row=h.atlas.at(-1);
 assert.equal(row.phase,'done');assertRow(row,0);assert.equal(p.getInteractionPosition(kappa).floor,0);
 assert.equal(h.calls.focus,1);assert.equal(h.focused(),'menu-dialog');assert.deepEqual(p.getPose(),pose);
 assert.equal(sim.state,after);assert.equal(sim.exportSave(),exportAfter);assert.equal(st.raw,rawAfter);assert.equal(st.writes,writes+1);assert.equal(st.deletes,0);
 p.dispose();
}
{
 const st=storage(),sim=S.create(st),p=rig(),h=context(sim,p);assert.equal(p.getInteractionPosition(kappa).floor,0);
 const result=sim.importSave(activeArt);assert(result.ok&&result.persisted);assert.equal(sim.current().subject,'art');
 const after=sim.state,rawBefore=st.raw,pose=p.getPose();h.ctx.onImported(result,'Wczytano zapis.');
 // Actual onImported mounts settings (including hidden Atlas) and calls
 // updateHUD afterwards; the pre-mount sync is necessary for correct row.
 const row=h.atlas.at(-1);assert.equal(row.initial,'settings');assertRow(row,1);assert.equal(p.getInteractionPosition(kappa).floor,1);
 assert.equal(h.calls.focus,1);assert.equal(h.calls.poseSaves,1);assert.deepEqual(p.getPose(),pose);
 assert.equal(sim.state,after);assert.equal(sim.exportSave(),activeArt);assert.equal(st.raw,rawBefore);assert.equal(st.writes,1);assert.equal(st.deletes,0);p.dispose();
}
{
 // A newly constructed player starts on the default authored teacher
 // positions. Reopened active-art journal must snapshot the current
 // scheduled positions, not stale defaults, without rewriting the save.
 const compact=JSON.stringify(JSON.parse(activeArt)),st=storage(compact),sim=S.create(st),p=rig(),h=context(sim,p);
 const state=sim.state,pose=p.getPose();assert.equal(sim.current().subject,'art');assert.equal(p.getInteractionPosition(kappa).floor,0);
 h.ctx.showMenu('atlas');assertRow(h.atlas.at(-1),1);assert.equal(p.getInteractionPosition(kappa).floor,1);
 assert.equal(h.calls.focus,1);assert.equal(h.calls.poseSaves,0);assert.deepEqual(p.getPose(),pose);
 assert.equal(sim.state,state);assert.equal(sim.exportSave(),activeArt);assert.equal(st.raw,compact);assert.equal(st.writes,0);assert.equal(st.deletes,0);p.dispose();
}
{
 // A stale ordinary import must not trigger onImported, reset the camera,
 // or cause early HUD refresh to write over the newer durable state.
 const original=S.create(null).exportSave(),st=storage(original),sim=S.create(st),p=rig(),h=context(sim,p);
 const state=sim.state,guard=sim.captureImportGuard();assert(guard.ok);st.raw=activeArt;
 const receipt=sim.importSave(activeArt,{guard:guard.guard});assert(!receipt.ok&&receipt.reason==='conflict');
 const pose=p.getPose();h.ctx.showMenu('settings');assertRow(h.atlas.at(-1),0);
 assert.equal(sim.persistence,'conflict');assert.equal(sim.state,state);assert.equal(sim.exportSave(),original);
 assert.equal(st.raw,activeArt);assert.equal(st.writes,0);assert.equal(st.deletes,0);assert.deepEqual(p.getPose(),pose);
 assert.equal(h.calls.poseSaves,0);assert.equal(h.calls.focus,1);p.dispose();
}
console.log('Real canonical art completion/active-art import → actual Atlas row floor/walk-only correct before mount, normal reload; focus, pose, one authorized write/XP, stale conflict state unchanged — pass.');
