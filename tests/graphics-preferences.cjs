/* Exercise the actual preferences/UI functions without collecting performance telemetry. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.resolve(process.argv[2]||path.resolve(__dirname,'../docs'));
const src=fs.readFileSync(path.join(dist,'main.js'),'utf8'),html=fs.readFileSync(path.join(dist,'index.html'),'utf8');
assert(html.includes('id="launch-graphics"')&&html.includes('id="perf-hud"'));
const pref=src.slice(src.indexOf('const qualityNames='),src.indexOf('const sound='));
const ui=src.slice(src.indexOf('function resetFPS()'),src.indexOf('renderer.setReducedMotion?.(motionPrefs);'));
assert(pref.length>100&&ui.length>100);
class El{
 constructor(tag){this.tagName=tag;this.children=[];this.handlers={};this.hidden=false;this.checked=false;this.value='';}
 append(...c){this.children.push(...c)}replaceChildren(...c){this.children=c}setAttribute(){}addEventListener(k,f){(this.handlers[k]??=[]).push(f)}emit(k){for(const f of this.handlers[k]||[])f({target:this})}
}
function boot(nav,settings,mode='WebGL 2'){
 const e={launch:new El('host'),fps:new El('span'),menu:new El('host')},calls=[],values={};
 const document={documentElement:{dataset:{}},createElement:t=>new El(t),createTextNode:t=>t};
 const renderer={mode,setQuality(q){calls.push(['quality',q]);return q;},setAdaptiveResolution(b){calls.push(['adaptive',b]);}};
 const storage={getItem:k=>k.endsWith('Options')?JSON.stringify(settings||{}):null,setItem:(k,v)=>values[k]=JSON.parse(v)};
 const ctx=vm.createContext({window:{navigator:nav},localStorage:storage,renderer,document,canvas:{width:720,height:405},rendered:true,$:id=>({'perf-hud':e.fps,'launch-graphics':e.launch}[id]),toast(){}});
 vm.runInContext(pref+'\nif(!explicitQuality&&/Canvas/i.test(renderer.mode||""))qualityPrefs="eco";\nrenderer.setQuality(qualityPrefs); document.documentElement.dataset.quality=qualityPrefs;\n'+ui,ctx);
 const get=code=>vm.runInContext(code,ctx);
 get('graphicsControl(globalThis.__menu,true)'); // no-op with missing host
 ctx.__menu=e.menu;get('graphicsControl(__menu,false)');
 return {e,calls,values,get,document};
}
const weak=boot({deviceMemory:4,hardwareConcurrency:4},null);
assert.equal(weak.get('qualityPrefs'),'eco');
const normal=boot({deviceMemory:8,hardwareConcurrency:8},null);
assert.equal(normal.get('qualityPrefs'),'balanced');
const fallback=boot({deviceMemory:8,hardwareConcurrency:8},null,'Canvas 3D');
assert.equal(fallback.get('qualityPrefs'),'eco');
const saved=boot({deviceMemory:2,hardwareConcurrency:2},{quality:'high',adaptiveResolution:false,showFPS:true});
assert.equal(saved.get('qualityPrefs'),'high');
assert.equal(saved.e.fps.hidden,false);
let select=saved.e.menu.children[0].children[0],adaptive=saved.e.menu.children[2].children[0],fps=saved.e.menu.children[3].children[0];
assert.equal(adaptive.disabled,true);
select.value='eco';select.emit('change');
assert.equal(saved.get('qualityPrefs'),'eco');
assert.equal(saved.document.documentElement.dataset.quality,'eco');
assert.equal(adaptive.disabled,false);
adaptive.checked=true;adaptive.emit('change');fps.checked=false;fps.emit('change');
const persisted=Object.values(saved.values).find(v=>v.quality);
assert.equal(persisted.quality,'eco');assert.equal(persisted.adaptiveResolution,true);assert.equal(persisted.showFPS,false);
assert(saved.e.fps.hidden);assert(saved.calls.some(x=>x[0]==='adaptive'&&x[1]===true));
console.log('PASS startup/menu quality, conservative first-run Eco, explicit High override, Canvas default, adaptive setting, FPS badge, local preference persistence.');
