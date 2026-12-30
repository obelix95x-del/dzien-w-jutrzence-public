/* Immutable study-day state, rules and pure validated command transitions. */
(function(root){
  'use strict';
  const common=typeof module==='object'&&!!module.exports;
  const VERSION=2, HOMEWORK_XP=4;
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
  function buildEntry(i,day,period){
    if (!i || typeof i!=='object'||Array.isArray(i)||!knownSubject(i.subject) || !validId(i.lessonId))return null;
    const t=integer(i.total,1,10000,0), c=integer(i.correct,0,t,-1);
    if(!t||c<0)return null;
    return {day,period,subject:i.subject,lessonId:i.lessonId,correct:c,total:t,grade:grade(c,t),xpEarned:5+Math.round(20*c/t)};
  }
  // The key describes a topic, not a grade. Keep a single latest practice result
  // per topic so another review can clear a recommendation without creating a mark.
  function reviewKey(subject,lessonId){return subject+'|'+lessonId;}
  function evidence(subject,lessonId,source,day,correct,total){return {subject,lessonId,source,day,correct,total};}
  function sameEvidence(a,b){return !!a&&!!b&&['subject','lessonId','source','day','correct','total'].every(k=>a[k]===b[k]);}
  /* Domain transitions never perform I/O or depend on the catalogue, browser,
   * wall clock or randomness. Only changed branches are copied; published state
   * objects and their records are immutable. The journal's v2 schema is unchanged.
   */
  const mapFields=Object.freeze(['completed','activities','attendance','breakActivities','breakVisits','npcVisits','homework','reviewEvidence']);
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
    const d=draft(s);
    if(!command||typeof command!=='object'||Array.isArray(command))return d.finish({ok:false,reason:'unknown-command'});
    const input=command.input,kind=command.kind;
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
        if(!input||typeof input!=='object'||Array.isArray(input)||typeof input.id!=='string'||!own(s.homework,input.id))return fail('invalid-id');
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

  // The exported rules are immutable even for clients scripting the game.
  for(const rows of [cycle,breaks,badges]){
    for(const row of rows)Object.freeze(row);
    Object.freeze(rows);
  }
  for(const row of [starts,ends,days,breakKinds,activities])Object.freeze(row);
  const api=Object.freeze({VERSION,HOMEWORK_XP,labels,cycle,starts,ends,days,breaks,breakKinds,activities,badges,mapFields,
    own,knownSubject,integer,validId,validNPC,ownDay,dict,fresh,grade,slot,homeworkId,buildEntry,reviewKey,evidence,sameEvidence,
    immutableState,transition,duration});
  if(common)module.exports=api;else root.SchoolSimDomain=api;
})(typeof window!=='undefined'?window:globalThis);
