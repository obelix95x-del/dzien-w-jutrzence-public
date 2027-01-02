/* SchoolRenderer — offline, first-person forward renderer. No third-party assets. */
(function(global){'use strict';
 const near=.065,far=148,fov=.99, stride=12, TILE=12, clamp=(a,b,c)=>Math.min(c,Math.max(b,a));
 const QUALITY=Object.freeze({
  eco:Object.freeze({level:0,gpuScale:.72,cpuScale:.72,dpr:1.35,pixels:920000,w:730,h:475,min:.66,max:1.05,goal:23,foliageDist:17,npcDist:12}),
  balanced:Object.freeze({level:1,gpuScale:1,cpuScale:.91,dpr:1.8,pixels:2350000,w:1040,h:680,min:.58,max:1.16,goal:31,foliageDist:32,npcDist:22}),
  high:Object.freeze({level:2,gpuScale:1.08,cpuScale:1.05,dpr:2,pixels:3800000,w:1420,h:930,min:.74,max:1.08,goal:39,foliageDist:43,npcDist:32})
 });
 // School time is game time only. Daylight remains readable even at atypical hours.
 function dayProfile(min){const h=min/60,alt=clamp(Math.sin((clamp(h,5.75,18.75)-5.75)*Math.PI/13),.18,1),morning=clamp((11.5-h)/4.3,0,1),evening=clamp((h-14)/4.5,0,1),warm=Math.max(morning,evening),brightness=.89+.11*alt;return{min,alt,warm,tint:[brightness*(1+.085*warm),brightness*(1-.015*warm),brightness*(1-.12*warm)],low:[.84+.10*warm,.90-.015*warm,.935-.11*warm],top:[.40+.085*warm,.66-.02*warm,.85-.08*warm],poolReach:[1.22+1.5*(1-alt),1.08+.68*(1-alt)],poolStrength:.055+.066*alt,shift:clamp((h-12)/4,-1.25,1.25)*.43};}
 function preferences(){let quality='balanced',override=null,media=null,day=dayProfile(630),last=null;try{if(typeof global.matchMedia==='function')media=global.matchMedia('(prefers-reduced-motion: reduce)');}catch(e){}const timeLabel=()=>String(Math.floor(day.min/60)).padStart(2,'0')+':'+String(day.min%60).padStart(2,'0');return {getQuality:()=>quality,setQuality(name){if(typeof name==='string'&&Object.prototype.hasOwnProperty.call(QUALITY,name))quality=name;return quality;},profile:()=>QUALITY[quality],getReducedMotion:()=>override===null?!!(media&&media.matches):override,setReducedMotion(value){if(value===null||typeof value==='boolean')override=value;return this.getReducedMotion();},daylight:()=>day,getDaylight:timeLabel,setDaylight(value){if(value===last)return timeLabel();last=value;let min=NaN;if(value===null)min=630;else if(typeof value==='string'){let m=/^(\d{1,2}):(\d{2})$/.exec(value.trim());if(m&&Number(m[1])<24&&Number(m[2])<60)min=60*Number(m[1])+Number(m[2]);}else if(typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<24)min=Math.round(value*60);if(Number.isFinite(min)){min=clamp(min,0,1439);if(min!==day.min)day=dayProfile(min);}return timeLabel();}};}
 // Use only supplied fictional room footprints and modeled glass faces. Light pools are an aesthetic
 // approximation of filtered daylight, not geographic solar simulation or a measured real building.
 function windowSources(world){let out=[];for(let b of world.boxes||[]){const c=rgb(b.color);if(b.kind!=='window'||b.h<.75||Math.max(b.w,b.d)<.75||Math.min(b.w,b.d)>.22||c[1]<.53||c[2]<.55||c[2]<c[0]*1.035)continue;const alongZ=b.d>b.w;let best=null,score=Infinity;for(let r of world.rooms||[]){if(!r.subject&&!/(bibliotek|czytelni|hala|sala|gym)/i.test(r.label||''))continue;if(![r.x,r.z,r.w,r.d].every(Number.isFinite))continue;let dx=Math.abs(b.x-r.x),dz=Math.abs(b.z-r.z),edge=alongZ?Math.abs(dx-r.w*.5):Math.abs(dz-r.d*.5),span=alongZ?dz-r.d*.5:dx-r.w*.5;if(edge<.6&&span<-.14&&edge<score){score=edge;best=r;}}if(!best)continue;let sign=alongZ?Math.sign(best.x-b.x):Math.sign(best.z-b.z);if(!sign)continue;out.push({x:b.x,z:b.z,nx:alongZ?sign:0,nz:alongZ?0:sign,w:Math.max(b.w,b.d)*.5,floor:objectFloor(b)});}return out;}
 function lightPools(sources,day){return sources.map(s=>({x:s.x+s.nx*day.poolReach[0]+s.nz*day.shift,z:s.z+s.nz*day.poolReach[0]+s.nx*day.shift,rx:s.nx?day.poolReach[1]:s.w+.33,rz:s.nz?day.poolReach[1]:s.w+.33,floor:s.floor}));}
 function objectFloor(o){return o&&Number.isFinite(o.floor)?o.floor:0;}
 function floorAt(world,p){if(world.stair?.stacked&&Number.isInteger(p.floor))return p.floor;const zones=world.floorZones||[];if(!zones.length)return objectFloor(p);let best=0,dist=Infinity;for(let z of zones){const dx=Math.max(z.minX-p.x,0,p.x-z.maxX),dz=Math.max(z.minZ-p.z,0,p.z-z.maxZ),d=dx*dx+dz*dz;if(d===0)return z.id;if(d<dist){dist=d;best=z.id;}}return best;}
 function floorVisible(world,cam,objectLevel,level){if(world.exterior){if(objectLevel===5)return level===3&&(cam.aerial||Math.hypot(cam.x,cam.z) > 3.25);if(objectLevel===4)return true;if(objectLevel===3||level===3)return objectLevel===level;}const st=world.stair;if(!st)return objectLevel===level;if(st.stacked)return true;if(objectLevel===level)return true;return level===2||((objectLevel===2||objectLevel!==level)&&Math.abs(cam.z-st.z)<18&&cam.x>11&&cam.x<39);}
 function floorY(world,id){const z=(world.floorZones||[]).find(z=>z.id===id);return z?Number(z.y??z.baseY)||0:0;}
 function isTeacher(p){return !!p&&p.kind==='teacher';}
 function teacherKey(p){return String(p.teacherKey||p.id||p.staffName||'generic-kadra');}
 function teacherStyle(p){return p.appearance==='teacher-long-hair'?2:p.appearance==='teacher-bob'?1:0;}
 function legacyPersonScale(p,i){return isTeacher(p)?(teacherStyle(p)===0?1.035:1.0):/(Nauczyciel|Opiekun)/i.test(p.role||'')?1:1-.055*(1+i%3);}
 // Stable fictional appearance: the actor's public ID determines only a generic design, not a likeness.
 function appearance(p,i){
 const profile=global.SchoolCharacterProfiles?.get(p,i);
 if(p.galleryPreview&&profile?.portrait===3)return {...profile,special:null};
 return profile||null;
}
 function personScale(p,i,a=appearance(p,i)){return a&&Number.isFinite(a.height)?clamp(a.height/1.76,a.cohortSized?.56:.75,1.12):legacyPersonScale(p,i);}
 function profileIndex(p,i){const id=String(p.id??p.teacherKey??i);let h=2166136261;for(let j=0;j<id.length;j++)h=Math.imul(h^id.charCodeAt(j),16777619);return (h>>>0)%503;}
 function characterKey(p,i,a){return a?'v13:'+a.id:(isTeacher(p)?'legacy-t:'+teacherStyle(p):'legacy-s:'+(i%4));}
 function motionState(old,p,now,reduced){const d=Math.hypot(old.x-p.x,old.z-p.z),dt=clamp((now-old.stamp)*.001,.001,.12);old.ph=Number.isFinite(p.walkPhase)?p.walkPhase:(old.ph+Math.min(.5,d)*6.8);old.a=reduced?0:Number.isFinite(p.walkBlend)?clamp(p.walkBlend,0,1):old.a+(clamp(d/dt/.86,0,1)-old.a)*Math.min(1,dt*11);old.x=p.x;old.z=p.z;old.stamp=now;return old;}
 const characterDetails=[.52,.83,1.34];
 function characterLOD(distance,quality,cpuMode=false){if(!Number.isFinite(distance))return 0;if(quality===0)return distance<2.8&&!cpuMode?1:0;const fine=cpuMode?2.45:4.7,mid=cpuMode?6.6:13;if(distance<fine&&(quality===2||distance<1.75))return 2;if(distance<mid)return 1;return 0;}
 function characterGrip(p,a){if(a?.outfit==='cassock')return 2;return a?['book','clipboard','folder','bag'].includes(a.accessory):isTeacher(p);}
 function actorExpression(time,index,amp,reduced,teacher,ph=0){if(reduced)return[0,0,teacher===2?2:teacher?1:0,0];const t=Number.isFinite(time)?time:0,period=4.8+(index%4)*.43,phase=((t+index*.91)%period+period)%period,blink=phase<.165?Math.sin(Math.PI*phase/.165):0,breath=.005*Math.sin(t*1.75+index*.77)*(1-clamp(amp,0,1));return[blink,breath,teacher===2?2:teacher?1:0,gaitBob(ph,teacher===2?amp*.50:amp)];}
 // Fixed-size cosmetic motion: no physics objects, state, pickups, or currency balance.
 function specialMotion(profile,time,reduced){
  const t=Number.isFinite(time)?time:0;
  if(profile?.special==='snacks'){
   const phase=((t%4.6)+4.6)%4.6/4.6;
   return [reduced?.24:.12+.88*Math.pow(Math.sin(Math.PI*phase),4),-1];
  }
  return [0,-1];
 }
 // Independent of the audio backend: a bounded, deterministic syllable
 // envelope for a currently speaking fictional actor. Zero/reduced-motion
 // immediately returns to the ordinary resting mouth and head.
 function speechAmount(p,time,index,reduced){
  if(reduced||p?.speaking!==true)return 0;
  let amount=clamp(Number.isFinite(p.talkAmount)?p.talkAmount:1,0,1);
  if(!amount)return 0;
  const t=(Number.isFinite(time)?time:0)+index*.37;
  const syllable=.5+.5*Math.sin(t*21.6+.7*Math.sin(t*4.9)),accent=.6+.4*Math.sin(t*6.7+index*.8);
  return amount*(.18+.82*syllable)*(.78+.22*accent);
 }
 function actorSpecial(p,a,time,index,reduced){
  const special=specialMotion(a,time,reduced),amount=speechAmount(p,time,index,reduced);
  if(amount){special[0]*=1-amount*.8;special[1]=amount;}
  return special;
 }
 const skinKind=k=>k===24||(k>=34&&k<38);
 function speechDeform(p,n,kind,bone,amount){
  if(!(amount>.001))return;
  if(kind>=34&&kind<38){const tag=Math.floor(kind),offset=amount*(kind-tag)*2;
   p[1]+=(tag===34||tag===36?.0038:-.0102)*offset;
  }
  if(bone===0&&p[1]>1.425){const t=.044*amount*smooth01((p[1]-1.425)/.080),co=1-.5*t*t,si=t*(1-t*t/6),dy=p[1]-1.425,y=n[1];p[1]=1.425+co*dy-si*p[2];p[2]=si*dy+co*p[2];n[1]=co*y-si*n[2];n[2]=si*y+co*n[2];}
 }
 function smooth01(x){x=clamp(x,0,1);return x*x*(3-2*x);}
 // One bounded, renderer-local trail. A released note captures world position
 // once, so it remains on the floor when its source moves or turns. No save,
 // network, inventory, pickup, or real money state is involved.
 function createBanknoteTrail(){
  const interval=.72,fall=1.05,stay=3.0,vanish=.65,max=8;
  let pieces=[],next=0,last=-Infinity,serial=0;
  function clear(){pieces=[];next=0;last=-Infinity;serial=0;}
  function update(people,time,reduced,defaultY=0){
   const t=Number.isFinite(time)?time:0,p=people.find(n=>n.id==='student-bolek'&&Number.isFinite(n.x)&&Number.isFinite(n.z));
   if(reduced||!p){clear();return [];}
   if(t<last){clear();}
   last=t;pieces=pieces.filter(n=>t-n.birth<fall+stay+vanish);
   if(t>=next){
    const scale=personScale(p,0),yaw=Number.isFinite(p.yaw)?p.yaw:0,cy=Math.cos(yaw),sy=Math.sin(yaw);
    const floor=Number.isFinite(p.y)?p.y:defaultY;
    const k=serial++%7,ox=.105*scale,oz=.19*scale,driftX=.25+(k%3)*.07,driftZ=.14+(k%2)*.08;
    pieces.push({birth:t,id:k,x:p.x+cy*ox+sy*oz,z:p.z+cy*oz-sy*ox,y:floor+.95*scale,ground:floor+.012+k*.0006,
     floor:Number.isInteger(p.floor)?p.floor:0,yaw:yaw+k*.41,dx:cy*driftX+sy*driftZ,dz:cy*driftZ-sy*driftX});
    if(pieces.length>max)pieces.shift();next=t+interval;
   }
   return pieces.map(n=>{
    const age=t-n.birth,u=clamp(age/fall,0,1),settle=smooth01(u),flat=u>=1;
    const flutter=flat?0:Math.sin(u*6*Math.PI+n.id)*.055*Math.sin(u*Math.PI);
    return {id:n.id,birth:n.birth,floor:n.floor,x:n.x+n.dx*settle+flutter,z:n.z+n.dz*settle,
     y:flat?n.ground:n.ground+(n.y-n.ground)*(1-Math.pow(u,1.35)),
     yaw:n.yaw+settle*.9,pitch:Math.PI*.5*settle,roll:flat?0:Math.sin(u*7.7+n.id)*.38*Math.sin(u*Math.PI),
     size:1-smooth01((age-fall-stay)/vanish),landed:flat};
   });
  }
  return {update,clear};
 }
 // Colored fantasy-paper quads, two-sided. The final pitch is 90 degrees,
 // and a slight floor offset keeps the paper from z-fighting the ground.
 function banknoteMesh(notes){
  const out=[],paper=['#78ad82','#85bc90','#91c6a0'];
  for(const n of notes){
   const sx=Math.sin(n.pitch),cx=Math.cos(n.pitch),sy=Math.sin(n.yaw),cy=Math.cos(n.yaw),sr=Math.sin(n.roll),cr=Math.cos(n.roll);
   const turn=(x,y,z)=>{let a=cr*x-sr*y,b=sr*x+cr*y;const c=cx*b-sx*z,d=sx*b+cx*z;return [cy*a+sy*d,c,cy*d-sy*a];};
   const point=(x,y,z)=>{const a=turn(x*n.size,y*n.size,z);return [n.x+a[0],n.y+a[1],n.z+a[2]];};
   function panel(w,h,offset,col,side){
    const q=[point(-w/2,-h/2,offset),point(w/2,-h/2,offset),point(w/2,h/2,offset),point(-w/2,h/2,offset)],normal=turn(0,0,side),color=rgb(col);
    for(const i of tri)put(out,q[i],normal,color,30,.98,0);
   }
   for(const side of [-1,1]){
    panel(.134,.071,side*.0006,paper[n.id%3],side);
    panel(.111,.048,side*.0012,'#dbead1',side);
    panel(.035,.028,side*.0018,'#548963',side);
   }
  }
  return out;
 }
 function gaitRotations(ph,amp,teacher,eat=0){const a=[];for(let b=0;b<5;b++){if(!b){a.push([1,0,0,1,0,0]);continue;}const arm=b>=3,side=b===1||b===3?1:-1,phase=ph+(side<0?Math.PI:0),grip=teacher===2?.54:teacher&&b===4?.54:1;let swing=Math.sin(phase)*(arm?-.34:.44)*amp*grip,flex=arm?(-.10-.16*Math.max(0,Math.sin(phase+.55)))*amp*grip:.62*Math.max(0,Math.sin(phase+.50))*amp;if(teacher===2&&!arm){swing*=.50/.54;flex*=.50;}if(eat>0&&arm){if(b===4){swing=-.30-.52*eat;flex=-.55-1.32*eat;}else{swing=-.45;flex=-.42;}} a.push([Math.cos(swing),Math.sin(swing),arm?1.37:.82,Math.cos(flex),Math.sin(flex),arm?1.115:.49]);}return a;}
 const NO_DANCE=Object.freeze([0,0,0,0]);
 function danceMotion(p,profile,index,time,reduced,walk){
  const virtualCue=p?.digitalShowCue===true&&p?.celebrating!==true;
  if(reduced||!(p?.dancing===true||p?.celebrating===true||virtualCue)||p.galleryPreview||walk>.16||Number(p.walkBlend)>.16)return NO_DANCE;
  const t=Number.isFinite(time)?time:0,bpm=clamp(Number(p.danceBpm)||124,90,150),cheer=p.celebrating===true,phase=virtualCue?clamp(Number(p.digitalShowCueAge)||.52,.48,.82):cheer?clamp((Number.isFinite(p.celebrateAge)?p.celebrateAge:t%10.8)-clamp(Number(p.celebrateDelay)||0,0,.4),0,42):t*bpm/60*Math.PI+index*.47,
   style=virtualCue?5:cheer?(phase>=10.8?(p.celebrateLeader===true?7:6):(p.celebrateLeader===true?5:4)):profile?.special==='snacks'?1:profile?.special==='money'?2:1+((index^(index>>>3))%3),
   width=clamp(Number(profile?.build)||1,.84,profile?.special==='snacks'?1.62:1.38),sh=clamp(Number(profile?.shoulderRatio)||1,.9,1.1),hip=clamp(Number(profile?.hipRatio)||1,.9,1.1);
  return [phase,style,.179*width*sh*(profile?.special==='snacks'?.94:1),.092*width*hip];
 }
 function cheerBand(t,a,b,c,d){return smooth01((t-a)/(b-a))*(1-smooth01((t-c)/(d-c)));}
 function cheerAngles(t,arm,side,style){
  if(style>=6){
   const aurora=cheerBand(t,10.8,12.7,19.5,21.5),applause=cheerBand(t,20.2,22.4,29.3,31.8),gold=cheerBand(t,30.1,33.0,38.2,41.9),
    wave=Math.sin(t*2.35+(side<0?Math.PI:0)),clap=.5+.5*Math.sin(t*5.1),leader=style===7?1.12:1;
   if(!arm)return [.052*wave*aurora+.045*wave*gold,.045*aurora+.035*applause+.07*gold,-side*(.018*aurora+.026*gold)];
   return[-(.13*aurora+.52*applause+.22*gold),-(.28*aurora+(.47+.24*clap)*applause+.35*gold),
    side*(.12*clap*applause)-side*Math.min(1.72,leader*((.53+.22*wave)*aurora+.10*(1-clap)*applause+(1.12+.19*wave)*gold))];
  }
  const prep=cheerBand(t,0,.35,.80,1.10),reach=cheerBand(t,.52,1.10,1.66,2.26),land=cheerBand(t,1.72,2.12,2.93,3.55),
   groove=cheerBand(t,2.70,3.48,7.56,8.35),finish=cheerBand(t,7.40,8.32,9.65,10.67),wave=Math.sin(t*6.28+(side<0?Math.PI:0)),leader=style===5?1.10:1;
  if(!arm)return [.09*groove*wave-.065*prep,.30*prep+.18*land+.13*groove*Math.max(0,wave),-side*(.04*prep+.07*land+.058*groove)];
  const swing=-(.22*prep+.19*reach+.12*land+.19*groove*(.6+.4*wave)+.11*finish),flex=-(.56*prep+.25*reach+.13*land+groove*(.36+.19*wave)+.12*finish),
   roll=-side*Math.min(1.95,leader*(.38*prep+1.62*reach+1.10*land+(.72+.28*wave)*groove+1.28*finish));
  return[swing,flex,roll];
 }
 function cheerTurn(pose){return pose[1]>=6?Math.PI*2:pose[1]>=4?Math.PI*2*smooth01((pose[0]-.85)/1.25):0;}
 function cheerHop(pose){if(pose[1]<4||pose[1]>=6)return 0;const t=pose[0],u=clamp((t-.85)/1.25,0,1),v=clamp((t-6.46)/.92,0,1);return (pose[1]===5?.23:.19)*Math.sin(Math.PI*u)**2+.075*Math.sin(Math.PI*v)**2;}
 function danceAngles(phase,arm,side,style){
  const ph=phase+(side<0?Math.PI:0),wave=Math.sin(ph),up=(1+wave)*.5;
  if(style>=4)return cheerAngles(phase,arm,side,style);
  if(!arm)return[.15*wave,.12+.30*Math.max(0,wave),-side*(.04+.067*up)];
  if(style===1)return[-.15-.35*wave,-.60-.25*Math.cos(ph),-side*(.24+.50*up)];
  if(style===2)return[-.20-.23*wave,-.32-.44*(1-up),-side*(.25+1.12*up)];
  return[-.24-.32*Math.cos(ph),-.45-.31*Math.sin(ph+.6),-side*(.38+.53*(1+Math.cos(ph))*.5)];
 }
 function danceRotations(pose,eat=0,teacher=0){
  const a=[[1,0,0,1,0,0,1,0,0]];
  for(let b=1;b<5;b++){const arm=b>=3,side=b===1||b===3?1:-1;let [swing,flex,roll]=danceAngles(pose[0],arm,side,pose[1]);
   if(teacher===2){swing*=.50;flex*=.50;roll*=.50;}
   // Food stays attached to its original hand and the bite remains readable.
   if(eat>0&&arm){if(b===4){swing=-.30-.52*eat;flex=-.55-1.32*eat;roll=0;}else{swing=-.45;flex=-.42;roll*=.75;}}
   a.push([Math.cos(swing),Math.sin(swing),arm?1.37:.82,Math.cos(flex),Math.sin(flex),arm?1.115:.49,Math.cos(roll),Math.sin(roll),-side*(arm?pose[2]:pose[3])]);
  }return a;
 }
 function danceBob(pose,teacher=0){
  const rot=danceRotations(pose,0,teacher);let low=Infinity;
  // Ground the lowest sole while the other heel lifts: no teleport or jump.
  for(let b=1;b<=2;b++){const r=rot[b],side=b===1?-1:1;
   for(let z of [-.10,.176])for(let x of [-.068,.068]){const dy=.013-r[5],y0=r[5]+r[3]*dy-r[4]*z,z0=r[4]*dy+r[3]*z,y1=r[0]*(y0-r[2])-r[1]*z0;low=Math.min(low,r[2]+r[7]*(x+side*pose[3]-r[8])+r[6]*y1);}
  }const bounce=cheerHop(pose);return clamp(.014-low,-.18,.13)+bounce;
 }
 function danceTwist(p,n,b,pose){
  const a=pose*(b>=3?1:b===0?smooth01((p[1]-.80)/.55):0);
  if(a){const c=1-.5*a*a,s=a*(1-a*a/6),x=p[0],nx=n[0];p[0]=c*x+s*p[2];p[2]=c*p[2]-s*x;n[0]=c*nx+s*n[2];n[2]=c*n[2]-s*nx;}
 }
 function gaitBob(ph,amp){if(amp<.0001)return 0;const rot=gaitRotations(ph,amp,false);let lowest=Infinity;for(let b=1;b<=2;b++){const r=rot[b];for(let z0 of [-.100,.188]){const dy=.012-r[5],y=r[5]+r[3]*dy-r[4]*z0,z=r[4]*dy+r[3]*z0;lowest=Math.min(lowest,r[2]+r[0]*(y-r[2])-r[1]*z);}}return clamp(.014+.002*amp*(1-Math.cos(2*ph))-lowest,-.16,.11);}
 function staffBadges(world){const out=[{key:'generic-kadra',name:'Kadra szkolna'}],seen=new Set(['generic-kadra']);for(let p of world.npcs||[]){if(typeof p.staffName!=='string'&&!p.cohortLabel)continue;let key=teacherKey(p),name=String(p.staffName||p.name||'').trim().slice(0,90);if(name&&!seen.has(key)){seen.add(key);out.push({key,name,title:p.cohortLabel?p.cohortLabel.toLocaleUpperCase('pl'):p.role?.startsWith("Dyrektor")?"DYREKTOR":p.kind==="teacher"?"NAUCZYCIEL":"KADRA"});}}return out;}
 function paintStaffBadge(ct,x,y,w,h,name,title){ct.fillStyle='#25384a';ct.fillRect(x,y,w,h);ct.fillStyle='#d6c984';let edge=Math.max(2,Math.round(h*.045));ct.fillRect(x,y,w,edge);ct.fillRect(x,y+h-edge,w,edge);ct.fillRect(x,y,edge,h);ct.fillRect(x+w-edge,y,edge,h);ct.textAlign='center';ct.textBaseline='middle';let font=Math.floor(h*.38);ct.font='bold '+font+'px system-ui, sans-serif';font=Math.floor(Math.min(font,font*(w-20)/Math.max(1,ct.measureText(name).width)));ct.font='bold '+Math.max(10,font)+'px system-ui, sans-serif';ct.fillStyle='#f9fbfa';ct.fillText(name,x+w/2,y+h*.34,w-17);ct.font='600 '+Math.max(10,Math.round(h*.21))+'px system-ui, sans-serif';ct.fillStyle='#dfd1a2';ct.fillText(title||'KADRA',x+w/2,y+h*.76,w-18);}
 function markerCandidates(people,cam,baseY){const sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw);let out=[];for(let p of people){if(p.galleryPreview===true||!(isTeacher(p)||p.kind==='adult'&&p.staffName||p.cohortLabel)||!Number.isFinite(p.x)||!Number.isFinite(p.z))continue;let dx=p.x-cam.x,dz=p.z-cam.z,d=Math.hypot(dx,dz);if(d<.58||d>5.6||dx*sy+dz*cy<.2)continue;const nx=-dx/d,nz=-dz/d,w=clamp(.205*d,.12,1.02),h=w*.275,rx=-nz*w/2,rz=nx*w/2,py=(Number.isFinite(p.y)?p.y:baseY)+1.88*personScale(p,profileIndex(p,0))+.04-.115*clamp((1.45-d)/.55,0,1),x=p.x+nx*.035,z=p.z+nz*.035;out.push({d,p,quad:[[x-rx,py-h/2,z-rz,0,1],[x+rx,py-h/2,z+rz,1,1],[x+rx,py+h/2,z+rz,1,0],[x-rx,py+h/2,z-rz,0,0]]});}out.sort((a,b)=>a.d-b.d);return [...out.filter(m=>!m.p.cohortLabel).slice(0,3),...out.filter(m=>m.p.cohortLabel).slice(0,2)];}
 function markerBitmap(){const w=176,h=48,data=new Uint32Array(w*h),bg=0xff4a3825,edge=0xff84c9d6,ink=0xfffaf9f5;data.fill(bg);function rectangle(x,y,W,H,col){for(let j=y;j<y+H;j++)data.fill(col,j*w+x,j*w+x+W);}rectangle(0,0,w,2,edge);rectangle(0,h-2,w,2,edge);rectangle(0,0,2,h,edge);rectangle(w-2,0,2,h,edge);const glyphs={K:['10001','10010','10100','11000','10100','10010','10001'],A:['01110','10001','10001','11111','10001','10001','10001'],D:['11110','10001','10001','10001','10001','10001','11110'],R:['11110','10001','10001','11110','10100','10010','10001']};for(let k=0;k<5;k++){const a=glyphs['KADRA'[k]];for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(a[j][i]==='1')rectangle(20+k*28+i*4,10+j*4,4,4,ink);}return {w,h,data};}
 const materials={floor:1,wall:2,window:3,furniture:4,door:5,board:6,light:7,roof:8,plant:9,sign:10,lawn:11,pavers:12,glazing:13,stucco:14,asphalt:15};
 const hashColor=new Map();function rgb(s){if(hashColor.has(s))return hashColor.get(s);let t=String(s||'#aab3af').replace('#','');if(t.length===3)t=t.replace(/./g,c=>c+c);const n=parseInt(t,16);const a=[(n>>>16&255)/255,(n>>>8&255)/255,(n&255)/255];hashColor.set(s,a);return a;}
 const faces=[[[1,0,0],[1,3,7,5]],[[-1,0,0],[4,6,2,0]],[[0,1,0],[2,6,7,3]],[[0,-1,0],[4,0,1,5]],[[0,0,1],[5,7,6,4]],[[0,0,-1],[0,2,3,1]]],tri=[0,1,2,0,2,3];
 function turnBox(v,b){let [x,y,z]=v;const rz=Number(b.rotZ)||0,rx=Number(b.rotX)||0;if(rz){const c=Math.cos(rz),s=Math.sin(rz);[x,y]=[c*x-s*y,s*x+c*y];}if(rx){const c=Math.cos(rx),s=Math.sin(rx);[y,z]=[c*y-s*z,s*y+c*z];}return[x,y,z];}
 function points(b){return Array.from({length:8},(_,i)=>{const [x,y,z]=turnBox([((i&1)?.5:-.5)*b.w,((i&2)?.5:-.5)*b.h,((i&4)?.5:-.5)*b.d],b);return[b.x+x,b.y+y,b.z+z];});}
 function put(a,p,n,c,m,h,bone){a.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],m,h,bone||0);}
 // Evergreen whorls. Each irregular skirt and its drooping sprays share a
 // seed for all views. The trunk and walkable footprint stay independent.
 function conifer(a,b,c,detail){
   const big=b.h>5,levels=big?15:9,count=big?26:detail<1?10:14;
   let seed=(Math.abs(b.x*19801+b.z*3011)*73)>>>0;
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const v=(ang,r,y)=>[b.x+Math.sin(ang)*r,b.y+b.h*(y-.5),b.z+Math.cos(ang)*r];
   function blade(points,angle,col){
     const n=[Math.sin(angle)*.76,.65,Math.cos(angle)*.76];
     for(const j of tri)put(a,points[j],n,col,9,j<2?.36:1,0);
   }
   for(let j=0;j<levels;j++){
     const y=j/levels,span=(1-y)**.82*b.w*.44,start=rand()*6.28;
     const rise=Math.min(1-y,2.2/levels);
     for(let i=0;i<count;i++){
       const t=start+Math.PI*2*i/count,d=Math.PI*1.35/count;
       const length=span*(.74+.44*rand()),dip=(rand()-.6)*.056;
       const light=(.61+rand()*.36+.14*y)*(.94+.09*Math.sin(t*5));
       const col=c.map(u=>u*light);
       blade([v(t-d,length*.8,y+dip),v(t+d,length*.8,y-dip),v(t+d,j===levels-1?0:span*.31,y+rise),v(t-d,j===levels-1?0:span*.31,y+rise)],t,col);
       const sprays=big?7:detail<1?1:2;
       for(let m=0;m<sprays;m++){
         const theta=t+d*(rand()*2-1),k=length*(.86+.25*rand()),h=y+dip+rand()*.042;
         blade([v(theta-d*.4,k*.9,h-.022),v(theta,k,h),v(t+d*.48,k*.47,h+rise*.64),v(t-d*.72,k*.48,h+rise*.46)],theta,col.map(u=>u*(.89+.31*rand())));
       }
     }
   }
 }

 function foliage(a,b,c,detail=1){if(b.conifer)return conifer(a,b,c,detail);const N=detail<1?8:detail>1?20:14,M=detail<1?5:detail>1?11:8,rings=[];const seed=Math.sin(b.x*13.4+b.z*10.6)*121.25;for(let j=0;j<=M;j++){let v=Math.PI*j/M,ring=[];for(let i=0;i<N;i++){const u=Math.PI*2*i/N+(j%2)*.07;let nx=Math.sin(v)*Math.cos(u),ny=Math.cos(v),nz=Math.sin(v)*Math.sin(u),pert=1+.082*Math.sin(u*3+.4+j+seed)*Math.sin(v)+.032*Math.sin(u*7+seed);let p=[b.x+b.w*.51*nx*pert,b.y+b.h*.55*ny*pert,b.z+b.d*.51*nz*pert];ring.push({p,n:[nx,ny,nz],t:.50+.5*ny,col:c.map(v=>clamp(v*(.96+.06*Math.sin(u*3+v*2+seed)),0,1))});}rings.push(ring);}for(let j=1;j<=M;j++)for(let i=0;i<N;i++){let ni=(i+1)%N,q=[rings[j][i],rings[j][ni],rings[j-1][ni],rings[j-1][i]];for(let k of tri){let v=q[k];put(a,v.p,v.n,v.col,9,v.t,0);}}}
 function boxData(a,b,detail=1){const c=rgb(b.color),m=materials[b.kind]||0;if(m===9&&c[1]>c[0]*1.07&&c[1]>c[2]*1.08&&b.y>.62){foliage(a,b,c,detail);return;}const p=points(b),rot=b.rotX||b.rotZ;for(const [n,face] of faces){const normal=rot?turnBox(n,b):n;for(const i of tri){let k=face[i];put(a,p[k],normal,c,m,(k&2)?1:0,0);}}}
 // Conservative world-space bounds include sloped roofs and irregular tree crowns.
 function extent(b){
  let x=b.w*.5,y=b.h*.5,z=b.d*.5;const c=rgb(b.color);
  if(b.kind==='plant'&&b.y>.62&&c[1]>c[0]*1.07&&c[1]>c[2]*1.08)return [b.w*.575,b.h*.55,b.d*.575];
  if(b.rotZ){const co=Math.abs(Math.cos(b.rotZ)),si=Math.abs(Math.sin(b.rotZ));[x,y]=[co*x+si*y,si*x+co*y];}
  if(b.rotX){const co=Math.abs(Math.cos(b.rotX)),si=Math.abs(Math.sin(b.rotX));[y,z]=[co*y+si*z,si*y+co*z];}
  return [x,y,z];
 }
 const hallDecor=b=>typeof b?.eventDecor==='string'&&b.eventDecor.startsWith('concert-hall-');
 const presentationVisible=(item,on)=>!item?.hallPresentation||item.hallPresentation===(on?'event':'daily');
 function groupWorld(boxes){const map=new Map();for(const b of boxes){if(![b.x,b.y,b.z,b.w,b.h,b.d].every(Number.isFinite)||b.w<=0||b.h<=0||b.d<=0)continue;const key=objectFloor(b)+'/'+Math.floor(b.x/TILE)+'/'+Math.floor(b.z/TILE)+'/'+(b.hallPresentation||'');let g=map.get(key);if(!g){g={boxes:[],floor:objectFloor(b),hallPresentation:b.hallPresentation,minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity,minY:Infinity,maxY:-Infinity};map.set(key,g);}g.boxes.push(b);const [x,y,z]=extent(b);g.minX=Math.min(g.minX,b.x-x);g.maxX=Math.max(g.maxX,b.x+x);g.minY=Math.min(g.minY,b.y-y);g.maxY=Math.max(g.maxY,b.y+y);g.minZ=Math.min(g.minZ,b.z-z);g.maxZ=Math.max(g.maxZ,b.z+z);}
 return Array.from(map.values(),g=>{g.x=(g.maxX+g.minX)/2;g.y=(g.maxY+g.minY)/2;g.z=(g.maxZ+g.minZ)/2;g.rx=(g.maxX-g.minX)/2;g.ry=(g.maxY-g.minY)/2;g.rz=(g.maxZ-g.minZ)/2;g.r=Math.hypot(g.rx,g.rz);g.hallGroup=g.boxes.some(hallDecor);g.plantPad=g.boxes.reduce((v,b)=>b.kind==='plant'?Math.max(v,b.h*.065):v,0);return g;});}
 // The same lens as projectP(). Test all six planes against a bounding box,
 // not just horizontal distance. A margin avoids precision popping at a plane.
 function viewFrustum(c,aspect){
  const sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),sp=Math.sin(c.pitch||0),cp=Math.cos(c.pitch||0),v=Math.tan(fov*.5),h=v*aspect;
  const ax=sy*cp,ay=sp,az=cy*cp,uy=cp,ux=-sy*sp,uz=-cy*sp;
  const planes=[[ax,ay,az,-near],[-ax,-ay,-az,far],[h*ax+cy,h*ay,h*az-sy,0],[h*ax-cy,h*ay,h*az+sy,0],[v*ax+ux,v*ay+uy,v*az+uz,0],[v*ax-ux,v*ay-uy,v*az-uz,0]];
  return (x,y,z,rx,ry,rz)=>{x-=c.x;y-=c.y;z-=c.z;for(const [a,b,d,f] of planes)if(a*x+b*y+d*z+f+Math.abs(a)*rx+Math.abs(b)*ry+Math.abs(d)*rz<-.04)return false;return true;};
 }
 // A solid wall/floor can hide an actor only if ALL eight bounding-box
 // rays meet one shrunken opaque rectangle before reaching the actor. No
 // inferred room/door connectivity, no tracing from real buildings.
 function solidOccluders(boxes){const out=[];for(const b of boxes){
  if(b.hallPresentation||b.rotX||b.rotZ||b.transparent===true||b.cutout===true||Number.isFinite(b.opacity)&&b.opacity<1||!['wall','floor','roof'].includes(b.kind))continue;
  const size=[b.w,b.h,b.d],mid=[b.x,b.y,b.z],i=size.indexOf(Math.min(...size)),j=(i+1)%3,k=(i+2)%3;
  if(size[j]<1.7||size[k]<1.7||!mid.every(Number.isFinite)||!size.every(v=>Number.isFinite(v)&&v>0))continue;
  out.push({i,j,k,p:mid[i],jl:mid[j]-size[j]*.5+.035,jh:mid[j]+size[j]*.5-.035,kl:mid[k]-size[k]*.5+.035,kh:mid[k]+size[k]*.5-.035,floor:objectFloor(b),halfThickness:size[i]*.5,hallWall:hallDecor(b)&&b.kind==='wall'&&i>=0&&i!==1&&objectFloor(b)===0&&size.every(v=>Number.isFinite(v)&&v>0)&&b.transparent!==true&&b.cutout!==true&&!(Number.isFinite(b.opacity)&&b.opacity<1)});
 }return out;}
 // Venue-only static visibility. The camera must actually be inside this
 // fictional hall. Only an opaque vertical hall wall can hide an exterior
 // batch. Prove that the full padded batch bounds project inside ONE wall
 // rectangle, away from edges/near plane by a screen-sized guard. Doors and
 // the open roof are never inferred; their actual gaps naturally fail proof.
 function hallSight(world,cam,height,walls){
  const b=world.concertHall?.bounds;if(!b||!walls.length||![b.minX,b.maxX,b.minZ,b.maxZ,b.height].every(Number.isFinite)||b.minX>=b.maxX||b.minZ>=b.maxZ||b.height<=0||objectFloor(cam)!==0||floorAt(world,cam)!==0||
   cam.x<=b.minX+.12||cam.x>=b.maxX-.12||cam.z<=b.minZ+.12||cam.z>=b.maxZ-.12||cam.y<.15||cam.y>b.height+.1)return null;
  const sp=Math.sin(cam.pitch||0),cp=Math.cos(cam.pitch||0);
  return{eye:[cam.x,cam.y,cam.z],forward:[Math.sin(cam.yaw)*cp,sp,Math.cos(cam.yaw)*cp],walls,
   pixel:2*Math.tan(fov*.5)/Math.max(2,height)};
 }
 function hallBatchHidden(g,sight){
  if(!sight||g.hallGroup)return false;
  const center=[g.x,g.y,g.z],pad=Math.max(.18+.035*Math.max(g.rx,g.ry,g.rz),g.plantPad||0),r=[g.rx+pad,g.ry+pad,g.rz+pad],eye=sight.eye,F=sight.forward;
  for(const w of sight.walls){
   const {i,j,k}=w,a=w.p-eye[i],d=center[i]-eye[i],thick=w.halfThickness;
   if(d*a<=0||Math.abs(a)<=thick+.18||Math.abs(d)-r[i]<=Math.abs(a)+thick+.05)continue;
   const jc=eye[j],kc=eye[k],jd=center[j]-jc,kd=center[k]-kc,t=a/d;
   if(jc+jd*t<w.jl||jc+jd*t>w.jh||kc+kd*t<w.kl||kc+kd*t>w.kh)continue;
   const t1=a/(d-r[i]),t2=a/(d+r[i]),lo=Math.min(t1,t2),hi=Math.max(t1,t2);
   if(!(lo>0&&hi<1))continue;
   const j0=Math.min((jd-r[j])*lo,(jd-r[j])*hi),j1=Math.max((jd+r[j])*lo,(jd+r[j])*hi),
    k0=Math.min((kd-r[k])*lo,(kd-r[k])*hi),k1=Math.max((kd+r[k])*lo,(kd+r[k])*hi);
   const minZ=a*F[i]+Math.min(j0*F[j],j1*F[j])+Math.min(k0*F[k],k1*F[k]),
    maxZ=a*F[i]+Math.max(j0*F[j],j1*F[j])+Math.max(k0*F[k],k1*F[k]);
   if(minZ<=near+.04)continue;
   // At least three rendered pixels plus a world-space inset. This is
   // intentionally more conservative than ordinary actor occlusion.
   const guard=.10+3*Math.max(0,maxZ)*sight.pixel;
   if(jc+j0>=w.jl+guard&&jc+j1<=w.jh-guard&&kc+k0>=w.kl+guard&&kc+k1<=w.kh-guard)return true;
  }return false;
 }
 // A full fictional concert audience may have many more people than an
 // ordinary classroom. Keep EVERY visible person; only reduce distant
 // geometry and stagger cold detailed mesh construction. Preserve fine
 // models for immediate interactions and galleries. No position/state edits.
 function venueCrowd(world,people,cam,aspect,height,level,cpu=false){
  const b=world.concertHall?.bounds;if(!b||![b.minX,b.maxX,b.minZ,b.maxZ].every(Number.isFinite))return null;
  const list=people.filter(p=>!p.galleryPreview&&objectFloor(p)===0&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ);
  if(list.length<18)return null;
  const crowd=new Set(list),detail=new Set(),view=viewFrustum(cam,aspect),candidates=[];
  const sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw),sp=Math.sin(cam.pitch||0),cp=Math.cos(cam.pitch||0),k=height/(2*Math.tan(fov*.5));
  const cap=cpu?[3,5,8][level]:[7,11,16][level],reach=cpu?[4.4,6.1,8.5][level]:[6.4,9.3,13.2][level],sizeLimit=cpu?[90,76,62][level]:[72,60,48][level];
  for(const p of list){const y=(Number.isFinite(p.y)?p.y:0)+1.03,dx=p.x-cam.x,dz=p.z-cam.z,d=Math.hypot(dx,dz),depth=(dx*sy+dz*cy)*cp+(y-cam.y)*sp;
   if(!view(p.x,y,p.z,.97,1.35,.97))continue;
   if(d<2.7){detail.add(p);continue;}
   if(d<=reach&&k*1.76/Math.max(.5,depth)>=sizeLimit)candidates.push({p,d});
  }
  candidates.sort((a,b)=>a.d-b.d);const remaining=Math.max(0,cap-detail.size);for(let i=0;i<remaining&&i<candidates.length;i++)detail.add(candidates[i].p);
  return{count:list.length,detail,crowd};
 }
 // One conservative actor envelope for both renderers. Extend it for raised
 // arms, turns and hops: never decide visibility from a feet/head point or
 // the smaller resting silhouette. This is a culling bound, not a collider.
 const actorCenterY=1.15,restingActorExtent=Object.freeze([.97,1.35,.97]),activeActorExtent=Object.freeze([1.26,1.48,1.26]);
 function actorExtent(p){return p.dancing===true||p.celebrating===true||p.digitalShowCue===true?activeActorExtent:restingActorExtent;}
 // Only walls that can actually be drawn in this view may conceal an actor.
 // Require the whole bounded silhouette to pass through one opaque rectangle,
 // with the intersection in front of the camera's near clip plane.
 function actorObscured(occluders,camera,point,r,forward){
  for(const w of occluders){const i=w.i,j=w.j,k=w.k,d=point[i]-camera[i],a=w.p-camera[i];
   if(d*a<=0||Math.abs(a)<=w.halfThickness+.025||Math.abs(d)-r[i]<=Math.abs(a)+w.halfThickness+.025)continue;
   const jc=camera[j],kc=camera[k],jd=point[j]-jc,kd=point[k]-kc,t=a/d;
   if(jc+jd*t<w.jl||jc+jd*t>w.jh||kc+kd*t<w.kl||kc+kd*t>w.kh)continue;
   const t1=a/(d-r[i]),t2=a/(d+r[i]),lo=Math.min(t1,t2),hi=Math.max(t1,t2),j1=jd-r[j],j2=jd+r[j],k1=kd-r[k],k2=kd+r[k];
   const jl=Math.min(j1*lo,j1*hi),jh=Math.max(j2*lo,j2*hi),kl=Math.min(k1*lo,k1*hi),kh=Math.max(k2*lo,k2*hi);
   const depth=a*forward[i]+Math.min(jl*forward[j],jh*forward[j])+Math.min(kl*forward[k],kh*forward[k]);
   if(depth<=near+.025)continue;
   if(jc+jl>=w.jl&&jc+jh<=w.jh&&kc+kl>=w.kl&&kc+kh<=w.kh)return true;
  }return false;
 }
 // Hysteresis: sustained missed deadlines reduce only drawing resolution;
 // simulation, labels, world geometry and nearby character LOD are independent.
 function pixelGovernor(){let factor=1,prev=null,slow=0,fast=0,enabled=true,quality=null;
  function reset(){factor=1;prev=null;slow=fast=0;}
  return {get scale(){return factor;},get enabled(){return enabled;},reset,
   enable(v){enabled=v!==false;reset();return enabled;},
   sample(t,q){if(q!==quality){quality=q;reset();}if(!enabled||q==='high'||!Number.isFinite(t))return;
    const dt=t-prev,goal=q==='eco'?1/30:1/60,min=q==='eco'?.72:.78;
    if(prev===null||dt<=0||dt>.16){slow=fast=0;prev=t;return;}prev=t;
    if(dt>goal*1.38){slow+=dt;fast=Math.max(0,fast-3*dt);}else if(dt<goal*1.16){fast+=dt;slow=Math.max(0,slow-dt);}else{fast=slow=0;}
    if(slow>=1.8){factor=Math.max(min,factor-.08);slow=fast=0;}else if(fast>=8){factor=Math.min(1,factor+.04);slow=fast=0;}
   }};
 }
 // Transient fictional roof title; never part of static world meshes,
 // atlas, collisions, culling occluders, shadows or save data.
 function roofTitle(world){
  const sign=global.SchoolConcertRoofSign?.create?.(world),boxes=sign?.boxes;
  if(!Array.isArray(boxes)||!boxes.length||boxes.length>1200)return null;
  let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  const clean=boxes.filter(b=>[b.x,b.y,b.z,b.w,b.h,b.d].every(Number.isFinite)&&b.w>0&&b.h>0&&b.d>0);
  for(const b of clean){const e=extent(b),c=[b.x,b.y,b.z];for(let i=0;i<3;i++){min[i]=Math.min(min[i],c[i]-e[i]);max[i]=Math.max(max[i],c[i]+e[i]);}}
  if(!clean.length)return null;
  return {boxes:clean,center:min.map((n,i)=>(n+max[i])*.5),extent:min.map((n,i)=>(max[i]-n)*.5)};
 }
 function roofTitleVisible(title,c,aspect){
  return !!title&&viewFrustum(c,aspect)(...title.center,...title.extent);
 }
 function concertSkyTone(show,cam,day,reduced){
  const age=show?.getElapsed();if(age==null||Math.abs(cam.x)>16||cam.z<55||cam.z>85.8)return day;
  const end=global.SchoolConcertSky?.DURATION||42;
  const a=reduced?1:smooth01(age/1.5)*smooth01((end-age)/2.0),tone=(base,night)=>base.map((v,i)=>v+(night[i]-v)*a);
  // Keep the stage and participants illuminated while changing only the
  // open canopy's sky palette. No global clock/daylight setting changes.
  return{low:tone(day.low,[.105,.16,.28]),top:tone(day.top,[.035,.055,.12])};
 }
 function roofTitlePhase(time,reduced){return reduced?.72:((Number.isFinite(time)?time:0)*.78)%(Math.PI*2);}
 function roofTitleColor(c,normal,x,emissive,phase){
  if(!emissive){const f=.72+.19*Math.max(normal[1],0)+.10*Math.max(0,-normal[2]);return c.map(v=>v*f);}
  const w=.5+.5*Math.sin(phase+x*.32),target=[.99-.45*w,.76+.18*w,.30+.69*w],f=.88+.12*Math.max(0,-normal[2]);return c.map((v,i)=>clamp((v*.52+target[i]*.48)*f,0,1));
 }
 function signData(world){if(world.signs&&world.signs.length)return world.signs.filter(s=>s&&s.text&&Number.isFinite(s.x));let s=[];for(const b of world.boxes||[]){if(!b.text||!(b.kind==='sign'||b.kind==='board'))continue;const nz=b.w>=b.d;for(const t of [-1,1])s.push({x:b.x+(nz?0:t*(b.w/2+.011)),y:b.y,z:b.z+(nz?t*(b.d/2+.011):0),normal:{x:nz?0:t,z:nz?t:0},text:b.text,bg:b.color,width:nz?b.w:b.d,height:b.h,color:'#ffffff',floor:objectFloor(b),hallPresentation:b.hallPresentation});}return s;}
 function visible(g,c,asp){const dx=g.x-c.x,dz=g.z-c.z,sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),ahead=dx*sy+dz*cy,side=Math.abs(dx*cy-dz*sy);if(Math.hypot(dx,dz)>far+g.r)return false;const tan=Math.tan(fov/2)*asp;if(Math.abs(c.pitch||0)>.55)return true;return ahead>=-g.r-2.5&&side<=Math.max(1,ahead)*tan*1.22+g.r*(1+tan)+3;}
 function mkGL(gl,version,vs,fs){const prefix=version===2?'#version 300 es\n':'';const adapt=(src,frag)=>{if(version!==2)return src;let s=src.replace(/attribute /g,'in ').replace(/varying /g,frag?'in ':'out ').replace(/texture2D\(/g,'texture(');if(frag)s=s.replace('void main()', 'out vec4 outColor;\nvoid main()').replace(/gl_FragColor/g,'outColor');return s;};const shaders=[];let p=null;try{for(const [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(kind);shaders.push(sh);gl.shaderSource(sh,prefix+adapt(src,kind===gl.FRAGMENT_SHADER));gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)||'shader compile');}p=gl.createProgram();for(const s of shaders)gl.attachShader(p,s);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'shader link');return p;}catch(e){if(p)gl.deleteProgram(p);throw e;}finally{shaders.forEach(s=>gl.deleteShader(s));}}
 const cv=`uniform vec3 uEye;uniform vec4 uAngles;uniform vec2 uLens;
 vec4 projectP(vec3 p){vec3 d=p-uEye;float h=d.x*uAngles.x+d.z*uAngles.y; float z=h*uAngles.w+d.y*uAngles.z;float y=d.y*uAngles.w-h*uAngles.z;return vec4((d.x*uAngles.y-d.z*uAngles.x)*uLens.x,y*uLens.y,1.000879*z-.130057,z);}`;
 const verts=`precision highp float;attribute vec3 aPos,aNormal,aColor;attribute float aKind,aAO,aBone;uniform vec4 uPerson;uniform vec3 uMotion;uniform vec3 uCoat;uniform float uPersonScale;uniform vec4 uExpression;uniform vec2 uSpecial;uniform vec4 uDance;varying vec3 vPos,vNormal,vColor,vLocal;varying float vKind,vAO;${cv}
 float cheerBand(float t,float a,float b,float c,float d){return smoothstep(a,b,t)*(1.-smoothstep(c,d,t));}
 vec3 cheerAngles(float t,float arm,float side,float style){
 if(style>5.5){
  float aurora=cheerBand(t,10.8,12.7,19.5,21.5),applause=cheerBand(t,20.2,22.4,29.3,31.8),gold=cheerBand(t,30.1,33.0,38.2,41.9),wave=sin(t*2.35+(side<0.?3.14159265:0.)),clap=.5+.5*sin(t*5.1),leader=style>6.5?1.12:1.;
  if(arm<.5)return vec3(.052*wave*aurora+.045*wave*gold,.045*aurora+.035*applause+.07*gold,-side*(.018*aurora+.026*gold));
  return vec3(-(.13*aurora+.52*applause+.22*gold),-(.28*aurora+(.47+.24*clap)*applause+.35*gold),side*(.12*clap*applause)-side*min(1.72,leader*((.53+.22*wave)*aurora+.10*(1.-clap)*applause+(1.12+.19*wave)*gold)));
 }
 float prep=cheerBand(t,0.,.35,.80,1.10),reach=cheerBand(t,.52,1.10,1.66,2.26),land=cheerBand(t,1.72,2.12,2.93,3.55),
 groove=cheerBand(t,2.70,3.48,7.56,8.35),finish=cheerBand(t,7.40,8.32,9.65,10.67),wave=sin(t*6.28+(side<0.?3.14159265:0.)),leader=style>4.5?1.10:1.;
 if(arm<.5)return vec3(.09*groove*wave-.065*prep,.30*prep+.18*land+.13*groove*max(0.,wave),-side*(.04*prep+.07*land+.058*groove));
 return vec3(-(.22*prep+.19*reach+.12*land+.19*groove*(.6+.4*wave)+.11*finish),
 -(.56*prep+.25*reach+.13*land+groove*(.36+.19*wave)+.12*finish),
 -side*min(1.95,leader*(.38*prep+1.62*reach+1.10*land+(.72+.28*wave)*groove+1.28*finish)));
 }
 vec3 danceAngles(float phase,float arm,float side,float style){
 float ph=phase+(side<0.?3.14159265:0.),wave=sin(ph),up=.5*(1.+wave);
 if(style>3.5)return cheerAngles(phase,arm,side,style);
 if(arm<.5)return vec3(.15*wave,.12+.30*max(0.,wave),-side*(.04+.067*up));
 if(style<1.5)return vec3(-.15-.35*wave,-.60-.25*cos(ph),-side*(.24+.50*up));
 if(style<2.5)return vec3(-.20-.23*wave,-.32-.44*(1.-up),-side*(.25+1.12*up));
 return vec3(-.24-.32*cos(ph),-.45-.31*sin(ph+.6),-side*(.38+.53*(1.+cos(ph))*.5));
 }
 void main(){vec3 p=aPos,n=aNormal,col=aColor;if(uPerson.w>0.5){float ph=uMotion.y,amp=uMotion.z;float arm=step(2.5,aBone);if(aKind>21.5&&aKind<22.5){p.y=1.61+(p.y-1.61)*(1.-.91*uExpression.x);}if(aKind>22.5&&aKind<23.5){p.y+=.003*uExpression.x;}if(aBone>0.5){float side=(aBone<1.5||(aBone>2.5&&aBone<3.5))?1.:-1.;float phase=ph+(side<0.?3.14159265:0.);float grip=(uExpression.z>1.5||(arm>.5&&aBone>3.5&&uExpression.z>.5))?.54:1.;float a=sin(phase)*mix(.44,-.34,arm)*amp*grip;float pivot=mix(.82,1.37,arm);float joint=mix(.49,1.115,arm);float flex=mix(.62*max(0.,sin(phase+.50)),(-.10-.16*max(0.,sin(phase+.55)))*grip,arm)*amp;if(uExpression.z>1.5&&arm<.5){a*=.50/.54;flex*=.50;}float roll=0.;if(uDance.y>.5){vec3 move=danceAngles(uDance.x,arm,side,uDance.y);a=move.x;flex=move.y;roll=move.z;if(uExpression.z>1.5){a*=.50;flex*=.50;roll*=.50;}}if(uSpecial.x>0.&&arm>.5){if(aBone>3.5){a=-.30-.52*uSpecial.x;flex=-.55-1.32*uSpecial.x;roll=0.;p.x-=.35*uSpecial.x*smoothstep(.10,.50,1.37-p.y);}else{a=-.45;flex=-.42;roll*=.75;}}float t=clamp((joint+.055-p.y)/.11,0.,1.);t=t*t*(3.-2.*t);float bc=mix(1.,cos(flex),t),bs=sin(flex)*t;float q=p.y-joint;float yz=bc*q-bs*p.z;p.z=bs*q+bc*p.z;p.y=joint+yz;n.yz=vec2(bc*n.y-bs*n.z,bs*n.y+bc*n.z);float ca=cos(a),sa=sin(a),dy=p.y-pivot;float y=ca*dy-sa*p.z;float z=sa*dy+ca*p.z;p.y=pivot+y;p.z=z;n.yz=vec2(ca*n.y-sa*n.z,sa*n.y+ca*n.z);
 if(abs(roll)>.0001){float rc=cos(roll),rs=sin(roll),xPivot=-side*mix(uDance.w,uDance.z,arm),dx=p.x-xPivot,dy2=p.y-pivot;
 p.x=xPivot+rc*dx-rs*dy2;p.y=pivot+rs*dx+rc*dy2;n.xy=vec2(rc*n.x-rs*n.y,rs*n.x+rc*n.y);}
 }if(uExpression.z>1.5&&aBone<.5&&p.y<.85){float cloth=1.-smoothstep(.15,.83,p.y);p.z+=.025*cloth*amp*sin(ph);p.x+=.014*cloth*amp*sin(ph*.5);}
 if(uSpecial.y>.001){
 float amount=uSpecial.y;
 if(aKind>=34.&&aKind<38.){float tag=floor(aKind),offset=amount*fract(aKind)*2.;p.y+=((tag==34.||tag==36.)?.0038:-.0102)*offset;}
 if(aBone<.5&&p.y>1.425){float t=.044*amount*smoothstep(1.425,1.505,p.y),co=1.-.5*t*t,si=t*(1.-t*t/6.),dy=p.y-1.425;
 p.y=1.425+co*dy-si*p.z;p.z=si*dy+co*p.z;n.yz=vec2(co*n.y-si*n.z,si*n.y+co*n.z);}
 }
 if(uDance.y>.5){float turn=.15*sin(uDance.x)*(arm>.5?1.:aBone<.5?smoothstep(.80,1.35,p.y):0.),tc=1.-.5*turn*turn,ts=turn*(1.-turn*turn/6.);
 p.xz=vec2(tc*p.x+ts*p.z,tc*p.z-ts*p.x);n.xz=vec2(tc*n.x+ts*n.z,tc*n.z-ts*n.x);}
 float s=sin(uMotion.x),c=cos(uMotion.x);p.xz=vec2(c*p.x+s*p.z,-s*p.x+c*p.z);n.xz=vec2(c*n.x+s*n.z,-s*n.x+c*n.z);p.y+=uExpression.w+uExpression.y*smoothstep(.62,1.35,p.y);p*=max(.25,uPersonScale);p+=uPerson.xyz;if(aKind>19.5&&aKind<20.5)col*=uCoat;if(aKind>20.5&&aKind<21.5)col*=mix(vec3(1.),uCoat.bgr,.22);}vPos=p;vNormal=n;vColor=col;vLocal=aPos;vKind=(aKind>=34.&&aKind<38.)?24.:aKind;vAO=aAO;gl_Position=projectP(p);}`;
 const frag=`precision highp float;
 uniform sampler2D uPortrait;
 uniform float uFace;
 // Project onto the animated mesh in bind space. Only the facial side
 // samples the atlas. The temples, ears and jaw blend into procedural skin.
 // Cloth detail in rest coordinates keeps seams attached during arm and torso motion.
 float seamMask(float d,float w){return 1.-smoothstep(w,w+.0015,abs(d));}
 vec3 tailoring(vec3 dye,vec3 v){
  float x=abs(v.x),y=v.y;
  float grain=fract(sin(dot(floor(v.xy*890.+v.z*170.),vec2(12.9898,78.233)))*43758.54);
  float crease=sin(77.*y+3.*sin(25.*v.x+9.*v.z)+7.*x);
  float foldZone=exp(-pow(abs(y-1.11)*8.,2.))*smoothstep(.10,.24,x);
  float rib=sin(950.*y+3.*sin(31.*v.x))*sin(810.*v.x);
  float depth=1.+.085*(grain-.5)+.028*rib+.14*crease*foldZone+.032*sin(51.*x+7.*y);
  if(y<.78)return dye*(depth+.065*sin(84.*x+3.*sin(8.*y)));
  float front=smoothstep(.018,.056,v.z);
  vec3 c=dye;
  if(uFace<1.5){
   float t=clamp((y-1.055)/.38,0.,1.);
   float shirt=.073*t,lapel=shirt+.095*t-.038*smoothstep(1.34,1.41,y);
   if(y>1.055&&y<1.444){
    float notch=max(0.,1.-abs(y-1.348)*82.);
    float edge=lapel-notch*.039;
    c*=1.+.25*smoothstep(-.002,.002,edge-x)-.25*seamMask(x-edge,.001);
    c*=1.-.25*seamMask(x-shirt-.003,.001);
    if(x<shirt){
     c=vec3(.91,.935,.96)*(.97-.19*pow(x/max(.001,shirt),3.));
     float knot=1.394;
     float tie=y>knot?.014+.16*(y-knot):.014+.046*(knot-y);
     if(x<tie)c=vec3(.535,.097,.18)*(.84+.19*cos(123.*x)+.065*sin(525.*(y+v.x))-.27*seamMask(y-knot,.002));
    }
   }
   if(y>1.35&&y<1.45&&x<.073){
    float tip=1.353+abs(x-.046)*1.95;
    if(y>tip&&x>.012)c=vec3(.91,.93,.97)*(.76+.22*smoothstep(tip,tip+.014,y));
   }
   c*=1.-.31*seamMask(v.x+.009,.001)*step(y,1.055);
   c*=1.-.37*seamMask(y-1.242-v.x*.074,.002)*step(.11,v.x)*step(v.x,.19);
  }else if(uFace<2.5){
   float gap=max(0.,(y-1.344)*.34);
   if(y>1.344&&x<gap)c=vec3(.72,.72,.69)*(.72+.18*sin(1130.*v.x));
   if(y>1.21)c=mix(c,vec3(.49,.50,.48),seamMask(x-gap,.0015));
   if(y>1.21&&y<1.237&&x<.004)c=vec3(.76);
   c*=1.+.045*sin(v.x*910.);
  }else{
   if(y>.83&&y<.881)c=mix(c,vec3(.85,.89,.92),seamMask(abs(y-.855)-.010,.003));
   if(y>.835)c=mix(c,vec3(.64,.69,.74),seamMask(x,.0014));
   if(y>1.407&&y<1.444&&x<.004)c=vec3(.8);
   c*=1.-.37*seamMask(x-.13+(y-.96)*.55,.002)*step(.936,y)*step(y,1.044);
  }
  float neck=1.-.30*exp(-pow(x*10.,2.)-pow(abs(y-1.452)*20.,2.));
  return mix(dye,c,front)*depth*neck;
 }
 vec3 portraitColor(vec3 base,float k,vec3 v){
  if(uFace<.5)return base;
  if(k>26.5&&k<27.5)return tailoring(base,v);
  if(k<21.5||k>26.5||v.y<1.39)return base;
  float x=abs(v.x);
  bool director=uFace<1.5,coach=!director&&uFace<2.5;
  float offset=director?0.:(coach?0.:.5),scale=director?1.:.5;
  if(k>24.5&&k<25.5){
   vec2 h=vec2(.50-v.x*1.14+v.z*.24,(coach?.083:.113)+.013*sin(v.y*38.+v.x*7.+v.z*18.));
   h.x=offset+h.x*scale;
   return mix(base,texture2D(uPortrait,h).rgb,.66*smoothstep(-.04,.07,v.z));
  }
  if(k>25.5&&x>.079)return base;
  // Continue the cheek colour into the ears and neck with soft contact shadow under the jaw.
  if(k>23.5&&k<24.5){
   vec3 cheek=texture2D(uPortrait,vec2(offset+.618*scale, director?.451:.501)).rgb;
   float mot=fract(sin(dot(floor(v.xy*610.+v.z*241.),vec2(51.29,19.73)))*11731.);
   float shade=1.-.30*exp(-pow(abs(v.y-1.475)*30.,2.))-.10*exp(-pow(abs(v.y-1.45)*90.,2.));
   base=mix(base,cheek,.39)*shade*(.968+.064*mot);
  }
  if(v.z<.012)return base;
  float side=director?.098:(coach?.086:.093);
  float mask=smoothstep(.007,.062,v.z)*(1.-smoothstep(side-.032,side,x))
    *smoothstep(1.481,1.508,v.y)*(1.-smoothstep(1.707,1.735,v.y));
  float dy=1.61-v.y;
  vec2 uv=director?vec2(.503-v.x*2.08,.344+dy*(dy<0.?2.46:2.24)):
    coach?vec2(.509-v.x*2.56,.405+dy*(dy<0.?2.31:2.42)):
    vec2(.505-v.x*2.36,.397+dy*(dy<0.?2.46:2.45));
  uv.x=offset+uv.x*scale;
  vec3 detail=texture2D(uPortrait,uv).rgb;
  float jaw=smoothstep(.035,.065,x)*(1.-smoothstep(1.49,1.54,v.y));
  return mix(base,detail,mask*(1.-jaw));
 }
 varying vec3 vPos,vNormal,vColor,vLocal;varying float vKind,vAO;uniform vec3 uEye;uniform sampler2D uShadow;uniform vec4 uShadowRect;uniform float uShadowOn,uQuality;uniform vec2 uFeet[8];uniform vec4 uDaylight;uniform vec4 uPools[8];uniform float uPoolStrength;uniform vec4 uPerson;
 float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(127.1,311.7)))*43758.54);}float lineMask(float x,float w){float v=abs(fract(x+.5)-.5);return 1.-smoothstep(w,w*2.,v);}float shDepth(vec2 uv){vec4 c=texture2D(uShadow,uv);return c.r+c.g/255.;}
 // Broad key and cool window fill model a softly lit face, not a directional spotlight.
 vec3 actorSurface(vec3 n,vec3 p,vec3 dye,float k,float ao,float shadow,float dist){
  vec3 K=vec3(-.5326,.6389,-.5551),F=vec3(.701,.32,.637),V=normalize(uEye-p),H=normalize(K+V);
  float NK=dot(n,K), key=max(0.,NK), fill=max(0.,dot(n,F)),nv=clamp(dot(n,V),0.,1.);
  float sky=clamp(.5+.5*n.y,0.,1.),nh=clamp(dot(n,H),0.,1.),edge=1.-nv;
  float skin=step(23.5,k)*(1.-step(24.5,k)), wrap=.12+.27*skin;
  float energy=.46+.19*sky+.46*max(0.,(NK+wrap)/(1.+wrap))*(.84+.16*shadow)+.17*fill+.066*nv;
  float bounce=1.-sky;vec3 lightRGB=vec3(energy)+vec3(.028,.004,-.025)*key+vec3(-.021,-.003,.036)*fill+vec3(.028,.014,-.008)*bounce;
  vec3 result=dye*lightRGB*(.66+.34*ao);
  float power=23.,weight=.028,rim=.026;
  // Fine markings vanish before they become subpixel at the portrait camera resolution.
  float nearGrain=(1.-smoothstep(.85,1.9,dist))*step(.5,uQuality);
  if(skin>.5){
   power=30.;weight=.023;rim=.016;
   result+=dye*vec3(.045,.013,-.009)*(1.-key)*(.32+.68*edge);
   if(nearGrain>.001){float softGrain=sin(dot(vLocal,vec3(167.,131.,141.)))*sin(dot(vLocal,vec3(-143.,177.,103.)));result*=1.+.013*nearGrain*softGrain;}
  }else if(k>24.5&&k<25.5){
   power=12.;weight=.036;rim=.044;
   float tangent=abs(H.y-n.y*dot(n,H)),ribbon=1.-smoothstep(.12,.77,tangent);
   result+=vec3(.095,.079,.066)*ribbon*ribbon*nh*nh*key;
   if(nearGrain>.001){float locks=sin(vLocal.x*205.+vLocal.z*120.+2.*sin(vLocal.y*25.));result*=1.+.035*nearGrain*locks;}
  }else if(k>26.5&&k<27.5){
   power=9.;weight=.009;rim=.014;
   result+=vec3(.027,.026,.025)*(edge*edge)*(.32+.68*fill);
   if(nearGrain>.001){float warp=sin((vLocal.x+.56*vLocal.z)*257.),weft=sin(vLocal.y*305.+warp*.45);result*=1.+.021*nearGrain*warp*weft;}
  }else if(k>25.5&&k<26.5){power=52.;weight=.145;rim=.060;}
  else if(k>21.5&&k<22.5){power=53.;weight=.12;rim=.028;}
  else if(k>27.5&&k<28.5){power=22.;weight=.041;rim=.020;}
  result+=vec3(1.,.945,.873)*(weight*pow(nh,power))*(.78+.22*shadow);
  result+=vec3(.84,.91,1.)*rim*edge*edge*(.23+.77*fill);
  return result;
 }
 void main(){vec3 n=normalize(vNormal),p=vPos,L=normalize(vec3(-.43,.88,-.30));float distanceToEye=distance(p,uEye);float detail=(1.-smoothstep(mix(5.,11.,uQuality*.5),mix(18.,34.,uQuality*.5),distanceToEye))*(uQuality<.5?.6:1.);float sun=clamp(dot(n,L),0.,1.);vec3 c=vColor;float k=vKind;float ambient=.78+.12*max(n.y,0.)-.055*max(-n.y,0.); float shade=1.;if(uShadowOn>.5){vec2 suv=(p.xz+vec2(.488636,.340909)*p.y-uShadowRect.xy)*uShadowRect.zw;float sd=clamp((35.-p.y)/55.,0.,1.)-.00155;vec2 px=vec2(.00094);if(all(greaterThan(suv,vec2(.001)))&&all(lessThan(suv,vec2(.999)))){float s4=step(sd,shDepth(suv+px))+step(sd,shDepth(suv-px))+step(sd,shDepth(suv+vec2(px.x,-px.y)))+step(sd,shDepth(suv+vec2(-px.x,px.y)));shade=.25*s4;if(uQuality>1.5){float s5=step(sd,shDepth(suv))+step(sd,shDepth(suv+vec2(px.x*1.35,0.)))+step(sd,shDepth(suv-vec2(px.x*1.35,0.)))+step(sd,shDepth(suv+vec2(0.,px.y*1.35)))+step(sd,shDepth(suv-vec2(0.,px.y*1.35)));shade=(s4+s5)/9.;}}}if(uPerson.w>.5){c=actorSurface(n,p,portraitColor(c,k,vLocal),k,vAO,shade,distanceToEye);}else{c*=ambient+sun*(.09+.25*shade);c+=vec3(.023,.018,.009)*sun*shade;if(n.y<.5)c*=.938+.062*vAO;}
 if(k>.5&&k<1.5&&n.y>.8){vec2 tile=floor(p.xz*1.25);float contact=0.,bodyShadow=0.;for(int i=0;i<8;i++){vec2 fd=p.xz-uFeet[i];contact=max(contact,1.-smoothstep(.035,.33,length(fd*vec2(1.,.91))));vec2 bd=(fd-vec2(.19,.13))*vec2(1.48,1.76);float q=max(0.,1.-dot(bd,bd));bodyShadow=max(bodyShadow,q*q);}c*=1.-.22*contact-.10*bodyShadow;if(uQuality>.5&&uPoolStrength>0.){float pool=0.;for(int i=0;i<8;i++){vec2 fd=(p.xz-uPools[i].xy)*uPools[i].zw;float q=max(0.,1.-dot(fd,fd));pool=max(pool,q*q);}c*=1.+pool*uPoolStrength;c+=vec3(.014,.010,.001)*pool;}float seams=max(lineMask(p.x*1.25,.007),lineMask(p.z*1.25,.007));float flecks=hash(floor(p.xz*48.));c*=1.+detail*((hash(tile)-.5)*.026-(seams*.15)+(flecks-.5)*.024);}
 // Soft mineral plaster and roof granules: stable world-space detail, fading before aliasing.
 if(k>1.5&&k<2.5&&abs(n.y)<.22&&detail>.01){vec2 wall=vec2(abs(n.x)>.7?p.z:p.x,p.y);float coarse=hash(floor(wall*4.5)),grain=hash(floor(wall*64.));c*=1.+detail*((coarse-.5)*.021+(grain-.5)*.045);}
 if(k>7.5&&k<8.5&&n.y>.25&&detail>.01){vec2 roof=p.xz;float broad=hash(floor(roof*3.)),grit=hash(floor(roof*83.));c*=1.+detail*((broad-.5)*.024+(grit-.5)*.075);if(uQuality>1.5){vec3 V=normalize(uEye-p);c+=.035*pow(max(0.,dot(n,normalize(V+L))),26.)*shade;}}
 if((k>3.5&&k<5.5)&&c.r>c.b*1.12&&c.g>c.b*1.1){float u=abs(n.x)>.7?p.z:p.x;float grain=sin((u*3.+p.y*.6)*21.+sin(u*7.7+p.y)*1.5);c*=1.+.037*grain*detail;}
 if(k>5.5&&k<6.5&&vColor.g>vColor.r*1.12&&vColor.g>vColor.b*1.03&&vColor.g<.62&&abs(n.y)<.2&&uQuality>.5){float a=abs(n.x)>.7?p.z:p.x;float dust=hash(floor(vec2(a,p.y)*75.));float chalk=max(0.,sin(a*14.1+sin(p.y*11.7)*1.6)+.44*sin(p.y*18.6+a*2.7));c+=detail*(.008*(dust-.45)+.012*chalk)*vec3(.92,.97,.94);}if(k>2.5&&k<3.5){vec3 V=normalize(uEye-p);float fr=pow(1.-abs(dot(V,n)),2.);c=mix(c,vec3(.76,.88,.94),.18+.28*fr);c+=vec3(.035)*smoothstep(.85,.99,sin(p.x*.9+p.z*1.1+p.y*1.9));}
 if(uQuality>1.5){if(k>.5&&k<1.5&&n.y>.8){vec3 V=normalize(uEye-p);float gloss=pow(max(0.,dot(n,normalize(V+L))),21.);c+=.040*gloss*shade*vec3(1.,.97,.91);}if(k>2.5&&k<3.5){vec3 V=normalize(uEye-p);c+=.035*pow(max(0.,dot(n,normalize(V+L))),18.);}}if(k>6.5&&k<7.5)c=mix(c,vec3(1.,.985,.90),.64);if(k>8.5&&k<9.5)c*=vec3(.97,1.018,.98);
 if(uPerson.w<.5){
   float grain=(hash(floor(p.xz*107.+p.y*61.))-.5)*(.24+.76*detail);
   if(k>10.5&&k<11.5){
     float tufts=sin(p.x*1.24+sin(p.z*2.7))*sin(p.z*.73+p.x*.72);
     c*=.87+.054*tufts+.18*grain+.046*(hash(floor(p.xz*7.))-.5);
     float yard=step(10.49,p.z)*step(p.z,46.6)*step(-23.,p.x)*step(p.x,-2.61);
     float seam=min(abs(p.x+2.61),min(abs(p.z-10.49),abs(p.z-46.6)));
     c*=1.-yard*(1.-smoothstep(0.,2.,seam))*.32;
   }else if(k>11.5&&k<12.5&&n.y>.7){
     vec2 uv=p.xz*vec2(4.,8.);uv.x+=mod(floor(uv.y),2.)*.5;
     float lines=max(lineMask(uv.x,.017),lineMask(uv.y,.032));
     c*=.96+detail*((hash(floor(uv))-.5)*.084-.23*lines+.084*grain);
   }else if(k>12.5&&k<13.5){
     vec3 V=normalize(uEye-p),r=reflect(-V,n);
     float arc=.09*sin(r.x*9.+r.z*5.)+.034*sin(r.x*43.+r.z*27.);
     float sky=smoothstep(arc-.018,arc+.017,r.y);
     float blind=sin((abs(n.x)>.7?p.z:p.x)*59.);
     vec3 env=mix(vec3(.16,.20,.14),vec3(.69,.77,.84),sky);
     c=mix(c*(.84+.07*blind),env,.32+.43*pow(1.-abs(dot(n,V)),2.));
     c*=.85+.15*shade;
   }else if(k>13.5&&k<14.5){
     float base=smoothstep(0.,1.2,p.y);
     c*=.88+.12*base+.055*grain+.016*sin(p.y*18.+p.x)*sin(p.z+p.x*8.);
   }else if(k>14.5&&k<15.5){c*=.95+.13*grain+.045*(hash(floor(p.xz*15.))-.5);}
   if(k>10.5&&k<15.5)c*=.74+.26*shade;
   if(k>10.5&&k<12.5&&n.y>.8){
     vec2 local=p.xz-vec2(p.x>1.?7.25:-3.65,-7.);
     float root=length(local);
     float tree=length(local-vec2(1.43,.95));
     c*=1.-.42*(1.-smoothstep(.15,2.7,root))-.19*(1.-smoothstep(.8,2.65,tree));
     float under=1.-smoothstep(.2,1.45,abs(p.z+9.96));
     c*=1.-.32*under*step(1.57,abs(p.x))*step(abs(p.x),6.5);
   }
   if(k>8.5&&k<9.5){
     float needles=hash(floor(p.xz*47.+p.y*vec2(25.,73.)));
     c*=.81+.21*shade+.21*grain+detail*.29*(needles-.46);
   }
 }
 float fog=.69*smoothstep(52.,149.,distanceToEye)*mix(1.,.21,smoothstep(13.,40.,uEye.y));c*=mix(vec3(1.),uDaylight.rgb,clamp(uDaylight.a,0.,1.));c=mix(c,vec3(.80,.86,.89),fog);vec3 high=max(c-vec3(.82),vec3(0.));c=min(c,vec3(.82))+.18*(1.-exp(-high/.18));gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;
 // Roof-specific static geometry + a single slowly varying chroma phase.
 // No per-frame buffer upload or extra light/shadow source.
 const titleVS=`precision highp float;attribute vec3 aPos,aNormal,aColor;attribute float aKind;uniform vec2 uSky;varying vec3 vTitle;${cv}
 void main(){vec3 c=aColor;bool lit=aKind>6.5&&aKind<7.5;if(lit){float w=.5+.5*sin(uSky.x+aPos.x*.32),f=.88+.12*max(0.,-aNormal.z);vec3 tone=vec3(.99-.45*w,.76+.18*w,.30+.69*w);c=(c*.52+tone*.48)*f;}else{c*=.72+.19*max(aNormal.y,0.)+.10*max(0.,-aNormal.z);}vTitle=c;gl_Position=projectP(aPos);}`;
 const titleFS=`precision mediump float;varying vec3 vTitle;void main(){gl_FragColor=vec4(clamp(vTitle,0.,1.),1.);}`;
 const concertVS=`precision highp float;attribute vec3 aPos,aColor;attribute float aAO;varying vec4 vGlow;${cv}void main(){vGlow=vec4(aColor,aAO);gl_Position=projectP(aPos);}`;
 const concertFS=`precision mediump float;varying vec4 vGlow;void main(){gl_FragColor=vec4(vGlow.rgb*vGlow.a,vGlow.a);}`;
 const shadowVS=`precision highp float;attribute vec3 aPos;uniform vec4 uRect;void main(){vec2 uv=(aPos.xz+vec2(.488636,.340909)*aPos.y-uRect.xy)*uRect.zw;gl_Position=vec4(uv*2.-1.,(35.-aPos.y)/55.*2.-1.,1.);}`;
 const shadowFS=`precision highp float;void main(){float d=clamp(gl_FragCoord.z,0.,.99999);float r=floor(d*255.)/255.;gl_FragColor=vec4(r,(d-r)*255.,0.,1.);}`;
 const signVS=`precision highp float;attribute vec3 aPos;attribute vec2 aUV;varying vec2 vUV;${cv}void main(){vUV=aUV;gl_Position=projectP(aPos);}`;
 const signFS=`precision mediump float;uniform sampler2D uAtlas;varying vec2 vUV;void main(){gl_FragColor=texture2D(uAtlas,vUV);}`;
 const skyVS=`precision mediump float;attribute vec2 aPos;varying vec2 vScreen;void main(){vScreen=aPos;gl_Position=vec4(aPos,.99999,1.);}`;
 const skyFS=`precision mediump float;

 float h2(vec2 a){vec3 q=fract(vec3(a.xyx)*.1031);q+=dot(q,q.yzx+17.18);return fract((q.x+q.y)*q.z);}
 float noise2(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h2(i),h2(i+vec2(1.,0.)),u.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),u.x),u.y);}
 varying vec2 vScreen;uniform vec2 uSky;uniform vec3 uSkyLowShift,uSkyTopShift;void main(){float alt=clamp(vScreen.y*.47+uSky.x+.1,0.,1.);vec3 c=mix(vec3(.84,.9,.935)+uSkyLowShift,vec3(.40,.66,.85)+uSkyTopShift,alt);vec2 uv=vec2(vScreen.x+uSky.y,alt*1.6)/(alt+.34);
 float cloud=.56*noise2(uv*3.)+.26*noise2(uv*6.)+.12*noise2(uv*12.)+.06*noise2(uv*24.);
 c=mix(c,vec3(.98,.95,.9),.48*smoothstep(.46,.79,cloud)*smoothstep(.02,.24,alt)*smoothstep(-.40,-.05,uSkyLowShift.r));gl_FragColor=vec4(c,1.);}`;
 function personMesh(seed,detail=1,teacher=false,style=0){if(teacher)seed=1;const a=[],skin=['#b97d58','#cea68c','#9e654a','#e4bc9e'][seed%4],hair=teacher?['#453c37','#6c5449','#574238'][style]:['#493d37','#322d2b','#694b39','#4e4039'][seed%4];function tube(x,z,rows,color,kind,bone,num=10){num=Math.max(6,Math.round(num*detail));let c=rgb(color);let rings=rows.map(([y,rx,rz,ox=0,oz=0])=>Array.from({length:num},(_,i)=>{const u=(i+.5)*Math.PI*2/num;return[x+ox+rx*Math.sin(u),y,z+oz+rz*Math.cos(u)];}));for(let j=1;j<rows.length;j++)for(let i=0;i<num;i++){let ni=(i+1)%num,quad=[rings[j-1][i],rings[j-1][ni],rings[j][ni],rings[j][i]];for(let q of tri){let ii=q===1||q===2?ni:i,u=(ii+.5)*Math.PI*2/num, slope=-(rows[j][1]-rows[j-1][1])/Math.max(.017,rows[j][0]-rows[j-1][0]),nn=Math.hypot(1,slope);put(a,quad[q],[Math.sin(u)/nn,slope/nn,Math.cos(u)/nn],c,kind,Math.min(1,.5+quad[q][1]*.19),bone);}}for(let end of [0,rows.length-1]){let n=[0,end===0?-1:1,0];for(let i=1;i<num-1;i++)for(let k of [0,i,i+1])put(a,rings[end][k],n,c,kind,.9,bone);}}
 for(let t of [-1,1]){let b=t<0?1:2;tube(t*.092,-.005,[[.09,.055,.055],[.21,.059,.063],[.34,.073,.075],[.46,.071,.071],[.52,.076,.083],[.64,.083,.091],[.85,.090,.100]],'#354659',21,b);tube(t*.092,.04,[[.013,.079,.139],[.055,.084,.144],[.112,.066,.084]],'#454e58',0,b);tube(t*.092,.044,[[.012,.079,.14],[.032,.081,.142]],'#c5c6bf',0,b);}
 tube(0,0,teacher?[[.79,.177,.12],[.85,.205,.130],[1.11,.207,.136],[1.32,style===0?.244:.216,.135],[1.40,style===0?.19:.174,.107],[1.445,.1,.093]]:[[.79,.16,.11],[.87,.195,.125],[1.12,.205,.135],[1.32,.236,.13],[1.40,.19,.105],[1.445,.1,.093]],teacher?'#dce4e8':'#f6f7f5',20,0,14);
 tube(0,.01,[[1.40,.068,.071],[1.51,.068,.067]],skin,0,0);tube(0,.015,teacher?[[1.466,.058,.068],[1.489,.083,.086],[1.517,.109,.097],[1.555,.124,.108],[1.606,.129,.114],[1.66,.127,.113],[1.705,.115,.108],[1.742,.088,.09],[1.76,.051,.056]]:[[1.465,.064,.071],[1.49,.098,.091],[1.56,.127,.106],[1.68,.125,.11],[1.735,.10,.10],[1.755,.057,.068]],skin,0,0,teacher?18:14);tube(0,-.001,teacher?[[1.658,.128,.108],[1.689,.135,.117],[1.724,.123,.119],[1.756,.101,.102],[1.78,.07,.078],[1.79,.028,.043]]:[[1.665,.134,.109],[1.705,.127,.115],[1.755,.102,.107],[1.785,.045,.059]],hair,0,0,teacher?18:14);if(teacher){if(style===0){tube(0,-.047,[[1.586,.095,.066],[1.635,.121,.087],[1.69,.13,.093],[1.735,.105,.07]],hair,0,0,14);}else if(style===1){tube(0,-.068,[[1.452,.102,.071],[1.49,.131,.086],[1.55,.145,.096],[1.635,.144,.103],[1.71,.12,.09]],hair,0,0,16);for(let t of [-1,1])tube(t*.10,-.038,[[1.47,.038,.045],[1.52,.053,.064],[1.61,.052,.075],[1.69,.041,.046]],hair,0,0,10);}else{tube(0,-.105,[[1.18,.07,.028],[1.28,.116,.048],[1.40,.139,.065],[1.52,.144,.083],[1.645,.144,.099],[1.71,.121,.079]],hair,0,0,16);for(let t of [-1,1])tube(t*.117,-.048,[[1.26,.025,.026],[1.35,.037,.036],[1.47,.042,.049],[1.57,.048,.066],[1.68,.038,.048]],hair,0,0,12);}}tube(0,.113,[[1.549,.018,.019],[1.565,.024,.026],[1.601,.013,.011]],skin,0,0,6);
 for(let t of [-1,1]){let b=t<0?3:4;tube(t*.215,0,[[.923,.043,.049,t*.046],[1.014,.048,.054,t*.044],[1.115,.052,.059,t*.039],[1.20,.059,.066,t*.032],[1.30,.068,.074,t*.012],[1.346,.077,.082,0],[1.382,.056,.06,0]],'#e0e5e3',20,b);tube(t*.26,.004,[[.823,.032,.035],[.86,.047,.048],[.93,.037,.039]],skin,0,b);if(teacher){tube(t*.044,.126,[[1.603,.013,.004],[1.610,.017,.007],[1.618,.013,.004]],'#f7ede2',22,0,8);tube(t*.044,.132,[[1.603,.004,.003],[1.611,.006,.003],[1.618,.004,.003]],'#514940',22,0,7);tube(t*.044,.123,[[1.638,.019,.004],[1.645,.012,.003]],hair,23,0,8);}else{tube(t*.044,.119,[[1.602,.015,.004],[1.611,.017,.007],[1.618,.013,.004]],'#f6efe0',22,0,8);tube(t*.044,.125,[[1.604,.006,.003],[1.611,.007,.004],[1.618,.004,.003]],hair,22,0,7);tube(t*.044,.118,[[1.637,.017,.003],[1.643,.014,.003]],hair,23,0,7);}tube(t*.122,-.003,[[1.555,.012,.02],[1.58,.021,.027],[1.618,.01,.014]],skin,0,0,7);if(!teacher)tube(t*.132,.099,[[.995,.016,.015],[1.30,.020,.013],[1.386,.02,.026]],'#394653',0,0,6);}
 if(!teacher){tube(0,.121,[[1.538,.016,.003],[1.544,.023,.004],[1.55,.016,.003]],'#946c61',0,0,8);tube(0,-.043,[[1.59,.094,.061],[1.637,.119,.081],[1.69,.13,.087],[1.73,.103,.071]],hair,0,0,12);tube(0,-.137,[[.919,.108,.042],[1.003,.145,.076],[1.255,.147,.072],[1.322,.114,.05]],'#54636c',0,0,10);}else{function block(x,y,z,w,h,d,color,kind=0,bone=0){const ps=points({x,y,z,w,h,d}),c=rgb(color);for(const [n,id] of faces)for(let k of tri){let m=id[k];put(a,ps[m],n,c,kind,.92,bone);}}function shape(p,color,kind=0,bone=0){let c=rgb(color);for(let v of p)put(a,v,[0,0,1],c,kind,.94,bone);}
 tube(0,.121,[[1.538,.014,.003],[1.544,.024,.004],[1.55,.017,.003]],'#936958',0,0,8);block(0,1.337,.135,.104,.176,.022,'#f2ede1');shape([[-.145,1.397,.122],[-.045,1.203,.149],[-.008,1.352,.15]],'#536575',0);shape([[.145,1.397,.122],[.045,1.203,.149],[.008,1.352,.15]],'#536575',0);shape([[-.052,1.418,.139],[-.002,1.361,.153],[-.022,1.397,.145]],'#fff9e8');shape([[.052,1.418,.139],[.002,1.361,.153],[.022,1.397,.145]],'#fff9e8');for(let y of [1.09,.98])block(.012,y,.138,.025,.025,.012,'#d7c6a5');block(-.153,1.265,.137,.085,.045,.016,'#d4bc7d');block(-.153,1.265,.148,.055,.014,.006,'#f7f5df');
 // The clipboard moves with the arm, while its paper and clips remain readable at high detail.
 block(.303,.937,.107,.223,.306,.046,'#665848',0,4);block(.303,.936,.133,.182,.264,.015,'#f4efd9',0,4);block(.303,1.069,.145,.092,.032,.016,'#b4bfc1',0,4);if(detail>=1)for(let y of [.89,.928,.966,1.004])block(.30,y,.144,.126,.009,.004,'#9bada8',0,4);block(.303,.93,.076,.065,.30,.012,'#c9b57d',0,4);
 }return a;}
 // The same mesh source feeds WebGL and Canvas fallback; no external model assets or runtime fetches.
 function characterMesh(p,i,detail=1,a=appearance(p,i)){if(!a||!global.SchoolCharacterHead?.build||!global.SchoolCharacterBody?.build)return{mesh:personMesh(i%4,detail,isTeacher(p),teacherStyle(p)),profile:null,scale:legacyPersonScale(p,i)};
 const vertices=[],api={put(point,normal,color,kind=0,ao=.95,bone=0){const c=Array.isArray(color)?color:rgb(color);if(![...point,...normal,...c,kind,ao,bone].every(Number.isFinite))throw Error('Non-finite character geometry');// Broad organic undertones are baked in bind space only once (not a photographed face).
 let tint=c;
 if(skinKind(kind)&&point[1]>1.39){
  const x=Math.abs(point[0]),y=point[1],z=point[2],d=(n,s)=>{const f=Math.max(0,1-s*s);return n*f*f;};
  const front=clamp((z+.004)*16,0,1),cheek=d(d(1,(x-.058)/.042),(y-1.566)/.039)*front;
  const nose=d(d(1,x/.024),(y-1.564)/.03)*front,ear=d(d(1,(x-.092)/.026),(y-1.586)/.034);
  const localWarm=.53*cheek+.32*nose+.33*ear;
  tint=[clamp(c[0]*(1+.053*localWarm),0,1),clamp(c[1]*(1-.055*localWarm),0,1),clamp(c[2]*(1-.071*localWarm),0,1)];
  const socket=d(d(1,(x-.041)/.051),(y-1.609)/.020)*front,underJaw=d(1,(y-1.46)/.043);
  ao=clamp(ao-.20*socket-.14*underJaw,0,1);
 }
 put(vertices,point,normal,tint,kind,ao,bone);}};
 global.SchoolCharacterBody.build(api,a,detail);global.SchoolCharacterHead.build(api,a,detail);
 if(!vertices.length||vertices.length%(stride*3))throw Error('Invalid character mesh');
 return{mesh:vertices,profile:a,scale:personScale(p,i,a)};}
 function makeAtlas(gl,signs,staff){if(typeof document==='undefined')return null;const el=document.createElement('canvas'),s=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE)),tw=256,th=64,cols=Math.floor(s/tw);if(cols<1)return null;const capacity=cols*Math.floor(s/th),badges=staff.slice(0,Math.max(1,capacity-1)),count=Math.min(signs.length,Math.max(0,capacity-badges.length)),slots=count+badges.length,rows=Math.ceil(slots/cols);el.width=Math.min(s,Math.max(1,slots)*tw);el.height=Math.min(s,Math.pow(2,Math.ceil(Math.log2(rows*th))));let ct=el.getContext('2d');if(!ct)return null;let meshes=new Map(),badgeUV=new Map();for(let i=0;i<slots;i++){const offx=i%cols*tw,offy=Math.floor(i/cols)*th;if(i>=count){let badge=badges[i-count];paintStaffBadge(ct,offx,offy,tw,th,badge.name,badge.title);badgeUV.set(badge.key,[(offx+.5)/el.width,(offy+.5)/el.height,(offx+tw-.5)/el.width,(offy+th-.5)/el.height]);continue;}const sg=signs[i];let w=sg.width||1.7,h=sg.height||.38,bg=sg.bg||'#235f62',fc=sg.color||'#ffffff';ct.fillStyle=bg;ct.fillRect(offx,offy,tw,th);ct.fillStyle=fc;ct.textAlign='center';ct.textBaseline='middle';let font=44;let label=String(sg.text);ct.font='bold '+font+'px system-ui, sans-serif';font=Math.min(font,font*(tw-20)/Math.max(1,ct.measureText(label).width));ct.font='bold '+Math.max(8,Math.floor(font))+'px system-ui,sans-serif';ct.fillText(label,offx+tw/2,offy+th/2,tw-16);const n=sg.normal||{x:0,z:-1},len=Math.hypot(n.x,n.z)||1,nx=n.x/len,nz=n.z/len,rx=-nz*w/2,rz=nx*w/2;const pp=[[sg.x-rx+nx*.022,sg.y-h/2,sg.z-rz+nz*.022],[sg.x+rx+nx*.022,sg.y-h/2,sg.z+rz+nz*.022],[sg.x+rx+nx*.022,sg.y+h/2,sg.z+rz+nz*.022],[sg.x-rx+nx*.022,sg.y+h/2,sg.z-rz+nz*.022]],u0=(offx+.5)/el.width,u1=(offx+tw-.5)/el.width,v0=(offy+.5)/el.height,v1=(offy+th-.5)/el.height,uv=[[u0,v1],[u1,v1],[u1,v0],[u0,v0]];const floor=objectFloor(sg)+'/'+(sg.hallPresentation||'');if(!meshes.has(floor))meshes.set(floor,[]);const arr=meshes.get(floor);for(const k of tri)arr.push(...pp[k],...uv[k]);}
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,el);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return {tex,meshes,badgeUV};}
 // The distant tier is a solid, rigged 3D silhouette, not a billboard. It keeps
 // the actor's precise height, build, major hair shape, clothes and props. Only
 // use it below a screen-size threshold; close conversations and gallery keep
 // their detailed production models. Distinct in/out thresholds avoid flicker.
 function distantActor(p,i,a){
  const mesh=[],sides=8,width=clamp(a.build||1,.8,1.64),upper=['shirt','polo'].includes(a.outfit)?a.shirt:a.jacket;
  function rings(x,z,rows,color,kind,bone=0){
   const col=rgb(color),arr=rows.map(([y,rx,rz])=>Array.from({length:sides},(_,i)=>{const u=(i+.5)*Math.PI*2/sides;return [x+rx*Math.sin(u),y,z+rz*Math.cos(u)];}));
   for(let j=1;j<rows.length;j++)for(let n=0;n<sides;n++){const m=(n+1)%sides,q=[arr[j-1][n],arr[j-1][m],arr[j][m],arr[j][n]],slope=-(rows[j][1]-rows[j-1][1])/Math.max(.005,rows[j][0]-rows[j-1][0]),d=Math.hypot(1,slope);
    for(const k of tri){const u=((k===1||k===2?m:n)+.5)*Math.PI*2/sides;put(mesh,q[k],[Math.sin(u)/d,slope/d,Math.cos(u)/d],col,kind,.92,bone);}
   }
   for(const j of [0,arr.length-1]){const n=[0,j?1:-1,0];for(let i=1;i<sides-1;i++)for(const ix of [0,i,i+1])put(mesh,arr[j][ix],n,col,kind,.92,bone);}
  }
  const hw=.113*(a.headWidth||1),hd=.107*(a.headDepth||1),wa=.193*width,side=.20*width+.014;
  rings(0,0,[[.80,wa*.91,.119*width],[.96,wa*1.03,.136*width],[1.22,wa*1.03,.139*width],[1.36,wa*1.08,.12*width],[1.425,.09,.08]],upper,27);
  rings(0,.009,[[1.39,.062,.060],[1.515,.064,.064]],a.skin,24);
  const cassock=a.outfit==='cassock';
  function propBox(x,y,z,w,h,d,c,bone=0){const color=rgb(c),l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,k=z-d/2,f=z+d/2,P=[[l,b,k],[r,b,k],[r,t,k],[l,t,k],[l,b,f],[r,b,f],[r,t,f],[l,t,f]];
   for(const [q,n] of [[[4,5,6,7],[0,0,1]],[[1,0,3,2],[0,0,-1]],[[0,4,7,3],[-1,0,0]],[[5,1,2,6],[1,0,0]],[[3,7,6,2],[0,1,0]],[[0,1,5,4],[0,-1,0]]])for(const i of [0,1,2,0,2,3])put(mesh,P[q[i]],n,color,27,.95,bone);}
  if(cassock){rings(0,0,[[.135,.252*width,.231],[.35,.236*width,.210],[.56,.217*width,.173],[.83,.177*width,.125]],upper,27);
   rings(0,.002,[[1.421,.081,.075],[1.467,.065,.067]],upper,27);
   propBox(0,1.447,.075,.042,.034,.012,'#f3f0e2');
   propBox(side+.034,.850,.067,.140,.196,.035,'#ede5d0',4);
   propBox(side+.034,.850,.090,.151,.208,.009,'#604335',4);
   propBox(-side,.925,.078,.024,.227,.023,'#987454',3);
   for(const x of [-1,1])propBox(-side+x*.03775,.969,.078,.0515,.024,.023,'#987454',3);}
  const headRows=[[1.465,hw*.50,hd*.62],[1.535,hw*.91,hd],[1.64,hw*1.04,hd*1.03],[1.738,hw*.72,hd*.78]];
  rings(0,.008,headRows,a.skin,24);
  // A far actor is intentionally coarse, but must never become faceless.
  // Project a handful of opaque facial markers onto the real octagonal head
  // surface. No new draw calls, textures or per-frame CPU work.
  function headZ(x,y){let i=1;while(i<headRows.length-1&&headRows[i][0]<y)i++;
   const u=headRows[i-1],v=headRows[i],t=clamp((y-u[0])/(v[0]-u[0]),0,1),rx=u[1]+(v[1]-u[1])*t,rz=u[2]+(v[2]-u[2])*t;
   const nearX=rx*Math.sin(Math.PI/8),farX=rx*Math.sin(3*Math.PI/8),r=clamp((Math.abs(x)-nearX)/Math.max(.0001,farX-nearX),0,1);
   return .008+rz*(Math.cos(Math.PI/8)+(Math.cos(3*Math.PI/8)-Math.cos(Math.PI/8))*r);
  }
  function markPoint(x,y,off=.0018){return[x,y,headZ(x,y)+off];}
  function markTri(t,c,kind=24){const color=Array.isArray(c)?c:rgb(c);for(const q of t)put(mesh,q,[0,0,1],color,kind,.97,0);}
  function markOval(x,y,rx,ry,c,off,kind=22){const pt=markPoint(x,y,off);for(let n=0;n<6;n++){const t=n*Math.PI/3,u=(n+1)*Math.PI/3;markTri([pt,markPoint(x+rx*Math.cos(t),y+ry*Math.sin(t),off),markPoint(x+rx*Math.cos(u),y+ry*Math.sin(u),off)],c,kind);}}
  function markLine(x,y,X,Y,w,c,off,kind){const l=Math.hypot(X-x,Y-y)||1,dx=-(Y-y)*w/l/2,dy=(X-x)*w/l/2;
   let b=[markPoint(x-dx,y-dy,off),markPoint(X-dx,Y-dy,off),markPoint(X+dx,Y+dy,off),markPoint(x+dx,y+dy,off)];markTri([b[0],b[1],b[2]],c,kind);markTri([b[0],b[2],b[3]],c,kind);
  }
  const studio=a.formalPortrait&&a.portraitForm?.artwork==='neutral-procedural-v51';
  const eyeX=hw*.34,eyeY=1.611,eyeWidth=hw*.135;
  for(const s of [-1,1]){
   const x=s*eyeX;markOval(x,eyeY,eyeWidth,.0065,'#f1e7d8',.003,22);markOval(x,eyeY,.0062,.0054,a.eyes||'#514940',.0042,22);
   markOval(x,eyeY,.0035,.0044,'#293039',.0053,22);
   markLine(x-.012,1.631,x+.012,1.632,.0038,a.brow||a.hair,.0032,23);
   if(a.glasses){
    const c=a.frameColor||'#4b403c',rx=eyeWidth+.005,ry=.0118,L=x-rx,R=x+rx,B=eyeY-ry,T=eyeY+ry;
    if(studio){const ring=[];for(let i=0;i<8;i++){const t=i*Math.PI/4;ring.push([x+rx*Math.cos(t),eyeY+ry*Math.sin(t)]);}for(let i=0;i<ring.length;i++)markLine(...ring[i],...ring[(i+1)%ring.length],.0025,c,.008,26);}
    else for(const z of [[L+.002,B,R-.002,B],[R-.002,B,R,T],[R,T,L,T],[L,T,L+.002,B]])markLine(...z,.0028,c,.008,26);
   }
  }
  if(a.glasses)markLine(-eyeX+eyeWidth+.005,eyeY+.002,eyeX-eyeWidth-.005,eyeY+.002,studio?.0023:.0028,a.frameColor||'#4b403c',.008,26);
  const nose=markPoint(0,1.566,.013),nl=markPoint(-.010,1.563,.002),nr=markPoint(.010,1.563,.002),nt=markPoint(0,1.595,.002);
  markTri([nl,nose,nt],a.skin);markTri([nose,nr,nt],a.skin);markTri([nl,nr,nose],rgb(a.skin).map(v=>v*.77));
  markLine(-.018,1.535,0,1.533,.003,a.lip||'#986960',.003,24);markLine(0,1.533,.018,1.535,.003,a.lip||'#986960',.003,24);
  rings(0,-.004,[[1.648,hw*1.04,hd],[1.718,hw*1.08,hd*1.08],[1.768,hw*.73,hd*.76],[1.78,hw*.3,hd*.36]],a.hair,25);
  if(['long','wavy','bob','tied'].includes(a.hairStyle))rings(0,-.074,[[a.hairStyle==='long'?1.26:1.45,hw*.65,.05],[1.56,hw*1.06,.07],[1.69,hw,.06]],a.hair,25);
  for(const z of [-1,1]){const leg=z<0?1:2,arm=leg+2;
   if(cassock)rings(z*.094*width,-.005,[[.07,.062,.072],[.245,.065,.075]],a.pants,27,leg);
   else rings(z*.094*width,-.005,[[.07,.062,.072],[.46,.075,.08],[.80,.095*width,.099*width],[.86,.091*width,.09]],a.pants,27,leg);
   rings(z*.094*width,.035,[[.018,.072,.118],[.075,.076,.122],[.115,.065,.093]],a.shoes,28,leg);
   rings(z*side,0,[[.91,.042,.048],[1.14,.057,.063],[1.31,.074,.073],[1.37,.056,.06]],upper,27,arm);
   rings(z*side,.004,[[.826,.034,.033],[.865,.044,.043],[.926,.039,.037]],a.skin,24,arm);
  }
  if(a.formalTie)rings(0,.132*width,[[1.10,.014,.006],[1.17,.029,.010],[1.36,.017,.007]],a.formalTie,27);
  if(a.accessory==='bag')rings(0,-.123*width,[[.94,.104,.053],[1.14,.134,.067],[1.29,.109,.045]],a.accent,27);
  if(!cassock&&['book','folder','clipboard','snacks'].includes(a.accessory))rings(side+.035,.083,[[.84,.055,.025],[.90,.081,.037],[1.015,.065,.027]],a.accessory==='snacks'?'#d69852':a.accent,27,4);
  return{mesh,profile:a,scale:personScale(p,i,a)};
 }
 function createCanvas(canvas,world){const exterior=world.exterior;if(exterior)world=exterior.prepare(world);const map=world.physical;if(map)world={...world,boxes:world.boxes.map(map),signs:world.signs.map(map)};const wrapRender=api=>{if(map){const draw=api.render;api.render=(c,people=[],time=0)=>exterior?exterior.draw(draw,map(c),people.map(map),time):draw(map(c),people.map(map),time);}return api;};const groups=groupWorld(world.boxes||[]),signs=signData(world);let api,gl,version=2;const prefs=preferences(),windows=windowSources(world),concert=global.SchoolConcertLighting?.create?.(world),title=roofTitle(world),skyShow=global.SchoolConcertSky?.create?.(world);let titleActive=false,hallEventActive=false;const governor=pixelGovernor(),solids=solidOccluders(world.boxes||[]),hallWalls=solids.filter(o=>o.hallWall);let frameStats={};let poolDay=-1,pools=[],poolData=new Float32Array(32);const settings={alpha:false,antialias:true,depth:true,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false};try{gl=canvas.getContext('webgl2',settings);}catch(e){}if(!gl){version=1;try{gl=canvas.getContext('webgl',settings)||canvas.getContext('experimental-webgl',settings);}catch(e){}}
 function resize(scale=prefs.profile().gpuScale*governor.scale){const q=prefs.profile(),safe=(n,d)=>Number.isFinite(Number(n))&&Number(n)>0?Number(n):d;const dr=clamp(safe(global.devicePixelRatio,1),.75,q.dpr),w=safe(canvas.clientWidth,safe(global.innerWidth,800)),h=safe(canvas.clientHeight,safe(global.innerHeight,480));let r=Math.min(dr*scale,Math.sqrt(q.pixels/(w*h)),4096/w,4096/h);if(gl&&limits){r=Math.min(r,limits[0]/w,limits[1]/h);}let W=Math.max(2,Math.floor(w*r)),H=Math.max(2,Math.floor(h*r));if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}}
 let limits=null;if(gl){try{let v=gl.getParameter(gl.MAX_VIEWPORT_DIMS);if(v&&Number(v[0])>0&&Number(v[1])>0)limits=v;}catch(e){}}
 if(!gl)return wrapRender(cpu(canvas,world,groups,signs,()=>resize(prefs.profile().cpuScale),prefs));let res=[],programs=[],textures=[],framebuf=[],renderbuf=[],de=()=>{},lost=false,disposed=false,fallback=null,failed=false;let main,sy,sp,atlas,shadow,shadowRect,skyBuf,gpuGroups,signBuf,markerBuf,billBuf,characterBuffers=new Map(),lastP=new Map(),feet=new Float32Array(16);function buffer(data){const b=gl.createBuffer();res.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data instanceof Float32Array?data:new Float32Array(data),gl.STATIC_DRAW);return b;}function program(v,f){let p=mkGL(gl,version,v,f);programs.push(p);return p;}function loc(prog){const a={},u={};for(const name of ['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'])a[name]=gl.getAttribLocation(prog,name);for(const n of ['uEye','uAngles','uLens','uPerson','uMotion','uCoat','uPersonScale','uExpression','uSpecial','uDance','uShadow','uShadowRect','uShadowOn','uQuality','uDaylight','uPools[0]','uPoolStrength','uSkyLowShift','uSkyTopShift','uFeet[0]','uRect','uPortrait','uFace','uAtlas','uSky'])u[n]=gl.getUniformLocation(prog,n);return {p:prog,a,u};}let enabled=new Set(),vaos=new Map(),vao=null;
 function use(shader,layout,buf,size){
  gl.useProgram(shader.p);
  if(vao){let rows=vaos.get(buf);if(!rows){rows=new Map();vaos.set(buf,rows);}const id=shader.p;let state=rows.get(id);
   if(state){vao.bind(state);return true;}state=vao.create();if(state){rows.set(id,state);vao.bind(state);}else vao.bind(null);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);const next=new Set();for(const [n,num,off] of layout){let k=shader.a[n];if(k<0)continue;next.add(k);if(vao||!enabled.has(k))gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,num,gl.FLOAT,false,size*4,off*4);}
  if(!vao){for(const i of enabled)if(!next.has(i))gl.disableVertexAttribArray(i);enabled=next;}
  return false;
 }
 function dropVAOs(buf){let rows=vaos.get(buf);if(rows&&vao){for(const obj of rows.values())vao.del(obj);vaos.delete(buf);}}
 function quadBuffer(a){const count=a.length/stride,quads=count/6;
  if(!Number.isInteger(quads)||quads*4>65536)return{b:buffer(a),len:count,indexed:false};
  const data=new Float32Array(quads*4*stride);for(let n=0,v=0;n<a.length;n+=6*stride){for(let i=0;i<3*stride;i++)data[v++]=a[n+i];for(let i=0;i<stride;i++)data[v++]=a[n+5*stride+i];}
  maxQuads=Math.max(maxQuads,quads);return{b:buffer(data),len:count,indexed:true};}
 let indexBuf,maxQuads=0;
 function drawStatic(sh,ly,row){const cached=use(sh,ly,row.b,stride);if(row.indexed){
  // Cached vertex arrays keep the shared index buffer. Preserve the explicit
  // bind on first configuration and on ordinary WebGL without a VAO.
  if(!cached)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuf);gl.drawElements(gl.TRIANGLES,row.len,gl.UNSIGNED_SHORT,0);}else gl.drawArrays(gl.TRIANGLES,0,row.len);}

 let titleShader=null,titleBuffer=null,titleCount=0,titleFailed=false;
 function drawTitle(c,time,reduced,aspect){
  if(!titleActive||titleFailed||!roofTitleVisible(title,c,aspect))return 0;
  try{
   if(!titleShader){titleShader=loc(program(titleVS,titleFS));const a=[];for(const b of title.boxes)boxData(a,b,1);titleBuffer=buffer(a);titleCount=a.length/stride;}
   use(titleShader,[['aPos',3,0],['aNormal',3,3],['aColor',3,6],['aKind',1,9]],titleBuffer,stride);camera(titleShader,c);
   gl.uniform2f(titleShader.u.uSky,roofTitlePhase(time,reduced),0);gl.drawArrays(gl.TRIANGLES,0,titleCount);return titleCount/3;
  }catch(e){titleFailed=true;return 0;}
 }
 let concertShader=null,concertBuffer=null,uploadedConcert=null,concertFailed=false,skyBuffer=null,uploadedSky=null;
 function drawSkyShow(c,time,level,reduced){
  const scene=skyShow?.frame(c,time,level,reduced);if(!scene||!scene.mesh.length||concertFailed)return 0;
  try{
   if(!concertShader)concertShader=loc(program(concertVS,concertFS));
   if(!skyBuffer)skyBuffer=buffer([]);
   if(uploadedSky!==scene){gl.bindBuffer(gl.ARRAY_BUFFER,skyBuffer);gl.bufferData(gl.ARRAY_BUFFER,scene.mesh,gl.DYNAMIC_DRAW);uploadedSky=scene;}
   use(concertShader,[['aPos',3,0],['aColor',3,3],['aAO',1,6]],skyBuffer,7);camera(concertShader,c);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,scene.mesh.length/7);return scene.triangles.length;
  }catch(e){concertFailed=true;return 0;}finally{gl.depthMask(true);gl.disable(gl.BLEND);}
 }
 function drawConcert(c,time,level,reduced){
  const scene=concert?.frame(c,time,level,reduced);if(!scene||!scene.mesh.length||concertFailed)return 0;
  try{
   if(!concertShader)concertShader=loc(program(concertVS,concertFS));if(!concertBuffer)concertBuffer=buffer([]);
   if(uploadedConcert!==scene){gl.bindBuffer(gl.ARRAY_BUFFER,concertBuffer);gl.bufferData(gl.ARRAY_BUFFER,scene.mesh,gl.DYNAMIC_DRAW);uploadedConcert=scene;}
   use(concertShader,[['aPos',3,0],['aColor',3,3],['aAO',1,6]],concertBuffer,7);camera(concertShader,c);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,scene.mesh.length/7);return scene.triangles.length;
  }catch(e){concertFailed=true;return 0;}finally{gl.depthMask(true);gl.disable(gl.BLEND);}
 }
 const layout=[['aPos',3,0],['aNormal',3,3],['aColor',3,6],['aKind',1,9],['aAO',1,10],['aBone',1,11]],lSign=[['aPos',3,0],['aUV',2,3]],lPos=[['aPos',3,0]];function camera(sh,c){let pitch=c.pitch||0;gl.uniform3f(sh.u.uEye,c.x,c.y,c.z);gl.uniform4f(sh.u.uAngles,Math.sin(c.yaw),Math.cos(c.yaw),Math.sin(pitch),Math.cos(pitch));const focus=1/Math.tan(fov/2);gl.uniform2f(sh.u.uLens,focus*canvas.height/canvas.width,focus);}
 const portraitTextures=new Map();
 function bindFace(profile){
  const id=profile?.portrait||0,img=global.SchoolPortraits?.[id];
  if(!id||!img?.naturalWidth){gl.uniform1f(main.u.uFace,0);return;}
  gl.activeTexture(gl.TEXTURE1);
  let tex=portraitTextures.get(img);
  if(!tex){
   tex=gl.createTexture();textures.push(tex);portraitTextures.set(img,tex);
   gl.bindTexture(gl.TEXTURE_2D,tex);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  }else gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.activeTexture(gl.TEXTURE0);gl.uniform1f(main.u.uFace,id);
 }
 function init(){
  portraitTextures.clear();
  titleShader=titleBuffer=null;titleCount=0;titleFailed=false;concertShader=concertBuffer=uploadedConcert=skyBuffer=uploadedSky=null;concertFailed=false;vaos.clear();maxQuads=0;vao=null;
  if(typeof gl.createVertexArray==='function')vao={create:()=>gl.createVertexArray(),bind:v=>gl.bindVertexArray(v),del:v=>gl.deleteVertexArray(v)};
  else if(gl.getExtension){const e=gl.getExtension('OES_vertex_array_object');if(e)vao={create:()=>e.createVertexArrayOES(),bind:v=>e.bindVertexArrayOES(v),del:v=>e.deleteVertexArrayOES(v)};}
  res=[];programs=[];textures=[];framebuf=[];renderbuf=[];enabled=new Set();main=loc(program(verts,frag));sy=loc(program(skyVS,skyFS));sp=loc(program(signVS,signFS));skyBuf=buffer([-1,-1,3,-1,-1,3]);gpuGroups=groups.map(g=>{function pack(detail){const a=[];g.boxes.forEach(b=>boxData(a,b,detail));return quadBuffer(a);}const balanced=pack(1),plants=g.boxes.some(b=>{let c=rgb(b.color);return b.kind==='plant'&&b.y>.62&&c[1]>c[0]*1.07&&c[1]>c[2]*1.08;});return {g,b:balanced.b,len:balanced.len,indexed:balanced.indexed,lod:plants?[pack(.65),balanced,pack(1.38)]:[balanced,balanced,balanced]};});
 const indices=new Uint16Array(maxQuads*6);for(let q=0,i=0;q<maxQuads;q++){const v=q*4;indices[i++]=v;indices[i++]=v+1;indices[i++]=v+2;indices[i++]=v;indices[i++]=v+2;indices[i++]=v+3;}
 indexBuf=gl.createBuffer();res.push(indexBuf);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuf);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
 characterBuffers.clear();markerBuf=buffer([]);billBuf=buffer([]);atlas=makeAtlas(gl,signs,staffBadges(world));if(atlas){textures.push(atlas.tex);signBuf=new Map(Array.from(atlas.meshes.entries(),([id,arr])=>[id,{b:buffer(arr),len:arr.length/5}]));atlas.meshes=null;}
 // Eco does not sample the shadow atlas. A one-pixel complete texture keeps
 // the sampler valid until a quality tier that actually needs shadows is used.
 shadowRect=[0,0,1,1];const tex=gl.createTexture();textures.push(tex);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
 for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
 shadow={tex,size:1,ready:false,ok:false};gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);}
 function prepareShadow(outside){
 const active=groups.filter(g=>g.boxes.some(b=>!['roof','floor'].includes(b.kind)&&b.h>.1));let bounds=active.length?active:groups;let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;for(let g of bounds){for(let b of g.boxes){if((b.w>130||b.d>130)&&['floor','roof','lawn','pavers','asphalt'].includes(b.kind))continue;left=Math.min(left,b.x-b.w/2);top=Math.min(top,b.z-b.d/2);right=Math.max(right,b.x+b.w/2);bottom=Math.max(bottom,b.z+b.d/2);}}if(!Number.isFinite(left)){left=top=-50;right=bottom=50;}left-=6;top-=6;right+=10;bottom+=10;shadowRect=[left,top,1/(right-left),1/(bottom-top)];let n=Math.min(groups.length<=3?512:2048,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)),tex=shadow.tex;gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);const dep=gl.createRenderbuffer();renderbuf.push(dep);gl.bindRenderbuffer(gl.RENDERBUFFER,dep);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,n,n);let fb=gl.createFramebuffer();framebuf.push(fb);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,dep);shadow={tex,size:n,ready:true,ok:gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE};const sm=loc(program(shadowVS,shadowFS));shadow.paint=outside=>{shadow.outside=outside;if(!shadow.ok)return;gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,n,n);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.DITHER);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(sm.p);gl.uniform4fv(sm.u.uRect,shadowRect);for(const g of gpuGroups){if(g.g.hallPresentation)continue;if(world.exterior&&g.g.floor!==4&&(g.g.floor===3||g.g.floor===5)!==outside)continue;drawStatic(sm,lPos,g);}gl.enable(gl.DITHER);gl.bindFramebuffer(gl.FRAMEBUFFER,null);};shadow.paint(outside);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);}
 // Weight the cache by bytes, not just entries. LRU evicts far/old character detail rather than
 // reserving all three LODs for every actor on startup; buffers are deleted on eviction and restore.
 let characterBytes=0;
 function gpuCharacter(p,i,lod,a){const key=characterKey(p,i,a)+':'+lod;let row=characterBuffers.get(key);if(row){characterBuffers.delete(key);characterBuffers.set(key,row);return row;}
 const model=lod<0?distantActor(p,i,a):characterMesh(p,i,characterDetails[lod],a),bytes=model.mesh.length*4;
 while(characterBuffers.size&&(characterBuffers.size>=75||characterBytes+bytes>40*1024*1024)){const [k,v]=characterBuffers.entries().next().value;characterBuffers.delete(k);characterBytes-=v.bytes;dropVAOs(v.b);gl.deleteBuffer(v.b);const j=res.indexOf(v.b);if(j>=0)res.splice(j,1);}
 row={b:buffer(model.mesh),len:model.mesh.length/stride,profile:model.profile,bytes,scale:model.scale};characterBuffers.set(key,row);characterBytes+=bytes;return row;}
 function free(){if(!gl||lost)return;if(vao)vao.bind(null);for(const b of vaos.keys())dropVAOs(b);for(let b of res)gl.deleteBuffer(b);for(let t of textures)gl.deleteTexture(t);for(let f of framebuf)gl.deleteFramebuffer(f);for(let r of renderbuf)gl.deleteRenderbuffer(r);for(let p of programs)gl.deleteProgram(p);}
 const noteTrail=createBanknoteTrail();
 function glDraw(c,people=[],time=0){if(disposed||lost||failed||!c||![c.x,c.y,c.z,c.yaw].every(Number.isFinite))return;if(fallback){fallback.render(c,people,time);return;}const q=prefs.profile(),reduced=prefs.getReducedMotion(),day=prefs.daylight(),floor=floorAt(world,c),baseY=floorY(world,floor);people=people.filter(p=>floorVisible(world,c,floorAt(world,p),floor));if(day.min!==poolDay){poolDay=day.min;pools=lightPools(windows,day);}if(q.level>0||floor===3){
   const outside=floor===3;
   if(!shadow.ready)prepareShadow(outside);
   else if(shadow.outside!==outside)shadow.paint(outside);
 }governor.sample(time,prefs.getQuality());resize();gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.78,.86,.92,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);use(sy,[['aPos',2,0]],skyBuf,2);gl.uniform2f(sy.u.uSky,Math.sin(c.pitch||0),c.yaw*.4);const skyTone=concertSkyTone(skyShow,c,day,reduced);gl.uniform3f(sy.u.uSkyLowShift,skyTone.low[0]-.84,skyTone.low[1]-.90,skyTone.low[2]-.935);gl.uniform3f(sy.u.uSkyTopShift,skyTone.top[0]-.40,skyTone.top[1]-.66,skyTone.top[2]-.85);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);gl.useProgram(main.p);camera(main,c);gl.uniform1i(main.u.uPortrait,1);gl.uniform1f(main.u.uFace,0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadow.tex);gl.uniform1i(main.u.uShadow,0);gl.uniform4fv(main.u.uShadowRect,shadowRect);gl.uniform1f(main.u.uShadowOn,shadow.ok&&(q.level>0||floor===3)?1:0);gl.uniform1f(main.u.uQuality,q.level);gl.uniform4f(main.u.uDaylight,day.tint[0],day.tint[1],day.tint[2],1);gl.uniform1f(main.u.uPoolStrength,q.level>0?day.poolStrength:0);for(let i=0;i<8;i++){poolData[i*4]=8192;poolData[i*4+1]=8192;poolData[i*4+2]=1;poolData[i*4+3]=1;}if(q.level>0){const nearest=pools.filter(p=>p.floor===floor).map(p=>({p,d:(p.x-c.x)**2+(p.z-c.z)**2})).sort((a,b)=>a.d-b.d);for(let i=0;i<Math.min(8,nearest.length);i++){let p=nearest[i].p;poolData[i*4]=p.x;poolData[i*4+1]=p.z;poolData[i*4+2]=1/p.rx;poolData[i*4+3]=1/p.rz;}}gl.uniform4fv(main.u['uPools[0]'],poolData);gl.uniform4f(main.u.uPerson,0,0,0,0);feet.fill(8192);const nearestFeet=people.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)).map(p=>({p,d:(p.x-c.x)**2+(p.z-c.z)**2})).sort((a,b)=>a.d-b.d);for(let i=0;i<Math.min(8,nearestFeet.length);i++){feet[2*i]=nearestFeet[i].p.x;feet[2*i+1]=nearestFeet[i].p.z;}gl.uniform2fv(main.u['uFeet[0]'],feet);const asp=canvas.width/canvas.height,inView=viewFrustum(c,asp),eye=[c.x,c.y,c.z];
 const hallView=hallSight(world,c,canvas.height,hallWalls),crowd=venueCrowd(world,people,c,asp,canvas.height,q.level),occluders=solids.filter(o=>floorVisible(world,c,o.floor,floor)),cp=Math.cos(c.pitch||0),forward=[Math.sin(c.yaw)*cp,Math.sin(c.pitch||0),Math.cos(c.yaw)*cp];
 let drawWorld=0,drawNPC=0,triangles=0,hidden=0,promotions=0,deferred=0,crowdSimple=0,hiddenWorld=0;for(let row of gpuGroups)if(presentationVisible(row.g,hallEventActive)&&floorVisible(world,c,row.g.floor,floor)&&inView(row.g.x,row.g.y,row.g.z,row.g.rx,row.g.ry,row.g.rz)){if(hallBatchHidden(row.g,hallView)){hiddenWorld++;continue;}let dist=Math.hypot(row.g.x-c.x,row.g.z-c.z);const lod=row.lod[dist>q.foliageDist+row.g.r?0:q.level];drawStatic(main,layout,lod);drawWorld++;triangles+=lod.len/3;}let now=typeof performance!=='undefined'?performance.now():Date.now();for(let i=0;i<people.length;i++){const p=people[i];if(!Number.isFinite(p.x)||!Number.isFinite(p.z))continue;const id=p.id||i;const index=profileIndex(p,i),old=motionState(lastP.get(id)||{x:p.x,z:p.z,ph:index*2.7,a:0,stamp:now},p,now,reduced);lastP.set(id,old);const py=(Number.isFinite(p.y)?p.y:baseY)+actorCenterY,bounds=actorExtent(p);
 if(!inView(p.x,py,p.z,...bounds))continue;
 if(!p.galleryPreview&&actorObscured(occluders,eye,[p.x,py,p.z],bounds,forward)){hidden++;continue;}drawNPC++;const char=appearance(p,i),dist=Math.hypot(p.x-c.x,p.z-c.z),h=dist>0?Math.max(.01,(p.x-c.x)*Math.sin(c.yaw)+(p.z-c.z)*Math.cos(c.yaw)):0;
 const depth=(py-c.y)*Math.sin(c.pitch||0)+h*Math.cos(c.pitch||0),size=canvas.height*(char?.height||1.76)/(2*Math.tan(fov*.5)*Math.max(.01,depth)),limit=q.level===0?62:34;
 old.far=!!char&&!p.galleryPreview&&q.level<2&&dist>(q.level===0?12:21)*(old.far?.88:1)&&size<limit*(old.far?1.12:1);
 let lod=p.galleryPreview===true&&p.galleryFinePortrait===true?2:old.far?-1:characterLOD(dist,q.level);
 if(char&&crowd?.crowd.has(p)&&!crowd.detail.has(p))lod=-1;
 // First visits to a crowded scene used to synchronously build every mesh.
 // Show a color-matched rig immediately, then upgrade one uncached detailed
 // mesh per frame on Eco/Balanced. Retain any already-loaded nearer LOD.
 if(lod>=0&&(q.level<2||crowd?.crowd.has(p))&&char&&!p.galleryPreview){const prefix=characterKey(p,i,char)+':';if(!characterBuffers.has(prefix+lod)){
   if(promotions===0)promotions++;
   else{deferred++;lod=[2,1,0].find(k=>characterBuffers.has(prefix+k))??-1;}
 }}
 if(crowd?.crowd.has(p)&&lod<0)crowdSimple++;const ob=gpuCharacter(p,i,lod,char);use(main,layout,ob.b,stride);bindFace(ob.profile);gl.uniform4f(main.u.uPerson,p.x,Number.isFinite(p.y)?p.y:baseY,p.z,1);const dance=danceMotion(p,ob.profile,index,time,reduced,old.a);gl.uniform3f(main.u.uMotion,(p.yaw||0)+cheerTurn(dance),old.ph,old.a);gl.uniform3fv(main.u.uCoat,ob.profile?[1,1,1]:rgb(p.color||'#3e7d86'));gl.uniform1f(main.u.uPersonScale,ob.scale);const expr=actorExpression(time,index,old.a,reduced,characterGrip(p,ob.profile),old.ph);
 if(dance[1])expr[3]=danceBob(dance,characterGrip(p,ob.profile));gl.uniform4fv(main.u.uExpression,expr);const special=actorSpecial(p,ob.profile,time,index,reduced);if(dance[1]>=4)special[0]=0;gl.uniform2fv(main.u.uSpecial,special);gl.uniform4fv(main.u.uDance,dance);gl.drawArrays(gl.TRIANGLES,0,ob.len);triangles+=ob.len/3;}frameStats={worldBatches:drawWorld,occludedWorldBatches:hiddenWorld,visibleActors:drawNPC,occludedActors:hidden,worldAndActorTriangles:triangles,promotedActors:promotions,deferredActors:deferred,crowdActors:crowd?.count||0,crowdSimplified:crowdSimple};
 const noteVertices=banknoteMesh(noteTrail.update(people,time,reduced,baseY).filter(n=>floorVisible(world,c,n.floor,floor)&&visible({x:n.x,z:n.z,r:.2},c,asp)&&Math.hypot(n.x-c.x,n.z-c.z)<22));
 if(noteVertices.length){gl.uniform4f(main.u.uPerson,0,0,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,billBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(noteVertices),gl.DYNAMIC_DRAW);use(main,layout,billBuf,stride);gl.drawArrays(gl.TRIANGLES,0,noteVertices.length/stride);}
 frameStats.concertTitleTriangles=floor===3?0:drawTitle(c,time,reduced,asp);frameStats.concertTitleActive=titleActive;frameStats.concertTriangles=floor===3||!hallEventActive?0:drawConcert(c,time,q.level,reduced);frameStats.concertSkyTriangles=floor===3?0:drawSkyShow(c,time,q.level,reduced);
 if(atlas)for(const [key,sb] of signBuf){const [level,mode]=key.split('/');if(!presentationVisible({hallPresentation:mode},hallEventActive)||!floorVisible(world,c,Number(level),floor))continue;use(sp,lSign,sb.b,5);camera(sp,c);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas.tex);gl.uniform1i(sp.u.uAtlas,0);gl.drawArrays(gl.TRIANGLES,0,sb.len);}if(atlas&&atlas.badgeUV.size){const candidates=markerCandidates(people,c,baseY);if(candidates.length){const a=[];for(let mark of candidates){const uv=atlas.badgeUV.get(teacherKey(mark.p))||(!mark.p.cohortLabel?atlas.badgeUV.get('generic-kadra'):null);if(!uv)continue;for(let k of tri){let p=mark.quad[k];a.push(p[0],p[1],p[2],uv[0]+p[3]*(uv[2]-uv[0]),uv[1]+p[4]*(uv[3]-uv[1]));}}gl.bindBuffer(gl.ARRAY_BUFFER,markerBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.DYNAMIC_DRAW);use(sp,lSign,markerBuf,5);camera(sp,c);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas.tex);gl.uniform1i(sp.u.uAtlas,0);gl.drawArrays(gl.TRIANGLES,0,a.length/5);}}}
 function gpu2d(){// A GL-claimed canvas cannot switch context type. Supply a real CPU frame as a texture when shader support degrades; do not pretend to render if context allocation failed.
 if(!gl||typeof document==='undefined')return null;let scratch=document.createElement('canvas');let cp=cpu(scratch,world,groups,signs,()=>{if(scratch.width!==canvas.width||scratch.height!==canvas.height){scratch.width=canvas.width;scratch.height=canvas.height;}},prefs);cp.setConcertTitleActive?.(titleActive);cp.setConcertActive?.(hallEventActive);cp.setConcertSkyActive?.(skyShow?.getElapsed()??false);let tex=gl.createTexture();textures.push(tex);gl.bindTexture(gl.TEXTURE_2D,tex);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);let screen=loc(program('attribute vec2 aPos;varying vec2 vUV;void main(){vUV=vec2(.5+aPos.x*.5,.5-aPos.y*.5);gl_Position=vec4(aPos,0.,1.);}',signFS)),b=buffer([-1,-1,3,-1,-1,3]);return{getRenderStats:()=>cp.getRenderStats(),setConcertTitleActive:v=>cp.setConcertTitleActive?.(v),setConcertSkyActive:v=>cp.setConcertSkyActive?.(v),setConcertActive:v=>cp.setConcertActive?.(v),setAdaptiveResolution:v=>cp.setAdaptiveResolution(v),render(c,np,t){resize(prefs.profile().cpuScale);if(scratch.width!==canvas.width||scratch.height!==canvas.height){scratch.width=canvas.width;scratch.height=canvas.height;}cp.render(c,np,t);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);use(screen,[['aPos',2,0]],b,2);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,scratch);gl.uniform1i(screen.u.uAtlas,0);gl.drawArrays(gl.TRIANGLES,0,3);},dispose:cp.dispose};}
 function cleanup(){if(fallback){try{fallback.dispose?.();}catch(e){}fallback=null;}if(!lost){try{for(const i of enabled)gl.disableVertexAttribArray(i);}catch(e){}try{free();}catch(e){}}vaos.clear();governor.reset();res=[];programs=[];textures=[];framebuf=[];renderbuf=[];enabled=new Set();lastP.clear();characterBuffers.clear();characterBytes=0;noteTrail.clear();}
 function tryInit(){failed=false;try{init();if(api)api.mode='WebGL '+version;return true;}catch(error){cleanup();try{fallback=gpu2d();if(fallback){api.mode='Canvas 3D';return true;}}catch(e){cleanup();}failed=true;if(api)api.mode='Grafika 3D niedostępna';return false;}}
 function contextLost(e){if(disposed)return;if(e&&e.preventDefault)e.preventDefault();lost=true;cleanup();if(api)api.mode='Utracono kontekst 3D';}
 function restored(){if(disposed)return;lost=false;cleanup();tryInit();if(!failed)resize(fallback?prefs.profile().cpuScale:prefs.profile().gpuScale);}
 canvas.addEventListener('webglcontextlost',contextLost);canvas.addEventListener('webglcontextrestored',restored);
 api={mode:'WebGL '+version,setConcertSkyActive(v){skyShow?.setActive(v);fallback?.setConcertSkyActive?.(v);return skyShow?.getElapsed()!=null;},setConcertTitleActive(v){titleActive=v===true;fallback?.setConcertTitleActive?.(titleActive);return titleActive;},setConcertActive(v){hallEventActive=v!==false;concert?.setActive(v);fallback?.setConcertActive?.(v);return hallEventActive;},getRenderStats:()=>fallback?.getRenderStats?.()||{...frameStats,hallEventActive,shadowSize:shadow?.size||0,mode:api.mode,width:canvas.width,height:canvas.height,scale:governor.scale,adaptive:governor.enabled&&prefs.getQuality()!=='high'},setAdaptiveResolution(v){governor.enable(v);fallback?.setAdaptiveResolution?.(v);if(!disposed&&!lost&&!failed)resize(fallback?prefs.profile().cpuScale:undefined);return governor.enabled;},getQuality:()=>prefs.getQuality(),setQuality(name){const was=prefs.getQuality(),value=prefs.setQuality(name);if(was!==value)governor.reset();if(!disposed&&!lost&&!failed)resize(fallback?prefs.profile().cpuScale:prefs.profile().gpuScale);return value;},getReducedMotion:()=>prefs.getReducedMotion(),setReducedMotion(value){return prefs.setReducedMotion(value);},getDaylight:()=>prefs.getDaylight(),setDaylight(value){return prefs.setDaylight(value);},resize(){if(!disposed&&!lost&&!failed)resize(fallback?prefs.profile().cpuScale:prefs.profile().gpuScale);},render:glDraw,dispose(){if(disposed)return;disposed=true;cleanup();canvas.removeEventListener('webglcontextlost',contextLost);canvas.removeEventListener('webglcontextrestored',restored);}};
 if(!tryInit()){api.dispose();throw Error('Nie udało się uruchomić grafiki 3D.');}resize(fallback?prefs.profile().cpuScale:prefs.profile().gpuScale);return wrapRender(api);}
 // Independent CPU rasterizer: depth-buffered perspective spans, texture projection,
 // precomputed soft ambient occlusion and light pools, skinned characters and smooth shadows.
 function cpu(canvas,world,groups,signs,resize,prefs=preferences()){
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Brak obsługi grafiki Canvas.');
  const surface=typeof document!=='undefined'?document.createElement('canvas'):canvas,sc=surface===canvas?ctx:surface.getContext('2d',{alpha:false});
  const clock=()=>typeof performance!=='undefined'?performance.now():Date.now();let W=0,H=0,bits,depth,img,ended=false,dynamic=true,adaptive=1,activeQuality=prefs.getQuality(),avgMs=15,frames=0;
  const concert=global.SchoolConcertLighting?.create?.(world),title=roofTitle(world),skyShow=global.SchoolConcertSky?.create?.(world);let concertTriangles=0,skyTriangles=0,titleActive=false,hallEventActive=false,titleTriangles=0,titleFaces=null,cpuStats={};
  const old=new Map(),palettes=new Map(),windows=windowSources(world),noteTrail=createBanknoteTrail();let day=prefs.daylight();const rgba=(r,g,b)=>(255<<24)|(clamp(b,0,255)<<16)|(clamp(g,0,255)<<8)|clamp(r,0,255);
  function tintPalette(item){const {p,c,base}=item,tt=day.tint,blend=base>1.20?.36:1,tr=1+(tt[0]-1)*blend,tg=1+(tt[1]-1)*blend,tb=1+(tt[2]-1)*blend;const tm=x=>Math.min(x,.82)+.18*(1-Math.exp(-Math.max(0,x-.82)/.18));for(let i=0;i<256;i++){let f=i/180*base;p[i]=rgba(tm(c[0]*f*tr)*255,tm(c[1]*f*tg)*255,tm(c[2]*f*tb)*255);}}
  function palette(c,base=1){const key=c.map(x=>Math.round(x*255)).join(',')+':'+base;let item=palettes.get(key);if(!item){item={c,base,p:new Uint32Array(256)};tintPalette(item);palettes.set(key,item);}return item.p;}
  const light=(n)=>.79+.12*Math.max(n[1],0)-.055*Math.max(-n[1],0)+.19*Math.max(0,-.43*n[0]+.88*n[1]-.30*n[2]);
  // The fallback interpolates lit RGB at the vertices instead of using one colour per
  // triangle. It reuses the UV interpolants; no extra per-pixel powers or texture fetch.
  const atone=[new Uint8Array(512),new Uint8Array(512),new Uint8Array(512)];
  function tintActors(){for(let c=0;c<3;c++)for(let i=0;i<512;i++){const x=i/336*day.tint[c],hi=Math.max(0,x-.82);atone[c][i]=Math.min(255,Math.round((Math.min(x,.82)+.18*(1-Math.exp(-hi/.18)))*255));}}
  tintActors();
  function actorRGB(out,n,v,H,V,level,coat){const kind=skinKind(v[9])?24:v[9],skin=kind===24,wrap=skin?.39:.12,NK=-.5326*n[0]+.6389*n[1]-.5551*n[2],key=Math.max(0,NK),fill=Math.max(0,.701*n[0]+.32*n[1]+.637*n[2]),nv=clamp(n[0]*V[0]+n[1]*V[1]+n[2]*V[2],0,1),edge=1-nv,sky=clamp(.5+.5*n[1],0,1),bounce=1-sky;
   const light=.46+.19*sky+.46*Math.max(0,(NK+wrap)/(1+wrap))+.17*fill+.066*nv,a=.66+.34*v[10],warm=skin?(1-key)*(.32+.68*edge):0;
   let r=v[6],g=v[7],b=v[8];if(kind===20){r*=coat[0];g*=coat[1];b*=coat[2];}else if(kind===21){r*=.78+.22*coat[2];g*=.78+.22*coat[1];b*=.78+.22*coat[0];}
   let rr=r*((light+.028*key-.021*fill+.028*bounce)*a+.045*warm),gg=g*((light+.004*key-.003*fill+.014*bounce)*a+.013*warm),bb=b*((light-.025*key+.036*fill-.008*bounce)*a-.009*warm);
   if(level>0){const nh=clamp(n[0]*H[0]+n[1]*H[1]+n[2]*H[2],0,1);
    let pw=23,wt=.028,rim=.026;if(skin){pw=30;wt=.023;rim=.016;}else if(kind===25){pw=12;wt=.036;rim=.044;const t=clamp((Math.abs(H[1]-n[1]*nh)-.12)/.65,0,1),rib=1-t*t*(3-2*t),gl=rib*rib*nh*nh*key;rr+=.095*gl;gg+=.079*gl;bb+=.066*gl;}else if(kind===27){pw=9;wt=.009;rim=.014;const nap=edge*edge*(.32+.68*fill);rr+=.027*nap;gg+=.026*nap;bb+=.025*nap;}else if(kind===26){pw=52;wt=.145;rim=.06;}else if(kind===22){pw=53;wt=.12;rim=.028;}else if(kind===28){pw=22;wt=.041;rim=.02;}
    const sp=wt*Math.pow(nh,pw),fr=rim*edge*edge*(.23+.77*fill);rr+=sp+.84*fr;gg+=.945*sp+.91*fr;bb+=.873*sp+fr;}
   out[3]=rr*336;out[4]=gg*336;out[5]=bb*336;return out;
  }
  const pixScale=36;
  function bakeFloor(floor){const baseY=floorY(world,floor),zoneBoxes=(world.boxes||[]).filter(b=>!b.hallPresentation&&objectFloor(b)===floor);let floors=zoneBoxes.filter(b=>b.kind==='floor'&&b.w>.4&&b.d>.4);let minx=Infinity,minz=Infinity,maxx=-Infinity,maxz=-Infinity;for(let b of floors){minx=Math.min(minx,b.x-b.w*.5);minz=Math.min(minz,b.z-b.d*.5);maxx=Math.max(maxx,b.x+b.w*.5);maxz=Math.max(maxz,b.z+b.d*.5);}if(!floors.length){minx=minz=-45;maxx=maxz=45;}minx-=1;minz-=1;maxx+=1;maxz+=1;const cells=Math.min(pixScale,1650/Math.max(maxx-minx,maxz-minz)),mw=Math.ceil((maxx-minx)*cells),mh=Math.ceil((maxz-minz)*cells),ao=new Float32Array(mw*mh),shade=new Uint8Array(mw*mh);ao.fill(1);
   const visits=(b,expand,f)=>{let x0=Math.max(0,Math.floor((b.x-b.w*.5-expand-minx)*cells)),x1=Math.min(mw-1,Math.ceil((b.x+b.w*.5+expand-minx)*cells)),z0=Math.max(0,Math.floor((b.z-b.d*.5-expand-minz)*cells)),z1=Math.min(mh-1,Math.ceil((b.z+b.d*.5+expand-minz)*cells));for(let z=z0;z<=z1;z++){let wz=minz+(z+.5)/cells;let k=z*mw+x0;for(let x=x0;x<=x1;x++,k++){let wx=minx+(x+.5)/cells;f(wx,wz,k);}}};
   for(let b of zoneBoxes){const localY=b.y-baseY;if(b.kind==='floor'||b.kind==='roof'||b.kind==='window'||b.kind==='sign'||b.kind==='board'||localY>5||localY+b.h*.5<.03)continue;if(b.kind==='light'){if(localY<2.8)continue;const e=1.6;visits(b,e,(x,z,k)=>{let dx=(x-b.x)/(b.w*.5+1.6),dz=(z-b.z)/(b.d*.5+1.6),v=Math.max(0,1-dx*dx-dz*dz);ao[k]+=v*v*.075;});continue;}const tall=b.kind==='wall'||b.kind==='door', bottom=localY-b.h*.5,expand=tall?.44:clamp(.17+Math.max(0,bottom)*.16,.19,.59),strength=tall?.24:bottom<.2?.24:bottom<.7?.13:.045;if(b.w+b.d<.08)continue;visits(b,expand,(x,z,k)=>{let dx=Math.max(0,Math.abs(x-b.x)-b.w*.5),dz=Math.max(0,Math.abs(z-b.z)-b.d*.5),u=Math.max(0,1-(dx*dx+dz*dz)/(expand*expand));ao[k]=Math.max(.63,ao[k]-u*u*strength);});}
   for(let z=0;z<mh;z++){let wz=minz+(z+.5)/cells,uz=wz*1.25,cz=Math.floor(uz),seamZ=Math.abs(uz-Math.round(uz));for(let x=0;x<mw;x++){let wx=minx+(x+.5)/cells,ux=wx*1.25,cx=Math.floor(ux),seamX=Math.abs(ux-Math.round(ux));let tile=(Math.imul(cx,92837111)^Math.imul(cz,689287499)),fleck=(Math.imul(x,16777619)^Math.imul(z,1442695));tile=(tile^(tile>>>13))>>>0;fleck=(fleck^(fleck>>>7))>>>0;const joints=.10*Math.max(0,1-Math.min(seamX,seamZ)/.026),noise=((fleck%19)-9)*.0008,grain=(tile%11-5)*.004;shade[z*mw+x]=clamp(Math.round(180*(ao[z*mw+x]*(1+grain-joints+noise))),75,235);}}
   let maps=[{data:shade.slice(),w:mw,h:mh,scale:cells}],original=shade.slice();for(let i=1;i<4;i++){const prev=maps[i-1],w=Math.ceil(prev.w/2),h=Math.ceil(prev.h/2);maps.push({data:new Uint8Array(w*h),w,h,scale:prev.scale/2});}
   function recomputeMips(){for(let i=1;i<maps.length;i++){let src=maps[i-1],dest=maps[i];for(let z=0;z<dest.h;z++)for(let x=0;x<dest.w;x++){let row=2*z*src.w,next=Math.min(row+src.w,(src.h-1)*src.w),cx=2*x,sx=Math.min(cx+1,src.w-1);dest.data[z*dest.w+x]=(src.data[row+cx]+src.data[row+sx]+src.data[next+cx]+src.data[next+sx]+2)>>2;}}}recomputeMips();
   // Only the finest level needs dynamic contact shadows; every other level remains stable and anti-aliased.
   let previous=[],mappedDay=-1,lastShadowPositions=null,shadowRestamps=0,shadowReuses=0;function setDay(d){if(mappedDay===d.min)return;mappedDay=d.min;lastShadowPositions=null;previous.length=0;original.set(shade);for(let pool of lightPools(windows,d).filter(p=>p.floor===floor)){visits({x:pool.x,z:pool.z,w:pool.rx*2,d:pool.rz*2},0,(x,z,k)=>{let v=Math.max(0,1-((x-pool.x)/pool.rx)**2-((z-pool.z)/pool.rz)**2);if(v>0){const boost=Math.round(v*v*d.poolStrength*180);original[k]=Math.min(250,original[k]+boost);}});}maps[0].data.set(original);recomputeMips();}function shadows(people){
    // Exact equality only: no coordinate snapping, no reduced-motion guess.
    // A new actor, any motion, order/list change or daylight rebake restamps.
    let at=0,same=lastShadowPositions!==null;
    for(const p of people){if(!Number.isFinite(p.x)||!Number.isFinite(p.z))continue;
     if(same&&(lastShadowPositions[at]!==p.x||lastShadowPositions[at+1]!==p.z))same=false;at+=2;}
    if(same&&at===lastShadowPositions.length){shadowReuses++;return;}
    lastShadowPositions=new Float64Array(at);at=0;
    for(const p of people){if(!Number.isFinite(p.x)||!Number.isFinite(p.z))continue;lastShadowPositions[at++]=p.x;lastShadowPositions[at++]=p.z;}
    shadowRestamps++;
    let data=maps[0].data;for(let k of previous)data[k]=original[k];previous.length=0;for(let b of people){if(!Number.isFinite(b.x)||!Number.isFinite(b.z))continue;visits({x:b.x+.14,z:b.z+.10,w:.64,d:.60},.48,(x,z,k)=>{let q=Math.max(0,1-((x-b.x)/.43)**2-((z-b.z)/.40)**2),body=Math.max(0,1-((x-b.x-.19)/.68)**2-((z-b.z-.13)/.57)**2);if(q>0||body>0){const s=clamp(Math.round(original[k]*(1-.24*q*q-.10*body*body)),0,255);if(s<data[k]){data[k]=s;previous.push(k);}}});}}
   return {maps,minx,minz,shadows,setDay,shadowStats:()=>({shadowRestamps,shadowReuses})};}
  const floorTextures=new Map();function floorTexture(id){if(!floorTextures.has(id))floorTextures.set(id,bakeFloor(id));return floorTextures.get(id);}
  // Generate physical wood grain and reusable procedural surfaces without network image dependencies.
  const woodTex=new Uint8Array(128*128);for(let z=0;z<128;z++)for(let x=0;x<128;x++){let u=x/128*Math.PI*2,v=z/128*Math.PI*2;woodTex[z*128+x]=clamp(Math.round(180+5*Math.sin(u*19+.8*Math.sin(v*2)+.55*Math.cos(v*5))+3*Math.sin(u*7+v*.5)),0,255);}
  const chalkTex={w:256,h:128,data:new Uint8Array(256*128)};for(let z=0;z<chalkTex.h;z++)for(let x=0;x<chalkTex.w;x++){const u=x/chalkTex.w,v=z/chalkTex.h,noise=((Math.imul(x+13,73856093)^Math.imul(z+7,19349663))>>>0)%11-5;let eraser=Math.max(0,1-((u-.35)/.31)**2-((v-.52+.017*Math.sin(u*19))/.22)**2)+.55*Math.max(0,1-((u-.77)/.22)**2-((v-.34)/.13)**2);let streak=.5+.5*Math.sin(v*93+4*Math.sin(u*11)+Math.cos(v*37));chalkTex.data[z*chalkTex.w+x]=clamp(Math.round(180+noise*.55+eraser*(4+8*streak)),0,255);}
  const mineralTex=new Uint8Array(64*64),roofTex=new Uint8Array(64*64);for(let z=0;z<64;z++)for(let x=0;x<64;x++){let k=z*64+x,H=((Math.imul(x+23,73856093)^Math.imul(z+11,19349663))>>>0)%19-9;let coarse=((Math.imul((x>>3)+3,83492791)^Math.imul((z>>3)+1,1299721))>>>0)%9-4;mineralTex[k]=180+Math.round(.38*H+.41*coarse);roofTex[k]=180+Math.round(.71*H+.56*coarse);}
  function boxEntry(b){const col=rgb(b.color),pal=palette(col),p=points(b),r=Math.hypot(b.w,b.h,b.d)*.5;let planarFloor=!b.rotX&&!b.rotZ&&b.kind==='floor'&&b.w>.20&&b.d>.20;let woody=!b.rotX&&!b.rotZ&&b.kind==='furniture'&&col[0]>col[2]*1.3&&col[1]>col[2]*1.12&&b.w>.28&&b.d>.25;let chalk=b.kind==='board'&&b.h>.55&&Math.max(b.w,b.d)>.80&&Math.min(b.w,b.d)<.22&&col[1]>col[0]*1.12&&col[1]>col[2]*1.03&&col[1]<.62;let mesh=null;if(b.kind==='plant'&&col[1]>col[0]*1.07&&col[1]>col[2]*1.08&&b.y>.62){let data=[];foliage(data,b,col);mesh=indexMesh(data);}
   let q=faces.map(([localNormal,idx])=>{let n=turnBox(localNormal,b);let base=b.kind==='light'?1.24:b.kind==='roof'&&n[1]<-.8?.91:light(n),type=planarFloor&&n[1]>.8?'floor':woody&&n[1]>.8?'wood':chalk&&n[1]===0&&(Math.abs(n[0])>.7?b.d>b.w:b.w>b.d)?'chalk':b.kind==='roof'&&n[1]>.25&&b.w*b.d>.7?'roofGrain':b.kind==='wall'&&Math.abs(n[1])<.22&&b.h>1.5&&Math.max(b.w,b.d)>1.1?'plaster':'shade';if(b.kind==='window')base+=.065;let fp=palette(col,base);let fade=(b.kind==='wall'||b.kind==='door'||b.kind==='board')?.14:b.kind==='furniture'?.09:.035;let glass=b.kind==='window'&&col[2]>.5&&col[1]>col[0]*1.12;return {n,idx,type,pal:fp,levels:n[1]===0?idx.map(v=>glass?((v&2)?208:156)+(v&1?5:-5):180-180*fade*((v&2)?0:1)):idx.map(()=>180),plane:b.y+b.h*.5};});return{b,p,r,col,pal,mesh,meshes:mesh?[null,mesh,null]:null,faces:q};}
  const baked=groups.map(g=>({g,boxes:g.boxes.map(boxEntry)})),hallWalls=solidOccluders(world.boxes||[]).filter(o=>o.hallWall);
  function indexMesh(data,actor=false){const map=new Map(),verts=[],indices=[];
   // A compact fixed-width UTF-16 key replaces twelve decimal-format allocations/vertex.
   // Preserve the five decimal places used for position, unit normal, pigment and rig data.
   for(let i=0;i<data.length;i+=stride){let key='';for(let j=0;j<stride;j++){const v=Math.round(data[i+j]*1e5);key+=String.fromCharCode(v>>>16,v&65535);}let id=map.get(key);if(id===undefined){id=verts.length;map.set(key,id);verts.push(data.slice(i,i+stride));}indices.push(id);}
   const tris=[];for(let i=0;i<indices.length;i+=3){const ids=[indices[i],indices[i+1],indices[i+2]];if(actor){tris.push(ids);continue;}let a=verts[ids[0]],b=verts[ids[1]],c=verts[ids[2]],col=[(a[6]+b[6]+c[6])/3,(a[7]+b[7]+c[7])/3,(a[8]+b[8]+c[8])/3];tris.push({ids,col,kind:a[9]});}return{verts,tris};}
  const personCache=new Map(),badgeTex=markerBitmap(),badgeTextures=new Map();let personCacheCost=0,personCacheLimit=24;
  function personLOD(level,p,i,a){const key=characterKey(p,i,a)+':'+level;let row=personCache.get(key);if(row){personCache.delete(key);personCache.set(key,row);return row;}const source=level<0&&a?distantActor(p,i,a):characterMesh(p,i,characterDetails[Math.max(0,level)],a),mesh=indexMesh(source.mesh,true),cost=mesh.verts.length*144+mesh.tris.length*80;
   while(personCache.size&&(personCache.size>=personCacheLimit||personCacheCost+cost>28*1024*1024)){const [k,v]=personCache.entries().next().value;personCache.delete(k);personCacheCost-=v.cost;}row={...mesh,profile:source.profile,scale:source.scale,cost};personCache.set(key,row);personCacheCost+=cost;return row;}
  const labelTex=[];function labelGeometry(s){let n=s.normal||{x:0,z:-1},len=Math.hypot(n.x,n.z)||1,nx=n.x/len,nz=n.z/len,w=s.width||1.7,h=s.height||.38,rx=-nz*w/2,rz=nx*w/2;return [[s.x-rx+nx*.022,s.y-h/2,s.z-rz+nz*.022,0,1],[s.x+rx+nx*.022,s.y-h/2,s.z+rz+nz*.022,1,1],[s.x+rx+nx*.022,s.y+h/2,s.z+rz+nz*.022,1,0],[s.x-rx+nx*.022,s.y+h/2,s.z-rz+nz*.022,0,0]];}
  if(typeof document!=='undefined'&&signs.length){const el=document.createElement('canvas'),ct=el.getContext('2d');if(ct&&ct.getImageData){for(let s of signs){let w=384,h=clamp(Math.round(w*(s.height||.38)/(s.width||1.7)),32,240);el.width=w;el.height=h;ct.fillStyle=s.bg||'#235f62';ct.fillRect(0,0,w,h);ct.fillStyle=s.color||'#fff';ct.textAlign='center';ct.textBaseline='middle';let font=h*.65;ct.font='bold '+font+'px system-ui, sans-serif';font=Math.floor(Math.min(font,font*(w-22)/Math.max(1,ct.measureText(s.text).width)));ct.font='bold '+Math.max(7,font)+'px system-ui, sans-serif';ct.fillText(s.text,w/2,h/2,w-18);let d=ct.getImageData(0,0,w,h);labelTex.push({s,w,h,data:new Uint32Array(d.data.buffer),p:labelGeometry(s)});}}}
  if(typeof document!=='undefined'){const el=document.createElement('canvas'),ct=el.getContext('2d');if(ct&&ct.getImageData){el.width=384;el.height=106;for(const badge of staffBadges(world)){paintStaffBadge(ct,0,0,el.width,el.height,badge.name,badge.title);try{const d=ct.getImageData(0,0,el.width,el.height);if(d.data.length===el.width*el.height*4)badgeTextures.set(badge.key,{w:el.width,h:el.height,data:new Uint32Array(d.data.buffer)});}catch(e){}}}}
  function alloc(w,h){if(w===W&&h===H)return;W=w;H=h;surface.width=w;surface.height=h;img=sc.createImageData(w,h);bits=new Uint32Array(img.data.buffer);depth=new Float32Array(w*h);}
  function render(cam,people=[],time=0){if(ended||!cam||![cam.x,cam.y,cam.z,cam.yaw].every(Number.isFinite))return;const start=clock(),profile=prefs.profile(),reduced=prefs.getReducedMotion(),floor=floorAt(world,cam),baseY=floorY(world,floor),floorTex=floorTexture(floor);people=people.filter(p=>floorVisible(world,cam,floorAt(world,p),floor));if(activeQuality!==prefs.getQuality()){activeQuality=prefs.getQuality();adaptive=1;avgMs=15;frames=0;}if(day.min!==prefs.daylight().min){day=prefs.daylight();for(const item of palettes.values())tintPalette(item);tintActors();}floorTex.setDay(day);resize();let CW=Math.max(2,canvas.width||2),CH=Math.max(2,canvas.height||2),targetW=Math.round(profile.w*adaptive),targetH=Math.round(profile.h*adaptive),scl=Math.min(1,targetW/CW,targetH/CH);alloc(Math.max(2,Math.round(CW*scl)),Math.max(2,Math.round(CH*scl)));
   const aspect=W/H,k=H/(2*Math.tan(fov/2)),sx=Math.sin(cam.yaw),cx=Math.cos(cam.yaw),sp=Math.sin(cam.pitch||0),cp=Math.cos(cam.pitch||0),tanf=W/(2*k),tanV=H/(2*k);
   const skyTone=concertSkyTone(skyShow,cam,day,reduced);depth.fill(0);for(let y=0;y<H;y++){const f=clamp((1-y/H)*.65+sp,0,1);bits.fill(rgba(255*(skyTone.low[0]+(skyTone.top[0]-skyTone.low[0])*f),255*(skyTone.low[1]+(skyTone.top[1]-skyTone.low[1])*f),255*(skyTone.low[2]+(skyTone.top[2]-skyTone.low[2])*f)),y*W,(y+1)*W);}floorTex.shadows(people);
   const project=(p,g=180,u=0,v=0)=>{let dx=p[0]-cam.x,dy=p[1]-cam.y,dz=p[2]-cam.z,h=dx*sx+dz*cx;return [dx*cx-dz*sx,dy*cp-h*sp,h*cp+dy*sp,g,u,v];};
   const screen=p=>{let iz=1/p[2];return [W*.5+k*p[0]*iz,H*.5-k*p[1]*iz,iz,p[3]*iz,p[4]*iz,p[5]*iz];};
   function clipPlane(poly,z,front){let n=poly.length,behind=0;for(let p of poly)if(front?p[2]<z:p[2]>z)behind++;if(!behind)return poly;if(behind===n)return [];const ret=[];for(let i=0;i<n;i++){let p=poly[i],q=poly[(i+1)%n],a=front?p[2]>=z:p[2]<=z,b=front?q[2]>=z:q[2]<=z;if(a)ret.push(p);if(a!==b){let u=(z-p[2])/(q[2]-p[2]);ret.push([p[0]+u*(q[0]-p[0]),p[1]+u*(q[1]-p[1]),z,p[3]+u*(q[3]-p[3]),p[4]+u*(q[4]-p[4]),p[5]+u*(q[5]-p[5])]);}}return ret;}
   function clip(poly){return clipPlane(clipPlane(poly,near,true),far,false);}
   function triangle(a,b,c,mat){let ar=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(ar)<.016)return;if(a[1]>b[1])[a,b]=[b,a];if(b[1]>c[1])[b,c]=[c,b];if(a[1]>b[1])[a,b]=[b,a];const begin=Math.max(0,Math.ceil(a[1]-.5)),end=Math.min(H-1,Math.floor(c[1]-.5));if(end<begin)return;const pal=mat.pal,type=mat.type;
    function half(beg,last,s,e){if(beg>last||Math.abs(e[1]-s[1])<.0000001||Math.abs(c[1]-a[1])<.0000001)return;let d1=1/(c[1]-a[1]),d2=1/(e[1]-s[1]),dx1=(c[0]-a[0])*d1,dx2=(e[0]-s[0])*d2,dz1=(c[2]-a[2])*d1,dz2=(e[2]-s[2])*d2,dg1=(c[3]-a[3])*d1,dg2=(e[3]-s[3])*d2,du1=(c[4]-a[4])*d1,du2=(e[4]-s[4])*d2,dv1=(c[5]-a[5])*d1,dv2=(e[5]-s[5])*d2,dy1=beg+.5-a[1],dy2=beg+.5-s[1];let leftX=a[0]+dx1*dy1,rightX=s[0]+dx2*dy2,z1=a[2]+dz1*dy1,z2=s[2]+dz2*dy2,g1=a[3]+dg1*dy1,g2=s[3]+dg2*dy2,u1=a[4]+du1*dy1,u2=s[4]+du2*dy2,v1=a[5]+dv1*dy1,v2=s[5]+dv2*dy2;
      for(let y=beg;y<=last;y++,leftX+=dx1,rightX+=dx2,z1+=dz1,z2+=dz2,g1+=dg1,g2+=dg2,u1+=du1,u2+=du2,v1+=dv1,v2+=dv2){const flip=leftX>rightX,l=flip?rightX:leftX,r=flip?leftX:rightX;let lz=flip?z2:z1,rz=flip?z1:z2,lg=flip?g2:g1,rg=flip?g1:g2;const width=r-l;if(width<.0001)continue;const ix=Math.max(0,Math.ceil(l-.5)),ex=Math.min(W-1,Math.floor(r-.5));if(ix>ex)continue;const step=(ix+.5-l),inv=1/width,dz=(rz-lz)*inv,dg=(rg-lg)*inv;let z=lz+dz*step,g=lg+dg*step,idx=y*W+ix;
       if(type==='floor'||type==='wood'){
        let rayY=(H*.5-y-.5)/k,t=(mat.plane-cam.y)/(sp+rayY*cp);if(t<=0||!Number.isFinite(t))continue;const a0=(ix+.5-W*.5)/k,az=(cp-rayY*sp),wx=cam.x+t*(sx*az+a0*cx),wz=cam.z+t*(cx*az-a0*sx),vx=t*cx/k,vz=-t*sx/k;
        if(type==='floor'){const cutoff=profile.level===2?1.32:profile.level===0?.85:1,lev=t>22*cutoff?3:t>13*cutoff?2:t>8.5*cutoff?1:0,texture=floorTex.maps[lev],sample=texture.data,tw=texture.w,th=texture.h,d=texture.scale;let u=(wx-floorTex.minx)*d-.5,v=(wz-floorTex.minz)*d-.5,du=vx*d,dv=vz*d;for(let x=ix;x<=ex;x++,idx++,z+=dz,u+=du,v+=dv){if(z<=depth[idx])continue;depth[idx]=z;let mx=Math.floor(u),mz=Math.floor(v),b=180;if(mx>=0&&mz>=0&&mx<tw-1&&mz<th-1){let p=mz*tw+mx;if(profile.level===0)b=sample[p];else{let f=u-mx,h=v-mz,lo=sample[p]+(sample[p+1]-sample[p])*f,hi=sample[p+tw]+(sample[p+tw+1]-sample[p+tw])*f;b=(lo+(hi-lo)*h)|0;}}bits[idx]=pal[b];}}
        else{let u=wx*45,v=wz*31,du=vx*45,dv=vz*31;for(let x=ix;x<=ex;x++,idx++,z+=dz,u+=du,v+=dv){if(z<=depth[idx])continue;depth[idx]=z;bits[idx]=pal[profile.level>0&&t<(profile.level===2?20:13)?woodTex[((v|0)&127)*128+((u|0)&127)]:180];}}
       }else if(type==='label'||type==='chalk'){const tex=mat.tex,b=flip?u2:u1,t=flip?u1:u2,bl=flip?v2:v1,tr=flip?v1:v2,ud=(t-b)*inv,vd=(tr-bl)*inv;let u=b+ud*step,v=bl+vd*step;for(let x=ix;x<=ex;x++,idx++,z+=dz,u+=ud,v+=vd){if(z<=depth[idx])continue;let iz=1/z,tx=clamp((u*iz*tex.w)|0,0,tex.w-1),ty=clamp((v*iz*tex.h)|0,0,tex.h-1);depth[idx]=z;bits[idx]=type==='chalk'?pal[tex.data[ty*tex.w+tx]]:tex.data[ty*tex.w+tx];}}
       else if(type==='plaster'||type==='roofGrain'){const tex=type==='plaster'?mineralTex:roofTex,ub=flip?u2:u1,ut=flip?u1:u2,vb=flip?v2:v1,vt=flip?v1:v2,ud=(ut-ub)*inv,vd=(vt-vb)*inv;let u=ub+ud*step,v=vb+vd*step;for(let x=ix;x<=ex;x++,idx++,z+=dz,u+=ud,v+=vd){if(z<=depth[idx])continue;depth[idx]=z;let lev=180;if(z>.10){const iz=1/z,grain=tex[(Math.floor(v*iz)&63)*64+(Math.floor(u*iz)&63)];lev=180+Math.round((grain-180)*Math.min(1,(z-.1)*8));}bits[idx]=pal[lev];}}
       else if(type==='concertGlow'||type==='concertSkyGlow'){const color=mat.color,rr=color[0]*255,gg=color[1]*255,bb=color[2]*255,sky=type==='concertSkyGlow';
        for(let x=ix;x<=ex;x++,idx++,z+=dz,g+=dg){if(z<depth[idx]-.00002)continue;const a=clamp(g/z,0,sky?.74:.42);if(a<.003)continue;const base=bits[idx],keep=sky?1-a:1,r=Math.min(255,(base&255)*keep+rr*a),gr=Math.min(255,((base>>>8)&255)*keep+gg*a),b=Math.min(255,((base>>>16)&255)*keep+bb*a);bits[idx]=0xff000000|r|(gr<<8)|(b<<16);}}
       else if(type==='actor'){const ub=flip?u2:u1,ut=flip?u1:u2,vb=flip?v2:v1,vt=flip?v1:v2,ud=(ut-ub)*inv,vd=(vt-vb)*inv;let u=ub+ud*step,v=vb+vd*step;const red=atone[0],green=atone[1],blue=atone[2];for(let x=ix;x<=ex;x++,idx++,z+=dz,g+=dg,u+=ud,v+=vd){if(z<=depth[idx])continue;depth[idx]=z;const iz=1/z;bits[idx]=0xff000000|(red[clamp(g*iz+.5|0,0,511)])|(green[clamp(u*iz+.5|0,0,511)]<<8)|(blue[clamp(v*iz+.5|0,0,511)]<<16);}}
       else if(type==='flat'){const co=pal[mat.level];for(let x=ix;x<=ex;x++,idx++,z+=dz){if(z<=depth[idx])continue;depth[idx]=z;bits[idx]=co;}}
       else{for(let x=ix;x<=ex;x++,idx++,z+=dz,g+=dg){if(z<=depth[idx])continue;depth[idx]=z;bits[idx]=pal[clamp((g/z)|0,0,255)];}}
      }
    }
    let mid=Math.ceil(b[1]-.5);half(begin,Math.min(end,mid-1),a,b);half(Math.max(begin,mid),end,b,c);
   }
   function poly(p,mat){const v=clip(p);if(v.length<3)return;let pp=v.map(screen);if(pp.every(v=>v[0]<0)||pp.every(v=>v[0]>W)||pp.every(v=>v[1]<0)||pp.every(v=>v[1]>H))return;for(let i=1;i<pp.length-1;i++)triangle(pp[0],pp[i],pp[i+1],mat);}
   function sphereVisible(pc,r){return !(pc[2]<near-r||pc[2]>far+r||Math.abs(pc[0])>Math.max(near,pc[2])*tanf+r*(1+tanf)||Math.abs(pc[1])>Math.max(near,pc[2])*tanV+r*(1+tanV));}
   function drawFoliage(obj,level){if(!obj.meshes[level]){let data=[];foliage(data,obj.b,obj.col,[.65,1,1.38][level]);obj.meshes[level]=indexMesh(data);}const mesh=obj.meshes[level];let projected=mesh.verts.map(v=>project(v,clamp(Math.round(180*light(v.slice(3,6))*(.9+.08*v[10])),0,255)));let mat={pal:obj.pal,type:'shade'};for(let tri of mesh.tris){let ids=tri.ids,vs=ids.map(id=>mesh.verts[id]);let n=vs[0],s=n[3]*(cam.x-n[0])+n[4]*(cam.y-n[1])+n[5]*(cam.z-n[2]);if(s<-.6)continue;poly(ids.map(i=>projected[i]),mat);}}
   function drawBox(entry,pc){const {b,p,r}=entry;if(!sphereVisible(pc,r)||(b.w+b.h+b.d<.38&&pc[2]>30))return;if(entry.mesh){drawFoliage(entry,pc[2]>profile.foliageDist?0:profile.level);return;}for(let f of entry.faces){let n=f.n,v=p[f.idx[0]];if(n[0]*(cam.x-v[0])+n[1]*(cam.y-v[1])+n[2]*(cam.z-v[2])<0)continue;let pts=f.idx.map((j,i)=>{const a=p[j],wall=f.type==='plaster',roof=f.type==='roofGrain';return project(a,f.levels[i],wall?(Math.abs(n[0])>.7?a[2]:a[0])*42:roof?a[0]*52:Math.abs(n[0])>.7?(a[2]-b.z)/b.d+.5:(a[0]-b.x)/b.w+.5,wall?a[1]*42:roof?a[2]*52:.5-(a[1]-b.y)/b.h);});const material=(f.type==='chalk'||f.type==='plaster'||f.type==='roofGrain')&&profile.level===0?'shade':f.type;const type=material==='shade'&&f.levels[0]===f.levels[1]&&f.levels[1]===f.levels[2]&&f.levels[2]===f.levels[3]?'flat':material;poly(pts,{pal:f.pal,type,level:f.levels[0],plane:f.plane,tex:type==='chalk'?chalkTex:null});}}
   // Front-to-back draw order minimizes software shading work hidden behind nearby objects.
   const inView=viewFrustum(cam,aspect),draw=[],hallView=hallSight(world,cam,H,hallWalls);let hiddenWorld=0;
   for(let row of baked){if(!presentationVisible(row.g,hallEventActive)||!floorVisible(world,cam,row.g.floor,floor)||!inView(row.g.x,row.g.y,row.g.z,row.g.rx,row.g.ry,row.g.rz))continue;
    if(hallBatchHidden(row.g,hallView)){hiddenWorld++;continue;}for(let entry of row.boxes){const b=entry.b,pc=project([b.x,b.y,b.z]);if(!sphereVisible(pc,entry.r))continue;const dd=Math.max(0,Math.abs(cam.x-b.x)-b.w/2)**2+Math.max(0,Math.abs(cam.z-b.z)-b.d/2)**2+Math.max(0,Math.abs(cam.y-b.y)-b.h/2)**2;draw.push({entry,pc,dd});}}draw.sort((a,b)=>a.dd-b.dd);for(let item of draw)drawBox(item.entry,item.pc);
   // Conservative CPU-only occlusion for distant figures: the minimum covered depth in each
   // 16px tile must conceal the entire projected bounding cube. Holes, doors and sky prevent a skip.
   const projectedExtent=r=>[Math.abs(cx)*r[0]+Math.abs(sx)*r[2],Math.abs(sp*sx)*r[0]+Math.abs(cp)*r[1]+Math.abs(sp*cx)*r[2],Math.abs(cp*sx)*r[0]+Math.abs(sp)*r[1]+Math.abs(cp*cx)*r[2]],projectedRest=projectedExtent(restingActorExtent),projectedActive=projectedExtent(activeActorExtent);
   let occlusion=null;function hiddenActor(pc,[rx,ry,rz]){if(pc[2]<7.5||pc[2]-rz<=near)return false;if(!occlusion){let tile=16,tw=Math.ceil(W/tile),th=Math.ceil(H/tile),data=new Float32Array(tw*th);data.fill(-1);occlusion={tile,tw,th,data};}let zn=pc[2]-rz,zf=pc[2]+rz,x0=pc[0]-rx,x1=pc[0]+rx,y0=pc[1]-ry,y1=pc[1]+ry,left=W*.5+k*Math.min(x0/zn,x0/zf,x1/zn,x1/zf),right=W*.5+k*Math.max(x0/zn,x0/zf,x1/zn,x1/zf),top=H*.5-k*Math.max(y0/zn,y0/zf,y1/zn,y1/zf),bottom=H*.5-k*Math.min(y0/zn,y0/zf,y1/zn,y1/zf),q=occlusion;let tx0=clamp(Math.floor(left/q.tile),0,q.tw-1),tx1=clamp(Math.floor(right/q.tile),0,q.tw-1),ty0=clamp(Math.floor(top/q.tile),0,q.th-1),ty1=clamp(Math.floor(bottom/q.tile),0,q.th-1),limit=1/zn+.000012;for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
    const slot=ty*q.tw+tx;let lo=q.data[slot];if(lo<0){lo=Infinity;const right=Math.min(W,(tx+1)*q.tile),bottom=Math.min(H,(ty+1)*q.tile);
     for(let y=ty*q.tile;y<bottom&&lo>0;y++)for(let x=tx*q.tile,idx=y*W+x;x<right;x++,idx++){lo=Math.min(lo,depth[idx]);if(!lo)break;}
     q.data[slot]=lo;
    }if(lo<=limit)return false;}return true;}
   const crowd=venueCrowd(world,people,cam,aspect,H,profile.level,true);personCacheLimit=crowd?64:24;
   let actorTriangles=0,visibleActors=0,crowdSimple=0,promotedActors=0,deferredActors=0;
   for(let i=0;i<people.length;i++){let n=people[i];if(!Number.isFinite(n.x)||!Number.isFinite(n.z))continue;let id=n.id||i;let index=profileIndex(n,i),st=motionState(old.get(id)||{x:n.x,z:n.z,ph:index*2.7,a:0,stamp:start},n,start,reduced);old.set(id,st);const personY=Number.isFinite(n.y)?n.y:baseY;const bound=actorExtent(n),by=personY+actorCenterY;let cent=project([n.x,personY+.87,n.z]);if(!inView(n.x,by,n.z,...bound)||!n.galleryPreview&&hiddenActor(project([n.x,by,n.z]),bound===activeActorExtent?projectedActive:projectedRest))continue;const char=appearance(n,i);
    // A distant actor remains a real depth-tested rig rather than disappearing
    // at 45m. Use the cheap mesh and hysteresis to avoid unnecessary LOD churn.
    st.far=!!char&&!n.galleryPreview&&cent[2]>(st.far?42:45);let lod=n.galleryPreview===true&&n.galleryFinePortrait===true?2:st.far?-1:characterLOD(cent[2],profile.level,true);
    if(char&&crowd?.crowd.has(n)){
     if(!crowd.detail.has(n))lod=-1;
     else if(lod>=0){const prefix=characterKey(n,i,char)+':';if(!personCache.has(prefix+lod)){if(promotedActors===0)promotedActors++;else{deferredActors++;lod=[2,1,0].find(k=>personCache.has(prefix+k))??-1;}}}
     if(lod<0)crowdSimple++;
    }
    const mesh=personLOD(lod,n,i,char);visibleActors++;actorTriangles+=mesh.tris.length;
    const dance=danceMotion(n,mesh.profile,index,time,reduced,st.a),yaw=(n.yaw||0)+cheerTurn(dance),cy=Math.cos(yaw),sy=Math.sin(yaw),coat=mesh.profile?[1,1,1]:rgb(n.color||'#6d9490'),amp=st.a,ph=st.ph,scale=mesh.scale,teacher=characterGrip(n,mesh.profile),expr=actorExpression(time,index,amp,reduced,teacher,ph),special=actorSpecial(n,mesh.profile,time,index,reduced),held=dance[1]>=4?(special[0]=0):special[0],twist=dance[1]?.15*Math.sin(dance[0]):0,boneRot=dance[1]?danceRotations(dance,held,teacher):gaitRotations(ph,amp,teacher,special[0]),bob=dance[1]?danceBob(dance,teacher):expr[3];let hx=cam.x-n.x,hy=cam.y-(personY+1.0),hz=cam.z-n.z,hl=Math.hypot(hx,hy,hz)||1;const viewDir=[hx/hl,hy/hl,hz/hl];hx=viewDir[0]-.5326;hy=viewDir[1]+.6389;hz=viewDir[2]-.5551;hl=Math.hypot(hx,hy,hz)||1;const halfLight=[hx/hl,hy/hl,hz/hl];
    const pv=[],nv=[],worldV=[];for(let v of mesh.verts){const br=boneRot[v[11]|0],b=v[11],p=[v[0],v[1],v[2]],normal=[v[3],v[4],v[5]];if(v[9]===22)p[1]=1.61+(p[1]-1.61)*(1-.91*expr[0]);else if(v[9]===23)p[1]+=.003*expr[0];if(b){if(b===4&&special[0]>0)p[0]-=.35*special[0]*smooth01((1.37-p[1]-.10)/.40);let t=clamp((br[5]+.055-p[1])/.11,0,1);t=t*t*(3-2*t);let bc=1+(br[3]-1)*t,bs=br[4]*t,yy=p[1]-br[5];p[1]=br[5]+bc*yy-bs*p[2];p[2]=bs*yy+bc*p[2];yy=normal[1];normal[1]=bc*yy-bs*normal[2];normal[2]=bs*yy+bc*normal[2];const q=p[1]-br[2];p[1]=br[2]+q*br[0]-p[2]*br[1];p[2]=q*br[1]+p[2]*br[0];yy=normal[1];normal[1]=br[0]*yy-br[1]*normal[2];normal[2]=br[1]*yy+br[0]*normal[2];
 if(dance[1]&&Math.abs(br[7])>.0001){const dx=p[0]-br[8],dy=p[1]-br[2],nx=normal[0];p[0]=br[8]+br[6]*dx-br[7]*dy;p[1]=br[2]+br[7]*dx+br[6]*dy;normal[0]=br[6]*nx-br[7]*normal[1];normal[1]=br[7]*nx+br[6]*normal[1];}
 }if(teacher===2&&b===0&&p[1]<.85){const cloth=1-smooth01((p[1]-.15)/.68);p[2]+=.025*cloth*amp*Math.sin(ph);p[0]+=.014*cloth*amp*Math.sin(ph*.5);}if(special[1]>.001&&b===0&&p[1]>1.425)speechDeform(p,normal,v[9],b,special[1]);if(dance[1]&&(b===0||b>=3))danceTwist(p,normal,b,twist);let breath=clamp((p[1]-.62)/.73,0,1);breath=breath*breath*(3-2*breath)*expr[1];const pp=[n.x+scale*(cy*p[0]+sy*p[2]),personY+scale*(p[1]+bob+breath),n.z+scale*(cy*p[2]-sy*p[0])],nn=[cy*normal[0]+sy*normal[2],normal[1],cy*normal[2]-sy*normal[0]];worldV.push(pp);nv.push(nn);pv.push(actorRGB(project(pp),nn,v,halfLight,viewDir,profile.level,coat));}
    for(let ids of mesh.tris){const n0=nv[ids[0]],v0=worldV[ids[0]],nz=n0[0]*(cam.x-v0[0])+n0[1]*(cam.y-v0[1])+n0[2]*(cam.z-v0[2]);if(nz<-.22*cent[2])continue;poly(ids.map(id=>pv[id]),{type:'actor'});}
   }
   cpuStats={occludedWorldBatches:hiddenWorld,visibleActors,actorTriangles,crowdActors:crowd?.count||0,crowdSimplified:crowdSimple,promotedActors,deferredActors,actorCacheBytes:personCacheCost,actorCacheCount:personCache.size,...floorTex.shadowStats()};
   const noteVertices=banknoteMesh(noteTrail.update(people,time,reduced,baseY).filter(n=>floorVisible(world,cam,n.floor,floor)&&Math.hypot(n.x-cam.x,n.z-cam.z)<22));
   for(let i=0;i<noteVertices.length;i+=stride*3){
    const v=noteVertices.slice(i,i+stride),rgb=v.slice(6,9),n=v.slice(3,6),level=clamp(Math.round(180*light(n)),0,255);
    const pts=[0,1,2].map(j=>project(noteVertices.slice(i+j*stride,i+j*stride+3)));
    poly(pts,{pal:palette(rgb),type:'flat',level});
   }
   titleTriangles=0;
   if(titleActive&&roofTitleVisible(title,cam,aspect)){
    if(!titleFaces){titleFaces=[];for(const b of title.boxes){const p=points(b),col=rgb(b.color);for(const [n,face] of faces){const normal=turnBox(n,b);titleFaces.push({normal,pts:face.map(i=>p[i]),col,x:b.x,emissive:b.kind==='light'});}}}
    const phase=roofTitlePhase(time,reduced);
    for(const f of titleFaces){const n=f.normal,p=f.pts[0];if(n[0]*(cam.x-p[0])+n[1]*(cam.y-p[1])+n[2]*(cam.z-p[2])<0)continue;
     const c=roofTitleColor(f.col,n,f.x,f.emissive,phase);poly(f.pts.map(p=>project(p)),{type:'flat',pal:[rgba(c[0]*255,c[1]*255,c[2]*255)],level:0});titleTriangles+=2;}
   }
   const show=hallEventActive?concert?.frame(cam,time,profile.level,reduced):null;concertTriangles=show?.triangles.length||0;
   if(show)for(const tri of show.triangles)poly(tri.points.map(p=>project(p,p[3])),{type:'concertGlow',color:tri.color});
   const skyFrame=skyShow?.frame(cam,time,profile.level,reduced);skyTriangles=skyFrame?.triangles.length||0;
   if(skyFrame)for(const tri of skyFrame.triangles)poly(tri.points.map(p=>project(p,p[3])),{type:'concertSkyGlow',color:tri.color});
   // Glyphs are painted onto the actual depth-tested plate, with perspective-correct UVs.
   for(let t of labelTex){const s=t.s;if(!presentationVisible(s,hallEventActive)||!floorVisible(world,cam,objectFloor(s),floor))continue;const n=s.normal||{x:0,z:-1},q=project([s.x,s.y,s.z]);if(q[2]<.12||q[2]>32||(cam.x-s.x)*n.x+(cam.z-s.z)*n.z<.035)continue;poly(t.p.map(p=>project(p,180,p[3],p[4])),{type:'label',tex:t});}
   for(let mark of markerCandidates(people,cam,baseY)){const tex=badgeTextures.get(teacherKey(mark.p))||(!mark.p.cohortLabel?(badgeTextures.get('generic-kadra')||badgeTex):null);if(!tex)continue;poly(mark.quad.map(p=>project(p,180,p[3],p[4])),{type:'label',tex});}
   sc.putImageData(img,0,0);
   if(!labelTex.length){for(const s of signs){if(!presentationVisible(s,hallEventActive)||!floorVisible(world,cam,objectFloor(s),floor))continue;let n=s.normal||{x:0,z:-1},q=project([s.x,s.y,s.z]);if(q[2]<.25||q[2]>19||((cam.x-s.x)*n.x+(cam.z-s.z)*n.z)<.09)continue;let pp=screen(q),x=Math.round(pp[0]),y=Math.round(pp[1]);if(x<1||x>=W-1||y<1||y>=H-1||depth[y*W+x]>1/Math.max(.05,q[2]-.11))continue;let fs=Math.min(48,(s.height||.36)*k/q[2]*.61);if(fs<4)continue;sc.font='bold '+fs+'px sans-serif';sc.textAlign='center';sc.textBaseline='middle';sc.fillStyle=s.color||'#fff';sc.fillText(s.text,x,y,(s.width||1.7)*k/q[2]*.94);}}
   if(surface!==canvas){ctx.imageSmoothingEnabled=true;if('imageSmoothingQuality'in ctx)ctx.imageSmoothingQuality=profile.level===0?'medium':'high';ctx.drawImage(surface,0,0,canvas.width,canvas.height);}const elapsed=clock()-start;avgMs=avgMs*.92+elapsed*.08;if(dynamic&&profile.level<2&&++frames%28===0){if(avgMs>profile.goal)adaptive=Math.max(profile.min,adaptive*.89);else if(avgMs<profile.goal*.58)adaptive=Math.min(profile.max,adaptive*1.065);}
  }
  return {mode:'Canvas 3D',setConcertSkyActive:v=>skyShow?.setActive(v)??false,setConcertTitleActive(v){titleActive=v===true;return titleActive;},setConcertActive(v){hallEventActive=v!==false;concert?.setActive(v);return hallEventActive;},getRenderStats:()=>({mode:'Canvas 3D',...cpuStats,hallEventActive,concertTriangles,concertSkyTriangles:skyTriangles,concertTitleActive:titleActive,concertTitleTriangles:titleTriangles,width:W,height:H,scale:adaptive,adaptive:dynamic&&prefs.getQuality()!=='high'}),setAdaptiveResolution(v){dynamic=v!==false;adaptive=1;frames=0;avgMs=15;return dynamic;},getQuality:()=>prefs.getQuality(),setQuality(name){const was=prefs.getQuality(),value=prefs.setQuality(name);if(was!==value){adaptive=1;frames=0;avgMs=15;activeQuality=value;}if(!ended)resize();return value;},getReducedMotion:()=>prefs.getReducedMotion(),setReducedMotion(value){return prefs.setReducedMotion(value);},getDaylight:()=>prefs.getDaylight(),setDaylight(value){return prefs.setDaylight(value);},resize(){if(!ended)resize();},render,dispose(){ended=true;old.clear();noteTrail.clear();palettes.clear();floorTextures.clear();badgeTextures.clear();personCache.clear();personCacheCost=0;bits=depth=img=null;}};}
 global.SchoolRenderer=Object.freeze({create:createCanvas,inspectCharacterMesh:(npc,detail=1,index=0)=>characterMesh(npc,index,detail),inspectDistantCharacter:(npc,index=0)=>{const a=appearance(npc,index);return a?distantActor(npc,index,a):null;},inspectCosmeticMotion:(npc,time=0,reduced=false)=>specialMotion(appearance(npc,0),time,reduced),inspectDancePose:(actor,time=0,reduced=false,walking=0)=>{const pose=danceMotion(actor,appearance(actor,0),profileIndex(actor,0),time,reduced,walking);return{style:pose[1],phase:pose[0],turn:cheerTurn(pose),hop:cheerHop(pose),bob:pose[1]?danceBob(pose):0,angles:pose[1]?[...Array(4)].map((_,i)=>danceAngles(pose[0],i>=2,i%2===0?1:-1,pose[1])):[]};},inspectSpeechAmount:(actor,time=0,reduced=false)=>speechAmount(actor,time,profileIndex(actor,0),reduced),inspectBanknoteTrail:createBanknoteTrail});
})(typeof window!=='undefined'?window:globalThis);
