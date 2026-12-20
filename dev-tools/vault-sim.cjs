'use strict';
// Vault Heist payout simulation through the real engine: node dev-tools/vault-sim.cjs [games-per-cell]
// Simulated teams take a random think time per step and sometimes act out of order or wrongly (a strike).
// Speeds and mistake rates are assumptions; the shape (who earns what, how often £0) matters more than exact pounds.
const V=require('../games/vault/vault-engine');
const N=Number(process.argv[2])||400;
const TEAMS={struggling:{think:1.35,mistake:.30},average:{think:1,mistake:.18},sharp:{think:.75,mistake:.08}};
const names=['Phil','Mia','Jo','Sam','Ava','Dan','Kit','Lou'];
function play(n,difficulty,team,seed){
 const rng=V.seededRng(seed*7919+n),v=V.generate({players:names.slice(0,n).map((name,i)=>({id:'p'+i,name})),difficulty,seed}),run=V.createRun(v,{now:0});
 const per=v.timerSeconds*1000/v.steps.length*.8*{easy:.85,normal:1,hard:1.15}[difficulty];
 let t=0;
 while(run.status==='crack'){
  const s=v.steps[run.step],e=v.elements.find(x=>x.id===s.el);
  let g=0;for(let k=0;k<4;k++)g-=Math.log(1-rng())*per*TEAMS[team].think/4;t+=g;
  if(t>=run.endsAt){V.tick(run,t);break}
  while(run.status==='crack'&&rng()<TEAMS[team].mistake*{easy:.7,normal:1,hard:1.4}[difficulty]){const r=V.act(run,e.operators[0],e.type==='handles'?{element:e.id,hold:true}:{element:e.id,value:'__wrong__'},t);if(e.type==='handles'&&!r.strike){run.strikes++;if(run.strikes>=v.maxStrikes){run.status='lockdown';run.endedAt=t}}t+=8000}
  if(run.status!=='crack')break;
  if(e.type==='handles'){for(const id of e.operators)V.act(run,id,{element:e.id,hold:true},t);t+=e.answers[0].secs*1000;V.tick(run,t);continue}
  if(e.type==='button'&&e.answers[0].kind==='after')t=run.lastDoneAt+e.answers[0].secs*1000+(rng()-.5)*1400; // counting along with the step before, within about ±0.7s
  V.act(run,e.operators[0],{element:e.id,value:structuredClone(e.answers[s.part])},t);
 }
 return V.payout(run);
}
console.log('difficulty team players opened avg£ min£ max£ zero%');
for(const d of ['easy','normal','hard'])for(const team of Object.keys(TEAMS))for(const n of [3,5,8]){
 const out=Array.from({length:N},(_,i)=>play(n,d,team,i+1));
 const pounds=out.map(p=>p.totalPence/100);
 console.log(d,team,n,Math.round(100*out.filter(p=>p.opened).length/N)+'%',Math.round(pounds.reduce((a,b)=>a+b,0)/N),Math.min(...pounds),Math.max(...pounds),Math.round(100*pounds.filter(x=>x===0).length/N)+'%');
}
