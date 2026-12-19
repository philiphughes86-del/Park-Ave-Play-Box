'use strict';
const {randomBytes}=require('node:crypto');
const {createDeck}=require('./lost-content');
const D=require('../../dialogue/lost');
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const guide=[
 {title:'Read it aloud',body:'One decoder reads the scrambled phrase aloud. Say the real phrase when you hear it.',visual:'<div class="guide-bank">Ache Wick Cup Puff Tea</div>'},
 {title:'Everyone agrees',body:'The opposing team has the answer on their phones. Each judge taps Got It only when the decoder says it correctly.',visual:'<div class="guide-bank">✓ + ✓ = Next card</div>'},
 {title:'Keep going',body:'Try as many cards as possible in your timed turn. Pass if you get stuck. Each correct phrase earns £100 for the team.',visual:'<div class="guide-bank">60s · £100 per correct</div>'},
 {title:'Swap sides',body:'Both teams take equal turns and rotate their decoder. Team cash is split between its members. Highest score wins.',visual:'<div class="guide-bank">Team A ↔ Team B</div>'}
];
function createLostLan({now=Date.now,rng=Math.random,fast=false,onChange=()=>{},chooseVoice=()=>null,onResult=()=>{},deck=createDeck([],null,rng)}={}){
 let s=null,source=null;
 const notify=()=>onChange(),active=()=>!!s;
 const decoder=()=>s.teams[s.side].members[s.decoders[s.side]%s.teams[s.side].members.length];
 const judges=()=>s.teams[1-s.side].members;
 function cue(id){
  const line=D.lines.find(x=>x.id===id);
  if(!line){s.cues=[];return 0}
  let clip=null;if(s.settings.voice)try{clip=chooseVoice(line.text,{slot:1,fallback:[line.id]})}catch{}
  s.cues=[{id:++s.cueSeq,text:line.text,slot:1,speak:true,preparedOnly:true,...(clip?.bank?clip:{bank:false}),speaker:D.presenter}];
  return fast||!s.settings.voice?0:Math.min(8000,clip?.bank?Math.max(600,(clip.duration||0)+150):700);
 }
 function phase(name,ms=0,line=null){s.phase=name;s.serial++;const dwell=cue(line);s.deadline=ms?now()+ms+dwell:0;s.actionAt=now()+dwell;s.voiceGate=dwell>0;notify()}
 function start(players,config={}){
  if(s)fail('Lost in Translation is already running.');
  if(!Array.isArray(players)||players.length<2||players.length>8||players.every(p=>p.bot)||new Set(players.map(p=>p.id)).size!==players.length)fail('Lost in Translation needs 2–8 contestants, including at least one human.',400);
  const botPractice=players.some(p=>p.bot);
  const seconds=[30,45,60,90].includes(config.seconds)?config.seconds:60;let rounds=[1,2,3,4].includes(config.rounds)?config.rounds:3;
  let ids=config.teams;if(!Array.isArray(ids))ids=[players.filter((_,i)=>i%2===0).map(p=>p.id),players.filter((_,i)=>i%2===1).map(p=>p.id)];
  if(ids.length!==2||ids.some(t=>!Array.isArray(t)||!t.length)||Math.abs(ids[0].length-ids[1].length)>1||ids.flat().length!==players.length||new Set(ids.flat()).size!==players.length||ids.flat().some(id=>!players.some(p=>p.id===id)))fail('Choose two balanced, non-empty teams of unique contestants.',400);
  rounds=Math.max(rounds,...ids.map(t=>t.length));
  const pack=botPractice?'demo':config.pack||'demo',difficulty=['mixed','1','2','3'].includes(String(config.difficulty))?String(config.difficulty):'mixed';
  source=deck.open(pack,difficulty);
  if(source.adult&&config.adultConfirmed!==true)fail('Confirm adults-only content before starting.',403);
  s={id:randomBytes(12).toString('hex'),phase:'ready',serial:0,side:0,round:0,decoders:[0,0],teams:ids.map((t,i)=>({id:i,name:i?'Team Blue':'Team Coral',members:t.map(id=>{const p=players.find(x=>x.id===id);return {id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,profileId:p.profileId,bot:!!p.bot}}),correct:0})),stats:Object.fromEntries(players.map(p=>[p.id,{decoded:0,passes:0,turns:0,fastestMs:null,bestTurn:0,confirmations:0}])),settings:{pack,botPractice,contentMode:pack==='demo'?'demo':'full',seconds,rounds,difficulty,voice:config.voice!==false,music:config.music!==false,sound:config.sound!==false,showHowTo:config.showHowTo===true},card:null,testRevealed:false,votes:[],cardAt:0,turnCorrect:0,turnPassed:0,deadline:0,paused:false,remaining:0,actionAt:0,cues:[],cueSeq:0,guidePage:0,exhausted:false,completed:false};
  phase(s.settings.showHowTo?'guide':'ready',0,s.settings.showHowTo?'welcome-guide':'welcome');return s.id;
 }
 function pull(){
  s.card=source.draw();s.testRevealed=false;s.votes=[];s.cardAt=now();s.serial++;
  if(!s.card){s.exhausted=true;endTurn();return false}
  notify();return true;
 }
 function beginTurn(){
  s.turnCorrect=0;s.turnPassed=0;s.stats[decoder().id].turns++;phase('play',s.settings.seconds*1000);pull();
 }
 function endTurn(){
  const d=s.stats[decoder().id];d.bestTurn=Math.max(d.bestTurn,s.turnCorrect);s.votes=[];s.card=null;
  phase('turnEnd',0,!s.turnCorrect?'round-end-none':(s.round+s.side)%2===0?'round-end':'round-end-2');
 }
 function advance(){
  if(s.exhausted){finish(false);return}
  s.decoders[s.side]++;
  if(s.side===1){s.round++;if(s.round>=s.settings.rounds){finish(true);return}}
  s.side=1-s.side;phase('ready',0,['ready','ready-2','ready-3'][(s.round*2+s.side)%3]);
 }
 function finish(completed){
  s.completed=completed;s.card=null;s.votes=[];s.paused=false;phase('done',0,!completed?'closing':s.teams[0].correct===s.teams[1].correct?'tie':'winner');
  record();
 }
 // Family record once per match. Glory needs a full private pack, played to the end, with no bots; a tie gives nobody a win.
 function record(){if(s.recorded)return;s.recorded=true;const r=result();try{onResult({...r,winnerIds:r.teamWinner===null?[]:r.winnerIds,players:r.players.map(({bloobie,...p})=>p)})}catch(e){console.error('Lost in Translation result failed',e.message)}}
 function tick(){if(!s||s.paused)return;if(s.voiceGate&&now()>=s.actionAt){s.voiceGate=false;notify()}if(s.phase==='play'&&now()>=s.deadline)endTurn()}
 function correctCard(){const d=s.stats[decoder().id],elapsed=Math.max(0,now()-s.cardAt);d.decoded++;d.fastestMs=d.fastestMs===null?elapsed:Math.min(d.fastestMs,elapsed);s.teams[s.side].correct++;s.turnCorrect++;pull()}
 function passCard(){s.turnPassed++;s.stats[decoder().id].passes++;pull()}
 function command(m,c={}){
  if(!s||c.matchId!==s.id||m.role==='tv')fail('That match has changed.',403);
  tick();
  const host=m.role==='host';
  if(c.type==='finishEarly'){if(!host)fail('Host only.',403);if(s.phase!=='done')finish(false);return}
  if(c.type==='lostPause'){
   if(!host||s.phase==='done')fail('Host only.',403);
   if(!!c.value===s.paused)return;
   if(c.value){s.remaining=s.deadline?Math.max(0,s.deadline-now()):0;s.actionRemaining=Math.max(0,s.actionAt-now());s.pausedAt=now()}
   else{s.deadline=s.remaining?now()+s.remaining:0;s.actionAt=now()+s.actionRemaining;s.cardAt+=now()-s.pausedAt}
   s.paused=!!c.value;s.serial++;notify();return;
  }
  if(s.paused||c.serial!==s.serial||c.phase!==s.phase||now()<s.actionAt)fail('That card or turn has changed.',403);
  if(c.type==='lostGuide'&&s.phase==='guide'&&host){
   if(c.value==='skip'||c.value==='next'&&s.guidePage===guide.length-1){phase('ready',0,'ready');return}
   if(c.value==='next')s.guidePage++;else if(c.value==='back')s.guidePage=Math.max(0,s.guidePage-1);else fail('Unknown guide action.');
   s.serial++;const dwell=cue('guide-'+(s.guidePage+1));s.actionAt=now()+dwell;s.voiceGate=dwell>0;notify();return;
  }
  if(c.type==='lostBegin'&&s.phase==='ready'&&host){beginTurn();return}
  if(c.type==='lostAdvance'&&s.phase==='turnEnd'&&host){advance();return}
  if(s.phase!=='play'||now()>=s.deadline||!s.card)fail('That turn is over.');
  // Development practice can be adjudicated by the real host, never by a bot or another phone.
  if(['lostTestReveal','lostTestCorrect','lostTestPass'].includes(c.type)){
   if(!host||!s.settings.botPractice)fail('Host bot practice only.',403);
   if(c.type==='lostTestReveal'){if(!s.testRevealed){s.testRevealed=true;notify()}return}
   if(c.type==='lostTestPass'){passCard();return}
   if(!s.testRevealed)fail('Reveal the answer first.',403);
   correctCard();return;
  }
  if(c.type==='lostPass'&&m.id===decoder().id){passCard();return}
  if(c.type==='lostGotIt'&&!(host&&s.settings.botPractice)&&judges().some(p=>p.id===m.id&&!p.bot)){
   if(s.votes.includes(m.id))return;
   s.votes.push(m.id);s.stats[m.id].confirmations++;
   if(s.votes.length===judges().length){
    correctCard();
   }else notify();return;
  }
  fail('Only an opposing judge can confirm; only the decoder can pass.',403);
 }
 function result(){
  const best=Math.max(...s.teams.map(t=>t.correct)),winnerIds=s.teams.filter(t=>t.correct===best).flatMap(t=>t.members.map(m=>m.id));
  return {gameId:'lost',matchId:s.id,mode:'teams',pack:s.settings.pack,contentMode:s.settings.contentMode,gloryEligible:!s.settings.botPractice&&s.completed&&s.settings.contentMode==='full',winnerIds,teamWinner:s.teams[0].correct===s.teams[1].correct?null:(s.teams[0].correct>s.teams[1].correct?0:1),teamScores:s.teams.map(t=>t.correct),awards:[],players:s.teams.flatMap(t=>t.members.map((p,i)=>({...p,team:t.id,stats:{...s.stats[p.id],winningsPence:Math.floor(t.correct*10000/t.members.length)+(i<t.correct*10000%t.members.length?1:0)}})))};
 }
 function view(m,hasTV=true){
  if(!s)return null;
  const tv=m.role==='tv',side=s.teams.findIndex(t=>t.members.some(p=>p.id===m.id)),judge=!tv&&side===1-s.side&&s.phase==='play',isDecoder=!tv&&m.id===decoder().id&&s.phase==='play',valid=!s.paused&&now()>=s.actionAt&&s.phase==='play'&&now()<s.deadline,testHost=m.role==='host'&&s.settings.botPractice;
  return {id:s.id,gameId:'lost',phase:s.phase,serial:s.serial,round:s.round,done:s.phase==='done',paused:s.paused,mainScreen:tv,playerIndex:side,deadline:s.paused?0:s.deadline,remaining:s.paused?s.remaining:0,settings:{...s.settings},actionWindow:valid&&(testHost||isDecoder||judge&&!s.votes.includes(m.id))?s.id+':'+s.serial:null,cues:tv?s.cues:[],cueSeq:s.cueSeq,lost:{teams:s.teams.map(t=>({id:t.id,name:t.name,correct:t.correct,members:t.members.map(p=>({id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,bot:p.bot}))})),side:s.side,decoder:{id:decoder().id,name:decoder().name,bot:decoder().bot},clue:s.phase==='play'?s.card?.clue:null,category:s.phase==='play'?s.card?.category:null,...((judge&&!testHost||testHost&&s.phase==='play'&&s.testRevealed)?{answer:s.card?.answer}:{}),testHost,testRevealed:testHost&&s.phase==='play'&&s.testRevealed,judge,isDecoder,voted:judge&&s.votes.includes(m.id),confirmed:s.votes.length,required:judges().length,turnCorrect:s.turnCorrect,turnPassed:s.turnPassed,host:m.role==='host',guidePage:s.guidePage,exhausted:s.exhausted,canHostAct:m.role==='host'&&!s.paused&&now()>=s.actionAt},...(s.phase==='done'?{ceremonyReady:true,ceremonyResult:result()}:{} )};
 }
 // Saves are deliberately disabled in this isolated first pass: server-only deck cursor and
 // persisted usage must be restored atomically before implementing resume.
 return {active,start,tick,command,view,stop:()=>{s=null;source=null},packSummary:deck.summary,checkpoint:()=>null};
}
module.exports={createLostLan,guide};
