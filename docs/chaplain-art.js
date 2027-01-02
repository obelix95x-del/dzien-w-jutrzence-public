/* A miniature, fictional group sculpted from original geometry. No real-world
   likeness, school geometry, network assets, voices, or storage. */
(function(root){
'use strict';
const TAU=Math.PI*2, clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const v=(x,y,z)=>[x,y,z], sub=(a,b)=>a.map((n,i)=>n-b[i]);
const cross=(a,b)=>v(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]);
const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0), unit=a=>{const n=Math.hypot(...a)||1;return a.map(x=>x/n);};
const camera=v(.15,1.75,5.65), forward=unit(sub(v(0,.82,0),camera)),right=unit(cross(forward,v(0,1,0))),up=cross(right,forward);
const light=unit(v(-.73,.91,1.15));
const actors=Object.freeze([
 {x:-.05,z:-.98,yaw:.10,h:1.75,skin:'#b68065',hair:'#68584e',cloth:'#32373b',bottom:'#33383e',priest:true},
 {x:-1.63,z:-.15,yaw:1.94,h:1.39,skin:'#885e4d',hair:'#372c30',cloth:'#cc9c61',bottom:'#536976',style:1},
 {x:-.70,z:.86,yaw:2.55,h:1.48,skin:'#d8a180',hair:'#59413b',cloth:'#688d91',bottom:'#44596c',style:2},
 {x:.68,z:.94,yaw:-2.42,h:1.35,skin:'#a67459',hair:'#604337',cloth:'#b47e79',bottom:'#4f5c69',style:3},
 {x:1.63,z:-.14,yaw:-1.94,h:1.52,skin:'#d4ac8b',hair:'#805734',cloth:'#868984',bottom:'#474e61',style:4}
].map(Object.freeze));
function mood(phase){const s=String(phase||'').toLowerCase();
 if(/prayer|praying|modl|blessing|amen/.test(s))return 'prayer';
 if(/silence|silent|quiet|reflect|cicho|cisz/.test(s))return 'silence';
 if(/clos|finish|thanks|return|end|farewell/.test(s))return 'closing';return 'listen';}
const pigment=new Map();
function shade(hex,k){const code=Math.round(clamp(k,.48,1.22)*45),key=hex+code;if(pigment.has(key))return pigment.get(key);
 const n=parseInt(hex.slice(1),16),s=code/45,col='rgb('+[(n>>16)&255,(n>>8)&255,n&255].map(c=>Math.round(clamp(c*s,0,255))).join(',')+')';
 pigment.set(key,col);return col;}
function build(phase='listen',time=0,reduced=false,blendOverride){
 const faces=[],m=mood(phase);const wanted=m==='prayer'?1:m==='silence'?.72:m==='closing'?.14:0;
 const blend=Number.isFinite(blendOverride)?clamp(blendOverride,0,1):wanted;
 const t=reduced?0:Number.isFinite(time)?time:0;
 function poly(points,color){const n=unit(cross(sub(points[1],points[0]),sub(points[2],points[0]))),p=points[0];
  const toward=dot(n,sub(camera,p));if(toward<0)n.forEach((v,i)=>n[i]=-v);
  const pts=points.map(a=>{const r=sub(a,camera),d=dot(r,forward);return [dot(r,right)/d,dot(r,up)/d,d];});
  faces.push({points:pts,depth:pts.reduce((a,p)=>a+p[2],0)/pts.length,color:shade(color,.74+.27*Math.max(0,dot(n,light)))});}
 function actor(a,i){
  const sy=Math.sin(a.yaw),cy=Math.cos(a.yaw),h=a.h,breath=reduced?0:.0025*Math.sin(t*1.6+i*.87);
  const world=(x,y,z)=>v(a.x+h*(x*cy+z*sy),y*h,a.z+h*(-x*sy+z*cy));
  const local=(points,color)=>poly(points.map(p=>world(...p)),color);
  // Revolved, elliptic ring stacks: rounded clothing, hands, heads and shoes.
  function rings(x,z,rows,color,sides=8){const circles=rows.map(([y,w,d,dz=0])=>Array.from({length:sides},(_,j)=>{const u=(j+.5)*TAU/sides;return v(x+w*Math.sin(u),y,z+dz+d*Math.cos(u));}));
   for(let j=1;j<circles.length;j++)for(let k=0;k<sides;k++){const k2=(k+1)%sides;local([circles[j-1][k],circles[j-1][k2],circles[j][k2],circles[j][k]],color);}
   local(circles[circles.length-1],color);}
  function egg(x,y,z,rx,ry,rz,color,s=7){rings(x,z,[[-.97,.24],[-.65,.76],[-.05,1],[.57,.82],[.96,.28]].map(([k,r])=>[y+ry*k,rx*r,rz*r]),color,s);}
  function tube(p,q,r0,r1,color){const axis=unit(sub(q,p));let u=unit(cross(axis,Math.abs(axis[1])>.85?[0,0,1]:[0,1,0]));const w=unit(cross(axis,u)),n=6;
   const ring=(pos,r)=>Array.from({length:n},(_,j)=>pos.map((x,k)=>x+r*(u[k]*Math.cos(TAU*j/n)+w[k]*Math.sin(TAU*j/n))));
   const b=ring(p,r0),e=ring(q,r1);
   for(let j=0;j<n;j++){let k=(j+1)%n;local([b[j],b[k],e[k],e[j]],color);}}
  const bow=blend*.038+breath,headY=.902-bow*.35+breath,headZ=.004+bow*1.16;
  for(const s of [-1,1]){
   egg(s*.072,.044,.031,.047,.035,.092,'#333b40');
   if(!a.priest)rings(s*.071,0,[[.064,.046,.045],[.235,.051,.056],[.427,.069,.069],[.514,.067,.078]],a.bottom);
  }
  if(a.priest){
   const sway=reduced?0:Math.sin(t*1.24)*.002;
   rings(0,0,[[.101,.156,.125,sway],[.133,.154,.122],[.34,.127,.10],[.52,.111,.088],[.68,.125,.095],[.767,.129,.087],[.805,.092,.069]],a.cloth,12);
   rings(0,.002,[[.775,.080,.072],[.805,.055,.059],[.819,.047,.050]],'#292d31',9);
   local([[-.023,.808,.065],[.023,.808,.065],[.023,.782,.083],[-.023,.782,.083]],'#f6f1e4');
   for(let j=0;j<4;j++)egg(.002,.70-j*.074,.098,.006,.006,.005,'#69716f',5);
  }else{
   rings(0,.002,[[.455,.124,.082],[.49,.137,.090],[.60,.125,.085],[.72,.143,.092],[.763,.137,.078],[.786,.076,.059]],a.cloth,9);
   if(a.style===2||a.style===4)rings(0,.001,[[.467,.129,.088],[.484,.137,.094]],'#657b7a',9);
  }
  rings(0,headZ*.32,[[.778,.036,.034],[.851,.039,.037]],a.skin);
  rings(0,headZ,[[headY-.089,.047,.049],[headY-.062,.072,.062,.007],[headY-.005,.083,.073,.005],[headY+.051,.080,.071],[headY+.082,.055,.052]],a.skin,9);
  rings(0,headZ-.007,[[headY+.026,.084,.067],[headY+.056,.086,.073],[headY+.083,.066,.059],[headY+.098,.026,.027]],a.hair,9);
  if(a.style===1||a.style===3){egg(.044,headY+.055,headZ-.070,.047,.045,.045,a.hair);}
  egg(0,headY-.009,headZ+.072,.015,.017,.016,a.skin,6);
  for(const s of [-1,1]){
   egg(s*.036,headY+.012,headZ+.067,.006,.004,.004,'#423934',5);
   const sh=v(s*.12,.742,.004),el=v(s*(.161-.015*blend),.576+.025*blend,.026+.039*blend);
   const relaxed=a.priest?.105:.054,hand=v(s*(.145-.123*blend),.461+(.224+(i%2)*.012)*blend,relaxed+.041*blend);
   tube(sh,el,.053,.039,a.cloth);tube(el,hand,.038,.023,a.cloth);egg(hand[0],hand[1]+.010*blend,hand[2]+.011,.023,.028+.014*blend,.021,a.skin,6);
  }
 }
 actors.forEach(actor);faces.sort((a,b)=>b.depth-a.depth);return faces;
}
function mount(host,opts={}){
 if(!host||!host.ownerDocument)return {setPhase(){},dispose(){}};
 const doc=host.ownerDocument,win=doc.defaultView||root,canvas=doc.createElement('canvas');
 canvas.setAttribute('aria-hidden','true');canvas.style.cssText='display:block;width:100%;height:auto;max-width:640px;margin:auto;border-radius:12px;background:#dfe3dd;pointer-events:none';
 host.appendChild(canvas);
 let ctx=null;try{ctx=canvas.getContext('2d',{alpha:false});}catch{}
 const mq=win.matchMedia?.('(prefers-reduced-motion: reduce)'),limited=()=>!!opts.reducedMotion||!!mq?.matches;
 let phase='listen',blend=0,frame=null,disposed=false,prev=-1,start=0,lastPaint=-1,ro=null,visible=true;
 const now=()=>win.performance?.now?.()||0,stop=()=>{if(frame!=null)win.cancelAnimationFrame?.(frame);frame=null;};
 const target=()=>phase==='prayer'?1:phase==='silence'?.72:phase==='closing'?.14:0;
 function paint(ts){
  if(disposed||!ctx)return;
  const cssWidth=clamp(Number(host.clientWidth)||480,1,640),narrow=cssWidth<460;
  const w=Math.min(900,Math.max(1,Math.round(cssWidth*Math.min(1.5,win.devicePixelRatio||1))));const h=Math.round(w/(narrow?1.65:2.2));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  if(!start)start=ts;const elapsed=prev<0?0:Math.min(.12,Math.max(0,(ts-prev)/1e3));prev=ts;
  if(limited())blend=target();else blend+=(target()-blend)*(1-Math.exp(-elapsed*4.5));
  const k=w*(narrow?1.26:.975),ox=w*.485,oy=h*.46;
  const drawGround=(x,z,rx,rz,color)=>{ctx.beginPath();for(let i=0;i<36;i++){const a=i*TAU/36,r=sub(v(x+rx*Math.cos(a),.002,z+rz*Math.sin(a)),camera),d=dot(r,forward),px=ox+k*dot(r,right)/d,py=oy-k*dot(r,up)/d;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fillStyle=color;ctx.fill();};
  let sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#e4e6de');sky.addColorStop(.59,'#efeee5');sky.addColorStop(1,'#c7d0bc');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  drawGround(0,0,2.04,1.55,'#bec9b7');drawGround(0,0,1.93,1.44,'#cbd4c3');
  for(const a of actors){drawGround(a.x-.04,a.z+.015,a.priest?.28:.23,.18,'#a8b5a5');}
  const faces=build(phase,(ts-start)*.001,limited(),blend);for(const f of faces){
   ctx.beginPath();f.points.forEach(([x,y],j)=>{const px=ox+x*k,py=oy-y*k;j?ctx.lineTo(px,py):ctx.moveTo(px,py);});
   ctx.closePath();ctx.fillStyle=f.color;ctx.fill();
  }
 }
 // Pause while hidden or off-screen; a reduced-motion preference displays the
 // final still of each step, so participation does not require animation.
 function tick(ts){frame=null;if(disposed||limited()||doc.hidden||!visible||!ctx)return;
  if(lastPaint<0||ts-lastPaint>=70){lastPaint=ts;paint(ts);}
  frame=win.requestAnimationFrame?.(tick)??null;}
 function schedule(){stop();prev=-1;if(disposed||doc.hidden||!visible||!ctx)return;paint(now());if(!limited())frame=win.requestAnimationFrame?.(tick)??null;}
 function setPhase(next){phase=mood(next);if(!doc.hidden&&visible)paint(now());}
 if(win.ResizeObserver){ro=new win.ResizeObserver(()=>{if(!doc.hidden&&visible)paint(now());});ro.observe(host);}
 let io=null;if(win.IntersectionObserver){io=new win.IntersectionObserver(rows=>{visible=rows.some(r=>r.isIntersecting);schedule();});io.observe(canvas);}
 doc.addEventListener?.('visibilitychange',schedule);mq?.addEventListener?.('change',schedule);schedule();
 function dispose(){if(disposed)return;disposed=true;stop();ro?.disconnect();io?.disconnect();doc.removeEventListener?.('visibilitychange',schedule);mq?.removeEventListener?.('change',schedule);canvas.remove?.();ctx=null;}
 return Object.freeze({setPhase,dispose});
}
const api=Object.freeze({mount,build,actorCount:actors.length});root.SchoolChaplainArt=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
