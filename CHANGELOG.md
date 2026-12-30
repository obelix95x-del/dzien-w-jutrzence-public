# Publiczna wersja 13

Pełna mechanika edukacyjna i 29 fikcyjnych postaci. Samodzielna konfiguracja bez rzeczywistych nazwisk, nazw placówek, źródeł kadrowych i danych realnych lokalizacji.

## v14 — plac zabaw, ogród i skok, 30 grudnia 2026
- Dopracowane dekoracyjne huśtawki i zadaszenie, płynniejsza wizualna zjeżdżalnia, kolorowa nawierzchnia, oznaczenia, ławka i malowana gra w klasy. Fikcyjne elementy rekreacyjne z zachowaną kolizją i interakcją.
- Ciągły fikcyjny spacer wokół wymyślonego budynku, alejki, ogród, drzewa, ławki i dekoracyjne mozaiki. Dodatkowy punkt odpoczynku w dzienniku. Bez odtwarzania rzeczywistych przejść ani układu szkoły.
- Skok: Spacja, przycisk dotykowy Skok lub B/○ na standardowym padzie. Krótki łuk kamery wraca do poziomu gruntu; nie przechodzi przez przeszkody. Pauza i zmiana miejsca zerują skok.
- Testy regresji 46 lekcji, 56 interakcji, zapisu; 1608 próbek nieblokowanej pętli spacerowej i kontrola skoku, resetu, klawiatury; podgląd placu oraz ogrodu w chmurowej przeglądarce.

## v15 - Higher jump
- Camera hop: 0.80 m (previously 0.36 m), 0.86 s (previously 0.62 s). Collisions and reduced-motion mode preserved.
- Added regression checks for hop height, landing and reduced motion.

## v16 - Canteen and support staff
- Three fictional adult models, two walkers, staff badges, meal choices and break credit.
- Added regression checks for all new actors and activities.

## v17 - Fictional student
- Original student model, broader build, walking and friendly school dialogue. No real likeness.

## v18 - Crouch
- Hold C/Ctrl or X on a controller; touch toggle. Lower camera, slower speed and unchanged collisions. Tested keyboard, simulated controller, pause and reduced-motion behavior.

## v19 - Furniture seating
- 68 local seating positions; E/F sit and stand, preserve safe standing pose and collision boundaries.
- Tested chairs, benches, both floors, input and safe return.

## v20 — 30 grudnia 2026
- W fikcyjnym modelu: pięć sal dydaktycznych na parterze i pięć na piętrze, przeniesione trzy pracownie; 16 przedmiotów i 46 lekcji bez zmian. Pokój nauczycielski z wyposażeniem i interakcją na piętrze. 87 miejsc siedzących.
- Rzeczywiste przechodzenie po 24 stopniach z płynną zmianą wysokości. Bez teleportacji między piętrami w normalnej nawigacji, także przy prowadzeniu G; zapis pozycji na schodach działa. Układ jest wymyślony na potrzeby gry, nie odzwierciedla prawdziwego budynku.
- Test stairs.cjs: wejście, zejście, ciągłość ruchu klawiaturą, automatyczne prowadzenie, obie kondygnacje, pokój kadry i zapis. Testy release, seating, outdoors, crouch, support-staff, gallery i modeli przechodzą.

## v21 — 30 grudnia 2026
- Właściwe piętro nad parterem w jednym fikcyjnym budynku, bez bocznego skrzydła z przejściem. Schody w środku głównego holu, otwór w stropie i balustrady. 24 stopnie i ciągła wysokość kamery, zachowane 5+5 sal i pokój kadry.
- Logiczne warstwy kolizji mają wspólną fizyczną przestrzeń 3D; przejście między nimi bez skoku położenia widocznego dla gracza. Nawigacja G, zapis pozycji na schodach, siadanie i ruch postaci sprawdzone.
- Browser: zweryfikowano elewację dwóch kondygnacji, podejście od przodu, wejście W na piętro i zejście S. Test stairs.cjs potwierdza ciągłość fizycznej pozycji, obie strony i ochronę otworu.

## v22 — 30 grudnia 2026
- Wewnętrzna klatka schodowa przeniesiona na koniec fikcyjnego korytarza, wejście do holu i pierwsze sale wolne. Piętro pozostaje nad parterem. Dłuższy górny korytarz i podest, dwie spokojne strefy wspólne, 5+5 sal dydaktycznych, 89 miejsc do siedzenia.
- Zachowane 24 stopnie, chodzenie bez widocznego skoku pozycji, zejście i nawigacja G z górnego podestu. Testy schodów, sal, siedzenia, dziennika, postaci i terenu przechodzą; w przeglądarce sprawdzono przejście od frontu na koniec korytarza, wejście W i dojście do pokoju nauczycielskiego.

## v23 — 30 grudnia 2026
- Odświeżona, inspirowana przesłaną fotografią fikcyjna elewacja: jasny tynk, przygaszone łososiowe akcenty, ciemne pokrycie dachu, ozdobny lewy szczyt i wyższy prawy blok z płaskim dachem. To interpretacja wyglądu, nie wierna rekonstrukcja rzeczywistej szkoły.
- Zmiana wyłącznie graficzna, zachowane dwa piętra, schody na końcu korytarza, wyposażenie, lekcje, wszystkie interakcje i zapis. Testy release, stairs, seating, outdoors oraz wejście do holu w przeglądarce przechodzą.
- Samodzielny projektant fikcyjnej sali pod `/projektant.html`: wyposażenie, obrót, przeciąganie, siatka, cofanie, lokalny zapis i eksport JSON. Nie odwzorowuje rzeczywistych planów budynków ani dostępu.

## v24 — 30 grudnia 2026
- Fikcyjna postać dyrektora otrzymała elegancki granatowy garnitur o luźniejszym kroju, jasną koszulę, bordowy krawat 3D i brązowe buty; zachowano dotychczasowe fikcyjne rysy postaci i okulary. Nie odtworzono czyjejś twarzy. Nowy opcjonalny element garderoby jest widoczny w modelu gry i galerii.
- Zweryfikowano model w galerii przeglądarkowej, testy geometrii i lekcji. Bez zmiany wnętrz, mechanik lub zapisu.

## v25 — 30 grudnia 2026
- Wszystkie 33 fikcyjne postacie korzystają z odnowionej, gęstszej geometrii twarzy, oczu, nosa, ust i policzków, indywidualnych proporcji oraz 16 autorskich syntetycznych map materiału skóry. Mniej plastikowe światło, większy poziom detalu z bliska. Nie odwzorowuje wizerunków prawdziwych osób; modele nadal są stylizowane.
- Galeria otwiera się w zbliżeniu twarzy i ramion. 33 profile, 132 testowane widoki, osobne testy galerii, materiałów, lekcji i zapisu przeszły. Nie badano FPS na komputerze użytkownika.

## v26 — 30 grudnia 2026
- Dwie fikcyjne postacie uzyskały pełniejsze, naturalne proporcje: większa objętość tułowia, bioder i talii oraz dopasowanie ubrań. Pozostałe profile, twarze, lekcje i zapis bez zmian.

## v27 — 30 grudnia 2026
- Dodano katalog treningowy: wszystkie 46 tematów dostępne bez ocen, zmiany XP i upływu dnia, z wyszukiwaniem oraz filtrem przedmiotu. Osobne 46 ćwiczeń z podpowiedziami i rozwiązaniami.
- Cztery cele Szlaku nauki, rekomendacja kolejnego działania i odzyskiwanie poprzedniej lokalnej kopii przy uszkodzeniu zapisu.
- Dopracowane oświetlenie, niebo, materiały oraz obniżenie kosztu grafiki; płynny obrót i regulacja przybliżenia galerii, detale odzieży fikcyjnych awatarów w ujęciach bliskich.
- Projektant fikcyjnej sali: trzy autorskie aranżacje, materiały podłogi, wygodniejsze sterowanie dotykowe, cofanie i bezpieczniejszy import. Dostępny bezpośrednio ze strony startowej.
- Poprawione mobilne przyciski, układ interfejsu i nawigacja klawiaturą. Zachowana fikcyjna geografia, anonimowość postaci oraz kompatybilność poprzednich zapisów.

## v28 — 30 grudnia 2026
- Fikcyjne awatary mogą trzymać trzy autorskie modele przekąsek (chipsy, frytki, burger) podczas przerw; ruch ręki i łokcia płynnie podnosi rekwizyt, a ograniczenie ruchu zatrzymuje animację. Galeria umożliwia neutralny podgląd u każdej postaci.
- Dwa fikcyjne awatary uczniów: Kacper (zachowany stabilny identyfikator) i nowy Bolek z elegancką garderobą. Dane osobowe, autentyczne wizerunki i plany rzeczywistej szkoły nie są częścią gry. Bolek otrzymał również dekoracyjny efekt opadających fikcyjnych banknotów; podgląd w galerii jest opcjonalny.
- Przerwy na przekąskę nie zmieniają ocen, XP, zapisu ani zachowania pozostałych postaci.
