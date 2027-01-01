/* Metres on paper. Map to the campus by world.z = x, world.x = y - 23.
   The four parts of the shell are rounded to the nearest half metre. */
(function(root){
'use strict';
const shell=[[[0,0,10.5,37],[10.5,20.5,31.5,16.5],[42,24,4.5,8],[46.5,8,13,27]],[[0,20.5,42,16.5]]];
const types={
 room:['Sala','#b9daca'],corridor:['Korytarz','#fae3b4'],office:['Gabinet','#dacded'],
 wc:['Toaleta','#bde3ed'],service:['Zaplecze','#d3ddd8'],sport:['Sport','#bdd4ef'],other:['Inne','#efc9ba']
};
const blank=()=>({format:'jutrzenka-plan-1',units:'m',origin:'lewy górny róg parteru, x w prawo w stronę hali, y w dół, drzwi od lewej lub od góry',example:false,notes:'',rooms:[],markers:[]});
function example(){
 const p=blank();p.example=true;
 function add(floor,x,y,w,h,type,name,side,at){
  p.rooms.push({floor,x,y,w,h,type,name,note:'',doors:side?[{side,at}]:[]});
 }
 add(0,0,0,7.5,7,'office','Sekretariat','E',3.5);
 add(0,0,7,7.5,6.5,'office','Dyrekcja','E',3);
 add(0,0,13.5,7.5,7,'service','Zaplecze','E',3.5);
 add(0,7.5,0,3,20.5,'corridor','Korytarz');
 const rows=[
  [['Atelier liczb i ruchu','Laboratorium natury','Klub projektowy','Pracownia atlasów','Stołówka pod lipą'],
   ['Studio słowa','Klub uczniowski','Strefa odpoczynku','Sala ruchu','Biblioteka i czytelnia']],
  [['Pracownia matematyczna','Strefa cichej nauki','Pracownia obywatelska','Scena i kolor','Strefa odpoczynku'],
   ['Pracownia fizyczna','Galeria inspiracji','Laboratorium kodu','Pokój nauczycielski','Kącik czytelniczy']]
 ];
 for(const f of [0,1]){
  const ends=f?[0,8.5,17,26,34.5,42]:[0,8.5,17,25,33.5,42];
  add(f,0,26,42,4,'corridor',f?'Hol galerii':'Aleja pracowni');
  if(!f)add(0,0,20.5,2,5.5,'corridor','Hol wejściowy');
  for(const side of [0,1])rows[f][side].forEach((name,i)=>{
   const start=!f&&!side&&!i?2:ends[i],w=ends[i+1]-start;
   const type=name==='Pokój nauczycielski'?'office':name==='Sala ruchu'?'sport':i===4?'other':'room';
   add(f,start,side?30:20.5,w,side?7:5.5,type,name,side?'N':'S',Math.round(w)/2);
  });
 }
 add(0,42,24,4.5,8,'corridor','Łącznik');
 add(0,46.5,8,13,27,'sport','Hala sportowa','W',20);
 p.markers.push({floor:0,x:27,y:28,type:'stairs',name:'Schody',note:''});return p;
}
const grid=n=>Number.isFinite(n)&&Number.isInteger(2*n);
const inside=(f,x,y)=>shell[f].some(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h);
const overlap=(a,w,b,d)=>Math.max(0,Math.min(a+w,b+d)-Math.max(a,b));
const horizontal=side=>side==='N'||side==='S';
function edge(r,d){
 const h=horizontal(d.side);
 return {h,x:r.x+(h?d.at:d.side==='E'?r.w:0),y:r.y+(!h?d.at:d.side==='S'?r.h:0)};
}
function validDoor(r,d){
 if(!d||!['N','S','E','W'].includes(d.side)||!grid(d.at)||d.at<.5||d.at>(horizontal(d.side)?r.w:r.h)-.5)return false;
 const {x,y,h}=edge(r,d);
 return [-.25,.25].every(u=>[-.25,.25].every(v=>inside(r.floor,x+u,y+v)));
}
function issue(p,r,skip=r){
 if(![0,1].includes(r.floor)||!grid(r.x)||!grid(r.y)||r.x<0||r.y<0||r.x>59.5||r.y>37)return 'Wskaż miejsce na planie.';
 if(r.type==='stairs'){
  if(r.x<.5||r.x>41.5||r.y<21||r.y>36.5)return 'Schody muszą leżeć we wspólnej części obu pięter.';
  return '';
 }
 if(r.type==='note')return '';
 if(!Object.hasOwn(types,r.type)||!grid(r.w)||!grid(r.h)||r.w<1||r.h<1||r.w>59.5||r.h>37)return 'Minimalny wymiar to 1 m. Użyj kroku 0,5 m.';
 const area=shell[r.floor].reduce((sum,[x,y,w,h])=>sum+overlap(r.x,r.w,x,w)*overlap(r.y,r.h,y,h),0);
 if(area!==r.w*r.h)return 'Pomieszczenie wystaje poza obrys budynku.';
 const hit=p.rooms.find(b=>b!==skip&&b.floor===r.floor&&overlap(r.x,r.w,b.x,b.w)&&overlap(r.y,r.h,b.y,b.h));
 if(hit)return 'Tu jest już pomieszczenie „'+hit.name+'”.';
 if(!Array.isArray(r.doors)||r.doors.length>100||r.doors.some((d,i)=>!validDoor(r,d)||r.doors.slice(0,i).some(b=>b.side===d.side&&Math.abs(b.at-d.at)<1)))return 'Sprawdź położenie drzwi. Otwór musi być w ścianie wewnętrznej.';
 return '';
}
function parse(raw){
 const v=JSON.parse(raw),p=blank(),str=(s,n)=>typeof s==='string'&&s.length<=n;
 function check(ok){if(!ok)throw Error('Niepoprawny plik planu.');}
 check(v&&v.format===p.format&&v.units==='m'&&str(v.notes,4000)&&Array.isArray(v.rooms)&&Array.isArray(v.markers)&&v.rooms.length<=500&&v.markers.length<=500);
 p.example=v.example===true;p.notes=v.notes;
 for(const key of ['rooms','markers'])for(const item of v[key]){
  const {floor,x,y,type,name,note,w,h,doors}=item;
  check(str(name,80)&&str(note,1500)&&str(type,20));
  const r={floor,x,y,type,name,note};
  if(key==='rooms'){
   check(Object.hasOwn(types,type)&&Array.isArray(doors)&&doors.length<=100);
   Object.assign(r,{w,h,doors:doors.map(({side,at})=>({side,at}))});
  }else check(type==='note'||type==='stairs');
  check(!issue(p,r));p[key].push(r);
 }
 return p;
}
// Combine shared boundaries once, including the internal seams of the shell.
function build(p,f){
 const rooms=p.rooms.filter(r=>r.floor===f),segments=new Map(),boxes=[],walls=[];
 const box=(x,y,w,h,b,t,color,kind)=>boxes.push({x:y-23,z:x,y:b+t/2,w:h,d:w,h:t,color,kind});
 const key=(h,x,y)=>[+h,h?y:x,h?x:y].join('/');
 function perimeter(x,y,w,h,field){
  for(const hor of [false,true])for(const end of [0,1])for(let i=0;i<(hor?w:h);i+=.5){
   const k=key(hor,x+(hor?i:end*w),y+(hor?end*h:i));
   const s=segments.get(k)||{outer:0,corridor:0,room:0};s[field]++;segments.set(k,s);
  }
 }
 for(const [x,y,w,h] of shell[f]){
  perimeter(x,y,w,h,'outer');
  box(x+w/2,y+h/2,w,h,-.14,.14,'#dbcdb6','floor');
  box(x+w/2,y+h/2,w,h,3.35,.1,'#faf9ef','roof');
 }
 for(const r of rooms){
  perimeter(r.x,r.y,r.w,r.h,r.type==='corridor'?'corridor':'room');
  box(r.x+r.w/2,r.y+r.h/2,r.w,r.h,0,.018,types[r.type][1],'floor');
 }
 for(const r of rooms)for(const d of r.doors){
  const {x,y,h}=edge(r,d);
  for(const offset of [-.5,0])segments.delete(key(h,x+(h?offset:0),y+(h?0:offset)));
  box(x,y,h?1.12:.17,h?.17:1.12,2.25,1.1,'#926c48','wall');
  for(const u of [-.5,.5])box(x+(h?u:0),y+(h?0:u),h?.07:.17,h?.17:.07,0,2.25,'#936944','door');
 }
 const lines=new Map();
 for(const [k,s] of segments){
  if(s.outer!==1&&!s.room&&s.corridor!==1)continue;
  const [h,a,b]=k.split('/').map(Number),id=h+'/'+a;
  if(!lines.has(id))lines.set(id,[]);
  lines.get(id).push(b);
 }
 for(const [k,list] of lines){
  const [hor,a]=k.split('/').map(Number);list.sort((a,b)=>a-b);
  for(let i=0;i<list.length;i++){
   const start=list[i];while(list[i+1]===list[i]+.5)i++;
   const len=list[i]+.5-start,mid=start+len/2,x=hor?mid:a,y=hor?a:mid,w=hor?len:.13,h=hor?.13:len;
   walls.push({x,y,w,h});
   box(x,y,w,h,0,3.35,'#f1eddf','wall');
   box(x,y,w+.014,h+.014,0,1.05,'#89bcb2','wall');
   box(x,y,w+.02,h+.02,1.05,.05,'#3f766c','wall');
   box(x,y,w+.02,h+.02,0,.12,'#665c51','wall');
  }
 }
 for(const m of p.markers)if(m.type==='stairs'){
  for(let j=-4;j<=4;j++)box(m.x+j*.2,m.y,.19,1,.02,.025,j%2?'#a3672e':'#f5b644','floor');
 }
 const free=(x,y)=>inside(f,x,y)&&!walls.some(b=>Math.abs(x-b.x)<b.w/2+.18&&Math.abs(y-b.y)<b.h/2+.18);
 return {world:{boxes,signs:[],npcs:[]},free,rooms};
}
root.PlanModel={shell,types,blank,example,edge,validDoor,horizontal,issue,parse,build};
})(globalThis);
