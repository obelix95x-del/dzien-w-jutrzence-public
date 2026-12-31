/* Decode/migrate the existing portable v1/v2 journal. No storage or UI. */
(function(root){
  'use strict';
  const common=typeof module==='object'&&!!module.exports;
  const D=common?require('./sim-domain.js'):root.SchoolSimDomain;
  const {VERSION,HOMEWORK_XP,labels,cycle,breakKinds,activities,mapFields,own,knownSubject,integer,validId,validNPC,ownDay,
    fresh,slot,homeworkId,buildEntry,reviewKey,evidence,sameEvidence,immutableState}=D;
  function homeworkEntry(h,key,n){
    if(!h||typeof h!=='object'||Array.isArray(h)||h.id!==key||!integer(h.day,1,n.day,0)||integer(h.period,0,4,-1)<0||
      key!==homeworkId(h.day,h.period)||!validId(h.lessonId)||h.subject!==cycle[(h.day-1)%5][h.period]||
      !own(n.attendance,h.day+'|'+h.period)||!own(n.completed,slot(h.day,h.subject,h.lessonId))||typeof h.done!=='boolean')return null;
    const out={id:key,subject:h.subject,lessonId:h.lessonId,day:h.day,period:h.period,done:h.done};
    if(h.done){
      const total=integer(h.total,1,10000,0),correct=integer(h.correct,0,total,-1),completedDay=integer(h.completedDay,h.day,n.day,0);
      if(!total||correct<0||!completedDay)return null;
      Object.assign(out,{correct,total,completedDay});
    }
    return out;
  }
  function latestEvidence(n){
    for(const g of n.grades){
      const k=reviewKey(g.subject,g.lessonId),old=n.reviewEvidence[k];
      if(!old||g.day>=old.day)n.reviewEvidence[k]=evidence(g.subject,g.lessonId,'lesson',g.day,g.correct,g.total);
    }
    // A pre-R4 save has no order within a day. Prefer a newer dated attempt.
    // A homework assigned and done on the same day follows that day's lesson.
    for(const h of Object.values(n.homework).filter(h=>h.done).sort((a,b)=>a.completedDay-b.completedDay||a.day-b.day||a.period-b.period)){
      const k=reviewKey(h.subject,h.lessonId),old=n.reviewEvidence[k];
      if(!old||h.completedDay>old.day||(h.completedDay===old.day&&(old.source==='homework'||h.day===old.day))){
        n.reviewEvidence[k]=evidence(h.subject,h.lessonId,'homework',h.completedDay,h.correct,h.total);
      }
    }
  }
  // Validate imported evidence in O(records + topics). A full scan per topic
  // used to make even legitimate long-running journals expensive to open.
  function evidenceIndex(n){
    const lessons=new Set(),homework=new Set(),firstDay=new Map();
    for(const g of n.grades){
      lessons.add(JSON.stringify([g.subject,g.lessonId,g.day,g.correct,g.total]));
      const topic=reviewKey(g.subject,g.lessonId);
      firstDay.set(topic,Math.min(firstDay.get(topic)??Infinity,g.day));
    }
    for(const h of Object.values(n.homework))if(h.done){
      homework.add(JSON.stringify([h.subject,h.lessonId,h.completedDay,h.correct,h.total]));
    }
    return {lessons,homework,firstDay};
  }
  function cleanEvidence(h,key,n,index){
    if(!h||typeof h!=='object'||Array.isArray(h)||!knownSubject(h.subject)||!validId(h.lessonId)||key!==reviewKey(h.subject,h.lessonId)||
      !integer(h.day,1,n.day,0)||!['lesson','homework','practice'].includes(h.source))return null;
    const total=integer(h.total,1,10000,0),correct=integer(h.correct,0,total,-1);
    if(!total||correct<0)return null;
    const candidate=n.reviewEvidence[key];
    if(!candidate||candidate.day>h.day)return null;
    if(h.source==='practice'){
      if(!(index.firstDay.get(key)<=h.day))return null;
    }else{
      const history=h.source==='lesson'?index.lessons:index.homework;
      if(!history.has(JSON.stringify([h.subject,h.lessonId,h.day,correct,total])))return null;
    }
    return evidence(h.subject,h.lessonId,h.source,h.day,correct,total);
  }
  function clean(raw){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
    const r=raw.state&&typeof raw.state==='object'?raw.state:raw;
    if((raw.version!==undefined&&![1,VERSION].includes(raw.version))||(r.version!==undefined&&![1,VERSION].includes(r.version)))return null;
    if(!Number.isSafeInteger(r.day)||r.day<1||r.day>1000000)return null;
    const n=fresh();n.day=r.day;
    n.period=integer(r.period,0,4,0); n.phase=['lesson','break','done'].includes(r.phase)?r.phase:'lesson';
    if(n.period===4&&n.phase==='break')n.phase='done';
    if(n.phase==='done')n.period=4;
    n.mode=r.mode==='free'?'free':'school';
    const gradedSubject=new Set();
    for(const g of (Array.isArray(r.grades)?r.grades:[])){
      if(!g||!integer(g.day,1,n.day,0))continue;
      const period=g.period===undefined?0:integer(g.period,0,4,-1);
      // A voluntary or planned grade may precede the current lesson, but
      // the same fictional day never moves backward. Keep sparse legacy
      // defaults (missing period→0); contradictory evidence is rejected by
      // preservesEvidence rather than relabelled or silently overwritten.
      if(period<0||g.day===n.day&&period>n.period)continue;
      const e=buildEntry(g,g.day,period);if(!e)continue;
      const k=slot(e.day,e.subject,e.lessonId);if(own(n.completed,k))continue;
      n.grades.push(e);n.completed[k]=true;n.xp+=e.xpEarned;gradedSubject.add(e.day+'|'+e.subject);
    }
    if(r.activities&&typeof r.activities==='object')for (const k of Object.keys(r.activities)){
      const [d,a,...extra]=k.split('|');
      if(!extra.length&&String(Number(d))===d&&integer(Number(d),1,n.day,0)&&own(activities,a)&&r.activities[k]===true){n.activities[k]=true;n.xp+=2;}
    }
    // Optional evidence was introduced in round 2. Old grades and activity XP are
    // retained; attendance/break timing cannot be retroactively inferred from old saves.
    for(const k of Object.keys(r.attendance||{})){
      const [d,p,...extra]=k.split('|');
      const occurred=Number(d)<n.day||Number(d)===n.day&&Number(p)<=n.period;
      if(!extra.length&&ownDay(d,n.day)&&/^[0-4]$/.test(p)&&occurred&&r.attendance[k]===true&&gradedSubject.has(d+'|'+cycle[(Number(d)-1)%5][Number(p)]))n.attendance[k]=true;
    }
    for(const k of Object.keys(r.breakActivities||{})){
      const [d,a,...extra]=k.split('|');
      if(!extra.length&&ownDay(d,n.day)&&breakKinds.includes(a)&&r.breakActivities[k]===true&&own(n.activities,k))n.breakActivities[k]=true;
    }
    // Specific break slots were introduced later than the daily break goal.
    // Keep actual saved evidence only, without guessing which earlier break was used.
    for(const k of Object.keys(r.breakVisits||{})){
      const [d,p,...extra]=k.split('|'),a=r.breakVisits[k];
      const occurred=Number(d)<n.day||Number(d)===n.day&&(Number(p)<n.period||Number(p)===n.period&&n.phase==='break');
      if(!extra.length&&ownDay(d,n.day)&&/^[0-3]$/.test(p)&&occurred&&breakKinds.includes(a)&&own(n.breakActivities,d+'|'+a))n.breakVisits[k]=a;
    }
    const seenNPC=new Map();
    for(const k of Object.keys(r.npcVisits||{})){
      const [d,id,...extra]=k.split('|');
      if(!extra.length&&ownDay(d,n.day)&&validNPC(id)&&r.npcVisits[k]===true&&own(n.activities,d+'|npc')&&(seenNPC.get(d)||0)<64){n.npcVisits[k]=true;seenNPC.set(d,(seenNPC.get(d)||0)+1);}
    }
    // Older v1 and v2 saves lack homework entries. Don't invent historical
    // assignments where the exact topic of an attended period was not recorded.
    for(const k of Object.keys(r.homework||{})){
      const h=homeworkEntry(r.homework[k],k,n);
      if(h){n.homework[k]=h;if(h.done)n.xp+=HOMEWORK_XP;}
    }
    latestEvidence(n);
    const evidenceKeys=Object.keys(r.reviewEvidence||{}), index=evidenceKeys.length?evidenceIndex(n):null;
    for(const k of evidenceKeys){
      const e=cleanEvidence(r.reviewEvidence[k],k,n,index);
      if(e)n.reviewEvidence[k]=e;
    }
    return n;
  }
  /* Portable journal codec. Legacy snapshots may omit evidence introduced
   * after v1; decode reconstructs only evidenced history and recalculates
   * derived XP, marks and completed keys. Invalid authoritative records must
   * not silently become durable defaults during an ordinary local save.
   */
  const isRecord=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
  function envelope(raw,requiresVersion){
    if(!isRecord(raw))return {ok:false,reason:'invalid-state'};
    const nested=own(raw,'state');if(nested&&!isRecord(raw.state))return {ok:false,reason:'invalid-state'};
    const r=nested?raw.state:raw;
    // The raw archive namespace is not a playable journal, even if an
    // ambiguous/malformed wrapper also contains otherwise valid v1/v2
    // fields. Apply the same boundary to local recovery, legacy portable
    // inspection and direct import, not only the file-picker dispatcher.
    if(raw.format===RAW_BACKUP_FORMAT||r.format===RAW_BACKUP_FORMAT)return {ok:false,reason:'invalid-raw-backup'};
    const versions=[raw.version,r.version].filter(v=>v!==undefined);
    if((requiresVersion&&!versions.length)||versions.some(v=>![1,VERSION].includes(v))||versions.some(v=>v!==versions[0])){
      return {ok:false,reason:'unsupported-version'};
    }
    return {ok:true,r,version:versions[0]};
  }
  function validTimeline(r,strict,version){
    if(!integer(r.day,1,1000000,0))return false;
    for(const [field,valid] of [
      ['period',integer(r.period,0,4,-1)>=0],
      ['phase',['lesson','break','done'].includes(r.phase)],
      ['mode',['school','free'].includes(r.mode)]
    ])if((strict||own(r,field))&&!valid)return false;
    // Early v1 snapshots could rely on the historical normalization of
    // "break" at the end of day. Do not lose that legacy journal. Explicit
    // portable imports continue to require a consistent day/period.
    if(strict||version===VERSION){
      if(r.phase==='break'&&r.period===4)return false;
      if(r.phase==='done'&&own(r,'period')&&r.period!==4)return false;
    }
    return true;
  }
  function validProgressShape(r,strict){
    if((strict||own(r,'grades'))&&!Array.isArray(r.grades))return false;
    // Completed and XP are derived; malformed cached values don't affect
    // local reconstruction. A portable import keeps its original contract.
    return mapFields.filter(field=>strict||field!=='completed').every(field=>!own(r,field)||isRecord(r[field]));
  }
  function preservesEvidence(r,n,strict){
    if(Array.isArray(r.grades)&&r.grades.length!==n.grades.length)return false;
    for(const field of mapFields.slice(1)){
      if(!own(r,field))continue;
      if(strict&&Object.keys(n[field]).length!==Object.keys(r[field]).length)return false;
      for(const key of Object.keys(r[field])){
        if(!own(n[field],key)||(field==='reviewEvidence'&&!sameEvidence(r[field][key],n[field][key])))return false;
      }
    }
    return true;
  }
  function readLocal(text){
    if(typeof text!=='string')return null;
    let raw;try{raw=JSON.parse(text);}catch(_){return null;}
    const decoded=envelope(raw,false);
    if(!decoded.ok||!validTimeline(decoded.r,decoded.version===VERSION,decoded.version)||!validProgressShape(decoded.r,false))return null;
    // Keep sparse legacy saves, but do not promote a truncated version-2
    // header in place of its actual journal or prior checkpoint.
    if(decoded.version===VERSION&&!Array.isArray(decoded.r.grades))return null;
    const n=clean(raw);
    return n&&preservesEvidence(decoded.r,n,false)?n:null;
  }
  function decodeImport(json){
    const fail=reason=>({ok:false,reason});
    if(typeof json!=='string'||!json.length||json.length>MAX_PORTABLE_CHARS)return fail('invalid-file');
    let raw;try{raw=JSON.parse(json);}catch(_){return fail('invalid-json');}
    return decodeParsedImport(raw);
  }
  function decodeParsedImport(raw){
    const fail=reason=>({ok:false,reason});
    const decoded=envelope(raw,true);if(!decoded.ok)return decoded;
    const {r,version}=decoded;
    if(!validTimeline(r,true,version)||integer(r.xp,0,Number.MAX_SAFE_INTEGER,-1)<0||!validProgressShape(r,true))return fail('invalid-state');
    let n;try{n=clean(raw);}catch(_){return fail('invalid-state');}
    if(!n||!preservesEvidence(r,n,true))return fail('invalid-progress');
    return {ok:true,state:immutableState(n)};
  }
  const MAX_PORTABLE_CHARS=10000000,RAW_BACKUP_FORMAT='jutrzenka-raw-backup-v1',MAX_RAW_BACKUP=32*1024*1024;
  const limits=Object.freeze({portableCodeUnits:MAX_PORTABLE_CHARS,portableBytes:3*MAX_PORTABLE_CHARS+3,rawBackupCodeUnits:MAX_RAW_BACKUP,rawBackupBytes:MAX_RAW_BACKUP,rawSlotCodeUnits:MAX_PORTABLE_CHARS});
  // Registered Web Storage localStorage endpoint has a 5 MiB quota in the
  // Storage Standard; accounting and actual access can vary. Budget up to
  // six ASCII escape characters per stored UTF-16 code unit, not one byte
  // per char. A 32 MiB/32 Mi-code-unit inspection cap covers a conservative
  // 5 Mi-code-unit aggregate snapshot plus metadata, without guaranteeing
  // that browsers/custom quotas can never exceed it.
  function exceedsRawLimit(text){
    if(text.length>limits.rawBackupCodeUnits||text.length>limits.rawBackupBytes)return true;
    if(text.length<=Math.floor(limits.rawBackupBytes/3))return false;
    // UTF-8 upper bound is 3 bytes per JS code unit; count only large files
    // near the byte cap. No second encoded buffer allocation.
    let bytes=0;
    for(const ch of text){
      const cp=ch.codePointAt(0);bytes+=cp<0x80?1:cp<0x800?2:cp<0x10000?3:4;
      if(bytes>limits.rawBackupBytes)return true;
    }
    return false;
  }
  // Raw Web Storage is a JS string, not a byte file. Wrapping it as a JSON
  // string preserves the exact code units (even malformed Unicode). This is
  // not a normal portable journal or a migration format.
  function encodeRawBackup(snapshot){
    const slots=[];
    for(const [key,raw] of [['v2',snapshot.current],['v1',snapshot.legacy]]){
      if(raw===null)continue;
      if(typeof raw!=='string')return {ok:false,reason:'invalid-raw'};
      slots.push({key,raw});
    }
    if(!slots.length)return {ok:false,reason:'empty'};
    const text=JSON.stringify({format:RAW_BACKUP_FORMAT,slots},null,2);
    // Saving a local raw copy is always available when the snapshot could
    // be read; oversized copies may need archival rather than game import.
    return {ok:true,text,slots:slots.map(slot=>slot.key),tooLargeToInspect:exceedsRawLimit(text)};
  }
  function parseRawBackup(text){
    const fail=reason=>({ok:false,reason});
    if(typeof text!=='string'||!text.length||exceedsRawLimit(text))return fail('invalid-file');
    let wrapper;try{wrapper=JSON.parse(text);}catch(_){return fail('invalid-json');}
    return parsedRawBackup(wrapper);
  }
  function parsedRawBackup(wrapper){
    const fail=reason=>({ok:false,reason});
    if(!isRecord(wrapper)||wrapper.format!==RAW_BACKUP_FORMAT||Object.keys(wrapper).length!==2||
      !Array.isArray(wrapper.slots)||wrapper.slots.length<1||wrapper.slots.length>2)return fail('invalid-raw-backup');
    const seen=new Set();
    for(const slot of wrapper.slots){
      if(!isRecord(slot)||Object.keys(slot).length!==2||!['v2','v1'].includes(slot.key)||seen.has(slot.key)||typeof slot.raw!=='string')return fail('invalid-raw-backup');
      seen.add(slot.key);
    }
    return {ok:true,slots:wrapper.slots};
  }
  function summarize(n){return {day:n.day,period:n.period,phase:n.phase,gradeCount:n.grades.length,xp:n.xp};}
  function recoverSlot(slot){
    // A wrapper may include two large escaped strings. Never run an inner
    // JSON parser over an unbounded archived string: keep oversized slots
    // intact, show an archive-only status, and allow the other slot to be
    // inspected independently. This is not a new local-startup limit.
    if(slot.raw.length>limits.rawSlotCodeUnits)return {ok:false,reason:'slot-too-large'};
    let n;try{n=readLocal(slot.raw);}catch(_){return {ok:false,reason:'protected'};}
    if(!n)return {ok:false,reason:'protected'};
    const text=JSON.stringify(n,null,2);
    if(text.length>MAX_PORTABLE_CHARS)return {ok:false,reason:'portable-too-large',summary:summarize(n)};
    // Use the ordinary portable codec as the last gate. A recovery preview
    // cannot widen the set of journals that an explicit import may restore.
    if(!decodeImport(text).ok)return {ok:false,reason:'protected'};
    return {ok:true,text,summary:summarize(n)};
  }
  function inspectRawBackup(text){
    return inspectRawParsed(parseRawBackup(text));
  }
  function inspectRawParsed(parsed){
    if(!parsed.ok)return parsed;
    return {ok:true,slots:parsed.slots.map(slot=>{
      const result=recoverSlot(slot);
      return result.ok?{key:slot.key,status:'readable',summary:result.summary}:{key:slot.key,status:result.reason,...(result.summary?{summary:result.summary}:{})};
    })};
  }
  function inspectPortableSave(text){
    const decoded=decodeImport(text);
    return decoded.ok?{ok:true,summary:summarize(decoded.state)}:decoded;
  }
  // The file picker need not parse every ordinary journal once as a raw
  // wrapper and then once as a portable save. Classify the parsed object
  // once, keeping the exact format's validation and character limits.
  // An explicit raw marker is never a playable journal, even if malformed.
  function inspectSaveFile(text){
    if(typeof text!=='string'||!text.length||exceedsRawLimit(text))return {ok:false,reason:'invalid-file'};
    let raw;try{raw=JSON.parse(text);}catch(_){return {ok:false,reason:'invalid-json'};}
    if(isRecord(raw)&&raw.format===RAW_BACKUP_FORMAT){
      const result=inspectRawParsed(parsedRawBackup(raw));
      return result.ok?{...result,kind:'raw'}:result;
    }
    if(text.length>MAX_PORTABLE_CHARS)return {ok:false,reason:'invalid-file'};
    const decoded=decodeParsedImport(raw);
    return decoded.ok?{ok:true,kind:'portable',summary:summarize(decoded.state)}:decoded;
  }
  function prepareRawBackup(text,key){
    const parsed=parseRawBackup(text);if(!parsed.ok)return parsed;
    const slot=parsed.slots.find(s=>s.key===key);if(!slot)return {ok:false,reason:'unknown-slot'};
    return recoverSlot(slot);
  }
  const api=Object.freeze({limits,readLocal,decodeImport,encodeRawBackup,inspectRawBackup,prepareRawBackup,inspectPortableSave,inspectSaveFile,compact:state=>JSON.stringify(state),pretty:state=>JSON.stringify(state,null,2)});
  if(common)module.exports=api;else root.SchoolSimCodec=api;
})(typeof window!=='undefined'?window:globalThis);
