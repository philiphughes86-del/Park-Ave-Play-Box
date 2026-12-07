'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{createSheepLan}=require('./sheep-lan');
test('3–8 contestants, private answers, challenge, ten rounds, results and return',()=>{
for(let count=3;count<=8;count++){
 let now=0,results=[];const ps=Array.from({length:count},(_,i)=>({id:'p'+i,name:'Player '+i,avatar:'colour:red',contestant:true,online:true}));const host={id:'p0',role:'host'},player={id:'p1',role:'player'},tv={id:'tv',role:'tv'};
 const game=createSheepLan({now:()=>now,fast:true,onResult:r=>results.push(r)});
 const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};
 const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=100000;game.tick()}assert.equal(game.testState().phase,phase)};
 game.start(ps,{voice:false});assert.equal(game.view(tv,true).phase,'loading');assert.throws(()=>cmd(player,'sheepAdvance'));until('answer');
 for(let round=0;round<10;round++){
 const st=game.testState(),q=st.engine.questions[round],a=q.answers[0].label;assert.equal(q.type==='choice',[2,6].includes(round));assert.equal(st.engine.round,round);
 assert.throws(()=>cmd(tv,'sheepSubmit',a));cmd(host,'sheepSubmit',a);assert(!game.view(player,true).html.includes('✓ Answer locked'));assert.throws(()=>cmd(host,'sheepSubmit',a));
 for(let j=1;j<count;j++)cmd({id:'p'+j,role:'player'},'sheepSubmit',j===count-1?q.answers[1].label:a);
 until('ready');assert.equal(game.testState().engine.sheep,'p'+(count-1));
 if(round===0){cmd(player,'sheepChallenge');assert.throws(()=>cmd(host,'sheepAdvance'));assert.throws(()=>cmd(player,'sheepReview',{uphold:true}));cmd(host,'sheepReview',{uphold:true});until('ready')}
 cmd(host,'sheepAdvance');if(round!==9)until('answer');
 }
 until('done');assert.equal(results.length,1);assert.equal(results[0].contentMode,'demo');assert.equal(results[0].sheep.id,'p'+(count-1));cmd(host,'return');assert(!game.active());
}
});
test('deadline, missing answer penalty, host corrections and replay',()=>{
 let now=0;const ps=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true}));const host={id:'p0',role:'host'},tv={id:'tv',role:'tv'};const game=createSheepLan({now:()=>now,fast:true});game.start(ps,{voice:false,answerSeconds:10});
 const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=100000;game.tick()}assert.equal(game.testState().phase,phase)};
 const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};
 until('answer');const q=game.testState().engine.questions[0],a=q.answers[0].label;cmd(host,'sheepSubmit',a);cmd({id:'p1',role:'player'},'sheepSubmit',a);now=game.testState().deadline;assert.throws(()=>cmd({id:'p2',role:'player'},'sheepSubmit',a));until('ready');assert.equal(game.testState().engine.sheep,'p2');assert.equal(game.testState().engine.players[2].cash,-5000);
 cmd(host,'sheepReview',{corrections:{p2:a},sheep:null});until('ready');assert.equal(game.testState().engine.players[2].cash,10000);assert.equal(game.testState().engine.sheep,null);cmd(host,'sheepAbort');game.start(ps,{voice:false});assert.equal(game.testState().engine.sheep,null);game.stop();
});
