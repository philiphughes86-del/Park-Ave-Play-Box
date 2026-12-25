'use strict';
// Midnight at Park Manor: the hidden thief game for 4–8 players (rules agreed with Phil on 23 December 2026).
// One player is secretly the thief. They took their favourite treat and hid it in the room they were in.
// Each hour: vote for what to learn about (treat, room or clothing) → vote for a room that can tell you → everybody solves
// the same puzzle → if every single person is right the room is dusted, otherwise the TV names whoever missed and the room
// is locked for good → vote somebody into the chair → vote for a line of questioning. The same line put to the same person
// again goes up a stage: easy, awkward, then a straight yes or no. The server gives every answer, and nobody can refuse.
// Halfway through, one picture hunt narrows down the treat. At midnight the group has two guesses at who, what and where.
// The server owns every secret: phones only receive their own outfit, and only the thief's phone sees what rooms hold.
const {randomBytes}=require('node:crypto');
const S=require('./manor-shared');
const D=require('../../dialogue/manor');
const {childProfile}=require('../../family-roles');
const {floorPayouts}=require('../lost-in-translation/lost-lan');
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status})};
const MIN_PLAYERS=4,MAX_PLAYERS=8,TITLE='Midnight at Park Manor';
const KINDS=S.LINES.map(l=>l.id);
// How stage two questions are answered: chances of each answer, most suspicious first.
const HINT=Object.freeze({guilty:[.5,.35,.15,0],innocent:[.12,.23,.32,.33]});
const DEBATE=Object.freeze({short:45000,normal:75000,long:120000});
// A clock of 0 means no time limit: the vote ends when everybody has locked in.
const T=Object.freeze({intro:9000,howto:20000,guide:60000,secrets:60000,tie:20000,room:45000,roomResult:6000,lastOne:20000,outcome:11000,chair:0,question:0,target:0,answer:4500,answered:15000,hunt:30000,huntResult:9000,midnight:8000,accuse:90000,verdict:9000,accuse2:75000,reveal:13000,replay:16000,grace:3000,tapGap:400,trick:12000});
const VOTES=Object.freeze(['clue','room','chair','question','target','accuse']);
// The host can move these on early; ballots and puzzles also finish by themselves once everybody has acted.
const NEXT=Object.freeze(['intro','secrets',...VOTES,'roomResult','outcome','answered','hunt','huntResult','midnight','verdict','reveal','replay']);
const CASH=Object.freeze({puzzle:1000,treat:500,right:2000,guests:6000,thief:20000,award:2500});
const roomOf=id=>S.ROOMS.find(r=>r.id===id),treatOf=id=>S.TREATS.find(t=>t.id===id);
const ROUNDS=7;
const hourName=h=>h>=12?'midnight':h+' o’clock';

function createManorLan({now=Date.now,rng=Math.random,fast=false,onChange=()=>{},onResult=()=>{},chooseVoice=()=>null,isOnline=()=>true}={}){
 let s=null;
 const lastTime={}; // which puzzle each room had the last time it was searched
 const voiceRotation={}; // start anywhere, then take turns, so two nights never sound the same
 const int=n=>S.int(rng,n),pick=a=>a[int(a.length)],active=()=>!!s,P=id=>s.players.find(p=>p.id===id);
 const present=p=>p.bot||isOnline(p.id);

 // ---- the inspector ----
 const pool=id=>D.lines.filter(l=>l.id===id||l.id.startsWith(id+'-v'));
 // Given two ids, the second steps in while the first has no clips yet.
 function makeCue(want){
  const [id,standIn]=[want].flat();
  const lines=pool(id);if(!lines.length)return null;
  const n=voiceRotation[id]??int(lines.length),line=lines[n%lines.length];voiceRotation[id]=n+1;
  let clip=null;if(s.settings.voice)try{clip=chooseVoice(line.text,{slot:1,fallback:lines.map(l=>l.id)})}catch{}
  if(standIn&&clip&&!clip.bank)return makeCue(standIn);
  const text=clip?.bank&&clip.text?clip.text:line.text;
  return {cue:{line:D.lines.find(l=>l.text===text)?.id||line.id,slot:1,speak:true,preparedOnly:true,...(clip?.bank?clip:{bank:false}),text,speaker:D.presenter},
   dwell:fast?0:clip?.bank?Math.max(900,(clip.duration||0)+250):Math.min(7000,Math.max(1800,text.length*55))}}
 // Lines play one after another and never hold up a player. Returns how long the whole run takes.
 function say(ids){const run=[ids].flat().filter(Boolean).map(makeCue).filter(Boolean);if(!run.length)return 0;s.queue=run;nextCue();return run.reduce((t,c)=>t+c.dwell,0)}
 function nextCue(){const c=s.queue.shift();if(!c)return;s.cues=[{id:++s.cueSeq,...c.cue}];s.cueUntil=now()+c.dwell;if(!c.dwell&&s.queue.length)nextCue()}
 function phase(name,ms,lines=[]){s.phase=name;s.trick=null;s.serial++;s.bots=[];const spoken=say(lines);s.deadline=ms?now()+Math.max(ms,spoken+600):0;s.phaseAt=now();planBots();onChange()}
 const hurry=ms=>{s.deadline=Math.min(s.deadline||Infinity,now()+ms)};

 // ---- setup ----
 function start(players,config={}){
  if(s)fail(TITLE+' is already running.');
  if(!Array.isArray(players)||players.length<MIN_PLAYERS||players.length>MAX_PLAYERS||new Set(players.map(p=>p.id)).size!==players.length)fail(TITLE+' needs 4–8 contestants. Add computer guests to reach four.',400);
  if(players.every(p=>p.bot)&&config.simulation!==true)fail(TITLE+' needs at least one human contestant.',400);
  const difficulty=['easy','normal','hard'].includes(config.difficulty)?config.difficulty:'normal',debate=Object.hasOwn(DEBATE,config.debate)?config.debate:'normal';
  const total=ROUNDS;
  const sets=S.shuffle(outfits(),rng),roster=S.shuffle(players,rng);
  s={id:randomBytes(12).toString('hex'),phase:'',serial:0,deadline:0,phaseAt:0,paused:false,remaining:0,hour:0,total,round:0,
   settings:{difficulty,debate,showHowTo:config.showHowTo!==false,voice:config.voice!==false,music:config.music!==false,sound:config.sound!==false,simulation:config.simulation===true},
   players:players.map(p=>({id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,profileId:p.profileId,bot:!!p.bot,level:childProfile(p.profileId)?'child':difficulty,outfit:sets[roster.indexOf(p)]})),
   stats:Object.fromEntries(players.map(p=>[p.id,{puzzles:0,fastestMs:null,treatsFound:0,rightGuesses:0,misses:0}])),tries:Object.fromEntries(players.map(p=>[p.id,[]])),hints:Object.fromEntries(players.map(p=>[p.id,S.HINTS])),hinted:[],puzzleMs:0,
   thief:pick(players).id,treat:pick(S.TREATS).id,hideout:null,contents:{},
   rooms:Object.fromEntries(S.ROOMS.map(r=>[r.id,{status:'open',by:[],finding:null}])),
   evidence:[],where:S.ROOMS.map(r=>r.id),what:S.TREATS.map(t=>t.id),
   known:Object.fromEntries(players.map(p=>[p.id,{items:{},type:null,fav:null,floor:null,room:null,ate:{},been:{},notFav:[],notIn:[],asked:{treat:0,room:0,clothes:0}}])),
   ready:[],ballot:null,clue:null,room:null,lastVotes:null,lucky:false,puzzles:null,solved:{},fumbled:[],kind:null,kinds:S.shuffle(S.PUZZLES,rng),half:false,trick:null,trickHour:-9,trickSeq:0,huntTrick:false,outcome:null,chair:null,lastChair:null,sat:[],question:null,reply:null,
   hunt:null,verdicts:[],log:[],bots:[],cues:[],queue:[],cueSeq:0,cueUntil:0,guidePage:0,endedEarly:false,completed:false,recorded:false};
  s.hideout=pick(S.ROOMS).id;
  const mix=S.shuffle(S.ROOMS.map((_,i)=>KINDS[i%3]),rng);S.ROOMS.forEach((r,i)=>s.contents[r.id]=mix[i]);
  dealPeople();
  s.log.push({icon:treatOf(s.treat).icon,hour:startHour(),text:'Hid the '+treatOf(s.treat).name.toLowerCase()+' in '+S.place(s.hideout)});
  phase('intro',T.intro,['welcome','crime']);return s.id;
 }
 // The thief loves the treat they took and was in the room where they hid it. About half of the others share its type, and
 // about half share the floor, so a first question is close to fifty-fifty. Two people may love the same treat.
 function dealPeople(){
  const thief=P(s.thief),others=s.players.filter(p=>p!==thief),flip=()=>{const odd=int(2);return S.shuffle(others.map((_,i)=>i%2===odd),rng)};
  thief.fav=s.treat;thief.room=s.hideout;
  const same=flip(),near=flip(),type=treatOf(s.treat).type,floor=roomOf(s.hideout).floor,free=S.shuffle(S.ROOMS.filter(r=>r.id!==s.hideout),rng);
  others.forEach((p,i)=>{p.fav=pick(S.TREATS.filter(t=>(t.type===type)===same[i])).id;p.room=free.splice(free.findIndex(r=>(r.floor===floor)===near[i]),1)[0].id});
 }
 function outfits(){const out=[];for(let m=0;m<1<<S.ITEMS.length;m++){const set=S.ITEMS.map((_,i)=>i).filter(i=>m&(1<<i));if(set.length===S.WORN)out.push(set)}return out}
 const startHour=()=>12-s.total,clockHour=()=>startHour()+s.hour;
 const afterIntro=()=>s.settings.showHowTo?phase('howto',T.howto,['howto-offer']):secrets();
 const secrets=()=>phase('secrets',T.secrets,['secrets']);

 // ---- votes: one ballot shape for rooms, the chair, questions and the two accusations ----
 function openBallot(kind,cats,ms,lines,{except=null}={}){const sure=cats.filter(c=>c.options.length===1);s.ballot={kind,cats:cats.filter(c=>c.options.length>1),votes:{},except,tie:false,fixed:Object.fromEntries(sure.map(c=>[c.key,c.options[0]])),closing:false};phase(kind,ms,lines)}
 const voters=()=>s.players.filter(p=>p.id!==s.ballot.except);
 const complete=id=>s.ballot.cats.every(c=>s.ballot.votes[id]?.[c.key]!==undefined);
 function castVote(id,key,value){
  const b=s.ballot,cat=b?.cats.find(c=>c.key===key);if(!cat||id===b.except)fail('That vote is not open.',403);
  if(!cat.options.includes(value)||['chair','who'].includes(key)&&value===id)fail('Choose one of the options shown.',400);
  (b.votes[id]??={})[key]=value;
  allIn();
  onChange();
 }
 // Everybody still connected has locked in. A moment's grace lets somebody change their mind.
 function allIn(){const b=s.ballot;if(!b||b.closing)return;const here=voters().filter(present);if(here.length&&here.every(p=>complete(p.id))){b.closing=true;hurry(T.grace)}}
 function count(){const b=s.ballot,winners={...b.fixed},tied=[];let lucky=false;
  for(const c of b.cats){const score=new Map(c.options.map(o=>[o,0]));for(const v of Object.values(b.votes))if(v[c.key]!==undefined)score.set(v[c.key],score.get(v[c.key])+1);
   const top=Math.max(...score.values()),best=c.options.filter(o=>score.get(o)===top);
   if(best.length===1)winners[c.key]=best[0];
   // Two undecided votes, or no votes at all, and the Inspector picks. The chair leans towards somebody who has not sat yet.
   else if(b.tie||!top){winners[c.key]=pick(c.key==='chair'?best.flatMap(o=>Array(s.sat.includes(o)?1:4).fill(o)):best);lucky=true}
   else tied.push({key:c.key,options:best})}
  return {winners,tied,lucky}}
 function closeBallot(){
  const b=s.ballot,{winners,tied,lucky}=count();
  if(!b.tie)s.lastVotes=structuredClone(b.votes);else for(const [id,v] of Object.entries(b.votes))s.lastVotes[id]={...s.lastVotes[id],...v};
  if(tied.length){Object.assign(b,{cats:tied,fixed:winners,votes:{},tie:true,closing:false});phase(b.kind,T[b.kind]===0?0:T.tie,['tie']);return}
  const kind=b.kind;s.ballot=null;s.lucky=lucky;
  if(kind==='clue')chooseClue(winners.clue);
  else if(kind==='room')chooseRoom(winners.room);
  else if(kind==='chair')seat(winners.chair);
  else if(kind==='question')chooseLine(winners.question);
  else if(kind==='target')put(winners.target);
  else judge(winners);
 }

 // ---- an hour ----
 const roomsFor=kind=>S.ROOMS.map(r=>r.id).filter(id=>s.rooms[id].status==='open'&&s.contents[id]===kind);
 // A subject closes once there is nothing left to learn, or no room left that could teach it.
 const settled=kind=>kind==='treat'?s.what.length===1:kind==='room'?s.where.length===1:s.evidence.length===S.WORN;
 const clues=()=>KINDS.filter(k=>!settled(k)&&roomsFor(k).length);
 function beginHour(){
  Object.assign(s,{clue:null,room:null,chair:null,reply:null,question:null,outcome:null,lucky:false,round:s.hour});
  const open=clues(),line=s.hour===0?'clue-first':s.hour===s.total-1?'clue-last':'clue';
  if(!open.length)return beginChair();
  if(open.length===1)return chooseClue(open[0],line);
  openBallot('clue',[{key:'clue',options:open}],DEBATE[s.settings.debate],[line]);
 }
 function chooseClue(kind,line){s.clue=kind;const options=roomsFor(kind);if(options.length===1){s.lastVotes={};return chooseRoom(options[0])}openBallot('room',[{key:'room',options}],T.room,[line,'for-'+kind,s.hour===0?'room-first':s.hour===s.total-1?'room-last':'room'])}
 function chooseRoom(id){
  s.room=id;const mine=s.lastVotes[s.thief]?.room;
  if(mine&&mine!==id&&id===s.hideout)s.log.push({icon:'🗳️',hour:clockHour(),text:'Tried to send you to '+S.place(mine)+' instead of '+S.place(id)});
  phase('roomResult',T.roomResult,[s.lucky&&'lucky','go-'+id]);
 }
 function beginPuzzle(){
  // No kind of puzzle repeats until the room has nothing new to offer, and a room avoids the one it had last time.
  let fits=s.kinds.filter(k=>S.fitsRoom(s.room,k));if(!fits.length){s.kinds=S.shuffle(S.PUZZLES,rng);fits=s.kinds.filter(k=>S.fitsRoom(s.room,k))}
  const fresh=fits.filter(k=>k!==lastTime[s.room]),from=fresh.length?fresh:fits;
  // A puzzle that only suits a few rooms gets a better chance when one of them is searched.
  const special=from.find(k=>!S.ROOMS.every(r=>S.fitsRoom(r.id,k)));
  s.kind=lastTime[s.room]=special&&rng()<.4?special:from[0];s.kinds=s.kinds.filter(k=>k!==s.kind);
  const seed=int(2**31);s.puzzles={};s.solved={};s.fumbled=[];s.hinted=[];s.half=false;
  for(const level of new Set(s.players.map(p=>p.level)))s.puzzles[level]=S.makePuzzle(s.kind,level,S.mulberry(seed),s.room);
  s.puzzleMs=S.timeFor(s.kind,s.players.map(p=>p.level));phase('puzzle',s.puzzleMs,[['puzzle-'+s.kind,'puzzle']]);
 }
 function solve(p){
  if(s.solved[p.id]!==undefined)return;
  const ms=Math.max(0,now()-s.phaseAt),st=s.stats[p.id];s.solved[p.id]=ms;st.puzzles++;
  // A puzzle solved with a hint still pays, but is nobody's fastest.
  if(!s.hinted.includes(p.id))st.fastestMs=st.fastestMs===null?ms:Math.min(st.fastestMs,ms);
  const left=s.players.filter(q=>present(q)&&s.solved[q.id]===undefined);
  if(!left.length)hurry(900);else if(left.length===1&&s.deadline-now()>T.lastOne){hurry(T.lastOne);say('last-one')}
  onChange();
 }
 function endPuzzle(){
  // Somebody whose phone has dropped off cannot lock a room for everybody else.
  const missed=s.players.filter(p=>present(p)&&s.solved[p.id]===undefined).map(p=>p.id),room=s.rooms[s.room];
  for(const id of missed)s.stats[id].misses++;
  // Everybody's record is public: how long they took, false for a miss, null for a phone that dropped off.
  for(const p of s.players)s.tries[p.id].push(s.solved[p.id]??(missed.includes(p.id)?false:null));
  if(missed.length){
   Object.assign(room,{status:'locked',by:missed});s.outcome={room:s.room,missed,hinted:s.hinted.slice(),finding:null};
   if(s.fumbled.includes(s.thief)&&missed.includes(s.thief))s.log.push({icon:'🔒',hour:clockHour(),text:'Got '+S.place(s.room)+' locked on purpose'});
   phase('outcome',T.outcome,[missed.length===1?'locked-one':'locked-many']);return;
  }
  const finding=dust(s.room);Object.assign(room,{status:'dusted',finding});s.outcome={room:s.room,missed:[],hinted:s.hinted.slice(),finding};
  phase('outcome',T.outcome,['dusted',finding.kind==='clothes'?'item-'+S.ITEMS[finding.item].id:finding.kind==='here'?'found-here':finding.kind==='treat'?(finding.type?'type-'+finding.type:'wrappers'):finding.floor!==undefined?'floor-'+finding.floor:'crumbs']);
 }
 // The first clue of a kind halves what is left, and later ones cut deeper. A room never gives an empty clue.
 function dust(id){
  if(id===s.hideout){s.where=[id];return {kind:'here'}}
  s.where=s.where.filter(r=>r!==id);const kind=s.contents[id];
  if(kind==='clothes'){const item=pick(P(s.thief).outfit.filter(i=>!s.evidence.includes(i)));s.evidence.push(item);return {kind,item}}
  const cut=(list,real,keep)=>{const others=S.shuffle(list.filter(x=>x!==real),rng).slice(0,keep-1);return list.filter(x=>x===real||others.includes(x))};
  if(kind==='treat'){const type=treatOf(s.treat).type;
   if(!treatType()){s.what=s.what.filter(t=>treatOf(t).type===type);return {kind,type,treats:s.what.slice()}}
   s.what=cut(s.what,s.treat,Math.max(1,Math.ceil(s.what.length/3)));return {kind,treats:s.what.slice()}}
  const floor=roomOf(s.hideout).floor;
  if(floorKnown()===null){s.where=s.where.filter(r=>roomOf(r).floor===floor);return {kind,floor,rooms:s.where.slice()}}
  s.where=cut(s.where,s.hideout,Math.max(1,Math.ceil(s.where.length/3)));return {kind,rooms:s.where.slice()};
 }
 // What the evidence has settled so far: the type of treat and the floor, or null.
 const only=list=>new Set(list).size===1?list[0]:null;
 const treatType=()=>only(s.what.map(t=>treatOf(t).type)),floorKnown=()=>only(s.where.map(r=>roomOf(r).floor));

 // ---- the chair ----
 const beginChair=()=>openBallot('chair',[{key:'chair',options:s.players.map(p=>p.id).filter(id=>id!==s.lastChair)}],T.chair,['chair']);
 const stageOf=(id,line)=>Math.min(3,s.known[id].asked[line]+1);
 function seat(id){
  s.chair=id;s.lastChair=id;if(!s.sat.includes(id))s.sat.push(id);s.reply=null;s.question=null;
  // With one subject left to ask about there is nothing to vote on.
  const options=KINDS.filter(k=>stageOf(id,k)===1||targets(id,k).length);if(options.length===1)return chooseLine(options[0]);
  openBallot('question',[{key:'question',options}],T.question,[s.lucky&&'lucky',s.known[id].asked.treat+s.known[id].asked.room+s.known[id].asked.clothes?'question-again':'question'],{except:id});
 }
 // What this person could still say yes to, as far as the board knows.
 const mayLove=(k,t)=>k.fav?k.fav===t:k.ate[t]!==3&&!k.notFav.includes(t)&&(!k.type||treatOf(t).type===k.type);
 const mayBeIn=(k,r)=>k.room?k.room===r:k.been[r]!==3&&!k.notIn.includes(r)&&(k.floor===null||roomOf(r).floor===k.floor);
 // From stage two the group names a treat, a room or an item. Stage three can be asked again about another one.
 function targets(id,line){const k=s.known[id];return line==='clothes'?unknown(id):line==='treat'?(k.fav?[]:s.what.filter(t=>mayLove(k,t))):k.room?[]:s.where.filter(r=>mayBeIn(k,r))}
 const unknown=id=>S.ITEMS.map((_,i)=>i).filter(i=>s.known[id].items[i]===undefined);
 function chooseLine(line){
  const id=s.chair,stage=stageOf(id,line);s.question={line,stage,target:null};
  if(stage===1&&line!=='clothes')return put(null);
  const options=targets(id,line);
  if(options.length===1)return put(options[0]);
  openBallot('target',[{key:'target',options}],T.target,['target-'+line],{except:id});
 }
 // The question is asked. A clothing question covers one item more at each stage. The extra ones favour what the thief wore.
 function put(target){
  const q=s.question,id=s.chair;
  if(q.line==='clothes'){const rest=S.shuffle(unknown(id).filter(i=>i!==target),rng).sort((a,b)=>s.evidence.includes(b)-s.evidence.includes(a));q.target=[target,...rest.slice(0,q.stage-1)]}
  else q.target=target;
  phase('answer',T.answer,['ask-'+q.line+'-'+q.stage]);
 }
 function hint(guilty){let x=rng();const odds=guilty?HINT.guilty:HINT.innocent;for(let i=0;i<4;i++){x-=odds[i];if(x<0)return i}return guilty?2:3}
 function answer(){
  const id=s.chair,p=P(id),k=s.known[id],{line,stage,target}=s.question,before=cleared(id);let value;
  if(line==='treat'){if(stage===1)value=k.type=treatOf(p.fav).type;else if(stage===2)value=k.ate[target]=hint(p.fav===target);else{value=p.fav===target;if(value){k.fav=target;k.type=treatOf(target).type}else k.notFav.push(target)}}
  else if(line==='room'){if(stage===1)value=k.floor=roomOf(p.room).floor;else if(stage===2)value=k.been[target]=hint(p.room===target);else{value=p.room===target;if(value){k.room=target;k.floor=roomOf(target).floor}else k.notIn.push(target)}}
  else{value=target.filter(i=>p.outfit.includes(i));for(const i of target)k.items[i]=p.outfit.includes(i)}
  k.asked[line]++;
  const clear=cleared(id),match=!clear&&matches(line,stage,target,value);
  s.reply={line,stage,target,answer:value,clear,match};
  if(id===s.thief&&stage>1)s.log.push({icon:'🪑',hour:clockHour(),text:'Squirmed when you asked about the '+{treat:'treat',room:'room',clothes:'clothes'}[line]});
  phase('answered',T.answered,[clear&&!before?'answer-clear':match?(stage===2&&line!=='clothes'?'answer-shifty':'answer-match'):stage===3?'answer-truth':'answer-plain']);
 }
 // Does this answer fit what the evidence says about the thief?
 function matches(line,stage,target,value){
  if(line==='clothes')return s.evidence.some(i=>value.includes(i));
  if(stage===2)return value<2;
  const list=line==='treat'?s.what:s.where;
  return stage===1?(line==='treat'?treatType():floorKnown())===value:value&&list.length<=3&&list.includes(target)}
 // In the clear: something they said cannot be true of the thief.
 function cleared(id){const k=s.known[id];
  return s.evidence.some(i=>k.items[i]===false)||!s.what.some(t=>mayLove(k,t))||!s.where.some(r=>mayBeIn(k,r))}
 function afterHour(){
  s.hour++;
  Object.assign(s,{chair:null,question:null,reply:null,outcome:null,room:null,clue:null});
  if(s.hour===Math.floor(s.total/2)&&!s.hunt&&s.what.length>1){beginHunt();return}
  if(s.hour>=s.total)phase('midnight',T.midnight,['midnight']);else beginHour();
 }

 // ---- the thief's tricks: one every second search, and one of their own in the picture hunt ----
 const trickReady=()=>!s.trick&&(s.phase==='hunt'?!s.huntTrick:s.hour-s.trickHour>=2);
 // The goal can only be moved once half the time has gone.
 const trickKinds=()=>S.tricksFor(s.phase==='hunt'?'hunt':s.kind).filter(k=>k!=='goal'||s.half);
 function playTrick(kind){
  if(s.phase==='hunt')s.huntTrick=true;else s.trickHour=s.hour;
  s.trick={id:++s.trickSeq,kind,until:now()+T.trick};s.log.push({icon:S.TRICKS[kind].icon,hour:clockHour(),text:S.TRICKS[kind].log});
  if(kind==='goal'){const seed=int(2**31);for(const level of Object.keys(s.puzzles))s.puzzles[level]=S.dotMoveGoal(s.puzzles[level],S.mulberry(seed))}
  for(const b of s.bots)if(['solve','find'].includes(b.kind))b.at+=3000+rng()*9000;
  say('trick');onChange();
 }

 // ---- the picture hunt ----
 const pictures=new Map();
 const picture=()=>{const k=s.hunt.seed+':'+s.treat;if(!pictures.has(k)){pictures.clear();pictures.set(k,S.scene(s.hunt.seed,s.treat))}return pictures.get(k)};
 function beginHunt(){s.hunt={seed:int(2**31),found:[],tapAt:{}};phase('hunt',T.hunt,['hunt'])}
 function find(p,treat){
  if(s.hunt.found.some(f=>f.treat===treat))return;
  s.hunt.found.push({treat,by:p.id});s.stats[p.id].treatsFound++;s.what=s.what.filter(t=>t!==treat);
  if(s.what.length===1)hurry(900);else if(s.what.length===3)say('hunt-close');
  onChange();
 }
 const endHunt=()=>phase('huntResult',T.huntResult,[s.what.length===1?'hunt-one':'hunt-more']);

 // ---- midnight ----
 function accuse(){openBallot('accuse',[{key:'who',options:s.players.map(p=>p.id)},{key:'what',options:s.what.slice()},{key:'where',options:s.where.slice()}],s.verdicts.length?T.accuse2:T.accuse,[s.verdicts.length?'accuse-last':'accuse'])}
 function judge(w){
  const truth={who:s.thief,what:s.treat,where:s.hideout},n=Object.keys(truth).filter(k=>w[k]===truth[k]).length,last=s.verdicts.length===1;
  s.verdicts.push({who:w.who,what:w.what,where:w.where,right:n});
  if(n===3||last){
   // Your own votes count, whatever the group chose. A part the evidence had already settled counts for everybody who voted.
   // The thief knew the answers all along, so theirs earn no award and no Glory.
   for(const p of s.players){const mine=s.lastVotes[p.id];s.stats[p.id].rightGuesses=mine&&p.id!==s.thief?['who','what','where'].filter(k=>(mine[k]??(s[k]?.length===1?s[k][0]:null))===truth[k]).length:0}
   reveal(n===3);return;
  }
  phase('verdict',T.verdict,['right-'+n]);
 }
 // A thief who left no trail still gets a story: how helpful they pretended to be.
 function cover(){const st=s.stats[s.thief],extra=[];if(st.treatsFound)extra.push({icon:'🔍',hour:startHour()+Math.floor(s.total/2),text:'Helped you find '+st.treatsFound+(st.treatsFound>1?' treats':' treat')+', very innocently'});if(st.puzzles)extra.push({icon:'🧩',hour:11,text:'Solved '+st.puzzles+(st.puzzles>1?' puzzles':' puzzle')+' and looked helpful'});if(!s.sat.includes(s.thief))extra.push({icon:'🪑',hour:11,text:'Never once sat in the chair'});for(const e of extra)if(s.log.length<4)s.log.push(e);s.log.sort((a,b)=>a.hour-b.hour)}
 function reveal(caught){cover();s.caught=caught;s.completed=true;if(!caught)s.log.push({icon:'🌙',hour:12,text:'Slipped away with the '+treatOf(s.treat).name.toLowerCase()});phase('reveal',T.reveal,[caught?'caught':'escaped','treat-'+s.treat])}
 function finish(){phase('done',0,[s.endedEarly?'closing-early':s.caught?'closing-caught':'closing-escaped']);record()}
 function record(){if(s.recorded)return;s.recorded=true;const r=result();try{onResult({...r,players:r.players.map(({bloobie,...p})=>p)})}catch(e){console.error(TITLE+' result failed',e.message)}}

 function advance(){
  switch(s.phase){
   case 'intro':return afterIntro();
   case 'howto':return secrets();
   case 'guide':return s.guidePage<S.guide.length-1?guidePage(s.guidePage+1):secrets();
   case 'secrets':return beginHour();
   case 'clue':case 'room':case 'chair':case 'question':case 'target':case 'accuse':return closeBallot();
   case 'roomResult':return beginPuzzle();
   case 'puzzle':return endPuzzle();
   case 'outcome':return beginChair();
   case 'answer':return answer();
   case 'answered':return afterHour();
   case 'hunt':return endHunt();
   case 'huntResult':return beginHour();
   case 'midnight':case 'verdict':return accuse();
   case 'reveal':return phase('replay',T.replay,['replay']);
   case 'replay':return finish();
  }
 }
 function guidePage(n){s.guidePage=n;phase('guide',T.guide,['guide-'+(n+1)])}

 // ---- computer guests ----
 // How likely each guest looks, using only what is on the board.
 function suspicion(id){
  if(cleared(id))return 0;const k=s.known[id];let x=1+s.stats[id].misses*.25;
  for(const i of s.evidence)if(k.items[i])x*=1.75;
  if(k.type&&treatType()===k.type)x*=2;if(k.floor!==null&&floorKnown()===k.floor)x*=2;
  const heat=[3,1.5,.5,.1];for(const [t,a] of Object.entries(k.ate))if(s.what.includes(t))x*=1+(heat[a]-1)/s.what.length;for(const [r,a] of Object.entries(k.been))if(s.where.includes(r))x*=1+(heat[a]-1)/s.where.length;
  if(k.fav)x*=1+5/s.what.length;if(k.room)x*=1+11/s.where.length;
  return x}
 const mostSuspicious=ids=>ids.map(id=>[id,suspicion(id)*(1+rng()*.2)]).sort((a,b)=>b[1]-a[1])[0][0];
 function planBots(){
  const span=s.deadline?s.deadline-now():0,at=(from,to)=>now()+Math.max(300,Math.min(span?span*.8:Infinity,from+rng()*(to-from)));
  for(const p of s.players.filter(p=>p.bot)){
   const add=(kind,t)=>s.bots.push({id:p.id,kind,at:t});
   if(s.phase==='secrets')add('ready',at(1500,5000));
   else if(VOTES.includes(s.phase)&&s.ballot&&p.id!==s.ballot.except)add('vote',at(5000,16000));
   else if(s.phase==='puzzle'){// Honest guests slip up now and then, and a thief who has already failed once is more careful.
    const spoil=rng()<(p.id===s.thief?(s.room===s.hideout?.6:.2)*(s.stats[p.id].misses?.5:1):.05);add(spoil?'fumble':'solve',at(9000,30000));if(p.id===s.thief&&trickReady()&&rng()<.6)add('trick',at(4000,12000))}
   else if(s.phase==='hunt')add('find',at(4000,12000));
  }
 }
 function botVote(p){
  const mine=p.id===s.thief;
  for(const c of s.ballot.cats){let o=c.options;
   if(c.key==='room'){const good=mine?o.filter(r=>r!==s.hideout):o.filter(r=>s.where.includes(r));o=pick(good.length?good:o)}
   else if(c.key==='chair'){const others=o.filter(id=>id!==p.id&&(mine||!cleared(id)));o=others.length?(mine?pick(others):mostSuspicious(others)):pick(o.filter(id=>id!==p.id))}
   else if(c.key==='who'){const others=o.filter(id=>id!==p.id);if(!others.length)continue;o=mostSuspicious(others)}
   else if(c.key==='question'){const k=s.known[s.chair],worth={treat:k.asked.treat<1?(treatType()?3:1):4/s.what.length,room:k.asked.room<1?(floorKnown()!==null?3:1):4/s.where.length,clothes:unknown(s.chair).some(i=>s.evidence.includes(i))?2.5+k.asked.clothes:.5};o=mine?pick(o):o.map(l=>[l,worth[l]+rng()*.1]).sort((a,b)=>b[1]-a[1])[0][0]}
   else if(c.key==='target'){const hot=s.question.line==='clothes'?o.filter(i=>s.evidence.includes(i)):o;o=pick(hot.length&&!mine?hot:o)}
   else if(c.key==='clue')o=pick(o);
   else{const wrong=mine?o.filter(x=>x!==s.treat&&x!==s.hideout):o;o=pick(wrong.length?wrong:o)}
   castVote(p.id,c.key,o);if(!s.ballot)return}
 }
 function runBot(b){
  const p=P(b.id);
  if(b.kind==='ready')markReady(p);
  else if(b.kind==='vote'&&s.ballot)botVote(p);
  else if(b.kind==='solve')solve(p);
  else if(b.kind==='trick'){if(trickReady())playTrick(pick(trickKinds()))}
  else if(b.kind==='fumble')s.fumbled.push(p.id);
  else if(b.kind==='find'){
   const left=picture().filter(o=>o.kind==='treat'&&!s.hunt.found.some(f=>f.treat===o.id));if(left.length)find(p,pick(left).id);
   if(s.phase==='hunt'&&rng()<.7)s.bots.push({id:p.id,kind:'find',at:now()+5000+rng()*7000});
  }
 }
 function markReady(p){if(!s.ready.includes(p.id))s.ready.push(p.id);if(s.players.filter(present).every(q=>s.ready.includes(q.id)))hurry(1200);onChange()}

 // ---- time ----
 function tick(){
  if(!s||s.paused||s.phase==='done'&&!s.queue.length)return;
  if(s.queue.length&&now()>=s.cueUntil){nextCue();onChange()}
  allIn(); // somebody who had not voted may have dropped off
  for(let k=0;k<60;k++){const due=s.bots.filter(b=>now()>=b.at).sort((a,b)=>a.at-b.at)[0];if(!due)break;s.bots.splice(s.bots.indexOf(due),1);const serial=s.serial;runBot(due);if(s.serial!==serial)break}
  if(s.phase==='puzzle'&&!s.half&&now()-s.phaseAt>=s.puzzleMs/2){s.half=true;onChange()}
  if(s.trick&&now()>=s.trick.until){s.trick=null;onChange()}
  if(s.deadline&&now()>=s.deadline)advance();
 }
 function pause(value){
  if(!!value===s.paused)return;
  if(value){s.remaining=s.deadline?Math.max(0,s.deadline-now()):0;s.pausedAt=now()}
  else{const gap=now()-s.pausedAt;if(s.deadline)s.deadline+=gap;s.phaseAt+=gap;s.cueUntil+=gap;if(s.trick)s.trick.until+=gap;for(const b of s.bots)b.at+=gap}
  s.paused=!!value;s.serial++;onChange();
 }

 function command(m,c={}){
  if(!s||c.matchId!==s.id||m.role==='tv')fail('That match has changed.',403);
  tick();
  const host=m.role==='host',me=P(m.id);
  if(c.type==='finishEarly'){if(!host)fail('Host only.',403);if(s.phase!=='done'){s.paused=false;if(!s.completed)s.endedEarly=true;finish()}return}
  if(c.type==='manorPause'){if(!host||s.phase==='done')fail('Host only.',403);pause(c.value);return}
  if(s.paused)fail('The game is paused.');
  if(c.phase!==s.phase||c.serial!==s.serial){
   // A tap that lands just as the clock runs out is not an error; anything else out of date is refused.
   if(['manorVote','manorSolve','manorTap','manorTrick','manorHint','manorReady'].includes(c.type))return;
   fail('That moment has passed.',409);
  }
  if(c.type==='manorHowTo'&&s.phase==='howto'){if(!host)fail('Host only.',403);if(typeof c.value!=='boolean')fail('Choose Yes or No.',400);if(c.value)guidePage(0);else secrets();return}
  if(c.type==='manorGuide'&&s.phase==='guide'){
   if(!host)fail('Host only.',403);
   if(c.value==='skip')secrets();else if(c.value==='next')advance();else if(c.value==='back')guidePage(Math.max(0,s.guidePage-1));else fail('Unknown guide action.',400);return;
  }
  if(c.type==='manorNext'){if(!host)fail('Host only.',403);if(!NEXT.includes(s.phase))fail('This part finishes by itself.');advance();return}
  if(!me||me.bot)fail('Only contestants can do that.',403);
  if(c.type==='manorReady'&&s.phase==='secrets'){markReady(me);return}
  if(c.type==='manorVote'&&s.ballot){const v=c.value;if(!v||typeof v!=='object')fail('Choose one of the options shown.',400);castVote(me.id,v.key,v.option);return}
  if(c.type==='manorSolve'&&s.phase==='puzzle'){
   if(s.fumbled.includes(me.id))return;
   if(!S.solved(s.puzzles[me.level],c.value))fail('Not quite. Try again.',400);
   solve(me);return;
  }
  if(c.type==='manorFumble'&&s.phase==='puzzle'){if(me.id!==s.thief)fail('Keep trying.',403);if(s.solved[me.id]===undefined&&!s.fumbled.includes(me.id)){s.fumbled.push(me.id);onChange()}return}
  if(c.type==='manorHint'&&s.phase==='puzzle'){
   if(s.solved[me.id]!==undefined||s.fumbled.includes(me.id))return;if(!s.hints[me.id])fail('You have used both of your hints.');
   s.hints[me.id]--;if(!s.hinted.includes(me.id))s.hinted.push(me.id);onChange();return;
  }
  if(c.type==='manorTrick'&&['puzzle','hunt'].includes(s.phase)){
   if(me.id!==s.thief)fail('Keep trying.',403);if(!trickKinds().includes(c.value))fail('Choose one of the tricks shown.',400);if(!trickReady())fail('Your next trick is not ready yet.');playTrick(c.value);return;
  }
  if(c.type==='manorTap'&&s.phase==='hunt'){
   const {x,y}=c.value||{};if(!Number.isFinite(x)||!Number.isFinite(y))fail('Tap the picture.',400);
   if(now()<(s.hunt.tapAt[me.id]||0))return;s.hunt.tapAt[me.id]=now()+T.tapGap;
   const o=S.hit(picture(),x,y,s.hunt.found.map(f=>f.treat));if(o)find(me,o.id);return;
  }
  fail('That is not available now.');
 }

 // ---- results ----
 function awards(){
  const humans=s.players.filter(p=>!p.bot),out=[];
  const give=(title,icon,unit,metric,low=false)=>{const vals=humans.map(p=>[p.id,metric(s.stats[p.id])]).filter(([,v])=>v!==null&&v>0);if(!vals.length)return;const best=low?Math.min(...vals.map(v=>v[1])):Math.max(...vals.map(v=>v[1])),ids=vals.filter(v=>v[1]===best).map(v=>v[0]);
   out.push({title,icon,value:low?Math.round(best/100)/10:best,unit,bonusPence:CASH.award,recipientIds:ids,recipients:ids.map(id=>P(id).name)})};
  give('Sharp Eyes','🔍',' treats spotted',st=>st.treatsFound);
  give('Quick Hands','🧩','s fastest puzzle',st=>st.fastestMs,true);
  give('Super Sleuth','🕵️',' right at midnight',st=>st.rightGuesses);
  return out;
 }
 function result(){
  const done=s.completed&&!s.endedEarly,list=done?awards():[],guests=s.players.filter(p=>p.id!==s.thief).map(p=>p.id),winners=!done?[]:s.caught?guests:[s.thief];
  const rows=s.players.map(({outfit,level,fav,room,...p})=>{const st=s.stats[p.id],thief=p.id===s.thief,award=list.filter(a=>a.recipientIds.includes(p.id)).length*CASH.award;
   return {...p,side:thief?'thief':'guests',stats:{...st,thief:thief?1:0,caught:done&&thief&&s.caught?1:0,escaped:done&&thief&&!s.caught?1:0,solvedCase:done&&!thief&&s.caught?1:0,awardBonusPence:award,
    gameCashPence:done?st.puzzles*CASH.puzzle+st.treatsFound*CASH.treat+(thief?0:st.rightGuesses*CASH.right)+(winners.includes(p.id)?(thief?CASH.thief:CASH.guests):0):0}}});
  floorPayouts(rows,done?(s.caught?'guests':'thief'):null,!done);
  // A match with no computer guests counts towards Glory and family cash; one the host ended early pays what was earned but credits no win.
  return {gameId:'manor',matchId:s.id,mode:'hidden',contentMode:'full',gloryEligible:!s.players.some(p=>p.bot),completed:done,endedEarly:!done,winnerIds:winners,thiefId:s.thief,thiefName:P(s.thief).name,caught:done?!!s.caught:null,treat:s.treat,room:s.hideout,awards:list,players:rows.map(({side,...p})=>p)};
 }

 // ---- views ----
 function view(m){
  if(!s)return null;
  const tv=m.role==='tv',me=tv?null:P(m.id),over=['reveal','replay','done'].includes(s.phase),b=s.ballot,thief=me?.id===s.thief;
  const solvedByMe=me&&s.solved[me.id]!==undefined,res=s.phase==='done'?result():null;
  const mustAct=me&&!me.bot&&!s.paused&&(s.phase==='secrets'&&!s.ready.includes(me.id)||b&&me.id!==b.except&&!complete(me.id)||s.phase==='puzzle'&&!solvedByMe&&!s.fumbled.includes(me.id)||s.phase==='hunt');
  return {id:s.id,gameId:'manor',phase:s.phase,serial:s.serial,round:s.hour,done:s.phase==='done',paused:s.paused,mainScreen:tv,playerIndex:s.players.findIndex(p=>p.id===m.id),
   deadline:s.paused?0:s.deadline,remaining:s.paused?s.remaining:0,settings:{...s.settings},actionWindow:mustAct?s.id+':'+s.phase+':'+s.hour+':'+s.verdicts.length+(b?.tie?':tie':''):null,cues:tv?s.cues:[],cueSeq:s.cueSeq,
   manor:{host:m.role==='host',canNext:m.role==='host'&&!s.paused&&NEXT.includes(s.phase),self:me?.id||null,hour:s.hour,total:s.total,clock:Math.min(12,s.phase==='accuse'||over||['midnight','verdict'].includes(s.phase)?12:clockHour()),hourName:hourName(Math.min(12,clockHour())),guidePage:s.guidePage,
    players:s.players.map(p=>({id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,bot:p.bot,known:structuredClone(s.known[p.id]),sat:s.sat.includes(p.id),clear:cleared(p.id),tries:s.tries[p.id].slice(),ready:s.ready.includes(p.id),away:!present(p),
     ...(s.phase==='puzzle'?{solved:s.solved[p.id]!==undefined}:{}),...(b?{voted:p.id===b.except?null:complete(p.id)}:{}),...(over?{thief:p.id===s.thief,outfit:p.outfit,fav:p.fav,room:p.room}:{})})),
    rooms:Object.fromEntries(Object.entries(s.rooms).map(([id,r])=>[id,{status:r.status,by:r.by,finding:r.finding,clue:s.contents[id],possible:s.where.includes(id)}])),
    evidence:s.evidence.slice(),where:s.where.slice(),what:s.what.slice(),treatType:treatType(),floor:floorKnown(),clue:s.clue,clues:s.phase==='clue'?Object.fromEntries(KINDS.map(k=>[k,{settled:settled(k),rooms:roomsFor(k)}])):null,lucky:s.lucky,
    // Search and chair votes are open, as they would be round a table. Question and midnight votes show totals only.
    ballot:b?{kind:b.kind,tie:b.tie,cats:b.cats,except:b.except,fixed:b.fixed,mine:me?b.votes[me.id]||{}:{},open:['clue','room','chair'].includes(b.kind)?b.votes:null,
     totals:Object.fromEntries(b.cats.map(c=>[c.key,Object.fromEntries(c.options.map(o=>[o,Object.values(b.votes).filter(v=>v[c.key]===o).length]))]))}:null,
    room:s.room,roomVotes:s.phase==='roomResult'?s.lastVotes:null,
    puzzle:s.phase==='puzzle'?{type:s.kind,solved:Object.keys(s.solved).length,of:s.players.filter(present).length,...(me?{data:s.puzzles[me.level],mine:solvedByMe,fumbled:s.fumbled.includes(me.id),hints:s.hints[me.id]}:{})}:null,
    trick:s.trick,
    // Only the thief is told about their tricks.
    ...(thief&&['puzzle','hunt'].includes(s.phase)?{tricks:{ready:trickReady(),kinds:trickKinds(),later:s.phase==='puzzle'&&!s.half&&S.tricksFor(s.kind).includes('goal')?['goal']:[],next:s.phase==='hunt'?null:s.trickHour+3}}:{}),
    outcome:s.phase==='outcome'?s.outcome:null,chair:s.chair,question:s.question,reply:s.reply,
    hunt:s.hunt&&s.phase==='hunt'?{picture:picture(),found:s.hunt.found}:null,
    verdicts:s.verdicts,
    // The only private part of a view: your own outfit, favourite treat and room. For the thief, those are the treat and the hiding place.
    secret:me?{thief,outfit:me.outfit,fav:me.fav,room:me.room}:null,
    solution:over?{who:s.thief,what:s.treat,where:s.hideout,caught:s.caught??null,log:s.log.slice(0,1).concat(s.log.slice(1).slice(-4))}:null},
   ...(res?{ceremonyReady:true,ceremonyResult:res}:{})};
 }
 return {active,start,tick,command,view,stop:()=>{s=null;pictures.clear()},testState:()=>s};
}
module.exports={createManorLan,MIN_PLAYERS,MAX_PLAYERS,T,DEBATE,CASH,NEXT,ROUNDS};
