# Weryfikacja v17 – grafika, kolejka renderowania i dostępność

Punkt odniesienia do porównań: scalone `0406732aea6f6213d90371ecaa988bc1834760f4`, czyli oba checkpointy rozwoju i najnowsza uwzględniona zmiana fikcyjnego ucznia z głównej gałęzi. Zachowano historię i 33 postacie / 59 interakcji. Dokładna samodzielna wersja v17: 861 788 bajtów, SHA-256 `797302ac6ce26ef13b07f7be8a434ca458cceaf9a830679cbf3076ed46a4dfd3`.

## Kontrolowane porównanie kolejki GPU

Chromium 158 + SwiftShader, 720×480, balanced; nie zmieniono świata, modeli, stylów, gracza ani symulacji między wariantami, nie wykonano diagnostycznego odczytu pikseli przed otwarciem menu; po dwa przeplatane przebiegi każdego wariantu.

| Pomiar | Bez bramki renderu | Z kolejką ograniczoną do jednego fence |
| --- | --- | --- |
| Zaakceptowane klatki w oknie testowym | 33 / 32 | 8 / 8 |
| Odroczone próby | nie dotyczy | 237 / 239 |
| Maks. oczekujące fence | nie dotyczy | 1 |
| Odczyt diagnostyczny po otwarciu menu (proxy opróżnienia kolejki) | 18,31 / 19,80 s | 0,783 / 0,327 s |
| Zdarzenie M do otwarcia panelu | 44,2 / 109,5 ms | 26,0 / 42,3 ms |
| Błędy strony / porażki fence | 0 / nie dotyczy | 0 / 0 |

Ograniczenie kolejki skutecznie zmniejsza nadmierne wysyłanie klatek w tym programowym środowisku. To miara kontrolowanego odczytu i kolejki (mediana ok. 19,05 → 0,555 s), nie pomiar FPS ani gwarancja szybkości fizycznego sprzętu. WebGL 1 ma konserwatywną kadencję, a nie gwarancję dokładnie jednego oczekującego fence.

Weryfikacja faktycznego WebGL 2: przy odroczonej klatce rozmiar bufora pozostał 345 px i zmienił się na 518 px dopiero po przyjęciu nowej klatki, menu nie renderowało bez zmian, zmiana jakości skutkowała odświeżeniem, wymuszone zdarzenie utraty i odtworzenia kontekstu zachowało jakość/ograniczony ruch. Galeria po szybkiej zmianie ustawień przyjęła najnowszy stan, po utracie wznawiała po przywróceniu i zwalniała zasoby po zamknięciu. Zmiana widoczności badana też kontrolowanym zdarzeniem, ponieważ headless nie faktycznie ukrył karty.

## Oświetlenie i geometria

- 22 fikcyjne strefy pokrycia: 18 wnętrz, 4 zewnętrzne, 36 lamp i 34 prawidłowe źródła okienne; usunięto 7 dekoracyjnych przeszkleń fasady z obliczeń światła niewłaściwego piętra. CPU i GLSL korzystają ze wspólnej klasyfikacji źródeł. Testy granic wnętrza, piętra, okna, kanałów i lamp.
- 4 531 visual boxes vs 4 224 w v16 referencyjnym atelier, 78 profilowanych elementów i 3 568 ich trójkątów, 105 roślin, 204 szyldy/etykiety. Szacunek surowych trójkątów balanced 79 264 vs 73 652, ok. +7,6%; wszystkie kolizje, strefy, stacje i aktorzy niezmienieni w transzy wizualnej.
- Rzeczywiste porównania 7 ustalonych fikcyjnych scen na tej samej wersji renderer B: WebGL 2 / Canvas × wariant wejściowy / nowa geometria, 28 ujęć. Skorygowano zauważone na przybliżeniu uchwyty mebla i nachodzące etykiety w pracowni językowej. Dalsza kontrola dopracowanej sceny językowej i podejścia do stolika w obu backendach. Osobny rzeczywisty wymuszony WebGL 1: scena językowa i galeria nowego fikcyjnego ucznia, bez błędów GL.
- Nie deklarujemy fotorealistycznego oświetlenia globalnego ani rzeczywistych materiałów fizycznych; to autorski, stylizowany model spójnego światła wnętrz.

## Sterowanie, interfejs i dostępność

- Utrzymane wyliczanie ruchu przy odroczonych klatkach: kontrolowany test 60 przyjętych vs 1 przyjęta + 59 odroczonych dawał tę samą pozycję 3,150003 m, tyle samo pętli gracza i odczytów pada. Menu nie przesuwa gracza, klatki zatrzymane nie zwiększają symulowanego kroku ponad limit.
- Poprawiono rzeczywistą lukę: podczas utraty renderowania gracz mógł nadal iść z niewidoczną sceną. Stan zawieszenia blokuje fizyczne wejście, nie blokuje dziennika; po odtworzeniu grafiki sterowanie wraca dopiero po przyjętej klatce i po wyczyszczeniu starych naciśnięć. Wspólne wstrzymanie sterowania i zegara przy ukryciu/pagehide; kontrolowany test pagehide-only przy niezerowym zegarze zatrzymał go na czas 1,5 s.
- HUD: faktyczny czytelny kierunek, osobne etykiety i dostępne nazwy Bieg/Prowadź, named regions. 4 rzeczywiste widoki 1120×700/320×568/390×844/844×390 i tekst 200%, bez nakładania na środek lub przejmowania dotyku. Testy dotyku to emulacja w desktopowej przeglądarce.
- Typy: TypeScript strict checkJs sześciu oddzielnych modułów i dwóch opisów deklaracji, bez kompilacji gry do innego formatu. Test struktury ładuje 25 jawnie uporządkowanych klasycznych skryptów i sprawdza wszystkie style. Nowy dev-only axe bada wybrane 26 aktywnych ekranów; wyniki automatyczne nie oznaczają zgodności WCAG.

## Granice tego etapu

Dalsze moduły domeny, asystent planu dnia, prewarm siatki nawigacji, miękkie ustępowanie awatarów i bezpośrednia ścieżka edukacyjna są przygotowywane oddzielnie. Warianty eksperymentalne nie są zaliczane do v17. Sprzętowy GPU, fizyczny telefon i kontroler oraz pełny test czytnikiem ekranu wymagają osobnego sprawdzenia.

## Bramki zamrożonego wydania

- 30/30 zestawów Node; czyste `npm ci --ignore-scripts`, `npm run check:types` bez diagnostyki.
- 8/8 rzeczywistych ścieżek Chromium 158: HTTP WebGL 2 i samodzielny dotykowy WebGL 2 (pierwsze M, atlas, quiz 3 pytania, jeden zapis, dokładne wznowienie 1/12/1); bezpośredni file:// WebGL 2; wymuszony rzeczywisty WebGL 1 file:// (start, galeria, uruchomienie świata); w Canvas dwie karty konflikt, lekcja z notatką/focus, sterowanie touch + posiłek + ruchoma postać i uczeń + reload, odmowa trwałego zapisu posiłku. W 4 ścieżkach WebGL odpowiednio 60/2/30/30 lokalnych żądań, w czterech Canvas 210; w obu grupach 0 błędów JS/konsoli/nieudanych żądań i zewnętrznych żądań w badanym zakresie.
- Axe-core 4.14.1 zbadane 26 stabilnych stanów w desktopowym i małym dotykowym układzie samodzielnego HTML: 0 wykrytych naruszeń (w tym 0 serious/critical); 94 wyniki wymagają ręcznej oceny, przede wszystkim kontrast nad złożonym tłem/canvas. To nie jest certyfikat zgodności WCAG.
- Również rzeczywisty desktopowy Firefox 162.0.1: 2/2 odrębne ścieżki na dokładnym v17 (HTTP i samodzielny offline z wymuszoną izolacją sieci), obie faktycznie wybrały Canvas 3D. Galeria, klawiatura, trzy pytania i trwałe wznowienie jednej oceny/12 XP po przeładowaniu; HTTP 60 lokalnych obserwowanych żądań, dla file:// Firefox nie emitował zdarzeń żądań w tym narzędziu, więc nie wnioskujemy o liczbie odczytów. 0 obserwowanych błędów i żądań zewnętrznych. Bez deklaracji pokrycia Firefox WebGL, telefonu ani Safari.
