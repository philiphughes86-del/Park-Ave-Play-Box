'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDiceBluffLan}=require('./dice-bluff-lan'),{createRoom}=require('./server'),saves=require('./game-save');
const roster=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'Player '+i,avatar:'colour:blue',contestant:true,online:true,bot:false}));
const tv={id:'tv',role:'tv'},host={id:'p0',role:'host'};
function action(a,p,action,value={}){const m=a.view(p,true);return a.command(p,{type:'diceAction',matchId:m.id,phase:m.phase,round:m.round,serial:m.serial,value:{action,...value}})}
test('LAN Dice Bluff completes 2–8 player games, with private projections and compatible saves',()=>{
 for(let n=2;n<=8;n++){let clock=0,records=[];const options={fast:true,now:()=>clock,onResult:r=>records.push(r)};let a=createDiceBluffLan(options),ps=roster(n);a.start(ps,{startingDice:3});let done=false;
 for(let k=0;k<10000;k++){let v=a.view(tv,true),s=v.dice;assert.equal(v.private,null);assert.deepEqual(s.knowledge,[]);assert.equal(a.view({id:'not-playing',role:'host'},true).private,null);
 if(v.done){done=true;assert.equal(records.length,1);break;}
 if(k%23===0){const save=JSON.parse(JSON.stringify(saves.capture('dicebluff',a))),b=createDiceBluffLan(options);assert.equal(saves.restore(save,{dicebluff:b}),true);assert.deepEqual(b.view(tv,true),v);a=b;}
 let p=s.players.find(p=>p.lives&&(s.phase==='roll'?!s.rolled.includes(p.id):s.phase==='inspect'?a.view({id:p.memberId,role:'player'},true).private.golden.filter(d=>d.value!==null).length<2:false))||s.players[s.turn],actor={id:p.memberId,role:p.id===0?'host':'player'},own=a.view(actor,true).private;
 if(k===0)assert.throws(()=>action(a,tv,'roll'),/Contestants only/);
 if(s.phase==='roll')action(a,actor,'roll');else if(s.phase==='inspect')action(a,actor,'inspect',{id:own.golden.find(d=>d.value===null).id});else if(s.phase==='twistDraw')action(a,actor,'flip');else if(s.phase==='twist'){const need=s.twist==='double'?2:['peek','borrow','swap'].includes(s.twist)?1:0;action(a,actor,'resolve',{targets:own.eligible.slice(0,need)});}else if(s.phase==='bid'){if(own.goldReady)action(a,actor,'goldrush');else if(s.bid&&!s.goldLock&&k%3===0)action(a,actor,'bluff');else{let f=own.minimum.findIndex(x=>x!==null)+1;if(f)action(a,actor,'raise',{q:own.minimum[f-1],f});else action(a,actor,'bluff');}}else if(s.phase==='reveal'||s.phase==='settle'){clock+=100;a.tick();}else if(s.phase==='result')a.command(host,{type:'diceNext',matchId:v.id,serial:s.serial});else assert.fail(s.phase);
 }assert.ok(done,'game reached end');}
});
test('real LAN room routes Dice Bluff and preserves private dice across launcher handover',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-dice-')),sessionFile=path.join(dir,'session.json');let a,b;try{
 a=createRoom(Date.now,{fast:true,sessionFile});const h=a.join({role:'player',name:'H'}),p=a.join({role:'player',name:'P'}),tv=a.join({role:'tv',name:'TV'});
 a.action(h.token,{type:'game',value:'dicebluff'});a.action(h.token,{type:'matchStart',value:{voice:false,startingDice:3}});
 const roll=(j)=>{const m=a.state(j.token).match;return a.action(j.token,{type:'matchCommand',value:{type:'diceAction',matchId:m.id,round:m.round,phase:m.phase,serial:m.serial,value:{action:'roll'}}});};roll(h);roll(p);
 const before=a.state(h.token).match;assert.equal(before.gameId,'dicebluff');assert.equal(before.private.knowledge.length,3);assert.equal(a.state(tv.token).match.private,null);assert.equal(a.state(p.token).match.private.knowledge.length,3);
 a.saveHandover();a.close();a=null;b=createRoom(Date.now,{fast:true,sessionFile});const restored=b.state(h.token).match;assert.equal(restored.id,before.id);assert.deepEqual(restored.private.knowledge,before.private.knowledge);assert.equal(b.state(tv.token).match.private,null);
 }finally{a?.close();b?.close();fs.rmSync(dir,{recursive:true,force:true});}
});
