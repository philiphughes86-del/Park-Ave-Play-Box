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
 assert.equal((await fetch(base+'/admin/voices/state',{headers:{Origin:'https://example.com'}})).status,403);
 assert.equal((await fetch(base+'/private-voices/profiles.json')).status,404);
});
