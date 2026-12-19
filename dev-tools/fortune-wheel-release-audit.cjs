#!/usr/bin/env node
'use strict';
// Fortune Wheel release simulation (docs/FORTUNE-WHEEL-RELEASE-AUDIT.md).
// Runs the real engine on a virtual clock with seeded randomness. Every contestant uses the engine's own
// decision logic, but each decision waits a seeded human-like delay instead of the bot's fixed 1 second.
// Narration is modelled as prepared clips of 300ms per word + 350ms (the Survey audit convention).
// Demo puzzles only: no private pack, no family records, no Glory, no voice generation.
// Usage: node dev-tools/fortune-wheel-release-audit.cjs [matchesPerCell=100] [--json]
const {createFortuneWheel}=require('../games/fortune-wheel/fortune-wheel-lan');

const perCell=Math.max(1,Number(process.argv[2])||100),json=process.argv.includes('--json');
function mulberry(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const words=t=>String(t||'').trim().split(/\s+/).filter(Boolean).length;
const clip=text=>({bank:true,text,duration:words(text)*300+350});
// Seconds a person takes before acting in each phase (min, max). Bots in the engine use 1 second.
const DELAY={choose:[2.5,8],letter:[2,6],bonusPick:[8,18],bonus:[5,14],quickSolve:[4,10],rescue:[2,5],gamble:[2,6],dashLetter:[2,6],dashSolve:[4,10],bankSolve:[3,9],quick:[1.5,6]};
const pct=(list,p)=>{if(!list.length)return 0;const a=list.slice().sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.floor(p*(a.length-1)+.5))]};
const mean=list=>list.length?list.reduce((a,b)=>a+b,0)/list.length:0;

function runMatch({players,mode,rounds,seed,checkpointAt}){
 const rng=mulberry(seed),delayRng=mulberry(seed^0x9e3779b9);let now=1_000_000;
 const opts={now:()=>now,rng,chooseVoice:text=>clip(text),chooseJoint:pair=>clip(pair.map(x=>x.text).join(' '))};
 let engine=createFortuneWheel(opts);
 const roster=Array.from({length:players},(_,i)=>({id:'p'+i,name:'Player '+(i+1),avatar:'pink',online:true,contestant:true,bot:true}));
 engine.start(roster,{mode,rounds,turnSeconds:30,voice:true,music:false,sound:false,bonus:true,categorySpin:true});
 let unsolvedBy={},howTo=null,lastSerial=-1,firstTurnAt=null,phases={},restored=false,unsolved=0,lastPhase='',changes=0,timeouts=0;
 const startAt=now;
 const humanise=()=>{const s=engine.testState();if(!s||s.serial===lastSerial)return;lastSerial=s.serial;changes++;
  const repeatQuick=s.phase==='quick'&&lastPhase==='quick';
  if(s.phase!==lastPhase){phases[s.phase]=(phases[s.phase]||0)+1;if(s.phase==='roundEnd'&&!/solved/.test(s.caption)){unsolved++;unsolvedBy[s.plan[s.round]]=(unsolvedBy[s.plan[s.round]]||0)+1;}lastPhase=s.phase;}
  if(firstTurnAt===null&&s.phase!=='intro')firstTurnAt=now;
  const d=DELAY[s.phase];if(d&&!repeatQuick)s.botAt=Math.max(s.actionAt||now,now)+Math.round((d[0]+delayRng()*(d[1]-d[0]))*1000);
  if(!restored&&changes===checkpointAt&&s.phase!=='done'){const saved=JSON.parse(JSON.stringify(engine.checkpoint()));engine=createFortuneWheel(opts);engine.restore(saved);restored=true;lastSerial=-1;humanise();}};
 let guard=0;
 for(;;){const s=engine.testState();humanise();
  if(s.phase==='done'&&!s.awardQueue?.length&&!s.awardClosing)break;
  // The host answers the How to Play offer on their phone (yes a quarter of the time).
  if(s.phase==='intro'&&s.introStage==='offer'&&!s.paused&&now>=(s.actionAt||0)+4000){howTo=delayRng()<.25;engine.command({id:'p0',role:'host'},{type:'fwHowTo',matchId:s.id,serial:s.serial,phase:'intro',value:howTo});continue;}
  if(s.deadline&&now>=s.deadline&&!['intro','spin','roundEnd','bonusEnd','quick'].includes(s.phase))timeouts++;
  now+=100;engine.tick();if(++guard>4_000_000)throw Error('Match did not finish (phase '+s.phase+')');}
 const s=engine.testState();
 // Contestants were driven by the engine's bot logic; they stand in for people, so pay them as humans.
 for(const p of s.players){p.bot=false;for(const m of p.members||[])m.bot=false;}
 const view=engine.view({id:'p0',role:'player'},true),result=view.ceremonyResult;
 if(!result)throw Error('No ceremony result');
 // Reconciliation: personal totals, team splits, winners and awards.
 for(const p of result.players){const st=p.stats;if(st.winningsPence!==st.pointCashPence+st.playerCountBonusPence+st.participationPence+st.winnerBonusPence+st.prizePence+st.awardBonusPence)throw Error('Cash does not add up for '+p.id);
  const base=st.pointCashPence+st.playerCountBonusPence+st.participationPence;if(base<30000)throw Error('Below the £300 floor: '+p.id);}
 const humans=result.players,wins=humans.filter(p=>result.winnerIds.includes(p.id)),sides=new Set(s.players.filter(p=>p.cash===Math.max(...s.players.map(x=>x.cash))).map(p=>p.id));
 if(sides.size===1){const b=p=>p.stats.pointCashPence+p.stats.playerCountBonusPence+p.stats.participationPence;const lose=Math.max(30000,...humans.filter(p=>!result.winnerIds.includes(p.id)).map(b));for(const p of wins)if(b(p)+p.stats.winnerBonusPence<lose+5000)throw Error('Winner margin below £50');}
 for(const side of s.players){const ids=(side.members||[side]).map(m=>m.id),rows=result.players.filter(p=>ids.includes(p.id));
  const bank=rows.reduce((n,p)=>n+p.stats.pointCashPence,0),prize=rows.reduce((n,p)=>n+p.stats.prizePence,0);
  if(bank!==Math.floor(side.cash*100/10))throw Error('Point split wrong for '+side.id);if(prize!==side.prizePence)throw Error('Prize split wrong for '+side.id);}
 const max=Math.max(...s.players.map(p=>p.cash)),winnerSides=s.players.filter(p=>p.cash===max);
 const expectWinners=winnerSides.flatMap(p=>(p.members||[p]).map(m=>m.id)).sort().join();if(result.winnerIds.slice().sort().join()!==expectWinners)throw Error('Winner mismatch');
 if(result.awards.length>3||result.awards.length!==s.awards.length)throw Error('Award count');
 if(!phases.bonusPick)throw Error('Fortune Finale not played');
 const minutes=(now-startAt)/60000,activeMinutes=(now-firstTurnAt)/60000;
 return {unsolvedBy,howTo,minutes,activeMinutes,unsolved,timeouts,tie:winnerSides.length>1,box:s.boxClaimed,restored,
  players:result.players.map(p=>({won:result.winnerIds.includes(p.id),pence:p.stats.winningsPence,points:p.stats.pointCashPence,prize:p.stats.prizePence,awards:p.stats.awardBonusPence,floor:p.stats.playerCountBonusPence+p.stats.participationPence+p.stats.winnerBonusPence})),plan:s.plan.slice(),bonusWon:s.players.some(p=>p.bonusWon)};
}

const cells=[];for(const rounds of [3,5])for(const mode of ['individual','teams'])for(let n=mode==='teams'?3:2;n<=8;n++)cells.push({players:n,mode,rounds});
const rows=[],failures=[];let seed=20261218,total=0;const planSeen={},unsolvedSeen={};
for(const cell of cells){const out=[];for(let i=0;i<perCell;i++){seed++;try{const r=runMatch({...cell,seed,checkpointAt:20+(seed%60)});out.push(r);r.plan.forEach(x=>planSeen[x]=(planSeen[x]||0)+1);for(const [k,v] of Object.entries(r.unsolvedBy))unsolvedSeen[k]=(unsolvedSeen[k]||0)+v;}catch(e){failures.push({...cell,seed,error:e.message});}}total+=out.length;
 const perPlayer=out.flatMap(r=>r.players.map(p=>({...p,perMin:p.pence/100/r.activeMinutes})));
 rows.push({...cell,matches:out.length,minutes:mean(out.map(r=>r.minutes)),active:mean(out.map(r=>r.activeMinutes)),activeP90:pct(out.map(r=>r.activeMinutes),.9),
  playerMean:mean(perPlayer.map(p=>p.pence/100)),perMinMedian:pct(perPlayer.map(p=>p.perMin),.5),perMin10:pct(perPlayer.map(p=>p.perMin),.1),perMin90:pct(perPlayer.map(p=>p.perMin),.9),
  winner:mean(perPlayer.filter(p=>p.won).map(p=>p.pence/100)),other:mean(perPlayer.filter(p=>!p.won).map(p=>p.pence/100)),prizeShare:mean(perPlayer.map(p=>p.prize))/Math.max(1,mean(perPlayer.map(p=>p.pence))),
  unsolved:out.reduce((n,r)=>n+r.unsolved,0),ties:out.filter(r=>r.tie).length,boxes:out.filter(r=>r.box).length,restored:out.filter(r=>r.restored).length,bonusWins:out.filter(r=>r.bonusWon).length});}
const f=(x,d=1)=>Number(x).toFixed(d);
if(json)console.log(JSON.stringify({perCell,total,failures,rows,planSeen,unsolvedSeen},null,1));
else{console.log('| Players | Mode | Length | Matches | Minutes | Active min (90th) | £/player | £/player/min median | 10th–90th | Winner £ | Other £ | Prize cash share | Unsolved puzzles | Ties | Finale wins | Restored mid-match |');
 console.log('|---:|---|---|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|');
 for(const r of rows)console.log(`| ${r.players} | ${r.mode} | ${r.rounds===3?'short':'long'} | ${r.matches} | ${f(r.minutes)} | ${f(r.active)} (${f(r.activeP90)}) | ${f(r.playerMean,0)} | ${f(r.perMinMedian)} | ${f(r.perMin10)}–${f(r.perMin90)} | ${f(r.winner,0)} | ${f(r.other,0)} | ${f(r.prizeShare*100,0)}% | ${r.unsolved} | ${r.ties} | ${r.bonusWins} | ${r.restored} |`);
 console.log('\nCompleted '+total+' / '+cells.length*perCell+' matches. Round types seen: '+JSON.stringify(planSeen)+'. Unsolved by round: '+JSON.stringify(unsolvedSeen));
 if(failures.length){console.log('FAILURES '+failures.length);for(const x of failures.slice(0,20))console.log(JSON.stringify(x));}}
process.exitCode=failures.length?1:0;
