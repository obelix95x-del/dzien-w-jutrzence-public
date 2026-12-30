/* Local save UI: preview and explicit recovery of authored game-format data.
 * Nothing here reads Web Storage, mutates simulation directly except guarded
 * import, or interprets a protected string as a playable save. */
/** @param {{SchoolSaveUI:SchoolSaveUIAPI}} global */
(function(global){
"use strict";
/** @param {SaveUIContext} context @returns {SaveUIController} */
function mount({document,ui,host,sim,codec,isActive,confirm,download,onImported,updateSaveStatus,initialStatus=""}){
 const {button}=ui.dom(document),limits=codec.limits;
 let generation=0;
 /** @template {keyof HTMLElementTagNameMap} K
  * @param {K} tag @param {string|null} [text] @param {string|null} [cls] @param {HTMLElement|null} [parent]
  * @returns {HTMLElementTagNameMap[K]} */
 function make(tag,text,cls,parent){const node=document.createElement(tag);if(text!=null)node.textContent=text;if(cls)node.className=cls;if(parent)parent.append(node);return node;}
 const note=make("p",null,"inline-note save-recovery-note",host);
 const protectedAtMount=sim.persistence==="protected",volatileAtMount=protectedAtMount||sim.persistence==="conflict"||sim.persistence==="unavailable";
 note.textContent=protectedAtMount?"Gra może działać bez zapisu. Kopia tej sesji zawiera tylko aktualny postęp w pamięci. Osobno możesz zachować oryginalny, chroniony zapis. Nie wszystkie wersje da się wczytać w tej grze.":volatileAtMount?"Kopia tej sesji zawiera tylko aktualny postęp w pamięci. Zapis trwały nie jest potwierdzony.":"Kopie zawierają wyłącznie postęp w fikcyjnej grze. Pliki nie są wysyłane do żadnej usługi.";
 const controls=make("div",null,"action-row save-recovery-controls",host);
 const status=make("p",initialStatus,"inline-note save-recovery-status",host);status.id="save-recovery-status";status.setAttribute("role","status");status.hidden=!initialStatus;
 const preview=make("section",null,"panel save-recovery-preview",host);preview.id="save-review";preview.hidden=true;preview.setAttribute("aria-labelledby","save-review-heading");
 const file=make("input",null,null,host);file.type="file";file.accept=".json,application/json";file.hidden=true;file.id="save-file-input";
 const live=()=>host.isConnected&&file.isConnected&&isActive();
 /** @param {string} text */
 function feedback(text){status.textContent=text;status.hidden=!text;}
 function invalidate(clearStatus=true){generation++;preview.replaceChildren();preview.hidden=true;if(clearStatus)feedback("");}
 /** @param {string} [reason] */
 function explanation(reason){
  if(reason==="conflict")return "Zapis zmienił się w innej karcie. Nie zastąpiono go. Pobierz kopię tej sesji, a następnie odśwież grę.";
  if(reason==="stale-selection")return "Postęp lub stan zapisu zmienił się od wyboru pliku. Wybierz kopię ponownie.";
  if(reason==="unavailable")return "Nie można teraz bezpiecznie odczytać zapisu w tej przeglądarce. Nie zastąpiono chronionych danych.";
  if(reason==="not-protected"||reason==="empty")return "Nie ma już chronionego wpisu do pobrania. Możesz zachować kopię tej sesji.";
  return "Ten plik nie jest poprawną, zgodną kopią zapisu gry. Nie zmieniono postępu.";
 }
 /** @param {string} [reason] */
 function rejected(reason){invalidate(false);updateSaveStatus();feedback(explanation(reason));}
 /** @param {string} text @param {()=>void} fn @param {string} classes @param {Element} parent */
 function action(text,fn,classes,parent){
  /** @type {HTMLButtonElement} */
  let node;
  node=button(text,()=>{if(live()&&node.isConnected&&!node.disabled)fn();},classes,parent);return node;
 }
 action(volatileAtMount?"Pobierz zapis tej sesji":"Pobierz kopię zapisu",()=>{
  try{download(sim.exportSave(),"Jutrzenka-zapis-dzien-"+sim.state.day+".json");feedback(protectedAtMount?"Przygotowano kopię tej sesji, nie oryginał chronionego zapisu.":"Kopia aktualnego postępu tej sesji przygotowana.");}catch{feedback("Nie udało się przygotować kopii.");}
 },"secondary",controls);
 if(protectedAtMount)action("Pobierz zapis chroniony (surowy)",()=>{
  try{const result=sim.exportRawBackup();if(!result.ok){feedback(explanation(result.reason));return;}
   download(result.text,"Jutrzenka-zapis-chroniony-oryginal.json");
   feedback(result.tooLargeToInspect?"Przygotowano pełną kopię archiwalną. Jest za duża do sprawdzenia w tej wersji gry.":"Przygotowano nieprzetworzoną kopię zachowanych zapisów. Oryginał w przeglądarce pozostaje nietknięty.");
  }catch{feedback("Nie udało się przygotować kopii chronionego zapisu.");}
 },"secondary",controls);
 action("Wczytaj kopię zapisu",()=>{invalidate();file.click();},"secondary",controls);
 /** @param {SaveUIImportRequest} request */
 function current(request){
  if(!live()||request.generation!==generation)return false;
  if(sim.persistence==="conflict"){rejected("conflict");return false;}
  const check=sim.checkImportGuard(request.guard);
  if(!check.ok){rejected(check.reason);return false;}
  return true;
 }
 /** @param {SaveUISummary} summary */
 function summaryText(summary){
  const phase=summary.phase==="done"?"Dzień zakończony":summary.phase==="break"?"Przerwa po lekcji "+(summary.period+1):"Lekcja "+(summary.period+1)+" / 5";
  return "Dzień "+summary.day+" · "+phase+" · "+summary.xp+" XP · Oceny: "+summary.gradeCount;
 }
 /** @param {string} title @param {string} description */
 function beginPreview(title,description){
  preview.replaceChildren();const heading=make("h4",title,null,preview);heading.id="save-review-heading";heading.tabIndex=-1;
  make("p",description,"inline-note",preview);preview.hidden=false;heading.focus({preventScroll:true});heading.scrollIntoView({block:"nearest"});
 }
 function cancelAction(){action("Anuluj wczytywanie",()=>{invalidate(false);feedback("Anulowano. Nie zmieniono postępu ani zapisów.");},"secondary",preview);}
 /** @param {SaveUIImportRequest} request @param {string} text */
 function confirmImport(request,text){
  if(!current(request))return;
  const wording=request.protected?"Wczytać wybraną zgodną kopię jako aktywny zapis? Zastąpi ona obecny postęp i może nadpisać chroniony wpis v2. Zachowany wpis v1 nie zostanie usunięty. Warto najpierw pobrać oryginał.":"Wczytać wybraną kopię i zastąpić obecny postęp w grze?";
  if(!confirm(wording)){invalidate(false);feedback("Anulowano. Nie zmieniono postępu ani zapisów.");return;}
  if(!current(request))return;
  const result=sim.importSave(text,{replaceProtected:request.protected,guard:request.guard});
  if(!result?.ok){rejected(result?.reason);return;}
  invalidate(false);
  const message=result.persisted===true?"Zaimportowano zapis gry.":request.protected?"Wybrana kopia jest w tej sesji. Zapis trwały niepotwierdzony (mógł zostać wykonany). Pobierz kopię sesji, a następnie odśwież grę.":"Wczytano kopię do tej sesji. Zapis trwały nie jest potwierdzony. Pobierz kopię sesji przed odświeżeniem.";
  onImported(result,message);
 }
 /** @param {SaveUIImportRequest} request @param {string} data @param {{ok:true,summary:SaveUISummary}} inspected */
 function showPortable(request,data,inspected){
  if(!current(request))return;
  beginPreview("Podgląd zgodnej kopii","Jeszcze niczego nie wczytano. Sprawdź podsumowanie przed zastąpieniem obecnego postępu.");
  make("p",summaryText(inspected.summary),"save-preview-summary",preview);
  action("Wczytaj i zastąp postęp",()=>confirmImport(request,data),"primary",preview);cancelAction();
 }
 /** @param {SaveUIImportRequest} request @param {string} data @param {{ok:true,slots:readonly SaveUIRawSlot[]}} inspected */
 function showRaw(request,data,inspected){
  if(!current(request))return;
  beginPreview("Podgląd oryginalnych zapisów","Tylko zgodną kopię można przywrócić. Nieczytelne lub przyszłe wersje pozostają materiałem archiwalnym. Niczego jeszcze nie zastąpiono.");
  const slots=make("ul",null,"save-slot-list",preview);
  for(const slot of inspected.slots){
   const row=make("li",null,null,slots);make("strong",slot.key==="v2"?"Zapis v2 – bieżący klucz":"Zapis v1 – starszy klucz",null,row);
   make("p",slot.status==="readable"?summaryText(slot.summary):slot.status==="portable-too-large"?"Kopia czytelna, ale za duża do wczytania w tej grze.":slot.status==="slot-too-large"?"Zapis za duży do sprawdzenia – zachowaj kopię archiwalną.":"Nieczytelny lub nowszy zapis – tylko do zachowania.","inline-note",row);
   if(slot.status==="readable")action("Przywróć zapis "+slot.key,()=>{
    if(!current(request))return;
    const prepared=codec.prepareRawBackup(data,slot.key);
    if(!prepared.ok){rejected(prepared.reason);return;}
    confirmImport(request,prepared.text);
   },"primary",row);
  }
  cancelAction();
 }
 file.addEventListener("change",async()=>{
  const chosen=file.files?.[0];file.value="";
  if(!live())return;
  invalidate();if(!chosen)return;
  if(chosen.size>limits.rawBackupBytes){feedback("Plik przekracza limit podglądu. Zachowaj go jako kopię archiwalną.");return;}
  if(sim.persistence==="conflict"){rejected("conflict");return;}
  const captured=sim.captureImportGuard();if(!captured.ok){rejected(captured.reason);return;}
  const request={generation,protected:sim.persistence==="protected",guard:captured.guard};
  feedback("Sprawdzam kopię lokalnie…");
  beginPreview("Sprawdzanie kopii","Możesz anulować lub wybrać inny plik. Niczego jeszcze nie zastąpiono.");cancelAction();
  try{
   const data=await chosen.text();if(!current(request))return;
   if(data.length>limits.rawBackupCodeUnits){rejected("invalid-file");return;}
   // The pure codec dispatches once by validated format. A raw envelope is
   // never passed to importSave; only an explicitly chosen canonical slot is.
   const inspected=codec.inspectSaveFile(data);
   if(!inspected.ok){rejected(inspected.reason);return;}
   if(inspected.kind==="raw"){feedback("");showRaw(request,data,inspected);return;}
   if(chosen.size>limits.portableBytes||data.length>limits.portableCodeUnits){rejected("invalid-file");return;}
   feedback("");showPortable(request,data,inspected);
  }catch{if(live()&&request.generation===generation){invalidate(false);feedback("Nie udało się odczytać pliku. Nie zmieniono postępu.");}}
 });
 return Object.freeze({invalidate});
}
global.SchoolSaveUI=Object.freeze({mount});
})(/** @type {{SchoolSaveUI:SchoolSaveUIAPI}} */ (/** @type {unknown} */ (typeof window==="object"?window:globalThis)));
