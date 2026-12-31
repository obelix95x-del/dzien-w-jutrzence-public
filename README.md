# Dzień w Jutrzence — fikcyjny symulator szkoły 3D

Imiona, nazwiska i zajęcia kadry pochodzą z [wykazu szkoły](https://www.psp3rns.pl/nauczyciele/). Modele, głosy, dialogi, plan zajęć i budynek stworzono na potrzeby gry.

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
- python build_offline.py --version v34

## Wersja 14
Plac zabaw, fikcyjne alejki wokół budynku, ogród i skok (Spacja / B / przycisk dotykowy).
Test: node tests/outdoors.cjs
