(function(){
"use strict";
// Entirely fictional faculty and subject assignments.
const source="#";
/** @type {[name:string,role:string,subjects:string[]][]} */
const staffRows=[
  [
    "Dyrektor Alfa",
    "Dyrektor · Informatyka · Technika",
    [
      "it",
      "technology"
    ]
  ],
  [
    "Kadra Beta",
    "Fikcyjna kadra wspierająca",
    []
  ],
  [
    "Kadra Gamma",
    "Fikcyjna kadra wspierająca",
    []
  ],
  [
    "Kadra Delta",
    "Fikcyjna kadra wspierająca",
    []
  ],
  [
    "Kadra Epsilon",
    "Fikcyjna kadra wspierająca",
    []
  ],
  [
    "Kadra Zeta",
    "Fikcyjna kadra wspierająca",
    []
  ],
  [
    "Kadra Eta",
    "Fikcyjna kadra wspierająca",
    []
  ],
  [
    "Kadra Theta",
    "Język polski",
    [
      "polish"
    ]
  ],
  [
    "Kadra Iota",
    "Matematyka",
    [
      "math"
    ]
  ],
  [
    "Kadra Kappa",
    "Biologia · Geografia · Muzyka · Plastyka",
    [
      "biology",
      "geography",
      "music",
      "art"
    ]
  ],
  [
    "Kadra Lambda",
    "Język angielski",
    [
      "english"
    ]
  ],
  [
    "Kadra Mu",
    "Język angielski",
    [
      "english"
    ]
  ],
  [
    "Kadra Nu",
    "Historia",
    [
      "history"
    ]
  ],
  [
    "Kadra Xi",
    "Religia – kultura i tradycje",
    [
      "religion"
    ]
  ],
  [
    "Kadra Omikron",
    "Fikcyjna kadra wspierająca",
    []
  ],
  [
    "Kadra Pi",
    "Wychowanie fizyczne",
    [
      "pe"
    ]
  ],
  [
    "Kadra Rho",
    "Język niemiecki",
    [
      "german"
    ]
  ],
  [
    "Kadra Sigma",
    "Fizyka",
    [
      "physics"
    ]
  ],
  [
    "Kadra Tau",
    "Chemia",
    [
      "chemistry"
    ]
  ],
  [
    "Kadra Upsilon",
    "Informatyka",
    [
      "it"
    ]
  ],
  [
    "Kadra Phi",
    "Fikcyjna kadra wspierająca",
    []
  ],
  [
    "Kadra Chi",
    "Fikcyjna kadra wspierająca",
    []
  ],
  [
    "Kadra Psi",
    "Fikcyjna kadra wspierająca",
    []
  ],
  [
    "Kadra Omega",
    "Fikcyjna kadra wspierająca",
    []
  ],
  [
    "Kadra Nova",
    "Fikcyjna kadra wspierająca",
    []
  ],
  [
    "Kadra Vega",
    "Fikcyjna kadra wspierająca",
    []
  ]
];
const staff=staffRows.map(([name,role,subjects])=>Object.freeze({name,role,subjects:Object.freeze(subjects)}));
/** @type {Map<string,CatalogFacultyMember>} */
const byName=new Map();
/** @type {Map<string,CatalogFacultyMember[]>} */
const bySubject=new Map();
for(const member of staff){
 if(byName.has(member.name))throw new Error("Powtórzony awatar kadry: "+member.name);
 byName.set(member.name,member);
 for(const id of member.subjects){
  const list=bySubject.get(id)||[];
  list.push(member);bySubject.set(id,list);
 }
}
for(const list of bySubject.values())Object.freeze(list);
// Return a fresh list for callers, immutable entries and an indexed lookup.
/** @param {string} id */
const forSubject=id=>[...(bySubject.get(id)||[])];
/** @param {string} name */
const getByName=name=>byName.get(name)||null;
window.SchoolFaculty=Object.freeze({source,checked:"fikcja",staff:Object.freeze(staff),forSubject,getByName});
})();
