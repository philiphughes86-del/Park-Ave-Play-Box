const {test}=require('node:test'),assert=require('node:assert/strict');
const {createLostLan,timings}=require('./lost-lan'),{createDeck,validate,demo,matchesAnswer}=require('./lost-content');
const UI=require('./lost-ui');
const p=[1,2,3,4].map(i=>({id:'p'+i,name:'Player '+i,avatar:'colour:blue',role:i===1?'host':'player'}));
const tv={id:'tv',role:'tv'};
// rng above 1/6 means no Golden Phrase unless a test asks for one.
function setup(extra={},players=p,rng=()=>0.9){let t=1000;const a=createLostLan({fast:true,now:()=>t,rng});a.start(players,{seconds:60,...extra});
 const cmd=(m,type,value)=>{const v=a.view(m);return a.command(m,{matchId:v.id,phase:v.phase,serial:v.serial,type,value})};
 return {a,cmd,advance:n=>{t+=n;a.tick()},view:m=>a.view(m)}}
const markup=(a,m)=>{const el={innerHTML:'',querySelectorAll:()=>[],querySelector:()=>null};UI.render(el,a.view(m));return el.innerHTML};
const confirmAll=(a,cmd)=>{const v=a.view(tv);for(const j of v.lost.teams[1-v.lost.side].members)cmd(p.find(x=>x.id===j.id)||{id:j.id,role:'player'},'lostGotIt')};

test('needs 4–8 contestants in two balanced teams of at least two, with a human',()=>{
 assert.throws(()=>setup({},p.slice(0,3)),/4–8/);
 assert.throws(()=>setup({},p.map(x=>({...x,bot:true}))),/human/);
 assert.throws(()=>setup({teams:[['p1'],['p2','p3','p4']]}),/balanced/);
 const {view}=setup();assert.equal(view(tv).phase,'plan');assert.equal(view(tv).lost.stageKey,'teamup');assert.equal(view(tv).settings.rounds,2,'everyone decodes once by default');
});

test('Team Up: TV and teammates never see the clue; only judges see the answer; unanimous judges score £100',()=>{
 const {a,cmd,view}=setup();cmd(p[0],'lostAdvance');assert.equal(view(tv).phase,'ready');cmd(p[0],'lostBegin');
 const d=view(p[0]),mate=view(p[2]),j=view(p[1]),screen=view(tv);
 assert.equal(d.lost.isDecoder,true);assert.ok(d.lost.clue);assert.equal(d.lost.answer,undefined);
 assert.equal(mate.lost.teammate,true);assert.equal(mate.lost.clue,null);assert.equal(mate.lost.answer,undefined);
 assert.equal(screen.lost.clue,null);assert.ok(screen.lost.clueWords>0);assert.equal(screen.lost.answer,undefined);
 assert.ok(j.lost.answer);assert.equal(j.lost.clue,d.lost.clue);
 for(const m of [tv,p[0],p[2]])assert.ok(!JSON.stringify(view(m)).includes(j.lost.answer),'answer leaked to '+m.id);
 assert.throws(()=>cmd(p[2],'lostGotIt'),/Only an opposing/);assert.throws(()=>cmd(tv,'lostGotIt'),/match has changed/);
 cmd(p[1],'lostGotIt');cmd(p[1],'lostGotIt');assert.equal(view(tv).lost.confirmed,1);assert.deepEqual(view(tv).lost.votes,['p2']);
 const before=view(p[3]);cmd(p[3],'lostGotIt');
 assert.equal(view(tv).lost.teams[0].bank,10000);assert.equal(view(tv).lost.last.answer,j.lost.answer,'finished card is revealed');assert.equal(view(tv).lost.last.result,'correct');
 assert.match(view(tv).cues[0].text,/Spot on/);assert.throws(()=>a.command(p[3],{matchId:before.id,serial:before.serial,phase:before.phase,type:'lostGotIt'}),/changed/);
});

test('streak bonus on every third in a row, pass resets it, hint halves the value once per turn',()=>{
 const {cmd,view}=setup();cmd(p[0],'lostAdvance');cmd(p[0],'lostBegin');
 for(let i=0;i<3;i++)confirmAll({view},cmd);
 assert.equal(view(tv).lost.teams[0].bank,35000);assert.equal(view(tv).lost.turnBank,35000);assert.match(view(tv).cues[0].text,/Three on the trot/);
 cmd(p[0],'lostPass');assert.equal(view(tv).lost.streak,0);assert.equal(view(tv).lost.last.result,'pass');
 cmd(p[0],'lostHint');const h=view(p[2]).lost.hint;assert.ok(h&&h.words>0&&h.first);assert.ok(view(tv).lost.hint);assert.equal(view(tv).lost.cardValue,5000);
 assert.throws(()=>cmd(p[0],'lostHint'),/used/);assert.throws(()=>cmd(p[2],'lostHint'),/Only an opposing/);
 confirmAll({view},cmd);assert.equal(view(tv).lost.teams[0].bank,40000);
});

test('Golden Phrase doubles the value, at most one per turn; settings can switch golden and hints off',()=>{
 const {cmd,view}=setup({},p,()=>0);cmd(p[0],'lostAdvance');cmd(p[0],'lostBegin');assert.equal(view(tv).lost.golden,true);assert.equal(view(tv).lost.cardValue,20000);
 confirmAll({view},cmd);assert.equal(view(tv).lost.teams[0].bank,20000);assert.equal(view(tv).lost.golden,false,'only one golden per turn');assert.match(view(tv).cues[0].text,/Golden/);
 const off=setup({golden:false,hints:false},p,()=>0);off.cmd(p[0],'lostAdvance');off.cmd(p[0],'lostBegin');assert.equal(off.view(tv).lost.golden,false);assert.throws(()=>off.cmd(p[0],'lostHint'),/switched off/);
});

test('full show: Team Up rotation, Pass the Mic alternates reader and guesser, then the Showdown',()=>{
 const six=Array.from({length:6},(_,i)=>({id:'x'+i,name:'X'+i,role:i===0?'host':'player'})),host=six[0];
 const {cmd,view,advance}=setup({rounds:1},six);
 cmd(host,'lostAdvance');assert.equal(view(tv).lost.decoder.id,'x0');cmd(host,'lostBegin');advance(60000);assert.equal(view(tv).phase,'turnEnd');
 cmd(host,'lostAdvance');assert.equal(view(tv).lost.side,1);assert.equal(view(tv).lost.decoder.id,'x1');cmd(host,'lostBegin');advance(60000);
 cmd(host,'lostAdvance');assert.equal(view(tv).phase,'plan');assert.equal(view(tv).lost.stageKey,'mic');
 cmd(host,'lostAdvance');const r=view(tv);assert.equal(r.lost.side,1,'the other team opens round two');assert.equal(r.lost.decoder.id,'x3');assert.equal(r.lost.nextGuesser.id,'x5');
 cmd(host,'lostBegin');let v=view(tv);assert.equal(v.lost.guesser.id,'x5');
 const by=id=>six.find(x=>x.id===id);
 assert.equal(view(by('x5')).lost.isGuesser,true);assert.equal(view(by('x5')).lost.clue,null);assert.equal(view(by('x1')).lost.teammate,true);assert.equal(view(by('x1')).lost.isGuesser,false);
 for(const j of ['x0','x2','x4'])cmd(by(j),'lostGotIt');
 assert.equal(view(tv).lost.teams[1].bank,20000);v=view(tv);assert.equal(v.lost.decoder.id,'x5','guesser becomes the reader');assert.equal(v.lost.guesser.id,'x1');
 cmd(by('x5'),'lostPass');v=view(tv);assert.equal(v.lost.decoder.id,'x1');assert.equal(v.lost.guesser.id,'x3');
 advance(60000);cmd(host,'lostAdvance');assert.equal(view(tv).lost.side,0);cmd(host,'lostBegin');advance(60000);cmd(host,'lostAdvance');
 assert.equal(view(tv).phase,'plan');assert.equal(view(tv).lost.stageKey,'showdown');
});

function toShowdown(extra={},players=p,rng){
 const g=setup({rounds:1,showdown:5,...extra},players,rng),host=players[0];
 for(let stage=0;stage<2;stage++){g.cmd(host,'lostAdvance');for(let i=0;i<2;i++){if(i)g.cmd(host,'lostAdvance');g.cmd(host,'lostBegin');g.advance(60000)}g.cmd(host,'lostAdvance')}
 assert.equal(g.view(tv).lost.stageKey,'showdown');g.cmd(host,'lostAdvance');assert.equal(g.view(tv).phase,'sdClue');return g;
}
test('Showdown: everyone sees the clue, first buzz wins the race, typed answers are checked and wrong ones shown',()=>{
 const {a,cmd,view,advance}=toShowdown(),card=()=>demo.find(c=>c.clue===view(tv).lost.showdown.clue);
 for(const m of [tv,p[0],p[1]])assert.ok(view(m).lost.showdown.clue);assert.equal(JSON.stringify(view(tv)).includes(card().answer),false);
 const late=view(p[1]);cmd(p[0],'lostBuzz');assert.equal(view(tv).phase,'sdBuzz');assert.equal(view(tv).lost.showdown.buzz.id,'p1');
 a.command(p[1],{matchId:late.id,serial:late.serial,phase:late.phase,type:'lostBuzz'});assert.equal(view(tv).lost.showdown.buzz.id,'p1','late buzz is ignored, not an error');
 assert.throws(()=>cmd(p[1],'lostAnswer','anything'),/Only the player who buzzed/);
 cmd(p[0],'lostAnswer','completely wrong');let sd=view(tv).lost.showdown;assert.equal(view(tv).phase,'sdClue');assert.deepEqual(sd.locked,[0]);assert.equal(sd.wrongs[0].text,'completely wrong');assert.equal(sd.wrongs[0].name,'Player 1');
 assert.throws(()=>cmd(p[2],'lostBuzz'),/locked out/);assert.equal(view(p[2]).lost.showdown.canBuzz,false);assert.equal(view(p[1]).lost.showdown.canBuzz,true);
 cmd(p[1],'lostBuzz');cmd(p[1],'lostAnswer',card().answer.toUpperCase()+'!');
 assert.equal(view(tv).phase,'sdReveal');assert.equal(view(tv).lost.teams[1].bank,30000);assert.equal(view(tv).lost.showdown.result.winnerId,'p2');assert.equal(view(tv).lost.showdown.result.answer,card()?.answer??view(tv).lost.showdown.result.answer);
 advance(timings.SD_REVEAL_MS);assert.equal(view(tv).phase,'sdClue');assert.equal(view(tv).lost.showdown.index,1);
 cmd(p[0],'lostBuzz');advance(timings.SD_BUZZ_MS);sd=view(tv).lost.showdown;assert.equal(sd.wrongs[0].text,null,'buzz timeout counts as a wrong answer');assert.deepEqual(sd.locked,[0]);
 cmd(p[1],'lostBuzz');cmd(p[1],'lostAnswer','nope');assert.equal(view(tv).phase,'sdReveal');assert.equal(view(tv).lost.showdown.result.winnerId,null,'both teams locked out reveals the answer');
 cmd(p[0],'lostAdvance');advance(timings.SD_CLUE_MS);assert.equal(view(tv).phase,'sdReveal','nobody buzzed in time');
 for(let i=0;i<2;i++){cmd(p[0],'lostAdvance');advance(timings.SD_CLUE_MS)}
 cmd(p[0],'lostAdvance');const done=view(tv);assert.ok(done.done);const r=done.ceremonyResult;
 assert.equal(r.teamWinner,1);assert.deepEqual(r.winnerIds.sort(),['p2','p4']);assert.equal(r.gloryEligible,false,'demo pack is never record eligible');
 const quick=r.awards.find(x=>x.title==='Quick Draw');assert.deepEqual(quick.recipientIds,['p2']);
 const team=r.players.filter(x=>x.team===1).reduce((n,x)=>n+x.stats.teamCashPence,0);assert.equal(team,30000);
 // Survey's floor (20 Dec): £50 per human above two (4 humans = £100), a £300 minimum, winners £50 clear of the best loser.
 const p2=r.players.find(x=>x.id==='p2').stats;assert.equal(p2.playerCountBonusPence,10000);assert.equal(p2.participationPence,5000);assert.equal(p2.winnerBonusPence,5000);assert.equal(p2.gameBonusPence,20000);
 assert.equal(p2.winningsPence,35000+2500*r.awards.filter(x=>x.recipientIds.includes('p2')).length);
 for(const x of r.players.filter(x=>x.team===0))assert.equal(x.stats.winningsPence-x.stats.awardBonusPence,30000,'losing players get the £300 minimum');
});

test('Showdown answer checking forgives small typing slips but not missing words',()=>{
 const c={answer:'Feeling under the weather'};
 for(const ok of ['feeling under the weather','Feeling under the wether','FEELING UNDER THE WEATHER!!'])assert.equal(matchesAnswer(ok,c),true,ok);
 for(const bad of ['under the weather','feeling','','weather under the feeling'])assert.equal(matchesAnswer(bad,c),false,bad);
 assert.equal(matchesAnswer('quick cup of tea',{answer:'A quick cup of tea'}),true);
 assert.equal(matchesAnswer('all 4 one',{answer:'All for one'}),true);
 assert.equal(matchesAnswer('cuppa',{answer:'A cup of tea',alts:['A cuppa']}),true);
 assert.equal(matchesAnswer('Bitz Sand Bobs',{clue:'Bitz Sand Bobs',answer:'Bits and bobs'}),false,'retyping the clue never counts');assert.equal(matchesAnswer('bits and bobs',{clue:'Bitz Sand Bobs',answer:'Bits and bobs'}),true);
});

test('pause freezes the turn and the buzzer; host-only controls; early finish is not eligible',()=>{
 const {cmd,view,advance}=setup();cmd(p[0],'lostAdvance');cmd(p[0],'lostBegin');
 assert.throws(()=>cmd(p[1],'lostPause',true),/Host only/);cmd(p[0],'lostPause',true);advance(90000);assert.equal(view(tv).phase,'play');assert.throws(()=>cmd(p[1],'lostGotIt'),/changed/);
 cmd(p[0],'lostPause',false);advance(59000);assert.equal(view(tv).phase,'play');advance(2000);assert.equal(view(tv).phase,'turnEnd');
 assert.throws(()=>cmd(p[1],'lostAdvance'),/Only an opposing|turn is over/);cmd(p[0],'finishEarly');assert.equal(view(tv).ceremonyResult.gloryEligible,false);assert.deepEqual(view(tv).ceremonyResult.awards,[]);
});

test('private pack validates (with optional alternative answers), rotates and refuses adult content without consent',()=>{
 const fixture={version:1,packs:[{id:'adult-fixture',label:'Test',adult:true,cards:Array.from({length:12},(_,i)=>({id:'f-'+i,clue:'Kloo '+i,answer:'Solution '+i,category:'Synthetic',difficulty:1,...(i===0?{alts:['Answer zero']}:{})}))}]};
 const packs=validate(fixture),deck=createDeck(packs,null,()=>0),a=createLostLan({fast:true,deck});
 assert.throws(()=>a.start(p,{pack:'adult-fixture'}),/Confirm adults/);a.start(p,{pack:'adult-fixture',adultConfirmed:true});
 const d=deck.open('adult-fixture'),keys=[];for(let i=0;i<12;i++)keys.push(d.draw().id);assert.equal(new Set(keys).size,12);assert.equal(d.draw(),null);
 const corrupt=structuredClone(fixture);corrupt.packs[0].cards[1].answer=corrupt.packs[0].cards[0].answer;assert.throws(()=>validate(corrupt),/duplicate/);
 const badAlt=structuredClone(fixture);badAlt.packs[0].cards[0].alts='nope';assert.throws(()=>validate(badAlt),/Invalid/);
});

test('voice-ready gate announces availability once and prevents premature host start',()=>{
 let t=0,changes=0;const a=createLostLan({now:()=>t,onChange:()=>changes++});
 a.start(p,{voice:true});let v=a.view(p[0]);assert.equal(v.lost.canHostAct,false);
 assert.throws(()=>a.command(p[0],{matchId:v.id,serial:v.serial,phase:v.phase,type:'lostAdvance'}),/changed/);
 const before=changes;t+=800;a.tick();assert.equal(changes,before+1);assert.equal(a.view(p[0]).lost.canHostAct,true);a.tick();assert.equal(changes,before+1);
});

test('Sheila never voices a clue or answer; she introduces rounds, explains rules and reacts after correct answers',()=>{
 const manifest=require('../../dialogue/lost'),lobby=require('../../dialogue/lobby').lost,src=require('node:fs').readFileSync(require.resolve('./lost-lan'),'utf8');
 assert.equal(manifest.presenter,'Sheila');assert.equal(new Set(manifest.lines.map(l=>l.id)).size,manifest.lines.length);
 assert.ok(manifest.lines.every(l=>l.slot===1&&l.kind==='fixed'&&!/Sophie/i.test(l.text)));
 for(const c of demo)assert.ok(manifest.lines.every(l=>!l.text.toLowerCase().includes(c.answer.toLowerCase())&&!l.text.includes(c.clue)));
 const used=[...src.matchAll(/(?:cue|say|phase)\([^)]*?'([a-z0-9-]+)'/g)].map(x=>x[1]).filter(id=>!['plan','ready','play','turnEnd','sdClue','sdReveal','done','guide','guide-'].includes(id));
 for(const id of ['welcome','welcome-guide','round-teamup','round-mic','round-showdown','ready-mic','golden-1','streak-1','hint','sd-buzz','sd-correct','sd-wrong','sd-timeout','sd-nobody','winner','tie','closing',...[1,2,3,4,5,6].map(i=>'correct-'+i),...[1,2,3,4].map(i=>'guide-'+i),...used])assert.ok(manifest.lines.some(l=>l.id===id),'missing line '+id);
 assert.equal(lobby.length,5);for(let i=1;i<=4;i++)assert.equal(lobby[i].text,manifest.lines.find(l=>l.id==='guide-'+i).text);
 let t=0;const spoken=[];const a=createLostLan({fast:true,now:()=>t,rng:()=>0.9,chooseVoice:(text,opts)=>{spoken.push(text);return {bank:true,text,slot:1,duration:500,voice:'test'}}});
 a.start(p,{showHowTo:true});const cmd=(m,type,value)=>{const v=a.view(m);a.command(m,{matchId:v.id,serial:v.serial,phase:v.phase,type,value})};
 const line=id=>manifest.lines.find(l=>l.id===id).text,last=()=>a.view(tv).cues.at(-1);
 assert.equal(last().text,line('welcome-guide'));assert.equal(last().speaker,'Sheila');assert.equal(a.view(p[0]).cues.length,0,'phones never get speech cues');
 for(let i=0;i<4;i++)cmd(p[0],'lostGuide','next');assert.equal(last().text,line('round-teamup'));
 cmd(p[0],'lostAdvance');assert.equal(last().text,line('ready'));cmd(p[0],'lostBegin');assert.deepEqual(a.view(tv).cues,[],'nothing spoken while the clue is being read');
 const clue=a.view(p[0]).lost.clue,answer=a.view(p[1]).lost.answer;cmd(p[1],'lostGotIt');cmd(p[3],'lostGotIt');assert.equal(last().text,line('correct-1'));
 assert.ok(spoken.every(x=>!x.includes(clue)&&!x.includes(answer)));
 assert.match(markup(a,tv),/alt="Sheila"/);assert.match(markup(a,tv),/SHEILA/);
});

test('bot practice: one human and three bots, host reveals and marks, judges and TV never see the answer early',()=>{
 const bots=[1,2,3].map(i=>({id:'bot-'+i,name:'Bot '+i,bot:true})),players=[p[0],...bots];
 const {cmd,view,advance}=setup({pack:'private-not-installed',rounds:1},players);
 assert.equal(view(tv).settings.pack,'demo');assert.equal(view(tv).settings.botPractice,true);
 cmd(p[0],'lostAdvance');cmd(p[0],'lostBegin');assert.equal(view(p[0]).lost.answer,undefined);
 assert.match(markup({view},p[0]),/Reveal answer/);assert.doesNotMatch(markup({view},tv),/data-lit-action="lostTest/);
 assert.throws(()=>cmd(p[0],'lostTestCorrect'),/Reveal/);cmd(p[0],'lostTestReveal');assert.ok(view(p[0]).lost.answer);assert.equal(view(tv).lost.answer,undefined);
 cmd(p[0],'lostTestCorrect');assert.equal(view(tv).lost.turnCorrect,1);cmd(p[0],'lostTestPass');assert.equal(view(tv).lost.turnPassed,1);
 advance(60000);cmd(p[0],'lostAdvance');cmd(p[0],'lostBegin');assert.equal(view(tv).lost.decoder.bot,true);cmd(p[0],'lostHint');assert.ok(view(tv).lost.hint);
 const human=setup();human.cmd(p[0],'lostAdvance');human.cmd(p[0],'lostBegin');for(const type of ['lostTestReveal','lostTestCorrect','lostTestPass'])assert.throws(()=>human.cmd(p[0],type),/Host bot practice only/);
});

test('bots never buzz in the Showdown',()=>{
 const bots=[1,2,3].map(i=>({id:'bot-'+i,name:'Bot '+i,bot:true,role:'player'})),players=[p[0],...bots];
 const {cmd}=toShowdown({},players);assert.throws(()=>cmd(bots[0],'lostBuzz'),/Only contestants/);cmd(p[0],'lostBuzz');
});

test('phone and TV screens: role headings, blank TV tiles, no answer in decoder, teammate or TV markup',()=>{
 const {a,cmd,view}=setup();cmd(p[0],'lostAdvance');cmd(p[0],'lostBegin');
 const decoder=markup(a,p[0]),judge=markup(a,p[1]),mate=markup(a,p[2]),screen=markup(a,tv),ans=view(p[1]).lost.answer,clue=view(p[0]).lost.clue;
 assert.match(decoder,/Read it aloud to your team/);assert.match(decoder,/data-lit-action="lostPass"/);assert.match(decoder,/data-lit-action="lostHint"/);
 assert.match(judge,/SECRET ANSWER/);assert.match(judge,/data-lit-action="lostGotIt"/);
 assert.match(mate,/Listen to Player 1/);assert.doesNotMatch(mate,/data-lit-action="lostPass"/);
 for(const html of [decoder,mate,screen])assert.ok(!html.includes(ans));
 assert.ok(!screen.includes(clue)&&!mate.includes(clue),'the reading team must listen, not read');assert.match(screen,/lit-tiles-blank/);assert.match(screen,/class="lit-logo"/);assert.doesNotMatch(decoder,/class="lit-logo"/);
 cmd(p[1],'lostGotIt');assert.match(markup(a,p[1]),/Confirmed ✓/);
 const sd=toShowdown();sd.cmd(p[0],'lostBuzz');assert.match(markup(sd.a,p[0]),/id="litAnswer"/);assert.match(markup(sd.a,p[1]),/is answering/);assert.match(markup(sd.a,tv),/BUZZED/);
 sd.cmd(p[0],'lostAnswer','wrong guess');assert.match(markup(sd.a,tv),/wrong guess/);assert.match(markup(sd.a,p[1]),/BUZZ!/);assert.match(markup(sd.a,p[2]),/LOCKED/);
});
