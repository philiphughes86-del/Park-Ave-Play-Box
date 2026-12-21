'use strict';
// Deterministic reference scenarios, not human playtest measurements.
// Four seconds for each group of aiming players, four seconds between holes,
// real volley physics/replay duration, no card delays. Deliberately not a balance change.
const G=require('../games/golf/golf-physics'),C=require('../games/golf/golf-courses'),{createGolfLan}=require('../games/golf/golf-lan');
for(const count of [4,8])for(const mode of ['turns','together']){
 let t=1000,first=0,end=0,result,shots=0;const rng=G.rng(2026),ps=Array.from({length:count},(_,i)=>({id:'p'+i,name:'Player '+i,role:i?'player':'host'}));
 const g=createGolfLan({now:()=>t,rng,onResult:r=>result=r});
 g.start(ps,{mode,length:'mixed9',seed:42,pranks:false,voice:false,showHowTo:false});
 const s=g.testState();for(let i=0;i<4000&&!result;i++){
  if(s.phase==='aim'){if(!first)first=t;t+=4000;const h=C.allHoles().find(h=>h.id===s.holes[s.holeIndex]);const live=s.players.filter(p=>!p.holed&&!p.picked&&(mode==='together'||p.id===s.turn));for(const p of live){shots++;const dist=Math.hypot(h.cup.x-p.x,h.cup.y-p.y);const angle=Math.atan2(h.cup.y-p.y,h.cup.x-p.x)+(rng()-.5)*.4;const power=Math.max(.03,Math.min(1,Math.pow(Math.sqrt(dist*1040)/G.MAX_SPEED,1.25)));g.command(ps.find(x=>x.id===p.id),{type:'golfShoot',value:{angle,power}})}}
  else if(s.phase==='holeDone'){t=Math.max(t,s.deadline+1,s.scoreComment?.at||0);g.tick();for(const p of ps)if(s.phase==='holeDone')g.command(p,{type:'golfReady'});if(s.phase==='holeDone'){t+=1;g.tick()}}
  else if(s.phase==='roll'&&s.rollComment){t=Math.max(t,s.rollComment.at);g.tick()}
  else {t=Math.max(t,s.deadline+1);g.tick()}
 }
 if(!result)throw Error('Scenario did not finish');
 end=t;const winnings=result.players.reduce((a,p)=>a+p.stats.winningsPence,0)/100,bonks=result.players.reduce((a,p)=>a+p.stats.bonkPence,0)/100,minutes=(end-first)/60000;
 console.log(JSON.stringify({count,mode,holes:result.holesPlayed,shots,minutes:+minutes.toFixed(1),totalCash:winnings,bonkCash:bonks,perPlayer:+(winnings/count).toFixed(2),perPlayerMinute:+(winnings/count/minutes).toFixed(2)}));
}
