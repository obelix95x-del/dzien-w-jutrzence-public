/** UI-facing recovery port. Opaque guards are issued/validated by simulation. */
interface SaveUISummary { readonly day:number; readonly period:number; readonly phase:'lesson'|'break'|'done'; readonly gradeCount:number; readonly xp:number }
type SaveUIFailure={readonly ok:false;readonly reason:string};
type SaveUIRawSlot={readonly key:'v1'|'v2';readonly status:'readable';readonly summary:SaveUISummary}|{readonly key:'v1'|'v2';readonly status:'protected'|'portable-too-large'|'slot-too-large';readonly summary?:SaveUISummary};
type SaveUIGuard=object;
interface SaveUIImportRequest {readonly generation:number;readonly protected:boolean;readonly guard:SaveUIGuard}
type SaveUIImportResult={readonly ok:true;readonly persisted:boolean;readonly reason?:string}|SaveUIFailure;
interface SaveUICodecPort {
 readonly limits:{readonly portableCodeUnits:number;readonly portableBytes:number;readonly rawBackupCodeUnits:number;readonly rawBackupBytes:number;readonly rawSlotCodeUnits:number};
 inspectSaveFile(text:string):{readonly ok:true;readonly kind:"portable";readonly summary:SaveUISummary}|{readonly ok:true;readonly kind:"raw";readonly slots:readonly SaveUIRawSlot[]}|SaveUIFailure;
 prepareRawBackup(text:string,key:'v1'|'v2'):{readonly ok:true;readonly text:string;readonly summary:SaveUISummary}|SaveUIFailure;
}
interface SaveUISimulationPort {
 readonly state:{readonly day:number};
 readonly persistence:'empty'|'saved'|'protected'|'conflict'|'unavailable';
 exportSave():string;
 exportRawBackup():{readonly ok:true;readonly text:string;readonly tooLargeToInspect:boolean}|SaveUIFailure;
 captureImportGuard():{readonly ok:true;readonly guard:SaveUIGuard}|SaveUIFailure;
 checkImportGuard(guard:SaveUIGuard):{readonly ok:true}|SaveUIFailure;
 importSave(text:string,options:{replaceProtected:boolean;guard:SaveUIGuard}):SaveUIImportResult;
}
interface SaveUIContext {
 document:Document;ui:SchoolUIAPI;host:HTMLElement;sim:SaveUISimulationPort;codec:SaveUICodecPort;
 isActive():boolean;confirm(message:string):boolean;download(text:string,filename:string):void;
 onImported(result:Extract<SaveUIImportResult,{ok:true}>,message:string):void;
 updateSaveStatus():void;initialStatus?:string;
}
interface SaveUIController {invalidate(clearStatus?:boolean):void}
interface SchoolSaveUIAPI {mount(context:SaveUIContext):SaveUIController}
interface Window { SchoolSaveUI:SchoolSaveUIAPI }
declare var SchoolSaveUI:SchoolSaveUIAPI;
