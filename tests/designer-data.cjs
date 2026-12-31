/* Minimal deterministic DOM/storage doubles for actual inline designer
 * scripts. No browser, renderer, real storage, or external data. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm');
const KEY='Pracownia.FikcyjnaSala.v1';
class Node{
 constructor(id=''){this.id=id;this.children=[];this.style={};this.hidden=false;this.value='';this.checked=id==='snap';this.dataset={};this.classList={toggle(){}};this.innerHTML='';this.textContent='';this.files=[];}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 add(node){this.children.push(node);}
 setAttribute(key,value){this[key]=value;}
 addEventListener(){}
 focus(){}
 remove(){}
 click(){}
}
function store(initial=null){
 const map=new Map();if(initial!==null)map.set(KEY,initial);
 return {map,reads:[],writes:[],deniedRead:false,deniedWrite:false,afterWrite:null,
 getItem(k){this.reads.push(k);if(this.deniedRead)throw Error('denied read');return this.map.get(k)??null;},
 setItem(k,v){if(this.deniedWrite)throw Error('denied write');this.map.set(k,String(v));this.writes.push({k,v:String(v)});this.afterWrite?.(k,v);},
 removeItem(){throw Error('No designer removes storage');}
 };
}
function rig(file,storage,{confirm=()=>true}={}){
 const html=fs.readFileSync(file,'utf8'),nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,new Node(id));return nodes.get(id);},downloads=[];
 const doc={getElementById:node,createElement:tag=>new Node(tag),createElementNS:(_,tag)=>new Node(tag),querySelectorAll:()=>[],createTextNode:text=>({textContent:text}),addEventListener(){},body:new Node('body')};
 const context=vm.createContext({document:doc,localStorage:storage,structuredClone,console,setTimeout:()=>0,
 Option:class{constructor(text,value){this.text=text;this.value=value;}},
 window:{print(){},confirm},confirm,
 Blob:class{constructor(parts,options){this.parts=parts;this.options=options;}},
 URL:{createObjectURL(blob){downloads.push(blob.parts.join(''));return 'blob:fake';},revokeObjectURL(){}}});
 for(const script of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi))vm.runInContext(script[1],context);
 return {html,nodes,node,downloads,run:code=>vm.runInContext(code,context),
 state:()=>JSON.parse(vm.runInContext('JSON.stringify(state)',context)),
 loadFile(file){const input=node('import');input.files=[file];return input.onchange({target:input});}};
}
function project(id=1,type='desk',x=4,y=3,color='#d7aa76'){return JSON.stringify({format:'school-sim/furniture-v1',units:'m',room:{width:8,depth:6},furniture:[{id,type,x,y,rotation:0,color}]});}
function deferredFile(text){let resolve;const promise=new Promise(r=>resolve=r);return {file:{size:Buffer.byteLength(text),text:()=>promise},resolve:()=>resolve(text)};}

const assert=require('node:assert/strict'),path=require('node:path');
const file=path.resolve(__dirname,'../dist/projektant.html');
const gameKey='szkola-jutrzenka.sim.v2',poseKey='jutrzenkaPose';
const rawArchive='school-sim/furniture-raw-backup-v1';
(async()=>{
 // Missing slot: example may appear, but opening/selecting/exporting is
 // not a durable write. Only deliberate design modifications save.
 {const st=store(),r=rig(file,st);assert.equal(r.run('persistence'),'empty');const initial=r.state();
  assert(initial.furniture.length>0);assert.equal(new Set(initial.furniture.map(x=>x.id)).size,initial.furniture.length);
  assert.equal(st.writes.length,0);r.run('refresh(false)');r.node('export').onclick();assert.equal(st.writes.length,0);
  assert.deepEqual(JSON.parse(r.downloads.at(-1)),initial);r.run("add('chair')");assert.equal(st.writes.length,1);assert.equal(r.run('persistence'),'saved');}
 // Exact protected raw (including empty, malformed Unicode, future and
 // oversized strings) remains intact on boot, ordinary edits, and import.
 for(const bad of ['{broken','', '\ud800broken\x00\udc00', JSON.stringify({format:'school-sim/furniture-v99',opaque:'fictional'}),' '.repeat(150001)]){
  const st=store(bad);st.map.set(gameKey,'fictional game slot');st.map.set(poseKey,'fictional pose');
  const r=rig(file,st);assert.equal(r.run('persistence'),'protected');assert.equal(st.writes.length,0);assert.equal(st.map.get(KEY),bad);
  r.run("add('chair')");assert.equal(st.writes.length,0);assert.equal(st.map.get(KEY),bad);
  r.node('raw-export').onclick();assert.deepEqual(JSON.parse(r.downloads.at(-1)),{format:rawArchive,raw:bad});assert.equal(st.writes.length,0);
  await r.loadFile({size:project().length,text:async()=>project()});assert.equal(r.state().furniture.length,1);
  assert.equal(r.run('persistence'),'protected');assert.equal(st.writes.length,0);assert.equal(st.map.get(KEY),bad);
  assert.equal(st.map.get(gameKey),'fictional game slot');assert.equal(st.map.get(poseKey),'fictional pose');
  assert(st.reads.every(k=>k===KEY));assert(st.writes.every(x=>x.k===KEY));
 }
 // Explicit protected replacement is separately confirmed and never
 // widens permission to changed bytes. Cancellation preserves all data.
 {const st=store('{old protected'),r=rig(file,st,{confirm:()=>false});
  r.node('replace-protected').onclick();assert.equal(st.writes.length,0);assert.equal(st.map.get(KEY),'{old protected');}
 {const st=store('{old protected'),r=rig(file,st,{confirm:()=>{st.map.set(KEY,'new future value');return true;}});
  r.node('replace-protected').onclick();assert.equal(st.writes.length,0);assert.equal(st.map.get(KEY),'new future value');assert.equal(r.run('persistence'),'conflict');}
 {const st=store('{old protected'),r=rig(file,st);r.node('raw-export').onclick();r.node('replace-protected').onclick();
  assert.equal(st.writes.length,1);assert.equal(r.run('persistence'),'saved');assert.deepEqual(JSON.parse(st.map.get(KEY)),r.state());
  assert.deepEqual(JSON.parse(r.downloads[0]),{format:rawArchive,raw:'{old protected'});}
 // Read denied at startup, later access returns: no unobserved write.
 {const st=store('{unknown raw');st.deniedRead=true;const r=rig(file,st);assert.equal(st.writes.length,0);assert.equal(r.run('persistence'),'unavailable');
  st.deniedRead=false;r.run("add('chair')");assert.equal(st.writes.length,0);assert.equal(st.map.get(KEY),'{unknown raw');
  await r.loadFile({size:project().length,text:async()=>project()});assert.equal(r.state().furniture.length,1);assert.equal(st.writes.length,0);}
 // No boot normalization of valid pretty/extended raw or no-op action.
 {const raw=JSON.stringify({...JSON.parse(project()),historicNote:'keep-until-edit'},null,2),st=store(raw),r=rig(file,st);
  assert.equal(r.run('persistence'),'saved');assert.equal(st.writes.length,0);
  r.run('selected=1;action(o=>o.color=o.color)');assert.equal(st.writes.length,0);assert.equal(st.map.get(KEY),raw);
  r.run("action(o=>o.color='#123456')");assert.equal(st.writes.length,1);assert.equal(JSON.parse(st.map.get(KEY)).furniture[0].color,'#123456');}
 // Imported maximum ID, other existing small IDs, add/copy/undo/redo,
 // valid export and actual reload. Allocator wraps without collisions.
 {const raw=JSON.parse(project(10000000));raw.furniture.push(JSON.parse(project(1,'chair')).furniture[0]);const st=store(JSON.stringify(raw)),r=rig(file,st);
  r.run("add('plant')");assert.equal(r.state().furniture.at(-1).id,2);r.node('copy').onclick();assert.equal(r.state().furniture.at(-1).id,3);
  assert.equal(new Set(r.state().furniture.map(x=>x.id)).size,4);assert(r.state().furniture.every(x=>x.id>=1&&x.id<=10000000));
  r.run('hist(true)');assert.equal(r.state().furniture.length,3);r.run('hist(false)');assert.equal(r.state().furniture.length,4);
  const reopened=rig(file,st);assert.deepEqual(reopened.state(),r.state());assert.equal(reopened.run('persistence'),'saved');
  r.node('export').onclick();assert.deepEqual(JSON.parse(r.downloads.at(-1)),r.state());}
 // Strict type/color/coordinate/ID validation, no raw strings in SVG.
 {const st=store(project()),r=rig(file,st),initial=r.state();
  const invalid=[project(1,['desk']),project(1,'__proto__'),project(1,'desk',4,3,['#d7aa76']),project(1,'desk',4,3,'#d7aa76" onload="attack'),project(1,'desk','4',3),project(10000001)];
  for(const text of invalid){await r.loadFile({size:Buffer.byteLength(text),text:async()=>text});assert.deepEqual(r.state(),initial);assert.equal(st.writes.length,0);}
  let fileReads=0;await r.loadFile({size:150001,text:async()=>{fileReads++;return project();}});assert.equal(fileReads,0);assert.equal(st.writes.length,0);
  await r.loadFile({size:10,text:async()=>' '.repeat(150001)});assert.deepEqual(r.state(),initial);assert.equal(st.writes.length,0);
  const valid=JSON.parse(project(2,'chair'));valid.furniture[0].unused='<script>attack</script>';const txt=JSON.stringify(valid);
  await r.loadFile({size:Buffer.byteLength(txt),text:async()=>txt});assert.equal(r.state().furniture[0].id,2);assert(!r.node('stage').innerHTML.includes('attack'));assert.equal(st.writes.length,1);}
 // Stale tab cannot overwrite new project, while its session can export.
 {const st=store(project()),a=rig(file,st),b=rig(file,st);assert.equal(st.writes.length,0);
  a.run("add('chair')");const winner=st.map.get(KEY);b.run("add('plant')");assert.equal(st.map.get(KEY),winner);assert.equal(st.writes.length,1);
  assert.equal(b.run('persistence'),'conflict');assert(b.state().furniture.some(x=>x.type==='plant'));
  b.node('export').onclick();assert.deepEqual(JSON.parse(b.downloads.at(-1)),b.state());assert.equal(st.writes.length,1);}
 // Uncertain setItem acknowledgement and readback race: do not claim
 // success or roll back; only exact pending candidate may be adopted.
 {const st=store(project()),r=rig(file,st);st.afterWrite=()=>{throw Error('committed before error');};r.run("add('chair')");
  assert.equal(r.run('persistence'),'unavailable');assert.equal(st.writes.length,1);st.afterWrite=null;r.run('save()');
  assert.equal(r.run('persistence'),'saved');assert.equal(st.writes.length,1);}
 {const st=store(project()),r=rig(file,st);st.afterWrite=()=>{st.map.set(KEY,project(33,'plant'));};r.run("add('chair')");
  assert.equal(r.run('persistence'),'conflict');assert.equal(JSON.parse(st.map.get(KEY)).furniture[0].id,33);assert.equal(st.writes.length,1);}
 // Actual async handler, overlapping delayed files and user edits,
 // including undo back to byte-identical state (revision guard).
 {const st=store(project()),r=rig(file,st),a=deferredFile(project(7,'chair')),b=deferredFile(project(9,'plant'));
  const ar=r.loadFile(a.file),br=r.loadFile(b.file);b.resolve();await br;assert.equal(r.state().furniture[0].id,9);
  const winner=st.map.get(KEY);a.resolve();await ar;assert.equal(r.state().furniture[0].id,9);assert.equal(st.map.get(KEY),winner);assert.equal(st.writes.length,1);}
 {const st=store(project()),r=rig(file,st),a=deferredFile(project(7,'chair'));const ar=r.loadFile(a.file);r.run("add('plant')");
  const edited=r.state(),winner=st.map.get(KEY);a.resolve();await ar;assert.deepEqual(r.state(),edited);assert.equal(st.map.get(KEY),winner);assert.equal(st.writes.length,1);}
 {const st=store(project()),r=rig(file,st),a=deferredFile(project(7,'chair'));const ar=r.loadFile(a.file);r.run("add('plant');hist(true)");
  const edited=r.state(),winner=st.map.get(KEY),count=st.writes.length;a.resolve();await ar;assert.deepEqual(r.state(),edited);assert.equal(st.map.get(KEY),winner);assert.equal(st.writes.length,count);}
 {const st=store(project()),r=rig(file,st),a=deferredFile(project(7,'chair'));const ar=r.loadFile(a.file);
  st.map.set(KEY,project(44,'plant'));a.resolve();await ar;assert.equal(r.state().furniture[0].id,1);assert.equal(JSON.parse(st.map.get(KEY)).furniture[0].id,44);assert.equal(st.writes.length,0);assert.equal(r.run('persistence'),'conflict');}
 {const st=store(project()),r=rig(file,st),a=deferredFile(project(7,'chair'));const ar=r.loadFile(a.file);
  r.run('move={id:1};state.furniture[0].x+=.25');const moved=r.state();a.resolve();await ar;assert.deepEqual(r.state(),moved);assert.equal(st.writes.length,0);}
 console.log('Designer inline data scripts: protected/denied/oversize exact raw, read-only boot/export, explicit guarded replacement, bounded IDs/history reload, strict SVG-facing types, no cross-game writes, optimistic conflict/readback, stale async selection/edit/undo/raw/drag — PASS (synthetic DOM/storage).');
})().catch(err=>{console.error(err);process.exitCode=1;});
