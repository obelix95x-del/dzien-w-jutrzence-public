/* A deterministic, DOM-shaped clock for the same WF controller used by the game. */
'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../dist/pe-physics.js');
function workshop(){
  let now=0,id=0, callbacks=new Map(), rewards=0;
  const view={performance:{now:()=>now},requestAnimationFrame:cb=>{callbacks.set(++id,cb);return id;},cancelAnimationFrame:k=>callbacks.delete(k)};
  class El{
    constructor(doc){this.ownerDocument=doc;this.children=[];this.style={};this.events=new Map();this.nodes={};this.classList={toggle(){},remove(){}};}
    addEventListener(k,f){this.events.set(k,f);}removeEventListener(k){this.events.delete(k);}
    setAttribute(k,v){this[k]=v;}append(...els){this.children.push(...els);}replaceChildren(...els){this.children=els;}
    focus(){} querySelector(s){return this.nodes[s]??=new El(this.ownerDocument);}
    flatten(){return [this,...this.children.flatMap(e=>e.flatten())];}
    click(){assert(!this.disabled,'disabled: '+this.textContent);this.events.get('click')();}
  }
  const doc=new El();doc.defaultView=view;doc.hidden=false;doc.createElement=()=>new El(doc);
  const h=new El(doc),run=SchoolPEPhysics.mount(h,{onComplete(){rewards++;}});
  return {find:text=>{const el=h.flatten().find(e=>e.textContent===text);assert(el,text);return el;},
    has:text=>h.flatten().some(e=>e.textContent===text),rewards:()=>rewards,run,doc,pending:()=>callbacks.size,
    advance(ms){now+=ms;let current=callbacks;callbacks=new Map();for(const cb of current.values())cb(now);}};
}
test('manual physics lesson predicts, compares and stops without animation or duplicate credit',()=>{
  const w=workshop(),button=text=>w.find(text).click();
  assert(w.find('Krok po kroku: 1 s').disabled);
  button('B. 2 m/s w lewo');button('Krok po kroku: 1 s');assert(w.has('v = −4 m/s'));
  button('Pokaż: 2 s');assert(w.has('v = −2 m/s'));assert.equal(w.rewards(),0);
  button('Pokaż: 3 s');assert(w.has('x = −9 m'));assert(w.has('v = 0 m/s'));assert.equal(w.rewards(),1);
  assert.equal(w.pending(),0);button('Powtórz próbę');button('C. Piłka stoi');button('Krok po kroku: 1 s');button('Pokaż: 2 s');button('Pokaż: 3 s');
  assert.equal(w.rewards(),1);w.run.destroy();assert(!w.doc.events.has('visibilitychange'));
});
test('hiding a playing workshop freezes the experiment until explicit resume; disposal cancels RAF',()=>{
  const w=workshop(),button=text=>w.find(text).click();
  button('B. 2 m/s w lewo');button('Uruchom animację');w.advance(1000);assert(w.has('t = 1,0 s'));
  w.doc.hidden=true;w.doc.events.get('visibilitychange')();assert.equal(w.pending(),0);
  w.advance(120000);assert(w.has('t = 1,0 s'));assert.equal(w.rewards(),0);
  w.doc.hidden=false;button('Wznów animację');w.advance(1000);assert(w.has('t = 2,0 s'));w.advance(1100);assert(w.has('t = 2,0 s'));
  w.advance(2000);assert.equal(w.rewards(),1);assert(w.has('t = 3,0 s'));
  button('Powtórz próbę');button('C. Piłka stoi');button('Uruchom animację');w.run.destroy();
  w.advance(60000);assert.equal(w.pending(),0);assert.equal(w.rewards(),1);
});
