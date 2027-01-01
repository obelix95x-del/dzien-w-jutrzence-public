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
 // Framing only, for the explicit guided walk. No teleport or camera lock.
 arrivalView:Object.freeze({x:0,y:3.85,z:84.2}),
 performers:Object.freeze({director:Object.freeze({x:0,z:77.15,floor:0,yaw:Math.PI}),canteenHost:Object.freeze({x:3,z:77.15,floor:0,yaw:Math.PI})}),
 showConsole:Object.freeze({id:'digital-show-console',x:5.5,z:78.0,w:1.30,d:.48,label:'START POKAZU',kind:'digital-light-art',approach:Object.freeze({x:5.5,z:77.15,floor:0,yaw:0})}),
 stageActors:Object.freeze({host:Object.freeze({x:0,z:79.4,y:1.07,floor:0,yaw:Math.PI}),keys:Object.freeze({x:-4.8,z:81.3,y:1.07,floor:0,yaw:Math.PI}),drums:Object.freeze({x:4.8,z:81.9,y:1.07,floor:0,yaw:Math.PI})}),
 concession:Object.freeze({x:11.6,z:65.5,floor:0,yaw:-Math.PI/2})
});
// An original midnight-blue / warm-brass concert identity: one restrained
// palette for stage, instruments, hall trim and concessions. Bright emissive
// detail is reserved for signs and framed digital art, rather than every panel.
const P={navy:'#172539',wall:'#3d4a5d',metal:'#66778a',frame:'#59687b',roof:'#2e4055',black:'#171b29',deck:'#262e43',floor:'#484f62',dark:'#0d192d',screen:'#203854',white:'#fff2d6',gold:'#ffcf73',amber:'#bf8847',silver:'#aab9c5',cyan:'#6bcde0',ice:'#a9e3ee',purple:'#8686c5',magenta:'#d98eb6',pink:'#edbdd0',blue:'#6e9ae1',mint:'#80d2bb',pale:'#fff5da',velvet:'#233044',brass:'#92724b',panel:'#293c54'};
const colours=[P.cyan,P.blue,P.gold,P.magenta,P.purple,P.ice],r=n=>+n.toFixed(3);
function stats(world=global.SchoolWorld){
 const count=(a,mode)=>Array.isArray(a)?a.filter(x=>x.eventDecor===TAG&&(!mode||!x.hallPresentation||x.hallPresentation===mode)).length:0;
 const eventBoxes=count(world?.boxes,'event'),dailyBoxes=count(world?.boxes,'daily'),eventSigns=count(world?.signs,'event'),dailySigns=count(world?.signs,'daily');
 const boxes=Math.max(eventBoxes,dailyBoxes),signs=Math.max(eventSigns,dailySigns),colliders=count(world?.colliders);
 return Object.freeze({active:world?.concertHall?.roomId===ID,roomId:ID,stationId:ID,boxes,signs,colliders,triangles:boxes*12+signs*2,eventBoxes,dailyBoxes,eventSigns,dailySigns,totalBoxes:count(world?.boxes),totalSigns:count(world?.signs)});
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

 // Enclosed school-to-hall passage. The two garden doorways preserve the outdoor route.
 const linkStarts=[boxes.length,colliders.length,signs.length];
 const plaster='#efe4ce',oak='#986f51',steel='#3e5855';
 function passage(x,z,w,d){
   box(x,.008,z,w,.071,d,'#ccc0ab','floor');
   box(x,3.28,z,w,.17,d,plaster,'roof');
   box(x,3.52,z,w+.14,.26,d+.12,'#66554b','roof');
 }
 passage(4.83,44.3,8.06,4.6);passage(6.8,50.8,4.06,8.4);
 for(const x of [.88,8.78]){
   for(const z of [42.43,46.15])solid(x,1.6,z,.14,3.2,.84,plaster);
   box(x,2.97,44.29,.14,.48,2.95,plaster);
   for(const z of [42.93,45.65])box(x,1.37,z,.19,2.74,.11,steel);
   box(x,2.74,44.29,.19,.11,2.82,steel);
 }
 for(const [a,c] of [[.81,5],[8.6,8.86]])solid((a+c)/2,1.95,46.6,c-a,2.52,.17,plaster);
 box(6.8,3,46.6,3.6,.45,.17,plaster);
 plaque(6.8,2.98,46.47,2.68,.37,'HALA SPORTOWA   ↑');
 plaque(3.47,1.96,46.47,2.09,.43,'←  SZKOŁA');
 for(const x of [4.88,8.72]){
   solid(x,.52,50.81,.17,1.04,8.42,plaster);
   box(x,2.96,50.81,.17,.55,8.42,plaster);
   box(x,1.86,50.81,.08,1.68,8.4,'#98b7bc','window');
   box(x,1.04,50.81,.32,.068,8.42,oak);
   for(let j=0;j<=6;j++)box(x,1.87,46.65+1.38*j,.165,1.65,.073,plaster);
   box(x,.12,50.81,.22,.21,8.42,steel);
 }
 for(const [x,z] of [[2,44.3],[6.8,44.3],[6.8,48.2],[6.8,51.3],[6.8,54.1]]){
   box(x,3.15,z,1.19,.078,.38,'#fff2d6','light');
 }
 box(4.39,.05,44.18,4.96,.009,.075,steel);
 box(6.83,.05,49.59,.075,.009,10.89,steel);
 const passageParts=[boxes,colliders,signs].map((list,i)=>list.splice(linkStarts[i]));
 for(const part of passageParts.flat()){delete part.eventDecor;part.schoolLink=true;}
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
 box(0,-.043,mid,31.72,.079,30.50,P.floor,'floor');
 // Ribbed interior columns, ledgers and high windows. A large open volume is
 // recognisable instead of a normal 3.6m school classroom.
 for(const side of [-1,1]){
  const X=side*15.65;
  box(X,.83,mid,.17,1.30,30.32,P.velvet,'wall');
  box(X-side*.011,1.52,mid,.196,.055,30.32,P.brass);
  for(const z of [57.2,62.2,67.2,72.2,77.2,82.2]){
   box(X,3.7,z,.38,7.38,.38,P.frame);
   box(X-side*.22,5.78,z+1.6,.16,1.02,2.26,P.dark,'window');
   box(X-side*.32,5.82,z+1.6,.075,.82,2.03,P.panel,'window');
   box(X-side*.37,5.82,z+1.6,.042,.82,.055,P.silver,'window');
   box(X-side*.15,.26,z,.51,.49,.56,P.black);
  }
  for(const z of [59.3,64.7,70.1,75.5,80.8]){
   box(X-side*.23,2.73,z,.12,2.35,.17,P.dark);
   box(X-side*.32,2.73,z,.078,2.12,.095,(Math.round(z)%2?P.gold:(side>0?P.magenta:P.cyan)),'light');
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
 // Hall presentation is render-only. Both modes keep all structural/collision data unchanged.
 const markPresentation=(items,mode)=>{for(const item of items)item.hallPresentation=mode;};
 const dailySign=(sg,text)=>{sg.hallPresentation='event';signs.push({...sg,text,bg:'#31586a',color:'#ffffff',hallPresentation:'daily'});};
 const entryLabels=signs.slice(-2);dailySign(entryLabels[0],'SALA GIMNASTYCZNA');dailySign(entryLabels[1],'SPORT I REKREACJA');
 const dailyFloorStart=boxes.length;
 // Inlaid midnight dance floor, gold outer frame and quiet blue centreline.
 // All panels are flush and below the existing animated floor-wash plane
 // (y = 0.029), so the light pools actually illuminate the parkiet.
 box(0,.001,69.0,20.2,.006,17.90,P.deck,'floor');
 box(0,.007,69.0,4.34,.006,17.75,'#37445b','floor');
 for(const x of [-10.08,-2.16,2.16,10.08])box(x,Math.abs(x)>5?.011:.015,69.0,.074,Math.abs(x)>5?.014:.010,17.82,Math.abs(x)>5?P.gold:P.cyan,'light');
 for(let i=0;i<4;i++){
  const z=62.0+i*4.2;
  for(const side of [-1,1]){
   box(side*7.75,.008,z,4.20,.008,.083,P.brass);
   box(side*9.38,.015,z,.34,.006,.12,i%2?P.ice:P.gold,'light');
  }
 }
 box(0,.013,77.15,19.7,.013,2.53,'#3b3e50','floor');
 box(0,.022,75.91,19.6,.004,.082,P.gold,'light');
 const danceFinish=boxes.slice(dailyFloorStart);
 markPresentation(danceFinish,'event');
 // Replace only the decorative surface overlay; same extents, no physical edits.
 for(const b of danceFinish.filter(b=>b.kind==='floor'||(b.kind==='light'&&Math.max(b.w,b.d)>8*Math.min(b.w,b.d)))) {
  boxes.push({...b,kind:'floor',color:b.kind==='floor'?'#cfaf79':'#f8f2da',hallPresentation:'daily'});
 }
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

 // The cabinet remains visible so its permanent collision is never hidden.
 dailySign(signs[signs.length-1],'SPRZĘT');

 // The main stage is a raised solid platform, leaving a broad flat downstage
 // apron where the speaking characters and dancers have ordinary game physics.
 solid(0,.525,81.75,20.0,1.05,6.10,P.black,'furniture');
 box(0,1.048,81.75,19.94,.035,6.04,P.deck,'floor');
 // Keep the existing solid stage base and deck visible in ordinary mode.
 const stageFxStart=boxes.length;
 // Deep charcoal stage fascia and brass nosing, with discreet warm/cool
 // insets; the existing footlight positions and all stage physics stay fixed.
 box(0,.89,78.66,20.04,.12,.08,P.brass);
 box(0,.76,78.64,19.94,.035,.075,P.gold,'light');
 for(let i=0;i<8;i++)box((i-3.5)*2.34,.49,78.63,2.08,.14,.069,i%2?P.cyan:P.gold,'light');
 markPresentation(boxes.slice(stageFxStart),'event');
 const mediaStart=boxes.length,mediaSignStart=signs.length;
 // Layered media wall: satin outer mounting chassis, a darker inset screen,
 // a narrow brass reveal and soft cool inner accents. All bottom edges rest
 // on the raised deck or attach visibly to the back wall.
 const zLED=84.48;
 box(0,3.98,zLED+.09,17.32,5.87,.42,P.navy,'board');
 box(0,4.16,zLED-.12,16.65,5.55,.20,P.dark,'board');
 for(const dx of [-1,1]){
  box(dx*8.30,4.16,zLED-.24,.12,5.58,.08,P.gold,'light');
  box(dx*7.98,4.15,zLED-.24,.055,5.18,.06,dx<0?P.cyan:P.magenta,'light');
 }
 for(const dy of [-1,1])box(0,4.16+dy*2.75,zLED-.24,16.73,.11,.08,P.gold,'light');
 plaque(0,6.40,zLED-.253,9.78,.57,'PULS NOWEGO ROKU',0,-1,P.dark,P.white);
 plaque(0,5.84,zLED-.253,8.75,.39,'SYLWESTER  ·  2027',0,-1,P.dark,P.gold);
 const glyphs={'2':'abged','0':'abcfed','7':'abc'};
 for(const [i,d] of String(2027).split('').entries()){
  const X=(i-1.5)*2.44,Y=4.34,w=1.86,h=2.40,L=X-w*.43,R=X+w*.43,T=Y+h*.47,B=Y-h*.47;
  const lines={a:[L+.12,T,R-.12,T],b:[R,T-.15,R,Y+.10],c:[R,Y-.10,R,B+.15],d:[L+.12,B,R-.12,B],e:[L,Y-.10,L,B+.15],f:[L,T-.15,L,Y+.10],g:[L+.12,Y,R-.12,Y]};
  for(const k of glyphs[d]){seg(...lines[k],zLED-.29,.24,P.amber);seg(...lines[k],zLED-.435,.126,P.pale,'light');}
 }
 // Mirrored geometric rays frame the year without touching its figures.
 // Side equaliser art now mounts directly to the rear wall; unlike the old
 // freestanding panels it cannot float at head height in the side aisle.
 for(const s of [-1,1]){
  for(let i=0;i<3;i++){
   const X=s*(5.30+i*.82),outer=X+s*.49,shine=i===1?P.gold:(s<0?P.cyan:P.magenta);
   seg(X,4.41,outer,5.77,zLED-.27,.105,shine,'light');
   seg(X,4.31,outer,2.96,zLED-.27,.105,shine,'light');
  }
  const X=s*11.60,Z=85.47;
  box(X,3.66,Z+.045,3.44,5.44,.28,P.navy,'board');
  box(X,3.66,Z-.14,3.14,5.06,.075,P.dark,'board');
  for(const dx of [-1,1])box(X+dx*1.53,3.66,Z-.194,.058,5.08,.065,s<0?P.cyan:P.magenta,'light');
  for(const y of [1.13,6.19])box(X,y,Z-.194,3.12,.070,.065,P.brass);
  for(const [j,h] of [1.18,2.46,3.80,2.70,1.48].entries()){
   const barX=X+s*(j-2)*.49;
   box(barX,1.45+h/2,Z-.203,.28,h,.05,j===2?P.gold:(j%2?P.blue:(s<0?P.cyan:P.magenta)),'light');
  }
 }
 markPresentation(boxes.slice(mediaStart),'event');markPresentation(signs.slice(mediaSignStart),'event');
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
  for(let j=0;j<5;j++)seg(X-.13,.32+j*1.29,X+.13,1.53+j*1.29,trussZ-.20,.063,P.silver);
  box(X,7.44,81.4,.15,.17,4.91,P.frame);
  // Speaker stack fronts, inset dark and silver cones, no branded product.
  const sp=s*11.28,z=79.98;
  solid(sp,1.58,z,1.26,3.16,1.06,P.black,'furniture');
  box(sp,1.70,z-.55,1.12,2.82,.07,'#3f475c');
  for(let j=0;j<3;j++){
   // Faceted circular-looking speaker rims and darker dust caps.
   const Y=.73+j*.88;
   box(sp,Y,z-.600,.78,.49,.06,P.black);
   box(sp,Y,z-.600,.49,.69,.058,P.black);
   box(sp,Y,z-.637,.53,.44,.038,P.metal);box(sp,Y,z-.669,.25,.25,.030,P.black,'furniture',Math.PI/4);
  }
  box(sp,3.20,z,1.04,.12,.83,P.frame);
 }
 for(const [i,x] of [-10.0,-6.0,-2.0,2.0,6.0,10.0].entries()){
  box(x,7.07,trussZ,.43,.36,.48,P.black);
  box(x,6.91,trussZ-.20,.36,.25,.19,P.frame,'furniture',0,-.19);
  box(x,6.90,trussZ-.31,.28,.18,.075,colours[i],'light',0,-.19);
 }
 const equipmentStart=boxes.length,equipmentSignStart=signs.length;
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
 // Instrument dressing: compact stage piano with braced legs and proper
 // white/black key pattern. Its player still stands at the same stage marker.
 box(-4.80,1.98,80.87,1.81,.15,.52,P.black);
 for(const x of [-5.46,-4.14])box(x,1.525,80.87,.08,.91,.08,P.frame);
 box(-4.80,1.33,80.87,1.30,.07,.09,P.frame);
 for(let i=0;i<12;i++)box(-5.56+i*.133,2.07,80.73,.116,.032,.24,P.white);
 for(const i of [0,1,3,4,5,7,8,10])box(-5.50+i*.133,2.108,80.84,.067,.041,.14,P.black);
 // The bass drum's body and face use overlapping bands for a smooth-looking
 // octagonal profile at a fraction of a round detailed mesh's cost. Brass
 // rim, navy shells, real floor-contact points and visible cymbal supports.
 const drumZ=81.39,drumY=1.53;
 function drumFace(z,d,R,c){
  box(4.8,drumY,z,2*R,R*.64,d,c);
  for(const s of [-1,1]){
   box(4.8,drumY+s*R*.51,z,R*1.72,R*.38,d,c);
   box(4.8,drumY+s*R*.85,z,R*1.07,R*.30,d,c);
  }
 }
 drumFace(drumZ,.58,.47,P.navy);drumFace(81.075,.090,.437,P.brass);drumFace(81.012,.045,.36,P.panel);
 for(const s of [-1,1]){
  box(4.8+s*.58,1.99,81.56,.52,.38,.43,P.panel);box(4.8+s*.58,2.205,81.56,.56,.06,.47,P.white);
  box(4.8+s*.92,1.67,81.59,.065,1.22,.065,P.frame);box(4.8+s*.92,2.30,81.59,.66,.055,.58,P.gold);
  box(4.8+s*.92,1.09,81.59,.42,.045,.34,P.frame);
 }
 markPresentation(boxes.slice(equipmentStart),'event');markPresentation(signs.slice(equipmentSignStart),'event');
 // A coordinated refreshment counter: matte cabinetry, brass plinth and
 // inset logo-free sign. No new footprint or changes to the approaching NPC.
 solid(13.45,.56,65.48,1.34,1.12,2.85,P.navy,'furniture');
 box(13.45,1.145,65.48,1.50,.075,3.0,P.silver);
 plaque(12.775,.77,65.48,2.66,.35,'PRZEKĄSKI · NAPOJE',-1,0,P.navy,P.gold);
 box(12.776,.14,65.48,.055,.13,2.76,P.brass);
 for(const z of [64.13,66.83])box(12.778,.56,z,.055,.75,.05,P.brass);
 for(let i=0;i<5;i++){box(13.44,1.268,64.4+i*.52,.24,.17,.20,colours[i]);box(13.44,1.375,64.4+i*.52,.16,.045,.15,P.white);}
 // The existing permanent cabinet stays; switch its display label.
 dailySign(signs[signs.length-1],'SPRZĘT SPORTOWY');
 const pennantStart=boxes.length;
 // Anchored hanging pennants. A short hanger reaches each polished diamond;
 // no ornaments or metal stars float unsupported in the audience lanes.
 for(let i=0;i<9;i++){
  const x=-12.0+i*3.0,y=6.23+.055*Math.cos(i*.64),c=i%3===0?P.gold:(i%3===1?P.cyan:P.purple),top=y+.24;
  box(x,(top+6.65)/2,58.4,.024,6.65-top,.024,P.brass);
  box(x,y,58.4,.34,.34,.037,c,'furniture',Math.PI/4);
 }
 box(0,6.65,58.4,31.74,.028,.028,P.brass);
 for(const s of [-1,1]){
  for(const z of [60.2,76.6]){
   const x=s*15.79;
   box(x,3.62,z,.17,.84,.84,P.navy,'board');
   box(x-s*.092,3.62,z,.035,.55,.06,P.gold,'light');
   box(x-s*.092,3.62,z,.035,.06,.55,P.gold,'light');
  }
 }
 markPresentation(boxes.slice(pennantStart),'event');
 const confettiStart=boxes.length;
 // Sparse tiny flat metallic confetti pieces, pressed onto the dance floor
 // outside the central walking lane rather than floating centimetres above it.
 let seed=2027;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<4;i++){
  const x=(i%2?1:-1)*(6.6+rnd()*2.9),z=62+rnd()*12.75;
  box(x,.007,z,.09+rnd()*.068,.006,.05+rnd()*.06,i%2?P.gold:P.ice);
 }
 const confetti=boxes.slice(confettiStart);markPresentation(confetti,'event');
 // Small logo-free sports props are display-only and use existing decorative
 // anchors. No new rooms, walkers, colliders, interactions or route points.
 for(const [i,b] of confetti.slice(0,3).entries()){
  const radius=.105+i*.009,from=boxes.length;
  for(let k=-2;k<=2;k++){
   const h=radius*.4,yy=radius+k*h,rr=Math.sqrt(Math.max(.02,1-(k*.4)**2))*radius;
   const ink=k===0?'#384452':['#db883c','#e4e6ea','#c95442'][i];
   box(b.x,b.y+b.h*.5+yy,b.z,rr*2,h,rr*1.35,ink);
   box(b.x,b.y+b.h*.5+yy,b.z,rr*1.35,h,rr*2,ink);
  }
  markPresentation(boxes.slice(from),'daily');
 }
 // Structural mutation is atomic with respect to the planned geometry, and
 // uses the same floor chart as the rest of the virtual campus.
 const visibleCount=(items,mode)=>items.filter(i=>!i.hallPresentation||i.hallPresentation===mode).length;
 if(['event','daily'].some(mode=>visibleCount(boxes,mode)>540||visibleCount(signs,mode)>7)||boxes.length>620||signs.length>14||colliders.length>24)return stats(world);
 world.boxes.splice(world.boxes.indexOf(oldFence),1);world.colliders.splice(world.colliders.indexOf(oldBlock),1);
 world.boxes.push(...boxes);world.colliders.push(...colliders);world.signs.push(...signs);
 world.boxes.push(...passageParts[0]);world.colliders.push(...passageParts[1]);world.signs.push(...passageParts[2]);
 zone.maxZ=104;
 // Rear elevation seen across gardens. Keep all stage geometry inside.
 function rear(x,y,z,w,h,d,c,k='wall'){world.boxes.push({x,y,z,w,h,d,color:c,kind:k,floor:0});}
 rear(0,3.9,86.22,32.4,7.8,.23,'#e1c49d');
 rear(0,7.88,86.38,32.85,.19,.88,'#594e41');
 rear(0,.39,86.39,32.42,.78,.23,'#927c69');
 for(let i=0;i<9;i++){
   const x=(i-4)*3.47;
   rear(x,4.12,86.39,3.21,5.45,.14,'#fff2d6');
   rear(x,4.12,86.47,3.02,5.25,.04,'#46585d','window');
   for(const dx of [-.51,.51])rear(x+dx,4.12,86.51,.079,5.36,.06,'#ede3ce');
   for(const dy of [-1.32,0,1.32])rear(x,4.12+dy,86.52,3.13,.107,.07,'#ede3ce');
   rear(x,1.36,86.53,3.32,.11,.34,'#766253');
 }
 for(const x of [-6,0,6]){
   const y=9.18-Math.abs(x)*.11;
   rear(x,y+.27,83,.49,.59,.47,'#afa696');rear(x,y+.6,83,.83,.21,.78,'#827c71');
 }
 function limit(x,z,w,d){world.colliders.push({x,z,w,d,floor:0});}
 rear(0,-.076,99,112,.09,3.8,'#88827b','floor');
 rear(0,-.24,109,112,.3,28,'#89945a','floor');
 limit(0,103.9,48,.15);limit(-23.74,95,.15,18);limit(-21.8,86,4.2,.19);
 for(const z of [86.35,103.85]){
   rear(0,.64,z,39.4,.035,.04,'#5b5143');
   rear(0,1.24,z,39.4,.045,.045,'#5b5143');
   for(let i=-9;i<=9;i++)rear(i*2.15,.66,z,.096,1.32,.096,'#664d3c');
   limit(0,z,39.4,.1);
 }
 for(let i=-4;i<=4;i++){
   const x=i*5.2,z=91.6+Math.sin(i*3.7)*2;
   if(i%3===0)continue;
   rear(x,1.37,z,.22,2.74,.22,'#74543a');limit(x,z,.35,.35);
   for(let j=0;j<4;j++)rear(x,2.2+j*.81,z,3.3-.72*j,2.2,3.3-.72*j,j%2?'#465d39':'#395436','plant');
 }
 for(let i=-3;i<=3;i++){
   rear(i*14,2,114,10,4,9,'#dec19e');
   for(const side of [-1,1]){rear(i*14+side*2.64,5.24,114,6,.17,9.7,i%2?'#7a4b37':'#a44f42','roof');world.boxes.at(-1).rotZ=-side*.47;}
 }
 world.rooms.push({id:'tyl-hali',label:'Ogrody za halą',x:0,z:95.1,w:47.4,d:17.4,floor:0,yaw:Math.PI});

 // Route planning intentionally stays within known fictional spaces. The
 // outdoor extension bridges the existing courtyard and venue doorway without
 // asking the pathfinder to cross an unregistered void.
 world.rooms.push({id:'koncert-aleja',label:'Łącznik szkolny',x:0,z:50.975,w:39.6,d:9.15,floor:0,yaw:0,fictional:true,eventDecor:TAG});
 world.rooms.push({id:ID,label:'Hala koncertowa · Sylwester 2027',x:0,z:70.4,w:31.6,d:30.4,floor:0,yaw:0,fictional:true,eventDecor:TAG});
 world.interactables.push({id:ID,kind:'assembly',label:'Sylwester 2027 — hala koncertowa',x:3,z:68.4,radius:1.65,floor:0,description:'Fikcyjna hala koncertowa, scena, odliczanie i zabawa sylwestrowa.',eventDecor:TAG});
 world.concertHall=spec;
 return stats(world);
}
global.SchoolConcertHall=Object.freeze({...spec,apply,stats});
apply();
})(typeof window==='undefined'?globalThis:window);
