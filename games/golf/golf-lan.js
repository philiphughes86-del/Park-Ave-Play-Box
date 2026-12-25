'use strict';
// Park Golf — authoritative party-server wrapper around golf-physics.js.
// Phases: intro → locker → howto → guide → holeIntro → (cards) → aim ⇄ roll → (cards) → holeDone (everyone readies up) → … → final → done.
// The server owns the only physics run: when an aim window closes it simulates the whole volley and the TV
// replays the keyframes. Phones only send an aim (angle + power) and lock in.
// Phil, 20 December: both modes in settings (Together = everyone at once, Turns = one at a time; since 24 December
// the last hole winner goes first, ties keep the previous order); pranks can be switched off; power-ups that help the player too; 20 s to aim; ready up between holes.
const {randomBytes}=require('node:crypto');
const G=require('./golf-physics');
const C=require('./golf-courses');
const AI=require('./golf-ai');
const LK=require('./golf-locker');
const D=require('../../dialogue/golf');
const COS=require('../../avatars/cosmetics');
const BLOOBIE=require('../../avatars/legacy-bridge');
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const T=Object.freeze({cards:10000,locker:8000,awards:5000,holeMin:4000,intro:9000,howto:15000,holeIntro:7000,afterRoll:1400,final:9000,botMin:1800,botMax:5000,banner:4500});
const MIN_PLAYERS=1,MAX_PLAYERS=8;
const COLOURS=['#4f8ff0','#ff7ab8','#2fd0c4','#5fe08f','#ffd84a','#b18cff','#ff9f43','#ff5c5c'];
const MAX_SHOTS=8,BONK_PENCE=100;
const HOLE_PRIZES=[4000,3000,2000,1000];const HOLE_OTHER=500;const ACE_BONUS=5000,BIRDIE_BONUS=1500;const FINAL_PRIZES=[10000,6000,4000];
// Ball trails from mystery boxes: cosmetic only, kept for the rest of the match. Each theme adds its own.
const TRAILS=LK.TRAILS;
const THEME_TRAILS=Object.freeze({football:['streamers','confetti'],racing:['flames','smoke','chequered'],christmas:['snow','tinsel']});
// Each ball wears its player's Bloobie colour; a second player with the same colour gets the next free house colour.
function bloobieHex(p){try{const id=BLOOBIE.colourId(p.avatar);return COS.catalogue.find(x=>x.id===id)?.colour||null}catch{return null}}
function ballColours(players){const used=[];return players.map((p,i)=>{let c=bloobieHex(p);const near=c&&used.some(u=>u.toLowerCase()===c.toLowerCase());if(!c||near)c=COLOURS.find(x=>!used.includes(x))||COLOURS[i%COLOURS.length];used.push(c);return c})}
const POSITIVE=['power','freeShot','noPenalty','bigCup','ghost','magnet','bouncy','shield'];
const RIVAL=['cube','bigBall','tinyBall','iceBall','glueBall','wonky','shrinkCup','reverse','fog','barrier','puddle','shockwave'];
const GUIDE=Object.freeze([
 {title:'Your phone is your putter',body:'Every hole fits on the TV. Your phone shows the hole and a big pad with your ball in the middle.'},
 {title:'Pull back like a slingshot',body:'Drag away from where you want the ball to go. The further you pull, the harder you hit. Fine-tune with the nudge buttons, then lock in.'},
 {title:'Together or Turns',body:'Together: everyone aims at the same time, then all the balls go at once and roll straight through each other. Turns: one player at a time, and whoever won the last hole goes first.'},
 {title:'Mystery boxes',body:'Roll through a ? box to win a card. You can hold one card at a time, and boxes ignore you while you hold one. Tap your card on your phone to play it: a power-up before you lock in your shot, a prank on any rival before they lock in theirs. Power-ups help you. Some pranks hit one rival you pick, others hit every rival at once.'},
 {title:'Scoring',body:'Water costs a stroke. Each ball-to-ball bonk earns £1 per ball involved. Pick up at the hole limit or after 8 attempts. Lowest total wins the match. Ready up between holes.'}
]);

function createGolfLan({now=Date.now,rng=Math.random,fast=false,onChange=()=>{},onResult=()=>{},chooseVoice=()=>null,prepareNames=()=>{},cancelNames=()=>{}}={}){
 let s=null;const voiceRotation={};
 const wait=ms=>fast?Math.min(ms,50):ms;
 const active=()=>!!s;
 const P=id=>s.players.find(p=>p.id===id);
 const clockAt=t=>(t-s.epoch)/1000;
 // ---- commentary ----
 const variants=id=>D.lines.filter(l=>l.id===id||l.id.startsWith(id+'-v'));
 function cue(id,rank=1,named=null){if(s.pendingCue&&s.pendingCue.rank>rank)return;s.pendingCue={id,rank,named}}
 // Routine calls are optional: protect the commentary already in progress without pausing anyone's aim.
 function routine(id,rank=1,named=null){if(now()>=s.lastCueUntil)cue(id,rank,named)}
 function flushCue(){
  if(!s?.pendingCue)return;const {id,named}=s.pendingCue;s.pendingCue=null;
  const pool=variants(id);if(!pool.length)return;
  const n=s.voiceRotation[id]||0,line=pool[n%pool.length];s.voiceRotation[id]=n+1;
  let clip=null;if(s.settings.voice)try{if(named)clip=chooseVoice(named,{slot:1,fallback:[]});if(!clip?.bank)clip=chooseVoice(line.text,{slot:1,fallback:pool.map(l=>l.id)})}catch{}
  const text=clip?.bank&&clip.text?clip.text:line.text;
  s.cues=[{id:++s.cueSeq,line:D.lines.find(l=>l.text===text)?.id||line.id,slot:1,speak:true,preparedOnly:true,...(clip?.bank?clip:{bank:false}),text,speaker:D.presenter}];
  // Hole briefings contain real instructions. Hold the pre-shot phase until the prepared
  // clip's duration (or a comfortable subtitle reading allowance), with a bounded fallback.
  if(s.phase==='holeIntro'){
   const readMs=Math.max(T.holeIntro,Math.min(20000,(clip?.bank&&clip.duration>0?clip.duration:text.trim().split(/\s+/).length*400)+650));
   s.lastCueUntil=now()+readMs;s.deadline=now()+wait(readMs);
  }else s.lastCueUntil=now()+Math.max(1400,Math.min(9000,(clip?.duration||text.length*45)+200));
 }
 const notify=()=>{flushCue();onChange()};
 function phase(name,ms=0){s.phase=name;s.serial++;s.deadline=ms?now()+wait(ms):0;notify()}

 // ---- setup ----
 function start(players,config={}){
  if(s)fail('Park Golf is already running.');
  if(!Array.isArray(players)||players.length<MIN_PLAYERS||players.length>MAX_PLAYERS||new Set(players.map(p=>p.id)).size!==players.length)fail('Park Golf needs 1–8 players.',400);
  if(players.every(p=>p.bot)&&config.simulation!==true)fail('Park Golf needs at least one human player.',400);
  const length=C.lengths.includes(config.length)?config.length:'mixed9';
  const theme=C.order.includes(config.theme)?config.theme:C.order[0];
  const seed=Number.isInteger(config.seed)?config.seed:Math.floor(rng()*2**32);
  const holes=C.buildCourse(length,theme,seed);
  const settings={mode:config.mode==='together'?'together':'turns',length,theme,aimSeconds:[10,20,30].includes(Number(config.aimSeconds))?Number(config.aimSeconds):20,
   pranks:config.pranks!==false,showHowTo:config.showHowTo!==false,voice:config.voice!==false,music:config.music!==false,sound:config.sound!==false};
  s={id:randomBytes(12).toString('hex'),phase:'intro',serial:0,deadline:0,paused:false,remaining:0,seed,settings,epoch:now(),guidePage:0,
   holes:holes.map(h=>h.id),holeIndex:-1,course:null,field:null,volleyNo:0,volley:null,items:[],boxesTaken:[],banner:null,turnOrder:[],turn:null,
   players:players.map((p,i,all)=>({id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,profileId:p.profileId,bot:!!p.bot,colour:ballColours(all)[i],homeColour:ballColours(all)[i],trail:null,pattern:'plain',ball:'bloobie',lockerReady:!!p.bot,
    x:0,y:0,holed:false,picked:false,strokes:0,attempts:0,spin:0,scores:[],cash:0,holeCash:[],card:null,cardNew:false,cardPass:true,effects:{},aim:null,locked:false,ready:false,botAt:0,
    stats:{aces:0,eagles:0,birdies:0,pars:0,bogeys:0,shots:0,bonks:0,bonkPence:0,water:0,pranks:0,boosts:0,blocks:0,boxes:0,holed:0,pickups:0,holeWins:0}})),
   cues:[],cueSeq:0,voiceRotation,pendingCue:null,rollComment:null,lastCueUntil:0,recorded:false,endedEarly:false,lastHole:null,scoreComment:null,awardIndex:0,lastOutcome:{}};
  // Only the two predictable phrases for each real contestant; no hole × player × outcome combinations.
  if(s.settings.voice)try{prepareNames(s.players.flatMap(p=>[teeName(p),leaderName(p)]))}catch{}
  cue('welcome',5);phase('intro',T.intro);
 }
 const holeData=()=>C.allHoles().find(h=>h.id===s.holes[s.holeIndex]);
 const total=p=>p.scores.reduce((a,b)=>a+b,0);
 const parSoFar=()=>s.holes.slice(0,s.players[0].scores.length).reduce((a,id)=>a+C.allHoles().find(h=>h.id===id).par,0);
 const playing=p=>!p.holed&&!p.picked;

 // Bloobie balls are the standard; the old locker data is deliberately left untouched on disk.
 const teeName=p=>p.name+', you are up.';
 const leaderName=p=>p.name+' leads the field.';
 function afterIntro(){cue('locker',5);phase('locker',T.locker)}
 function afterLocker(){if(s.settings.showHowTo){cue('howto-offer',5);phase('howto',T.howto)}else nextHole()}
 function nextHole(){
  s.holeIndex++;
  if(s.holeIndex>=s.holes.length)return finish();
  const hole=holeData();s.course=G.compileHole(hole);s.field=null;s.items=[];s.boxesTaken=[];s.volley=null;s.rollComment=null;s.volleyNo=0;s.banner=null;s.scoreComment=null;s.lastOutcome={};
  // Together: everyone lines up across the tee. Turns (Phil's playtest): only the player whose go it is stands on
  // the tee, from its centre, so nobody's first shot is blocked by a row of waiting balls.
  const turns=s.settings.mode==='turns',tees=turns?s.players.map(()=>({x:hole.tee.x,y:hole.tee.y})):G.teeSlots(hole,s.players.length);
  s.players.forEach((p,i)=>{Object.assign(p,{x:tees[i].x,y:tees[i].y,teed:!turns,holed:false,picked:false,strokes:0,attempts:0,spin:0,aim:null,locked:false,ready:false});if(p.card)p.cardNew=true});
  // Turns: the winner of the last hole tees off first (Phil, 24 December), like real golf's honour. Ties keep
  // the order they had on the hole before; the first hole is a random draw.
  const before=s.turnOrder.slice(),last=p=>p.scores.length?p.scores[p.scores.length-1]:0,seat=p=>{const i=before.indexOf(p.id);return i<0?before.length:i};
  const order=s.players.map(p=>({p,k:last(p),o:seat(p),r:rng()})).sort((a,b)=>a.k-b.k||a.o-b.o||a.r-b.r).map(x=>x.p.id);
  s.turnOrder=order;s.turn=null;
  cue(variants('course-'+hole.id).length?'course-'+hole.id:s.holeIndex===s.holes.length-1?'hole-last':'hole-'+hole.theme,4);phase('holeIntro',T.holeIntro);
 }
 function startAim(){
  s.volleyNo++;s.volley=null;
  for(const p of s.players){p.aim=null;p.locked=false;p.botAt=0}
  if(s.settings.mode==='turns'){
   const live=s.turnOrder.filter(id=>playing(P(id)));if(!live.length)return holeDone();
   const prev=s.turn?s.turnOrder.indexOf(s.turn):-1;
   s.turn=s.turnOrder.slice(prev+1).concat(s.turnOrder.slice(0,prev+1)).find(id=>playing(P(id)));
   const up=P(s.turn),firstTee=up&&!up.teed;if(firstTee){const hole=holeData(),c=hole.tee,free=G.teeSlots(hole,7).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y)).find(q=>!s.players.some(o=>o.teed&&playing(o)&&Math.hypot(o.x-q.x,o.y-q.y)<G.BALL_R*2.6));if(free){up.x=free.x;up.y=free.y}}
   if(firstTee)cue('turn',2,teeName(up));else if(s.volleyNo===1||s.volleyNo%5===0)routine('turn',2);
  }else if(s.volleyNo===1||s.volleyNo%3===0)routine('aim',1);
  phase('aim',s.settings.aimSeconds*1000);
 }
 // Card time (Phil's playtest, 21 December): shots came so quickly that nobody had time to play a card.
 // Cards sit on the phone and can be played whenever the hole is in play (Phil, 25 December): a power-up
 // before you lock in your shot, a prank on any rival who has not locked in yet, so it lands on their
 // current or next shot. Nothing pops up and nothing waits.
 const cardPhase=()=>s.settings.pranks&&['holeIntro','aim','cards'].includes(s.phase);
 const prankable=(o,def)=>playing(o)&&!o.locked&&(!(def.target==='place'||def.instant)||o.teed||s.phase==='aim'&&s.turn===o.id);
 function canPlayCard(p){
  const def=G.PRANKS[p.card];if(!def||!cardPhase())return false;
  if(def.target==='self')return playing(p)&&!p.locked;
  return s.players.some(o=>o!==p&&prankable(o,def));
 }
 function openCards(){
  return false; // card time between shots is gone (Phil, 25 December); the phase stays so saves made during it resume
  if(!s.settings.pranks||!s.players.some(canPlayCard))return false;
  for(const p of s.players){p.cardPass=!canPlayCard(p);p.botAt=0}
  if(variants('cards').length)routine('cards',2);
  phase('cards',T.cards);return true;
 }
 function closeCards(){for(const p of s.players){p.cardNew=false;p.cardPass=true}startAim()}
 function aimOrCards(){if(!openCards())startAim()}
 const aimers=()=>s.settings.mode==='turns'?[P(s.turn)].filter(Boolean):s.players.filter(playing);

 function mods(p){const m={};for(const [k,n] of Object.entries(p.effects))if(n>0)for(const [key,value] of Object.entries(G.PRANKS[k]?.mods||{})){
  if(key.endsWith('Mul'))m[key]=(m[key]||1)*value;else m[key]=value;
 }return m}
 function activeEffects(p){const fx={...p.effects};for(const it of s.items)if(it.target===p.id)fx[it.kind]=Math.max(fx[it.kind]||0,it.volleys);return fx}
 function shape(p){const m=mods(p);return {r:+(G.BALL_R*(m.radiusMul||1)).toFixed(1),shape:m.shape||null,cup: +(G.CUP_R*(m.cupMul||1)).toFixed(1),powerMul:G.powerMultiplier(m),frictionMul:m.frictionMul||1}}
 function useEffect(p,k){if(p.effects[k]>0){p.effects[k]--;if(!p.effects[k])delete p.effects[k];return true}return false}

 function launch(){
  const shooters=aimers();if(!shooters.length)return holeDone();
  const hole=holeData();
  const shots=[];
  for(const p of shooters){
   let a=p.aim;
   if(!a){const ang=Math.atan2(hole.cup.y-p.y,hole.cup.x-p.x);a={angle:ang,power:.3,auto:true}} // nobody home: a gentle putt at the flag
   shots.push({id:p.id,angle:a.angle,power:a.power});
  }
  for(const p of shooters)p.teed=true;
  const balls=s.players.filter(p=>playing(p)&&p.teed).map(p=>({id:p.id,x:p.x,y:p.y,spin:p.spin||0,mods:mods(p)}));
  // card effects riding on this volley, so the TV can badge the balls and Clive can call one
  const pre=Object.fromEntries(s.players.map(p=>[p.id,{effects:activeEffects(p),strokes:p.strokes,cash:p.cash,hasCard:!!p.card,attempts:p.attempts}]));
  const fx=Object.fromEntries(balls.map(b=>[b.id,Object.keys(pre[b.id].effects).filter(k=>pre[b.id].effects[k]>0)]));
  const startAt=now()+wait(600);
  const r=G.simulateVolley(s.course,{clock:clockAt(startAt),balls,items:s.items},shots,{seed:G.hashSeed(String(s.seed),String(s.holeIndex),String(s.volleyNo)),fps:30,ballsCollide:s.settings.mode==='turns'});
  // Everyone at once: balls pass through each other, so four or more shots down the same line do not pile up.
  s.volley={no:s.volleyNo,startAt,duration:r.duration,ids:balls.map(b=>b.id),frames:r.frames,events:r.events,shooters:shooters.map(p=>p.id),
   shapes:Object.fromEntries(balls.map(b=>[b.id,shape(P(b.id))])),fx,pre,itemsBefore:s.items.map(x=>({...x}))};
  // apply results now; phones and the rail only reveal them when playback ends
  let boxes=0;
  for(const p of shooters){p.attempts++;p.stats.shots++;p.strokes+=useEffect(p,'freeShot')?0:1;for(const k of Object.keys(p.effects))if(!['shield','noPenalty','freeShot'].includes(k))useEffect(p,k)}
  // One card at a time: a ball that rolls over a box while its player already holds a card leaves the
  // box where it is for someone else. Only boxes really taken stay in the replay's events.
  const boxesBefore=s.boxesTaken.slice();
  r.events=r.events.filter(e=>{if(e.type!=='box')return true;if(s.boxesTaken.includes(e.box))return false;const p=P(e.ball);
   if(s.settings.pranks&&p.card)return false;
   s.boxesTaken.push(e.box);p.stats.boxes++;boxes++;if(s.settings.pranks){p.card=dealCard(p);p.cardNew=true}else {p.cash+=500;p.holeBoxCash=(p.holeBoxCash||0)+500;}return true});
  s.volley.events=r.events;s.volley.boxesBefore=boxesBefore;
  let holedNow=[],water=0,protectedWater=0;
  for(const res of r.results){const p=P(res.id);
   if(res.holed){p.holed=true;p.x=s.course.cup.x;p.y=s.course.cup.y;p.stats.holed++;holedNow.push(p)}
   else if(res.water){p.x=res.returnTo[0];p.y=res.returnTo[1];p.stats.water++;water++;if(p.effects.noPenalty>0)protectedWater++;else p.strokes++}
   else{p.x=res.x;p.y=res.y}p.spin=res.spin||0}
  for(const p of shooters)useEffect(p,'noPenalty');
  const bonks=r.events.filter(e=>e.type==='ball');for(const e of bonks){
   for(const id of new Set([e.ball,e.other])){const p=P(id);if(p){p.stats.bonks++;p.stats.bonkPence+=BONK_PENCE;p.cash+=BONK_PENCE;p.holeBonks=(p.holeBonks||0)+BONK_PENCE}}
  }
  for(const it of s.items)if(shooters.some(p=>p.id===it.target)||!it.target)it.volleys--;s.items=s.items.filter(it=>it.volleys>0);
  // stroke cap: par + 3, then picked up (scores par + 4)
  const cap=Math.min(MAX_SHOTS,hole.par+3);let picked=0;
  for(const p of s.players)if(playing(p)&&(p.strokes>=cap||p.attempts>=MAX_SHOTS)){p.picked=true;p.stats.pickups++;picked++}
  const ace=holedNow.find(p=>p.strokes===1);
  for(const p of holedNow){const diff=p.strokes-hole.par;if(p.strokes===1)p.stats.aces++;else if(diff<=-2)p.stats.eagles++;else if(diff===-1)p.stats.birdies++;else if(diff===0)p.stats.pars++;else p.stats.bogeys++}
  s.lastRoll={holed:holedNow.map(p=>p.id),water,bonks:bonks.length,picked,ace:ace?.id||null,boxes};
  const best=holedNow.length?Math.min(...holedNow.map(p=>p.strokes-hole.par)):null;
  const outcome=ace?'ace':best!==null?(best<-2?'under-par':best===-2?'eagle':best===-1?'birdie':best===0?'par':best===1?'bogey':'holed'):
   water?(protectedWater===water?'water-protected':protectedWater?'water-mixed':r.events.some(e=>e.type==='water')?'water':'out'):
   picked?'pickup':r.events.some(e=>e.type==='lip')?'lip':boxes?'box':bonks.length?'bonk':null;
  // Resolve the physics on the server, but never announce a result before the TV replay reveals it.
  // Only one short outcome per volley; silence on most uneventful shots.
  // A rare score or card is a highlight; ordinary repeats are sampled, not an announcement per ball.
  const highlight=['ace','eagle','under-par','birdie','water-protected','box','pickup'].includes(outcome);
  const comment=outcome&&(highlight||s.volleyNo-(s.lastOutcome[outcome]||-10)>=3)?outcome:(!outcome&&s.volleyNo%7===0?'quiet':null);
  if(comment)s.lastOutcome[comment]=s.volleyNo;
  s.rollComment=comment?{id:comment,rank:ace?9:outcome?6:2,at:fast?now()+wait(600+r.duration*1000):startAt+Math.ceil(r.duration*1000)}:null;
  const riding=shooters.flatMap(p=>fx[p.id]||[]).find(k=>variants('effect-'+k).length);
  if(riding)cue('effect-'+riding,3);else if(s.volleyNo===1||s.volleyNo%4===0)routine('go');
  phase('roll',600+r.duration*1000+T.afterRoll);
 }
 function dealCard(p){
  // trailing players are dealt more power-ups (rubber-banding)
  const ranked=[...s.players].sort((a,b)=>(total(a)+a.strokes)-(total(b)+b.strokes));const behind=ranked.indexOf(p)>=ranked.length/2;
  const solo=s.players.length<2;
  const pool=solo||rng()<(behind?.7:.45)?POSITIVE:RIVAL;
  return pool[Math.floor(rng()*pool.length)];
 }
 function afterRoll(){
  s.volley=null;
  if(s.players.every(p=>!playing(p)))return holeDone();
  aimOrCards();
 }
 function holeDone(){
  const hole=holeData();
  const scores=s.players.map(p=>({p,sc:p.holed?p.strokes:Math.min(MAX_SHOTS,hole.par+4)}));
  // placing cash, ties share the prizes of the places they cover
  const sorted=[...scores].sort((a,b)=>a.sc-b.sc);const prize=i=>i<HOLE_PRIZES.length?HOLE_PRIZES[i]:HOLE_OTHER;
  for(let i=0;i<sorted.length;){let j=i;while(j<sorted.length&&sorted[j].sc===sorted[i].sc)j++;let pot=0;for(let k=i;k<j;k++)pot+=prize(k);const each=Math.round(pot/(j-i)/50)*50;for(let k=i;k<j;k++)sorted[k].won=each;i=j}
  for(const x of sorted){const p=x.p;let cash=x.won||0;if(p.holed&&p.strokes===1)cash+=ACE_BONUS;else if(p.holed&&p.strokes<hole.par)cash+=BIRDIE_BONUS;p.cash+=cash;p.holeCash.push(cash+(p.holeBonks||0)+(p.holeBoxCash||0));p.scores.push(x.sc);p.ready=!!p.bot;if(x.sc===sorted[0].sc)p.stats.holeWins++}
  s.lastHole={id:hole.id,name:hole.name,par:hole.par,number:s.holeIndex+1,results:sorted.map(x=>({id:x.p.id,strokes:x.sc,holed:x.p.holed,cash:x.p.holeCash.at(-1),bonkCash:x.p.holeBonks||0}))};
  s.items=[];for(const p of s.players){p.holeBonks=0;p.holeBoxCash=0;}
  const st=standings(),tied=st.length>1&&st[0].total===st[1].total;
  s.scoreComment={id:tied?'score-tie':'score-leader',named:tied?null:leaderName(P(st[0].id)),at:Math.min(now()+wait(T.holeMin),Math.max(now(),s.lastCueUntil))};
  phase('holeDone',T.holeMin);
  if(s.scoreComment.at<=now()){cue(s.scoreComment.id,5,s.scoreComment.named);s.scoreComment=null;notify()}
 }
 function finish(){
  const ranked=[...s.players].sort((a,b)=>total(a)-total(b));
  for(let i=0;i<ranked.length&&ranked[0].scores.length;){let j=i;while(j<ranked.length&&total(ranked[j])===total(ranked[i]))j++;let pot=0;for(let k=i;k<j;k++)pot+=FINAL_PRIZES[k]||0;const each=Math.round(pot/(j-i)/50)*50;for(let k=i;k<j;k++)ranked[k].cash+=each;i=j}
  recordResult();if(s.settings.voice)try{prepareNames(awards().map(awardName))}catch{}s.rollComment=null;s.scoreComment=null;
  const tied=ranked.length>1&&total(ranked[0])===total(ranked[1]);
  cue(s.endedEarly?'final-early':tied?'final-tie':'final',10);phase('final',T.final);
 }
 const awardName=a=>a.recipients.join(" and ")+(a.recipients.length>1?" share the ":" takes the ")+a.title+" award.";
 function nextAward(){
  const list=awards();if(s.phase==='final')s.awardIndex=0;else s.awardIndex++;
  if(s.awardIndex>=list.length)return phase('done');
  cue('award-'+list[s.awardIndex].key,8,awardName(list[s.awardIndex]));phase('awards',T.awards);
 }
 function stop(){try{cancelNames()}catch{}s=null;onChange()}

 // ---- bots (development lobbies) ----
 function botAim(p){
  const hole=holeData();if(!s.field)s.field=AI.distanceField(s.course);
  const r=AI.bestShots(s.course,s.field,{id:p.id,x:p.x,y:p.y,mods:mods(p)},{angles:40,powers:[.09,.16,.26,.42,.58,.76,1],keep:1,clock:clockAt(now()),items:s.items});
  const best=r.picked[0]||{angle:Math.atan2(hole.cup.y-p.y,hole.cup.x-p.x),power:.5};
  return {angle:best.angle+(rng()-.5)*.08,power:Math.max(.08,Math.min(1,best.power*(1+(rng()-.5)*.12)))};
 }
 function botTurn(){
  for(const p of aimers()){if(!p.bot||p.locked)continue;if(!p.botAt){p.botAt=now()+wait(T.botMin+Math.floor(rng()*(T.botMax-T.botMin)));continue}
   if(now()>=p.botAt){if(p.card&&canPlayCard(p)&&rng()<.7)botCard(p);p.aim=botAim(p);p.locked=true;s.serial++;return true}}
  return false;
 }

 function tick(){
  if(!s||s.paused)return;
  if(s.phase==='roll'&&s.rollComment&&now()>=s.rollComment.at){
   const {id,rank}=s.rollComment;s.rollComment=null;
   if(id==='quiet')routine(id,rank);else cue(id,rank);
   // Separate this notification from the next phase, even if a tick arrives late.
   s.serial++;notify();return;
  }
  if(s.banner&&now()>=s.banner.until){s.banner=null;s.serial++;onChange()}
  if(s.phase==='aim'){
   if(botTurn()){if(aimers().every(p=>p.locked))return launch();return notify()}
   if(now()>=s.deadline)return launch();
   return;
  }
  if(s.phase==='cards'){
   for(const p of s.players){if(!p.bot||p.cardPass)continue;if(!p.botAt){p.botAt=now()+wait(1500+Math.floor(rng()*1500));continue}
    if(now()>=p.botAt){botCard(p);if(s.players.every(q=>q.cardPass))return closeCards();return notify()}}
   if(s.players.every(q=>q.cardPass))return closeCards();
  }
  if(s.phase==='holeDone'){
   if(s.scoreComment&&now()>=s.scoreComment.at){const c=s.scoreComment;s.scoreComment=null;cue(c.id,5,c.named);s.serial++;notify();return}
   if((!s.deadline||now()>=s.deadline)&&s.players.every(p=>p.ready))nextHole();return
  }
  if(s.phase==='locker'&&s.players.every(p=>p.lockerReady))return afterLocker();
  if(!s.deadline||now()<s.deadline)return;
  if(s.phase==='intro')return afterIntro();
  if(s.phase==='locker')return afterLocker();
  if(s.phase==='howto')return nextHole();
  if(s.phase==='holeIntro')return aimOrCards();
  if(s.phase==='cards')return closeCards();
  if(s.phase==='roll')return afterRoll();
  if(['final','awards'].includes(s.phase)){nextAward();return}
 }

 function command(m,c={}){
  if(!s)fail('Park Golf is not running.');
  if(c.matchId!==undefined&&c.matchId!==s.id)fail('Match changed.');
  const host=m.role==='host';
  if(c.type==='golfPause'){
   if(!host)fail('Host only.',403);if(['done','final','awards'].includes(s.phase))fail('Nothing to pause.');
   const want=c.value===undefined?!s.paused:!!c.value;if(want===s.paused)return;
   if(want){s.paused=true;s.remaining=s.deadline?Math.max(0,s.deadline-now()):0}else{s.paused=false;if(s.remaining)s.deadline=now()+s.remaining;s.remaining=0}
   s.serial++;return notify();
  }
  if(c.type==='finishEarly'){if(!host)fail('Host only.',403);if(s.phase==='done')fail('Already finished.');if(['final','awards'].includes(s.phase))return phase('done');s.endedEarly=true;s.paused=false;return finish()}
  if(s.paused)fail('The game is paused.');
  if(c.type==='golfNext'){if(!host)fail('Host only.',403);
   if(s.phase==='intro')return afterIntro();if(s.phase==='locker')return afterLocker();if(s.phase==='holeIntro')return aimOrCards();if(s.phase==='cards')return closeCards();if(s.phase==='holeDone')return nextHole();if(['final','awards'].includes(s.phase))return nextAward();fail('Nothing to skip.')}
  if(c.type==='golfHowTo'){if(!host)fail('Host only.',403);if(s.phase!=='howto')fail('No How to Play offer right now.');if(c.value===true){s.guidePage=0;cue('guide-1',5);return phase('guide')}return nextHole()}
  if(c.type==='golfGuide'){if(!host)fail('Host only.',403);if(s.phase!=='guide')fail('No guide open.');
   if(c.value==='skip'||c.value==='next'&&s.guidePage>=GUIDE.length-1)return nextHole();
   if(c.value==='next')s.guidePage++;else if(c.value==='back')s.guidePage=Math.max(0,s.guidePage-1);else fail('Unknown guide action.',400);
   cue('guide-'+(s.guidePage+1),5);s.serial++;return notify()}
  const me=P(m.id);if(!me)fail('Players only.',403);
  if(c.type==='golfLook')fail('Your Bloobie is your ball. Change your Bloobie in the lobby.',400);
  if(c.type==='golfLockerReady'){if(s.phase!=='locker')fail('The ball locker is closed.');me.lockerReady=c.value!==false;s.serial++;if(s.players.every(p=>p.lockerReady))return afterLocker();return notify()}
  if(c.type==='golfAim'||c.type==='golfShoot'){
   if(s.phase!=='aim')fail('Not aiming right now.');
   if(!aimers().includes(me))fail(s.settings.mode==='turns'?'It is not your turn.':'You have finished this hole.');
   if(me.locked)fail('Your shot is locked in.');
   const v=c.value||{},angle=Number(v.angle),power=Number(v.power);
   if(!Number.isFinite(angle)||!Number.isFinite(power))fail('Aim needs an angle and power.',400);
   me.aim={angle:((angle%(2*Math.PI))+2*Math.PI)%(2*Math.PI),power:Math.max(0,Math.min(1,power))};
   if(c.type==='golfShoot'){if(me.aim.power<.03)fail('Pull back further to shoot.',400);me.locked=true;s.serial++;if(aimers().every(p=>p.locked)){launch();return {locked:true}}notify();return {locked:true}}
   onChange();return {ok:true};
  }
  if(c.type==='golfPrank'){
   if(!cardPhase())fail('Cards can be played while the hole is in play, not during a roll.');
   if(!me.card)fail('You have no card.');
   if(G.PRANKS[me.card].target==='self'&&me.locked)fail('Your shot is locked in. Use it before your next shot.');
   if(['self','all'].includes(G.PRANKS[me.card].target)&&!canPlayCard(me))fail('Nobody to play that on right now.');
   playCard(me,c.value?.target);
   if(s.players.every(p=>p.cardPass))return closeCards();
   s.serial++;return notify();
  }
  if(c.type==='golfCardKeep'){
   if(s.phase!=='cards')return {ok:true}; // keeping a card needs no button any more
   me.cardPass=true;me.cardNew=false;
   if(s.players.every(p=>p.cardPass))return closeCards();
   s.serial++;return notify();
  }
  if(c.type==='golfReady'){
   if(s.phase!=='holeDone')fail('Nothing to ready up for.');
   me.ready=c.value!==false;s.serial++;
   if(s.players.every(p=>p.ready)&&now()>=s.deadline&&!s.scoreComment)return nextHole();
   return notify();
  }
  fail('Unknown command.',400);
 }
 function playCard(me,targetId){
  const kind=me.card,def=G.PRANKS[kind];
  if(def.target==='all')return playOnAll(me,kind,def);
  let target=me;
  if(def.target!=='self'){target=P(targetId);if(!target||target===me)fail('Choose a rival.',400);if(!playing(target))fail('That player has finished this hole.');if(!prankable(target,def))fail(target.locked?'They have already locked in their shot.':'Their ball is not on the course yet.')}
  const spot=def.target==='place'&&!target.effects.shield?placeItem(target,def.item):null;
  if(def.target==='place'&&!target.effects.shield&&!spot)fail('No safe spot to place that prank. Keep it for later.');
  me.card=null;me.cardNew=false;me.cardPass=true;if(def.target==='self')me.stats.boosts++;else me.stats.pranks++;
  const name=C.themes[holeData().theme].prankNames[kind]||kind;
  if(def.target!=='self'&&target.effects.shield>0){useEffect(target,'shield');target.stats.blocks++;s.banner={by:me.id,target:target.id,kind,name,blocked:true,until:now()+wait(T.banner)};cue('blocked',6);return}
  if(def.target==='place'){s.items.push({...def.item,...spot,volleys:def.volleys,owner:me.id,target:target.id})}
  else target.effects[kind]=Math.max(target.effects[kind]||0,kind==='shield'?1:def.volleys);
  s.banner={by:me.id,target:target.id,kind,name,self:def.target==='self',until:now()+wait(T.banner)};
  cue(variants('card-'+kind).length?'card-'+kind:def.target==='self'?'boost':'prank',6);
 }
 // Everyone-pranks: each rival still playing gets it, unless their shield blocks it.
 function playOnAll(me,kind,def){
  const rivals=s.players.filter(o=>o!==me&&prankable(o,def));if(!rivals.length)fail('Nobody left to prank right now.');
  me.card=null;me.cardNew=false;me.cardPass=true;me.stats.pranks++;
  const name=C.themes[holeData().theme].prankNames[kind]||kind,blocked=[];
  for(const o of rivals){if(o.effects.shield>0){useEffect(o,'shield');o.stats.blocks++;blocked.push(o.id);continue}
   if(def.instant==='shockwave'){if(o.teed)shove(o)}else o.effects[kind]=Math.max(o.effects[kind]||0,def.volleys)}
  s.banner={by:me.id,kind,name,all:true,blockedIds:blocked,blocked:blocked.length===rivals.length,until:now()+wait(T.banner)};
  cue(blocked.length===rivals.length?'blocked':variants('card-'+kind).length?'card-'+kind:'prank',6);
 }
 // shockwave: knock a ball 70–110 units in a random direction, onto dry open ground away from the cup
 function shove(p){
  const hole=holeData(),cup=s.course.cup,wet=(x,y)=>s.course.zones.some(z=>z.kind==='water'&&G.inShape(x,y,z));
  for(let k=0;k<16;k++){const a=rng()*Math.PI*2,d=70+rng()*40,x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;
   if(!s.course.bounds.some(b=>G.pointInPoly(x,y,b))||s.course.solids.some(q=>G.pointInPoly(x,y,q.poly))||wet(x,y)||Math.hypot(x-cup.x,y-cup.y)<60)continue;
   if(s.course.segments.some(sg=>{const ex=sg.bx-sg.ax,ey=sg.by-sg.ay,l2=ex*ex+ey*ey;let t=l2?((x-sg.ax)*ex+(y-sg.ay)*ey)/l2:0;t=t<0?0:t>1?1:t;return Math.hypot(x-sg.ax-ex*t,y-sg.ay-ey*t)<G.BALL_R*2+(sg.r||0)}))continue;
   if(s.players.some(o=>o!==p&&playing(o)&&Math.hypot(o.x-x,o.y-y)<G.BALL_R*3))continue;
   p.x=+x.toFixed(1);p.y=+y.toFixed(1);return true}
  void hole;return false;
 }
 // bots play a held card while aiming, just before they lock in: power-ups on themselves while still playing, pranks on a random rival
 function botCard(p){
  const def=G.PRANKS[p.card];
  try{if(def.target==='self'){if(playing(p))return playCard(p)}else if(def.target==='all'){if(s.players.some(o=>o!==p&&playing(o)))return playCard(p)}else{const rivals=s.players.filter(o=>o!==p&&prankable(o,def));if(rivals.length)return playCard(p,rivals[Math.floor(rng()*rivals.length)].id)}}catch{}
  p.cardPass=true;p.cardNew=false;
 }
 // a barrier or puddle lands between the target's ball and the cup, on open ground
 function placeItem(target,item){
  if(!target.teed&&!(s.phase==='aim'&&s.turn===target.id))return null;
  const hole=holeData(),ang=Math.atan2(hole.cup.y-target.y,hole.cup.x-target.x);
  for(const d of [110,85,140,60,170]){const x=target.x+Math.cos(ang)*d,y=target.y+Math.sin(ang)*d;
   if(Math.hypot(x-hole.cup.x,y-hole.cup.y)<50)continue;
   if(!s.course.bounds.some(b=>G.pointInPoly(x,y,b))||s.course.solids.some(q=>G.pointInPoly(x,y,q.poly))||s.course.zones.some(z=>z.kind==='water'&&G.inShape(x,y,z)))continue;
   return {x:+x.toFixed(1),y:+y.toFixed(1),angle:+(ang+Math.PI/2).toFixed(3)}}
  return null;
 }

 // ---- results ----
 function awards(){
  const humans=s.players.filter(p=>!p.bot),out=[];
  const best=(key,title,icon,score,unit)=>{const vals=humans.map(p=>[p,score(p)]);if(!vals.length)return;const top=Math.max(...vals.map(([,x])=>x));if(top<=0)return;const ids=vals.filter(([,x])=>x===top).map(([p])=>p.id);out.push({key,title,icon,value:top,unit,recipientIds:ids,recipients:ids.map(id=>P(id).name)})};
  best('sharp','Sharpshooter','🎯',p=>p.stats.aces*3+p.stats.eagles*2+p.stats.birdies,'under-par points');
  best('bonks','Bulldozer','💥',p=>p.stats.bonks,'bonks');
  best('pranks','Prankster','🃏',p=>p.stats.pranks,'pranks');
  best('wins','Hole Master','🏆',p=>p.stats.holeWins,'holes won');
  best('water','Water Magnet','💦',p=>p.stats.water,'hazards');
  const good=out.filter(x=>x.key!=='water'),water=out.find(x=>x.key==='water');
  return water?[...good.slice(0,2),water]:good.slice(0,3);
 }
 function standings(){const done=s.players[0].scores.length,par=parSoFar();return [...s.players].map(p=>({id:p.id,total:total(p),toPar:total(p)-par,cash:p.cash,holes:done})).sort((a,b)=>a.total-b.total||b.cash-a.cash)}
 function result(){
  const bots=s.players.some(p=>p.bot),st=standings(),best=st[0]?.total;
  // An all-human match contributes to the family wallet and Glory; one the host ended early pays what was earned but credits no win.
  const completed=!s.endedEarly&&s.players.every(p=>p.scores.length===s.holes.length);
  return {gameId:'golf',matchId:s.id,mode:'solo',contentMode:bots?'demo':'full',gloryEligible:!bots,endedEarly:!completed,winnerIds:s.endedEarly&&!s.players[0].scores.length?[]:st.filter(x=>x.total===best).map(x=>x.id),
   holesPlayed:s.players[0].scores.length,holes:s.holes.slice(),settings:{...s.settings},awards:awards(),
   players:s.players.map(p=>({id:p.id,name:p.name,avatar:p.avatar,profileId:p.profileId,bot:p.bot,
    stats:{...p.stats,strokes:total(p),toPar:total(p)-parSoFar(),scores:p.scores.slice(),winningsPence:p.cash}}))};
 }
 function recordResult(){if(s.recorded)return;s.recorded=true;try{onResult(result())}catch(e){console.error('Park Golf result failed',e.message)}}

 // ---- views ----
 function view(m,hasTV=true){
  if(!s)return null;
  const tv=m.role==='tv',me=tv?null:P(m.id),seat=me?s.players.indexOf(me):-1;
  const hole=s.holeIndex>=0&&s.holeIndex<s.holes.length?holeData():null;
  const rolling=s.phase==='roll'&&s.volley;
  const revealed=!rolling; // during playback the rail keeps the pre-shot numbers
  const par=parSoFar();
  const golf={
   briefing:s.phase==='holeIntro'?s.cues.at(-1)?.text||null:null,
   holeId:hole?.id||null,holeNumber:s.holeIndex+1,holeCount:s.holes.length,holes:s.holes.slice(),theme:hole?.theme||s.settings.theme,
   epoch:s.epoch,items:(rolling?s.volley.itemsBefore:s.items).map(x=>({...x})),boxesTaken:(rolling?s.volley.boxesBefore||s.boxesTaken:s.boxesTaken).slice(),
   turn:s.settings.mode==='turns'?s.turn:null,turnOrder:s.turnOrder.slice(),
   banner:s.banner?{...s.banner}:null,
   guide:GUIDE,guidePage:s.guidePage,host:m.role==='host',
   lastHole:s.lastHole,lastRoll:s.phase==='roll'||s.phase==='aim'?s.lastRoll||null:null,
   volley:rolling?{no:s.volley.no,startAt:s.volley.startAt,duration:s.volley.duration,ids:s.volley.ids,shapes:s.volley.shapes,shooters:s.volley.shooters,fx:s.volley.fx,
    ...(tv||!hasTV&&m.role==='host'?{frames:s.volley.frames,events:s.volley.events}:{})}:null,
   players:s.players.map(p=>({id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,bot:p.bot,colour:p.colour,trail:null,pattern:p.pattern,ball:'bloobie',lockerReady:p.lockerReady,spin:p.spin||0,
    x:rolling&&s.volley.ids.includes(p.id)||!p.teed&&!(s.phase==='aim'&&s.turn===p.id)?null:p.x,y:rolling&&s.volley.ids.includes(p.id)||!p.teed&&!(s.phase==='aim'&&s.turn===p.id)?null:p.y,teed:p.teed,
    // during a replay only this volley's results stay hidden; balls holed earlier stay out of sight
    holed:revealed||!s.volley.ids.includes(p.id)?p.holed:false,picked:revealed||!s.volley.ids.includes(p.id)?p.picked:false,cardPass:p.cardPass,strokes:rolling?s.volley.pre[p.id].strokes:p.strokes,attempts:rolling?s.volley.pre[p.id].attempts:p.attempts,total:total(p),toPar:total(p)-par,cash:rolling?s.volley.pre[p.id].cash:p.cash,
    scores:p.scores.slice(),holeCash:p.holeCash.slice(),hasCard:rolling?s.volley.pre[p.id].hasCard:!!p.card,effects:rolling?s.volley.pre[p.id].effects:activeEffects(p),ready:p.ready,locked:p.locked,
    aiming:s.phase==='aim'&&aimers().includes(p),aim:s.phase==='aim'&&p.aim?{...p.aim}:null,
    shape:rolling?s.volley.shapes[p.id]||shape(p):shape(p)})),
   awards:['final','awards','done'].includes(s.phase)?awards():null,awardIndex:s.awardIndex,endedEarly:s.endedEarly,
   standings:standings()};
  if(me){golf.me=me.id;golf.card=me.card;golf.cardName=me.card&&hole?C.themes[hole.theme].prankNames[me.card]:me.card?me.card:null;golf.cardTarget=me.card?G.PRANKS[me.card].target:null;golf.cardPlayable=!!me.card&&canPlayCard(me);golf.cardAll=me.card?G.PRANKS[me.card].target==='all':false;
   golf.mirror=!!me.effects.reverse;golf.fog=!!me.effects.fog;golf.powerMul=(rolling?s.volley.shapes[me.id]||shape(me):shape(me)).powerMul;golf.frictionMul=shape(me).frictionMul}
  
  const eligible=me&&s.phase==='aim'&&aimers().includes(me)&&!me.locked;
  return {id:s.id,gameId:'golf',phase:s.phase,serial:s.serial,done:s.phase==='done',paused:s.paused,mainScreen:tv,playerIndex:seat,
   deadline:s.paused?0:s.deadline,remaining:s.paused?s.remaining:0,settings:{...s.settings},
   actionWindow:eligible?s.id+':'+s.holeIndex+':'+s.volleyNo:s.phase==='cards'&&me&&!me.cardPass?s.id+':cards:'+s.holeIndex+':'+s.volleyNo:s.phase==='locker'&&me&&!me.lockerReady?s.id+':locker':s.phase==='holeDone'&&me&&!me.ready?s.id+':ready:'+s.holeIndex:null,
   cues:tv||!hasTV&&m.role==='host'?s.cues:[],cueSeq:s.cueSeq,golf};
 }
 function testState(){return s}
 function checkpoint(){if(!s)return null;const {course,field,...state}=s;return {savedAt:now(),state:structuredClone(state)}}
 function restore(d){
  const x=d?.state;
  if(!Number.isFinite(d?.savedAt)||!x||typeof x.id!=='string'||!['intro','locker','howto','guide','holeIntro','cards','aim','roll','holeDone','final','awards','done'].includes(x.phase)||!Array.isArray(x.players)||x.players.length<MIN_PLAYERS||x.players.length>MAX_PLAYERS||new Set(x.players.map(p=>p.id)).size!==x.players.length||x.players.some(p=>!Array.isArray(p.scores)||!Array.isArray(p.holeCash)||!p.stats)||!Array.isArray(x.holes)||!x.holes.length||!x.holes.every(id=>C.allHoles().some(h=>h.id===id))||!Number.isInteger(x.holeIndex)||x.holeIndex< -1||x.holeIndex>x.holes.length||!Number.isFinite(x.deadline)||!Number.isFinite(x.epoch)||!x.settings||x.phase==='roll'&&!x.volley)throw Error('Invalid Park Golf save');
  const copy=structuredClone(x),gap=now()-d.savedAt;
  const shift=(o,k,zero=false)=>{if(Number.isFinite(o?.[k])&&(zero||o[k]!==0))o[k]+=gap};
  for(const k of ['deadline','lastCueUntil','epoch'])shift(copy,k,k==='epoch');
  shift(copy.volley,'startAt',true);shift(copy.rollComment,'at',true);shift(copy.scoreComment,'at',true);shift(copy.banner,'until');
  for(const p of copy.players)shift(p,'botAt');
  const h=C.allHoles().find(h=>h.id===copy.holes[Math.min(copy.holeIndex,copy.holes.length-1)]);
  copy.course=h?G.compileHole(h):null;copy.field=null;s=copy;onChange();
 }
 return {start,stop,active,tick,command,view,testState,checkpoint,restore};
}
module.exports={createGolfLan,GUIDE,timings:T,COLOURS,TRAILS,THEME_TRAILS,ballColours,MAX_SHOTS,BONK_PENCE};
