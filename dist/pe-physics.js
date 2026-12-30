/* Fikcyjna aktywność na WF-ie. Ruch liniowy z hamowaniem; model poglądowy. */
(function(root){
"use strict";
const DURATION=3,QUESTION_TIME=2,V0=-6,A=2;
function sample(t,mirrored=false){
  const elapsed=Math.max(0,Number.isFinite(t)?t:0),moving=elapsed<DURATION,tMove=Math.min(elapsed,DURATION),s=mirrored?-1:1;
  return {t:elapsed,x:s*(V0*tMove+A*tMove*tMove/2),v:moving?s*(V0+A*tMove):0,a:moving?s*A:0};
}
const format=(v)=>Math.abs(v)<0.00005?"0":(v<0?"−":"+")+Math.abs(v).toFixed(1).replace(".0","").replace(".",",");
function mount(host,callbacks={}){
  if(!host||typeof host.replaceChildren!=="function") throw new Error("Brak pola aktywności");
  const doc=host.ownerDocument || document, view=doc.defaultView || root;
  let disposed=false,frame=null,choice=null,phase="predict",time=0,last=0;
  let awarded=false,manualSecond=0,revealed=false;
  const make=(tag,cls,content)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(content!=null)e.textContent=content;return e;};
  const action=(parent,content,fn,cls="secondary")=>{const b=make("button",cls,content);b.type="button";b.addEventListener("click",fn);parent.append(b);return b;};
  const h=make("section","pitch-workshop");
  h.append(make("div","eyebrow","SALA GIMNASTYCZNA • FIZYKA NA WF-IE"),make("h2","","Próba Kane’a: zatrzymaj piłkę"),make("p","","Piłka toczy się w lewo z prędkością 6 m/s. Tarcie wywołuje przyspieszenie 2 m/s² w prawo aż do zatrzymania. Prawo uznajemy za zwrot dodatni."));
  const stage=make("div","panel");
  stage.innerHTML='<svg viewBox="0 0 640 230" role="img" aria-label="Boisko z położeniem piłki oraz dwoma niezależnymi strzałkami prędkości i przyspieszenia" style="width:100%;height:auto;max-height:300px;display:block"><defs><linearGradient id="pitchGreen" x2="0" y2="1"><stop stop-color="#648f73"/><stop offset="1" stop-color="#346d57"/></linearGradient><marker id="velArrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0 0L6 3L0 6Z" fill="#1e3a8a"/></marker><marker id="accArrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0 0L6 3L0 6Z" fill="#b45309"/></marker></defs><rect x="20" y="58" width="600" height="138" rx="8" fill="url(#pitchGreen)"/><g stroke="#c8e5ce" stroke-width="2" opacity=".8" fill="none"><path d="M32 70H608V184H32Z"/><path d="M320 70V184"/><circle cx="320" cy="127" r="25" fill="none"/></g><g stroke="#dbe9d8" stroke-dasharray="3 5" opacity=".6" fill="none"><path d="M120 79V176M220 79V176M420 79V176M520 79V176"/></g><g fill="#203c35" font-family="system-ui,sans-serif" font-size="12" font-weight="600" text-anchor="middle"><text x="60" y="213">−13 m</text><text x="220" y="213">−5 m</text><text x="320" y="213">0 m</text><text x="420" y="213">+5 m</text><text x="580" y="213">+13 m</text></g><path d="M45 42H594M589 37l7 5-7 5" stroke="#64748b" stroke-width="1.5" fill="none"/><text x="575" y="33" fill="#31465a" font-family="system-ui" font-size="13">+ x</text><g data-ball transform="translate(320,125)"><ellipse cx="0" cy="14" rx="15" ry="5" fill="#173f2d" opacity=".4"/><circle r="14" fill="#faf7ec" stroke="#344b45" stroke-width="1.5"/><path d="M-5-6l8-2 5 7-5 7-8-2-3-7Z M-12 0l4-3 3 7-3 6M2 13l1-7 8 1M-6-12l1 6 8-2L7-12" fill="#283d39" stroke="#283d39" stroke-width=".7"/></g><g data-vector-acc><line data-acc x1="320" y1="91" x2="355" y2="91" stroke="#b45309" stroke-width="4" marker-end="url(#accArrow)"/><text data-acc-text x="337" y="83" font-family="system-ui" text-anchor="middle" font-size="14" font-weight="800" fill="#7c2d12">a</text></g><g data-vector-vel><line data-vel x1="320" y1="21" x2="230" y2="21" stroke="#1e3a8a" stroke-width="4" marker-end="url(#velArrow)"/><text data-vel-text x="275" y="15" font-family="system-ui" text-anchor="middle" font-size="14" font-weight="800" fill="#1e3a8a">v</text></g></svg>';
  const svg=stage.querySelector("svg"),ball=svg.querySelector("[data-ball]"),vel=svg.querySelector("[data-vel]"),acc=svg.querySelector("[data-acc]"),velText=svg.querySelector("[data-vel-text]"),accText=svg.querySelector("[data-acc-text]");
  const stats=make("div","action-row");stats.style.cssText="display:flex;flex-wrap:wrap;gap:.5rem;margin:.5rem 0";const timeP=make("span","pill"),vxP=make("span","pill"),axP=make("span","pill"),posP=make("span","pill");stats.append(timeP,vxP,axP,posP);
  const legend=make("p","inline-note","Niebieska strzałka: prędkość v. Pomarańczowa: przyspieszenie a (wypadkowa siła ma ten sam zwrot).");
  const prompt=make("h3","","Jaką prędkość ma piłka po 2 sekundach?");
  const options=make("div","choices");
  const result=make("div","","");result.setAttribute("role","status");result.setAttribute("aria-live","polite");result.hidden=true;
  const controls=make("div","action-row");let playBtn,stepBtn,againBtn;
  const staticFeedback=()=>choice===1?"Dobrze!":"Nie tym razem. Poprawna odpowiedź: B.";
  let buttonList=[];
  function render(t){const st=sample(t),x=320+20*st.x;ball.setAttribute("transform","translate("+x+",125) rotate("+(-st.x*16)+")");
    const arrows=[[vel,velText,svg.querySelector("[data-vector-vel]"),st.v,14],[acc,accText,svg.querySelector("[data-vector-acc]"),st.a,22]];
    for(const [line,txt,g,value,scale] of arrows){g.style.display=Math.abs(value)<1e-8?"none":"";line.setAttribute("x1",x);line.setAttribute("x2",x+value*scale);txt.setAttribute("x",x+value*scale/2);}
    timeP.textContent="t = "+st.t.toFixed(1).replace(".",",")+" s";
    vxP.textContent="v = "+format(st.v)+" m/s";axP.textContent="a = "+format(st.a)+" m/s²";posP.textContent="x = "+format(st.x)+" m";
    return st;
  }
  function select(index){
    if(disposed||phase!=="predict")return;
    choice=index;
    buttonList.forEach((b,i)=>{b.setAttribute("aria-pressed",i===index?"true":"false");b.classList.toggle("current",i===index);});
    playBtn.disabled=stepBtn.disabled=false;
  }
  function showState(t){
    render(t);
    if(t>=QUESTION_TIME&&!revealed){
      revealed=true;result.hidden=false;result.className="panel "+(choice===1?"good":"bad");
      result.textContent=staticFeedback()+" Po 2 s: v = −6 + 2·2 = −2 m/s. Prędkość wskazuje w lewo, a przyspieszenie w prawo.";
    }
    if(t<DURATION)return;
    phase="done";playBtn.disabled=stepBtn.disabled=true;againBtn.disabled=false;
    result.textContent=staticFeedback()+" Po 2 s: v = −2 m/s. Po 3 s piłka staje na x = −9 m. Tarcie nie zawraca piłki: teraz v = 0 i a = 0.";
    if(!awarded){awarded=true;callbacks.onComplete?.({correct:choice===1,total:1,activity:"gym"});}
  }
  function cancelFrame(){if(frame!==null){view.cancelAnimationFrame(frame);frame=null;}}
  function pause(){
    if(phase!=="playing")return;
    cancelFrame();phase="paused";playBtn.textContent="Wznów animację";
  }
  function tick(now){
    frame=null;
    if(disposed||phase!=="playing")return;
    if(doc.hidden){pause();return;}
    time+=Math.max(0,now-last)/1000;last=now;
    // Hold the exact prediction time so the two independent arrows can be read.
    showState(Math.min(DURATION,time<=QUESTION_TIME?time:Math.max(QUESTION_TIME,time-1.35)));
    if(phase==="playing")frame=view.requestAnimationFrame(tick);
  }
  function play(){
    if(disposed||choice===null)return;
    if(phase==="playing"){pause();return;}
    if((phase!=="paused"&&phase!=="predict")||doc.hidden)return;
    phase="playing";buttonList.forEach(b=>b.disabled=true);stepBtn.disabled=true;
    playBtn.textContent="Wstrzymaj animację";last=view.performance.now();frame=view.requestAnimationFrame(tick);
  }
  function step(){
    if(disposed||choice===null||(phase!=="steps"&&phase!=="predict"))return;
    phase="steps";buttonList.forEach(b=>b.disabled=true);playBtn.disabled=true;
    manualSecond++;
    if(manualSecond===1){result.hidden=false;result.className="panel";result.textContent="Po 1 s: x = −5 m, v = −4 m/s. Porównaj oba wektory.";}
    stepBtn.textContent=manualSecond<DURATION?"Pokaż: "+(manualSecond+1)+" s":"Koniec próby";
    showState(manualSecond);
  }
  const visibility=()=>{if(doc.hidden)pause();};
  doc.addEventListener("visibilitychange",visibility);
  function replay(){
    if(disposed||phase!=="done")return;
    cancelFrame();choice=null;phase="predict";time=manualSecond=0;revealed=false;result.hidden=true;
    playBtn.textContent="Uruchom animację";stepBtn.textContent="Krok po kroku: 1 s";
    playBtn.disabled=stepBtn.disabled=againBtn.disabled=true;
    buttonList.forEach(b=>{b.disabled=false;b.setAttribute("aria-pressed","false");b.classList.remove("current");});
    render(0);buttonList[0].focus();
  }
  const entries=["A. 2 m/s w prawo","B. 2 m/s w lewo","C. Piłka stoi","D. 10 m/s w lewo"];
  buttonList=entries.map((s,i)=>action(options,s,()=>select(i),"choice"));buttonList.forEach(b=>b.setAttribute("aria-pressed","false"));
  playBtn=action(controls,"Uruchom animację",play,"primary");playBtn.disabled=true;
  stepBtn=action(controls,"Krok po kroku: 1 s",step);stepBtn.disabled=true;
  againBtn=action(controls,"Powtórz próbę",replay);againBtn.disabled=true;
  action(controls,"Wróć do szkoły",()=>{destroy();callbacks.onClose?.()});
  stage.append(stats,legend);h.append(stage,result,prompt,options,controls);host.replaceChildren(h);render(0);
  function destroy(){if(disposed)return;disposed=true;cancelFrame();doc.removeEventListener("visibilitychange",visibility);}
  return {destroy,pause};
}
root.SchoolPEPhysics=Object.freeze({sample,mount,questionTime:QUESTION_TIME,stopTime:DURATION});
})(typeof window!=="undefined"?window:globalThis);
