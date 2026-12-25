'use strict';
// Lost in Translation 0.3: rules from Phil's playthrough on 20 December 2026.
// Points, not cash, during the show; at the end every team point is worth £1 to that team, shared between its players
// (as in Survey Says), and the shared £300 floor and winner margin apply on top.
// Captains pick team colours from the Survey palette, then the host is asked whether Sheila should explain the rules.
// Round 1 Team Up: the whole decoding team sees the nonsense phrase (phones and TV) and shouts guesses; the other team
// holds the answer and taps whoever said it first. A pass costs points.
// Round 2 Pass the Mic: one player reads the phrase from their phone without knowing the answer; every other player, on
// both teams, types guesses for 60 seconds and the server marks them. The reader can end the turn once everyone has
// guessed at least once. Each decoder scores for their own team and the reader's team scores for every decoder.
// Showdown: one two-minute round. The phrase is on the TV; buzz, then type within 15 seconds. A wrong answer locks that
// team out of the card for 10 seconds. A card nobody cracks moves on after 30 seconds. Both clocks keep running while
// someone types (Phil, 25 Dec: buzzing must not stop the clock to buy thinking time).
// Golden cards double a card's points and every team gets the same number (one in Team Up, one in Pass the Mic).
// Sheila never reads a clue. She says each answer once it is revealed (prepared clips from the private pack), explains
// rounds and roles, and narrates the final scores and the cash conversion.
const {randomBytes}=require('node:crypto');
const {createDeck,matchesAnswer}=require('./lost-content');
const D=require('../../dialogue/lost');
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const STAGES=Object.freeze({teamup:{title:'Team Up',points:50},mic:{title:'Pass the Mic',points:50,readerPoints:25},showdown:{title:'Showdown',points:100}});
const PLAN=Object.freeze(['teamup','mic','showdown']);
const PASS_PENALTY=25,AWARD_BONUS=2500,POINT_PENCE=100;
const MIC_MS=60000,MIC_MAX_GUESSES=40,TYPE_MS=30000,SD_TYPE_MS=15000,SD_TOTAL_MS=120000,SD_CARD_MS=30000,SD_LOCK_MS=10000,SD_REVEAL_MS=7000,SD_MIN_CARD_MS=4000;
const COLOUR_MS=45000,HOWTO_MS=20000,FINAL_HOLD_MS=6000;
const MIN_PLAYERS=4,MAX_PLAYERS=8;
// Same ids and order as Survey Says (index.html surveyTeamPalette); tests keep the two lists identical.
const PALETTE=Object.freeze([["purple","#a78aef"],["pink","#f18cbd"],["blue","#6199e5"],["green","#73c99a"],["orange","#eea45c"],["red","#e86a71"],["ginger","#bc7b49"],["yellow","#e9cf57"],["brown","#81553b"],["lime","#abd64f"],["teal","#42b9b1"],["navy","#48558a"],["white","#f6f2eb"],["black","#42404a"],["peach","#ffc2a7"],["grey","#a7abb4"]]);
const colourHex=id=>PALETTE.find(([n])=>n===id)?.[1]||'#a78aef';
const colourName=id=>String(id||'purple').replace(/^./,c=>c.toUpperCase());
const guide=[
 {title:'How it works',body:'Every card is a famous phrase spelt as nonsense. Say it out loud, quickly, and listen to the sound. The real phrase pops out.',visual:'<div class="guide-bank">Awfa wunan wunfa awl</div>'},
 {title:'Team Up',body:'One team decodes together: the nonsense is on the TV and their phones, and they shout the real phrase. The other team sees the answer and taps whoever said it first. 50 points a card; a pass costs 25.',visual:'<div class="guide-bank">🗣️ decode · ✅ judge</div>'},
 {title:'Pass the Mic',body:'One player reads the nonsense aloud without knowing the answer. Everyone else, on both teams, types what they hear: as many guesses as you like for 60 seconds. 50 points for each decoder, 25 to the reader’s team for each.',visual:'<div class="guide-bank">🎤 → ⌨️ ⌨️ ⌨️</div>'},
 {title:'Showdown',body:'Two minutes on the clock. The phrase is on the TV: buzz, then type your answer. A wrong answer locks your team out for 10 seconds. 100 points a card.',visual:'<div class="guide-bank">🔔 2:00</div>'},
 {title:'Golden cards and cash',body:'Golden cards are worth double and each team gets the same number. At the end every point is worth £1 to your team, shared between you, and nobody leaves with less than £300.',visual:'<div class="guide-bank">★ → £</div>'}
];
const words=t=>String(t||'').trim().split(/\s+/).filter(Boolean);
// The exact text of Sheila's answer line; server.js offers the same text to Voice Studio from the private pack.
const answerLine=a=>{const t=String(a||'').trim();return /[.!?]$/.test(t)?t:t+'!'};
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
 const voiceRotation={}; // keep rare one-per-match cues varied across consecutive games
 // notifiedAt lets tick() push one fresh view when a short host hold (actionAt) ends without a voice gate,
 // so the host's Next button never stays faded on a stale view (Phil, after Pass the Mic).
 const notify=()=>{if(s)s.notifiedAt=now();onChange()},active=()=>!!s;
 const pick=n=>Math.min(n-1,Math.floor(rng()*n));
 const stageKey=()=>PLAN[s.stage];
 const everyone=()=>s.teams.flatMap(t=>t.members);
 const teamOf=id=>s.teams.findIndex(t=>t.members.some(p=>p.id===id));
 const findPlayer=id=>everyone().find(p=>p.id===id);
 const teamName=t=>'Team '+colourName(s.teams[t].colour);
 // ---- Sheila ----
 function makeCue(id,text=null,fallback=[]){
  const line=text==null?D.lines.find(x=>x.id===id):{id,text};
  if(!line)return {cue:null,dwell:0};
  let clip=null;if(s.settings.voice)try{clip=chooseVoice(line.text,{slot:1,fallback:text==null?[line.id]:fallback})}catch{}
  const shown=clip?.bank&&clip.text?clip.text:line.text;
  return {cue:{id:++s.cueSeq,line:clip?.bank&&shown!==line.text?D.lines.find(l=>l.text===shown)?.id||line.id:line.id,text:shown,slot:1,speak:true,preparedOnly:true,...(clip?.bank?clip:{bank:false}),text:shown,speaker:D.presenter},dwell:fast||!s.settings.voice?0:Math.min(9000,clip?.bank?Math.max(600,(clip.duration||0)+150):700)};
 }
 // Lines that gate the host's next action, played one after another.
 function cues(ids){s.queue=ids.filter(Boolean).slice(1);let c=makeCue(ids.filter(Boolean)[0]);s.cues=c.cue?[c.cue]:[];while(!c.dwell&&s.queue.length){c=makeCue(s.queue.shift());if(c.cue)s.cues=[c.cue]}s.actionAt=now()+c.dwell;s.voiceGate=c.dwell>0}
 // Reactions over timed play: never gate actions.
 function options(ids){return ids.flatMap(id=>D.lines.filter(l=>l.id===id||l.id.startsWith(id+'-v')).map(l=>l.id))}
 function rotate(ids){
  const pool=options(ids),key=ids.join('|'),n=s.voiceRotation[key]||0;
  s.voiceRotation[key]=n+1;return pool[n%pool.length];
 }
 function say(id){const selected=rotate([id]),line=D.lines.find(l=>l.id===selected);const c=makeCue(selected,line.text,options([id]));if(c.cue)s.cues=[c.cue]}
 // Only the already revealed answer can be read. If unavailable, rotate meaning-matched reactions;
 // both caption and playback use the chosen fixed line, and timed inputs are never gated.
 function sayAnswer(card,fallback){
  if(!card)return;
  const group=options(fallback),id=rotate(fallback),line=D.lines.find(l=>l.id===id);
  const exact=makeCue('answer',answerLine(card.answer),[]);
  if(exact.cue?.bank){s.cues=[exact.cue];return}
  const c=makeCue(id,line.text,group);if(c.cue)s.cues=[c.cue];
 }
 function phase(name,ms=0,lines=[]){s.phase=name;s.serial++;cues(Array.isArray(lines)?lines:[lines]);s.deadline=ms?now()+ms+Math.max(0,s.actionAt-now()):0;if(['final','convert'].includes(name)&&!s.voiceGate)s.deadline=now()+FINAL_HOLD_MS;notify()}
 // ---- setup ----
 function start(players,config={}){
  if(s)fail('Lost in Translation is already running.');
  if(!Array.isArray(players)||players.length<MIN_PLAYERS||players.length>MAX_PLAYERS||players.every(p=>p.bot)&&config.simulation!==true||new Set(players.map(p=>p.id)).size!==players.length)fail('Lost in Translation needs 4–8 contestants, including at least one human.',400);
  const botPractice=players.some(p=>p.bot);
  const seconds=[30,45,60,90].includes(config.seconds)?config.seconds:60;
  let ids=config.teams;if(!Array.isArray(ids))ids=[players.filter((_,i)=>i%2===0).map(p=>p.id),players.filter((_,i)=>i%2===1).map(p=>p.id)];
  if(ids.length!==2||ids.some(t=>!Array.isArray(t)||t.length<2)||Math.abs(ids[0].length-ids[1].length)>1||ids.flat().length!==players.length||new Set(ids.flat()).size!==players.length||ids.flat().some(id=>!players.some(p=>p.id===id)))fail('Choose two balanced teams of at least two contestants.',400);
  const rounds=[1,2,3,4].includes(config.rounds)?config.rounds:2;
  const micTurns=[1,2,3,4].includes(config.micTurns)?config.micTurns:0;
  const pack=botPractice?'demo':config.pack||'demo',difficulty=['mixed','1','2','3'].includes(String(config.difficulty))?String(config.difficulty):'mixed';
  source=deck.open(pack,difficulty);
  if(source.adult&&config.adultConfirmed!==true)fail('Confirm adults-only content before starting.',403);
  const teams=ids.map((t,i)=>({id:i,colour:i?'yellow':'purple',points:0,correct:0,members:t.map(id=>{const p=players.find(x=>x.id===id);return {id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,profileId:p.profileId,bot:!!p.bot}})}));
  s={id:randomBytes(12).toString('hex'),phase:'colours',serial:0,stage:0,stageTurn:0,side:0,teams,
   captains:teams.map(t=>(t.members.find(p=>!p.bot)||t.members[0]).id),colourConfirmed:teams.map(t=>t.members.every(p=>p.bot)),
   stats:Object.fromEntries(players.map(p=>[p.id,{points:0,decoded:0,passes:0,hints:0,fastestMs:null,micSolved:0,micFirst:0,micFastestMs:null,readerPoints:0,reads:0,buzzWins:0,wrongBuzzes:0,golden:0,credits:0}])),
   settings:{pack,simulation:config.simulation===true,botPractice,contentMode:pack==='demo'?'demo':'full',seconds,rounds,micTurns,difficulty,hints:config.hints!==false,golden:config.golden!==false,voice:config.voice!==false,music:config.music!==false,sound:config.sound!==false,howToOffer:config.howToOffer!==false},
   card:null,cardIndex:0,golden:false,hinted:false,hintUsed:false,turnCards:[],last:null,turnPoints:0,turnCorrect:0,turnPassed:0,cardAt:0,
   testRevealed:false,deadline:0,paused:false,remaining:0,actionAt:0,cues:[],queue:[],cueSeq:0,voiceRotation,guidePage:0,exhausted:false,completed:false,mic:null,sd:null,final:null,howToChoice:null};
  s.goldPlan={teamup:teams.map(()=>({turn:pick(rounds),card:pick(2)})),mic:null};
  s.micOrder=micOrder();s.goldPlan.mic=[0,1].map(t=>{const mine=s.micOrder.map((id,i)=>teamOf(id)===t?i:-1).filter(i=>i>=0);return mine.length?mine[pick(mine.length)]:-1});
  if(s.colourConfirmed.every(Boolean)){s.phase='colours';afterColours([rotate(['welcome'])]);return s.id}
  phase('colours',COLOUR_MS,[rotate(['welcome']),'colours']);return s.id;
 }
 // Readers alternate teams, starting with the team that did not open Team Up; 0 = everyone reads once.
 function micOrder(){const first=1,a=s.teams[first].members,b=s.teams[1-first].members,limit=s.settings.micTurns||Math.max(a.length,b.length),out=[];for(let i=0;i<limit;i++){if(a[i])out.push(a[i].id);if(b[i])out.push(b[i].id);}return out}
 function settleColours(){for(const t of [0,1])if(!s.colourConfirmed[t]){if(s.teams[1-t].colour===s.teams[t].colour)s.teams[t].colour=PALETTE.find(([id])=>id!==s.teams[1-t].colour)[0];s.colourConfirmed[t]=true;}}
 function afterColours(lead=[]){settleColours();if(s.settings.howToOffer){phase('howto',HOWTO_MS,[...lead,'howto-offer']);return}phase('plan',0,[...lead,'round-teamup'])}
 function answerHowTo(yes){s.howToChoice=!!yes;if(yes){s.guidePage=0;phase('guide',0,['guide-1']);return}phase('plan',0,['howto-skip','round-teamup'])}
 // ---- Team Up ----
 const ownTurn=()=>Math.floor(s.stageTurn/2);
 const stageTurns=()=>stageKey()==='teamup'?s.settings.rounds*2:stageKey()==='mic'?s.micOrder.length:0;
 const turnSide=()=>stageKey()==='mic'?teamOf(s.micOrder[s.stageTurn]):s.stageTurn%2;
 const readingTeam=()=>s.teams[s.side];
 const judges=()=>s.teams[1-s.side].members;
 function value(){const base=STAGES[stageKey()].points;return Math.round(base*(s.golden?2:1)/(s.hinted?2:1))}
 function award(t,points,id=null){s.teams[t].points+=points;if(id)s.stats[id].points+=points;s.turnPoints+=t===s.side?points:0}
 function pull(){
  s.card=source.draw();s.testRevealed=false;s.cardAt=now();s.hinted=false;s.serial++;
  const plan=s.goldPlan.teamup[s.side];s.golden=!!s.card&&s.settings.golden&&ownTurn()===plan.turn&&s.cardIndex===plan.card;
  if(!s.card){s.exhausted=true;endTurn();return false}
  notify();return true;
 }
 function record(result,amount=0,by=null){
  const c=s.card;if(!c)return;
  s.last={clue:c.clue,answer:c.answer,category:c.category,result,value:amount,golden:s.golden,hinted:s.hinted,by:by?findPlayer(by)?.name||null:null};
  s.turnCards.push(s.last);
 }
 function beginTurn(){
  s.turnCorrect=0;s.turnPassed=0;s.turnPoints=0;s.turnCards=[];s.last=null;s.cardIndex=0;s.hintUsed=false;
  phase('play',s.settings.seconds*1000);pull();
 }
 function endTurn(){
  if(s.card)record('timeout');
  s.card=null;s.golden=false;s.hinted=false;
  phase('turnEnd',0,[rotate([!s.turnCorrect?'round-end-none':s.stageTurn%2===0?'round-end':'round-end-2'])]);
 }
 function correctCard(by){
  const elapsed=Math.max(0,now()-s.cardAt),amount=value(),st=s.stats[by];
  st.decoded++;st.fastestMs=st.fastestMs===null?elapsed:Math.min(st.fastestMs,elapsed);if(s.golden)st.golden++;
  award(s.side,amount,by);readingTeam().correct++;s.turnCorrect++;
  record('correct',amount,by);
  if(s.golden)say('golden-1');else sayAnswer(s.card,['correct-1','correct-2','correct-3','correct-4','correct-5','correct-6']);
  s.cardIndex++;pull();
 }
 function passCard(by){s.turnPassed++;if(by&&s.stats[by])s.stats[by].passes++;award(s.side,-PASS_PENALTY);record('pass',-PASS_PENALTY);say('pass');s.cardIndex++;pull()}
 // ---- Pass the Mic ----
 const micReader=()=>findPlayer(s.micOrder[s.stageTurn]);
 const micDecoders=()=>everyone().filter(p=>p.id!==s.mic?.reader);
 function beginMic(){
  const reader=micReader(),card=source.draw();
  if(!card){s.exhausted=true;finishShow();return}
  s.turnCards=[];s.turnPoints=0;s.turnCorrect=0;s.turnPassed=0;s.last=null;
  s.mic={reader:reader.id,card,golden:s.settings.golden&&s.goldPlan.mic[s.side]===s.stageTurn,guesses:{},solved:[],startedAt:0,endedBy:null};
  s.stats[reader.id].reads++;s.card=null;
  phase('mic',MIC_MS,[rotate(['ready-mic-go'])]);s.mic.startedAt=s.actionAt;
 }
 const allGuessed=()=>micDecoders().filter(p=>!p.bot).every(p=>s.mic.guesses[p.id]?.length||s.mic.solved.some(x=>x.id===p.id));
 function micGuess(p,text){
  const mic=s.mic,list=mic.guesses[p.id]||(mic.guesses[p.id]=[]);
  if(mic.solved.some(x=>x.id===p.id))fail('You have already cracked this one.',409);
  if(list.length>=MIC_MAX_GUESSES)fail('That is enough guesses for this card.',429);
  const ok=matchesAnswer(text,mic.card);list.push({text,ok});
  if(ok){
   const ms=Math.max(0,now()-mic.startedAt),mult=mic.golden?2:1,pts=STAGES.mic.points*mult,readerPts=STAGES.mic.readerPoints*mult,t=teamOf(p.id),rt=teamOf(mic.reader),st=s.stats[p.id];
   award(t,pts,p.id);award(rt,readerPts,mic.reader);s.stats[mic.reader].readerPoints+=readerPts;s.teams[t].correct++;
   st.micSolved++;if(!mic.solved.length)st.micFirst++;st.micFastestMs=st.micFastestMs===null?ms:Math.min(st.micFastestMs,ms);if(mic.golden)st.golden++;
   mic.solved.push({id:p.id,name:p.name,team:t,ms,points:pts});
   if(micDecoders().filter(x=>s.settings.simulation||!x.bot).every(x=>mic.solved.some(y=>y.id===x.id))){endMic('all');return}
   say(mic.golden?(mic.solved.length===1?'mic-golden-first':'mic-golden-another'):(mic.solved.length===1?'mic-first':'mic-another'));
  }
  notify();
 }
 function endMic(by){
  const mic=s.mic;mic.endedBy=by;s.turnCorrect=mic.solved.length;
  s.last={clue:mic.card.clue,answer:mic.card.answer,category:mic.card.category,result:mic.solved.length?'correct':'timeout',value:0,golden:mic.golden};
  phase('micReveal',0,[]);sayAnswer(mic.card,mic.solved.length?['mic-reveal']:['mic-nobody']);s.actionAt=now()+(fast?0:Math.min(9000,700));notify();
 }
 // ---- flow ----
 function readyLine(){if(stageKey()==='mic')return rotate([s.stageTurn?'ready-mic-2':'ready-mic']);return rotate([['ready','ready-2','ready-3'][s.stageTurn%3]])}
 function nextStage(){
  s.stage++;s.stageTurn=0;
  if(s.stage>=PLAN.length){finishShow();return}
  phase('plan',0,['round-'+stageKey()]);
 }
 function advance(){
  if(s.exhausted&&!['final','convert'].includes(s.phase)){finishShow();return}
  if(s.phase==='plan'){
   if(stageKey()==='showdown'){sdStart();return}
   s.side=turnSide();phase('ready',0,[readyLine()]);return;
  }
  if(s.phase==='final'){phase('convert',0,['convert','convert-floor']);return}
  if(s.phase==='convert'){finish(true);return}
  s.stageTurn++;
  if(s.stageTurn>=stageTurns()){nextStage();return}
  s.side=turnSide();phase('ready',0,[readyLine()]);
 }
 // ---- Showdown ----
 function sdStart(){s.sd={index:-1,left:SD_TOTAL_MS,cardLeft:0,runFrom:0,card:null,locks:[0,0],lockSeen:[true,true],wrongs:[],buzz:null,result:null,cards:[]};s.side=-1;sdNext(['round-showdown-go'])}
 function sdRun(){const sd=s.sd;sd.runFrom=now();s.phase='sdClue';s.serial++;s.deadline=now()+Math.min(sd.left,sd.cardLeft);s.actionAt=now();s.voiceGate=false;}
 function sdSpend(){const sd=s.sd,used=Math.max(0,now()-sd.runFrom);sd.left=Math.max(0,sd.left-used);sd.cardLeft=Math.max(0,sd.cardLeft-used);sd.runFrom=now()}
 function sdNext(lines=[]){
  const sd=s.sd;
  if(sd.left<SD_MIN_CARD_MS){finishShow();return}
  const card=source.draw();
  if(!card){s.exhausted=true;finishShow();return}
  sd.index++;Object.assign(sd,{card,locks:[0,0],lockSeen:[true,true],wrongs:[],buzz:null,result:null,cardLeft:SD_CARD_MS});
  sdRun();cues(lines);s.voiceGate=false;s.actionAt=now();notify();
 }
 function sdReveal(winnerId){
  const sd=s.sd;if(['sdClue','sdBuzz'].includes(s.phase))sdSpend();
  const side=winnerId?teamOf(winnerId):-1,amount=winnerId?STAGES.showdown.points:0;
  if(winnerId){award(side,amount,winnerId);s.teams[side].correct++;s.stats[winnerId].buzzWins++;}
  sd.result={winnerId:winnerId||null,winnerName:winnerId?findPlayer(winnerId).name:null,team:side,clue:sd.card.clue,answer:sd.card.answer,category:sd.card.category,value:amount};
  sd.cards.push(sd.result);sd.buzz=null;
  s.phase='sdReveal';s.serial++;s.deadline=now()+(fast?SD_REVEAL_MS:SD_REVEAL_MS);s.actionAt=now();s.voiceGate=false;
  sayAnswer(sd.card,winnerId?['sd-correct']:['sd-nobody']);notify();
 }
 function sdWrong(text){
  const sd=s.sd,b=sd.buzz;sdSpend();
  sd.wrongs.push({id:b.id,name:b.name,team:b.team,text:text==null?null:String(text).slice(0,100)});
  s.stats[b.id].wrongBuzzes++;sd.locks[b.team]=now()+SD_LOCK_MS;sd.lockSeen[b.team]=false;
  // The clocks ran on while they typed: if the card (or the round) is out of time, the card ends on the miss.
  if(sd.cardLeft<=0||sd.left<=0){sdReveal(null);return}
  sd.buzz=null;sdRun();say(text==null?'sd-timeout':'sd-wrong');notify();
 }
 // ---- the end: Sheila reads the scores, then the conversion into PlayBox cash, then the shared podium ----
 function finishShow(){
  s.card=null;s.golden=false;s.hinted=false;s.mic=null;s.side=-1;
  const [a,b]=s.teams,win=a.points===b.points?null:a.points>b.points?0:1;
  phase('final',0,['final-scores',win===null?rotate(['tie']):'win-'+s.teams[win].colour]);
 }
 function finish(completed){
  s.completed=completed&&!s.endedEarly;s.card=null;s.paused=false;s.golden=false;
  phase('done',0,[rotate([completed?'closing':'closing-early'])]);
  recordResult();
 }
 // Family record once per match. Glory needs a full private pack, played to the end, with no bots; a tie gives nobody a win.
 function recordResult(){if(s.recorded)return;s.recorded=true;const r=result();try{onResult({...r,winnerIds:r.teamWinner===null?[]:r.winnerIds,players:r.players.map(({bloobie,...p})=>p)})}catch(e){console.error('Lost in Translation result failed',e.message)}}
 function tick(){
  if(!s||s.paused)return;
  if(s.voiceGate&&now()>=s.actionAt){
   if(s.queue.length){let c;do{c=makeCue(s.queue.shift());if(c.cue)s.cues=[c.cue]}while(!c.dwell&&s.queue.length);s.actionAt=now()+c.dwell;if(s.deadline)s.deadline+=c.dwell;if(c.dwell){notify();return}}
   s.voiceGate=false;if(['final','convert'].includes(s.phase)&&!s.deadline)s.deadline=now()+FINAL_HOLD_MS;notify();
  }
  if(!s.voiceGate&&s.actionAt>(s.notifiedAt||0)&&now()>=s.actionAt)notify();
  if(s.sd&&['sdClue','sdBuzz'].includes(s.phase))for(const t of [0,1])if(!s.sd.lockSeen[t]&&now()>=s.sd.locks[t]){s.sd.lockSeen[t]=true;notify()}
  // Automated lab only: use the same scoring and transition paths as physical players.
  if(s.settings.simulation&&!s.voiceGate&&now()>=s.actionAt&&now()>=(s.simAt||0)){
   s.simAt=now()+(fast?50:3500);
   if(['plan','turnEnd','micReveal'].includes(s.phase)){advance();return}
   if(s.phase==='ready'){if(stageKey()==='mic')beginMic();else beginTurn();return}
   if(s.phase==='play'&&now()<s.deadline){if(s.turnCorrect+s.turnPassed>=5){endTurn();return}if(rng()<.2)passCard(null);else correctCard(readingTeam().members[pick(readingTeam().members.length)].id);return}
   if(s.phase==='mic'&&now()<s.deadline){const p=micDecoders().find(p=>!s.mic.solved.some(x=>x.id===p.id));if(p){micGuess(p,s.mic.card.answer);return}}
   if(s.phase==='sdClue'&&now()<s.deadline){sdReveal(everyone()[pick(everyone().length)].id);return}
  }
  if(!s.deadline||now()<s.deadline||s.voiceGate)return;
  if(s.phase==='colours'){afterColours();return}
  if(s.phase==='howto'){answerHowTo(false);return}
  if(s.phase==='play')endTurn();
  else if(s.phase==='mic')endMic('time');
  else if(s.phase==='sdClue')sdReveal(null);
  else if(s.phase==='sdBuzz')sdWrong(null);
  else if(s.phase==='sdReveal')sdNext();
  else if(['final','convert'].includes(s.phase))advance();
 }
 function command(m,c={}){
  if(!s||c.matchId!==s.id||m.role==='tv')fail('That match has changed.',403);
  tick();
  const host=m.role==='host',me=findPlayer(m.id),side=teamOf(m.id);
  if(c.type==='finishEarly'){if(!host)fail('Host only.',403);if(s.phase==='done')return;
   // On the final scores or the cash conversion the game is already decided, so ending there saves it as completed.
   if(['final','convert'].includes(s.phase)){finish(true);return}
   s.endedEarly=true;finish(false);return}
  if(c.type==='lostPause'){
   if(!host||s.phase==='done')fail('Host only.',403);
   if(!!c.value===s.paused)return;
   if(c.value){s.remaining=s.deadline?Math.max(0,s.deadline-now()):0;s.actionRemaining=Math.max(0,s.actionAt-now());s.pausedAt=now()}
   else{const gap=now()-s.pausedAt;s.deadline=s.remaining?now()+s.remaining:0;s.actionAt=now()+s.actionRemaining;s.cardAt+=gap;if(s.mic)s.mic.startedAt+=gap;if(s.sd){s.sd.runFrom+=gap;s.sd.locks=s.sd.locks.map(x=>x?x+gap:0)}}
   s.paused=!!c.value;s.serial++;notify();return;
  }
  // Several phones race for the buzzer, and Pass the Mic guesses arrive while others land: late presses are not errors.
  if(c.type==='lostBuzz'&&!s.paused&&s.phase!=='sdClue'&&s.sd)return;
  if(c.type==='lostGuess'&&!s.paused&&s.phase==='mic'){
   if(!me||me.bot||m.id===s.mic.reader)fail('Only the other players can guess.',403);
   const text=typeof c.value==='string'?c.value.trim().slice(0,100):'';if(!text)fail('Type a guess first.',400);
   if(now()>=s.deadline)return;
   if(now()<s.actionAt)fail('Get ready, the turn is just starting.',409);
   micGuess(me,text);return;
  }
  // These cannot be stale: only the buzzer answers, only the reader ends a turn, a buzz is checked against the lockout.
  if(c.type==='lostBuzz'&&!s.paused&&s.phase==='sdClue'&&now()>=s.actionAt){
   if(side<0||!me||me.bot)fail('Only contestants can buzz.',403);
   if(now()<s.sd.locks[side])fail('Your team is locked out for a few seconds.',403);
   const roundLeft=Math.max(0,s.sd.left-(now()-s.sd.runFrom));s.sd.buzz={id:me.id,name:me.name,team:side};
   s.phase='sdBuzz';s.serial++;s.deadline=now()+Math.min(SD_TYPE_MS,roundLeft);s.actionAt=now();s.voiceGate=false;say('sd-buzz');notify();return;
  }
  if(c.type==='lostAnswer'&&!s.paused&&s.phase==='sdBuzz'){
   if(s.sd.buzz?.id!==m.id)fail('Only the player who buzzed can answer.',403);
   const text=typeof c.value==='string'?c.value.trim().slice(0,100):'';
   if(!text)fail('Type your answer first.',400);
   if(matchesAnswer(text,s.sd.card))sdReveal(m.id);else sdWrong(text);return;
  }
  if(c.type==='lostEndMic'&&!s.paused&&s.phase==='mic'){
   if(m.id!==s.mic.reader&&!(host&&findPlayer(s.mic.reader)?.bot))fail('Only the reader can end this turn.',403);
   if(!allGuessed())fail('Wait until everyone has guessed at least once.',409);
   endMic('reader');return;
  }
  // Both captains pick at once, so a colour pick never goes stale when the other captain changes theirs.
  if(c.type==='lostColour'&&s.phase==='colours'&&!s.paused){
   if(side<0||s.captains[side]!==m.id||s.colourConfirmed[side])fail('Only the captain can choose.',403);
   if(!PALETTE.some(([id])=>id===c.value))fail('Unknown colour.',400);
   if(s.colourConfirmed[1-side]&&s.teams[1-side].colour===c.value)fail('That colour is taken.',409);
   s.teams[side].colour=c.value;s.serial++;notify();return;
  }
  if(c.type==='lostColourConfirm'&&s.phase==='colours'&&!s.paused){
   if(side<0||s.captains[side]!==m.id||s.colourConfirmed[side])fail('Only the captain can confirm.',403);
   if(s.colourConfirmed[1-side]&&s.teams[1-side].colour===s.teams[side].colour)fail('That colour is taken. Choose another.',409);
   s.colourConfirmed[side]=true;if(s.colourConfirmed.every(Boolean))afterColours();else{s.serial++;notify()}return;
  }
  if(s.paused||c.serial!==s.serial||c.phase!==s.phase||now()<s.actionAt)fail('That card or turn has changed.',403);
  if(c.type==='lostHowTo'&&s.phase==='howto'){if(!host)fail('Host only.',403);if(typeof c.value!=='boolean')fail('Choose Yes or No.',400);answerHowTo(c.value);return}
  if(c.type==='lostGuide'&&s.phase==='guide'&&host){
   if(c.value==='skip'||c.value==='next'&&s.guidePage===guide.length-1){phase('plan',0,['round-teamup']);return}
   if(c.value==='next')s.guidePage++;else if(c.value==='back')s.guidePage=Math.max(0,s.guidePage-1);else fail('Unknown guide action.');
   s.serial++;cues(['guide-'+(s.guidePage+1)]);notify();return;
  }
  if(c.type==='lostAdvance'&&host&&['plan','turnEnd','micReveal','final','convert'].includes(s.phase)){advance();return}
  if(c.type==='lostAdvance'&&host&&s.phase==='sdReveal'){sdNext();return}
  if(c.type==='lostBegin'&&s.phase==='ready'&&host){if(stageKey()==='mic')beginMic();else beginTurn();return}
  if(s.phase!=='play'||now()>=s.deadline||!s.card)fail('That turn is over.');
  // Bot practice: the real host adjudicates, never a bot or another phone.
  if(['lostTestReveal','lostTestCorrect','lostTestPass'].includes(c.type)){
   if(!host||!s.settings.botPractice)fail('Host bot practice only.',403);
   if(c.type==='lostTestReveal'){if(!s.testRevealed){s.testRevealed=true;notify()}return}
   if(c.type==='lostTestPass'){passCard(null);return}
   if(!s.testRevealed)fail('Reveal the answer first.',403);
   correctCard((readingTeam().members.find(p=>!p.bot)||readingTeam().members[0]).id);return;
  }
  const decoding=side===s.side&&!!me;
  if(c.type==='lostHint'&&decoding){
   if(!s.settings.hints)fail('Hints are switched off.',403);
   if(s.hintUsed)fail('Sheila’s Hint is used for this turn.',403);
   s.hinted=true;s.hintUsed=true;s.stats[m.id].hints++;say('hint');notify();return;
  }
  if(c.type==='lostPass'&&decoding){passCard(m.id);return}
  if(c.type==='lostGotIt'&&side===1-s.side&&me&&!me.bot){
   const by=readingTeam().members.find(p=>p.id===c.value);if(!by)fail('Choose who said it.',400);
   s.stats[m.id].credits++;correctCard(by.id);return;
  }
  fail('Only the judging team can mark a card; only the decoding team can pass.',403);
 }
 function awards(players){
  const humans=players.filter(p=>!p.bot),st=id=>s.stats[id];
  const specs=[['Silver Tongue','🗣️',p=>st(p.id).decoded,' Team Up cards'],['Sharp Ears','👂',p=>st(p.id).micSolved,' cracked in Pass the Mic'],['Golden Mic','🎤',p=>st(p.id).readerPoints,' points as reader'],['Quick Draw','🔔',p=>st(p.id).buzzWins,' Showdown wins']];
  const out=[];
  for(const [title,icon,metric,unit] of specs){const best=Math.max(0,...humans.map(metric));if(!best)continue;const ids=humans.filter(p=>metric(p)===best).map(p=>p.id);out.push({title,icon,value:best,unit,bonusPence:AWARD_BONUS,recipientIds:ids,recipients:ids.map(id=>findPlayer(id).name)});}
  const timed=humans.filter(p=>st(p.id).micFastestMs!==null);
  if(timed.length&&out.length<3){const best=Math.min(...timed.map(p=>st(p.id).micFastestMs)),ids=timed.filter(p=>st(p.id).micFastestMs===best).map(p=>p.id);out.push({title:'Lightning Decoder',icon:'⚡',value:Math.round(best/100)/10,unit:'s fastest',bonusPence:AWARD_BONUS,recipientIds:ids,recipients:ids.map(id=>findPlayer(id).name)});}
  return out.slice(0,3);
 }
 function result(){
  const [a,b]=s.teams,tie=a.points===b.points,winTeam=tie?null:(a.points>b.points?0:1);
  const winnerIds=s.teams.filter(t=>tie||t.id===winTeam).flatMap(t=>t.members.map(m=>m.id));
  const players=s.teams.flatMap(t=>t.members.map(p=>({...p,team:t.id})));
  const completed=s.completed||['final','convert'].includes(s.phase)&&!s.endedEarly;
  const list=completed?awards(players):[];
  // £1 per team point, shared between the team's players (Survey Says' conversion); a negative bank converts to nothing.
  const cash=t=>Math.max(0,s.teams[t].points)*POINT_PENCE;
  return {gameId:'lost',matchId:s.id,mode:'teams',pack:s.settings.pack,contentMode:s.settings.contentMode,gloryEligible:!s.settings.botPractice&&s.settings.contentMode==='full',endedEarly:!completed,winnerIds,teamWinner:winTeam,teamColours:s.teams.map(t=>t.colour),teamScores:s.teams.map(t=>t.points),teamPoints:s.teams.map(t=>t.points),teamCorrect:s.teams.map(t=>t.correct),pointPence:POINT_PENCE,awards:list,
   players:floorPayouts(players.map(p=>{const t=s.teams[p.team],i=t.members.findIndex(x=>x.id===p.id),total=cash(p.team),share=Math.floor(total/t.members.length)+(i<total%t.members.length?1:0),award=list.filter(x=>x.recipientIds.includes(p.id)).length*AWARD_BONUS;return {...p,side:p.team,stats:{...s.stats[p.id],matchPoints:s.stats[p.id].points,teamPoints:t.points,teamCashPence:share,gameCashPence:share,awardBonusPence:award}}}),winTeam,!completed).map(({side,...p})=>p)};
 }
 function view(m,hasTV=true){
  if(!s)return null;
  const sdRunning=!s.paused&&['sdClue','sdBuzz'].includes(s.phase),tv=m.role==='tv',side=teamOf(m.id),me=findPlayer(m.id),key=stageKey()||'showdown',open=!s.paused&&now()>=s.actionAt&&now()<(s.deadline||Infinity);
  const testHost=m.role==='host'&&s.settings.botPractice;
  const play=s.phase==='play',decoding=!tv&&play&&side===s.side,judge=!tv&&play&&side===1-s.side;
  const seesAnswer=play&&(judge&&!testHost||testHost&&s.testRevealed);
  const hint=play&&s.hinted&&s.card?{words:words(s.card.answer).length,first:words(s.card.answer)[0]}:null;
  const mic=s.mic&&['mic','micReveal'].includes(s.phase)?s.mic:null,reveal=s.phase==='micReveal';
  const isReader=!!mic&&m.id===mic.reader;
  const sd=s.sd&&['sdClue','sdBuzz','sdReveal'].includes(s.phase)?s.sd:null;
  const lockLeft=t=>sd?Math.max(0,sd.locks[t]-now()):0;
  const canBuzz=!!sd&&s.phase==='sdClue'&&open&&side>=0&&!me?.bot&&!lockLeft(side);
  const isBuzzer=!!sd&&s.phase==='sdBuzz'&&sd.buzz?.id===m.id;
  let actionWindow=null;
  if(open&&(play&&(testHost||decoding||judge)||canBuzz||isBuzzer||s.phase==='mic'&&!tv&&me&&!me.bot&&(isReader||!mic.solved.some(x=>x.id===m.id))||s.phase==='colours'&&s.captains[side]===m.id&&!s.colourConfirmed[side]))actionWindow=s.id+':'+s.serial;
  const res=['final','convert','done'].includes(s.phase)?result():null;
  const micView=mic?{reader:{id:mic.reader,name:findPlayer(mic.reader).name,team:teamOf(mic.reader)},golden:mic.golden,points:STAGES.mic.points*(mic.golden?2:1),readerPoints:STAGES.mic.readerPoints*(mic.golden?2:1),
   clue:isReader||reveal||testHost&&!tv?mic.card.clue:null,category:mic.card.category,...(reveal?{answer:mic.card.answer}:{}),
   players:micDecoders().map(p=>({id:p.id,name:p.name,team:teamOf(p.id),bot:p.bot,guesses:(mic.guesses[p.id]||[]).length,solved:mic.solved.findIndex(x=>x.id===p.id)})),
   solved:mic.solved.map(x=>({...x})),mine:!tv&&!isReader&&me?(mic.guesses[m.id]||[]).map(g=>({text:g.text,ok:g.ok})):[],canEnd:isReader&&allGuessed(),allGuessed:allGuessed(),endedBy:mic.endedBy}:null;
  return {id:s.id,gameId:'lost',phase:s.phase,serial:s.serial,round:s.stage,done:s.phase==='done',paused:s.paused,mainScreen:tv,playerIndex:side,deadline:s.paused?0:s.deadline,remaining:s.paused?s.remaining:0,settings:{...s.settings},actionWindow,cues:tv?s.cues:[],cueSeq:s.cueSeq,
   teamColours:s.teams.map(t=>t.colour),personalPoints:side>=0?s.stats[m.id].points:null,
   lost:{plan:PLAN.map(k=>({key:k,title:STAGES[k].title,points:STAGES[k].points})),stage:s.stage,stageKey:key,stageTitle:STAGES[key]?.title||'',stagePoints:STAGES[key]?.points||0,passPenalty:PASS_PENALTY,
    turn:key==='teamup'?ownTurn()+1:s.stageTurn+1,turns:key==='teamup'?s.settings.rounds:key==='mic'?s.micOrder.length:1,
    teams:s.teams.map(t=>({id:t.id,name:'Team '+colourName(t.colour),colour:t.colour,hex:colourHex(t.colour),correct:t.correct,points:t.points,members:t.members.map(p=>({id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,bot:p.bot}))})),
    palette:s.phase==='colours'?PALETTE.map(([id,hex])=>({id,hex,name:colourName(id)})):null,captains:s.captains.slice(),colourConfirmed:s.colourConfirmed.slice(),
    side:s.side,nextReader:s.phase==='ready'&&key==='mic'?{id:micReader().id,name:micReader().name,team:teamOf(micReader().id)}:null,
    clue:play?s.card?.clue||null:null,category:play?s.card?.category:null,
    ...(seesAnswer?{answer:s.card?.answer}:{}),
    golden:play&&s.golden,hinted:play&&s.hinted,hint,hintAvailable:play&&s.settings.hints&&!s.hintUsed,cardValue:play?value():0,
    testHost,testRevealed:testHost&&play&&s.testRevealed,judge,decoding,
    turnCorrect:s.turnCorrect,turnPassed:s.turnPassed,turnPoints:s.turnPoints,last:s.last,turnCards:s.phase==='turnEnd'?s.turnCards.slice():[],
    mic:micView,
    showdown:sd?{index:sd.index,leftMs:sdRunning?Math.max(0,sd.left-(now()-sd.runFrom)):sd.left,cardLeftMs:sdRunning?Math.max(0,sd.cardLeft-(now()-sd.runFrom)):sd.cardLeft,totalMs:SD_TOTAL_MS,value:STAGES.showdown.points,clue:sd.card?.clue,category:sd.card?.category,locks:[0,1].map(lockLeft),wrongs:sd.wrongs.slice(),buzz:sd.buzz?{...sd.buzz}:null,result:s.phase==='sdReveal'?sd.result:null,canBuzz,isBuzzer,lockMs:SD_LOCK_MS}:null,
    final:res?{teamPoints:res.teamPoints,teamWinner:res.teamWinner,players:res.players.map(p=>({id:p.id,name:p.name,avatar:p.avatar,bot:p.bot,team:p.team,points:p.stats.points,cash:p.stats.gameCashPence,bonus:p.stats.gameBonusPence,awards:p.stats.awardBonusPence,total:p.stats.winningsPence})),awards:res.awards}:null,
    howToChoice:s.howToChoice,self:side>=0?m.id:null,host:m.role==='host',guidePage:s.guidePage,guideTotal:guide.length,exhausted:s.exhausted,canHostAct:m.role==='host'&&!s.paused&&now()>=s.actionAt},
   ...(s.phase==='done'?{ceremonyReady:true,ceremonyResult:res}:{} )};
 }
 // A private deck cursor travels with the checkpoint; the pack fingerprint rejects a replaced pack.
 function checkpoint(){return s?{savedAt:now(),state:structuredClone(s),deck:source.checkpoint()}:null}
 function restore(d){
  const x=d?.state;
  if(!Number.isFinite(d?.savedAt)||!x||typeof x.id!=='string'||!['colours','howto','guide','plan','ready','play','turnEnd','mic','micReveal','sdClue','sdBuzz','sdReveal','final','convert','done'].includes(x.phase)||!Array.isArray(x.teams)||x.teams.length!==2||x.teams.some(t=>!Array.isArray(t.members)||t.members.length<2)||!x.settings||!x.stats||!d.deck||!Number.isFinite(x.deadline)||!Number.isFinite(x.actionAt)||!Array.isArray(x.queue))throw Error('Invalid Lost in Translation save');
  const members=x.teams.flatMap(t=>t.members);if(members.length>MAX_PLAYERS||new Set(members.map(p=>p.id)).size!==members.length||members.some(p=>!x.stats[p.id])||x.phase==='play'&&!x.card||['mic','micReveal'].includes(x.phase)&&!x.mic||x.phase.startsWith('sd')&&!x.sd)throw Error('Invalid Lost in Translation match');
  const cursor=deck.open(x.settings.pack,x.settings.difficulty,d.deck),copy=structuredClone(x),gap=now()-d.savedAt;
  const shift=(o,k,zero=false)=>{if(Number.isFinite(o?.[k])&&(zero||o[k]!==0))o[k]+=gap};
  for(const k of ['deadline','actionAt','notifiedAt','cardAt','pausedAt','simAt'])shift(copy,k,k==='actionAt'||k==='cardAt'||k==='pausedAt');
  shift(copy.mic,'startedAt',true);shift(copy.sd,'runFrom',true);if(copy.sd)copy.sd.locks=copy.sd.locks.map(t=>t?t+gap:0);
  s=copy;source=cursor;onChange();
 }
 return {active,start,tick,command,view,stop:()=>{s=null;source=null},packSummary:deck.summary,checkpoint,restore,testState:()=>s};
}
module.exports={createLostLan,guide,STAGES,PLAN,MIN_PLAYERS,PALETTE,PASS_PENALTY,answerLine,floorPayouts,timings:{MIC_MS,TYPE_MS,SD_TYPE_MS,SD_TOTAL_MS,SD_CARD_MS,SD_LOCK_MS,SD_REVEAL_MS,COLOUR_MS,HOWTO_MS,FINAL_HOLD_MS}};
