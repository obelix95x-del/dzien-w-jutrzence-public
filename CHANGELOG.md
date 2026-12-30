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
