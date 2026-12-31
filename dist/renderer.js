/* SchoolRenderer — offline, first-person forward renderer. No third-party assets. */
(function(global){'use strict';
 const near=.065,far=148,fov=.99, stride=12, TILE=12, clamp=(a,b,c)=>Math.min(c,Math.max(b,a));
 const QUALITY=Object.freeze({
  eco:Object.freeze({level:0,gpuScale:.72,cpuScale:.72,dpr:1.35,pixels:920000,w:730,h:475,min:.66,max:1.05,goal:23,foliageDist:17,npcDist:12}),
  balanced:Object.freeze({level:1,gpuScale:1,cpuScale:.91,dpr:1.8,pixels:2350000,w:1040,h:680,min:.58,max:1.16,goal:31,foliageDist:32,npcDist:22}),
  high:Object.freeze({level:2,gpuScale:1.08,cpuScale:1.05,dpr:2,pixels:3800000,w:1420,h:930,min:.74,max:1.08,goal:39,foliageDist:43,npcDist:32})
 });
 // School time is game time only. Daylight remains readable even at atypical hours.
 function dayProfile(min){const h=min/60,alt=clamp(Math.sin((clamp(h,5.75,18.75)-5.75)*Math.PI/13),.18,1),morning=clamp((11.5-h)/4.3,0,1),evening=clamp((h-14)/4.5,0,1),warm=Math.max(morning,evening),brightness=.89+.11*alt;return{min,alt,warm,tint:[brightness*(1+.052*warm),brightness*(1-.008*warm),brightness*(1-.070*warm)],low:[.84+.10*warm,.90-.015*warm,.935-.11*warm],top:[.40+.085*warm,.66-.02*warm,.85-.08*warm],poolReach:[1.22+1.5*(1-alt),1.08+.68*(1-alt)],poolStrength:.055+.066*alt,shift:clamp((h-12)/4,-1.25,1.25)*.43};}
 function preferences(){let quality='balanced',override=null,media=null,day=dayProfile(630),last=null;try{if(typeof global.matchMedia==='function')media=global.matchMedia('(prefers-reduced-motion: reduce)');}catch(e){}const timeLabel=()=>String(Math.floor(day.min/60)).padStart(2,'0')+':'+String(day.min%60).padStart(2,'0');return {getQuality:()=>quality,setQuality(name){if(typeof name==='string'&&Object.prototype.hasOwnProperty.call(QUALITY,name))quality=name;return quality;},profile:()=>QUALITY[quality],getReducedMotion:()=>override===null?!!(media&&media.matches):override,setReducedMotion(value){if(value===null||typeof value==='boolean')override=value;return this.getReducedMotion();},daylight:()=>day,getDaylight:timeLabel,setDaylight(value){if(value===last)return timeLabel();last=value;let min=NaN;if(value===null)min=630;else if(typeof value==='string'){let m=/^(\d{1,2}):(\d{2})$/.exec(value.trim());if(m&&Number(m[1])<24&&Number(m[2])<60)min=60*Number(m[1])+Number(m[2]);}else if(typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<24)min=Math.round(value*60);if(Number.isFinite(min)){min=clamp(min,0,1439);if(min!==day.min)day=dayProfile(min);}return timeLabel();}};}
 // Use only supplied fictional room footprints and modeled glass faces. Light pools are an aesthetic
 // approximation of filtered daylight, not geographic solar simulation or a measured real building.
 function windowSources(world){
  const out=[];
  for(const b of world.boxes||[]){
   const c=rgb(b.color),floor=objectFloor(b),localY=b.y-floorY(world,floor);
   // Upper façade decorative glazing belongs to the exterior display
   // geometry. Do not project its light into the ground-floor classroom.
   if(b.kind!=='window'||b.h<.75||localY<.3||localY>3.6||Math.max(b.w,b.d)<.75||Math.min(b.w,b.d)>.22||c[1]<.53||c[2]<.55||c[2]<c[0]*1.035)continue;
   const alongZ=b.d>b.w;let best=null,score=Infinity;
   for(const r of world.rooms||[]){
    if(objectFloor(r)!==floor)continue;
    if(!r.subject&&!/(bibliotek|czytelni|hala|sala|gym)/i.test(r.label||''))continue;
    if(![r.x,r.z,r.w,r.d].every(Number.isFinite))continue;
    const dx=Math.abs(b.x-r.x),dz=Math.abs(b.z-r.z),edge=alongZ?Math.abs(dx-r.w*.5):Math.abs(dz-r.d*.5),span=alongZ?dz-r.d*.5:dx-r.w*.5;
    if(edge<.6&&span<-.14&&edge<score){score=edge;best=r;}
   }
   if(!best)continue;const dir=alongZ?Math.sign(best.x-b.x):Math.sign(best.z-b.z);
   if(dir)out.push({x:b.x,z:b.z,nx:alongZ?dir:0,nz:alongZ?0:dir,w:Math.max(b.w,b.d)*.5,floor});
  }
  return out;
 }
 function lightPools(sources,day){return sources.map(s=>({x:s.x+s.nx*day.poolReach[0]+s.nz*day.shift,z:s.z+s.nz*day.poolReach[0]+s.nx*day.shift,rx:s.nx?day.poolReach[1]:s.w+.33,rz:s.nz?day.poolReach[1]:s.w+.33,floor:s.floor}));}
 function objectFloor(o){return o&&Number.isFinite(o.floor)?o.floor:0;}
 function floorAt(world,p){if(world.stair?.stacked&&Number.isInteger(p.floor))return p.floor;const zones=world.floorZones||[];if(!zones.length)return objectFloor(p);let best=0,dist=Infinity;for(let z of zones){const dx=Math.max(z.minX-p.x,0,p.x-z.maxX),dz=Math.max(z.minZ-p.z,0,p.z-z.maxZ),d=dx*dx+dz*dz;if(d===0)return z.id;if(d<dist){dist=d;best=z.id;}}return best;}
 // Incoming stacked worlds share physical XZ while retaining logical level IDs.
 function floorVisible(world,cam,objectLevel,level){const st=world.stair;if(!st)return objectLevel===level;if(st.stacked)return true;if(objectLevel===level)return true;return level===2||((objectLevel===2||objectLevel!==level)&&Math.abs(cam.z-st.z)<18&&cam.x>11&&cam.x<39);}
 function floorY(world,id){const z=(world.floorZones||[]).find(z=>z.id===id);return z?Number(z.y??z.baseY)||0:0;}
 function isTeacher(p){return !!p&&p.kind==='teacher';}
 function teacherKey(p){return String(p.teacherKey||p.id||p.staffName||'generic-kadra');}
 function teacherStyle(p){return p.appearance==='teacher-long-hair'?2:p.appearance==='teacher-bob'?1:0;}
 function legacyPersonScale(p,i){return isTeacher(p)?(teacherStyle(p)===0?1.035:1.0):/(Nauczyciel|Opiekun)/i.test(p.role||'')?1:1-.055*(1+i%3);}
 // Stable fictional appearance: the actor's public ID determines only a generic design, not a likeness.
 function appearance(p,i){return global.SchoolCharacterProfiles?.get(p,i)||null;}
 function personScale(p,i,a=appearance(p,i)){return a&&Number.isFinite(a.height)?clamp(a.height/1.76,.75,1.12):legacyPersonScale(p,i);}
 function profileIndex(p,i){const id=String(p.id??p.teacherKey??i);let h=2166136261;for(let j=0;j<id.length;j++)h=Math.imul(h^id.charCodeAt(j),16777619);return (h>>>0)%503;}
 // Snacks are generic props on the fictional character's existing hand rig.
 const SNACKS=Object.freeze(['chips','burger','fries']),snackProfiles=new WeakMap();
 function snackKind(p){if(!p)return null;
  let kind=p.snackKind;
  if(kind===undefined&&!Object.prototype.hasOwnProperty.call(p,'snackKind')&&p.snackDemo===true)kind='chips';
  if(typeof kind!=='string')return null;if(kind.startsWith('snack-'))kind=kind.slice(6);
  return SNACKS.includes(kind)?kind:null;
 }
 function profileForSnack(p,i,a=appearance(p,i)){
  const kind=snackKind(p);if(!a||!kind)return a;
  // A variant never mutates the canonical cached profile, or allocates on every
  // frame. Three variants per profile; WeakMap follows the profile cache lifetime.
  let variants=snackProfiles.get(a);if(!variants){variants=new Map();snackProfiles.set(a,variants);}
  if(!variants.has(kind))variants.set(kind,Object.freeze({...a,accessory:'snack-'+kind}));
  return variants.get(kind);
 }
 function characterKey(p,i,a){return a?'v13:'+a.id+(SNACKS.some(k=>a.accessory==='snack-'+k)?':'+a.accessory:''):(isTeacher(p)?'legacy-t:'+teacherStyle(p):'legacy-s:'+(i%4));}
 const smooth=(x)=>{const a=clamp(x,0,1);return a*a*(3-2*a);};
 function snackPose(p,a,time,index,amp,reduced){
  const kind=snackKind(p);if(!a||!kind)return null;
  const phase=Number.isFinite(p.snackTime)&&p.snackTime>=0?p.snackTime:(Number.isFinite(time)?Math.max(0,time):0)+(p.snackDemo?0:index*.71);
  const t=phase%4.2,idle=1-smooth(((Number.isFinite(amp)?clamp(amp,0,1):0)-.13)/.45);
  // Lift, hold at the mouth, lower, rest. When walking, the hand holds the
  // snack at waist level; with reduced motion it is a steady low hold.
  const lift=reduced?0:smooth((t-.35)/.90)*(1-smooth((t-1.95)/.85))*idle;
  const shoulderFit=clamp(Number(a.shoulderRatio)||1,.9,1.1),build=clamp(Number(a.build)||1,.84,a.special==='snacks'?1.62:1.38);
  const pivot=.179*build*shoulderFit*(a.special==='snacks'?.94:1),dx=.249*build*Math.sqrt(shoulderFit)-.035-pivot;
  // The hand starts beside the body. Rotating at the shoulder after elbow
  // flex brings all the snack types toward the mouth, without piercing the
  // chest or forcing the forearm across the face. The offset adapts to rig width.
  const inward=Math.asin(clamp((.143-pivot)/Math.hypot(dx,.209),-.86,.86))-Math.atan2(dx,.209);
  const twist=lift===0?0:clamp(inward,-1,0)*lift,swing=-.10-.95*lift,flex=-.75-1.15*lift;
  return {kind,lift,swing,flex,twist,pivot,ct:Math.cos(twist),st:Math.sin(twist)};
 }
 function turnSnack(p,n,s){
  const x=p[0]-s.pivot,z=p[2],nx=n[0],nz=n[2];
  p[0]=s.pivot+s.ct*x+s.st*z;p[2]=-s.st*x+s.ct*z;
  n[0]=s.ct*nx+s.st*nz;n[2]=-s.st*nx+s.ct*nz;
 }
 function motionState(old,p,now,reduced){const d=Math.hypot(old.x-p.x,old.z-p.z),dt=clamp((now-old.stamp)*.001,.001,.12);old.ph=Number.isFinite(p.walkPhase)?p.walkPhase:(old.ph+Math.min(.5,d)*6.8);old.a=reduced?0:Number.isFinite(p.walkBlend)?clamp(p.walkBlend,0,1):old.a+(clamp(d/dt/.86,0,1)-old.a)*Math.min(1,dt*11);old.x=p.x;old.z=p.z;old.stamp=now;return old;}
 const characterDetails=[.52,.83,1.34];
 function characterLOD(distance,quality,cpuMode=false){if(!Number.isFinite(distance))return 0;if(quality===0)return distance<2.8&&!cpuMode?1:0;const fine=cpuMode?2.45:4.7,mid=cpuMode?6.6:13;if(quality===2&&distance<fine)return 2;if(distance<mid)return 1;return 0;}
 function characterGrip(p,a){return a?(['book','clipboard','folder','bag'].includes(a.accessory)||SNACKS.some(k=>a.accessory==='snack-'+k)):isTeacher(p);}
 function actorExpression(time,index,amp,reduced,teacher,ph=0){if(reduced)return[0,0,teacher?1:0,0];const t=Number.isFinite(time)?time:0,period=4.8+(index%4)*.43,phase=((t+index*.91)%period+period)%period,blink=phase<.165?Math.sin(Math.PI*phase/.165):0,breath=.005*Math.sin(t*1.75+index*.77)*(1-clamp(amp,0,1));return[blink,breath,teacher?1:0,gaitBob(ph,amp)];}
 // Quiet synthetic idle head direction. No inference about the player's
 // attention, no random state, and fully disabled by reduced motion.
 function headPose(time,index,amp,reduced){
  if(reduced||![time,index,amp].every(Number.isFinite))return[0,0];
  const fade=(1-clamp(amp,0,1))**2;if(fade<=0)return[0,0];
  const phase=index*.38197;
  return[(.046*Math.sin(time*.49+phase)+.014*Math.sin(time*.91+phase*1.7))*fade,
          (.026*Math.sin(time*.64+phase*.73)+.009*Math.sin(time*.35+phase*2.1))*fade];
 }
 const HEAD_PIVOT=1.442,HEAD_START=1.414,HEAD_FULL=1.468;
 function headContext(pose){
  return{pose,cy:Math.cos(pose[0]),sy:Math.sin(pose[0]),cx:Math.cos(pose[1]),sx:Math.sin(pose[1])};
 }
 function applyHeadPose(p,n,kind,bone,head){
  if(bone!==0||kind<22||kind>26||p[1]<=HEAD_START||(!head.pose[0]&&!head.pose[1]))return;
  let w=clamp((p[1]-HEAD_START)/(HEAD_FULL-HEAD_START),0,1);w=w*w*(3-2*w);
  const cX=w===1?head.cx:Math.cos(head.pose[1]*w),sX=w===1?head.sx:Math.sin(head.pose[1]*w),
        cY=w===1?head.cy:Math.cos(head.pose[0]*w),sY=w===1?head.sy:Math.sin(head.pose[0]*w);
  let y=p[1]-HEAD_PIVOT,z=p[2];
  p[1]=HEAD_PIVOT+cX*y-sX*z;p[2]=sX*y+cX*z;
  const x=p[0];z=p[2];p[0]=cY*x+sY*z;p[2]=-sY*x+cY*z;
  y=n[1];z=n[2];n[1]=cX*y-sX*z;n[2]=sX*y+cX*z;
  const nx=n[0];z=n[2];n[0]=cY*nx+sY*z;n[2]=-sY*nx+cY*z;
 }
 // Return the native trio rig's single shared GPU/CPU bite amount. The
 // optional single-food grip and the studio's explicit off state take priority.
 function nativeBite(p,profile,time,reduced){
  if(profile?.accessory!=='snacks'||profile.special!=='snacks')return 0;
  if(p.nativeSnackDemo===false)return .24;
  if(reduced)return .24;
  const t=p.nativeSnackDemo===true&&Number.isFinite(p.snackTime)?p.snackTime:Number.isFinite(time)?time:0;
  const phase=((t%4.6)+4.6)%4.6/4.6;
  return .12+.88*Math.pow(Math.sin(Math.PI*phase),4);
 }
 function gaitRotations(ph,amp,teacher,snack=null,bite=0){const a=[];for(let b=0;b<5;b++){if(!b){a.push([1,0,0,1,0,0]);continue;}const arm=b>=3,side=b===1||b===3?1:-1,phase=ph+(side<0?Math.PI:0),grip=teacher&&b===4?.54:1,swing=Math.sin(phase)*(arm?-.34:.44)*amp*grip,flex=arm?(-.10-.16*Math.max(0,Math.sin(phase+.55)))*amp*grip:.62*Math.max(0,Math.sin(phase+.50))*amp; const sw=b===4&&snack?snack.swing:bite&&arm?(b===4?-.30-.52*bite:-.45):swing,fl=b===4&&snack?snack.flex:bite&&arm?(b===4?-.55-1.32*bite:-.42):flex;a.push([Math.cos(sw),Math.sin(sw),arm?1.37:.82,Math.cos(fl),Math.sin(fl),arm?1.115:.49]);}return a;}
 function gaitBob(ph,amp){if(amp<.0001)return 0;const rot=gaitRotations(ph,amp,false);let lowest=Infinity;for(let b=1;b<=2;b++){const r=rot[b];for(let z0 of [-.100,.188]){const dy=.012-r[5],y=r[5]+r[3]*dy-r[4]*z0,z=r[4]*dy+r[3]*z0;lowest=Math.min(lowest,r[2]+r[0]*(y-r[2])-r[1]*z);}}return clamp(.014+.002*amp*(1-Math.cos(2*ph))-lowest,-.16,.11);}
 // Decorative fictional game paper. No denomination, currency symbol, real
 // banknote design, value, pickup, inventory, physics body or persistence.
 function cashClock(p,time,index){
  if(p?.fictionalCash!==true||(p.galleryPreview===true&&p.cashDemo!==true))return null;
  const period=p.galleryPreview===true?4.8:13.6,elapsed=Number.isFinite(p.cashTime)&&p.cashTime>=0?p.cashTime:(Number.isFinite(time)?Math.max(0,time):0)+(p.galleryPreview===true?0:index*.71);
  return {cycle:Math.floor(elapsed/period),phase:elapsed%period};
 }
 function cashOrigin(p,a,y,index){
  return {x:p.x,z:p.z,floor:objectFloor(p),y:Number.isFinite(p.y)?p.y:y,yaw:Number.isFinite(p.yaw)?p.yaw:0,scale:personScale(p,index,a),width:clamp(Number(a?.build)||1,.84,1.38)};
 }
 function paperPlane(o,t,i){
  const remaining=.80*o.scale-(.35+.045*i)*t-(.28+.025*i)*t*t;
  if(remaining<=.012||t<0)return null;
  const shrink=smooth((remaining-.012)/.085),size=o.scale*shrink,swirl=Math.sin(t*7.7+i*1.72)-Math.sin(i*1.72);
  // Start immediately beside the side pocket; once released, follow a small
  // free flutter from the captured world-space origin, not the walking actor.
  const lx=.206*o.width*o.scale+(.22+.055*i)*t+.019*swirl, lz=.082*o.scale+(.07-.055*i)*t+.035*swirl;
  const cs=Math.cos(o.yaw),ss=Math.sin(o.yaw),center=[o.x+cs*lx+ss*lz,o.y+remaining,o.z+cs*lz-ss*lx];
  const yaw=o.yaw+.42*Math.sin(t*5.2+i*.9),pitch=.26+.74*Math.sin(t*8.2+i*.8),roll=.19*Math.sin(i+3*t)+.64*Math.sin(t*6.8+i*1.4);
  const c=Math.cos(yaw),s=Math.sin(yaw),right=[c,0,-s],vertical=[s*Math.sin(pitch),Math.cos(pitch),c*Math.sin(pitch)],cr=Math.cos(roll),sr=Math.sin(roll);
  const u=right.map((n,j)=>(cr*n+sr*vertical[j])*.124*size),v=vertical.map((n,j)=>(cr*n-sr*right[j])*.066*size);
  let normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...normal)||1;normal=normal.map(n=>n/length);
  return {center,u,v,normal,age:t,floor:o.floor};
 }
 function collectPaper(world,cam,people,time,reduced,cache){
  if(reduced){cache.clear();return [];}
  const choices=[];
  for(let i=0;i<people.length;i++){
   const p=people[i];if(!p||![p.x,p.z].every(Number.isFinite))continue;
   if(p.id==='student-bolek'&&(p.galleryPreview!==true||p.cashTrailDemo===true||p.cashDemo===undefined))continue;
   const stamp=cashClock(p,time,profileIndex(p,i));if(!stamp||stamp.phase<.25||stamp.phase>2.25)continue;
   const distance=Math.hypot(p.x-cam.x,p.z-cam.z);if(distance>14||!visible({x:p.x,z:p.z,r:1.75},cam,1.5))continue;
   choices.push({p,i,stamp,distance});
  }
  choices.sort((a,b)=>a.distance-b.distance);const notes=[],keep=new Set();
  for(const {p,i,stamp} of choices.slice(0,4)){
   const id=p.id||i;keep.add(id);let state=cache.get(id);
   if(!state||state.cycle!==stamp.cycle||stamp.phase<state.phase){state={cycle:stamp.cycle,phase:stamp.phase,origins:[null,null,null]};cache.set(id,state);}
   state.phase=stamp.phase;const a=appearance(p,i),base=floorY(world,floorAt(world,p));
   for(let j=0;j<3;j++){
    const age=stamp.phase-.25-j*.15;if(age<0||age>1.8)continue;
    if(!state.origins[j])state.origins[j]=cashOrigin(p,a,base,i);
    const note=paperPlane(state.origins[j],age,j);if(note)notes.push(note);
   }
  }
  for(const id of cache.keys())if(!keep.has(id))cache.delete(id);
  return notes;
 }
 // One bounded, renderer-local trail. A released note captures world position
 // once, so it remains on the floor when its source moves or turns. No save,
 // network, inventory, pickup, or real money state is involved.
 function createBanknoteTrail(){
  const interval=.72,fall=1.05,stay=3.0,vanish=.65,max=8;
  let pieces=[],next=0,last=-Infinity,serial=0;
  function clear(){pieces=[];next=0;last=-Infinity;serial=0;}
  function update(people,time,reduced,defaultY=0){
   const t=Number.isFinite(time)?time:0,p=people.find(n=>n?.id==='student-bolek'&&Number.isFinite(n.x)&&Number.isFinite(n.z));
   if(reduced||!p){clear();return [];}
   if(t<last){clear();}
   last=t;pieces=pieces.filter(n=>t-n.birth<fall+stay+vanish);
   if(t>=next){
    const scale=personScale(p,0),yaw=Number.isFinite(p.yaw)?p.yaw:0,cy=Math.cos(yaw),sy=Math.sin(yaw);
    const floor=Number.isFinite(p.y)?p.y:Number.isFinite(defaultY)?defaultY:0;
    const k=serial++%7,ox=.105*scale,oz=.19*scale,driftX=.25+(k%3)*.07,driftZ=.14+(k%2)*.08;
    pieces.push({birth:t,id:k,x:p.x+cy*ox+sy*oz,z:p.z+cy*oz-sy*ox,y:floor+.95*scale,ground:floor+.012+k*.0006,
     floor:Number.isInteger(p.floor)?p.floor:0,yaw:yaw+k*.41,dx:cy*driftX+sy*driftZ,dz:cy*driftZ-sy*driftX});
    if(pieces.length>max)pieces.shift();next=t+interval;
   }
   return pieces.map(n=>{
    const age=t-n.birth,u=clamp(age/fall,0,1),settle=smooth(u),flat=u>=1;
    const flutter=flat?0:Math.sin(u*6*Math.PI+n.id)*.055*Math.sin(u*Math.PI);
    return {id:n.id,birth:n.birth,floor:n.floor,x:n.x+n.dx*settle+flutter,z:n.z+n.dz*settle,
     y:flat?n.ground:n.ground+(n.y-n.ground)*(1-Math.pow(u,1.35)),
     yaw:n.yaw+settle*.9,pitch:Math.PI*.5*settle,roll:flat?0:Math.sin(u*7.7+n.id)*.38*Math.sin(u*Math.PI),
     size:1-smooth((age-fall-stay)/vanish),landed:flat};
   });
  }
  return {update,clear};
 }
 // The studio's staggered pocket demo and a walking pupil's floor trail
 // use distinct clocks but share the same world-space, double-sided artwork.
 function trailPlane(n){
  const cp=Math.cos(n.pitch),sp=Math.sin(n.pitch),cr=Math.cos(n.roll),sr=Math.sin(n.roll),
        cy=Math.cos(n.yaw),sy=Math.sin(n.yaw),w=.134*n.size,h=.071*n.size;
  return {center:[n.x,n.y,n.z],floor:n.floor,u:[w*(cy*cr+sy*sp*sr),w*cp*sr,w*(cy*sp*sr-sy*cr)],
   v:[h*(sy*sp*cr-cy*sr),h*cp*cr,h*(cy*sp*cr+sy*sr)],normal:[sy*cp,-sp,cy*cp]};
 }
 function scenePaper(world,cam,people,allActors,time,reduced,cache,trail){
  const notes=collectPaper(world,cam,people,time,reduced,cache);
  // A copy in the gallery may explicitly opt into the ordinary floor trail.
  // An explicit false gallery paper toggle must never animate automatically.
  const source=allActors.find(p=>p?.id==='student-bolek'&&p.fictionalCash===true&&
     (p.galleryPreview!==true||p.cashDemo===undefined||p.cashTrailDemo===true));
  const clock=source?.cashTrailDemo===true&&Number.isFinite(source.cashTime)?source.cashTime:time;
  const floor=floorAt(world,cam),base=source?floorY(world,floorAt(world,source)):0;
  for(const n of trail.update(source?[source]:[],clock,reduced,base)){
   if(floorVisible(world,cam,n.floor,floor)&&Math.hypot(n.x-cam.x,n.z-cam.z)<22)notes.push(trailPlane(n));
  }
  return notes;
 }
 function paperQuads(note,cam,emit){
  const {center,u,v}=note;let normal=note.normal;
  if(normal[0]*(cam.x-center[0])+normal[1]*(cam.y-center[1])+normal[2]*(cam.z-center[2])<0)normal=normal.map(n=>-n);
  const pt=(x,y)=>center.map((c,j)=>c+x*u[j]+y*v[j]);
  for(const [x0,y0,x1,y1,col] of PAPER_TILES)emit([pt(x0,y0),pt(x1,y0),pt(x1,y1),pt(x0,y1)],normal,col);
 }
 function staffBadges(world){const out=[{key:'generic-kadra',name:'Kadra szkolna'}],seen=new Set(['generic-kadra']);for(let p of world.npcs||[]){if(typeof p.staffName!=='string')continue;let key=teacherKey(p),name=p.staffName.trim().slice(0,90);if(name&&!seen.has(key)){seen.add(key);out.push({key,name});}}return out;}
 function paintStaffBadge(ct,x,y,w,h,name){ct.fillStyle='#25384a';ct.fillRect(x,y,w,h);ct.fillStyle='#d6c984';let edge=Math.max(2,Math.round(h*.045));ct.fillRect(x,y,w,edge);ct.fillRect(x,y+h-edge,w,edge);ct.fillRect(x,y,edge,h);ct.fillRect(x+w-edge,y,edge,h);ct.textAlign='center';ct.textBaseline='middle';let font=Math.floor(h*.38);ct.font='bold '+font+'px system-ui, sans-serif';font=Math.floor(Math.min(font,font*(w-20)/Math.max(1,ct.measureText(name).width)));ct.font='bold '+Math.max(10,font)+'px system-ui, sans-serif';ct.fillStyle='#f9fbfa';ct.fillText(name,x+w/2,y+h*.34,w-17);ct.font='600 '+Math.max(10,Math.round(h*.21))+'px system-ui, sans-serif';ct.fillStyle='#dfd1a2';ct.fillText('KADRA • AWATAR',x+w/2,y+h*.76,w-18);}
 function markerCandidates(people,cam,baseY){const sy=Math.sin(cam.yaw),cy=Math.cos(cam.yaw);let out=[];for(let p of people){if(p.galleryPreview===true||!(isTeacher(p)||p.kind==='adult'&&p.staffName)||!Number.isFinite(p.x)||!Number.isFinite(p.z))continue;let dx=p.x-cam.x,dz=p.z-cam.z,d=Math.hypot(dx,dz);if(d<.58||d>5.6||dx*sy+dz*cy<.2)continue;const nx=-dx/d,nz=-dz/d,w=clamp(.205*d,.12,1.02),h=w*.275,rx=-nz*w/2,rz=nx*w/2,py=(Number.isFinite(p.y)?p.y:baseY)+1.88*personScale(p,profileIndex(p,0))+.16,x=p.x+nx*.035,z=p.z+nz*.035;out.push({d,p,quad:[[x-rx,py-h/2,z-rz,0,1],[x+rx,py-h/2,z+rz,1,1],[x+rx,py+h/2,z+rz,1,0],[x-rx,py+h/2,z-rz,0,0]]});}return out.sort((a,b)=>a.d-b.d).slice(0,3);}
 function markerBitmap(){const w=176,h=48,data=new Uint32Array(w*h),bg=0xff4a3825,edge=0xff84c9d6,ink=0xfffaf9f5;data.fill(bg);function rectangle(x,y,W,H,col){for(let j=y;j<y+H;j++)data.fill(col,j*w+x,j*w+x+W);}rectangle(0,0,w,2,edge);rectangle(0,h-2,w,2,edge);rectangle(0,0,2,h,edge);rectangle(w-2,0,2,h,edge);const glyphs={K:['10001','10010','10100','11000','10100','10010','10001'],A:['01110','10001','10001','11111','10001','10001','10001'],D:['11110','10001','10001','10001','10001','10001','11110'],R:['11110','10001','10001','11110','10100','10010','10001']};for(let k=0;k<5;k++){const a=glyphs['KADRA'[k]];for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(a[j][i]==='1')rectangle(20+k*28+i*4,10+j*4,4,4,ink);}return {w,h,data};}
 const materials={floor:1,wall:2,window:3,furniture:4,door:5,board:6,light:7,roof:8,plant:9,sign:10};
 const hashColor=new Map();function rgb(s){if(hashColor.has(s))return hashColor.get(s);let t=String(s||'#aab3af').replace('#','');if(t.length===3)t=t.replace(/./g,c=>c+c);const n=parseInt(t,16);const a=[(n>>>16&255)/255,(n>>>8&255)/255,(n&255)/255];hashColor.set(s,a);return a;}
 const PAPER_TILES=[
  [-.5,-.5,.5,-.39,'#377c61'],[-.5,.39,.5,.5,'#377c61'],[-.5,-.39,-.40,.39,'#377c61'],[.40,-.39,.5,.39,'#377c61'],
  [-.40,-.39,-.09,-.08,'#e5e8b6'],[-.40,-.08,-.09,.08,'#89b58b'],[-.40,.08,-.09,.39,'#e5e8b6'],
  [-.09,-.39,.09,-.18,'#398b6e'],[-.09,-.18,.09,.18,'#c7dca4'],[-.09,.18,.09,.39,'#398b6e'],
  [.09,-.39,.40,-.08,'#e5e8b6'],[.09,-.08,.40,.08,'#89b58b'],[.09,.08,.40,.39,'#e5e8b6']
 ].map(([x0,y0,x1,y1,color])=>[x0,y0,x1,y1,rgb(color)]);
 const faces=[[[1,0,0],[1,3,7,5]],[[-1,0,0],[4,6,2,0]],[[0,1,0],[2,6,7,3]],[[0,-1,0],[4,0,1,5]],[[0,0,1],[5,7,6,4]],[[0,0,-1],[0,2,3,1]]],tri=[0,1,2,0,2,3];
 function turnBox(v,b){let [x,y,z]=v;const rz=Number(b.rotZ)||0,rx=Number(b.rotX)||0;if(rz){const c=Math.cos(rz),s=Math.sin(rz);[x,y]=[c*x-s*y,s*x+c*y];}if(rx){const c=Math.cos(rx),s=Math.sin(rx);[y,z]=[c*y-s*z,s*y+c*z];}return[x,y,z];}
 function points(b){return Array.from({length:8},(_,i)=>{const [x,y,z]=turnBox([((i&1)?.5:-.5)*b.w,((i&2)?.5:-.5)*b.h,((i&4)?.5:-.5)*b.d],b);return[b.x+x,b.y+y,b.z+z];});}
 function put(a,p,n,c,m,h,bone){a.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],m,h,bone||0);}
 function foliage(a,b,c,detail=1){const N=detail<1?8:detail>1?20:14,M=detail<1?5:detail>1?11:8,rings=[];const seed=Math.sin(b.x*13.4+b.z*10.6)*121.25;for(let j=0;j<=M;j++){let v=Math.PI*j/M,ring=[];for(let i=0;i<N;i++){const u=Math.PI*2*i/N+(j%2)*.07;let nx=Math.sin(v)*Math.cos(u),ny=Math.cos(v),nz=Math.sin(v)*Math.sin(u),pert=1+.082*Math.sin(u*3+.4+j+seed)*Math.sin(v)+.032*Math.sin(u*7+seed);let p=[b.x+b.w*.51*nx*pert,b.y+b.h*.55*ny*pert,b.z+b.d*.51*nz*pert];ring.push({p,n:[nx,ny,nz],t:.50+.5*ny,col:c.map(v=>clamp(v*(.96+.06*Math.sin(u*3+v*2+seed)),0,1))});}rings.push(ring);}for(let j=1;j<=M;j++)for(let i=0;i<N;i++){let ni=(i+1)%N,q=[rings[j][i],rings[j][ni],rings[j-1][ni],rings[j-1][i]];for(let k of tri){let v=q[k];put(a,v.p,v.n,v.col,9,v.t,0);}}}
 function isFoliage(b,c=rgb(b.color)){return b.kind==='plant'&&b.y>.62&&c[1]>c[0]*1.07&&c[1]>c[2]*1.08;}
 // The optional art module emits local triangles in the same canonical stream;
 // geometry, lighting, index buffers and the CPU fallback share that contract.
 // Invalid or unavailable authored shapes keep the original visual box.
 function shapeData(a,b,detail=1,c=rgb(b.color)){
  if(!b.shape||!global.SchoolArtAssets?.emitShape)return false;
  const start=a.length,m=materials[b.kind]||0;
  const emitted=global.SchoolArtAssets.emitShape(b,detail,(pos,n,ao)=>{
   const p=turnBox(pos,b),normal=turnBox(n,b);
   put(a,[b.x+p[0],b.y+p[1],b.z+p[2]],normal,c,m,ao,0);
  });
  if(!emitted)a.length=start;return emitted;
 }
 function boxData(a,b,detail=1){const c=rgb(b.color),m=materials[b.kind]||0;if(isFoliage(b,c)){foliage(a,b,c,detail);return;}if(shapeData(a,b,detail,c))return;const p=points(b);for(const [n,face] of faces)for(const i of tri){let k=face[i];put(a,p[k],turnBox(n,b),c,m,(k&2)?1:0,0);}}
 // The draw geometry rotates Z, then X. Project its three half-axes onto
 // world axes for the exact box AABB (eight corners without eight allocations).
 function worldHalfExtents(b){
  const x=b.w*.5,y=b.h*.5,z=b.d*.5;
  if(isFoliage(b))return [x*1.14,y*1.23,z*1.14]; // procedural canopy expansion
  if(!b.rotZ&&!b.rotX)return [x,y,z];
  const cz=Math.abs(Math.cos(b.rotZ||0)),sz=Math.abs(Math.sin(b.rotZ||0)),
        cx=Math.abs(Math.cos(b.rotX||0)),sx=Math.abs(Math.sin(b.rotX||0)),vertical=sz*x+cz*y;
  return [cz*x+sz*y,cx*vertical+sx*z,sx*vertical+cx*z];
 }
 function groupWorld(boxes){
  const map=new Map();
  for(const b of boxes){
   if(![b.x,b.y,b.z,b.w,b.h,b.d].every(Number.isFinite)||b.w<=0||b.h<=0||b.d<=0)continue;
   const key=objectFloor(b)+'/'+Math.floor(b.x/TILE)+'/'+Math.floor(b.z/TILE);
   let g=map.get(key);
   if(!g){g={boxes:[],floor:objectFloor(b),minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity,minY:Infinity,maxY:-Infinity};map.set(key,g);}
   g.boxes.push(b);const [x,y,z]=worldHalfExtents(b);
   g.minX=Math.min(g.minX,b.x-x);g.maxX=Math.max(g.maxX,b.x+x);
   g.minY=Math.min(g.minY,b.y-y);g.maxY=Math.max(g.maxY,b.y+y);
   g.minZ=Math.min(g.minZ,b.z-z);g.maxZ=Math.max(g.maxZ,b.z+z);
  }
 return Array.from(map.values(),g=>{g.x=(g.maxX+g.minX)/2;g.z=(g.maxZ+g.minZ)/2;g.r=Math.hypot(g.maxX-g.minX,g.maxZ-g.minZ)/2;return g;});}
 // A compact, floor-local contact field grounds walls, desks and chair legs.
 // This is baked from scene geometry once, not a screen-space filter over text
 // or people. It complements (does not multiply repeatedly with) sun shadows.
 function floorContacts(groups,id,baseY,limit){
  const rows=groups.filter(g=>g.floor===id),bounds=[Infinity,Infinity,-Infinity,-Infinity];
  for(const g of rows){bounds[0]=Math.min(bounds[0],g.minX);bounds[1]=Math.min(bounds[1],g.minZ);bounds[2]=Math.max(bounds[2],g.maxX);bounds[3]=Math.max(bounds[3],g.maxZ);}
  if(!rows.length)return {w:1,h:1,rect:[0,0,1,1],data:new Uint8Array([255])};
  const x0=bounds[0]-1,z0=bounds[1]-1,width=bounds[2]+1-x0,height=bounds[3]+1-z0;
  const density=Math.min(11,limit/Math.max(width,height)),w=clamp(Math.ceil(width*density),1,limit),h=clamp(Math.ceil(height*density),1,limit);
  const sx=w/width,sz=h/height,data=new Uint8Array(w*h).fill(255);
  for(const g of rows)for(const b of g.boxes){
   if(!['wall','door','furniture','plant'].includes(b.kind))continue;
   const [hx,hy,hz]=worldHalfExtents(b),bottom=b.y-hy-baseY;
   if(bottom>1.24||b.y+hy-baseY<.04||hx+hz<.035)continue;
   const standing=b.kind==='wall'||b.kind==='door';
   const radius=standing?.46:.26+clamp(bottom,0,1)*.18,
         strength=standing?.19:bottom<.25?.22:bottom<.78?.12:.07;
   const xmin=clamp(Math.floor((b.x-hx-radius-x0)*sx),0,w-1),xmax=clamp(Math.ceil((b.x+hx+radius-x0)*sx),0,w-1),
         zmin=clamp(Math.floor((b.z-hz-radius-z0)*sz),0,h-1),zmax=clamp(Math.ceil((b.z+hz+radius-z0)*sz),0,h-1);
   for(let z=zmin;z<=zmax;z++){const dz=Math.max(0,Math.abs(z0+(z+.5)/sz-b.z)-hz);
    for(let x=xmin;x<=xmax;x++){const dx=Math.max(0,Math.abs(x0+(x+.5)/sx-b.x)-hx);
     const f=Math.max(0,1-(dx*dx+dz*dz)/(radius*radius)),i=z*w+x;
     data[i]=Math.max(187,data[i]-Math.round(255*strength*f*f));
    }
   }
  }
  return {w,h,rect:[x0,z0,1/width,1/height],data};
 }
 // Exact GPU triangle packing. Identity includes every attribute, including
 // normal, color, material, AO and bone. The GPU already rounds the source
 // Float64 values to Float32, so compare those bits (not quantized positions).
 // Keep triangle order and split only at triangle boundaries to guarantee
 // Uint16 element indices on both WebGL versions without an extension.
 function indexTriangleData(values){
  if(values.length%(stride*3))throw Error('Incomplete triangle geometry');
  const data=Float32Array.from(values),bits=new Uint32Array(data.buffer),vertexCount=data.length/stride,
        CAP=65536,parts=[];
  let pos=0;
  while(pos<vertexCount){
   const first=pos,maxN=Math.min(vertexCount-pos,CAP);
   let hashSize=1;while(hashSize<2*maxN)hashSize<<=1;
   const table=new Int32Array(hashSize).fill(-1),unique=new Float32Array(maxN*stride),
         uBits=new Uint32Array(unique.buffer),indices=new Uint16Array(Math.min(vertexCount-pos,3*CAP));
   const mask=hashSize-1;let used=0,ii=0;
   // Hash then compare all twelve bits, so collisions cannot merge attributes.
   function insert(offset){
    let h=2166136261;
    for(let j=0;j<stride;j++)h=Math.imul(h^bits[offset+j],16777619);
    h=Math.imul(h^(h>>>16),0x85ebca6b);let k=(h^(h>>>13))&mask;
    outer:for(;;){
     const id=table[k];
     if(id<0){
      const id=used++;table[k]=id;
      for(let j=0;j<stride;j++)uBits[id*stride+j]=bits[offset+j];
      return id;
     }
     for(let j=0;j<stride;j++)if(uBits[id*stride+j]!==bits[offset+j]){k=(k+1)&mask;continue outer;}
     return id;
    }
   }
   for(;pos<vertexCount;pos+=3){
    // Leave room for a triangle's worst case of three new vertices; cap
    // both index count and hash storage even for many repeated triangles.
    if(used+3>CAP||ii+3>indices.length)break;
    for(let j=0;j<3;j++)indices[ii++]=insert((pos+j)*stride);
   }
   parts.push({first,count:ii,vertices:unique.slice(0,used*stride),indices:indices.slice(0,ii)});
  }
  return parts;
 }
 // The pure room probe is shared by the GPU atlas and the software
 // renderer; if absent (e.g. isolated legacy mesh tests), retain old light.
 function createSceneLighting(world,windows){
  return global.SchoolRoomLighting?.create({rooms:world.rooms||[],boxes:world.boxes||[],windows,floorY:id=>floorY(world,id),color:rgb});
 }
 function signData(world){if(world.signs&&world.signs.length)return world.signs.filter(s=>s&&s.text&&Number.isFinite(s.x));let s=[];for(const b of world.boxes||[]){if(!b.text||!(b.kind==='sign'||b.kind==='board'))continue;const nz=b.w>=b.d;for(const t of [-1,1])s.push({x:b.x+(nz?0:t*(b.w/2+.011)),y:b.y,z:b.z+(nz?t*(b.d/2+.011):0),normal:{x:nz?0:t,z:nz?t:0},text:b.text,bg:b.color,width:nz?b.w:b.d,height:b.h,color:'#ffffff',floor:objectFloor(b)});}return s;}
 function visible(g,c,asp){const dx=g.x-c.x,dz=g.z-c.z,sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),ahead=dx*sy+dz*cy,side=Math.abs(dx*cy-dz*sy);if(Math.hypot(dx,dz)>far+g.r)return false;const tan=Math.tan(fov/2)*asp;if(Math.abs(c.pitch||0)>.55)return true;return ahead>=-g.r-2.5&&side<=Math.max(1,ahead)*tan*1.22+g.r*(1+tan)+3;}
 function mkGL(gl,version,vs,fs){const prefix=version===2?'#version 300 es\n':'';const adapt=(src,frag)=>{if(version!==2)return src;let s=src.replace(/attribute /g,'in ').replace(/varying /g,frag?'in ':'out ').replace(/texture2D\(/g,'texture(');if(frag)s=s.replace('void main()', 'out vec4 outColor;\nvoid main()').replace(/gl_FragColor/g,'outColor');return s;};const shaders=[];let p=null;try{for(const [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(kind);shaders.push(sh);gl.shaderSource(sh,prefix+adapt(src,kind===gl.FRAGMENT_SHADER));gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)||'shader compile');}p=gl.createProgram();for(const s of shaders)gl.attachShader(p,s);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'shader link');return p;}catch(e){if(p)gl.deleteProgram(p);throw e;}finally{shaders.forEach(s=>gl.deleteShader(s));}}
 const cv=`uniform vec3 uEye;uniform vec4 uAngles;uniform vec2 uLens;
 vec4 projectP(vec3 p){vec3 d=p-uEye;float h=d.x*uAngles.x+d.z*uAngles.y; float z=h*uAngles.w+d.y*uAngles.z;float y=d.y*uAngles.w-h*uAngles.z;return vec4((d.x*uAngles.y-d.z*uAngles.x)*uLens.x,y*uLens.y,1.000879*z-.130057,z);}`;
 const verts=`precision highp float;attribute vec3 aPos,aNormal,aColor;attribute float aKind,aAO,aBone;uniform vec4 uPerson;uniform vec3 uMotion;uniform vec3 uCoat;uniform float uPersonScale;uniform vec4 uExpression,uSnack;uniform vec2 uHeadPose;uniform float uBite;varying vec3 vPos,vNormal,vColor,vLocal;varying float vKind,vAO;${cv}
 void main(){vec3 p=aPos,n=aNormal,col=aColor;if(uPerson.w>0.5){float ph=uMotion.y,amp=uMotion.z;float arm=step(2.5,aBone);if(aKind>21.5&&aKind<22.5){p.y=1.61+(p.y-1.61)*(1.-.91*uExpression.x);}if(aKind>22.5&&aKind<23.5){p.y+=.003*uExpression.x;}if(aBone>0.5){float side=(aBone<1.5||(aBone>2.5&&aBone<3.5))?1.:-1.;float phase=ph+(side<0.?3.14159265:0.);float grip=(arm>.5&&aBone>3.5&&uExpression.z>.5)?.54:1.;float a=sin(phase)*mix(.44,-.34,arm)*amp*grip;float pivot=mix(.82,1.37,arm);float joint=mix(.49,1.115,arm);float flex=mix(.62*max(0.,sin(phase+.50)),(-.10-.16*max(0.,sin(phase+.55)))*grip,arm)*amp;bool snack=aBone>3.5&&uSnack.w>0.;if(snack){a=uSnack.x;flex=uSnack.y;}else if(uBite>0.&&arm>.5){if(aBone>3.5){a=-.30-.52*uBite;flex=-.55-1.32*uBite;p.x-=.35*uBite*smoothstep(.10,.50,1.37-p.y);}else{a=-.45;flex=-.42;}}float t=clamp((joint+.055-p.y)/.11,0.,1.);t=t*t*(3.-2.*t);float bc=mix(1.,cos(flex),t),bs=sin(flex)*t;float q=p.y-joint;float yz=bc*q-bs*p.z;p.z=bs*q+bc*p.z;p.y=joint+yz;n.yz=vec2(bc*n.y-bs*n.z,bs*n.y+bc*n.z);float ca=cos(a),sa=sin(a),dy=p.y-pivot;float y=ca*dy-sa*p.z;float z=sa*dy+ca*p.z;p.y=pivot+y;p.z=z;n.yz=vec2(ca*n.y-sa*n.z,sa*n.y+ca*n.z);if(snack){float ct=cos(uSnack.z),st=sin(uSnack.z),dx=p.x-uSnack.w;p.xz=vec2(uSnack.w+ct*dx+st*p.z,-st*dx+ct*p.z);n.xz=vec2(ct*n.x+st*n.z,-st*n.x+ct*n.z);}}if(aBone<.5&&aKind>21.5&&aKind<26.5&&p.y>${HEAD_START}&&(abs(uHeadPose.x)+abs(uHeadPose.y)>0.)){
 float h=smoothstep(${HEAD_START},${HEAD_FULL},p.y),xp=uHeadPose.y*h,yp=uHeadPose.x*h;
 float cx=cos(xp),sx=sin(xp),cy=cos(yp),sy=sin(yp),dy=p.y-${HEAD_PIVOT};
 p.yz=vec2(${HEAD_PIVOT}+cx*dy-sx*p.z,sx*dy+cx*p.z);
 n.yz=vec2(cx*n.y-sx*n.z,sx*n.y+cx*n.z);
 p.xz=vec2(cy*p.x+sy*p.z,-sy*p.x+cy*p.z);
 n.xz=vec2(cy*n.x+sy*n.z,-sy*n.x+cy*n.z);
 }float s=sin(uMotion.x),c=cos(uMotion.x);p.xz=vec2(c*p.x+s*p.z,-s*p.x+c*p.z);n.xz=vec2(c*n.x+s*n.z,-s*n.x+c*n.z);p.y+=uExpression.w+uExpression.y*smoothstep(.62,1.35,p.y);p*=max(.25,uPersonScale);p+=uPerson.xyz;if(aKind>19.5&&aKind<20.5)col*=uCoat;if(aKind>20.5&&aKind<21.5)col*=mix(vec3(1.),uCoat.bgr,.22);}vPos=p;vNormal=n;vColor=col;vLocal=aPos;vKind=aKind;vAO=aAO;gl_Position=projectP(p);}`;
 const frag=`precision highp float;varying vec3 vPos,vNormal,vColor,vLocal;varying float vKind,vAO;uniform vec3 uEye;uniform sampler2D uShadow,uContacts;uniform vec4 uShadowRect,uContactRect;uniform vec3 uHorizon;uniform float uBaseY,uPixelCone;uniform vec2 uRoomDay;uniform float uRoomLighting;uniform float uShadowOn,uQuality,uShadowStep;uniform vec2 uFeet[8];uniform vec4 uDaylight;uniform vec4 uPools[8];uniform float uPoolStrength;uniform vec4 uPerson;
 float hash(vec2 p){return fract(sin(dot(mod(p,1000.),vec2(127.1,311.7)))*43758.54);}// Estimate a pixel footprint without requiring derivatives on old WebGL1.
 float lineMask(float x,float footprint){
  float w=.01,aa=max(.002,.5*footprint),edge=abs(fract(x+.5)-.5);
  return (1.-smoothstep(max(0.,w-aa),w+aa,edge))*min(1.,w/aa)*(1.-smoothstep(.15,.55,footprint));
 }float shDepth(vec2 uv){vec4 c=texture2D(uShadow,uv);return c.r+c.g/255.;}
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
   power=16.;weight=.030;rim=.034;
   float tangent=abs(H.y-n.y*dot(n,H)),ribbon=1.-smoothstep(.12,.77,tangent);
   result+=vec3(.064,.053,.043)*ribbon*ribbon*nh*nh*key;
   if(nearGrain>.001){float locks=sin(vLocal.x*205.+vLocal.z*120.+2.*sin(vLocal.y*25.));result*=1.+.022*nearGrain*locks;}
  }else if(k>26.5&&k<27.5){
   power=9.;weight=.009;rim=.014;
   result+=vec3(.027,.026,.025)*(edge*edge)*(.32+.68*fill);
   if(nearGrain>.001){float warp=sin((vLocal.x+.56*vLocal.z)*257.),weft=sin(vLocal.y*305.+warp*.45);result*=1.+.021*nearGrain*warp*weft;}
  }else if(k>25.5&&k<26.5){power=52.;weight=.145;rim=.060;}
  else if(k>21.5&&k<22.5){power=59.;weight=.11;rim=.028;}
  else if(k>27.5&&k<28.5){power=22.;weight=.041;rim=.020;}
  result+=vec3(1.,.945,.873)*(weight*pow(nh,power))*(.78+.22*shadow);
  result+=vec3(.84,.91,1.)*rim*edge*edge*(.23+.77*fill);
  return result;
 }
 void main(){vec3 n=normalize(vNormal),p=vPos,L=normalize(vec3(-.43,.88,-.30));float distanceToEye=distance(p,uEye);float detail=(1.-smoothstep(mix(5.,11.,uQuality*.5),mix(18.,34.,uQuality*.5),distanceToEye))*(uQuality<.5?.6:1.);float sun=clamp(dot(n,L),0.,1.);vec3 c=vColor;float k=vKind;float ambient=.78+.12*max(n.y,0.)-.055*max(-n.y,0.); float shade=1.;if(uShadowOn>.5){vec2 suv=(p.xz+vec2(.488636,.340909)*p.y-uShadowRect.xy)*uShadowRect.zw;float sd=clamp((35.-p.y)/55.,0.,1.)-.00155;vec2 px=vec2(1.35*uShadowStep);if(all(greaterThan(suv,vec2(.001)))&&all(lessThan(suv,vec2(.999)))){if(uQuality<.5){shade=step(sd,shDepth(suv));}else{float s4=step(sd,shDepth(suv+px))+step(sd,shDepth(suv-px))+step(sd,shDepth(suv+vec2(px.x,-px.y)))+step(sd,shDepth(suv+vec2(-px.x,px.y)));shade=.25*s4;if(uQuality>1.5){float s5=step(sd,shDepth(suv))+step(sd,shDepth(suv+vec2(px.x*1.35,0.)))+step(sd,shDepth(suv-vec2(px.x*1.35,0.)))+step(sd,shDepth(suv+vec2(0.,px.y*1.35)))+step(sd,shDepth(suv-vec2(0.,px.y*1.35)));shade=(s4+s5)/9.;}}}}vec2 lightUV=(p.xz+(k>1.5&&k<2.5?n.xz*.06:vec2(0.))-uContactRect.xy)*uContactRect.zw;
 vec4 light=texture2D(uContacts,lightUV);float indoor=light.a*uRoomLighting,lamp=light.g*uRoomLighting,window=light.b*uRoomLighting;
 if(uPerson.w>.5){
   c=actorSurface(n,p,c,k,vAO,shade,distanceToEye);
   c*=mix(1.,.92+.12*lamp+.12*window*uRoomDay.x,indoor);
 }else if(uRoomLighting<.5){c*=ambient+sun*(.09+.25*shade);c+=vec3(.023,.018,.009)*sun*shade;if(n.y<.5)c*=.938+.062*vAO;}else{
   // Linear-light diffuse with restrained neutral diffuse sky and room fill.
   float hemi=.5+.5*n.y;vec3 albedo=pow(max(c,vec3(0.)),vec3(2.2));
   vec3 outside=vec3(.48,.52,.56)+vec3(.30,.30,.29)*hemi
          +vec3(.47,.43,.37)*sun*(.14+.86*shade);
   float ceiling=.5-.5*n.y;
   float practical=(.09+.30*ceiling+.26*lamp)*(.40+.60*lamp);
   float dayFill=(.075+.31*window)*(.66+.34*uRoomDay.x);
   vec3 inside=vec3(.43,.445,.455)+vec3(.13,.135,.14)*hemi
         +vec3(1.,.98,.93)*practical+vec3(.78,.89,1.)*dayFill;
   c=pow(max(vec3(0.),albedo*mix(outside,inside,indoor)),vec3(1./2.2));
   if(n.y<.5)c*=.938+.062*vAO;
   // Near-floor wall contacts fade with height, not black edges.
   if(k>1.5&&k<2.5)c*=mix(.85+.15*light.r,1.,smoothstep(.0,.72,p.y-uBaseY));
  }
 if(k>.5&&k<1.5&&n.y>.8){vec2 tile=floor(p.xz*1.25);float contact=0.,bodyShadow=0.;for(int i=0;i<8;i++){vec2 fd=p.xz-uFeet[i];contact=max(contact,1.-smoothstep(.035,.33,length(fd*vec2(1.,.91))));vec2 bd=(fd-vec2(.19,.13))*vec2(1.48,1.76);float q=max(0.,1.-dot(bd,bd));bodyShadow=max(bodyShadow,q*q);}float onLevel=1.-smoothstep(.35,.8,abs(p.y-uBaseY));c*=1.-onLevel*(.22*contact+.10*bodyShadow);if(onLevel>.0&&uQuality>.5&&uPoolStrength>0.){float pool=0.;for(int i=0;i<8;i++){vec2 fd=(p.xz-uPools[i].xy)*uPools[i].zw;float q=max(0.,1.-dot(fd,fd));pool=max(pool,q*q);}c*=1.+pool*uPoolStrength;c+=vec3(.014,.010,.001)*pool;}float footprint=1.25*distanceToEye*uPixelCone/max(.10,abs(p.y-uEye.y)/max(distanceToEye,.001));
  float seams=max(lineMask(p.x*1.25,footprint),lineMask(p.z*1.25,footprint));
  float flecks=mix(hash(floor(p.xz*48.)),.5,smoothstep(.011,.045,footprint));
  if(abs(p.y-uBaseY)<.26){vec2 cuv=(p.xz-uContactRect.xy)*uContactRect.zw;
   float ao=light.r;c*=mix(1.,ao,.68+.14*shade);}
 c*=1.+detail*((hash(tile)-.5)*.026-(seams*.15)+(flecks-.5)*.024);}
 if((k>3.5&&k<5.5)&&c.r>c.b*1.12&&c.g>c.b*1.1){float u=abs(n.x)>.7?p.z:p.x;float grain=sin((u*3.+p.y*.6)*21.+sin(u*7.7+p.y)*1.5);float woodDetail=1.-smoothstep(.018,.064,distanceToEye*uPixelCone);
  c*=1.+.037*grain*detail*woodDetail;}
 if(k>5.5&&k<6.5&&vColor.g>vColor.r*1.12&&vColor.g>vColor.b*1.03&&vColor.g<.62&&abs(n.y)<.2&&uQuality>.5){float a=abs(n.x)>.7?p.z:p.x;float dust=hash(floor(vec2(a,p.y)*75.));float chalk=max(0.,sin(a*14.1+sin(p.y*11.7)*1.6)+.44*sin(p.y*18.6+a*2.7));c+=detail*(.008*(dust-.45)+.012*chalk)*vec3(.92,.97,.94);}if(k>2.5&&k<3.5){vec3 V=normalize(uEye-p);float fr=pow(1.-abs(dot(V,n)),2.);c=mix(c,vec3(.76,.88,.94),.18+.28*fr);c+=vec3(.035)*smoothstep(.85,.99,sin(p.x*.9+p.z*1.1+p.y*1.9));}
 // Readable, rough materials with broad neutral highlights (not mirror finish).
 if(uRoomLighting>.5&&uPerson.w<.5){
  vec3 V=normalize(uEye-p),H=normalize(V+L);
  float nh=max(0.,dot(n,H)),gloss=0.;
  if(k>.5&&k<1.5&&n.y>.8)gloss=.055*pow(nh,18.)*(.55+.45*shade);
  if(k>3.5&&k<4.5)gloss=.024*pow(nh,16.);
  if(k>2.5&&k<3.5)gloss=.045*pow(nh,24.);
  c+=mix(vec3(1.,.96,.88),vec3(.95,.98,1.),indoor)*gloss;
 }else if(uRoomLighting<.5&&uQuality>1.5){
  if(k>.5&&k<1.5&&n.y>.8){vec3 V=normalize(uEye-p);float gloss=pow(max(0.,dot(n,normalize(V+L))),21.);c+=.040*gloss*shade*vec3(1.,.97,.91);}
  if(k>2.5&&k<3.5){vec3 V=normalize(uEye-p);c+=.035*pow(max(0.,dot(n,normalize(V+L))),18.);}
 }
 // World-space plaster and roofing granules. Fade frequencies before a
 // texel becomes subpixel, including on low-resolution software GL.
 if(k>1.5&&k<2.5&&abs(n.y)<.22&&detail>.01){vec2 wall=vec2(abs(n.x)>.7?p.z:p.x,p.y);float coarse=hash(floor(wall*4.5))-.5,grain=hash(floor(wall*64.))-.5;c*=1.+detail*(coarse*.021+grain*.045*(1.-smoothstep(.006,.026,distanceToEye*uPixelCone)));}
 if(k>7.5&&k<8.5&&n.y>.25&&detail>.01){vec2 roof=p.xz;float broad=hash(floor(roof*3.))-.5,grit=hash(floor(roof*83.))-.5;c*=1.+detail*(broad*.024+grit*.075*(1.-smoothstep(.004,.020,distanceToEye*uPixelCone)));if(uQuality>1.5){vec3 V=normalize(uEye-p);c+=.035*pow(max(0.,dot(n,normalize(V+L))),26.)*shade;}}
 if(k>6.5&&k<7.5){if(uRoomLighting>.5)c=mix(c,vec3(1.,.99,.93),smoothstep(.63,.9,max(vColor.r,max(vColor.g,vColor.b)))*.78);else c=mix(c,vec3(1.,.985,.90),.64);}if(k>8.5&&k<9.5){
  // Foliage receives a little transmitted warm light around its silhouette;
  // no animated shimmer, billboards, downloaded textures or extra draw calls.
  float rim=1.-clamp(dot(n,normalize(uEye-p)),0.,1.);
  c*=vec3(.97,1.018,.98);
  c+=vec3(.048,.059,.019)*rim*rim*(.25+.75*shade)*max(0.,dot(-n,L));
 }float fog=.68*smoothstep(25.,139.,distanceToEye);c*=mix(vec3(1.),uDaylight.rgb,clamp(uDaylight.a,0.,1.)*(1.-.55*indoor));vec3 high=max(c-vec3(.82),vec3(0.));c=min(c,vec3(.82))+.18*(1.-exp(-high/.18));gl_FragColor=vec4(mix(clamp(c,0.,1.),uHorizon,fog),1.);}`;
 const shadowVS=`precision highp float;attribute vec3 aPos;uniform vec4 uRect;void main(){vec2 uv=(aPos.xz+vec2(.488636,.340909)*aPos.y-uRect.xy)*uRect.zw;gl_Position=vec4(uv*2.-1.,(35.-aPos.y)/55.*2.-1.,1.);}`;
 const shadowFS=`precision highp float;void main(){float d=clamp(gl_FragCoord.z,0.,.99999);float r=floor(d*255.)/255.;gl_FragColor=vec4(r,(d-r)*255.,0.,1.);}`;
 const signVS=`precision highp float;attribute vec3 aPos;attribute vec2 aUV;varying vec2 vUV;${cv}void main(){vUV=aUV;gl_Position=projectP(aPos);}`;
 const signFS=`precision mediump float;uniform sampler2D uAtlas;varying vec2 vUV;void main(){gl_FragColor=texture2D(uAtlas,vUV);}`;
 // The sky is sampled by world direction, not by screen coordinates: turning a full
 // circle returns to the same clouds. Only three vertices reconstruct camera rays.
 const skyVS=`precision highp float;
 attribute vec2 aPos; varying mediump vec3 vRay; uniform vec4 uAngles; uniform vec2 uLens;
 void main(){
  vec2 slope=aPos/uLens;
  float ahead=uAngles.w-slope.y*uAngles.z;
  vRay=vec3(slope.x*uAngles.y+ahead*uAngles.x,slope.y*uAngles.w+uAngles.z,ahead*uAngles.y-slope.x*uAngles.x);
  gl_Position=vec4(aPos,.99999,1.);
 }`;
 // Reconstruct each viewing ray: a full turn sees the very same sky and the horizon
 // stays level on both wide and portrait screens. No per-frame movement or random noise.
 const skyFS=`precision mediump float;
 varying vec3 vRay; uniform vec3 uSkyLowShift,uSkyTopShift; uniform vec2 uSky;uniform float uSkyDetail;
 void main(){
  vec3 ray=normalize(vRay);
  float h=max(ray.y,0.);
  vec3 horizon=vec3(.84,.90,.935)+uSkyLowShift;
  vec3 zenith=vec3(.40,.66,.85)+uSkyTopShift;
  vec3 sky=mix(horizon,zenith,smoothstep(-.06,.92,h));
  // Stable bands of high cloud. Fade before the horizon to avoid high-frequency shimmer.
  if(uSkyDetail>.5){vec2 field=ray.xz/(.30+h);
  float drift=sin(field.x*3.1+field.y*2.7+.66*sin(field.y*4.2));
  float wisps=drift+.28*sin(field.x*6.7-field.y*2.1)+.09*sin(field.y*16.+field.x*4.);
  float veil=.26*smoothstep(.03,.24,h)*smoothstep(.40,1.15,wisps);
  sky=mix(sky,vec3(.96,.965,.95),veil);
  vec3 sun=normalize(vec3(-.43,.30+.58*uSky.x,-.30));
  float glow=clamp(dot(ray,sun),0.,1.);
  sky+=vec3(.11,.072,.036)*pow(glow,18.)*(.65+.35*uSky.y);
  sky=mix(sky,vec3(1.,.965,.84),.76*smoothstep(.9987,.9997,glow));
  }gl_FragColor=vec4(clamp(sky,0.,1.),1.);
 }`;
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
 if(kind===24&&point[1]>1.39){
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
 function makeAtlas(gl,signs,staff){if(typeof document==='undefined')return null;const el=document.createElement('canvas'),s=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE)),tw=256,th=64,cols=Math.floor(s/tw);if(cols<1)return null;const capacity=cols*Math.floor(s/th),badges=staff.slice(0,Math.max(1,capacity-1)),count=Math.min(signs.length,Math.max(0,capacity-badges.length)),slots=count+badges.length,rows=Math.ceil(slots/cols);el.width=Math.min(s,Math.max(1,slots)*tw);el.height=Math.min(s,Math.pow(2,Math.ceil(Math.log2(rows*th))));let ct=el.getContext('2d');if(!ct)return null;let meshes=new Map(),badgeUV=new Map();for(let i=0;i<slots;i++){const offx=i%cols*tw,offy=Math.floor(i/cols)*th;if(i>=count){let badge=badges[i-count];paintStaffBadge(ct,offx,offy,tw,th,badge.name);badgeUV.set(badge.key,[(offx+.5)/el.width,(offy+.5)/el.height,(offx+tw-.5)/el.width,(offy+th-.5)/el.height]);continue;}const sg=signs[i];let w=sg.width||1.7,h=sg.height||.38,bg=sg.bg||'#235f62',fc=sg.color||'#ffffff';ct.fillStyle=bg;ct.fillRect(offx,offy,tw,th);ct.fillStyle=fc;ct.textAlign='center';ct.textBaseline='middle';let font=44;let label=String(sg.text);ct.font='bold '+font+'px system-ui, sans-serif';font=Math.min(font,font*(tw-20)/Math.max(1,ct.measureText(label).width));ct.font='bold '+Math.max(8,Math.floor(font))+'px system-ui,sans-serif';ct.fillText(label,offx+tw/2,offy+th/2,tw-16);const n=sg.normal||{x:0,z:-1},len=Math.hypot(n.x,n.z)||1,nx=n.x/len,nz=n.z/len,rx=-nz*w/2,rz=nx*w/2;const pp=[[sg.x-rx+nx*.022,sg.y-h/2,sg.z-rz+nz*.022],[sg.x+rx+nx*.022,sg.y-h/2,sg.z+rz+nz*.022],[sg.x+rx+nx*.022,sg.y+h/2,sg.z+rz+nz*.022],[sg.x-rx+nx*.022,sg.y+h/2,sg.z-rz+nz*.022]],u0=(offx+.5)/el.width,u1=(offx+tw-.5)/el.width,v0=(offy+.5)/el.height,v1=(offy+th-.5)/el.height,uv=[[u0,v1],[u1,v1],[u1,v0],[u0,v0]];const floor=objectFloor(sg);if(!meshes.has(floor))meshes.set(floor,[]);const arr=meshes.get(floor);for(const k of tri)arr.push(...pp[k],...uv[k]);}
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,el);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return {tex,meshes,badgeUV};}
 // The shader accepts eight contacts/lights. Insert only the closest eight,
 // retaining source order on ties; avoid sorting entire arrays every frame.
 function nearestEight(){
  const items=new Array(8),distances=new Float64Array(8);
  return function select(source,eye,floor){
   let count=0;
   for(const p of source){
    if(floor!==undefined&&p.floor!==floor)continue;
    const dx=p.x-eye.x,dz=p.z-eye.z,d=dx*dx+dz*dz;
    if(!Number.isFinite(d)||(count===8&&d>=distances[7]))continue;
    let j=Math.min(count,7);
    while(j>0&&d<distances[j-1]){items[j]=items[j-1];distances[j]=distances[j-1];j--;}
    distances[j]=d;items[j]=p;count=Math.min(8,count+1);
   }
   items.length=count;return items;
  };
 }
 function createCanvas(canvas,world){
 // The public camera/person API remains in the logical world chart. Project
 // render-only data exactly once; never rewrite collision/route/save objects.
 const map=typeof world.physical==='function'?world.physical:null,multiLevel=!!(map||world.stair);
 let projectedProof=map?global.SchoolProjectedVisibility?.create(world)||null:null;
 if(map)world={...world,boxes:(world.boxes||[]).map(b=>{const q=map(b);if(projectedProof&&!projectedProof.staticBox(b,q))projectedProof=null;return q;}),signs:(world.signs||[]).map(map),rooms:(world.rooms||[]).map(map)};
 function mappedPeople(people,proofActors=null){return people.filter(Boolean).map(p=>{const q=map(p),view=Number.isFinite(q.y)?q:{...q,y:floorY(world,floorAt(world,q))};if(proofActors&&projectedProof.actor(p,view))proofActors.add(view);return view;});}
 function validCamera(c){return c&&[c.x,c.y,c.z,c.yaw].every(Number.isFinite);}
 function wrapCpu(api){if(!map)return api;const render=api.render,renderFrame=api.renderFrame;
  api.render=(c,people=[],time=0)=>{if(validCamera(c))return render(map(c),mappedPeople(people),time);};
  api.renderFrame=(c,people=[],time=0)=>validCamera(c)?renderFrame(map(c),mappedPeople(people),time):'unavailable';return api;
 }
 const groups=groupWorld(world.boxes||[]),signs=signData(world);let api,gl,version=2;
 // Keep conservative culling opt-in, with the old actor draw path intact
 // for legacy meshes or script-free tests and nonstanding camera states.
 const vis=global.SchoolRenderVisibility,knownActorIds=new Set(global.SchoolCharacterProfiles?.knownIds||[]);
 if(vis&&(!multiLevel||projectedProof))for(const g of groups)g.actorWalls=g.boxes.map(vis.wallBox).filter(Boolean);
 const prefs=preferences(),windows=windowSources(world),lighting=createSceneLighting(world,windows);const selectNearby=nearestEight();let poolDay=-1,pools=[],poolData=new Float32Array(32);const settings={alpha:false,antialias:true,depth:true,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false};try{gl=canvas.getContext('webgl2',settings);}catch(e){}if(!gl){version=1;try{gl=canvas.getContext('webgl',settings)||canvas.getContext('experimental-webgl',settings);}catch(e){}}
 function resize(scale=prefs.profile().gpuScale){const q=prefs.profile(),safe=(n,d)=>Number.isFinite(Number(n))&&Number(n)>0?Number(n):d;const dr=clamp(safe(global.devicePixelRatio,1),.75,q.dpr),w=safe(canvas.clientWidth,safe(global.innerWidth,800)),h=safe(canvas.clientHeight,safe(global.innerHeight,480));let r=Math.min(dr*scale,Math.sqrt(q.pixels/(w*h)),4096/w,4096/h);if(gl&&limits){r=Math.min(r,limits[0]/w,limits[1]/h);}let W=Math.max(2,Math.floor(w*r)),H=Math.max(2,Math.floor(h*r));if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}}
 let limits=null;if(gl){try{let v=gl.getParameter(gl.MAX_VIEWPORT_DIMS);if(v&&Number(v[0])>0&&Number(v[1])>0)limits=v;}catch(e){}}
 if(!gl)return wrapCpu(cpu(canvas,world,groups,signs,()=>resize(prefs.profile().cpuScale),prefs));let res=[],programs=[],textures=[],framebuf=[],renderbuf=[],lost=false,disposed=false,fallback=null,failed=false,pacer=null;let main,sy,sp,atlas,shadow,shadowRect,skyBuf,gpuGroups,signBuf,markerBuf,paperBuf=null,paperCache=new Map(),trail=createBanknoteTrail(),characterBuffers=new Map(),lastP=new Map(),feet=new Float32Array(16);function buffer(data,target=gl.ARRAY_BUFFER){
  // ELEMENT_ARRAY_BUFFER belongs to the currently bound VAO. Upload new
  // index data on the default VAO so a previously cached draw stays intact.
  if(target===gl.ELEMENT_ARRAY_BUFFER&&vao)vao.bind(null);
  const b=gl.createBuffer();if(!b)throw Error('WebGL buffer unavailable');
  res.push(b);gl.bindBuffer(target,b);gl.bufferData(target,ArrayBuffer.isView(data)?data:Float32Array.from(data),gl.STATIC_DRAW);return b;
 }function program(v,f){let p=mkGL(gl,version,v,f);programs.push(p);return p;}function loc(prog){const a={},u={};for(const name of ['aPos','aUV','aNormal','aColor','aKind','aAO','aBone'])a[name]=gl.getAttribLocation(prog,name);for(const n of ['uEye','uAngles','uLens','uPerson','uMotion','uCoat','uPersonScale','uExpression','uHeadPose','uSnack','uBite','uShadowStep','uSkyDetail','uShadow','uShadowRect','uContactRect','uContacts','uHorizon','uBaseY','uPixelCone','uRoomDay','uRoomLighting','uShadowOn','uQuality','uDaylight','uPools[0]','uPoolStrength','uSkyLowShift','uSkyTopShift','uFeet[0]','uRect','uAtlas','uSky'])u[n]=gl.getUniformLocation(prog,n);return {p:prog,a,u};}let enabled=new Set(),vao=null,selectedProgram=null;
 function selectProgram(program){if(selectedProgram!==program){gl.useProgram(program);selectedProgram=program;}}
 // Cache immutable attribute layouts on WebGL2 and WebGL1 + OES VAO. A
 // dynamic marker buffer may change size; the captured pointer layout does not.
 // Each renderer owns these handles (including the independent gallery).
 const bindings=new Map();
 function vertexArrays(){
  if(version===2&&gl.createVertexArray)return {create:()=>gl.createVertexArray(),bind:v=>gl.bindVertexArray(v),drop:v=>gl.deleteVertexArray(v)};
  const ext=gl.getExtension?.('OES_vertex_array_object');
  return ext?{create:()=>ext.createVertexArrayOES(),bind:v=>ext.bindVertexArrayOES(v),drop:v=>ext.deleteVertexArrayOES(v)}:null;
 }
 function forgetBindings(buf){const byProgram=bindings.get(buf);if(!byProgram)return;
  for(const handle of byProgram.values())vao.drop(handle);
  bindings.delete(buf);
 }
 function use(shader,layout,buf,size,cache=true,ibo=null){
  selectProgram(shader.p);
  if(vao&&cache){
   let byProgram=bindings.get(buf);
   const existing=byProgram?.get(shader.p);
   if(existing){vao.bind(existing);return;}
   const handle=vao.create();
   if(handle){
    if(!byProgram){byProgram=new Map();bindings.set(buf,byProgram);}
    byProgram.set(shader.p,handle);vao.bind(handle);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
    for(const [name,count,offset] of layout){const i=shader.a[name];if(i<0)continue;
     gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,count,gl.FLOAT,false,size*4,offset*4);}
    return;
   }
  }
  // Also used for the one-time shadow pass: no permanent VAO per shadow tile.
  if(vao)vao.bind(null);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);const next=new Set();
  for(const [name,count,offset] of layout){const i=shader.a[name];if(i<0)continue;next.add(i);if(!enabled.has(i))gl.enableVertexAttribArray(i);
   gl.vertexAttribPointer(i,count,gl.FLOAT,false,size*4,offset*4);}
  for(const i of enabled)if(!next.has(i))gl.disableVertexAttribArray(i);
  enabled=next;
 }
 function uploadMesh(parts){
  let bytes=0;
  const gpu=parts.map(part=>{
   bytes+=part.vertices.byteLength+part.indices.byteLength;
   return {b:buffer(part.vertices),ibo:buffer(part.indices,gl.ELEMENT_ARRAY_BUFFER),first:part.first,count:part.count};
  });
  return {parts:gpu,bytes};
 }
 function drawMesh(shader,layout,mesh,count=Infinity,cache=true){
  // count addresses the original triangle stream. The mixed world LOD
  // renders only the immutable prefix before the separate leaf geometry.
  for(const part of mesh.parts){
   const n=Math.min(part.count,count-part.first);
   if(n<=0)break;
   use(shader,layout,part.b,stride,cache,part.ibo);gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,0);
  }
 }
 function dropMesh(mesh){
  for(const part of mesh.parts){
   forgetBindings(part.b);
   for(const b of [part.b,part.ibo]){gl.deleteBuffer(b);const j=res.indexOf(b);if(j>=0)res.splice(j,1);}
  }
 }
 const layout=[['aPos',3,0],['aNormal',3,3],['aColor',3,6],['aKind',1,9],['aAO',1,10],['aBone',1,11]],lSign=[['aPos',3,0],['aUV',2,3]],lPos=[['aPos',3,0]];function camera(sh,c){let pitch=c.pitch||0;gl.uniform3f(sh.u.uEye,c.x,c.y,c.z);gl.uniform4f(sh.u.uAngles,Math.sin(c.yaw),Math.cos(c.yaw),Math.sin(pitch),Math.cos(pitch));const focus=1/Math.tan(fov/2);gl.uniform2f(sh.u.uLens,focus*canvas.height/canvas.width,focus);}
 const contactTextures=new Map();
 function contactTexture(id){
  if(contactTextures.has(id))return contactTextures.get(id);
  const contacts=floorContacts(groups,id,floorY(world,id),Math.min(384,gl.getParameter(gl.MAX_TEXTURE_SIZE))),field=lighting?.enabled?lighting.pack(id,contacts):contacts;
  const tex=gl.createTexture();textures.push(tex);gl.bindTexture(gl.TEXTURE_2D,tex);
  const fmt=lighting?.enabled?gl.RGBA:version===2?gl.RED:gl.LUMINANCE;
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  gl.texImage2D(gl.TEXTURE_2D,0,lighting?.enabled?gl.RGBA:version===2?gl.R8:fmt,field.w,field.h,0,fmt,gl.UNSIGNED_BYTE,field.data);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
  const row={tex,rect:field.rect};contactTextures.set(id,row);return row;
 }
 function init(){selectedProgram=null;vao=vertexArrays();res=[];programs=[];textures=[];framebuf=[];renderbuf=[];enabled=new Set();main=loc(program(verts,frag));sy=loc(program(skyVS,skyFS));sp=loc(program(signVS,signFS));skyBuf=buffer([-1,-1,3,-1,-1,3]);gpuGroups=groups.map(g=>{
   // Store immutable architecture only once, even in tiles with trees. The
   // default LOD and shadow bake use one contiguous draw; other foliage LODs
   // allocate only the leaves when first visible at the requested quality.
   const data=[],plants=[];
   for(const box of g.boxes){if(isFoliage(box))plants.push(box);else boxData(data,box);}
   const solidCount=data.length/stride;
   for(const box of plants)foliage(data,box,rgb(box.color));
   return {g,mesh:uploadMesh(indexTriangleData(data)),solidCount,plants,variants:[]};
  });characterBuffers.clear();markerBuf=buffer([]);atlas=makeAtlas(gl,signs,staffBadges(world));if(atlas){textures.push(atlas.tex);signBuf=new Map(Array.from(atlas.meshes.entries(),([id,arr])=>[id,{b:buffer(arr),len:arr.length/5}]));atlas.meshes=null;}
 const active=groups.filter(g=>g.boxes.some(b=>!['roof','floor'].includes(b.kind)&&b.h>.1));let bounds=active.length?active:groups;let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;for(let g of bounds){for(let b of g.boxes){if((b.w>130||b.d>130)&&['floor','roof'].includes(b.kind))continue;left=Math.min(left,b.x-b.w/2);top=Math.min(top,b.z-b.d/2);right=Math.max(right,b.x+b.w/2);bottom=Math.max(bottom,b.z+b.d/2);}}if(!Number.isFinite(left)){left=top=-50;right=bottom=50;}left-=6;top-=6;right+=10;bottom+=10;shadowRect=[left,top,1/(right-left),1/(bottom-top)];let n=Math.min(1536,gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)),tex=gl.createTexture();textures.push(tex);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);const dep=gl.createRenderbuffer();renderbuf.push(dep);gl.bindRenderbuffer(gl.RENDERBUFFER,dep);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,n,n);let fb=gl.createFramebuffer();framebuf.push(fb);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,dep);shadow={tex,step:1/Math.max(1,n),ok:gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE};if(shadow.ok){const sm=loc(program(shadowVS,shadowFS));gl.viewport(0,0,n,n);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.disable(gl.DITHER);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);selectProgram(sm.p);gl.uniform4fv(sm.u.uRect,shadowRect);for(const g of gpuGroups){drawMesh(sm,lPos,g.mesh,Infinity,false);}gl.enable(gl.DITHER);}gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null);
 // The shadow map is baked once. Sampling only needs the color texture;
 // do not retain the 1536² depth attachment or framebuffer for every view.
 gl.deleteFramebuffer(framebuf.pop());gl.deleteRenderbuffer(renderbuf.pop());
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);}
 // Weight the cache by bytes, not just entries. LRU evicts far/old character detail rather than
 // reserving all three LODs for every actor on startup; buffers are deleted on eviction and restore.
 let characterBytes=0,lastActorStats=null;
 function gpuCharacter(p,i,lod,a){const key=characterKey(p,i,a)+':'+lod;let row=characterBuffers.get(key);if(row){characterBuffers.delete(key);characterBuffers.set(key,row);return row;}
 const model=characterMesh(p,i,characterDetails[lod],a),packed=indexTriangleData(model.mesh),bytes=packed.reduce((total,x)=>total+x.vertices.byteLength+x.indices.byteLength,0);
 while(characterBuffers.size&&(characterBuffers.size>=75||characterBytes+bytes>40*1024*1024)){const [k,v]=characterBuffers.entries().next().value;characterBuffers.delete(k);characterBytes-=v.bytes;dropMesh(v.mesh);}
 row={mesh:uploadMesh(packed),profile:model.profile,bytes,scale:model.scale};characterBuffers.set(key,row);characterBytes+=bytes;return row;}
 function free(){if(!gl||lost)return;for(const buf of bindings.keys())forgetBindings(buf);for(let b of res)gl.deleteBuffer(b);for(let t of textures)gl.deleteTexture(t);for(let f of framebuf)gl.deleteFramebuffer(f);for(let r of renderbuf)gl.deleteRenderbuffer(r);for(let p of programs)gl.deleteProgram(p);}
 function glDraw(c,people=[],time=0,proofActors=null){if(disposed||lost||failed||!c||![c.x,c.y,c.z,c.yaw].every(Number.isFinite))return;selectedProgram=null;if(fallback){fallback.render(c,people,time);return;}const q=prefs.profile(),reduced=prefs.getReducedMotion(),day=prefs.daylight(),floor=floorAt(world,c),baseY=floorY(world,floor);const allActors=people;people=people.filter(p=>p&&floorVisible(world,c,floorAt(world,p),floor));if(day.min!==poolDay){poolDay=day.min;pools=lightPools(windows,day);}resize();gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.78,.86,.92,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);use(sy,[['aPos',2,0]],skyBuf,2);camera(sy,c);gl.uniform2f(sy.u.uSky,day.alt,day.warm);gl.uniform1f(sy.u.uSkyDetail,!reduced&&q.level>0?1:0);gl.uniform3f(sy.u.uSkyLowShift,day.low[0]-.84,day.low[1]-.90,day.low[2]-.935);gl.uniform3f(sy.u.uSkyTopShift,day.top[0]-.40,day.top[1]-.66,day.top[2]-.85);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);selectProgram(main.p);camera(main,c);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shadow.tex);gl.uniform1i(main.u.uShadow,0);gl.uniform4fv(main.u.uShadowRect,shadowRect);gl.uniform1f(main.u.uShadowOn,shadow.ok?1:0);
  gl.uniform3fv(main.u.uHorizon,day.low);gl.uniform2f(main.u.uRoomDay,day.alt,day.warm);gl.uniform1f(main.u.uRoomLighting,lighting?.enabled?1:0);gl.uniform1f(main.u.uPixelCone,2*Math.tan(fov*.5)/canvas.height);
  gl.uniform1f(main.u.uQuality,q.level);gl.uniform1f(main.u.uShadowStep,shadow.step);gl.uniform4f(main.u.uDaylight,day.tint[0],day.tint[1],day.tint[2],1);gl.uniform1f(main.u.uPoolStrength,q.level>0?day.poolStrength:0);gl.uniform4f(main.u.uPerson,0,0,0,0);
  // Every physical level has its own existing room/contact field and feet.
  // A camera's floor may overlap another in XZ, so bind per drawn level.
  const byLevel=multiLevel?new Map():null,levelData=multiLevel?new Map():null;if(byLevel)for(const p of people){const id=floorAt(world,p);if(!byLevel.has(id))byLevel.set(id,[]);byLevel.get(id).push(p);}
  let activeLevel=null;
  function bindLevel(id){if(id===activeLevel)return;activeLevel=id;let row=levelData?.get(id);
   if(!row){
    for(let i=0;i<8;i++){poolData[i*4]=8192;poolData[i*4+1]=8192;poolData[i*4+2]=1;poolData[i*4+3]=1;}
    if(q.level>0){const nearest=selectNearby(pools,c,id);for(let i=0;i<nearest.length;i++){const p=nearest[i];poolData[i*4]=p.x;poolData[i*4+1]=p.z;poolData[i*4+2]=1/p.rx;poolData[i*4+3]=1/p.rz;}}
    feet.fill(8192);const nearestFeet=selectNearby(byLevel?(byLevel.get(id)||[]):people,c);for(let i=0;i<nearestFeet.length;i++){feet[2*i]=nearestFeet[i].x;feet[2*i+1]=nearestFeet[i].z;}
    row=levelData?{pools:poolData.slice(),feet:feet.slice()}:{pools:poolData,feet};levelData?.set(id,row);
   }
   gl.activeTexture(gl.TEXTURE1);const contact=contactTexture(id);gl.bindTexture(gl.TEXTURE_2D,contact.tex);gl.uniform1i(main.u.uContacts,1);gl.uniform4fv(main.u.uContactRect,contact.rect);gl.uniform1f(main.u.uBaseY,floorY(world,id));
   gl.uniform4fv(main.u['uPools[0]'],row.pools);gl.uniform2fv(main.u['uFeet[0]'],row.feet);gl.activeTexture(gl.TEXTURE0);
  }
  bindLevel(floor);const asp=canvas.width/canvas.height,actorView=multiLevel&&!proofActors?null:vis?.cameraPlanes(c,asp,fov,near,far),
  useProof=!!((!multiLevel||proofActors)&&vis?.standingEye(actorView,baseY)&&global.SchoolCharacterHead?.build&&global.SchoolCharacterBody?.build),
  actorWalls=[],actorStats={proofEnabled:useProof,input:people.length,invalid:0,broadSkipped:0,frustumSkipped:0,wallSkipped:0,drawn:0};
 for(let row of gpuGroups)if(floorVisible(world,c,row.g.floor,floor)&&visible(row.g,c,asp)){
   bindLevel(row.g.floor);
   if(useProof&&row.g.actorWalls?.length)actorWalls.push(...row.g.actorWalls);let dist=Math.hypot(row.g.x-c.x,row.g.z-c.z);const level=dist>q.foliageDist+row.g.r?0:q.level;
   if(!row.plants.length||level===1){drawMesh(main,layout,row.mesh);}
   else{
    if(row.solidCount){drawMesh(main,layout,row.mesh,row.solidCount);}
    let leaves=row.variants[level];
    if(!leaves){const data=[];for(const box of row.plants)foliage(data,box,rgb(box.color),level===0?.65:1.38);
     leaves=row.variants[level]=uploadMesh(indexTriangleData(data));}
    drawMesh(main,layout,leaves);
   }}let now=typeof performance!=='undefined'?performance.now():Date.now();for(let i=0;i<people.length;i++){const p=people[i];if(!Number.isFinite(p.x)||!Number.isFinite(p.z)){actorStats.invalid++;continue;}const id=p.id||i;const index=profileIndex(p,i),old=motionState(lastP.get(id)||{x:p.x,z:p.z,ph:index*2.7,a:0,stamp:now},p,now,reduced);lastP.set(id,old);if(!visible({x:p.x,z:p.z,r:1.18},c,asp)){actorStats.broadSkipped++;continue;}const char=profileForSnack(p,i);
  if(useProof&&!snackKind(p)&&char&&knownActorIds.has(char.id)&&(!multiLevel||proofActors.has(p))){
   const bounds=vis.actorBounds(p,personScale(p,i,char),floorY(world,floorAt(world,p)));
   if(bounds&&!vis.frustumVisible(bounds,actorView)){actorStats.frustumSkipped++;continue;}
   if(bounds&&vis.coveredBy(bounds,actorView,actorWalls)){actorStats.wallSkipped++;continue;}
  }
  actorStats.drawn++;const actorLevel=floorAt(world,p);bindLevel(actorLevel);const lod=characterLOD(Math.hypot(p.x-c.x,p.z-c.z),q.level),ob=gpuCharacter(p,i,lod,char);gl.uniform4f(main.u.uPerson,p.x,Number.isFinite(p.y)?p.y:floorY(world,actorLevel),p.z,1);gl.uniform3f(main.u.uMotion,p.yaw||0,old.ph,old.a);gl.uniform3fv(main.u.uCoat,ob.profile?[1,1,1]:rgb(p.color||'#3e7d86'));gl.uniform1f(main.u.uPersonScale,ob.scale);gl.uniform4fv(main.u.uExpression,actorExpression(time,index,old.a,reduced,characterGrip(p,ob.profile),old.ph));const snack=snackPose(p,ob.profile,time,index,old.a,reduced);gl.uniform1f(main.u.uBite,nativeBite(p,ob.profile,time,reduced));gl.uniform4f(main.u.uSnack,snack?.swing||0,snack?.flex||0,snack?.twist||0,snack?.pivot||0);gl.uniform2fv(main.u.uHeadPose,ob.profile?headPose(time,index,old.a,reduced):[0,0]);drawMesh(main,layout,ob.mesh);}lastActorStats=Object.freeze(actorStats);
 const notes=scenePaper(world,c,people,allActors,time,reduced,paperCache,trail);if(notes.length){
  // A note keeps its release floor even if the actor has since used the
  // stairs. Do not shade it with the last actor's unrelated light field.
  const chunks=new Map();for(const note of notes){
   const id=note.floor;if(!chunks.has(id))chunks.set(id,[]);
   const data=chunks.get(id);paperQuads(note,c,(quad,n,col)=>{for(const i of tri)put(data,quad[i],n,col,0,1,0);});
  }
  if(!paperBuf)paperBuf=buffer([]);gl.uniform4f(main.u.uPerson,0,0,0,0);
  for(const [id,data] of chunks){bindLevel(id);gl.bindBuffer(gl.ARRAY_BUFFER,paperBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
   use(main,layout,paperBuf,stride);gl.drawArrays(gl.TRIANGLES,0,data.length/stride);}
 }
 if(atlas)for(const [level,sb] of signBuf){if(!floorVisible(world,c,level,floor))continue;use(sp,lSign,sb.b,5);camera(sp,c);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas.tex);gl.uniform1i(sp.u.uAtlas,0);gl.drawArrays(gl.TRIANGLES,0,sb.len);}if(atlas&&atlas.badgeUV.size){const candidates=markerCandidates(people,c,baseY);if(candidates.length){const a=[];for(let mark of candidates){const uv=atlas.badgeUV.get(teacherKey(mark.p))||atlas.badgeUV.get('generic-kadra');if(!uv)continue;for(let k of tri){let p=mark.quad[k];a.push(p[0],p[1],p[2],uv[0]+p[3]*(uv[2]-uv[0]),uv[1]+p[4]*(uv[3]-uv[1]));}}gl.bindBuffer(gl.ARRAY_BUFFER,markerBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.DYNAMIC_DRAW);use(sp,lSign,markerBuf,5);camera(sp,c);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas.tex);gl.uniform1i(sp.u.uAtlas,0);gl.drawArrays(gl.TRIANGLES,0,a.length/5);}}}
 function gpu2d(){// A GL-claimed canvas cannot switch context type. Supply a real CPU frame as a texture when shader support degrades; do not pretend to render if context allocation failed.
 if(!gl||typeof document==='undefined')return null;let scratch=document.createElement('canvas');let tex=gl.createTexture();textures.push(tex);gl.bindTexture(gl.TEXTURE_2D,tex);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);let screen=loc(program('attribute vec2 aPos;varying vec2 vUV;void main(){vUV=vec2(.5+aPos.x*.5,.5-aPos.y*.5);gl_Position=vec4(aPos,0.,1.);}',signFS)),b=buffer([-1,-1,3,-1,-1,3]);let cp=cpu(scratch,world,groups,signs,()=>{if(scratch.width!==canvas.width||scratch.height!==canvas.height){scratch.width=canvas.width;scratch.height=canvas.height;}},prefs);return{render(c,np,t){resize(prefs.profile().cpuScale);if(scratch.width!==canvas.width||scratch.height!==canvas.height){scratch.width=canvas.width;scratch.height=canvas.height;}cp.render(c,np,t);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.disable(gl.DEPTH_TEST);use(screen,[['aPos',2,0]],b,2);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,scratch);gl.uniform1i(screen.u.uAtlas,0);gl.drawArrays(gl.TRIANGLES,0,3);},dispose(){cp.dispose();scratch.width=scratch.height=1;}};}
 // The live frame pump never waits for GPU work and keeps only the
 // latest caller-provided camera. Explicit render() remains a diagnostic
 // path for deterministic capture; if interleaved with live rendering it
 // replaces the completion marker so the next live draw still waits.
 function setupPacer(){pacer=global.SchoolRenderPacer?.create(gl,{webgl2:version===2});}
 function resizeWhenReady(){
  if(!disposed&&!lost&&!failed&&!pacer?.holdsFrame())resize(fallback?prefs.profile().cpuScale:prefs.profile().gpuScale);
 }
 function canDraw(c){return !disposed&&!lost&&!failed&&validCamera(c);}
 function drawAccepted(c,people=[],time=0){const view=map?map(c):c;if(!validCamera(view))return false;const proofActors=map&&!fallback&&projectedProof?.camera(c,view)?new Set():null;glDraw(view,map?mappedPeople(people,proofActors):people,time,proofActors);return true;}
 function forceDraw(c,people,time){
  if(!canDraw(c))return;
  if(drawAccepted(c,people,time)&&pacer?.live)pacer.after(true);
 }
 function renderFrame(c,people,time){
  if(!canDraw(c))return 'unavailable';
  const state=pacer?.before()||'ready';
  if(state!=='ready')return state;
  if(!drawAccepted(c,people,time))return 'unavailable';pacer?.after();return 'drawn';
 }
 function cleanup(){lastActorStats=null;pacer?.dispose(lost);pacer=null;if(fallback){try{fallback.dispose?.();}catch(e){}fallback=null;}if(!lost){try{if(vao)vao.bind(null);for(const i of enabled)gl.disableVertexAttribArray(i);}catch(e){}try{free();}catch(e){}}bindings.clear();contactTextures.clear();vao=null;res=[];programs=[];textures=[];framebuf=[];renderbuf=[];enabled=new Set();lastP.clear();paperCache.clear();trail.clear();characterBuffers.clear();characterBytes=0;gpuGroups=signBuf=atlas=markerBuf=paperBuf=shadow=skyBuf=main=sp=sy=null;}
 function tryInit(){failed=false;try{init();setupPacer();if(api)api.mode='WebGL '+version;return true;}catch(error){cleanup();try{fallback=gpu2d();if(fallback){setupPacer();api.mode='Canvas 3D';return true;}}catch(e){cleanup();}failed=true;if(api)api.mode='Grafika 3D niedostępna';return false;}}
 function contextLost(e){if(disposed)return;if(e&&e.preventDefault)e.preventDefault();lost=true;cleanup();if(api)api.mode='Utracono kontekst 3D';}
 function restored(){if(disposed)return;lost=false;cleanup();tryInit();if(!failed)resize(fallback?prefs.profile().cpuScale:prefs.profile().gpuScale);}
 canvas.addEventListener('webglcontextlost',contextLost);canvas.addEventListener('webglcontextrestored',restored);
 api={mode:'WebGL '+version,getQuality:()=>prefs.getQuality(),
 setQuality(name){const value=prefs.setQuality(name);resizeWhenReady();return value;},
 getReducedMotion:()=>prefs.getReducedMotion(),setReducedMotion(value){return prefs.setReducedMotion(value);},
 getDaylight:()=>prefs.getDaylight(),setDaylight(value){return prefs.setDaylight(value);},
 resize:resizeWhenReady,render:forceDraw,renderFrame,
 getRenderStats(){const stats=pacer?.stats();return stats?Object.freeze({...stats,actors:lastActorStats}):null;},
 dispose(){if(disposed)return;disposed=true;cleanup();canvas.removeEventListener('webglcontextlost',contextLost);canvas.removeEventListener('webglcontextrestored',restored);}};

 if(!tryInit()){api.dispose();throw Error('Nie udało się uruchomić grafiki 3D.');}resize(fallback?prefs.profile().cpuScale:prefs.profile().gpuScale);return api;}
 // Independent CPU rasterizer: depth-buffered perspective spans, texture projection,
 // precomputed soft ambient occlusion and light pools, skinned characters and smooth shadows.
 function cpu(canvas,world,groups,signs,resize,prefs=preferences()){
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Brak obsługi grafiki Canvas.');
  const off=typeof document!=='undefined'?document.createElement('canvas'):null;
  const offContext=off&&off.getContext('2d',{alpha:false});
  const surface=offContext?off:canvas,sc=offContext||ctx;
  const clock=()=>typeof performance!=='undefined'?performance.now():Date.now();let W=0,H=0,bits,depth,img,ended=false,adaptive=1,activeQuality=prefs.getQuality(),avgMs=15,frames=0;
  const old=new Map(),paperCache=new Map(),trail=createBanknoteTrail(),palettes=new Map(),windows=windowSources(world),lighting=createSceneLighting(world,windows);let day=prefs.daylight();const rgba=(r,g,b)=>(255<<24)|(clamp(b,0,255)<<16)|(clamp(g,0,255)<<8)|clamp(r,0,255);
  function tintPalette(item){const {p,c,base}=item,tt=day.tint,blend=base>1.20?.36:1,tr=1+(tt[0]-1)*blend,tg=1+(tt[1]-1)*blend,tb=1+(tt[2]-1)*blend;const tm=x=>Math.min(x,.82)+.18*(1-Math.exp(-Math.max(0,x-.82)/.18));for(let i=0;i<256;i++){let f=i/180*base;p[i]=rgba(tm(c[0]*f*tr)*255,tm(c[1]*f*tg)*255,tm(c[2]*f*tb)*255);}}
  function palette(c,base=1){const key=c.map(x=>Math.round(x*255)).join(',')+':'+base;let item=palettes.get(key);if(!item){item={c,base,p:new Uint32Array(256)};tintPalette(item);palettes.set(key,item);}return item.p;}
  const light=(n)=>.79+.12*Math.max(n[1],0)-.055*Math.max(-n[1],0)+.19*Math.max(0,-.43*n[0]+.88*n[1]-.30*n[2]);
  function broadLight(n,p,b){
   return lighting?.enabled?lighting.diffuse(n,p[0]+n[0]*.05,p[2]+n[2]*.05,objectFloor(b)):light(n);
  }
  // The fallback interpolates lit RGB at the vertices instead of using one colour per
  // triangle. It reuses the UV interpolants; no extra per-pixel powers or texture fetch.
  const atone=[new Uint8Array(512),new Uint8Array(512),new Uint8Array(512)];
  function tintActors(){for(let c=0;c<3;c++)for(let i=0;i<512;i++){const x=i/336*day.tint[c],hi=Math.max(0,x-.82);atone[c][i]=Math.min(255,Math.round((Math.min(x,.82)+.18*(1-Math.exp(-hi/.18)))*255));}}
  tintActors();
  function actorRGB(out,n,v,H,V,level,coat,exposure=1){const kind=v[9],skin=kind===24,wrap=skin?.39:.12,NK=-.5326*n[0]+.6389*n[1]-.5551*n[2],key=Math.max(0,NK),fill=Math.max(0,.701*n[0]+.32*n[1]+.637*n[2]),nv=clamp(n[0]*V[0]+n[1]*V[1]+n[2]*V[2],0,1),edge=1-nv,sky=clamp(.5+.5*n[1],0,1),bounce=1-sky;
   const light=.46+.19*sky+.46*Math.max(0,(NK+wrap)/(1+wrap))+.17*fill+.066*nv,a=.66+.34*v[10],warm=skin?(1-key)*(.32+.68*edge):0;
   let r=v[6],g=v[7],b=v[8];if(kind===20){r*=coat[0];g*=coat[1];b*=coat[2];}else if(kind===21){r*=.78+.22*coat[2];g*=.78+.22*coat[1];b*=.78+.22*coat[0];}
   let rr=r*((light+.028*key-.021*fill+.028*bounce)*a+.045*warm),gg=g*((light+.004*key-.003*fill+.014*bounce)*a+.013*warm),bb=b*((light-.025*key+.036*fill-.008*bounce)*a-.009*warm);
   if(level>0){const nh=clamp(n[0]*H[0]+n[1]*H[1]+n[2]*H[2],0,1);
    let pw=23,wt=.028,rim=.026;if(skin){pw=30;wt=.023;rim=.016;}else if(kind===25){pw=16;wt=.030;rim=.034;const t=clamp((Math.abs(H[1]-n[1]*nh)-.12)/.65,0,1),rib=1-t*t*(3-2*t),gl=rib*rib*nh*nh*key;rr+=.064*gl;gg+=.053*gl;bb+=.043*gl;}else if(kind===27){pw=9;wt=.009;rim=.014;const nap=edge*edge*(.32+.68*fill);rr+=.027*nap;gg+=.026*nap;bb+=.025*nap;}else if(kind===26){pw=52;wt=.145;rim=.06;}else if(kind===22){pw=59;wt=.11;rim=.028;}else if(kind===28){pw=22;wt=.041;rim=.02;}
    const sp=wt*Math.pow(nh,pw),fr=rim*edge*edge*(.23+.77*fill);rr+=sp+.84*fr;gg+=.945*sp+.91*fr;bb+=.873*sp+fr;}
   out[3]=rr*336*exposure;out[4]=gg*336*exposure;out[5]=bb*336*exposure;return out;
  }
  const pixScale=36;
  function bakeFloor(floor){const baseY=floorY(world,floor),zoneBoxes=(world.boxes||[]).filter(b=>objectFloor(b)===floor);const planarMin=(world.stair||typeof world.physical==='function') ? .20 : .4;let floors=zoneBoxes.filter(b=>b.kind==='floor'&&b.w>planarMin&&b.d>planarMin);let minx=Infinity,minz=Infinity,maxx=-Infinity,maxz=-Infinity;for(let b of floors){minx=Math.min(minx,b.x-b.w*.5);minz=Math.min(minz,b.z-b.d*.5);maxx=Math.max(maxx,b.x+b.w*.5);maxz=Math.max(maxz,b.z+b.d*.5);}if(!floors.length){minx=minz=-1;maxx=maxz=1;}minx-=1;minz-=1;maxx+=1;maxz+=1;const cells=Math.min(pixScale,1650/Math.max(maxx-minx,maxz-minz)),mw=Math.ceil((maxx-minx)*cells),mh=Math.ceil((maxz-minz)*cells),ao=new Float32Array(mw*mh),shade=new Uint8Array(mw*mh);ao.fill(1);
   const visits=(b,expand,f)=>{let x0=Math.max(0,Math.floor((b.x-b.w*.5-expand-minx)*cells)),x1=Math.min(mw-1,Math.ceil((b.x+b.w*.5+expand-minx)*cells)),z0=Math.max(0,Math.floor((b.z-b.d*.5-expand-minz)*cells)),z1=Math.min(mh-1,Math.ceil((b.z+b.d*.5+expand-minz)*cells));for(let z=z0;z<=z1;z++){let wz=minz+(z+.5)/cells;let k=z*mw+x0;for(let x=x0;x<=x1;x++,k++){let wx=minx+(x+.5)/cells;f(wx,wz,k);}}};
   for(let b of zoneBoxes){const localY=b.y-baseY;if(b.kind==='floor'||b.kind==='roof'||b.kind==='window'||b.kind==='sign'||b.kind==='board'||localY>5||localY+b.h*.5<.03)continue;if(b.kind==='light'){if(localY<2.8)continue;const e=1.6;visits(b,e,(x,z,k)=>{let dx=(x-b.x)/(b.w*.5+1.6),dz=(z-b.z)/(b.d*.5+1.6),v=Math.max(0,1-dx*dx-dz*dz);ao[k]+=v*v*.075;});continue;}const tall=b.kind==='wall'||b.kind==='door', bottom=localY-b.h*.5,expand=tall?.44:clamp(.17+Math.max(0,bottom)*.16,.19,.59),strength=tall?.24:bottom<.2?.24:bottom<.7?.13:.045;if(b.w+b.d<.08)continue;visits(b,expand,(x,z,k)=>{let dx=Math.max(0,Math.abs(x-b.x)-b.w*.5),dz=Math.max(0,Math.abs(z-b.z)-b.d*.5),u=Math.max(0,1-(dx*dx+dz*dz)/(expand*expand));ao[k]=Math.max(.63,ao[k]-u*u*strength);});}
   for(let z=0;z<mh;z++){let wz=minz+(z+.5)/cells,uz=wz*1.25,cz=Math.floor(uz),seamZ=Math.abs(uz-Math.round(uz));for(let x=0;x<mw;x++){let wx=minx+(x+.5)/cells,ux=wx*1.25,cx=Math.floor(ux),seamX=Math.abs(ux-Math.round(ux));let tile=(Math.imul(cx,92837111)^Math.imul(cz,689287499)),fleck=(Math.imul(x,16777619)^Math.imul(z,1442695));tile=(tile^(tile>>>13))>>>0;fleck=(fleck^(fleck>>>7))>>>0;const joints=.10*Math.max(0,1-Math.min(seamX,seamZ)/.026),noise=((fleck%19)-9)*.0008,grain=(tile%11-5)*.004;shade[z*mw+x]=clamp(Math.round(180*(ao[z*mw+x]*(1+grain-joints+noise))),75,235);}}
   let maps=[{data:shade.slice(),w:mw,h:mh,scale:cells}],original=shade.slice();for(let i=1;i<4;i++){const prev=maps[i-1],w=Math.ceil(prev.w/2),h=Math.ceil(prev.h/2);maps.push({data:new Uint8Array(w*h),w,h,scale:prev.scale/2});}
   function recomputeMips(){for(let i=1;i<maps.length;i++){let src=maps[i-1],dest=maps[i];for(let z=0;z<dest.h;z++)for(let x=0;x<dest.w;x++){let row=2*z*src.w,next=Math.min(row+src.w,(src.h-1)*src.w),cx=2*x,sx=Math.min(cx+1,src.w-1);dest.data[z*dest.w+x]=(src.data[row+cx]+src.data[row+sx]+src.data[next+cx]+src.data[next+sx]+2)>>2;}}}
   // Only the finest level needs dynamic contact shadows; every other level remains stable and anti-aliased.
   let previous=[],mappedDay=-1;function setDay(d){if(mappedDay===d.min)return;mappedDay=d.min;previous.length=0;original.set(shade);for(let pool of lightPools(windows,d).filter(p=>p.floor===floor)){visits({x:pool.x,z:pool.z,w:pool.rx*2,d:pool.rz*2},0,(x,z,k)=>{let v=Math.max(0,1-((x-pool.x)/pool.rx)**2-((z-pool.z)/pool.rz)**2);if(v>0){const boost=Math.round(v*v*d.poolStrength*180);original[k]=Math.min(250,original[k]+boost);}});}maps[0].data.set(original);recomputeMips();}function shadows(people){let data=maps[0].data;for(let k of previous)data[k]=original[k];previous.length=0;for(let b of people){if(!Number.isFinite(b.x)||!Number.isFinite(b.z))continue;visits({x:b.x+.14,z:b.z+.10,w:.64,d:.60},.48,(x,z,k)=>{let q=Math.max(0,1-((x-b.x)/.43)**2-((z-b.z)/.40)**2),body=Math.max(0,1-((x-b.x-.19)/.68)**2-((z-b.z-.13)/.57)**2);if(q>0||body>0){const s=clamp(Math.round(original[k]*(1-.24*q*q-.10*body*body)),0,255);if(s<data[k]){data[k]=s;previous.push(k);}}});}}
   return {maps,minx,minz,shadows,setDay};}
  const floorTextures=new Map();function floorTexture(id){if(!floorTextures.has(id))floorTextures.set(id,bakeFloor(id));return floorTextures.get(id);}
  // Generate physical wood grain and reusable procedural surfaces without network image dependencies.
  const woodTex=new Uint8Array(128*128);for(let z=0;z<128;z++)for(let x=0;x<128;x++){let u=x/128*Math.PI*2,v=z/128*Math.PI*2;woodTex[z*128+x]=clamp(Math.round(180+5*Math.sin(u*19+.8*Math.sin(v*2)+.55*Math.cos(v*5))+3*Math.sin(u*7+v*.5)),0,255);}
  const chalkTex={w:256,h:128,data:new Uint8Array(256*128)};for(let z=0;z<chalkTex.h;z++)for(let x=0;x<chalkTex.w;x++){const u=x/chalkTex.w,v=z/chalkTex.h,noise=((Math.imul(x+13,73856093)^Math.imul(z+7,19349663))>>>0)%11-5;let eraser=Math.max(0,1-((u-.35)/.31)**2-((v-.52+.017*Math.sin(u*19))/.22)**2)+.55*Math.max(0,1-((u-.77)/.22)**2-((v-.34)/.13)**2);let streak=.5+.5*Math.sin(v*93+4*Math.sin(u*11)+Math.cos(v*37));chalkTex.data[z*chalkTex.w+x]=clamp(Math.round(180+noise*.55+eraser*(4+8*streak)),0,255);}
  const mineralTex=new Uint8Array(64*64),roofTex=new Uint8Array(64*64);for(let z=0;z<64;z++)for(let x=0;x<64;x++){let k=z*64+x,H=((Math.imul(x+23,73856093)^Math.imul(z+11,19349663))>>>0)%19-9;let coarse=((Math.imul((x>>3)+3,83492791)^Math.imul((z>>3)+1,1299721))>>>0)%9-4;mineralTex[k]=180+Math.round(.38*H+.41*coarse);roofTex[k]=180+Math.round(.71*H+.56*coarse);}
  function boxEntry(b){const col=rgb(b.color),pal=palette(col),p=points(b),r=Math.hypot(...worldHalfExtents(b));let planarFloor=!b.rotX&&!b.rotZ&&b.kind==='floor'&&b.w>.20&&b.d>.20;let woody=!b.rotX&&!b.rotZ&&b.kind==='furniture'&&col[0]>col[2]*1.3&&col[1]>col[2]*1.12&&b.w>.28&&b.d>.25;let chalk=b.kind==='board'&&b.h>.55&&Math.max(b.w,b.d)>.80&&Math.min(b.w,b.d)<.22&&col[1]>col[0]*1.12&&col[1]>col[2]*1.03&&col[1]<.62;let shape=null;
   const leaf=isFoliage(b,col);
   if(!leaf&&b.shape){let data=[];if(shapeData(data,b,1,col))shape=indexMesh(data);}
   let q=faces.map(([localNormal,idx])=>{
    let n=turnBox(localNormal,b);
    let base=b.kind==='light'?1.24:b.kind==='roof'&&n[1]<-.8?.91:light(n),
     type=planarFloor&&n[1]>.8?'floor':woody&&n[1]>.8?'wood':chalk&&n[1]===0&&(Math.abs(n[0])>.7?b.d>b.w:b.w>b.d)?'chalk':b.kind==='roof'&&n[1]>.25&&b.w*b.d>.7?'roofGrain':b.kind==='wall'&&Math.abs(n[1])<.22&&b.h>1.5&&Math.max(b.w,b.d)>1.1?'plaster':'shade';
    if(b.kind==='window')base+=.065;
    const fade=(b.kind==='wall'||b.kind==='door'||b.kind==='board')?.14:b.kind==='furniture'?.09:.035,
     glass=b.kind==='window'&&col[2]>.5&&col[1]>col[0]*1.12;
    let levels=n[1]===0?idx.map(v=>glass?((v&2)?208:156)+(v&1?5:-5):180-180*fade*((v&2)?0:1)):idx.map(()=>180);
    if(lighting?.enabled&&b.kind!=='light'){
     if(type==='shade'||type==='roofGrain'||type==='plaster'){
      levels=levels.map((level,i)=>Math.round(clamp(level*broadLight(n,p[idx[i]],b),0,255)));base=b.kind==='window'?1.065:1;
     }else{
      const center=[b.x,b.y,b.z];base=Math.round(broadLight(n,center,b)*100)/100;
     }
    }
    return {n,idx,type,pal:palette(col,base),levels,plane:b.y+b.h*.5};
   });return{b,p,r,col,pal,shape,woody,meshes:leaf?[null,null,null]:null,faces:q};}
  const baked=groups.map(g=>({g,boxes:g.boxes.map(boxEntry)}));
  function indexMesh(data,actor=false){const map=new Map(),verts=[],indices=[];
   // A compact fixed-width UTF-16 key replaces twelve decimal-format allocations/vertex.
   // Preserve the five decimal places used for position, unit normal, pigment and rig data.
   for(let i=0;i<data.length;i+=stride){let key='';for(let j=0;j<stride;j++){const v=Math.round(data[i+j]*1e5);key+=String.fromCharCode(v>>>16,v&65535);}let id=map.get(key);if(id===undefined){id=verts.length;map.set(key,id);verts.push(data.slice(i,i+stride));}indices.push(id);}
   const tris=[];for(let i=0;i<indices.length;i+=3){const ids=[indices[i],indices[i+1],indices[i+2]];if(actor){tris.push(ids);continue;}let a=verts[ids[0]],b=verts[ids[1]],c=verts[ids[2]],col=[(a[6]+b[6]+c[6])/3,(a[7]+b[7]+c[7])/3,(a[8]+b[8]+c[8])/3];tris.push({ids,col,kind:a[9]});}return{verts,tris};}
  const personCache=new Map(),badgeTex=markerBitmap(),badgeTextures=new Map();let personCacheCost=0;
  function personLOD(level,p,i,a){const key=characterKey(p,i,a)+':'+level;let row=personCache.get(key);if(row){personCache.delete(key);personCache.set(key,row);return row;}const source=characterMesh(p,i,characterDetails[level],a),mesh=indexMesh(source.mesh,true),cost=mesh.verts.length*144+mesh.tris.length*80;
   while(personCache.size&&(personCache.size>=24||personCacheCost+cost>28*1024*1024)){const [k,v]=personCache.entries().next().value;personCache.delete(k);personCacheCost-=v.cost;}row={...mesh,profile:source.profile,scale:source.scale,cost};personCache.set(key,row);personCacheCost+=cost;return row;}
  const labelTex=[];function labelGeometry(s){let n=s.normal||{x:0,z:-1},len=Math.hypot(n.x,n.z)||1,nx=n.x/len,nz=n.z/len,w=s.width||1.7,h=s.height||.38,rx=-nz*w/2,rz=nx*w/2;return [[s.x-rx+nx*.022,s.y-h/2,s.z-rz+nz*.022,0,1],[s.x+rx+nx*.022,s.y-h/2,s.z+rz+nz*.022,1,1],[s.x+rx+nx*.022,s.y+h/2,s.z+rz+nz*.022,1,0],[s.x-rx+nx*.022,s.y+h/2,s.z-rz+nz*.022,0,0]];}
  if(typeof document!=='undefined'&&signs.length){const el=document.createElement('canvas'),ct=el.getContext('2d');if(ct&&ct.getImageData){for(let s of signs){let w=384,h=clamp(Math.round(w*(s.height||.38)/(s.width||1.7)),32,240);el.width=w;el.height=h;ct.fillStyle=s.bg||'#235f62';ct.fillRect(0,0,w,h);ct.fillStyle=s.color||'#fff';ct.textAlign='center';ct.textBaseline='middle';let font=h*.65;ct.font='bold '+font+'px system-ui, sans-serif';font=Math.floor(Math.min(font,font*(w-22)/Math.max(1,ct.measureText(s.text).width)));ct.font='bold '+Math.max(7,font)+'px system-ui, sans-serif';ct.fillText(s.text,w/2,h/2,w-18);let d=ct.getImageData(0,0,w,h);labelTex.push({s,w,h,data:new Uint32Array(d.data.buffer),p:labelGeometry(s)});}}}
  if(typeof document!=='undefined'){const el=document.createElement('canvas'),ct=el.getContext('2d');if(ct&&ct.getImageData){el.width=384;el.height=106;for(const badge of staffBadges(world)){paintStaffBadge(ct,0,0,el.width,el.height,badge.name);try{const d=ct.getImageData(0,0,el.width,el.height);if(d.data.length===el.width*el.height*4)badgeTextures.set(badge.key,{w:el.width,h:el.height,data:new Uint32Array(d.data.buffer)});}catch(e){}}}}
  function alloc(w,h){if(w===W&&h===H)return;W=w;H=h;surface.width=w;surface.height=h;img=sc.createImageData(w,h);bits=new Uint32Array(img.data.buffer);depth=new Float32Array(w*h);}
  function render(cam,people=[],time=0){if(ended||!cam||![cam.x,cam.y,cam.z,cam.yaw].every(Number.isFinite))return;const start=clock(),profile=prefs.profile(),reduced=prefs.getReducedMotion(),floor=floorAt(world,cam),baseY=floorY(world,floor);const allActors=people;people=people.filter(p=>p&&floorVisible(world,cam,floorAt(world,p),floor));if(activeQuality!==prefs.getQuality()){activeQuality=prefs.getQuality();adaptive=1;avgMs=15;frames=0;}if(day.min!==prefs.daylight().min){day=prefs.daylight();for(const item of palettes.values())tintPalette(item);tintActors();}resize();let CW=Math.max(2,canvas.width||2),CH=Math.max(2,canvas.height||2),targetW=Math.round(profile.w*adaptive),targetH=Math.round(profile.h*adaptive),scl=Math.min(1,targetW/CW,targetH/CH);alloc(Math.max(2,Math.round(CW*scl)),Math.max(2,Math.round(CH*scl)));
   const aspect=W/H,k=H/(2*Math.tan(fov/2)),sx=Math.sin(cam.yaw),cx=Math.cos(cam.yaw),sp=Math.sin(cam.pitch||0),cp=Math.cos(cam.pitch||0),tanf=W/(2*k),tanV=H/(2*k);
   depth.fill(0);for(let y=0;y<H;y++){const slope=(H*.5-y-.5)/k,rayY=(sp+slope*cp)/Math.sqrt(1+slope*slope),t=clamp((rayY+.075)/.845,0,1),f=t*t*(3-2*t);bits.fill(rgba(255*(day.low[0]+(day.top[0]-day.low[0])*f),255*(day.low[1]+(day.top[1]-day.low[1])*f),255*(day.low[2]+(day.top[2]-day.low[2])*f)),y*W,(y+1)*W);}
   const frameFloorTextures=new Map();function frameFloorTexture(id){let tex=frameFloorTextures.get(id);if(!tex){tex=floorTexture(id);tex.setDay(day);tex.shadows(people.filter(p=>floorAt(world,p)===id));frameFloorTextures.set(id,tex);}return tex;}
   // Floor lightmaps are generated on first visible floor surface.
   const project=(p,g=180,u=0,v=0)=>{let dx=p[0]-cam.x,dy=p[1]-cam.y,dz=p[2]-cam.z,h=dx*sx+dz*cx;return [dx*cx-dz*sx,dy*cp-h*sp,h*cp+dy*sp,g,u,v];};
   const screen=p=>{let iz=1/p[2];return [W*.5+k*p[0]*iz,H*.5-k*p[1]*iz,iz,p[3]*iz,p[4]*iz,p[5]*iz];};
   function clip(poly){let n=poly.length,behind=0;for(let p of poly)if(p[2]<near)behind++;if(!behind)return poly;if(behind===n)return [];const ret=[];for(let i=0;i<n;i++){let p=poly[i],q=poly[(i+1)%n],a=p[2]>=near,b=q[2]>=near;if(a)ret.push(p);if(a!==b){let u=(near-p[2])/(q[2]-p[2]);ret.push([p[0]+u*(q[0]-p[0]),p[1]+u*(q[1]-p[1]),near,p[3]+u*(q[3]-p[3]),p[4]+u*(q[4]-p[4]),p[5]+u*(q[5]-p[5])]);}}return ret;}
   function triangle(a,b,c,mat){let ar=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(ar)<.016)return;if(a[1]>b[1])[a,b]=[b,a];if(b[1]>c[1])[b,c]=[c,b];if(a[1]>b[1])[a,b]=[b,a];const begin=Math.max(0,Math.ceil(a[1]-.5)),end=Math.min(H-1,Math.floor(c[1]-.5));if(end<begin)return;const pal=mat.pal,type=mat.type;
    function half(beg,last,s,e){if(beg>last||Math.abs(e[1]-s[1])<.0000001||Math.abs(c[1]-a[1])<.0000001)return;let d1=1/(c[1]-a[1]),d2=1/(e[1]-s[1]),dx1=(c[0]-a[0])*d1,dx2=(e[0]-s[0])*d2,dz1=(c[2]-a[2])*d1,dz2=(e[2]-s[2])*d2,dg1=(c[3]-a[3])*d1,dg2=(e[3]-s[3])*d2,du1=(c[4]-a[4])*d1,du2=(e[4]-s[4])*d2,dv1=(c[5]-a[5])*d1,dv2=(e[5]-s[5])*d2,dy1=beg+.5-a[1],dy2=beg+.5-s[1];let leftX=a[0]+dx1*dy1,rightX=s[0]+dx2*dy2,z1=a[2]+dz1*dy1,z2=s[2]+dz2*dy2,g1=a[3]+dg1*dy1,g2=s[3]+dg2*dy2,u1=a[4]+du1*dy1,u2=s[4]+du2*dy2,v1=a[5]+dv1*dy1,v2=s[5]+dv2*dy2;
      for(let y=beg;y<=last;y++,leftX+=dx1,rightX+=dx2,z1+=dz1,z2+=dz2,g1+=dg1,g2+=dg2,u1+=du1,u2+=du2,v1+=dv1,v2+=dv2){const flip=leftX>rightX,l=flip?rightX:leftX,r=flip?leftX:rightX;let lz=flip?z2:z1,rz=flip?z1:z2,lg=flip?g2:g1,rg=flip?g1:g2;const width=r-l;if(width<.0001)continue;const ix=Math.max(0,Math.ceil(l-.5)),ex=Math.min(W-1,Math.floor(r-.5));if(ix>ex)continue;const step=(ix+.5-l),inv=1/width,dz=(rz-lz)*inv,dg=(rg-lg)*inv;let z=lz+dz*step,g=lg+dg*step,idx=y*W+ix;
       if(type==='floor'||type==='wood'){
        let rayY=(H*.5-y-.5)/k,t=(mat.plane-cam.y)/(sp+rayY*cp);if(t<=0||!Number.isFinite(t))continue;const a0=(ix+.5-W*.5)/k,az=(cp-rayY*sp),wx=cam.x+t*(sx*az+a0*cx),wz=cam.z+t*(cx*az-a0*sx),vx=t*cx/k,vz=-t*sx/k;
        if(type==='floor'){const cutoff=profile.level===2?1.32:profile.level===0?.85:1,lev=t>22*cutoff?3:t>13*cutoff?2:t>8.5*cutoff?1:0,ft=mat.floorTex,texture=ft.maps[lev],sample=texture.data,tw=texture.w,th=texture.h,d=texture.scale;let u=(wx-ft.minx)*d-.5,v=(wz-ft.minz)*d-.5,du=vx*d,dv=vz*d;for(let x=ix;x<=ex;x++,idx++,z+=dz,u+=du,v+=dv){if(z<=depth[idx])continue;depth[idx]=z;let mx=Math.floor(u),mz=Math.floor(v),b=180;if(mx>=0&&mz>=0&&mx<tw-1&&mz<th-1){let p=mz*tw+mx;if(profile.level===0)b=sample[p];else{let f=u-mx,h=v-mz,lo=sample[p]+(sample[p+1]-sample[p])*f,hi=sample[p+tw]+(sample[p+tw+1]-sample[p+tw])*f;b=(lo+(hi-lo)*h)|0;}}bits[idx]=pal[b];}}
        else{let u=wx*45,v=wz*31,du=vx*45,dv=vz*31;for(let x=ix;x<=ex;x++,idx++,z+=dz,u+=du,v+=dv){if(z<=depth[idx])continue;depth[idx]=z;bits[idx]=pal[profile.level>0&&t<(profile.level===2?20:13)?woodTex[((v|0)&127)*128+((u|0)&127)]:180];}}
       }else if(type==='label'||type==='chalk'){const tex=mat.tex,b=flip?u2:u1,t=flip?u1:u2,bl=flip?v2:v1,tr=flip?v1:v2,ud=(t-b)*inv,vd=(tr-bl)*inv;let u=b+ud*step,v=bl+vd*step;for(let x=ix;x<=ex;x++,idx++,z+=dz,u+=ud,v+=vd){if(z<=depth[idx])continue;let iz=1/z,tx=clamp((u*iz*tex.w)|0,0,tex.w-1),ty=clamp((v*iz*tex.h)|0,0,tex.h-1);depth[idx]=z;bits[idx]=type==='chalk'?pal[tex.data[ty*tex.w+tx]]:tex.data[ty*tex.w+tx];}}
       else if(type==='plaster'||type==='roofGrain'){const tex=type==='plaster'?mineralTex:roofTex,ub=flip?u2:u1,ut=flip?u1:u2,vb=flip?v2:v1,vt=flip?v1:v2,ud=(ut-ub)*inv,vd=(vt-vb)*inv;let u=ub+ud*step,v=vb+vd*step;for(let x=ix;x<=ex;x++,idx++,z+=dz,u+=ud,v+=vd){if(z<=depth[idx])continue;depth[idx]=z;let lev=180;if(z>.10){const iz=1/z,grain=tex[(Math.floor(v*iz)&63)*64+(Math.floor(u*iz)&63)];lev=180+Math.round((grain-180)*Math.min(1,(z-.1)*8));}bits[idx]=pal[clamp(Math.round(g/z)+lev-180,0,255)];}}
       else if(type==='actor'){const ub=flip?u2:u1,ut=flip?u1:u2,vb=flip?v2:v1,vt=flip?v1:v2,ud=(ut-ub)*inv,vd=(vt-vb)*inv;let u=ub+ud*step,v=vb+vd*step;const red=atone[0],green=atone[1],blue=atone[2];for(let x=ix;x<=ex;x++,idx++,z+=dz,g+=dg,u+=ud,v+=vd){if(z<=depth[idx])continue;depth[idx]=z;const iz=1/z;bits[idx]=0xff000000|(red[clamp(g*iz+.5|0,0,511)])|(green[clamp(u*iz+.5|0,0,511)]<<8)|(blue[clamp(v*iz+.5|0,0,511)]<<16);}}
       else if(type==='flat'){const co=pal[mat.level];for(let x=ix;x<=ex;x++,idx++,z+=dz){if(z<=depth[idx])continue;depth[idx]=z;bits[idx]=co;}}
       else{for(let x=ix;x<=ex;x++,idx++,z+=dz,g+=dg){if(z<=depth[idx])continue;depth[idx]=z;bits[idx]=pal[clamp((g/z)|0,0,255)];}}
      }
    }
    let mid=Math.ceil(b[1]-.5);half(begin,Math.min(end,mid-1),a,b);half(Math.max(begin,mid),end,b,c);
   }
   function poly(p,mat){const v=clip(p);if(v.length<3)return;let pp=v.map(screen);if(pp.every(v=>v[0]<0)||pp.every(v=>v[0]>W)||pp.every(v=>v[1]<0)||pp.every(v=>v[1]>H))return;for(let i=1;i<pp.length-1;i++)triangle(pp[0],pp[i],pp[i+1],mat);}
   function sphereVisible(pc,r){return !(pc[2]<near-r||pc[2]>85+r||Math.abs(pc[0])>Math.max(near,pc[2])*tanf+r*(1+tanf)||Math.abs(pc[1])>Math.max(near,pc[2])*tanV+r*(1+tanV));}
   function shadeStaticMesh(mesh,obj){
    if(!mesh.shades)mesh.shades=mesh.verts.map(v=>clamp(Math.round(180*broadLight(v.slice(3,6),v,obj.b)*(.9+.08*v[10])),0,255));
    return mesh.shades;
   }
   function drawFoliage(obj,level){if(!obj.meshes[level]){let data=[];foliage(data,obj.b,obj.col,[.65,1,1.38][level]);obj.meshes[level]=indexMesh(data);}const mesh=obj.meshes[level];let levels=shadeStaticMesh(mesh,obj),projected=mesh.verts.map((v,i)=>project(v,levels[i]));let mat={pal:obj.pal,type:'shade'};for(let tri of mesh.tris){let ids=tri.ids,vs=ids.map(id=>mesh.verts[id]);let n=vs[0],s=n[3]*(cam.x-n[0])+n[4]*(cam.y-n[1])+n[5]*(cam.z-n[2]);if(s<-.6)continue;poly(ids.map(i=>projected[i]),mat);}}
   function drawShape(obj){
    const mesh=obj.shape,levels=shadeStaticMesh(mesh,obj),projected=mesh.verts.map((v,i)=>project(v,levels[i]));
    const shade={pal:obj.pal,type:'shade'};
    for(const t of mesh.tris){
     const [a,b,c]=t.ids.map(id=>mesh.verts[id]), ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],
           vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
     // Geometric (not smooth vertex) normal gives correct culling on curved legs.
     const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
     if(nx*(cam.x-a[0])+ny*(cam.y-a[1])+nz*(cam.z-a[2])<0)continue;
     const top=obj.woody&&a[4]>.999&&b[4]>.999&&c[4]>.999;
     const mat=top?{pal:palette(obj.col,broadLight([0,1,0],a,obj.b)),type:'wood',plane:a[1]}:shade;
     poly(t.ids.map(id=>projected[id]),mat);
    }
   }
   function drawBox(entry,pc){const {b,p,r}=entry;if(!sphereVisible(pc,r)||(b.w+b.h+b.d<.38&&pc[2]>30))return;if(entry.shape){drawShape(entry);return;}if(entry.meshes){drawFoliage(entry,pc[2]>profile.foliageDist?0:profile.level);return;}for(let f of entry.faces){let n=f.n,v=p[f.idx[0]];if(n[0]*(cam.x-v[0])+n[1]*(cam.y-v[1])+n[2]*(cam.z-v[2])<0)continue;let pts=f.idx.map((j,i)=>{const a=p[j],wall=f.type==='plaster',roof=f.type==='roofGrain';return project(a,f.levels[i],wall?(Math.abs(n[0])>.7?a[2]:a[0])*42:roof?a[0]*52:Math.abs(n[0])>.7?(a[2]-b.z)/b.d+.5:(a[0]-b.x)/b.w+.5,wall?a[1]*42:roof?a[2]*52:.5-(a[1]-b.y)/b.h);});const material=(f.type==='chalk'||f.type==='plaster'||f.type==='roofGrain')&&profile.level===0?'shade':f.type;const type=material==='shade'&&f.levels[0]===f.levels[1]&&f.levels[1]===f.levels[2]&&f.levels[2]===f.levels[3]?'flat':material;poly(pts,{pal:f.pal,type,level:f.levels[0],plane:f.plane,tex:type==='chalk'?chalkTex:null,floorTex:type==='floor'?frameFloorTexture(objectFloor(b)):null});}}
   // Front-to-back draw order minimizes software shading work hidden behind nearby objects.
   const draw=[];for(let row of baked){if(!floorVisible(world,cam,row.g.floor,floor)||!visible(row.g,cam,aspect))continue;for(let entry of row.boxes){const b=entry.b,pc=project([b.x,b.y,b.z]);if(!sphereVisible(pc,entry.r))continue;const dd=Math.max(0,Math.abs(cam.x-b.x)-b.w/2)**2+Math.max(0,Math.abs(cam.z-b.z)-b.d/2)**2+Math.max(0,Math.abs(cam.y-b.y)-b.h/2)**2;draw.push({entry,pc,dd});}}draw.sort((a,b)=>a.dd-b.dd);for(let item of draw)drawBox(item.entry,item.pc);
   // Conservative CPU-only occlusion for distant figures: the minimum covered depth in each
   // 16px tile must conceal the entire projected bounding cube. Holes, doors and sky prevent a skip.
   let occlusion=null;function hiddenActor(pc,r){if(pc[2]<7.5||pc[2]-r<=near)return false;if(!occlusion){let tile=16,tw=Math.ceil(W/tile),th=Math.ceil(H/tile),data=new Float32Array(tw*th);for(let tz=0;tz<th;tz++)for(let tx=0;tx<tw;tx++){let lo=Infinity,endY=Math.min(H,(tz+1)*tile),endX=Math.min(W,(tx+1)*tile);for(let y=tz*tile;y<endY&&lo>0;y++)for(let x=tx*tile,idx=y*W+x;x<endX;x++,idx++){lo=Math.min(lo,depth[idx]);if(lo===0)break;}data[tz*tw+tx]=lo;}occlusion={tile,tw,th,data};}let zn=pc[2]-r,zf=pc[2]+r,x0=pc[0]-r,x1=pc[0]+r,y0=pc[1]-r,y1=pc[1]+r,left=W*.5+k*Math.min(x0/zn,x0/zf,x1/zn,x1/zf),right=W*.5+k*Math.max(x0/zn,x0/zf,x1/zn,x1/zf),top=H*.5-k*Math.max(y0/zn,y0/zf,y1/zn,y1/zf),bottom=H*.5-k*Math.min(y0/zn,y0/zf,y1/zn,y1/zf),q=occlusion;let tx0=clamp(Math.floor(left/q.tile),0,q.tw-1),tx1=clamp(Math.floor(right/q.tile),0,q.tw-1),ty0=clamp(Math.floor(top/q.tile),0,q.th-1),ty1=clamp(Math.floor(bottom/q.tile),0,q.th-1),limit=1/zn+.000012;for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++)if(q.data[ty*q.tw+tx]<=limit)return false;return true;}
   for(let i=0;i<people.length;i++){let n=people[i];if(!Number.isFinite(n.x)||!Number.isFinite(n.z))continue;let id=n.id||i;let index=profileIndex(n,i),st=motionState(old.get(id)||{x:n.x,z:n.z,ph:index*2.7,a:0,stamp:start},n,start,reduced);old.set(id,st);const actorLevel=floorAt(world,n),personY=Number.isFinite(n.y)?n.y:floorY(world,actorLevel);let cent=project([n.x,personY+.87,n.z]);if(!sphereVisible(cent,1.25)||cent[2]>45||(!world.stair&&typeof world.physical!=='function'&&hiddenActor(cent,1.25)))continue;const char=profileForSnack(n,i),mesh=personLOD(characterLOD(cent[2],profile.level,true),n,i,char);
    const yaw=n.yaw||0,cy=Math.cos(yaw),sy=Math.sin(yaw),coat=mesh.profile?[1,1,1]:rgb(n.color||'#6d9490'),amp=st.a,ph=st.ph,scale=mesh.scale,teacher=characterGrip(n,mesh.profile),expr=actorExpression(time,index,amp,reduced,teacher,ph),snack=snackPose(n,mesh.profile,time,index,amp,reduced),bite=nativeBite(n,mesh.profile,time,reduced),boneRot=gaitRotations(ph,amp,teacher,snack,bite),bob=expr[3],head=headContext(mesh.profile?headPose(time,index,amp,reduced):[0,0]);let hx=cam.x-n.x,hy=cam.y-(personY+1.0),hz=cam.z-n.z,hl=Math.hypot(hx,hy,hz)||1;const viewDir=[hx/hl,hy/hl,hz/hl];hx=viewDir[0]-.5326;hy=viewDir[1]+.6389;hz=viewDir[2]-.5551;hl=Math.hypot(hx,hy,hz)||1;const halfLight=[hx/hl,hy/hl,hz/hl];
    const room=lighting?.enabled?lighting.sample(actorLevel,n.x,n.z):null,exposure=room?.[2]?(.92+.12*room[0]+.12*room[1]*day.alt):1;
    const pv=[],nv=[],worldV=[];for(let v of mesh.verts){const br=boneRot[v[11]|0],b=v[11],p=[v[0],v[1],v[2]],normal=[v[3],v[4],v[5]];if(v[9]===22)p[1]=1.61+(p[1]-1.61)*(1-.91*expr[0]);else if(v[9]===23)p[1]+=.003*expr[0];if(b){if(b===4&&bite>0)p[0]-=.35*bite*smooth((1.37-p[1]-.10)/.40);let t=clamp((br[5]+.055-p[1])/.11,0,1);t=t*t*(3-2*t);let bc=1+(br[3]-1)*t,bs=br[4]*t,yy=p[1]-br[5];p[1]=br[5]+bc*yy-bs*p[2];p[2]=bs*yy+bc*p[2];yy=normal[1];normal[1]=bc*yy-bs*normal[2];normal[2]=bs*yy+bc*normal[2];const q=p[1]-br[2];p[1]=br[2]+q*br[0]-p[2]*br[1];p[2]=q*br[1]+p[2]*br[0];yy=normal[1];normal[1]=br[0]*yy-br[1]*normal[2];normal[2]=br[1]*yy+br[0]*normal[2];if(b===4&&snack)turnSnack(p,normal,snack);}applyHeadPose(p,normal,v[9],b,head);let breath=clamp((p[1]-.62)/.73,0,1);breath=breath*breath*(3-2*breath)*expr[1];const pp=[n.x+scale*(cy*p[0]+sy*p[2]),personY+scale*(p[1]+bob+breath),n.z+scale*(cy*p[2]-sy*p[0])],nn=[cy*normal[0]+sy*normal[2],normal[1],cy*normal[2]-sy*normal[0]];worldV.push(pp);nv.push(nn);pv.push(actorRGB(project(pp),nn,v,halfLight,viewDir,profile.level,coat,exposure));}
    for(let ids of mesh.tris){const n0=nv[ids[0]],v0=worldV[ids[0]],nz=n0[0]*(cam.x-v0[0])+n0[1]*(cam.y-v0[1])+n0[2]*(cam.z-v0[2]);if(nz<-.22*cent[2])continue;poly(ids.map(id=>pv[id]),{type:'actor'});}
   }
   for(const note of scenePaper(world,cam,people,allActors,time,reduced,paperCache,trail))paperQuads(note,cam,(quad,n,col)=>{
    const level=clamp(Math.round(180*light(n)),0,255);poly(quad.map(p=>project(p,level)),{pal:palette(col),type:'flat',level});
   });
   // Glyphs are painted onto the actual depth-tested plate, with perspective-correct UVs.
   for(let t of labelTex){const s=t.s;if(!floorVisible(world,cam,objectFloor(s),floor))continue;const n=s.normal||{x:0,z:-1},q=project([s.x,s.y,s.z]);if(q[2]<.12||q[2]>32||(cam.x-s.x)*n.x+(cam.z-s.z)*n.z<.035)continue;poly(t.p.map(p=>project(p,180,p[3],p[4])),{type:'label',tex:t});}
   for(let mark of markerCandidates(people,cam,baseY)){const tex=badgeTextures.get(teacherKey(mark.p))||badgeTextures.get('generic-kadra')||badgeTex;poly(mark.quad.map(p=>project(p,180,p[3],p[4])),{type:'label',tex});}
   sc.putImageData(img,0,0);
   if(!labelTex.length){for(const s of signs){if(!floorVisible(world,cam,objectFloor(s),floor))continue;let n=s.normal||{x:0,z:-1},q=project([s.x,s.y,s.z]);if(q[2]<.25||q[2]>19||((cam.x-s.x)*n.x+(cam.z-s.z)*n.z)<.09)continue;let pp=screen(q),x=Math.round(pp[0]),y=Math.round(pp[1]);if(x<1||x>=W-1||y<1||y>=H-1||depth[y*W+x]>1/Math.max(.05,q[2]-.11))continue;let fs=Math.min(48,(s.height||.36)*k/q[2]*.61);if(fs<4)continue;sc.font='bold '+fs+'px sans-serif';sc.textAlign='center';sc.textBaseline='middle';sc.fillStyle=s.color||'#fff';sc.fillText(s.text,x,y,(s.width||1.7)*k/q[2]*.94);}}
   if(surface!==canvas){ctx.imageSmoothingEnabled=true;if('imageSmoothingQuality'in ctx)ctx.imageSmoothingQuality=profile.level===0?'medium':'high';ctx.drawImage(surface,0,0,canvas.width,canvas.height);}const elapsed=clock()-start;avgMs=avgMs*.92+elapsed*.08;if(++frames%28===0){if(avgMs>profile.goal)adaptive=Math.max(profile.min,adaptive*.89);else if(avgMs<profile.goal*.58)adaptive=Math.min(profile.max,adaptive*1.065);}
  }
  return {mode:'Canvas 3D',getQuality:()=>prefs.getQuality(),setQuality(name){let value=prefs.setQuality(name);if(!ended)resize();return value;},getReducedMotion:()=>prefs.getReducedMotion(),setReducedMotion(value){return prefs.setReducedMotion(value);},getDaylight:()=>prefs.getDaylight(),setDaylight(value){return prefs.setDaylight(value);},resize(){if(!ended)resize();},render,renderFrame(c,people,time){if(ended||!c||![c.x,c.y,c.z,c.yaw].every(Number.isFinite))return 'unavailable';render(c,people,time);return 'drawn';},dispose(){ended=true;old.clear();paperCache.clear();trail.clear();palettes.clear();floorTextures.clear();badgeTextures.clear();personCache.clear();personCacheCost=0;bits=depth=img=null;labelTex.length=0;baked.length=0;if(surface!==canvas)surface.width=surface.height=1;}};}
 global.SchoolRenderer=Object.freeze({create:createCanvas,inspectCharacterMesh:(npc,detail=1,index=0)=>characterMesh(npc,index,detail,profileForSnack(npc,index)),inspectSnackPose:(npc,time=0,amp=0,reduced=false,index=0)=>snackPose(npc,profileForSnack(npc,index),time,index,amp,reduced),inspectFallingNotes:(npc,time=0,reduced=false,index=0)=>{if(reduced||![npc?.x,npc?.z].every(Number.isFinite))return [];const stamp=cashClock(npc,time,profileIndex(npc,index));if(!stamp)return [];const origin=cashOrigin(npc,appearance(npc,index),0,index);return [0,1,2].map(i=>paperPlane(origin,stamp.phase-.25-i*.15,i)).filter(Boolean);},inspectBanknoteTrail:createBanknoteTrail,inspectCosmeticMotion:(npc,time=0,reduced=false)=>[nativeBite(npc,profileForSnack(npc,0),time,reduced),-1],inspectIndexedMesh:indexTriangleData,inspectHeadPose:headPose,inspectHeadTransform:(pos,normal,kind,bone,pose)=>{const p=pos.slice(),n=normal.slice();applyHeadPose(p,n,kind,bone,headContext(pose));return {p,n};},inspectLighting:world=>createSceneLighting(world,windowSources(world))?.stats()||[]});
})(typeof window!=='undefined'?window:globalThis);
