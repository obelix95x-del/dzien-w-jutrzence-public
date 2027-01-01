/* Fictional campus, designed for play. Layout, signage and characters are not records of the real school. */
(()=>{'use strict';
const boxes=[],colliders=[],interactables=[],rooms=[],npcs=[],signs=[],seats=[];
const P={navy:'#214857',ink:'#263c40',steel:'#5b7078',pine:'#186b68',mint:'#afd8c2',milk:'#f5edda',white:'#fff8e9',wood:'#c38c5c',edg:'#a36b48',sun:'#f6c355',sky:'#a7d6df',brick:'#bd7557',grass:'#7daf80',paper:'#f4e3bf',gray:'#d3d8ce'};
const rnd=(n)=>+n.toFixed(3);
function b(x,y,z,w,h,d,color,kind='furniture'){boxes.push({x:rnd(x),y:rnd(y),z:rnd(z),w:rnd(w),h:rnd(h),d:rnd(d),color,kind});}
function block(x,z,w,d){colliders.push({x:rnd(x),z:rnd(z),w:rnd(w),d:rnd(d)});}
function solid(x,y,z,w,h,d,color,kind='wall'){b(x,y,z,w,h,d,color,kind);block(x,z,w,d);}
function plaque(x,y,z,nx,nz,w,h,text,color=P.white,bg=P.pine){b(x,y,z,nx?.055:w,h,nz?.055:w,bg,'sign');signs.push({x:rnd(x+nx*.036),y,z:rnd(z+nz*.036),text,color,normal:{x:nx,z:nz},width:w,height:h,bg});}
function point(id,kind,label,x,z,radius,description,subject){interactables.push({id,kind,label,x:rnd(x),z:rnd(z),radius,description,...(subject?{subject}:{})});}
function room(id,label,x,z,w,d,subject,yaw=0){rooms.push({id,label,x,z,w,d,...(subject?{subject}:{}),yaw});}
// Desk and seat finishes share a satin steel tone, with exactly the original
// table and chair silhouettes, seat positions and walking clearances.
const satinSteel='#475d65';
function table(x,z,w,d,accent=P.wood,h=.79){
 b(x,h,z,w,.085,d,accent);
 for(const dx of [-1,1])for(const dz of [-1,1])b(x+dx*(w*.5-.09),h*.49,z+dz*(d*.5-.09),.065,h-.015,.065,satinSteel);
 block(x,z,w,d);
}
function chair(x,z,s,seat='#a6bab2'){b(x,.46,z,.46,.075,.44,seat);b(x-s*.215,.73,z,.078,.49,.43,seat);for(const dx of [-1,1])for(const dz of [-1,1])b(x+dx*.17,.22,z+dz*.17,.045,.45,.045,satinSteel);block(x,z,.49,.47);seats.push({id:'seat-'+seats.length,kind:'chair',x,z,yaw:s*Math.PI/2,w:.49,d:.47});}
function bench(x,z,w=2.2){
 b(x,.47,z,w,.11,.52,P.wood);b(x,.78,z+.21,w,.24,.085,P.wood);
 for(const dx of [-1,1]){
  const xx=x+dx*(w*.5-.22);
  b(xx,.24,z,.095,.47,.44,P.navy);
  // Connect the previously floating backrest to its leg and seat.
  b(xx,.656,z+.225,.085,.418,.075,P.navy);boxes.at(-1).fixtureFinish='bench-upright';
 }
 block(x,z,w,.55);for(const dx of (w>=1.55?[-w*.28,0,w*.28]:[0]))seats.push({id:'seat-'+seats.length,kind:'bench',x:x+dx,z,yaw:Math.PI,w,d:.55,benchX:x});
}
function plant(x,z,k=1){b(x,.23*k,z,.52*k,.46*k,.51*k,'#bd8b69','plant');b(x,.69*k,z,.09*k,.65*k,.09*k,P.edg,'plant');b(x,1.04*k,z,.56*k,.57*k,.49*k,'#518768','plant');b(x-.17*k,1.21*k,z+.09*k,.34*k,.39*k,.39*k,'#71a175','plant');block(x,z,.51*k,.51*k);}
function tree(x,z,seed){const k=.89+.09*seed;b(x,1.24*k,z,.32*k,2.55*k,.36*k,'#91684d','plant');b(x,2.72*k,z,2.35*k,1.38*k,2.12*k,'#628b71','plant');b(x-.19,3.54*k,z+.14,1.73*k,.77*k,1.62*k,'#7aa17b','plant');b(x+.71*k,2.93*k,z+.29*k,1.20*k,1.16*k,1.14*k,'#799c72','plant');block(x,z,.4,.4);}
const W=13.7,H=3.65,C=2.85,L=42,S=8.4;
// Courtyard and the main spine. The raised rows of colours suggest a school, not an actual floor plan.
b(0,-.165,14,39,.2,56,'#9cc393','floor');paving(0,-5.7,33.8,11.4,'#899958',-.012);
paving(0,-5.64,2.95,11.32,'#d0b59a',.017);
paving(0,-2.16,30,1.8,'#ccb399',.011);
for(const x of [-10.8,11])bench(x,-3.15);
// V14: wholly invented recreation scenery. No rendering of an actual playground or safety blueprint.
// Equipment is decorative; only the harmless game and rest station are interactive.
const playParts=[boxes,colliders,signs,seats].map(list=>[list,list.length]);
const playX=-10.8,playZ=-9.65;
const playgroundPalette={navy:'#315d71',teal:'#398e88',yellow:'#e9bf62',red:'#dd9078',blue:'#7babc8',white:'#fdf3dd',wood:'#c69b72',base:'#819c8e'};
// Angled pieces are decorative meshes with independent static collision envelopes, not real equipment specifications.
function playTilt(x,y,z,w,h,d,color,rotZ=0,rotX=0,kind='furniture'){
 b(x,y,z,w,h,d,color,kind);const q=boxes[boxes.length-1];q.rotZ=rotZ;q.rotX=rotX;q.playArt=true;
}
b(playX,.007,playZ,7.40,.035,2.65,'#527c77','floor');
b(playX,.025,playZ,7.21,.012,2.46,'#9cc7b7','floor');
for(let i=0;i<6;i++)b(playX+(i-2.5)*1.13,.034,playZ,1.065,.01,2.30,['#a5c9b8','#c2d4a9','#dfc98b','#9dbbcf','#c8b8d5','#b0cdae'][i],'floor');
for(const side of [-1,1]){b(playX,.045,playZ+side*1.17,7.15,.011,.052,'#fdf3df','floor');for(let i=0;i<12;i++)b(playX+(i-5.5)*.57,.052,playZ+side*1.02,.32,.007,.035,'#ffffff','floor');}
// Swings: two seats, soft angular steel supports and capped hangers.
const swingX=-12.93,swingZ=-9.65;
for(const dx of [-.97,.97]){
  for(const dz of [-.34,.34]){
    // The angled decorative leg meets its outer pad and the shared upper beam.
    playTilt(swingX+dx,.88,swingZ+dz*.47,.11,1.76,.11,playgroundPalette.navy,0,dz<0?.24:-.24);boxes.at(-1).fixtureFinish='play-swing-leg';
    b(swingX+dx,.11,swingZ+dz,.26,.12,.23,playgroundPalette.teal,'furniture');
    b(swingX+dx,.14,swingZ+dz,.21,.08,.19,'#95a8af','furniture');
  }
  b(swingX+dx,.61,swingZ,.095,.07,.63,playgroundPalette.yellow,'furniture');
  b(swingX+dx,1.78,swingZ,.20,.17,.19,playgroundPalette.yellow,'furniture');
}
b(swingX,1.78,swingZ,2.14,.13,.14,playgroundPalette.navy,'furniture');
for(const dx of [-.46,.46]){
  for(const off of [-.17,.17]){
    b(swingX+dx+off,1.16,swingZ,.025,1.12,.025,'#687a7f','furniture');
    b(swingX+dx+off,1.69,swingZ,.07,.08,.07,'#b1c2c6','furniture');
  }
  b(swingX+dx,.52,swingZ,.50,.085,.33,dx<0?playgroundPalette.yellow:playgroundPalette.red,'furniture');
  b(swingX+dx,.482,swingZ,.48,.045,.30,'#354c50','furniture');
  for(const off of [-.20,.20])b(swingX+dx+off,.56,swingZ,.035,.035,.32,playgroundPalette.white,'furniture');
}
block(swingX,swingZ,2.20,1.05);
// Little fictional playhouse with open railings and a flowing two-segment slide silhouette.
const slideX=-10.18,slideZ=-10.29;
for(const dx of [-.34,.34])for(const dz of [-.29,.29]){
  // Extend the decorative posts up into the sloped canopy, removing the visible gap.
  b(slideX+dx,.721,slideZ+dz,.095,1.442,.095,playgroundPalette.navy,'furniture');boxes.at(-1).fixtureFinish='play-canopy-post';
  b(slideX+dx,1.20,slideZ+dz,.14,.12,.14,playgroundPalette.yellow,'furniture');
}
b(slideX,.76,slideZ,.84,.12,.73,playgroundPalette.wood,'furniture');
b(slideX,.86,slideZ,.84,.045,.73,'#f0c990','furniture');
for(const dz of [-.32,.32]){
  b(slideX,1.02,slideZ+dz,.86,.27,.055,playgroundPalette.teal,'furniture');
  b(slideX,1.19,slideZ+dz,.86,.075,.09,playgroundPalette.white,'furniture');
  for(const dx of [-.22,0,.22])b(slideX+dx,1.06,slideZ+dz,.045,.23,.09,playgroundPalette.yellow,'furniture');
}
for(const side of [-1,1])playTilt(slideX+side*.26,1.50,slideZ,.65,.085,.86,playgroundPalette.blue,side<0?.39:-.39,0,'roof');
b(slideX,1.62,slideZ,.11,.08,.88,playgroundPalette.navy,'roof');
for(const side of [-1,1])b(slideX,1.41,slideZ+side*.37,.83,.082,.08,playgroundPalette.yellow,'roof');
// Smooth decorative slide, blue trough and rounded-looking side edges, with no climb mechanic.
for(const [x,y,w,angle] of [[slideX+.51,.71,.40,-.42],[slideX+.86,.47,.47,-.68],[slideX+1.105,.19,.28,-.45]]){
 playTilt(x,y,slideZ,w,.075,.48,'#d9b36b',angle);
 playTilt(x,y+.045,slideZ,w,.035,.38,'#e9cc84',angle);
 for(const side of [-1,1])playTilt(x,y+.085,slideZ+side*.235,w,.10,.045,playgroundPalette.navy,angle);
}
block(-9.74,slideZ,1.79,1.02);
// A painted mini hopscotch art trail below the game sign; digits are drawn in the scenery.
const digitArt=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111'];
for(let i=0;i<8;i++){
 const xx=-8.26+(i%2)*.34,zz=-10.73+Math.floor(i/2)*.34;
 b(xx,.061,zz,.31,.009,.31,[playgroundPalette.blue,playgroundPalette.yellow,playgroundPalette.red,playgroundPalette.teal][i%4],'floor');
 const pix=digitArt[i+1];for(let j=0;j<15;j++)if(pix[j]==='1')b(xx+(j%3-1)*.040,.069,zz+(Math.floor(j/3)-2)*.035,.035,.008,.031,playgroundPalette.white,'floor');
}
// Keep the previous bench footprint and walkable strip; richer slats, armrests and woven shade.
bench(-10.45,-8.66,1.84);
for(let i=0;i<4;i++)b(-10.45,.535,-8.66+(i-1.5)*.095,1.76,.035,.075,i%2?'#b78d69':'#d0aa83','furniture');
for(const side of [-1,1]){b(-10.45+side*.84,.65,-8.66,.08,.27,.08,playgroundPalette.navy,'furniture');b(-10.45+side*.84,.79,-8.66,.09,.07,.43,playgroundPalette.teal,'furniture');}
const playSignX=-8.55,playSignZ=-9.48;
solid(playSignX,.56,playSignZ,.13,1.12,.13,playgroundPalette.navy,'furniture');
b(playSignX,.16,playSignZ,.36,.15,.25,playgroundPalette.base,'furniture');
plaque(playSignX+.10,1.05,playSignZ,1,0,.98,.30,'PLAC ZABAW',P.white,playgroundPalette.teal);
plaque(playSignX+.10,.80,playSignZ,1,0,.98,.22,'KLASY • ODPOCZYNEK',P.ink,'#f7dda4');
// Relocate the entire play set together with its seats and colliders.
for(const [list,start] of playParts)for(const obj of list.slice(start)){
 obj.x=rnd(obj.x-11);obj.z=rnd(obj.z+29.65);
 if(Number.isFinite(obj.benchX))obj.benchX-=11;
}
// Fictional outdoor loop: a continuous garden walk around the invented building,
// no replication of real entry points or security layout.
b(0,-.17,18,40,.20,62,'#9cc393','floor');
for(const side of [-1,1]){
 const x=side*16.8;
 b(x,-.027,21,3.55,.055,49.5,'#c8d0bc','floor');
 b(x,.005,21,2.95,.015,48.9,'#dfe0cd','floor');
 for(let z=2;z<44;z+=2.2)b(x,.016,z,2.9,.012,.05,'#b3c5b3','floor');
 for(let z=4;z<43;z+=6.8){tree(side*19,z,1.1);b(side*19,.02,z,1.25,.04,1.25,'#8da88c','floor');}
 const edge=side>0?19.7:-26;
 block(edge,17.625,.12,57.95);
 for(const y of [.12,1.19])b(edge,y,17.625,.046,.054,57.95,'#373638');
 for(let i=0;i<=300;i++){
   const post=i%12===0;
   b(edge,.635,-11.35+i*57.95/300,post?.081:.028,post?1.27:1.04,post?.081:.028,'#393839');
 }
 room('aleja-'+(side<0?'zachod':'wschod'),'Aleja ogrodowa',side*16.8,21,6,49.5);
}
 // Street frontage. Coordinates in game metres, positive Z toward the school.
 const iron='#39383a',red='#b83c34',ivory='#fff4db';
 function paving(x,z,w,d,c,top=0){b(x,top-.045,z,w,.09,d,c,'floor');}
 paving(0,-11,156,90,'#839657',-.105);
 b(0,-.085,-20.5,152,.09,6,'#88827b','asphalt');
 paving(-4,-15.25,44,4.5,'#c9b297');
 paving(-4,-12.17,44,1.66,'#bc806b',.009);
 paving(0,-24.5,152,2,'#bb8874',.01);
 paving(21.75,6,4.1,47,'#b6a48c');
 for(const z of [-23.56,-17.44,-13.02,-11.39]){
   const len=z<-23?152:44;
   paving(len===44?-4:0,z,len,.135,'#c6bdb0',.031);
 }
 for(let x=-25;x<18;x+=.6)for(const z of [-12.18,-15.23,-24.5])
   b(x,z===-15.23?.001:.011,z,.012,.004,z===-15.23?4.3:1.55,'#997f6b');
 for(let i=1;i<26;i++)b(-4,.003,-17.45+i*.17,43.9,.005,.012,'#aa9580');
 for(let i=0;i<6;i++)paving(7.6,-18-i,3.8,.51,'#f8f2dd',-.024);
 // Four striped railings leave a clear approach to the crossing.
 for(let i=0;i<4;i++){
   const x=.1+i*1.49,z=-16.93;
   for(const dx of [-.68,0,.68]){
     b(x+dx,.54,z,.055,dx?.99:.67,.055,ivory);
     if(dx)for(const y of [.14,.55,.92])b(x+dx,y,z,.06,.18,.06,red);
   }
   for(const y of [.22,1]){b(x,y,z,1.39,.057,.058,ivory);for(const dx of [-.51,0,.51])b(x+dx,y,z,.24,.062,.062,red);}
 }
 block(2.34,-16.93,5.91,.1);
 function fence(a,end,z,c,step=.16){
   const n=Math.ceil((end-a)/2.58),w=(end-a)/n;
   block((end+a)/2,z,end-a,.1);
   for(const y of [.12,1.16])b((end+a)/2,y,z,end-a,.046,.048,c);
   for(let i=0;i<=n;i++){
     const x=a+i*w;
     b(x,.63,z,.084,1.26,.084,c);
     if(i<n)for(let j=step;j<w-.07;j+=step)b(x+j,.65,z,.027,1.05,.027,c);
   }
 }
 fence(-26,-.72,-11.35,iron);fence(1.05,19.7,-11.35,iron);
 fence(-34,34,-26,'#924938',.32);
 for(const x of [-.72,1.05]){
   block(x,-10.78,.07,1.14);b(x,.62,-10.21,.07,1.24,.07,iron);
   for(const y of [.11,1.17])b(x,y,-10.78,.04,.05,1.16,iron);
   for(let j=1;j<8;j++)b(x,.64,-11.35+j*.145,.03,1.06,.03,iron);
 }
 for(const x of [-1.17,-1.69])b(x,.95,-11.404,.4,.25,.032,x===-1.17?red:ivory);
 for(const x of [-13,-11.5])b(x,.95,-11.44,.065,1.9,.065,iron);
 b(-12.25,1.27,-11.46,1.53,1.06,.09,'#896849');
 b(-12.25,1.87,-11.46,1.76,.085,.45,iron);
 for(let i=0;i<10;i++)b(-12.82+i%5*.28,1.04+Math.floor(i/5)*.45,-11.52,.25,.39,.02,[ivory,'#edc586','#c0d0db'][i%3]);
 // Planted verge, spruce and columnar thuja.
 function evergreen(x,z,h,w){
   b(x,h*.3,z,.21,h*.6,.21,'#705441','plant');
   for(let j=0;j<7;j++){
     const r=w*(1-.135*j);
     if(h>6)for(let k=0;k<6;k++){
       const a=k*Math.PI/3+j*2.24;
       b(x+Math.cos(a)*r*.4,h*(.18+j*.115)+.11*Math.sin(a),z+Math.sin(a)*r*.4,r*.39,h*.122,r*.39,k%2?'#49643b':'#516e43','plant');
     }
     b(x,h*(.21+j*.115),z,r,h*.253,r*.96,['#365332','#425c36','#526e42'][j%3],'plant');
   }
 }
 for(const [x,z,h,w] of [[-3.65,-7,7.65,3.76],[7.25,-7.4,7.25,3.9],[4.17,-5.7,4.9,1.38],[10,-6,3.6,2.1]]){
   evergreen(x,z,h,w);block(x,z,w*.63,w*.63);
 }
 for(const side of [-1,1]){
   for(let i=0;i<12;i++){
     const x=side*(1.85+i*.39),z=-9.96+.12*Math.sin(i);
     b(x,.38,z,.7,.75,.86,'#575d31','plant');
     b(x,.735,z,.81,.39,.92,i%2?'#778043':'#69763f','plant');
   }
   block(side*4,-9.96,5,.88);
 }
 for(let i=0;i<12;i++)evergreen(24.8,-11+i*2.7,3.35+.3*Math.sin(i),2.65);
 // Low houses on the far side of the road.
 for(let i=-3;i<=3;i++){
   const x=i*16+3,w=10,h=i%2?3.5:5.7,c=i%2?'#ecd4af':'#e9c384';
   b(x,h/2,-37,w,h,10,c,'wall');
   for(let j=0;j<30;j++)b(x-4.833+j/3,h,-37,.34,Math.max(.05,6*(1-Math.abs(j-14.5)/15)),10,c,'wall');
   for(const s of [-1,1]){
     b(x+s*2.64,h+1.41,-37,6.35,.18,11,i%2?'#9c4941':'#694339','roof');boxes.at(-1).rotZ=-s*.54;
     for(const y of [1.73,h+1]){b(x+s*(y>h?1:2.65),y,-31.94,1.37,1.46,.14,ivory);b(x+s*(y>h?1:2.65),y,-31.85,1.22,1.32,.05,'#58636b','window');}
     evergreen(x+s*6,-29.4,3.7,2.3);
   }
   for(let j=-3;j<=3;j++)b(x+j*1.52,.75,-27.9,1.42,1.32,1.42,'#607338','plant');
 }
 for(const x of [-40,-12,16,44]){
   block(x,-25.72,.2,.21);b(x,4.27,-25.72,.2,8.54,.21,'#897f6c');b(x,8.12,-25.72,.12,.1,1.26,iron);
   if(x<44)for(const dz of [-.5,0,.5])for(let i=0;i<8;i++){
     const y=j=>8.21-.64*Math.sin(j*Math.PI/8);
     b(x+1.75+i*3.5,(y(i)+y(i+1))/2,-25.72+dz,3.52,.021,.021,iron);boxes.at(-1).rotZ=Math.atan((y(i+1)-y(i))/3.5);
   }
 }

 for(const side of [-1,1])for(let i=0;i<4;i++){
   const x=side*(32+i*14),h=i%2?5:3.85;
   for(let j=0;j<20;j++)b(x,h,-7.75+j*.5,9.98,6*(1-Math.abs(j-9.5)/10),.5,'#dfba91','wall');
   b(x,h/2,-3,10,h,10,i%2?'#ecd6b6':'#dcad79','wall');
   for(const k of [-1,1]){
     b(x,h+1.43,-3+k*2.7,11,.17,6.48,i%2?'#70504a':'#ab4b39','roof');boxes.at(-1).rotX=k*.54;
     for(const y of [1.32,3.8])if(y<h-.55)b(x+k*2.6,y,-8.05,1.9,1.4,.15,'#657787','window');
     evergreen(x+5*k,-11,4.35,2.62);
   }
   for(let j=0;j<7;j++)b(x-6+j*2,.84,-13,2.25,1.65,1.78,'#597644','plant');
 }
 // Blue crossing sign with triangular field and pedestrian.
 solid(5.35,1.33,-25.29,.067,2.66,.067,'#888582');
 b(5.35,2.46,-25.29,.74,.74,.06,'#194e98');
 for(let j=0;j<22;j++)b(5.35,2.19+j*.026,-25.252,.66-j*.029,.028,.018,ivory);
 b(5.35,2.56,-25.23,.068,.07,.02,iron);
 b(5.35,2.45,-25.23,.064,.16,.02,iron);
 for(const s of [-1,1])for(const y of [2.32,2.45]){b(5.35+s*.054,y,-25.229,.028,.157,.021,iron);boxes.at(-1).rotZ=s*.77;}
 block(0,-25.94,40,.12);

 block(-19.7,-18.68,.17,14.8);block(21.75,-25.94,4,.12);
 block(23.74,39,.2,130);block(19.72,66.3,.14,39.6);
 paving(21.75,58,4.1,79,'#b7aa94',-.014);
 paving(0,66,123,81,'#87985d',-.13);
 paving(-23,17,7,60,'#849956',-.055);
 block(-22.8,46.6,6.5,.15);b(-22.8,.51,46.6,6.5,1.02,.15,'#625544');
 room('rowery','Wiata i plac zabaw',-22.86,17.63,6.2,57.96);
 room('dojazd','Droga wzdłuż szkoły',21.75,30.5,4.2,113);
 // The long classroom wing faces the narrow lane.
 b(13.88,4.14,21,.11,8.28,42,'#eed7b8','wall');
 b(13.99,.36,21,.14,.72,42,'#ac8a72','wall');
 b(14.03,8.33,21,.66,.17,42.5,'#563f35','roof');
 for(const z of [.2,14,28,41.8])b(14.09,4.12,z,.114,8.24,.114,'#57453c');
 for(let i=0;i<15;i++)for(const y of [2.15,5.98]){
   const z=1.4+2.8*i;
   b(13.96,y,z,.09,2.13,1.89,'#ba9277');
   b(14.02,y,z,.08,2,1.8,'#fff5dc');
   b(14.07,y,z,.035,1.84,1.61,'#687779','window');
   b(14.1,y,z,.04,1.9,.068,'#f9f0e2');
   b(14.1,y+.46,z,.04,.074,1.75,'#f9f0e2');
   b(14.11,y-1.04,z,.36,.076,1.95,'#735e51');
 }
 for(let i=0;i<19;i++){
   const z=-9.5+5.25*i;
   b(25,.96,z,.18,2,.19,'#785b40','plant');
   b(25,2.48,z,2.47,2.94,4.87,i%2?'#475d32':'#51663b','plant');
 }
 // Covered bicycle stand and fenced bin bay
 paving(-17,-8.7,7,4.9,'#b5957c',.015);
 for(const x of [-17.2,-13.75])for(const z of [-10.65,-7.95])solid(x,1.08,z,.091,2.16,.09,'#316648');
 b(-15.47,2.17,-9.3,3.98,.14,3.16,'#753e34','roof');boxes.at(-1).rotX=.065;
 b(-15.47,1.14,-7.97,3.52,1.87,.084,'#486647');
 block(-15.47,-9.3,3.55,2.75);
 for(const z of [-9.92,-8.88]){
   for(const x of [-16.17,-14.92])for(let j=0;j<16;j++){
     const a=j*Math.PI/8;
     b(x+.36*Math.sin(a),.38+.36*Math.cos(a),z,.154,.038,.049,'#373631');boxes.at(-1).rotZ=-a;
   }
   for(const [x,y,w,angle] of [[-15.87,.42,.65,.1],[-15.72,.71,.64,-1.96],[-15.31,.63,.79,.72],[-15.52,.9,.68,.08],[-15.07,.72,.83,1.9],[-15.87,1.04,.26,0],[-15.25,1.13,.3,0]]){
     b(x,y,z,w,.049,.064,y>1?'#302e2c':z<-9?'#7db28a':'#d7c5a1');boxes.at(-1).rotZ=angle;
   }
 }
 for(const x of [-19.94,-18.68]){
   solid(x,.57,-9.4,1.06,1.14,1.23,'#bdb9ac');
   b(x,1.16,-9.4,1.13,.11,1.3,'#4e5851');
 }
 for(let i=0;i<9;i++)b(-8+i*.77,.52,-9.9,.91,.7,.76,'#637241','plant');
 block(-6.6,-9.9,3.74,.64);
 for(const z of [5,13,28,38])tree(-23,z,3);
 for(const x of [-12,-9,-5]){b(x,7.93,1.35,.49,1.52,.6,'#ddc6a9');b(x,8.74,1.35,.59,.12,.68,'#614f43');}

 room('ulica','Przejście przed szkołą',0,-24.46,39.6,2);
 room('zatoka','Chodnik i zatoka',0,-17.4,39.6,12.2);

solid(0,.35,46.6,39.6,.7,.2,'#b2c4ac');
b(0,-.027,44.1,36.8,.055,3.4,'#c8d0bc','floor');b(0,.005,44.1,35.9,.015,2.8,'#dfe0cd','floor');
for(let x=-16;x<=16;x+=2.2)b(x,.014,44.1,.05,.01,2.75,'#b3c5b3','floor');
for(const x of [-10.5,0,10.5]){tree(x,46.05,.78);b(x,.03,45.9,1.3,.055,.65,'#82a78e','floor');}
bench(-4.4,45.3,1.8);bench(4.4,45.3,1.8);
// Painted timber and a pollinator border in the fictional garden. These sit on existing
// fixtures and are static art only: no new path, seat, station or obstacle.
function gardenFinish(part,x,y,z,w,h,d,color,angle=0){
 b(x,y,z,w,h,d,color);const q=boxes[boxes.length-1];q.gardenArt=part;if(angle)q.rotZ=angle;
}
for(const x of [-4.4,4.4]){
 for(const [i,tone] of ['#ad7856','#bd8a61','#c7956d'].entries())
  gardenFinish('seat-slat',x,.531,45.3+(i-1)*.164,1.77,.018,.144,tone);
 for(const dy of [-.064,.064])gardenFinish('back-slat',x,.78+dy,45.459,1.78,.094,.023,'#bd8a61');
 for(const dx of [-.68,.68])gardenFinish('pin',x+dx,.844,45.44,.038,.038,.02,'#5b635b');
}
for(const [bed,x] of [-10.5,0,10.5].entries()){
 const z=45.9;
 gardenFinish('soil',x,.079,z,1.23,.063,.57,'#6f594b');
 for(const side of [-1,1])gardenFinish('clay-rim',x,.105,z+side*.30,1.30,.10,.045,'#c2866c');
 for(const side of [-1,1])gardenFinish('clay-rim',x+side*.626,.105,z,.048,.10,.56,'#ac705a');
 for(const [i,dx] of [-.45,-.245,.24,.455].entries()){
  const xx=x+dx,zz=z+((i+bed)%2===0?-.14:-.015),tip=[.42,.325,.345,.455][i];
  gardenFinish('stem',xx,(tip+.104)/2,zz,.025,tip-.104,.026,'#517554');
  gardenFinish('leaf',xx-.033,tip-.117,zz,.082,.14,.045,'#789269',.60);
  gardenFinish('leaf',xx+.030,tip-.156,zz+.006,.074,.12,.044,'#537955',-.62);
  if((i+bed)%2===0){
   gardenFinish('lavender',xx,tip+.018,zz,.068,.145,.070,'#8972a5',i%2?.13:-.09);
   gardenFinish('lavender-tip',xx,tip+.092,zz,.046,.065,.044,'#b3a0c9');
  }else{
   gardenFinish('daisy',xx,tip+.013,zz,.146,.039,.135,'#f8deb4');
   gardenFinish('pollen',xx,tip+.037,zz,.055,.024,.052,'#d99643');
  }
 }
}
// Invented mosaic gardens and decorative wall bands, not windows or actual building access.
for(const side of [-1,1]){
 b(side*13.85,.45,21,.07,.45,42,'#8da99e','wall');
 b(side*13.85,3.38,21,.07,.15,42,'#96b6aa','wall');
 for(let z=5;z<41;z+=7){
  b(side*13.87,1.88,z,.09,1.35,2.60,'#d7e4dc','wall');
  for(let i=0;i<5;i++){const y=1.48+i*.19;for(let j=0;j<7;j++)if((i+j)%3!==1)b(side*13.94,y,z+(j-3)*.33,.028,.15,.25,['#8ab5a4','#ded0a0','#83a9bf'][(i+j)%3],'wall');}
  b(side*14.25,.13,z,.44,.25,.95,'#ad9b7c','furniture');
  b(side*14.25,.27,z,.40,.05,.91,'#795d49','furniture');
  for(let k=0;k<4;k++){const zz=z+(k-1.5)*.21;b(side*14.25,.42,zz,.20,.27,.25,'#78a776','plant');b(side*14.25,.58,zz,.12,.08,.13,['#e2ae74','#e8cfd2','#dba3a2','#f2d881'][k],'furniture');}
 }
}
b(0,.52,42.15,27.3,.52,.06,'#91aa9e','wall');b(0,3.39,42.15,27.3,.13,.06,'#96b6aa','wall');
// Four hand-painted botanical panels: each same-colour run is a single mesh.
const gardenTiles=['...ppp...','..ppcpp..','...ppp...','.....g...','.gg..g...','..gg.ggg.','...gggg..','.....g...'];
for(const [i,x] of [-9,-3,3,9].entries()){
 b(x,1.9,42.17,2.64,1.35,.09,'#e1e4d0','wall');
 const pigments={g:['#5f806c','#527b71'][i%2],p:['#b89fbd','#d6997d','#d5ac63','#91abb3'][i],c:'#806246'};
 for(const [r,row] of gardenTiles.entries()){
  const pattern=i%2?row.split('').reverse().join(''):row;
  for(const m of pattern.matchAll(/([gpc])\1*/g)){
   const n=m[0].length;
   gardenFinish('botanical-tile',x+(m.index+(n-1)/2-4)*.231,2.425-r*.15,42.231,n*.231-.014,.137,.025,pigments[m[1]]);
  }
 }
}
room('ogrod-zaciszny','Ogród szkolny (fikcyjny)',0,44.25,39.2,4.5);
point('ogrod-odpoczynek','rest','Ogród • odpoczynek',0,43.8,1.5,'Fikcyjna zielona strefa przerwy. Odpocznij lub obejdź budynek wirtualną alejką.');
// Warm plaster and recessed window panels.
// This is a new, invented elevation; the openings and all collision footprints stay fictional and unchanged.
const exterior={cream:'#f3dbbb',inset:'#d99e83',salmon:'#bc866b',base:'#b99177',white:'#fbf7f0',frame:'#e9e9de',glass:'#a6bac0',roof:'#724c40',roofAlt:'#694937',trim:'#654336'};
function exteriorWindow(x,y,w,h){
  b(x,y,-.134,w+.27,h+.27,.054,exterior.inset,'wall');
  b(x,y,-.178,w,h,.10,exterior.white,'window');
  for(const zOff of [-1,1]){
    const xx=x+zOff*(w*.235);b(xx,y,-.239,w*.435,h-.18,.032,exterior.glass,'window');
  }
  b(x,y,-.267,.070,h-.06,.05,exterior.white);b(x,y+.12,-.267,w-.06,.061,.05,exterior.frame);
  b(x,y-h/2-.075,-.255,w+.18,.115,.26,exterior.white);
}
for(const side of [-1,1]){
  solid(side*(W+1.55)/2,H/2,0,W-1.55,H,.22,exterior.cream);
  b(side*(W+1.55)/2,.30,-.16,W-1.55,.61,.145,exterior.base);
  b(side*(W+1.55)/2,.675,-.134,W-1.55,.12,.064,exterior.salmon);
  for(const x0 of [4.1,7.1,10.1])exteriorWindow(side*x0,2.0,2.13,1.44);
  b(side*13.39,1.88,-.135,.44,3.54,.06,exterior.inset,'wall');
  b(side*1.59,1.53,-.075,.20,3.1,.38,exterior.trim,'door');b(side*1.41,1.50,.20,.16,2.96,.28,exterior.white,'door');
  // Existing thin canopy supports keep their collision footprints.
  solid(side*2.35,1.54,-1.62,.16,3.1,.16,exterior.cream,'door');
}
b(0,3.27,-.82,5.24,.22,2.15,exterior.roof,'roof');b(0,3.40,-1.83,5.24,.16,.13,exterior.trim,'roof');b(0,3.61,0,27.7,.24,.47,exterior.cream,'roof');b(0,3.28,0,3.1,.73,.23,exterior.cream,'wall');

// Recessed side doorway beneath the gable
b(-8.52,1.52,-.34,2.94,3.04,.24,'#d5af8e','wall');
b(-8.52,1.14,-.49,1.62,2.28,.13,'#523c33','door');
for(const x of [-8.88,-8.16])b(x,1.54,-.58,.58,1.08,.06,'#544e49','window');
b(-8.52,2.99,-1.23,3.54,.12,2.24,'#86594b','roof');
for(const x of [-10.1,-6.94])solid(x,1.5,-2.19,.068,3,.068,'#897263','door');
for(const x of [-8.59,-5.59,5.59,8.59])b(x,2,-.144,.78,1.6,.06,exterior.inset,'wall');
for(const x of [-1.97,1.97])b(x,1.55,-.16,.71,3.09,.09,'#93654d','wall');
b(-2.61,2.4,-.23,.69,.34,.06,'#ad3328');
for(const x of [-12.9,12.9])b(x,1.9,-.24,.095,3.8,.1,'#67473c');
for(const x of [-2.17,2.17]){
 b(x,2.84,-1.7,.04,1.31,.04,'#71523e');boxes.at(-1).rotX=-.52;
 for(let j=0;j<2;j++)b(x,3.04-j*.21,-1.91,.54,.212,.04,j?'#c32937':'#fffdf2');
}
plaque(0,3.45,-1.94,0,-1,5.22,.55,'SZKOŁA • JUTRZENKA',exterior.white,exterior.roof);plaque(-3.0,1.85,-.31,0,-1,1.35,.70,'SZKOŁA',exterior.trim,exterior.cream);
point('wejscie','entrance','Wejdź do szkoły',0,-.88,1.95,'Przed Tobą przestronny hol. Za drzwiami zaczyna się Twój szkolny dzień.');
room('dziedziniec','Dziedziniec',0,-5.65,39.6,11.3);room('hol','Aleja pracowni',0,21,5.7,42);
b(0,-.035,21,2*C,.075,42,'#e6d9ba','floor');b(0,.008,21,1.35,.022,41.7,'#ede1c5','floor');for(const x of [-2.02,2.02])b(x,.012,21,.07,.025,41.7,'#78978a','floor');
b(0,H+.05,21,2*C+.08,.15,42,'#f3eddf','roof');
const spec=[
 {k:'mechanika',label:'Atelier liczb i ruchu',s:-1,i:0,c:'#3f8890',subjects:[['math','Matematyka'],['physics','Fizyka']],m:'lab',code:'01'},
 {k:'slowo',label:'Studio słowa',s:1,i:0,c:'#ad685d',subjects:[['polish','Język polski'],['english','Język angielski']],m:'lang',code:'02'},
 {k:'natura',label:'Laboratorium natury',s:-1,i:1,c:'#5b9475',subjects:[['chemistry','Chemia'],['biology','Biologia']],m:'science',code:'03'},
 {k:'agora',label:'Pracownia obywatelska',s:1,i:1,c:'#aa804c',subjects:[['history','Historia'],['civics','Wiedza o społeczeństwie']],m:'history',code:'04'},
 {k:'kod',label:'Laboratorium kodu',s:-1,i:2,c:'#527da6',subjects:[['it','Informatyka']],m:'tech',code:'05'},
 {k:'sztuka',label:'Scena i kolor',s:1,i:2,c:'#91698c',subjects:[['art','Plastyka'],['music','Muzyka']],m:'art',code:'06'},
 {k:'atlas',label:'Pracownia atlasów',s:-1,i:3,c:'#4d8c83',subjects:[['geography','Geografia']],m:'map',code:'07'},
 {k:'ruch',label:'Sala ruchu',s:1,i:3,c:'#b97c51',subjects:[['pe','Wychowanie fizyczne']],m:'gym',code:'08'},
 {k:'stolowka',label:'Stołówka pod lipą',s:-1,i:4,c:'#ad794c',subjects:[],m:'food',code:'09'},
 {k:'czytelnia',label:'Biblioteka i czytelnia',s:1,i:4,c:'#6a829c',subjects:[],m:'library',code:'10'}
];
const leaf=['#7b9f82','#d0a570','#d08976','#8ba4c0','#f0cd88','#ad97a9'];
function bookcase(x,z,s,len=2.4){b(x,1.0,z,.55,2,len,P.edg);b(x-s*.28,1.0,z,.05,1.92,len-.12,P.navy);for(let k=0;k<3;k++){const y=.37+k*.54;b(x-s*.27,y,z,.22,.07,len,P.wood);for(let j=0;j<7;j++){const h=.26+((j*5+k*3)%6)*.026;const zp=z-len*.42+(j+.1)*len*.12;b(x-s*.35,y+.04+h/2,zp,.10,h,.14+.019*(j%3),leaf[(j+3*k)%6]);}}block(x,z,.72,len);}
function classBoard(s,z,c,caption){const x=s*(W-.19);b(x,1.70,z,.16,1.60,3.52,'#48605c','board');b(x-s*.095,1.70,z,.045,1.44,3.37,'#31665e','board');b(x-s*.14,.91,z,.23,.05,3.52,P.wood);plaque(x-s*.12,1.83,z,-s,0,2.98,.54,caption,'#f6edd6','#31665e');for(let i=0;i<3;i++)b(x-s*.14,1.39-i*.095,z-.31+i*.08,.03,.021,1.32-i*.19,'#9bc7ad','board');}
function windowPlane(s,z,y=1.98){const x=s*(W-.12);b(x,y,z,.12,1.47,1.73,P.navy,'window');b(x-s*.08,y,z,.06,1.31,1.57,'#adced4','window');b(x-s*.133,y,z,.04,1.31,.064,P.white,'window');b(x-s*.15,y+.18,z,.04,.055,1.6,P.white,'window');b(x-s*.13,y-.76,z,.27,.10,1.82,P.white);}
function littleMap(x,z,s){b(x,1.82,z,2.04,1.29,.085,'#728e9b','board');b(x,1.82,z+s*.065,1.93,1.17,.055,'#b7d5d9','board');for(const [dx,dy,w,h] of [[-.5,.10,.60,.39],[-.12,.28,.46,.31],[.22,.03,.73,.37],[.51,-.14,.36,.25],[-.28,-.35,.23,.28]])b(x+dx,1.82+dy,z+s*.107,w,h,.025,'#82a778','board');}
function laptop(x,z,s){b(x,.89,z,.43,.045,.53,'#344e5b');b(x+s*.16,1.08,z,.07,.38,.50,'#2d4353');b(x+s*.12,1.09,z,.018,.30,.42,'#89bfc3','light');}
function lamp(x,z){
 // Mount extends into the ceiling plane, diffuser sits flush against the underside.
 b(x,H-.085,z,1.7,.17,.35,'#d4d0c4','light');boxes.at(-1).fixtureFinish='ceiling-mount';
 b(x,H-.185,z,1.55,.04,.24,'#fff2d6','light');boxes.at(-1).fixtureFinish='ceiling-diffuser';
}
function station(r,sub,j){const [id,label]=sub;const z=(r.i+.5)*S+(r.subjects.length===2?(j?1.84:-1.84):0);const x=r.s*(W-2.22);point(id,'lesson',label,x,z,1.77,`${r.label} · przy tym stanowisku rozpoczniesz lekcję: ${label}.`,id);const boardX=r.s*(W-.22);if(r.subjects.length===2){plaque(boardX,1.36,z,-r.s,0,1.43,.32,label,P.white,r.c);} }
for(const r of spec){
  const {s,c,m}=r,zc=(r.i+.5)*S,z0=r.i*S,x=s*(W+C)/2,ww=W-C,z1=z0+S;
  room(r.k,r.label,x,zc,ww,S,r.subjects[0]?.[0],s*Math.PI/2);
  b(x,-.034,zc,ww,.073,S,m==='gym'?'#d9b786':r.i%2?'#e6dfc7':'#ead8ba','floor');
  b(x,H+.08,zc,ww,.18,S,'#f1e9d8','roof');
  const corridorHalf=(S-2.85)/2;
  for(const zWall of [z0+corridorHalf/2,z1-corridorHalf/2]){
    solid(s*C,1.80,zWall,.18,3.60,corridorHalf,P.milk);b(s*(C-.105),.42,zWall,.045,.84,corridorHalf,c);b(s*(C-.14),.88,zWall,.04,.055,corridorHalf,P.wood);
  }
  b(s*C,3.23,zc,.21,.76,2.85,P.milk,'wall');
  for(const dz of [-1.40,1.40])b(s*C,1.40,zc+dz,.26,2.80,.085,c,'door');b(s*C,2.82,zc,.26,.095,2.88,c,'door');
  plaque(s*(C-.16),2.52,zc-2.40,-s,0,1.55,.40,r.subjects.length?r.subjects.map(a=>a[1]).join(' / '):r.label,P.white,P.navy);plaque(s*(C-.18),3.12,zc,-s,0,2.48,.46,r.label,P.white,c);
  // Wayfinding badge perpendicular to corridor, visible on approach in either direction.
  b(s*(C-.42),2.42,zc-1.42,.67,.48,.12,c,'sign');plaque(s*(C-.42),2.42,zc-1.49,0,-1,.59,.42,r.code,P.white,c);plaque(s*(C-.42),2.42,zc-1.34,0,1,.59,.42,r.code,P.white,c);
  solid(s*W,H/2,zc,.22,H,S,P.milk);b(s*(W-.15),.41,zc,.09,.82,S,'#d7c6a9');
  if(r.i>0)solid(x,H/2,z0,ww,H,.15,P.milk);
  if(r.i===4)solid(x,H/2,z1,ww,H,.19,P.milk);
  for(const dz of [-2.86,2.86])windowPlane(s,zc+dz);
  lamp(x,zc-2.30);lamp(x,zc+2.30);
  if(m==='food'){
    for(const z of [zc-2.35,zc+2.35]){table(s*6.4,z,1.53,1.13,'#ceb16e');chair(s*7.52,z,s,'#6e9a80');chair(s*5.26,z,-s,'#6e9a80');}
    solid(s*11.83,.54,zc,1.12,1.08,4.0,'#548c7d','furniture');b(s*11.83,1.11,zc,1.25,.12,4.14,'#efe5c8');b(s*11.8,1.68,zc,.56,.11,3.22,P.steel);for(const dz of [-1.38,1.38])b(s*11.85,1.39,zc+dz,.07,.61,.07,P.steel);
    for(const dz of [-.9,0,.9])b(s*11.70,1.21,zc+dz,.63,.08,.56,'#b4c6c2');classBoard(s,zc,c,'MENU DNIA');point('bufet','snack','Odwiedź stołówkę',s*10.0,zc,1.9,'Na ladzie czeka drugie śniadanie. Usiądź na chwilę podczas przerwy.');
  }else if(m==='library'){
    for(const dz of [-2.6,2.6]){bookcase(s*10.9,zc+dz,s,2.48);table(s*6.0,zc+dz,1.38,.8,'#d4b68c');chair(s*7.07,zc+dz,-s);}
    classBoard(s,zc,c,'KLUB CZYTELNIKA');point('biblioteka','library','Wybierz książkę',s*9.68,zc,2.0,'Regały, wygodne miejsce i chwila ciszy. Tu zaczyna się czytelnicza przerwa.');
    point('cisza','rest','Usiądź w czytelni',s*5.8,zc+.90,1.25,'Stolik czytelniczy z widokiem na mały księgozbiór.');
  }else if(m==='gym'){
    b(s*8.15,.016,zc,7.65,.022,5.9,'#c6a37a','floor');for(const off of [-2.75,2.75])b(s*8.15,.031,zc+off,7.2,.015,.075,P.white,'floor');for(const off of [-3.60,0,3.60])b(s*8.15+off,.031,zc,.075,.015,5.54,P.white,'floor');
    for(const dx of [-.65,.65]){b(s*8.15+dx,.033,zc,.06,.017,1.3,'#f2cd72','floor');b(s*8.15,.033,zc+dx,1.3,.017,.06,'#f2cd72','floor');}
    // Keep both decorative wall-bar silhouettes on the plaster between the central
    // sports display and windows, rather than visibly crossing the glass.
    for(const dz of [-1.28,1.28]){
      for(const t of [-.60,.60]){b(s*(W-.18),1.2,zc+dz+t,.15,2.4,.085,P.edg);boxes.at(-1).fixtureFinish='gym-wall-bar';}
      for(let i=0;i<8;i++){b(s*(W-.30),.32+.25*i,zc+dz,.09,.066,1.23,P.wood);boxes.at(-1).fixtureFinish='gym-wall-bar';}
    }
    b(s*(W-.48),2.57,zc,.09,.80,1.13,P.white,'board');b(s*(W-.57),2.47,zc,.04,.27,.39,P.brick,'board');b(s*(W-.74),2.18,zc,.36,.065,.37,'#bb6a43','furniture');
    point('szatnia-klub','gym','Przerwa na rozruch',s*5.85,zc-1.2,1.65,'Na linii bocznej czeka krótka aktywność przerwowa.');
  }else{
    // Desks are islands with clear aisles and a continuous cross-room path on the centre line.
    for(const row of [5.65,8.48])for(const dz of [-2.35,2.35]){
      const tx=s*row,tz=zc+dz;table(tx,tz,.81,1.55,m==='science'?'#c4c6b4':'#cca273');chair(tx-s*.76,tz,s,m==='tech'?'#8aa5be':'#9daf9a');
      if(m==='tech')laptop(tx,tz,s);else if(m==='science'){b(tx,.99,tz+.23,.17,.32,.16,'#82acac');b(tx,1.20,tz+.23,.087,.11,.08,'#a8c5c6');b(tx,.903,tz-.22,.28,.11,.24,'#cba77e');}else if(m==='art'){b(tx,.853,tz,.50,.025,.42,'#fff5dc');b(tx,.885,tz+.12,.29,.018,.035,c);}else{b(tx,.86,tz+.22,.31,.04,.39,leaf[r.i%leaf.length]);}
    }
    classBoard(s,zc,c,({science:'LABORATORIUM',lab:'F = m · a',tech:'ALGORYTM',lang:'SŁOWA / WORDS',map:'KIERUNKI ŚWIATA',history:'OŚ CZASU',art:'BARWY I DŹWIĘKI'})[m]);
    if(m==='lang')bookcase(s*11.75,zc+3.46,s,1.12);
    if(m==='map'){littleMap(s*7.65,z1-.15,-1);plant(s*12.7,zc+3.26,.84);}
    if(m==='history'){b(s*8.46,1.86,z1-.14,4.24,.065,.055,c,'board');for(let i=0;i<5;i++)b(s*(6.55+.93*i),1.90,z1-.17,.13,.22,.07,leaf[i],'board');}
    if(m==='art'){for(let i=0;i<5;i++)b(s*(6.5+.8*i),1.69+.07*(i%2),z1-.13,.62,.80,.08,leaf[i],'board');}
    if(m==='lab'){for(let i=0;i<5;i++)b(s*(9.41-i*.24),1.44+i*.11,z1-.14,.13,.26+i*.22,.08,leaf[i],'board');}
  }
  r.subjects.forEach((sub,j)=>station(r,sub,j));
}
// A single recognisable exhibit per studio. Built from small components so rooms do not differ merely by labels.
for(const r of spec){
  const s=r.s,zc=(r.i+.5)*S,tx=s*8.46,tz=zc-2.35,zback=r.i*S+.18;
  if(r.m==='lab'){
    // Newton's cradle on the back bench: five small weights on a fixed frame.
    b(tx,.91,tz,.53,.05,.97,P.edg);for(const j of [-1,1]){b(tx+s*.17,1.15,tz+j*.41,.055,.5,.055,P.steel);}b(tx+s*.17,1.41,tz,.055,.05,.85,P.steel);
    for(let i=0;i<5;i++){b(tx+s*.17,1.26,tz+(i-2)*.145,.021,.24,.018,P.ink);b(tx+s*.17,1.08,tz+(i-2)*.145,.12,.15,.13,'#abb8bb');}
  }else if(r.m==='science'){
    // Microscope: base, angled-looking stepped stand, optical tube, stage and slide.
    b(tx,.89,tz+.52,.35,.052,.32,P.navy);b(tx+s*.11,1.09,tz+.52,.075,.36,.076,P.steel);b(tx+s*.04,1.29,tz+.52,.20,.07,.07,P.steel);b(tx-s*.05,1.29,tz+.52,.078,.24,.078,P.ink);b(tx,1.04,tz+.52,.24,.037,.24,P.steel);b(tx-s*.02,1.068,tz+.51,.14,.012,.07,P.sky);
  }else if(r.m==='art'){
    // Portable music keyboard on its stand, with real-looking key groupings.
    const kx=s*9.7,kz=zback+.48;table(kx,kz,1.80,.55,'#49575d',.84);for(let i=0;i<14;i++){b(kx-.75+i*.115,.906,kz+.035,.105,.065,.37,'#efe8d9');if([0,1,3,4,5].includes(i%7))b(kx-.695+i*.115,.964,kz-.037,.055,.058,.22,P.ink);}b(kx,.99,kz-.195,1.62,.16,.07,'#476062');
  }else if(r.m==='tech'){
    const sx=s*12.98,sz=zc-3.49;solid(sx,.67,sz,.59,1.34,.71,'#586b6f','furniture');for(let i=0;i<5;i++){b(sx-s*.31,.31+i*.195,sz,.04,.13,.61,P.navy);b(sx-s*.335,.31+i*.195,sz+.19,.02,.042,.042,i%2?P.mint:P.sun,'light');}
  }else if(r.m==='map'){
    // Small layered relief model on a geography desk, representing contours, not a local map.
    for(let j=0;j<4;j++)b(tx+s*(j*.025-.05),.877+j*.054,tz+j*.035,.57-j*.115,.052,.79-j*.163,['#a0af79','#90a275','#b4a577','#d2ba92'][j]);
  }else if(r.m==='history'){
    // Archival drawers and selected volumes at the back wall.
    const ax=s*11.05,az=zc-3.53;solid(ax,.48,az,1.9,.96,.53,'#bf9d75','furniture');for(const off of [-.47,.47])for(const h of [.31,.69]){b(ax+off,h,az+.29,.87,.32,.05,'#b68b65');b(ax+off,h+.035,az+.327,.20,.049,.03,P.steel);}
  }else if(r.m==='lang'){
    const px=s*8.1;for(let i=0;i<3;i++){b(px+(i-1)*.84,1.80,zback,.69,.90,.08,['#b1b9ab','#ded0aa','#bbaba6'][i],'board');b(px+(i-1)*.84,1.84,zback+.06,.57,.72,.035,P.paper,'board');for(let j=0;j<4;j++)b(px+(i-1)*.84,2.01-j*.083,zback+.09,.38-j*.038,.02,.014,'#818f84','board');}
  }
}
// Classroom micro-stories: chalk exercises, school supplies and signs for fictional clubs.
const boardNotes={lab:['3√8 = 6√2','v = s : t'],lang:['Describe your day.','Opowiedz własnymi słowami.'],science:['H₂O · NaCl · CO₂','Komórka to jednostka życia.'],history:['FAKT  /  OPINIA','ŹRÓDŁA I CHRONOLOGIA'],tech:['Wczytaj → Oblicz → Wypisz','Algorytm = plan działania'],art:['Barwy ciepłe i chłodne','Rytm · Tempo · Dynamika'],map:['Skala 1 : 100 000','Północ ↑'],food:['PRZERWA NA POSIŁEK','Pamiętaj o wodzie.'],library:['ZNAJDŹ DOBRĄ KSIĄŻKĘ','Wybierz jeden rozdział.']};
function notebook(x,z,seed){const page='#f6edd8',cover=leaf[seed%leaf.length];b(x,.86,z,.38,.04,.48,cover);b(x-.09,.888,z,.18,.019,.442,page);b(x+.09,.888,z,.183,.017,.444,page);for(let n=0;n<3;n++)b(x+.09,.899,z+.086-n*.07,.13,.004,.014,'#b4bdb4');b(x-.11,.908,z+.02,.020,.023,.34,'#c7a969');b(x-.11,.909,z+.193,.023,.022,.025,'#394e51');}
for(const r of spec){
  const zc=(r.i+.5)*S, s=r.s;
  b(s*3.4,.016,zc,1.08,.017,2.4,r.c,'floor');b(s*3.4,.029,zc,1.0,.008,2.23,'#d7c7a9','floor');
  if(boardNotes[r.m]){const xx=s*(W-.35);for(let j=0;j<2;j++)plaque(xx,1.38-j*.31,zc,-s,0,2.02,.245,boardNotes[r.m][j],P.white,'#31665e');}
  if(r.m==='lab'||r.m==='lang'||r.m==='history'||r.m==='art'||r.m==='map')notebook(s*5.61,zc-2.57,r.i);
}
// Optional practicum stations; exercise logic runs in the UI, never in the decorative models.
// Practice tables sit outside the central walking alleys. Their signs face the approach point.
function workshop(id,activitySlug,label,x,z,sx,sz,accent,heading,subheading,description){
  interactables.push({id,kind:'activity',activitySlug,label,x,z,radius:1.55,description});
  table(sx,sz,1.30,.64,'#dac59a',.82);
  b(sx,.873,sz,1.20,.023,.55,accent,'board');
  const face=z>sz?1:-1,back=sz-face*.24;
  for(const off of [-.51,.51])b(sx+off,1.09,back,.055,.49,.055,P.steel);
  plaque(sx,1.43,back,0,face,1.32,.30,heading,P.white,accent);
  plaque(sx,1.16,back,0,face,1.32,.22,subheading,P.ink,'#eadcc0');
  // Low, readable floor marker is not a collider and remains separate from the furniture footprint.
  b(x,.019,z,1.09,.013,.88,accent,'floor');b(x,.031,z,1.0,.009,.78,'#e1d8be','floor');
  b(x,.038,z-.32,.91,.008,.035,accent,'floor');
}
workshop('warsztat-obwod','circuit','Warsztat obwodów',-6.92,12.6,-6.92,13.92,'#347f84','OBWÓD • 3 V','Symulacja edukacyjna','Otwórz wirtualny model obwodu niskonapięciowego. To symulacja komputerowa, bez podłączania prawdziwych urządzeń.');
// An abstract teaching exhibit: coloured circuit icons fitted to a flat model board; no mains equipment.
const pcbX=-6.92,pcbZ=13.92;
b(pcbX,.902,pcbZ,1.00,.035,.43,'#324f49','board');
for(const dx of [-.41,.41])b(pcbX+dx,.928,pcbZ,.025,.018,.32,'#d7c592','board');
for(const dz of [-.15,.15])b(pcbX,.928,pcbZ+dz,.83,.018,.025,'#d7c592','board');
b(pcbX-.33,.970,pcbZ-.12,.23,.09,.19,'#496daa');b(pcbX-.385,1.023,pcbZ-.07,.035,.024,.044,P.sun);b(pcbX-.27,1.023,pcbZ-.07,.037,.024,.044,'#babab0');
b(pcbX-.05,.968,pcbZ+.15,.23,.069,.10,'#b9a776');for(const off of [-.06,.02,.08])b(pcbX+off,1.007,pcbZ+.15,.024,.009,.099,P.ink);
b(pcbX+.37,.936,pcbZ+.04,.14,.08,.14,'#688b9b');b(pcbX+.37,1.01,pcbZ+.04,.14,.10,.14,'#efd28b','light');
b(pcbX+.13,.948,pcbZ-.15,.13,.06,.10,'#c7ccb6');b(pcbX+.13,1.01,pcbZ-.15,.05,.058,.10,P.steel);
// Reading, speaking and numeracy as optional visits in three other rooms.
workshop('warsztat-czytelnia','library','Warsztat katalogu książek',8.78,35.55,8.78,34.24,'#667d96','KATALOG KSIĄŻEK','Tytuł • Autor • Dział','Odkryj dział czytelniczy i rozwiąż krótkie zadanie z katalogiem biblioteki.');
for(let k=0;k<4;k++){const x=8.78-.33+(k%2)*.34,z=34.24+.07-(k%2)*.18,y=.91+.047*Math.floor(k/2);b(x,y,z,.30,.043,.23,leaf[(k+2)%6]);b(x,y,z+.09,.26,.025,.04,'#f1e5c9');}
b(9.23,.936,34.26,.19,.075,.29,P.navy);for(let n=0;n<3;n++)b(9.23,.978,34.19+n*.07,.144,.012,.044,'#f0e2c2');
workshop('warsztat-angielski','english','Warsztat rozmówek angielskich',6.9,4.2,6.9,5.63,'#a46762','ENGLISH • DIALOG','Speaking practice','Rozwiąż krótką interaktywną rozmówkę w języku angielskim, we własnym tempie.');
for(const off of [-.36,.0,.36]){b(6.9+off,.9,5.69,.29,.021,.27,'#f8eaca');for(let n=0;n<3;n++)b(6.9+off,.914,5.64+n*.045,.19-n*.029,.008,.014,'#9b988b');}b(6.67,.927,5.80,.21,.022,.021,'#cf985b');
workshop('warsztat-stolowka','canteen','Warsztat zakupów na przerwie',-9.08,35.75,-9.08,34.34,'#a17645','BUDŻET ŚNIADANIA','Planowanie zakupów','Ćwicz dodawanie cen, procenty i planowanie szkolnej przekąski w fikcyjnym bufecie.');
b(-9.08,.907,34.41,1.06,.045,.36,'#758c91','board');for(const off of [-.43,.43])b(-9.08+off,.934,34.41,.08,.042,.28,'#567788');
b(-9.24,.961,34.41,.27,.055,.23,'#d5a367');b(-9.24,.995,34.41,.245,.031,.204,'#92a875');b(-9.24,1.024,34.41,.26,.039,.209,'#e4b979');
b(-8.79,1.008,34.41,.115,.22,.115,'#91bacb');b(-8.79,1.145,34.41,.10,.055,.10,'#47798c');b(-9.58,.953,34.41,.13,.07,.13,'#c8865d');
// Blackboards: prompts cue a method rather than reveal the answers to practice questions.
const teachingPrompts={lab:'Co jest dane?  •  Jaki wzór?',lang:'Find the evidence in the text.',science:'Zapisz obserwację i wniosek.',history:'Kiedy? Gdzie? Dlaczego?',tech:'Czy algorytm działa dla każdego przypadku?',art:'Porównaj kształt, barwę i rytm.',map:'Kierunek, odległość, skala.'};
for(const r of spec){
  const s=r.s,z0=r.i*S,zc=(r.i+.5)*S;
  if(teachingPrompts[r.m])plaque(s*6.86,2.77,z0+.145,0,1,2.72,.38,teachingPrompts[r.m],P.ink,'#d9cfb3');
  // Compact heat-radiator casings tucked into the existing wall and window margins.
  if(!['gym','food','library'].includes(r.m))for(const dz of [-2.86,2.86]){
    const xx=s*(W-.19),zz=zc+dz;solid(xx,.37,zz,.17,.48,1.40,'#d6d2c4','furniture');
    for(let n=0;n<5;n++)b(xx-s*.092,.38,zz-.54+n*.27,.025,.35,.075,'#ebe6d7');
    b(xx-s*.054,.628,zz,.27,.04,1.44,'#e6e1d2');
  }
  // Lower teaching furniture receives a single coloured filing tray at a safe corner, not in an aisle.
  if(['science','lab','history','art','map','lang'].includes(r.m)){
    const tx=s*5.65,tz=zc+2.35;b(tx,.867,tz+.47,.52,.06,.26,r.c);b(tx,.912,tz+.47,.46,.03,.20,'#eee4c9');
  }
}
// Additional lesson annexes in the existing fictional studios. No room geometry is relocated.
// A compact teaching desk and a face-on sign make each new lesson easy to find on foot.
function lessonAnnex(id,label,x,z,s,tableX,accent,heading,sub,description){
  point(id,'lesson',label,x,z,1.50,description,id);
  table(tableX,z,.74,1.23,'#d7ba8e',.82);
  b(tableX,.875,z,.69,.020,1.18,accent,'board');
  const back=tableX+s*.28;
  for(const dz of [-.50,.50])b(back,1.22,z+dz,.052,.74,.052,P.steel);
  plaque(back,1.59,z,-s,0,1.23,.31,heading,P.white,accent);
  plaque(back,1.32,z,-s,0,1.23,.21,sub,P.ink,'#eee4c9');
  b(x,.020,z,.91,.012,.90,accent,'floor');b(x,.031,z,.78,.009,.77,'#e6d9bb','floor');
  b(x+s*.36,.039,z,.045,.009,.75,accent,'floor');
}
lessonAnnex('german','Język niemiecki',10.04,4.2,1,11.67,'#8e6959','DEUTSCH','Język niemiecki','Studio słowa · przy tym stanowisku rozpoczniesz lekcję języka niemieckiego.');
// Simple vocabulary cards with local, clearly labelled motifs (no personal information).
for(let i=0;i<3;i++){const z=4.2+(i-1)*.35;b(11.62,.908,z,.36,.025,.27,'#f8edd3');for(let j=0;j<3;j++)b(11.62,.926,z-.075+j*.072,.23-j*.042,.008,.014,'#9b9180');}
b(11.45,.95,3.83,.08,.105,.15,'#796d61');b(11.45,1.007,3.83,.08,.015,.15,'#d4ba91');
lessonAnnex('technology','Technika',-10.04,24.30,-1,-11.67,'#557e87','TECHNIKA','Projekt • Materiały • BHP','Laboratorium kodu · poznaj rysunek techniczny, materiały oraz bezpieczne planowanie pracy.');
// Miniature craft sample and schematic sheet. Decoration, not machinery.
b(-11.67,.907,24.15,.45,.026,.55,'#e7e2cc');for(let j=0;j<4;j++)b(-11.67,.925,24.01+j*.088,.31,.008,.014,'#a6b0a9');
b(-11.84,.951,24.58,.22,.115,.22,'#ac8c68');b(-11.84,1.045,24.58,.16,.078,.16,'#c7ab80');b(-11.84,1.106,24.58,.11,.050,.11,'#ded1ab');
b(-11.45,.930,24.17,.036,.045,.53,'#bf985f');for(let j=0;j<6;j++)b(-11.45,.956,23.96+j*.077,.037,.008,.013,P.ink);
lessonAnnex('religion','Religia',10.04,12.6,1,11.67,'#9d8760','RELIGIA','Wartości • Kultura','Pracownia obywatelska · dodatkowe stanowisko do samodzielnego wyboru, poświęcone religii i dziedzictwu kulturowemu.');
// Open book and a quiet discussion aid. This fictional classroom does not stand for a real school's practice.
b(11.63,.90,12.6,.47,.03,.62,'#9d8760');for(const off of [-.145,.145]){b(11.63,.924,12.6+off,.41,.023,.276,'#f5e6ca');for(let j=0;j<3;j++)b(11.63-.11+j*.10,.94,12.6+off,.018,.012,.19,'#b3a78e');}b(11.63,.948,12.6,.42,.015,.014,'#bd885e');
// Wayfinding supplements on the hall-facing wall; the earlier room labels are left untouched.
plaque(C-.17,1.80,1.96,-1,0,1.14,.28,'+ Deutsch',P.white,'#8e6959');
plaque(-C+.17,1.80,18.76,1,0,1.14,.28,'+ Technika',P.white,'#557e87');
plaque(C-.17,1.80,10.36,-1,0,1.14,.28,'+ Religia',P.white,'#9d8760');
// Everyday school motifs: colourful exhibition boards, low-key hydration station and chalk recess marking.
plaque(C-.15,1.88,16.98,-1,0,1.50,.41,'GALERIA • KLASA VIII',P.white,'#ad7f66');
for(let n=0;n<3;n++){
  const zz=16.48+n*.48;b(C-.13,1.37,zz,.07,.45,.40,'#eee3ca','board');b(C-.175,1.38,zz,.022,.34,.29,leaf[(n+3)%leaf.length],'board');
  b(C-.19,1.31,zz-.055,.015,.14,.12,'#d4bea0','board');b(C-.19,1.45,zz+.05,.015,.13,.09,P.mint,'board');
}
// Wall-mounted fountain casing remains away from door openings and all activity centres.
const waterX=-2.50,waterZ=17.60;solid(waterX,.48,waterZ,.51,.96,.46,'#9cb9b6','furniture');
b(waterX+.02,1.00,waterZ,.60,.115,.55,'#c3d1c9');b(waterX+.04,1.06,waterZ,.38,.04,.32,'#698f95');b(waterX-.11,1.15,waterZ+.14,.052,.16,.065,P.steel);b(waterX,1.21,waterZ+.14,.19,.05,.058,P.steel);
plaque(-C+.16,1.74,waterZ,1,0,1.03,.28,'WODA',P.white,'#558e93');
// Floor-painted recess game: no object, no access blocker.
for(let i=0;i<6;i++){
  const z=-9.45+i*.79,wide=i===2||i===4;
  for(const x of (wide?[6.42,7.23]:[6.825])){b(x,.010,z,.69,.012,.70,leaf[i%6],'floor');b(x,.019,z,.57,.009,.58,'#ded7be','floor');}
}
plaque(7.10,3.00,-.17,0,-1,2.24,.39,'PRZERWA NA DZIEDZIŃCU',P.white,'#718f79');
// Subtle pencil cases, chalk, folders and backpack silhouettes within prior footprints.
for(const r of spec){
  const s=r.s,zc=(r.i+.5)*S;
  if(!['gym','food','library'].includes(r.m)){
    const xx=s*(W-.38);b(xx,.965,zc-.76,.12,.06,.24,'#c6b489');b(xx,.950,zc+.42,.048,.03,.20,'#f5e7cc');b(xx,.950,zc+.65,.048,.03,.20,'#9cc1ae');
    const cx=s*(5.65-.76),cz=zc-2.35;
    if(r.i<3){const bx=cx-s*.12;b(bx,.57,cz,.17,.35,.30,leaf[(r.i+4)%leaf.length]);b(bx,.79,cz,.08,.10,.14,P.navy);for(const off of [-.10,.10])b(bx-s*.087,.58,cz+off,.019,.24,.035,P.navy);}
  }
}
// Sports: a low-footprint club goal, marked shooting zone and school coaching station.
const gx=8.15,gz=32.77;
for(const off of [-.85,.85]){solid(gx+off,.73,gz,.10,1.46,.11,'#f3f0e2','furniture');b(gx+off,.076,gz+.23,.09,.13,.46,P.steel);b(gx+off,.73,gz+.42,.048,1.44,.04,'#d9e2d9');}
b(gx,1.46,gz,1.80,.10,.11,'#f3f0e2');b(gx,1.42,gz+.42,1.75,.047,.05,'#c3d6c9');b(gx,.1,gz+.42,1.80,.055,.05,'#c3d6c9');
for(let n=1;n<9;n++)b(gx-.85+n*.17,.73,gz+.42,.018,1.40,.018,'#d7e2d8');for(let n=1;n<6;n++)b(gx,n*.235,gz+.42,1.71,.018,.018,'#d7e2d8');
for(const off of [-1.25,1.25])b(gx+off,.043,31.9,.05,.01,1.68,P.white,'floor');b(gx,.043,31.06,2.50,.01,.05,P.white,'floor');b(gx,.043,30.54,.11,.015,.11,P.white,'floor');
// Small faceted football, visible near the shooting zone; decoration rather than a misleading playable ball.
const ballX=8.15,ballZ=31.37;for(const [y,w] of [[.035,.13],[.065,.20],[.133,.24],[.201,.19],[.24,.12]])b(ballX,y,ballZ,w,.065,w,'#eee8d8');b(ballX+.102,.13,ballZ+.05,.041,.105,.083,P.ink);b(ballX-.04,.225,ballZ+.06,.090,.035,.092,P.ink);b(ballX-.044,.111,ballZ-.102,.092,.10,.04,P.ink);
plaque(5.35,2.12,33.44,0,-1,2.73,.54,'SZKOLNY KLUB PIŁKI',P.white,'#5e7d74');plaque(5.35,1.64,33.44,0,-1,2.52,.34,'Celność • Współpraca • Fair play',P.ink,'#dccfae');
// Small invented assembly corner on the gym's back side. A low-profile lectern and a speech board
// enable a virtual gathering without altering the pre-existing sports game or depicting real events.
const apX=12.55,apZ=32.55;
b(apX,.047,apZ,1.66,.018,1.25,'#d8c49d','floor');
b(apX,.068,apZ- .57,1.57,.018,.055,'#b68e64','floor');
solid(apX,.52,apZ,.64,1.04,.76,'#ad8b60','furniture');
b(apX,1.075,apZ,.83,.09,.91,'#dfc99e');b(apX-.332,.70,apZ,.042,.57,.60,'#daccad');
// Closed programme, simple stand microphone and neutral school motif on the lectern.
b(apX-.10,1.142,apZ+.17,.40,.038,.29,'#ecdfc3');b(apX-.10,1.166,apZ+.17,.31,.008,.23,'#f9f2df');
b(apX+.18,1.145,apZ-.17,.13,.038,.13,P.steel);b(apX+.18,1.287,apZ-.17,.034,.28,.035,P.steel);b(apX+.08,1.432,apZ-.17,.20,.048,.048,'#485657');
plaque(apX-.357,.82,apZ,-1,0,.60,.27,'APEL',P.ink,'#ebdbb7');
// The fictional assembly title belongs on the solid blank wall behind the
// lectern, not over the nearby window. No interaction or station is moved.
plaque(11.42,2.38,33.50,0,-1,1.82,.48,'APEL SZKOLNY',P.white,'#54786e');boxes.at(-1).fixtureFinish='gym-assembly-sign';
plaque(11.42,1.94,33.50,0,-1,1.82,.28,'SZACUNEK · WSPÓŁPRACA',P.ink,'#e4d7b6');boxes.at(-1).fixtureFinish='gym-assembly-sign';
b(11.10,.046,32.0,.90,.014,.85,'#d5c6a5','floor');
// Interior art pass: distinct original educational displays and small lived-in details.
// All props stay on existing walls/sills/desks. These art objects never add collision or navigation data.
const displayTopics={
  lab:{style:'lab',title:'MAT-FIZ • WARSZTAT',cards:['Dane','Wzór','Wynik'],palette:['#7aaba3','#d7b87d','#abc0c8']},
  lang:{style:'lang',title:'SŁOWA W TRZECH JĘZYKACH',cards:['dzień','day','Tag'],palette:['#d4a08c','#bdd2c5','#d8c397']},
  science:{style:'science',title:'ODKRYWAJ Z NATURĄ',cards:['Obserwuj','Zmierz','Wnioskuj'],palette:['#88b19c','#c9d4af','#c2ab7b']},
  history:{style:'history',title:'CZYTAMY ŹRÓDŁA',cards:['Kto?','Kiedy?','Dlaczego?'],palette:['#caa471','#d4c3a6','#aabfb6']},
  tech:{style:'tech',title:'ALGORYTM • KROK PO KROKU',cards:['Wejście','Kroki','Wynik'],palette:['#9ab8cd','#c6c9dd','#d6bd89']},
  art:{style:'art',title:'GALERIA KOLORU I RYTMU',cards:['Barwa','Kontrast','Rytm'],palette:['#d5a28d','#aa9dc1','#a6c4ac']},
  map:{style:'map',title:'KIERUNEK I ODLEGŁOŚĆ',cards:['N ↑','Skala','Legenda'],palette:['#9cbea7','#cdbb87','#afc6d3']},
  gym:{style:'gym',title:'ZASADY FAIR PLAY',cards:['Szacunek','Drużyna','Ruch'],palette:['#c7af83','#a6c4b8','#d6b69e']},
  food:{style:'food',title:'PRZERWA NA POSIŁEK',cards:['Woda','Przekąska','Przerwa'],palette:['#abd0c8','#d9be86','#d4aa96']},
  library:{style:'library',title:'CZYTAJ I ODKRYWAJ',cards:['Tytuł','Autor','Temat'],palette:['#acc6d0','#dccba7','#a8b8a0']}
};
function learningDisplay(x,z,topic,accent,normal=-1){
  // Cork-style noticeboard with an integrated title and three large thematic cards.
  // A thicker wall mount stays behind the artwork (front surface unchanged),
  // so the decorative panel is visibly attached rather than hovering off the plaster.
  b(x,1.87,z-normal*.103,2.37,1.34,.281,'#b09772','board');boxes.at(-1).fixtureFinish='display-mount';
  b(x,1.87,z+normal*.051,2.24,1.21,.035,'#e7d9bb','board');
  plaque(x,2.35,z+normal*.080,0,normal,2.20,.31,topic.title,P.white,accent);
  for(let i=0;i<3;i++){
    const xx=x+(i-1)*.70,yy=1.82;
    b(xx,yy,z+normal*.079,.62,.66,.025,topic.palette[i],'board');
    b(xx,yy+.305,z+normal*.101,.08,.105,.025,'#ac8c68','board');
    plaque(xx,yy-.20,z+normal*.123,0,normal,.58,.23,topic.cards[i],P.ink,'#f1e8d2');
    // Each subject gets a different original pictogram instead of repeated filler art.
    const icon=(dx,dy,w,h,c)=>b(xx+dx,yy+dy,z+normal*.111,w,h,.014,c,'board'),ink='#557b76',paper='#f7edda';
    switch(topic.style){
      case 'lab': // miniature bar graph
        icon(-.17,.055,.095,.15,accent);icon(-.02,.08,.095,.20,ink);icon(.125,.12,.095,.28,paper);icon(-.02,-.023,.41,.026,ink);break;
      case 'lang': // conversation cards
        icon(-.11,.16,.28,.13,paper);icon(.13,.02,.28,.13,accent);icon(-.17,.14,.12,.025,ink);icon(.15,.00,.12,.025,paper);break;
      case 'science': // beakers with sample levels
        for(const [dx,h,c] of [[-.14,.22,paper],[.05,.29,accent],[.19,.18,paper]]){icon(dx,.09,.095,h,ink);icon(dx,.04,.063,.10,c);}break;
      case 'history': // timeline cards
        icon(0,.07,.45,.026,ink);for(let n=0;n<3;n++){icon(-.15+n*.15,.07,.043,.15,accent);icon(-.15+n*.15,.18,.09,.06,paper);}break;
      case 'tech': // connected steps
        icon(-.13,.08,.16,.16,accent);icon(.13,.08,.16,.16,paper);icon(0,.08,.11,.031,ink);break;
      case 'art': // color and composition
        icon(-.14,.11,.16,.20,accent);icon(.06,.12,.20,.12,paper);icon(.12,.00,.16,.10,ink);break;
      case 'map': // direction cross
        icon(0,.10,.045,.30,ink);icon(0,.10,.37,.045,ink);icon(-.15,.10,.045,.11,paper);icon(.15,.10,.045,.11,paper);icon(0,.22,.11,.065,accent);break;
      case 'gym': // playing field
        icon(0,.08,.43,.28,ink);icon(-.15,.08,.032,.24,paper);icon(.15,.08,.032,.24,paper);icon(0,.08,.025,.27,paper);break;
      case 'food': // simple tray and drink symbols
        icon(-.07,.05,.31,.17,accent);icon(-.10,.09,.16,.10,paper);icon(.165,.13,.095,.21,ink);break;
      case 'library': // bound book spines
        icon(-.15,.10,.105,.27,accent);icon(-.02,.07,.10,.21,paper);icon(.12,.115,.11,.30,ink);break;
      default:icon(-.13,.095,.13,.24,accent);icon(.085,.06,.19,.15,paper);break;
    }
  }
  b(x,1.28,z+normal*.075,2.22,.043,.14,'#c4a982','furniture');
}
function sillGreen(x,z,s,k=1){
  // Tiny pot on an existing sill, not a freestanding obstacle.
  const sillTop=1.27,dy=sillTop+.08*k-1.39;
  b(x,1.39+dy,z,.20*k,.16*k,.20*k,'#bb956e','plant');boxes.at(-1).fixtureFinish='sill-pot';
  b(x,1.53+dy,z,.05,.22,.05,'#648d64','plant');b(x-.025*s,1.63+dy,z+.07,.17*k,.19,.15*k,'#8baa83','plant');b(x+.030*s,1.59+dy,z-.07,.14*k,.15,.15*k,'#658f6c','plant');
}
for(const r of spec){
  const zc=(r.i+.5)*S,back=(r.i+1)*S-.18,s=r.s;
  if(!['gym'].includes(r.m))learningDisplay(s*4.77,back,displayTopics[r.m],r.c);
  else learningDisplay(6.65,r.i*S+.18,displayTopics.gym,'#a47950',1);
  if(!['gym','food','library'].includes(r.m)){
    // Roller blind housings and one compact leafy window accent per teaching room.
    for(const dz of [-2.86,2.86])b(s*(W-.19),2.85,zc+dz,.12,.11,1.86,'#d7c8aa','furniture');
    sillGreen(s*(W-.23),zc-2.30,s);
  }
}
// Book-club and canteen table settings, tucked entirely within existing desk footprints.
function bookStack(x,z,y,colors){for(let i=0;i<colors.length;i++){b(x+(i%2)*.025,y+i*.047,z,.34-i*.014,.041,.26,colors[i]);b(x,y+i*.047,z+.098,.27-i*.015,.025,.048,'#f1e6cd');}}
function deskLamp(x,z){b(x,.867,z,.28,.05,.27,'#79968c');b(x,.995,z,.046,.26,.046,P.steel);b(x+.08,1.14,z,.20,.045,.045,P.steel);b(x+.17,1.15,z,.20,.13,.22,'#a9b49c','furniture');b(x+.17,1.073,z,.15,.025,.17,'#ffe9b7','light');}
for(const dz of [-2.60,2.60]){const z=37.8+dz;bookStack(6.10,z+.17,.86,['#a68d9c','#7e9b91','#caa576']);deskLamp(5.62,z-.12);}
for(const dz of [-2.35,2.35]){
  const z=37.8+dz;const xx=-6.38;
  b(xx,.852,z,.83,.03,.69,'#84a599');b(xx,.883,z,.76,.045,.62,'#9fbab0');
  b(xx+.14,.923,z,.29,.035,.28,'#e6d3a9');b(xx+.14,.965,z,.23,.05,.22,'#c49765');
  b(xx-.22,.964,z+.14,.15,.19,.15,'#afc9cb');b(xx-.22,1.065,z+.14,.16,.035,.16,'#e4ede6');
}
// Warmly coloured locker-area display strips. The lower lockers and every opening stay exactly where they were.
for(let i=1;i<5;i++)for(const s of [-1,1]){
  const zz=(i+.5)*S+2.77,xx=s*(C-.17),c=['#d9b795','#afc4bb','#d2c3a4','#b9becf'][i-1];
  b(xx+s*.04,2.03,zz,.135,.35,1.48,c,'board');
  for(let j=0;j<3;j++){b(xx-s*.041,2.03,zz+(j-1)*.43,.026,.25,.35,'#f2e8d3','board');b(xx-s*.061,2.07,zz+(j-1)*.43,.012,.08,.22,['#88aba0','#ba9973','#a396b0'][(i+j)%3],'board');}
}
// A courtyard pinboard and two subject-club signs. The exhibits have no bearing on the location of the real school.
plaque(10.0,1.82,.145,0,1,2.78,.52,'ENGLISH CLUB',P.white,'#914f46');plaque(10.0,1.39,.145,0,1,2.52,.31,'Speak a little every day!',P.ink,'#e5d7b8');
plaque(-10.0,1.82,.145,0,1,2.78,.52,'KOŁO MAT-FIZ',P.white,'#3f888e');plaque(-10.0,1.39,.145,0,1,2.52,.31,'Zadanie tygodnia • klasa VIII',P.ink,'#e4d7b5');
plaque(9.0,2.30,41.86,0,-1,2.8,.59,'KLUB CZYTELNIKA',P.white,'#667d96');
plaque(4.0,3.10,-.18,0,-1,2.66,.44,'WITAJ W GRZE!',P.white,'#567b72');
// Corridor details keep the central route clear, including the transverse route at every door.
for(let i=0;i<5;i++){const zc=(i+.5)*S;lamp(0,zc);b(0,H-.22,zc+3.4,5.8,.22,.27,'#cebfa7','roof');
 for(const s of [-1,1]){const z=zc+2.77;
  // A recessed continuous toe-kick grounds the three-cabinet unit on the floor.
  b(s*(C-.28),.052,z,.34,.104,1.48,'#465b59');boxes.at(-1).fixtureFinish='locker-plinth';
  for(let j=0;j<3;j++){const zz=z+(j-1)*.52;const c=['#719991','#8ca69c','#a6bbaa'][(i+j)%3];b(s*(C-.28),.92,zz,.41,1.64,.49,c);b(s*(C-.515),1.10,zz+.14,.042,.14,.037,P.ink);b(s*(C-.51),1.57,zz,.035,.038,.20,P.ink);}block(s*(C-.28),z,.46,1.55);}
}
solid(0,H/2,L,2*C,H,.19,P.milk);plaque(0,2.19,L-.14,0,-1,3.64,.76,'KLUB ODKRYWCÓW',P.white,P.pine);bench(8.75,L-.55,2.6);
plaque(-1.48,1.87,L-.14,0,-1,.75,.49,'✦',P.ink,P.sun);
b(1.70,2.76,L-.16,1.05,.32,.045,'#f8f4e7','sign');b(1.70,2.44,L-.16,1.05,.32,.045,'#c93b53','sign');
plaque(-1.36,2.85,L-.14,0,-1,1.65,.42,'SZACUNEK · POMOC',P.white,'#547668');
// Fictional reception desk for the game's director information panel. This is not a map reference.
const receptionX=-2.42,receptionZ=1.55;
solid(receptionX,.52,receptionZ,.57,1.04,1.32,'#698d87','furniture');
b(receptionX,1.07,receptionZ,.67,.085,1.42,'#e1cba5');
b(receptionX+.296,.57,receptionZ,.048,.77,1.21,'#c7d8cb');
for(const off of [-.54,.54])b(receptionX+.32,.53,receptionZ+off,.025,.85,.047,'#64867f');
// Closed booklet, a pen holder and a small information-display pedestal.
b(receptionX+.05,1.135,receptionZ+.34,.29,.04,.32,'#4b7a82');b(receptionX+.076,1.158,receptionZ+.34,.20,.009,.245,'#e7d6b8');
b(receptionX-.12,1.20,receptionZ-.30,.15,.19,.15,'#a8b8b2');for(let i=0;i<3;i++)b(receptionX-.148+i*.029,1.337,receptionZ-.30,.025,.14,.026,['#be9a6f',P.ink,'#748e87'][i]);
b(receptionX,1.445,receptionZ,.081,.66,.08,P.steel);plaque(receptionX+.052,1.66,receptionZ,1,0,1.27,.36,'DYREKCJA',P.white,P.navy);plaque(receptionX+.052,1.38,receptionZ,1,0,1.27,.20,'PUNKT INFORMACJI',P.ink,'#e8dfc7');
b(-.93,.020,receptionZ,.89,.013,.88,'#86a89b','floor');b(-.93,.031,receptionZ,.76,.009,.77,'#e6dcc0','floor');
point('dyrekcja','director','Dyrekcja (w grze)',-.93,receptionZ,1.35,'Fikcyjny punkt informacji w świecie gry. Nie odwzorowuje prawdziwego gabinetu ani jego położenia.');
point('gazetka','notice','Przeczytaj szkolną gazetkę',1.45,2.0,1.4,'Ogłoszenia szkolnego świata, plan dnia i wiadomości dla klasy ósmej.');
plaque(C-.14,1.67,1.23,-1,0,1.55,.76,'GAZETKA',P.ink,'#e3bf83');
point('dyzur','desk','Porozmawiaj przy dyżurce',-1.72,12.12,1.30,'Tu można złapać oddech i dowiedzieć się, dokąd pójść dalej.');
point('klub','rest','Przerwa w klubie odkrywców',8.75,40.5,1.70,'Długa ławka przy szkolnej galerii. Dobry przystanek między lekcjami.');
const names=[['kalina','Kalina','Uczennica • koło fizyczne',-.92,3.85,'#d67c70',[[-.92,3.85],[-1.02,6.42],[-.96,9.20]]],['maks','Maks','Uczeń • klub czytelnika',1.45,26.8,'#799ac1',[[1.45,26.8],[1.35,30],[1.46,33.4]]],['lena','Lena','Uczennica • pracownia plastyczna',5.38,21,'#aa78a0',[[5.38,21],[7.8,21],[9.48,21]]],['tamara','Pani Tamara','Nauczycielka • koło naukowe',-10.0,4.2,'#597b9e',[[-10,4.2],[-9.50,4.2],[-7.6,4.2]]],['jan','Pan Jan','Opiekun czytelni',10.0,37.8,'#6b997b',[[10.0,37.8],[7.7,37.8],[8.5,37.8]]],['olo','Olo','Uczeń • klub sportowy',-.35,-4.18,'#d3a255',[[-.35,-4.18],[1.60,-5.75],[.40,-6.8]]]];
for(const [id,name,role,x,z,color,wp] of names)npcs.push({id,name,role,x,z,color,waypoints:wp.map(([x,z])=>({x,z}))});
// Named, stationary school-community encounters. Every person, club and statement is fictional.
// Replies never ask for or collect personal details. NPCs do not block the rooms or movement.
function conversation(id,name,role,x,z,yaw,color,description,line,choices){
  const key='rozmowa-'+id;
  npcs.push({id:key,name,role,x,z,yaw,color,waypoints:[]});
  interactables.push({id:key,kind:'npc',label:'Porozmawiaj: '+name,x,z,radius:1.55,description,role,dialogue:[{line,choices}]});
  b(x,.027,z,.94,.019,.84,'#c9ddcd','floor');
  b(x,.039,z-.43,.94,.012,.06,P.pine,'floor');
}
conversation('irys','Irys','Koło matematyczno-fizyczne',-10,.81,.03,'#a5a05c','Fikcyjna uczennica z koła mat-fiz, w sali 01.',
  'Cześć, Gracz! Na kole robimy krótkie zadania bez kalkulatora. Od czego zaczniemy?',[
    {label:'Potęgi i pierwiastki',reply:'Najpierw uprość wyrażenia pod pierwiastkiem. Pamiętaj, że √(a²) = |a|. Spróbuj teraz stanowiska matematycznego.'},
    {label:'Prędkość średnia',reply:'Dodaj całą drogę i podziel przez cały czas ruchu oraz postojów. Średnia z samych dwóch prędkości często wprowadza w błąd.'},
    {label:'Wskazówka przed konkursem',reply:'Odczytaj jednostki, zaznacz dane, a wynik sprawdź przez oszacowanie. Gdy utniesz trudne zadanie na chwilę, wrócisz do niego później.'}
  ]);
conversation('feliks','Feliks','English Club',10,.81,-.03,'#7f9cb4','Fikcyjny członek szkolnego klubu językowego, w sali 02.',
  'Hi, Gracz! Let’s practise English. Wybierz, o czym chcesz porozmawiać.',[
    {label:'Jak powiedzieć: mam ochotę zagrać w piłkę?',reply:'I feel like playing football. Po wyrażeniu „feel like” używamy formy z końcówką -ing.'},
    {label:'Jak opowiedzieć o wczorajszym dniu?',reply:'Użyj Past Simple, np. „I studied maths yesterday.” Wybierz konkretną czynność i czas.'},
    {label:'Jak ćwiczyć mówienie?',reply:'Codziennie spróbuj opisać trzy czynności z dnia. Krótkie poprawne zdania są dobrym początkiem.'}
  ]);
conversation('nela','Nela','Zespół szkolnych wydarzeń',4.15,-3.0,-2.61,'#b7777b','Fikcyjna uczennica organizująca zajęcia dodatkowe i zabawy integracyjne.',
  'Cześć! Co dziś wybierasz?',[
    {label:'Koła zainteresowań',reply:'Spróbuj koła mat-fiz w sali 01 lub English Club w sali 02. Oba czekają na Ciebie.'},
    {label:'Aktywna przerwa',reply:'W sali ruchu 08 możesz zrobić krótką aktywność. Pamiętaj, że przerwa ma odświeżyć głowę.'},
    {label:'Potrzebuję chwili ciszy',reply:'Czytelnia ma wygodne stoliki, a dziedziniec ławki. Sam wybierasz tempo szkolnego dnia.'}
  ]);
conversation('radosz','Pan Radosz','Wirtualny opiekun klubu piłki',4.30,31.05,Math.PI,'#9b795a','Fikcyjny trener zajęć ruchowych. Jego rady dotyczą rekreacyjnej gry i dobrego samopoczucia.',
  'Hej, Gracz! W piłce liczą się ruch, współpraca i ustawienie. Co chcesz poćwiczyć?',[
    {label:'Celny strzał',reply:'Najpierw w spokojnym tempie ustaw się do piłki, spójrz na cel i postaw nogę podporową obok piłki. Celność przed siłą.'},
    {label:'Gra zespołowa',reply:'Po podaniu znajdź wolne miejsce, by można było od razu zagrać do Ciebie z powrotem. Nie każdy musi sam strzelać.'},
    {label:'Rozgrzewka',reply:'Zacznij spokojnym marszem i lekkim truchtem. Zwiększaj tempo stopniowo, jeśli czujesz się dobrze.'}
  ]);
conversation('melania','Pani Melania','Wirtualna opiekunka klubu czytelnika',9.0,39.83,Math.PI,'#796f9d','Fikcyjna bibliotekarka i przewodniczka po czytelni.',
  'Witaj w klubie czytelnika. Możemy powtórzyć lektury albo porozmawiać o dobrych nawykach.',[
    {label:'Pan Tadeusz',reply:'To epopeja narodowa Adama Mickiewicza wydana w Paryżu w 1834 roku. Jacek Soplica to dobry przykład bohatera dynamicznego.'},
    {label:'Jak analizować tekst?',reply:'Odszukaj główną myśl, narratora i przykłady z tekstu. Zamiast tylko streszczać, wyjaśnij znaczenie.'},
    {label:'Jak odpocząć z książką?',reply:'Wybierz krótki fragment, usiądź wygodnie i czytaj w swoim tempie. Nie musisz dziś kończyć całej książki.'}
  ]);
// The upper interior is a separate logical collision layer, rendered directly above the ground floor.
// Attach a default level tag only after the entire original ground-floor scene has been built.
const floors=[{id:0,label:'Parter',minX:-26.1,maxX:23.8,minZ:-26,maxZ:46.7,y:0},{id:1,label:'Piętro 1',minX:30,maxX:56,minZ:0,maxZ:42,y:3.9},{id:2,label:"Schody",minX:70.57,maxX:73.43,minZ:34,maxZ:40.95,y:0}];
const lists=[boxes,colliders,rooms,interactables,npcs,signs];const split=lists.map(list=>list.length);
for(const list of lists)for(const e of list)e.floor=0;
// Upper floor: original fictional plan. West/east wing and an open hall with large bright windows.
const U=43,UL=30,UR=56,UC=2.90,UZ=42,US=8.6,UH=3.65;
room('pietro-hol','Piętro 1 · Hol galerii',U,UZ/2,UC*2,UZ);
room('pietro-matematyka','Piętro 1 · Pracownia matematyczna',35.05,4.30,10.10,US,'math',-Math.PI/2);
room('pietro-fizyka','Piętro 1 · Pracownia fizyczna',50.95,4.30,10.10,US,'physics',Math.PI/2);
room('pietro-studium','Piętro 1 · Strefa cichej nauki',35.05,12.90,10.10,US,null,-Math.PI/2);
// A small nested washroom alcove is listed first so the HUD can label its specific area.
room('pietro-lazienka','Piętro 1 · Łazienka w grze',47.75,15.75,3.28,2.64,null,0);
room('pietro-toaleta','Piętro 1 · Toaleta w grze',50.72,14.745,2.20,2.21,null,0);
room('pietro-galeria','Piętro 1 · Galeria inspiracji',50.95,12.90,10.10,US,null,Math.PI/2);
// Hall floor is notched above a little stair well, preventing an invisible floor across the descent view.
b(U,-.035,UZ/2,UC*2,.075,UZ,'#e6d9ba','floor');
for(const s of [-1,1])b(U+s*2.00,-.035,.52,1.81,.075,1.04,'#e6d9ba','floor');
b(U,.007,UZ/2,1.38,.021,UZ-.15,'#f1e4c9','floor');for(const off of [-2.03,2.03])b(U+off,.012,UZ/2,.065,.025,UZ-.1,'#8ba69a','floor');
b(U,UH+.07,UZ/2,26.24,.14,UZ,'#f2ebdc','roof');
solid(U,UH/2,0,26.20,UH,.20,'#e5d6b8');solid(U,UH/2,UZ,26.20,UH,.20,'#e7d8bc');
solid(UL,UH/2,UZ/2,.22,UH,UZ,'#e8dbc1');solid(UR,UH/2,UZ/2,.22,UH,UZ,'#e8dbc1');
for(const s of [-1,1]){
  const wx=s<0?UL:UR,wxIn=wx-s*.12,cx=U+s*7.95;
  b(cx,-.036,UZ/2,10.10,.075,UZ,s<0?'#eadfc5':'#e1e1ca','floor');
  b(wxIn,.38,UZ/2,.085,.76,UZ,'#c7c0a5');
  solid(cx,UH/2,US,10.10,UH,.18,'#e8deca');
  for(const zc of [4.3,12.9]){
    const a=zc-US/2,k=(US-2.85)/2,zs=[a+k/2,a+US-k/2];
    const color=s<0?'#4c8586':'#b17f61';for(const zw of zs){solid(U+s*UC,1.80,zw,.18,3.60,k,'#ece2c9');b(U+s*(UC-.11),.38,zw,.045,.76,k,color);b(U+s*(UC-.13),.79,zw,.04,.055,k,P.wood);}
    b(U+s*UC,3.23,zc,.21,.76,2.85,'#ece2c9','wall');for(const dz of [-1.4,1.4])b(U+s*UC,1.4,zc+dz,.26,2.80,.085,color,'door');b(U+s*UC,2.82,zc,.26,.095,2.88,color,'door');
    const text=zc<8?(s<0?'MATEMATYKA':'FIZYKA'):(s<0?'CICHA NAUKA':'GALERIA');plaque(U+s*(UC-.18),3.12,zc,-s,0,2.42,.45,text,P.white,color);
    plaque(U+s*(UC-.44),2.37,zc-1.42,0,-1,.58,.41,zc<8?(s<0?'11':'12'):(s<0?'13':'14'),P.white,color);
    for(const dz of [-2.45,2.45]){
      const zz=zc+dz;b(wxIn,2.04,zz,.10,1.59,2.26,P.navy,'window');b(wxIn-s*.07,2.04,zz,.055,1.43,2.10,'#b5dce1','window');b(wxIn-s*.12,2.04,zz,.035,1.46,.066,P.white,'window');b(wxIn-s*.13,2.15,zz,.038,.058,2.12,P.white,'window');b(wxIn-s*.16,1.20,zz,.25,.10,2.33,P.white);b(wxIn-s*.09,.36,zz,.12,.43,1.65,'#d7d4c6');
    }
    lamp(cx,zc-2.30);lamp(cx,zc+2.30);
  }
}
// Quiet gallery art gives the upstairs hall a warmer, finished feeling. Every piece
// is flush to an existing solid wall segment, with no text, stations or new collision.
function hallArt(s,zc,pigment,side=1){
 const x=U+s*(UC-.11),z=zc+side*3.10;
 const add=(y,dz,h,w,color,out=0,depth=.03)=>{
  b(x-s*out,y,z+dz,depth,h,w,color,'board');boxes.at(-1).fixtureFinish='wall-art';
 };
 add(1.86,0,1.04,1.44,'#a99678',0,.085);
 add(1.86,0,.91,1.31,'#f1e7d3',.047,.024);
 add(1.83,-.355,.50,.30,pigment,.064,.012);
 add(1.93,-.025,.35,.30,'#a3b8ad',.064,.012);
 add(1.76,.325,.28,.30,'#d7bc86',.064,.012);
 add(1.51,0,.033,1.16,'#a99577',.065,.014);
}
for(const s of [-1,1])for(const z of [4.3,12.9])hallArt(s,z,s<0?'#668c8a':'#b48e77',s===1&&z===12.9?-1:1);
for(const z of [3.3,8.2,13.2])lamp(U,z);
plaque(U,2.18,UZ-.145,0,-1,4.2,.53,'PIĘTRO 1 · GALERIA NAUKI',P.white,P.pine);
plaque(U,1.64,UZ-.145,0,-1,3.04,.35,'Własne tempo • Własna droga',P.ink,'#e4d7b6');bench(U+7.5,UZ-.51,2.38);
// A dedicated desk cluster and board in each upper teaching room; aisles remain broad and clear.
for(const s of [-1,1]){
  const zc=4.3,wx=s<0?UL:UR;
  for(const row of [4.7,7.1])for(const dz of [-2.35,2.35]){
    const tx=U+s*row,tz=zc+dz;table(tx,tz,.82,1.38,'#c9a477');chair(tx-s*.78,tz,s,'#83a69d');notebook(tx,tz+.12,s<0?0:1);
  }
  // The frame, rail and labels fit between the adjacent fictional windows and trims.
  const bx=wx-s*.21;
  b(bx+s*.025,1.80,zc,.20,1.58,2.28,P.steel,'board');boxes.at(-1).fixtureFinish='upper-teaching-board';
  b(bx-s*.09,1.80,zc,.036,1.42,2.15,'#346963','board');boxes.at(-1).fixtureFinish='upper-teaching-board';
  plaque(bx-s*.12,2.20,zc,-s,0,2.08,.42,s<0?'MATEMATYKA · ĆWICZENIA':'FIZYKA · DOŚWIADCZENIA',P.white,'#346963');boxes.at(-1).fixtureFinish='upper-teaching-board';
  plaque(bx-s*.12,1.66,zc,-s,0,2.05,.33,s<0?'y = a·x + b':'F = m·a',P.white,'#346963');boxes.at(-1).fixtureFinish='upper-teaching-board';
  plaque(bx-s*.12,1.25,zc,-s,0,2.05,.30,s<0?'Znajdź związek. Sprawdź wynik.':'Co mierzymy? Jaka jednostka?',P.white,'#346963');boxes.at(-1).fixtureFinish='upper-teaching-board';
  b(bx-s*.17,1.00,zc,.25,.05,2.28,'#c4b38f');boxes.at(-1).fixtureFinish='upper-teaching-board';
  const id=s<0?'pietro-math':'pietro-physics',label=s<0?'Matematyka · piętro':'Fizyka · piętro';
  point(id,'lesson',label,wx-s*2.18,zc,1.72,'Dodatkowe stanowisko do powtórek na fikcyjnym piętrze.',s<0?'math':'physics');
  b(wx-s*2.18,.020,zc,.85,.014,1.12,s<0?'#96b6aa':'#c3a486','floor');
  // These are fictional window dressing only, not wall or board structure.
  // Replace tall blocky side panels with compact rolled-blind housings above
  // the glass, preserving clear window edges and the adjacent teaching board.
  for(const dz of [-2.45,2.45]){
   b(wx-s*.16,2.92,zc+dz,.13,.105,2.34,'#d7d0bc','furniture');boxes.at(-1).fixtureFinish='window-blind-casing';
   b(wx-s*.22,2.861,zc+dz,.040,.036,2.28,'#b4a691','furniture');boxes.at(-1).fixtureFinish='window-blind-lip';
  }
}
// Quiet reading space and gallery: furniture arranged against walls; both room centres are free.
for(const z of [10.7,14.85]){bookcase(31.10,z,-1,2.40);table(35.9,z,1.42,.91,'#c9ae79');chair(36.95,z,-1);plant(32.4,z+.80,.84);}
plaque(30.145,2.00,12.9,1,0,3.03,.47,'STREFA CICHEJ NAUKI',P.white,'#628b83');
plaque(30.145,1.55,12.9,1,0,2.83,.34,'Otwórz zeszyt i pomyśl spokojnie.',P.ink,'#e2dac7');
for(const z of [10.6,14.80]){table(53.75,z,1.13,.91,'#d0b18a');for(let j=0;j<3;j++)b(53.75+(j-1)*.26,.91,z,.19,.16,.28,leaf[j]);}
for(let j=0;j<4;j++){
  const zz=11.2+j*1.10;b(55.84,1.83,zz,.08,.84,.83,'#d7ccb2','board');b(55.78,1.80,zz,.021,.66,.65,leaf[(j+2)%6],'board');b(55.761,1.67,zz-.11,.015,.25,.26,P.paper,'board');b(55.761,1.96,zz+.14,.015,.19,.23,'#759c97','board');
}
plaque(55.83,2.53,12.9,-1,0,3.12,.42,'PRACE KLASY VIII',P.white,'#977859');
bench(51.30,16.34,2.35);plant(55.0,16.0,.95);
// Upper wing enrichment: study lamps and their own educational display panels, separate
// from the existing washroom and cabin geometry. No added obstacle or changed access.
learningDisplay(35.30,8.39-.10,displayTopics.lab,'#548989');
learningDisplay(49.18,8.39-.10,{style:'science',title:'FIZYKA • MYŚL I MIERZ',cards:['Siła','Ruch','Energia'],palette:['#abc6c5','#d3b88a','#c5b0a1']},'#a57a5a');
for(const z of [10.7,14.85]){deskLamp(35.55,z-.15);bookStack(36.03,z+.18,.86,['#a6b69a','#d2b37e','#88abb0']);}
// A wall-based collection of tiny artwork frames and a school reading motto, with no names or real pupils' work.
learningDisplay(51.40,17.00,{style:'art',title:'PRACE I POMYSŁY',cards:['Rysunek','Kolor','Forma'],palette:['#c8af97','#c5adc1','#accbb9']},'#95765c');
// New fictional handwashing alcove within unused gallery space. Generic sanitation station only;
// it does not depict a real school bathroom, private stalls, or anyone using them.
const washX=47.75,washFront=14.44,washBack=17.07;
b(washX,.025,15.755,3.26,.025,2.62,'#d7e5df','floor');
for(let i=0;i<7;i++)for(let j=0;j<5;j++)b(46.43+i*.44,.040,14.70+j*.47,.42,.008,.45,(i+j)%2?'#e1ebe5':'#cbded9','floor');
// A wide doorless opening lets the player enter from the gallery; the remaining partition is decorative.
solid(46.49,1.22,washFront,.68,2.44,.13,'#e6e3d6');
solid(48.98,1.22,washFront,.75,2.44,.13,'#e6e3d6');
solid(49.36,1.22,(washFront+washBack)*.5,.14,2.44,washBack-washFront,'#e6e3d6');
b(46.49,.44,washFront-.075,.70,.88,.036,'#adcac2','wall');b(48.98,.44,washFront-.075,.77,.88,.036,'#adcac2','wall');b(49.275,.45,(washFront+washBack)*.5,.03,.90,washBack-washFront,'#adcac2','wall');
b(washX,2.56,washFront,3.18,.25,.16,'#7cafa9','door');
plaque(washX,2.565,washFront-.09,0,-1,2.23,.33,'ŁAZIENKA',P.white,'#477f7b');
plaque(45.72,1.63,15.64,-1,0,1.78,.34,'ŁAZIENKA · PRZEZ GALERIĘ',P.white,'#477f7b');
// Wall-mounted handwashing counter, two ceramic basins, taps and a soap dispenser.
solid(washX,.43,16.64,2.57,.86,.61,'#96b6ad','furniture');
b(washX,.88,16.64,2.63,.085,.67,'#f8f2e4');
for(const dx of [-.70,.70]){
  const xx=washX+dx;b(xx,.956,16.61,.91,.08,.51,'#f2eee3','furniture');b(xx,.998,16.61,.64,.015,.34,'#c7ddd9','furniture');b(xx,1.009,16.61,.066,.007,.066,'#8c9fa1');
  b(xx,1.085,16.86,.062,.18,.065,'#8da5a6');b(xx,1.183,16.80,.061,.061,.20,'#a8babc');b(xx,1.123,16.70,.056,.075,.062,'#9bafb1');
  // Non-reflecting mirror-shaped art panel; silver-blue surfaces never depict people.
  b(xx,1.73,17.065,.97,.74,.060,'#769b99','board');b(xx,1.73,17.025,.87,.64,.036,'#bcd4d4','board');b(xx-.24,1.81,17.003,.045,.36,.011,'#e6eeea','board');b(xx-.17,1.63,17.003,.025,.40,.011,'#d5e5e3','board');
}
b(washX,1.40,17.005,.19,.28,.14,'#f0eddd');b(washX,1.30,16.92,.17,.065,.09,'#93b7ad');
b(49.275,1.36,15.91,.145,.32,.34,'#ebeedc');b(49.192,1.30,15.91,.027,.049,.26,'#9eb1aa');
plaque(washX,2.32,17.02,0,-1,2.44,.30,'MYDŁO · WODA · OSUSZ',P.ink,'#d8e6db');
point('lazienka','washroom','Łazienka (w grze)',washX,15.53,1.35,'Wirtualne stanowisko mycia rąk. To fikcyjna strefa w grze, niezwiązana z prawdziwym układem łazienek w szkole.');
// Empty, invented restroom cabin alongside the handwashing area. Walls and door are opaque.
// A safely passable open doorway is part of the virtual game model, not an actual access point.
const stallX=50.72,stallFront=13.64,stallRear=15.85;
b(stallX,.025,14.745,2.18,.025,2.19,'#d7e5df','floor');
for(let i=0;i<5;i++)for(let j=0;j<5;j++)b(49.84+i*.43,.040,13.87+j*.43,.41,.008,.41,(i+j)%2?'#e1ebe5':'#cbded9','floor');
solid(49.62,1.14,14.745,.13,2.28,stallRear-stallFront,'#d8d7cb');
solid(51.82,1.14,14.745,.13,2.28,stallRear-stallFront,'#d8d7cb');
solid(stallX,1.14,stallRear,2.20,2.28,.13,'#d7d9cd');
solid(50.02,1.11,stallFront,.80,2.22,.13,'#d8d7cb');
b(50.02,.43,stallFront-.082,.79,.86,.036,'#aabfb4','wall');
b(stallX,2.33,stallFront,2.20,.19,.15,'#739b95','door');
plaque(stallX,2.38,stallFront-.095,0,-1,1.67,.33,'TOALETA',P.white,'#477f7b');
// Opaque open door leaf parked flat along the inner wall; its passage is wider than the avatar.
solid(51.71,.98,14.29,.072,1.96,.89,'#789b93','door');
b(51.659,.93,14.60,.045,.095,.13,'#d3d8ce');
b(51.66,1.82,14.29,.023,.08,.78,'#aac7be');
// Simple unused white ceramic fixture, fully invented. The bowl and tank are non-moving scenery.
const wcX=50.08,wcZ=15.31;
solid(wcX,.10,wcZ,.31,.20,.37,'#e4e6d9','furniture');
b(wcX,.24,wcZ,.39,.18,.45,'#eeeede','furniture');
b(wcX,.36,wcZ,.54,.12,.61,'#f3f1e5','furniture');
b(wcX,.429,wcZ,.58,.055,.65,'#efeee7','furniture');
block(wcX,wcZ,.58,.65);
// Seat-rim shape surrounding a plain neutral inset, with no inside activity or effects.
b(wcX,.468,wcZ,.49,.024,.52,'#d1ddd9');
for(const dx of [-.244,.244])b(wcX+dx,.485,wcZ,.103,.040,.62,'#f7f4e9');
for(const dz of [-.272,.272])b(wcX,.485,wcZ+dz,.47,.040,.098,'#f7f4e9');
solid(wcX,.68,15.61,.62,.56,.27,'#f4f2e6','furniture');
b(wcX,.979,15.61,.66,.054,.31,'#ebece1');b(wcX,1.021,15.58,.092,.032,.093,'#a8b7b3');
// Fixture holder mounted on the opposite partition, and a modest washable wall band.
b(51.741,.90,15.20,.11,.14,.27,'#979f99');b(51.677,.90,15.20,.075,.15,.23,'#f1efe4');
b(49.70,.57,14.745,.032,.82,2.02,'#aecac0','wall');b(stallX,.55,15.768,2.06,.82,.029,'#aecac0','wall');
point('toaleta','toilet','Toaleta (w grze)',50.92,14.43,1.28,'Pusta, fikcyjna kabina z dekoracyjną toaletą. To element świata gry, nie odwzorowanie łazienki prawdziwej szkoły.');
// Expansion of the invented upper teaching wing, unrelated to a real school floor plan.
const extension=[
 {id:'pietro-agora',name:'Pracownia obywatelska',side:-1,z:21.5,subjects:['history','civics','religion'],titles:['Historia','Wiedza o społeczeństwie','Religia'],color:'#aa804c',desc:'Historia • Społeczeństwo'},
 {id:'pietro-kod',name:'Laboratorium kodu',side:1,z:21.5,subjects:['it','technology'],titles:['Informatyka','Technika'],color:'#527da6',desc:'Algorytmy • Projekty'},
 {id:'pietro-sztuka',name:'Scena i kolor',side:-1,z:30.1,subjects:['art','music'],titles:['Plastyka','Muzyka'],color:'#91698c',desc:'Kolor • Rytm • Dynamika'},
 {id:'pietro-kadra',name:'Pokój nauczycielski',side:1,z:30.1,subjects:[],titles:[],color:'#648e87',desc:'Fikcyjna przestrzeń kadry'}
];
for(const r of extension){const s=r.side,zc=r.z,cx=U+s*7.95,wx=s<0?UL:UR;
 room(r.id,r.name,cx,zc,10.10,US,r.subjects[0],s*Math.PI/2);
 const half=(US-2.85)/2;solid(cx,UH/2,zc-US/2,10.10,UH,.18,'#e8deca');
 for(const zz of [zc-US/2+half/2,zc+US/2-half/2]){solid(U+s*UC,1.8,zz,.18,3.6,half,P.milk);b(U+s*(UC-.11),.38,zz,.045,.76,half,r.color);b(U+s*(UC-.13),.79,zz,.04,.055,half,P.wood);}
 hallArt(s,zc,r.color);
 b(U+s*UC,3.23,zc,.21,.76,2.85,P.milk,'wall');
 plaque(U+s*(UC-.18),3.12,zc,-s,0,2.55,.45,r.name,P.white,r.color);
 for(const dz of [-2.32,2.32]){lamp(cx,zc+dz);b(wx-s*.14,2,zc+dz,.10,1.45,2,P.navy,'window');b(wx-s*.21,2,zc+dz,.05,1.30,1.85,'#b5dce1','window');}
 if(r.subjects.length){for(const row of [4.9,7.2])for(const dz of [-2.32,2.32]){const xx=U+s*row,zz=zc+dz;table(xx,zz,.82,1.38,'#c9a477');chair(xx-s*.78,zz,s,'#83a69d');notebook(xx,zz,r.subjects[0].length);}
  const bx=wx-s*.25;
  b(bx+s*.065,1.8,zc,.28,1.58,2.40,P.steel,'board');boxes.at(-1).fixtureFinish='upper-teaching-board';
  b(bx-s*.09,1.8,zc,.036,1.42,2.27,'#31665e','board');boxes.at(-1).fixtureFinish='upper-teaching-board';
  plaque(bx-s*.13,2.28,zc,-s,0,2.14,.38,r.desc,P.white,'#31665e');boxes.at(-1).fixtureFinish='upper-teaching-board';
 }else{table(50.95,zc-1.95,2.7,1.15,'#ccab82');for(const zz of [zc-2.9,zc-.98])for(const xx of [49.9,51.95])chair(xx,zz,1,'#91aca3');bookcase(55.2,zc+2.25,1,2.5);plant(54.7,zc-2.9,.85);bench(50.9,zc+2.65,2.4);b(55.86,2.2,zc,.22,.59,2.36,r.color,'board');boxes.at(-1).fixtureFinish='upper-teaching-board';plaque(55.75,2.2,zc,-1,0,2.32,.55,'POKÓJ NAUCZYCIELSKI',P.white,r.color);boxes.at(-1).fixtureFinish='upper-teaching-board';point('pokoj-nauczycielski','staffroom','Pokój nauczycielski',49.0,zc,1.6,'Fikcyjne pomieszczenie kadry do odpoczynku i przygotowania lekcji.');}
}
// Extend the upper hall to the rear stair landing, with two quiet fictional common areas.
for(const side of [-1,1]){const cx=U+side*7.95,zc=(34.4+UZ)/2,depth=UZ-34.4,k=(depth-2.85)/2;
 room('pietro-zacisze-'+side,side<0?'Strefa odpoczynku':'Kącik czytelniczy',cx,zc,10.10,depth);
 solid(cx,UH/2,34.4,10.10,UH,.18,P.milk);
 for(const zz of [34.4+k/2,UZ-k/2])solid(U+side*UC,UH/2,zz,.18,UH,k,P.milk);
 b(U+side*UC,3.23,zc,.21,.76,2.85,P.milk,'wall');plaque(U+side*(UC-.18),3.12,zc,-side,0,2.55,.45,side<0?'STREFA ODPOCZYNKU':'KĄCIK CZYTELNICZY',P.white,P.pine);
 table(cx,zc,1.65,.90,'#c9ae79');chair(cx-side*1.3,zc,side);lamp(cx,zc);
 for(const dz of [-2,2]){b((side<0?UL:UR)-side*.14,2.04,zc+dz,.10,1.45,2,P.navy,'window');b((side<0?UL:UR)-side*.21,2.04,zc+dz,.05,1.30,1.85,'#b5dce1','window');}
}
// An additional fictional walker in the elevated gallery, always inside clear hallway circulation.
npcs.push({id:'pietro-mila',name:'Mila',role:'Uczennica • koło odkrywców',x:44.2,z:5.7,yaw:0,color:'#91a36c',waypoints:[{x:44.2,z:5.7},{x:44.2,z:9.55},{x:44.2,z:13.6}]});
for(let j=0;j<lists.length;j++)for(let i=split[j];i<lists[j].length;i++){const e=lists[j][i];e.floor=1;if(j===0||j===5)e.y=rnd(e.y+floors[1].y);}
// Symbolic teacher characters reference ONLY the professional roles in the public faculty module.
// Clothes, bodies, movements and placement inside this invented school are arbitrary game assets.
// These waypoints are fictional loops in the relevant virtual subjects, never a person's real movements.
// Stable archetype assignments are fictional design choices, not descriptions of the real people.
const teacherRoutes={
  alfa:{appearance:'teacher-short-hair',room:'kod',p:[[-4.02,17.72],[-4.02,18.60],[-4.02,19.47]],color:'#74858a'},
  theta:{appearance:'teacher-bob',room:'slowo',p:[[12.26,.65],[12.72,.65],[13.07,.65]],color:'#8d8c83'},
  iota:{appearance:'teacher-long-hair',room:'mechanika',p:[[-3.83,.77],[-3.83,1.73],[-3.83,2.57]],color:'#8f9e9a'},
  kappa:{appearance:'teacher-long-hair',room:'natura',p:[[-4.00,11.50],[-4.00,13.65],[-4.00,15.58]],color:'#85958a'},
  'lambda':{appearance:'teacher-bob',room:'slowo',p:[[3.83,5.87],[3.83,6.73],[3.83,7.62]],color:'#8f879a'},
  mu:{appearance:'teacher-long-hair',room:'slowo',p:[[8.94,7.77],[9.67,7.77],[10.40,7.77]],color:'#8a8e95'},
  nu:{appearance:'teacher-bob',room:'agora',p:[[3.85,9.12],[3.85,10.23],[3.85,11.28]],color:'#9b998d'},
  xi:{appearance:'teacher-short-hair',room:'agora',p:[[9.25,16.14],[9.93,16.14],[10.60,16.14]],color:'#717f83'},
  pi:{appearance:'teacher-short-hair',room:'ruch',p:[[9.45,26.29],[10.57,26.29],[11.76,26.29]],color:'#7d8f8e'},
  rho:{appearance:'teacher-long-hair',room:'slowo',p:[[3.83,.83],[3.83,1.68],[3.83,2.56]],color:'#8d9a95'},
  sigma:{appearance:'teacher-short-hair',room:'mechanika',p:[[-3.83,5.88],[-3.83,6.80],[-3.83,7.62]],color:'#74858d'},
  tau:{appearance:'teacher-bob',room:'natura',p:[[-9.50,9.14],[-9.50,10.16],[-9.50,11.24]],color:'#8c928c'},
  upsilon:{appearance:'teacher-short-hair',room:'kod',p:[[-9.65,17.55],[-10.40,17.55],[-11.25,17.55]],color:'#82929e'}
};
// Optional per-subject paths are independent studio loops. The simulation may choose one on a
// fictional lesson change; no path or selection claims to reflect a real staff member's schedule.
teacherRoutes.kappa.bySubject={
  biology:{room:'natura',p:teacherRoutes.kappa.p},
  geography:{room:'atlas',p:[[-3.83,26.06],[-3.83,27.15],[-3.83,28.30]]},
  art:{room:'sztuka',p:[[3.83,17.65],[3.83,18.55],[3.83,19.47]]},
  music:{room:'sztuka',p:[[3.83,21.94],[3.83,23.12],[3.83,24.38]]}
};
teacherRoutes.alfa.bySubject={
  it:{room:'kod',p:teacherRoutes.alfa.p},
  technology:{room:'kod',p:[[-4.02,22.17],[-4.02,23.22],[-4.02,24.29]]}
};
function addSymbolicTeacher(person,route){
  const subjects=[...person.subjects];if(!subjects.length)return;
  const id='teacher-'+person.routeKey,wp=route.p.map(([x,z])=>({x,z}));const {x,z}=wp[0],end=wp[1];
  const home=rooms.find(r=>r.id===route.room);
  if(!home||home.floor!==0||wp.some(q=>Math.abs(q.x-home.x)>=home.w/2||Math.abs(q.z-home.z)>=home.d/2))return;
  const teacher={id,kind:'teacher',teacherKey:id,staffName:person.name,subject:subjects[0],subjects,floor:0,homeRoomId:route.room,fictional:true,appearance:route.appearance};
  const subjectRoutes={},subjectRoomIds={};
  for(const [sub,alt] of Object.entries(route.bySubject||{})){
    const ar=rooms.find(r=>r.id===alt.room&&r.floor===0),path=alt.p.map(([x,z])=>({x,z}));
    if(subjects.includes(sub)&&ar&&path.length>1&&path.every(q=>Math.abs(q.x-ar.x)<ar.w/2&&Math.abs(q.z-ar.z)<ar.d/2)){subjectRoutes[sub]=path;subjectRoomIds[sub]=ar.id;}
  }
  npcs.push({...teacher,name:person.name,role:person.role,x,z,yaw:Math.atan2(end.x-x,end.z-z),color:route.color,waypoints:wp,...(Object.keys(subjectRoutes).length?{subjectRoutes,subjectRoomIds}:{})});
  interactables.push({...teacher,npcId:id,label:(person.routeKey==='alfa'?'Dyrektor: ':'Nauczyciel: ')+person.name,role:person.role,x,z,radius:1.45,description:'Fikcyjny awatar kadry. Wygląd, rozmowa, miejsce i zachowanie w grze są wymyślone.'});
}
for(const person of window.SchoolFaculty?.staff||[]){const route=teacherRoutes[person.routeKey];if(route&&person.subjects?.length)addSymbolicTeacher(person,route);}
// The four assembly attendees are invented, nameless game avatars, not identified real pupils.
const audience=[[8.55,29.8,'#9baca4'],[9.55,30.15,'#baa084'],[8.65,30.95,'#87a7aa'],[9.55,31.02,'#aa95a3']];
for(let i=0;i<audience.length;i++){
  const [x,z,color]=audience[i];npcs.push({id:'apel-uczen-'+(i+1),kind:'student',name:'Uczeń w grze',role:'Fikcyjny uczestnik apelu szkolnego',x,z,yaw:Math.atan2(apX-x,apZ-z),color,floor:0,fictional:true,waypoints:[]});
}
interactables.push({id:'apel',kind:'assembly',label:'Apel szkolny (w grze)',x:11.10,z:32.0,radius:1.45,floor:0,description:'Rozpocznij krótki apel w fikcyjnej sali gimnastycznej. Przemówienie, uczestnicy i miejsce zgromadzenia należą wyłącznie do świata gry.'});
interactables.push({id:'playground',kind:'playground',label:'Plac zabaw (w grze)',x:-18.60,z:20.17,radius:1.65,floor:0,description:'Fikcyjna kolorowa strefa rekreacji za wiatą rowerową. Dekoracje służą wyłącznie grze; nie odwzorowują prawdziwego placu zabaw ani jego lokalizacji.'});
// All scene dimensions, levels and connecting areas are imaginary and should not be used for real navigation.
// Fictional support staff; names and routines are invented for this game.
const canteenCounter=interactables.find(p=>p.id==='bufet');
Object.assign(canteenCounter,{label:'Stołówka — Pan Marek',description:'Wybierz wirtualny posiłek u pracownika stołówki (postać fikcyjna).'});
npcs.push({id:'canteen-worker',kind:'adult',staffName:'Pan Marek',name:'Pan Marek',role:'Pracownik stołówki • fikcyjny awatar',x:-12.75,z:37.8,yaw:Math.PI/2,color:'#e6dfc9',floor:0,fictional:true,waypoints:[]});
function cleaningStaff(id,name,x,z,floor,ends,color){
  npcs.push({id,kind:'adult',staffName:name,name,role:'Sprzątaczka • fikcyjny awatar',x,z,yaw:0,color,floor,fictional:true,waypoints:ends.map(([x,z])=>({x,z})),speed:.55});
  interactables.push({id,kind:'npc',npcId:id,label:'Porozmawiaj: '+name,x,z,floor,radius:1.55,role:'Sprzątaczka • fikcyjna postać',description:'Pracownica porządkowa w świecie gry.',dialogue:[{line:'Dzień dobry, miłego dnia!',choices:[{label:'W czym mogę pomóc?',reply:'Odłóż śmieci do kosza i zostaw po sobie czysty stolik. Dziękuję!'},{label:'Miłego dnia!',reply:'Dziękuję, Tobie również!'}]}]});
}
cleaningStaff('cleaner-one','Pani Ada',-1.2,15,0,[[-1.2,15],[-1.2,17],[-1.2,19]],'#64877d');
cleaningStaff('cleaner-two','Pani Ewa',43,8,1,[[43,8],[43,11],[43,14]],'#957388');
// Original fictional pupil; a common surname is a game nickname, not any real pupil.
npcs.push({id:'student-k',kind:'student',name:'Kacper Kozłowski',role:'Uczeń • fikcyjna postać',x:1.05,z:19.5,yaw:0,color:'#6e8498',floor:0,fictional:true,waypoints:[{x:1.05,z:19.5},{x:1.05,z:21.5},{x:1.05,z:23.5}],speed:.72});
interactables.push({id:'student-k',kind:'npc',npcId:'student-k',label:'Porozmawiaj: Kacper Kozłowski',role:'Uczeń • fikcyjna postać',x:1.05,z:19.5,floor:0,radius:1.5,description:'Uczeń klasy VIII. Porozmawiaj o piłce nożnej lub o przerwie.',dialogue:[{line:'Cześć! Mam przekąski na przerwę. Jak mija dzień?',choices:[{label:'Pogadajmy o piłce',reply:'Chętnie! Harry Kane świetnie ustawia się do strzału.'},{label:'Co masz na przekąskę?',reply:'Chipsy, burger i frytki. Potem idę na zajęcia.'},{label:'Idę na lekcję',reply:'Powodzenia na zajęciach!'}]}]});
// An original fictional student; fantasy banknotes are visual props, not a game economy.
npcs.push({id:'student-bolek',kind:'student',name:'Bolek',role:'Uczeń • fikcyjna postać',x:-1.05,z:20.8,yaw:0,color:'#303c55',floor:0,fictional:true,waypoints:[{x:-1.05,z:20.8},{x:-1.05,z:23.1},{x:-1.05,z:25.4}],speed:.72});
interactables.push({id:'student-bolek',kind:'npc',npcId:'student-bolek',label:'Porozmawiaj: Bolek',role:'Uczeń • fikcyjna postać',x:-1.05,z:20.8,floor:0,radius:1.5,description:'Całkowicie wymyślona postać gry. Lubi elegancję i fascynuje się oszczędzaniem.',dialogueNote:'Kolorowe banknoty są wyłącznie ozdobami w grze; po chwili znikną z podłogi.',dialogue:[{line:'Cześć, jak mija dzień?',choices:[{label:'Uważaj na kieszeń!',reply:'Dzięki za pomoc.'},{label:'Pogadajmy o finansach',reply:'Jasne! Planowanie wydatków i oszczędzanie to świetne nawyki.'}]}]});
// The reading room hosts an optional afternoon chess workshop.
const coach={id:'chess-coach',name:'Pan Ziółkowski',role:'Instruktor szachów · 15:00–16:00',x:6.05,z:36.32,floor:0};
npcs.push({...coach,kind:'adult',ambientDisabled:true,staffName:coach.name,yaw:Math.PI*.25,color:'#303c49',fictional:true,waypoints:[]});
interactables.push({...coach,kind:'npc',npcId:coach.id,label:'Szachy · '+coach.name,radius:1.5,description:'Biblioteka i czytelnia · 15:00–16:00'});
// Assign teaching rooms evenly, five per level. Retain the former lower rooms as recreation and study spaces.
const relocated={agora:extension[0],kod:extension[1],sztuka:extension[2]};
for(const [id,dest] of Object.entries(relocated)){
 const old=rooms.find(r=>r.id===id),original=old.label;old.label={agora:'Klub uczniowski',kod:'Klub projektowy',sztuka:'Strefa odpoczynku'}[id];delete old.subject;
 for(const sign of signs)if(sign.floor===0&&Math.abs(sign.x-old.x)<old.w/2+.6&&Math.abs(sign.z-old.z)<old.d/2&&(sign.text===original||Math.abs(sign.x)<3.15&&sign.text.length>3))sign.text=old.label;
 for(let j=0;j<dest.subjects.length;j++){
  const sub=dest.subjects[j],p=interactables.find(q=>q.id===sub&&q.kind==='lesson');if(!p)continue;
  Object.assign(p,{x:U+dest.side*10.4,z:dest.z+(j-(dest.subjects.length-1)/2)*1.46,floor:1,description:dest.name+' · rozpocznij lekcję: '+p.label+'.'});
  // Keep the existing live lesson stations unchanged, but make the wall board a
  // readable vertically stacked menu instead of putting plaques across the windows.
  const yy=3.9+1.51+((dest.subjects.length-1)/2-j)*.36;
  plaque(U+dest.side*12.62,yy,dest.z,-dest.side,0,2.04,.28,p.label,P.white,dest.color);signs.at(-1).floor=1;boxes.at(-1).floor=1;boxes.at(-1).fixtureFinish='upper-teaching-board';
 }
 let teacherSlot=0;const moveRoute=(path,slot=0)=>path.map((_,j)=>({x:U+dest.side*3.42,z:dest.z-2.65+slot*2.7+j*.65}));
 for(const n of npcs.filter(q=>q.kind==='teacher')){
  if(n.homeRoomId===id){n.homeRoomId=dest.id;n.waypoints=moveRoute(n.waypoints,teacherSlot++%2);Object.assign(n,{...n.waypoints[0],floor:1});const q=interactables.find(q=>q.id===n.id);Object.assign(q,{...n.waypoints[0],floor:1,homeRoomId:dest.id});}
  for(const [sub,roomId] of Object.entries(n.subjectRoomIds||{}))if(roomId===id){n.subjectRoomIds[sub]=dest.id;n.subjectRoutes[sub]=moveRoute(n.subjectRoutes[sub]);}
 }
}
// True stacked interior: logical floor layers are disjoint for collision checks, but the
// rendered footprint is aligned vertically. The virtual school plan is entirely invented.
const stair={stacked:true,lowerX:0,upperX:43,stairX:72,entryZ:34.0,exitZ:40.95,startZ:34.35,endZ:40.55,width:2.86,rise:3.9,steps:24};
function cutRect(list,filter,x0,x1,z0,z1){for(let i=list.length-1;i>=0;i--){const o=list[i];if(!filter(o))continue;const l=o.x-o.w/2,r=o.x+o.w/2,n=o.z-o.d/2,f=o.z+o.d/2;const a=Math.max(l,x0),c=Math.min(r,x1),d=Math.max(n,z0),e=Math.min(f,z1);if(c<=a||e<=d)continue;const pieces=[];for(const [xl,xr,zl,zr] of [[l,a,n,f],[c,r,n,f],[a,c,n,d],[a,c,e,f]])if(xr-xl>.005&&zr-zl>.005)pieces.push({...o,x:rnd((xl+xr)/2),z:rnd((zl+zr)/2),w:rnd(xr-xl),d:rnd(zr-zl)});list.splice(i,1,...pieces);}}
// Open the ceiling and the upper floor slab above the fully internal stair flight.
cutRect(boxes,o=>o.floor===0&&o.kind==='roof'&&o.y<4,-1.47,1.47,stair.entryZ,stair.exitZ);
// Remove the fixture with no ceiling above the open virtual stairwell.
for(let i=boxes.length-1;i>=0;i--){const o=boxes[i];if(o.floor===0&&o.kind==='light'&&o.y>H-.35&&o.y<4&&Math.abs(o.x-stair.lowerX)+o.w/2<1.47&&o.z-o.d/2>=stair.entryZ&&o.z+o.d/2<=stair.exitZ)boxes.splice(i,1);}
cutRect(boxes,o=>o.floor===1&&o.kind==='floor'&&o.y<4.10,43-1.47,43+1.47,stair.entryZ,stair.endZ);
// Exterior appearance only: use the photograph's cream plaster, salmon-colored vertical
// accents, dark pitched left roof and taller flat right block. The invented interior,
// walkable areas, access, stairwell and collision system are kept exactly as in v22.
const fB=boxes.length,fS=signs.length;
const splitWing=44.4,leftEdge=29.9,rightEdge=56.1,flatTop=8.42;
const facadeCream='#f4dfbf',facadePeach='#d8a086',roofGray='#484649',fasciaDark='#343336';
function outerPane(x,y,w,h,front){
 b(x,y,front,w+.22,h+.22,.06,facadePeach,'wall');
 b(x,y,front-.065,w,h,.10,exterior.white,'window');
 for(const side of [-1,1]){b(x+side*w*.24,y,front-.125,w*.44,h-.18,.032,'#acc4ca','window');b(x+side*w*.24,y+.19*h,front-.15,w*.44,.047,.035,exterior.white);}
 b(x,y,front-.16,.070,h-.06,.05,exterior.white);b(x,y-h/2-.055,front-.16,w+.15,.085,.20,exterior.white);
}
// Flat-roofed, slightly taller right-hand visual block.
const rightMid=(splitWing+rightEdge)/2,rightW=rightEdge-splitWing;
b(rightMid,(3.82+flatTop)/2,-.18,rightW,flatTop-3.82,.16,facadeCream,'wall');
b(rightMid,4.14,-.28,rightW,.23,.09,facadePeach,'wall');
for(const x of [45.8,49.9,54])outerPane(x,6.04,2.34,2.08,-.31);
for(const x of [47.85,51.95])b(x,6.04,-.28,1.58,2.1,.075,facadePeach,'wall');
b(rightMid,flatTop+.06,UZ/2,rightW+.46,.22,UZ+.55,fasciaDark,'roof');
b(rightMid,flatTop-.04,-.40,rightW+.50,.15,.23,roofGray,'roof');
// Matching right exterior side trim above the original upper room ceiling.
b(rightEdge-.05,7.99,UZ/2,.12,.87,UZ,facadeCream,'wall');
b(splitWing+.03,7.99,UZ/2,.12,.87,UZ,facadeCream,'wall');
b(rightMid,7.99,UZ-.01,rightW,.87,.13,facadeCream,'wall');
// v27: continuous metal roof sheets, folded coping and a projecting cross-gable.
// Entirely invented decorative geometry. Roof art never registers a collider or a station.
const leftW=splitWing-leftEdge,leftMid=(leftEdge+splitWing)/2;
const metal={slate:'#745248',deep:'#63453d',seam:'#856456',edge:'#50362e',
             lip:'#899497',soffit:'#a39079',shade:'#393f42',silk:'#788384'};
function roofArt(part,x,y,z,w,h,d,clr,rx=0,rz=0){
 b(x,y,z,w,h,d,clr,'roof');
 const q=boxes.at(-1);q.roofArt=part;if(rx)q.rotX=rx;if(rz)q.rotZ=rz;
}
// Replace the old 64 horizontal slices with a single pitch. Standing seams run down
// the slope rather than across it; both render paths use the same rotated box normals.
const apron={z0:-2.57,z1:.10,y0:3.98,y1:7.80},dz=apron.z1-apron.z0,dy=apron.y1-apron.y0;
const ang=-Math.atan2(dy,dz),len=Math.hypot(dy,dz);
const surface=(part,x,w,h,depth,t,col,stand=0)=>{
 const y=apron.y0+t*dy+stand*Math.cos(ang),z=apron.z0+t*dz+stand*Math.sin(ang);
 roofArt(part,x,y,z,w,h,depth,col,ang);
};
surface('slope',leftMid,leftW+.50,.16,len,.5,metal.slate);
const panelCount=18;
for(let i=0;i<panelCount;i++){
 const x=leftEdge-.21+(i+.5)*(leftW+.42)/panelCount;
 // Broad tonal variation, only on the sheet top, kept subtle at courtyard distance.
 surface('pan',x,(leftW+.42)/panelCount-.024,.018,len-.055,.50,
     ['#67483c','#735347','#67493e','#705044'][i%4],.085);
}
for(let i=0;i<=panelCount;i++){
 const x=leftEdge-.21+i*(leftW+.42)/panelCount;
 surface('standing-seam',x,.048,.069,len+.025,.50,metal.seam,.11);
}
roofArt('apron-edge',leftMid,3.966,-2.62,leftW+.53,.18,.18,metal.edge);
roofArt('apron-lip',leftMid,4.047,-2.71,leftW+.57,.043,.073,metal.lip);
roofArt('apron-soffit',leftMid,3.883,-2.54,leftW+.43,.043,.24,metal.soffit);
// Shallow rear slopes close the silhouette from the garden, still below the high wing.
b(leftMid,7.68,UZ/2,leftW+.22,.20,UZ+.20,roofGray,'roof');
b(leftEdge+.05,7.48,UZ/2,.11,.44,UZ,facadeCream,'wall');
for(const side of [-1,1]){
 const rise=.44,run=leftW/2+.17,len=Math.hypot(rise,run);
 roofArt('long-wing',leftMid+side*run/2,7.83+rise/2,UZ/2,len,.11,UZ+.26,
     side<0?metal.deep:metal.slate,0,-side*Math.atan2(rise,run));
}
roofArt('long-ridge',leftMid,8.305,UZ/2,.19,.09,UZ+.33,metal.seam);
// Gable plaster stays below an unbroken sloping bargeboard. The two sloping planes
// project from the main roof profile, so the dormer reads as a volume, not a flat decal.
const gL=31.25,gR=42.65,gM=(gL+gR)/2,gW=gR-gL,gBase=3.95,gRise=3.52,N=57;
for(let i=0;i<N;i++){const x=gL+(i+.5)*gW/N,h=gRise*(1-Math.abs(2*(i+.5)/N-1));if(h>.018)b(x,gBase+h/2,-2.76,gW/N+.012,h,.20,facadeCream,'wall');}
const gFront=-3.03,gBack=-.07,gRun=gW/2+.19,gTan=gRise/(gW/2),gAngle=Math.atan(gTan),gLen=gRun/Math.cos(gAngle);
const ridgeY=gBase+gRise+.06;
for(const side of [-1,1]){
 const rz=-side*gAngle,x=gM+side*gRun/2,y=ridgeY-gRun*gTan/2;
 roofArt('gable-plane',x,y,(gFront+gBack)/2,gLen+.038,.10,gBack-gFront,
         side<0?metal.slate:metal.deep,0,rz);
 // Paired shadow and hem colors make the eave legible from underneath the overhang.
 roofArt('gable-soffit',x,y-.068,gFront+.055,gLen+.06,.105,.23,metal.soffit,0,rz);
 roofArt('bargeboard',x,y+.018,gFront-.018,gLen+.09,.15,.14,metal.edge,0,rz);
 roofArt('barge-lip',x,y+.094,gFront-.065,gLen+.10,.044,.072,metal.lip,0,rz);
 const eaveX=gM+side*gRun,eaveY=ridgeY-gRun*gTan;
 roofArt('gable-return',eaveX,eaveY+.008,(gFront+gBack)/2,.095,.105,gBack-gFront+.045,metal.edge);
 roofArt('gable-return-lip',eaveX+side*.037,eaveY+.066,(gFront+gBack)/2,.06,.025,gBack-gFront+.064,metal.lip);
 // Standing seams follow the fall of the cross-roof, joining the ridge to the eave.
 for(let i=0;i<5;i++){
  const z=gFront+.32+i*.56;
  roofArt('gable-seam',x,y+.083,z,gLen,.046,.048,metal.seam,0,rz);
 }
}
roofArt('ridge',gM,ridgeY+.115,(gFront+gBack)/2,.235,.12,gBack-gFront+.15,metal.seam);
outerPane(gM-.86,5.75,.95,1.04,-2.91);outerPane(gM+.86,5.75,.95,1.04,-2.91);
b(gM,gBase-.025,-2.78,gW+.14,.12,.24,roofGray,'roof');
// Higher wing retains a flat skyline. Pale zinc drip-edge wraps the corners; the
// smaller folded joints sit proud of the fascia so the edge is legible in side light.
const outerW=rightW+.64,zNear=-.43,zFar=UZ+.22,zSpan=zFar-zNear;
for(const zz of [zNear,zFar]){
 roofArt('parapet',rightMid,flatTop+.115,zz,outerW,.21,.17,metal.edge);
 roofArt('coping',rightMid,flatTop+.238,zz,outerW+.055,.057,.245,metal.lip);
 roofArt('underlip',rightMid,flatTop-.014,zz,outerW-.015,.042,.193,metal.soffit);
 for(let j=1;j<=6;j++)roofArt('fold',rightMid-outerW/2+j*outerW/7,flatTop+.136,zz,
         .042,.173,.198,metal.silk);
}
for(const side of [-1,1]){
 const xx=rightMid+side*(outerW/2-.078);
 roofArt('parapet-side',xx,flatTop+.115,(zNear+zFar)/2,.16,.21,zSpan,metal.edge);
 roofArt('coping-side',xx,flatTop+.238,(zNear+zFar)/2,.239,.057,zSpan,metal.lip);
}
for(let i=fB;i<boxes.length;i++)boxes[i].floor=1;for(let i=fS;i<signs.length;i++)signs[i].floor=1;
// The two storeys share the same visible building. The stair flight joins the halls internally.
const nB=boxes.length,nC=colliders.length,nS=signs.length;
for(let i=0;i<stair.steps;i++){const dz=(stair.endZ-stair.startZ)/stair.steps,z=stair.startZ+(i+.5)*dz,h=(i+1)*stair.rise/stair.steps;
 b(72,h/2-.025,z,2.81,h+.05,dz+.009,'#a9a392','furniture');b(72,h-.012,z,2.83,.024,dz+.011,'#e0d6bf','floor');b(72,h+.005,z-dz/2+.033,2.83,.018,.071,'#8d9f9b','floor');
 // Low balustrades, not boxed-in walls: one can see the upper landing while climbing.
 for(const side of [-1,1]){const x=72+side*1.40;b(x,h+.52,z,.07,.07,dz+.028,'#8aaba2','furniture');b(x,h+1.025,z,.085,.075,dz+.028,'#457068','furniture');if(i%2===0)b(x,h+.50,z,.065,1.02,.065,P.steel);}
}
for(const [a,c,y] of [[stair.entryZ,stair.startZ,0],[stair.endZ,stair.exitZ,stair.rise]])b(72,y-.035,(a+c)/2,2.84,.07,c-a,'#e0d6bf','floor');
for(const side of [-1,1])block(72+side*1.42,(stair.entryZ+stair.exitZ)/2,.12,stair.exitZ-stair.entryZ);
for(let i=nB;i<boxes.length;i++)boxes[i].floor=2;for(let i=nC;i<colliders.length;i++)colliders[i].floor=2;for(let i=nS;i<signs.length;i++)signs[i].floor=2;
room('schody-chodzone','Klatka schodowa w grze',72,(stair.entryZ+stair.exitZ)/2,stair.width,stair.exitZ-stair.entryZ);rooms.at(-1).floor=2;
// Block ground-floor entry to the raised stair from the sides/rear, and protect the upper opening.
// A player crossing the entrance plane walks onto the first tread before meeting these boxes.
block(0,(stair.startZ+.03+stair.exitZ)/2,2.88,stair.exitZ-stair.startZ-.03);colliders.at(-1).floor=0;
block(43,(stair.entryZ+stair.endZ)/2,2.88,stair.endZ-stair.entryZ);colliders.at(-1).floor=1;
const guardB=boxes.length;
for(const side of [-1,1]){const x=43+side*1.50;for(let z=stair.entryZ;z<stair.endZ;z+=.62)b(x,4.41,z,.075,1.02,.075,P.steel);b(x,4.93,(stair.entryZ+stair.endZ)/2,.095,.075,stair.endZ-stair.entryZ,'#457068');b(x,4.42,(stair.entryZ+stair.endZ)/2,.05,.06,stair.endZ-stair.entryZ,'#8aaba2');}
// End posts are already part of the side rails; omit the two identical corner meshes.
for(const x of [42.25,43,43.75])b(x,4.41,stair.entryZ,.075,1.02,.075,P.steel);b(43,4.93,stair.entryZ,3.05,.075,.09,'#457068');b(43,4.42,stair.entryZ,3.05,.055,.06,'#8aaba2');
for(let i=guardB;i<boxes.length;i++)boxes[i].floor=1;
interactables.push({id:'stairs-up',kind:'stairs',label:'Schody na piętro — idź do przodu',x:0,z:stair.entryZ-.40,radius:1.15,floor:0,targetFloor:1,targetX:43,targetZ:stair.exitZ+.45,targetYaw:0,description:'Idź na koniec głównego korytarza i wejdź po stopniach.'});
interactables.push({id:'stairs-down',kind:'stairs',label:'Schody na parter — zejdź pieszo',x:43,z:stair.exitZ+.45,radius:1.15,floor:1,targetFloor:0,targetX:0,targetZ:stair.entryZ-.40,targetYaw:Math.PI,description:'Zejdź wewnętrznymi schodami do holu.'});
plaque(-1.72,2.45,stair.startZ,0,-1,1.45,.42,'SCHODY ↑',P.white,P.pine);boxes.at(-1).floor=0;signs.at(-1).floor=0;
plaque(41.28,6.35,stair.exitZ-.12,0,1,1.45,.42,'SCHODY ↓',P.white,P.pine);boxes.at(-1).floor=1;signs.at(-1).floor=1;
// Relocate virtual walkers to the free side aisles around the stairwell.
for(const [id,x] of [['kalina',-1.00],['pietro-mila',44.2],['cleaner-two',43],['maks',1.96]]){const n=npcs.find(p=>p.id===id);if(!n)continue;n.x=x;n.waypoints=n.waypoints.map(p=>({...p,x}));const q=interactables.find(p=>p.npcId===id);if(q)q.x=x;}
// Physical rendering coordinates. The logical charts retain all room, save and collision identifiers;
// both sides of each seam have precisely the same physical position and height.
function physical(p){const floor=Number.isInteger(p.floor)?p.floor:(floors.find(f=>p.x>=f.minX&&p.x<=f.maxX&&p.z>=f.minZ&&p.z<=f.maxZ)?.id??0);const shift=floor===1?43:floor===2?72:0;return {...p,x:p.x-shift,floor};}
// Entirely invented class-model catalogue, not a school population or class list.
// A few existing fictional avatars are representative models; no new walkers,
// classrooms, timetables, locations or other population information are created.
const grades=['Przedszkole','Klasa I','Klasa II','Klasa III','Klasa IV','Klasa V','Klasa VI','Klasa VII','Klasa VIII'];
const romans=['0','I','II','III','IV','V','VI','VII','VIII'];
const modelCounts=[7,6,8,7,6,9,7,8,6]; // arbitrary illustrative catalogue sizes only
const sizeBases=[1.07,1.15,1.23,1.30,1.38,1.46,1.53,1.60,1.67];
const assignment={
 'apel-uczen-1':[0,'Pestka',1.07],'apel-uczen-2':[1,'Kropka',1.17],
 'apel-uczen-3':[2,'Piórko',1.24],'apel-uczen-4':[3,'Sówka',1.32],
 'lena':[4,null,1.39],'olo':[5,null,1.46],'maks':[6,null,1.52],
 'pietro-mila':[7],'rozmowa-nela':[7],'rozmowa-feliks':[7],
 'kalina':[8],'rozmowa-irys':[8],'student-k':[8],'student-bolek':[8]
};
const cohortProfiles={};
for(const n of npcs){const a=assignment[n.id];if(!a)continue;const [grade,alias,height]=a;n.cohortId=grade;n.cohortLabel=grades[grade];n.fictional=true;if(alias)n.name=alias;cohortProfiles[n.id]=Object.freeze({grade,height:Number.isFinite(height)?height:null});}
for(const q of interactables){const a=assignment[q.npcId||q.id];if(a){q.cohortId=a[0];q.cohortLabel=grades[a[0]];}}
const catalogueMotifs=['Promyk','Koral','Motyl','Żwirek','Mięta','Fala','Płatek','Rysik','Zefir'];
const catalogueColors=['#6489ac','#c68c74','#92a77a','#b28bab','#cfac65','#6e9995','#7485a1','#b87d90','#8da787'];
const studentGroups=Object.freeze(grades.map((label,grade)=>{
 const samples=npcs.filter(n=>n.cohortId===grade).map(n=>Object.freeze({id:n.id,alias:n.name,active:true}));
 for(let j=samples.length;j<modelCounts[grade];j++){
  const id='class-preview-'+grade+'-'+(j+1),alias=catalogueMotifs[(grade*3+j)%catalogueMotifs.length]+' '+romans[grade]+'-'+(j+1),height=+(sizeBases[grade]+(((j*3+grade*2)%7)-3)*.008).toFixed(3);
  samples.push(Object.freeze({id,alias,active:false,color:catalogueColors[(grade+j*2)%catalogueColors.length]}));cohortProfiles[id]=Object.freeze({grade,height});
 }
 return Object.freeze({id:grade,label,homeroom:grade>=4?'Wychowawca grupy '+romans[grade]+' • fikcyjna rola':null,samples:Object.freeze(samples)});
}));
window.SchoolWorld={boxes,colliders,rooms,interactables,npcs,signs,seats,stair,physical,floorZones:floors,studentGroups,cohortProfiles:Object.freeze(cohortProfiles),spawn:{x:0,z:-8.5,yaw:0},title:'Szkoła w Jutrzence',note:'Wirtualne wnętrza, postacie i plan dnia są fikcyjne. Autorska fikcyjna gra edukacyjna; nie przedstawia rzeczywistego planu szkoły.'};
})();
