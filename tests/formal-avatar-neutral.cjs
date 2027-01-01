/* The formal profile is original geometry, independent of anyone's appearance. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const D=path.resolve(__dirname,'../docs');global.window=global;for(const f of ['faculty','world','character-profiles','face-material','character-head','character-body','renderer'])require(path.join(D,f+'.js'));
const actor=SchoolWorld.npcs.find(n=>SchoolCharacterProfiles.get(n).formalPortrait),profile=SchoolCharacterProfiles.get(actor);assert(actor&&actor.fictional&&profile.fictional);
assert.equal(profile.portraitForm.artwork,'neutral-procedural-v51');assert.equal(profile.portraitForm.seed,318197);assert.equal(profile.faceShape,'oval');assert.equal(profile.hairStyle,'short');assert(profile.formalTie&&profile.glasses);assert(profile.headWidth>=1.12&&profile.headWidth<=1.15);
assert.equal(SchoolCharacterProfiles.get({id:actor.id,name:'Unrelated invented role',role:'Teacher'}),profile);
for(const detail of [.52,.83,1.34]){const {mesh}=SchoolRenderer.inspectCharacterMesh(actor,detail);assert(mesh.every(Number.isFinite));assert(mesh.length/12<47000);assert(mesh.some((x,i)=>i%12===9&&x===26),'eyewear missing');assert(mesh.some((x,i)=>i%12===9&&x===22),'eyes missing');}
const entry=fs.readFileSync(path.join(D,'index.html'),'utf8');assert(entry.includes('Modele, twarze i głosy postaci są fikcyjne.'));assert(entry.includes('a nie odtworzone wizerunki prawdziwych osób'));assert(entry.includes('character-head.js?v=51'));
console.log('PASS original neutral studio geometry and fiction disclosure at all three detailed tiers.');
if(process.argv.includes('--browser'))(async()=>{
 const {chromium}=require('playwright');const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 try{
 const p=await b.newPage({viewport:{width:1140,height:840}});p.setDefaultTimeout(20000);const errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.route(/https?:\/\//,r=>r.abort());
 await p.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);let frame,ts;window.requestAnimationFrame=cb=>cb.name==='loop'?(frame=cb,0):raf(cb);window.testFrames=(n=1)=>{ts??=performance.now();for(let i=0;i<n;i++){const f=frame;frame=null;if(!f)throw Error('Missing loop frame');ts+=1000/30;f(ts);}};localStorage.setItem('jutrzenkaOptions',JSON.stringify({quality:'high',adaptiveResolution:false,muted:true,npcVoices:false,ambientVoices:false,ambientSound:false}));});
 await p.goto(pathToFileURL(path.join(D,'index.html')).href);assert(Number(await p.locator('html').getAttribute('data-release'))>=51);await p.locator('#character-gallery-btn').click();await p.locator('#gallery-stage canvas').waitFor({state:'visible'});assert(await p.locator('#character-gallery .gallery-note').first().isVisible());assert.equal(await p.locator('#gallery-person').inputValue(),'0');
 const size=await p.locator('#gallery-stage canvas').evaluate(c=>[c.width,c.height]);assert(size.every(v=>v>100));await p.waitForTimeout(1000);assert(await p.locator('#gallery-error').isHidden());
 if(process.env.STUDIO_SHOTS)await p.locator('#gallery-stage canvas').screenshot({path:path.join(process.env.STUDIO_SHOTS,'front.png')});
 await p.locator('#gallery-angle').evaluate(el=>{el.value='38';el.dispatchEvent(new Event('input',{bubbles:true}));});await p.waitForTimeout(1000);assert(await p.locator('#gallery-error').isHidden());
 if(process.env.STUDIO_SHOTS)await p.locator('#gallery-stage canvas').screenshot({path:path.join(process.env.STUDIO_SHOTS,'three-quarter.png')});
 await p.locator('#gallery-close').click();await p.locator('#free-btn').click();await p.evaluate(()=>testFrames());
 const near=await p.evaluate(id=>{const a=SchoolGame.player,i=SchoolGame.world.interactables.find(q=>q.id===id);a.setNavigationTarget(i);if(a.goToInteraction(i)&&a.getNear()?.id===id)return true;for(const r of [.4,.7,1.05,1.4,1.65,2.1])for(let n=0;n<16;n++){const q=a.getInteractionPosition(i)||i,an=n*Math.PI/8,xx=q.x+r*Math.sin(an),zz=q.z+r*Math.cos(an);if(a.setRoom(xx,zz,0)&&a.getNear()?.id===id)return true;}return false;},actor.id);
 assert(near);await p.evaluate(()=>testFrames());await p.locator('#game').focus();await p.keyboard.press('e');await p.locator('#teacher-subjects').waitFor({state:'visible'});assert((await p.locator('#lesson-content').innerText()).includes('Wypowiedzi i plan zajęć stworzono na potrzeby gry.'));assert.deepEqual(errors,[]);
 console.log('PASS actual Chrome gallery front/three-quarter, regular game render and teacher interaction; no page errors.');
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack||e);process.exit(1);});
