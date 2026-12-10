/* Avalie's Adventure: isolated rules prototype. Board geometry and original jumps provisional. */
(function(root){const api=(function adventureFactory(){
 const boards={
 classic:{name:"Rainbow Classic",size:48,shape:"square",rainbows:[5,11,13,15,22,25,30,36,42,45],jumps:{4:28,14:31,41:18,44:17},provisional:true},
 demon:{name:"Demon Hunters",size:61,shape:"hexagon",rainbows:[5,10,16,21,27,33,39,45,51,57],jumps:{9:19,24:36,43:54,31:20,48:37,59:49}},
 capybara:{name:"Capybara Paradise",size:37,shape:"circle",rainbows:[5,10,15,20,25,30,34],jumps:{9:16,18:12,22:29,28:21,32:36,35:27}},
 unicorn:{name:"Pineapple Sponge",size:91,shape:"flower",rainbows:[5,12,17,23,29,35,41,47,53,59,65,71,77,83,87],jumps:{10:20,21:14,25:35,40:30,44:54,58:49,62:73,75:64,79:87,89:80}},
 duck:{name:"Duck Splash!",size:25,shape:"triangle",rainbows:[5,9,13,17,22],jumps:{4:11,12:6,15:21,23:16}}
 };
 const worldSizes={classic:{small:35,medium:48,large:63},capybara:{small:19,medium:37,large:61},demon:{small:37,medium:61,large:91},unicorn:{small:61,medium:91,large:127},duck:{small:25,medium:36,large:49}};
 const defaultSize=board=>board==='duck'?'small':'medium';
 function generateBoard(board,size=defaultSize(board),rainbowPercent=null,treats=true,rng=Math.random){
  if(!boards[board]||!Object.hasOwn(worldSizes[board],size))throw Error('Invalid world size');
  const N=worldSizes[board][size],used=new Set(),jumps={};
  const shuffle=a=>{for(let j=a.length-1;j>0;j--){const k=Math.min(j,Math.floor(rng()*(j+1)));[a[j],a[k]]=[a[k],a[j]]}return a};
  const range=(a,b)=>Array.from({length:Math.max(0,b-a+1)},(_,j)=>a+j);
  const maxJump=Math.max(3,Math.floor(N*.25)),count=N<=36?2:N<=60?3:N<=90?4:5,available=N-4;
  for(let band=0;band<count;band++){const lo=3+Math.floor(band*available/count),hi=2+Math.floor((band+1)*available/count);
   const pairs=[];for(let a=lo;a<=hi;a++)for(let b=a+3;b<=Math.min(hi,a+maxJump);b++)pairs.push([a,b]);
   const shuffled=shuffle(pairs);let chosen=null;
   for(const ladder of shuffled){const snake=shuffled.find(p=>p[1]>=Math.max(5,Math.ceil(N*.2))&&p.every(n=>!ladder.includes(n)));if(snake){chosen=[ladder,snake];break}}
   if(!chosen)throw Error('No valid special tile placement');
   const [[a,b],[c,d]]=chosen;jumps[a]=b;jumps[d]=c;[a,b,c,d].forEach(n=>used.add(n));
  }
  const free=shuffle(range(3,N-2).filter(n=>!used.has(n))),goldSpace=free.shift(),treatSpace=treats?free.shift():null;
  const pct=rainbowPercent==null?null:Math.max(0,Math.min(30,Number.isFinite(+rainbowPercent)?+rainbowPercent:100/7)),rainbows=[];
  return {...boards[board],size:N,sizeName:size,procedural:true,magicWheel:true,rainbowPercent:pct,jumps,rainbows,goldSpace,treatSpace};
 }
 const boardTreats={"classic":{"label":"Chocolate","emoji":"🍫"},"capybara":{"label":"Watermelon","emoji":"🍉"},"demon":{"label":"Popcorn","emoji":"🍿"},"duck":{"label":"Gummy bears","emoji":"🍬"},"unicorn":{"label":"Krabby Patty","emoji":"🍔"}};
 const cards=[
 ["forward3","Lucky Three","Move forward 3 spaces",7],["forward5","High Five","Move forward 5 spaces",5],["forward7","Lucky Seven","Move forward 7 spaces",3],["back3","Wrong Way","Move back 3 spaces",6],["back5","Bad Luck","Move back 5 spaces",4],["back10","Disaster","Move back 10 spaces",2],["express","Rainbow Express","Move to the next rainbow space",3],["previous","Take Me Back","Return to your previous position",3],["catchup","Catch Up","Move to the player immediately ahead",3],["follow","Follow the Leader","Move up to five spaces behind the leader",2],
 ["again","Encore","Roll again immediately",5],["doubleDice","Double Dice","Roll two dice next turn",5],["tripleDice","Triple Dice","Roll three dice next turn",1],["double","Double Trouble","Double your next roll",3],["half","Half Measures","Halve your next roll",4],["six","Guaranteed Six","Your next roll is a six",3],["one","Unlucky One","Your next roll is a one",4],["boost","Lucky Boost","Add three to your next roll",4],["deduct","Dice Thief","Roll a dice and deduct it from the next player's next roll",3],["copy","Copycat","Choose a player to copy their next roll",3],["opposite","Opposites","Your next die becomes seven minus its value",3],["reroll","Second Chance","Reroll your next low die once",3],
 ["swap","Switcheroo","Swap positions with another player",3],["randomSwap","Random Swap","Swap with a random player",2],["start","Back to Start","Choose a player to return to the start",1],["bothBack","Double Disaster","Both you and a chosen player move back five",2],["help","Helping Hand","Choose a player to move forward five",3],["sabotage","Sabotage","Choose a player to move back five",3],["freeze","Frozen","Choose a player to miss a turn",2],["friends","Best Friends","Both you and a chosen player move forward four",3],["all","Everybody Dance","Everyone moves forward three",2],["chaos","Absolute Chaos","Shuffle active positions",1],["reverse","Reverse Order","Reverse the playing order",2],["race","Race Together","You and a chosen player spin separately, then both move by the combined total",2],
 ["shield","Invisible Shield","Block the next hostile prank aimed at you",3],["escape","Welly Boots","Avoid your next board setback, then lose the boots",3],["sleep","Sleepy Head","Miss your next turn",4],["jackpot","Jackpot","Roll two dice immediately",2],["nothing","Absolutely Nothing","Nothing happens",4],["forward2","Little Leap","Move forward two spaces",5],["back2","Tiny Trouble","Move back two spaces",5],["boost2","Extra Energy","Add two to your next roll",4],["sixParty","Six Appeal","Add three extra sixes to your spinner for up to two turns, or until you get a six",4],["highWheel","High Rollers","Only 4, 5 and 6 are possible on your next numbered move",4],["lowWheel","Little Numbers","Only 1, 2 and 3 next turn",4],["evenWheel","Even Stevens","Only 2, 4 and 6 next turn",4],["oddWheel","Odd One Out","Only 1, 3 and 5 next turn",4],["weightBoost","Lucky Number","One lucky number is more likely for your next two movement turns.",2]];
 const prankCards=[
 ["prankBack","Orange Peel","Choose a player to slip back three spaces",5],
 ["prankDeduct","Sticky Paws","Choose a player to lose two spaces from their next numbered spin",5],
 ["prankLow","Tiny Steps","Choose a player whose next numbered spin is capped at three",4],
 ["prankLock","Magic Muddle","Choose a player who cannot get rainbow or prank magic on their next turn",4],
 ["prankSkip","Snack Break","Choose a player to miss their next turn",2],
 ["prankStrip","Orange Thief","Choose a player to lose one helpful movement effect",3],
 ["prankSwap","Cheeky Switch","Swap places with a player ahead of you",2],["prankStart","Back to Start","Send a chosen player back to the start",1],["prankHalf","Half Measures","Halve a chosen player’s next numbered movement",4],["prankOne","Unlucky One","Fix a chosen player’s next numbered spin at one",3],["prankBackFive","Muddy Mess","Send a player back five spaces",3],["prankRainbow","Rainbow Robber","Steal the Rainbow Player colours",2],["prankFlip","Topsy Turvy","Turn a player and their screen upside down for the rest of the game",2],["prankClothes","Fashion Disaster","Change a chosen capybara’s hat and scarf colours",4],["prankTreat","Watermelon Bandit","Steal the board watermelon, or travel to its tile if unclaimed",2]
 ];
 const hostileRainbow=new Set(["deduct","swap","randomSwap","start","bothBack","sabotage","freeze","chaos","back2","back3","back5","back10","previous","half","one","sleep","opposite"]);
 const helpfulKeys=["boost","extraSixes","sixWeight","highWheel","evenWheel","dice","escape","copy"];
 function helpfulEffect(k,v){return helpfulKeys.includes(k)||/^weight[1-6]$/.test(k)&&v>0||k==="mult"&&v>1||k==="fixed"&&v>3}
 const cardPool=[...cards,...prankCards];
 const cardFor=(id,board='capybara')=>{const c=cardPool.find(c=>c[0]===id);if(!c)return c;if(id==='sixParty'&&board!=='capybara')return [c[0],c[1],'A much better chance of moving six spaces for up to two turns, or until you get a six',c[3]];return c};
 const isPrank=id=>prankCards.some(c=>c[0]===id);
 const rarity=id=>{const w=cardFor(id)?.[3]||5;return w===1?"Legendary":w<=2?"Rare":w<=4?"Uncommon":"Common"};
 const outfitColours=["teal","pink","blue","green","orange","red","ginger","yellow","brown","lime","navy","white","black","peach","grey","purple"].map(x=>"colour:"+x);
 // The displayed sector sizes and server probability use identical weights.
 function wheelFor(e={},pct=null,sequence=null,pranks=false){
  const first=!sequence?.numericUsed,locked=!!(e.highWheel||e.lowWheel||e.evenWheel||e.oddWheel)||!!(first&&(e.fixed||e.prankOne))||!!e.prankLock;
  const numbers=first&&e.prankOne?[1]:first&&e.fixed?[e.fixed]:e.highWheel?[4,5,6]:e.lowWheel?[1,2,3]:e.evenWheel?[2,4,6]:e.oddWheel?[1,3,5]:[1,2,3,4,5,6];
  if(e.extraSixes&&!locked){for(const face of [1,2,4].slice(0,Math.min(3,e.extraSixes))){const at=numbers.indexOf(face);if(at>=0)numbers.splice(at+1,0,6)}}
  const equal=pct==null,p=locked?0:equal?null:Math.max(0,Math.min(30,pct||0));
  const wedges=numbers.map(raw=>{
   let n=first&&(e.fixed||e.prankOne)?raw:first&&e.opposite?7-raw:raw;
   n=Math.max(0,Math.ceil(n*(e.mult||1))+(first?((e.boost||0)-(e.deduct||0)-(e.prankDeduct||0)):0));if(first&&e.prankLow)n=Math.min(3,n);if(first&&e.prankHalf)n=Math.ceil(n/2);if(first&&e.prankOne)n=1;
   return {kind:'number',raw,value:n,weight:(equal?100:100-p)*(n===6&&e.sixWeight?(e.sixWeight===4?4:1.3):1)*(1+(e["weight"+raw]||0)/100)};
  });
  if(equal&&!locked)wedges.push({kind:'rainbow',value:0,weight:100});else if(p)wedges.push({kind:'rainbow',value:0,weight:wedges.reduce((sum,w)=>sum+w.weight,0)*p/(100-p)});
  if(pranks&&!locked){const afterThree=wedges.findIndex(w=>w.kind==='number'&&w.raw===4);wedges.splice(afterThree<0?3:afterThree,0,{kind:'prank',value:0,weight:equal?100:wedges.filter(w=>w.kind==='number').reduce((n,w)=>n+w.weight,0)/6});}
  return wedges;
 }
 const movementTypes={classic:'dice',demon:'reels',capybara:'spinner',unicorn:'scratch',duck:'stopper'};
 // Non-spinner presentations use authoritative outcomes, never client-supplied values.
 function shellOptions(wheel,rng=Math.random){const equal=wheel.every(w=>w.weight===wheel[0].weight),items=equal&&wheel.length<=9?wheel.map((w,i)=>({...w,index:i})):[];while(items.length<9)items.push(pickWedge(wheel,rng));for(let i=8;i>0;i--){const j=Math.min(i,Math.floor(rng()*(i+1)));[items[i],items[j]]=[items[j],items[i]]}return items;}
 function movementDraw(board,wheel,rng=Math.random,choice=null,hiddenShells=null){
  const kind=movementTypes[board],pick=()=>pickWedge(wheel,rng),number=wheel.filter(w=>w.kind==='number'),magic=wheel.filter(w=>w.kind!=='number');
  const result=()=>{const w=pick();return {wedge:w,mechanic:kind}};
  if(kind==='shells'){const selected=Number.isInteger(choice)&&choice>=0&&choice<9?choice:Math.floor(rng()*9);const w=(hiddenShells||shellOptions(wheel,rng))[selected];return {wedge:w,mechanic:kind,shell:selected};}
  if(kind!=='reels')return result();
  // Independent numeric reels and a dedicated magic reel.
  const enabled=magic.map(w=>w.kind),p=.125;
  const reels=Array.from({length:3},()=>{const r=rng();return r<.40?'0':r<.75?'1':'2'});
  let magicDraw=rng();const matched=enabled.find(k=>(magicDraw-=p)<0);
  const raw=reels.reduce((a,x)=>a+Number(x),0);reels.push(matched||'none');
  const standard=number.length===6&&number.every((w,i)=>w.raw===i+1&&w.value===w.raw&&w.weight===number[0].weight);
  let n;if(standard)n=raw;else if(raw===0)n=number.length===1?number[0].value:number[0].raw===1?Math.max(0,number[0].value-1):pickWedge(number,rng).value;else{const candidates=number.filter(w=>w.raw===raw);n=(candidates.length===1&&number.length===6&&number.every(w=>w.weight===number[0].weight)?candidates[0]:pickWedge(number,rng)).value;}
  const base=matched?magic.find(w=>w.kind===matched):number.find(w=>w.raw===raw)||number[0];
  return {wedge:{...base,index:wheel.indexOf(base),raw,value:n},mechanic:kind,reels,move:n};
 }
 function wheelAngle(wheel,index){const sum=wheel.reduce((n,w)=>n+w.weight,0);return ((-(wheel.slice(0,index).reduce((n,w)=>n+w.weight,0)+wheel[index].weight/2-wheel[0].weight/2)*360/sum)%360+360)%360}
 function wheelModified(e={}){return ['extraSixes','sixWeight','highWheel','fixed','mult','boost','deduct','opposite','dice','prankDeduct','prankLow','prankLock','prankHalf','prankOne','lowWheel','evenWheel','oddWheel'].some(k=>!!e[k])||Object.keys(e).some(k=>/^weight[1-6]$/.test(k)&&e[k]>0)}
 function pickWedge(wheel,rng=Math.random){let n=Math.max(0,Math.min(1-Number.EPSILON,rng()))*wheel.reduce((sum,w)=>sum+w.weight,0);let index=wheel.findIndex(w=>(n-=w.weight)<0);if(index<0)index=wheel.length-1;return {index,...wheel[index]}}
 const targets=new Set(["copy","swap","start","bothBack","help","sabotage","freeze","friends","race",...prankCards.map(c=>c[0])]);
 function wheelLanding(wheel,index,revision){const center=wheelAngle(wheel,index),arc=360*wheel[index].weight/wheel.reduce((n,w)=>n+w.weight,0);const hash=Math.imul((revision+1)^0x9e3779b9,0x85ebca6b)^Math.imul(index+1,0xc2b2ae35);const fraction=((hash>>>0)%10001)/10000;const edge=(hash>>>0)%20===0,offset=edge?(fraction<.5?-1:1)*(arc/2-Math.min(2.5,arc*.08)):(fraction-.5)*arc*.84;return {angle:((center+offset)%360+360)%360,offset,arc}}
 function jumpOptions(b,from){const dest=b.jumps[from];if(!b.magicWheel||dest==null)return dest==null?[]:[dest];const direction=Math.sign(dest-from),max=Math.max(3,Math.floor(b.size*.25)),blocked=new Set([...Object.keys(b.jumps).map(Number),b.goldSpace,b.treatSpace]);const options=[];for(let n=dest-2;n<=dest+2;n++)if(n>=3&&n<=b.size-2&&!blocked.has(n)&&Math.sign(n-from)===direction&&Math.abs(n-from)>=3&&Math.abs(n-from)<=max)options.push(n);return options.length?options:[]}
 function openingLines(v){const b=v.b,labels={classic:['Snakes','Ladders'],demon:['Demon attacks','Portals'],capybara:['Mudslides','River rides'],unicorn:['Jellyfish stings','Bubble rides'],duck:['Whirlpools','Water slides']}[v.board],spoken=ns=>ns.length<=2?ns.join(' and '):ns.slice(0,-1).join(', ')+' and '+ns.at(-1),up=Object.entries(b.jumps).filter(([a,z])=>z>+a).map(([a])=>a),down=Object.entries(b.jumps).filter(([a,z])=>z<+a).map(([a])=>a);return [{key:'gold',tiles:[v.golden.space],text:'The Golden Tile is on space '+v.golden.space+'.'},...(b.treatSpace?[{key:'treat',tiles:[b.treatSpace],text:boardTreats[v.board].label+' is on space '+b.treatSpace+'.'}]:[]),{key:'down',tiles:down,text:labels[0]+' are on spaces '+spoken(down)+'.'},{key:'up',tiles:up,text:labels[1]+' are on spaces '+spoken(up)+'.'}]}
 function create({board="classic",players,rng=Math.random,treats=true,exactFinish=false,demo=false,saved=null,procedural=false,size=defaultSize(board),rainbowPercent=null,pranks=rainbowPercent==null,rainbows=true,endMode="first"}={}){
  if(!boards[board]||!Array.isArray(players)||players.length<2||players.length>8||new Set(players.map(p=>p.id)).size!==players.length||players.some(p=>!p.id))throw Error("Invalid board or roster");
  if(saved)saved=JSON.parse(JSON.stringify(saved));endMode=saved?.endMode==="all"||!saved&&endMode==="all"?"all":"first";
  const b=saved?.boardLayout||(!saved&&procedural?{...generateBoard(board,size,rainbows?rainbowPercent:0,treats,rng),rainbowsEnabled:rainbows!==false,pranks:!!pranks}:boards[board]),rand=n=>Math.min(n-1,Math.floor(rng()*n)),die=()=>1+rand(6),ps=players.map(p=>({id:p.id,name:p.name,avatar:p.avatar,bot:!!p.bot||!!demo,pos:0,arrivedAt:0,luckTurns:{},effects:{},rolls:0,treats:0,stats:{distance:0,forward:0,backward:0,ladders:0,snakes:0,ladderSpaces:0,snakeSpaces:0,rainbows:0,chains:0,chocolates:0,skips:0,overshoots:0}})); let arrivalClock=0,turn=rand(ps.length),starter=ps[turn].id,dir=1,phase="roll",podium=[],events=[],pending=null,previous=0,extra=0,revision=0,cardActor=null,rainbowQueue=[],bonusRolls=[],spinSequence=null,wheelRest=0,treatClaimed=null,race=null,shellPlan=null,duckPlan=null;const golden={space:b.goldSpace??1+rand(b.size-1),claimedBy:null,bonus:null};
  const active=()=>ps.filter(p=>!podium.includes(p.id)), actor=()=>cardActor||ps[turn], others=()=>active().filter(p=>p!==actor());
  const eligibleTargets=k=>others().filter(q=>(k!=='prankSwap'||q.pos>actor().pos)&&(k!=='prankBack'||q.pos>0)&&(k!=='prankStrip'||Object.entries(q.effects).some(([key,value])=>helpfulEffect(key,value)))&&(k!=='prankSkip'||!q.effects.prankSkip&&!q.effects.skip)&&(k!=='prankDeduct'||!q.effects.prankDeduct)&&(k!=='prankLow'||!q.effects.prankLow)&&(k!=='prankLock'||!q.effects.prankLock)&&(k!=='prankStart'&&k!=='prankBackFive'||q.pos>0)&&(k!=='prankRainbow'||q.id===starter)&&(k!=='prankFlip'||!q.effects.upsideDown)&&(k!=='prankHalf'||!q.effects.prankHalf)&&(k!=='prankOne'||!q.effects.prankOne)&&(k!=='prankTreat'||q.id===treatClaimed));
  function emit(type,detail={}){events.push({type,...detail});const p=ps.find(x=>x.id===detail.id);if(!p)return;const s=p.stats;if(type==="move"){const d=detail.to-detail.from;s.distance+=Math.abs(d);s.forward+=Math.max(0,d);s.backward+=Math.max(0,-d)}else if(type==="jump"){if(detail.to>detail.from){s.ladders++;s.ladderSpaces+=detail.to-detail.from}else{s.snakes++;s.snakeSpaces+=detail.from-detail.to}}else if(type==="card"){if(detail.prank)s.pranks=(s.pranks||0)+1;else {s.rainbows++;if(detail.chain)s.chains++}}else if(type==="treat"&&!detail.winner)s.chocolates++;else if(type==="skip")s.skips++;else if(type==="overshoot")s.overshoots++}
  function clearEffect(p,k){delete p.effects[k];if(p.luckTurns)delete p.luckTurns[k];emit("effect",{id:p.id,key:k,value:null})}
  function block(p,k="shield"){if(p.effects[k]){clearEffect(p,k);emit("blocked",{id:p.id,protection:k});return true}return false}
  function move(p,to,landing=false){if(phase==="done"||podium.includes(p.id))return;const from=p.pos;if(exactFinish&&to>b.size){emit("overshoot",{id:p.id,from,attempted:to,remaining:b.size-from});return}p.pos=Math.max(0,Math.min(b.size,to));if(p.pos!==from)p.arrivedAt=++arrivalClock;emit("move",{id:p.id,from,to:p.pos});if(from!==p.pos&&p.pos===golden.space&&golden.claimedBy===null){golden.claimedBy=p.id;golden.bonus=b.procedural?[50,50,75,75,100,100,100,150,150,200][rand(10)]:0;emit("golden",{id:p.id,space:p.pos,reward:b.procedural?"cash":"cosmetic",amount:golden.bonus,demo:!!demo||p.bot,previewOnly:!b.procedural})}if(p.pos===b.size){podium.push(p.id);emit("finish",{id:p.id,rank:podium.length});if(podium.length===1&&treats){p.treats++;emit("treat",{id:p.id,winner:true})}if(podium.length>=(endMode==="all"?ps.length:1)){phase="done";pending=null;}return}if(landing&&p.pos===(b.procedural?b.treatSpace:7)&&treats&&treatClaimed===null){treatClaimed=p.id;p.treats++;emit("treat",{id:p.id,winner:false,space:p.pos})}}
  function advance(){if(phase==="done")return;spinSequence=null;extra=0;pending=null;cardActor=null;rainbowQueue=[];bonusRolls=[];do{turn=(turn+dir+ps.length)%ps.length}while(podium.includes(actor().id));phase="roll";emit("turn",{id:actor().id})}
  function effect(p,k,v=1){p.effects[k]=v;emit('effect',{id:p.id,key:k,value:v})}
  function grantLuck(p,k,v){p.luckTurns={...(p.luckTurns||{}),[k]:2};effect(p,k,v)}
  function consumeLuck(p){for(const k of Object.keys(p.luckTurns||{})){if(!p.effects[k]){delete p.luckTurns[k];continue}if(--p.luckTurns[k]<=0)clearEffect(p,k)}}
  function draw(prank=false){const pool=prank?prankCards.filter(c=>c[0]!=="prankRainbow"&&(c[0]!=="prankTreat"||treats&&b.treatSpace&&treatClaimed!==actor().id)&&(c[0]==="prankTreat"&&!treatClaimed||eligibleTargets(c[0]).length)):cards.filter(c=>!hostileRainbow.has(c[0])&&(b.magicWheel?!["express","reroll","jackpot"].includes(c[0]):!["sixParty","highWheel","sixWeight"].includes(c[0])));const total=pool.reduce((n,c)=>n+c[3],0);if(!total)return null;let n=rand(total);return pool.find(c=>(n-=c[3])<0)}
  function queueRainbow(p,space,chain=true){if(b.rainbowsEnabled!==false&&!podium.includes(p.id)&&b.rainbows.includes(space))rainbowQueue.push({p,space,chain})}
  function drainRainbow(){
   if(phase==="done")return;
   pending=null;
   while(rainbowQueue.length){
    const {p,space,chain,prank=false}=rainbowQueue.shift();if(podium.includes(p.id))continue;
    cardActor=p;const c=draw(prank);if(!c){emit("noTarget",{id:p.id,prank});continue}emit("card",{id:p.id,space,chain,prank,card:cardFor(c[0],board).slice(0,3)});
    if(c[0]==="prankTreat"&&!treatClaimed){resolve(c[0]);if(phase==="done"||race)return;continue}if(targets.has(c[0])){if(eligibleTargets(c[0]).length){pending=c[0];phase="target";return}emit("noTarget",{id:p.id,prank});continue}
    resolve(c[0]);if(phase==="done")return;
   }
   while(bonusRolls.length){const p=bonusRolls.shift();if(podium.includes(p.id))continue;cardActor=p;phase="roll";emit("turn",{id:p.id,bonus:true});return}
   advance();
  }
  function land(p,changed){if(phase==="done")return;if(!podium.includes(p.id)&&changed){if(b.jumps[p.pos]!=null){let options=jumpOptions(b,p.pos),dest=options.length===1?options[0]:options.length?options[rand(options.length)]:null;const direction=Math.sign(b.jumps[p.pos]-p.pos);if(dest!==null&&direction!==0&&Math.sign(dest-p.pos)===direction&&(direction>0||!block(p,"escape"))){let from=p.pos;move(p,dest);if(p.pos===dest)emit("jump",{id:p.id,from,to:dest,direction:dest>from?"up":"down"})}}else queueRainbow(p,p.pos,false)}drainRainbow()}
  function resolve(k,t){const p=actor(),o=others(),eventStart=events.length;let m=(n)=>move(p,p.pos+n);if(isPrank(k)&&t){emit("prankTarget",{id:t.id,by:p.id,card:k});if(block(t))return;}switch(k){
   case "forward2":m(2);break;case "forward3":m(3);break;case "forward5":m(5);break;case "forward7":m(7);break;case "back2":m(-2);break;case "back3":m(-3);break;case "back5":m(-5);break;case "back10":m(-10);break;
   case "express":move(p,b.rainbows.find(x=>x>p.pos)??p.pos);break;case "previous":move(p,previous);break;case "catchup":move(p,Math.min(...o.filter(x=>x.pos>p.pos).map(x=>x.pos),p.pos+b.size)===p.pos+b.size?p.pos:Math.min(...o.filter(x=>x.pos>p.pos).map(x=>x.pos)));break;case "follow":move(p,Math.max(p.pos,Math.max(...active().map(x=>x.pos))-5));break;
   case "again":if(extra++<2)bonusRolls.push(p);break;
   case "sixWeight":grantLuck(p,"sixWeight",1);break;case "lowWheel":case "evenWheel":case "oddWheel":for(const key of ["highWheel","lowWheel","evenWheel","oddWheel"])if(p.effects[key])clearEffect(p,key);effect(p,k);break;case "weightBoost":{const key="weight"+die();grantLuck(p,key,Math.max(30,p.effects[key]||0));break;}case "sixParty":grantLuck(p,board==='capybara'?'extraSixes':'sixWeight',board==='capybara'?3:4);break;case "highWheel":for(const key of ["lowWheel","evenWheel","oddWheel"])if(p.effects[key])clearEffect(p,key);effect(p,"highWheel");break;case "doubleDice":effect(p,"dice",2);break;case "tripleDice":effect(p,"dice",3);break;case "double":effect(p,"mult",2);break;case "half":effect(p,"mult",.5);break;case "six":effect(p,"fixed",6);break;case "one":effect(p,"fixed",1);break;case "boost":effect(p,"boost",3);break;case "boost2":effect(p,"boost",2);break;case "opposite":effect(p,"opposite");break;case "reroll":effect(p,"reroll");break;
   case "deduct":{let i=ps.indexOf(p);do{i=(i+dir+ps.length)%ps.length}while(podium.includes(ps[i].id));const n=die();if(!block(ps[i]))effect(ps[i],"deduct",n);emit("deduction",{id:ps[i].id,value:n});break}
   case "copy":if(t)effect(p,"copy",t.id);break;
   case "prankBack":if(t)move(t,t.pos-3);break;case "prankDeduct":if(t)effect(t,"prankDeduct",2);break;case "prankLow":if(t)effect(t,"prankLow");break;case "prankLock":if(t)effect(t,"prankLock");break;case "prankSkip":if(t)effect(t,"prankSkip");break;case "prankStrip":if(t){const k=Object.keys(t.effects).find(k=>helpfulEffect(k,t.effects[k]));if(k)clearEffect(t,k)}break;case "prankSwap":if(t){const a=p.pos,z=t.pos;move(p,z);move(t,a)}break;case "prankStart":if(t)move(t,0);break;case "prankBackFive":if(t)move(t,t.pos-5);break;case "prankHalf":if(t)effect(t,"prankHalf");break;case "prankOne":if(t)effect(t,"prankOne");break;case "prankRainbow":if(t){starter=p.id;emit("rainbowStolen",{id:p.id,from:t.id});}break;case "prankFlip":if(t)effect(t,"upsideDown");break;case "prankClothes":if(t){const oldHat=t.effects.hatColour||t.outfit?.hat||'colour:teal',oldScarf=t.effects.scarfColour||t.outfit?.scarf||'colour:teal';const hats=outfitColours.filter(x=>x!==oldHat),scarves=outfitColours.filter(x=>x!==oldScarf);effect(t,"hatColour",hats[rand(hats.length)]);effect(t,"scarfColour",scarves[rand(scarves.length)]);}break;case "prankTreat":if(!treatClaimed){move(p,b.treatSpace,true)}else if(t&&t.id===treatClaimed){t.treats=Math.max(0,t.treats-1);p.treats++;treatClaimed=p.id;emit("treatStolen",{id:p.id,from:t.id});}break;
   case "randomSwap":t=o.length?o[rand(o.length)]:null;case "swap":if(t&&!block(t)){let a=p.pos,z=t.pos;move(p,z);move(t,a)}break;
   case "start":if(t&&!block(t))move(t,0);break;case "bothBack":m(-5);if(t)move(t,t.pos-5);break;case "help":if(t)move(t,t.pos+5);break;case "sabotage":if(t)move(t,t.pos-5);break;case "freeze":if(t&&!block(t))effect(t,"skip");break;case "friends":m(4);if(t&&phase!=="done")move(t,t.pos+4);break;case "all":for(const a of active()){if(phase==="done")break;move(a,a.pos+3)}break;
   case "chaos":{let a=active().filter(x=>!x.effects.shield),v=a.map(x=>x.pos);for(let i=v.length-1;i>0;i--){let j=rand(i+1);[v[i],v[j]]=[v[j],v[i]]}a.forEach((x,i)=>move(x,v[i]));break}
   case "reverse":dir=-dir;break;case "race":if(t){race={ids:[p.id,t.id],values:[]};phase="roll";emit("raceReady",{id:p.id,partner:t.id});return}break;case "shield":effect(p,"shield");break;case "escape":effect(p,"escape");break;case "sleep":effect(p,"skip");break;case "jackpot":m(die()+die());break;
  }if(phase!=="done"){for(const ev of events.slice(eventStart)){if(ev.type==="move"&&ev.from!==ev.to){const q=ps.find(x=>x.id===ev.id);queueRainbow(q,ev.to,true)}}}}
  function privateShells(wheel){if(movementTypes[board]!=='shells')return null;const signature=revision+':'+JSON.stringify(wheel);if(shellPlan?.signature!==signature)shellPlan={signature,items:shellOptions(wheel,rng)};return shellPlan.items;}
  // Duck Splash: the outcome and elimination order stay private until the roll is committed.
  function privateDuck(wheel){if(board!=='duck')return null;const signature=revision+':'+JSON.stringify(wheel);if(duckPlan?.signature!==signature){const wedge=pickWedge(wheel,rng),order=wheel.map((_,i)=>i).filter(i=>i!==wedge.index);for(let i=order.length-1;i>0;i--){const j=rand(i+1);[order[i],order[j]]=[order[j],order[i]]}duckPlan={signature,wedge,order,popped:[]}}return duckPlan;}
  function duckPop(id,rev,step,all=false){if(board!=='duck'||!b.magicWheel||phase!=='roll'||actor().id!==id||revision!==rev||!race&&(actor().effects.skip||actor().effects.prankSkip))return null;const wheel=race?wheelFor({},0):wheelFor(actor().effects,b.rainbowPercent,spinSequence,!!b.pranks),plan=privateDuck(wheel);if(!all&&step!==plan.popped.length)return null;if(all||plan.popped.length+1>=plan.order.length)return {complete:true};plan.popped.push(plan.order[plan.popped.length]);return {complete:false};}
  function drawMovement(wheel,value){const plan=privateDuck(wheel);if(plan){const result={wedge:plan.wedge,mechanic:'stopper'};duckPlan=null;return result}return movementDraw(board,wheel,rng,value?.shell,privateShells(wheel));}
  function magicSpin(p,value){
   const id=p.id,e=p.effects;
   if(!spinSequence)spinSequence={id,count:Math.max(1,Math.min(3,e.dice||1)),done:0,numericUsed:false,raws:[],moves:[],total:0,rainbows:0,pranks:0,modifiers:{...e}};
   const seq=spinSequence,wheel=wheelFor(e,b.rainbowPercent,seq,!!b.pranks),draw=drawMovement(wheel,value),wedge=draw.wedge,fromAngle=wheelRest,modified=wheelModified(e),prankModified=['prankDeduct','prankLow','prankLock','prankHalf','prankOne'].some(k=>!!e[k]);const landing=wheelLanding(wheel,wedge.index,revision);wheelRest=landing.angle;if(board==='unicorn')shellPlan=null;
   const strength=Number.isFinite(value?.strength)?Math.max(0,Math.min(1,value.strength)):.5;
   seq.done++;p.rolls++;
   if(wedge.kind==='rainbow'){seq.rainbows++}else if(wedge.kind==='prank'){seq.pranks=(seq.pranks||0)+1}if(wedge.kind==='number'||draw.mechanic==='reels'||draw.move>0){
    seq.numericUsed=true;seq.raws.push(wedge.raw??draw.move);seq.moves.push(wedge.value);seq.total+=wedge.value;
    if(wedge.raw===6)delete e.extraSixes;if(wedge.value===6)delete e.sixWeight;
    for(const k of ['opposite','fixed','boost','deduct','prankDeduct','prankLow','prankHalf','prankOne'])delete e[k];
   }
   const complete=seq.done>=seq.count;
   emit('roll',{id,dice:wedge.kind==='number'?[wedge.raw]:[],total:complete?seq.total:wedge.value,wheel,wedge,mechanic:draw.mechanic,reels:draw.reels,shell:draw.shell,fromAngle,restAngle:wheelRest,landingOffset:landing.offset,modified,prankModified,spinNumber:seq.done,spinCount:seq.count,complete,runningTotal:seq.total,moves:seq.moves.slice(),strength,modifiers:seq.modifiers});
   if(!complete)return true;
   const total=seq.total,magic=seq.rainbows,prankCount=seq.pranks||0;
   delete e.dice;for(const k of ["highWheel","lowWheel","evenWheel","oddWheel","prankLock"])delete e[k];
   if(seq.numericUsed)for(const k of ['reroll','opposite','fixed','mult','boost','deduct'])delete e[k];
   consumeLuck(p);spinSequence=null;previous=p.pos;const before=p.pos;
   if(total>0)move(p,p.pos+total,true);
   if(phase!=='done'&&total>0)for(const a of active()){if(a.effects.copy===id){delete a.effects.copy;move(a,a.pos+total);if(phase==='done')break}}
   if(phase!=='done'){for(let j=0;j<magic;j++)rainbowQueue.push({p,space:p.pos,chain:false});for(let j=0;j<prankCount;j++)rainbowQueue.push({p,space:p.pos,chain:false,prank:true});land(p,p.pos!==before)}
   return true;
  }
  function command(id,action,value,expectedRevision){if(expectedRevision!==revision||id!==actor().id||phase==="done")return false;if(!(phase==="roll"&&action==="roll"||phase==="target"&&action==="target"&&eligibleTargets(pending).some(p=>p.id===value)))return false;events=[];const priorShellPlan=shellPlan;revision++;if(duckPlan&&board==='duck')duckPlan.signature=duckPlan.signature.replace(/^\d+:/,revision+':');
   if(priorShellPlan&&board==='unicorn')shellPlan={...priorShellPlan,signature:priorShellPlan.signature.replace(/^\d+:/,revision+':')};
   if(action==="target"){duckPlan=null;const key=pending;pending=null;resolve(key,eligibleTargets(key).find(p=>p.id===value));if(!race)drainRainbow();return true}
   if(race){const p=actor(),wheel=wheelFor({},0),draw=drawMovement(wheel,value),wedge=draw.wedge,landing=wheelLanding(wheel,wedge.index,revision),fromAngle=wheelRest;wheelRest=landing.angle;if(board==='unicorn')shellPlan=null;p.rolls++;race.values.push(wedge.value);emit("roll",{id:p.id,dice:[wedge.raw],total:wedge.value,wheel,wedge,mechanic:draw.mechanic,reels:draw.reels,shell:draw.shell,fromAngle,restAngle:wheelRest,landingOffset:landing.offset,spinNumber:1,spinCount:1,complete:true,runningTotal:wedge.value,moves:[wedge.value],strength:Number.isFinite(value?.strength)?Math.max(0,Math.min(1,value.strength)):.5,race:true});if(race.values.length===1){cardActor=ps.find(q=>q.id===race.ids[1]);emit("turn",{id:cardActor.id,race:true});return true}const r=race;race=null;cardActor=ps.find(q=>q.id===r.ids[0]);const total=r.values.reduce((a,b)=>a+b,0);emit("raceTotal",{id:cardActor.id,ids:r.ids,values:r.values,total});for(const rid of r.ids){const q=ps.find(x=>x.id===rid);if(phase==="done")break;move(q,q.pos+total,true);}if(phase!=="done")drainRainbow();return true}
   const p=actor(),e=p.effects;if(e.skip||e.prankSkip){spinSequence=null;duckPlan=null;if(board==='unicorn')shellPlan=null;delete e.skip;delete e.prankSkip;emit("skip",{id});drainRainbow();return true}if(b.magicWheel)return magicSpin(p,value);
   const modifiers={...e};const dice=Array.from({length:e.dice||1},()=>die());let n=dice.reduce((a,b)=>a+b,0);if(e.reroll&&dice.length===1&&n<3){dice[0]=die();n=dice[0]}if(e.opposite&&dice.length===1)n=7-n;if(e.fixed)n=e.fixed;n=Math.max(0,Math.ceil(n*(e.mult||1))+(e.boost||0)-(e.deduct||0));for(const k of ["dice","reroll","opposite","fixed","mult","boost","deduct"])delete e[k];p.rolls++;previous=p.pos;const before=p.pos;emit("roll",{id,dice,total:n,modifiers});move(p,p.pos+n,n>0);
   if(phase!=="done")for(const a of active()){if(a.effects.copy===p.id){delete a.effects.copy;const from=a.pos;move(a,a.pos+n);if(a.pos!==from)queueRainbow(a,a.pos,true);if(phase==="done")break}}
   if(phase!=="done")land(p,p.pos!==before);return true}
  const view=()=>{if(movementTypes[board]==='shells'&&phase==='roll'&&b.magicWheel)privateShells(race?wheelFor({},0):wheelFor(actor().effects,b.rainbowPercent,spinSequence,!!b.pranks));return JSON.parse(JSON.stringify({gameId:"avalie",board,b,exactFinish,endMode,golden,treatClaimed,players:ps,spinSequence,wheelRest,race,duckPopped:board==='duck'&&phase==='roll'&&duckPlan?.signature.startsWith(revision+':')?duckPlan.popped:[],wheel:b.magicWheel&&phase==="roll"?(race?wheelFor({},0):wheelFor(actor().effects,b.rainbowPercent,spinSequence,!!b.pranks)):null,actor:actor().id,turnOrder:phase==='done'?[]:[actor().id,...Array.from({length:ps.length},(_,i)=>ps[(turn+dir*(i+1)+ps.length)%ps.length]).filter(p=>p.id!==actor().id&&!podium.includes(p.id)).map(p=>p.id)],nextActor:phase==='done'?null:Array.from({length:ps.length-1},(_,i)=>ps[(turn+dir*(i+1)+ps.length)%ps.length]).find(p=>!podium.includes(p.id))?.id||null,starter,phase,podium,events,pending,targets:phase==="target"?eligibleTargets(pending).map(p=>p.id):[],revision}));};
  function checkpoint(){return JSON.parse(JSON.stringify({boardLayout:b,endMode,arrivalClock,spinSequence,wheelRest,treatClaimed,race,shellPlan,duckPlan,players:ps,turn,starter,dir,phase,podium,events,pending,previous,extra,revision,cardActor:cardActor?.id||null,rainbowQueue:rainbowQueue.map(x=>({id:x.p.id,space:x.space,chain:x.chain,prank:!!x.prank})),bonusRolls:bonusRolls.map(p=>p.id),golden}));}
  if(saved){shellPlan=saved.shellPlan||null;duckPlan=saved.duckPlan||null;
    const player=id=>{const p=ps.find(p=>p.id===id);if(!p)throw Error("Invalid saved player");return p;};
    if(saved.players.length!==ps.length||!Number.isInteger(saved.turn)||!ps[saved.turn]||!["roll","target","done"].includes(saved.phase))throw Error("Invalid adventure checkpoint");
    for(const p of saved.players){const q=player(p.id);Object.assign(q,p);q.luckTurns={...(q.luckTurns||{})};for(const k of Object.keys(q.effects||{}))if((/^weight[1-6]$/.test(k)||['extraSixes','sixWeight'].includes(k))&&!q.luckTurns[k]){q.luckTurns[k]=2;if(/^weight[1-6]$/.test(k))q.effects[k]=30;}}
    arrivalClock=saved.arrivalClock??Math.max(0,...ps.map(p=>p.arrivedAt||0));treatClaimed=saved.treatClaimed??saved.players.find(p=>p.stats?.chocolates>0)?.id??null;race=saved.race||null;spinSequence=saved.spinSequence||null;wheelRest=Number.isFinite(saved.wheelRest)?saved.wheelRest:0;turn=saved.turn;starter=saved.starter;dir=saved.dir;phase=saved.phase;podium=saved.podium;events=saved.events;pending=saved.pending;previous=saved.previous;extra=saved.extra;revision=saved.revision;cardActor=saved.cardActor?player(saved.cardActor):null;rainbowQueue=saved.rainbowQueue.map(x=>({p:player(x.id),space:x.space,chain:x.chain,prank:!!x.prank}));bonusRolls=saved.bonusRolls.map(player);Object.assign(golden,saved.golden);if(podium.length>=(endMode==="all"?ps.length:1)){phase='done';pending=null;cardActor=null;rainbowQueue=[];bonusRolls=[];}
  }else emit("spinner",{id:starter});
  function setOutfit(id,hat,scarf){const p=ps.find(q=>q.id===id);if(!p||!outfitColours.includes(hat)||!outfitColours.includes(scarf)||revision!==0)return false;p.outfit={hat,scarf};return true}
  return {view,command,checkpoint,setOutfit,duckPop};
 }
 const PRIZES=[300,200,100];
function placements(v){return [...v.podium,...v.players.filter(p=>!v.podium.includes(p.id)).sort((a,b)=>b.pos-a.pos||(a.arrivedAt??0)-(b.arrivedAt??0)||v.players.indexOf(a)-v.players.indexOf(b)).map(p=>p.id)]}
function results(v){if(v.phase!=='done')return [];const order=placements(v);return v.players.map(p=>{const rank=order.indexOf(p.id)+1,finished=v.podium.includes(p.id),placementCash=PRIZES[rank-1]||0;return {id:p.id,name:p.name,bot:!!p.bot,played:1,finished:finished?1:0,unfinished:finished?0:1,rank,cash:placementCash+(v.golden.claimedBy===p.id?(v.golden.bonus||0):0)+(v.treatClaimed===p.id?50:0),placementCash,treatBonus:v.treatClaimed===p.id?50:0,rolls:p.rolls,position:p.pos,stats:{...p.stats},golden:v.golden.claimedBy===p.id}})}
function awards(v){
 const ps=v.players,positive=[],negative=[];
 const best=(pool,title,field,unit,allowZero=false)=>{const high=Math.max(...ps.map(p=>p.stats[field]||0));if(high>0||allowZero)pool.push({title,ids:ps.filter(p=>(p.stats[field]||0)===high).map(p=>p.id),value:high,unit})};
 best(positive,"Shortcut Superstar","ladders","shortcuts");best(positive,"Rainbow Collector","rainbows","cards");best(positive,"Globetrotter","distance","spaces travelled");best(positive,"Sweet Tooth","chocolates","treat tiles");best(positive,"Forward Flyer","forward","forward spaces");best(positive,"Prankster","pranks","pranks drawn");
 if(v.golden.claimedBy!==null)positive.push({title:"Treasure Hunter",ids:[v.golden.claimedBy],value:v.golden.space,unit:"golden tile"});
 const finishers=ps.filter(p=>v.podium.includes(p.id));if(finishers.length){const min=Math.min(...finishers.map(p=>p.rolls));positive.push({title:"Speed Runner",ids:finishers.filter(p=>p.rolls===min).map(p=>p.id),value:min,unit:"spins to finish"})}
 best(negative,"Disaster Magnet","snakeSpaces","spaces lost");best(negative,"Backwards Adventurer","backward","spaces backwards");best(negative,"Mud Magnet","snakes",v.board==="capybara"?"mudslides":"setbacks");best(negative,"Sleepy Adventurer","skips","missed turns");if(!negative.length)best(negative,"Close Call","overshoots","overshoots",true);
 if(positive.length<2)best(positive,"Spin Star","distance","spaces travelled",true);
 let seed=(v.revision||1)*7919+v.golden.space*17;const pick=pool=>pool.splice((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%pool.length,1)[0];return [pick(positive),positive.length?pick(positive):null,pick(negative)].filter(Boolean);
}
 function effectDescriptions(v,id){
 const p=v.players.find(p=>p.id===id);if(!p)return [];
 const name=id=>v.players.find(p=>p.id===id)?.name||'another player';
 const own=Object.entries(p.effects||{}).map(([k,n])=>({dice:'Spin '+n+' times next turn',mult:n===.5?'Halve your next spin':'Multiply next spin by '+n,fixed:'Next spin is fixed at '+n,boost:'Add '+n+' to next spin',deduct:'Subtract '+n+' from next spin',copy:'Copy '+name(n)+'’s next spin',shield:'🛡️ Blocks the next hostile prank',lowWheel:'Only 1, 2 and 3 next turn',evenWheel:'Only even numbers next turn',oddWheel:'Only odd numbers next turn',prankHalf:'🍊 Half your next numbered move',prankOne:'🍊 Next numbered spin fixed at 1',upsideDown:'🍊 Upside down for this game',hatColour:'🍊 Changed '+({classic:'horn',demon:'eye',capybara:'hat',unicorn:'shell',duck:'beak'}[v.board])+' colour',scarfColour:'🍊 Changed '+({classic:'mane and tail',demon:'bird hat',capybara:'scarf',unicorn:'spiral',duck:'rubber ring'}[v.board])+' colour',prankDeduct:'🍊 Subtract 2 from next numbered spin',prankLow:'🍊 Next numbered spin capped at 3',prankLock:'🍊 No magic next turn',prankSkip:'🍊 Miss your next turn',escape:'🥾 Welly Boots: avoid your next board setback',skip:'Miss your next turn',opposite:'Next spin becomes 7 minus your result',reroll:'Spin again once if you get 1 or 2',extraSixes:'Extra sixes · '+(p.luckTurns?.extraSixes||2)+' turns left',highWheel:'Only 4, 5 and 6 next turn',sixWeight:'Better chance of six · '+(p.luckTurns?.sixWeight||2)+' turns left'}[k]||(/^weight[1-6]$/.test(k)?'Lucky '+k.slice(-1)+' · '+(p.luckTurns?.[k]||2)+' turns left':k)));
 const incoming=v.players.filter(q=>q.id!==id&&!v.podium.includes(q.id)&&q.effects?.copy===id).map(q=>q.name+' moves by your next spin');
 const prankIcon=({classic:'🍎',demon:'🔮',capybara:'🍊',unicorn:'🍔',duck:'🧼'}[v.board]||'🍊');return [...own,...incoming].map(text=>text.replace(/^🍊/,prankIcon));
 }
 function spinBreakdown(roll){if(!roll)return '';if(roll.mechanic==='reels'&&roll.reels?.length===4){const nums=roll.reels.slice(0,3).map(Number),sum=nums.reduce((a,b)=>a+b,0),move=roll.wedge.value;return nums.join(' + ')+' = '+sum+(sum!==move?' → '+move:'')+(roll.moves?.length>1?' · Total '+roll.runningTotal:'')+(roll.wedge.kind==='rainbow'?' · Rainbow card':roll.wedge.kind==='prank'?' · Cursed Charm':'');}if(roll.wedge){if(!roll.complete)return 'Spin '+roll.spinNumber+' of '+roll.spinCount+' · total '+roll.runningTotal;if(roll.moves.length>1)return roll.moves.join(' + ')+' = '+roll.runningTotal;return roll.wedge.kind==='prank'?'Orange prank'+(roll.runningTotal?' · '+roll.runningTotal+' spaces':''):roll.wedge.kind==='rainbow'?'Rainbow card'+(roll.runningTotal?' · '+roll.runningTotal+' spaces':''):roll.wedge.raw!==roll.wedge.value?'Spun '+roll.wedge.raw+' → '+roll.wedge.value+' spaces':'Spun '+roll.wedge.value;}const m=roll.modifiers||{},raw=roll.dice.reduce((a,b)=>a+b,0);let parts=[roll.dice.length>1?'Spun '+roll.dice.join(' + '):'Spun '+raw],n=raw;
 if(m.opposite&&roll.dice.length===1){n=7-n;parts.push('opposite → '+n)}
 if(m.fixed){n=m.fixed;parts.push('fixed → '+n)}
 if(m.mult&&m.mult!==1)parts.push('× '+m.mult);
 if(m.boost)parts.push('+ '+m.boost);
 if(m.deduct)parts.push('− '+m.deduct);
 return parts.length>1?parts.join(' ')+' = '+roll.total:roll.dice.length>1?parts[0]+' = '+roll.total:'Spun '+roll.total;
 }
 return {boards,worldSizes,defaultSize,movementTypes,movementDraw,shellOptions,generateBoard,jumpOptions,openingLines,wheelFor,pickWedge,wheelAngle,wheelLanding,wheelModified,boardTreats,cards:cardPool,prankCards,isPrank,cardFor,rarity,create,awards,placements,results,effectDescriptions,spinBreakdown,prizes:PRIZES.slice()};
})();if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBAdventure=api;})(typeof globalThis!=='undefined'?globalThis:this);
