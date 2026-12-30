# Weryfikacja kandydata v15

Punkt odniesienia: v14, `17086b0ef77725a5c7e23a4beb3544331f1e91e5`.

## Bramki lokalne

- 17/17 automatycznych zestawów Node (w tym 5 zestawów historycznych).
- 19 plików wejścia katalogowego; samodzielny HTML: 785 900 bajtów, SHA-256 `335f320c6fc2a33114f853c1b6e15bcd1757c6c549f2caffb292829ba97cda5d`. Porównanie zamrożonej kopii testowej z wynikiem niezależnego pakowania w repozytorium.
- Składnia skryptów JavaScript i Python oraz sprawdzenie diff bez błędów. `npm audit` dla blokady zależności: brak znanych podatności w momencie testu.

## Rzeczywista przeglądarka, zamrożona wersja

Chromium 158.0.8127.0 z programowym GPU SwiftShader oraz wymuszonym rasteryzatorem Canvas. Sprawdzono rzeczywiste elementy interfejsu, nie debugowe zaliczenie lekcji.

| Scenariusz | Wynik |
| --- | --- |
| HTTP, desktop | WebGL 2; 3 pytania, zapis i wznowienie 1 zaliczonej lekcji / 12 XP / 1 ocena; 0 błędów, 0 żądań zewnętrznych. |
| Samodzielny offline HTML, emulacja dotyku 390×844 | WebGL 2; ta sama ścieżka zaliczenia i wznowienia; 0 błędów, 0 żądań zewnętrznych. |
| `file://dist/index.html` | WebGL 2; ekran startowy, galeria, uruchomienie świata; 0 błędów, 0 żądań zewnętrznych. |
| Dwie rzeczywiste karty, wyłączony WebGL | Canvas 3D; przestarzały zapis zablokowany, widoczne ostrzeżenie, zachowany postęp i pozycja kamery po przeładowaniu. |

## Uzupełniające testy rozwoju

- Nawigacja: 170 dojść do celu ze zróżnicowanych pozycji, 61 przejść między piętrami, 103 533 kroki symulacji i 303 345 niezależnych próbek kolizji kapsuły, bez stwierdzonego przenikania. Wejście dotykowe i pad testowane symulacyjnie.
- Edukacja: pięć różnych przebiegów po 25 lekcji, 250 cykli eksport/import/odtworzenie i cztery warsztaty z powtórką tylko błędów; bez podwójnego XP. Testy ochrony zapisów v1/v2, uszkodzonych danych, przyszłego formatu, braku miejsca i konfliktów. W grze `file://` przetestowano dwa warsztaty z łącznym wynikiem 4 XP.
- Renderer A/B na tym samym świecie bazowym: dane buforów podczas inicjalizacji 22 694 136 → 9 608 568 B (−57,7%). Ten pomiar nie jest rozmiarem całej gry, zużyciem całej pamięci GPU ani gwarancją wzrostu FPS. Osobne bufory roślin mogą zwiększyć liczbę wywołań rysowania w mieszanych fragmentach sceny. Zweryfikowano WebGL 1/2, zmianę jakości, wymuszoną utratę i odtworzenie kontekstu, oraz awaryjny Canvas.
- Świat: zachowano 244 kolidery, 56 stacji, 34 146 osiągalnych komórek i 29 awatarów; wszystkie stacje osiągalne. 58 ujęć galerii, 6 portretów responsywnych i 116 ujęć materiałów; maksymalnie 27 666 wierzchołków na testowany model.
- Interfejs: 320×568, 390×844, desktop i 720×340 z 200% tekstu; 5 zakładek dziennika, filtrowanie, focus i Escape. Axe-core 4.10.3 nie wykrył naruszeń w badanych 6 widokach mobilnych. Wstrzyknięta odmowa zapisu po rozpoczęciu lekcji/pracy domowej/powtórki dała ostrzeżenie, a nie deklarację trwałego zapisu.

## Ograniczenia

Brak testów na fizycznym GPU, urządzeniu mobilnym, fizycznym padzie oraz pełnego testu z czytnikiem ekranu. Nie sprawdzono Safari/Firefoksa w tym wydaniu. Brak wykrytych regresji w wymienionych scenariuszach nie oznacza braku wszystkich błędów. GitHub-hosted CI może uruchomić się dopiero po wysłaniu tego commita. Synchronous Web Storage ogranicza, lecz nie gwarantuje transakcyjnej ochrony równoczesnych zapisów.
