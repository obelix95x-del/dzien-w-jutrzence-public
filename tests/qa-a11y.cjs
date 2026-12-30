/* Repeatable automated DOM accessibility scan of actual user screens.
 * axe-core is a dev-only local tool, not a game dependency or WCAG certification. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright-core');
const axeSource=require.resolve('axe-core/axe.min.js');
const root=path.resolve(process.env.QA_PROJECT || path.join(__dirname,'..'));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'jutrzenka-a11y-'));
const records=[],errors=[],external=[];
const viewports=[[960,640,false],[320,568,true]];
const tags=['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'];
const reportPath=process.env.QA_A11Y_JSON;

async function checkScreens(browser,url,width,height,touch){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:'reduce',locale:'pl-PL'});
  await ctx.setOffline(true);
  await ctx.route('**/*',route=>{
    const request=route.request().url();
    if(request===url||request.startsWith('data:')||request.startsWith('blob:'))return route.continue();
    external.push(request);return route.abort();
  });
  const p=await ctx.newPage();p.setDefaultTimeout(45000);
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  p.on('requestfailed',r=>errors.push(`${r.url()}: ${r.failure()?.errorText}`));
  const id=name=>p.locator('#'+name),btn=name=>p.getByRole('button',{name,exact:true}),click=l=>touch?l.tap():l.click();
  try{
    await p.goto(url);await p.waitForFunction(()=>window.SchoolGame?.renderer?.mode);
    // Canvas isolates the accessible DOM and avoids treating software GPU cost
    // or an unavailable WebGL context as an axe defect. This does not certify
    // the visual readability of every rendered 3D scene.
    assert.match(await p.evaluate(()=>SchoolGame.renderer.mode),/^Canvas/);
    await p.addScriptTag({path:axeSource});
    assert.equal(await p.evaluate(()=>axe.version),require('axe-core/package.json').version);
    const scan=async state=>{
      // Evaluate settled UI instead of measuring a mixed intermediate frame of
      // a background/text-color transition. Reduced motion is already enabled.
      await p.evaluate(async()=>{
        await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
        const finite=document.getAnimations().filter(a=>a.playState==='running'&&Number.isFinite(a.effect?.getComputedTiming()?.endTime));
        await Promise.race([Promise.allSettled(finite.map(a=>a.finished)),new Promise(ok=>setTimeout(ok,600))]);
      });
      const result=await p.evaluate(async tags=>{
        const r=await axe.run(document,{runOnly:{type:'tag',values:tags}});
        const clean=x=>({id:x.id,impact:x.impact,description:x.description,
          nodes:x.nodes.map(n=>({target:n.target,summary:n.failureSummary||null,html:n.html.slice(0,240)}))});
        return {violations:r.violations.map(clean),incomplete:r.incomplete.map(clean),passes:r.passes.length};
      },tags);
      records.push({viewport:[width,height],state,...result});
      const issues=result.violations.map(x=>`${x.id}/${x.impact}:${x.nodes.length}`).join(', ')||'none';
      const review=result.incomplete.map(x=>`${x.id}:${x.nodes.length}`).join(', ')||'none';
      console.log(`${width}x${height} ${state}: violations ${issues}; manual review ${review}`);
    };
    await scan('home');
    await click(id('character-gallery-btn'));await id('gallery-stage').locator('canvas').waitFor({state:'visible'});
    assert.equal(await id('gallery-person').locator('option').count(),33);
    await scan('gallery');await click(id('gallery-close'));
    await click(id('start-btn'));await id('hud').waitFor({state:'visible'});await scan('world');
    await click(id('menu-btn'));await id('sheet-today').waitFor({state:'visible'});await scan('journal-today');
    for(const name of ['study','atlas','faculty','settings']){
      await click(id('tab-'+name));await id('sheet-'+name).waitFor({state:'visible'});await scan('journal-'+name);
    }
    await click(id('tab-atlas'));await id('atlas-fast-travel').check();await id('room-filter').fill('matematyka');
    await click(btn('Przejdź do: Matematyka'));await id('interact-btn').waitFor({state:'visible'});await click(id('interact-btn'));
    await id('lesson-picker').waitFor({state:'visible'});await scan('lesson-picker');
    await click(id('lesson-picker').locator('button').first());await scan('theory');
    await click(btn('Pełna lekcja • 45 min w grze'));await id('classroom-note').waitFor({state:'visible'});await scan('full-class');
    p.on('dialog',d=>d.accept());await click(id('close-lesson'));await id('lesson-modal').waitFor({state:'hidden'});
    await click(id('atlas-btn'));await id('room-filter').fill('stołówka');await click(btn('Przejdź do: Stołówka — Pan Adam'));
    await id('interact-btn').waitFor({state:'visible'});await click(id('interact-btn'));await id('meal-options').waitFor({state:'visible'});
    await scan('canteen');await click(btn('Zupa pomidorowa'));await scan('canteen-choice');
    // The accessible direct route is available without walking or requiring
    // keyboard/touch world motion. Scan actual DOM from diary to result and
    // explicit ungraded review; intentionally miss an answer to surface review.
    await click(btn('Wróć do szkoły'));await click(id('menu-btn'));await click(id('tab-today'));
    await click(btn('Otwórz lekcję bez chodzenia'));await scan('direct-theory');
    await click(btn('Pełna lekcja • 45 min w grze'));await id('classroom-note').waitFor({state:'visible'});await scan('direct-full-class');
    await click(id('close-lesson'));await id('sheet-today').waitFor({state:'visible'});
    await click(btn('Otwórz lekcję bez chodzenia'));await click(btn('Szybki test'));
    await id('answers').waitFor({state:'visible'});await scan('direct-quiz');
    const topic=await p.evaluate(()=>SchoolLessons.getById(SchoolGame.sim.getDayGuide().primary.lessonId));
    assert(topic&&topic.questions.length,'Expected current scheduled topic');
    for(let i=0;i<topic.questions.length;i++){
      await click(id('answers').locator('button').nth((topic.questions[i].answer+1)%4));
      await id('feedback').locator('strong').waitFor({state:'visible'});
      if(i===0)await scan('direct-feedback');
      await click(id('answer-actions').locator('button'));
    }
    await id('finish-actions').waitFor({state:'visible'});await scan('direct-result');
    await click(btn('Wróć do dziennika'));await id('sheet-today').waitFor({state:'visible'});await scan('guide-break');
    // The guide intentionally avoids duplicating a pending homework topic in
    // its optional review cards. Complete the real homework first, with a
    // missed response so practice remains useful and recommended.
    await click(id('guide-options').getByRole('button',{name:'Odrób pracę domową',exact:true}));await scan('homework-intro');
    const homework=await p.evaluate(()=>SchoolGame.sim.getHomework().find(task=>!task.done));assert(homework);
    await click(btn('Zacznij powtórkę'));await scan('homework-quiz');
    for(let i=0;i<2;i++){
      const q=topic.questions[(homework.day%topic.questions.length+i)%topic.questions.length];
      await click(id('answers').locator('button').nth((q.answer+1)%4));
      await id('feedback').locator('strong').waitFor({state:'visible'});await click(id('answer-actions').locator('button'));
    }
    await id('homework-done').waitFor({state:'visible'});await scan('homework-result');
    await click(id('homework-done').getByRole('button',{name:'Dziennik',exact:true}));await id('sheet-today').waitFor({state:'visible'});
    await click(id('guide-options').getByRole('button',{name:'Powtórz temat',exact:true}));await scan('review-intro');
    await click(btn('Zacznij powtórkę'));await scan('review-quiz');
    let reviewQuestions=0;
    while(await id('answers').count()){
      assert(reviewQuestions++<10);await click(id('answers').locator('button').first());
      await id('feedback').locator('strong').waitFor({state:'visible'});await click(id('answer-actions').locator('button'));
    }
    await id('review-done').waitFor({state:'visible'});await scan('review-result');
  }finally{await ctx.close();}
}
(async()=>{
  let browser,version=null,bundleSha256=null;
  try{
    const file=process.env.QA_BUNDLE||path.join(temp,'game.html');
    if(!process.env.QA_BUNDLE)execFileSync(process.env.PYTHON||(process.platform==='win32'?'python':'python3'),[path.join(root,'build_offline.py'),'--output',file],{stdio:'inherit'});
    bundleSha256=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    const url=pathToFileURL(file).href;
    browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--disable-webgl','--mute-audio']});
    version=browser.version();console.log(`Chromium ${version}; axe-core ${require('axe-core/package.json').version}; local offline bundle`);
    for(const [w,h,touch] of viewports)await checkScreens(browser,url,w,h,touch);
    assert.equal(records.length,50,'Expected all 25 screens in both viewports');
    assert.deepEqual(errors,[],'Page/console/request errors during audit');assert.deepEqual(external,[],'Unexpected external request');
    const significant=records.flatMap(s=>s.violations.filter(v=>v.impact==='critical'||v.impact==='serious').map(v=>({viewport:s.viewport,state:s.state,id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.summary}))})));
    if(significant.length) console.error(JSON.stringify(significant,null,2));
    const moderate=records.reduce((count,s)=>count+s.violations.filter(v=>v.impact!=='critical'&&v.impact!=='serious').reduce((n,v)=>n+v.nodes.length,0),0);
    const review=records.reduce((n,s)=>n+s.incomplete.reduce((k,v)=>k+v.nodes.length,0),0);
    console.log(`Axe: ${records.length} scanned states; ${significant.length} serious/critical rule-state findings; ${moderate} other node findings; ${review} needs-manual-review node findings.`);
    assert.equal(significant.length,0,'Critical/serious accessibility findings need correction');
  }finally{
    if(browser)await browser.close();
    if(reportPath)fs.writeFileSync(reportPath,JSON.stringify({browser:version,bundleSha256,axe:require('axe-core/package.json').version,records,errors,external},null,2));
    fs.rmSync(temp,{recursive:true,force:true});
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
