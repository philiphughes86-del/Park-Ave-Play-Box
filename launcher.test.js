'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createRoom,createServer}=require('./server');
test('the installed admin pages are present and use their existing URLs',async t=>{
 const fs=require('node:fs'),path=require('node:path');
 for(const name of ['device-manager.html','voice-studio.html'])
   assert.ok(fs.statSync(path.join(__dirname,'pages','admin',name)).isFile());
 const server=createServer(createRoom());
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>{server.closeAllConnections();server.close();});
 const url='http://127.0.0.1:'+server.address().port;
 for(const route of ['/admin/devices','/admin/voices']){
   const response=await fetch(url+route);
   assert.equal(response.status,200,route);
   assert.match(response.headers.get('content-type'),/text\/html/);
 }
});
test('installed layout keeps legacy paths until each private folder is migrated', t=>{
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
 const {installedPath}=require('./installation-paths'),{createStudio}=require('./voice-studio');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'playbox-layout-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 assert.equal(installedPath(root,'assets/branding','Logo','APP.png'),path.join(root,'Logo','APP.png'));
 assert.equal(createStudio(root).folder,path.join(root,'private-voices'));
 for(const folder of ['assets/branding','voice/private-voices','data/games/sheep'])
   fs.mkdirSync(path.join(root,folder),{recursive:true});
 assert.equal(installedPath(root,'assets/branding','Logo','APP.png'),path.join(root,'assets','branding','APP.png'));
 assert.equal(createStudio(root).folder,path.join(root,'voice','private-voices'));
 assert.equal(installedPath(root,'data/games/sheep','','sheep-pack-usage.json'),path.join(root,'data','games','sheep','sheep-pack-usage.json'));
});
test('staged update contains game files and only serves public scripts',async t=>{
 const {originals}=require('./dev-tools/archive-flat-layout.cjs');
 const fs=require('node:fs'),path=require('node:path');
 for(const file of Object.keys(originals).filter(f=>f.startsWith('games/')))
   assert.ok(fs.statSync(path.join(__dirname,file)).isFile(),file);
 const server=createServer(createRoom());
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>{server.closeAllConnections();server.close();});
 const url='http://127.0.0.1:'+server.address().port;
 for(const page of ['/', '/adventure-preview.html']){
   const response=await fetch(url+page);
   assert.equal(response.status,200);
   const html=await response.text();
   assert.doesNotMatch(html,/src="[^"]*(?:cards-(?:browser|engine)|sheep-(?:browser|engine|questions))\.js/);
   for(const [,src] of html.matchAll(/<script src="([^"]+)"/g)){
     const asset=new URL(src,url+page);
     assert.equal(asset.origin,url);
     assert.equal((await fetch(asset)).status,200,src);
   }
 }
 for(const file of ['games/sheep/sheep-questions.js','games/cards/cards-engine.js','games/survey/survey-content.js'])
   assert.equal((await fetch(url+'/'+file)).status,404,file);
});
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

test('local inventory exposes installed game versions and voice summaries without dialogue or tokens',async t=>{const room=createRoom();const server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();server.close()});const base='http://127.0.0.1:'+server.address().port;assert.equal((await fetch(base+'/admin/server/inventory',{headers:{Origin:'https://example.com'}})).status,403);let response=await fetch(base+'/admin/server/inventory');assert.equal(response.status,200);let data=await response.json();assert.equal(data.pending,true,'Cold inventory starts asynchronously');assert.equal((await fetch(base+'/admin/server/status')).status,200,'Status remains available while inventory scans');const deadline=Date.now()+60000;while(data.pending&&Date.now()<deadline){await new Promise(r=>setTimeout(r,100));response=await fetch(base+'/admin/server/inventory');assert.equal(response.status,200);data=await response.json();}assert.equal(data.pending,false,'Inventory finishes');assert.equal(data.error,null);assert.equal(data.games.length,10,'all ten games, Vault Heist, Park Golf and Park Manor included, report to the Control Centre');const manor=data.games.find(g=>g.id==='manor');assert.equal(manor?.development,false,'Park Manor is open for family play');assert.equal(manor.version,require('./game-save').versions.manor.release);for(const id of ['vault','golf','manor'])assert.equal(data.games.find(g=>g.id===id)?.voice.scriptAvailable,true,id+' has a Voice Studio script');const lost=data.games.find(g=>g.id==='lost');assert.equal(lost?.development,false,'release pass: Lost is no longer a preview');assert.equal(lost?.version,require('./game-save').versions.lost.release);assert.equal(lost?.voice.scriptAvailable,true);for(const id of ['lost','vault','golf']){const game=data.games.find(g=>g.id===id),v=require('./game-save').versions[id];assert.equal(game?.save,1,id+' supports mid-match resume');assert.equal(game.version,v.release,id+' launcher and save registry agree');}const wizard=data.games.find(g=>g.id==='wizardingworld');assert.equal(wizard?.development,false,'Wizarding is available for family play');assert.equal(wizard.version,require('./game-save').versions.wizardingworld.release,'Wizarding launcher and save registry agree on release');assert.equal(data.games.find(g=>g.id==='fortunewheel')?.development,false,'Fortune Wheel records Glory and is no longer a development preview');assert.ok(data.games.every(g=>g.development===require('./glory').developmentGame(g.id)),'Inventory uses the authoritative development classification');assert.equal(data.games.find(g=>g.id==='fortunes').finalised,true,'Survey Says is marked as the finalised release');for(const id of ['stupidity','sheep','wizardingworld','avalie'])assert.equal(data.games.find(g=>g.id===id).finalised,true,id+' signed off by Phil on 21 December');assert.deepEqual(data.games.filter(g=>g.finalised).map(g=>g.id).sort(),['avalie','fortunes','sheep','stupidity','wizardingworld'],'finalised games');assert.equal(wizard.voice.scriptAvailable,true,'Wizarding now has a Voice Studio script');const {manifestFor}=require('./voice-bank');assert.equal(wizard.voice.total,manifestFor('wizardingworld').lines.length);assert.equal(new Set(data.games.map(g=>g.id)).size,data.games.length,'No duplicate inventory game IDs');const studioResponse=await fetch(base+'/admin/voices/games');assert.equal(studioResponse.status,200);const studio=await studioResponse.json();assert.deepEqual(data.games.map(g=>g.id).sort(),studio.games.map(g=>g.id).sort(),'Launcher and Voice Studio agree on game registrations');for(const g of data.games){assert.equal(g.voice.scriptAvailable,studio.games.find(x=>x.id===g.id).scriptAvailable,'Script availability agrees for '+g.id);assert.equal(g.voice.scriptAvailable,!!manifestFor(g.id),'Script availability agrees with manifest for '+g.id);}assert.ok(data.games.some(g=>g.id==="fortunewheel"));assert.ok(!data.games.some(g=>g.id==='dicebluff'));assert.ok(data.components.length>=10);assert.ok(data.components.every(c=>/^\d+(?:\.\d+)*$/.test(c.version)));assert.ok(data.games.every(g=>g.version&&typeof g.voice.ready==='number'&&!g.voice.lines));});

test('inventory reports missing required files rather than marking partial components installed',()=>{const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{inventory}=require('./launcher-inventory');const root=fs.mkdtempSync(path.join(os.tmpdir(),'pav-inventory-'));try{fs.writeFileSync(path.join(root,'server.js'),'test');const rows=inventory(root,{persist:false});const server=rows.find(x=>x.id==='server');assert.ok(server.revision);assert.ok(server.missing.includes('lan-client.js'));assert.equal(rows.find(x=>x.id==='avalie').revision,null);assert.ok(rows.find(x=>x.id==='avalie').missing.length>0);}finally{fs.rmSync(root,{recursive:true,force:true})}});

test('device management is localhost-only, requires admin request header and never exposes keys',async t=>{const room=createRoom();const server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();server.close()});const base='http://127.0.0.1:'+server.address().port,h=room.join({role:'player',name:'Host'}),p=room.join({role:'player',name:'Player'});assert.equal((await fetch(base+'/admin/devices/state',{headers:{Origin:'https://example.com'}})).status,403);assert.equal((await fetch(base+'/admin/devices')).status,200);const state=await (await fetch(base+'/admin/devices/state')).json();assert.equal(state.devices.length,2);assert.ok(!JSON.stringify(state).includes(h.state.self.profileKey));const action={action:'host',id:p.state.self.id};assert.equal((await fetch(base+'/admin/devices/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)})).status,403);assert.equal((await fetch(base+'/admin/devices/action',{method:'POST',headers:{'Content-Type':'application/json','X-PAV-Admin':'devices'},body:JSON.stringify(action)})).status,200);assert.equal(room.state(p.token).self.role,'host');});


test('offline typography preview assets are served only from the public allowlist',async t=>{const room=createRoom();const server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();server.close()});const base='http://127.0.0.1:'+server.address().port;for(const route of ["/assets/fonts/Outfit.css","/assets/fonts/Rubik.css","/assets/fonts/PlusJakartaSans.css","/assets/fonts/NunitoSans.css","/assets/fonts/Sora.css","/assets/fonts/Montserrat.css","/assets/fonts/Fredoka.css","/assets/fonts/BarlowSemiCondensed.css"]){const response=await fetch(base+route);assert.equal(response.status,200,route);assert.match(response.headers.get('content-type'),/text\/css/);const css=await response.text();assert.match(css,/@font-face/);assert.match(css,/data:font\/ttf;base64,/);}assert.equal((await fetch(base+'/assets/fonts/unknown.css')).status,404);});

 test('Adventure inventory tracks gameplay HTML and its release version',()=>{const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{inventory}=require('./launcher-inventory');const root=fs.mkdtempSync(path.join(os.tmpdir(),'pav-av-revision-'));try{fs.mkdirSync(path.join(root,'games/adventure'),{recursive:true});fs.writeFileSync(path.join(root,'games/adventure/adventure-preview.html'),'first');const a=inventory(root,{persist:false}).find(x=>x.id==='avalie');fs.writeFileSync(path.join(root,'games/adventure/adventure-preview.html'),'second');const b=inventory(root,{persist:false}).find(x=>x.id==='avalie');assert.equal(a.version,require('./game-save').versions.avalie.release);assert.notEqual(a.revision,b.revision);assert.ok(!b.missing.includes('games/adventure/adventure-preview.html'));}finally{fs.rmSync(root,{recursive:true,force:true})}});

 test('Session diagnostics preserve separate sessions, cap segments and exclude private payloads',()=>{const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createDiagnostics}=require('./session-diagnostics'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-log-'));try{let clock=1760000000000;const config={maxBytes:800,keep:4,now:()=>clock++};let d=createDiagnostics(dir,config);const st={self:{id:'private-device-credential',name:'Private Name',role:'player',profileKey:'secret-profile-key'},match:{id:'private-match-id',gameId:'sheep',phase:'submit',round:2},roster:[{online:true,name:'Secret Name'}]};d.joined(st);d.action(st,'matchCommand');d.action(st,'secret private answer');d.voice('missing','sheep');d.close();let files=fs.readdirSync(dir),rows=files.flatMap(f=>fs.readFileSync(path.join(dir,f),'utf8').trim().split('\n').map(JSON.parse));assert(rows.some(x=>x.event==='action'));assert(rows.some(x=>x.event==='session.end'));assert(!JSON.stringify(rows).includes('private-device-credential'));assert(!JSON.stringify(rows).includes('secret-profile-key'));assert(!JSON.stringify(rows).includes('secret private answer'));const prior=rows[0].session;d=createDiagnostics(dir,config);for(let i=0;i<30;i++)d.action(st,'matchCommand');d.close();files=fs.readdirSync(dir);assert(files.length<=4);assert(files.every(f=>fs.statSync(path.join(dir,f)).size<=800));rows=files.flatMap(f=>fs.readFileSync(path.join(dir,f),'utf8').trim().split('\n').map(JSON.parse));assert(rows.some(x=>x.session!==prior));}finally{fs.rmSync(dir,{recursive:true,force:true})}});


test('Card diagnostics fingerprints are stable without storing text or identity',()=>{const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createDiagnostics}=require('./session-diagnostics'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-card-log-'));try{const d=createDiagnostics(dir),base={matchId:'private-match-id',pack:'general',type:'answer',text:'Private joke text',mode:'family',round:1,name:'Private Name'};d.cardActivity({...base,event:'dealt'});d.cardActivity({...base,event:'played'});d.cardActivity({...base,event:'exchanged',pack:'mixed'});d.cardActivity({...base,event:'invalid'});d.close();const rows=fs.readdirSync(dir).flatMap(f=>fs.readFileSync(path.join(dir,f),'utf8').trim().split('\n').map(JSON.parse)),cards=rows.filter(x=>x.event.startsWith('cards.'));assert.equal(cards.length,3);assert.equal(new Set(cards.map(x=>x.cardHash)).size,1);assert.match(cards[0].cardHash,/^[a-f0-9]{64}$/);assert.doesNotMatch(JSON.stringify(rows),/Private joke text|Private Name|private-match-id/);}finally{fs.rmSync(dir,{recursive:true,force:true})}});

test('phone updates are opt-in, developer-only, cancellable, and cannot stop an active game',async t=>{
 const room=createRoom(),voice={available:false,progress:()=>({active:false}),close(){}},server=createServer(room,{voice,launcherToken:'owner'});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;t.after(()=>{server.closeAllConnections();server.close();room.close()});
 const h=room.join({role:'host',name:'Phil'}),p=room.join({role:'player',name:'Other'}),tv=room.join({role:'tv',name:'TV'});room.deviceAdminAction({action:'bindDeveloper',id:h.state.self.profileId});
 const control=(enabled,token='owner')=>fetch(base+'/admin/server/update-control',{method:'POST',headers:{Authorization:'Bearer '+token,'X-PAV-Remote-Updates':enabled,'X-PAV-Update-Status':'Waiting%20for%20verification'}});
 const action=(token,value)=>fetch(base+'/api/action',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({type:'launcherUpdate',value})});
 assert.equal((await action(h.token,'queue')).status,403);assert.equal((await control('1','wrong')).status,403);assert.equal((await control('1')).status,200);
 assert.equal((await action(p.token,'queue')).status,403);assert.equal((await action(tv.token,'queue')).status,403);assert.equal(room.state(p.token).launcherUpdate,undefined);
 let queued=await action(h.token,'queue');assert.equal(queued.status,200);let id=(await queued.json()).launcherUpdate.request.id;assert.match(id,/^[a-f0-9]{24}$/);assert.equal((await (await action(h.token,'queue')).json()).launcherUpdate.request.id,id);
 assert.equal((await fetch(base+'/admin/server/update-control',{method:'POST',headers:{Authorization:'Bearer owner','X-PAV-Remote-Updates':'1','X-PAV-Update-Status':'Up%20to%20date','X-PAV-Clear-Request':id}})).status,200);assert.equal(room.updateInfo().request,null);id=(await (await action(h.token,'queue')).json()).launcherUpdate.request.id;assert.equal((await action(h.token,'cancel')).status,200);const stop=id=>fetch(base+'/admin/server/stop',{method:'POST',headers:{Authorization:'Bearer owner','X-PAV-Update':'1','X-PAV-Idle-Update':'1','X-PAV-Remote-Request':id}});assert.equal((await stop(id)).status,409);
 id=(await (await action(h.token,'queue')).json()).launcherUpdate.request.id;room.action(h.token,{type:'game',value:'fortunes'});room.action(h.token,{type:'matchStart',value:{length:'quick',pacing:false,voice:false,sound:false}});assert.equal((await stop(id)).status,409);
 assert.equal((await control('0')).status,200);assert.equal(room.updateInfo().request,null);assert.equal((await action(h.token,'queue')).status,403);
});

test('Every file the server loads survives the updater ZIP filter (a skipped file makes the staged startup test fail and the update loop)',()=>{const fs=require('node:fs'),path=require('node:path');
 const ps=fs.readFileSync(path.join(__dirname,'Update Play Box.ps1'),'utf8');
 // Mirror of Allowed() in Update Play Box.ps1; the regexes below are checked against the script so they stay in step.
 const privateRe='(?i)(private|history|pack-usage|profiles|statistics|player-data|savegame|secrets|credential)';assert.ok(ps.includes("$relative -match '"+privateRe+"'"),'updater private-name filter changed: update this test');
 const allowed=rel=>{if(!/^[A-Za-z0-9_. ()&/-]+$/.test(rel)||/(^|\/)\.{1,2}(\/|$)/.test(rel))return false;const parts=rel.split('/');if(['voice','data'].includes(parts[0]))return false;if(parts.length>1&&!['dialogue','games','assets','avatars','cosmetics','dev-tools'].includes(parts[0]))return false;if(/(private|history|pack-usage|profiles|statistics|player-data|savegame|secrets|credential)/i.test(rel))return false;return parts.length===1?/\.(js|cjs|mjs|html|css|ps1|bat|xaml|py)$/i.test(rel):/\.(js|cjs|mjs|html|css|json|png|jpg|jpeg|webp|svg|ico|wav|mp3|ogg|woff2|txt|md)$/i.test(rel)};
 const seen=new Set(),todo=['server.js','launcher-server.js','launcher-inventory.js'];
 while(todo.length){const rel=todo.pop();if(seen.has(rel))continue;seen.add(rel);const src=fs.readFileSync(path.join(__dirname,rel),'utf8');for(const m of src.matchAll(/require\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)){let r=path.posix.normalize(path.posix.join(path.posix.dirname(rel),m[1]));if(!/\.(c?js|json)$/.test(r))r+='.js';if(fs.existsSync(path.join(__dirname,r)))todo.push(r)}}
 const skipped=[...seen].filter(r=>!allowed(r));assert.deepEqual(skipped,[],'updater would skip: '+skipped.join(', '));assert.ok(seen.has('family-roles.js'));});
