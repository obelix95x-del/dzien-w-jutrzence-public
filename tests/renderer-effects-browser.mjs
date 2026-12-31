/** Optional actual WebGL1 + WebGL2 cross-feature smoke; no network or web server.
 * CHROME_PATH=/path/to/chrome node tests/renderer-effects-browser.mjs
 * Requires npm ci plus CHROME_PATH or the Playwright-installed Chromium.
 */
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  args: ['--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
});
try {
  for (const backend of ['webgl2', 'webgl']) {
    const page = await browser.newPage({ viewport: { width: 260, height: 240 } });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.setContent('<canvas style="width:260px;height:240px"></canvas>');
    for (const m of ['faculty', 'world', 'character-profiles', 'face-material', 'character-head', 'character-body', 'renderer']) {
      await page.addScriptTag({ path: fileURLToPath(new URL('../dist/'+m+'.js', import.meta.url)) });
    }
    const result = await page.evaluate(async backend => {
      const canvas = document.querySelector('canvas'), original = canvas.getContext.bind(canvas);
      let gl;
      canvas.getContext = (type, ...args) => {
        if (type === 'webgl2' && backend === 'webgl') return null;
        const context = original(type, ...args);
        if (type === backend) gl = context;
        return context;
      };
      // Real cast plus real mesh/shader code. Fix time and pose so only the prop
      // or intended animation can change the pixels in a paired frame.
      const source = SchoolWorld.npcs.find(n => n.id === 'student-bolek');
      if (!source?.fictional || !source.fictionalCash) throw new Error('Missing authored fictional-paper actor');
      const actor = {...source, galleryPreview:true, cashDemo:false, x:0, y:0, z:0, floor:0, yaw:0, walkBlend:0, walkPhase:0};
      const engine = SchoolRenderer.create(canvas, {boxes:[], signs:[], npcs:[actor], rooms:[], floorZones:[]});
      if (engine.mode !== (backend === 'webgl2' ? 'WebGL 2' : 'WebGL 1')) throw new Error('Wrong backend: '+engine.mode);
      const camera = {x:0, y:.85, z:2.05, yaw:Math.PI, pitch:0};
      function render(who) {
        engine.render(camera, [who], 0);
        const pixels = new Uint8Array(canvas.width*canvas.height*4);
        gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        const error = gl.getError();
        if (error !== gl.NO_ERROR) throw new Error('WebGL error: '+error);
        return pixels;
      }
      function changed(a,b,threshold=5) {
        if(a.length!==b.length)throw new Error('Changed frame dimensions');
        let count=0;
        for(let i=0;i<a.length;i+=4) if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>threshold)count++;
        return count;
      }
      function event(name) {
        return new Promise((resolve,reject) => {
          const timeout = setTimeout(()=>reject(new Error(name+' timed out')),8000);
          canvas.addEventListener(name, () => {clearTimeout(timeout);resolve();}, {once:true});
        });
      }
      engine.setQuality('high');
      engine.setReducedMotion(false);
      const paper = {...actor, cashDemo:true, cashTime:.65};
      const ordinary=render(actor), held=render({...actor,snackKind:'burger',snackTime:0}),
        lifted=render({...actor,snackKind:'burger',snackTime:1.55}), falling=render(paper);
      engine.setReducedMotion(true);
      const reduced=changed(render(actor), render(paper),0);
      const ext=gl.getExtension('WEBGL_lose_context');
      if(!ext) throw new Error('Mandatory real WebGL context loss extension unavailable');
      const loss=event('webglcontextlost');ext.loseContext();await loss;
      const lost=engine.renderFrame(camera,[actor],0);
      const restore=event('webglcontextrestored');await new Promise(r=>setTimeout(r,70));ext.restoreContext();await restore;
      engine.setReducedMotion(false);
      const diff={backend:engine.mode,held:changed(ordinary,held),lift:changed(held,lifted),
        paper:changed(ordinary,falling),reduced,lost,restore:changed(falling,render(paper),0)};
      engine.dispose();
      return diff;
    }, backend);
    console.log(JSON.stringify(result));
    assert(result.held>30 && result.lift>30 && result.paper>8, 'missing visible effects');
    assert.equal(result.reduced,0); assert.equal(result.lost,'unavailable'); assert.equal(result.restore,0);
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally { await browser.close(); }
