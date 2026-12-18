const {test}=require('node:test'),assert=require('node:assert/strict');
const {createLostLan}=require('./lost-lan'),{createDeck,validate,demo}=require('./lost-content');
const p=[1,2,3,4].map(i=>({id:'p'+i,name:'Player '+i,avatar:'colour:blue',role:i===1?'host':'player'}));
const tv={id:'tv',role:'tv'},observer={id:'observer',role:'host'};
function setup(extra={},players=p){let t=1000;const a=createLostLan({fast:true,now:()=>t,rng:()=>0});a.start(players,{seconds:60,rounds:2,...extra});const cmd=(m,type,value)=>{const v=a.view(m);return a.command(m,{matchId:v.id,phase:v.phase,serial:v.serial,type,value})};return {a,cmd,advance:n=>{t+=n;a.tick()}}}
test('unanimous opposing votes, private answer, duplicate and stale rejection',()=>{
 const {a,cmd}=setup();cmd(p[0],'lostBegin');const initial=a.view(tv),j=a.view(p[1]),d=a.view(p[0]);
 assert.ok(j.lost.answer);for(const m of [tv,p[0],p[2],observer]){const v=a.view(m);assert.equal(Object.hasOwn(v.lost,'answer'),false);assert.ok(!JSON.stringify(v).includes(j.lost.answer));}
 assert.equal(d.lost.isDecoder,true);assert.equal(j.lost.required,2);assert.throws(()=>cmd(p[2],'lostGotIt'),/Only an opposing/);assert.throws(()=>cmd(tv,'lostGotIt'),/match has changed/);
 cmd(p[1],'lostGotIt');cmd(p[1],'lostGotIt');assert.equal(a.view(tv).lost.confirmed,1);
 cmd(p[3],'lostGotIt');assert.equal(a.view(tv).lost.teams[0].correct,1);assert.equal(a.view(tv).lost.confirmed,0);assert.notEqual(a.view(tv).serial,initial.serial);
 assert.throws(()=>a.command(p[1],{matchId:j.id,serial:j.serial,phase:j.phase,type:'lostGotIt'}),/changed/);
});
test('pass, pause, full rotation, tie and cash splits',()=>{
 const {a,cmd,advance}=setup();cmd(p[0],'lostBegin');cmd(p[0],'lostPass');assert.equal(a.view(tv).lost.turnPassed,1);cmd(p[1],'lostGotIt');cmd(p[3],'lostGotIt');
 cmd(p[0],'lostPause',true);advance(90000);assert.equal(a.view(tv).phase,'play');assert.throws(()=>cmd(p[1],'lostGotIt'),/changed/);cmd(p[0],'lostPause',false);
 advance(60000);assert.equal(a.view(tv).phase,'turnEnd');cmd(p[0],'lostAdvance');assert.equal(a.view(tv).lost.decoder.id,p[1].id);cmd(p[0],'lostBegin');cmd(p[0],'lostGotIt');cmd(p[2],'lostGotIt');advance(60000);cmd(p[0],'lostAdvance');assert.equal(a.view(tv).lost.decoder.id,p[2].id);
 for(let i=0;i<2;i++){cmd(p[0],'lostBegin');advance(60000);cmd(p[0],'lostAdvance')}
 const v=a.view(tv);assert.ok(v.done);assert.deepEqual(v.ceremonyResult.winnerIds.sort(),p.map(x=>x.id).sort());assert.equal(v.ceremonyResult.gloryEligible,false);assert.equal(v.ceremonyResult.players.reduce((n,x)=>n+x.stats.winningsPence,0),20000);
});
test('two players, eight players get equal turns; reject all-bot and invalid teams',()=>{
 for(const n of [2,8]){const players=Array.from({length:n},(_,i)=>({id:'x'+i,name:'X'+i,role:i===0?'host':'player'}));const {a,cmd,advance}=setup({rounds:1},players);assert.equal(a.view(tv).settings.rounds,n/2);cmd(players[0],'lostBegin');assert.equal(a.view(tv).lost.required,n/2);for(const m of players.filter((_,i)=>i%2===1))cmd(m,'lostGotIt');assert.equal(a.view(tv).lost.teams[0].correct,1);advance(60000)}
 assert.throws(()=>setup({},p.map(x=>({...x,bot:true}))),/human/);assert.throws(()=>setup({teams:[['p1'],['p2','p3','p4']]}),/balanced/);
});
test('private pack validates, rotates, refuses adult without consent, full draws cannot repeat',()=>{
 const fixture={version:1,packs:[{id:'adult-fixture',label:'Test',adult:true,cards:Array.from({length:12},(_,i)=>({id:'f-'+i,clue:'Kloo '+i,answer:'Solution '+i,category:'Synthetic',difficulty:1}))}]};
 const packs=validate(fixture),deck=createDeck(packs,null,()=>0),a=createLostLan({fast:true,deck});
 assert.throws(()=>a.start(p,{pack:'adult-fixture'}),/Confirm adults/);a.start(p,{pack:'adult-fixture',adultConfirmed:true});
 const d=deck.open('adult-fixture'),keys=[];for(let i=0;i<12;i++)keys.push(d.draw().id);assert.equal(new Set(keys).size,12);assert.equal(d.draw(),null);
 const corrupt=structuredClone(fixture);corrupt.packs[0].cards[1].answer=corrupt.packs[0].cards[0].answer;assert.throws(()=>validate(corrupt),/duplicate/);
});
test('host controls guide, early termination is non-eligible',()=>{const {a,cmd}=setup({showHowTo:true});assert.throws(()=>cmd(p[1],'lostGuide','next'),/Only an opposing|turn is over/);cmd(p[0],'lostGuide','next');assert.equal(a.view(tv).lost.guidePage,1);cmd(p[0],'lostGuide','skip');assert.equal(a.view(tv).phase,'ready');cmd(p[0],'finishEarly');assert.equal(a.view(tv).ceremonyResult.gloryEligible,false)});
test('voice-ready gate announces availability once and prevents premature host start',()=>{
 let t=0,changes=0;const a=createLostLan({now:()=>t,onChange:()=>changes++});
 a.start(p,{voice:true});let v=a.view(p[0]);assert.equal(v.lost.canHostAct,false);
 assert.throws(()=>a.command(p[0],{matchId:v.id,serial:v.serial,phase:v.phase,type:'lostBegin'}),/changed/);
 const before=changes;t+=800;a.tick();assert.equal(changes,before+1);assert.equal(a.view(p[0]).lost.canHostAct,true);a.tick();assert.equal(changes,before+1);
});

test('phone role headings and private answer rendering; shared TV retains logo',()=>{
 const {a,cmd}=setup();cmd(p[0],'lostBegin');
 const {render}=require('./lost-ui');
 const html=actor=>{const el={innerHTML:'',querySelectorAll:()=>[]};render(el,a.view(actor));return el.innerHTML};
 const decoder=html(p[0]),judge=html(p[1]),spectator=html(p[2]),screen=html(tv);
 assert.match(decoder,/Your turn/);assert.match(decoder,/lit-local-0/);assert.match(decoder,/data-lit-action="lostPass"/);
 assert.match(judge,/lit-local-1/);assert.match(judge,/Correct answer · keep it secret/);assert.match(judge,/data-lit-action="lostGotIt"/);
 assert.match(spectator,/Listening/);assert.doesNotMatch(spectator,/data-lit-action="lostPass"/);
 for(const markup of [decoder,spectator,screen])assert.ok(!markup.includes(a.view(p[1]).lost.answer));
 assert.doesNotMatch(decoder,/class="lit-logo"/);assert.match(screen,/class="lit-logo"/);
 cmd(p[1],'lostGotIt');assert.match(html(p[1]),/Confirmed ✓/);
});

test('Sheila has prepared Australian presenter lines for guide, rounds and match endings',()=>{
 const manifest=require('../../dialogue/lost'),lobby=require('../../dialogue/lobby').lost;
 assert.equal(manifest.presenter,'Sheila');
 assert.equal(new Set(manifest.lines.map(l=>l.id)).size,manifest.lines.length);
 assert.ok(manifest.lines.every(l=>l.slot===1&&l.kind==='fixed'&&!/Sophie/i.test(l.text)));
 assert.equal(lobby.length,5);
 const line=id=>manifest.lines.find(l=>l.id===id).text;
 for(let i=1;i<=4;i++)assert.equal(lobby[i].text,line('guide-'+i));
 let t=0;const spoken=[];const a=createLostLan({fast:true,now:()=>t,rng:()=>0,chooseVoice:(text,opts)=>{spoken.push([text,opts.slot]);return {bank:true,text,slot:1,speaker:'Imported voice sample',duration:500,voice:'test'}}});
 a.start(p,{showHowTo:true,rounds:2});
 const cmd=(actor,type,value)=>{const v=a.view(actor);a.command(actor,{matchId:v.id,serial:v.serial,phase:v.phase,type,value})};
 const verify=id=>{const c=a.view(tv).cues.at(-1);assert.equal(c.text,line(id));assert.equal(c.speaker,'Sheila');assert.equal(c.bank,true);assert.deepEqual(spoken.at(-1),[line(id),1]);assert.equal(a.view(p[0]).cues.length,0)};
 const markup=()=>{const e={innerHTML:'',querySelectorAll:()=>[]};require('./lost-ui').render(e,a.view(tv));return e.innerHTML};
 verify('welcome-guide');assert.match(markup(),/alt="Sheila"/);assert.match(markup(),/Sheila: G/);
 cmd(p[0],'lostGuide','next');verify('guide-2');cmd(p[0],'lostGuide','back');verify('guide-1');
 cmd(p[0],'lostGuide','next');cmd(p[0],'lostGuide','next');verify('guide-3');cmd(p[0],'lostGuide','next');verify('guide-4');
 cmd(p[0],'lostGuide','next');verify('ready');cmd(p[0],'lostBegin');assert.deepEqual(a.view(tv).cues,[],'no presenter talking over decoding');
 cmd(p[1],'lostGotIt');cmd(p[3],'lostGotIt');t+=60000;a.tick();verify('round-end');
 cmd(p[0],'lostAdvance');verify('ready-2');cmd(p[0],'lostBegin');t+=60000;a.tick();verify('round-end-none');
 cmd(p[0],'lostAdvance');verify('ready-3');cmd(p[0],'finishEarly');verify('closing');assert.match(markup(),/alt="Sheila"/);
 const complete=setup();assert.equal(complete.a.view(tv).cues[0].text,line('welcome'));
 complete.cmd(p[0],'lostBegin');complete.cmd(p[1],'lostGotIt');complete.cmd(p[3],'lostGotIt');
 for(let i=0;i<4;i++){if(i)complete.cmd(p[0],'lostBegin');complete.advance(60000);complete.cmd(p[0],'lostAdvance')}
 assert.equal(complete.a.view(tv).cues[0].text,line('winner'));
 const tie=setup();for(let i=0;i<4;i++){tie.cmd(p[0],'lostBegin');tie.advance(60000);tie.cmd(p[0],'lostAdvance')}
 assert.equal(tie.a.view(tv).cues[0].text,line('tie'));
});

test('one human and one bot can practice both turns with a host-only reveal, scoring and pass',()=>{
 const bot={id:'bot-0',name:'Bot 1',bot:true},players=[p[0],bot];
 const {a,cmd,advance}=setup({pack:'private-not-installed',rounds:1},players);
 assert.equal(a.view(tv).settings.pack,'demo');assert.equal(a.view(tv).settings.botPractice,true);
 cmd(p[0],'lostBegin');const initial=a.view(p[0]);assert.equal(initial.lost.answer,undefined);assert.equal(initial.lost.isDecoder,true);
 const render=actor=>{const el={innerHTML:'',querySelectorAll:()=>[]};require('./lost-ui').render(el,a.view(actor));return el.innerHTML};
 assert.match(render(p[0]),/Reveal answer/);assert.doesNotMatch(render(tv),/data-lit-action="lostTest/);
 assert.throws(()=>cmd(p[0],'lostTestCorrect'),/Reveal/);assert.throws(()=>cmd(p[1],'lostTestReveal'),/Host bot practice only/);
 cmd(p[0],'lostTestReveal');const revealed=a.view(p[0]);assert.ok(revealed.lost.answer);assert.equal(a.view(tv).lost.answer,undefined);assert.match(render(p[0]),/Mark correct/);
 cmd(p[0],'lostTestCorrect');assert.equal(a.view(tv).lost.turnCorrect,1);assert.equal(a.view(p[0]).lost.answer,undefined);
 assert.throws(()=>a.command(p[0],{matchId:revealed.id,serial:revealed.serial,phase:revealed.phase,type:'lostTestCorrect'}),/changed/);
 cmd(p[0],'lostTestPass');assert.equal(a.view(tv).lost.turnPassed,1);
 advance(60000);cmd(p[0],'lostAdvance');cmd(p[0],'lostBegin');assert.equal(a.view(tv).lost.decoder.bot,true);
 assert.equal(a.view(p[0]).lost.answer,undefined,'host judge must reveal in practice');
 cmd(p[0],'lostTestReveal');assert.ok(a.view(p[0]).lost.answer);assert.equal(a.view(tv).lost.answer,undefined);
 cmd(p[0],'lostTestCorrect');advance(60000);cmd(p[0],'lostAdvance');
 const v=a.view(tv);assert.ok(v.done);assert.equal(v.ceremonyResult.gloryEligible,false);assert.deepEqual(v.ceremonyResult.teamScores,[1,1]);assert.equal(v.ceremonyResult.players.find(x=>x.id===bot.id).bot,true);
});
test('human-only matches never allow host test controls or leak decoder answer',()=>{
 const {a,cmd}=setup();cmd(p[0],'lostBegin');
 for(const type of ['lostTestReveal','lostTestCorrect','lostTestPass'])assert.throws(()=>cmd(p[0],type),/Host bot practice only/);
 assert.equal(a.view(p[0]).lost.answer,undefined);assert.equal(a.view(p[0]).lost.testHost,false);
});
