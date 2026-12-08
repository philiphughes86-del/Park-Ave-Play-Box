'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createAdventureLan}=require('./adventure-lan');
test('Adventure: guide, authenticated actor, TV gate, 5 worlds and family results',()=>{for(const board of ['classic','demon','capybara','unicorn','duck']){let now=0,results=[];const a=createAdventureLan({now:()=>now,fast:true,onResult:r=>results.push(r)}),host={id:'p0',role:'host'},tv={id:'tv',role:'tv'},roster=Array.from({length:4},(_,i)=>({id:'p'+i,name:'Player '+i,avatar:'colour:blue',online:true,contestant:true}));a.start(roster,{board,recordFamily:true,showGuide:true});let m=a.view(host,true),id=m.id;assert.equal(m.guide,0);assert.throws(()=>a.command(tv,{match:id,type:'adventureGuide',value:1},true));a.command(host,{match:id,type:'adventureGuide',value:'start'},true);m=a.view(host,true);assert.equal(m.gate.kind,'intro');assert.throws(()=>a.command(host,{match:id,type:'adventureAck',seq:m.gate.seq},true));a.command(tv,{match:id,type:'adventureAck',seq:m.gate.seq},true);let n=0;while(n++<5000){m=a.view(host,true);const v=m.adventure;if(v.phase==='done')break;const actor={id:v.actor,role:v.actor===host.id?'host':'player'},action=v.phase==='target'?'target':'roll';assert.throws(()=>a.command(tv,{match:id,type:'adventureAction',action,revision:v.revision},true));a.command(actor,{match:id,type:'adventureAction',action,value:action==='target'?v.targets[0]:undefined,revision:v.revision},true);const gate=a.view(tv,true).gate;assert.throws(()=>a.command(actor,{match:id,type:'adventureAction',action,revision:v.revision},true));a.command(tv,{match:id,type:'adventureAck',seq:gate.seq},true);now+=1000}assert.ok(n<5000);assert.equal(results.length,1);assert.equal(results[0].players.reduce((n,p)=>n+p.stats.winningsPence,0),60000);assert.equal(results[0].players.filter(p=>p.unfinished).length,1);a.command(host,{match:id,type:'adventureReturn'},true);assert.equal(a.active(),false)}});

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
