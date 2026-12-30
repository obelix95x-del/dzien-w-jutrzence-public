# Architektura gry — v24

## Założenia

- **Jedna gra, dwa identyczne wejścia:** `dist/index.html` (również przez `file://`) i samodzielny plik offline generowany z tego wejścia. `dist/` jest historycznym katalogiem kodu źródłowego, nie wynikiem kompilacji, którego nie wolno edytować. Zachowujemy ścieżkę, żeby dotychczasowe uruchomienia działały bez migracji.
- **Samodzielna gra edukacyjna:** zero bibliotek wykonawczych, CDN, kont, telemetrii i połączeń z usługami zewnętrznymi. Nie jest potrzebny backend HTTP; dane i zapis pozostają na urządzeniu. Serwer statyczny ułatwia testy i zapewnia przewidywalne pochodzenie (`origin`) zapisu.
- **Fikcja:** wszystkie awatary, miejsca, scenariusze i harmonogramy są wymyślone. Nie dodajemy danych prawdziwych osób ani odtwarzania realnej szkoły.
- **Zgodność:** zachowujemy identyfikatory lekcji, pytań, aktywności i stacji. Zapis to lokalna wygoda, nie szyfrowany magazyn ani dowód zaliczenia zajęć.

## Warstwy i granice odpowiedzialności

| Warstwa | Pliki | Kontrakt |
| --- | --- | --- |
| Katalog edukacyjny | `faculty.js`, `lessons.js`, `classroom.js`, `teacher-help.js` | Stabilne klucze i wartości, brak mutacji danych katalogowych w trakcie gry. Pomoc wyszukuje wyłącznie autorski bank, nie generuje odpowiedzi. |
| Symulacja | `sim-domain.js`, `sim-codec.js`, `sim-storage.js`, `sim-selectors.js`, `sim.js`, `classroom-clock.js`, `activities.js`, `pe-physics.js` | Postęp, nagrody, lokalny zapis, warsztaty i czas. Logika możliwa do uruchomienia w testach bez renderera. |
| Świat i modele | `world.js`, `character-profiles.js`, `character-head.js`, `character-body.js` | Geometria fikcyjnego świata, kolizje i stabilne profile postaci. |
| Sterowanie i grafika | `movement-core.js`, `navigation-geometry.js`, `navigation-baked.js`, `navigation-planner.js`, `player.js`, `art-assets.js`, `render-lighting.js`, `render-pacer.js`, `render-visibility.js`, `renderer.js`, `character-gallery.js`, `audio.js` | Przetwarzanie wejścia, kamera, animacja i renderowanie; zasoby GPU i audio zarządzane w swoim cyklu życia. |
| Interfejs | `index.html`, `style.css`, `ui-core.js`, `ui-shell.js`, `ui-journal.js/css`, `quiz-session.js`, `ui-learning.js/css`, `ui-save-recovery.js`, `ui-activities.js`, `main.js` | Polski interfejs, orkiestracja ekranów, dziennik, interakcje i przekazywanie zdarzeń do symulacji. |
| Narzędzia | `build_offline.py`, `scripts/`, `tests/`, `.github/workflows/` | Powtarzalny pakiet offline, automatyczne testy jednostkowe i przeglądarkowe. |

Moduły pozostają klasycznymi skryptami ładowanymi w jawnej kolejności w HTML ze względu na wymaganie uruchomienia bez serwera: moduły ES ładowane z `file://` są blokowane w części przeglądarek. Nawet przy dalszej migracji do ESM należy generować klasyczny samodzielny pakiet lub utrzymać działającą ścieżkę offline. Samo przeniesienie kodu do frameworka nie jest poprawą jakości. WebGL 2 z kompatybilnością WebGL 1 i awaryjnym renderowaniem CPU oraz izolowane testy mają większą wartość niż zmiana silnika bez pomiarów.

## Kontrakty v20

- `main.js` inicjalizuje zależności i przekazuje je do widoków; `ui-shell` steruje widokiem, fokusem i pompą klatek, a `ui-journal` / `ui-learning` obsługują własne ekrany. Test `architecture-contract.cjs` sprawdza kompletność klasycznych modułów i stylów na wejściu.
- Symulacja korzysta z niezmiennego stanu, jednego przejścia domenowego `finishLesson` i portu zapisu. Stara metoda `recordLesson` pozostaje zgodna. Tożsamość stanu jest rewizją pamięci podręcznej serializacji, niezależną od wykrywania innych kart.
- `movement-core` oferuje czyste funkcje matematyczne i ograniczony zegar kroków; sterownik próbuje wejścia raz na klatkę i aktualizuje symulację w stałych krokach.
- `art-assets` emituje ograniczone, oryginalne profile geometrii przez wspólny kontrakt obu rendererów, bez nadawania kolizji; GPU używa indeksów 16-bit. CPU fallback zachowuje zgodność.
- Ścisłe typy publicznych interfejsów katalogu w `types/catalog.d.ts`; `npm run check:types` sprawdza dziesięć modułów JS, sześć deklaracji oraz jeden kompilacyjny test typów bez generowania kodu. TypeScript jest wyłącznie zależnością deweloperską.

### Domena i nawigacja

- `sim-domain` posiada reguły przejść i stałe, `sim-codec` waliduje, normalizuje i koduje format zapisu, `sim-storage` zarządza dostępem do dwóch historycznych kluczy, `sim-selectors` udostępnia tylko model do odczytu. Fasada `sim` składa moduły, wywołuje zapis i zachowuje zgodność publicznego API; nie wprowadzamy serwera ani zdalnego konta.
- `getDayGuide` i `getOverview` zwracają małe modele widoku. Otwarcie przewodnika nie modyfikuje XP, frekwencji, fazy ani danych magazynu. Kliknięcie aktualnej planowej lekcji ponownie sprawdza dzień, okres, przedmiot i identyfikator; bezpośrednia ścieżka używa istniejącego pojedynczego przejścia zaliczenia, bez teleportacji/stanu siedzenia podczas nauki.
- `navigation-geometry` odpowiada za ograniczenia i testy geometrii; `navigation-planner` buduje deterministyczne pola nawigacyjne z ograniczoną liczbą zadań przygotowawczych. `player` nadal obsługuje wejście, stałe kroki, stany przejściowe i ruch NPC. Kucanie/siedzenie nie aktywują automatycznego prowadzenia; kamera zapisywana jest w bezpiecznej pozycji stojącej.
- `quiz-session` jest izolowanym modelem prezentacji: mapuje możliwe losowe kolejności odpowiedzi do prawidłowych indeksów katalogu. Zatwierdzanie ocen pozostaje w jednej domenie; modele widoków nie stanowią drugiego źródła prawdy.

### Konserwatywne pomijanie rysowania

- `render-visibility` operuje wyłącznie na wizualnych obwiedniach bezpiecznie powiększonych względem znanych modeli postaci. Wymaga jawnej metadanej aktualnej pozycji stojącej; nie wyciąga wniosku na podstawie samej wysokości kamery. Brak flagi, kucanie, przejściowe pozycje, skok, siedzenie, galeria lub niepewna postać pozostają na poprzedniej ścieżce rysowania.
- Test ściany stosujemy tylko do aktualnie zgłoszonej, nieprzezroczystej pojedynczej bryły, z marginesami wewnętrznymi. Nie sumujemy częściowej zasłony kilku ścian. Nie usuwamy NPC z symulacji, cieni kontaktowych ani znaczników. Liczniki ostatniej przyjętej klatki opisują wejściową listę po istniejącym filtrowaniu kondygnacji, nie liczbę wyświetlonych klatek.
- Pamięć GPU i bramka renderowania v17 pozostają bez spekulacyjnej zmiany. Koszt pierwszego wygenerowania odroczonych modeli mierzymy osobno; optymalizacja nie jest uniwersalnym przyspieszeniem każdej klatki.

### Cykl życia interakcji i odczyt danych

- `ui-activities` posiada wstrzykiwane porty prezentacji, otwarcia/zamknięcia, prowadzenia ćwiczenia i aktualizacji. Wygaszenie sesji i callbacków zapobiega przyznawaniu punktów przez stare kontrolki; pauza obejmuje aktywność PE wraz ze wspólnym pagehide. `ui-save-recovery` osobno obsługuje podgląd/wybór/eksport, nie jest drugim źródłem reguł zapisu.
- `getHomeworkOverview` klasyfikuje zachowane i dostępne tematy przed ograniczeniem listy; widok otrzymuje najwyżej 12 aktywnych i 3 historyczne wiersze wraz z licznikami, nie cały rosnący dziennik. `getHomeworkTask` umożliwia sprawdzenie bieżącej pozycji przed otwarciem. Przy zmianie dnia lub przerwy sprawdzamy aktualny widok i deskryptor, reset kamery tylko po rzeczywistym przejściu nowego dnia.
- Bank pomocy rozpoznaje wyłącznie własne autorskie odpowiedzi. Dodatkowe podpowiedzi to etykiety ogólnych pytań, nigdy odpowiedź na zmienione polecenie szczegółowe, bez nagrody za wyszukiwanie i bez generowania tekstu faktograficznego.
- Proceduralne efekty dźwiękowe bez muzyki i zewnętrznych nagrań: strefy akustyczne według semantycznych identyfikatorów pomieszczeń, jeden oczekiwany najnowszy efekt przy odblokowaniu AudioContext, wcześniejsza generacja unieważniana przy pauzie/wyciszeniu. Dotychczasowy limit głosów zachowany. Test programowy nie oznacza oceny brzmienia na sprzęcie.

### Statyczna siatka nawigacji

`navigation-baked.js` to deterministyczny artefakt generowany przez `scripts/bake-navigation.cjs`, a nie drugie źródło semantyki kolizji. Podpis uwzględnia wyłącznie statyczną geometrię nawigacji, parametry kapsuły i wersję algorytmu, nie dekoracje ani modele postaci; kontrola struktury i sumy wykrywa przypadkowe uszkodzenia (nie jest to mechanizm uwierzytelniania danych). W razie braku/niezgodności lub uszkodzenia planista używa dotychczasowego obliczenia tej samej siatki. Test generatora `npm run check:navigation` porównuje dokładne bajty wygenerowanych danych; stała kolejność źródeł w HTML i pakiecie offline. Pomoc G nadal wymaga ruchu gracza, a opcjonalna dodatkowa kontrolka atlasu jawnie przenosi do celu.

## Zapis i prywatność

Symulacja rozpoznaje brak zapisu, zapis zgodny, błąd dostępu, nieznany/uszkodzony format i zmianę zapisu z innego okna. Porównanie surowej wartości przed zapisem ogranicza przestarzałe nadpisania; synchroniczny Web Storage nie zapewnia jednak transakcyjnego compare-and-swap między jednoczesnymi procesami. Nie obiecujemy synchronizacji wielu kart. Zalecana jest jedna aktywna gra na pochodzenie oraz eksport stanu przed migracją.

## Rozwój

1. Zmiana katalogu: stabilne identyfikatory, test wszystkich lekcji i pomocniczych konspektów.
2. Zmiana świata/materiałów: testy geometrii, kolizji, osiągalności stacji i rzeczywista przeglądarka.
3. Zmiana zapisu: scenariusze wcześniejszych wersji, danych uszkodzonych, braku miejsca i konfliktu dwóch kart.
4. Zmiana interfejsu: test układu desktop/dotyk, klawiatury, galerii, ładowania i stanu po przejściu między ekranami.
5. Wydanie: uruchom pełną macierz testów oraz sprawdź zarówno wejście katalogowe, jak i zbudowany plik HTML. Nie traktuj programowego GPU ani emulacji dotyku za pomiar wydajności na telefonie fizycznym.

### Chronione dane i podgląd kopii

Surowy eksport zawiera dokładne dostępne teksty obu lokalnych kluczy (jednostki UTF-16, nie obietnicę bajtów pliku na dysku). Nie odblokowuje zapisu, nie usuwa wierszy. Różne typy plików są rozpoznawane przez jedno parsowanie z limitami; nieznany/zbyt duży wpis może być archiwizowany, ale nie musi być odczytywalny. Podgląd nie zmienia sesji. Po wyraźnym potwierdzeniu zgodnego formatu magazyn sprawdza aktualny stan, generację importu i w przypadku chronionej operacji oba obserwowane klucze, tuż przed próbą zapisu. Brak atomowej synchronizacji Web Storage; jeśli dostawca mógł zapisać przed sygnalizacją błędu, komunikat o niepewnym zapisie nie obiecuje automatycznej cofki. Nigdy nie usuwamy surowej kopii z powodu nieczytelnej struktury. W razie braku trwałego zapisu normalna kopia może być wczytana tylko do bieżącej sesji.

### Dlaczego nie migrujemy automatycznie do asynchronicznego magazynu

Decyzja: zachowujemy synchroniczny Web Storage oraz jedną aktywną kartę na pochodzenie. Porównanie surowych wartości ogranicza konflikt, ale zgodnie ze [standardem HTML](https://html.spec.whatwg.org/multipage/webstorage.html) nie jest atomowym CAS. [Web Locks](https://w3c.github.io/web-locks/) koordynuje wyłącznie uczestniczące klienty w danym kontekście i nie obejmuje starszych kopii gry; [IndexedDB](https://www.w3.org/TR/IndexedDB-3/) zapewnia transakcje we wspólnym magazynie, lecz wymaga asynchronicznego startu i potwierdzania zapisów, a migracja dwóch niezależnych magazynów nie jest atomowa. Pochodzenie `file://` zależy od przeglądarki ([URL Standard](https://url.spec.whatwg.org/#concept-url-origin)). Bez pomiarów realnych problemów z limitem lub równoczesnymi zapisami nie ryzykujemy migracji historycznych dzienników. Kopie i ręczne przywrócenie pozostają drogą transferu; brak zapisu oznacza sesję nietrwałą.

### Trzy logiczne strefy, jeden widok przestrzenny

Nowa nakładana geometria pięter zachowuje oddzielne obszary logiczne do kolizji (`floor0`, `floor1`, `stair2`) i zapis dotychczasowych x/z. Przejście przez rzeczywistą klatkę schodową dzieli ruch na sprawdzone odcinki na granicach stref; odwzorowanie fizyczne zachowuje ciągły ruch i wysokość. Siatki deterministyczne dla trzech stref są generowane ponownie po zmianie semantycznych colliderów. Renderer projektuje klony statycznych brył/znaków/pomieszczeń oraz kamerę/aktorów w tę samą przestrzeń dokładnie raz przy przyjętej klatce. W układzie nakładających się kondygnacji dodatkowy dowód zasłony w GPU jest jawnie ograniczony do zweryfikowanej podstawy fizycznej, stojącej kamery na zajętej kondygnacji poza marginesem otworu. Niezgodność projekcji, nieznane profile, położenie lub szew powodują fail-open, bez zmiany znaczników i świateł. Odrzucanie kafli CPU pozostaje wyłączone w układzie piętrowym. Pamięć GPU i bramki renderu zachowane.

Projektant fikcyjnego wyposażenia (`dist/projektant.html`) jest oddzielnym samodzielnym narzędziem HTML. Ma własny format i lokalny klucz, niezależny od dziennika gry, ze zgodną filozofią ochrony surowego zapisu i jawnym przywracaniem. Nie zmieniamy świata gry na podstawie pliku projektanta. Pakiet wydania może zawierać dodatkowy, osobno hashowany plik projektanta, nie jest on zagnieżdżany w main HTML.


### Materiał skóry i galeria (v24)

Osadzony moduł `face-material.js` jest wyłącznie statycznym neutralnym materiałem fikcyjnej głowy, bez danych osobowych, sieci ani rozszerzenia historycznego formatu zapisu. Klasyczne skrypty ładują profil, materiał, głowę i ciało w jawnej kolejności z jednego wejścia; builder offline nie ma osobnego sztywnego spisu. Galeria korzysta z tej samej siatki i czystej funkcji kadrowania `SchoolGalleryCamera.forProfile`, a jej zegar ruchu nie nalicza czasu podczas ukrycia lub utraconego kontekstu. Synchronizacja postaci przed montowaniem Atlasu nie jest transakcją zapisu, zachowuje jednorazowe nagrody i pozycję gracza.
