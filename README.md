# Dzień w Jutrzence — fikcyjny symulator szkoły 3D

Samodzielna gra edukacyjna: **29 fikcyjnych awatarów, 46 lekcji, 16 przedmiotów**, dziennik, ćwiczenia, plan dnia, warsztaty i galeria postaci. Wszystkie osoby, miejsca i plany są wymyślone. Projekt nie reprezentuje prawdziwej szkoły.

## Uruchomienie

Otwórz `dist/index.html` w nowoczesnej przeglądarce. Możesz też uruchomić lokalny serwer statyczny:

```bash
python -m http.server 8000 --directory dist
```

Otwórz [http://localhost:8000](http://localhost:8000).

Gra działa również bez sieci w samodzielnym pliku HTML:

```bash
python build_offline.py --version v15
```

Otwórz wygenerowany plik `Jutrzenka-Dzien-w-Jutrzence-3D-v15.html`. Zapisy są lokalne dla instancji przeglądarki; nie są automatycznie przenoszone między adresami, profilami ani urządzeniami. Dziennik umożliwia eksport i import kopii.

## Sterowanie

- WASD / strzałki i mysz: ruch i rozglądanie; Shift: szybszy krok; Spacja: skok.
- E: interakcja; G: prowadzenie do wybranego celu; M: atlas; Esc: dziennik/powrót.
- Ekran dotykowy: joystick ruchu, obszar rozglądania oraz przyciski interakcji. Gra obsługuje też standardowy kontroler.

W ustawieniach można zmieniać jakość renderowania, wrażliwość sterowania, dźwięk i tempo lekcji.

## Testy i rozwój

Gra nie potrzebuje instalacji bibliotek wykonawczych. Node.js 22+ oraz Python 3.9+ są narzędziami deweloperskimi:

```bash
npm test
npm ci --ignore-scripts
npx --no-install playwright-core install --only-shell chromium
npm run test:browser
```

Opcjonalnie `CHROME_PATH` wskaże lokalną przeglądarkę Chromium. Szczegóły: [procedura QA](tests/QA.md), [architektura i kompatybilność](docs/ARCHITECTURE.md).

## Wersja 15

Modernizacja renderera, nawigacji, galerii, mechanik edukacyjnych, dziennika, obsługi zapisu i procesu testowania/pakowania. Szczegóły w [historii zmian](CHANGELOG.md).
