'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {defaultVoices,voices}=require('./voice-engine');
const manifests=[require('./dialogue/fortunes')];
const lobbyDialogue=require('./dialogue/lobby');
const titles={wizardingworld:'Wizarding World',fortunewheel:'Fortune Wheel',dicebluff:'Dice Bluff',avalie:"Avalie's Adventure",fortunes:'Survey Says!',stupidity:'Cards of Stupidity',sheep:"Don't Be a Sheep",journey:'The Great Journey',bomb:'Ticking Time Bomb',undercover:'Undercover',above:'Above & Below',bingo:'Bingo',traitors:'The Traitors',lyrics:'Finish the Lyrics',marble:'Marble Mayhem',bluff:'Bluff It',ranking:'The Ranking Game',draw:'Draw It',lost:'Lost in Translation',vault:'Vault Heist',golf:'Park Golf',manor:'Midnight at Park Manor',escape:'Escape Together',auction:'Going Once',press:"Don't Press It",one:'The 1% Challenge',chase:'The Chase',pointless:'Pointless',quiz:'Family Quiz',couples:'Family Mr & Mrs',reaction:'Reaction',musicbingo:'Music Bingo'};
const manifestFor=id=>{if(!Object.hasOwn(titles,id))return null;const file=path.join(__dirname,'dialogue',id+'.js');if(!fs.existsSync(file))return null;const m=require(file);if(m.id!==id||!Array.isArray(m.lines)||m.lines.some(l=>typeof l.id!=='string'||![1,2].includes(l.slot)||typeof l.text!=='string'||!l.text.trim())||new Set(m.lines.map(l=>l.id)).size!==m.lines.length)fail('Invalid dialogue manifest for '+id);return {...m,lines:[...m.lines,...(lobbyDialogue[id]||[])]};};
function fail(message,status=400){throw Object.assign(Error(message),{status});}
function wavDuration(buf){
 if(!Buffer.isBuffer(buf)||buf.length<44||buf.toString('ascii',0,4)!=='RIFF'||buf.toString('ascii',8,12)!=='WAVE')return 0;
 let rate=0,size=0;for(let p=12;p+8<=buf.length;){const tag=buf.toString('ascii',p,p+4),n=buf.readUInt32LE(p+4);if(n>buf.length-p-8)break;if(tag==='fmt '&&n>=16)rate=buf.readUInt32LE(p+16);if(tag==='data')size=n;p+=8+n+(n%2);}
 return rate&&size?Math.ceil(size/rate*1000):0;
}
// Assemble compatible PCM16 pieces with deliberate pauses, not punctuation guesses.
function questionWave(parts){
 const chunks=parts.map(({wave,blank})=>{let fmt=null,data=null;for(let p=12;p+8<=wave.length;){const tag=wave.toString('ascii',p,p+4),n=wave.readUInt32LE(p+4);if(n>wave.length-p-8)return null;if(tag==='fmt ')fmt=wave.subarray(p+8,p+8+n);if(tag==='data')data=wave.subarray(p+8,p+8+n);p+=8+n+(n%2);}return fmt&&fmt.length>=16&&fmt.readUInt16LE(0)===1&&fmt.readUInt16LE(14)===16&&data?{fmt,data,blank}:null;});
 if(!chunks.length||chunks.some(x=>!x)||chunks.some(x=>!x.fmt.equals(chunks[0].fmt)))throw Error('Question fragments must use the same PCM16 format.');
 const fmt=chunks[0].fmt,align=fmt.readUInt16LE(12),rate=fmt.readUInt32LE(8);if(!align||align%2||!rate)throw Error('Invalid question clip format.');
 const silence=ms=>Buffer.alloc(Math.floor(rate*ms/1000/align)*align),limit=Math.floor(rate*1.5/align)*align;
 const quiet=(data,p)=>{for(let j=p;j<p+align;j+=2)if(Math.abs(data.readInt16LE(j))>64)return false;return true};
 const output=[];for(let i=0;i<chunks.length;i++){const c=chunks[i],data=c.data;let start=0,end=data.length-data.length%align;const floor=Math.max(0,end-limit);while(i>0&&start+align<end&&start<limit&&quiet(data,start))start+=align;while(i<chunks.length-1&&end-align>start&&end>floor&&quiet(data,end-align))end-=align;if(i)output.push(silence(c.blank?700:chunks[i-1].blank?300:100));output.push(data.subarray(start,end));}
 const data=Buffer.concat(output),fp=fmt.length%2,dp=data.length%2,out=Buffer.alloc(12+8+fmt.length+fp+8+data.length+dp);out.write('RIFF',0);out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(fmt.length,16);fmt.copy(out,20);const pos=20+fmt.length+fp;out.write('data',pos);out.writeUInt32LE(data.length,pos+4);data.copy(out,pos+8);return out;
}
function createBank(studio,voice,{isPlaying=()=>false,onChange=()=>{},contentLines=()=>[]}={}){
 const root=path.join(studio.folder,'banks-v2');
 let running=null,batch=null,queue=[],pending=new Map(),closed=false,lastError=null,matchPrep=null;
 const name=id=>studio.catalog().find(p=>p.id===id)?.name||'Presenter';
 const assignment=game=>studio.assignment(game);
 const render=(line,a)=>line.text.replace(/\{\{voice1\}\}/g,name(a.primary)).replace(/\{\{voice2\}\}/g,name(a.secondary));
 let cosQuestions=null;function question(game,text){if(game!=='stupidity')return null;if(!cosQuestions)cosQuestions=new Map(contentLines(game).filter(l=>l.kind==='question').map(l=>[l.text,l.questionParts||l.text.split(/\bblank\b/i)]));const p=cosQuestions.get(text);return p?.length>1?p:null;}
 function key(game,slot,id,text,spoken=text,legacy=false){const v=!legacy&&question(game,text)?'v2-1000ms-cos-pauses1':'v2-1000ms';return crypto.createHash('sha256').update(JSON.stringify(spoken===text?[v,game,slot,id,text]:[v,game,slot,id,text,'speech',spoken])).digest('hex');}
 function location(game,slot,id,text,spoken=text,legacy=false){if(!Object.hasOwn(titles,game)||![1,2].includes(slot)||!studio.catalog().some(v=>v.id===id))return null;return path.join(root,game,id,key(game,slot,id,text,spoken,legacy)+'.wav');}
 function readVersion(game,slot,id,text,spoken,legacy=false){const file=location(game,slot,id,text,spoken,legacy);if(!file)return null;try{const b=fs.readFileSync(file);return wavDuration(b)?b:null;}catch{return null;}}
 function read(game,slot,id,text){const spoken=studio.speech(game,slot,id,text,true),old=!!question(game,text)&&!!studio.published(game)&&!studio.questionPauses?.(game);return readVersion(game,slot,id,text,spoken,old)||(old?readVersion(game,slot,id,text,spoken):null)||(!studio.published(game)?readVersion(game,slot,id,text,spoken,true)||(spoken!==text?readVersion(game,slot,id,text,text,true):null):null);}
 function readDraft(game,slot,id,text){return readVersion(game,slot,id,text,studio.speech(game,slot,id,text));}
 // Checklist scans need metadata, not hundreds of megabytes of WAV buffers.
 const waveMetadata=new Map();
 function metadata(game,slot,id,text,spoken,legacy=false){const file=location(game,slot,id,text,spoken,legacy);if(!file)return null;try{const st=fs.statSync(file),old=waveMetadata.get(file);if(old&&old.size===st.size&&old.mtime===st.mtimeMs&&old.ctime===st.ctimeMs)return old.valid?old:null;let valid=false,fd;try{fd=fs.openSync(file,'r');const h=Buffer.alloc(12);if(fs.readSync(fd,h,0,12,0)===12&&h.toString('ascii',0,4)==='RIFF'&&h.toString('ascii',8,12)==='WAVE'){let rate=0,size=0;const chunk=Buffer.alloc(8),fmt=Buffer.alloc(16);for(let p=12;p+8<=st.size;){if(fs.readSync(fd,chunk,0,8,p)!==8)break;const tag=chunk.toString('ascii',0,4),n=chunk.readUInt32LE(4);if(n>st.size-p-8)break;if(tag==='fmt '&&n>=16&&fs.readSync(fd,fmt,0,16,p+8)===16)rate=fmt.readUInt32LE(8);if(tag==='data')size=n;if(rate&&size){valid=true;break;}p+=8+n+(n%2);}}}finally{if(fd!==undefined)fs.closeSync(fd);}const entry={size:st.size,mtime:st.mtimeMs,ctime:st.ctimeMs,valid};waveMetadata.set(file,entry);while(waveMetadata.size>20000)waveMetadata.delete(waveMetadata.keys().next().value);return valid?entry:null;}catch{return null;}}
 function activeMetadata(game,slot,id,text){const spoken=studio.speech(game,slot,id,text,true),old=!!question(game,text)&&!!studio.published(game)&&!studio.questionPauses?.(game);return metadata(game,slot,id,text,spoken,old)||(old?metadata(game,slot,id,text,spoken):null)||(!studio.published(game)?metadata(game,slot,id,text,spoken,true)||(spoken!==text?metadata(game,slot,id,text,text,true):null):null);}
 function catalogSource(game,a){const m=manifestFor(game);return (m?[...m.lines,...contentLines(game)]:[]).filter(l=>l.slot===1||a.secondary||l.scene==='how-to-play');}
 function catalogLine(game,a,l){if(l.slot===2&&!a.secondary)l={...l,slot:1};const id=l.slot===2?a.secondary:a.primary,text=render(l,a),spoken=studio.speech(game,l.slot,id,text),b=metadata(game,l.slot,id,text,spoken),previous=activeMetadata(game,l.slot,id,text);return {...l,text,spoken,override:studio.hasOverride(game,l.slot,id,text),voice:id,ready:!!b,stale:!b&&!!previous,previous:!!previous,bytes:b?.size||0};}
 function catalog(game){const a=studio.draft(game);return catalogSource(game,a).map(l=>catalogLine(game,a,l));}
 function fingerprint(game,lines=catalog(game)){const a=studio.draft(game);return crypto.createHash('sha256').update(JSON.stringify([a.primary,a.secondary,!!a.live,lines.map(l=>[l.id,l.slot,l.voice,l.text,l.spoken,...(question(game,l.text)?['pauses1']:[])])])).digest('hex');}
 const required=(game,lines)=>['stupidity','lost'].includes(game)?lines.filter(l=>l.scene!=='content'):lines;
 function publish(game){if(isPlaying()||running||batch?.active||queue.length)fail('Finish generation or the current game first.',409);const s=status(game);if(!s.scriptAvailable||!s.assignment.explicit||!s.essentialTotal||s.essentialReady!==s.essentialTotal)fail('Generate all missing dialogue required for the presenter before saving to game.',409);studio.publish(game,fingerprint(game,s.lines),s.lines);onChange();return status(game);}
 let batchLines=null;
 function status(game,scannedLines){if(!Object.hasOwn(titles,game))fail('Unknown game.');const lines=scannedLines??(batch?.active&&batch.game===game&&batchLines?batchLines:catalog(game)),essential=required(game,lines);return {game,title:titles[game],essentialTotal:essential.length,essentialReady:essential.filter(l=>l.ready).length,assignment:studio.draft(game),activeAssignment:assignment(game),published:studio.published(game)===fingerprint(game,lines)&&essential.length>0&&essential.every(l=>l.ready),slots:[1,2].map(slot=>({slot,total:lines.filter(l=>l.slot===slot).length,ready:lines.filter(l=>l.slot===slot&&l.ready).length})),scriptAvailable:!!manifestFor(game),lines,total:lines.length,ready:lines.filter(l=>l.ready).length,bytes:lines.reduce((n,l)=>n+l.bytes,0),batch:batch?{...batch}:null,busy:!!running,queued:queue.length,error:lastError};}
 const inventoryCache=new Map();
 function inventory(game){const old=inventoryCache.get(game);if(old&&Date.now()-old.at<5000&&batch?.active)return old.data;
  if(!Object.hasOwn(titles,game))return null;
  const st=status(game),a=st.assignment,data={essentialTotal:st.essentialTotal,essentialReady:st.essentialReady,scriptAvailable:st.scriptAvailable,assigned:!!a.explicit,total:st.total,ready:st.ready,published:st.published,presenters:[a.primary,a.secondary].filter(Boolean).map(name)};inventoryCache.set(game,{at:Date.now(),data});return data;
 }
 // Launcher requests must not hold the HTTP response open during a cold scan.
 async function inventoryAsync(game,shouldContinue=()=>true){
  if(!Object.hasOwn(titles,game))return null;
  const a=studio.draft(game),source=catalogSource(game,a),lines=[];
  let start=Date.now();
  for(const l of source){
   if(closed||!shouldContinue())throw Error('Inventory deferred while busy.');
   lines.push(catalogLine(game,a,l));
   if(lines.length%16===0||Date.now()-start>=8){await new Promise(resolve=>setImmediate(resolve));start=Date.now();}
  }
  const st=status(game,lines),data={essentialTotal:st.essentialTotal,essentialReady:st.essentialReady,scriptAvailable:st.scriptAvailable,assigned:!!st.assignment.explicit,total:st.total,ready:st.ready,published:st.published,presenters:[st.assignment.primary,st.assignment.secondary].filter(Boolean).map(name)};
  inventoryCache.set(game,{at:Date.now(),data});return data;
 }
 function games(){return Object.entries(titles).map(([id,title])=>({id,title,scriptAvailable:!!manifestFor(id)}));}
 function enqueue(game,slot,id,text,{priority=0,force=false,spoken=studio.speech(game,slot,id,text,true)}={}){
  if(closed||typeof text!=='string'||!text.trim()||text.length>500||typeof spoken!=='string'||!spoken.trim()||spoken.length>1000||!location(game,slot,id,text,spoken))return Promise.reject(Error('Invalid voice bank request.'));
  const k=key(game,slot,id,text,spoken),old=readVersion(game,slot,id,text,spoken);if(old&&!force)return Promise.resolve(old);
  if(pending.has(k)){const job=pending.get(k);if(priority>job.priority){job.priority=priority;queue.sort((a,b)=>b.priority-a.priority);}return job.promise;}
  if(queue.length>=256)return Promise.reject(Error('Voice generation queue is full.'));
  let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});const job={game,slot,id,text,spoken,k,priority,force,resolve,reject,promise};pending.set(k,job);queue.push(job);queue.sort((a,b)=>b.priority-a.priority);pump();return promise;
 }
 async function synth(j,spoken,force=j.force){return studio.profile(j.id)?voice.preview(spoken,j.id,{force}):voice.exact(spoken,j.id);}
 async function assembleQuestion(j,source){const spokenParts=j.spoken.split(/\bblank\b/i);if(spokenParts.length!==source.length)throw Error('Keep the word blank in the spoken question override to preserve pauses.');const parts=[];async function piece(raw,spoken,blank=false){const identity=blank?'Blank':raw.trim(),text=spoken.trim();if(!text||!/[\p{L}\p{N}]/u.test(text))return;let wave=readVersion(j.game,j.slot,j.id,identity,text,true);if(!wave){wave=await synth(j,text,false);if(!wavDuration(wave))throw Error('Invalid question fragment WAV.');const file=location(j.game,j.slot,j.id,identity,text,true);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',wave);fs.renameSync(file+'.tmp',file);}parts.push({wave,blank});}for(let i=0;i<source.length;i++){await piece(source[i],spokenParts[i]);if(i<source.length-1)await piece('Blank','Blank',true);}return questionWave(parts);}
 async function pump(){
  if(closed||running||!queue.length)return;
  if(voice.progress?.().active){const t=setTimeout(pump,250);t.unref?.();return;}
  const j=running=queue.shift();try{
   if(!studio.catalog().some(p=>p.id===j.id))throw Error('Presenter no longer exists.');
   const source=question(j.game,j.text),b=source?await assembleQuestion(j,source):await synth(j,j.spoken);
   if(!wavDuration(b))throw Error('Generated audio is not a valid WAV.');
   const file=location(j.game,j.slot,j.id,j.text,j.spoken);if(!file)throw Error('Presenter removed.');
   fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',b);fs.renameSync(file+'.tmp',file);j.resolve(b);
  }catch(e){lastError=e.message;j.reject(e);}finally{pending.delete(j.k);running=null;onChange();pump();}
 }
 function build(game,{only=null,force=false,scope='all'}={}){
  if(isPlaying()||batch?.active||running||queue.length||voice.progress?.().active)fail('Finish current generation or game first.',409);
  if(!manifestFor(game))fail('This game does not yet have a dialogue script.');
  const a=studio.draft(game);if(!a.explicit)fail('Save the game presenter selection first.');
  batchLines=catalog(game);const lines=batchLines.filter(l=>(!only||l.id===only)&&(only||scope!=='essential'||game!=='stupidity'||l.scene!=='content')&&(force||!l.ready));if(only&&!batchLines.some(l=>l.id===only))fail('Unknown dialogue line.');
  batch={game,active:!!lines.length,total:lines.length,done:0,failed:0,current:null,currentSlot:null,stopping:false,error:null};lastError=null;
  if(lines.length)(async()=>{for(const l of lines){if(batch.stopping||closed)break;batch.current=l.id;batch.currentSlot=l.slot;try{const wav=await enqueue(game,l.slot,l.voice,l.text,{force,spoken:l.spoken});for(const line of batchLines){if(line.slot===l.slot&&line.voice===l.voice&&line.text===l.text&&line.spoken===l.spoken){line.ready=true;line.bytes=wav.length;line.stale=false;line.previous=!!activeMetadata(game,line.slot,line.voice,line.text);}}batch.done++;}catch(e){batch.failed++;batch.error=e.message;if(/worker stopped|timed out|out of memory|pipe failed/i.test(e.message)){batch.stopping=true;break;}}await new Promise(resolve=>setImmediate(resolve));}batch.active=false;batch.current=null;batch.currentSlot=null;})();
  return status(game);
 }
 function override(game,id,spoken){if(isPlaying()||running||batch?.active||queue.length||voice.progress?.().active)fail('Finish generation or the game first.',409);const l=catalog(game).find(x=>x.id===id);if(!l)fail('Unknown dialogue line.',404);studio.editOverride(game,l.slot,l.voice,l.text,spoken);return status(game);}
 function stop(){if(batch?.active)batch.stopping=true;return batch;}
 function prepare(game,text,slot=1,priority=10){const a=assignment(game),id=slot===2?a.secondary:a.primary;if(!studio.liveEnabled(game)||!a.explicit||!id||!voice.available)return;enqueue(game,slot,id,text,{priority}).catch(()=>{});}
 function prepareCards(text,priority=10){const a=assignment('stupidity');if(!a.explicit||!a.primary||!voice.available||read('stupidity',1,a.primary,text))return;enqueue('stupidity',1,a.primary,text,{priority}).catch(()=>{});}
 function prepareMatch(game,lines){const a=assignment(game);if(!a.explicit){matchPrep=null;return;}const requests=new Map();for(const entry of lines||[]){const text=typeof entry==='string'?entry:entry?.text,slot=entry?.slot===2?2:1,id=slot===2?a.secondary:a.primary;if(id&&typeof text==='string'&&text.trim()&&text.length<=500)requests.set(slot+':'+text,{text,slot,id});}const p=matchPrep={game,total:requests.size,ready:0,failed:0};for(const {text,slot,id} of requests.values()){if(read(game,slot,id,text)){p.ready++;continue;}if(!voice.available){p.failed++;continue;}enqueue(game,slot,id,text,{priority:30}).then(()=>{p.ready++;if(matchPrep===p)onChange();},()=>{p.failed++;if(matchPrep===p)onChange();});}return preparation();}
 function preparation(){return matchPrep?{...matchPrep,active:matchPrep.ready+matchPrep.failed<matchPrep.total}:null;}
 let recent=new Map();
 function choose(game,text,{slot=1,fallback=[]}={}){
  const a=assignment(game);if(!a.explicit)return null;
  if(slot===2&&!a.secondary)slot=1;
  const id=slot===2?a.secondary:a.primary,exact=read(game,slot,id,text);
  if(exact)return {text,slot,voice:id,speaker:name(id),bank:true,duration:wavDuration(exact)};
  // Runtime misses are prepared by the game before the reveal, never by the playback request.
  const available=(manifestFor(game)?.lines||[]).filter(l=>l.slot===slot&&fallback.includes(l.id)).map(l=>({...l,text:render(l,a)})).filter(l=>read(game,slot,id,l.text));
  if(available.length){const k=game+':'+slot+':'+fallback.slice().sort().join(','),previous=recent.get(k)||{used:[],last:null};let pool=available.filter(x=>!previous.used.includes(x.id));if(!pool.length){previous.used=[];pool=available.filter(x=>x.id!==previous.last);if(!pool.length)pool=available;}const l=pool[Math.floor(Math.random()*pool.length)];previous.used.push(l.id);previous.last=l.id;recent.set(k,previous);return {text:l.text,slot,voice:id,speaker:name(id),bank:true,duration:wavDuration(read(game,slot,id,l.text))};}
  // An incomplete bank must not invent dialogue or switch voices after playback starts.
  return {text,slot,voice:id,speaker:name(id),bank:false,duration:0};
 }
 // Concatenate only compatible prepared PCM clips. No synthesis is performed here.
 function sequence(game,texts){const a=assignment(game);if(!a.explicit||!a.primary||!Array.isArray(texts)||!texts.length||texts.length>32)return null;const parts=texts.map(t=>read(game,1,a.primary,t));if(parts.some(x=>!x))return null;
  const chunks=parts.map(buf=>{let fmt=null,data=null;for(let p=12;p+8<=buf.length;){const tag=buf.toString('ascii',p,p+4),n=buf.readUInt32LE(p+4);if(n>buf.length-p-8)return null;if(tag==='fmt ')fmt=buf.subarray(p+8,p+8+n);if(tag==='data')data=buf.subarray(p+8,p+8+n);p+=8+n+(n%2);}return fmt&&fmt.length>=16&&fmt.readUInt16LE(0)===1&&data?{fmt,data}:null;});if(chunks.some(x=>!x)||chunks.some(x=>!x.fmt.equals(chunks[0].fmt)))return null;
  const fmt=chunks[0].fmt,align=fmt.readUInt16LE(12),rate=fmt.readUInt32LE(8),bits=fmt.readUInt16LE(14);if(!align||!rate)return null;
  const data=Buffer.concat(chunks.map((x,i)=>{if(i===chunks.length-1||bits!==16)return x.data;let end=x.data.length-x.data.length%align;const min=Math.max(0,end-Math.floor(rate*.95/align)*align);while(end>min){let quiet=true;for(let q=end-align;q<end;q+=2)if(Math.abs(x.data.readInt16LE(q))>64){quiet=false;break;}if(!quiet)break;end-=align;}const pad=Math.min(x.data.length-end,Math.floor(rate*.10/align)*align);return x.data.subarray(0,end+pad);}));
  const fp=fmt.length%2,dp=data.length%2,out=Buffer.alloc(12+8+fmt.length+fp+8+data.length+dp);out.write('RIFF',0);out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(fmt.length,16);fmt.copy(out,20);const pos=20+fmt.length+fp;out.write('data',pos);out.writeUInt32LE(data.length,pos+4);data.copy(out,pos+8);return out;
 }
 function joint(game,parts){const a=assignment(game);if(!a.explicit||!a.primary||!a.secondary||!Array.isArray(parts)||parts.length!==2||parts[0].slot!==1||parts[1].slot!==2||parts[0].text!==parts[1].text)return null;const chunks=parts.map(({slot,text})=>{const buf=read(game,slot,slot===1?a.primary:a.secondary,text);if(!buf)return null;let fmt=null,data=null;for(let p=12;p+8<=buf.length;){const tag=buf.toString('ascii',p,p+4),n=buf.readUInt32LE(p+4);if(n>buf.length-p-8)return null;if(tag==='fmt ')fmt=buf.subarray(p+8,p+8+n);if(tag==='data')data=buf.subarray(p+8,p+8+n);p+=8+n+n%2;}return fmt&&fmt.length>=16&&fmt.readUInt16LE(0)===1&&fmt.readUInt16LE(14)===16&&data&&data.length%2===0?{fmt,data}:null;});if(chunks.some(x=>!x)||!chunks[0].fmt.equals(chunks[1].fmt))return null;const fmt=chunks[0].fmt,data=Buffer.alloc(Math.max(...chunks.map(x=>x.data.length)));for(let i=0;i<data.length;i+=2){let value=0;for(const x of chunks)if(i<x.data.length)value+=x.data.readInt16LE(i)*.65;data.writeInt16LE(Math.max(-32768,Math.min(32767,Math.round(value))),i);}const fp=fmt.length%2,out=Buffer.alloc(12+8+fmt.length+fp+8+data.length);out.write('RIFF',0);out.writeUInt32LE(out.length-8,4);out.write('WAVEfmt ',8);out.writeUInt32LE(fmt.length,16);fmt.copy(out,20);const pos=20+fmt.length+fp;out.write('data',pos);out.writeUInt32LE(data.length,pos+4);data.copy(out,pos+8);return out;}
 function chooseJoint(game,parts){const wave=joint(game,parts);return wave?{jointParts:parts,bank:true,duration:wavDuration(wave)}:null;}
 function chooseSequence(game,texts){const a=assignment(game);if(!a.explicit||!a.primary)return null;const wave=sequence(game,texts);return wave?{voice:a.primary,slot:1,parts:texts.slice(),bank:true,duration:wavDuration(wave)}:null;}
 function cancelPreparation(game){if(matchPrep?.game!==game&&game!=='stupidity')return;if(matchPrep?.game===game)matchPrep=null;const removed=queue.filter(j=>j.game===game&&(game==='stupidity'||j.priority===30));queue=queue.filter(j=>!removed.includes(j));for(const j of removed){pending.delete(j.k);j.reject(Error('Match preparation ended'));}}
 function removeVoice(id){if(running?.id===id||queue.some(j=>j.id===id))fail('Voice generation is active.',409);for(const game of Object.keys(titles))fs.rmSync(path.join(root,game,id),{recursive:true,force:true});}
 async function regenerateFlag(report){if(isPlaying()||running||batch?.active||queue.length||voice.progress?.().active)fail('Finish the game or generation first.',409);const lines=report.composite?report.parts:[report.text];if(!Array.isArray(lines)||!lines.length||lines.length>32||lines.some(t=>typeof t!=='string'||!t.trim()))fail('No recoverable clip components.',409);for(const text of new Set(lines))await enqueue(report.game,report.slot,report.voice,text,{force:true,priority:100});}
 return {games,status,inventory,inventoryAsync,build,publish,override,regenerateFlag,readDraft,stop,prepare,prepareCards,prepareMatch,preparation,cancelPreparation,chooseJoint,joint,chooseSequence,sequence,choose,read,removeVoice,batchActive:()=>!!batch?.active,active:()=>!!running||!!batch?.active||queue.length>0,close(){closed=true;for(const j of queue)j.reject(Error('Voice bank closed'));queue=[];}};
}
module.exports={createBank,wavDuration,titles,manifestFor,questionWave};
