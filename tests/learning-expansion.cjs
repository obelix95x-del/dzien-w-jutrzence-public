// Run: node tests/learning-expansion.cjs
// Optional integrated UI test: CHROMIUM_PATH=/usr/bin/chromium node tests/learning-expansion.cjs --browser
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
global.window=global;
const dist=path.resolve(__dirname,'../dist');
require(path.join(dist,'lessons.js'));
const bank=SchoolLessons;
const all=bank.subjects.flatMap(s=>s.lessons);
const prompts=new Set();
for(const lesson of all){
  const card=bank.getPractice(lesson.id);
  assert.ok(card,'No optional exercise for '+lesson.id);
  for (const field of ['prompt','hint','solution']){
    assert.equal(typeof card[field],'string');
    assert.ok(card[field].trim(),lesson.id+' '+field);
  }
  assert.equal(new Set([card.prompt,card.hint,card.solution]).size,3);
  assert(!prompts.has(card.prompt),'Duplicated prompt: '+lesson.id);prompts.add(card.prompt);
  assert(!lesson.questions.some(q=>q.prompt===card.prompt), 'Reuses graded prompt: '+lesson.id);
  assert(Object.isFrozen(card));
}
for(const bad of [null,undefined,2,{},'missing','__proto__']) assert.equal(bank.getPractice(bad),null);
const before=JSON.stringify(bank.subjects);
function node(ownerDocument,tagName){
  return {ownerDocument,tagName,children:[],textContent:'',open:false,
    append(...children){this.children.push(...children);},
    replaceChildren(...children){this.children=[...children];}};
}
const doc={createElement(tag){return node(this,tag);}};
const host=doc.createElement('section');
for (const lesson of all){
  const card=bank.getPractice(lesson.id),panel=bank.mountPractice(host,lesson.id);
  assert.deepEqual(host.children,[panel],'Repeated render must replace old card');
  assert.equal(panel.tagName,'details');assert.equal(panel.open,false);
  assert.equal(panel.children[0].tagName,'summary');
  assert(panel.children.some(x=>x.textContent===card.prompt));
  const controls=panel.children.filter(x=>x.tagName==='details');
  assert.equal(controls.length,2);
  for(const [i,field] of ['hint','solution'].entries()){
    assert.equal(controls[i].open,false);
    assert.equal(controls[i].children[0].tagName,'summary');
    assert.equal(controls[i].children[1].textContent,card[field]);
  }
}
assert.equal(bank.mountPractice(null,all[0].id),null);
assert.equal(bank.mountPractice(host,'bad-id'),null);
assert.equal(JSON.stringify(bank.subjects),before,'Practice changed graded materials');
console.log(prompts.size+' distinct optional challenges across '+bank.subjects.length+' subjects; disclosure, defensive input and graded-data contracts passed.');

async function browserTest(){
  const {chromium}=require('playwright-core');
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  try {
    for(const viewport of [{width:1280,height:800},{width:375,height:720}]){
      const ctx=await browser.newContext({viewport});
      const page=await ctx.newPage();
      await page.goto(pathToFileURL(path.join(dist,'index.html')).href);
      await page.waitForFunction(()=>window.SchoolGame?.debug);
      await page.locator('#study-start-btn').click();
      await page.locator('#study-subject').selectOption('it');
      await page.locator('#study-search').fill('bity');
      await page.getByRole('button',{name:/Pracownia danych: bity/}).click();
      const scores=()=>page.evaluate(()=>{
        const s=SchoolGame.sim.state;return JSON.stringify([s.grades,s.xp,s.day,s.phase,s.period]);
      });
      const scoresBefore=await scores();
      async function exercise(lessonId,next){
        const practice=page.getByText('Spróbuj bez oceny',{exact:true});
        // Let the modal's initial focus move finish before driving the native disclosure.
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        await practice.focus();await page.keyboard.press('Enter');
        const card=bank.getPractice(lessonId);
        await page.getByText(card.prompt,{exact:true}).waitFor({state:'visible'});
        assert(!await page.getByText(card.solution,{exact:true}).isVisible());
        await page.getByText('Mała podpowiedź',{exact:true}).click();
        await page.getByText(card.hint,{exact:true}).waitFor({state:'visible'});
        assert(!await page.getByText(card.solution,{exact:true}).isVisible());
        await page.getByText('Porównaj rozwiązanie',{exact:true}).click();
        await page.getByText(card.solution,{exact:true}).waitFor({state:'visible'});
        assert.equal(await scores(),scoresBefore);
        await page.getByRole('button',{name:next,exact:true}).click();
        assert(await page.locator('#answers').isVisible());
        assert.equal(await page.getByText('Spróbuj bez oceny',{exact:true}).count(),0);
      }
      await exercise('it-binarne','Zacznij trening');
      await page.evaluate(()=>SchoolGame.debug.openLesson(SchoolGame.world.interactables.find(i=>i.kind==='lesson'&&i.subject==='math'),0));
      await exercise('math-cena','Szybki test');
      await ctx.close();
    }
    console.log('Both entry points (catalog / classroom): keyboard reveal, independent hint/solution, grade/XP/clock invariants and transition to quiz passed on desktop and phone.');
  }finally{await browser.close();}
}
if(process.argv.includes('--browser')) browserTest().catch(err=>{console.error(err);process.exitCode=1;});
