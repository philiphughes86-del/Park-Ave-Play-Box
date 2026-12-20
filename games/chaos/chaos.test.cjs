const {test}=require('node:test'),assert=require('node:assert/strict');
const {createChaosLan,timings,HAND_LIMIT}=require('./chaos-lan'),{CARDS,BASE,counts}=require('./chaos-cards');
const UI=require('./chaos-ui'),dialogue=require('../../dialogue/chaos');
const humans=[1,2,3].map(i=>({id:'p'+i,name:'Player '+i,avatar:'colour:blue',role:i===1?'host':'player'}));
const tv={id:'tv',role:'tv'};
function seeded(seed){let x=seed>>>0||1;return()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296}}
function setup(extra={},players=humans,seed=7){let t=1000;const results=[];const a=createChaosLan({fast:true,now:()=>t,rng:seeded(seed),onResult:r=>results.push(r)});a.start(players,extra);
 const cmd=(m,type,value)=>{const v=a.view(m);return a.command(m,{matchId:v.id,phase:v.phase,serial:v.serial,type,value})};
 const s=()=>a.testState(),P=id=>s().players.find(p=>p.id===id);
 let uid=1000;const card=kind=>({uid:'t'+(++uid),kind});
 // Put a known hand on a player and make it their turn.
 const turnFor=(id,kinds=[])=>{if(s().phase==='intro')cmd(humans[0],'chaosBegin');const st=s();st.turn=st.players.findIndex(p=>p.id===id);st.phase='turn';st.serial++;st.pending=null;st.choose=null;st.event=null;const p=P(id);p.hand=kinds.map(card);return p};
 const give=(id,kinds)=>{const p=P(id);p.hand=kinds.map(card);return p};
 const stack=kinds=>{s().deck=kinds.map(card).concat(s().deck.filter(c=>c.kind!=='star'&&CARDS[c.kind].type!=='chaos'&&c.kind!=='treat'))};
 return {a,cmd,s,P,card,turnFor,give,stack,results,advance:n=>{t+=n;a.tick()},view:m=>a.view(m)}}
const markup=(a,m)=>{const el={innerHTML:'',querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){}};UI.render(el,a.view(m),{command(){}});return el.innerHTML};

test('deck: 82 cards for 2–6 players, Chaos cards doubled (except Treasure Hunt) for 7–8, stars stay at 12',()=>{
 const total=c=>Object.values(c).reduce((a,b)=>a+b,0);
 assert.equal(total(BASE),82);assert.equal(total(counts(4)),82);
 const big=counts(8);assert.equal(big.star,12);assert.equal(big.hunt,BASE.hunt);assert.equal(big.tornado,BASE.tornado*2);assert.equal(big.treat,1);
 for(const k of Object.keys(BASE))assert.ok(CARDS[k],'missing card '+k);
 for(const id of ['welcome','nope','trapdoor','royal','treat-stolen','winner'])assert.ok(dialogue.lines.some(l=>l.id===id),'missing line '+id);
});

test('needs 2–8 contestants with at least one human; deals five ordinary cards each',()=>{
 assert.throws(()=>setup({},humans.slice(0,1)),/2–8/);
 assert.throws(()=>setup({},humans.map(p=>({...p,bot:true}))),/human/);
 const {s,view}=setup();
 assert.equal(view(tv).phase,'intro');
 for(const p of s().players){assert.equal(p.hand.length,5);assert.ok(p.hand.every(c=>c.kind!=='star'&&c.kind!=='treat'&&CARDS[c.kind].type!=='chaos'))}
 assert.equal(view(tv).settings.target,5);assert.equal(setup({target:3}).view(tv).settings.target,3);assert.equal(setup({target:99}).view(tv).settings.target,5);
});

test('privacy: the TV and other players never see a hand; only you see yours',()=>{
 const {view,cmd}=setup();cmd(humans[0],'chaosBegin');
 const screen=view(tv);assert.equal(screen.chaos.me,null);assert.ok(!JSON.stringify(screen).includes('"hand"'));
 const mine=view(humans[1]);assert.equal(mine.chaos.me.hand.length,5);
 for(const c of mine.chaos.me.hand)assert.ok(!JSON.stringify(view(humans[2]).chaos).includes(c.uid),'card leaked to another phone');
 assert.equal(screen.chaos.players[1].handCount,5);
});

test('play then draw: a card is played, then the end-of-turn draw passes the turn on',()=>{
 const {cmd,turnFor,stack,s,P}=setup();
 const p=turnFor('p1',['shield','skip']);stack(['attack']);
 cmd(humans[0],'chaosPlay',{cards:[p.hand[0].uid]});
 assert.equal(P('p1').shield,true);assert.deepEqual(P('p1').hand.map(c=>c.kind),['skip','attack']);assert.notEqual(s().players[s().turn].id,'p1');
 assert.throws(()=>cmd(humans[0],'chaosDraw'),/not your turn/);
});

test('Attack opens a 4-second window, then knocks a star back into the deck',()=>{
 const {cmd,turnFor,give,s,P,advance,view}=setup();
 P('p2').stars=2;const p=turnFor('p1',['attack']);give('p2',[]);give('p3',[]);const deck=s().deck.length;
 cmd(humans[0],'chaosPlay',{cards:[p.hand[0].uid],target:'p2'});
 assert.equal(view(tv).phase,'respond');assert.equal(view(tv).chaos.pending.kind,'attack');assert.ok(view(tv).deadline>0);
 assert.ok(timings.respond===4000);
 advance(60);
 assert.equal(P('p2').stars,1);assert.ok(s().deck.filter(c=>c.kind==='star').length>=1);assert.equal(s().deck.length,deck,'star back in, one card drawn');
});

test('Nope chain: Nope cancels, Nope the Nope restores, nobody Nopes their own card or twice running',()=>{
 const {cmd,turnFor,give,P,advance,view}=setup();
 P('p2').stars=1;const p=turnFor('p1',['attack','nope']);give('p2',['nope','nope']);give('p3',['nope']);
 cmd(humans[0],'chaosPlay',{cards:[p.hand[0].uid],target:'p2'});
 assert.throws(()=>cmd(humans[0],'chaosRespond',{kind:'nope'}),/own card/);
 assert.equal(view(humans[0]).chaos.respond.nope,false);assert.equal(view(humans[1]).chaos.respond.nope,true);
 cmd(humans[1],'chaosRespond',{kind:'nope'});assert.equal(view(tv).chaos.pending.cancelled,true);
 assert.throws(()=>cmd(humans[1],'chaosRespond',{kind:'nope'}),/last Nope/);
 cmd(humans[0],'chaosRespond',{kind:'nope'});assert.equal(view(tv).chaos.pending.cancelled,false);
 cmd(humans[2],'chaosRespond',{kind:'nope'});assert.equal(view(tv).chaos.pending.cancelled,true);
 advance(60);assert.equal(P('p2').stars,1,'third Nope cancels the Attack');
});

test('Trap Door: only the target, final, and never against the King’s Royal Roar or a pair',()=>{
 const one=setup();one.P('p2').stars=1;let p=one.turnFor('p1',['attack']);one.give('p2',['trapdoor']);one.give('p3',['trapdoor']);
 one.cmd(humans[0],'chaosPlay',{cards:[p.hand[0].uid],target:'p2'});
 assert.throws(()=>one.cmd(humans[2],'chaosRespond',{kind:'trapdoor'}),/Only the target/);
 one.cmd(humans[1],'chaosRespond',{kind:'trapdoor'});assert.equal(one.P('p2').stars,1);assert.notEqual(one.view(tv).phase,'respond');
 const two=setup();two.P('p2').stars=1;p=two.turnFor('p1',['king','king']);two.give('p2',['trapdoor']);
 two.cmd(humans[0],'chaosPlay',{cards:p.hand.map(c=>c.uid),target:'p2'});
 assert.equal(two.view(humans[1]).chaos.respond.trapdoor,false);
 assert.throws(()=>two.cmd(humans[1],'chaosRespond',{kind:'trapdoor'}),/Royal Roar/);
 two.advance(60);assert.equal(two.P('p2').stars,0);
});

test('Shield absorbs one attack; Mossy pair works as a Nope',()=>{
 const {cmd,turnFor,give,P,advance,view}=setup();
 P('p2').stars=1;P('p2').shield=true;let p=turnFor('p1',['attack']);give('p2',[]);give('p3',['mossy','mossy']);
 cmd(humans[0],'chaosPlay',{cards:[p.hand[0].uid],target:'p2'});advance(60);
 assert.equal(P('p2').shield,false);assert.equal(P('p2').stars,1);
 p=turnFor('p1',['attack']);cmd(humans[0],'chaosPlay',{cards:[p.hand[0].uid],target:'p2'});
 assert.equal(view(humans[2]).chaos.respond.mossy,true);cmd(humans[2],'chaosRespond',{kind:'mossy'});
 assert.equal(P('p3').hand.length,0);advance(60);assert.equal(P('p2').stars,1);
});

test('Steal can take the Treat when asked; otherwise takes a random card',()=>{
 const {cmd,turnFor,give,P,advance}=setup();
 P('p2').treat=true;let p=turnFor('p1',['steal','steal']);give('p2',['skip']);give('p3',[]);
 cmd(humans[0],'chaosPlay',{cards:[p.hand[0].uid],target:'p2',takeTreat:true});advance(60);
 assert.equal(P('p1').treat,true);assert.equal(P('p2').treat,false);assert.deepEqual(P('p2').hand.map(c=>c.kind),['skip']);
 p=turnFor('p1',['steal']);cmd(humans[0],'chaosPlay',{cards:[p.hand[0].uid],target:'p2'});advance(60);
 assert.equal(P('p2').hand.length,0);assert.ok(P('p1').hand.some(c=>c.kind==='skip'));
});

test('creatures only play as matching pairs; Pip digs three and keeps one',()=>{
 const {cmd,turnFor,give,stack,P,advance,view}=setup();
 let p=turnFor('p1',['pip','bumble']);
 assert.throws(()=>cmd(humans[0],'chaosPlay',{cards:[p.hand[0].uid]}),/pairs/);
 assert.throws(()=>cmd(humans[0],'chaosPlay',{cards:p.hand.map(c=>c.uid)}),/matching/);
 p=turnFor('p1',['pip','pip']);give('p2',[]);give('p3',[]);stack(['attack','swap','peek','skip']);
 cmd(humans[0],'chaosPlay',{cards:p.hand.map(c=>c.uid)});advance(60);
 const v=view(humans[0]);assert.equal(v.phase,'choose');assert.equal(v.chaos.choose.options.length,3);
 assert.equal(view(humans[1]).chaos.choose?.options,undefined,'only the digger sees the cards');assert.equal(view(tv).chaos.choose?.options,undefined);
 const keep=v.chaos.choose.options.find(o=>o.kind==='swap');cmd(humans[0],'chaosChoose',{uid:keep.uid});
 assert.ok(P('p1').hand.some(c=>c.kind==='swap'));
});

test('drawing the final star wins, pays out, and records one result with the Treat holder',()=>{
 const {cmd,turnFor,s,P,view,results}=setup({target:3});
 P('p1').stars=2;P('p3').treat=true;turnFor('p1',[]);s().deck.unshift({uid:'win',kind:'star'});
 cmd(humans[0],'chaosDraw');
 const v=view(tv);assert.equal(v.phase,'done');assert.equal(v.chaos.winnerId,'p1');
 assert.equal(results.length,1);const r=results[0];
 assert.equal(r.gameId,'chaos');assert.equal(r.gloryEligible,true,'release: a no-bot match played to a winner counts for Glory');assert.equal(r.contentMode,'full');
 // Survey's floor (20 Dec): every human gets at least £300 before awards; the winner is at least £50 clear of the best loser.
 const base=p=>p.stats.winningsPence-p.stats.awardBonusPence,win=r.players.find(p=>p.id==='p1'),losers=r.players.filter(p=>p.id!=='p1'&&!p.bot);
 for(const p of r.players.filter(p=>!p.bot)){assert.ok(base(p)>=30000,p.id+' gets the £300 minimum');assert.equal(base(p),p.stats.gameCashPence+p.stats.gameBonusPence);}
 assert.ok(base(win)>=Math.max(...losers.map(base))+5000,'winner clear of the best loser');assert.deepEqual(r.winnerIds,['p1']);assert.equal(r.treatHolderId,'p3');
 const w=r.players.find(p=>p.id==='p1');assert.equal(w.stats.finalStars,3);assert.ok(w.stats.winningsPence>=3*5000+15000);
 assert.equal(v.ceremonyReady,true);assert.ok(v.ceremonyResult);
});

test('hand limit: a player above eight cards discards down at random',()=>{
 const {cmd,turnFor,give,stack,P,advance}=setup();
 const p=turnFor('p1',['draw2']);give('p2',Array(8).fill('skip'));give('p3',[]);stack(['attack','attack','swap']);
 cmd(humans[0],'chaosPlay',{cards:[p.hand[0].uid],target:'p2'});advance(60);
 assert.equal(P('p2').hand.length,HAND_LIMIT);
});

test('host pause freezes the clock; stale commands are refused',()=>{
 const {a,cmd,view}=setup();cmd(humans[0],'chaosBegin');
 const v=view(humans[0]);assert.throws(()=>cmd(humans[1],'chaosPause',true),/Host/);
 cmd(humans[0],'chaosPause',true);assert.equal(view(tv).paused,true);assert.equal(view(tv).deadline,0);
 assert.throws(()=>a.command(humans[0],{matchId:v.id,phase:v.phase,serial:v.serial,type:'chaosDraw'}),/paused|passed/);
 cmd(humans[0],'chaosPause',false);assert.equal(view(tv).paused,false);
});

test('seeded all-bot simulations always finish with a winner for 2–8 players',()=>{
 for(let n=2;n<=8;n++)for(let seed=1;seed<=12;seed++){
  let t=0,selected=0;const results=[],published=new Set();const a=createChaosLan({fast:true,now:()=>t,rng:seeded(seed*97+n),onResult:r=>results.push(r),chooseVoice:()=>{selected++;return null},onChange:()=>{for(const c of a.view(tv).cues)published.add(c.id)}});
  a.start(Array.from({length:n},(_,i)=>({id:'b'+i,name:'Bot '+i,bot:true})),{simulation:true});
  for(let i=0;i<200000&&a.view(tv).phase!=='done';i++){t+=250;a.tick()}
  assert.equal(a.view(tv).phase,'done',n+' players seed '+seed+' did not finish');
  assert.equal(results.length,1);assert.equal(results[0].winnerIds.length>=1,true);assert.equal(published.size,selected,'every selected public cue was sent to the TV');
  const w=a.testState().players.find(p=>p.id===results[0].winnerIds[0]);if(results[0].winnerIds.length===1&&a.testState().winnerId)assert.ok(w.stars>=a.testState().settings.target);
 }
});

test('UI renders TV and phone markup without leaking hands to the TV',()=>{
 const {a,cmd,turnFor,view}=setup();cmd(humans[0],'chaosBegin');turnFor('p1',['attack','nope','pip','pip']);a.testState().serial++;
 const screen=markup(a,tv),phone=markup(a,humans[0]);
 assert.match(screen,/CHAOS/);assert.ok(!screen.includes('data-cx-action="play"'));
 assert.match(phone,/Attack/);assert.match(phone,/data-cx-action/);void view;
});

test('Carl announces the star draw instead of overwriting it with a new-turn cue, with varied captions even without audio',()=>{
 const {cmd,turnFor,stack,P,view}=setup({voice:false,target:7});
 const seen=new Set();
 for(let i=0;i<4;i++){
  P('p1').stars=0;turnFor('p1',[]);stack(['star']);
  cmd(humans[0],'chaosDraw');
  const v=view(tv),cue=v.cues.at(-1);
  assert.equal(v.phase,'turn');assert.equal(P('p1').stars,1);
  assert.match(cue.line,/^star(?:-v\d+)?$/);assert.equal(cue.bank,false);seen.add(cue.text);
  assert.deepEqual(view(humans[1]).cues,[]);
 }
 assert.equal(seen.size,4);
});
test('Carl prioritises one-away and winner; Treat, shield and interrupted attack outcomes survive the turn handover',()=>{
 const {cmd,turnFor,stack,P,give,advance,view}=setup({target:5});
 P('p1').stars=3;turnFor('p1',[]);stack(['star']);cmd(humans[0],'chaosDraw');
 assert.match(view(tv).cues.at(-1).line,/^one-away/);
 turnFor('p1',[]);stack(['treat']);cmd(humans[0],'chaosDraw');assert.match(view(tv).cues.at(-1).line,/^treat(?:-v\d+)?$/);
 const p=turnFor('p1',['attack']);P('p2').shield=true;give('p2',[]);give('p3',[]);stack(['attack']);
 cmd(humans[0],'chaosPlay',{cards:[p.hand[0].uid],target:'p2'});advance(60);
 assert.match(view(tv).cues.at(-1).line,/^shield-break/);
 turnFor('p1',[]);stack(['star']);cmd(humans[0],'chaosDraw');
 assert.equal(view(tv).phase,'done');assert.match(view(tv).cues.at(-1).line,/^winner/);
});
test('Carl gives creature-specific public hints and never announces the selected private card',()=>{
 const {cmd,turnFor,stack,give,advance,view}=setup();
 const p=turnFor('p1',['pip','pip']);give('p2',[]);give('p3',[]);stack(['king','shield','attack']);
 cmd(humans[0],'chaosPlay',{cards:p.hand.map(c=>c.uid)});
 assert.match(view(tv).cues.at(-1).line,/^pip/);
 advance(60);assert.equal(view(tv).phase,'choose');
 assert.ok(!JSON.stringify(view(tv).cues).includes('King'));
 assert.deepEqual(view(humans[1]).cues,[]);
});
