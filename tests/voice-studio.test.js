'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createStudio,createVoiceStack,localAdmin}=require('../voice-studio');
const {createRoom,createServer}=require('../server');
test('private voice import, persistent category mapping and Kokoro fallback',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-studio-'));try{
 const s=createStudio(dir),wave=Buffer.alloc(44);wave.write('RIFF',0);wave.write('WAVE',8);
 assert.throws(()=>s.add({name:'Test',wav:wave.toString('base64')}),/permission/);
 assert.throws(()=>s.add({name:'Test',permitted:true,wav:'bad'}),/valid WAV/);
 const p=s.add({name:'Test',permitted:true,wav:wave.toString('base64')});s.assign({category:'gameshows',id:p.id});
 const again=createStudio(dir);assert.equal(again.choices().fortunes,p.id);assert.equal(again.choices().bingo,p.id);assert.equal(again.choices().stupidity,'bm_fable');assert.equal(again.choices({fortunes:'bf_emma'}).fortunes,'bf_emma');
 const stack=createVoiceStack(again,{kokoro:{available:true,synthesize:async(t,v)=>v,close(){}}});
 assert.equal(await stack.synthesize('hello',p.id,'bm_george'),'bm_george');stack.close();
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('admin loopback and same-origin only',()=>{
 const req=(ip,host,origin)=>({socket:{remoteAddress:ip},headers:{host,origin}});
 assert.equal(localAdmin(req('127.0.0.1','localhost:8080')),true);
 assert.equal(localAdmin(req('192.168.1.2','localhost:8080')),false);
 assert.equal(localAdmin(req('127.0.0.1','evil.test:8080')),false);
 assert.equal(localAdmin(req('127.0.0.1','localhost:8080','https://evil.test')),false);
});
test('studio endpoint rejects foreign origin, never serves private directory',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-studio-http-')),room=createRoom(Date.now,{studio:createStudio(dir)}),server=createServer(room,{voice:{available:false,close(){}}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(()=>{fs.rmSync(dir,{recursive:true,force:true});r();}));});
 const base='http://127.0.0.1:'+server.address().port;
 assert.equal((await fetch(base+'/admin/voices/state')).status,200);
 assert.equal((await fetch(base+'/admin/voices/progress')).status,200);
 assert.equal((await fetch(base+'/admin/voices/progress',{headers:{Origin:'https://example.com'}})).status,403);
 assert.equal((await fetch(base+'/admin/voices/state',{headers:{Origin:'https://example.com'}})).status,403);
 assert.equal((await fetch(base+'/private-voices/profiles.json')).status,404);
});

test('voice preview reports real worker stages, hardware and completion',async()=>{
 const {EventEmitter}=require('node:events'),{PassThrough}=require('node:stream');
 const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();child.stdin=new PassThrough();child.kill=()=>{};
 const studio={installed:()=>true,profile:()=>({id:'cb_test'}),python:'fake',cache:'fake',wavPath:()=>'/fake.wav'};
 const stack=createVoiceStack(studio,{kokoro:{available:true,close(){}},spawnWorker:()=>child,previewTimeout:1000});
 const emit=r=>child.stdout.write(JSON.stringify(r)+'\n');
 const p=stack.preview('hello','cb_test');
 try{
 assert.equal(stack.progress().stage,'starting');assert.equal(stack.progress().active,true);
 emit({event:'progress',stage:'loading',device:'cpu'});assert.equal(stack.progress().stage,'loading');assert.equal(stack.progress().device,'cpu');
 emit({event:'progress',stage:'ready',device:'cpu'});assert.equal(stack.progress().ready,true);
 emit({event:'progress',stage:'generating',id:99});assert.equal(stack.progress().stage,'preparing');
 emit({event:'progress',stage:'generating',id:1});assert.equal(stack.progress().stage,'generating');
 emit({event:'progress',stage:'encoding',id:1});assert.equal(stack.progress().stage,'encoding');
 const wav=Buffer.alloc(44);wav.write('RIFF');emit({id:1,wav:wav.toString('base64')});
 assert.deepEqual(await p,wav);assert.equal(stack.progress().stage,'complete');assert.equal(stack.progress().active,false);
 }finally{stack.close();}
});
test('preview timeout reports failure and resets worker',async()=>{
 const {EventEmitter}=require('node:events'),{PassThrough}=require('node:stream');
 const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();child.stdin=new PassThrough();let killed=false;child.kill=()=>{killed=true;};
 const stack=createVoiceStack({installed:()=>true,profile:()=>({}),python:'fake',cache:'fake',wavPath:()=>'/fake.wav'},{kokoro:{available:true,close(){}},spawnWorker:()=>child,previewTimeout:10});
 try{await assert.rejects(stack.preview('hello','cb_test'),/timed out/);assert.equal(stack.progress().stage,'error');assert.equal(stack.progress().active,false);assert.equal(killed,true);}finally{stack.close();}
});

test('remove selected duplicate only, clear assigned default and stale overrides, persist',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-remove-'));
 try{
  const s=createStudio(dir),wav=Buffer.alloc(44);wav.write('RIFF');wav.write('WAVE',8);
  const a=s.add({name:'Jerry',permitted:true,wav:wav.toString('base64')}),b=s.add({name:'Jerry',permitted:true,wav:wav.toString('base64')});
  s.assign({category:'gameshows',id:a.id});
  assert.throws(()=>s.remove({id:a.id}),/Confirm removal/);
  assert.throws(()=>s.remove({id:'../invalid',confirmed:true}),/not found/);
  const result=s.remove({id:a.id,confirmed:true});
  assert.equal(result.removed,a.id);assert.equal(result.gameshow,null);assert.equal(result.warning,null);
  assert.equal(fs.existsSync(path.join(s.folder,a.id+'.wav')),false);assert.equal(fs.existsSync(s.wavPath(b.id)),true);
  const restored=createStudio(dir);assert.deepEqual(restored.info().profiles.map(p=>p.id),[b.id]);
  assert.equal(restored.choices({fortunes:a.id}).fortunes,'bm_george');
  assert.equal(restored.choices({fortunes:b.id}).fortunes,b.id);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('admin removal route rejects foreign origins and generation in progress',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-remove-http-')),studio=createStudio(dir);
 const wav=Buffer.alloc(44);wav.write('RIFF');wav.write('WAVE',8);
 const p=studio.add({name:'Test',permitted:true,wav:wav.toString('base64')});
 const room=createRoom(Date.now,{studio});let active=true,forgot=null;
 const server=createServer(room,{voice:{available:false,progress:()=>({active}),forget:id=>forgot=id,close(){}}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(()=>{fs.rmSync(dir,{recursive:true,force:true});r();}));});
 const url='http://127.0.0.1:'+server.address().port+'/admin/voices/remove';
 const remove=extra=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...extra},body:JSON.stringify({id:p.id,confirmed:true})});
 assert.equal((await remove({Origin:'https://example.com'})).status,403);
 assert.equal((await remove()).status,409);assert.ok(studio.profile(p.id));
 active=false;assert.equal((await remove()).status,200);assert.equal(studio.profile(p.id),undefined);assert.equal(forgot,p.id);
});

test('game-scoped assignment persists and optional second voice is independent',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-game-voices-'));try{
 const s=createStudio(dir);assert.throws(()=>s.assignGame({game:'fortunes',primary:null,secondary:null}),/primary/);
 s.assignGame({game:'fortunes',primary:'bm_george',secondary:'bf_emma'});
 assert.throws(()=>s.assignGame({game:'fortunes',primary:'bm_george',secondary:'bm_george'}),/different/);
 const a=createStudio(dir);assert.deepEqual(a.assignment('fortunes'),{primary:'bm_george',secondary:'bf_emma',explicit:true});assert.equal(a.assignment('stupidity').explicit,false);assert.equal(a.choices({fortunes:'bf_emma'}).fortunes,'bm_george');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('voice banks build only chosen game, persist, and lock fallback selection',async()=>{
 const {createBank,wavDuration}=require('../voice-bank');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-bank-'));try{
 const studio=createStudio(dir);studio.assignGame({game:'fortunes',primary:'bm_george',secondary:null});
 const w=Buffer.alloc(244);w.write('RIFF');w.writeUInt32LE(236,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(1000,24);w.writeUInt32LE(2000,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(200,40);
 assert.equal(wavDuration(w),100);
 let calls=0;const voice={available:true,exact:async()=>{calls++;return w;}};
 const b=createBank(studio,voice);b.build('fortunes',{only:'submitted'});
 for(let i=0;i<100&&b.status('fortunes').batch.active;i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(b.status('fortunes').ready,1);assert.equal(calls,1);assert.equal(b.status('stupidity').ready,0);assert.throws(()=>b.build('stupidity'),/Save the game presenter selection first/);assert.throws(()=>b.build('journey'),/script/);
 const fallback=b.choose('fortunes','Phil says apple.',{fallback:['submitted']});assert.equal(fallback.text,'An interesting answer! Let us see what the board thinks.');assert.equal(fallback.bank,true);assert.equal(fallback.voice,'bm_george');
 const fresh=createBank(createStudio(dir),voice);assert.equal(fresh.status('fortunes').ready,1);assert.equal(fresh.choose('fortunes','unknown').bank,false);
 studio.assignGame({game:'fortunes',primary:'bf_emma',secondary:null});assert.equal(b.status('fortunes').ready,0);b.close();fresh.close();
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('migrated Voice Studio generates and reloads clips under voice/private-voices',async()=>{
 const {createBank,wavDuration}=require('../voice-bank');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-bank-'));try{
 fs.mkdirSync(path.join(dir,'voice','private-voices'),{recursive:true});fs.mkdirSync(path.join(dir,'voice','samples'),{recursive:true});
 const studio=createStudio(dir);assert.equal(studio.samplesFolder,path.join(dir,'voice','samples'));studio.assignGame({game:'fortunes',primary:'bm_george',secondary:null});
 const w=Buffer.alloc(244);w.write('RIFF');w.writeUInt32LE(236,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(1000,24);w.writeUInt32LE(2000,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(200,40);
 assert.equal(wavDuration(w),100);
 let calls=0;const voice={available:true,exact:async()=>{calls++;return w;}};
 const b=createBank(studio,voice);b.build('fortunes',{only:'submitted'});
 for(let i=0;i<100&&b.status('fortunes').batch.active;i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(b.status('fortunes').ready,1);assert.equal(calls,1);assert.equal(b.status('stupidity').ready,0);assert.throws(()=>b.build('stupidity'),/Save the game presenter selection first/);assert.throws(()=>b.build('journey'),/script/);
 const fallback=b.choose('fortunes','Phil says apple.',{fallback:['submitted']});assert.equal(fallback.text,'An interesting answer! Let us see what the board thinks.');assert.equal(fallback.bank,true);assert.equal(fallback.voice,'bm_george');
 assert.ok(fs.existsSync(path.join(dir,'voice','private-voices','profiles.json')));assert.equal(fs.readdirSync(path.join(dir,'voice','private-voices','banks-v2','fortunes','bm_george')).filter(n=>n.endsWith('.wav')).length,1);assert.equal(fs.existsSync(path.join(dir,'private-voices')),false);
 const fresh=createBank(createStudio(dir),voice);assert.equal(fresh.status('fortunes').ready,1);assert.equal(fresh.choose('fortunes','unknown').bank,false);
 studio.assignGame({game:'fortunes',primary:'bf_emma',secondary:null});assert.equal(b.status('fortunes').ready,0);b.close();fresh.close();
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('match question preparation counts ready clips without exposing question text',async()=>{
 const {createBank}=require('../voice-bank');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-prep-'));try{
 const s=createStudio(dir);s.assignGame({game:'fortunes',primary:'bm_george',secondary:null});
 const w=Buffer.alloc(244);w.write('RIFF');w.writeUInt32LE(236,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(1000,24);w.writeUInt32LE(2000,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(200,40);
 const b=createBank(s,{available:true,exact:async()=>w});b.prepareMatch('fortunes',['Private test question?','Private test question?']);
 for(let i=0;i<100&&b.preparation().active;i++)await new Promise(r=>setTimeout(r,5));
 assert.deepEqual(b.preparation(),{game:'fortunes',total:1,ready:1,failed:0,active:false});
 assert.equal(b.choose('fortunes','Private test question?').bank,true);b.close();
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('sample folder, rename, draft assignments and publication are private and persistent',async()=>{
 const {createBank}=require('../voice-bank');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-publish-'));try{
 const s=createStudio(dir);const w=Buffer.alloc(244);w.write('RIFF');w.writeUInt32LE(236,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(1000,24);w.writeUInt32LE(2000,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(200,40);
 s.samples();fs.writeFileSync(path.join(s.samplesFolder,'example.wav'),w);assert.equal(s.samples()[0].name,'example.wav');assert.deepEqual(s.sample('example.wav'),w);assert.throws(()=>s.sample('../example.wav'),/not found/);
 const p=s.add({name:'Old',permitted:true,wav:w.toString('base64')});s.rename({id:p.id,name:'New'});assert.equal(s.profile(p.id).name,'New');
 s.saveDraft({game:'fortunes',primary:'bm_george',secondary:'bf_emma',live:false});assert.equal(s.assignment('fortunes').explicit,false);
 const b=createBank(s,{available:true,exact:async()=>w});assert.throws(()=>b.publish('fortunes'),/missing dialogue/);b.build('fortunes');
 for(let i=0;i<2000&&b.status('fortunes').batch.active;i++)await new Promise(r=>setTimeout(r,5));
 const result=b.publish('fortunes');assert.equal(result.published,true);assert.ok(result.slots.every(x=>x.total>0&&x.ready===x.total));assert.equal(createStudio(dir).assignment('fortunes').secondary,'bf_emma');
 const noAI=createBank(createStudio(dir),{available:false});assert.equal(noAI.choose('fortunes','Welcome to Survey Says!').bank,true);assert.equal(noAI.choose('fortunes','Hello everyone! I am Emma. Good luck to both teams!',{slot:2}).bank,true);
 b.close();noAI.close();
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('match name preparation supports both speaker slots, deduplication and offline cache reuse',async()=>{
 const {createBank}=require('../voice-bank');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-names-'));try{
 const studio=createStudio(dir);studio.assignGame({game:'fortunes',primary:'bm_george',secondary:'bf_emma'});
 const w=Buffer.alloc(244);w.write('RIFF');w.writeUInt32LE(236,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(1000,24);w.writeUInt32LE(2000,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(200,40);
 const calls=[];const b=createBank(studio,{available:true,exact:async(text,id)=>{calls.push([text,id]);return w;}});
 const lines=[{text:'Example contestant',slot:1},{text:'Example contestant',slot:2},{text:'Example contestant',slot:1}];
 b.prepareMatch('fortunes',lines);for(let i=0;i<100&&b.preparation().active;i++)await new Promise(r=>setTimeout(r,5));
 assert.equal(calls.length,2);assert.equal(b.preparation().ready,2);
 assert.ok(b.choose('fortunes','Example contestant',{slot:1}).bank);assert.ok(b.choose('fortunes','Example contestant',{slot:2}).bank);
 b.cancelPreparation('fortunes');assert.equal(b.preparation(),null);b.close();
 const offline=createBank(studio,{available:false});offline.prepareMatch('fortunes',[...lines,{text:'New contestant',slot:2}]);
 assert.deepEqual(offline.preparation(),{game:'fortunes',total:3,ready:2,failed:1,active:false});offline.close();
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('pronunciation rules match whole words, curly contractions, scoped precedence, no cascade',()=>{
 const {speakText}=require('../speech-text');
 const rules=[{word:'Avalie',spoken:'Eh-Va-Lee',voice:null},{word:'Avalie',spoken:'Special',voice:'a'},{word:"let's",spoken:'let us',voice:null},{word:'Special',spoken:'changed',voice:null}];
 assert.equal(speakText('Avalie, Let’s go! Avalies Special.','a',rules),'Special, let us go! Avalies changed.');
 assert.equal(speakText('AVALIE.','b',rules),'Eh-Va-Lee.');
});
test('sample fingerprints survive rename and removal',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-source-'));try{
 const s=createStudio(dir),w=Buffer.alloc(44);w.write('RIFF');w.write('WAVE',8);s.samples();fs.writeFileSync(path.join(s.samplesFolder,'a.wav'),w);
 const before=s.samples()[0];assert.equal(before.used,false);
 const p=s.add({name:'Sample',permitted:true,wav:w.toString('base64'),sampleName:'a.wav',sourceHash:before.fingerprint});
 fs.renameSync(path.join(s.samplesFolder,'a.wav'),path.join(s.samplesFolder,'b.wav'));assert.equal(createStudio(dir).samples()[0].used,true);
 s.remove({id:p.id,confirmed:true});assert.equal(s.samples()[0].used,false);assert.equal(fs.existsSync(path.join(s.samplesFolder,'b.wav')),true);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('pronunciation edits preserve active WAV until publish and survive restart',async()=>{
 const {createBank}=require('../voice-bank');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-speech-'));try{
 const s=createStudio(dir);s.saveDraft({game:'fortunes',primary:'bm_george',secondary:null,live:false});
 const wav=Buffer.alloc(244);wav.write('RIFF');wav.writeUInt32LE(236,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(1000,24);wav.writeUInt32LE(2000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(200,40);
 const calls=[],voice={available:true,exact:async text=>{calls.push(text);return wav;}},b=createBank(s,voice);
 async function build(opts){b.build('fortunes',opts);for(let i=0;i<300&&b.status('fortunes').batch.active;i++)await new Promise(r=>setTimeout(r,5));}
 await build();b.publish('fortunes');const line=b.status('fortunes').lines.find(l=>l.id==='intro-named'),n=calls.length;
 s.editRule({word:'George',spoken:'Jorj',voice:'bm_george'});assert.equal(b.status('fortunes').lines.find(l=>l.id===line.id).stale,true);assert.ok(b.read('fortunes',1,line.voice,line.text));
 const affected=b.status('fortunes').lines.filter(l=>!l.ready);assert.ok(affected.length>=1);const expected=new Set(affected.map(l=>l.slot+':'+l.voice+':'+l.text)).size;
 await build();assert.equal(calls.length,n+expected);assert.ok(calls.slice(n).every(t=>t.includes('Jorj')));assert.equal(b.status('fortunes').published,false);assert.ok(b.readDraft('fortunes',1,line.voice,line.text));b.publish('fortunes');
 const fresh=createStudio(dir);assert.match(fresh.speech('fortunes',1,line.voice,line.text,true),/Jorj/);assert.ok(createBank(fresh,{available:false}).read('fortunes',1,line.voice,line.text));
 b.override('fortunes',line.id,'A different greeting.');assert.equal(b.status('fortunes').lines.find(l=>l.id===line.id).stale,true);b.override('fortunes',line.id,null);assert.equal(b.status('fortunes').lines.find(l=>l.id===line.id).ready,true);
 b.close();
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('Turbo settings validate, variants persist independently and preserve original published assignment',()=>{
 const {voiceSettings,turboDefaults}=require('../voice-studio');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-turbo-'));
 try{
  assert.deepEqual(voiceSettings(),turboDefaults);assert.throws(()=>voiceSettings({cfg_weight:.5}),/Unknown/);assert.throws(()=>voiceSettings({temperature:9}),/Invalid/);assert.throws(()=>voiceSettings({top_k:100.5}),/Invalid/);
  const s=createStudio(dir),wav=Buffer.alloc(44);wav.write('RIFF');wav.write('WAVE',8);
  const p=s.add({name:'Original',permitted:true,wav:wav.toString('base64')});s.saveDraft({game:'fortunes',primary:p.id,secondary:null});s.publish('fortunes','old-fingerprint');
  s.editRule({word:'Test',spoken:'Testy',voice:p.id});
  const v=s.variant({id:p.id,name:'Steady',settings:{temperature:.65,top_p:.85,top_k:500,repetition_penalty:1.2}});
  const again=createStudio(dir);assert.notEqual(v.id,p.id);assert.equal(again.profile(p.id).settings,undefined);assert.equal(again.profile(v.id).settings.temperature,.65);assert.equal(again.assignment('fortunes').primary,p.id);assert.equal(again.published('fortunes'),'old-fingerprint');assert.deepEqual(fs.readFileSync(again.wavPath(p.id)),fs.readFileSync(again.wavPath(v.id)));assert.equal(again.speech('preview',1,v.id,'Test'),'Testy');
  again.remove({id:v.id,confirmed:true});assert.ok(fs.existsSync(again.wavPath(p.id)));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('Turbo preview sends settings to worker and separates cache by generation settings',async()=>{
 const {EventEmitter}=require('node:events'),{PassThrough}=require('node:stream');
 const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();child.stdin=new PassThrough();child.kill=()=>{};
 const jobs=[];child.stdin.on('data',b=>jobs.push(JSON.parse(String(b))));
 const s=createVoiceStack({installed:()=>true,profile:()=>({settings:{temperature:.65}}),python:'fake',cache:'fake',wavPath:()=>'/fake.wav'},{kokoro:{available:true,close(){}},spawnWorker:()=>child,previewTimeout:1000});
 const wav=Buffer.alloc(44);wav.write('RIFF');const done=id=>child.stdout.write(JSON.stringify({id,wav:wav.toString('base64')})+'\n');
 try{const a=s.preview('Hello','cb_test');assert.equal(jobs[0].settings.temperature,.65);done(1);await a;
 const b=s.preview('Hello','cb_test',{settings:{temperature:.9}});assert.equal(jobs[1].settings.temperature,.9);done(2);await b;
 await s.preview('Hello','cb_test');assert.equal(jobs.length,2);
 await assert.rejects(s.preview('Hello','cb_test',{settings:{exaggeration:1}}),/Unknown/);
 }finally{s.close();}
});


test('Survey guide alternates speakers and prepared fallback rotates through every available clip',async()=>{
 const {createBank,manifestFor}=require('../voice-bank');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-rotation-'));try{
 const studio=createStudio(dir);studio.assignGame({game:'fortunes',primary:'bm_george',secondary:'bf_emma'});
 const w=Buffer.alloc(244);w.write('RIFF');w.writeUInt32LE(236,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(1000,24);w.writeUInt32LE(2000,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(200,40);
 const bank=createBank(studio,{available:true,exact:async()=>w});const ids=['suspense','suspense-alt','suspense-2'];
 assert.equal(studio.speech('fortunes',1,'bm_george','Our survey says…',true),'Our survey says.');
 for(const id of ids){bank.build('fortunes',{only:id});for(let i=0;i<100&&bank.status('fortunes').batch.active;i++)await new Promise(r=>setTimeout(r,5));}
 const prepared=bank.status('fortunes').lines.filter(l=>ids.includes(l.id));assert.equal(prepared.length,3);assert.ok(prepared.every(l=>l.ready&&bank.read('fortunes',l.slot,l.voice,l.text)),'all three generated clips must be readable before fallback rotation');
 const texts=Array.from({length:3},()=>bank.choose('fortunes','unprepared test answer',{fallback:ids}).text);assert.equal(new Set(texts).size,3);assert.notEqual(bank.choose('fortunes','unprepared test answer',{fallback:ids}).text,texts[2]);
 assert.deepEqual(manifestFor('fortunes').lines.filter(l=>l.scene==='how-to-play').map(l=>l.slot),[1,2,1,2,1,2,1]);bank.close();
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('voice clip search matches spoken text, IDs and scene with independent filters',()=>{
 const html=fs.readFileSync(path.join(__dirname,'..','pages/admin/voice-studio.html'),'utf8'),source=html.slice(html.indexOf('function clipSearchKey('),html.indexOf('function renderBankLines('));
 const filter=new Function(source+';return filterVoiceClips;')();
 const lines=[{id:'lobby-title',text:'Surveyyyyy says!',spoken:'Sur-vay says!',scene:'lobby',slot:1,ready:true},{id:'intro',text:'Welcome to Survey Says!',spoken:'Welcome',scene:'intro',slot:2,ready:false},{id:'name',text:'Avalie',spoken:'Eh-Va-Lee',scene:'round',slot:1,ready:true}];
 assert.deepEqual(filter(lines,{query:'SURVEY says'}).map(x=>x.id),['lobby-title','intro']);
 assert.deepEqual(filter(lines,{query:'lobby title'}).map(x=>x.id),['lobby-title']);
 assert.deepEqual(filter(lines,{query:'eh va lee'}).map(x=>x.id),['name']);
 assert.deepEqual(filter(lines,{query:'survey',missingOnly:true}).map(x=>x.id),['intro']);
 assert.deepEqual(filter(lines,{scene:'lobby',slot:'1'}).map(x=>x.id),['lobby-title']);
 assert.equal(filter(lines,{scene:'lobby',slot:'2'}).length,0);
});


test('speech normalisation preserves ordinary punctuation and names, and honours explicit replacements',()=>{
 const {speakText,normaliseSpeech}=require('../speech-text');
 assert.equal(normaliseSpeech('Surveyyyyy says!!! Is it thereeeee??'), 'Survey says! Is it there?');
 assert.equal(normaliseSpeech('Let us begin with... Is it thereeeee?'), 'Let us begin with, Is it there?');
 assert.equal(normaliseSpeech('Our survey says…'), 'Our survey says.');
 assert.equal(normaliseSpeech('Really…?!'), 'Really?');
 assert.equal(normaliseSpeech('That’s correct! Well done, Avalie. 3.5 points. BBC, bookkeeper.'),'That’s correct! Well done, Avalie. 3.5 points. BBC, bookkeeper.');
 assert.equal(normaliseSpeech('Oooh! Wheeee!'), 'Ooh! Whee!');
 assert.equal(normaliseSpeech('Surveyyyyy says!!!'),normaliseSpeech(normaliseSpeech('Surveyyyyy says!!!')));
 assert.equal(speakText('Surveyyyyy says!!!','a',[{word:'Surveyyyyy',spoken:'Sur-vay',voice:'a'}]),'Sur-vay says!');
 assert.equal(speakText('Surveyyyyy says!!!','a',[{word:'Survey',spoken:'Sur-vay!!!',voice:'a'}]),'Sur-vay!!! says!');
 assert.equal(speakText('Our survey says…','a',[],false),'Our survey says…');
});

test('legacy published packs retain original audio until normalised draft is published',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-normalise-'));
 try{
  let s=createStudio(dir);s.saveDraft({game:'fortunes',primary:'bm_george',secondary:null});s.publish('fortunes','legacy');
  // Locate the persisted studio document rather than assuming its filename.
  const persisted=fs.readdirSync(s.folder).map(n=>path.join(s.folder,n)).filter(n=>n.endsWith('.json')).find(n=>{try{return !!JSON.parse(fs.readFileSync(n,'utf8')).speechPacks?.fortunes;}catch{return false;}});
  assert.ok(persisted);const data=JSON.parse(fs.readFileSync(persisted,'utf8'));delete data.speechPacks.fortunes.normalisation;fs.writeFileSync(persisted,JSON.stringify(data));
  s=createStudio(dir);const text='Our survey says…',voice='bm_george';
  assert.equal(s.speech('fortunes',1,voice,text,true),text);
  assert.equal(s.speech('fortunes',1,voice,text,false),'Our survey says.');
  assert.equal(s.speech('fortunes',1,voice,'Well done!',true),s.speech('fortunes',1,voice,'Well done!',false));
  s.editOverride('fortunes',1,voice,text,'Our sur-vay says...');
  assert.equal(s.speech('fortunes',1,voice,text,false),'Our sur-vay says...');
  s.publish('fortunes','new',[{slot:1,voice,text,spoken:'Our sur-vay says...'}]);
  assert.equal(createStudio(dir).speech('fortunes',1,voice,text,true),'Our sur-vay says...');
  assert.equal(createStudio(dir).speech('fortunes',1,voice,'Surveyyyyy says!!!',true),'Survey says!');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('Cards question scripts assemble timed blanks, reuse fragments, preserve other dialogue',async()=>{
 const {createBank,wavDuration}=require('../voice-bank'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-question-pauses-'));try{
 const studio=createStudio(dir);studio.assignGame({game:'stupidity',primary:'bm_fable',secondary:null});
 const w=Buffer.alloc(44+2400);w.write('RIFF');w.writeUInt32LE(w.length-8,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(1000,24);w.writeUInt32LE(2000,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(2400,40);for(let i=1000;i<1100;i++)w.writeInt16LE(1200,44+i*2);
 const calls=[],content=[{id:'frag',slot:1,text:'The secret ingredient was',scene:'content',kind:'question-fragment'},{id:'q1',slot:1,text:'The secret ingredient was  blank .',scene:'content',kind:'question',questionParts:['The secret ingredient was ',' .']},{id:'q2',slot:1,text:'The secret ingredient was  blank  with  blank .',scene:'content',kind:'question',questionParts:['The secret ingredient was ',' with ',' .']}];
 const b=createBank(studio,{available:true,exact:async text=>{calls.push(text);return w;}},{contentLines:game=>game==='stupidity'?content:[]});
 for(const id of ['frag','q1','q2']){b.build('stupidity',{only:id});for(let i=0;i<200&&b.status('stupidity').batch.active;i++)await new Promise(r=>setTimeout(r,5));assert.equal(b.status('stupidity').lines.find(l=>l.id===id).ready,true);}
 assert.deepEqual(calls,['The secret ingredient was','Blank','with']);
 const wave=b.readDraft('stupidity',1,'bm_fable',content[2].text);assert.ok(wavDuration(wave)>=2300);const pcm=wave.subarray(44);let runs=[],start=null;for(let i=0;i<pcm.length/2;i++){const loud=Math.abs(pcm.readInt16LE(i*2))>64;if(loud&&start===null)start=i;if(!loud&&start!==null){runs.push([start,i]);start=null;}}assert.equal(runs.length,4);assert.equal(runs[1][0]-runs[0][1],700);assert.equal(runs[2][0]-runs[1][1],300);assert.equal(runs[3][0]-runs[2][1],700);b.close();
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('Cards essential scripts publish without content and generated match content persists',async()=>{
 const {createBank}=require('../voice-bank'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-cos-hybrid-'));try{
 const s=createStudio(dir);s.saveDraft({game:'stupidity',primary:'bm_fable',secondary:null,live:false});
 const w=Buffer.alloc(244);w.write('RIFF');w.writeUInt32LE(236,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(1000,24);w.writeUInt32LE(2000,28);w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(200,40);
 let calls=0;const voice={available:true,exact:async()=>{calls++;return w;}},contentLines=()=>[{id:'private-card',slot:1,text:'Test card',scene:'content',kind:'answer'}];const b=createBank(s,voice,{contentLines});b.build('stupidity',{scope:'essential'});for(let i=0;i<400&&b.status('stupidity').batch.active;i++)await new Promise(r=>setTimeout(r,5));const before=b.status('stupidity');assert.equal(before.essentialReady,before.essentialTotal);assert.ok(before.ready<before.total);assert.ok(b.publish('stupidity').published);assert.ok(!b.read('stupidity',1,'bm_fable','Test card'));b.prepareCards('Test card',40);for(let i=0;i<100&&b.active();i++)await new Promise(r=>setTimeout(r,5));assert.ok(b.read('stupidity',1,'bm_fable','Test card'));const count=calls;b.close();const c=createBank(createStudio(dir),voice,{contentLines});c.prepareCards('Test card',100);assert.equal(calls,count);assert.ok(c.status('stupidity').published);assert.ok(c.status('stupidity').lines.find(l=>l.id==='private-card').ready);c.close();
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('Cards prepares privately selected questions and initial hands, then prioritises submissions',()=>{
 const {createCardsEngine}=require('../games/cards/cards-engine'),script=require('../dialogue/stupidity'),calls=[],loading=[];const g=createCardsEngine({fast:true,script,prepareNames:xs=>loading.push(...xs),prepareContent:(text,p)=>calls.push([text,p]),schedule:()=>null,cancel:()=>{}});g.start(Array.from({length:3},(_,i)=>({id:String(i),name:'P'+i,contestant:true,online:true})),{adultConfirmed:true,limit:10});const s=g.testState();assert.equal(s.questionPlan.length,10);assert.equal(new Set(s.questionPlan).size,10);assert.ok(loading.includes(s.questionPlan[0].replace(/____/g,' blank ')));for(const q of s.questionPlan)assert.ok(calls.some(([t])=>t===q.replace(/____/g,' blank ')));for(const p of s.players)for(const c of p.hand.filter(c=>!c.wild))assert.ok(calls.some(([t,n])=>t===c.text&&n===40));assert.ok(!calls.some(([t])=>t===s.players.flatMap(p=>p.hand).find(c=>c.wild)?.text));assert.ok(!JSON.stringify(g.view({role:'tv'},true)).includes('questionPlan'));g.stop();
});

 test('Flagged audio reports support dismissal and preserve composite component text',()=>{const fs=require('node:fs'),path=require('node:path'),html=fs.readFileSync(path.join(__dirname,'..','pages/admin/voice-studio.html'),'utf8'),server=fs.readFileSync(path.join(__dirname,'..','server.js'),'utf8'),bank=fs.readFileSync(path.join(__dirname,'..','voice-bank.js'),'utf8');assert.match(html,/Dismiss report/);assert.match(html,/Regenerate component clips/);assert.match(server,/parts:cue\.parts\.slice\(0,32\)/);assert.match(server,/dismiss-flag/);assert.match(bank,/new Set\(lines\)/);});

test('CHAOS! and Vault Heist have complete prepared lobby title and guide cue banks',async()=>{
 const {createBank,manifestFor}=require('../voice-bank'),lobby=require('../dialogue/lobby');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-party-lobby-'));const studio=createStudio(dir);
 const wav=Buffer.alloc(244);wav.write('RIFF');wav.writeUInt32LE(236,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(1000,24);wav.writeUInt32LE(2000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(200,40);
 const bank=createBank(studio,{available:true,exact:async()=>wav});
 try{
 for(const [game,title] of [['chaos','CHAOS!'],['vault','Vault Heist!']]){
  studio.assignGame({game,primary:'bm_george',secondary:null});
  const expected=['lobby-title',...Array.from({length:5},(_,i)=>'lobby-guide-'+i)];
  assert.deepEqual(lobby[game].map(l=>l.id),expected);assert.equal(lobby[game][0].text,title);assert.ok(lobby[game].every(l=>l.slot===1));
  assert.deepEqual(manifestFor(game).lines.filter(l=>expected.includes(l.id)).map(l=>l.id),expected);
  for(const id of expected){bank.build(game,{only:id});for(let i=0;i<400&&bank.active();i++)await new Promise(r=>setTimeout(r,5));assert.ok(bank.read(game,1,'bm_george',lobby[game].find(l=>l.id===id).text),game+' '+id);}
 }
 const room=createRoom(Date.now,{studio,fast:true}),server=createServer(room,{voice:{available:false,close(){}}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{const host=room.join({role:'host',name:'Host'}),tv=room.join({role:'tv',name:'TV'}),base='http://127.0.0.1:'+server.address().port;
 for(const game of ['chaos','vault']){room.action(host.token,{type:'game',value:game});const url=base+'/api/lobby-voice?game='+game+'&line=lobby-title';
 const good=await fetch(url,{headers:{Authorization:'Bearer '+tv.token}});assert.equal(good.status,200);assert.equal(good.headers.get('content-type'),'audio/wav');assert.deepEqual(Buffer.from(await good.arrayBuffer()),wav);
 assert.equal((await fetch(url,{headers:{Authorization:'Bearer '+host.token}})).status,403);}
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));room.close();}
 }finally{bank.close();fs.rmSync(dir,{recursive:true,force:true});}
});
