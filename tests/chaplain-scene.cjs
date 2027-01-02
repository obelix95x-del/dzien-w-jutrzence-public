'use strict';
const assert=require('node:assert/strict');
const {mount,advance,moments}=require('../docs/chaplain-scene.js');
const states=Object.keys(moments);const reached=new Set(['welcome']),q=['welcome'];while(q.length){const s=q.shift(),m=moments[s];assert.ok(Object.isFrozen(m));for(const [id,,to] of m.actions){assert.ok(states.includes(to));assert.equal(advance(s,id),to);if(!reached.has(to)){reached.add(to);q.push(to);}}}
assert.equal(reached.size,states.length);assert.equal(advance('welcome','unknown'),'welcome');assert.equal(advance('__proto__','join'),'welcome');assert.equal(advance('toString','join'),'welcome');assert.equal(advance('welcome','join'),'intention');assert.equal(advance('welcome','observe'),'observe');
assert.ok(moments.observe.lines.some(([speaker,text])=>speaker==='Chętni uczniowie'&&text==='Amen.'));assert.equal(moments.own.phase,'prayer');assert.equal(moments.company.phase,'silence');assert.ok(moments.company.caption.includes('Nie zaczyna modlitwy'));
class Element{constructor(tag,doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];this.attrs={};this.dataset={};this.hidden=false;this.parentNode=null;this.textContent='';}setAttribute(k,v){this.attrs[k]=String(v);}append(...nodes){for(const node of nodes){node.parentNode=this;this.children.push(node);}}replaceChildren(...nodes){for(const c of this.children)c.parentNode=null;this.children=[];this.append(...nodes);}remove(){const p=this.parentNode;if(!p)return;p.children=p.children.filter(n=>n!==this);this.parentNode=null;}focus(){this.ownerDocument.activeElement=this;}}
const doc={activeElement:null,createElement:t=>new Element(t,doc),defaultView:{matchMedia:()=>({matches:true})}};
const flatten=a=>[a,...a.children.flatMap(flatten)];const host=doc.createElement('main');let tracks=[],stops=0,exits=0;
global.SchoolChaplainArt={mount(el,opts){assert.equal(opts.reducedMotion,true);assert.equal(el.attrs['aria-hidden'],'true');return {setPhase(phase){tracks.push(phase);},dispose(){stops++;}};}};
const action=(id)=>{const a=flatten(host).find(x=>x.dataset.cpAction===id);assert.ok(a,id);return a;};const pick=(id)=>action(id).onclick();
function start(){return mount(host,{reducedMotion:true,onClose:()=>exits++});}
let scene=start();assert.deepEqual(tracks,['invitation']);const obsolete=action('observe');pick('join');assert.equal(host.children[0].dataset.cpState,'intention');obsolete.onclick();assert.equal(host.children[0].dataset.cpState,'intention');pick('own');pick('next');assert.ok(flatten(host).some(x=>x.textContent==='Amen.'));pick('quiet');pick('finish');assert.deepEqual(tracks,['invitation','listen','prayer','prayer','silence','closing']);pick('exit');assert.equal(host.children.length,0);scene.dispose();scene.destroy();assert.equal(exits,1);assert.equal(stops,1);
tracks=[];scene=start();pick('observe');pick('finish');pick('exit');assert.deepEqual(tracks,['invitation','silence','closing']);
tracks=[];scene=start();pick('talk');pick('worry');pick('company');pick('done');pick('exit');assert.deepEqual(tracks,['invitation','listen','listen','silence','closing']);assert.equal(stops,3);assert.equal(exits,3);
// An immediately declined invitation never enters a prayer state, even on a late click.
tracks=[];scene=start();const late=action('join');pick('exit');late.onclick();assert.equal(host.children.length,0);assert.deepEqual(tracks,['invitation']);
// A stale component destructor must not clear a newer screen's contents.
scene=start();const newer=doc.createElement('article');host.replaceChildren(newer);scene.dispose();assert.equal(host.children[0],newer);
// Fully operable text path if rendering is unavailable.
global.SchoolChaplainArt={mount(){throw Error('GPU not available');}};scene=start();assert.equal(flatten(host).find(x=>x.className==='cm-art').hidden,true);pick('talk');pick('help');pick('thanks');pick('exit');
assert.equal(exits,5);
const routes={welcome:[]},todo=['welcome'];while(todo.length){const key=todo.shift();for(const [id,,to] of moments[key].actions){if(!Object.hasOwn(routes,to)){routes[to]=[...routes[key],id];todo.push(to);}}}
for(const key of states){scene=start();for(const id of routes[key])pick(id);assert.equal(host.children[0].dataset.cpState,key);assert.equal(action('exit').type,'button');pick('exit');assert.equal(host.children.length,0);}
console.log(`PASS fictional chaplain: all ${states.length} moments reachable and exitable, voluntary group prayer or silent observation, nonreligious chat, renderer cleanup and text-only fallback.`);
