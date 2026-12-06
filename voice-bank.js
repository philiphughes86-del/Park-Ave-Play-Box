'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {defaultVoices,voices}=require('./voice-engine');
const manifests=[require('./dialogue/fortunes')];
const titles={fortunes:'Survey Says!',stupidity:'Cards of Stupidity',sheep:"Don't Be a Sheep",journey:'The Great Journey',bomb:'Ticking Time Bomb',undercover:'Undercover',above:'Above & Below',bingo:'Bingo',traitors:'The Traitors',lyrics:'Finish the Lyrics',marble:'Marble Mayhem',bluff:'Bluff It',ranking:'The Ranking Game',draw:'Draw It',lost:'Lost in Translation',escape:'Escape Together',auction:'Going Once',press:"Don't Press It",one:'The 1% Challenge',chase:'The Chase',pointless:'Pointless',quiz:'Family Quiz',couples:'Family Mr & Mrs',reaction:'Reaction',musicbingo:'Music Bingo'};
const manifestFor=id=>{if(!Object.hasOwn(titles,id))return null;const file=path.join(__dirname,'dialogue',id+'.js');if(!fs.existsSync(file))return null;const m=require(file);if(m.id!==id||!Array.isArray(m.lines)||m.lines.some(l=>typeof l.id!=='string'||![1,2].includes(l.slot)||typeof l.text!=='string'||!l.text.trim())||new Set(m.lines.map(l=>l.id)).size!==m.lines.length)fail('Invalid dialogue manifest for '+id);return m;};
function fail(message,status=400){throw Object.assign(Error(message),{status});}
function wavDuration(buf){
 if(!Buffer.isBuffer(buf)||buf.length<44||buf.toString('ascii',0,4)!=='RIFF'||buf.toString('ascii',8,12)!=='WAVE')return 0;
 let rate=0,size=0;for(let p=12;p+8<=buf.length;){const tag=buf.toString('ascii',p,p+4),n=buf.readUInt32LE(p+4);if(n>buf.length-p-8)break;if(tag==='fmt '&&n>=16)rate=buf.readUInt32LE(p+16);if(tag==='data')size=n;p+=8+n+(n%2);}
 return rate&&size?Math.ceil(size/rate*1000):0;
}
function createBank(studio,voice,{isPlaying=()=>false,onChange=()=>{},contentLines=()=>[]}={}){
 const root=path.join(studio.folder,'banks-v2');
 let running=null,batch=null,queue=[],pending=new Map(),closed=false,lastError=null,matchPrep=null;
 const name=id=>studio.catalog().find(p=>p.id===id)?.name||'Presenter';
 const assignment=game=>studio.assignment(game);
 const render=(line,a)=>line.text.replace(/\{\{voice1\}\}/g,name(a.primary)).replace(/\{\{voice2\}\}/g,name(a.secondary));
 function key(game,slot,id,text){return crypto.createHash('sha256').update(JSON.stringify(['v2-1000ms',game,slot,id,text])).digest('hex');}
 function location(game,slot,id,text){if(!Object.hasOwn(titles,game)||![1,2].includes(slot)||!studio.catalog().some(v=>v.id===id))return null;return path.join(root,game,id,key(game,slot,id,text)+'.wav');}
 function read(game,slot,id,text){const file=location(game,slot,id,text);if(!file)return null;try{const b=fs.readFileSync(file);return wavDuration(b)?b:null;}catch{return null;}}
 function catalog(game){const a=studio.draft(game),m=manifestFor(game);return (m?[...m.lines,...contentLines(game)]:[]).filter(l=>l.slot===1||a.secondary).map(l=>{const id=l.slot===2?a.secondary:a.primary,text=render(l,a),b=read(game,l.slot,id,text);return {...l,text,voice:id,ready:!!b,bytes:b?.length||0};});}
 function fingerprint(game,lines=catalog(game)){const a=studio.draft(game);return crypto.createHash('sha256').update(JSON.stringify([a.primary,a.secondary,!!a.live,lines.map(l=>[l.id,l.slot,l.voice,l.text])])).digest('hex');}
 function publish(game){if(isPlaying()||running||batch?.active||queue.length)fail('Finish generation or the current game first.',409);const s=status(game);if(!s.scriptAvailable||!s.assignment.explicit||!s.total||s.ready!==s.total)fail('Generate all missing dialogue for both assigned presenters before saving to game.',409);studio.publish(game,fingerprint(game,s.lines));onChange();return status(game);}
 function status(game){if(!Object.hasOwn(titles,game))fail('Unknown game.');const lines=catalog(game);return {game,title:titles[game],assignment:studio.draft(game),activeAssignment:assignment(game),published:studio.published(game)===fingerprint(game,lines)&&lines.length>0&&lines.every(l=>l.ready),slots:[1,2].map(slot=>({slot,total:lines.filter(l=>l.slot===slot).length,ready:lines.filter(l=>l.slot===slot&&l.ready).length})),scriptAvailable:!!manifestFor(game),lines,total:lines.length,ready:lines.filter(l=>l.ready).length,bytes:lines.reduce((n,l)=>n+l.bytes,0),batch:batch?{...batch}:null,busy:!!running,queued:queue.length,error:lastError};}
 function games(){return Object.entries(titles).map(([id,title])=>({id,title,scriptAvailable:!!manifestFor(id)}));}
 function enqueue(game,slot,id,text,{priority=0,force=false}={}){
  if(closed||typeof text!=='string'||!text.trim()||text.length>500||!location(game,slot,id,text))return Promise.reject(Error('Invalid voice bank request.'));
  const k=key(game,slot,id,text),old=read(game,slot,id,text);if(old&&!force)return Promise.resolve(old);
  if(pending.has(k))return pending.get(k).promise;
  if(queue.length>=256)return Promise.reject(Error('Voice generation queue is full.'));
  let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});const job={game,slot,id,text,k,priority,force,resolve,reject,promise};pending.set(k,job);queue.push(job);queue.sort((a,b)=>b.priority-a.priority);pump();return promise;
 }
 async function pump(){
  if(closed||running||!queue.length)return;
  if(voice.progress?.().active){const t=setTimeout(pump,250);t.unref?.();return;}
  const j=running=queue.shift();try{
   if(!studio.catalog().some(p=>p.id===j.id))throw Error('Presenter no longer exists.');
   const b=studio.profile(j.id)?await voice.preview(j.text,j.id,{force:j.force}):await voice.exact(j.text,j.id);
   if(!wavDuration(b))throw Error('Generated audio is not a valid WAV.');
   const file=location(j.game,j.slot,j.id,j.text);if(!file)throw Error('Presenter removed.');
   fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',b);fs.renameSync(file+'.tmp',file);j.resolve(b);
  }catch(e){lastError=e.message;j.reject(e);}finally{pending.delete(j.k);running=null;onChange();pump();}
 }
 function build(game,{only=null,force=false}={}){
  if(isPlaying()||batch?.active||running||queue.length||voice.progress?.().active)fail('Finish current generation or game first.',409);
  if(!manifestFor(game))fail('This game does not yet have a dialogue script.');
  const a=studio.draft(game);if(!a.explicit)fail('Save the game presenter selection first.');
  const lines=catalog(game).filter(l=>(!only||l.id===only)&&(force||!l.ready));if(only&&!catalog(game).some(l=>l.id===only))fail('Unknown dialogue line.');
  batch={game,active:!!lines.length,total:lines.length,done:0,failed:0,current:null,currentSlot:null,stopping:false,error:null};lastError=null;
  if(lines.length)(async()=>{for(const l of lines){if(batch.stopping||closed)break;batch.current=l.id;batch.currentSlot=l.slot;try{await enqueue(game,l.slot,l.voice,l.text,{force});batch.done++;}catch(e){batch.failed++;batch.error=e.message;}}batch.active=false;batch.current=null;batch.currentSlot=null;})();
  return status(game);
 }
 function stop(){if(batch?.active)batch.stopping=true;return batch;}
 function prepare(game,text,slot=1,priority=10){const a=assignment(game),id=slot===2?a.secondary:a.primary;if(!studio.liveEnabled(game)||!a.explicit||!id||!voice.available)return;enqueue(game,slot,id,text,{priority}).catch(()=>{});}
 function prepareMatch(game,lines){const a=assignment(game);if(!a.explicit||!voice.available){matchPrep=null;return;}const texts=[...new Set(lines.filter(t=>typeof t==='string'&&t.trim()&&t.length<=500))];const p=matchPrep={game,total:texts.length,ready:0,failed:0};for(const text of texts){if(read(game,1,a.primary,text)){p.ready++;continue;}enqueue(game,1,a.primary,text,{priority:30}).then(()=>{p.ready++;onChange();},()=>{p.failed++;onChange();});}}
 function preparation(){return matchPrep?{...matchPrep,active:matchPrep.ready+matchPrep.failed<matchPrep.total}:null;}
 let recent=new Map();
 function choose(game,text,{slot=1,fallback=[]}={}){
  const a=assignment(game);if(!a.explicit)return null;
  if(slot===2&&!a.secondary)slot=1;
  const id=slot===2?a.secondary:a.primary,exact=read(game,slot,id,text);
  if(exact)return {text,slot,voice:id,speaker:name(id),bank:true,duration:wavDuration(exact)};
  // Runtime misses are prepared by the game before the reveal, never by the playback request.
  const available=(manifestFor(game)?.lines||[]).filter(l=>l.slot===slot&&fallback.includes(l.id)).map(l=>({...l,text:render(l,a)})).filter(l=>read(game,slot,id,l.text));
  if(available.length){const k=game+':'+slot+':'+fallback.join(','),last=recent.get(k),l=available.find(x=>x.id!==last)||available[0];recent.set(k,l.id);return {text:l.text,slot,voice:id,speaker:name(id),bank:true,duration:wavDuration(read(game,slot,id,l.text))};}
  // An incomplete bank must not invent dialogue or switch voices after playback starts.
  return {text,slot,voice:id,speaker:name(id),bank:false,duration:0};
 }
 function removeVoice(id){if(running?.id===id||queue.some(j=>j.id===id))fail('Voice generation is active.',409);for(const game of Object.keys(titles))fs.rmSync(path.join(root,game,id),{recursive:true,force:true});}
 return {games,status,build,publish,stop,prepare,prepareMatch,preparation,choose,read,removeVoice,batchActive:()=>!!batch?.active,active:()=>!!running||!!batch?.active||queue.length>0,close(){closed=true;for(const j of queue)j.reject(Error('Voice bank closed'));queue=[];}};
}
module.exports={createBank,wavDuration,titles,manifestFor};
