/* Deterministic host-call regression for steady music and speech; no actual playback. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
function load(name,baseline=false){
 const text=baseline?cp.execFileSync('git',['show','HEAD:docs/'+name],{cwd:root,encoding:'utf8'}):fs.readFileSync(path.join(root,'docs',name),'utf8');
 const sandbox={module:{exports:{}},console};vm.runInNewContext(text,sandbox,{filename:name});return sandbox.module.exports;
}
class Node {
 constructor(tag='node'){this.tagName=tag.toUpperCase();this.children=[];this.handlers={};this.hidden=false;this.open=false;this.textContent='';this.value='';this.attributes={};this.style={setProperty(){}};}
 addEventListener(k,f){(this.handlers[k]??=[]).push(f);}
 removeEventListener(k,f){this.handlers[k]=(this.handlers[k]||[]).filter(g=>g!==f);}
 emit(k,e={}){for(const f of this.handlers[k]||[])f({target:this,...e});}
 append(...nodes){for(const node of nodes)node.parentNode=this;this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(k,v){this.attributes[k]=v;if(k==='id')this.id=v;}
 removeAttribute(k){delete this.attributes[k];}
 showModal(){this.open=true;}
 close(){this.open=false;this.emit('close');}
 remove(){}
 focus(){}
}
function find(node,fn){if(fn(node))return node;for(const c of node.children||[]){const result=find(c,fn);if(result)return result;}return null;}
class Media extends Node{
 constructor(){super('audio');this.paused=true;this.level=1;this.silent=false;this.count={volume:0,muted:0};this.src='';this.currentTime=0;}
 get volume(){return this.level;}
 set volume(v){this.level=v;this.count.volume++;}
 get muted(){return this.silent;}
 set muted(v){this.silent=v;this.count.muted++;}
 play(){this.paused=false;this.emit('playing');return Promise.resolve();}
 pause(){this.paused=true;}
}
function diff(media,start){return {volume:media.count.volume-start.volume,muted:media.count.muted-start.muted};}
function processParty(api){
 const doc=new Node('document');doc.body=new Node('body');doc.createElement=t=>new Node(t);
 let now=0;const media=new Media(),game=api.create({document:doc,wallNow:()=>api.TARGET+120000+now,audioFactory:()=>media});
 let opts={active:true,masterVolume:.8,speaking:false,hidden:false,muted:false};
 const tick=(n=1,patch={})=>{Object.assign(opts,patch);for(let i=0;i<n;++i){now+=1000/60;game.update({now,...opts});}};
 game.open();const play=find(doc.body,e=>e.textContent==='Odtw\u00f3rz');assert(play);play.emit('click');
 tick(180);assert.equal(media.volume,.58*.8);const start={...media.count};tick(300);
 const stable=diff(media,start);
 tick(60,{speaking:true});assert(media.volume<.58*.8*.3);tick(180,{speaking:false});assert.equal(media.volume,.58*.8);
 tick(1,{muted:true});assert(media.muted);
 tick(1,{muted:false});assert(!media.muted);
 tick(1,{hidden:true});assert(media.paused);game.dispose();return stable;
}
function processSpeech(api){
 let media;const game=api.create({audioFactory:()=>media=new Media()});assert(game.start('speech',{allowed:true,level:.4}));const start={...media.count};
 for(let i=0;i<300;++i)game.update({volume:.4});
 const stable=diff(media,start);
 game.update({volume:.2,muted:false});assert.equal(media.volume,.2);game.update({volume:.2,muted:true});assert.equal(media.volume,0);game.update({volume:.2,muted:false});assert.equal(media.volume,.2);game.update({hidden:true});assert(media.paused);assert(!game.status().playing);return stable;
}
const current={party:processParty(load('newyear-party.js')),speech:processSpeech(load('newyear-announcements.js'))};
assert.deepEqual(current,{party:{volume:0,muted:0},speech:{volume:0,muted:0}});
console.log('PASS steady 300 frames: music and speech same-value setters suppressed; live volume, duck, hidden pause and mute transitions still work',JSON.stringify(current));
if(process.argv.includes('--compare-head')){
 const before={party:processParty(load('newyear-party.js',true)),speech:processSpeech(load('newyear-announcements.js',true))};
 console.log('Baseline 300 frames:',JSON.stringify(before));
}
