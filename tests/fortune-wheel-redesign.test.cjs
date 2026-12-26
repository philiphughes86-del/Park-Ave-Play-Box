'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createFortuneWheel,WHEEL,DEMO,matchPlan,puzzleCountForRounds}=require('../games/fortune-wheel/fortune-wheel-lan');
const G=require('../games/fortune-wheel/fortune-wheel-geometry'),UI=require('../games/fortune-wheel/fortune-wheel-ui');
const p=[1,2,3,4].map(i=>({id:'p'+i,name:'Player '+i,online:true,contestant:true,role:i===1?'host':'player'})),tv={id:'tv',role:'tv'};
function setup(type='classic',answer='A PIECE OF CAKE',options={}){
 let now=1000,r=.4;const engine=createFortuneWheel({fast:true,now:()=>now,rng:()=>r,...options});
 engine.start(p,{rounds:3,voice:false,bonus:false,testPlan:[type]},{id:'fixture',label:'Fixture',main:[["It's a saying",answer]]});
 const tick=(n=100)=>{now+=n;engine.tick()},state=()=>engine.testState();
 for(let j=0;j<20&&state().phase==='intro';j++)tick();
 const cmd=(type,value,actor=p[0])=>{const v=engine.view(actor,true);return engine.command(actor,{matchId:v.id,phase:v.phase,serial:v.serial,type,value})};
 const land=(i)=>{r=G.sectors(state().wheel)[i].centre/360;cmd('fwSpin');tick();};
 return {engine,state,cmd,land,tick,setR:x=>r=x};
}
test('24 weighted sectors, thin strips flank jackpot, every centre/edge renders correct pointer',()=>{
 assert.equal(WHEEL.length,24);assert.equal(WHEEL[0],2500);assert.equal(WHEEL[1],'BANKRUPT');assert.equal(WHEEL[23],'BANKRUPT');
 const a=G.sectors();assert.ok(Math.abs(a.reduce((n,s)=>n+s.width,0)-360)<1e-8);assert.equal(a[1].width,5);assert.equal(a[23].width,5);
 for(const s of a){assert.equal(G.select(WHEEL,()=>s.centre/360).index,s.index);assert.ok(Math.abs(G.rest(WHEEL,s.index,0)+s.centre-360)<1e-8)}
 const count=Array(24).fill(0);for(let i=0;i<36000;i++)count[G.select(WHEEL,()=>i/36000).index]++;
 assert.ok(Math.abs(count[1]-500)<=1);assert.ok(count[0]>3*count[1]);
});
test('short and long plan, stable structure and rotating specials',()=>{
 const a=matchPlan(3,()=>.4),b=matchPlan(5,()=>.4);
 assert.deepEqual(a.slice(0,3),['quick','classic','classic']);assert.equal(a[3],a[4]);assert.equal(a[5],a[6]);assert.notEqual(a[3],a[5]);assert.equal(a[7],'dash');
 assert.deepEqual(b.slice(0,5),a.slice(0,5));assert.equal(b[5],'quick');assert.deepEqual(b.slice(6,8),['classic','classic']);assert.equal(b[10],'dash');
 assert.equal(puzzleCountForRounds(3),8);assert.equal(puzzleCountForRounds(5),11);assert.equal(DEMO.length,7);
});
test('vowel-only restriction is based on masked puzzle and enforced server-side',()=>{
 const {engine,state,cmd,land}=setup('classic','CAT');state().used=['C','T'];state().players[0].roundCash=500;
 const v=engine.view(p[0],true);assert.equal(v.wheelGame.onlyVowelsRemain,true);assert.equal(v.wheelGame.masked,'C_T');assert.equal(UI.wheelVisible(v.wheelGame,v,false),false);
 assert.throws(()=>cmd('fwSpin'),/Only vowels remain/);assert.equal(state().phase,'choose');
 cmd('fwVowel','A');assert.equal(state().phase,'roundEnd');
});
test('prize overlays protect base points, claimed only on successful letter; shield is optional',()=>{
 const {state,cmd,land,setR}=setup('classic','CAT');state().tags={2:'BANKRUPT SHIELD'};land(2);assert.equal(state().spin.value,500);cmd('fwLetter','C');assert.equal(state().players[0].roundCash,500);assert.equal(state().players[0].shield,1);assert.equal(state().tags[2],undefined);
 land(1);assert.equal(state().phase,'rescue');assert.equal(state().rescue.kind,'shield');cmd('fwRescue',true);assert.equal(state().players[0].shield,0);assert.equal(state().players[0].roundCash,500);assert.equal(state().turn,0);assert.equal(Object.values(state().tags).filter(t=>t==='BANKRUPT SHIELD').length,1);assert.match(state().rewardNotice,/Shield spent/);
 state().players[0].shield=1;land(23);cmd('fwRescue',false);assert.equal(state().players[0].roundCash,0);assert.equal(state().turn,1);assert.equal(state().players[0].shield,1);
});
test('final dash uses fixed value, no spins, one consonant then solve/pass',()=>{
 const {engine,state,cmd}=setup('dash','CAT');assert.equal(state().phase,'dashLetter');const price=state().dashValue;assert.ok(price>0);
 assert.throws(()=>cmd('fwSpin'),/unavailable/);cmd('fwLetter','C');assert.equal(state().players[0].roundCash,price);assert.equal(state().phase,'dashSolve');
 assert.throws(()=>cmd('fwLetter','T'),/unavailable/);cmd('fwDashPass');assert.equal(state().turn,1);assert.equal(state().phase,'dashLetter');
 cmd('fwLetter','T',p[1]);assert.equal(state().phase,'dashSolve');cmd('fwSolve','CAT',p[1]);assert.equal(state().phase,'roundEnd');
});
test('long and short complete bot matches across 2–8 players, individual and team',()=>{
 for(let seed=1;seed<=80;seed++){let now=1,r=seed;const rng=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296),engine=createFortuneWheel({fast:true,now:()=>now,rng});
 const players=Array.from({length:2+seed%7},(_,i)=>({id:'x'+i,name:'Player '+i,online:true,contestant:true,bot:true}));
 engine.start(players,{rounds:seed%2?3:5,mode:seed%3?'individual':'teams',voice:false,bonus:true});let n=0;
 for(;n<20000&&engine.testState().phase!=='done';n++){now+=100;engine.tick();const s=engine.testState();assert.ok(Object.values(s.tags).filter(t=>t==='BOX').length+Number(s.boxClaimed)<=1);assert.ok(Object.values(s.tags).filter(t=>t==='BANKRUPT SHIELD').length+s.players.reduce((n,p)=>n+p.shield,0)<=1);}
 assert.equal(engine.testState().phase,'done','seed '+seed);assert.ok(n<20000);
 const v=engine.view(tv,true);assert.equal(v.ceremonyResult.gloryEligible,false);assert.ok(v.ceremonyResult.players.every(p=>Number.isFinite(p.stats.winningsPence)));
 }
});
test('checkpoint restores repeated quick round, same geometry and current phase',()=>{
 let t=0;const e=createFortuneWheel({fast:true,now:()=>t,rng:()=>.4});e.start(p,{rounds:5,voice:false});
 const d=e.checkpoint();const e2=createFortuneWheel({fast:true,now:()=>t,rng:()=>.4});e2.restore(d);assert.deepEqual(e2.testState().plan,d.plan);assert.equal(e2.testState().phase,'intro');
});
test('renderer includes 24 dynamic wedges, prize card labels, hidden tile and correct state',()=>{
 const {engine,state}=setup('classic');const v=engine.view(p[0],true);state().tags={2:'FREE SPIN'};const w=engine.view(p[0],true).wheelGame;
 const svg=UI.wheel(w,v,true);assert.match(svg,/FREE/);assert.match(svg,/SPIN/);assert.match(svg,/fw-rotor/);assert.match(UI.board(w),/blank/);assert.equal((svg.match(/A300 300 0 0 1/g)||[]).length,24);assert.match(svg,/fill="#1d7f86"/);
});

test('tag not consumed on a missed consonant; stale and wrong-side inputs rejected',()=>{
 const {engine,state,cmd,land}=setup('mystery','CAT');state().tags={2:'BONUS'};land(2);const before=engine.view(p[0],true);assert.throws(()=>cmd('fwLetter','C',p[1]),/turn has changed/);cmd('fwLetter','Z');assert.equal(state().tags[2],'BONUS');assert.equal(state().turn,1);assert.throws(()=>engine.command(p[0],{matchId:before.id,phase:before.phase,serial:before.serial,type:'fwLetter',value:'C'}),/turn has changed/);
});
test('private pack requires exact updated draw length; older 12-wedge saves reject',()=>{
 const engine=createFortuneWheel({fast:true});assert.throws(()=>engine.start(p,{rounds:5,bonus:false},{id:'test',label:'Test',main:DEMO.slice(0,5)}),/Invalid private puzzle draw/);assert.equal(engine.active(),false);
 engine.start(p,{rounds:3,bonus:false});const d=engine.checkpoint();d.wheel=d.wheel.slice(0,12);const e2=createFortuneWheel({fast:true});assert.throws(()=>e2.restore(d),/Invalid Fortune Wheel save/);
});
test('phone controls use explicit shield and dash actions, no spin on waiting players',()=>{
 const {engine,state}=setup('dash');let v=engine.view(p[0],true),html=UI.controls(v);assert.match(html,/points per letter/);assert.match(html,/data-fw-act="fwLetter"/);assert.doesNotMatch(html,/fwSpin/);assert.equal(UI.wheelVisible(v.wheelGame,v,false),false);
 const x=setup('classic');x.state().players[0].shield=1;x.land(1);v=x.engine.view(p[0],true);html=UI.controls(v);assert.match(html,/Use your Bankrupt Shield/);assert.match(html,/Accept bankruptcy/);
 const wait=x.engine.view(p[1],true);assert.doesNotMatch(UI.controls(wait),/data-fw-act/);
});

test('Quick Fire TV displays submitted guesses as text, including outcome',()=>{const {engine,state}=setup('quick','CAT');state().quickAnswers=[{name:'A',text:'<wrong>',correct:false},{name:'B',text:'CAT',correct:true}];const html=UI.tv(engine.view(tv,true));assert.match(html,/fw-quick-submissions/);assert.match(html,/&lt;wrong&gt;/);assert.match(html,/class="correct"/);});
test('Fortune Glory metrics and headline formatting; only Glory-eligible records count',()=>{const {addFortune,fortuneHeadlines,eligible}=require('../glory');const row={name:'Player'},p={id:'p',stats:{fortunePoints:700,solved:2,spins:5,hits:6,bestHit:400}},r={gameId:'fortunewheel',contentMode:'full',gloryEligible:false,awards:[{recipientIds:['p']}]};addFortune(row,r,p);assert.equal(row.fortune.solved,2);assert.equal(row.fortune.awards,1);assert.ok(fortuneHeadlines({players:[row]}).some(x=>x.includes('puzzles solved: 2')));assert.equal(eligible(r),false);assert.equal(eligible({...r,gloryEligible:true}),true);});

test('all round identities and Finale have an original shipped WebP, clear names and safe fallback',()=>{
 const fs=require('node:fs'),path=require('node:path'),{ROUND_TYPES}=require('../games/fortune-wheel/fortune-wheel-lan');
 assert.deepEqual(Object.keys(UI.roundThemes).sort(),[...ROUND_TYPES.map(r=>r.id),'finale'].sort());
 for(const [id,theme] of Object.entries(UI.roundThemes)){
  const m={phase:id==='finale'?'bonus':'choose',wheelGame:{roundType:id}};
  assert.equal(UI.roundBrand(m).id,id);assert.match(UI.roundBrandAttrs(m),new RegExp('data-fw-theme="'+id+'"'));
  assert.ok(UI.roundLogo(m).includes('/assets/wheel/rounds/'+id+'.webp'));assert.match(UI.roundLogo(m),/onerror=/);
  const bytes=fs.readFileSync(path.join(__dirname,'../assets/wheel/rounds',id+'.webp'));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');assert.ok(bytes.length<150000);
  assert.match(theme.accent,/^#[0-9a-f]{6}$/i);
 }
 const opening={phase:'intro',wheelGame:{roundType:'quick',introStage:'opening'}};
 assert.equal(UI.roundBrand(opening),null);assert.equal(UI.roundLogo(opening),'');
 assert.equal(UI.roundBrand({phase:'intro',wheelGame:{roundType:'dash',introStage:'finale'}}).id,'finale');
 assert.equal(UI.roundBrand({phase:'intro',wheelGame:{roundType:'mystery',introStage:'categorySpin'}}).id,'mystery');
 const {engine}=setup('classic');assert.match(UI.tv(engine.view(tv,true)),/assets\/wheel\/rounds\/classic\.webp/);
});

test('alphabet wheel gives every remaining letter equal odds, removes hits and misses, and permits solve or pass',()=>{
 const {state,cmd,land,engine,setR,tick}=setup('bank','CAT');assert.equal(state().wheel.join(''),'ABCDEFGHIJKLMNOPQRSTUVWXYZ');assert.ok(G.sectors(state().wheel).every(s=>Math.abs(s.width-360/26)<1e-8));
 land(0);assert.equal(state().phase,'bankSolve');assert.equal(state().alphabetLetter,'A');assert.equal(state().players[0].roundCash,500);assert.match(UI.controls(engine.view(p[0],true)),/fwBankPass/);cmd('fwBankPass');assert.equal(state().turn,1);
 assert.equal(state().wheel.join(''),'BCDEFGHIJKLMNOPQRSTUVWXYZ');assert.ok(G.sectors(state().wheel).every(s=>Math.abs(s.width-360/25)<1e-8));
 const z=G.sectors(state().wheel).find(s=>s.value==='Z');setR(z.centre/360);cmd('fwSpin',undefined,p[1]);tick();assert.equal(state().phase,'bankSolve');assert.equal(state().alphabetLetter,'Z');assert.equal(state().players[1].roundCash,0);assert.equal(state().wheel.join(''),'BCDEFGHIJKLMNOPQRSTUVWXY');assert.ok(G.sectors(state().wheel).every(s=>s.width===15));assert.match(UI.controls(engine.view(p[1],true)),/fwBankPass/);
 const checkpoint=engine.checkpoint();engine.restore(checkpoint);assert.equal(state().wheel.length,24);assert.ok(!state().wheel.includes('Z'));cmd('fwSolve','CAT',p[1]);assert.equal(state().phase,'roundEnd');
});
test('blind category is hidden until the category wedge lands',()=>{
 const {engine,state,land}=setup('blind','CAT');assert.equal(engine.view(tv,true).wheelGame.category,'Category hidden');assert.equal(state().wheel[8],'CATEGORY');land(8);assert.equal(engine.view(tv,true).wheelGame.category,"It's a saying");assert.equal(state().turn,0);assert.notEqual(state().wheel[8],'CATEGORY');
});
test('Double Up immediately doubles the wedge for the round without a held card or repeated multiplication',()=>{
 const x=setup('classic','CAT');x.state().tags={2:'DOUBLE UP'};x.land(2);assert.equal(x.state().wheel[2],1000);assert.equal(x.state().spin.value,1000);assert.equal(x.state().tags[2],undefined);assert.equal(x.state().doubledWedges[2],true);x.cmd('fwLetter','C');assert.equal(x.state().players[0].roundCash,1000);assert.throws(()=>x.cmd('fwDoubleSpin'),/unavailable/);x.land(2);assert.equal(x.state().spin.value,1000);x.cmd('fwLetter','T');assert.equal(x.state().players[0].roundCash,2000);
});
test('intro TV never mounts gameplay timer',()=>{
 const e=createFortuneWheel({fast:true});e.start(p,{rounds:3,voice:false});assert.equal(e.view(tv,true).phase,'intro');assert.doesNotMatch(UI.tv(e.view(tv,true)),/fwr-timer|data-clock/);
});

test('classic prize cards are placed on distinct numbered wedges; Mystery Box lands directly into bank',()=>{
 let now=1,r=.4;const engine=createFortuneWheel({fast:true,now:()=>now,rng:()=>r});engine.start(p,{rounds:3,voice:false});const s=engine.testState();for(let i=0;i<20&&s.phase==='intro';i++){now+=100;engine.tick()}s.phase='roundEnd';s.deadline=now;s.actionAt=now;now+=100;engine.tick();assert.equal(s.round,1);assert.equal(s.prizePlacements.length,3);assert.equal(new Set(s.prizePlacements.map(x=>x.index)).size,3);const box=s.prizePlacements.find(x=>x.tag==='BOX');assert.equal(s.tags[box.index],'BOX');const actor=p[s.turn];r=G.sectors(s.wheel)[box.index].centre/360;const v=engine.view(actor,true);engine.command(actor,{matchId:v.id,phase:v.phase,serial:v.serial,type:'fwSpin'});now+=100;engine.tick();assert.equal(s.phase,'letter');assert.equal(s.players[s.turn].cash,0);assert.ok([50,100,150,200,250,300,500].includes(s.players[s.turn].prizePence/100));assert.equal(s.tags[box.index],undefined);assert.match(s.rewardNotice,/banked cash/);assert.equal(s.boxClaimed,true);
});
test('Mystery Box 5% reward claims only on landing, and never silently grants practice rewards',()=>{
 let receipts=0;const x=setup('classic','CAT',{grantTreasureBox:()=>{receipts++;return true}});x.state().tags={2:'BOX'};x.setR(G.sectors(x.state().wheel)[2].centre/360);x.cmd('fwSpin');x.setR(.049);x.tick();assert.equal(receipts,1);assert.equal(x.state().players[0].boxes,1);assert.match(x.state().rewardNotice,/won a Bloobie Mystery Box/);
 const y=setup('classic','CAT',{grantTreasureBox:()=>{receipts++;return true}});y.state().settings.contentMode='demo';y.state().tags={2:'BOX'};y.setR(G.sectors(y.state().wheel)[2].centre/360);y.cmd('fwSpin');y.setR(.049);y.tick();assert.equal(receipts,1);assert.match(y.state().rewardNotice,/Test play/);
});
test('prize introduction stages place visible cards with no gameplay clock',()=>{
 let now=1;const engine=createFortuneWheel({fast:true,now:()=>now,rng:()=>.4});engine.start(p,{rounds:3,voice:false,testPresentation:true});
 for(let i=0;i<30;i++){now+=100;engine.tick();const v=engine.view(p[0],true);if(v.wheelGame.canOffer)engine.command(p[0],{matchId:v.id,phase:v.phase,serial:v.serial,type:'fwHowTo',value:false});if(engine.testState().phase==='quick')break;}
 const s=engine.testState();s.phase='roundEnd';s.deadline=now;s.actionAt=now;let shown=[];for(let i=0;i<30;i++){now+=100;engine.tick();const v=engine.view(tv,true);if(v.wheelGame.introStage==='prize'){shown.push(v.wheelGame.prizeTag);const html=UI.tv(v);assert.match(html,/fwr-prize-card/);assert.doesNotMatch(html,/fwr-timer/);assert.equal(v.wheelGame.tags[v.wheelGame.prizeIndex],v.wheelGame.prizeTag)}if(v.phase==='choose')break;}assert.deepEqual(shown,['BOX','DOUBLE UP','BANKRUPT SHIELD']);
});
test('cash prize is independent of puzzle score and bankruptcy, and awarded at most once',()=>{
 const x=setup('classic','CAT');x.state().tags={2:'BOX'};x.setR(G.sectors(x.state().wheel)[2].centre/360);x.cmd('fwSpin');x.setR(.7);x.tick();const p0=x.state().players[0];const reward=p0.prizePence;assert.ok(reward>=5000);assert.equal(p0.cash,0);x.cmd('fwLetter','C');x.land(1);assert.equal(p0.roundCash,0);assert.equal(p0.prizePence,reward);assert.equal(x.state().boxClaimed,true);const checkpoint=x.engine.checkpoint();assert.equal(checkpoint.boxClaimed,true);x.engine.restore(checkpoint);assert.equal(x.state().players[0].prizePence,reward);
});
test('ten points per pound and prize cash split across a team, without changing the points leaderboard',()=>{
 const {pointsToPence}=require('../games/fortune-wheel/fortune-wheel-lan');assert.equal(pointsToPence(5400),54000);
 let now=1;const engine=createFortuneWheel({fast:true,now:()=>now,rng:()=>.4});engine.start(p,{rounds:3,mode:'teams',voice:false});const s=engine.testState();s.players[0].cash=5400;s.players[0].prizePence=15000;s.players[1].cash=5500;let v=engine.view(p[0],true);engine.command(p[0],{matchId:v.id,type:'finishEarly'});const r=engine.view(tv,true).ceremonyResult;assert.equal(r.teamWinner,1);assert.equal(r.players.filter(p=>p.team===0).reduce((n,p)=>n+p.stats.winningsPence-p.stats.awardBonusPence,0),69000);assert.ok(r.players.filter(p=>p.team===0).every(p=>p.stats.prizePence===7500&&p.stats.pointCashPence===27000));
});
test('Double Up placement can reach every eligible numeric wedge including jackpot, never a hazard or occupied space',()=>{
 for(const roundType of ['classic','mystery','stakes']){
  const seen=new Set(),eligible=new Set();
  for(let seed=1;seed<=400;seed++){
   let now=1,r=seed;const rng=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
   const engine=createFortuneWheel({fast:true,now:()=>now,rng});
   engine.start(p,{rounds:3,voice:false,testPlan:['quick',roundType]});
   const s=engine.testState();for(let j=0;j<20&&s.phase==='intro';j++){now+=100;engine.tick()}
   s.phase='roundEnd';s.deadline=now;s.actionAt=now;now+=100;engine.tick();
   const entries=Object.entries(s.tags).filter(([,tag])=>tag==='DOUBLE UP');
   assert.equal(entries.length,1);const i=Number(entries[0][0]);assert.equal(typeof s.wheel[i],'number');
   assert.equal(s.tags[i],'DOUBLE UP');seen.add(i);
   s.wheel.forEach((v,i)=>{if(typeof v==='number')eligible.add(i)});
   assert.equal(new Set(s.prizePlacements.map(x=>x.index)).size,s.prizePlacements.length);
  }
  assert.deepEqual([...seen].sort((a,b)=>a-b),[...eligible].sort((a,b)=>a-b),roundType);
  assert.ok(seen.has(0));
 }
});
test('hosted opening presents actual round lineup and finale in order, then a branded sunbeam round splash',()=>{
 let now=1;const engine=createFortuneWheel({fast:true,now:()=>now,rng:()=>.3});engine.start(p,{rounds:5,voice:false,bonus:true,testPresentation:true});const s=engine.testState(),ids=[...s.plan.filter((x,i)=>i===0||s.plan[i-1]!==x),'finale'],starts=s.plan.flatMap((x,i)=>i===0||s.plan[i-1]!==x?[i]:[]).concat(s.plan.length),seen=[];
 for(let i=0;i<50;i++){
  now+=100;engine.tick();const v=engine.view(p[0],true);if(v.wheelGame.canOffer)engine.command(p[0],{matchId:v.id,phase:v.phase,serial:v.serial,type:'fwHowTo',value:false});
  const w=engine.view(tv,true);if(w.phase==='intro'&&w.wheelGame.introStage==='lineup'){
   const html=UI.tv(w);assert.match(html,/fw-splash-rays/);assert.match(html,/TONIGHT’S ROUNDS/);assert.doesNotMatch(html,/data-clock|fwr-timer/);
   assert.deepEqual([...html.matchAll(/src="\/assets\/wheel\/rounds\/(\w+)\.webp"/g)].map(x=>x[1]),ids);
   if(w.wheelGame.previewIndex>=0){seen.push(w.wheelGame.previewIndex);assert.match(html,new RegExp('data-fw-lineup-index="'+w.wheelGame.previewIndex+'" aria-current="step"'));assert.ok(w.cues.at(-1)?.speaker);}
   assert.ok(s.puzzles.every(q=>!JSON.stringify(w).includes(q[1])));
   if(w.wheelGame.previewIndex===3){const d=engine.checkpoint();engine.restore(d);assert.equal(engine.view(tv,true).wheelGame.previewIndex,3);}
  }
  if(w.phase==='intro'&&w.wheelGame.introStage==='round'){const html=UI.tv(w);assert.match(html,/fw-splash-rays/);assert.match(html,/ROUND 1 OF 7/);assert.match(html,/quick\.webp/);assert.doesNotMatch(html,/fwr-timer/);break;}
 }
 assert.deepEqual(seen,starts);
 const finale={phase:'intro',caption:'Finale time!',wheelGame:{introStage:'finale',roundType:'dash',round:7,rounds:7}};assert.match(UI.tv(finale),/THE GRAND FINALE/);assert.match(UI.tv(finale),/finale\.webp/);
});
test('prize placement uses its own host and copy regions, not the generic intro stack',()=>{
 const m={phase:'intro',caption:'Win a cash prize or Mystery Box!',wheelGame:{roundType:'classic',introStage:'prize',prizeIndex:2,prizeTag:'BOX',wheel:[...G.values],tags:{2:'BOX'}}};const html=UI.tv(m,{intro:'GENERIC INTRO',presenter:name=>'<img alt="'+name+'">'});
 assert.match(html,/fwr-prize-panel/);assert.match(html,/fwr-prize-hosts/);assert.match(html,/fwr-prize-copy/);assert.match(html,/Mystery Box · 500 points/);assert.match(html,/fwr-prize-dock/);assert.doesNotMatch(html,/GENERIC INTRO|fwr-timer/);
});test('release simulation completes, reconciles cash and survives a mid-match restore in every count and mode',()=>{const {execFileSync}=require('node:child_process'),path=require('node:path');const out=JSON.parse(execFileSync(process.execPath,[path.join(__dirname,'../dev-tools/fortune-wheel-release-audit.cjs'),'2','--json'],{encoding:'utf8'}));assert.deepEqual(out.failures,[]);assert.equal(out.total,52);assert.ok(out.rows.every(r=>r.matches===2&&r.restored===2&&r.minutes>5));});
test('TV How to Play uses the shared layout: offer badges, four slides with four points and dots',()=>{const UI=require('../games/fortune-wheel/fortune-wheel-ui');let now=1;const e=createFortuneWheel({fast:true,now:()=>now,rng:()=>.4});e.start([{id:'a',name:'A',online:true,contestant:true},{id:'b',name:'B',online:true,contestant:true}],{rounds:3,voice:false,testPresentation:true});const s=e.testState();s.phase='intro';s.introStage='offer';let html=UI.tv(e.view({id:'tv',role:'tv'},true),{});assert.match(html,/class="fwr-howto pav-howto" data-kind="offer"/);assert.match(html,/✓ Yes.*✕ No/);for(let n=1;n<=4;n++){s.introStage='guide';s.introGuide=n;html=UI.tv(e.view({id:'tv',role:'tv'},true),{});assert.match(html,new RegExp('HOW TO PLAY · '+n+' / 4'));assert.equal((html.match(/<li>/g)||[]).length,4);assert.equal((html.match(/<span class="active">/g)||[]).length,1);assert.doesNotMatch(html,/fwr-timer/);}});
test('payout floor matches Survey: £50 per extra human, £300 minimum, winners £50 clear, nothing for bots, draws or early finishes',()=>{const {fortunePayouts}=require('../games/fortune-wheel/fortune-wheel-lan');
 for(let n=2;n<=8;n++)for(const pts of [[0,0],[5200,900],[300,40000],[2500,2500]])for(const bot of [false,true])for(const early of [false,true])for(const teams of [false,true]){
  const rows=Array.from({length:n},(_,i)=>{const side=teams?'t'+(i%2):'p'+i,cash=(teams?pts[i%2]:pts[i%2]*(i<2?1:.5))*10;return {id:'p'+i,bot:bot&&i===n-1,side,stats:{pointCashPence:cash,prizePence:i===1?5000:0,awardBonusPence:i===0?2500:0}}});
  const best=Math.max(...rows.map(r=>r.stats.pointCashPence)),top=[...new Set(rows.filter(r=>r.stats.pointCashPence===best).map(r=>r.side))],winner=top.length===1?top[0]:null,sides=rows.map(r=>r.side);
  const out=fortunePayouts(rows.map(r=>({...r,stats:{...r.stats}})),winner,early),humans=n-Number(bot),base=st=>st.pointCashPence+st.playerCountBonusPence+st.participationPence;
  out.forEach((r,i)=>{const st=r.stats;assert.equal(r.side,undefined);assert.equal(st.winningsPence,base(st)+st.winnerBonusPence+st.prizePence+st.awardBonusPence);
   if(early||r.bot){assert.equal(st.playerCountBonusPence+st.participationPence+st.winnerBonusPence,0);return;}
   assert.equal(st.playerCountBonusPence,Math.max(0,humans-2)*5000);assert.ok(base(st)>=30000);
   if(winner&&sides[i]===winner){const lose=Math.max(30000,...out.filter((x,j)=>!x.bot&&sides[j]!==winner).map(x=>base(x.stats)));assert.ok(base(st)+st.winnerBonusPence>=lose+5000);}else assert.equal(st.winnerBonusPence,0);});}});
test('host early finish keeps only earned cash in the ceremony result',()=>{let now=1;const e=createFortuneWheel({fast:true,now:()=>now,rng:()=>.4});e.start(p,{rounds:3,voice:false,bonus:false,testPlan:['classic']});const s=e.testState();s.players[0].cash=900;e.command({id:'p1',role:'host'},{type:'finishEarly',matchId:s.id});const r=e.view(tv,true).ceremonyResult;for(const x of r.players)assert.equal(x.stats.participationPence+x.stats.playerCountBonusPence+x.stats.winnerBonusPence,0);assert.equal(r.players[0].stats.pointCashPence,9000);});
test('playtest 20 Dec: consonant pick after a spin has 12 seconds, long explanations are not cut short, splash kicker is not a header',()=>{let now=1000;const e=createFortuneWheel({fast:false,now:()=>now,rng:()=>.4,chooseVoice:t=>({bank:true,text:t,duration:16000})});e.start(p,{rounds:3,turnSeconds:30,voice:true,bonus:false});const s=e.testState();
 s.phase='choose';s.introStage='';s.turn=0;s.actionAt=0;s.deadline=now+30000;s.serial++;s.spin=null;
 const idx=s.wheel.findIndex(v=>v===500);s.spin={index:idx,value:500,offset:0,startedAt:now,durationMs:1};s.phase='spin';s.deadline=now;now+=10;e.tick();
 assert.equal(s.phase,'letter');assert.ok(s.deadline-s.actionAt<=12000+1,'letter window '+(s.deadline-s.actionAt));assert.ok(s.actionAt-now>=16000,'16 s clip must hold the next action');
 const ui=UI.roundSplash({wheelGame:{...e.view(tv,true).wheelGame,introStage:'round'},cues:[],caption:''});assert.match(ui,/<div class="fw-splash-kicker">/);assert.doesNotMatch(ui,/<header class="fw-splash-kicker"/);});
