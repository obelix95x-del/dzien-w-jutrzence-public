/* Read models for the planner, journal and review list. No domain mutation. */
(function(root){
  'use strict';
  const common=typeof module==='object'&&!!module.exports;
  const D=common?require('./sim-domain.js'):root.SchoolSimDomain;
  const {HOMEWORK_XP,labels,cycle,starts,ends,days,breaks,breakKinds,badges,own,knownSubject,integer,validId,reviewKey,duration}=D;
  // Lazy indexes keyed by immutable branch identity, not the top-level
  // revision. Walking between phases or changing mode does not rebuild history.
  function memoBranch(build){
    let before=null,cache;
    return branch=>{if(branch!==before){cache=build(branch);before=branch;}return cache;};
  }
  const bucket=(map,id,make)=>{if(!map.has(id))map.set(id,make());return map.get(id);};
  const dayOf=key=>Number(key.slice(0,key.indexOf('|')));
  function gradeIndex(grades){
    const byDay=new Map(),bySubject=new Map();let totalSum=0,perfect=0;
    for(const g of grades){
      const day=bucket(byDay,g.day,()=>({count:0,sum:0,xp:0,perfect:0,subjects:new Set()}));
      const subject=bucket(bySubject,g.subject,()=>({count:0,sum:0,attempted:new Set(),best:null}));
      day.count++;day.sum+=g.grade;day.xp+=g.xpEarned;day.subjects.add(g.subject);totalSum+=g.grade;
      if(g.correct===g.total){day.perfect++;perfect++;}
      subject.count++;subject.sum+=g.grade;subject.attempted.add(g.lessonId);
      const best=subject.best;
      if(!best||g.correct*best.total>best.correct*g.total||
        (g.correct*best.total===best.correct*g.total&&(g.total>best.total||(g.total===best.total&&g.day>=best.day))))subject.best=g;
    }
    return {byDay,bySubject,totalSum,perfect};
  }
  function activityIndex(activities){
    const byDay=new Map(),kinds=new Set(),keys=Object.keys(activities);
    for(const k of keys){const day=dayOf(k);byDay.set(day,(byDay.get(day)||0)+1);kinds.add(k.slice(k.indexOf('|')+1));}
    return {byDay,kinds,count:keys.length};
  }
  function npcIndex(visits){
    const byDay=new Map();
    for(const k of Object.keys(visits)){const day=dayOf(k);byDay.set(day,(byDay.get(day)||0)+1);}
    return byDay;
  }
  function homeworkIndex(homework){
    const sorted=Object.values(homework).sort((a,b)=>a.day-b.day||a.period-b.period),byDay=new Map(),completionDay=new Map(),bySubject=new Map();
    let completed=0;
    for(const h of sorted){
      const day=bucket(byDay,h.day,()=>({rows:[],pending:0})),sub=bucket(bySubject,h.subject,()=>({assigned:0,completed:0}));
      day.rows.push(h);sub.assigned++;
      if(h.done){completed++;sub.completed++;completionDay.set(h.completedDay,(completionDay.get(h.completedDay)||0)+1);}
      else day.pending++;
    }
    return {sorted,byDay,bySubject,completionDay,completed};
  }
  function bind(readState,readCatalog=()=>null,readPersistence=()=> 'empty',readRecovered=()=>false){
    const gradesFor=memoBranch(gradeIndex),activitiesFor=memoBranch(activityIndex),npcFor=memoBranch(npcIndex),homeworkFor=memoBranch(homeworkIndex);
    let goalRefs=null,goalAchievement=false,lastEvidence=null,lastCatalog=null,reviewIndex=null,guideHomeworkMap=null,guideCatalog=null,guideHomework=null;
    let homeworkOverviewMap=null,homeworkOverviewCatalog=null,homeworkOverview=null;
    function reviews(s,catalog){
      if(lastEvidence===s.reviewEvidence&&lastCatalog===catalog&&reviewIndex)return reviewIndex;
      lastEvidence=s.reviewEvidence;lastCatalog=catalog;
      const available=catalog?new Set(catalog.flatMap(x=>(x.lessons||[]).map(l=>reviewKey(x.id,l.id)))):null;
      const candidates=Object.values(s.reviewEvidence).filter(e=>e.correct<e.total&&(!available||available.has(reviewKey(e.subject,e.lessonId))));
      const byDay=new Map(),bySubject=new Map();
      for(const e of candidates){byDay.set(e.day,(byDay.get(e.day)||0)+1);bySubject.set(e.subject,(bySubject.get(e.subject)||0)+1);}
      reviewIndex={candidates,byDay,bySubject};return reviewIndex;
    }
    function getSchedule(day=readState().day){const s=readState();const index=(integer(day,1,1000000,s.day)-1)%5;return cycle[index].map((subject,i)=>({subject,title:labels[subject],time:starts[i],end:ends[i],period:i}));}
    function current(){const s=readState();
      if(s.phase==='done')return null;
      const plan=getSchedule(),p=plan[s.period];
      if(s.phase==='break')return {...p,phase:'break',time:ends[s.period],end:starts[s.period+1],nextSubject:plan[s.period+1].subject,
        durationMinutes:duration(ends[s.period],starts[s.period+1]),breakTitle:breaks[s.period].title,description:breaks[s.period].description,
        activity:s.breakVisits[s.day+'|'+s.period]||null};
      return {...p,phase:'lesson',durationMinutes:duration(p.time,p.end),description:'Lekcja w fikcyjnym planie gry; możesz uczyć się we własnym tempie.'};
    }
    function getDayEvents(day=readState().day){const s=readState();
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
    function getDaySummary(day=readState().day){const s=readState();
      const d=integer(day,1,1000000,s.day),events=getDayEvents(d),currentEvent=events.find(e=>e.status==='current'||e.status==='paused')||null,
        nextEvent=events.find(e=>e.status==='upcoming')||null,goals=getDailyGoals(d);
      return {day:d,dayName:days[(d-1)%5],fictional:true,events,currentEvent,nextEvent,
        lessonsTotal:5,lessonsAttended:events.filter(e=>e.kind==='lesson'&&e.attended).length,lessonsRemaining:events.filter(e=>e.kind==='lesson'&&e.status==='upcoming').length+(currentEvent?.kind==='lesson'&&!currentEvent.attended?1:0),
        breaksTotal:4,breaksWithActivity:events.filter(e=>e.kind==='break'&&e.activity!==null).length,
        completedGoals:goals.filter(g=>g.done).length,totalGoals:goals.length,mode:d===s.day?s.mode:null};
    }
    // Context for a symbolic teacher panel. This depends solely on the player's
    // fictional clock and subject list, not on actual staff hours or whereabouts.
    function getTeacherActivity(subjectIds){const s=readState();
      const ids=Array.isArray(subjectIds)?subjectIds:typeof subjectIds==='string'?[subjectIds]:[];
      if(s.mode==='free')return {phase:'free',activeSubject:null,label:'Tryb swobodny gry: dobrowolne lekcje i powtórki.'};
      if(s.phase==='done')return {phase:'done',activeSubject:null,label:'Koniec lekcji w symulacji: możesz powtarzać materiał.'};
      if(s.phase==='break')return {phase:'break',activeSubject:null,label:'Przerwa w symulacji: pomoc edukacyjna jest opcjonalna.'};
      const c=current();
      if(c&&ids.includes(c.subject))return {phase:'teaching',activeSubject:c.subject,label:'Aktywna lekcja w grze: '+c.title+'.'};
      return {phase:'available',activeSubject:null,label:c?'W planie gry jest teraz inna lekcja: '+c.title+'.':'Brak aktywnej lekcji w grze.'};
    }
    function getDailyGoals(day=readState().day){const s=readState();
      const d=integer(day,1,1000000,s.day);
      return [
        {id:'lesson',label:'Lekcja zgodnie z planem',description:'Ukończ jedną aktywną lekcję zgodną z dzisiejszym planem.',done:[0,1,2,3,4].some(p=>own(s.attendance,d+'|'+p))},
        {id:'npc',label:'Szkolna rozmowa',description:'Porozmawiaj z dowolną postacią w szkole.',done:own(s.activities,d+'|npc')},
        {id:'break',label:'Udana przerwa',description:'Podczas przerwy odwiedź bibliotekę, stołówkę, salę gimnastyczną lub plac zabaw, odpocznij albo zjedz śniadanie.',done:breakKinds.some(a=>own(s.breakActivities,d+'|'+a))}
      ];
    }
    function getWeekReport(day=readState().day){const s=readState();
      const d=integer(day,1,1000000,s.day),weekNumber=Math.floor((d-1)/5)+1,startDay=(weekNumber-1)*5+1,endDay=startDay+4;
      const grades=gradesFor(s.grades),activities=activitiesFor(s.activities),npcs=npcFor(s.npcVisits),homework=homeworkFor(s.homework),review=reviews(s,readCatalog());
      let gradeCount=0,gradeSum=0,perfect=0,activityCount=0,npcCount=0,homeworkAssigned=0,homeworkCompleted=0,homeworkPending=0,reviewCount=0;
      const subjects=new Set();
      const rows=Array.from({length:5},(_,i)=>{
        const day=startDay+i,g=grades.byDay.get(day),count=g?.count||0,sum=g?.sum||0,goals=getDailyGoals(day),
          hw=homework.byDay.get(day),assigned=hw?.rows.length||0,completed=homework.completionDay.get(day)||0,ac=activities.byDay.get(day)||0;
        gradeCount+=count;gradeSum+=sum;perfect+=g?.perfect||0;activityCount+=ac;npcCount+=npcs.get(day)||0;
        homeworkAssigned+=assigned;homeworkCompleted+=completed;homeworkPending+=hw?.pending||0;reviewCount+=review.byDay.get(day)||0;
        if(g)for(const subject of g.subjects)subjects.add(subject);
        return {day,dayName:days[i],started:day<=s.day,lessonsAttended:[0,1,2,3,4].filter(p=>own(s.attendance,day+'|'+p)).length,
          breaksWithActivity:[0,1,2,3].filter(p=>own(s.breakVisits,day+'|'+p)).length,lessonCount:count,
          average:count?Math.round(sum*100/count)/100:null,goals,goalsDone:goals.filter(x=>x.done).length,
          homeworkAssigned:assigned,homeworkCompleted:completed,xpEarned:(g?.xp||0)+2*ac+HOMEWORK_XP*completed};
      });
      return {weekNumber,startDay,endDay,days:rows,elapsedDays:rows.filter(r=>r.started).length,
        completedGoals:rows.reduce((a,r)=>a+r.goalsDone,0),totalGoals:15,daysAllGoals:rows.filter(r=>r.goalsDone===3).length,
        lessonsAttended:rows.reduce((a,r)=>a+r.lessonsAttended,0),plannedLessons:25,lessonCount:gradeCount,
        breaksWithActivity:rows.reduce((a,r)=>a+r.breaksWithActivity,0),plannedBreaks:20,
        average:gradeCount?Math.round(gradeSum*100/gradeCount)/100:null,
        xpEarned:rows.reduce((a,r)=>a+r.xpEarned,0),subjectsCovered:subjects.size,perfectLessons:perfect,
        activitiesCount:activityCount,npcVisitsCount:npcCount,homeworkAssigned,homeworkCompleted,homeworkPending,reviewCount};
    }
    // Optional lifetime goals. Their evidence already exists in old v2 saves,
    // so migration never grants artificial points and a repeat cannot farm XP.
    let milestoneRefs=null,milestoneRows=null;
    function getMilestones(){
      const s=readState(),refs=[s.grades,s.homework,s.activities,s.reviewEvidence];
      if(milestoneRefs&&refs.every((r,i)=>r===milestoneRefs[i]))return milestoneRows.map(row=>({...row}));
      const topics=new Set(),first=new Map(),last=new Map();
      for(const g of s.grades){
        const key=reviewKey(g.subject,g.lessonId);topics.add(key);
        first.set(key,Math.min(first.get(key)??Infinity,g.day));
        last.set(key,Math.max(last.get(key)??0,g.day));
      }
      let worked=0;
      for(const h of homeworkFor(s.homework).sorted)if(h.done){
        worked++;const key=reviewKey(h.subject,h.lessonId);
        last.set(key,Math.max(last.get(key)??0,h.completedDay));
      }
      for(const [key,e] of Object.entries(s.reviewEvidence))last.set(key,Math.max(last.get(key)??0,e.day));
      const spaced=Array.from(first).filter(([id,start])=>last.get(id)>start).length;
      const applied=new Set([...activitiesFor(s.activities).kinds].filter(x=>['circuit','library-practical','english-practical','canteen-practical'].includes(x))).size;
      milestoneRows=[
        ['trail-topics','Odkrywca tematów','Ukończ trzy różne tematy. Mogą pochodzić z tego samego przedmiotu.',topics.size,3],
        ['trail-work','Trening samodzielny','Wykonaj dwa dobrowolne zadania domowe. Liczy się próba, nie ocena.',worked,2],
        ['trail-practice','Od teorii do praktyki','Wypróbuj dwie różne pracownie: obwód, bibliotekę, angielski lub stołówkę.',applied,2],
        ['trail-spaced','Powrót po przerwie','W innym dniu gry wróć do ukończonego tematu: wykonaj powtórkę, ukończ lekcję ponownie albo zrób jej zadanie domowe.',spaced,1]
      ].map(([id,title,description,n,target])=>({id,title,description,progress:Math.min(n,target),target,earned:n>=target}));
      milestoneRefs=refs;return milestoneRows.map(row=>({...row}));
    }
    function getLearningTrail(){
      const s=readState(),milestones=getMilestones(),catalog=readCatalog();
      const findSubject=id=>catalog?.find(sub=>sub.id===id);
      const review=getReviewList(1)[0],nextHomework=catalog?getHomeworkOverview().pending[0]:homeworkFor(s.homework).sorted.find(h=>!h.done);
      let next;
      if(review){
        next={kind:'review',subject:review.subject,lessonId:review.lessonId,label:'Wróć do tematu: '+(findSubject(review.subject)?.lessons.find(l=>l.id===review.lessonId)?.title||labels[review.subject]),
          reason:'Ostatnia próba: '+review.correct+' z '+review.total+' poprawnych odpowiedzi. Powtórka nie wystawia oceny.'};
      }else if(nextHomework){
        next={kind:'homework',subject:nextHomework.subject,lessonId:nextHomework.lessonId,homeworkId:nextHomework.id,label:'Spróbuj zadania: '+labels[nextHomework.subject],
          reason:'Zadanie nawiązuje do ukończonej lekcji. Możesz je wykonać bez terminu i bez dodatkowej oceny.'};
      }else{
        const active=current(),subject=s.mode==='school'&&active?.phase==='lesson'?active.subject:null;
        const unseen=sub=>sub?.lessons?.find(l=>!own(s.reviewEvidence,reviewKey(sub.id,l.id)));
        const chosen=subject?findSubject(subject):catalog?.find(sub=>unseen(sub));
        const lesson=unseen(chosen);
        if(s.phase!=='done'||s.mode==='free'){
          if(lesson||subject&&!catalog)next={kind:'lesson',subject:chosen?.id||subject,...(lesson?{lessonId:lesson.id}:{}),label:'Zacznij: '+(lesson?.title||labels[subject]),
            reason:subject?'To temat z przedmiotu w bieżącym planie gry.':'To temat, którego jeszcze nie było w Twoim dzienniku.'};
        }
        if(!next)next={kind:'explore',subject:null,label:s.phase==='done'&&s.mode==='school'?'Zacznij kolejny dzień':'Wypróbuj pracownię',reason:s.phase==='done'&&s.mode==='school'?'Plan na dziś się zakończył. Kolejny dzień rozpoczynasz w dzienniku.':'Wybierz doświadczenie praktyczne lub wróć do poznanej lekcji we własnym tempie.'};
      }
      return {milestones,next};
    }
    function getAchievements(){const s=readState(),g=gradesFor(s.grades),a=activitiesFor(s.activities);
      const refs=[s.attendance,s.activities,s.breakActivities];
      if(!goalRefs||goalRefs.some((before,i)=>before!==refs[i])){
        goalRefs=refs;goalAchievement=Object.keys(s.attendance).some(k=>getDailyGoals(dayOf(k)).every(goal=>goal.done));
      }
      const flags=[s.grades.length>0,g.perfect>0,g.bySubject.size>=5,g.byDay.size>=5,a.kinds.size>=3,goalAchievement];
      return badges.map(([id,title,description],i)=>({id,title,description,earned:flags[i]})).concat(getMilestones());
    }
    function getHomework(day){
      const h=homeworkFor(readState().homework),rows=day===undefined?h.sorted:h.byDay.get(day)?.rows||[];
      return rows.map(row=>({...row}));
    }
    // Revalidate one displayed assignment without cloning the history.
    // The caller still checks done status and current catalogue availability.
    function getHomeworkTask(id){
      const h=readState().homework;
      return typeof id==='string'&&own(h,id)?{...h[id]}:null;
    }
    // The full historical API remains above. Journal cards need only a
    // small current projection, and a retired topic must not occupy one
    // of the twelve actionable slots. Keep historical counts explicit.
    function getHomeworkOverview(){
      const s=readState(),catalog=readCatalog();
      if(homeworkOverviewMap!==s.homework||homeworkOverviewCatalog!==catalog||!homeworkOverview){
        const h=homeworkFor(s.homework),catalogAvailable=Array.isArray(catalog),available=new Set(),pending=[],recentCompleted=[];
        const seenSubjects=new Set();
        for(const sub of catalogAvailable?catalog:[]){
          if(!sub||!knownSubject(sub.id)||seenSubjects.has(sub.id))continue;
          seenSubjects.add(sub.id);
          for(const l of Array.isArray(sub.lessons)?sub.lessons:[])if(l&&validId(l.id))available.add(reviewKey(sub.id,l.id));
        }
        let playablePendingCount=0;
        for(const task of h.sorted){
          if(task.done||!available.has(reviewKey(task.subject,task.lessonId)))continue;
          playablePendingCount++;
          if(pending.length<12)pending.push(task);
        }
        // Same ordering as the legacy card list: newest assignment first
        // among completed rows, whether the historical topic is live or not.
        for(let i=h.sorted.length-1;i>=0&&recentCompleted.length<3;i--){
          if(h.sorted[i].done)recentCompleted.push(h.sorted[i]);
        }
        const pendingCount=h.sorted.length-h.completed;
        homeworkOverview={catalogAvailable,pendingCount,playablePendingCount,retiredPendingCount:pendingCount-playablePendingCount,
          completedCount:h.completed,pending,recentCompleted};
        homeworkOverviewMap=s.homework;homeworkOverviewCatalog=catalog;
        // The same first playable pending task drives the day guide.
        guideHomework=pending[0]||null;guideHomeworkMap=s.homework;guideCatalog=catalog;
      }
      return {...homeworkOverview,pending:homeworkOverview.pending.map(row=>({...row})),recentCompleted:homeworkOverview.recentCompleted.map(row=>({...row}))};
    }
    function reviewCandidates(){return reviews(readState(),readCatalog()).candidates;}
    function getReviewList(limit=6){
      const n=integer(limit,0,100,6);
      return reviewCandidates().slice().sort((a,b)=>(a.correct/a.total)-(b.correct/b.total)||b.day-a.day||
        reviewKey(a.subject,a.lessonId).localeCompare(reviewKey(b.subject,b.lessonId),'pl')).slice(0,n).map(e=>{
          const reason=e.source==='homework'?'Warto utrwalić temat po zadaniu domowym.':e.source==='practice'?'Warto jeszcze raz wrócić do tej powtórki.':'Warto utrwalić temat po ostatniej lekcji.';
          return {...e,id:reviewKey(e.subject,e.lessonId),accuracy:Math.round(e.correct/e.total*100),reason};
        });
    }
    // Pure report: current catalogue coverage is separate from historical grades.
    // The best result is one actual full lesson, not a combination of mini quizzes.
    function getSubjectProgress(){const s=readState();
      const catalog=readCatalog();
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
      const grades=gradesFor(s.grades),homework=homeworkFor(s.homework),review=reviews(s,catalog);
      for(const [id,row] of subjects){
        const g=grades.bySubject.get(id),h=homework.bySubject.get(id);
        if(g){
          for(const topic of g.attempted)if(!row.lessons||row.lessons.has(topic))row.attempted.add(topic);
          row.gradeCount=g.count;row.gradeSum=g.sum;row.best=g.best;
        }
        row.needsReview=review.bySubject.get(id)||0;
        if(h){row.homeworkAssigned=h.assigned;row.homeworkCompleted=h.completed;}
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
    // The historical API includes all grade rows. A journal/home screen can
    // use getOverview for only the latest rows without cloning its archive.
    function stats(rows){const s=readState(),g=gradesFor(s.grades),n=s.grades.length,h=homeworkFor(s.homework),a=activitiesFor(s.activities),r=reviews(s,readCatalog());
      return {day:s.day,dayName:days[(s.day-1)%5],period:s.period,phase:s.phase,xp:s.xp,grades:rows.map(g=>({...g})),completedCount:n,
        average:n?Math.round(g.totalSum*100/n)/100:null,
        achievements:getAchievements(),dailyGoals:getDailyGoals(),activitiesCount:a.count,homeworkPending:h.sorted.length-h.completed,homeworkCompleted:h.completed,
        reviewCount:r.candidates.length,persistence:readPersistence(),recoveredFromBackup:readRecovered()};
    }
    function getStats(){return stats(readState().grades);}
    function getOverview(recentLimit=8){
      const n=integer(recentLimit,0,100,8),rows=readState().grades;
      return stats(n?rows.slice(-n):[]);
    }
    /* A small, purely derived day guide for the journal. Recommendations
     * are optional actions, never automatic credit or state transitions.
     * Their descriptors refer only to existing fictional game semantics.
     */
    const breakOptions=Object.freeze([
      Object.freeze({activity:'library-practical',label:'Krótka misja w bibliotece',stationKind:'activity',activitySlug:'library'}),
      Object.freeze({activity:'gym',label:'Ćwiczenie w sali gimnastycznej',stationKind:'gym'}),
      Object.freeze({activity:'snack',label:'Drugie śniadanie w stołówce',stationKind:'snack'}),
      Object.freeze({activity:'rest',label:'Chwila odpoczynku',stationKind:'rest'}),
      Object.freeze({activity:'canteen-practical',label:'Wyzwanie z budżetem',stationKind:'activity',activitySlug:'canteen'}),
      Object.freeze({activity:'playground',label:'Zabawa na placu',stationKind:'playground'}),
      Object.freeze({activity:'library',label:'Wizyta w czytelni',stationKind:'library'})
    ]);
    function getDayGuide(){
      const s=readState(),catalog=readCatalog(),c=current(),summary=getDaySummary(),optional=[];
      const bySubject=id=>catalog?.find(sub=>sub.id===id);
      const lessonFor=(subject,id)=>bySubject(subject)?.lessons.find(l=>l.id===id);
      // The guide is read often during the same day. Stable immutable
      // homework+catalogue identity also means the first playable pending
      // task is stable, including the absence of one in settled archives.
      if(guideHomeworkMap!==s.homework||guideCatalog!==catalog){
        guideHomework=homeworkFor(s.homework).sorted.find(task=>!task.done&&lessonFor(task.subject,task.lessonId))||null;
        guideHomeworkMap=s.homework;guideCatalog=catalog;
      }
      const h=guideHomework;
      if(h){
        const l=lessonFor(h.subject,h.lessonId);
        optional.push({kind:'homework',id:h.id,subject:h.subject,lessonId:h.lessonId,label:'Praca domowa: '+l.title,reason:'Dobrowolne utrwalenie materiału.'});
      }
      const review=getReviewList(100).find(r=>lessonFor(r.subject,r.lessonId)&&(!h||h.subject!==r.subject||h.lessonId!==r.lessonId));
      if(review){
        const l=lessonFor(review.subject,review.lessonId);
        optional.push({kind:'review',subject:review.subject,lessonId:review.lessonId,label:'Powtórka: '+l.title,reason:'Ostatni wynik wskazuje temat do utrwalenia.'});
      }
      let primary;
      if(s.mode==='free')primary={kind:'atlas',label:'Odkrywaj szkołę we własnym tempie'};
      else if(s.phase==='lesson'){
        const subject=bySubject(c.subject),topics=subject?.lessons||[],seen=gradesFor(s.grades).bySubject.get(c.subject)?.attempted||new Set();
        let topic=topics.find(l=>!seen.has(l.id)),reason='Spróbuj nowego tematu.';
        if(!topic){
          const difficult=getReviewList(100).find(r=>r.subject===c.subject&&lessonFor(r.subject,r.lessonId));
          if(difficult){topic=lessonFor(difficult.subject,difficult.lessonId);reason='Warto wrócić do tematu z trudniejszymi pytaniami.';}
          else{
            // Prefer a long-unused familiar topic, with catalogue order as
            // stable tie break. No hidden real dates or pressure deadlines.
            topic=topics.reduce((best,l)=>!best||(s.reviewEvidence[reviewKey(c.subject,l.id)]?.day||0)<(s.reviewEvidence[reviewKey(c.subject,best.id)]?.day||0)?l:best,null);
            reason='Utrwal znany temat lub wybierz dowolny inny.';
          }
        }
        primary={kind:'lesson',subject:c.subject,label:c.title,lessonId:topic?.id||null,topic:topic?.title||null,reason};
      }else if(s.phase==='break'){
        primary={kind:'advance-break',label:'Zakończ przerwę',nextSubject:c.nextSubject};
        if(!own(s.breakVisits,s.day+'|'+s.period)){
          // Longer break favours a virtual meal; shorter breaks offer varied
          // optional activities. The daily activity award policy is unchanged.
          const offset=(s.day+s.period*3)%breakOptions.length;
          const preferred=s.period===2?[breakOptions[2],...breakOptions.filter(a=>a.activity!=='snack')]:breakOptions.slice(offset).concat(breakOptions.slice(0,offset));
          const pick=preferred.find(a=>!own(s.activities,s.day+'|'+a.activity))||preferred[0];
          optional.unshift({kind:'activity',...pick,reason:'Dobrowolna aktywność w tej przerwie.'});
        }
      }else primary=s.day<1000000?{kind:'start-day',label:'Rozpocznij kolejny dzień'}:{kind:'atlas',label:'Eksploruj po zakończeniu planu'};
      return {day:s.day,period:s.period,mode:s.mode,phase:s.phase,primary,optional,lessonsAttended:summary.lessonsAttended,breaksWithActivity:summary.breaksWithActivity,completedGoals:summary.completedGoals};
    }
    return Object.freeze({getSchedule,current,getDayEvents,getDaySummary,getTeacherActivity,getDailyGoals,getWeekReport,
      getAchievements,getLearningTrail,getHomework,getHomeworkTask,getHomeworkOverview,getReviewList,getSubjectProgress,getStats,getOverview,getDayGuide});
  }
  const api=Object.freeze({bind});
  if(common)module.exports=api;else root.SchoolSimSelectors=api;
})(typeof window!=='undefined'?window:globalThis);
