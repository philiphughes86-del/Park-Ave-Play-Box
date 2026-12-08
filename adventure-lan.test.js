'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createAdventureLan}=require('./adventure-lan');
test('Adventure: guide, authenticated actor, TV gate, 5 worlds and family results',()=>{for(const board of ['classic','demon','capybara','unicorn','duck']){let now=0,results=[];const a=createAdventureLan({now:()=>now,fast:true,onResult:r=>results.push(r)}),host={id:'p0',role:'host'},tv={id:'tv',role:'tv'},roster=Array.from({length:4},(_,i)=>({id:'p'+i,name:'Player '+i,avatar:'colour:blue',online:true,contestant:true}));a.start(roster,{board,recordFamily:true,showGuide:true});let m=a.view(host,true),id=m.id;assert.equal(m.guide,0);assert.throws(()=>a.command(tv,{match:id,type:'adventureGuide',value:1},true));a.command(host,{match:id,type:'adventureGuide',value:'start'},true);m=a.view(host,true);assert.equal(m.gate.kind,'intro');assert.throws(()=>a.command(host,{match:id,type:'adventureAck',seq:m.gate.seq},true));a.command(tv,{match:id,type:'adventureAck',seq:m.gate.seq},true);let n=0;while(n++<5000){m=a.view(host,true);const v=m.adventure;if(v.phase==='done')break;const actor={id:v.actor,role:v.actor===host.id?'host':'player'},action=v.phase==='target'?'target':'roll';assert.throws(()=>a.command(tv,{match:id,type:'adventureAction',action,revision:v.revision},true));a.command(actor,{match:id,type:'adventureAction',action,value:action==='target'?v.targets[0]:undefined,revision:v.revision},true);const gate=a.view(tv,true).gate;assert.throws(()=>a.command(actor,{match:id,type:'adventureAction',action,revision:v.revision},true));a.command(tv,{match:id,type:'adventureAck',seq:gate.seq},true);now+=1000}assert.ok(n<5000);assert.equal(results.length,1);assert.equal(results[0].players.reduce((n,p)=>n+p.stats.winningsPence,0),60000+(results[0].players.some(p=>p.golden)?10000:0));assert.equal(results[0].players.filter(p=>p.unfinished).length,1);a.command(host,{match:id,type:'adventureReturn'},true);assert.equal(a.active(),false)}});

test('Adventure browser startup scripts compile before a LAN release',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const html=fs.readFileSync(path.join(__dirname,'adventure-preview.html'),'utf8');
 const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).filter(s=>s.trim());
 assert.ok(scripts.length>0,'Expected embedded adventure script');
 for(const [i,script] of scripts.entries())assert.doesNotThrow(()=>new vm.Script(script,{filename:'adventure-preview.html#'+(i+1)}));
});


test('Adventure ends at the podium limit or when just one player remains',()=>{const A=require('./adventure-engine');for(let n=2;n<=8;n++){let seed=123+n;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);const g=A.create({board:'duck',players:Array.from({length:n},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'blue'})),rng});let v=g.view(),steps=0;while(v.phase!=='done'&&steps++<5000){assert.ok(g.command(v.actor,v.phase==='target'?'target':'roll',v.targets[0],v.revision));v=g.view()}assert.equal(v.phase,'done');assert.equal(v.podium.length,Math.min(3,n-1));assert.equal(A.results(v).filter(p=>p.unfinished).length,n-v.podium.length);assert.equal(g.command(v.actor,'roll',undefined,v.revision),false)}});


test('Adventure serves locally installed artwork with PNG content type',async t=>{
 const fs=require('node:fs'),path=require('node:path'),{createRoom,createServer}=require('./server');
 const dir=path.join(__dirname,'assets','adventure'),created=[];
 fs.mkdirSync(dir,{recursive:true});
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
 for(const name of ['logo.png','presenter.png']){const file=path.join(dir,name);if(!fs.existsSync(file)){fs.writeFileSync(file,png);created.push(file)}}
 const server=createServer(createRoom(Date.now,{fast:true}));await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));for(const file of created)fs.rmSync(file,{force:true})});
 for(const name of ['logo.png','presenter.png']){const res=await fetch('http://127.0.0.1:'+server.address().port+'/assets/adventure/'+name);assert.equal(res.status,200);assert.equal(res.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await res.arrayBuffer()),fs.readFileSync(path.join(dir,name)))}
});

 test('Adventure presentation preferences are preserved in LAN snapshots and saves',()=>{const a=createAdventureLan({fast:true,nameProgress:()=>({active:true,total:3,ready:1})});const roster=[{id:'a',name:'A',online:true,contestant:true},{id:'b',name:'B',online:true,contestant:true}];a.start(roster,{showGuide:false,voice:false,sound:false,subtitles:false});const m=a.view({id:'a',role:'player'},true);assert.equal(m.settings.voice,false);assert.equal(m.settings.sound,false);assert.equal(m.settings.subtitles,true);assert.equal(m.preparation,null);const b=createAdventureLan();b.restore(a.checkpoint());assert.deepEqual(b.view({id:'a',role:'player'},true).settings,m.settings);});

test('Adventure records opt-in excludes bots and default launch skips guide',()=>{const roster=[{id:'a',name:'A',online:true,contestant:true},{id:'b',name:'B',online:true,contestant:true}];const a=createAdventureLan({fast:true});a.start(roster,{});const m=a.view({id:'a',role:'player'},true);assert.equal(m.settings.recordFamily,false);assert.equal(m.guide,null);assert.equal(m.gate.kind,'intro');const b=createAdventureLan({fast:true});b.start([roster[0],{...roster[1],bot:true}],{recordFamily:true,treats:false});assert.equal(b.view({id:'a',role:'player'},true).settings.recordFamily,false);assert.equal(b.view({id:'a',role:'player'},true).settings.treats,false);});

 test('Capybara customisation blocks intro release and allows matching accessories',()=>{let active=true;const a=createAdventureLan({nameProgress:()=>({active})});const roster=[{id:'a',name:'A',online:true,contestant:true},{id:'b',name:'B',online:true,contestant:true},{id:'bot',name:'Bot',bot:true,online:true,contestant:true}];const tv={id:'tv',role:'tv'};a.start(roster,{board:'capybara',customiseCapy:true});const m=a.view(tv,true),match=m.id,ack=()=>a.command(tv,{match,type:'adventureAck',seq:m.gate.seq},true);assert.equal(m.customisation.bot.ready,true);ack();assert.ok(a.view(tv,true).gate);for(const id of ['a','b'])a.command({id,role:'player'},{match,type:'adventureCustomise',hat:'colour:teal',scarf:'colour:pink'},true);ack();assert.ok(a.view(tv,true).gate);active=false;ack();assert.equal(a.view(tv,true).gate,null);assert.equal(a.view(tv,true).customisation.b.hat,'colour:teal');});

 test('Capybara bot accessory choices are valid independent palette colours and automatically ready',()=>{const palette=require('./avatars/cosmetics').catalogue.filter(c=>c.slot==='colour').map(c=>c.id);const pairs=new Set();for(let i=0;i<12;i++){const x=createAdventureLan();x.start([{id:'a',name:'A',online:true,contestant:true},{id:'b',name:'B',online:true,contestant:true,bot:true}],{board:'capybara',customiseCapy:true});const b=x.view({id:'a',role:'player'},true).customisation.b;assert.ok(b.ready);assert.ok(palette.includes(b.hat)&&palette.includes(b.scarf));pairs.add(b.hat+'/'+b.scarf)}assert.ok(pairs.size>1);});

 test('Adventure effect descriptions show functions and incoming copy, and roll breakdown explains modifiers',()=>{const A=require('./adventure-engine'),v={players:[{id:'a',name:'Phil',effects:{boost:2,escape:1}},{id:'b',name:'Avalie',effects:{copy:'a'}}],podium:[]};assert.deepEqual(A.effectDescriptions(v,'a'),['Add 2 to next spin','Avoid your next setback','Avalie moves by your next spin']);assert.deepEqual(A.effectDescriptions(v,'b'),['Copy Phil’s next spin']);assert.equal(A.spinBreakdown({dice:[6],total:8,modifiers:{boost:2}}),'Spun 6 + 2 = 8');assert.equal(A.spinBreakdown({dice:[3,4],total:7}),'Spun 3 + 4 = 7');});

 test('Random adventure layouts protect every special tile and survive saves',()=>{const A=require('./adventure-engine'),players=[{id:'a',name:'A'},{id:'b',name:'B'}];for(const [board,sizes] of Object.entries(A.worldSizes))for(const size of Object.keys(sizes))for(let run=0;run<20;run++){const game=A.create({board,size,players,procedural:true,treats:run%2===0});const v=game.view(),b=v.b,j=Object.entries(b.jumps),all=[...j.flatMap(([x,y])=>[+x,y]),b.goldSpace,...(b.treatSpace?[b.treatSpace]:[]),...b.rainbows];assert.equal(b.size,sizes[size]);assert.equal(j.filter(([x,y])=>+x<y).length,2);assert.equal(j.filter(([x,y])=>+x>y).length,2);assert.equal(new Set(all).size,all.length);assert.ok(all.every(n=>n>=3&&n<=b.size-2));assert.equal(b.treatSpace!==null,run%2===0);assert.equal(v.golden.bonus,100);assert.deepEqual(A.create({board,players,saved:game.checkpoint()}).view().b,b)}});

 test('A missed human turn advances automatically without a spin or action window',()=>{let now=0;const a=createAdventureLan({now:()=>now}),tv={id:'tv',role:'tv'},roster=[{id:'a',name:'A',contestant:true,online:true},{id:'b',name:'B',contestant:true,online:true}];a.start(roster,{board:'capybara'});let m=a.view(tv,true);a.command(tv,{match:m.id,type:'adventureAck',seq:m.gate.seq},true);const saved=a.checkpoint(),actor=a.view(tv,true).adventure.actor;saved.game.players.find(p=>p.id===actor).effects.skip=true;a.restore(saved);assert.equal(a.view({id:actor,role:'player'},true).actionWindow,null);now+=1000;a.tick();m=a.view(tv,true);assert.equal(m.gate.kind,'action');assert.ok(m.adventure.events.some(e=>e.type==='skip'&&e.id===actor));assert.ok(!m.adventure.events.some(e=>e.type==='roll'));assert.notEqual(m.adventure.actor,actor);assert.equal(m.adventure.players.find(p=>p.id===actor).rolls,0);});

test('Magic wheel probabilities, duplicate sixes, actual displayed modifiers and no Rainbow tiles',()=>{
 const A=require('./adventure-engine');
 const w=A.wheelFor({boost:2},20),numbers=w.filter(x=>x.kind==='number');
 assert.deepEqual(numbers.map(x=>x.value),[3,4,5,6,7,8]);
 assert.equal(w.at(-1).weight/w.reduce((n,x)=>n+x.weight,0),.2);
 const more=A.wheelFor({extraSixes:3},0);assert.equal(more.length,9);assert.equal(more.filter(x=>x.raw===6).length,4);
 assert.deepEqual(A.wheelFor({highWheel:1},30).map(x=>x.value),[4,5,6]);
 assert.equal(A.pickWedge(w,()=>0).value,3);assert.equal(A.pickWedge(w,()=>.999).kind,'rainbow');
 for(const key of Object.keys(A.boards))assert.deepEqual(A.generateBoard(key).rainbows,[]);
});
test('Sequential extra spins retain their state, move only after final spin, and strength never changes outcome',()=>{
 const A=require('./adventure-engine'),players=[{id:'a',name:'A'},{id:'b',name:'B'}];
 const initial=A.create({board:'capybara',players,procedural:true,rainbowPercent:0}),saved=initial.checkpoint(),id=initial.view().actor;
 const p=saved.players.find(x=>x.id===id);p.effects={dice:2,boost:2,extraSixes:3};
 saved.boardLayout.jumps={};saved.boardLayout.goldSpace=34;saved.golden.space=34;
 let a=A.create({board:'capybara',players,saved,rng:()=>0});
 assert.ok(a.command(id,'roll',{strength:0},a.view().revision));let v=a.view();
 assert.equal(v.actor,id);assert.equal(v.players.find(p=>p.id===id).pos,0);assert.equal(v.spinSequence.total,3);assert.equal(v.events[0].complete,false);
 assert.equal(v.events[0].wedge.value,3);assert.equal(v.wheel[0].value,1);
 const partial=a.checkpoint();
 a=A.create({board:'capybara',players,saved:partial,rng:()=>.999});
 const b=A.create({board:'capybara',players,saved:partial,rng:()=>.999});
 assert.ok(a.command(id,'roll',{strength:1},a.view().revision));
 assert.ok(b.command(id,'roll',{strength:0},b.view().revision));
 v=a.view();assert.equal(v.events[0].wedge.value,6);assert.equal(v.events[0].wedge.index,b.view().events[0].wedge.index);
 assert.equal(v.players.find(p=>p.id===id).pos,9);assert.equal(v.players.find(p=>p.id===id).effects.extraSixes,undefined);assert.equal(v.spinSequence,null);
});
test('A Rainbow wedge draws a card instead of landing on a Rainbow tile',()=>{
 const A=require('./adventure-engine'),players=[{id:'a',name:'A'},{id:'b',name:'B'}],game=A.create({board:'capybara',players,procedural:true,rainbowPercent:20}),save=game.checkpoint();
 const x=A.create({board:'capybara',players,saved:save,rng:()=>.999});const v=x.view();
 assert.ok(x.command(v.actor,'roll',{strength:.5},v.revision));
 const result=x.view();assert.equal(result.events[0].wedge.kind,'rainbow');assert.ok(result.events.some(e=>e.type==='card'));assert.deepEqual(result.b.rainbows,[]);
});

 test('Weighted six persists until a visible six; resting wheel angles survive saves and ignore swipe strength',()=>{const A=require('./adventure-engine'),players=[{id:'a',name:'A'},{id:'b',name:'B'}];const base=A.wheelFor({},0),weighted=A.wheelFor({sixWeight:1},0);assert.equal(weighted[5].weight/base[5].weight,1.3);const equal=A.wheelFor({},100/7);assert.ok(equal.every(w=>Math.abs(w.weight-equal[0].weight)<1e-8));const game=A.create({board:'capybara',players,procedural:true,rainbowPercent:0}),s=game.checkpoint(),id=game.view().actor;s.players.find(p=>p.id===id).effects.sixWeight=1;s.boardLayout.jumps={};let a=A.create({board:'capybara',players,saved:s,rng:()=>0});assert.ok(a.command(id,'roll',{strength:0},a.view().revision));assert.equal(a.view().players.find(p=>p.id===id).effects.sixWeight,1);assert.equal(a.view().events[0].fromAngle,0);let b=A.create({board:'capybara',players,saved:s,rng:()=>.999});assert.ok(b.command(id,'roll',{strength:1},b.view().revision));assert.equal(b.view().players.find(p=>p.id===id).effects.sixWeight,undefined);assert.equal(b.view().wheelRest,A.wheelLanding(weighted,5,b.view().revision).angle);assert.equal(A.create({board:'capybara',players,saved:b.checkpoint()}).view().wheelRest,b.view().wheelRest);});

 test('Adventure pause is host-only and blocks rolls until resumed',()=>{const a=createAdventureLan(),tv={id:'tv',role:'tv'},host={id:'a',role:'host'};a.start([{id:'a',name:'A',online:true,contestant:true},{id:'b',name:'B',online:true,contestant:true}],{board:'capybara'});let m=a.view(tv,true);a.command(tv,{match:m.id,type:'adventureAck',seq:m.gate.seq},true);m=a.view(tv,true);const actor={id:m.adventure.actor,role:'player'};assert.throws(()=>a.command(actor,{match:m.id,type:'adventurePause',value:true},true));a.command(host,{match:m.id,type:'adventurePause',value:true},true);assert.equal(a.view(actor,true).actionWindow,null);assert.throws(()=>a.command(actor,{match:m.id,type:'adventureAction',action:'roll',revision:m.adventure.revision},true));a.command(host,{match:m.id,type:'adventurePause',value:false},true);assert.ok(a.view(actor,true).actionWindow);});

 test('Special tile prizes are unique and variable jump exits respect protected spaces',()=>{const A=require('./adventure-engine'),players=[{id:'a',name:'A'},{id:'b',name:'B'},{id:'c',name:'C'}];for(const key of Object.keys(A.boards))for(const size of Object.keys(A.worldSizes[key]))for(let j=0;j<20;j++){const b=A.generateBoard(key,size);for(const [from,dest] of Object.entries(b.jumps)){const opts=A.jumpOptions(b,+from);assert.ok(opts.length>0);assert.ok(opts.every(n=>Math.sign(n-+from)===Math.sign(dest-+from)&&Math.abs(n-dest)<=2&&!Object.hasOwn(b.jumps,n)&&n!==b.goldSpace&&n!==b.treatSpace))}}const game=A.create({board:'capybara',players,procedural:true,rainbowPercent:0}),saved=game.checkpoint();saved.boardLayout.jumps={};saved.boardLayout.treatSpace=1;saved.golden.space=19;let a=A.create({board:'capybara',players,saved,rng:()=>0});let v=a.view();for(let n=0;n<3;n++){assert.ok(a.command(v.actor,'roll',{},v.revision));v=a.view()}assert.equal(v.players.reduce((n,p)=>n+p.treats,0),1);assert.ok(v.treatClaimed);assert.equal(A.create({board:'capybara',players,saved:a.checkpoint()}).view().treatClaimed,v.treatClaimed)});

 test('Wheel landing angles vary within the selected wedge and cannot change the result',()=>{const A=require('./adventure-engine');for(const effects of [{},{sixWeight:1},{extraSixes:3},{highWheel:1},{fixed:6}]){const w=A.wheelFor(effects,20);for(let i=0;i<w.length;i++){const angles=new Set();for(let r=1;r<=100;r++){const l=A.wheelLanding(w,i,r);assert.ok(Math.abs(l.offset)<l.arc/2);assert.ok(l.angle>=0&&l.angle<360);angles.add(l.angle)}assert.ok(angles.size>10)}}});
 test('No generated ride ever reverses its entrance direction',()=>{const A=require('./adventure-engine');for(const [board,sizes] of Object.entries(A.worldSizes))for(const size of Object.keys(sizes))for(let j=0;j<50;j++){const b=A.generateBoard(board,size);for(const [from,to] of Object.entries(b.jumps)){const opts=A.jumpOptions(b,+from);assert.ok(opts.length);assert.ok(opts.every(n=>to>+from?n>+from:n<+from))}}});
