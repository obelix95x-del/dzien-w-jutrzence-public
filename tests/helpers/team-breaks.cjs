/* Integration regression: use the shipped Atlas and both actual minigames.
 * Observe only HUD, DOM and storage. No pose injection or real peer/relay. */
'use strict';
const assert=require('node:assert/strict');
async function preventNetwork(ctx){
  await ctx.addInitScript(()=>{
    window.__qaTeamNet={peer:0,fetch:0};
    window.RTCPeerConnection=class {constructor(){window.__qaTeamNet.peer++;throw Error('Unexpected peer creation in solo/preview');}};
    window.fetch=()=>{window.__qaTeamNet.fetch++;throw Error('Unexpected fetch in solo/preview');};
  });
}
async function flow({page,touch}){
  const id=k=>page.locator('#'+k), btn=k=>page.getByRole('button',{name:k,exact:true});
  const press=b=>touch?b.tap():b.click(), net=()=>page.evaluate(()=>window.__qaTeamNet);
  const stats=()=>page.evaluate(()=>({xp:SchoolGame.sim.state.xp,grades:SchoolGame.sim.state.grades.length}));
  const zero={peer:0,fetch:0};
  assert.deepEqual(await net(),zero);
  await press(id('mp-open'));await id('mp-dialog').waitFor({state:'visible'});
  assert.match(await id('mp-dialog').innerText(),/wspóln|znajom/i);
  await press(id('mp-close'));await id('mp-dialog').waitFor({state:'hidden'});
  assert.deepEqual(await net(),zero,'Simply opening the multiplayer panel must not contact anyone');
  await press(id('free-btn'));await id('hud').waitFor({state:'visible'});
  const baseline=await stats();
  async function enter(query,label){
    await press(id('atlas-btn'));await id('sheet-atlas').waitFor({state:'visible'});
    if(!await id('atlas-fast-travel').isChecked())await id('atlas-fast-travel').check();
    await id('room-filter').fill(query);
    // Both activities are on the ground floor and part of the shared breaks filter.
    await id('room-category').selectOption('break');await id('room-floor').selectOption('1');
    assert.match(await id('room-count').innerText(),/Brak pasujących miejsc/);
    await id('room-floor').selectOption('0');await press(btn('Przejdź do: '+label));
    await id('menu-modal').waitFor({state:'hidden'});await press(id('interact-btn'));await id('lesson-modal').waitFor({state:'visible'});
  }
  async function assertFit(selector){
    const fits=await page.locator(selector).evaluate(node=>node.scrollWidth<=node.clientWidth+1&&node.getBoundingClientRect().right<=innerWidth+1);
    assert(fits,selector+' must not overflow the game on this viewport');
  }
  await enter('kredowe echo','Plac zabaw (w grze)');
  await press(btn('Kredowe echo · gra pamięciowa'));
  await assertFit('.break-echo');
  for(let n=3;n<=5;n++){
    const names=await page.locator('.break-echo-mark small').allTextContents();
    assert.equal(names.length,n);
    await press(btn('Zakryj wzór i zagraj'));
    for(const name of names){
      const shape=['Koło','Trójkąt','Kwadrat','Romb'].indexOf(name);
      assert(shape!==-1,name);const key=btn(name+' '+(shape+1));
      assert.equal(await key.getAttribute('aria-keyshortcuts'),String(shape+1));await press(key);
    }
  }
  assert.equal(await page.locator('.break-echo').getAttribute('data-phase'),'done');
  assert.deepEqual(await stats(),{xp:baseline.xp+2,grades:baseline.grades});
  await press(btn('Wróć na dziedziniec'));await id('lesson-modal').waitFor({state:'hidden'});
  await enter('karne piłka','Przerwa na rozruch');await press(btn('Rzuty karne · trening celności'));
  await assertFit('.sf-break');
  for(let n=0;n<5;n++){
    let target=page.locator('.sf-cell.sf-target');assert.equal(await target.count(),1);
    if((await target.getAttribute('aria-label')).includes('pole bronione'))await press(page.locator('.sf-toggle'));
    assert.match(await target.getAttribute('aria-label'),/pole wolne/);await press(target);await press(page.locator('.sf-shoot'));
    assert.match(await page.locator('.sf-status').innerText(),/Gol w cel/);if(n<4)await press(page.locator('.sf-next'));
  }
  assert.equal(await page.locator('.sf-score').innerText(),'10 / 10 pkt');
  const end={xp:baseline.xp+4,grades:baseline.grades};assert.deepEqual(await stats(),end);
  await press(page.locator('.sf-exit'));await id('lesson-modal').waitFor({state:'hidden'});
  assert.deepEqual(await net(),zero);
  await page.reload();await press(id('continue-btn'));await id('hud').waitFor({state:'visible'});assert.deepEqual(await stats(),end);
  assert.deepEqual(await net(),zero);
  console.log('Actual shipped directory aliases + two full minigames (3 echo rounds, 5 perfect penalties), +4 XP, no grades, persisted reload, preview and solo zero network/peer calls.');
}
module.exports={preventNetwork,flow};
