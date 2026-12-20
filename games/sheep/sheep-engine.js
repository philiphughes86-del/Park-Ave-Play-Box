'use strict';
(function(root){const api=(function sheepEngine(){
 const normal=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 function matchAnswer(q,input){const n=normal(input);if(!n)return null;for(const a of q.answers){if([a.label,...(a.aliases||[])].some(v=>normal(v)===n))return a.label;}return fuzzyAnswer(q,input);}
 // Forgiving match: ignore a/an/the, plurals, spacing and small typos, but only when one listed answer is clearly closest.
 const lead=/^(?:a|an|the|some|my|our)\s+/;
 function single(w){if(w.length<=3)return w;if(w.endsWith('ies'))return w.slice(0,-3)+'y';if(/(?:ches|shes|sses|xes|zes|oes)$/.test(w))return w.slice(0,-2);if(w.endsWith('s')&&!/(?:ss|us|is)$/.test(w))return w.slice(0,-1);return w;}
 function canon(s){return normal(s).replace(lead,'').split(' ').filter(Boolean).map(single).join('');}
 function distance(a,b){if(a===b)return 0;const d=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)]);for(let j=1;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);}return d[a.length][b.length];}
 const allowed=(a,b)=>{const n=Math.min(a.length,b.length);return n>=8?2:n>=5?1:0;};
 function closest(entries,input){const c=canon(input);if(!c)return null;let best=Infinity,labels=new Set();for(const [label,value] of entries){const k=canon(value);if(!k)continue;const d=distance(c,k);if(d>allowed(c,k))continue;if(d<best){best=d;labels=new Set([label]);}else if(d===best)labels.add(label);}return labels.size===1?[...labels][0]:null;}
 // Everyday words that mean the same answer (loo, wee and poo all go to the toilet). A group only counts when exactly one listed answer belongs to it.
 const filler=/^(?:i would|i d|i|you|go|going|went|to|the|a|an|have|having|had|do|doing|get|getting|my|some|take|taking|use|using|for|need|need to|needing)\s+/;
 function bare(s){let n=normal(s),prev;do{prev=n;n=n.replace(filler,'');}while(n!==prev&&n);return n;}
 const SAME=['toilet|loo|wee|wees|poo|poos|poop|poops|pee|pees|bathroom|lavatory|lav|number one|number two|potty|wc|toilet trip|wee wee|bog|the loo|a wee|a poo','tv|television|telly|the telly|the tv|watch tv|watch telly|watch television|watching tv|watching telly','phone|mobile|mobile phone|cell phone|cellphone|smartphone|smart phone|iphone|my phone','tea|cuppa|cup of tea|brew|a brew|cup of tea|mug of tea','sofa|couch|settee','chips|fries|french fries','sweets|candy|lollies','trainers|sneakers|running shoes','bin|bins|rubbish|trash|garbage|the bins|bin day','mum|mom|mother|mummy|mommy|mam|ma','dad|father|daddy|pa|papa','grandma|nan|nana|nanna|granny|gran|grandmother|nanny','grandad|grandpa|grandfather|granddad|gramps','bicycle|bike|push bike|pushbike','cat|kitty|pussy cat|moggy','dog|doggy|doggie|pup|puppy','rabbit|bunny|bunny rabbit','sleep|nap|snooze|kip|a nap|have a nap|go to sleep','ketchup|tomato sauce|tomato ketchup|red sauce','brown sauce|hp|hp sauce','mayonnaise|mayo','barbecue sauce|bbq sauce|bbq|barbecue|barbeque|barbeque sauce','salad cream|heinz salad cream','christmas|xmas|christmas day','football|soccer|footy','holiday|vacation|holidays|hols','film|movie|films|movies|watch a film|watch a movie','biscuits|cookies|biccies','jumper|sweater|pullover','money|cash|dosh|quid','breakfast|brekkie|brekky','doctor|doctors|gp|the doctor|the doctors','hug|cuddle|a hug|a cuddle','laugh|giggle|laughing|giggling','cry|crying|tears|sob','shout|yell|scream|shouting|yelling|screaming','car|motor|automobile','aeroplane|airplane|plane','burger|hamburger|cheeseburger','fish and chips|chippy|fish n chips|the chippy','spaghetti bolognese|spag bol|bolognese|spaghetti','pyjamas|pjs|jammies|pajamas','swimming|swim|go swimming|swimming pool','gym|exercise|work out|workout|working out','shopping|go shopping|the shops|shops'].map(g=>new Set(g.split('|').map(bare)));
 function sameAnswer(q,input){const n=bare(input);if(!n)return null;const sets=SAME.filter(g=>g.has(n)||g.has(n.replace(/s$/,'')));if(!sets.length)return null;const hits=new Set();for(const a of q.answers)for(const v of [a.label,...(a.aliases||[])]){const b=bare(v);if(b===n||sets.some(g=>g.has(b)||g.has(b.replace(/s$/,''))))hits.add(a.label);}return hits.size===1?[...hits][0]:null;}
 function fuzzyAnswer(q,input){const b=bare(input);for(const a of q.answers)if([a.label,...(a.aliases||[])].some(v=>bare(v)===b&&b))return a.label;return sameAnswer(q,input)||closest(q.answers.flatMap(a=>[a.label,...(a.aliases||[])].map(v=>[a.label,v])),input);}
 // An answer that is not on the list becomes its own pen, shared with anyone who typed the same thing.
 function tidy(input){const t=String(input??'').trim().replace(/\s+/g,' ').slice(0,40);return t&&t[0].toUpperCase()+t.slice(1);}
 function unlistedAnswer(q,input,taken=[]){const listed=new Set(q.answers.map(a=>a.label));const own=[...new Set(taken)].filter(a=>!listed.has(a));return own.find(a=>bare(a)===bare(input)&&bare(a))||sameAnswer({answers:own.map(label=>({label}))},input)||closest(own.map(a=>[a,a]),input)||tidy(input);}
 // mode 'black' (Be the Sheep): every lonely answer earns; a lonely current Sheep hands it to the biggest group.
 function resolve(ids,answers,previous=null,special=false,rng=Math.random,{mode='normal',mult=1}={}){
  const groups=new Map();
  for(const id of ids){const a=answers[id];if(typeof a!=='string'||!a)continue;if(!groups.has(a))groups.set(a,[]);groups.get(a).push(id);}
  const rows=[...groups].map(([answer,players])=>({answer,players})).sort((a,b)=>b.players.length-a.players.length);
  const singles=rows.filter(r=>r.players.length===1);
  const missed=ids.filter(id=>typeof answers[id]!=='string'||!answers[id]);
  const top=rows[0]?.players.length>=2&&rows[0].players.length>(rows[1]?.players.length||0)?rows[0].players:[];
  const lonely=singles.map(r=>r.players[0]);
  // Missing/invalid answers take priority over unique valid answers. Keep one Sheep.
  let sheep;
  if(missed.length)sheep=missed.includes(previous)?previous:missed[Math.floor(rng()*missed.length)];
  else if(mode==='black')sheep=previous&&lonely.includes(previous)&&top.length?top[Math.min(top.length-1,Math.floor(rng()*top.length))]:previous;
  else sheep=singles.length===1?singles[0].players[0]:previous;
  const penalties=Object.fromEntries(ids.map(id=>[id,missed.includes(id)?2500*mult:0]));
  const paid=mode==='black'?lonely:top.filter(id=>special||id!==sheep);
  return {groups:rows,sheep,previous,special,mode,mult,missed,penalties,awards:Object.fromEntries(ids.map(id=>[id,paid.includes(id)?5000*mult:0]))};
 }
 // Race matches rank by round wins first; cash breaks ties.
 function podium(players,sheep,race=false){
  const key=p=>race?p.roundWins*1e9+p.cash:p.cash;
  const sorted=players.filter(p=>p.id!==sheep).slice().sort((a,b)=>key(b)-key(a));
  const result={}; const bonus=[5000,2500,1000];
  for(let i=0;i<sorted.length;){let j=i+1;while(j<sorted.length&&key(sorted[j])===key(sorted[i]))j++;
   const pot=bonus.slice(i,j).reduce((a,b)=>a+b,0); const each=Math.floor(pot/(j-i));
   for(let k=i;k<j;k++)result[sorted[k].id]={rank:i+1,bonus:each+(k-i<pot%(j-i)?1:0)};i=j;
  }
  return players.map(p=>({...p,rank:result[p.id]?.rank??null,bonus:result[p.id]?.bonus??0,total:p.cash+(result[p.id]?.bonus??0)}));
 }
 function schedule(all,shuffle){
  const open=shuffle(all.filter(q=>q.type==='open')),binary=shuffle(all.filter(q=>q.type==='choice'&&q.answers.length===2)),multi=shuffle(all.filter(q=>q.type==='choice'&&q.answers.length>2));
  const specials=shuffle([...binary.slice(0,1),...multi.slice(0,1)]);
  if(open.length<8||specials.length<2)throw Error('Not enough questions');
  return Array.from({length:10},(_,i)=>[2,6].includes(i)?specials.shift():open.shift());
 }
 // Round line-up, Fortune Wheel style: 12 rounds of standard rounds (typed or pick-a-list), three specials (rounds 3, 6 and 9) and a Double finale.
 // Race matches (first to N round wins) run up to RACE_ROUNDS with a special every third round and no Double.
 const SPECIALS=['split','room','black'],RACE_ROUNDS=20;
 function planKinds({race=false,rng=Math.random,specials=SPECIALS}={}){
  const pool=specials.slice();for(let i=pool.length-1;i>0;i--){const j=Math.min(i,Math.floor(rng()*(i+1)));[pool[i],pool[j]]=[pool[j],pool[i]];}
  if(!race)return Array.from({length:12},(_,i)=>i===2&&pool[0]?pool[0]:i===5&&pool[1]?pool[1]:i===8&&pool[2]?pool[2]:i===11?'double':'standard');
  return Array.from({length:RACE_ROUNDS},(_,i)=>i%3===2&&pool.length?pool[Math.floor(i/3)%pool.length]:'standard');
 }
 // pools: {open,pick,binary,multi,room}, each already in preferred order. Questions are taken from the front.
 function plan(pools,{race=false,rng=Math.random}={}){
  const take={open:(pools.open||[]).slice(),pick:(pools.pick||[]).slice(),binary:(pools.binary||[]).slice(),multi:(pools.multi||[]).slice(),room:(pools.room||[]).slice()};
  const specials=SPECIALS.filter(k=>k==='split'?take.binary.length+take.multi.length>0:k==='room'?take.room.length>0:take.open.length>0);
  const kinds=planKinds({race,rng,specials}),questions=[];let splits=0;
  const standardCount=kinds.filter(k=>k==='standard'||k==='double').length,pickTarget=Math.min(take.pick.length,Math.max(1,Math.round(standardCount*0.22)));
  const pickSlots=new Set();{const idx=kinds.map((k,i)=>k==='standard'||k==='double'?i:-1).filter(i=>i>=0);for(let i=idx.length-1;i>0;i--){const j=Math.min(i,Math.floor(rng()*(i+1)));[idx[i],idx[j]]=[idx[j],idx[i]];}idx.slice(0,pickTarget).forEach(i=>pickSlots.add(i));}
  kinds.forEach((k,i)=>{
   let q=null;
   if(k==='split'){const order=splits++%2===0?['binary','multi']:['multi','binary'];for(const o of order)if(!q&&take[o].length)q=take[o].shift();}
   else if(k==='room')q=take.room.shift();
   else if(pickSlots.has(i))q=take.pick.shift();
   // Short packs borrow from whichever pool still has questions.
   if(!q){for(const o of ['open','pick','multi','binary'])if(!q&&take[o].length)q=take[o].shift();if(k==='split'||k==='room')kinds[i]='standard';}
   if(!q)throw Error('Not enough questions');
   questions.push(q.type==='pick'?{...q,type:'choice',style:'pick'}:q);
  });
  return {questions,kinds};
 }
 const players0=roster=>{const seen=new Set();return roster.map(p=>{let label=String(p.name||'Player').trim().slice(0,40)||'Player';for(let n=2;seen.has(normal(label));n++)label=String(p.name).slice(0,36)+' '+n;seen.add(normal(label));return {label,aliases:[],playerId:p.id};});};
 function create(roster,questions,rng=Math.random,saved=null,options={}){
  if(roster.length<3||roster.length>8||new Set(roster.map(p=>p.id)).size!==roster.length)throw Error('3–8 distinct players required');
  if(!Array.isArray(questions)||questions.length<1||questions.length>40)throw Error('Between one and forty questions required');
  // Who in the room? questions list the contestants as the choices.
  questions=questions.map(q=>q.type!=='room'?q:{...q,type:'choice',style:'room',answers:players0(roster)});
  const kinds=Array.isArray(options.kinds)&&options.kinds.length===questions.length?options.kinds.slice():questions.map(q=>q.type==='choice'&&q.style!=='pick'&&q.style!=='room'?'split':'standard');
  const target=Number(options.target)>0?Number(options.target):0;
  const players=roster.map(p=>({...p,cash:0,roundWins:0,sheepTimes:0,sheepRounds:0,majorityRounds:0,missedRounds:0,penaltyPence:0,roomPicks:0,blackWins:0,doubleWins:0}));
  const state={players,round:0,phase:'answer',sheep:null,answers:Object.create(null),invalid:Object.create(null),attempts:Object.create(null),result:null,final:null,questions,reviews:[],acceptUnlisted:!!options.acceptUnlisted,unlisted:Object.create(null),kinds,target};
  const ruleFor=i=>({mode:state.kinds[i]==='black'?'black':'normal',mult:state.kinds[i]==='double'?2:1});
  let roundBase=null,roundRandom=0;
  function submit(id,input){if(state.phase!=='answer'||!players.some(p=>p.id===id)||Object.hasOwn(state.answers,id))return false;const question=questions[state.round];let a=matchAnswer(question,input);if(a===null&&state.acceptUnlisted&&question.type==='open'&&normal(input)){a=unlistedAnswer(question,input,Object.values(state.answers));state.unlisted[id]=true;}if(a===null){if(String(input??'').trim()){state.invalid[id]=true;state.attempts[id]=String(input).trim().slice(0,100);}return false;}delete state.invalid[id];state.attempts[id]=String(input).trim().slice(0,100);state.answers[id]=a;return true;}
  function score(r){state.sheep=r.sheep;state.result=r;for(const p of players){Object.assign(p,roundBase.players.find(x=>x.id===p.id));p.cash+=r.awards[p.id]-r.penalties[p.id];p.penaltyPence+=r.penalties[p.id];p.missedRounds+=Number(r.penalties[p.id]>0);p.roundWins+=Number(r.awards[p.id]>0);p.sheepTimes+=Number(r.sheep===p.id&&r.previous!==p.id);p.sheepRounds+=Number(r.sheep===p.id);p.majorityRounds+=Number(r.groups[0]?.players.length>=2&&r.groups[0].players.length>(r.groups[1]?.players.length||0)&&r.groups[0].players.includes(p.id));const kind=state.kinds[state.round];if(kind==='black')p.blackWins+=Number(r.awards[p.id]>0);if(kind==='double')p.doubleWins+=Number(r.awards[p.id]>0);if(kind==='room'){const own=questions[state.round].answers.find(a=>a.playerId===p.id);p.roomPicks+=own?(r.groups.find(x=>x.answer===own.label)?.players.filter(id=>id!==p.id).length||0):0;}}}
  function reveal(){if(state.phase!=='answer')return false;roundBase={players:players.map(p=>({...p})),sheep:state.sheep};roundRandom=rng();score(resolve(players.map(p=>p.id),state.answers,roundBase.sheep,SPECIALS.includes(state.kinds[state.round]),()=>roundRandom,ruleFor(state.round)));state.phase='reveal';return true;}
  function review({corrections={},sheep='auto'}={}){
   if(state.phase!=='reveal'||!roundBase)return false;
   const ids=players.map(p=>p.id);
   if(sheep!=='auto'&&sheep!==null&&!ids.includes(sheep))return false;
   const answers=Object.assign(Object.create(null),state.answers);
   for(const [id,value] of Object.entries(corrections)){
    if(!ids.includes(id)||value!==null&&(typeof value!=='string'||!normal(value)||value.length>100))return false;
    if(value===null){delete answers[id];continue;}
    const known=matchAnswer(questions[state.round],value);
    // Reuse a matching group label so accepted spelling variants do not create duplicate groups.
    answers[id]=known||Object.values(answers).find(a=>normal(a)===normal(value))||value.trim();
   }
   const old=state.result;
   const r=resolve(ids,answers,roundBase.sheep,SPECIALS.includes(state.kinds[state.round]),()=>roundRandom,ruleFor(state.round));
   if(sheep!=='auto'){
    r.sheep=sheep;
    const winning=r.groups[0]?.players.length>=2&&r.groups[0].players.length>(r.groups[1]?.players.length||0)?r.groups[0].players:[];
    r.awards=Object.fromEntries(ids.map(id=>[id,winning.includes(id)&&(r.special||id!==sheep)?5000*r.mult:0]));
   }
   state.answers=answers;
   score(r);state.reviews.push({round:state.round+1,corrections:{...corrections},previousRuling:old.sheep,sheep:r.sheep});
   return true;
  }
  function raceWon(){return !!state.target&&players.some(p=>p.id!==state.sheep&&p.roundWins>=state.target);}
  function next(){if(state.phase!=='reveal')return false;if(state.round===questions.length-1||raceWon()){state.final=podium(players,state.sheep,!!state.target);state.phase='finish';}else{state.round++;state.answers=Object.create(null);state.invalid=Object.create(null);state.attempts=Object.create(null);state.result=null;state.unlisted=Object.create(null);roundBase=null;state.phase='answer';}return true;}
  function finishEarly(){if(state.phase==='finish')return false;state.final=podium(players,state.sheep,!!state.target).map(x=>({...x,bonus:0,total:x.cash}));state.phase='finish';return true;}
  function checkpoint(){return JSON.parse(JSON.stringify({state,roundBase,roundRandom}));}
  if(saved){if(!saved.state||saved.state.players.length!==players.length||saved.state.round<0||saved.state.round>=questions.length||!['answer','reveal','finish'].includes(saved.state.phase))throw Error('Invalid Sheep save');for(let i=0;i<players.length;i++){if(players[i].id!==saved.state.players[i].id)throw Error('Sheep roster mismatch');Object.assign(players[i],saved.state.players[i]);}Object.assign(state,saved.state,{players,questions});if(!Array.isArray(state.kinds)||state.kinds.length!==questions.length)state.kinds=kinds;state.target=Number(state.target)||0;roundBase=saved.roundBase;roundRandom=saved.roundRandom;}
  return {state,submit,reveal,review,next,finishEarly,checkpoint,raceWon};
 }
 return {normal,canon,matchAnswer,fuzzyAnswer,unlistedAnswer,resolve,podium,schedule,plan,planKinds,SPECIALS,RACE_ROUNDS,create};
})();if(typeof module==='object'&&module.exports)module.exports=api;else root.SheepEngine=api;})(globalThis);
