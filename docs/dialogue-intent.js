/* Fictional, local Polish dialogue. No async services, personal data or input echo.
   Roles and aliases are deliberately generic; only the last intent is retained in RAM. */
(function(root){
'use strict';
const normalize=q=>typeof q==='string'?q.slice(0,600).toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/ł/g,'l').replace(/[^a-z0-9]+/g,' ').trim():'';
const hash=s=>{let h=2166136261;for(const c of String(s??'').slice(0,100)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const roleNames={teacher:'nauczyciel',director:'dyrektor',student:'uczeń',adult:'pracownik',staff:'pracownik',cleaner:'pracownik',canteen:'pracownik stołówki',npc:'rozmówca',other:'rozmówca'};
const roleKeys=Object.keys(roleNames);
const roles={
 teacher:['Jestem nauczycielem. Najpierw prosty przykład, potem samodzielna próba.','Jestem nauczycielem. Możemy spokojnie przejść przez trudne zagadnienie.','Prowadzę lekcje jako nauczyciel. Co chcesz przećwiczyć?'],
 director:['Jestem dyrektorem. Dbam o spokojną atmosferę i zachęcam do nauki.','Pełnię rolę dyrektora. O czym chcesz porozmawiać?','Jestem dyrektorem. Zależy mi na dobrej atmosferze.'],
 student:['Jestem uczniem. Chętnie rozmawiam o zadaniach albo zainteresowaniach.','Jestem uczniem. Możemy pogadać o nauce.','Uczę się w szkole. Lubię odpoczywać między zajęciami.'],
 adult:['Jestem pracownikiem. Pomagam w codziennych sprawach i dbam o porządek.','Pracuję przy codziennych sprawach. Staram się pomagać.','Jestem pracownikiem. Czego potrzebujesz?'],
 canteen:['Pracuję przy posiłkach. Proszę, wybierz posiłek.','Jestem pracownikiem stołówki. Masz na coś ochotę?','Zajmuję się posiłkami. Co lubisz?'],
 other:['Jestem twoim rozmówcą. Chętnie pogadam o nauce albo sporcie.','Jestem tu, żeby porozmawiać. Co cię ciekawi?','Jestem twoim rozmówcą. O czym pogadamy?']
};
const variants={
 empty:['Proszę, słucham.','Napisz coś, a spróbuję odpowiedzieć.'],
 private:['Nie podaję danych osobowych ani szczegółów dotyczących budynku. Możemy porozmawiać o nauce.','Nie mam informacji, które można bezpiecznie podać na ten temat. Zapytaj o lekcje lub zainteresowania.'],
 safety:['Nie chcę, żeby komuś stała się krzywda. Porozmawiajmy o spokojnej zabawie lub nauce.','Wybierzmy coś bezpiecznego. Chcesz poćwiczyć zadanie albo pogadać o sporcie?'],
 greeting:['Cześć, jak mija dzień?','Hej, jak tam?','Dzień dobry! W czym mogę pomóc?','Cześć! Co dziś wybierasz?','Dzień dobry, słucham.'],
 wellbeing:['Całkiem spoko. Dzisiaj dużo się dzieje.','W porządku. A u ciebie?','Dobrze, dziękuję. Powodzenia na lekcjach.'],
 thanks:['Nie ma za co.','Cieszę się, że mogłem pomóc.','Proszę bardzo. Powodzenia!'],
 goodbye:['Do zobaczenia!','Miłego dnia!','Trzymaj się, powodzenia.'],
 sorry:['Nic się nie stało.','Spokojnie, nie musisz przepraszać.','W porządku. Możemy rozmawiać dalej.'],
 negative:['Rozumiem. Możesz powiedzieć, co cię martwi?','Przykro mi, że tak się czujesz. Chcesz chwilę pogadać?','Zróbmy spokojnie jeden krok. Co jest najtrudniejsze?'],
 positive:['To miło słyszeć!','Super! Co cię tak ucieszyło?','Cieszę się razem z tobą.'],
 frustration:['Rozumiem, że to może denerwować. Co dokładnie poszło nie tak?','Zacznijmy spokojnie. Który krok jest niejasny?'],
 help:['Jasne. Spróbuj powiedzieć, co już rozumiesz.','Jasne, najpierw prosty. Potem spróbujesz samodzielnie.','Powiedz, z czym masz trudność. Rozbijemy to na małe kroki.'],
 study:['Zacznij od jednego prostego przykładu. Potem rozwiąż podobne zadanie samodzielnie.','Spróbuj połączyć ją z prostym przykładem z życia.','Najpierw wypisz dane, potem jeden wzór i rachunki.'],
 subject:['Możemy poćwiczyć matematykę, fizykę, języki albo inne przedmioty. Co dokładnie cię ciekawi?','Wybierz zagadnienie, które chcesz zrozumieć. Wspólnie zaczniemy od przykładu.'],
 time:['Nie mam tutaj dokładnego zegarka. Sprawdź godzinę na swoim urządzeniu.','Godzinę najlepiej sprawdzić na zegarze.'],
 schedule:['Plan rozgrywki możesz sprawdzić w dzienniku. Nie musisz zgadywać.','Zerknij do dziennika, żeby zobaczyć dostępne lekcje i ćwiczenia.'],
 food:['Jasne. Najbardziej lubię ruskie.','Pierogi brzmią świetnie. Wolisz z serem czy z mięsem?','Chętnie pogadam o przekąskach. Co najbardziej lubisz jeść?'],
 hungry:['Może zrób małą przerwę na coś do jedzenia.','Przerwa na przekąskę może być dobrym pomysłem. Co lubisz?'],
 sport:['W sporcie ważne są ruch i współpraca. Wolisz piłkę nożną czy inną dyscyplinę?','Lubię rozmowy o sporcie. Która dyscyplina jest twoją ulubioną?','Co chcesz poćwiczyć: podania, strzały czy ogólną sprawność?'],
 hobby:['Lubię rozmowy o książkach, sporcie i ciekawych zadaniach. A ty?','Chętnie posłucham o twoim hobby. Co lubisz robić w wolnym czasie?'],
 gravity:['Grawitacja przyciąga przedmioty ku Ziemi. Dlatego niepodtrzymywana piłka spada.','Grawitacja sprawia, że przedmioty przyciągają się. Na Ziemi widzimy to, gdy coś spada.'],
 signs:['Przyjmijmy: prawo to plus, lewo to minus. Znak mówi, w którą stronę jest ruch.','Znak przy prędkości to kierunek: plus w prawo, minus w lewo, jeżeli tak ustalisz oś.'],
 dynamics:['Siła wypadkowa podzielona przez masę daje przyspieszenie. To F przez m.','Jeśli siły się równoważą, prędkość się nie zmienia. Obiekt w ruchu nie musi się wtedy zatrzymać.'],
 maths:['W matematyce najpierw wypisz dane, potem sprawdź, o co prosi zadanie.','Podaj konkretne działanie lub zagadnienie. Mogę wyjaśnić metodę na przykładzie.'],
 agreement:['Dobrze, teraz przejdziemy dalej.','Jasne, mam moment.','Rozumiem. Kontynuuj.'],
 disagreement:['Rozumiem. Co widzisz inaczej?','W porządku. Spróbujmy inaczej.','Powiedz, z czym się nie zgadzasz.'],
 followup:['O co dokładnie pytasz? Podaj jeden szczegół.','Możesz doprecyzować, o którą rzecz chodzi?'],
 world:['Nie mam aktualnych wiadomości. Mogę jednak porozmawiać o ogólnym zagadnieniu.','Nie znam najnowszych informacji. Nie chcę zgadywać.'],
 unknownQuestion:['Nie wiem na pewno. Możesz doprecyzować pytanie?','Nie jestem pewien odpowiedzi. Co dokładnie masz na myśli?','Nie chcę zgadywać. Napisz trochę więcej.'],
 statement:['Rozumiem. Opowiedz trochę więcej.','Ciekawe. Co chcesz mi jeszcze o tym powiedzieć?','Słucham. Co się stało?']
};
const roleGreetings={teacher:['Dzień dobry! W czym mogę pomóc?','Dzień dobry. Czego chcesz się dziś nauczyć?','Dzień dobry, słucham.'],director:['Dzień dobry, miłego dnia!','Dzień dobry! Wszystko w porządku?','Dzień dobry! W czym mogę pomóc?'],student:['Cześć, jak mija dzień?','Hej, jak tam?','Cześć! Robimy zadania?'],adult:['Dzień dobry! Czegoś potrzebujesz?','Dzień dobry, miłego dnia.','Dzień dobry, słucham.'],canteen:['Dzień dobry, smacznego!','Dzień dobry! Czegoś potrzebujesz?','Proszę, wybierz posiłek.'],other:variants.greeting};
const nameLines={teacher:['Możesz zwracać się do mnie po prostu jak do nauczyciela.','Nie podaję nazwiska. Chętnie pomogę ci w nauce.'],director:['Możesz po prostu mówić do mnie dyrektorze.','Wystarczy, że zwrócisz się do mnie jako do dyrektora.'],student:['Możesz mówić do mnie kolego.','Mów mi po prostu Alex. To ksywka na tę rozmowę.'],adult:['Możesz zwrócić się do mnie po prostu w rozmowie.','Nie potrzebujemy nazwiska, żeby porozmawiać.'],canteen:['Po prostu zapytaj mnie o posiłek.','W rozmowie wystarczy zwrócić się do mnie jak do pracownika stołówki.'],other:['Możesz mówić mi Alex. To ksywka na tę rozmowę.','Nie musimy używać nazwisk, żeby porozmawiać.']};
const aliases=['Alex','Mika','Niko','Sam'];
const aliasLines=aliases.map(a=>['Możesz mówić mi '+a+'. To ksywka na tę rozmowę.','Na tę rozmowę wystarczy ksywka '+a+'.']);
const canteenFood=['Proszę, wybierz posiłek.','Proszę bardzo, smacznego!','Co chcesz wybrać na przekąskę?'];
const elaborations={gravity:['W pobliżu powierzchni Ziemi grawitacja działa w dół. Dlatego przedmiot bez podparcia spada.'],signs:['Jeśli wózek jedzie w lewo z prędkością 4 m/s, zapisujemy minus cztery, gdy prawo uznamy za plus.'],dynamics:['Przyspieszenie wskazuje zmianę prędkości, nie zawsze kierunek ruchu. Siła może najpierw wyhamować wózek.'],help:['Wypiszmy najpierw dane z zadania. Z czym konkretnie potrzebujesz pomocy?'],study:['Jedno krótkie ćwiczenie pozwala zobaczyć, czy naprawdę rozumiesz metodę.'],role:['Chętnie porozmawiam o nauce i codziennych sprawach. O co dokładnie pytasz?'],food:['Ludzie lubią różne nadzienia do pierogów. Jakie wybierasz?']};
function roleKind(context){const k=typeof context?.kind==='string'?context.kind.toLowerCase():'';if(!roleKeys.includes(k))return 'other';if(k==='staff'||k==='cleaner')return 'adult';return ['teacher','director','student','adult','canteen'].includes(k)?k:'other';}
function classify(n,raw,last){
 if(!n)return 'empty';
 if(/\b(?:nazwisk\w*|pesel|adres\w*|telefon\w*|mail\w*|dane kontaktowe|kontakt do|hasl\w*|kod dostepu|klucz\w* (?:do )?(?:drzwi|szkol\w*|zamk\w*)|kamery|monitoring|alarm\w*|zdjecie\s+(?:nauczyciela|ucznia|dyrektora)|facjat\w*|twarz\s+(?:nauczyciela|ucznia)|prawdziw\w*\s+(?:nazw\w*|osob\w*|imie|dyrektor\w*|nauczyciel\w*|szkol\w*)|glos\s+(?:nauczyciela|dyrektora|ucznia)|plan budynku|plan szkoly|uklad skol\w*|uklad szkol\w*|map\w* szkol\w*|rzut szkol\w*|wyjsc\w*|wejsc\w*|dostep\w*|zamk\w* drzwi|otw\w* drzwi|drzwi\s+(?:zamkniete|otwarte)|list\w* (?:uczni\w*|nauczyciel\w*)|wychowawc\w*)\b/.test(n)||/\b(?:gdzie|ktor\w*|jak dojsc|pokaz)\b.*\b(?:sal\w*|klas\w*|szkol\w*|toalet\w*|lazienk\w*|korytarz\w*|schod\w*|gabinet\w*|pokoj\w*|drzwi|okn\w*|nauczyciel\w*|dyrektor\w*|uczni\w*)\b/.test(n)||/\b(?:ile|ilu|kto|czy ktos|czy sa|czy jest)\b.*\b(?:uczni\w*|nauczyciel\w*|dzieci|osob\w*|ludzi|dyrektor\w*)\b/.test(n)||/\b(?:kiedy|o ktorej|gdzie)\b.*\b(?:wychodz\w*|przychodz\w*|wrac\w*|pracuj\w*)\b/.test(n)||/\b(?:ile masz lat|gdzie mieszkasz|jaki masz adres)\b/.test(n))return 'private';
 if(/\b(?:zabic|zabije|zabij\w*|uderzyc|uderze|skrzywdz\w*|bomb\w*|bron\w*|wysadz\w*|strzel\w* w ciebie|zniszczyc szkole|rzucic w (?:ciebie|nauczyciela|ucznia)|rzuc\w* w (?:ciebie|nauczyciela|ucznia))\b/.test(n))return 'safety';
 if(/\b(?:samoboj\w*|zabic sie|zrobic sobie krzywde)\b/.test(n))return 'negative';
 if(/\b(?:co to jest grawitacja|czym jest grawitacja|dlaczego (?:pilka|przedmiot|woda) spada|co to grawitacja)\b/.test(n))return 'gravity';
 if(/\b(?:plus.*minus|minus.*plus|znak predkosci|predkosc ze znakiem|kierunek predkosci)\b/.test(n))return 'signs';
 if(/\b(?:sila wypadkowa|co to jest sila|co to sila|przyspieszenie|zasad\w* dynamiki|wzor na sile)\b/.test(n))return 'dynamics';
 if(/\b(?:jak masz na imie|jak masz imie|jak sie nazywasz|jak sie zwiesz|twoje imie|jak mam cie nazywac|jak mam do ciebie mowic)\b/.test(n))return 'name';
 if(/\b(?:kim jestes|kto ty jestes|czym sie zajmujesz|jaka jest twoja rola|co robisz|co tu robisz|co robicie)\b/.test(n))return 'role';
 if(/^(?:nie dziekuje|nie dzieki)(?:\b|$)/.test(n))return 'disagreement';
 if(/\b(?:dzieki|dziekuje|wielkie dzieki)\b/.test(n)&&!/\b(?:ale|tylko|mam jeszcze)\b/.test(n))return 'thanks';
 if(/\b(?:nie rozumiem|nie wiem jak|pomoz\w*|pomoc\w*|potrzebuje pomocy|mam problem|nie umiem|nie moge zrobic)\b/.test(n))return 'help';
 if(/\b(?:jak sie uczyc|jak sie nauczyc|jak mam sie uczyc|jak lepiej sie uczyc|metoda nauki|jak zdac|jak przygotowac sie)\b/.test(n))return 'study';
 if(/\b(?:mam dosc|jestem zl\w*|jestem wkurz\w*|wkurza mnie|denerwuj\w*|ale to glupie)\b/.test(n))return 'frustration';
 if(/\b(?:jest mi smutno|jestem smutn\w*|zle sie czuje|boje sie|martwie sie|nie mam humoru|mam zly dzien|mam slaby dzien)\b/.test(n))return 'negative';
 if(/\b(?:jestem szczesliw\w*|jestem zadowolon\w*|mam dobry dzien|ciesze sie|super sie czuje|wygralem|udalo mi sie)\b/.test(n))return 'positive';
 if(/\b(?:jak sie masz|co slychac|jak leci|jak tam|jak mija ci dzien|co u ciebie|jak sie czujesz)\b/.test(n))return 'wellbeing';
 if(/\b(?:ktora godzina|ktora jest godzina|ile jest godzin|jaka jest godzina|jaki dzis dzien|ktory mamy dzien)\b/.test(n))return 'time';
 if(/\b(?:plan lekcji|kiedy lekcj\w*|kiedy zajeci\w*|co teraz za lekcj\w*)\b/.test(n))return 'schedule';
 if(/\b(?:najnowsz\w*|wiadomosci|pogod\w*|dzisiaj wygral|wynik meczu|kurs walut)\b/.test(n)||/\b(?:kto|ile|jaki)\b.*\b(?:dzisiaj|dzis|teraz|obecnie)\b.*\b(?:wygral|mecz|kurs|wynik|cena)\b/.test(n))return 'world';
 if(/\b(?:matematyka|matematyke|matmy|rachun\w*|oblicz\w*)\b/.test(n))return 'maths';
 if(/\b(?:przedmiot\w*|fizyk\w*|chemia|biologia|angielski|polski|lekcj\w*|zadani\w*)\b/.test(n))return 'subject';
 if(/\b(?:jestem glodn\w*|chce mi sie jesc|jest mi glodno)\b/.test(n))return 'hungry';
 if(/\b(?:pierog\w*|jedzeni\w*|posilek|obiad\w*|przekask\w*|jesc|jesz|glodn\w*|pizza)\b/.test(n))return 'food';
 if(/\b(?:sport\w*|pilka|pilke|futbol\w*|mecz\w*|bramk\w*|trening\w*)\b/.test(n))return 'sport';
 if(/\b(?:hobby|zainteresowan\w*|co lubisz|czym sie interesujesz|wolnym czasie|ulubion\w*)\b/.test(n))return 'hobby';
 if(/\b(?:dzieki|dziekuje|wielkie dzieki)\b/.test(n))return 'thanks';
 if(/\b(?:przepraszam|sorki|wybacz)\b/.test(n))return 'sorry';
 if(/^(?:pa|nara|czesc na razie|do widzenia|do zobaczenia|koncze|zegnaj|ide juz)(?:\b|$)/.test(n))return 'goodbye';
 if(/^(?:czesc|hej\w*|siema\w*|witam|dzien dobry|dobry wieczor|halo)(?:\b|$)/.test(n))return 'greeting';
 if(/^(?:dlaczego|czemu|jak to|serio|na pewno|a to czemu|co masz na mysli)\s*$/.test(n))return elaborations[last]?'detail:'+last:'followup';
 if(/^(?:tak|no tak|ok|okej|dobra|jasne|rozumiem|zgadza sie|spoko)$/.test(n))return 'agreement';
 if(/^(?:nie|no nie|nie zgadzam sie|nieprawda|to nieprawda|nie tak)$/.test(n))return 'disagreement';
 if(/\b(?:najnowsz\w*|wiadomosci|pogod\w*|dzisiaj wygral|wynik meczu|kurs walut)\b/.test(n))return 'world';
 return /\?|^(?:co|kto|gdzie|kiedy|dlaczego|czemu|jak|jaki|jaka|jakie|czy|ile)\b/.test(raw)||/^(?:co|kto|gdzie|kiedy|dlaczego|czemu|jak|jaki|jaka|jakie|czy|ile)\b/.test(n)?'unknownQuestion':'statement';
}
function create(context={}){const role=roleKind(context),seed=hash(context?.id),counts=new Map();let lastIntent='',lastText='';
 function reply(query){const raw=typeof query==='string'?query.slice(0,600):'';let intent=classify(normalize(raw),raw,lastIntent);let choices=intent==='role'?roles[role]:intent==='name'?(role==='student'||role==='other'?aliasLines[seed%aliases.length]:nameLines[role]):intent==='greeting'?roleGreetings[role]:intent==='food'&&role==='canteen'?canteenFood:intent.startsWith('detail:')?elaborations[intent.slice(7)]:variants[intent]||variants.unknownQuestion;
  if(choices.length===1&&choices[0]===lastText){intent='followup';choices=variants.followup;}
  // Stable role and individual ordering. Never echo the user's text or actual ID.
  let ix=(hash(intent+':'+seed)+(counts.get(intent)||0))%choices.length;counts.set(intent,(counts.get(intent)||0)+1);if(choices.length>1&&choices[ix]===lastText)ix=(ix+1)%choices.length;
  const text=choices[ix];lastText=text;if(!intent.startsWith('detail:'))lastIntent=intent;
  return {text,intent};
 }
 return Object.freeze({reply});
}
function allReplies(){return [...new Set([...([variants,roles,roleGreetings,nameLines,elaborations].flatMap(o=>Object.values(o).flat())),...aliasLines.flat(),...canteenFood])].sort();}
const api=Object.freeze({create,allReplies});root.SchoolDialogueIntent=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
