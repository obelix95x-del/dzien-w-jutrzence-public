/* Optional school-time workshop. Each solved position covers 20 minutes.
   The regular timetable and saved lesson progress remain independent. */
(function(root){
'use strict';
const lessons=[
 {time:'15:00',mate:true,title:'Mat na ostatniej linii',from:'a1',to:'a8',pieces:{a1:'♜',g1:'♚',g8:'♚',f7:'♟',g7:'♟',h7:'♟'},
  task:'Białe dają mata wieżą w jednym ruchu. Wybierz pole docelowe.',hint:'Wieża porusza się po linii prostej. Piony blokują królowi ucieczkę.',why:'Wa8 mat! Wieża kontroluje całą ósmą linię. Król nie ma dokąd uciec.'},
 {time:'15:20',title:'Widełki skoczkiem',from:'d5',to:'e7',pieces:{d5:'♞',g1:'♚',g8:'♚',c8:'♜'},
  task:'Zaatakuj jednym ruchem skoczka czarnego króla i wieżę.',hint:'Skoczek skacze o dwa pola w jednym kierunku i o jedno w bok. Szukaj pola na siódmej linii.',why:'Se7+! Król musi odejść. W kolejnym ruchu skoczek może zabrać wieżę na c8.'},
 {time:'15:40',mate:true,title:'Współpraca figur',from:'g6',to:'g7',pieces:{g6:'♛',f6:'♚',h8:'♚'},
  task:'Zagraj hetmanem tak, aby dać mata tuż obok czarnego króla.',hint:'Biały król na f6 chroni pole po przekątnej. Przesuń hetmana o jedno pole do przodu.',why:'Hg7 mat! Król z f6 broni hetmana, a czarny król nie może uciec na g8 ani h7.'}
];
const names={'♜':'wieża','♚':'król','♟':'pion','♞':'skoczek','♛':'hetman'};
let day=null,step=0;
function open({host,dayNumber,exit,onMate,motionAllowed}){
 if(day!==dayNumber){day=dayNumber;step=0;}
 function render(){
  const item=lessons[step];
  host.innerHTML=`<section class="chess-club">
   <div class="eyebrow">CZYTELNIA · KÓŁKO SZACHOWE</div>
   <h2>Pan Ziółkowski</h2><p>15:00–16:00 · Czas gry</p>
   <div class="club-content"><div class="club-board" role="group" aria-label="Szachownica, białe na dole"></div>
   <div class="club-guide"><strong class="club-time"></strong><h3></h3><p class="club-task"></p>
   <small id="club-keys">Strzałki: wybierz pole. Enter lub spacja: wykonaj ruch. Tab: opuść planszę.</small>
   <p class="club-response" role="status"></p><div class="club-buttons"></div></div></div></section>`;
  const get=sel=>host.querySelector(sel),board=get('.club-board'),feedback=get('.club-response');
  function action(text,fn){
   const b=document.createElement('button');b.type='button';b.textContent=text;b.className='primary';b.onclick=fn;
   get('.club-buttons').append(b);return b;
  }
  const pos=item||lessons[2];
  let solved=!item;
  board.setAttribute('aria-describedby','club-keys');
  const files='abcdefgh';
  let cursor=pos.from;
  function setCursor(square,moveFocus){
   if(solved)return;
   const target=board.querySelector('[data-square="'+square+'"]');
   if(!target)return;
   const old=board.querySelector('[tabindex="0"]');
   if(old&&old!==target)old.tabIndex=-1;
   cursor=square;target.tabIndex=0;
   if(moveFocus)target.focus({preventScroll:true});
  }
  board.addEventListener('focusin',ev=>{
   if(ev.target.dataset.square)setCursor(ev.target.dataset.square,false);
  });
  board.addEventListener('keydown',ev=>{
   const sq=ev.target.dataset.square;
   if(!sq||solved||ev.altKey||ev.ctrlKey||ev.metaKey)return;
   let f=files.indexOf(sq[0]),r=Number(sq[1]);
   switch(ev.key){
    case 'ArrowLeft': f--;break; case 'ArrowRight': f++;break;
    case 'ArrowUp': r++;break; case 'ArrowDown': r--;break;
    case 'Home': f=0;break; case 'End': f=7;break;
    default:return; // Native button activation and normal Tab order.
   }
   ev.preventDefault();ev.stopPropagation();
   if(f>=0&&f<8&&r>=1&&r<=8)setCursor(files[f]+r,true);
  });
  function paint(){
   board.replaceChildren();
   for(let rank=8;rank>0;rank--)for(let file=0;file<8;file++){
    const square='abcdefgh'[file]+rank,active=square===(solved?pos.to:pos.from);
    const piece=active?pos.pieces[pos.from]:square===pos.from?'':pos.pieces[square];
    const b=document.createElement('button');b.type='button';b.dataset.square=square;
    b.className='club-cell'+((file+rank)%2?' dark':'')+(active?' chosen':'');
    const white=active||square==='g1'||square==='f6';
    b.setAttribute('aria-label',square+(piece?' · '+names[piece]+(white?' · białe':' · czarne'):''));
    if(piece){const span=document.createElement('span');span.textContent=piece;span.className=white?'white':'black';b.append(span);}
    if(!file)b.dataset.rank=rank;if(rank===1)b.dataset.file=square[0];
    b.disabled=solved;b.tabIndex=!solved&&square===cursor?0:-1;
    b.onclick=()=>{
     if(solved)return;
     if(square!==pos.to){feedback.textContent=pos.hint;return;}
     solved=true;step++;paint();feedback.textContent=item?.mate?'Szachmat! '+pos.why:pos.why;
     if(item?.mate){feedback.className='club-response club-mate-celebrate'+(motionAllowed?.()?' club-mate-motion':'');try{onMate?.();}catch(_){}}
     next.hidden=false;next.focus({preventScroll:true});
    };
    board.append(b);
   }
  }
  get('.club-time').textContent=item?item.time+'  /  Zadanie '+(step+1)+' z 3':'16:00  /  3 z 3';
  get('h3').textContent=item?item.title:'Koniec zajęć';
  get('.club-task').textContent=item?item.task:'Brawo! Masz za sobą dwa maty i widełki skoczkiem. Do zobaczenia przy szachownicy!';
  const next=action(item?(step===2?'Zakończ o 16:00':'Dalej · '+lessons[step+1].time):'Zagraj ponownie',()=>{if(!item)step=0;render();});
  next.hidden=!!item;
  action('Wróć do szkoły',exit).className='secondary';
  paint();
  host.closest('.paper-body')?.scrollTo(0,0);
  // The host queues focus on its close button when opening the lesson modal.
  // Run after it and don't steal focus if the workshop was already closed.
  const entry=item?board.querySelector('[tabindex="0"]'):next;
  requestAnimationFrame(()=>{if(entry?.isConnected&&entry.getClientRects().length)entry.focus({preventScroll:true});});
 }
 render();
}
root.SchoolChessClub={open};
})(window);
