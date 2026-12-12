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
 room.action(h.token,{type:'game',value:'fortunes'});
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

test('Survey dialogue manifest is coherent and two-host runtime preserves questions and speaker order',async()=>{
 const {createEngine}=require('./survey-engine'),script=require('./dialogue/fortunes');
 const byId=new Map(script.lines.map(l=>[l.id,l]));
 assert.equal(byId.size,script.lines.length);
 for(const l of script.lines){assert.ok([1,2].includes(l.slot));assert.ok(l.text.trim());assert.ok(!l.text.replace(/\{\{voice[12]\}\}/g,'').includes('{'));}
 for(const group of script.exchanges){assert.ok(group.cues.length===2||group.cues.length===3);assert.ok(group.cues.every(id=>byId.has(id)));const slots=group.cues.map(id=>byId.get(id).slot);assert.ok(slots.every((s,i)=>i===0||s!==slots[i-1]));}
 assert.ok(script.exchanges.some(x=>x.cues.length===3&&x.cues.map(id=>byId.get(id).slot).join(',')==='1,2,1'));
 for(const t of script.templates)assert.ok(t.fallback.every(id=>byId.get(id)?.slot===t.slot));
 const host={id:'H',role:'host',name:'Host',contestant:false,online:true},tv={id:'TV',role:'tv',name:'TV'},ps=[0,1,0,1].map((team,i)=>({id:'p'+i,role:'player',name:'Player '+i,team,contestant:true,online:true,bot:false,avatar:'🐼'}));
 let engine,cues=new Map(),requests=[],prepares=[];
 const collect=()=>{if(engine?.active())for(const c of engine.view(tv,true).cues)cues.set(c.id,c);};
 engine=createEngine({fast:true,onChange:collect,voiceAssignment:()=>({explicit:true,primary:'jerry',secondary:'janine'}),prepareVoice:(...args)=>prepares.push(args),chooseVoice:(text,{slot=1,fallback=[]}={})=>{requests.push({text,slot,fallback});return {text,slot,voice:slot===2?'janine':'jerry',speaker:slot===2?'Janine':'Jerry',bank:true,duration:1};}});
 const wait=async phase=>{const until=Date.now()+6000;while(engine.testState().phase!==phase&&Date.now()<until)await new Promise(r=>setTimeout(r,5));assert.equal(engine.testState().phase,phase);};
 const cmd=(p,type,value)=>{const v=engine.view(p,true);engine.command(p,{matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex,type,value});};
 try{
  engine.start([host,...ps],{length:'quick',pacing:true,voice:true,sound:false,teams:'manual',teamById:Object.fromEntries(ps.map(p=>[p.id,p.team]))});
  cmd(host,'beginShow');await wait('buzz');let g=engine.testState(),device=i=>ps.find(p=>p.id===g.roster[i].id);
  let opening=[...cues.values()].filter(c=>c.speak&&c.text);
  assert.equal(opening[0].slot,1);assert.equal(opening[1].slot,2);
  assert.ok(opening[0].text.includes('Jerry'));assert.ok(opening[1].text.includes('Janine'));
  const expected=script.lines.filter(l=>l.id==='intro-jerry'||/^intro-variant-\d-j$/.test(l.id));assert.ok(expected.some(l=>l.text.replaceAll('{{voice1}}','Jerry')===opening[0].text));
  assert.ok(!opening.some(c=>c.text.includes('{{voice')));
  assert.equal(g.deadline> Date.now(),true);assert.equal(prepares.length,0,'fixed dialogue did not queue runtime generation');
  for(let r=0;r<3;r++){
   cmd(device(g.nominees[0]),'buzz');await wait('face1');cmd(device(g.actor),'guess',g.questions[g.r].a[0][0]);await wait('choice');cmd(device(g.actor),'choice',false);await wait('play');
   while(g.phase==='play'){cmd(device(g.actor),'guess',g.questions[g.r].a.find((a,i)=>!g.opened.includes(i))[0]);let until=Date.now()+6000;while(g.phase==='presentation'&&Date.now()<until)await new Promise(r=>setTimeout(r,5));assert.notEqual(g.phase,'presentation');}
   await wait('roundEnd');assert.ok([...cues.values()].some(c=>c.slot===2&&c.text.includes('banks')));cmd(host,'nextRound');await wait(r===2?'finaleSetup':'buzz');
  }
  cmd(host,'beginFinale');await wait('finalePlay');
  for(let i=0;i<5;i++){let q=g.finale.questions[i];cmd(device(g.finale.players[0]),'finaleAnswer',q.a[0][0]);cmd(device(g.finale.players[1]),'finaleAnswer',q.a[1][0]);if(i<4)await wait('finalePlay');}
  await wait('finaleResult');assert.equal(g.finale.bonus,1500);
  const spoken=[...cues.values()];assert.ok(spoken.some(c=>c.slot===1&&c.text.includes('All five top answers!')));assert.ok(spoken.some(c=>c.slot===2&&c.text.includes('five hundred pound bonus')));
  for(const q of g.finale.questions){assert.ok(requests.filter(r=>r.text===q.q).length>=2);assert.ok(requests.filter(r=>r.text===q.q).every(r=>r.fallback.length===0),'question cannot be replaced by generic suspense');}
  assert.equal(engine.view(ps[0],true).cues.length,0,'phone cannot receive the TV audio queue');
  cmd(host,'finishMatch');await wait('finish');
 }finally{engine.stop();}
});
test('Survey single-host runtime skips optional co-host introduction and banter',async()=>{
 const {createEngine}=require('./survey-engine');let engine,slots=[];
 engine=createEngine({fast:true,voiceAssignment:()=>({explicit:true,primary:'jerry',secondary:null}),chooseVoice:(text,{slot=1}={})=>{slots.push(slot);return {text,slot,speaker:'Jerry',bank:true,duration:1};}});
 const host={id:'h',role:'host',name:'Host',contestant:true,online:true,bot:false,avatar:'🐼'},p={id:'p',role:'player',name:'Player',contestant:true,online:true,bot:false,avatar:'🐧'},tv={id:'tv',role:'tv'};
 try{engine.start([host,p],{pacing:true,voice:true,sound:false});let v=engine.view(host,true);engine.command(host,{matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex,type:'beginShow'});const until=Date.now()+5000;while(engine.testState().phase!=='buzz'&&Date.now()<until)await new Promise(r=>setTimeout(r,5));assert.equal(engine.testState().phase,'buzz');assert.ok(slots.every(s=>s===1));assert.ok(!engine.view(tv,true).cues.some(c=>c.text.includes('Janine')));}finally{engine.stop();}
});

test('Survey loading prepares both speakers, gates start, reports progress and disallows host skip',async()=>{
 const {createEngine}=require('./survey-engine');let submitted=[],progress=null,cancelled=0;
 const host={id:'h',role:'host',name:'Host',contestant:true,online:true,avatar:'🐼'},p={id:'p',role:'player',name:'Player',contestant:true,online:true,avatar:'🐧'},tv={id:'tv',role:'tv'};
 const engine=createEngine({fast:true,voiceAssignment:()=>({explicit:true,primary:'jerry',secondary:'janine'}),chooseVoice:(text,{slot=1}={})=>({text,slot,speaker:slot===2?'Janine':'Jerry',bank:true,duration:1}),prepareNames:lines=>{submitted=lines;return progress={total:lines.length,ready:1,failed:0,active:true};},nameProgress:()=>progress,cancelNames:()=>{cancelled++;}});
 const cmd=(m,type)=>{const v=engine.view(m,true);engine.command(m,{type,matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex});};
 try{engine.start([host,p],{voice:true,pacing:true,sound:false});assert.equal(engine.testState().phase,'loading');assert.equal(engine.testState().deadline,0);assert.ok(submitted.some(l=>l.text==='Player'&&l.slot===2));assert.ok(submitted.some(l=>l.text==='Player, over to you.'&&l.slot===1));for(const device of [host,p,tv]){const view=engine.view(device,true);assert.ok(view.html.includes('data-survey-holding-message'));assert.ok(!/voice clips|learning your names|progressbar|unavailable|personalised/i.test(view.html));assert.ok(Number.isFinite(view.loadingStarted));}assert.ok(!engine.view(tv,true).html.includes('Continue to the show'));assert.ok(!engine.view(host,true).html.includes('Continue to the show'));assert.throws(()=>cmd(p,'skipLoading'),/Only the party host/);assert.throws(()=>cmd(host,'beginShow'));assert.throws(()=>cmd(host,'skipLoading'),/starts automatically/);progress.active=false;progress.ready=progress.total;const end=Date.now()+1000;while(engine.testState().phase==='loading'&&Date.now()<end)await new Promise(r=>setTimeout(r,10));assert.equal(engine.testState().phase,'intro');assert.equal(cancelled,1);assert.ok(!engine.testState().nameLoading.skipped);assert.ok(!/personalised clips|fallback narration/i.test(engine.view(host,true).html));}finally{engine.stop();}
});
test('Survey loading completes automatically and voice-off bypasses synthesis',async()=>{
 const {createEngine}=require('./survey-engine');let pstate,requests=0;
 const host={id:'h',role:'host',name:'H',contestant:true,online:true,avatar:'🐼'},p={id:'p',role:'player',name:'P',contestant:true,online:true,avatar:'🐧'};
 const engine=createEngine({fast:true,voiceAssignment:()=>({explicit:true,primary:'jerry',secondary:null}),prepareNames:lines=>{requests++;return pstate={total:lines.length,ready:lines.length,failed:0,active:false};},nameProgress:()=>pstate});
 try{engine.start([host,p],{voice:true});assert.equal(engine.testState().phase,'loading');const end=Date.now()+1000;while(engine.testState().phase==='loading'&&Date.now()<end)await new Promise(r=>setTimeout(r,10));assert.equal(engine.testState().phase,'intro');assert.equal(engine.testState().nameLoading.unavailable,0);engine.stop();engine.start([host,p],{voice:false});assert.equal(engine.testState().phase,'intro');assert.equal(requests,1);}finally{engine.stop();}
});

test('Survey loading times out without blocking the show and clears preparation on return',async()=>{
 const {createEngine}=require('./survey-engine');let cancelled=0;
 const host={id:'h',role:'host',name:'H',contestant:true,online:true,avatar:'🐼'},p={id:'p',role:'player',name:'P',contestant:true,online:true,avatar:'🐧'};
 const engine=createEngine({fast:true,voiceAssignment:()=>({explicit:true,primary:'jerry',secondary:null}),prepareNames:()=>({total:2,ready:0,failed:0,active:true}),nameProgress:()=>({total:2,ready:0,failed:0,active:true}),cancelNames:()=>{cancelled++;}});
 try{engine.start([host,p],{voice:true});const end=Date.now()+1500;while(engine.testState().phase==='loading'&&Date.now()<end)await new Promise(r=>setTimeout(r,10));assert.equal(engine.testState().phase,'intro');assert.equal(engine.testState().nameLoading.unavailable,2);assert.equal(cancelled,1);const a=engine.view(host,true);engine.command(host,{type:'return',matchId:a.id});assert.equal(engine.active(),false);assert.equal(cancelled,2);}finally{engine.stop();}
});

test('Survey automatic opening hides face-off, skips redundant suspense and shows pending submission and sound cues',async()=>{
 const {createEngine}=require('./survey-engine');let seen=[],engine;
 const host={id:'h',role:'host',name:'Host',contestant:true,online:true,avatar:'🐼'},p={id:'p',role:'player',name:'Player',contestant:true,online:true,avatar:'🐧'},tv={id:'tv',role:'tv'};
 engine=createEngine({fast:true,autoStart:true,voiceAssignment:()=>({explicit:true,primary:'jerry',secondary:'janine'}),chooseVoice:(text,{slot=1}={})=>({text,slot,speaker:slot===2?'Janine':'Jerry',bank:true,duration:1}),onChange:()=>{if(engine?.active()){const v=engine.view(tv,true);seen.push({html:v.html,phase:v.phase,cues:v.cues});}}});
 const wait=async phase=>{const end=Date.now()+5000;while(engine.testState().phase!==phase&&Date.now()<end)await new Promise(r=>setTimeout(r,5));assert.equal(engine.testState().phase,phase);};
 const cmd=(m,type,value)=>{const v=engine.view(m,true);engine.command(m,{type,value,matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex});};
 try{engine.start([host,p],{voice:true,pacing:true,sound:true});await wait('buzz');assert.ok(seen.some(x=>x.html.includes('WELCOME TO THE SHOW')&&x.html.includes('survey-host-portrait')));assert.ok(seen.filter(x=>x.html.includes('WELCOME TO THE SHOW')).every(x=>!x.html.includes('face-contestant')));let g=engine.testState(),device=i=>g.roster[i].id==='h'?host:p;cmd(device(g.nominees[0]),'buzz');await wait('face1');const ans=g.questions[g.r].a[0][0];cmd(device(g.actor),'guess',ans);await wait('choice');assert.ok(seen.some(x=>x.html.includes('latest-submission pending')&&x.html.includes(ans)));let cues=engine.view(tv,true).cues;assert.ok(cues.some(x=>x.kind==='topStar'));assert.ok(cues.some(x=>x.speak&&x.text==='It is there!'));assert.equal(cues.filter(x=>x.kind==='suspense').length,1,'one suspense sound before board reveal');assert.ok(cues.some(x=>x.speak&&x.text===ans+'!'),'canonical answer spoken independently');assert.ok(cues.some(x=>x.speak&&['Is it thereeeee?',"Let's see if it's up there!",'Right then. Show us the answer!','What does our survey think?'].includes(x.text)),'prepared catchphrase is spoken');cmd(device(g.actor),'choice',false);await wait('play');cmd(device(g.actor),'guess','synthetic definitely incorrect answer');await wait('play');assert.ok(engine.view(tv,true).cues.some(x=>x.kind==='wrong'));}finally{engine.stop();}
});

test('Survey team reveal and safe skip are authoritative; both teams retain points as cash',async()=>{
 const {createEngine}=require('./survey-engine');let engine,seen=[];
 const host={id:'h',role:'host',name:'Host',contestant:true,online:true,avatar:'🐼'},p={id:'p',role:'player',name:'Player',contestant:true,online:true,avatar:'🐧'},tv={id:'tv',role:'tv'};
 engine=createEngine({fast:true,autoStart:true,voiceAssignment:()=>({explicit:true,primary:'jerry',secondary:'janine'}),chooseVoice:(text,{slot=1}={})=>({text,slot,speaker:slot===2?'Janine':'Jerry',bank:true,duration:1}),onChange:()=>{if(engine?.active()){let a=engine.view(host,true),b=engine.view(tv,true);seen.push({team:a.team,phase:a.phase,html:b.html,message:b.message});}}});
 const wait=async phase=>{const end=Date.now()+5000;while(engine.testState().phase!==phase&&Date.now()<end)await new Promise(r=>setTimeout(r,5));assert.equal(engine.testState().phase,phase);};
 const cmd=(m,type,value)=>{const v=engine.view(m,true);engine.command(m,{type,value,matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex});};
 try{engine.start([host,p],{voice:true,pacing:true,sound:false,finale:false,length:'quick',teams:'manual',teamById:{h:0,p:1}});assert.equal(engine.view(host,true).team,null);await wait('presentation');assert.throws(()=>cmd(p,'skipScene'),/Only the party host/);cmd(host,'skipScene');await wait('buzz');assert.equal(engine.view(host,true).team,0);assert.throws(()=>cmd(host,'skipScene'),/No presentation/);assert.ok(engine.testState().deadline>Date.now());let g=engine.testState();g.scores=[101,48];g.phase='roundEnd';g.r=g.questions.length-1;cmd(host,'nextRound');assert.equal(g.stats[0].winningsPence,10100);assert.equal(g.stats[1].winningsPence,4800);assert.ok(engine.view(tv,true).html.includes('PLAYER LEADERBOARD'));cmd(host,'skipScene');assert.equal(g.awardsComplete,true);assert.equal(g.awardsShown,g.awards.length);assert.ok(engine.view(host,true).html.includes('Return everyone to lobby'));}finally{engine.stop();}
});

test('Survey Janine reveals teams in sync and exact three-line farewell follows awards',async()=>{
 const {createEngine}=require('./survey-engine');let engine,seen=[],spoken=new Map();
 const h={id:'h',role:'host',name:'H',contestant:true,online:true,avatar:'🐼'},p={id:'p',role:'player',name:'P',contestant:true,online:true,avatar:'🐧'},tv={id:'tv',role:'tv'};
 engine=createEngine({fast:true,autoStart:true,voiceAssignment:()=>({explicit:true,primary:'jerry',secondary:'janine'}),chooseVoice:(text,{slot=1}={})=>({text,slot,speaker:slot===2?'Janine':'Jerry',bank:true,duration:1}),onChange:()=>{if(engine?.active()){const v=engine.view(tv,true),a=engine.view(h,true);seen.push({message:v.message,team:a.team,revealed:a.teamsRevealed});for(const cue of v.cues)if(cue.speak)spoken.set(cue.id,cue);}}});
 const wait=async fn=>{const end=Date.now()+5000;while(!fn()&&Date.now()<end)await new Promise(r=>setTimeout(r,5));assert.ok(fn());};
 try{engine.start([h,p],{voice:true,pacing:true,sound:false,finale:false,length:'quick',teams:'manual',teamById:{h:0,p:1}});await wait(()=>engine.testState().phase==='buzz');const reveal=seen.find(v=>v.revealed);assert.equal(reveal.message,"Let's welcome the teams!");assert.equal(reveal.team,0);assert.ok([...spoken.values()].some(c=>c.text==="Let's welcome the teams!"&&c.slot===2));const g=engine.testState();g.scores=[54,54];g.phase='roundEnd';g.r=g.questions.length-1;const v=engine.view(h,true);engine.command(h,{type:'nextRound',matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex});await wait(()=>g.awardsComplete);assert.equal(g.stats[0].winningsPence,5400);assert.equal(g.stats[1].winningsPence,5400);assert.deepEqual([...spoken.values()].slice(-3).map(c=>[c.slot,c.text]),[[1,"That's the game. Say goodbye, Janine."],[2,"Goodbye, Janine."],[1,"See you all next time, folks!"]]);}finally{engine.stop();}
});

test('opening team pick and captain colours are authoritative and unique',()=>{const {createEngine}=require('./survey-engine'),engine=createEngine({fast:true});const host={id:'h',role:'host',name:'Host',contestant:false,online:true},tv={id:'tv',role:'tv'},ps=Array.from({length:4},(_,i)=>({id:'p'+i,role:'player',name:'Player '+i,avatar:'colour:purple',contestant:true,online:true}));const cmd=(p,type,value)=>{const v=engine.view(p,true);engine.command(p,{matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex,type,value});};try{engine.start([host,...ps],{teams:'players',openingTeams:true,customColours:true,pacing:false,voice:false,sound:false});cmd(host,'beginShow');assert.equal(engine.testState().phase,'teamPick');cmd(ps[0],'openingTeam',0);cmd(ps[1],'openingTeam',0);assert.throws(()=>cmd(ps[2],'openingTeam',0),/team is full/i);cmd(ps[2],'openingTeam',1);cmd(ps[3],'openingTeam',1);assert.equal(engine.testState().phase,'colourPick');const g=engine.testState(),device=i=>ps.find(p=>p.id===g.roster[i].id),captains=Array.from(g.captains,device),nonCaptain=ps.find(p=>!captains.includes(p));assert.equal(new Set(captains).size,2);assert.ok(nonCaptain);assert.equal(g.roster[g.captains[0]].team,0);assert.equal(g.roster[g.captains[1]].team,1);assert.throws(()=>cmd(nonCaptain,'captainColour','red'),/captain/);assert.throws(()=>cmd(captains[0],'captainColour','not-a-colour'),/Unknown colour/);cmd(captains[0],'captainColour','red');assert.equal(g.colourConfirmed[0],false);cmd(captains[0],'confirmCaptainColour');assert.throws(()=>cmd(captains[1],'captainColour','red'),/taken/);cmd(captains[1],'captainColour','teal');cmd(captains[1],'confirmCaptainColour');assert.equal(engine.testState().phase,'buzz');assert.deepEqual(Array.from(engine.view(tv,true).teamColours),['red','teal']);assert.ok(engine.view(tv,true).html.includes('TEAL'));}finally{engine.stop()}});

test('Survey family polish: preview then confirm captain colour; duel disabled; face-offs bounded',()=>{
 const {createEngine}=require('./survey-engine');
 const players=Array.from({length:4},(_,i)=>({id:'ss'+i,name:'Player '+i,role:i===0?'host':'player',contestant:true,online:true,avatar:'colour:blue'}));
 const g=createEngine({fast:true});
 try{
 g.start(players,{customColours:true,duel:true,pacing:false,voice:false,length:'quick',teams:'manual',teamById:{ss0:0,ss1:0,ss2:1,ss3:1}});
 const cmd=(p,type,value)=>{const v=g.view(p,true);return g.command(p,{type,value,matchId:v.id,phase:v.phase,serial:v.serial,round:v.round,finaleIndex:v.finaleIndex})};
 cmd(players[0],'beginShow');
 const s=g.testState();assert.equal(s.phase,'colourPick');assert.equal(s.types.length,3);assert.ok(!s.types.includes('duel'));
 const captain=t=>players.find(p=>p.id===s.roster[s.captains[t]].id);
 cmd(captain(0),'captainColour','green');assert.equal(s.colourConfirmed[0],false);
 cmd(captain(0),'captainColour','blue');assert.equal(s.teamColours[0],'blue');assert.equal(s.colourConfirmed[0],false);
 cmd(captain(0),'confirmCaptainColour');assert.equal(s.colourConfirmed[0],true);
 assert.throws(()=>cmd(captain(1),'captainColour','blue'),/taken/);
 cmd(captain(1),'captainColour','pink');cmd(captain(1),'confirmCaptainColour');
 assert.equal(s.phase,'buzz');const first=s.nominees.slice();
 const player=i=>players.find(p=>p.id===s.roster[i].id);
 cmd(player(s.nominees[0]),'buzz');cmd(player(s.actor),'guess','zzzz impossible answer 84726');cmd(player(s.actor),'guess','zzzz impossible answer 84727');assert.equal(s.phase,'buzz');assert.equal(s.faceAttempts,2);assert.equal(s.openBuzz,true);const retry=s.roster.findIndex((_,i)=>!first.includes(i));cmd(player(retry),'buzz');cmd(player(s.actor),'guess','zzzz impossible answer 84728');
 assert.equal(s.phase,'roundEnd');assert.equal(s.awardPoints,0);assert.equal(s.faceAttempts,2);assert.ok(s.hiddenPrize===null||s.hiddenPrize.valuePence<=50000);
 }finally{g.stop();}
});


test('Survey cash bonus is personal and awarded once',()=>{const {createEngine}=require('./survey-engine');const players=Array.from({length:4},(_,i)=>({id:'bonus'+i,name:'Player '+i,role:i===0?'host':'player',contestant:true,online:true,avatar:'colour:blue'}));const e=createEngine({fast:true});try{e.start(players,{pacing:false,voice:false,length:'quick',teams:'manual',teamById:{bonus0:0,bonus1:0,bonus2:1,bonus3:1}});const cmd=(p,type,value)=>{const v=e.view(p,true);return e.command(p,{type,value,matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex})};cmd(players[0],'beginShow');const g=e.testState();g.hiddenPrize={r:0,i:0,icon:'💷',name:'Bonus money',valuePence:0,wheelIndex:null,claimedBy:null};const player=players.find(p=>p.id===g.roster[g.nominees[0]].id);cmd(player,'buzz');cmd(player,'guess',g.questions[0].a[0][0]);const winner=g.hiddenPrize.claimedBy;assert.ok(winner!==null);assert.ok([50,100,150,50,200,100,250,50,300,100,150,500].includes(g.hiddenPrize.valuePence/100));assert.equal(g.stats[winner].bonusPence,g.hiddenPrize.valuePence);assert.equal(g.stats[winner].prizes.length,0);assert.equal(g.stats.reduce((n,p)=>n+p.bonusPence,0),g.hiddenPrize.valuePence);assert.throws(()=>cmd(player,'bonusSpin'),/bonus winner|already|moved/);}finally{e.stop()}});

 test('Survey shades is accepted as sunglasses, and both opening presenters have six additional scripts',()=>{const {createEngine}=require('./survey-engine');const players=[{id:'h',name:'Host',role:'host',contestant:true,online:true},{id:'p',name:'Player',role:'player',contestant:true,online:true}];const e=createEngine({fast:true});try{e.start(players,{voice:false,pacing:false,length:'quick'});const cmd=(p,type,value)=>{const v=e.view(p,true);return e.command(p,{type,value,matchId:v.id,phase:v.phase,serial:v.serial,round:v.round,finaleIndex:v.finaleIndex})};cmd(players[0],'beginShow');const s=e.testState();s.questions[s.r]={q:'Name something worn in bright sunlight.',a:[['Sunglasses',60,'sun glasses'],['Hat',40,'cap']]};const player=i=>players.find(p=>p.id===s.roster[i].id);cmd(player(s.nominees[0]),'buzz');cmd(player(s.actor),'guess','shades');assert.ok(s.opened.includes(0));assert.ok(s.answerLog.some(x=>x.value==='shades'&&x.status==='correct'));assert.ok(e.view(players[0],true).flaggable.some(x=>x.kind==='answer'&&x.text.includes('shades')));}finally{e.stop()}const lines=require('./dialogue/fortunes').lines;assert.equal(lines.filter(l=>/^intro-variant-\d-j$/.test(l.id)).length,6);assert.equal(lines.filter(l=>/^intro-variant-\d-n$/.test(l.id)).length,6);});

 test('Survey water can alias is accepted',()=>{const {createEngine}=require('./survey-engine');const players=[{id:'h',name:'Host',role:'host',contestant:true,online:true},{id:'p',name:'Player',role:'player',contestant:true,online:true}];const e=createEngine({fast:true});try{e.start(players,{voice:false,pacing:false,length:'quick'});const cmd=(p,type,value)=>{const v=e.view(p,true);return e.command(p,{type,value,matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex})};cmd(players[0],'beginShow');const s=e.testState();s.questions[s.r]={q:'Name something in a garden shed.',a:[['Watering can',60,'wateringcan'],['Spade',40,'shovel']]};const player=i=>players.find(p=>p.id===s.roster[i].id);cmd(player(s.nominees[0]),'buzz');cmd(player(s.actor),'guess','water can');assert.ok(s.opened.includes(0));assert.ok(s.answerLog.some(x=>x.value==='water can'&&x.status==='correct'));}finally{e.stop()}});

 test('Survey answer reactions are private until announcement, one per other player, and pay a single liked-answer award',()=>{const {createEngine}=require('./survey-engine');const h={id:'h',name:'Host',role:'host',contestant:true,online:true},p={id:'p',name:'Player',role:'player',contestant:true,online:true},tv={id:'tv',role:'tv'},e=createEngine({fast:true});try{e.start([h,p],{voice:false,pacing:false,length:'quick',teams:'manual',teamById:{h:0,p:1}});const cmd=(m,type,value)=>{const v=e.view(m,true);return e.command(m,{type,value,matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex})};cmd(h,'beginShow');const g=e.testState(),i=g.roster.findIndex(x=>x.id==='h');g.phase='presentation';g.actor=i;g.presentation={label:'ANSWER SUSPENSE',text:'Is it there?'};g.activeSubmission={actor:i,value:'Sunglasses',status:'pending',reactionId:1,visible:false,reactions:{}};assert.equal(e.view(p,true).answerReaction,null);assert.throws(()=>cmd(p,'answerReact',{id:1,kind:'good'}),/unavailable/);g.activeSubmission.visible=true;assert.equal(e.view(p,true).answerReaction.answer,'Sunglasses');assert.equal(e.view(h,true).answerReaction,null);assert.equal(e.view(tv,true).answerReaction,null);assert.throws(()=>cmd(h,'answerReact',{id:1,kind:'good'}),/unavailable/);assert.throws(()=>cmd(p,'answerReact',{id:0,kind:'good'}),/unavailable/);cmd(p,'answerReact',{id:1,kind:'good'});cmd(p,'answerReact',{id:1,kind:'good'});assert.equal(g.stats[i].answerLikes,1);cmd(p,'answerReact',{id:1,kind:'bad'});assert.equal(g.stats[i].answerLikes,0);assert.throws(()=>cmd(p,'answerReact',{id:1,kind:'neutral'}),/Unknown/);cmd(p,'answerReact',{id:1,kind:'good'});assert.equal(g.stats[i].answerLikes,1);g.activeSubmission.status='correct';cmd(p,'answerReact',{id:1,kind:'bad'});assert.equal(g.stats[i].answerLikes,0);cmd(p,'answerReact',{id:1,kind:'good'});g.phase='play';assert.throws(()=>cmd(p,'answerReact',{id:1,kind:'bad'}),/unavailable/);g.phase='roundEnd';g.scores=[0,0];cmd(h,'finishEarly');const award=g.awards.find(a=>a.title==='Most liked answers');assert.equal(award.bonusPence,2500);assert.deepEqual(Array.from(award.players),[i]);assert.equal(g.stats[i].winningsPence,2500);}finally{e.stop()}});

test('Bloobie mystery economy has 65 items, unique rewards, safe wallet and four unlocked reactions',()=>{const B=require('./avatars/cosmetics').mystery;assert.equal(B.items.length,65);assert.deepEqual(B.odds({}),{Common:40,Uncommon:35,Rare:20,Legendary:5});let p=B.normalise(),lifetime=10000000;const picked=[];assert.equal(p.owned.length,6);for(let i=0;i<59;i++){p=B.open(p,lifetime,'request-'+i,p.revision,()=>.999);picked.push(p.last.item);assert.equal(B.view(p,lifetime).lifetime,lifetime);}assert.equal(new Set(picked).size,59);assert.equal(p.spent,5800000);assert.equal(B.view(p,lifetime).canOpen,false);assert.throws(()=>B.open(p,lifetime,'request-final',p.revision),/No mystery rewards/);p=B.equip(p,'pattern','pattern:hypnotic-spiral',p.revision);p=B.equip(p,'patternColour','#234567',p.revision);p=B.equip(p,'reactions',['reaction:jump','reaction:spin','reaction:roll-laugh','reaction:backflip'],p.revision);assert.equal(p.look.patternColour,'#234567');assert.throws(()=>B.equip(p,'reactions',['reaction:jump','reaction:jump','reaction:spin','reaction:wave'],p.revision),/four different/);});

test('New Bloobie renderer exposes colour and clips the recolourable animated spiral',()=>{const B=require('./avatars/cosmetics').mystery,bridge=require('./avatars/legacy-bridge'),p=B.normalise({owned:['pattern:hypnotic-spiral','glow:blue-neon'],look:{pattern:'pattern:hypnotic-spiral',patternColour:'#234567',glow:'glow:blue-neon'}}),svg=bridge.render({avatar:'colour:teal',bloobie:B.appearance(p)});assert.match(svg,/papb-spiral/);assert.match(svg,/#234567/);assert.match(svg,/papb-glow/);assert.match(svg,/data-bloobie-colour="colour:teal"/);});

 test('Gifted boxes persist, cost no cash, and preserve the welcome box; paint requires unlock',()=>{const B=require('./avatars/cosmetics').mystery,bridge=require('./avatars/legacy-bridge');let p=B.gift(B.normalise());p=B.gift(p);assert.equal(B.view(p,0).gifts,2);p=B.open(p,0,'gift-open-1',p.revision,()=>.99);assert.equal(p.gifts,1);assert.equal(p.spent,0);assert.equal(p.freeUsed,false);p=B.open(p,0,'gift-open-2',p.revision,()=>.99);assert.equal(p.gifts,0);assert.equal(B.view(p,0).free,true);p=B.open(p,0,'gift-open-3',p.revision,()=>.99);assert.equal(p.freeUsed,true);assert.equal(p.spent,0);assert.throws(()=>B.equip(B.normalise(),'paint','paint:metallic',0),/not unlocked/);const q=B.normalise({owned:['paint:metallic','pattern:stars'],look:{paint:'paint:metallic',pattern:'pattern:stars',patternColour:'#234567'}});assert.equal(q.look.paint,'paint:metallic');assert.match(bridge.render({avatar:'colour:teal',bloobie:q.look}),/paint/);assert.equal(B.equip(q,'paint','none',q.revision).look.paint,'none');});
 test('Only the locally bound Phil profile can gift boxes, regardless of host or name',()=>{const {createRoom}=require('./server');const room=createRoom(Date.now,{fast:true});try{const phil=room.join({role:'player',name:'Phil'}),p=room.join({role:'player',name:'Recipient'}),tv=room.join({role:'tv',name:'TV'}),target=p.state.self.profileId;const gift=who=>room.action(who.token,{type:'giftMysteryBox',value:{profileId:target}});assert.throws(()=>gift(phil),/Developer profile only/);assert.throws(()=>room.deviceAdminAction({action:'bindDeveloper',id:target}),/Phil profile/);room.deviceAdminAction({action:'bindDeveloper',id:phil.state.self.profileId});assert.equal(room.state(phil.token).self.developer,true);assert.equal(room.state(p.token).self.developer,false);assert.throws(()=>gift(p),/Developer profile only/);assert.throws(()=>gift(tv),/Developer profile only/);gift(phil);const w=room.state(p.token).self.wardrobe;assert.equal(w.gifts,1);assert.equal(w.available,0);room.action(p.token,{type:'bloobieBox',value:{request:'test-gift-open',revision:w.revision}});const next=room.state(p.token).self.wardrobe;assert.equal(next.gifts,0);assert.equal(next.available,0);assert.equal(next.free,true);}finally{room.close()}});
