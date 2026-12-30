/*
 * Lokalny bank pomocy dydaktycznej, nie wypowiedzi rzeczywistych nauczycieli.
 * Dopasowanie wyszukuje wyłącznie zapisane odpowiedzi; nie generuje faktów.
 */
(function(root){
"use strict";
/** @typedef {[prompt:string,answer:string,aliases:string[]]} HelpRow */
/** @typedef {{entry:HelpRow,aliases:string[][]}} CompiledHelpRow */
/** @typedef {{prompts:Map<string,HelpRow|null>,tasks:Map<string,HelpRow|null>,fingerprints:Set<string>,general:CompiledHelpRow[]}} HelpIndex */
/** @type {Record<string,HelpRow[]>} */
const rows={
 math:[
  ["Jak uprościć pierwiastki i potęgi bez kalkulatora?",
   "Najpierw wyłącz pełne kwadraty spod pierwiastka. Na przykład √72 − √8 = 6√2 − 2√2 = 4√2. Dopiero potem podnoś nawias do kwadratu: (4√2)² = 32. Pamiętaj, że √(x²) = |x|, a każda niezerowa podstawa podniesiona do potęgi zero daje 1.",
   ["pierwiast","potęg","wykładnik","wartość bezwzględna","kwadrat różnicy"]],
  ["Jak znaleźć miejsce zerowe funkcji liniowej?",
   "Jeśli znasz dwa punkty, oblicz a = (y₂ − y₁)/(x₂ − x₁), o ile x₂ ≠ x₁. Następnie b = y₁ − ax₁. Dla a ≠ 0 miejsce zerowe to x₀ = −b/a. Przykład: y = −2x + 14 daje x₀ = 7. Sprawdź, czy po podstawieniu 7 wynik y jest naprawdę zerem.",
   ["funkcj","miejsce zerow","miejsca zerow","nachyleni","współczynnik kierunkow","prosta","wykres"]],
  ["Jak cofnąć podwyżkę lub obniżkę procentową?",
   "Procent licz od podstawy właściwej dla danego etapu. Po rabacie 20% cena stanowi 80% poprzedniej. Jeśli teraz kosztuje 120 zł, to wcześniej 120/0,8 = 150 zł. Powrót do 150 zł oznacza podwyżkę 30/120 = 25%, a nie 20%.",
   ["procent","rabat","podwyż","obniż","cena","cenę","ceny"]]
 ],
 physics:[
  ["Jak rozpoznać zwrot ruchu po hamowaniu?",
   "Przyjmij prawo jako plus. Oblicz siłę wypadkową ze znakami, następnie a = Fw/m oraz v = v₀ + at. Jeśli v₀ = +8 m/s i a = −3 m/s² przez 2 s, v = +2 m/s, więc ruch nadal jest w prawo. Po 4 s przy tym samym przyspieszeniu v = −4 m/s, czyli wózek zawrócił. Przyspieszenie w lewo samo w sobie nie oznacza prędkości w lewo. Do tego obliczenia nie potrzeba energii kinetycznej Eₖ = mv²/2.",
   ["dynamik","hamowa","hamuj","zawrac","zawróc","zwrot","przyspieszeni","siła","siły","siłę","niuton","wypadkow","kierunek ruchu","energ kinetycz"]],
  ["Jak liczyć średnią szybkość, gdy jest kilka etapów?",
   "Podziel całą drogę przez cały czas, razem z postojami. Jeśli pokonasz 4 km z szybkością 8 km/h, wrócisz 4 km z szybkością 16 km/h i nie staniesz, czasy to 30 i 15 min. Średnia szybkość wynosi 8/(3/4) = 10⅔ km/h. Nie licz średniej arytmetycznej 12 km/h, bo odcinki mają równe drogi, ale różne czasy.",
   ["średni szybko","szybko średni","średni prędko","prędko średni","postoj","postój","kinematyk","droga i czas"]],
  ["Czym różnią się moc, energia i natężenie prądu?",
   "Moc elektryczna P = U·I mówi, jak szybko pobierana jest energia. Przy 12 V i 0,5 A moc wynosi 6 W. Przez 5 minut urządzenie pobiera E = 6·300 = 1800 J. Jeżeli pytanie dotyczy ogrzewania wody, użyteczna energia cieplna spełnia Q = mcΔT, gdzie dla wody c ≈ 4200 J/(kg·°C). Uwzględnij ewentualne straty energii.",
   ["moc","mocy","wat","prąd","prądu","napięci","natężeni","elektry","obwod","obwód","ciepło","ciepła","energ elektrycz","energ ciepln","kwh","grzałk"]]
 ],
 polish:[
  ["Jak podać rodzaj i gatunek literacki Pana Tadeusza?",
   "Rodzaj to epika, a gatunek określamy jako epopeję narodową (epos). Utwór jest wierszowany, ale to nie czyni go liryką: ma narratora, bohaterów, fabułę i liczne zdarzenia. Adama Mickiewicza jako autora odróżniaj od głosu narratora.",
   ["pan tadeusz","pana tadeusz","mickiewicz","epopej","epik","gatunek literacki","rodzaj literacki"]],
  ["Jak odróżnić tezę, argument i przykład?",
   "Teza mówi, jakie stanowisko zajmujesz. Argument odpowiada na pytanie, dlaczego to stanowisko jest zasadne. Przykład ilustruje argument konkretną sytuacją z tekstu lub życia. Nie zastępuj argumentu samym powtórzeniem tezy; po przykładzie wyjaśnij, jak go z nią łączysz.",
   ["tez","teza","argument","rozprawk","wniosek","wnioski"]],
  ["Jak rozpoznać zdanie złożone i miejsce przecinka?",
   "W szkolnej analizie najpierw znajdź orzeczenia. W zdaniu „Kiedy ucichł korytarz, rozpoczęliśmy pracę” orzeczenia to ucichł i rozpoczęliśmy. Część rozpoczynająca się od „kiedy” jest podrzędna; przecinek oddziela ją od części nadrzędnej.",
   ["przecink","przecinek","składni","zdanie złożon","zdania złożon","orzeczeni","podrzędn"]]
 ],
 english:[
  ["Kiedy używać Past Simple, a kiedy Present Perfect?",
   "Past Simple opisuje przeszłość w zakończonym czasie: I visited London last year. Present Perfect łączy przeszłość z teraźniejszością: I have visited London twice. Gdy doświadczenie nadal trwa, użyj np. I have lived here since 2020. Po have/has stosuj trzecią formę czasownika.",
   ["past simple","present perfect","presentperfect","czas przeszł","have has","since","for"]],
  ["Jak budować first conditional w angielskim?",
   "Dla możliwego warunku w przyszłości użyj If + Present Simple, a w skutku will + podstawowa forma czasownika. Przykład: If it rains, we will stay inside. Po if w typowym pierwszym trybie warunkowym nie wstawiaj will.",
   ["conditional","warunkow","if","first conditional","warunek"]],
  ["Jak uprzejmie poprosić po angielsku o wskazanie drogi?",
   "Powiedz: Excuse me, could you tell me where the library is? W pytaniu pośrednim po where podmiot the library stoi przed is. Aby poprosić o powtórzenie, użyj: Could you say that again, please?",
   ["wskazanie drogi","jak zapytać o drogę","bibliotek","pytanie pośredni","could you","where","uprzejm"]]
 ],
 chemistry:[
  ["Jak obliczać stężenie procentowe roztworu?",
   "Masa substancji rozpuszczonej podzielona przez masę całego roztworu razy 100% daje stężenie masowe. Jeżeli 150 g roztworu zawiera 15 g soli, stężenie wynosi 10%. Po dolaniu 150 g samej wody masa soli nie zmienia się, więc 15/300·100% = 5%.",
   ["stężeni","roztwór","roztwor","roztworu","rozcieńcz","procent","sól"]],
  ["Jak bilansować równanie reakcji chemicznej?",
   "Policz atomy każdego pierwiastka osobno po obu stronach strzałki. Zmieniaj wyłącznie współczynniki przed wzorami, nie indeksy dolne. W zapisie 4Al + 3O₂ → 2Al₂O₃ po obu stronach są 4 atomy Al i 6 atomów O.",
   ["bilans","równanie","równania","reakcj","atom","współczynnik"]],
  ["Co mówi pH i na czym polega neutralizacja?",
   "W szkolnym modelu roztworów wodnych w 25°C pH niższe od 7 oznacza odczyn kwasowy, równe 7 obojętny, a wyższe od 7 zasadowy. Neutralizacja kwasu zasadą może prowadzić do soli i wody, np. HCl + NaOH → NaCl + H₂O. To zapis reakcji na papierze, nie polecenie wykonania doświadczenia.",
   ["ph","kwas","zasad","neutraliz","odczyn","zobojętni"]]
 ],
 biology:[
  ["Czym różnią się genotyp i fenotyp?",
   "Genotyp to zestaw wariantów genów w rozważanym modelu, a fenotyp to obserwowalne cechy zależne od genotypu i środowiska. Przy pełnej dominacji A zarówno AA, jak i Aa mogą dać cechę dominującą. Z samego fenotypu nie zawsze poznasz genotyp.",
   ["genotyp","fenotyp","dziedzicz","allel","gen","geny","krzyżówk"]],
  ["Jak czytać strzałki w łańcuchu pokarmowym?",
   "Strzałka biegnie od pokarmu do organizmu, który go zjada, np. trawa → konik polny → żaba. Trawa jest producentem, konik konsumentem I rzędu, a żaba konsumentem II rzędu w tym łańcuchu. Materia krąży, a energia przepływa i stopniowo rozprasza się.",
   ["łańcuch","pokarmow","producent","konsument","ekosystem","troficzn"]],
  ["Jak działa dobór naturalny?",
   "Jeśli dziedziczna cecha zwiększa sukces rozrodczy w danych warunkach, jej wariant może stawać się częstszy przez pokolenia. Zmienia się populacja, nie geny pojedynczego osobnika na życzenie. Cecha korzystna w jednym środowisku nie musi pomagać w innym.",
   ["dobór","doboru","naturaln","ewolucj","adaptacj","przystosowan"]]
 ],
 geography:[
  ["Jak przeliczyć odległość w skali mapy?",
   "Skala 1 : 50 000 oznacza, że 1 cm na mapie to 50 000 cm w terenie, czyli 500 m. Przy 7 cm na mapie otrzymasz 3500 m = 3,5 km. Najpierw przelicz jednostki, dopiero potem działaj na wyniku.",
   ["skala","skali","mapa","mapie","odległość"]],
  ["Jak odczytać amplitudę temperatury i rozróżnić pogodę od klimatu?",
   "Roczna amplituda średnich miesięcznych temperatur to różnica najwyższej i najniższej średniej miesięcznej. Przy 21°C i −9°C wynosi 30°C. Pogoda opisuje stan atmosfery w określonym czasie, a klimat typowy przebieg i zmienność warunków w wieloletnim okresie.",
   ["amplitud","temperatur","klimat","pogod"]],
  ["Dlaczego w Azji Południowej wieje monsun?",
   "Ląd i ocean różnią się tempem nagrzewania, więc sezonowo zmienia się układ ciśnień i cyrkulacji. Latem w wielu regionach Azji Południowej monsun niesie wilgoć znad oceanu, a zimą wiatr jest często suchszy i wieje znad lądu. Od tego rozkładu opadów zależy m.in. rolnictwo.",
   ["monsun","azj","opad","pora deszczow"]]
 ],
 history:[
  ["Co oznacza rok 1918 i czym są konstytucje z lat 1921 i 1935?",
   "W 1918 r. Polska odzyskała niepodległość po okresie zaborów. Konstytucję marcową uchwalono w 1921 r., a kwietniową w 1935 r. Pierwsza opierała się na silnej pozycji parlamentu, druga wzmacniała pozycję prezydenta. Nie utożsamiaj odzyskania niepodległości z zakończeniem ustalania granic.",
   ["1918","1921","1935","niepodległ","zabor","konstytucj","ii rzeczpospolita"]],
  ["Jak wiarygodnie interpretować źródło historyczne?",
   "Ustal, kto, kiedy, dla kogo i w jakim celu je stworzył. Opis zaplanowanej zbiórki pieniędzy nie dowodzi, ile zebrano. Poszukaj rozliczenia i porównaj je z niezależnym źródłem. Oddziel to, co źródło bezpośrednio potwierdza, od wniosku.",
   ["źródło","źródła","źródeł","archiw","wiarygodn","świadectw","interpretacj"]],
  ["Co zmieniało się w Polsce po 1989 roku?",
   "Rozmowy Okrągłego Stołu i częściowo wolne wybory czerwcowe w 1989 r. zapoczątkowały przełom polityczny. Polska weszła do NATO w 1999 r. oraz do UE w 2004 r. NATO skupia się na wspólnym bezpieczeństwie i obronie, a UE na szerokiej integracji i współpracy państw.",
   ["1989","1999","2004","okrągły stół","okrągłego stołu","nato","ue","transformacj"]]
 ],
 it:[
  ["Jak śledzić obliczenia w pętli?",
   "Zapisz stan początkowy, a potem oddzielnie wynik każdego obrotu. Jeśli s = 2 i trzy razy wykonujesz s ← s·2, otrzymasz kolejno 4, 8, 16. Nie mieszaj przypisania nowej wartości z matematycznym równaniem.",
   ["pętla","pętli","pętl","algorytm","iteracj","przypisani"]],
  ["Jak zamienić liczbę binarną na dziesiętną?",
   "Nadaj pozycjom z prawej wartości 1, 2, 4, 8, 16 i dalsze potęgi dwójki. Zapis 1101₂ daje 8 + 4 + 0 + 1 = 13. Cztery bity mają 16 możliwych stanów; największa liczba bez znaku to 15.",
   ["binarn","dwójkow","bit","bity","kod binarny"]],
  ["Po co są znaki dolara w adresie komórki arkusza?",
   "Adres A2 jest względny, natomiast $B$1 blokuje kolumnę i wiersz. Gdy skopiujesz =A2*$B$1 o jeden wiersz niżej, powstanie =A3*$B$1. Tak można mnożyć kolejne ilości przez jedną wspólną stawkę.",
   ["arkusz","komórk","adres","dolara","formuł","excel","kalkulacyjn"]]
 ],
 pe:[
  ["Jak przeliczać tempo biegu i międzyczasy?",
   "Tempo podajemy np. w min/km. Jeśli biegniesz równym tempem 6 min/km, na pół kilometra potrzeba 3 min, a na 400 m: 360 s · 0,4 = 144 s, czyli 2 min 24 s. Mniejszy czas na kilometr oznacza większą szybkość.",
   ["bieg","tempo","międzyczas","kilometr","dystans"]],
  ["Jak lepiej ustawiać się przy podaniu w grze zespołowej?",
   "Obserwuj partnera z piłką i szukaj wolnej linii podania. Jeśli obrońca stoi między wami, zmień kąt, przesuwając się w wolne miejsce. Po własnym podaniu możesz stworzyć nową możliwość odegrania; nie wszyscy muszą biec do piłki.",
   ["podani","piłk","ustawiani","boisk","partner","drużyn","piłka nożna"]],
  ["Jak zaplanować spokojną rozgrzewkę i ćwiczenie techniki?",
   "Zacznij od łatwych ruchów przygotowujących do zadania. Najpierw ucz się poprawnej techniki z niewielką trudnością, potem zwiększaj wymaganie po kilku udanych próbach. Zakończ zajęcia uspokojeniem wysiłku. W grze i na zajęciach stosuj uzgodnione zasady i instrukcje prowadzącego.",
   ["rozgrzewk","trening","technik","ćwiczeni","wysiłk"]]
 ],
 art:[
  ["Jak narysować perspektywę jednozbiegową?",
   "Przy widoku na wprost wyznacz horyzont na wysokości oczu i jeden punkt zbiegu na nim. Linie biegnące równolegle w głąb korytarza skieruj ku temu punktowi. Przy poziomym spojrzeniu pionowe framugi pozostają pionowe, a dalsze przedmioty wydają się mniejsze.",
   ["perspektyw","horyzont","punkt zbiegu","korytarz"]],
  ["Co tworzy rytm i akcent w kompozycji?",
   "Rytm powstaje przez powtarzanie motywów, np. koło–kwadrat. Jeden inaczej obrócony element może stać się akcentem, ponieważ odróżnia się od reszty. Równowaga kompozycji nie wymaga pełnej symetrii lustrzanej.",
   ["rytm","akcent","kompozycj","symetri"]],
  ["Jak zwiększyć czytelność plakatu?",
   "Ustal jedno wyraźne hasło, pod nim krótsze szczegóły. Wielkość i odstępy tworzą hierarchię. Zadbaj o kontrast jasności tekstu i tła; ważnych oznaczeń nie koduj jedynie kolorem, lecz także tekstem lub symbolem.",
   ["plakat","czytelno","walor","kontrast","hierarchi","kolor"]]
 ],
 music:[
  ["Jak liczyć wartości nut i metrum?",
   "W prostym metrum 4/4 takt ma wartość czterech ćwierćnut; w 3/4 trzech. Półnuta to dwie ćwierćnuty, ósemka połowa ćwierćnuty, a kropka dodaje połowę wartości nuty. Półnuta i dwie ósemki wypełniają 3/4.",
   ["metrum","rytm","takt","nut","ćwierćnut","ósemk","półnut","pauz"]],
  ["Czym różni się tempo od dynamiki i artykulacji?",
   "Tempo określa szybkość, dynamika głośność, a artykulacja sposób wykonania dźwięków. Crescendo to stopniowo coraz głośniej, ritardando zwalnianie, a staccato oddzielone krótkie dźwięki. Te właściwości mogą się zmieniać niezależnie.",
   ["tempo","dynamik","artykulacj","crescendo","ritardando","staccato","głośno"]],
  ["Jak rozpoznawać grupy instrumentów orkiestry?",
   "Wiolonczela jest instrumentem smyczkowym, klarnet dętym drewnianym, trąbka dętym blaszanym, a bęben membranowy perkusyjnym. Materiał wykonania nie rozstrzyga grupy: metalowy flet poprzeczny zalicza się do dętych drewnianych.",
   ["instrument","orkiestr","smyczk","perkus","trąbk","flet","wiolonczel"]]
 ],
 civics:[
  ["Kto tworzy samorząd uczniowski?",
   "Samorząd uczniowski to społeczność wszystkich uczniów szkoły, nie tylko osoby wybrane do jej reprezentowania. Przed decyzją w grupie warto zebrać propozycje, porównać argumenty i zastosować wcześniej uzgodnioną regułę głosowania.",
   ["samorząd","uczniowski","głosowa","reprezentacj","wybor","wybór"]],
  ["Jak odróżnić fakt od opinii oraz zweryfikować informację?",
   "„Na plakacie podano godzinę 15:00” to twierdzenie sprawdzalne. „Plakat jest najładniejszy” to ocena. Gdy informacja dotyczy terminu wydarzenia, sprawdź jej źródło, datę i konkretną edycję, zamiast polegać na liczbie udostępnień.",
   ["fakt","opin","informacj","fake","wiarygodn","źródło"]],
  ["Jak zaplanować wspólny budżet?",
   "Od dostępnych środków odejmij wydatki stałe, potem uwzględnij koszty zależne od liczby osób. Z 360 zł po zapłacie 120 zł pozostaje 240 zł; przy 12 zł za osobę wystarczy to dla 20 osób. Porównaj wykonanie z pierwotnym planem.",
   ["budżet","wydatek","wydatk","rezerw","pieniędz","koszt"]]
 ],
 german:[
  ["Jak układać niemieckie zdanie oznajmujące?",
   "Odmieniony czasownik zajmuje drugą pozycję. Ich habe Deutsch am Montag i Am Montag habe ich Deutsch są poprawne. Zwrot Am Montag zajmuje pierwszą pozycję i wtedy podmiot ich stoi po czasowniku habe.",
   ["szyk","zdanie","zdania","czasownik","oznajmuj","habe"]],
  ["Kiedy po niemiecku użyć am, a kiedy um?",
   "Am użyj z dniem tygodnia, np. am Freitag (w piątek). Um podaje konkretną godzinę: um zehn Uhr (o dziesiątej). Połącz: Am Freitag habe ich um zehn Uhr Sport.",
   ["godzin","dzień tygodnia","dni tygodnia","am","um","uhr","montag","freitag"]],
  ["Jak użyć müssen w zdaniu o obowiązkach?",
   "Czasownik modalny müssen odmieniaj zgodnie z osobą: ich muss, du musst, wir müssen. Bezokolicznik głównego czasownika stoi na końcu. Przykład: Ich muss nach der Schule lernen – po szkole muszę się uczyć.",
   ["müssen","mussen","muss","modaln","muszę","obowiązk"]]
 ],
 technology:[
  ["Jak działa skala na rysunku technicznym?",
   "Przy skali 1 : 4 odcinek o rzeczywistej długości 80 mm zajmuje 20 mm na rysunku. Na linii wymiarowej podajesz jednak rzeczywistą długość 80 mm. Nie pomyl długości kreski z wartością liczbową wymiaru.",
   ["skal","rysunek","rysunku","wymiar","mm"]],
  ["Jak dobrać materiał do wymagań projektu?",
   "Zapisz osobno każdy warunek i sprawdź je jednocześnie. Przy limicie masy 40 g i wymaganej sztywności co najmniej 7 pkt materiał 38 g i 8 pkt przechodzi oba testy. Materiał lżejszy, ale o sztywności 6 pkt, nie spełnia założeń.",
   ["materiał","material","sztywno","masę materiału","dobór"]],
  ["Co sprawdzać w wirtualnym prototypie?",
   "Porównaj model ze wszystkimi wymaganiami projektu, zapisz wynik prób i popraw element, który nie spełnia kryterium. W konstrukcji wirtualnej ze szkoły podane wartości nacisków i udźwigu są jedynie parametrami symulacji, nie gwarancją dla rzeczywistego przedmiotu.",
   ["prototyp","projekt","udźwig","konstrukcj","test","model"]]
 ],
 religion:[
  ["Co oznacza Adwent w tradycji katolickiej?",
   "Adwent jest okresem przygotowania do Bożego Narodzenia w tradycji katolickiej. Obejmuje cztery niedziele poprzedzające Boże Narodzenie. W opisach kulturowych nie zakładaj, że wszystkie osoby przeżywają ten czas w taki sam sposób.",
   ["adwent","boże narodzenie","bożego narodzenia","katolick"]],
  ["Jak rozumieć nazwy Chanuka i Ramadan?",
   "Chanuka w judaizmie upamiętnia ponowne poświęcenie Świątyni w Jerozolimie. Ramadan jest dziewiątym miesiącem kalendarza muzułmańskiego, a post od świtu do zachodu słońca jest w nim ważną praktyką, z przewidzianymi wyjątkami. Są to opisy różnych tradycji, a nie oceny przekonań.",
   ["chanuk","ramadan","judaizm","islam","muzułman","święta"]],
  ["Jak opisywać różne przekonania z szacunkiem?",
   "Rozróżniaj historię zwyczaju lub religii od prywatnych poglądów człowieka. Używaj neutralnych określeń, np. „w tej tradycji” lub „część wspólnot”. Nie przypisuj wszystkim tych samych praktyk i szanuj osoby wierzące oraz niewierzące.",
   ["przekonani","szacun","wiar","niewierzą","różne tradycj","różnorodn"]]
 ]
};
/* Kolejne dwa tematy w każdej pracowni. Pierwsze trzy pozycje i ich hasła pozostają bez zmian. */
/** @type {Record<string,HelpRow[]>} */
const expansion={
 math:[
  ["Jak ułożyć układ równań z zadania tekstowego?",
   "Nazwij niewiadome i zapisz dwa niezależne warunki. Na przykład: 30 biletów po 8 zł i 5 zł kosztowało razem 195 zł. Jeśli x to liczba droższych biletów, a y tańszych, mamy x + y = 30 oraz 8x + 5y = 195. Odejmij pięciokrotność pierwszego równania od drugiego: 3x = 45, więc x = 15 i y = 15. Sprawdź oba warunki.",
   ["układ równań","układy równań","niewiadom","eliminacj niewiadom","metoda podstawiania","metoda przeciwnych współczynników"]],
  ["Jak wykorzystać twierdzenie Pitagorasa i obwód?",
   "W trójkącie prostokątnym suma kwadratów przyprostokątnych jest równa kwadratowi przeciwprostokątnej: a² + b² = c². Dla boków 9 cm i 12 cm będących przyprostokątnymi mamy c = √(81 + 144) = 15 cm. Obwód to 36 cm, a pole 9·12/2 = 54 cm². Nie stosuj tego twierdzenia do dowolnego trójkąta.",
   ["pitagor","przeciwprostokątn","przyprostokątn","trójkąt prostokąt","trójkąta prostokąt","obwód","obwodu","przekątn"]]
 ],
 physics:[
  ["Jak powiązać okres, częstotliwość i długość fali?",
   "Okres T to czas jednego pełnego cyklu, a częstotliwość f = 1/T oznacza liczbę cykli na sekundę. Szybkość fali wynosi v = λf. Gdy T = 0,25 s i λ = 1,5 m, f = 4 Hz, a v = 6 m/s. W idealnym drganiu harmonicznym szybkość ciała jest największa dwa razy w każdym pełnym okresie, podczas przechodzenia przez położenie równowagi.",
   ["drgan","drgań","częstot","okres","fala","fali","falę","długość fali","herc","hz","amplitud"]],
  ["Jak obliczyć opór zastępczy w połączeniu szeregowym i równoległym?",
   "Szeregowo: opory dodajemy, a prąd jest wspólny. Dwa opory 4 Ω i 8 Ω przy 12 V dają R = 12 Ω i I = 1 A; na większym oporze spadek napięcia to 8 V i moc 8 W. Równolegle: oba elementy mają wspólne napięcie, a 1/R = 1/R₁ + 1/R₂. Dla 6 Ω i 3 Ω opór zastępczy to 2 Ω. Są to obliczenia idealnych układów w symulacji.",
   ["szereg","równolegl","równoległ","oporni","rezystor","opór","oporu","oporów","prawo oma","opór zastępczy"]]
 ],
 polish:[
  ["Jak napisać charakterystykę bohatera dynamicznego?",
   "Porównaj zachowanie postaci na początku i pod koniec utworu. Podaj wydarzenie lub decyzję, które pokazują przemianę. Jacek Soplica z Pana Tadeusza popełnia błędy młodości, a następnie jako ksiądz Robak podejmuje próbę zadośćuczynienia i służby sprawie narodowej. Nie poprzestawaj na określeniu „zmienił się”: wykaż przemianę przykładami.",
   ["charakterystyk","bohater dynamiczn","postac dynamiczn","jacek soplic","jacka soplic","soplic","ksiądz robak"]],
  ["Jak odróżnić epitet, porównanie i przenośnię?",
   "Wyrażenie „cichy korytarz” zawiera epitet, czyli określenie rzeczownika. „Szybki jak błyskawica” jest porównaniem, bo zestawia to, co opisuje, z błyskawicą na podstawie cechy szybkości. „Morze zeszytów” to przenośnia (metafora): słowo zyskuje nowe znaczenie w tym połączeniu. Na egzaminie podaj także funkcję środka, np. uwydatnienie ogromu.",
   ["epitet","porównani","przenośn","metafor","środek stylistyczn","środki stylistyczn","środków stylistyczn"]]
 ],
 english:[
  ["Jak tworzyć stronę bierną (passive voice)?",
   "W stronie biernej przedmiot czynności staje się podmiotem. Użyj właściwej formy be + trzeciej formy czasownika. They clean the classroom every day → The classroom is cleaned every day. W Past Simple: The classroom was cleaned yesterday. Jeśli wykonawca jest nieistotny, możesz pominąć konstrukcję by + wykonawca.",
   ["passive voice","passive","strona bierna","stronę bierną","stronie biernej","is cleaned","was cleaned"]],
  ["Kiedy używać much, many, a few oraz a little?",
   "Many stosujemy przy rzeczownikach policzalnych w liczbie mnogiej, a much przy niepoliczalnych: many books, much water. A few oznacza kilka sztuk, a a little trochę substancji: a few apples, a little juice. Pytania: How many pupils? oraz How much milk?",
   ["much","many","few","little","policzaln","niepoliczaln","how much","how many"]]
 ],
 chemistry:[
  ["Jak odróżnić alkany od alkenów w szkolnym modelu?",
   "Alkany są nasyconymi węglowodorami o łańcuchu otwartym i wzorze ogólnym CₙH₂ₙ₊₂. Alkeny z jednym wiązaniem podwójnym w łańcuchu otwartym mają wzór CₙH₂ₙ. Dla n = 3 propan ma wzór C₃H₈, a propen C₃H₆. To klasyfikacja wzorów, nie instrukcja prowadzenia reakcji.",
   ["alkan","alken","węglowodor","propan","propen","nasycon"]],
  ["Jak rozpoznawać grupy funkcyjne alkoholi i kwasów karboksylowych?",
   "W prostych przykładach alkoholi grupa hydroksylowa −OH jest przyłączona do atomu węgla nasyconego. Etanol zapisujemy C₂H₅OH. Charakterystyczną grupą kwasów karboksylowych jest −COOH, np. w kwasie etanowym CH₃COOH. Rozpoznaj całą grupę, a nie sam fragment OH na końcu wzoru.",
   ["grupa funkcyjn","grupy funkcyjn","hydroksyl","karboksyl","alkohol","etanol","cooh"]]
 ],
 biology:[
  ["Jaka jest różnica między mitozą i mejozą?",
   "Mitoza zwykle prowadzi do powstania dwóch komórek potomnych o zachowanej liczbie chromosomów, co umożliwia wzrost i odnowę tkanek. Mejoza obejmuje dwa podziały po jednym powieleniu DNA i zmniejsza liczbę zestawów chromosomów o połowę. W typowym modelu diploidalna komórka 2n daje haploidalne komórki n.",
   ["mitoz","mejoz","podział komórk","podziały komórk","chromosom","haploidal"]],
  ["Czym mutacja różni się od zmiany wywołanej przez środowisko?",
   "Mutacja to trwała zmiana materiału genetycznego. Na przykład pojedyncza zmiana sekwencji DNA może, choć nie musi, wpłynąć na cechę. Zmiana cechy pod wpływem warunków środowiska nie musi zmieniać sekwencji DNA. Mutacja w komórce rozrodczej może być przekazana potomstwu, a zmiana w komórce ciała zwykle nie.",
   ["mutacj","zmienno","sekwencj dna","dna","materiał genetyczny"]]
 ],
 geography:[
  ["Jak obliczyć gęstość zaludnienia?",
   "Podziel liczbę mieszkańców przez powierzchnię w km². Jeżeli obszar 4000 km² zamieszkuje 1 200 000 osób, średnia gęstość to 300 osób/km². Nie wynika z tego, że w każdym kilometrze kwadratowym jest dokładnie 300 ludzi: ludność może być skupiona w kilku miastach.",
   ["gęstość zaludn","zaludnieni","zaludnienie","ludność","mieszkańcy","urbanizacj"]],
  ["Jak wykorzystać długość geograficzną do obliczeń czasu słonecznego?",
   "W obliczeniach średniego czasu słonecznego 360° długości geograficznej odpowiada 24 godzinom, więc 15° odpowiada 1 godzinie. Między 15°E a 45°E różnica wynosi 30°, czyli 2 godziny; punkt bardziej na wschód ma późniejszą godzinę czasu słonecznego. Nie utożsamiaj tego automatycznie z urzędowymi strefami czasowymi.",
   ["czas słonecz","czasu słonecz","długość geograficzn","długości geograficzn","strefa czasow","strefy czasow","południk"]]
 ],
 history:[
  ["Czym była zimna wojna?",
   "Po drugiej wojnie światowej wykształcił się dwubiegunowy układ polityczny skupiony wokół Stanów Zjednoczonych i Związku Radzieckiego. Zimna wojna oznaczała długotrwałą rywalizację polityczną, gospodarczą i ideologiczną tych bloków. Pamiętaj, że nazwa nie oznaczała całkowitego braku konfliktów na świecie.",
   ["zimna wojna","zimnej wojny","dwubiegunow","blok wschodni","blok zachodni","żelazna kurtyna"]],
  ["Co różni gospodarkę centralnie planowaną od rynkowej?",
   "W typowej gospodarce centralnie planowanej decyzje dotyczące wielkości produkcji i alokacji zasobów w dużej mierze podejmuje władza centralna; w rynkowej ważną rolę odgrywają decyzje przedsiębiorstw, gospodarstw domowych oraz ceny. W PRL dominował model planowania centralnego. Współczesne gospodarki rynkowe także mogą podlegać regulacjom.",
   ["gospodarka centraln","gospodarki centraln","planowan","gospodarka rynkow","gospodarki rynkow","prl","wolny rynek"]]
 ],
 it:[
  ["Jak ostrożnie rozpoznać podejrzaną wiadomość?",
   "Uważaj na presję czasu, nietypowe prośby o hasła, podejrzany adres nadawcy i linki do nieznanych stron. Nie otwieraj odruchowo załączników ani nie podawaj danych logowania. Jeżeli wiadomość wygląda na szkolną, jej prawdziwość sprawdź niezależnym, znanym kanałem kontaktu.",
   ["phishing","podejrzan wiadomo","podejrzana wiadomo","podejrzaną wiadomo","oszustw","załącznik","hasło","logowani"]],
  ["Jak sprawdzić przypadek graniczny instrukcji warunkowej?",
   "Jeśli zadanie wymaga co najmniej 50 punktów, w programie ustaw warunek wynik ≥ 50. Sprawdź 49, 50 i 51: pierwsza liczba nie spełnia warunku, a dwie ostatnie spełniają. Test wartości na granicy ujawnia pomyłkę między > i ≥.",
   ["instrukcja warunkow","warunek","warunk","if","else","przypadek graniczn","przypadki graniczn"]]
 ],
 pe:[
  ["Jak porównywać średni wynik z kilku prób sprawnościowych?",
   "Porównuj próby wykonywane według tych samych zasad i jednostek. Gdy w trzech próbach uzyskasz 7, 9 i 8 celnych podań, średnia wyniesie (7 + 9 + 8)/3 = 8. Pojedynczy najlepszy wynik to 9, więc nie mieszaj rekordu ze średnią.",
   ["średni wynik","średnia wynik","średnią wynik","próby sprawnościow","prób sprawnościow","rekord","postęp"]],
  ["Jak postąpić w spornej sytuacji zgodnie z fair play?",
   "Zatrzymaj spór, odwołaj się do wspólnie ustalonych zasad i pozwól wyznaczonemu sędziemu rozstrzygnąć sytuację. Po zakończeniu akcji możesz spokojnie wyjaśnić wątpliwość. Nie obrażaj uczestników i nie zmieniaj zasad tylko dlatego, że wynik jest dla Ciebie niekorzystny.",
   ["fair play","sędzi","sędzia","spór","sporu","przepis","reguł"]]
 ],
 art:[
  ["Jakie są barwy podstawowe w tradycyjnym modelu malarskim?",
   "W uproszczonym szkolnym modelu malarstwa RYB podstawowe barwy to czerwona, żółta i niebieska. Czerwień z żółcią daje odcienie pomarańczowe, żółcień z niebieskim zielone, a czerwień z niebieskim fioletowe. Ten model pigmentów jest umowny: ekran korzysta z innego modelu światła, RGB.",
   ["barw podstawow","barwy podstawow","barwa podstawow","czerwona żółta niebieska","ryb","mieszani barw","pigment"]],
  ["Czym różnią się rzeźba pełna i płaskorzeźba?",
   "Rzeźba pełna jest samodzielną formą przestrzenną, którą zwykle można oglądać z różnych stron. W płaskorzeźbie formy wystają z podłoża i są z nim związane. Różnicę wyznacza relacja obiektu do tła, a nie tylko materiał, z którego go wykonano.",
   ["rzeźb","płaskorzeźb","relief","forma przestrzenn"]]
 ],
 music:[
  ["Jak rozpoznawać formę ABA i rondo?",
   "Litery oznaczają części o określonej tożsamości muzycznej. W formie ABA po części B wraca A. W rondzie powracający refren A przeplata się z odmiennymi częściami, np. ABACA — jest to model formy, nie zapis konkretnego utworu. Słuchając, sprawdzaj, które odcinki powracają.",
   ["forma aba","aba","rondo","abaca","forma muzycz","refren","zwrotk"]],
  ["Czym różnią się melodia i harmonia?",
   "Melodia to uporządkowana sekwencja dźwięków, które następują w czasie. Harmonia dotyczy współbrzmienia dźwięków i jego zmian. Faktura opisuje sposób organizacji głosów, np. melodię z towarzyszeniem albo kilka względnie niezależnych głosów. Nie są to synonimy tempa ani głośności.",
   ["melodi","harmoni","faktur","akord","współbrzmieni"]]
 ],
 civics:[
  ["Po co rozróżnia się władzę ustawodawczą, wykonawczą i sądowniczą?",
   "Władza ustawodawcza zajmuje się stanowieniem prawa, wykonawcza jego wykonywaniem, a sądownicza rozstrzyganiem spraw zgodnie z prawem. Podział zadań i mechanizmy kontroli mają ograniczać skupienie całej władzy w jednym miejscu. Jest to idea ustrojowa, nie instrukcja dotycząca konkretnej sprawy prawnej.",
   ["trójpodział","podział władz","ustawodaw","wykonawcz","sądownicz"]],
  ["Jak odróżnić spór od dyskryminacji?",
   "Spór to różnica zdań lub interesów. Dyskryminacja polega na nieuzasadnionym gorszym traktowaniu osób z powodu określonej cechy, a nie na samym fakcie odmiennej opinii. W szkolnej dyskusji oceniaj argumenty, a nie wartość człowieka; o problemie możesz spokojnie porozmawiać z zaufaną dorosłą osobą.",
   ["dyskryminacj","spór","konflikt","równe traktowani","szacun"]]
 ],
 german:[
  ["Kiedy w niemieckim używać einen, eine i ein?",
   "W bierniku (Akkusativ), przy rodzajniku nieokreślonym w liczbie pojedynczej, męskie ein zmienia się na einen, a żeńskie eine i nijakie ein pozostają bez zmian. Przykład: Ich habe einen Stift, eine Tasche und ein Heft. Ucz się rodzajnika razem z rzeczownikiem.",
   ["biernik","akkusativ","einen","eine","rodzajnik"]],
  ["Jak odróżnić pytania z W- od pytań tak/nie w niemieckim?",
   "W pytaniu o konkretną informację wyraz pytający zajmuje pierwszą pozycję: Wo wohnst du? (Gdzie mieszkasz?). W pytaniu tak/nie odmieniony czasownik zajmuje pierwsze miejsce: Wohnst du hier? (Czy tu mieszkasz?). Po nim stoi podmiot.",
   ["pytania w","pytanie w","pytania tak nie","pytanie tak nie","wo wohnst","wohnst du","wer","was","wie","wo","pytajn"]]
 ],
 technology:[
  ["Jak dokumentować kolejność prac nad wirtualnym projektem?",
   "Wymień etapy przed ich rozpoczęciem: pomysł i wymagania, szkic, przygotowanie modelu, sprawdzenie, poprawka. Zanotuj także jednostki, użyte założenia i wynik każdego testu. Dzięki temu ktoś inny może zrozumieć Twoje decyzje, nawet gdy nie widział pierwszego szkicu.",
   ["dokumentacj","harmonogram","kolejność prac","etapy prac","notatki projektow"]],
  ["Jak korzystać z oznaczeń bezpieczeństwa w pracowni?",
   "Piktogram ostrzegawczy zwraca uwagę na zagrożenie, a znak nakazu lub zakazu wskazuje wymagane lub niedozwolone zachowanie. Przed ćwiczeniem przeczytaj oznaczenie i instrukcję prowadzącego; nie rozpoznawaj ważnych znaków wyłącznie po barwie. W tej grze nie używa się prawdziwych narzędzi.",
   ["bhp","ostrzeż","bezpieczeństw","piktogram","znak nakazu","znak zakazu"]]
 ],
 religion:[
  ["Jak odróżnić wybrane tradycje chrześcijańskie?",
   "Katolicyzm, prawosławie oraz protestantyzm to główne, szeroko rozumiane tradycje w obrębie chrześcijaństwa. Różnią się między innymi organizacją wspólnot, praktykami liturgicznymi i niektórymi zagadnieniami nauczania. W obrębie poszczególnych tradycji również istnieje zróżnicowanie. Jest to opis kulturowy, nie ocena wiary.",
   ["prawosław","protestant","chrześcijaństw","wyznania chrześcijańsk"]],
  ["Jak rozumieć nazwy Tora, Biblia i Koran?",
   "W wąskim znaczeniu Tora obejmuje pięć pierwszych ksiąg Biblii hebrajskiej i zajmuje centralne miejsce w judaizmie. Biblia chrześcijańska zawiera Stary i Nowy Testament, a zakres ksiąg nieco różni się pomiędzy tradycjami. Koran jest świętą księgą w islamie. Opis tych tekstów nie wymaga przyjmowania określonych przekonań.",
   ["tora","torę","biblia","biblię","koran","pismo święte","pisma religijn","testament"]]
 ]
};
for(const id of Object.keys(rows))rows[id].push(...expansion[id]);
/*
 * Dwa rozwiązane, autorskie przypadki z materiału każdej pracowni.
 * Skrócone hasła tych przypadków rozpoznajemy dosłownie, nie podstawiamy innych
 * danych do gotowego rozwiązania i nie udajemy generowania nowych odpowiedzi.
 */
/** @type {Record<string,HelpRow[]>} */
const examples={
 math:[
  ["Zadanie: cena 180 zł spadła o 25%. O ile procent trzeba ją zwiększyć, aby wrócić do 180 zł?",
   "1. Cena po rabacie: 180·0,75 = 135 zł. 2. Brakuje 180 − 135 = 45 zł. 3. Podwyżkę licz od ceny aktualnej: 45/135·100% = 33⅓%. Sprawdzenie: 135·4/3 = 180. Rabat 25% i podwyżka 25% nie znoszą się, ponieważ mają różne podstawy.",
   ["cena 180 zł rabat 25 procent","przykład cena 180 po 25 procentach","przykład rabat 180 25"]],
  ["Zadanie: prosta przechodzi przez (−1200, 960) i (800, −540). Gdzie przecina oś x?",
   "1. a = (−540 − 960)/(800 − (−1200)) = −1500/2000 = −3/4. 2. Z 960 = (−3/4)·(−1200) + b otrzymujesz b = 60. 3. Miejsce zerowe x₀ = −60/(−3/4) = 80. Odpowiedź: (80, 0). Sprawdź: −3/4·80 + 60 = 0. Nie zaokrąglaj ułamka przed skróceniem.",
   ["prosta punkty minus 1200 960 i 800 minus 540","przykład miejsce zerowe minus 1200 960 800 minus 540","przykład funkcja 2 punkty 80"]]
 ],
 physics:[
  ["Zadanie: robot jedzie 8 m/s w prawo, a przyspieszenie 2 m/s² jest stale w lewo przez 6 s. Jaka jest droga i przemieszczenie?",
   "Przyjmij prawo jako plus: v = 8 − 2t. Po 4 s robot staje; po 6 s ma −4 m/s. Pierwszy odcinek: średnia szybkość (8 + 0)/2 = 4 m/s przez 4 s, czyli 16 m w prawo. Drugie 2 s: (0 + 4)/2 = 2 m/s, czyli 4 m w lewo. Droga = 16 + 4 = 20 m. Przemieszczenie = 16 − 4 = 12 m w prawo.",
   ["przykład robot 8 2 6 droga","przykład hamowanie 8 m s 2 m s2 6 s","robot 8 m s 6 sekund"]],
  ["Zadanie: modelowe urządzenie 12 V i 5 A pracuje przez 5 min. 70% energii ogrzewa 0,5 kg wody. Jak wzrośnie temperatura?",
   "P = U·I = 12·5 = 60 W. Czas 5 min = 300 s, więc E = 18 000 J. Do wody trafia Q = 0,70·18 000 = 12 600 J. Przyjmując c = 4200 J/(kg·°C), ΔT = 12 600/(0,5·4200) = 6°C. Obliczenia dotyczą wyłącznie wirtualnego modelu bez przemian fazowych.",
   ["przykład woda 12 v 5 a 5 min 70 procent","przykład energia cieplna 12 5 5 70","przykład ogrzewanie 70 procent 0,5 kg","przykład ogrzewanie 70 procent 0.5 kg"]]
 ],
 polish:[
  ["Przykład narracji: „Otworzyłem zeszyt i usłyszałem szmer. Nie wiedziałem, kto wszedł do sali”. Co wiemy o narratorze?",
   "To narracja pierwszoosobowa: formy „otworzyłem”, „usłyszałem” i „nie wiedziałem” wskazują uczestnika opowieści. Nie zna tożsamości osoby, która weszła do sali. Nie możemy utożsamić narratora z autorem ani twierdzić, że narrator zna wszystkie zdarzenia.",
   ["przykład otworzyłem zeszyt i usłyszałem szmer","przykład narrator zeszyt i szmer"]],
  ["Przykład składni: gdzie postawić przecinek w zdaniu „Gdy ucichły rozmowy rozpoczęła się prezentacja”?",
   "Poprawny zapis: „Gdy ucichły rozmowy, rozpoczęła się prezentacja”. Orzeczenia to „ucichły” i „rozpoczęła się”. Pierwsza część odpowiada na pytanie „kiedy rozpoczęła się prezentacja?”: jest zdaniem podrzędnym okolicznikowym czasu. Przecinek oddziela całe części zdania złożonego.",
   ["gdy ucichły rozmowy rozpoczęła się prezentacja","przykład przecinek ucichły rozmowy"]]
 ],
 english:[
  ["Uzupełnij zdanie: If it ___ (rain) tomorrow, we ___ (stay) inside. Jak wyjaśnić użyte formy?",
   "If it rains tomorrow, we will stay inside. Po if w typowym pierwszym trybie warunkowym używamy Present Simple; dla it mamy rains. Skutek jest przyszły: will + stay. Tłumaczenie: jeśli jutro będzie padać, zostaniemy w środku.",
   ["if it rain tomorrow we stay inside","przykład if it rains tomorrow"]],
  ["Jak przekształcić pytanie Where is the science room? w uprzejme pytanie z Could you tell me…?",
   "Could you tell me where the science room is, please? Po where w pytaniu pośrednim zachowujemy szyk oznajmujący: the science room is. Nie pisz „where is the science room” po Could you tell me. Tłumaczenie: czy możesz mi powiedzieć, gdzie jest sala naukowa?",
   ["where is the science room could you tell me","przykład where the science room is"]]
 ],
 chemistry:[
  ["Zadanie: 300 g roztworu o stężeniu 12% rozcieńczono, dodając 150 g samej wody. Jakie jest nowe stężenie?",
   "Masa substancji rozpuszczonej: 0,12·300 = 36 g. Po dodaniu samej wody pozostaje 36 g substancji, ale całość waży 450 g. Stężenie 36/450·100% = 8%. Nie dziel przez masę dodanej wody, lecz przez masę całego roztworu.",
   ["przykład roztwór 300 g 12 procent 150 g wody","przykład rozcieńczenie 300 12 150"]],
  ["Przykład: ile atomów wapnia, tlenu i wodoru obejmuje zapis 4Ca(OH)₂?",
   "W jednej jednostce Ca(OH)₂ jest 1 Ca, 2 O i 2 H: indeks 2 za nawiasem dotyczy całej grupy OH. Współczynnik 4 mnoży wszystkie atomy, więc w zapisie mamy 4 Ca, 8 O i 8 H.",
   ["4Ca(OH)₂ liczba atomów","przykład 4Ca(OH)₂"]]
 ],
 biology:[
  ["Przykład: rośliny o genotypach Aa i aa krzyżują się. A jest w pełni dominujący. Jakie są możliwe fenotypy potomstwa?",
   "Rodzic Aa tworzy gamety A albo a, rodzic aa wyłącznie gamety a. Możliwe genotypy: Aa i aa, każdy z prawdopodobieństwem 1/2. Połowa prawdopodobieństwa dotyczy fenotypu dominującego, połowa recesywnego. W małej grupie potomstwa wynik nie musi być dokładnie po połowie.",
   ["przykład krzyżówka Aa i aa","krzyżówka Aa × aa przykład"]],
  ["Przykład: trawa, konik polny, żaba, bocian. Jak ułożyć łańcuch i który organizm jest konsumentem II rzędu?",
   "Trawa → konik polny → żaba → bocian. Trawa jest producentem, konik konsumentem I rzędu, żaba konsumentem II rzędu, a bocian III rzędu w tym konkretnym łańcuchu. Strzałka prowadzi od pokarmu do zjadającego go organizmu.",
   ["przykład trawa konik polny żaba bocian","łańcuch trawa konik żaba bocian"]]
 ],
 geography:[
  ["Zadanie: w skali 1 : 75 000 trasa na mapie ma 6 cm. Ile ma w terenie?",
   "6·75 000 cm = 450 000 cm, czyli 4,5 km, ponieważ kilometr to 100 000 cm. Przy tej skali jeden centymetr na mapie oznacza 750 m. Sprawdzenie: 6·750 m = 4500 m.",
   ["przykład skala 1 75000 6 cm","skala 75000 6 cm"]],
  ["Zadanie: modelowa stacja ma 320 mm opadów w porze suchej i 960 mm w deszczowej. Jaki udział rocznej sumy przypada na deszczową?",
   "Suma roczna to 320 + 960 = 1280 mm. Udział pory deszczowej: 960/1280 = 3/4 = 75%. To wskaźnik udziału opadów, a nie liczby miesięcy porównywanych pór.",
   ["przykład opad 320 960 mm","przykład monsun 320 960"]]
 ],
 history:[
  ["Przykład: fikcyjny plakat z 1934 r. wzywa do zbiórki książek. Czy na jego podstawie wiadomo, ile książek przyniesiono?",
   "Nie. Plakat potwierdza zamiar przeprowadzenia zbiórki i zachętę kierowaną do odbiorców, ale nie jej rezultat. Poszukaj spisu przyjętych książek, rozliczenia organizatorów lub niezależnej relacji powstałej po wydarzeniu. Wniosek nie może być szerszy niż treść źródła.",
   ["przykład plakat 1934 zbiórka książek","plakat 1934 książki"]],
  ["Przykład: uporządkuj odzyskanie niepodległości oraz konstytucję marcową i kwietniową. Ile lat dzieli obie konstytucje?",
   "1918 – odzyskanie niepodległości, 1921 – konstytucja marcowa, 1935 – konstytucja kwietniowa. Odejmij 1935 − 1921 = 14 lat. Nie utożsamiaj odzyskania niepodległości z zakończeniem odrębnego procesu ustalania granic i budowy instytucji.",
   ["przykład niepodległość konstytucje marcowa kwietniowa","1918 1921 1935 kolejność"]]
 ],
 it:[
  ["Zadanie: początek s = 1. Dla k = 1, 2, 3 wykonaj s ← 2s + k. Co będzie na końcu?",
   "Początek s = 1. Dla k=1: 2·1+1 = 3; dla k=2: 2·3+2 = 8; dla k=3: 2·8+3 = 19. Wynik to 19. Każda iteracja korzysta z nowej, poprzednio obliczonej wartości, nie ze stałego s = 1.",
   ["przykład pętla s=1 s←2s+k","pętla s=1 k=1,2,3 s←2s+k"]],
  ["Zadanie: ile bitów potrzeba do rozróżnienia 40 różnych identyfikatorów i ile kombinacji pozostanie wolnych?",
   "Z 5 bitów można uzyskać 2⁵=32 stany, co nie wystarcza. 6 bitów daje 2⁶=64 stany. Potrzeba więc co najmniej 6 bitów, a 64 − 40 = 24 kombinacje pozostają wolne. Liczba stanów to nie największa wartość, lecz 2ⁿ.",
   ["przykład 40 identyfikatorów ile bitów","40 identyfikatorów bity"]]
 ],
 pe:[
  ["Zadanie: ile czasu zajmie 600 m i 2,4 km przy równym, teoretycznym tempie 5 min/km?",
   "5 min = 300 s na kilometr. 600 m = 0,6 km, zatem 300·0,6 = 180 s = 3 min. 2,4 km zajmie 300·2,4 = 720 s = 12 min. To obliczenia modelowe, nie wymaganie dotyczące realnego wysiłku.",
   ["przykład tempo 5 min km 600 m 2 4 km","tempo 5 min km 600 m"]],
  ["Przykład sytuacji na szkolnym boisku: przeciwnik stoi dokładnie między podającym a jego partnerem. Jak poprawić ustawienie do podania?",
   "Partner może odejść do wolnego bocznego sektora, aby zmienić kąt podania i otworzyć linię między zawodnikami. Krótki komunikat, np. „jestem z prawej”, pomaga koordynować ruch. Po podaniu warto stworzyć kolejną możliwość zagrania zgodnie z zasadami gry.",
   ["przykład obrońca między podającym a partnerem","sytuacja obrońca na linii podania"]]
 ],
 art:[
  ["Przykład rysunku: trzy jednakowe latarnie stoją wzdłuż alejki. Jak pokazać ich wysokość w perspektywie jednozbiegowej?",
   "Wyznacz linię horyzontu z punktem zbiegu oraz obrys alejki biegnący ku temu punktowi. Latarnię bliższą narysuj większą, dalsze coraz mniejsze. Przy poziomej linii wzroku latarnie pozostają pionowe; ich podstawy i wierzchołki leżą na liniach podążających w głąb obrazu, jeśli stoją wzdłuż tej samej prostej.",
   ["przykład trzy latarnie aleja","trzy latarnie perspektywa"]],
  ["Przykład plakatu: jasnoszary tekst na białym tle, a dwa miejsca odróżniono tylko czerwienią i zielenią. Jak poprawić projekt?",
   "Wzmocnij kontrast walorowy przez ciemniejszy tekst. Tekst podziel według ważności: większy tytuł, niżej szczegóły. Dodaj do oznaczeń miejsc ich nazwy i różne symbole, by odbiorca nie musiał polegać na rozróżnianiu dwóch barw. To poprawia czytelność bez narzucania jednego stylu plastycznego.",
   ["przykład plakat jasnoszary czerwony zielony","plakat jasnoszary tekst czerwien zielenią"]]
 ],
 music:[
  ["Zadanie: w takcie 4/4 zapisano ćwierćnutę z kropką, ósemkę i jedną brakującą nutę. Jakiej wartości ma być brakująca nuta?",
   "Ćwierćnuta z kropką to 1½ ćwierćnuty; ósemka ma ½. Zapisane wartości sumują się do 2 ćwierćnut. Takt 4/4 ma wartość czterech ćwierćnut, więc brakuje półnuty. To abstrakcyjne ćwiczenie rytmiczne, a nie melodia konkretnego utworu.",
   ["przykład takt 4 4 ćwierćnuta z kropką ósemka","ćwierćnuta z kropką ósemka 4 4"]],
  ["Przykład orkiestry: czym różni się źródło dźwięku saksofonu, trąbki i bębna membranowego?",
   "W saksofonie stroik pobudza do drgań słup powietrza, dlatego instrument należy do dętych drewnianych, mimo metalowego korpusu. W trąbce powietrze pobudzają drgania warg, typowe dla dętych blaszanych. W bębnie membranowym podstawowym źródłem drgań jest napięta membrana; to instrument perkusyjny.",
   ["przykład saksofon trąbka bęben","saksofon trąbka bęben membranowy"]]
 ],
 civics:[
  ["Zadanie: w fikcyjnej klasie 13 z 25 głosujących poparło pomysł. Reguła wymaga więcej niż połowy. Czy pomysł przeszedł?",
   "Połowa 25 to 12,5. Najmniejsza całkowita liczba głosów spełniająca warunek to 13, więc w tym modelowym regulaminie projekt przeszedł. Wniosek dotyczy jedynie przyjętej w symulacji reguły i oddanych głosów.",
   ["przykład głosowanie 13 z 25","13 z 25 głosów więcej niż połowa"]],
  ["Zadanie: wspólny budżet 500 zł, koszty stałe 170 zł, koszt osoby 13 zł, wymagana rezerwa 70 zł. Dla ilu uczestników wystarczy pieniędzy?",
   "Na uczestników pozostaje 500 − 170 − 70 = 260 zł. Każdy kosztuje 13 zł, więc 260/13 = 20 osób. Kontrola: 170 + 20·13 + 70 = 500 zł. Najpierw zabezpiecz rezerwę, a dopiero potem podziel resztę przez koszt jednostkowy.",
   ["przykład budżet 500 170 13 70","budżet 500 zł 170 zł 13 zł 70 zł"]]
 ],
 german:[
  ["Jak ułożyć zdanie Am Freitag / der Unterricht / beginnt / um acht Uhr, zaczynając od dnia tygodnia?",
   "Am Freitag beginnt der Unterricht um acht Uhr. Zwrot Am Freitag jest pierwszą pozycją, odmieniony czasownik beginnt drugą, a podmiot der Unterricht stoi po nim. Tłumaczenie: w piątek lekcje zaczynają się o ósmej.",
   ["am freitag der unterricht beginnt um acht uhr","przykład am freitag beginnt der unterricht"]],
  ["Jak powiedzieć: „Po szkole muszę odrobić pracę domową”, zaczynając od Nach der Schule?",
   "Nach der Schule muss ich meine Hausaufgaben machen. Nach der Schule zajmuje pierwszą pozycję; odmienione muss stoi na drugiej, podmiot ich po nim, a podstawowa forma machen na końcu. Dla ich użyj muss, nie müssen.",
   ["przykład nach der schule muss ich","po szkole muszę odrobić pracę domową po niemiecku"]]
 ],
 technology:[
  ["Zadanie: prostokąt na wirtualnym rysunku w skali 1 : 4 ma 45 mm i 30 mm. Jakie są rzeczywiste wymiary oraz pole w cm²?",
   "Rzeczywiste boki: 45·4 = 180 mm = 18 cm oraz 30·4 = 120 mm = 12 cm. Pole rzeczywiste 18·12 = 216 cm². Na liniach wymiarowych wpisujemy 180 mm i 120 mm, bo oznaczają wymiary elementu, a nie długości kresek.",
   ["przykład skala 1 4 prostokąt 45 30 mm","skala 1 4 45 mm 30 mm pole"]],
  ["Zadanie: wirtualny model może ważyć najwyżej 75 g i ma utrzymać co najmniej 280 g. Który wybierzesz: A (65 g, 260 g), B (74 g, 300 g) czy C (79 g, 320 g)?",
   "Model B spełnia oba wymagania: 74 ≤ 75 oraz 300 ≥ 280. A jest lekki, lecz nie utrzymuje wymaganej masy. C osiąga dobry wynik udźwigu, ale przekracza limit własnej masy. To parametry testu w grze, nie gwarancja bezpiecznej wytrzymałości rzeczywistej konstrukcji.",
   ["przykład prototyp 75 280 a b c","model 75 g 280 g wybór a b c"]]
 ],
 religion:[
  ["Przykład do kalendarza kultur: które określenie oznacza miesiąc, które okres przygotowania, a które święto — Ramadan, Adwent i Chanuka?",
   "Ramadan jest miesiącem kalendarza islamskiego; post jest w nim ważną praktyką, z przewidzianymi wyjątkami. Adwent to okres przygotowania do Bożego Narodzenia w wielu tradycjach chrześcijańskich. Chanuka to żydowskie święto związane z ponownym poświęceniem Świątyni w Jerozolimie. Nie zakładaj, że każdy członek wspólnoty obchodzi dany czas identycznie.",
   ["przykład kalendarz kultur ramadan adwent chanuka","ramadan adwent chanuka miesiąc okres święto"]],
  ["Przykład redakcji: jak poprawić twierdzenie „Wszystkie osoby należące do religii obchodzą święta dokładnie tak samo”?",
   "Przykładowa poprawka: „W obrębie poszczególnych religii istnieją wspólne tradycje, ale praktyki różnych wspólnot i osób mogą się różnić”. Nie przypisujemy indywidualnych przekonań na podstawie samej przynależności, a opis szanuje także osoby niewierzące.",
   ["przykład wszystkie osoby religia obchodzą święta tak samo","wszystkie osoby obchodzą święta dokładnie tak samo"]]
 ]
};
for(const id of Object.keys(rows))rows[id].push(...examples[id]);
/** @param {unknown} value */
function normalize(value){
 return String(value??"").slice(0,2048).toLowerCase()
   .normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l")
   .replace(/[^a-z0-9]+/g," ").trim();
}
/** @param {unknown} value @param {string} subjectId */
function normalizeCase(value,subjectId){
 // W konkretnym zadaniu znaki działań, przecinek dziesiętny i zapis alleli
 // albo symboli chemicznych mogą zmienić odpowiedź. Nie gubimy ich.
 let n=String(value??"").slice(0,2048).normalize("NFKD")
  .replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l").replace(/Ł/g,"L")
  .replace(/[−–—]/g,"-").replace(/[„“”]/g,'"').replace(/\s+/g," ").trim().replace(/[?!]+$/,"").trim();
 if(subjectId!=="biology"&&subjectId!=="chemistry")n=n.toLowerCase();
 return n;
}
/** @param {unknown} value @param {string} subjectId */
function caseFingerprint(value,subjectId){
 // Wyłącznie filtr odrzucający: jeśli ktoś zmienił liczbę, znak działania,
 // allel lub symbol we wzorcowym poleceniu, nie podajemy jego starego wyniku.
 // Ten odcisk nigdy nie wybiera odpowiedzi.
 return normalizeCase(value,subjectId).toLowerCase()
   .replace(/[+-]?\d+(?:[.,]\d+)?/g,"#").replace(/[+-]/g,"~");
}
/** @param {HelpRow} entry @returns {TeacherHelpEntry} */
function pair(entry){return {prompt:entry[0],answer:entry[1]}}
/** @param {string} subjectId */
function get(subjectId){
 return Object.prototype.hasOwnProperty.call(rows,subjectId)?rows[subjectId].map(pair):[];
}
/** @param {string[]} tokens @param {string[]} parts */
function matchAlias(tokens,parts){
 if(!parts.length||parts.length>tokens.length)return false;
 for(let i=0;i<=tokens.length-parts.length;i++){
  if(parts.every((part,k)=>part.length>=4?tokens[i+k].startsWith(part):tokens[i+k]===part))return true;
 }
 return false;
}
// Compile the small curated bank once, without changing its wording or
// guessing answers. Exact task matching must preserve signs, case and values.
/** @type {Map<string,HelpIndex>} */
const index=new Map();
for(const id of Object.keys(rows)){
 const general=rows[id].slice(0,rows[id].length-examples[id].length);
 /** @type {Map<string,HelpRow|null>} */
 const prompts=new Map();
 /** @type {Map<string,HelpRow|null>} */
 const tasks=new Map();
 /** @type {Set<string>} */
 const fingerprints=new Set();
 /** @param {Map<string,HelpRow|null>} map @param {string} key @param {HelpRow} entry */
 const register=(map,key,entry)=>{
  if(!map.has(key))map.set(key,entry);
  else if(map.get(key)!==entry)map.set(key,null);
 };
 for(const entry of general)register(prompts,normalize(entry[0]),entry);
 for(const entry of examples[id]){
  for(const alias of [entry[0],...entry[2]]){
   register(tasks,normalizeCase(alias,id),entry);
   fingerprints.add(caseFingerprint(alias,id));
  }
 }
 index.set(id,{prompts,tasks,fingerprints,general:general.map(entry=>({
   entry, aliases:entry[2].map(alias=>normalize(alias).split(" ").filter(Boolean))
 }))});
}
/** @param {string} subjectId @param {unknown} query */
function match(subjectId,query){
 // Do not truncate a task, since the discarded suffix might alter its answer.
 if(typeof query!=="string"||query.length>2048)return null;
 const data=index.get(subjectId),n=normalize(query);
 if(!data||!n)return null;
 if(data.prompts.has(n)){
  const entry=data.prompts.get(n);
  return entry?pair(entry):null;
 }
 const cn=normalizeCase(query,subjectId);
 if(data.tasks.has(cn)){
  const entry=data.tasks.get(cn);
  return entry?pair(entry):null;
 }
 // Same task structure with changed values is not an exact match.
 if(data.fingerprints.has(caseFingerprint(query,subjectId)))return null;
 const tokens=n.split(" ");
 const found=data.general.filter(row=>row.aliases.some(parts=>matchAlias(tokens,parts)));
 return found.length===1?pair(found[0].entry):null;
}
// Only general concept labels are suggested. Concrete task rows, including
// nonnumeric tasks with meaningful capitalization or syntax, stay exact-only.
const ignoredSuggestionWords=new Set(["jak","czy","wynosi","jest","dla","sie","co","w","z","na","i","a","to","ten","tego","mozna","przy","ile","podaj","oblicz","jaki","jaka","jakie"]);
/** @param {string} value */
function suggestionTerms(value){
 return [...new Set(normalize(value).split(" ").filter(t=>t.length>=3&&!ignoredSuggestionWords.has(t)&&!/^\d+$/.test(t)))];
}
/** @param {string} a @param {string} b */
function oneEdit(a,b){
 if(a.length<5||b.length<5||Math.abs(a.length-b.length)>1)return false;
 let i=0,j=0,d=0;
 while(i<a.length&&j<b.length){
  if(a[i]===b[j]){i++;j++;continue;}
  if(++d>1)return false;
  if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}
 }
 return d+(a.length-i)+(b.length-j)<=1;
}
/** @param {string} query @param {string} term */
function termScore(query,term){
 return query===term?4:term.length>=4&&query.length>=4&&(term.startsWith(query)||query.startsWith(term))?2:oneEdit(query,term)?1:0;
}
/** @type {Map<string,{prompt:string,terms:string[]}[]>} */
const suggestionIndex=new Map([...index].map(([subject,data])=>[subject,data.general.map(row=>({
 prompt:row.entry[0],terms:suggestionTerms(row.entry[0]+" "+row.entry[2].join(" "))
}))]));
/** @param {string} subjectId @param {unknown} query @param {number} [limit] @returns {TeacherHelpSuggestion[]} */
function suggest(subjectId,query,limit=3){
 if(typeof query!=="string"||query.length>512||!Number.isInteger(limit)||limit<1||limit>3)return [];
 const source=suggestionIndex.get(subjectId),terms=suggestionTerms(query);
 if(!source||!terms.length||match(subjectId,query))return [];
 const ranked=source.map((row,id)=>{
  const scores=terms.map(q=>Math.max(0,...row.terms.map(t=>termScore(q,t))));
  return {prompt:row.prompt,id,matched:scores.filter(Boolean).length,strength:scores.reduce((a,b)=>a+b,0)};
 }).filter(row=>row.matched>0&&(row.strength>=2||terms.length===1));
 ranked.sort((a,b)=>b.matched-a.matched||b.strength-a.strength||a.id-b.id);
 return ranked.slice(0,limit).map(({prompt})=>Object.freeze({prompt}));
}
root.SchoolTeacherHelp=Object.freeze({get,match,suggest,subjects:Object.freeze(Object.keys(rows)),mode:"offline-bank"});
})(window);
