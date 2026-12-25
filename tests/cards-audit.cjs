'use strict';
// Cards of Stupidity engine audit: every player count, pack and vote pattern, driven through real commands.
// Run: node tests/cards-audit.cjs   (exit code 1 on any failed scenario)
const {createCardsEngine,summarizeCards,loadCardsPacks,cardsBankFrom,demoCardsBank}=require('../games/cards/cards-engine.js');
const script=require('../dialogue/stupidity.js');
let assertions=0;const failures=[],scenarios={};
const check=(v,msg)=>{assertions++;if(!v)throw Error(msg);};
const rejects=(fn,msg)=>{let ok=false;try{fn();}catch{ok=true;}check(ok,msg);};
function test(name,fn){try{fn();scenarios[name]=(scenarios[name]||0)+1;}catch(e){failures.push(name+': '+e.message);}}
function run({n,pack,mode='rounds',pattern='spread',rando=false,own=false,howTo=true,voice=false,withScript=true}){
 let t=1000;const records=[],lucky=[];
 const e=createCardsEngine({now:()=>t,schedule:()=>1,cancel:()=>{},onResult:r=>records.push(r),...(withScript?{script}:{}),luckyAvailable:()=>true,luckyGrant:(game,match,id)=>{lucky.push(id);return {ok:true};},luckyRandom:()=>0});
 const humans=Array.from({length:n},(_,i)=>({id:'p'+i,name:'Test '+i,avatar:'colour:blue',role:i?'player':'host',contestant:true,online:true}));
 const host={...humans[0],role:'host'},tv={id:'tv',role:'tv'};
 rejects(()=>e.start(humans,{pack,adultConfirmed:false}),'age gate');
 e.start(humans,{pack,adultConfirmed:true,mode,limit:mode==='target'?3:4,voice,rando,ownAnswers:own,howToOffer:howTo,recordMode:'family'});
 const g=e.testState(),cmd=(p,type,value)=>e.command(p,{type,value,matchId:g.id,serial:g.serial,phase:g.phase}),tick=()=>{t=Math.max(t+1,g.deadline||g.nudgeAt||t);e.tick();};
 const cards=()=>[...g.deck,...g.discard,...g.characterDeck,...g.characterDiscard,...g.itemDeck,...g.itemDiscard,...g.players.flatMap(p=>p.hand)].filter(c=>c.id!=='own');
 const total=cards().length;
 const conserve=()=>{const all=cards(),ids=new Set(all.map(c=>c.id));check(all.length===total&&ids.size===total,'card conservation');if(g.phase==='submit')for(const p of g.players)check(p.hand.length===g.hand,'full hands at the question');};
 const people=g.players.filter(p=>!p.rando),actor=p=>p.id==='p0'?host:{...p,role:'player'};
 let guard=0,rounds=0;
 while(!g.done&&guard++<400){
  const phase=g.phase;
  if(phase==='howOffer'){rejects(()=>cmd(tv,'howTo',true),'TV cannot answer How to Play');rejects(()=>cmd(actor(people[1]),'howTo',true),'player cannot answer How to Play');rejects(()=>cmd(host,'advance'),'host must choose yes or no');cmd(host,'howTo',rounds%2===0&&n%2===0);continue;}
  if(phase==='howTo'){check(e.view(tv,true).html.includes('cos-howto'),'TV shows How to Play');tick();continue;}
  if(phase==='submit'){
   conserve();check(!e.view(tv,true).html.includes('data-cos-card='),'TV never shows hands');
   for(const p of people){if(g.submissions[p.id])continue;const h=g.players.find(x=>x.id===p.id),v=e.view(actor(p),true),ids=[...v.html.matchAll(/data-cos-card="(\d+)"/g)].map(m=>+m[1]);check(ids.length===g.hand&&ids.every(id=>h.hand.some(c=>c.id===id)),'private hand');check(!v.cues?.length,'phone cues private');
    rejects(()=>cmd(tv,'submit',{cards:h.hand.slice(0,g.blanks).map(c=>c.id)}),'spectator submit');rejects(()=>cmd(actor(p),'submit',{cards:[999999]}),'invalid card');
    const picks=h.hand.slice(0,g.blanks).map(c=>c.id);let value={cards:picks,starCard:null};
    if(own&&p.id==='p1'){value={cards:['own',...picks.slice(1)],own:'My own filthy answer',starCard:null};}
    else if(!own&&p.id==='p1')rejects(()=>cmd(actor(p),'submit',{cards:['own',...picks.slice(1)],own:'Not allowed'}),'own answers need the setting');
    if(rounds===0&&p.id==='p2'&&h.stars)value.starCard=picks[0];
    cmd(actor(p),'submit',value);if(g.phase==='submit')rejects(()=>cmd(actor(p),'submit',value),'repeat submit');
   }
   if(g.phase==='submit')tick();continue;
  }
  if(phase==='votePrompt'){const last=g.entries.at(-1),fan=last&&people.find(p=>!last.owners.includes(p.id));if(fan)rejects(()=>cmd(actor(fan),'react',{entry:last.id,kind:'fire'}),'reactions close when Jack calls the vote');check(!e.view(actor(people[0]),true).html.includes('cosReact('),'no react buttons on the vote prompt');}
  if(phase==='reveal'){const before=g.revealCount;const v=e.view(tv,true);check(!v.html.includes('onclick="cosVote'),'no early vote');const shown=g.entries.slice(0,g.revealCount);if(shown.length){const other=people.find(p=>!shown[0].owners.includes(p.id));if(other){cmd(actor(other),'react',{entry:shown[0].id,kind:'laugh'});}const mine=people.find(p=>shown[0].owners.includes(p.id));if(mine&&!shown[0].reactions?.[mine.id]){const o=g.players.find(x=>x.id===mine.id),before=[o.likes||0,o.groans||0];cmd(actor(mine),'react',{entry:shown[0].id,kind:'grim'});check(shown[0].reactions[mine.id]==='grim','authors can react to their own answer');check(o.likes===before[0]&&(o.groans||0)===before[1],'own reactions never count');}}tick();check(g.phase!=='reveal'||g.revealCount===before+1,'reveal order');continue;}
  if(phase==='votePrompt'){tick();continue;}
  if(phase==='vote'){
   const ownEntry=g.entries.find(x=>x.owners.includes('p0'));rejects(()=>cmd(host,'vote',ownEntry.id),'self vote');rejects(()=>cmd(tv,'vote',ownEntry.id),'spectator vote');
   const r=g.players.find(p=>p.rando);if(r)rejects(()=>cmd({id:r.id,role:'player'},'vote',ownEntry.id),'Rando never votes');
   check(!g.deadline&&g.voteSkipAt===t+30000||g.voteSkipAt<=t+30000,'voting has no clock');if(pattern==='none'){rejects(()=>cmd(host,'advance'),'host waits 30 seconds to close voting');t=g.voteSkipAt;e.tick();check(g.phase==='vote','voting never times out');cmd(host,'advance');}
   else for(let i=0;i<people.length&&g.phase==='vote';i++){const p=people[i],target=pattern==='rando'?r.id:pattern==='threeway'?people[[1,2,0,0,1,2][i]].id:pattern==='tie'?people[(i+1)%people.length].id:i===0?'p1':'p0';const en=g.entries.find(x=>x.owners.includes(target));cmd(actor(p),'vote',en.id);if(g.phase==='vote')rejects(()=>cmd(actor(p),'vote',en.id),'repeat vote');}
   if(g.phase==='vote')tick();
   check(g.phase==='result','result after votes');
   if(r)check(!Object.hasOwn(g.votes,r.id),'Rando vote absent');
   const payouts=g.entries.flatMap(x=>x.payouts);check(payouts.every(x=>x.award>=0&&Number.isInteger(x.award)),'whole-penny payouts');check(new Set(payouts.map(x=>x.base)).size<=1,'joint winners get the same share');
   if(pattern==='none')check(g.winners.length===0,'no votes, no winner');if(pattern==='threeway'){check(g.winners.length===3,'six players, three tied round winners');check(e.view(tv,true).html.includes('data-cos-winners="3"'),'TV uses three-winner layout');}if(pattern==='rando')check(g.winners.length===1&&g.winners[0]===r.id,'Rando can win rounds');
   const ownPay=payouts.find(x=>x.own);if(ownPay){const full=(x=>Math.floor(x))(ownPay.base+ownPay.bonus);check(ownPay.award===Math.floor(full/2)*(ownPay.boost?2:1),'own answer pays half');}
   const html=e.view(tv,true).html;check(!/£NaN|undefined|null<\/|\[object/.test(html),'clean result HTML');
   rounds++;conserve();
   if(!g.done){const short=g.players.map(p=>g.hand-p.hand.length-(g.swapped[p.id]||0));check(short.every(n=>n===g.blanks||n===0),'played cards are not replaced until the deal');for(const p of people){if(Object.hasOwn(g.swapped,p.id))continue;const hand=g.players.find(x=>x.id===p.id).hand,sel=hand.slice(0,2).map(c=>c.id);cmd(actor(p),'exchange',sel);rejects(()=>cmd(actor(p),'exchange',[]),'double exchange');}if(g.phase==='result')cmd(host,'advance','skip');check(g.phase==='deal','new cards are dealt before the next question');for(const p of g.players){check(p.hand.length===g.hand,'hands refilled at the deal');check(p.newIds.length<=g.blanks+2,'at most played plus two traded cards are new');}check(g.deadline-t>=10000,'deal screen lasts 10 seconds');}
   continue;
  }
  if(phase==='result'){cmd(host,'advance','skip');continue;}
  tick();
 }
 for(let i=0;i<20&&g.done&&g.ceremonyReady===false;i++)tick();
 check(g.done,'match finished');check(records.length===1,'one record');
 const rec=records[0],game=p=>p.stats.winningsPence-(p.stats.awardBonusPence||0)-(p.stats.participationPence||0);check(rec.winnerIds.every(id=>game(rec.players.find(p=>p.id===id))===Math.max(...rec.players.map(game))),'champion by game cash, before award bonuses');
 for(const p of rec.players){const st=p.stats;check(st.participationPence===(p.bot?0:Math.max(0,30000-game(p))),'participation is an exact human-only floor');if(!p.bot)check(st.winningsPence-(st.awardBonusPence||0)>=30000,'human gets at least £300 before awards');else check(!st.awardBonusPence,'bots get no award bonus');}check(rec.awards.every(a=>a.recipientIds.every(id=>!rec.players.find(p=>p.id===id).bot)),'no bot or Rando receives end awards');check(summarizeCards(records).played===1,'stats');check(lucky.length<=1,'at most one Mystery Box per match');check(lucky.every(id=>!g.players.find(p=>p.id===id).bot),'Mystery Box goes to a person');
 e.tick();check(records.length===1,'no duplicate record');e.stop();check(!e.active(),'cleanup');
 for(const x of ['£NaN','undefined card'])for(const role of [tv,host])check(!JSON.stringify(e.view?.(role,true)||'').includes(x),'no broken text after stop');
}
for(const n of [3,4,5,6,7,8])for(const pack of ['general','christmas','mixed']){
 for(const pattern of ['spread','tie','none'])test('rounds '+pattern+' '+n+' '+pack,()=>run({n,pack,pattern,own:n%2===1,rando:n<8&&pattern==='spread'}));
 test('target',()=>run({n,pack,mode:'target'}));
 test('no script',()=>run({n,pack,withScript:false,howTo:false}));
}
test('six players, three joint winners',()=>run({n:6,pack:'general',pattern:'threeway'}));
test('Rando wins rounds but cannot win awards',()=>run({n:5,pack:'general',pattern:'rando',rando:true}));
test('invalid player counts',()=>{for(const k of [0,1,2,9]){const e=createCardsEngine({schedule:()=>1,cancel:()=>{}});rejects(()=>e.start(Array.from({length:k},(_,i)=>({id:'p'+i,contestant:true,online:true})),{adultConfirmed:true}),'invalid count');}});
test('private pack loader',()=>{
 check(loadCardsPacks('/nonexistent/cards-private-packs.json').source==='demo','missing file uses demo deck');
 let logged=0;check(loadCardsPacks('x',{read:()=>'{bad',log:()=>logged++}).source==='demo'&&logged===1,'broken file is reported');
 check(loadCardsPacks('x',{read:()=>JSON.stringify({general:demoCardsBank.general}),log:()=>logged++}).source==='demo'&&logged===2,'incomplete file is reported');
 const pack=JSON.stringify({general:demoCardsBank.general,christmas:demoCardsBank.christmas}),loaded=loadCardsPacks('x',{read:()=>pack});check(loaded.source==='private'&&loaded.bank.mixed.questions.length>=loaded.bank.general.questions.length,'valid file loads with a mixed deck');
 const bad=JSON.parse(pack);bad.general.questions.push('Unclassified ____.');check(cardsBankFrom(bad)===null,'unclassified questions are refused');
});
console.log(JSON.stringify({assertions,scenarios,failures},null,1));
if(failures.length)process.exitCode=1;
