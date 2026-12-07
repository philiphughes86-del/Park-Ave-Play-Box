'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createRoom}=require('./server'),{createAdventureLan}=require('./adventure-lan'),{createSheepLan}=require('./sheep-lan'),{createCardsEngine}=require('./cards-engine'),{createEngine}=require('./survey-engine'),saves=require('./game-save');
const roster=Array.from({length:4},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:blue',role:i?'player':'host',contestant:true,online:true,bot:false})),host={id:'p0',role:'host'},tv={id:'tv',role:'tv'};
function copy(x){return JSON.parse(JSON.stringify(x))}
test('Adventure checkpoint preserves turn, committed gate, board, pending effects and next valid action',()=>{
 let now=1000;const opts={now:()=>now},a=createAdventureLan(opts),b=createAdventureLan(opts);
 a.start(roster,{board:'duck',showGuide:false});let v=a.view(tv,true);a.command(tv,{match:v.id,type:'adventureAck',seq:v.gate.seq},true);v=a.view(tv,true);
 const actor={id:v.adventure.actor,role:'player'};a.command(actor,{match:v.id,type:'adventureAction',action:'roll',revision:v.adventure.revision},true);
 const before=a.view(tv,true),save=copy(saves.capture('avalie',a));assert.ok(save);a.stop();now+=100000;assert.equal(saves.restore(save,{avalie:b}),true);
 const after=b.view(tv,true);assert.deepEqual(after.adventure,before.adventure);assert.equal(after.gate.seq,before.gate.seq);assert.equal(after.gate.until-now,save.data.gate.until);
 b.command(tv,{match:after.id,type:'adventureAck',seq:after.gate.seq},true);v=b.view(tv,true);const action=v.adventure.phase==='target'?'target':'roll';b.command({id:v.adventure.actor,role:'player'},{match:v.id,type:'adventureAction',action,value:v.adventure.targets[0],revision:v.adventure.revision},true);assert.equal(b.view(tv,true).adventure.revision,v.adventure.revision+1);b.stop();
});
test('Sheep private answer, remaining timer and scored review survive checkpoint',()=>{
 let now=1000;const opts={now:()=>now,fast:true},a=createSheepLan(opts),b=createSheepLan(opts),c=createSheepLan(opts);
 const cmd=(game,actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};
 const until=(game,phase)=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=100000;game.tick()}assert.equal(game.testState().phase,phase)};
 a.start(roster,{voice:false});until(a,'answer');const answer=a.testState().engine.questions[0].answers[0].label;cmd(a,host,'sheepSubmit',answer);const old=copy(a.testState().engine),save=copy(saves.capture('sheep',a));a.stop();now+=120000;
 assert.equal(saves.restore(save,{sheep:b}),true);assert.deepEqual(copy(b.testState().engine),old);assert.equal(b.testState().deadline-now,save.data.deadline);assert(!b.view({id:'p1',role:'player'},true).html.includes('✓ Answer locked'));
 for(const actor of roster.slice(1))cmd(b,actor,'sheepSubmit',answer);until(b,'ready');const scored=copy(b.testState().engine),ready=copy(saves.capture('sheep',b));b.stop();assert.equal(saves.restore(ready,{sheep:c}),true);assert.deepEqual(copy(c.testState().engine),scored);cmd(c,host,'sheepReview',{corrections:{p3:null}});assert.equal(c.testState().engine.players.find(p=>p.id==='p3').cash,-5000);c.stop();
});
test('Cards checkpoint retains private deck and hands, votes and timer',()=>{
 let now=1000;const opts={now:()=>now,fast:false,schedule:()=>null,cancel:()=>{}},a=createCardsEngine(opts),b=createCardsEngine(opts);
 a.start(roster,{adultConfirmed:true,voice:false});const old=copy(a.testState()),save=copy(saves.capture('stupidity',a));assert.ok(save);a.stop();now+=90000;assert.equal(saves.restore(save,{stupidity:b}),true);const after=b.testState();assert.deepEqual(after.deck,old.deck);assert.deepEqual(after.players,old.players);assert.deepEqual(after.submissions,old.submissions);assert.deepEqual(after.votes,old.votes);assert.equal(after.deadline-now,save.data.deadline);b.stop();
});
test('Survey stable round checkpoint retains hidden questions and teams, score and active buzzer',()=>{
 const a=createEngine({fast:true}),b=createEngine({fast:true});try{
 a.start(roster,{voice:false,pacing:false,sound:false});let v=a.view(host,true);a.command(host,{type:'beginShow',matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex});
 const old=copy(a.testState()),save=copy(saves.capture('fortunes',a));assert.ok(save);a.stop();assert.equal(saves.restore(save,{fortunes:b}),true);const restored=b.testState();assert.deepEqual(copy(restored.questions),old.questions);assert.deepEqual(copy(restored.roster),old.roster);assert.deepEqual(copy(restored.scores),old.scores);assert.equal(restored.phase,old.phase);assert.equal(b.view(tv,true).id,v.id);
 }finally{a.stop();b.stop();}
});
test('Incompatible active game returns same devices and host to lobby; save never exposed over snapshots',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-save-')),sessionFile=path.join(dir,'save.json');let a,b;
 try{
 a=createRoom(Date.now,{fast:true,sessionFile});const h=a.join({role:'player',name:'H'}),p=a.join({role:'player',name:'P'});a.action(h.token,{type:'game',value:'avalie'});a.action(h.token,{type:'matchStart',value:{showGuide:false}});a.saveHandover();a.close();
 const record=JSON.parse(fs.readFileSync(sessionFile));assert.equal(record.matchSave.id,'avalie');record.matchSave.rules++;fs.writeFileSync(sessionFile,JSON.stringify(record));
 b=createRoom(Date.now,{fast:true,sessionFile});const state=b.state(h.token);assert.equal(state.match,null);assert.equal(state.self.role,'host');assert.match(state.restoreNotice,/lobby/);assert.equal(b.state(p.token).self.id,p.state.self.id);assert.equal(JSON.stringify(state).includes('matchSave'),false);assert.equal(fs.existsSync(sessionFile+'.incompatible'),true);
 }finally{a?.close();b?.close();fs.rmSync(dir,{recursive:true,force:true});}
});
