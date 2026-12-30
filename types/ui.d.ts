type UIAtlasCategory = "learn" | "people" | "practice" | "break" | "campus";
interface UIAtlasRow { search?: unknown; floor?: string|number; category?: string|null }
interface UIAtlasFilter {text?: unknown; floor?: string|number|null; category?: string|null}
interface UIDom {
 $: (id:string)=>HTMLElement|null;
 required: (id:string)=>HTMLElement;
 button:(text:string, handler:(event:MouseEvent)=>void, classes?:string,parent?:Element|null)=>HTMLButtonElement;
 focusStage:(host:HTMLElement)=>void;
}
interface UIPosition {x:number;z:number}
interface UICamera extends UIPosition {yaw:number}
interface UIRouteTarget {id:string;label:string;kind?:string}
interface UIRouteLeg {next?:UIPosition;distance?:number;needsStairs?:boolean;via?:UIRouteTarget;walkingStairs?:boolean;stairStage?:"approach"|"crossing"|"landing";targetFloor?:number;nextFloor?:number}
interface UIRouteContext {
 mode:string;phase:string;explicit?:boolean;target?:UIRouteTarget|null;nearId?:string|null;
 route?:UIRouteLeg|null;camera:UICamera;breakTitle?:string;breakMinutes?:number;physicalStairs?:boolean;
}
interface UIRouteView {
 kicker:string;title:string;detail:string;angle:number|null;kind:"idle"|"near"|"route"|"stairs"|"unknown";
}
interface SchoolUIAPI {
 safe(value:unknown):string;
 normalize(value:unknown):string;
 formatGrade(value:unknown):string;
 atlasCategory(kind:string):UIAtlasCategory|null;
 matchesRoom(row:UIAtlasRow,filter?:UIAtlasFilter):boolean;
 routeView(context:UIRouteContext):UIRouteView;
 dom(document:Document):UIDom;
}
type UIScreen="home"|"play"|"menu"|"lesson";
type UIModal="menu"|"lesson";
type UIShellWindow=Pick<Window,"matchMedia"|"requestAnimationFrame"|"navigator">;
interface UIScreenController {
 change(action:string):void;
 sync():void;
 focusDialog():void;
 focusWorld(restoreOpener?:boolean):void;
 trapTab(event:KeyboardEvent):void;
 readonly view:UIScreen;
 readonly running:boolean;
 readonly modal:UIModal|null;
}
interface UIFramePort {
 request(callback:FrameRequestCallback):number;
 cancel(id:number):void;
 allowed():boolean;
 onFrame(time:number):void;
}
interface UIFramePump {schedule():void;stop():void;readonly pending:boolean}
interface UIKeyLike {
 code:string;target?:unknown;repeat?:boolean;ctrlKey?:boolean;altKey?:boolean;metaKey?:boolean;isComposing?:boolean;defaultPrevented?:boolean;
}
type UIRenderOutcome="drawn"|"deferred"|"unavailable";
interface UISceneGate {
 invalidate(restored?:boolean):void;
 accept(outcome:UIRenderOutcome):void;
 needsFrame(active:boolean):boolean;
 readonly dirty:boolean;
 readonly blocked:boolean;
}
interface SchoolShellAPI {
 transition(view:string,action:string):UIScreen;
 createScreen(context:{document:Document;window:UIShellWindow}):UIScreenController;
 createFramePump(port:UIFramePort):UIFramePump;
 createSceneGate():UISceneGate;
 isAtlasShortcut(event:UIKeyLike,view:string):boolean;
}
interface Window { SchoolUI:SchoolUIAPI;SchoolShell:SchoolShellAPI }
declare var SchoolUI:SchoolUIAPI;
declare var SchoolShell:SchoolShellAPI;
