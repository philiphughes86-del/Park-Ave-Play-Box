'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createRoom,createServer}=require('./server');
test('launcher status and safe stop require loopback and owning token; busy server refuses shutdown',async t=>{
 let active=true;const room=createRoom(),voice={available:false,progress:()=>({active}),close(){}};
 const server=createServer(room,{voice,launcherToken:'test-owner'});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 t.after(()=>{server.closeAllConnections();server.close();});
 const status=await fetch(base+'/admin/server/status');assert.equal(status.status,200);const info=await status.json();assert.equal(info.app,'Park Ave Play Box');assert.equal(info.generating,true);assert.equal(info.pid,process.pid);assert.equal(info.players,0);
 assert.equal((await fetch(base+'/admin/server/status',{headers:{Origin:'https://example.com'}})).status,403);
 const stop=(token)=>fetch(base+'/admin/server/stop',{method:'POST',headers:{Authorization:'Bearer '+token}});
 assert.equal((await stop('wrong')).status,403);assert.equal((await stop('test-owner')).status,409);
 active=false;const host=room.join({role:'host',name:'Host'}),player=room.join({role:'player',name:'Player'});
 assert.equal((await fetch(base+'/admin/server/stop',{method:'POST',headers:{Authorization:'Bearer test-owner','X-PAV-Update':'1'}})).status,409);
 room.action(host.token,{type:'game',value:'fortunes'});
 room.action(host.token,{type:'matchStart',value:{length:'quick',pacing:false,voice:false,sound:false}});
 assert.equal((await stop('test-owner')).status,409);room.close();
 const closed=new Promise(r=>server.once('close',r));const res=await stop('test-owner');assert.equal(res.status,200);assert.deepEqual(await res.json(),{stopping:true});await closed;
});

test('maintenance hands over real lobby sessions without exposing tokens',async t=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-session-')),sessionFile=path.join(dir,'session.json');
 const room=createRoom(Date.now,{sessionFile}),voice={available:false,progress:()=>({active:false}),close(){}};
 const server=createServer(room,{voice,launcherToken:'owner'});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 t.after(()=>{server.closeAllConnections();server.close();fs.rmSync(dir,{recursive:true,force:true});});
 const a=room.join({role:'player',name:'Host'}),b=room.join({role:'player',name:'Player'}),tv=room.join({role:'tv',name:'TV'});
 room.action(a.token,{type:'game',value:'avalie'});room.action(b.token,{type:'vote',game:'avalie',value:'yes'});
 const closed=new Promise(r=>server.once('close',r));const stop=await fetch(base+'/admin/server/stop',{method:'POST',headers:{Authorization:'Bearer owner','X-PAV-Update':'1'}});assert.equal(stop.status,200);
 const during=await fetch(base+'/api/state',{headers:{Authorization:'Bearer '+a.token}});assert.equal(during.status,503);assert.equal((await during.json()).maintenance,true);await closed;
 const resumed=createRoom(Date.now,{sessionFile});try{const s=resumed.state(a.token);assert.equal(s.self.id,a.state.self.id);assert.equal(s.self.role,'host');assert.equal(s.selectedGame,'avalie');assert.equal(s.votes.avalie[b.state.self.id],'yes');assert.equal(resumed.state(tv.token).self.role,'tv');assert.equal(JSON.stringify(s).includes(b.token),false);assert.equal(fs.existsSync(sessionFile),false);}finally{resumed.close();}
});

test('local inventory exposes installed game versions and voice summaries without dialogue or tokens',async t=>{const room=createRoom();const server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();server.close()});const base='http://127.0.0.1:'+server.address().port;assert.equal((await fetch(base+'/admin/server/inventory',{headers:{Origin:'https://example.com'}})).status,403);const response=await fetch(base+'/admin/server/inventory');assert.equal(response.status,200);const data=await response.json();assert.equal(data.games.length,5);assert.ok(data.games.some(g=>g.id==="fortunewheel"));assert.ok(!data.games.some(g=>g.id==='dicebluff'));assert.ok(data.components.length>=10);assert.ok(data.components.every(c=>/^\d+(?:\.\d+)*$/.test(c.version)));assert.ok(data.games.every(g=>g.version&&typeof g.voice.ready==='number'&&!g.voice.lines));});

test('inventory reports missing required files rather than marking partial components installed',()=>{const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{inventory}=require('./launcher-inventory');const root=fs.mkdtempSync(path.join(os.tmpdir(),'pav-inventory-'));try{fs.writeFileSync(path.join(root,'server.js'),'test');const rows=inventory(root,{persist:false});const server=rows.find(x=>x.id==='server');assert.ok(server.revision);assert.ok(server.missing.includes('lan-client.js'));assert.equal(rows.find(x=>x.id==='avalie').revision,null);assert.ok(rows.find(x=>x.id==='avalie').missing.length>0);}finally{fs.rmSync(root,{recursive:true,force:true})}});

test('device management is localhost-only, requires admin request header and never exposes keys',async t=>{const room=createRoom();const server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();server.close()});const base='http://127.0.0.1:'+server.address().port,h=room.join({role:'player',name:'Host'}),p=room.join({role:'player',name:'Player'});assert.equal((await fetch(base+'/admin/devices/state',{headers:{Origin:'https://example.com'}})).status,403);assert.equal((await fetch(base+'/admin/devices')).status,200);const state=await (await fetch(base+'/admin/devices/state')).json();assert.equal(state.devices.length,2);assert.ok(!JSON.stringify(state).includes(h.state.self.profileKey));const action={action:'host',id:p.state.self.id};assert.equal((await fetch(base+'/admin/devices/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)})).status,403);assert.equal((await fetch(base+'/admin/devices/action',{method:'POST',headers:{'Content-Type':'application/json','X-PAV-Admin':'devices'},body:JSON.stringify(action)})).status,200);assert.equal(room.state(p.token).self.role,'host');});


test('offline typography preview assets are served only from the public allowlist',async t=>{const room=createRoom();const server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();server.close()});const base='http://127.0.0.1:'+server.address().port;for(const route of ["/assets/fonts/Outfit.css","/assets/fonts/Rubik.css","/assets/fonts/PlusJakartaSans.css","/assets/fonts/NunitoSans.css","/assets/fonts/Sora.css","/assets/fonts/Montserrat.css","/assets/fonts/Fredoka.css","/assets/fonts/BarlowSemiCondensed.css"]){const response=await fetch(base+route);assert.equal(response.status,200,route);assert.match(response.headers.get('content-type'),/text\/css/);const css=await response.text();assert.match(css,/@font-face/);assert.match(css,/data:font\/ttf;base64,/);}assert.equal((await fetch(base+'/assets/fonts/unknown.css')).status,404);});

 test('Adventure inventory tracks gameplay HTML and its release version',()=>{const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{inventory}=require('./launcher-inventory');const root=fs.mkdtempSync(path.join(os.tmpdir(),'pav-av-revision-'));try{fs.writeFileSync(path.join(root,'adventure-preview.html'),'first');const a=inventory(root,{persist:false}).find(x=>x.id==='avalie');fs.writeFileSync(path.join(root,'adventure-preview.html'),'second');const b=inventory(root,{persist:false}).find(x=>x.id==='avalie');assert.equal(a.version,require('./game-save').versions.avalie.release);assert.notEqual(a.revision,b.revision);assert.ok(!b.missing.includes('adventure-preview.html'));}finally{fs.rmSync(root,{recursive:true,force:true})}});
