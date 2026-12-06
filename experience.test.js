'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createRoom,createServer}=require('./server'),{defaultVoices,voices}=require('./voice-engine');
test('presenter assignments are local-admin only',()=>{
 const room=createRoom(Date.now,{fast:true});
 try{const h=room.join({role:'host',name:'H'}),p=room.join({role:'player',name:'P'});
 assert.notEqual(defaultVoices.fortunes,defaultVoices.stupidity);assert.ok(voices.some(v=>v.id===defaultVoices.fortunes));
 assert.throws(()=>room.action(p.token,{type:'voiceChoice',value:'bf_emma'}),/Only the party host/);
 assert.throws(()=>room.action(h.token,{type:'voiceChoice',value:'bf_emma'}),/local Voice Studio only/);
 assert.equal(room.state(p.token).voiceChoices.fortunes,defaultVoices.fortunes);assert.equal(room.state(p.token).voiceChoices.stupidity,defaultVoices.stupidity);
 assert.throws(()=>room.action(h.token,{type:'voiceChoice',value:'invalid'}),/local Voice Studio only/);
 }finally{room.close();}
});
test('Survey host wait and one authoritative action window for the active player',()=>{
 const room=createRoom(Date.now,{fast:true});
 try{const h=room.join({role:'host',name:'Host'});room.action(h.token,{type:'hostPlays',value:false});
 const tv=room.join({role:'tv',name:'TV'}),ps=Array.from({length:4},(_,i)=>room.join({role:'player',name:'P'+i}));
 room.action(h.token,{type:'matchStart',value:{length:'quick',pacing:false,voice:false,sound:false,teams:'manual',teamById:Object.fromEntries(ps.map((p,i)=>[p.state.self.id,i%2]))}});
 assert.equal(room.state(tv.token).match.waitingForHost,true);
 function cmd(d,type,value){const m=room.state(d.token).match;return room.action(d.token,{type:'matchCommand',value:{type,value,matchId:m.id,serial:m.serial,phase:m.phase,round:m.round,finaleIndex:m.finaleIndex}});}
 cmd(h,'beginShow');const g=room.testState(),device=i=>ps.find(p=>p.state.self.id===g.roster[i].id);
 const active=device(g.nominees[0]),other=device(g.nominees[1]),spectator=ps.find(p=>!g.nominees.includes(g.roster.findIndex(r=>r.id===p.state.self.id)));
 const a=room.state(active.token).match;assert.ok(a.actionWindow);assert.equal(a.actionWindow,room.state(active.token).match.actionWindow);
 assert.equal(room.state(spectator.token).match.actionWindow,null);assert.equal(room.state(tv.token).match.actionWindow,null);assert.equal(room.state(tv.token).match.waitingForHost,false);
 cmd(active,'buzz');assert.notEqual(room.state(active.token).match.actionWindow,a.actionWindow);assert.equal(room.state(other.token).match.actionWindow,null);
 }finally{room.close();}
});
test('voice endpoint allows host preview, rejects unauthorised player and arbitrary cue',async t=>{
 const received=[],voice={available:true,synthesize:async(text,id)=>{received.push({text,id});return Buffer.from('RIFF test');},close(){}};
 const room=createRoom(),server=createServer(room,{voice});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(r));});
 const base='http://127.0.0.1:'+server.address().port,h=room.join({role:'host',name:'H'}),p=room.join({role:'player',name:'P'});
 const req=(d,url)=>fetch(base+url,{headers:{Authorization:'Bearer '+d.token}});
 assert.equal((await req(p,'/api/voice?preview=1')).status,403);
 const res=await req(h,'/api/voice?preview=1&text=not-authorised');assert.equal(res.status,200);await res.arrayBuffer();assert.equal(received[0].id,'bm_george');assert.ok(!received[0].text.includes('not-authorised'));
 assert.equal((await req(h,'/api/voice?match=unknown&cue=99')).status,403);
});
