/** Exercise the journal, wayfinding and keyboard navigation through the shipped UI. */
const assert = require("node:assert/strict");

module.exports = async function journalFlow({page, touch}) {
  const ui = id => page.locator("#" + id);
  const click = locator => touch ? locator.tap() : locator.click();
  const nav = ui("journal-tabs");
  if(touch){
    const hits=await page.evaluate(()=>[".school-sprint-btn",".school-jump-btn"].map(selector=>{
      const node=document.querySelector(selector);const rect=node.getBoundingClientRect();
      return {id:selector,width:rect.width,height:rect.height,hit:node.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2))};
    }));
    for(const entry of hits)assert.ok(entry.hit&&entry.width>=44&&entry.height>=44,"Touch target covered or too small: "+JSON.stringify(entry));
  }
  if (touch) await click(ui("atlas-btn"));
  else { await ui("game").focus(); await page.keyboard.press("m"); }
  await ui("sheet-atlas").waitFor({state:"visible"});
  const all = await ui("room-rows").locator(":scope > div").count();
  assert.ok(all > 40, "Atlas lists the fictional campus destinations");
  const visible = () => ui("room-rows").locator(":scope > div:visible");
  await ui("room-floor").selectOption("1");
  const floorSubset = await visible().count();
  assert.ok(floorSubset > 0 && floorSubset < all);
  assert.deepEqual(await visible().evaluateAll(rows => [...new Set(rows.map(r => r.dataset.floor))]), ["1"]);
  await ui("room-category").selectOption("learn");
  const learningRows=await visible().count();
  assert.ok(learningRows > 0 && learningRows <= floorSubset);
  assert.deepEqual(await visible().evaluateAll(rows => [...new Set(rows.map(r => r.dataset.category))]), ["learn"]);
  await ui("room-filter").fill("xxxxxxxxxxxx");
  assert.equal(await visible().count(), 0);
  assert.match(await ui("room-count").innerText(), /Brak pasujących miejsc/);
  await click(ui("room-clear"));
  assert.equal(await visible().count(), all);
  assert.equal(await ui("room-category").inputValue(),"");
  const travel=ui("atlas-fast-travel");
  await travel.check();assert.ok(await page.locator(".atlas-travel:visible").count()>0);
  await travel.uncheck();assert.equal(await page.locator(".atlas-travel:visible").count(),0);

  await ui("room-filter").fill("matematyka");
  assert.ok(await visible().count() > 0 && await visible().count() < all);
  const checkSheet = async key => {
    assert.equal(await nav.getByRole("tab",{selected:true}).getAttribute("id"), "tab-" + key);
    assert.equal(await page.getByRole("tabpanel").count(), 1);
    const sizes = await page.locator("#menu-modal .paper-body").evaluate(el => [el.scrollWidth, el.clientWidth]);
    assert.ok(sizes[0] <= sizes[1] + 1, key + ": content overflow " + sizes);
  };
  await checkSheet("atlas");
  if (!touch) {
    await ui("tab-atlas").focus(); await page.keyboard.press("ArrowRight"); await checkSheet("faculty");
    await page.keyboard.press("End"); await checkSheet("settings");
    await page.keyboard.press("Home"); await checkSheet("today");
  }
  for (const key of ["settings", "study", "faculty", "today"]) {
    await click(ui("tab-"+key)); await checkSheet(key);
  }
  await click(page.getByRole("button",{name:"Wyznacz trasę do sali",exact:true}));
  await ui("menu-modal").waitFor({state:"hidden"});
  await page.waitForFunction(()=>/Matematyka/i.test(document.getElementById("goal-label").textContent));
};
