/* Kredowe echo. Samodzielna gra na przerwę: bez zegara, zapisu i ocen. */
(function(root){
"use strict";
const shapes=[
  {name:"Koło",symbol:"○",tone:"sun"}, {name:"Trójkąt",symbol:"△",tone:"leaf"},
  {name:"Kwadrat",symbol:"□",tone:"sky"}, {name:"Romb",symbol:"◇",tone:"berry"}
];
function game(random=Math.random){
  let trail,round,entered,phase;
  function reset(){
    trail=[];round=1;entered=0;phase="study";
    for(let i=0;i<5;i++){
      const pool=[0,1,2,3].filter(id=>id!==trail[i-1]);
      const n=random();
      trail.push(pool[Math.min(pool.length-1,Math.floor((Number.isFinite(n)?Math.max(n,0):0)*pool.length))]);
    }
  }
  function state(){return {phase,round,entered,length:round+2,trail:phase==="study"?trail.slice(0,round+2):null};}
  function begin(){if(phase!=="study")return false;phase="echo";entered=0;return true;}
  function peek(){if(phase!=="echo")return false;phase="study";entered=0;return true;}
  function step(id){
    if(phase!=="echo"||!Number.isInteger(id)||id<0||id>=shapes.length)return "ignored";
    if(id!==trail[entered]){peek();return "retry";}
    if(++entered<round+2)return "step";
    if(round===3){phase="done";return "finish";}
    round++;entered=0;phase="study";return "round";
  }
  reset();return {state,begin,peek,step,reset};
}
function mount(host,callbacks={}){
  if(!host||typeof host.replaceChildren!=="function")throw TypeError("Brak miejsca na grę");
  const doc=host.ownerDocument||root.document, model=game(callbacks.random||Math.random);
  let live=true,credited=false;
  function el(tag,cls,value){
    const e=doc.createElement(tag);if(cls)e.className=cls;
    if(value!=null)e.textContent=value;return e;
  }
  function button(label,cls,act){
    const b=el("button",cls,label);b.type="button";b.addEventListener("click",()=>{if(live)act();});return b;
  }
  const shell=el("section","break-echo"),head=el("div","break-echo-head");
  shell.setAttribute("aria-label","Kredowe echo");
  const kicker=el("div","eyebrow","PLAC ZABAW  /  GRA PAMIĘCIOWA");
  const title=el("h2","","Kredowe echo");
  const lead=el("p","break-echo-lead","Ktoś zostawił na chodniku szlak z kredy. Zapamiętaj znaki i odtwórz je po kolei. Co rundę dochodzi jeden znak. Bez zegara i bez ocen.");
  head.append(kicker,title,lead);
  const chalkboard=el("div","break-echo-board"),top=el("div","break-echo-top"),badge=el("strong","break-echo-round"),counter=el("span","break-echo-counter");
  top.append(badge,counter);
  const tip=el("p","break-echo-tip"),marks=el("ol","break-echo-marks");
  marks.setAttribute("aria-label","Kolejne pola szlaku");
  chalkboard.append(top,tip,marks);
  const pad=el("div","break-echo-pad");pad.setAttribute("role","group");pad.setAttribute("aria-label","Wybór znaku");
  const controls=el("div","action-row break-echo-actions"),status=el("p","break-echo-status");
  status.setAttribute("role","status");status.setAttribute("aria-live","polite");status.setAttribute("aria-atomic","true");
  let response="";
  function first(){if(model.begin()) {response="Twój ruch.";render();pads[0].focus();}}
  function peek(){if(model.peek()){response="Wzór znów odsłonięty. Następna próba zacznie się od pierwszego znaku.";render();start.focus();}}
  function pick(id){
    const r=model.step(id);if(r==="ignored")return;
    if(r==="retry")response="Inny znak. Spokojnie: wzór wrócił i możesz powtórzyć tę samą rundę.";
    if(r==="step")response="Zgadza się. Odtworzone znaki: "+model.state().entered+" z "+model.state().length+".";
    if(r==="round")response="Cały ślad odtworzony! W nowej rundzie dochodzi ostatni znak.";
    if(r==="finish"){
      response="Udało się! Trzy rundy za tobą.";
      if(!credited){
        credited=true;
        const result=callbacks.onComplete?.({activity:"playground",rounds:3});
        if(typeof result?.message==="string")response+=" "+result.message;
      }else response+=" To była rozgrywka powtórkowa.";
    }
    if(!live)return;render();
    if(r==="retry"||r==="round")start.focus();
    if(r==="finish")again.focus();
  }
  const pads=shapes.map((s,i)=>{
    const b=button(null,"break-echo-key "+s.tone,()=>pick(i));b.dataset.shape=String(i);
    const icon=el("b","break-echo-symbol",s.symbol);icon.setAttribute("aria-hidden","true");
    b.append(icon,el("span","",s.name),el("kbd","",String(i+1)));
    // Keep the accessible name identical to the visible shape and number.
    b.setAttribute("aria-keyshortcuts",String(i+1));pad.append(b);return b;
  });
  const start=button("Zakryj wzór i zagraj","primary",first),look=button("Podejrzyj od początku","secondary",peek);
  const again=button("Nowy szlak","secondary",()=>{model.reset();response="Nowy szlak gotowy.";render();start.focus();});
  const exit=button("Wróć na dziedziniec","secondary",()=>{destroy();callbacks.onClose?.();});
  controls.append(start,look,again,exit);
  shell.append(head,chalkboard,pad,status,controls);
  const onKey=e=>{
    if(!live||e.defaultPrevented||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||model.state().phase!=="echo"||!/^[1-4]$/.test(e.key))return;
    e.preventDefault();e.stopPropagation();pick(Number(e.key)-1);
  };
  shell.addEventListener("keydown",onKey);
  function render(){
    const s=model.state(),study=s.phase==="study",echo=s.phase==="echo",done=s.phase==="done";
    shell.dataset.phase=s.phase;badge.textContent=done?"Szlak ukończony":"Runda "+s.round+" / 3";
    counter.textContent=study?s.length+(s.length===5?" znaków":" znaki"):echo?"Twój ruch: "+(s.entered+1)+" / "+s.length:"3 / 3 rundy";
    tip.textContent=study?"Zapamiętaj od lewej do prawej. Zakryj dopiero, gdy chcesz spróbować.":echo?"Dotykaj znaków albo naciskaj klawisze 1–4.":"Udało ci się odtworzyć ślady długości 3, 4 i 5 znaków.";
    marks.replaceChildren();
    for(let i=0;i<s.length;i++){
      const shown=study?shapes[s.trail[i]]:null,passed=done||i<s.entered;
      const li=el("li","break-echo-mark"+(shown?" "+shown.tone:passed?" passed":" blank"));
      const visual=el("b","",shown?shown.symbol:passed?"✓":"·");visual.setAttribute("aria-hidden","true");
      li.append(visual,el("small","",shown?shown.name:passed?"Dobrze":"Pole "+(i+1)));marks.append(li);
    }
    pad.hidden=!echo;for(const b of pads)b.disabled=!echo;
    start.hidden=!study;look.hidden=!echo;status.textContent=response;
  }
  function destroy(){if(!live)return;live=false;shell.removeEventListener("keydown",onKey);if(shell.parentNode===host)shell.remove();}
  host.replaceChildren(shell);render();start.focus();return {destroy};
}
const api=Object.freeze({mount,createGame:game});
root.SchoolBreakGame=api;
if(typeof module==="object"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
