# Weryfikacja poprawki v18.1

Punkt odniesienia `ae1c286849de6057d633f55cb1dd0adc9341e404`. Zmiana jednego z 37 plików produkcyjnych (`dist/ui-journal.js`), pozostałe bajty aplikacji identyczne jak v18; aktualizacja testów i metadanych. Bez zmiany domeny, zapisu, świata, grafiki ani fizyki.

## Reprodukcja

Nowa kontrola uruchomiona przeciwko zamrożonemu v18 ukończyła rzeczywistą lekcję matematyki i wykazała błąd: podczas pierwszej przerwy wiersz `upcoming / Przed Tobą / 08:00` zamiast kanonicznego `past / Ukończono / 08:00`. To negatywny wynik testu aplikacji, nie błąd samej próby. Zachowano log i zrzut ekranu. Poprawione widoki używają `getDayEvents()` dla fazy i frekwencji, bez drugiej logiki statusów. Rozróżnienie minionej nieodbytej lekcji i ukończenia; w trybie swobodnym aktywna pozycja jest wstrzymana, bez `aria-current`.

## Dokładny artefakt i testy

- 902941 bajtów, SHA-256 `4dfb510e02ad745b9be91d6a0e25ef4b13376992a7220e844144b662460fa74d`. Niezależne ponowne pakowanie dokładnie identyczne. Manifest plików dist `d94abd5a73099cd603a566dd9f1b8a59f811cf72e37f5ab36a11a3c4702e30bc`; manifest QA `97b60cdb812c153bc0b68348273141d4cc0e5ca847af8689bc649eada7eea52f`.
- Czysta instalacja 4 narzędzi; 7/7 ukierunkowanych zestawów Node i strict TypeScript.
- 3/3 ścieżki Chromium Canvas (113 lokalnych zdarzeń zapytań, zero zewnętrznych/błędów): rzeczywisty pełny dzień HTTP z pięcioma lekcjami/czterema przerwami i ponownym wczytaniem; rzeczywisty samodzielny offline z dotykiem, trybem wstrzymanym, już znanym tematem, frekwencją i wznowieniem; odrębna syntetyczna próba minionego nieodbytego okresu. Zrzuty pierwszej przerwy, końca dnia i trybu wstrzymanego sprawdzone.

- Dwie rzeczywiste ścieżki kucania/siadania, klawiatura i dotyk (111 lokalnych zdarzeń zapytań, zero zewnętrznych/błędów), z dodatkową kontrolą braku teleportu po rzeczywistym wybraniu trasy oraz zachowania celu podczas kucania.
- Axe-core 4.14.1: pełne 50/50 ustabilizowanych stanów powtórzone, 0 wykrytych naruszeń wszystkich kategorii, 149 węzłów kontrastu do oceny ręcznej.

Pełna macierz v18: [V18_VERIFICATION](V18_VERIFICATION.md). To poprawka celowa; nie twierdzimy, że ponownie wykonano całą macierz niezmienionych podsystemów. Nie zastępuje testu fizycznego sprzętu ani certyfikacji dostępności.
