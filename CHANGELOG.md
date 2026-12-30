# Zmiany w projekcie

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
