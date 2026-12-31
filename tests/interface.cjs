// node tests/interface.cjs; full rendered test: node tests/interface.cjs --browser
// Optional development dependency: playwright + its Chromium install.
// CHROMIUM_PATH may point to a compatible system browser.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const dist = path.resolve(__dirname, "../dist");
const source = name => fs.readFileSync(path.join(dist, name), "utf8");
const html = source("index.html"), css = source("style.css"), player = source("player.js");
for (const id of ["start-btn", "free-btn", "menu-btn", "touch-pad", "character-gallery", "gallery-close", "game"]) {
  assert.equal((html.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id);
}
for (const [dialog, heading] of [["menu-modal","menu-title"], ["lesson-modal","lesson-title"], ["character-gallery","gallery-title"]]) {
  const opening = html.match(new RegExp('<[^>]*id="' + dialog + '"[^>]*>'))?.[0] || "";
  assert.ok(opening.includes('aria-labelledby="' + heading + '"'), dialog + " needs a name");
  assert.ok(html.includes('id="' + heading + '"'));
}
for (const cls of ["school-thumbstick", "school-jump-btn", "school-guide-wrap"]) {
  assert.ok(player.includes(cls) && css.includes("." + cls), "game / CSS must agree on " + cls);
}
for (const area of ["sprint", "jump", "crouch", "stick", "guide"]) {
  assert.match(css, new RegExp("grid-area:\\s*" + area + "\\s*[;}]"));
}
assert.match(css, /#game:focus-visible\s*\{\s*outline:\s*3px/);
assert.match(css, /prefers-reduced-motion:\s*reduce/);
console.log("UI contracts: labels, named dialogs, distinct touch actions, keyboard focus and reduced motion OK.");
if (!process.argv.includes("--browser")) return;

const { chromium } = require("playwright-core");
const url = pathToFileURL(path.join(dist, "index.html")).href;
const scenarios = [
  ["desktop", 1280, 800, false],
  ["compact phone", 320, 568, true],
  ["small phone", 360, 640, true],
  ["portrait phone", 390, 844, true],
  ["landscape phone", 568, 320, true],
  ["large landscape", 844, 390, true]
];
const overlaps = (a,b) => Math.min(a.right,b.right)-Math.max(a.left,b.left) > 0.6
                      && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top) > 0.6;
(async () => {
  const browser = await chromium.launch({
    ...((process.env.CHROME_PATH||process.env.CHROMIUM_PATH) ? { executablePath: process.env.CHROME_PATH||process.env.CHROMIUM_PATH } : {}),
    args: ["--disable-dev-shm-usage",...(process.env.QA_CANVAS==="1"?["--disable-webgl"]:["--enable-unsafe-swiftshader"])],
  });
  try {
    for (const [title,width,height,touch] of scenarios) {
      const ctx = await browser.newContext({ viewport: {width,height}, hasTouch:touch, isMobile:touch, reducedMotion:"reduce" });
      try {
        const page = await ctx.newPage(); await page.goto(url);
        await page.locator("#free-btn").waitFor();
        const welcomeOverflow = await page.locator("#start-screen").evaluate(x => x.scrollWidth > x.clientWidth+1);
        assert.equal(welcomeOverflow, false, title + ": welcome overflows horizontally");
        const edit = page.locator("#designer-link");
        assert.ok(await edit.isVisible(), title+": missing designer entrance");
        assert.ok(await edit.evaluate(link=>{
          const range=document.createRange(); range.selectNodeContents(link.firstChild);
          return range.getBoundingClientRect().width>12;
        }), title+": test browser must have a usable text font");
        assert.equal(await edit.getAttribute("href"), "projektant.html");
        if (title==="desktop") {
          const [design]=await Promise.all([page.waitForEvent("popup"),edit.click()]);
          await design.locator("#export").waitFor();
          assert.equal(new URL(design.url()).pathname,new URL("projektant.html",url).pathname);
          await design.close();
        }
        if(width===320){
          const normal=await page.locator("#start-btn").boundingBox();
          assert(normal&&normal.x>=0&&normal.y>=0&&normal.y+normal.height<=height+.6,"320px: start action below fold");
          await page.evaluate(()=>document.documentElement.style.fontSize="200%");
          assert.equal(await page.locator("#start-screen").evaluate(x=>x.scrollWidth>x.clientWidth+1),false,"320px/200%: cover overflows");
          for(const node of [page.locator("#start-btn"),page.locator("#study-start-btn"),edit]){
            await node.scrollIntoViewIfNeeded();
            const r=await node.boundingBox();
            assert(r&&r.x>=0&&r.x+r.width<=width+.6&&r.height>=44,"320px/200%: clipped/small cover target");
          }
          await page.evaluate(()=>{document.documentElement.style.fontSize="";document.getElementById("start-screen").scrollTop=0;});
        }
        const editRect = await edit.boundingBox();
        assert.ok(editRect.height >=44 && editRect.x >=0 && editRect.x+editRect.width <=width+.6, title+": clipped designer link");
        if (!touch) {
          await page.locator("#start-btn").focus(); await page.keyboard.press("Tab");
          assert.equal(await page.evaluate(()=>document.activeElement.id), "free-btn");
          assert.ok(await page.locator("#free-btn").evaluate(x=>parseFloat(getComputedStyle(x).outlineWidth)>=2));
        }
        await page.locator("#free-btn").click();
        await page.locator("#menu-btn").waitFor();
        if (touch) {
          await page.locator(".school-jump-btn").waitFor();
          const rects = await page.locator("#touch-pad .school-thumbstick, #touch-pad button, #menu-btn").evaluateAll(els=>
            els.filter(x=>x.getClientRects().length).map(x=>({
              name:x.getAttribute("aria-label")||x.textContent.trim()||x.className,
              ...x.getBoundingClientRect().toJSON(),
              target: x.contains(document.elementFromPoint(x.getBoundingClientRect().x + x.clientWidth/2, x.getBoundingClientRect().y + x.clientHeight/2))
            }))
          );
          for (const n of ["Skok","Kucnij — przełącz pozycję","Bieg — przytrzymaj, aby biec","Drążek ruchu"]) assert.ok(rects.some(r=>r.name===n), title+": missing "+n);
          for (const [i,r] of rects.entries()) {
            assert.ok(r.width>=43.9 && r.height>=43.9 && r.left>=0 && r.top>=0 && r.right<=width+.6 && r.bottom<=height+.6, title+" clipped/small: "+r.name);
            for (const s of rects.slice(i+1)) assert.ok(!overlaps(r,s),title+": overlap "+r.name+" / "+s.name);
            assert.ok(r.target,title+" obscured: "+r.name);
          }
          await page.getByRole("button",{name:"Kucnij — przełącz pozycję"}).tap();
          assert.equal(await page.getByRole("button",{name:"Kucnij — przełącz pozycję"}).getAttribute("aria-pressed"),"true");
        }
        await page.locator("#menu-btn").click(); await page.locator("#menu-modal").waitFor();
        assert.equal(await page.locator("#menu-modal .paper-body").evaluate(x=>x.scrollWidth>x.clientWidth+1), false,title+": journal horizontal overflow");
        await page.locator("#close-menu").focus(); await page.keyboard.press("Shift+Tab");
        assert.ok(await page.locator("#menu-modal").evaluate(x=>x.contains(document.activeElement)),title+": tab focus escaped");
        await page.keyboard.press("Escape"); assert.equal(await page.locator("#menu-modal").isVisible(),false);
        if (!touch) assert.equal(await page.evaluate(()=>document.activeElement.id),"menu-btn","Escape restores the control that opened the journal");
        await page.reload(); await page.locator("#character-gallery-btn").click();
        await page.locator("#character-gallery[open]").waitFor();
        await page.locator("#character-gallery").evaluate(x=>{x.scrollTop=x.scrollHeight;});
        const closer = await page.locator("#gallery-close").boundingBox();
        if (touch) assert.ok(closer && closer.y>=0 && closer.y+closer.height<=height+.6,title+": gallery close scrolled away");
        await page.locator("#gallery-close").click(); assert.equal(await page.locator("#character-gallery").isVisible(),false);
        console.log("Rendered:",title,width+"x"+height,"OK");
      } finally { await ctx.close(); }
    }
    if(process.env.QA_BUNDLE){
      const ctx=await browser.newContext({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
      try{
        const page=await ctx.newPage();await page.goto(pathToFileURL(path.resolve(process.env.QA_BUNDLE)).href);
        await page.waitForFunction(()=>window.SchoolGame?.debug);
        assert.equal(await page.locator('#designer-link').count(),0,"single-file mode must not expose a broken relative link");
        assert(await page.getByText("Projektant fikcyjnej sali jest dostępny jako osobny plik HTML.",{exact:true}).isVisible());
        await page.locator('#study-start-btn').tap();assert.equal(await page.locator('#study-results>button').count(),46);
        console.log("Bundled companion notice and catalogue: OK");
      }finally{await ctx.close();}
    }
  } finally { await browser.close(); }
})().catch(err=>{ console.error(err); process.exitCode=1; });
