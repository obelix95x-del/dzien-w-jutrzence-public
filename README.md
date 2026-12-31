# Dzień w Jutrzence — fikcyjny symulator szkoły 3D

Publiczna, samodzielna wersja edukacyjna: 29 postaci, 46 lekcji, 16 przedmiotów, dziennik, ćwiczenia, plan dnia i galeria postaci. Dyrektor Radosław Młynarski ma portret opracowany na podstawie zdjęcia. Nazwiska oraz zakres zajęć 26 osób pochodzą z [wykazu szkoły](https://www.psp3rns.pl/nauczyciele/). 13 osób prowadzących przedmioty dostępne w grze występuje jako postacie 3D. Pozostałe modele są umowne. Miejsca, dialogi i plany są fikcyjne. Wybierz „Galeria postaci 3D”, by zobaczyć dyrektora. Tekstura twarzy wymaga WebGL. Projekt nie reprezentuje prawdziwej szkoły.

## Publikacja
[Zagraj bez logowania](https://obelix95x-del.github.io/dzien-w-jutrzence-public/)

GitHub Pages publikuje zawartość katalogu `docs` po wysłaniu zmian do gałęzi `main`. Publikacja może potrwać kilka minut. Pliki gry edytuj bezpośrednio w `docs`.

## Uruchomienie
Otwórz docs/index.html lub uruchom \`python -m http.server 8000 --directory docs\` i przejdź pod http://localhost:8000.

Sterowanie WASD, mysz, E, Shift, G. Zapisy są wyłącznie lokalne.

## Testy
- node tests/release.cjs
- node tests/gallery.cjs
- node tests/characters.cjs
- node tests/v13-materials.cjs
- python build_offline.py --version v13

## Wersja 14
Plac zabaw, fikcyjne alejki wokół budynku, ogród i skok (Spacja / B / przycisk dotykowy).
Test: node tests/outdoors.cjs
