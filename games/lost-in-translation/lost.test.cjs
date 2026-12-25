const {test}=require('node:test'),assert=require('node:assert/strict');
const {createLostLan,timings,PALETTE,answerLine}=require('./lost-lan'),{createDeck,validate,demo,matchesAnswer}=require('./lost-content');
const UI=require('./lost-ui');
const p=[1,2,3,4].map(i=>({id:'p'+i,name:'Player '+i,avatar:'colour:blue',role:i===1?'host':'player'}));
const tv={id:'tv',role:'tv'};
const byAnswer=Object.fromEntries(demo.map(c=>[c.clue,c.answer]));
// Teams alternate by join order: team 0 = p1, p3 · team 1 = p2, p4. Captains are the first human on each team.
function setup(extra={},players=p,rng=()=>0.9){let t=1000;const a=createLostLan({fast:true,now:()=>t,rng});a.start(players,{seconds:60,...extra});
 const cmd=(m,type,value)=>{const v=a.view(m);return a.command(m,{matchId:v.id,phase:v.phase,serial:v.serial,type,value})};
 return {a,cmd,advance:n=>{t+=n;a.tick()},view:m=>a.view(m),now:()=>t}}
const markup=(a,m)=>{const el={innerHTML:'',querySelectorAll:()=>[],querySelector:()=>null};UI.render(el,a.view(m));return el.innerHTML};
const who=(players,id)=>players.find(x=>x.id===id)||{id,role:'player'};
// Captains confirm the default colours and the host declines How to Play.
function toPlan(x,players=p){const v=x.view(tv);for(const id of v.lost.captains)if(!v.lost.colourConfirmed[v.lost.captains.indexOf(id)])x.cmd(who(players,id),'lostColourConfirm');if(x.view(tv).phase==='howto')x.cmd(players[0],'lostHowTo',false);return x}
function toStage(x,key,players=p){toPlan(x,players);const host=players[0];for(let i=0;i<60&&x.view(tv).lost.stageKey!==key;i++){const ph=x.view(tv).phase;if(ph==='ready')x.cmd(host,'lostBegin');else if(ph==='play')x.advance(61000);else if(ph==='mic')x.advance(61000);else x.cmd(host,'lostAdvance')}assert.equal(x.view(tv).phase,'plan');return x}
const judgeCredit=(x,players=p)=>{const v=x.view(tv),judge=v.lost.teams[1-v.lost.side].members.find(m=>!m.bot),by=v.lost.teams[v.lost.side].members[0];x.cmd(who(players,judge.id),'lostGotIt',by.id);return by};

test('needs 4–8 contestants in two balanced teams; captains pick Survey colours; How to Play is offered',()=>{
 assert.throws(()=>setup({},p.slice(0,3)),/4–8/);assert.throws(()=>setup({},p.map(x=>({...x,bot:true}))),/human/);assert.throws(()=>setup({teams:[['p1'],['p2','p3','p4']]}),/balanced/);
 const x=setup();assert.equal(x.view(tv).phase,'colours');assert.deepEqual(x.view(tv).lost.captains,['p1','p2']);
 assert.throws(()=>x.cmd(p[2],'lostColour','green'),/captain/);x.cmd(p[0],'lostColour','green');x.cmd(p[0],'lostColourConfirm');
 assert.throws(()=>x.cmd(p[1],'lostColour','green'),/taken/);x.cmd(p[1],'lostColour','teal');x.cmd(p[1],'lostColourConfirm');
 assert.equal(x.view(tv).phase,'howto');assert.deepEqual(x.view(tv).teamColours,['green','teal']);assert.equal(x.view(tv).lost.teams[0].name,'Team Green');assert.equal(x.view(tv).lost.teams[1].hex,'#42b9b1');
 assert.throws(()=>x.cmd(p[1],'lostHowTo',true),/Host only/);x.cmd(p[0],'lostHowTo',true);assert.equal(x.view(tv).phase,'guide');
 for(let i=0;i<5;i++)x.cmd(p[0],'lostGuide','next');assert.equal(x.view(tv).phase,'plan');assert.equal(x.view(tv).lost.stageKey,'teamup');
 const y=setup();y.advance(timings.COLOUR_MS+1);assert.equal(y.view(tv).phase,'howto','unpicked colours are settled when the timer runs out');assert.notEqual(y.view(tv).teamColours[0],y.view(tv).teamColours[1]);
 y.advance(timings.HOWTO_MS+1);assert.equal(y.view(tv).phase,'plan','no answer means no How to Play');
 const z=setup({howToOffer:false});toPlan(z);assert.equal(z.view(tv).phase,'plan');
 const html=require('node:fs').readFileSync(require.resolve('../../index.html'),'utf8'),m=html.match(/const surveyTeamPalette=(\[.*?\]\]);/);assert.deepEqual(JSON.parse(m[1]),PALETTE.map(x=>x.slice()),'same palette as Survey Says');
});

test('Team Up: the whole team sees the phrase (and the TV); only judges see the answer and tap who said it',()=>{
 const x=toPlan(setup());x.cmd(p[0],'lostAdvance');assert.equal(x.view(tv).phase,'ready');x.cmd(p[0],'lostBegin');
 const a=x.view(p[0]),mate=x.view(p[2]),j=x.view(p[1]),screen=x.view(tv);
 assert.ok(a.lost.decoding&&mate.lost.decoding);assert.ok(a.lost.clue);assert.equal(mate.lost.clue,a.lost.clue);assert.equal(screen.lost.clue,a.lost.clue,'the phrase is on the TV too');
 assert.equal(a.lost.answer,undefined);assert.equal(screen.lost.answer,undefined);assert.ok(j.lost.judge&&j.lost.answer);
 for(const m of [tv,p[0],p[2]])assert.ok(!JSON.stringify(x.view(m)).includes(j.lost.answer),'answer leaked to '+m.id);
 assert.throws(()=>x.cmd(p[2],'lostGotIt','p1'),/judging team/);assert.throws(()=>x.cmd(p[1],'lostGotIt','p2'),/who said it/);
 x.cmd(p[3],'lostGotIt','p3');let v=x.view(tv);assert.equal(v.lost.teams[0].points,50);assert.equal(v.lost.last.by,'Player 3');assert.equal(v.lost.last.answer,j.lost.answer);
 assert.equal(x.a.view(p[2]).lost.turnPoints,50);
 x.cmd(p[2],'lostPass');v=x.view(tv);assert.equal(v.lost.teams[0].points,25,'a pass costs 25');assert.equal(v.lost.last.result,'pass');
 x.cmd(p[2],'lostHint');assert.ok(x.view(p[0]).lost.hint);assert.equal(x.view(tv).lost.cardValue,25);assert.throws(()=>x.cmd(p[0],'lostHint'),/used/);
 x.cmd(p[1],'lostGotIt','p1');assert.equal(x.view(tv).lost.teams[0].points,50);
 x.advance(61000);assert.equal(x.view(tv).phase,'turnEnd');x.cmd(p[0],'lostAdvance');assert.equal(x.view(tv).lost.side,1);
});

test('golden cards: exactly one per team in Team Up and one per team in Pass the Mic',()=>{
 for(const r of [0,0.4,0.99]){
  const x=toPlan(setup({rounds:2},p,()=>r)),golden=[0,0];
  for(let turn=0;turn<4;turn++){x.cmd(p[0],'lostAdvance');x.cmd(p[0],'lostBegin');for(let k=0;k<3;k++){const v=x.view(tv);if(v.lost.golden)golden[v.lost.side]++;judgeCredit(x)}x.advance(61000)}
  assert.deepEqual(golden,[1,1],'Team Up goldens for rng '+r);
  x.cmd(p[0],'lostAdvance');assert.equal(x.view(tv).lost.stageKey,'mic');const mic=[0,0];
  for(let turn=0;turn<4;turn++){x.cmd(p[0],'lostAdvance');x.cmd(p[0],'lostBegin');const v=x.view(tv);if(v.lost.mic.golden)mic[v.lost.mic.reader.team]++;x.advance(61000)}
  assert.deepEqual(mic,[1,1],'Pass the Mic goldens for rng '+r);
 }
 const off=toPlan(setup({golden:false},p,()=>0));off.cmd(p[0],'lostAdvance');off.cmd(p[0],'lostBegin');assert.equal(off.view(tv).lost.golden,false);
});

test('Pass the Mic: one reader sees the phrase; everyone else types; the server marks guesses and scores both teams',()=>{
 const x=toStage(setup(),'mic');x.cmd(p[0],'lostAdvance');const r=x.view(tv).lost.nextReader;assert.equal(r.id,'p2','team 1 reads first');
 x.cmd(p[0],'lostBegin');assert.equal(x.view(tv).phase,'mic');
 const reader=x.view(p[1]),clue=reader.lost.mic.clue,answer=byAnswer[clue];assert.ok(clue);
 for(const m of [tv,p[0],p[2],p[3]]){assert.equal(x.view(m).lost.mic.clue,null,m.id+' must not see the phrase');assert.ok(!JSON.stringify(x.view(m)).includes(answer))}
 assert.ok(!JSON.stringify(reader).includes(answer),'the reader does not know the answer');
 const guess=(m,v)=>x.a.command(m,{matchId:x.view(m).id,phase:'mic',serial:0,type:'lostGuess',value:v});
 assert.throws(()=>guess(p[1],answer),/other players/);
 assert.throws(()=>x.cmd(p[1],'lostEndMic'),/everyone has guessed/);
 guess(p[0],'something else');assert.deepEqual(x.view(p[0]).lost.mic.mine,[{text:'something else',ok:false}]);assert.equal(x.view(tv).lost.mic.players.find(q=>q.id==='p1').guesses,1);
 guess(p[0],answer);let v=x.view(tv);assert.equal(v.lost.teams[0].points,50,'decoder scores for their own team');assert.equal(v.lost.teams[1].points,25,'reader’s team scores for each decoder');
 assert.throws(()=>guess(p[0],answer),/already cracked/);
 guess(p[3],answer);v=x.view(tv);assert.equal(v.lost.teams[1].points,100,'a teammate of the reader can decode too');
 guess(p[2],'nope');assert.equal(x.view(p[1]).lost.mic.canEnd,true);x.cmd(p[1],'lostEndMic');
 v=x.view(tv);assert.equal(v.phase,'micReveal');assert.equal(v.lost.mic.answer,answer);assert.deepEqual(v.lost.mic.solved.map(s=>s.id),['p1','p4']);
 x.cmd(p[0],'lostAdvance');x.cmd(p[0],'lostBegin');assert.equal(x.view(tv).lost.mic.reader.id,'p1','readers alternate teams');
 const c2=byAnswer[x.view(p[0]).lost.mic.clue];for(const m of [p[1],p[2],p[3]])guess(m,c2);assert.equal(x.view(tv).phase,'micReveal','turn ends when everyone has cracked it');
 const y=toStage(setup({micTurns:1}),'mic');y.cmd(p[0],'lostAdvance');y.cmd(p[0],'lostBegin');y.advance(61000);y.cmd(p[0],'lostAdvance');y.cmd(p[0],'lostBegin');y.advance(61000);y.cmd(p[0],'lostAdvance');assert.equal(y.view(tv).lost.stageKey,'showdown','1 reader per team');
});

test('Showdown: one two-minute round, 30s per card, buzz then 15s to type while the clocks keep running, a wrong answer locks the team out for 10s',()=>{
 const x=toStage(setup(),'showdown');x.cmd(p[0],'lostAdvance');let v=x.view(tv);assert.equal(v.phase,'sdClue');assert.ok(v.lost.showdown.clue);assert.equal(x.view(p[2]).lost.showdown.clue,v.lost.showdown.clue);
 assert.equal(v.deadline-x.now(),timings.SD_CARD_MS);
 x.advance(5000);x.cmd(p[0],'lostBuzz');v=x.view(tv);assert.equal(v.phase,'sdBuzz');assert.equal(v.deadline-x.now(),timings.SD_TYPE_MS,'15 seconds to type');
 x.advance(10000);assert.equal(x.view(tv).lost.showdown.leftMs,timings.SD_TOTAL_MS-15000,'the round clock keeps running while someone types');assert.equal(x.view(tv).lost.showdown.cardLeftMs,timings.SD_CARD_MS-15000,'so does the card clock');
 x.a.command(p[0],{matchId:v.id,phase:'sdBuzz',serial:0,type:'lostAnswer',value:'totally wrong'});v=x.view(tv);
 assert.equal(v.phase,'sdClue');assert.equal(v.lost.showdown.wrongs[0].text,'totally wrong');assert.ok(v.lost.showdown.locks[0]>9000);
 assert.throws(()=>x.cmd(p[2],'lostBuzz'),/locked out/);x.advance(timings.SD_LOCK_MS);assert.equal(x.view(tv).lost.showdown.locks[0],0);
 x.cmd(p[3],'lostBuzz');const answer=byAnswer[x.view(tv).lost.showdown.clue];x.a.command(p[3],{matchId:v.id,phase:'sdBuzz',serial:0,type:'lostAnswer',value:answer});
 v=x.view(tv);assert.equal(v.phase,'sdReveal');assert.equal(v.lost.showdown.result.winnerId,'p4');assert.equal(v.lost.teams[1].points,100);
 x.advance(timings.SD_REVEAL_MS);v=x.view(tv);assert.equal(v.phase,'sdClue');assert.equal(v.lost.showdown.index,1);
 x.advance(timings.SD_CARD_MS);assert.equal(x.view(tv).phase,'sdReveal','a card nobody gets moves on after 30 seconds');assert.equal(x.view(tv).lost.showdown.result.winnerId,null);
 for(let i=0;i<20&&!['final'].includes(x.view(tv).phase);i++)x.advance(timings.SD_CARD_MS);
 assert.equal(x.view(tv).phase,'final','the round ends when the two minutes are used');
});

test('final scores, then the cash conversion (£1 a team point, shared, £300 floor), then the podium',()=>{
 let rec=null;let t=0;const a=createLostLan({fast:true,now:()=>t,rng:()=>0.9,onResult:r=>{rec=r}});a.start(p,{rounds:1,micTurns:1,golden:false});
 const x={a,view:m=>a.view(m),cmd:(m,type,value)=>{const v=a.view(m);return a.command(m,{matchId:v.id,phase:v.phase,serial:v.serial,type,value})},advance:n=>{t+=n;a.tick()},now:()=>t};
 toPlan(x);x.cmd(p[0],'lostAdvance');x.cmd(p[0],'lostBegin');for(let i=0;i<5;i++)judgeCredit(x);x.advance(61000);
 for(let i=0;i<30&&x.view(tv).phase!=='final';i++){const ph=x.view(tv).phase;if(ph==='ready')x.cmd(p[0],'lostBegin');else if(['play','mic','sdClue'].includes(ph))x.advance(61000);else if(ph==='sdReveal')x.advance(timings.SD_REVEAL_MS);else x.cmd(p[0],'lostAdvance')}
 let v=x.view(tv);assert.equal(v.phase,'final');assert.equal(v.lost.final.teamWinner,0);assert.equal(v.lost.final.teamPoints[0],250);assert.equal(v.cues.at(-1).line,'win-purple');
 x.cmd(p[0],'lostAdvance');v=x.view(tv);assert.equal(v.phase,'convert');assert.ok(['convert','convert-floor'].includes(v.cues.at(-1).line));
 const me=v.lost.final.players.find(q=>q.id==='p1');assert.equal(me.points,250);assert.equal(me.cash,12500,'250 points = £250 shared by two players');assert.ok(me.total>=35000,'winners clear the floor');
 assert.equal(rec,null);x.advance(timings.FINAL_HOLD_MS);v=x.view(tv);assert.equal(v.phase,'done','the conversion moves on by itself');assert.ok(v.ceremonyReady);
 assert.ok(rec);assert.deepEqual(rec.teamColours,['purple','yellow']);assert.equal(rec.teamWinner,0);assert.deepEqual(rec.winnerIds.sort(),['p1','p3']);
 const lose=rec.players.find(q=>q.id==='p2');assert.equal(lose.stats.winningsPence,30000,'£300 floor (the player-count bonus is inside it)');assert.equal(rec.players.find(q=>q.id==='p1').stats.matchPoints,250);
 const early=toPlan(setup());early.cmd(p[0],'finishEarly');assert.equal(early.view(tv).ceremonyResult.gloryEligible,false);assert.deepEqual(early.view(tv).ceremonyResult.awards,[]);
});

test('pause freezes turns, Pass the Mic and Showdown lockouts; host-only controls',()=>{
 const x=toPlan(setup());x.cmd(p[0],'lostAdvance');x.cmd(p[0],'lostBegin');
 assert.throws(()=>x.cmd(p[1],'lostPause',true),/Host only/);x.cmd(p[0],'lostPause',true);x.advance(90000);assert.equal(x.view(tv).phase,'play');assert.throws(()=>x.cmd(p[1],'lostGotIt','p1'),/changed/);
 x.cmd(p[0],'lostPause',false);x.advance(59000);assert.equal(x.view(tv).phase,'play');x.advance(2000);assert.equal(x.view(tv).phase,'turnEnd');
 assert.throws(()=>x.cmd(p[1],'lostAdvance'));
});

test('private pack validates (with optional alternative answers), rotates and refuses adult content without consent',()=>{
 const fixture={version:1,packs:[{id:'adult-fixture',label:'Test',adult:true,cards:Array.from({length:12},(_,i)=>({id:'f-'+i,clue:'Kloo '+i,answer:'Solution '+i,category:'Synthetic',difficulty:1,...(i===0?{alts:['Answer zero']}:{})}))}]};
 const packs=validate(fixture),deck=createDeck(packs,null,()=>0),a=createLostLan({fast:true,deck});
 assert.throws(()=>a.start(p,{pack:'adult-fixture'}),/Confirm adults/);a.start(p,{pack:'adult-fixture',adultConfirmed:true});
 const d=deck.open('adult-fixture'),keys=[];for(let i=0;i<12;i++)keys.push(d.draw().id);assert.equal(new Set(keys).size,12);const again=Array.from({length:12},()=>d.draw().id);assert.equal(new Set(again).size,12);assert.notEqual(again[0],keys.at(-1));
 const corrupt=structuredClone(fixture);corrupt.packs[0].cards[1].answer=corrupt.packs[0].cards[0].answer;assert.throws(()=>validate(corrupt),/duplicate/);
 const badAlt=structuredClone(fixture);badAlt.packs[0].cards[0].alts='nope';assert.throws(()=>validate(badAlt),/Invalid/);
});

test('answer checking forgives small slips, accepts alternatives, never accepts the retyped clue',()=>{
 const c={answer:'Feeling under the weather'};
 for(const ok of ['feeling under the weather','Feeling under the wether','FEELING UNDER THE WEATHER!!'])assert.equal(matchesAnswer(ok,c),true,ok);
 for(const bad of ['under the weather','feeling','','weather under the feeling'])assert.equal(matchesAnswer(bad,c),false,bad);
 assert.equal(matchesAnswer('cuppa',{answer:'A cup of tea',alts:['A cuppa']}),true);
 assert.equal(matchesAnswer('Mister Bean',{clue:'Miss Tur Bean',answer:'Mr Bean',alts:['Mister Bean']}),true,'an alternative close to the clue still counts');
 assert.equal(matchesAnswer('Bitz Sand Bobs',{clue:'Bitz Sand Bobs',answer:'Bits and bobs'}),false);
});

test('Sheila: fixed lines never contain a clue; she reads revealed answers from prepared clips and narrates the end',()=>{
 const manifest=require('../../dialogue/lost'),src=require('node:fs').readFileSync(require.resolve('./lost-lan'),'utf8');
 assert.equal(manifest.presenter,'Sheila');assert.equal(new Set(manifest.lines.map(l=>l.id)).size,manifest.lines.length);
 assert.ok(manifest.lines.every(l=>l.slot===1&&l.kind==='fixed'));
 for(const c of demo)assert.ok(manifest.lines.every(l=>!l.text.toLowerCase().includes(c.answer.toLowerCase())&&!l.text.includes(c.clue)));
 const used=[...src.matchAll(/'((?:welcome|colours|howto|guide|round|ready|correct|golden|hint|mic|sd|final|convert|closing|tie)[a-z0-9-]*)'/g)].map(x=>x[1]).filter(id=>!/-$/.test(id)&&!['mic','sd','correct','final','convert','howto','guide','ready','micReveal','sdClue','sdBuzz','sdReveal'].includes(id));
 for(const id of [...new Set(used),...PALETTE.map(([c])=>'win-'+c),...[1,2,3,4,5].map(i=>'guide-'+i)])assert.ok(manifest.lines.some(l=>l.id===id),'missing line '+id);
 const lobby=require('../../dialogue/lobby').lost;assert.equal(lobby.length,5);
 let t=0;const asked=[];const a=createLostLan({fast:true,now:()=>t,rng:()=>0.9,chooseVoice:(text,opts)=>{asked.push(text);return manifest.lines.some(l=>l.text===text)||text===answerLine('A quick cup of tea')?{bank:true,text,slot:1,duration:500,voice:'test'}:{bank:false,text}}});
 a.start(p,{});const x={a,view:m=>a.view(m),cmd:(m,type,value)=>{const v=a.view(m);return a.command(m,{matchId:v.id,phase:v.phase,serial:v.serial,type,value})},advance:n=>{t+=n;a.tick()}};
 assert.equal(a.view(tv).cues.at(-1).line,'colours','welcome, then the captains');assert.equal(a.view(p[0]).cues.length,0,'phones never get speech cues');
 toPlan(x);x.cmd(p[0],'lostAdvance');x.cmd(p[0],'lostBegin');assert.deepEqual(a.view(tv).cues,[],'nothing is spoken when a card goes up');
 const clue=a.view(p[0]).lost.clue;x.cmd(p[1],'lostGotIt','p1');
 const said=a.view(tv).cues.at(-1);assert.ok(!asked.some(q=>q.includes(clue)),'never the clue');
 if(byAnswer[clue]==='A quick cup of tea')assert.equal(said.text,'A quick cup of tea!');else assert.equal(said.line,'correct-1','no prepared clip: a fixed reaction instead');
 assert.match(markup(a,tv),/alt="Sheila"/);
});

test('bot practice: the host reveals and marks Team Up cards; bots never buzz or guess',()=>{
 const bots=[1,2,3].map(i=>({id:'bot-'+i,name:'Bot '+i,bot:true,role:'player'})),players=[p[0],...bots];
 const x=toPlan(setup({pack:'private-not-installed',rounds:1},players),players);
 assert.equal(x.view(tv).settings.pack,'demo');x.cmd(p[0],'lostAdvance');x.cmd(p[0],'lostBegin');
 assert.match(markup(x.a,p[0]),/Reveal answer/);assert.doesNotMatch(markup(x.a,tv),/data-lit-action="lostTest/);
 assert.throws(()=>x.cmd(p[0],'lostTestCorrect'),/Reveal/);x.cmd(p[0],'lostTestReveal');assert.ok(x.view(p[0]).lost.answer);assert.equal(x.view(tv).lost.answer,undefined);
 x.cmd(p[0],'lostTestCorrect');assert.equal(x.view(tv).lost.turnCorrect,1);x.cmd(p[0],'lostTestPass');assert.equal(x.view(tv).lost.turnPassed,1);
 const human=toPlan(setup());human.cmd(p[0],'lostAdvance');human.cmd(p[0],'lostBegin');for(const type of ['lostTestReveal','lostTestCorrect','lostTestPass'])assert.throws(()=>human.cmd(p[0],type),/Host bot practice only/);
 const sd=toStage(setup({},players),'showdown',players);sd.cmd(p[0],'lostAdvance');assert.throws(()=>sd.cmd(bots[0],'lostBuzz'),/Only contestants/);sd.cmd(p[0],'lostBuzz');
});

test('phone and TV screens for every phase, with no answer in the wrong place',()=>{
 const x=setup();const all=()=>[tv,...p].map(m=>markup(x.a,m));
 assert.match(markup(x.a,p[0]),/Captain, pick your colour/);assert.match(markup(x.a,p[2]),/Waiting for your captain/);assert.match(markup(x.a,tv),/CHOOSE YOUR COLOURS/);
 toPlan(x);all();x.cmd(p[0],'lostAdvance');assert.match(markup(x.a,tv),/Decode/);assert.match(markup(x.a,tv),/Judge/);x.cmd(p[0],'lostBegin');
 const ans=x.view(p[1]).lost.answer,clue=x.view(p[0]).lost.clue;
 assert.match(markup(x.a,p[0]),/data-lit-action="lostPass"/);assert.match(markup(x.a,p[2]),/data-lit-action="lostHint"/);
 const judge=markup(x.a,p[1]);assert.match(judge,/THE ANSWER/);assert.match(judge,/data-lit-action="lostGotIt" data-lit-value="p1"/);assert.match(judge,/data-lit-value="p3"/);
 for(const html of [markup(x.a,p[0]),markup(x.a,p[2]),markup(x.a,tv)])assert.ok(!html.includes(ans));
 assert.ok(markup(x.a,tv).includes(clue.split(' ')[0]),'phrase on the TV');assert.equal((markup(x.a,tv).match(/class="lit-rail/g)||[]).length,2,'Bloobie rails stay up');
 x.advance(61000);all();toStage(x,'mic');
 x.cmd(p[0],'lostAdvance');assert.match(markup(x.a,tv),/has the mic/);x.cmd(p[0],'lostBegin');
 const mclue=x.view(p[1]).lost.mic.clue;assert.match(markup(x.a,p[1]),/Read it out loud/);assert.match(markup(x.a,p[0]),/id="litAnswer"/);
 assert.ok(!markup(x.a,tv).includes(mclue)&&!markup(x.a,p[0]).includes(mclue),'Pass the Mic phrase only on the reader’s phone');assert.equal((markup(x.a,tv).match(/class="lit-rail/g)||[]).length,2);
 x.advance(61000);assert.match(markup(x.a,tv),/lit-answer-big/);
 const y=toStage(setup(),'showdown');assert.equal((markup(y.a,tv).match(/class="lit-rail/g)||[]).length,2,'rails in the plan too');y.cmd(p[0],'lostAdvance');
 assert.match(markup(y.a,p[2]),/BUZZ!/);assert.match(markup(y.a,tv),/Round clock/);y.cmd(p[0],'lostBuzz');assert.match(markup(y.a,p[0]),/Lock in answer/);
 y.a.command(p[0],{matchId:y.view(p[0]).id,phase:'sdBuzz',serial:0,type:'lostAnswer',value:'wrong'});assert.match(markup(y.a,p[2]),/🔒/);assert.match(markup(y.a,tv),/Locked out/);
 for(let i=0;i<20&&y.view(tv).phase!=='final';i++)y.advance(timings.SD_CARD_MS);
 assert.match(markup(y.a,tv),/lit-final-pts/);assert.match(markup(y.a,p[1]),/YOU SCORED/);y.cmd(p[0],'lostAdvance');assert.match(markup(y.a,tv),/£1 for every team point/);assert.match(markup(y.a,p[1]),/YOUR CASH/);
});

test('voiced lines play one after another and hold the host until Sheila finishes',()=>{
 let t=0,changes=0;const a=createLostLan({now:()=>t,rng:()=>0.9,onChange:()=>changes++,chooseVoice:text=>({bank:true,text,slot:1,duration:1000})});
 a.start(p,{});let v=a.view(tv);assert.equal(v.cues.at(-1).line,'welcome');assert.equal(a.view(p[0]).lost.canHostAct,false);
 t+=1200;a.tick();assert.equal(a.view(tv).cues.at(-1).line,'colours');t+=1200;a.tick();assert.equal(a.view(p[0]).lost.canHostAct,true);
 const before=changes;a.tick();assert.equal(changes,before,'no repeat notifications');
 assert.ok(a.view(tv).deadline-t>timings.COLOUR_MS-1000,'the colour timer starts after Sheila has spoken');
});

test('Sheila gives varied pass and correct fallback lines without delaying timed Team Up inputs',()=>{
 const x=toPlan(setup({voice:false,golden:false}));
 x.cmd(p[0],'lostAdvance');x.cmd(p[0],'lostBegin');const deadline=x.view(tv).deadline,seen=new Set();
 for(let i=0;i<3;i++){
  x.cmd(p[0],'lostPass');const v=x.view(tv);
  assert.match(v.cues.at(-1).line,/^pass(?:-v\d+)?$/);assert.equal(v.deadline,deadline);seen.add(v.cues.at(-1).text);
 }
 assert.equal(seen.size,3);
 const correct=new Set();
 for(let i=0;i<3;i++){judgeCredit(x);const v=x.view(tv);assert.match(v.cues.at(-1).line,/^correct-/);assert.equal(v.deadline,deadline);correct.add(v.cues.at(-1).text)}
 assert.equal(correct.size,3);
 assert.deepEqual(x.view(p[2]).cues,[]);
});

test('after a Pass the Mic reveal the host gets a fresh view when the short hold ends, so Next is never stuck faded',()=>{
 let t=1000,pushed=null;const a=createLostLan({fast:false,now:()=>t,rng:()=>0.9,onChange:()=>{pushed=a.view(p[0])}});
 a.start(p,{seconds:60,howToOffer:false,voice:false});
 const cmd=(m,type,value)=>{const v=a.view(m);return a.command(m,{matchId:v.id,phase:v.phase,serial:v.serial,type,value})};
 const step=ms=>{for(let i=0;i<ms;i+=250){t+=250;a.tick()}};
 for(let i=0;i<200&&a.view(tv).phase!=='micReveal';i++){const v=a.view(tv),ph=v.phase;
  if(ph==='colours')for(const id of v.lost.captains){if(!a.view(tv).lost.colourConfirmed[v.lost.captains.indexOf(id)])cmd(p.find(x=>x.id===id),'lostColourConfirm')}
  else if(ph==='ready'){step(a.view(p[0]).lost.canHostAct?0:10000);cmd(p[0],'lostBegin')}
  else if(ph==='play')step(61000);
  else if(ph==='mic')while(a.view(tv).phase==='mic'){t+=250;a.tick()}
  else{step(a.view(p[0]).lost.canHostAct?0:10000);cmd(p[0],'lostAdvance')}}
 assert.equal(a.view(tv).phase,'micReveal');assert.equal(pushed.lost.canHostAct,false,'Next waits for the reveal');
 step(2000);assert.equal(pushed.phase,'micReveal');assert.equal(pushed.lost.canHostAct,true,'the last view sent to the host enables Next');
 cmd(p[0],'lostAdvance');assert.notEqual(a.view(tv).phase,'micReveal');
});

test('Sheila rotates opening, first reader, mic handovers and hints in actual game flow',()=>{
 const heard=new Set(),firstMic=new Set(),handover=new Set(),go=new Set(),hints=new Set();
 let t=1000;const a=createLostLan({fast:true,now:()=>t,rng:()=>.9,
  chooseVoice:text=>{heard.add(text);return {bank:true,text,duration:500}}});
 const x={a,cmd:(m,type,value)=>{const v=a.view(m);return a.command(m,{matchId:v.id,phase:v.phase,serial:v.serial,type,value})},view:m=>a.view(m),advance:n=>{t+=n;a.tick()}};
 for(let n=0;n<4;n++){
  a.start(p,{rounds:1,micTurns:2,golden:false,howToOffer:false});
  toPlan(x);x.cmd(p[0],'lostAdvance');x.cmd(p[0],'lostBegin');
  const d=x.view(tv).deadline;x.cmd(p[0],'lostHint');hints.add(x.view(tv).cues.at(-1).line);assert.equal(x.view(tv).deadline,d);
  x.advance(61000);x.cmd(p[0],'lostAdvance');x.cmd(p[0],'lostBegin');x.advance(61000);x.cmd(p[0],'lostAdvance');
  assert.equal(x.view(tv).lost.stageKey,'mic');
  for(let i=0;i<4;i++){
   x.cmd(p[0],'lostAdvance');(i?handover:firstMic).add(x.view(tv).cues.at(-1).line);
   x.cmd(p[0],'lostBegin');assert.equal(x.view(tv).deadline-t,timings.MIC_MS);go.add(x.view(tv).cues.at(-1).line);
   x.advance(61000);
  }
  a.stop();
 }
 const openings=require('../../dialogue/lost').lines.filter(l=>/^welcome(?:-v\d+)?$/.test(l.id));
 assert.ok(openings.every(l=>heard.has(l.text)));assert.equal(firstMic.size,3);assert.equal(handover.size,4);assert.equal(go.size,4);assert.equal(hints.size,4);
});

test('a full real-player match with a twelve-card pack completes every stage even after many cycles',()=>{
 let t=1000;const cards=Array.from({length:12},(_,i)=>({id:'tiny-'+i,category:'Synthetic',clue:'Kloo number '+i,answer:'Solution number '+i,difficulty:1})),deck=createDeck([{id:'tiny',label:'Tiny',adult:false,cards}],null,()=>0);
 const results=[],a=createLostLan({fast:true,now:()=>t,rng:()=>0,deck,onResult:r=>results.push(r)});
 a.start(p,{pack:'tiny',rounds:4,micTurns:2,seconds:30,howToOffer:false,voice:false});
 const x={a,view:m=>a.view(m),cmd:(m,type,value)=>{const v=a.view(m);a.command(m,{matchId:v.id,serial:v.serial,phase:v.phase,type,value})},advance:n=>{t+=n;a.tick()}};
 toPlan(x);const stages=new Set();let draws=0;
 for(let i=0;i<300&&!x.view(tv).done;i++){
  const v=x.view(tv);stages.add(v.lost.stageKey);
  if(v.phase==='ready')x.cmd(p[0],'lostBegin');
  else if(v.phase==='play'){for(let k=0;k<6;k++){judgeCredit(x);draws++}x.advance(31000)}
  else if(['plan','turnEnd','micReveal','sdReveal','final','convert'].includes(v.phase))x.cmd(p[0],'lostAdvance');
  else x.advance(61000);
 }
 assert.ok(draws>cards.length*2);assert.deepEqual([...stages].filter(Boolean).slice(0,3),['teamup','mic','showdown']);
 assert.equal(x.view(tv).done,true);assert.equal(a.testState().exhausted,false);assert.equal(a.testState().completed,true);assert.equal(results.length,1);assert.equal(results[0].gloryEligible,true);
});

test('Showdown: buzzing cannot buy time — typing never outlasts the round, and a card whose time ran out during a wrong answer moves on',()=>{
 const x=toStage(setup(),'showdown');x.cmd(p[0],'lostAdvance');
 x.advance(25000);x.cmd(p[0],'lostBuzz');let v=x.view(tv);assert.equal(v.phase,'sdBuzz');
 x.advance(timings.SD_TYPE_MS);v=x.view(tv);assert.equal(v.phase,'sdReveal','the typing window ran past the card clock, so the card ends after the miss');assert.equal(v.lost.showdown.result.winnerId,null);
 assert.equal(v.lost.showdown.leftMs,timings.SD_TOTAL_MS-25000-timings.SD_TYPE_MS,'every second of typing came off the round clock');
 const z=toStage(setup(),'showdown');z.cmd(p[0],'lostAdvance');
 for(let i=0;i<40&&!(z.view(tv).phase==='sdClue'&&z.view(tv).lost.showdown.leftMs<=8000);i++){const w=z.view(tv);if(w.phase==='sdClue')z.advance(Math.min(w.lost.showdown.cardLeftMs,w.lost.showdown.leftMs-8000));else z.advance(timings.SD_REVEAL_MS)}
 const w=z.view(tv);assert.equal(w.phase,'sdClue');assert.equal(w.lost.showdown.leftMs,8000);
 z.cmd(p[1],'lostBuzz');assert.equal(z.view(tv).deadline-z.now(),8000,'typing is capped by what is left on the round clock');
});

test('End game & save results: a private-pack match ended early is saved for profiles (cash, no win); ending on the final scores counts as completed',()=>{
 const cards=Array.from({length:12},(_,i)=>({id:'early-'+i,category:'Synthetic',clue:'Kloo number '+i,answer:'Solution number '+i,difficulty:1}));
 const run=atFinal=>{let t=1000;const results=[],deck=createDeck([{id:'tiny',label:'Tiny',adult:false,cards}],null,()=>0),a=createLostLan({fast:true,now:()=>t,rng:()=>0,deck,onResult:r=>results.push(r)});
  a.start(p,{pack:'tiny',rounds:1,micTurns:1,howToOffer:false,voice:false,golden:false});
  const x={a,view:m=>a.view(m),cmd:(m,type,value)=>{const v=a.view(m);return a.command(m,{matchId:v.id,serial:v.serial,phase:v.phase,type,value})},advance:n=>{t+=n;a.tick()}};
  toPlan(x);x.cmd(p[0],'lostAdvance');x.cmd(p[0],'lostBegin');const v=x.view(tv),judge=v.lost.teams[1-v.lost.side].members[0],by=v.lost.teams[v.lost.side].members[0];x.cmd(who(p,judge.id),'lostGotIt',by.id);
  if(atFinal)for(let i=0;i<300&&!['final','convert','done'].includes(x.view(tv).phase);i++){const ph=x.view(tv).phase;if(ph==='ready')x.cmd(p[0],'lostBegin');else if(['play','mic','sdClue','sdBuzz','sdReveal'].includes(ph))x.advance(61000);else x.cmd(p[0],'lostAdvance')}
  x.cmd(p[0],'finishEarly');assert.equal(results.length,1);return results[0]};
 const early=run(false);assert.equal(early.contentMode,'full');assert.equal(early.gloryEligible,true,'reaches player profiles');assert.equal(early.endedEarly,true);
 assert.ok(early.players.some(q=>q.stats.winningsPence>0),'the points scored so far are paid');assert.ok(early.players.every(q=>!q.stats.participationPence),'no £300 floor for an early end');
 const g=require('../../glory').buildGlory([early]);assert.equal(g.games.lost.played,1);assert.ok(g.games.lost.players.every(q=>q.wins===0),'nobody is credited with a win');assert.ok(g.games.lost.players.some(q=>q.cash>0));
 const done=run(true);assert.equal(done.endedEarly,false,'ending on the final scores saves the game as completed');assert.ok(done.players.every(q=>q.stats.winningsPence>=30000),'with the £300 floor');
});
