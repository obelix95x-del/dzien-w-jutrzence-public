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
function build(api,p={},detail=1){
 const form=p.design||p.portraitForm||null,formal=!!p.formalPortrait,studio=formal&&p.portraitForm?.artwork==='neutral-procedural-v51';
 const n=detail<.8?20:detail>1.2?(form?46:52):30, seg=detail<.8?8:detail>1.2?16:12;
 const hw=get(p,'headWidth',1),hd=get(p,'headDepth',1),len=get(p,'faceLength',1,.9,1.1),nw=get(p,'noseWidth',1),nl=get(p,'noseLength',1),ew=get(p,'eyeWidth',1);
 const skin=p.skin||'#cfa88b',hair=p.hair||'#514137',iris=p.eyes||p.iris||'#65594e',brow=p.brow||tint(hair,.8),lip=p.lip||blend(skin,'#944a42',.38);
 const style=p.hairStyle||'short', shape=p.faceShape||'oval';
 const seed=((studio?p.portraitForm.seed:p.seed)>>>0)||13819, signature=(k)=>((Math.imul(seed^(k*10007),2654435761)>>>0)%997)/997-.5;
 const cheekBone=get(p,'cheekbone',1),jawWidth=get(p,'jawWidth',1),chin=get(p,'chinLength',1,.94,1.06);
 const eyeDist=hw*(.0335+.0024*signature(2))*get(p,'eyeSpacing',1,.94,1.06), mouthHalf=(.0235+signature(8)*.0042)*hw*get(p,'mouthWidth',1,.90,1.12);
 const faceWarm=p.skinFlush||blend(skin,'#ad614f',.28),eyeWhite=blend('#eee9df',skin,studio?.21:.12);
 const smooth=(t)=>{t=clamp(t,0,1);return t*t*(3-2*t);};
 const yWorld=y=>EYE+(y-EYE)*len + (y<1.53?(1-chin)*(1.53-y):0);
 const emit=(v,n,c,k=0,ao=.98)=>api.put(v,n,c,k,ao,0);
 function quad(v,normals,c,k=0,ao=.98){for(let q of [0,1,2,0,2,3])emit(v[q],normals[q],c,typeof k==="function"?k(v[q]):k,ao);}
 // The grid and all conforming clothing/hair overlays query the same horizontal rings.
 // Cache the small fixed lattice, not arbitrary gradient probes or other models.
 const rings=new Map();
 function ring(y){const saved=rings.get(y);if(saved)return saved;let j=1;while(j<skull.length-1&&skull[j][0]<y)j++;const a=skull[j-1],b=skull[j],t=clamp((y-a[0])/(b[0]-a[0]),0,1);function smoothComponent(k){const prev=skull[Math.max(0,j-2)],next=skull[Math.min(skull.length-1,j+1)],dt=b[0]-a[0],v=b[k]-a[k],slope=v/dt;let m0=(b[k]-prev[k])/Math.max(.0001,b[0]-prev[0]),m1=(next[k]-a[k])/Math.max(.0001,next[0]-a[0]);if(Math.abs(slope)<1e-8){m0=m1=0;}else{if(slope*m0<0)m0=0;if(slope*m1<0)m1=0;const r=Math.hypot(m0/slope,m1/slope);if(r>3){m0*=3/r;m1*=3/r;}}return (2*t*t*t-3*t*t+1)*a[k]+(t*t*t-2*t*t+t)*dt*m0+(-2*t*t*t+3*t*t)*b[k]+(t*t*t-t*t)*dt*m1;}
  let x=smoothComponent(1),z=smoothComponent(2),oz=smoothComponent(3);
 const low=clamp((1.57-y)/.085,0,1);
 if(shape==='round')x*=1+.065*low;
 else if(shape==='square')x*=1+.09*Math.sin(low*Math.PI*.85);
 else if(shape==='narrow')x*=.96-.10*low;
 if(form){x*=1+(form.jaw-1)*low*.85;z*=1+.035*(form.jaw-1)*low;}
 const r=[x*hw*(1+(jawWidth-1)*low),z*hd,oz*hd];if(rings.size<640)rings.set(y,r);return r;}
 function facialZ(x,y){const ax=Math.abs(x)/hw;
 // Nose is supported by the same continuous facial mesh, rather than a detached block.
 // Soft, continuous facial landmarks: tapered nasal fold, malar plane and the
 // hollow beneath the lip. Minimal asymmetry, not a row of pasted-on decals.
 let relief=0;
 if(form){const signed=x<0?-1:1, u=clamp((1.563-y)/.036,0,1),foldX=.014+.018*u;
  relief=-(.0006+.0020*form.maturity)*g(ax,y,foldX,1.547,.0047,.020)
    +(.0014+.001*form.maturity)*g(ax,y,foldX+.007,1.550,.012,.020)
    -.0015*form.maturity*g(ax,y,eyeDist/hw+.002,1.597,.022,.005)
    +.0007*signed*form.sweep*g(ax,y,.045,1.581,.024,.021);
 }
 const e=eyeDist/hw,cc=(1+3*(cheekBone-1))*(form?1+(form.cheek-1)*2.1:1),bridge=get(p,'noseBridge',1,.87,1.13),nose=get(p,'noseProjection',1,.86,1.13);return .0150*nl*nose*g(ax,y,0,1.566,.0155*nw,.012) // rounded nasal tip
       +.0150*nl*bridge*g(ax,y,0,1.582,.0108*nw,.030)       // bridge narrows upwards
       +.0083*g(ax,y,.0122*nw,1.561,.0072,.0068)      // alae
       -.0026*g(ax,y,.009*nw,1.555,.0036,.0032)
       -.0055*g(ax,y,e,1.611,.021,.0128)            // orbital basin
       +.0038*g(ax,y,e+.001,1.627,.027,.0098)       // bony supraorbital ridge
       +.0062*cc*g(ax,y,.051,1.588,.027,.024)
       -.0024*g(ax,y,.058,1.552,.025,.024)
       +.0048*g(ax,y,0,1.537,.031,.017)
       -.0016*g(ax,y,0,1.552,.004,.007)
       -.0028*g(ax,y,0,1.523,.026,.0048)
       +.0055*get(p,'chinProjection',1,.88,1.12)*g(ax,y,0,1.508,.027,.014)+relief;}
 function faceZ(x,y){const [rx,rz,oz]=ring(y);const cs=Math.sqrt(Math.max(0,1-(x/rx)**2));return oz+rz*cs**.77+facialZ(x,y)*clamp(cs*2,0,1);}
 function pos(t,y){const [rx,rz,oz]=ring(y),s=Math.sin(t),c=Math.cos(t),x=rx*s,z=c>=0?faceZ(x,y):oz+rz*c;return [x,yWorld(y),z];}
 function grad(t,y,fn=pos){const ds=sub(fn(t+.002,y),fn(t-.002,y)),dy=sub(fn(t,y+.001),fn(t,y-.001));const v=norm(cross(ds,dy));return Math.hypot(...v)>.01?v:[Math.sin(t),0,Math.cos(t)];}
 const arc=u=>u-(form&&detail>1.2?.495:.43)*Math.sin(u); // Put sampling density under the eyes and nose, rather than under the hair at the back.
 const rows=detail<.8?skull.filter((v,i)=>i%2===0||i===skull.length-1||i===7||i===9).map(v=>v[0]):skull.map(v=>v[0]);
 if(detail>=.8)rows.push(1.510,1.527,1.539,1.545,1.557,1.563,1.574,1.589,1.600,1.613,1.628,1.644);else rows.push(1.539,1.557,1.589,1.613);if(detail>1.2){for(let y=1.485;y<1.705;y+=.0045)if(!rows.some(k=>Math.abs(k-y)<.00125))rows.push(y);}rows.sort((a,b)=>a-b);
 const frontArc=Array.from({length:Math.floor(n/3)+1},(_,i)=>arc(TAU*i/n));
 // Exact depth of the displayed, triangulated skin plane under tiny facial inlays. Prevent
 // either nostril, lower lip or sclera from being clipped by a coarse curved cheek.
 function visibleZ(x,y){const X=Math.abs(x),idx=rows.findIndex(h=>h>=y);
  if(idx<1)return faceZ(x,y);const a=rows[idx-1],b=rows[idx],f=clamp((y-a)/(b-a),0,1),r=mix(ring(a)[0],ring(b)[0],f);
  let u=1;while(u<frontArc.length-1&&r*Math.sin(frontArc[u])<X)u++;const t0=frontArc[u-1],t1=frontArc[u];
  const s0=Math.sin(t0),s1=Math.sin(t1);if(s1<=s0||X>r*s1+.00001)return faceZ(x,y);
  const xA=ring(a)[0]*s0,xB=ring(a)[0]*s1,xC=ring(b)[0]*s1,xD=ring(b)[0]*s0;
  const zA=faceZ(xA,a),zB=faceZ(xB,a),zC=faceZ(xC,b),zD=faceZ(xD,b),left=mix(xA,xD,f),right=mix(xB,xC,f);
  const diagonal=x>=0?mix(xA,xC,f):mix(xB,xD,f),zd=x>=0?mix(zA,zC,f):mix(zB,zD,f);
  return X<diagonal?mix(mix(zA,zD,f),zd,clamp((X-left)/Math.max(1e-8,diagonal-left),0,1)):mix(zd,mix(zB,zC,f),clamp((X-diagonal)/Math.max(1e-8,right-diagonal),0,1));
 }
 function skinTone(t,y){
  const c=Math.max(0,Math.cos(t)),x=Math.abs(Math.sin(t))*ring(y)[0]/hw;
  const cheek=g(x,y,.055,1.585,.024,.022),nose=g(x,y,0,1.565,.021,.014),orbit=g(x,y,eyeDist/hw,1.613,.022,.013);
  const jaw=g(x,y,.043,1.522,.035,.021),temple=g(x,y,.075,1.632,.02,.031),chinHue=g(x,y,0,1.506,.028,.012);
  const shaded=blend(skin,faceWarm,c*(.45*cheek+.35*nose+.18*orbit+.12*chinHue));
  const shade=blend(shaded,tint(skin,studio?.86:.82),c*((studio?.24:.34)*orbit+(studio?.15:.19)*jaw+.12*temple+(studio?.17:.26)*g(x,y,0,1.554,.015,.006)));
  const noise=1+(.007*Math.sin(t*37+signature(6)*3)*Math.sin(y*714))+.005*Math.cos(t*23-y*382);
  // The neutral studio avatar uses only broad, hand-authored procedural skin tones.
  // Avoid facial texture overprints; let the actual eyes, cheeks and lips provide the structure.
  if(studio){const highlight=c*(.030*g(x,y,0,1.650,.045,.023)+.022*g(x,y,.040,1.588,.027,.018)-.020*g(x,y,.058,1.539,.025,.02));return tint(shade,noise*(1+highlight));}
  const xLocal=Math.sin(t)*ring(y)[0];const material=global.SchoolFaceMaterial?.sample(p,xLocal,y,Math.cos(t),hw);return material?shade.map((v,i)=>clamp(v*noise*material[i],0,1)):tint(shade,noise);
 }
 // Consecutive triangles share vertices, normals and skin samples. Keep only the
 // adjacent rows alive; never run numerical normal/skin sampling four times per corner.
 function skinRow(y){const row=[];for(let i=0;i<=n;i++){const t=arc(TAU*i/n),v=pos(t,y);
  row.push([v,grad(t,y),skinTone(t,y),.985-.065*g(Math.abs(v[0]),v[1],eyeDist,EYE,.021,.013)]);}return row;}
 let lowerRow=skinRow(rows[0]);
 for(let j=1;j<rows.length;j++){const upperRow=skinRow(rows[j]);for(let i=0;i<n;i++){
  const a=lowerRow[i],b=lowerRow[i+1],c=upperRow[i+1],d=upperRow[i];
  for(const v of [a,b,c,a,c,d])emit(v[0],v[1],v[2],24,v[3]);
 }lowerRow=upperRow;}
 function cap(y,bottom){for(let i=0;i<n;i++){const a=pos(arc(TAU*i/n),y),b=pos(arc(TAU*(i+1)/n),y),c=[0,yWorld(y),ring(y)[2]],normal=[0,bottom?-1:1,0];for(let q of (bottom?[a,c,b]:[a,b,c]))emit(q,normal,skin,24);}}
 cap(rows[0],true);cap(rows[rows.length-1],false);
 // Ellipsoid compact primitives for ears, tear ducts, hair bun. Normal vectors account for scale.
 function ellipsoid(cx,cy,cz,rx,ry,rz,color,kind,ns=seg,nr=Math.max(4,Math.round(seg*.55))){
 function at(u,v){const s=Math.sin(v),ct=Math.cos(u),st=Math.sin(u),cv=Math.cos(v);return[[cx+rx*s*st,yWorld(cy+ry*cv),cz+rz*s*ct],norm([s*st/rx,cv/(ry*len),s*ct/rz])];}
 for(let j=0;j<nr;j++)for(let i=0;i<ns;i++){const u=TAU*i/ns,v0=Math.PI*(j+.001)/nr,v1=Math.PI*(j+.999)/nr,uu=TAU*(i+1)/ns;let a=at(u,v1),b=at(uu,v1),c=at(uu,v0),d=at(u,v0);quad([a[0],b[0],c[0],d[0]],[a[1],b[1],c[1],d[1]],color,kind);}
 }
 for(let s of [-1,1]){
 const ex=s*.085*hw;
 ellipsoid(ex,1.585,-.009,.014,.026,.014,skin,24,seg,5);
 if(detail>=.8)ellipsoid(s*.094*hw,1.584,.001,.005,.014,.006,blend(skin,'#925747',.22),24,6,4);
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
  const cx=side*eyeDist,ex=.0176*ew,ey=.00715*ew*get(p,'eyeOpening',1,.90,1.12),tilt=(.0008+signature(12)*.0018)*side;
  const eyeY=u=>EYE+tilt*u,upper=u=>eyeY(u)+ey*Math.pow(Math.max(0,1-u*u),.8),lower=u=>eyeY(u)-ey*.62*Math.pow(Math.max(0,1-u*u),.83);
  // One asymmetrically almond-shaped opening. The iris is clipped by both lids instead of sitting on top of them.
  const ns=detail<.8?10:detail>1.2?20:14;
  const centerDepth=visibleZ(cx,EYE)-.008;
  function eyePoint(x,y,off=0){const u=(x-cx)/ex,v=(y-EYE)/.0125,depth=centerDepth+.0126*Math.sqrt(Math.max(0,1-u*u*.88-v*v));return [x,yWorld(y),Math.max(visibleZ(x,y)+.0015,depth)+off];}
  function eyeNormal(x,y){const X=(x-cx)/ex,Y=(y-EYE)/.0125;return norm([X*.65,Y*.70,Math.sqrt(Math.max(.12,1-X*X*.72-Y*Y*.72))]);}
  const surf=(u,v,d)=>eyePoint(cx+ex*u,mix(lower(u),upper(u),v),d);
  for(let i=0;i<ns;i++){
   const a=-1+2*i/ns,b=-1+2*(i+1)/ns;
   for(let j=0;j<3;j++){const v=j/3,w=(j+1)/3,q=[surf(a,v,0),surf(b,v,0),surf(b,w,0),surf(a,w,0)];
   const nc=q.map(v=>eyeNormal(v[0],EYE+(v[1]-EYE)/len));quad(q,nc,blend(eyeWhite,faceWarm,.065*Math.abs((a+b)/2)),22);}
  }
  const icx=cx+.00036*signature(3),icy=EYE+.00065,r=(studio?.00625:.0059)*ew;
  function irisBand(radius,color,offset){
   const outline=[],N=detail<.8?14:detail>1.2?24:18;
   for(let j=0;j<N;j++){const a=j*TAU/N,x=icx+radius*Math.cos(a),u=(x-cx)/ex;
    const y=clamp(icy+radius*Math.sin(a),lower(u)+.0001,upper(u)-.0002);
    outline.push([x,y]);}
   const normal=eyeNormal(icx,icy);for(let i=0;i<N;i++){const a=outline[i],b=outline[(i+1)%N],pattern=(offset===.0011&&detail>=.8)?tint(color,1+.11*Math.sin(i*2.7+signature(4)*9)):color;emit(eyePoint(icx,icy,offset+.00016),normal,pattern,22);emit(eyePoint(...a,offset),eyeNormal(...a),pattern,22);emit(eyePoint(...b,offset),eyeNormal(...b),pattern,22);}
  }
  irisBand(r,tint(iris,.59),.00055);irisBand(r*.87,iris,.0011);irisBand(r*.41,'#151c21',.00165);
  if(detail>=.8){const hx=icx-.00155,hy=icy+.00175,rr=.00062,cn=eyeNormal(hx,hy);for(let i=0;i<8;i++){const a=i*TAU/8,b=(i+1)*TAU/8;emit(eyePoint(hx,hy,.00225),cn,'#f8f6e8',22);emit(eyePoint(hx+rr*Math.cos(a),hy+rr*Math.sin(a),.00218),cn,'#f8f6e8',22);emit(eyePoint(hx+rr*Math.cos(b),hy+rr*Math.sin(b),.00218),cn,'#f8f6e8',22);}}
  function lidPath(fn,count){return Array.from({length:count+1},(_,i)=>{const u=-1+2*i/count;return[cx+ex*u,fn(u),.14+.86*(1-u*u)];});}
  const up=lidPath(upper,8),lo=lidPath(lower,8);
  strip(up,.0012,.0027,blend(brow,skin,.42),22);
  strip(lo,.0014,.0025,blend(skin,'#ac786b',.25),22);
  strip(lidPath(u=>upper(u)+.0018*(1-u*u),10),.0025,.0019,blend(skin,faceWarm,.21),24);
  strip(lidPath(u=>lower(u)-.00135*(1-u*u),10),.0022,.0019,blend(skin,faceWarm,.16),24);
  if(detail>=.8)strip(lidPath(u=>upper(u)+.0033*(1-u*u),7),studio?.0011:.0014,.0025,blend(skin,'#866654',studio?.16:.28),24);
  const by=1.626+signature(11)*.003+(get(p,'browRise',1)-1)*.025;
  const browPath=[[-.016,-.001,.32],[-.010,.0005,.93],[0,.002,1],[.008,.003,.78],[.014,.001,.50],[.019,-.002,.08]].map(([x,y,w])=>[cx+side*x,by+y,w]);
  strip(browPath,.0031*get(p,'browFullness',1,.85,1.2),.0026,blend(brow,skin,.08),23);
  if(detail>1.2)for(let j=0;j<8;j++){const u=(j+.5)/8,x=cx+side*(-.015+u*.030),y=by+.002*Math.sin(u*Math.PI);strip([[x,y-.0007],[x+side*.0019,y+.0010]],.00055,.0033,tint(brow,.94+(j%3)*.035),23);}
 }
 if(detail>=.8||formal){for(const s of [-1,1]){
  const cx=s*.0097*nw,y=1.5583;
  patch(cx,y,.0045,.0021,.0008,blend(skin,'#8a6152',.21),24,10,.0002);
  patch(cx,y,.0028,.00105,.00135,blend(skin,'#705146',.32),24,8,.0002);
 }}
 // Lips emerge from the muzzle: two Cupid's bow peaks, a soft lower roll and one tapered mouth crease.
 const mY=1.5368+signature(10)*.003,tilt=signature(16)*.0018,mn=detail<.8?12:18,fullness=get(p,'lipFullness',1,.83,1.16);
 const crease=u=>mY+tilt*u+.0007*Math.cos(2.2*Math.PI*u)-.0004*u*u;
 const upLip=u=> {const z=Math.abs(u);return fullness*(.0029*(1-z*z)+.0020*Math.exp(-(((z-.24)/.17)**2))*(1-z));};
 const downLip=u=>.0043*fullness*Math.pow(Math.max(0,1-u*u),.83);
 // The lip triangles keep their original material and positions when not
 // speaking. A compact tag encodes one morph coefficient in the existing
 // material float, so no additional vertex attributes or per-frame mesh
 // uploads are required. Corners are anchored exactly at the mouth ends.
 const mouthTag=(base)=>q=>base+.5*clamp(1-(q[0]/mouthHalf)**2,0,1);
 let seam=[];
 for(let i=0;i<mn;i++){const u=-1+2*i/mn,v=-1+2*(i+1)/mn;
  const edge=(q,hi)=>[q*mouthHalf,crease(q)+(hi?upLip(q):-downLip(q))];
  for(const hi of [true,false]){
   const pts=[[u*mouthHalf,crease(u)],[v*mouthHalf,crease(v)],edge(v,hi),edge(u,hi)];
   // clockwise/counterclockwise are both drawn; normals stay outward
   const pts3=pts.map((z,j)=>point(...z,j<2?.0017:.0008)),normals=pts.map((z,j)=>{const a=faceNormal(...z);a[1]+=(1-(z[0]/mouthHalf)**2)*(hi?-.22:.19);return norm(a);});
   quad(pts3,normals,hi?blend(lip,skin,.22):blend(lip,skin,.38),mouthTag(hi?34:35));
  }seam.push([u*mouthHalf,crease(u),.18+.82*(1-u*u)]);
 }seam.push([mouthHalf,crease(1),.18]);strip(seam,studio?.0010:formal?.00135:.00085,.0027,blend(lip,brow,studio?.22:formal?.30:.18),mouthTag(35));
 // A dark inner-mouth surface is zero-area at rest. The very same vertices
 // separate into an aperture at speech time; upper/lower lips move with it.
 const cavity=blend(lip,'#2c1e23',.87);
 for(let i=0;i<mn;i++){
  const u=-1+2*i/mn,v=-1+2*(i+1)/mn;
  const xy=[[u*mouthHalf,crease(u)],[v*mouthHalf,crease(v)]];
  const q=xy.map(z=>point(...z,.0018)),normals=xy.map(z=>faceNormal(...z));
  for(const [j,base] of [[0,36],[1,36],[1,37],[0,36],[1,37],[0,37]])emit(q[j],normals[j],cavity,mouthTag(base)(q[j]),.93);
 }
 // Hair cap varies the hairline, strand direction, volume, parting and shoulder length by style.
 const long=style==='long'||style==='wavy',bob=style==='bob',tied=style==='tied',buzz=style==='buzz',part=style==='sidepart',short=!(long||bob||tied);
 const finish=form?.hairFinish||'', fringeDir=form?.sweep||(signature(13)<0?-1:1);
 function hairBase(t){const c=Math.cos(t),s=Math.sin(t),a=Math.acos(clamp(c,-1,1)),v=s*fringeDir;
  // A broad frontal hairline, independent of the length at the nape. Bob and long hairstyles
  // have a real temple/side-lock transition, not a helmet sloping from the scalp to the jaw.
  let front=(buzz?1.663:tied?1.668:1.666)-.009*Math.pow(Math.abs(s),1.5);
  if(part||style==='short')front-=.014*Math.exp(-(((v-.42)/.44)**2));
  if(long||bob||style==='wavy')front+=.006*Math.exp(-(((v+.21)/.25)**2))-.018*Math.exp(-(((v-.53)/.39)**2));
  if(style==='crop')front-=.011+.0025*Math.cos(t*14);
  if(style==='short')front-=.0045*Math.sin(5*t+.9)+.003*Math.sin(13*t);
  if(style==='sidepart')front+=.006*Math.sin(3*t*fringeDir)-.0024*Math.cos(10*t);
  if(long||bob||style==='wavy')front+=.0025*Math.sin(6*t+fringeDir)*Math.cos(1.7*t);
  if(p.portrait===1)front=1.682-.015*s*s+.003*Math.sin(5*t);
  if(p.portrait===2)front=1.722-.048*s*s;
  if(p.portrait===3)front=1.674-.009*s*s+.002*Math.cos(8*t);
  let edge=smooth((a-(tied?.75:.71))/(tied?.67:.57));
  const side=long?1.447:bob?1.504:tied?1.631:buzz?1.629:1.621;
  const back=long?1.386:bob?1.502:tied?1.591:buzz?1.584:1.576;
  const hem=(long||bob)?(.006*Math.sin(5*t+.6)+.0027*Math.cos(13*t)):.0018*Math.sin(7*t);
  const line=mix(front,mix(side,back,smooth((a-1.42)/1.50))+hem,edge);
  const gathered=finish==='low-tie'?.009:finish==='high-tie'?-.006:0;
  if(finish==='quiff')return line+.010*Math.max(0,c)*(1-edge)-.005*edge;
  if(finish==='lob')return line-edge*(.025+.016*s*fringeDir);
  if(finish==='angular')return line+edge*(.012-.024*Math.max(0,c));
  if(finish==='layered'||finish==='loose-wave')return line+edge*(.014*Math.sin(5*t+1)+.012*s*fringeDir);
  return line+edge*gathered+(finish==='fade'?.012*edge:0);
 }
 const top=1.747+(finish==='quiff'?.011:0)+(buzz?.000:style==='crop'?.003:part?.007:short?.005:style==='wavy'?.010:.006)+.004*signature(14);
 function hp(t,f){const base=hairBase(t),y=mix(base,top,Math.sin(Math.PI*.5*clamp(f,0,1))),yy=clamp(y,1.50,1.743),[rx,rz,oz]=ring(yy);
  const swirl=(part?.56:style==='wavy'?.23:short?.29:.18)*fringeDir*f;
  const angle=t+swirl,s=Math.sin(angle),c=Math.cos(angle),root=Math.sin(Math.PI*f);
  const thick=p.portrait?.0045:buzz?.0025:style==='crop'?.005:tied?.006:short?.0085:.0115;
  const wave=(style==='wavy'?.0045:part?.0033:long||bob?.0030:buzz?.0003:.0016)*Math.sin(8*t+2*f);
  const envelope=finish==='loose-wave'?.006*Math.cos(9*t+5*f):finish==='lob'?.0045*(.5+.5*fringeDir*s):finish==='angular'?.0055*Math.max(0,-s*fringeDir):finish==='textured'?.0028*Math.sin(7*t+2*f):0;
  const profVolume=p.portrait?.001:(signature(5)*.005+(style==='bob'?.006:0)+envelope)*(1-c*c);
  const parted=(part||style==='short'||style==='wavy'),sweepLift=parted?(.011+.004*signature(14))*Math.sin(Math.PI*f)*Math.max(0,c)*(.55+.45*fringeDir*s):0;
  const crest=finish==='quiff'?.012*Math.max(0,c)*Math.sin(Math.PI*f)*(.70+.30*s*fringeDir):0;
  let xx=(rx+thick+wave+profVolume+sweepLift)*s,zz=oz+(rz+thick+wave+sweepLift+crest)*c;
  if(c>.12&&y>1.515)zz=Math.max(zz,faceZ(clamp(xx,-rx*.999,rx*.999),yy)+.002);
  if(y<1.565){const k=smooth((1.565-y)/.14),out=long?.017:.003;xx=mix(xx,s*(.092+out*k+.004*Math.sin(8*t+2*f))*hw,k);zz=mix(zz,(-.027+c*.076)*hd,k);}
  const shoulder=1.685;if(y>shoulder){const [bx,bz,bo]=ring(shoulder),q=clamp((y-shoulder)/(top-shoulder),0,1),rad=Math.sqrt(Math.max(.0006,1-q*q));
    const a=bx+thick+wave+profVolume,lift=(part||style==='wavy')?.005*root*(1+fringeDir*s):0;
    xx=(a+lift)*rad*s-.008*q*fringeDir;zz=bo+(bz+thick+wave+lift)*rad*c-.008*q;}
  // Fit the cap to the actual cranial rings, including the temples and occiput.
  if(p.portrait&&y<1.743){
   const ratio=Math.hypot(xx/(rx+.0035),(zz-oz)/(rz+.0035));
   if(ratio<1&&ratio>.001){xx/=ratio;zz=oz+(zz-oz)/ratio;}
  }
  return [xx,yWorld(y),zz];}
 function hairNormal(t,f){const ds=sub(hp(t+.002,f),hp(t-.002,f)),dy=sub(hp(t,Math.min(1,f+.002)),hp(t,Math.max(0,f-.002))),nn=norm(cross(ds,dy));return Math.hypot(...nn)>.01?nn:[0,1,0];}
 const hRows=detail<.8?5:detail>1.2?11:8,hn=buzz?n:Math.min(42,n+6);
 const hairHi=p.hairHighlight||blend(hair,'#bfa690',.11),hairLo=tint(hair,.90);
 function fibreTint(i,v){const t=TAU*(i%hn)/hn,flow=.5+.5*Math.sin(11*t+Math.sin(5*t+v*1.9)+v*.65),
   luster=flow*(.46+.33*Math.sin(v*Math.PI))+.16*Math.sin(3*t+v*.5);
  return luster<.22?blend(hair,hairLo,.51-luster):blend(hair,hairHi,Math.max(0,luster-.16)*.55);}
 const hairNodes=new Map();
 function strand(i,v){const k=(i%hn)+':'+v;let e=hairNodes.get(k);
  if(!e){const t=TAU*(i%hn)/hn;e=[hp(t,v),hairNormal(t,v),buzz?hair:fibreTint(i,v)];hairNodes.set(k,e);}return e;}
 for(let j=1;j<=hRows;j++)for(let i=0;i<hn;i++){const v=(j-1)/hRows,w=j/hRows,corners=[strand(i,v),strand(i+1,v),strand(i+1,w),strand(i,w)];
  for(const k of [0,1,2,0,2,3]){const e=corners[k];emit(e[0],e[1],e[2],25,.97);}}
 for(let i=0;i<hn;i++){const a=hp(TAU*i/hn,1),b=hp(TAU*(i+1)/hn,1);for(const q of [a,b,[-.008*fringeDir,yWorld(top),ring(1.685)[2]-.008]])emit(q,[0,1,0],hair,25);}
 if(detail>=.8 && (part||style==='short'||style==='crop'||style==='wavy')){ // Ragged tips overlap the hairline; roots join the cap.
  const count=style==='crop'?9:6;
  for(let i=0;i<count;i++){const mid=-.79+1.58*(i+.48)/count,pointiness=.65+.35*Math.cos(i*2.7),d=fringeDir*(part?.15:.07);
   const v=(t,f,disp,fall)=>{const q=hp(t,f),n=hairNormal(t,Math.max(f,.025)),p=q.map((x,j)=>x+n[j]*disp);p[1]-=fall;return[p,n];};
   const tip=v(mid+d,.004,.0002,(part?.009:style==='wavy'?.006:.005)*pointiness),w=.10+.025*Math.cos(i*2.9);
   const midL=v(mid-w*.43+d*.55,.018,.00085,.0013),midR=v(mid+w*.47+d*.55,.022,.00085,.0008);
   const rootL=v(mid-w,.11,.0005,0),rootR=v(mid+w,.13,.0005,0);
   const c=blend(hair,fibreTint(i,0),.55);
   for(const a of [rootL,midL,midR,rootL,midR,rootR,midL,tip,midR])emit(a[0],a[1],c,25,.97);
  }
 }
 if(!buzz && detail>=.8 && !form){ // slender opaque flyaways tracing near the silhouette; grouped, not full-head stripes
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
 // Broad locks change direction around a part or toward the gather. They are
 // curved opaque ribbons on the existing cap, *not* hair cards in front of
 // the face. Keep the distant mesh unchanged and avoid per-frame animation.
 if(form && detail>=.8){
  const sections=6, count=buzz?10:detail>1.2?23:18;
  const split=fringeDir*(.20+.12*(signature(6)+.5)),wavy=finish==='layered'||finish==='loose-wave',cropped=buzz||finish==='textured'||finish==='quiff';
  function fibrePoint(t,f,d){
   const b=hp(t,Math.min(.978,Math.max(0,f))),nn=norm([b[0]/(.089*hw),(b[1]-yWorld(1.612))*10,(b[2]+.008)/(.097*hd)]);
   return [[b[0]+nn[0]*d,b[1]+nn[1]*d,b[2]+nn[2]*d],nn];
  }
  function sweep(tail,k){
   let delta=Math.atan2(Math.sin(tail-split),Math.cos(tail-split)),side=delta<0?-1:1,dist=Math.abs(delta);
   // Front and side locks arc out from the part; at the nape the flow turns
   // back toward the gathered hair. Short and long cuts stay distinct.
   if(tied)return tail+side*.44*Math.sin(k*Math.PI*.85)*(1-.20*Math.cos(tail));
   return tail-delta*(cropped?.26:.60)*k+side*(wavy?.16:.09)*Math.sin(Math.PI*k*1.6+tail*2)*Math.sin(k*Math.PI)*(1+.12*dist);
  }
  for(let i=0;i<count;i++){
   const shift=signature(61)*.036,tail=-Math.PI+TAU*(i+.33)/count+shift,rand=.5+signature(i+65),len=buzz?.34:(.61+.22*rand),start=.018+.035*(.5+signature(i+18)),width=buzz?.012:.015+.017*rand;
   const lower=blend(hair,p.brow||hair,.14),dark=tint(lower,.82+.12*rand),light=blend(hair,hairHi,.28+.42*rand);
   const widths=[-1,.12,1];
   const edge=(q,u)=>{
    const f=start+len*q,tt=sweep(tail,q),taper=Math.max(.10,Math.sin(Math.PI*q)**.55),a=tt+u*width*taper,
    depth=(buzz?.00075:.0011)+(!buzz&&Math.abs(u)<.2?.0016:0)*taper;
    return fibrePoint(a,f,depth);
   };
   let prior=widths.map(v=>edge(0,v));
   for(let j=1;j<=sections;j++){const row=widths.map(v=>edge(j/sections,v));
    for(let k=0;k<2;k++){const a=[prior[k],prior[k+1],row[k+1],row[k]];quad(a.map(x=>x[0]),a.map(x=>x[1]),k?light:dark,25,.975);}
    prior=row;
   }
  }
  if(!buzz && !tied && finish!=='textured'){
   const partSkin=blend(hair,skin,.40),shadeRoot=tint(hair,.70),steps=8, ww=finish==='quiff'?.014:.011;
   let before=null;
   for(let i=0;i<=steps;i++){const q=i/steps,f=.045+.80*q,tt=split-fringeDir*.32*Math.sin(Math.PI*q*.85),wid=ww*(.23+.77*Math.sin(Math.PI*q)**.5);
    const row=[-1,0,1].map(u=>fibrePoint(tt+wid*u,f,.0029));
    if(before){for(let k=0;k<2;k++){const a=[before[k],before[k+1],row[k+1],row[k]];quad(a.map(x=>x[0]),a.map(x=>x[1]),k?partSkin:shadeRoot,25,.97);}}
    before=row;
   }
  }
 }
 if(tied){
  if(finish==='low-tie'){ellipsoid(0,1.582,-.091,.025,.026,.026,hairLo,25,seg,5);
   ellipsoid(.002,1.524,-.108,.033,.062,.032,hair,25,seg+3,6);
  }else if(finish==='high-tie'){ellipsoid(0,1.68,-.084,.040,.035,.038,hairLo,25,seg+3,6);
   ellipsoid(.003,1.632,-.114,.035,.058,.032,hair,25,seg+3,6);
  }else ellipsoid(0,1.65,-.102,.052,.054,.038,hair,25,seg+3,6);
 }
 // Fine opaque frames; no transparent surfaces, so both rasterizers agree.
 if(p.glasses){
 const frame=p.frameColor||'#4b403c';
 for(let s of [-1,1]){const cx=s*eyeDist,points=[];
  const rimSteps=studio?(detail>1.2?20:detail>=.8?16:12):12;
  for(let i=0;i<=rimSteps;i++){const t=i*TAU/rimSteps,cos=Math.cos(t),sin=Math.sin(t),r=studio?.0217:formal?.0228:.019;points.push([cx+r*Math.sign(cos)*Math.abs(cos)**(studio?.80:formal?.55:.65),1.610+(studio?.0127:formal?.0142:.012)*Math.sign(sin)*Math.abs(sin)**(studio?.84:formal?.62:.65)]);}
  strip(points,studio?.00185:formal?.00225:.0017,studio?.0095:.0117,frame,26);
  const outer=p.portrait===1?[s*.094,1.61,.066]:point(cx+s*(studio?.0217:formal?.022:.018),1.61,studio?.0098:.012),back=[s*(p.portrait===1?.098:.095)*hw,1.61,-.005],w=p.portrait===1?.0025:.0015,normal=[s,0,0];quad([[outer[0],outer[1]-w,outer[2]],[back[0],back[1]-w,back[2]],[back[0],back[1]+w,back[2]],[outer[0],outer[1]+w,outer[2]]],[normal,normal,normal,normal],frame,26);
 }
 const stem=studio?Math.max(.009,eyeDist-.0217):(formal?.018*hw+.001:.018*hw);
 strip([[-stem,1.612,.8],[0,1.615,1],[stem,1.612,.8]],studio?.0017:formal?.0021:.0018,studio?.0092:.0112,frame,26);
 }
}
global.SchoolCharacterHead=Object.freeze({build});
})(typeof window==='undefined'?globalThis:window);
