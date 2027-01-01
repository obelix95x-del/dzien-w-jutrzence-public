// Isolated workshop contract: keyboard navigation and focus after dynamic rendering.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'../docs/chess-club.js'),'utf8'),raf=[];
let active=null,exited=0,mates=0;
class E{
 constructor(){this.children=[];this.attrs={};this.dataset={};this.events={};this.isConnected=true;}
 setAttribute(k,v){this.attrs[k]=v;}
 append(x){x.parent=this;this.children.push(x);}
 replaceChildren(){for(const x of this.children)x.disconnect();this.children=[];}
 disconnect(){this.isConnected=false;this.children.forEach(x=>x.disconnect());}
 addEventListener(k,fn){this.events[k]=fn;}
 focus(){active=this;this.parent?.events.focusin?.({target:this});}
 getClientRects(){return this.isConnected?[{}]:[];}
 querySelector(sel){return sel==='[tabindex="0"]'?this.children.find(e=>e.tabIndex===0):this.children.find(e=>e.dataset.square===sel.match(/data-square="(.+)"/)?.[1]);}
}
const host=new E(),selectors=['.club-board','.club-time','h3','.club-task','.club-response','.club-buttons'];
let map;
Object.defineProperty(host,'innerHTML',{set(){if(map)Object.values(map).forEach(n=>n.disconnect());map=Object.fromEntries(selectors.map(k=>[k,new E()]));}});
host.querySelector=s=>map[s];host.closest=()=>null;
const context={window:{},document:{createElement:()=>new E()},requestAnimationFrame:cb=>raf.push(cb)};
vm.runInNewContext(src,context);const flush=()=>{while(raf.length)raf.shift()();};
const open=()=>context.window.SchoolChessClub.open({host,dayNumber:1,exit:()=>exited++,onMate:()=>mates++,motionAllowed:()=>false});
const board=()=>map['.club-board'],next=()=>map['.club-buttons'].children[0];
function expectCursor(sq){assert.equal(active.dataset.square,sq);assert.deepEqual(board().children.filter(b=>b.tabIndex===0).map(b=>b.dataset.square),[sq]);}
function key(k,handled=true){
 let prevented=false,stopped=false;
 board().events.keydown({key:k,target:active,preventDefault(){prevented=true;},stopPropagation(){stopped=true;}});
 assert.equal(prevented,handled,k);assert.equal(stopped,handled,k);
}
function choose(sq){const b=board().querySelector('[data-square="'+sq+'"]');b.focus();b.onclick();}
function pass(sq){choose(sq);assert.equal(active,next());assert.equal(next().hidden,false);assert.equal(board().children.filter(b=>b.tabIndex===0).length,0);assert.ok(board().children.every(b=>b.disabled));next().onclick();flush();}
open();flush();assert.equal(board().children.length,64);expectCursor('a1');
key('ArrowLeft');expectCursor('a1');key('ArrowDown');expectCursor('a1');key('ArrowRight');expectCursor('b1');key('ArrowUp');expectCursor('b2');
key('End');expectCursor('h2');key('ArrowRight');expectCursor('h2');key('Home');expectCursor('a2');
for(const k of ['Tab','Enter',' ','Escape'])key(k,false);
choose('e4');expectCursor('e4');assert.ok(map['.club-response'].textContent);
pass('a8');assert.equal(mates,1);expectCursor('d5');pass('e7');assert.equal(mates,1);expectCursor('g6');pass('g7');assert.equal(mates,2);
assert.equal(active,next());assert.equal(next().hidden,false);next().onclick();flush();expectCursor('a1');assert.equal(mates,2);pass('a8');assert.equal(mates,3);
map['.club-buttons'].children[1].onclick();assert.equal(exited,1);
// A queued redraw from a disconnected workshop must not steal focus back.
open();Object.values(map).forEach(n=>n.disconnect());const previous=active;flush();assert.equal(active,previous);
console.log('PASS chess keyboard: one tab stop, all arrows/edges, Home/End, native keys, pointer, three puzzles, restart and focus lifecycle.');
