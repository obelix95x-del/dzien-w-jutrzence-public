# Weryfikacja kandydata v16

Punkt kontroli: v15, `b44cc467881f8e90de4ae805170d1358b9054b57`. Plan dalszych iteracji: [REWORK_ROADMAP](REWORK_ROADMAP.md).

## Tożsamość wersji

Samodzielny HTML: **830 580 B**, SHA-256 `d43f0cdc0b2ef2769b700ad263a33622f2bb4a91e2189c0d92615836152e2057`. Niezależne pakowanie dało dokładnie te same bajty co zamrożony test. Historyczny katalog edukacyjny pozostaje byte-exact jako serializowany JSON (80 559 B); hash `61541c7862e986f83780a984c61d3faf5efb6854bc8492be5aaa24310b1d47a2`.

## Testy i pomiary

- 25/25 niezależnych zestawów Node; skrypty pomocnicze dwóch ścieżek UI nie są liczone jako osobne testy bez wykonania.
- Czyste `npm ci --ignore-scripts`, ścisłe `npm run check:types` dla 4 modułów katalogu, 0 znalezionych znanych podatności przez npm audit. Brak zależności wykonawczych.
- Kontrakty wejścia: wszystkie 23 skrypty klasyczne w kolejności z HTML, wszystkie style w wejściu, składnia kodu; katalog ładowany i walidowany w izolowanym kontekście bez DOM.
- Błąd ze zdalnego GitHub CI w v15: skrót M przed pierwszą klatką nie otwierał atlasu. Odtworzenie w rzeczywistym Chromium z kontrolowaną blokadą pierwszego RAF: v15 ignorował pierwsze M; v16 otwiera atlas po jednym M, bez oczekiwania na klatkę i bez powtarzania klawisza.
- Symulacja: 3 pełne pięciodniowe ślady API v15/v16 byte-exact dla starych metod. Nowe ukończenie planowej lekcji jest jednym zapisem (ocena, XP, frekwencja, praca domowa, przerwa). W rzeczywistej grze offline po 3 pytaniach dokładnie 1 zapis postępu; po odświeżeniu ta sama ocena i 12 XP. 1000 niezmienionych prób zapisu: 1000 kontroli raw, 0 ponownych serializacji i zapisów. W Chromium dla 10k syntetycznych ocen mediana takiej operacji 17,3 → 1,0 ms (nie pomiar całej gry).
- Ruch: identyczne pozycje, orientacja i stan animacji przy badanych regularnych i nieregularnych częstotliwościach klatek; 170 dojść, 61 przejść po schodach, 103 910 kroków zewnętrznych i 303 328 niezależnych kontroli kapsuły. Zachowanie celu przy poruszającej się postaci, kasowanie akumulacji podczas pauzy. Rzeczywisty desktop file:// w Canvas: ruch, dziennik, skok, dwa tryby WF.
- Renderer: na tym samym świecie A/B statyczne buforowane dane przy starcie 10 359 672 → 5 711 808 B (−44,9%), 16 obrazów referencyjnych WebGL 1/2 × 4 kamery × 2 ustawienia jakości identycznych pikselowo po zmianie indeksowania. Po wprowadzeniu świadomych zmian geometrii referencyjnej pracowni obraz nie ma być identyczny. Test rzeczywisty wymuszonej utraty i odtworzenia kontekstu: dokładny obraz przed/po w GL1 i GL2, 0 wyjątków. Zmiana wyglądu widoczna w Canvas i WebGL; niezmienione collidery, stacje, strefy, spawn, postacie względem v15.
- UI: 844×390 przycisk Start mieści się w pierwszym widoku (y=249 zamiast y=412); na 320×568 plan w dzienniku zaczyna się y=398 zamiast y=947, pierwszy cel w atlasie y=508 zamiast y=559, przyciski teorii y=298 zamiast y=891. Brak dawnego poziomego overflow teorii; zachowany ten sam węzeł notatki, tekst, focus i selekcja przy automatycznej zmianie etapu lekcji. Realne próby przerwania i kontynuacji.
- Profilowanie w programowym GPU SwiftShader wykazuje, że czas wysłania poleceń JS (<1 ms w badanych scenach) nie odpowiada czasowi wykonywania całej klatki GPU (rzędu sekund w tym środowisku). Dokumentowany osobny profil diagnostyczny, bez twardej bramki wyrażonej nieporównywalnym FPS.

## Bramka przeglądarkowa zamrożonej wersji — PASS 5/5

Chromium 158 ze SwiftShaderem oraz wymuszonym Canvas:

| Ścieżka | Wynik |
| --- | --- |
| Desktop HTTP | Pierwsze M przy zatrzymanym RAF, galeria, atlas, szybki test: 3 pytania, jeden zapis planowej lekcji, 1 ocena / 12 XP po reload/Continue, 54 lokalne żądania w dwóch załadowaniach. |
| Samodzielny offline HTML, emulacja dotyku | Analogiczny test, jeden zapis i dokładne wznowienie; 2 odczyty lokalnego dokumentu w dwóch załadowaniach. |
| Bezpośrednie file:// | WebGL 2, start, galeria, gra; 27 lokalnych żądań. |
| Canvas, dwie karty | Konflikt zapisów, ostrzeżenie i zachowany postęp oraz pozycja przy reload. |
| Canvas, nauka | Kontrolowana zmiana fazy z niezmienionym polem notatki, fokusem i selekcją, przerwanie i kontynuacja, fokus kolejnego pytania. |

W ścieżkach WebGL nie stwierdzono żadnego żądania zewnętrznego, nieudanego żądania, błędu JS ani błędu konsoli. W ścieżkach Canvas nie stwierdzono błędów JS ani konsoli. To wynik lokalnej zamrożonej macierzy, nie dowód ukończenia hosted CI dla nowego commita. Przy wolnym programowym GPU dopuszczono dłuższe oczekiwanie na nawigację (120 s), bez poluzowania kontroli pierwszego M ani testów funkcjonalnych.

## Zakres ograniczeń

Wydanie v16 to punkt kontrolny, nie końcowa modernizacja. Nie wykonano testów na fizycznym telefonie, sprzętowym GPU, fizycznym padzie ani pełnej weryfikacji z czytnikiem ekranu. Nie deklarujemy pokrycia Firefox/WebKit ani bezbłędności całej gry. Lokalna ochrona dwóch kart pozostaje optymistyczna. W close-up prototypu biurka zauważono drobną korektę estetyczną mocowania zaplanowaną na v17; nie zmienia kolizji ani mechaniki. Oświetlenie i mechanizm ustępowania NPC przygotowano jako osobne prototypy, **nie są częścią v16**.
