# Wieloetapowy rework Jutrzenki 3D

**Punkt odniesienia:** v15 (b44cc467881f8e90de4ae805170d1358b9054b57). To pierwsza sprawdzona iteracja, nie deklaracja gotowego produktu. Główny cel: spójny i wiarygodny wizualnie, łatwy w obsłudze fikcyjny symulator edukacyjny, z kodem, który da się testować i rozwijać.

## Decyzje architektoniczne

1. **Nie wymieniamy silnika dla samej nazwy.** WebGL 2 jest bazą wydania, WebGL 1 i Canvas pozostają ścieżkami awaryjnymi. Migrację do innego silnika rozważymy po porównaniu w izolowanym prototypie tych samych scen: jakość, koszt renderu, wielkość danych, kompatybilność i kompletność offline. WebGPU wymaga m.in. odpowiedniego kontekstu i wsparcia przeglądarki ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API)); Three.js ma tryb awaryjny WebGL 2, lecz konsekwencje migracji trzeba przetestować ([WebGPURenderer](https://threejs.org/manual/pages/webgpurenderer), [zarządzanie kolorem](https://threejs.org/manual/pages/color-management.html)). Nie nazywamy stylizowanej grafiki fotorealizmem.
2. **Lokalny backend logiczny, nie nowy serwer.** Obecna gra nie potrzebuje kont, sieci ani synchronizacji; logika domenowa i magazyn lokalny pełnią rolę zaplecza. Rozdzielamy reguły, stan, walidację, serializację i zapis. Zmiana zaliczenia lekcji wraz z przejściem do przerwy powinna być jednym przejściem domenowym i jednym zapisem. Nie obiecujemy atomowego compare-and-swap między kartami, ponieważ synchroniczny Web Storage go nie oferuje. W Web Locks/IndexedDB rozważymy osobne przejście asynchroniczne z odpowiednią migracją i stanem oczekującego zapisu, dopiero po pomiarach.
3. **Moduły zamiast wielkiego pliku sterującego.** Zachowujemy historyczne wejście `dist/index.html` oraz pojedynczy HTML dla użytkowników. Przenosimy odpowiedzialności do małych modułów z jawnym kontraktem wejścia i wyjścia, wprowadzając zmiany pionowymi przekrojami. Klasyczne skrypty są ładowane w kolejności z HTML; ruch, symulacja i widoki nie mogą wzajemnie zależeć od swoich elementów DOM. Nie zmieniamy formatu zapisów bez testu migracji.
4. **Spójna fikcyjna estetyka zamiast kopii rzeczywistości.** Kierunek: ciepłe współczesne wnętrza edukacyjne, szałwia, jasny kamień i dąb, grafit, akcenty dydaktyczne. Autorskie materiały/rośliny/meble, czytelne sylwetki i wyraz postaci. Wszystkie osoby, szkoła i rozkład są fikcyjne. Geometria wyglądu jest oddzielona od colliderów, identyfikatorów i pozycji interakcji. Wygląd nie może pogorszyć osiągalności ani czytelności.
5. **Powtarzalny cykl.** Audyt i plan z kryteriami → odseparowana implementacja → test jednostkowy i na wejściu użytkownika → niezależny review → pomiar względem ostatniego commita → integracja → GitHub CI. Żadnego force-pusha. Główna gałąź pozostaje zachowana, praca na dedykowanej gałęzi rozwojowej.

## Etapy (kolejność zależna od dowodów, a nie od liczby commitów)

| Etap | Główna wartość | Bramki ukończenia |
| --- | --- | --- |
| v16 — fundamenty | Wyjście z monolitów: moduły UI, sterowania i domeny; pojedynczy zapis ukończenia, pamięć GPU, rzeczywiste usprawnienia codziennej obsługi | Parzystość v15 stanu/zapisu dla dotychczasowych ścieżek, wszystkie 56 stacji osiągalne; test rozbicia czasu 15/30/60/120 Hz, poprawne odzyskanie kontekstu; desktop/offline/touch, bez zaniku fokusu; jawny status hosted CI |
| v17 — grafika i wiarygodność | Materiały, głębokość i oświetlenie, nowe bryły/profilowane oryginalne archetypy, referencyjna sala, galeria i fasada | Porównanie sześciu kamer, tryby eco/high, zachowany fallback, geometrię testujemy przed i po, bez wzrostu kosztu ponad uzgodniony budżet; ekspozycja i czytelność; wszystkie fikcyjne postaci |
| v18 — mechanika i przepływ | Spójny cykl dnia, nawigacja, komunikacja interakcji, zachowania postaci, praca w lekcji/powtórkach, mierzalne usprawnienia ergonomii | Testy pełnych cykli dnia, zachowanie starego zapisu, zerowa ponowna nagroda, brak wymuszonej straty danych, wolne/normalne odświeżanie; realne ścieżki wejścia |
| Hardening i wydanie | Integracja, przegląd i błędy z dowodami, performance i dostępność, reproducible artifact | Node + Chromium + w miarę dostępności drugi silnik, offline, stary zapis, dwie karty, pomiary na tym samym sprzęcie; jawne pozostałe ograniczenia |

## Konkretne dane z audytu v15 i kryteria

- Renderer: 4 126 pudeł sceny, 22 rekordy sal, 29 awatarów. W próbce z WebGL 2, 960×540, bez aktorów, 172 761 wierzchołków i 27 wywołań rysowania; statyczne bufory przy starcie ok. 10,36 MB. Wysoki LOD aktorów: 752 829 wierzchołków trójkątów, 213 564 różnych po normalizacji Float32. Cel: indeksowanie bez zmiany obrazu, ≥30% redukcji bajtów statycznych i ≥55% aktorów (o ile dowody pozwolą), bez pogorszenia ścieżki CPU lub utraty zasobów. Następny etap: spójne światło/materiale, nie puste obietnice FPS.
- Ruch: próbka 5 s przy 15 vs 120 Hz dawała 0,326 m różnicy pozycji i 0,0374 rad różnicy obrotu. 29 postaci po 30 s miało maks. ok. 1 m różnicy. Cel: stałe kroki z ograniczoną akumulacją, odtwarzalne ścieżki, neutralne wejście po pauzie; bez zmiany colliderów i żadnych danych rzeczywistych.
- Symulacja: 100/1 000/10 000/30 000 syntetycznych ocen ma ok. 20 KB/152 KB/1,49 MB/4,46 MB zapisu; mediana no-op save ok. 0,3/6,6/24/85 ms w Node. Cel: rewizja stanu i cache serializacji, nadal porównanie surowego zapisu. Nie zmieniamy wyników ani identyfikatorów. Osobno sprawdzamy przerwanie zapisu.
- UI: na 844×390 przycisk Start był poza pierwszym ekranem (y=412); na 320×568 wybór ćwiczenia w teorii y=891, niewielki overflow, pierwszy cel w atlasie y=559, plan dnia y=947. Cel: działający akt/lekcja/plan w pierwszym widoku przy typowych rozmiarach, czytelne grupy ustawień, stabilny focus i notatki w trakcie automatycznej zmiany fazy, 44 px głównych obszarów dotyku. Testujemy przy powiększeniu i orientacji poziomej.
- Jakość: v15 przeszedł 17/17 lokalnych Node i 4/4 lokalnych przeglądarkowych scenariuszy, lecz pierwszy test przeglądarkowy w GitHub Actions nie przeszedł: Chromium 158, timeout oczekiwania na widoczność #sheet-atlas po skrócie M. To rzeczywista luka w dowodach do zbadania i usunięcia, nie dowód, że cała gra działa bezbłędnie.

## Granice raportowania

Nie deklarujemy najlepszej gry na rynku, braku wszystkich błędów, fizycznego GPU/telefonu, safari czy pełnego WCAG, jeśli wykonano tylko kontrolowane testy programowe. Testy w chmurze służą porównaniom tego samego środowiska. Zmiana graficzna musi przejść rzeczywiste renderowanie i kontrolę świata, nie tylko screenshot z makiety. Każdy etap ma wyraźny punkt kontrolny i instrukcję odtworzenia.

## Aktualizacja kierunku po v16

W publicznym repozytorium pojawiły się niezależne zmiany z `main`. Dwie integracje w gałęzi rozwojowej zachowały większy skok, nowy posiłek i cztery dodatkowe fikcyjne postacie (33 awatary/59 stacji). Szczegóły: [UPSTREAM_INTEGRATION](UPSTREAM_INTEGRATION.md). Lokalny checkpoint v16.1 ma 26 zestawów Node i 7 scenariuszy przeglądarkowych; poprawka skrótu M z v16 przeszła też zdalny GitHub CI. Nie nadpisano `main`.

Przed dalszą zmianą shaderów odseparowany pomiar 0406732 wykazał koszt kolejki programowego GPU: w dwóch przebiegach bez bramki renderu 32–33 zaakceptowane klatki w oknie testu i 18,3–19,8 s późniejszego wymuszonego odczytu diagnostycznego po otwarciu menu. Wariant ograniczający WebGL 2 do jednego oczekującego fence przyjął 8 klatek, a odczyt trwał 0,33–0,78 s. Pomiar potwierdza zasadność ograniczania kolejki w tym środowisku, nie gwarantuje wydajności na fizycznym GPU. WebGL 1 nie oferuje tej samej gwarancji; zachowujemy ostrożniejszą kadencję. Symulacja nie może czekać na GPU.

Etap grafiki zawiera tylko jawnie zweryfikowany zestaw: oryginalne archetypy mebli i okien, spójne światło ograniczone do fikcyjnych sal, wykrycie krawędzi i czytelność etykiet. Przed kolejnymi zmianami oceniamy rzeczywistą liveness po zmianie jakości, kontekstu i ekranu, różnice CPU/GPU oraz wszystkie udostępnione scenariusze gameplay.
