# Zmiany w projekcie

Numeracja w pierwszej części dotyczy gałęzi reworku. Historyczne wpisy z gałęzi `main` zachowują własne numery wersji.

## v33 — wspólny fundament z aktualnym main, 31 grudnia 2026

- Kolejne prawdziwe scalenie: poprawiony fundament v29 (`98f980f`) i publiczny `main` v32 (`99639b2`, obejmujący v30 i v31). Zachowane obie genealogie, bez przepisywania historii.
- Nowe funkcje zespołu: ciągły dach, wykończenie ogrodu, minigry pamięciowa i piłkarska, dodatkowe wyszukiwanie Atlasu, opcjonalny wspólny spacer i rozwinięte fikcyjne animacje. Te same stabilne identyfikatory Kacpra i Bolka, bez powielania postaci.
- Tryb solo i plik jednoplikowy pozostają offline; połączenie sieciowe wyłącznie w publicznej wersji, z jawną akcją gracza. Brak kont i czatu; nie potwierdzono sesji między dwoma fizycznymi klientami w tym wydaniu.
- Weryfikacja nowej integracji: zobacz dokumentację v33; wyniki lokalne i zdalne wymagają osobnego sprawdzenia.

## v29 — wspólny fundament zespołu, 31 grudnia 2026

- Prawdziwy merge rework/v24 (`10f70d6`) oraz zespołowego v28 (`c5fb298`, obejmuje v27 `da18b05`), bez przepisywania historii żadnej gałęzi.
- Zachowane moduły ruchu, renderowania, postępu i interfejsu reworku; dołączone trening bez ocen, szlak nauki, nowe kontrolki galerii, fikcyjne animacje i postać Bolek oraz rozbudowany projektant.
- Strona katalogowa nadal ma działający odsyłacz do projektanta. Przenośny HTML informuje o osobnym pliku projektanta zamiast zawierać martwy link; pakowanie pozostaje powtarzalne, z kontrolą sum i źródłową wersją.
- Wspólny świat: 34 fikcyjne postacie, 61 stacji, 46 lekcji i 16 przedmiotów. Bieżące stany i postępy pozostają lokalne.

## v24 — następna integracja wyglądu i stabilności

- Równoległe zmiany `main` do `f5570d9…` (w tym v25 materiał/anatomia, v26 dwie pełniejsze postacie) scalamy z istniejącą historią reworku, z zachowaniem wcześniejszych autorskich strojów i limitu 30 tys. wierzchołków.
- Oddzielna poprawka klatki: przeniesienie starej oprawy pozostałej po wycięciu stropu pod górny sufit, zachowane semantyczne kolizje i świat.
- Ponownie zweryfikowane ograniczenie zgłoszeń aktorów GPU na fizycznej podstawie, tylko ze stojącą kamerą poza otworem. Identyczność kontrolowanych pikseli, markerów i zachowanie Canvas fail-open.
- Aktualizacja kondygnacji postaci edukacyjnych przed zbudowaniem Atlasu po zmianie fazy/odczycie, bez dodatkowych nagród i zapisu. Udoskonalenia dostępnego obrotu i cyklu życia galerii.

## v23 — scalenie nowych schodów, pięter i projektanta z main

- Zachowane równoległe zmiany do `5b08d9ef...`: nowe schody i fizycznie spiętrzone kondygnacje, rozszerzenie piętra, fasada, pokój nauczycielski, strój fikcyjnego dyrektora i niezależny projektant sali. Odrębny merge dwóch historii, bez usuwania istniejącego reworku.
- Ruch/planista zachowują stały krok i sprawdzanie kapsuły, teraz z kontrolowanym przechodzeniem pomiędzy trzema logicznymi strefami i ciągłą fizyczną pozycją. Stary format położenia zachowany, nieprawidłowe położenia bezpiecznie odtwarzane; regenerowana deterministyczna siatka dla nowych stref. Atlas jasno rozróżnia trasę pieszą pomiędzy piętrami i dozwolone szybkie przejście lokalne.
- Usunięta dodatkowa blokada na granicy schodów przy legalnym ruchu obok balustrady: promień kapsuły nadal ogranicza szerokość wejścia, oba rzeczywiste segmenty kolizji pozostają sprawdzane. Regresja sprawdza obie strony i trzy podziały czasu; HUD precyzyjnie rozróżnia dojście do schodów od marszu w klatce.
- Renderer pokazuje fizycznie ułożone kondygnacje z logicznych stref, zachowuje cykl życia GPU i fallback Canvas. Nowy układ przestrzenny pozostaje bez agresywnego pomijania postaci do czasu osobnego dowodu; nie stosujemy starego cull w błędnej podstawie współrzędnych. Zachowane autorskie dolne wnętrza, dopasowane znaki na piętrze oraz formalny strój dyrektora.
- Samodzielny projektant wyposażenia fikcyjnej sali: zachowanie danych przy błędach/konfliktach, jawna kopia/odtwarzanie, kontrola danych JSON i ID oraz starych wyborów, dostępne klawiatura/dotyk i alternatywa do przeciągania. Osobny artefakt projektu i niezależny magazyn od dziennika gry; brak automatycznego importu do świata 3D.

## v22 — wnętrza, małe ekrany i rozdzielenie kopii, 30 grudnia 2026

- Dwa spójne fikcyjne fragmenty świata: pierwszy odcinek korytarza z dopracowanymi szafkami, panelami i detalem sufitu; pracownia naukowa z autorskim reliefem edukacyjnym i rozpoznawalnym modelem mikroskopu. Nowe elementy mieszczą się w istniejących kolizjach lub bezpiecznych powierzchniach; wszystkie znaki, stacje, postacie i siedzenia zachowane. Odrębny test widoczności etykiet oraz zmierzone ograniczenie nowych trójkątów względem v19.
- Ustawienia grafiki mają krótkie czytelne polskie nazwy opcji, natywne kontrolki i responsywny układ. Wartości historycznego zapisu nie zmieniają się.
- Zamknięto wykrytoną w bezpośrednim parserze granicę: string jednoznacznie oznaczony jako surowa kopia nie może zostać potraktowany jako zwykły odczytywalny stan tylko dlatego, że zawiera również pola v2. Pierwotne dane pozostają chronione; nie zmienia to dotychczasowego akceptowanego formatu zwykłych kopii ani eksplicytnego inspektora surowej kopii.

## v21 — deterministyczna nawigacja i powtarzalne wydawanie, 30 grudnia 2026

- Statyczne siatki nawigacyjne generowane powtarzalnie z semantycznych colliderów, stref i parametrów kapsuły. Dekodowanie tylko potrzebnej kondygnacji, integralność przypadkowych uszkodzeń, kontrola wzajemności i podpis modelu geometrii/algorytmu; na brak/niezgodność bezpieczne obliczenie tej samej siatki w czasie gry. Żadne przeszkody nie zostały usunięte. Zachowana pełna zgodność tras i pozycji, a siatka nie zmienia się z samą dekoracją.
- Atlas i ustawienia jasno rozróżniają wyznaczenie trasy od opcjonalnego, jawnego szybkiego przejścia. Domyślne wcześniejsze zachowanie i klucz ustawień zachowane.
- Powtarzalna paczka z czystego commita: dwa identyczne buildy, manifest SHA-256 plików wejściowych i HTML, weryfikacja generatora nawigacji. CI po sukcesie może wystawić krótko przechowywany artefakt podglądu (bez wdrożenia). Po błędzie tylko zminimalizowany, walidowany raport i ewentualny zrzut z izolowanych, syntetycznych scenariuszy, bez profili, danych użytkownika i surowych logów.

## v20 — bezpieczne odzyskiwanie i interakcje, 30 grudnia 2026

- Odrębny eksport chronionych surowych tekstów (obie historyczne pozycje) oraz bieżącej sesji. Jawny podgląd odczytywalnej kopii, rozpoznanie ograniczeń i potwierdzona próba zastąpienia. Nieczytelne/nowsze dane nie są automatycznie usuwane ani rozpoznawane na siłę; nieaktualny wybór pliku nie może zastąpić nowszego stanu. Brak obietnicy atomowej transakcji Web Storage lub zachowania bajtów dyskowych.
- Typowane moduły niezależnego kontrolera aktywności i odzyskiwania zapisów; jawny cykl otwarcia/zamknięcia, stare callbacki nie zmieniają postępu, nauka i aktywności pausing przy zmianie dokumentu, czytelniejszy fokus.
- Lokalny bank nauczycielski podpowiada wyłącznie nazwy istniejących pytań ogólnych, gdy dotychczasowe dopasowanie nie daje wyniku. Nie podpowiada gotowych wyników z 32 konkretnych zadań i nie nalicza XP od samego wyszukania; użytkownik jawnie wybiera przygotowane pytanie. Nie zmieniono dotychczasowych 112 treści i odpowiedzi.
- Dziennik pobiera ograniczoną listę 12 dostępnych zadań i 3 ostatnich zakończonych; wszystkie historyczne dane zachowane. Wycofany temat nie zasłania dostępnych zadań ani nie pozwala na fałszywe zaliczenie. Widoki stanu są tylko do odczytu, wybór ponownie sprawdza aktualny stan, dzień/przerwę i tryb; kamera resetowana jedynie po rzeczywistym przejściu nowego dnia.
- Poprawione strefy akustyczne: proceduralne odgłosy dziedzińca, ogrodu i korytarzy korzystają z identyfikatorów stref, zachowane kroki wewnętrzne/zewnętrzne. Odroczony efekt nie wraca po pauzie lub wyciszeniu.
- Dodatkowe ścisłe kontrakty typów mechanizmu widoczności oraz analityczne sprawdzenie wybranych kolorów i przezroczystości. Niezmienione zachowanie dowodu cull v19.

## v19 — modele, fasada i konserwatywne renderowanie, 30 grudnia 2026

- Autorska geometria 33 fikcyjnych awatarów: dłonie i kontakt rekwizytów, głowy, oczy, włosy, matowe materiały i subtelny ruch głowy. Trzy wybrane profile z ciągłą konstrukcją paneli ubioru i poprawionym kształtem. Wszystkie trzy LOD oraz modele kontrolne zweryfikowane rzeczywistą galerią.
- Dwie tablice przy wejściu w czytelnych miejscach, niewielka zintegrowana mata. Identyfikatory stacji, postaci i zachowanie kolizji bez zmian.
- Konserwatywne pomijanie niepotrzebnego rysowania postaci na CPU przed zgłoszeniem GPU (frustum oraz pełna zasłona przez pojedynczą, rzeczywiście rysowaną nieprzezroczystą ścianę). Przy siedzeniu, kucaniu, skoku, niepewnej pozycji lub galerii zachowana ścieżka bez tej optymalizacji. Brak zmian stanów i znaczników. Identyczne piksele w kontrolowanym porównaniu cull-off/on; pierwsze pojawienie wcześniej niewidocznego modelu może kosztować więcej.
- Liczniki rysowania dotyczą ostatniej przyjętej klatki i aktualnego piętra, nie FPS. Nie dodano globalnego cache ani workera bez potwierdzenia rzeczywistej korzyści.

## v18.1 — spójność planu, 30 grudnia 2026

- Skrócony plan w dzienniku czerpie status i frekwencję z tego samego modelu co pełny dzień. Ukończona lekcja w fazie przerwy nie jest już błędnie „Przed Tobą”; widać „Ukończono”, a niezrealizowana miniona lekcja pokazuje „Minęło”. Tryb swobodny oznacza aktywny etap jako „Wstrzymano”.

## v18 — domena, prowadzenie i nauka, 30 grudnia 2026

- Domena, kodek, magazyn i selektory dziennika wydzielone z fasady symulacji. Wspólny cykl dnia, nagród i zapisu pozostaje zgodny z v2; poprawiono wykrywanie sprzecznych danych i testy migracji. Lekki widok bieżącego dnia nie wymaga sortowania całej archiwalnej historii.
- Dziennik umożliwia rozpoczęcie aktualnej planowej lekcji bez ruszania kamery, a przemieszczanie się jest odrębnym, dobrowolnym sposobem dotarcia. Opcjonalne przerwy i powrót do nauki nie naliczają ukrytych nagród. Pełny tok lekcji i quizy korzystają z tych samych identyfikatorów oraz reguł zaliczenia.
- Powtórki mają niezależną kolejność odpowiedzi (Fisher–Yates), bez modyfikacji katalogu i poprawnej odpowiedzi; kontrola nieaktualnych callbacków i ponownych kliknięć. Ścisłe typy modułu quizu.
- Wydzielone obliczenia geometrii oraz deterministyczne planowanie nawigacji, indeks przestrzenny i ograniczona praca przygotowawcza. NPC zwalniają/ustępują przy graczu bez dodawania nieprzewidywalnych solidnych koliderów. Zachowane stacje, reguły kolizji, kucanie i 67 dostępnych miejsc siedzących.
- Przed integracją zachowano równoległe zmiany main jako v17.1 ze sprawdzonymi klawiaturą/dotykiem, kucaniem i siadaniem. Nie zmieniano identyfikatorów stacji ani istniejących danych lekcji.

## v17 — światło, geometria i płynność, 30 grudnia 2026

- Kolejka klatek WebGL 2 ma maksymalnie jeden oczekujący fence przy normalnym renderowaniu live, bez blokowania logiki ruchu. Następna dostępna klatka pokazuje aktualny stan, nie kolejkę starych klatek. Zmiana rozmiaru bufora po zakończeniu poprzedniej klatki; WebGL 1 stosuje ostrożną kadencję bez takiej samej gwarancji kolejki.
- Wspólny lokalny model oświetlenia sal dla WebGL i Canvas; lampy i okna ograniczone do własnej fikcyjnej przestrzeni/piętra, nie uwzględniamy dekoracyjnego szklenia fasady jako lampy w innej sali. Delikatny gradient jasności oraz spójniejsze odcienie wnętrz bez deklarowania fotorealistycznego GI.
- Rozszerzony autorski zestaw mebli i okien: 3 przykładowe pracownie, zróżnicowane korony i pnie drzew, czytelniejsze tablice i etykiety, mocowania i stoliki w spójnej stylistyce. 33 fikcyjne postacie, 59 stacji, zachowane collider, rozkład i zapisy.
- W HUD aktualny kierunek, czytelne informacje o trasie i nazwane regiony. Skok i bieg mają niezależne obszary dotykowe, dostępne nazwy zawierają widoczną etykietę. Podczas utraty grafiki fizyczne poruszanie zostaje wstrzymane, dziennik pozostaje dostępny; po odtworzeniu wznowienie dopiero po przyjętej klatce. Wstrzymanie sterowania i lekcji przy ukryciu oraz BFCache.
- Ścisłe typy UI core/shell oraz katalogu; osobna kontrola dostępności axe (z ograniczeniami automatycznego testu), rozszerzony profil GPU oraz realne scenariusze obsługi WebGL 1/2 i Canvas.
- Scalone nowsze zmiany `main` (większy skok, fikcyjna kadra, posiłki i dodatkowy fikcyjny uczeń) z zachowaniem wcześniejszych fundamentów. Sprawdzone pojedyncze naliczenie punktów i zachowanie danych przy odmowie zapisu.

## v16 — fundamenty i referencyjny przekrój, 30 grudnia 2026

- Klasyczne moduły `ui-core`, `ui-shell`, `ui-journal` i `ui-learning` izolują cykl życia, widoki i naukę od kompozycji w `main.js`. Osobne style dziennika i lekcji pozostają obsługiwane w jednym pliku offline.
- Przebudowany dziennik, grupy ustawień i atlas z kategoriami, lepszy pierwszy ekran przy małym i poziomym widoku. Zachowanie notatek i kursora przy zmianie fazy, logiczne przenoszenie fokusu kolejnego pytania oraz potwierdzenie przerwania.
- Regresja wykryta przez GitHub CI: skrót M był ignorowany przed pierwszą klatką. Obsługa skrótu i jawna gotowość wejścia niezależne od RAF; deterministyczny test przy zatrzymanym pierwszym RAF.
- Czyste przejścia domenowe z kopiowaniem tylko zmienionych gałęzi, niezmienny stan, oddzielony kodek i port magazynu. Zaliczenie planowej lekcji, frekwencja, XP, praca domowa i przerwa w jednym zapisie. Cache serializacji usuwa ponowną serializację niezmienionego dużego dziennika, zachowując kontrolę surowych danych.
- Stały krok 120 Hz gracza i 60 Hz NPC z ograniczeniem nadrabiania czasu, jednokrotnym pobieraniem wejścia pada i resetem na zmianę ekranu. Moduł matematyki ruchu oddzielony od sterownika.
- Indeksowane bufory GPU z dokładnym zachowaniem atrybutów Float32 i podziałem indeksów UInt16. WebGL 1/2, Canvas fallback i odbudowa zasobów pozostają. Na tej samej scenie bazowej pomiar A/B: ok. 44,9% mniej bajtów statycznych buforów inicjalizacji; 16 porównań obrazów identycznych pikselowo.
- Referencyjna fikcyjna pracownia z oryginalnym umeblowaniem, głębią ram okiennych, motywami dydaktycznymi i ograniczonym profilem zaokrąglonego brzegu/okrągłych nóg. Bez zmiany identyfikatorów, kolizji, położenia stacji i liczby awatarów.
- Ścisły checkJs TypeScript 7 dla czterech modułów katalogu, jawne kontrakty typów i test ładowania wszystkich skryptów/stylów. Brak zmian treści i odpowiedzi 46 lekcji względem v15. Profile diagnostyczne rozdzielają czas wysłania poleceń JS od pomiarów programowego GPU; nie stanowią pomiaru sprzętowego FPS.
- Praca trwa etapami: następne eksperymenty oświetlenia i zachowania NPC pozostają poza tym checkpointem do osobnej weryfikacji.

## v15 — modernizacja fundamentów, świata i rozgrywki, 30 grudnia 2026

### Grafika i świat
- Rozdzielone stałe bufory świata od poziomów szczegółowości roślin; cache układów atrybutów WebGL 2/WebGL 1 z rozszerzeniem VAO. Zwalnianie tymczasowych zasobów mapy cieni i odbudowa po utracie kontekstu.
- Spójniejsze oświetlenie w trybach eco/high, filtrowanie wzoru podłogi, łagodna mgła, cienie kontaktowe i niebo osadzone w świecie.
- Fikcyjna fasada z ciągłymi połaciami dachu, emblematem Jutrzenki, urozmaiconą zielenią, dekoracjami wnętrz i odświeżonym studiem galerii. Stylizowane 29 postaci z bardziej naturalną postawą, detalami ubioru i spójnymi sylwetkami na trzech LOD.

### Rozgrywka i interfejs
- Prowadzenie wykorzystuje ponownie zweryfikowane odcinki trasy zamiast ciągłego wyznaczania jej od zera; poprawki sterowania dotykiem, padem, skokiem i ograniczonego ruchu.
- W ćwiczeniu fizycznym można zatrzymywać animację i przechodzić krok po kroku. Cztery warsztaty mają podsumowanie odpowiedzi i ponowną próbę wyłącznie błędnych zadań, bez wielokrotnej nagrody XP.
- Nowy ekran startowy, HUD i dziennik z pięcioma zakładkami, wyszukiwany atlas i filtrowanie piętra, wspólne zasady klawiatury, responsywności i komunikatów.
- Katalog nauczania ma niezmienne indeksy przedmiotów, lekcji i pytań; lokalny bank pomocy korzysta ze skompilowanych aliasów bez generowania odpowiedzi.

### Niezawodność
- Ochrona nieczytelnych i przyszłych formatów zapisu, zachowanie kopii v1, sprawdzenie surowych wartości przy zapisie i wykrywanie konfliktu kart. Nie jest to atomowa blokada synchronicznego Web Storage.
- Komunikaty o wyniku w bieżącej sesji przy braku możliwości trwałego zapisu, również w ekranach ukończenia lekcji, pracy domowej i powtórki.
- Zegar odporny na cofnięcie czasu, ograniczenie liczby aktywnych efektów audio, zatrzymywanie efektów po ukryciu karty, ograniczenie niepotrzebnych klatek w nieruchomym menu i galerii.

### Budowanie i QA
- Pakowanie HTML z rzeczywistej listy skryptów wejścia, walidacja lokalnych zasobów, atomowy zapis pliku wynikowego i SHA-256; nadal bez zależności wykonawczych.
- Automatyczne zestawy geometrii, logiki, nawigacji, zapisu, zasobów i pakowania; test przeglądarkowy również przez plik offline z emulacją dotykową. Jedyna zależność deweloperska to wersjonowany Playwright Core. Workflow GitHub Actions nie wdraża aplikacji.
- Zachowano wszystkie 16 przedmiotów, 46 lekcji, 156 pytań oraz 56 stacji i 29 fikcyjnych awatarów. Testy nie zastępują prób na rzeczywistym telefonie, sprzętowym GPU, z padem ani z czytnikiem ekranu.

# Publiczna wersja 13

Pełna mechanika edukacyjna i 29 fikcyjnych postaci. Samodzielna konfiguracja bez rzeczywistych nazwisk, nazw placówek, źródeł kadrowych i danych realnych lokalizacji.

## v14 — plac zabaw, ogród i skok, 30 grudnia 2026
- Dopracowane dekoracyjne huśtawki i zadaszenie, płynniejsza wizualna zjeżdżalnia, kolorowa nawierzchnia, oznaczenia, ławka i malowana gra w klasy. Fikcyjne elementy rekreacyjne z zachowaną kolizją i interakcją.
- Ciągły fikcyjny spacer wokół wymyślonego budynku, alejki, ogród, drzewa, ławki i dekoracyjne mozaiki. Dodatkowy punkt odpoczynku w dzienniku. Bez odtwarzania rzeczywistych przejść ani układu szkoły.
- Skok: Spacja, przycisk dotykowy Skok lub B/○ na standardowym padzie. Krótki łuk kamery wraca do poziomu gruntu; nie przechodzi przez przeszkody. Pauza i zmiana miejsca zerują skok.
- Testy regresji 46 lekcji, 56 interakcji, zapisu; 1608 próbek nieblokowanej pętli spacerowej i kontrola skoku, resetu, klawiatury; podgląd placu oraz ogrodu w chmurowej przeglądarce.

## Równoległa historia gałęzi `main`

Poniższe oryginalne numery nie oznaczają wersji pakietu reworku.

### v15 - Higher jump
- Camera hop: 0.80 m (previously 0.36 m), 0.86 s (previously 0.62 s). Collisions and reduced-motion mode preserved.
- Added regression checks for hop height, landing and reduced motion.

### v16 - Canteen and support staff
- Three fictional adult models, two walkers, staff badges, meal choices and break credit.
- Added regression checks for all new actors and activities.

### v17 - Fictional student
- Original student model, broader build, walking and friendly school dialogue. No real likeness.

### v18 - Crouch
- Hold C/Ctrl or X on a controller; touch toggle. Lower camera, slower speed and unchanged collisions. Tested keyboard, simulated controller, pause and reduced-motion behavior.

### v19 - Furniture seating
- 68 local seating positions; E/F sit and stand, preserve safe standing pose and collision boundaries.
- Tested chairs, benches, both floors, input and safe return.

### v20 — 30 grudnia 2026
- W fikcyjnym modelu: pięć sal dydaktycznych na parterze i pięć na piętrze, przeniesione trzy pracownie; 16 przedmiotów i 46 lekcji bez zmian. Pokój nauczycielski z wyposażeniem i interakcją na piętrze. 87 miejsc siedzących.
- Rzeczywiste przechodzenie po 24 stopniach z płynną zmianą wysokości. Bez teleportacji między piętrami w normalnej nawigacji, także przy prowadzeniu G; zapis pozycji na schodach działa. Układ jest wymyślony na potrzeby gry, nie odzwierciedla prawdziwego budynku.
- Test stairs.cjs: wejście, zejście, ciągłość ruchu klawiaturą, automatyczne prowadzenie, obie kondygnacje, pokój kadry i zapis. Testy release, seating, outdoors, crouch, support-staff, gallery i modeli przechodzą.

### v21 — 30 grudnia 2026
- Właściwe piętro nad parterem w jednym fikcyjnym budynku, bez bocznego skrzydła z przejściem. Schody w środku głównego holu, otwór w stropie i balustrady. 24 stopnie i ciągła wysokość kamery, zachowane 5+5 sal i pokój kadry.
- Logiczne warstwy kolizji mają wspólną fizyczną przestrzeń 3D; przejście między nimi bez skoku położenia widocznego dla gracza. Nawigacja G, zapis pozycji na schodach, siadanie i ruch postaci sprawdzone.
- Browser: zweryfikowano elewację dwóch kondygnacji, podejście od przodu, wejście W na piętro i zejście S. Test stairs.cjs potwierdza ciągłość fizycznej pozycji, obie strony i ochronę otworu.

### v22 — 30 grudnia 2026
- Wewnętrzna klatka schodowa przeniesiona na koniec fikcyjnego korytarza, wejście do holu i pierwsze sale wolne. Piętro pozostaje nad parterem. Dłuższy górny korytarz i podest, dwie spokojne strefy wspólne, 5+5 sal dydaktycznych, 89 miejsc do siedzenia.
- Zachowane 24 stopnie, chodzenie bez widocznego skoku pozycji, zejście i nawigacja G z górnego podestu. Testy schodów, sal, siedzenia, dziennika, postaci i terenu przechodzą; w przeglądarce sprawdzono przejście od frontu na koniec korytarza, wejście W i dojście do pokoju nauczycielskiego.

### v23 — 30 grudnia 2026
- Odświeżona, inspirowana przesłaną fotografią fikcyjna elewacja: jasny tynk, przygaszone łososiowe akcenty, ciemne pokrycie dachu, ozdobny lewy szczyt i wyższy prawy blok z płaskim dachem. To interpretacja wyglądu, nie wierna rekonstrukcja rzeczywistej szkoły.
- Zmiana wyłącznie graficzna, zachowane dwa piętra, schody na końcu korytarza, wyposażenie, lekcje, wszystkie interakcje i zapis. Testy release, stairs, seating, outdoors oraz wejście do holu w przeglądarce przechodzą.
- Samodzielny projektant fikcyjnej sali pod `/projektant.html`: wyposażenie, obrót, przeciąganie, siatka, cofanie, lokalny zapis i eksport JSON. Nie odwzorowuje rzeczywistych planów budynków ani dostępu.

### v24 — 30 grudnia 2026
- Fikcyjna postać dyrektora otrzymała elegancki granatowy garnitur o luźniejszym kroju, jasną koszulę, bordowy krawat 3D i brązowe buty; zachowano dotychczasowe fikcyjne rysy postaci i okulary. Nie odtworzono czyjejś twarzy. Nowy opcjonalny element garderoby jest widoczny w modelu gry i galerii.
- Zweryfikowano model w galerii przeglądarkowej, testy geometrii i lekcji. Bez zmiany wnętrz, mechanik lub zapisu.

## v25 — 30 grudnia 2026
- Wszystkie 33 fikcyjne postacie korzystają z odnowionej, gęstszej geometrii twarzy, oczu, nosa, ust i policzków, indywidualnych proporcji oraz 16 autorskich syntetycznych map materiału skóry. Mniej plastikowe światło, większy poziom detalu z bliska. Nie odwzorowuje wizerunków prawdziwych osób; modele nadal są stylizowane.
- Galeria otwiera się w zbliżeniu twarzy i ramion. 33 profile, 132 testowane widoki, osobne testy galerii, materiałów, lekcji i zapisu przeszły. Nie badano FPS na komputerze użytkownika.

## v26 — 30 grudnia 2026
- Dwie fikcyjne postacie uzyskały pełniejsze, naturalne proporcje: większa objętość tułowia, bioder i talii oraz dopasowanie ubrań. Pozostałe profile, twarze, lekcje i zapis bez zmian.

## v27 — 30 grudnia 2026
- Dodano katalog treningowy: wszystkie 46 tematów dostępne bez ocen, zmiany XP i upływu dnia, z wyszukiwaniem oraz filtrem przedmiotu. Osobne 46 ćwiczeń z podpowiedziami i rozwiązaniami.
- Cztery cele Szlaku nauki, rekomendacja kolejnego działania i odzyskiwanie poprzedniej lokalnej kopii przy uszkodzeniu zapisu.
- Dopracowane oświetlenie, niebo, materiały oraz obniżenie kosztu grafiki; płynny obrót i regulacja przybliżenia galerii, detale odzieży fikcyjnych awatarów w ujęciach bliskich.
- Projektant fikcyjnej sali: trzy autorskie aranżacje, materiały podłogi, wygodniejsze sterowanie dotykowe, cofanie i bezpieczniejszy import. Dostępny bezpośrednio ze strony startowej.
- Poprawione mobilne przyciski, układ interfejsu i nawigacja klawiaturą. Zachowana fikcyjna geografia, anonimowość postaci oraz kompatybilność poprzednich zapisów.

## v28 — 30 grudnia 2026
- Fikcyjne awatary mogą trzymać trzy autorskie modele przekąsek (chipsy, frytki, burger) podczas przerw; ruch ręki i łokcia płynnie podnosi rekwizyt, a ograniczenie ruchu zatrzymuje animację. Galeria umożliwia neutralny podgląd u każdej postaci.
- Dwa fikcyjne awatary uczniów: Kacper (zachowany stabilny identyfikator) i nowy Bolek z elegancką garderobą. Dane osobowe, autentyczne wizerunki i plany rzeczywistej szkoły nie są częścią gry. Bolek otrzymał również dekoracyjny efekt opadających fikcyjnych banknotów; podgląd w galerii jest opcjonalny.
- Przerwy na przekąskę nie zmieniają ocen, XP, zapisu ani zachowania pozostałych postaci.


### Dalsza równoległa historia `main` v27–v32

Poniżej zachowane historyczne opisy i wyniki podane przez zespół w `main`; nie oznaczają niezależnej weryfikacji v33 ani aktualnego statusu wdrożenia.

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
