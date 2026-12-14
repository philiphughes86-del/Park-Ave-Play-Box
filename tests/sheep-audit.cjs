'use strict';
const assert=require('node:assert/strict'),E=require('../games/sheep/sheep-engine');
let checks=0,matches=0,rounds=0;
const ok=(v,msg)=>{assert.ok(v,msg);checks++};const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++};
let seed=20261206;const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const q={type:'open',prompt:'Fixture',answers:[{label:'Red',aliases:['rouge']},{label:'Blue'},{label:'Green'},{label:'Yellow'}]};
const bank=[...Array.from({length:10},(_,i)=>({...q,prompt:'Open '+i})),{type:'choice',prompt:'Binary',answers:q.answers.slice(0,2)},{type:'choice',prompt:'Multi',answers:q.answers.slice(0,3)}];
const shuffle=a=>a.slice().sort(()=>rng()-.5);
for(let n=3;n<=8;n++)for(let run=0;run<100;run++){
 const roster=Array.from({length:n},(_,i)=>({id:'p'+i,bot:i%2===0}));const ids=roster.map(p=>p.id);const questions=E.schedule(bank,shuffle);eq(questions.map((x,i)=>x.type==='choice'?i+1:0).filter(Boolean),[3,7]);
 const g=E.create(roster,questions,rng);eq(g.state.sheep,null);const totals=Object.fromEntries(ids.map(id=>[id,0]));
 for(let round=0;round<10;round++){
  const before=g.state.sheep,question=questions[round],submitted={};
  ok(!g.submit('outsider','Red'));ok(!g.next());ok(!g.review({sheep:ids[0]}));
  for(const id of ids){const roll=rng();if(roll<.15){ok(!g.submit(id,'INVALID'));continue;}if(roll<.25)continue;const a=question.answers[Math.floor(rng()*question.answers.length)].label;ok(g.submit(id,a));submitted[id]=a;ok(!g.submit(id,a));}
  ok(g.reveal());ok(!g.reveal());ok(!g.submit(ids[0],'Red'));
  let result=g.state.result;const missed=ids.filter(id=>!submitted[id]);eq(result.missed,missed);if(missed.length){ok(missed.includes(result.sheep));if(missed.includes(before))eq(result.sheep,before);}else{const unique=ids.filter(id=>ids.filter(x=>submitted[x]===submitted[id]).length===1);eq(result.sheep,unique.length===1?unique[0]:before);}
  for(const id of ids)eq(result.penalties[id],missed.includes(id)?2500:0);
  if(round%3===0){const id=ids[0];ok(g.review({corrections:{[id]:'Red'},sheep:ids[1]}));const snapshot=JSON.stringify(g.state.players);ok(g.review({sheep:ids[1]}));eq(JSON.stringify(g.state.players),snapshot);eq(g.state.result.penalties[id],0);eq(g.state.sheep,ids[1]);result=g.state.result;}
  const groups=Object.values(g.state.answers).reduce((m,a)=>(m[a]=(m[a]||0)+1,m),{});const sizes=Object.values(groups).sort((a,b)=>b-a);for(const p of g.state.players){const a=g.state.answers[p.id];const expected=a&&sizes[0]>=2&&sizes[0]>(sizes[1]||0)&&groups[a]===sizes[0]&&(question.type==='choice'||p.id!==result.sheep)?5000:0;eq(result.awards[p.id],expected);totals[p.id]+=expected-result.penalties[p.id];eq(p.cash,totals[p.id]);}
  ok(g.next());rounds++;
 }
 eq(g.state.phase,'finish');ok(!g.next());ok(!g.review({sheep:null}));const final=g.state.final;const sheep=g.state.sheep;const eligible=final.filter(p=>p.id!==sheep);if(sheep){eq(final.find(p=>p.id===sheep).rank,null);eq(final.find(p=>p.id===sheep).bonus,0);}const max=Math.max(...eligible.map(p=>p.cash));eq(eligible.filter(p=>p.rank===1).map(p=>p.id),eligible.filter(p=>p.cash===max).map(p=>p.id));eq(final.reduce((sum,p)=>sum+p.bonus,0),eligible.length===2?7500:8500);matches++;
}
console.log(JSON.stringify({checks,matches,rounds,seed:20261206,playerCounts:'3–8'}));
