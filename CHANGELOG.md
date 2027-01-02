# Publiczna wersja 13

Pełna mechanika edukacyjna i 29 fikcyjnych postaci. Samodzielna konfiguracja bez rzeczywistych nazwisk, nazw placówek, źródeł kadrowych i danych realnych lokalizacji.

## v14 — plac zabaw, ogród i skok, 30 grudnia 2026
- Dopracowane dekoracyjne huśtawki i zadaszenie, płynniejsza wizualna zjeżdżalnia, kolorowa nawierzchnia, oznaczenia, ławka i malowana gra w klasy. Fikcyjne elementy rekreacyjne z zachowaną kolizją i interakcją.
- Ciągły fikcyjny spacer wokół wymyślonego budynku, alejki, ogród, drzewa, ławki i dekoracyjne mozaiki. Dodatkowy punkt odpoczynku w dzienniku. Bez odtwarzania rzeczywistych przejść ani układu szkoły.
- Skok: Spacja, przycisk dotykowy Skok lub B/○ na standardowym padzie. Krótki łuk kamery wraca do poziomu gruntu; nie przechodzi przez przeszkody. Pauza i zmiana miejsca zerują skok.
- Testy regresji 46 lekcji, 56 interakcji, zapisu; 1608 próbek nieblokowanej pętli spacerowej i kontrola skoku, resetu, klawiatury; podgląd placu oraz ogrodu w chmurowej przeglądarce.

## v15 - Higher jump
- Camera hop: 0.80 m (previously 0.36 m), 0.86 s (previously 0.62 s). Collisions and reduced-motion mode preserved.
- Added regression checks for hop height, landing and reduced motion.

## v16 - Canteen and support staff
- Three fictional adult models, two walkers, staff badges, meal choices and break credit.
- Added regression checks for all new actors and activities.

## v17 - Fictional student
- Original student model, broader build, walking and friendly school dialogue. No real likeness.

## v18 - Crouch
- Hold C/Ctrl or X on a controller; touch toggle. Lower camera, slower speed and unchanged collisions. Tested keyboard, simulated controller, pause and reduced-motion behavior.

## v19 - Furniture seating
- 68 local seating positions; E/F sit and stand, preserve safe standing pose and collision boundaries.
- Tested chairs, benches, both floors, input and safe return.

## v20 — 30 grudnia 2026
- W fikcyjnym modelu: pięć sal dydaktycznych na parterze i pięć na piętrze, przeniesione trzy pracownie; 16 przedmiotów i 46 lekcji bez zmian. Pokój nauczycielski z wyposażeniem i interakcją na piętrze. 87 miejsc siedzących.
- Rzeczywiste przechodzenie po 24 stopniach z płynną zmianą wysokości. Bez teleportacji między piętrami w normalnej nawigacji, także przy prowadzeniu G; zapis pozycji na schodach działa. Układ jest wymyślony na potrzeby gry, nie odzwierciedla prawdziwego budynku.
- Test stairs.cjs: wejście, zejście, ciągłość ruchu klawiaturą, automatyczne prowadzenie, obie kondygnacje, pokój kadry i zapis. Testy release, seating, outdoors, crouch, support-staff, gallery i modeli przechodzą.

## v21 — 30 grudnia 2026
- Właściwe piętro nad parterem w jednym fikcyjnym budynku, bez bocznego skrzydła z przejściem. Schody w środku głównego holu, otwór w stropie i balustrady. 24 stopnie i ciągła wysokość kamery, zachowane 5+5 sal i pokój kadry.
- Logiczne warstwy kolizji mają wspólną fizyczną przestrzeń 3D; przejście między nimi bez skoku położenia widocznego dla gracza. Nawigacja G, zapis pozycji na schodach, siadanie i ruch postaci sprawdzone.
- Browser: zweryfikowano elewację dwóch kondygnacji, podejście od przodu, wejście W na piętro i zejście S. Test stairs.cjs potwierdza ciągłość fizycznej pozycji, obie strony i ochronę otworu.

## v22 — 30 grudnia 2026
- Wewnętrzna klatka schodowa przeniesiona na koniec fikcyjnego korytarza, wejście do holu i pierwsze sale wolne. Piętro pozostaje nad parterem. Dłuższy górny korytarz i podest, dwie spokojne strefy wspólne, 5+5 sal dydaktycznych, 89 miejsc do siedzenia.
- Zachowane 24 stopnie, chodzenie bez widocznego skoku pozycji, zejście i nawigacja G z górnego podestu. Testy schodów, sal, siedzenia, dziennika, postaci i terenu przechodzą; w przeglądarce sprawdzono przejście od frontu na koniec korytarza, wejście W i dojście do pokoju nauczycielskiego.

## v23 — 30 grudnia 2026
- Odświeżona, inspirowana przesłaną fotografią fikcyjna elewacja: jasny tynk, przygaszone łososiowe akcenty, ciemne pokrycie dachu, ozdobny lewy szczyt i wyższy prawy blok z płaskim dachem. To interpretacja wyglądu, nie wierna rekonstrukcja rzeczywistej szkoły.
- Zmiana wyłącznie graficzna, zachowane dwa piętra, schody na końcu korytarza, wyposażenie, lekcje, wszystkie interakcje i zapis. Testy release, stairs, seating, outdoors oraz wejście do holu w przeglądarce przechodzą.
- Samodzielny projektant fikcyjnej sali pod `/projektant.html`: wyposażenie, obrót, przeciąganie, siatka, cofanie, lokalny zapis i eksport JSON. Nie odwzorowuje rzeczywistych planów budynków ani dostępu.

## v24 — 30 grudnia 2026
- Fikcyjna postać dyrektora otrzymała elegancki granatowy garnitur o luźniejszym kroju, jasną koszulę, bordowy krawat 3D i brązowe buty; zachowano dotychczasowe fikcyjne rysy postaci i okulary. Nie odtworzono czyjejś twarzy. Nowy opcjonalny element garderoby jest widoczny w modelu gry i galerii.
- Zweryfikowano model w galerii przeglądarkowej, testy geometrii i lekcji. Bez zmiany wnętrz, mechanik lub zapisu.

## v25 — 30 grudnia 2026
- Wszystkie 33 fikcyjne postacie korzystają z odnowionej, gęstszej geometrii twarzy, oczu, nosa, ust i policzków, indywidualnych proporcji oraz 16 autorskich syntetycznych map materiału skóry. Mniej plastikowe światło, większy poziom detalu z bliska. Nie odwzorowuje wizerunków prawdziwych osób; modele nadal są stylizowane.
- Galeria otwiera się w zbliżeniu twarzy i ramion. 33 profile, 132 testowane widoki, osobne testy galerii, materiałów, lekcji i zapisu przeszły. Nie badano FPS na komputerze użytkownika.

## v26 — 30 grudnia 2026
- Dwie fikcyjne postacie uzyskały pełniejsze, naturalne proporcje: większa objętość tułowia, bioder i talii oraz dopasowanie ubrań. Pozostałe profile, twarze, lekcje i zapis bez zmian.

## v27 — 30 grudnia 2026
- Odnowiony dekoracyjny dach fikcyjnej szkoły: ciągłe grafitowe połacie, rąbki stojące, kalenica, przestrzenny szczyt i metalowe obróbki. 34 bryły mniej; bez zmian kolizji, planu, stacji i zapisów. Nowy subtelny materiał minerału i dachu dla WebGL oraz programowego renderera.
- Eksperymentalny wspólny spacer 2 osób tylko w zanonimizowanej kopii publicznej: zaproszenie i odpowiedź, bez logowania, czatu i mediów; osobne oceny i zapisy. Bezpośrednie połączenie WebRTC może ujawnić adres IP zaufanemu znajomemu, opcjonalny STUN może pomóc przy innych sieciach. Testy transportu i interfejsu ze sztucznymi danymi przeszły; zarządzana przeglądarka nie zestawiła rzeczywistej sesji (brak kandydatów w próbie lokalnej). Beta, nie potwierdzono połączeń między fizycznymi komputerami ani przez różne sieci.

## v28 — 30 grudnia 2026
- Krótki, jednorazowy kod pokoju w publicznej, fikcyjnej szkole: opcjonalny przekaźnik HTTPS pozwala na wspólny spacer dwóch osób także bez zestawiania WebRTC. Bez kont, otwartego czatu i mediów; 20 minut na sesję, tymczasowe pozycje, prywatny kod. Bezpośredni WebRTC pozostaje opcją awaryjną.
- Serwer został sprawdzony przez dwa niezależne klienty HTTP na opublikowanym anonimowym endpointcie: utworzenie pokoju, dołączenie, pozycje obu graczy na dwóch poziomach i rozłączenie. Przeszły lokalne testy klienta, UI, walidacji danych, wygasania, limitów, osieroconych sesji i regresje szkoły. Nie testowano jeszcze na dwóch fizycznych komputerach ani rzeczywistej rozgrywki publicznej po wdrożeniu.

## v29 — 30 grudnia 2026
- „Kredowe echo” na placu zabaw: trzy kolejne rundy pamięciowe (3, 4, 5 znaków), przyciski i klawisze 1–4, bez zegara i ocen; zachowano klasy i odpoczynek. Symulator przyznaje zwykłe +2 XP tylko raz za dzienną aktywność. W przeglądarce ukończono wszystkie trzy rundy i wrócono do gry.
- Ogród z trzema dekoracyjnymi rabatami, dwiema odnowionymi ławkami i czterema mozaikami roślinnymi: +45 elementów netto, bez zmian kolizji, stacji, miejsc siedzących i układu. Ogród obejrzano w działającej scenie.
- Sterowanie i rysowanie rozdzielone: Eco do 30, zrównoważona do 60, wysoka do 90 klatek/s (maksymalna częstotliwość renderowania, nie gwarantowany FPS), brak rysowania w niewidocznej karcie lub niezmienionym dialogu, natychmiastowe odświeżenie po zmianie rozmiaru. Próby matematyczne 60–240 Hz oraz test UI przeszły. Po chwilowym błędzie renderera następuje ograniczona ponowna próba, zamiast zatrzymać od razu całą grę.
- W multiplayerze przez relay zwykły ruch znajomego płynnie dochodzi do ostatniej otrzymanej pozycji zamiast przeskakiwać co sekundę. Bez ekstrapolacji, zmiana piętra lub duża różnica pozycji odświeżana od razu. Test symulowanego interfejsu i pozycji przeszedł; publiczna wersja na GitHub Pages nadal czeka na synchronizację.

## v30 — 30 grudnia 2026
- Dziennik umożliwia wyszukiwanie kilku słów niezależnie (również bez polskich znaków), filtr kondygnacji i typu miejsca, podpowiedzi pojęć (np. „rzuty karne”), liczbę wyników, czytelny brak wyników i czyszczenie filtrów. Zachowano prowadzenie G i przechodzenie między piętrami po schodach. Sprawdzono rzeczywisty wynik 1/57, 0/57 po zmianie poziomu i ponownie 1/57 na parterze.
- „Pięć okienek” na sali gimnastycznej: pięć rzutów karnych, sześć sektorów, wyznaczane cele, dwa zwody, sterowanie klawiaturą 1–6 lub przyciskiem, animacja piłki i bramkarza oraz uczciwy wynik do 10 punktów. Dobrowolna przerwa, bez ocen i limitu czasu; dla całości niezmienne XP aktywności WF tylko raz dziennie. Zachowano „Próbę Kane’a: zatrzymaj piłkę”.
- Testy 60 kombinacji strzałów, wykorzystania zwodów, powtórek i zapisu oraz pełna runda 10/10 w rzeczywistej grze przeszły. Działanie multiplayer potwierdzone wcześniej na poziomie serwera i testów interfejsu; nadal potrzebna synchronizacja publicznego GitHub Pages i test dwóch fizycznych klientów.

## v31 — 31 grudnia 2026
- Dwa fikcyjne awatary uczniów: pełniejsze, bardziej zaokrąglone proporcje, stylizowane przekąski i cykliczna animacja jedzenia oraz niski, szczupły Bolek w eleganckim stroju, z dekoracyjnymi banknotami. Banknoty są rekwizytami, bez zbierania, waluty i wpływu na zapis. Dwa dialogi, trasy i galeria. Tryb ograniczonego ruchu zatrzymuje efekty.
- Testy profili, animacji CPU, nawigacji, galerii i dotychczasowych lekcji. Wszystkie postacie i wnętrza pozostają fikcyjne.

## v32 — 31 grudnia 2026
- Banknoty fikcyjnego ucznia spadają z kieszeni jako osobne rekwizyty. Po uderzeniu płasko w podłogę pozostają w stałym położeniu przez około 3 sekundy i znikają stopniowo; maksymalnie 8 naraz, bez zbierania, waluty i zapisu. Działa ograniczony ruch i galeria. Dialog odpowiada animacji.
- Testy trwałości położenia, opadania, usuwania, limitu obiektów i renderowania CPU przeszły.

## v34

- Fikcyjne studio kadry: 26 neutralnych postaci, w tym 13 chodzących awatarów, bez dodawania ruchu do świata.
- Ulepszone modele i animacje, ograniczony koszt renderowania, jakość Eco / Zrównoważona / Wysoka, adaptacyjna rozdzielczość i licznik FPS.
- Zachowane funkcje v33: katalog kadry, wyszukiwanie, karta i skrót do dyrekcji, pierwszeństwo rozmowy z nauczycielem.
- Publiczna wersja pozostaje fikcyjna i nie zawiera portretów prawdziwych osób.

## v35

- Polskie, syntetyczne głosy fikcyjnych postaci, rozmowy i napisy; regulacja głośności i możliwość odsłuchania wypowiedzi ponownie.
- Rozmowy uczniów w szkolnym świecie, reakcje podczas lekcji i animacja ust podczas mówienia.
- Materiały nagraniowe pochodzą z syntezy mowy, nie z nagrań ani naśladowania prawdziwych osób.

## v36 — 31 grudnia 2026 — naturalny ruch i czytelne twarze
- 24 chodzące fikcyjne postacie wybierają różne osiągalne cele, z pamięcią ostatnich miejsc, indywidualnym czasem postoju i prędkością, bez zapętlonego odbijania na czterech punktach. Ograniczony budżet planowania A*, sprawdzanie przeszkód i odstępów, omijanie oraz ponowne wyznaczanie trasy. Pozostałe postacie (np. apel, stołówka) zachowują funkcje.
- Zmiana lekcji wyznacza nowy cel właściwemu nauczycielowi zamiast teleportować go, a zmiana poziomu odbywa się po wirtualnych schodach. Lokalna symulacja fikcyjnego świata, nie odtwarza rzeczywistego planu i ruchu ludzi.
- Uzupełniono gestykulację twarzy o czytelne cechy modelu w trybie Eco i dokładniejszy detal w galerii; poprawiono awatar dyrektora, zachowując fikcyjną twarz, garnitur i okulary. W prywatnym wydaniu zachowano poprzednią kadrę i nazwiska, publiczne pozostaje anonimowe.
- Nagrania i sceny rozmów z v35, tryby grafiki, sterowanie, lekcje, multiplayer i zapisy pozostają kompatybilne. Testy obejmują długą symulację, schody, podchodzenie do rozmów i regresje twarzy.

## v38

- Usunięto lewitującą oprawę oświetleniową nad otwartymi wirtualnymi schodami, zachowując cztery sąsiednie oprawy i schody.

## v39 — 31 grudnia 2026 — Sylwester z Trójką
- Fikcyjna sala gimnastyczna udekorowana na Nowy Rok: złote 2027, balony, girlandy, konfetti i kula dyskotekowa. Statyczna, ograniczona geometria bez migania, wybuchów, nowych kolizji lub zmienionych dróg.
- Nowy panel imprezy dostępny z menu startowego, HUD i sali: trzy autorskie instrumentalne utwory taneczne (Korytarz disco, Północny błysk, Trójka odlicza), kolejka, wybór, pauza, głośność, automatyczne przyciszanie przy mowie NPC. Żadnego automatycznego uruchamiania ani zewnętrznej usługi muzycznej.
- Zegar rzeczywiście odlicza do 00:00 1 stycznia 2027 w Polsce (23:00 UTC 31 grudnia 2026), a po tej chwili wyświetla życzenia; osobna próba 10 sekund i konfetti szanują ograniczenie ruchu. Przycisk prowadzi do fikcyjnej sali z dekoracjami, nie teleportuje ani nie zeruje zapisów.
- 11 fikcyjnych uczniów (w tym 7 mobilnych) dołącza do parkietu przy aktywnej muzyce; trasy prowadzą do osobnych bezpiecznych punktów. Zmiana utworu zmienia tempo animacji tanecznej bez przestawiania postaci. Po zatrzymaniu muzyki wracają do zwykłego poruszania się.
- Poprzednie postacie, głosy, trasy, lekcje, multiplayer, zapisy i poziomy grafiki zachowane; pliki audio są lokalne i ładowane na żądanie.

## v40 — Arena koncertowa, 31 grudnia 2026
- Nowa całkowicie fikcyjna hala 31,6 × 30,4 m (około 961 m²), wysoka na 8,6 m, z ogromną sceną, diodową dekoracją 2027, trawersami, głośnikami, instrumentami, parkietem i przejściem pieszym. Dotychczasowa sala gimnastyczna pozostaje dostępna.
- Trzech fikcyjnych wykonawców i trzy oryginalne utwory w programie, zapowiedzi, płynny taniec i przycisk wejścia uruchamiający muzykę po kliknięciu. Przemowa i wspólny okrzyk o północy zachowane.
- Reflektory i miękkie kolorowe plamy z budżetem Eco/Balanced/High, respektowanie ograniczonego ruchu. Bez kolejnych map cieni i bez efektów poza halą.
- Test realnego planner’a: wejście, wyjście, zapis pozycji oraz dojście 11 tańczących uczniów i 2 prowadzących bez teleportacji.

## v49 — 1 stycznia 2027 — dopracowane otoczenie i finał koncertu
- Czytelniejsze wyposażenie sal, korytarzy, rekreacji i fikcyjnej hali koncertowej; poprawione materiały, oświetlenie, zadaszenie i scena. Zachowano dotychczasowe kolizje, drzwi, miejsca siedzące, lekcje, zapisy i trasy.
- Fikcyjna dekoracyjna animacja świateł nad halą trwa 42 sekundy, ma cztery etapy i podpisy; tylko gracz może opcjonalnie skierować widok na niebo lub scenę. W ograniczonym ruchu efekt jest statyczny; oryginalna przemowa, okrzyk, czas rzeczywisty i lokalna kolejka muzyki pozostają bez zmian.
- Optymalizacja renderera przez ponowne wykorzystanie danych cieni oraz wiązań buforów indeksów; zachowane tryby grafiki, płynność tras i wygląd klatek w testach.
- W fikcyjnej hali renderer może pominąć całkowicie zasłonięte przez pełną nieprzezroczystą ścianę fragmenty statycznej sceny; w przypadku braku pewności rysuje wszystko. Bez zmiany widoku, kolizji ani animacji.
- Po próbie gry poprawiono kontrast przycisków widoku i zamykania finału po najechaniu i naciśnięciu oraz wykończenie osłon okien w czterech fikcyjnych salach. Przejścia i kolizje pozostały bez zmian.

## v50 - natural everyday NPC conversations
- Replaced four meta phrases with existing natural Polish utterances in three fictional character types; the same bundled voices play the corresponding new words. Cosmetic banknote explanation is shown separately instead of spoken.
- All fictional/synthetic identity, source and educational-model notices remain present, and no assets or game geometry were changed.

## v51 - original neutral fictional formal avatar
- A new procedural adult facial design, entirely from generic anatomy: proportioned cheek/jaw, rounded eyewear with thinner frames, softer eyelid and lip tones, and hand-authored analytic skin shading.
- The distant renderer matches the eyewear style; the gallery and school use the same face model, with a tighter gallery portrait crop for the formal design. No real reference images, older likeness, identifying characteristics, personal data or voice media were used or changed.

## v52 - entirely fictional student cohort model catalogue
- Nine school-age studio groups from preschool through class VIII, with illustrative model counts, height-proportional fictional avatars and class name badges. The two established special pupils retain their original meshes and are marked class VIII.
- Existing anonymous and invented walkers represent all nine groups; no new walkers, room layouts, collision, attendance, schedules or real pupil lists are added. Catalogue-only examples use one reusable gallery preview slot.
- Fictional homeroom roles only for IV–VIII. No staff names or real grade-to-person assignments are used in these groups. The existing game, saved grades, playlist and multiplayer remain independent of the catalogue.

## v54 · Laboratorium ruchu
- W dzienniku ucznia znajdziesz trzy krótkie eksperymenty: zawracanie, siły w równowadze i zmianę siły między etapami. Przesuwasz czas, obserwujesz położenie wózka i odczytujesz prędkość ze znakiem. Trening nie wystawia ocen i nie zmienia zapisu.
- Szybki test lekcyjny po błędzie pokazuje słownie wybraną i poprawną odpowiedź. Przy zmianie części pełnej lekcji można dalej pisać w notatkach bez utraty miejsca kursora.
- W ćwiczeniach szachowych do przechodzenia między polami służą strzałki. Tab opuszcza planszę; Enter i spacja wybierają pole.
- Niezmienione napisy na pasku gry nie są ponownie wstawiane do strony przy każdym odświeżeniu HUD.

## v58 · Komfort gry i fikcyjne stroje
- Fikcyjna postać w sutannie z koloratką, książką i krzyżem; krótki krok i drobny ruch materiału, zwykła oraz daleka siatka 3D.
- Drobne interakcje dostępne bez dużego okna: siadanie, skorzystanie, wstanie i spłukanie z małym komunikatem, bez animowania prywatnych momentów. Nie zmieniono rozmieszczenia istniejących elementów.
- Gra nie zacina ruchu po puszczeniu dotyku poza kontrolką; ograniczono powtarzanie identycznych ustawień dźwięku i komunikatów. Nie obniżono ustawień jakości grafiki.
- W ćwiczeniach szachowych faktyczny mat wyświetla „Szachmat!” i prosi o wypowiedzenie tej kwestii przez dostępny głos syntetyczny, z uwzględnieniem wyciszenia i ograniczenia animacji.
- Hala ma spokojną sportową oprawę na zwykły dzień i odświętne dekoracje podczas celowo włączonej imprezy. Bez zmian przejść, kolizji, pojemności, danych postaci czy układu pomieszczeń.

## v59 · Pracownia przedmiotów
- Dziennik → Pracownia przedmiotów. Osobna rysunkowa mata z książką, piankową piłką i rośliną dekoracyjną. Widoczne dłonie, podniesienie, przesunięcie, odłożenie i delikatne animowane podrzucenie ku środkowi maty; lekkie odbicia piłki.
- Działa klawiaturą, myszą, dotykiem i przyciskami ekranowymi. Reset i powrót do dziennika bez zmiany zapisu, oceny lub XP. Animacja ma stałe kroki czasowe i respektuje ograniczenie ruchu.
- Wyłącznie samodzielna demonstracja wizualna: nie połączono przedmiotów z budynkiem, postaciami, wyposażeniem ani fizyką szkoły. Nic się nie uszkadza.

## v60 · Rozmowa własnymi słowami
- Podczas rozmowy z postacią można wpisać własne pytanie albo celowo uruchomić mikrofon na jedną krótką wypowiedź. Rozpoznany tekst można poprawić i zapytać ponownie. Gra nie słucha w tle i nie przechowuje treści. Przeglądarka może użyć swojego dostawcy rozpoznawania; dostęp do mikrofonu nie jest potrzebny do rozmowy pisanej.
- Lokalne reguły rozpoznają różne sformułowania, pozdrowienia, role, fikcyjne pseudonimy, samopoczucie, codzienne tematy, naukę i proste pytania uzupełniające. Postacie mają odmienne stabilne style i kilka wariantów. Gdy zabraknie odpowiedzi, proszą o wyjaśnienie zamiast wymyślać informacje. Nie jest to zewnętrzny chatbot ani nieograniczona sztuczna inteligencja.
- 131 przygotowanych odpowiedzi ma wszystkie trzy dotychczasowe ogólne głosy syntetyczne. Dodano 318 nowych nagrań z oryginalnego tekstu (lokalny Piper, bez nagrań użytkownika), wraz z napisami. Wyciszenie oraz ustawienia głosu nadal obowiązują; gdy rozpoznawanie mowy jest niedostępne, można pisać.
- Zamykanie, zmiana okna i ukrycie karty kończą nasłuchiwanie; spóźniona odpowiedź nie trafia do kolejnej rozmowy. Bez wpływu na zapis, ocenę i położenie gracza.

## Do przeglądu · dialogi i fikcyjna scena kapelana (baza v62)

- Rozmowy w języku polskim z indywidualnym stylem fikcyjnych rozmówców; nowe wypowiedzi korzystają z lokalnego tekstu lub syntezy urządzenia.
- Dobrowolna, niezależna scena krótkiej modlitwy i refleksji z wymyśloną grupą; bez ocen i danych osobowych.
- Dodatkowy neutralny fikcyjny wariant sylwetki w galerii; bez zmiany tożsamości istniejących postaci.

## Do przeglądu · ciągłość widoczności postaci

- Canvas 3D nie odrzuca postaci przy 45 m; dla odległych modeli korzysta z uproszczonej geometrii. WebGL odrzuca tylko pewne zasłonięcia przez widoczne nieprzezroczyste elementy. Wspólne konserwatywne granice uwzględniają animacje.
- Na granicy dwóch istniejących fikcyjnych widoków wejścia postacie pozostają ciągłe w otwartej strefie; nie zmieniono geometrii, kolizji ani zasłaniania ścianą.
- Lekko ulepszony niezależny neutralny model sylwetki w galerii; istniejące profile, portrety, kadra i lista NPC bez zmian.
- Testy regresji widoczności, klatek, ruchu i zmiany jakości oraz niezależne testy Canvas/WebGL.
