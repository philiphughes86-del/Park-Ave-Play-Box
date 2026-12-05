'use strict';
const assert=require('node:assert/strict'),E=require('../sheep-engine');
const ids=['a','b','c','d','e'];
let r=E.resolve(ids,{a:'Red',b:'Red',c:'Red',d:'Red',e:'Blue'});assert.equal(r.sheep,'e');assert.equal(r.awards.a,10000);
r=E.resolve(ids,{a:'Red',b:'Red',c:'Red',d:'Red',e:'Red'},'e');assert.equal(r.awards.e,0);
r=E.resolve(ids,{a:'Blue',b:'Red',c:'Red',d:'Red',e:'Red'},'e');assert.equal(r.sheep,'a');assert.equal(r.awards.e,10000);
r=E.resolve(ids,{a:'Blue',b:'Yellow',c:'Red',d:'Red',e:'Red'},'e');assert.equal(r.sheep,'e');assert.equal(r.awards.e,0);
r=E.resolve(ids,{a:'Blue',b:'Blue',c:'Red',d:'Red',e:'Yellow'});assert.equal(r.sheep,'e');assert(Object.values(r.awards).every(x=>!x));
let p=E.podium([{id:'a',cash:90000},{id:'b',cash:80000},{id:'c',cash:80000},{id:'d',cash:70000}],'a');assert.equal(p[0].rank,null);assert.equal(p[1].rank,1);assert.equal(p[2].bonus,3750);assert.equal(p[3].bonus,1000);
const q={answers:[{label:'Red',aliases:['rouge']},{label:'Blue'}]};assert.equal(E.matchAnswer(q,'gold'),null);assert.equal(E.matchAnswer(q,' Rouge '),'Red');
for(let n=3;n<=8;n++){const roster=Array.from({length:n},(_,i)=>({id:String(i)}));const g=E.create(roster,Array(10).fill(q));assert.equal(g.state.sheep,null);for(let i=0;i<10;i++){for(const x of roster)assert(g.submit(x.id,'red'));assert(!g.submit('0','blue'));assert(g.reveal());assert(!g.reveal());assert(g.next());}assert.equal(g.state.phase,'finish');assert(g.state.final.every(p=>p.cash===100000&&p.rank===1));assert.equal(g.state.final.reduce((v,p)=>v+p.bonus,0),8500);}
r=E.resolve(ids,{a:'Red',b:'Red',c:'Red',d:'Red',e:'Red'},'e',true);assert.equal(r.sheep,'e');assert.equal(r.awards.e,10000);
r=E.resolve(ids,{a:'Blue',b:'Red',c:'Red',d:'Red',e:'Red'},'e',true);assert.equal(r.sheep,'a');assert.equal(r.awards.e,10000);assert.equal(r.awards.a,0);
r=E.resolve(ids,{a:'Blue',b:'Blue',c:'Red',d:'Red',e:'Yellow'},'e',true);assert(Object.values(r.awards).every(x=>!x));
require('../sheep-questions');assert.equal(globalThis.SheepQuestions.length,200);
const schedule=E.schedule(globalThis.SheepQuestions,a=>a.slice());assert.deepEqual(schedule.map((q,i)=>q.type==='choice'?i+1:null).filter(Boolean),[3,7]);assert.equal(schedule.filter(q=>q.type==='open').length,8);
const game=E.create(ids.map(id=>({id})),Array.from({length:10},(_,i)=>({...q,type:i===2?'choice':'open'})));for(let j=0;j<3;j++){for(const id of ids)game.submit(id,j===0&&id==='e'?'Blue':'Red');game.reveal();if(j===2){assert.equal(game.state.sheep,'e');assert.equal(game.state.players[4].cash,10000);}game.next();}
r=E.resolve(ids,{a:'Red',b:'Red',c:'Red',d:'Blue'},'a');assert.equal(r.sheep,'e');assert.equal(r.penalties.e,5000);assert.equal(r.awards.a,10000);
r=E.resolve(ids,{a:'Red',b:'Red',c:'Red'},'e',true,()=>0);assert.equal(r.sheep,'e');assert.equal(r.penalties.d,5000);assert.equal(r.penalties.e,5000);assert.equal(r.awards.a,10000);
r=E.resolve(ids,{a:'Red',b:'Red',c:'Red'},'a',false,()=>0);assert.equal(r.sheep,'d');assert.equal(r.awards.a,10000);
r=E.resolve(ids,{a:'Red',b:'Red',c:'Red'},null,false,()=>.99);assert.equal(r.sheep,'e');
r=E.resolve(ids,{},null,true,()=>0);assert.equal(r.sheep,'a');assert(Object.values(r.penalties).every(x=>x===5000));assert(Object.values(r.awards).every(x=>x===0));
const missedGame=E.create(ids.map(id=>({id})),Array(10).fill(q),()=>0);
assert(!missedGame.submit('a','gold'));assert.equal(missedGame.state.invalid.a,true);
assert(!missedGame.submit('b','gold'));assert(missedGame.submit('b','red'));assert(!missedGame.state.invalid.b);
for(const id of ['c','d'])assert(missedGame.submit(id,'red'));
assert(missedGame.reveal());assert.equal(missedGame.state.sheep,'a');assert.equal(missedGame.state.players[0].cash,-5000);assert.equal(missedGame.state.players[1].cash,10000);assert.equal(missedGame.state.players[4].cash,-5000);assert.equal(missedGame.state.players[4].missedRounds,1);assert.equal(missedGame.state.players[4].penaltyPence,5000);assert(!missedGame.reveal());assert.equal(missedGame.state.players[0].cash,-5000);assert(missedGame.next());assert(!missedGame.state.invalid.a);
console.log('Sheep engine tests passed (3–8 players, penalties and invalid-answer recovery).');
