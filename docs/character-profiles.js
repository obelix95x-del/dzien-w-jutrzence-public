/* Fictional wardrobe + morphology library. No photographs, biometrics, or real-life appearance claims.
 * Each named role simply selects an invented character design. These are not models of real staff.
 * Stable IDs ensure a character looks the same after a reload or passing another NPC.
 */
(function(global){
'use strict';
const skinPalette=['#dcb397','#cba187','#ad795e','#e7bfa5','#956b57','#c58e71','#d4a080','#b88770'];
const hairPalette=['#342b29','#574338','#795c43','#9b805a','#4d3a33','#735448','#92867c','#4f4947','#29282a','#79583f','#ab9f91','#b39772'];
const eyePalette=['#617277','#646649','#584234','#708086','#796b45','#474b48','#5c7069','#655047'];
// [height, build, head shape, hair style, skin index, hair index, iris index, glasses, wardrobe, shirt, outerwear, trousers, footwear, highlight, accessory, optional formal tie]
// These creative assignments are intentionally independent of an actual person's appearance.
const cast={
 'chess-coach':[1.83,1.02,'oval','buzz',0,10,0,false,'sweater','#c6d0dc','#303c49','#25262f','#2a2726','#a8b2bc','watch'],
 'student-k':[1.72,1.18,'round','buzz',0,2,4,false,'hoodie','#f2f4fb','#1b3457','#161e2d','#224771','#e8eef7','none'],
 'student-bolek':[1.39,.84,'narrow','sidepart',3,2,0,false,'blazer','#fbf3e5','#303c55','#4d4a47','#e3dfd7','#d6b66e','watch','#a98636'],

 'canteen-worker':[1.78,1.10,'square','short',0,6,2,false,'shirt','#eee7d7','#dfded3','#4d5b5e','#4a4b45','#7d9c8b','none'],
 'cleaner-one':[1.63,1.02,'round','tied',3,4,0,false,'polo','#72988b','#62887d','#455257','#53615a','#b8c5a5','none'],
 'cleaner-two':[1.69,.99,'oval','bob',1,7,5,true,'shirt','#a18498','#866e91','#4b4d60','#59514a','#c0a497','none'],

 'kalina':[1.56,.91,'round','tied',3,2,6,false,'hoodie','#f0e2d2','#b96a55','#435866','#f0e6d3','#903f31','bag'],
 'maks':[1.63,.93,'narrow','crop',0,1,1,true,'sweater','#e7dece','#4b6f83','#39454f','#64716f','#b88555','book'],
 'lena':[1.54,.89,'oval','wavy',2,4,2,false,'cardigan','#dddcd2','#865763','#465750','#e2d2bc','#d1a361','bag'],
 'tamara':[1.69,1.02,'oval','sidepart',3,5,0,true,'blazer','#e6ded2','#4e626b','#464650','#503e32','#a48651','clipboard'],
 'jan':[1.79,1.02,'square','short',5,6,2,true,'sweater','#c4bdaf','#778367','#544e45','#534235','#a7b098','book'],
 'olo':[1.64,.96,'round','buzz',6,8,2,false,'sports','#e6bb76','#bd843b','#3f525a','#d4d8c9','#355d60','none'],
 'rozmowa-irys':[1.57,.93,'narrow','bob',0,0,1,true,'cardigan','#eae0cb','#8e883e','#4b4c60','#524b43','#bb7e4c','book'],
 'rozmowa-feliks':[1.65,.95,'square','sidepart',1,3,3,false,'polo','#64989d','#55868c','#5c574a','#735745','#e1cab2','none'],
 'rozmowa-nela':[1.52,.88,'round','long',7,8,7,false,'sweater','#e8d5be','#b46e64','#5b4c5a','#dfddd2','#c3a081','lanyard'],
 'rozmowa-radosz':[1.82,1.12,'square','buzz',4,0,5,false,'sports','#9db1b0','#365c65','#3e4955','#718487','#c7cfc2','watch'],
 'rozmowa-melania':[1.68,1.08,'round','wavy',5,6,4,true,'cardigan','#e9dbbd','#946f5d','#4b5956','#604e44','#bdad83','book'],
 'pietro-mila':[1.59,.94,'narrow','tied',6,9,3,false,'hoodie','#e0dfd0','#80925d','#545950','#ebe1cd','#b1b694','bag'],
 'teacher-alfa':[1.80,1.35,'square','sidepart',0,7,0,true,'blazer','#f2f1e8','#24344b','#24344b','#654837','#b8a27a','clipboard','#71303e'],
 'teacher-theta':[1.65,.98,'round','bob',3,3,1,false,'cardigan','#ede3d0','#997961','#4a5050','#645043','#c1a989','book'],
 'teacher-iota':[1.72,1.01,'oval','tied',1,4,2,true,'sweater','#e8ddca','#5c827c','#4a5058','#53483f','#b9a471','watch'],
 'teacher-kappa':[1.70,1.05,'narrow','long',6,5,6,false,'cardigan','#e6dfca','#61775b','#4c5156','#594b3d','#b59861','book'],
 'teacher-lambda':[1.66,.94,'oval','bob',0,2,3,true,'blazer','#eadbd2','#79657c','#424a54','#55434c','#bc978c','lanyard'],
 'teacher-mu':[1.73,.98,'narrow','wavy',5,1,4,false,'shirt','#bbbdac','#a0a294','#4e5965','#6d5044','#6a8192','book'],
 'teacher-nu':[1.63,1.10,'round','sidepart',2,10,7,true,'cardigan','#e3edf0','#868052','#5a4a41','#534437','#b6a47d','book'],
 'teacher-xi':[1.78,1.01,'oval','crop',1,8,2,false,'shirt','#7d8f9b','#657c8b','#464b50','#413d38','#c4d0cb','none'],
 'teacher-pi':[1.88,1.12,'square','buzz',5,4,5,false,'sports','#95ada9','#486e70','#384650','#71777c','#d1bd75','watch'],
 'teacher-rho':[1.71,1.07,'round','tied',3,11,0,true,'sweater','#ddd8c9','#ab906e','#48555c','#624c41','#7e9892','book'],
 'teacher-sigma':[1.82,1.00,'narrow','short',7,6,4,true,'blazer','#d4d7cf','#536076','#474952','#4f433c','#b69b76','clipboard'],
 'teacher-tau':[1.64,1.03,'square','bob',6,0,6,false,'cardigan','#e6d8cc','#879483','#554f58','#514847','#bacac2','lanyard'],
 'teacher-upsilon':[1.76,.97,'oval','crop',2,9,7,false,'polo','#638598','#527587','#4d535c','#554b44','#c3cacc','watch'],
 'apel-uczen-1':[1.5,.9,'round','crop',6,3,0,false,'hoodie','#e7dfd2','#899e8b','#515b69','#c9d2c8','#b3926d','none'],
 'apel-uczen-2':[1.62,.94,'oval','wavy',5,8,2,false,'sweater','#ecd3be','#aa8260','#455862','#d4cfc0','#825b53','none'],
 'apel-uczen-3':[1.55,.92,'square','short',4,0,5,false,'polo','#819daa','#648796','#47505b','#e0dbc7','#997a55','none'],
 'apel-uczen-4':[1.58,.95,'narrow','tied',1,11,1,true,'cardigan','#ecdedf','#987e91','#45545d','#b6ae9e','#c4a7a4','none']
};
// Standalone wardrobe sample. Not a variation of any person on the school roster.
const studioModel=Object.freeze({id:'studio-model-moss',kind:'student',fictional:true,
 name:'Fikcyjny model · zaokrąglona sylwetka',role:'Model do przymiarek • sweter w kolorze mchu'});
const studioForm=[1.61,1.37,'round','wavy',2,1,3,false,'sweater','#e3dccf','#587667','#515468','#d3c8b3','#c29363','none'];
const shapes=['oval','round','square','narrow'], styles=['short','crop','sidepart','bob','long','tied','wavy','buzz'];
const clothes=['blazer','cardigan','sweater','shirt','polo','hoodie','sports'];
// Clothing bases are deliberate design swatches rather than independent random RGBs.
const textile={blazer:'twill',cardigan:'rib-knit',sweater:'jersey',shirt:'oxford',polo:'pique',hoodie:'brushed-cotton',sports:'softshell'};
const fit={blazer:[1.025,.985,1.005],cardigan:[.995,1.015,1.015],sweater:[1.005,1.02,1.01],shirt:[1,.985,.99],polo:[1.015,.99,1],hoodie:[1.035,1.03,1.02],sports:[1.015,1.01,.99]};
const accessories=['none','book','clipboard','bag','watch','lanyard'];
const outerPalette=['#55788a','#97826e','#789183','#886e79','#6c7580','#a07f61','#576761'];
function hash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function unit(seed,salt){let x=(seed+Math.imul(salt+1,0x9e3779b9))>>>0;x=Math.imul(x^(x>>>16),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);return((x^(x>>>16))>>>0)/4294967296;}
function mixColor(a,b,t){let c='#';for(let i=1;i<6;i+=2){const n=Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t);c+=n.toString(16).padStart(2,'0');}return c;}
function validColor(s){return typeof s==='string' && /^#[0-9a-f]{6}$/i.test(s);}
function pick(arr,r){return arr[Math.floor(r*arr.length)];}
function isAdult(npc){return npc.kind==='teacher'||npc.kind==='adult'||/Nauczyciel|Opiekun|Dyrektor/i.test(npc.role||'');}
function genericProfile(npc,rand,adult){
 const outer=validColor(npc.color)?npc.color:pick(outerPalette,rand(6));
 return [adult?1.64+rand(1)*.2:1.45+rand(1)*.2,.89+rand(2)*.24,pick(shapes,rand(3)),pick(styles,rand(4)),
  Math.floor(rand(5)*skinPalette.length),Math.floor(rand(7)*hairPalette.length),Math.floor(rand(8)*eyePalette.length),
  rand(9)>.75,pick(adult?clothes.slice(0,5):clothes.slice(2),rand(10)),'#e1ddcf',outer,'#4e5964','#4d5354','#b9a58c',pick(accessories,rand(11))];
}
// A known actor must not become a pupil if the gallery requests it by ID
// before the world instance (which carries role metadata) has been visited.
const otherAdultIds=new Set(['chess-coach','tamara','jan','rozmowa-radosz','rozmowa-melania','canteen-worker','cleaner-one','cleaner-two']);
// Costume design sheets are original artwork, not observations about people. Existing
// costume swatches, not personal names, bind the original cast to a design; stable
// neutral slots bind the additional gallery models in both editions.
// [cut, hair finish, jaw, cheek, eye size, nose, lips, face height, hair sweep, age detail]
const designs=[
 ['cross-scarf','lob',.92,1.10,.96,.96,1.03,.96,-1,.30],
 ['rib-yoke','low-tie',1.04,.98,1.04,1.08,.90,1.03,1,.48],
 ['shawl','layered',.94,1.11,1.02,1.06,1.13,1.06,-1,.40],
 ['welt','angular',1.08,.93,.95,.94,1.05,1.0,1,.27],
 ['band-collar','loose-wave',.91,1.01,1.06,1.10,.96,1.04,1,.19],
 ['cross-scarf','sweep',1.10,1.05,.94,.98,1.12,.97,-1,.70],
 ['overshirt','textured',1.04,1.07,.91,1.13,.97,1.03,-1,.36],
 ['track-panel','fade',1.12,.92,.99,.97,1.04,.97,1,.33],
 ['rib-yoke','high-tie',.97,1.05,1.09,.92,1.02,.96,-1,.45],
 ['welt','sweep',.93,1.08,.95,1.11,.90,1.06,1,.68],
 ['shawl','lob',1.08,1.04,.98,.93,1.08,.98,1,.31],
 ['polo-pipe','quiff',.99,.92,1.06,1.03,.96,1.02,-1,.26]
];
const swatches=Object.freeze(['#997961','#5c827c','#61775b','#79657c','#a0a294','#868052','#657c8b','#486e70','#ab906e','#536076','#879483','#527587']);
const extraWardrobe={
 '02':[1.71,1.02,'round','tied',1,5,4,true,'sweater','#eee3d7','#3f6474','#48525a','#695244','#acaba2','watch',1],
 '03':[1.65,.97,'narrow','bob',6,1,7,false,'blazer','#e4dace','#5a5868','#505162','#5f4b51','#bb896b','book',3],
 '04':[1.81,1.08,'square','short',5,4,0,false,'shirt','#9da8a0','#809382','#56534c','#51483a','#975f58','clipboard',6],
 '05':[1.73,.95,'oval','wavy',2,3,6,true,'shirt','#9a7668','#8e685a','#414656','#635044','#bfad97','book',4],
 '06':[1.63,.98,'round','long',3,7,5,false,'cardigan','#d6d5bd','#66715b','#4d5252','#4d4137','#a78b63','watch',2],
 '07':[1.68,1.09,'square','sidepart',0,10,1,true,'cardigan','#ecddd5','#85636b','#494750','#574847','#b69a78','lanyard',5],
 '15':[1.80,.97,'narrow','crop',7,2,2,true,'polo','#516979','#507182','#474943','#58504b','#b0aaa1','watch',11],
 '21':[1.77,1.05,'square','sidepart',4,8,7,false,'blazer','#ded4c1','#525650','#4d4d4b','#5b4b42','#bcab80','book',9],
 '22':[1.67,.91,'oval','tied',2,0,6,false,'sweater','#c9b9ae','#805c68','#525359','#594b48','#d3c7ac','clipboard',8],
 '23':[1.74,1.04,'narrow','bob',3,9,0,true,'cardigan','#dcc3af','#827160','#52555d','#674d43','#aeb89c','book',0],
 '24':[1.69,1.03,'round','bob',5,6,3,false,'cardigan','#e7decb','#6e8295','#3c454d','#614f45','#c0a08a','lanyard',10],
 '25':[1.76,.99,'oval','short',1,6,4,true,'shirt','#9ca4b0','#86919e','#55544e','#58453a','#a08f73','watch',6],
 '26':[1.70,1.05,'square','wavy',6,4,5,false,'shirt','#a49674','#908365','#4e5558','#524239','#a8b7a9','book',4]
};
function extraFor(id){return id.startsWith('staff-support-')?extraWardrobe[id.slice(14)]:null;}
function getDesign(id,row){
 const ext=extraFor(id),i=ext?ext[15]:id.startsWith('teacher-')?swatches.indexOf(row[10]):-1;
 if(i<0)return null;
 const [cut,hairFinish,jaw,cheek,eye,nose,lip,faceHeight,sweep,maturity]=designs[i];
 return Object.freeze({cut,hairFinish,jaw,cheek,eye,nose,lip,faceHeight,sweep,maturity});
}
const cache=new Map();
const knownIds=Object.freeze(Object.keys(cast));
function get(npc={},index=0){
 npc=npc&&typeof npc==='object'?npc:{};
 const id=String(npc.id||npc.teacherKey||('generated-avatar-'+index));
 const existing=cache.get(id);if(existing)return existing;
 const seed=hash('fictional-cast-v12:'+id),rand=n=>unit(seed,n),adult=isAdult(npc)||id.startsWith('teacher-')||otherAdultIds.has(id)||!!extraFor(id);
 const row=id===studioModel.id?studioForm:Object.prototype.hasOwnProperty.call(cast,id)?cast[id]:(extraFor(id)||genericProfile(npc,rand,adult));
 const design=getDesign(id,row);
 const [baseHeight,baseBuild,faceShape,hairStyle,skinIndex,hairIndex,eyeIndex,glasses,outfit,shirt,jacket,pants,shoes,accent,accessory,formalTie]=row;
 const cohort=global.SchoolWorld?.cohortProfiles?.[id]||null,cohortSized=!!(cohort&&Number.isFinite(cohort.height)),young=cohortSized&&cohort.grade<=3,childShape=young?(1-cohort.grade/4):0;
 const height=cohortSized?cohort.height:baseHeight,build=young?baseBuild*(.96-.04*childShape):baseBuild;
 // An authored fictional formal avatar. Bind to the existing costume rather
 // than a person's name so the anonymous edition retains the same artwork.
 const formalPortrait=id.startsWith('teacher-')&&outfit==='blazer'&&validColor(formalTie);
 // Original neutral adult studio design, authored from anatomical primitives only.
 // No real-world reference, image, old likeness, name or biometrics enter this preset.
 const portraitForm=formalPortrait?Object.freeze({artwork:'neutral-procedural-v51',seed:318197,hairFinish:'textured',jaw:1.015,cheek:1.035,sweep:-1,maturity:.38}):null;
 // Stable small shifts within one chromatic family: avoid rows of orange skin or black hair,
 // keep hair and eyebrow hues related, and preserve each established character's visual cues.
 const skin=mixColor(skinPalette[skinIndex],rand(32)<.5?'#b68376':'#dec1a6',.06+rand(33)*.07),
  hair=mixColor(hairPalette[hairIndex],rand(34)<.5?'#483b34':'#82746a',.03+rand(35)*.08),
  eyes=mixColor(eyePalette[eyeIndex],hair,.07+rand(36)*.08);
 const outer=['polo','shirt'].includes(outfit)?shirt:jacket,[shoulders,waist,hips]=fit[outfit]||fit.shirt;
 const sneaker=!adult||outfit==='sports';
 const mouthHue=mixColor(skin,'#944f52',.30+rand(37)*.13);
 const ratio=(salt,center,variation)=>Math.round((center+(rand(salt)-.5)*variation)*1000)/1000;
 const faceWidth={square:1.04,round:1.06,oval:1,narrow:.94}[faceShape];
 const profile=Object.freeze({
  id,seed,adult,fictional:true,design,formalPortrait,portraitForm,height,build,studentCohort:cohort?.grade??null,cohortSized,special:id==='student-k'?'snacks':id==='student-bolek'?'money':null,faceShape:formalPortrait?'oval':faceShape,hairStyle:formalPortrait?'short':hairStyle,skin,hair,eyes,glasses,outfit,shirt,jacket,pants,shoes,accent,accessory,formalTie:validColor(formalTie)?formalTie:null,
  brow:mixColor(hair,'#493b34',.16+rand(38)*.13),lip:mouthHue,
  skinFlush:mixColor(skin,'#b37170',.17),hairHighlight:mixColor(hair,'#b6a48c',.12+rand(39)*.07),
  fabric:textile[outfit]||'oxford',seam:mixColor(outer,'#282831',.17),lining:mixColor(shirt,accent,.19),
  shoeSole:mixColor(shoes,sneaker?'#e1ded1':'#372f2d',sneaker?.37:.43),
  shoulderRatio:ratio(40,shoulders,.058)*(design?.cut==='track-panel'?1.045:1),waistRatio:ratio(41,waist,.065)*(design?.cut==='overshirt'?1.04:design?.cut==='shawl'?.978:1),hipRatio:ratio(42,hips,.064)*(design?.cut==='shawl'?1.035:1),
  cheekbone:formalPortrait?1.025:ratio(43,faceShape==='round'?1.012:1,.068),jawWidth:formalPortrait?1.015:ratio(44,faceShape==='square'?1.022:faceShape==='narrow'?.976:1,.07),
  chinLength:formalPortrait?1.01:ratio(45,faceShape==='round'?.987:1.005,.046),browRise:formalPortrait?1.01:ratio(46,1,.075),
  headWidth:formalPortrait?1.13:ratio(12,faceWidth,.08)*(design?Math.sqrt(design.jaw):1)*(1+.075*childShape),headDepth:formalPortrait?1.03:ratio(13,1,.12)*(1+.04*childShape),faceLength:formalPortrait?1.00:ratio(14,faceShape==='narrow'?1.04:faceShape==='round'?.95:1,.08)*(design?.faceHeight||1)*(1-.025*childShape),
  eyeWidth:formalPortrait?1.015:ratio(15,1,.2)*(design?.eye||1),noseWidth:formalPortrait?1.015:ratio(16,1,.2)*(design?.nose||1),noseLength:formalPortrait?1.00:ratio(17,1,.2),
  eyeSpacing:formalPortrait?1.02:ratio(52,1,.12),eyeOpening:formalPortrait?1.005:ratio(53,1,.21),noseBridge:formalPortrait?1.015:ratio(54,1,.25),noseProjection:formalPortrait?1.025:ratio(55,1,.22),
  chinProjection:formalPortrait?1.02:ratio(56,1,.22),mouthWidth:formalPortrait?1.025:ratio(57,1,.20),lipFullness:formalPortrait?1.02:ratio(58,1,.30)*(design?.lip||1),browFullness:formalPortrait?1.03:ratio(59,1,.32),frameColor:formalPortrait?'#485965':null,
  ...(id===studioModel.id?{shoulderRatio:.96,waistRatio:1.075,hipRatio:1.055,studioTorsoEase:.08,headWidth:1.055,cheekbone:1.025,jawWidth:1.02}:
      id==='teacher-xi'?{outfit:'cassock',shirt:'#202127',jacket:'#202127',pants:'#191a20',shoes:'#202025',shoeSole:'#14151a',accent:'#754a35',accessory:'book',fabric:'twill',seam:'#14161c',lining:'#33333b'}:
      id==='teacher-alfa'?{portrait:1,skin:'#c58b76',hair:'#654836',hairHighlight:'#98877a',faceLength:1,headWidth:1.145,jawWidth:1.06,cheekbone:1.05,shoulderRatio:.91,waistRatio:1.02,hipRatio:1.02,accessory:'watch',formalTie:'#831e3a'}:
      id==='chess-coach'?{portrait:2,skin:'#bd8169',hair:'#d8cbbd',hairHighlight:'#f5f1ed',brow:'#aba59c',headWidth:1.01,faceLength:1.04,noseLength:1.02,noseProjection:.90,eyeOpening:.86}:
      id==='student-k'?{portrait:3,skin:'#d99f83',hair:'#725441',hairHighlight:'#9b7a60',headWidth:1.07,faceLength:1,jawWidth:1.06}:{})
 });
 // Avoid an unbounded cache if this is called by another client with arbitrary IDs.
 if(cache.size>=128){const disposable=[...cache.keys()].find(k=>!Object.prototype.hasOwnProperty.call(cast,k));if(disposable)cache.delete(disposable);}
 if(cache.size<128)cache.set(id,profile);
 return profile;
}
global.SchoolCharacterProfiles=Object.freeze({get,knownIds,studioModel});
})(typeof window==='undefined'?globalThis:window);
