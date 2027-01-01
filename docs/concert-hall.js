/* V40: an entirely invented, large indoor concert venue connected to the
 * fictional game campus. Original television-concert-inspired artwork; no
 * replica of a real school, broadcast stage or broadcaster logo.
 * Static geometry, bounded object budget, no additional animation loops.
 * Load immediately after world.js. */
(function(global){
'use strict';
const TAG='concert-hall-v40',ID='party-hall';
const spec=Object.freeze({
 roomId:ID,stationId:ID,floor:0,bounds:Object.freeze({minX:-16,maxX:16,minZ:55,maxZ:85.8,height:8.6}),
 dance:Object.freeze({minX:-10,maxX:10,minZ:65,maxZ:75.2}),
 roofOpening:Object.freeze({minX:-12,maxX:12,minZ:59.9,maxZ:78.1,openAir:true}),
 stage:Object.freeze({minX:-10,maxX:10,minZ:78.7,maxZ:84.8,y:1.05}),
 gate:Object.freeze({x:6.8,z:46.6,halfWidth:1.8}),
 entry:Object.freeze({x:6.8,z:56.6,floor:0,yaw:0}),
 center:Object.freeze({x:0,z:70,floor:0,yaw:0}),
 performers:Object.freeze({director:Object.freeze({x:0,z:77.15,floor:0,yaw:Math.PI}),canteenHost:Object.freeze({x:3,z:77.15,floor:0,yaw:Math.PI})}),
 showConsole:Object.freeze({id:'digital-show-console',x:5.5,z:78.0,w:1.30,d:.48,label:'START POKAZU',kind:'digital-light-art',approach:Object.freeze({x:5.5,z:77.15,floor:0,yaw:0})}),
 stageActors:Object.freeze({host:Object.freeze({x:0,z:79.4,y:1.07,floor:0,yaw:Math.PI}),keys:Object.freeze({x:-4.8,z:81.3,y:1.07,floor:0,yaw:Math.PI}),drums:Object.freeze({x:4.8,z:81.9,y:1.07,floor:0,yaw:Math.PI})}),
 concession:Object.freeze({x:11.6,z:65.5,floor:0,yaw:-Math.PI/2})
});
const P={navy:'#19223b',wall:'#303b50',metal:'#505e72',frame:'#68768b',roof:'#34445a',black:'#252638',deck:'#333548',floor:'#515a70',dark:'#121c2f',screen:'#253354',white:'#fdf2d5',gold:'#ffd36d',amber:'#eeb352',silver:'#bac9d8',cyan:'#56d7e5',ice:'#a6e8ed',purple:'#966fee',magenta:'#ec7ab5',pink:'#f4accd',blue:'#688fef',mint:'#80d2bb'};
const colours=[P.cyan,P.purple,P.gold,P.magenta,P.blue,P.ice],r=n=>+n.toFixed(3);
function stats(world=global.SchoolWorld){
 const count=a=>Array.isArray(a)?a.filter(x=>x.eventDecor===TAG).length:0;
 const boxes=count(world?.boxes),signs=count(world?.signs),colliders=count(world?.colliders);
 return Object.freeze({active:world?.concertHall?.roomId===ID,roomId:ID,stationId:ID,boxes,signs,colliders,triangles:boxes*12+signs*2});
}
function apply(world=global.SchoolWorld){
 if(!world||!['boxes','colliders','signs','rooms','interactables','floorZones'].every(k=>Array.isArray(world[k])))return stats(world);
 if(world.concertHall?.roomId===ID)return stats(world);
 const zone=world.floorZones.find(q=>q.id===0);
 // The sole replaced object is the chosen invented rear-campus fence.
 const oldFence=world.boxes.find(q=>q.floor===0&&Math.abs(q.x)<.001&&Math.abs(q.z-46.6)<.003&&Math.abs(q.w-39.6)<.003&&Math.abs(q.h-.7)<.003&&q.kind==='wall');
 const oldBlock=world.colliders.find(q=>q.floor===0&&Math.abs(q.x)<.001&&Math.abs(q.z-46.6)<.003&&Math.abs(q.w-39.6)<.003&&Math.abs(q.d-.2)<.003);
 if(!zone||zone.maxZ<46.5||!oldFence||!oldBlock)return stats(world);
 const boxes=[],colliders=[],signs=[];
 function box(x,y,z,w,h,d,color,kind='furniture',rotZ=0,rotX=0){
  if(![x,y,z,w,h,d,rotZ,rotX].every(Number.isFinite)||Math.min(w,h,d)<=0)throw Error('Invalid concert geometry');
  const q={x:r(x),y:r(y),z:r(z),w:r(w),h:r(h),d:r(d),color,kind,floor:0,eventDecor:TAG};
  if(rotZ)q.rotZ=r(rotZ);if(rotX)q.rotX=r(rotX);
  boxes.push(q);
 }
 function block(x,z,w,d){colliders.push({x:r(x),z:r(z),w:r(w),d:r(d),floor:0,eventDecor:TAG});}
 function solid(x,y,z,w,h,d,c,kind='wall'){box(x,y,z,w,h,d,c,kind);block(x,z,w,d);}
 function plaque(x,y,z,w,h,text,nx=0,nz=-1,bg=P.navy,ink=P.white){
  box(x,y,z,nx?.052:w,h,nz?.052:w,bg,'sign');
  signs.push({x:r(x+nx*.036),y:r(y),z:r(z+nz*.036),text,width:r(w),height:r(h),normal:{x:nx,z:nz},color:ink,bg,floor:0,eventDecor:TAG});
 }
 function seg(x,y,X,Y,z,thick,c,kind='furniture'){
  const dx=X-x,dy=Y-y,L=Math.hypot(dx,dy);if(L>.005)box((x+X)/2,(y+Y)/2,z,L,thick,thick,c,kind,Math.atan2(dy,dx));
 }
 const leftGate=5,rightGate=8.6,entryX=6.8,front=55,back=85.8,mid=(front+back)/2;
 // A continuous pedestrian yard, with a matching fence gap and a 3.6m clear
 // gateway. There is no teleport or invisible missing floor between buildings.
 box(0,-.077,66.38,39.6,.12,39.64,'#829a87','floor');
 box(entryX,-.005,50.75,3.55,.075,8.35,'#c7c7c3','floor');
 for(const [a,b] of [[-19.8,leftGate],[rightGate,19.8]])solid((a+b)/2,.35,46.6,b-a,.7,.2,oldFence.color,'wall');
 for(const s of [-1,1])solid(s*19.7,.35,66.28,.2,.7,39.36,oldFence.color);
 solid(0,.35,86.05,39.6,.7,.2,oldFence.color);
 for(let i=0;i<5;i++){
  const z=47.4+i*1.52;
  for(const s of [-1,1]){box(entryX+s*1.99,.43,z,.11,.86,.11,P.frame);box(entryX+s*1.99,.885,z,.16,.09,.16,i%2?P.gold:P.cyan,'light');}
 }
 // Massive hangar shell: 32 x 30.8 m inside, tall ribbed metal sides and
 // pitched roof. Ground floor remains clear across the whole crowd space.
 const wallH=7.42;
 solid(-16,wallH/2,mid,.28,wallH,back-front,P.wall);
 solid(16,wallH/2,mid,.28,wallH,back-front,P.wall);
 solid(0,wallH/2,back,32,wallH,.30,P.wall);
 for(const [a,b] of [[-16,leftGate],[rightGate,16]])solid((a+b)/2,wallH/2,front,b-a,wallH,.28,P.wall);
 box(entryX,5.63,front,rightGate-leftGate,3.58,.28,P.wall,'wall');
 // Eaves/trim and a steel gable built from shallow stepped wall panels.
 const eave=7.40,ridge=9.18,halfW=16.09,slope=Math.atan2(ridge-eave,halfW),coverStart=mid-31.12/2,coverEnd=mid+31.12/2;
 // Original open-air arena canopy. The central 24 × 18.2 metre aperture
 // covers the whole dance floor; the entrance and stage keep their roofs.
 // This is an intentional fictional design, not damaged/collapsed geometry.
 const aperture=spec.roofOpening,edge=aperture.maxX,Z0=aperture.minZ,Z1=aperture.maxZ;
 function roofPanel(s,x0,x1,z0,z1){
  const x=(x0+x1)/2,y=ridge-x*Math.tan(slope);
  box(s*x,y,(z0+z1)/2,(x1-x0)/Math.cos(slope),.17,z1-z0,P.roof,'roof',-s*slope);
 }
 for(const s of [-1,1]){
  roofPanel(s,edge,halfW,coverStart,coverEnd);
  roofPanel(s,0,edge,coverStart,Z0);
  roofPanel(s,0,edge,Z1,coverEnd);
  box(s*16.02,7.44,mid,.20,.18,31.03,P.frame);
  // Narrow trim finishes the edges of the side canopies; the opening stays
  // unobstructed apart from the existing lightweight decorative trusses.
  box(s*(edge+.055),ridge-edge*Math.tan(slope),(Z0+Z1)/2,.105,.15,Z1-Z0,P.silver);
 }
 for(const [a,b] of [[coverStart,Z0],[Z1,coverEnd]])box(0,ridge,(a+b)/2,.20,.21,b-a,P.silver,'roof');
 for(const z of [front,back])for(let i=0;i<6;i++)box(0,eave+(i+.50)*(ridge-eave)/6,z,32*(1-(i+.55)/6),.32,.29,P.wall,'wall');
 box(0,-.033,mid,31.72,.079,30.50,P.floor,'floor');
 // Ribbed interior columns, ledgers and high windows. A large open volume is
 // recognisable instead of a normal 3.6m school classroom.
 for(const side of [-1,1]){
  const X=side*15.65;
  box(X,.83,mid,.17,1.30,30.32,P.navy,'wall');
  box(X,2.0,mid,.18,.08,30.32,P.silver);
  for(const z of [57.2,62.2,67.2,72.2,77.2,82.2]){
   box(X,3.7,z,.38,7.38,.38,P.frame);
   box(X-side*.22,5.78,z+1.6,.16,1.02,2.26,P.dark,'window');
   box(X-side*.32,5.82,z+1.6,.075,.82,2.03,P.screen,'window');
   box(X-side*.37,5.82,z+1.6,.042,.82,.055,P.silver,'window');
   box(X-side*.15,.26,z,.51,.49,.56,P.black);
  }
  for(const z of [59.3,64.7,70.1,75.5,80.8]){
   box(X-side*.23,2.73,z,.12,2.35,.17,P.dark);
   box(X-side*.32,2.73,z,.078,2.12,.095,colours[(Math.round(z)+(side>0?1:0))%colours.length],'light');
  }
 }
 for(const z of [58.2,64.2,70.2,76.2,82.2]){
  for(const s of [-1,1])box(s*8.0,8.20,z,16.06,.16,.20,P.frame,'furniture',-s*slope);
  box(0,7.38,z,31.45,.17,.22,P.frame);
  // Long overhead housings; coloured light heads are independent decorations,
  // not a real-world electrical installation.
  for(const x of [-8.7,8.7]){
   box(x,7.22,z,.23,.20,.35,P.black);
   box(x,7.08,z,.19,.075,.26,(Math.round(x+20+z)%4===0)?P.pale||P.white:colours[Math.abs(Math.round(x+z))%colours.length],'light');
  }
 }
 plaque(entryX,4.55,front-.19,5.1,.70,'HALA KONCERTOWA · 2027',0,-1,P.navy,P.gold);
 plaque(entryX,3.14,front+.18,3.44,.36,'WITAJ NA SYLWESTRZE!',0,1,P.navy,P.pale||P.white);
 // Dark dance runway, a clear main audience floor and flat luminous edges.
 box(0,.016,69.0,20.2,.032,17.90,P.deck,'floor');
 box(0,.039,69.0,4.34,.014,17.75,'#454e65','floor');
 for(const x of [-10.08,-2.16,2.16,10.08])box(x,.047,69.0,.07,.012,17.82,x===-10.08||x===10.08?P.gold:P.cyan,'light');
 for(let i=0;i<8;i++){
  const z=61.1+i*2.15;
  for(const side of [-1,1])box(side*7.75,.043,z,4.20,.010,.08,colours[i%colours.length],'light');
 }
 box(0,.043,77.15,19.7,.014,2.53,'#524961','floor');
 box(0,.055,75.91,19.6,.016,.082,P.gold,'light');
 // A small fictional digital light-art display beside the stage apron.
 // Its on-screen START action refers only to the game's abstract sky graphics;
 // the model depicts no pyrotechnics, firing equipment, wiring or mechanism.
 // The console's entire physical footprint is outside the dance area and the
 // predefined walking approach, and its bright text faces the audience.
 const desk=spec.showConsole,dx=desk.x,dz=desk.z;
 box(dx,.065,dz,desk.w,.12,desk.d,P.black);
 box(dx,.49,dz,.88,.79,.36,P.navy);
 box(dx,.88,dz,1.03,.095,.43,P.frame);
 box(dx,.98,dz,desk.w,.125,desk.d,P.screen);
 box(dx,1.29,dz+.13,1.22,.47,.12,P.black,'board');
 plaque(dx,1.29,dz+.043,1.12,.29,desk.label,0,-1,P.navy,P.white);
 box(dx,1.53,dz+.040,1.22,.045,.065,P.cyan,'light');
 box(dx-.54,1.29,dz+.045,.045,.43,.075,P.cyan,'light');
 box(dx+.54,1.29,dz+.045,.045,.43,.075,P.gold,'light');
 box(dx,1.057,dz-.11,.28,.043,.19,P.cyan,'light');
 box(dx-.39,1.055,dz-.10,.19,.038,.105,P.blue,'light');
 box(dx+.39,1.055,dz-.10,.19,.038,.105,P.purple,'light');
 box(dx,.74,dz-.191,.62,.055,.025,P.cyan,'light');
 block(dx,dz,desk.w,desk.d);

 // The main stage is a raised solid platform, leaving a broad flat downstage
 // apron where the speaking characters and dancers have ordinary game physics.
 solid(0,.525,81.75,20.0,1.05,6.10,P.black,'furniture');
 box(0,1.048,81.75,19.94,.035,6.04,P.deck,'floor');
 box(0,.89,78.66,20.04,.12,.08,P.silver);
 for(let i=0;i<10;i++)box((i-4.5)*1.95,.49,78.63,1.78,.17,.069,colours[i%colours.length],'light');
 // Broad 16m media wall, gold frame, segmented 2027 centerpiece.
 const zLED=84.48;
 box(0,4.16,zLED,16.65,5.55,.22,P.dark,'board');
 for(const dx of [-1,1]){
  box(dx*8.30,4.16,zLED-.14,.13,5.6,.12,P.gold,'light');
  box(dx*7.94,4.15,zLED-.15,.095,5.24,.08,dx<0?P.cyan:P.magenta,'light');
 }
 for(const dy of [-1,1])box(0,4.16+dy*2.75,zLED-.12,16.75,.13,.12,P.gold,'light');
 plaque(0,6.40,zLED-.17,9.78,.57,'PULS NOWEGO ROKU',0,-1,P.dark,P.white);
 plaque(0,2.12,zLED-.17,10.47,.53,'SYLWESTER  ·  2027',0,-1,P.dark,P.gold);
 const glyphs={'2':'abged','0':'abcfed','7':'abc'};
 for(const [i,d] of String(2027).split('').entries()){
  const X=(i-1.5)*2.44,Y=4.34,w=1.86,h=2.40,L=X-w*.43,R=X+w*.43,T=Y+h*.47,B=Y-h*.47;
  const lines={a:[L+.12,T,R-.12,T],b:[R,T-.15,R,Y+.10],c:[R,Y-.10,R,B+.15],d:[L+.12,B,R-.12,B],e:[L,Y-.10,L,B+.15],f:[L,T-.15,L,Y+.10],g:[L+.12,Y,R-.12,Y]};
  for(const k of glyphs[d]){seg(...lines[k],zLED-.21,.19,P.amber,'light');seg(...lines[k],zLED-.328,.102,P.pale||P.white,'light');}
 }
 // Outer screen accent shapes and side media towers. The original abstract
 // radial artwork evokes a festive television show without any broadcaster logo.
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){const X=s*(5.48+i*.63);seg(X,3.03,X+s*.63,5.74,zLED-.19,.13,colours[(i+(s>0?2:0))%colours.length],'light');}
  const X=s*11.46,Z=82.88;
  box(X,3.67,Z,3.0,5.62,.29,P.dark,'board');
  for(const dx of [-1,1])box(X+dx*1.48,3.68,Z-.17,.13,5.63,.105,s<0?P.cyan:P.magenta,'light');
  for(let j=0;j<7;j++){
   const Y=1.3+j*.69,c=colours[(j+(s>0?3:0))%colours.length];
   seg(X-1.15,Y,X+1.14,Y+.46*(j%2?1:-1),Z-.18,.18,c,'light');
  }
  box(X,6.54,Z-.17,3.05,.10,.10,P.silver);
 }
 // Front lighting truss: twin horizontal steel beams, crossed bracing and
 // four towers, with static speaker stacks and compact lamp housings.
 const trussZ=78.95;
 for(const y of [7.23,7.68])box(0,y,trussZ,24.76,.13,.19,P.silver);
 for(let i=0;i<14;i++){const x=-12.3+i*1.75,X=x+1.75;seg(x,7.27,X,7.64,trussZ-.12,.078,P.frame);seg(x,7.64,X,7.27,trussZ-.12,.078,P.frame);}
 for(const s of [-1,1]){
  const X=s*12.32;
  box(X,3.7,trussZ,.36,7.40,.41,P.frame);
  box(X,3.7,trussZ+.56,.15,7.40,.15,P.silver);
  box(X,.14,trussZ,.72,.28,.84,P.black);
  block(X,trussZ,.72,.84);
  for(let j=0;j<7;j++)seg(X-.13,.32+j*.96,X+.13,1.18+j*.96,trussZ-.20,.063,P.silver);
  box(X,7.44,81.4,.15,.17,4.91,P.frame);
  // Speaker stack fronts, inset dark and silver cones, no branded product.
  const sp=s*11.28,z=79.98;
  solid(sp,1.58,z,1.26,3.16,1.06,P.black,'furniture');
  box(sp,1.70,z-.55,1.12,2.82,.07,'#3f475c');
  for(let j=0;j<3;j++){
   const Y=.73+j*.88;box(sp,Y,z-.600,.78,.70,.06,P.black);
   box(sp,Y,z-.636,.56,.52,.06,'#697285');box(sp,Y,z-.673,.32,.32,.048,'#282d3c');
  }
  box(sp,3.20,z,1.04,.12,.83,P.frame);
 }
 for(const [i,x] of [-10.0,-6.0,-2.0,2.0,6.0,10.0].entries()){
  box(x,7.07,trussZ,.43,.36,.48,P.black);
  box(x,6.91,trussZ-.20,.36,.25,.19,P.frame,'furniture',0,-.19);
  box(x,6.90,trussZ-.31,.28,.18,.075,colours[i],'light',0,-.19);
 }
 // Low stage footlights and generic artist equipment. These are models, not
 // functional equipment schematics.
 for(let i=0;i<8;i++){const x=(i-3.5)*2.34;box(x,1.18,78.90,.47,.21,.34,P.black);box(x,1.26,78.78,.36,.105,.12,colours[i%colours.length],'light');}
 box(0,1.61,81.84,2.94,1.12,.92,P.navy);
 box(0,2.20,81.84,3.05,.09,1.05,P.frame);
 plaque(0,1.62,81.34,2.71,.42,'PULS · LIVE',0,-1,P.navy,P.gold);
 for(const s of [-1,1]){
  box(s*.73,2.29,81.77,.98,.08,.55,P.black);
  box(s*.73,2.34,81.77,.37,.025,.37,P.silver);
  for(let i=0;i<4;i++)box(s*.73-.21+i*.13,2.35,81.98,.058,.035,.045,colours[(i+(s>0?1:0))%colours.length],'light');
 }
 // Keyboard table and compact stylised drum kit with stand silhouettes.
 box(-4.80,1.98,81.05,1.75,.15,.49,P.black);
 for(const x of [-5.46,-4.14])box(x,1.57,81.05,.08,.85,.08,P.frame);
 for(let i=0;i<12;i++)box(-5.56+i*.133,2.07,80.92,.116,.032,.24,P.white);
 for(let i=0;i<8;i++)box(-5.49+i*.174,2.104,81.02,.067,.041,.14,P.black);
 box(4.8,1.53,81.39,.94,.94,.58,P.navy);box(4.8,1.53,81.075,.81,.81,.09,P.gold);box(4.8,1.53,81.016,.61,.61,.043,P.black);
 for(const s of [-1,1]){
  box(4.8+s*.58,1.99,81.56,.52,.38,.43,P.magenta);box(4.8+s*.58,2.205,81.56,.56,.06,.47,P.white);
  box(4.8+s*.92,1.67,81.59,.065,1.22,.065,P.frame);box(4.8+s*.92,2.30,81.59,.66,.055,.58,P.gold);
 }
 // Refreshment booth along the side aisle, with space for the standing NPC.
 solid(13.45,.56,65.48,1.34,1.12,2.85,P.navy,'furniture');
 box(13.45,1.145,65.48,1.50,.075,3.0,P.silver);
 plaque(13.42,.77,65.48,2.66,.35,'PRZEKĄSKI · NAPOJE',-1,0,P.navy,P.gold);
 for(let i=0;i<5;i++){box(13.44,1.26,64.4+i*.52,.24,.17,.20,colours[i]);box(13.44,1.367,64.4+i*.52,.16,.045,.15,P.white);}
 // Hanging festive flags and small glitter motifs at the entrance and stage.
 for(let i=0;i<12;i++){
  const x=-13.2+i*2.4,y=6.28+.18*Math.cos(i*.55);
  box(x,y,58.4,.30,.32,.04,colours[i%colours.length],'furniture',i%2?.14:-.14);
  box(x,y-.22,58.4,.18,.18,.035,colours[i%colours.length],'furniture',Math.PI/4);
 }
 box(0,6.65,58.4,27.0,.028,.028,P.gold);
 for(const s of [-1,1]){
  for(const z of [60.2,76.6]){
   const x=s*13.9;for(const theta of [0,Math.PI/4,Math.PI/2,-Math.PI/4])box(x,3.62,z,.55,.055,.055,P.gold,'light',theta);
  }
 }
 // Sparse static floor confetti away from the unobstructed central crowd axis.
 let seed=2027;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<20;i++){
  const x=(i%2?1:-1)*(6.6+rnd()*3.10),z=62+rnd()*12.75;
  box(x,.063,z,.078+rnd()*.068,.007,.04+rnd()*.06,colours[i%colours.length]);
 }
 // Structural mutation is atomic with respect to the planned geometry, and
 // uses the same floor chart as the rest of the virtual campus.
 if(boxes.length>540||signs.length>7||colliders.length>24)return stats(world);
 world.boxes.splice(world.boxes.indexOf(oldFence),1);world.colliders.splice(world.colliders.indexOf(oldBlock),1);
 world.boxes.push(...boxes);world.colliders.push(...colliders);world.signs.push(...signs);
 zone.maxZ=86.2;
 // Route planning intentionally stays within known fictional spaces. The
 // outdoor extension bridges the existing courtyard and venue doorway without
 // asking the pathfinder to cross an unregistered void.
 world.rooms.push({id:'koncert-aleja',label:'Aleja do hali koncertowej',x:0,z:50.975,w:39.6,d:9.15,floor:0,yaw:0,fictional:true,eventDecor:TAG});
 world.rooms.push({id:ID,label:'Hala koncertowa · Sylwester 2027',x:0,z:70.4,w:31.6,d:30.4,floor:0,yaw:0,fictional:true,eventDecor:TAG});
 world.interactables.push({id:ID,kind:'assembly',label:'Sylwester 2027 — hala koncertowa',x:0,z:75.0,radius:1.65,floor:0,description:'Fikcyjna hala koncertowa, scena, odliczanie i zabawa sylwestrowa.',eventDecor:TAG});
 world.concertHall=spec;
 return stats(world);
}
global.SchoolConcertHall=Object.freeze({...spec,apply,stats});
apply();
})(typeof window==='undefined'?globalThis:window);
