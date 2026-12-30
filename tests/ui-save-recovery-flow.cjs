/** Browser-only local protected save UI. No external service or network.
 * Actual file downloads, chooser change, previews and confirmation; explicitly
 * synthetic delayed reads/storage changes exercise adversarial stale guards.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
function helpers(page,touch){
 const id=n=>page.locator('#'+n),named=n=>page.getByRole('button',{name:n,exact:true}),click=l=>touch?l.tap():l.click();
 const settings=async()=>{await click(id('menu-btn'));await click(id('tab-settings'));await id('sheet-settings').waitFor({state:'visible'});};
 const setFile=async(text,name='kopia.json')=>id('save-file-input').setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(text)});
 const snapshot=()=>page.evaluate(()=>({state:JSON.parse(JSON.stringify(SchoolGame.sim.state)),pose:SchoolGame.player.getPose(),persistence:SchoolGame.sim.persistence,current:localStorage.getItem(SchoolSim.storageKey),legacy:localStorage.getItem(SchoolSim.storageKey.replace(/2$/,'1')),writes:window.__simWrites||[],deletes:window.__simDeletes||[]}));
 let dialogs=0,decision='dismiss';page.on('dialog',async dialog=>{dialogs++;if(decision==='accept')await dialog.accept();else await dialog.dismiss();});
 const download=async(label)=>{const [event]=await Promise.all([page.waitForEvent('download'),click(named(label))]);assert.equal(await event.failure(),null);return {text:await fs.readFile(await event.path(),'utf8'),name:event.suggestedFilename()};};
 const start=()=>click(id('free-btn'));
 return {id,named,click,settings,setFile,snapshot,download,start,dialogs:()=>dialogs,decide:value=>decision=value};
}
module.exports=async function protectedRecoveryFlow({page,touch=false,initialRaw,legacyRaw}){
 const h=helpers(page,touch),{id,named,click,settings,setFile,snapshot,download,start}=h;
 await start();assert.equal(await page.evaluate(()=>SchoolGame.sim.persistence),'protected');
 // Actual activity creates in-memory progress distinct from the original.
 await click(id('atlas-btn'));await id('atlas-fast-travel').check();await id('room-filter').fill('Ogród');await click(named('Przejdź do: Ogród • odpoczynek'));
 await id('interact-btn').waitFor({state:'visible'});await click(id('interact-btn'));
 await settings();const before=await snapshot();assert.equal(before.state.xp,2);assert.equal(before.current,initialRaw);assert.equal(before.legacy,legacyRaw);assert.deepEqual(before.writes,[]);assert.deepEqual(before.deletes,[]);
 assert.match(await id('data-actions').innerText(),/tylko aktualny postęp w pamięci/);
 const session=await download('Pobierz zapis tej sesji');assert.match(session.name,/Jutrzenka-zapis-dzien/);assert.equal(JSON.parse(session.text).xp,2);
 const archive=await download('Pobierz zapis chroniony (surowy)');assert.match(archive.name,/chroniony-oryginal/);const wrapper=JSON.parse(archive.text);
 assert.deepEqual(wrapper,{format:'jutrzenka-raw-backup-v1',slots:[{key:'v2',raw:initialRaw},{key:'v1',raw:legacyRaw}]});assert.deepEqual(await snapshot(),before);
 async function showRaw(){await setFile(archive.text,'chroniony.json');await id('save-review').getByRole('heading',{name:'Podgląd oryginalnych zapisów'}).waitFor({state:'visible'});}
 await setFile('{niepoprawny');await id('save-recovery-status').getByText(/nie jest poprawną/).waitFor({state:'visible'});assert.equal(h.dialogs(),0);assert.deepEqual(await snapshot(),before);
 await showRaw();assert.equal(await named('Przywróć zapis v2').count(),0);assert.equal(await named('Przywróć zapis v1').isVisible(),true);
 assert.match(await id('save-review').innerText(),/Nieczytelny lub nowszy zapis/);assert(!((await id('save-review').innerText()).includes('broken')),'Raw protected text must not appear in UI');assert.deepEqual(await snapshot(),before);
 // Narrow and large-text preview remains usable; test rendered bounds, not only CSS.
 const original=page.viewportSize();await page.setViewportSize({width:320,height:568});await page.evaluate(()=>document.documentElement.style.fontSize='200%');
 const geometry=await page.evaluate(()=>{const body=document.querySelector('#menu-modal .paper-body'),buttons=[...document.querySelectorAll('#save-review button')];return {overflow:body.scrollWidth>body.clientWidth+1,buttons:buttons.map(b=>{const r=b.getBoundingClientRect();return {w:r.width,h:r.height,x:r.x,right:r.right};}),vw:innerWidth};});
 assert(!geometry.overflow);assert(geometry.buttons.every(b=>b.w>=44&&b.h>=44&&b.x>=0&&b.right<=geometry.vw+1));
 await page.evaluate(()=>document.documentElement.style.fontSize='');await page.setViewportSize(original);
 // Cancel invalidates the detached confirmation control.
 await page.evaluate(()=>{window.__oldRestore=[...document.querySelectorAll('#save-review button')].find(b=>b.textContent==='Przywróć zapis v1');});
 await click(named('Anuluj wczytywanie'));await page.evaluate(()=>__oldRestore.dispatchEvent(new MouseEvent('click',{bubbles:true})));assert.equal(h.dialogs(),0);assert(await id('save-review').isHidden());assert.deepEqual(await snapshot(),before);
 // Actual File input with adversarial deferred read: close, choose another tab,
 // choose another file or cancel while pending. A resolved old promise is inert.
 await page.evaluate(()=>{
  const original=File.prototype.text;window.__delayRead=false;
  File.prototype.text=function(){if(!window.__delayRead)return original.call(this);window.__delayRead=false;const chosen=this;return new Promise(resolve=>{window.__completeRead=async()=>{const text=await original.call(chosen);resolve(text);};});};
 });
 async function delay(){await page.evaluate(()=>{window.__delayRead=true;window.__completeRead=null;});await setFile(archive.text);await page.waitForFunction(()=>typeof __completeRead==='function');assert.match(await id('save-review').innerText(),/Sprawdzanie kopii/);}
 async function resolve(){await page.evaluate(async()=>{await __completeRead();await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));});}
 await delay();await click(id('close-menu'));await settings();await resolve();assert(await id('save-review').isHidden());assert.equal(h.dialogs(),0);assert.deepEqual(await snapshot(),before);
 await delay();await click(id('tab-today'));await click(id('tab-settings'));await resolve();assert(await id('save-review').isHidden());assert.equal(h.dialogs(),0);assert.deepEqual(await snapshot(),before);
 await delay();await click(named('Anuluj wczytywanie'));await resolve();assert(await id('save-review').isHidden());assert.equal(h.dialogs(),0);assert.deepEqual(await snapshot(),before);
 await delay();await setFile('{bad');await id('save-recovery-status').getByText(/nie jest poprawną/).waitFor({state:'visible'});await resolve();assert(await id('save-review').isHidden());assert.equal(h.dialogs(),0);assert.deepEqual(await snapshot(),before);
 // Dismiss actual destructive confirmation; then explicit v1 restores canonical v2.
 await showRaw();await click(named('Przywróć zapis v1'));assert.equal(h.dialogs(),1);assert.deepEqual(await snapshot(),before);
 await showRaw();h.decide('accept');await click(named('Przywróć zapis v1'));assert.equal(h.dialogs(),2);
 const restored=await snapshot();assert.equal(restored.persistence,'saved');assert.equal(restored.legacy,legacyRaw);assert.equal(restored.writes.length,1);assert.deepEqual(restored.deletes,[]);
 const adopted=await page.evaluate(text=>JSON.parse(SchoolSim.prepareRawBackup(text,'v1').text),archive.text);
 assert.deepEqual(restored.state,adopted);assert.equal(await id('save-recovery-status').innerText(),'Zaimportowano zapis gry.');
 assert.equal(await named('Pobierz zapis chroniony (surowy)').count(),0);
 console.log('Protected actual raw/session downloads preserve UTF-16 strings and both keys, preview read-only, narrow/200% layout, explicit cancellation/confirmed readable v1 adoption PASS; synthetic delayed/overlapping/closed/tab/cancel callbacks inert.');
};
module.exports.lateConflict=async function lateConflict({page,initialRaw,legacyRaw}){
 const h=helpers(page,false),{id,named,click,settings,setFile,snapshot,start}=h;await start();await settings();
 const archive=await page.evaluate(()=>SchoolGame.sim.exportRawBackup().text);
 await setFile(archive);await named('Przywróć zapis v1').waitFor({state:'visible'});
 // Adversarial in-memory activity supersedes the exact selected state identity.
 await page.evaluate(()=>SchoolGame.sim.markActivity('gym'));const changed=await snapshot();
 await click(named('Przywróć zapis v1'));assert.equal(h.dialogs(),0);assert.deepEqual(await snapshot(),changed);
 assert.match(await id('save-recovery-status').innerText(),/Postęp lub stan zapisu zmienił się/);
 await setFile(archive);await named('Przywróć zapis v1').waitFor({state:'visible'});
 // Adversarial same-origin writer simulated by mutating legacy while selected.
 await page.evaluate(()=>localStorage.setItem(SchoolSim.storageKey.replace(/2$/,'1'),'newer-legacy'));
 const before=await snapshot();await click(named('Przywróć zapis v1'));assert.equal(h.dialogs(),0);assert.deepEqual((await snapshot()).state,before.state);assert.equal((await snapshot()).current,initialRaw);assert.equal((await snapshot()).legacy,'newer-legacy');assert.equal((await snapshot()).writes.length,before.writes.length);
 assert.match(await id('save-recovery-status').innerText(),/zmienił się w innej karcie/);
 console.log('Synthetic stale selected state and late protected legacy change rejected before confirmation, both new raw/state preserved.');
};
module.exports.uncertain=async function uncertain({page,initialRaw,legacyRaw}){
 const h=helpers(page,false),{id,named,click,settings,setFile,snapshot,start}=h;await start();await settings();
 const archive=await page.evaluate(()=>SchoolGame.sim.exportRawBackup().text);await setFile(archive);await named('Przywróć zapis v1').waitFor({state:'visible'});
 await page.evaluate(()=>{const write=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key===SchoolSim.storageKey)throw new DOMException('QA quota denied','QuotaExceededError');return write.call(this,key,value);};});
 h.decide('accept');await click(named('Przywróć zapis v1'));assert.equal(h.dialogs(),1);
 const after=await snapshot();assert.equal(after.persistence,'unavailable');assert.equal(after.current,initialRaw);assert.equal(after.legacy,legacyRaw);
 const expected=await page.evaluate(text=>JSON.parse(SchoolSim.prepareRawBackup(text,'v1').text),archive);assert.deepEqual(after.state,expected);
 assert.match(await id('save-recovery-status').innerText(),/Zapis trwały niepotwierdzony \(mógł zostać wykonany\)/);
 console.log('Synthetic denied protected write: candidate retained in memory, raw unchanged in fixture, clear non-durable/uncertain warning.');
};
module.exports.portable=async function portable({page,text,oversizePath}){
 const h=helpers(page,false),{id,named,click,settings,setFile,snapshot,start}=h;await start();await settings();
 const previous=await snapshot();
 if(oversizePath){
  await page.evaluate(()=>{window.__readCount=0;const read=File.prototype.text;File.prototype.text=function(){__readCount++;return read.call(this);};});
  await id('save-file-input').setInputFiles(oversizePath);await id('save-recovery-status').getByText(/przekracza limit podglądu/).waitFor({state:'visible'});
  assert.equal(await page.evaluate(()=>__readCount),0);assert.deepEqual(await snapshot(),previous);assert.equal(h.dialogs(),0);
 }
 await setFile(text+' '.repeat(1200000));await named('Wczytaj i zastąp postęp').waitFor({state:'visible'});assert.deepEqual(await snapshot(),previous);assert.equal(h.dialogs(),0);
 h.decide('accept');await click(named('Wczytaj i zastąp postęp'));assert.equal(h.dialogs(),1);assert.equal(await page.evaluate(()=>SchoolGame.sim.persistence),'saved');assert.equal(await id('save-recovery-status').innerText(),'Zaimportowano zapis gry.');
 console.log('Actual valid portable file >1MB accepted under shared codec bound; preview read-only until confirmed import.'+(oversizePath?' Oversize file rejected before text() read.':''));
};

module.exports.archiveLimit=async function archiveLimit({page,archivePath}){
 const h=helpers(page,false),{id,named,settings,snapshot,start}=h;await start();await settings();
 const before=await snapshot();
 await id('save-file-input').setInputFiles(archivePath);await id('save-review').getByRole('heading',{name:'Podgląd oryginalnych zapisów'}).waitFor({state:'visible'});
 assert.match(await id('save-review').innerText(),/Zapis za duży do sprawdzenia – zachowaj kopię archiwalną/);
 assert.equal(await named('Przywróć zapis v2').count(),0);assert(await named('Przywróć zapis v1').isVisible());
 assert.deepEqual(await snapshot(),before);assert.equal(h.dialogs(),0);
 console.log('Actual large raw envelope: over-limit inner v2 is archive-only; separate readable v1 preview remains available, no mutation.');
};
