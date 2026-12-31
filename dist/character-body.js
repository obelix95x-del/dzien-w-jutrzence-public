/* Fictional character wardrobe and anatomy. Meshes are generated offline in bind-pose metres.
 * +Z forward; shoulders y=1.37, elbows 1.115, hips .82, knees .49 are the
 * renderer's shared animation pivots. Distinct wardrobes do not depict real people. */
(function(global){'use strict';
 const C={skin:24,metal:26,cloth:27,shoe:28,food:29};
 const clamp=(n,m,M)=>Math.max(m,Math.min(M,n));
 const color=(x,d='#778895')=>typeof x==='string'&&/^#[a-f\d]{6}$/i.test(x)?x:d;
 function shade(c,m){c=color(c);return '#'+[1,3,5].map(i=>clamp(Math.round(parseInt(c.slice(i,i+2),16)*m),0,255).toString(16).padStart(2,'0')).join('');}
 function build(api,profile={},detail=1){
  const level=clamp(Number(detail)||1,.4,1.8),fine=level>=.92,high=level>=1.25;
  const fullerSnack=profile.special==='snacks';
  const width=clamp(Number(profile.build)||1,.84,fullerSnack?1.62:1.38),adult=profile.adult!==false,study=profile.portraitStudy||null,tailor=study?.tailor||1;
  const fullness=clamp((width-1.18)/.20,0,fullerSnack?1.55:1);
  const skin=color(profile.skin,'#cf9e82'),shirt=color(profile.shirt,'#e1e4dc'),jacket=color(profile.jacket,'#657c88'),pants=color(profile.pants,'#454e5e'),shoes=color(profile.shoes,'#444a4d'),accent=color(profile.accent,'#d7c6a9');
  const outfit=profile.outfit||'shirt',accessory=profile.accessory||'none',formal=!!(profile.formalTie&&outfit==='blazer'),fitted=!!study||formal;
  const snack=['snack-chips','snack-burger','snack-fries'].includes(accessory);
  const open=outfit==='blazer'||outfit==='cardigan',hood=outfit==='hoodie',sport=outfit==='sports',knit=outfit==='sweater'||hood,short=outfit==='polo'||outfit==='tee',hasJacket=open||knit||sport;
  const outer=hasJacket?jacket:shirt;
  const fit=(key)=>clamp(Number(profile[key])||1,.90,1.10);
  const shoulderFit=fit('shoulderRatio'),waistFit=fit('waistRatio'),hipFit=fit('hipRatio');
  const dress=outfit==='blazer'||(adult&&outfit==='cardigan'),trainer=sport||hood||!adult;
  const seam=color(profile.seam,shade(outer,.79)),lining=color(profile.lining,shade(outer,1.08));
  // A relaxed asymmetric bind pose, shared by every LOD. Sleeves, hands and
  // carried props use the same deformation as their arm; no orphan book or
  // hard seam at the wrist. Bone labels and the original walk pivots survive.
  const favored=(profile.seed&1)?1:-1, carries=accessory==='book'||accessory==='clipboard';
  const stanceDepth=favored*(sport?.125:.083);
  const armPose=[null,null,null,...[-1,1].map(side=>{
   const supporting=carries&&side===1,theta=supporting?.99:side===favored?(sport?.63:.53):.23;
   const inward=supporting?.27:side===favored?.18:.08,forward=Math.sin(theta);
   return {side,spread:side*(supporting?.058:.105),back:supporting?-.05:-.088,
    inward:-side*inward,forward,lift:1-Math.sqrt(Math.max(.12,1-forward*forward-inward*inward))};
  })];
  // The wrist attachment carries rigid books and clipboards without the
  // arm's soft skin/shear. Same bone still animates arm and book.
  let rigidGrip=null;
  function poseAt(pos,bone){
   const [x,y,z]=pos;let dx=0,dy=0,dz=0,dxdY=0,dydY=1,dzdY=0;
   if(bone>=3){
    const pose=armPose[bone],upper=Math.max(0,1.37-y),blend=clamp((1.155-y)/.08,0,1);
    const bend=y<1.075?1.115-y:.04*blend*blend;
    dx=upper*pose.spread+bend*pose.inward;dy=bend*pose.lift;dz=upper*pose.back+bend*pose.forward;
    dxdY=(upper?-pose.spread:0)-blend*pose.inward;dydY=1-blend*pose.lift;dzdY=(upper?-pose.back:0)-blend*pose.forward;
   }else{
    const side=bone===1?-1:1,fall=Math.max(0,.82-y);
    const out=side*(side===favored?.075:.03),step=side*stanceDepth;
    dx=fall*out;dz=fall*step;if(fall){dxdY=-out;dzdY=-step;}
   }
   return {p:[x+dx,y+dy,z+dz],column:[dxdY,dydY,dzdY]};
  }
  function gripAt(anchor,bone){
   const {p,column}=poseAt(anchor,bone),Y=norm(...column),X=norm(Y[1],-Y[0],0);
   const Z=[X[1]*Y[2]-X[2]*Y[1],X[2]*Y[0]-X[0]*Y[2],X[0]*Y[1]-X[1]*Y[0]];
   const rotate=v=>p.map((_,i)=>X[i]*v[0]+Y[i]*v[1]+Z[i]*v[2]);
   return {point:v=>rotate(v.map((q,i)=>q-anchor[i])).map((q,i)=>q+p[i]),normal:rotate};
  }
  function put(pos,normal,hex,kind,ao,bone){
   if(!bone||(snack&&bone===4)){api.put(pos,normal,hex,kind,ao,bone);return;}
   if(rigidGrip&&bone===4){api.put(rigidGrip.point(pos),rigidGrip.normal(normal),hex,kind,ao,bone);return;}
   const {p,column:[dxdY,dydY,dzdY]}=poseAt(pos,bone),[nx,ny,nz]=normal;
   api.put(p,norm(nx,(ny-dxdY*nx-dzdY*nz)/dydY,nz),hex,kind,ao,bone);
  }
  // Small, quantised dye variation represents broad changes in fibre direction,
  // not dirt or hard-edged painted shadows. It is constant across frames.
  const fabric=profile.fabric||({blazer:'twill',cardigan:'rib-knit',sweater:'jersey',shirt:'oxford',polo:'pique',hoodie:'brushed-cotton',sports:'softshell'}[outfit]||'oxford');
  const swatches=new Map();
  function tone(base,step){const key=base+':'+step;if(!swatches.has(key))swatches.set(key,shade(base,1+step*.009));return swatches.get(key);}
  const signedPow=(a,q)=>Math.sign(a)*Math.pow(Math.abs(a),q);
  function bilinearNormal(b,t,u,d){const a=t.map((v,k)=>v-b[k]),c=d.map((v,k)=>v-u[k]);return norm(a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]);}
  const seg=(n)=>Math.max(7,Math.min(23,Math.round(n*level)));
  function norm(x,y,z){const l=Math.hypot(x,y,z)||1;return[x/l,y/l,z/l];}
  // Rows: [height,x-radius,z-radius,relative center-x,relative center-z].
  // Normals use neighboring ring derivatives, preserving smooth seams between rings.
  function tube(x,z,rows,hex,kind,bone=0,n=12,cap=true,shape=null){n=shape?.count||seg(n);const rings=[];const N=rows.length;
   // Optional tailored ring shape: [5] diagonal hem slope, [6] cross-fold,
   // [7] fabric wave around the circumference. Ring normals are central
   // differences over the final surface, so even shallow folds catch light.
   const q=shape?.q||1;
   for(let j=0;j<N;j++){const r=rows[j],ring=[];
    for(let i=0;i<n;i++){const a=shape?.angle?shape.angle(i,r):i*2*Math.PI/n,s=Math.sin(a),c=Math.cos(a),warp=(r[7]||0)*(Math.cos(3*a+.48)+.48*Math.sin(2*a-1.1));
     const p=[x+(r[3]||0)+(r[1]+warp)*signedPow(s,q),r[0]+(r[5]||0)*s+(r[6]||0)*Math.sin(2*a+.35)+(r[8]||0)*c+(r[9]||0)*c*c,z+(r[4]||0)+(r[2]+warp)*signedPow(c,q)];
     if(shape?.relief)p[2]+=shape.relief(i,r);
     // Modulate only the outer textile: the existing skin geometry and pigments
     // are untouched; trim and accessories retain their defined swatches.
     let col=hex,ao=.98;
     if(fine&&shape?.fabric&&kind===C.cloth){
      const texture=shape.fabric,angle=Math.cos(2*a+.15);
      const rib=texture==='rib-knit'||texture==='jersey';
      const warp=rib?Math.sin(a*4+.4)*.85:Math.cos(a*2-.5+r[0]*2.1)*.7;
      const folds=Math.sin(r[0]*13+a*3.1)*.9+Math.cos(r[0]*23-a*2.7)*.4;
      const textile=texture==='softshell'?.55:texture==='twill'?.72:1;
      col=tone(hex,clamp(Math.round(textile*(1.15*angle+warp+folds)),-3,3));
      ao=clamp(.98-(r[6]?Math.max(0,Math.sin(2*a+.35)*r[6]*3):0),.94,.98);
     }
     ring.push({p,n:null,col,ao});}rings.push(ring);}
   for(let j=0;j<N;j++)for(let i=0;i<n;i++){const p=rings[j][i],lo=rings[Math.max(0,j-1)][i],hi=rings[Math.min(N-1,j+1)][i];
    p.n=bilinearNormal(rings[j][(i+n-1)%n].p,rings[j][(i+1)%n].p,lo.p,hi.p);}
   function v(e,ao=.98,material=null){put(e.p,e.n,material||e.col,kind,Math.min(e.ao,ao),bone);}
   for(let j=1;j<N;j++)for(let i=0;i<n;i++){const k=(i+1)%n;const quad=[rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i]];const material=shape?.faceColor?shape.faceColor(i,rows[j-1],rows[j]):null;for(let t of [0,1,2,0,2,3])v(quad[t],j===1?.92:.98,material);}
   const capColour=cap?shade(hex,.94):hex;
   // Fit seams to the actual sampled surface (even at differing LODs).
   // The strip follows one ring edge exactly on each side so every stitch
   // remains within the same garment bone and never floats over an elbow.
   function seamStrip(row,left,right,pigment,offset=.0012){
    // Work in the narrow interval of ONE ring cell. Split at the original
    // triangle diagonal u=v: a bilinear quad here would cut through a fold.
    const cell=Math.floor(left),u0=left-cell,u1=right-cell;
    const i0=(cell%n+n)%n,i1=(i0+1)%n;
    const A=rings[row-1][i0],B=rings[row-1][i1],D=rings[row][i0],E=rings[row][i1];
    const sample=(u,v)=>{
     const q=v<=u?[A,B,E]:[A,D,E],w=v<=u?[1-u,u-v,v]:[1-v,v-u,u];
     const normal=norm(...A.n.map((_,k)=>q.reduce((n,e,j)=>n+e.n[k]*w[j],0)));
     return {p:A.p.map((_,k)=>q.reduce((n,e,j)=>n+e.p[k]*w[j],0)+offset*normal[k]),n:normal};
    };
    const poly=points=>{
     for(let k=1;k+1<points.length;k++){
      const a=points[0],b=points[k],c=points[k+1];
      if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))<1e-8)continue;
      for(const q of [a,b,c]){const e=sample(q[0],q[1]);put(e.p,e.n,pigment,kind,.97,bone);}
     }
    };
    poly([[u0,0],[u1,0],[u1,u1],[u0,u0]]);
    poly([[u0,u0],[u1,u1],[u1,1],[u0,1]]);
   }
   function edgeTrack(turn,from,to,w0,pigment){
    const index=Math.round(turn*n);
    for(let j=from+1;j<=to;j++){
     const rr=rows[j],ra=rows[j-1],len=Math.max(.025,(rr[1]+rr[2]+ra[1]+ra[2])*.25);
     const span=Math.min(.18,w0*n/(2*Math.PI*len));
     // Trouser side-seams straddle the cut; a narrow single-sided stitch
     // on torso and sleeves preserves the same width without a duplicate strip.
     if(bone===1||bone===2)seamStrip(j,index-span,index,pigment,.0014);
     seamStrip(j,index,index+(bone===1||bone===2?span:2*span),pigment,.0014);
    }
   }
   if(fine&&shape?.tracks)for(const t of shape.tracks){
    const [turn,start,end,mult=.92]=t;
    edgeTrack(turn,clamp(start,0,N-2),clamp(end,1,N-1),high?.0021:.0017,shade(hex,mult));
   }
   // The mild colour changes around actual hems and edge stitching are more
   // readable close up than an enormous polygon count of individual threads.
   // Ring cuffs and shoe piping already outline the limbs at every LOD.
   if(high&&shape?.hemBand&&bone===0){
    const [r0,r1]=shape.hemBand,start=clamp(r0,0,N-2),end=clamp(r1,1,N-1);
    const fac=shape.fabric==='rib-knit'||shape.fabric==='brushed-cotton';
    for(let j=start+1;j<=end;j++)for(let i=0;i<n;i+=3){
     seamStrip(j,i+.13,i+(fac?.24:.42),shade(hex,fac?.93:.96),.001);
    }
   }
   if(cap)for(const e of [0,N-1]){const r=rows[e],normal=[0,e===0?-1:1,0],center=[x+(r[3]||0),r[0],z+(r[4]||0)];for(let i=0;i<n;i++){const k=(i+1)%n;for(let p of e===0?[center,rings[e][k].p,rings[e][i].p]:[center,rings[e][i].p,rings[e][k].p])put(p,normal,capColour,kind,.94,bone);}}
   return rings;
  }
  function oval(x,y,z,rx,ry,rz,c,kind,bone=0,n=10){tube(x,z,[[y-ry,.001,.001],[y-ry*.68,rx*.74,rz*.74],[y,rx,rz],[y+ry*.68,rx*.74,rz*.74],[y+ry,.001,.001]],c,kind,bone,n);}
  function face(p,col,kind=C.cloth,bone=0,ao=.97){const a=p[0],b=p[1],c=p[2],u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);const normal=norm(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);for(const x of p)put(x,normal,col,kind,ao,bone);}
  function quad(a,b,c,d,col,kind=C.cloth,bone=0){face([a,b,c],col,kind,bone);face([a,c,d],col,kind,bone);}
  function prism(x,y,z,w,h,d,c,kind=C.cloth,bone=0){const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,k=z-d/2,f=z+d/2;
   const P=[[l,b,k],[r,b,k],[r,t,k],[l,t,k],[l,b,f],[r,b,f],[r,t,f],[l,t,f]];for(let q of [[4,5,6,7],[1,0,3,2],[0,4,7,3],[5,1,2,6],[3,7,6,2],[0,1,5,4]])quad(...q.map(i=>P[i]),c,kind,bone);}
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
    for(let side of [-1,1]){let A=rim(a,side),D=rim(d,side);let a1=[A[0],a.bottom,A[2]],d1=[D[0],d.bottom,D[2]],f=[a1,d1,D,A];if(side>0)f.reverse();quad(...f,sole,C.shoe,b);
     if(fine){
      const T=(P,Q,t)=>P.map((v,i)=>v+(Q[i]-v)*t+(i===0?side*.0006:0));
      const q=[T(a1,A,.68),T(d1,D,.68),T(d1,D,.78),T(a1,A,.78)];
      if(side>0)q.reverse();quad(...q,shade(sole,.82),C.shoe,b);
     }}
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
  const hipRows=[[.758,.159*width*hipFit,.101,0,-.008,0,0,0,0,.048],[.829,.181*width*hipFit,.121,0,-.008],[.872,.184*width*hipFit,.119],[.907,.174*width*hipFit,.11]];
  if(fullness>0)for(let i=1;i<hipRows.length;i++)hipRows[i][2]*=1+[0,.19,.21,.20][i]*fullness;
  tube(0,0,hipRows,pants,C.cloth,0,14,true,{q:.92});
  for(const s of [-1,1]){const b=s<0?1:2;const strideX=ankle-hipX,loose=sport?1.07:dress?.955:1.;const leg=(r)=>r*width*loose;
   tube(s*hipX,-.006,[[.103,leg(.050),.057,s*strideX,-.001,s*.005,.004],[.133,leg(.056),.06,s*strideX,-.005,-s*.008,.005,.002],[.157,leg(.05),.057,s*strideX,-.007,s*.008,.003],[.200,leg(.050),.057,s*strideX,-.014],[.31,leg(.061),.073,s*.004,-.023],[.385,leg(.066),.080,s*.004,-.021],[.455,leg(.059),.063,-s*.002,-.009],[.484,leg(.064),.069,-s*.003,.001,-s*.010,.006,.003],[.507,leg(.062),.075,-s*.004,.004,s*.009,-.007],[.545,leg(.067),.078,-s*.004,0],[.64,leg(.076),.092,0,-.006],[.77,leg(.087),.107,0,-.013],[.851,leg(.087),.102,0,-.013]],pants,C.cloth,b,12,true,{q:trainer?.96:.92,fabric:'twill',
     tracks:[[s<0?.75:.25,1,11,.88],[s<0?.25:.75,2,11,.95]],hemBand:[0,1]});
   shoe(s,b,s*ankle);
   if(sport){for(let k=0;k<2;k++){const a=s*(hipX+leg(.075)),dx=s*.0035*k;quad([a+dx,.61,.006],[a+dx,.70,.006],[a+dx,.70,.015],[a+dx,.61,.015],accent,C.cloth,b);}}
  }
  // Distinct shoulder/waist/hip ratios and garment-specific ease contribute
  // to the silhouette even in the far LOD (not just palette swaps).
  const w=(r)=>r*width, roomy=hood?1.05:outfit==='blazer'?1.025:1,shoulder=(adult?.200:.188)*shoulderFit*tailor,hem=outfit==='blazer'?.786:outfit==='shirt'?.823:.83;
  const torsoRows=[[hem,w(.176)*hipFit,.114,0,-.012,0,0,.0013],[hem+.037,w(.191)*hipFit,.127,0,-.008,0,0,.002],[.908,w(.187)*hipFit,.128,0,-.007],[.985,w(.166)*waistFit*roomy,.116*roomy,0,-.008],[1.078,w(.165)*waistFit*roomy,.116*roomy,0,-.005],[1.174,w(.187)*roomy,.134,0,-.002],[1.253,w(shoulder*.99),.137,0,.001],[1.319,w(shoulder*1.022),.119,0,-.002],[1.36,w(shoulder*.98),.10,0,-.008],[1.389,w(shoulder*.84),.088,0,-.008],[1.412,w(shoulder*.64),.077,0,-.004],[1.433,w(.072),.07,0,.002]];
  // Incoming fuller build: localized volume along waist, hips and lower
  // chest; the upper neck/head retain their own anatomical proportions.
  // The condition leaves every existing <=1.18 build bit-exact.
  if(fullness>0)for(const row of torsoRows){const y=row[0],mid=Math.exp(-Math.pow((y-1.005)/.185,2));row[1]*=1+.22*fullness*mid;row[2]*=1+.38*fullness*mid;row[4]+=.025*fullness*mid;if(fullerSnack){row[1]*=.91+.13*mid;row[2]*=1+.11*mid;}}
  const tq=outfit==='blazer'?.84:hood?.93:.89;
  // Cut the blouse and lapels directly from a continuous torso surface.
  // Ring columns follow the actual material boundaries at every height;
  // no stacked white planes can clip through the jacket or neck.
  // For a fuller closed garment, the hem band belongs to the actual
  // fuller surface. Reusing the narrow overlay would bury or detach it;
  // preserve a connected material band instead of deleting wardrobe detail.
  let tailored=fullness>0&&(knit||sport)?{q:tq,faceColor:(i,a,b)=>b[0]<=hem+.037+1e-8?shade(outer,.87):a[0]<=hem+.037+1e-8?outer:null}:{q:tq};
  if(fitted&&open){
   function insert(y){let j=1;while(torsoRows[j][0]<y)j++;const a=torsoRows[j-1],b=torsoRows[j],t=(y-a[0])/(b[0]-a[0]);
    if(Math.abs(y-a[0])<1e-8||Math.abs(y-b[0])<1e-8)return;
    const r=Array.from({length:Math.max(a.length,b.length)},(_,i)=>i===0?y:(a[i]||0)*(1-t)+(b[i]||0)*t);
    torsoRows.splice(j,0,r);
   }
   for(const y of [.87,1.15,1.28,1.405])insert(y);
   if(formal)for(const y of [1.042,1.085,1.346,1.391])insert(y);
   const count=Math.max(formal?16:12,seg(high?22:18)),central=formal||high?4:2,lapCount=2,remaining=count-central-lapCount*2;
   const tie=color(profile.formalTie,'#71303e');
   function tieWidth(y){
    if(y<1.042||y>1.391)return .003;
    if(y<1.085)return .003+.028*(y-1.042)/.043;
    if(y<1.346)return .031-.017*(y-1.085)/.261;
    return .014+.009*(y-1.346)/.045;
   }
   function widths(y){const panel=(y<1.15?.033:y<1.35?.033+(y-1.15)*.17:.067-(y-1.35)*.19)+(formal&&y>=1.042&&y<=1.195?.010:0);
    const lapel=y<1.15?panel+.006:y<1.30?panel+(y-1.15)*.33+.006:.124-(y-1.30)*.36;
    return [panel,Math.max(panel+.006,lapel)];
   }
   function angle(i,r){const [p,l]=widths(r[0]),rx=r[1],a=Math.asin(Math.pow(clamp(w(p)/rx,.024,.77),1/tq)),b=Math.asin(Math.pow(clamp(w(l)/rx,.04,.94),1/tq));
    let k=i;
    if(k<lapCount)return -b+(b-a)*k/lapCount;k-=lapCount;
    if(k<central){
     if(formal){const t=Math.asin(Math.pow(clamp(w(tieWidth(r[0]))/rx,.008,.65),1/tq));return [-a,-Math.min(t,a*.84),0,Math.min(t,a*.84)][k];}
     return -a+2*a*k/central;
    }k-=central;
    if(k<lapCount)return a+(b-a)*k/lapCount;k-=lapCount;
    return b+(2*Math.PI-2*b)*k/remaining;
   }
   function faceColor(i,a,b){const y=(a[0]+b[0])*.5;
    // Formal necktie is an actual connected fabric band, including knot
    // and tapered tip. No projected plane or detached front accessory.
    if(formal&&y>1.042&&y<1.391&&(i===lapCount+1||i===lapCount+2))return y>1.346?shade(tie,.83):y<1.085?shade(tie,.96):tie;
    if(i>=lapCount&&i<lapCount+central&&y>.87&&y<1.425)return shade(shirt,.98);
    if((i<lapCount||(i>=lapCount+central&&i<lapCount*2+central))&&y>1.15&&y<1.405)return shade(jacket,outfit==='blazer'?.86:.91);
    return null; // surrounding cloth keeps its per-vertex woven dye
   }
   tailored={q:tq,count,angle,faceColor};
   if(formal)tailored.relief=(i,r)=>{
    const y=r[0];if(i!==lapCount+2||y<1.042||y>1.391)return 0;
    return .008*Math.min(1,(y-1.042)/.038,(1.391-y)/.028);
   };
  }
  Object.assign(tailored,{fabric,tracks:[[.25,1,7,.93],[.75,1,7,.93]],hemBand:knit?[0,1]:null});
  const torsoMesh=tube(0,0,torsoRows,outer,C.cloth,0,high?22:18,true,tailored);
  // Neck taper and forward throat curvature, with head rather than broad
  // torso scale determining the jaw join. Taper ends beneath the skull.
  const neck=clamp(Number(profile.neckRatio)||1,.81,1.12),headW=clamp(Number(profile.headWidth)||1,.86,1.15),NW=neck*headW;
  tube(0,-.013,[[1.400,.072*(fullerSnack?Math.min(width,1.23):width),.060],[1.426,.060*NW,.056],[1.448,.046*NW,.053],[1.470,.044*NW,.049],[1.493,.047*NW,.055,0,.002],[1.508,.046*NW,.053,0,.007]],skin,C.skin,0,14);
  // Conform front details to the torso curvature instead of floating rectangles.
  function front(x,y,off=.003){let i=1;while(i<torsoRows.length-1&&torsoRows[i][0]<y)i++;let a=torsoRows[i-1],b=torsoRows[i],t=clamp((y-a[0])/(b[0]-a[0]),0,1),rx=a[1]+(b[1]-a[1])*t,rz=a[2]+(b[2]-a[2])*t,center=(a[4]||0)+((b[4]||0)-(a[4]||0))*t;
   if(fitted){
    // Find the topmost actual triangle in the same authored mesh, not a
    // continuous approximate ellipse. Clip decorations to the upper torso
    // rather than extending beyond its narrowing collar/shoulder edge.
    const lo=torsoMesh[i-1],hi=torsoMesh[i],n=lo.length,py=clamp(y,a[0],b[0]);
    x=clamp(x,-rx*.94,rx*.94);
    let z=-Infinity;
    function project(A,B,C){
     const u=B[0]-A[0],v=B[1]-A[1],w=C[0]-A[0],q=C[1]-A[1],det=u*q-v*w;
     if(Math.abs(det)<1e-10)return;
     const j=((x-A[0])*q-(py-A[1])*w)/det,k=(u*(py-A[1])-v*(x-A[0]))/det;
     if(j>=-1e-6&&k>=-1e-6&&j+k<=1.000001)z=Math.max(z,A[2]+j*(B[2]-A[2])+k*(C[2]-A[2]));
    }
    for(let k=0;k<n;k++){const next=(k+1)%n,A=lo[k].p,B=lo[next].p,C=hi[next].p,D=hi[k].p;project(A,B,C);project(A,C,D);}
    if(Number.isFinite(z))return [x,y,z+off];
   }
   return [x,y,center+rz*Math.pow(Math.max(.008,1-Math.pow(Math.abs(x/rx),2/tq)),tq/2)+off];}
  function line(points,col,kind,bone=0,r=.004){let last=null;for(let i=0;i<points.length-1;i++){const A=points[i],B=points[i+1],dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy)||1,ox=-dy/l*r*.50,oy=dx/l*r*.50,steps=Math.max(1,Math.ceil(l/.024));for(let j=0;j<=steps;j++){let t=j/steps,x=A[0]+t*dx,y=A[1]+t*dy,edge=[front(w(x-ox),y-oy,.004),front(w(x+ox),y+oy,.004)];if(j&&last){let vs=[last[0],edge[0],edge[1],last[1]];if(dx*oy-dy*ox<0)vs.reverse();quad(...vs,col,kind,bone);}last=edge;}}}
  function frontTri(a,b,c,col,off=.004){
   // Subdivide lapels and shirt panels to follow the curved cloth surface. Flat
   // triangles spanning the breast would otherwise disappear inside the jacket.
   const n=Math.max(2,Math.ceil(Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(c[0]-a[0],c[1]-a[1]),Math.hypot(c[0]-b[0],c[1]-b[1]))/((high?.035:fine?.043:.052))));
   const reverse=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0;
   function at(i,j){const u=i/n,v=j/n;return front(w(a[0]+u*(b[0]-a[0])+v*(c[0]-a[0])),a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]),Math.max(fitted?.0105:.009,off+.004));}
   for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){const p=[at(i,j),at(i+1,j),at(i,j+1)];face(reverse?p.reverse():p,col);if(i+j<n-1){const q=[at(i+1,j),at(i+1,j+1),at(i,j+1)];face(reverse?q.reverse():q,col);}}
  }
  function frontQuad(a,b,c,d,col,off=.004){frontTri(a,b,c,col,off);frontTri(a,c,d,col,off);}
  if(open){
   // Visible blouse/shirt, cut edge, lapels and lower pockets.
   if(fitted){
    // A small neckline fold, inside the actual material panel and anchored
    // on its continuous mesh. It does not extend onto the shoulder.
    for(const s of [-1,1]){if(formal)frontTri([s*.051,1.405],[s*.061,1.363],[s*.028,1.350],shade(shirt,1.045),.009);else frontTri([s*.041,1.405],[s*.049,1.364],[s*.012,1.347],shade(shirt,1.045),.009);}
   }else for(let yy of [.87,.97,1.07,1.17,1.27,1.37]){const y2=Math.min(1.425,yy+.10),x1=yy<1.17?.032:.048+(yy-1.17)*.20,x2=y2<1.17?.032:.048+(y2-1.17)*.20;frontQuad([-x1,yy],[x1,yy],[x2,y2],[-x2,y2],shirt);}
   for(let s of [-1,1]){const lap=shade(jacket,outfit==='blazer'?.87:.91);
    if(!fitted){
     frontTri([s*.055,1.424],[s*.131,1.37],[s*.088,1.28],lap,.012);frontTri([s*.055,1.424],[s*.088,1.28],[s*.036,1.15],lap,.012);
    }
    if(fine){line([[s*.04,.875],[s*.04,1.11],[s*.036,1.15]],shade(jacket,.76),C.cloth,0,.005);line([[s*.084,.95],[s*.142,.95]],shade(jacket,.78),C.cloth,0,.009);}
   }
   if(fine)for(const y of (formal?[.91,1.005]:[.91,1.005,1.102])){let [x,yy,z]=front(w(.018),y,.020);oval(x,yy,z,.007,.007,.003,shade(accent,.70),C.metal,0,7);}
  }else if(knit||sport){
   if(hood){if(study)line([[-.068,1.416],[0,1.374],[.068,1.416]],shade(outer,.78),C.cloth,0,.006);tube(0,-.063,[[1.31,w(.104),.075],[1.35,w(.118),.086],[1.415,w(.093),.075]],shade(jacket,.87),C.cloth,0,14);if(fine){line([[-.055,1.414],[-.029,1.35],[-.022,1.255]],accent,C.cloth,0,.004);line([[.055,1.414],[.031,1.35],[.026,1.244]],accent,C.cloth,0,.004);}}
   else if(knit){frontTri([-.058,1.425],[.058,1.425],[0,1.34],shirt,.006);line([[-.064,1.423],[0,1.331],[.064,1.423]],shade(jacket,.83),C.cloth,0,.011);}
   if(sport){line([[0,.86],[0,1.421]],shade(accent,.8),C.cloth,0,.006);if(fine){line([[-.017,.86],[-.017,1.421]],shade(jacket,.72),C.cloth,0,.003);}}
   if(fullness===0)tube(0,0,[[hem+.003,w(.178)*hipFit,.116,0,-.012],[hem+.024,w(.19)*hipFit,.126,0,-.009],[hem+.035,w(.191)*hipFit,.129,0,-.008]],shade(outer,.87),C.cloth,0,16,false,{q:tq});
   if(hood){const c=shade(outer,.952);frontQuad([-.108,.913],[.108,.913],[.108,.965],[-.108,.965],c,.008);frontQuad([-.108,.964],[.108,.964],[.057,1.055],[-.057,1.055],c,.008);for(const s of [-1,1])line([[s*.106,.965],[s*.058,1.054]],seam,C.cloth,0,.005);}
   if(sport){for(const s of [-1,1])line([[s*.07,1.421],[s*.116,1.35],[s*.164,1.293],[s*.186,1.26]],lining,C.cloth,0,.006);}
  }else{
   // Shirt or polo collar and placket. Unbuttoned neckline reveals a small neutral inset.
   for(const s of [-1,1])frontTri([s*.06,1.42],[s*.093,1.366],[s*.014,1.345],shade(shirt,1.1),.012);
   if(outfit==='polo'){line([[0,1.35],[0,1.245]],shade(shirt,.85),C.cloth,0,.012);}
   else if(outfit==='shirt'){line([[0,.87],[0,1.35]],shade(shirt,.9),C.cloth,0,.005);}
   if(fine&&outfit!=='tee')for(let j=0;j<(outfit==='polo'?2:5);j++){const y=1.315-j*.083,[x,yy,z]=front(0,y,.009);oval(x,yy,z,.006,.006,.003,shade(accent,.76),C.metal,0,7);}
   if(fine&&outfit==='shirt'){frontQuad([-.156,1.185],[-.084,1.185],[-.084,1.245],[-.156,1.245],shade(shirt,.96),.009);line([[-.154,1.244],[-.084,1.244]],shade(shirt,.83),C.cloth,0,.004);}
  }
  // A small original wardrobe vocabulary that reads at game distance. The
  // art follows the curved chest, rather than a flat logo floating in front.
  if(hood){
   // Screen-printed rising sun and staggered horizon, no bitmap or lettering.
   const sand='#efd3a0',ink=shade(accent,.70),cx=-.009,cy=1.145;
   for(let j=0;j<8;j++){
    const a=j*Math.PI/8,b=(j+1)*Math.PI/8;
    const A=front(w(cx),cy,.005),B=front(w(cx+.052*Math.cos(a)),cy+.053*Math.sin(a),.007),D=front(w(cx+.052*Math.cos(b)),cy+.053*Math.sin(b),.007);
    face([A,B,D],sand);
   }
   line([[-.082,1.133],[.072,1.133]],ink,C.cloth,0,.009);
   line([[-.057,1.117],[.047,1.117]],sand,C.cloth,0,.005);
  }else if(outfit==='sweater'){
   // Jacquard diamonds: wider than a stitch so the rhythm survives a low LOD.
   for(let i=-2;i<=2;i++){
    const x=i*.042,y=1.215,h=.018;
    frontQuad([x-h,y],[x,y+h],[x+h,y],[x,y-h],i%2===0?lining:accent,.003);
   }
   line([[-.117,1.183],[.117,1.183]],lining,C.cloth,0,.005);
  }else if(outfit==='sports'){
   for(let j=0;j<2;j++)line([[.056,1.268-j*.018],[.082,1.289-j*.018],[.112,1.286-j*.018]],lining,C.cloth,0,.008);
  }else if(outfit==='blazer'){
   frontTri([.084,1.225],[.126,1.248],[.144,1.225],lining,.007);
   line([[.077,1.220],[.149,1.220]],seam,C.cloth,0,.008);
  }
  // The collar sits against the throat, with a higher back than front.
  // Shallow relief (rather than painted black creases) lets folds change when
  // viewed from the side. The large triangles deliberately taper to nothing.
  if(!open){const rib=hood?.008:.004;tube(0,.002,[[1.423,w(.091),.078,0,0,0,0,0,-rib],[1.432,w(.078),.074,0,0,0,0,0,-rib],[1.44,w(.066),.0645,0,0,0,0,0,-rib]],shade(outer,.88),C.cloth,0,15,false,{q:.96});}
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
  const armX=w(.179)*shoulderFit*tailor*(fullerSnack?.94:1),armEnd=w(.249)*Math.sqrt(shoulderFit);
  for(const s of [-1,1]){const b=s<0?3:4,offset=s*(armEnd-armX),broad=(r)=>r*Math.sqrt(width),carrying=(accessory==='book'||accessory==='clipboard'||snack)&&s>0;
   const wx=s*armEnd,wz=.022+(carrying?.017:0), sleeveMat=short?shirt:outer;
   const row=(h,r,d,fx,z,fold=0,crimp=0)=>{const a=1-(1-tailor)*clamp((h-1.12)/.24,0,1);return[h,broad(r)*a,d*a,offset*fx,z,fold*s,crimp,.0011*Math.abs(fold*80)];};
   const armRows=[row(.904,.025,.030,1,wz),row(.94,.031,.034,.985,wz-.003),row(.981,.034,.039,.965,wz-.005),row(1.038,.047,.05,.86,wz-.019),row(1.081,.049,.048,.8,-.012),row(1.112,.043,.05,.74,-.023),row(1.14,.051,.056,.69,-.021),row(1.22,.058,.068,.51,-.015),row(1.312,.067,.067,.28,-.011),row(1.351,.061,.061,.07,-.009),row(1.382,.044,.052,-.15,-.005),row(1.398,.023,.032,-.34,-.004)];
   if(short){tube(s*armX,0,armRows,skin,C.skin,b,12,true,{q:.98});}
   const sleeve=[row(.926,.034,.041,.986,wz-.002,.002),row(.946,.038,.045,.969,wz-.003,.004),row(.961,.036,.043,.962,wz-.007,-.001),row(1.018,.046,.054,.89,wz-.019,-.002),row(1.076,.05,.051,.79,-.014,-.003),row(1.106,.054,.055,.746,-.021,.008,.008),row(1.122,.05,.053,.73,-.022,-.005,.004),row(1.158,.055,.06,.65,-.020),row(1.205,.061,.066,.55,-.015),row(1.253,.064,.071,.445,-.012),row(1.315,.071,.072,.272,-.008),row(1.354,.065,.067,.075,-.009),row(1.381,.049,.054,-.15,-.005),row(1.397,.03,.037,-.32,-.005),row(1.40,.015,.022,-.42,-.004)];
   const sleeveRows=short?sleeve.slice(8):sleeve;
   tube(s*armX,0,sleeveRows,sleeveMat,C.cloth,b,12,true,{q:open?.91:.94,fabric,tracks:[[.5,0,sleeveRows.length-4,.93]]});
   if(!short){tube(wx,wz,[[.916,broad(.032),.037],[.928,broad(.037),.042,-offset*.02,-.002],[.949,broad(.0395),.046,-offset*.032,-.003]],shade(outer,knit?.87:.925),C.cloth,b,10,false,{q:.91,fabric,hemBand:knit?[0,2]:null});}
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
  if(fullerSnack&&accessory==='snacks'){
   // Compact illustrated snack props. They follow the ordinary wrist bones;
   // the renderer blends one arm gently toward the mouth in a looping bite.
   const bagX=-armEnd,bagY=.858,bagZ=.108,chipGold='#f2cf66';
   prism(bagX,bagY,bagZ,.126,.184,.073,'#e1a33f',C.food,3);
   prism(bagX,bagY+.088,bagZ,.133,.018,.079,'#b45f32',C.food,3);
   prism(bagX,bagY-.085,bagZ,.133,.018,.079,'#b45f32',C.food,3);
   // Printed details lie on the front panel; no invisible box backs or
   // nested ellipsoids. Budget stays under 30k vertices including the bag.
   const print=(x,y,z,rx,ry,c,b)=>quad([x-rx,y-ry,z],[x+rx,y-ry,z],[x+rx,y+ry,z],[x-rx,y+ry,z],c,C.food,b);
   print(bagX,bagY+.002,bagZ+.037,.056,.042,'#faf0ce',3);
   quad([bagX-.028,bagY+.008,bagZ+.038],[bagX-.007,bagY-.011,bagZ+.038],[bagX+.030,bagY+.003,bagZ+.038],[bagX+.006,bagY+.024,bagZ+.038],chipGold,C.food,3);
   for(let j=0;j<3;j++)print(bagX+(j-1)*.025,bagY-.052,bagZ+.037,.008,.003,'#97602d',3);
   // One closed, layered bun mesh instead of four overlapping spheres.
   const x=armEnd,y=.845,z=.101, layers=['#c98741','#74452c','#6fa743','#edc955','#d7a35b','#d7a35b'];
   const rings=[[-.044,.050,.047],[-.021,.067,.064],[-.005,.071,.068],[.003,.073,.069],[.010,.069,.066],[.027,.066,.062],[.054,.031,.029]];
   tube(x,z,rings.map(([dy,rx,rz])=>[y+dy,rx,rz]),layers[5],C.food,4,8,true,{count:8,faceColor:(_,a)=>layers[rings.findIndex(r=>y+r[0]===a[0])]});
   for(const [dx,dz] of [[-.012,-.009],[.008,-.012],[.009,.013]])face([[x+dx-.004,y+.0544,z+dz],[x+dx,y+.0544,z+dz+.004],[x+dx+.005,y+.0544,z+dz]],'#f3dbac',C.food,4);
   // Fries packet sits alongside the chips in the other hand.
   const fx=bagX+.077,fz=bagZ-.035,fy=bagY-.009;
   prism(fx,fy,fz,.062,.105,.055,'#b84c47',C.food,3);
   print(fx,fy-.015,fz+.028,.021,.022,'#f3e1b5',3);
   for(let j=0;j<3;j++)prism(fx+(j-1)*.018,fy+.068+(j%2)*.012,fz,.012,.072,.013,chipGold,C.food,3);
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
  if(snack){
   // An everyday, unbranded snack prop for any fictional avatar. It is
   // integral to the existing right-hand rig, not a second animated object.
   // Shared grip: the right wrist's centre is at (armEnd,.88,.039).
   const x=armEnd-.035,z=.065,yGrip=.84,K=C.food,B=4;
   // The opening points towards the wrist's forward/hand direction in bind
   // pose. Raising or lowering the arm keeps it upright enough to read as
   // a held snack rather than swinging an upside-down carton past the face.
   const transmit=put,tilt=1.9,cTilt=Math.cos(tilt),sTilt=Math.sin(tilt);
   put=(p,n,c,k,ao,b)=>{
    const y=p[1]-yGrip,dp=p[2]-z;
    transmit([p[0],yGrip+cTilt*y-sTilt*dp,z+sTilt*y+cTilt*dp],
      [n[0],cTilt*n[1]-sTilt*n[2],sTilt*n[1]+cTilt*n[2]],c,k,ao,b);
   };
   if(accessory==='snack-chips'){
    // Open foil pouch: broad front/back faces, folded corners, crimped base
    // and a narrow, dark opening with a few crisps peeking over the edge.
    const film='#427882',edge='#8fb7af',paper='#f2d89b';
    tube(x,z,[[.771,.027,.014],[.777,.034,.02],[.792,.038,.024],[.844,.039,.030],
      [.882,.036,.025],[.903,.031,.013]],film,K,B,10,false,{q:.59});
    tube(x,z,[[.77,.028,.015],[.775,.035,.020],[.782,.0355,.022]],edge,K,B,9,false,{q:.58});
    tube(x,z,[[.893,.034,.018],[.901,.032,.015],[.907,.032,.015]],edge,K,B,9,false,{q:.57});
    tube(x,z,[[.886,.029,.012],[.897,.029,.012]],'#344747',K,B,8,true,{q:.78});
    // A restrained geometric colour field, no brand names or commercial logo.
    quad([x-.026,.807,z+.027],[x+.026,.807,z+.027],[x+.026,.833,z+.030],[x-.026,.833,z+.030],paper,K,B);
    if(fine){
     quad([x-.023,.835,z+.031],[x+.023,.835,z+.031],[x+.023,.841,z+.031],[x-.023,.841,z+.031],'#d0b369',K,B);
     for(const side of [-1,1])quad([x+side*.031,.789,z+.018],[x+side*.035,.840,z+.019],[x+side*.030,.886,z+.014],[x+side*.028,.836,z+.023],edge,K,B);
    }
    const count=fine?3:2;
    for(let i=0;i<count;i++){
     const cx=x+(i-(count-1)/2)*.017,cy=.906+.003*(i%2),cz=z+.004-.007*(i%2),rx=.014,ry=.020+(i%2)*.005;
     oval(cx,cy,cz,rx,ry,.004,i%2?'#cc933a':'#e2af55',K,B,7);
    }
   }else if(accessory==='snack-burger'){
    // The familiar layered sandwich silhouette, with rounded buns rather
    // than uniform discs. Small changes in texture hue show the layers.
    tube(x,z,[[.788,.027,.026],[.792,.040,.039],[.803,.048,.045],[.812,.046,.043]],'#bd803d',K,B,13,true,{q:.98});
    tube(x,z,[[.810,.045,.043],[.815,.047,.045,0,0,0,0,.0013],[.826,.047,.044,0,0,0,0,.0014],[.829,.043,.041]],'#795037',K,B,12,true);
    tube(x,z,[[.829,.047,.045,0,0,.0016,.002,.0017],[.833,.048,.046,0,0,.0018,.0016,.0012],[.838,.043,.041]],'#648645',K,B,13,true);
    // Folded cheese corner; no razor sharp protruding polygons.
    quad([x-.037,.834,z-.034],[x+.034,.837,z-.039],[x+.035,.831,z+.034],[x-.039,.836,z+.037],'#e8b84e',K,B);
    tube(x,z,[[.838,.044,.043],[.846,.051,.048,0,.001],[.858,.047,.046,0,.001],[.871,.032,.031,0,.001],[.876,.010,.009,0,.001]],'#daa15c',K,B,16,true);
    if(fine){
     // Pale sesame-like flecks close to the browned upper surface.
     for(const [a,b,y] of [[-.020,-.016,.867],[-.021,.011,.872],[.003,.022,.874],[.023,.008,.872],[.014,-.017,.874],[-.009,-.009,.877]]){
      const cx=x+a,cz=z+b;quad([cx-.002,y,cz],[cx+.001,y+.0005,cz-.0018],[cx+.003,y+.0005,cz],[cx,y,cz+.0018],'#f0d7a1',K,B);
     }
    }
   }else{
    // An open, unbranded tapered carton. Higher back lip and dark interior
    // leave individual potato pieces visible even at the lowest detail.
    const kraft='#c69c61',inside='#85643e',fold='#ad7d49';
    const bottom=[[x-.024,.775,z-.020],[x+.024,.775,z-.020],[x+.024,.775,z+.020],[x-.024,.775,z+.020]];
    const top=[[x-.035,.866,z-.030],[x+.035,.866,z-.030],[x+.038,.842,z+.030],[x-.038,.842,z+.030]];
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(bottom[j],bottom[i],top[i],top[j],i===0?fold:kraft,K,B);
      const inset=P=>[x+(P[0]-x)*.91,P[1]-.001,z+(P[2]-z)*.90];
      quad(top[j],top[i],inset(top[i]),inset(top[j]),'#e4c38f',K,B);
      quad(inset(bottom[i]),inset(bottom[j]),inset(top[j]),inset(top[i]),inside,K,B);
    }
    quad(...bottom,'#a87d4d',K,B);
    const sticks=fine?9:5;
    for(let i=0;i<sticks;i++){
     const cx=x+(i%3-1)*.017+.003*Math.sin(i*1.7),cz=z+(Math.floor(i/3)-1)*.015,
      y0=.813+(i%2)*.002,y1=.902+.013*Math.sin(i*2.7),dx=.004*Math.sin(i*4.1),dz=.005*Math.cos(i*2.1),
      r=.0044,coal=i%3===0?'#dca044':i%3===1?'#edbd65':'#f0cb78';
     const points=[[cx-r,y0,cz-r],[cx+r,y0,cz-r],[cx+r,y0,cz+r],[cx-r,y0,cz+r]];
     const tips=points.map(v=>[v[0]+dx,y1,v[2]+dz]);
     for(let k=0;k<4;k++){const next=(k+1)%4;quad(points[next],points[k],tips[k],tips[next],k%2?coal:shade(coal,.9),K,B);}
     quad(...tips.slice().reverse(),shade(coal,1.08),K,B);
     quad(...points,shade(coal,.85),K,B);
    }
   }
   put=transmit;
  }else if(accessory==='bag'||(fullerSnack&&accessory==='snacks')){
   // Rounded backpack with a small exterior pocket and shoulder straps.
   tube(0,-.159,[[.92,w(.103),.049],[.96,w(.138),.081],[1.09,w(.153),.09],[1.24,w(.144),.089],[1.307,w(.104),.061]],shade(accent,.84),C.cloth,0,16);
   if(fine){tube(0,-.226,[[.95,w(.079),.022],[1.00,w(.111),.046],[1.10,w(.115),.044],[1.14,w(.093),.027]],shade(accent,.75),C.cloth,0,12);for(const s of [-1,1])line([[s*.128,1.385],[s*.146,1.32],[s*.147,1.25],[s*.131,1.15],[s*.123,1.08],[s*.139,.968]],shade(accent,.77),C.cloth,0,.018);}
  }else if(accessory==='book'||accessory==='clipboard'){
   // Place the top near corner at the grasp rather than passing the hand
   // through the broad cover. The same rigid frame follows the wrist.
   const book=accessory==='book',y=book?.748:.742,x=armEnd+.024,z=.100;
   rigidGrip=gripAt([armEnd+.012,.853,.057],4);
   if(book){
    prism(x,y,z,.030,.216,.162,shade(accent,.72),C.cloth,4);
    prism(x+.018,y,z,.008,.201,.146,'#e8e2d4',C.cloth,4);
    prism(x+.024,y,z,.005,.216,.160,accent,C.cloth,4);
    prism(x+.010,y,z-.074,.029,.212,.018,shade(accent,.55),C.cloth,4);
    if(fine){prism(x+.027,y+.035,z,.003,.042,.098,lining,C.cloth,4);prism(x+.028,y-.002,z,.002,.006,.072,lining,C.cloth,4);}
   }else{
    prism(x,y,z,.020,.235,.174,shade(accent,.72),C.cloth,4);
    prism(x+.012,y,z,.004,.217,.151,'#ece8da',C.cloth,4);
    prism(x+.014,y+.096,z,.008,.025,.079,'#a6b0af',C.metal,4);
    if(fine)for(let k=0;k<4;k++)prism(x+.015,y+.06-k*.034,z,.002,.003,.105,'#b5b5af',C.cloth,4);
   }
   rigidGrip=null;
  }else if(accessory==='lanyard'){
   line([[-.05,1.412],[-.030,1.3],[0,1.205],[.033,1.30],[.05,1.412]],shade(accent,.70),C.cloth,0,.009);const [x,y,z]=front(0,1.165,.012);prism(x,y,z,.073,.09,.015,'#71818b',C.cloth,0);prism(x,y,z+.01,.06,.073,.004,'#ebece6',C.cloth,0);if(fine)prism(x,y-.01,z+.014,.046,.005,.003,'#91a1a1',C.cloth,0);
  }
 }
 global.SchoolCharacterBody=Object.freeze({build});
})(typeof window==='undefined'?globalThis:window);
