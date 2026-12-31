(function(){
"use strict";
// Fictional school staff; route keys are independent of their public display labels.
const source="#";
const staff=[
  ["Dyrektor Alfa", "Dyrektor · Informatyka · Technika", ["it", "technology"], "alfa"],
  ["Kadra Beta", "Fikcyjna kadra wspierająca", [], "beta"],
  ["Kadra Gamma", "Fikcyjna kadra wspierająca", [], "gamma"],
  ["Kadra Delta", "Fikcyjna kadra wspierająca", [], "delta"],
  ["Kadra Epsilon", "Fikcyjna kadra wspierająca", [], "epsilon"],
  ["Kadra Zeta", "Fikcyjna kadra wspierająca", [], "zeta"],
  ["Kadra Eta", "Fikcyjna kadra wspierająca", [], "eta"],
  ["Kadra Theta", "Język polski", ["polish"], "theta"],
  ["Kadra Iota", "Matematyka", ["math"], "iota"],
  ["Kadra Kappa", "Biologia · Geografia · Muzyka · Plastyka", ["biology", "geography", "music", "art"], "kappa"],
  ["Kadra Lambda", "Język angielski", ["english"], "lambda"],
  ["Kadra Mu", "Język angielski", ["english"], "mu"],
  ["Kadra Nu", "Historia", ["history"], "nu"],
  ["Kadra Xi", "Religia – kultura i tradycje", ["religion"], "xi"],
  ["Kadra Omikron", "Fikcyjna kadra wspierająca", [], "omikron"],
  ["Kadra Pi", "Wychowanie fizyczne", ["pe"], "pi"],
  ["Kadra Rho", "Język niemiecki", ["german"], "rho"],
  ["Kadra Sigma", "Fizyka", ["physics"], "sigma"],
  ["Kadra Tau", "Chemia", ["chemistry"], "tau"],
  ["Kadra Upsilon", "Informatyka", ["it"], "upsilon"],
  ["Kadra Phi", "Fikcyjna kadra wspierająca", [], "phi"],
  ["Kadra Chi", "Fikcyjna kadra wspierająca", [], "chi"],
  ["Kadra Psi", "Fikcyjna kadra wspierająca", [], "psi"],
  ["Kadra Omega", "Fikcyjna kadra wspierająca", [], "omega"],
  ["Kadra Nova", "Fikcyjna kadra wspierająca", [], "nova"],
  ["Kadra Vega", "Fikcyjna kadra wspierająca", [], "vega"]
].map(([name,role,subjects,routeKey])=>Object.freeze({name,role,routeKey,subjects:Object.freeze(subjects)}));
const forSubject=id=>staff.filter(p=>p.subjects.includes(id));
window.SchoolFaculty=Object.freeze({source,checked:"fikcja",staff:Object.freeze(staff),forSubject});
})();
