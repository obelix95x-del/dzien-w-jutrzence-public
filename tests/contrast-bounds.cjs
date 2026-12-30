'use strict';
// Analytical lower bounds for selected gradient/alpha surfaces where axe
// requests manual review. Not a DOM paint analysis or WCAG certification.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dist=process.env.JUTR_WORLD_DIST||path.join(__dirname,'../dist');
const S=fs.readFileSync(path.join(dist,'style.css'),'utf8'),H=fs.readFileSync(path.join(dist,'ui-hud.css'),'utf8');
const grab=(src,re)=>{const m=src.match(re);assert.ok(m,`Review contrast-bound extraction after CSS changed: ${re}`);return m.slice(1);};
const rgb=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255),alpha=s=>parseInt(s.slice(6,8),16)/255;
const mix=(fg,bg,a)=>fg.map((v,i)=>a*v+(1-a)*bg[i]);
const lum=v=>v.reduce((sum,n,i)=>sum+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4),0);
const contrast=(f,b)=>{const x=lum(f),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const samples=[];function check(surface,fg,bg){const ratio=contrast(rgb(fg),bg);assert.ok(ratio>=4.5,`${surface} #${fg}: conservative contrast ${ratio.toFixed(2)} <4.5`);samples.push([surface,fg,Math.floor(ratio*100)/100]);}
// Brightest independent component maxima from gradient stops plus translucent
// cover line; combining maxima is conservative even if they don't coincide.
const [cover,ink,dim,brass,glow,line]=grab(S,/\.welcome\s*\{\s*--cover:#([0-9a-f]{6});--cover-ink:#([0-9a-f]{6});--cover-dim:#([0-9a-f]{6});--brass:#([0-9a-f]{6});[\s\S]*?radial-gradient\(ellipse at 87% 24%,#([0-9a-f]{6}) 0,transparent 55%\),\s*repeating-linear-gradient\(90deg,transparent 0 59px,#([0-9a-f]{8}) 60px\)/i);
const brightest=rgb(cover).map((v,i)=>Math.max(v,rgb(glow)[i]));const coverBg=mix(rgb(line),brightest,alpha(line));for(const f of [ink,dim,brass])check('cover gradient',f,coverBg);
const [glass,hInk,hDim,hGold]=grab(H,/--hud-glass:#([0-9a-f]{8});--hud-ink:#([0-9a-f]{6});--hud-secondary:#([0-9a-f]{6});\s*--hud-gold:#([0-9a-f]{6})/i);
const hudBg=mix(rgb(glass),[1,1,1],alpha(glass));for(const f of [hInk,hDim,hGold])check('HUD over pure white',f,hudBg);
const [p1,p2,pk,pt]=grab(S,/\.paper-header\{\s*background:linear-gradient\(112deg,#([0-9a-f]{6}),#([0-9a-f]{6})\);[\s\S]*?\.paper-header \.kicker\{color:#([0-9a-f]{6});[\s\S]*?\.paper-header h2\{color:#([0-9a-f]{6});/i);
const paper=rgb(p1).map((v,i)=>Math.min(v,rgb(p2)[i]));for(const f of [pk,pt])check('lesson header darkest',f,paper);
const [bf,bg,grid1,grid2]=grab(S,/\.teacher-board\{[\s\S]*?color:#([0-9a-f]{6});background-color:#([0-9a-f]{6});\s*background-image:linear-gradient\(to bottom,#([0-9a-f]{8}) 1px,transparent 1px\),linear-gradient\(to right,#([0-9a-f]{8}) 1px,transparent 1px\)/i);
const [boardCaption]=grab(S,/\.teacher-board>\.eyebrow,\.teacher-board \.board-label\{[^}]*color:#([0-9a-f]{6});/i);
const [bodyCaption]=grab(S,/\.paper-body \.eyebrow\{[^}]*color:#([0-9a-f]{6});/i);
const a=mix(rgb(grid1),mix(rgb(grid2),rgb(bg),alpha(grid2)),alpha(grid1));const b=mix(rgb(grid2),mix(rgb(grid1),rgb(bg),alpha(grid1)),alpha(grid2));const board=a.map((v,i)=>Math.min(v,b[i],rgb(bg)[i]));for(const f of [bf,boardCaption,bodyCaption])check('teacher board grid darkest',f,board);
const [galleryBg,galleryInk]=grab(S,/\.character-gallery\{[^}]*background:#([0-9a-f]{6});color:#([0-9a-f]{6});/i);
const [galleryDim]=grab(S,/\.gallery-note,#gallery-role\{color:#([0-9a-f]{6});/i);for(const f of [galleryInk,galleryDim])check('solid gallery UI',f,rgb(galleryBg));
const [toast,toastInk]=grab(S,/#toast\{\s*max-width:[^}]*background:#([0-9a-f]{8});color:#([0-9a-f]{6});/i);check('toast over pure white',toastInk,mix(rgb(toast),[1,1,1],alpha(toast)));
console.log(`Selected contrast bounds ${samples.length}/${samples.length} >=4.5; min ${Math.min(...samples.map(x=>x[2])).toFixed(2)}.`,JSON.stringify(samples));
