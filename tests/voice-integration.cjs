/* Independent v35 main/scene/browser-audio contract test. Deterministic simulated browser; no physical audio or GPU performance claims. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const project=path.resolve(process.argv[2]||path.resolve(__dirname,'..')),dist=fs.existsSync(path.join(project,'docs','index.html'))?path.join(project,'docs'):path.join(project,'docs'),entry=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const prefsKey=(fs.readFileSync(path.join(dist,'main.js'),'utf8').match(/localStorage\.getItem\(["']([^"']+Options)["']/)||[])[1];assert(prefsKey);
const toPlain=x=>JSON.parse(JSON.stringify(x));
function launch({voicesMode='polish',options={},store=new Map(),rand=0.25,mp='private'}={}){
 const ids=new Map(),frames=[],sounds=[],timers=new Map(),errors=[],playRecords=[],synthRecords=[],decorated=[],all=[];let clock=0,serial=0,seed=1;
 class Element{
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.listeners={};this.dataset={};this.style={setProperty(){}};this.attributes={};this.children=[];this.value='';this.checked=false;this.hidden=false;this.open=false;this.disabled=false;this._text='';this._html='';this.classList={add(){},remove(){},toggle(){},contains(){return false;}};all.push(this);}
  get id(){return this.attributes.id;}
  set id(v){this.attributes.id=v;ids.set(v,this);}
  get textContent(){return this._text+this.children.map(c=>c.textContent||'').join('');}
  set textContent(s){this._text=String(s??'');this._html='';this.children=[];}
  get innerHTML(){return this._html;}
  set innerHTML(s){this._html=String(s??'');this._text='';this.children=[];parse(this._html,this);}
  get parentNode(){return this._parent;}
  addEventListener(ev,fn){(this.listeners[ev]||=[]).push(fn);}
  removeEventListener(ev,fn){this.listeners[ev]=(this.listeners[ev]||[]).filter(f=>f!==fn);}
  async fire(type,extra={}){const event={type,target:this,currentTarget:this,preventDefault(){this.defaultPrevented=true;},defaultPrevented:false,isTrusted:true,...extra};await Promise.all((this.listeners[type]||[]).map(fn=>fn(event)));}
  setAttribute(k,v){if(k==='id')this.id=v;else this.attributes[k]=String(v);}
  getAttribute(k){return this.attributes[k]??null;}
  appendChild(n){this.append(n);return n;}
  append(...nodes){for(const node of nodes){let n=node;if(typeof n==='string'){n=new Element('#text');n.textContent=node;}n._parent=this;this.children.push(n);}}
  replaceChildren(...n){this.children=[];this._text='';this._html='';this.append(...n);}
  before(n){this._parent?.insertBefore(n,this);}
  insertBefore(n,b){const i=this.children.indexOf(b);n._parent=this;if(i===-1)this.children.push(n);else this.children.splice(i,0,n);return n;}
  closest(){return null;}
  querySelectorAll(){return [];}
  getClientRects(){return this.hidden?[]:[{}];}
  focus(){doc.activeElement=this;}
  select(){}scrollIntoView(){}remove(){}
  showModal(){this.open=true;void this.fire('open');}close(){this.open=false;void this.fire('close');}
 }
 function parse(html,host){for(const row of html.matchAll(/<([a-z][a-z0-9-]*)\b[^<>]*\bid=["']([^"']+)["'][^<>]*>/gi)){let e=new Element(row[1]);e.id=row[2];e.hidden=/\bhidden\b/.test(row[0]);host?.append(e);}}
 parse(entry);
 const doc=new Element('document'),win=new Element('window');
 const activeTimers=()=>[...timers.values()].sort((a,b)=>a.at-b.at);
 function timer(fn,ms=0,repeat=false){const key=++serial;timers.set(key,{key,fn,at:clock+Math.max(1,Number(ms)||1),repeat:repeat?Math.max(1,Number(ms)||1):0});return key;}
 function flush(end){let count=0;for(;;){assert(++count<100000,'timer runaway');const t=activeTimers()[0];if(!t||t.at>end)break;clock=t.at;if(t.repeat)t.at+=t.repeat;else timers.delete(t.key);t.fn();}clock=end;}
 function singleFrame(dt){flush(clock+dt);const f=frames.splice(0);assert(f.length,'game loop not scheduled');for(const cb of f)cb(clock);}
 const math=Object.create(Math);math.random=()=>typeof rand==='number'?rand:(seed=(1664525*seed+1013904223)>>>0)/4294967296;
 let v=voicesMode==='polish'?[{name:'Mock PL 1',voiceURI:'pl-a',lang:'pl-PL',localService:true},{name:'Mock PL 2',voiceURI:'pl-b',lang:'pl-PL',localService:true},{name:'Remote PL',voiceURI:'pl-net',lang:'pl-PL',localService:false},{name:'EN',voiceURI:'en',lang:'en-US',localService:true}]:voicesMode==='remote'?[{name:'Remote PL',voiceURI:'pl-net',lang:'pl-PL',localService:false}]:[];
 const voiceListeners=new Map();let speaking=null,audioCurrent=null,overlap=0;
 function startChannel(kind){if(speaking||audioCurrent){overlap++;errors.push('overlap between audio channels '+kind);}}
 const synth={getVoices:()=>v,speaking:false,paused:false,pending:false,addEventListener(e,fn){voiceListeners.set(e,fn);},removeEventListener(e){voiceListeners.delete(e);},speak(u){startChannel('synthetic');assert(u.voice?.localService===true);assert(/^pl\b/i.test(u.lang));assert(u.volume>0&&u.volume<=1);const rec={text:u.text,rate:u.rate,pitch:u.pitch,volume:u.volume,voice:u.voice.voiceURI,when:clock,u};synthRecords.push(rec);speaking=rec;synth.speaking=true;u.onstart?.({});rec.timer=timer(()=>{if(speaking!==rec)return;speaking=null;synth.speaking=false;u.onend?.({});},Math.max(220,Math.min(1900,u.text.length*13)));},cancel(){const rec=speaking;speaking=null;synth.speaking=false;if(rec){timers.delete(rec.timer);rec.cancelled=true;timer(()=>rec.u.onerror?.({error:'canceled'}),16);}}};
 class Utterance{constructor(txt){this.text=txt;}}
 class Clip extends Element{
  constructor(src){super('audio');this.src=src||'';this.currentTime=0;this.duration=1.2;this.volume=1;this.paused=true;this.ended=false;this.readyState=4;this.playbackRate=1;}
  canPlayType(){return 'probably';}
  load(){}
  play(){startChannel('clip');if(!this.src)throw Error('Missing audio URL');if(options.forceRejectMedia)return Promise.reject(Error('Autoplay denied test'));this.paused=false;this.ended=false;const rec={src:String(this.src),when:clock,volume:this.volume,rate:this.playbackRate,clip:this};audioCurrent=rec;playRecords.push(rec);this.onplay?.({type:'play'});void this.fire('play');rec.timer=timer(()=>{if(audioCurrent!==rec)return;audioCurrent=null;this.paused=true;this.ended=true;this.currentTime=this.duration;this.onended?.({type:'ended'});void this.fire('ended');},1200);return Promise.resolve();}
  pause(){if(audioCurrent?.clip===this){const rec=audioCurrent;audioCurrent=null;timers.delete(rec.timer);rec.cancelled=true;}this.paused=true;this.onpause?.({type:'pause'});}
 }
 class FakeDate extends Date{static now(){return clock;}}
 Object.assign(doc,{hidden:false,visibilityState:'visible',body:new Element('body'),documentElement:{dataset:{multiplayer:mp}},defaultView:win,createElement:n=>n==='audio'?new Clip():new Element(n),createTextNode:t=>{const el=new Element('#text');el.textContent=t;return el;},getElementById:id=>ids.get(id)||null,querySelectorAll:()=>[],pointerLockElement:null});
 const con={...console,error(...a){errors.push(a.map(String).join(' '));console.error(...a);}};
 Object.assign(win,{window:win,document:doc,navigator:{},performance:{now:()=>clock},console:con,Date:FakeDate,Math:math,crypto:{getRandomValues(){}},RTCPeerConnection:function(){},setTimeout:(fn,ms)=>timer(fn,ms),clearTimeout:i=>timers.delete(i),setInterval:(fn,ms)=>timer(fn,ms,true),clearInterval:i=>timers.delete(i),matchMedia:()=>({matches:false}),requestAnimationFrame:cb=>frames.push(cb),cancelAnimationFrame:()=>{},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},Audio:Clip});
 if(voicesMode!=='unsupported'){win.speechSynthesis=synth;win.SpeechSynthesisUtterance=Utterance;}
 if(Object.keys(options).length)store.set(prefsKey,JSON.stringify(options));
 win.SchoolAudio={create:()=>({setMuted(){},setVolume(){},unlock(){return Promise.resolve(true)},getStatus(){return {available:true,state:'running'};},play(k){sounds.push(k);return true;}})};
 win.SchoolRenderer={create:()=>({render(c,np){decorated.push({t:clock,actors:np.filter(a=>a.speaking).map(a=>a.id)});},resize(){}})};
 const ctx=vm.createContext(win);
 // Honor actual production script order, but omit other graphics and peripheral modules already covered by separate regression suites.
 const exclude=new Set(['audio.js','renderer.js','character-body.js','character-head.js','character-profiles.js','character-textures.js','character-studio.js','character-portrait.js','pe-physics.js','activities.js','break-game.js','multiplayer.js','multiplayer-relay.js']);
 for(const row of entry.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/g)){const file=row[1].split('?')[0];if(exclude.has(file))continue;if(!fs.existsSync(path.join(dist,file)))continue;vm.runInContext(fs.readFileSync(path.join(dist,file),'utf8'),ctx,{filename:file});}
 const Game=win.SchoolGame;assert(Game,'game not initialized');
 const get=id=>{assert(ids.has(id),'missing DOM #'+id);return ids.get(id);};
 const a={get,win,doc,app:Game,store,synthRecords,playRecords,decorated,errors,all,voicesMode,active:()=>speaking||audioCurrent||null,overlap:()=>overlap,time:()=>clock,
  async click(id){const el=get(id);await doc.fire('pointerdown',{target:el});await el.fire('click');await Promise.resolve();},
  async button(text,parent){const pool=parent?descendants(parent):all;const b=pool.filter(x=>x.tagName==='BUTTON'&&x.textContent===text).at(-1);assert(b,'missing button '+text);await doc.fire('pointerdown',{target:b});await b.fire('click');await Promise.resolve();},
  async input(e,v,event='input'){e.value=v;await e.fire(event);await Promise.resolve();},
  async step(n=1,ms=1000/60){for(let i=0;i<n;i++){singleFrame(ms);await Promise.resolve();}},
  async seconds(s,hz=30){await a.step(Math.ceil(s*hz),1000/hz);},
  async keyboard(code){await doc.fire('keydown',{code,target:get('game')});await win.fire('keydown',{code,target:get('game')});await doc.fire('keyup',{code,target:get('game')});await win.fire('keyup',{code,target:get('game')});},
  async land(item){const p=Game.player;const pos=()=>p.npcs.find(n=>n.id===item.npcId)||p.npcs.find(n=>n.id===item.id)||item;p.setNavigationTarget(item);let found=false;for(const r of [.4,.7,1.05,1.4,1.65,2.1]){for(let i=0;i<16;i++){const q=pos(),an=i*Math.PI/8,xx=q.x+r*Math.sin(an),zz=q.z+r*Math.cos(an);if(p.setRoom(xx,zz,0)&&p.getNear()?.id===item.id){found=true;break;}}if(found)break;}assert(found,'no real reachable position for '+item.id);return p.getNear();},
  async voiceRefresh(arr){v=arr;voiceListeners.get('voiceschanged')?.();await Promise.resolve();}
 };
 return a;
}
function descendants(p){return [p,...p.children.flatMap(descendants)];}
async function baseline(){const a=launch();await a.click('free-btn');await a.step(3);const item=a.app.world.interactables.find(x=>x.kind==='lesson'&&x.subject==='physics');a.app.debug.openLesson(item);console.log('lesson controls',descendants(a.get('lesson-content')).filter(x=>x.tagName==='BUTTON').map(x=>x.textContent));assert(a.app.modal==='lesson');}
module.exports={launch,descendants,project,toPlain,prefsKey};if(require.main===module)baseline().catch(e=>{console.error(e);process.exitCode=1;});
