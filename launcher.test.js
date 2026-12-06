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
