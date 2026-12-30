/* Samodzielne, fikcyjne pracownie praktyczne. Wszystkie obliczenia są modelami
 * edukacyjnymi; żaden układ nie jest instrukcją montażu rzeczywistych urządzeń.
 */
(function(root){
"use strict";
const d=root.document;
const info={
 circuit:{name:"Pracownia obwodów",subject:"FIZYKA • SYMULACJA"},
 library:{name:"Misja w bibliotece",subject:"JĘZYK POLSKI • CHRONOLOGIA"},
 english:{name:"Spotkanie z gościem",subject:"JĘZYK ANGIELSKI • DIALOG"},
 canteen:{name:"Kasa szkolnej stołówki",subject:"MATEMATYKA • BUDŻET"}
};
// A short, player-facing skill name for each decision. Training reuses only
// the missed stages, without granting a second completion or changing XP.
const skills={
 circuit:["Napięcie na lampkach","Natężenie prądu","Moc jednej lampki"],
 library:["Trop z zakładką","Plan wystawy","Relacja z lektury"],
 english:["Podaj kierunek","Powtórz wskazówkę","Godzina i przybory"],
 canteen:["Kanapka i napój","Reszta dla grupy","Klasowy budżet"]
};
function element(tag,cls,content,parent){
 const e=d.createElement(tag);if(cls)e.className=cls;if(content!==undefined&&content!==null)e.textContent=content;if(parent)parent.append(e);return e;
}
function money(n){return (n/100).toFixed(2).replace(".",",")+" zł";}
function number(n){return Number(n.toFixed(5)).toString().replace(".",",")}
function meterModel(kind,source=12,resistance=12){
 if(kind==="series"){
  const req=2*resistance, current=source/req, voltage=current*resistance;
  return {req,current,voltage,power:current*current*resistance,branchCurrent:current};
 }
 if(kind==="parallel"){
  const req=resistance/2, current=source/req, voltage=source, branchCurrent=source/resistance;
  return {req,current,voltage,power:voltage*branchCurrent,branchCurrent};
 }
 return null;
}
function diagram(parent,kind,display){
 const m=meterModel(kind);const isSeries=kind==="series";
 const voltage=display!=="none"?number(m.voltage)+" V":"?";
 const current=(display==="meters"||display==="all")?number(m.current)+" A":"?";
 const power=display==="all"?" · "+number(m.power)+" W":"";
 const title=isSeries?"Układ szeregowy":"Układ równoległy";
 const box=element("section","activity-visual panel",null,parent);box.setAttribute("aria-label",title);
 element("strong",null,title,box);
 const svg=d.createElementNS("http://www.w3.org/2000/svg","svg");
 svg.setAttribute("viewBox","0 0 432 202");svg.setAttribute("width","100%");svg.setAttribute("role","img");
 svg.setAttribute("aria-label",title+". Źródło 12 V. Dwie lampki o stałym oporze 12 omów. Amperomierz główny: "+current+(voltage!=="?"?". Napięcie na każdej: "+voltage+power:". Pomiary ukryte."));
 const xy=isSeries?[[220,53],[337,53]]:[[273,53],[273,127]];
 const bulbFill=display==="all"?(isSeries?"#fbeccf":"#ffd562"):"#f2f4e7";
 const wires=isSeries
 ?'<path d="M37 88V53H86 M122 53H199 M241 53H316 M358 53H397V176H37V107"/>'
 :'<path d="M37 88V53H86 M122 53H252 M294 53H397V176H37V107 M170 53V127H252 M294 127H397"/><circle fill="#24423e" stroke="none" cx="170" cy="53" r="4"/><circle fill="#24423e" stroke="none" cx="397" cy="53" r="4"/><circle fill="#24423e" stroke="none" cx="397" cy="127" r="4"/>';
 svg.innerHTML='<rect x="1" y="1" width="430" height="200" rx="14" fill="#fdfcf4" stroke="#cfdbcb"/>'+
 '<g stroke="#24423e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none">'+wires+
 '<path d="M20 88H54 M26 107H48"/><circle cx="104" cy="53" r="18" fill="#eff3ed"/>'+
 '</g><g font-family="system-ui,sans-serif" font-size="13" fill="#24423e" text-anchor="middle" font-weight="650">'+
 '<text x="104" y="57">A</text><text x="104" y="86" fill="#206f65">'+current+'</text>'+
 '<text x="36" y="76">+</text><text x="36" y="124">−</text><text x="37" y="149">12 V</text></g>'+
 xy.map(([x,y],i)=>{
  let out='<g stroke="#24423e" stroke-width="2.5"><circle cx="'+x+'" cy="'+y+'" r="20" fill="'+bulbFill+'"/><path d="M'+(x-12)+' '+(y-12)+'l24 24M'+(x+12)+' '+(y-12)+'l-24 24" fill="none"/></g>'+
   '<text x="'+(!isSeries&&i===1?345:x)+'" y="'+(!isSeries&&i===1?113:y-28)+'" fill="#24423e" font-size="13" text-anchor="middle" font-weight="700" font-family="system-ui,sans-serif">L'+(i+1)+' · 12 Ω</text>'+
   '<text x="'+x+'" y="'+(y+38)+'" fill="#206f65" font-size="13" text-anchor="middle" font-weight="650" font-family="system-ui,sans-serif">'+(voltage==="?"?"U = ?":"U = "+voltage+power)+'</text>';
  return out;
 }).join("")+'<text x="215" y="191" font-size="11" fill="#536e63" text-anchor="middle" font-family="system-ui,sans-serif">Model: idealne źródło, dwa stałe opory</text>';
 box.append(svg);
 return box;
}
function choose(ctx,options,correct,why,after){
 const list=element("div","choices",null,ctx.body);
 options.forEach((op,i)=>{
  const b=ctx.button(list,op,"choice",()=>{
   const all=Array.from(list.querySelectorAll("button"));all[correct].classList.add("good");
   if(i!==correct)b.classList.add("bad");
   if(after)after(i);
   ctx.answer(i===correct,why);
  });
 });
 return list;
}
const rounds={
 circuit:[
  ctx=>{
   element("p",null,"Masz dwie wirtualne lampki o stałym oporze 12 Ω każda i idealne źródło 12 V. W którym układzie na każdej lampce napięcie wyniesie pełne 12 V?",ctx.body);
   element("p","inline-note","To wyłącznie symulacja na ekranie. Niczego nie podłączaj w rzeczywistości. Miernik A oznacza idealny amperomierz w obwodzie głównym.",ctx.body);
   const preview=element("div",null,null,ctx.body);
   diagram(preview,"series","none");diagram(preview,"parallel","none");
   choose(ctx,["Układ szeregowy","Układ równoległy"],1,"W układzie równoległym każda gałąź ma napięcie źródła, czyli 12 V. Dwie identyczne lampki w szeregu dzielą je po 6 V.",i=>{
    preview.replaceChildren();diagram(preview,i===0?"series":"parallel","voltage");
   });
  },
  ctx=>{
   element("p",null,"Teraz oblicz prąd w obwodzie szeregowym. Oba opory to po 12 Ω, a napięcie źródła to 12 V. Wybierz komplet wskazań: amperomierz w głównym przewodzie i woltomierz na jednej lampce.",ctx.body);
   const preview=element("div",null,null,ctx.body);diagram(preview,"series","none");
   choose(ctx,["1 A i 12 V","2 A i 12 V","0,5 A i 6 V","0,5 A i 12 V"],2,"R = 12 Ω + 12 Ω = 24 Ω. I = 12 V / 24 Ω = 0,5 A. Na jednym oporze U = 0,5 A · 12 Ω = 6 V.",()=>{
    preview.replaceChildren();diagram(preview,"series","meters");
   });
  },
  ctx=>{
   element("p",null,"Porównaj moc wydzielaną na JEDNEJ lampce w układzie równoległym i szeregowym. W modelu jaśniej oznacza większą moc, a opór każdej lampki jest stały. Ile razy większa będzie moc jednej lampki po przejściu z szeregu na układ równoległy?",ctx.body);
   const preview=element("div",null,null,ctx.body);diagram(preview,"series","meters");diagram(preview,"parallel","meters");
   choose(ctx,["4 razy","2 razy","Moc jest taka sama","0,5 raza"],0,"Dla jednej lampki P = U²/R. Szeregowo: 6²/12 = 3 W. Równolegle: 12²/12 = 12 W. Stosunek 12/3 = 4. Prąd całkowity rośnie z 0,5 A do 2 A.",()=>{
    preview.replaceChildren();diagram(preview,"series","all");diagram(preview,"parallel","all");
   });
  }
 ],
 library:[
  ctx=>orderCards(ctx,"Złóż historię o tajemniczej zakładce.",[
   "Na stole leży zamknięta koperta.",
   "Gracz otwiera tę kopertę i wyjmuje mapkę.",
   "Dzięki mapce odnajduje w bibliotece katalog.",
   "Z odnalezionego katalogu przepisuje tytuł książki do zeszytu."
  ],[2,0,3,1],"Zależność jest przyczynowa: zamknięta koperta → otwarcie i mapa → katalog → przepisanie tytułu."),
  ctx=>orderCards(ctx,"Uporządkuj cztery kartki z opisem przygotowań szkolnej wystawy. Użyj podanych zależności czasowych.",[
   "W poniedziałek grupa wybiera temat wystawy.",
   "Dzień po wyborze tematu grupa zbiera materiały.",
   "Po zebraniu wszystkich materiałów grupa montuje wystawę.",
   "Następnego dnia po montażu pierwsi goście oglądają gotową wystawę."
  ],[3,1,0,2],"Najpierw temat, dzień później zbieranie, potem montaż i dopiero w następnym dniu oglądanie."),
  ctx=>orderCards(ctx,"Zbuduj krótką relację z klasowej pracy nad lekturą. Wybierz kolejność zgodną z logiką wydarzeń.",[
   "Zespół czyta fragment wymyślonej powieści i zapisuje pytania.",
   "Na podstawie tych pytań uczniowie wyszukują dowody w tekście.",
   "Po wyszukaniu dowodów układają plan odpowiedzi.",
   "Zgodnie z gotowym planem przedstawiają klasie swoje wnioski."
  ],[1,3,2,0],"Najpierw poznajemy tekst i stawiamy pytania, potem znajdujemy dowody, tworzymy plan i mówimy wnioski.")
 ],
 english:[
  ctx=>dialogue(ctx,"Gość jest w holu. Na fikcyjnej tablicy: sala naukowa za biblioteką, po lewej.","Excuse me, how do I get to the science room?",[
   "Turn left after the library.","I have science yesterday.","Do not science room.","The library likes science."
  ],0,"Turn left after the library. = Skręć w lewo za biblioteką. Krótka wskazówka podaje kierunek i punkt orientacyjny."),
  ctx=>dialogue(ctx,"Gość nie usłyszał wskazówki. Możesz powtórzyć ją wyraźnie.","Sorry, could you say that again, please?",[
   "Yes, I said yesterday.","Of course. Go past the library, then turn left.","No, I am the library.","What time is it tomorrow?"
  ],1,"Of course. Go past the library, then turn left. = Oczywiście. Przejdź obok biblioteki, a potem skręć w lewo. Odpowiadasz bezpośrednio na prośbę."),
  ctx=>dialogue(ctx,"Gość dotarł do sali. Widzisz informację: ćwiczenie zaczyna się o 10:15; potrzebny będzie zeszyt.","What time does the lesson start, and what should I bring?",[
   "It starting at ten fifteen, and you bringing a notebook.","It starts at ten fifty, and you need a pen only.","It starts at a quarter past ten. Bring a notebook.","I don't likes the lesson."
  ],2,"A quarter past ten oznacza 10:15, a Bring a notebook znaczy „Weź zeszyt”. W Present Simple przy it używamy starts.")
 ],
 canteen:[
  ctx=>basket(ctx,{
   prompt:"Ułóż zamówienie: dokładnie jedna kanapka i jeden napój. Zamówienie ma kosztować równo 10,00 zł.",
   items:[["Kanapka z serem",750,"snack"],["Kanapka warzywna",800,"snack"],["Sok",350,"drink"],["Herbata",250,"drink"]],
   target:1000,check:q=>q[0]+q[1]===1&&q[2]+q[3]===1,
   why:"Kanapka z serem (7,50 zł) + herbata (2,50 zł) = dokładnie 10,00 zł. To jedna kanapka i jeden napój."
  }),
  ctx=>basket(ctx,{
   prompt:"Masz 30,00 zł dla grupy. Kup dokładnie 3 zupy i 2 herbaty, bez innych zakupów. Zostaw 6,00 zł reszty.",
   items:[["Zupa",650,"food"],["Herbata",225,"drink"],["Kubek owoców",375,"extra"]],
   target:2400,budget:3000,check:q=>q[0]===3&&q[1]===2&&q[2]===0,
   why:"3 · 6,50 zł + 2 · 2,25 zł = 19,50 zł + 4,50 zł = 24,00 zł. Z 30,00 zł zostają 6,00 zł."
  }),
  ctx=>basket(ctx,{
   prompt:"Na próbny budżet klasy przeznacz dokładnie 18,50 zł. Ułóż zamówienie dwóch przekąsek (mogą być takie same) i dwóch napojów; przynajmniej jednym napojem musi być woda.",
   items:[["Kanapka",600,"snack"],["Owoce",550,"snack"],["Woda",250,"drink"],["Sok",400,"drink"]],
   target:1850,check:q=>q[0]+q[1]===2&&q[2]+q[3]===2&&q[2]>=1,
   why:"2 kanapki po 6 zł kosztują 12 zł; woda 2,50 zł i sok 4 zł kosztują 6,50 zł. Razem 18,50 zł. Są dwie przekąski i dwa napoje."
  })
 ]
};
function orderCards(ctx,prompt,cards,shuffle,why){
 element("p",null,prompt,ctx.body);
 element("p","inline-note","Klikaj karty w kolejności, w której mają wystąpić. Możesz cofnąć ostatnią przed sprawdzeniem.",ctx.body);
 const cardWrap=element("div","choices activity-card-pool",null,ctx.body), order=[];
 const bByIndex=[];
 const chosen=element("section","panel activity-stack",null,ctx.body);
 element("strong",null,"Moja kolejność",chosen);
 const holder=element("ol",null,null,chosen);
 const note=element("p",null,"Wybierz pierwszą kartę.",chosen);
 const tools=element("div","action-row",null,ctx.body);
 const undo=ctx.button(tools,"Cofnij kartę","secondary",()=>{const id=order.pop();if(id!==undefined)bByIndex[id].disabled=false;render();});
 const submit=ctx.button(tools,"Sprawdź kolejność","primary",()=>{
  if(order.length!==cards.length)return;
  const ok=order.every((v,i)=>v===i);
  if(!ok){const answer=element("div","panel",null,ctx.body);element("strong",null,"Właściwa kolejność",answer);const ol=element("ol",null,null,answer);cards.forEach(card=>element("li",null,card,ol));}
  ctx.answer(ok,why);
 });
 function render(){
  holder.replaceChildren();order.forEach(i=>element("li","activity-card",cards[i],holder));
  note.hidden=order.length>0;
  undo.disabled=!order.length;submit.disabled=order.length!==cards.length;
 }
 for(const i of shuffle){
  const b=ctx.button(cardWrap,cards[i],"choice activity-card",()=>{if(order.includes(i))return;order.push(i);b.disabled=true;render()});
  bByIndex[i]=b;
 }
 render();
}
function dialogue(ctx,scene,question,options,right,why){
 element("p","inline-note",scene,ctx.body);
 const dialogue=element("div","activity-dialog panel",null,ctx.body);
 element("div","eyebrow","GUEST / GOŚĆ",dialogue);
 element("p","bubble",question,dialogue).lang="en";
 element("p","eyebrow","YOUR TURN / TWOJA ODPOWIEDŹ",ctx.body);
 const list=choose(ctx,options,right,why,i=>{
  element("div","eyebrow","GRACZ / YOU",dialogue);
  element("p","bubble",options[i],dialogue).lang="en";
 });
 Array.from(list.children).forEach(b=>b.lang="en");
}
function basket(ctx,task){
 element("p",null,task.prompt,ctx.body);
 const menu=element("section","activity-menu panel",null,ctx.body);element("strong",null,"Wirtualny cennik",menu);
 const qty=task.items.map(()=>0), rows=[];
 const bill=element("section","panel",null,ctx.body);
 element("div","eyebrow","TWÓJ KOSZYK",bill);
 const counts=element("p",null,null,bill), total=element("strong",null,null,bill);total.setAttribute("aria-live","polite");
 const change=element("p",null,null,bill);
 const tools=element("div","action-row",null,ctx.body);
 const clear=ctx.button(tools,"Wyczyść koszyk","secondary",()=>{qty.fill(0);render()});
 const submit=ctx.button(tools,"Zatwierdź zamówienie","primary",()=>{
  if(!qty.some(x=>x>0))return;
  const subtotal=task.items.reduce((sum,it,i)=>sum+it[1]*qty[i],0), correct=task.check(qty)&&subtotal===task.target;
  const response="Twój koszyk kosztuje "+money(subtotal)+". "+(correct?"Zgadza się także liczba produktów. ":"Sprawdź warunki dotyczące zarówno kwoty, jak i liczby produktów. ")+task.why;
  ctx.answer(correct,response);
 });
 for(const [i,it] of task.items.entries()){
  const row=element("div","activity-menu-row",null,menu);
  const title=element("div",null,null,row);element("strong",null,it[0],title);element("div","activity-price",money(it[1]),title);
  const adjust=element("div","action-row",null,row);
  const minus=ctx.button(adjust,"−","secondary",()=>{qty[i]=Math.max(0,qty[i]-1);render()});minus.setAttribute("aria-label","Usuń: "+it[0]);
  const amount=element("output","activity-quantity",null,adjust);amount.setAttribute("aria-label","Liczba produktu: "+it[0]);
  const plus=ctx.button(adjust,"+","secondary",()=>{qty[i]=Math.min(6,qty[i]+1);render()});plus.setAttribute("aria-label","Dodaj: "+it[0]);
  rows.push({minus,amount,plus});
 }
 function render(){
  const pieces=qty.reduce((x,y)=>x+y,0);const subtotal=task.items.reduce((s,it,i)=>s+it[1]*qty[i],0);
  rows.forEach(({minus,amount,plus},i)=>{minus.disabled=qty[i]===0;plus.disabled=qty[i]>=6;amount.textContent=String(qty[i]);});
  counts.textContent="Liczba produktów: "+pieces;
  total.textContent="Razem: "+money(subtotal)+" / cel: "+money(task.target);
  const budget=task.budget||task.target,difference=budget-subtotal;
  change.textContent=difference>=0?"Pozostałe środki: "+money(difference):"Przekroczenie budżetu: "+money(-difference);
  submit.disabled=!pieces;clear.disabled=!pieces;
 }
 render();
}
function mount(host,slug,options={}){
 if(!host||typeof host.replaceChildren!=="function"||!Object.prototype.hasOwnProperty.call(rounds,slug))return null;
 const stages=rounds[slug],total=stages.length,meta=info[slug];
 let alive=true, index=0, correct=0, settled=false, delivered=false, finished=false, generation=0, listeners=[];
 let path=stages.map((_,i)=>i),training=false,attempt=[];
 const sec=element("section","practical-workshop");
 sec.dataset.activity=slug;
 host.replaceChildren(sec);
 function clearEvents(){for(const [el,fn] of listeners)el.removeEventListener("click",fn);listeners=[];generation++;}
 function button(parent,label,cls,fn){
  const b=element("button",cls,label,parent);b.type="button";const stamp=generation;
  const handler=()=>{if(alive&&stamp===generation&&!b.disabled)fn()};
  b.addEventListener("click",handler);listeners.push([b,handler]);return b;
 }
 function close(){
  if(!alive)return;
  destroy();if(typeof options.onClose==="function")options.onClose();
 }
 function destroy(){
  if(!alive)return;alive=false;clearEvents();sec.remove();
 }
 function header(title,desc){
  clearEvents();sec.replaceChildren();element("div","eyebrow",meta.subject,sec);
  const titleEl=element("h2",null,title,sec);titleEl.tabIndex=-1;
  element("p","pill",desc,sec);return titleEl;
 }
 function showRound(){
  if(!alive)return;settled=false;
  const stage=path[index],heading=header(meta.name,(training?"Powtórka":"Etap")+" "+(index+1)+" / "+path.length+" · "+skills[slug][stage]);
  const body=element("div","activity-body",null,sec);
  const feedback=element("div",null,null,sec);feedback.setAttribute("aria-live","polite");
  const controls=element("div","action-row",null,sec);
  let next=null;
  button(controls,"Wróć do szkoły","secondary",close);
  const ctx={body,button,answer(ok,why){
   if(!alive||finished||settled)return false;settled=true;if(ok)correct++;
   attempt.push({stage,ok,why});
   for(const b of body.querySelectorAll("button"))b.disabled=true;
   const panel=element("div","feedback "+(ok?"good":"bad"),null,feedback);element("strong",null,ok?"Brawo!":"Sprawdź rozwiązanie",panel);element("p",null,why,panel);
   if(index===path.length-1){
    next=button(controls,"Zobacz wynik","primary",finish);
   }else{
    next=button(controls,"Następny etap","primary",()=>{index++;showRound();});
   }
   next.focus();return true;
  }};
  stages[stage](ctx);
  heading.focus({preventScroll:true});
 }
 function finish(){
  if(!alive||!settled||finished||index!==path.length-1)return;finished=true;
  const heading=header(meta.name,training?"Wynik powtórki":"Wynik pracowni");
  const result=element("div","panel result-card",null,sec);
  element("h3",null,"Poprawne odpowiedzi: "+correct+" / "+path.length,result);
  const missed=attempt.filter(a=>!a.ok).map(a=>a.stage);
  element("p",null,missed.length?"Możesz wrócić tylko do zadań, które wymagały poprawy. Powtórka nie zmienia pierwszego wyniku ani XP.":"Wszystkie odpowiedzi poprawne. Możesz powtórzyć całą pracownię lub wrócić do szkoły.",result);
  const ledger=element("ul","workshop-recap",null,result);
  for(const a of attempt){
    const row=element("li",null,null,ledger),details=element("details",null,null,row);
    element("summary",null,(a.ok?"Poprawnie: ":"Do powtórki: ")+skills[slug][a.stage],details);
    element("p",null,a.why,details);
  }
  const actions=element("div","action-row",null,sec);
  if(missed.length)button(actions,"Przećwicz tylko błędy ("+missed.length+")","primary",()=>begin(missed,true));
  button(actions,"Powtórz ćwiczenie","secondary",replay);
  button(actions,"Wróć do szkoły",missed.length?"secondary":"primary",close);
  heading.focus({preventScroll:true});
  if(!delivered&&!training){
   delivered=true;
   if(typeof options.onComplete==="function")options.onComplete({activity:slug,correct,total});
  }
 }
 function begin(selected,isTraining){
  if(!alive)return;
  path=selected;training=isTraining;attempt=[];index=0;correct=0;settled=false;finished=false;showRound();
 }
 function replay(){begin(stages.map((_,i)=>i),false);}
 showRound();
 return {destroy,replay,slug};
}
root.SchoolActivities={mount,slugs:Object.freeze(Object.keys(info)),list:()=>Object.keys(info).map(id=>({id,...info[id]}))};
})(window);
