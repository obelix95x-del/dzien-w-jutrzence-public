/* Deterministic UI transaction test for the actual inline designer scripts.
 * DOM/pointer/storage doubles verify mutation and node identity, not browser
 * hit-testing or real pointer geometry (covered by browser QA separately). */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const file=path.resolve(__dirname,'../dist/projektant.html'),KEY='Pracownia.FikcyjnaSala.v1';
function rig(){
 const nodes=new Map(),storage=new Map(),writes=[],listeners=new Map(),windowListeners=new Map();let document,draws=0,ctm=true,captured=null,downloads=0,prints=0;
 class Node{
  constructor(id=''){this.id=id;this.style={};this.children=[];this.parent=null;this.isConnected=true;this.dataset={};this.hidden=false;this.value='';this.checked=id==='snap';this.attributes={};this.classNames=new Set();this.classList={toggle:(name,on)=>on?this.classNames.add(name):this.classNames.delete(name)};this.events=new Map();this.textContent='';}
  append(...children){for(const c of children){if(c instanceof Node){c.parent=this;c.isConnected=true}this.children.push(c)}}
  add(node){this.append(node)}
  replaceChildren(...children){for(const c of this.children)if(c instanceof Node)c.isConnected=false;this.children=[];this.append(...children)}
  setAttribute(name,value){this.attributes[name]=String(value)}
  getAttribute(name){return this.attributes[name]??null}
  addEventListener(name,fn){this.events.set(name,fn)}
  focus(){document.activeElement=this}
  scrollIntoView(){}
  contains(node){for(let n=node;n;n=n.parent)if(n===this)return true;return false}
  closest(selector){return selector==='[data-key]'&&this.dataset.key?this:null}
  querySelectorAll(selector){return selector==='[data-key]'?this.children.filter(n=>n.dataset?.key):[]}
  querySelector(selector){const key=selector.match(/^\[data-key="(\d+)"\]$/)?.[1];return this.children.find(n=>n.dataset?.key===key)||null}
  set innerHTML(html){this._html=html;if(this.id!=='stage')return;draws++;const groups=[];for(const m of html.matchAll(/<g data-key="(\d+)" transform="([^"]+)"/g)){const g=new Node();g.dataset.key=m[1];g.setAttribute('transform',m[2]);groups.push(g)}this.replaceChildren(...groups)}
  get innerHTML(){return this._html||''}
  createSVGPoint(){return {x:0,y:0,matrixTransform(){return {x:this.x/100,y:this.y/100}}}}
  getScreenCTM(){return ctm?{inverse(){return {}}}:null}
  setPointerCapture(id){captured=id}
  hasPointerCapture(id){return captured===id}
  releasePointerCapture(id){captured=null;this.onlostpointercapture?.({pointerId:id})}
  remove(){}
  click(){this.onclick?.()}
 }
 const node=id=>{if(!nodes.has(id))nodes.set(id,new Node(id));return nodes.get(id)};
 document={getElementById:node,createElement:tag=>new Node(tag),createElementNS:(_,tag)=>new Node(tag),querySelectorAll:()=>[],createTextNode:text=>({textContent:text}),addEventListener:(name,fn)=>listeners.set(name,fn),body:new Node('body'),activeElement:null,hidden:false};
 for(const id of ['partname','edit-plan','px','py','colors','rotate','copy','del'])node('props').append(node(id));
 const context=vm.createContext({document,localStorage:{getItem:key=>storage.get(key)??null,setItem(key,value){storage.set(key,String(value));writes.push(value);}},structuredClone,console,setTimeout:()=>0,
 Option:class{constructor(text,value){this.text=text;this.value=value}},window:{print(){prints++},confirm:()=>true,addEventListener:(name,fn)=>windowListeners.set(name,fn)},
 Blob:class{},URL:{createObjectURL:()=>{downloads++;return ''},revokeObjectURL(){}}});
 for(const script of fs.readFileSync(file,'utf8').matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi))vm.runInContext(script[1],context);
 const run=code=>vm.runInContext(code,context),state=()=>JSON.parse(run('JSON.stringify(state)')),stage=node('stage');
 return {node,document,windowListeners,listeners,storage,writes,run,state,stage,draws:()=>draws,ctm:value=>{ctm=value},captured:()=>captured,downloads:()=>downloads,prints:()=>prints};
}
const r=rig(),stage=r.stage,desk=r.state().furniture.find(o=>o.type==='desk'),find=()=>r.state().furniture.find(o=>o.id===desk.id),g=()=>stage.querySelector(`[data-key="${desk.id}"]`);
function event(x,y,id=7,target=g(),pointerType='mouse'){return {clientX:x*100,clientY:y*100,pointerId:id,target,button:0,pointerType,isPrimary:true,preventDefault(){this.prevented=true}}}
function snapshot(){return {state:r.state(),raw:r.storage.get(KEY),writes:r.writes.length,revision:r.run('editRevision'),before:r.run('before.length'),after:r.run('after.length'),sequence:r.run('seql')}}
function drag(dx=.75,dy=.5){const p=find(),hit=g();stage.onpointerdown(event(p.x,p.y));assert(r.run('!!move'));assert.equal(g(),hit,'hit target must stay connected through pointerdown');const group=g(),started=r.draws();stage.onpointermove(event(p.x+dx,p.y+dy));assert.equal(r.draws(),started,'drag may update transform but never rebuild full scene');assert.equal(g(),group,'dragged SVG group retains identity');assert.notEqual(find().x,p.x);return {p,group}}
const first=snapshot(),gesture=drag();assert.equal(r.writes.length,first.writes);assert.equal(r.run('before.length'),first.before);assert.match(gesture.group.getAttribute('transform'),/translate\(/);
stage.onpointerup(event(gesture.p.x+.75,gesture.p.y+.5));assert.equal(g(),gesture.group,'commit must not detach the original touch target');assert.equal(r.writes.length,first.writes+1);assert.equal(r.run('editRevision'),first.revision+1);assert.equal(r.run('before.length'),first.before+1);assert.equal(r.run('move'),null);assert.equal(r.captured(),null);
stage.onlostpointercapture({pointerId:7});assert.equal(r.writes.length,first.writes+1);
// Cancel/lost capture/pagehide/blur/Escape roll back a provisional move; no
// history or durable writes, including the bounded ID allocator cursor.
for(const cancel of [()=>stage.onpointercancel({pointerId:7}),()=>stage.onlostpointercapture({pointerId:7}),()=>r.windowListeners.get('pagehide')(),()=>r.windowListeners.get('blur')(),()=>stage.events.get('keydown')({target:stage,key:'Escape',preventDefault(){}})]){
 const before=snapshot();drag(-.75,-.5);cancel();assert.deepEqual(snapshot(),before);assert.equal(r.run('move'),null);
}
// Singular/unavailable CTM never writes non-finite coordinates.
{const before=snapshot();r.ctm(false);const p=find();stage.onpointerdown(event(p.x,p.y));assert.equal(r.run('move'),null);assert.deepEqual(snapshot(),before);r.ctm(true);drag(-.75,.5);r.ctm(false);stage.onpointermove(event(4,4));assert.deepEqual(snapshot(),before);r.ctm(true);}
// A second UI command cannot mutate a provisional drag. Cancel preserves
// exact committed history. Synthetic stale import is tested separately.
{const before=snapshot();drag(-.75,.5);const provisional=r.state();r.run("add('chair')");r.run("hist(true)");r.run("action(o=>o.color='#123456')");r.node('clear').onclick();r.node('export').onclick();r.node('print').onclick();assert.equal(r.downloads(),0);assert.equal(r.prints(),0);assert.deepEqual(r.state(),provisional);stage.onpointercancel({pointerId:7});assert.deepEqual(snapshot(),before);}
// Empty touchscreen pan doesn't deselect or capture; tap does.
{const selected=r.run('selected'),before=snapshot();stage.onpointerdown(event(1,1,9,stage,'touch'));stage.onpointermove(event(1,30,9,stage,'touch'));stage.onpointercancel({pointerId:9});assert.equal(r.run('selected'),selected);assert.equal(r.captured(),null);assert.deepEqual(snapshot(),before);stage.onpointerdown(event(1,1,9,stage,'touch'));stage.onpointerup(event(1,1,9,stage,'touch'));assert.equal(r.run('selected'),0);assert.deepEqual(snapshot(),before);}
// Explicitly selected plan focus enables keyboard; outside-stage handler
// scope rejects synthetic calls from other controls. Color swatch is stable.
{r.node('objects').onchange({target:{value:String(desk.id)}});r.node('edit-plan').onclick();assert.equal(r.document.activeElement,stage);const key=stage.events.get('keydown'),before=snapshot();key({target:r.node('roomW'),key:'Delete',preventDefault(){}});assert.deepEqual(snapshot(),before);key({target:stage,key:'ArrowRight',preventDefault(){}});assert.equal(r.writes.length,before.writes+1);
 const swatch=r.node('colors').children[1];swatch.focus();swatch.onclick();assert.equal(r.node('colors').children[1],swatch);assert.equal(r.document.activeElement,swatch);assert.equal(swatch.getAttribute('aria-pressed'),'true');
 const del=r.node('del');del.focus();del.onclick();assert.equal(r.document.activeElement,r.node('objects'));assert(!r.state().furniture.some(o=>o.id===desk.id));}
r.node('export').onclick();r.node('print').onclick();assert.equal(r.downloads(),1);assert.equal(r.prints(),1);
console.log('Designer UI synthetic lifecycle: one drag commit, stable group transform, no save on cancellation, CTM guard, blocked concurrent commands, empty-touch scroll/tap, scoped keys, persistent swatch and deletion focus fallback PASS.');
