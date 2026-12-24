'use strict';
// Runs display-watch.ps1 beside the server on the Play Box PC and hands its messages on.
// Any failure only turns the watch off; it must never affect a game.
const path=require('node:path');
const events=new Set(['ready','displays','lost','restored','graphics','graphics-history','graphics-unavailable']);
const whole=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max?v:null;
function parseLine(line){
 let x;try{x=JSON.parse(line);}catch{return null;}
 if(!x||!events.has(x.event))return null;
 const row={event:x.event};
 if(x.count!==undefined)row.count=whole(x.count,64);
 if(x.event==='ready')row.notifications=x.notifications===true;
 if(x.event==='lost')row.how=['screen-missing','disconnected'].includes(x.how)?x.how:null;
 if(x.event==='displays')row.displays=(Array.isArray(x.displays)?x.displays:[]).slice(0,16).map(d=>({model:/^[A-Za-z0-9]{1,12}$/.test(d?.model)?d.model:null,width:whole(d?.width,32768),height:whole(d?.height,32768),hz:whole(d?.hz,1000)}));
 if(x.event==='graphics'||x.event==='graphics-history'){row.provider=/^[A-Za-z0-9]{1,24}$/.test(x.provider)?x.provider:null;row.id=whole(x.id,65535);row.time=/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(x.time)?x.time:null;}
 return row;
}
function watchDisplays(onEvent,{platform=process.platform,spawn=require('node:child_process').spawn,restartMs=5000,maxStarts=4,enabled=true}={}){
 if(platform!=='win32')return {close(){},setEnabled(){}};
 let run=null,closed=false,starts=0,timer=null;
 const halt=()=>{clearTimeout(timer);const old=run;run=null;try{old?.child.kill();}catch{}};
 const stop=()=>{closed=true;process.removeListener('exit',stop);halt();};
 function start(){
  if(closed||!enabled||run)return;
  if(++starts>maxStarts){onEvent({event:'watch-stopped'});return;}
  const mine=run={child:null};let text='';
  const again=()=>{if(run!==mine)return;run=null;timer=setTimeout(start,restartMs);timer.unref?.();};
  try{mine.child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-STA','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'display-watch.ps1'),'-ParentPid',String(process.pid)],{windowsHide:true,stdio:['ignore','pipe','ignore']});}catch{again();return;}
  mine.child.once('error',again);mine.child.once('exit',again);
  mine.child.stdout.setEncoding('utf8');
  mine.child.stdout.on('data',chunk=>{if(run!==mine)return;text=(text+chunk).slice(-65536);const lines=text.split(/\r?\n/);text=lines.pop();for(const line of lines){const row=parseLine(line);if(row)try{onEvent(row);}catch(e){console.error('Display watch event failed:',e.message);}}});
 }
 // Off means the Windows process is gone, not merely ignored.
 function setEnabled(on){if(closed||on===enabled)return;enabled=on;halt();if(on){starts=0;start();}}
 process.once('exit',stop);start();
 return {close:stop,setEnabled};
}
module.exports={watchDisplays,parseLine};
