'use strict';
const {installedPath}=require('./installation-paths');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process'),readline=require('node:readline');
const {createVoiceEngine,voices,defaultVoices}=require('./voice-engine');
const SHOWS=['fortunes','above','bingo','lyrics','ranking','one','chase','pointless','quiz','reaction','musicbingo'];
const MAX=8*1024*1024;
const {speakText,canonical,clipKey}=require('./speech-text');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function fail(message,status=400){throw Object.assign(Error(message),{status});}
const turboDefaults=Object.freeze({temperature:0.8,top_p:0.95,top_k:1000,repetition_penalty:1.2});
const turboBounds={temperature:[0.2,1.4],top_p:[0.5,1],top_k:[50,2000],repetition_penalty:[1,2]};
function voiceSettings(input){
 if(input===undefined||input===null)return {...turboDefaults};
 if(typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!Object.hasOwn(turboBounds,k)))fail('Unknown Chatterbox Turbo setting.');
 const out={...turboDefaults};
 for(const [k,v] of Object.entries(input)){const [min,max]=turboBounds[k];if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max||k==='top_k'&&!Number.isInteger(v))fail('Invalid voice setting: '+k);out[k]=v;}
 return out;
}
function localAdmin(req){
 const ip=req.socket.remoteAddress;
 if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip))return false;
 const host=req.headers.host||'';
 if(!/^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host))return false;
 if(req.headers.origin&&req.headers.origin!=='http://'+host)return false;
 if(req.headers['sec-fetch-site']==='cross-site')return false;
 return true;
}
function createStudio(root=__dirname){
 const folder=installedPath(root,'voice/private-voices','private-voices'),file=path.join(folder,'profiles.json');
 const python=path.join(root,'.chatterbox-venv',process.platform==='win32'?'Scripts':'bin',process.platform==='win32'?'python.exe':'python');
 const cache=installedPath(root,'voice/chatterbox-models','chatterbox-models'),ready=path.join(cache,'ready.txt');
 let data={profiles:[],gameshow:null,assignments:{},drafts:{},published:{},live:{},dictionary:[],overrides:{},speechPacks:{}};
 try{const x=JSON.parse(fs.readFileSync(file,'utf8'));if(Array.isArray(x.profiles)){data.profiles=x.profiles.filter(p=>/^cb_[a-f0-9]{24}$/.test(p.id)&&typeof p.name==='string'&&fs.existsSync(path.join(folder,p.id+'.wav')));data.gameshow=data.profiles.some(p=>p.id===x.gameshow)?x.gameshow:null;const valid=id=>voices.some(v=>v.id===id)||data.profiles.some(p=>p.id===id);if(x.assignments&&typeof x.assignments==='object')for(const [g,a] of Object.entries(x.assignments))if(/^[a-z0-9]+$/.test(g)&&a&&valid(a.primary))data.assignments[g]={primary:a.primary,secondary:valid(a.secondary)&&a.secondary!==a.primary?a.secondary:null};if(x.drafts&&typeof x.drafts==='object')for(const [g,a] of Object.entries(x.drafts))if(/^[a-z0-9]+$/.test(g)&&a&&valid(a.primary))data.drafts[g]={primary:a.primary,secondary:valid(a.secondary)&&a.secondary!==a.primary?a.secondary:null,live:a.live===true};if(x.published&&typeof x.published==='object')data.published=x.published;if(x.live&&typeof x.live==='object')data.live=x.live;if(Array.isArray(x.dictionary))data.dictionary=x.dictionary.filter(r=>r&&typeof r.id==='string'&&typeof r.word==='string'&&r.word.trim()&&typeof r.spoken==='string'&&r.spoken.trim());if(x.overrides&&typeof x.overrides==='object')data.overrides=x.overrides;if(x.speechPacks&&typeof x.speechPacks==='object')data.speechPacks=x.speechPacks;}}catch{}
 const samplesFolder=process.env.PAV_VOICE_SAMPLES ? path.resolve(root,process.env.PAV_VOICE_SAMPLES) : installedPath(root,'voice/samples','Voice Samples');
 function sampleFiles(){fs.mkdirSync(samplesFolder,{recursive:true});return fs.readdirSync(samplesFolder,{withFileTypes:true}).filter(e=>e.isFile()&&/\.(wav|mp3)$/i.test(e.name)).map(e=>({name:e.name,bytes:fs.statSync(path.join(samplesFolder,e.name)).size})).filter(e=>e.bytes<=MAX).sort((a,b)=>a.name.localeCompare(b.name));}
 function samples(){const known=new Map();for(const p of data.profiles){let fingerprint=p.sourceHash;try{if(!fingerprint)fingerprint=hash(fs.readFileSync(path.join(folder,p.id+'.wav')));}catch{}if(fingerprint){const names=known.get(fingerprint)||[];names.push(p.name);known.set(fingerprint,names);}}return sampleFiles().map(e=>{const fingerprint=hash(sample(e.name)),presenters=known.get(fingerprint)||[];return {...e,fingerprint,used:presenters.length>0,presenters};});}
 function sample(name){if(typeof name!=='string'||!sampleFiles().some(e=>e.name===name))fail('Sample not found.',404);const p=path.join(samplesFolder,name);if(fs.lstatSync(p).isSymbolicLink()||path.dirname(fs.realpathSync(p))!==fs.realpathSync(samplesFolder))fail('Invalid sample path.',403);return fs.readFileSync(p);}
 const installed=()=>fs.existsSync(python)&&fs.existsSync(ready);
 function save(){fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(data,null,2));fs.renameSync(file+'.tmp',file);}
 function add(b){
  if(!b||b.permitted!==true)fail('Confirm that you have permission to use this recording.');
  const name=typeof b.name==='string'?b.name.trim().slice(0,40):'';
  if(!name||typeof b.wav!=='string'||b.wav.length>Math.ceil(MAX*4/3)+4)fail('Provide a presenter name and a WAV recording (max 8 MB).');
  const wav=Buffer.from(b.wav,'base64');
  if(wav.length<44||wav.length>MAX||wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE')fail('A valid WAV recording is required.');
  if(data.profiles.length>=64)fail('Voice library limit reached.');
  const sourceHash=b.sampleName?hash(sample(b.sampleName)):/^[a-f0-9]{64}$/.test(b.sourceHash||'')?b.sourceHash:hash(wav);
  if(b.sampleName&&b.sourceHash!==sourceHash)fail('Sample changed since selection. Refresh and try again.');
  const id='cb_'+crypto.randomBytes(12).toString('hex');
  fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,id+'.wav'),wav,{flag:'wx'});
  const p={id,name,engine:'chatterbox',createdAt:new Date().toISOString(),sourceHash};data.profiles.push(p);save();return p;
 }
 function variant(b){
  const original=profile(b?.id),name=typeof b?.name==='string'?b.name.trim().slice(0,40):'';
  if(!original||!name||!b.settings)fail('Choose an imported presenter, settings and a variant name.');
  const settings=voiceSettings(b.settings);
  if(data.profiles.length>=64)fail('Voice library limit reached.');
  const id='cb_'+crypto.randomBytes(12).toString('hex'),target=path.join(folder,id+'.wav');
  const p={id,name,engine:'chatterbox',createdAt:new Date().toISOString(),sourceHash:original.sourceHash||hash(fs.readFileSync(path.join(folder,original.id+'.wav'))),settings,variantOf:original.id};
  const rules=data.dictionary.filter(r=>r.voice===original.id);
  if(data.dictionary.length+rules.length>500)fail('Pronunciation dictionary limit reached.');
  const previous=data;
  fs.copyFileSync(path.join(folder,original.id+'.wav'),target,fs.constants.COPYFILE_EXCL);
  data={...data,profiles:[...data.profiles,p],dictionary:[...data.dictionary,...rules.map(r=>({...r,id:crypto.randomBytes(12).toString('hex'),voice:id}))]};
  try{save();}catch(e){data=previous;try{fs.unlinkSync(target);}catch{}throw e;}
  return p;
 }
 function assign(b){
  if(!b||b.category!=='gameshows'||(b.id!==null&&!profile(b.id)))fail('Choose a saved presenter or restore the default.');
  data.gameshow=b.id;save();return info();
 }
 function profile(id){return data.profiles.find(p=>p.id===id);}
 function rename(b){const p=profile(b?.id),name=typeof b?.name==='string'?b.name.trim().slice(0,40):'';if(!p||!name)fail('Choose a presenter and enter a name.');const old=p.name;p.name=name;try{save();}catch(e){p.name=old;throw e;}return info();}
 function draft(game){const a=data.drafts[game];return a?{...a,explicit:true}:{...assignment(game),live:data.live[game]===true};}
 function saveDraft(b){const valid=id=>voices.some(v=>v.id===id)||profile(id);if(!b||!Object.hasOwn(require('./voice-bank').titles,b.game)||!valid(b.primary)||b.secondary!==null&&(!valid(b.secondary)||b.secondary===b.primary))fail('Choose Voice 1 and an optional different Voice 2.');const old=data.drafts;data.drafts={...old,[b.game]:{primary:b.primary,secondary:b.secondary,live:b.live===true}};try{save();}catch(e){data.drafts=old;throw e;}return info();}
 function dictionary(){return structuredClone(data.dictionary);}
 function editRule(b){const old=data.dictionary;let next=old.slice();if(b?.remove){if(!next.some(r=>r.id===b.id))fail('Rule not found.',404);next=next.filter(r=>r.id!==b.id);}else{const word=typeof b?.word==='string'?b.word.trim():'',spoken=typeof b?.spoken==='string'?b.spoken.trim():'',voice=b?.voice||null;if(!word||word.length>120||!spoken||spoken.length>250||voice&&!catalogVoice(voice))fail('Enter an original word or phrase, replacement and valid scope.');if(next.some(r=>r.id!==b.id&&r.voice===voice&&canonical(r.word)===canonical(word)))fail('A rule already exists for that word and presenter. Edit the existing rule.');if(b.id&&!next.some(r=>r.id===b.id))fail('Rule not found.',404);if(!b.id&&next.length>=500)fail('Dictionary limit reached.');const r={id:b.id||crypto.randomBytes(12).toString('hex'),word,spoken,voice};next=next.filter(x=>x.id!==r.id).concat(r);}data.dictionary=next;try{save();}catch(e){data.dictionary=old;throw e;}return dictionary();}
 function catalogVoice(id){return voices.some(v=>v.id===id)||profile(id);}
 function editOverride(game,slot,id,text,spoken){if(spoken!==null&&(typeof spoken!=='string'||!spoken.trim()||spoken.length>1000))fail('Enter up to 1000 characters of spoken text, or reset to dictionary.');const k=clipKey(game,slot,id,text),old=data.overrides;data.overrides={...old};if(spoken===null)delete data.overrides[k];else data.overrides[k]=spoken.trim();try{save();}catch(e){data.overrides=old;throw e;}}
 function speech(game,slot,id,text,active=false){const pack=active?data.speechPacks[game]:null,k=clipKey(game,slot,id,text),override=active?pack?.overrides?.[k]:data.overrides[k];return typeof override==='string'?override:speakText(text,id,active?(pack?.dictionary||[]):data.dictionary,!active||pack?.normalisation===1||(!pack&&!data.published[game]));}
 function hasOverride(game,slot,id,text){return typeof data.overrides[clipKey(game,slot,id,text)]==='string';}
 function publish(game,fingerprint,lines=[]){const a=draft(game);if(!a.explicit)fail('Save presenter selections first.');const old=data;data={...data,assignments:{...data.assignments,[game]:{primary:a.primary,secondary:a.secondary}},published:{...data.published,[game]:fingerprint},live:{...data.live,[game]:a.live===true},speechPacks:{...data.speechPacks,[game]:{normalisation:1,...(game==='stupidity'?{questionPauses:1}:{}),dictionary:dictionary(),overrides:Object.fromEntries(lines.filter(l=>hasOverride(game,l.slot,l.voice,l.text)).map(l=>[clipKey(game,l.slot,l.voice,l.text),l.spoken]))}}};try{save();}catch(e){data=old;throw e;}return info();}
 function remove(b){
  if(!b||b.confirmed!==true)fail('Confirm removal of the selected presenter.');
  const p=profile(b.id);if(!p)fail('Presenter not found.',404);
  const previous=data;const assignments={};for(const [g,a] of Object.entries(data.assignments))if(a.primary!==p.id)assignments[g]={...a,secondary:a.secondary===p.id?null:a.secondary};const drafts={};for(const [g,a] of Object.entries(data.drafts))if(a.primary!==p.id)drafts[g]={...a,secondary:a.secondary===p.id?null:a.secondary};data={...data,profiles:data.profiles.filter(x=>x.id!==p.id),gameshow:data.gameshow===p.id?null:data.gameshow,assignments,drafts,dictionary:data.dictionary.filter(r=>r.voice!==p.id)};
  try{save();}catch(e){data=previous;console.error('Voice library save failed:',e.code||e.message);fail('Could not save the voice library ('+(e.code||'write error')+'). Check that the folder is writable and close any other Play Box servers.',500);}
  let warning=null;try{fs.unlinkSync(path.join(folder,p.id+'.wav'));}catch(e){if(e.code!=='ENOENT')warning='Presenter removed, but its private reference file could not be deleted. Check the local private-voices folder.';}
  return {removed:p.id,name:p.name,warning,...info()};
 }
 function assignment(game){const a=data.assignments[game];return a?{...a,explicit:true}:{primary:(SHOWS.includes(game)&&data.gameshow)||defaultVoices[game]||defaultVoices.default,secondary:null,explicit:false};}
 function assignGame(b){const valid=id=>voices.some(v=>v.id===id)||profile(id);if(!b||!Object.hasOwn(require('./voice-bank').titles,b.game)||!valid(b.primary)||b.secondary!==null&&(!valid(b.secondary)||b.secondary===b.primary))fail('Choose a primary presenter and an optional different secondary presenter.');const old=data.assignments;data.assignments={...old,[b.game]:{primary:b.primary,secondary:b.secondary}};try{save();}catch(e){data.assignments=old;throw e;}return info();}
 function choices(overrides={}){const result={...defaultVoices};if(data.gameshow)for(const id of SHOWS)result[id]=data.gameshow;return {...result,...Object.fromEntries(Object.entries(overrides).filter(([,id])=>voices.some(v=>v.id===id)||profile(id))),...Object.fromEntries(Object.entries(data.assignments).map(([g,a])=>[g,a.primary]))};}
 function info(){return {profiles:data.profiles.slice(),gameshow:data.gameshow,assignments:structuredClone(data.assignments),installed:installed()};}
 return {folder,python,cache,installed,samplesFolder,samples,sample,dictionary,editRule,editOverride,speech,hasOverride,add,variant,assign,assignGame,assignment,draft,saveDraft,publish,published:game=>data.published[game]||null,questionPauses:game=>data.speechPacks[game]?.questionPauses===1,liveEnabled:game=>data.live[game]===true,rename,remove,profile,choices,info,catalog:()=>[...voices,...data.profiles],wavPath:id=>profile(id)?path.join(folder,id+'.wav'):null};
}
function createVoiceStack(studio=createStudio(),{kokoro=createVoiceEngine(),liveWait=1000,spawnWorker=spawn,previewTimeout=300000}={}){
 let child=null,job=null,sequence=0,closed=false,ready=false,device=null;const cache=new Map();
 let stage='idle',startedAt=null,endedAt=null,stageAt=null,lastError=null;
 function mark(next){stage=next;stageAt=Date.now();}
 function progress(){return {stage,device,ready,active:!!job,startedAt,endedAt,stageAt,timeoutMs:previewTimeout,error:lastError};}
 function finish(err,buf){if(!job)return;const j=job;job=null;clearTimeout(j.timer);endedAt=Date.now();lastError=err?err.message:null;mark(err?'error':'complete');if(err)j.reject(err);else{cache.set(j.key,buf);while(cache.size>64)cache.delete(cache.keys().next().value);j.resolve(buf);}}
 function start(){
  if(child||closed||!studio.installed())return;
  ready=false;device=null;const p=spawnWorker(studio.python,['-u',path.join(__dirname,'chatterbox-worker.py')],{cwd:__dirname,windowsHide:true,env:{...process.env,HF_HOME:studio.cache,HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1'},stdio:['pipe','pipe','pipe']});child=p;
  let stderrTail='';p.stderr.on('data',chunk=>{stderrTail=(stderrTail+chunk.toString()).slice(-3000)});p.stdin.on('error',()=>{if(child===p)finish(Error('Worker pipe failed'));});
  readline.createInterface({input:p.stdout}).on('line',line=>{if(child!==p)return;let r;try{r=JSON.parse(line);}catch{return;}
   if(r.event==='progress'){
    if(['cpu','cuda'].includes(r.device))device=r.device;
    if(r.stage==='ready'){ready=true;if(job)mark('preparing');return;}
    if(!job)return;
    if(['starting','loading'].includes(r.stage)&&r.id==null&&!ready){mark(r.stage);return;}
    if(r.id===job.id&&['preparing','generating','encoding'].includes(r.stage))mark(r.stage);
    return;
   }
   if(!job||r.id!==job.id)return;
   if(!r.wav){finish(Error(r.error||'Generation failed'));return;}const wav=Buffer.from(r.wav,'base64');if(wav.length<44||wav.length>MAX||wav.toString('ascii',0,4)!=='RIFF'){finish(Error('Invalid generated WAV'));return;}finish(null,wav);
  });
  const ended=(code,signal)=>{if(child===p){child=null;ready=false;console.error('Chatterbox worker stopped:',code instanceof Error?code.message:'exit '+code+' signal '+(signal||'none'));if(stderrTail.trim())console.error(stderrTail.trim().slice(-2000));finish(Error('Chatterbox worker stopped'));}};p.on('exit',ended);p.on('error',ended);
 }
 function preview(text,id,{force=false,settings:override}={}){
  if(closed||!studio.installed()||!studio.profile(id)||typeof text!=='string'||!text.trim()||text.length>1000)return Promise.reject(Error('Install Chatterbox and import an authorised WAV first.'));
  let settings;try{settings=voiceSettings(override??studio.profile(id).settings);}catch(e){return Promise.reject(e);}
  const key=id+':'+JSON.stringify(settings)+':'+text;if(cache.has(key)&&!force)return Promise.resolve(cache.get(key));if(job)return job.key===key?job.promise:Promise.reject(Error('Chatterbox is busy; try again.'));
  startedAt=Date.now();endedAt=null;lastError=null;mark(ready?'preparing':'starting');
  start();if(!child)return Promise.reject(Error('Chatterbox unavailable.'));
  let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});const idNum=++sequence;
  const timer=setTimeout(()=>{finish(Error('Generation timed out. Try a shorter script.'));const old=child;child=null;ready=false;old?.kill();},previewTimeout);
  job={id:idNum,key,promise,resolve,reject,timer};child.stdin.write(JSON.stringify({id:idNum,text,reference:studio.wavPath(id),settings})+'\n');return promise;
 }
 async function synthesize(text,id,fallback=defaultVoices.default){
  if(!studio.profile(id))return kokoro.synthesize(text,id);
  let timer;
  try{return await Promise.race([preview(text,id),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Live generation too slow')),liveWait);})]);}
  catch{return kokoro.synthesize(text,fallback);}
  finally{clearTimeout(timer);}
 }
 return {get available(){return kokoro.available||studio.installed();},preview,progress,synthesize,exact:(text,id)=>studio.profile(id)?preview(text,id):kokoro.synthesize(text,id),forget(id){for(const key of cache.keys())if(key.startsWith(id+':'))cache.delete(key);},close(){closed=true;finish(Error('Voice stack closed'));const old=child;child=null;old?.kill();kokoro.close();cache.clear();}};
}
module.exports={createStudio,createVoiceStack,localAdmin,voiceSettings,turboDefaults};
