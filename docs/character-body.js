/* Fictional character wardrobe and anatomy. Meshes are generated offline in bind-pose metres.
 * +Z forward; shoulders y=1.37, elbows 1.115, hips .82, knees .49 are the
 * renderer's shared animation pivots. Distinct wardrobes do not depict real people. */
(function(global){'use strict';
 const C={skin:24,metal:26,cloth:27,shoe:28};
 const clamp=(n,m,M)=>Math.max(m,Math.min(M,n));
 const color=(x,d='#778895')=>typeof x==='string'&&/^#[a-f\d]{6}$/i.test(x)?x:d;
 function shade(c,m){c=color(c);return '#'+[1,3,5].map(i=>clamp(Math.round(parseInt(c.slice(i,i+2),16)*m),0,255).toString(16).padStart(2,'0')).join('');}
 function build(api,profile={},detail=1){
  const put=api.put;const level=clamp(Number(detail)||1,.4,1.8),fine=level>=.92,high=level>=1.25;
  const width=clamp(Number(profile.build)||1,.84,profile.special==='snacks'?1.62:1.38),adult=profile.adult!==false;
  const fullness=clamp((width-1.18)/.20,0,profile.special==='snacks'?1.55:1);
  const skin=color(profile.skin,'#cf9e82'),shirt=color(profile.shirt,'#e1e4dc'),jacket=color(profile.jacket,'#657c88'),pants=color(profile.pants,'#454e5e'),shoes=color(profile.shoes,'#444a4d'),accent=color(profile.accent,'#d7c6a9');
  const outfit=profile.outfit||'shirt',accessory=profile.accessory||'none',cassock=outfit==='cassock';
  const open=outfit==='blazer'||outfit==='cardigan',hood=outfit==='hoodie',sport=outfit==='sports',knit=outfit==='sweater'||hood,short=outfit==='polo'||outfit==='tee',hasJacket=open||knit||sport;
  const outer=hasJacket?jacket:shirt;
  const fit=(key)=>clamp(Number(profile[key])||1,.90,1.10);
  const shoulderFit=fit('shoulderRatio'),waistFit=fit('waistRatio'),hipFit=fit('hipRatio');
  const dress=outfit==='blazer'||(adult&&outfit==='cardigan'),trainer=sport||hood||!adult;
  const seam=color(profile.seam,shade(outer,.79)),lining=color(profile.lining,shade(outer,1.08));
  const signedPow=(a,q)=>Math.sign(a)*Math.pow(Math.abs(a),q);
  function bilinearNormal(b,t,u,d){const a=t.map((v,k)=>v-b[k]),c=d.map((v,k)=>v-u[k]);return norm(a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]);}
  const seg=(n)=>Math.max(7,Math.min(23,Math.round(n*level)));
  function norm(x,y,z){const l=Math.hypot(x,y,z)||1;return[x/l,y/l,z/l];}
  // Rows: [height,x-radius,z-radius,relative center-x,relative center-z].
  // Normals use neighboring ring derivatives, preserving smooth seams between rings.
  function tube(x,z,rows,hex,kind,bone=0,n=12,cap=true,shape=null){n=seg(n);const rings=[];const N=rows.length;
   // Optional tailored ring shape: [5] diagonal hem slope, [6] cross-fold,
   // [7] fabric wave around the circumference. Ring normals are central
   // differences over the final surface, so even shallow folds catch light.
   const q=shape?.q||1;
   for(let j=0;j<N;j++){const r=rows[j],ring=[];
    for(let i=0;i<n;i++){const a=i*2*Math.PI/n,s=Math.sin(a),c=Math.cos(a),warp=(r[7]||0)*(Math.cos(3*a+.48)+.48*Math.sin(2*a-1.1));
     const p=[x+(r[3]||0)+(r[1]+warp)*signedPow(s,q),r[0]+(r[5]||0)*s+(r[6]||0)*Math.sin(2*a+.35)+(r[8]||0)*c+(r[9]||0)*c*c,z+(r[4]||0)+(r[2]+warp)*signedPow(c,q)];
     ring.push({p,n:null});}rings.push(ring);}
   for(let j=0;j<N;j++)for(let i=0;i<n;i++){const p=rings[j][i],lo=rings[Math.max(0,j-1)][i],hi=rings[Math.min(N-1,j+1)][i];
    p.n=bilinearNormal(rings[j][(i+n-1)%n].p,rings[j][(i+1)%n].p,lo.p,hi.p);}
   function v(e,col=hex,ao=.96){if(shape?.tone)col=shape.tone(e.p,e.n);put(e.p,e.n,col,kind,ao,bone);}
   for(let j=1;j<N;j++)for(let i=0;i<n;i++){const k=(i+1)%n;const quad=[rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i]];for(let t of [0,1,2,0,2,3])v(quad[t],hex,j===1?.92:.98);}
   if(cap)for(const e of [0,N-1]){const r=rows[e],normal=[0,e===0?-1:1,0],center=[x+(r[3]||0),r[0],z+(r[4]||0)];for(let i=0;i<n;i++){const k=(i+1)%n;for(let p of e===0?[center,rings[e][k].p,rings[e][i].p]:[center,rings[e][i].p,rings[e][k].p])put(p,normal,shade(hex,.94),kind,.94,bone);}}
  }
  function oval(x,y,z,rx,ry,rz,c,kind,bone=0,n=10){tube(x,z,[[y-ry,.001,.001],[y-ry*.68,rx*.74,rz*.74],[y,rx,rz],[y+ry*.68,rx*.74,rz*.74],[y+ry,.001,.001]],c,kind,bone,n);}
  function face(p,col,kind=C.cloth,bone=0,ao=.97){const a=p[0],b=p[1],c=p[2],u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);const normal=norm(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);for(const x of p)put(x,normal,col,kind,ao,bone);}
  function quad(a,b,c,d,col,kind=C.cloth,bone=0){face([a,b,c],col,kind,bone);face([a,c,d],col,kind,bone);}
  function prism(x,y,z,w,h,d,c,kind=C.cloth,bone=0){const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,k=z-d/2,f=z+d/2;
   const P=[[l,b,k],[r,b,k],[r,t,k],[l,t,k],[l,b,f],[r,b,f],[r,t,f],[l,t,f]];for(let q of [[4,5,6,7],[1,0,3,2],[0,4,7,3],[5,1,2,6],[3,7,6,2],[0,1,5,4]])quad(...q.map(i=>P[i]),c,kind,bone);}
  function ribbon(points,w,col,kind=C.cloth,bone=0){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;const ox=-dy/l*w/2,oy=dx/l*w/2;
   quad([a[0]-ox,a[1]-oy,a[2]],[b[0]-ox,b[1]-oy,b[2]],[b[0]+ox,b[1]+oy,b[2]],[a[0]+ox,a[1]+oy,a[2]],col,kind,bone);}}
  // The foot is sculpted along its length, not an oval piled on an oval:
  // distinct heel counter, arched instep, toe spring and asymmetric toe box.
  function shoe(s,b,cx){const length=adult?1:.95,wid=Math.sqrt(width),base=trainer?.032:.025;
   const sole=color(profile.shoeSole,shade(shoes,trainer?1.32:.60)),stitch=shade(shoes,1.20),inset=shade(shoes,.78);
   const last=[[-.10,.024,.077],[-.086,.047,.097],[-.047,.052,.120],[-.018,.052,.137],[.02,.054,.124],[.059,.058,.094],[.096,.069,.069],[.131,.066,.059],[.159,.05,.052],[.176,.025,.048],[.179,.005,.041]];
   const sections=last.map(([raw,rx,h])=>{const z=raw*length, toward=clamp((raw-.055)/.115,0,1);return {z,rx:rx*wid,top:h+(dress?-.003:.001),bottom:.013+Math.max(0,raw-.112)*.15,dx:-s*.014*toward};});
   function rim(g,t){return [cx+g.dx+g.rx*t, g.bottom+base-.013, g.z];}
   function arch(g,t){const p=rim(g,t);p[1]+=(g.top-p[1])*Math.pow(Math.max(0,1-t*t),.55);return p;}
   const across=seg(high?11:9);
   function shell(style,points,material){const rows=sections.map(g=>Array.from({length:points+1},(_,i)=>style(g,Math.cos(i*Math.PI/points))));for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){const ring=rows[j];ring[i]={p:ring[i],n:null};} // normals use alternating-section derivatives
    for(let j=0;j<rows.length;j++)for(let i=0;i<=points;i++){const e=rows[j][i];e.n=bilinearNormal(rows[j][Math.max(0,i-1)].p,rows[j][Math.min(points,i+1)].p,rows[Math.max(0,j-1)][i].p,rows[Math.min(rows.length-1,j+1)][i].p);}
    for(let j=1;j<rows.length;j++)for(let i=1;i<=points;i++){const cell=[rows[j-1][i-1],rows[j-1][i],rows[j][i],rows[j][i-1]];for(let t of [0,1,2,0,2,3]){const e=cell[t];put(e.p,e.n,material,C.shoe,.97,b);}}}
   shell(arch,across,shoes);
   for(let j=1;j<sections.length;j++){let a=sections[j-1],d=sections[j];
    for(let side of [-1,1]){let A=rim(a,side),D=rim(d,side);let a1=[A[0],a.bottom,A[2]],d1=[D[0],d.bottom,D[2]],f=[a1,d1,D,A];if(side>0)f.reverse();quad(...f,sole,C.shoe,b);}
    quad([cx+a.dx+a.rx,a.bottom,a.z],[cx+d.dx+d.rx,d.bottom,d.z],[cx+d.dx-d.rx,d.bottom,d.z],[cx+a.dx-a.rx,a.bottom,a.z],sole,C.shoe,b);
   }
   for(const g of [sections[0],sections.at(-1)]){let R=rim(g,1),L=rim(g,-1),bottom=[R[0],g.bottom,g.z],bottomL=[L[0],g.bottom,g.z];let cap=[R,L,bottomL,bottom];if(g===sections[0])cap.reverse();quad(...cap,sole,C.shoe,b);for(let i=0;i<across;i++){let p=arch(g,Math.cos(i*Math.PI/across)),n=arch(g,Math.cos((i+1)*Math.PI/across));let f=[rim(g,0),p,n];if(g===sections[0])f.reverse();face(f,shoes,C.shoe,b);}}
   function point(z,f){let i=1;while(i<sections.length-1&&sections[i].z<z)i++;let a=sections[i-1],d=sections[i],t=clamp((z-a.z)/(d.z-a.z),0,1),g={};for(const k of ['z','rx','bottom','top','dx'])g[k]=a[k]+(d[k]-a[k])*t;const r=arch(g,f);r[1]+=.0013;return r;}
   function stitchPath(points,ww,col){for(let i=1;i<points.length;i++){let [z0,u0]=points[i-1],[z1,u1]=points[i];let A=point(z0,u0),B=point(z1,u1),dx=B[0]-A[0],dz=B[2]-A[2],l=Math.hypot(dx,dz)||1,ox=dz/l*ww*.5,oz=-dx/l*ww*.5;const lift=(p,k)=>[p[0]+ox*k,p[1]+.0007,p[2]+oz*k];quad(lift(A,1),lift(B,1),lift(B,-1),lift(A,-1),col,C.shoe,b);}}
   if(fine){for(const side of [-1,1])stitchPath([[-.064,side*.80],[.009,side*.86],[.055,side*.62],[.085,side*.50],[.12,side*.87]],.0025,stitch);
    // Cross-laced eye stay; sits on the curved instep instead of floating above it.
    for(let k=0;k<(dress?2:3);k++){let z=.024+k*.015;stitchPath([[z,-.37],[z+.011,0],[z+.010,.37]],.0029,trainer?lining:inset);stitchPath([[z,.37],[z+.007,0],[z+.010,-.37]],.0029,trainer?lining:inset);}
   }
  }
  // Clothing weight distributes between seat, hips, patella and calf. Fine
  // angular folds join each row rather than intersecting separate cylinders.
  const hipX=.092*width*hipFit,ankle=.091*width;
  if(!cassock)tube(0,0,[[.758,.159*width*hipFit,.101,0,-.008,0,0,0,0,.048],[.829,.181*width*hipFit,.121*(1+.19*fullness),0,-.008],[.872,.184*width*hipFit,.119*(1+.21*fullness)],[.907,.174*width*hipFit,.11*(1+.20*fullness)]],pants,C.cloth,0,14,true,{q:.92});
  for(const s of [-1,1]){const b=s<0?1:2;const strideX=ankle-hipX,loose=sport?1.07:dress?.955:1.;const leg=(r)=>r*width*loose;
   if(cassock){tube(s*hipX,-.006,[[.09,leg(.048),.052,s*strideX,-.001],[.15,leg(.05),.058,s*strideX,-.006],[.245,leg(.054),.064,s*.006,-.013]],pants,C.cloth,b,9);}
   else tube(s*hipX,-.006,[[.103,leg(.050),.057,s*strideX,-.001,s*.005,.004],[.133,leg(.056),.06,s*strideX,-.005,-s*.008,.005,.002],[.157,leg(.05),.057,s*strideX,-.007,s*.008,.003],[.200,leg(.050),.057,s*strideX,-.014],[.31,leg(.061),.073,s*.004,-.023],[.385,leg(.066),.080,s*.004,-.021],[.455,leg(.059),.063,-s*.002,-.009],[.484,leg(.064),.069,-s*.003,.001,-s*.010,.006,.003],[.507,leg(.062),.075,-s*.004,.004,s*.009,-.007],[.545,leg(.067),.078,-s*.004,0],[.64,leg(.076),.092,0,-.006],[.77,leg(.087),.107,0,-.013],[.851,leg(.087),.102,0,-.013]],pants,C.cloth,b,12,true,{q:trainer?.96:.92});
   shoe(s,b,s*ankle);
   if(fine&&!cassock){ribbon([[s*(ankle+.049),.151, .012],[s*(ankle+.049),.22,.012],[s*(hipX+.064),.37,.012],[s*(hipX+.060),.48,.016],[s*(hipX+.073),.64,.019],[s*(hipX+.083),.77,.018]],.0028,shade(pants,.86),C.cloth,b);}
   if(sport){for(let k=0;k<2;k++){const a=s*(hipX+leg(.075)),dx=s*.0035*k;quad([a+dx,.61,.006],[a+dx,.70,.006],[a+dx,.70,.015],[a+dx,.61,.015],accent,C.cloth,b);}}
  }
  // Distinct shoulder/waist/hip ratios and garment-specific ease contribute
  // to the silhouette even in the far LOD (not just palette swaps).
  const w=(r)=>r*width, roomy=hood?1.05:outfit==='blazer'?1.025:1,shoulder=(adult?.200:.188)*shoulderFit,hem=outfit==='blazer'?.786:outfit==='shirt'?.823:.83;
  const torsoRows=[[hem,w(.176)*hipFit,.114,0,-.012,0,0,.0013],[hem+.037,w(.191)*hipFit,.127,0,-.008,0,0,.002],[.908,w(.187)*hipFit,.128,0,-.007],[.985,w(.166)*waistFit*roomy,.116*roomy,0,-.008],[1.078,w(.165)*waistFit*roomy,.116*roomy,0,-.005],[1.174,w(.187)*roomy,.134,0,-.002],[1.253,w(shoulder*.99),.137,0,.001],[1.319,w(shoulder*1.022),.119,0,-.002],[1.36,w(shoulder*.98),.10,0,-.008],[1.389,w(shoulder*.84),.088,0,-.008],[1.412,w(shoulder*.64),.077,0,-.004],[1.433,w(.072),.07,0,.002]];
  // A fuller silhouette has more volume at the waist, hips and lower chest,
  // rather than simply scaling the shoulders or stretching the head.
  for(const row of torsoRows){const y=row[0],mid=Math.exp(-Math.pow((y-1.005)/.185,2));row[1]*=1+.22*fullness*mid;row[2]*=1+.38*fullness*mid;row[4]+=.025*fullness*mid;if(profile.special==='snacks'&&!profile.portrait){row[1]*=.91+.13*mid;row[2]*=1+.11*mid;}}
  // The original, unnamed wardrobe sample has its own relaxed sweater fit.
  // Concentrate the extra fabric ease around the midsection, with smooth
  // transitions into hem and chest; the rest of the cast is unchanged.
  if(profile.id==='studio-model-moss'){
   const ease=clamp(Number(profile.studioTorsoEase)||0,0,.10);
   for(const row of torsoRows){const mid=Math.exp(-(((row[0]-1.025)/.16)**2));
    row[2]*=1+ease*mid;row[4]+=.065*ease*mid;
   }
  }
  if(profile.portrait===1){
   for(const r of torsoRows){
    const belly=Math.exp(-(((r[0]-1.07)/.18)**2));
    r[2]*=1+.12*belly;r[4]+=.012*belly;
    r[1]*=1-.04*belly;
   }
  }
  const tq=outfit==='blazer'?.84:hood?.93:.89;
  // Gentle trapezius slope and rounded deltoid transitions in full close-ups.
  const crafted=!!profile.portrait||(!!profile.design&&fine)||!!profile.formalPortrait;
  if(crafted){
   for(const row of torsoRows){const y=row[0];
    const t=Math.max(0,1-Math.abs(y-1.383)/.089);
    row[1]*=1-.045*t;row[2]*=1+.025*t;
    if(y>=1.36)row[0]-=.004*Math.exp(-(((y-1.36)/.018)**2));
   }
  }
  tube(0,0,torsoRows,outer,C.cloth,0,high?22:18,true,{q:tq});
  if(cassock){
   // Continuous open hem; no separate trouser silhouette above the ankles.
   const rows=[[.135,w(.252),.231,0,0,0,0,.005],[.20,w(.249),.226,0,0,0,.002,.006],[.36,w(.236),.210,0,0,0,0,.007],[.56,w(.217),.173,0,-.006,0,0,.005],[.72,w(.190)*hipFit,.143,0,-.009,0,0,.003],[.83,w(.177)*hipFit,.115,0,-.010]];
   tube(0,0,rows,outer,C.cloth,0,fine?22:14,false,{q:.92});
   const hem=rows[0];tube(0,0,[[hem[0]-.003,hem[1]*.997,hem[2]*.997],[hem[0]+.018,hem[1],hem[2]]],shade(outer,.86),C.cloth,0,14,false,{q:.92});
   // Discreet front seam and buttons follow the skirt surface.
   const frontZ=r=>r[2]+(r[4]||0)+.009;
   for(let j=1;j<rows.length;j++){const a=rows[j-1],b=rows[j],x=.005;quad([-x,a[0],frontZ(a)],[x,a[0],frontZ(a)],[x,b[0],frontZ(b)],[-x,b[0],frontZ(b)],shade(outer,1.22));}
   if(fine)for(const r of rows.slice(1,-1)){prism(0,r[0],frontZ(r)+.003,.009,.009,.006,'#111319');}
  }
  const neckWidth=profile.portrait?Math.min(width,1.06):profile.special==='snacks'?Math.min(width,1.23):width;
  if(crafted){
   // The nape runs back into the skull; the chin extends in front of it. The
   // original top ring flared wider than the jaw and resembled a cylinder cap.
   const nw=profile.portrait===1?1.26:profile.portrait===3?1.10:(Number(profile.headWidth)||1)*.52+neckWidth*.48,dy=(1-(Number(profile.faceLength)||1))*.051;
   const neckRows=[[1.394,.067*nw,.059,0,-.016],[1.432,.054*nw,.051,0,-.012],
    [1.459+dy*.3,.050*nw,.047,0,-.011],[1.481+dy*.74,.052*nw,.050,0,-.016],
    [1.509+dy,.057*nw,.052,0,-.023]];
   tube(0,.002,neckRows,skin,C.skin,0,14,true,{q:.92,tone:(v,n)=>{
    const y=v[1]-dy*.7,under=Math.exp(-(((y-1.484)/.027)**2)),
     tendon=Math.exp(-(((Math.abs(v[0])-.029*nw)/.010)**2))*Math.max(0,n[2]);
    return shade(skin,1-.115*under*Math.max(.2,n[2])-.046*tendon);
   }});
  }else tube(0,.002,[[1.403,.044*neckWidth,.040],[1.435,.057*neckWidth,.056],[1.46,.06*neckWidth,.060],[1.489,.067*neckWidth,.069],[1.50,.068*neckWidth,.067]],skin,C.skin,0,14);
  // Conform front details to the torso curvature instead of floating rectangles.
  function front(x,y,off=.003){let i=1;while(i<torsoRows.length-1&&torsoRows[i][0]<y)i++;let a=torsoRows[i-1],b=torsoRows[i],t=clamp((y-a[0])/(b[0]-a[0]),0,1),rx=a[1]+(b[1]-a[1])*t,rz=a[2]+(b[2]-a[2])*t,center=(a[4]||0)+((b[4]||0)-(a[4]||0))*t;return [x,y,center+rz*Math.pow(Math.max(.008,1-Math.pow(Math.abs(x/rx),2/tq)),tq/2)+off];}
  function line(points,col,kind,bone=0,r=.004){let last=null;for(let i=0;i<points.length-1;i++){const A=points[i],B=points[i+1],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1,ox=-dy/l*r*.50,oy=dx/l*r*.50,steps=Math.max(1,Math.ceil(l/.024));for(let j=0;j<=steps;j++){let t=j/steps,x=A[0]+t*dx,y=A[1]+t*dy,edge=[front(w(x-ox),y-oy,.004),front(w(x+ox),y+oy,.004)];if(j&&last){let vs=[last[0],edge[0],edge[1],last[1]];if(dx*oy-dy*ox<0)vs.reverse();quad(...vs,col,kind,bone);}last=edge;}}}
  function frontTri(a,b,c,col,off=.004){
   // Subdivide lapels and shirt panels to follow the curved cloth surface. Flat
   // triangles spanning the breast would otherwise disappear inside the jacket.
   const n=Math.max(2,Math.ceil(Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(c[0]-a[0],c[1]-a[1]),Math.hypot(c[0]-b[0],c[1]-b[1]))/((high?.035:fine?.043:.052))));
   const reverse=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0;
   function at(i,j){const u=i/n,v=j/n;return front(w(a[0]+u*(b[0]-a[0])+v*(c[0]-a[0])),a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]),Math.max(.009,off+.004));}
   function patch(points){
    if(!crafted||!fine){face(points,col);return;}
    // Blend the analytic garment curvature instead of flat shading each overlay
    // triangle; reduce highlights across invisible tessellation edges.
    for(const v of points){const x=v[0],y=v[1],e=.0018;
     const a=front(x-e,y),b=front(x+e,y),c=front(x,y-e),d=front(x,y+e);
     const nx=-(b[2]-a[2])/(2*e),ny=-(d[2]-c[2])/(2*e);
     const N=norm(clamp(nx,-4,4),clamp(ny,-4,4),1);put(v,N,col,C.cloth,.97,0);
    }
   }
   for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){const p=[at(i,j),at(i+1,j),at(i,j+1)];patch(reverse?p.reverse():p);if(i+j<n-1){const q=[at(i+1,j),at(i+1,j+1),at(i,j+1)];patch(reverse?q.reverse():q);}}
  }
  function frontQuad(a,b,c,d,col,off=.004){frontTri(a,b,c,col,off);frontTri(a,c,d,col,off);}
  if(cassock){
   // A narrow white clerical tab in a black standing collar.
   tube(0,.002,[[1.421,w(.081),.075],[1.441,w(.072),.072],[1.467,w(.065),.067]],outer,C.cloth,0,16,false);
   prism(0,1.447,.075,.042,.034,.012,'#f3f0e2',C.cloth,0);
   line([[0,.83],[0,1.414]],shade(outer,1.22),C.cloth,0,.010);
   for(const y of [.89,.98,1.07,1.16,1.25,1.34]){const pt=front(0,y,.009);prism(pt[0],pt[1],pt[2],.009,.009,.006,'#121318');}
  }else if(profile.portrait===1){
   tube(0,.002,[[1.404,.100,.084,0,-.006,0,0,0,-.012],[1.438,.082,.077,0,-.008,0,0,0,-.012],[1.463,.070,.069,0,-.009,0,0,0,-.014]],shirt,C.cloth,0,20);
   for(const s of [-1,1]){
    line([[s*.077,.95],[s*.144,.95]],shade(jacket,.73),C.cloth,0,.009);
   }
   for(const y of [1.052,.965]){const pt=front(.004,y,.005);oval(...pt,.009,.009,.005,'#19202a',C.metal,0,9);}
  }else if(open){
   // Visible blouse/shirt, cut edge, lapels and lower pockets.
   for(let yy of [.87,.97,1.07,1.17,1.27,1.37]){const y2=Math.min(1.425,yy+.10),x1=yy<1.17?.032:.048+(yy-1.17)*.20,x2=y2<1.17?.032:.048+(y2-1.17)*.20;frontQuad([-x1,yy],[x1,yy],[x2,y2],[-x2,y2],shirt);}
   for(let s of [-1,1]){const lap=shade(jacket,outfit==='blazer'?.87:.91);frontTri([s*.055,1.424],[s*.131,1.37],[s*.088,1.28],lap,.012);frontTri([s*.055,1.424],[s*.088,1.28],[s*.036,1.15],lap,.012);
    if(fine){line([[s*.04,.875],[s*.04,1.11],[s*.036,1.15]],shade(jacket,.76),C.cloth,0,.005);line([[s*.084,.95],[s*.142,.95]],shade(jacket,.78),C.cloth,0,.009);}
   }
   if(profile.formalTie&&outfit==='blazer'){
    // Generic formal necktie over a light collared shirt, independent of the fictional head mesh.
    const tie=color(profile.formalTie,'#71303e');
    for(const side of [-1,1])frontTri([side*.057,1.426],[side*.071,1.366],[side*.020,1.377],shade(shirt,1.08),.018);
    frontQuad([-.023,1.391],[.023,1.391],[.015,1.346],[-.015,1.346],shade(tie,.83),.034);
    frontQuad([-.014,1.348],[.014,1.348],[.031,1.085],[-.031,1.085],tie,.030);
    frontTri([-.031,1.085],[.031,1.085],[0,1.042],shade(tie,.96),.030);
    if(fine){frontQuad([.008,1.344],[.014,1.344],[.030,1.085],[.021,1.085],shade(tie,.79),.035);}
   }
   if(fine)for(const y of [.91,1.005,1.102]){let [x,yy,z]=front(w(.018),y,.020);oval(x,yy,z,.007,.007,.003,shade(accent,.70),C.metal,0,7);}
  }else if(knit||sport){
   if(profile.portrait===3){tube(0,-.04,[[1.33,.121,.092],[1.397,.127,.103],[1.445,.100,.096],[1.465,.074,.081]],jacket,C.cloth,0,22);}
   else if(hood){tube(0,-.063,[[1.31,w(.104),.075],[1.35,w(.118),.086],[1.415,w(.093),.075]],shade(jacket,.87),C.cloth,0,14);if(fine){line([[-.055,1.414],[-.029,1.35],[-.022,1.255]],accent,C.cloth,0,.004);line([[.055,1.414],[.031,1.35],[.026,1.244]],accent,C.cloth,0,.004);}}
   else if(knit&&profile.portrait!==2){frontTri([-.058,1.425],[.058,1.425],[0,1.34],shirt,.006);line([[-.064,1.423],[0,1.331],[.064,1.423]],shade(jacket,.83),C.cloth,0,.011);}
   if(sport){line([[0,.86],[0,1.421]],shade(accent,.8),C.cloth,0,.006);if(fine){line([[-.017,.86],[-.017,1.421]],shade(jacket,.72),C.cloth,0,.003);}}
   if(fullness<.01)tube(0,0,[[hem+.003,w(.178)*hipFit,.116,0,-.012],[hem+.024,w(.19)*hipFit,.126,0,-.009],[hem+.035,w(.191)*hipFit,.129,0,-.008]],shade(outer,.87),C.cloth,0,16,false,{q:tq});
   if(hood&&!profile.portrait){const c=shade(outer,.952);frontQuad([-.108,.913],[.108,.913],[.108,.965],[-.108,.965],c,.008);frontQuad([-.108,.964],[.108,.964],[.057,1.055],[-.057,1.055],c,.008);for(const s of [-1,1])line([[s*.106,.965],[s*.058,1.054]],seam,C.cloth,0,.005);}
   if(sport){for(const s of [-1,1])line([[s*.07,1.421],[s*.116,1.35],[s*.164,1.293],[s*.186,1.26]],lining,C.cloth,0,.006);}
  }else{
   // Shirt or polo collar and placket. Unbuttoned neckline reveals a small neutral inset.
   for(const s of [-1,1])frontTri([s*.06,1.42],[s*.093,1.366],[s*.014,1.345],shade(shirt,1.1),.012);
   if(outfit==='polo'){line([[0,1.35],[0,1.245]],shade(shirt,.85),C.cloth,0,.012);}
   else if(outfit==='shirt'){line([[0,.87],[0,1.35]],shade(shirt,.9),C.cloth,0,.005);}
   if(fine&&outfit!=='tee')for(let j=0;j<(outfit==='polo'?2:5);j++){const y=1.315-j*.083,[x,yy,z]=front(0,y,.009);oval(x,yy,z,.006,.006,.003,shade(accent,.76),C.metal,0,7);}
   if(fine&&outfit==='shirt'){frontQuad([-.156,1.185],[-.084,1.185],[-.084,1.245],[-.156,1.245],shade(shirt,.96),.009);line([[-.154,1.244],[-.084,1.244]],shade(shirt,.83),C.cloth,0,.004);}
  }
  // The collar sits against the throat, with a higher back than front.
  // Shallow relief (rather than painted black creases) lets folds change when
  // viewed from the side. The large triangles deliberately taper to nothing.
  if(profile.portrait===2){
   tube(0,.002,[[1.409,.093,.081,0,-.008,0,0,0,-.021],[1.44,.074,.071,0,-.011,0,0,0,-.021],[1.47,.064,.066,0,-.012,0,0,0,-.022]],outer,C.cloth,0,18);
  }
  if(profile.portrait===3){
   tube(0,0,[[1.406,.105,.087,0,-.004],[1.441,.076,.073,0,-.007],[1.454,.066,.070,0,-.007]],jacket,C.cloth,0,20);
  }
  if(!open&&!profile.portrait&&!cassock){const rib=hood?.008:.004;tube(0,.002,[[1.423,w(.091),.078,0,0,0,0,0,-rib],[1.432,w(.078),.074,0,0,0,0,0,-rib],[1.44,w(.066),.0645,0,0,0,0,0,-rib]],shade(outer,.88),C.cloth,0,15,false,{q:.96});}
  function pleat(ax,ay,bx,by,h,deep){let u=bx-ax,v=by-ay,l=Math.hypot(u,v)||1;const nx=-v/l*h,ny=u/l*h,mx=(ax+bx)/2,my=(ay+by)/2;
   let A=front(w(ax),ay,.0016),B=front(w(bx),by,.0016),R=front(w(mx),my,deep),L=front(w(mx+nx),my+ny,.0016),H=front(w(mx-nx),my-ny,.0016);
   // Front-facing winding on both sides of the raised ridge.
   function tri(a,b,c){if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0)face([a,c,b],outer);else face([a,b,c],outer);}
   tri(A,L,R);tri(L,B,R);tri(A,R,H);tri(R,B,H);}
  if(fine){for(const s of [-1,1]){
    if(outfit!=='blazer'){pleat(s*.163,.925,s*.072,.963,.012,.007);pleat(s*.153,1.001,s*.097,1.034,.009,.006);}
    pleat(s*.174,1.221,s*.128,1.197,.008,.006);
   }}
  // A continuous deltoid/sleeve bell curves up and inward into the sloped
  // shoulder. Elbows project behind and wrists return ahead of that line.
  const armX=w(.179)*shoulderFit*(profile.special==='snacks'?.94:1),armEnd=w(.249)*Math.sqrt(shoulderFit);
  for(const s of [-1,1]){const b=s<0?3:4,offset=s*(armEnd-armX),broad=(r)=>r*Math.sqrt(width),carrying=(accessory==='book'||accessory==='clipboard')&&s>0;
   const wx=s*armEnd,wz=.022+(carrying?.017:0), sleeveMat=short?shirt:outer;
   const row=(h,r,d,fx,z,fold=0,crimp=0)=>[h,broad(r),d,offset*fx,z,fold*s,crimp,.0011*Math.abs(fold*80)];
   const armRows=[row(.904,.025,.030,1,wz),row(.94,.031,.034,.985,wz-.003),row(.981,.034,.039,.965,wz-.005),row(1.038,.047,.05,.86,wz-.019),row(1.081,.049,.048,.8,-.012),row(1.112,.043,.05,.74,-.023),row(1.14,.051,.056,.69,-.021),row(1.22,.058,.068,.51,-.015),row(1.312,.067,.067,.28,-.011),row(1.351,.061,.061,.07,-.009),row(1.382,.044,.052,-.15,-.005),row(1.398,.023,.032,-.34,-.004)];
   if(short){tube(s*armX,0,armRows,skin,C.skin,b,12,true,{q:.98});}
   const sleeve=[row(.926,.034,.041,.986,wz-.002,.002),row(.946,.038,.045,.969,wz-.003,.004),row(.961,.036,.043,.962,wz-.007,-.001),row(1.018,.046,.054,.89,wz-.019,-.002),row(1.076,.05,.051,.79,-.014,-.003),row(1.106,.054,.055,.746,-.021,.008,.008),row(1.122,.05,.053,.73,-.022,-.005,.004),row(1.158,.055,.06,.65,-.020),row(1.205,.061,.066,.55,-.015),row(1.253,.064,.071,.445,-.012),row(1.315,.071,.072,.272,-.008),row(1.354,.065,.067,.075,-.009),row(1.381,.049,.054,-.15,-.005),row(1.397,.03,.037,-.32,-.005),row(1.40,.015,.022,-.42,-.004)];
   const sleeveRows=short?sleeve.slice(8):sleeve;
   tube(s*armX,0,sleeveRows,sleeveMat,C.cloth,b,12,true,{q:open?.91:.94});
   if(!short){tube(wx,wz,[[.916,broad(.032),.037],[.928,broad(.037),.042,-offset*.02,-.002],[.949,broad(.0395),.046,-offset*.032,-.003]],shade(outer,knit?.87:.925),C.cloth,b,10,false,{q:.91});}
   else if(fine){tube(s*armX,0,[row(1.202,.061,.066,.555,-.015),row(1.211,.062,.067,.539,-.015)],shade(shirt,.90),C.cloth,b,12,false);}
   // A resting hand is thin across the palm; the four knuckles run fore–aft.
   // Silhouette and thumb exist in all LODs. Fingers are grouped at distance.
   tube(wx,wz,[[.830,.018,.034,-s*.005,.008],[.848,.022,.038,-s*.002,.007],[.878,.023,.038,0,.004],[.905,.022,.029,0,.001],[.927,.026,.031,0,-.001]],skin,C.skin,b,10,true,{q:.87});
   const fingers=level<.68?2:4;for(let i=0;i<fingers;i++){let t=(i+.5)/fingers,z0=wz-.024+t*.064,r=fingers===2?.016:.009,dist=.046+.012*Math.sin((.08+t*.84)*Math.PI)-.017*(1-t),curl=carrying?.018:.009;
    tube(wx,z0,[[.84-dist,.007,r*.67,-s*(curl+.006),.008],[.848-dist,.010,r,-s*(curl+.005),.007],[.818+.008*(1-t),.012,r*1.03,-s*.006,.006],[.843,.013,r*1.07,-s*.001,.003]],skin,C.skin,b,fine?8:7,true,{q:.92});
   }
   tube(wx,wz,[[.847,.009,.008,-s*.017,.042],[.861,.012,.013,-s*.019,.041],[.887,.014,.014,-s*.012,.029],[.896,.008,.010,-s*.007,.023]],skin,C.skin,b,8,true);
   if(accessory==='watch'&&s===-1){tube(wx,wz,[[.915,.034,.038],[.928,.036,.04]],shade(shoes,.74),C.shoe,b,10);prism(wx+s*.034,.921,wz,.008,.027,.030,'#aebbbb',C.metal,b);prism(wx+s*.039,.921,wz,.004,.021,.022,'#33414b',C.metal,b);}
  }
  // A signature piece must read across a classroom, not only in a portrait.
  // Panels are bent around the existing garment in bind pose; they share the
  // torso/armature, use opaque materials, and create no per-frame draw calls.
  if(profile.design&&!cassock){
   const cut=profile.design.cut,peek=profile.design.sweep,hi=shade(accent,1.12),lo=shade(accent,.70);
   // Ruled cloth strip following the body, with a round fold across its width.
   function band(path,base,welt=false){
    let prev=null;const frac=[-1,-.48,.13,.61,1];
    const dyes=welt?[shade(base,.70),base,shade(base,1.12),shade(base,.70)]:
     [shade(base,.86),shade(base,1.025),base,shade(base,.93)];
    for(const [x,y,half,depth,tilt=0] of path){const row=frac.map(u=>front(w(x+u*half),y+tilt*u,depth+.0038*(1-u*u)));
     if(prev)for(let k=0;k<4;k++)quad(prev[k],row[k],row[k+1],prev[k+1],dyes[k]);
     prev=row;
    }
   }
   function tape(points,thickness,dye,depth=.014){for(let j=1;j<points.length;j++){
    const [xa,ya]=points[j-1],[xb,yb]=points[j],dx=xb-xa,dy=yb-ya,d=Math.hypot(dx,dy)||1,
    ex=-dy/d*thickness*.5,ey=dx/d*thickness*.5, div=Math.ceil(d/.042);
    let last=null;for(let i=0;i<=div;i++){const f=i/div,x=xa+f*dx,y=ya+f*dy,r=[front(w(x-ex),y-ey,depth),front(w(x+ex),y+ey,depth)];
     if(last)quad(last[0],r[0],r[1],last[1],dye);last=r;}
   }}
   if(cut==='cross-scarf'){
    const s=peek;
    band([[s*.048,1.42,.022,.021],[s*.036,1.382,.025,.024],[-s*.010,1.33,.029,.026],[-s*.028,1.274,.025,.030],[-s*.041,1.19,.022,.027],[-s*.036,1.125,.025,.020,-s*.008]],accent);
    band([[-s*.050,1.421,.023,.020],[-s*.046,1.39,.029,.023],[-s*.025,1.348,.027,.039],[s*.018,1.327,.024,.044],[s*.045,1.29,.018,.030],[s*.050,1.245,.019,.019,s*.009]],lining);
    if(fine)tape([[-s*.061,1.143],[-s*.010,1.128]],.006,lo,.034);
   }else if(cut==='shawl'){
    for(const side of [-1,1])band([[side*.060,1.418,.015,.022],[side*.082,1.382,.025,.030],[side*.071,1.335,.025,.029],[side*.049,1.267,.023,.028],[side*.033,1.17,.019,.025],[side*.033,.998,.012,.021],[side*.040,.857,.010,.018]],shade(outer,1.11),true);
   }else if(cut==='welt'){
    // A folded pocket with an inset slit and a fabric roll (no logos).
    band([[.116,1.260,.038,.019,-.005],[.116,1.251,.038,.023,-.005],[.114,1.242,.038,.016,-.005]],accent);
    for(const side of [-1,1])tape([[side*.139,.982],[side*.086,.965]],.009,shade(outer,.74),.017);
   }else if(cut==='rib-yoke'||cut==='polo-pipe'){
    const h=cut==='rib-yoke'?1.269:1.280;
    for(const side of [-1,1]){const path=[[side*.188,h+.044],[side*.146,h+.020],[side*.085,h+.009],[0,h]];
     tape(path,cut==='rib-yoke'?.020:.007,cut==='rib-yoke'?shade(outer,.78):accent,.013);
     if(cut==='rib-yoke')tape(path.map(([x,y])=>[x,y-.027]),.007,accent,.014);}
   }else if(cut==='track-panel'){
    // Flat piping on a wider, curved coloured insert along the shoulder/rib cage.
    for(const side of [-1,1])band([[side*.120,1.385,.016,.012],[side*.155,1.332,.023,.015],[side*.167,1.251,.021,.015],[side*.148,1.188,.013,.012],[side*.142,1.112,.008,.010]],accent,true);
   }else if(cut==='band-collar'){
    tube(0,0,[[1.411,.068,.071],[1.428,.069,.070],[1.441,.061,.063]],shade(shirt,.90),C.cloth,0,12,false);
    band([[-.012,1.417,.014,.026],[0,1.388,.014,.029],[.004,1.355,.012,.022],[0,1.319,.008,.015]],accent);
   }else if(cut==='overshirt'){
    for(const side of [-1,1]){
     band([[side*.110,1.274,.046,.017],[side*.110,1.254,.046,.020],[side*.110,1.193,.044,.017],[side*.110,1.176,.030,.016]],shade(shirt,.94));
     band([[side*.110,1.281,.048,.025],[side*.110,1.261,.047,.030],[side*.110,1.250,.032,.029]],shade(shirt,1.09));
    }
   }
  }
  if(profile.special==='snacks'){
   // Compact illustrated snack props. They follow the ordinary wrist bones;
   // the renderer blends one arm gently toward the mouth in a looping bite.
   const bagX=-armEnd,bagY=.858,bagZ=.108,chipGold='#f2cf66';
   prism(bagX,bagY,bagZ,.126,.184,.073,'#e1a33f',C.cloth,3);
   prism(bagX,bagY+.088,bagZ,.133,.018,.079,'#b45f32',C.cloth,3);
   prism(bagX,bagY-.085,bagZ,.133,.018,.079,'#b45f32',C.cloth,3);
   prism(bagX,bagY+.002,bagZ+.039,.113,.085,.006,'#faf0ce',C.cloth,3);
   oval(bagX,bagY+.005,bagZ+.045,.032,.018,.004,chipGold,C.cloth,3,8);
   for(let j=0;j<3;j++)prism(bagX+(j-1)*.025,bagY-.052,bagZ+.045,.017,.007,.004,'#97602d',C.cloth,3);
   // Hamburger held in the other hand; soft bun, fillings, and sesame dots.
   const x=armEnd,y=.845,z=.101;
   oval(x,y-.027,z,.069,.018,.066,'#c98741',C.cloth,4,10);
   oval(x,y-.008,z,.071,.011,.068,'#74452c',C.cloth,4,10);
   oval(x,y+.005,z,.073,.006,.066,'#6fa743',C.cloth,4,10);
   prism(x,y+.012,z,.108,.008,.102,'#edc955',C.cloth,4);
   oval(x,y+.028,z,.069,.029,.066,'#d7a35b',C.cloth,4,12);
   for(const [dx,dz] of [[-.028,-.016],[.012,-.027],[.032,.012],[-.008,.031]])prism(x+dx,y+.052,z+dz,.012,.003,.004,'#f3dbac',C.cloth,4);
   // Small illustrated fries packet sits separately in the left hand, beside chips.
   const fx=bagX+.077,fz=bagZ-.035,fy=bagY-.009;
   prism(fx,fy,fz,.062,.105,.055,'#b84c47',C.cloth,3);
   prism(fx,fy-.015,fz+.03,.043,.045,.004,'#f3e1b5',C.cloth,3);
   for(let j=0;j<4;j++)prism(fx+(j-1.5)*.014,fy+.068+(j%2)*.012,fz,.011,.072,.013,chipGold,C.cloth,3);
  }
  if(profile.special==='money'){
   // The pocket contains a small, stationary stack. The renderer owns the
   // independent world-space trail; detached notes are not attached to this mesh.
   const pocket=front(w(.125),.95,.016),x=pocket[0],y=.95,z=pocket[2];
   line([[.091,.955],[.158,.955]],shade(jacket,.58),C.cloth,0,.013);
   prism(x,y+.012,z+.013,.071,.043,.016,'#507554',C.cloth,0);
   // Gold accent and a contrasting pocket square distinguish the neat outfit.
   frontTri([.105,1.25],[.145,1.25],[.130,1.285],'#e9d7a3',.014);
  }
  if(accessory==='bag'){
   // Rounded backpack with a small exterior pocket and shoulder straps.
   tube(0,-.159,[[.92,w(.103),.049],[.96,w(.138),.081],[1.09,w(.153),.09],[1.24,w(.144),.089],[1.307,w(.104),.061]],shade(accent,.84),C.cloth,0,16);
   if(fine){tube(0,-.226,[[.95,w(.079),.022],[1.00,w(.111),.046],[1.10,w(.115),.044],[1.14,w(.093),.027]],shade(accent,.75),C.cloth,0,12);for(const s of [-1,1])line([[s*.128,1.385],[s*.146,1.32],[s*.147,1.25],[s*.131,1.15],[s*.123,1.08],[s*.139,.968]],shade(accent,.77),C.cloth,0,.018);}
  }else if(cassock){
   // Both props are ordinary opaque mesh parts and share the wrist bones.
   // Closed hardcover volume in the right hand, a small wooden cross in the left.
   const bx=armEnd+.034,by=.850,bz=.063;
   prism(bx,by,bz,.140,.196,.035,'#ede5d0',C.cloth,4);
   prism(bx,by,bz+.024,.151,.208,.009,'#604335',C.cloth,4);
   prism(bx,by,bz-.024,.151,.208,.009,'#604335',C.cloth,4);
   prism(bx+.075,by,bz,.014,.208,.057,'#41352c',C.cloth,4);
   prism(bx,by,bz+.030,.080,.003,.004,'#d7c09a',C.cloth,4);
   const cx=-armEnd,cy=.925,cz=.078;
   prism(cx,cy,cz,.024,.227,.023,'#987454',C.cloth,3);
   for(const s of [-1,1])prism(cx+s*.03775,cy+.044,cz,.0515,.024,.023,'#987454',C.cloth,3);
   prism(cx,cy,cz+.013,.007,.217,.004,'#c7a581',C.cloth,3);
   for(const s of [-1,1])prism(cx+s*.03125,cy+.044,cz+.013,.0555,.007,.004,'#c7a581',C.cloth,3);
  }else if(accessory==='book'||accessory==='clipboard'){
   const x=armEnd+.003,book=accessory==='book',y=.806;
   prism(x,y,.04,.046,.258,.174,shade(accent,.65),C.cloth,4);
   prism(x+.026,y,.04,.008,.237,.153,'#ece8d9',C.cloth,4);
   if(book){prism(x+.032,y,.04,.006,.256,.17,accent,C.cloth,4);if(fine)prism(x+.036,y,.042,.005,.052,.11,shade(accent,1.4),C.cloth,4);}
   else{prism(x+.032,y+.098,.04,.008,.025,.079,'#a6b0af',C.metal,4);if(fine)for(let k=0;k<4;k++)prism(x+.031,y+.06-k*.034,.04,.002,.003,.103,'#b5b5af',C.cloth,4);}
  }else if(accessory==='lanyard'){
   line([[-.05,1.412],[-.030,1.3],[0,1.205],[.033,1.30],[.05,1.412]],shade(accent,.70),C.cloth,0,.009);const [x,y,z]=front(0,1.165,.012);prism(x,y,z,.073,.09,.015,'#71818b',C.cloth,0);prism(x,y,z+.01,.06,.073,.004,'#ebece6',C.cloth,0);if(fine)prism(x,y-.01,z+.014,.046,.005,.003,'#91a1a1',C.cloth,0);
  }
 }
 global.SchoolCharacterBody=Object.freeze({build});
})(typeof window==='undefined'?globalThis:window);
