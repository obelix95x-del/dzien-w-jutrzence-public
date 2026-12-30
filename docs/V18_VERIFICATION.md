# Weryfikacja v18 — 30 grudnia 2026

## Zakres

Scalenie v17.1 (`f601d5acb03e47322fb1b0b1fd3b5bfdbc7187b4`) zachowuje równoległy crouch i siedzenia z `main`. V18 wydziela domenę, kodek, magazyn i selektory; geometrię nawigacji i planowanie; prezentację quizu. Dziennik umożliwia przejście planowego dnia bez konieczności chodzenia po szkole. To osobny checkpoint mechaniki i fundamentów, nie przebudowa wszystkich materiałów. Brak kont, sieci, telemetrii lub zależności wykonawczych.

## Niezmienny punkt kontrolny

- 32 jawnie uporządkowane moduły klasyczne, 37 plików `dist/`; 16 przedmiotów, 46 lekcji, 156 pytań, 33 fikcyjne postaci, 59 stacji.
- Samodzielny HTML: 902869 bajtów, SHA-256 `e875e1afa91e2e52b74eeffe8301e2dd13acbf4289a40006aacb3429a1786e55`, manifest plików `dist` `45ea50c0d08e013af095e7364e2e2c0476fa77812796cb95f6dd9b7ab6686388`. Drugie pakowanie niezależnie byte-exact.
- Czysta instalacja 4 narzędzi developerskich według lockfile. Ścisłe sprawdzanie typów 7 modułów JS i 3 deklaracji. 41/41 pierwotnych zestawów Node, dodatkowy niezależny zestaw quizu 1/1 sprawdzony na dokładnym zamrożonym `dist/`: 3744 różne prezentacje (156 pytań ×24 permutacje), 14976 mapowań odpowiedzi, bez mutacji katalogu.
- Nawigacja: 179/179 tras, 65 przejść między kondygnacjami, 109290 aktualizacji i 319089 niezależnych sprawdzeń kapsuły; 67 bezpiecznych miejsc siedzących, 1 niedostępne z powodu istniejącej geometrii. NPC ustępują graczowi bez dodawania solidnych colliderów. Testy zmian wejścia i kroków czasu zachowane.
- Domena: 12 zestawów ukierunkowanych, 299 uszkodzonych wariantów zachowanych bez zapisu/delecji, 180 prawidłowych operacji/93 potwierdzenia, wzajemne odtwarzanie stary vs. nowy kodek v17, zachowane historyczne złote przebiegi. Zweryfikowany pojedynczy zapis planowej lekcji wraz z frekwencją, XP, pracą domową i etapem dnia; przewodnik odczytowy sam nie zmienia stanu.

## Pomiar i ograniczenia

Pomiar CPU w natywnym Node, 7 naprzemiennych prób, nawigacja do matematyki ze startu: v17.1 cold mediana 39.33 ms, v18 cold 66.25 ms, v18 w pełni przygotowane 6.23 ms. To poprawa po rzeczywistym przygotowaniu, **nie** uniwersalne przyspieszenie pierwszego zapytania. Weryfikacja późniejszego prototypu wstępnie generowanej siatki będzie oddzielna. Ani soft GPU, ani emulacja dotyku nie potwierdzają wydajności sprzętowej, fizycznego telefonu/pada, Safari ani pełnego WCAG.

## Znalezione podczas QA

1. Pierwsze uruchomienie wzmocnionej próby kucania zatrzymało się na niewidocznej kontrolce `Przejdź do: Matematyka` (szybkie przejście jest opcjonalne i domyślnie wyłączone). Poprawiono wyłącznie selektor testu na rzeczywisty przycisk wyznaczania trasy `Matematyka`. Zachowano oryginalną negatywną próbę; bez zmian zamrożonych bajtów aplikacji ponowiona próba klawiatury i dotyku przeszła, razem z zachowaniem celu i brakiem ruchu przy kucaniu.
2. **Znany błąd v18 przed kolejnym checkpointem:** rzeczywisty screenshot dziennika po ukończeniu matematyki wskazał w skróconym planie „Przed Tobą” podczas przerwy (mimo 12 XP i 1 ukończonej lekcji). Pełny przebieg dnia pokazywał prawidłowy stan; skrócony plan powielał logikę okresu i nie uwzględniał fazy przerwy. Wąska poprawka v18.1 korzysta z kanonicznego modelu wydarzeń oraz rozróżnia „Ukończono”, „Minęło”, „Wstrzymano”; osobna bramka. V18 jest zachowany jako historyczny, nie finalna wersja rekomendowana użytkownikowi.

## Wyniki przeglądarkowe

- Chromium 158.0.8127.0: 15/15 zakończonych scenariuszy w kilku przebiegach (3 WebGL 2, 1 wymuszony WebGL 1, 11 Canvas). Pierwsza próba dodatkowego scenariusza kucania zatrzymała się na błędnym selektorze testu, jak opisano powyżej; ten sam zamrożony kod przechodzi 2 ponowione ścieżki kucania i 5 ścieżek bezpośredniej nauki. Nie jest to pojedynczy nieprzerwany przebieg wszystkich 15.
- Rzeczywiste przejścia: pełny fikcyjny dzień pięciu lekcji i czterech przerw, utrzymana pozycja kamery, zachowanie siedzenia podczas nauki, wznowienie z pliku offline, duplikat tematu bez dodatkowej oceny/XP, dwie losowane powtórki, ochrona lokalnego zapisu w dwóch kartach. Zero zewnętrznych żądań lub błędów JS/konsoli/żądań w zakończonych scenariuszach.
- Firefox 162.0.1: 2/2 rzeczywiste scenariusze Canvas desktop, HTTP i samodzielny offline, po 3 pytania, trwałe wznowienie. Nie testowano Firefox WebGL, telefonu ani Safari.
- Axe-core 4.14.1: 50/50 rzeczywistych ustabilizowanych stanów, brak wykrytych naruszeń wszystkich kategorii; 149 węzłów kontrastu do oceny ręcznej. To nie jest certyfikat WCAG ani test czytnika ekranowego.
- Zgodność plików kodu/QA: 37 plików dist, 61 plików QA plus package, lock, builder i tsconfig. Ostateczny manifest testów po poprawieniu selektora `fa52de02e57ddc9bea546c21ec13fea85c02b694c9cf197fa4aaa65d8d407985`; pierwotna negatywna próba pozostaje zachowana jako dowód.
