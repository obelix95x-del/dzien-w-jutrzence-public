/* Oryginalny bank pracowni. Bez pobierania danych; każda pozycja zawiera uzasadnienie. */
(function (root) {
"use strict";
/**
 * Pure authored data contract. IDs and answer order are backwards-compatible
 * persistence keys, not display labels.
 * @typedef {[prompt:string, correct:string, distractorA:string, distractorB:string, distractorC:string, explanation:string]} QuestionRow
 * @typedef {[slug:string, title:string, explanation:string, example:string, questions:QuestionRow[]]} LessonRow
 * @typedef {{id:string,prompt:string,choices:string[],answer:number,why:string}} Question
 * @typedef {{id:string,title:string,explanation:string,example:string,questions:Question[]}} Lesson
 * @typedef {{id:string,label:string,icon:string,color:string,summary:string,lessons:Lesson[]}} Subject
 */
/** @type {Subject[]} */
const subjects = [];
/**
 * @param {string} subjectId
 * @param {number} subjectIndex
 * @param {number} lessonIndex
 * @param {LessonRow} row
 * @returns {Lesson}
 */
function buildLesson(subjectId,subjectIndex,lessonIndex,[slug,title,explanation,example,qs]){
 const lessonId=subjectId+'-'+slug;
 if(!/^[a-z0-9-]+$/.test(lessonId)||!title.trim()||!explanation.trim()||!example.trim()||!qs.length){
  throw new Error("Nieprawidłowy temat: "+lessonId);
 }
 const questions=qs.map(([prompt,correct,a,b,c,why],i)=>{
  if([prompt,correct,a,b,c,why].some(v=>typeof v!=="string"||!v.trim()))throw new Error("Pusta treść pytania: "+lessonId);
  const answer=(subjectIndex+2*lessonIndex+3*i)%4, choices=[a,b,c];
  choices.splice(answer,0,correct);
  return {id:lessonId+'-q'+(i+1),prompt,choices,answer,why};
 });
 return {id:lessonId,title,explanation,example,questions};
}
/**
 * @param {string} id
 * @param {string} label
 * @param {string} icon
 * @param {string} color
 * @param {string} summary
 * @param {LessonRow[]} rows
 */
function subject(id,label,icon,color,summary,rows){
 const n=subjects.length;
 if(!/^[a-z0-9-]+$/.test(id)||subjects.some(s=>s.id===id)||!label.trim()||!summary.trim()||!rows.length)throw new Error("Nieprawidłowy przedmiot: "+id);
 subjects.push({id,label,icon,color,summary,lessons:rows.map((row,l)=>buildLesson(id,n,l,row))});
}
subject('math','Matematyka','∑','#365ca8','Otwórz trzy zamki rachunkowe: cenę, wykres i pierwiastek.',[
['cena','Metka, która pamięta dwie zmiany','Przyjmij początkową cenę za 100%. Każdą zmianę pomnóż przez jej mnożnik: obniżka o 15% to ×0,85. Gdy cofasz zmianę, dziel przez mnożnik zamiast dodawać ten sam procent.','Cena biletu spadła ze 100 zł do 80 zł. Żeby znów kosztował 100 zł, trzeba dodać 20 zł od podstawy 80 zł: 20/80 = 25%.',[
['Bluza po rabacie 20% kosztuje 144 zł. Ile kosztowała przed rabatem?','180 zł','172,80 zł','160 zł','115,20 zł','144 zł to 80% ceny. Dzielimy 144 przez 0,8 i dostajemy 180 zł.'],
['Stoper kosztował 160 zł. Najpierw zdrożał o 25%, potem potaniał o 20%. Ile kosztuje teraz?','160 zł','168 zł','152 zł','150 zł','Po podwyżce było 200 zł; 20% z 200 zł to 40 zł, więc cena wraca do 160 zł.'],
['Po obniżce o 25% cena wynosi 90 zł. O ile procent trzeba ją zwiększyć, żeby wrócić do pierwotnej?','33⅓%','25%','30%','75%','Pierwotnie 90/0,75 = 120 zł. Brakujące 30 zł stanowi jedną trzecią obecnych 90 zł.']]],
['prosta','Kiedy czujnik wskazuje zero?','Dla funkcji y = ax + b współczynnik a to zmiana y podzielona przez zmianę x. Znając jeden punkt, wylicz b. Miejsce zerowe spełnia ax + b = 0.','W punktach (2, 9) i (5, 3) nachylenie wynosi (3 − 9)/(5 − 2) = −2. Z 9 = −4 + b mamy b = 13, więc zero jest przy x = 6,5.',[
['Wskazanie liniowe w punkcie x = 120 wynosi 90, a przy x = 150 wynosi 30. O ile zmienia się y przy wzroście x o 1?','−2','2','−0,5','−60','Zmiana y wynosi −60, a x wzrósł o 30. Iloraz −60/30 to −2.'],
['Prosta y = −3x + b przechodzi przez (−4, 9). Ile wynosi b?','−3','21','3','−21','9 = (−3)·(−4) + b = 12 + b, zatem b = −3.'],
['Kod ma wartość 350 przy x = 800 i 50 przy x = 1000. Zmienia się liniowo. Dla jakiego x wyniesie 0?','1033⅓','966⅔','1050','1100','Spadek o 300 wymaga 200 jednostek x. Dalszy spadek o 50 wymaga 200·50/300 = 33⅓; dodajemy do 1000.']]],
['potega','Szyfr bez kalkulatora','Wyłącz pełny kwadrat spod pierwiastka. Najpierw uprość nawias, dopiero potem podnieś go do potęgi. Pierwiastek kwadratowy z kwadratu liczby jest zawsze nieujemny.','√75 − √12 = 5√3 − 2√3 = 3√3. Dopiero teraz podnieś różnicę do kwadratu: (3√3)² = 27.',[
['Oblicz (√72 − √32)².','8','40','4','16','√72 = 6√2, √32 = 4√2. Zatem (2√2)² = 8.'],
['Ile wynosi (3⁷ − 3⁵)/3⁵?','8','9','2','6','Podziel każdy składnik licznika przez 3⁵: 3² − 1 = 8.'],
['Oblicz √((2 − √9)²) + (−2)³.','−7','−9','7','9','2 − √9 = −1, lecz √((−1)²) = 1. Sześcian −2 to −8. Razem −7.']]]
]);
subject('physics','Fizyka','⚡','#137a87','Odczytaj strzałki sił, zmierz moc i przeanalizuj przejazd wózka.',[
['wozek','Hamulec nie odwraca ruchu od razu','Najpierw wybierz dodatni zwrot. Dodaj siły ze znakami, następnie użyj a = Fw/m. Przy stałym przyspieszeniu v = v₀ + at. Ujemne a nie oznacza jeszcze ujemnej prędkości.','Prawo to plus. Dla wózka m = 4 kg, v₀ = +7 m/s, Fw = −8 N mamy a = −2 m/s². Po 2 s: v = 7 − 4 = +3 m/s, nadal w prawo.',[
['Wózek jedzie w lewo. Siły równoważą się przez 2 s. Co dzieje się w tym czasie?','Jedzie w lewo z tą samą prędkością.','Od razu staje.','Stopniowo przyspiesza w lewo.','Zmienia zwrot na prawy.','Siła wypadkowa równa zero oznacza a = 0, czyli brak zmiany prędkości, a nie brak ruchu.'],
['Na wózek o masie 3 kg działają poziomo tylko dwie siły. Jedna to 12 N w prawo. Jakiej drugiej potrzeba, by przyspieszenie wynosiło 2 m/s² w lewo?','18 N w lewo','6 N w lewo','14 N w lewo','18 N w prawo','Wypadkowa musi wynosić 6 N w lewo. Przy plusie w prawo: 12 + F = −6, więc F = −18 N.'],
['Wózek jedzie 8 m/s w lewo. Przez 3 s działa stałe przyspieszenie 2 m/s² w prawo. Podaj końcową prędkość ze zwrotem.','2 m/s w lewo','2 m/s w prawo','6 m/s w prawo','14 m/s w lewo','Prawo jako plus: v = −8 + 2·3 = −2 m/s. Wózek zwalnia, ale jeszcze nie zawrócił.']]],
['prad','Biurko pomiarowe: energia czy moc?','Moc P = U·I mówi, jak szybko urządzenie pobiera energię. Energia E = P·t. Iloczyn kilowatów i godzin daje kWh. W szeregu natężenie jest wspólne, ale napięcie dzieli się między elementy.','Lampka 12 V pobierająca 0,5 A ma moc 6 W. Przez 10 min pobiera 6 W·600 s = 3600 J, czyli 1 Wh.',[
['Moduł zasilany napięciem 9 V pobiera prąd 200 mA. Jaka jest jego moc?','1,8 W','1800 W','45 W','18 W','200 mA = 0,2 A. P = 9·0,2 = 1,8 W.'],
['Grzałka o stałej mocy 800 W działała 15 minut. Ile energii pobrała?','0,20 kWh','12 kWh','0,05 kWh','3,2 kWh','800 W = 0,8 kW; 15 min = 0,25 h. Iloczyn to 0,20 kWh.'],
['Oporniki 3 Ω i 6 Ω są połączone szeregowo z idealnym źródłem 18 V. Jaką moc wydziela opornik 6 Ω?','24 W','36 W','12 W','54 W','I = 18/(3 + 6) = 2 A. Spadek napięcia na 6 Ω to 12 V, a P = 12·2 = 24 W.']]],
['czas','Trasa, postój i meta','Szybkość średnia to cała droga podzielona przez cały czas, także czas postoju. Średnia arytmetyczna dwóch szybkości daje wynik tylko w szczególnych sytuacjach, np. przy równych czasach obu etapów bez postoju.','Dwa odcinki po 2 km, przy 4 i 12 km/h, trwają 30 i 10 min. Całość: 4 km w ⅔ h, zatem 6 km/h, nie 8.',[
['Robot jedzie 3 km z szybkością 9 km/h, a wraca tą samą drogą z szybkością 18 km/h. Nie stoi. Jaka jest szybkość średnia?','12 km/h','13,5 km/h','9 km/h','15 km/h','Czasy to 20 min i 10 min. Droga 6 km w pół godziny oznacza 12 km/h.'],
['Rowerzysta pokonał 9 km w 30 min jazdy, następnie stał 15 min. Jaka była szybkość średnia w ciągu tych 45 minut?','12 km/h','18 km/h','9 km/h','13,5 km/h','45 min = 0,75 h. Przebyta droga to 9 km; 9/0,75 = 12.'],
['Wózek o masie 4 kg rusza z postoju. Wypadkowa 8 N działa przez 3 s, potem stała siła wypadkowa 4 N przeciwnie do ruchu aż do zatrzymania. Ile czasu upływa od startu do zatrzymania?','9 s','6 s','3 s','12 s','Po 3 s przy a = 2 m/s² wózek ma 6 m/s. Potem traci 1 m/s co sekundę. Hamowanie trwa 6 s, więc całość 9 s.']]]
]);
subject('polish','Język polski','Aa','#ac4259','Zostań redaktorem: odróżniaj głos narratora od głosu postaci i wzmacniaj argument.',[
['narrator','Kto patrzy, a kto mówi?','Narrator opowiada o zdarzeniach. Może być uczestnikiem albo obserwatorem. To nie to samo co autor. Rozpoznaj osobę czasowników i sprawdź, do czyich myśli narrator ma dostęp.','„Schowałam list, zanim Franek wszedł do pokoju”. Forma „schowałam” wskazuje narrację pierwszoosobową. Nie dowodzi, że autorka przeżyła tę scenę.',[
['„Stałem przy drzwiach. Nie wiedziałem, czemu się spóźnia”. Co możesz stwierdzić?','Narrator jest uczestnikiem i nie zna przyczyny spóźnienia.','Autor opisuje własny dzień.','Narrator zna wszystkie myśli bohaterów.','Jest to narracja trzecioosobowa.','Pierwsza osoba ujawnia uczestnika, a „nie wiedziałem” wprost wyznacza granicę jego wiedzy.'],
['Które zdanie ujawnia myśl postaci, a nie tylko jej widoczne zachowanie?','Maja bała się, że nie zdąży.','Maja zamknęła zeszyt.','Maja wbiegła po schodach.','Maja zatrzymała się pod salą.','Lęk przed konkretnym skutkiem to stan wewnętrzny; trzy pozostałe działania można zaobserwować.'],
['Jak zmienić „Patrzę na rzekę i czekam” na narrację trzecioosobową bez zmiany czasu?','Patrzy na rzekę i czeka.','Patrzył na rzekę i czekał.','Patrzysz na rzekę i czekasz.','Spojrzy na rzekę i zaczeka.','„Patrzy”, „czeka” mają trzecią osobę liczby pojedynczej i czas teraźniejszy.']]],
['argument','Argument, przykład, wniosek','Teza to stanowisko, argument wyjaśnia, dlaczego warto je przyjąć, a przykład je ilustruje. Dobry wniosek odpowiada na postawiony problem i nie jest mocniejszy niż dostępne dowody.','Teza: warto uprawiać ogród szkolny. Argument: obserwacje roślin pomagają rozumieć ich potrzeby. Przykład: klasa porównała wzrost fasoli przy różnym oświetleniu.',[
['Teza: „Warto pracować w parach”. Które zdanie stanowi uzasadnienie?','Partner może zauważyć błąd, którego sami nie widzimy.','Praca w parach to dobra rzecz.','Pracujmy w parach!','Czy warto pracować w parach?','Pierwsze zdanie podaje mechanizm korzyści; pozostałe powtarzają tezę, apelują lub pytają.'],
['W klasie 8a 15 z 24 osób wypożyczyło książkę w maju. Który wniosek wynika z tej informacji?','W tej klasie ponad połowa wypożyczyła w maju książkę.','Wszystkie klasy czytają coraz więcej.','Każda z tych osób przeczytała całą książkę.','Uczniowie wolą książki od filmów.','15 to więcej niż połowa z 24. Dane mówią o wypożyczeniu, nie o ukończeniu lektury ani gustach.'],
['Który spójnik wprowadza kontrargument do zdania „Zajęcia w terenie są cenne”?','Jednak nie każdą obserwację można wykonać zimą.','Dlatego częściej wychodzimy na dwór.','Na przykład badamy liście.','Ponadto uczymy się współpracy.','„Jednak” sygnalizuje zastrzeżenie ograniczające zakres pochwały.']]]
]);
subject('english','Język angielski','EN','#47789c','Poprowadź szkolną wymianę: dobierz czas i reaguj na sytuację.',[
['reporter','School reporter: wtedy czy do teraz?','Past Simple opisuje zakończony czas, np. yesterday. Present Perfect łączy przeszłość z teraźniejszością: have/has + trzecia forma. Zwróć uwagę, czy mówisz kiedy, czy o dotychczasowym doświadczeniu.','We visited the museum last Friday. / I have never visited this museum. W drugim zdaniu nie ma zakończonego terminu, chodzi o doświadczenie.',[
['Uzupełnij: The team ___ the final yesterday.','won','has won','wins','has win','Yesterday wskazuje zakończony czas. Past Simple od win to won.'],
['Uzupełnij: I ___ this class since September, and I still enjoy it.','have attended','attended yesterday','am attend','will attended','Since wskazuje początek trwającej sytuacji. Present Perfect ma postać have attended.'],
['Wybierz poprawne pytanie o konkretny zakończony mecz.','When did you score the goal?','When did you scored the goal?','When you did score the goal?','When have you score the goal?','Po did używamy podstawowej formy score i stawiamy did przed podmiotem.']]],
['exchange','Gość z wymiany: rozmowa w bibliotece','W prośbie Could you…? po you użyj podstawowej formy. Dopytując o drogę, podaj cel. W pytaniu pośrednim w części po where zostaw szyk zdania oznajmującego.','Where is the library? → Could you tell me where the library is? Pytanie pośrednie ma podmiot „the library” przed czasownikiem „is”.',[
['Poproś o powtórzenie nazwiska w hałaśliwym holu.','Could you say your surname again, please?','Do you like your surname?','How old is your surname?','Where did you go yesterday?','Prośba ma wskazywać konkretną czynność: say … again.'],
['Uzupełnij: Do you know where ___?','the science room is','is the science room','does the science room is','be the science room','Po where w tej części pytania kolejność to podmiot, a potem czasownik.'],
['Bibliotekarka: “The books are due on Friday.” Co masz zrobić?','Oddać książki najpóźniej w piątek.','Koniecznie odebrać książki dopiero w piątek.','Zapłacić za wszystkie książki.','Przedłużyć termin o tydzień.','Due on Friday określa termin zwrotu, nie dzień wypożyczenia ani opłatę.']]]
]);
subject('chemistry','Chemia','⚗','#528434','Na stanowisku laboratoryjnym rozwiązuj bilanse mas i odczytuj zapis reakcji.',[
['roztwor','Bilans roztworu','Stężenie procentowe masowe to masa substancji rozpuszczonej podzielona przez masę całego roztworu, razy 100%. Dodanie wody nie zmienia masy substancji rozpuszczonej.','10 g cukru i 90 g wody dają 100 g roztworu o stężeniu 10%. Po dolaniu 100 g wody jest to 10/200 = 5%.',[
['Ile gramów soli zawiera 250 g roztworu 8%?','20 g','8 g','2 g','31,25 g','0,08·250 g = 20 g. Procent odnosi się do całej masy roztworu.'],
['Do 100 g roztworu cukru 12% dodano 50 g wody. Jakie jest nowe stężenie masowe?','8%','6%','12%','18%','Cukru pozostaje 12 g, masa całości to 150 g. 12/150·100% = 8%.'],
['Z roztworu soli o masie 200 g i stężeniu 10% odparowało 50 g samej wody; sól się nie wytrąciła. Jakie jest stężenie?','13⅓%','7,5%','20%','15%','Masa soli to nadal 20 g, a roztworu 150 g. 20/150·100% = 13⅓%.']]],
['atomy','Detektyw atomów','Indeks dolny w formule dotyczy poprzedzającego symbolu albo nawiasu. Współczynnik przed wzorem mnoży wszystkie atomy. Bilansując równanie, zmieniasz współczynniki, nie wzory substancji.','Zapis 3CO₂ oznacza 3 atomy C i 6 atomów O. Ich stosunek pozostaje taki jak w jednej cząsteczce CO₂.',[
['Ile atomów wodoru przedstawia zapis 3H₂O?','6','2','3','9','Każda z trzech cząsteczek ma dwa atomy wodoru, czyli 3·2 = 6.'],
['Ile atomów tlenu obejmuje zapis 2Ca(OH)₂?','4','2','8','1','W jednej jednostce Ca(OH)₂ są dwie grupy OH, po jednym O każda. W dwóch jednostkach są 4 O.'],
['Uzupełnij współczynnik: 2Mg + O₂ → ___ MgO.','2','1','3','4','Po lewej są dwa atomy Mg i dwa O. Dwie jednostki MgO dają po dwa atomy obu pierwiastków.']]]
]);
subject('biology','Biologia','❧','#52732e','Interpretuj rodowody modelowe i zależności w ekosystemie.',[
['dziedziczenie','Pracownia dziedziczenia','W modelu jednogenowym każda gameta przenosi jeden allel genu. Przy pełnej dominacji do ujawnienia cechy dominującej wystarcza jeden allel dominujący; cecha recesywna ujawnia się u homozygoty recesywnej.','W modelu A oznacza dominujący fiolet kwiatów, a oznacza biel. Krzyżówka Aa × aa daje z jednakowym prawdopodobieństwem Aa albo aa.',[
['Który zestaw alleli może trafić do pojedynczej gamety osobnika Aa?','A albo a','Zawsze para Aa','Tylko A','Aa albo aa','Gameta ma jeden allel tego genu, a nie parę. Oba warianty są możliwe.'],
['W krzyżówce Aa × Aa i pełnej dominacji A jakie jest prawdopodobieństwo cechy recesywnej u pojedynczego potomka?','25%','50%','75%','100%','Układ możliwości to AA, Aa, Aa, aa. Tylko aa ma cechę recesywną.'],
['Dwie rośliny mają tę samą cechę dominującą. Co można powiedzieć o ich genotypach?','Każda może mieć AA albo Aa.','Obie muszą mieć AA.','Obie muszą mieć Aa.','Jedna musi mieć aa.','Przy pełnej dominacji fenotyp nie odróżnia homozygoty dominującej od heterozygoty.']]],
['lakowa','Sieć pokarmowa szkolnej łąki','Strzałka w łańcuchu pokarmowym biegnie od pokarmu do organizmu, który go zjada. Materia krąży w ekosystemie, a energia przepływa i stopniowo rozprasza się m.in. w postaci ciepła.','Trawa → konik polny → żaba. Trawa jest producentem, konik konsumentem I rzędu, a żaba konsumentem II rzędu w tym łańcuchu.',[
['W łańcuchu liść → gąsienica → sikora, co pokazuje druga strzałka?','Część energii pokarmu trafia z gąsienicy do sikory.','Sikora dostarcza gąsienicy energię słoneczną.','Gąsienica jest producentem.','Oba organizmy są konkurentami o liście.','Strzałka wskazuje przepływ od zjadanej gąsienicy do zjadającej ją sikory.'],
['Jaka jest typowa rola grzybów saprotroficznych w ściółce?','Rozkładają martwą materię organiczną.','Wytwarzają pokarm w fotosyntezie.','Wytwarzają światło dla roślin.','Zawsze żywią się wyłącznie żywymi liśćmi.','Saprotrofy pozyskują pokarm z martwej materii i uczestniczą w obiegu pierwiastków.'],
['Dwie populacje ptaków wykorzystują tę samą ograniczoną liczbę dziupli. Jaka zależność może wystąpić?','Konkurencja o miejsca lęgowe.','Pasożytnictwo w każdej dziupli.','Drapieżnictwo jednej populacji na drugiej z definicji.','Brak zależności, bo to inne populacje.','Gdy zasób jest ograniczony i potrzebny obu populacjom, może stać się przedmiotem konkurencji.']]]
]);
subject('geography','Geografia','◎','#327676','Porównuj skalę map i wyciągaj wnioski z danych klimatycznych.',[
['mapa','Mapa wyprawy','Skala 1 : n oznacza, że jedna jednostka długości na mapie odpowiada n takim samym jednostkom w terenie. 1 kilometr to 100 000 centymetrów. Przy zmianie skali nie zmienia się rzeczywista długość drogi.','Na mapie 1 : 50 000 jeden centymetr oznacza 500 m. Ścieżka długości 3,2 cm odpowiada więc 1,6 km w terenie.',[
['Na mapie 1 : 25 000 trasa mierzy 8 cm. Ile ma w terenie?','2 km','20 km','0,2 km','3,2 km','8·25 000 cm = 200 000 cm = 2 km.'],
['Która mapa tego samego obszaru ma większą skalę i pozwala zwykle pokazać więcej szczegółów?','1 : 10 000','1 : 50 000','1 : 100 000','1 : 250 000','Większa skala to większy ułamek: 1/10 000 jest największy z podanych.'],
['Droga ma 6 km. Jak długi będzie jej rysunek w skali 1 : 200 000?','3 cm','12 cm','30 cm','0,3 cm','Jeden centymetr to 2 km. Sześć kilometrów zajmie na mapie 3 cm.']]],
['klimat','Tropik czy klimat umiarkowany?','Roczna amplituda średniej miesięcznej temperatury to różnica między średnią najcieplejszego i najchłodniejszego miesiąca. O klimacie wnioskuj z danych wieloletnich; jeden ulewny dzień opisuje pogodę.','Dla średnich od −3°C w styczniu do 18°C w lipcu amplituda wynosi 21°C, bo 18 − (−3) = 21.',[
['Najcieplejszy miesiąc ma średnio 22°C, a najchłodniejszy −8°C. Roczna amplituda wynosi:','30°C','14°C','−30°C','15°C','22 − (−8) = 30°C. Nie odejmujemy wartości bezwzględnych temperatur.'],
['Który zapis opisuje klimat, a nie pojedynczą sytuację pogodową?','Średnia roczna suma opadów z 30 lat wynosi 620 mm.','Wczoraj po 15:00 padał deszcz.','Dziś rano na boisku był szron.','Jutro prognozuje się burzę.','Wieloletnia statystyka opisuje typowe warunki, a pozostałe informacje dotyczą pojedynczych dni.'],
['Dwa miasta na zbliżonej szerokości i wysokości: nad oceanem amplituda jest mniejsza niż w głębi lądu. Co pomaga to wyjaśnić?','Woda nagrzewa się i stygnie wolniej niż ląd.','Ocean całkowicie zatrzymuje wiatr.','Nad wodą nie ma pór roku.','W głębi lądu promieniowanie słoneczne jest zawsze zerowe.','Duża pojemność cieplna wody łagodzi sezonowe wahania temperatur przy wybrzeżach.']]]
]);
subject('history','Historia','⌛','#9a6636','Czytaj oś czasu i oddziel świadectwo źródła od własnego wniosku.',[
['wiek','Oś czasu niepodległości','Rok 1918 symbolizuje odzyskanie przez Polskę niepodległości; ustalanie granic i budowa instytucji trwały dłużej. Porządek wydarzeń to nie to samo co wyjaśnienie ich przyczyn.','Konstytucja marcowa z 1921 r. była późniejsza od odzyskania niepodległości w 1918 r., a wcześniejsza od konstytucji kwietniowej z 1935 r.',[
['Który ciąg ma porządek od najwcześniejszego wydarzenia?','Odzyskanie niepodległości → konstytucja marcowa → konstytucja kwietniowa','Konstytucja marcowa → odzyskanie niepodległości → konstytucja kwietniowa','Konstytucja kwietniowa → konstytucja marcowa → odzyskanie niepodległości','Odzyskanie niepodległości → konstytucja kwietniowa → konstytucja marcowa','Daty to kolejno 1918, 1921 i 1935.'],
['Co oznacza określenie „II Rzeczpospolita” w odniesieniu do okresu międzywojennego?','Państwo polskie odrodzone po zaborach.','Królestwo Polskie utworzone na kongresie wiedeńskim.','Polską Rzeczpospolitą Ludową.','Unię Polski i Litwy zawartą w XVI w.','II Rzeczpospolita to odrodzone państwo polskie okresu międzywojennego.'],
['Dlaczego należy odróżniać rok 1918 od zakończenia procesu kształtowania granic?','Część granic ustalano jeszcze po odzyskaniu niepodległości.','W 1918 r. wszystkie granice były już ostateczne.','Granice i niepodległość to zawsze ten sam akt.','W 1918 r. żadne państwo europejskie nie miało granic.','Moment odrodzenia państwa nie zakończył wszystkich późniejszych sporów, walk i decyzji dotyczących granic.']]],
['zrodlo','Archiwum: komu i po co?','Najpierw ustal autora, datę, adresata oraz cel źródła. Rozróżnij treść komunikatu i to, czego komunikat sam w sobie nie dowodzi. Jednostkowe świadectwo warto porównać z niezależnym źródłem.','Plakat wzywający do udziału w zbiórce dowodzi, że zachęcano do niej odbiorców. Nie potwierdza samodzielnie sumy, którą zebrano.',[
['Zachował się apel o wpłaty na szkolną bibliotekę z 1932 r. Co potwierdza bezpośrednio?','W 1932 r. zachęcano do wsparcia biblioteki.','Każda rodzina wpłaciła pieniądze.','Biblioteka zebrała zaplanowaną kwotę.','Kupiono dokładnie 32 książki.','Apel dokumentuje samą zachętę, nie jej skutek.'],
['Które źródło najtrafniej pomoże ustalić wynik tej samej zbiórki?','Rozliczenie wpływów sporządzone po zbiórce.','Drugi egzemplarz tego samego apelu.','Późniejszy plakat o innej zbiórce.','Spis książek z innej miejscowości.','Rozliczenie jest bezpośrednio związane z wpłatami; kopia apelu nie dostarcza niezależnych danych o wyniku.'],
['Autor wspomnień opisuje wydarzenie po pięćdziesięciu latach. Jak postąpić?','Zbadać perspektywę autora i porównać relację ze źródłami z epoki.','Odrzucić całość tylko z powodu daty.','Uznać każdy szczegół bez sprawdzania.','Zmienić datę spisania na datę wydarzenia.','Późna relacja ma wartość, lecz upływ czasu może wpływać na szczegóły pamięci.']]]
]);
subject('it','Informatyka','{ }','#536ba0','Uruchom algorytm na papierze i sprawdź formuły arkusza.',[
['petla','Ślad wykonania','Pętla wykonuje kolejne kroki w określonej kolejności. Zapamiętuj wartości zmiennych po każdej iteracji. Przypisanie x ← x + 1 zmienia x, nie jest równaniem do rozwiązania.','Start: s = 1. Dla k = 1, 2, 3 wykonuj s ← s + k. Kolejne wartości s to 2, 4, 7.',[
['Start: s = 0. Dla k = 2, 4, 6 wykonuj s ← s + k. Co zostanie w s?','12','6','3','24','Po dodaniu kolejno 2, 4 i 6 suma zmienia się z 0 na 2, następnie na 6 i wreszcie na 12.'],
['Start: x = 3. Powtórz dokładnie trzy razy x ← x · 2. Jaki jest wynik?','24','18','12','8','W kolejnych obrotach pętli x przyjmuje 6, 12 i 24.'],
['Który zestaw testów rozróżnia warunki „wynik > 50” i „wynik ≥ 50”?','Test zawierający dokładnie 50.','Tylko liczby mniejsze od 40.','Tylko liczby większe od 60.','Wyłącznie 49 i 51.','Wyrażenia różnią się wynikiem logicznym wyłącznie na granicy, czyli przy 50.']]],
['arkusz','Arkusz kalkulacyjny: kopiuj z głową','W formule A1 jest odwołaniem względnym. Znaki dolara blokują kolumnę lub wiersz; $B$1 nie zmieni się przy kopiowaniu. Wynik może zależeć od położenia kopii, choć wzór wygląda podobnie.','Formuła =A2*$B$1 w C2 po skopiowaniu o jeden wiersz niżej staje się =A3*$B$1: zmienia się liczba sztuk, a stawka pozostaje wspólna.',[
['W C3 jest =A3+B3. Co będzie w C4 po skopiowaniu w dół?','=A4+B4','=A3+B3','=B3+C3','=A5+B5','Przesunięcie o jeden wiersz podnosi oba względne numery wierszy o 1.'],
['W komórce H1 wpisano stały przelicznik. Jaki adres nie zmieni się po kopiowaniu w dowolnym kierunku?','$H$1','H1','H$1','$H1','Dwa znaki dolara unieruchamiają zarówno nazwę kolumny, jak i numer wiersza.'],
['W D2 masz =B2*$H$1; B2 = 8, B3 = 12, H1 = 0,25. Co wyświetli kopia formuły w D3?','3','2','12,25','0,25','Wiersz B2 zmienia się na B3, a $H$1 nie. Liczymy 12·0,25 = 3.']]]
]);
subject('pe','Wychowanie fizyczne','↗','#ba6634','Zaplanuj tempo biegu i zauważ wolną przestrzeń na boisku.',[
['tempo','Bieżnia: równe międzyczasy','Tempo w min/km to czas potrzebny na kilometr, a nie liczba kilometrów w godzinę. Przy równym tempie dwa razy krótszy odcinek trwa dwa razy krócej. Porównuj odcinki tej samej długości.','Tempo 5 min/km daje 2 min na 400 m: 300 s · 0,4 = 120 s. Mniejsza liczba min/km oznacza szybszy bieg.',[
['Grupa pokonuje 2 km w 12 min równym tempem. Ile wynosi tempo na kilometr?','6 min/km','12 min/km','24 min/km','2 min/km','Dzielimy 12 minut przez 2 km. Wynik to 6 minut na kilometr.'],
['Przy tempie 6 min/km jaki jest międzyczas na 500 m?','3 min','6 min','2 min','12 min','500 m to pół kilometra, więc czas to połowa 6 minut.'],
['Biegi na tych samych warunkach: Ola pokonała 400 m w 100 s, a Iga 400 m w 96 s. Kto miał większą średnią szybkość?','Iga, bo tę samą drogę pokonała w krótszym czasie.','Ola, bo jej czas jest większy.','Obie, bo dystans był równy.','Nie da się porównać bez liczby kroków.','Przy tej samej drodze krótszy czas oznacza większą średnią szybkość.']]],
['boisko','Czytanie gry zespołowej','Gdy partner ma piłkę, nie zawsze pomagają mu wszyscy biegnący prosto do niej. Poszukaj wolnej linii podania i uprzedź partnera krótkim komunikatem. W grze szkolnej stosuj ustalone zasady i szanuj decyzje sędziego.','Dwóch obrońców zagęściło środek. Przesunięcie się partnera szerzej może otworzyć ukośne podanie bez ryzykownego dryblingu przez tłum.',[
['Partner ma piłkę, a obrońca stoi dokładnie między wami. Który ruch zwykle poprawi linię podania?','Przesunięcie się na bok w wolne miejsce.','Pozostanie dokładnie za obrońcą.','Zasłonięcie partnerowi widoku.','Dołączenie do tłoku bez obserwacji.','Zmiana kąta może otworzyć tor podania, którego obrońca już nie zasłania.'],
['Po podaniu w małej grze chcesz umożliwić odegranie. Co pomoże najbardziej?','Dalszy ruch w dostępną przestrzeń i obserwacja partnera.','Zatrzymanie się za przeciwnikiem.','Odwrócenie się plecami do akcji.','Odejście z boiska.','Odegranie wymaga wolnej linii podania i gotowości do przyjęcia piłki.'],
['Przed grą umówiliście się, że po spornej sytuacji na treningu piłkę rozstrzyga wyznaczony sędzia. Dwie osoby protestują. Co pasuje do ustaleń?','Wysłuchać decyzji i wrócić do gry, a wątpliwość wyjaśnić spokojnie.','Zmienić wynik bez pytania.','Samemu zabrać piłkę i zakończyć zajęcia.','Uznać zawsze zdanie najgłośniejszej osoby.','Wspólne reguły i spokojne wyjaśnienie po akcji pozwalają grać dalej bez eskalacji sporu.']]]
]);
subject('art','Plastyka','◈','#ac586f','Odczytaj perspektywę i zbuduj komunikat za pomocą kontrastu.',[
['perspektywa','Korytarz na kartce','W perspektywie jednozbiegowej poziome linie równoległe biegnące w głąb obrazu zbiegają się w jednym punkcie na linii horyzontu. Linia horyzontu odpowiada wysokości oczu obserwatora.','Rysując korytarz widziany na wprost, poprowadź krawędzie podłogi w głąb ku punktowi zbiegu. Pionowe framugi pozostają pionowe, jeśli patrzysz poziomo.',[
['W widoku korytarza na wprost dokąd na rysunku zmierzają równoległe krawędzie podłogi biegnące w głąb?','Do punktu zbiegu na horyzoncie.','Do dwóch dowolnych punktów poniżej podłogi.','Do najbliższej pionowej framugi.','Zawsze do czterech rogów kartki.','Jednozbiegowy układ przypisuje tej rodzinie prostych jeden punkt na horyzoncie.'],
['Co oznacza linia horyzontu w takim rysunku?','Wysokość oczu obserwatora.','Wysokość sufitu.','Zawsze środek obrazu.','Najdalszy narysowany przedmiot.','Nawet w zamkniętym wnętrzu istnieje umowny horyzont związany z poziomem oczu.'],
['Dwa jednakowe krzesła stoją bliżej i dalej od obserwatora. Jak zwykle pokażesz dalsze krzesło?','Jako mniejsze na obrazie.','Zawsze jako większe.','Jako mniej kanciaste bez zmiany rozmiaru.','Dokładnie tak samo duże bez względu na odległość.','Przedmiot tej samej rzeczywistej wielkości z większej odległości zajmuje mniejszy kąt widzenia.']]],
['plakat','Plakat, który da się odczytać','Hierarchia wizualna kieruje wzrokiem za pomocą wielkości, kontrastu i odstępu. Walor to jasność lub ciemność barwy. Kolor nie powinien być jedynym nośnikiem ważnej informacji.','Na plakacie podaj tytuł największym krojem, a dzień i godzinę jednym krótkim wierszem. Zaznacz sale równocześnie symbolami i nazwami, nie tylko kolorem.',[
['Co najlepiej poprawi czytelność jasnoszarego tekstu na białym tle bez powiększania liter?','Przyciemnienie tekstu dla większego kontrastu walorowego.','Dodanie jaśniejszej obwódki.','Zwiększenie liczby odcieni bieli w tle.','Zmniejszenie odstępu do zera.','Większa różnica jasności między literą a tłem ułatwia ich rozróżnienie.'],
['Na mapie pracownie odróżnia jedynie czerwień i zieleń. Co pomoże osobom, które mylą te barwy?','Dodanie różnych symboli oraz nazw pracowni.','Usunięcie legendy.','Zamiana obu kolorów na podobne szarości bez opisów.','Zmniejszenie oznaczeń.','Drugi sposób kodowania pozwala rozpoznać salę bez bazowania na samej barwie.'],
['Który układ najszybciej pokazuje, co jest tytułem wydarzenia, a co dopiskiem?','Jedno wyraźne hasło, poniżej mniejszy dopisek z odstępem.','Wszystkie słowa jednakowo duże, bez odstępów.','Każda litera innym krojem i na innej wysokości.','Data, tytuł i przypis w przypadkowej kolejności.','Wielkość, położenie i odstęp tworzą hierarchię informacji.']]]
]);
subject('music','Muzyka','♩','#716482','Policz wartości rytmiczne i rozpoznawaj środki wykonawcze bez znajomości konkretnych utworów.',[
['rytm','Takt pod lupą','W metrum 4/4 takt ma łączną wartość czterech ćwierćnut; w 3/4 trzech. Pauza ma określoną wartość czasową tak samo jak nuta. Kropka przy nucie wydłuża ją o połowę jej wartości.','Półnuta z kropką trwa tyle co trzy ćwierćnuty. W takcie 4/4 obok niej zmieści się jeszcze jedna ćwierćnuta lub równoważna pauza.',[
['Który zestaw dokładnie wypełnia takt 3/4?','Półnuta i dwie ósemki.','Półnuta i dwie ćwierćnuty.','Trzy półnuty.','Jedna cała nuta.','Półnuta to dwie ćwierćnuty; dwie ósemki to jedna. Razem trzy.'],
['Ile ósemek odpowiada ćwierćnucie z kropką?','3','2','4','6','Ćwierćnuta odpowiada dwóm ósemkom, kropka dodaje jedną ósemkę.'],
['W takcie 4/4 są już trzy ćwierćnuty. Jakiej długości pauza domknie takt?','Ćwierćnutowa.','Ósemkowa.','Półnutowa.','Całonutowa.','Pozostała wartość jednej ćwierćnuty. Pauza wlicza się do długości taktu.']]],
['brzmienie','Reżyser próby: głośność czy tempo?','Tempo opisuje szybkość przebiegu, dynamika głośność, artykulacja sposób łączenia lub oddzielania dźwięków. Te trzy cechy mogą zmieniać się niezależnie.','Polecenie „graj coraz głośniej, ale nie szybciej” oznacza crescendo przy tym samym tempie. Nie oznacza accelerando.',[
['Wykonawcy mają stopniowo zwiększać głośność, nie zmieniając tempa. Jak brzmi oznaczenie?','Crescendo.','Ritardando.','Accelerando.','Legato.','Crescendo dotyczy narastającej głośności.'],
['Czego dotyczy polecenie „staccato”?','Krótkiego, oddzielonego wykonania dźwięków.','Stałego zwalniania tempa.','Wykonania wyłącznie bardzo głośnego.','Zmiany metrum na 3/4.','Staccato jest oznaczeniem artykulacyjnym, nie wskazuje samo z siebie tempa ani głośności.'],
['Metronom wybija ćwierćnutę = 60. Ile sekund trwa osiem takich uderzeń, licząc pełną wartość każdego?','8 s','4 s','16 s','60 s','60 ćwierćnut na minutę oznacza jedną ćwierćnutę na sekundę. Osiem pełnych wartości trwa 8 s.']]]
]);
subject('civics','Wiedza o społeczeństwie','§','#786047','Podejmij decyzję w samorządzie uczniowskim i sprawdź uzasadnienie informacji.',[
['samorzad','Narada uczniowska','Samorząd uczniowski tworzą wszyscy uczniowie; wybrani przedstawiciele reprezentują ich w ramach ustalonych reguł. Konsultacja zbiera opinie, a głosowanie rozstrzyga według wcześniej przyjętej zasady.','Na spotkaniu wpłynęły trzy pomysły na przerwy. Najpierw zebrano argumenty i koszty, potem przeprowadzono głosowanie, zamiast uznać najgłośniejszą propozycję za zwycięską.',[
['Kto tworzy samorząd uczniowski w szkole?','Wszyscy uczniowie, nie tylko wybrany zarząd.','Tylko przewodniczący.','Wyłącznie wychowawcy.','Tylko osoby z najwyższą średnią.','Wybrane organy są przedstawicielami samorządu; nie zastępują całej społeczności uczniowskiej.'],
['W regulaminie tej gry uchwała wymaga więcej niż połowy z 24 oddanych ważnych głosów. Ile co najmniej głosów „za” potrzeba?','13','12','11','24','Połowa to 12; „więcej niż połowa” wymaga minimum 13.'],
['Zbieracie opinie o przebudowie kącika czytelniczego. Która metoda ogranicza stronniczość?','Zapytać różne klasy tym samym neutralnym pytaniem.','Zapytać tylko autora ulubionego projektu.','Usunąć odpowiedzi sprzeczne z własną opinią.','Napisać „Każdy chce mojego projektu, prawda?”.','Zróżnicowana grupa i neutralna treść zmniejszają ryzyko podsunięcia odpowiedzi.']]],
['komunikat','Pracownia informacji','Fakt można sprawdzić, opinia wyraża ocenę. Przy porównywaniu informacji zapytaj o autora, datę, źródło pierwotne i metodę zebrania danych. Liczba udostępnień nie jest dowodem prawdziwości.','„W ankiecie odpowiedziały 32 osoby” można sprawdzić w zestawieniu. „To najciekawsza ankieta roku” jest oceną, dopóki nie przyjmiesz mierzalnego kryterium.',[
['Które zdanie samo w sobie wyraża opinię?','To najpiękniejszy plakat w całym korytarzu.','Plakat ma szerokość 40 cm.','Plakat wydrukowano na papierze.','Na plakacie podano godzinę 15:00.','Ocena piękna zależy od gustu; pozostałe twierdzenia można bezpośrednio sprawdzić.'],
['W sieci pojawił się stary zrzut o zmianie terminu fikcyjnego turnieju. Co sprawdzisz najpierw?','Aktualny komunikat organizatora z datą i nazwą edycji.','Liczbę serduszek pod zrzutem.','Czy obrazek jest kolorowy.','Czy ktoś użył wielkich liter.','Komunikat źródłowy i oznaczenie edycji pomagają odróżnić aktualną decyzję od starej informacji.'],
['W sondzie klubu szachowego 18 z 20 osób poparło dodatkowy turniej. Który opis jest rzetelny?','Wśród badanych członków klubu 90% poparło pomysł.','90% uczniów całej szkoły poparło pomysł.','Każdy członek klubu poparł pomysł.','Sonda dowodzi, że turniej się odbędzie.','18/20 = 90%, ale badano tylko respondentów w klubie; wynik nie rozstrzyga decyzji szkoły.']]]
]);
/* Kolejna runda: rozszerzenie pracowni. Nie zmieniamy treści ani identyfikatorów wcześniejszych lekcji. */
/**
 * @param {string} id
 * @param {string} slug
 * @param {string} title
 * @param {string} explanation
 * @param {string} example
 * @param {QuestionRow[]} qs
 */
function extend(id,slug,title,explanation,example,qs) {
 const n=subjects.findIndex(s=>s.id===id);
 if(n<0)throw new Error("Nieznany przedmiot: "+id);
 const sub=subjects[n];
 sub.lessons.push(buildLesson(id,n,sub.lessons.length,[slug,title,explanation,example,qs]));
}
extend('math','uklad','Dwie niewiadome, jedna odpowiedź',
'Dobrze wybierz niewiadome i zapisz dwa warunki jako równania. Przy dodawaniu lub odejmowaniu równań eliminuj jedną niewiadomą. Na końcu podstaw wynik do obu warunków i sprawdź, czy odpowiadasz na pytanie.',
'Jeśli x + y = 18 oraz x − y = 6, dodaj równania: 2x = 24, czyli x = 12. Z pierwszego równania y = 6. Obie liczby spełniają również drugi warunek.',[
['Dwie liczby mają sumę 34. Większa jest o 8 większa od mniejszej. Ile wynosi większa liczba?','21','17','13','26','Dodajemy x + y = 34 i x − y = 8. Otrzymujemy 2x = 42, zatem większa liczba to 21.'],
['Na wycieczkę sprzedano łącznie 36 biletów: po 11 zł za normalny i 7 zł za ulgowy. Wpływy wyniosły 300 zł. Ile było biletów normalnych?','12','24','16','30','Gdyby wszystkie były ulgowe, wpływy wyniosłyby 252 zł. Różnica 48 zł dzielona przez dopłatę 4 zł daje 12 normalnych.'],
['Prostokątna plansza ma obwód 66 cm. Dłuższy bok jest o 3 cm dłuższy od dwukrotności krótszego. Jakie jest pole planszy?','230 cm²','220 cm²','260 cm²','132 cm²','Połowa obwodu to 33 cm. Z x + (2x + 3) = 33 otrzymujemy boki 10 cm i 23 cm; pole 230 cm².'],
['W dwóch pudełkach są łącznie 72 żetony. Przeniesiono 25% żetonów z pierwszego do drugiego i wtedy w obu było ich po tyle samo. Ile żetonów było na początku w pierwszym?','48','36','54','24','Po przeniesieniu w pierwszym jest 75% początkowej liczby, czyli 36 żetonów. Zatem 36 ÷ 0,75 = 48. W drugim początkowo było 24.']
]);
extend('physics','cieplo','Zagadka ciepła: od pomiaru do bilansu',
'Ciepło potrzebne do zmiany temperatury obliczysz z Q = mcΔT. Dla wody przyjmij c = 4200 J/(kg·°C). Przy mieszaniu wody bez strat energia oddana przez cieplejszą porcję równa się energii pobranej przez chłodniejszą. W urządzeniu tylko użyteczna część energii elektrycznej trafia do wody.',
'Podgrzanie 1 kg wody o 10°C wymaga 42 000 J. Gdy cała moc 140 W dociera do wody, trwa to 42 000/140 = 300 s, czyli 5 min. We wszystkich obliczeniach pomijamy przemiany fazowe.',[
['Zmieszano 300 g wody o temperaturze 20°C z 200 g wody o temperaturze 70°C. Nie ma strat ciepła. Jaka jest temperatura końcowa?','40°C','45°C','50°C','35°C','Mieszanie równych substancji daje średnią ważoną masami: (300·20 + 200·70)/500 = 40°C.'],
['Ile ciepła trzeba przekazać 0,4 kg wody, aby jej temperatura wzrosła o 15°C? Przyjmij c = 4200 J/(kg·°C).','25,2 kJ','6,3 kJ','252 kJ','1,68 kJ','Q = 0,4·4200·15 = 25 200 J = 25,2 kJ.'],
['Ile czasu podgrzewa się 0,5 kg wody o 10°C przy mocy grzania 70 W i braku strat? Przyjmij c = 4200 J/(kg·°C).','5 min','3 min','30 s','50 min','Woda potrzebuje 0,5·4200·10 = 21 000 J. Dzielimy przez 70 J/s; dostajemy 300 s, które odpowiadają 5 min.'],
['W modelowym stanowisku urządzenie pobiera 5 A przy 24 V przez 3 min 30 s. Tylko 50% energii ogrzewa 0,25 kg wody. O ile wzrasta temperatura? Przyjmij c = 4200 J/(kg·°C).','12°C','24°C','6°C','42°C','P = 24·5 = 120 W; t = 210 s. Do wody trafia 120·210·0,5 = 12 600 J. ΔT = 12 600/(0,25·4200) = 12°C.']
]);
extend('polish','skladnia','Redakcja tekstu: szyk i przecinki',
'Znajdź orzeczenia, aby ustalić części zdania złożonego. Zdanie podrzędne uzupełnia nadrzędne, np. odpowiada na pytanie o powód lub warunek. Oddzielaj je przecinkiem, nawet jeśli zdanie podrzędne stoi przed nadrzędnym.',
'W zdaniu „Gdy ucichł korytarz, rozpoczęliśmy doświadczenie” mamy dwa orzeczenia: ucichł i rozpoczęliśmy. Część rozpoczynająca się od „gdy” odpowiada na pytanie „kiedy?”.',[
['Ile orzeczeń zawiera zdanie „Uczniowie usiedli, a bibliotekarka otworzyła książkę”?','Dwa.','Jedno.','Trzy.','Cztery.','Orzeczenia to „usiedli” oraz „otworzyła”. Pozostałe wyrazy pełnią inne funkcje.'],
['Który zapis jest poprawny pod względem przecinków?','Jeśli rozwiążemy zadanie, pójdziemy dalej.','Jeśli, rozwiążemy zadanie pójdziemy dalej.','Jeśli rozwiążemy, zadanie pójdziemy dalej.','Jeśli rozwiążemy zadanie pójdziemy, dalej.','Przecinek oddziela całe zdanie podrzędne warunkowe od zdania nadrzędnego.'],
['W zdaniu „Zostaliśmy w sali, ponieważ padało” część po przecinku odpowiada na które pytanie?','Dlaczego zostaliśmy?','W jaki sposób padało?','Dokąd poszliśmy?','Która była godzina?','Spójnik „ponieważ” wprowadza zdanie podrzędne przyczynowe wyjaśniające powód pozostania w sali.'],
['Które zdanie ma taki sam sens jak „Kiedy skończymy próbę, oddamy notatki”?','Oddamy notatki po zakończeniu próby.','Oddamy notatki przed próbą.','Oddamy notatki, choć nie skończymy próby.','Zaczniemy próbę po oddaniu notatek.','Część „kiedy skończymy próbę” ustala kolejność: najpierw zakończenie, potem oddanie notatek.']
]);
extend('english','condition','Plan na jutro: first conditional',
'First conditional opisuje możliwy przyszły warunek i jego skutek: If + Present Simple, will + bezokolicznik (bez to). Przecinek rozdziela części, gdy zdanie zaczyna się od if. W przeczeniu po will użyj not.',
'If it rains tomorrow, we will practise indoors. Jeśli jutro spadnie deszcz, będziemy ćwiczyć w środku. W członie po if nie dodajemy will dla tego rodzaju warunku.',[
['Choose: If you ___ early tomorrow, we will start together.','arrive','will arrive','arrived','arriving','Po if w tym warunku używamy Present Simple, z podmiotem you: arrive.'],
['Choose: If the printer works, I ___ the poster before lunch.','will print','printed yesterday','printing','will printed','W skutku używamy will + podstawowej formy print.'],
['Które zdanie oznacza: „Jeśli nie znajdziemy piłki, nie zagramy”?','If we do not find the ball, we will not play.','If we find the ball, we will not play.','If we do not find the ball, we will play.','If we did not find the ball, we played.','Przeczenie warunku to do not find, a przyszłego skutku will not play. Obie części muszą pozostać przeczące.'],
['Ułóż poprawne zdanie o przyszłym warunku: „Zagramy na dworze, jeśli przestanie padać”.','We will play outside if it stops raining.','We will play outside if it will stop raining.','We played outside if it stops raining.','We will play outside if it stop raining.','Po if używamy Present Simple, dla it z końcówką -s: stops. Skutek znajduje się w części z will play.']
]);
extend('chemistry','kwasy-zasady','Wskaźniki: odczyt skali pH',
'Przyjmij szkolną skalę pH roztworów wodnych w temperaturze 25°C: pH poniżej 7 to odczyn kwasowy, pH 7 to obojętny, a powyżej 7 zasadowy. Neutralizacja kwasu zasadą może prowadzić do powstania soli i wody. Sam wzór sumaryczny soli nie mówi jeszcze, jakie pH będzie miał jej roztwór.',
'Papier uniwersalny porównujemy ze skalą dołączoną do zestawu. W modelowym diagramie roztwór o pH 3 klasyfikujemy jako kwasowy, bez wnioskowania o jego dokładnej substancji.',[
['Na wirtualnym pH-metrze uzyskano pH 10. Jaki to odczyn roztworu w temperaturze pokojowej?','Zasadowy.','Kwasowy.','Obojętny.','Nie można ustalić odczynu z pH.','pH 10 przekracza 7, więc roztwór ma odczyn zasadowy w podanych warunkach.'],
['Czysta woda w 25°C ma pH bliskie 7. Jak klasyfikujemy jej odczyn?','Obojętny.','Silnie kwasowy.','Silnie zasadowy.','Jednocześnie silnie kwasowy i silnie zasadowy.','W 25°C pH 7 odpowiada odczynowi obojętnemu, gdy stężenia jonów H₃O⁺ i OH⁻ są równe.'],
['Na tablicy zapisano równanie HCl + NaOH → NaCl + H₂O. Jak nazywa się przedstawiony typ reakcji?','Zobojętnianie (neutralizacja).','Spalanie.','Rozkład jednej substancji na pierwiastki.','Polimeryzacja.','Kwas i zasada reagują, dając sól NaCl i wodę. Jest to modelowy przykład neutralizacji.'],
['Dwa roztwory mają pH 2 i 6. Co na pewno wynika z tych danych w szkolnych warunkach?','Oba są kwasowe, lecz mają różne pH.','Pierwszy jest obojętny, drugi zasadowy.','Mają identyczny odczyn i identyczne pH.','Na pewno zawierają ten sam kwas w takim samym stężeniu.','Obie wartości są niższe niż 7. Z samych wartości pH nie rozpoznasz konkretnej substancji.']
]);
extend('biology','ewolucja','Ewolucja: zmiana populacji',
'Dobór naturalny działa na dziedziczne różnice między osobnikami. Gdy pewna cecha zwiększa sukces rozrodczy w danych warunkach, jej dziedziczne warianty mogą stawać się częstsze przez kolejne pokolenia. Osobnik nie zmienia genów tylko dlatego, że potrzebuje nowej cechy.',
'W modelowej populacji owadów część ma dziedziczną barwę lepiej maskującą na liściach. Jeżeli osobniki tej barwy częściej pozostawiają potomstwo, wraz z pokoleniami udział tej barwy może wzrosnąć.',[
['W modelowej populacji roślin niektóre odziedziczyły większą odporność na suszę i pozostawiły więcej potomstwa podczas suchych lat. Jak może zmienić się populacja?','Wariant odporności może stać się częstszy.','Każda roślina od razu zmieni swoje geny.','Odporność musi zniknąć w następnym pokoleniu.','Wszystkie rośliny będą identyczne już następnego dnia.','Większy sukces rozrodczy nosicieli dziedzicznej cechy może zwiększać częstość wariantu w następnych pokoleniach.'],
['Co jest kluczowe, aby wariant cechy mógł zwiększać swoją częstość dzięki doborowi naturalnemu?','Cecha jest dziedziczna i wpływa na sukces rozrodczy.','Każdy osobnik świadomie wybiera swój genotyp.','Cecha pojawia się wyłącznie po ćwiczeniach.','Populacja nigdy się nie rozmnaża.','Dziedziczenie i różnice w liczbie pozostawionych potomków pozwalają zmieniać udział wariantów.'],
['Dwie odmiany jednego gatunku ptaków żywią się różnymi pokarmami. Po zmianie dostępności pokarmu faworyzowana dawniej odmiana wypada gorzej. Co to pokazuje?','Korzyść z danej cechy zależy od środowiska.','Każda korzystna cecha jest zawsze najlepsza.','Zmiana środowiska zatrzymuje dziedziczenie.','Ptaki przestały należeć do tego samego gatunku w chwili zmiany pokarmu.','Ta sama cecha może być korzystna w jednych warunkach, a mniej korzystna w innych.'],
['Który opis najtrafniej przedstawia zmianę ewolucyjną?','Zmiana częstości dziedzicznych wariantów w populacji przez pokolenia.','Chwilowe przyspieszenie pojedynczego zwierzęcia.','Przyrost mięśni konkretnego osobnika po treningu.','Zmiana położenia jednej rośliny po przesadzeniu.','Ewolucja dotyczy dziedzicznych zmian w populacji w kolejnych pokoleniach, nie pojedynczych krótkotrwałych zmian.']
]);
extend('geography','monsun','Azja: rytm monsunów',
'Monsun jest sezonową zmianą kierunku dominujących wiatrów związaną między innymi z różnym nagrzewaniem lądu i oceanu. Letni monsun w wielu regionach Azji Południowej niesie wilgoć z oceanu w stronę lądu, a zimowy często wieje z lądu i jest suchszy.',
'Modelowa stacja w południowej Azji zarejestrowała 100 mm opadów w porze suchej i 900 mm w porze deszczowej. Aż 90% sumy rocznej przypada więc na porę deszczową, co utrudnia równomierne gospodarowanie wodą.',[
['Który opis pasuje do typowego letniego monsunu w południowej Azji?','Napływ wilgotnego powietrza znad oceanu nad ląd.','Brak jakiegokolwiek ruchu mas powietrza.','Wyłącznie stały wiatr od lądu w stronę oceanu przez cały rok.','Wzrost opadów spowodowany wyłącznie zmianą odległości Ziemi od Słońca.','Latem rozgrzany ląd sprzyja napływowi wilgotnego powietrza znad oceanu i obfitym opadom.'],
['Stacja ma 240 mm opadów od stycznia do maja, 1080 mm od czerwca do września i 120 mm od października do grudnia. Jaki procent rocznych opadów przypada na czerwiec–wrzesień?','75%','60%','80%','90%','Roczna suma to 1440 mm. Iloraz 1080/1440 = 3/4, czyli 75%.'],
['Co jest typową różnicą między monsunem a bryzą nadmorską?','Zmiana kierunku monsunu ma skalę sezonową, bryzy dobową.','Oba zmieniają kierunek wyłącznie co sekundę.','Bryza zawsze wieje na kontynent przez cały rok.','Monsun występuje tylko w zamkniętym budynku.','Różnica czasu nagrzewania lądu i wody może wywoływać cyrkulację zarówno dobową (bryza), jak i sezonową (monsun).'],
['Który problem pojawia się, gdy opady są skoncentrowane w kilku miesiącach roku?','Trzeba gromadzić wodę na okres suchy i ograniczać skutki nadmiaru wody w porze deszczowej.','Każdy miesiąc ma taką samą sumę opadów.','Pora sucha przestaje istnieć.','Rolnictwo staje się całkowicie niezależne od dostępu do wody.','Sezonowość opadów wymaga uwzględnienia okresów niedoboru i nadmiaru wody.']
]);
extend('history','przemiany','Polska po 1989 roku: znaczenie przemian',
'Rok 1989 był przełomem w pokojowym przechodzeniu Polski od systemu komunistycznego do demokracji parlamentarnej. Wybory czerwcowe były częściowo wolne. W późniejszych latach Polska weszła do NATO w 1999 r. oraz do Unii Europejskiej w 2004 r. Te instytucje mają odmienne główne cele.',
'Rozmowy Okrągłego Stołu w 1989 r. poprzedziły wybory czerwcowe. Był to element procesu zmian ustrojowych, a nie moment wstąpienia do NATO ani do Unii Europejskiej.',[
['Co oznacza określenie „częściowo wolne wybory” w odniesieniu do polskich wyborów czerwcowych w 1989 r.?','Zasady wyborów obejmowały ustalony z góry podział części mandatów w Sejmie.','Wszystkie mandaty w Sejmie obsadzono w losowaniu.','Nie przeprowadzono żadnego głosowania.','Wszystkie mandaty we wszystkich izbach obsadzano już wtedy bez ograniczeń w otwartej rywalizacji.','W Sejmie część mandatów została zarezerwowana w porozumieniu; wybory do Senatu były wolne.'],
['Która zmiana najlepiej charakteryzuje przechodzenie od systemu komunistycznego do demokracji parlamentarnej?','Rozwój pluralizmu politycznego i konkurencji wyborczej.','Zniesienie wszelkich wyborów przedstawicieli.','Zakaz istnienia wielu ugrupowań z definicji.','Zastąpienie Sejmu wyłącznie władzą dziedziczną.','Demokratyczny ustrój przedstawicielski wiąże się między innymi z pluralizmem i realną konkurencją wyborczą.'],
['Podstawową funkcją NATO, do którego Polska wstąpiła w 1999 r., jest:','Wspólne bezpieczeństwo i obrona państw sojuszu.','Ustalanie ocen w polskich szkołach.','Prowadzenie wspólnej waluty wszystkich członków.','Organizowanie wyborów do polskiego parlamentu.','NATO to sojusz polityczno-wojskowy związany ze wspólnym bezpieczeństwem i obroną.'],
['Jak odróżnić wstąpienie Polski do NATO od późniejszego wstąpienia do UE?','NATO dotyczy przede wszystkim bezpieczeństwa; UE szerokiej integracji i współpracy państw.','Oba wejścia były wydarzeniem z 1989 r.','UE jest wyłącznie sojuszem obronnym, a NATO wspólnym rynkiem.','W obu organizacjach Polska uczestniczyła na prawach członka już w 1980 r.','Polska została członkiem NATO w 1999 r., a UE w 2004 r.; organizacje odpowiadają za odmienne obszary współpracy.']
]);
extend('it','binarne','Pracownia danych: bity i wartości',
'Bit przyjmuje wartość 0 albo 1. W systemie binarnym kolejne pozycje od prawej reprezentują 1, 2, 4, 8, 16 i dalsze potęgi dwójki. Z n bitów otrzymasz 2ⁿ różnych kombinacji. Jeżeli liczba jest bez znaku, największa wartość to 2ⁿ − 1.',
'Zapis 1011 w systemie dwójkowym to 8 + 0 + 2 + 1 = 11 w dziesiętnym. Zera nie dodają wartości, ale zachowują pozycje kolejnych jedynek.',[
['Jaka jest dziesiętna wartość zapisu binarnego 11010?','26','24','22','18','Pozycje od lewej mają wartości 16, 8, 4, 2, 1. Suma jedynek wynosi 16 + 8 + 2 = 26.'],
['Ile różnych stanów zapisze poprawnie pięć niezależnych bitów?','32','10','25','31','Każdy z pięciu bitów ma dwie możliwości, zatem 2⁵ = 32 stany.'],
['Jaka jest największa nieujemna liczba zapisana na dokładnie sześciu bitach bez znaku?','63','64','32','31','Każdy bit ustawiamy na 1. Suma 32+16+8+4+2+1 = 63, czyli o 1 mniej od liczby wszystkich stanów.'],
['Który zapis binarny jest równy dziesiętnej liczbie 45?','101101','110101','101011','101110','45 = 32 + 8 + 4 + 1. Pozycje 32, 16, 8, 4, 2, 1 tworzą kolejno 1,0,1,1,0,1.']
]);
extend('pe','trening','Plan treningu: technika, intensywność, współpraca',
'Zajęcia ruchowe zaczynaj od spokojnej rozgrzewki, potem ćwicz zadania główne o dostosowanej trudności. Wyjaśniaj partnerowi kryterium poprawnego wykonania zamiast oceniać go ogólnie. Zakończ stopniowym uspokojeniem wysiłku. W szkolnym treningu jakość ruchu liczy się bardziej niż liczba niekontrolowanych powtórzeń.',
'W ćwiczeniu podań para najpierw wykonuje kilka spokojnych prób, następnie zwiększa odległość, gdy przez kilka powtórzeń trafia celnie, i na końcu ocenia technikę oraz porządkuje sprzęt.',[
['Klasa zaczyna dziś ćwiczenie skoków i zwinności. Który początek zajęć jest najbardziej sensowny?','Stopniowa rozgrzewka z ruchami przygotowującymi do zadania.','Od razu najtrudniejsze skoki na pełnej intensywności.','Rywalizacja o liczbę skoków bez poznania ich techniki.','Rozstawienie sprzętu i natychmiastowe rozpoczęcie bez instrukcji.','Rozgrzewka i zapoznanie z ruchem przygotowują do zadań trudniejszych, zamiast wymuszać maksymalny wysiłek od razu.'],
['Partnerowi często nie wychodzą podania. Która informacja zwrotna jest najbardziej użyteczna?','Ustaw się przodem do celu i po następnym podaniu sprawdź kierunek piłki.','Jesteś po prostu beznadziejny.','Bądź najlepszy natychmiast.','Nie próbuj już żadnych podań.','Konkretna wskazówka opisuje możliwą do przećwiczenia zmianę, zamiast oceniać osobę.'],
['Grupa opanowała podania z 3 metrów. Chcesz utrudnić ćwiczenie, zachowując technikę. Co wybierasz?','Zwiększenie odległości o niewielki krok i sprawdzenie celności.','Wprowadzenie wszystkich nowych utrudnień jednocześnie.','Podwojenie liczby błędów jako nowego celu.','Ocenianie tylko szybkości bez względu na technikę.','Mały krok trudności pozwala ocenić wpływ jednego wymagania i zachować poprawne wykonanie.'],
['W treningu obwodowym cztery stanowiska mają po 30 sekund pracy i 15 sekund odpoczynku po każdym stanowisku. Ile trwa pełna runda według tego planu?','3 min','2 min','2 min 45 s','4 min','Każde stanowisko trwa 45 s łącznie z odpoczynkiem. Cztery stanowiska to 180 s, czyli 3 min.']
]);
extend('art','kompozycja','Kompozycja: rytm, równowaga, akcent',
'Kompozycja to układ elementów w obrazie. Rytm plastyczny tworzą powtórzenia kształtów, linii lub barw. Symetria osiowa polega na zgodności odbić względem osi, natomiast kompozycja asymetryczna też może być zrównoważona. Akcent wyróżnia wybrany element.',
'Projektując wzór kafelków, powtarzaj koło i trójkąt naprzemiennie. Umieszczenie jednego odmiennie obróconego motywu może przełamać rytm i stać się akcentem kompozycyjnym.',[
['Na kartce wielokrotnie powtórzono układ koło–kwadrat–koło–kwadrat. Co tworzy taki zabieg?','Rytm kompozycyjny.','Perspektywę zbieżną z definicji.','Zanik wszystkich linii.','Jednolite tło bez motywów.','Powtarzający się układ dwóch kształtów buduje rytm plastyczny.'],
['Który opis przedstawia symetrię osiową?','Lewa i prawa część motywu są odbiciami względem pionowej osi.','Elementy leżą po obu stronach w przypadkowych miejscach.','Motyw tworzą wyłącznie litery bez względu na ich układ.','Wszystkie linie mają różne kolory.','O symetrii osiowej decyduje odwzorowanie punktów na ich odbicia po drugiej stronie jednej osi.'],
['Czy asymetryczna kompozycja może być zrównoważona?','Tak, różne układy i rozmiary elementów mogą równoważyć się wizualnie.','Nie, równowaga oznacza wyłącznie identyczne odbicie lustrzane.','Tak, ale tylko wtedy, gdy żadnego elementu nie widać.','Nie, asymetria z definicji usuwa kompozycję.','Równowagę wizualną można osiągać rozmieszczeniem różniących się elementów, nie tylko przez symetrię.'],
['W szeregu identycznych pionowych prostokątów jeden obrócono ukośnie. Co daje ta zmiana?','Może stworzyć akcent przełamujący rytm.','Usuwa automatycznie wszystkie prostokąty.','Zapewnia symetrię całego obrazu niezależnie od położenia.','Zmienia rysunek w fotografię.','Zmiana kierunku jednego motywu odróżnia go od powtarzających się elementów.']
]);
extend('music','instrumenty','Orkiestra: skąd pochodzi dźwięk?',
'Instrumenty można klasyfikować według sposobu wzbudzania dźwięku: drgająca struna, słup powietrza, membrana lub korpus instrumentu. W orkiestrze wyróżnia się grupy smyczkowe, dęte drewniane, dęte blaszane i perkusyjne. Nazwa grupy nie zawsze odpowiada materiałowi, z którego wykonano instrument.',
'Flet poprzeczny bywa metalowy, ale należy do grupy dętych drewnianych. Dźwięk powstaje w drgającym słupie powietrza wzbudzanym przez strumień kierowany na krawędź otworu.',[
['W której grupie typowo gra wiolonczela w orkiestrze?','Smyczkowej.','Dętej blaszanej.','Perkusyjnej.','Dętej drewnianej.','Wiolonczela należy do grupy instrumentów strunowych smyczkowych; struny można wzbudzać smyczkiem lub szarpać.'],
['Co bezpośrednio drga w typowym bębnie membranowym po uderzeniu?','Napięta membrana.','Wyłącznie struny skrzypiec.','Stroik pojedynczy.','Wyłącznie ustnik trąbki.','Membrana drga i wprawia w ruch otaczające powietrze, wytwarzając dźwięk.'],
['Który instrument należy do instrumentów dętych blaszanych?','Trąbka.','Klarnet.','Obój.','Flet poprzeczny.','Trąbka jest instrumentem dętym blaszanym; klarnet, obój i flet należą do dętych drewnianych.'],
['Który opis dotyczy artykulacji pizzicato w grupie smyczkowej?','Szarpanie struny palcem zamiast prowadzenia smyczka.','Dmuchanie przez ustnik instrumentu smyczkowego.','Uderzanie w membranę bębna.','Powtarzanie taktu bez grania.','Pizzicato oznacza szarpanie strun, co daje inny rodzaj dźwięku niż gra smyczkiem.']
]);
extend('civics','budzet','Wspólna kasa: planowanie i odpowiedzialność',
'Budżet to plan wpływów i wydatków w określonym czasie. Odróżniaj koszty stałe od kosztów zależnych od liczby uczestników. Przejrzysta decyzja grupy uwzględnia dostępne środki, wyjaśnia kryteria wyboru i pozwala pozostałym sprawdzić rachunki.',
'Fikcyjna rada klasowa dysponuje 300 zł. Plan zakłada 100 zł kosztów stałych oraz 8 zł od osoby. Przy 20 uczestnikach wydatek wyniesie 260 zł, a rezerwa 40 zł.',[
['Fikcyjna klasa ma 420 zł. Wspólne materiały kosztują 120 zł, a udział jednej osoby dodatkowo 15 zł. Dla ilu osób wystarczy budżet?','20','28','18','36','Po odjęciu 120 zł zostaje 300 zł. Dzielimy przez 15 zł na uczestnika i otrzymujemy 20 osób.'],
['Plan wydatków wynosi 240 zł przy dostępnych 280 zł. Jaką rezerwę pozostawia ten plan?','40 zł','520 zł','120 zł','240 zł','Rezerwa to pozostałe niewydane środki: 280 − 240 = 40 zł.'],
['Który wydatek w tym modelowym planie jest zależny od liczby osób?','Bilet po 8 zł dla każdego uczestnika.','Jednorazowy koszt wynajęcia sali niezależny od liczby uczestników.','Z góry ustalona stała opłata za przygotowanie plakatu.','Stały zakup jednej tablicy do klasy.','Koszt biletów rośnie o 8 zł przy każdym kolejnym uczestniku; pozostałe koszty opisano jako stałe.'],
['Które działanie pomaga ocenić, czy wspólny plan wydatków wykonano zgodnie z uzgodnieniem?','Porównanie uzgodnionego budżetu z faktycznym zestawieniem wydatków i wyjaśnienie różnic.','Ukrycie wydatków, gdy ktoś pyta o rachunki.','Zmiana planu po fakcie bez informacji dla grupy.','Podanie wyłącznie najtańszego zakupu i pominięcie pozostałych.','Porównanie planu ze stanem faktycznym pozwala wykryć różnice i rozliczać wspólne środki w przejrzysty sposób.']
]);
/* Dodatkowe pracownie — autorski, neutralny materiał do symulacji szkolnej. */
subject('german','Język niemiecki','DE','#586e91','Rozmawiaj o godzinach, planie dnia i szkolnych obowiązkach.',[
['schultag','Mein Schultag – mój dzień w szkole',
'W niemieckim zdaniu oznajmującym odmieniony czasownik zajmuje drugą pozycję. Jeśli na początku podasz czas, podmiot zwykle stoi po czasowniku. Godzinę wprowadza się przez um, a dzień tygodnia przez am. Z czasownikiem modalnym müssen bezokolicznik stoi na końcu zdania.',
'Um sieben Uhr frühstücke ich (O siódmej jem śniadanie). Danach muss ich zur Schule gehen (Potem muszę iść do szkoły). Zauważ szyk: czasownik frühstücke/muss, podmiot ich, a po muss nieodmienione gehen na końcu.',[
['Uzupełnij po niemiecku: Am Montag ___ ich Deutsch.','habe','hat','haben','hast','Ich łączy się z formą habe. Zwrot Am Montag zajmuje pierwszą pozycję, więc habe stoi przed ich.'],
['Które zdanie oznacza: „O ósmej zaczyna się lekcja”?','Um acht Uhr beginnt der Unterricht.','Am acht Uhr beginnt der Unterricht.','Um acht Uhr der Unterricht beginnt.','Um acht Uhr beginnen ich der Unterricht.','Godzinę wprowadza um, a zaczyna się – beginnt. Zwrot czasu jest na pierwszej pozycji, a odmieniony czasownik na drugiej.'],
['Ułóż zdanie „Po szkole muszę odrobić pracę domową”.','Nach der Schule muss ich Hausaufgaben machen.','Nach der Schule ich muss Hausaufgaben machen.','Nach der Schule muss ich mache Hausaufgaben.','Nach der Schule müssen ich Hausaufgaben machen.','Dla ich użyj muss. Po wyrażeniu Nach der Schule odmieniony czasownik stoi na drugiej pozycji, a bezokolicznik machen na końcu.'],
['Kolega pyta: „Wann hast du Sport?” Która odpowiedź podaje dzień i godzinę?','Ich habe am Freitag um zehn Uhr Sport.','Ich mag Fußball sehr.','Die Sporthalle ist neben der Schule.','Sport ist mein Lieblingsfach.','Wann znaczy „kiedy”. Am Freitag um zehn Uhr podaje wymagane informacje: w piątek o dziesiątej.']
]]]);
subject('technology','Technika','⌗','#7d674b','Zaplanuj wirtualny model: od wymiarów i materiału do sprawdzenia projektu.',[
['projekt','Od szkicu do prototypu',
'Dobry projekt określa wymagania, podaje rzeczywiste wymiary, przewiduje odpowiedni materiał i sprawdza model względem wymagań. W skali 1 : n każdy odcinek na rysunku jest n razy krótszy niż odpowiadający mu rzeczywisty wymiar. Wymiar liczbowy na poprawnym rysunku technicznym opisuje rzeczywisty element, a nie długość atramentowej kreski.',
'Model ramki ma szerokość 200 mm. W skali 1 : 4 narysujesz ją na szerokość 50 mm, lecz na linii wymiarowej podasz rzeczywisty wymiar 200 mm. Wszystkie prace w grze są symulacją na ekranie.',[
['W planie w skali 1 : 5 odcinek bez linii wymiarowej zmierzony na rysunku ma 4 cm. Ile ma w rzeczywistym modelu?','20 cm','0,8 cm','9 cm','40 cm','Rysunek jest pięciokrotnie pomniejszony. Rzeczywista długość wynosi 5 · 4 cm = 20 cm.'],
['Na poprawnie zwymiarowanym rysunku elementu w skali 1 : 2 widnieje liczba 120 mm. Jaką długość ma rzeczywisty element?','120 mm','60 mm','240 mm','12 mm','Wymiar liczbowy określa rzeczywisty element niezależnie od skali. Na papierze odcinek mierzyłby 60 mm.'],
['Projekt potrzebuje materiału o masie maksymalnie 40 g oraz sztywności co najmniej 7 pkt. Który materiał spełnia oba wymagania podane w modelowym teście?','Materiał B: 38 g, 8 pkt.','Materiał A: 45 g, 9 pkt.','Materiał C: 25 g, 6 pkt.','Materiał D: 42 g, 7 pkt.','Tylko B ma masę nie większą niż 40 g i sztywność nie mniejszą niż 7 pkt. A i D są za ciężkie, a C za mało sztywny.'],
['Wirtualna półka ma ważyć najwyżej 80 g i udźwignąć w symulacji co najmniej 300 g. Który zbadany prototyp przyjmiesz?','75 g masy, 320 g udźwigu.','60 g masy, 290 g udźwigu.','85 g masy, 320 g udźwigu.','30 g masy, 250 g udźwigu.','Pierwszy spełnia jednocześnie oba progi. Lżejszy projekt nie wystarczy, jeśli jego udźwig jest za niski.']
]]]);
subject('religion','Religia – kultura i tradycje','◉','#84685b','Poznaj wybrane tradycje religijne z poszanowaniem różnych przekonań.',[
['kalendarz','Tradycje: nazwy i znaczenia',
'Święta i ważne okresy różnych tradycji religijnych pełnią funkcje wspólnotowe i mają własne znaczenia historyczne lub duchowe. W szkolnym opisie kultury rozróżniaj fakty dotyczące tradycji od indywidualnych przekonań. Zwyczaje w obrębie jednej religii mogą się różnić między wspólnotami.',
'W tradycji katolickiej Adwent jest okresem przygotowania do Bożego Narodzenia. Można to opisać bez rozstrzygania, w co ktoś osobiście wierzy lub czy uczestniczy w obchodach.',[
['Które święto w tradycji chrześcijańskiej upamiętnia narodziny Jezusa?','Boże Narodzenie.','Wielkanoc.','Zesłanie Ducha Świętego.','Wniebowstąpienie Pańskie.','Boże Narodzenie odnosi się do narodzin Jezusa. Pozostałe święta mają inne znaczenia w tradycji chrześcijańskiej.'],
['Które święto w judaizmie jest związane z ponownym poświęceniem Świątyni w Jerozolimie i tradycją zapalania świateł?','Chanuka.','Pesach.','Rosz ha-Szana.','Jom Kipur.','Chanuka upamiętnia ponowne poświęcenie Świątyni i wiąże się z zapalaniem świateł przez osiem wieczorów.'],
['Ramadan w tradycji muzułmańskiej oznacza:','Miesiąc, w którym post od świtu do zachodu słońca jest ważną praktyką, z przewidzianymi wyjątkami.','Jednodniowe święto narodzin Jezusa.','Jednostkę długości używaną w geometrii.','Zawsze ostatnią godzinę każdego tygodnia.','Ramadan to dziewiąty miesiąc kalendarza muzułmańskiego. Post od świtu do zachodu jest jednym z jego istotnych elementów; istnieją wyjątki od obowiązku postu.'],
['Jak najlepiej opisać w pracy szkolnej spotkanie z osobami o różnych tradycjach religijnych i osobami niewierzącymi?','Wyjaśnić znaczenia zwyczajów bez przypisywania wszystkim osobom takich samych praktyk.','Uznać, że każdy człowiek musi obchodzić wszystkie wymienione święta.','Oceniać wartość osoby wyłącznie na podstawie jej przekonań.','Pominąć różnicę między opisem tradycji a osobistą wiarą.','Opis kulturowy powinien oddzielać informacje o tradycjach od prywatnych przekonań i uwzględniać różnorodność praktyk.']
]]]);
/* Dodatkowe dobrowolne treningi konkursowe na piętrze: bez kalkulatora. */
extend('math','konkurs-potegi','Piętro mistrzów: potęgi, ilorazy i znaki',
'Zanim zaczniesz liczyć wielką potęgę, poszukaj wspólnej podstawy lub wyłącz wspólny czynnik. Upraszczanie pierwiastków pozwala uniknąć przybliżeń. Dla każdej rzeczywistej liczby x zachodzi √(x²) = |x|, a dla niezerowej podstawy x⁰ = 1. Przy ilorazie złożonych wyrażeń licz osobno licznik i mianownik.',
'Oblicz bez kalkulatora: (√28 + √7)(√28 − √7) / 7¹. Użyj wzoru (a + b)(a − b) = a² − b². Licznik wynosi 28 − 7 = 21, mianownik 7, a wynik 3.',[
['Oblicz [(√98 − √18) / √2]².','16','40','4','32','Wyłączamy pełne kwadraty: √98 = 7√2 i √18 = 3√2. Po odjęciu i podzieleniu przez √2 pozostaje 4. Kwadrat to 16.'],
['Oblicz (6⁶ − 6⁵)/(2⁵ · 3⁵) + (−4)⁰.','6','5','7','36','Mianownik 2⁵ · 3⁵ = 6⁵. Po skróceniu otrzymujemy 6 − 1 = 5. Potęga (−4)⁰ = 1, czyli wynik wynosi 6.'],
['Oblicz √((√5 − 4)²) + √45 − 2√5.','4','2√5 − 4','4 + 2√5','4 − √5','Ponieważ √5 < 4, pierwiastek z kwadratu różnicy to 4 − √5. Dalej √45 = 3√5. Wyrazy z √5 się redukują, zostaje 4.'],
['Oblicz [(√75 + √27)(√75 − √27) − (−2)⁵] / [3⁴/3² − (−3)² + 2²].','20','4','40/11','80/13','W liczniku stosujemy różnicę kwadratów: 75 − 27 − (−32) = 80. Mianownik to 9 − 9 + 4 = 4. Wynik wynosi 20.']
]);
extend('physics','konkurs-zwrot','Piętro mistrzów: zatrzymanie i zmiana zwrotu',
'Wybierz jeden dodatni zwrot, np. prawo. Siła wypadkowa i przyspieszenie mają ten sam zwrot: a = Fw/m. Przy stałym przyspieszeniu v = v₀ + at. Jeżeli przyspieszenie jest przeciwne do ruchu i nie znika po zatrzymaniu, ciało zawróci. Gdy liczysz drogę, podziel ruch na etapy o stałym zwrocie; na takim etapie ze stałym przyspieszeniem s = (szybkość początkowa + szybkość końcowa)·t/2.',
'Robot startuje z prędkością 8 m/s w prawo. Stale działa przyspieszenie 2 m/s² w lewo. Zatrzymanie następuje po 4 s; po 5 s robot ma prędkość 2 m/s w lewo. Jego droga to 8·4/2 + 2·1/2 = 17 m, chociaż przemieszczenie wynosi 15 m w prawo.',[
['Wózek o masie 2 kg jedzie 6 m/s w lewo. Stała siła wypadkowa 8 N działa w prawo przez 2 s, również po zatrzymaniu. Jaka jest końcowa prędkość wózka ze zwrotem?','2 m/s w prawo','2 m/s w lewo','8 m/s w prawo','14 m/s w lewo','Przyjmij prawo jako plus. a = 8/2 = 4 m/s², v = −6 + 4·2 = +2 m/s. Wózek zdążył się zatrzymać i zawrócić.'],
['Robot o masie 5 kg zmienił prędkość w 4 s z 6 m/s w prawo na 2 m/s w lewo. Działają tylko dwie stałe siły poziome. Pierwsza to 7 N w prawo. Ile wynosi druga?','17 N w lewo','3 N w lewo','10 N w lewo','17 N w prawo','a = (−2 − 6)/4 = −2 m/s². Wypadkowa Fw = 5·(−2) = −10 N. Skoro 7 + F = −10, to F = −17 N, czyli 17 N w lewo.'],
['Wózek 3 kg ma prędkość 4 m/s w prawo. Przez 3 s działa wypadkowa 6 N w lewo, potem przez kolejne 4 s wypadkowa 3 N w prawo. Ile łącznie czasu w tym 7-sekundowym doświadczeniu wózek porusza się w lewo?','3 s','2 s','4 s','5 s','W pierwszej fazie a = −2 m/s², więc wózek zatrzymuje się po 2 s i jedzie w lewo przez 1 s. W drugiej fazie rusza od −2 m/s z a = +1 m/s². Jedzie w lewo jeszcze 2 s, razem 3 s.'],
['Wózek 4 kg początkowo jedzie 6 m/s w prawo. Przez 5 s działa stała wypadkowa 8 N w lewo, również po zatrzymaniu. Jaką całkowitą DROGĘ przebędzie w tym czasie?','13 m','5 m','9 m','25 m','a = −2 m/s². Zatrzymanie po 3 s, następnie 2 s w lewo, koniec z szybkością 4 m/s. Droga pierwsza (6 + 0)·3/2 = 9 m, druga (0 + 4)·2/2 = 4 m; łącznie 13 m. 5 m jest wartością przemieszczenia, nie drogi.']
]);
// Build immutable, validated indexes once. Stable IDs are the persistence
// contract; the display order is independent of the lookup mechanism.
/** @type {Map<string,Subject>} */
const bySubject=new Map();
/** @type {Map<string,Lesson>} */
const byLesson=new Map();
/** @type {Map<string,Question>} */
const byQuestion=new Map();
for(const subject of subjects){
 if(bySubject.has(subject.id))throw new Error("Powtórzony przedmiot: "+subject.id);
 bySubject.set(subject.id,subject);
 for(const lesson of subject.lessons){
  if(byLesson.has(lesson.id))throw new Error("Powtórzona lekcja: "+lesson.id);
  byLesson.set(lesson.id,lesson);
  for(const question of lesson.questions){
   if(byQuestion.has(question.id) || !Number.isInteger(question.answer) ||
      question.choices.length!==4 || question.answer<0 || question.answer>=question.choices.length ||
      new Set(question.choices).size!==question.choices.length){
    throw new Error("Nieprawidłowe pytanie: "+question.id);
   }
   byQuestion.set(question.id,question);
   Object.freeze(question.choices);Object.freeze(question);
  }
  Object.freeze(lesson.questions);Object.freeze(lesson);
 }
 Object.freeze(subject.lessons);Object.freeze(subject);
}
Object.freeze(subjects);
// Osobna, nieoceniana talia. Zapis gry i liczba pytań w dzienniku nie zależą od tych kart.
// Każda próba dotyczy tej samej umiejętności co lekcja, lecz nie zdradza klucza quizu.
/** @type {[string, string, string, string][]} */
const practiceRows = [
 ['math-cena','Bilet po rabacie 40% kosztuje 54 zł. Ktoś radzi dodać 40% z 54 zł. Czy to cofnie rabat? Podaj pierwotną cenę.','Pomyśl, jaką częścią dawnej ceny jest obecne 54 zł.','Nie. Kwota 54 zł to 60% pierwotnej ceny. 54 : 0,60 = 90 zł. Rabat liczono od 90 zł, a nie od 54 zł.'],
 ['math-prosta','Czujnik pokazuje 17 jednostek przy x = 2 i 29 przy x = 5. Zmiana jest liniowa. Jakie było wskazanie przy x = 0?','O ile zmieniło się wskazanie w trzech krokach? Cofnij się potem o dwa kroki.','Wzrost o 12 w trzech krokach oznacza 4 na krok. Przy x = 0 było 17 − 2·4 = 9. Sprawdzenie: 9 + 5·4 = 29.'],
 ['math-potega','Czy √50 − √18 jest równe √32? Uzasadnij bez kalkulatora.','Zapisz 50 i 18 jako iloczyny pełnego kwadratu i liczby 2.','Nie. √50 = 5√2 i √18 = 3√2, więc różnica wynosi 2√2. Natomiast √32 = 4√2. Nie odejmujemy liczb pod wspólnym pierwiastkiem.'],
 ['math-uklad','Pudełko ma 12 krążków: małe ważą po 2 g, duże po 5 g. Same krążki ważą 39 g. Ile jest dużych?','Najpierw wyobraź sobie, że wszystkie krążki są małe. Ile dodaje każda zamiana na duży?','Dwanaście małych waży 24 g. Brakuje 15 g, a zamiana dodaje 3 g. Jest 5 dużych i 7 małych: 5·5 + 7·2 = 39 g.'],
 ['math-konkurs-potegi','Porównaj (−3)⁴ i −3⁴. Czy oba zapisy oznaczają to samo?','Sprawdź, czy znak minusa jest częścią podstawy potęgi.','Nie. (−3)⁴ = 81, bo mnożysz cztery liczby ujemne. W −3⁴ potęgujesz samą trójkę i dopiero zmieniasz znak: −81.'],
 ['physics-wozek','Wózek jedzie w prawo z prędkością 5 m/s. Przez 2 s ma stałe przyspieszenie 1,5 m/s² w lewo. Czy na końcu już jedzie w lewo?','Przyjmij zwrot w prawo jako dodatni. Znak przyspieszenia nie zawsze jest znakiem prędkości.','Nie. Zmiana prędkości wynosi −1,5·2 = −3 m/s, więc pozostaje +2 m/s, czyli w prawo. Wózek zwolnił.'],
 ['physics-prad','Lampka 12 W działa przez 30 minut, a lampka 6 W przez godzinę. Która pobrała więcej energii?','Porównuj energię w Wh. Zamień pół godziny na część godziny.','Obie tyle samo: 12 W · 0,5 h = 6 Wh oraz 6 W · 1 h = 6 Wh. Większa moc nie oznacza większej energii bez uwzględnienia czasu.'],
 ['physics-czas','W ciągu 12 minut robot przejechał 900 m i zrobił postój. Jaką miał średnią szybkość w tych 12 minutach? Czy musisz znać długość postoju?','Zamień cały podany czas na godziny i całą drogę na kilometry.','0,9 km : 0,2 h = 4,5 km/h. Długość postoju nie jest potrzebna, bo 12 minut to już cały przedział, o który pytamy.'],
 ['physics-cieplo','Do 100 g wody o 10°C dolano 300 g wody o 50°C. Przy braku strat ile wyniesie temperatura końcowa?','Wymieszano tę samą substancję, ale nie w równych ilościach. Zważ temperatury masami.','Temperatura końcowa to (100·10 + 300·50)/400 = 40°C. Jest bliższa 50°C, bo ciepłej wody było trzy razy więcej.'],
 ['physics-konkurs-zwrot','Wózek porusza się po prostej: najpierw 4 m w prawo, następnie 7 m w lewo. Podaj drogę i przemieszczenie od startu.','Zapisz ruch na osi; droga sumuje długości bez znaków.','Droga to 4 + 7 = 11 m. Przemieszczenie to +4 − 7 = −3 m, czyli 3 m w lewo.'],
 ['polish-narrator','„Wsunęłam kartkę do książki. Za drzwiami ktoś się roześmiał”. Czy na tej podstawie wiesz, kto się śmiał? Uzasadnij słowem z tekstu.','Oddziel to, co narratorka słyszy, od tego, czego się domyślasz.','Nie. Narratorka słyszy śmiech, ale słowo „ktoś” nie identyfikuje osoby. Pierwszoosobowa narracja nie daje dostępu do wszystkiego.'],
 ['polish-argument','Teza: „Warto sprawdzać obliczenia drugim sposobem”. Podaj argument, a potem osobny przykład.','Argument odpowiada na „dlaczego?”, przykład pokazuje jedną konkretną sytuację.','Argument: inna metoda może ujawnić przeoczony błąd. Przykład: wynik 72 : 8 = 8 sprawdzam mnożeniem; 8·8 = 64, więc poprawiam iloraz na 9. Inne trafne uzasadnienie też jest dobre.'],
 ['polish-skladnia','Wstaw przecinek w zdaniu „Kiedy lunął deszcz schowaliśmy kredy do pudełka”. Skąd wiesz, gdzie kończy się pierwsza część?','Wskaż obie osobowe formy czasowników.','„Kiedy lunął deszcz, schowaliśmy kredy do pudełka”. Pierwsza część z „lunął” odpowiada na pytanie „kiedy?” do części ze „schowaliśmy”.'],
 ['english-reporter','Podaj poprawną formę czasownika: We ___ (finish) the poster last Friday. Jaki fragment zdania daje wskazówkę?','Czy moment jest zakończony i określony, czy trwa aż do teraz?','We finished the poster last Friday. Określenie last Friday wskazuje zakończony moment w przeszłości, dlatego wybieramy Past Simple.'],
 ['english-exchange','Poproś po angielsku rozmówcę, żeby przeliterował dla Ciebie słowo. Użyj Could you…?','Po you potrzebna jest podstawowa forma czasownika, nie forma z końcówką -ing.','Na przykład: Could you spell that word for me, please? Używasz podstawowej formy spell. Sama uprzejma prośba może brzmieć też nieco inaczej.'],
 ['english-condition','Popraw zdanie o możliwym jutrze: If it will snow, we will stay inside. Wskaż jedną zbędną część i popraw czasownik.','W standardowym first conditional przyszłość po if wyraża czas Present Simple.','If it snows, we will stay inside. Usuwasz will tylko z części po if. Podmiot it wymaga formy snows; w części wynikowej zachowujesz will stay.'],
 ['chemistry-roztwor','W 60 g wody rozpuszczono 15 g cukru. Czy cukier stanowi 25% masy roztworu?','W mianowniku umieść masę całości, nie samej wody.','Nie. Całość waży 75 g, więc udział cukru to 15/75 · 100% = 20%. Liczba 25% powstałaby po podzieleniu przez samą masę wody.'],
 ['chemistry-atomy','Na rysunku są trzy osobne cząsteczki CO₂. Podaj liczbę atomów tlenu oraz łączną liczbę atomów na rysunku.','Mała dwójka dotyczy tylko sąsiadującego symbolu O.','W jednej cząsteczce jest jeden atom węgla i dwa tlenu. W trzech są 3·2 = 6 atomów tlenu i 3·3 = 9 atomów łącznie.'],
 ['chemistry-kwasy-zasady','W temperaturze 25°C wodny roztwór A ma pH 3, a roztwór B pH 6. Czy B jest zasadowy tylko dlatego, że ma większe pH?','Porównaj każdy odczyt z punktem obojętnym, a nie tylko oba wyniki ze sobą.','Nie. Obie wartości są niższe od 7, więc oba roztwory mają odczyn kwasowy. Roztwór B ma pH bliższe obojętnemu.'],
 ['biology-dziedziczenie','Przy jednym genie i pełnej dominacji rodzice rośliny mają genotypy Aa i aa. Jakie genotypy potomstwa przewidujesz w tym modelu?','Wypisz, który allel może przekazać każdy z rodziców.','Pierwszy rodzic przekazuje A lub a z jednakowym prawdopodobieństwem, drugi tylko a. Otrzymujemy Aa lub aa, po 1/2. To prawdopodobieństwa, nie obietnica dokładnie połowy w małej grupie.'],
 ['biology-lakowa','Konik polny zjada trawę, a żaba zjada konika. Jak ustawisz strzałki pokazujące przepływ energii pokarmu?','Zacznij u źródła pokarmu i podążaj do tego, kto go zjada.','Trawa → konik polny → żaba. Grot wskazuje odbiorcę energii zawartej w pokarmie, a nie kierunek, z którego nadchodzi zwierzę.'],
 ['biology-ewolucja','Ubarwienie chrząszczy jest dziedziczne. Na ciemnym podłożu ciemne osobniki częściej pozostawiają potomstwo. Co może się zmienić po wielu pokoleniach?','Opisz zmianę w grupie, nie zmianę barwy pojedynczego chrząszcza.','Udział ciemnych chrząszczy może wzrosnąć. To skutek różnic w liczbie potomstwa, nie tego, że jasny chrząszcz postanowił zmienić kolor.'],
 ['geography-mapa','Na mapie fikcyjnej wyspy w skali 1 : 25 000 zatoka ma szerokość 4 cm. Ile to kilometrów?','Skala najpierw podaje wynik w tej samej jednostce, której używasz na mapie.','4 · 25 000 cm = 100 000 cm = 1 km. Myląc centymetry z metrami, łatwo zawyżyć odległość stukrotnie.'],
 ['geography-klimat','W najcieplejszym miesiącu średnia wynosiła 17°C, a w najchłodniejszym −4°C. Znajdź amplitudę. Czy da się z tych dwóch liczb wyznaczyć średnią całego roku?','Amplituda jest różnicą skrajnych średnich. Do średniej rocznej brakuje innych miesięcy.','Amplituda to 17 − (−4) = 21°C. Średniej całego roku nie ustalisz bez informacji o pozostałych miesiącach.'],
 ['geography-monsun','Na pewnym wybrzeżu Azji Południowej przez całe lato dominują wiatry znad oceanu. Czy jedna bezdeszczowa środa obala taki opis monsunu?','Zwróć uwagę na czas obserwacji i różnicę między wiatrem a samymi opadami.','Nie. Opis dotyczy przeważającego kierunku wiatrów w sezonie, nie gwarancji deszczu codziennie. Jeden dzień nie wystarcza do ustalenia sezonowej prawidłowości.'],
 ['history-wiek','W opisie wystawy lata 1800 i 1801 przypisano temu samemu stuleciu. Sprawdź podpisy i uzasadnij korektę.','Pierwszy wiek to lata od 1 do 100 włącznie; podobnie liczymy następne.','1800 to ostatni rok XVIII wieku, a 1801 to pierwszy rok XIX wieku. Nowe stulecie zaczyna się od roku kończącego się na 01, nie na 00.'],
 ['history-zrodlo','Masz dwa materiały o fikcyjnym kiermaszu: zaproszenie z marca oraz kwietniowy rachunek za wynajęte stoły. Czy któryś dowodzi liczby gości?','Zapytaj, jaką informację faktycznie zapisuje każdy z tych dokumentów.','Nie. Zaproszenie mówi o planie, rachunek o koszcie stołów. Do ustalenia liczby gości lepsze byłoby wiarygodne zestawienie frekwencji.'],
 ['history-przemiany','Na osi czasu są trzy podpisy: wybory czerwcowe w Polsce, wejście do NATO, wejście do UE. Ustaw je w kolejności. Które dwa dzieli pięć lat?','Odróżnij zmiany ustrojowe w kraju od członkostwa w organizacjach międzynarodowych.','Kolejność: 1989 (wybory czerwcowe), 1999 (NATO), 2004 (UE). Między przystąpieniem do NATO i UE upłynęło w przybliżeniu pięć lat.'],
 ['it-petla','Na początku wynik = 1. Dla kolejnych liczb 2, 3 i 4 wykonuj wynik ← wynik · liczba. Wypisz trzy stany wyniku, nie tylko ostatni.','Po pierwszym kroku zapamiętana wartość zastępuje początkową jedynkę.','Po 2: 1·2 = 2. Po 3: 2·3 = 6. Po 4: 6·4 = 24. Strzałka oznacza zapis nowej wartości, nie równanie do rozwiązania.'],
 ['it-arkusz','Formułę =$B3+C$1 kopiujesz o jedną kolumnę w prawo i jeden wiersz w dół. Jak będzie wyglądać kopia?','Rozpatrz kolumnę i wiersz osobno. Znak $ chroni tylko tę część adresu, przed którą stoi.','Kopia to =$B4+D$1. Zablokowana kolumna B i wiersz 1 zostają; względny wiersz 3 przechodzi w 4, a kolumna C w D.'],
 ['it-binarne','Licznik ma cztery bity bez znaku. Czy zapisze wartość 16? Ile jest możliwych różnych stanów?','Wypisz wagi czterech pozycji i nie zapomnij o zerze.','Możliwych jest 2⁴ = 16 różnych stanów: od 0 do 15. Największa wartość to 8 + 4 + 2 + 1 = 15, więc do zapisu 16 potrzeba piątego bitu.'],
 ['pe-tempo','Dwie osoby biegną równym tempem: 5 min/km i 6 min/km. Która dotrze wcześniej po 2 km i o ile?','W tempie podanym w minutach na kilometr mniejsza liczba oznacza krótszy czas.','Czasy wyniosą 10 i 12 minut. Osoba biegnąca w tempie 5 min/km dotrze o 2 minuty wcześniej.'],
 ['pe-boisko','Na treningu bez przeciwnika trzech graczy stoi w jednej linii. Piłka jest przy skrajnym zawodniku. Jak zmienić ustawienie, by zaoferować dwa różne kierunki podania?','Pomyśl o figurze geometrycznej, której boki biegną w różnych kierunkach.','Na przykład środkowa osoba odchodzi w bok. Powstaje trójkąt: od piłki prowadzą teraz dwie różne linie podań. Nie zawsze trzeba podbiegać bliżej piłki.'],
 ['pe-trening','Dwie podpowiedzi po podaniu piłki: „Było źle” oraz „Następnym razem przy podaniu patrz, czy partner jest gotowy”. Która ułatwia kolejną próbę i dlaczego?','Dobra wskazówka opisuje zachowanie, które da się zmienić i zauważyć.','Druga. Wskazuje moment i konkretną rzecz do sprawdzenia. Pierwsza ocenia całą próbę, ale nie mówi, co zrobić inaczej.'],
 ['art-perspektywa','Rysujesz dwa jednakowe pudełka: jedno tuż przed Tobą, drugie dalej. Czy dalsze pudełko powinno mieć na kartce tę samą wielkość?','Rozróżnij wymiar przedmiotu od jego pozornej wielkości z jednego punktu widzenia.','Nie. Przy tym samym ustawieniu dalsze pudełko rysujesz mniejsze. Na kartce zmienia się jego widoczny rozmiar, nie rzeczywiste wymiary.'],
 ['art-plakat','Na plakacie godziny zajęć oznaczono wyłącznie zieloną i czerwoną kropką. Zaproponuj zmianę, dzięki której plakat będzie czytelny także w szarościach.','Czy da się rozróżnić informacje bez nazywania koloru?','Na przykład dodaj obok kropek tekst „rano” i „po południu” oraz różne kształty znaków. Informacja przetrwa nawet bez koloru.'],
 ['art-kompozycja','W rzędzie dwunastu jednakowych czarnych kół jedno zastępujesz trójkątem o tej samej wielkości i barwie. Co zbudowało rytm, a co akcent?','Szukaj najpierw powtarzającej się cechy, potem pojedynczego odstępstwa.','Rytm tworzy powtarzanie kół, a wyróżniający się kształtem trójkąt jest akcentem. Akcent nie wymaga zmiany koloru.'],
 ['music-rytm','Licząc wyłącznie czas trwania, ile pauz ósemkowych zajmuje tyle czasu co jedna pauza półnutowa?','Ile ósemek odpowiada ćwierćnucie, a ile ćwierćnut przypada na półnutę?','Cztery: półnuta trwa tyle co dwie ćwierćnuty, a każda ćwierćnuta tyle co dwie ósemki. Pauza oznacza ciszę o danej długości.'],
 ['music-brzmienie','Metronom ustawiono na 80 uderzeń na minutę. Wykonawcy grają ciszej, lecz wciąż trafiają w te same uderzenia. Co się zmieniło i co nie?','Osobno nazwij głośność i szybkość przebiegu.','Zmieniła się dynamika, bo grają ciszej. Tempo pozostało takie samo, bo uderzenia nadal przypadają 80 razy na minutę.'],
 ['music-instrumenty','Skrzypaczka wydobywa dźwięk, szarpiąc strunę palcem zamiast grać smyczkiem. Czy brak smyczka zmienia skrzypce w instrument perkusyjny?','Oddziel technikę wykonania od tego, co zaczyna drgać.','Nie. Nadal drga struna. Szarpanie to inna technika gry na tych samych skrzypcach, a nie zmiana ich grupy.'],
 ['civics-samorzad','W fikcyjnym głosowaniu obowiązuje reguła „ponad połowa ważnych głosów”. Oddano 18 ważnych głosów, w tym 9 za. Czy wniosek przeszedł?','Zamień słowo „ponad” na znak nierówności i sprawdź przypadek graniczny.','Nie. Dziewięć to dokładnie połowa z 18, nie więcej niż połowa. Przy tej regule potrzeba co najmniej 10 głosów za.'],
 ['civics-komunikat','Klub przygotował 50 ulotek. Autor posta pisze: „Na spotkaniu było 50 osób”. Czy pierwsza liczba wystarcza jako uzasadnienie drugiej?','Nazwij, co zliczono: przedmioty czy uczestników?','Nie. Wiemy tylko, ile przygotowano ulotek. Jedna osoba mogła wziąć kilka, a część mogła zostać. Liczbę uczestników należałoby sprawdzić oddzielnie.'],
 ['civics-budzet','Fikcyjny klub ma 150 zł. Wypożyczenie stolika kosztuje 30 zł, materiał na jedną zakładkę 8 zł. Ile zakładek można wykonać?','Najpierw odłóż kwotę, która nie zależy od liczby zakładek.','Po odłożeniu 30 zł zostaje 120 zł; 120 : 8 = 15 zakładek. Sprawdzenie całego kosztu: 30 + 15·8 = 150 zł.'],
 ['german-schultag','Z rozsypanki „wir / lernen / am Dienstag / Deutsch” ułóż zdanie zaczynające się od Am Dienstag. Dlaczego następne słowo nie jest podmiotem?','W zdaniu oznajmującym licz części zdania, nie osobne słowa.','Am Dienstag lernen wir Deutsch. Wyrażenie Am Dienstag zajmuje pierwszą pozycję jako całość, a odmieniony czasownik lernen drugą.'],
 ['technology-projekt','Na rysunku w skali 1 : 4 półka ma narysowaną długość 8 cm. Jaką rzeczywistą długość należy podać przy linii wymiarowej w milimetrach?','Najpierw odtwórz wymiar przedmiotu, a dopiero potem zamień jednostkę.','Rzeczywista długość to 4·8 cm = 32 cm = 320 mm. Wymiar opisuje przedmiot, nie kreskę mierzoną na kartce.'],
 ['religion-kalendarz','W opisie wystawy pojawia się zdanie „Wszystkie rodziny obchodzą to święto tak samo”. Jak przeredagujesz je, by nie przypisywać tej samej praktyki każdej osobie?','Rozdziel opis znanego zwyczaju od twierdzenia o wszystkich osobach.','Przykład: „W tej tradycji spotyka się taki zwyczaj, ale sposób obchodzenia święta może się różnić między rodzinami”. To opis zjawiska, nie ocena czyichś przekonań.']
];
/** @type {Map<string,Readonly<LessonPractice>>} */
const practiceCards=new Map();
for(const [id,prompt,hint,solution] of practiceRows){
 if(!byLesson.has(id)||practiceCards.has(id)||[prompt,hint,solution].some(text=>!text.trim()))throw new Error('Nieprawidłowa karta treningu: '+id);
 practiceCards.set(id,Object.freeze({prompt,hint,solution}));
}
if(practiceCards.size!==byLesson.size)throw new Error('Niepełny katalog treningu');


/** @param {string} lessonId */
function getPractice(lessonId) { return practiceCards.get(lessonId) || null; }

// Used in both the online page and the file:// offline bundle. No globals, storage,
// current-player information, keyboard shortcuts or scoring are needed for practice.
/** @param {HTMLElement|null} host @param {string} lessonId */
function mountPractice(host,lessonId) {
 const card=getPractice(lessonId);
 if (!host?.ownerDocument || !card) return null;
 const doc=host.ownerDocument;
 /** @param {string} name @param {string} [text] */
 const node=(name,text)=>{const el=doc.createElement(name);if(text!==undefined)el.textContent=text;return el;};
 /** @param {string} summary @param {string} text */
 const disclosure=(summary,text)=>{
   const el=node('details');el.className='teacher-help-card';
   el.append(node('summary',summary),node('p',text));return el;
 };
 const panel=node('details');panel.className='teacher-help-card';
 panel.append(node('summary','Spróbuj bez oceny'),node('p',card.prompt),
    node('p','Najpierw odpowiedz w myślach lub na kartce. Potem porównaj swój tok rozumowania.'),
    disclosure('Mała podpowiedź',card.hint),disclosure('Porównaj rozwiązanie',card.solution));
 host.replaceChildren(panel);return panel;
}
root.SchoolLessons = Object.freeze({
 subjects,getPractice,mountPractice,
 /** @param {string} id */
 getSubject: id=>bySubject.get(id)||null,
 /** @param {string} id */
 getById: id=>byLesson.get(id)||null,
 /** @param {string} id */
 getQuestion: id=>byQuestion.get(id)||null,
 /** @param {string} subjectId */
 get(subjectId,lessonIndex=0) {
  return Number.isInteger(lessonIndex)&&lessonIndex>=0
    ? bySubject.get(subjectId)?.lessons[lessonIndex]||null : null;
 }
});
})(window);
