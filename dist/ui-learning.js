/* Learning controller: owns transient classroom, practice, and quiz state. */
(function(global){
"use strict";
function createLearning({
 document,sim,world,player,lessons,subj,label,teacherAttribution,mountTeacherHelp,classroomClock,classroomData,quizPresentation,random,onDirectStart,
 getRate,setRate,announcements,isLessonOpen,showModal,closeModal,showMenu,updateSaveStatus,updateHUD,
 toast,chime,readLessonText,stopReading,invalidateScene,phase
}){
const {$,button,focusStage}=SchoolUI.dom(document),{safe,formatGrade}=SchoolUI;
let activeLesson=null,quest=null,classroomSession=null,classroomTimer=null;
// A catalogue attempt is transient: it has no classroom seat, timeline command or ledger action.
// Keep a session token on every navigation button: a stale detached node must not start another quiz.
function isUngradedPractice(){return activeLesson?.quickPractice===true;}
function showStudyCatalog(returnTab="study"){
 activeLesson={quickPractice:true,returnTab};quest=null;const session=activeLesson;
 showModal("lesson");
 const el=$("lesson-content");el.innerHTML='<div class="eyebrow">SAMODZIELNA NAUKA</div><h2>Wybierz temat do ćwiczeń</h2><p>Otwórz dowolny temat bez spaceru po szkole. Trening jest bez ocen, XP i zmiany planu dnia.</p><div class="study-filters"><label class="control-field">Przedmiot <select id="study-subject"></select></label><label class="control-field">Szukaj tematu <input id="study-search" type="search" autocomplete="off" placeholder="np. równania"></label></div><p id="study-count" role="status" class="inline-note"></p><div class="action-row" id="study-actions"></div><div id="study-results" class="choices"></div>';
 const select=$("study-subject"),search=$("study-search"),results=$("study-results");
 function option(value,title){const o=document.createElement("option");o.value=value;o.textContent=title;select.append(o);}
 option("","Wszystkie przedmioty");for(const sub of lessons.subjects)option(sub.id,sub.label);
 const norm=x=>String(x).toLocaleLowerCase("pl").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l");
 function render(){
  if(activeLesson!==session)return;
  results.replaceChildren();let n=0;const key=norm(search.value.trim());
  for(const sub of lessons.subjects){
   if(select.value&&select.value!==sub.id)continue;
   for(const topic of sub.lessons){
    if(!norm(sub.label+" "+topic.title).includes(key))continue;
    n++;const choice=button(sub.label+" · "+topic.title,()=>{if(activeLesson===session&&choice.isConnected)openStudyTopic(sub.id,topic.id,returnTab);},"choice",results);
   }
  }
  $("study-count").textContent=n?"Liczba tematów: "+n:"Nie znaleziono tematów.";
 }
 select.addEventListener("change",render);search.addEventListener("input",render);
 button("Wyczyść filtry",()=>{if(activeLesson!==session)return;select.value="";search.value="";render();search.focus();},"secondary",$("study-actions"));
 button("Dziennik",()=>{if(activeLesson===session)showMenu(returnTab);},"secondary",$("study-actions"));
 render();focusStage(el);
}
function mountPracticeCard(after,lesson){
 if(!after||typeof lessons?.mountPractice!=="function")return;
 const host=document.createElement("div");after.after(host);lessons.mountPractice(host,lesson.id);
}
function openStudyTopic(subjectId,lessonId,returnTab="study"){
 const subject=subj(subjectId),lesson=subject?.lessons.find(topic=>topic.id===lessonId);if(!lesson)return false;
 activeLesson={quickPractice:true,subject,lesson,item:null,returnTab};quest={q:0,correct:0,answered:false,done:false,stage:"intro"};const attempt=quest;
 showModal("lesson");const el=$("lesson-content");
 el.innerHTML='<div class="eyebrow">TRENING • '+safe(subject.label)+'</div><h2>'+safe(lesson.title)+'</h2><p class="inline-note">Trening bez zapisania oceny lub zmiany dnia.</p><div class="action-row" id="study-topic-actions"></div><div class="teacher-board"><p style="white-space:pre-line">'+safe(lesson.explanation)+'</p></div><div class="lesson-example"><strong>Przykład</strong><p style="white-space:pre-line">'+safe(lesson.example)+'</p></div>';
 mountPracticeCard(el.querySelector(".lesson-example"),lesson);
 button("Zacznij trening",()=>startQuiz(attempt),"primary",$("study-topic-actions"));
 button("Wybierz inny temat",()=>{if(quest===attempt)showStudyCatalog(returnTab);},"secondary",$("study-topic-actions"));
 focusStage(el);return true;
}
function finishStudyTopic(){
 const {lesson,subject,returnTab}=activeLesson,attempt=quest,el=$("lesson-content");
 el.innerHTML='<div class="eyebrow">TRENING • ZAKOŃCZONY</div><h2>'+safe(lesson.title)+'</h2><div class="panel"><strong>'+attempt.correct+' / '+lesson.questions.length+'</strong><p>Trening zakończony. Oceny, XP i plan dnia pozostają niezmienione.</p></div><div class="action-row" id="study-finish-actions"></div>';
 const host=$("study-finish-actions");
 button("Spróbuj ponownie",()=>{if(quest===attempt)openStudyTopic(subject.id,lesson.id,returnTab);},"secondary",host);
 button("Inny temat",()=>{if(quest===attempt)showStudyCatalog(returnTab);},"primary",host);
 button("Wróć do gry",()=>{if(quest===attempt)closeModal();},"secondary",host);
 focusStage(el);
}
function openDirectLesson(request){
 const state=sim.state,current=sim.current(),fresh=sim.getDayGuide?.();
 const valid=request&&state.mode==="school"&&state.phase==="lesson"&&state.day===request.day&&state.period===request.period&&current?.subject===request.subject&&
  fresh?.day===request.day&&fresh?.period===request.period&&fresh?.primary?.kind==="lesson"&&fresh.primary.subject===request.subject&&fresh.primary.lessonId===request.lessonId;
 const subject=valid?subj(request.subject):null,index=subject?.lessons.findIndex(topic=>topic.id===request.lessonId)??-1;
 const item=valid?world.interactables.find(station=>station.kind==="lesson"&&station.subject===request.subject):null;
 if(!valid||index<0||!item){
  showMenu("today");toast("Plan się zmienił. Wybierz lekcję z aktualnego dziennika.");return false;
 }
 onDirectStart();return openLesson(item,index,{direct:true,returnTab:"today"});
}
function openLesson(item,selectIndex,{direct=false,returnTab=null}={}){
 chime("page");
 const subject=subj(item.subject);if(!subject){toast("Ta sala nie ma jeszcze lekcji.");return;}
 activeLesson={item,subject,lesson:null,index:null,direct,returnTab};quest=null;showModal("lesson");
 const el=$("lesson-content");el.innerHTML=`<div class="eyebrow">SALA • ${safe(subject.label)}</div><h2>${safe(item.label)}</h2><p>${safe(subject.summary||"Wybierz temat lekcji.")}</p><div id="lesson-picker" class="choices"></div>${teacherAttribution(subject.id,item.teacherKey)}<p class="inline-note">Wybierz temat, a następnie pełną lekcję (45 min w grze) albo szybki test. Ocena jest zapisywana za rozwiązanie quizu.</p>`;
 const session=activeLesson;
 for(let i=0;i<subject.lessons.length;i++){const l=subject.lessons[i];button(l.title+(sim.state.completed?.[sim.state.day+"|"+subject.id+"|"+l.id]?" (powtórka)":""),()=>{if(activeLesson===session&&quest===null)beginQuiz(i);},"choice", $("lesson-picker"))}
 if(Number.isInteger(selectIndex))beginQuiz(selectIndex);else focusStage(el);
 return true;
}
function beginQuiz(index){
 if(!activeLesson||!Number.isInteger(index)||!activeLesson.subject.lessons[index])return;
 const {subject,item,direct,returnTab}=activeLesson;
 const lesson=subject.lessons[index];
 activeLesson.lesson=lesson;activeLesson.index=index;
 quest={q:0,correct:0,answered:false,done:false,stage:"theory"};
 const attempt=quest;
 $("lesson-content").innerHTML=`<div class="eyebrow">${safe(subject.label)} • TEORIA</div><h2>${safe(lesson.title)}</h2>${direct?'<p class="direct-lesson-note">Lekcja bez chodzenia · pozycja w grze się nie zmieni.</p>':""}<section class="lesson-mode-choice"><p class="eyebrow">JAK CHCESZ SIĘ UCZYĆ?</p><div class="action-row" id="theory-actions"></div></section>${teacherAttribution(subject.id,item.teacherKey)}<div class="teacher-board"><div class="eyebrow">DZIŚ NA TABLICY • ${safe(subject.label)}</div><p style="white-space:pre-line">${safe(lesson.explanation)}</p></div><div class="lesson-example"><strong>Przykład</strong><p style="white-space:pre-line">${safe(lesson.example)}</p></div><details class="teacher-help-card"><summary>Zapytaj nauczyciela o metodę</summary><div id="theory-help"></div></details>`;
 mountTeacherHelp($("theory-help"),subject.id,{credit:false});
 mountPracticeCard($("lesson-content").querySelector(".lesson-example"),lesson);
 const rateBox=document.createElement("label");rateBox.className="control-field lesson-rate";rateBox.textContent="Tempo pełnej lekcji";
 const rateSelect=document.createElement("select");rateSelect.setAttribute("aria-label","Tempo lekcji");for(const [v,t] of [[9,"Przyspieszone – 5 min naprawdę"],[3,"Umiarkowane – 15 min naprawdę"],[1,"Rzeczywiste – 45 min naprawdę"]]){const opt=document.createElement("option");opt.value=v;opt.textContent=t;rateSelect.append(opt);}rateSelect.value=String(getRate());rateSelect.addEventListener("change",()=>{const v=Number(rateSelect.value);if([1,3,9].includes(v)){setRate(v);}});rateBox.append(rateSelect);$("theory-actions").before(rateBox);
 button("Pełna lekcja • 45 min w grze",()=>{if(quest===attempt&&attempt.stage==="theory")beginFullClassroom();},"primary",$("theory-actions"));button("Szybki test",()=>startQuiz(attempt),"secondary",$("theory-actions"));button("Inny temat",()=>{if(quest===attempt&&attempt.stage==="theory")openLesson(item,undefined,{direct,returnTab});},"secondary",$("theory-actions"));focusStage($("lesson-content"));
}
const classPhases=[["intro","Wprowadzenie",5],["theory","Teoria",10],["examples","Przykłady",10],["practice","Ćwiczenia",15],["summary","Podsumowanie",5]];
function disposeClassroom(){if(classroomTimer){clearInterval(classroomTimer);classroomTimer=null;}classroomSession?.clock.pause();if(classroomSession&&!classroomSession.direct){player.leaveLessonSeat?.();invalidateScene();}classroomSession=null;stopReading();}
function beginFullClassroom(){
 if(!activeLesson?.lesson||quest?.stage!=="theory"||!classroomClock?.create||!classroomData?.get){toast("Pełna lekcja nie jest dostępna.");return;}
 const {subject,lesson,item,direct}=activeLesson,data=classroomData.get(subject.id,lesson.id);
 if(!data){toast("Brak rozszerzonego materiału do tego tematu.");return;}
 disposeClassroom();quest.stage="classroom";const clock=classroomClock.create({rate:getRate()});
 classroomSession={clock,subject,lesson,item,data,direct,notes:"",answers:{},lastPhase:null};
 // Advance virtual time at the chosen speed without misreporting actual study time.
 if(!direct&&player.seatAtLesson?.(item))invalidateScene();clock.start();chime("bell");renderClassroom();if(announcements())readLessonText("Rozpoczynamy lekcję. Temat: "+lesson.title+".");
 classroomTimer=setInterval(updateClassroomClock,250);
}
const fmtClassTime=ms=>{const sec=Math.max(0,Math.ceil(Number(ms||0)/1000));return String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");};
const fmtClassElapsed=ms=>fmtClassTime(Math.floor(Math.max(0,Number(ms)||0)/1000)*1000);
function updateClassroomClock(){
 const cs=classroomSession;if(!cs||!isLessonOpen())return;
 const st=cs.clock.getState();
 if(st.phase!==cs.lastPhase){stopReading();renderClassroom();return;}
 const t=$("classroom-time");if(t)t.textContent=fmtClassElapsed(st.positionMs)+" / 45:00";
 const actual=$("classroom-actual");if(actual)actual.textContent="Rzeczywiście: "+fmtClassElapsed(st.elapsedMs)+" / "+fmtClassTime(st.totalMs/st.rate);
 const virtual=$("classroom-virtual");if(virtual)virtual.textContent="Pozostało w grze: "+fmtClassTime(st.remainingMs);
 const ph=$("classroom-phase-time");if(ph)ph.textContent=st.done?"Zakończono":"Ta część w grze: "+fmtClassTime(st.phaseRemainingMs);
 const pr=$("classroom-progress");if(pr)pr.value=Math.max(0,Math.min(2700,2700-(st.remainingMs||0)/1000));
 const pause=$("classroom-pause");if(pause)pause.textContent=st.running?"Pauza":"Wznów";
}
function renderClassroom(){
 const cs=classroomSession;if(!cs)return;const st=cs.clock.getState();cs.lastPhase=st.phase;if(st.done&&classroomTimer){clearInterval(classroomTimer);classroomTimer=null;chime("bell");}
 const {subject,lesson,data}=cs,el=$("lesson-content");
 const phases=classPhases.map(([id,n,min],i)=>'<li class="classroom-phase '+(i<st.index?"done":i===st.index?"current":"")+'"'+(i===st.index?' aria-current="step"':'')+'><strong>'+safe(n)+'</strong><small>'+min+' min'+(i<st.index?" · zakończono":i===st.index?" · teraz":"")+'</small></li>').join("");
 const initial=!cs.root?.isConnected,focused=document.activeElement;
 const replacedFocus=!initial&&($("classroom-body")?.contains(focused)||$("classroom-nav")?.contains(focused));
 if(initial){
 el.innerHTML=`<div class="classroom-session"><div class="eyebrow">PEŁNA LEKCJA • ${safe(subject.label)}</div><h2>${safe(lesson.title)}</h2>${teacherAttribution(subject.id,cs.item?.teacherKey)}<div class="classroom-clock"><span class="classroom-time-caption" id="classroom-time-caption">MINĘŁO W GRZE</span><strong id="classroom-time" role="timer" aria-labelledby="classroom-time-caption" aria-live="off">${fmtClassElapsed(st.positionMs)} / 45:00</strong><small id="classroom-phase-time">${st.done?"Zakończono":"Ta część w grze: "+fmtClassTime(st.phaseRemainingMs)}</small><small id="classroom-actual">Rzeczywiście: ${fmtClassElapsed(st.elapsedMs)} / ${fmtClassTime(st.totalMs/st.rate)}</small><small id="classroom-virtual">Pozostało w grze: ${fmtClassTime(st.remainingMs)}</small><progress id="classroom-progress" max="2700" value="${Math.max(0,2700-(st.remainingMs||0)/1000)}" aria-label="Postęp planu 45 minut"></progress></div><ol class="classroom-phase-list">${phases}</ol><p class="inline-note">${st.rate===1?"Tempo rzeczywiste: 45 min.":"Tempo ×"+st.rate+": 45 min w grze odpowiada "+(45/st.rate)+" min naprawdę."} Możesz przejść dalej lub zrobić pauzę. Zegar symulacji jest oddzielony od rzeczywistego czasu. Po zakończeniu możesz rozwiązać quiz we własnym tempie.</p><div id="classroom-body"></div><div class="classroom-notes"><label for="classroom-note">Moje notatki (w tej sesji)</label><textarea id="classroom-note" rows="4" placeholder="Zapisz wzór, przykład lub pytanie…"></textarea></div><div id="classroom-nav" class="classroom-nav action-row"></div></div>`;
 const notes=$("classroom-note");notes.value=cs.notes;notes.addEventListener("input",()=>cs.notes=notes.value);
 cs.root=el.firstElementChild;
 }else{
  cs.root.querySelector(".classroom-phase-list").innerHTML=phases;
  updateClassroomClock();
 }
 const host=$("classroom-body");host.replaceChildren();

 const block=(title,body)=>{const a=document.createElement("section");a.className="teacher-board";const h=document.createElement("h3");h.textContent=title;const p=document.createElement("p");p.textContent=body;a.append(h,p);host.append(a);return a;};
 const list=(title,rows)=>{const a=document.createElement("section");a.className="panel";const h=document.createElement("h3");h.textContent=title;const ul=document.createElement("ul");for(const s of rows||[]){const li=document.createElement("li");li.textContent=s;ul.append(li);}a.append(h,ul);host.append(a);return a;};
 const prep=(x,title,idx)=>{if(!x)return;const sec=document.createElement("section");sec.className="classroom-practice panel";const h=document.createElement("h3");h.textContent=title;const p=document.createElement("p");p.textContent=x.prompt;const l=document.createElement("label");l.textContent="Twoja odpowiedź";const ans=document.createElement("textarea");ans.rows=3;ans.value=cs.answers[idx]||"";ans.addEventListener("input",()=>cs.answers[idx]=ans.value);l.append(ans);sec.append(h,p,l);
  if(x.hint){const d=document.createElement("details");const t=document.createElement("summary");t.textContent="Wskazówka";const v=document.createElement("p");v.textContent=x.hint;d.append(t,v);sec.append(d);}
  const d=document.createElement("details");const t=document.createElement("summary");t.textContent="Sprawdź przykładowe rozwiązanie";const v=document.createElement("p");v.textContent=x.solution;d.append(t,v);sec.append(d);host.append(sec);};
 if(st.phase==="intro")list("Cele dzisiejszej lekcji",data.objectives);
 else if(st.phase==="theory"){block("Nauczyciel wyjaśnia",lesson.explanation);let h=document.createElement("details");h.className="teacher-help-card";let sm=document.createElement("summary");sm.textContent="Zapytaj o zagadnienie";let hbox=document.createElement("div");h.append(sm,hbox);host.append(h);mountTeacherHelp(hbox,subject.id,{credit:false});}
 else if(st.phase==="examples"){block("Przykład z tablicy",lesson.example);if(data.demo){block("Przykład do przeanalizowania",data.demo.prompt);block("Rozwiązanie krok po kroku",data.demo.solution);}}
 else if(st.phase==="practice"){(data.practice||[]).forEach((q,i)=>prep(q,"Ćwiczenie "+(i+1),i));}
 else{list("Podsumowanie",data.summary);if(data.homework)prep(data.homework,"Zadanie do utrwalenia","homework");}
 const nav=$("classroom-nav");nav.replaceChildren();
 if(!st.done){const pause=button(st.running?"Pauza":"Wznów",()=>{const x=cs.clock.getState();if(x.running)cs.clock.pause();else cs.clock.resume();updateClassroomClock();},"secondary",nav);pause.id="classroom-pause";
 button("Następna część",()=>{stopReading();cs.clock.nextPhase();renderClassroom();},"primary",nav);
 button("Zakończ wcześniej",()=>{stopReading();cs.clock.finishEarly();renderClassroom();},"secondary",nav);
 }else button("Zakończ i rozwiąż quiz",()=>{if(classroomSession!==cs)return;disposeClassroom();quest={q:0,correct:0,answered:false,done:false,stage:"quiz"};renderQuestion();},"primary",nav);
 button("Odczytaj bieżący materiał",()=>{const text=st.phase==="intro"?(data.objectives||[]).join(". "):st.phase==="theory"?lesson.explanation:st.phase==="examples"?[lesson.example,data.demo?.prompt,data.demo?.solution].filter(Boolean).join(" "):st.phase==="practice"?(data.practice||[]).map(q=>q.prompt).join(". "):(data.summary||[]).join(". ");readLessonText(text);},"secondary",nav);button("Zatrzymaj czytanie",stopReading,"secondary",nav);
 button("Zakończ bez oceny",()=>closeModal(true),"secondary",nav);
 if(initial)focusStage(el);
 else if(replacedFocus){
  const next=host.querySelector("h3")||$("classroom-body");
  next.tabIndex=-1;next.focus({preventScroll:true});next.scrollIntoView({block:"nearest"});
 }

}
function startQuiz(attempt){
 if(quest!==attempt||!["theory","intro"].includes(attempt.stage)||attempt.done||attempt.q!==0||attempt.answered)return;
 attempt.stage="quiz";renderQuestion();
}
function currentQuestion(){return quest?.presentation?.[quest.q]||activeLesson?.lesson?.questions[quest?.q];}
function renderQuestion(){
 if(!activeLesson||!quest||quest.done||quest.stage!=="quiz")return;
 const {lesson,subject}=activeLesson,attempt=quest,index=quest.q;
 const q=currentQuestion(),total=lesson.questions.length;
 if(!q){finishLesson();return;}
 quest.answered=false;
 const el=$("lesson-content");
 el.innerHTML=`<div class="eyebrow">${safe(subject.label)} • ${activeLesson.homework?"PRACA DOMOWA":activeLesson.review?"POWTÓRKA":activeLesson.quickPractice?"TRENING":"ZADANIE"} ${index+1}/${total}</div><h2>${safe(lesson.title)}</h2><div class="lesson-progress"><progress value="${index+1}" max="${total}" aria-label="Numer zadania"></progress><span>${index+1}/${total}</span></div><p class="panel" style="white-space:pre-line">${safe(q.prompt)}</p><div class="choices" id="answers"></div><p class="inline-note">Możesz nacisnąć A, B, C lub D na klawiaturze.</p><div id="feedback" aria-live="polite"></div><div class="action-row" id="answer-actions"></div>`;
 q.choices.forEach((value,i)=>button(String.fromCharCode(65+i)+". "+value,()=>{
  if(quest===attempt&&quest.q===index)chooseAnswer(i);
 },"choice",$("answers")));focusStage(el);
}
function chooseAnswer(i){
 if(!quest||quest.answered||quest.done||quest.stage!=="quiz"||!$("answers"))return;
 const q=currentQuestion();
 if(!q||!Number.isInteger(i)||i<0||i>=q.choices.length)return;
 const result=quest.presentation?quizPresentation.grade(i,q):{correct:i===q.answer};
 if(!result)return;
 const attempt=quest,index=quest.q,total=activeLesson.lesson.questions.length,yes=result.correct===true;
 quest.answered=true;if(yes)quest.correct++;
 chime(yes?"correct":"wrong");
 [...$("answers").children].forEach((b,j)=>{b.disabled=true;if(j===q.answer)b.classList.add("good");else if(j===i)b.classList.add("bad");});
 $("feedback").innerHTML=`<div class="panel ${yes?"good":"bad"}"><strong>${yes?"Dobrze!":"Nie tym razem."}</strong><p style="white-space:pre-line">${safe(q.why)}</p></div>`;
 const next=button(index+1===total?"Zobacz wynik":"Następne zadanie",()=>{
  if(quest!==attempt||attempt.q!==index||!attempt.answered||attempt.done||attempt.stage!=="quiz")return;
  next.disabled=true;attempt.q++;renderQuestion();
 },"primary",$("answer-actions"));next.focus();
}
function openHomework(task,{returnTab="study"}={}){
 if(task.done){toast("Ta powtórka jest już wykonana.");return;}
 const subject=subj(task.subject),original=subject?.lessons.find(l=>l.id===task.lessonId);
 if(!subject||!original||!sim.completeHomework){toast("Nie udało się otworzyć zadania.");return;}
 // Two deliberately rotated original questions consolidate the same lesson, with no second grade.
 const n=original.questions.length,offset=Math.max(0,Number(task.day||0))%n,questions=[original.questions[offset],original.questions[(offset+1)%n]];
 activeLesson={homework:task,subject,lesson:{...original,questions},item:null,returnTab};quest={q:0,correct:0,answered:false,done:false,stage:"intro"};const attempt=quest;showModal("lesson");
 const el=$("lesson-content");el.innerHTML=`<div class="eyebrow">PRACA DOMOWA • ${safe(subject.label)}</div><h2>${safe(original.title)}</h2><div class="teacher-board"><strong>Powtórka w zeszycie</strong><p>Masz dwa pytania na przypomnienie metody. Nie ma oceny szkolnej ani limitu czasu.</p></div><div class="lesson-example"><strong>Przypomnienie</strong><p style="white-space:pre-line">${safe(original.example)}</p></div><div class="action-row" id="homework-actions"></div>`;button("Zacznij powtórkę",()=>startQuiz(attempt),"primary",$("homework-actions"));button("Wróć do dziennika",()=>showMenu(returnTab),"secondary",$("homework-actions"));
}
function openReview(r,{returnTab="study"}={}){
 const subject=subj(r.subject),lesson=subject?.lessons.find(l=>l.id===r.lessonId);
 if(!lesson||!sim.recordReview){toast("Powtórka jest niedostępna.");return;}
 if(!quizPresentation?.prepare||!quizPresentation?.grade){toast("Powtórka jest niedostępna.");return;}
 let presentation;
 try{presentation=quizPresentation.prepare(lesson.questions,random);}catch(_){toast("Nie udało się przygotować powtórki.");return;}
 activeLesson={review:r,subject,lesson,item:null,returnTab};quest={q:0,correct:0,answered:false,done:false,presentation,stage:"intro"};const attempt=quest;showModal("lesson");
 $("lesson-content").innerHTML=`<div class="eyebrow">POWTÓRKA • ${safe(subject.label)}</div><h2>${safe(lesson.title)}</h2><div class="teacher-board"><p>${safe(lesson.explanation)}</p></div><div class="lesson-example"><strong>Przykład</strong><p>${safe(lesson.example)}</p></div><p class="inline-note">Bez oceny, XP i limitu czasu.</p><div class="action-row" id="review-actions"></div>`;
 button("Zacznij powtórkę",()=>startQuiz(attempt),"primary",$("review-actions"));button("Wróć do dziennika",()=>showMenu(returnTab),"secondary",$("review-actions"));
}
function finishReview(){
 const {subject,lesson,returnTab}=activeLesson,correct=quest.correct,total=lesson.questions.length,attempt=quest;
 const r=sim.recordReview({subject:subject.id,lessonId:lesson.id,correct,total});updateSaveStatus();
 $("lesson-content").innerHTML=`<div class="eyebrow">POWTÓRKA • ZAKOŃCZONA</div><h2>${safe(lesson.title)}</h2><div class="panel"><strong>${correct} / ${total}</strong><p>Bez zmiany oceny ani XP.</p></div><p>${r?.ok?(sim.persistence==="saved"?"Wynik powtórki został zapisany.":"Wynik powtórki jest dostępny tylko w tej sesji."):"Nie udało się zaliczyć powtórki."}</p><div class="action-row" id="review-done"></div>`;
 button("Dziennik",()=>{if(quest===attempt)showMenu(returnTab||"study");},"primary",$("review-done"));button("Wróć do szkoły",()=>{if(quest===attempt)closeModal();},"secondary",$("review-done"));focusStage($("lesson-content"));
}
function finishHomework(){const h=activeLesson.homework,correct=quest.correct,total=activeLesson.lesson.questions.length,attempt=quest,returnTab=activeLesson.returnTab;
 const r=sim.completeHomework({id:h.id,correct,total})||{};updateHUD();
 const el=$("lesson-content");el.innerHTML=`<div class="eyebrow">PRACA DOMOWA • ZAKOŃCZONA</div><h2>${safe(activeLesson.lesson.title)}</h2><div class="panel"><strong>${correct} / ${total}</strong><p>+${safe(r.xpEarned||0)} XP • Bez dopisywania oceny.</p></div><p>${r.ok?(sim.persistence==="saved"?"Powtórka jest zapisana w dzienniku.":"Praca domowa jest zaliczona tylko w tej sesji."):"Nie udało się zaliczyć pracy domowej."}</p><div class="action-row" id="homework-done"></div>`;
 button("Dziennik",()=>{if(quest===attempt)showMenu(returnTab||"study");},"primary",$("homework-done"));button("Wróć do szkoły",()=>{if(quest===attempt)closeModal();},"secondary",$("homework-done"));focusStage(el);
}
function finishLesson(){
 if(!quest||quest.done||quest.stage!=="quiz"||!activeLesson||quest.q!==activeLesson.lesson.questions.length)return;quest.done=true;quest.stage="done";
 if(activeLesson.quickPractice){finishStudyTopic();return;}
 if(activeLesson.homework){finishHomework();return;}
 if(activeLesson.review){finishReview();return;}
 const {subject,lesson,direct,returnTab}=activeLesson,correct=quest.correct,total=lesson.questions.length;
 const result=sim.finishLesson({subject:subject.id,lessonId:lesson.id,correct,total})||{};
 const scheduled=result.advanced===true,dayDone=result.dayDone===true;updateSaveStatus();
 const e=$("lesson-content");e.innerHTML=`<div class="eyebrow">LEKCJA UKOŃCZONA</div><h2>${safe(lesson.title)}</h2><div class="panel"><p style="font-size:clamp(2rem,7vw,4rem);font-weight:800;margin:.2rem 0">${correct} / ${total}</p><p>${result.reason==="practice"?"Ocena treningowa":"Ocena"}: <strong>${safe(formatGrade(result.grade))}</strong> · +${safe(result.xpEarned??0)} XP</p>${result.reason==="practice"?"<p class='inline-note'>Powtórka bez dopisywania drugiej oceny ani XP.</p>":""}</div><p>${scheduled?(dayDone?"Koniec dzisiejszych lekcji. Następny dzień rozpoczniesz w dzienniku.":"Dzwonek na przerwę. Możesz odpocząć i rozpocząć kolejną lekcję z menu."):"Możesz teraz spróbować innego tematu."}</p><p class="inline-note">${sim.persistence==="saved"?"Postęp zapisany w tej przeglądarce.":"Ten wynik jest dostępny tylko w tej sesji."}</p><div class="action-row" id="finish-actions"></div>`;
 if(direct){
  button("Wróć do dziennika",()=>{showMenu(returnTab||"today");chime("bell");},"primary",$("finish-actions"));
  button("Wróć do świata 3D",closeModal,"secondary",$("finish-actions"));
 }else{
  button("Wróć na korytarz",()=>{closeModal();updateHUD();chime("bell");if(scheduled)toast(dayDone?"Koniec dnia! Otwórz dziennik.":"Przerwa! Otwórz dziennik, żeby ruszyć dalej.");},"primary",$("finish-actions"));button("Dziennik",showMenu,"secondary",$("finish-actions"));
 }
 focusStage(e);
}
function handleKey(event){
 if(!isLessonOpen()||!quest||quest.stage!=="quiz"||!$("answers")||quest.answered||quest.done||event.repeat||
  !/^Key[A-D]$/.test(event.code)||event.ctrlKey||event.altKey||event.metaKey||event.isComposing)return false;
 const index=event.code.charCodeAt(3)-65,q=currentQuestion();
 if(!q||index<0||index>=q.choices.length)return false;
 event.preventDefault();chooseAnswer(index);return true;
}
function clear(){activeLesson=null;quest=null;}
function returnTab(){return activeLesson?.returnTab||null;}
function hasUnsaved(){return !!classroomSession||!!(quest&&!quest.done&&(quest.answered||quest.q>0));}
function pause(){classroomSession?.clock.pause();updateClassroomClock();}
return Object.freeze({showStudyCatalog,openStudyTopic,isUngradedPractice,openLesson,openDirectLesson,beginQuiz,chooseAnswer,finishLesson,openHomework,openReview,disposeClassroom,clear,hasUnsaved,returnTab,pause,handleKey});
}
global.SchoolLearning=Object.freeze({create:createLearning});
})(window);
