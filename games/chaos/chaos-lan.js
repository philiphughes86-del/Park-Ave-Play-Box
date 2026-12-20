'use strict';
// CHAOS! 0.1 — first playable prototype of the card game designed by Phil's wife (rules agreed with Phil, 19 December 2026).
// Exploding Kittens meets Uno: collect stars to win. On your turn play one card or one matching creature pair, then draw
// one card to end your turn. Stars go straight into your vault; Chaos cards hidden in the deck hit everyone at once.
// Actions, Pranks and creature pairs open a short response window: anyone holding a Nope (or a Mossy pair) can cancel,
// and the target can drop through a Trap Door. The server owns every hand; the TV never sees a card in anyone's hand.
// Development game: no Glory, no save/resume, emoji placeholder art until the character art arrives.
const {randomBytes}=require('node:crypto');
const {CARDS,CREATURES,counts}=require('./chaos-cards');
const D=require('../../dialogue/chaos');
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status});};
const MIN_PLAYERS=2,MAX_PLAYERS=8,START_HAND=5,HAND_LIMIT=8;
const T=Object.freeze({respond:4000,choose:15000,peek:8000,show:3500,intro:5000,hunt:10000,duelTarget:10000,duelPick:12000,quick:10000,result:4500,bot:1500});
const STAR_PENCE=5000,WIN_PENCE=15000,AWARD_PENCE=2500;
const INTERRUPTIBLE=new Set(['action','prank','pair']);
const TARGETED=new Set(['attack','steal','skip','draw2','swap','peek','king']);
const guide=[
 {title:'Collect stars',body:'Be the first to fill your star vault (five stars unless the host picks another target). On your turn play one card or one matching creature pair, then draw a card to end your turn. Draw a star and it goes straight into your vault.'},
 {title:'Creature pairs',body:'Two matching creatures unleash a power. Pip digs for treasure, Bumble hops, Mossy says Nope, Twinkle charms your next Chaos win and King roars an Attack no Trap Door can stop.'},
 {title:'Interruptions',body:'Attacks, Steals, Pranks and pairs give everyone 4 seconds to respond. Anyone holding a Nope can cancel, a Nope can be Noped, and the target can drop through a Trap Door.'},
 {title:'Chaos and the Treat',body:'Chaos cards hide in the deck and hit everyone the moment they are drawn. Whoever holds the Treat at the end gets a real-life treat, along with the winner.'}
];
const cardText=k=>CARDS[k]?.name||k;
function shuffle(a,rng){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

// Survey's payout floor (Phil, 20 Dec; same as Fortune Wheel): for a full game every human gets £50 per human above two,
// a £300 minimum and, on a sole winning side, at least £50 more than the best losing human. Bots and early finishes get none.
function floorPayouts(rows,winnerSide,endedEarly){const humans=rows.filter(r=>!r.bot),count=endedEarly?0:Math.max(0,humans.length-2)*5000;
 for(const r of rows){const st=r.stats;st.playerCountBonusPence=r.bot||endedEarly?0:count;st.participationPence=endedEarly||r.bot?0:Math.max(0,30000-st.gameCashPence-st.playerCountBonusPence);st.winnerBonusPence=0;}
 const base=st=>st.gameCashPence+st.playerCountBonusPence+st.participationPence;
 if(!endedEarly&&winnerSide!=null){const losingMax=Math.max(30000,...humans.filter(r=>r.side!==winnerSide).map(r=>base(r.stats)));for(const r of humans.filter(r=>r.side===winnerSide))r.stats.winnerBonusPence=Math.max(0,losingMax+5000-base(r.stats));}
 for(const r of rows){const st=r.stats;st.gameBonusPence=st.playerCountBonusPence+st.participationPence+st.winnerBonusPence;st.winningsPence=base(st)+st.winnerBonusPence+st.awardBonusPence;}
 return rows;}
function createChaosLan({now=Date.now,rng=Math.random,fast=false,onChange=()=>{},onResult=()=>{},chooseVoice=()=>null}={}){
 let s=null;
 const voiceRotation={}; // keep rare one-per-match cues varied across consecutive games
 const notify=()=>{flushCue();onChange()},active=()=>!!s;
 const wait=ms=>fast?Math.min(ms,50):ms;
 const P=id=>s.players.find(p=>p.id===id);
 const cur=()=>s.players[s.turn];
 const others=p=>s.players.filter(q=>q.id!==p.id);
 const handKinds=p=>p.hand.map(c=>c.kind);
 const has=(p,kind,n=1)=>p.hand.filter(c=>c.kind===kind).length>=n;
 const take=(p,kind)=>{const i=p.hand.findIndex(c=>c.kind===kind);return i<0?null:p.hand.splice(i,1)[0]};
 // Select one public cue per state notification. Outcomes outrank routine handovers.
 // No gameplay RNG is consumed for narration, and narration never gates an action.
 const variants=id=>D.lines.filter(l=>l.id===id||l.id.startsWith(id+'-v'));
 function priority(id){
  if(id==='winner'||id==='closing')return 10;
  if(id==='one-away')return 8;
  if(id==='twinkle')return 7;
  if(['star','star-lost','shield-break','treat','treat-stolen','trapdoor','cancelled','restored','twinkle','chaos-won','chaos-none'].includes(id)||id.startsWith('treasure-'))return 6;
  if(id.startsWith('chaos-')||id==='nope'||id==='nope-back'||id==='mossy')return 5;
  if(id==='turn')return 0;
  if(['reshuffle','empty-deck','turn-timeout'].includes(id))return 2;
  return 3;
 }
 function cue(id){
  const rank=priority(id);
  // A routine handover must not replace an outcome that has only just reached the TV.
  if(rank<3&&s.lastCueRank>=3&&now()<s.lastCueUntil)return;
  if(s.pendingCue&&s.pendingCue.rank>rank)return;
  s.pendingCue={id,rank};
 }
 function flushCue(){
  if(!s?.pendingCue)return;
  const {id,rank}=s.pendingCue;s.pendingCue=null;
  const pool=id==='turn'?D.lines.filter(l=>/^turn-[1-7]$/.test(l.id)):['skip','draw2','swap','peek'].includes(id)?[...variants(id),...variants('prank')]:variants(id);
  if(!pool.length)return;
  const n=s.voiceRotation[id]||0,line=pool[n%pool.length];s.voiceRotation[id]=n+1;
  const legacy=['pip','bumble','twinkle-charm'].includes(id)?['pair']:['skip','draw2','swap','peek'].includes(id)?variants('prank').map(l=>l.id):id.startsWith('treasure-')?['treasure']:['mossy','cancelled'].includes(id)?['nope']:id==='restored'?['nope-back']:[];
  let clip=null;if(s.settings.voice)try{clip=chooseVoice(line.text,{slot:1,fallback:[...pool.map(l=>l.id),...legacy]})}catch{}
  const text=clip?.bank&&clip.text?clip.text:line.text;
  s.cues=[{id:++s.cueSeq,line:D.lines.find(l=>l.text===text)?.id||line.id,slot:1,speak:true,preparedOnly:true,...(clip?.bank?clip:{bank:false}),text,speaker:D.presenter}];
  s.lastCueRank=rank;s.lastCueUntil=now()+Math.max(2200,Math.min(6500,(clip?.duration||line.text.length*45)+300));
 }
 function log(icon,text){s.log.push({id:++s.logSeq,icon,text});if(s.log.length>8)s.log.shift()}
 function phase(name,ms=0){s.phase=name;s.serial++;s.deadline=ms?now()+wait(ms):0;s.botAt=now()+wait(T.bot+Math.floor(rng()*900));notify()}
 // ---- deck ----
 function newCard(kind){return {uid:'c'+(++s.uidSeq),kind}}
 function insertRandom(card){s.deck.splice(Math.floor(rng()*(s.deck.length+1)),0,card)}
 function draw(){
  if(!s.deck.length&&s.discard.length){s.deck=shuffle(s.discard.splice(0),rng);log('♻️','The discard pile was shuffled back into the deck.');cue('reshuffle')}
  return s.deck.shift()||null;
 }
 function discard(...cards){for(const c of cards)if(c){if(c.kind==='star'||c.kind==='treat'||CARDS[c.kind].type==='chaos')insertRandom(c);else s.discard.push(c)}}
 function gainStar(p,why){
  p.stars++;s.stats[p.id].stars++;if(why==='draw')s.stats[p.id].starsDrawn++;
  if(p.stars===s.settings.target-1){cue('one-away')}
  return checkWin(p);
 }
 function checkWin(p){if(p.stars>=s.settings.target&&s.phase!=='done'){finish(p.id);return true}return false}
 // A card arriving outside the normal end-of-turn draw (Draw 2, Everyone Draws 2): stars still count, a Chaos card slips
 // back into the deck rather than chaining a second event, the Treat goes to its finder.
 function receive(p,card){
  if(!card)return false;
  if(card.kind==='star'){log('⭐',p.name+' found a star!');cue('star');return gainStar(p,'draw')}
  if(card.kind==='treat'){giveTreat(p);return false}
  if(CARDS[card.kind].type==='chaos'){insertRandom(card);log('🌀','A Chaos card slipped back into the deck.');return false}
  p.hand.push(card);return false;
 }
 function giveTreat(p){for(const q of s.players)q.treat=false;p.treat=true;s.treatFound=true;log('🍬',p.name+' has the Treat!');cue('treat')}
 function trimHand(p){let n=0;while(p.hand.length>HAND_LIMIT){discard(p.hand.splice(Math.floor(rng()*p.hand.length),1)[0]);n++}if(n)log('🗑️',p.name+' had too many cards and discarded '+n+'.')}
 // ---- match ----
 function start(players,config={}){
  if(s)fail('CHAOS! is already running.');
  if(!Array.isArray(players)||players.length<MIN_PLAYERS||players.length>MAX_PLAYERS||new Set(players.map(p=>p.id)).size!==players.length)fail('CHAOS! needs 2–8 contestants.',400);
  if(players.every(p=>p.bot)&&config.simulation!==true)fail('CHAOS! needs at least one human contestant.',400);
  const target=[3,5,7].includes(config.target)?config.target:5;
  const seconds=[30,45,60].includes(config.seconds)?config.seconds:45;
  s={id:randomBytes(12).toString('hex'),phase:'intro',serial:0,turn:0,dir:1,turnNo:0,played:false,uidSeq:0,cueSeq:0,logSeq:0,cues:[],voiceRotation,pendingCue:null,lastCueRank:-1,lastCueUntil:0,log:[],deck:[],discard:[],
   pending:null,choose:null,event:null,deadline:0,botAt:0,paused:false,remaining:0,guidePage:0,winnerId:null,completed:false,recorded:false,treatFound:false,botDecided:{},
   settings:{target,seconds,treats:config.treats!==false,voice:config.voice!==false,music:config.music!==false,sound:config.sound!==false,showHowTo:config.showHowTo===true,botPractice:players.some(p=>p.bot),contentMode:'demo'},
   players:players.map(p=>({id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,profileId:p.profileId,bot:!!p.bot,hand:[],stars:0,shield:false,charm:false,treat:false,skip:false})),
   stats:Object.fromEntries(players.map(p=>[p.id,{stars:0,starsDrawn:0,attacks:0,starsKnocked:0,nopes:0,trapdoors:0,steals:0,pairs:0,chaosWins:0,cardsPlayed:0}]))};
  // Deal from the ordinary cards only, then shuffle the stars, Chaos cards and the Treat in (like the kittens).
  const c=counts(players.length),normal=[],special=[];
  for(const [kind,n] of Object.entries(c))for(let i=0;i<n;i++)(['star','treat'].includes(kind)||CARDS[kind].type==='chaos'?special:normal).push(newCard(kind));
  shuffle(normal,rng);
  for(let r=0;r<START_HAND;r++)for(const p of s.players)p.hand.push(normal.shift());
  s.deck=shuffle(normal.concat(special),rng);
  s.turn=Math.floor(rng()*s.players.length);
  if(s.settings.showHowTo){cue('welcome-guide');phase('guide')}else{cue('welcome');phase('intro',T.intro)}
  return s.id;
 }
 function beginTurn(){
  for(let guard=0;guard<s.players.length;guard++){
   const p=cur();
   if(!p.skip)break;
   p.skip=false;log('⏭️',p.name+' is skipped this turn.');s.turn=(s.turn+s.dir+s.players.length)%s.players.length;
  }
  s.turnNo++;s.played=false;s.pending=null;s.choose=null;s.event=null;
  if(s.turnNo>s.players.length*60){finish(null);return}
  cue('turn');phase('turn',s.settings.seconds*1000);
 }
 function endTurn(){if(s.phase==='done')return;s.turn=(s.turn+s.dir+s.players.length)%s.players.length;beginTurn()}
 // ---- playing ----
 function playable(p){
  // What this player may play on their own turn: single non-creature cards (not Nope/Trap Door) and creature pairs.
  const out=[];const kinds=handKinds(p);
  for(const c of p.hand){const t=CARDS[c.kind].type;if(t==='creature'||c.kind==='nope'||c.kind==='trapdoor')continue;if(c.kind==='shield'&&p.shield)continue;if(TARGETED.has(c.kind)&&!targets(p,c.kind).length)continue;out.push([c.uid])}
  for(const k of CREATURES){const cs=p.hand.filter(c=>c.kind===k);if(cs.length<2||k==='mossy')continue;if(k==='twinkle'&&p.charm)continue;if(k==='king'&&!targets(p,'king').length)continue;out.push([cs[0].uid,cs[1].uid])}
  void kinds;return out;
 }
 function targets(p,kind){
  return others(p).filter(q=>kind==='attack'||kind==='king'?q.stars>0||q.shield:kind==='steal'?q.hand.length>0||q.treat:kind==='swap'?true:kind==='peek'?q.hand.length>0:true).map(q=>q.id);
 }
 function play(p,uids,opts={}){
  if(!Array.isArray(uids)||!uids.length||uids.length>2)fail('Choose one card or a matching pair.',400);
  const cards=uids.map(u=>p.hand.find(c=>c.uid===u));if(cards.some(c=>!c)||new Set(uids).size!==uids.length)fail('That card is not in your hand.',403);
  const kind=cards[0].kind,type=CARDS[kind].type;
  if(cards.length===2&&(cards[1].kind!==kind||type!=='creature'))fail('Two cards must be a matching creature pair.',400);
  if(type==='creature'&&cards.length!==2)fail('Creatures only work in matching pairs.',400);
  if(kind==='mossy')fail('A Mossy pair is played as a Nope during an interruption.',400);
  if(kind==='nope'||kind==='trapdoor')fail('Save that card for an interruption.',400);
  if(kind==='twinkle'&&p.charm)fail('You already have a Twinkle Charm.',409);
  if(kind==='shield'&&p.shield)fail('You already have a Star Shield up.',409);
  let target=null;
  if(TARGETED.has(kind)){target=P(opts.target);if(!target||target.id===p.id||!targets(p,kind).includes(target.id))fail('Choose who to play it on.',400)}
  for(const c of cards)p.hand.splice(p.hand.indexOf(c),1);
  s.stats[p.id].cardsPlayed++;if(type==='creature')s.stats[p.id].pairs++;
  if(kind==='shield'){p.shield=true;discard(...cards);log('🛡️',p.name+' put up a Star Shield.');cue('shield');afterPlay(p);return}
  if(kind==='treasure'){discard(...cards);openChest(p);return}
  const royal=kind==='king';
  s.pending={by:p.id,cards,kind,type:type==='creature'?'pair':type,target:target?.id||null,royal,takeTreat:kind==='steal'&&opts.takeTreat===true&&!!target?.treat,nopes:[],cancelled:false,escaped:false};
  log(CARDS[kind].icon,p.name+' played '+(type==='creature'?'a '+cardText(kind)+' pair':cardText(kind))+(target?' on '+target.name:'')+'.');
  cue(royal?'royal':kind==='twinkle'?'pair':kind);
  s.botDecided={};phase('respond',T.respond);
 }
 function openChest(p){
  const roll=rng(),prize=roll<0.2?'star':roll<0.7||p.shield?'card':'shield';
  cue('treasure-'+prize);
  if(prize==='star'){log('🧰',p.name+' opened a chest and found a star!');s.show={icon:'⭐',title:'Treasure!',text:p.name+' found a star!'};if(gainStar(p,'chest'))return}
  else if(prize==='shield'){p.shield=true;log('🧰',p.name+' opened a chest and found a Star Shield.');s.show={icon:'🛡️',title:'Treasure!',text:p.name+' found a Star Shield.'}}
  else{const c=drawNormal();if(c)p.hand.push(c);log('🧰',p.name+' opened a chest and found an extra card.');s.show={icon:'🃏',title:'Treasure!',text:p.name+' found an extra card.'}}
  s.after='afterPlay';phase('show',T.show);
 }
 function drawNormal(){
  // Take the first ordinary card from the deck, leaving stars, Chaos and the Treat where they are.
  if(!s.deck.some(c=>CARDS[c.kind].type!=='chaos'&&c.kind!=='star'&&c.kind!=='treat')&&s.discard.length){s.deck=s.deck.concat(shuffle(s.discard.splice(0),rng))}
  const i=s.deck.findIndex(c=>CARDS[c.kind].type!=='chaos'&&c.kind!=='star'&&c.kind!=='treat');return i<0?null:s.deck.splice(i,1)[0];
 }
 function respond(p,kind){
  const x=s.pending;
  if(kind==='trapdoor'){
   if(x.target!==p.id)fail('Only the target can use a Trap Door.',403);
   if(x.royal)fail('No Trap Door can stop the King’s Royal Roar.',403);
   if(x.type==='pair')fail('A Trap Door only escapes Attacks, Steals and Pranks.',403);
   if(x.cancelled)fail('It has already been Noped.',409);
   const c=take(p,'trapdoor');if(!c)fail('You have no Trap Door.',403);
   discard(c);x.escaped=true;s.stats[p.id].trapdoors++;log('🕳️',p.name+' dropped through a Trap Door!');cue('trapdoor');resolve();return;
  }
  const last=x.nopes.at(-1);
  if(last&&last.by===p.id)fail('You played the last Nope.',409);
  if(!last&&x.by===p.id)fail('You cannot Nope your own card.',409);
  let used;
  if(kind==='mossy'){if(!has(p,'mossy',2))fail('You need two Mossy cards.',403);used=[take(p,'mossy'),take(p,'mossy')]}
  else if(kind==='nope'){const c=take(p,'nope');if(!c)fail('You have no Nope.',403);used=[c]}
  else fail('Unknown response.',400);
  discard(...used);x.nopes.push({by:p.id,name:p.name,mossy:kind==='mossy'});x.cancelled=!x.cancelled;s.stats[p.id].nopes++;
  log(kind==='mossy'?'🍄':'✋',p.name+(kind==='mossy'?' released a Spore Cloud: ':' played ')+(x.nopes.length>1?'Nope to the Nope!':'Nope!'));
  cue(kind==='mossy'&&x.cancelled?'mossy':x.nopes.length>1?'nope-back':'nope');
  s.botDecided={};phase('respond',T.respond);
 }
 function resolve(){
  const x=s.pending,p=P(x.by),t=x.target?P(x.target):null;
  discard(...x.cards);
  if(x.cancelled){log('🚫',cardText(x.kind)+' was Noped.');cue('cancelled');s.pending=null;afterPlay(p);return}
  if(x.escaped){s.pending=null;afterPlay(p);return}
  if(x.nopes.length)cue('restored');
  s.pending=null;
  switch(x.kind){
   case 'attack':case 'king':{
    if(t.shield){t.shield=false;log('🛡️',t.name+'’s Star Shield took the hit and broke.');cue('shield-break')}
    else if(t.stars>0){t.stars--;insertRandom(newCard('star'));s.stats[p.id].attacks++;s.stats[p.id].starsKnocked++;log('💥',t.name+' lost a star! It went back into the deck.');cue('star-lost')}
    break;
   }
   case 'steal':{
    if(x.takeTreat&&t.treat){t.treat=false;p.treat=true;log('🍬',p.name+' stole the Treat from '+t.name+'!');cue('treat-stolen')}
    else if(t.hand.length){const c=t.hand.splice(Math.floor(rng()*t.hand.length),1)[0];p.hand.push(c);log('🫳',p.name+' stole a card from '+t.name+'.')}
    s.stats[p.id].steals++;break;
   }
   case 'skip':t.skip=true;log('⏭️',t.name+' will miss their next turn.');break;
   case 'draw2':{let won=false;for(let i=0;i<2&&!won;i++)won=receive(t,draw());if(won)return;trimHand(t);log('🎴',t.name+' drew 2 cards.');break}
   case 'swap':{const h=p.hand;p.hand=t.hand;t.hand=h;log('🔀',p.name+' and '+t.name+' swapped hands.');break}
   case 'peek':s.choose={by:p.id,kind:'peek',target:t.id,options:t.hand.map(c=>({uid:c.uid,kind:c.kind}))};phase('choose',T.peek);return;
   case 'twinkle':p.charm=true;log('🦄',p.name+' has a Twinkle Charm.');cue('twinkle-charm');break;
   case 'pip':case 'bumble':{
    const n=x.kind==='pip'?3:2,opts=[];for(let i=0;i<n;i++){const c=draw();if(c)opts.push(c)}
    if(!opts.length)break;
    s.choose={by:p.id,kind:x.kind==='pip'?'dig':'hop',cards:opts,options:opts.map(c=>({uid:c.uid,kind:c.kind,locked:CARDS[c.kind].type==='chaos'}))};
    if(!s.choose.options.some(o=>!o.locked)){for(const c of opts)insertRandom(c);s.choose=null;log('🌀','Only Chaos cards turned up. They went back into the deck.');break}
    phase('choose',T.choose);return;
   }
  }
  afterPlay(p);
 }
 function chooseCard(p,uid){
  const ch=s.choose;
  if(ch.kind==='peek'){s.choose=null;afterPlay(p);return}
  const card=ch.cards.find(c=>c.uid===uid);if(!card||CARDS[card.kind].type==='chaos')fail('Pick one of the cards shown.',400);
  const rest=ch.cards.filter(c=>c!==card);s.choose=null;
  if(ch.kind==='dig')for(const c of rest)insertRandom(c);else discard(...rest);
  log(ch.kind==='dig'?'🐉':'🐰',p.name+(ch.kind==='dig'?' dug through the deck and kept a card.':' hopped and kept a card.'));
  if(receive(p,card))return;
  afterPlay(p);
 }
 function afterPlay(p){if(s.phase==='done')return;s.played=true;drawEnd(p)}
 function drawEnd(p){
  const c=draw();
  if(!c){log('🫙','The deck is empty.');cue('empty-deck');endTurn();return}
  if(c.kind==='star'){log('⭐',p.name+' drew a star!');cue('star');if(gainStar(p,'draw'))return;endTurn();return}
  if(c.kind==='treat'){giveTreat(p);endTurn();return}
  if(CARDS[c.kind].type==='chaos'){startChaos(c,p);return}
  p.hand.push(c);trimHand(p);endTurn();
 }
 // ---- Chaos ----
 function startChaos(card,p){
  s.discard.push(card);const k=card.kind;
  log(CARDS[k].icon,p.name+' drew a Chaos card: '+cardText(k)+'!');cue('chaos-'+k);
  s.event={kind:k,by:p.id,step:'show'};
  if(k==='reverse'){s.dir*=-1;s.show={icon:'🔄',title:'Reverse!',text:'Play order is now '+(s.dir>0?'clockwise':'anticlockwise')+'.'}}
  else if(k==='tornado'){const hands=s.players.map(q=>q.hand);s.players.forEach((q,i)=>{q.hand=hands[(i-1+hands.length)%hands.length]});s.show={icon:'🌪️',title:'Tornado!',text:'Everyone passed their hand to the left.'}}
  else if(k==='draw2all'){for(let i=0;i<s.players.length;i++){const q=s.players[(s.turn+i)%s.players.length];for(let j=0;j<2;j++)if(receive(q,draw()))return;trimHand(q)}s.show={icon:'🎲',title:'Everyone draws 2!',text:'Two new cards each.'}}
  else if(k==='butterfingers'){let n=0;for(const q of s.players)if(q.hand.length){discard(q.hand.splice(Math.floor(rng()*q.hand.length),1)[0]);n++}s.show={icon:'💨',title:'Butterfingers!',text:n+' cards hit the floor.'}}
  else if(k==='hunt'){
   s.event={kind:k,by:p.id,step:'pick',chests:Object.fromEntries(s.players.map(q=>[q.id,{contents:shuffle(['star','card','shield','nothing'],rng),picks:[],allowed:has(q,'pip')?2:1}])),results:null};
   phase('event',T.hunt);return;
  }
  else if(k==='duel'){s.event={kind:k,by:p.id,step:'target',opponent:null,picks:{},result:null};phase('event',T.duelTarget);return}
  else if(k==='quick'){
   const [a,b]=shuffle(CREATURES.slice(),rng),odd=Math.floor(rng()*9);
   s.event={kind:k,by:p.id,step:'play',grid:Array.from({length:9},(_,i)=>i===odd?b:a),odd,locked:[],winner:null};phase('event',T.quick);return;
  }
  s.after='endTurn';phase('show',T.show);
 }
 function chaosWin(p,why){
  s.stats[p.id].chaosWins++;log('🏆',p.name+' won the '+why+' and a star!');
  if(gainStar(p,'chaos'))return true;
  if(p.charm){p.charm=false;log('🦄',p.name+'’s Twinkle Charm sparkled: bonus star!');cue('twinkle');if(gainStar(p,'twinkle'))return true}
  return false;
 }
 function huntPick(p,i){
  const h=s.event.chests[p.id];if(!h)fail('You are not in this hunt.',403);
  if(!Number.isInteger(i)||i<0||i>3||h.picks.includes(i))fail('Pick an unopened chest.',400);
  if(h.picks.length>=h.allowed)fail('You have opened all your chests.',409);
  h.picks.push(i);s.serial++;
  if(Object.values(s.event.chests).every(x=>x.picks.length>=x.allowed))huntReveal();else notify();
 }
 function huntReveal(){
  const e=s.event;e.step='result';e.results={};let anyStar=false;
  for(const q of s.players){const h=e.chests[q.id];while(h.picks.length<h.allowed){const free=[0,1,2,3].filter(i=>!h.picks.includes(i));h.picks.push(free[Math.floor(rng()*free.length)])}
   const found=h.picks.map(i=>h.contents[i]);e.results[q.id]=found;
   for(const f of found){if(f==='star'){anyStar=true;if(chaosWin(q,'Treasure Hunt'))return}else if(f==='shield'&&!q.shield)q.shield=true;else if(f==='card'||f==='shield'){const c=drawNormal();if(c)q.hand.push(c)}}
   trimHand(q);
  }
  cue(anyStar?'chaos-won':'chaos-none');phase('event',T.result);
 }
 function duelTarget(p,id){
  const e=s.event;if(p.id!==e.by)fail('Only the player who drew the Duel picks.',403);
  const o=P(id);if(!o||o.id===p.id)fail('Pick an opponent.',400);
  e.opponent=o.id;e.step='pick';phase('event',T.duelPick);
 }
 function duelPick(p,uid){
  const e=s.event;if(![e.by,e.opponent].includes(p.id))fail('You are not in this Duel.',403);
  if(Object.hasOwn(e.picks,p.id))fail('You already chose.',409);
  if(uid!=='none'){const c=p.hand.find(x=>x.uid===uid);if(!c||CARDS[c.kind].type!=='creature')fail('Choose a creature from your hand.',400)}
  e.picks[p.id]=uid;s.serial++;
  if(Object.keys(e.picks).length===2)duelReveal();else notify();
 }
 function duelReveal(){
  const e=s.event,a=P(e.by),b=P(e.opponent),pick=q=>{const uid=e.picks[q.id];if(!uid||uid==='none')return null;const i=q.hand.findIndex(c=>c.uid===uid);return i<0?null:q.hand.splice(i,1)[0]};
  const ca=pick(a),cb=pick(b),pa=ca?CARDS[ca.kind].power:0,pb=cb?CARDS[cb.kind].power:0;discard(ca,cb);
  e.step='result';e.result={a:{id:a.id,name:a.name,kind:ca?.kind||null,power:pa},b:{id:b.id,name:b.name,kind:cb?.kind||null,power:pb},winner:pa===pb?null:(pa>pb?a.id:b.id)};
  if(e.result.winner){if(chaosWin(P(e.result.winner),'Duel'))return;cue('chaos-won')}else{log('⚡','The Duel was a draw.');cue('chaos-none')}
  phase('event',T.result);
 }
 function quickTap(p,i){
  const e=s.event;if(e.locked.includes(p.id))fail('You are locked out of this challenge.',403);
  if(!Number.isInteger(i)||i<0||i>8)fail('Tap a creature.',400);
  if(i!==e.odd){e.locked.push(p.id);s.serial++;if(e.locked.length>=s.players.length)quickEnd(null);else notify();return}
  quickEnd(p.id);
 }
 function quickEnd(id){
  const e=s.event;e.step='result';e.winner=id;
  if(id){if(chaosWin(P(id),'Quick Challenge'))return;cue('chaos-won')}else{log('⏱️','Nobody found the odd one out.');cue('chaos-none')}
  phase('event',T.result);
 }
 // ---- end ----
 function finish(winnerId){
  s.winnerId=winnerId;s.completed=!!winnerId;s.pending=null;s.choose=null;s.event=null;s.paused=false;
  if(!winnerId&&s.players.length){const best=Math.max(...s.players.map(p=>p.stars));s.leaders=best>0?s.players.filter(p=>p.stars===best).map(p=>p.id):[]}
  cue(winnerId?'winner':'closing');phase('done');recordResult();
 }
 function awards(){
  const humans=s.players.filter(p=>!p.bot),st=id=>s.stats[id],out=[];
  for(const [title,icon,metric,unit] of [['Nope Master','✋',p=>st(p.id).nopes,' Nopes'],['Star Thief','💥',p=>st(p.id).starsKnocked,' stars knocked out'],['Lucky Paws','🍀',p=>st(p.id).starsDrawn,' stars drawn'],['Chaos Survivor','🌀',p=>st(p.id).chaosWins,' Chaos wins']]){
   const best=Math.max(0,...humans.map(metric));if(!best)continue;const ids=humans.filter(p=>metric(p)===best).map(p=>p.id);
   out.push({title,icon,value:best,unit,bonusPence:AWARD_PENCE,recipientIds:ids,recipients:ids.map(id=>P(id).name)});
  }
  return out.slice(0,3);
 }
 function result(){
  const winners=s.winnerId?[s.winnerId]:(s.leaders||[]),list=s.completed?awards():[],treat=s.players.find(p=>p.treat);
  // Release pass (20 Dec): the deck is the whole game, so a match with no bots played to a winner counts for Glory.
  return {gameId:'chaos',matchId:s.id,mode:'solo',contentMode:s.settings.botPractice?'demo':'full',gloryEligible:!s.settings.botPractice&&!!s.completed,winnerIds:winners,target:s.settings.target,treatHolderId:s.settings.treats&&treat?treat.id:null,awards:list,
   players:floorPayouts(s.players.map(p=>{const starCash=p.stars*STAR_PENCE,win=winners.includes(p.id)?WIN_PENCE:0,award=list.filter(a=>a.recipientIds.includes(p.id)).length*AWARD_PENCE;
    return {id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,profileId:p.profileId,bot:p.bot,side:s.winnerId&&p.id===s.winnerId?'win':'lose',stats:{...s.stats[p.id],finalStars:p.stars,treat:p.treat,starCashPence:starCash,winPrizePence:win,gameCashPence:starCash+win,awardBonusPence:award}}}),s.winnerId?'win':null,!s.completed).map(({side,...p})=>p)};
 }
 function recordResult(){if(s.recorded)return;s.recorded=true;const r=result();try{onResult({...r,players:r.players.map(({bloobie,...p})=>p)})}catch(e){console.error('CHAOS! result failed',e.message)}}
 // ---- timers and bots ----
 function timeout(){
  if(s.phase==='intro'){beginTurn();return}
  if(s.phase==='turn'){const p=cur();log('⏰',p.name+' ran out of time and drew a card.');cue('turn-timeout');afterPlay(p);return}
  if(s.phase==='respond'){resolve();return}
  if(s.phase==='choose'){const ch=s.choose,p=P(ch.by);if(ch.kind==='peek')chooseCard(p,null);else chooseCard(p,botPick(ch));return}
  if(s.phase==='show'){const next=s.after;s.after=null;s.show=null;if(next==='afterPlay')afterPlay(cur());else endTurn();return}
  if(s.phase==='event'){
   const e=s.event;
   if(e.step==='result'){endTurn();return}
   if(e.kind==='hunt'){huntReveal();return}
   if(e.kind==='duel'&&e.step==='target'){const o=others(P(e.by));duelTarget(P(e.by),o.sort((x,y)=>y.stars-x.stars)[0].id);return}
   if(e.kind==='duel'&&e.step==='pick'){for(const id of [e.by,e.opponent])if(!Object.hasOwn(e.picks,id))e.picks[id]='none';duelReveal();return}
   if(e.kind==='quick'){quickEnd(null);return}
  }
 }
 function botPick(ch){const opts=ch.cards.filter(c=>CARDS[c.kind].type!=='chaos');const rank=k=>k==='star'?0:k==='treat'?1:k==='king'?2:k==='nope'?3:k==='attack'?4:5;return opts.sort((a,b)=>rank(a.kind)-rank(b.kind))[0]?.uid}
 function leader(p,list){return list.map(P).sort((a,b)=>b.stars-a.stars||b.hand.length-a.hand.length)[0]}
 function botTurn(p){
  const opts=playable(p);
  const pick=kind=>opts.find(o=>p.hand.find(c=>c.uid===o[0]).kind===kind);
  const tries=[['king',.95],['attack',.85],['shield',.7],['treasure',.9],['pip',.8],['twinkle',.6],['steal',.6],['bumble',.5],['skip',.4],['draw2',.15],['swap',.25],['peek',.1]];
  for(const [kind,chance] of tries){const o=pick(kind);if(!o||rng()>chance)continue;
   const opts2={};if(TARGETED.has(kind)){const list=targets(p,kind);if(kind==='swap'){const best=list.map(P).sort((a,b)=>b.hand.length-a.hand.length)[0];if(best.hand.length<=p.hand.length)continue;opts2.target=best.id}else opts2.target=leader(p,list).id;if(kind==='steal'&&P(opts2.target).treat&&rng()<.5)opts2.takeTreat=true}
   play(p,o,opts2);return;
  }
  afterPlay(p);
 }
 function botRespond(){
  const x=s.pending,key=s.serial;
  for(const q of s.players){
   if(!q.bot||s.botDecided[q.id]===key)continue;
   s.botDecided[q.id]=key;
   const last=x.nopes.at(-1),mine=x.target===q.id;
   const canNope=(has(q,'nope')||has(q,'mossy',2))&&!(last?last.by===q.id:x.by===q.id);
   if(mine&&!x.cancelled&&!x.royal&&x.type!=='pair'&&has(q,'trapdoor')&&rng()<.8){respond(q,'trapdoor');return}
   const wantsCancel=x.cancelled?x.by===q.id:mine||x.kind==='king'&&rng()<.3;
   if(canNope&&wantsCancel&&rng()<.7){respond(q,has(q,'nope')?'nope':'mossy');return}
  }
 }
 function botEvent(){
  const e=s.event;if(!e||e.step==='result')return;
  if(e.kind==='hunt'){for(const q of s.players)if(q.bot){const h=e.chests[q.id];while(h.picks.length<h.allowed){const free=[0,1,2,3].filter(i=>!h.picks.includes(i));h.picks.push(free[Math.floor(rng()*free.length)])}}if(Object.values(e.chests).every(x=>x.picks.length>=x.allowed))huntReveal();return}
  if(e.kind==='duel'&&e.step==='target'&&P(e.by).bot){duelTarget(P(e.by),leader(P(e.by),others(P(e.by)).map(q=>q.id)).id);return}
  if(e.kind==='duel'&&e.step==='pick'){for(const id of [e.by,e.opponent]){const q=P(id);if(q.bot&&!Object.hasOwn(e.picks,id)){const best=q.hand.filter(c=>CARDS[c.kind].type==='creature').sort((a,b)=>CARDS[b.kind].power-CARDS[a.kind].power)[0];duelPick(q,best?best.uid:'none');if(s.event?.step!=='pick')return}}return}
  if(e.kind==='quick'){const bots=s.players.filter(q=>q.bot&&!e.locked.includes(q.id));if(bots.length&&rng()<.35){const q=bots[Math.floor(rng()*bots.length)];quickTap(q,rng()<.75?e.odd:(e.odd+1)%9)}}
 }
 function tick(){
  if(!s||s.paused||s.phase==='done'||s.phase==='guide')return;
  for(let guard=0;guard<20&&s&&s.phase!=='done';guard++){
   const before=s.serial;
   if(s.deadline&&now()>=s.deadline)timeout();
   else if(now()>=s.botAt){
    if(s.phase==='turn'&&cur().bot)botTurn(cur());
    else if(s.phase==='respond')botRespond();
    else if(s.phase==='choose'&&P(s.choose.by).bot)chooseCard(P(s.choose.by),s.choose.kind==='peek'?null:botPick(s.choose));
    else if(s.phase==='event')botEvent();
   }
   if(s.serial===before)break;
  }
 }
 // ---- commands ----
 function command(m,c={}){
  if(!s||c.matchId!==s.id||m.role==='tv')fail('That match has changed.',403);
  tick();
  const host=m.role==='host',p=P(m.id);
  if(c.type==='finishEarly'){if(!host)fail('Host only.',403);if(s.phase!=='done')finish(null);return}
  if(c.type==='chaosPause'){
   if(!host||s.phase==='done')fail('Host only.',403);
   if(!!c.value===s.paused)return;
   if(c.value){s.remaining=s.deadline?Math.max(0,s.deadline-now()):0}else{s.deadline=s.remaining?now()+s.remaining:0;s.botAt=now()+wait(T.bot)}
   s.paused=!!c.value;s.serial++;notify();return;
  }
  if(s.paused)fail('The game is paused.',409);
  if(c.serial!==s.serial||c.phase!==s.phase)fail('That moment has passed.',409);
  if(c.type==='chaosGuide'&&s.phase==='guide'){
   if(!host)fail('Host only.',403);
   if(c.value==='skip'||c.value==='next'&&s.guidePage===guide.length-1){cue('welcome');phase('intro',T.intro);return}
   if(c.value==='next')s.guidePage++;else if(c.value==='back')s.guidePage=Math.max(0,s.guidePage-1);else fail('Unknown guide action.',400);
   cue('guide-'+(s.guidePage+1));s.serial++;notify();return;
  }
  if(c.type==='chaosBegin'&&s.phase==='intro'){if(!host)fail('Host only.',403);beginTurn();return}
  if(!p)fail('Only contestants can play.',403);
  if(p.bot)fail('Bots play themselves.',403);
  const v=c.value&&typeof c.value==='object'?c.value:{};
  if(c.type==='chaosPlay'&&s.phase==='turn'){if(cur().id!==p.id)fail('It is not your turn.',403);play(p,v.cards,v);return}
  if(c.type==='chaosDraw'&&s.phase==='turn'){if(cur().id!==p.id)fail('It is not your turn.',403);afterPlay(p);return}
  if(c.type==='chaosRespond'&&s.phase==='respond'){respond(p,v.kind);return}
  if(c.type==='chaosChoose'&&s.phase==='choose'){if(s.choose.by!==p.id)fail('Not your choice.',403);chooseCard(p,v.uid);return}
  if(s.phase==='event'){
   const e=s.event;
   if(c.type==='chaosChest'&&e.kind==='hunt'&&e.step==='pick'){huntPick(p,v.index);return}
   if(c.type==='chaosDuelTarget'&&e.kind==='duel'&&e.step==='target'){duelTarget(p,v.target);return}
   if(c.type==='chaosDuelPick'&&e.kind==='duel'&&e.step==='pick'){duelPick(p,v.uid);return}
   if(c.type==='chaosQuick'&&e.kind==='quick'&&e.step==='play'){quickTap(p,v.index);return}
  }
  fail('That move is not available right now.',409);
 }
 // ---- views ----
 function publicPlayer(p){return {id:p.id,name:p.name,avatar:p.avatar,bloobie:p.bloobie,bot:p.bot,stars:p.stars,handCount:p.hand.length,shield:p.shield,charm:p.charm,treat:s.settings.treats&&p.treat,skip:p.skip}}
 function view(m,hasTV=true){
  if(!s)return null;
  const tv=m.role==='tv',me=tv?null:P(m.id),seat=me?s.players.indexOf(me):-1,c=cur(),open=!s.paused;
  const x=s.pending,last=x?.nopes.at(-1);
  const respond=me&&x&&s.phase==='respond'?{
   nope:has(me,'nope')&&!(last?last.by===me.id:x.by===me.id),
   mossy:has(me,'mossy',2)&&!(last?last.by===me.id:x.by===me.id),
   trapdoor:x.target===me.id&&!x.royal&&x.type!=='pair'&&!x.cancelled&&has(me,'trapdoor')}:null;
  const e=s.event;let event=null;
  if(e&&s.phase==='event'){
   event={kind:e.kind,step:e.step,by:e.by,byName:P(e.by)?.name};
   if(e.kind==='hunt'){const h=me&&e.chests[me.id];event.mine=h?{picks:h.picks.slice(),allowed:h.allowed,contents:e.step==='result'?h.contents.slice():null}:null;event.picked=s.players.filter(q=>e.chests[q.id].picks.length>=e.chests[q.id].allowed).map(q=>q.id);if(e.results)event.results=e.results}
   if(e.kind==='duel'){event.opponent=e.opponent;event.opponentName=P(e.opponent)?.name||null;event.chosen=Object.keys(e.picks);event.result=e.result||null;event.inDuel=!!me&&[e.by,e.opponent].includes(me.id);event.creatures=me&&event.inDuel&&e.step==='pick'?me.hand.filter(c=>CARDS[c.kind].type==='creature').map(c=>({uid:c.uid,kind:c.kind})):null}
   if(e.kind==='quick'){event.grid=tv&&e.step!=='result'?null:e.grid.slice();event.odd=e.step==='result'?e.odd:null;event.locked=e.locked.slice();event.winner=e.winner;event.winnerName=e.winner?P(e.winner).name:null}
  }
  let actionWindow=null;
  if(open&&me){
   if(s.phase==='turn'&&c.id===me.id)actionWindow=s.id+':turn:'+s.turnNo;
   else if(respond&&(respond.trapdoor||x.target===me.id))actionWindow=s.id+':respond:'+s.serial;
   else if(s.phase==='choose'&&s.choose.by===me.id)actionWindow=s.id+':choose:'+s.serial;
   else if(event&&e.step!=='result'&&(e.kind==='hunt'&&event.mine&&event.mine.picks.length<event.mine.allowed||e.kind==='duel'&&(e.step==='target'?e.by===me.id:event.inDuel&&!Object.hasOwn(e.picks,me.id))||e.kind==='quick'&&!e.locked.includes(me.id)))actionWindow=s.id+':event:'+e.kind+':'+s.turnNo;
  }
  const myTurn=!!me&&s.phase==='turn'&&c.id===me.id;
  return {id:s.id,gameId:'chaos',phase:s.phase,serial:s.serial,round:s.turnNo,done:s.phase==='done',paused:s.paused,mainScreen:tv,playerIndex:seat,deadline:s.paused?0:s.deadline,remaining:s.paused?s.remaining:0,settings:{...s.settings},actionWindow,cues:tv||!hasTV&&m.role==='host'?s.cues:[],cueSeq:s.cueSeq,
   chaos:{players:s.players.map(publicPlayer),turn:s.turn,current:c?.id||null,currentName:c?.name||null,dir:s.dir,turnNo:s.turnNo,target:s.settings.target,deckCount:s.deck.length,discardTop:s.discard.at(-1)?.kind||null,
    pending:x?{by:x.by,byName:P(x.by).name,kind:x.kind,type:x.type,cards:x.cards.map(c=>c.kind),target:x.target,targetName:x.target?P(x.target).name:null,royal:x.royal,takeTreat:x.takeTreat,nopes:x.nopes.map(n=>({name:n.name,mossy:n.mossy})),cancelled:x.cancelled}:null,
    respond,show:s.phase==='show'?s.show:null,event,log:s.log.slice(-5),
    choose:me&&s.phase==='choose'&&s.choose.by===me.id?{kind:s.choose.kind,options:s.choose.options.slice(),targetName:s.choose.target?P(s.choose.target).name:null}:s.phase==='choose'?{kind:s.choose.kind,by:s.choose.by,byName:P(s.choose.by).name}:null,
    me:me?{id:me.id,seat,hand:me.hand.map(c=>({uid:c.uid,kind:c.kind})),myTurn,playable:myTurn?playable(me):[],targets:myTurn?Object.fromEntries(['attack','steal','skip','draw2','swap','peek','king'].map(k=>[k,targets(me,k)])):{}}:null,
    winnerId:s.winnerId,leaders:s.leaders||[],guidePage:s.guidePage,guide,host:m.role==='host',canHostAct:m.role==='host'&&!s.paused},
   ...(s.phase==='done'?{ceremonyReady:true,ceremonyResult:result()}:{})};
 }
 return {active,start,tick,command,view,stop:()=>{s=null},checkpoint:()=>null,testState:()=>s};
}
module.exports={createChaosLan,guide,MIN_PLAYERS,MAX_PLAYERS,HAND_LIMIT,timings:T};
