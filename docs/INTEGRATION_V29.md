# Wspólny fundament v29 — integracja i publikacja

## Zakres

Scalenie dwóch istniejących historii: `rework/v24` (`10f70d62e3c3807df4374de6da385ee39914b8c6`) i `dot/jutrzenka-v28` (`c5fb29857d4160ab9bfd28d6bb30ebcc3da44780`, obejmującej v27). Wspólny przodek to `f5570d9dbb020601c0b71ff8bf0e250689446b06`, pierwotny `main` v26. Scalanie zachowuje identyfikatory lekcji, stacji i zapisów oraz pełną historię pracy obu stron.

- **Fundament:** modułowy model symulacji, selektory, kodek, brama magazynu, niezależne moduły UI, stałokrokowy ruch i planista, konserwatywnie dowodzone pomijanie rysowania aktorów, WebGL 2/1 i Canvas, automatyczny pakiet offline oraz testy regresji.
- **Zmiany zespołu:** 46 ćwiczeń bez ocen, szlak nauki, dodatkowe warianty garderoby, przybliżenie i jakość galerii, fikcyjne animacje i dodatkowa postać, trzy aranżacje projektanta, materiały podłogi i dostępne sterowanie.
- **Zapis:** znane poprawne stany poprzednich wersji są odczytywane bez utraty postępu. Opcjonalny `.previous` może pomóc odczytać poprzednią kopię, lecz nie nadpisuje uszkodzonej lub obcej wersji istniejącego zapisu automatycznie. Użytkownik może wyeksportować bieżącą grywalną sesję i jawnie zatwierdzić import. Podstawowy format przenośny i dwuslotowy surowy format odzysku pozostają zgodne. Rozpoznana pozycja kamery w zakresie od −π do π zachowuje dokładną orientację podczas odtwarzania.
- **Projektant:** niezależny magazyn danych. Wersja katalogowa otwiera rzeczywistą stronę `projektant.html`, pakiet jednoplikowy informuje o oddzielnym pliku projektanta.

## Utrzymanie

Nowa funkcja powinna zachować istniejące kontrakty modułów, zapisów, dostępności, klawiatury/dotyku i trybu offline. Najpierw pracuj na osobnej gałęzi od aktualnego `main`, potem sprawdź `npm test`, `npm run check:navigation`, `npm run check:types`, `npm run test:browser`, `npm run test:a11y`, `npm run test:designer`. Aktualizuj wygenerowaną nawigację tylko, gdy wymaga tego podpis geometrii. Unikaj zastępowania modułów historyczną monolityczną kopią.

## Aktualizacja stałej strony

Istniejąca strona zespołu: https://obelix95x-del.github.io/dzien-w-jutrzence-public/ . Gałąź `gh-pages` jest drzewem statycznym i dotychczas odpowiadała bajtowo `main:dist`. Publikacja powinna korzystać z **dokładnego drzewa `dist` zielonego commita**; nie kopiować źródeł z nieprzetestowanego katalogu ani plików `.git`, danych użytkownika lub `node_modules`. Zachowaj historię `gh-pages` i nie używaj force push. Wyczyść konflikty z równoległymi zmianami przed aktualizacją `main`, następnie utwórz commit statycznego drzewa z aktualnym `gh-pages` jako rodzicem. Zweryfikuj URL po wdrożeniu (strona główna, projektant i wszystkie skrypty). Nie zmieniaj ustawień hostingu ani adresu strony. Jeżeli w trakcie coś zmieni się na `main` lub gałęzi publikacyjnej, zatrzymaj publikację i zweryfikuj nowe zmiany.

## Granice weryfikacji

Testy programowe i automatyczne przeglądarki nie są gwarancją braku błędów ani testem fizycznego sprzętu. Poprzedni v24 przeszedł rozbudowane testy lokalne, ale GitHub Actions zakończył się błędem w kroku przeglądarkowym. Przyczyny tego konkretnego przebiegu nie ustalono z publicznego statusu. Przy v29 należy weryfikować nowy dokładny SHA, nie przypisywać mu poprzedniego wyniku.

## Lokalna bramka wydania (31 grudnia 2026)

Weryfikacja końcowych bajtów HTML (`SHA-256 bb0f3f1645d10f22e1ee71ee6fc783b5f105f62eb723b9490dc58829df7e8ec9`, 1 210 159 B):

| Obszar | Wynik |
| --- | --- |
| Zestawy Node | 93/93, ścisły TypeScript i deterministyczne 3 siatki nawigacji |
| Rzeczywisty Chromium 158 | 39/39 jednym ciągłym przebiegiem, WebGL 2/1 i Canvas, 1 315 lokalnych żądań, zero błędów i zewnętrznych żądań |
| Firefox 162 | 6/6, 172 lokalne żądania, zero błędów |
| Dostępność gry | 68 stanów axe, zero wykrytych naruszeń, 189 wskazań do oceny ręcznej |
| Projektant | 7/7 rzeczywistych scenariuszy, 6 stanów axe, zero wykrytych naruszeń, 48 wskazań do oceny ręcznej |
| Ścieżka GitHub Pages | 2/2 (świeży zapis i prawdziwy zapis z drzewa 789b0f6 przed wymianą plików pod tą samą lokalną ścieżką), 195 żądań, bez błędów |
| Migracja i geometria | 225 byte-exact importów z 75 rzeczywistych stanów obu wersji i wersji scalonej; 247 prowadzeń i 505 521 próbek kolizji |

Regresje ujawnione i skorygowane: stary test oczekiwał poprzedniej nazwy fikcyjnego ucznia; sprawdza teraz stabilny identyfikator i dialogi obu postaci. Rzeczywista pozycja przycisku pracy domowej na 320 × 568 spadła poniżej widocznego miejsca; przeniesienie opisów archiwalnych pod aktywne karty przywróciło widoczne działanie. Przycisk zamknięcia galerii nakładał się na nowe kontrolki przy przewijaniu; osobna kolumna zachowała jego dostępność i brak nakładania. Końcowy pełny przebieg przeszedł bez osłabiania tych asercji. Publikacja zdalna i wynik nowego GitHub Actions muszą być sprawdzone niezależnie od lokalnej bramki.

## Poprawka po weryfikacji zdalnej (31 grudnia 2026)

Weryfikacja gałęzi integracyjnej na GitHub Actions (run 52944392882, commit `3783d09`) zakończyła się błędem asercji `graphics-control-offline`; kod, typy, nawigacja i test ścieżki Pages przeszły. Pełnego logu nie udało się odczytać z publicznego statusu. Niezależnie odtworzono tę klasę błędu na oficjalnym Chrome for Testing 158.0.8127.88 z systemowym DejaVu Sans: przy 320×568 i 200% tekstu najdłuższa opcja miała 189px, a po konserwatywnym uwzględnieniu natywnej strzałki dostępne było 177,6px. Na zrzucie sam napis pozostawał widoczny; nie twierdzimy, że udowodniono obcięcie napisu ani dokładną konfigurację runnera. Dwie ograniczone deklaracje paddingu pól grafiki dają 198,52px miejsca, zachowują natywną strzałkę, cel ≥44px, brak skoków układu i kompaktowy krajobraz. Bez osłabiania asercji: 36 stanów na każdym z czterech rzeczywistych profili fontów (DejaVu Sans, Liberation Sans, Noto Sans oraz domyślny), razem 144/144.

Pełny przebieg na oficjalnej .88 odsłonił też sporadyczny ujemny przyrost zegara galerii po odzyskaniu kontekstu: czas RAF może poprzedzać moment powrotu z `performance.now()` o ułamek milisekundy. Odtworzono błąd deterministycznie i zachowano monotoniczność względem ostatniej **przyjętej** klatki, bez nadrabiania zatrzymanego czasu. Rozszerzona regresja jednostkowa oraz trzy cykle po dwa rzeczywiste scenariusze Canvas i osobne rzeczywiste odzyskanie kontekstu WebGL 1/2 przeszły; oryginalne asercje pozostają.

Końcowy HTML poprawki: 1 210 503 B, SHA-256 `8057b996e60131a4f9f8eb6a2e98e7bebcb4e511d32f02170a2c18f36e51c2d6`. 93/93 Node, ścisły TypeScript, trzykrotnie sprawdzona deterministyczna nawigacja i powtarzalny pakiet, pełny nieprzerwany przebieg Chrome-for-Testing .88 39/39 (1 315 lokalnych żądań, zero błędów/zewnętrznych), Firefox 6/6 (172 lokalne), 68 stanów axe (0 wykrytych, 189 do oceny ręcznej), projektant 7/7+axe6 (0 wykrytych, 48 do oceny ręcznej), 2/2 lokalne ścieżki Pages ze starszym rzeczywiście opublikowanym drzewem v26. Nowy zdalny CI i rzeczywista publikacja są osobnymi bramkami, niepotwierdzonymi przez te lokalne testy.
