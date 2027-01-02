/* Optional fictional meeting. No real people, schedules, rewards, audio or saved choices. */
(function(root){
'use strict';
const chaplain='Kapelan', pupil='Uczeń', fellow='Uczennica';
// Short conversations rather than a timed service. Waiting never chooses for the player.
const moments={
 welcome:{part:'Spotkanie',phase:'invitation',caption:'Kapelan czeka, aż uczniowie staną w półkolu.',lines:[
  [pupil,'Proszę księdza, możemy chwilę zostać?'],[chaplain,'Pewnie. Chcieliśmy się razem pomodlić. Możesz dołączyć, usiąść z boku albo po prostu ze mną pogadać.']],actions:[['join','Dołącz do modlitwy','intention'],['observe','Zostanę w ciszy','observe'],['talk','Chcę tylko porozmawiać','talk']]},
 intention:{part:'Przed modlitwą',phase:'listen',caption:'Kapelan słucha. Uczniowie zwracają się do siebie.',lines:[
  [fellow,'Chciałabym pomyśleć o kimś, kto dzisiaj siedział sam na przerwie.'],[chaplain,'Dobrze. Jeśli masz własną intencję, nie musisz mówić jej na głos.']],actions:[['kindness','Za tych, którzy czują się samotni','kindness'],['thanks','Podziękujmy za coś dobrego','thanks'],['own','Zachowam intencję dla siebie','own']]},
 kindness:{part:'Wspólna modlitwa',phase:'prayer',caption:'Kapelan składa dłonie. Chętni uczniowie pochylają głowy.',lines:[
  [chaplain,'Boże, pamiętaj o tych, którzy dziś czują się samotni.'],[fellow,'Pomóż nam ich zauważyć.'],[pupil,'I zrobić im miejsce obok nas.']],actions:[['next','Dalej','answer']]},
 thanks:{part:'Wspólna modlitwa',phase:'prayer',caption:'Kapelan składa dłonie. Chętni uczniowie pochylają głowy.',lines:[
  [chaplain,'Boże, dziękujemy za ludzi, dzięki którym zwykły dzień staje się trochę lepszy.'],[pupil,'Za pomoc, o którą nawet nie musieliśmy prosić.'],[fellow,'I za to, że sami też możemy komuś pomóc.']],actions:[['next','Dalej','answer']]},
 own:{part:'Wspólna modlitwa',phase:'prayer',caption:'Grupa pochyla głowy. Kapelan nie prosi nikogo o wyjaśnienia.',lines:[
  [chaplain,'Boże, powierzamy Ci także to, czego nie umiemy nazwać.'],[fellow,'Daj nam cierpliwość do siebie nawzajem.'],[pupil,'I odwagę, żeby wyciągnąć rękę na zgodę.']],actions:[['next','Dalej','answer']]},
 answer:{part:'Odpowiedź grupy',phase:'prayer',caption:'Kapelan czeka na odpowiedź. Uczniowie, którzy chcą, kończą modlitwę razem.',lines:[
  [chaplain,'Niech to, o co prosimy, będzie widać w tym, jak się traktujemy.'],['Kapelan i chętni uczniowie','Amen.']],actions:[['quiet','Zostań chwilę w ciszy','quiet'],['finish','Zakończ spotkanie','closing']]},
 observe:{part:'Z boku kręgu',phase:'silence',caption:'Twoja postać słucha z boku. Chętni uczniowie modlą się z kapelanem.',lines:[
  [chaplain,'Możesz zostać tutaj. Nic nie musisz mówić.'],[fellow,'Pomódlmy się za tych, którzy dziś potrzebują życzliwości.'],[chaplain,'Boże, pomóż nam dostrzec, komu możemy pomóc.'],['Chętni uczniowie','Amen.']],actions:[['quiet','Zostań chwilę w ciszy','quiet'],['finish','Zakończ spotkanie','closing']]},
 quiet:{part:'Chwila ciszy',phase:'silence',caption:'Nikt się nie spieszy. Grupa zostaje jeszcze chwilę w ciszy.',lines:[],actions:[['finish','Zakończ spotkanie','closing']]},
 closing:{part:'Na pożegnanie',phase:'closing',caption:'Kapelan opuszcza dłonie. Uczniowie powoli kończą spotkanie.',lines:[
  [pupil,'Proszę księdza, mogę jeszcze zostać?'],[chaplain,'Oczywiście. A jeśli już idziesz, dzięki za tę chwilę. Spokojnego dnia.']],actions:[]},
 talk:{part:'Rozmowa',phase:'listen',caption:'Kapelan spokojnie czeka na pytanie.',lines:[
  [chaplain,'Jasne, posłucham. O czym chcesz pogadać?']],actions:[['worry','Mam kiepski dzień','worry'],['help','Jak pomóc komuś w klasie?','help']]},
 worry:{part:'Rozmowa',phase:'listen',caption:'Kapelan słucha bez pośpiechu.',lines:[
  [chaplain,'Przykro mi. Nie musisz opowiadać wszystkiego. Wolisz chwilę pogadać czy po prostu nie siedzieć samemu?']],actions:[['company','Posiedźmy chwilę','company'],['talk','Chcę zapytać o coś innego','talk']]},
 help:{part:'Rozmowa',phase:'listen',caption:'Kapelan pochyla się ku rozmówcy.',lines:[
  [chaplain,'Podejdź z czymś zwykłym: „Siadasz z nami?”. Czasem tyle wystarczy. A jeśli ktoś odmówi, daj mu przestrzeń.']],actions:[['talk','Mam jeszcze pytanie','talk'],['thanks','Dzięki, to wszystko','bye']]},
 company:{part:'Spokojna chwila',phase:'silence',caption:'Kapelan zostaje obok. Nie zaczyna modlitwy i nie zadaje dalszych pytań.',lines:[[chaplain,'Dobrze. Możemy po prostu tu zostać.']],actions:[['done','Dzięki za chwilę','bye']]},
 bye:{part:'Po rozmowie',phase:'closing',caption:'Kapelan kiwa głową na pożegnanie.',lines:[[chaplain,'Dobrze, że wpadłeś. Do zobaczenia!']],actions:[]}
};
// Freeze authored content so external UI code cannot accidentally rewire a branch.
for(const v of Object.values(moments)){for(const a of [...v.lines,...v.actions])Object.freeze(a);Object.freeze(v.lines);Object.freeze(v.actions);Object.freeze(v);}Object.freeze(moments);
function advance(state,id){const item=Object.hasOwn(moments,state)&&moments[state];return item?item.actions.find(a=>a[0]===id)?.[2]||state:'welcome';}
function mount(host,opts={}){
 if(!host||!host.ownerDocument||typeof host.replaceChildren!=='function')throw new TypeError('Potrzebny element na scenę spotkania.');
 const doc=host.ownerDocument,el=(tag,cls,txt)=>{const a=doc.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
 const wrap=el('section','chaplain-meet'),hero=el('div','cm-hero'),eyebrow=el('div','eyebrow','SCENA FABULARNA'),title=el('h2','cm-title','Chwila z kapelanem');
 wrap.setAttribute('aria-label','Dobrowolne spotkanie z kapelanem');hero.append(eyebrow,title);
 const illustration=el('div','cm-art');illustration.setAttribute('aria-hidden','true');
 const text=el('div','cm-content'),tag=el('h3','cm-part'),stage=el('p','cm-direction'),lines=el('div','cm-lines'),choices=el('div','cm-actions');
 tag.tabIndex=-1;text.setAttribute('aria-live','polite');text.setAttribute('aria-atomic','true');text.append(tag,stage,lines);choices.setAttribute('role','group');choices.setAttribute('aria-label','Wybierz odpowiedź lub dalszy krok');
 const footer=el('div','cm-foot'),out=el('button','secondary','Wróć do gry'),note=el('small','cm-note','Scena fikcyjna i dobrowolna. Bez ocen i bez zapisywania wyborów.');out.type='button';out.dataset.cpAction='exit';footer.append(out,note);
 wrap.append(hero,illustration,text,choices,footer);host.replaceChildren(wrap);
 let state='welcome',version=0,dead=false,art=null;const reduced=typeof opts.reducedMotion==='boolean'?opts.reducedMotion:!!doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 // Decorative art must never block exit or the text-only version.
 try{art=root.SchoolChaplainArt?.mount(illustration,{reducedMotion:reduced})||null;}catch{art=null;}if(!art)illustration.hidden=true;
 function paint(focus){
  if(dead)return;const data=moments[state],epoch=++version;
  wrap.dataset.cpPhase=data.phase;wrap.dataset.cpState=state;tag.textContent=data.part;stage.textContent=data.caption;
  lines.replaceChildren();for(const [who,words] of data.lines){const row=el('p','cm-line'),label=el('strong','cm-speaker',who+': '),wordsEl=el('span',null,words);row.append(label,wordsEl);lines.append(row);}
  choices.replaceChildren();for(const [id,title] of data.actions){const b=el('button','choice',title);b.type='button';b.dataset.cpAction=id;b.onclick=()=>{if(dead||version!==epoch)return;state=advance(state,id);paint(true);};choices.append(b);}
  choices.hidden=!data.actions.length;
  try{art?.setPhase(data.phase);}catch{illustration.hidden=true;}
  if(focus){try{tag.focus({preventScroll:true});}catch{tag.focus?.();}}
 }
 function dispose(){if(dead)return;dead=true;version++;out.onclick=null;try{art?.dispose?.();}finally{if(wrap.parentNode===host)wrap.remove();}}
 out.onclick=()=>{if(dead)return;dispose();opts.onClose?.();};paint(false);
 return Object.freeze({dispose,destroy:dispose});
}
const api=Object.freeze({mount,advance,moments});root.SchoolChaplainScene=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
