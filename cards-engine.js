'use strict';
(function(root){
const demo={"kids":{"name":"Little Legends · Demo","questions":["The school talent show was interrupted by ____.","The secret ingredient was ____.","The best thing about a rainy day is ____.","The trophy was awarded for ____.","The parcel contained ____.","My new superhero power is ____.","The museum's newest exhibit is ____.","For the school trip, remember to pack ____.","Today's headlines feature ____ and ____.","The mystery box contained ____ and ____."],"answers":["a confused penguin","a giant rubber duck","a dancing potato","an emergency biscuit","a talking sock","a very dramatic hamster","a squeaky shopping trolley","a banana wearing sunglasses","an invisible umbrella","a runaway sandwich","a confused robot","a cardboard crown","a suspicious puddle","a tiny trumpet","a wobbly jelly","a kazoo orchestra","a missing slipper","a furious goldfish","a bucket of bubbles","an enormous hat","a dinosaur in pyjamas","a backwards bicycle","a singing toaster","a leaky teapot","an extremely polite goat","a bag of crumbs","a jellybean detective","a grumpy cloud","a giggling scarecrow","a secret handshake","a dancing cactus","a sleepy unicorn","a lonely sock","a broken compass","a plastic spoon","a parade of ducks","a stubborn balloon","a hat full of popcorn","a very small dragon","a magical wellie","a feather duster","a suspiciously loud sneeze","a pizza-shaped pillow","a cardboard rocket","a squeaky wheel","a runaway wheelbarrow","a musical lunchbox","a pencil with no point","a remote-controlled cabbage","a snoring cat","a ridiculous moustache","a very confused magician","a pair of giant mittens","a fancy teacup","a trumpet-playing frog","a sandwich with no filling","an overexcited puppy","a treasure map","a giant marshmallow","a rubber chicken","a wobbling tower of toast","a slippery banana peel","a tiny disco ball","a never-ending scarf","a bag of odd socks","a very serious pigeon","a fluffy monster","a jelly-filled doughnut","a glittery cape","an inflatable crown","a runaway mop","a biscuit tin","a dancing broom","a superhero cape","an enormous pair of glasses","a gold-plated toothbrush","a cheese sandwich","a bag of feathers","a singing suitcase","a very dramatic tumbleweed","a squeaky balloon","a pair of swimming goggles","a tiny watering can","a dancing deckchair","a mysterious kazoo","a giant pencil","a confused scarecrow","a runaway ice cream","a woolly hat","a toy spaceship"],"adult":false},"family":{"name":"Family Chaos · Demo","questions":["The school talent show was interrupted by ____.","The secret ingredient was ____.","The best thing about a rainy day is ____.","The trophy was awarded for ____.","The parcel contained ____.","My new superhero power is ____.","The museum's newest exhibit is ____.","For the school trip, remember to pack ____.","Today's headlines feature ____ and ____.","The mystery box contained ____ and ____."],"answers":["a confused penguin","a giant rubber duck","a dancing potato","an emergency biscuit","a talking sock","a very dramatic hamster","a squeaky shopping trolley","a banana wearing sunglasses","an invisible umbrella","a runaway sandwich","a confused robot","a cardboard crown","a suspicious puddle","a tiny trumpet","a wobbly jelly","a kazoo orchestra","a missing slipper","a furious goldfish","a bucket of bubbles","an enormous hat","a dinosaur in pyjamas","a backwards bicycle","a singing toaster","a leaky teapot","an extremely polite goat","a bag of crumbs","a jellybean detective","a grumpy cloud","a giggling scarecrow","a secret handshake","a dancing cactus","a sleepy unicorn","a lonely sock","a broken compass","a plastic spoon","a parade of ducks","a stubborn balloon","a hat full of popcorn","a very small dragon","a magical wellie","a feather duster","a suspiciously loud sneeze","a pizza-shaped pillow","a cardboard rocket","a squeaky wheel","a runaway wheelbarrow","a musical lunchbox","a pencil with no point","a remote-controlled cabbage","a snoring cat","a ridiculous moustache","a very confused magician","a pair of giant mittens","a fancy teacup","a trumpet-playing frog","a sandwich with no filling","an overexcited puppy","a treasure map","a giant marshmallow","a rubber chicken","a wobbling tower of toast","a slippery banana peel","a tiny disco ball","a never-ending scarf","a bag of odd socks","a very serious pigeon","a fluffy monster","a jelly-filled doughnut","a glittery cape","an inflatable crown","a runaway mop","a biscuit tin","a dancing broom","a superhero cape","an enormous pair of glasses","a gold-plated toothbrush","a cheese sandwich","a bag of feathers","a singing suitcase","a very dramatic tumbleweed","a squeaky balloon","a pair of swimming goggles","a tiny watering can","a dancing deckchair","a mysterious kazoo","a giant pencil","a confused scarecrow","a runaway ice cream","a woolly hat","a toy spaceship"],"adult":false},"adult":{"name":"After Dark · Demo (clean placeholders)","questions":["The school talent show was interrupted by ____.","The secret ingredient was ____.","The best thing about a rainy day is ____.","The trophy was awarded for ____.","The parcel contained ____.","My new superhero power is ____.","The museum's newest exhibit is ____.","For the school trip, remember to pack ____.","Today's headlines feature ____ and ____.","The mystery box contained ____ and ____."],"answers":["a confused penguin","a giant rubber duck","a dancing potato","an emergency biscuit","a talking sock","a very dramatic hamster","a squeaky shopping trolley","a banana wearing sunglasses","an invisible umbrella","a runaway sandwich","a confused robot","a cardboard crown","a suspicious puddle","a tiny trumpet","a wobbly jelly","a kazoo orchestra","a missing slipper","a furious goldfish","a bucket of bubbles","an enormous hat","a dinosaur in pyjamas","a backwards bicycle","a singing toaster","a leaky teapot","an extremely polite goat","a bag of crumbs","a jellybean detective","a grumpy cloud","a giggling scarecrow","a secret handshake","a dancing cactus","a sleepy unicorn","a lonely sock","a broken compass","a plastic spoon","a parade of ducks","a stubborn balloon","a hat full of popcorn","a very small dragon","a magical wellie","a feather duster","a suspiciously loud sneeze","a pizza-shaped pillow","a cardboard rocket","a squeaky wheel","a runaway wheelbarrow","a musical lunchbox","a pencil with no point","a remote-controlled cabbage","a snoring cat","a ridiculous moustache","a very confused magician","a pair of giant mittens","a fancy teacup","a trumpet-playing frog","a sandwich with no filling","an overexcited puppy","a treasure map","a giant marshmallow","a rubber chicken","a wobbling tower of toast","a slippery banana peel","a tiny disco ball","a never-ending scarf","a bag of odd socks","a very serious pigeon","a fluffy monster","a jelly-filled doughnut","a glittery cape","an inflatable crown","a runaway mop","a biscuit tin","a dancing broom","a superhero cape","an enormous pair of glasses","a gold-plated toothbrush","a cheese sandwich","a bag of feathers","a singing suitcase","a very dramatic tumbleweed","a squeaky balloon","a pair of swimming goggles","a tiny watering can","a dancing deckchair","a mysterious kazoo","a giant pencil","a confused scarecrow","a runaway ice cream","a woolly hat","a toy spaceship"],"adult":true},"unhinged":{"name":"Absolutely Unhinged · Demo (clean placeholders)","questions":["The school talent show was interrupted by ____.","The secret ingredient was ____.","The best thing about a rainy day is ____.","The trophy was awarded for ____.","The parcel contained ____.","My new superhero power is ____.","The museum's newest exhibit is ____.","For the school trip, remember to pack ____.","Today's headlines feature ____ and ____.","The mystery box contained ____ and ____."],"answers":["a confused penguin","a giant rubber duck","a dancing potato","an emergency biscuit","a talking sock","a very dramatic hamster","a squeaky shopping trolley","a banana wearing sunglasses","an invisible umbrella","a runaway sandwich","a confused robot","a cardboard crown","a suspicious puddle","a tiny trumpet","a wobbly jelly","a kazoo orchestra","a missing slipper","a furious goldfish","a bucket of bubbles","an enormous hat","a dinosaur in pyjamas","a backwards bicycle","a singing toaster","a leaky teapot","an extremely polite goat","a bag of crumbs","a jellybean detective","a grumpy cloud","a giggling scarecrow","a secret handshake","a dancing cactus","a sleepy unicorn","a lonely sock","a broken compass","a plastic spoon","a parade of ducks","a stubborn balloon","a hat full of popcorn","a very small dragon","a magical wellie","a feather duster","a suspiciously loud sneeze","a pizza-shaped pillow","a cardboard rocket","a squeaky wheel","a runaway wheelbarrow","a musical lunchbox","a pencil with no point","a remote-controlled cabbage","a snoring cat","a ridiculous moustache","a very confused magician","a pair of giant mittens","a fancy teacup","a trumpet-playing frog","a sandwich with no filling","an overexcited puppy","a treasure map","a giant marshmallow","a rubber chicken","a wobbling tower of toast","a slippery banana peel","a tiny disco ball","a never-ending scarf","a bag of odd socks","a very serious pigeon","a fluffy monster","a jelly-filled doughnut","a glittery cape","an inflatable crown","a runaway mop","a biscuit tin","a dancing broom","a superhero cape","an enormous pair of glasses","a gold-plated toothbrush","a cheese sandwich","a bag of feathers","a singing suitcase","a very dramatic tumbleweed","a squeaky balloon","a pair of swimming goggles","a tiny watering can","a dancing deckchair","a mysterious kazoo","a giant pencil","a confused scarecrow","a runaway ice cream","a woolly hat","a toy spaceship"],"adult":true}};
for(const [key,pack] of Object.entries(demo)){pack.questions=pack.questions.slice();pack.answers=pack.answers.slice();const options={kids:['a toy train','a school bell'],family:['a family photograph','a picnic blanket'],adult:['a plain notebook','a hotel key'],unhinged:['an empty envelope','a cardboard box']}[key];pack.answers.push(...options);pack.questions.push({kids:'The classroom display featured ____.',family:'The family picnic featured ____.',adult:'The demo hotel display featured ____.',unhinged:'The demo mystery display featured ____.'}[key]);}
function createCardsEngine({onChange=()=>{},onResult=()=>{},fast=false,bank,idFactory=()=>Math.random().toString(36).slice(2)}={}){
 const fail=(msg,status=400)=>{throw Object.assign(new Error(msg),{status})};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const clamp=(x,min,max,d)=>Number.isInteger(x)?Math.max(min,Math.min(max,x)):d;
 let g=null;
 function start(roster,c={}){
  if(g)fail('A match already exists.',409);
  const ps=roster.filter(p=>p.contestant&&p.online);
  if(ps.length<3||ps.length>8)fail('Choose 3–8 connected contestants.');
  const pack=Object.hasOwn(bank,c.pack) ? c.pack:'family';
  if(bank[pack].adult&&c.adultConfirmed!==true)fail('Adult pack requires confirmation.');
  const deck=bank[pack];const hand=clamp(c.hand,6,10,8);
  if(deck.answers.length<ps.length*hand||!deck.questions.length)fail('Not enough cards in this pack.');
  g={id:idFactory(),serial:0,phase:'submit',round:0,players:ps.map(p=>({...p,score:0,votes:0,hand:[]})),pack,mode:c.mode==='target'?'target':'rounds',limit:clamp(c.limit,2,c.mode==='target'?10:20,c.mode==='target'?5:10),hand,twists:c.twists===true,deck:shuffle(deck.answers.map((text,i)=>({id:i,text}))),discard:[],questions:shuffle(deck.questions),usedQuestions:[],done:false,winners:[],entries:[],votes:{},submissions:{},groups:[]};
  for(const p of g.players)while(p.hand.length<g.hand)p.hand.push(g.deck.pop());
  next();
 }
 function player(id){return g?.players.find(p=>p.id===id)}
 function group(id){return g.groups.find(x=>x.includes(id))}
 function draw(){if(!g.deck.length){g.deck=shuffle(g.discard);g.discard=[];}return g.deck.pop()}
 function next(){
  g.round++;g.serial++;g.phase='submit';g.entries=[];g.votes={};g.submissions={};g.winners=[];
  if(!g.questions.length){g.questions=shuffle(g.usedQuestions);g.usedQuestions=[]}
  let q=g.questions.pop();g.usedQuestions.push(q);g.question=q;g.blanks=(q.match(/____/g)||[]).length;
  let ids=g.players.map(p=>p.id);g.groups=ids.map(id=>[id]);
  if(g.twists&&g.round%4===0&&ids.length>=5){ids=shuffle(ids);g.groups=[];while(ids.length>3)g.groups.push(ids.splice(0,2));if(ids.length===3)g.groups.push(ids.splice(0,2));for(const id of ids)g.groups.push([id]);}
  // With five players, pairing twice leaves three eligible entries, never fewer.
  bots();onChange();
 }
 function pool(ids){return ids.flatMap(id=>player(id).hand)}
 function submit(id,selection){
  if(g.phase!=='submit')fail('Submission phase ended.',409);
  const ids=group(id);if(!ids||!player(id))fail('Contestants only.',403);
  const key=ids[0];if(g.submissions[key])fail('Already submitted.',409);
  if(ids.length>1&&id!==key)fail('Only the randomly chosen pair captain can lock the answer.',403);
  if(!Array.isArray(selection)||selection.length!==g.blanks||new Set(selection).size!==selection.length||selection.some(x=>!Number.isInteger(x)||!pool(ids).some(c=>c.id===x)))fail('Choose the required number of cards from your hand.');
  g.submissions[key]={owners:ids.slice(),cards:selection.map(x=>pool(ids).find(c=>c.id===x))};
  if(g.groups.every(x=>g.submissions[x[0]]))beginVote();
 }
 function beginVote(){
  g.entries=shuffle(Object.values(g.submissions)).map((x,i)=>({...x,id:i}));g.phase='vote';g.serial++;
  if(!g.entries.length){score();return;}
 }
 function vote(id,entry){
  if(g.phase!=='vote')fail('Voting phase ended.',409);
  if(!player(id))fail('Contestants only.',403);
  if(Object.hasOwn(g.votes,id))fail('Already voted.',409);
  if(!Number.isInteger(entry)||!g.entries.some(e=>e.id===entry&&!e.owners.includes(id)))fail('Choose someone else’s answer.');
  g.votes[id]=entry;if(g.players.every(p=>Object.hasOwn(g.votes,p.id)||!g.entries.some(e=>!e.owners.includes(p.id))))score();
 }
 function score(){
  if(g.phase!=='vote')return;
  for(const e of g.entries){e.count=Object.values(g.votes).filter(v=>v===e.id).length;for(const id of e.owners)player(id).votes+=e.count;}
  const max=Math.max(0,...g.entries.map(e=>e.count));g.winners=max?g.entries.filter(e=>e.count===max).flatMap(e=>e.owners):[];
  for(const id of g.winners)player(id).score++;
  for(const e of g.entries)for(const card of e.cards){for(const p of g.players)p.hand=p.hand.filter(c=>c.id!==card.id);g.discard.push(card);}
  for(const p of g.players)while(p.hand.length<g.hand){const c=draw();if(!c)fail('Deck exhausted');p.hand.push(c)}
  g.phase='result';g.serial++;
  if((g.mode==='rounds'&&g.round>=g.limit)||(g.mode==='target'&&g.players.some(p=>p.score>=g.limit))){
   g.done=true;const best=Math.max(...g.players.map(p=>p.score));const winners=best?g.players.filter(p=>p.score===best):[];
   g.matchWinners=winners.map(p=>p.id);
   onResult({gameId:'stupidity',date:new Date().toISOString(),winningPlayers:winners.map(({name,avatar,bot})=>({name,avatar,bot})),winnerIds:g.matchWinners,players:g.players.map(({id,name,avatar,bot,score,votes})=>({id,name,avatar,bot,score,stats:{roundWins:score,votesReceived:votes}}))});
  }
 }
 function bots(){
  if(!g)return;
  if(g.phase==='submit')for(const ids of g.groups){if(g.phase!=='submit')break;if(!g.submissions[ids[0]]&&player(ids[0]).bot)submit(ids[0],shuffle(pool(ids)).slice(0,g.blanks).map(c=>c.id));}
  if(g.phase==='vote')for(const p of g.players){if(g.phase!=='vote')break;if(p.bot&&!Object.hasOwn(g.votes,p.id)){let e=shuffle(g.entries.filter(e=>!e.owners.includes(p.id)))[0];if(e)vote(p.id,e.id)}}
 }
 function command(m,d){
  if(!g||d.matchId!==g.id||d.serial!==g.serial||d.phase!==g.phase)fail('This round changed. Try again.',409);
  if(d.type==='return'){if(m.role!=='host')fail('Host only.',403);g=null;onChange();return;}
  if(d.type==='submit')submit(m.id,d.value);
  else if(d.type==='vote')vote(m.id,d.value);
  else if(d.type==='advance'){if(m.role!=='host')fail('Host only.',403);if(g.phase==='submit'){if(Object.keys(g.submissions).length<2)fail('At least two submissions are needed.');beginVote();}else if(g.phase==='vote')score();else if(g.phase==='result'&&!g.done)next();else fail('Cannot advance.');}
  else fail('Unknown command.');
  bots();onChange();
 }
 function view(m,hasTV=false){
  if(!g)return null;
  let p=player(m.id),ids=p?group(p.id):[],host=m.role==='host',main=m.role==='tv'||(host&&!hasTV),result=g.phase==='result';
  let title='<section class="panel" style="background:#22202b;border-color:#665580"><div class="eyebrow">CARDS OF STUPIDITY · '+esc(bank[g.pack].name)+' · ROUND '+g.round+(g.mode==='rounds'?' / '+g.limit:' · FIRST TO '+g.limit)+'</div><h1 style="margin:14px 0;font-size:clamp(24px,4vw,46px)">'+esc(g.question)+'</h1>';
  let board='';
  if(main){if(g.phase==='submit')board='<p>'+Object.keys(g.submissions).length+' / '+g.groups.length+' answers locked</p>';
   else board='<div class="stack">'+g.entries.map(e=>'<div class="panel" style="background:#f4f2fa;color:#191722"><strong>'+e.cards.map((c,i)=>(e.cards.length>1?(i+1)+'. ':'')+esc(c.text)).join(' · ')+'</strong>'+(result?'<p>'+e.count+' votes · '+e.owners.map(id=>esc(player(id).name)).join(' &amp; ')+'</p>':'')+'</div>').join('')+'</div>';
   if(result)board+='<h2 style="margin-top:16px">'+(g.winners.length?esc(g.winners.map(id=>player(id).name).join(' & '))+' win!':'No votes · no points')+'</h2>'+(g.done?'<h2>Game over · '+esc(g.matchWinners.map(id=>player(id).name).join(' & ')||'No winner')+'</h2>':'');
   board+='<div class="panel">'+g.players.map(x=>'<div class="row"><span>'+esc(x.avatar)+' '+esc(x.name)+'</span><strong>'+x.score+'</strong></div>').join('')+'</div>';
  }
  let phone='';
  if(p&&g.phase==='submit'){
   let locked=g.submissions[ids[0]];
   phone=locked?'<p>Answer locked. Waiting for everyone else.</p>': '<p>'+ (ids.length>1?'Partners in Crime · '+esc(ids.map(id=>player(id).name).join(' & '))+' · '+esc(player(ids[0]).name)+' locks the answer. Discuss together.':'Choose '+g.blanks+' card'+(g.blanks===1?'':'s')+'.')+'</p><div class="stack">'+pool(ids).map(c=>'<button class="btn secondary" data-cos-card="'+c.id+'" '+(ids[0]!==m.id?'disabled':'')+' onclick="cosPick(this,'+c.id+','+g.blanks+')" style="text-align:left;min-height:54px;background:#f4f2fa;color:#191722">'+esc(c.text)+'</button>').join('')+'</div>'+(ids[0]===m.id?'<button class="btn" id="cosSubmit" disabled onclick="cosSubmit()">Lock answer</button>':'');
  }else if(p&&g.phase==='vote'){
   phone=Object.hasOwn(g.votes,m.id)?'<p>Vote locked. Waiting for everyone else.</p>':'<p>Vote for the funniest answer.</p><div class="stack">'+g.entries.map(e=>'<button class="btn secondary" '+(e.owners.includes(m.id)?'disabled':'')+' onclick="cosVote('+e.id+')" style="text-align:left">'+e.cards.map(c=>esc(c.text)).join(' · ')+(e.owners.includes(m.id)?' · Your answer':'')+'</button>').join('')+'</div>';
  }else if(p&&result){phone='<h2>'+ (g.winners.includes(m.id)?'You won this round!':'Round complete')+'</h2><p>'+p.score+' round wins · '+p.votes+' total votes</p>'+(g.done?'<p>Game over · '+esc(g.matchWinners.map(id=>player(id).name).join(' & ')||'No winner')+'</p>':'');}
  if(host)phone+='<div class="actions" style="margin-top:14px">'+(!g.done?'<button class="btn secondary" onclick="cosAdvance()">'+(result?'Next round':'Close '+(g.phase==='submit'?'submissions':'voting'))+'</button>':'')+'<button class="chip" onclick="lanReturn()">Return to lobby</button></div>';
  if(!main&&!phone)phone='<p>Watch the TV for the shared results.</p>';
  return {gameId:'stupidity',id:g.id,phase:g.phase,serial:g.serial,round:g.round,finaleIndex:-1,deadline:0,html:title+board+phone+'</section>',playerIndex:g.players.findIndex(x=>x.id===m.id),mainScreen:main,cueSeq:0,cues:[],settings:{sound:false,music:false,voice:false,animations:true,keepAwake:true},done:g.done};
 }
 return {start,command,view,active:()=>!!g,stop:()=>{g=null},testState:()=>g};
}
if(typeof module==='object'&&module.exports){
 const {randomBytes}=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
 module.exports={createCardsEngine:options=>{let bank=demo;if(process.env.COS_FULL_PACKS==='1')bank=JSON.parse(fs.readFileSync(path.join(__dirname,'cos-private-packs.json'),'utf8'));return createCardsEngine({...options,bank,idFactory:()=>randomBytes(12).toString('hex')});}};
}else root.createDemoCardsEngine=options=>createCardsEngine({...options,bank:demo});
})(typeof globalThis!=='undefined'?globalThis:this);
