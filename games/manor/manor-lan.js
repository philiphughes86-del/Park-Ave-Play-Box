'use strict';
// Midnight at Park Manor 0.1: the hidden thief game for 4–8 players (rules agreed with Phil on 23 December 2026).
// One player is secretly the thief. They took a treat and hid it in a room; everyone wore four of seven items.
// Each hour: vote for a room → everybody solves the same puzzle → if every single person is right the room is dusted,
// otherwise the TV names whoever missed and the room is locked for good → vote somebody into the chair → vote for a
// question → they choose which of two true answers to give, and the board shows what they skipped.
// Halfway through, one picture hunt narrows down the treat. At midnight the group has two guesses at who, what and where.
// The server owns every secret: phones only receive their own outfit, and only the thief's phone sees what rooms hold.
const {randomBytes}=require('node:crypto');
const S=require('./manor-shared');
const D=require('../../dialogue/manor');
const {childProfile}=require('../../family-roles');
const {floorPayouts}=require('../lost-in-translation/lost-lan');
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status})};
const MIN_PLAYERS=4,MAX_PLAYERS=8,TITLE='Midnight at Park Manor';
const WHO_ROOMS=7;
const DEBATE=Object.freeze({short:45000,normal:75000,long:120000});
const T=Object.freeze({intro:9000,howto:20000,guide:60000,secrets:45000,tie:20000,roomResult:6000,puzzle:75000,lastOne:25000,outcome:10000,chair:35000,question:25000,answer:25000,answered:11000,hunt:75000,huntResult:9000,midnight:8000,accuse:90000,verdict:9000,accuse2:75000,reveal:13000,replay:16000,grace:3000,tapGap:400});
// The host can move these on early; ballots and puzzles also finish by themselves once everybody has acted.
const NEXT=Object.freeze(['intro','secrets','room','roomResult','outcome','chair','question','answered','hunt','huntResult','midnight','accuse','verdict','reveal','replay']);
const CASH=Object.freeze({puzzle:1000,treat:500,right:2000,guests:6000,thief:10000,award:2500});
const roomOf=id=>S.ROOMS.find(r=>r.id===id),treatOf=id=>S.TREATS.find(t=>t.id===id);
const hourName=h=>h>=12?'midnight':h+' o’clock';

function createManorLan({now=Date.now,rng=Math.random,fast=false,onChange=()=>{},onResult=()=>{},chooseVoice=()=>null,isOnline=()=>true}={}){
 let s=null;
 const voiceRotation={}; // keep one-per-match lines varied across consecutive games
 const int=n=>S.int(rng,n),pick=a=>a[int(a.length)],active=()=>!!s,P=id=>s.players.find(p=>p.id===id);
 const present=p=>p.bot||isOnline(p.id);

 // ---- the inspector ----
 const pool=id=>D.lines.filter(l=>l.id===id||l.id.startsWith(id+'-v'));
 function makeCue(id){
  const lines=pool(id);if(!lines.length)return null;
  const n=voiceRotation[id]||0,line=lines[n%lines.length];voiceRotation[id]=n+1;
  let clip=null;if(s.settings.voice)try{clip=chooseVoice(line.text,{slot:1,fallback:lines.map(l=>l.id)})}catch{}
  const text=clip?.bank&&clip.text?clip.text:line.text;
  return {cue:{line:D.lines.find(l=>l.text===text)?.id||line.id,slot:1,speak:true,preparedOnly:true,...(clip?.bank?clip:{bank:false}),text,speaker:D.presenter},
   dwell:fast?0:clip?.bank?Math.max(900,(clip.duration||0)+250):Math.min(7000,Math.max(1800,text.length*55))}}
 // Lines play one after another and never hold up a player. Returns how long the whole run takes.
 function say(ids){const run=[ids].flat().filter(Boolean).map(makeCue).filter(Boolean);if(!run.length)return 0;s.queue=run;nextCue();return run.reduce((t,c)=>t+c.dwell,0)}
 function nextCue(){const c=s.queue.shift();if(!c)return;s.cues=[{id:++s.cueSeq,...c.cue}];s.cueUntil=now()+c.dwell;if(!c.dwell&&s.queue.length)nextCue()}
 function phase(name,ms,lines=[]){s.phase=name;s.serial++;s.bots=[];const spoken=say(lines);s.deadline=ms?now()+Math.max(ms,spoken+600):0;s.phaseAt=now();planBots();onChange()}
 const hurry=ms=>{s.deadline=Math.min(s.deadline||Infinity,now()+ms)};

 // ---- setup ----
 function start(players,config={}){
  if(s)fail(TITLE+' is already running.');
  if(!Array.isArray(players)||players.length<MIN_PLAYERS||players.length>MAX_PLAYERS||new Set(players.map(p=>p.id)).size!==players.length)fail(TITLE+' needs 4–8 contestants. Add computer guests to reach four.',400);
  if(players.every(p=>p.bot)&&config.simulation!==true)fail(TITLE+' needs at least one human contestant.',400);
  const difficulty=['easy','normal','hard'].includes(config.difficulty)?config.difficulty:'normal',debate=Object.hasOwn(DEBATE,config.debate)?config.debate:'normal';
  const never=Array.isArray(config.neverThief)?config.neverThief:[],suspects=players.filter(p=>!never.includes(p.id)),total=players.length>=7?5:4;
  const sets=S.shuffle(outfits(),rng),roster=S.shuffle(players,rng);
  s={id:randomBytes(12).toString('hex'),phase:'',serial:0,deadline:0,phaseAt:0,paused:false,remaining:0,hour:0,total,round:0,
   settings:{difficulty,debate,showHowTo:config.showHowTo!==false,voice:config.voice!==false,music:config.music!==false,sound:config.sound!==false,simulation:config.simulation===true},
   players:players.map(p=>({id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,profileId:p.profileId,bot:!!p.bot,level:childProfile(p.profileId)?'child':difficulty,outfit:sets[roster.indexOf(p)]})),
   stats:Object.fromEntries(players.map(p=>[p.id,{puzzles:0,fastestMs:null,treatsFound:0,rightGuesses:0,misses:0}])),
   thief:pick(suspects.length?suspects:players).id,treat:pick(S.TREATS).id,hideout:null,contents:{},
   rooms:Object.fromEntries(S.ROOMS.map(r=>[r.id,{status:'open',by:[],finding:null}])),
   evidence:[],where:S.ROOMS.map(r=>r.id),what:S.TREATS.map(t=>t.id),known:Object.fromEntries(players.map(p=>[p.id,{}])),
   ready:[],ballot:null,room:null,lastVotes:null,puzzles:null,solved:{},fumbled:[],outcome:null,chair:null,lastChair:null,questions:[],question:null,reply:null,
   hunt:null,verdicts:[],log:[],bots:[],cues:[],queue:[],cueSeq:0,cueUntil:0,guidePage:0,endedEarly:false,completed:false,recorded:false};
  const mix=S.shuffle(['here',...Array(WHO_ROOMS).fill('who'),...Array(S.ROOMS.length-1-WHO_ROOMS).fill('where')],rng);
  S.ROOMS.forEach((r,i)=>{s.contents[r.id]=mix[i];if(mix[i]==='here')s.hideout=r.id});
  s.log.push({icon:treatOf(s.treat).icon,hour:startHour(),text:'Hid the '+treatOf(s.treat).name.toLowerCase()+' in '+S.place(s.hideout)});
  phase('intro',T.intro,['welcome','crime']);return s.id;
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
  if(voters().filter(present).every(p=>complete(p.id))&&!b.closing){b.closing=true;hurry(T.grace)}
  onChange();
 }
 function count(){const b=s.ballot,winners={...b.fixed},tied=[];
  for(const c of b.cats){const score=new Map(c.options.map(o=>[o,0]));for(const v of Object.values(b.votes))if(v[c.key]!==undefined)score.set(v[c.key],score.get(v[c.key])+1);
   const top=Math.max(...score.values()),best=c.options.filter(o=>score.get(o)===top);
   if(best.length===1||b.tie||!top)winners[c.key]=pick(best);else tied.push({key:c.key,options:best})}
  return {winners,tied}}
 function closeBallot(){
  const b=s.ballot,{winners,tied}=count();
  if(!b.tie)s.lastVotes=structuredClone(b.votes);else for(const [id,v] of Object.entries(b.votes))s.lastVotes[id]={...s.lastVotes[id],...v};
  if(tied.length){Object.assign(b,{cats:tied,fixed:winners,votes:{},tie:true,closing:false});phase(b.kind,T.tie,['tie']);return}
  const kind=b.kind;s.ballot=null;
  if(kind==='room')chooseRoom(winners.room);
  else if(kind==='chair')seat(winners.chair);
  else if(kind==='question'){s.question=s.questions[winners.question];phase('answer',T.answer,['answer'])}
  else judge(winners);
 }

 // ---- an hour ----
 const openRooms=()=>S.ROOMS.map(r=>r.id).filter(id=>s.rooms[id].status==='open');
 function beginHour(){s.room=null;s.chair=null;s.reply=null;s.outcome=null;s.round=s.hour;openBallot('room',[{key:'room',options:openRooms()}],DEBATE[s.settings.debate],[s.hour===0?'room-first':s.hour===s.total-1?'room-last':'room'])}
 function chooseRoom(id){
  s.room=id;const mine=s.lastVotes[s.thief]?.room;
  if(mine&&mine!==id&&s.contents[id]!=='where')s.log.push({icon:'🗳️',hour:clockHour(),text:'Tried to send you to '+S.place(mine)+' instead of '+S.place(id)});
  phase('roomResult',T.roomResult,['go-'+id]);
 }
 function beginPuzzle(){
  const r=roomOf(s.room),seed=int(2**31);s.puzzles={};s.solved={};s.fumbled=[];
  for(const level of new Set(s.players.map(p=>p.level)))s.puzzles[level]=S.makePuzzle(r.puzzle,level,S.mulberry(seed));
  phase('puzzle',T.puzzle,['puzzle']);
 }
 function solve(p){
  if(s.solved[p.id]!==undefined)return;
  const ms=Math.max(0,now()-s.phaseAt),st=s.stats[p.id];s.solved[p.id]=ms;st.puzzles++;st.fastestMs=st.fastestMs===null?ms:Math.min(st.fastestMs,ms);
  const left=s.players.filter(q=>present(q)&&s.solved[q.id]===undefined);
  if(!left.length)hurry(900);else if(left.length===1&&s.deadline-now()>T.lastOne){hurry(T.lastOne);say('last-one')}
  onChange();
 }
 function endPuzzle(){
  // Somebody whose phone has dropped off cannot lock a room for everybody else.
  const missed=s.players.filter(p=>present(p)&&s.solved[p.id]===undefined).map(p=>p.id),room=s.rooms[s.room];
  for(const id of missed)s.stats[id].misses++;
  if(missed.length){
   Object.assign(room,{status:'locked',by:missed});s.outcome={room:s.room,missed,finding:null};
   if(s.fumbled.includes(s.thief)&&missed.includes(s.thief))s.log.push({icon:'🔒',hour:clockHour(),text:'Got '+S.place(s.room)+' locked on purpose'});
   phase('outcome',T.outcome,[missed.length===1?'locked-one':'locked-many']);return;
  }
  const finding=dust(s.room);Object.assign(room,{status:'dusted',finding});s.outcome={room:s.room,missed:[],finding};
  phase('outcome',T.outcome,['dusted',finding.kind==='who'?'item-'+S.ITEMS[finding.item].id:finding.kind==='here'?'found-here':'crumbs']);
 }
 // A room never gives an empty clue: a used-up kind of evidence turns into the other kind.
 function dust(id){
  let kind=s.contents[id];const fresh=P(s.thief).outfit.filter(i=>!s.evidence.includes(i));
  if(kind==='here'){s.where=[id];return {kind:'here'}}
  s.where=s.where.filter(r=>r!==id);
  if(kind==='where'&&s.where.length===1&&fresh.length)kind='who';
  if(kind==='who'&&!fresh.length)kind='where';
  if(kind==='who'){const item=pick(fresh);s.evidence.push(item);return {kind,item}}
  const others=S.shuffle(s.where.filter(r=>r!==s.hideout),rng),keep=Math.max(1,Math.ceil(s.where.length/3));
  s.where=S.ROOMS.map(r=>r.id).filter(r=>r===s.hideout||others.slice(0,keep-1).includes(r));
  return {kind:'where',rooms:s.where.slice()};
 }
 const beginChair=()=>openBallot('chair',[{key:'chair',options:s.players.map(p=>p.id).filter(id=>id!==s.lastChair)}],T.chair,['chair']);
 function seat(id){
  s.chair=id;s.lastChair=id;s.reply=null;s.question=null;s.questions=askable(id);
  openBallot('question',[{key:'question',options:s.questions.map((_,i)=>i)}],T.question,['question'],{except:id});
 }
 // Three pairs of things this player has not answered yet, leaning towards items the thief is known to have worn.
 function askable(id){
  const unknown=S.shuffle(S.ITEMS.map((_,i)=>i).filter(i=>typeof s.known[id][i]!=='boolean'),rng),hot=unknown.filter(i=>s.evidence.includes(i)),out=[];
  const add=pair=>{const p=pair.slice().sort((a,b)=>a-b);if(p.length===2&&p[0]!==p[1]&&!out.some(q=>q.join()===p.join()))out.push(p)};
  for(const h of hot.slice(0,2)){const rest=unknown.filter(i=>i!==h&&!hot.includes(i));add([h,rest.length?pick(rest):pick(unknown.filter(i=>i!==h))])}
  for(let k=0;out.length<3&&k<200;k++){const a=pick(unknown);add([a,pick(unknown.filter(i=>i!==a))])}
  return S.shuffle(out,rng).slice(0,3);
 }
 function answer(item){
  const id=s.chair,other=s.question.find(i=>i!==item),worn=P(id).outfit.includes(item);
  s.known[id][item]=worn;if(typeof s.known[id][other]!=='boolean')s.known[id][other]='skipped';
  s.reply={item,worn,skipped:other};
  const hot=s.evidence.includes(item),dodge=s.evidence.includes(other);
  if(id===s.thief&&dodge&&!hot)s.log.push({icon:S.ITEMS[other].icon,hour:clockHour(),text:'Kept quiet about the '+S.ITEMS[other].name});
  phase('answered',T.answered,[hot?(worn?'answer-match':'answer-clear'):dodge?'answer-dodge':'answer-plain']);
 }
 function afterHour(){
  s.hour++;s.chair=null;s.question=null;s.reply=null;s.outcome=null;s.room=null;
  if(s.hour===Math.floor(s.total/2)&&!s.hunt){beginHunt();return}
  if(s.hour>=s.total)phase('midnight',T.midnight,['midnight']);else beginHour();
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
   for(const p of s.players){const mine=s.lastVotes[p.id];s.stats[p.id].rightGuesses=mine?['who','what','where'].filter(k=>(mine[k]??(s[k]?.length===1?s[k][0]:null))===truth[k]).length:0}
   reveal(n===3);return;
  }
  phase('verdict',T.verdict,['right-'+n]);
 }
 // A thief who left no trail still gets a story: how helpful they pretended to be.
 function cover(){const st=s.stats[s.thief],extra=[];if(st.treatsFound)extra.push({icon:'🔍',hour:startHour()+Math.floor(s.total/2),text:'Helped you find '+st.treatsFound+(st.treatsFound>1?' treats':' treat')+', very innocently'});if(st.puzzles)extra.push({icon:'🧩',hour:11,text:'Solved '+st.puzzles+(st.puzzles>1?' puzzles':' puzzle')+' and looked helpful'});if(!Object.keys(s.known[s.thief]).length)extra.push({icon:'🪑',hour:11,text:'Never once sat in the chair'});for(const e of extra)if(s.log.length<4)s.log.push(e);s.log.sort((a,b)=>a.hour-b.hour)}
 function reveal(caught){cover();s.caught=caught;s.completed=true;if(!caught)s.log.push({icon:'🌙',hour:12,text:'Slipped away with the '+treatOf(s.treat).name.toLowerCase()});phase('reveal',T.reveal,[caught?'caught':'escaped','treat-'+s.treat])}
 function finish(){phase('done',0,[s.endedEarly?'closing-early':s.caught?'closing-caught':'closing-escaped']);record()}
 function record(){if(s.recorded)return;s.recorded=true;const r=result();try{onResult({...r,players:r.players.map(({bloobie,...p})=>p)})}catch(e){console.error(TITLE+' result failed',e.message)}}

 function advance(){
  switch(s.phase){
   case 'intro':return afterIntro();
   case 'howto':return secrets();
   case 'guide':return s.guidePage<S.guide.length-1?guidePage(s.guidePage+1):secrets();
   case 'secrets':return beginHour();
   case 'room':case 'chair':case 'question':case 'accuse':return closeBallot();
   case 'roomResult':return beginPuzzle();
   case 'puzzle':return endPuzzle();
   case 'outcome':return beginChair();
   case 'answer':return answer(pick(s.question));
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
 const cleared=id=>s.evidence.some(i=>s.known[id][i]===false);
 const suspicion=id=>(cleared(id)?-50:0)+s.evidence.filter(i=>s.known[id][i]===true).length*2+s.evidence.filter(i=>s.known[id][i]==='skipped').length*1.5+s.stats[id].misses;
 const mostSuspicious=(ids)=>ids.map(id=>[id,suspicion(id)+rng()]).sort((a,b)=>b[1]-a[1])[0][0];
 function planBots(){
  const span=s.deadline?s.deadline-now():0,at=(from,to)=>now()+Math.max(300,Math.min(span*.8,from+rng()*(to-from)));
  for(const p of s.players.filter(p=>p.bot)){
   const add=(kind,t)=>s.bots.push({id:p.id,kind,at:t});
   if(s.phase==='secrets')add('ready',at(1500,5000));
   else if(['room','chair','question','accuse'].includes(s.phase)&&s.ballot&&p.id!==s.ballot.except)add('vote',at(5000,16000));
   else if(s.phase==='puzzle'){const spoil=p.id===s.thief&&(s.contents[s.room]==='here'?rng()<.6:s.contents[s.room]==='who'?rng()<.3:false);add(spoil?'fumble':'solve',at(9000,30000))}
   else if(s.phase==='answer'&&p.id===s.chair)add('answer',at(3500,8000));
   else if(s.phase==='hunt')add('find',at(12000,30000));
  }
 }
 function botVote(p){
  const mine=p.id===s.thief;
  for(const c of s.ballot.cats){let o=c.options;
   if(c.key==='room'){const good=mine?o.filter(r=>s.contents[r]==='where'):o.filter(r=>s.where.includes(r));o=pick(good.length&&rng()<.6?good:o)}
   else if(c.key==='chair'||c.key==='who'){const others=o.filter(id=>id!==p.id);if(!others.length)continue;o=mostSuspicious(others)}
   else if(c.key==='question'){const hot=o.filter(i=>s.questions[i].some(x=>s.evidence.includes(x)));o=pick(hot.length&&!mine?hot:o)}
   else{const wrong=mine?o.filter(x=>x!==s.treat&&x!==s.hideout):o;o=pick(wrong.length?wrong:o)}
   castVote(p.id,c.key,o);if(!s.ballot)return}
 }
 function runBot(b){
  const p=P(b.id);
  if(b.kind==='ready')markReady(p);
  else if(b.kind==='vote'&&s.ballot)botVote(p);
  else if(b.kind==='solve')solve(p);
  else if(b.kind==='fumble')s.fumbled.push(p.id);
  else if(b.kind==='answer'){
   const [a,c]=s.question,safe=s.question.filter(i=>!s.evidence.includes(i)),clears=s.question.filter(i=>s.evidence.includes(i)&&!p.outfit.includes(i));
   answer(clears.length?clears[0]:p.id===s.thief&&safe.length?pick(safe):pick([a,c]));
  }else if(b.kind==='find'){
   const left=picture().filter(o=>o.kind==='treat'&&!s.hunt.found.some(f=>f.treat===o.id));if(left.length)find(p,pick(left).id);
   if(s.phase==='hunt'&&rng()<.7)s.bots.push({id:p.id,kind:'find',at:now()+14000+rng()*16000});
  }
 }
 function markReady(p){if(!s.ready.includes(p.id))s.ready.push(p.id);if(s.players.filter(present).every(q=>s.ready.includes(q.id)))hurry(1200);onChange()}

 // ---- time ----
 function tick(){
  if(!s||s.paused||s.phase==='done'&&!s.queue.length)return;
  if(s.queue.length&&now()>=s.cueUntil){nextCue();onChange()}
  for(let k=0;k<60;k++){const due=s.bots.filter(b=>now()>=b.at).sort((a,b)=>a.at-b.at)[0];if(!due)break;s.bots.splice(s.bots.indexOf(due),1);const serial=s.serial;runBot(due);if(s.serial!==serial)break}
  if(s.deadline&&now()>=s.deadline)advance();
 }
 function pause(value){
  if(!!value===s.paused)return;
  if(value){s.remaining=s.deadline?Math.max(0,s.deadline-now()):0;s.pausedAt=now()}
  else{const gap=now()-s.pausedAt;if(s.deadline)s.deadline+=gap;s.phaseAt+=gap;s.cueUntil+=gap;for(const b of s.bots)b.at+=gap}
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
   if(['manorVote','manorSolve','manorTap','manorReady','manorAnswer'].includes(c.type))return;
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
  if(c.type==='manorAnswer'&&s.phase==='answer'){if(me.id!==s.chair)fail('Only the person in the chair can answer.',403);if(!s.question.includes(c.value))fail('Choose one of the two answers.',400);answer(c.value);return}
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
  const rows=s.players.map(({outfit,level,...p})=>{const st=s.stats[p.id],thief=p.id===s.thief,award=list.filter(a=>a.recipientIds.includes(p.id)).length*CASH.award;
   return {...p,side:thief?'thief':'guests',stats:{...st,thief:thief?1:0,caught:done&&thief&&s.caught?1:0,escaped:done&&thief&&!s.caught?1:0,solvedCase:done&&!thief&&s.caught?1:0,awardBonusPence:award,
    gameCashPence:done?st.puzzles*CASH.puzzle+st.treatsFound*CASH.treat+(thief?0:st.rightGuesses*CASH.right)+(winners.includes(p.id)?(thief?CASH.thief:CASH.guests):0):0}}});
  floorPayouts(rows,done?(s.caught?'guests':'thief'):null,!done);
  // Like the other games: only a finished match with no computer guests counts towards Glory and family cash.
  return {gameId:'manor',matchId:s.id,mode:'hidden',contentMode:'full',gloryEligible:done&&!s.players.some(p=>p.bot),completed:done,winnerIds:winners,thiefId:s.thief,thiefName:P(s.thief).name,caught:done?!!s.caught:null,treat:s.treat,room:s.hideout,awards:list,players:rows.map(({side,...p})=>p)};
 }

 // ---- views ----
 function view(m){
  if(!s)return null;
  const tv=m.role==='tv',me=tv?null:P(m.id),over=['reveal','replay','done'].includes(s.phase),b=s.ballot,thief=me?.id===s.thief;
  const solvedByMe=me&&s.solved[me.id]!==undefined,res=s.phase==='done'?result():null;
  const mustAct=me&&!me.bot&&!s.paused&&(s.phase==='secrets'&&!s.ready.includes(me.id)||b&&me.id!==b.except&&!complete(me.id)||s.phase==='puzzle'&&!solvedByMe&&!s.fumbled.includes(me.id)||s.phase==='answer'&&me.id===s.chair||s.phase==='hunt');
  return {id:s.id,gameId:'manor',phase:s.phase,serial:s.serial,round:s.hour,done:s.phase==='done',paused:s.paused,mainScreen:tv,playerIndex:s.players.findIndex(p=>p.id===m.id),
   deadline:s.paused?0:s.deadline,remaining:s.paused?s.remaining:0,settings:{...s.settings},actionWindow:mustAct?s.id+':'+s.phase+':'+s.hour+':'+s.verdicts.length+(b?.tie?':tie':''):null,cues:tv?s.cues:[],cueSeq:s.cueSeq,
   manor:{host:m.role==='host',canNext:m.role==='host'&&!s.paused&&NEXT.includes(s.phase),self:me?.id||null,hour:s.hour,total:s.total,clock:Math.min(12,s.phase==='accuse'||over||['midnight','verdict'].includes(s.phase)?12:clockHour()),hourName:hourName(Math.min(12,clockHour())),guidePage:s.guidePage,
    players:s.players.map(p=>({id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,bot:p.bot,known:{...s.known[p.id]},clear:cleared(p.id),ready:s.ready.includes(p.id),away:!present(p),
     ...(s.phase==='puzzle'?{solved:s.solved[p.id]!==undefined}:{}),...(b?{voted:p.id===b.except?null:complete(p.id)}:{}),...(over?{thief:p.id===s.thief,outfit:p.outfit}:{})})),
    rooms:Object.fromEntries(Object.entries(s.rooms).map(([id,r])=>[id,{status:r.status,by:r.by,finding:r.finding,possible:s.where.includes(id)}])),
    evidence:s.evidence.slice(),where:s.where.slice(),what:s.what.slice(),
    // Room and chair votes are open, as they would be round a table. Question and midnight votes show totals only.
    ballot:b?{kind:b.kind,tie:b.tie,cats:b.cats,except:b.except,fixed:b.fixed,mine:me?b.votes[me.id]||{}:{},open:['room','chair'].includes(b.kind)?b.votes:null,
     totals:Object.fromEntries(b.cats.map(c=>[c.key,Object.fromEntries(c.options.map(o=>[o,Object.values(b.votes).filter(v=>v[c.key]===o).length]))]))}:null,
    room:s.room,roomVotes:s.phase==='roomResult'?s.lastVotes:null,
    puzzle:s.phase==='puzzle'?{type:roomOf(s.room).puzzle,solved:Object.keys(s.solved).length,of:s.players.filter(present).length,...(me?{data:s.puzzles[me.level],mine:solvedByMe,fumbled:s.fumbled.includes(me.id)}:{})}:null,
    outcome:s.phase==='outcome'?s.outcome:null,chair:s.chair,questions:s.phase==='question'?s.questions:[],question:s.question,reply:s.reply,
    choices:s.phase==='answer'&&me?.id===s.chair?s.question.map(item=>({item,worn:me.outfit.includes(item)})):null,
    hunt:s.hunt&&s.phase==='hunt'?{picture:picture(),found:s.hunt.found}:null,
    verdicts:s.verdicts,
    // The only private part of a view: your own outfit, and for the thief alone the treat and what every room holds.
    secret:me?{thief,outfit:me.outfit,...(thief?{treat:s.treat,room:s.hideout,contents:s.contents}:{})}:null,
    solution:over?{who:s.thief,what:s.treat,where:s.hideout,caught:s.caught??null,log:s.log.slice(0,1).concat(s.log.slice(1).slice(-4))}:null},
   ...(res?{ceremonyReady:true,ceremonyResult:res}:{})};
 }
 return {active,start,tick,command,view,stop:()=>{s=null;pictures.clear()},testState:()=>s};
}
module.exports={createManorLan,MIN_PLAYERS,MAX_PLAYERS,T,DEBATE,CASH,NEXT};
