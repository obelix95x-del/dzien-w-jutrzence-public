/* Local fictional New Year's celebration. No automatic playback, remote calls,
   wall-clock alteration, notifications, or game-world changes. */
(function(root){
'use strict';
const TARGET=Date.UTC(2026,11,31,23,0,0); // 00:00 on 1 January 2027, Europe/Warsaw (CET)
const CELEBRATION_MS=42000;
const TRACKS=Object.freeze([
 Object.freeze({file:'disco.mp3',label:'Korytarz disco',genre:'Disco · 116 BPM',bpm:116}),
 Object.freeze({file:'pop.mp3',label:'Północny błysk',genre:'Pop · 124 BPM',bpm:124}),
 Object.freeze({file:'electro.mp3',label:'Trójka odlicza',genre:'Electro · 132 BPM',bpm:132}),
 Object.freeze({"file":"funiculi.mp3","label":"Funiculì Funiculà (1880)","genre":"Tarantela · 132 BPM","bpm":132}),
 Object.freeze({"file":"auld-lang-syne-2027.mp3","label":"Auld Lang Syne (1806)","genre":"Noworoczny pop · 118 BPM","bpm":118})
]);
const clamp=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
function split(seconds){
 const t=Math.max(0,Math.ceil(seconds));
 return [Math.floor(t/86400),Math.floor(t/3600)%24,Math.floor(t/60)%60,t%60];
}
function create({document:doc=root.document,audioFactory=()=>new root.Audio(),wallNow=()=>Date.now(),onOpen,onClose,onJoin,onCelebrate,onSpeech,getShowCueStatus,onHallDemo,canShowView,onShowView,trackTitles}={}){
 let dialog=null,ui=null,audio=null,loadedFile=null,track=0,wants=false,playing=false,disposed=false,opener=null,joining=false;
 let master=1,muted=false,speaking=false,hidden=false,reduced=false,own=.58,gain=0,stamp=null,nonce=0;
 let remaining=null,afterMidnight=false,celebrated=false,lastWall=null,pendingMidnight=false,demoEnd=null,demoLeft=null,confettiEnd=0,lastPaint=-1,status='';

 let celebration=null,celebrationFX=null,celebrationLaunch=null,celebrationTitle=null,celebrationMode=null,celebrationUntil=0,celebrationLed=false,celebrationDemo=false,gameActive=false;
 let celebrationPhase=null,celebrationProgress=null,celebrationView=null,lastCelebrationAct='',lastCelebrationSecond=-1,liveSky=false;
 let speechFired=false,speechNotice=null,speechVisible=false,demoType=null;
 const listeners=[];
 function on(el,key,fn){if(!el?.addEventListener)return;el.addEventListener(key,fn);listeners.push(()=>el.removeEventListener?.(key,fn));}
 function el(tag,props={},...children){
   const node=doc.createElement(tag);for(const [k,v] of Object.entries(props)){if(k==='text')node.textContent=v;else if(k==='class')node.className=v;else if(k==='hidden')node.hidden=v;else if(k==='value')node.value=v;else node.setAttribute(k,String(v));}
   if(children.length)node.append(...children);return node;
 }
 const button=text=>el('button',{text,type:'button'});
 let queue=TRACKS,blobUrl=null,failures=0;
 const local=()=>queue!==TRACKS;
 const title=i=>local()?queue[i].label:typeof trackTitles?.[i]==='string'&&trackTitles[i].trim()?trackTitles[i].trim().slice(0,70):TRACKS[i].label;
 function releaseUrl(){
  if(blobUrl){root.URL.revokeObjectURL(blobUrl);blobUrl=null;}
 }
 function refreshQueue(){
  ui.select.replaceChildren();
  queue.forEach((t,i)=>ui.select.append(el('option',{value:String(i),text:local()?(i+1)+'. '+title(i):title(i)+' · '+t.genre})));
  ui.reset.hidden=!local();
  buttons();
 }
 function replaceQueue(next){
  const resume=wants;
  halt();releaseUrl();loadedFile=null;failures=0;queue=next;track=0;
  refreshQueue();
  if(resume)play(true);
  else note('Lista gotowa. Kliknij Odtwórz lub Idź na imprezę.');
 }
 function mediaError(){
  if(!wants)return;
  if(local()&&++failures<queue.length){
   changeTrack((track+1)%queue.length,true);
   note('Pominięto plik, którego nie można odtworzyć.');
  }else{
   failures=0;loadedFile=null;
   halt('Nie udało się odtworzyć muzyki. Wybierz inny plik lub wróć do muzyki gry.');
  }
 }
 function source(file){
  // Optional offline build substitution. Do not accept arbitrary external URLs.
  const data=root.SchoolNewYearAudioData?.[file]||root.SchoolNewYearAudioData?.['party/'+file];
  if(typeof data==='string'){
   if(/^data:audio\/(?:mpeg|mp3);base64,[A-Za-z0-9+/=\r\n]+$/i.test(data))return data;
   if(/^[A-Za-z0-9+/=\r\n]+$/.test(data)&&data.length>128)return 'data:audio/mpeg;base64,'+data;
  }
  return 'party/'+file;
 }
 function note(text){if(status===text)return;status=text;if(ui)ui.status.textContent=text;}
 function buttons(){
  if(!ui)return;ui.play.textContent=wants?'Pauza':'Odtwórz';ui.play.setAttribute('aria-pressed',String(wants));
  ui.now.textContent=(track+1)+' / '+queue.length+' · '+title(track)+(local()?'':' · '+queue[track].genre);ui.select.value=String(track);
  ui.badge.textContent=wants?(muted||master===0?'Muzyka wyciszona':speaking?'Muzyka ciszej, aby było słychać rozmowę':playing?'Muzyka gra':'Uruchamianie muzyki…'):'Muzyka zatrzymana';
 }
 function targetGain(){return wants&&!muted&&!hidden?own*master*(speaking?.22:1):0;}
 function applyVolume(immediate=false,dt=0){
  if(!audio)return;
  const silent=muted||hidden||master===0;
  if(audio.muted!==silent)audio.muted=silent;
  const target=targetGain();
  gain=immediate?target:gain+(target-gain)*(1-Math.exp(-Math.max(0,dt)/(speaking?125:230)));
  if(Math.abs(gain-target)<.0008)gain=target;
  const level=clamp(gain);if(audio.volume!==level)audio.volume=level;
 }
 function halt(message='Muzyka zatrzymana.'){
  nonce++;wants=playing=false;gain=0;
  if(audio){try{audio.pause();audio.volume=0;}catch{}}
  note(message);buttons();
 }
 function ensure(){
  if(audio)return true;
  try{
   audio=audioFactory();if(!audio||typeof audio.play!=='function')throw new Error('Unsupported audio');
   audio.preload='none';audio.loop=false;audio.volume=0;audio.muted=muted||hidden||master===0;
   on(audio,'ended',()=>{if(wants&&!hidden)changeTrack((track+1)%queue.length,true);});
   on(audio,'error',mediaError);
   on(audio,'playing',()=>{if(wants){failures=0;playing=true;buttons();}});
   return true;
  }catch{audio=null;note('Odtwarzanie muzyki nie jest dostępne w tej przeglądarce.');return false;}
 }
 function play(reload=false){
  if(disposed||hidden||!ensure())return false;
  if(muted||master===0){note('Uwaga: dźwięk gry jest wyciszony. Włącz go w ustawieniach gry, aby usłyszeć muzykę.');}
  const id=++nonce;
  try{
   const file=queue[track].file;
   if(reload||loadedFile!==file){
    audio.pause();releaseUrl();
    if(local())blobUrl=root.URL.createObjectURL(file);
    audio.src=blobUrl||source(file);loadedFile=file;audio.currentTime=0;
   }
   wants=true;playing=false;gain=0;audio.volume=0;applyVolume(false,0);buttons();
   if(!muted&&master>0)note('Włączono muzykę. Możesz zamknąć okno i grać dalej.');
   const result=audio.play();if(result&&typeof result.then==='function')result.then(()=>{if(id===nonce&&wants){playing=true;buttons();}}).catch(()=>{if(id!==nonce)return;if(local()&&audio.error){mediaError();return;}halt('Przeglądarka nie uruchomiła muzyki. Kliknij Odtwórz ponownie.');});
   else{playing=true;buttons();}
   return true;
  }catch{halt('Nie udało się uruchomić muzyki.');return false;}
 }
 function changeTrack(i,resume=wants){
  if(!Number.isInteger(i)||i<0||i>=queue.length)return;
  if(i===track&&!resume){buttons();return;}
  track=i;nonce++;if(audio){try{audio.pause();}catch{}}
  if(resume)play(true);else{wants=playing=false;note('Wybrano utwór. Kliknij Odtwórz.');buttons();}
 }
 function confetti(now){
  if(!ui||!dialog.open||reduced||root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
  const host=ui.confetti;host.replaceChildren();
  for(let i=0;i<20;i++){const bit=el('span',{'aria-hidden':'true'});bit.style.setProperty('--x',((i*37)%95)+'%');bit.style.setProperty('--delay',((i*19)%1100)+'ms');bit.style.setProperty('--spin',(110+(i%6)*53)+'deg');bit.style.setProperty('--tone',['#f2cd72','#ffdfa0','#a4dbd2','#e1b4e3','#e9dede'][i%5]);host.append(bit);}
  confettiEnd=now+4300;
 }
 function hideCelebration(){if(celebration)celebration.hidden=true;celebrationFX?.replaceChildren();celebrationLaunch?.replaceChildren();celebrationUntil=0;lastCelebrationAct='';lastCelebrationSecond=-1;liveSky=false;if(ui){ui.tryDemo.disabled=false;ui.fullDemo.disabled=false;if(ui.hallDemo)ui.hallDemo.disabled=false;}}
 function viewAvailable(){return typeof canShowView==='function'&&typeof onShowView==='function'&&canShowView()===true;}
 function overlayClass(){if(celebration)celebration.className='party-cheer-overlay'+(dialog?.open?' in-party-dialog':'')+(liveSky&&!dialog?.open?' has-live-sky':'');}
 function chooseView(view){
  if(!viewAvailable())return;
  if(dialog?.open){joining=true;closeParty();}
  onShowView?.(view);
 }
 function celebrationHost(){
  if(celebration)return;
  celebration=el('aside',{id:'party-cheer-overlay',class:'party-cheer-overlay',hidden:true,'aria-label':'Powitanie Nowego Roku'});
  celebrationFX=el('div',{class:'party-fireworks','aria-hidden':'true'});
  celebrationLaunch=el('div',{class:'party-launch-vignette',role:'img','aria-label':'Fikcyjny prowadzący uruchamia cyfrowe światła sceny'});
  celebrationMode=el('p',{class:'party-celebration-mode'});
  celebrationTitle=el('strong',{class:'party-celebration-title',text:'Pan Marek rozpoczyna pokaz!'});
  celebrationPhase=el('p',{class:'party-finale-phase',role:'status','aria-live':'polite'});
  celebrationProgress=el('div',{class:'party-finale-progress','aria-hidden':'true'},el('span'));
  const dismiss=button('Zamknij pokaz');dismiss.className='party-celebration-dismiss';
  const skyView=button('Spójrz na niebo'),stageView=button('Widok sceny');
  skyView.setAttribute('aria-label','Spójrz w górę, na cyfrowe niebo hali');stageView.setAttribute('aria-label','Spójrz na scenę z obecnego miejsca');
  on(skyView,'click',()=>chooseView('sky'));on(stageView,'click',()=>chooseView('stage'));
  for(const ctl of [skyView,stageView])on(ctl,'keydown',e=>{if(e.code==='Space'||e.code==='Enter'||e.code==='NumpadEnter')e.stopPropagation?.();});
  celebrationView=el('div',{class:'party-finale-views',hidden:true},skyView,stageView);
  celebration.append(celebrationFX,el('div',{class:'party-celebration-card'},celebrationMode,el('div',{class:'party-finale-head'},el('span',{class:'party-celebration-year',text:'2027'}),el('div',{},celebrationTitle,el('strong',{class:'party-celebration-cheer',text:'SIUUUU!'}))),celebrationLaunch,celebrationPhase,celebrationProgress,el('p',{class:'party-finale-hint',text:'W hali spójrz w górę lub użyj przycisku widoku. Możesz nadal swobodnie chodzić.'}),el('div',{class:'party-finale-actions'},celebrationView,dismiss)));
  on(dismiss,'click',hideCelebration);
  on(dismiss,'keydown',e=>{if(e.code==='Space'||e.code==='Enter'||e.code==='NumpadEnter')e.stopPropagation?.();});
 }
 function displayLaunch(){
  // Symbolic, fictional animation of a virtual stage-light cue. No real equipment
  // or launch mechanism is represented. The DOM is rebuilt to replay the animation.
  const staticMode=reduced||root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  celebrationLaunch.className='party-launch-vignette'+(staticMode?' static':'');
  const person=el('span',{class:'party-launch-host','aria-hidden':'true'},
   el('span',{class:'party-launch-head'}),el('span',{class:'party-launch-torso'}),el('span',{class:'party-launch-arm'}));
  const consoleLight=el('span',{class:'party-launch-console','aria-hidden':'true'},
   el('span',{class:'party-launch-display',text:'ŚWIATŁA SCENY'}),
   el('span',{class:'party-launch-start',text:'START POKAZU'}));
  const stage=el('span',{class:'party-launch-stage'},person,consoleLight,
   el('span',{class:'party-launch-light-beam','aria-hidden':'true'}));
  celebrationLaunch.replaceChildren(stage,el('span',{class:'party-launch-caption',text:'CYFROWY POKAZ ŚWIATEŁ'}));
 }
 function displayFireworks(now){
  celebrationFX.replaceChildren();
  const still=reduced||root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  celebrationFX.className='party-fireworks'+(still?' static':'');
  // Fallback for users outside the hall or in the panel. Keep the actual 3D
  // scene visible and avoid hundreds of animated elements on modest devices.
  for(let i=0;i<12;i++){
   const star=el('span',{class:still?'party-static-star':'party-finale-glimmer',text:'✦'});
   star.style.setProperty('--left',((i*37)%90+5)+'%');star.style.setProperty('--top',((i*23)%85+4)+'%');
   star.style.setProperty('--delay',-(i%6)*.8+'s');star.style.setProperty('--tone',['#f2cd72','#97deed','#d5b6fb'][i%3]);
   celebrationFX.append(star);
  }
 }
 function updateCelebration(now){
  if(!celebrationUntil||!celebration)return;
  const elapsed=Math.max(0,Math.min(CELEBRATION_MS,(now-(celebrationUntil-CELEBRATION_MS)))),second=Math.floor(elapsed/1000);
  const view=viewAvailable();if(liveSky!==view){liveSky=view;overlayClass();}if(celebrationView.hidden!==!view)celebrationView.hidden=!view;
  // Live 3D caption uses no decorative duplicate of the actor once the cue ends.
  const launchHidden=elapsed>=4600||!celebrationLed||liveSky&&!dialog?.open;if(celebrationLaunch.hidden!==launchHidden)celebrationLaunch.hidden=launchHidden;
  const label=root.SchoolConcertSky?.actAt?.(elapsed/1000)?.title||(elapsed<10800?'1 / 4 · Powitanie 2027':elapsed<21000?'2 / 4 · Taniec zorzy':elapsed<32000?'3 / 4 · Korony światła':'4 / 4 · Złoty finał');
  if(label!==lastCelebrationAct){lastCelebrationAct=label;celebrationPhase.textContent=label;}
  if(second!==lastCelebrationSecond){lastCelebrationSecond=second;celebrationProgress.style.setProperty('--party-progress',Math.min(100,elapsed/CELEBRATION_MS*100)+'%');}
  if(elapsed>=4600&&celebrationTitle.textContent!=='Cyfrowe niebo 2027')celebrationTitle.textContent='Cyfrowe niebo 2027';
 }
 function showCelebration(demo,now,real){
  if(!doc?.body||hidden||doc.hidden)return;
  celebrationHost();(dialog?.open?dialog:doc.body).append(celebration);
  liveSky=viewAvailable();overlayClass();
  celebrationMode.textContent=demo?'PRÓBA · pokaz cyfrowy':'PÓŁNOC W POLSCE · pokaz cyfrowy';
  celebration.hidden=false;celebrationUntil=now+CELEBRATION_MS;celebrationDemo=!!demo;lastCelebrationAct='';lastCelebrationSecond=-1;
  const ready=typeof getShowCueStatus==='function'?!!getShowCueStatus()?.ready:true;celebrationLed=ready;
  celebrationTitle.textContent=ready?'Pan Marek rozpoczyna pokaz!':'Rozpoczyna się cyfrowy pokaz świateł';
  if(ready)displayLaunch();else celebrationLaunch.replaceChildren();
  displayFireworks(now);updateCelebration(now);if(ui){ui.tryDemo.disabled=true;ui.fullDemo.disabled=true;if(ui.hallDemo)ui.hallDemo.disabled=true;}
  // Parent owns opt-in audio and game choreography. This module never starts
  // new audio in response to a wall-clock event.
  onCelebrate?.({demo:!!demo,at:real});
 }
 function showSpeechNotice(mode){
  if(!mode){if(speechNotice&&!speechNotice.hidden)speechNotice.hidden=true;speechVisible=false;return;}
  if(!speechNotice){speechNotice=el('aside',{id:'party-speech-notice',class:'party-speech-notice',role:'status'});}
  if(speechVisible!==mode){speechNotice.textContent=mode==='real'?'Przemowa dyrektora w grze do północy':'Próba · fikcyjna przemowa dyrektora w grze';speechVisible=mode;}
  const parent=dialog?.open?dialog:doc.body;if(speechNotice.parentNode!==parent)parent.append(speechNotice);
  const noticeClass='party-speech-notice'+(dialog?.open?' in-party-dialog':'');if(speechNotice.className!==noticeClass)speechNotice.className=noticeClass;if(speechNotice.hidden)speechNotice.hidden=false;
 }
 function startDemo(type){
  const real=wallNow();
  if(celebrationUntil){if(ui)ui.demo.textContent='Pokaz już trwa. Poczekaj na finał lub zamknij pokaz, aby powtórzyć próbę.';return false;}
  if(real>=TARGET-60000&&real<TARGET){if(ui)ui.demo.textContent='Teraz trwa prawdziwe odliczanie. Próbę uruchom po północy.';return;}
  demoType=type;demoEnd=(stamp??0)+(type==='speech'?60000:10000);demoLeft=null;
  ui.tryDemo.textContent='Uruchom próbę 10 s od nowa';ui.fullDemo.textContent='Próba: przemowa + pokaz (60 s)';
  if(type==='speech'){showSpeechNotice('demo');onSpeech?.({demo:true,at:real,offsetSec:0});}
  renderClock(real,stamp??0);
 }
 function renderClock(real=wallNow(),now=stamp??0){
  if(!Number.isFinite(real))return;
  const seconds=Math.max(0,Math.ceil((TARGET-real)/1000));
  const crossed=lastWall!==null&&lastWall<TARGET&&real>=TARGET;lastWall=real;
  if(crossed&&!celebrated&&real-TARGET<=60000&&(gameActive||wants||dialog?.open))pendingMidnight=true;
  if(seconds!==remaining){
   remaining=seconds;afterMidnight=seconds===0;
   if(ui){const v=split(seconds);ui.digits.forEach((digit,i)=>{digit.textContent=String(v[i]).padStart(2,'0');});ui.congrats.hidden=!afterMidnight;ui.before.hidden=afterMidnight;}
  }
  const eligible=!hidden&&!doc?.hidden&&(gameActive||wants||dialog?.open);
  const lastMinute=real>=TARGET-60000&&real<TARGET;
  if(lastMinute&&eligible){
   if(!speechFired){
    speechFired=true;
    if(celebrationUntil&&celebrationDemo)hideCelebration();
    if(demoEnd!==null){demoEnd=null;demoType=null;demoLeft=null;if(ui)ui.demo.textContent='Próba ustąpiła prawdziwej przemowie przed północą.';}
    onSpeech?.({demo:false,at:real,offsetSec:Math.max(0,Math.min(59.999,(real-(TARGET-60000))/1000))});
   }
   showSpeechNotice('real');
  }else if(demoEnd!==null&&demoType==='speech'&&!hidden&&!doc?.hidden){showSpeechNotice('demo');}
  else showSpeechNotice(null);
  if(pendingMidnight&&!celebrated){
   if(real-TARGET>60000){pendingMidnight=false;celebrated=true;}
   else if(!hidden&&!doc?.hidden&&(gameActive||wants||dialog?.open)){pendingMidnight=false;celebrated=true;showCelebration(false,now,real);}
  }
  if(ui&&demoEnd!==null){
   const n=Math.max(0,Math.ceil((demoEnd-now)/1000));
   if(n!==demoLeft){
    demoLeft=n;ui.demo.textContent=n?(demoType==='speech'?'Próba przemowy: ':'Próba pokazu: ')+n+' s':'Próba zakończona! Tak wyglądałoby powitanie roku.';
    if(n>0&&n<=6&&gameActive&&typeof getShowCueStatus==='function'){
      const cue=getShowCueStatus();
      ui.demo.textContent+=' · '+(cue?.ready?'Pan Marek jest przy konsoli.':cue?.active?'Zamknij panel, aby zobaczyć podejście Pana Marka.':'Pan Marek jeszcze idzie do hali — gdy będzie przy scenie, uruchom próbę ponownie.');
    }
   }
   if(n===0){demoEnd=null;demoType=null;ui.tryDemo.textContent='Powtórz próbę 10 s';ui.fullDemo.textContent='Powtórz przemowę i pokaz (60 s)';showSpeechNotice(null);showCelebration(true,now,real);}
  }
  if(ui&&confettiEnd&&now>=confettiEnd){ui.confetti.replaceChildren();confettiEnd=0;}
  if(celebrationUntil&&now>=celebrationUntil)hideCelebration();else if(celebrationUntil)updateCelebration(now);
 }
 function build(){
  if(dialog)return;
  dialog=el('dialog',{class:'school-party',id:'school-newyear-party','aria-labelledby':'school-party-title'});
  const header=el('header',{class:'party-head'},el('div',{},el('p',{class:'party-eyebrow',text:'ARENA KONCERTOWA · WIECZÓR SYLWESTROWY'}),el('h2',{id:'school-party-title',text:'Sylwester z Trójką ✦'})));
  const close=button('Zamknij');close.className='party-close';close.setAttribute('aria-label','Zamknij panel sylwestrowy');header.append(close);
  const digits=[],blocks=el('div',{class:'party-count','aria-label':'Czas do północy według zegara urządzenia'});
  for(const name of ['dni','godziny','minuty','sekundy']){const d=el('strong',{text:'00'});digits.push(d);blocks.append(el('div',{},d,el('small',{text:name})));}
  const before=el('p',{class:'party-hint',text:'Odliczanie do 1 stycznia 2027, godz. 00:00 w Polsce (Europe/Warsaw). Opiera się na zegarze twojego urządzenia.'});
  const congrats=el('div',{class:'party-congrats',hidden:true},el('strong',{text:'Szczęśliwego Nowego Roku 2027!'}),el('span',{text:'Niech to będzie dobry rok, pełen pomysłów, nauki i zabawy.'}));
  const tryDemo=button('Próba odliczania · 10 s'),fullDemo=button('Próba: przemowa + pokaz (60 s)'),hallDemo=typeof onHallDemo==='function'?button('Próba pokazu w hali · 10 s'):null,demo=el('p',{class:'party-demo',text:'Próba jest osobną zabawą. Po starcie pokazu w hali użyj widoku nieba lub sceny; zegar rzeczywisty nie zmienia się.'});
  const select=el('select',{id:'party-track','aria-label':'Wybór muzyki'});
  const files=el('input',{type:'file',multiple:'',accept:'audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac,.opus',hidden:true,id:'party-files'});
  const add=button('Dodaj utwory'),reset=button('Muzyka gry');
  add.id='party-add';reset.id='party-reset';
  on(add,'click',()=>files.click());
  on(reset,'click',()=>replaceQueue(TRACKS));
  on(files,'change',()=>{
   const batch=Array.from(files.files||[]);files.value='';
   if(!batch.length)return;
   const songs=batch.filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|wav|ogg|flac|aac|opus)$/i.test(f.name))
    .map(file=>({file,label:file.name.replace(/\.[^.]+$/,'')||file.name}));
   if(!songs.length){note('Wybierz pliki audio, np. MP3.');return;}
   if(local()){queue.push(...songs);refreshQueue();note('Dodano do kolejki: '+songs.length+'.');}
   else replaceQueue(songs);
  });
  const nowText=el('p',{class:'party-track-name'}),badge=el('p',{class:'party-play-status'}),playButton=button('Odtwórz'),next=button('Następny utwór');
  playButton.className='party-primary';playButton.setAttribute('aria-pressed','false');
  const volume=el('input',{type:'range',min:'0',max:'100',step:'1',value:String(Math.round(own*100)),'aria-label':'Głośność muzyki'}),vol=el('output',{text:Math.round(own*100)+'%'});
  const statusEl=el('p',{class:'party-status',role:'status','aria-live':'polite',text:'Muzyka odtwarzana wyłącznie po kliknięciu.'});
  const controls=el('section',{class:'party-section'},el('h3',{text:'Muzyka na imprezę'}),nowText,select,el('div',{class:'party-actions'},playButton,next),files,el('div',{class:'party-actions party-files'},add,reset),el('p',{class:'party-local-note',text:'Wybierz kilka plików z urządzenia. Zagrają po kolei w pętli, tylko u Ciebie, do odświeżenia strony.'}),el('label',{class:'party-volume'},el('span',{text:'Głośność'}),volume,vol),badge,statusEl);
  const countdown=el('section',{class:'party-section party-midnight'},el('h3',{text:'Prawdziwe odliczanie do północy'}),blocks,before,congrats,el('div',{class:'party-actions'},...([tryDemo,fullDemo,hallDemo].filter(Boolean))),demo);
  const footer=el('footer',{class:'party-foot'},el('p',{text:'Kliknij ‘Idź na imprezę’, aby włączyć muzykę i wybrać wielką arenę. Muzyka gra także po zamknięciu tego okna.'}));
  if(typeof onJoin==='function'){const join=button('Idź na imprezę');join.className='party-primary';footer.append(join);on(join,'click',()=>{if(!wants)play();joining=true;closeParty();onJoin();});}
  const program=el('section',{class:'party-program','aria-label':'Program koncertu'},
    el('div',{class:'party-program-brand'},el('span',{class:'party-live-mark',text:'● NA ŻYWO W GRZE'}),el('strong',{text:'Wielka Arena 2027'}),el('p',{text:'Rozświetlona scena, muzyka i tańcząca publiczność. Finał 42 s, cztery części cyfrowego pokazu.'})),
    el('div',{class:'party-program-list'},el('div',{},el('small',{text:'TERAZ'}),el('strong',{text:'Koncert i taniec'})),el('div',{},el('small',{text:'23:59'}),el('strong',{text:'Przemowa dyrektora'})),el('div',{},el('small',{text:'00:00'}),el('strong',{text:'Pokaz i wspólne SIUUUU!'}))));
  const confettiEl=el('div',{class:'party-confetti','aria-hidden':'true'});
  dialog.append(header,program,el('div',{class:'party-body'},countdown,controls),footer,confettiEl);doc.body.append(dialog);
  ui={digits,before,congrats,tryDemo,fullDemo,hallDemo,demo,select,reset,now:nowText,play:playButton,badge,status:statusEl,confetti:confettiEl};
  refreshQueue();
  if(celebrationUntil){tryDemo.disabled=true;fullDemo.disabled=true;if(hallDemo)hallDemo.disabled=true;}
  on(close,'click',closeParty);
  on(dialog,'close',closed);
  on(select,'change',()=>changeTrack(Number(select.value)));
  on(next,'click',()=>changeTrack((track+1)%queue.length));
  on(playButton,'click',()=>{if(wants)halt();else play();});
  on(volume,'input',()=>{own=clamp(Number(volume.value)/100);vol.textContent=Math.round(own*100)+'%';});
  on(tryDemo,'click',()=>startDemo('quick'));
  on(fullDemo,'click',()=>startDemo('speech'));
  if(hallDemo)on(hallDemo,'click',()=>{if(onHallDemo?.()){startDemo('quick');if(demoEnd!==null&&demoType==='quick'){joining=true;closeParty();}}else ui.demo.textContent='Najpierw wejdź do fikcyjnej hali, aby obejrzeć postać Pana Marka i cyfrowy pokaz.';});
  on(doc,'visibilitychange',()=>{if(doc.hidden)halt('Zakładka została ukryta. Kliknij Odtwórz, aby wznowić.');});
  on(root,'pagehide',()=>halt('Muzyka zatrzymana.'));
  buttons();
 }
 function closed(){
  if(ui){ui.confetti.replaceChildren();confettiEnd=0;}
  if(celebration&&!celebration.hidden){doc.body.append(celebration);overlayClass();updateCelebration(stamp??0);}
  if(speechNotice&&!speechNotice.hidden){doc.body.append(speechNotice);speechNotice.className='party-speech-notice';}
  if(demoEnd===null&&ui){demoLeft=null;ui.demo.textContent='Próba jest osobną zabawą, nie zmienia prawdziwego odliczania.';ui.tryDemo.textContent='Próba odliczania · 10 s';ui.fullDemo.textContent='Próba: przemowa + pokaz (60 s)';}
  const el=opener,join=joining;opener=null;joining=false;onClose?.();if(!join)el?.focus?.({preventScroll:true});
 }
 function closeParty(){if(dialog?.open)dialog.close();}
 function open(from){
  if(disposed||!doc?.body)return false;
  build();if(dialog.open)return true;opener=from||doc.activeElement;
  dialog.showModal();onOpen?.();if(celebration&&!celebration.hidden){dialog.append(celebration);overlayClass();updateCelebration(stamp??0);}remaining=null;renderClock();buttons();return true;
 }
 function update({now,active:inGame=false,muted:mute=false,masterVolume=1,speaking:voice=false,hidden:away=false,reducedMotion=false}={}){
  if(disposed)return;
  const changed=muted!==!!mute||master!==clamp(masterVolume)||speaking!==!!voice;
  const motionChanged=reduced!==!!reducedMotion;gameActive=!!inGame;
  muted=!!mute;master=clamp(masterVolume);speaking=!!voice;reduced=!!reducedMotion;
  if(away&&!hidden&&wants)halt('Zakładka została ukryta. Kliknij Odtwórz, aby wznowić.');
  hidden=!!away;
  if(!Number.isFinite(now))return;
  const dt=stamp===null?0:Math.min(250,Math.max(0,now-stamp));stamp=now;
  if(audio&&(gain>0||wants||changed))applyVolume(false,dt);
  if(dialog?.open&&changed)buttons();
  if(reduced&&confettiEnd){ui?.confetti.replaceChildren();confettiEnd=0;}
  if(motionChanged&&celebrationUntil){if(celebrationLed)displayLaunch();displayFireworks(now);updateCelebration(now);}
  // Track actual midnight even when the party dialog is closed. Time is sampled
  // rather than recalculated per frame; no late startup show or repeated midnight.
  const interval=gameActive||wants||dialog?.open||celebrationUntil||demoEnd!==null?150:750;
  if(now-lastPaint>=interval||lastPaint<0){lastPaint=now;renderClock(wallNow(),now);}
 }
 function dispose(){if(disposed)return;disposed=true;halt();closeParty();if(audio){audio.removeAttribute?.('src');try{audio.load?.();}catch{}}releaseUrl();queue=TRACKS;loadedFile=null;hideCelebration();while(listeners.length)listeners.pop()();celebration?.remove();speechNotice?.remove();dialog?.remove();dialog=ui=audio=celebration=null;}
 return Object.freeze({open,isOpen:()=>!!dialog?.open,update,dispose,status:()=>({track,bpm:local()?124:TRACKS[track]?.bpm||124,local:local(),count:queue.length,wants,playing,muted,volume:gain,timeSec:Number.isFinite(audio?.currentTime)?audio.currentTime:0,durationSec:Number.isFinite(audio?.duration)?audio.duration:0,remaining,afterMidnight,celebrating:!!celebrationUntil,celebrationElapsedSec:celebrationUntil?Math.max(0,Math.min(CELEBRATION_MS/1000,((stamp??(celebrationUntil-CELEBRATION_MS))-(celebrationUntil-CELEBRATION_MS))/1000)):null,demoRemaining:demoEnd===null?null:demoLeft})});
}
const api=Object.freeze({create,TARGET,TRACKS,split,CELEBRATION_MS});root.SchoolNewYearParty=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
