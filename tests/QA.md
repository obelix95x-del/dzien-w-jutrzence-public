# Weryfikacja wydania

Gra nie wymaga npm, serwera ani dostępu do sieci. Poniższe narzędzia służą wyłącznie do pracy nad projektem.

## Szybki start

- **Node 22+ i Python 3.9+**: `npm test` uruchamia wszystkie zestawy logiki, geometrii, sterowania i pakowania w oddzielnych procesach. Instalacja paczek nie jest potrzebna. Na Windows testy szukają `python`, na innych systemach `python3`; zmienna `PYTHON` wskazuje alternatywny interpreter.
- **Samodzielny plik**: `python build_offline.py --version v17.1` umieszcza HTML w katalogu głównym i wypisuje SHA-256. Opcjonalne `--output droga/gra.html` wymaga istniejącego katalogu. Zależności muszą być lokalne; `dist/index.html` wyznacza kolejność skryptów, również w pojedynczym pliku. Poprzedni plik wynikowy pozostaje nietknięty po nieudanym pakowaniu.
- **Kontrakty typów (deweloperskie)**: po `npm ci --ignore-scripts` polecenie `npm run check:types` uruchamia przypięty TypeScript 7.1.2 (`strict`, `checkJs`, `noEmit`) dla jawnie wymienionych modułów katalogu oraz rdzenia i powłoki UI. Nie transpiluje gry ani nie dodaje bibliotek wykonawczych. Zakres kontroli jest przyrostowy, nie oznacza jeszcze sprawdzenia całego kodu.
- **Testy przez przeglądarkę**: `npm ci --ignore-scripts`, `npx --no-install playwright-core install --only-shell chromium`, następnie `npm run test:browser`. Na czystym systemie Linux opcja Playwright `--with-deps` instaluje dodatkowe biblioteki systemowe; CI wykorzystuje Chrome dostępne na tymczasowej maszynie, a gdy go nie ma, wybiera tę opcję. Zamiast pobierania przeglądarki można ustawić `CHROME_PATH` na zgodny lokalny plik wykonywalny Chromium. Skrypt nie otwiera rzeczywistych profili. `QA_CASE` wybiera pojedynczą ścieżkę (`http-desktop`, `standalone-touch`, `dist-file`, `webgl1-file`, `conflict` albo `posture`); bez niej testuje wszystkie. `QA_ARTIFACTS` to opcjonalna ścieżka do katalogu z obrazami ekranów.

## Co sprawdzamy

- Gra dostarczana jako `dist/index.html` przez lokalny HTTP, a także przez `file://` bez sieci. Pakowanie sprawdza poprawność odwołań, kompletność i powtarzalność bajtów.
- Kliknięcia, dotyk i klawisze w rzeczywistym Chromium: galeria i jej sterowanie, otwarcie świata, HUD, atlas, dziennik, przejście do matematyki, szybki test z informacją zwrotną, zapis i odczyt po przeładowaniu. Podgląd mobilny to emulacja w desktopowym Chromium, nie fizyczny telefon.
- Regresja v15 z rzeczywistego CI: pierwsze `M` wysłane klawiaturą przy celowo wstrzymanej pierwszej klatce gry musi od razu otworzyć atlas. Przebieg nie ponawia klawisza i nie zastępuje go kliknięciem. Quiz z planu zapisuje jednocześnie ocenę, frekwencję, pracę domową i przerwę w jednym trwałym zapisie. W odizolowanym kontekście Canvas sprawdzamy zmianę fazy z wirtualnym czasem oraz zachowanie wpisanej notatki i potwierdzanie przerwania lekcji. Dodatkowe ścieżki v16.1 obejmują rzeczywiste trafienie przycisków dotyku w trzech rozmiarach, skok, wybór i jednorazowe zaliczenie posiłku, rozmowę z poruszającą się fikcyjną postacią oraz odmowę zapisu z widocznym ostrzeżeniem. Dodatkowe ścieżki v17.1 sprawdzają w realnym Canvas obsługę kucania klawiaturą i dotykiem, blokowanie skoku/ruchu na siedzeniu, wstawanie w tym samym bezpiecznym punkcie, odczyt pozycji stojącej po przeładowaniu, odcięcie prowadzenia oraz brak przypadkowej odpowiedzi od przytrzymanego klawisza w quizie.
- Błędy JS i odpowiedzi HTTP, nieudane lub zewnętrzne żądania, układ ekranu oraz wybrane zachowania klawiaturowe. Test nie jest pełnym audytem dostępności. Brak sprzętowego GPU w CI: jawnie żądamy WebGL na SwiftShader. Dodatkowy rzeczywisty przebieg WebGL 1 blokuje tylko wybór WebGL 2, sprawdzając kompilację i obsługę gry/galerii na rzeczywistym kontekście WebGL 1 (to nie test starszego urządzenia). Oddzielny przebieg z wyłączonym WebGL sprawdza renderowanie Canvas i konflikt dwóch kart.
- Workflow `.github/workflows/test.yml` używa uprawnień tylko do odczytu. Nie publikuje gry, nie wysyła zapisu gracza ani wyników na zewnętrzny serwer.

## Automatyczna dostępność (deweloperska)

Po `npm ci --ignore-scripts` polecenie **`npm run test:a11y`** uruchamia przypięte axe-core na lokalnym, samodzielnym HTML bez sieci. Testuje 13 stanów (ekran startu, galeria, gra z HUD, pięć kart dziennika, wybór i teoria/pełna lekcja oraz posiłek przed/po wyborze) w desktopowym 960×640 i małym dotykowym 320×568, po ustabilizowaniu układu i animacji. Wymusza Canvas, aby skontrolować DOM także bez WebGL. Zgłoszenie `serious` lub `critical` jest błędem testu; pozostałe oraz przypadki `incomplete` są jawnie raportowane, wymagają oceny ręcznej. `QA_BUNDLE` pozwala audytować dokładnie zbudowany plik, `QA_A11Y_JSON` zapisuje szczegółowe selektory i wyniki do wskazanego pliku. To nie jest pełna zgodność z WCAG ani pomiar czytnika ekranu, fizycznego urządzenia czy kontrastu wszystkich scen 3D.

## Powtarzalne pomiary (opcjonalne)

Po `npm ci --ignore-scripts`, `npm run profile` uruchamia osobny pomiar bez prawdziwych danych gracza. To **diagnostyka**, nie sztywny limit FPS na współdzielonym komputerze. `CHROME_PATH` wskazuje Chromium; `QA_PROJECT` wskazuje katalog konkretnego, nieruchomego checkoutu (lub archiwum) z `dist/`. Ustaw te same wymiary, tryb renderera i liczbę prób dla obu wersji. Np. na Linux:

```bash
QA_PROJECT=/tmp/old QA_PROFILE_FRAMES=12 QA_PROFILE_QUALITIES=balanced npm run profile > stary.json
QA_PROJECT=/tmp/new QA_PROFILE_FRAMES=12 QA_PROFILE_QUALITIES=balanced npm run profile > nowy.json
```

Aby uzyskać czysty JSON, użyj bezpośrednio `node scripts/qa-profile.cjs` lub `npm run --silent profile`. Na Windows te same zmienne środowiskowe ustaw w PowerShell przez `$env:NAZWA='wartość'`. Dostępne opcje: `QA_PROFILE_BACKEND=webgl2` (domyślnie), `webgl1` lub `canvas`; `QA_PROFILE_WIDTH=720`/`QA_PROFILE_HEIGHT=480`; `QA_PROFILE_FRAMES=12`; `QA_PROFILE_QUALITIES=eco,balanced,high`; `QA_PROFILE_SCENES=spawn,facade,classroom`; `QA_PROFILE_HARDWARE=1` usuwa jawne wymuszenie SwiftShader, ale rzeczywisty sterownik nadal trzeba odczytać z wyniku.

Raport podaje SHA źródeł, wersję przeglądarki, sterownik (jeżeli dostępny), liczbę wywołań rysowania/trójkątów/przesłanych bajtów i wielkość buforów zażądanych przez JS (nie jest to odczyt faktycznego użycia pamięci GPU). W trzech scenach z ustaloną kamerą oddziela zimną pierwszą klatkę i rozgrzane próbki: czas wysłania poleceń, czas synchronizacji z odczytem piksela (koszt testu, nie zwykła klatka) oraz asynchroniczny pomiar GPU, jeśli rozszerzenie zwróci wiarygodny wynik. Brak wyniku to `null`, nie 0. Osobny nieinstrumentowany odczytem pikseli przebieg startu gry rejestruje osobno próby klatek i przyjęte przez renderer zgłoszenia (`drawn`/`deferred`/`unavailable`), licznik pakietów GPU oczekujących na ukończenie (jeśli dostępny), czas CPU aktualizacji, długie zadania (jeśli obsługiwane), zerwanie pętli podczas dziennika i orientacyjny JS heap; odstęp wywołań ani przyjętych zgłoszeń nie jest pomiarem wyświetlonych klatek. Nie porównuj SwiftShader z fizycznym GPU ani pojedynczych p95 z małej próby. Przed decyzją powtórz pomiar na tym samym nieobciążonym urządzeniu, zachowując wyniki surowe i obserwację obrazu.

## Przed publicznym wydaniem

Na sprzętowej przeglądarce oraz realnym telefonie ręcznie sprawdź płynność przejść, sterowanie dwoma kciukami, wznowienie po zablokowaniu ekranu, czytelność galerii i jakość dźwięku. Obsługa pada i odczytu ekranowego wymagają również prób na docelowych urządzeniach. Zachowanie `localStorage` dla `file://` zależy od przeglądarki; kopia postępu w dzienniku służy do przenoszenia między profilami i urządzeniami.
