# Integracja równoległych zmian z gałęzi głównej

Po opublikowaniu checkpointu v16 (338bd87) główna gałąź zawierała nowe, niezależne zmiany: 26cd6fd (większy skok) i 1ba4e6a (trzech dodatkowych fikcyjnych pracowników, dwie ruchome interakcje i posiłki w stołówce). Łączymy obie linie historii w gałęzi rozwojowej; nie zastępujemy ani nie cofamy cudzej pracy.

- Pakowanie: zachowano walidowany, wyznaczany z aktualnego HTML builder i wszystkie nowe moduły. Zmiana numeru wersji z głównej gałęzi była już zachowana.
- Ruch: zachowano parametry nowego skoku (.80 m / .86 s, .12 m w trybie ograniczonego ruchu), stałe kroki oraz przepływ dynamicznych celów powiązanych z NPC.
- Świat: zachowano dodatkowe fikcyjne awatary, stołówkę i interakcje oraz wcześniejszy rework geometrii. Liczby postaci/stacji zmieniają się jawnie z 29/56 na 32/58; nie jest to ukryta zmiana dawnej mapy.
- Renderowanie: zachowano nowe plakietki wsparcia wraz z indeksowanymi buforami i zarządzaniem zasobami.
- UI: dopasowano wybór posiłku do modułowego cyklu życia v16. Odtworzono wcześniejszy błąd ścisłego trybu dotyczący zmiennych lekcji; naprawa korzysta z publicznego kontrolera. Sprawdzamy wybór bez naliczania nagrody, pojedynczy kredyt za zjedzenie, powtórzenie bez kolejnej nagrody oraz zapis i komunikat o jego niedostępności.
- Dotyk: zweryfikowano, że poprzednie pozycjonowanie przycisku skoku nakładało się na sprint, przejmując jego obszar. Oba przyciski mają własne pozycje i obszary trafienia.

Kolejne etapy oświetlenia/przygotowanych prototypów architektury rozwijamy dopiero po bramce kompatybilności, aby można było odróżnić regresję integracji od zmiany wizualnej.

## Bramka kompatybilności v16.1 — wyniki

- 26/26 zestawów Node, ścisły TypeScript i czysta instalacja blokady zależności.
- Plik standalone 834 358 B, SHA-256 `49766332644a7c579be333706f78cd9b5009509d6729c139fede4bdeef45cb2b`. Niezależny build i zamrożony snapshot są identyczne.
- Chromium 158, 7 scenariuszy: HTTP desktop (pierwsze M, quiz i jeden zapis/reload), samodzielny offline z dotykiem, bezpośredni file://, dwie karty Canvas, lekcja kontrolowana w Canvas, stołówka + ruchomy pracownik + sterowanie dotykowe, odmowa trwałego zapisu posiłku. Wszystkie przeszły. Po naprawie inicjalizacji *testowej* odmowy zapisu (inicjalny about:blank nie ma localStorage), 4 ścieżki Canvas ponownie przeszły z zerem błędów i żądań zewnętrznych. Poprawka nie modyfikuje zachowania gry ani jej hash.
- 176 dojść do celów w 58 stacjach, 64 przejścia między piętrami i 313 916 niezależnych kontroli kapsuły; osobno 208 próbek geometrii trasy nowej fikcyjnej kadry. Skok szczyt ok. .80 m i powrót do poziomu gruntu, niższy skok w ograniczonym ruchu. Geometryczny hit-test sprint/skok na 3 rozmiarach, a rzeczywiste wielodotykowe zdarzenia Chromium przy kontrolowanych krokach symulacji potwierdziły odrębne działanie obu przycisków.
- Wariant celowanej odmowy zapisu: postęp posiłku tylko w bieżącej sesji, widoczne ostrzeżenie, pierwotna surowa wartość zapisu dokładnie zachowana.
- GitHub CI wcześniejszego v16 zakończył się sukcesem ([uruchomienie 52728536643](https://github.com/obelix95x-del/dzien-w-jutrzence-public/actions/runs/52728536643)); dla bieżącego commita weryfikacja zdalna rozpocznie się po wypchnięciu. Brak sprzętowego testu telefonu/pada.

## Dalsza integracja f08501c

Do powyższego, zweryfikowanego checkpointu 32/58 dołączamy osobnym scaleniem zmiany z f08501c: dodatkowy autorski fikcyjny uczeń i jedna ruchoma rozmowa. Liczność 33/59 jest świadomą zmianą, a nie przypadkową regresją modelu świata. Zgodność potwierdzają testy aktorów, dynamicznej nawigacji i rozmowy. Zmiany wizualne v17 mają niezależną bramkę jakości po tym scaleniu.
