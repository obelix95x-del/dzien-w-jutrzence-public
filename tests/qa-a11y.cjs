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
const {createFailureArtifacts}=require('../scripts/qa-failure-artifacts.cjs');
const failureArtifacts=createFailureArtifacts('a11y');let diagnosticHash=null,diagnosticVersion=null;
const {seedSave}=require('./qa-extra-flows.cjs');
const axeSource=require.resolve('axe-core/axe.min.js');
const root=path.resolve(process.env.QA_PROJECT || path.join(__dirname,'..'));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'jutrzenka-a11y-'));
const records=[],errors=[],external=[];
const viewports=[[960,640,false],[320,568,true]];
const tags=['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'];
const reportPath=process.env.QA_A11Y_JSON;

async function scanScreen(p,width,height,state){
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
      if(result.violations.some(v=>v.impact==='critical'||v.impact==='serious'))await failureArtifacts.screenshot(p,{scenario:'axe',state});
      const issues=result.violations.map(x=>`${x.id}/${x.impact}:${x.nodes.length}`).join(', ')||'none';
      const review=result.incomplete.map(x=>`${x.id}:${x.nodes.length}`).join(', ')||'none';
      console.log(`${width}x${height} ${state}: violations ${issues}; manual review ${review}`);
}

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
  let currentState='startup';
  try{
    await p.goto(url);await p.waitForFunction(()=>window.SchoolGame?.renderer?.mode);
    // Canvas isolates the accessible DOM and avoids treating software GPU cost
    // or an unavailable WebGL context as an axe defect. This does not certify
    // the visual readability of every rendered 3D scene.
    assert.match(await p.evaluate(()=>SchoolGame.renderer.mode),/^Canvas/);
    await p.addScriptTag({path:axeSource});
    assert.equal(await p.evaluate(()=>axe.version),require('axe-core/package.json').version);
    const scan=state=>{currentState=state;return scanScreen(p,width,height,state);};
    await scan('home');
    await click(id('mp-open'));await id('mp-dialog').waitFor({state:'visible'});await scan('multiplayer-preview');await click(id('mp-close'));
    await click(id('character-gallery-btn'));await id('gallery-stage').locator('canvas').waitFor({state:'visible'});
    assert.equal(await id('gallery-person').locator('option').count(),34,'Merged cast: all 33 previous actors plus Bolek');
    assert.equal(await id('gallery-person').getByRole('option',{name:'Bolek',exact:true}).count(),1);
    await scan('gallery');await click(id('gallery-close'));
    await click(id('start-btn'));await id('hud').waitFor({state:'visible'});await scan('world');
    await click(id('menu-btn'));await id('sheet-today').waitFor({state:'visible'});await scan('journal-today');
    for(const name of ['study','atlas','faculty','settings']){
      await click(id('tab-'+name));await id('sheet-'+name).waitFor({state:'visible'});await scan('journal-'+name);
    }
    await click(id('tab-atlas'));await id('atlas-fast-travel').check();
    if(await p.evaluate(()=>SchoolWorld.stair?.stacked===true)){
      // Actual enabled cross-floor control and route-only HUD. This preserves
      // the original default Atlas scan and adds two settled states; choosing
      // the route may not move the player or trigger a floor transition.
      const before=await p.evaluate(()=>({pose:SchoolGame.player.getPose(),state:JSON.parse(JSON.stringify(SchoolGame.sim.state))}));
      await id('room-filter').fill('pokój nauczycielski');const walking=btn('Wyznacz trasę pieszo: Pokój nauczycielski');
      assert(await walking.isVisible());assert.equal(await btn('Przejdź do: Pokój nauczycielski').count(),0);await scan('atlas-walking-only');
      await click(walking);await id('menu-modal').waitFor({state:'hidden'});await p.waitForFunction(()=>SchoolGame.player.getNavigationStatus().targetId==='pokoj-nauczycielski');
      assert.deepEqual(await p.evaluate(()=>({pose:SchoolGame.player.getPose(),state:JSON.parse(JSON.stringify(SchoolGame.sim.state))})),before);
      assert.match(await id('route-detail').innerText(),/schod/i);assert.doesNotMatch(await id('route-detail').innerText(),/E\s*[·:]/);await scan('world-cross-floor-route');
      await click(id('atlas-btn'));await id('sheet-atlas').waitFor({state:'visible'});assert(await id('atlas-fast-travel').isChecked());
    }
    await id('room-filter').fill('matematyka');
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
  }catch(e){await failureArtifacts.capture(p,{scenario:'axe',state:currentState,browser:browser.version(),backend:'Canvas 3D',bundleSha256:diagnosticHash,counts:{external:external.length,errors:errors.length,states:records.length}},e);throw e;}finally{await ctx.close();}
}
// Additional v20 DOM coverage from actual activity entry and synthetic
// local save fixtures. No rendering replacement, no external traffic.
async function extraScreenContext(browser,url,width,height,touch,setup,exercise){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:'reduce',locale:'pl-PL'});
  let p,currentState='extra-startup';
  try{
    await ctx.setOffline(true);
    await ctx.route('**/*',route=>{
      const request=route.request().url();
      if(request===url||request.startsWith('data:')||request.startsWith('blob:'))return route.continue();
      external.push(request);return route.abort();
    });
    const releaseSetup=setup?await setup(ctx):null;
    p=await ctx.newPage();p.setDefaultTimeout(45000);
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    p.on('requestfailed',r=>errors.push(`${r.url()}: ${r.failure()?.errorText}`));
    await p.goto(url);if(typeof releaseSetup==='function')await releaseSetup();await p.waitForFunction(()=>window.SchoolGame?.renderer?.mode);
    assert.match(await p.evaluate(()=>SchoolGame.renderer.mode),/^Canvas/);
    await p.addScriptTag({path:axeSource});assert.equal(await p.evaluate(()=>axe.version),require('axe-core/package.json').version);
    const id=name=>p.locator('#'+name),btn=name=>p.getByRole('button',{name,exact:true}),click=l=>touch?l.tap():l.click(),scan=state=>{currentState=state;return scanScreen(p,width,height,state);};
    await exercise({p,id,btn,click,scan});
  }catch(e){await failureArtifacts.capture(p,{scenario:'axe-extra',state:currentState,browser:browser.version(),backend:'Canvas 3D',bundleSha256:diagnosticHash,counts:{external:external.length,errors:errors.length,states:records.length}},e);throw e;}finally{await ctx.close();}
}
async function checkExtraScreens(browser,url,width,height,touch){
  await extraScreenContext(browser,url,width,height,touch,null,async({p,id,btn,click,scan})=>{
    await click(id('free-btn'));await id('hud').waitFor({state:'visible'});
    async function enter(search,label,expected){
      await click(id('atlas-btn'));await id('sheet-atlas').waitFor({state:'visible'});
      if(!await id('atlas-fast-travel').isChecked())await id('atlas-fast-travel').check();
      await id('room-filter').fill(search);await click(btn('Przejdź do: '+label));
      await id('interact-btn').waitFor({state:'visible'});await p.waitForFunction(expected=>SchoolGame.player.getNear()?.id===expected,expected,{timeout:20000});await click(id('interact-btn'));await id('lesson-modal').waitFor({state:'visible'});
    }
    await enter('Kadra Iota','Nauczyciel: Kadra Iota','teacher-iota');
    await id('teacher-choice').locator('input[type="search"]').fill('funkci liniowej');
    await click(btn('Szukaj w banku odpowiedzi'));await id('teacher-choice').locator('.teacher-suggestions button').first().waitFor({state:'visible'});
    await scan('teacher-suggestions');await click(id('teacher-choice').locator('.teacher-suggestions button').first());
    await scan('teacher-response');await click(id('close-lesson'));await id('lesson-modal').waitFor({state:'hidden'});
    await enter('Przerwa na rozruch','Przerwa na rozruch','szatnia-klub');await scan('gym-picker');
    await click(btn('Próba Kane’a · fizyka ruchu'));await click(btn('B. 2 m/s w lewo'));
    await btn('Uruchom animację').waitFor({state:'visible'});await scan('gym-choice');
    await click(btn('Wróć do szkoły'));await id('lesson-modal').waitFor({state:'hidden'});
    await enter('karne piłka','Przerwa na rozruch','szatnia-klub');await click(btn('Rzuty karne · trening celności'));
    await p.locator('.sf-cell').first().waitFor({state:'visible'});await scan('penalty-aim');
    await click(p.locator('.sf-cell').first());await click(p.locator('.sf-shoot'));await scan('penalty-result');
    await click(p.locator('.sf-exit'));await id('lesson-modal').waitFor({state:'hidden'});
    await enter('kredowe echo','Plac zabaw (w grze)','playground');await click(btn('Kredowe echo · gra pamięciowa'));
    await scan('echo-study');await click(btn('Zakryj wzór i zagraj'));await scan('echo-play');
  });
  const current='\ud800broken\x00\udc00';
  const legacy=JSON.stringify({version:1,day:1,grades:[{day:1,subject:'math',lessonId:'historical-fictional-topic',correct:1,total:2}]});
  await extraScreenContext(browser,url,width,height,touch,ctx=>seedSave(ctx,url,{current,legacy}),async({id,btn,click,scan})=>{
    await click(id('free-btn'));await click(id('menu-btn'));await click(id('tab-settings'));await id('sheet-settings').waitFor({state:'visible'});
    await btn('Pobierz zapis chroniony (surowy)').waitFor({state:'visible'});await scan('protected-save');
    const archive=JSON.stringify({format:'jutrzenka-raw-backup-v1',slots:[{key:'v2',raw:current},{key:'v1',raw:legacy}]});
    await id('save-file-input').setInputFiles({name:'chroniony.json',mimeType:'application/json',buffer:Buffer.from(archive)});
    await id('save-review').getByRole('heading',{name:'Podgląd oryginalnych zapisów'}).waitFor({state:'visible'});await scan('raw-recovery-preview');
    await id('save-file-input').setInputFiles({name:'niepoprawny.json',mimeType:'application/json',buffer:Buffer.from('{bad')});
    await id('save-recovery-status').getByText(/nie jest poprawną/).waitFor({state:'visible'});await scan('recovery-invalid-file');
  });
  const homework=require('./ui-homework-overview-flow.cjs').makeFixture(root);
  await extraScreenContext(browser,url,width,height,touch,ctx=>seedSave(ctx,url,{current:homework,legacy}),async({id,click,scan})=>{
    await id('continue-btn').waitFor({state:'visible'});await click(id('continue-btn'));await click(id('menu-btn'));await click(id('tab-study'));await id('sheet-study').waitFor({state:'visible'});
    assert.equal(await id('homework-list').locator('[data-homework-state="pending"]').count(),12);
    assert.equal(await id('homework-list').locator('[data-homework-state="done"]').count(),3);
    await scan('bounded-homework');
  });
}

(async()=>{
  let browser,version=null,bundleSha256=null;
  try{
    const file=process.env.QA_BUNDLE||path.join(temp,'game.html');
    if(!process.env.QA_BUNDLE)execFileSync(process.env.PYTHON||(process.platform==='win32'?'python':'python3'),[path.join(root,'build_offline.py'),'--output',file],{stdio:'inherit'});
    bundleSha256=createHash('sha256').update(fs.readFileSync(file)).digest('hex');diagnosticHash=bundleSha256;
    const url=pathToFileURL(file).href;
    browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--disable-webgl','--mute-audio']});
    version=browser.version();diagnosticVersion=version;console.log(`Chromium ${version}; axe-core ${require('axe-core/package.json').version}; local offline bundle`);
    for(const [w,h,touch] of viewports){await checkScreens(browser,url,w,h,touch);await checkExtraScreens(browser,url,w,h,touch);}
    assert.equal(records.length,80,'Expected all 40 screens including team minigames and multiplayer preview in both viewports');
    assert.deepEqual(errors,[],'Page/console/request errors during audit');assert.deepEqual(external,[],'Unexpected external request');
    const significant=records.flatMap(s=>s.violations.filter(v=>v.impact==='critical'||v.impact==='serious').map(v=>({viewport:s.viewport,state:s.state,id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.summary}))})));
    if(significant.length){
      failureArtifacts.report({scenario:'axe',browser:version,backend:'Canvas 3D',bundleSha256,counts:{external:external.length,errors:errors.length,states:records.length},rules:significant.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length,state:v.state}))},new assert.AssertionError({message:'Automated accessibility gate failed'}));
      console.error(JSON.stringify(significant,null,2));
    }
    const moderate=records.reduce((count,s)=>count+s.violations.filter(v=>v.impact!=='critical'&&v.impact!=='serious').reduce((n,v)=>n+v.nodes.length,0),0);
    const review=records.reduce((n,s)=>n+s.incomplete.reduce((k,v)=>k+v.nodes.length,0),0);
    console.log(`Axe: ${records.length} scanned states; ${significant.length} serious/critical rule-state findings; ${moderate} other node findings; ${review} needs-manual-review node findings.`);
    assert.equal(significant.length,0,'Critical/serious accessibility findings need correction');
  }finally{
    if(browser)await browser.close();
    if(reportPath)fs.writeFileSync(reportPath,JSON.stringify({browser:version,bundleSha256,axe:require('axe-core/package.json').version,records,errors,external},null,2));
    fs.rmSync(temp,{recursive:true,force:true});
  }
})().catch(err=>{failureArtifacts.report({scenario:'axe-setup-or-gate',browser:diagnosticVersion,bundleSha256:diagnosticHash,counts:{external:external.length,errors:errors.length,states:records.length}},err);console.error(err);process.exitCode=1;});
