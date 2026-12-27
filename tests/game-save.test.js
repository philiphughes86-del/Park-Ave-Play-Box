'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createRoom}=require('../server'),{createAdventureLan}=require('../games/adventure/adventure-lan'),{createSheepLan}=require('../games/sheep/sheep-lan'),{createCardsEngine}=require('../games/cards/cards-engine'),{createEngine}=require('../games/survey/survey-engine'),saves=require('../game-save');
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
 a.start(roster,{adultConfirmed:true,voice:false});const old=copy(a.testState()),save=copy(saves.capture('stupidity',a));assert.ok(save);a.stop();now+=90000;assert.equal(saves.restore(save,{stupidity:b}),true);const after=b.testState();assert.deepEqual(after.questionPlan,old.questionPlan);assert.deepEqual(after.questionPlanStats,old.questionPlanStats);assert.deepEqual(after.questionTypeCounts,old.questionTypeCounts);assert.deepEqual(after.deck,old.deck);assert.deepEqual(after.itemDeck,old.itemDeck);assert.deepEqual(after.itemDiscard,old.itemDiscard);assert.deepEqual(after.personalQuestions,old.personalQuestions);assert.deepEqual(after.personalUsed,old.personalUsed);assert.deepEqual(after.players,old.players);assert.deepEqual(after.submissions,old.submissions);assert.deepEqual(after.votes,old.votes);assert.equal(after.deadline-now,save.data.deadline);b.stop();
});
test('Cards three-colour games preserve 4/2/2 hands and legal mixed blanks',()=>{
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
     assert.deepEqual(['answer','character','item'].map(t=>p.hand.filter(c=>c.type===t).length),[4,2,2]);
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
    if(!g.done){for(const actor of actors){const p=g.players.find(x=>x.id===actor.id),ids=[p.hand.find(c=>c.type==='item').id,p.hand.find(c=>c.type==='answer').id];cmd(actor,'exchange',ids);assert.ok(p.hand.every(c=>!ids.includes(c.id)));assert.equal(p.hand.length,8-g.slotTypes.length-2,'traded and played cards wait for the deal');}tick();assert.equal(g.phase,'deal');assert.ok(g.deadline-now>=10000);for(const p of g.players){assert.equal(p.hand.length,8);assert.equal(p.newIds.length,g.slotTypes.length+2);}tick();}
   }
   assert.equal(g.round,20);assert.ok(g.questionTypeCounts.double>=1&&g.questionTypeCounts.double<=3);assert.ok(g.questionTypeCounts.slogan>=2);assert.ok(record);const held=g.players.flatMap(p=>p.hand.map(c=>c.id));assert.equal(new Set(held).size,held.length);assert.ok(g.players.every(p=>p.hand.length===8-g.slotTypes.length),'the final round deals nothing');
  }finally{game.stop();}
 }
 assert.ok(seenTypes.has('any'));assert.ok(seenTypes.has('any+any'));
});
test('Cards rejects old two-colour saves rather than corrupting hands',()=>{
 const game=createCardsEngine({schedule:()=>null,cancel:()=>{}});
 try{game.start(roster,{adultConfirmed:true,voice:false});const record=copy(saves.capture('stupidity',game));assert.equal(record.rules,17);assert.equal(record.save,8);game.stop();record.rules=1;record.save=1;assert.equal(saves.restore(record,{stupidity:game}),false);assert.equal(game.active(),false);}finally{game.stop();}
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

test('Cards timeout skips absent submissions and preserves hands; all colours legal',()=>{let now=1000;const g=createCardsEngine({now:()=>now,schedule:()=>null,cancel:()=>{}});const players=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,role:'player',contestant:true,online:true}));try{g.start(players,{adultConfirmed:true,voice:false});let s=g.testState();now=s.deadline;g.tick();assert.equal(s.phase,'submit');assert.equal(s.deadline-now,60000);assert.ok(s.slotTypes.every(x=>x==='any'));now=s.deadline;g.tick();assert.equal(s.phase,'result');assert.equal(s.deadline-now,30000);assert.equal(s.entries.length,0);assert.ok(s.players.every(p=>p.hand.length===8));now=s.deadline;g.tick();assert.equal(s.phase,'deal');assert.ok(s.players.every(p=>p.hand.length===8&&p.newIds.length===0));now=s.deadline;g.tick();assert.equal(s.phase,'draw');assert.equal(s.round,2);}finally{g.stop()}});

test('Runestone memory survives save and restore with its sequence and colours, and older saves are refused',()=>{const {createWizardingLan}=require('../games/wizarding/wizarding-lan'),T=require('../games/wizarding/wizarding-trials');let seed=41;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);for(const [d,len] of [['easy',4],['medium',5],['hard',7]])for(let n=0;n<30;n++){const z=T.make(rng,d)[3];assert.equal(z.answer.length,len);assert.equal(!!z.colours,d!=='easy');}for(const simultaneous of [false,true]){let clock=100000;const a=createWizardingLan({now:()=>clock,fast:true,rng:()=>.42}),b=createWizardingLan({now:()=>clock,fast:true,rng:()=>.42}),ps=roster.slice(0,2),v=(game,who)=>game.view(who,true),cmd=(game,who,type,value)=>{const m=v(game,who);game.command(who,{matchId:m.id,serial:m.wizard.actionSerial,type,value});};a.start(ps,{simultaneous,opening:false,voice:false,modernTrials:true,randomStart:false});cmd(a,ps[0],'wizardReady',{house:3});cmd(a,ps[1],'wizardReady',{house:0});const g=a.testState(),p=g.players[0];p.loc='r3:goal';p.items=[0,1];p.spells=['ward'];p.stats.beanCash=100;const z=p.puzzles[3];cmd(a,ps[0],'wizardTrial');if(simultaneous){cmd(a,ps[1],'wizardEnd');for(let n=0;n<20&&!v(a,ps[0]).wizard.personal.trial;n++){clock+=10000;a.tick();}}assert.ok(v(a,ps[0]).wizard.personal.trial);const record=copy(saves.capture('wizardingworld',a));assert.equal(saves.compatible(record),true);assert.equal(saves.compatible({...record,rules:58,save:49,release:'0.6.105'}),false);assert.ok(saves.restore(record,{wizardingworld:b}));const q=b.testState().players[0],restored=q.puzzles[3];assert.deepEqual(q.items,[0,1]);assert.equal(q.stats.beanCash,100);assert.deepEqual(restored.answer,z.answer);assert.deepEqual(restored.colours,z.colours);for(let n=0;n<20&&!v(b,ps[0]).wizard.personal.trial?.ready;n++){clock+=10000;b.tick();}assert.ok(v(b,ps[0]).wizard.personal.trial.ready);cmd(b,ps[0],'wizardTrialAction',{type:'recall',sequence:restored.answer.map((rune,j)=>({rune,colour:restored.colours?restored.colours[j]:0}))});assert.ok(q.items.includes(3),'Correct recalled sequence wins the ingredient');}});

test('Wizarding 0.7.0 spell mastery and rune memory start a new save format, so older saves are refused',()=>{const v=saves.versions.wizardingworld,old={id:'wizardingworld',release:'0.6.105',rules:58,save:49,fingerprint:'226652be590e690581b59409f703f085d622e2ee3eab03e4d3cbdf2e9007562b',data:{}};assert.equal(v.release,'0.7.19');assert.equal(saves.compatible(old),false,'Pre-mastery saves cannot resume');const current=saves.capture('wizardingworld',{checkpoint:()=>({testCheckpoint:true})});assert.equal(current.release,'0.7.19');assert.equal(current.rules,64);assert.equal(current.save,53);assert.equal(saves.compatible(current),true);for(const release of ['0.7.12','0.7.13','0.7.14','0.7.15','0.7.16','0.7.17','0.7.18'])assert.equal(saves.compatible({...current,release}),true,'Visual-only preview releases preserve compatible saves');assert.equal(saves.compatible({...current,fingerprint:'0'.repeat(64)}),false);});

test('Adventure 6.6.59 How to Play offer starts a new save format, so 6.6.58 saves are refused; the 6.6.60 TV-only fix keeps 6.6.59 saves',()=>{const v=saves.versions.avalie,old={id:'avalie',release:'6.6.58',rules:31,save:5,fingerprint:'2f17bfd4ba7e40296168681f7e6c8e846b363fff70d8f49bfea4ecc25b0a2b5c',data:{}};assert.equal(v.release,'6.6.68');assert.equal(saves.compatible(old),false);const current=saves.capture('avalie',{checkpoint:()=>({testCheckpoint:true})});assert.equal(current.rules,32);assert.equal(current.save,6);assert.equal(saves.compatible(current),true);assert.equal(saves.compatible({...current,fingerprint:'0'.repeat(64)}),false);});

test('Lost, Vault and Golf resume private match states with time rebased and reject incompatible schemas',()=>{
 const factories={lost:require('../games/lost-in-translation/lost-lan').createLostLan,vault:require('../games/vault/vault-lan').createVaultLan,golf:require('../games/golf/golf-lan').createGolfLan};
 for(const [id,create] of Object.entries(factories)){
  let time=10000;const opts={fast:true,now:()=>time,rng:()=>.31},a=create(opts),b=create(opts);
  a.start(roster.map(p=>({...p,bot:true})),{simulation:true,voice:false,howToOffer:false,showHowTo:false,mode:'together'});
  const target={lost:'play',vault:'crack',golf:'roll'}[id];
  for(let i=0;i<500&&a.testState().phase!==target;i++){time+=100;a.tick()}
  assert.equal(a.testState().phase,target,id);
  const before=a.testState(),record=copy(saves.capture(id,a));assert.ok(record,id);assert.equal(record.save,1);
  const deadline=before.deadline,phase=before.phase,matchId=before.id,now=time;time+=120000;
  assert.equal(saves.restore(record,{[id]:b}),true,id);
  const after=b.testState();assert.equal(after.id,matchId);assert.equal(after.phase,phase);
  if(deadline)assert.equal(after.deadline-time,deadline-now);
  if(id==='lost'){assert.deepEqual(after.card,before.card);assert.deepEqual(after.stats,before.stats);assert.equal(b.checkpoint().deck.last,record.data.deck.last)}
  if(id==='vault'){assert.equal(after.run.endsAt-time,before.run.endsAt-now);assert.equal(after.run.vault,after.vault);assert.deepEqual(after.run.holding,{});assert.equal(after.run.step,before.run.step)}
  if(id==='golf'){assert.deepEqual(after.players,copy(before.players.map(p=>({...p,botAt:p.botAt?p.botAt+120000:0}))));assert.equal(after.volley.startAt-time,before.volley.startAt-now);assert.ok(after.course)}
  for(let i=0;i<1000&&b.testState().phase===target;i++){time+=100;b.tick()}
  assert.notEqual(b.testState().phase,target,id+' advances after resume');
  assert.equal(saves.compatible({...record,save:0}),false);a.stop();b.stop();
 }
});

test('LAN handover reattaches real player tokens for the three newly resumable games',()=>{
 for(const game of ['lost','vault','golf']){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-restore-game-')),sessionFile=path.join(dir,'session'),historyFile=path.join(dir,'history');let now=10000,a,b;
  const opts={fast:true,sessionFile,historyFile};
  try{
   a=createRoom(()=>now,opts);
   const h=a.join({role:'host',name:'Host'}),p=a.join({role:'player',name:'B'});a.join({role:'player',name:'C'});a.join({role:'player',name:'D'});const tv=a.join({role:'tv',name:'TV'});
   a.action(h.token,{type:'game',value:game});a.action(h.token,{type:'matchStart',value:{voice:false,howToOffer:false,showHowTo:false}});const before=a.state(tv.token).match;
   a.saveHandover();a.close();now+=60000;b=createRoom(()=>now,opts);const after=b.state(tv.token).match;
   assert.equal(after.id,before.id);assert.equal(after.phase,before.phase);assert.match(b.state(h.token).restoreNotice,/resumed/);assert.equal(b.state(p.token).self.id,p.state.self.id);
  }finally{a?.close();b?.close();fs.rmSync(dir,{recursive:true,force:true})}
 }
});

test('Wizarding 0.7.5 saved match resumes in 0.7.6 with Keykeeper and an active Disco bean',()=>{
 const {createWizardingLan}=require('../games/wizarding/wizarding-lan'),E=require('../games/wizarding/wizarding-engine');
 const legacyFingerprint='1df5ac11ee31359f3e8d3cc0d936d9b0346d607abf5a04de75ad319a19667814';
 for(const simultaneous of [false,true]){
  let clock=100000;const opts={now:()=>clock,fast:true,rng:()=>.42},a=createWizardingLan(opts),b=createWizardingLan(opts),ps=roster.slice(0,2);
  const cmd=(game,who,type,value)=>{const m=game.view(who,true);game.command(who,{matchId:m.id,serial:m.wizard.actionSerial,type,value});};
  a.start(ps,{simultaneous,opening:false,voice:false,modernTrials:true,randomStart:false});
  cmd(a,ps[0],'wizardReady',{house:0});cmd(a,ps[1],'wizardReady',{house:1});
  const g=a.testState(),p=g.players[0],gate=g.nodes['gate:10'];
  p.loc=gate.links.find(id=>g.nodes[id].room===undefined);p.items=[0];p.discovered=[0,4,5,7];p.spells=['insight','ward','passage'];p.lessons=[4,5,7];p.token=true;p.magicCard='keykeeper';p.beanDisco=1;
  p.stats.beanCash=75;
  const record=copy(saves.capture('wizardingworld',a));Object.assign(record,{release:'0.7.5',rules:62,save:52,fingerprint:legacyFingerprint});delete record.data.g.cardOffers;
  assert.ok(saves.compatible(record));assert.ok(saves.restore(record,{wizardingworld:b}));
  const restored=b.testState(),q=restored.players[0];assert.equal(q.loc,p.loc);assert.deepEqual(q.items,p.items);assert.deepEqual(q.spells,p.spells);assert.equal(q.magicCard,'keykeeper');assert.equal(q.beanDisco,1);assert.equal(q.stats.beanCash,75);assert.equal(q.token,true);
  assert.ok(E.roll(restored,1));assert.equal(E.reachable(restored,q).find(r=>r.id==='r10:goal')?.cost,1);assert.ok(E.moveTo(restored,'r10:goal'));assert.equal(q.loc,'r10:goal');assert.equal(restored.result.kind,'key');
  a.stop();b.stop();
 }
});

test('Runestone Easy and Medium preserve locked prefix across a failed attempt, checkpoint, and retry',()=>{
 const {createWizardingLan}=require('../games/wizarding/wizarding-lan');
 for(const difficulty of ['easy','medium'])for(const simultaneous of [false,true]){
  let clock=100000;const opts={now:()=>clock,fast:true,rng:()=>.42},a=createWizardingLan(opts),b=createWizardingLan(opts),ps=roster.slice(0,2),v=(game,who)=>game.view(who,true),cmd=(game,who,type,value)=>{const m=v(game,who);game.command(who,{matchId:m.id,serial:m.wizard.actionSerial,type,value});};
  const waitReady=game=>{for(let i=0;i<30&&!v(game,ps[0]).wizard.personal.trial?.ready;i++){clock+=10000;game.tick();}assert.ok(v(game,ps[0]).wizard.personal.trial?.ready);};
  a.start(ps,{simultaneous,opening:false,voice:false,modernTrials:true,randomStart:false,trialDifficulty:difficulty});
  cmd(a,ps[0],'wizardReady',{house:3});cmd(a,ps[1],'wizardReady',{house:0});
  const p=a.testState().players[0];p.loc='r3:goal';p.discovered=[3];
  const z=p.puzzles[3],seq=z.answer.map((rune,j)=>({rune,colour:z.colours?z.colours[j]:0}));
  cmd(a,ps[0],'wizardTrial');if(simultaneous)cmd(a,ps[1],'wizardEnd');waitReady(a);
  const miss=seq.map((x,j)=>j===2?{...x,rune:(x.rune+1)%7}:x);cmd(a,ps[0],'wizardTrialAction',{type:'recall',sequence:miss});
  assert.equal(z.remembered,2,difficulty);assert.equal(z.tries,1);
  const record=copy(saves.capture('wizardingworld',a));Object.assign(record,{release:'0.7.6',rules:62,save:52,fingerprint:'1df5ac11ee31359f3e8d3cc0d936d9b0346d607abf5a04de75ad319a19667814'});delete record.data.g.cardOffers;assert.ok(saves.restore(record,{wizardingworld:b}));
  const q=b.testState().players[0],restored=q.puzzles[3];assert.equal(restored.remembered,2);assert.deepEqual(restored.answer,z.answer);assert.deepEqual(restored.colours,z.colours);
  waitReady(b);const t=v(b,ps[0]).wizard.personal.trial;assert.equal(t.remembered.length,2);assert.deepEqual(t.remembered.map(x=>x.id),z.answer.slice(0,2));assert.deepEqual(t.remembered.map(x=>x.colourIndex),z.colours?z.colours.slice(0,2):[null,null]);
  cmd(b,ps[0],'wizardTrialAction',{type:'recall',sequence:seq});assert.ok(q.items.includes(3));a.stop();b.stop();
 }
});

test('Golf 0.8.4 to 0.9.0 exact checkpoints resume mid-aim in 0.9.1, where held cards are played during play',()=>{
 const {createGolfLan}=require('../games/golf/golf-lan');let now=10000;
 const opts={fast:true,now:()=>now,rng:()=>.31},a=createGolfLan(opts),b=createGolfLan(opts);
 const players=roster.slice(0,2);a.start(players,{mode:'turns',showHowTo:false,voice:false,pranks:true});
 let s=a.testState();for(let i=0;i<3;i++){now=s.deadline+1;a.tick()}
 assert.equal(s.phase,'aim');s.players[0].card='barrier';s.players[0].cardNew=false;s.players[0].teed=s.players[1].teed=true;
 const current=copy(saves.capture('golf',a));assert.equal(current.release,'0.9.1');assert.equal(current.rules,17);assert.ok(saves.compatible({...current,release:'0.9.0',rules:16,fingerprint:'dc3131eba8ba054b10dcd7d0e7b60221803c30f75eac420778452ab4c744ee9d'}),'0.9.0 saves resume');assert.ok(saves.compatible({...current,release:'0.8.9',rules:15,fingerprint:'3210f9c0e1c8c66587bdc295b577c4dcd9f99bf93eddc1f1bd4b377dc11c4215'}),'0.8.9 saves resume');assert.ok(saves.compatible({...current,release:'0.8.8',rules:14,fingerprint:'6e02bae8ad816418a046d20c50e9336106e5940b99aae0bc42a722d36a8f0baf'}),'0.8.8 saves resume');assert.ok(saves.compatible(current));
 const prior=copy(current);Object.assign(prior,{release:'0.8.7',rules:13,fingerprint:'01b4e30f44d343880a2d9c071bc9872bf04992fa15f3f44934dabb4a4cc873cd'});assert.ok(saves.compatible(prior),'0.8.7 saves resume');assert.ok(saves.compatible({...prior,release:'0.8.5'}));assert.equal(saves.compatible({...prior,release:'0.8.3'}),false);
 const record=copy(prior);Object.assign(record,{release:'0.8.4',rules:12,fingerprint:'bc19cf865f5f8d511d8b8ef1a6d92a4a0c3c085215e16b5b926ce3208bed1a79'});
 assert.equal(saves.compatible(record),true);assert.equal(saves.compatible({...record,fingerprint:'0'.repeat(64)}),false);
 now+=60000;assert.equal(saves.restore(record,{golf:b}),true);s=b.testState();assert.equal(s.phase,'aim');assert.equal(s.players[0].card,'barrier');assert.deepEqual(s.players.map(p=>p.scores),record.data.state.players.map(p=>p.scores));
 const active=players.find(p=>p.id===s.turn);b.command(active,{type:'golfShoot',value:{angle:0,power:.05}});
 for(let i=0;i<4&&s.phase==='roll';i++){now=s.deadline+1;b.tick()}
 assert.equal(s.phase,'aim','no card time between shots');assert.equal(s.players[0].card,'barrier');
 // a save made during the old card time resumes and carries on into aiming
 const c=createGolfLan(opts),old=copy(saves.capture('golf',b));old.data.state.phase='cards';old.data.state.deadline=now+5000;
 assert.equal(saves.restore(old,{golf:c}),true);const cs=c.testState();assert.equal(cs.phase,'cards');now+=20000;c.tick();assert.equal(cs.phase,'aim');
});

test('Wizarding board token sizing is consistent in overview, smoothly follows tilt, and is save-independent',()=>{
 const vm=require('node:vm'),ctx={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../games/wizarding/wizarding-lan-ui.js'),'utf8'),ctx);
 const scale=ctx.PAPBWizardUI.boardWizardScale;
 for(const z of [.60,.94,1.25,2]){const p={scene:null,z,tilt:0};assert.equal(scale(p,true,true),scale(p,true,false));assert.ok(scale(p,true,false)<=.50);assert.equal(scale({...p,tilt:1},true,false),scale(p,true,false));}
 const pose={scene:null,z:1,tilt:0};assert.ok(Math.abs(scale({...pose,tilt:.001},false,false)-scale(pose,false,false))<.001);assert.equal(scale({...pose,scene:2,tilt:0},false,false),.28);
 assert.equal(saves.versions.wizardingworld.fingerprint,'1db4b53d5d66a0595ee7160d09d157f0bb66af2bc09e08a4b5bad1f600daf0ae');
});

test('Wizarding 0.7.8 garden checkpoint resumes with a strip hint, and 0.7.9 keeps that exact strip after another save',()=>{
 const {createWizardingLan}=require('../games/wizarding/wizarding-lan'),T=require('../games/wizarding/wizarding-trials');let clock=100000;
 const ps=roster.slice(0,2),opts={now:()=>clock,fast:true,rng:()=>.42},a=createWizardingLan(opts),b=createWizardingLan({...opts,rng:()=>.91}),c=createWizardingLan({...opts,rng:()=>.13});
 const cmd=(game,p,type,value)=>{const v=game.view(p,true);game.command(p,{type,value,matchId:v.id,serial:v.wizard.actionSerial});};
 a.start(ps,{simultaneous:false,opening:false,voice:false,randomStart:false,modernTrials:true,trialDifficulty:'medium'});
 cmd(a,ps[0],'wizardReady',{house:1});cmd(a,ps[1],'wizardReady',{house:0});const p=a.testState().players[0];p.loc='r1:goal';p.discovered=[1];p.spells=['insight'];p.mastered=['insight'];
 cmd(a,ps[0],'wizardTrial');const z=p.puzzles[1],wrong=z.garden.find(id=>id!==z.answer);z.history.push({guess:wrong,ok:false});z.tries=1;
 const record=copy(saves.capture('wizardingworld',a));Object.assign(record,{release:'0.7.8',rules:63,save:53,fingerprint:'08b161dbfdd93f8e57d11afcf13f63e6eeae00acfe77078359fa7a4797ced0da'});delete record.data.g.players[0].puzzles[1].gardenHint;
 assert.ok(saves.restore(record,{wizardingworld:b}));let q=b.testState().players[0].puzzles[1];assert.deepEqual(q.garden,z.garden);assert.equal(q.answer,z.answer);assert.equal(q.tries,1);assert.deepEqual(q.history,z.history);
 for(let i=0;i<10&&!q.clock;i++){clock+=10000;b.tick();}
 assert.ok(Number.isInteger(q.gardenHint.row));assert.ok(q.visibleGarden.includes(q.answer));assert.ok(!q.visibleGarden.includes(wrong));
 const strip=q.gardenHint.row,visible=q.visibleGarden.slice();assert.ok(saves.restore(copy(saves.capture('wizardingworld',b)),{wizardingworld:c}));q=c.testState().players[0].puzzles[1];for(let i=0;i<10&&!q.clock;i++){clock+=10000;c.tick();}
 assert.equal(q.gardenHint.row,strip);assert.deepEqual(q.visibleGarden,visible);
 for(const game of [a,b,c])game.stop();
});

