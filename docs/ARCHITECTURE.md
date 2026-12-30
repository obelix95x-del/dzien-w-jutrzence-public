# Architektura gry — v16

## Założenia

- **Jedna gra, dwa identyczne wejścia:** `dist/index.html` (również przez `file://`) i samodzielny plik offline generowany z tego wejścia. `dist/` jest historycznym katalogiem kodu źródłowego, nie wynikiem kompilacji, którego nie wolno edytować. Zachowujemy ścieżkę, żeby dotychczasowe uruchomienia działały bez migracji.
- **Samodzielna gra edukacyjna:** zero bibliotek wykonawczych, CDN, kont, telemetrii i połączeń z usługami zewnętrznymi. Nie jest potrzebny backend HTTP; dane i zapis pozostają na urządzeniu. Serwer statyczny ułatwia testy i zapewnia przewidywalne pochodzenie (`origin`) zapisu.
- **Fikcja:** wszystkie awatary, miejsca, scenariusze i harmonogramy są wymyślone. Nie dodajemy danych prawdziwych osób ani odtwarzania realnej szkoły.
- **Zgodność:** zachowujemy identyfikatory lekcji, pytań, aktywności i stacji. Zapis to lokalna wygoda, nie szyfrowany magazyn ani dowód zaliczenia zajęć.

## Warstwy i granice odpowiedzialności

| Warstwa | Pliki | Kontrakt |
| --- | --- | --- |
| Katalog edukacyjny | `faculty.js`, `lessons.js`, `classroom.js`, `teacher-help.js` | Stabilne klucze i wartości, brak mutacji danych katalogowych w trakcie gry. Pomoc wyszukuje wyłącznie autorski bank, nie generuje odpowiedzi. |
| Symulacja | `sim.js`, `classroom-clock.js`, `activities.js`, `pe-physics.js` | Postęp, nagrody, lokalny zapis, warsztaty i czas. Logika możliwa do uruchomienia w testach bez renderera. |
| Świat i modele | `world.js`, `character-profiles.js`, `character-head.js`, `character-body.js` | Geometria fikcyjnego świata, kolizje i stabilne profile postaci. |
| Sterowanie i grafika | `movement-core.js`, `player.js`, `art-assets.js`, `renderer.js`, `character-gallery.js`, `audio.js` | Przetwarzanie wejścia, kamera, animacja i renderowanie; zasoby GPU i audio zarządzane w swoim cyklu życia. |
| Interfejs | `index.html`, `style.css`, `ui-core.js`, `ui-shell.js`, `ui-journal.js/css`, `ui-learning.js/css`, `main.js` | Polski interfejs, orkiestracja ekranów, dziennik, interakcje i przekazywanie zdarzeń do symulacji. |
| Narzędzia | `build_offline.py`, `scripts/`, `tests/`, `.github/workflows/` | Powtarzalny pakiet offline, automatyczne testy jednostkowe i przeglądarkowe. |

Moduły pozostają klasycznymi skryptami ładowanymi w jawnej kolejności w HTML ze względu na wymaganie uruchomienia bez serwera: moduły ES ładowane z `file://` są blokowane w części przeglądarek. Nawet przy dalszej migracji do ESM należy generować klasyczny samodzielny pakiet lub utrzymać działającą ścieżkę offline. Samo przeniesienie kodu do frameworka nie jest poprawą jakości. WebGL 2 z kompatybilnością WebGL 1 i awaryjnym renderowaniem CPU oraz izolowane testy mają większą wartość niż zmiana silnika bez pomiarów.

## Kontrakty v16

- `main.js` inicjalizuje zależności i przekazuje je do widoków; `ui-shell` steruje widokiem, fokusem i pompą klatek, a `ui-journal` / `ui-learning` obsługują własne ekrany. Test `architecture-contract.cjs` sprawdza kompletność klasycznych modułów i stylów na wejściu.
- Symulacja korzysta z niezmiennego stanu, jednego przejścia domenowego `finishLesson` i portu zapisu. Stara metoda `recordLesson` pozostaje zgodna. Tożsamość stanu jest rewizją pamięci podręcznej serializacji, niezależną od wykrywania innych kart.
- `movement-core` oferuje czyste funkcje matematyczne i ograniczony zegar kroków; sterownik próbuje wejścia raz na klatkę i aktualizuje symulację w stałych krokach.
- `art-assets` emituje ograniczone, oryginalne profile geometrii przez wspólny kontrakt obu rendererów, bez nadawania kolizji; GPU używa indeksów 16-bit. CPU fallback zachowuje zgodność.
- Ścisłe typy publicznych interfejsów katalogu w `types/catalog.d.ts`; `npm run check:types` sprawdza cztery moduły bez generowania kodu. TypeScript jest wyłącznie zależnością deweloperską.

## Zapis i prywatność

Symulacja rozpoznaje brak zapisu, zapis zgodny, błąd dostępu, nieznany/uszkodzony format i zmianę zapisu z innego okna. Porównanie surowej wartości przed zapisem ogranicza przestarzałe nadpisania; synchroniczny Web Storage nie zapewnia jednak transakcyjnego compare-and-swap między jednoczesnymi procesami. Nie obiecujemy synchronizacji wielu kart. Zalecana jest jedna aktywna gra na pochodzenie oraz eksport stanu przed migracją.

## Rozwój

1. Zmiana katalogu: stabilne identyfikatory, test wszystkich lekcji i pomocniczych konspektów.
2. Zmiana świata/materiałów: testy geometrii, kolizji, osiągalności stacji i rzeczywista przeglądarka.
3. Zmiana zapisu: scenariusze wcześniejszych wersji, danych uszkodzonych, braku miejsca i konfliktu dwóch kart.
4. Zmiana interfejsu: test układu desktop/dotyk, klawiatury, galerii, ładowania i stanu po przejściu między ekranami.
5. Wydanie: uruchom pełną macierz testów oraz sprawdź zarówno wejście katalogowe, jak i zbudowany plik HTML. Nie traktuj programowego GPU ani emulacji dotyku za pomiar wydajności na telefonie fizycznym.
