'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createStudio,createVoiceStack,localAdmin}=require('./voice-studio');
const {createRoom,createServer}=require('./server');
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
