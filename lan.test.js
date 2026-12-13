'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createRoom,createServer}=require('./server');
test('three devices, authoritative selection, votes, reactions, roles and reconnect',()=>{
  let time=100000;
  const room=createRoom(()=>time);
  const tv=room.join({role:'tv',name:'TV'}), host=room.join({role:'host',name:'Host',avatar:'🦊'}), player=room.join({role:'player',name:'Player',avatar:'🐼'});
  assert.equal(room.state(tv.token).roster.length,2);
  assert.equal(room.state(player.token).screenCount,1);
  assert.throws(()=>room.join({role:'host',name:'Duplicate'}),/already exists/);
  assert.throws(()=>room.action(player.token,{type:'game',value:'journey'}),/Only the party host/);
  room.action(host.token,{type:'game',value:'journey'});
  assert.equal(room.state(tv.token).selectedGame,'journey');
  assert.throws(()=>room.action(player.token,{type:'vote',game:'fortunes',value:'yes'}),/changed/);
  room.action(player.token,{type:'vote',game:'journey',value:'yes'});
  assert.equal(room.state(tv.token).votes.journey[player.state.self.id],'yes');
  assert.throws(()=>room.action(tv.token,{type:'vote',game:'journey',value:'yes'}),/contestants/);
  room.action(player.token,{type:'emote',value:'🎉'});
  assert.equal(room.state(host.token).reactions[player.state.self.id].kind,'🎉');
  room.action(host.token,{type:'bots',value:6});
  assert.equal(room.state(tv.token).roster.length,8);
  assert.throws(()=>room.join({role:'player',name:'Full'}),/full/);
  room.action(host.token,{type:'hostPlays',value:false});
  assert.equal(room.state(tv.token).roster[0].contestant,false);
  time+=2000;
  assert.deepEqual(room.state(tv.token).reactions,{});
  time+=16000;
  assert.equal(room.state(tv.token).roster.find(x=>x.id===player.state.self.id).online,false);
  assert.equal(room.state(player.token).self.id,player.state.self.id);
  assert.equal(room.state(tv.token).roster.find(x=>x.id===player.state.self.id).online,true);
  room.action(player.token,{type:'leave'});
  assert.equal(room.state(tv.token).roster.length,7);
  assert.throws(()=>room.state(player.token),/expired/);
});
test('HTTP clients share a server and cannot impersonate a host',async t=>{
  const server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve));});
  const base='http://127.0.0.1:'+server.address().port;
  async function post(route,body,token){
    const res=await fetch(base+'/api/'+route,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
    return {status:res.status,body:await res.json()};
  }
  const host=(await post('join',{name:'Host',role:'host'})).body;
  const tv=(await post('join',{name:'TV',role:'tv'})).body;
  const player=(await post('join',{name:'Player',role:'player'})).body;
  assert.equal((await post('action',{type:'game',value:'bingo'},player.token)).status,403);
  assert.equal((await post('action',{type:'game',value:'bingo'},host.token)).status,200);
  const res=await fetch(base+'/api/state',{headers:{Authorization:'Bearer '+tv.token}});
  const snapshot=await res.json();
  assert.equal(snapshot.selectedGame,'bingo');
  assert.equal(snapshot.roster.length,2);
  assert.equal(JSON.stringify(snapshot).includes(host.token),false);
  assert.equal((await fetch(base+'/api/state')).status,401);
  const html=await (await fetch(base)).text();
  assert.match(html,/<script src="\/lan-client\.js"><\/script>/);
  assert.ok(!html.includes('Name something people forget to pack on holiday.'));
  assert.ok(!html.includes('A colour in a rainbow.'));
  assert.equal((await fetch(base+'/lan-client.js')).status,200);
  assert.equal((await fetch(base+'/server.js')).status,404);
});

test('eight separate player devices plus a non-playing host and TV',()=>{
  const room=createRoom();
  const host=room.join({name:'Host screen',role:'host'});
  room.action(host.token,{type:'hostPlays',value:false});
  const tv=room.join({name:'TV',role:'tv'});
  const devices=Array.from({length:8},(_,i)=>room.join({name:'Player '+(i+1),role:'player'}));
  assert.equal(new Set(devices.map(d=>d.state.self.id)).size,8);
  assert.equal(room.state(tv.token).roster.filter(p=>p.contestant).length,8);
  assert.throws(()=>room.join({name:'Ninth player',role:'player'}),/full/);
  assert.throws(()=>room.action(host.token,{type:'hostPlays',value:true}),/Eight contestants/);
  room.action(host.token,{type:'game',value:'fortunes'});
  for(const [i,d] of devices.entries())room.action(d.token,{type:'vote',game:'fortunes',value:i%2?'yes':'no'});
  const votes=room.state(tv.token).votes.fortunes;
  assert.equal(Object.keys(votes).length,8);
  assert.equal(votes[devices[0].state.self.id],'no');
  assert.equal(votes[devices[1].state.self.id],'yes');
});

function gameCmd(room,device,type,value,overrides={}){
  const snapshot=room.state(device.token),m=snapshot.match;
  assert.ok(m,'Match snapshot');
  return room.action(device.token,{type:'matchCommand',value:{matchId:m.id,phase:m.phase,serial:m.serial,round:m.round,finaleIndex:m.finaleIndex,revision:snapshot.revision,type,value,...overrides}});
}
for(const n of [2,4,6,8])test('complete main game with '+n+' independent controllers',()=>{
  const room=createRoom(Date.now,{fast:true});
  try{
    const host=room.join({name:'Host',role:'host'});
    room.action(host.token,{type:'hostPlays',value:false});
    const tv=room.join({name:'TV',role:'tv'});
    const ps=Array.from({length:n},(_,i)=>room.join({name:'Player '+i,role:'player'}));
    const teams=Object.fromEntries(ps.map((p,i)=>[p.state.self.id,i%2]));
    assert.throws(()=>room.action(ps[0].token,{type:'matchStart',value:{}}),/Only the party host/);
    room.action(host.token,{type:'game',value:'fortunes'});
    room.action(host.token,{type:'matchStart',value:{length:'quick',pacing:false,sound:false,voice:false,finale:false,teams:'manual',teamById:teams}});
    const g=room.testState(),byIndex=i=>ps.find(p=>p.state.self.id===g.roster[i].id);
    assert.equal(room.state(tv.token).match.playerIndex,-1);
    assert.equal(room.state(ps[0].token).match.team,null);
    assert.equal(room.state(ps[1].token).match.team,null);
    assert.doesNotMatch(room.state(ps[0].token).match.html,/Test as player/);
    assert.throws(()=>gameCmd(room,tv,'beginShow'),/display only/);
    gameCmd(room,host,'beginShow');
    assert.equal(room.state(ps[0].token).match.team,0);
    assert.equal(room.state(ps[1].token).match.team,1);
    for(let r=0;r<3;r++){
      assert.equal(g.phase,'buzz');
      const first=g.nominees[0],other=g.nominees[1];
      if(n>2){const spectator=ps.find(p=>!g.nominees.includes(g.roster.findIndex(x=>x.id===p.state.self.id)));assert.throws(()=>gameCmd(room,spectator,'buzz'),/not an active buzzer/);}
      const old=room.state(byIndex(first).token).match;
      const question=g.questions[g.r],hidden=question.a[0][0];
      assert.ok(!room.state(tv.token).match.html.includes(hidden));
      gameCmd(room,byIndex(first),'buzz');
      assert.throws(()=>gameCmd(room,byIndex(other),'buzz',null,{serial:old.serial,phase:old.phase}),/moved on/);
      assert.throws(()=>gameCmd(room,byIndex(other),'guess','wrong'),/not your turn/);
      gameCmd(room,byIndex(first),'guess',hidden);
      assert.equal(g.phase,'choice');
      gameCmd(room,byIndex(g.actor),'choice',false);
      while(g.phase==='play'){
        const idx=question.a.findIndex((a,i)=>!g.opened.includes(i));
        gameCmd(room,byIndex(g.actor),'guess',question.a[idx][0]);
      }
      assert.equal(g.phase,'roundEnd');
      assert.throws(()=>gameCmd(room,ps[0],'nextRound'),/Only the party host/);
      gameCmd(room,host,'revealRest');
      gameCmd(room,host,'nextRound');
    }
    assert.equal(g.phase,'finish');
    const results=room.state(host.token).results;
    assert.equal(results.length,1);
    assert.equal(results[0].players.length,n);
    assert.equal(results[0].winner,0);
    gameCmd(room,host,'return');
    assert.equal(room.state(tv.token).match,null);
    assert.equal(room.state(ps[0].token).results.length,1);
  }finally{room.close();}
});
test('Big Money private answers and full match result',async()=>{
  const room=createRoom(Date.now,{fast:true});
  try{
    const host=room.join({role:'host',name:'Host'});
    room.action(host.token,{type:'hostPlays',value:false});
    const tv=room.join({role:'tv',name:'TV'});
    const ps=Array.from({length:4},(_,i)=>room.join({role:'player',name:'Player '+i}));
    room.action(host.token,{type:'game',value:'fortunes'});
    room.action(host.token,{type:'matchStart',value:{length:'quick',pacing:false,voice:false,sound:false,teams:'manual',teamById:Object.fromEntries(ps.map((p,i)=>[p.state.self.id,i%2]))}});
    const g=room.testState(),byIndex=i=>ps.find(p=>p.state.self.id===g.roster[i].id);
    gameCmd(room,host,'beginShow');
    // A complete main game, Blue answers every board.
    for(let r=0;r<3;r++){
      gameCmd(room,byIndex(g.nominees[0]),'buzz');
      gameCmd(room,byIndex(g.actor),'guess',g.questions[g.r].a[0][0]);
      gameCmd(room,byIndex(g.actor),'choice',false);
      while(g.phase==='play')gameCmd(room,byIndex(g.actor),'guess',g.questions[g.r].a.find((a,i)=>!g.opened.includes(i))[0]);
      gameCmd(room,host,'nextRound');
    }
    assert.equal(g.phase,'finaleSetup');
    gameCmd(room,host,'beginFinale');
    for(let r=0;r<5;r++){
      assert.equal(g.phase,'finalePlay');
      const [a,b]=g.finale.players, first=byIndex(a),second=byIndex(b);
      const secret='PRIVATE-'+r+'-ANSWER';
      const loser=ps.find(p=>!g.finale.players.includes(g.roster.findIndex(x=>x.id===p.state.self.id)));
      assert.throws(()=>gameCmd(room,loser,'finaleAnswer','Cheat'),/not a finalist/);
      gameCmd(room,first,'finaleAnswer',secret);
      assert.ok(!JSON.stringify(room.state(second.token).match).includes(secret));
      assert.ok(!JSON.stringify(room.state(tv.token).match).includes(secret));
      assert.throws(()=>gameCmd(room,first,'finaleAnswer','Second try'),/already locked/);
      gameCmd(room,second,'finaleAnswer',g.finale.questions[r].a[0][0]);
    }
    assert.equal(g.phase,'finaleReveal');
    const until=Date.now()+5000;
    while(g.phase==='finaleReveal'&&Date.now()<until){await new Promise(r=>setTimeout(r,20));room.state(tv.token);}
    assert.equal(g.phase,'finaleResult');
    gameCmd(room,host,'finishMatch');
    assert.equal(g.phase,'finish');
    assert.equal(room.state(host.token).results[0].players.length,4);
    gameCmd(room,host,'return');
  }finally{room.close();}
});
test('human presenter review is private; wrong-team steal inputs are rejected',()=>{
  const room=createRoom(Date.now,{fast:true});
  try{
    const host=room.join({role:'host',name:'Presenter'});room.action(host.token,{type:'hostPlays',value:false});
    const tv=room.join({role:'tv',name:'TV'});
    const a=room.join({role:'player',name:'Blue'}),b=room.join({role:'player',name:'Red'});
    room.action(host.token,{type:'game',value:'fortunes'});
    room.action(host.token,{type:'matchStart',value:{length:'quick',pacing:false,voice:false,sound:false,host:'human',presenterId:host.state.self.id,approval:'manual',teams:'manual',teamById:{[a.state.self.id]:0,[b.state.self.id]:1}}});
    const g=room.testState();gameCmd(room,host,'beginShow');gameCmd(room,a,'buzz');
    gameCmd(room,a,'guess','Unmatched answer');
    assert.equal(g.phase,'review');
    assert.match(room.state(host.token).match.html,/PRIVATE ADMIN REVIEW/);
    assert.doesNotMatch(room.state(tv.token).match.html,/PRIVATE ADMIN REVIEW/);
    assert.throws(()=>gameCmd(room,b,'review',0),/designated presenter/);
    gameCmd(room,host,'review',0);
    assert.equal(g.phase,'choice');
    gameCmd(room,a,'choice',false);
    for(let i=0;i<3;i++){gameCmd(room,a,'guess','Wrong answer '+i);gameCmd(room,host,'review',-1);}
    assert.equal(g.phase,'steal');
    assert.throws(()=>gameCmd(room,a,'suggest','Wrong team'),/cannot suggest/);
    gameCmd(room,b,'suggest',g.questions[g.r].a[1][0]);
    assert.throws(()=>gameCmd(room,a,'lock',0),/not your turn/);
    gameCmd(room,b,'lock',0);gameCmd(room,host,'review',1);
    assert.equal(g.phase,'roundEnd');
  }finally{room.close();}
});

test('one real phone plus one bot with paced presentation and mid-match reconnect',async()=>{
  const room=createRoom(Date.now,{fast:true});
  try{
    const host=room.join({role:'host',name:'Host'});
    room.action(host.token,{type:'hostPlays',value:false});
    const phone=room.join({role:'player',name:'Phone'});
    room.action(host.token,{type:'bots',value:1});
    room.action(host.token,{type:'game',value:'fortunes'});
    room.action(host.token,{type:'matchStart',value:{length:'quick',pacing:true,voice:false,sound:false,teams:'manual',teamById:{[phone.state.self.id]:0,'bot-0':1}}});
    const g=room.testState();
    gameCmd(room,host,'beginShow');
    assert.equal(g.phase,'presentation');
    const end=Date.now()+4000;
    // A bot will win the first buzz in the accelerated test. Let it take its turn.
    while(!['face1','face2','choice','play','steal','roundEnd'].includes(g.phase)&&Date.now()<end){
      await new Promise(r=>setTimeout(r,5));
      room.state(phone.token);
    }
    assert.notEqual(g.phase,'intro');
    assert.ok(g.stats.some(s=>s.buzzWins>0));
    const again=room.state(phone.token);
    assert.equal(again.self.id,phone.state.self.id);
    assert.equal(again.match.team,0);
    assert.ok(again.match.html.includes('Phone'));
    gameCmd(room,host,'return');
    assert.equal(room.state(phone.token).match,null);
  }finally{room.close();}
});
test('completed local history is restored on server restart and Glory totals are retained',()=>{
  const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'playbox-history-')),historyFile=path.join(dir,'history.json');
  const room=createRoom(Date.now,{fast:true,historyFile});
  try{
    const host=room.join({role:'host',name:'Host'});
    room.action(host.token,{type:'hostPlays',value:false});
    const a=room.join({role:'player',name:'Alice'}),b=room.join({role:'player',name:'Bob'});
    room.action(host.token,{type:'game',value:'fortunes'});
    room.action(host.token,{type:'matchStart',value:{length:'quick',pacing:false,sound:false,voice:false,finale:false,teams:'manual',teamById:{[a.state.self.id]:0,[b.state.self.id]:1}}});
    const g=room.testState();
    gameCmd(room,host,'beginShow');
    for(let r=0;r<3;r++){
      gameCmd(room,a,'buzz');gameCmd(room,a,'guess',g.questions[g.r].a[0][0]);gameCmd(room,a,'choice',false);
      while(g.phase==='play')gameCmd(room,a,'guess',g.questions[g.r].a.find((_,i)=>!g.opened.includes(i))[0]);
      gameCmd(room,host,'nextRound');
    }
    assert.equal(g.phase,'finish');
    gameCmd(room,host,'skipScene');
    const complete=room.state(host.token);assert.ok(complete.winner?.shown);assert.equal(complete.winner.title,'Team Purple wins!');assert.equal(complete.winner.players.length,2);assert.ok(complete.winner.replayAvailable);
    assert.throws(()=>room.action(a.token,{type:'winnerAction',value:{action:'replay',matchId:complete.match.id}}),/party host/);
    const replay=room.action(host.token,{type:'winnerAction',value:{action:'replay',matchId:complete.match.id}});assert.notEqual(replay.match.id,complete.match.id);assert.equal(room.testState().settings.length,'quick');assert.equal(replay.winner,null);
    const saved=JSON.parse(fs.readFileSync(historyFile,'utf8'));
    assert.equal(saved.length,1);assert.equal(saved[0].players.length,2);
    room.close();
    const restarted=createRoom(Date.now,{historyFile});
    try{
      const tv=restarted.join({role:'tv',name:'TV'});
      const state=restarted.state(tv.token);
      assert.equal(state.match,null);assert.equal(state.results.length,1);
      assert.equal(state.glory.find(p=>p.name==='Alice').wins,1);
      assert.equal(state.glory.find(p=>p.name==='Bob').played,1);
      assert.equal(state.results[0].winningPlayers[0].name,'Alice');
    }finally{restarted.close();}
  }finally{room.close();fs.rmSync(dir,{recursive:true,force:true});}
});

test('Survey private pack draws do not repeat or expose unrevealed content',()=>{
  const {createSurveyDeck}=require('./survey-content');
  const make=(kind,n)=>Array.from({length:n},(_,i)=>({id:kind+i,q:'PRIVATE_SYNTHETIC_'+kind+'_'+i,a:[['Token A',40,''],['Token B',25,''],['Token C',15,''],['Token D',12,''],['Token E',8,'']]}));
  const packs=[{id:'test-pack',label:'Synthetic pack',main:make('main',20),finale:make('finale',20)}];
  const deck=createSurveyDeck(packs);
  const one=deck.prepare('test-pack',5),twoQuestions=new Set(one.main.map(q=>q.q));one.commit();
  const two=deck.prepare('test-pack',5);assert.equal(two.main.length,5);assert.ok(two.main.every(q=>!twoQuestions.has(q.q)));two.commit();
  const noFinale=deck.prepare('test-pack',3,false);assert.equal(noFinale.finale.length,0);assert.equal(deck.prepare('demo',3),null);
  const room=createRoom(Date.now,{fast:true,privatePacks:packs});
  try{
    const host=room.join({role:'host',name:'Pack host'}),tv=room.join({role:'tv',name:'Pack TV'});
    room.action(host.token,{type:'bots',value:1});
    room.action(host.token,{type:'game',value:'fortunes'});
    const snap=room.action(host.token,{type:'matchStart',value:{pack:'test-pack',length:'quick',pacing:false,sound:false,voice:false}});
    assert.equal(room.testState().questions.length,3);assert.equal(room.testState().selectedFinaleQuestions.length,5);
    assert.ok(room.testState().questions.every(q=>q.q.startsWith('PRIVATE_SYNTHETIC_')));
    assert.ok(!JSON.stringify(snap).includes('PRIVATE_SYNTHETIC_'));assert.ok(!JSON.stringify(room.state(tv.token)).includes('Token A'));
    assert.equal(snap.surveyPacks.find(x=>x.id==='test-pack').main,20);
  }finally{room.close();}
});

test('LAN join QR matches independent reference matrices and prefers the home network',()=>{
  const {qrMatrix,joinOptions}=require('./lan-qr'),{createHash}=require('node:crypto');
  const hash=url=>createHash('sha256').update(qrMatrix(url).flat().map(Number).join('')).digest('hex');
  assert.equal(hash('http://192.168.1.25:8080'),'d99a22b1b1d32f4a634b28c6a189f8b47a7cb9760344d6d1190a4694e56e5190');
  assert.equal(hash('http://192.168.100.100:65535'),'55a81420d8d61176d2031a6bddce79120a096b3ec0b5565136ddcb5f50fa4326');
  const nic=(address,internal=false)=>({family:'IPv4',address,internal});
  const networks={loopback:[nic('127.0.0.1',true)],'vEthernet (WSL)':[nic('172.20.1.2')],'Wi-Fi':[nic('192.168.1.25')],Ethernet:[nic('10.0.0.5')],Other:[nic('8.8.8.8')]};
  const opts=joinOptions(8080,'127.0.0.1',networks);
  assert.equal(opts[0].url,'http://192.168.1.25:8080/join');
  assert.equal(opts.length,3);assert.ok(opts[0].image.startsWith('data:image/svg+xml,'));
  assert.equal(joinOptions(8080,'::ffff:10.0.0.5',networks)[0].url,'http://10.0.0.5:8080/join');
  assert.deepEqual(joinOptions(8080,'127.0.0.1',{lo:networks.loopback}),[]);
});

test('automatic first player host, display exclusion, transfer and reconnect grace',()=>{
 let time=1000;const room=createRoom(()=>time);
 const tv=room.join({role:'tv',name:'Display'});assert.equal(tv.state.hostOnline,false);
 const a=room.join({role:'player',name:'First'}),b=room.join({role:'player',name:'Second'}),c=room.join({role:'player',name:'Third'});
 assert.equal(a.state.self.role,'host');assert.equal(b.state.self.role,'player');assert.equal(tv.state.self.role,'tv');
 assert.throws(()=>room.action(b.token,{type:'transferHost',value:c.state.self.id}),/Only the party host/);
 time+=20000;room.state(b.token);assert.equal(room.state(tv.token).hostOnline,false);
 assert.equal(room.state(a.token).self.role,'host');
 time+=46000;room.state(b.token);assert.equal(room.state(b.token).self.role,'host');assert.equal(room.state(a.token).self.role,'player');
 room.state(c.token);room.action(b.token,{type:'transferHost',value:c.state.self.id});assert.equal(room.state(c.token).self.role,'host');
 room.action(c.token,{type:'leave'});assert.equal(room.state(a.token).self.role,'host');
 room.close();
});

test('Blob avatars are restored: shared starter colours, legacy migration and reconnect',()=>{
 const room=createRoom();
 try{
 const host=room.join({role:'player',name:'Peach',avatar:'colour:peach'});
 assert.equal(host.state.self.avatar,'colour:peach');
 assert.equal(host.state.self.role,'host');
 const duplicate=room.join({role:'player',name:'Duplicate',avatar:'colour:peach'});assert.equal(duplicate.state.self.avatar,'colour:peach');
 const player=room.join({role:'player',name:'Legacy',avatar:'🦊'});
 assert.equal(player.state.self.avatar,'colour:ginger');
 room.action(host.token,{type:'bots',value:5});
 const roster=room.state(host.token).roster;
 assert.equal(roster.length,8);assert.equal(new Set(roster.map(p=>p.id)).size,8);
 assert.equal(room.state(host.token).self.avatar,'colour:peach');
 assert.deepEqual(room.avatarAvailability().taken,[]);
 }finally{room.close();}
});

test('neutral lobby and shared live Bloobie colour changes',()=>{
 const room=createRoom(),h=room.join({role:'player',name:'Phil',avatar:'colour:purple'}),p=room.join({role:'player',name:'Player',avatar:'colour:green'}),tv=room.join({role:'tv',name:'TV'});
 assert.equal(room.state(tv.token).selectedGame,null);
 assert.throws(()=>room.action(h.token,{type:'matchStart',value:{}}),/Choose a playable game/);
 room.action(h.token,{type:'avatarColour',value:'colour:green'});assert.equal(room.state(h.token).self.avatar,'colour:green');
 assert.throws(()=>room.action(tv.token,{type:'avatarColour',value:'colour:yellow'}),/TV screens/);
 assert.throws(()=>room.action(p.token,{type:'avatarColour',value:'bad'}),/Invalid Bloobie/);
 room.action(h.token,{type:'avatarColour',value:'colour:blue'});
 assert.equal(room.state(tv.token).roster.find(x=>x.id===h.state.self.id).avatar,'colour:blue');
 room.action(p.token,{type:'avatarColour',value:'colour:purple'});
 room.action(h.token,{type:'bots',value:6});
 const r=room.state(tv.token).roster;assert.equal(new Set(r.map(x=>x.id)).size,8);
 room.action(h.token,{type:'avatarColour',value:r.find(x=>x.bot).avatar});assert.equal(room.state(h.token).self.avatar,room.state(tv.token).roster.find(x=>x.bot).avatar);
 room.action(p.token,{type:'emote',value:'😡'});assert.equal(room.state(tv.token).reactions[p.state.self.id].kind,'😡');
 room.action(h.token,{type:'game',value:'fortunes'});assert.equal(room.state(tv.token).selectedGame,'fortunes');room.close();
});

test('host-only shared setup, settings mirror and guarded guide auto advance',()=>{const room=createRoom();const h=room.join({role:'host',name:'Host'}),tv=room.join({role:'tv',name:'TV'}),p=room.join({role:'player',name:'Player'});room.action(h.token,{type:'game',value:'fortunes'});assert.throws(()=>room.action(p.token,{type:'setup',value:{game:'fortunes',screen:'menu'}}),/Only the party host/);room.action(h.token,{type:'setup',value:{game:'fortunes',screen:'settings',group:'Timers',rows:[{group:'Timers',label:'Time to answer',value:'45 seconds'}]}});assert.equal(room.state(tv.token).setup.rows[0].value,'45 seconds');assert.throws(()=>room.action(h.token,{type:'setup',value:{game:'sheep',screen:'menu'}}),/Invalid setup/);room.action(h.token,{type:'guide',value:0});let s=room.state(tv.token);assert.equal(s.setup.screen,'guide');assert.throws(()=>room.action(p.token,{type:'guideAdvance',value:{epoch:s.guideEpoch,page:0}}),/main display/);room.action(h.token,{type:'guidePause',value:true});room.action(tv.token,{type:'guideAdvance',value:{epoch:s.guideEpoch,page:0}});assert.equal(room.state(tv.token).guidePage,0);room.action(h.token,{type:'guidePause',value:false});s=room.state(tv.token);room.action(tv.token,{type:'guideAdvance',value:{epoch:s.guideEpoch,page:0}});assert.equal(room.state(tv.token).guidePage,1);room.action(tv.token,{type:'guideAdvance',value:{epoch:s.guideEpoch,page:0}});assert.equal(room.state(tv.token).guidePage,1);room.action(h.token,{type:'guide',value:null});assert.equal(room.state(tv.token).setup.screen,'menu');room.action(h.token,{type:'setup',value:null});assert.equal(room.state(tv.token).setup,null);});

test('Glory aggregates qualifying records, historical colours and consecutive champions',()=>{const {buildGlory}=require('./glory');const row=(gameId,avatar,win,cash,extra={})=>({gameId,contentMode:'full',gloryEligible:true,winner:win?0:1,winnerIds:win?['a']:['b'],players:[{id:'a',name:'Alice',team:0,avatar,stats:{winningsPence:cash}},{id:'b',name:'Bob',team:1,avatar:'colour:green',stats:{winningsPence:0}}],...extra});const d=buildGlory([row('fortunes','colour:blue',true,10000),row('fortunes','colour:orange',true,20000),row('dicebluff','colour:orange',true,0),row('fortunes','colour:blue',false,99999,{contentMode:'demo'}),row('fortunes','colour:blue',true,99999,{gloryEligible:false}),row('stupidity','colour:purple',true,5000,{recordMode:'family'}),row('sheep','colour:blue',true,2000,{contentMode:'demo'})]);assert.equal(d.all.played,4);assert.equal(d.all.players[0].cash,35000);assert.equal(d.games.fortunes.champions[0].streak,2);assert.equal(d.all.colours.find(p=>p.avatar==='colour:orange').wins,2);assert.equal(d.all.colours.find(p=>p.avatar==='colour:blue').cash,10000);assert.equal(d.all.players[0].colours.find(p=>p.avatar==='colour:orange').wins,2);assert.equal(d.all.players[0].colours.find(p=>p.avatar==='colour:blue').cash,10000);assert.equal(d.games.sheep.played,0);assert.ok(d.games.fortunes.news.some(x=>x.includes('consecutive')));});
test('setup readiness is host-visible, gates setup launch and resets on selection',()=>{const room=createRoom(),h=room.join({role:'host',name:'Host'}),p=room.join({role:'player',name:'Player'}),tv=room.join({role:'tv',name:'TV'});room.action(h.token,{type:'game',value:'fortunes'});assert.throws(()=>room.action(p.token,{type:'ready',value:true}),/during setup/);room.action(h.token,{type:'setup',value:{game:'fortunes',screen:'menu'}});assert.equal(room.state(h.token).setup.canStart,false);assert.throws(()=>room.action(h.token,{type:'matchStart',value:{}}),/Waiting for all contestants/);room.action(p.token,{type:'ready',value:true});assert.equal(room.state(h.token).setup.canStart,true);assert.deepEqual(room.state(h.token).ready,[p.state.self.id]);assert.throws(()=>room.action(tv.token,{type:'ready',value:true}),/contestants/);room.action(h.token,{type:'game',value:'sheep'});assert.deepEqual(room.state(h.token).ready,[]);});

test('persistent player ID survives rename, recovery and server restart, with historical colour and cash unchanged',t=>{const fs=require('node:fs'),os=require('node:os'),path=require('node:path');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-identity-')),historyFile=path.join(dir,'history.json');t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));fs.writeFileSync(historyFile,JSON.stringify([{gameId:'dicebluff',contentMode:'full',winnerIds:['old'],players:[{id:'old',name:'Phil',avatar:'colour:blue',stats:{winningsPence:12300}}]}]));const room=createRoom(Date.now,{historyFile});const h=room.join({role:'player',name:'Phil',avatar:'colour:orange'});const {profileId,profileKey}=h.state.self;assert.match(profileId,/^[a-f0-9]{32}$/);assert.ok(profileKey);assert.equal(h.state.familyGlory.all.players[0].key,profileId);const p=room.join({role:'player',name:'Friend'});room.action(h.token,{type:'renamePlayer',value:'Philip'});let s=room.state(p.token);assert.equal(s.familyGlory.all.players[0].name,'Philip');assert.equal(s.familyGlory.all.players[0].cash,12300);assert.equal(s.familyGlory.all.colours[0].avatar,'colour:blue');assert.equal(s.familyGlory.games.dicebluff.champions[0].name,'Philip');assert.ok(s.familyGlory.games.dicebluff.news.some(n=>n.includes('Philip')));assert.ok(!JSON.stringify(s).includes(profileKey));assert.throws(()=>room.action(p.token,{type:'renamePlayer',value:'Philip'}),/belongs to another player/);room.action(h.token,{type:'leave'});const recovered=room.join({role:'player',name:'Phil',profileKey});assert.equal(recovered.state.self.profileId,profileId);assert.equal(recovered.state.self.name,'Philip');const restarted=createRoom(Date.now,{historyFile});assert.throws(()=>restarted.join({role:'player',name:'Philip'}),/recovery key/);const again=restarted.join({role:'player',name:'Phil',profileKey});assert.equal(again.state.self.profileId,profileId);assert.equal(again.state.familyGlory.all.players[0].name,'Philip');assert.equal(again.state.familyGlory.all.players[0].cash,12300);});

test('explicit base colour stays independent of cosmetic appearance',()=>{const {buildGlory}=require('./glory');const data=buildGlory([{gameId:'dicebluff',contentMode:'full',winnerIds:['p'],players:[{id:'p',profileId:'stable',name:'Phil',avatar:'pattern:spots',baseColour:'colour:orange',stats:{winningsPence:300}}]}]);assert.equal(data.all.colours[0].avatar,'colour:orange');assert.equal(data.all.players[0].colours[0].cash,300);});

test('shared results use declared winners rather than highest cash and preserve ties',()=>{const {summaryFor}=require('./winner-results');const rows=[{id:'a',name:'A',avatar:'colour:blue',stats:{winningsPence:100}},{id:'b',name:'B',avatar:'colour:red',stats:{winningsPence:200}},{id:'c',name:'C',avatar:'colour:green',stats:{winningsPence:0}}];const r={gameId:'dicebluff',matchId:'x',winnerIds:['a'],players:rows};const m={id:'x',gameId:'dicebluff',done:true};assert.equal(summaryFor(m,[r]).title,'A wins!');assert.deepEqual(summaryFor(m,[r]).winners,['a']);assert.equal(summaryFor({...m,done:false},[r]),null);assert.equal(summaryFor({...m,ceremonyReady:false},[r]),null);assert.equal(summaryFor(m,[{...r,winnerIds:['a','c']}]).title,'Joint winners!');assert.equal(summaryFor(m,[{...r,winnerIds:[]}]).title,'No winner this time');});

test('private profile recovery rotates session and preserves sole host and active match',()=>{let now=1000;const room=createRoom(()=>now,{fast:true});try{const h=room.join({role:'player',name:'Recovery host',avatar:'colour:orange'}),id=h.state.self.id,key=h.state.self.profileKey;room.action(h.token,{type:'game',value:'fortunes'});assert.throws(()=>room.join({role:'player',name:'Recovery host'}),/recovery key/);const restored=room.join({role:'player',name:'Recovery host',profileKey:key,avatar:'colour:blue'});assert.notEqual(restored.token,h.token);assert.equal(restored.state.self.id,id);assert.equal(restored.state.self.role,'host');assert.equal(restored.state.self.avatar,'colour:orange');assert.equal(restored.state.selectedGame,'fortunes');assert.throws(()=>room.state(h.token),/Session expired/);room.action(restored.token,{type:'bots',value:1});const start=room.action(restored.token,{type:'matchStart',value:{length:'quick',pacing:false,voice:false,sound:false}});now+=16000;const again=room.join({role:'player',name:'Recovery host',profileKey:key});assert.equal(again.state.match.id,start.match.id);assert.equal(again.state.self.id,id);assert.equal(again.state.self.role,'host');assert.throws(()=>room.state(restored.token),/Session expired/);assert.equal(again.state.roster.filter(p=>p.id===id).length,1);}finally{room.close();}});

test('simple join allows shared colours and preserves profile colour without exposing a claimed identity',()=>{const room=createRoom(Date.now,{fast:true});try{const a=room.join({role:'player',name:'Phil',avatar:'colour:orange',simpleJoin:true});const b=room.join({role:'player',name:'Phil',avatar:'colour:orange',simpleJoin:true});assert.notEqual(a.state.self.profileId,b.state.self.profileId);assert.equal(a.state.self.avatar,b.state.self.avatar);assert.equal(b.state.self.name,'Phil (2)');room.action(a.token,{type:'leave'});const restored=room.join({role:'player',name:'Phil',avatar:'colour:blue',profileKey:a.state.self.profileKey,simpleJoin:true});assert.equal(restored.state.self.avatar,'colour:orange');assert.equal(restored.state.self.profileId,a.state.self.profileId);}finally{room.close();}});

test('administrator merge retains the canonical ID and old recovery keys without duplicating live devices',()=>{const room=createRoom(Date.now,{fast:true});try{const a=room.join({role:'player',name:'Phil',simpleJoin:true});const b=room.join({role:'player',name:'Phil',simpleJoin:true});const source=b.state.self.profileId,target=a.state.self.profileId;assert.throws(()=>room.deviceAdminAction({action:'merge',source,target}),/Remove one/);room.deviceAdminAction({action:'kick',id:b.state.self.id});const merged=room.deviceAdminAction({action:'merge',source,target});assert.equal(merged.profiles.length,1);assert.ok(!JSON.stringify(merged).includes(a.state.self.profileKey));const resumed=room.join({role:'player',name:'Phil (2)',profileKey:b.state.self.profileKey,simpleJoin:true});assert.equal(resumed.state.self.profileId,target);assert.equal(resumed.state.self.id,a.state.self.id);assert.equal(resumed.state.self.role,'host');assert.throws(()=>room.state(a.token),/Session expired/);}finally{room.close();}});

test('players choose their own balanced Survey teams before start',()=>{const room=createRoom(Date.now,{fast:true});try{const h=room.join({role:'host',name:'Host'}),a=room.join({role:'player',name:'Alice'}),b=room.join({role:'player',name:'Ben'}),z=room.join({role:'player',name:'Zoe'});room.action(h.token,{type:'game',value:'fortunes'});room.action(h.token,{type:'setup',value:{game:'fortunes',screen:'menu',teamMode:'players'}});for(const p of [h,a])room.action(p.token,{type:'pickTeam',value:0});assert.throws(()=>room.action(b.token,{type:'pickTeam',value:0}),/team is full/);for(const p of [b,z])room.action(p.token,{type:'pickTeam',value:1});for(const p of [a,b,z])room.action(p.token,{type:'ready',value:true});assert.equal(room.state(h.token).setup.canStart,true);room.action(h.token,{type:'matchStart',value:{teams:'players',voice:false,pacing:false,length:'quick'}});assert.deepEqual(room.testState().roster.map(p=>p.team).sort(),[0,0,1,1]);}finally{room.close()}});

test('Adventure shared results wait for explicit host advance after the podium',()=>{const {summaryFor}=require('./winner-results');const row={gameId:'avalie',matchId:'a',winnerIds:['p'],players:[{id:'p',name:'Phil',stats:{winningsPence:30000}}]},m={id:'a',gameId:'avalie',done:true,finalResults:false};assert.equal(summaryFor(m,[row]),null);assert.equal(summaryFor({...m,finalResults:true},[row]).title,'Phil wins!');assert.equal(summaryFor({...m,done:false,finalResults:true},[row]),null);});

 test('Shared party controls authorize host, accept pause requests, save an early Survey end once, and abandon without new records',()=>{const room=createRoom(Date.now,{fast:true});try{const h=room.join({role:'host',name:'Host'}),p=room.join({role:'player',name:'Player'}),tv=room.join({role:'tv',name:'TV'});const start=()=>{room.action(h.token,{type:'game',value:'fortunes'});return room.action(h.token,{type:'matchStart',value:{voice:false,pacing:false,length:'quick'}})};let m=start().match;const control=(dev,action)=>room.action(dev.token,{type:'partyControl',value:{matchId:m.id,action}});const v=room.state(h.token).match;room.action(h.token,{type:'matchCommand',value:{matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex,type:'beginShow'}});assert.throws(()=>control(p,'finish'),/Host only/);assert.throws(()=>control(tv,'pause'),/Active player/);control(p,'requestPause');assert.equal(room.state(h.token).pauseRequest.name,'Player');control(p,'pause');assert.equal(room.state(h.token).match.paused,true);assert.throws(()=>control(p,'pause'),/Host only/);control(h,'pause');assert.equal(room.state(h.token).match.paused,false);room.testState().scores=[80,40];control(h,'finish');assert.equal(room.state(h.token).results.length,1);assert.equal(room.state(h.token).results[0].players.reduce((n,p)=>n+p.stats.winningsPence,0),12000);control(h,'finish');assert.equal(room.state(h.token).results.length,1);control(h,'abandon');m=start().match;control(h,'abandon');assert.equal(room.state(h.token).results.length,1);assert.throws(()=>room.action(p.token,{type:'kickParty',value:h.state.self.id}),/Host only/);room.action(h.token,{type:'kickParty',value:p.state.self.id});assert.throws(()=>room.state(p.token),/Session expired/);}finally{room.close()}});

test('Mystery box free gift persists; only the owner can spend or equip unlocked cosmetics',()=>{const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'papb-box-')),historyFile=path.join(dir,'history.json');try{let room=createRoom(Date.now,{historyFile,fast:true}),h=room.join({role:'host',name:'Collector'}),tv=room.join({role:'tv',name:'TV'});const w=h.state.self.wardrobe;assert.equal(w.free,true);assert.equal(w.available,0);assert.equal(w.owned.length,6);assert.equal(tv.state.self.wardrobe,null);assert.throws(()=>room.action(tv.token,{type:'bloobieBox',value:{revision:0,request:'request-1'}}),/Player only/);const value={revision:w.revision,request:'request-1'},next=room.action(h.token,{type:'bloobieBox',value}).self.wardrobe;assert.equal(next.free,false);assert.equal(next.owned.length,7);assert.equal(next.available,0);assert.deepEqual(room.action(h.token,{type:'bloobieBox',value}).self.wardrobe,next);assert.throws(()=>room.action(h.token,{type:'bloobieBox',value:{revision:next.revision,request:'request-2'}}),/£1,000/);assert.throws(()=>room.action(h.token,{type:'bloobieEquip',value:{slot:'glow',value:'glow:unknown',revision:next.revision}}),/not unlocked/);assert.equal(room.state(tv.token).roster[0].bloobie.pattern,'pattern:plain');assert.equal(room.state(tv.token).roster[0].wardrobe,undefined);room.close();room=createRoom(Date.now,{historyFile,fast:true});const re=room.join({role:'player',name:'Collector',profileKey:h.state.self.profileKey});assert.deepEqual(re.state.self.wardrobe,next);assert.equal(room.action(re.token,{type:'bloobieReact',value:'jump'}).reactions[re.state.self.id].shared,true);assert.throws(()=>room.action(re.token,{type:'bloobieReact',value:'unknown'}),/Equip/);room.close();}finally{fs.rmSync(dir,{recursive:true,force:true})}});

test('Paid boxes subtract only wallet money, including imported history; stale purchases do not spend twice',()=>{const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'papb-paid-box-')),historyFile=path.join(dir,'history.json');fs.writeFileSync(historyFile,JSON.stringify([{gameId:'dicebluff',contentMode:'full',winnerIds:['old'],players:[{id:'old',name:'Collector',avatar:'colour:blue',stats:{winningsPence:250000}}]},{gameId:'dicebluff',contentMode:'demo',winnerIds:['old'],players:[{id:'old',name:'Collector',avatar:'colour:blue',stats:{winningsPence:900000}}]}]));try{const room=createRoom(Date.now,{historyFile,fast:true}),h=room.join({role:'host',name:'Collector'});let w=h.state.self.wardrobe;assert.equal(w.lifetime,250000);assert.equal(w.available,250000);const buy=(request,revision)=>room.action(h.token,{type:'bloobieBox',value:{request,revision}});assert.equal(w.gifts,0);assert.equal(w.free,true);w=buy('paid-gift',w.revision).self.wardrobe;assert.equal(w.available,250000);assert.equal(w.free,false);const rev=w.revision,r=buy('paid-one',rev);w=r.self.wardrobe;assert.equal(w.available,150000);assert.equal(w.lifetime,250000);assert.equal(r.familyGlory.all.players[0].cash,250000);assert.throws(()=>buy('stale-box',rev),/wardrobe changed/);assert.deepEqual(buy('paid-one',rev).self.wardrobe,w);w=buy('paid-two',w.revision).self.wardrobe;assert.equal(w.available,50000);assert.throws(()=>buy('paid-three',w.revision),/£1,000/);assert.equal(room.state(h.token).familyGlory.all.players[0].cash,250000);room.close()}finally{fs.rmSync(dir,{recursive:true,force:true})}});

test('Adventure final results reconcile all rewards and include awards even without recorded family history',()=>{const A=require('./adventure-engine'),{summaryFor}=require('./winner-results');const game=A.create({board:'capybara',players:[{id:'a',name:'A'},{id:'b',name:'B'}],procedural:true});const v=game.view();v.phase='done';v.podium=['a'];v.players[0].pos=v.b.size;v.players[0].treats=2;v.players[0].stats.jackpots=2;v.golden.claimedBy='a';v.golden.bonus=75;v.treatClaimed='a';const summary=summaryFor({id:'test',gameId:'avalie',done:true,finalResults:true,adventure:v},[]);assert.equal(summary.winners[0],'a');assert.ok(summary.awards.length);for(const p of summary.players)assert.equal(Object.values(p.breakdown).reduce((a,b)=>a+b,0),p.cash);assert.equal(summary.players[0].treatCount,2);assert.equal(summary.players[0].breakdown.golden,7500);});

test('Fortune Wheel prototype: demo privacy, authoritative spins, turn permissions, save, and cash banking',()=>{const {createFortuneWheel,DEMO,WHEEL}=require('./fortune-wheel-lan');let t=0;const a=createFortuneWheel({now:()=>t,rng:()=>0,fast:true});const ps=[{id:'a',name:'A',role:'host',online:true,contestant:true},{id:'b',name:'B',role:'player',online:true,contestant:true}],tv={id:'tv',role:'tv'};a.start(ps,{rounds:3});t=5;a.tick();let v=a.view(ps[0],true);assert.equal(v.phase,'choose');assert.equal(v.wheelGame.masked.includes('_'),true);assert.equal(JSON.stringify(v).includes(a.testState().puzzles[0][1]),false);const cmd=(m,type,value)=>{const x=a.view(m,true);return a.command(m,{type,value,matchId:x.id,serial:x.serial,phase:x.phase});};assert.throws(()=>cmd(ps[1],'fwSpin'));assert.throws(()=>cmd(tv,'fwSpin'));cmd(ps[0],'fwSpin');assert.equal(a.view(tv,true).wheelGame.spin.value,WHEEL[0]);t+=10;a.tick();assert.equal(a.view(ps[0],true).phase,'letter');const answer=a.testState().puzzles[0][1],c=[...answer].find(x=>/[B-DF-HJ-NP-TV-Z]/.test(x));cmd(ps[0],'fwLetter',c);const cash=a.view(ps[0],true).wheelGame.players[0].roundCash;assert.ok(cash>0);const saved=a.checkpoint();a.restore(saved);assert.equal(a.view(ps[0],true).wheelGame.players[0].roundCash,cash);cmd(ps[0],'fwSolve',answer);assert.equal(a.view(tv,true).phase,'roundEnd');assert.equal(a.view(tv,true).wheelGame.players[0].cash,Math.max(cash,100));cmd(ps[0],'finishEarly');assert.equal(a.view(tv,true).ceremonyResult.gloryEligible,false);assert.deepEqual(a.view(tv,true).ceremonyResult.winnerIds,['a']);});
test('Fortune Wheel replaces Dice Bluff in live room selection and can start a LAN match',()=>{const room=createRoom(Date.now,{fast:true}),h=room.join({role:'host',name:'Host'}),p=room.join({role:'player',name:'Player'}),tv=room.join({role:'tv',name:'TV'});assert.throws(()=>room.action(h.token,{type:'game',value:'dicebluff'}),/Unknown game/);room.action(h.token,{type:'game',value:'fortunewheel'});room.action(h.token,{type:'matchStart',value:{rounds:3}});assert.equal(room.state(tv.token).match.gameId,'fortunewheel');assert.equal(room.state(p.token).match.settings.contentMode,'demo');});

test('local Sheep farm PNG allowlist serves all approved assets, rejects unrelated files',async t=>{
 const fs=require('node:fs'),path=require('node:path'),dir=path.join(__dirname,'assets','sheep');
 const names=['farm-background',...['large','medium','small','compact'].flatMap(s=>['standard','premium'].flatMap(kind=>[s+'-'+kind,s+'-'+kind+'-north',s+'-'+kind+'-south'])),'shelter','water-trough','hay-bale','wildflowers','unapproved-test-fixture'];
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64'),created=[];
 fs.mkdirSync(dir,{recursive:true});for(const name of names){const f=path.join(dir,name+'.png');if(!fs.existsSync(f)){fs.writeFileSync(f,png);created.push(f);}}
 t.after(()=>{for(const f of created)fs.rmSync(f,{force:true});});
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(r));});
 const base='http://127.0.0.1:'+server.address().port+'/assets/sheep/';
 for(const name of names.slice(0,-1)){const r=await fetch(base+name+'.png');assert.equal(r.status,200,name);assert.equal(r.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync(path.join(dir,name+'.png')));const tag=r.headers.get('etag');assert.ok(tag);assert.equal((await fetch(base+name+'.png',{headers:{'If-None-Match':tag}})).status,304);}
 assert.equal((await fetch(base+'unapproved-test-fixture.png')).status,404);
});

test('LAN state supports compressed and plain responses with the same authorised state',async t=>{
 const room=createRoom(),h=room.join({role:'player',name:'Bandwidth check'}),server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(r));});
 const url='http://127.0.0.1:'+server.address().port+'/api/state',headers={Authorization:'Bearer '+h.token};const plain=await fetch(url,{headers:{...headers,'Accept-Encoding':'identity'}}),compressed=await fetch(url,{headers:{...headers,'Accept-Encoding':'gzip'}});assert.equal(plain.status,200);assert.equal(compressed.status,200);assert.equal(plain.headers.get('content-encoding'),null);assert.equal(compressed.headers.get('content-encoding'),'gzip');const a=await plain.json(),b=await compressed.json();assert.equal(a.self.id,b.self.id);assert.equal(a.revision,b.revision);assert.deepEqual(a.roster,b.roster);assert.ok(Number(compressed.headers.get('content-length'))<Buffer.byteLength(JSON.stringify(b)));assert.equal((await fetch(url,{headers:{'Accept-Encoding':'gzip'}})).status,401);
});


test('Adventure treat roller travels to the board tile, transfers only one treat, and preserves race winner treat',()=>{const A=require('./adventure-engine'),players=[{id:'a',name:'A'},{id:'b',name:'B'}],board='classic';const base=A.create({board,players,procedural:true,rng:()=>.4}).checkpoint();base.turn=0;base.players[0].pos=base.boardLayout.treatSpace+2;base.players[1].treats=1;base.treatClaimed='b';const game=A.create({board,players,saved:base,rng:()=>.999999});let v=game.view();assert.equal(v.wheel.at(-1).kind,'treat');assert(game.command(v.actor,'roll',{strength:.5},v.revision));v=game.view();assert.equal(v.players[0].pos,v.b.treatSpace);assert.equal(v.treatClaimed,'a');assert.equal(v.players[0].treats,1);assert.equal(v.players[1].treats,0);assert.ok(v.events.some(e=>e.type==='move'&&e.id==='a'&&e.to===v.b.treatSpace));assert.ok(v.events.some(e=>e.type==='treatStolen'&&e.id==='a'&&e.from==='b'));v.players[0].treats=2;v.podium=['a'];v.phase='done';assert.deepEqual(A.treatAnnouncements(v).map(w=>[w.id,w.count]),[['a',2]]);});
test('Capybara uses Sunshine at 30 degrees to steal a board treat and travel to its tile',()=>{const A=require('./adventure-engine'),players=[{id:'a',name:'A'},{id:'b',name:'B'}],board='capybara';const base=A.create({board,players,procedural:true,rng:()=>.4}).checkpoint();base.turn=0;base.players[0].pos=base.boardLayout.treatSpace+2;base.players[0].effects.fixed=2;base.players[1].treats=1;base.treatClaimed='b';base.sunshine=29;const game=A.create({board,players,saved:base,rng:()=>0});let v=game.view();assert.ok(!v.wheel.some(w=>w.kind==='treat'));assert.ok(game.command(v.actor,'roll',{strength:.5},v.revision));v=game.view();assert.equal(v.sunshine,1);assert.equal(v.treatClaimed,'a');assert.equal(v.players[0].pos,v.b.treatSpace);assert.equal(v.players[0].treats,1);assert.equal(v.players[1].treats,0);assert.ok(v.events.some(e=>e.type==='sunshine'&&e.treatSteal));assert.ok(v.events.some(e=>e.type==='treatStolen'&&e.from==='b'&&e.source==='sunshine'));});

 test('Adventure mystery card is a separate legendary discovery, not a normal weighted card or prank',()=>{const A=require('./adventure-engine');assert.equal(A.rarity('mysteryBox'),'Legendary');assert.match(A.cardFor('mysteryBox')[2],/free Mystery Box/);assert(!A.eligibleCardIds('classic').includes('mysteryBox'));assert(!A.eligibleCardIds('classic',true,true).includes('mysteryBox'));});

test('development games cannot create family records or Mystery Box progress',()=>{const G=require('./glory');for(const gameId of ['fortunewheel','wizardingworld']){const fake={gameId,contentMode:'full',gloryEligible:true,winnerIds:['a'],players:[{id:'a',name:'A',stats:{winningsPence:1000000}}]};assert.equal(G.eligible(fake),false);assert.equal(G.buildGlory([fake]).all.played,0);assert.equal(G.buildGlory([fake]).all.players.length,0);}const room=createRoom(Date.now,{fast:true}),h=room.join({role:'host',name:'Host'}),p=room.join({role:'player',name:'Player'}),tv=room.join({role:'tv',name:'TV'});try{const before=room.state(h.token).self.wardrobe;room.action(h.token,{type:'game',value:'wizardingworld'});assert.equal(room.state(tv.token).selectedGame,'wizardingworld');room.action(h.token,{type:'matchStart',value:{}});let wizard=room.state(tv.token).match;assert.equal(wizard.gameId,'wizardingworld');assert.equal(wizard.wizard.personal,null);assert.equal(room.serverStatus().matchActive,true);room.action(h.token,{type:'partyControl',value:{matchId:wizard.id,action:'abandon'}});assert.equal(room.state(tv.token).match,null);room.action(h.token,{type:'game',value:'fortunewheel'});room.action(h.token,{type:'matchStart',value:{rounds:3}});const m=room.state(h.token).match;room.action(h.token,{type:'matchCommand',value:{type:'finishEarly',matchId:m.id,serial:m.serial,phase:m.phase}});const after=room.state(h.token);assert.equal(after.familyGlory.all.played,0);assert.equal(after.results.length,0);assert.deepEqual(after.self.wardrobe,before);}finally{room.close();}});

test('Wizarding World shares authoritative movement and protects room interiors and puzzle answers',()=>{const {createWizardingLan}=require('./wizarding-lan'),E=require('./wizarding-engine');const a=createWizardingLan({fast:true,rng:()=>.4}),h={id:'h',name:'Host',role:'host',avatar:'colour:red',online:true,contestant:true},p={id:'p',name:'Player',role:'player',avatar:'colour:yellow',online:true,contestant:true},tv={id:'tv',role:'tv'};a.start([h,p],{simultaneous:false});const cmd=(who,type,value)=>{const v=a.view(who,true);return a.command(who,{matchId:v.id,serial:v.serial,type,value});};cmd(h,'wizardReady',{house:0});cmd(p,'wizardReady',{house:1});cmd(h,'wizardBegin');assert.equal(a.view(tv,true).wizard.personal,null);const atlas=a.view(p,true).wizard.personal.atlas;assert.ok(atlas.some(n=>n.id==='r0:goal'));assert.ok(atlas.every(n=>!n.hidden&&!('site' in n)));assert.ok(!atlas.some(n=>gHidden(n.id)));function gHidden(id){return !!a.testState().nodes[id].hidden}for(const who of [h,p,tv]){const v=a.view(who,true).wizard;assert.equal(v.nodes.filter(n=>n.type==='gate').length,12);assert.ok(!v.nodes.some(n=>n.type==='ingredient'||n.type==='spell'));}assert.throws(()=>cmd(p,'wizardRoll'));assert.throws(()=>cmd(tv,'wizardRoll'));assert.throws(()=>cmd(p,'wizardMap',false));assert.throws(()=>cmd(tv,'wizardMap',false));assert.equal(a.view(tv,true).wizard.overview,true);cmd(h,'wizardMap',false);assert.equal(a.view(tv,true).wizard.overview,false);cmd(h,'wizardMap',true);assert.equal(a.view(tv,true).wizard.overview,true);cmd(h,'wizardRoll');let v=a.view(h,true),dest=v.wizard.personal.reachable.find(r=>r.cost===v.wizard.left),loc=v.wizard.personal.loc;assert.ok(dest);assert.equal(v.wizard.personal.canEnd,false);cmd(h,'wizardMoveTo',dest.id);assert.notEqual(a.view(tv,true).wizard.players[0].loc,loc);assert.equal(a.view(h,true).wizard.left,0);const g=a.testState();g.players[0].loc='r0:goal';g.players[0].discovered.push(0);g.phase='move';g.left=0;cmd(h,'wizardTrial');assert.equal(a.view(h,true).wizard.personal.trial.kind,0);assert.equal(a.view(p,true).wizard.personal.trial,null);assert.ok(a.view(h,true).wizard.nodes.some(n=>n.id==='r0:goal'));assert.ok(!a.view(p,true).wizard.nodes.some(n=>n.id==='r0:goal'));assert.ok(!JSON.stringify(a.view(tv,true)).includes('"answer"'));const answer=g.players[0].puzzles[0].answer;cmd(h,'wizardAnswer',answer);assert.deepEqual(a.view(tv,true).wizard.players[0].items,[0]);assert.equal(a.view(h,true).wizard.personal.result.ok,true);cmd(h,'wizardResult');assert.equal(a.view(tv,true).wizard.turn,1);cmd(h,'wizardFinish');assert.equal(a.view(tv,true).done,true);cmd(h,'wizardReturn');assert.equal(a.active(),false);});

test('Wizarding setup supports solo host with bots and validated shift timing',()=>{const room=createRoom(Date.now,{fast:true}),h=room.join({role:'host',name:'Wizard'}),tv=room.join({role:'tv',name:'TV'});try{room.action(h.token,{type:'game',value:'wizardingworld'});room.action(h.token,{type:'setup',value:{game:'wizardingworld',screen:'menu',rows:[],voice:false}});assert.equal(room.state(h.token).setup.canStart,false);assert.throws(()=>room.action(h.token,{type:'matchStart',value:{}}),/Add at least one test bot/);room.action(h.token,{type:'bots',value:3});assert.equal(room.state(tv.token).setup.canStart,true);room.action(h.token,{type:'guide',value:4});assert.equal(room.state(tv.token).guidePage,4);room.action(h.token,{type:'guide',value:null});room.action(h.token,{type:'matchStart',value:{shiftMode:'spell',shiftEvery:2,recordFamily:true}});const m=room.state(tv.token).match;assert.equal(m.wizard.players.length,4);assert.equal(m.wizard.players.filter(p=>p.bot&&p.ready).length,3);assert.equal(m.settings.shiftEvery,2);assert.equal(m.settings.recordFamily,false);assert.equal(m.wizard.shiftIn,2);assert.equal(m.settings.shiftMode,'spell');}finally{room.close();}});

test('Wizarding square castle modes preserve corridors, occupied rooms, orthogonal room routes and legal magic',()=>{const E=require('./wizarding-engine');let seed=3;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);for(const mode of E.modes)for(let game=0;game<5;game++){const g=E.create([0,1,2,3].map(h=>({name:'P'+h,house:h})),rng,{shiftMode:mode}),p=E.active(g),corridors=Object.fromEntries(Object.values(g.nodes).filter(n=>n.room===undefined).map(n=>[n.id,[n.x,n.y]]));assert.equal(g.order.length,12);assert.equal(new Set(g.order.flat()).size,12);assert.equal(Object.values(g.nodes).filter(n=>n.type==='corridor').length,116);p.loc='gate:4';for(let k=0;k<30;k++){const old=g.order.flat(),pos=[E.at(g,p).x,E.at(g,p).y];assert.equal(g.nodes['c:9,8'].links.length,2);assert.equal(Object.values(g.nodes).filter(n=>n.floo).length,4);for(const n of Object.values(g.nodes))for(const id of n.links){const q=g.nodes[id];assert.ok(q.links.includes(n.id));if(n.room!==undefined&&n.room===q.room)assert.equal(Math.abs(n.local[0]-q.local[0])+Math.abs(n.local[1]-q.local[1]),1);else if(n.type!=='hall'&&q.type!=='hall')assert.equal(Math.abs(n.x-q.x)+Math.abs(n.y-q.y),1);}for(const n of Object.values(g.nodes).filter(n=>n.floo)){assert.equal(n.links.length,1);assert.equal(g.nodes[n.pair].pair,n.id);}p.unlocked=[0,1,2,3];for(let i=0;i<12;i++)assert.ok(E.path(g,p,n=>n.id==='r'+i+':goal'));p.unlocked=[];const changed=E.shift(g);assert.equal(changed,mode!=='none');assert.equal(g.order.flat().filter((r,i)=>r!==old[i]).length,mode==='none'?0:4);assert.deepEqual([E.at(g,p).x,E.at(g,p).y],pos);if(mode!=='full')for(let h=0;h<4;h++)assert.equal(g.order.flat().indexOf(h),old.indexOf(h));assert.deepEqual(Object.fromEntries(Object.values(g.nodes).filter(n=>n.room===undefined).map(n=>[n.id,[n.x,n.y]])),corridors);}p.loc='c:9,8';p.spells=['swift'];assert.ok(E.cast(g,0));assert.equal(E.cooldown(p,'swift'),3);assert.equal(E.cast(g,0),false);assert.equal(E.roll(g,3),false);assert.ok(E.end(g));for(let i=1;i<g.players.length;i++)assert.ok(E.end(g));assert.ok(E.roll(g,3));assert.equal(g.left,6);assert.equal(E.canEnd(g),false);const dest=E.reachable(g).find(n=>n.cost===g.left&&!n.transition&&!n.stop);assert.ok(dest);assert.ok(E.moveTo(g,dest.id));assert.equal(g.travel.steps.length,dest.cost+1);assert.equal(g.left,0);}});
test('Wizarding live bot turn and roll presentation dwell before advancing',()=>{
 const {createWizardingLan}=require('./wizarding-lan');let clock=10000;
 const a=createWizardingLan({now:()=>clock,rng:()=>.4}),h={id:'h',name:'Host',role:'host',avatar:'colour:red',online:true,contestant:true},bot={id:'b',name:'Bot',role:'player',avatar:'colour:yellow',online:true,contestant:true,bot:true},tv={id:'tv',role:'tv'};
 a.start([h,bot],{simultaneous:false,opening:false});const cmd=(type,value)=>{const v=a.view(h,true);a.command(h,{matchId:v.id,serial:v.serial,type,value});};
 cmd('wizardReady',{house:0});cmd('wizardBegin');cmd('wizardEnd');assert.equal(a.view(tv,true).wizard.turn,1);
 clock+=1499;a.tick();assert.equal(a.view(tv,true).phase,'roll');clock+=1;a.tick();assert.equal(a.view(tv,true).phase,'move');const serial=a.view(tv,true).serial;
 clock+=1799;a.tick();assert.equal(a.view(tv,true).serial,serial);clock+=1;a.tick();assert.ok(a.view(tv,true).serial>serial);
});

test('Wizarding doorway retains remaining movement and single tokens are reserved and redeemed once',()=>{const E=require('./wizarding-engine'),g=E.create([{name:'A',house:0},{name:'B',house:1}],()=>.42),p=E.active(g),gate=g.nodes['gate:0'],outside=gate.links.find(id=>g.nodes[id].room===undefined);p.loc=outside;assert.ok(E.roll(g,6));const r=E.reachable(g).find(r=>r.id===gate.id);assert.equal(r.cost,1);assert.ok(E.moveTo(g,gate.id));assert.equal(g.left,5);assert.ok(p.discovered.includes(0));const segment=E.reachable(g).find(r=>r.cost===5&&g.nodes[r.id].room===0);assert.ok(segment);assert.ok(E.moveTo(g,segment.id));assert.equal(g.left,0);assert.ok(E.end(g));assert.ok(E.end(g));assert.ok(E.roll(g,4));assert.equal(g.left,4);assert.ok(E.moveTo(g,'r0:goal'));assert.ok(E.canPuzzle(g));for(const [room,spell] of [[4,'insight'],[5,'ward'],[6,'chaos']]){g.phase='learn';g.learn={spell,pattern:E.spells[spell].pattern,player:p.id,room};assert.equal(E.learn(g,[9]),false);assert.ok(E.learn(g,E.spells[spell].pattern));}assert.equal(p.spells.length,3);assert.equal(p.token,true);assert.deepEqual(p.reserved,[5,6]);const hut=g.nodes['r10:goal'];p.loc=hut.links[0];g.phase='roll';assert.ok(E.roll(g,1));assert.ok(E.moveTo(g,hut.id));assert.equal(p.token,false);assert.notEqual(p.key,null);assert.equal(p.loc,hut.id);assert.equal(g.phase,'result');assert.equal(g.left,0);assert.equal(g.travel.steps.at(-1),hut.id);assert.match(g.result.feedback,/Continue from the Hut/);const key=p.key;assert.ok(E.end(g));assert.ok(E.end(g));assert.equal(p.loc,hut.id);assert.ok(E.roll(g,2));assert.ok(E.reachable(g).some(r=>g.nodes[r.id].room===10));const other=g.nodes['gate:'+key];p.loc=other.links.find(id=>g.nodes[id].room===undefined);g.phase='roll';assert.ok(E.roll(g,1));assert.ok(E.moveTo(g,other.id));assert.equal(p.key,null);assert.ok(p.unlocked.includes(key));p.loc=g.nodes['r5:goal'].links[0];g.phase='roll';assert.ok(E.roll(g,1));assert.ok(E.moveTo(g,'r5:goal'));assert.equal(p.token,true);assert.deepEqual(p.reserved,[6]);assert.equal(p.spells.length,3);});
test('Wizarding seeded bot matches complete the four-ingredient journey in all three modes for 2–8 players',()=>{const E=require('./wizarding-engine');for(const shiftMode of E.modes)for(let s=1;s<=8;s++){let seed=s;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),g=E.create(Array.from({length:2+s%7},(_,i)=>({name:'P'+i,house:i%4})),rng,{shiftMode});let i=0;while(g.phase!=='won'&&i++<30000)E.botTurn(g);assert.equal(g.phase,'won',shiftMode+' seed '+s);const winner=g.players[g.winner];assert.equal(winner.items.length,4);assert.equal(winner.spells.length,3);assert.equal(winner.loc,'c:9,8');}});

test('Wizarding Floo choice permits any other fireplace without power and ends movement',()=>{const E=require('./wizarding-engine'),g=E.create([{name:'A',house:0},{name:'B',house:1}],()=>.42,{shiftMode:'full'}),p=E.active(g),n=g.nodes['floo:0:0'],dest=g.nodes[n.pair];p.loc=n.links[0];assert.equal(p.magic,undefined);assert.ok(E.roll(g,6));assert.equal(E.reachable(g).find(r=>r.id===n.id).cost,1);assert.ok(E.moveTo(g,n.id));assert.equal(g.phase,'floo');assert.equal(p.magic,undefined);assert.equal(p.loc,n.id);assert.equal(E.flooOptions(g).length,3);assert.equal(E.floo(g,n.id),false);assert.equal(E.floo(g,'c:9,8'),false);assert.ok(E.floo(g,dest.id));assert.equal(p.magic,undefined);assert.equal(p.loc,dest.id);assert.equal(p.emberwayCooldown,3);assert.equal(E.emberwayReady(p),false);assert.equal(g.left,0);assert.equal(g.resting,true);assert.equal(E.reachable(g).length,0);assert.equal(E.floo(g),false);assert.ok(E.end(g));assert.equal(g.turn,1);assert.equal(E.active(g).magic,undefined);const initial=Object.values(g.nodes).filter(n=>n.floo).map(n=>[n.id,n.x,n.y,n.pair]);E.shift(g);assert.deepEqual(Object.values(g.nodes).filter(n=>n.floo).map(n=>[n.id,n.x,n.y,n.pair]),initial);assert.ok(E.end(g));assert.ok(E.roll(g,1));assert.ok(E.moveTo(g,dest.links[0]));});

test('Confirmed launcher update interrupts a match and restores players to lobby without awarding results',async t=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-manual-update-')),sessionFile=path.join(dir,'handover.json');
 const room=createRoom(Date.now,{fast:true,sessionFile}),h=room.join({role:'host',name:'Update host'}),tv=room.join({role:'tv',name:'Update TV'});
 room.action(h.token,{type:'game',value:'wizardingworld'});room.action(h.token,{type:'bots',value:1});room.action(h.token,{type:'matchStart',value:{music:false}});
 assert.equal(room.state(tv.token).match.settings.music,false);let generating=false;
 const server=createServer(room,{launcherToken:'owner',voice:{available:false,progress:()=>({active:generating}),close(){}}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(()=>resolve()));room.close();fs.rmSync(dir,{recursive:true,force:true});});
 const base='http://127.0.0.1:'+server.address().port,stop=headers=>fetch(base+'/admin/server/stop',{method:'POST',headers});
 assert.equal((await stop({'X-PAV-Update':'1','X-PAV-Return-Lobby':'1'})).status,403);
 assert.equal((await stop({Authorization:'Bearer owner'})).status,409);
 assert.equal((await stop({Authorization:'Bearer owner','X-PAV-Update':'1','X-PAV-Idle-Update':'1','X-PAV-Return-Lobby':'1'})).status,409);
 generating=true;assert.equal((await stop({Authorization:'Bearer owner','X-PAV-Update':'1','X-PAV-Return-Lobby':'1'})).status,409);generating=false;
 const result=await stop({Authorization:'Bearer owner','X-PAV-Update':'1','X-PAV-Return-Lobby':'1'});assert.equal(result.status,200);assert.equal((await result.json()).maintenance,true);
 const d=JSON.parse(fs.readFileSync(sessionFile,'utf8'));assert.equal(d.returnLobby,true);assert.equal(d.matchSave,null);
 const restored=createRoom(Date.now,{fast:true,sessionFile});try{const host=restored.state(h.token),display=restored.state(tv.token);assert.equal(host.match,null);assert.equal(display.match,null);assert.equal(host.self.id,h.state.self.id);assert.equal(display.self.id,tv.state.self.id);assert.equal(host.selectedGame,'wizardingworld');assert.match(host.restoreNotice,/back in the lobby/);assert.equal(host.results.length,0);}finally{restored.close();}
});

test('Wizarding wand casts one to eight and only full movement or special stops are selectable',()=>{const E=require('./wizarding-engine'),g=E.create([{name:'A',house:0},{name:'B',house:1}],()=>.999);assert.ok(E.roll(g));assert.equal(g.roll,8);assert.equal(g.left,8);assert.equal(E.canEnd(g),false);assert.equal(E.end(g),false);assert.ok(E.reachable(g).every(r=>r.cost<=8));assert.equal(E.moveTo(g,'r0:goal'),false);const short=E.routes(g).find(r=>r.cost===1&&!r.transition&&!r.stop);assert.ok(short);assert.equal(E.moveTo(g,short.id),false);const r=E.reachable(g).find(r=>r.cost===g.left&&!r.transition&&!r.stop);assert.ok(r);assert.ok(E.moveTo(g,r.id));assert.equal(g.left,0);assert.ok(E.end(g));assert.ok(E.end(g));g.players[0].loc=g.nodes['c:9,8'].links[0];assert.ok(E.roll(g,6));assert.equal(E.reachable(g).find(r=>r.id==='c:9,8').cost,1);assert.ok(E.moveTo(g,'c:9,8'));assert.equal(g.left,0);assert.equal(g.resting,true);assert.equal(E.reachable(g).length,0);assert.ok(E.end(g));});
test('Wizarding overnight save preserves exact movement and private progress and rebinds returning profiles',t=>{const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-wizard-save-')),sessionFile=path.join(dir,'handover.json'),historyFile=path.join(dir,'history.json');let room=createRoom(Date.now,{fast:true,sessionFile,historyFile});t.after(()=>{room.close();fs.rmSync(dir,{recursive:true,force:true})});const h=room.join({role:'host',name:'Save wizard'}),tv=room.join({role:'tv',name:'Save TV'});room.action(h.token,{type:'game',value:'wizardingworld'});room.action(h.token,{type:'bots',value:1});room.action(h.token,{type:'matchStart',value:{music:false,shiftMode:'full',simultaneous:false}});const command=(type,value)=>{const m=room.state(h.token).match;return room.action(h.token,{type:'matchCommand',value:{type,value,matchId:m.id,serial:m.serial}})};command('wizardReady',{house:0});command('wizardBegin');command('wizardRoll');const old=room.state(h.token).match,g=room.testState();g.players[0].items=[0];g.players[0].spells=['swift'];g.players[0].cooldowns.swift=2;g.players[0].revealed=[0];const answer=JSON.stringify(g.players[0].puzzles);assert.throws(()=>room.action(tv.token,{type:'partyControl',value:{matchId:old.id,action:'saveWizard'}}));room.action(h.token,{type:'partyControl',value:{matchId:old.id,action:'saveWizard'}});assert.equal(room.state(h.token).match,null);assert.equal(room.state(h.token).wizardSave.compatible,true);assert.equal(room.state(tv.token).wizardSave,undefined);room.close();room=createRoom(Date.now,{fast:true,sessionFile,historyFile});const h2=room.join({role:'host',name:'Save wizard',profileKey:h.state.self.profileKey}),tv2=room.join({role:'tv',name:'Save TV'});room.action(h2.token,{type:'game',value:'wizardingworld'});assert.throws(()=>room.action(h2.token,{type:'wizardResume'}));room.action(h2.token,{type:'bots',value:1});room.action(h2.token,{type:'wizardResume'});const resumed=room.state(h2.token).match;assert.notEqual(resumed.id,old.id);assert.equal(resumed.phase,old.phase);assert.equal(resumed.wizard.left,old.wizard.left);assert.deepEqual(resumed.wizard.personal.items,[0]);assert.deepEqual(resumed.wizard.personal.spells,['swift']);assert.deepEqual(resumed.wizard.personal.cooldowns,[2]);assert.deepEqual(resumed.wizard.personal.revealed,[0]);assert.equal(resumed.settings.shiftMode,'full');assert.equal(JSON.stringify(room.testState().players[0].puzzles),answer);assert.equal(room.state(tv2.token).match.wizard.personal,null);assert.equal(room.state(h2.token).results.length,0);});

test('Wizarding house selection keeps the Bloobie colour and applies actual house perks',()=>{const {createWizardingLan}=require('./wizarding-lan'),E=require('./wizarding-engine'),a=createWizardingLan({fast:true,rng:()=>.4}),h={id:'h',name:'A',role:'host',avatar:'colour:red',bloobie:{face:'face:happy'},online:true,contestant:true},p={id:'p',name:'B',role:'player',avatar:'colour:yellow',online:true,contestant:true},tv={role:'tv'};a.start([h,p],{simultaneous:false});const cmd=(who,type,value)=>{const v=a.view(who,true);a.command(who,{matchId:v.id,serial:v.serial,type,value})};const initial=a.view(tv,true).wizard.players[0];assert.throws(()=>cmd(h,'wizardReady',{house:4}));assert.throws(()=>cmd(tv,'wizardReady',{house:2}));cmd(h,'wizardReady',{house:2});assert.throws(()=>cmd(h,'wizardBegin'));cmd(p,'wizardReady',{house:1});const chosen=a.view(tv,true).wizard.players[0];assert.equal(chosen.house,2);assert.equal(chosen.colour,initial.colour);assert.equal(chosen.avatar,initial.avatar);assert.deepEqual(chosen.bloobie,initial.bloobie);assert.equal(chosen.scarf,undefined);cmd(h,'wizardBegin');const g=a.testState();assert.equal(g.players[0].ward,false);assert.equal(g.players[1].ward,false);g.players[0].emberwayCooldown=3;assert.equal(E.emberwayReady(g.players[0]),true);g.turn=1;g.players[1].cooldowns.ward=3;g.players[1].loc='r1:goal';g.phase='move';g.left=0;assert.ok(E.openPuzzle(g));assert.ok(E.submit(g,g.players[1].puzzles[1].answer).ok);assert.equal(E.cooldown(g.players[1],'ward'),1);});

test('Wizarding ingredients and teachers accept arrival with spare movement',()=>{const E=require('./wizarding-engine'),g=E.create([{name:'A',house:0},{name:'B',house:1}],()=>.42),p=E.active(g);p.unlocked=[1];p.loc=E.path(g,{...p,loc:'r1:goal'},n=>n.type==='gate')[1];assert.ok(E.roll(g,6));const r=E.reachable(g).find(r=>r.id==='r1:goal');assert.ok(r);assert.ok(r.cost<6);assert.equal(r.stop,true);assert.ok(E.moveTo(g,'r1:goal'));assert.equal(g.left,0);assert.ok(E.canPuzzle(g));assert.ok(E.openPuzzle(g));assert.equal(E.submit(g,(p.puzzles[1].answer+1)%8).ok,false);assert.ok(E.end(g));assert.ok(E.end(g));assert.ok(E.canPuzzle(g));assert.ok(E.openPuzzle(g));assert.ok(E.submit(g,p.puzzles[1].answer).ok);assert.ok(E.end(g));assert.ok(E.end(g));p.loc='gate:4';assert.ok(E.roll(g,4));assert.ok(E.moveTo(g,'r4:goal'));assert.equal(g.phase,'learn');assert.equal(g.left,0);});

test('Wizarding doors carry spare movement and ordinary endpoints consume the full remaining allowance',()=>{const E=require('./wizarding-engine'),g=E.create([{name:'A',house:0},{name:'B',house:1}],()=>.42),p=E.active(g),gate=g.nodes['gate:0'],outside=gate.links.find(id=>g.nodes[id].room===undefined);p.loc=outside;assert.ok(E.roll(g,6));assert.ok(E.moveTo(g,gate.id));assert.equal(g.left,5);assert.equal(E.canEnd(g),false);assert.equal(E.end(g),false);assert.ok(E.moveTo(g,outside));assert.equal(g.left,4);assert.ok(E.moveTo(g,gate.id));assert.equal(g.left,3);const dest=E.reachable(g).find(r=>r.cost===3&&!r.transition);assert.ok(dest);assert.ok(E.moveTo(g,dest.id));assert.equal(g.moved,6);assert.equal(g.left,0);assert.ok(E.end(g));assert.equal(p.loc,dest.id);assert.equal(g.turn,1);});

test('Wizarding personal revealed shortcuts and fixed-castle shift spell protection',()=>{const E=require('./wizarding-engine'),g=E.create([{name:'A',house:0},{name:'B',house:0}],()=>.42),p=E.active(g);p.loc='gate:0';p.spells=['passage','shift'];p.magic=10;assert.equal(E.path(g,p,n=>n.id==='r0:goal').length,9);assert.equal(E.cast(g,1),false);assert.equal(E.cooldown(p,'passage'),0);assert.ok(E.cast(g,0));assert.equal(E.cooldown(p,'passage'),4);assert.equal(p.passageReady,true);assert.equal(E.path(g,p,n=>n.id==='r0:goal').length,9);assert.ok(E.end(g));assert.ok(E.end(g));p.loc=g.nodes['gate:0'].links.find(id=>g.nodes[id].room===undefined);assert.ok(E.roll(g,4));assert.ok(E.moveTo(g,'gate:0'));assert.equal(p.passageReady,false);assert.equal(E.path(g,p,n=>n.id==='r0:goal').length,5);assert.equal(E.path(g,{...g.players[1],loc:'gate:0'},n=>n.id==='r0:goal').length,9);});
test('Wizarding four-room shifts occur only at the round boundary and skip occupied rooms',()=>{const E=require('./wizarding-engine'),g=E.create([{name:'A',house:0},{name:'B',house:1}],()=>.42,{shiftMode:'spell',shiftEvery:2});const before=JSON.stringify(g.order);g.players[0].loc='gate:4';assert.ok(E.end(g));assert.ok(E.end(g));assert.equal(JSON.stringify(g.order),before);assert.ok(E.end(g));assert.equal(JSON.stringify(g.order),before);assert.ok(E.end(g));assert.notEqual(JSON.stringify(g.order),before);assert.equal(g.shiftCount,1);assert.equal(g.order.flat().indexOf(4),JSON.parse(before).flat().indexOf(4));});

test('Wizarding Red chooses single or double movement before moving, and room distance respects private shortcuts',()=>{const E=require('./wizarding-engine'),g=E.create([{name:'Red',house:0},{name:'Yellow',house:1}],()=>.42),p=E.active(g);p.loc='gate:0';assert.equal(E.roomDistance(g).tiles,9);p.revealed=[0];assert.equal(E.roomDistance(g).tiles,5);assert.ok(E.roll(g,1));assert.equal(g.left,1);assert.ok(E.redSpeed(g,true));assert.equal(g.left,2);assert.ok(E.redSpeed(g,false));assert.equal(g.left,1);const r=E.reachable(g).find(r=>g.nodes[r.id].room===0);assert.ok(r);assert.ok(E.moveTo(g,r.id));assert.equal(E.redSpeed(g,true),false);assert.equal(E.roomDistance(g).tiles,4);assert.ok(E.end(g));assert.ok(E.roll(g,1));assert.equal(E.redSpeed(g,true),false);});
test('Wizarding auto advances ordinary human movement after presentation but keeps an ingredient trial open',()=>{const {createWizardingLan}=require('./wizarding-lan'),E=require('./wizarding-engine');let clock=10000;const a=createWizardingLan({now:()=>clock,rng:()=>.01}),h={id:'h',name:'Host',role:'host',avatar:'colour:red',online:true,contestant:true},p={id:'p',name:'Player',role:'player',avatar:'colour:yellow',online:true,contestant:true};a.start([h,p],{simultaneous:false,opening:false});const cmd=(who,type,value)=>{const v=a.view(who,true);a.command(who,{matchId:v.id,serial:v.serial,type,value})};cmd(h,'wizardReady',{house:0});cmd(p,'wizardReady',{house:1});cmd(h,'wizardBegin');cmd(h,'wizardRoll');assert.equal(a.view(h,true).wizard.rolling,true);assert.equal(a.view(h,true).wizard.personal.reachable.length,0);clock+=900;a.tick();const v=a.view(h,true);assert.equal(v.wizard.rolling,false);const dest=v.wizard.personal.reachable.find(r=>r.cost===1);assert.ok(dest);cmd(h,'wizardMoveTo',dest.id);assert.equal(a.view(h,true).wizard.autoEnding,true);clock+=1000;a.tick();assert.equal(a.testState().turn,1);const g=a.testState();g.players[1].loc='r1:goal';g.players[1].discovered.push(1);g.phase='move';g.left=0;clock+=2000;a.tick();assert.equal(g.turn,1);assert.equal(a.view(p,true).wizard.personal.canPuzzle,true);});

test('Wizarding wand gesture is replayed as bounded coordinates and public trial does not expose answers',()=>{const {createWizardingLan}=require('./wizarding-lan');const a=createWizardingLan({fast:true,rng:()=>.1}),h={id:'h',name:'Host',role:'host',avatar:'colour:red',online:true,contestant:true},p={id:'p',name:'Player',role:'player',avatar:'colour:yellow',online:true,contestant:true},tv={role:'tv',id:'tv'};a.start([h,p],{sound:false,simultaneous:false});const cmd=(who,type,value)=>{const v=a.view(who,true);a.command(who,{matchId:v.id,serial:v.serial,type,value})};cmd(h,'wizardReady',{house:0});cmd(p,'wizardReady',{house:1});cmd(h,'wizardBegin');assert.throws(()=>cmd(h,'wizardRoll',{points:[[2,0]]}));const points=[[.2,.8],[.4,.3],[.7,.5]];cmd(h,'wizardRoll',{points});assert.deepEqual(a.view(tv,true).wizard.event.gesture,points);assert.equal(a.view(tv,true).settings.sound,false);const g=a.testState();g.players[0].loc='r0:goal';g.players[0].discovered=[0];g.phase='move';g.left=0;cmd(h,'wizardTrial');const v=a.view(tv,true);assert.equal(v.wizard.publicTrial.kind,0);assert.equal(v.wizard.publicTrial.tries,0);cmd(h,'wizardTrialDraft',[0,1]);assert.deepEqual(a.view(tv,true).wizard.publicTrial.selected,[0,1]);assert.throws(()=>cmd(h,'wizardTrialDraft',[7,8]));assert.throws(()=>cmd(p,'wizardTrialDraft',[0]));assert.equal('answer' in v.wizard.publicTrial,false);assert.equal(v.wizard.personal,null);assert.equal(a.view(p,true).wizard.personal.trial,null);});


test('Wizarding simultaneous rounds isolate two active wizards, stale actions, trials and checkpoints',()=>{const {createWizardingLan}=require('./wizarding-lan'),a=createWizardingLan({fast:true,rng:()=>.3}),h={id:'h',name:'Host',role:'host',avatar:'colour:red',online:true,contestant:true},p={id:'p',name:'Player',role:'player',avatar:'colour:yellow',online:true,contestant:true},tv={role:'tv',id:'tv'};a.start([h,p],{shiftMode:'full',shiftEvery:2});const v=x=>a.view(x,true),cmd=(who,type,value,serial=v(who).wizard.actionSerial)=>a.command(who,{matchId:v(who).id,serial,type,value});assert.equal(v(h).wizard.personal.house,null);cmd(h,'wizardHouse',{house:0});assert.equal(v(tv).wizard.players[0].house,0);assert.equal(v(tv).wizard.players[0].ready,false);cmd(h,'wizardReady',{house:0});cmd(p,'wizardReady',{house:1});assert.equal(v(h).phase,'roll');assert.ok(v(h).actionWindow&&v(p).actionWindow);const hs=v(h).wizard.actionSerial,ps=v(p).wizard.actionSerial;cmd(h,'wizardRoll',null,hs);cmd(p,'wizardRoll',null,ps);assert.throws(()=>cmd(h,'wizardRoll',null,hs));assert.equal(v(h).wizard.left,3);assert.equal(v(p).wizard.left,3);const g=a.testState();g.players[0].loc='r0:goal';g.players[0].discovered=[0];g.players[1].loc='r1:goal';g.players[1].discovered=[1]; // use ordinary short routes for movement first
const move=(who)=>{const q=v(who).wizard.personal.reachable.find(r=>!r.transition&&!r.stop);assert.ok(q);cmd(who,'wizardMoveTo',q.id);};const original=v(tv).wizard.players.map(q=>q.loc);move(h);assert.deepEqual(v(tv).wizard.players.map(q=>q.loc),original);assert.equal(v(tv).wizard.travel,null);assert.equal(v(p).wizard.players[0].loc,original[0]);move(p);assert.equal(v(h).phase,'waiting');assert.equal(v(p).phase,'waiting');assert.equal(v(tv).wizard.roundStage,'planning');a.tick();assert.equal(v(tv).wizard.roundStage,'replay');assert.equal(v(tv).wizard.replay.player,0);a.tick();assert.equal(v(tv).wizard.replay.player,1);a.tick();for(let i=0;i<3&&v(h).round===1;i++)a.tick();assert.equal(v(h).round,2);assert.equal(v(p).round,2);assert.ok(v(h).actionWindow&&v(p).actionWindow);g.players[0].loc='r0:goal';g.players[1].loc='r1:goal';cmd(h,'wizardTrial');cmd(p,'wizardTrial');assert.equal(v(h).wizard.personal.trial,null);a.tick();assert.equal(v(tv).wizard.roundStage,'replay');assert.equal(v(tv).wizard.replay.lead,0,'Trial-only replay has no wand lead');assert.ok(v(tv).wizard.rolls.every(x=>!x.roll&&!x.spell&&!x.gesture));for(let i=0;i<2;i++)a.tick();assert.equal(v(h).wizard.roundStage,'resolve');assert.equal(v(p).wizard.personal.trial.kind,1);assert.equal(v(h).wizard.personal.trial,null);assert.equal(v(h).wizard.personal.trialQueued,true);assert.throws(()=>cmd(h,'wizardTrialDraft',[0,1]));cmd(p,'wizardTrialDraft',[2]);assert.deepEqual(v(p).wizard.personal.trial.selected,[2]);assert.equal(v(tv).wizard.publicTrial.kind,1);assert.deepEqual(v(tv).wizard.publicTrial.selected,[2]);assert.ok(!JSON.stringify(v(tv)).includes('"answer"'));const data=a.checkpoint(),b=createWizardingLan({fast:true,rng:()=>.3});b.restore(data,[h,p]);assert.equal(b.view(p,true).wizard.personal.trial.kind,1);assert.equal(b.view(h,true).wizard.personal.trialQueued,true);cmd(p,'wizardAnswer',g.players[1].puzzles[1].answer);cmd(p,'wizardResult');assert.equal(v(h).round,2);assert.equal(v(tv).wizard.publicTrial.kind,0);cmd(h,'wizardTrialDraft',[0,1]);assert.deepEqual(v(tv).wizard.publicTrial.selected,[0,1]);cmd(h,'wizardAnswer',g.players[0].puzzles[0].answer);cmd(h,'wizardResult');assert.equal(v(h).round,3);assert.equal(g.shiftCount,1);assert.deepEqual(g.players.map(q=>q.items),[[0],[1]]);});


test('Wizarding cast requires its trace, consumes a turn, and queues private Secret Passage',()=>{const {createWizardingLan}=require('./wizarding-lan'),E=require('./wizarding-engine'),a=createWizardingLan({fast:true,rng:()=>.42}),h={id:'h',name:'Host',role:'host',avatar:'colour:red',online:true,contestant:true},p={id:'p',name:'Other',role:'player',avatar:'colour:yellow',online:true,contestant:true},tv={role:'tv'};a.start([h,p]);const v=x=>a.view(x,true),cmd=(who,type,value)=>a.command(who,{matchId:v(who).id,serial:v(who).wizard.actionSerial,type,value});cmd(h,'wizardReady',{house:0});cmd(p,'wizardReady',{house:1});const g=a.testState(),q=g.players[0],gate=g.nodes['gate:4'],outside=gate.links.find(id=>g.nodes[id].room===undefined);q.loc=outside;q.spells=['passage'];q.magic=10;assert.deepEqual(v(h).wizard.spells.passage.pattern,E.spells.passage.pattern);assert.equal(v(tv).wizard.spells.passage.pattern,undefined);assert.throws(()=>cmd(h,'wizardCast',{slot:0,trace:[0]}));cmd(h,'wizardCast',{slot:0,trace:E.spells.passage.pattern});assert.equal(q.loc,outside);assert.equal(q.cooldowns.passage,4);assert.equal(q.passageReady,true);assert.equal(v(h).phase,'waiting');assert.throws(()=>cmd(h,'wizardRoll'));assert.ok(v(tv).wizard.rolls.every(r=>r.pattern===null));assert.ok(!v(p).wizard.nodes.some(n=>n.id==='secret:4'));cmd(p,'wizardRoll');cmd(p,'wizardMoveTo',v(p).wizard.personal.reachable.find(r=>!r.transition&&!r.stop).id);for(let i=0;i<12&&v(h).round===1;i++)a.tick();assert.equal(v(h).round,2);cmd(h,'wizardRoll');cmd(h,'wizardMoveTo',gate.id);assert.equal(q.passageReady,false);assert.equal(v(h).wizard.left,3);assert.ok(v(h).wizard.nodes.some(n=>n.id==='secret:4'));assert.ok(!v(p).wizard.nodes.some(n=>n.id==='secret:4'));assert.throws(()=>cmd(h,'wizardCast',{slot:0,trace:E.spells.passage.pattern}));});

test('Wizarding private bot planning is hidden until everyone locks and then replayed in order',()=>{const {createWizardingLan}=require('./wizarding-lan'),a=createWizardingLan({fast:true,rng:()=>.42}),h={id:'h',name:'Phil',role:'host',avatar:'colour:red',online:true,contestant:true},bot={id:'bot',name:'Bot',role:'player',avatar:'colour:yellow',online:true,contestant:true,bot:true},tv={id:'tv',role:'tv'};a.start([h,bot]);const v=x=>a.view(x,true),cmd=(type,value)=>a.command(h,{matchId:v(h).id,serial:v(h).wizard.actionSerial,type,value});cmd('wizardReady',{house:0});const start=v(tv).wizard.players.map(p=>p.loc);for(let i=0;i<6;i++)a.tick();assert.notEqual(a.testState().players[1].loc,start[1]);assert.deepEqual(v(tv).wizard.players.map(p=>p.loc),start);assert.equal(v(h).wizard.players[1].loc,start[1]);assert.equal(v(tv).wizard.travel,null);assert.equal(v(tv).wizard.event,null);assert.equal(v(tv).wizard.planned,1);assert.equal(v(h).phase,'roll');cmd('wizardRoll');const dest=v(h).wizard.personal.reachable.find(r=>!r.transition&&!r.stop);cmd('wizardMoveTo',dest.id);assert.equal(v(h).phase,'waiting');assert.equal(v(tv).wizard.roundStage,'planning');a.tick();assert.equal(v(tv).wizard.replay.player,0);assert.match(v(tv).wizard.event.text,/These wizards move together/);assert.deepEqual(v(tv).wizard.replay.routes.map(r=>r.player),[0,1]);assert.notEqual(v(tv).wizard.players[1].loc,start[1]);assert.ok(!v(h).actionWindow);const data=a.checkpoint(),b=createWizardingLan({fast:true,rng:()=>.42});b.restore(data,[h,bot]);assert.deepEqual(b.view(tv,true).wizard.replay.routes.map(r=>r.player),[0,1]);b.tick();assert.equal(b.view(tv,true).wizard.roundStage,'resolve');a.tick();for(let i=0;i<4&&v(h).round===1;i++)a.tick();assert.equal(v(h).round,2);assert.equal(v(tv).wizard.roundStage,'planning');});


test('Wizarding voice manifest, private wand gestures, ordered roll reveal and room access',()=>{const {createWizardingLan}=require('./wizarding-lan'),manifest=require('./dialogue/wizardingworld'),{manifestFor}=require('./voice-bank');assert.equal(manifest.lines.length,153);assert.equal(manifestFor('wizardingworld').lines.length,159);let clock=100000;const a=createWizardingLan({now:()=>clock,fast:true,rng:()=>.42,chooseVoice:text=>({text,bank:true,voice:'bm_george',slot:1,duration:2500})}),h={id:'h',name:'Phil',role:'host',avatar:'colour:red',online:true,contestant:true},p={id:'p',name:'Other',role:'player',avatar:'colour:yellow',online:true,contestant:true},tv={id:'tv',role:'tv'};a.start([h,p]);const v=x=>a.view(x,true),cmd=(who,type,value)=>a.command(who,{matchId:v(who).id,serial:v(who).wizard.actionSerial,type,value});cmd(h,'wizardReady',{house:0});cmd(p,'wizardReady',{house:1});assert.equal(v(tv).cues[0].speaker,'Professor Mumble');assert.equal(v(tv).cues[0].bank,true);assert.deepEqual(v(h).wizard.personal.roomAccess.slice(0,4).map(x=>x.open),[true,false,false,false]);a.testState().players[0].key=2;assert.equal(v(h).wizard.personal.roomAccess[2].key,true);assert.equal(v(h).wizard.personal.roomAccess[2].open,true);const paths=[[[.1,.2],[.4,.7]],[[.3,.5],[.8,.1]]];cmd(h,'wizardRoll',{points:paths[0]});cmd(p,'wizardRoll',{points:paths[1]});assert.ok(v(tv).wizard.rolls.every(x=>x.roll===null&&x.gesture===null));for(const q of [h,p])cmd(q,'wizardMoveTo',v(q).wizard.personal.reachable.find(r=>!r.transition&&!r.stop).id);a.tick();assert.equal(v(tv).wizard.roundStage,'replay');assert.deepEqual(v(tv).wizard.rolls.map(x=>x.gesture),paths);assert.deepEqual(v(tv).wizard.rolls.map(x=>x.roll),[4,4]);assert.ok(v(h).wizard.rolls.every(x=>x.gesture===null));assert.match(v(tv).cues[0].text,/So much magic/);});


test('Wizarding public quests claim once on published routes and survive checkpoints',()=>{const {createWizardingLan}=require('./wizarding-lan'),a=createWizardingLan({fast:true,rng:()=>.42}),h={id:'h',name:'Phil',role:'host',avatar:'colour:red',online:true,contestant:true},p={id:'p',name:'Other',role:'player',avatar:'colour:yellow',online:true,contestant:true},tv={id:'tv',role:'tv'};a.start([h,p]);const v=x=>a.view(x,true),cmd=(who,type,value)=>a.command(who,{matchId:v(who).id,serial:v(who).wizard.actionSerial,type,value});cmd(h,'wizardReady',{house:0});cmd(p,'wizardReady',{house:1});const qs=v(tv).wizard.quests;assert.equal(qs.length,3);assert.equal(new Set(qs.map(q=>q.id)).size,3);assert.deepEqual(qs.map(q=>q.reward),[50,75,100]);const g=a.testState(),gate=g.nodes['gate:'+qs[0].room],outside=gate.links.find(id=>g.nodes[id].room===undefined);for(const q of g.players)q.loc=outside;g.rng=()=>.01;for(const who of [p,h]){cmd(who,'wizardRoll');cmd(who,'wizardMoveTo',gate.id);assert.equal(v(who).wizard.left,0);assert.equal(v(who).phase,'waiting');}assert.equal(v(tv).wizard.quests[0].winner,null);a.tick();assert.equal(v(tv).wizard.quests[0].winner,0);a.tick();assert.equal(v(tv).wizard.quests[0].winner,0);const data=a.checkpoint(),b=createWizardingLan({fast:true,rng:()=>.42});b.restore(data,[h,p]);assert.equal(b.view(tv,true).wizard.quests[0].winner,0);assert.deepEqual(b.view(tv,true).wizard.quests, v(tv).wizard.quests);});


test('Wizarding beans trigger on exact landing only; a shield is spent once on your own bean',()=>{const E=require('./wizarding-engine'),g=E.create([{name:'A',house:0},{name:'B',house:1}],()=>.55),p=E.active(g);p.spells=['ward'];p.magic=10;p.loc='c:7,6';if(!g.beanLocations.includes('c:8,6')){g.beanLocations[0]='c:8,6';g.nodes=E.board(g.order,g.beanLocations);}assert.ok(E.cast(g,0));assert.equal(E.cooldown(p,'ward'),4);assert.ok(p.ward);assert.equal(E.roll(g,1),false);assert.ok(E.end(g));assert.ok(E.end(g));assert.ok(p.ward);assert.ok(E.roll(g,4));assert.equal(E.moveTo(g,'c:8,6'),false);const dest=E.reachable(g).find(r=>r.cost===4&&!g.nodes[r.id].bean&&!r.transition&&!r.stop);assert.ok(dest);assert.ok(E.moveTo(g,dest.id));assert.ok(p.ward);assert.ok(E.end(g));assert.ok(E.end(g));p.loc='c:7,6';if(!g.beanLocations.includes('c:8,6')){g.beanLocations[0]='c:8,6';g.nodes=E.board(g.order,g.beanLocations);}p.cooldowns.ward=2;g.rng=()=>.23;assert.ok(E.roll(g,1));assert.ok(E.moveTo(g,'c:8,6'));assert.equal(g.result.kind,'bean');assert.match(g.result.feedback,/Protego blocked/);assert.equal(p.ward,false);assert.equal(E.cooldown(p,'ward'),2);assert.ok(E.end(g));assert.ok(E.end(g));p.loc='c:7,6';if(!g.beanLocations.includes('c:8,6')){g.beanLocations[0]='c:8,6';g.nodes=E.board(g.order,g.beanLocations);}const before=E.cooldown(p,'ward');assert.ok(E.roll(g,1));assert.ok(E.moveTo(g,'c:8,6'));assert.equal(E.cooldown(p,'ward'),before>0?before+1:0);});



test('Wizarding Floo waits for the private destination, preserves checkpoint and reveals only chosen route',()=>{const {createWizardingLan}=require('./wizarding-lan'),a=createWizardingLan({fast:true,rng:()=>.42}),h={id:'h',name:'Phil',role:'host',avatar:'colour:red',online:true,contestant:true},p={id:'p',name:'Other',role:'player',avatar:'colour:yellow',online:true,contestant:true},tv={role:'tv'};a.start([h,p]);const v=x=>a.view(x,true),cmd=(who,type,value)=>a.command(who,{matchId:v(who).id,serial:v(who).wizard.actionSerial,type,value});cmd(h,'wizardReady',{house:0});cmd(p,'wizardReady',{house:1});const g=a.testState(),q=g.players[0],n=g.nodes['floo:0:0'];q.loc=n.links[0];q.magic=7;cmd(h,'wizardRoll');cmd(h,'wizardMoveTo',n.id);assert.equal(v(h).phase,'floo');assert.equal(v(h).wizard.personal.magic,undefined);assert.equal(v(h).wizard.personal.flooOptions.length,3);assert.equal(v(p).wizard.personal.flooOptions.length,0);assert.equal(v(tv).wizard.travel,null);assert.throws(()=>cmd(h,'wizardFloo',n.id));assert.throws(()=>cmd(h,'wizardEnd'));const dest=v(h).wizard.personal.flooOptions.find(x=>x.id!==n.pair).id,data=a.checkpoint(),restored=createWizardingLan({fast:true,rng:()=>.42});restored.restore(data,[h,p]);assert.equal(restored.view(h,true).phase,'floo');assert.deepEqual(restored.view(h,true).wizard.personal.flooOptions,v(h).wizard.personal.flooOptions);cmd(h,'wizardFloo',dest);assert.equal(q.loc,dest);assert.equal(q.loc,dest);assert.equal(v(h).phase,'waiting');assert.throws(()=>cmd(h,'wizardFloo',n.pair));assert.equal(v(tv).wizard.travel,null);cmd(p,'wizardRoll');cmd(p,'wizardMoveTo',v(p).wizard.personal.reachable.find(r=>!r.transition&&!r.stop).id);a.tick();assert.equal(v(tv).wizard.replay.player,1);a.tick();assert.equal(v(tv).wizard.replay.player,0);assert.equal(v(tv).wizard.replay.routes[0].steps.at(-1),dest);});

test('Wizarding fixed classroom lessons, mastery, insight and room-swap effects',()=>{const E=require('./wizarding-engine'),g=E.create([{name:'A',house:0},{name:'B',house:1}],()=>.42,{shiftMode:'full'}),p=E.active(g);assert.deepEqual(E.rooms.slice(4,10).map(r=>r.pool),[['insight'],['ward'],['chaos'],['passage'],['focus'],['mastery']]);p.loc='r4:goal';assert.ok(E.interact(g));assert.deepEqual(g.learn.options,['insight']);assert.equal(E.chooseSpell(g,'ward'),false);assert.ok(E.learn(g,E.spells.insight.pattern));assert.equal(p.token,true);assert.match(p.notice.text,/Key Token collected/);g.phase='roll';p.magic=10;assert.ok(E.cast(g,0));assert.equal(p.insight,true);assert.equal(E.roll(g,4),false);g.phase='roll';p.loc='r9:goal';assert.ok(E.interact(g));assert.ok(E.learn(g,E.spells.mastery.pattern));assert.deepEqual(p.reserved,[9]);g.phase='roll';assert.equal(E.canCast(g,1),false);assert.ok(E.roll(g,12));assert.equal(g.roll,12);g.phase='roll';p.casts=0;p.spells.push('chaos');p.magic=10;assert.ok(E.cast(g,2));const before=g.order.flat();assert.ok(E.chaosShift(g));assert.equal(g.order.flat().filter((r,i)=>r!==before[i]).length,2);assert.equal(p.chaos,false);assert.equal(g.order.flat().indexOf(9),before.indexOf(9));});

test('Wizarding simultaneous replay groups two wizards moving entirely within the same room',()=>{const {createWizardingLan}=require('./wizarding-lan'),a=createWizardingLan({fast:true,rng:()=>0}),h={id:'h',name:'A',role:'host',avatar:'colour:red',online:true,contestant:true},p={id:'p',name:'B',role:'player',avatar:'colour:yellow',online:true,contestant:true},tv={role:'tv'};a.start([h,p]);const v=x=>a.view(x,true),cmd=(who,type,value)=>a.command(who,{matchId:v(who).id,serial:v(who).wizard.actionSerial,type,value});cmd(h,'wizardReady',{house:0});cmd(p,'wizardReady',{house:1});const g=a.testState();for(const q of g.players){q.loc='gate:4';q.discovered=[4];}for(const who of [h,p]){cmd(who,'wizardRoll');const dest=v(who).wizard.personal.reachable.find(r=>g.nodes[r.id].room===4&&!r.transition&&!r.stop);assert.ok(dest);cmd(who,'wizardMoveTo',dest.id);}a.tick();const replay=v(tv).wizard.replay;assert.deepEqual(replay.routes.map(r=>r.player),[0,1]);assert.ok(replay.routes.every(r=>r.steps.every(id=>g.nodes[id].room===4)));});

test('Wizarding mystery bean probabilities and flavours are authoritative',()=>{const E=require('./wizarding-engine');const samples=[[0,'gain','Butterscotch'],[.2,'lose','Rotten egg'],[.275,'slow','Sleepy lavender'],[.35,'nothing','Vanilla'],[.949999,'nothing','Chocolate mint'],[.95,'mystery','Unknown flavour'],[.99999,'mystery','Unknown flavour']];for(const [draw,kind,flavour] of samples){const g=E.create([{name:'A',house:0},{name:'B',house:1}],()=>.4),p=E.active(g);p.loc='c:7,6';if(!g.beanLocations.includes('c:8,6')){g.beanLocations[0]='c:8,6';g.nodes=E.board(g.order,g.beanLocations);}p.ward=true;g.rng=()=>draw;assert.ok(E.roll(g,1));assert.ok(E.moveTo(g,'c:8,6'));assert.equal(g.result.bean,kind);assert.equal(g.result.flavour,flavour);assert.equal(p.ward,false);assert.ok(Number.isInteger(g.result.receipt));}});
test('Wizarding mystery beans settle only at public reveal and save stable receipts',()=>{const {createWizardingLan}=require('./wizarding-lan'),grants=[],a=createWizardingLan({fast:true,rng:()=>.4,grantBeanBox:(...args)=>{grants.push(args);return true}}),h={id:'h',name:'A',role:'host',avatar:'colour:red',online:true,contestant:true},p={id:'p',name:'B',role:'player',avatar:'colour:yellow',online:true,contestant:true},tv={role:'tv'};a.start([h,p]);const v=x=>a.view(x,true),cmd=(who,type,value)=>a.command(who,{matchId:v(who).id,serial:v(who).wizard.actionSerial,type,value});cmd(h,'wizardReady',{house:0});cmd(p,'wizardReady',{house:1});const g=a.testState();g.players[0].loc='c:7,6';if(!g.beanLocations.includes('c:8,6')){g.beanLocations[0]='c:8,6';g.nodes=require('./wizarding-engine').board(g.order,g.beanLocations);}g.rng=()=>0;cmd(h,'wizardRoll');g.rng=()=>.96;cmd(h,'wizardMoveTo','c:8,6');assert.equal(grants.length,0);assert.equal(v(tv).wizard.beanReveal,null);g.rng=()=>0;cmd(p,'wizardRoll');cmd(p,'wizardMoveTo',v(p).wizard.personal.reachable.find(r=>!r.transition&&!r.stop).id);for(let i=0;i<5&&!v(tv).wizard.beanReveal;i++)a.tick();assert.equal(grants.length,1);assert.equal(v(tv).wizard.beanReveal.boxStatus,'awarded');assert.equal(grants[0][0],g.beanRewardId);const data=a.checkpoint(),b=createWizardingLan({fast:true,grantBeanBox:()=>{throw Error('duplicate grant')}});b.restore(data);assert.equal(b.testState().beanRewardId,g.beanRewardId);assert.equal(b.view(tv,true).wizard.beanReveal.boxStatus,'awarded');});

test('Wizarding cooldowns replace power and recharge on actual turns',()=>{const E=require('./wizarding-engine'),g=E.create([{name:'A',house:0},{name:'B',house:3}],()=>.42),p=E.active(g);assert.equal(p.magic,undefined);p.spells=['focus'];assert.ok(E.cast(g,0,5));assert.equal(E.cooldown(p,'focus'),3);assert.ok(E.end(g));assert.ok(E.end(g));assert.equal(E.cooldown(p,'focus'),2);assert.equal(E.canCast(g,0),false);E.advanceTurn(p);E.advanceTurn(p);p.nextWand=null;assert.equal(E.cooldown(p,'focus'),0);assert.ok(E.canCast(g,0));const blue=g.players[1];blue.turns=2;blue.cooldowns.ward=4;E.advanceTurn(blue);assert.equal(E.cooldown(blue,'ward'),3);});

test('Wizarding generates 12 distinct bean spots per match and retains them through castle shifts',()=>{const E=require('./wizarding-engine'),seeded=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296),g=E.create([{name:'A',house:0},{name:'B',house:1}],seeded(3),{shiftMode:'full'}),h=E.create([{name:'A',house:0},{name:'B',house:1}],seeded(4));assert.equal(g.beanLocations.length,12);assert.equal(new Set(g.beanLocations).size,12);assert.notDeepEqual(g.beanLocations,h.beanLocations);assert.deepEqual(Object.values(g.nodes).filter(n=>n.bean).map(n=>n.id).sort(),g.beanLocations.slice().sort());assert.ok(E.shift(g));assert.deepEqual(Object.values(g.nodes).filter(n=>n.bean).map(n=>n.id).sort(),g.beanLocations.slice().sort());assert.equal(E.ordinaryBeans.length,10);});

test('Wizarding opening announces selected houses and actual errands once, before movement',()=>{const {createWizardingLan}=require('./wizarding-lan');let clock=1000;const a=createWizardingLan({fast:true,now:()=>clock,rng:()=>.42}),h={id:'h',name:'A',role:'host',avatar:'colour:red',online:true,contestant:true},p={id:'p',name:'B',role:'player',avatar:'colour:blue',online:true,contestant:true},tv={role:'tv'};a.start([h,p],{opening:true});const v=x=>a.view(x,true),cmd=(who,type,value)=>a.command(who,{matchId:v(who).id,serial:v(who).wizard.actionSerial,type,value});cmd(h,'wizardReady',{house:0});cmd(p,'wizardReady',{house:3});assert.equal(v(tv).phase,'opening');assert.equal(v(h).actionWindow,null);assert.throws(()=>cmd(h,'wizardRoll'));const slides=[];while(v(tv).wizard.opening&&slides.length<20){slides.push(v(tv).wizard.opening);clock+=5;a.tick();}assert.equal(v(h).phase,'roll');assert.ok(v(h).actionWindow);assert.deepEqual(slides.filter(s=>s.house!==undefined).map(s=>s.house),[0,3]);assert.deepEqual(slides.filter(s=>s.reward).map(s=>s.reward),[50,75,100]);assert.ok(slides[0].text.includes('Professor Mumble'));assert.ok(slides.at(-1).title.includes('common room'));assert.equal(v(tv).wizard.opening,null);});

test('Wizarding Emberway cooldown and Moonmere second sight are bounded and distinct',()=>{const E=require('./wizarding-engine'),g=E.create([{name:'A',house:0},{name:'B',house:2},{name:'C',house:3}],()=>.42),p=g.players[0],green=g.players[1],blue=g.players[2];p.emberwayCooldown=3;assert.equal(E.emberwayReady(p),false);for(let i=0;i<2;i++)E.advanceTurn(p);assert.equal(E.emberwayReady(p),false);E.advanceTurn(p);assert.equal(E.emberwayReady(p),true);green.emberwayCooldown=3;assert.equal(E.emberwayReady(green),true);g.turn=2;blue.loc='r3:goal';g.phase='roll';assert.ok(E.openPuzzle(g));const answer=blue.puzzles[3].answer,bad=answer.slice().reverse();assert.equal(E.submit(g,bad).retry,true);assert.equal(g.phase,'puzzle');assert.equal(blue.trialRetryUsed,true);assert.equal(E.submit(g,bad).ok,false);assert.equal(g.phase,'result');assert.equal(blue.puzzles[3].history.length,2);});

test('Wizarding opening uses banked fixed lines and prepared name segments, never a different narrator',()=>{const {createWizardingLan}=require('./wizarding-lan'),manifest=require('./dialogue/wizardingworld'),fixed=new Set(manifest.lines.map(l=>l.text));let clock=1000;const prepared=[],a=createWizardingLan({fast:true,now:()=>clock,rng:()=>.42,prepareNames:n=>prepared.push(...n),chooseVoice:text=>fixed.has(text)?{text,bank:true,voice:'bm_george',slot:1,duration:1000}:null,chooseSequence:parts=>parts.every(t=>fixed.has(t)||prepared.includes(t))?{parts,bank:true,voice:'bm_george',slot:1,duration:1000}:null}),h={id:'h',name:'A',role:'host',avatar:'colour:red',online:true,contestant:true},p={id:'p',name:'B',role:'player',avatar:'colour:blue',online:true,contestant:true},tv={role:'tv'};a.start([h,p],{opening:true});const v=x=>a.view(x,true),cmd=(who,type,value)=>a.command(who,{matchId:v(who).id,serial:v(who).wizard.actionSerial,type,value});cmd(h,'wizardReady',{house:0});cmd(p,'wizardReady',{house:3});assert.deepEqual(prepared,['A.','B.']);let houses=0;while(v(tv).wizard.opening){const m=v(tv),cue=m.cues[0];assert.ok(cue.bank&&cue.preparedOnly);assert.equal(cue.text,m.wizard.opening.text);if(m.wizard.opening.house!==undefined){houses++;assert.ok(cue.parts.length>=2);assert.ok(cue.parts.every(t=>fixed.has(t)||prepared.includes(t)));}clock+=5;a.tick();}assert.equal(houses,2);assert.equal(manifest.lines.filter(l=>/^shift-room-/.test(l.id)).length,12);});

test('Wizarding trial difficulties and immediate serpent stepping remember tested stones',()=>{const E=require('./wizarding-engine');for(const [level,expected] of [['easy',[2,4,3,3,3]],['medium',[3,8,4,3,4]],['hard',[4,12,5,4,5]]]){const g=E.create([{name:'A',house:2},{name:'B',house:0}],()=>.42,{trialDifficulty:level}),p=E.active(g),d=E.difficulty(g);assert.deepEqual([p.puzzles[0].answer.length,d.garden.length,p.puzzles[2].answer.length,d.lanes,p.puzzles[3].answer.length],expected);p.loc='r2:goal';assert.ok(E.openPuzzle(g));const z=p.puzzles[2];assert.ok(E.serpentStep(g,z.answer[0]).step);assert.equal(z.known,1);assert.equal(E.serpentStep(g,(z.answer[1]+1)%d.lanes).ok,false);assert.equal(g.phase,'result');assert.deepEqual(z.history[0].guess,[z.answer[0],(z.answer[1]+1)%d.lanes]);assert.equal(z.history[0].safe,1);assert.equal(z.path.length,0);assert.ok(E.end(g));assert.ok(E.end(g));assert.ok(E.openPuzzle(g));for(const lane of z.answer)assert.ok(E.serpentStep(g,lane).ok);assert.equal(g.phase,'result');assert.ok(p.items.includes(2));}});
test('Wizarding serpent TV mirrors steps, rejects bulk guesses and restores partial crossing',()=>{const {createWizardingLan}=require('./wizarding-lan'),a=createWizardingLan({fast:true,rng:()=>.42}),h={id:'h',name:'A',role:'host',avatar:'colour:red',online:true,contestant:true},p={id:'p',name:'B',role:'player',avatar:'colour:blue',online:true,contestant:true},tv={role:'tv'};a.start([h,p],{simultaneous:false,trialDifficulty:'hard'});const v=x=>a.view(x,true),cmd=(who,type,value)=>a.command(who,{matchId:v(who).id,serial:v(who).wizard.actionSerial,type,value});cmd(h,'wizardReady',{house:2});cmd(p,'wizardReady',{house:1});const g=a.testState(),z=g.players[0].puzzles[2];g.players[0].loc='r2:goal';cmd(h,'wizardTrial');assert.equal(v(tv).wizard.publicTrial.count,5);assert.equal(v(tv).wizard.publicTrial.options,4);assert.throws(()=>cmd(h,'wizardAnswer',z.answer));assert.throws(()=>cmd(p,'wizardSerpentStep',0));cmd(h,'wizardSerpentStep',z.answer[0]);assert.deepEqual(v(tv).wizard.publicTrial.path,[z.answer[0]]);assert.equal(v(p).wizard.personal.trial,null);assert.ok(!JSON.stringify(v(tv)).includes('"answer"'));const b=createWizardingLan({fast:true});b.restore(a.checkpoint(),[h,p]);assert.deepEqual(b.view(h,true).wizard.personal.trial.path,[z.answer[0]]);cmd(h,'wizardSerpentStep',(z.answer[1]+1)%4);assert.equal(v(tv).wizard.publicTrial.result.ok,false);assert.ok(v(tv).wizard.publicTrial.tested.some(s=>s.step===1&&!s.safe));});

test('Wizarding house lore has three distinct prepared introductions per house',()=>{const m=require('./dialogue/wizardingworld');assert.equal(m.version,'1.9');for(const [i,ingredient] of ['Phoenix Feather','Enchanted Mushroom','Serpent Scale','Moonstone'].entries()){const lines=m.lines.filter(l=>l.id==='house-'+i||l.id.startsWith('house-'+i+'-v'));assert.equal(lines.length,3);assert.equal(new Set(lines.map(l=>l.text)).size,3);assert.ok(lines.every(l=>l.kind==='fixed'&&l.text.includes(ingredient)&&l.text.split(' ').length>13));}});
