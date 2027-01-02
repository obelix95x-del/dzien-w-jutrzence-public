/* Exterior dimensions estimated from the scale bar. The playable classrooms
   and concert stage retain their own more spacious interior coordinates. */
(function(w){
'use strict';
if(!w?.grounds)return;
const cream='#f2dab9',warm='#db9c80',brown='#53392f',white='#faf4e5',metal='#544237',roof='#664237';
const shell=[],signs=[];
function part(x,y,z,width,height,depth,color,kind='wall',rx=0,rz=0){
 shell.push({x,y,z,w:width,h:height,d:depth,color,kind,floor:3,rotX:rx,rotZ:rz});
}
function lawn(x,z,width,depth,c='#81934e',y=-.035){part(x,y-.05,z,width,.1,depth,c,'lawn');}
function strip(x,z,width,depth,c='#b6a48b',y=.012){part(x,y-.04,z,width,.08,depth,c,'pavers');}
function trim(x,z,width,depth,h){
 part(x,h/2,z,width,h,depth,cream,'stucco');
 part(x,.31,z,width+.065,.62,depth+.065,'#ba9174','stucco');
 part(x,.63,z,width+.104,.047,depth+.104,'#926d52');
 part(x,h-.16,z,width+.12,.22,depth+.12,'#c7ab8e');
}
// Wall-aligned reveal, two recessed panes, transom, sill and painted frame.
function windowBay(x,y,z,width,height,dx,dz,bars=2,rows=1,tint='#3f5359'){
 function slab(u,v,inset,a,b,c,k){
   part(x+dz*u+dx*inset,y+v,z+dx*u+dz*inset,dx?.058:a,b,dx?a:.058,c,k);
 }
 slab(0,0,.026,width+.19,height+.17,'#ae8667');
 slab(0,0,.06,width+.078,height+.073,white);
 slab(0,0,.094,width-.084,height-.07,tint,'glazing');
 for(let i=1;i<bars;i++)slab(width*(i/bars-.5),0,.136,.065,height,white);
 for(let i=1;i<=rows;i++)slab(0,height*(rows===1?.238:i/(rows+1)-.5),.136,width,.067,white);
 slab(0,-height*.5-.071,.145,width+.23,.088,metal);
 slab(0,-height*.5-.015,.17,width+.18,.034,'#a79680');
}
function pipe(x,z,h){
 part(x,h*.5,z,.086,h,.092,metal);
 for(let y=.45;y<h;y+=1.96)part(x,y,z,.114,.048,.12,'#392820');
}
function vent(x,z,y){
 part(x,y+.44,z,.52,.97,.59,'#dfcdb1','stucco');
 part(x,y+.95,z,.66,.077,.71,'#594738','roof');
}
function pitched(x,z,width,depth,eave,rise,cross=false){
 const run=(cross?width:depth)/2,angle=Math.atan2(rise,run),len=Math.hypot(run,rise);
 for(const s of [-1,1]){
   const X=x+(cross?s*run/2:0),Z=z+(cross?0:s*run/2),rx=cross?0:s*angle,rz=cross?-s*angle:0;
   part(X,eave+rise/2,Z,cross?len+.1:width,.147,cross?depth:len+.1,roof,'roof',rx,rz);
   const count=Math.ceil((cross?depth:width)/.42);
   for(let j=0;j<count;j++){
     const off=(j+.5)/count-.5;
     part(X+(cross?0:off*width),eave+rise/2+.088,Z+(cross?off*depth:0),cross?len:.032,.046,cross?.032:len,'#896653','roof',rx,rz);
   }
   part(x+(cross?s*run:0),eave,z+(cross?0:s*run),cross?.144:width,.185,cross?depth:.144,brown,'roof');
   if(cross)part(X,eave+rise/2,z-depth/2,len+.17,.195,.16,brown,'roof',0,rz);
 }
 part(x,eave+rise+.09,z,cross?.19:width,.116,cross?depth:.19,'#89604d','roof');
 // Solid gable ends under both slopes.
 for(let i=0;i<54;i++){
   const h=rise*(1-(i+1)/54.5);
   part(x,eave+h/2-.055,z,cross?2*run*(i+1)/54*.96:width-.67,h,cross?depth-.38:2*run*(i+1)/54*.96,cream,'stucco');
 }
}
lawn(0,0,420,420,'#74864a',-.32);
lawn(-9,33,96,98);
for(let i=0;i<5;i++){
 const x=-45-i*8;
 strip(x,-9,3.8,17,'#aa9877');
}

for(let i=0;i<82;i++){
 const x=(i%2?1:-1)*(39+Math.abs(Math.sin(i*17.64))*22),z=-3+i*1.15;
 const h=3+Math.abs(Math.cos(i*13.85))*5;
 part(x,h*.26,z,.24,h*.52,.24,'#71543a');
 part(x,h*.66,z,h*.67,h*.79,h*.62,i%3?'#597038':'#40572e','plant');
}
for(let j=-1;j<=1;j+=2)for(let i=0;i<4;i++){
 const x=j<0?-49:34,z=13+i*16.5;
 const c=i%2?'#e7c7a6':'#deb680';
 part(x,1.98,z,10,3.96,9,c,'stucco');
 for(const s of [-1,1]){
   part(x+s*2.68,5.17,z,6.14,.18,9.87,i%2?'#934739':'#695447','roof',0,-s*.48);
   for(const k of [-1,0,1])windowBay(x+s*5,1.93,z+k*2.51,1.54,1.72,s,0);
 }
 for(let a=0;a<15;a++)part(x,3.92+(a+.5)*.177,z,9.54-.67*a,.18,9,c);
 for(let a=0;a<8;a++)part(x-j*8,.87,z-7+a*2,2.31,1.98,2.49,a%2?'#4c662e':'#586c33','plant');
}

lawn(-14,-5.6,39,11.3,'#879754',-.006);
strip(-9,-2.16,25,1.8);
strip(-25.5,19,2.52,44,'#ab9a84',.022);
strip(-13,40.5,26,2.48);
strip(-4.2,25,2.18,30);
strip(16.8,20.5,2.7,44);
strip(5.5,44.31,26,2.32);strip(-5.82,42.4,2.42,3.6);
strip(21.75,50,4,43,'#a89b88');
strip(-8,69.3,96,3.8,'#80766b');
strip(-9,-15.25,54,4.5,'#c0ab92',.005);
strip(-9,-12.17,54,1.62,'#b17b67',.014);strip(-19,-4.43,12,1.38);strip(-14.97,-3.22,2.38,3.25);
// Front single-storey section, projecting gable, and recessed side entrance.
trim(-12.9,5.25,20.2,10.5,4.16);
pitched(-12.95,5.25,20.86,11.24,4.18,3.05);
pitched(-11.98,2.42,11.52,6.03,4.21,3.81,true);
for(const x of [-12.78,-11.18])windowBay(x,5.56,-.41,1.08,1.59,0,-1,1,0);
for(const x of [-18.16,-11.46,-8.92])part(x,2.13,-.018,3,1.92,.057,warm,'stucco');
for(const x of [-20.95,-16.93,-12.82,-10.22,-7.62,-4.76])windowBay(x,2.08,-.048,1.57,1.79,0,-1);
for(const x of [-21.5,-18.48,-15.46,-12.44,-9.42,-6.4])windowBay(x,2.1,10.51,1.74,1.84,0,1);
for(const z of [2.41,7.23])windowBay(-23,2.1,z,1.66,1.79,-1,0);
for(const x of [-22.89,-6.17,-2.99])pipe(x,-.16,4.22);
for(const x of [-19.8,-16.6,-5.1])vent(x,5,7.14);
part(-14.97,1.21,-.105,1.56,2.42,.16,brown,'door');
for(const x of [-15.33,-14.61])part(x,1.56,-.208,.55,1.36,.06,'#423b32','glazing');
part(-14.97,3.17,-1,3.39,.15,2.32,roof,'roof',-.095);
for(const x of [-16.49,-13.45])part(x,1.55,-1.99,.055,3.09,.055,metal);
// Long two-storey wing. Front bay is stepped back from the gable.
// Recessed portal. Open the dark glass leaves when the player approaches.
trim(5.6,22.7,16.4,38.6,8.35);
part(5.6,5.675,1.7,16.4,5.35,3.4,cream,'stucco');
for(const [x,width] of [[-2.04,1.12],[7.64,12.32]]) {
 part(x,1.5,1.7,width,3,3.4,cream,'stucco');
 part(x,.31,-.02,width,.62,.06,'#ba9174');
}
part(0,.15,1.5,3,.32,4,'#c7ae8d','pavers');
part(0,1.61,3.31,3,2.77,.08,'#b0977a','wall');
part(0,2.91,1.3,.96,.08,.42,'#fff6dc','light');
part(5.6,8.37,21,17.33,.16,42.96,brown,'roof');
for(const s of [-1,1])part(5.6+s*4.32,8.81,21,8.7,.16,42.98,'#594338','roof',0,-s*.087);
for(let j=0;j<20;j++)part(5.6,8.48+.034*j,21,16.3-.85*j,.04,42,cream,'stucco');
part(5.6,9.23,21,.18,.12,43,'#3f322a','roof');
for(let j=0;j<6;j++){
 const z=4+j*6.64;
 for(let k=0;k<4;k++)part(10.21,8.957,z+(k-1.5)*1.51,5.39,.067,1.45,'#2d3740','roof',0,-.087);
 for(let k=-2;k<=2;k++)part(10.21+k*1.074,9.003-k*.094,z,.034,.025,5.99,'#8a9498','roof');
}
for(const z of [3.8,11,19.3,27.5,36.4])vent(4.26,z,9.13);
for(const z of [.16,14,28,41.83])pipe(13.98,z,8.37);
for(let i=0;i<15;i++)for(const y of [2.12,5.85]){
 const z=1.4+2.8*i;
 windowBay(13.81,y,z,1.72,1.94,1,0);
 if(i>3)windowBay(-2.61,y,z,1.71,1.94,-1,0);
}
for(const z of [11.1,24.6,41.8])pipe(-2.78,z,8.43);
for(const x of [3.9,8.19])part(x,5.8,-.012,2.3,2.17,.064,warm,'stucco');
for(const x of [1.71,6.05,10.39])windowBay(x,5.81,-.058,2.51,2.16,0,-1);
for(const x of [4.52,7.59,10.66])windowBay(x,2.1,-.023,2.31,1.93,0,-1);
// Deep entrance reveal, glazed doors, canopy, plaques and landing.
for(const x of [-1.93,1.93])part(x,1.56,-.19,.88,3.12,.39,'#965e43','stucco');
part(0,2.92,-.19,3,.4,.39,'#965e43','stucco');
part(0,1.53,-.43,2.96,2.40,.22,'#382b25','door');shell.at(-1).floor=5;
for(const s of [-1,1]){
 part(s*.716,1.61,-.559,1.25,1.88,.045,'#292d2f','glazing');shell.at(-1).floor=5;
 part(s*.124,1.17,-.625,.038,.58,.087,'#d9cdb6');shell.at(-1).floor=5;
 part(s*2.35,.39,-1.57,.23,.78,3.13,'#b48873');
 part(s*2.35,.81,-1.57,.28,.09,3.18,'#8c5c43');
}
for(let j=0;j<4;j++)part(0,.043*(4-j),-1.92-j*.37,4.53,.086*(4-j),.39,'#c5a489','pavers');
part(0,.17,-.86,4.5,.34,1.83,'#d6b69a','pavers');
part(0,3.32,-1,5.49,.22,2.56,brown,'roof');
part(0,3.195,-1,5.29,.061,2.42,'#e1c19d');
part(2.84,2.19,-.13,.91,.36,.078,'#bf4030');
part(2.84,2.61,-.13,.26,.31,.078,'#ad3429');
for(const s of [-1,1]){
 part(-2.5+s*.28,2.67,-.59,.036,1.33,.046,brown,'door',-.59,-s*.37);
 for(let j=0;j<2;j++)part(-2.5+s*.61,3.04-j*.22,-.95,.56,.225,.042,j?'#c32937':'#fffdf2','door',0,s*.14);
}
// Roofed return to the transverse sports hall.
trim(4.8,44.3,8.03,4.6,3.43);
part(4.8,3.49,44.33,8.62,.21,4.78,metal,'roof');
for(const x of [.78,8.84])windowBay(x,1.52,44.3,2.5,2.83,x<1?-1:1,0,2,1);
for(const x of [-1.23,2.53,6.3,10.25])windowBay(x,5.78,42.01,2.45,2,0,1);
trim(-1.6,53.05,26.6,13,7.91);
for(let j=0;j<9;j++){
 const x=-1.6+(j-4)*2.87;
 windowBay(x,4.32,59.56,2.52,5.03,0,1,3,3);
 if(x<-.85)windowBay(x,4.32,46.54,2.52,5.03,0,-1,3,3);
}
for(const z of [46.73,59.4])for(const x of [-15.06,11.88])pipe(x,z,7.98);
part(-1.6,7.98,53.05,27.32,.21,13.7,'#785e51','roof');
part(-1.6,8.15,53.05,27.4,.15,13.77,'#d8cbb1','roof',.013);
for(let i=0;i<46;i++)part(-15.06+i*.598,8.244,53.05,.036,.035,13.75,'#a59581','roof',.013);
for(const x of [-9,-2.2,4.6]){
 part(x,8.58,49.05,.42,.71,.46,'#978b79');
 part(x,8.98,49.05,.8,.27,.76,'#b8b2a1');
}
// Vertical metal fence and planted margins behind the classroom wing.
for(const x of [-34.97,19.7]){
 for(let i=0;i<7;i++)part(x,.69,46+i*2.47,.077,1.38,.074,'#43443a');
 for(const y of [.22,1.24])part(x,y,53,.052,.054,14.7,'#40433a');
}
for(let i=0;i<19;i++)part(-34+i*3,.67,60,.082,1.34,.075,'#554c3e');
for(const y of [.19,1.19])part(-7,y,60,54,.034,.033,'#514c40');
for(const x of [-19,-10,-6,9,16]){
 const z=63.44+.8*Math.cos(x);
 part(x,1.23,z,.23,2.46,.21,'#674b33');
 part(x,3.11,z,3.75,5.74,3.75,'#3b5c35','plant');shell.at(-1).conifer=true;
}
for(let i=-4;i<=4;i++){
 const x=i*14,z=80+Math.cos(i)*3;
 part(x,2,z,10,4,9,i%2?'#cda789':'#ecd6b6');
 for(let j=0;j<14;j++)part(x,4+(j+.5)*.179,z,9.54-j*.69,.18,9,'#dbbd9d');
 for(const s of [-1,1])part(x+s*2.67,5.25,z,6,.17,9.7,i%2?'#814d38':'#9a4934','roof',0,-s*.47);
}
// A soft verge and planted beds between the school and the playground.
for(let j=0;j<4;j++){
 const z=15+6.6*j;
 part(-18,.12,z,3.46,.21,1.56,'#806243');
 for(let k=0;k<8;k++)part(-19.42+(k%4)*.91,.73+.11*Math.cos(k+j),z+(k<4?-.36:.36),1.22,1.29,1.16,k%2?'#627035':'#647b42','plant');
}
for(const [x,z] of [[-28.3,31],[-28.3,12],[-7,37]]){
 part(x,2.3,z,.29,4.6,.33,'#674930');
 for(let j=0;j<9;j++)part(x+Math.sin(j*4)*1.51,4.35+(j%3)*.95,z+Math.cos(j*4)*1.51,3.84,3.74,3.5,j%3?'#657d3d':'#546d35','plant');
}
w.exterior={shell,signs};
})(window.SchoolWorld);
/* Layers 0–2 are the playable interiors, 3 is the surveyed exterior envelope,
   4 is the shared street and landscaping. Only the renderer uses 3 and 4. */
(function(w){
 const outer=w.exterior;
 const grounds=new Set(w.grounds);
 const exteriorLabels=new Set(w.groundsSigns);
 function prepare(world){
   const boxes=world.boxes.map(b=>{
     if(!grounds.has(b)){
       if(b.floor===0&&b.z>44.7&&b.z<46.4&&!b.schoolLink&&!b.eventDecor)return {...b,floor:4};
       return b;
     }
     if(b.z<-11.35&&b.z>-17.5&&b.w<.02)return b;
     if(b.kind==='floor'&&b.x< -24&&b.z>0&&b.d>=40)return b;
     if(b.kind==='floor'&&b.x===-25.5&&b.d<.2)return b;
     // Keep the first-person classroom wing out of the street scene.
     if(b.x>13.7&&b.x<14.5&&b.z>=0&&b.z<42||b.y>7&&b.z===1.35)return b;
     if(b.x<-14&&b.x>-22.95&&b.z>10.5&&b.z<42&&b.kind==='plant')return b;
     let kind=b.kind;
     if(kind==='floor'&&b.h>=.05&&b.w>=1.8)kind=b.color==='#74864a'||b.color==='#87985d'||b.color==='#899958'||b.color==='#849956'||b.color==='#9cc393'?'lawn':'pavers';
     return {...b,kind,floor:4};
   });
   const signs=world.signs.map(s=>exteriorLabels.has(s)?{...s,floor:4}:s);
   return {...world,boxes:boxes.concat(outer.shell),signs:signs.concat(outer.signs)};
 }
 function outside(p){
   if(p.floor!==0)return false;
   const {x,z}=p;
   if(z<-.74)return true;
   if(z<0)return Math.abs(x)>1.65;
   if(z<=42.09)return x< -13.72||x>13.72;
   if(z<46.6)return x<.88||x>8.78;
   return Math.abs(x)>19.65||z>86.22;
 }
 // The two fictional render charts share the recessed entrance. The chart
 // boundary lies in that open space rather than in a solid wall. Keep its
 // figures in the exterior draw list as they cross it; the existing depth
 // buffer still hides them behind the door, posts and back wall. Never import
 // upper floors or arbitrary interior actors into the exterior presentation.
 function inEntranceReveal(p){
   return p.floor===0&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&
     Math.abs(p.x)<1.49&&p.z>=-.74&&p.z<3.23;
 }
 function position(p){
   let {x,z}=p;
   if(x<0&&x> -23&&z>10.5&&z<44){
     x+=11.1*Math.min((x+23)/9.28,-x/13.72)*Math.min(1,(44-z)/1.9);
   }
   if(z>46.6)z=z<86.3?46.6+(z-46.6)*.338:60+(z-86.3);
   // The recess has its own existing exterior landing. Use its top for
   // newly shared figures instead of dropping their feet below that landing.
   const step=p.z>0?(inEntranceReveal(p)?.31:0):Math.max(0,Math.min(.34,(p.z+3.45)*.26))*(Math.abs(x)<2.28?1:0);
   return {...p,x,z,y:(p.y||0)+step,floor:3};
 }
 function draw(draw,c,actors,time){
   if(c.aerial)return draw({...c,floor:3},[],time);
   if(outside(c))return draw(position(c),actors.filter(p=>outside(p)||inEntranceReveal(p)).map(position),time);
   return draw(c,actors,time);
 }
 Object.assign(outer,{draw,prepare});
})(window.SchoolWorld);
