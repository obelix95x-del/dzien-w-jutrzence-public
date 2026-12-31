/* Pięć okienek – autorska gra treningowa na przerwę. Bez sieci, dźwięku, limitu czasu i ocen. */
(function(root){
"use strict";
const labels=["Lewa góra","Środek górą","Prawa góra","Lewy dół","Środek dołem","Prawy dół"];
const plays=[
  {cue:"Bramkarz pilnuje środka.",base:[2,5],fake:[3,6],target:6},
  {cue:"Bramkarz ustawił się przy prawym słupku.",base:[3,6],fake:[2,5],target:3},
  {cue:"Bramkarz nisko rozłożył ręce po lewej i na środku.",base:[4,5],fake:[1,2],target:1},
  {cue:"Bramkarz sięga wysoko po lewej i na środku.",base:[1,2],fake:[4,5],target:2},
  {cue:"Bramkarz broni lewej strony.",base:[1,4],fake:[2,5],target:6}
];
function createGame(){
  let round,goals,targets,phase,selected,feints,feintUsed,history;
  function reset(){round=0;goals=targets=0;phase="aim";selected=null;feints=2;feintUsed=false;history=[];}
  function state(){
    const play=plays[round];
    return {round:round+1,phase,selected,feints,feintUsed,covered:(feintUsed?play.fake:play.base).slice(),cue:play.cue,target:play.target,goals,targets,points:goals+targets,attempts:history.length,history:history.map(x=>({...x}))};
  }
  function select(id){if(phase!=="aim"||!Number.isInteger(id)||id<1||id>6)return false;selected=id;return true;}
  function toggle(){if(phase!=="aim"||feints<=0)return false;feintUsed=!feintUsed;return true;}
  function shoot(){
    if(phase!=="aim"||selected===null)return null;
    const s=state(),goal=!s.covered.includes(selected),target=goal&&selected===s.target;
    if(feintUsed)feints--;if(goal)goals++;if(target)targets++;
    const shot={round:round+1,sector:selected,goal,target,usedFeint:feintUsed,points:Number(goal)+Number(target)};
    history.push(shot);phase=round===plays.length-1?"done":"result";return {...shot};
  }
  function next(){if(phase!=="result")return false;round++;phase="aim";feintUsed=false;selected=null;return true;}
  reset();return {state,select,toggle,shoot,next,reset};
}
const court='<svg viewBox="0 0 440 220" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect width="440" height="153" fill="#204249"/><path fill="#18353b" d="M0 0h90l-55 153H0zm211 0h28l-18 153h-21zm147 0h82v153h-40z"/><path fill="#d79e66" d="M0 147h440v73H0z"/><g fill="none" stroke="#9e684d" stroke-width="1"><path d="M0 165h440M0 187h440M0 212h440M102 147 51 220m119-73-23 73m143-73 26 73m43-73 62 73"/></g><g stroke="#fff1d2" fill="none"><path d="m45 149-35 45h420l-35-45" stroke-width="2"/><path d="M120 195q100 46 200 0"/></g><path fill="#102c33" d="M59 27h322v119H59z"/><g stroke="#537379" stroke-width="1"><path d="M63 37h314M63 50h314M63 63h314M63 76h314M63 89h314M63 102h314M63 115h314M63 128h314"/><path d="M81 29v111m23-111v111m23-111v111m23-111v111m23-111v111m23-111v111m23-111v111m23-111v111m23-111v111m23-111v111m23-111v111m23-111v111m23-111v111"/></g><path fill="none" stroke="#f9f2d9" stroke-width="5" stroke-linejoin="round" d="M58 148V26h324v122"/><path stroke="#e9ddc9" stroke-width="2" d="M58 147h324"/><ellipse cx="220" cy="200" rx="8" ry="3" fill="#fff3db"/></svg>';
const keeper='<svg viewBox="0 0 60 72" aria-hidden="true" focusable="false"><ellipse cx="30" cy="67" rx="20" ry="3" fill="#051c28" opacity=".5"/><g stroke-linecap="round" stroke-linejoin="round"><path d="m25 46-5 15-6 3m21-18 5 15 6 3" fill="none" stroke="#203c51" stroke-width="7"/><path d="m20 61-6 3m26-3 6 3" stroke="#e8e3cb" stroke-width="5"/><path d="m22 27-9 5-6-10m31 5 9 5 6-10" fill="none" stroke="#ffb05f" stroke-width="7"/><path d="m7 22-2-4m48 4 2-4" stroke="#d3fff2" stroke-width="8"/><path d="M22 24q8-4 16 0l2 19H20z" fill="#ffb05f" stroke="#122d42" stroke-width="2"/><path d="m22 43-1 7h8l1-4 2 4h8l-1-7" fill="#263e50"/><circle cx="30" cy="16" r="7" fill="#bf815c"/><path d="M23 15a7 7 0 0 1 14 0l-3-3-10 4z" fill="#49352c"/><path d="M28 30h2v7" stroke="#142b35" stroke-width="2" fill="none"/></g></svg>';
const ball='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="11" fill="#faf7e9" stroke="#1b303a"/><path d="m12 7 5 4-2 5H9l-2-5zM2 9l4-4 1-3a11 11 0 0 0-5 7zm14-7 2 4 4 3a11 11 0 0 0-6-7zM3 16l5 4-1 2a11 11 0 0 1-4-6zm18 0-2 5-5 2 2-4z" fill="#263944"/></svg>';
function mount(host,callbacks={}){
  if(!host||typeof host.replaceChildren!=="function")throw TypeError("Brak kontenera gry");
  const doc=host.ownerDocument,g=createGame(),wrap=doc.createElement("section");wrap.className="sf-break";wrap.setAttribute("aria-label","Pięć okienek – gra w rzuty karne");
  let live=true,credited=false,reward=null;
  function node(tag,cls,content){const e=doc.createElement(tag);if(cls)e.className=cls;if(content!=null)e.textContent=content;return e;}
  function button(label,cls,fn){const b=node("button",cls,label);b.type="button";b.addEventListener("click",()=>{if(live)fn();});return b;}
  function graphic(cls,markup){const p=node("div",cls);p.innerHTML=markup;p.setAttribute("aria-hidden","true");return p;}
  function focus(elem){if(typeof elem.focus==="function")elem.focus({preventScroll:true});}
  const head=node("header","sf-heading"),title=node("h3","","Pięć okienek"),counter=node("div","sf-counter"),score=node("div","sf-score"),kicker=node("p","sf-kicker","HALA SPORTOWA · RZUTY KARNE");
  const top=node("div","sf-top");head.append(kicker,title);top.append(head,score);
  const brief=node("p","sf-brief","Masz pięć strzałów i dwa zwody. Gol to 1 pkt; gol w oznaczony cel to 2 pkt. Bronione pola są pokazane przed strzałem. Bez limitu czasu i bez ocen.");
  const progress=node("div","sf-progress"),dots=plays.map((_,i)=>{const dot=node("span","sf-dot",String(i+1));progress.append(dot);return dot;});
  progress.setAttribute("aria-hidden","true");
  const scoreboard=node("div","sf-scoreboard");scoreboard.append(counter,progress);
  const stage=node("div","sf-stage"),surface=graphic("sf-court",court),actor=graphic("sf-keeper",keeper),projectile=graphic("sf-ball",ball);
  const cells=node("div","sf-cells");cells.setAttribute("role","group");cells.setAttribute("aria-label","Sektory bramki, od 1 do 6");
  const buttons=labels.map((label,i)=>{
    const b=button("","sf-cell",()=>choose(i+1));b.dataset.sector=String(i+1);
    const icon=node("span","sf-sector-number",String(i+1)),mark=node("span","sf-sector-mark");icon.setAttribute("aria-hidden","true");mark.setAttribute("aria-hidden","true");b.append(icon,mark);cells.append(b);return {b,mark};
  });
  stage.append(surface,actor,cells,projectile);
  const legend=node("p","sf-legend","◎ cel za 2 pkt　 ◆ pole bronione　 ✓ twój wybór");
  const cue=node("p","sf-cue"),hint=node("p","sf-instructions","Wybierz sektor na bramce lub klawiszem 1–6. Zwód zmienia bronione pola; zużyjesz go dopiero przy strzale.");
  const actions=node("div","sf-actions"),toggleBtn=button("","sf-toggle",()=>{if(g.toggle()){paint();status.textContent=cue.textContent+(g.state().selected?" Wybrany sektor: "+g.state().selected+".":"");}}),shootBtn=button("Strzel","sf-shoot",fire),nextBtn=button("Następny strzał","sf-next",advance);
  const status=node("p","sf-status");status.setAttribute("role","status");status.setAttribute("aria-live","polite");status.setAttribute("aria-atomic","true");
  const footer=node("div","sf-footer"),again=button("Nowa seria","sf-again",reset),exit=button("Wróć do sali gimnastycznej","sf-exit",()=>{destroy();if(typeof callbacks.onClose==="function")callbacks.onClose();});
  actions.append(toggleBtn,shootBtn,nextBtn);footer.append(again,exit);wrap.append(top,brief,scoreboard,stage,legend,cue,hint,actions,status,footer);host.replaceChildren(wrap);
  function choose(id){if(!g.select(id))return;paint();status.textContent="Wybrany sektor: "+id+" · "+labels[id-1]+". Możesz strzelać lub zmienić wybór.";}
  function paint(){
    const s=g.state(),aim=s.phase==="aim";score.textContent=s.points+" / 10 pkt";counter.textContent="Strzał "+s.round+" z 5";
    dots.forEach((dot,i)=>{const h=s.history[i];dot.className="sf-dot"+(h?(h.goal?" sf-hot":" sf-cold"):i===s.round-1?" sf-current":"");dot.textContent=h?(h.target?"◎":h.goal?"✓":"×"):String(i+1);});
    buttons.forEach(({b,mark},i)=>{const id=i+1,c=s.covered.includes(id),t=id===s.target,a=id===s.selected;
      b.className="sf-cell"+(c?" sf-covered":"")+(t?" sf-target":"")+(a?" sf-active":"");
      mark.textContent=(t?"◎":"")+(c?"◆":"")+(a?"✓":"");b.disabled=!aim;b.setAttribute("aria-pressed",String(a));
      b.setAttribute("aria-label",id+". "+labels[i]+(t?", cel za 2 punkty":"")+(c?", pole bronione":", pole wolne"));
    });
    let x=0,y=0;for(const id of s.covered){x+=((id-1)%3);y+=Math.floor((id-1)/3);}
    const recent=s.history[s.history.length-1],saves=!aim&&recent&&!recent.goal;
    const kx=saves?(recent.sector-1)%3:x/2,ky=saves?Math.floor((recent.sector-1)/3):y/2;
    actor.className="sf-keeper"+(saves?(kx<x/2?" sf-dive-left":kx>x/2?" sf-dive-right":" sf-block"):"");
    actor.style.left=((112+108*kx)/440*100)+"%";actor.style.top=((57+60*ky)/220*100)+"%";
    cue.textContent=(aim?(s.feintUsed?"Po zwodzie bramkarz zmienia ustawienie. ":s.cue+" "):"")+"Bronione: "+s.covered.join(" i ")+". Cel: "+s.target+" ("+labels[s.target-1].toLowerCase()+").";
    toggleBtn.textContent=(s.feintUsed?"Cofnij zwód":"Zrób zwód")+" ("+s.feints+")";toggleBtn.setAttribute("aria-pressed",String(s.feintUsed));toggleBtn.disabled=!aim||s.feints<1;toggleBtn.hidden=!aim;shootBtn.disabled=!aim||s.selected===null;shootBtn.hidden=!aim;nextBtn.hidden=s.phase!=="result";again.hidden=s.phase!=="done";hint.hidden=!aim;
    if(aim){projectile.className="sf-ball";projectile.style.left="50%";projectile.style.top="90.9%";}
    else {projectile.className="sf-ball sf-shot";projectile.style.left=((112+108*((s.selected-1)%3))/440*100)+"%";projectile.style.top=((57+60*Math.floor((s.selected-1)/3))/220*100)+"%";}
  }
  function fire(){
    const shot=g.shoot();if(!shot)return;
    const s=g.state();let detail=shot.target?"Gol w cel! +2 pkt.":shot.goal?"Gol! +1 pkt.":"Obrona. Bramkarz krył sektor "+shot.sector+".";
    if(s.phase==="done"){
      if(!credited){credited=true;if(typeof callbacks.onComplete==="function")reward=callbacks.onComplete({goals:s.goals,targets:s.targets,points:s.points,attempts:s.attempts});}
      detail+=" Koniec serii: "+s.goals+"/5 goli, premie za cel: "+s.targets+". Wynik: "+s.points+"/10 pkt."+(reward&&reward.message?" "+String(reward.message):"");
    }
    paint();status.textContent=detail;focus(s.phase==="done"?again:nextBtn);
  }
  function advance(){if(g.next()){paint();status.textContent="Strzał "+g.state().round+" z 5. "+cue.textContent;focus(buttons[0].b);}}
  function reset(){g.reset();reward=null;paint();status.textContent="Nowa seria. Wybierz pierwszy sektor.";focus(buttons[0].b);}
  function key(e){
    if(!live||e.defaultPrevented||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||g.state().phase!=="aim"||!/^[1-6]$/.test(e.key))return;
    e.preventDefault();e.stopPropagation();choose(Number(e.key));focus(shootBtn);
  }
  function destroy(){if(!live)return;live=false;wrap.removeEventListener("keydown",key);if(wrap.parentNode===host)wrap.remove();}
  wrap.addEventListener("keydown",key);paint();status.textContent="Wybierz sektor pierwszego strzału.";focus(buttons[0].b);return {destroy};
}
const api={mount,createGame};if(typeof module!=="undefined"&&module.exports)module.exports=api;root.SchoolFootballBreak=api;
})(typeof globalThis!=="undefined"?globalThis:this);
