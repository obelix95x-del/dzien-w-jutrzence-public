/* Samodzielny eksperyment z ruchu prostoliniowego. Bez zegarów, zapisów ani sieci. */
(function(root){
'use strict';
const cases=[
 {title:'01 · Zawracanie',mass:2,v0:-6,phases:[[5,4]],outcome:1,
  context:'Wózek z pierogami jedzie w lewo. Pchamy go w prawo. W którą stronę pojedzie na końcu?',
  tip:'Siła w prawo nie oznacza od razu jazdy w prawo. Poszukaj chwili, gdy prędkość wynosi zero.'},
 {title:'02 · Równowaga',mass:3,v0:-3,phases:[[4,0]],outcome:-1,
  context:'Wózek jedzie w lewo. Dwie siły się równoważą. Co robi w ostatniej sekundzie?',
  tip:'Zero siły wypadkowej oznacza brak zmiany prędkości, a nie zatrzymanie.'},
 {title:'03 · Zmiana siły',mass:4,v0:4,phases:[[3,-8],[2,4]],outcome:0,
  context:'Najpierw pchamy wózek w lewo, potem w prawo. Co robi dokładnie w chwili zakończenia próby?',
  tip:'Na granicy etapów zmienia się siła, ale prędkość nie skacze. Drugi etap zaczynasz z wynikiem pierwszego.'}
];
const end=c=>c.phases.reduce((s,p)=>s+p[0],0);
function sample(c,t){
 t=Math.max(0,Math.min(end(c),Number.isFinite(t)?t:0));
 let x=0,v=c.v0,elapsed=0;
 for(let i=0;i<c.phases.length;i++){
  const [duration,force]=c.phases[i],a=force/c.mass,dt=Math.min(duration,t-elapsed);
  x+=v*dt+a*dt*dt/2;v+=a*dt;elapsed+=dt;
  if(dt<duration||i===c.phases.length-1)return {x,v,a,force,phase:i+1};
 }
}
function span(c){
 let x=0,v=c.v0,lo=0,hi=0;
 for(const [dt,f] of c.phases){const a=f/c.mass,z=a?-v/a:0;if(z>0&&z<dt){const turn=x+v*z+a*z*z/2;lo=Math.min(lo,turn);hi=Math.max(hi,turn);}
 x+=v*dt+a*dt*dt/2;v+=a*dt;lo=Math.min(lo,x);hi=Math.max(hi,x);}
 return [Math.floor(lo)-1,Math.ceil(hi)+1];
}
const fmt=n=>(Math.abs(n)<1e-8?'0':(n>0?'+':'−')+String(Math.round(Math.abs(n)*100)/100).replace('.',','));
const dir=n=>n>0?'w prawo':n<0?'w lewo':'postój';
function mount(host,opts={}){
 let ix=0,t=0,picked=null,disposed=false;
 host.innerHTML='<section class="motion-lab" aria-labelledby="motion-lab-title"><div class="eyebrow">PRACOWNIA FIZYKI · EKSPERYMENT</div><h2 id="motion-lab-title">Laboratorium ruchu</h2><p>Przewidź, co zrobi wózek. Potem przesuwaj czas po jednej sekundzie i sprawdź swój pomysł. Prawo to plus, lewo to minus.</p><label class="ml-label">Wybierz próbę<select data-ml="case"></select></label><article class="ml-card"><h3 data-ml="prompt"></h3><div class="ml-data" data-ml="data"></div><div class="ml-choices" role="group" aria-label="Twoja odpowiedź"><button data-choice="-1" type="button">← W lewo</button><button data-choice="0" type="button">Postój</button><button data-choice="1" type="button">W prawo →</button></div><p class="ml-feedback" data-ml="feedback" aria-live="polite"></p></article><div class="ml-card ml-board"><div class="ml-cap"><span>CZAS OD POCZĄTKU</span><strong data-ml="clock"></strong></div><div class="ml-track" aria-hidden="true"><i data-ml="zero"></i><b data-ml="cart"><svg viewBox="0 0 56 34"><path d="M5 8h46l-4 14H12Z" fill="#ecb851" stroke="#193e36" stroke-width="2"/><path d="M13 8q5-10 11 0m-1 0q5-11 12 0m-1 0q5-9 10 0" fill="#ffe5ab" stroke="#193e36" stroke-width="2"/><circle cx="16" cy="27" r="4" fill="#193e36"/><circle cx="43" cy="27" r="4" fill="#193e36"/></svg></b></div><div class="ml-cap ml-ends"><span data-ml="lo"></span><span data-ml="hi"></span></div><div class="ml-readings"><div>Położenie<strong data-ml="position"></strong></div><div>Prędkość<strong data-ml="velocity"></strong></div></div><p class="ml-caption" data-ml="caption"></p><div class="ml-controls"><button data-ml="prev" type="button" aria-label="Cofnij czas o jedną sekundę">−1 s</button><input data-ml="slider" type="range" min="0" step="1" aria-label="Czas od początku próby"><button data-ml="next" type="button" aria-label="Przesuń czas o jedną sekundę">+1 s</button></div><p class="ml-hint" data-ml="hint"></p></div><div class="ml-foot"><button data-ml="reset" type="button" class="secondary">Powtórz próbę</button><button data-ml="exit" type="button" class="secondary">Wróć do dziennika</button></div><p class="inline-note">Trening bez ocen. Nie zmienia postępów w grze.</p></section>';
 const el=key=>host.querySelector('[data-ml="'+key+'"]'), buttons=[...host.querySelectorAll('[data-choice]')], select=el('case');
 cases.forEach((c,i)=>{const o=document.createElement('option');o.value=i;o.textContent=c.title;select.append(o);});
 function paint(){
  if(disposed)return;const c=cases[ix],p=sample(c,t),[lo,hi]=span(c),at=x=>(100*(x-lo)/(hi-lo))+'%';
  el('clock').textContent=t+' / '+end(c)+' s';el('cart').style.left=at(p.x);el('zero').style.left=at(0);
  el('lo').textContent=fmt(lo)+' m';el('hi').textContent=fmt(hi)+' m';el('position').textContent=fmt(p.x)+' m';el('velocity').textContent=fmt(p.v)+' m/s';
  const start=c.phases.slice(0,p.phase-1).reduce((sum,phase)=>sum+phase[0],0);
  el('caption').textContent=(t===end(c)?'Koniec próby. ':'')+'Etap '+p.phase+': '+(t-start)+' s od początku etapu. a = F/m = '+fmt(p.force)+' N / '+c.mass+' kg = '+fmt(p.a)+' m/s². '+(p.v===0?'Wózek stoi.':'Wózek jedzie '+dir(p.v)+'.');
  el('slider').max=end(c);el('slider').value=t;el('slider').setAttribute('aria-valuetext',t+' s; prędkość '+fmt(p.v)+' m/s, '+dir(p.v));
  el('prev').disabled=t===0;el('next').disabled=t===end(c);
 }
 function reset(){
  const c=cases[ix];t=0;picked=null;el('prompt').textContent=c.context;
  el('data').textContent='Masa: '+c.mass+' kg. Start: '+fmt(c.v0)+' m/s. '+c.phases.map(([dt,f],i)=>(c.phases.length>1?'Etap '+(i+1)+': ':'')+'siła wypadkowa '+fmt(f)+' N przez '+dt+' s').join('; ')+'.';
  el('feedback').textContent='Wybierz kierunek lub postój.';el('feedback').classList.remove('ml-ok');
  buttons.forEach(b=>b.setAttribute('aria-pressed','false'));el('hint').textContent='Kreska „0” na torze to miejsce startu, nie zerowa prędkość.';paint();
 }
 buttons.forEach(b=>b.onclick=()=>{picked=Number(b.dataset.choice);const c=cases[ix],ok=picked===c.outcome;buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));el('feedback').classList.toggle('ml-ok',ok);
 el('feedback').textContent=ok?'Trafione! Prześledź położenie i prędkość sekunda po sekundzie.':'Jeszcze nie. '+c.tip;});
 select.onchange=()=>{ix=Number(select.value);reset();};
 el('prev').onclick=()=>{t=Math.max(0,t-1);paint();};el('next').onclick=()=>{t=Math.min(end(cases[ix]),t+1);paint();};
 el('slider').oninput=e=>{t=Math.max(0,Math.min(end(cases[ix]),Number(e.target.value)));paint();};
 el('reset').onclick=reset;el('exit').onclick=()=>opts.onClose?.();reset();
 return {destroy(){disposed=true;host.replaceChildren();}};
}
root.SchoolMotionLab={cases,end,sample,span,mount};
})(typeof window==='undefined'?globalThis:window);
