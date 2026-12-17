'use strict';
(function(root){const api=(function sheepEngine(){
 const normal=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 function matchAnswer(q,input){const n=normal(input);if(!n)return null;for(const a of q.answers){if([a.label,...(a.aliases||[])].some(v=>normal(v)===n))return a.label;}return fuzzyAnswer(q,input);}
 // Forgiving match: ignore a/an/the, plurals, spacing and small typos, but only when one listed answer is clearly closest.
 const lead=/^(?:a|an|the|some|my|our)\s+/;
 function single(w){if(w.length<=3)return w;if(w.endsWith('ies'))return w.slice(0,-3)+'y';if(/(?:ches|shes|sses|xes|zes|oes)$/.test(w))return w.slice(0,-2);if(w.endsWith('s')&&!/(?:ss|us|is)$/.test(w))return w.slice(0,-1);return w;}
 function canon(s){return normal(s).replace(lead,'').split(' ').filter(Boolean).map(single).join('');}
 function distance(a,b){if(a===b)return 0;const d=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)]);for(let j=1;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);}return d[a.length][b.length];}
 const allowed=(a,b)=>{const n=Math.min(a.length,b.length);return n>=8?2:n>=5?1:0;};
 function closest(entries,input){const c=canon(input);if(!c)return null;let best=Infinity,labels=new Set();for(const [label,value] of entries){const k=canon(value);if(!k)continue;const d=distance(c,k);if(d>allowed(c,k))continue;if(d<best){best=d;labels=new Set([label]);}else if(d===best)labels.add(label);}return labels.size===1?[...labels][0]:null;}
 function fuzzyAnswer(q,input){return closest(q.answers.flatMap(a=>[a.label,...(a.aliases||[])].map(v=>[a.label,v])),input);}
 // An answer that is not on the list becomes its own pen, shared with anyone who typed the same thing.
 function tidy(input){const t=String(input??'').trim().replace(/\s+/g,' ').slice(0,40);return t&&t[0].toUpperCase()+t.slice(1);}
 function unlistedAnswer(q,input,taken=[]){const listed=new Set(q.answers.map(a=>a.label));const own=[...new Set(taken)].filter(a=>!listed.has(a));return closest(own.map(a=>[a,a]),input)||tidy(input);}
 function resolve(ids,answers,previous=null,special=false,rng=Math.random){
  const groups=new Map();
  for(const id of ids){const a=answers[id];if(typeof a!=='string'||!a)continue;if(!groups.has(a))groups.set(a,[]);groups.get(a).push(id);}
  const rows=[...groups].map(([answer,players])=>({answer,players})).sort((a,b)=>b.players.length-a.players.length);
  const singles=rows.filter(r=>r.players.length===1);
  const missed=ids.filter(id=>typeof answers[id]!=='string'||!answers[id]);
  // Missing/invalid answers take priority over unique valid answers. Keep one Sheep.
  const sheep=missed.length?(missed.includes(previous)?previous:missed[Math.floor(rng()*missed.length)]):singles.length===1?singles[0].players[0]:previous;
  const penalties=Object.fromEntries(ids.map(id=>[id,missed.includes(id)?2500:0]));
  const winners=rows[0]?.players.length>=2&&rows[0].players.length>(rows[1]?.players.length||0)?rows[0].players:[];
  return {groups:rows,sheep,previous,special,missed,penalties,awards:Object.fromEntries(ids.map(id=>[id,winners.includes(id)&&(special||id!==sheep)?5000:0]))};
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
 function create(roster,questions,rng=Math.random,saved=null,options={}){
  if(roster.length<3||roster.length>8||new Set(roster.map(p=>p.id)).size!==roster.length)throw Error('3–8 distinct players required');
  if(![1,10].includes(questions.length))throw Error('One demo question or ten match questions required');
  const players=roster.map(p=>({...p,cash:0,roundWins:0,sheepTimes:0,sheepRounds:0,majorityRounds:0,missedRounds:0,penaltyPence:0}));
  const state={players,round:0,phase:'answer',sheep:null,answers:Object.create(null),invalid:Object.create(null),attempts:Object.create(null),result:null,final:null,questions,reviews:[],acceptUnlisted:!!options.acceptUnlisted,unlisted:Object.create(null)};
  let roundBase=null,roundRandom=0;
  function submit(id,input){if(state.phase!=='answer'||!players.some(p=>p.id===id)||Object.hasOwn(state.answers,id))return false;const question=questions[state.round];let a=matchAnswer(question,input);if(a===null&&state.acceptUnlisted&&question.type==='open'&&normal(input)){a=unlistedAnswer(question,input,Object.values(state.answers));state.unlisted[id]=true;}if(a===null){if(String(input??'').trim()){state.invalid[id]=true;state.attempts[id]=String(input).trim().slice(0,100);}return false;}delete state.invalid[id];state.attempts[id]=String(input).trim().slice(0,100);state.answers[id]=a;return true;}
  function score(r){state.sheep=r.sheep;state.result=r;for(const p of players){Object.assign(p,roundBase.players.find(x=>x.id===p.id));p.cash+=r.awards[p.id]-r.penalties[p.id];p.penaltyPence+=r.penalties[p.id];p.missedRounds+=Number(r.penalties[p.id]>0);p.roundWins+=Number(r.awards[p.id]>0);p.sheepTimes+=Number(r.sheep===p.id&&r.previous!==p.id);p.sheepRounds+=Number(r.sheep===p.id);p.majorityRounds+=Number(r.groups[0]?.players.length>=2&&r.groups[0].players.length>(r.groups[1]?.players.length||0)&&r.groups[0].players.includes(p.id));}}
  function reveal(){if(state.phase!=='answer')return false;roundBase={players:players.map(p=>({...p})),sheep:state.sheep};roundRandom=rng();score(resolve(players.map(p=>p.id),state.answers,roundBase.sheep,questions[state.round].type==='choice',()=>roundRandom));state.phase='reveal';return true;}
  function review({corrections={},sheep='auto'}={}){
   if(state.phase!=='reveal'||!roundBase)return false;
   const ids=players.map(p=>p.id);
   if(sheep!=='auto'&&sheep!==null&&!ids.includes(sheep))return false;
   const answers=Object.assign(Object.create(null),state.answers);
   for(const [id,value] of Object.entries(corrections)){
    if(!ids.includes(id)||value!==null&&(typeof value!=='string'||!normal(value)||value.length>100))return false;
    if(value===null){delete answers[id];continue;}
    const known=matchAnswer(questions[state.round],value);
    // Reuse a matching group label so accepted spelling variants do not create duplicate groups.
    answers[id]=known||Object.values(answers).find(a=>normal(a)===normal(value))||value.trim();
   }
   const old=state.result;
   const r=resolve(ids,answers,roundBase.sheep,questions[state.round].type==='choice',()=>roundRandom);
   if(sheep!=='auto'){
    r.sheep=sheep;
    const winning=r.groups[0]?.players.length>=2&&r.groups[0].players.length>(r.groups[1]?.players.length||0)?r.groups[0].players:[];
    r.awards=Object.fromEntries(ids.map(id=>[id,winning.includes(id)&&(r.special||id!==sheep)?5000:0]));
   }
   state.answers=answers;
   score(r);state.reviews.push({round:state.round+1,corrections:{...corrections},previousRuling:old.sheep,sheep:r.sheep});
   return true;
  }
  function next(){if(state.phase!=='reveal')return false;if(state.round===questions.length-1){state.final=podium(players,state.sheep);state.phase='finish';}else{state.round++;state.answers=Object.create(null);state.invalid=Object.create(null);state.attempts=Object.create(null);state.result=null;state.unlisted=Object.create(null);roundBase=null;state.phase='answer';}return true;}
  function finishEarly(){if(state.phase==='finish')return false;state.final=podium(players,state.sheep).map(x=>({...x,bonus:0,total:x.cash}));state.phase='finish';return true;}
  function checkpoint(){return JSON.parse(JSON.stringify({state,roundBase,roundRandom}));}
  if(saved){if(!saved.state||saved.state.players.length!==players.length||saved.state.round<0||saved.state.round>=questions.length||!['answer','reveal','finish'].includes(saved.state.phase))throw Error('Invalid Sheep save');for(let i=0;i<players.length;i++){if(players[i].id!==saved.state.players[i].id)throw Error('Sheep roster mismatch');Object.assign(players[i],saved.state.players[i]);}Object.assign(state,saved.state,{players,questions});roundBase=saved.roundBase;roundRandom=saved.roundRandom;}
  return {state,submit,reveal,review,next,finishEarly,checkpoint};
 }
 return {normal,canon,matchAnswer,fuzzyAnswer,unlistedAnswer,resolve,podium,schedule,create};
})();if(typeof module==='object'&&module.exports)module.exports=api;else root.SheepEngine=api;})(globalThis);
