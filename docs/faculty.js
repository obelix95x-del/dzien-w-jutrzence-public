(function(){
"use strict";
// Game assignments. Stable route keys are independent of display names.
const source="https://www.psp3rns.pl/nauczyciele/";
const staff=[
  ["Radosław Młynarski", "Dyrektor · Informatyka · Technika", ["it", "technology"], "alfa"],
  ["Dorota Kruk", "Przedszkole · Świetlica", [], "beta"],
  ["Iwona Krawiec", "Klasy I–III · Świetlica", [], "gamma"],
  ["Aleksandra Bizior", "Klasy I–III · Rewalidacja", [], "delta"],
  ["Jagoda Gwizdak", "Klasy I–III · Logopedia · Rewalidacja", [], "epsilon"],
  ["Justyna Mierczyńska-Gąsior", "Współorganizacja kształcenia · Rewalidacja", [], "zeta"],
  ["Teresa Delekta-Sulich", "Współorganizacja kształcenia · Rewalidacja", [], "eta"],
  ["Joanna Dechnik", "Język polski · Logopedia", ["polish"], "theta"],
  ["Monika Łachman", "Matematyka", ["math"], "iota"],
  ["Marzena Kruk", "Biologia · Przyroda · Geografia · Muzyka · Plastyka · Świetlica", ["biology", "geography", "music", "art"], "kappa"],
  ["Ewelina Pędlowska-Janiec", "Język angielski", ["english"], "lambda"],
  ["Agnieszka Dudzik", "Język angielski", ["english"], "mu"],
  ["Agnieszka Smoła", "Historia · Biblioteka · Rewalidacja · Świetlica", ["history"], "nu"],
  ["ks. Dawid Wieczorek", "Religia", ["religion"], "xi"],
  ["Ewa Ptak", "Współorganizacja kształcenia · Rewalidacja · Świetlica", [], "omikron"],
  ["Gerard Binkowski", "Wychowanie fizyczne · Świetlica", ["pe"], "pi"],
  ["Barbara Makowiecka", "Język niemiecki", ["german"], "rho"],
  ["Andrzej Błaż", "Fizyka", ["physics"], "sigma"],
  ["Agnieszka Mądroń", "Chemia", ["chemistry"], "tau"],
  ["Grzegorz Sekulski", "Informatyka", ["it"], "upsilon"],
  ["Karolina Kosińska", "Psycholog szkolny", [], "phi"],
  ["Natalia Krawiec", "Współorganizacja kształcenia · Rewalidacja", [], "chi"],
  ["Bożena Mazur", "Opieka w świetlicy", [], "psi"],
  ["Karolina Szostak", "Pedagog szkolny · Pedagog specjalny", [], "omega"],
  ["Paulina Młynarska", "Logopedia", [], "nova"],
  ["Paulina Wójcik", "Doradztwo zawodowe", [], "vega"]
].map(([name,role,subjects,routeKey])=>Object.freeze({name,role,routeKey,subjects:Object.freeze(subjects)}));
const forSubject=id=>staff.filter(p=>p.subjects.includes(id));
window.SchoolFaculty=Object.freeze({source,checked:"2026-12-31",staff:Object.freeze(staff),forSubject});
})();
