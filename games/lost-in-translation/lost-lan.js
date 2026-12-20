'use strict';
// Lost in Translation 0.2 — show format agreed with Phil on 19 December 2026.
// Round 1 Team Up: one decoder reads nonsense words aloud, their own team shouts guesses, every opposing judge confirms.
// Round 2 Pass the Mic: inside the reading team one player reads to the next, then the guesser becomes the reader.
// Final Showdown: everyone sees the clue and races to buzz; the buzzer types the answer on their phone within the buzz timeout.
// Wrong typed answers appear on the TV and lock that team out of the clue. Sheila never reads a clue; she reacts after
// correct answers, explains rules and fills the gaps between turns.
const {randomBytes}=require('node:crypto');
const {createDeck,matchesAnswer}=require('./lost-content');
const D=require('../../dialogue/lost');
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const STAGES=Object.freeze({teamup:{title:'Team Up',value:10000},mic:{title:'Pass the Mic',value:20000},showdown:{title:'Showdown',value:30000}});
const PLAN=Object.freeze(['teamup','mic','showdown']);
const STREAK_BONUS=5000,AWARD_BONUS=2500,GOLDEN_CHANCE=1/6;
const SD_CLUE_MS=30000,SD_BUZZ_MS=20000,SD_REVEAL_MS=6000,SD_RESUME_MIN_MS=8000;
const MIN_PLAYERS=4,MAX_PLAYERS=8;
const guide=[
 {title:'Team Up',body:'One decoder reads the nonsense words on their phone aloud. Their own team shouts out the real phrase. The other team judges: every judge taps Got It.',visual:'<div class="guide-bank">Ache Wick Cup Puff Tea</div>'},
 {title:'Pass the Mic',body:'Worth double. One teammate reads to the next, then the mic passes on, so everyone reads and everyone guesses.',visual:'<div class="guide-bank">🎤 → 👂 → 🎤</div>'},
 {title:'Bonuses',body:'A Golden Phrase is worth double. Three in a row earns a £50 streak bonus. Sheila’s Hint shows the first word but halves the value.',visual:'<div class="guide-bank">★ 🔥 💡</div>'},
 {title:'Showdown',body:'Everyone sees the clue. Buzz, then type the answer. A wrong answer goes up on the TV and locks your team out. Most cash wins.',visual:'<div class="guide-bank">🔔 £300 a clue</div>'}
];
const words=t=>String(t||'').trim().split(/\s+/).filter(Boolean);
// Survey's payout floor (Phil, 20 Dec; same as Fortune Wheel): for a full game every human gets £50 per human above two,
// a £300 minimum and, on a sole winning side, at least £50 more than the best losing human. Bots and early finishes get none.
function floorPayouts(rows,winnerSide,endedEarly){const humans=rows.filter(r=>!r.bot),count=endedEarly?0:Math.max(0,humans.length-2)*5000;
 for(const r of rows){const st=r.stats;st.playerCountBonusPence=r.bot||endedEarly?0:count;st.participationPence=endedEarly||r.bot?0:Math.max(0,30000-st.gameCashPence-st.playerCountBonusPence);st.winnerBonusPence=0;}
 const base=st=>st.gameCashPence+st.playerCountBonusPence+st.participationPence;
 if(!endedEarly&&winnerSide!=null){const losingMax=Math.max(30000,...humans.filter(r=>r.side!==winnerSide).map(r=>base(r.stats)));for(const r of humans.filter(r=>r.side===winnerSide))r.stats.winnerBonusPence=Math.max(0,losingMax+5000-base(r.stats));}
 for(const r of rows){const st=r.stats;st.gameBonusPence=st.playerCountBonusPence+st.participationPence+st.winnerBonusPence;st.winningsPence=base(st)+st.winnerBonusPence+st.awardBonusPence;}
 return rows;}
function createLostLan({now=Date.now,rng=Math.random,fast=false,onChange=()=>{},chooseVoice=()=>null,onResult=()=>{},deck=createDeck([],null,rng)}={}){
 let s=null,source=null;
 const notify=()=>onChange(),active=()=>!!s;
 const stageKey=()=>PLAN[s.stage];
 const team=()=>s.teams[s.side];
 const seat=k=>{const t=team().members;return t[((s.decoders[s.side]+k)%t.length+t.length)%t.length]};
 const decoder=()=>seat(stageKey()==='mic'?s.cardIndex:0);
 const guesser=()=>stageKey()==='mic'?seat(s.cardIndex+1):null;
 const judges=()=>s.teams[1-s.side].members;
 const teamOf=id=>s.teams.findIndex(t=>t.members.some(p=>p.id===id));
 const findPlayer=id=>s.teams.flatMap(t=>t.members).find(p=>p.id===id);
 function makeCue(id){
  const line=D.lines.find(x=>x.id===id);
  if(!line)return {cue:null,dwell:0};
  let clip=null;if(s.settings.voice)try{clip=chooseVoice(line.text,{slot:1,fallback:[line.id]})}catch{}
  return {cue:{id:++s.cueSeq,line:line.id,text:line.text,slot:1,speak:true,preparedOnly:true,...(clip?.bank?clip:{bank:false}),speaker:D.presenter},dwell:fast||!s.settings.voice?0:Math.min(8000,clip?.bank?Math.max(600,(clip.duration||0)+150):700)};
 }
 function cue(id){const c=makeCue(id);s.cues=c.cue?[c.cue]:[];return c.dwell}
 // Reactions during a timed turn: spoken over play, never gate actions and never contain clue or answer text.
 function say(id){const c=makeCue(id);if(c.cue)s.cues=[c.cue]}
 function phase(name,ms=0,line=null){s.phase=name;s.serial++;const dwell=cue(line);s.deadline=ms?now()+ms+dwell:0;s.actionAt=now()+dwell;s.voiceGate=dwell>0;notify()}
 function start(players,config={}){
  if(s)fail('Lost in Translation is already running.');
  if(!Array.isArray(players)||players.length<MIN_PLAYERS||players.length>MAX_PLAYERS||players.every(p=>p.bot)||new Set(players.map(p=>p.id)).size!==players.length)fail('Lost in Translation needs 4–8 contestants, including at least one human.',400);
  const botPractice=players.some(p=>p.bot);
  const seconds=[30,45,60,90].includes(config.seconds)?config.seconds:60;
  let ids=config.teams;if(!Array.isArray(ids))ids=[players.filter((_,i)=>i%2===0).map(p=>p.id),players.filter((_,i)=>i%2===1).map(p=>p.id)];
  if(ids.length!==2||ids.some(t=>!Array.isArray(t)||t.length<2)||Math.abs(ids[0].length-ids[1].length)>1||ids.flat().length!==players.length||new Set(ids.flat()).size!==players.length||ids.flat().some(id=>!players.some(p=>p.id===id)))fail('Choose two balanced teams of at least two contestants.',400);
  // Team Up turns per team: an explicit 1–4, or everyone decodes once (the default).
  const rounds=[1,2,3,4].includes(config.rounds)?config.rounds:Math.max(...ids.map(t=>t.length));
  const showdown=[5,7].includes(config.showdown)?config.showdown:7;
  const pack=botPractice?'demo':config.pack||'demo',difficulty=['mixed','1','2','3'].includes(String(config.difficulty))?String(config.difficulty):'mixed';
  source=deck.open(pack,difficulty);
  if(source.adult&&config.adultConfirmed!==true)fail('Confirm adults-only content before starting.',403);
  s={id:randomBytes(12).toString('hex'),phase:'ready',serial:0,stage:0,stageTurn:0,side:0,decoders:[0,0],
   teams:ids.map((t,i)=>({id:i,name:i?'Team Blue':'Team Coral',bank:0,correct:0,members:t.map(id=>{const p=players.find(x=>x.id===id);return {id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,profileId:p.profileId,bot:!!p.bot}})})),
   stats:Object.fromEntries(players.map(p=>[p.id,{decoded:0,heard:0,passes:0,turns:0,fastestMs:null,bestTurn:0,bestStreak:0,confirmations:0,hints:0,golden:0,buzzWins:0,wrongBuzzes:0}])),
   settings:{pack,botPractice,contentMode:pack==='demo'?'demo':'full',seconds,rounds,showdown,difficulty,hints:config.hints!==false,golden:config.golden!==false,voice:config.voice!==false,music:config.music!==false,sound:config.sound!==false,showHowTo:config.showHowTo===true},
   card:null,cardIndex:0,golden:false,hinted:false,goldenUsed:false,hintUsed:false,streak:0,turnCards:[],last:null,turnBank:0,
   testRevealed:false,votes:[],cardAt:0,turnCorrect:0,turnPassed:0,deadline:0,paused:false,remaining:0,actionAt:0,cues:[],cueSeq:0,guidePage:0,exhausted:false,completed:false,sd:null};
  phase(s.settings.showHowTo?'guide':'plan',0,s.settings.showHowTo?'welcome-guide':'welcome');return s.id;
 }
 const stageTurns=()=>stageKey()==='teamup'?s.settings.rounds:1;
 const turnSide=()=>(s.stage+s.stageTurn)%2;
 function value(){const base=STAGES[stageKey()].value;return Math.round(base*(s.golden?2:1)/(s.hinted?2:1))}
 function pull(){
  s.card=source.draw();s.testRevealed=false;s.votes=[];s.cardAt=now();s.hinted=false;s.serial++;
  s.golden=!!s.card&&s.settings.golden&&!s.goldenUsed&&rng()<GOLDEN_CHANCE;if(s.golden)s.goldenUsed=true;
  if(!s.card){s.exhausted=true;endTurn();return false}
  notify();return true;
 }
 function record(result,amount=0,bonus=0){
  const c=s.card;if(!c)return;
  s.last={clue:c.clue,answer:c.answer,category:c.category,result,value:amount,bonus,golden:s.golden,hinted:s.hinted,reader:decoder().name,guesser:guesser()?.name||null};
  s.turnCards.push(s.last);
 }
 function beginTurn(){
  s.turnCorrect=0;s.turnPassed=0;s.turnBank=0;s.turnCards=[];s.last=null;s.streak=0;s.cardIndex=0;s.goldenUsed=false;s.hintUsed=false;
  s.stats[decoder().id].turns++;phase('play',s.settings.seconds*1000);pull();
 }
 function endTurn(){
  if(s.card)record('timeout');
  const d=s.stats[decoder().id];d.bestTurn=Math.max(d.bestTurn,s.turnCorrect);s.votes=[];s.card=null;s.golden=false;s.hinted=false;
  phase('turnEnd',0,!s.turnCorrect?'round-end-none':s.stageTurn%2===0?'round-end':'round-end-2');
 }
 function readyLine(){if(stageKey()==='mic')return 'ready-mic';return ['ready','ready-2','ready-3'][s.stageTurn%3]}
 function nextStage(){
  s.stage++;s.stageTurn=0;s.side=turnSide();
  if(s.stage>=PLAN.length){finish(true);return}
  phase('plan',0,'round-'+stageKey());
 }
 function advance(){
  if(s.exhausted){finish(false);return}
  if(s.phase==='plan'){
   if(stageKey()==='showdown'){s.sd={index:-1,total:s.settings.showdown,card:null,locked:[],wrongs:[],buzz:null,clueLeft:0,result:null};sdNext();return}
   s.side=turnSide();phase('ready',0,readyLine());return;
  }
  s.decoders[s.side]+=stageKey()==='mic'?s.cardIndex+1:1;
  s.stageTurn++;
  if(s.stageTurn>=stageTurns()*2){nextStage();return}
  s.side=turnSide();phase('ready',0,readyLine());
 }
 // ---- Showdown ----
 function sdNext(){
  const sd=s.sd;sd.index++;
  if(sd.index>=sd.total){finish(true);return}
  const card=source.draw();
  if(!card){s.exhausted=true;finish(false);return}
  Object.assign(sd,{card,locked:[],wrongs:[],buzz:null,clueLeft:0,result:null});
  phase('sdClue',SD_CLUE_MS);
 }
 function sdReveal(winnerId){
  const sd=s.sd,side=winnerId?teamOf(winnerId):-1,amount=winnerId?STAGES.showdown.value:0;
  if(winnerId){s.teams[side].bank+=amount;s.teams[side].correct++;s.stats[winnerId].buzzWins++;}
  sd.result={winnerId:winnerId||null,winnerName:winnerId?findPlayer(winnerId).name:null,team:side,clue:sd.card.clue,answer:sd.card.answer,category:sd.card.category,value:amount};
  sd.buzz=null;phase('sdReveal',SD_REVEAL_MS,winnerId?'sd-correct':'sd-nobody');
 }
 function sdWrong(text){
  const sd=s.sd,b=sd.buzz;
  sd.wrongs.push({id:b.id,name:b.name,team:b.team,text:text==null?null:String(text).slice(0,100)});
  s.stats[b.id].wrongBuzzes++;sd.locked.push(b.team);sd.buzz=null;
  if(sd.locked.length>=2){sdReveal(null);return}
  s.phase='sdClue';s.serial++;s.deadline=now()+Math.max(sd.clueLeft,SD_RESUME_MIN_MS);s.actionAt=now();s.voiceGate=false;say(text==null?'sd-timeout':'sd-wrong');notify();
 }
 function finish(completed){
  s.completed=completed;s.card=null;s.votes=[];s.paused=false;s.golden=false;
  const [a,b]=s.teams;phase('done',0,!completed?'closing':a.bank===b.bank?'tie':'winner');
  recordResult();
 }
 // Family record once per match. Glory needs a full private pack, played to the end, with no bots; a tie gives nobody a win.
 function recordResult(){if(s.recorded)return;s.recorded=true;const r=result();try{onResult({...r,winnerIds:r.teamWinner===null?[]:r.winnerIds,players:r.players.map(({bloobie,...p})=>p)})}catch(e){console.error('Lost in Translation result failed',e.message)}}
 function tick(){
  if(!s||s.paused)return;
  if(s.voiceGate&&now()>=s.actionAt){s.voiceGate=false;notify()}
  if(!s.deadline||now()<s.deadline)return;
  if(s.phase==='play')endTurn();
  else if(s.phase==='sdClue')sdReveal(null);
  else if(s.phase==='sdBuzz')sdWrong(null);
  else if(s.phase==='sdReveal')sdNext();
 }
 function correctCard(){
  const reader=decoder(),d=s.stats[reader.id],elapsed=Math.max(0,now()-s.cardAt),amount=value();
  s.streak++;const bonus=s.streak%3===0?STREAK_BONUS:0;
  d.decoded++;d.fastestMs=d.fastestMs===null?elapsed:Math.min(d.fastestMs,elapsed);d.bestStreak=Math.max(d.bestStreak,s.streak);if(s.golden)d.golden++;
  const g=guesser();if(g)s.stats[g.id].heard++;
  team().bank+=amount+bonus;team().correct++;s.turnCorrect++;s.turnBank+=amount+bonus;
  record('correct',amount,bonus);
  say(s.golden?'golden-1':bonus?'streak-1':'correct-'+(1+(s.turnCorrect-1)%6));
  s.cardIndex++;pull();
 }
 function passCard(){s.turnPassed++;s.streak=0;s.stats[decoder().id].passes++;record('pass');s.cardIndex++;pull()}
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
  // Several phones race for the buzzer: a late press is simply too late, not an error.
  if(c.type==='lostBuzz'&&!s.paused&&s.phase!=='sdClue'&&s.sd)return;
  if(s.paused||c.serial!==s.serial||c.phase!==s.phase||now()<s.actionAt)fail('That card or turn has changed.',403);
  if(c.type==='lostGuide'&&s.phase==='guide'&&host){
   if(c.value==='skip'||c.value==='next'&&s.guidePage===guide.length-1){phase('plan',0,'round-teamup');return}
   if(c.value==='next')s.guidePage++;else if(c.value==='back')s.guidePage=Math.max(0,s.guidePage-1);else fail('Unknown guide action.');
   s.serial++;const dwell=cue('guide-'+(s.guidePage+1));s.actionAt=now()+dwell;s.voiceGate=dwell>0;notify();return;
  }
  if(c.type==='lostAdvance'&&host&&['plan','turnEnd'].includes(s.phase)){advance();return}
  if(c.type==='lostAdvance'&&host&&s.phase==='sdReveal'){sdNext();return}
  if(c.type==='lostBegin'&&s.phase==='ready'&&host){beginTurn();return}
  if(c.type==='lostBuzz'&&s.phase==='sdClue'){
   const side=teamOf(m.id),p=findPlayer(m.id);
   if(side<0||!p||p.bot)fail('Only contestants can buzz.',403);
   if(s.sd.locked.includes(side))fail('Your team is locked out of this clue.',403);
   s.sd.clueLeft=Math.max(0,s.deadline-now());s.sd.buzz={id:p.id,name:p.name,team:side};
   s.phase='sdBuzz';s.serial++;s.deadline=now()+SD_BUZZ_MS;s.actionAt=now();s.voiceGate=false;say('sd-buzz');notify();return;
  }
  if(c.type==='lostAnswer'&&s.phase==='sdBuzz'){
   if(s.sd.buzz?.id!==m.id)fail('Only the player who buzzed can answer.',403);
   const text=typeof c.value==='string'?c.value.trim().slice(0,100):'';
   if(!text)fail('Type your answer first.',400);
   if(matchesAnswer(text,s.sd.card))sdReveal(m.id);else sdWrong(text);return;
  }
  if(s.phase!=='play'||now()>=s.deadline||!s.card)fail('That turn is over.');
  // Development practice can be adjudicated by the real host, never by a bot or another phone.
  if(['lostTestReveal','lostTestCorrect','lostTestPass'].includes(c.type)){
   if(!host||!s.settings.botPractice)fail('Host bot practice only.',403);
   if(c.type==='lostTestReveal'){if(!s.testRevealed){s.testRevealed=true;notify()}return}
   if(c.type==='lostTestPass'){passCard();return}
   if(!s.testRevealed)fail('Reveal the answer first.',403);
   correctCard();return;
  }
  if(c.type==='lostHint'&&(m.id===decoder().id||host&&s.settings.botPractice&&decoder().bot)){
   if(!s.settings.hints)fail('Hints are switched off.',403);
   if(s.hintUsed)fail('Sheila’s Hint is used for this turn.',403);
   s.hinted=true;s.hintUsed=true;s.stats[decoder().id].hints++;say('hint');notify();return;
  }
  if(c.type==='lostPass'&&m.id===decoder().id){passCard();return}
  if(c.type==='lostGotIt'&&!(host&&s.settings.botPractice)&&judges().some(p=>p.id===m.id&&!p.bot)){
   if(s.votes.includes(m.id))return;
   s.votes.push(m.id);s.stats[m.id].confirmations++;
   if(s.votes.length===judges().length)correctCard();else notify();
   return;
  }
  fail('Only an opposing judge can confirm; only the decoder can pass.',403);
 }
 function awards(players){
  const humans=players.filter(p=>!p.bot),st=id=>s.stats[id];
  const specs=[['Silver Tongue','🗣️',p=>st(p.id).decoded,' phrases read'],['Quick Draw','🔔',p=>st(p.id).buzzWins,' Showdown wins'],['Hot Streak','🔥',p=>st(p.id).bestStreak>=3?st(p.id).bestStreak:0,' in a row'],['Sharp Ears','👂',p=>st(p.id).heard,' heard in Pass the Mic']];
  const out=[];
  for(const [title,icon,metric,unit] of specs){const best=Math.max(0,...humans.map(metric));if(!best)continue;const ids=humans.filter(p=>metric(p)===best).map(p=>p.id);out.push({title,icon,value:best,unit,bonusPence:AWARD_BONUS,recipientIds:ids,recipients:ids.map(id=>findPlayer(id).name)});}
  const timed=humans.filter(p=>st(p.id).fastestMs!==null);
  if(timed.length&&out.length<3){const best=Math.min(...timed.map(p=>st(p.id).fastestMs)),ids=timed.filter(p=>st(p.id).fastestMs===best).map(p=>p.id);out.push({title:'Lightning Decoder',icon:'⚡',value:Math.round(best/100)/10,unit:'s fastest',bonusPence:AWARD_BONUS,recipientIds:ids,recipients:ids.map(id=>findPlayer(id).name)});}
  return out.slice(0,3);
 }
 function result(){
  const [a,b]=s.teams,tie=a.bank===b.bank,winTeam=tie?null:(a.bank>b.bank?0:1);
  const winnerIds=s.teams.filter(t=>tie||t.id===winTeam).flatMap(t=>t.members.map(m=>m.id));
  const players=s.teams.flatMap(t=>t.members.map((p,i)=>({...p,team:t.id})));
  const list=s.completed?awards(players):[];
  return {gameId:'lost',matchId:s.id,mode:'teams',pack:s.settings.pack,contentMode:s.settings.contentMode,gloryEligible:!s.settings.botPractice&&s.completed&&s.settings.contentMode==='full',winnerIds,teamWinner:winTeam,teamScores:s.teams.map(t=>Math.round(t.bank/100)),teamCorrect:s.teams.map(t=>t.correct),awards:list,
   players:floorPayouts(players.map(p=>{const t=s.teams[p.team],i=t.members.findIndex(x=>x.id===p.id),share=Math.floor(t.bank/t.members.length)+(i<t.bank%t.members.length?1:0),award=list.filter(x=>x.recipientIds.includes(p.id)).length*AWARD_BONUS;return {...p,side:p.team,stats:{...s.stats[p.id],teamCashPence:share,gameCashPence:share,awardBonusPence:award}}}),winTeam,!s.completed).map(({side,...p})=>p)};
 }
 function view(m,hasTV=true){
  if(!s)return null;
  const tv=m.role==='tv',side=s.teams.findIndex(t=>t.members.some(p=>p.id===m.id)),play=s.phase==='play',key=stageKey()||'showdown';
  const testHost=m.role==='host'&&s.settings.botPractice;
  const reader=s.phase==='done'||!s.teams[s.side]?null:decoder(),listener=play?guesser():null;
  const judge=!tv&&play&&side===1-s.side,isDecoder=!tv&&play&&m.id===reader?.id,isGuesser=!tv&&play&&m.id===listener?.id;
  const teammate=!tv&&play&&side===s.side&&!isDecoder;
  const open=!s.paused&&now()>=s.actionAt&&now()<(s.deadline||Infinity);
  const valid=open&&play;
  const seesClue=play&&(isDecoder||judge||testHost&&!tv);
  const seesAnswer=play&&(judge&&!testHost||testHost&&s.testRevealed);
  const sd=s.sd&&['sdClue','sdBuzz','sdReveal'].includes(s.phase)?s.sd:null;
  const canBuzz=!!sd&&s.phase==='sdClue'&&open&&side>=0&&!findPlayer(m.id)?.bot&&!sd.locked.includes(side);
  const isBuzzer=!!sd&&s.phase==='sdBuzz'&&sd.buzz?.id===m.id;
  const hint=play&&s.hinted&&s.card&&(tv||side===s.side||judge||testHost)?{words:words(s.card.answer).length,first:words(s.card.answer)[0]}:null;
  let actionWindow=null;
  if(valid&&(testHost||isDecoder||judge&&!s.votes.includes(m.id)))actionWindow=s.id+':'+s.serial;
  if(canBuzz||isBuzzer&&open)actionWindow=s.id+':'+s.serial;
  return {id:s.id,gameId:'lost',phase:s.phase,serial:s.serial,round:s.stage,done:s.phase==='done',paused:s.paused,mainScreen:tv,playerIndex:side,deadline:s.paused?0:s.deadline,remaining:s.paused?s.remaining:0,settings:{...s.settings},actionWindow,cues:tv?s.cues:[],cueSeq:s.cueSeq,
   lost:{plan:PLAN.map(k=>({key:k,title:STAGES[k].title,value:STAGES[k].value})),stage:s.stage,stageKey:key,stageTitle:STAGES[key]?.title||'',stageValue:STAGES[key]?.value||0,
    turn:Math.floor(s.stageTurn/2)+1,turns:PLAN[s.stage]==='teamup'?s.settings.rounds:1,
    teams:s.teams.map(t=>({id:t.id,name:t.name,correct:t.correct,bank:t.bank,members:t.members.map(p=>({id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,bot:p.bot}))})),
    side:s.side,decoder:reader?{id:reader.id,name:reader.name,bot:reader.bot}:null,guesser:listener?{id:listener.id,name:listener.name,bot:listener.bot}:null,
    nextGuesser:s.phase==='ready'&&key==='mic'?{id:seat(1).id,name:seat(1).name}:null,
    clue:seesClue?s.card?.clue:null,clueWords:play&&s.card?words(s.card.clue).length:0,category:play?s.card?.category:null,
    ...(seesAnswer?{answer:s.card?.answer}:{}),
    golden:play&&s.golden,hinted:play&&s.hinted,hint,hintAvailable:play&&s.settings.hints&&!s.hintUsed,cardValue:play?value():0,streak:play?s.streak:0,
    testHost,testRevealed:testHost&&play&&s.testRevealed,judge,isDecoder,isGuesser,teammate,voted:judge&&s.votes.includes(m.id),votes:play?s.votes.slice():[],confirmed:s.votes.length,required:judges().length,
    turnCorrect:s.turnCorrect,turnPassed:s.turnPassed,turnBank:s.turnBank,last:s.last,turnCards:s.phase==='turnEnd'?s.turnCards.slice():[],
    showdown:sd?{index:sd.index,total:sd.total,value:STAGES.showdown.value,clue:sd.card?.clue,category:sd.card?.category,locked:sd.locked.slice(),wrongs:sd.wrongs.slice(),buzz:sd.buzz?{...sd.buzz}:null,result:s.phase==='sdReveal'?sd.result:null,canBuzz,isBuzzer}:null,
    self:side>=0?m.id:null,host:m.role==='host',guidePage:s.guidePage,exhausted:s.exhausted,canHostAct:m.role==='host'&&!s.paused&&now()>=s.actionAt},
   ...(s.phase==='done'?{ceremonyReady:true,ceremonyResult:result()}:{} )};
 }
 // Saves are deliberately disabled: the server-only deck cursor and persisted usage must be restored atomically before resume exists.
 return {active,start,tick,command,view,stop:()=>{s=null;source=null},packSummary:deck.summary,checkpoint:()=>null};
}
module.exports={createLostLan,guide,STAGES,PLAN,MIN_PLAYERS,timings:{SD_CLUE_MS,SD_BUZZ_MS,SD_REVEAL_MS,SD_RESUME_MIN_MS}};
