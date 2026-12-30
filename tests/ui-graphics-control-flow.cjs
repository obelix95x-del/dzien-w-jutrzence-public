/** Browser-only native graphics select geometry. Actual options/settings with
 * conservative measured text room for the native dropdown indicator, across
 * narrow/landscape viewports and arbitrary root text sizing. */
'use strict';
const assert=require('node:assert/strict');
module.exports=async function graphicsControlFlow({page,touch=false,onEvidence=()=>{}}){
 const id=n=>page.locator('#'+n),click=l=>touch?l.tap():l.click();
 const quality=page.getByRole('combobox',{name:'Jakość grafiki',exact:true});
 const motion=page.getByRole('combobox',{name:'Ruch i animacja kamery',exact:true});
 const qualityLabels={eco:'Eco',balanced:'Balans',high:'Wysoka'},motionLabels={system:'Systemowy',reduce:'Ograniczony',full:'Pełny'};
 const settings=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('jutrzenkaOptions')||'{}'));
 await click(id('start-btn'));await click(id('menu-btn'));await click(id('tab-settings'));await id('sheet-settings').waitFor({state:'visible'});
 assert.deepEqual(await quality.locator('option').allTextContents(),Object.values(qualityLabels));assert.deepEqual(await motion.locator('option').allTextContents(),Object.values(motionLabels));
 assert.equal(await motion.getAttribute('aria-describedby'),'graphics-motion-system-help');assert.match(await id('graphics-motion-system-help').textContent(),/preferencją ograniczonego ruchu/);
 const originalViewport=page.viewportSize(),originalFont=await page.evaluate(()=>document.documentElement.style.fontSize),originalQuality=await quality.inputValue(),originalMotion=await motion.inputValue();
 const progress=()=>page.evaluate(()=>({state:JSON.parse(JSON.stringify(SchoolGame.sim.state)),pose:SchoolGame.player.getPose()}));const before=await progress();
 const settled=()=>page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
 const measure=locator=>locator.evaluate(select=>{
  const field=select.parentElement,body=document.querySelector('#menu-modal .paper-body'),r=select.getBoundingClientRect(),f=field.getBoundingClientRect(),b=body.getBoundingClientRect(),cs=getComputedStyle(select),font=parseFloat(cs.fontSize);
  const ctx=document.createElement('canvas').getContext('2d');ctx.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const text=select.selectedOptions[0].textContent,maxText=Math.max(...Array.from(select.options,option=>ctx.measureText(option.textContent).width)),selectedText=ctx.measureText(text).width;
  // Native arrow occupies part of the select's text content box; reserve a
  // conservative space without pretending to measure OS-native chrome pixels.
  const available=select.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-Math.max(20,font*.9);
  const range=document.createRange();range.selectNodeContents(field.firstChild);const lines=Array.from(range.getClientRects());
  const overlap=lines.some(t=>Math.min(t.right,r.right)-Math.max(t.left,r.left)>.5&&Math.min(t.bottom,r.bottom)-Math.max(t.top,r.top)>.5);
  return {text,selectedText,maxText,available,width:r.width,height:r.height,fieldHeight:f.height,relativeX:r.x-f.x,relativeY:r.y-f.y,
   horizontalContained:r.left>=f.left-1&&r.right<=f.right+1&&r.left>=b.left-1&&r.right<=b.right+1,
   labelsContained:lines.every(t=>t.left>=f.left-1&&t.right<=f.right+1),overlap,horizontalOverflow:body.scrollWidth>body.clientWidth+1,
   sameLine:lines.some(t=>Math.min(t.bottom,r.bottom)-Math.max(t.top,r.top)>.5),font};
 });
 function valid(geometry,label){
  assert(geometry.width>=44&&geometry.height>=44&&geometry.horizontalContained&&geometry.labelsContained&&!geometry.overlap&&!geometry.horizontalOverflow,label+' invalid geometry '+JSON.stringify(geometry));
  assert(geometry.selectedText<=geometry.available+1&&geometry.maxText<=geometry.available+1,label+' native selected option lacks text room '+JSON.stringify(geometry));
 }
 function noJump(base,current,label){for(const key of ['width','height','fieldHeight','relativeX','relativeY'])assert(Math.abs(base[key]-current[key])<=.75,label+' changed field layout after choosing another option: '+key+' '+JSON.stringify([base,current]));}
 async function focusHit(locator,label){
  await locator.scrollIntoViewIfNeeded();await locator.focus();
  assert(await locator.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return document.activeElement===el&&!!hit&&el.contains(hit);}),label+' select must be focusable and have an actual uncovered center');
 }
 let states=0;
 try{
  for(const [width,height] of [[320,568],[390,844],[844,390]])for(const percent of [100,200]){
   await page.setViewportSize({width,height});await page.evaluate(percent=>document.documentElement.style.fontSize=percent+'%',percent);await settled();
   const prefix=`${width}×${height}/${percent}%`;
   const baselineQuality=await measure(quality),baselineMotion=await measure(motion);valid(baselineQuality,prefix+' quality');valid(baselineMotion,prefix+' motion');
   // At normal landscape text size there is room for at least one compact
   // side-by-side field; the CSS should not force both fields to stack.
   if(width===844&&percent===100)assert(baselineQuality.sameLine||baselineMotion.sameLine,prefix+' unnecessary blanket stacking');
   for(const [value,text] of Object.entries(qualityLabels)){
    await quality.selectOption(value);await settled();assert.equal(await quality.inputValue(),value);assert.equal((await settings()).quality,value);
    const geometry=await measure(quality);assert.equal(geometry.text,text);valid(geometry,prefix+' '+value);noJump(baselineQuality,geometry,prefix+' '+value);states++;
   }
   for(const [value,text] of Object.entries(motionLabels)){
    await motion.selectOption(value);await settled();assert.equal(await motion.inputValue(),value);assert.equal((await settings()).reducedMotion,value==='system'?null:value==='reduce');
    const geometry=await measure(motion);assert.equal(geometry.text,text);valid(geometry,prefix+' '+value);noJump(baselineMotion,geometry,prefix+' '+value);states++;
   }
   await focusHit(quality,prefix+' quality');await focusHit(motion,prefix+' motion');await onEvidence(`graphics-${width}-${percent}`,page);
  }
 }finally{
  await page.evaluate(font=>document.documentElement.style.fontSize=font,originalFont);await page.setViewportSize(originalViewport);
  await quality.selectOption(originalQuality);await motion.selectOption(originalMotion);await settled();
 }
 assert.equal(states,36);assert.equal(await quality.inputValue(),originalQuality);assert.equal(await motion.inputValue(),originalMotion);
 assert.equal(await page.evaluate(()=>document.documentElement.style.fontSize),originalFont);assert.deepEqual(await progress(),before,'Graphics options must not change progress or standing pose');
 console.log('Graphics settings: 36 actual native option states across 320/390/844, 100/200% root text, conservative full option width, no overlap/overflow, ≥44 hit/focus, no selection layout jump, original preferences restored.');
};
