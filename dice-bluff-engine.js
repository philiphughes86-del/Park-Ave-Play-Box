/* Dice Bluff: isolated rules engine; IO simulation only. */
(function(root){const api=(function factory(){
 const cards=[['peek','Sneak Peek',5],['reroll','Shake Up',5],['borrow','Borrow',4],['odds','Number Cruncher',3],['double','Double Trouble',3],['swap','Double Vision',2],['cannon','Loose Cannon',2]];
 const shuffle=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 function create(roster,opts={},rng=Math.random){
  if(roster.length<2||roster.length>8)throw Error('2–8 players required');
  const p=roster.map((x,i)=>({...x,id:i,lives:5,received:0})),fresh=()=>shuffle(cards.flatMap(c=>Array(c[2]).fill(c[0])),rng);
  let deck=fresh(),discard=[],queue=shuffle(p.map(x=>x.id),rng),round=0,phase='',dice=[],knowledge=[],rolled=[],inspected=[],turn=0,start=Math.floor(rng()*p.length),bid=null,twists=[],events=[],activeCard=null,revealed=[],result=null,winner=null,odds=[],targets=[],serial=0;
  const roll=()=>1+Math.floor(rng()*6),alive=()=>p.filter(x=>x.lives>0).map(x=>x.id),order=(from)=>Array.from({length:p.length},(_,i)=>(from+i)%p.length).filter(i=>p[i].lives>0),hand=i=>dice.filter(d=>d.holder===i),learn=(i,d,source)=>{knowledge[i][d.id]={value:d.value,rev:d.rev,source}},change=d=>{d.value=roll();d.rev++;for(let i=0;i<p.length;i++)if(knowledge[i][d.id])delete knowledge[i][d.id];if(d.holder>=0)learn(d.holder,d,'Current roll')},add=(owner,j)=>({id:`${round}:${owner}:${j}`,owner,holder:owner,value:roll(),rev:0});
  function nextRound(){round++;phase='roll';dice=p.flatMap(x=>Array.from({length:x.lives},(_,j)=>add(x.id,j)));if(opts.golden!==false&&round%3===0)for(let j=0;j<3;j++)dice.push(add(-1,j));knowledge=p.map(()=>({}));rolled=[];inspected=p.map(()=>[]);bid=null;events=[];twists=[];odds=[];revealed=[];result=null;activeCard=null;targets=[];turn=order(start)[0];start=turn;serial++}
  const validTargets=(c,i)=>alive().filter(j=>j!==i&&(c==='borrow'?hand(j).length>1:c==='swap'?hand(j).length===hand(i).length:hand(j).length>0));
  const valid=(c,i)=>c==='double'?validTargets(c,i).length>=2:['peek','borrow','swap'].includes(c)?validTargets(c,i).length>0:true;
  function draw(i){for(let n=0;n<48;n++){if(!deck.length){deck=shuffle(discard,rng);discard=[]}const c=deck.shift();if(c==null)break;discard.push(c);if(valid(c,i))return c}return 'odds'}
  function beginTwists(){if(opts.twists===false){beginBid();return}const a=alive(),n=a.length>=6?2:1;for(let j=0;j<n;j++){queue=queue.filter(i=>a.includes(i));if(!queue.length)queue=shuffle(a.filter(i=>!twists.includes(i)),rng);const i=queue.shift();if(i!==undefined&&!twists.includes(i)){twists.push(i);p[i].received++}}twists.sort((a,b)=>order(start).indexOf(a)-order(start).indexOf(b));nextTwist()}
  function nextTwist(){targets=[];if(!twists.length){beginBid();return}turn=twists.shift();activeCard=draw(turn);phase='twistDraw';serial++}
  function beginBid(){activeCard=null;targets=[];phase='bid';turn=order(start)[0];serial++}
  function confirmRoll(i){if(phase!=='roll'||!alive().includes(i)||rolled.includes(i))return false;rolled.push(i);hand(i).forEach(d=>learn(i,d,'Original roll'));if(rolled.length===alive().length){if(dice.some(d=>d.owner===-1)){phase='inspect';serial++}else beginTwists()}return true}
  function inspect(i,id){if(phase!=='inspect'||!alive().includes(i)||inspected[i].length>=2||inspected[i].includes(id))return false;const d=dice.find(d=>d.id===id&&d.owner===-1);if(!d)return false;inspected[i].push(id);learn(i,d,'Golden die');if(alive().every(j=>inspected[j].length===2))beginTwists();return true}
  function flip(i){if(phase!=='twistDraw'||i!==turn)return false;events.push({actor:i,card:activeCard,targets:[]});phase='twist';serial++;return true}
  function resolve(i,t=[]){if(phase!=='twist'||i!==turn)return false;const c=activeCard,eligible=validTargets(c,i),need=c==='double'?2:['peek','borrow','swap'].includes(c)?1:0;if(t.length!==need||new Set(t).size!==t.length||t.some(j=>!eligible.includes(j)))return false;const pick=j=>{let h=hand(j);return h[Math.floor(rng()*h.length)]};
   if(c==='peek'||c==='double')t.forEach(j=>learn(i,pick(j),'Seen from '+p[j].name));
   if(c==='borrow'){const d=pick(t[0]);d.holder=i;learn(i,d,'Borrowed from '+p[t[0]].name)}
   if(c==='swap'){let a=hand(i),b=hand(t[0]);a.forEach(d=>{d.holder=t[0];learn(t[0],d,'Swapped with '+p[i].name)});b.forEach(d=>{d.holder=i;learn(i,d,'Swapped with '+p[t[0]].name)})}
   if(c==='reroll')hand(i).forEach(change);
   if(c==='cannon')alive().forEach(j=>{if(hand(j).length)change(pick(j))});
   if(c==='odds')odds.push(i);
   events.at(-1).targets=c==='cannon'?alive():t;nextTwist();return true
  }
  const legal=(q,f)=>phase==='bid'&&Number.isInteger(q)&&Number.isInteger(f)&&q>=1&&q<=dice.length&&f>=1&&f<=6&&(!bid||q>bid.q||(q===bid.q&&f>bid.f));
  function raise(i,q,f){if(i!==turn||!legal(q,f))return false;bid={actor:i,q,f};turn=order((i+1)%p.length)[0];serial++;return true}
  function bluff(i){if(phase!=='bid'||i!==turn||!bid)return false;const count=dice.filter(d=>d.value===bid.f).length;result={challenger:i,bidder:bid.actor,count,loser:count>=bid.q?i:bid.actor};phase='reveal';revealed=[];serial++;return true}
  function reveal(){if(phase!=='reveal')return false;const groups=[...order(start),...(dice.some(d=>d.owner===-1)?[-1]:[])];const id=groups[revealed.length];if(id===undefined)return false;revealed.push(id);if(revealed.length===groups.length){p[result.loser].lives--;phase=alive().length===1?'end':'result';winner=phase==='end'?alive()[0]:null}serial++;return true}
  function advance(){if(phase!=='result')return false;start=order((start+1)%p.length)[0];nextRound();return true}
  function probability(i,q,f){const k=Object.values(knowledge[i]),have=k.filter(d=>d.value===f).length,n=dice.length-k.length,need=q-have;if(need<=0)return 1;if(need>n)return 0;let c=1,s=0;for(let j=0;j<=n;j++){if(j>=need)s+=c*(1/6)**j*(5/6)**(n-j);c=c*(n-j)/(j+1)}return s}
  function view(i=null){const k=i==null?{}:knowledge[i]||{};return {round,phase,serial,players:p.map(x=>({...x,handCount:hand(x.id).length})),start,turn,bid:bid&&{...bid},rolled:[...rolled],total:dice.length,golden:dice.filter(d=>d.owner===-1).map(d=>({id:d.id,value:k[d.id]?.value??null})),events:events.map(e=>({...e,targets:[...e.targets]})),twist:phase==='twist'?activeCard:null,deck:deck.length,eligible:i===turn&&phase==='twist'?validTargets(activeCard,i):[],knowledge:Object.entries(k).map(([id,v])=>{const d=dice.find(x=>x.id===id);return {id,...v,owner:d.owner,holder:d.holder}}),odds:odds.includes(i),revealed:revealed.map(id=>({id,dice:dice.filter(d=>d.holder===id).map(d=>({value:d.value,owner:d.owner}))})),result:phase==='result'||phase==='end'?{...result}:null,winner}}
  function bot(i){if(phase==='roll')return confirmRoll(i);if(phase==='inspect'){const d=dice.filter(d=>d.owner===-1&&!inspected[i].includes(d.id));return d.length?inspect(i,d[Math.floor(rng()*d.length)].id):false}if(i!==turn)return false;if(phase==='twistDraw')return flip(i);if(phase==='twist'){const need=activeCard==='double'?2:['peek','borrow','swap'].includes(activeCard)?1:0;return resolve(i,shuffle(validTargets(activeCard,i),rng).slice(0,need))}if(phase==='bid'){if(bid&&probability(i,bid.q,bid.f)<.34+rng()*.28)return bluff(i);let candidates=[];for(let q=1;q<=dice.length;q++)for(let f=1;f<=6;f++)if(legal(q,f))candidates.push({q,f,pr:probability(i,q,f)});if(!candidates.length)return bluff(i);const plausible=candidates.filter(x=>x.pr>.28);const b=(plausible.length?plausible:candidates).slice(0,8).sort((a,b)=>b.pr-a.pr)[0];return raise(i,b.q,b.f)}return false}
  nextRound();return {view,confirmRoll,inspect,flip,resolve,raise,bluff,reveal,advance,legal,probability,bot};
 }
 return {create,cards};
})();if(typeof module==='object'&&module.exports)module.exports=api;else root.DiceBluffEngine=api})(globalThis);
