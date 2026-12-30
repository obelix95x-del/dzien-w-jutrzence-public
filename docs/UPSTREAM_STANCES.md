# Uzgodnienie kucania i siadania z main

Zakotwiczone w `71a3972442602129645da497bc0c96afccd43bcd`, obejmuje upstream 290aecc i 71a3972. Oddzielny krok przed integracją nowych modułów domeny i nawigacji z reworku, aby wyraźnie wskazać źródło zmian i nie nadpisywać cudzej pracy.

- Zachowane stałe kroki gracza i NPC oraz parametry skoku z wcześniejszych zmian. Kucanie obniża kamerę o .58 m, ogranicza prędkość, nie otwiera dodatkowej możliwości przejścia przez przeszkody. Pauza, utrata wejścia i odtworzenie pozycji wyczyszczą przejściowe sterowanie; siedzenie nie nadpisuje zapisanej pozycji stojącej.
- Zachowane 68 metadanych siedzeń (44 krzesła i 24 pozycje na ławkach), w tym 12 krzeseł z autorskiego zestawu atelier v17. Automatyczny merge początkowo omijał te krzesła. Rejestracja oparta na wspólnym helperze zachowuje identyfikatory i geometrię. Środkowa pozycja jednej górnej fikcyjnej ławki jest celowo niedostępna z powodu niewystarczającego prześwitu względem istniejącej przeszkody; obie skrajne pozycje pozostają dostępne. Nie zmieniano koliderów, by sztucznie wymusić przejście. Niezależny test sprawdza to ograniczenie oraz bezpieczny powrót z pozostałych 67 pozycji.
- Przy siedzeniu HUD pokazuje E/F powrót do stania; nie udaje prowadzenia przy nieruchomej postaci. Sterowanie klawiaturą i dotykiem ma osobne kontrolki, nie przejmuje klawisza C w quizie z powodu długiego przytrzymania z gry.
- Wpływ na domenę: swobodne siadanie jest tylko stanem kamery/sterownika, bez dodatkowych punktów, bez zmian dziennika. Funkcjonalne siadanie do lekcji zachowuje dotychczasowe warunki pobliża. Planowana bezpośrednia ścieżka edukacyjna zostanie zintegrowana oddzielnie i nie będzie wymuszała przemieszczania się.

Kolejne checkpointy rozwoju używają tej wersji jako kontrolowanego punktu odniesienia.

## Bramka 2026-12-30

- Pierwsza rzeczywista próba dotykowa ujawniła nakładanie przycisków tuż po obrocie ekranu: globalne skrócone przejście `transition: all` nadal interpolowało położenie. Usunięto przejścia tylko dla elementów sterowania dotykowego. Powtórzono pomiary natychmiast i po ustabilizowaniu, w obu kierunkach oraz przy powiększeniu 200%.
- Zamrożony samodzielny HTML: 871049 bajtów, SHA-256 `2b7382da9d9d8e0abbad48f21fa83e1a0b811425bb912e1cbbdc675249e323a1`. Manifest SHA-256 `3d8c76c3a4cb19a8f3a684520e1763a469d77d45ac0fa5612a2871c9a2237cdb`.
- Czysta instalacja, 15/15 zmienionych zestawów Node, strict TypeScript, 6/6 ścieżek rzeczywistego Chromium Canvas (w tym klawiatura i dotyk, powrót ze stanu siedzenia, zapis pozycji stojącej oraz ponowne wczytanie). 300 zdarzeń zapytań lokalnych, 0 zewnętrznych, 0 błędów. Nie jest to pomiar sprzętowego WebGL ani test fizycznego telefonu.
