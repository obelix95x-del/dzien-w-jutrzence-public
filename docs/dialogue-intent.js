/* Fictional, local Polish dialogue. No async services, personal data or input echo.
   Role cards are authored fiction. Only topic keys, turn counters and the last scripted line live in RAM. */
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
 if(/^(?:pa|nara|na razie|czesc na razie|do widzenia|do zobaczenia|koncze|zegnaj|ide juz)(?:\b|$)/.test(n))return 'goodbye';
 if(/^(?:czesc|hej\w*|siema\w*|witam|dzien dobry|dobry wieczor|halo)(?:\b|$)/.test(n))return 'greeting';
 if(/^(?:dlaczego|czemu|jak to|serio|na pewno|a to czemu|co masz na mysli)\s*$/.test(n))return elaborations[last]?'detail:'+last:'followup';
 if(/^(?:tak|no tak|ok|okej|dobra|jasne|rozumiem|zgadza sie|spoko)$/.test(n))return 'agreement';
 if(/^(?:nie|no nie|nie zgadzam sie|nieprawda|to nieprawda|nie tak)$/.test(n))return 'disagreement';
 if(/\b(?:najnowsz\w*|wiadomosci|pogod\w*|dzisiaj wygral|wynik meczu|kurs walut)\b/.test(n))return 'world';
 return /\?|^(?:co|kto|gdzie|kiedy|dlaczego|czemu|jak|jaki|jaka|jakie|czy|ile)\b/.test(raw)||/^(?:co|kto|gdzie|kiedy|dlaczego|czemu|jak|jaki|jaka|jakie|czy|ile)\b/.test(n)?'unknownQuestion':'statement';
}
// Short scene beats, not biographies. Keys are game IDs, never names supplied by a player.
// The first invitation, its answer, and a concrete detail belong to the same conversation.
const cards=new Map([
 ['kalina','Hej! Popatrz na ten szkic. Widzisz kota czy taką dziwną lampę?','Rysuję przedmioty bez odrywania ołówka. Ten kot miał być czajnikiem.','Najpierw był uchwyt, potem dorysowałam uszy. Od tego momentu czajnik przepadł.'],
 ['maks','Siema! Gramy w słowne skojarzenia? Zaczynam: kometa.','Kometa kojarzy mi się z latawcem. Obie mają ogon, tylko jedną da się trzymać na sznurku.','Teraz ty: co ci przypomina latawiec? Pierwsza myśl, nie musi być mądra.'],
 ['lena','Hej, mam zagadkę na dwie linijki. Bez liczenia!','Co robi się większe, kiedy się z niego zabiera? Możesz spokojnie pomyśleć.','Dziura! Im więcej ziemi wybierzesz, tym większa się robi.'],
 ['tamara','Cześć. Próbuję wymyślić zakończenie komiksu bez ani jednego słowa.','Na pierwszym obrazku stoi przemoczony smok. Na ostatnim suszy skarpetki własnym ogniem.','Pomiędzy nimi potrzebuję jednego kadru: smok zerka na mokre pranie i aż mu się oczy świecą.'],
 ['jan','O, cześć. Papierowy samolot ciągle mi skręca. Masz chwilę?','Chyba jedno skrzydło ma inny kąt. Wolę poprawić jedno zgięcie niż składać od nowa.','Najpierw porównam końcówki skrzydeł. Jeśli zmienię wszystko naraz, nie dowiem się, co pomogło.'],
 ['olo','Hej! Da się opowiedzieć cały mecz jednym zdaniem?','Moje brzmi: bramkarz miał najwięcej piłki przy nodze, a gola strzelił obrońca.','Tyle wystarczy, żeby mnie zaciekawić. Wynik mogę poznać później.'],
 ['rozmowa-irys','Hej, masz ucho do słów, które brzmią jak to, co znaczą?','Weź „szelest”. Wystarczy je wyszeptać i już słychać papier.','Albo „chlup”. Jedno słowo, a prawie widać kałużę.'],
 ['rozmowa-feliks','Cześć! Wymyślam grę, w której pionek dopiero na końcu poznaje zasady.','Na razie ma jedną uczciwą regułę: zawsze można cofnąć ostatni ruch.','Inaczej pierwsza rozgrywka byłaby zwykłym zgadywaniem. Wolę, kiedy błąd czegoś uczy.'],
 ['rozmowa-nela','Hej, zobacz. Na marginesie zeszytu zmieściła się cała historyjka.','To komiks o gumce, która wyciera własne ślady. Ostatnie okienko zostawiłam puste.','Nie wiadomo, czy uciekła, czy sama się starła. Wolę tak niż dopisywać wyjaśnienie.'],
 ['rozmowa-radosz','Siema. Mam patent na nudny remis: komentujesz tylko podania.','Nagle widać, kto otwiera miejsce ruchem bez piłki. Wynik przestaje być jedyną historią.','Zobacz na zawodnika, który nie dostaje podania, ale zabiera ze sobą obrońcę.'],
 ['rozmowa-melania','Hej! Słowo „jeszcze” całkiem zmienia zdanie „nie umiem”, co?','Zamiast skreślać całe zadanie, zaznaczam pierwsze miejsce, którego jeszcze nie rozumiem.','Zwykle wychodzi jedna linijka, nie cała strona. Wtedy łatwiej o coś zapytać.'],
 ['pietro-mila','Cześć, szukam tytułu dla opowieści o zgubionym guziku.','„Ostatnia dziurka” brzmi jak kryminał. A to przecież tylko historia płaszcza.','Może „Trzyma się na nitce”? Od razu wiadomo, że coś za chwilę się wydarzy.'],
 ['teacher-alfa','Dzień dobry. Masz pomysł czy kłopot do rozplątania? Od czego wolisz zacząć?','Zanim zaproponuję rozwiązanie, wolę usłyszeć, co już udało się zrobić.','Czasem wystarcza jedno dobre pytanie od osoby, która spojrzy na sprawę z boku.'],
 ['teacher-theta','Dzień dobry. Masz ochotę na jedno zdanie, które da się przeczytać na dwa sposoby?','„Naprawdę?” może brzmieć jak zachwyt albo jak niedowierzanie. Litery pozostają te same.','Spróbuj przeczytać je najpierw po dobrej wiadomości, potem po mało przekonującej wymówce.'],
 ['teacher-iota','Dzień dobry! Zamiast gotowego wzoru wolisz mały przykład?','Weź 9 + 7. Do dziewięciu dołóż jeden, zostaje sześć. I masz szesnaście.','To nadal to samo dodawanie. Przesunęliśmy jedynkę, żeby wygodniej liczyć.'],
 ['teacher-kappa','Dzień dobry! Spójrz kiedyś na liść pod światło. Co rzuca się w oczy?','Żyłki liścia układają się jak rozgałęziona sieć. To dobry początek obserwacji.','Najpierw narysuj rozgałęzienia, dopiero potem porównaj je z drugim liściem.'],
 ['teacher-lambda','Hello! Albo po prostu: cześć. Wolisz zacząć od krótkiej rozmowy?','Po angielsku możesz zapytać „How was your day?”. To zaproszenie do rozmowy, nie test.','Krótka odpowiedź też wystarczy: „Pretty good, thanks”. Potem można dopytać.'],
 ['teacher-mu','Dzień dobry. Chcesz angielskie słowo, które pamięta się dzięki obrazkowi?','„Umbrella”: wyobraź sobie parasol, który ledwo mieści się na kartce.','Rysunek nie musi ładnie wyglądać. Ma tylko przywołać właściwe słowo.'],
 ['teacher-nu','Dzień dobry. Co zostałoby z dzisiejszego dnia, gdyby opisać go jednym przedmiotem?','Tak właśnie można zacząć myślenie o źródłach historycznych: co przedmiot mówi, a czego nie?','Bilet pokazuje trasę i datę, ale sam nie wyjaśnia, po co ktoś jechał.'],
 ['teacher-xi','Dzień dobry. Masz pytanie czy wolisz chwilę spokojnie porozmawiać?','Na religii można też zacząć od zwykłego pytania: co znaczy wysłuchać kogoś do końca?','Czasem najtrudniej nie przerwać w chwili, gdy już wydaje się nam, że znamy odpowiedź.'],
 ['teacher-pi','Cześć! Dobre podanie to tylko celna piłka czy także dobry moment?','Piłka może dojść dokładnie do nogi, ale chwilę za późno. Partner zdążył już się zatrzymać.','Przed podaniem zerknij, w którą stronę partner rusza. To ułatwia przyjęcie piłki.'],
 ['teacher-rho','Guten Tag! A na początek wystarczy też zwykłe „Hallo”.','Po niemiecku „Tag” oznacza dzień. Łatwiej skojarzyć powitanie, gdy znasz jego część.','Jeśli rozpoznajesz jedno słowo w dłuższym zdaniu, zacznij właśnie od niego.'],
 ['teacher-sigma','Dzień dobry! Wolisz wyjść od zjawiska czy od wzoru?','Wózek może jechać w prawo i jednocześnie hamować. Ruch i przyspieszenie to nie to samo.','Zaznacz dwie strzałki. Przy hamowaniu prędkość i przyspieszenie mają przeciwne zwroty.'],
 ['teacher-tau','Dzień dobry. Jak odróżnisz obserwację od wyjaśnienia?','„Roztwór zmienił kolor” jest obserwacją. „Zaszła konkretna reakcja” wymaga jeszcze uzasadnienia.','W notatkach zostaw dwie osobne linijki: co widać i jaki wniosek z tego wynika.'],
 ['teacher-upsilon','Dzień dobry. Jest kawałek kodu, który zachowuje się inaczej, niż oczekujesz?','Dla prostego programu wolę jeden dobry przypadek testowy niż dziesięć zmian na ślepo.','Weź najkrótsze dane, przy których pojawia się różnica. Łatwiej wtedy prześledzić każdy krok.'],
 ['apel-uczen-1','Cześć! Ćwiczę zdanie na początek wystąpienia. Bez „yyyy”.','Zacznę od pytania zamiast od tłumaczenia planu. Łatwiej nawiązać kontakt.','Niech pytanie będzie krótkie. Potem już można opowiedzieć, skąd się wzięło.'],
 ['apel-uczen-2','Hej. Próbuję streścić całą książkę w pięciu słowach.','Na razie mam: „Smok uciekł. Rycerz został bibliotekarzem”. Chyba wyszło pięć!','Ciekawsze od smoka jest to, czemu rycerz odłożył miecz. Właśnie o to ma się chcieć zapytać.'],
 ['apel-uczen-3','Hej, brakuje mi jednego koloru do plakatu. Zgadniesz którego?','Wcale nie kolejnej barwy. Potrzebuję kawałka bieli między dużymi literami.','Pusty kawałek papieru sprawia, że napis łatwiej przeczytać. Dziwne, ale działa.'],
 ['apel-uczen-4','O, jesteś! Chcę narysować emocję bez rysowania twarzy.','Na razie mam dwie dłonie: jedna zaciska kartkę, druga trzyma ją lekko za róg.','Wystarczy zmienić ułożenie palców i ten sam gest zaczyna znaczyć coś innego.'],
 ['canteen-worker','Dzień dobry! Chcesz wybrać obiad czy najpierw chwilę pogadać?','Dobra zupa musi dostać chwilę na ostygnięcie. Łyżka czasem lepiej wie od nas, kiedy zacząć.','Do tego woda, wolne miejsce przy stole i można na moment odetchnąć.'],
 ['cleaner-one','Dzień dobry! Znów ołówek bez właściciela. Jak myślisz, ile obrotów zrobi po stole?','Okrągły potoczy się daleko, sześciokątny zwykle przystanie na płaskiej ściance.','Mała różnica w kształcie, a od razu mniej szukania ołówka pod stołem.'],
 ['cleaner-two','Dzień dobry. Widzisz ten ślad kredy? Wygląda zupełnie jak przecinek.','Odrobina wyobraźni i zwykła plamka staje się początkiem rysunku.','Tylko że na rysunek weźmiemy kartkę. Blat za chwilę znów będzie czysty.'],
 ['student-k','Siema! Wymyślam komentarz do powtórki gola bez użycia słowa „gol”.','„Bramkarz odwraca się za piłką, a trybuny już stoją”. Wiesz, co się stało, nawet bez wyniku.','Najlepszy moment to sekunda ciszy przed radością. Komentator nie musi jej zagadywać.'],
 ['student-bolek','Hej. Spójrz na ten szkic gry: tu jest jeden przycisk za dużo.','Zamiast dawać osobny przycisk na każdy ruch, zostawiłbym dwa wyraźne wybory.','Kiedy od razu wiadomo, co kliknąć, można myśleć o grze, a nie o instrukcji.'],
 ['chess-coach','Dzień dobry. Zanim przesuniesz pionek, zgadniesz, co planuje druga strona?','Czasem najlepszy ruch to zauważyć groźbę, nie przyspieszać własnego ataku.','Zobacz, które pole przestanie być bronione, jeżeli ruszysz właśnie tę figurę.'],
 ['concert-host','Hej! Muszę zapowiedzieć występ tak, żeby nie opowiedzieć go całego.','Jedno zdanie o tym, czego posłuchać, a potem oddaję głos wykonawcom.','Jeśli zastanawiasz się, czy dodać jeszcze przymiotnik, zwykle lepiej już zejść ze sceny.'],
 ['concert-keys','Hej. Myślisz, że cisza między dźwiękami też coś zmienia?','Bez pauzy nawet najprostszy rytm robi się jedną długą plamą.','Spróbuj wyklaskać dwa razy i poczekać. Właśnie ta chwila zmienia charakter całości.'],
 ['concert-drums','Cześć! Chcesz spróbować utrzymać równe tempo bez patrzenia na zegar?','Policz spokojnie do czterech i wróć do jedynki, bez przyspieszania na końcu.','Najłatwiej zgubić równe tempo wtedy, gdy już wydaje się bardzo łatwe.'],
 ['fictional-chaplain','Dzień dobry. Możemy chwilę porozmawiać albo zostać w ciszy. Co wolisz?','Cisza też jest w porządku. Nie trzeba wymyślać słów tylko po to, żeby ją wypełnić.','Jeśli zechcesz wrócić do rozmowy, zacznij od jednego zdania. Nie musisz mówić o niczym osobistym.']
].map(([id,...lines])=>[id,lines]));
const audience=[
 ['Hej! Widzisz, jak inaczej oświetlenie wygląda w ruchu?','Najbardziej lubię moment, kiedy jedna plama światła zamiast wielu przyciąga wzrok.','Łatwiej wtedy zauważyć pojedynczy gest niż wtedy, gdy wszystko naraz błyska.'],
 ['Cześć, wymyślam tytuł dla dzisiejszej przerwy.','„Pięć minut i trzy pomysły” brzmi chyba lepiej niż samo „przerwa”.','Dobry tytuł jest jak mała obietnica. Nie musi opowiadać wszystkiego.'],
 ['Hej. Zrobiłbyś z kartki bilet czy miniaturową scenę?','Ja zaginam dwa brzegi i mam małe kulisy do papierowego teatru.','Złożona kartka trzyma się sama. Wtedy można dołożyć własne figurki.'],
 ['Siema, jak wolisz oglądać występy: z boku czy na wprost?','Z boku widzę, jak ktoś łapie wspólny rytm, zanim zacznie się kolejna część.','Czasem to tylko spojrzenie i mały ruch głową. Bez słów wiadomo, że już.'],
 ['Hej! Zbieram zabawne tytuły wymyślonych zespołów.','Na razie prowadzą „Krzywe Linijki”. Same litery już wyglądają trochę krzywo.','Logo mogłoby być celowo narysowane bez linijki. Wreszcie by się to do czegoś przydało.'],
 ['Cześć! Umiem złożyć z papieru kota, ale uszy zawsze mu wychodzą nierówne.','Jedno ucho sterczy, drugie leży. Zamiast poprawiać, dorysowuję mu zdziwioną minę.','Przez tę jedną krzywą fałdkę wygląda bardziej jak prawdziwy kot.'],
 ['Hej, zauważasz czasem błąd dopiero, gdy komuś tłumaczysz zadanie?','Mnie wystarczy przeczytać własny rachunek na głos. Nagle słyszę, że brakuje jednego kroku.','„I wtedy wyszło siedem” nie wystarcza, jeśli przed chwilą było dwanaście.'],
 ['Siema! Wolisz zagadkę z jednym rozwiązaniem czy taką, po której trwa dyskusja?','Ja wolę tę drugą, o ile każdy potrafi uzasadnić odpowiedź.','Wtedy nawet dwie różne odpowiedzi mówią coś ciekawego o tym samym pytaniu.'],
 ['Hej. Szukam określenia na ten moment tuż przed brawami.','To oddech całej sali. Pół sekundy, kiedy nikt nie jest pewien, czy już koniec.','Potem ktoś pierwszy klaszcze i nagle wszyscy wiedzą.'],
 ['Cześć, zastanawia mnie, czemu jeden mały szczegół potrafi zmienić cały rysunek.','Dwie kreski na brwi: jedna twarz jest zdziwiona, druga podejrzliwa.','Spróbuj podnieść tylko jedną z nich. Nie trzeba rysować wszystkiego od nowa.'],
 ['Hej! Jeden refren świetnie nadaje się do klaskania, inny zupełnie nie. Ciekawe, nie?','Najwygodniej klaszcze się, kiedy czujesz regularny puls, nawet bez liczenia.','Jeżeli go zgubisz, poczekaj chwilę zamiast próbować dogonić wszystkie uderzenia.'],
 ['Dzień dobry! Żartuję, cześć. Ćwiczę prowadzenie wywiadu po występie.','Zamiast „Jak było?” zapytałbym: który moment cię zaskoczył?','Na takie pytanie trudniej odpowiedzieć jednym „fajnie”. I o to chodzi.']
];audience.forEach((ls,i)=>cards.set('concert-audience-'+String(i+1).padStart(2,'0'),ls));

// A few concrete decisions make answers to an NPC's own question meaningful.
// Match only a short reply during that card, after the privacy and safety checks.
const branches=new Map([
 ['kalina',[
  [0,/^(?:chyba |widze |raczej )?(?:kota|kot|kotek)$/,'Też widzę kota. Ten łuk wygląda jak ogon, choć miał być uchem od czajnika.'],
  [0,/^(?:chyba |widze |raczej )?(?:lampe|lampa|lampke)$/,'Lampę? Teraz też ją widzę! Wystarczy zakryć dolny róg kartki i jest abażur.']]],
 ['lena',[[1,/^(?:chyba |to |to jest )?(?:dziura|dol|dolek)$/,'Właśnie! Dziura. Każda wybrana garść ziemi zostawia po sobie trochę więcej miejsca.']]],
 ['teacher-sigma',[
  [0,/^(?:od |wole )?(?:wzoru|wzor)$/,'W porządku. Przyspieszenie to zmiana prędkości podzielona przez czas tej zmiany. Sprawdźmy znak na przykładzie.'],
  [0,/^(?:od |wole )?(?:zjawiska|zjawisko)$/,'Wyobraź sobie wózek, który jedzie w prawo coraz wolniej. W którą stronę skierujesz strzałkę przyspieszenia?']]],
 ['teacher-pi',[
  [0,/^(?:dobry |takze |takze dobry )?moment$/,'Właśnie. Nawet podanie prosto do nogi jest spóźnione, jeśli partner już musiał stanąć.'],
  [0,/^(?:(?:celna|celnosc|dokladnosc)(?: pilka)?|pilka)$/,'Celność bardzo pomaga. Tylko spróbuj jeszcze przyspieszyć podanie o pół sekundy: partner nie straci kroku.']]],
 ['concert-audience-04',[
  [0,/^(?:wole )?z boku$/,'Ja też. Z boku łatwo zauważyć, jak wykonawcy dają sobie znak przed kolejnym wejściem.'],
  [0,/^(?:wole )?na wprost$/,'Na wprost widać cały zespół naraz. Ja zwykle patrzę z boku i potem porównuję wrażenia.']]]
]);
function choiceReply(id,depth,n){
 if(n.length>55)return '';
 return (branches.get(id)||[]).find(([at,re])=>at===depth&&re.test(n))?.[2]||'';
}
const natural={
 empty:['Słucham.','Co chcesz mi powiedzieć?'],
 statement:['Mhm. I co było dalej?','Co cię w tym najbardziej zaciekawiło?','Opowiesz mi o tym trochę więcej?'],
 unknownQuestion:['Tego akurat nie wiem. Chcesz wrócić do naszej rozmowy?','Nie znam odpowiedzi. Wolę powiedzieć to wprost niż coś zmyślić.'],
 frustration:['Oj, to brzmi męcząco. Chcesz o tym opowiedzieć czy na chwilę zmienić temat?','Jasne. Możemy zrobić przerwę.'],
 thanks:['Nie ma sprawy.','Proszę bardzo!','Fajnie, że się przydało.'],
 disagreement:['W porządku, zostawmy to. O czym wolisz pogadać?','Jasne, nie musimy.'],
 goodbye:['Do zobaczenia!','Na razie. Miłego dnia!','To do później!'],
 hungry:['Masz ochotę zrobić przerwę na obiad?','Możesz zajrzeć do stołówki, jeśli masz ochotę coś zjeść.'],
 food:['Teraz byłaby dobra ciepła zupa. A na co ty masz ochotę?','Wolisz coś ciepłego czy kanapkę na przerwę?'],
 sport:['Co wolisz: zagrać czy obejrzeć dobry mecz?','Podanie w tempo bywa ciekawsze niż sam strzał, prawda?'],
 wellbeing:['Dobrze, dzięki. A jak twoja przerwa?','W porządku. Chcesz pogadać chwilę?'],
 newTopic:['Jasne, zmieńmy temat. Co wybierasz: sport, zagadkę czy szkolne sprawy?','Pewnie. Możemy porozmawiać o lekcji albo po prostu o tym, jak mija dzień.'],
 repeat:['Jeszcze nie zaczęliśmy żadnego tematu. O czym chcesz pogadać?','Jasne. Od czego zaczniemy?'],
 prayer:['Jeśli chcesz, możemy się razem krótko pomodlić. Można też tylko posłuchać albo nie dołączać.','Oczywiście. Możesz dołączyć, zostać w ciszy lub wrócić do rozmowy. Każdy wybór jest w porządku.'],
 prayerOther:['Jeśli chcesz, możesz wybrać dobrowolne spotkanie z fikcyjnym kapelanem w grze.','O modlitwie możesz porozmawiać z fikcyjnym kapelanem. Nie musisz brać udziału w spotkaniu.'],
 quiet:['Dobrze. Pobądźmy przez chwilę w ciszy.','Możemy po prostu posiedzieć. Nic nie musisz mówić.'],
 optOut:['Oczywiście. Nie musisz dołączać ani tego tłumaczyć. Możemy pogadać o czymś innym.','W porządku. Zostawmy to.'],
 nextHelp:['Najpierw pokaż palcem miejsce, w którym się gubisz. To będzie nasz początek.','Spróbuj powiedzieć własnymi słowami, co już wiadomo. Dopiero potem wybierzemy kolejny krok.'],
 nextSport:['Lubię ten moment, gdy dobre podanie otwiera miejsce. Nie zawsze widać to w wyniku.','Na początek wystarczą dwa podania na spokojnie. Dopiero potem spróbujcie szybszego tempa.'],
 nextFood:['Każdy wybiera to, na co ma ochotę. Przy stole to dobry moment, żeby odpocząć.','Teraz najchętniej usiądę na chwilę i dokończę obiad. Potem możemy wrócić do rozmowy.'],
 nextStudy:['Spróbuj bez zaglądania do zeszytu wyjaśnić jeden przykład. Miejsce, w którym się zatniesz, jest wskazówką.','Zrób jeden przykład, sprawdź wynik, potem zmień pojedynczą liczbę. Od razu widać, co naprawdę działa.'],
 defer:['Nie szkodzi. Możemy przejść do czegoś innego.','Dobrze, zostawmy to.'],
};
const roleVoice={
 student:{help:['Daj, pomyślimy razem. Gubisz się na początku czy dopiero w połowie?','Pokaż, który kawałek zadania cię zatrzymał. Może razem coś wymyślimy.'],subject:['Który przedmiot masz na myśli? Jedna rzecz naraz, bo się pogubię.','Pogadajmy o jednym przykładzie. Co jest najdziwniejsze w tym zadaniu?']},
 teacher:{help:['Zatrzymajmy się tu, gdzie robi się niejasno. Co jeszcze było zrozumiałe krok wcześniej?','Pokaż swój pierwszy krok. Nie musi być dobry, ma nam tylko dać punkt zaczepienia.'],frustration:['Możemy odłożyć ten przykład. Wolisz prostszy czy chwilę odpoczynku?','W porządku, zatrzymajmy się. Co bardziej przeszkadza: polecenie czy sam rachunek?']},
 director:{help:['Od czego chcesz zacząć? Możemy uporządkować sprawę, zanim zdecydujesz, co dalej.','Opowiedz o samym problemie, bez nazwisk. Co chciałoby się zmienić?']},
 canteen:{food:['Jeśli masz ochotę na coś ciepłego, zerknij do menu. Wybór zostawiam tobie.','Wybierz spokojnie. Możesz jeszcze zmienić zdanie, zanim oddasz tacę.']},
 chaplain:{greeting:['Dzień dobry. Masz chwilę czy tylko mijamy się po drodze?','Dzień dobry. Chcesz porozmawiać?'],role:['Jestem kapelanem w tej opowieści. Możesz ze mną porozmawiać albo dołączyć do chwili modlitwy, jeśli chcesz.','Tutaj pełnię rolę kapelana. Nie trzeba się modlić, żeby ze mną pogadać.'],name:['Możesz mówić do mnie „proszę księdza”.','W tej opowieści jestem po prostu kapelanem.'],negative:['Jeśli chcesz, mogę posłuchać. Nie musisz opowiadać o niczym, co wolisz zatrzymać dla siebie.','Przykro mi, że dzień tak się ułożył. Co wolisz: chwilę ciszy czy spokojną rozmowę?']},
};
const continuations={help:natural.nextHelp,sport:natural.nextSport,food:natural.nextFood,study:natural.nextStudy,prayer:['Można podziękować w ciszy za coś dobrego. Nie trzeba wypowiadać tego na głos.','Każdy sam decyduje, czy chce wypowiedzieć słowa modlitwy. Można po prostu słuchać.'],gravity:['Wyobraź sobie piłkę tuż po wypuszczeniu. Nic jej już nie podtrzymuje, a Ziemia nadal ją przyciąga.','Grawitacja działa też na lecącą do góry piłkę. Dlatego najpierw zwalnia, zanim zacznie spadać.'],...Object.fromEntries(Object.entries(elaborations).filter(([k])=>!['help','study','food','gravity'].includes(k)))};
const sideSteps=new Set(['thanks','sorry','repeat','empty']);
function contextualRole(context,id,card){if(id==='fictional-chaplain'||context?.kind==='chaplain')return 'chaplain';if(id==='canteen-worker')return 'canteen';if(id==='teacher-alfa')return 'director';if(card&&(/^(concert-audience-|apel-uczen-|student-)/.test(id)||['kalina','maks','lena','tamara','jan','olo'].includes(id)||id.startsWith('rozmowa-')||id==='pietro-mila'))return 'student';return roleKind(context);}
function create(context={}){
 const id=typeof context?.id==='string'?context.id:'',card=cards.get(id)|| (context?.kind==='chaplain'?cards.get('fictional-chaplain'):null),role=contextualRole(context,id,card),seed=hash(id),counts=new Map();
 let topic='',lastText='',detailDepth=0;
 const choose=(key,choices,ordered=false)=>{
  const n=counts.get(key)||0;counts.set(key,n+1);
  let i=((ordered?0:hash(key+':'+seed))+n)%choices.length;
  if(choices.length>1&&choices[i]===lastText)i=(i+1)%choices.length;
  return choices[i];
 };
 function reply(query){
  const raw=typeof query==='string'?query.slice(0,600):'',n=normalize(raw);
  let intent=classify(n,raw,topic),text;
  if(intent!=='private'&&intent!=='safety'&&intent!=='empty'){
   if(/\b(?:nie chce|bez|nie bede)\b.*\b(?:modlitw\w*|modli\w*|modl\w*)\b/.test(n)||/\bnie (?:pomodle|pomodlimy|pomodl\w*)/.test(n))intent='optOut';
   else if(/\b(?:pomodl\w*|modlitw\w*|modlic|modlimy|modle)\b/.test(n))intent='prayer';
   else if(/^(?:chwile ciszy|cisza|pomilczmy|wole cisze|posiedzmy w ciszy)$/.test(n))intent='quiet';
   else if(/^(?:zmienmy temat|inny temat|cos innego|o czyms innym|nie teraz)$/.test(n))intent='newTopic';
   else if(/^(?:powtorz|jeszcze raz|mozesz powtorzyc)$/.test(n))intent='repeat';
   else if(/^(?:dlaczego|czemu|i co dalej|i dalej|a dalej|opowiedz wiecej|powiedz wiecej|jaki przyklad|na przyklad|jak to|a to czemu|co masz na mysli)\s*$/.test(n))
    intent=topic&&(topic==='thread'&&card||continuations[topic])?'detail:'+topic:'followup';
  }
  const answer=topic==='thread'&&card&&!['private','safety'].includes(intent)&&choiceReply(id,detailDepth,n);
  if(answer){intent='detail:thread';text=answer;detailDepth++;}
  else if(intent==='repeat'&&lastText)text=lastText;
  else if(intent==='optOut'||intent==='quiet'||intent==='newTopic'||intent==='repeat')text=choose(intent,natural[intent]);
  else if(intent==='prayer')text=choose(intent,role==='chaplain'?natural.prayer:natural.prayerOther);
  else if(intent==='agreement'&&topic==='prayer')text=choose('prayer-detail',role==='chaplain'?continuations.prayer:natural.prayerOther);
  else if((intent==='detail:thread'||intent==='agreement')&&topic==='thread'&&card){
   text=card[Math.min(2,1+detailDepth++)];
   if(text===lastText){text=choose('end-of-thread',natural.newTopic);topic='';}
  }else if(intent.startsWith('detail:')){
   const set=continuations[intent.slice(7)]||variants.followup;
   text=choose(intent,set);if(text===lastText){text=choose('over-detail',variants.followup);intent='followup';}
  }else if(card&&['greeting','wellbeing','hobby'].includes(intent)){
   const fallback=roleVoice[role]?.greeting||roleGreetings[role]||roleGreetings.other;
   const rotation=intent==='greeting'?[card[0],...fallback]:intent==='hobby'?[card[1],card[2]]:[card[1],...natural.wellbeing];
   text=choose(intent,rotation,true);
   if(text===card[0]||text===card[1]){topic='thread';detailDepth=text===card[0]?0:1;}
   else topic='';
  }else{
   const set=roleVoice[role]?.[intent]||
    (intent==='role'?roles[role]||roles.other:intent==='name'?(role==='student'||role==='other'?aliasLines[seed%aliases.length]:nameLines[role]||nameLines.other):intent==='greeting'?roleGreetings[role]||roleGreetings.other:natural[intent]||variants[intent]||variants.unknownQuestion);
   text=choose(intent,set);
  }
  const keepThread=sideSteps.has(intent)||intent.startsWith('detail:')||
   (intent==='agreement'&&(topic==='thread'||topic==='prayer'))||
   (card&&['greeting','wellbeing','hobby'].includes(intent));
  if(!keepThread){topic=(intent!=='prayer'||role==='chaplain')&&continuations[intent]?intent:'';detailDepth=0;}
  lastText=text;return {text,intent};
 }
 return Object.freeze({reply});
}
function recordedReplies(){return [...new Set([...([variants,roles,roleGreetings,nameLines,elaborations].flatMap(o=>Object.values(o).flat())),...aliasLines.flat(),...canteenFood])].sort();}
function allReplies(){return [...new Set([...recordedReplies(),...Array.from(cards.values()).flat(),...Object.values(natural).flat(),...Object.values(roleVoice).flatMap(v=>Object.values(v).flat()),...Object.values(continuations).flat(),...Array.from(branches.values()).flatMap(rows=>rows.map(r=>r[2]))])].sort();}
const api=Object.freeze({create,allReplies,recordedReplies});root.SchoolDialogueIntent=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
