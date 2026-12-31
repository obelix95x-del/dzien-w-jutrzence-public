# Wspólny fundament v33

## Zakres integracji

Scalenie poprawionego v29 (`98f980fea504a7ccdf7f9cf9435acb4423ef332d`) i aktualnego zespołowego main v32 (`99639b21d87f7f0e185f9c832ff988692321db0a`). Wspólny przodek to poprzedni main v26 `f5570d9`; v29 zachowuje także historie rework/v24, dot/jutrzenka-v27 i v28. W poprzednim cyklu poprawiono geometrię natywnych opcji oraz monotoniczność przywracania klatek galerii. Nie zmieniono starych zapisów ani nie wycofano tych poprawek.

- **Świat:** włączono dach i ogród z aktualnego main, zachowując wszystkie dotychczasowe wnętrza, stacje, kolizje i logiczne piętra. Kacper i Bolek już istnieli w obu liniach: połączenie zachowuje ich stabilne identyfikatory, łączy dialogi i aktualny wygląd, bez duplikacji.
- **Spójność gry:** nowe aktywności zwracają zwykłą jednorazową nagrodę dzienną; istniejąca próba fizyczna WF, klasy, odpoczynek, dziennik, ćwiczenia i zapis pozostają. Atlas uwzględnia aliasy oraz filtrowanie wielowyrazowe, nie zmieniając zasad bezpiecznego prowadzenia między kondygnacjami.
- **Tryb sieciowy:** wyłącznie opcjonalny dialog w publicznej wersji; brak komunikacji, dopóki gracz świadomie nie rozpocznie zaproszenia lub dołączenia. Bezpośrednie WebRTC może ujawnić adres IP drugiej zaufanej osobie, a przekaźnik HTTPS i opcjonalny STUN widzą adres klienta. Kody zaproszeń i identyfikatory sesji są tymczasowe; do przekaźnika trafiają identyfikatory i położenie tylko po świadomym włączeniu. Dostępność i retencja zdalnego serwisu nie została niezależnie zweryfikowana. Oceny i zapisy obu graczy nie są synchronizowane. Funkcja pozostaje eksperymentalna; brak dowodów end-to-end między fizycznymi komputerami w tej wersji.
- **Pakowanie:** przeglądarkowy HTML jednoplikowy wykorzystuje lokalne skrypty i style w kolejności z `dist/index.html`, ale jawnie zmienia tryb publiczny na private i zastępuje dwa rozpoznane odsyłacze statycznymi komunikatami. Pozostałe nielokalne zasoby są odrzucane. Wersja plikowa nie uruchamia transportu.

## Bramka publikacji

Pełna bramka lokalna: `npm test`, `npm run check:navigation`, `npm run check:types`, rzeczywiste scenariusze Chromium i Firefox, axe, osobny projektant, lokalny model rzeczywistej ścieżki Pages (włączając zapis z poprzedniego opublikowanego drzewa). Transport sieciowy jest sprawdzany przez lokalne/syntetyczne odpowiedniki; nie wysyłamy testowych zaproszeń do publicznego przekaźnika ani STUN.

Zielona bramka lokalna nie jest dowodem działania GitHub Actions ani faktycznego wdrożenia. Sprawdź dokładny SHA kandydata w Actions, przed wspólną publikacją ponownie porównaj main, gałęzie zespołu i gh-pages. Nie używaj force push. Drzewo static `gh-pages` ma być identyczne z dokładnym `SOURCE:dist`. Weryfikuj każdą publicznie serwowaną część po wdrożeniu; utrzymaj ten sam URL oraz historię. Szczegóły wspólnych zasad: [INTEGRATION_V29.md](INTEGRATION_V29.md).

## Lokalna bramka końcowa — 31 grudnia 2026

Dokładny jednoplikowy build: 1 296 233 B, SHA-256 `7b7e867ae643f1cbb202721009a5aef477b3285030411846d03366209e8820cc`. Drzewo dystrybucji 52 pliki. Manifest dystrybucji `6f19a7f74536f7074b0967dc8e8ba3e9614b2b26b83e7a64d9226246dd483edd`; manifest QA `48496d948cdec0235a4cf5cb914a1c8e1df45f3c025c63109713fb89f8dc59b9` (152 pliki). Pełny przebieg gry i osobny przebieg projektanta różniły się wyłącznie poprawionym osobnym harness'em testów projektanta, nie kodem gry/HTML.

| Obszar | Wynik lokalny |
| --- | --- |
| Node / kontrakty | 104/104, ścisły TypeScript, 3 deterministyczne siatki, powtarzalny pakiet |
| Rzeczywisty Chrome 158.0.8127.88 | 41/41 jednym ciągłym przebiegiem 738 s, 1 659 lokalnych żądań, zero błędów i zewnętrznych żądań |
| Firefox 162.0.1 | 6/6, 204 lokalne żądania, zero błędów i żądań zewnętrznych |
| Dostępność | 80 stanów gry axe: zero wykrytych naruszeń, 257 wskazań ręcznego przeglądu kontrastu |
| Projektant | 7/7 dwukrotnie, 6 stanów axe zero wykrytych naruszeń, 48 wskazań ręcznego przeglądu |
| Pages pod lokalną ścieżką projektu | 2/2 (świeża i prawdziwe zapisy v32 → v33), 235 lokalnych żądań, zero błędów i zewnętrznych żądań |
| Symulacja | 150 bajtowo identycznych importów z 75 stanów v29/v32/v33, w tym aktywności; 61 stacji, 247 rzeczywistych prowadzeń, 505 185 próbek kapsuły |
| Grafika | WebGL 2/1 i Canvas: dach, ogród, przekąski i banknoty z rozdzieleniem ruchu/klatki; 2 448 geometrycznych obwiedni galerii, rzeczywiste odzyskanie kontekstu WebGL |
| Multiplayer | Dwa realne konteksty Chrome z lokalnym testowym przekaźnikiem w pamięci, 153 żądania lokalne, zero zewnętrznych/błędów, zero natywnego ICE. Samodzielny plik nie może rozpocząć sesji |

Regresje ujawnione i naprawione przed zamrożeniem: przyciski pamięciowe miały niespójne widoczne etykiety i dostępne nazwy; wykorzystano nazwy natywne. Nowe proporcje Kacpra powodowały obcięcie portretu; zmiana punktu celu w galerii o 4 cm przywróciła margines bez zmiany dotychczasowych asercji. Pierwszy znacznik RAF mógł poprzedzać akcję użytkownika; czas zaakceptowanego obrazu nie jest teraz wcześniejszy od początku aktywnej animacji (kontrolowany GL1: różnica −2,25 ms → 0). Wyjątek rysowania ma cztery ograniczone próby i jawne odzyskanie przez ustawienia/rozmiar. Dwa testy przeglądarkowe miały własną wadę fixture: Chrome `file:` mógł utracić znacznik sessionStorage mimo zachowanego właściwego localStorage, przez co test nadpisywał odzyskany zapis próbą uszkodzoną. Jednorazowe testowe zasianie usunięto po pierwszej nawigacji, zachowując ścisły odczyt przed/po i niezależną próbę utraty znacznika. To nie była utrata danych przez aplikację. Pełny końcowy przebieg rzeczywistego Chrome przeszedł bez osłabiania asercji.

Wyniki nie zastępują ręcznego WCAG, sprzętowego GPU, fizycznego telefonu ani rzeczywistej sesji między dwoma urządzeniami. Hosted CI dla nowego commita i publiczne wdrożenie wymagają osobnego sprawdzenia.
