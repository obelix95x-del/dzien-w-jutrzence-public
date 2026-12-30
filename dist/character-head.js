/* Fictional actor heads. Authored procedural meshes; no photographs or likeness data.
   All positions use actor-local metres, face points towards +Z, y=1.61 is blink axis.
   Three geometry LODs share anatomy, colours and silhouette. */
(function(global){'use strict';
const TAU=Math.PI*2, EYE=1.61, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
const get=(p,k,d,a=.75,b=1.25)=>Number.isFinite(p[k])?clamp(p[k],a,b):d;
const rgb=c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255):Array.isArray(c)?c.slice(0,3):[.7,.5,.4];
const tint=(c,f)=>rgb(c).map(n=>clamp(Math.round(n*f*255)/255,0,1));
const blend=(a,b,t)=>rgb(a).map((v,i)=>Math.round(mix(v,rgb(b)[i],t)*255)/255);
const norm=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d);};
const sub=(a,b)=>a.map((v,i)=>v-b[i]), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Narrow Gaussian deformations give a nose bridge, philtrum, projecting brow, recessed sockets, cheeks.
const g=(x,y,cx,cy,wx,wy)=>Math.exp(-(((x-cx)/wx)**2+((y-cy)/wy)**2));
const skull=[
 [1.476,.030,.037,.020],[1.488,.047,.061,.018],[1.501,.061,.074,.011],
 [1.518,.071,.082,.004],[1.534,.076,.085,.003],[1.550,.081,.090,.001],
 [1.567,.085,.093,-.002],[1.582,.087,.094,-.004],[1.594,.088,.093,-.004],
 [1.607,.088,.091,-.004],[1.621,.089,.092,-.005],[1.636,.089,.095,-.006],
 [1.652,.088,.096,-.007],[1.670,.086,.095,-.008],[1.690,.080,.090,-.009],
 [1.710,.067,.077,-.011],[1.730,.042,.049,-.011],[1.743,.010,.014,-.011]
];
// Incoming smooth skull interpolation, with exactly the same authored knot
// heights and a bounded lattice. Compute monotone tangents once per static
// component rather than repeating them for every quad/normal sample.
const skullCurves=skull.slice(1).map((b,i)=>{
 const a=skull[i],prev=skull[Math.max(0,i-1)],next=skull[Math.min(skull.length-1,i+2)],dt=b[0]-a[0];
 return [1,2,3].map(k=>{
  const delta=b[k]-a[k],slope=delta/dt;
  let m0=(b[k]-prev[k])/Math.max(.0001,b[0]-prev[0]),m1=(next[k]-a[k])/Math.max(.0001,next[0]-a[0]);
  if(Math.abs(slope)<1e-8){m0=m1=0;}else{
   if(slope*m0<0)m0=0;if(slope*m1<0)m1=0;
   const length=Math.hypot(m0/slope,m1/slope);if(length>3){m0*=3/length;m1*=3/length;}
  }
  return[a[k],dt*m0,3*delta-dt*(2*m0+m1),-2*delta+dt*(m0+m1)];
 });
});
function build(api,p={},detail=1){
 const n=detail<.8?16:detail>1.2?32:24, seg=detail<.8?6:detail>1.2?12:9;
 const study=p.portraitStudy||null,val=(key)=>study?.[key]??1;
 const hw=get(p,'headWidth',1)*val('width'),hd=get(p,'headDepth',1)*val('depth'),len=get(p,'faceLength',1,.9,1.1)*val('length'),nw=get(p,'noseWidth',1),nl=get(p,'noseLength',1),ew=get(p,'eyeWidth',1)*val('eye');
 const skin=p.skin||'#cfa88b',hair=p.hair||'#514137',iris=p.eyes||p.iris||'#65594e',brow=p.brow||tint(hair,.8),lip=p.lip||blend(skin,'#944a42',.38);
 const style=p.hairStyle||'short', shape=p.faceShape||'oval';
 const seed=(p.seed>>>0)||13819, signature=(k)=>((Math.imul(seed^(k*10007),2654435761)>>>0)%997)/997-.5;
 const cheekBone=get(p,'cheekbone',1),jawWidth=get(p,'jawWidth',1),chin=get(p,'chinLength',1,.94,1.06);
 const eyeDist=hw*(.034+.0018*signature(2))*get(p,'eyeSpacing',1,.965,1.035), mouthHalf=(.026+signature(8)*.0035)*hw*get(p,'mouthWidth',1,.91,1.10)*val('mouth');
 const faceWarm=p.skinFlush||blend(skin,'#ad614f',.28),eyeWhite=blend('#eee9df',skin,study?.25:.12);
 const smooth=(t)=>{t=clamp(t,0,1);return t*t*(3-2*t);};
 const yWorld=y=>EYE+(y-EYE)*len + (y<1.53?(1-chin)*(1.53-y):0);
 const emit=(v,n,c,k=0,ao=.98)=>api.put(v,n,c,k,ao,0);
 function quad(v,normals,c,k=0,ao=.98){for(let q of [0,1,2,0,2,3])emit(v[q],normals[q],c,k,ao);}
 const ringCache=new Map();
 function ring(y){const cached=ringCache.get(y);if(cached)return cached;
 let j=1;while(j<skull.length-1&&skull[j][0]<y)j++;const a=skull[j-1],b=skull[j],t=clamp((y-a[0])/(b[0]-a[0]),0,1);
 let [x,z,oz]=skullCurves[j-1].map(c=>((c[3]*t+c[2])*t+c[1])*t+c[0]);
 const low=clamp((1.57-y)/.085,0,1);
 if(shape==='round')x*=1+.10*low;
 else if(shape==='square')x*=1+.16*Math.sin(low*Math.PI*.85);
 else if(shape==='narrow')x*=.93-.07*low;
 const forehead=get(p,'foreheadRatio',1,.90,1.12),temple=get(p,'templeRatio',1,.91,1.12);
 x*=1+(forehead-1)*smooth((y-1.621)/.083);
 x*=1+(temple-1)*Math.exp(-(((y-1.593)/.021)**2));
 if(study){
  // Broad carved cheek plane and gradual taper into the chin, not an
  // enlarged round jaw. Eye-level width remains anchored to profile.
  x*=1+(study.jaw-1)*low;
  x*=1+.023*(study.cheek-1)*Math.exp(-(((y-1.583)/.022)**2));
 }
 const r=[x*hw*(1+(jawWidth-1)*low),z*hd,oz*hd];if(ringCache.size<768)ringCache.set(y,r);return r;}
 function facialZ(x,y){const ax=Math.abs(x)/hw;
 // Nose is supported by the same continuous facial mesh, rather than a detached block.
 const e=eyeDist/hw,cc=1+3*(cheekBone-1),np=get(p,'noseProfile',1,.94,1.06),
  bridge=get(p,'noseBridge',1,.93,1.07),projection=get(p,'noseProjection',1,.93,1.07);
 return .0158*nl*np*projection*g(ax,y,0,1.566,.0178*nw,.0135)
       +.0154*nl*np*bridge*g(ax,y,0,1.582,.0125*nw,.030)
       +.0082*g(ax,y,.0125*nw,1.561,.0080,.0063)
       -.0026*g(ax,y,.009*nw,1.555,.0036,.0032)
       -.0072*g(ax,y,e,1.611,.0218,.0120)
       +.0045*(study?1.26:1)*g(ax,y,e+.001,1.625,.030,.0095)
       +.0055*cc*val('cheek')*g(ax,y,.052,1.589,.030,.022)
       -.0032*val('hollow')*g(ax,y,.055,1.557,.026,.020)
       +.0054*g(ax,y,0,1.539,.033,.018)
       -.0016*g(ax,y,0,1.552,.004,.007)
       -.0028*g(ax,y,0,1.523,.026,.0048)
       +.0061*get(p,'chinProjection',1,.925,1.075)*g(ax,y,0,1.507,.029,.013);}
 function faceZ(x,y){const [rx,rz,oz]=ring(y);const cs=Math.sqrt(Math.max(0,1-(x/rx)**2));return oz+rz*cs**.77+facialZ(x,y)*clamp(cs*2,0,1);}
 function pos(t,y){const [rx,rz,oz]=ring(y),s=Math.sin(t),c=Math.cos(t),x=rx*s,z=c>=0?faceZ(x,y):oz+rz*c;return [x,yWorld(y),z];}
 function grad(t,y,fn=pos){const ds=sub(fn(t+.002,y),fn(t-.002,y)),dy=sub(fn(t,y+.001),fn(t,y-.001));const v=norm(cross(ds,dy));return Math.hypot(...v)>.01?v:[Math.sin(t),0,Math.cos(t)];}
 const arc=u=>u-.43*Math.sin(u); // Put sampling density under the eyes and nose, rather than under the hair at the back.
 const rows=detail<.8?skull.filter((v,i)=>i%2===0||i===skull.length-1||i===7||i===9).map(v=>v[0]):skull.map(v=>v[0]);
 if(detail>=.8)rows.push(1.539,1.557,1.563,1.589,1.600,1.613);if(detail>1.2)rows.push(1.527);rows.sort((a,b)=>a-b);
 const frontArc=Array.from({length:Math.floor(n/3)+1},(_,i)=>arc(TAU*i/n));
 // Exact depth of the displayed, triangulated skin plane under tiny facial inlays. Prevent
 // either nostril, lower lip or sclera from being clipped by a coarse curved cheek.
 function visibleZ(x,y){const X=Math.abs(x),idx=rows.findIndex(h=>h>=y);
  if(idx<1)return faceZ(x,y);const a=rows[idx-1],b=rows[idx],f=clamp((y-a)/(b-a),0,1),r=mix(ring(a)[0],ring(b)[0],f);
  let u=1;while(u<frontArc.length-1&&r*Math.sin(frontArc[u])<X)u++;const t0=frontArc[u-1],t1=frontArc[u];
  const s0=Math.sin(t0),s1=Math.sin(t1);if(s1<=s0||X>r*s1+.00001)return faceZ(x,y);
  const xA=ring(a)[0]*s0,xB=ring(a)[0]*s1,xC=ring(b)[0]*s1,xD=ring(b)[0]*s0;
  // The head grid already contains these exact depths. Reuse the displayed
  // triangles when fitting eyes/lips instead of recomputing four facial fields.
  const lo=skinGrid[idx-1],hi=skinGrid[idx],zA=lo[u-1][0][2],zB=lo[u][0][2],zC=hi[u][0][2],zD=hi[u-1][0][2],left=mix(xA,xD,f),right=mix(xB,xC,f);
  const diagonal=x>=0?mix(xA,xC,f):mix(xB,xD,f),zd=x>=0?mix(zA,zC,f):mix(zB,zD,f);
  return X<diagonal?mix(mix(zA,zD,f),zd,clamp((X-left)/Math.max(1e-8,diagonal-left),0,1)):mix(zd,mix(zB,zC,f),clamp((X-diagonal)/Math.max(1e-8,right-diagonal),0,1));
 }
 function skinTone(t,y){
  const front=Math.cos(t),s=Math.sin(t),r=ring(y)[0];
  const c=Math.max(0,front),x=Math.abs(s)*r/hw;
  const cheek=g(x,y,.055,1.585,.024,.022),nose=g(x,y,0,1.565,.021,.014),orbit=g(x,y,eyeDist/hw,1.613,.022,.013);
  const shaded=blend(skin,faceWarm,c*(.57*cheek+.27*nose+.3*orbit));
  const result=blend(shaded,tint(skin,.84),c*(.5*orbit+.25*g(x,y,0,1.554,.015,.006)));
  // Author-supplied synthetic relative luminance atlas. Only the existing
  // shared skin lattice is tinted; geometry, lids, body and lighting stay
  // byte-equivalent. No face reference, texture fetch or identity inference.
  const source=global.SchoolFaceMaterial?.sample(p,s*r,y,front,hw);
  if(!Array.isArray(source)||source.length!==3||!source.every(Number.isFinite))return result;
  const strength=.55;
  return result.map((v,i)=>clamp(v*(1+strength*(source[i]-1)),0,1));
 }
 // The same analytic skin vertex is shared by up to four quads. Evaluate the
 // expensive Gaussian shape, gradient and colour once per lattice point. Keep
 // both seam samples (0 and TAU) to preserve the original floating-point output.
 const angles=Array.from({length:n+1},(_,i)=>arc(TAU*i/n));
 const skinGrid=rows.map(y=>angles.map(t=>[pos(t,y),grad(t,y),skinTone(t,y)]));
 for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
  const lo=skinGrid[j-1],hi=skinGrid[j],A=lo[i],B=lo[i+1],C=hi[i+1],D=hi[i];
  for(const node of [A,B,C,A,C,D])emit(node[0],node[1],node[2],24,.98);
 }
 function cap(y,bottom){for(let i=0;i<n;i++){const a=pos(arc(TAU*i/n),y),b=pos(arc(TAU*(i+1)/n),y),c=[0,yWorld(y),ring(y)[2]],normal=[0,bottom?-1:1,0];for(let q of (bottom?[a,c,b]:[a,b,c]))emit(q,normal,skin,24);}}
 cap(rows[0],true);cap(rows[rows.length-1],false);
 // Ellipsoid compact primitives for ears, tear ducts, hair bun. Normal vectors account for scale.
 function ellipsoid(cx,cy,cz,rx,ry,rz,color,kind,ns=seg,nr=Math.max(4,Math.round(seg*.55))){
 function at(u,v){const s=Math.sin(v),ct=Math.cos(u),st=Math.sin(u),cv=Math.cos(v);return[[cx+rx*s*st,yWorld(cy+ry*cv),cz+rz*s*ct],norm([s*st/rx,cv/(ry*len),s*ct/rz])];}
 for(let j=0;j<nr;j++)for(let i=0;i<ns;i++){const u=TAU*i/ns,v0=Math.PI*(j+.001)/nr,v1=Math.PI*(j+.999)/nr,uu=TAU*(i+1)/ns;let a=at(u,v1),b=at(uu,v1),c=at(uu,v0),d=at(u,v0);quad([a[0],b[0],c[0],d[0]],[a[1],b[1],c[1],d[1]],color,kind);}
 }
 for(let s of [-1,1]){
 const ex=s*.085*hw,scale=val('ear'),rx=.014*scale,ry=.026*scale,rz=.014*scale;
 ellipsoid(ex,1.585,-.009,rx,ry,rz,skin,24,seg,5);
 if(detail>=.8)ellipsoid(s*.094*hw,1.584,.001,.005,.014*scale,.006,blend(skin,'#925747',.22),24,6,4);
 if(study&&detail>=.8){
  // Sculpted outer helix following the actual curvature of the pinna.
  // Leave the bottom open; its crease is a soft, contrasting channel.
  function rim(t,f){
   const yy=ry*.72*f*Math.sin(t),zz=rz*.70*f*Math.cos(t),rad=Math.sqrt(Math.max(.04,1-(yy/ry)**2-(zz/rz)**2)),
     xx=rx*rad+.0007,normal=norm([s*xx/(rx*rx),yy/(ry*ry),zz/(rz*rz)]);
   return[[ex+s*xx,yWorld(1.585+yy),-.009+zz],normal];
  }
  const steps=detail>1.2?12:8;
  for(let i=0;i<steps;i++){
   const a=-.77*Math.PI+1.54*Math.PI*i/steps,b=-.77*Math.PI+1.54*Math.PI*(i+1)/steps,
    q=[rim(a,.86),rim(b,.86),rim(b,1.08),rim(a,1.08)];
   quad(q.map(v=>v[0]),q.map(v=>v[1]),blend(skin,faceWarm,.22),24,.95);
  }
 }
 }
 function point(x,y,dz=.001){return [x,yWorld(y),visibleZ(x,y)+dz];}
 function faceNormal(x,y){const a=Math.max(.0001,.0015),f=(x,y)=>[x,yWorld(y),faceZ(x,y)];return norm(cross(sub(f(x+a,y),f(x-a,y)),sub(f(x,y+a),f(x,y-a))));}
 // Conforming almond / ellipse patches. Their outline never changes the skull silhouette.
 function patch(cx,cy,rx,ry,offset,color,kind,steps=seg,bulge=.001,pinch=false){const center=point(cx,cy,offset+bulge),cn=faceNormal(cx,cy);for(let i=0;i<steps;i++){const angle=TAU*i/steps,next=TAU*(i+1)/steps,
 xy=a=>{let u=Math.cos(a);return[cx+rx*u,cy+ry*Math.sin(a)*(pinch?(.62+.38*(1-Math.abs(u))):1)];},a=xy(angle),b=xy(next);
 emit(center,cn,color,kind);emit(point(...a,offset),faceNormal(...a),color,kind);emit(point(...b,offset),faceNormal(...b),color,kind);}
 }
 // Curved strip follows the skin and produces the lid margins, brows and the lip seam.
 function strip(path,width,offset,color,kind){for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1],mag=Math.hypot(dx,dy)||1,w0=width*(a[2]||1)/2,w1=width*(b[2]||1)/2,u=[-dy/mag,dx/mag];
 const v=[[a[0]-u[0]*w0,a[1]-u[1]*w0],[b[0]-u[0]*w1,b[1]-u[1]*w1],[b[0]+u[0]*w1,b[1]+u[1]*w1],[a[0]+u[0]*w0,a[1]+u[1]*w0]];
 quad(v.map(q=>point(...q,offset)),v.map(q=>faceNormal(...q)),color,kind);
 }}
 for(const side of [-1,1]){
  const cx=side*eyeDist,ex=.0165*ew,ey=.0058*ew*get(p,'eyeOpenness',1,.92,1.10)*val('open'),tilt=(.0015+signature(12)*.002)*side*val('tilt');
  const eyeY=u=>EYE+tilt*u,upper=u=>eyeY(u)+ey*Math.pow(Math.max(0,1-u*u),.8),lower=u=>eyeY(u)-ey*.62*Math.pow(Math.max(0,1-u*u),.83);
  // One asymmetrically almond-shaped opening. The iris is clipped by both lids instead of sitting on top of them.
  // Convex cap inset behind the bounded almond opening. Retain the
  // approved smaller aperture, while allowing depth-dependent highlights.
  const ns=detail<.8?7:detail>1.2?14:10,bands=detail<.8?1:2;
  const centerDepth=visibleZ(cx,EYE)-.0065,orbit=faceNormal(cx,EYE);
  function eyePoint(x,y,off=0){
   const u=(x-cx)/ex,v=(y-EYE)/.0125,
    depth=centerDepth+.0105*Math.sqrt(Math.max(0,1-u*u*.88-v*v));
   return[x,yWorld(y),Math.max(visibleZ(x,y)+.0015,depth)+off];
  }
  function eyeNormal(x,y){
   const X=(x-cx)/ex,Y=(y-EYE)/.0125;
   return norm([orbit[0]*.45+X*.56,orbit[1]*.35+Y*.67,orbit[2]*Math.sqrt(Math.max(.18,1-X*X*.72-Y*Y*.72))]);
  }
  const surf=(u,v)=>eyePoint(cx+ex*u,mix(lower(u),upper(u),v));
  for(let i=0;i<ns;i++){
   const a=-1+2*i/ns,b=-1+2*(i+1)/ns;
   for(let j=0;j<bands;j++){
    const v=j/bands,w=(j+1)/bands,q=[surf(a,v),surf(b,v),surf(b,w),surf(a,w)];
    quad(q,q.map(P=>eyeNormal(P[0],EYE+(P[1]-EYE)/len)),blend(eyeWhite,faceWarm,.055*Math.abs((a+b)/2)),22);
   }
  }
  const icx=cx+.0010*signature(3),icy=EYE+.0004,r=.0061*ew*val('iris');
  function irisBand(radius,color,offset){
   const outline=[],N=detail<.8?10:detail>1.2?16:14;
   for(let j=0;j<N;j++){const a=j*TAU/N,x=icx+radius*Math.cos(a),u=(x-cx)/ex;
    const y=clamp(icy+radius*Math.sin(a),lower(u)+.0001,upper(u)-.0002);
    outline.push([x,y]);}
   const normal=eyeNormal(icx,icy);
   for(let i=0;i<N;i++){const a=outline[i],b=outline[(i+1)%N],pattern=(offset===.0011&&detail>=.8)?tint(color,1+.065*Math.sin(i*2.7+signature(4)*9)):color;
    emit(eyePoint(icx,icy,offset+.00016),normal,pattern,22);emit(eyePoint(...a,offset),eyeNormal(...a),pattern,22);emit(eyePoint(...b,offset),eyeNormal(...b),pattern,22);}
  }
  irisBand(r,tint(iris,.66),.00055);irisBand(r*.84,iris,.0011);irisBand(r*.49,'#29282a',.00165);
  if(detail>=.8){
   function glint(x,y,rx,ry,c,steps,off){
    const cn=eyeNormal(x,y),center=eyePoint(x,y,off+.00008);
    for(let i=0;i<steps;i++){const a=i*TAU/steps,b=(i+1)*TAU/steps,xy=t=>[x+rx*Math.cos(t),y+ry*Math.sin(t)];
     emit(center,cn,c,22);emit(eyePoint(...xy(a),off),cn,c,22);emit(eyePoint(...xy(b),off),cn,c,22);}
   }
   glint(icx-.0014,icy+.0015,study?.0008:.00099,study?.00070:.00082,'#fcf8ed',7,.00225);
   if(detail>1.2)glint(icx+.0015,icy-.0016,.00053,.00043,blend(eyeWhite,iris,.48),5,.0021);
  }
  function lidPath(fn,count){return Array.from({length:count+1},(_,i)=>{const u=-1+2*i/count;return[cx+ex*u,fn(u),.14+.86*(1-u*u)];});}
  const up=lidPath(upper,8),lo=lidPath(lower,8);
  {
   // Fold top/lower lid skin down into the actual convex eyeball border. A rounded band
   // separates the eye aperture from the cheek instead of a painted cutout.
   const count=study?(detail<.8?7:detail>1.2?14:10):(detail<.8?5:detail>1.2?10:7);
   function eyelid(fn,above){
    const lipColor=above?blend(skin,brow,.22):blend(skin,faceWarm,.24);
    function edge(u,v){
     const weight=Math.max(0,1-u*u),width=(above?(study?.0046:.0034):(study?.0034:.0027))*(.12+.88*weight);
     const x=cx+ex*u,y=fn(u)+(above?1:-1)*width*v,outer=point(x,y,.0009);
     const border=eyePoint(x,fn(u),.00085)[2];
     outer[2]=mix(border,outer[2],v)+.00065*Math.sin(Math.PI*v)*weight;
     return {p:outer,n:faceNormal(x,y)};
    }
    for(let i=0;i<count;i++){
     const a=-1+2*i/count,b=-1+2*(i+1)/count;
     const q=[edge(a,0),edge(b,0),edge(b,1),edge(a,1)];
     quad(q.map(e=>e.p),q.map(e=>e.n),lipColor,24,.98);
    }
   }
   eyelid(upper,true);eyelid(lower,false);
  }
  function margin(path,width,color){
   for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1],mag=Math.hypot(dx,dy)||1,w0=width*a[2]/2,w1=width*b[2]/2,u=[-dy/mag,dx/mag];
    const xy=[[a[0]-u[0]*w0,a[1]-u[1]*w0],[b[0]-u[0]*w1,b[1]-u[1]*w1],[b[0]+u[0]*w1,b[1]+u[1]*w1],[a[0]+u[0]*w0,a[1]+u[1]*w0]];
    quad(xy.map(v=>eyePoint(...v,.0018)),xy.map(v=>eyeNormal(...v)),color,22);
   }
  }
  margin(up,study?.00145:.00140,blend(brow,skin,study?.38:.32));
  margin(lo,study?.0010:.00115,blend(skin,'#b07565',.30));
  if(detail>=.8)strip(lidPath(u=>upper(u)+.0033*(1-u*u),7),.0014,.0025,blend(skin,'#866654',.28),24);
  const by=1.627+signature(11)*.004+side*signature(4)*.003+(get(p,'browRise',1)-1)*.025;
  const arch=get(p,'browArc',.0028,.0015,.0049);
  const browPath=[[-.016,-.001,.32],[-.010,.0005,.93],[0,arch*.70,1],[.008,arch,.78],[.014,arch*.32,.50],[.019,-.002,.08]].map(([x,y,w])=>[cx+side*x,by+y,w]);
  strip(browPath,.0038*val('brow')*get(p,'browFullness',1,.91,1.09),.0028,blend(brow,skin,.035),23);
 }
 if(detail>=.8){for(const s of [-1,1]){
  const cx=s*.0097*nw,y=1.5583;
  patch(cx,y,.0045,.0021,.0008,blend(skin,'#8a6152',.21),24,10,.0002);
  patch(cx,y,.0028,.00105,.00135,blend(skin,'#705146',.32),24,8,.0002);
 }}
 // Lips emerge from the muzzle: two Cupid's bow peaks, a soft lower roll and one tapered mouth crease.
 const mY=1.5368+signature(10)*.003,tilt=signature(16)*.0022,mn=detail<.8?8:12,fullness=get(p,'lipFullness',1,.91,1.09);
 const crease=u=>mY+tilt*u+.00045*Math.cos(2.2*Math.PI*u)+(study?study.smile:get(p,'mouthEase',.0024,.0007,.0039))*u*u;
 const upLip=u=> {const z=Math.abs(u);return fullness*(.0033*(1-z*z)+.0023*Math.exp(-(((z-.24)/.16)**2))*(1-z));};
 const downLip=u=>.0050*fullness*Math.pow(Math.max(0,1-u*u),.83);
 let seam=[];
 for(let i=0;i<mn;i++){const u=-1+2*i/mn,v=-1+2*(i+1)/mn;
  const edge=(q,hi)=>[q*mouthHalf,crease(q)+(hi?upLip(q):-downLip(q))];
  for(const hi of [true,false]){
   const pts=[[u*mouthHalf,crease(u)],[v*mouthHalf,crease(v)],edge(v,hi),edge(u,hi)];
   // clockwise/counterclockwise are both drawn; normals stay outward
   const pts3=pts.map((z,j)=>point(...z,j<2?.0017:.0008)),normals=pts.map((z,j)=>{const a=faceNormal(...z);a[1]+=(1-(z[0]/mouthHalf)**2)*(hi?-.22:.19);return norm(a);});
   quad(pts3,normals,hi?blend(lip,skin,.12):blend(lip,skin,.27),24);
  }seam.push([u*mouthHalf,crease(u),.18+.82*(1-u*u)]);
 }seam.push([mouthHalf,crease(1),.18]);strip(seam,.0015,.0031,blend(lip,brow,.26),24);
 // Hair cap varies the hairline, strand direction, volume, parting and shoulder length by style.
 const long=style==='long'||style==='wavy',bob=style==='bob',tied=style==='tied',buzz=style==='buzz',part=style==='sidepart',short=!(long||bob||tied);
 const fringeDir=signature(13)<0?-1:1;
 function hairBase(t){const c=Math.cos(t),s=Math.sin(t),a=Math.acos(clamp(c,-1,1)),v=s*fringeDir;
  // A broad frontal hairline, independent of the length at the nape. Bob and long hairstyles
  // have a real temple/side-lock transition, not a helmet sloping from the scalp to the jaw.
  let front=(buzz?1.663:tied?1.668:1.666)-.009*Math.pow(Math.abs(s),1.5);
  if(part||style==='short')front-=.014*Math.exp(-(((v-.42)/.44)**2));
  if(long||bob||style==='wavy')front+=.006*Math.exp(-(((v+.21)/.25)**2))-.018*Math.exp(-(((v-.53)/.39)**2));
  if(style==='crop')front-=.011+.0025*Math.cos(t*14);
  if(study?.flair==='fringe'){
   // An open temple on one side and longer diagonal forelock on the other.
   // Preserve the eye/brow gap while breaking the helmet-like fringe.
   front+=.011*Math.exp(-(((v+.48)/.25)**2))-.008*Math.exp(-(((v-.36)/.56)**2))+.0035*Math.sin(4*t+.9);
  }
  if(study?.flair==='frame')front+=.008*Math.exp(-(((v+.52)/.38)**2))-.006*Math.exp(-(((v-.30)/.44)**2));
  if(style==='short')front-=.0045*Math.sin(5*t+.9)+.003*Math.sin(13*t);
  if(style==='sidepart')front+=.006*Math.sin(3*t*fringeDir)-.0024*Math.cos(10*t);
  if(long||bob||style==='wavy')front+=.0025*Math.sin(6*t+fringeDir)*Math.cos(1.7*t);
  let edge=smooth((a-(tied?.75:.71))/(tied?.67:.57));
  const side=long?1.447:bob?1.504:tied?1.631:buzz?1.629:1.621;
  const back=long?1.392:bob?1.505:tied?1.588:buzz?1.584:1.576;
  // Three broad tapered locks across the ends of longer styles.
  const hem=(long||bob)?(.012*Math.sin(5*t+.6)+.0045*Math.cos(9*t)+.0025*Math.cos(13*t)):.0018*Math.sin(7*t);
  return mix(front,mix(side,back,smooth((a-1.42)/1.50))+hem,edge);
 }
 // The cap and its pigment share one broad lock field. Each hairstyle has
 // a different group count and directional sweep; there is no random per-frame
 // strand noise and the coarse/mid/high LODs describe the same silhouette.
 const groupCount=study?.flair==='fringe'?6:study?.flair==='sweep'?5:study?.flair==='frame'?5:buzz?14:style==='crop'?10:style==='wavy'?6:part?7:tied?9:long||bob?7:8,
  hairPhase=Number.isFinite(p.hairPhase)?p.hairPhase:signature(9)*2*Math.PI,hairVolume=get(p,'hairVolume',1,.90,1.11);
 function lockField(t,f){
  const turn=groupCount*t+hairPhase+(part?2.8:style==='wavy'?3.2:1.5)*f*fringeDir
    +(.64+.30*Math.sin(f*Math.PI))*Math.sin(2*t+.60+hairPhase);
  const ridge=.5+.5*Math.cos(turn);
  return ridge*ridge*(3-2*ridge);
 }
 const top=1.747+(buzz?.000:style==='crop'?.003:part?.011:style==='wavy'?.015:short?.007:.008)+.004*signature(14);
 function hp(t,f){const base=hairBase(t),y=mix(base,top,Math.sin(Math.PI*.5*clamp(f,0,1))),yy=clamp(y,1.50,1.743),[rx,rz,oz]=ring(yy);
  const swirl=(study?.flair==='fringe'?.53:part?.56:style==='wavy'?.23:short?.29:.18)*fringeDir*f;
  const angle=t+swirl,s=Math.sin(angle),c=Math.cos(angle),root=Math.sin(Math.PI*f);
  const divide=(part||tied)?Math.exp(-(((s+fringeDir*.32)/.14)**2))*root:0;
  const thick=Math.max(.0022,(buzz?.0026:style==='crop'?.005:tied?.0065:short?.0085:.0115)*hairVolume-divide*.004);
  const groupAmp=style==='wavy'?.0090:part?.0062:long||bob?.0056:buzz?.0004:tied?.0028:.0048;
  const wave=groupAmp*val('strand')*(lockField(t,f)-.42)*(.55+.45*root);
  const profVolume=(signature(5)*.005+(style==='bob'?.006:0))*(1-c*c);
  const parted=(part||style==='short'||style==='wavy'),sweepLift=parted?(.011+.004*signature(14))*Math.sin(Math.PI*f)*Math.max(0,c)*(.55+.45*fringeDir*s):0;
  let xx=(rx+thick+wave+profVolume+sweepLift)*s,zz=oz+(rz+thick+wave+sweepLift)*c;
  if(c>.12&&y>1.515)zz=Math.max(zz,faceZ(clamp(xx,-rx*.999,rx*.999),yy)+.002);
  if(y<1.565){
   const k=smooth((1.565-y)/.14),out=long?.019:.005,spread=(long||bob)?Math.sin(4*t+fringeDir*.5)*.006:0;
   xx=mix(xx,s*(.092+out*k+.006*Math.sin(8*t+2*f)+spread)*hw,k);
   zz=mix(zz,(-.026+c*(.066+.023*k)+.008*Math.cos(4*t+2*f))*hd,k);
  }
  const shoulder=1.685;if(y>shoulder){const [bx,bz,bo]=ring(shoulder),q=clamp((y-shoulder)/(top-shoulder),0,1),rad=Math.sqrt(Math.max(.0006,1-q*q));
    const a=bx+thick+wave+profVolume,lift=(part||style==='wavy')?.005*root*(1+fringeDir*s):0;
    xx=(a+lift)*rad*s-.008*q*fringeDir;zz=bo+(bz+thick+wave+lift)*rad*c-.008*q;}
  // Sculpt a broad swept forelock into the *silhouette* of fuller styles.
  // Lower edge and crown stay stitched; the same volumes exist in every LOD.
  const swept=part||style==='short'||style==='wavy',envelope=root*Math.max(0,c);
  let liftY=0;
  if(study?.flair==='fringe'){
   const volume=.025*envelope*(.36+.64*Math.exp(-(((fringeDir*s-.42)/.55)**2)));
   liftY=volume;xx+=fringeDir*volume*.30;zz+=volume*.35;
  }
  if(study?.flair==='frame'){
   // Curved cheek-framing lock has true thickness where the cap transitions
   // to the shoulder. This avoids paper-thin sheets and the flat sidewall.
   const mass=.010*Math.exp(-(((Math.abs(s)-.81)/.26)**2))*(.4+.6*(1-f))*smooth((1.69-y)/.08);
   xx+=Math.sign(s)*mass;zz+=mass*Math.max(.2,c)*.72;
  }
  if(swept||bob){
   const sweptSide=.5+.5*fringeDir*s;
   const quiff=envelope*(swept?(style==='wavy'?.034:.029):.014)*(.35+.65*sweptSide)*(study&&study.flair==='sweep'?1.12:1);
   const parting=Math.exp(-(((s+.35*fringeDir)/.18)**2))*envelope*(swept?.009:.004);
   liftY=quiff-parting;xx+=fringeDir*quiff*.41;zz+=quiff*.42;
  }
  return [xx,yWorld(y)+liftY,zz];}
 function hairNormal(t,f){const ds=sub(hp(t+.002,f),hp(t-.002,f)),dy=sub(hp(t,Math.min(1,f+.002)),hp(t,Math.max(0,f-.002))),nn=norm(cross(ds,dy));return Math.hypot(...nn)>.01?nn:[0,1,0];}
 const hRows=detail<.8?5:detail>1.2?11:8,hn=buzz?n:Math.min(42,n+6);
 const hairHi=blend(p.hairHighlight||hair,'#d7c6a9',.14),hairLo=tint(hair,.73);
 function fibreTint(i,v){
  const t=TAU*(i%hn)/hn,field=lockField(t,v),key=.20+.28*Math.sin(v*Math.PI),
   glint=.5+.5*Math.sin(2*t+hairPhase);
  // A low-frequency dark separation and soft, broad lit ridges. Hair reads
  // as grouped strands, not stripes, before the lighting shader adds shine.
  return field<.30?blend(hair,hairLo,.57-field*.65):blend(hair,hairHi,key*field*(.72+.28*glint));
 }
 // Address the periodic hair grid by integer row/column, not float strings.
 const hairNodes=Array.from({length:hRows+1},(_,j)=>{
  const v=j/hRows;
  return Array.from({length:hn},(_,i)=>{
   const t=TAU*i/hn;
   return [hp(t,v),hairNormal(t,v),buzz?hair:fibreTint(i,v)];
  });
 });
 for(let j=1;j<=hRows;j++)for(let i=0;i<hn;i++){
  const next=(i+1)%hn,lo=hairNodes[j-1],hi=hairNodes[j];
  for(const e of [lo[i],lo[next],hi[next],lo[i],hi[next],hi[i]])emit(e[0],e[1],e[2],25,.97);
 }
 for(let i=0;i<hn;i++){const a=hp(TAU*i/hn,1),b=hp(TAU*(i+1)/hn,1);for(const q of [a,b,[-.008*fringeDir,yWorld(top),ring(1.685)[2]-.008]])emit(q,[0,1,0],hair,25);}
 if(detail>=.8 && (part||style==='short'||style==='crop'||style==='wavy')){ // Ragged tips overlap the hairline; roots join the cap.
  const count=study?.flair==='fringe'?5:style==='crop'?9:6;
  for(let i=0;i<count;i++){const mid=-.79+1.58*(i+.48)/count,pointiness=.65+.35*Math.cos(i*2.7),d=fringeDir*(part?.15:.07);
   const v=(t,f,disp,fall)=>{const q=hp(t,f),n=hairNormal(t,Math.max(f,.025)),p=q.map((x,j)=>x+n[j]*disp);p[1]-=fall;return[p,n];};
   const tip=v(mid+d,.004,.0002,(part?.009:style==='wavy'?.006:.005)*pointiness),w=.10+.025*Math.cos(i*2.9);
   const midL=v(mid-w*.43+d*.55,.018,.00085,.0013),midR=v(mid+w*.47+d*.55,.022,.00085,.0008);
   const rootL=v(mid-w,.11,.0005,0),rootR=v(mid+w,.13,.0005,0);
   const c=blend(hair,fibreTint(i,0),.55);
   for(const a of [rootL,midL,midR,rootL,midR,rootR,midL,tip,midR])emit(a[0],a[1],c,25,.97);
  }
 }
 if(!buzz && detail>=.8){ // slender opaque flyaways tracing near the silhouette; grouped, not full-head stripes
  const locks=long||bob?8:4,steps=6;
  for(let i=0;i<locks;i++){
   const sign=i%2?1:-1,start=sign*(.94+.08*Math.floor(i/2)),end=.54+.038*(i%3),drop=long?.027:bob?.010:.004,w=.027+.005*(i%3);
   function edge(f,sgn){const t=start+sign*.09*Math.sin(f*3),a=t+sgn*w*(.12+.88*Math.sin(Math.PI*f))*(.8+.2*f),k=.009+(end-.009)*f;
    const v=hp(a,k),nn=hairNormal(a,k),h=.001+.001*Math.sin(Math.PI*f);const pt=v.map((x,j)=>x+nn[j]*h);pt[1]-=drop*(1-f)**3;
    return[pt,nn];}
   for(let j=0;j<steps;j++){const f=j/steps,g=(j+1)/steps,verts=[edge(f,-1),edge(f,1),edge(g,1),edge(g,-1)];
    quad(verts.map(v=>v[0]),verts.map(v=>v[1]),i%3===0?blend(hair,hairLo,.39):blend(hair,hairHi,.37),25,.97);}
  }
 }
 if(!buzz&&detail>=.8){
  // Sparse raised tapered locks near the visible front/crown. Sample the
  // very same cap, with millimetre relief, so roots never float above it.
  const count=part?5:style==='wavy'?5:long||bob?4:tied?3:4,steps=detail>1.2?6:4,dir=fringeDir;
  for(let i=0;i<count;i++){
   const start=-.99+1.98*(i+.58)/count,g0=.15+.02*(i%2),g1=.70+.05*(i%3);
   function edge(f,side){
    const t=start+dir*(part?.36:style==='wavy'?.16:.22)*f+dir*.035*Math.sin(f*Math.PI),
      v=mix(g0,g1,f),width=(.055+.013*Math.sin(i*2.7))*(.15+.85*Math.sin(Math.PI*f)),
      theta=t+width*side,P=hp(theta,v),n=hairNormal(theta,v),relief=.0005+.0013*Math.sin(Math.PI*f);
    return [P.map((x,j)=>x+n[j]*relief),n];
   }
   for(let j=0;j<steps;j++){
    const f=j/steps,g=(j+1)/steps,verts=[edge(f,-1),edge(f,1),edge(g,1),edge(g,-1)];
    const pigment=i%3===0?blend(hair,hairLo,.22):blend(hair,hairHi,.20);
    quad(verts.map(v=>v[0]),verts.map(v=>v[1]),pigment,25,.97);
   }
  }
 }
 if(study&&detail>=.8){
  // Three stylized silhouettes: short layered fringe, off-centre swept
  // crown, and long curved cheek-framing locks. Each root follows hp(t,f).
  // Keep the eye area clear and all extra pieces attached to the cap.
  const flair=study.flair,count=flair==='fringe'?5:flair==='sweep'?4:6,steps=detail>1.2?6:4;
  for(let i=0;i<count;i++){
   const side=i%2?1:-1,k=Math.floor(i/2);
   const start=flair==='fringe'?-.82+1.64*(i+.48)/count:flair==='sweep'?-.95+1.50*(i+.5)/count:side*(1.11+.13*k);
   function edge(f,sgn){
    const t=start+fringeDir*(flair==='sweep'?.27:.08)*f+(flair==='frame'?side*.09*Math.sin(f*Math.PI):0);
    const v=flair==='sweep'?mix(.14,.66,f):mix(.005,.38,f),w=(flair==='sweep'?.122:flair==='fringe'?.125:.118)*(.12+.88*Math.sin(Math.PI*f));
    const a=t+sgn*w,q=hp(a,v),nn=hairNormal(a,v),relief=.0004+(flair==='sweep'?.0045:.0055)*Math.sin(Math.PI*f);
    const pt=q.map((x,j)=>x+nn[j]*relief);
    if(flair==='fringe')pt[1]-=.0065*(1-f)**3;
    if(flair==='frame')pt[1]-=(.014+.002*k)*(1-f)**3;
    return[pt,nn];
   }
   for(let j=0;j<steps;j++){
    const f=j/steps,g=(j+1)/steps,q=[edge(f,-1),edge(f,1),edge(g,1),edge(g,-1)];
    const col=i%3===0?blend(hair,hairLo,.25):blend(hair,hairHi,.17);
    quad(q.map(v=>v[0]),q.map(v=>v[1]),col,25,.96);
   }
  }
 }
 if(tied)ellipsoid(-.015*fringeDir,1.614,-.116,.046,.048,.045,hair,25,seg+3,6);
 // Fine opaque frames; no transparent surfaces, so both rasterizers agree.
 if(p.glasses){
 const frame=p.frameColor||'#4b403c',frameShape=p.frameShape||'soft-square',
   exponent=frameShape==='round'?1:frameShape==='oval'?.90:.68,ey=frameShape==='round'?.0134:frameShape==='oval'?.0114:.012;
 for(let s of [-1,1]){const cx=s*eyeDist,points=[];
  for(let i=0;i<=12;i++){const t=i*TAU/12,cos=Math.cos(t),sin=Math.sin(t),r=.019;points.push([cx+r*Math.sign(cos)*Math.abs(cos)**exponent,1.610+ey*Math.sign(sin)*Math.abs(sin)**exponent]);}
  strip(points,.0025,.013,frame,26);
  const outer=point(cx+s*.018,1.61,.012),back=[s*.095*hw,1.61,-.005],w=.0015,normal=[s,0,0];quad([[outer[0],outer[1]-w,outer[2]],[back[0],back[1]-w,back[2]],[back[0],back[1]+w,back[2]],[outer[0],outer[1]+w,outer[2]]],[normal,normal,normal,normal],frame,26);
 }
 strip([[-.018*hw,1.612,.8],[0,1.615,1],[.018*hw,1.612,.8]],.0024,.012,frame,26);
 }
}
global.SchoolCharacterHead=Object.freeze({build});
})(typeof window==='undefined'?globalThis:window);
