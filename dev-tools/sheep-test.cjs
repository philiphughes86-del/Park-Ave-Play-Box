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
require('../sheep-questions');assert.equal(globalThis.SheepQuestions.length,200);console.log('Sheep engine tests passed (3–8 players).');
