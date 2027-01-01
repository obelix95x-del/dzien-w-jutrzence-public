/* Fictional prerecorded New Year announcement and group cheer. Local assets only. */
(function(root){'use strict';
const tracks=Object.freeze({speech:{file:'speech.mp3',duration:59.8},cheer:{file:'cheer.mp3',duration:10.99}});
const clamp=v=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
function create({audioFactory=()=>new root.Audio()}={}){
 let audio=null,playing=false,kind=null,token=0,muted=false,volume=.65,hidden=false;
 function source(file){const embedded=root.SchoolNewYearAudioData?.[file]||root.SchoolNewYearAudioData?.['party/'+file];return typeof embedded==='string'&&/^data:audio\/mpeg;base64,[a-zA-Z0-9+/=]+$/.test(embedded)?embedded:'party/'+file+(file==='cheer.mp3'?'?v=43':'');}
 function stop(){token++;const a=audio;audio=null;playing=false;kind=null;if(a){try{a.pause();a.onended=a.onerror=a.onloadedmetadata=null;a.removeAttribute?.('src');a.load?.();}catch{}}}
 function start(next,{offsetSec=0,allowed=false,level=volume}={}){
  stop();const track=tracks[next],offset=Math.max(0,Number(offsetSec)||0);if(!track||!allowed||hidden||offset>=track.duration)return false;
  try{const a=audioFactory();audio=a;kind=next;const id=++token;playing=true;volume=clamp(level);a.preload='auto';a.volume=muted?0:volume;a.src=source(track.file);try{a.currentTime=offset;}catch{}
   const finish=()=>{if(token===id)stop();};a.onended=finish;a.onerror=finish;a.onloadedmetadata=()=>{if(token===id&&offset>0&&Number(a.currentTime)<offset-.5)try{a.currentTime=offset;}catch{}};
   const result=a.play();if(result&&typeof result.catch==='function')result.catch(finish);return true;
  }catch{stop();return false;}
 }
 function update({muted:m=false,volume:v=.65,hidden:h=false}={}){muted=!!m;volume=clamp(v);hidden=!!h;if(hidden&&audio)stop();else if(audio)try{const level=muted?0:volume;if(audio.volume!==level)audio.volume=level;}catch{}}
 return Object.freeze({start,stop,update,status:()=>({playing,kind})});
}
root.SchoolNewYearAnnouncements=Object.freeze({create,tracks});if(typeof module!=='undefined'&&module.exports)module.exports=root.SchoolNewYearAnnouncements;
})(typeof window==='undefined'?globalThis:window);
