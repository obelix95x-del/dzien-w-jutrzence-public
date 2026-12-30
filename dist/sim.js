/* Szkoła Jutrzenka • fikcyjny rozkład i prywatny dzienniczek gracza */
(function(root){
  'use strict';
  const VERSION=2, KEY='szkola-jutrzenka.sim.v2', PREV='szkola-jutrzenka.sim.v1', HOMEWORK_XP=4;
  const labels=Object.freeze({
    math:'Matematyka',physics:'Fizyka',polish:'Język polski',english:'Język angielski',
    chemistry:'Chemia',biology:'Biologia',geography:'Geografia',history:'Historia',
    it:'Informatyka',pe:'Wychowanie fizyczne',art:'Plastyka',music:'Muzyka',civics:'Wiedza o społeczeństwie',
    german:'Język niemiecki',technology:'Technika',religion:'Religia – kultura i tradycje'
  });
  // This is a fictional learning week, not a local school's timetable.
  const cycle=[
    ['math','polish','physics','english','pe'],
    ['english','chemistry','math','history','art'],
    ['polish','geography','it','biology','music'],
    ['physics','english','civics','chemistry','pe'],
    ['biology','math','polish','history','it']
  ];
  const starts=['08:00','08:55','09:50','10:55','11:50'];
  const ends=['08:45','09:40','10:35','11:40','12:35'];
  const days=['Poniedziałek','Wtorek','Środa','Czwartek','Piątek'];
  // The school clock is a fictional, user-controlled day: four breaks, including
  // a longer breakfast/rest break. No activity is compulsory or tied to real time.
  const breaks=[
    {title:'Krótka przerwa',description:'Odpocznij lub przygotuj się do kolejnej lekcji.'},
    {title:'Krótka przerwa',description:'Możesz porozmawiać albo spokojnie przejść do następnej sali.'},
    {title:'Dłuższa przerwa śniadaniowa',description:'Czas na śniadanie, bibliotekę lub odpoczynek. Możesz zakończyć przerwę, kiedy chcesz.'},
    {title:'Krótka przerwa',description:'Ostatnia chwila odpoczynku przed kolejną lekcją.'}
  ];
  const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
  const duration=(a,b)=>minutes(b)-minutes(a);

  const activities={
    library:'Wpis z biblioteki trafił do dzienniczka.',
    gym:'Rozgrzewka zaliczona.',
    notice:'Ogłoszenia przeczytane.',
    snack:'Czas na drugie śniadanie.',
    rest:'Chwila odpoczynku zaliczona.',
    desk:'Plan pracy uporządkowany.',
    entrance:'Witaj w szkole!',
    npc:'Rozmowa wpisana do dzienniczka.',
    circuit:'Ćwiczenie z obwodem zapisane.',
    'library-practical':'Ćwiczenie w bibliotece zapisane.',
    'english-practical':'Ćwiczenie językowe zapisane.',
    'canteen-practical':'Ćwiczenie w stołówce zapisane.',
    'teacher-help':'Dobrowolne ćwiczenie z pomocą zapisane.',
    playground:'Dobrowolna rekreacja na placu zabaw zapisana.'
  };
  const breakKinds=['library','gym','snack','rest','library-practical','canteen-practical','playground'];
  const badges=[
    ['first','Pierwszy wpis','Ukończ swoją pierwszą lekcję.'],
    ['perfect','Bez skreśleń','Zdobądź komplet poprawnych odpowiedzi.'],
    ['broad','Szerokie horyzonty','Ukończ lekcje z pięciu różnych przedmiotów.'],
    ['week','Pełny tydzień','Ukończ co najmniej jedną lekcję podczas pięciu różnych dni.'],
    ['club','Aktywna przerwa','Skorzystaj z trzech różnych aktywności dodatkowych.'],
    ['dayGoals','Dzień z dobrym rytmem','Ukończ trzy opcjonalne cele podczas jednego dnia.']
  ];
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const knownSubject=id=>typeof id==='string'&&own(labels,id);
  const integer=(n,min,max,def)=>Number.isSafeInteger(n)&&n>=min&&n<=max?n:def;
  const validId=s=>typeof s==='string' && s.length>0 && s.length<=120&&!/[\x00-\x1f]/.test(s);
  const validNPC=id=>typeof id==='string' && /^[a-zA-Z0-9._:-]{1,80}$/.test(id);
  const ownDay=(v,max)=>typeof v==='string' && String(Number(v))===v && integer(Number(v),1,max,0)>0;
  const dict=()=>Object.create(null);
  function fresh(){return {version:VERSION,day:1,period:0,phase:'lesson',xp:0,grades:[],completed:dict(),activities:dict(),attendance:dict(),breakActivities:dict(),breakVisits:dict(),npcVisits:dict(),homework:dict(),reviewEvidence:dict(),mode:'school'};}
  function grade(c,t){return c===t?6:c*100>=t*85?5:c*100>=t*70?4:c*100>=t*50?3:c*100>=t*30?2:1;}
  function slot(day,sub,id){return day+'|'+sub+'|'+id;}
  function homeworkId(day,period){return 'hw-'+day+'-'+(period+1);}
  function homeworkEntry(h,key,n){
    if(!h||typeof h!=='object'||Array.isArray(h)||h.id!==key||!integer(h.day,1,n.day,0)||integer(h.period,0,4,-1)<0||
      key!==homeworkId(h.day,h.period)||!validId(h.lessonId)||h.subject!==cycle[(h.day-1)%5][h.period]||
      !own(n.attendance,h.day+'|'+h.period)||!own(n.completed,slot(h.day,h.subject,h.lessonId))||typeof h.done!=='boolean')return null;
    const out={id:key,subject:h.subject,lessonId:h.lessonId,day:h.day,period:h.period,done:h.done};
    if(h.done){
      const total=integer(h.total,1,10000,0),correct=integer(h.correct,0,total,-1),completedDay=integer(h.completedDay,h.day,n.day,0);
      if(!total||correct<0||!completedDay)return null;
      Object.assign(out,{correct,total,completedDay});
    }
    return out;
  }
  function buildEntry(i,day,period){
    if (!i || !knownSubject(i.subject) || !validId(i.lessonId))return null;
    const t=integer(i.total,1,10000,0), c=integer(i.correct,0,t,-1);
    if(!t||c<0)return null;
    return {day,period,subject:i.subject,lessonId:i.lessonId,correct:c,total:t,grade:grade(c,t),xpEarned:5+Math.round(20*c/t)};
  }
  // The key describes a topic, not a grade. Keep a single latest practice result
  // per topic so another review can clear a recommendation without creating a mark.
  function reviewKey(subject,lessonId){return subject+'|'+lessonId;}
  function evidence(subject,lessonId,source,day,correct,total){return {subject,lessonId,source,day,correct,total};}
  function sameEvidence(a,b){return !!a&&!!b&&['subject','lessonId','source','day','correct','total'].every(k=>a[k]===b[k]);}
  function latestEvidence(n){
    for(const g of n.grades){
      const k=reviewKey(g.subject,g.lessonId),old=n.reviewEvidence[k];
      if(!old||g.day>=old.day)n.reviewEvidence[k]=evidence(g.subject,g.lessonId,'lesson',g.day,g.correct,g.total);
    }
    // A pre-R4 save has no order within a day. Prefer a newer dated attempt.
    // A homework assigned and done on the same day follows that day's lesson.
    for(const h of Object.values(n.homework).filter(h=>h.done).sort((a,b)=>a.completedDay-b.completedDay||a.day-b.day||a.period-b.period)){
      const k=reviewKey(h.subject,h.lessonId),old=n.reviewEvidence[k];
      if(!old||h.completedDay>old.day||(h.completedDay===old.day&&(old.source==='homework'||h.day===old.day))){
        n.reviewEvidence[k]=evidence(h.subject,h.lessonId,'homework',h.completedDay,h.correct,h.total);
      }
    }
  }
  // Validate imported evidence in O(records + topics). A full scan per topic
  // used to make even legitimate long-running journals expensive to open.
  function evidenceIndex(n){
    const lessons=new Set(),homework=new Set(),firstDay=new Map();
    for(const g of n.grades){
      lessons.add(JSON.stringify([g.subject,g.lessonId,g.day,g.correct,g.total]));
      const topic=reviewKey(g.subject,g.lessonId);
      firstDay.set(topic,Math.min(firstDay.get(topic)??Infinity,g.day));
    }
    for(const h of Object.values(n.homework))if(h.done){
      homework.add(JSON.stringify([h.subject,h.lessonId,h.completedDay,h.correct,h.total]));
    }
    return {lessons,homework,firstDay};
  }
  function cleanEvidence(h,key,n,index){
    if(!h||typeof h!=='object'||Array.isArray(h)||!knownSubject(h.subject)||!validId(h.lessonId)||key!==reviewKey(h.subject,h.lessonId)||
      !integer(h.day,1,n.day,0)||!['lesson','homework','practice'].includes(h.source))return null;
    const total=integer(h.total,1,10000,0),correct=integer(h.correct,0,total,-1);
    if(!total||correct<0)return null;
    const candidate=n.reviewEvidence[key];
    if(!candidate||candidate.day>h.day)return null;
    if(h.source==='practice'){
      if(!(index.firstDay.get(key)<=h.day))return null;
    }else{
      const history=h.source==='lesson'?index.lessons:index.homework;
      if(!history.has(JSON.stringify([h.subject,h.lessonId,h.day,correct,total])))return null;
    }
    return evidence(h.subject,h.lessonId,h.source,h.day,correct,total);
  }
  /* Domain transitions never perform I/O or depend on the catalogue, browser,
   * wall clock or randomness. Only changed branches are copied; published state
   * objects and their records are immutable. The journal's v2 schema is unchanged.
   */
  const mapFields=['completed','activities','attendance','breakActivities','breakVisits','npcVisits','homework','reviewEvidence'];
  function immutableState(n){
    for(const g of n.grades)Object.freeze(g);
    Object.freeze(n.grades);
    for(const key of mapFields){
      for(const value of Object.values(n[key]))if(value&&typeof value==='object')Object.freeze(value);
      Object.freeze(n[key]);
    }
    return Object.freeze(n);
  }
  function draft(state){
    let touched=false;
    const next={...state},maps=new Set();
    function set(key,value){if(next[key]!==value){next[key]=value;touched=true;}}
    function put(field,key,value){
      if(own(next[field],key)&&next[field][key]===value)return;
      if(!maps.has(field)){next[field]=Object.assign(dict(),next[field]);maps.add(field);}
      next[field][key]=value&&typeof value==='object'?Object.freeze(value):value;
      touched=true;
    }
    function appendGrade(g){set('grades',Object.freeze(next.grades.concat(Object.freeze(g))));}
    function finish(receipt){
      for(const field of maps)Object.freeze(next[field]);
      return {state:touched?Object.freeze(next):state,changed:touched,receipt};
    }
    return {set,put,appendGrade,finish,next};
  }
  function movePeriod(s,d){
    if(s.phase==='done')return false;
    if(s.phase==='lesson')d.set('phase',s.period===4?'done':'break');
    else{d.set('period',s.period+1);d.set('phase','lesson');}
    return true;
  }
  function transition(s,command){
    const d=draft(s),input=command.input,kind=command.kind;
    switch(command.type){
      case 'record-lesson':
      case 'finish-lesson':{
        const advance=command.type==='finish-lesson';
        const finish=(receipt,advanced=false)=>d.finish(advance?{...receipt,scheduled:advanced,advanced,dayDone:advanced&&d.next.phase==='done'}:receipt);
        const e=buildEntry(input,s.day,s.period);
        if(!e)return finish({grade:null,xpEarned:0,newlyCompleted:false,reason:'invalid'});
        const k=slot(s.day,e.subject,e.lessonId);
        const attend=s.mode==='school'&&s.phase==='lesson'&&cycle[(s.day-1)%days.length][s.period]===e.subject;
        const attendanceKey=s.day+'|'+s.period;
        if(!own(s.completed,k)&&s.phase==='done'&&s.mode==='school'){
          return finish({grade:e.grade,xpEarned:0,newlyCompleted:false,reason:'day-ended'});
        }
        const first=!own(s.completed,k);
        if(first){
          d.appendGrade(e);d.put('completed',k,true);d.set('xp',s.xp+e.xpEarned);
          d.put('reviewEvidence',reviewKey(e.subject,e.lessonId),evidence(e.subject,e.lessonId,'lesson',s.day,e.correct,e.total));
        }
        if(attend){
          d.put('attendance',attendanceKey,true);
          const id=homeworkId(s.day,s.period);
          if(!own(s.homework,id))d.put('homework',id,{id,subject:e.subject,lessonId:e.lessonId,day:s.day,period:s.period,done:false});
        }
        const receipt=first?{grade:e.grade,xpEarned:e.xpEarned,newlyCompleted:true}:{grade:e.grade,xpEarned:0,newlyCompleted:false,reason:'practice'};
        return finish(receipt,advance&&attend&&movePeriod(s,d));
      }
      case 'complete-homework':{
        const fail=reason=>d.finish({ok:false,xpEarned:0,newlyCompleted:false,reason});
        if(!input||typeof input.id!=='string'||!own(s.homework,input.id))return fail('invalid-id');
        const h=s.homework[input.id],total=integer(input.total,1,10000,0),correct=integer(input.correct,0,total,-1);
        if(!total||correct<0)return fail('invalid-result');
        if(h.done)return d.finish({ok:true,xpEarned:0,newlyCompleted:false});
        d.put('homework',h.id,{...h,done:true,correct,total,completedDay:s.day});
        d.put('reviewEvidence',reviewKey(h.subject,h.lessonId),evidence(h.subject,h.lessonId,'homework',s.day,correct,total));
        d.set('xp',s.xp+HOMEWORK_XP);
        return d.finish({ok:true,xpEarned:HOMEWORK_XP,newlyCompleted:true});
      }
      case 'record-review':{
        const fail=reason=>d.finish({ok:false,reason,xpEarned:0}),e=buildEntry(input,s.day,s.period);
        if(!e)return fail('invalid-result');
        const key=reviewKey(e.subject,e.lessonId);
        if(!own(s.reviewEvidence,key))return fail('unknown-topic');
        const next=evidence(e.subject,e.lessonId,'practice',s.day,e.correct,e.total);
        if(!sameEvidence(next,s.reviewEvidence[key]))d.put('reviewEvidence',key,next);
        return d.finish({ok:true,xpEarned:0,needsReview:e.correct<e.total,accuracy:Math.round(e.correct/e.total*100)});
      }
      case 'advance-period':return d.finish(movePeriod(s,d));
      case 'start-day':
        if(s.phase==='done'&&s.day<1000000){d.set('day',s.day+1);d.set('period',0);d.set('phase','lesson');}
        return d.finish(null);
      case 'set-mode':
        if(command.mode==='school'||command.mode==='free')d.set('mode',command.mode);
        return d.finish(d.next.mode);
      case 'mark-activity':{
        if(typeof kind!=='string'||!own(activities,kind))return d.finish({xpEarned:0,newlyCompleted:false,message:'Rozejrzyj się po szkole.'});
        const k=s.day+'|'+kind,newlyCompleted=!own(s.activities,k),duringBreak=s.mode==='school'&&s.phase==='break'&&breakKinds.includes(kind),
          newBreak=duringBreak&&!own(s.breakActivities,k),breakSlot=s.day+'|'+s.period,newBreakVisit=duringBreak&&!own(s.breakVisits,breakSlot);
        let newlyVisited=false;
        if(newlyCompleted){d.put('activities',k,true);d.set('xp',s.xp+2);}
        if(newBreak)d.put('breakActivities',k,true);
        if(newBreakVisit)d.put('breakVisits',breakSlot,kind);
        if(kind==='npc'){
          const id=typeof command.npcId==='string'?command.npcId:command.npcId?.id;
          if(validNPC(id)){
            const vk=s.day+'|'+id;
            if(!own(s.npcVisits,vk)&&Object.keys(s.npcVisits).filter(x=>x.startsWith(s.day+'|')).length<64){
              d.put('npcVisits',vk,true);newlyVisited=true;
            }
          }
        }
        let message=newlyCompleted?activities[kind]:'Dziś ta aktywność jest już w dzienniczku.';
        if(newBreak)message='Cel przerwy zaliczony. '+activities[kind];
        else if(newBreakVisit)message='Aktywność tej przerwy zapisana. '+activities[kind];
        if(kind==='npc'&&newlyVisited&&!newlyCompleted)message='Kolejna szkolna rozmowa zapisana.';
        const res={xpEarned:newlyCompleted?2:0,newlyCompleted,message};
        if(kind==='npc')res.newlyVisited=newlyVisited;
        return d.finish(res);
      }
      default:return d.finish({ok:false,reason:'unknown-command'});
    }
  }

  function clean(raw){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
    const r=raw.state&&typeof raw.state==='object'?raw.state:raw;
    if((raw.version!==undefined&&![1,VERSION].includes(raw.version))||(r.version!==undefined&&![1,VERSION].includes(r.version)))return null;
    if(!Number.isSafeInteger(r.day)||r.day<1||r.day>1000000)return null;
    const n=fresh();n.day=r.day;
    n.period=integer(r.period,0,4,0); n.phase=['lesson','break','done'].includes(r.phase)?r.phase:'lesson';
    if(n.period===4&&n.phase==='break')n.phase='done';
    if(n.phase==='done')n.period=4;
    n.mode=r.mode==='free'?'free':'school';
    const gradedSubject=new Set();
    for(const g of (Array.isArray(r.grades)?r.grades:[])){
      if(!g||!integer(g.day,1,n.day,0))continue;
      const period=g.period===undefined?0:integer(g.period,0,4,-1);
      if(period<0)continue;
      const e=buildEntry(g,g.day,period);if(!e)continue;
      const k=slot(e.day,e.subject,e.lessonId);if(own(n.completed,k))continue;
      n.grades.push(e);n.completed[k]=true;n.xp+=e.xpEarned;gradedSubject.add(e.day+'|'+e.subject);
    }
    if(r.activities&&typeof r.activities==='object')for (const k of Object.keys(r.activities)){
      const [d,a,...extra]=k.split('|');
      if(!extra.length&&String(Number(d))===d&&integer(Number(d),1,n.day,0)&&own(activities,a)&&r.activities[k]===true){n.activities[k]=true;n.xp+=2;}
    }
    // Optional evidence was introduced in round 2. Old grades and activity XP are
    // retained; attendance/break timing cannot be retroactively inferred from old saves.
    for(const k of Object.keys(r.attendance||{})){
      const [d,p,...extra]=k.split('|');
      if(!extra.length&&ownDay(d,n.day)&&/^[0-4]$/.test(p)&&r.attendance[k]===true&&gradedSubject.has(d+'|'+cycle[(Number(d)-1)%5][Number(p)]))n.attendance[k]=true;
    }
    for(const k of Object.keys(r.breakActivities||{})){
      const [d,a,...extra]=k.split('|');
      if(!extra.length&&ownDay(d,n.day)&&breakKinds.includes(a)&&r.breakActivities[k]===true&&own(n.activities,k))n.breakActivities[k]=true;
    }
    // Specific break slots were introduced later than the daily break goal.
    // Keep actual saved evidence only, without guessing which earlier break was used.
    for(const k of Object.keys(r.breakVisits||{})){
      const [d,p,...extra]=k.split('|'),a=r.breakVisits[k];
      const occurred=Number(d)<n.day||Number(d)===n.day&&(Number(p)<n.period||Number(p)===n.period&&n.phase==='break');
      if(!extra.length&&ownDay(d,n.day)&&/^[0-3]$/.test(p)&&occurred&&breakKinds.includes(a)&&own(n.breakActivities,d+'|'+a))n.breakVisits[k]=a;
    }
    const seenNPC=new Map();
    for(const k of Object.keys(r.npcVisits||{})){
      const [d,id,...extra]=k.split('|');
      if(!extra.length&&ownDay(d,n.day)&&validNPC(id)&&r.npcVisits[k]===true&&own(n.activities,d+'|npc')&&(seenNPC.get(d)||0)<64){n.npcVisits[k]=true;seenNPC.set(d,(seenNPC.get(d)||0)+1);}
    }
    // Older v1 and v2 saves lack homework entries. Don't invent historical
    // assignments where the exact topic of an attended period was not recorded.
    for(const k of Object.keys(r.homework||{})){
      const h=homeworkEntry(r.homework[k],k,n);
      if(h){n.homework[k]=h;if(h.done)n.xp+=HOMEWORK_XP;}
    }
    latestEvidence(n);
    const evidenceKeys=Object.keys(r.reviewEvidence||{}), index=evidenceKeys.length?evidenceIndex(n):null;
    for(const k of evidenceKeys){
      const e=cleanEvidence(r.reviewEvidence[k],k,n,index);
      if(e)n.reviewEvidence[k]=e;
    }
    return n;
  }
  /* Portable journal codec. Legacy snapshots may omit evidence introduced
   * after v1; decode reconstructs only evidenced history and recalculates
   * derived XP, marks and completed keys. Invalid authoritative records must
   * not silently become durable defaults during an ordinary local save.
   */
  const isRecord=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
  function envelope(raw,requiresVersion){
    if(!isRecord(raw))return {ok:false,reason:'invalid-state'};
    const nested=own(raw,'state');if(nested&&!isRecord(raw.state))return {ok:false,reason:'invalid-state'};
    const r=nested?raw.state:raw;
    const versions=[raw.version,r.version].filter(v=>v!==undefined);
    if((requiresVersion&&!versions.length)||versions.some(v=>![1,VERSION].includes(v))||versions.some(v=>v!==versions[0])){
      return {ok:false,reason:'unsupported-version'};
    }
    return {ok:true,r,version:versions[0]};
  }
  function validTimeline(r,strict,version){
    if(!integer(r.day,1,1000000,0))return false;
    for(const [field,valid] of [
      ['period',integer(r.period,0,4,-1)>=0],
      ['phase',['lesson','break','done'].includes(r.phase)],
      ['mode',['school','free'].includes(r.mode)]
    ])if((strict||own(r,field))&&!valid)return false;
    // Early v1 snapshots could rely on the historical normalization of
    // "break" at the end of day. Do not lose that legacy journal. Explicit
    // portable imports continue to require a consistent day/period.
    if(strict||version===VERSION){
      if(r.phase==='break'&&r.period===4)return false;
      if(r.phase==='done'&&own(r,'period')&&r.period!==4)return false;
    }
    return true;
  }
  function validProgressShape(r,strict){
    if((strict||own(r,'grades'))&&!Array.isArray(r.grades))return false;
    // Completed and XP are derived; malformed cached values don't affect
    // local reconstruction. A portable import keeps its original contract.
    return mapFields.filter(field=>strict||field!=='completed').every(field=>!own(r,field)||isRecord(r[field]));
  }
  function preservesEvidence(r,n,strict){
    if(Array.isArray(r.grades)&&r.grades.length!==n.grades.length)return false;
    for(const field of mapFields.slice(1)){
      if(!own(r,field))continue;
      if(strict&&Object.keys(n[field]).length!==Object.keys(r[field]).length)return false;
      for(const key of Object.keys(r[field])){
        if(!own(n[field],key)||(field==='reviewEvidence'&&!sameEvidence(r[field][key],n[field][key])))return false;
      }
    }
    return true;
  }
  function readLocal(text){
    const raw=JSON.parse(text),decoded=envelope(raw,false);
    if(!decoded.ok||!validTimeline(decoded.r,false,decoded.version)||!validProgressShape(decoded.r,false))return null;
    const n=clean(raw);
    return n&&preservesEvidence(decoded.r,n,false)?n:null;
  }
  function decodeImport(json){
    const fail=reason=>({ok:false,reason});
    if(typeof json!=='string'||!json.length||json.length>10000000)return fail('invalid-file');
    let raw;try{raw=JSON.parse(json);}catch(_){return fail('invalid-json');}
    const decoded=envelope(raw,true);if(!decoded.ok)return decoded;
    const {r,version}=decoded;
    if(!validTimeline(r,true,version)||integer(r.xp,0,Number.MAX_SAFE_INTEGER,-1)<0||!validProgressShape(r,true))return fail('invalid-state');
    let n;try{n=clean(raw);}catch(_){return fail('invalid-state');}
    if(!n||!preservesEvidence(r,n,true))return fail('invalid-progress');
    return {ok:true,state:immutableState(n)};
  }
  /* Exact byte storage port. No JSON or game rules enter this layer. */
  function localSlot(storage){
    // The local slot is shared by tabs. Never replace a newer-format save, or
    // a snapshot changed since this instance read it. This is optimistic (the
    // synchronous Storage API has no compare-and-swap), not a transaction.
    let observed=null,protectedSave=false,pendingText=null,persistence="empty";
    const readSlot=key=>storage.getItem(key)??null;
    function remember(){return {current:readSlot(KEY),legacy:readSlot(PREV)};}
    function unchanged(){
      if(!observed||!storage)return false;
      const snapshot=remember();
      // A store may commit before reporting an exception, or a read-back
      // may temporarily fail. Adopt ONLY the exact candidate we last wrote.
      if(pendingText!==null&&snapshot.current===pendingText){
        observed.current=pendingText;protectedSave=false;
      }
      pendingText=null;
      return observed.current===snapshot.current&&(observed.current!==null||observed.legacy===snapshot.legacy);
    }
    function mayWrite(replaceProtected=false){
      if(!observed){persistence='unavailable';return false;}
      if(!unchanged()){persistence='conflict';return false;}
      if(protectedSave&&!replaceProtected){persistence='protected';return false;}
      return true;
    }
    function write(serialize,replaceProtected=false){
      try{
        if(!mayWrite(replaceProtected))return false;
        const text=serialize();
        if(observed.current!==text){
          // Serializing an unusually large journal can take time. Recheck
          // immediately before a changed write to narrow that race window.
          if(!mayWrite(replaceProtected))return false;
          pendingText=text;
          storage.setItem(KEY,text);
          if(readSlot(KEY)!==text){pendingText=null;persistence='conflict';return false;}
          observed.current=text;pendingText=null;
        }
        protectedSave=false;persistence='saved';return true;
      }catch(_){persistence='unavailable';return false;}
    }
    function clear(){
      try{
        if(!mayWrite())return false;
        // Remove the known legacy copy first, so a failed deletion can never
        // resurrect older progress on the next launch.
        if(readSlot(PREV)!==observed.legacy){persistence='conflict';return false;}
        if(observed.legacy!==null){
          storage.removeItem(PREV);
          if(readSlot(PREV)!==null){persistence='conflict';return false;}
          observed.legacy=null;
        }
        if(!unchanged()){persistence='conflict';return false;}
        if(observed.current!==null){
          storage.removeItem(KEY);
          if(readSlot(KEY)!==null){persistence='conflict';return false;}
          observed.current=null;
        }
        persistence='empty';return true;
      }catch(_){persistence='unavailable';}
      return false;
    }
    function read(){
      try{
        observed=remember();protectedSave=false;pendingText=null;
        const legacy=observed.current===null,text=legacy?observed.legacy:observed.current;
        persistence=text===null?'empty':'saved';
        return {ok:true,legacy,text};
      }catch(_){observed=null;persistence='unavailable';return {ok:false};}
    }
    function protect(){protectedSave=true;persistence='protected';}
    function checkImport(replaceProtected){
      // A file can be imported for the current session when persistence is
      // unavailable. A verified conflicting/protected slot requires consent
      // or reloading, not a silently widened permission to overwrite it.
      if(!observed)return true;
      try{return mayWrite(replaceProtected);}catch(_){persistence='unavailable';return true;}
    }
    return {get status(){return persistence;},read,protect,write,clear,checkImport};
  }
  function create(storage){
    if(storage===undefined){try{storage=root.localStorage;}catch(_){storage=null;}}
    const store=localSlot(storage);
    let s=immutableState(fresh()),cachedState=null,cachedText='';
    // State identity is the revision. Polling save() still reads the slot
    // but no longer serializes the whole growing journal when nothing changed.
    function compactSnapshot(){
      if(cachedState!==s){cachedText=JSON.stringify(s);cachedState=s;}
      return cachedText;
    }
    function dispatch(command,ensurePersist=false){
      const changed=transition(s,command);
      if(changed.changed)s=changed.state;
      if(changed.changed||ensurePersist)save();
      return changed.receipt;
    }
    function getSchedule(day=s.day){const index=(integer(day,1,1000000,s.day)-1)%5;return cycle[index].map((subject,i)=>({subject,title:labels[subject],time:starts[i],end:ends[i],period:i}));}
    function current(){
      if(s.phase==='done')return null;
      const plan=getSchedule(),p=plan[s.period];
      if(s.phase==='break')return {...p,phase:'break',time:ends[s.period],end:starts[s.period+1],nextSubject:plan[s.period+1].subject,
        durationMinutes:duration(ends[s.period],starts[s.period+1]),breakTitle:breaks[s.period].title,description:breaks[s.period].description,
        activity:s.breakVisits[s.day+'|'+s.period]||null};
      return {...p,phase:'lesson',durationMinutes:duration(p.time,p.end),description:'Lekcja w fikcyjnym planie gry; możesz uczyć się we własnym tempie.'};
    }
    function getDayEvents(day=s.day){
      const d=integer(day,1,1000000,s.day),plan=getSchedule(d);
      const position=s.phase==='done'?9:s.period*2+(s.phase==='break'?1:0);
      const status=i=>d<s.day||d===s.day&&i<position?'past':d>s.day||i>position?'upcoming':s.mode==='free'?'paused':'current';
      const out=[];
      for(let i=0;i<plan.length;i++){
        const p=plan[i],k=d+'|'+i;
        out.push({id:'day-'+d+'-lesson-'+(i+1),day:d,kind:'lesson',phase:'lesson',...p,durationMinutes:duration(p.time,p.end),status:status(i*2),
          attended:own(s.attendance,k),description:'Lekcja z fikcyjnego planu gry; pracujesz we własnym tempie.'});
        if(i<breaks.length){
          const time=p.end,end=plan[i+1].time;
          out.push({id:'day-'+d+'-break-'+(i+1),day:d,kind:'break',phase:'break',period:i,subject:null,nextSubject:plan[i+1].subject,time,end,
            durationMinutes:duration(time,end),title:breaks[i].title,description:breaks[i].description,status:status(i*2+1),activity:s.breakVisits[k]||null});
        }
      }
      out.push({id:'day-'+d+'-end',day:d,kind:'done',phase:'done',period:4,subject:null,title:'Koniec lekcji',time:ends[4],end:ends[4],durationMinutes:0,
        status:status(9),description:'Po lekcjach możesz odpocząć, wykonać dobrowolne zadanie lub rozpocząć kolejny dzień.'});
      return out;
    }
    function getDaySummary(day=s.day){
      const d=integer(day,1,1000000,s.day),events=getDayEvents(d),currentEvent=events.find(e=>e.status==='current'||e.status==='paused')||null,
        nextEvent=events.find(e=>e.status==='upcoming')||null,goals=getDailyGoals(d);
      return {day:d,dayName:days[(d-1)%5],fictional:true,events,currentEvent,nextEvent,
        lessonsTotal:5,lessonsAttended:events.filter(e=>e.kind==='lesson'&&e.attended).length,lessonsRemaining:events.filter(e=>e.kind==='lesson'&&e.status==='upcoming').length+(currentEvent?.kind==='lesson'&&!currentEvent.attended?1:0),
        breaksTotal:4,breaksWithActivity:events.filter(e=>e.kind==='break'&&e.activity!==null).length,
        completedGoals:goals.filter(g=>g.done).length,totalGoals:goals.length,mode:d===s.day?s.mode:null};
    }
    // Context for a symbolic teacher panel. This depends solely on the player's
    // fictional clock and subject list, not on actual staff hours or whereabouts.
    function getTeacherActivity(subjectIds){
      const ids=Array.isArray(subjectIds)?subjectIds:typeof subjectIds==='string'?[subjectIds]:[];
      if(s.mode==='free')return {phase:'free',activeSubject:null,label:'Tryb swobodny gry: dobrowolne lekcje i powtórki.'};
      if(s.phase==='done')return {phase:'done',activeSubject:null,label:'Koniec lekcji w symulacji: możesz powtarzać materiał.'};
      if(s.phase==='break')return {phase:'break',activeSubject:null,label:'Przerwa w symulacji: pomoc edukacyjna jest opcjonalna.'};
      const c=current();
      if(c&&ids.includes(c.subject))return {phase:'teaching',activeSubject:c.subject,label:'Aktywna lekcja w grze: '+c.title+'.'};
      return {phase:'available',activeSubject:null,label:c?'W planie gry jest teraz inna lekcja: '+c.title+'.':'Brak aktywnej lekcji w grze.'};
    }
    function save(){return store.write(compactSnapshot);}
    function load(){
      const fetched=store.read();if(!fetched.ok)return false;
      if(fetched.text===null){s=immutableState(fresh());return false;}
      // Preserve the original bytes instead of silently falling through to
      // an older key and replacing unreadable progress on the next pagehide.
      let n=null;try{n=readLocal(fetched.text);}catch(_){}
      if(!n){store.protect();return false;}
      s=immutableState(n);
      // Keep existing v1 backup during migration; never destroy on failure.
      if(fetched.legacy)save();
      return true;
    }
    // A portable backup carries game progress only, never settings, host paths,
    // device data or caller data. The caller must ask before replacing progress.
    function exportSave(){
      return JSON.stringify(s,null,2);
    }
    function importSave(json,options={}){
      const decoded=decodeImport(json);
      if(!decoded.ok)return decoded;
      const replaceProtected=options?.replaceProtected===true;
      if(!store.checkImport(replaceProtected))return {ok:false,reason:store.status};
      s=decoded.state;
      const persisted=store.write(compactSnapshot,replaceProtected);
      return {ok:true,persisted,day:s.day,period:s.period,phase:s.phase};
    }
    function getDailyGoals(day=s.day){
      const d=integer(day,1,1000000,s.day);
      return [
        {id:'lesson',label:'Lekcja zgodnie z planem',description:'Ukończ jedną aktywną lekcję zgodną z dzisiejszym planem.',done:[0,1,2,3,4].some(p=>own(s.attendance,d+'|'+p))},
        {id:'npc',label:'Szkolna rozmowa',description:'Porozmawiaj z dowolną postacią w szkole.',done:own(s.activities,d+'|npc')},
        {id:'break',label:'Udana przerwa',description:'Podczas przerwy odwiedź bibliotekę, stołówkę, salę gimnastyczną lub plac zabaw, odpocznij albo zjedz śniadanie.',done:breakKinds.some(a=>own(s.breakActivities,d+'|'+a))}
      ];
    }
    function getWeekReport(day=s.day){
      const d=integer(day,1,1000000,s.day),weekNumber=Math.floor((d-1)/5)+1,startDay=(weekNumber-1)*5+1,endDay=startDay+4;
      const grades=s.grades.filter(g=>g.day>=startDay&&g.day<=endDay);
      const activityKeys=Object.keys(s.activities).filter(k=>{const n=Number(k.split('|')[0]);return n>=startDay&&n<=endDay;});
      const npcKeys=Object.keys(s.npcVisits).filter(k=>{const n=Number(k.split('|')[0]);return n>=startDay&&n<=endDay;});
      const reviewTopics=reviewCandidates().filter(e=>e.day>=startDay&&e.day<=endDay);
      const homework=getHomework(),assigned=homework.filter(h=>h.day>=startDay&&h.day<=endDay),
        homeworkCompleted=homework.filter(h=>h.done&&h.completedDay>=startDay&&h.completedDay<=endDay);
      const rows=Array.from({length:5},(_,i)=>{
        const day=startDay+i,entries=grades.filter(g=>g.day===day),goals=getDailyGoals(day);
        return {day,dayName:days[i],started:day<=s.day,lessonsAttended:[0,1,2,3,4].filter(p=>own(s.attendance,day+'|'+p)).length,
          breaksWithActivity:[0,1,2,3].filter(p=>own(s.breakVisits,day+'|'+p)).length,lessonCount:entries.length,
          average:entries.length?Math.round(entries.reduce((sum,g)=>sum+g.grade,0)*100/entries.length)/100:null,
          goals,goalsDone:goals.filter(g=>g.done).length,
          homeworkAssigned:assigned.filter(h=>h.day===day).length,homeworkCompleted:homeworkCompleted.filter(h=>h.completedDay===day).length,
          xpEarned:entries.reduce((sum,g)=>sum+g.xpEarned,0)+2*activityKeys.filter(k=>k.startsWith(day+'|')).length+HOMEWORK_XP*homeworkCompleted.filter(h=>h.completedDay===day).length};
      });
      return {weekNumber,startDay,endDay,days:rows,elapsedDays:rows.filter(r=>r.started).length,
        completedGoals:rows.reduce((a,r)=>a+r.goalsDone,0),totalGoals:15,daysAllGoals:rows.filter(r=>r.goalsDone===3).length,
        lessonsAttended:rows.reduce((a,r)=>a+r.lessonsAttended,0),plannedLessons:25,lessonCount:grades.length,
        breaksWithActivity:rows.reduce((a,r)=>a+r.breaksWithActivity,0),plannedBreaks:20,
        average:grades.length?Math.round(grades.reduce((sum,g)=>sum+g.grade,0)*100/grades.length)/100:null,
        xpEarned:rows.reduce((a,r)=>a+r.xpEarned,0),subjectsCovered:new Set(grades.map(g=>g.subject)).size,
        perfectLessons:grades.filter(g=>g.correct===g.total).length,activitiesCount:activityKeys.length,npcVisitsCount:npcKeys.length,
        homeworkAssigned:assigned.length,homeworkCompleted:homeworkCompleted.length,homeworkPending:assigned.filter(h=>!h.done).length,
        reviewCount:reviewTopics.length};
    }
    function getAchievements(){
      const flags=[
        s.grades.length>0,s.grades.some(g=>g.correct===g.total),new Set(s.grades.map(g=>g.subject)).size>=5,
        new Set(s.grades.map(g=>g.day)).size>=5,new Set(Object.keys(s.activities).map(k=>k.split('|')[1])).size>=3,
        Object.keys(s.attendance).some(k=>getDailyGoals(Number(k.split('|')[0])).every(g=>g.done))];
      return badges.map(([id,title,description],i)=>({id,title,description,earned:flags[i]}));
    }
    function getHomework(day){
      const rows=Object.values(s.homework);
      return rows.filter(h=>day===undefined||h.day===day).sort((a,b)=>a.day-b.day||a.period-b.period).map(h=>({...h}));
    }
    function completeHomework(input){return dispatch({type:'complete-homework',input});}
    function reviewCandidates(){
      // Old content versions may have retired topics. Don't make unusable links
      // when the lesson catalogue is available (tests may use a standalone sim).
      const catalog=Array.isArray(root.SchoolLessons?.subjects)?root.SchoolLessons.subjects:null;
      const available=catalog?new Set(catalog.flatMap(x=>(x.lessons||[]).map(l=>reviewKey(x.id,l.id)))):null;
      return Object.values(s.reviewEvidence).filter(e=>e.correct<e.total&&(!available||available.has(reviewKey(e.subject,e.lessonId))));
    }
    function getReviewList(limit=6){
      const n=integer(limit,0,100,6);
      return reviewCandidates().sort((a,b)=>(a.correct/a.total)-(b.correct/b.total)||b.day-a.day||
        reviewKey(a.subject,a.lessonId).localeCompare(reviewKey(b.subject,b.lessonId),'pl')).slice(0,n).map(e=>{
          const reason=e.source==='homework'?'Warto utrwalić temat po zadaniu domowym.':e.source==='practice'?'Warto jeszcze raz wrócić do tej powtórki.':'Warto utrwalić temat po ostatniej lekcji.';
          return {...e,id:reviewKey(e.subject,e.lessonId),accuracy:Math.round(e.correct/e.total*100),reason};
        });
    }
    function recordReview(input){return dispatch({type:'record-review',input});}
    // Pure report: current catalogue coverage is separate from historical grades.
    // The best result is one actual full lesson, not a combination of mini quizzes.
    function getSubjectProgress(){
      const catalog=Array.isArray(root.SchoolLessons?.subjects)?root.SchoolLessons.subjects:null;
      const subjects=new Map();
      const add=(id,label,lessons)=>{
        if(!knownSubject(id)||subjects.has(id))return;
        subjects.set(id,{subject:id,label,lessons,attempted:new Set(),gradeCount:0,gradeSum:0,best:null,
          needsReview:0,homeworkAssigned:0,homeworkCompleted:0});
      };
      if(catalog){
        for(const c of catalog){
          if(!c||!knownSubject(c.id))continue;
          const ids=new Set((Array.isArray(c.lessons)?c.lessons:[]).filter(l=>l&&validId(l.id)).map(l=>l.id));
          add(c.id,typeof c.label==='string'&&c.label?c.label:labels[c.id],ids);
        }
      } else {
        for(const id of Object.keys(labels))add(id,labels[id],null);
      }
      for(const g of s.grades){
        const row=subjects.get(g.subject);if(!row)continue;
        if(!row.lessons||row.lessons.has(g.lessonId))row.attempted.add(g.lessonId);
        row.gradeCount++;row.gradeSum+=g.grade;
        const best=row.best;
        if(!best||g.correct*best.total>best.correct*g.total||
          (g.correct*best.total===best.correct*g.total&&(g.total>best.total||(g.total===best.total&&g.day>=best.day))))row.best=g;
      }
      for(const e of reviewCandidates()){const row=subjects.get(e.subject);if(row)row.needsReview++;}
      for(const h of Object.values(s.homework)){
        const row=subjects.get(h.subject);if(!row)continue;
        row.homeworkAssigned++;if(h.done)row.homeworkCompleted++;
      }
      return Array.from(subjects.values(),row=>({
        subject:row.subject,label:row.label,attempted:row.attempted.size,totalLessons:row.lessons?row.lessons.size:null,
        bestCorrect:row.best?row.best.correct:null,totalQuestions:row.best?row.best.total:null,
        bestPercent:row.best?Math.round(row.best.correct*100/row.best.total):null,
        average:row.gradeCount?Math.round(row.gradeSum*100/row.gradeCount)/100:null,gradeCount:row.gradeCount,
        needsReview:row.needsReview,homeworkAssigned:row.homeworkAssigned,homeworkCompleted:row.homeworkCompleted,
        homeworkPending:row.homeworkAssigned-row.homeworkCompleted
      }));
    }
    function getStats(){
      const grades=s.grades.map(g=>({...g}));const n=grades.length,homework=getHomework();
      return {day:s.day,dayName:days[(s.day-1)%5],period:s.period,phase:s.phase,xp:s.xp,grades,completedCount:n,
        average:n?Math.round(grades.reduce((a,g)=>a+g.grade,0)*100/n)/100:null,
        achievements:getAchievements(),dailyGoals:getDailyGoals(),activitiesCount:Object.keys(s.activities).length,homeworkPending:homework.filter(h=>!h.done).length,homeworkCompleted:homework.filter(h=>h.done).length,reviewCount:reviewCandidates().length,persistence:store.status};
    }
    function recordLesson(input){return dispatch({type:'record-lesson',input});}
    // Scheduled completion is one state transition and one persistence attempt.
    // The legacy recordLesson API deliberately does not advance the timetable.
    function finishLesson(input){return dispatch({type:'finish-lesson',input});}
    function nextPeriod(){dispatch({type:'advance-period'});return current();}
    function startDay(){dispatch({type:'start-day'},true);return current();}
    function setMode(mode){return dispatch({type:'set-mode',mode},mode==='school'||mode==='free');}
    function markActivity(kind,npcId){return dispatch({type:'mark-activity',kind,npcId});}
    function reset(){if(store.clear())s=immutableState(fresh());return current();}
    load();
    return {get state(){return s;},get persistence(){return store.status;},current,getSchedule,getStats,getAchievements,getDailyGoals,getWeekReport,getHomework,completeHomework,getReviewList,recordReview,getTeacherActivity,getSubjectProgress,getDayEvents,getDaySummary,
      save,load,exportSave,importSave,reset,startDay,nextPeriod,setMode,recordLesson,finishLesson,answer:recordLesson,markActivity};
  }
  root.SchoolSim=Object.freeze({create,version:VERSION,storageKey:KEY});
})(typeof window!=='undefined'?window:globalThis);
