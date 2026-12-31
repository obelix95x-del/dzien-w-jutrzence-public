/** Explicit ports for the ancillary modal controller; no player/storage globals. */
interface ActivityUIChoice {readonly label:string;readonly reply?:string}
interface ActivityUIDialogue {readonly line:string;readonly choices?:readonly (string|ActivityUIChoice)[]}
interface ActivityUIItem {
 readonly id:string;readonly kind?:string;readonly label:string;readonly subject?:string;readonly teacherKey?:string;
 readonly role?:string;readonly name?:string;readonly staffName?:string;readonly subjects?:readonly string[];
 readonly dialogue?:readonly ActivityUIDialogue[];readonly description?:string;readonly activitySlug?:string;
}
interface ActivityUIFacultyMember {readonly name:string;readonly role:string;readonly subjects:readonly string[]}
interface ActivityUISubject {readonly id:string;readonly label:string;readonly summary:string}
interface ActivityUITeacherRow {readonly prompt:string;readonly answer:string}
interface ActivityUITeacherBank {
 get(subjectId:string):readonly ActivityUITeacherRow[];
 match?(subjectId:string,query:unknown):ActivityUITeacherRow|null|undefined;
 suggest?(subjectId:string,query:unknown,limit?:number):readonly {readonly prompt:string}[];
}
interface ActivityUIReceipt {readonly newlyCompleted:boolean;readonly xpEarned:number;readonly message?:string}
interface ActivityUISimulation {
 markActivity(kind:string,npcId?:string):ActivityUIReceipt;
 getTeacherActivity?(subjects:readonly string[]):{readonly label:string;readonly activeSubject?:string|null}|null;
}
interface ActivityUIWorkshop {destroy():void;pause?():void}
interface ActivityUIWorkshopCallbacks {onComplete(result:{readonly correct:number|boolean;readonly total:number}):void;onClose():void}
interface ActivityUIPePhysics {mount(host:HTMLElement,callbacks:ActivityUIWorkshopCallbacks):ActivityUIWorkshop|null}
interface ActivityUIBreakGame {mount(host:HTMLElement,callbacks:{onComplete:()=>ActivityUIReceipt|undefined;onClose:()=>void}):ActivityUIWorkshop|null}
interface ActivityUIPractical {mount(host:HTMLElement,slug:string,options:ActivityUIWorkshopCallbacks):ActivityUIWorkshop|null}
interface ActivityUISession {kind:string;host:HTMLElement;workshop:ActivityUIWorkshop|null;listeners:[HTMLButtonElement,(event:MouseEvent)=>void][]}
interface ActivityUIContext {
 document:Document;ui:SchoolUIAPI;sim:ActivityUISimulation;faculty?:{readonly staff:readonly ActivityUIFacultyMember[]};
 subj(id:string):ActivityUISubject|undefined|null;label(id:string):string;
 teacherBank?:ActivityUITeacherBank;pePhysics?:ActivityUIPePhysics;practical?:ActivityUIPractical;footballBreak?:ActivityUIBreakGame;breakGame?:ActivityUIBreakGame;
 prepareActivity():void;isLessonOpen():boolean;showModal(which:'lesson'):void;closeModal(restoreOpener?:boolean):void;showMenu(initial?:string):void;
 openLesson(item:ActivityUIItem):void;updateHUD():void;chime(kind:string):void;toast(message:string):void;readLessonText(text:string):void;stopReading():void;
}
interface ActivityUIController {
 openGym(item?:ActivityUIItem):void;openPractical(item:ActivityUIItem):void;openCanteen():void;openDialogue(item:ActivityUIItem):void;
 mountTeacherHelp(host:HTMLElement|null,subjectId:string,options?:{credit?:boolean}):void;
 openTeacher(item:ActivityUIItem):void;openAssembly():void;openToilet():void;openWashroom():void;openDirector():void;openStaffroom():void;openPlayground():void;
 dispose():void;pause():void;
}
interface SchoolActivityUIAPI {create(context:ActivityUIContext):ActivityUIController}

interface Window { SchoolActivityUI:SchoolActivityUIAPI }
declare var SchoolActivityUI:SchoolActivityUIAPI;
