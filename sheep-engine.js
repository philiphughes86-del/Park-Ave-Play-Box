'use strict';
(function(root){const api=(function sheepEngine(){
 const normal=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 function matchAnswer(q,input){const n=normal(input);if(!n)return null;for(const a of q.answers){if([a.label,...(a.aliases||[])].some(v=>normal(v)===n))return a.label;}return null;}
 function resolve(ids,answers,previous=null,special=false,rng=Math.random){
  const groups=new Map();
  for(const id of ids){const a=answers[id];if(typeof a!=='string'||!a)continue;if(!groups.has(a))groups.set(a,[]);groups.get(a).push(id);}
  const rows=[...groups].map(([answer,players])=>({answer,players})).sort((a,b)=>b.players.length-a.players.length);
  const singles=rows.filter(r=>r.players.length===1);
  const missed=ids.filter(id=>typeof answers[id]!=='string'||!answers[id]);
  // Missing/invalid answers take priority over unique valid answers. Keep one Sheep.
  const sheep=missed.length?(missed.includes(previous)?previous:missed[Math.floor(rng()*missed.length)]):singles.length===1?singles[0].players[0]:previous;
  const penalties=Object.fromEntries(ids.map(id=>[id,missed.includes(id)?5000:0]));
  const winners=rows[0]?.players.length>=2&&rows[0].players.length>(rows[1]?.players.length||0)?rows[0].players:[];
  return {groups:rows,sheep,previous,special,missed,penalties,awards:Object.fromEntries(ids.map(id=>[id,winners.includes(id)&&(special||id!==sheep)?10000:0]))};
 }
 function podium(players,sheep){
  const sorted=players.filter(p=>p.id!==sheep).slice().sort((a,b)=>b.cash-a.cash);
  const result={}; const bonus=[5000,2500,1000];
  for(let i=0;i<sorted.length;){let j=i+1;while(j<sorted.length&&sorted[j].cash===sorted[i].cash)j++;
   const pot=bonus.slice(i,j).reduce((a,b)=>a+b,0); const each=Math.floor(pot/(j-i));
   for(let k=i;k<j;k++)result[sorted[k].id]={rank:i+1,bonus:each+(k-i<pot%(j-i)?1:0)};i=j;
  }
  return players.map(p=>({...p,rank:result[p.id]?.rank??null,bonus:result[p.id]?.bonus??0,total:p.cash+(result[p.id]?.bonus??0)}));
 }
 function schedule(all,shuffle){
  const open=shuffle(all.filter(q=>q.type==='open')),binary=shuffle(all.filter(q=>q.type==='choice'&&q.answers.length===2)),multi=shuffle(all.filter(q=>q.type==='choice'&&q.answers.length>2));
  const specials=shuffle([...binary.slice(0,1),...multi.slice(0,1)]);
  if(open.length<8||specials.length<2)throw Error('Not enough questions');
  return Array.from({length:10},(_,i)=>[2,6].includes(i)?specials.shift():open.shift());
 }
 function create(roster,questions,rng=Math.random){
  if(roster.length<3||roster.length>8||new Set(roster.map(p=>p.id)).size!==roster.length)throw Error('3–8 distinct players required');
  if(questions.length!==10)throw Error('Exactly ten questions required');
  const players=roster.map(p=>({...p,cash:0,roundWins:0,sheepTimes:0,sheepRounds:0,majorityRounds:0,missedRounds:0,penaltyPence:0}));
  const state={players,round:0,phase:'answer',sheep:null,answers:Object.create(null),invalid:Object.create(null),result:null,final:null,questions};
  function submit(id,input){if(state.phase!=='answer'||!players.some(p=>p.id===id)||Object.hasOwn(state.answers,id))return false;const a=matchAnswer(questions[state.round],input);if(a===null){if(normal(input))state.invalid[id]=true;return false;}delete state.invalid[id];state.answers[id]=a;return true;}
  function reveal(){if(state.phase!=='answer')return false;const r=resolve(players.map(p=>p.id),state.answers,state.sheep,questions[state.round].type==='choice',rng);state.sheep=r.sheep;state.result=r;for(const p of players){p.cash+=r.awards[p.id]-r.penalties[p.id];p.penaltyPence+=r.penalties[p.id];p.missedRounds+=Number(r.penalties[p.id]>0);p.roundWins+=Number(r.awards[p.id]>0);p.sheepTimes+=Number(r.sheep===p.id&&r.previous!==p.id);p.sheepRounds+=Number(r.sheep===p.id);p.majorityRounds+=Number(r.groups[0]?.players.length>=2&&r.groups[0].players.length>(r.groups[1]?.players.length||0)&&r.groups[0].players.includes(p.id));}state.phase='reveal';return true;}
  function next(){if(state.phase!=='reveal')return false;if(state.round===9){state.final=podium(players,state.sheep);state.phase='finish';}else{state.round++;state.answers=Object.create(null);state.invalid=Object.create(null);state.result=null;state.phase='answer';}return true;}
  return {state,submit,reveal,next};
 }
 return {normal,matchAnswer,resolve,podium,schedule,create};
})();if(typeof module==='object'&&module.exports)module.exports=api;else root.SheepEngine=api;})(globalThis);
