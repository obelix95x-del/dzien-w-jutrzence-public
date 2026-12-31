'use strict';
// Observe accepted gallery frames without replacing the renderer or touching the
// game canvas. Install after navigation and before the user opens the dialog.
// The local HTTP, raw file and single-file bundle therefore share the same probe.
async function observeGallery(page) {
 await page.evaluate(()=>{
  const factory=window.SchoolRenderer;
  window.__galleryProbe={frames:[],count:0};
  window.SchoolRenderer={...factory,create(canvas,...args){
   const renderer=factory.create(canvas,...args);
   if(canvas.parentElement?.id!=='gallery-stage')return renderer;
   const draw=renderer.renderFrame.bind(renderer);
   renderer.renderFrame=(camera,people,time)=>{
    const outcome=draw(camera,people,time);
    if(outcome==='drawn'){
     const p=people[0],q=window.__galleryProbe;q.count++;
     q.frames.push({actor:p.id,snack:p.snackDemo,kind:p.snackKind,time:p.snackTime,walk:p.walkBlend,
      cash:p.cashDemo,tagged:p.fictionalCash,cashTime:p.cashTime,drawn:renderer.getRenderStats?.()?.actors?.drawn??null});
     if(q.frames.length>120)q.frames.shift();
    }
    return outcome;
   };
   return renderer;
  }};
 });
}
const launchOptions=()=>({executablePath:process.env.CHROME_PATH||process.env.CHROMIUM_PATH||undefined,headless:true,
 args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
module.exports={observeGallery,launchOptions};
