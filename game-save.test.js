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
test('Sheep private answer, remaining timer and scored result survive checkpoint',()=>{
 let now=1000;const opts={now:()=>now,fast:true},a=createSheepLan(opts),b=createSheepLan(opts),c=createSheepLan(opts);
 const cmd=(game,actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};
 const until=(game,phase)=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=100000;game.tick()}assert.equal(game.testState().phase,phase)};
 a.start(roster,{voice:false});until(a,'answer');const answer=a.testState().engine.questions[0].answers[0].label;cmd(a,host,'sheepSubmit',answer);const old=copy(a.testState().engine),save=copy(saves.capture('sheep',a));a.stop();now+=120000;
 assert.equal(saves.restore(save,{sheep:b}),true);assert.deepEqual(copy(b.testState().engine),old);assert.equal(b.testState().deadline-now,save.data.deadline);assert(!b.view({id:'p1',role:'player'},true).html.includes('✓ Answer locked'));
 for(const actor of roster.slice(1))cmd(b,actor,'sheepSubmit',answer);until(b,'ready');const scored=copy(b.testState().engine),ready=copy(saves.capture('sheep',b));b.stop();assert.equal(saves.restore(ready,{sheep:c}),true);assert.deepEqual(copy(c.testState().engine),scored);assert.throws(()=>cmd(c,host,'sheepReview',{corrections:{p3:null}}),/Unknown action/);assert.deepEqual(copy(c.testState().engine),scored);c.stop();
});
test('Cards checkpoint retains private deck and hands, votes and timer',()=>{
 let now=1000;const opts={now:()=>now,fast:false,schedule:()=>null,cancel:()=>{}},a=createCardsEngine(opts),b=createCardsEngine(opts);
 a.start(roster,{adultConfirmed:true,voice:false});const old=copy(a.testState()),save=copy(saves.capture('stupidity',a));assert.ok(save);a.stop();now+=90000;assert.equal(saves.restore(save,{stupidity:b}),true);const after=b.testState();assert.deepEqual(after.questionPlan,old.questionPlan);assert.deepEqual(after.questionPlanStats,old.questionPlanStats);assert.deepEqual(after.questionTypeCounts,old.questionTypeCounts);assert.deepEqual(after.deck,old.deck);assert.deepEqual(after.itemDeck,old.itemDeck);assert.deepEqual(after.itemDiscard,old.itemDiscard);assert.deepEqual(after.wordDeck,old.wordDeck);assert.deepEqual(after.wordDiscard,old.wordDiscard);assert.deepEqual(after.personalQuestions,old.personalQuestions);assert.deepEqual(after.personalUsed,old.personalUsed);assert.deepEqual(after.players,old.players);assert.deepEqual(after.submissions,old.submissions);assert.deepEqual(after.votes,old.votes);assert.equal(after.deadline-now,save.data.deadline);b.stop();
});
test('Cards four-colour games preserve 2/2/2/2 hands and legal mixed blanks',()=>{
 const seenTypes=new Set();
 for(const pack of ['general','christmas','mixed'])for(const size of [3,8]){
  let now=1000,record;const actors=Array.from({length:size},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:blue',role:'player',contestant:true,online:true,bot:false}));
  const game=createCardsEngine({now:()=>now,schedule:()=>null,cancel:()=>{},onResult:r=>record=r});
  try{
   game.start(actors,{adultConfirmed:true,pack,mode:'rounds',limit:20,voice:false});const g=game.testState(),tick=()=>{now=g.deadline||now;game.tick();};
   const cmd=(actor,type,value)=>game.command(actor,{type,value,matchId:g.id,serial:g.serial,phase:g.phase});
   const questions=new Set();let previous;
   while(!g.done){
    assert.equal(g.phase,'draw');assert.ok(!questions.has(g.question));questions.add(g.question);
    assert.notEqual(g.lastQuestionType,previous);previous=g.lastQuestionType;assert.ok(g.slotTypes.length===2?g.lastQuestionType==='double':['answer','item','character','any','slogan','personal'].includes(g.lastQuestionType));assert.equal(Object.values(g.questionTypeCounts).reduce((n,v)=>n+v,0),g.round);assert.equal(g.questionPlan.length,20-g.round);
    assert.ok(g.slotTypes.length===1||g.slotTypes[0]!==g.slotTypes[1]||g.slotTypes[0]==='any');
    seenTypes.add(g.slotTypes.join('+'));assert.ok(g.slotTypes.every(x=>x==='any'));tick();
    for(const actor of actors){
     const p=g.players.find(x=>x.id===actor.id);
     assert.deepEqual(['answer','character','item','word'].map(t=>p.hand.filter(c=>c.type===t).length),[2,2,2,2]);
     const hand=p.hand.slice(),pick=[];
     for(const [j,t] of g.slotTypes.entries()){
      const next=g.slotTypes[j+1],i=hand.findIndex(c=>(t==='any'||c.type===t)&&(!next||next==='any'||hand.some(o=>o.id!==c.id&&o.type===next)));
      assert.ok(i>=0);pick.push(hand.splice(i,1)[0].id);
     }
     if(g.slotTypes[0]!=='any'){const wrong=p.hand.find(c=>c.type!==g.slotTypes[0]&&!pick.includes(c.id));assert.throws(()=>cmd(actor,'submit',[wrong.id,...pick.slice(1)]));}
     cmd(actor,'submit',{cards:pick,starCard:g.round===1?pick[0]:null});
    }
    while(g.phase==='reveal')tick();assert.equal(g.phase,'vote');
    for(const actor of actors)cmd(actor,'vote',g.entries.find(e=>!e.owners.includes(actor.id)).id);
    assert.equal(g.phase,'result');
    if(!g.done){for(const actor of actors){const p=g.players.find(x=>x.id===actor.id),ids=[p.hand.find(c=>c.type==='word').id,p.hand.find(c=>c.type==='answer').id];cmd(actor,'exchange',ids);assert.ok(p.hand.every(c=>!ids.includes(c.id)));}tick();}
   }
   assert.equal(g.round,20);assert.ok(g.questionTypeCounts.double>=1&&g.questionTypeCounts.double<=3);assert.ok(g.questionTypeCounts.slogan>=2);assert.ok(record);assert.equal(new Set(g.players.flatMap(p=>p.hand.map(c=>c.id))).size,size*8);
  }finally{game.stop();}
 }
 assert.ok(seenTypes.has('any'));assert.ok(seenTypes.has('any+any'));
});
test('Cards rejects old two-colour saves rather than corrupting hands',()=>{
 const game=createCardsEngine({schedule:()=>null,cancel:()=>{}});
 try{game.start(roster,{adultConfirmed:true,voice:false});const record=copy(saves.capture('stupidity',game));assert.equal(record.rules,11);assert.equal(record.save,4);game.stop();record.rules=1;record.save=1;assert.equal(saves.restore(record,{stupidity:game}),false);assert.equal(game.active(),false);}finally{game.stop();}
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

test('Cards timeout skips absent submissions and preserves hands; all colours legal',()=>{let now=1000;const g=createCardsEngine({now:()=>now,schedule:()=>null,cancel:()=>{}});const players=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,role:'player',contestant:true,online:true}));try{g.start(players,{adultConfirmed:true,voice:false});let s=g.testState();now=s.deadline;g.tick();assert.equal(s.phase,'submit');assert.equal(s.deadline-now,60000);assert.ok(s.slotTypes.every(x=>x==='any'));now=s.deadline;g.tick();assert.equal(s.phase,'result');assert.equal(s.deadline-now,30000);assert.equal(s.entries.length,0);assert.ok(s.players.every(p=>p.hand.length===8));now=s.deadline;g.tick();assert.equal(s.phase,'draw');assert.equal(s.round,2);}finally{g.stop()}});
