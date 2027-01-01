/* Fake DOM/media for deterministic interaction checks. No fetching or autoplay. */
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const DIST=path.resolve(process.argv[2]||path.join(__dirname,'../docs'));
const API=require(path.join(DIST,'newyear-party.js'));
assert.equal(new Date(API.TARGET).toISOString(),'2026-12-31T23:00:00.000Z');
assert.deepEqual(API.split(90061),[1,1,1,1]);assert.equal(API.TRACKS.length,5);
class Node {
 constructor(tag='node'){this.tagName=tag.toUpperCase();this.children=[];this.handlers={};this.hidden=false;this.open=false;this.textContent='';this.value='';this.attributes={};this.style={setProperty(){}};}
 addEventListener(k,f){(this.handlers[k]??=[]).push(f);}
 removeEventListener(k,f){this.handlers[k]=(this.handlers[k]||[]).filter(g=>g!==f);}
 emit(k,e={}){for(const f of this.handlers[k]||[])f({target:this,...e});}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(k,v){this.attributes[k]=v;if(k==='id')this.id=v;}
 removeAttribute(k){delete this.attributes[k];}
 showModal(){this.open=true;}
 close(){this.open=false;this.emit('close');}
 remove(){this.removed=true;}
 focus(){this.focused=true;}
}
function walk(node,fn){if(fn(node))return node;for(const c of node.children||[]){const result=walk(c,fn);if(result)return result;}return null;}
class Media extends Node{
 constructor(){super('audio');this.paused=true;this.volume=1;this.muted=false;this.src='';this.currentTime=0;this.calls=0;}
 play(){this.calls++;this.paused=false;this.emit('playing');return Promise.resolve();}
 pause(){this.paused=true;}
}
let closed=0,opened=0,joined=0,wall=API.TARGET-6500,now=0,media=null,constructions=0;
const doc=new Node('document');doc.body=new Node('body');doc.createElement=t=>new Node(t);doc.activeElement=new Node('button');
const game=API.create({document:doc,wallNow:()=>wall,audioFactory:()=>{constructions++;return media=new Media();},onOpen(){opened++;},onClose(){closed++;},onJoin(){joined++;}});
const prefs={muted:false,masterVolume:.8,speaking:false,hidden:false,reducedMotion:false};
const tick=(ms=0,patch={})=>{Object.assign(prefs,patch);now+=ms;wall+=ms;game.update({now,...prefs});};
const find=(s,text=true)=>{const n=walk(doc.body,e=>text?e.textContent===s:e.id===s);assert(n,'Missing UI '+s);return n;};
const clk=ms=>{for(let n=0;n<ms/50;n++)tick(50);};
assert.equal(constructions,0);tick();assert(!game.isOpen());assert.equal(doc.body.children.length,0);
const opener=new Node('button');assert(game.open(opener));assert.equal(opened,1);assert.equal(constructions,0);assert(game.isOpen());
assert.equal(game.status().remaining,7);
find('Odtwórz').emit('click');assert.equal(constructions,1);assert.equal(media.src,'party/disco.mp3');assert.equal(media.calls,1);clk(1600);assert(Math.abs(media.volume-.58*.8)<.003);
const normal=media.volume;tick(50,{speaking:true});assert(media.volume<normal&&media.volume>normal*.22);clk(1000);assert(Math.abs(media.volume-normal*.22)<.004);
tick(50,{muted:true});assert(media.muted);tick(50,{muted:false,speaking:false});assert(!media.muted);clk(1000);assert(media.volume>normal*.98);
find('Następny utwór').emit('click');assert.equal(media.src,'party/pop.mp3');assert.equal(media.calls,2);
const selector=find('party-track',false);selector.value='2';selector.emit('change');assert.equal(media.src,'party/electro.mp3');assert.equal(media.calls,3);
media.emit('ended');assert.equal(media.src,'party/funiculi.mp3');assert.equal(media.calls,4);assert.equal(game.status().bpm,132);
media.emit('ended');assert.equal(media.src,'party/auld-lang-syne-2027.mp3');assert.equal(media.calls,5);assert.equal(game.status().bpm,118);
media.emit('ended');assert.equal(media.src,'party/disco.mp3');assert.equal(media.calls,6);
find('Pauza').emit('click');assert(media.paused);assert(!game.status().wants);
find('Następny utwór').emit('click');assert.equal(media.calls,6);assert(!game.status().wants);
find('Odtwórz').emit('click');assert.equal(media.src,'party/pop.mp3');assert.equal(media.calls,7);
clk(4000);assert(game.status().afterMidnight);assert.equal(game.status().remaining,0);assert(game.status().celebrating);const demo=find('Próba odliczania · 10 s');demo.emit('click');assert.equal(game.status().demoRemaining,null,'A second demo cannot overlap the live finale');find('Zamknij pokaz').emit('click');assert(!game.status().celebrating);demo.emit('click');const real=game.status().remaining;assert.equal(game.status().demoRemaining,10);clk(4000);assert(real===0&&game.status().demoRemaining<10);
assert(!find('Szczęśliwego Nowego Roku 2027!').hidden);
clk(7000);assert.equal(game.status().demoRemaining,null);assert(find('Powtórz próbę 10 s'));
find('Idź na imprezę').emit('click');assert(!game.isOpen());assert.equal(joined,1);assert.equal(closed,1);assert(!opener.focused,'Join gives focus control to game navigation');assert(game.status().wants);assert(!media.paused,'Closing party leaves voluntary music playing');
tick(50,{hidden:true});assert(media.paused);assert(!game.status().wants);tick(50,{hidden:false});assert(media.paused);
game.open(opener);assert(game.status().afterMidnight);assert.equal(game.status().remaining,0);if(game.status().celebrating)find('Zamknij pokaz').emit('click');tick(0,{reducedMotion:true});
find('Próba odliczania · 10 s').emit('click');clk(11000);
const confetti=walk(doc.body,e=>e.className==='party-confetti');assert.equal(confetti.children.length,0);
find('Zamknij').emit('click');assert(!game.isOpen());assert(opener.focused);game.dispose();assert(media.paused);
global.SchoolNewYearAudioData={'disco.mp3':'data:audio/mpeg;base64,AAAA'};
const media2=new Media(),offline=API.create({document:doc,wallNow:()=>wall,audioFactory:()=>media2});
const offHost=new Node('document');offHost.body=new Node('body');offHost.createElement=t=>new Node(t);
offline.dispose();
const embedded=API.create({document:offHost,wallNow:()=>wall,audioFactory:()=>media2});embedded.open(opener);
walk(offHost.body,n=>n.textContent==='Odtwórz').emit('click');assert.equal(media2.src,'data:audio/mpeg;base64,AAAA');
embedded.dispose();delete global.SchoolNewYearAudioData;
const freshDoc=new Node('document');freshDoc.body=new Node('body');freshDoc.createElement=t=>new Node(t);
const newMedia=new Media();let newJoin=0;
const fresh=API.create({document:freshDoc,audioFactory:()=>newMedia,onJoin:()=>newJoin++});fresh.open(opener);
assert.equal(newMedia.calls,0);assert(walk(freshDoc.body,n=>n.textContent==='Wielka Arena 2027'));
walk(freshDoc.body,n=>n.textContent==='Idź na imprezę').emit('click');
assert.equal(newJoin,1);assert.equal(newMedia.calls,1);assert(!fresh.isOpen());assert(fresh.status().wants);
newMedia.currentTime=12.5;newMedia.duration=49.66;assert.equal(fresh.status().timeSec,12.5);assert.equal(fresh.status().durationSec,49.66);fresh.dispose();
console.log('PASS: no automatic media, track switches/cycle, ducking + master mute, true Warsaw midnight + separate demo, close/join + focus, visibility pause, reduced-motion confetti.');
const queueDoc=new Node('document');queueDoc.body=new Node('body');queueDoc.createElement=t=>new Node(t);
const player=new Media(),queue=API.create({document:queueDoc,audioFactory:()=>player});
queue.open(opener);
const picker=walk(queueDoc.body,n=>n.id==='party-files');
const song=name=>Object.assign(new Blob(['test'],{type:'audio/mpeg'}),{name});
picker.files=[song('A.mp3'),song('B.mp3')];picker.emit('change');
assert.equal(player.calls,0);assert.equal(queue.status().count,2);assert(queue.status().local);
walk(queueDoc.body,n=>n.textContent==='Odtwórz').emit('click');
assert(player.src.startsWith('blob:'));const first=player.src;
player.emit('ended');assert.equal(queue.status().track,1);assert.notEqual(first,player.src);
picker.files=[song('C.mp3')];picker.emit('change');assert.equal(queue.status().count,3);assert.equal(queue.status().track,1);
player.emit('error');assert.equal(queue.status().track,2);
player.emit('ended');assert.equal(queue.status().track,0);
walk(queueDoc.body,n=>n.id==='party-reset').emit('click');
assert(!queue.status().local);assert.equal(queue.status().count,5);assert.equal(player.src,'party/disco.mp3');queue.dispose();
console.log('PASS: local playlist, append, advance, skip error, wrap and return to concert.');

const pdDoc=new Node('document');pdDoc.body=new Node('body');pdDoc.createElement=t=>new Node(t);
const pdMedia=new Media(),pdGame=API.create({document:pdDoc,audioFactory:()=>pdMedia});pdGame.open(opener);
const pdSelect=walk(pdDoc.body,n=>n.id==='party-track');assert.equal(pdSelect.children.length,5);assert.equal(pdMedia.calls,0);
pdSelect.value='4';pdSelect.emit('change');assert.equal(pdMedia.calls,0);assert(!pdGame.status().wants);
walk(pdDoc.body,n=>n.textContent==='Odtwórz').emit('click');assert.equal(pdMedia.src,'party/auld-lang-syne-2027.mp3');assert.equal(pdGame.status().bpm,118);
pdMedia.emit('ended');assert.equal(pdMedia.src,'party/disco.mp3');assert.equal(pdGame.status().bpm,116);
walk(pdDoc.body,n=>n.textContent==='Pauza').emit('click');const pausedCalls=pdMedia.calls;
pdSelect.value='3';pdSelect.emit('change');assert.equal(pdMedia.calls,pausedCalls);assert(!pdGame.status().wants);
walk(pdDoc.body,n=>n.textContent==='Odtwórz').emit('click');assert.equal(pdMedia.src,'party/funiculi.mp3');assert.equal(pdGame.status().bpm,132);pdGame.dispose();
console.log('PASS: five built-in choices, direct selection while paused, no autoplay, exact 118/132 BPM and final-track wrap.');
