'use strict';
const adventure=require('./games/adventure/adventure-engine');
const {eligible,gameNames,nameKey}=require('./glory');
function summaryFor(m,records){
 if(!m?.done||m.ceremonyReady===false||m.gameId==='avalie'&&!m.finalResults)return null;
 let record=m.ceremonyResult||records.findLast(r=>r.gameId===m.gameId&&(r.matchId||r.id)===m.id);
 if(m.gameId==='avalie'&&m.adventure?.phase==='done'){
  const v=m.adventure;record={winnerIds:adventure.placements(v).slice(0,1),awards:adventure.awards(v).map(a=>({title:a.title,icon:'★',recipients:a.ids.map(id=>v.players.find(p=>p.id===id)?.name||''),value:a.value,unit:' '+a.unit,bonusPence:a.bonus*100})),players:adventure.results(v).map(p=>({...p,avatar:v.players.find(x=>x.id===p.id)?.avatar,goldenBonus:v.golden.claimedBy===p.id?(v.golden.bonus||0):0,treatCount:v.players.find(x=>x.id===p.id)?.treats||0,stats:{winningsPence:p.cash*100}}))};
 }
 if(!record)return null;
 const players=(record.players||[]).map(p=>({id:p.id,name:p.name,avatar:p.baseColour||p.avatar,bot:!!p.bot,won:m.gameId==='fortunes'?record.winner>=0&&p.team===record.winner:(record.winnerIds||[]).includes(p.id),cash:Number(p.stats?.winningsPence)||0,...(m.gameId==='fortunes'?{points:Number(p.stats?.matchPoints)||0,breakdown:{team:Number(p.stats?.mainCashPence??p.stats?.teamCashPence)||0,finale:Number(p.stats?.finaleCashPence)||0,playerCount:Number(p.stats?.playerCountBonusPence)||0,participation:Number(p.stats?.participationPence)||0,winnerBonus:Number(p.stats?.winnerBonusPence)||0,wheel:Number(p.stats?.bonusPence)||0,awards:Number(p.stats?.awardBonusPence)||0}}:m.gameId==='sheep'?{points:Number(p.stats?.roundWins)||0,finalSheep:!!p.stats?.finalSheep,breakdown:{rounds:p.stats?.roundPence!=null?Number(p.stats.roundPence)||0:(Number(p.stats?.winningsPence)||0)-(Number(p.stats?.awardBonusPence)||0),penalties:Number(p.stats?.penaltyPence)||0,podium:Number(p.stats?.podiumPence)||0,awards:Number(p.stats?.awardBonusPence)||0}}:['stupidity','fortunewheel'].includes(m.gameId)?{points:Number(m.gameId==='fortunewheel'?p.stats?.fortunePoints:p.stats?.roundWins??p.stats?.solved)||0,breakdown:{rounds:(Number(p.stats?.winningsPence)||0)-(Number(p.stats?.awardBonusPence)||0),awards:Number(p.stats?.awardBonusPence)||0,...(m.gameId==='fortunewheel'?{pointCash:Number(p.stats?.pointCashPence)||0,bonus:(Number(p.stats?.playerCountBonusPence)||0)+(Number(p.stats?.participationPence)||0)+(Number(p.stats?.winnerBonusPence)||0),prize:Number(p.stats?.prizePence)||0}:{})}}:m.gameId==='vault'?{points:Number(p.stats?.steps)||0,breakdown:{game:(Number(record.payout?.bagPence)||0)-(Number(record.payout?.lockdownPence)||0),bonus:Math.max(0,(Number(p.stats?.winningsPence)||0)-(Number(record.payout?.bagPence)||0)+(Number(record.payout?.lockdownPence)||0)),awards:0}}:m.gameId==='manor'?{points:(Number(p.stats?.puzzles)||0)+(Number(p.stats?.treatsFound)||0)+(Number(p.stats?.rightGuesses)||0),breakdown:{game:Number(p.stats?.gameCashPence)||0,bonus:Number(p.stats?.gameBonusPence)||0,awards:Number(p.stats?.awardBonusPence)||0}}:m.gameId==='lost'?{points:Number(p.stats?.points??((p.stats?.decoded||0)+(p.stats?.buzzWins||0)))||0,breakdown:{game:Number(p.stats?.gameCashPence)||0,bonus:Number(p.stats?.gameBonusPence)||0,awards:Number(p.stats?.awardBonusPence)||0}}:m.gameId==='avalie'&&m.adventure?{position:p.position,finished:!!p.finished,treatCount:p.treatCount||0,breakdown:{placement:(p.placementCash||0)*100,golden:(p.goldenBonus||0)*100,treat:(p.treatBonus||0)*100,jackpot:(p.jackpotBonus||0)*100,awards:(p.awardBonus||0)*100}}:{}),...(m.gameId==='fortunewheel'?{fortuneStats:Object.fromEntries(['solved','spins','hits','vowels','bankrupts','bestHit','bonusWon','tagsWon'].map(k=>[k,Number(p.stats?.[k])||0]))}:{}),rank:Number.isInteger(p.rank)?p.rank:null,team:Number.isInteger(p.team)?p.team:null}));
 const winners=players.filter(p=>p.won),title=m.gameId==='manor'?(record.caught===true?'The detectives win!':record.caught===false?record.thiefName+' got away with it!':'Case left open'):m.gameId==='lost'?(record.teamWinner===null||record.teamWinner===undefined?'It’s a draw!':(record.teamColours?'Team '+String(record.teamColours[record.teamWinner]).replace(/^./,c=>c.toUpperCase()):record.teamWinner===0?'Team Coral':'Team Blue')+' wins!'):m.gameId==='fortunewheel'&&record.mode==='teams'?(record.teamWinner===null?'Teams draw!':(record.teamWinner===0?'Team Red':'Team Teal')+' wins!'):m.gameId==='fortunes'&&record.winner>=0?'Team '+((record.teamColours?.[record.winner]||(record.winner===0?'purple':'yellow')).replace(/^./,c=>c.toUpperCase()))+' wins!':winners.length>1?'Joint winners!':winners.length===1?winners[0].name+' wins!':m.gameId==='fortunes'?'It’s a draw!':'No winner this time';
 return {id:m.id,gameId:m.gameId,title,mode:record.mode||null,teamColours:record.teamColours||['purple','yellow'],players,winners:winners.map(p=>p.id),scores:m.gameId==='fortunes'&&Array.isArray(record.scores)?record.scores.slice(0,2):null,hasCash:players.some(p=>p.cash!==0),...(['fortunes','avalie','stupidity','sheep','fortunewheel','lost','chaos','manor'].includes(m.gameId)?{awards:record.awards||[]}: {})};
}
// Did a finished game reach the player profiles? Used by Admin · Devices to list games and re-credit one.
// Winnings are paid by the saved record counting in Glory, so a record can only ever pay once.
const pence=p=>Number.isFinite(p.stats?.winningsPence)?Math.round(p.stats.winningsPence):0;
const recordKey=r=>r.gameId+':'+(r.matchId||r.id||'');
function creditStatus(r,identities){
 const counted=eligible(r),payable=counted||eligible({...r,gloryEligible:true});
 const profiles=identities.list(),players=(r.players||[]).filter(p=>!p.bot).map(p=>{
  const linked=p.profileId?identities.get(p.profileId):null,profile=linked||profiles.find(x=>nameKey(x.name)===nameKey(p.name))||null,cash=pence(p);
  return {name:profile?.name||p.name,profileId:profile?.id||null,cash,credited:counted&&!!linked};
 });
 const owed=payable?players.filter(p=>!p.credited&&p.cash>0&&p.profileId):[];
 const status=!payable?((r.players||[]).some(p=>p.bot)?'bots':'demo'):owed.length?'owed':players.some(p=>!p.credited&&p.cash>0)?'noProfile':players.some(p=>p.cash>0)?'credited':'noCash';
 return {key:recordKey(r),gameId:r.gameId,name:gameNames[r.gameId]||r.gameId,playedAt:r.playedAt||Date.parse(r.date)||null,endedEarly:r.endedEarly===true||r.completed===false,status,players,owed:owed.reduce((n,p)=>n+p.cash,0),recreditedAt:r.recredit?.at||null};
}
// Returns the corrected record. Early finishes saved before played times were kept have no endedEarly flag:
// in these games that was the only reason a full, bot-free match did not count. Cash is paid, but no win.
function recredited(r,identities,at){
 const s=creditStatus(r,identities);if(s.status!=='owed')return null;
 const early=r.endedEarly===true||r.completed===false||!r.playedAt&&r.gloryEligible===false&&['lost','golf','vault','fortunewheel'].includes(r.gameId);
 const humans=(r.players||[]).filter(p=>!p.bot),ids=new Map(humans.map((p,i)=>[p,s.players[i].profileId]));
 return {...r,gloryEligible:true,...(early?{endedEarly:true}:{}),players:r.players.map(p=>ids.get(p)?{...p,profileId:ids.get(p)}:p),recredit:{at,pence:s.owed}};
}
module.exports={summaryFor,creditStatus,recredited};
