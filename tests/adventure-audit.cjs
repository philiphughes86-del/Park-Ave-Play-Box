'use strict';
// Avalie's Adventure engine audit: every world and map size, 2–8 players, every rule switch, driven through the real LAN commands.
// Run: node tests/adventure-audit.cjs   (exit code 1 on any failed scenario)
const {createAdventureLan}=require('../games/adventure/adventure-lan.js');
const A=require('../games/adventure/adventure-engine.js');
let assertions=0;const failures=[],scenarios={},cash={};
const check=(v,msg)=>{assertions++;if(!v)throw Error(msg);};
const rejects=(fn,msg)=>{let ok=false;try{fn();}catch{ok=true;}check(ok,msg);};
function test(name,fn){try{fn();scenarios[name]=(scenarios[name]||0)+1;}catch(e){failures.push(name+': '+e.message);}}
function run({board,size,n,settings}){
 let now=0;const results=[];const a=createAdventureLan({now:()=>now,fast:true,onResult:r=>results.push(r)});
 const roster=Array.from({length:n},(_,i)=>({id:'p'+i,name:'Player '+i,avatar:'colour:blue',online:true,contestant:true})),host={id:'p0',role:'host'},tv={id:'tv',role:'tv'};
 a.start(roster,{board,size,recordFamily:true,...settings});
 let m=a.view(host,true);const id=m.id;check(m.adventure.b.size===A.worldSizes[board][size],'map size '+size);
 if(m.gate?.kind==='intro')a.command(tv,{match:id,type:'adventureAck',seq:m.gate.seq},true);
 let steps=0;
 while(steps++<20000){m=a.view(host,true);const v=m.adventure;if(v.phase==='done')break;
  for(const p of v.players)check(p.pos>=0&&p.pos<=v.b.size,'position on board');
  const actor={id:v.controller,role:v.controller===host.id?'host':'player'},action=v.phase==='target'?'target':'roll';
  const other=v.players.find(p=>p.id!==v.controller);if(other&&steps%50===1)rejects(()=>a.command({id:other.id,role:'player'},{match:id,type:'adventureAction',action,value:action==='target'?v.targets[0]:undefined,revision:v.revision},true),'only the current adventurer can act');
  a.command(actor,{match:id,type:'adventureAction',action,value:action==='target'?v.targets[0]:{strength:(steps%7)/7},revision:v.revision},true);
  rejects(()=>a.command(actor,{match:id,type:'adventureAction',action,revision:v.revision},true),'stale revision refused');
  const gate=a.view(tv,true).gate;if(gate)a.command(tv,{match:id,type:'adventureAck',seq:gate.seq},true);now+=1000;
 }
 check(steps<20000,'race ends');const v=a.view(host,true).adventure;
 check(results.length===1,'one family record');const rec=results[0],order=A.placements(v);
 check(new Set(order).size===n,'unique placements');
 const rows=A.results(v);let total=0;
 for(const r of rows){const parts=r.placementCash+(r.golden?(v.golden.bonus||0):0)+r.treatBonus+r.jackpotBonus+r.awardBonus;check(parts===r.cash,'cash reconciles for '+r.name);total+=r.cash;check(r.rank>=1&&r.rank<=n,'rank in range')}
 check(rows.filter(r=>r.placementCash>0).length===Math.min(3,n),'podium prizes paid to the top '+Math.min(3,n));
 const aw=A.awards(v);check(aw.length<=3&&aw.every(x=>x.bonus===25&&x.ids.length===1),'up to three £25 awards, one recipient each');
 if(settings.endMode==='first')check(v.podium.length>=1,'first finisher ends the race');else check(v.podium.length>=n-1,'race runs until one remains');
 check(rec.players.reduce((s,p)=>s+p.stats.winningsPence,0)===total*100,'record matches results');
 const key=board+'|'+n;(cash[key]??=[]).push(total/n);
 return {steps};
}
const worlds=Object.keys(A.boards);
for(const board of worlds)for(const size of Object.keys(A.worldSizes[board]))for(const n of [2,3,4,6,8]){
 const combos=[{},{endMode:'first'},{treats:false,pranks:false,rainbows:false},{exactFinish:true,endMode:'first'},{treasureShow:false,useBloobies:true}];
 const settings=combos[(n+size.length)%combos.length];
 test(board+' '+size+' '+n+'p '+JSON.stringify(settings),()=>run({board,size,n,settings}));
}
// Every switch at least once in every world at 4 players.
for(const board of worlds)for(const settings of [{endMode:'first'},{endMode:'last'},{treats:false},{pranks:false},{rainbows:false},{exactFinish:true,endMode:'first'}])test(board+' switches '+JSON.stringify(settings),()=>run({board,size:A.defaultSize(board),n:4,settings}));
test('bots never record family stats',()=>{const results=[];const a=createAdventureLan({now:()=>0,fast:true,onResult:r=>results.push(r)});const roster=[{id:'a',name:'A',online:true,contestant:true},{id:'b',name:'B',online:true,contestant:true,bot:true}];a.start(roster,{board:'duck',recordFamily:true});check(a.view({id:'a',role:'host'},true).settings.recordFamily===false,'bots switch family records off');});
test('start validates players and worlds',()=>{const a=createAdventureLan({now:()=>0,fast:true});rejects(()=>a.start([{id:'a',name:'A',online:true,contestant:true}],{board:'duck'}),'one player refused');rejects(()=>a.start(Array.from({length:9},(_,i)=>({id:'p'+i,name:'P'+i,online:true,contestant:true})),{board:'duck'}),'nine players refused');rejects(()=>a.start([{id:'a',name:'A',online:true,contestant:true},{id:'b',name:'B',online:true,contestant:true}],{board:'nowhere'}),'unknown world refused');});
const count=Object.values(scenarios).reduce((a,b)=>a+b,0);
const avg=Object.entries(cash).filter(([k])=>k.endsWith('|4')).map(([k,v])=>k.split('|')[0]+' £'+Math.round(v.reduce((a,b)=>a+b,0)/v.length)).join(', ');
console.log('Adventure audit: '+count+' scenarios, '+assertions+' assertions, '+failures.length+' failures. Average 4-player payout: '+avg);
if(failures.length){for(const f of failures.slice(0,20))console.error('FAIL '+f);process.exit(1);}
