'use strict';
const {createCardsEngine,summarizeCards}=require('../cards-engine.js');
function audit(create,summarize){
 let assertions=0,rounds=0,matches=0,failures=[],scenarios={},checks=(v,msg)=>{assertions++;if(!v)throw Error(msg);},test=(name,fn)=>{try{fn();scenarios[name]=(scenarios[name]||0)+1;}catch(e){failures.push(name+': '+e.message);}},reject=(fn,msg)=>{let ok=false;try{fn()}catch(e){ok=true}checks(ok,msg)};
 const noop=()=>{},host={id:'host',role:'host'},tv={id:'tv',role:'tv'};
 function run(n,pack,mode,pattern,bots=false,authors=true){
  let t=1000,records=[];const e=create({now:()=>t,schedule:()=>1,cancel:noop,onResult:r=>records.push(r)}),ps=Array.from({length:n},(_,i)=>({id:'p'+i,name:'Test '+i,avatar:'X',role:'player',contestant:true,online:true,bot:bots===2||bots===true&&i>0}));const cfg={pack,adultConfirmed:true,mode,limit:mode==='target'?3:5,revealAuthors:authors};
  const cmd=(p,type,value)=>{const g=e.testState();e.command(p,{type,value,matchId:g.id,serial:g.serial,phase:g.phase});},tick=()=>{const g=e.testState();t=Math.max(t,g.deadline||t);e.tick();};
  reject(()=>e.start(ps,{...cfg,adultConfirmed:false}),'age gate');e.start(ps,cfg);const g=e.testState(),all=()=>[...g.deck,...g.discard,...g.characterDeck,...g.characterDiscard,...g.players.flatMap(p=>p.hand)];let total=all().length;
  const handCheck=()=>{checks(all().length===total&&new Set(all().map(c=>c.id)).size===total,'card conservation');for(const p of g.players){checks(p.hand.length===8&&p.hand.filter(c=>c.type==='character').length===2,'fixed hands');checks(p.newIds.every(id=>p.hand.some(c=>c.id===id)),'new ids');checks(p.stars>=0&&p.stars<=3,'star budget');}};
  for(let j=0;j<100&&!g.done;j++){
   checks(g.phase==='draw','draw');checks(!e.view(tv,true).html.includes(g.question),'hidden draw');handCheck();tick();let previous=g.players.reduce((v,p)=>v+p.winningsPence,0);
   if(g.phase==='submit'){
    reject(()=>cmd(tv,'advance',null),'tv advance denied');if(Object.keys(g.submissions).length<2)reject(()=>cmd(host,'advance',null),'skip insufficient submissions');
    for(const p of ps){if(g.phase!=='submit')break;if(g.submissions[p.id])continue;const h=g.players.find(x=>x.id===p.id),available=h.hand.slice(),cards=g.slotTypes.map(type=>available.splice(available.findIndex(c=>type==='any'||c.type===type),1)[0].id);const v=e.view(p,true),ids=[...v.html.matchAll(/data-cos-card="(\d+)"/g)].map(m=>+m[1]);checks(ids.length===8&&ids.every(id=>h.hand.some(c=>c.id===id)),'private hand');checks(!e.view(tv,true).html.includes('data-cos-card='),'TV private');reject(()=>cmd(tv,'submit',cards),'spectator submit');reject(()=>cmd(p,'submit',{cards:[999999],starCard:null}),'invalid card');reject(()=>cmd(p,'submit',{cards,starCard:999999}),'invalid star');const slot=g.slotTypes.findIndex(x=>x!=='any');if(slot>=0){const wrong=available.find(c=>c.type!==g.slotTypes[slot]);if(wrong){const bad=cards.slice();bad[slot]=wrong.id;reject(()=>cmd(p,'submit',bad),'wrong colour');}}
     const starCard=j<3&&h.stars?cards[0]:null;cmd(p,'submit',{cards,starCard});if(g.phase==='submit')reject(()=>cmd(p,'submit',cards),'repeat submit');
    }
   }
   checks(g.phase==='reveal','reveal');let seen=0;while(g.phase==='reveal'){seen++;checks(g.revealCount===seen,'reveal order');const v=e.view(tv,true);checks(!v.html.includes('cos-star-badge')&&!v.html.includes('onclick="cosVote'),'no early stars/vote');checks(e.view(ps[0],true).cues.length===0,'phone cues private');if(seen===1){const end=g.deadline;cmd(host,'pause');t+=5000;e.tick();checks(g.revealCount===1&&g.paused,'paused reveal');cmd(host,'pause');checks(g.deadline===end+5000,'resumed deadline');}tick();}
   checks(seen===g.entries.length,'all entries revealed');
   if(g.phase==='vote'){checks(g.deadline-t===20000,'20 seconds');const own=g.entries.find(x=>x.owners.includes('p0'));if(!ps[0].bot){reject(()=>cmd(ps[0],'vote',own.id),'self vote');reject(()=>cmd(tv,'vote',own.id),'spectator vote');}
    if(pattern==='none'){t=g.deadline;reject(()=>cmd(ps[0],'vote',g.entries.find(x=>!x.owners.includes('p0')).id),'expired vote');e.tick();}
    else {for(let i=0;i<n&&g.phase==='vote';i++){const p=ps[i];if(Object.hasOwn(g.votes,p.id))continue;const target=pattern==='tie'?ps[(i+1)%n].id:i===0?'p1':'p0';const en=g.entries.find(x=>x.owners.includes(target));cmd(p,'vote',en.id);if(g.phase==='vote')reject(()=>cmd(p,'vote',en.id),'repeat vote');}}
   }
   checks(g.phase==='result','result');let payouts=g.entries.flatMap(x=>x.payouts);checks(payouts.reduce((a,x)=>a+x.base,0)===(g.winners.length?10000:0),'base pool');checks(payouts.every(x=>x.award===(x.base+x.bonus)*(x.boost?2:1)),'payout formula');checks(g.players.reduce((v,p)=>v+p.winningsPence,0)-previous===payouts.reduce((v,x)=>v+x.award,0),'cash conservation');
   if(!bots&&pattern==='sweep'){checks(g.players[0].roundCash===(j<3?30000:15000),'sweep reward');}
   if(!bots&&pattern==='tie')checks(g.winners.length===n&&payouts.every(x=>x.bonus===0),'tie');
   if(pattern==='none')checks(g.winners.length===0,'no votes no winner');
   const h=e.view(tv,true).html;checks(h.includes('cos-star-badge')===g.entries.some(x=>Object.values(x.starChoices).some(Number.isInteger)),'used stars revealed');if(!authors)checks(!h.includes('cos-result-author'),'loser names hidden');handCheck();rounds++;
   if(!g.done){for(const p of ps){if(Object.hasOwn(g.swapped,p.id))continue;let hand=g.players.find(x=>x.id===p.id).hand,sel=hand.slice(j%2?0:2,j%2?2:4).map(c=>c.id);cmd(p,'exchange',sel);checks(!g.players.find(x=>x.id===p.id).hand.some(c=>sel.includes(c.id)),'exchange no immediate redraw');reject(()=>cmd(p,'exchange',[]),'double exchange');}tick();}
  }
  checks(g.done&&records.length===1,'single record');checks(records[0].winnerIds.every(id=>records[0].players.find(p=>p.id===id).stats.winningsPence===Math.max(...records[0].players.map(p=>p.stats.winningsPence))),'cash champion');checks(summarize(records).played===1,'stats');e.tick();checks(records.length===1,'no duplicate record');e.stop();checks(!e.active(),'cleanup');matches++;
 }
 for(const n of [3,4,5,6,7,8])for(const pack of ['general','christmas','mixed']){
  for(const pattern of ['sweep','tie','none'])test('fixed '+pattern,()=>run(n,pack,'rounds',pattern,false,n%2===0));
  test('target',()=>run(n,pack,'target','sweep'));
  test('mixed bots',()=>run(n,pack,'rounds','sweep',true));
  test('all bots',()=>run(n,pack,'rounds','sweep',2));
 }
 test('abandoned match',()=>{let saved=0;let e=create({onResult:()=>saved++,schedule:()=>1,cancel:noop});let ps=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,contestant:true,online:true}));e.start(ps,{adultConfirmed:true});e.stop();checks(saved===0&&!e.active(),'abandoned unrecorded');});
 test('invalid player counts',()=>{for(const n of [0,1,2,9]){let e=create({schedule:()=>1,cancel:noop});reject(()=>e.start(Array.from({length:n},(_,i)=>({id:'p'+i,contestant:true,online:true})),{adultConfirmed:true}),'invalid count');}});
 return {matches,rounds,assertions,failures,scenarios};
}
const result=audit(createCardsEngine,summarizeCards);console.log(JSON.stringify(result,null,2));if(result.failures.length)process.exitCode=1;
