# Dzień w Jutrzence — fikcyjny symulator szkoły 3D

Publiczna, samodzielna wersja edukacyjna: 29 fikcyjnych awatarów, 46 lekcji, 16 przedmiotów, dziennik, ćwiczenia, plan dnia i galeria postaci. Wszystkie osoby, miejsca i plany są wymyślone. Projekt nie reprezentuje prawdziwej szkoły.

## Uruchomienie
Otwórz dist/index.html lub uruchom \`python -m http.server 8000 --directory dist\` i przejdź pod http://localhost:8000.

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
