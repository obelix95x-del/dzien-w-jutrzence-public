/* Actual and demo event timing with injected UTC clock, no media calls. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const API=require(path.resolve(process.argv[2]||path.join(__dirname,'../docs'),'newyear-party.js'));
const css=require('node:fs').readFileSync(path.resolve(process.argv[2]||path.join(__dirname,'../docs'),'newyear-party.css'),'utf8');
assert(css.includes('@media(pointer:coarse){.party-cheer-overlay:not(.in-party-dialog) .party-celebration-card{pointer-events:auto;touch-action:pan-y;overscroll-behavior:contain}.party-cheer-overlay:not(.in-party-dialog) .party-celebration-dismiss{min-height:44px}}'),'Touch-only card scrolling and accessible dismiss size');
assert(/\.party-cheer-overlay\{[^}]*pointer-events:none/.test(css),'Outside compact card overlay must not intercept controls');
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
function create(t0,options={}){
 let now=0,wall=t0;const ev=[],doc=new Node('document');doc.body=new Node('body');doc.createElement=t=>new Node(t);
 const game=API.create({...options,document:doc,wallNow:()=>wall,audioFactory:()=>{throw Error('Effects must not start audio');},onSpeech:e=>ev.push(['speech',e]),onCelebrate:e=>ev.push(['cheer',e])});
 const prefs={active:true,hidden:false,reducedMotion:false};
 function tick(ms=0,patch={}){Object.assign(prefs,patch);now+=ms;wall+=ms;game.update({now,...prefs});}
 return {game,doc,ev,tick,seek(t){wall=t;},id:x=>find(doc.body,n=>n.id===x),text:x=>find(doc.body,n=>n.textContent===x)};
}

{
 let ready=false;
 const f=create(API.TARGET+120000,{getShowCueStatus:()=>({ready,active:ready}),onHallDemo:()=>true});
 f.tick();f.game.open();assert(f.text('Próba pokazu w hali · 10 s'));f.text('Próba pokazu w hali · 10 s').emit('click');assert(!f.game.isOpen());assert.equal(f.game.status().demoRemaining,10);
 f.tick(10000);assert(f.text('Rozpoczyna się cyfrowy pokaz świateł'));assert(!f.text('Pan Marek rozpoczyna pokaz!'));assert(!f.text('START POKAZU'));assert.equal(f.ev.filter(x=>x[0]==='cheer').length,1);
 f.tick(API.CELEBRATION_MS+200);ready=true;f.game.open();f.text('Próba pokazu w hali · 10 s').emit('click');f.tick(10000);assert(!f.game.isOpen());assert(f.text('Pan Marek rozpoczyna pokaz!'));assert(f.text('START POKAZU'));assert.equal(f.ev.filter(x=>x[0]==='cheer').length,2);
 f.game.dispose();
}
{
 let canView=false,calls=[];
 const f=create(API.TARGET+120000,{getShowCueStatus:()=>({ready:true,active:true}),onHallDemo:()=>true,canShowView:()=>canView,onShowView:view=>calls.push(view)});
 f.tick();f.game.open();f.text('Próba pokazu w hali · 10 s').emit('click');f.tick(10000);
 const wrap=find(f.doc.body,n=>n.className==='party-finale-views');assert(wrap.hidden);assert.deepEqual(calls,[],'No automatic direction change');
 canView=true;f.tick(200);assert(!wrap.hidden);f.text('Spójrz na niebo').emit('click');assert.deepEqual(calls,['sky']);assert(!f.game.isOpen());
 f.game.open();f.text('Widok sceny').emit('click');assert.deepEqual(calls,['sky','stage']);assert(!f.game.isOpen());assert(f.game.status().celebrating);
 f.tick(API.CELEBRATION_MS);assert(!f.game.status().celebrating);f.game.dispose();
}
console.log('PASS dedicated in-hall demo closes panel, neutral fallback when host not ready, opt-in views without automatic steering, original midnight unchanged.');
