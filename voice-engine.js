'use strict';
// Optional local-only persistent neural voice worker. No shell or network calls.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),readline=require('node:readline');
const voices=Object.freeze([['bm_george','George'],['bm_fable','Fable'],['bf_emma','Emma'],['bm_daniel','Daniel'],['bf_lily','Lily'],['bf_alice','Alice'],['bf_isabella','Isabella'],['bm_lewis','Lewis']].map(([id,name])=>({id,name})));
const defaultVoices=Object.freeze({default:'bm_george',avalie:'bf_lily',fortunes:'bm_george',stupidity:'bm_fable',sheep:'bf_emma',traitors:'bm_daniel',journey:'bf_lily'});
function createVoiceEngine({root=__dirname}={}){
 const python=path.join(root,'.voice-venv',process.platform==='win32'?'Scripts':'bin',process.platform==='win32'?'python.exe':'python');
 const model=path.join(root,'voice-models','kokoro-v1.0.onnx'),packs=path.join(root,'voice-models','voices-v1.0.bin');
 const available=[python,model,packs].every(p=>fs.existsSync(p));
 let child=null,job=null,seq=0,closed=false;const cache=new Map();
 function settle(error,wave){
   const j=job;if(!j)return;job=null;clearTimeout(j.timer);
   if(error)j.reject(error);else{cache.set(j.key,wave);while(cache.size>48)cache.delete(cache.keys().next().value);j.resolve(wave);}
 }
 function start(){
   if(child||closed||!available)return;
   const proc=spawn(python,['-u',path.join(root,'voice-worker.py'),model,packs],{cwd:root,windowsHide:true,stdio:['pipe','pipe','pipe']});
   child=proc;proc.stderr.on('data',()=>{});proc.stdin.on('error',()=>{if(child===proc)settle(new Error('Voice worker pipe failed'));});
   readline.createInterface({input:proc.stdout}).on('line',line=>{
     if(child!==proc)return;
     let r;try{r=JSON.parse(line);}catch{return;}
     if(!job||r.id!==job.id)return;
     if(!r.wav){settle(new Error('Voice generation failed'));return;}
     const data=Buffer.from(r.wav,'base64');
     if(data.length<44||data.length>8*1024*1024||data.toString('ascii',0,4)!=='RIFF'){settle(new Error('Invalid audio'));return;}
     settle(null,data);
   });
   function ended(){if(child===proc){child=null;settle(new Error('Voice worker stopped'));}}
   proc.on('error',ended);proc.on('exit',ended);
 }
 function synthesize(text,voice){
   if(!available||closed||!voices.some(v=>v.id===voice)||typeof text!=='string'||!text.trim()||text.length>1000)return Promise.reject(new Error('Voice unavailable'));
   const key=voice+':'+text;
   if(cache.has(key))return Promise.resolve(cache.get(key));
   if(job)return job.key===key?job.promise:Promise.reject(new Error('Voice engine busy'));
   start();if(!child)return Promise.reject(new Error('Voice worker unavailable'));
   let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});
   const id=++seq,timer=setTimeout(()=>{settle(new Error('Voice worker timed out'));const old=child;child=null;old?.kill();},12000);
   job={id,key,promise,resolve,reject,timer};child.stdin.write(JSON.stringify({id,text,voice})+'\n');return promise;
 }
 if(available)start();
 return {available,synthesize,close(){closed=true;settle(new Error('Voice worker closed'));const old=child;child=null;old?.kill();cache.clear();}};
}
module.exports={createVoiceEngine,voices,defaultVoices};
