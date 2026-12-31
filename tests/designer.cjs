'use strict';
// Run "node tests/designer.cjs". Add --browser for Playwright E2E;
// CHROMIUM_PATH may point to a system Chromium instead of its bundled one.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {pathToFileURL} = require('node:url');
const file=path.resolve(__dirname,'../dist/projektant.html');
const html=fs.readFileSync(file,'utf8');
const scripts=[...html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
assert.equal(scripts.length,2);
class Element {
  constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.attributes={};this.style={};this.checked=false;this.value='';this.textContent='';this.classList={toggle(){}};this.events=new Map();this.isConnected=true}
  append(...els){this.children.push(...els)}
  add(el){this.append(el)}
  replaceChildren(...els){this.children=els}
  setAttribute(k,v){this.attributes[k]=v}
  querySelectorAll(k){return this.children.filter(x=>k==='[data-key]'?x.dataset?.key:x.tag===k)}
  matches(){return ['input','select','textarea'].includes(this.tag)}
  closest(selector){if(selector==='button'&&this.tag==='button')return this;return selector==='[data-key]'&&this.dataset.key?this:null}
  contains(el){return this.children.includes(el)}
  querySelector(selector){const key=selector.match(/^\[data-key="(\d+)"\]$/)?.[1];return this.children.find(x=>x.dataset?.key===key)||null}
  set innerHTML(html){this._html=html;if(this.id!=='stage')return;for(const old of this.children)old.isConnected=false;this.children=[];for(const m of html.matchAll(/<g data-key="(\d+)" transform="([^"]+)"/g)){const g=new Element('g');g.dataset.key=m[1];g.setAttribute('transform',m[2]);this.children.push(g)}}
  get innerHTML(){return this._html||''}
  addEventListener(name,fn){this.events.set(name,fn)} focus(){} remove(){} click(){this.onclick?.()}
  setPointerCapture(id){this.idCapture=id}hasPointerCapture(id){return this.idCapture===id}releasePointerCapture(){this.idCapture=null}
  getScreenCTM(){return {inverse:()=>({})}}createSVGPoint(){return {matrixTransform(){return this}}}
}
const fixtures =()=>{
  const els={},listeners={},local=new Map(),downloads=[],urls=[];
  const each=(tag,data,vals)=>vals.map(v=>{const el=new Element(tag);el.dataset[data]=v;return el});
  const dirs=each('button','dir',['left','up','down','right']),themes=each('button','theme',['study','books','art']);
  const document={body:new Element('body'),createElement:n=>new Element(n),createElementNS:(_,n)=>new Element(n),createTextNode:text=>({textContent:text}),getElementById:id=>els[id]??=Object.assign(new Element(['undo','redo'].includes(id)?'button':'div'),{id}),querySelectorAll:s=>s==='[data-dir]'?dirs:themes,addEventListener:(k,fn)=>listeners[k]=fn};
  ['grid','snap'].forEach(id=>document.getElementById(id).checked=true);
  const c=vm.createContext({document,window:{print(){}},structuredClone,Blob,Option:class extends Element {constructor(text,value){super('option');this.textContent=text;this.value=value}},setTimeout:f=>f(),URL:{createObjectURL(blob){downloads.push(blob);return 'blob:test'},revokeObjectURL(url){urls.push(url)}},localStorage:{getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,v)}});
  scripts.forEach(x=>vm.runInContext(x,c));
  const run=expr=>vm.runInContext(expr,c),data=()=>JSON.parse(run('JSON.stringify(state)')),press=(key,target=els.stage,opts={})=>(target===els.stage?target.events.get('keydown'):listeners.keydown)({key,target,preventDefault(){},...opts});
  return {els,dirs,themes,run,data,local,press,downloads,urls};
};
let passed=0;
async function check(label,fn){await fn();++passed;console.log('✓',label)}
async function main(){
 const f=fixtures(),{els,dirs,themes,run,data,press}=f;
 await check('Standalone boot and catalog',()=>{assert.equal(data().furniture.length,16);assert.equal(els.catalog.children.length,7);assert.equal(els.colors.children.length,9);assert.equal(els.undo.disabled,true);assert.ok(els.stage.innerHTML.includes('id="material"'))});
 await check('Three distinct fictional presets; validated round trip',()=>{const sizes=[],materials=[];for(const b of themes){b.click();sizes.push(data().furniture.length);materials.push(data().room.floor);assert.deepEqual(JSON.parse(run('JSON.stringify(parseProject(JSON.stringify(state)))')),data())}assert.deepEqual(sizes,[16,9,11]);assert.deepEqual(materials,['oak','cork','linen'])});
 await check('Undo/redo restores material and geometry',()=>{let before=data();els.flooring.onchange({target:{value:'cork'}});assert.equal(data().room.floor,'cork');els.undo.click();assert.deepEqual(data(),before);els.redo.click();assert.equal(data().room.floor,'cork')});
 await check('Accessible grid toggle does not mutate document',()=>{let before=data();els.grid.checked=false;els.grid.onchange();assert.doesNotMatch(els.stage.innerHTML,/fill="url\(#grid2\)"/);assert.deepEqual(before,data());els.grid.checked=true;els.grid.onchange()});
 await check('Selection retained after deleting, undoing, and redoing',()=>{els.catalog.children[1].click();let id=run('selected');els.del.click();assert.equal(run('selected'),0);els.undo.click();assert.equal(run('selected'),id);els.redo.click();assert.equal(run('selected'),0)});
 await check('No-op edit preserves redo stack',()=>{els.undo.click();const c=run('active().color'),i=run('palette.indexOf(active().color)');assert.ok(c&&i>=0);els.colors.children[i].click();assert.equal(els.redo.disabled,false)});
 await check('Keyboard and tap nudge; scope keyboard shortcuts',()=>{const x=run('active().x');dirs[3].click();assert.equal(run('active().x'),x+.25);press('ArrowLeft');assert.equal(run('active().x'),x);press('r',els.stage,{ctrlKey:true});assert.equal(run('active().rotation'),0);press('r');assert.equal(run('active().rotation'),90);press('z',els.undo,{ctrlKey:true});assert.equal(run('active().rotation'),0);press('Y',els.redo,{ctrlKey:true});assert.equal(run('active().rotation'),90)});
 await check('Drag cancellation, pointer loss, jitter and history',()=>{const x=run('active().x'), y=run('active().y'),id=run('selected'),stage=els.stage;const ev=(cx,cy)=>({isPrimary:true,button:0,pointerId:6,clientX:cx,clientY:cy,target:stage.querySelector('[data-key="'+id+'"]'),preventDefault(){}});let depth=run('before.length');stage.onpointerdown(ev(x,y));stage.onpointermove(ev(x+.1,y));stage.onpointerup(ev(x+.1,y));assert.equal(run('before.length'),depth);stage.onpointerdown(ev(x,y));stage.onpointermove(ev(x+5,y));assert.notEqual(run('active().x'),x);stage.onpointercancel(ev(x+5,y));assert.equal(run('active().x'),x);assert.equal(run('before.length'),depth);stage.onpointerdown(ev(x,y));stage.onpointermove(ev(x+5,y));stage.onlostpointercapture(ev(x+5,y));assert.equal(run('active().x'),x);stage.onpointerdown(ev(x,y));stage.onpointermove(ev(x-5,y));stage.onpointerup(ev(x-5,y));assert.notEqual(run('active().x'),x);assert.equal(run('before.length'),depth+1);els.undo.click();assert.equal(run('active().x'),x)});
 await check('Seven legacy shapes, precision and bounded IDs',()=>{const d=data();delete d.room.floor;d.furniture=d.furniture.slice(0,1);d.furniture[0].id=10000000;run('restore('+JSON.stringify(JSON.stringify(d))+')');els.catalog.children[0].click();assert.ok(run('selected<10000000'));assert.equal(data().room.floor,'oak');assert.equal(run('new Set(state.furniture.map(i=>i.id)).size'),2);assert.ok(run('!!parseProject(JSON.stringify(state))'))});
 const importJSON=(raw,size=Buffer.byteLength(raw))=>els.import.onchange({target:{files:[{size,text:async()=>raw}],value:'file'}});
 await check('Reject broken / unsafe files without overwriting the scene',async()=>{const d=data(),prev=JSON.stringify(d),n=run('before.length'),mutate=fn=>{const x=structuredClone(d);fn(x);return JSON.stringify(x)};for(const raw of ['{','null',mutate(v=>v.furniture[0].color=['#123456']),mutate(v=>v.furniture[0].type=['desk']),mutate(v=>v.furniture[0].type='constructor'),mutate(v=>v.furniture[0].x=-1),mutate(v=>v.room.floor='unknown'),mutate(v=>v.furniture.push(v.furniture[0])),mutate(v=>v.furniture=Array(121).fill(v.furniture[0]))]){await importJSON(raw);assert.match(els.status.textContent,/Nie wczytano/);assert.equal(JSON.stringify(data()),prev);assert.equal(run('before.length'),n)}await importJSON(prev,150001);assert.match(els.status.textContent,/150 kB/)});
 await check('BOM import, undo import and JSON download',async()=>{const d=data(),prev=JSON.stringify(d);d.room.floor='linen';await importJSON('\uFEFF'+JSON.stringify(d));assert.equal(data().room.floor,'linen');els.export.click();assert.deepEqual(JSON.parse(await f.downloads.at(-1).text()),data());assert.deepEqual(f.urls,['blob:test']);els.undo.click();assert.equal(JSON.stringify(data()),prev)});
 await check('Clear, undo, bounded history (70) and local persistence',()=>{const prev=data();els.clear.click();assert.equal(data().furniture.length,0);els.undo.click();assert.deepEqual(data(),prev);for(let i=0;i<80;i++)els.flooring.onchange({target:{value:i%2?'cork':'linen'}});assert.equal(run('before.length'),70);assert.deepEqual(JSON.parse(f.local.get('Pracownia.FikcyjnaSala.v1')),data())});
 if(process.argv.includes('--browser'))await browserTest();
 console.log(passed+' designer checks passed');
}
async function browserTest(){
 const {chromium}=require('playwright-core');
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||process.env.CHROMIUM_PATH||undefined,headless:true});
 try {
  for(const width of [1280,360])await check('Chromium '+width+'px: add, nudge, drag, undo, import, download and reload',async()=>{
   const context=await browser.newContext({hasTouch:width===360,isMobile:width===360,viewport:{width,height:800}});
   try{
    const page=await context.newPage(),errors=[];page.on('pageerror',err=>errors.push(err.message));
    await page.goto(pathToFileURL(file).href);
    const click=loc=>width===360?loc.tap():loc.click();
    await click(page.locator('[data-theme=books]'));
    assert.match(await page.locator('#stats').innerText(),/elementy: 9/);
    await click(page.locator('#catalog button').nth(1));
    assert.match(await page.locator('#quickname').innerText(),/Krzesło/);
    const old=await page.locator('#px').inputValue();
    await click(page.locator('[data-dir=right]'));
    assert.ok(Number(await page.locator('#px').inputValue())>Number(old));
    await click(page.locator('#undo'));await page.waitForFunction(old=>document.querySelector('#px').value===old,old,{timeout:3000});
    const shape=page.locator('#stage g[data-key]').last();await shape.scrollIntoViewIfNeeded();
    const box=await shape.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    if(width===360){
     const input=await context.newCDPSession(page);
     const touch=(type,points)=>input.send('Input.dispatchTouchEvent',{type,touchPoints:points});
     await touch('touchStart',[{x,y}]);await touch('touchMove',[{x:x+52,y}]);await touch('touchEnd',[]);await input.detach();
    }else{await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+52,y,{steps:5});await page.mouse.up()}
    await page.waitForFunction(old=>document.querySelector('#px').value!==old && document.querySelector('#status').textContent.startsWith('Przesunięto:'),old);
    // End the gesture and present its final frame before sending a separate tap.
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await click(page.locator('#undo'));await page.waitForFunction(old=>document.querySelector('#px').value===old,old,{timeout:3000});
    const download=page.waitForEvent('download');await click(page.locator('#export'));const downloaded=await download;
    assert.equal(downloaded.suggestedFilename(),'moja-sala.json');
    const doc=JSON.parse(fs.readFileSync(await downloaded.path(),'utf8'));assert.equal(doc.room.floor,'cork');assert.equal(doc.furniture.length,10);
    await click(page.locator('#clear'));
    await page.locator('#import').setInputFiles({name:'moja-sala.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(doc))});
    await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Wczytano i zapisano projekt'));
    await page.reload();assert.match(await page.locator('#stats').innerText(),/elementy: 10/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout should fit viewport width');
    assert.deepEqual(errors,[]);
   }finally{await context.close()}
  })
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
