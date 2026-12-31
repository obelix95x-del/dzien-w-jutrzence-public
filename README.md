# Dzień w Jutrzence — fikcyjny symulator szkoły 3D

Samodzielna gra edukacyjna: **34 fikcyjne awatary, 46 lekcji, 16 przedmiotów**, dziennik, ćwiczenia, plan dnia, warsztaty i galeria postaci. Wszystkie osoby, miejsca i plany są wymyślone. Projekt nie reprezentuje prawdziwej szkoły.

## Uruchomienie

Otwórz `dist/index.html` w nowoczesnej przeglądarce. Możesz też uruchomić lokalny serwer statyczny:

```bash
python -m http.server 8000 --directory dist
```

Otwórz [http://localhost:8000](http://localhost:8000). Wersja opublikowana: [GitHub Pages](https://obelix95x-del.github.io/dzien-w-jutrzence-public/).

Gra działa również bez sieci w samodzielnym pliku HTML:

```bash
python build_offline.py --version v33
```

Otwórz wygenerowany plik `Jutrzenka-Dzien-w-Jutrzence-3D-v33.html`. Zapisy są lokalne dla instancji przeglądarki; nie są automatycznie przenoszone między adresami, profilami ani urządzeniami. Dziennik umożliwia eksport i import kopii.

## Wspólny spacer (opcja publiczna)

W publicznej grze wspólny spacer dwóch osób jest opcjonalny, bez kont, otwartego czatu i mediów. Rozpoczyna się dopiero po świadomej akcji w panelu. Zapisy, oceny i postęp pozostają niezależne. Bezpośrednie WebRTC może ujawnić adres IP drugiej zaufanej osobie. Przekaźnik HTTPS lub opcjonalny STUN również widzą adres klienta przy połączeniu. Zaproszenia i współrzędne pozycji przechowywane są tymczasowo na potrzeby sesji; brak kont, plików cookie i przesyłania dziennika. Rzeczywista dostępność oraz retencja publicznego przekaźnika nie zostały niezależnie potwierdzone. Kody zaproszeń udostępniaj tylko zamierzonemu odbiorcy. Wersja jednoplikowa nie uruchamia funkcji sieciowych. Testy lokalne wykorzystują sztuczne transporty; nie stanowią dowodu rzeczywistej sesji między fizycznymi komputerami.

## Sterowanie

- WASD / strzałki i mysz: ruch i rozglądanie; Shift: szybszy krok; Spacja: skok.
- E: interakcja; G: prowadzenie do wybranego celu; M: atlas; Esc: dziennik/powrót. C / Ctrl: kucanie; F: siadanie lub wstawanie (E również działa przy siedzeniu).
- Ekran dotykowy: joystick ruchu, obszar rozglądania oraz przyciski interakcji. Gra obsługuje też standardowy kontroler.

W ustawieniach można zmieniać jakość renderowania, wrażliwość sterowania, dźwięk i tempo lekcji.

- Trening bez ocen: wybór tematu, podpowiedzi i sprawdzenie rozwiązania bez wpływu na XP, oceny i plan.
- Szlak nauki: cele i rekomendacje kolejnych działań.
- Galeria: przybliżenie, jakość, obrót i opcjonalne animacje przekąsek oraz fikcyjnych banknotów.

## Testy i rozwój

Gra nie potrzebuje instalacji bibliotek wykonawczych. Node.js 22+ oraz Python 3.9+ są narzędziami deweloperskimi:

```bash
npm test
npm ci --ignore-scripts
npx --no-install playwright-core install --only-shell chromium
npm run check:types
npm run check:navigation
npm run test:browser
npm run test:a11y
npm run test:designer
```

Opcjonalnie `CHROME_PATH` wskaże lokalną przeglądarkę Chromium. Szczegóły: [procedura QA](tests/QA.md), [architektura i kompatybilność](docs/ARCHITECTURE.md).

## Wersja 33 – wspólny fundament zespołu

Scalenie historii rework/v24, dot/jutrzenka-v28 (w tym v27), poprawionego v29 oraz main v32: spójniejsze oświetlenie i oryginalna geometria wnętrz, ograniczanie zaległych klatek WebGL, udoskonalone wskaźniki i dostępność, z zachowaniem modułowych fundamentów v16 i równoległych zmian z main. Testy obejmują konkretny błąd skrótu M wykryty w GitHub Actions oraz stopniowo wprowadzane ścisłe typowanie katalogu. Zobacz [historię zmian](CHANGELOG.md) i [plan kolejnych etapów](docs/REWORK_ROADMAP.md) oraz [zasady wspólnej integracji i publikacji v33](docs/INTEGRATION_V33.md).

Integracja równoległych zmian z gałęzi głównej zachowuje większy skok, cztery dodatkowe fikcyjne osoby i możliwość wybrania wirtualnego posiłku w stołówce.

Scalono także funkcje kucania i siadania z gałęzi głównej; szczegóły i bezpieczny zapis pozycji w [dokumencie integracji mechanik](docs/UPSTREAM_STANCES.md).

W dzienniku **Dziś** można rozpocząć aktualną lekcję bez obowiązku chodzenia po szkole, wybrać opcjonalną przerwę i wracać do powtórek. Zwiedzanie, prowadzenie i interakcje przestrzenne pozostają dostępne. Zapis nadal używa dotychczasowego formatu v2. W razie zmiany zapisu w innej karcie lub nieznanego formatu gra chroni zastane dane.

Wersja 19 rozwija autorskie modele i materiały fikcyjnych postaci, czytelność wejścia oraz ogranicza niepotrzebne zgłoszenia rysowania zasłoniętych postaci. Dowód pomijania jest konserwatywny: nie zmienia fizyki, znaczników ani zapisu. Zachowano WebGL 1/2 oraz awaryjny Canvas.

W dzienniku można pobrać oddzielną kopię bieżącej sesji i, gdy jest dostępna, kopię chronionych danych. Podgląd nie zastępuje postępu. Dopiero wyraźne potwierdzenie zgodnej kopii próbuje zapisu, po sprawdzeniu nieaktualnych danych. Nieznane formaty pozostają do archiwizacji; nie obiecujemy ich automatycznej migracji.

Siatka nawigacji statycznej jest powtarzalnie generowana z fikcyjnego świata. `npm run check:navigation` porównuje gotowe dane z bieżącą geometrią; na niezgodność w czasie gry planista odpowiada bezpiecznym obliczeniem od początku. Zwykłe wyznaczenie trasy nie przenosi gracza, a opcjonalne szybkie przejście wymaga osobnego przycisku w atlasie.

Po pomyślnych testach CI przygotowujemy przenośny HTML i manifest źródeł z sumami SHA-256 jako artefakt workflow. Publikowana strona GitHub Pages korzysta z dokładnych plików katalogu dist zweryfikowanego commita. Lokalnie z czystego commita: `python3 scripts/release-package.py --output preview-artifact`.

Wersja 22 rozwija wyposażenie pierwszego odcinka korytarza i pracowni naukowej bez zmiany kolizji lub identyfikatorów; układ ustawień grafiki dostosowuje małe ekrany oraz większy rozmiar tekstu.

## Projektant fikcyjnej sali

`dist/projektant.html` to niezależny, samodzielny edytor wyposażenia wymyślonej sali. Można go otworzyć bez serwera albo pod `http://localhost:8000/projektant.html`. Umożliwia ustawianie, obracanie, kolorowanie, cofanie oraz eksport/import własnego projektu JSON. Dostępne są trzy przykładowe aranżacje, materiały podłogi i ustawienia siatki. Plik jest lokalną propozycją, nie automatycznym importem do świata gry ani planem rzeczywistej szkoły. W pakiecie wydania projektant ma osobny samodzielny HTML i sumę SHA-256; dziennik postępu gry jest odrębnym zapisem.

## Piętra

Pomiędzy fikcyjnymi kondygnacjami przechodzi się po fizycznych schodach, bez starego skrótu interakcji E. Prowadzenie przez G prowadzi po kolejnych odcinkach drogi. Opcjonalne szybkie przejście w atlasie działa tylko w dozwolonej lokalnej kondygnacji; wybór innego piętra ustawia cel pieszy. Zapis nadal przechowuje logiczną pozycję; renderer pokazuje fizycznie nałożone kondygnacje.
