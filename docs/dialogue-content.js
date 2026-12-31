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
root.SchoolDialogueContent=Object.freeze({choose,greeting,entries:Object.freeze(entries)});
})(typeof window==="undefined"?globalThis:window);
