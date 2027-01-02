/* Original fictional school dialogue. No actor identity or real staff likeness is used. */
(function(root){
"use strict";
const entries=[];
function add(kind,context,rows){
 for(const row of rows){
  const n=1+entries.filter(e=>e.kind===kind&&e.context===context).length;
  const id=kind+'-'+context+'-'+String(n).padStart(2,'0');
  const turns=Object.freeze(row.map((line,i)=>Object.freeze({speaker:i%2,text:line})));
  entries.push(Object.freeze({id,kind,context,turns,lines:turns}));
 }
}
add("students","outside",[
 ["Robimy jeszcze jedno okrążenie?","Możemy, ale spokojnie. Zaraz będzie dzwonek."],
 ["W końcu świeże powietrze!","No. W sali było dziś trochę duszno.","Chodź, usiądziemy na ławce."],
 ["Zagramy w klasy?","Dobra, tylko nie mogę trafić w ostatnie pole.","Spróbuj z mniejszym zamachem."],
 ["Kto dziś wygrywa w piłkę?","Na razie remis. Nie liczymy poprzedniej przerwy.","To jeszcze jedna krótka runda."]
]);
add("students","canteen",[
 ["Co bierzesz na obiad?","Chyba zupę. A ty?","Jeszcze się zastanawiam."],
 ["Widzisz dwa wolne miejsca?","Tam przy stoliku. Odłóżmy najpierw plecaki."],
 ["Masz ochotę na pierogi?","Jasne. Najbardziej lubię ruskie.","To sprawdźmy, co dziś jest w menu."],
 ["Idziemy już?","Jeszcze dopiję wodę.","Okej, poczekam obok."]
]);
add("students","library",[
 ["Masz pomysł na książkę na weekend?","Coś przygodowego. Najlepiej niezbyt grubego."],
 ["Jak się zaczyna ta historia?","Od zagadki. Dalej nie opowiadam, bo będzie spoiler.","Dobra, już samodzielnie przeczytam."],
 ["Potrzebuję materiałów na referat.","Sprawdź dział z atlasami.","O, dobry pomysł."],
 ["Cii, chyba ktoś tutaj czyta.","Racja. Pogadamy na korytarzu."]
]);
add("students","classroom",[
 ["Który punkt robimy?","Trzeci. Na tablicy jest przykład."],
 ["Jak się liczy średnią?","Sumujesz liczby i dzielisz przez to, ile ich jest.","Okej, teraz rozumiem."],
 ["Masz miejsce w zeszycie na wykres?","Tak, zostawię jeszcze trochę na opis osi."],
 ["To zadanie wygląda na trudne.","Zacznijmy od danych. Reszta powinna pójść.","Dobra, wypisuję liczby.","Teraz sprawdź jednostki."]
]);
add("students","corridor",[
 ["Gdzie teraz mamy zajęcia?","Sprawdźmy plan w dzienniku."],
 ["Hej, fajny plakat!","Też mi się podoba. Ktoś się przy nim napracował."],
 ["Idziesz na górę?","Tak. Chodźmy razem."],
 ["Pamiętasz, co trzeba było zrobić na jutro?","Zajrzyj do notatek. Nie chcę ci podać źle."],
 ["O, już jesteś!","No. Jeszcze tylko wezmę zeszyt."]
]);
add("students","break",[
 ["Wreszcie przerwa!","No, dobrze chwilę odpocząć."],
 ["Umiesz już te zadania z fizyki?","Powoli. Najgorzej mi idzie ze znakami.","Możemy potem poćwiczyć razem."],
 ["Jaki przedmiot dziś najlepiej poszedł?","Chyba matematyka. Przykład pomógł."],
 ["Zagramy szybką rundę?","Dobra, ale kończymy przed lekcją."],
 ["Masz kawałek wolnej ławki?","Jasne, przesuń plecak i siadaj."]
]);
add("students","general",[
 ["Co tam?","W porządku. A u ciebie?","Też dobrze."],
 ["Wiesz już, jaki będzie następny temat?","Jeszcze nie. Dowiemy się na lekcji."],
 ["Pogadamy chwilę?","Jasne, mam moment."],
 ["I jak ci mija dzień?","Całkiem spoko. Dzisiaj dużo się dzieje."]
]);

add("student-teacher","outside",[
 ["Dzień dobry! Możemy tu chwilę posiedzieć?","Oczywiście, w ramach przerwy."],
 ["Po co nam ruch między lekcjami?","Krótki spacer pomaga odpocząć od siedzenia."],
 ["Czy możemy wrócić na zajęcia za chwilę?","Tak. Pamiętajcie tylko, żeby nie spóźnić się na lekcję."]
]);
add("student-teacher","canteen",[
 ["Dzień dobry! Czy mogę tu usiąść?","Jeśli miejsce jest wolne, oczywiście."],
 ["Mam jeszcze chwilę przed lekcją?","Sprawdź zegar szkolny. Spokojnie dokończ posiłek."],
 ["Czy trzeba od razu wracać do sali?","Nie ma potrzeby się spieszyć, dopóki trwa przerwa."],
 ["Mam dziś ochotę na coś ciepłego.","Dobry pomysł. Najpierw zobacz, co jest do wyboru."]
]);
add("student-teacher","library",[
 ["Jak znaleźć dobre źródło do projektu?","Zacznij od spisu treści i sprawdź temat rozdziału."],
 ["Mogę wykorzystać dwie książki?","Pewnie. Zapisz tytuł i autora każdej z nich."],
 ["Czy mam przepisać cały fragment?","Nie, spróbuj wyjaśnić go własnymi słowami."],
 ["Nie rozumiem tego trudnego słowa.","Poszukajmy znaczenia w słowniku."]
]);
add("student-teacher","classroom",[
 ["Czy mogę zapytać o jeden krok?","Oczywiście. Powiedz, w którym miejscu coś nie pasuje."],
 ["Nie wiem, od czego zacząć zadanie.","Wypisz dane i to, czego szukasz. Potem wybierz wzór."],
 ["Czy wynik trzeba uzasadnić?","Tak. Najważniejsze, żeby było widać twój sposób rozumowania.","Wystarczy jedno krótkie działanie?","Jeśli pokazuje metodę, to tak."],
 ["Możemy zrobić jeszcze jeden przykład?","Jasne, najpierw prosty. Potem spróbujesz samodzielnie."],
 ["Chcę sprawdzić, czy dobrze rozumiem.","Wyjaśnij metodę jednym zdaniem. Zobaczymy, czy wszystko się zgadza."]
]);
add("student-teacher","corridor",[
 ["Dzień dobry! Gdzie znajdę plan zajęć?","W dzienniku. Możesz tam zobaczyć listę lekcji."],
 ["Przepraszam, mam krótkie pytanie.","Proszę, słucham."],
 ["Gdzie mogę powtórzyć temat?","Spróbuj wejść w powtórki w dzienniku."],
 ["Czy po lekcji jest czas na pytania?","Tak, warto dopytać, jeśli coś nie jest jasne."]
]);
add("student-teacher","break",[
 ["Nie rozumiem, czemu wyszła liczba ujemna.","Minus może oznaczać kierunek. Zobacz, co opisuje liczba."],
 ["Da się jakoś łatwiej zapamiętać definicję?","Spróbuj połączyć ją z prostym przykładem z życia."],
 ["Czy mogę zrobić najpierw łatwiejsze ćwiczenie?","Tak, a potem przejdź do trudniejszego."],
 ["Dzisiaj chyba potrzebuję krótkiej przerwy.","To całkiem rozsądne. Odpocznij chwilę."]
]);
add("student-teacher","general",[
 ["Dzień dobry!","Dzień dobry! Powodzenia na kolejnych zajęciach."],
 ["Mam pytanie o materiał.","Jasne. Spróbuj powiedzieć, co już rozumiesz."],
 ["Dziękuję za wyjaśnienie.","Nie ma za co. Warto jeszcze poćwiczyć."],
 ["Czy trzeba wszystko zrobić jednym sposobem?","Nie. Ważne, żeby metoda była poprawna i jasna."]
]);

add("teachers","outside",[
 ["Trochę świeżego powietrza dobrze robi.","O tak. Chwilę odpoczynku między zajęciami."],
 ["Na następnej lekcji można zacząć od przykładu z podwórka.","Dobry pomysł. Będzie bardziej konkretnie."],
 ["Zrobimy dziś zajęcia w spokojnym tempie?","Tak, ważne, żeby każdy nadążał."]
]);
add("teachers","canteen",[
 ["Możemy na chwilę tu odpocząć?","Jasne. Jest wolny stolik."],
 ["Mam dziś ochotę na herbatę.","Też chętnie. Jeszcze jest chwila do zajęć."],
 ["Jak tam przygotowania do następnej lekcji?","Dobrze. Potrzebuję tylko sprawdzić kilka przykładów."]
]);
add("teachers","library",[
 ["Szukam krótkiego tekstu do omówienia.","Może coś z dużą ilością przykładów?"],
 ["Ten atlas przyda się do ćwiczeń.","Tak. Uczniowie mogą porównać różne mapy."],
 ["Warto dać listę dodatkowych materiałów.","Dobry pomysł. Krótką, żeby nie przytłoczyć."]
]);
add("teachers","classroom",[
 ["Na początek dajmy jedno proste pytanie.","Potem spokojnie przejdziemy do zadania."],
 ["W tym przykładzie warto zaznaczyć jednostki.","Tak, wtedy łatwiej wyłapać błąd."],
 ["Czy ten temat wymaga jeszcze powtórki?","Myślę, że kilka ćwiczeń bardzo pomoże."],
 ["Mam pomysł na pracę w parach.","Dobrze. Każda para może wyjaśnić swoją metodę."]
]);
add("teachers","corridor",[
 ["Dzień dobry! Jak idą przygotowania?","Spokojnie, materiały już prawie gotowe."],
 ["Przyda się chwila na uporządkowanie notatek.","Zostawmy na to kilka minut przed zajęciami."],
 ["Mam ciekawy pomysł na ćwiczenie.","Chętnie zobaczę po lekcji."]
]);
add("teachers","break",[
 ["Zaczniemy od sprawdzenia poprzedniego tematu?","Tak. Krótka powtórka będzie w sam raz."],
 ["Warto pokazać drugi sposób rozwiązania.","Zgadzam się. To może pomóc przy trudniejszych zadaniach."],
 ["Przerwa mija szybko.","To prawda. Zaraz wracamy do zajęć."],
 ["Może dodać do zadań kilka przykładów z życia?","Jasne. Niech nauka będzie też praktyczna."]
]);
add("teachers","general",[
 ["Mam chwilę, żeby przejrzeć materiały.","Świetnie, sprawdźmy najważniejsze punkty."],
 ["Co sądzisz o krótkim podsumowaniu na końcu?","Dobry pomysł. Dwa zdania od każdego ucznia."],
 ["Dzień dobry!","Dzień dobry, miłego popołudnia."],
 ["Warto zacząć od prostego przykładu.","Tak, a później zwiększać trudność."]
]);

add("student-staff","outside",[
 ["Czy mogę tu na chwilę odpocząć?","Pewnie. Usiądź, jeśli miejsce jest wolne."],
 ["Gdzie wyrzucić papier?","Poszukaj odpowiedniego kosza. Dzięki za dbanie o porządek."],
 ["Dzień dobry! Ale ładnie dziś na zewnątrz.","Tak, aż chce się trochę pospacerować."]
]);
add("student-staff","canteen",[
 ["Gdzie mogę postawić tacę?","W miejscu do odkładania naczyń."],
 ["Czy można tutaj zjeść własną kanapkę?","Rozejrzyj się za wolnym stolikiem."],
 ["Dziękuję za obiad!","Proszę bardzo, smacznego!"],
 ["Mam kubek po napoju. Co z nim zrobić?","Odstaw go albo wyrzuć do właściwego pojemnika."]
]);
add("student-staff","library",[
 ["Mogę tu spokojnie poczytać?","Tak, znajdź sobie wygodne miejsce."],
 ["Dzień dobry. Szukam czegoś do nauki.","Możesz zacząć od spisu treści w książce."],
 ["A po skończeniu gdzie odłożyć książkę?","Najlepiej zostaw ją w przeznaczonym do tego miejscu."]
]);
add("student-staff","classroom",[
 ["Czy to krzesło jest wolne?","Jeśli nikt z niego nie korzysta, możesz usiąść."],
 ["Gdzie rzucić ten papierek?","Do właściwego kosza. Dziękuję."],
 ["Czy mogę pomóc ułożyć te książki?","Jeśli chcesz, wystarczy zrobić trochę miejsca na blacie."]
]);
add("student-staff","corridor",[
 ["Dzień dobry!","Dzień dobry, miłego dnia."],
 ["Czy mogę tędy przejść?","Pewnie, tylko spokojnie."],
 ["Tu leży czyjś długopis. Co z nim zrobić?","Możesz zgłosić, że ktoś go zostawił."],
 ["Przepraszam, gdzie mogę chwilę usiąść?","Rozejrzyj się za wolną ławką."]
]);
add("student-staff","break",[
 ["Czy mogę chwilę odpocząć?","Jasne, po to jest przerwa."],
 ["Ktoś zostawił papierek na stole.","Dziękuję za zwrócenie uwagi. Zadbajmy o porządek."],
 ["Miłego dnia!","Dziękuję, nawzajem!"],
 ["Gdzie mogę odłożyć plecak?","Tak, żeby nikomu nie przeszkadzał w przejściu."]
]);
add("student-staff","general",[
 ["Przepraszam, mam pytanie.","Tak, słucham."],
 ["Dziękuję za pomoc.","Nie ma sprawy. Miłego dnia!"],
 ["Dzień dobry, jak tam?","Dobrze, dziękuję. Powodzenia na lekcjach."],
 ["Czy mogę na chwilę podejść?","Oczywiście."]
]);

add("staff","outside",[
 ["Ładnie dziś na zewnątrz.","Tak, chwila spaceru dobrze robi."],
 ["Dobrze, że jest miejsce na odpoczynek.","Zgadza się. Każdemu przydaje się chwila przerwy."],
 ["Jeszcze chwilę posiedzimy?","Jasne, mam kilka minut."]
]);
add("staff","canteen",[
 ["Zostało jeszcze trochę wolnych miejsc.","To dobrze, każdy znajdzie miejsce przy stoliku."],
 ["Czas na chwilę przerwy?","Tak, chętnie odpocznę."],
 ["Mam ochotę na coś ciepłego.","Też. Zobaczmy, co jest dostępne."]
]);
add("staff","library",[
 ["Warto zostawić trochę miejsca na stoliku.","Tak, ktoś pewnie zaraz zechce poczytać."],
 ["Tutaj jest naprawdę spokojnie.","To dobre miejsce na krótką chwilę ciszy."],
 ["Dużo materiałów do nauki.","Tak. Fajnie, że można zajrzeć do kilku książek."]
]);
add("staff","classroom",[
 ["Czy na blacie jest wystarczająco miejsca?","Tak, teraz wszystko się zmieści."],
 ["Warto sprawdzić, czy krzesła są ustawione równo.","Jasne, wtedy będzie wygodniej."],
 ["Mam już wszystko, czego potrzebuję.","Świetnie. Możemy iść dalej."]
]);
add("staff","corridor",[
 ["Dzień dobry!","Dzień dobry, jak mija dzień?","Spokojnie, dziękuję."],
 ["Przydałaby się chwilka odpoczynku.","Zaraz znajdzie się trochę czasu."],
 ["Dobrze, że przejście jest wolne.","Tak, wygodniej wszystkim przechodzić."],
 ["Udało się wszystko załatwić?","Prawie. Jeszcze jeden drobiazg."]
]);
add("staff","break",[
 ["Później dokończymy?","Jasne, teraz możemy chwilę odpocząć."],
 ["Czas tak szybko leci.","Prawda, już prawie kolejna lekcja."],
 ["Napijesz się herbaty?","Chętnie. Dzięki."],
 ["Dzisiaj jest sporo do zrobienia.","Po kolei. Wszystko na spokojnie."]
]);
add("staff","general",[
 ["Miłego dnia!","Dziękuję, nawzajem."],
 ["Czy wszystko już gotowe?","Tak, wygląda na to, że tak."],
 ["Mam krótkie pytanie.","Proszę, słucham."],
 ["Dzięki za pomoc.","Nie ma sprawy."]
]);

// Brief solo remarks, not questions aimed at absent conversational partners.
const solos={
 student:{
  outside:["Chwila na świeżym powietrzu dobrze mi zrobi.","Fajnie się przez chwilę poruszać."],
  canteen:["Pora coś zjeść.","Jeszcze tylko dopiję wodę."],
  library:["Sprawdzę jeszcze spis treści.","O, ten rozdział wygląda ciekawie."],
  classroom:["Jeszcze raz sprawdzę wynik.","Zacznę od pierwszego przykładu."],
  corridor:["Zaraz sprawdzę plan lekcji.","Ciekawe, co mamy teraz."],
  break:["Wreszcie chwila odpoczynku.","Jeszcze jest trochę czasu do lekcji."],
  general:["Dobra, co teraz?","Zaraz wrócę do nauki.","Idzie coraz lepiej."]
 },
 teacher:{
  outside:["Chwila spaceru, a potem wracam do zajęć.","Dobrze odpocząć od ekranu."],
  canteen:["Pora na krótką przerwę.","Przyda się coś ciepłego."],
  library:["Przejrzę jeszcze kilka materiałów.","To może się przydać do przykładu."],
  classroom:["Najpierw krótka powtórka.","Warto zacząć od prostego przykładu."],
  corridor:["Jeszcze chwila do następnych zajęć.","Czas przygotować materiały."],
  break:["Sprawdzę jeszcze notatki.","Dobrze na chwilę odłożyć książki."],
  general:["Wszystko trzeba robić krok po kroku.","Dobrze, pora wracać do pracy.","Jeszcze tylko jedno ćwiczenie."]
 },
 "staff-alone":{
  outside:["Trochę świeżego powietrza przyda się każdemu.","Miło tu przez chwilę posiedzieć."],
  canteen:["Pora przygotować się na kolejną przerwę.","Tutaj można spokojnie odpocząć."],
  library:["Tutaj jest przyjemnie cicho.","Dobry kącik do poczytania."],
  classroom:["Tu wszystko jest w porządku.","Jeszcze chwila i będzie gotowe."],
  corridor:["Jeszcze jedna rzecz i gotowe.","Warto zostawić wolne przejście."],
  break:["Chwila odpoczynku też się przyda.","Dzień mija całkiem szybko."],
  general:["Dobrze, teraz przejdziemy dalej.","Na spokojnie. Wszystko po kolei.","Miło, kiedy jest porządek."]
 }
};
for(const [kind,contexts] of Object.entries(solos))for(const [context,lines] of Object.entries(contexts))add(kind,context,lines.map(t=>[t]));
const aliases={playground:"outside",outdoors:"outside",yard:"outside",gym:"classroom",lesson:"classroom",staffroom:"break",staffroom_break:"break",hall:"corridor",default:"general"};
const cache=new Map();
for(const e of entries){const k=e.kind+":"+e.context;if(!cache.has(k))cache.set(k,[]);cache.get(k).push(e);}
for(const rows of cache.values())Object.freeze(rows);
function normalizeContext(context){const k=String(context||"general").trim().toLowerCase();return Object.prototype.hasOwnProperty.call(aliases,k)?aliases[k]:k;}
function normalizeKind(kind){const k=String(kind||"students").trim().toLowerCase();return k==="adult"||k==="worker"?"staff-alone":k==="student-alone"?"student":k==="teacher-alone"?"teacher":k==="teacher-staff"?"staff":k;}
function excluded(v){if(typeof v==="string")return new Set([v]);if(v&&typeof v[Symbol.iterator]==="function")return new Set(v);return new Set();}
function take(rows,rng){if(!rows.length)return null;const t=typeof rng==="function"?Number(rng()):0;const i=Math.min(rows.length-1,Math.floor(Math.max(0,Number.isFinite(t)?t:0)*rows.length));return rows[i];}
function choose(options={},rng=Math.random){
 let {kind="students",context="general",excludeIds=[]}=options||{};
 kind=normalizeKind(kind);context=normalizeContext(context);
 let generic=cache.get(kind+":general");
 // Invalid input is rejected rather than a pupil speaking as an adult.
 if(!generic)return null;
 const omit=excluded(excludeIds);
 const specific=cache.get(kind+":"+context)||generic;
 let rows=specific.filter(e=>!omit.has(e.id));
 if(!rows.length)rows=generic.filter(e=>!omit.has(e.id));
 if(!rows.length)rows=specific;
 return take(rows,rng);
}
const greetings=Object.freeze({
 student:Object.freeze(["Cześć!","Hej, jak tam?","Cześć, jak mija dzień?","Hej, masz chwilę?"]),
 teacher:Object.freeze(["Dzień dobry!","Dzień dobry, w czym mogę pomóc?","Witam! Masz pytanie o lekcję?","Dzień dobry. Czego chcesz się dziś nauczyć?"]),
 "staff-alone":Object.freeze(["Dzień dobry!","Dzień dobry, w czym mogę pomóc?","Miłego dnia!","Dzień dobry, słucham."])
});
const contextGreetings={
 student:{outside:"Hej, spacerek?",canteen:"Cześć! Co dziś wybierasz?",library:"Hej! Szukasz jakiejś książki?",classroom:"Cześć! Robimy zadania?",corridor:"Cześć! Idziesz na zajęcia?",break:"Hej! Jak przerwa?"},
 teacher:{outside:"Dzień dobry, miłego odpoczynku!",canteen:"Dzień dobry, smacznego!",library:"Dzień dobry! Szukasz materiałów do lekcji?",classroom:"Dzień dobry, możemy zaczynać naukę?",corridor:"Dzień dobry! Wszystko w porządku?",break:"Dzień dobry, odpocznij chwilę."},
 "staff-alone":{outside:"Dzień dobry, miłego spaceru!",canteen:"Dzień dobry, smacznego!",library:"Dzień dobry! W czym mogę pomóc?",classroom:"Dzień dobry! Czegoś potrzebujesz?",corridor:"Dzień dobry, miłego dnia!",break:"Miłej przerwy!"}
};
function seedUnit(seed){let h=2166136261;for(const c of String(seed)){h=Math.imul(h^c.charCodeAt(0),16777619);}return (h>>>0)/4294967296;}
function greeting(kind,context,seed){
 let role=normalizeKind(kind);
 if(role==="staff"||role==="adult")role="staff-alone";
 const list=greetings[role]||greetings.student,ctx=contextGreetings[role]?.[normalizeContext(context)];
 return take(ctx?[...list,ctx]:list,seed===undefined?Math.random:()=>seedUnit(seed));
}
// Contemporary written scenes are kept separate from the recorded legacy bank:
// new lines have subtitles and optional local-device TTS, never a mismatched clip.
const fresh=new Map(), authored=[];
function scene(kind,ctx,...rows){
 const key=kind+':'+ctx,items=fresh.get(key)||[];
 for(const row of rows){
  const turns=Object.freeze(row.split('|').map((text,i)=>Object.freeze({speaker:i%2,text})));
  const e=Object.freeze({id:'day-'+kind+'-'+ctx+'-'+items.length,kind,context:ctx,turns,lines:turns});
  items.push(e);authored.push(e);
 }
 fresh.set(key,Object.freeze(items));
}
scene('students','outside',
 'Widzisz tę kredową kreskę? Stąd rzucamy.|Stąd? To ja zaraz trafię we własne buty.|To próbny rzut. Nie liczymy.',
 'Dobra, gol czy słupek?|Słupek. Ale podanie przed strzałem było piękne!');
scene('students','canteen',
 'Ten stolik zajęty?|Tylko przez mój plecak. Już ustępuje.|Podziękuj mu ode mnie.',
 'Masz jeszcze serwetkę?|Jedną. Na pół?|Idealnie.');
scene('students','library',
 'Dobrze się kończy?|Nie powiem. Ale po ostatniej stronie wrócisz do pierwszej.|Okej, to biorę.',
 'To ty zostawiasz w książce bilet zamiast zakładki?|Tak. Zakładki gubię, a biletu szkoda mi zgubić.');
scene('students','classroom',
 'Zobacz, tu mi wyszło osiem. A tobie?|Też osiem, tylko… u mnie na minusie.|O, i już mamy co sprawdzać.',
 'Pożyczysz linijkę?|Tę krótką? Ma urwany początek.|Zacznę od jedynki, dam radę.');
scene('students','corridor',
 'Czyj to zeszyt w kratkę?|Mój ma na okładce wieloryba.|Jest wieloryb. Łap.',
 'Podoba ci się ten plakat?|Z daleka wyglądał mi na smoka.|A z bliska?|Jeszcze lepszy smok.');
scene('students','break',
 'Papier, kamień, nożyce? Do dwóch wygranych.|A remis odkładamy na jutro?|Nie kombinuj, gramy.',
 'Czyli w tej zagadce jest haczyk?|Jest. I właśnie go powiedziałeś.|Żartujesz! Daj jeszcze jedną.');
scene('students','general',
 'Pamiętasz, co mam ci powiedzieć?|Nie. Ale pamiętam, że było „bardzo ważne”.|A, już wiem. Mam twoją gumkę.',
 'Chwila, na czym skończyliśmy?|Na „i wtedy stało się coś dziwnego”.|No tak. Najlepszy moment.');
scene('student-teacher','outside',
 'Dlaczego cień ławki jest dłuższy od ławki?|Stań obok. Twój cień też urósł, a przecież wzrost się nie zmienił.|Czyli chodzi o światło?',
 'Czy te dwie chmury się zaraz zderzą?|Z dołu tak wyglądają. Mogą być na zupełnie różnych wysokościach.');
scene('student-teacher','canteen',
 'Zajęte?|Nie, zabiorę notatki. Już masz miejsce.',
 'Dziękuję za wczorajszy przykład. W końcu rozumiem.|Ten z pizzą?|Zgadza się.|Ułamki mają czasem smak pomidorów.');
scene('student-teacher','library',
 'Z dwóch książek mam dwie różne daty.|Pokaż oba zdania. Może jedna data dotyczy początku, a druga końca?',
 'Czy do referatu wolno dać komiks?|Jeśli wyjaśnia temat. Który kadr chcesz pokazać?');
scene('student-teacher','classroom',
 'Tu wszystko się zgadza, a odpowiedź wychodzi inna.|Zakryj wynik. Pokaż mi ostatni krok, którego jesteś pewien.',
 'Mogę to narysować zamiast opowiadać?|Narysuj. Potem zaznacz palcem, od czego zaczynasz.');
scene('student-teacher','corridor',
 'Przepraszam, mam pytanie, ale trochę głupie.|No to dobrze, że mnie zatrzymujesz. Słucham.',
 'Już wiem, gdzie był błąd!|Nie zdradzaj wyniku. Powiedz, co cię na niego naprowadziło.');
scene('student-teacher','break',
 'Ćwiczę i za każdym razem robię ten sam błąd.|A gdyby dziś sprawdzić tylko ten jeden krok zamiast całej strony?',
 'Mogę dokończyć później?|Jasne. Zostaw sobie małą strzałkę tam, gdzie przerywasz.');
scene('student-teacher','general',
 'Nie wiem, jak zacząć odpowiedź.|Powiedz mi najpierw po swojemu. Ładne zdanie ułożymy potem.',
 'Mam drugi sposób, ale dłuższy.|Chętnie zobaczę. Czasem dłuższa droga lepiej pokazuje, o co chodzi.');
scene('teachers','outside',
 'Zbieram pomysły na zadanie z mierzenia. Co powiesz na te cienie?|Świetne. Każda para może zmierzyć inny i porównać wyniki.',
 'Jeszcze jedno kółko?|Tak, tylko wolniej. Dopiero teraz nie myślę o stosie kartek.');
scene('teachers','canteen',
 'Przesuniesz dzbanek?|Jasne. Chcesz wody?|Dzięki, mam kubek.',
 'Rysunek na tablicy zadziałał?|Dopiero ten krzywy. Od razu ktoś chciał poprawić.');
scene('teachers','library',
 'Masz jakiś pomysł na pierwsze zdanie do dyktanda?|Mam raczej pomysł na ostatnie. Odwrócimy kolejność?',
 'Ten atlas ciągle otwiera się na tej samej stronie.|Może ma ulubiony kontynent.|Albo ktoś zostawił zakładkę.');
scene('teachers','classroom',
 'Pokazać oba rozwiązania naraz?|Jedno zasłoń. Ciekawi mnie, czy sami wymyślą drugie.',
 'Ten wykres jest za mały.|Na tablicę trafi większy. Ten zostaje na kartkę.');
scene('teachers','corridor',
 'Niebieski pisak znowu pisze na szaro.|Mam zapasowy. Tylko sprawdź, czy nie jest zielony.',
 'Mam chwilę, pokazać ci ten pomysł?|Pokaż. Jeśli potrzebuje więcej niż jednej kartki, łapię też notes.');
scene('teachers','break',
 'Skrócić instrukcję?|Przeczytaj na głos. Tam, gdzie zabraknie ci oddechu, postawimy kropkę.',
 'Wyszło zupełnie inne pytanie niż w planie.|I co?|I chyba lepsze.');
scene('teachers','general',
 'Co zostawić z tego przykładu?|Ten moment, kiedy trzeba wybrać. Rachunki mogą być łatwiejsze.',
 'Spójrz na to z daleka. Nadal widać podpis?|Widać strzałkę. Podpis już nie.');
scene('student-staff','outside',
 'Mogę potrzymać te rękawiczki?|Dzięki. Tylko nie pomyl ich z moją czapką.',
 'Trochę dziś wieje.|No. Ta kartka właśnie próbowała polecieć na wycieczkę.');
scene('student-staff','canteen',
 'Została mi na tacy łyżka.|I dobrze, prawie odjechała razem z kubkiem.',
 'Można się przysiąść?|Można. Uwaga na wodę, szklanka stoi przy samej krawędzi.');
scene('student-staff','library',
 'Czy można przesunąć ten stosik?|Pewnie. Tylko zostaw największą na spodzie.',
 'Trzymam książkę do góry nogami, prawda?|Od chwili, gdy próbujesz czytać tytuł.');
scene('student-staff','classroom',
 'Ołówek mi uciekł pod krzesło.|Widzę go. Nie ruszaj krzesła, już sięgam.',
 'Odłożyć kredę z powrotem do pudełka?|Tak, dzięki. Biała i kolorowa lubią mieć osobne kąty.');
scene('student-staff','corridor',
 'Dzień dobry, to chyba pański notes?|Tak! Bez tej żółtej gumki nawet go nie poznaję.',
 'Pomóc z tym plakatem?|Przytrzymaj na chwilę róg. O, teraz jest prosto.');
scene('student-staff','break',
 'Ładny kubek. To kot?|Według mnie lis. Według wszystkich innych kot.',
 'Czy można zrobić małą przerwę od hałasu?|Jasne. Nie każdą przerwę trzeba przegadać.');
scene('student-staff','general',
 'Szukam właściciela pomarańczowej kredki.|Połóż ją przy rysunku. Może ktoś wróci dokończyć słońce.',
 'Dziękuję!|Nie ma za co. Następnym razem to ty przytrzymasz mi drzwi.');
scene('staff','outside',
 'Herbata czy jeszcze jedno kółko?|Kółko. Herbata jest tak gorąca, że i tak poczeka.',
 'Spadł ci listek na rękaw.|Nie strzepuj. Ma lepszy kolor niż sweter.');
scene('staff','canteen',
 'Podasz mi pustą tacę?|Tę bez kubka?|Właśnie tę, dzięki.',
 'Wolisz chwilę pogadać czy w spokoju wypić herbatę?|Najpierw łyk, potem słucham.');
scene('staff','library',
 'Papierowa zakładka czy zagięty róg?|Zakładka. Rogów jakoś mi szkoda.',
 'Tu jest mój ołówek. Służył za zakładkę.|A książka nie narzekała?');
scene('staff','classroom',
 'Z której strony wyprostować ten plakat?|Z lewej. Teraz trochę za bardzo. O, teraz!',
 'Został jeden pisak bez skuwki.|Mam ją. Wygląda jak pionek do gry.');
scene('staff','corridor',
 'Lubisz ciszę po dzwonku?|Tak. Przez chwilę słychać nawet własne kroki.',
 'Przytrzymasz mi notes na sekundę?|Mam. Co wpisujemy?|Że trzeba kupić… nowy notes.');
scene('staff','break',
 'To twoja herbata czy moja?|Moja jest bez łyżeczki. Zagadka rozwiązana.',
 'Usiądziemy na chwilę?|Właśnie na to czekam.');
scene('staff','general',
 'Jeszcze coś jest do zrobienia.|Zapisz, zanim znowu zapomnisz.|Ale najpierw muszę sobie przypomnieć co.',
 'Masz gumkę recepturkę?|Dwie. Tę krótszą zostaw mi do kartek.');
const soloFresh={
 student:{
  outside:['Jeszcze krok i mój cień dogoni kredową kreskę.','O, trafiła prosto w kółko.'],canteen:['Uff, ani kropli na tacę.','Łyżka, kubek… łyżka już była.'],library:['Ten rozdział ma trzy strony. Zaryzykuję jeszcze jeden.','A więc to tutaj była zakładka.'],classroom:['No jasne. Zgubił mi się minus.','Strzałka w lewo. Teraz rysunek ma sens.'],corridor:['Czyli mam dwie lewe rękawiczki. Ciekawe.','Nie zapomnieć zeszytu. Zwłaszcza że już go trzymam.'],break:['Jedno, dwa… no nie, znowu od początku.','Ta zagadka jednak nie da mi spokoju.'],general:['Gumka jest. Ołówka brak. Klasyka.','Aha. I nagle wszystkie kawałki pasują.']},
 teacher:{
  outside:['Dwa cienie, jedna kreda. Z tego będzie zadanie.','Dobrze czasem popatrzeć trochę dalej niż na kartkę.'],canteen:['O, w końcu herbata, która nie parzy.','Jeszcze tylko odłożę tę tacę.'],library:['Ten akapit zostawię na później. Tu jest lepszy początek.','Przykład na marginesie jest lepszy niż w tekście.'],classroom:['Nie, ten rysunek powinien być większy.','Najpierw pytanie. Odpowiedź na razie zasłonię.'],corridor:['Pisak jest. Skuwka też. To już coś.','Dwie kartki zamiast trzech. Wystarczy.'],break:['Nie muszę teraz niczego poprawiać. Herbata najpierw.','Jedno pytanie mniej, chwila na zastanowienie więcej.'],general:['Ten przykład zostaje. Reszta może poczekać.','Lepiej to narysuję, zanim zapomnę.']},
 'staff-alone':{
  outside:['Chłodno, ale jak przyjemnie po tym całym gwarze.','O, słońce wreszcie wyszło.'],canteen:['Jeszcze ta jedna taca. Już.','Brakowało mi kubka. Jest za dzbankiem.'],library:['Nawet kartki tu głośno szeleszczą.','Znalazła się zakładka.'],classroom:['Ta kartka była do góry nogami. No tak.','Prosto? Prosto.'],corridor:['I znowu długopis za uchem.','Mam obie rękawiczki. Tym razem.'],break:['Najpierw usiądę. Reszta nie ucieknie.','To był długi łyk bardzo zimnej herbaty.'],general:['To mogę już skreślić z listy.','Teraz wszystko się mieści.']}
};
for(const [kind,contexts] of Object.entries(soloFresh))for(const [ctx,rows] of Object.entries(contexts))scene(kind,ctx,...rows);
const legacyChoose=choose,legacyGreeting=greeting;
function chooseDay(opts={},rng=Math.random){
 const ids=opts?.actorIds,kind=normalizeKind(opts?.kind),ctx=normalizeContext(opts?.context);
 if(!Array.isArray(ids)||!ids.length||ids.some(id=>typeof id!=='string'))return legacyChoose(opts,rng);
 // Rotate the actors' starting point while respecting the scene manager's recent
 // list. Retain the fully voiced back catalogue as a secondary rotation.
 const day=fresh.get(kind+':'+ctx)||fresh.get(kind+':general');
 if(!day)return legacyChoose(opts,rng);
 const old=cache.get(kind+':'+ctx)||cache.get(kind+':general')||[];
 const offset=Math.floor(seedUnit(ids.join('|')+':'+ctx)*day.length);
 const finiteRng=()=>{const v=typeof rng==='function'?Number(rng()):0;return Number.isFinite(v)?Math.max(0,Math.min(.999999,v)):0;};
 const omit=excluded(opts.excludeIds), first=day.slice(offset).concat(day.slice(0,offset)).filter(e=>!omit.has(e.id));
 const rest=old.filter(e=>!omit.has(e.id));
 if(first.length&&(!rest.length||finiteRng()<.8))return take(first,finiteRng);
 if(rest.length)return take(rest,finiteRng);
 return legacyChoose(opts,rng);
}

// Each speaking avatar gets its own opener. These are authored for the game,
// keyed by opaque role IDs rather than real names, voices or biography.
const hello=Object.freeze({
 kalina:'Hej! Rozstrzygniesz spór? Robić notatki w kratkę czy w kropki?',
 maks:'Ej, dobry moment. Mam zagadkę na jakieś pół przerwy.',
 lena:'Cześć. Zrobiło mi się miejsce na kartce, narysujesz coś?',
 tamara:'O, jesteś! Chcę sprawdzić, czy ten żart działa też za drugim razem.',
 jan:'Złapiesz chwilę? Wreszcie rozumiem, skąd się wziął ten minus.',
 olo:'Hej! Papier, kamień, nożyce czy najpierw pogadamy?',
 'rozmowa-irys':'Patrz, to zadanie da się ugryźć bez kalkulatora. Spróbujesz?',
 'rozmowa-feliks':'Hej! Jak byś po angielsku zaprosił kogoś do meczu?',
 'rozmowa-nela':'Szukasz czegoś do roboty czy raczej odpoczynku? Obie opcje się liczą.',
 'rozmowa-radosz':'Mam dla ciebie wybór: strzelasz czy wystawiasz idealną piłkę?',
 'rozmowa-melania':'Mam świetne zakończenie książki i nikogo, komu wolno je zdradzić.',
 'pietro-mila':'Właśnie wymyślam tytuł do rysunku. Na razie rysunek wygrywa.',
 'teacher-alfa':'Co dziś budujemy? Możemy zacząć nawet od pomysłu na kartce.',
 'teacher-theta':'Masz zdanie, które dobrze brzmi, ale nie wiadomo dlaczego? Zajrzyjmy do środka.',
 'teacher-iota':'Pokaż, gdzie wynik cię zdziwił. To często najlepsze miejsce na początek.',
 'teacher-kappa':'Co wolisz: przyjrzeć się czemuś z bliska czy naszkicować to z pamięci?',
 'teacher-lambda':'Chcesz coś powiedzieć po angielsku? Najpierw spróbuj po swojemu.',
 'teacher-mu':'Masz minutę? Możemy ułożyć krótką rozmowę po angielsku.',
 'teacher-nu':'Szukasz opowieści, którą się czyta, czy takiej, którą warto sprawdzić w źródłach?',
 'teacher-xi':'Dzień dobry. Masz pytanie, czy po prostu chwilę posiedzimy?',
 'teacher-pi':'Cześć. Bierzesz piłkę czy dziś wolisz odpocząć?',
 'teacher-rho':'Masz jakieś zdanie do przetłumaczenia na niemiecki? Byle nie z podręcznika!',
 'teacher-sigma':'Zróbmy mały eksperyment myślowy. Co już wiemy, a czego tylko się domyślamy?',
 'teacher-tau':'Najpierw obserwacja czy najpierw przypuszczenie? Możesz wybrać.',
 'teacher-upsilon':'Co miał zrobić program, a co zrobił? Opowiedz, nawet bez pokazywania kodu.',
 'apel-uczen-1':'Cześć! Widzisz? Udało mi się narysować koło jednym ruchem.',
 'apel-uczen-2':'Hej. Wiesz, że z kartki można złożyć łódkę? Z żaglem jeszcze walczę.',
 'apel-uczen-3':'Zgadnij, co mam w piórniku. Podpowiedź: to nie jest ołówek.',
 'apel-uczen-4':'Patrz, dwie gumki, obie na końcu ołówka. Wreszcie ich nie zgubię.',
 'canteen-worker':'Dzień dobry! Już podaję. Powiedz tylko, co położyć na tacy.',
 'cleaner-one':'O, dobrze, że jesteś. Przytrzymasz mi na chwilę ten plakat?',
 'cleaner-two':'Dzień dobry. Udało mi się właśnie znaleźć trzecią skuwkę bez pisaka.',
 'student-k':'Co powiesz na to podanie między obrońcami? Sam strzał to była już formalność.',
 'student-bolek':'Próbuję spiąć budżet na klasowy projekt. Brakuje mi pomysłu, nie tabelki.',
 'chess-coach':'Masz ochotę na jedną zagadkę z szachownicy? Bez zegara, bez pośpiechu.',
 'concert-host':'Cześć! Próbujemy krótkiej zapowiedzi. Niech zostanie czas na oklaski.',
 'concert-keys':'Hej. Każdy tu liczy po swojemu, a na końcu i tak trzeba wejść razem.',
 'concert-drums':'Złap ze mną puls. Wystarczą dwa palce o dłoń.',
 'concert-audience-01':'Cześć! Ten reflektor wygląda jak mały księżyc.',
 'concert-audience-02':'Zauważasz, jak wszyscy cichną chwilę przed początkiem?',
 'concert-audience-03':'O, jesteś. Podpowiedz mi, kiedy klaskać.',
 'concert-audience-04':'Tylko poczekaj, aż zobaczysz, ile tu jest kolorów.',
 'concert-audience-05':'Cześć. Ja sobie po prostu popatrzę, taniec zostawię na później.',
 'concert-audience-06':'Trzymasz rytm nogą tak samo jak ja?',
 'concert-audience-07':'Hej! Chodź bliżej, mam obok wolne miejsce.',
 'concert-audience-08':'Cześć. Obstawiam, że zacznie się od ciszy. Założymy się o uśmiech?',
 'concert-audience-09':'Szukasz dobrego widoku? Mnie tu jest w sam raz.',
 'concert-audience-10':'Też patrzysz głównie na perkusję?',
 'concert-audience-11':'Hej. Nogi już mi tańczą, ale dobrze się też po prostu słucha.',
 'concert-audience-12':'Cześć! Na koniec bijemy brawo, nawet jeśli pomylimy moment.'
});
const returns=new Map();
const promptSets=Object.freeze({
 'rozmowa-irys':[
  ['Mam wynik, ale kalkulator mógłby go podać bez żadnego namysłu. Sprawdzimy, skąd się bierze?',
   'Jeszcze jedno bez kalkulatora? Wybierz, gdzie chcesz zacząć.'],
  ['Potęgi i pierwiastki','Podstaw minus trzy do √(a²). W środku masz dziewięć, a z pierwiastka wychodzi trzy, nie minus trzy. Stąd ta wartość bezwzględna.'],
  ['Prędkość średnia','Liczymy całą drogę i cały czas, także na postoju. Jeśli jedziesz dwie godziny wolno i minutę szybko, zwykła średnia obu prędkości cię oszuka.'],
  ['Wskazówka przed konkursem','Zanim zaczniesz liczyć, zgadnij rząd wielkości. Jeśli spodziewasz się dziesięciu, a wychodzi tysiąc, już wiesz, że warto wrócić.']],
 'rozmowa-feliks':[
  ['Ej, mam sposób na angielski: zamiast odpytywania gramy krótką scenkę. Jaką?', 'Dobra, druga runda angielskiego. Zacznijmy od czegoś, co naprawdę chcesz powiedzieć.'],
  ['Jak powiedzieć: mam ochotę zagrać w piłkę?','Powiedz: „I feel like playing football”. A teraz zamień football na coś swojego. Po „feel like” przyda się czasownik z -ing.'],
  ['Jak opowiedzieć o wczorajszym dniu?','Ja zaczynam: „I missed the bus yesterday”. Teraz ty: jedna rzecz, która się wczoraj skończyła. To właśnie miejsce na Past Simple.'],
  ['Jak ćwiczyć mówienie?','Skomentuj po angielsku trzy akcje z meczu. Nie znasz słowa? Omiń je innymi. Dalej grasz, nie stoisz ze słownikiem.']],
 'rozmowa-nela':[
  ['Chcesz coś zacząć czy szukasz wymówki, żeby chwilę nic nie robić? Obie odpowiedzi są w porządku.', 'No to jak dziś: ludzie, ruch czy święty spokój?'],
  ['Koła zainteresowań','Na jednym kole łamie się głowę nad zadaniami, na drugim gada po angielsku. Na które masz dzisiaj więcej ochoty?'],
  ['Aktywna przerwa','Przejdźmy się. Bez mierzenia kroków. Jeśli znajdzie się piłka, zdecydujemy po drodze.'],
  ['Potrzebuję chwili ciszy','Jasne. Nie będę cię zagadywać. Możemy po prostu przez chwilę posiedzieć.']],
 'rozmowa-radosz':[
  ['Chodź, rozrysujemy jedną akcję. Ty ustawiasz piłkę, ja dwóch obrońców.', 'Rewanż na papierze? Tym razem ty wybierasz, od czego zaczniemy.'],
  ['Celny strzał','Popatrz na wolny kawałek bramki, zanim ruszysz. Noga podporowa obok piłki. Moc dołożysz, kiedy już zaczniesz trafiać.'],
  ['Gra zespołowa','Zagrywam do ciebie i od razu robię dwa kroki w bok. Widzisz? Masz komu oddać bez przepychania się środkiem.'],
  ['Rozgrzewka','Najpierw kilka spokojnych kroków i lekki trucht. Pierwszego sprintu nie róbmy prosto z ławki.']],
 'rozmowa-melania':[
  ['Mam zasadę: żadnych spoilerów bez pytania. O czym czytamy?', 'Wracasz po książkę czy po rozmowę o książce?'],
  ['Pan Tadeusz','Zamiast zapamiętywać listę cech Jacka Soplicy, porównaj dwie jego decyzje. Co zmieniło się między pierwszą a drugą?'],
  ['Jak analizować tekst?','Wybierz zdanie, które cię zatrzymało. Kto je mówi? Wyobraź sobie, że mówi to inna postać. Nadal brzmi tak samo?'],
  ['Jak odpocząć z książką?','Nie obiecuj sobie całego rozdziału. Przeczytaj stronę. Jeśli cię wciągnie, następna jakoś przeczyta się sama.']],
 'cleaner-one':[
  ['O, przydałaby mi się trzecia ręka. Przytrzymasz plakat, żebym mogła go wyprostować?', 'Widzisz? Plakat prosto. A przynajmniej prościej niż przed chwilą.'],
  ['W czym mogę pomóc?','Złap za ten suchy róg. Jeszcze odrobinkę w lewo… O, teraz. Dzięki!'],
  ['Miłego dnia!','Tobie też! I dzięki, że udało ci się przejść obok bez zahaczenia o plakat.']],
 'cleaner-two':[
  ['Kolejna skuwka bez pisaka. Jeszcze dwie i otwieram wystawę.', 'Dzień dobry! Mam dziś do pary i pisak, i skuwkę. Postęp.'],
  ['W czym mogę pomóc?','Jeśli zobaczysz pisak bez skuwki, daj znać. Może wreszcie skompletuję parę.'],
  ['Miłego dnia!','Dziękuję! Niech ci piszą wszystkie długopisy.']],
 'student-k':[
  ['Pamiętasz gola po podaniu piętą? Mnie bardziej ciekawi, kto w ogóle zobaczył to podanie.', 'Mam dla ciebie akcję do rozstrzygnięcia: strzał od razu czy jeszcze jedno podanie?'],
  ['Pogadajmy o piłce','Patrz na napastnika, jeszcze zanim dostanie piłkę. Jeśli ruszy o krok wcześniej, obrońca goni już tylko cień.'],
  ['Spróbujmy rozrysować akcję','Ty zaznaczasz podania, ja ruch bez piłki. Jeśli strzałki się przetną, mamy z czego wybierać.'],
  ['Idę na lekcję','Dobra, to rewanż na następnej przerwie.']],
 'student-bolek':[
  ['Wiesz, co najtrudniej zmieścić w budżecie? Dobry pomysł w ostatniej chwili.', 'Mam dwie wersje kosztorysu. Tańsza niekoniecznie wychodzi gorzej.'],
  ['Uważaj na kieszeń!','O, dzięki. Szkic i notatki mam w jednej, a reszta znów żyje własnym życiem.'],
  ['Pogadajmy o finansach','Załóżmy, że mamy dwadzieścia żetonów. Wydamy wszystko na ozdoby czy zostawimy część, gdyby skończył się papier?']]
});
const scripts=new Map(Object.entries(promptSets).map(([id,[open,...cs]])=>[id,Object.freeze(open.map(line=>Object.freeze([Object.freeze({line,choices:Object.freeze(cs.map(([label,reply])=>Object.freeze({label,reply})))})])))]));
function scripted(id,otherwise){
 if(typeof id!=='string')return otherwise;
 const versions=scripts.get(id);if(!versions)return otherwise;
 const k=returns.get(id)||0;returns.set(id,(k+1)%versions.length);return versions[k];
}
function greetDay(kind,context,seed){
 return typeof seed==='string'&&Object.prototype.hasOwnProperty.call(hello,seed)?hello[seed]:legacyGreeting(kind,context,seed);
}
root.SchoolDialogueContent=Object.freeze({choose:chooseDay,greeting:greetDay,scripted,entries:Object.freeze(entries),writtenEntries:Object.freeze(authored)});

})(typeof window==="undefined"?globalThis:window);
