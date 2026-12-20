'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {summaryFor}=require('../winner-results');
const row=(id,stats,extra={})=>({id,name:id,stats:{awardBonusPence:0,...stats},...extra});
test('Lost results carry cards won and the floor breakdown for the shared podium',()=>{
 const record={gameId:'lost',matchId:'m1',mode:'teams',teamWinner:1,winnerIds:['b'],players:[row('a',{decoded:2,buzzWins:1,gameCashPence:4000,gameBonusPence:26000,winningsPence:30000},{team:0}),row('b',{decoded:3,buzzWins:0,gameCashPence:9000,gameBonusPence:26000,awardBonusPence:2500,winningsPence:37500},{team:1})]};
 const s=summaryFor({id:'m1',gameId:'lost',done:true},[record]);
 assert.equal(s.title,'Team Blue wins!');
 assert.deepEqual(s.players.map(p=>[p.id,p.points,p.breakdown]),[['a',3,{game:4000,bonus:26000,awards:0}],['b',3,{game:9000,bonus:26000,awards:2500}]]);
});
test('CHAOS! results carry final stars and the floor breakdown',()=>{
 const record={gameId:'chaos',matchId:'m2',winnerIds:['a'],players:[row('a',{finalStars:5,gameCashPence:40000,gameBonusPence:0,winningsPence:40000}),row('b',{finalStars:1,gameCashPence:5000,gameBonusPence:25000,winningsPence:30000})]};
 const s=summaryFor({id:'m2',gameId:'chaos',done:true},[record]);
 assert.deepEqual(s.players.map(p=>[p.points,p.breakdown.game+p.breakdown.bonus+p.breakdown.awards,p.cash]),[[5,40000,40000],[1,30000,30000]]);
});
