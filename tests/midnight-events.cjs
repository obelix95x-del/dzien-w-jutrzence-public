/* Actual and demo event timing with injected UTC clock, no media calls. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const API=require(path.resolve(process.argv[2]||path.join(__dirname,'../docs'),'newyear-party.js'));
class Node{
 constructor(tag){this.tagName=String(tag||'div').toUpperCase();this.children=[];this.handlers={};this.hidden=false;this.open=false;this.textContent='';this.value='';this.style={setProperty(){}};}
 addEventListener(k,f){(this.handlers[k]??=[]).push(f);}removeEventListener(k,f){this.handlers[k]=(this.handlers[k]||[]).filter(g=>g!==f);}
 emit(k,e={}){for(const f of this.handlers[k]||[])f({target:this,...e});}
 append(...nodes){for(const n of nodes){if(n.parentNode)n.parentNode.children=n.parentNode.children.filter(c=>c!==n);n.parentNode=this;this.children.push(n);}}
 replaceChildren(...nodes){this.children=[];this.append(...nodes);}
 setAttribute(k,v){if(k==='id')this.id=v;}
 showModal(){this.open=true;}close(){this.open=false;this.emit('close');}
 remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this);}
 focus(){}
}
const find=(e,fn)=>fn(e)?e:e.children.map(c=>find(c,fn)).find(Boolean);
function create(t0){
 let now=0,wall=t0;const ev=[],doc=new Node('document');doc.body=new Node('body');doc.createElement=t=>new Node(t);
 const game=API.create({document:doc,wallNow:()=>wall,audioFactory:()=>{throw Error('Effects must not start audio');},onSpeech:e=>ev.push(['speech',e]),onCelebrate:e=>ev.push(['cheer',e])});
 const prefs={active:true,hidden:false,reducedMotion:false};
 function tick(ms=0,patch={}){Object.assign(prefs,patch);now+=ms;wall+=ms;game.update({now,...prefs});}
 return {game,doc,ev,tick,seek(t){wall=t;},id:x=>find(doc.body,n=>n.id===x),text:x=>find(doc.body,n=>n.textContent===x)};
}
// Closed party UI, normal active game: one minute speech, then visual cheer.
{
 const f=create(API.TARGET-60500);f.tick();assert.equal(f.ev.length,0);assert(!f.game.isOpen());
 f.tick(499);assert.equal(f.ev.length,0);f.tick(151);assert.equal(f.ev.length,1);assert.equal(f.ev[0][0],'speech');assert.equal(f.ev[0][1].demo,false);assert(f.ev[0][1].offsetSec>=0&&f.ev[0][1].offsetSec<1);
 assert.equal(f.id('party-speech-notice').hidden,false);assert.equal(f.id('party-speech-notice').textContent,'Przemowa dyrektora w grze do północy');
 f.tick(59849);assert.equal(f.ev.length,1);f.tick(151);assert.equal(f.ev.length,2);assert.equal(f.ev[1][0],'cheer');assert.equal(f.ev[1][1].demo,false);
 const panel=f.id('party-cheer-overlay');assert(panel&&!panel.hidden);assert(!f.game.isOpen());assert(f.id('party-speech-notice').hidden);
 assert(f.text('Pan Marek rozpoczyna pokaz!'));assert(f.text('START POKAZU'));assert(f.text('CYFROWY POKAZ ŚWIATEŁ'));assert(find(f.doc.body,n=>n.className==='party-launch-arm'));assert(f.text('SIUUUU!'));assert(f.text('2027'));const fx=find(f.doc.body,n=>n.className==='party-fireworks');assert.equal(fx.children.length,12);assert(fx.children.every(n=>n.className==='party-finale-glimmer'));assert.equal(f.game.status().celebrationElapsedSec,0);
 f.text('Zamknij pokaz').emit('click');assert(panel.hidden);assert(!f.game.status().celebrating);
 f.game.open();f.game.dispose();assert.equal(f.ev.length,2);
}
// Late entry during the last minute gets an offset, initial post-midnight entry no event.
{
 const f=create(API.TARGET-23500);f.tick();assert.equal(f.ev.length,1);assert.equal(f.ev[0][1].offsetSec,36.5);f.tick(23500);assert.equal(f.ev.length,2);
 f.seek(API.TARGET-5000);f.tick(500);f.tick(5000);assert.equal(f.ev.length,2,'A clock correction cannot duplicate events.');f.game.dispose();
 const late=create(API.TARGET+1);late.tick();late.game.open();late.tick(1000);assert.equal(late.ev.length,0);assert(late.game.status().afterMidnight);late.game.dispose();
}
{
 const f=create(API.TARGET-1000);f.tick(0,{hidden:true});assert.equal(f.ev.length,0);f.tick(1500);assert.equal(f.ev.length,0);f.tick(200,{hidden:false});assert.equal(f.ev.length,1);assert.equal(f.ev[0][0],'cheer');f.game.dispose();
}
// Full demo works before/after real midnight and stays a demo even when its menu closes.
{
 const f=create(API.TARGET+60000);f.tick();f.game.open();f.text('Próba: przemowa + pokaz (60 s)').emit('click');assert.deepEqual(f.ev.map(x=>[x[0],x[1].demo]),[['speech',true]]);
 assert.equal(f.game.status().demoRemaining,60);f.text('Zamknij').emit('click');assert(!f.game.isOpen());
 f.tick(59000);assert.equal(f.ev.length,1);f.tick(1000);assert.deepEqual(f.ev.map(x=>[x[0],x[1].demo]),[['speech',true],['cheer',true]]);assert(!f.id('party-cheer-overlay').hidden);f.tick(10000);assert(!f.id('party-cheer-overlay').hidden);assert.equal(f.game.status().celebrationElapsedSec,10);f.tick(12100);assert(!f.id('party-cheer-overlay').hidden);assert(f.text('3 / 4 · Korony światła'));f.tick(10000);assert(!f.id('party-cheer-overlay').hidden);assert(f.text('4 / 4 · Złoty finał'));f.tick(9700);assert(!f.id('party-cheer-overlay').hidden);f.tick(300);assert(f.id('party-cheer-overlay').hidden);assert.equal(f.game.status().celebrationElapsedSec,null);
 f.game.open();f.text('Powtórz próbę 10 s').emit('click');f.tick(10000,{reducedMotion:true});assert.equal(f.ev.length,3);assert.equal(f.ev[2][0],'cheer');assert.equal(f.ev[2][1].demo,true);
 const fx=find(f.doc.body,n=>n.className==='party-fireworks static');assert(fx&&fx.children.length===12);assert(find(f.doc.body,n=>n.className==='party-launch-vignette static'));assert(f.text('START POKAZU'));assert(fx.children.every(n=>n.className==='party-static-star'));f.game.dispose();
}
console.log('PASS actual one-minute speech, late-entry offset, closed-dialog midnight effect, one-shot, no surprise after midnight, hidden/visible, full speech demo, quick demo, reduced motion and auto-hide.');
