'use strict';
// Vault Heist 0.1 — party-server wrapper around vault-engine.js (pass 1: rules, privacy and timing; not yet in the
// game library). Phases: briefing → crack → open | lockdown → done. The server owns the vault: phones only ever get
// their own blueprint pages and the controls for the elements they operate, and the TV gets the door, never a page.
const {randomBytes}=require('node:crypto');
const V=require('./vault-engine');
const {childProfile}=require('../../family-roles');
const D=require('../../dialogue/vault');
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const T=Object.freeze({intro:9000,howto:15000,crew:16000,briefing:60000,reveal:6000,botMin:2500,botMax:6000});
const MIN_PLAYERS=1,MAX_PLAYERS=8;
// Show structure (Phil, 20 December — match the other games): intro → How to Play offer → guide → meet the crew →
// Nova's briefing (vault, unlock order, who does what) → crack → open | lockdown → done.
const PRE=Object.freeze(['intro','howto','guide','crew','briefing']);
const GUIDE=Object.freeze([
 {title:'Crack the vault together',body:'The TV shows a vault door full of locks. Nobody can open it alone: you each operate some locks, and the instructions for them are usually on somebody else’s phone.'},
 {title:'Your crew role',body:'Everyone gets a role. Electronics works wires, switches and keypads. Tech works dials, keys and handles. The Thinker handles timing, symbols, colours and the Bloobie. From four players a Researcher carries extra blueprint pages.'},
 {title:'Nova’s briefing',body:'Before the clock starts, Nova shows the vault’s brand and model, the order the locks must be opened in, and who works each one. It stays on the Briefing tab of your phone.'},
 {title:'Blueprints and fakes',body:'Your blueprint holds manual pages. Read them out! Only pages for this vault’s brand and model are real: the others are fakes, and some pages are duplicates. Manuals read the door, like the lamps and the serial number.'},
 {title:'Strikes, time and cash',body:'A wrong move, or the right move out of order, is a strike. Three strikes or running out of time locks the vault down. Every lock you crack banks cash, opening the vault adds a bonus, and Hard brings power cuts.'}
]);
// Optional art from Phil's asset pack: assets/vault/<name>.webp or .png. Missing files fall back to the CSS look.
const ART_NAMES=['logo','nova','background','door','open','lockdown','role-electronics','role-tech','role-thinker','role-researcher'];
function findArt(){const fs=require('node:fs'),path=require('node:path'),dir=path.join(__dirname,'..','..','assets','vault'),out={};for(const n of ART_NAMES){out[n]=null;for(const ext of ['webp','png'])if(fs.existsSync(path.join(dir,n+'.'+ext))){out[n]='/assets/vault/'+n+'.'+ext;break}}return out}

function createVaultLan({now=Date.now,rng=Math.random,fast=false,onChange=()=>{},onResult=()=>{},chooseVoice=()=>null}={}){
 let s=null;
 const voiceRotation={}; // keep rare one-per-match cues varied across consecutive games
 // Short, priority-based mission commentary: no queue and no changes to the countdown.
 // Cooldown only suppresses ordinary progress chatter, never strikes or warnings.
 const variants=id=>D.lines.filter(l=>l.id===id||l.id.startsWith(id+'-v')||(['step','cracked','strike'].includes(id)&&new RegExp('^'+id+'-[1-3](?:-v[0-9]+)?$').test(l.id)));
 function priority(id){
  if(id==='open'||id.startsWith('lockdown-')||id==='results')return 10;
  if(id==='strike-last'||id==='time-10')return 9;
  if(id==='time-30')return 8;
  if(id.startsWith('chaos-')||id.startsWith('time-')||id.startsWith('strike'))return 7;
  if(['welcome','start','last-step','halfway','first-module','howto-offer','crew','briefing'].includes(id)||id.startsWith('guide-'))return 5;
  return 1;
 }
 function cue(id){
  const rank=priority(id);
  if(rank===1&&now()<s.lastCueUntil)return;
  if(s.pendingCue&&s.pendingCue.rank>rank)return;
  s.pendingCue={id,rank};
 }
 function flushCue(){
  if(!s?.pendingCue)return;
  const {id}=s.pendingCue;s.pendingCue=null;
  const pool=variants(id);if(!pool.length)return;
  const n=s.voiceRotation[id]||0,line=pool[n%pool.length];s.voiceRotation[id]=n+1;
  let clip=null;if(s.settings.voice)try{clip=chooseVoice(line.text,{slot:1,fallback:pool.map(l=>l.id)})}catch{}
  const text=clip?.bank&&clip.text?clip.text:line.text;
  s.cues=[{id:++s.cueSeq,line:D.lines.find(l=>l.text===text)?.id||line.id,slot:1,speak:true,preparedOnly:true,...(clip?.bank?clip:{bank:false}),text,speaker:D.presenter}];
  s.lastCueUntil=now()+Math.max(1700,Math.min(5000,(clip?.duration||line.text.length*45)+250));
 }
 // Turn the engine's newest events into one assistant line (the most important wins).
 function narrate(fromIndex){
  const fresh=s.run.events.slice(fromIndex);if(!fresh.length)return;
  const last=fresh.at(-1),run=s.run;
  if(last.kind==='chaos')return; // runChaos already chose the line
  if(last.kind==='strike'){cue(run.strikes===run.vault.maxStrikes-1?'strike-last':last.reason==='order'?'strike-order':'strike');return}
  const step=fresh.filter(e=>e.kind==='step').at(-1);if(!step)return;
  const total=run.vault.steps.length;
  if(run.step===total-1)return cue('last-step');
  if(run.step===Math.ceil(total/2)&&total>=6)return cue('halfway');
  if(step.cracked)return cue(run.crackedElements.length===1?'first-module':'cracked');
  cue('step');
 }
 const notify=()=>{flushCue();onChange()},active=()=>!!s;
 const wait=ms=>fast?Math.min(ms,50):ms;
 const P=id=>s.players.find(p=>p.id===id);
 function phase(name,ms=0){s.phase=name;s.serial++;s.deadline=ms?now()+wait(ms):0;notify()}

 function start(players,config={}){
  if(s)fail('Vault Heist is already running.');
  if(!Array.isArray(players)||players.length<MIN_PLAYERS||players.length>MAX_PLAYERS||new Set(players.map(p=>p.id)).size!==players.length)fail('Vault Heist needs 1–8 contestants.',400);
  if(players.every(p=>p.bot)&&config.simulation!==true)fail('Vault Heist needs at least one human contestant.',400);
  const difficulty=['easy','normal','hard'].includes(config.difficulty)?config.difficulty:'normal';
  const seed=Number.isInteger(config.seed)?config.seed:Math.floor(rng()*2**32);
  const roster=players.map(p=>({id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,profileId:p.profileId,bot:!!p.bot,child:!!childProfile(p.profileId)}));
  const vault=V.generate({players:roster.map(p=>({id:p.id,name:p.name,colour:p.bloobie?.colour||null,child:p.child})),difficulty,seed});
  s={id:randomBytes(12).toString('hex'),phase:'intro',guidePage:0,serial:0,deadline:0,paused:false,remaining:0,seed,vault,run:null,players:roster,
   settings:{difficulty,showHowTo:config.showHowTo!==false,voice:config.voice!==false,music:config.music!==false,sound:config.sound!==false,hints:config.hints!==false},
   hints:{},botAt:{},cues:[],cueSeq:0,voiceRotation,pendingCue:null,lastCueUntil:0,timeCues:{},recorded:false,result:null};
  s.art=findArt();
  cue('welcome');phase('intro',T.intro);
 }
 // ---- hard-mode chaos (Phil, 20 December): a power cut, then a page shuffle or page switch ----
 // Triggered by time left on the clock, so pausing never makes them fire early.
 function planChaos(){
  if(s.settings.difficulty!=='hard')return [];
  const T0=s.vault.timerSeconds*1000;
  return [{kind:'power',left:Math.round(T0*(0.55+rng()*0.15))},{kind:s.players.filter(p=>!p.bot).length>1&&rng()<.5?'switch':'shuffle',left:Math.round(T0*(0.25+rng()*0.15))}];
 }
 function runChaos(c){
  const run=s.run,t=now(),humans=s.players.filter(p=>!p.bot);
  if(c.kind==='power'){s.powerUntil=t+wait(8000);run.events.push({kind:'chaos',chaos:'power',at:t});cue('chaos-power');return}
  const pick=a=>a[Math.floor(rng()*a.length)];
  if(c.kind==='shuffle'){const who=pick(humans.length?humans:s.players),pages=s.vault.pages[who.id];const [role,...rest]=pages;for(let i=rest.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[rest[i],rest[j]]=[rest[j],rest[i]]}s.vault.pages[who.id]=[role,...rest];run.events.push({kind:'chaos',chaos:'shuffle',playerIds:[who.id],at:t});cue('chaos-shuffle');return}
  if(c.kind==='switch'){
   const pool=humans.length>1?humans:s.players;if(pool.length<2)return;
   const a=pick(pool),b=pick(pool.filter(p=>p.id!==a.id));
   const pa=s.vault.pages[a.id],pb=s.vault.pages[b.id];
   const ia=pa.findIndex((pg,i)=>i>0&&!(pg.kind==='manual'&&s.vault.elements.find(e=>e.id===pg.element)?.operators.includes(b.id))),ib=pb.findIndex((pg,i)=>i>0&&!(pg.kind==='manual'&&s.vault.elements.find(e=>e.id===pg.element)?.operators.includes(a.id)));
   if(ia<1||ib<1)return;[pa[ia],pb[ib]]=[pb[ib],pa[ia]];
   run.events.push({kind:'chaos',chaos:'switch',playerIds:[a.id,b.id],at:t});cue('chaos-switch');
  }
 }
 function chaosTick(){
  let changed=false;
  if(s.powerUntil&&now()>=s.powerUntil){s.powerUntil=0;cue('chaos-power-back');changed=true}
  const left=s.run.endsAt-now();
  for(const c of s.chaos)if(!c.done&&left<=c.left){c.done=true;runChaos(c);changed=true}
  return changed;
 }
 function afterIntro(){if(s.settings.showHowTo){cue('howto-offer');phase('howto',T.howto)}else meetCrew()}
 function meetCrew(){cue('crew');phase('crew',T.crew)}
 function briefing(){cue('briefing');phase('briefing',T.briefing)}
 function beginCrack(){
  s.run=V.createRun(s.vault,{now:now()});s.chaos=planChaos();s.powerUntil=0;
  cue('start');phase('crack');
 }
 function end(){
  s.result=V.payout(s.run);
  const why=s.run.events.find(e=>e.kind==='lockdown');cue(s.run.status==='open'?'open':s.endedEarly?'lockdown-early':why?.reason==='strikes'?'lockdown-strikes':'lockdown-time');
  phase(s.run.status==='open'?'open':'lockdown',T.reveal);
  recordResult();
 }
 function stop(){s=null;notify()}

 // ---- simulated players (development lobbies only) ----
 function botTurn(){
  const run=s.run,step=run.vault.steps[run.step];if(!step)return;
  const e=run.vault.elements.find(x=>x.id===step.el);
  for(const id of e.operators){
   const p=P(id);if(!p?.bot)continue;
   if(e.type==='handles'){if(!run.holding[e.id]?.[id]){if(!s.botAt[id+run.step])s.botAt[id+run.step]=now()+wait(T.botMin);if(now()>=s.botAt[id+run.step])V.act(run,id,{element:e.id,hold:true},now())}continue}
   if(e.type==='button'&&e.answers[0].kind==='after'){if(now()>=run.lastDoneAt+e.answers[0].secs*1000)V.act(run,id,{element:e.id},now());continue}
   const key=id+':'+run.step;
   if(!s.botAt[key])s.botAt[key]=now()+wait(T.botMin+Math.floor(rng()*(T.botMax-T.botMin)));
   if(now()>=s.botAt[key])V.act(run,id,{element:e.id,value:structuredClone(e.answers[step.part])},now());
  }
 }

 function tick(){
  if(!s||s.paused)return;
  if(s.deadline&&now()>=s.deadline){
   if(s.phase==='intro')return afterIntro();
   if(s.phase==='howto')return meetCrew();
   if(s.phase==='crew')return briefing();
   if(s.phase==='briefing')return beginCrack();
  }
  if(s.phase==='crack'){
   const before=s.run.status,step=s.run.step,seen=s.run.events.length,strikes=s.run.strikes;
   botTurn();V.tick(s.run,now());
   if(s.run.status!=='crack')return end();
   const chaosChanged=chaosTick();
   narrate(seen);
   const left=(s.run.endsAt-now())/1000;let timed=false;
   for(const [secs,id] of [[180,'time-3'],[60,'time-1'],[30,'time-30'],[10,'time-10']])if(left<=secs&&s.vault.timerSeconds>secs+20&&!s.timeCues[id]){s.timeCues[id]=true;if(left>secs-3){cue(id);timed=true}}
   if(step!==s.run.step||before!==s.run.status||strikes!==s.run.strikes||timed||chaosChanged){s.serial++;notify()}
   return;
  }
  if((s.phase==='open'||s.phase==='lockdown')&&s.deadline&&now()>=s.deadline){cue('results');phase('done')}
 }

 function command(m,c={}){
  if(!s)fail('Vault Heist is not running.');
  if(c.matchId!==undefined&&c.matchId!==s.id)fail('Match changed.');
  const host=m.role==='host';
  if(c.type==='vaultPause'){
   if(!host)fail('Host only.',403);if(![...PRE,'crack'].includes(s.phase))fail('Nothing to pause.');
   const want=c.value===undefined?!s.paused:!!c.value;if(want===s.paused)return;
   if(want){s.paused=true;s.remaining=Math.max(0,(s.phase==='crack'?s.run.endsAt:s.deadline)-now())}
   else{s.paused=false;if(s.phase==='crack')s.run.endsAt=now()+s.remaining;else s.deadline=now()+s.remaining;s.remaining=0}
   s.serial++;return notify();
  }
  if(s.paused)fail('The game is paused.');
  if(c.type==='vaultBegin'){if(!host)fail('Host only.',403);if(!PRE.includes(s.phase))fail('Already started.');return beginCrack()}
  if(c.type==='vaultNext'){if(!host)fail('Host only.',403);if(s.phase==='intro')return afterIntro();if(s.phase==='crew')return briefing();fail('Nothing to skip.')}
  if(c.type==='vaultHowTo'){if(!host)fail('Host only.',403);if(s.phase!=='howto')fail('No How to Play offer right now.');if(c.value===true){s.guidePage=0;cue('guide-1');return phase('guide')}return meetCrew()}
  if(c.type==='vaultGuide'){if(!host)fail('Host only.',403);if(s.phase!=='guide')fail('No guide open.');
   if(c.value==='skip'||c.value==='next'&&s.guidePage>=GUIDE.length-1)return meetCrew();
   if(c.value==='next')s.guidePage++;else if(c.value==='back')s.guidePage=Math.max(0,s.guidePage-1);else fail('Unknown guide action.',400);
   cue('guide-'+(s.guidePage+1));s.serial++;return notify()}
  if(c.type==='finishEarly'){if(!host)fail('Host only.',403);if([...PRE,'crack'].includes(s.phase))s.endedEarly=true;if(s.phase==='crack'){s.run.status='lockdown';s.run.endedAt=now();return end()}if(PRE.includes(s.phase)){s.run=V.createRun(s.vault,{now:now()});s.run.status='lockdown';s.run.endedAt=now();return end()}if(['open','lockdown'].includes(s.phase))return phase('done');fail('Nothing to finish.')}
  const me=P(m.id);if(!me)fail('Contestants only.',403);
  if(c.type==='vaultAct'){
   if(s.phase!=='crack')fail('The vault is not open for cracking yet.');
   const v=c.value||{};
   const seen=s.run.events.length;
   const r=V.act(s.run,me.id,{element:v.element,value:v.value,hold:v.hold},now());
   if(r.error)fail(r.error);
   if(s.run.status!=='crack')end();else{narrate(seen);s.serial++;notify()}
   return {ok:r.ok,strike:!!r.strike,cracked:!!r.cracked};
  }
  if(c.type==='vaultHint'){
   if(s.phase!=='crack')fail('No hints right now.');
   if(!s.settings.hints||!me.child)fail('Hints are for younger players.',403);
   const level=Math.min(2,(s.hints[me.id]?.level||0)+1);
   s.hints[me.id]={level,at:now(),hint:V.hint(s.run,me.id,level)};s.serial++;notify();return s.hints[me.id].hint;
  }
  fail('Unknown command.',400);
 }

 // ---- results ----
 function awards(){
  const st=s.run.stats,humans=s.players.filter(p=>!p.bot),out=[];
  const best=(title,icon,score)=>{const vals=humans.map(p=>[p,score(p)]).filter(([,x])=>x!==null&&x!==undefined);if(!vals.length)return;const top=Math.max(...vals.map(([,x])=>x));if(top<=0)return;const ids=vals.filter(([,x])=>x===top).map(([p])=>p.id);out.push({title,icon,recipientIds:ids,recipients:ids.map(id=>P(id).name)})};
  best('Steady hands','🖐️',p=>st[p.id].steps>0&&!st[p.id].strikes?st[p.id].steps:0);
  best('Quick draw','⚡',p=>st[p.id].fastestMs===null?null:100000-st[p.id].fastestMs);
  best('Page finder','📄',p=>s.vault.elements.filter(e=>s.run.crackedElements.includes(e.id)&&s.vault.pages[p.id].some(pg=>pg.kind==='manual'&&!pg.decoy&&pg.element===e.id)).length);
  return out.slice(0,3);
 }
 function result(){
  const pay=s.result;
  const bots=s.players.some(p=>p.bot);
  // Release pass (20 Dec): no bots and no host finish counts for Glory; opening the vault is a win for the whole team.
  return {gameId:'vault',matchId:s.id,mode:'team',contentMode:bots?'demo':'full',gloryEligible:!bots,endedEarly:!!s.endedEarly,winnerIds:pay.opened?s.players.map(p=>p.id):[],opened:pay.opened,difficulty:s.settings.difficulty,strikes:s.run.strikes,
   stepsDone:s.run.step,stepsTotal:s.vault.steps.length,timeLeft:pay.timeLeft,payout:pay,awards:awards(),
   players:s.players.map(p=>({id:p.id,name:p.name,avatar:p.avatar,profileId:p.profileId,bot:p.bot,stats:{...s.run.stats[p.id],winningsPence:pay.totalPence}}))};
 }
 function recordResult(){if(s.recorded)return;s.recorded=true;try{onResult(result())}catch(e){console.error('Vault Heist result failed',e.message)}}

 // ---- views ----
 function view(m,hasTV=true){
  if(!s)return null;
  const tv=m.role==='tv',me=tv?null:P(m.id),seat=me?s.players.indexOf(me):-1;
  const started=!!s.run;
  const vault={difficulty:s.settings.difficulty,
   door:started?V.publicDoor(s.run):{brand:s.vault.facts.brand,brandName:s.vault.facts.brandName,model:s.vault.facts.model,serial:s.vault.facts.serial,lamps:s.vault.facts.lamps.slice(),plate:s.vault.plate,
    elements:s.vault.elements.map(e=>({id:e.id,type:e.type,title:require('./vault-elements').ELEMENTS[e.type].title,slot:e.slot,state:structuredClone(e.params),cracked:false,operators:e.operators.slice()})),stepsDone:0,stepsTotal:s.vault.steps.length,strikes:0,maxStrikes:s.vault.maxStrikes,status:'briefing',timerSeconds:s.vault.timerSeconds,banked:0,bonusMult:s.vault.bonusMult,strikePence:s.vault.strikePence,vaultBonusPence:Math.round(V.VAULT_BONUS_PENCE*s.vault.bonusMult),timeBonusPence:Math.round(V.TIME_BONUS_PENCE*s.vault.bonusMult)},
   players:s.players.map(p=>({id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,bot:p.bot,child:p.child,roles:s.vault.roles[p.id].slice(),steps:started?s.run.stats[p.id].steps:0})),
   events:started?s.run.events.slice(-6):[],
   payout:s.result?structuredClone(s.result):null,
   art:s.art||{},
   order:structuredClone(s.vault.order),roleInfo:require('./vault-elements').ROLES,
   guide:GUIDE,guidePage:s.guidePage,host:m.role==='host',
   power:!(s.powerUntil&&now()<s.powerUntil),
   review:s.run&&s.run.status!=='open'&&s.run.status!=='crack'?V.explain(s.run):null,
   awards:s.phase==='done'||s.phase==='open'||s.phase==='lockdown'?(s.run?awards():[]):null};
  if(me){vault.pages=V.playerPages(s.run||{vault:s.vault},me.id);vault.me=me.id;vault.mine=s.run?V.myElements(s.run,me.id):s.vault.elements.filter(e=>e.operators.includes(me.id)).map(e=>({id:e.id,type:e.type,title:require('./vault-elements').ELEMENTS[e.type].title,slot:e.slot,state:structuredClone(e.params),cracked:false,partner:e.operators.length>1?e.operators.find(id=>id!==me.id):null}));vault.hint=s.hints[me.id]?.hint||null;vault.canHint=s.settings.hints&&me.child}
  return {id:s.id,gameId:'vault',phase:s.phase,serial:s.serial,done:s.phase==='done',paused:s.paused,mainScreen:tv,playerIndex:seat,
   deadline:s.paused?0:(s.phase==='crack'?s.run.endsAt:s.deadline),remaining:s.paused?s.remaining:0,settings:{...s.settings},actionWindow:null,cues:tv||!hasTV&&m.role==='host'?s.cues:[],cueSeq:s.cueSeq,vault};
 }
 function testState(){return s}
 function checkpoint(){return s?{savedAt:now(),state:structuredClone(s)}:null}
 function restore(d){
  const x=d?.state;
  if(!Number.isFinite(d?.savedAt)||!x||typeof x.id!=='string'||![...PRE,'crack','open','lockdown','done'].includes(x.phase)||!Array.isArray(x.players)||x.players.length<MIN_PLAYERS||x.players.length>MAX_PLAYERS||new Set(x.players.map(p=>p.id)).size!==x.players.length||!Array.isArray(x.vault?.steps)||!Array.isArray(x.vault?.elements)||!x.vault.pages||!x.settings||!Number.isFinite(x.deadline)||!x.botAt||(!PRE.includes(x.phase)&&!x.run))throw Error('Invalid Vault Heist save');
  const copy=structuredClone(x),gap=now()-d.savedAt;
  const shift=(o,k,zero=false)=>{if(Number.isFinite(o?.[k])&&(zero||o[k]!==0))o[k]+=gap};
  for(const k of ['deadline','lastCueUntil','powerUntil'])shift(copy,k);
  for(const k of Object.keys(copy.botAt))shift(copy.botAt,k);
  if(copy.run){
   const run=copy.run;if(!['crack','open','lockdown'].includes(run.status)||!Number.isInteger(run.step)||run.step<0||run.step>copy.vault.steps.length||!Number.isFinite(run.endsAt)||!Array.isArray(run.doneAt)||!Array.isArray(run.events)||!run.pub)throw Error('Invalid vault run');
   run.vault=copy.vault;for(const k of ['startedAt','endsAt','lastDoneAt','endedAt'])shift(run,k,true);
   run.doneAt=run.doneAt.map(t=>t+gap);for(const event of run.events)shift(event,'at',true);
   // Physical presses cannot survive a disconnect/restart; never award a phantom hold.
   run.holding={};for(const pub of Object.values(run.pub))if(Array.isArray(pub.holding))pub.holding=[];
  }
  copy.art=findArt();s=copy;onChange();
 }
 return {start,stop,active,tick,command,view,testState,checkpoint,restore};
}

module.exports={createVaultLan,GUIDE,PRE,timings:T};
