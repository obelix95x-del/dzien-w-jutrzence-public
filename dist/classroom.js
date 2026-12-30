/*
 * Autorskie konspekty pełnych zajęć klasy VIII dla szkolnej symulacji.
 * Pokazy i ćwiczenia są scenariuszami fikcyjnymi, nie głosem prawdziwych osób.
 * Etapy są sterowane przez interfejs ucznia; tu znajdują się treści oraz klucze.
 */
(function(root){
"use strict";
/** @type {Record<string,ClassroomPlan>} */
const plans=Object.create(null);
/**
 * @param {string} id
 * @param {string[]} objectives
 * @param {[string,string]} demo
 * @param {[string,string,string][]} practice
 * @param {string[]} summary
 * @param {[string,string]} homework
 */
function add(id,objectives,demo,practice,summary,homework){
 if(plans[id])throw new Error("Powtórzony konspekt "+id);
 plans[id]={objectives,demo:{prompt:demo[0],solution:demo[1]},
 practice:practice.map(([prompt,solution,hint])=>({prompt,solution,hint})),
 summary,homework:{prompt:homework[0],solution:homework[1]}};
}
add("math-cena",
 ["Wskazać podstawę każdej zmiany procentowej.","Zastąpić podwyżkę i rabat mnożnikami.","Obliczać cenę przed zmianą i oceniać kolejne zmiany."],
 ["Sprzęt kosztuje 240 zł. Najpierw jego cenę obniżono o 15%, a potem podwyższono o 20%. Ile kosztuje po każdej zmianie? Czy cena wróciła do początkowej?",
  "Po rabacie: 240·0,85 = 204 zł. Po podwyżce: 204·1,20 = 244,80 zł. Wzrost względem 240 zł to 4,80 zł, czyli 2%. Drugi procent liczymy od 204 zł."],
 [
 ["Zestaw kosztuje 180 zł. Podrożał o 10%, a tydzień potem potaniał o 10%. Oblicz nową cenę i procent zmiany względem początku.","180·1,1 = 198 zł; 198·0,9 = 178,20 zł. Zmiana (178,20 − 180)/180 = −0,01 = −1%. Cena jest niższa o 1%.","Pomnóż oba mnożniki. Nie dodawaj i nie odejmuj procentów od różnych podstaw."],
 ["Po podwyżce o 25% buty kosztują 275 zł. Ile kosztowały przed podwyżką i o jaki procent trzeba obniżyć aktualną cenę, aby wrócić do początkowej?","275 : 1,25 = 220 zł. Rabat 55 zł stanowi 55/275 = 20% aktualnej ceny.","275 zł odpowiada 125% pierwotnej ceny. Procent powrotu licz od 275 zł."],
 ["Dwa sklepy ustaliły cenę 300 zł. W A rabat wynosi 20%, a następnie kod daje dodatkowe 10% od obniżonej ceny. W B jest jeden rabat 28%. Porównaj końcowe ceny i łączny rabat.","A: 300·0,8·0,9 = 216 zł. B: 300·0,72 = 216 zł. W obu przypadkach zostaje 72% ceny, czyli rabat 28%.","Najpierw oblicz iloczyn mnożników zamiast sumy procentów."]
 ],
 ["Podwyżka o p%: mnożnik 1 + p/100; obniżka: 1 − p/100.","Cofając zmianę, dziel przez mnożnik.","Zmianę względem początku oceniasz przez iloraz różnicy i ceny początkowej."],
 ["Cena 320 zł spadła o 25%, a potem wzrosła o 25%. Oblicz cenę i zmianę procentową względem 320 zł.","320·0,75 = 240; 240·1,25 = 300 zł. Spadek 20/320 = 1/16 = 6,25%."]);
add("math-prosta",
 ["Obliczyć współczynnik kierunkowy z dwóch punktów.","Wyznaczyć wyraz wolny i dokładne miejsce zerowe.","Porównywać dwa modele liniowe bez rysowania wykresu."],
 ["Prosta przechodzi przez punkty (−4, 16) i (2, −2). Znajdź wzór oraz miejsce zerowe.",
 "a = (−2 − 16)/(2 − (−4)) = −18/6 = −3. Z 16 = (−3)(−4) + b dostajesz b = 4. Wzór y = −3x + 4; x₀ = 4/3. Podstawienie x = 4/3 daje y = 0."],
 [
 ["Wartości funkcji w x = 1250 i x = 3250 to odpowiednio 6200 oraz 2200. Oblicz a, b i x₀ bez rysowania wykresu.","a = −4000/2000 = −2. b = 6200 + 2·1250 = 8700. x₀ = −8700/(−2) = 4350.","Zmiany y i x licz w tej samej kolejności."],
 ["Prosta y = ax − 9 przechodzi przez punkt (−6, 3). Oblicz a, miejsce zerowe i sprawdź oba przez podstawienie.","3 = −6a − 9, więc 12 = −6a i a = −2. x₀ = −(−9)/(−2) = −9/2. Dla x = −6 dostajesz 12 − 9 = 3, a dla x = −9/2 dostajesz 9 − 9 = 0.","Najpierw wstaw obie współrzędne punktu do wzoru."],
 ["Opłata A to 5 zł oraz 3 zł za jednostkę. Opłata B to 11 zł oraz 2 zł za jednostkę. Kiedy obie są równe? Porównaj koszty dla 10 jednostek.","5 + 3x = 11 + 2x, czyli x = 6. Obie opłaty wynoszą 23 zł. Przy x = 10 A wynosi 35 zł, a B 31 zł; B jest o 4 zł tańsza.","Ułóż po jednym wzorze dla każdej oferty, a potem przyrównaj je."]
 ],
 ["a = Δy/Δx, gdy Δx ≠ 0.","b = y − ax.","Dla a ≠ 0 miejsce zerowe x₀ = −b/a; sprawdź wynik wstawiając do wzoru."],
 ["Linia przechodzi przez (150, 400) i (350, −200). Wyznacz dokładne x₀.","a = −600/200 = −3; b = 400 + 450 = 850; x₀ = 850/3."]);
add("math-potega",
 ["Upraszczać pierwiastki do wspólnej postaci.","Liczyć potęgi i ilorazy ze znakami.","Zachowywać wyniki dokładne bez zaokrąglania."],
 ["Oblicz (√50 + √8)² / (2⁵ : 2³).",
  "√50 = 5√2, √8 = 2√2. Licznik (7√2)² = 98. Mianownik 2⁵ : 2³ = 2² = 4. Wynik 98/4 = 49/2."],
 [
 ["Uprość (√98 − √8)². W jednym zdaniu wyjaśnij, dlaczego nie wolno po prostu odjąć 98 − 8.","(7√2 − 2√2)² = (5√2)² = 50. Kwadrat różnicy zawiera także składnik −2ab, więc nie jest różnicą kwadratów.","Wyłącz kwadraty 49 i 4 spod pierwiastków."],
 ["Oblicz (2⁹ − 2⁷)/2⁷ + (−3)⁰.","2⁹/2⁷ − 1 + 1 = 4. Niezerowa podstawa podniesiona do zera daje 1.","Rozdziel licznik na dwa składniki; potęgi o tej samej podstawie skróć."],
 ["Oblicz √((2 − √16)²) + (−2)³. Zapisz osobno oba składniki.","2 − √16 = −2. Pierwiastek z jego kwadratu wynosi 2, natomiast (−2)³ = −8. Razem −6.","Pierwiastek kwadratowy z kwadratu daje wartość bezwzględną."]
 ],
 ["Wyłącz pełny kwadrat spod pierwiastka.","√(u²) = |u|.","(a − b)² to nie a² − b², a niezerowa podstawa do potęgi 0 daje 1."],
 ["Oblicz (√45 − √5)² / 5.","(3√5 − √5)²/5 = (2√5)²/5 = 20/5 = 4."]);
add("math-uklad",
 ["Oznaczać niewiadome wraz z ich znaczeniem.","Zapisać dwa warunki i wyeliminować niewiadomą.","Sprawdzić oba warunki w zadaniu praktycznym."],
 ["Kupiono 24 bilety: normalne po 9 zł, ulgowe po 6 zł. W sumie zapłacono 180 zł. Ile było każdego rodzaju?",
  "Niech x oznacza normalne, y ulgowe. x + y = 24 i 9x + 6y = 180. Drugie minus 6 razy pierwsze daje 3x = 36, x = 12. Zatem y = 12; 108 + 72 = 180 zł."],
 [
 ["Dwie liczby mają sumę 53. Większa jest o 11 większa od mniejszej. Oblicz obie.","x + y = 53; x − y = 11. Dodajemy: 2x = 64, x = 32, y = 21.","Ustal, która zmienna jest większą liczbą, i dodaj równania."],
 ["Obwód prostokąta to 72 cm, a dłuższy bok ma długość o 6 cm większą od krótszego. Oblicz obydwa boki oraz pole.","x + y = 36; y − x = 6. Stąd y = 21 cm, x = 15 cm; pole 315 cm².","Połowa obwodu to suma dwóch sąsiednich boków."],
 ["W dwóch pojemnikach jest 84 żetony. Przeniesiono jedną trzecią zawartości pierwszego do drugiego i po tej czynności ilości są równe. Ile pierwotnie było żetonów w każdym?","Po przeniesieniu w każdym jest 42. W pierwszym zostało 2/3 początkowej ilości, zatem 42·3/2 = 63. W drugim początkowo 21. Przeniesiono 21, więc oba zawierają 42.","Suma nie zmienia się podczas przenoszenia. Zacznij od stanu końcowego."]
 ],
 ["Nazwij x i y przed ułożeniem równań.","Suma elementów i suma kosztów często dają dwa warunki.","Sprawdź równania i sens wyniku, np. całkowitą liczbę sztuk."],
 ["Na 35 stołach i stolikach są razem 122 nogi: jedne mają 4 nogi, drugie 3. Ile jest każdego rodzaju?","x + y = 35; 4x + 3y = 122. Odejmij 3(x + y) = 105, więc x = 17 czteronożnych i y = 18 trójnożnych."]);
add("math-konkurs-potegi",
 ["Rozpoznawać skracanie wspólnych potęg i różnicę kwadratów.","Kontrolować znaki oraz wartość bezwzględną.","Liczyć licznik i mianownik niezależnie w trudnym wyrażeniu."],
 ["Oblicz [(√52 + √12)(√52 − √12) + (−3)²] / [(5⁴ : 5²) − 18].",
  "Licznik = 52 − 12 + 9 = 49. Mianownik = 5² − 18 = 7. Wynik 7. Użycie różnicy kwadratów oszczędza rozpisywania długich pierwiastków."],
 [
 ["Oblicz [√((√3 − 5)²) + √27] / √3. Podaj dokładny wynik i nie zaokrąglaj.","Ponieważ √3 < 5, pierwiastek z kwadratu wynosi 5 − √3. Licznik 5 − √3 + 3√3 = 5 + 2√3. Wynik 2 + 5/√3 = 2 + 5√3/3.","Ustal znak wyrażenia pod kwadratem; dopiero potem uprość."],
 ["Oblicz (10⁵ − 10³)/(2³·5³) − (−2)⁴.","2³·5³ = 10³, więc ułamek = 10² − 1 = 99. (−2)⁴ = 16. Wynik 83.","Zapisz iloczyn o tej samej potędze jako (2·5)³."],
 ["Oblicz [ (√99 + √44)² − (−4)³ ] / [ 2⁶ : 2³ + (−5)⁰ ]. Zapisz licznik i mianownik.","√99 = 3√11, √44 = 2√11. Licznik (5√11)² − (−64) = 275 + 64 = 339. Mianownik 8 + 1 = 9. Wynik 339/9 = 113/3.","Nie zamieniaj kwadratu sumy w sumę kwadratów, uważaj na odejmowanie ujemnej liczby."]
 ],
 ["Nie rozwijaj dużych potęg, gdy można skrócić czynniki.","Rozpoznaj (a + b)(a − b) = a² − b².","Najpierw znaki i nawiasy, potem działania; wynik zostaw w postaci dokładnej."],
 ["Oblicz [(√63 + √28)(√63 − √28) − (−3)³] / (2⁵ : 2³).","Licznik 63 − 28 + 27 = 62. Mianownik 4; wynik 62/4 = 31/2."]);
add("physics-wozek",
 ["Rozróżniać prędkość, przyspieszenie i siłę wypadkową.","Obierać zwrot dodatni i liczyć ze znakami.","Stosować I i II zasadę dynamiki w ruchu po prostej."],
 ["Przyjmij prawo jako plus. Wózek 4 kg jedzie w prawo 12 m/s. Siły: 6 N w prawo i 18 N w lewo. Jaki będzie zwrot przyspieszenia i prędkość po 3 s?",
  "Fw = 6 − 18 = −12 N, a = −12/4 = −3 m/s². v = 12 − 3·3 = +3 m/s. Przyspieszenie zwrócone jest w lewo, lecz wózek nadal jedzie w prawo."],
 [
 ["Wózek porusza się w lewo z szybkością 5 m/s, a siły 7 N w prawo i 7 N w lewo równoważą się. Opisz ruch przez następne 4 s i oblicz drogę.","Siła wypadkowa 0 N, przyspieszenie 0. Wózek jedzie stale w lewo 5 m/s i przebywa 20 m w 4 s.","Przy zerowej wypadkowej prędkość pozostaje stała."],
 ["Na wózek 6 kg działa poziomo siła 14 N w lewo. Chcemy otrzymać przyspieszenie 3 m/s² w prawo. Oblicz wartość i zwrot drugiej siły.","Potrzeba Fw = +18 N. Równanie F₂ − 14 = 18 daje F₂ = +32 N, czyli 32 N w prawo.","Najpierw oblicz wymaganą wypadkową, dopiero potem brakującą siłę."],
 ["Wózek 3 kg jedzie 10 m/s w prawo. Wypadkowa 6 N w lewo działa 4 s. Oblicz a, wartość i zwrot końcowej prędkości oraz czas zatrzymania przy dalszym działaniu siły.","a = −2 m/s²; v = 10 − 2·4 = +2 m/s. Zatrzymanie od początku działania siły nastąpi po 5 s, czyli po jeszcze jednej sekundzie od ostatniego pomiaru.","Na prędkość wpływa znak przyspieszenia. Czas zatrzymania wynika z v = 0."]
 ],
 ["Fw = ma; zwrot a jest taki jak Fw.","Jeśli Fw = 0, ciało odpoczywa lub zachowuje dotychczasową prędkość.","Hamowanie nie oznacza natychmiastowej zmiany zwrotu ruchu."],
 ["Ciało 5 kg jedzie 7 m/s w lewo. Wypadkowa 10 N w prawo działa 2 s. Podaj końcową prędkość ze zwrotem.","a = +2 m/s². v = −7 + 4 = −3 m/s, czyli 3 m/s w lewo."]);
add("physics-prad",
 ["Łączyć moc, natężenie, napięcie i czas.","Przeliczać J, Wh i kWh bez mieszania jednostek.","Rozumieć podział napięć w idealnym szeregu."],
 ["W modelu urządzenie zasilane 18 V pobiera 0,25 A przez 8 min. Oblicz moc i energię w J oraz Wh.",
  "P = 18·0,25 = 4,5 W. t = 480 s. E = 4,5·480 = 2160 J. Ponieważ 1 Wh = 3600 J, energia wynosi 0,6 Wh."],
 [
 ["Wirtualna lampka pobiera 250 mA przy 6 V. Oblicz moc i energię zużytą przez 2 min.","250 mA = 0,25 A. P = 6·0,25 = 1,5 W. E = 1,5·120 = 180 J.","Najpierw zamień miliampery na ampery."],
 ["Modelowe urządzenie 900 W działa 20 minut. Oblicz energię w kWh i Wh.","900 W = 0,9 kW, 20 min = 1/3 h. E = 0,9·1/3 = 0,30 kWh = 300 Wh.","Przy kWh używaj kW i godzin."],
 ["Idealne opory 2 Ω i 4 Ω są połączone szeregowo ze źródłem 12 V. Oblicz prąd w obwodzie oraz napięcie i moc na oporze 4 Ω.","R = 2 + 4 = 6 Ω. I = 12/6 = 2 A. Na 4 Ω: U = 2·4 = 8 V, P = 8·2 = 16 W.","W szeregu prąd jest wspólny, ale całe napięcie źródła nie przypada na jeden opór."]
 ],
 ["P = U·I, E = P·t.","1 kW = 1000 W; 1 Wh = 3600 J.","Szereg: R zastępczy jest sumą oporów, natężenie wspólne."],
 ["Urządzenie 600 W pracuje 15 minut w modelu. Oblicz E w kWh oraz J.","E = 0,6·0,25 = 0,15 kWh. Alternatywnie 600·900 = 540 000 J."]);
add("physics-czas",
 ["Przeliczać drogę, czas i szybkość między jednostkami.","Wyznaczać szybkość średnią z całego czasu wraz z postojem.","Rozwiązywać zadania odwrotne o brakującej szybkości."],
 ["Robot przebywa 2,4 km z szybkością 12 km/h i wraca tą samą drogą z szybkością 8 km/h. Nie robi postojów. Oblicz średnią szybkość.",
  "Pierwszy czas: 2,4/12 = 0,2 h; drugi: 2,4/8 = 0,3 h. Suma drogi to 4,8 km, czasu 0,5 h. vśr = 4,8/0,5 = 9,6 km/h."],
 [
 ["Przejazd obejmuje 6 km w 20 min, postój 10 min oraz 4 km w 10 min. Oblicz średnią szybkość wraz z postojem.","Suma drogi 10 km, czasu 40 min = 2/3 h, vśr = 10/(2/3) = 15 km/h.","Postój zwiększa mianownik ułamka, nie drogę."],
 ["Trasa 1,8 km trwała 3 min. Oblicz szybkość średnią w m/s i km/h.","1800 m/180 s = 10 m/s. 10·3,6 = 36 km/h.","Zamień kilometry na metry i minuty na sekundy."],
 ["Robot ma pokonać łącznie 12 km ze średnią szybkością 12 km/h bez postoju. Pierwsze 4 km jedzie 8 km/h. Z jaką szybkością musi pokonać pozostałą część?","Łączny czas 12/12 = 1 h. Pierwsza część trwa 4/8 = 0,5 h. Na 8 km zostało 0,5 h, więc potrzeba szybkości 16 km/h.","Wyznacz łączny dostępny czas, odejmij czas pierwszego odcinka."]
 ],
 ["vśr = suma dróg / suma czasów.","Średnia arytmetyczna szybkości jest właściwa tylko w określonych warunkach, np. w dwóch równych czasach jazdy bez postojów.","Przeliczaj minuty na godziny lub sekundy zgodnie z jednostkami."],
 ["Dwa odcinki po 5 km pokonano z szybkościami 10 i 20 km/h. Pomiędzy nimi był postój 15 minut. Oblicz średnią szybkość.","Czas 0,5 + 0,25 + 0,25 = 1 h; droga 10 km, więc 10 km/h."]);
add("physics-cieplo",
 ["Stosować Q = mcΔT i pilnować jednostek.","Bilansować ciepło przy mieszaniu wody.","Łączyć energię elektryczną z ogrzewaniem i sprawnością."],
 ["W modelu podgrzewamy 0,3 kg wody o 20°C. Przyjmij c = 4200 J/(kg·°C). Ile energii potrzeba i ile czasu przy użytecznej mocy 140 W?",
  "Q = 0,3·4200·20 = 25 200 J. t = Q/P = 25 200/140 = 180 s = 3 min."],
 [
 ["Zmieszano 0,5 kg wody o 30°C i 0,25 kg wody o 90°C, bez strat ciepła. Oblicz temperaturę końcową.","Po skróceniu wspólnego c: T = (0,5·30 + 0,25·90)/0,75 = (15 + 22,5)/0,75 = 50°C.","Dla tej samej substancji użyj średniej ważonej masami."],
 ["0,6 kg wody w modelu ogrzano o 5°C. Przyjmij c = 4200 J/(kg·°C). Ile energii pobrała woda, a ile trwało to przy użytecznej mocy 70 W?","Q = 0,6·4200·5 = 12 600 J. t = 12 600/70 = 180 s = 3 min.","Q liczymy z masy, ciepła właściwego i różnicy temperatur; następnie t = Q/P."],
 ["Urządzenie modelowe ma moc 60 W, działa 7 min, a 80% pobranej energii ogrzewa 0,2 kg wody. Jaki będzie wzrost temperatury? c = 4200 J/(kg·°C).","E = 60·420 = 25 200 J; Q = 0,8E = 20 160 J. mc = 840 J/°C, ΔT = 20 160/840 = 24°C.","Najpierw energia pobrana, potem jej użyteczna część, dopiero na końcu ΔT."]
 ],
 ["Q = mcΔT; różnica °C ma taką samą wartość liczbową jak różnica K.","Przy idealnym mieszaniu energia oddana = pobrana.","Jeśli część energii jest tracona, do wody trafia tylko użyteczna część."],
 ["0,4 kg wody ogrzewane jest idealnie mocą 120 W przez 7 min. c = 4200 J/(kg·°C). Oblicz ΔT.","Q = 120·420 = 50 400 J. ΔT = 50 400/(0,4·4200) = 30°C."]);
add("physics-konkurs-zwrot",
 ["Rozpoznać moment zatrzymania i odwrócenia zwrotu.","Rozdzielać doświadczenie na etapy o stałym przyspieszeniu.","Odróżniać całkowitą drogę od wartości przemieszczenia."],
 ["Wózek jedzie początkowo 6 m/s w prawo. Przez 4 s przyspieszenie ma wartość 2 m/s² i zwrot w lewo, również po zatrzymaniu. Wyznacz moment zatrzymania, końcową prędkość i drogę.",
  "v = 6 − 2t, więc v = 0 po 3 s. Po 4 s v = −2 m/s (w lewo). Droga przed zmianą zwrotu: (6+0)·3/2 = 9 m; później (0+2)·1/2 = 1 m. Razem 10 m; przemieszczenie wynosi 8 m w prawo."],
 [
 ["Robot 2 kg jedzie 9 m/s w lewo. Stała wypadkowa 6 N w prawo działa 5 s. Kiedy zatrzyma się, co dalej zrobi i jaka będzie końcowa prędkość?","a = +3 m/s²; v = −9 + 3t. Po 3 s v = 0. Przez kolejne 2 s jedzie w prawo. Po 5 s v = +6 m/s.","Najpierw ustal v = 0, a później sprawdź znak końcowego v."],
 ["Robot 4 kg zmienił w ciągu 3 s prędkość z 5 m/s w prawo na 1 m/s w lewo. Pierwsza siła pozioma wynosi 10 N w prawo. Oblicz wartość i zwrot drugiej stałej siły.","a = (−1−5)/3 = −2 m/s², Fw = −8 N. 10 + F₂ = −8, więc F₂ = −18 N, czyli 18 N w lewo.","Różnica końcowej i początkowej prędkości uwzględnia znaki."],
 ["Ciało ma prędkość 4 m/s w prawo. Przez 3 s a = −2 m/s², następnie przez 4 s a = +2 m/s². Oblicz czas ruchu w lewo i końcową prędkość.","W pierwszej fazie zatrzymuje się po 2 s i przez 1 s jedzie w lewo; v₁ = −2 m/s. W drugiej fazie po 1 s znów się zatrzymuje, potem 3 s jedzie w prawo. Łącznie 2 s ruchu w lewo, v końcowa +6 m/s.","Oblicz prędkość na końcu każdego etapu i szukaj w nim miejsca, gdzie v = 0."]
 ],
 ["Nie mnożysz prędkości końcowej przez cały czas ruchu przyspieszonego.","Podziel drogę na przedziały przed i po zatrzymaniu.","Przemieszczenia sumują się ze znakami, drogi zawsze jako wartości nieujemne."],
 ["Ciało zaczyna z 8 m/s w prawo; a = −4 m/s² przez 3 s. Oblicz końcową prędkość, drogę i przemieszczenie.","v = 8 − 12 = −4 m/s. Zatrzymanie po 2 s. Droga 8·2/2 + 4·1/2 = 10 m. Przemieszczenie 8 − 2 = 6 m w prawo."]);
add("polish-narrator",["Rozróżniać autora, narratora i bohatera.","Określać osobę narracji i jej zakres wiedzy.","Uzasadniać interpretację na podstawie słów tekstu."],
 ["Przeczytaj: „Przy drzwiach usłyszałem szelest. Nie wiedziałem, kto wszedł do sali”. Kto mówi i czego nie można ustalić?",
 "Narrator jest uczestnikiem (usłyszałem, nie wiedziałem), używa pierwszej osoby. Nie zna tożsamości wchodzącej osoby. Nie wolno utożsamić go z rzeczywistym autorem."],
 [["Tekst: „Mira spojrzała przez okno. Obawiała się, że nie zdąży na próbę. W korytarzu ktoś roześmiał się głośno”. Określ osobę narracji, wskaż myśl i widoczne lub słyszalne zdarzenia. Czy wiadomo, kto się śmieje?","Trzecia osoba („spojrzała”). Myśl/stany wewnętrzne: obawa przed spóźnieniem. Obserwacje: spojrzenie przez okno i śmiech na korytarzu. Nie wiadomo, czyj jest śmiech.","Szukaj form czasowników oraz informacji dostępnej wyłącznie w myślach postaci."],
 ["Zmień na narrację pierwszoosobową bez zmiany czasu i sensu: „Tomek otwiera zeszyt. Słucha uważnie, lecz nie rozumie ostatniego zdania”. Następnie wyjaśnij różnicę między narratorem a autorem.","Przykład: „Otwieram zeszyt. Słucham uważnie, lecz nie rozumiem ostatniego zdania”. Narrator to głos w opowieści, autor jest twórcą tekstu.","Zamień czasowniki trzeciej osoby na pierwszą, zachowując teraźniejszość."]],
 ["Osoba narracji nie przesądza, kto jest autorem.","Informację o myślach odróżniaj od obserwacji zachowania.","Wniosek uzasadnij konkretnym słowem lub fragmentem."],
 ["Napisz po dwa oryginalne zdania narracji pierwszo- i trzecioosobowej, w obu wariantach opisz ten sam moment przy tablicy.","Przykład: „Podeszłam do tablicy. Czekałam na pytanie”. / „Podeszła do tablicy. Czekała na pytanie”. Zachowano czynności i czas, zmieniono osobę."]);
add("polish-argument",["Budować tezę, argument i przykład.","Odpowiadać na kontrargument bez zmiany tematu.","Oceniać siłę wniosku względem dostępnych danych."],
 ["Dyskutujemy: „Warto wydłużyć czas pracy w bibliotece”. Zaproponuj tezę, uzasadnienie i przykład.",
 "Teza: warto wydłużyć czas pracy, jeśli są ku temu możliwości. Argument: uczniowie mający zajęcia po lekcjach zyskają dostęp do książek. Przykład modelowy: grupa z treningu docierałaby do biblioteki na dodatkowy kwadrans. Wniosek: zmiana pomogłaby tej grupie."],
 [["Opracuj miniargumentację (4–5 zdań) do pytania: czy warto sprawdzać obliczenia po rozwiązaniu zadania? Podaj argument, konkretny przykład i krótkie podsumowanie.","Przykład: warto sprawdzać. Powtórne wstawienie wyniku do równania wykrywa zły znak. Uczeń może zauważyć, że jego miejsce zerowe nie daje y = 0. Dlatego kontrola nie jest stratą czasu, lecz sposobem na uniknięcie błędu.","Nie powtarzaj samego „warto”. W przykładzie pokaż mechanizm korzyści."],
 ["Modelowa ankieta: 18 z 30 uczniów jednej klasy poparło kącik nauki. Ułóż rzetelny wniosek, a potem kontrargument do tezy, że wszystkie klasy na pewno chcą tego samego.","Rzetelny: 60% badanych uczniów tej klasy poparło pomysł. Kontrargument: jedna klasa nie reprezentuje wszystkich klas; potrzebne są dodatkowe dane. Nie wynika też realizacja pomysłu.","Policz udział i nazwij dokładnie badaną grupę."]],
 ["Teza odpowiada na pytanie problemowe, argument ją uzasadnia.","Przykład musi pokazywać związek z argumentem.","Nie wyciągaj wniosków większych niż dostępne dowody."],
 ["Napisz krótki wstęp i zakończenie do rozprawki: czy współpraca pomaga w nauce?","Model: „Współpraca może pomagać uczniom, jeśli każdy bierze udział. Pokażę, dlaczego wymiana różnych pomysłów jest cenna”. Zakończenie: „Razem łatwiej zauważyć przeoczenia, dlatego warto współpracować, pamiętając o samodzielności”." ]);
add("polish-skladnia",["Znajdować orzeczenia i części zdania złożonego.","Oddzielać przecinkiem zdanie podrzędne.","Rozpoznawać relacje czasu, przyczyny i warunku."],
 ["Popraw zapis: „Jeśli otworzymy podręcznik zobaczymy schemat”. Wskaż orzeczenia i rodzaj relacji.",
 "„Jeśli otworzymy podręcznik, zobaczymy schemat”. Orzeczenia: otworzymy, zobaczymy. Część rozpoczynająca się od „jeśli” wyraża warunek; przecinek stoi po całym zdaniu podrzędnym."],
 [["Wstaw przecinki i zaznacz orzeczenia: a) „Zatrzymaliśmy się ponieważ zrobiło się ciemno” b) „Gdy ucichły rozmowy rozpoczęła się prezentacja”. Nazwij zależność w każdym zdaniu.","a) Zatrzymaliśmy się, ponieważ zrobiło się ciemno. Orzeczenia: zatrzymaliśmy się; zrobiło się ciemno. Relacja przyczyny. b) Gdy ucichły rozmowy, rozpoczęła się prezentacja. Orzeczenia: ucichły; rozpoczęła się. Relacja czasu.","Najpierw wyszukaj formy czasowników, potem ustal, na jakie pytanie odpowiada część podrzędna."],
 ["Przekształć „Oddamy arkusze po zakończeniu zajęć” w zdanie złożone. Użyj spójnika kiedy lub gdy i zaznacz przecinek. W drugiej wersji umieść zdanie podrzędne na końcu.","„Gdy zakończą się zajęcia, oddamy arkusze”. Lub „Oddamy arkusze, gdy zakończą się zajęcia”. Przecinek w obu wersjach oddziela zdanie podrzędne i nadrzędne.","Nie zgub znaczenia „po zakończeniu”; zmień wyrażenie przyimkowe w część z czasownikiem."]],
 ["Przecinek rozdziela całe zdania składowe, a nie dowolne wyrazy.","Przyczyna odpowiada na „dlaczego?”, warunek na „pod jakim warunkiem?”, czas na „kiedy?”.","Pamiętaj o orzeczeniu także w części podrzędnej."],
 ["Zapisz po jednym zdaniu złożonym ze spójnikami ponieważ, gdy i jeśli. Podkreśl słownie orzeczenia i wyjaśnij relacje.","Przykład: „Zostaliśmy, ponieważ padało” (zostaliśmy, padało; przyczyna). „Gdy zadzwonił dzwonek, wyszliśmy” (zadzwonił, wyszliśmy; czas). „Jeśli skończymy, odpoczniemy” (skończymy, odpoczniemy; warunek)."]);
add("english-reporter",["Rozpoznawać sygnały zakończonego czasu i doświadczenia.","Tworzyć Past Simple oraz Present Perfect.","Układać poprawne pytania o przeszłość."],
 ["Uzupełnij rozmowę: „I ___ the museum last Saturday (visit). I ___ never ___ this science exhibition before (see)”. Wyjaśnij czasy.",
 "I visited the museum last Saturday. I have never seen this science exhibition before. Last Saturday to zamknięta przeszłość; have seen opisuje dotychczasowe doświadczenie."],
 [["Uzupełnij: a) The team ___ (win) yesterday. b) We ___ (know) our teacher since September, and we still attend the class. c) I ___ (finish) the exercise an hour ago. Dopisz polskie znaczenia.","a) won – drużyna wygrała wczoraj. b) have known – znamy nauczyciela od września. c) finished – skończyłem ćwiczenie godzinę temu. Czas zakończony: Past Simple; trwająca relacja: Present Perfect.","Znajdź yesterday, since i ago, a potem wybierz właściwą formę."],
 ["Ułóż dwa pytania: „Kiedy wczoraj wróciłeś?” oraz „Czy kiedykolwiek odwiedziłeś Londyn?”. Odpowiedz pełnymi zdaniami według przykładowej sytuacji: powrót o 17:00, do Londynu jeszcze nie pojechałeś.","When did you come back yesterday? I came back at five p.m. Have you ever visited London? No, I have never visited London.","Po did podstawowa forma czasownika; po have/has trzecia."]],
 ["Past Simple opisuje zakończony czas, np. yesterday i ago.","Present Perfect: have/has + past participle, np. have seen.","Po did nie dodajemy końcówki czasu przeszłego do głównego czasownika."],
 ["Napisz trzy zdania o fikcyjnym weekendzie: dwa z konkretnym minionym momentem i jedno opisujące dotychczasowe doświadczenie.","Przykład: I played football on Saturday. I watched a film yesterday. I have never visited Scotland. Pierwsze dwa to Past Simple, trzecie Present Perfect."]);
add("english-exchange",["Pytać o drogę i stosować uprzejme zwroty.","Zachować szyk w pytaniu pośrednim.","Rozumieć informację o terminie i odpowiadać na prośbę."],
 ["Gość pyta po angielsku: „Excuse me, where is the school library?” Ułóż uprzejmą odpowiedź, jeśli biblioteka jest obok sali muzycznej. Przekształć też pytanie w pośrednie.",
 "The library is next to the music room. Could you tell me where the school library is, please? Po where szyk brzmi: podmiot, a potem is."],
 [["Napisz cztery krótkie wypowiedzi po angielsku: prośba o powtórzenie nazwiska; pytanie pośrednie o lokalizację sali; wskazówka „skręć w prawo za biblioteką”; podziękowanie.","Could you say your surname again, please? Could you tell me where the classroom is? Turn right after the library. Thank you for your help.","Użyj Could you…?, where + podmiot + czasownik oraz turn right."],
 ["Bibliotekarz mówi: „You can borrow two books. They are due on Monday.” Zapisz po polsku dwa ustalenia. Napisz później po angielsku pytanie, czy możesz przedłużyć termin.","Można wypożyczyć dwie książki; trzeba oddać je najpóźniej w poniedziałek. Przykład pytania: Could I keep the books for another week, please?","Due on Monday oznacza termin zwrotu, nie termin odbioru."]],
 ["Could you…? + podstawowa forma czasownika.","W pytaniu pośrednim where the room is, nie where is the room.","Due informuje, kiedy trzeba oddać książki."],
 ["Ułóż dialog czterech krótkich wypowiedzi: gość pyta o salę, otrzymuje wskazówkę i dziękuje.","Przykład: Excuse me, could you tell me where the art room is? / It is next to the library. / Thank you! / You're welcome."]);
add("english-condition",["Tworzyć poprawny first conditional.","Rozróżniać warunek od przyszłego skutku.","Stosować przeczenie oraz właściwy szyk."],
 ["Dokończ: „If we ___ (finish) early, we ___ (play) outside”. Następnie utwórz wersję przeczącą warunkowi.",
 "If we finish early, we will play outside. Przykład wersji z przeciwnym warunkiem: If we do not finish early, we will not play outside. Po if Present Simple, w skutku will + bezokolicznik."],
 [["Uzupełnij: a) If it ___ (rain), we ___ (stay) in the hall. b) We ___ (go) home if the lesson ___ (finish) early. c) If she ___ (not find) her notebook, I ___ (help) her.","a) rains / will stay. b) will go / finishes. c) does not find / will help. Przy it/she w Present Simple użyj odpowiedniej formy.","Nie wstawiaj will do członu z if w pierwszym trybie warunkowym."],
 ["Przetłumacz i zmień kolejność części bez zmiany sensu: „Jeśli jutro przyjdziemy wcześniej, pomożemy klasie”. Dodaj własny przykład o sporcie.","If we arrive earlier tomorrow, we will help the class. / We will help the class if we arrive earlier tomorrow. Przykład: If our team trains regularly, we will improve.","Gdy człon z if jest pierwszy, umieść przecinek po nim."]],
 ["Warunek możliwy w przyszłości: if + Present Simple.","Skutek: will + podstawowa forma.","Nie dodawaj will w typowym członie warunkowym first conditional."],
 ["Napisz własny plan z trzema zdaniami first conditional dotyczącymi szkolnego dnia, w tym jedno przeczące.","Przykład: If it is sunny, we will go outside. If I have time, I will read. If we do not find the ball, we will not play football."]);
add("chemistry-roztwor",["Obliczać stężenie masowe.","Uwzględniać zmianę masy roztworu przy rozcieńczaniu.","Odróżniać masę rozpuszczonej substancji od masy całości."],
 ["Modelowy roztwór ma masę 200 g i stężenie 12%. Dolewamy 40 g wody. Jakie jest nowe stężenie?",
 "Masa substancji 0,12·200 = 24 g. Nowa masa roztworu 240 g, masa substancji pozostaje 24 g. Stężenie 24/240·100% = 10%."],
 [["W wirtualnym zadaniu 30 g cukru dodano do 270 g wody. Oblicz stężenie. Następnie podaj stężenie po dodaniu dalszych 200 g samej wody.","Przed dolaniem: 30/300·100% = 10%. Po dolaniu: 30/500·100% = 6%.","Najpierw znajdź masę całego roztworu."],
 ["Roztwór 250 g miał stężenie 8%. W modelu odparowało 50 g wody bez utraty substancji i wytrącania kryształów. Oblicz stężenie końcowe i wyjaśnij jego zmianę.","Substancja 20 g, po odparowaniu masa całości 200 g. Stężenie 20/200·100% = 10%. Woda ubyła, a masa rozpuszczonej substancji jest taka sama.","Odejmij wyłącznie masę wody od całego roztworu."]],
 ["c% = masa substancji / masa roztworu · 100%.","Dolanie samej wody zwiększa masę roztworu, nie masę substancji.","Odparowanie samej wody zwiększa stężenie, jeśli substancja pozostaje rozpuszczona."],
 ["Ile wody należy dodać w modelu do 100 g roztworu 20%, aby otrzymać roztwór 8%?","Masa substancji 20 g; masa docelowa 20/0,08 = 250 g. Trzeba dodać 150 g wody."]);
add("chemistry-atomy",["Rozróżniać indeks dolny i współczynnik.","Liczyć atomy w zapisie z nawiasem.","Bilansować szkolne równania bez zmiany wzorów substancji."],
 ["Policz atomy w 2Al₂O₃. W jaki sposób dobierzesz współczynnik przed O₂ w równaniu 4Al + ___ O₂ → 2Al₂O₃?",
 "Po prawej są 4 atomy Al i 6 O. Współczynnik przed O₂ to 3, bo 3·2 = 6. Współczynniki zmieniamy, indeksów dolnych nie."],
 [["Policz atomy każdego pierwiastka w 3Ca(OH)₂ oraz 2CO₂. Zapisz wyniki osobno dla każdego wzoru.","3Ca(OH)₂: Ca 3, O 6, H 6. 2CO₂: C 2, O 4.","Współczynnik przed całością mnoży wszystkie atomy; indeks za nawiasem mnoży jego zawartość."],
 ["Uzupełnij współczynniki w dwóch równaniach na papierze: ___ Na + ___ Cl₂ → ___ NaCl oraz ___ H₂ + ___ O₂ → ___ H₂O. Podaj bilans atomów stron.","2Na + Cl₂ → 2NaCl: po 2 Na i 2 Cl. 2H₂ + O₂ → 2H₂O: po 4 H i 2 O. To ćwiczenie zapisu, nie doświadczenie do samodzielnego przeprowadzenia.","Najpierw zrównaj pierwiastek, który występuje jako cząsteczka dwuatomowa."]],
 ["Indeks zmienia skład cząsteczki, a współczynnik liczbę takich jednostek.","Podczas bilansowania nie zmieniaj indeksów.","Liczby atomów poszczególnych pierwiastków po obu stronach muszą być równe."],
 ["Uzupełnij współczynniki na papierze: ___ Fe + ___ O₂ → ___ Fe₂O₃. Skontroluj oba pierwiastki.","4Fe + 3O₂ → 2Fe₂O₃; po obu stronach 4 Fe i 6 O."]);
add("chemistry-kwasy-zasady",["Klasyfikować odczyn według pH w 25°C.","Rozpoznawać prosty zapis neutralizacji.","Ostrożnie wnioskować o składzie na podstawie pH."],
 ["Wirtualne próbki mają pH 3, 7 i 11 w 25°C. Jakie mają odczyny? Czy znamy skład próbki pierwszej?",
 "pH 3: kwasowy; pH 7: obojętny; pH 11: zasadowy. Z samej wartości pH nie wynika tożsamość rozpuszczonej substancji."],
 [["Uporządkuj pH 2, 5, 7, 9 od najbardziej kwasowego do najbardziej zasadowego. Określ odczyn każdego roztworu w 25°C.","Rosnąco 2, 5, 7, 9. Dwa pierwsze kwasowe, 7 obojętny, 9 zasadowy.","Porównaj każdą wartość z 7; mniejsza wartość pH oznacza bardziej kwasowy odczyn."],
 ["Na tablicy widnieje HCl + KOH → KCl + H₂O. Wskaż kwas, zasadę, sól i wodę. Wyjaśnij nazwę reakcji.","HCl to kwas, KOH zasada, KCl sól, a H₂O woda. To przykład neutralizacji. Nie przesądzamy pH mieszaniny bez informacji o ilościach reagentów; zadanie jest wyłącznie teoretyczne.","Kwas i zasada znajdują się po lewej stronie, produkty po prawej."]],
 ["W 25°C pH < 7: odczyn kwasowy, = 7 obojętny, > 7 zasadowy.","pH samodzielnie nie identyfikuje substancji.","Neutralizacja typowo prowadzi do soli i wody."],
 ["Wymień dwie informacje, które daje odczyt pH 4 i których nie daje bez dodatkowych pomiarów.","Daje informację o kwasowym odczynie w 25°C i niższym pH niż woda obojętna. Nie identyfikuje kwasu ani całkowitej ilości substancji; nie jest instrukcją użycia roztworu."]);
add("biology-dziedziczenie",["Odróżniać genotyp od fenotypu i gametę od pary alleli.","Rysować model krzyżówki genetycznej.","Obliczać prawdopodobieństwo cech i rozważać różne genotypy."],
 ["W fikcyjnej roślinie A warunkuje fiolet, a recesywne a biel przy pełnej dominacji. Jakie potomstwo może dać krzyżówka Aa × Aa?",
 "Każdy rodzic daje gametę A lub a. W tabeli 2×2 wpisujemy AA, Aa, Aa, aa. Genotypy: 1/4 AA, 1/2 Aa i 1/4 aa. Fenotypy: 3/4 fiolet i 1/4 biel."],
 [["Rozpisz możliwe gamety i genotypy potomstwa w krzyżówce AA × aa. Podaj fenotyp potomstwa i wyjaśnij, czemu nie ma połowy białych roślin.","Rodzic AA daje tylko A, aa tylko a. Wszystkie możliwe genotypy to Aa, więc przy pełnej dominacji wszystkie rośliny mają fioletowy fenotyp. Jeden allel A wystarcza do ujawnienia tej cechy.","Każda gameta niesie jeden allel tego genu."],
 ["Dwie fioletowe rośliny mają jedno białe potomstwo. W tym modelu, ignorując mutacje, jakie muszą mieć genotypy? Narysuj tabelę możliwości dla kolejnego potomka.","Biały fenotyp wymaga aa, więc oboje rodzice musieli przekazać a. Ponieważ sami są fioletowi, mają Aa i Aa. Krzyżówka daje AA, Aa, Aa, aa; prawdopodobieństwo kolejnego białego potomka 1/4.","Każdy allel potomka pochodzi od jednego rodzica; a musi występować u obojga."],
 ["Wypisz genotypy i fenotypy z krzyżówki Aa × aa. Czy przy czterech potomkach musi być dokładnie dwóch fioletowych? Uzasadnij.","Możliwości Aa i aa po 1/2; fiolet i biel także po 1/2. Cztery niezależne zdarzenia nie muszą dać zawsze dokładnie po dwóch; 1/2 to prawdopodobieństwo pojedynczego potomka.","Prawdopodobieństwo nie oznacza z góry ustalonej liczby potomstwa."]],
 ["Fenotyp dominujący może oznaczać AA lub Aa.","Gameta ma jeden allel rozważanego genu.","Prawdopodobieństwo 25% nie gwarantuje dokładnie 1/4 każdego małego miotu."],
 ["W krzyżówce Aa × Aa określ, jaka część fioletowych potomków w modelu jest heterozygotyczna.","Fioletowe genotypy to AA, Aa, Aa; spośród trzech możliwości fioletowych dwie są Aa. Prawdopodobieństwo warunkowe 2/3."]);
add("biology-lakowa",["Rozpoznawać producentów, konsumentów i organizmy rozkładające materię.","Rysować kierunek przepływu energii.","Wnioskować o możliwych zależnościach bez gwarantowania skutków."],
 ["W modelowej łące: konik polny zjada trawę, żaba zjada konika, a bocian żabę. Zapisz łańcuch i nazwy ról.",
 "Trawa → konik polny → żaba → bocian. Trawa producent; konik konsument I rzędu; żaba II, bocian III w tym łańcuchu."],
 [["Ułóż łańcuch z: liść, sikora, gąsienica, jastrząb. Wyjaśnij kierunek każdej strzałki i wskaż producenta.","Liść/roślina → gąsienica → sikora → jastrząb. Strzałka biegnie od pokarmu do konsumenta; producentem jest roślina wytwarzająca materię organiczną w fotosyntezie.","Zacznij od organizmu, który wytwarza pokarm."],
 ["Wyobraź sobie, że przez pewien czas jest mniej gąsienic. Jak to może wpływać na karmiące się nimi ptaki? Wyjaśnij rolę innych źródeł pokarmu i grzybów rozkładających ściółkę.","Ptaki zależne od gąsienic mogą mieć mniej pokarmu; efekt może być mniejszy, jeżeli mają inne źródła. Grzyby saprotroficzne rozkładają martwą materię, uczestnicząc w obiegu pierwiastków. Nie można zagwarantować konkretnej liczby ptaków.","Sieć pokarmowa bywa bardziej złożona niż pojedynczy łańcuch."]],
 ["Energia przepływa zgodnie ze strzałkami od zjadanych do zjadających.","Rozkład materii pomaga w obiegu pierwiastków.","Zmiana liczebności może wpływać na inne populacje, ale nie zawsze w prosty sposób."],
 ["Narysuj dwa łańcuchy rozpoczynające się od jednej rośliny i wyjaśnij, dlaczego sieć powstaje z więcej niż jednego łańcucha.","Przykład: trawa → konik polny → żaba oraz trawa → zając → lis. W sieci producent i konsumenci mogą uczestniczyć w kilku łańcuchach."]);
add("biology-ewolucja",["Wyjaśniać dobór naturalny na poziomie populacji.","Łączyć dziedziczność z sukcesem rozrodczym.","Odróżniać ewolucję od zmiany pojedynczego osobnika."],
 ["W modelu chrząszcze mają dwie dziedziczne barwy, zieloną i jasną. Na zielonych roślinach zielone częściej pozostawiają potomstwo. Co może się zmienić przez wiele pokoleń?",
 "Udział dziedzicznego wariantu zielonej barwy może wzrosnąć. Osobniki jasne nie zmieniają z tego powodu swoich genów na zielone; zmienia się częstość wariantu w populacji."],
 [["W modelowej populacji jest 40 osobników o cechach A i 60 o cechach B. Po kilku pokoleniach jest 80 A i 120 B. Czy udział A wzrósł? Oblicz oba udziały i uzasadnij.","Początkowo 40/100 = 40%. Później 80/200 = 40%. Liczba A wzrosła, ale jej udział nie zmienił się.","Porównuj ułamki całej populacji, nie same liczby osobników."],
 ["W modelu stacji badawczej występują okresy suszy. Część roślin w populacji ma dziedziczną cechę zwiększającą przeżycie suszy. Wyjaśnij, dlaczego sama przeżywalność nie wystarcza do wykazania zmiany ewolucyjnej.","Wariant musi być dziedziczny i wpływać na wkład w następne pokolenie. Samo przetrwanie bez potomstwa nie zwiększy udziału cechy w przyszłych pokoleniach. Należy obserwować potomstwo i zmiany w populacji.","Pomyśl o liczbie pozostawionych potomków, nie tylko o dłuższym życiu."]],
 ["Dobór naturalny zależy od środowiska i dziedzicznej zmienności.","Ewolucja dotyczy populacji i kolejnych pokoleń.","Zmiana liczby osobników nie musi oznaczać zmiany częstości wariantu."],
 ["Napisz dwa zdania korygujące twierdzenie: „Każdy osobnik zmienia geny, gdy potrzebuje lepszej cechy”.","Osobnik nie zmienia genów tylko z powodu potrzeby. W populacji dziedziczne warianty mogą stawać się częstsze przez pokolenia, jeżeli ich nosiciele pozostawiają więcej potomstwa."]);
add("geography-mapa",["Przeliczać skalę liczbową na odległości w terenie.","Porównywać skale jako ułamki.","Sprawdzać jednostki przed interpretacją wyniku."],
 ["W fikcyjnej mapie wycieczki skala 1 : 40 000. Trasa ma 6 cm na mapie. Ile to w terenie?",
 "6·40 000 cm = 240 000 cm. Ponieważ 100 000 cm = 1 km, długość trasy wynosi 2,4 km."],
 [["Na dwóch mapach 1 : 25 000 i 1 : 100 000 narysuj myślowo tę samą trasę długości 3 km. Jak długi odcinek powstaje na każdej i która mapa ma większą skalę?","3 km = 300 000 cm. W pierwszej skali 12 cm, w drugiej 3 cm. Większa jest skala 1 : 25 000.","Podziel rzeczywistą długość w centymetrach przez mianownik skali."],
 ["Na mapie 1 : 75 000 odcinek A ma 4 cm, odcinek B 2 cm. Oblicz całkowitą długość trasy w terenie oraz czas przejścia przy równej szybkości 4,5 km/h bez postojów.","6·75 000 cm = 450 000 cm = 4,5 km. Czas 4,5/4,5 = 1 h.","Najpierw zsumuj długości na mapie; dopiero potem przelicz na kilometry."]],
 ["1 km = 100 000 cm.","Im mniejszy mianownik skali 1 : n, tym większa skala.","Odcinek na mapie i rzeczywista droga muszą być początkowo w tej samej jednostce."],
 ["Na mapie odcinek ma 7,5 cm, w terenie 3 km. Wyznacz skalę liczbową.","300 000 cm : 7,5 cm = 40 000, więc 1 : 40 000."]);
add("geography-klimat",["Obliczać amplitudę średnich miesięcznych temperatur.","Odróżniać wnioski o klimacie od pojedynczej pogody.","Interpretować wpływ morza i lądu na amplitudę."],
 ["Modelowa stacja ma najniższą średnią miesięczną −6°C i najwyższą 23°C. Oblicz amplitudę i wyjaśnij różnicę między tym wskaźnikiem a temperaturą dnia.",
 "Amplituda 23 − (−6) = 29°C. Porównujemy średnie miesięczne, nie jednorazowe skrajne pomiary dzienne."],
 [["Porównaj umowne stacje: A, min. średnia 4°C i maks. 19°C; B, min. −12°C i maks. 24°C. Oblicz amplitudy. Przy porównywalnej wysokości i szerokości która może leżeć bardziej kontynentalnie?","A: 15°C; B: 36°C. Większa sezonowa zmienność B pasuje do bardziej kontynentalnego położenia, choć same dane nie wyznaczają miejsca.","Odejmuj temperaturę minimalną od maksymalnej z zachowaniem znaków."],
 ["Oceń trzy komunikaty: „wczoraj padało 15 mm”, „w lipcu średnia z 30 lat wynosi 21°C”, „jutro prognoza −4°C”. Wskaż dane klimatyczne i uzasadnij.","Klimatyczne są wieloletnie średnie lipca. Wczorajszy opad i jutrzejsza prognoza opisują pogodę w konkretnym terminie.","Szukaj wieloletniej statystyki."]],
 ["Amplituda to różnica najwyższej i najniższej średniej miesięcznej.","Pogoda opisuje konkretny stan atmosfery, klimat wieloletnią typowość i zmienność.","Duża pojemność cieplna wody łagodzi sezonowe wahania."],
 ["Wyjaśnij, dlaczego na podstawie jednej chłodnej nocy nie można wnioskować o wieloletnim klimacie.","Jedna noc jest zdarzeniem pogodowym. O klimacie wnioskuje się na podstawie długiej serii obserwacji, a nie pojedynczego odczytu."]);
add("geography-monsun",["Wyjaśniać sezonową zmianę dominującego wiatru.","Obliczać udział opadów w porze deszczowej.","Łączyć sezonowość opadów z gospodarką wodną."],
 ["Stacja modelowa otrzymała 800 mm w porze deszczowej i 200 mm w suchej. Jaki udział rocznej sumy stanowi pora deszczowa?",
 "Suma roczna 1000 mm; udział 800/1000 = 80%. Większość opadów występuje w jednej części roku."],
 [["Ułóż opis dwóch pór: latem ląd mocno się nagrzewa, zimą ochładza się szybciej niż ocean. Wskaż typowy kierunek monsunu w Azji Południowej i skutek dla opadów.","W wielu regionach latem wilgotne powietrze napływa znad oceanu ku lądowi, sprzyjając opadom. Zimą wiatr często wieje znad lądu i jest suchszy. To opis typowego modelu, nie identycznych warunków wszędzie.","Pomyśl o sezonowej różnicy nagrzewania powierzchni."],
 ["Roczna suma 1600 mm, z czego 1120 mm w czterech miesiącach. Oblicz udział tej pory i średnią miesięczną w niej. Podaj wyzwanie dla gospodarowania wodą.","1120/1600 = 70%. Średnia miesięczna tej pory to 1120/4 = 280 mm. Trzeba uwzględniać okres nadmiaru opadów i gromadzić wodę na okres suchszy.","Rozdziel sumę i średnią; liczba mokrych miesięcy nie równa się procentowi opadów."]],
 ["Monsun ma skalę sezonową; bryza nadmorska typowo dobową.","Roczną sumę opadów można dzielić według pór roku.","Opady wpływają na dostępność wody, a ich sezonowość wymaga planowania."],
 ["Jeśli w porze deszczowej spadło 1350 mm, a w suchej 150 mm, oblicz udział pory deszczowej.","1350/(1350 + 150) = 90%."]);
add("history-wiek",["Porządkować podstawowe wydarzenia II Rzeczypospolitej.","Rozróżniać odzyskanie niepodległości od ustalania granic.","Wyjaśniać rolę konstytucji oraz zmian ustrojowych."],
 ["Ułóż chronologicznie: konstytucja kwietniowa, odzyskanie niepodległości, konstytucja marcowa. Podaj lata i wyjaśnij różnicę między odrodzeniem państwa a prawem ustrojowym.",
 "1918 – odzyskanie niepodległości; 1921 – konstytucja marcowa; 1935 – konstytucja kwietniowa. Odrodzenie państwa oznacza odzyskanie samodzielności, a konstytucja określa zasady jego ustroju."],
 [["Zbuduj oś 1918–1935 z trzema wymienionymi wydarzeniami. Oblicz, ile lat minęło między konstytucjami. Wymień główny kierunek różnicy między nimi.","1918 → 1921 → 1935. Między konstytucjami upłynęło 14 lat. Marcowa wzmacniała pozycję parlamentu względem organu wykonawczego, kwietniowa wzmacniała pozycję prezydenta.","Najpierw porównaj daty, potem znaczenie przepisów."],
 ["Wyjaśnij krótko, dlaczego rok 1918 nie zamknął procesu kształtowania granic i instytucji odrodzonego państwa. Podaj różnicę między datą symboliczną a długim procesem.","Odrodzenie państwa było przełomem, lecz część rozstrzygnięć granicznych i organizowanie instytucji następowały później. Data symboliczna wskazuje moment; odbudowa i integracja państwa trwały dłużej.","Nie zamieniaj jednego roku w wyjaśnienie całego procesu historycznego."]],
 ["Rok 1918 to symbol odzyskania niepodległości.","Konstytucje z 1921 i 1935 należą do okresu międzywojennego.","Zawsze oddziel kolejność wydarzeń od ich związków przyczynowych."],
 ["Napisz krótkie trzyzdaniowe objaśnienie pojęcia II Rzeczpospolita, używając pojęć niepodległość, konstytucja i instytucje.","Przykład: II RP to odrodzone państwo polskie okresu międzywojennego. Niepodległość odzyskano w 1918 r. Konstytucje oraz budowa instytucji tworzyły podstawy działania państwa."]);
add("history-zrodlo",["Rozpoznawać cel i adresata źródła.","Nie utożsamiać zapowiedzi z wynikiem.","Porównywać niezależne świadectwa i wyjaśniać ograniczenia."],
 ["Fikcyjny plakat z 1934 r. głosi: „Biblioteka potrzebuje książek. Przynieś je na zbiórkę”. Co wiemy, a czego nie wiemy?",
 "Wiemy, że autor plakatu zachęcał do zbiórki. Nie wynika z tego liczba zebranych książek. Wyniku szukamy np. w spisie przyjętych książek."],
 [["Dwa fikcyjne źródła: zaproszenie na wystawę z datą 5 maja i protokół organizatorów po wystawie. Które pomoże ustalić datę planowaną, które wynik wydarzenia? Co jeszcze warto sprawdzić?","Zaproszenie wskazuje planowaną datę, protokół może informować o wykonaniu i wyniku. Informacje można porównać np. z kalendarium lub spisem uczestnictwa.","Pytaj o moment powstania i cel dokumentu."],
 ["Piszący wspomnienia po czterech dekadach twierdzi, że wystawa miała rekordową frekwencję. Zaproponuj dwa niezależne źródła, które mogłyby zweryfikować ten wniosek, oraz ostrożne sformułowanie relacji.","Można szukać raportu frekwencji i ówczesnej relacji prasowej niezależnej od autora. Ostrożnie: „Autor wspomnień uważa, że frekwencja była rekordowa; sam zapis nie przesądza wyniku”.","Wspomnienia są wartościowe, ale pamięć i perspektywa wymagają porównania."]],
 ["Źródło traktuj jako świadectwo jego autora i celu.","Zapowiedź nie potwierdza wykonania.","Porównanie niezależnych źródeł wzmacnia wniosek."],
 ["Przygotuj trzy pytania, które warto zadać przed wykorzystaniem anonimowego wpisu jako źródła historycznego.","Kto jest autorem? Kiedy i w jakim celu powstał wpis? Czy istnieją niezależne źródła potwierdzające jego fakty?"]);
add("history-przemiany",["Wyjaśniać znaczenie zmian w Polsce w 1989 r.","Odróżniać NATO oraz UE jako organizacje o różnych celach.","Interpretować pojęcie pluralizmu politycznego."],
 ["Co można połączyć z datami 1989, 1999, 2004? Jakie wydarzenia i znaczenia im odpowiadają?",
 "1989 – przełom polityczny, rozmowy Okrągłego Stołu i częściowo wolne wybory czerwcowe. 1999 – wejście Polski do NATO, sojuszu bezpieczeństwa. 2004 – wejście Polski do UE, organizacji szerokiej integracji."],
 [["Omów, dlaczego wybory czerwcowe 1989 określa się jako częściowo wolne. Wyjaśnij znaczenie pluralizmu bez przypisywania obu zmian jednemu aktowi.","Część mandatów w Sejmie została zarezerwowana na podstawie porozumienia, a wybory do Senatu były wolne. Pluralizm oznacza istnienie wielu konkurujących sił i poglądów; proces przemian trwał także po wyborach.","Odróżnij Sejm i Senat oraz konkretne wybory od całego procesu."],
 ["Porównaj NATO i UE w tabeli dwóch kolumn zawierających datę członkostwa Polski oraz główny obszar działania. Napisz, dlaczego nie wolno zamieniać tych dat.","NATO: 1999, wspólne bezpieczeństwo i obrona; UE: 2004, integracja i wielostronna współpraca. To odrębne organizacje, do których Polska przystąpiła w różnych latach.","Połącz daty z nazwami i funkcjami, zamiast uczyć się samych liczb."]],
 ["1989 oznacza przełom w przemianach ustrojowych.","NATO koncentruje się na bezpieczeństwie; UE na szerokiej integracji.","Pluralizm polityczny oznacza możliwość istnienia różnych ugrupowań i poglądów."],
 ["Wpisz do osi: 1989, członkostwo w NATO, członkostwo w UE. Policz, ile lat minęło między wejściem do obu organizacji.","1989 → 1999 → 2004. Różnica pomiędzy członkostwami to 5 lat."]);
add("it-petla",["Zapisywać stan zmiennych po iteracji.","Odróżniać przypisanie od równania.","Testować przypadki graniczne w prostych warunkach."],
 ["Start: s = 1. Dla i = 1, 2, 3 wykonuj s ← s·i + 1. Zapisz tabelę wartości s.",
 "Początek 1. i=1: 2; i=2: 5; i=3: 16. Wynik końcowy 16."],
 [["Start x = 10. Dla k = 1, 2, 3, 4 wykonuj x ← x − k. Zapisz wszystkie wartości i podaj wynik.","Po iteracjach 9, 7, 4, 0. Wynik 0.","Każdą nową wartość oblicz z poprzedniej, nie zawsze z 10."],
 ["Warunek zgłoszenia brzmi „co najmniej 18 punktów”. Zapisz warunek i sprawdź jego wynik dla 17, 18, 19. Wyjaśnij błąd użycia >.","wynik ≥ 18. Dla 17 fałsz, dla 18 i 19 prawda. Warunek > 18 nie przyjąłby wartości 18 mimo że spełnia próg.","Po podaniu warunku testuj granicę i obie jej strony."]],
 ["Pętla aktualizuje pamiętaną wartość po każdym obrocie.","Przypisanie x ← x + 1 nie jest równaniem.","Sprawdzaj wartości graniczne operatorów porównania."],
 ["Start: s=0. Dla k=1,2,3,4,5 dodawaj do s wyłącznie liczby parzyste. Zapisz końcową wartość.","Dodawane k=2 i 4. Wartość końcowa s=6."]);
add("it-arkusz",["Przewidywać zmianę adresów przy kopiowaniu formuł.","Blokować wspólne stawki adresami bezwzględnymi.","Kontrolować wyniki formuł ręcznym sprawdzeniem."],
 ["W A2 liczba 4, A3 liczba 7, B1 wspólna stawka 8 zł. W C2 jest =A2*$B$1. Jaki będzie wzór i wynik C3 po skopiowaniu o jeden wiersz?",
 "C3: =A3*$B$1, wartość 7·8 = 56 zł. Odwołanie A2 jest względne, B1 bezwzględne."],
 [["W D3 wpisano =B3+C3*$H$1. Skopiuj w dół o dwa wiersze. Jeśli B5=10, C5=6, H1=0,5, oblicz wynik.","W D5 formuła =B5+C5*$H$1. Wynik 10 + 6·0,5 = 13.","Zmień numery względnych wierszy o 2, pozostaw H1 bez zmian."],
 ["Dla ilości A2=3, A3=5, A4=2 i jednej stawki w B1=12 zapisz formułę w C2 i jej kopie w C3:C4. Podaj wyniki oraz sumę wszystkich kosztów.","C2 =A2*$B$1, C3 =A3*$B$1, C4 =A4*$B$1. Wyniki 36, 60, 24 zł, razem 120 zł.","Jedna wspólna stawka musi pozostać przypisana do B1."]],
 ["Adres względny zmienia się wraz z położeniem kopii.","$B$1 blokuje kolumnę i wiersz.","Sprawdź jedną skopiowaną formułę przez ręczne podstawienie."],
 ["W C2 wpisano =A2/B$1. Jaką postać będzie miała kopia w D3 (o kolumnę w prawo i wiersz w dół)?","=B3/C$1. Kolumny zmieniają się o jedną, wiersz A2 o jeden, a wiersz 1 w B$1 pozostaje zablokowany."]);
add("it-binarne",["Przeliczać liczby binarne i dziesiętne.","Rozumieć liczbę stanów n bitów.","Wyznaczać największą wartość bez znaku."],
 ["Przelicz 10110₂ na liczbę dziesiętną i znajdź największą wartość pięciobitową bez znaku.",
 "10110₂ = 16 + 4 + 2 = 22. Pięć bitów ma 2⁵=32 stany, a największa wartość to 31 (11111₂)."],
 [["Zamień 10011₂ i 11100₂ na zapis dziesiętny. Następnie zapisz 13 dziesiętnie w czterech bitach.","10011₂ = 16 + 2 + 1 = 19; 11100₂ = 16 + 8 + 4 = 28; 13 = 8+4+1 = 1101₂.","Rozpisz wagi od najmłodszego bitu: 1, 2, 4, 8, 16."],
 ["Modelowy kod ma rozróżnić 24 różne identyfikatory. Ile co najmniej bitów potrzeba? Ile wolnych kombinacji pozostanie?","4 bity dają 16 stanów, za mało. 5 bitów daje 32; pozostaje 32−24=8 niewykorzystanych kombinacji.","Porównaj kolejne potęgi liczby 2 z liczbą identyfikatorów."]],
 ["Waga bitu zależy od pozycji.","n bitów daje 2ⁿ różnych kombinacji.","Największa liczba bez znaku to 2ⁿ−1."],
 ["Zapisz dziesiętną liczbę 27 w pięciu bitach i pokaż sumę wag.","27 = 16+8+2+1 = 11011₂."]);
add("civics-samorzad",["Rozróżniać społeczność uczniów i jej przedstawicieli.","Stosować ustalone zasady głosowania w modelowej sytuacji.","Uwzględniać różne opinie i uzasadniać decyzje."],
 ["Fikcyjna rada klasowa ma wybrać jeden pomysł. Z 25 oddanych ważnych głosów projekt A poparło 13 uczniów, B 8, C 4. Regulamin wymaga więcej niż połowy głosów. Czy A spełnia warunek?",
 "Połowa 25 wynosi 12,5, więc minimalna całkowita liczba głosów to 13. Projekt A spełnia wymóg. Wynik głosowania to decyzja według przyjętej wcześniej reguły."],
 [["W modelowej klasie oddano 30 ważnych głosów: 15 za projektem, 12 przeciw, 3 wstrzymujące. Reguła szkolnej symulacji wymaga więcej niż połowy wszystkich ważnych głosów. Czy projekt przyjęto i ile dodatkowych głosów „za” potrzeba bez zmiany liczby głosujących?","Nie: 15 głosów to dokładnie połowa z 30. Potrzeba minimum 16 głosów za, czyli o jeden więcej przy stałej liczbie głosujących.","Uważaj na rozróżnienie „połowa” i „więcej niż połowa” oraz uwzględnij wszystkie ważne głosy."],
 ["Zespół ma dwa pomysły: dodatkowy kącik do czytania albo plansze z zagadkami. Ułóż plan konsultacji, który nie faworyzuje żadnego pomysłu. Podaj neutralne pytanie i sposób ogłoszenia wyniku.","Przedstawić oba pomysły w podobnej formie, zebrać opinie różnych klas, ustalić regułę decyzji przed głosowaniem. Pytanie: „Który z dwóch pomysłów wybierasz i dlaczego?”. Ogłosić liczby oraz ograniczenia konsultacji.","Unikaj pytania sugerującego odpowiedź oraz wykluczania głosów odmiennych."]],
 ["Samorząd uczniowski obejmuje wszystkich uczniów, a przedstawiciele działają w ich imieniu.","Regułę rozstrzygania ustala się przed głosowaniem.","Neutralne pytanie i przejrzysty wynik zwiększają jakość decyzji."],
 ["W głosowaniu modelowym udział wzięło 27 osób. Ile co najmniej głosów „za” potrzeba, jeśli reguła wymaga więcej niż połowy? Zaproponuj sposób przedstawienia wyniku pozostałym uczniom.","Minimum 14; 13,5 to połowa. Podaj liczbę głosujących, głosy za, przeciw, ewentualnie wstrzymujące, regułę oraz wynik."]);
add("civics-komunikat",["Odróżniać fakt sprawdzalny od opinii.","Ocenić źródło komunikatu i datę.","Wyciągać wnioski ograniczone do faktycznie zbadanej grupy."],
 ["W fikcyjnej ankiecie 21 z 35 członków koła popiera dodatkowy turniej. Ktoś pisze: „60% szkoły chce turnieju”. Co w tym nie tak?",
 "21/35 = 3/5 = 60% ankietowanych członków koła. Nie badano całej szkoły, więc wniosek jest za szeroki."],
 [["Podziel wypowiedzi na sprawdzalne twierdzenia i opinie: „Na plakacie podano datę 3 czerwca”; „Ten plakat jest najciekawszy”; „W sali są 24 krzesła”; „To będzie najlepsze wydarzenie”. Podaj sposób sprawdzenia dwóch faktów.","Fakty sprawdzalne: data na plakacie, liczba krzeseł. Można je odczytać i policzyć. Opinie/oceny: najciekawszy plakat, najlepsze wydarzenie.","Nie rozstrzygaj, czy fakt jest prawdziwy, zanim go sprawdzisz; chodzi o możliwość weryfikacji."],
 ["W klasowym czacie pojawił się stary obrazek z odwołaniem turnieju bez daty edycji. Napisz trzy kroki weryfikacji i krótką wiadomość do grupy, zanim przekażesz informację dalej.","Sprawdź datę i edycję, znajdź aktualny komunikat organizatora oraz porównaj źródła. Przykład: „To może być informacja o innej edycji. Dopóki nie sprawdzimy aktualnego komunikatu, nie traktujmy jej jako potwierdzonej”.","Liczba udostępnień ani atrakcyjność grafiki nie potwierdzają informacji."]],
 ["Fakt to twierdzenie sprawdzalne, opinia to ocena.","Autor, data, edycja i źródło pierwotne mają znaczenie.","Nie przenoś wyniku ankiety z części grupy na całą społeczność."],
 ["W sondzie 12 z 20 badanych osób wybrało projekt A. Podaj rzetelny wniosek i jeden wniosek, którego nie można wyciągnąć.","60% badanych wybrało A. Nie można stwierdzić, że 60% całej szkoły poparło ten projekt ani że zostanie on zrealizowany."]);
add("civics-budzet",["Rozróżniać wydatki stałe, zmienne i rezerwę.","Sprawdzać, czy plan mieści się w dostępnych środkach.","Wyjaśniać decyzje na podstawie wspólnego rozliczenia."],
 ["Fikcyjna rada klasowa ma 360 zł. Stały koszt to 120 zł, a uczestnik kosztuje 12 zł. Ile osób może uczestniczyć bez przekroczenia budżetu?",
 "360 − 120 = 240 zł na uczestników. 240/12 = 20 osób. Dla 20 osób plan wynosi 120 + 20·12 = 360 zł."],
 [["Dostępne środki to 500 zł, stałe wydatki 170 zł, koszt na osobę 13 zł. Grupa chce zachować co najmniej 70 zł rezerwy. Ile maksymalnie osób może uczestniczyć? Oblicz rezerwę przy tej liczbie.","Na osoby jest 500 − 170 − 70 = 260 zł, co wystarcza dla 20 osób. Rezerwa pozostaje 500 − 170 − 20·13 = 70 zł.","Rezerwę odejmij przed dzieleniem; maksymalna liczba osób musi być całkowita."],
 ["Ustalony plan: 150 zł stałych wydatków, 8 zł za osobę przy 25 osobach; budżet 400 zł. W rzeczywistości koszt stały wyniósł 160 zł, a liczba osób została ta sama. Porównaj plan, wykonanie i pozostałe środki.","Plan 150 + 25·8 = 350 zł, rezerwa 50 zł. Wykonanie 160 + 25·8 = 360 zł, rezerwa 40 zł. Wzrost kosztu stałego o 10 zł zmniejszył rezerwę o 10 zł.","Zapisz osobno planowane i faktyczne składniki kosztów."]],
 ["Budżet to plan wpływów i wydatków w określonym czasie.","Koszt całkowity = koszt stały + koszt zmienny (np. liczba osób × stawka).","Przejrzyste rozliczenie porównuje plan z wykonaniem."],
 ["Masz 280 zł, stałe koszty 100 zł i koszt 12 zł za uczestnika. Zachowujesz dokładnie 24 zł rezerwy. Ile osób uwzględnia plan?","Na osoby pozostaje 280 − 100 − 24 = 156 zł, czyli 13 osób. Sprawdzenie: 100 + 13·12 + 24 = 280 zł."]);
add("pe-tempo",
 ["Odróżniać tempo biegu w min/km od prędkości.","Przeliczać planowane tempo na międzyczasy odcinków.","Porównywać rzeczywisty czas z planem bez konieczności przyspieszania za wszelką cenę."],
 ["Gracz planuje równy, spokojny ruch w tempie 6 min/km. Jakie teoretyczne międzyczasy odpowiadają 400 m i 1200 m?", "6 min to 360 s na 1000 m. Na 400 m: 360·0,4=144 s=2 min 24 s. Na 1200 m: 360·1,2=432 s=7 min 12 s. To wyłącznie obliczenia tempa, nie obowiązkowy wynik fizyczny."],
 [["Zawodniczka pokonała 1500 m w 9 min równym tempem. Oblicz tempo na kilometr i czas odcinka 750 m.","9 min : 1,5 km =6 min/km. 750 m=0,75 km. Czas wynosi 6·0,75=4,5 min, czyli 4 min 30 s.","Najpierw zamień metry na kilometry; połowa minuty to 30 sekund."],
 ["Plan na 2 km to 12 min równym tempem. Pierwsze 500 m zajęło 2 min 45 s. Ile sekund zostało do zaplanowanego czasu i jakie średnie tempo odpowiada pozostałym 1500 m?","Pozostało 12:00−2:45=9 min 15 s, czyli 555 s. 555 : 1,5=370 s/km=6 min 10 s/km. Pierwszy odcinek był szybszy niż planowane 3 min na 500 m.","Odejmij czas pierwszego odcinka; pozostały dystans to 1,5 km."]],
 ["Tempo w min/km to czas przypadający na kilometr; mniejsza wartość oznacza szybszy bieg.","Przy stałym tempie czas = tempo · dystans w kilometrach.","Międzyczasy są wskazówką; podczas ruchu uwzględniaj samopoczucie i zasady prowadzącego."],
 ["Teoretyczny czas na 1200 m wyniósł 7 min 12 s przy równym tempie. Oblicz tempo na kilometr oraz międzyczas na 300 m.","432 s : 1,2 km =360 s/km=6 min/km. 360·0,3=108 s=1 min 48 s."]);
add("pe-boisko",
 ["Rozpoznawać wolne linie podania oraz przestrzeń na boisku.","Zmieniać ustawienie po podaniu i używać krótkiej komunikacji.","Wybierać rozwiązania wspierające współpracę oraz szanować ustalone zasady szkolnej gry."],
 ["Podający stoi przy lewej linii, partner naprzeciwko niego, a obrońca dokładnie na prostej między nimi. Z boku jest wolne miejsce. Jak partner może pomóc w rozegraniu?", "Partner może przesunąć się na bok i zasygnalizować gotowość. Zmienia kąt podania i daje podającemu inną możliwość. Przed podaniem obaj obserwują obrońcę; wolny tor nie gwarantuje automatycznie udanego zagrania."],
 [["W małej grze masz za plecami kryjącego cię obrońcę. Kolega z piłką patrzy w twoją stronę. Zaproponuj dwa konkretne działania ułatwiające podanie lub odegranie.","Przykład: przesuń się kilka kroków w wolny boczny sektor, tak aby kolega widział cię bez przeszkody. Krótkim komunikatem zgłoś gotowość; po odegraniu wyjdź w inną dostępną przestrzeń. Ważne, by nie blokować partnerów.","Pomyśl o zmianie kąta i o ruchu po zagraniu, a nie tylko o przyjęciu piłki."],
 ["Drużyna traci piłkę, bo trzy osoby pobiegły w to samo miejsce. Jak w następnej akcji rozdzielić role? Co zrobić, kiedy prowadzący przerwie grę?","Jedna osoba może oferować krótkie podanie, druga zająć wolną szerszą przestrzeń, a trzecia zabezpieczyć możliwość podania w tył. Po sygnale przerwy zatrzymujemy akcję, słuchamy instrukcji i wznawiamy zgodnie z uzgodnionymi zasadami.","Nie wszyscy muszą być przy piłce. Uwzględnij wsparcie przed, obok i za podającym."]],
 ["Wolna linia podania zależy od położenia partnerów i przeciwników.","Ruch po podaniu tworzy kolejną możliwość zagrania.","Komunikacja, współpraca i szacunek dla zasad są tak samo istotne jak celność."],
 ["Rozrysuj przykładową akcję trzyosobowej drużyny: podający, partner do krótkiego podania oraz partner ustawiony szerzej. Dodaj dwa krótkie komunikaty i uzasadnij ustawienie.","Przykładowy układ: środkowy zawodnik z piłką, partner kilka kroków z boku oraz drugi partner szerzej przy bezpiecznej wolnej przestrzeni. Komunikaty: „Jestem z prawej”, „Odegraj”. Zróżnicowane kąty tworzą alternatywne tory podań."]);
add("pe-trening",
 ["Rozplanować rozgrzewkę, ćwiczenie główne i spokojne zakończenie zajęć.","Obliczać czas prostego planu pracy i odpoczynku.","Stopniować trudność i formułować konkretną, życzliwą informację zwrotną."],
 ["W przykładowym planie obwodu zapisano cztery stanowiska: przy każdym 30 s pracy oraz 20 s odpoczynku, także po ostatnim. Ile trwa pełna runda? Wyjaśnij, gdzie w całych zajęciach umieścić obwód.","Każde stanowisko trwa 50 s. 4·50=200 s=3 min 20 s. Obwód jest częścią główną, po stopniowej rozgrzewce i przed spokojnym zakończeniem. Nauczyciel dostosowuje wysiłek do możliwości uczniów."],
 [["Przykładowy plan ma trzy stanowiska po 25 s pracy i 15 s odpoczynku po każdym. Przewidziano dwie rundy oraz dodatkową 1 min przerwy między rundami. Ile trwa cały zapisany blok?","Jedno stanowisko trwa 40 s. Runda: 3·40=120 s=2 min. Dwie rundy: 4 min. Z dodatkową przerwą łączny czas wynosi 5 min.","Uwzględnij przerwę po każdym stanowisku oraz jedną dodatkową przerwę między rundami."],
 ["Para ćwiczy podania z 3 metrów. Jedna osoba regularnie trafia cel, druga myli kierunek. Zaproponuj rozsądne utrudnienie dla pierwszej osoby i konkretną wskazówkę dla drugiej.","Pierwsza osoba może stopniowo zwiększyć odległość, jeśli zachowuje celność i właściwą technikę. Drugiej zaproponuj spokojne ustawienie przodem do celu i próbę krótkiego podania przy kontroli kierunku. Nie oceniamy wartości osoby ani nie narzucamy jednakowego obciążenia.","Zmieniaj jedno wymaganie naraz; opisuj ruch, który partner może poprawić."]],
 ["Rozgrzewka poprzedza wymagające zadania; wysiłek zwiększamy stopniowo.","Czasy pracy i odpoczynku trzeba sumować zgodnie z zapisanym planem.","Dobra informacja zwrotna wskazuje konkretne działanie, a nie ocenia charakteru ćwiczącego."],
 ["Na papierze zaplanuj krótki szkolny blok ćwiczenia podań: trzy fazy i jedną mierzalną wskazówkę techniczną. Nie wykonuj go samodzielnie bez potrzebnych warunków.","Przykład: spokojna rozgrzewka z ruchami przygotowującymi; ćwiczenie główne, kilka podań z krótkiej odległości i mały wzrost trudności pod nadzorem; spokojne zakończenie i uporządkowanie sprzętu. Kryterium: kierunek podania do wyznaczonego celu, nie sama liczba prób. Inne sensowne plany o tych cechach również są poprawne."]);

add("art-perspektywa",
 ["Wyznaczać linię horyzontu i punkt zbiegu w perspektywie jednozbiegowej.","Poprowadzić linie prostopadłe do płaszczyzny obrazu ku wspólnemu punktowi zbiegu.","Wyjaśniać, dlaczego te same rozmiary rzeczywiste mogą wyglądać inaczej na rysunku."],
 ["Narysuj korytarz oglądany na wprost, z poziomą linią wzroku. Zaznacz horyzont na wysokości oczu i punkt zbiegu pośrodku. Jak skonstruujesz podłogę, sufit i drzwi?",
  "Najpierw narysuj odległą ścianę jako prostokąt. Od jego narożników przedłuż linie ku krawędziom kartki: krawędzie podłogi i sufitu biegną w głąb obrazu, ku punktowi zbiegu. Wstaw pionowe framugi drzwi i poziome linie w płaszczyźnie ściany. Drzwi takiej samej rzeczywistej wysokości przedstaw mniejsze w dalszej części korytarza. Tylko linie biegnące w głąb, prostopadłe do płaszczyzny obrazu, mają tu wspólny punkt zbiegu."],
 [["Na szkicu tunelu górne i dolne krawędzie ścian biegną równolegle do krawędzi kartki, choć tunel prowadzi prosto w głąb. Co poprawisz i dlaczego?","Wyznacz punkt zbiegu na horyzoncie i skieruj do niego cztery krawędzie biegnące w głąb. Zachowaj pionowe boki odległej ściany i poziome krawędzie równoległe do płaszczyzny obrazu. Dzięki temu tunel zyska wrażenie głębi.","Nie wszystkie linie muszą się zbiegać. Pomyśl o tych skierowanych w głąb tunelu."],
  ["Narysuj dwa identyczne słupki stojące przy torze w różnych odległościach. Który będzie wyższy na rysunku? Jak sprawdzisz ich rozmieszczenie przy pomocy punktu zbiegu?","Bliższy słupek będzie wyższy na obrazie. Jeśli oba są jednakowej rzeczywistej wysokości i stoją wzdłuż tej samej prostej biegnącej w głąb, ich wierzchołki oraz podstawy leżą na dwóch liniach zmierzających do tego samego punktu zbiegu. Słupki pozostają pionowe przy poziomym spojrzeniu.","Porównaj podstawy i wierzchołki obiektów ustawionych wzdłuż tego samego toru."]],
 ["Linia horyzontu odpowiada wysokości oczu obserwatora.","W konstrukcji jednozbiegowej linie biegnące prosto w głąb zbiegają się na horyzoncie.","Zmiana pozornego rozmiaru nie zmienia rzeczywistej wielkości przedmiotu."],
 ["Narysuj jednozbiegowy szkic alejki z trzema jednakowymi latarniami w różnej odległości. Zaznacz horyzont i punkt zbiegu oraz opisz dwie decyzje konstrukcyjne.","Przykład: horyzont przez punkt zbiegu, krawędzie alejki ku punktowi; trzy pionowe latarnie o stopniowo malejących wysokościach na obrazie, ustawione podstawami na krawędzi alejki. Opis powinien wyjaśnić zbieganie linii w głąb i malejący pozorny rozmiar."]);
add("art-plakat",
 ["Uporządkować treść plakatu według ważności.","Zwiększać czytelność dzięki kontrastowi walorowemu, rozmiarowi i odstępom.","Projektować oznaczenia, które nie wymagają rozpoznawania samego koloru."],
 ["Zaprojektuj plakat fikcyjnych warsztatów: „Dzień doświadczeń”, 17 lutego, godz. 14:30, sala nauki, wstęp wolny. Jak rozmieścisz informacje?",
  "Największy i najbardziej kontrastowy element to krótki tytuł „Dzień doświadczeń”. Pod nim wspólny blok informacji: 17 lutego • 14:30, sala nauki. „Wstęp wolny” może mieć odrębny, mniejszy akcent. Wybierz np. ciemny granat na jasnym kremie; pozostaw odstępy. Nie koduj miejsca tylko kolorem — dopisz jego nazwę."],
 [["W projekcie tytuł i szczegóły zapisano identycznym krojem i rozmiarem, a jasny szary tekst umieszczono na białym tle. Wskaż trzy konkretne poprawki zwiększające czytelność.","Przykładowo: zwiększ tytuł względem szczegółów, zastąp jasnoszary tekst ciemnym, oddziel blok daty i miejsca odstępem. Poprawki tworzą hierarchię i kontrast oraz ułatwiają szybkie odczytanie informacji.","Rozważ osobno wielkość, kontrast i odstępy."],
  ["Tworzysz znak kierujący do dwóch pracowni. Pierwotny projekt odróżnia je tylko czerwonym i zielonym kołem. Jak sprawić, żeby oznaczenia działały także dla osoby nierozróżniającej tych barw?","Dodaj różne symbole lub kształty, np. koło z literą A i kwadrat z literą B, oraz czytelne nazwy pracowni. Kolor może pozostać dodatkową wskazówką. Zapewnij kontrast tekstu względem tła.","Najważniejszą informację przekaż co najmniej jeszcze jednym sposobem poza kolorem."]],
 ["Hierarchia wizualna określa, co odbiorca zauważa najpierw.","Walor to stopień jasności lub ciemności; kontrast walorowy pomaga czytać.","Odstępy, grupowanie oraz tekstowe lub symboliczne oznaczenia zwiększają dostępność."],
 ["Zaprojektuj mały plakat o fikcyjnym kiermaszu książek: 9 marca, godz. 11:00, czytelnia. Uzasadnij wybór kontrastu i hierarchii.","Przykład rozwiązania: duży tytuł „Kiermasz książek”, niżej w jednym bloku „9 marca • 11:00 • Czytelnia”, obok prosty symbol otwartej książki. Ciemny napis na jasnym tle, widoczne marginesy. Oceniaj komplet informacji, czytelność i uzasadnienie, nie jeden narzucony styl."]);
add("art-kompozycja",
 ["Rozróżniać kompozycję symetryczną i asymetryczną.","Tworzyć rytm plastyczny przez powtarzanie motywów.","Stosować akcent i uzasadniać równowagę wizualną także bez symetrii."],
 ["Zaprojektuj szlaczek z dwunastu figur: powtarzaj układ koło–kwadrat. Jak wprowadzić jeden akcent bez zniszczenia czytelności całego rytmu?",
  "Narysuj sześć powtórzeń pary: koło–kwadrat. Jeden z kwadratów obróć o 45° albo wyróżnij kontrastową barwą. Zasada naprzemienności pozostaje rozpoznawalna, a pojedyncza odmienność przyciąga wzrok. Zmiana koloru lub kierunku jednego motywu nie musi oznaczać utraty całego rytmu."],
 [["Po obu stronach pionowej osi kartki znajdują się te same figury, ich pozycje są odbiciami lustrzanymi, a kolory identyczne. Jak nazwiesz układ? Co zmieni się, gdy jeden z motywów przesuniesz bez odpowiedniego przesunięcia po drugiej stronie?","Wyjściowo kompozycja jest symetryczna względem osi pionowej. Po pojedynczym przesunięciu ścisła symetria osiowa zostanie naruszona. Nadal może istnieć równowaga wizualna, zależnie od nowego rozmieszczenia elementów.","Symetria wymaga zgodności odpowiadających sobie elementów po odbiciu."],
  ["Na lewej połowie kartki znajduje się duża ciemna figura. Jak możesz zrównoważyć ją po prawej stronie bez kopiowania identycznego kształtu? Zaproponuj dwa rozwiązania i uzasadnij.","Przykłady: kilka mniejszych, skontrastowanych figur rozmieszczonych po prawej stronie lub pojedynczy mniejszy, ale wyrazisty element umieszczony bliżej prawej krawędzi. Wielkość, walor, kontrast, odległość od środka i pusta przestrzeń wpływają na odbiór ciężaru wizualnego. Efekt trzeba ocenić na szkicu; nie istnieje jeden ścisły wzór na równowagę.","Nie musisz odbijać figury lustrzanie. Pomyśl o sile kontrastu i odległości od środka."]],
 ["Rytm powstaje dzięki dostrzegalnym powtórzeniom elementów.","Symetria osiowa oznacza lustrzaną zgodność względem osi; równowaga nie wymaga symetrii.","Akcent wyróżnia się przez kontrast, wielkość, kierunek, położenie lub inną cechę."],
 ["Zaprojektuj znak graficzny z pięciu figur, mający asymetryczną kompozycję, dostrzegalny rytm i jeden akcent. Opisz, jak uzyskałeś każdy efekt.","Przykład: cztery niewielkie koła w równych odstępach tworzą rytm, piąty większy romb na końcu jest akcentem. Układ nie ma osi odbicia, a położenie motywów i marginesy można dobrać tak, by całość była wizualnie zrównoważona. Inne rozwiązania są poprawne, jeżeli uzasadniają trzy wskazane cechy."]);
add("music-rytm",
 ["Odczytywać metrum 3/4 oraz 4/4 jako wartości trzech lub czterech ćwierćnut w pełnym takcie.","Dodawać wartości nut i pauz także z kropką.","Układać własne, krótkie ćwiczenia rytmiczne i sprawdzać ich zapis."],
 ["W pełnym takcie 4/4 zapisano półnutę z kropką. Jak uzupełnić takt dwiema nutami o jednakowej wartości? Policz bez odtwarzania melodii.",
  "Półnuta to 2 ćwierćnuty; kropka dodaje połowę jej wartości, czyli 1. Razem 3 ćwierćnuty. Brakuje wartości jednej ćwierćnuty, czyli dwóch ósemek (½ + ½). Pełny takt ma 3 + ½ + ½ = 4."],
 [["W takcie 3/4 zapisano ćwierćnutę, dwie ósemki i pauzę półnutową. Czy takt jest pełny? Zmień tylko wartość pauzy, aby zapis był poprawny.","1 + ½ + ½ + 2 = 4 ćwierćnuty, a takt 3/4 powinien mieć 3. Zastąp pauzę półnutową pauzą ćwierćnutową: 1 + ½ + ½ + 1 = 3.","Dwie ósemki razem mają wartość jednej ćwierćnuty. Pauzę także dodaj do czasu trwania taktu."],
  ["W pełnym takcie 4/4 znajdują się ćwierćnuta z kropką, ósemka oraz brakująca pojedyncza nuta. Jakiej wartości musi być ostatnia nuta?","Ćwierćnuta z kropką = 1 + ½ = 1½, ósemka = ½. Zapisane wartości sumują się do 2, więc brakuje półnuty (2 ćwierćnuty).","Kropka zwiększa poprzedzającą wartość o jej połowę; nie oznacza dodatkowej całej ćwierćnuty."]],
 ["W 3/4 suma wartości pełnego taktu wynosi trzy ćwierćnuty, w 4/4 cztery.","Półnuta = 2 ćwierćnuty; dwie ósemki = 1 ćwierćnuta.","Kropka dodaje połowę wartości nuty, a pauza ma własną określoną wartość czasową."],
 ["Ułóż dwa różne pełne takty 3/4. W pierwszym użyj ćwierćnuty z kropką, w drugim przynajmniej jednej pauzy. Zapisz sumę wartości.","Przykład 1: ćwierćnuta z kropką + ósemka + ćwierćnuta = 1½ + ½ + 1 = 3. Przykład 2: półnuta + pauza ćwierćnutowa = 2 + 1 = 3. Inne układy są poprawne, jeśli spełniają warunki i każdy ma sumę 3."]);
add("music-brzmienie",
 ["Rozróżniać tempo, dynamikę i artykulację w opisie wykonania.","Rozpoznawać crescendo, diminuendo, accelerando i ritardando.","Formułować jednoznaczne polecenia wykonawcze, nie zmieniając niezamierzonych cech."],
 ["Podczas próby wymyślonego ćwiczenia prowadzący mówi: „Przez następne cztery takty coraz głośniej, w takim samym tempie, a dźwięki krótko oddzielaj”. Jak nazwiesz trzy polecenia?",
  "Crescendo — stopniowo głośniej (dynamika). Tempo bez zmiany — nie ma accelerando ani ritardando. Staccato — krótkie, wyraźnie oddzielone dźwięki (artykulacja). Można zmieniać jedną cechę wykonania bez automatycznej zmiany pozostałych."],
 [["Zespół zaczyna powoli i cicho. Ma grać coraz szybciej, ale tak samo cicho, łącząc kolejne dźwięki płynnie. Dobierz trzy określenia wykonawcze.","Accelerando — stopniowe przyspieszenie; dynamika pozostaje cicha, bez crescendo; legato — płynne łączenie dźwięków. Przyspieszanie nie oznacza automatycznie wzrostu głośności.","Zapisz oddzielnie: szybkość, głośność i sposób łączenia dźwięków."],
  ["Po poleceniu „diminuendo i ritardando” wykonawca oddziela nuty coraz krócej, ale nie zmienia ani tempa, ani głośności. Co zrobił niezgodnie z poleceniem i jak ma poprawić wykonanie?","Diminuendo oznacza stopniowe ściszanie, ritardando — stopniowe zwalnianie. Zmiana sposobu oddzielania nut dotyczy artykulacji, której polecenie nie zmieniało. Wykonawca ma wyciszać i zwalniać przy zachowaniu ustalonej artykulacji.","Wskaż, które dwa parametry rzeczywiście wymieniają włoskie określenia."]],
 ["Tempo to szybkość przebiegu, dynamika to głośność, artykulacja to sposób wykonania i łączenia dźwięków.","Crescendo i diminuendo dotyczą dynamiki, accelerando i ritardando — tempa.","Legato oznacza płynne łączenie, a staccato — krótkie oddzielanie dźwięków."],
 ["Zapisz trzy polecenia do własnego krótkiego ćwiczenia rytmicznego: nie zmieniaj tempa, stopniowo graj ciszej i łącz dźwięki płynnie. Dopisz znaczenie każdego.","Tempo bez zmiany; diminuendo — coraz ciszej; legato — płynne łączenie dźwięków. Nie należy dodawać accelerando ani ritardando. Można wykonać ćwiczenie bez melodii, na prostym własnym rytmie."]);
add("music-instrumenty",
 ["Rozpoznawać źródło drgań w instrumentach strunowych, dętych, membranowych i samobrzmiących.","Łączyć przykładowe instrumenty z grupami orkiestry.","Wyjaśniać różnicę między materiałem wykonania a sposobem wzbudzania dźwięku."],
 ["Porównaj skrzypce, klarnet, trąbkę, kotły i trójkąt. Co w nich drga i do jakiej grupy zalicza się je w typowej orkiestrze?",
  "Skrzypce — struny pobudzane smyczkiem, grupa smyczkowa. Klarnet — drgania stroika pobudzają słup powietrza, dęte drewniane. Trąbka — drgające wargi pobudzają słup powietrza, dęte blaszane. Kotły — drgająca membrana, perkusja. Trójkąt — sam metalowy korpus, także perkusja. W perkusji mogą występować różne źródła drgań."],
 [["Saksofon wykonano z metalu, a mimo to zalicza się go do instrumentów dętych drewnianych. Jak to uzasadnisz? Porównaj z trąbką.","W saksofonie drgania stroika pobudzają powietrze w rurze, dlatego należy do dętych drewnianych. W trąbce powietrze pobudzają drgające wargi wykonawcy. O grupie nie decyduje wyłącznie materiał korpusu; saksofon nie staje się instrumentem dętym blaszanym tylko dlatego, że jest metalowy.","Sprawdź, co pobudza drgania powietrza w ustniku każdego instrumentu."],
  ["Uderzasz pałeczką w dwa instrumenty: werbel i trójkąt. Oba zalicza się do perkusji. Co przede wszystkim drga w każdym z nich i jaka jest różnica?","W werblu źródłem drgań jest napięta membrana (dodatkowo charakterystyczne brzmienie kształtują sprężyny werblowe). W trójkącie drga metalowy korpus. Oba są instrumentami perkusyjnymi, mimo różnych źródeł drgań.","Słowo perkusja informuje o grupie wykonawczej. Porównaj konkretną drgającą część obu instrumentów."]],
 ["Dźwięk powstaje wskutek drgań; ich źródło może być struną, powietrzem, membraną albo korpusem.","Typowe grupy orkiestry to smyczkowe, dęte drewniane, dęte blaszane i perkusyjne.","Materiały konstrukcji nie są samodzielnym kryterium grupy instrumentów."],
 ["Wskaż źródło drgań w wiolonczeli, flecie poprzecznym, waltorni i talerzach. Przyporządkuj je do czterech grup orkiestry.","Wiolonczela: struny — smyczkowe. Flet poprzeczny: słup powietrza pobudzany strumieniem powietrza na krawędzi otworu — dęte drewniane. Waltornia: słup powietrza pobudzany drganiami warg — dęte blaszane. Talerze: drga metalowy korpus — perkusja."]);

add("german-schultag",
 ["Układać zdania oznajmujące o swoim szkolnym dniu, zachowując czasownik odmieniony na drugiej pozycji.", "Używać am przed dniem tygodnia i um przed godziną.", "Budować zdania z müssen oraz odpowiadać na pytanie Wann?"],
 ["Ułóż dwa zdania: „W środę o dziewiątej mam matematykę. Potem muszę iść do biblioteki”. Możesz rozpocząć pierwsze od dnia, a drugie od słowa danach.",
  "Am Mittwoch habe ich um neun Uhr Mathe. Danach muss ich in die Bibliothek gehen. Am Mittwoch i Danach zajmują pierwszą pozycję; habe i muss drugą. W drugim zdaniu bezokolicznik gehen stoi na końcu."],
 [
 ["Z rozsypanki Am Freitag / der Unterricht / beginnt / um acht Uhr ułóż zdanie, które zaczyna się od dnia tygodnia. Przetłumacz je na polski.", "Am Freitag beginnt der Unterricht um acht Uhr. W piątek lekcje zaczynają się o ósmej.", "Po Am Freitag musi stać odmieniony czasownik beginnt, a dopiero za nim podmiot der Unterricht."],
 ["Kolega pyta: Wann hast du Sport? Odpowiedz: „W poniedziałek o dziesiątej mam WF”. Następnie dodaj: „Po szkole muszę odrobić pracę domową”.", "Am Montag habe ich um zehn Uhr Sport. Nach der Schule muss ich meine Hausaufgaben machen.", "Zacznij pierwsze zdanie od Am Montag, drugie od Nach der Schule. Po muss bezokolicznik machen znajdzie się na końcu."]
 ],
 ["Am Montag, am Dienstag… oznacza w danym dniu tygodnia; um sieben Uhr oznacza o siódmej.", "W zdaniu oznajmującym odmieniony czasownik zajmuje drugą pozycję, również po określeniu czasu rozpoczynającym zdanie.", "Po odmienionym czasowniku modalnym müssen drugi czasownik zostaje w bezokoliczniku na końcu zdania."],
 ["Napisz po niemiecku: „O siódmej wstaję. We wtorek o dziewiątej mam angielski. Po szkole muszę się uczyć”. Zacznij wszystkie zdania od określeń czasu.",
  "Um sieben Uhr stehe ich auf. Am Dienstag habe ich um neun Uhr Englisch. Nach der Schule muss ich lernen."]);
add("technology-projekt",
 ["Przeliczać rzeczywiste wymiary projektu na długości na rysunku i odwrotnie.", "Rozróżniać długość mierzoną na rysunku od wartości umieszczonej na linii wymiarowej.", "Oceniać model w bezpiecznej symulacji według kilku mierzalnych wymagań."],
 ["Wirtualna tabliczka ma rzeczywiste wymiary 300 mm × 200 mm. Przygotuj jej prostokątny rysunek w skali 1 : 5 i opisz linie wymiarowe. Tabliczka ma ważyć najwyżej 80 g, a wynik modelowego testu sztywności ma być co najmniej 7 pkt. Materiał A: 70 g, 8 pkt; B: 55 g, 6 pkt; C: 90 g, 9 pkt. Wybierz materiał.",
  "Rysunek ma wymiary 300 : 5 = 60 mm oraz 200 : 5 = 40 mm. Na liniach wymiarowych wpisujemy jednak 300 mm i 200 mm. Wybieramy A, bo 70 ≤ 80 i 8 ≥ 7. B nie spełnia wymogu sztywności, C przekracza limit masy."],
 [
 ["Na rysunku w skali 1 : 4 prostokąt mierzony linijką ma boki 45 mm i 30 mm. Oblicz rzeczywiste wymiary i pole prostokąta w cm². Jakie liczby w milimetrach umieścisz na liniach wymiarowych?", "Rzeczywiste boki: 45·4 = 180 mm = 18 cm oraz 30·4 = 120 mm = 12 cm. Pole to 18·12 = 216 cm². Linie wymiarowe opisujemy wartościami 180 mm i 120 mm.", "Najpierw pomnóż obie długości przez 4. Przed obliczaniem pola przelicz milimetry na centymetry."],
 ["Wirtualny prototyp stojaka ma ważyć najwyżej 75 g i w teście komputerowym utrzymać co najmniej 280 g. Wybierz spośród A (65 g, 260 g), B (74 g, 300 g), C (79 g, 320 g). Wyjaśnij odrzucenie każdego innego modelu.", "Wygrywa B: 74 g ≤ 75 g, a 300 g ≥ 280 g. A nie utrzymuje wymaganej masy, C jest zbyt ciężki. Są to dane wyłącznie modelowego testu, a nie gwarancja bezpiecznej wytrzymałości rzeczywistej konstrukcji.", "Sprawdź po kolei oba warunki. Jeden bardzo dobry parametr nie rekompensuje niespełnienia drugiego wymagania."]
 ],
 ["Skala 1 : n oznacza, że długość na rysunku to rzeczywista długość podzielona przez n.", "Liczba na linii wymiarowej określa rzeczywisty wymiar elementu, niezależnie od skali rysunku.", "Prototyp ocenia się według wszystkich wymagań; informacje z modelowej symulacji nie zastępują rzeczywistych badań."],
 ["Wirtualna osłona ma wymiary 270 mm × 150 mm. Oblicz rozmiar rysunku w skali 1 : 3. Zapisz również obie wartości na liniach wymiarowych i rzeczywiste pole w cm².", "Rysunek: 90 mm × 50 mm. Linie wymiarowe: 270 mm i 150 mm. Pole rzeczywiste: 27 cm · 15 cm = 405 cm²."]);
add("religion-kalendarz",
 ["Rozpoznawać wybrane święta i okresy należące do różnych tradycji religijnych.", "Rozróżniać opis tradycji wspólnoty od przekonań i zwyczajów konkretnej osoby.", "Porównywać tradycje w sposób rzeczowy i pełen szacunku, także wobec osób niewierzących."],
 ["Przygotuj trzy kartki do szkolnego kalendarza kultur: Adwent, Chanuka i Ramadan. Przy każdej zapisz, z jaką tradycją jest związana, czy jest świętem lub okresem oraz krótkie znaczenie. Nie przypisuj wszystkim członkom danej wspólnoty identycznych praktyk.",
  "Adwent – okres przygotowania do Bożego Narodzenia w wielu tradycjach chrześcijańskich. Chanuka – żydowskie święto związane z ponownym poświęceniem Świątyni w Jerozolimie oraz tradycją zapalania świateł. Ramadan – miesiąc w kalendarzu islamskim, będący dla muzułmanów szczególnym okresem postu i duchowej refleksji. To opis znaczeń tradycji, nie twierdzenie o tym, jak postępuje każda osoba."],
 [
 ["Dopasuj nazwy do opisów: A. Boże Narodzenie, B. Chanuka, C. Ramadan. 1. Miesiąc w kalendarzu islamskim związany z postem. 2. Święto chrześcijańskie upamiętniające narodziny Jezusa. 3. Święto żydowskie związane z ponownym poświęceniem Świątyni.", "A–2, B–3, C–1. Ramadan to miesiąc i szczególny okres religijny, a nie nazwa pojedynczego święta.", "W opisach szukaj charakterystycznego znaczenia, nie samej pory roku."],
 ["Popraw zdanie w pracy szkolnej: „Każda osoba należąca do tej religii obchodzi wszystkie święta dokładnie tak samo, a osoby niewierzące nie mają żadnych tradycji”. Zachowaj neutralny, rzeczowy język.", "Przykładowa poprawka: „W obrębie jednej religii istnieją wspólne tradycje, ale formy obchodów oraz udział poszczególnych osób mogą się różnić. Osoby niewierzące także mogą mieć własne tradycje rodzinne i kulturowe”.", "Unikaj słów każda, wszystkie i dokładnie tak samo, jeśli twierdzenie nie musi dotyczyć wszystkich."]
 ],
 ["Nazwa święta lub okresu mówi o tradycji, nie przesądza o przekonaniach konkretnego człowieka.", "Ramadan jest miesiącem, Adwent okresem przygotowania, a Chanuka i Boże Narodzenie to święta w odpowiednich tradycjach.", "Opisuj zwyczaje faktami, bez oceniania wartości ludzi i ich przekonań."],
 ["Napisz cztery zdania do gazetki szkolnej: po jednym objaśnieniu Adwentu i Ramadanu, jedną różnicę między nimi oraz zdanie o szacunku wobec osób o różnych przekonaniach.", "Przykład: „Adwent to okres przygotowania do Bożego Narodzenia w wielu tradycjach chrześcijańskich. Ramadan jest miesiącem kalendarza islamskiego związanym z postem i refleksją. Należą więc do odmiennych tradycji i mają różne znaczenie. W klasie szanujemy zarówno osoby obchodzące święta religijne, jak i osoby, które ich nie obchodzą”."]);

/** @param {string} subjectId @param {string} lessonId @returns {ClassroomPlan|null} */
function get(subjectId,lessonId){
 if(typeof subjectId!=="string"||typeof lessonId!=="string"||!lessonId.startsWith(subjectId+"-"))return null;
 const plan=plans[lessonId];
 if(!plan)return null;
 return {objectives:plan.objectives.slice(),demo:{...plan.demo},practice:plan.practice.map(p=>({...p})),summary:plan.summary.slice(),homework:{...plan.homework}};
}
root.SchoolClassroom={get,lessonIds:()=>Object.keys(plans)};
})(window);
