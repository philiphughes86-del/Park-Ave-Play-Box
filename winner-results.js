'use strict';
const adventure=require('./adventure-engine');
function summaryFor(m,records){
 if(!m?.done||m.ceremonyReady===false||m.gameId==='avalie'&&!m.finalResults)return null;
 let record=m.ceremonyResult||records.findLast(r=>r.gameId===m.gameId&&(r.matchId||r.id)===m.id);
 if(m.gameId==='avalie'&&m.adventure?.phase==='done'){
  const v=m.adventure;record={winnerIds:adventure.placements(v).slice(0,1),awards:adventure.awards(v).map(a=>({title:a.title,icon:'★',recipients:a.ids.map(id=>v.players.find(p=>p.id===id)?.name||''),value:a.value,unit:' '+a.unit,bonusPence:a.bonus*100})),players:adventure.results(v).map(p=>({...p,avatar:v.players.find(x=>x.id===p.id)?.avatar,goldenBonus:v.golden.claimedBy===p.id?(v.golden.bonus||0):0,treatCount:v.players.find(x=>x.id===p.id)?.treats||0,stats:{winningsPence:p.cash*100}}))};
 }
 if(!record)return null;
 const players=(record.players||[]).map(p=>({id:p.id,name:p.name,avatar:p.baseColour||p.avatar,bot:!!p.bot,won:m.gameId==='fortunes'?record.winner>=0&&p.team===record.winner:(record.winnerIds||[]).includes(p.id),cash:Number(p.stats?.winningsPence)||0,...(m.gameId==='fortunes'?{points:Number(p.stats?.matchPoints)||0,breakdown:{team:Number(p.stats?.teamCashPence)||0,wheel:Number(p.stats?.bonusPence)||0,awards:Number(p.stats?.awardBonusPence)||0}}:['stupidity','sheep','fortunewheel'].includes(m.gameId)?{points:Number(p.stats?.roundWins??p.stats?.solved)||0,breakdown:{rounds:(Number(p.stats?.winningsPence)||0)-(Number(p.stats?.awardBonusPence)||0),awards:Number(p.stats?.awardBonusPence)||0}}:m.gameId==='avalie'&&m.adventure?{position:p.position,finished:!!p.finished,treatCount:p.treatCount||0,breakdown:{placement:(p.placementCash||0)*100,golden:(p.goldenBonus||0)*100,treat:(p.treatBonus||0)*100,jackpot:(p.jackpotBonus||0)*100,awards:(p.awardBonus||0)*100}}:{}),rank:Number.isInteger(p.rank)?p.rank:null,team:Number.isInteger(p.team)?p.team:null}));
 const winners=players.filter(p=>p.won),title=m.gameId==='fortunes'&&record.winner>=0?'Team '+((record.teamColours?.[record.winner]||(record.winner===0?'purple':'yellow')).replace(/^./,c=>c.toUpperCase()))+' wins!':winners.length>1?'Joint winners!':winners.length===1?winners[0].name+' wins!':m.gameId==='fortunes'?'It’s a draw!':'No winner this time';
 return {id:m.id,gameId:m.gameId,title,teamColours:record.teamColours||['purple','yellow'],players,winners:winners.map(p=>p.id),scores:m.gameId==='fortunes'&&Array.isArray(record.scores)?record.scores.slice(0,2):null,hasCash:players.some(p=>p.cash!==0),...(['fortunes','avalie','stupidity','sheep','fortunewheel'].includes(m.gameId)?{awards:record.awards||[]}: {})};
}
module.exports={summaryFor};
