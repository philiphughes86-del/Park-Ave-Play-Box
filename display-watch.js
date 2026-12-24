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
function watchDisplays(onEvent,{platform=process.platform,spawn=require('node:child_process').spawn,restartMs=5000,maxStarts=4}={}){
 if(platform!=='win32')return {close(){}};
 let child=null,closed=false,starts=0,timer=null;
 const stop=()=>{closed=true;clearTimeout(timer);process.removeListener('exit',stop);try{child?.kill();}catch{}};
 function start(){
  if(closed)return;
  if(++starts>maxStarts){onEvent({event:'watch-stopped'});return;}
  let over=false,text='';const again=()=>{if(over||closed)return;over=true;child=null;timer=setTimeout(start,restartMs);timer.unref?.();};
  try{child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-STA','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'display-watch.ps1'),'-ParentPid',String(process.pid)],{windowsHide:true,stdio:['ignore','pipe','ignore']});}catch{again();return;}
  child.once('error',again);child.once('exit',again);
  child.stdout.setEncoding('utf8');
  child.stdout.on('data',chunk=>{text=(text+chunk).slice(-65536);const lines=text.split(/\r?\n/);text=lines.pop();for(const line of lines){const row=parseLine(line);if(row)try{onEvent(row);}catch(e){console.error('Display watch event failed:',e.message);}}});
 }
 process.once('exit',stop);start();
 return {close:stop};
}
module.exports={watchDisplays,parseLine};
