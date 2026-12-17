'use strict';
// Instrumented virtual clock: unmodified LAN engine and inline rules; no real devices.
// Run from repository root: node dev-tools/survey-release-audit.cjs [matches per cell]
// Requires a private pack file locally; never prints questions, IDs, answers or names.
const assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const {loadSurveyPacks,createSurveyDeck}=require(path.join(root,'games/survey/survey-content'));
const {createEngine}=require(path.join(root,'games/survey/survey-engine'));
const packs=loadSurveyPacks(path.join(root,'survey-private-packs.json'));
assert.ok(packs,'Private Survey pack required');
let clock=0,seed=1,seq=0,queue=new Map(),inner,results=[];
const RealDate=Date, realCreate=vm.createContext, realRun=vm.runInContext;
class VirtualDate extends RealDate {constructor(...args){super(...(args.length?args:[clock]));}static now(){return clock;}}
const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const math=Object.create(Math);math.random=rng;
global.Date=VirtualDate;global.setTimeout=(fn,ms)=>{const h={id:++seq,unref(){return this;}};queue.set(h.id,{h,fn,at:clock+Math.max(0,Number(ms)||0)});return h;};global.clearTimeout=h=>queue.delete(h?.id);
vm.createContext=(ctx,...rest)=>realCreate({...ctx,Date:VirtualDate,Math:math},...rest);
vm.runInContext=(code,ctx,opts)=>{const out=realRun(code,ctx,opts);if(opts?.filename==='survey-lan-bridge.js')inner=out;return out;};
Math.random=rng;
function step(until=Infinity){let best;for(const v of queue.values())if(!best||v.at<best.at)best=v;if(!best||best.at>until)return false;queue.delete(best.h.id);clock=best.at;best.fn();return true;}
function advance(ms){const target=clock+ms;let limit=0;while(step(target)){assert.ok(++limit<20000,'Timer storm');}clock=target;}
const chooseVoice=(text,{slot=1}={})=>({bank:true,text,slot,speaker:slot===2?'Janine':'Jerry',duration:Math.max(750,Math.min(12000,text.trim().split(/\s+/).length*300+350))});
const engine=createEngine({fast:false,autoStart:false,voiceAssignment:()=>({explicit:true,secondary:'test-janine'}),chooseVoice,onResult:r=>results.push(r)});
const deck=createSurveyDeck(packs);
const delay=(min,max)=>Math.floor(min+rng()*(max-min));
const count=Number(process.argv[2]||100);
const quantile=(arr,p)=>{const a=arr.slice().sort((a,b)=>a-b);return a[Math.floor((a.length-1)*p)];};
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
function run(n,length,finale,runSeed,extra={}) {
 seed=runSeed>>>0;clock=1e6;queue.clear();results=[];engine.stop();
 const members=Array.from({length:n+(extra.humanPresenter?1:0)},(_,i)=>({id:'p'+i,name:'Player '+i,avatar:'colour:'+['blue','red','green','purple','yellow','teal','navy','pink','orange'][i],role:i===0?'host':'player',contestant:true,online:true,bot:extra.mixed&&i===n-1}));
 const admin=members[0],opts={length,finale,pacing:true,voice:true,music:false,sound:false,autoAdvance:true,turnSeconds:extra.turnSeconds||30,...extra.config};
 if(extra.humanPresenter){opts.host='human';opts.presenterId=admin.id;opts.approval='review';}
 if(extra.manual){opts.teams='manual';opts.teamById=Object.fromEntries(members.map((m,i)=>[m.id,i===1?0:1]));}
 const cards=deck.prepare('mixed',length==='quick'?3:length==='standard'?5:7,finale);cards.commit();
 engine.start(members,opts,cards);const id=engine.view({id:'tv',role:'tv'},true).id;
 const state=()=>inner.testState();let checkedAuthority=false;
 const act=(who,type,value)=>{const g=state();engine.command(who,{matchId:id,serial:g.serial,phase:g.phase,round:g.r,finaleIndex:g.finale?.index??-1,type,value});};
 const player=i=>members.find(m=>m.id===state().roster[i].id);
 const guess=(q,opened=[],prob=.72)=>{let available=q.a.map((a,i)=>({a,i})).filter(x=>!opened.includes(x.i));if(available.length&&rng()<prob){let k=Math.min(available.length-1,Math.floor((rng()**1.8)*available.length));return available[k].a[0];}return opened.length&&rng()<.2?q.a[opened[0]][0]:'Unlisted test response';};
 const phases={},stats={turns:0,steals:0,duplicate:0,timeout:0,bonus:0};let start=null,guard=0,lastKey='';
 const change=(ms)=>advance(ms);
 while(!state().done||!state().awardsComplete){
  const g=state(),p=g.phase,k=p+':'+g.serial+':'+g.finale?.index;if(k!==lastKey){phases[p]=(phases[p]||0)+1;lastKey=k;}
  assert.ok(++guard<100000,'Simulation did not complete: '+p);
  if(p==='intro'){act(admin,'beginShow');continue;}if(p==='teamPick'){for(let i=0;i<g.roster.length;i++)if(state().phase==='teamPick'&&!g.roster[i].bot)act(player(i),'openingTeam',i%2);continue;}if(p==='colourPick'){for(let t=0;t<2;t++)if(state().phase==='colourPick'&&!g.roster[g.captains[t]].bot){act(player(g.captains[t]),'captainColour',t?'teal':'pink');act(player(g.captains[t]),'confirmCaptainColour');}continue;}
  if(p==='presentation'||p==='finish'||p==='finaleReveal'||p==='loading'){if(g.presentation?.scene==='bonusReady'){stats.bonus++;const winner=g.hiddenPrize.claimedBy;if(g.roster[winner].bot){change(750);}else{change(1400);if(state().presentation?.scene==='bonusReady')act(player(winner),'bonusSpin');}}else assert.ok(step(),'No timer in '+p);continue;}
  if(p==='buzz'){if(start===null)start=clock;if(extra.authority&&!checkedAuthority){checkedAuthority=true;const before=state(),packet={matchId:id,serial:before.serial,phase:before.phase,round:before.r,finaleIndex:-1,type:'buzz'};assert.throws(()=>engine.command({role:'tv',id:'tv'},packet),/display only/);assert.throws(()=>engine.command(player(before.nominees[0]),{...packet,serial:before.serial-1}),/moved on/);act(admin,'pause');assert.throws(()=>act(player(before.nominees[0]),'buzz'),/paused/i);const left=state().deadline-clock;advance(5000);act(admin,'pause');assert.equal(state().deadline-clock,left);start+=5000;const cp=engine.checkpoint();assert.ok(cp,'Buzz checkpoint available');const scores=state().scores.slice();engine.stop();engine.restore(cp);assert.deepEqual(Array.from(state().scores),Array.from(scores));assert.equal(engine.view(player(state().nominees[0]),true).id,id);continue;}const eligible=g.openBuzz?g.roster.map((_,i)=>i):g.nominees;let humans=eligible.filter(i=>!g.roster[i].bot);if(!humans.length){assert.ok(step());continue;}change(delay(600,2400));if(state().phase!==p||state().serial!==g.serial)continue;act(player(humans[Math.floor(rng()*humans.length)]),'buzz');continue;}
  if(['face1','face2','play'].includes(p)){
   if(g.roster[g.actor]?.bot){assert.ok(step());continue;}
   if(rng()<.035){stats.timeout++;change(Math.max(0,g.deadline-clock)+300);continue;}
   const before=g.serial;change(delay(2600,9800));if(state().phase!==p||state().serial!==before)continue;
   const q=g.questions[g.r],answer=guess(q,g.opened);stats.turns++;act(player(g.actor),'guess',answer);continue;
  }
  if(p==='review'){change(1200);act(admin,'review',g.pending.suggestion??-1);continue;}
  if(p==='choice'){if(g.roster[g.actor]?.bot){assert.ok(step());continue;}change(delay(700,2400));act(player(g.actor),'choice',rng()<.2);continue;}
  if(p==='steal'){
   if(g.conferenceStage==='suggest'){stats.steals++;const q=g.questions[g.r];for(let i=0;i<g.roster.length;i++)if(g.roster[i].team!==g.team&&!g.roster[i].bot){change(delay(700,1500));if(state().phase==='steal'&&state().conferenceStage==='suggest'){let value=guess(q,g.opened,.55);try{act(player(i),'suggest',value);}catch(e){if(!/Already suggested/.test(e.message))throw e;}}}change(Math.max(0,g.deadline-clock)+300);continue;}
   if(g.roster[g.actor]?.bot){assert.ok(step());continue;}
   change(delay(800,2200));if(state().phase!==p||state().serial!==g.serial)continue;
   if(g.suggestions.length)act(player(g.actor),'lock',Math.floor(rng()*g.suggestions.length));else act(player(g.actor),'guess',guess(g.questions[g.r],g.opened,.55));continue;
  }
  if(p==='roundEnd'){if(!g.settings.autoAdvance&&!g.revealSequence){change(1500);act(admin,'nextRound');}else assert.ok(step(),'No round end timer');continue;}
  if(p==='finaleSetup'){if(!g.finale.selectionLocked){if(g.roster[g.finale.captain]?.bot){assert.ok(step());continue;}change(delay(1500,3300));act(player(g.finale.captain),'confirmFinalists');}else if(!g.settings.autoAdvance){change(1000);act(admin,'beginFinale');}else assert.ok(step(),'No finale setup timer');continue;}
  if(p==='finalePlay'){const idx=g.finale.index;let pending=g.finale.players.filter((i,j)=>!g.finale.locked[j]&&!g.roster[i].bot);if(!pending.length){assert.ok(step());continue;}change(delay(2300,6500));if(state().phase!==p||state().finale.index!==idx)continue;act(player(pending[0]),'finaleAnswer',rng()<.05?'':guess(g.finale.questions[idx],[],.78));continue;}
  if(p==='finaleResult'){if(!g.settings.autoAdvance){change(2000);act(admin,'finishMatch');}else assert.ok(step());continue;}
  throw Error('Unhandled phase '+p);
 }
 const g=state(),result=results[0];
 assert.equal(results.length,1,'Exactly one result');assert.equal(g.r,g.questions.length-1);
 const winner=g.scores[0]===g.scores[1]?-1:g.scores[0]>g.scores[1]?0:1;
 assert.equal(result.winner,winner);assert.equal(g.finale!=null,finale&&winner!==-1);
 if(g.finale){assert.equal(g.finale.revealCount,5);const f=g.finale;assert.equal(f.bonus,(f.total>=(f.players.length===1?100:200)?500:0)+(f.topCount===5?1000:0));}
 for(let t=0;t<2;t++)assert.equal(g.stats.reduce((s,x,i)=>s+(g.roster[i].team===t?x.teamCashPence:0),0),(g.scores[t]+(winner===t?(g.finale?.bonus||0):0))*100);
 for(const [i,st] of g.stats.entries()){assert.equal(st.mainCashPence+st.finaleCashPence,st.teamCashPence);assert.equal(st.winningsPence,st.teamCashPence+st.playerCountBonusPence+st.participationPence+st.winnerBonusPence+st.bonusPence+(st.awardBonusPence||0));if(!g.roster[i].bot){const base=st.teamCashPence+st.playerCountBonusPence+st.participationPence+st.winnerBonusPence;assert.ok(base>=30000);assert.equal(st.playerCountBonusPence,Math.max(0,g.roster.filter(p=>!p.bot).length-2)*5000);if(winner>=0&&g.roster[i].team===winner){assert.ok(base>=Math.max(30000,...g.stats.filter((_,j)=>!g.roster[j].bot&&g.roster[j].team!==winner).map(x=>x.teamCashPence+x.playerCountBonusPence+x.participationPence))+5000);}}}
 assert.equal(result.players.length,g.roster.filter(p=>!p.bot).length);
 const minutes=(clock-start)/60000;
 const playerStats=g.stats.flatMap((st,i)=>g.roster[i].bot?[]:[{cash:st.winningsPence/100,rate:st.winningsPence/100/minutes,win:g.roster[i].team===winner}]);
 return {minutes,playerStats,room:g.stats.reduce((s,x)=>s+x.winningsPence/100,0),winner,bonus:g.finale?.bonus||0,finalists:g.finale?.players.length||0,phases,stats};
}
function summarise(rows){let players=rows.flatMap(r=>r.playerStats),rates=players.map(p=>p.rate);return {matches:rows.length,minutes:+avg(rows.map(r=>r.minutes)).toFixed(1),room:+avg(rows.map(r=>r.room)).toFixed(0),cash:+avg(players.map(p=>p.cash)).toFixed(0),median:+quantile(rates,.5).toFixed(1),p10:+quantile(rates,.1).toFixed(1),p90:+quantile(rates,.9).toFixed(1),win:+avg(players.filter(p=>p.win).map(p=>p.cash)).toFixed(0),other:+avg(players.filter(p=>!p.win).map(p=>p.cash)).toFixed(0),ties:rows.filter(r=>r.winner===-1).length,solo:rows.filter(r=>r.finalists===1).length,pair:rows.filter(r=>r.finalists===2).length,bonus:rows.filter(r=>r.bonus>0).length,steals:rows.reduce((s,r)=>s+r.stats.steals,0),timeouts:rows.reduce((s,r)=>s+r.stats.timeout,0),wheel:rows.reduce((s,r)=>s+r.stats.bonus,0)};}
const all=[];
if(!process.argv.includes('--edges'))for(let n=2;n<=8;n++){for(const length of ['quick','standard','extended'])for(const finale of [false,true]){const rows=[];for(let i=0;i<count;i++){const s=100000*n+10000*(['quick','standard','extended'].indexOf(length)+1)+1000*Number(finale)+i;try{rows.push(run(n,length,finale,s));}catch(e){console.error('FAILED seed',s,n,length,finale,e.message);throw e;}}all.push({n,length,finale,...summarise(rows)});console.log(JSON.stringify(all.at(-1)));}}
for(const [key,extra] of [['mixed-bot',{mixed:true}],['manual-uneven',{manual:true}],['human-presenter',{humanPresenter:true}],['20-second',{turnSeconds:20}],['60-second',{turnSeconds:60}],['45-second',{turnSeconds:45}],['pick-own-colours',{config:{teams:'players',openingTeams:true,customColours:true}}],['host-control-paced',{config:{autoAdvance:false}}],['host-control-ui',{config:{autoAdvance:false,pacing:false}}],['voice-off',{config:{voice:false}}],['pacing-off',{config:{pacing:false}}],['authority-restore',{authority:true}]]){const rows=[];for(let i=0;i<Math.min(count,20);i++){try{rows.push(run(5,'standard',true,999000+i,extra));}catch(e){console.error('FAILED edge',key,999000+i,e.message);throw e;}}console.log(JSON.stringify({edge:key,...summarise(rows)}));}
engine.stop();
