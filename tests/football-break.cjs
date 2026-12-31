/* node tests/football-break.cjs — model/conservation checks, mounted component & real simulator. */
"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
const dist=path.resolve(__dirname,"../docs"),api=require(path.join(dist,"football-break.js")),g=api.createGame();
const first=g.state();first.covered[0]=6;assert.deepEqual(g.state().covered,[2,5]);assert.deepEqual(g.state().history,[]);
assert(!g.shoot());assert(!g.next());for(const i of [undefined,0,7,-1,1.1,null,"3",false,{},Infinity])assert(!g.select(i));
assert(g.toggle());assert.deepEqual(g.state().covered,[3,6]);assert(g.toggle());assert.equal(g.state().feints,2);
assert(g.select(2));assert.equal(g.shoot().goal,false);assert.equal(g.state().points,0);assert(!g.shoot());assert(!g.select(5));assert(!g.toggle());
const copy=g.state();copy.history[0].goal=true;assert.equal(g.state().history[0].goal,false);assert(g.next());assert.equal(g.state().selected,null);
g.reset();
for(const [i,id] of [6,3,1,2,6].entries()){
 const s=g.state();assert.equal(s.round,i+1);assert.equal(s.target,id);
 if(s.covered.includes(id))assert(g.toggle());
 assert(!g.state().covered.includes(id));g.select(id);const r=g.shoot();assert.equal(r.points,2);r.goal=false;assert(g.state().history[i].goal);
 if(i<4)assert(g.next());else assert(!g.next());
}
assert.deepEqual([g.state().goals,g.state().targets,g.state().points,g.state().feints,g.state().phase],[5,5,10,0,"done"]);
assert(!g.shoot());assert(!g.toggle());assert(!g.select(1));g.reset();
// For every shot in every round with either keeper stance when a feint is available,
// the displayed covered zones and target predict the result exactly: no invisible RNG.
for(let round=0;round<5;round++)for(const toggle of [false,true])for(let id=1;id<=6;id++){
 const m=api.createGame();for(let j=0;j<round;j++){m.select(2);m.shoot();m.next();}
 if(toggle)m.toggle();const s=m.state();m.select(id);const r=m.shoot();assert.equal(r.goal,!s.covered.includes(id));
 assert.equal(r.target,r.goal&&s.target===id);assert.equal(r.points,(+r.goal)+(+r.target));assert.equal(m.state().attempts,round+1);
 assert.equal(m.state().feints,toggle?1:2);
}
for(let j=0;j<2;j++){g.toggle();g.select(1);g.shoot();g.next();}assert.equal(g.state().feints,0);assert(!g.toggle());
console.log("Passed: all 60 sector/stance outcomes, visible coverage, attainable 10/10, feint budget, scoring, immutable snapshots, invalid/repeated input and reset.");

const doc={activeElement:null,createElement(tag){return new Node(tag);}};
class Node{
 constructor(tag){Object.assign(this,{tag,style:{},attrs:{},events:new Map(),dataset:{},children:[],ownerDocument:doc,parentNode:null,textContent:"",className:"",hidden:false,disabled:false});}
 setAttribute(k,v){this.attrs[k]=String(v);}
 append(...kids){for(const k of kids){this.children.push(k);k.parentNode=this;}}
 replaceChildren(...kids){for(const k of this.children)k.parentNode=null;this.children=[];this.append(...kids);}
 remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null;}}
 focus(){doc.activeElement=this;}
 addEventListener(name,fn){this.events.set(name,fn);}
 removeEventListener(name,fn){if(this.events.get(name)===fn)this.events.delete(name);}
 click(){if(!this.disabled&&!this.hidden)this.events.get("click")?.();}
 all(){return [this,...this.children.flatMap(n=>n.all())];}
}
require(path.join(dist,"sim.js"));const sim=global.SchoolSim.create(null),host=doc.createElement("main"),summaries=[],credits=[];
let exits=0;
const start=()=>api.mount(host,{onClose(){exits++;},onComplete(s){summaries.push(s);const v=sim.markActivity("gym");credits.push(v.xpEarned);return v;}});
const cl=(c)=>host.all().find(n=>n.className.split(/\s+/).includes(c));
const sector=id=>host.all().find(n=>n.dataset.sector===String(id));
const keyboard=(key,extra={})=>{const e={key,preventDefault(){this.defaultPrevented=true;},stopPropagation(){this.stopped=true;},...extra};host.children[0].events.get("keydown")?.(e);return e;};
function perfect(){
 for(const [i,id] of [6,3,1,2,6].entries()){
  if(i===1||i===3)cl("sf-toggle").click();
  if(i%2===0){assert(keyboard(String(id)).defaultPrevented);assert.equal(doc.activeElement,cl("sf-shoot"));}else sector(id).click();
  assert.equal(sector(id).attrs["aria-pressed"],"true");assert(!sector(id).attrs["aria-label"].includes("bronione"));
  cl("sf-shoot").click();assert.match(cl("sf-status").textContent,/Gol w cel/);assert(!keyboard("3").defaultPrevented);
  if(i<4){assert.equal(doc.activeElement,cl("sf-next"));cl("sf-next").click();assert.equal(doc.activeElement,sector(1));}
 }
 assert.equal(doc.activeElement,cl("sf-again"));assert.match(cl("sf-status").textContent,/Koniec serii: 5\/5/);assert.equal(cl("sf-score").textContent,"10 / 10 pkt");
}
let widget=start();assert.equal(doc.activeElement,sector(1));assert(cl("sf-shoot").disabled);assert.equal(cl("sf-status").attrs["role"],"status");
for(const ext of [{ctrlKey:true},{metaKey:true},{repeat:true},{shiftKey:true},{altKey:true},{defaultPrevented:true}]){const event=keyboard("3",ext);assert(!event.stopped);}
for(const invalid of ["q","0","7","Enter","Escape","ArrowLeft","¹"])assert(!keyboard(invalid).stopped);
assert(cl("sf-shoot").disabled);assert.match(sector(2).attrs["aria-label"],/bronione/);assert.match(sector(6).attrs["aria-label"],/cel/);
cl("sf-toggle").click();assert.match(sector(2).attrs["aria-label"],/wolne/);cl("sf-toggle").click();
sector(2).click();cl("sf-shoot").click();assert.match(cl("sf-status").textContent,/Obrona/);assert.equal(cl("sf-score").textContent,"0 / 10 pkt");
const stale=cl("sf-next");cl("sf-exit").click();assert.equal(host.children.length,0);stale.click();widget.destroy();assert.deepEqual(credits,[]);
widget=start();perfect();assert.deepEqual(credits,[2]);assert.equal(summaries.length,1);assert.deepEqual(summaries[0],{goals:5,targets:5,points:10,attempts:5});
assert.equal(cl("sf-toggle").hidden,true);cl("sf-again").click();assert(!cl("sf-toggle").hidden);perfect();assert.deepEqual(credits,[2]);cl("sf-exit").click();assert.equal(exits,2);
widget=start();perfect();assert.deepEqual(credits,[2,0]);assert.equal(sim.state.grades.length,0);assert.equal(sim.state.xp,2);const old=host.children[0];widget.destroy();assert(!old.events.has("keydown"));assert.equal(host.children.length,0);
const css=fs.readFileSync(path.join(dist,"football-break.css"),"utf8");assert.match(css,/prefers-reduced-motion:\s*reduce/);
console.log("Passed mounted component: keyboard/button controls and guardrails, focus/retry/unmount, real simulator gym XP +2 then +0 only, no grades, goal status and reduced-motion style.");
