# Dzień w Jutrzence — fikcyjny symulator szkoły 3D

Samodzielna gra edukacyjna: 34 fikcyjne postacie, 46 lekcji, 16 przedmiotów, dziennik, ćwiczenia, plan dnia i galeria postaci. Wszystkie osoby, wnętrza, miejsca i plany są wymyślone. Gra nie przedstawia rzeczywistej szkoły.

## Uruchomienie

Otwórz `dist/index.html` w przeglądarce albo uruchom w katalogu repozytorium:

```bash
python -m http.server 8000 --directory dist
```

Następnie otwórz http://localhost:8000. Wersja offline w jednym pliku:

```bash
python build_offline.py --version v28
```

Projektant fikcyjnej sali jest osobnym plikiem `dist/projektant.html`, dostępnym również ze strony startowej wersji katalogowej.

## Sterowanie i nauka

- WASD / strzałki: poruszanie; mysz: rozglądanie; Shift: bieg; E: interakcje.
- Spacja: skok; C/Ctrl: kucanie; F: siadanie; Esc: dziennik.
- Ekran startowy i dziennik: **Trening bez ocen**. Wybierz przedmiot, filtruj tematy, użyj podpowiedzi i sprawdź rozwiązanie. Ten tryb nie zmienia ocen, XP ani planu dnia.
- Dziennik: **Szlak nauki** i podpowiedzi kolejnych działań. Wczytywanie i eksport zapisów zachowują zgodność z wcześniejszymi wersjami. Dane są lokalne; nie ma kont uczniowskich ani połączenia z prawdziwym dziennikiem.
- Galeria: płynny obrót, kółko myszy/suwak przybliżenia, wybór jakości, reset i opcjonalny podgląd trzech zwykłych przekąsek dla każdej fikcyjnej postaci. Bolek ma osobny, animowany efekt opadających fikcyjnych banknotów.
- Na telefonie: osobne przyciski biegu i skoku, interfejs dotykowy oraz układ adaptacyjny.

## Rozwój w VS Code

Otwórz katalog repozytorium. Gra używa statycznych plików HTML, CSS i zwykłych modułów JavaScript, bez obowiązkowego npm install. Główne moduły: `main.js` (interfejs), `sim.js` (postępy), `lessons.js` (treści), `renderer.js` (grafika), `character-gallery.js` i `character-body.js` (postacie), `projektant.html` (fikcyjna aranżacja).

Pracuj na osobnej gałęzi, sprawdź zmiany w Source Control i uruchom testy przed wysyłaniem aktualizacji. Nie wpisuj prywatnych danych ani tokenów do repozytorium.

## Testy

Node.js (z katalogu repozytorium):

```bash
node tests/release.cjs
node tests/characters.cjs
node tests/gallery.cjs
node tests/v13-materials.cjs
node tests/progression-expansion.cjs
node tests/learning-expansion.cjs
node tests/render-quality.cjs
node tests/gallery-comfort.cjs
node tests/wardrobe-quality.cjs
node tests/designer.cjs
node tests/interface.cjs
node tests/study-catalog.cjs
```

Dodatkowe testy integracji z przeglądarką mają opcję `--browser`; wymagają Playwright i działającego Chromium. Sprawdź nagłówki poszczególnych testów; ustaw `CHROMIUM_PATH`, jeśli Chromium nie jest standardowo dostępne. Szczegóły kolejnych wydań w CHANGELOG.md.
