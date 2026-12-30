# Weryfikacja wydania

Gra nie wymaga npm, serwera ani dostępu do sieci. Poniższe narzędzia służą wyłącznie do pracy nad projektem.

## Szybki start

- **Node 22+ i Python 3.9+**: `npm test` uruchamia wszystkie zestawy logiki, geometrii, sterowania i pakowania w oddzielnych procesach. Instalacja paczek nie jest potrzebna. Na Windows testy szukają `python`, na innych systemach `python3`; zmienna `PYTHON` wskazuje alternatywny interpreter.
- **Samodzielny plik**: `python build_offline.py --version v15` umieszcza HTML w katalogu głównym i wypisuje SHA-256. Opcjonalne `--output droga/gra.html` wymaga istniejącego katalogu. Zależności muszą być lokalne; `dist/index.html` wyznacza kolejność skryptów, również w pojedynczym pliku. Poprzedni plik wynikowy pozostaje nietknięty po nieudanym pakowaniu.
- **Testy przez przeglądarkę**: `npm ci --ignore-scripts`, `npx --no-install playwright-core install --only-shell chromium`, następnie `npm run test:browser`. Na czystym systemie Linux opcja Playwright `--with-deps` instaluje dodatkowe biblioteki systemowe; CI wykorzystuje Chrome dostępne na tymczasowej maszynie, a gdy go nie ma, wybiera tę opcję. Zamiast pobierania przeglądarki można ustawić `CHROME_PATH` na zgodny lokalny plik wykonywalny Chromium. Skrypt nie otwiera rzeczywistych profili. `QA_CASE` wybiera pojedynczą ścieżkę (`http-desktop`, `standalone-touch`, `dist-file` lub `conflict`); bez niej testuje wszystkie. `QA_ARTIFACTS` to opcjonalna ścieżka do katalogu z obrazami ekranów.

## Co sprawdzamy

- Gra dostarczana jako `dist/index.html` przez lokalny HTTP, a także przez `file://` bez sieci. Pakowanie sprawdza poprawność odwołań, kompletność i powtarzalność bajtów.
- Kliknięcia, dotyk i klawisze w rzeczywistym Chromium: galeria i jej sterowanie, otwarcie świata, HUD, atlas, dziennik, przejście do matematyki, szybki test z informacją zwrotną, zapis i odczyt po przeładowaniu. Podgląd mobilny to emulacja w desktopowym Chromium, nie fizyczny telefon.
- Błędy JS i odpowiedzi HTTP, nieudane lub zewnętrzne żądania, układ ekranu oraz wybrane zachowania klawiaturowe. Test nie jest pełnym audytem dostępności. Brak sprzętowego GPU w CI: jawnie żądamy WebGL na SwiftShader. Oddzielny przebieg z wyłączonym WebGL sprawdza renderowanie Canvas i konflikt dwóch kart.
- Workflow `.github/workflows/test.yml` używa uprawnień tylko do odczytu. Nie publikuje gry, nie wysyła zapisu gracza ani wyników na zewnętrzny serwer.

## Przed publicznym wydaniem

Na sprzętowej przeglądarce oraz realnym telefonie ręcznie sprawdź płynność przejść, sterowanie dwoma kciukami, wznowienie po zablokowaniu ekranu, czytelność galerii i jakość dźwięku. Obsługa pada i odczytu ekranowego wymagają również prób na docelowych urządzeniach. Zachowanie `localStorage` dla `file://` zależy od przeglądarki; kopia postępu w dzienniku służy do przenoszenia między profilami i urządzeniami.
