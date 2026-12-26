'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{createSheepLan}=require('../games/sheep/sheep-lan');
test('3–8 contestants, private answers, no challenge, twelve rounds, results and return',()=>{
for(let count=3;count<=8;count++){
 let now=0,results=[];const ps=Array.from({length:count},(_,i)=>({id:'p'+i,name:'Player '+i,avatar:'colour:red',contestant:true,online:true}));const host={id:'p0',role:'host'},player={id:'p1',role:'player'},tv={id:'tv',role:'tv'};
 const game=createSheepLan({now:()=>now,fast:true,onResult:r=>results.push(r)});
 const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};
 const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=100000;game.tick()}assert.equal(game.testState().phase,phase)};
 game.start(ps,{voice:false,pack:'demo-full'});assert.equal(game.view(tv,true).phase,'loading');assert.throws(()=>cmd(player,'sheepAdvance'));until('answer');
 for(let round=0;round<12;round++){
 const st=game.testState(),q=st.engine.questions[round],a=q.answers[0].label,kind=st.engine.kinds[round];assert.equal(q.type==='choice',kind==='split'||kind==='room'||q.style==='pick');assert.equal(kind==='double',round===11);if([2,5,8].includes(round))assert(['split','room','black'].includes(kind));assert.equal(st.engine.round,round);{const html=game.view(tv,true).html;assert.equal((html.match(/data-pen-kind="intro"/g)||[]).length,count);assert.match(html,/sheep-person-answer waiting/);}
 assert.throws(()=>cmd(tv,'sheepSubmit',a));cmd(host,'sheepSubmit',a);assert.match(game.view(tv,true).html,/sheep-person-answer locked/);assert(!game.view(player,true).html.includes('✓ Answer locked'));assert.throws(()=>cmd(host,'sheepSubmit',a));
 for(let j=1;j<count;j++)cmd({id:'p'+j,role:'player'},'sheepSubmit',j===count-1?q.answers[1].label:a);
 if(q.type==='choice'){assert.equal(game.testState().phase,'locked');const html=game.view(tv,true).html;assert.equal((html.match(/data-pen-kind="answer" data-pen-count="0"/g)||[]).length,q.answers.length);assert.match(html,/sheep-split-path-members/);now+=100000;game.tick();assert.equal(game.testState().phase,'result');assert.equal((game.view(tv,true).html.match(/data-sheep-player=/g)||[]).length,count);assert.equal(game.view(tv,true).split,true);assert(!game.view(tv,true).html.includes('sheep-split-path-members'));}until('ready');assert.equal(game.testState().engine.sheep==='p'+(count-1),kind!=='black');
 if(round===0){assert.throws(()=>cmd(player,'sheepChallenge'));assert.throws(()=>cmd(host,'sheepReview',{uphold:true}));assert(!game.view(player,true).html.includes('Challenge decision'));assert(!game.view(host,true).html.includes('Review round'));assert.equal(game.view(tv,true).deadline-now,5000)}
 cmd(host,'sheepAdvance');if(round!==11){assert.equal(game.view(tv,true).phase,'roundIntro');if(game.testState().engine.kinds[round+1]!=='standard')assert.match(game.view(tv,true).html,/sheep-special-intro/);else assert.equal((game.view(tv,true).html.match(/data-pen-kind="intro"/g)||[]).length,count);until('answer');}
 }
 until('done');assert.equal(results.length,1);assert.equal(results[0].contentMode,'demo');assert.equal(results[0].sheep.id,'p'+(count-1));cmd(host,'return');assert(!game.active());
}
});
test('deadline, missing answer penalty, no host corrections and replay',()=>{
 let now=0;const ps=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true}));const host={id:'p0',role:'host'},tv={id:'tv',role:'tv'};const game=createSheepLan({now:()=>now,fast:true});game.start(ps,{voice:false,answerSeconds:10});
 const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=100000;game.tick()}assert.equal(game.testState().phase,phase)};
 const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};
 until('answer');const q=game.testState().engine.questions[0],a=q.answers[0].label;cmd(host,'sheepSubmit',a);cmd({id:'p1',role:'player'},'sheepSubmit',a);now=game.testState().deadline;assert.throws(()=>cmd({id:'p2',role:'player'},'sheepSubmit',a));until('ready');assert.equal(game.testState().engine.sheep,'p2');assert.equal(game.testState().engine.players[2].cash,-2500);
 assert.throws(()=>cmd(host,'sheepReview',{corrections:{p2:a},sheep:null}));assert.equal(game.testState().engine.players[2].cash,-2500);assert.equal(game.testState().engine.sheep,'p2');cmd(host,'sheepAbort');game.start(ps,{voice:false});assert.equal(game.testState().engine.sheep,null);game.stop();
});

test('Sheep pens reveal only disclosed answers and regroup after host review',()=>{
 const {renderPens}=require('../games/sheep/sheep-shared'),html=(s,r,result=null)=>renderPens(s,{revealed:r,result,avatar:()=>'<i></i>',formatCash:n=>String(n)});
 const ps=['a','b','c','d'].map(id=>({id,name:id,cash:0}));
 const s={players:ps,answers:{a:'Apple',b:'SecretPear',c:'Apple'},sheep:null,attempts:{}};
 const early=html(s,1);assert(early.includes('Apple'));assert(!early.includes('SecretPear'));assert(early.includes('data-pen-kind="waiting" data-pen-count="3"'));
 const full=html(s,4);assert(full.includes('SecretPear'));assert.equal((full.match(/data-pen-kind="answer"/g)||[]).length,2);assert(full.includes('data-pen-kind="answer" data-pen-count="2"'));assert(full.includes('data-pen-kind="missed" data-pen-count="1"'));
 s.answers.b='Apple';s.sheep='d';const result={awards:{a:5000,b:5000,c:5000,d:0},penalties:{a:0,b:0,c:0,d:2500}};
 const final=html(s,4,result);assert.equal((final.match(/data-pen-kind="answer"/g)||[]).length,1);assert(final.includes('data-pen-count="3"'));assert(final.includes('WINNING FLOCK'));assert(final.includes('-2500'));assert(!final.includes('SecretPear'));
});
test('private packs reserve questions, rotate across starts, draw specials for rounds 3, 6 and 9 and a Double finale',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{preparePrivateSheep}=require('../games/sheep/sheep-content');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sheep-pack-')),file=path.join(dir,'pack.json'),usage=path.join(dir,'usage.json');
 try{const q=(id,type,n)=>({id,type,prompt:type==='open'?'Open '+id:'Would you rather choose '+id+'?',answers:Array.from({length:n},(_,i)=>({label:'Answer '+i,aliases:[]}))});
 const questions=[...Array.from({length:30},(_,i)=>q('o-'+i,'open',4)),...Array.from({length:2},(_,i)=>q('b-'+i,'choice',2)),...Array.from({length:2},(_,i)=>q('m-'+i,'choice',3))];
 fs.writeFileSync(file,JSON.stringify({version:1,packs:[{id:'family-mix',label:'Family Mix',questions}]}));
 assert.equal(preparePrivateSheep(path.join(dir,'absent.json'),usage),null);
 const first=preparePrivateSheep(file,usage,()=>0);assert.equal(first.questions.length,12);assert(['split','black'].includes(first.kinds[2])&&['split','black'].includes(first.kinds[5])&&first.kinds[2]!==first.kinds[5]);assert.equal(first.kinds[8],'standard','no Who in the Room? questions in this pack');assert.equal(first.kinds[11],'double');assert(first.questions.every((q,i)=>(q.type==='choice')===(first.kinds[i]==='split')));first.commit();
 const second=preparePrivateSheep(file,usage,()=>0);assert(!second.questions.some(q=>first.questions.some(x=>x.id===q.id)));second.commit();
 const third=preparePrivateSheep(file,usage,()=>0);assert.equal(new Set(third.questions.map(q=>q.id)).size,12);
 let now=0;const game=createSheepLan({now:()=>now,fast:true,privatePackFile:file,privateUsageFile:usage});
 
 const roster=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true})),tv={id:'tv',role:'tv'};
 const oldUsage=fs.readFileSync(usage,'utf8');assert.deepEqual(game.packSummary(),{fullAvailable:true,adultAvailable:true});
 game.start(roster,{voice:false,pack:'demo'});assert.equal(game.testState().engine.questions.length,12);const demoId=game.testState().engine.questions[0].prompt;assert(!questions.some(q=>q.prompt===demoId));game.stop();assert.equal(fs.readFileSync(usage,'utf8'),oldUsage,'demo never consumes private questions');
 // Release build: with no pack named, an installed private pack is played (demo only when it is missing).
 game.start(roster,{voice:false});assert(questions.some(q=>q.prompt===game.testState().engine.questions[0].prompt),'default start uses the private pack');game.stop();
 game.start(roster,{voice:false,pack:'full'});assert.equal(game.testState().engine.questions.length,12);assert.equal(game.view(tv,true).settings.pack,'full');assert.match(game.view(tv,true).html,/sheep-holding-logo/);now+=100000;game.tick();assert(game.view(tv,true).html.includes('Family Mix'));game.stop();
 questions[0].answers[1].aliases=['Answer 0'];fs.writeFileSync(file,JSON.stringify({version:1,packs:[{id:'family-mix',label:'Family Mix',questions}]}));assert.throws(()=>preparePrivateSheep(file,usage),/private Sheep pack is invalid/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('Sheep prepares actual accepted answers live, uses exact audio or fixed reactions without exposing unrevealed answers',()=>{
 const D=require('../dialogue/sheep'),texts=prefix=>D.lines.filter(l=>l.id===prefix||new RegExp('^'+prefix+'-\\d+$').test(l.id)).map(l=>l.text);
 let now=0,queued=[],ready=new Set([...texts('reaction'),...texts('holding')]);
 const ps=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true}));
 const host={id:'p0',role:'host'},tv={id:'tv',role:'tv'};
 const game=createSheepLan({now:()=>now,fast:true,prepareLive:(text,slot,priority)=>queued.push({text,slot,priority}),chooseVoice:(text,{fallback=[]}={})=>ready.has(text)?{text,bank:true,voice:'rich',slot:1,duration:100}:null,chooseSequence:parts=>parts.every(t=>ready.has(t))?{parts,bank:true,voice:'rich',slot:1,duration:100}:null});
 const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=1000;game.tick()}assert.equal(game.testState().phase,phase)};
 const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};
 game.start(ps,{voice:true,acceptUnlisted:false});const questions=game.testState().engine.questions;assert(queued.some(x=>x.text===questions[0].prompt));until('answer');
 const a=questions[0].answers[0].label,b=questions[0].answers[1].label;
 cmd(host,'sheepSubmit',a);assert(queued.some(x=>x.text===a&&x.priority===25));assert.throws(()=>cmd({id:'p1',role:'player'},'sheepSubmit','invalid-not-a-real-answer-xx'));assert(!queued.some(x=>x.text==='invalid-not-a-real-answer-xx'));
 cmd({id:'p1',role:'player'},'sheepSubmit',b);cmd({id:'p2',role:'player'},'sheepSubmit',b);assert.equal(game.testState().phase,'locked');ready.add(a);until('roundtable');
 let v=game.view(tv,true);assert.equal(v.cues[0].text,a);assert.equal(v.cues[0].voice,'rich');assert.equal(game.view({id:'p2',role:'player'},true).cues.length,0);
 now+=1000;game.tick();assert.equal(game.testState().phase,'sheepWalk');assert.equal(game.view(tv,true).cues.length,0);until('roundtable');v=game.view(tv,true);const reaction=v.cues[0].text;assert(texts('reaction').includes(reaction));assert.equal(v.cues[0].voice,'rich');assert(v.html.includes(b));ready.add(b);assert.equal(game.view(tv,true).cues[0].text,reaction);
 now+=1000;game.tick();assert.equal(game.testState().phase,'sheepWalk');until('roundtable');v=game.view(tv,true);assert.equal(v.cues[0].text,b);game.stop();
});

test('Sheep voice catalogue includes the installed family or demo content and optional After Dark prompts and fixed choices only, without consuming rotation',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sheep-voice-catalogue-')),file=path.join(dir,'private.json'),usage=path.join(dir,'usage.json');
 try{
  const game=createSheepLan({fast:true,privatePackFile:file,privateUsageFile:usage});
  const demo=[...globalThis.SheepQuestions.filter(q=>q.type==='open'),...globalThis.SheepDemoContext,...globalThis.SheepDemoPicks,...globalThis.SheepDemoRoom];
  const adult=require('../games/sheep/sheep-content').adultSheep().all;assert.ok(adult.length>=60);
  const expected=qs=>new Set([...qs.map(q=>q.prompt),...qs.filter(q=>q.type==='choice'||q.type==='pick').flatMap(q=>q.answers.map(a=>a.label))]);
  const check=(qs,lines)=>{assert.deepEqual(new Set(lines.map(x=>x.text)),expected(qs));assert.equal(lines.length,expected(qs).size);for(const x of lines){assert.equal(x.id,'content-'+crypto.createHash('sha256').update(x.text).digest('hex').slice(0,20));assert.equal(x.slot,1);assert(['question','answer'].includes(x.kind));}};
  check([...demo,...adult],game.voiceContent());
  const q=(id,type,n)=>({id,type,prompt:type==='open'?'Private prompt '+id:'Would you rather choose '+id+'?',answers:Array.from({length:n},(_,i)=>({label:type==='open'?'Hidden open label '+id+' '+i:'Fixed choice '+i,aliases:['Alias '+id+' '+i]}))});
  const questions=[...Array.from({length:8},(_,i)=>q('o-'+i,'open',4)),q('b-1','choice',2),q('m-1','choice',3)];
  fs.writeFileSync(file,JSON.stringify({version:1,packs:[{id:'private-test',label:'Private test',questions}]}));
  const lines=game.voiceContent();check([...questions,...adult],lines);
  assert(!lines.some(x=>x.text.startsWith('Hidden open label')||x.text.startsWith('Alias ')));
  const familyLines=lines.filter(x=>expected(questions).has(x.text));check(questions,familyLines);
  assert.equal(familyLines.filter(x=>x.kind==='question').length,10);
  assert.equal(familyLines.filter(x=>x.kind==='answer').length,3);
  assert.deepEqual(game.voiceContent(),lines);assert(!fs.existsSync(usage));assert(!fs.existsSync(path.join(dir,'usage-adult.json')));
  fs.unlinkSync(file);check([...demo,...adult],game.voiceContent());
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

 test('Sheep reveal order rotates each round and pens reward equal revealed leaders without leaking future answers',()=>{const {renderPens,revealOrder}=require('../games/sheep/sheep-shared'),players=['a','b','c','d'].map(id=>({id,name:id,cash:0})),state={players,round:0,answers:{a:'Apple',b:'Banana',c:'Cherry',d:'Date'},sheep:null,attempts:{}};const render=n=>renderPens(state,{revealed:n,avatar:()=>'<i></i>'});for(let r=0;r<5;r++){state.round=r;assert.deepEqual(revealOrder(state).map(p=>p.id),players.slice(r%4).concat(players.slice(0,r%4)).map(p=>p.id));}state.round=1;let html=render(1);assert(html.includes('Banana'));assert(!html.includes('Cherry'));assert(!html.includes('Apple'));assert(html.includes('data-pen-kind="waiting" data-pen-count="3"'));assert.equal((render(2).match(/sheep-pen-premium /g)||[]).length,2);assert.equal((render(4).match(/sheep-pen-premium /g)||[]).length,4);state.answers.c='Banana';html=render(4);assert.equal((html.match(/sheep-pen-premium /g)||[]).length,1);assert(html.indexOf('Banana')<html.indexOf('Date'));assert(!html.includes('WINNING FLOCK'));});

test('farm art follows row capacity, including compact tied and leading groups',()=>{
 const {renderPens}=require('../games/sheep/sheep-shared');
 const players=Array.from({length:8},(_,i)=>({id:String(i),name:'Player '+i,cash:0}));
 const s={players,round:0,answers:Object.fromEntries(players.map(p=>[p.id,'Answer '+p.id])),attempts:{}};
 const render=n=>renderPens(s,{revealed:n,avatar:()=>'<i></i>'});
 const sizes=['large','medium','small','compact'];
 for(let n=1;n<=8;n++){const html=render(n),top=Math.ceil(n/2),bottom=n-top;
  const rows=html.split(/class="sheep-pen-row sheep-pen-(?:top|bottom)"/).slice(1);
  for(const [i,count] of [top,bottom].entries())assert.deepEqual([...rows[i].matchAll(/data-pen-size="([^"]+)"/g)].map(m=>m[1]),Array(count).fill(sizes[count-1]));
  assert.equal((html.match(/-premium\.png/g)||[]).length,n);assert(!html.includes('WINNING FLOCK'));
 }
 s.answers['1']=s.answers['0'];let html=render(8);assert.equal((html.match(/-premium\.png/g)||[]).length,1);assert.equal((html.match(/-standard\.png/g)||[]).length,6);assert(html.includes('sheep-hay'));
 s.answers['3']=s.answers['2'];html=render(8);assert.equal((html.match(/-premium\.png/g)||[]).length,2);
 s.answers['7']='';html=render(8);assert.match(html,/sheep-pen-missed[^>]+-standard\.png/);
});

test('Sheep suspense walk delays disclosure on every screen and remains pausable',()=>{
 let t=0;const ps=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',online:true,contestant:true})),host={id:'p0',role:'host'},tv={id:'tv',role:'tv'},phone={id:'p1',role:'player'},game=createSheepLan({now:()=>t,fast:true});
 game.start(ps,{voice:false,animations:true});const cmd=(a,type,value)=>{const v=game.view(a,true);game.command(a,{matchId:v.id,serial:v.serial,type,value},true);};const step=()=>{t+=100000;game.tick()};const until=phase=>{for(let i=0;i<50&&game.testState().phase!==phase;i++)step();assert.equal(game.testState().phase,phase);};until('answer');const q=game.testState().engine.questions[0],a=q.answers[0].label,b=q.answers[1].label;
 cmd(host,'sheepSubmit',a);cmd(phone,'sheepSubmit',a);cmd({id:'p2',role:'player'},'sheepSubmit',b);until('sheepWalk');assert.equal(game.view(tv,true).walk.playerIndex,0);assert.ok(!game.view(tv,true).html.includes(' says… '));assert.ok(!game.view(phone,true).html.includes(' says… '));cmd(tv,'sheepAck');assert.equal(game.view(tv,true).phase,'sheepWalk');cmd(host,'sheepPause');step();assert.equal(game.view(tv,true).phase,'sheepWalk');cmd(host,'sheepPause');step();assert.equal(game.view(tv,true).phase,'roundtable');assert.ok(game.view(tv,true).html.includes('P0 says… '+a));assert.equal(game.view(tv,true).html.split('P0 says… '+a).length,2);assert.ok(game.view(phone,true).html.includes('P0 SAYS…</small><b>'+a+'</b>'));assert.match(game.view(phone,true).html,/data-shp="react"/);until('ready');game.stop();
});

test('eight players progress from question one through question two with no audio acknowledgements',()=>{
 let now=0;const players=Array.from({length:8},(_,i)=>({id:'p'+i,name:'Player '+i,avatar:'colour:red',contestant:true,online:true})),host={id:'p0',role:'host'},tv={id:'tv',role:'tv'},game=createSheepLan({now:()=>now,fast:false,privatePackFile:null,privateUsageFile:null});
 const tick=()=>{now+=20000;game.tick();};const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++)tick();assert.equal(game.testState().phase,phase);};const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{type,value,matchId:v.id,serial:v.serial},true);};
 game.start(players,{voice:true,animations:true,pack:'demo',howToOffer:false});until('intro');assert(!game.view(tv,true).html.includes('Answer privately on your phone'));tick();assert.equal(game.testState().phase,'roundIntro');until('answer');
 for(let round=0;round<2;round++){assert.equal(game.testState().engine.round,round);const q=game.testState().engine.questions[round],a=q.answers[0].label;for(let i=0;i<8;i++)cmd(i?{id:'p'+i,role:'player'}:host,'sheepSubmit',a);
 if(q.type!=='choice'){until('sheepWalk');cmd(host,'sheepPause');tick();assert(game.view(tv,true).paused);cmd(host,'sheepPause');}until('ready');assert.equal(game.view(tv,true).waitingForHost,false);assert.match(game.view(host,true).html,/class="btn sheep-next-round"/);cmd(host,'sheepAdvance');until('answer');}
 assert.equal(game.testState().engine.round,2);game.stop();
});

test('pen layout keys remain stable when group rank and size change; each has one gate marker',()=>{const {renderPens}=require('../games/sheep/sheep-shared'),players=['a','b','c','d'].map(id=>({id,name:id,cash:0})),state={players,round:0,answers:{a:'Apple',b:'Pear',c:'Pear',d:'Apple'},attempts:{}};const render=n=>renderPens(state,{revealed:n,avatar:()=>'<i></i>'});const first=render(1),next=render(3);assert.match(first,/data-pen-key="answer:Apple"/);assert.match(next,/data-pen-key="answer:Apple"/);assert.match(next,/data-pen-key="answer:Pear"/);assert.equal((next.match(/class="sheep-gate-point"/g)||[]).length,2);assert(!first.includes('Pear'));});

test('decisive final walk lasts 8.5 seconds, remains concealed and cannot be shortened by display acknowledgements',()=>{
 let now=0;const players=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true})),host={id:'p0',role:'host'},tv={id:'tv',role:'tv'},phone={id:'p1',role:'player'},game=createSheepLan({now:()=>now,fast:false,privatePackFile:null,privateUsageFile:null});
 const tick=ms=>{now+=ms;game.tick();};const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++)tick(20000);assert.equal(game.testState().phase,phase);};const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{type,value,matchId:v.id,serial:v.serial},true);};
 game.start(players,{voice:false,animations:true});until('answer');const q=game.testState().engine.questions[0],a=q.answers[0].label,b=q.answers[1].label;
 cmd(host,'sheepSubmit',a);cmd(phone,'sheepSubmit',b);cmd({id:'p2',role:'player'},'sheepSubmit',b);
 until('sheepWalk');assert.equal(game.view(tv,true).walk.duration,2200);tick(2200);assert.equal(game.view(tv,true).phase,'roundtable');until('sheepWalk');assert.equal(game.view(tv,true).walk.duration,2200);tick(2200);until('sheepWalk');
 const v=game.view(tv,true);assert.equal(v.walk.playerIndex,2);assert.equal(v.walk.suspense,true);assert.equal(v.walk.duration,8500);assert.equal(v.walk.remaining,8500);
 tick(4000);cmd(tv,'sheepAck');assert.equal(game.view(tv,true).phase,'sheepWalk');assert.ok(game.view(tv,true).html.includes('P2 says…'));assert.ok(!game.view(tv,true).html.includes('P2 says… '+b));assert.ok(!game.view(phone,true).html.includes('P2 says'));
 cmd(host,'sheepPause');tick(10000);assert.equal(game.view(tv,true).walk.remaining,4500);cmd(host,'sheepPause');tick(4499);assert.equal(game.view(tv,true).phase,'sheepWalk');tick(1);assert.equal(game.view(tv,true).phase,'roundtable');assert.ok(game.view(tv,true).html.includes('P2 says'));assert.ok(game.view(phone,true).html.includes('P2 SAYS…'));game.stop();
});

test('fixed twelve-round demo advances automatically and presents awards before final results',()=>{
 let now=0,results=[];const players=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true})),host={id:'p0',role:'host'},tv={id:'tv',role:'tv'},game=createSheepLan({now:()=>now,fast:true,onResult:r=>results.push(r)});
 assert.deepEqual(game.packSummary(),{fullAvailable:false,adultAvailable:true});assert.throws(()=>game.start(players,{pack:'full'}),/not installed/);assert(!game.active());assert.throws(()=>game.start(players,{pack:'unknown'}),/valid Sheep question pack/);
 const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=100000;game.tick();}assert.equal(game.testState().phase,phase);};const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{type,value,matchId:v.id,serial:v.serial},true);};
 game.start(players,{pack:'demo',voice:false});until('answer');assert.match(game.view(tv,true).html,/ROUND 1 \/ 12/);const q=game.testState().engine.questions[0];assert.equal(game.testState().engine.questions.length,12);
 for(let i=0;i<3;i++)cmd(i?{id:'p'+i,role:'player'}:host,'sheepSubmit',q.answers[0].label);
 until('sheepWalk');let html=game.view(tv,true).html;assert.match(html,/sheep-farm-stage/);assert.match(html,/<p class="sheep-caption" aria-live="polite">[^<]+ says…(?:<span class="sheep-commentary-host"|<\/p>)/);assert.match(html,/sheep-result-slot sheep-slot-empty/);until('roundtable');html=game.view(tv,true).html;assert.match(html,/<p class="sheep-caption" aria-live="polite">[^<]+<span class="sheep-reactions"><\/span>(?:<span class="sheep-commentary-host"|<\/p>)/);until('ready');html=game.view(tv,true).html;assert.match(html,/<p class="sheep-caption" aria-live="polite">(?:<span class="sheep-commentary-host"|<\/p>)/);assert.match(html,/sheep-current-answer sheep-slot-empty/);assert.match(game.view(host,true).html,/Next round/);now+=12000;game.tick();until('answer');for(let r=1;r<10;r++){assert.equal(game.testState().engine.round,r);const q=game.testState().engine.questions[r];for(let i=0;i<3;i++)cmd(i?{id:'p'+i,role:'player'}:host,'sheepSubmit',q.answers[0].label);until('ready');now+=12000;game.tick();if(r<11)until('answer');}until('awards');assert.equal(game.view(tv,true).done,false);assert.match(game.view(tv,true).html,/END OF GAME/);assert.equal(results.length,0);until('done');assert.equal(game.testState().engine.round,11);assert.equal(results.length,1);assert.equal(results[0].recordMode,'test');assert.equal(results[0].gloryEligible,false);cmd(host,'return');assert(!game.active());
});

test('cottage pen colours, ground and staged vector construction preserve geometry',()=>{
 const {renderPens,cottageFence,cottageGround}=require('../games/sheep/sheep-shared'),players=['a','b','c'].map(id=>({id,name:id,cash:0})),state={players,round:0,answers:{a:'Bus',b:'Bus',c:'Car'},sheep:'a'};
 const result={awards:{a:0,b:5000,c:0},penalties:{a:0,b:0,c:0}};
 const html=renderPens(state,{revealed:3,result,avatar:()=>'<i></i>'});assert.match(html,/sheep-pen-winning/);assert(!html.includes('sheep-pen-sheep'));assert(!renderPens(state,{revealed:0,avatar:()=>'<i></i>'}).includes('sheep-pen-sheep'));
 const oak=cottageFence(500,240,'north'),gold=cottageFence(500,240,'north','gold'),pink=cottageFence(500,240,'north','pink'),both=cottageFence(500,240,'north','both');
 for(const svg of [oak,gold,pink,both])assert.match(svg,/viewBox="0 0 500 240"/);assert(gold.includes('#d9aa38'));assert(pink.includes('#d46d9a'));assert(both.includes('#d9aa38')&&both.includes('#f19cbe'));
 assert(!cottageFence(500,240,'north','oak',0).includes('<ellipse cy="-7"'));assert(cottageFence(500,240,'north','oak',.4).includes('<ellipse cy="-7"'));assert(!cottageFence(500,240,'north','oak',.4).includes('stroke-width="18"'));assert(oak.includes('stroke-width="18"'));
 const ground=cottageGround(1600,900,{x:40,y:140,w:380,h:620},{x:450,y:420,w:1100,h:64},[{x:450,y:140,w:1100,h:280,gate:'south',build:1}]);assert(ground.includes('clipPath id="track"')&&!ground.includes('NaN'));
});

test('new Sheep pens alternate rows in first appearance order even when group sizes change',()=>{const {renderPens}=require('../games/sheep/sheep-shared'),players=Array.from({length:8},(_,i)=>({id:String(i),name:'P'+i,cash:0})),state={players,round:0,answers:{0:'A',1:'B',2:'C',3:'B',4:'D',5:'E',6:'A',7:'F'}};const rows=n=>renderPens(state,{revealed:n,avatar:()=>'<i></i>'}).split(/class="sheep-pen-row sheep-pen-(?:top|bottom)"/).slice(1).map(x=>[...x.matchAll(/data-pen-key="answer:([^"]+)"/g)].map(m=>m[1]));assert.deepEqual(rows(1),[['A'],[]]);assert.deepEqual(rows(3),[['A','C'],['B']]);assert.deepEqual(rows(4),[['A','C'],['B']]);assert.deepEqual(rows(8),[['A','C','E'],['B','D','F']]);const intro=renderPens(state,{preview:true,avatar:()=>'<i></i>'});assert.equal((intro.match(/data-pen-kind="intro"/g)||[]).length,8);assert(!intro.includes('data-pen-key="answer:'));});

test('personal pens mark only the Sheep and positive eligible cash leaders; choice pens start empty and never disclose submissions early',()=>{const {renderPens}=require('../games/sheep/sheep-shared'),players=[{id:'a',name:'A',cash:10000},{id:'b',name:'B',cash:5000},{id:'c',name:'C',cash:15000}],state={players,round:0,answers:{a:'Fly',b:'Invisible',c:'Fly'},sheep:'c'},avatar=()=>'<i></i>';const personal=renderPens(state,{preview:true,avatar});assert.match(personal,/sheep-pen-leader sheep-pen-intro[^>]+data-pen-key="intro:a"/);assert.match(personal,/sheep-pen-sheep sheep-pen-intro[^>]+data-pen-key="intro:c"/);const choices=['Fly','Invisible'];const before=renderPens(state,{choices,revealed:0,avatar});assert.equal((before.match(/data-pen-kind="answer" data-pen-count="0"/g)||[]).length,2);assert(!before.includes('sheep-pen-sheep'));const after=renderPens(state,{choices,revealed:1,avatar});assert.match(after,/data-pen-count="1" data-pen-key="answer:Fly"/);assert.match(after,/data-pen-count="0" data-pen-key="answer:Invisible"/);assert(!after.includes('sheep-pen-sheep'));});

 test('Golden Fleece rolls once per match at ten percent, waits for its chosen round and picks a paid flock member',()=>{const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'sheep-fleece-')),file=path.join(dir,'sheep-private-packs.json');try{const q=(id,n)=>({id,prompt:n===4?'Open '+id:'Would you rather choose '+id+'?',type:n===4?'open':'choice',answers:Array.from({length:n},(_,i)=>({label:'Answer '+i,aliases:[]}))});const questions=[...Array.from({length:10},(_,i)=>q('open-'+i,4)),q('binary',2),q('multi',3)];fs.writeFileSync(file,JSON.stringify({version:1,packs:[{id:'fleece-fixture',label:'Test',questions}]}));let now=0,rolls=[.0999,.15,.999],grants=[];const ps=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true}));const game=createSheepLan({now:()=>now,fast:true,privatePackFile:file,privateUsageFile:null,luckyRandom:()=>{assert(rolls.length);return rolls.shift()},luckyAvailable:()=>true,luckyGrant:(g,m,id)=>{grants.push([g,id]);return true}}),host={id:'p0',role:'host'},tv={id:'tv',role:'tv'};const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=100000;game.tick()}assert.equal(game.testState().phase,phase)};const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};game.start(ps,{pack:'full',voice:false,autoAdvance:false});for(let round=0;round<3;round++){until('answer');const a=game.testState().engine.questions[round].answers;for(let j=0;j<3;j++)cmd(j===0?host:{id:'p'+j,role:'player'},'sheepSubmit',a[j===2?1:0].label);let reveal=null;for(let i=0;i<100&&game.testState().phase!=='ready';i++){now+=100000;game.tick();const v=game.view(tv,true);if(v.luckyRevealPlayer)reveal=v;}assert.equal(game.testState().phase,'ready');assert.equal(grants.length,round?1:0);if(round===1){assert.equal(reveal.luckyRevealPlayer,'p1');assert.match(reveal.html,/Golden Fleece!/);}else assert.equal(reveal,null);cmd(host,'sheepAdvance');}assert.deepEqual(grants,[['sheep','p1']]);assert.equal(rolls.length,0);game.stop();}finally{fs.rmSync(dir,{recursive:true,force:true});}});

test('A lone Sheep has pink rails at result, never when sharing an answer pen',()=>{const {renderPens}=require('../games/sheep/sheep-shared'),players=[{id:'a',name:'A',cash:0},{id:'b',name:'B',cash:0},{id:'c',name:'C',cash:0}],state={players,round:0,answers:{a:'One',b:'Two',c:'Two'},sheep:'a'},avatar=()=>'<i></i>',result={awards:{a:0,b:0,c:0},penalties:{a:0,b:0,c:0}};assert.match(renderPens(state,{result,avatar}),/sheep-pen-sheep sheep-pen-answer[^>]+data-pen-key="answer:One"/);state.sheep='b';assert(!renderPens(state,{result,avatar}).includes('sheep-pen-sheep'));});

test('Sheep answer matching forgives plurals, articles and small typos, and only when one listed answer is clearly closest',()=>{
 const E=require('../games/sheep/sheep-engine');const q={type:'open',prompt:'Name a farm animal.',answers:[{label:'Cow'},{label:'Horse'},{label:'Goat'},{label:'Coat hanger'},{label:'Blue tit'},{label:'Custard cream'},{label:'Broccoli'}]};
 for(const [input,label] of [['cows','Cow'],['a cow','Cow'],['The Horses','Horse'],['goats','Goat'],['blu tit','Blue tit'],['bluetit','Blue tit'],['custard creams','Custard cream'],['brocoli','Broccoli'],['brocolli','Broccoli']])assert.equal(E.matchAnswer(q,input),label,input);
 for(const input of ['cat','coat','pig','dog','','   '])assert.equal(E.matchAnswer(q,input),null,input);
 assert.equal(E.unlistedAnswer(q,'pig',[]),'Pig');assert.equal(E.unlistedAnswer(q,'Piglets',['Piglet','Cow']),'Piglet');assert.equal(E.unlistedAnswer(q,'  sheep  dog ',[]),'Sheep dog');
});

test('Sheep accepts unlisted answers as their own pen, grouped with matching entries, but still fines blanks and keeps choices strict',()=>{
 const E=require('../games/sheep/sheep-engine');const open={type:'open',prompt:'Open',answers:[{label:'Red'},{label:'Blue'}]},choice={type:'choice',prompt:'Pick',answers:[{label:'Yes'},{label:'No'}]};
 const roster=['a','b','c','d'].map(id=>({id,name:id}));const g=E.create(roster,[open,...Array(9).fill(open)].map((q,i)=>i===2?choice:q),()=>.5,null,{acceptUnlisted:true});
 assert(g.submit('a','Purple'));assert(g.submit('b','purples'));assert(g.submit('c','reds'));assert.deepEqual({...g.state.answers},{a:'Purple',b:'Purple',c:'Red'});assert(g.state.unlisted.a&&g.state.unlisted.b&&!g.state.unlisted.c);
 assert(!g.submit('d','   '));g.reveal();assert.deepEqual(g.state.result.groups.map(x=>x.answer),['Purple','Red']);assert.equal(g.state.result.penalties.d,2500);assert.equal(g.state.result.sheep,'d');assert.equal(g.state.result.awards.a,5000);
 g.next();assert.deepEqual({...g.state.unlisted},{});g.next();
 const strict=E.create(roster,Array(10).fill(open),()=>.5);assert(!strict.submit('a','Purple'));
 g.submit('a','Red');for(const id of ['b','c','d'])g.submit(id,'Blue');g.reveal();g.next();assert(!g.submit('a','Maybe'),'Split the Flock only takes its fixed choices');assert(g.submit('a','yes'));
});

const sheepHost={id:'p0',role:'host'},sheepTv={id:'tv',role:'tv'};
function sheepFixture(options={},players=3){let now=0;const results=[];const ps=Array.from({length:players},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true}));const game=createSheepLan({now:()=>now,fast:true,onResult:r=>results.push(r),...options});const tick=(ms=100000)=>{now+=ms;game.tick()};const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++)tick();assert.equal(game.testState().phase,phase)};const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};return {game,ps,results,tick,until,cmd,step:()=>{now+=1;game.tick()}};}

test('Sheep How to Play: Rich asks after the welcome, only the host answers, Yes plays five voiced slides, No and timeout go straight to round 1',()=>{
 const D=require('../dialogue/sheep'),{guidePages}=require('../games/sheep/sheep-shared');
 for(const choice of [true,false,null]){const f=sheepFixture();f.game.start(f.ps,{voice:false});f.until('intro');assert(D.lines.filter(l=>/^welcome/.test(l.id)).some(l=>l.text===f.game.view(sheepTv,true).html.match(/sheep-caption[^>]*>([^<]*)/)?.[1]?.replace(/&#39;/g,"'")),'Short welcome caption');
  f.step();f.step();assert.equal(f.game.testState().phase,'howOffer');let tv=f.game.view(sheepTv,true);assert.match(tv.html,/Need the rules explained\?/);assert.match(f.game.view(sheepHost,true).html,/lanSheepCommand\('howTo',true\)/);assert.equal(f.game.view(sheepHost,true).actionWindow,tv.id+':howto');assert.doesNotMatch(f.game.view({id:'p1',role:'player'},true).html,/howTo',true/);
  assert.throws(()=>f.cmd({id:'p1',role:'player'},'howTo',true),/Host only/);
  if(choice===null){f.tick();}else f.cmd(sheepHost,'howTo',choice);
  if(choice===true){const seen=[];for(let i=0;i<20&&f.game.testState().phase!=='roundIntro';i++){const v=f.game.view(sheepTv,true);const t=v.html.match(/HOW TO PLAY · (\d) \/ 5/);if(t&&!seen.includes(t[1]))seen.push(t[1]);f.step();}assert.deepEqual(seen,['1','2','3','4','5']);for(const page of guidePages())assert(D.lines.some(l=>l.id===page.line),page.line);}
  else{f.step();}
  f.until('answer');assert.equal(f.game.testState().engine.round,0);f.game.stop();}
 const off=sheepFixture();off.game.start(off.ps,{voice:false,howToOffer:false});off.until('intro');off.step();assert.equal(off.game.testState().phase,'roundIntro');
 const skip=sheepFixture();skip.game.start(skip.ps,{voice:false});skip.until('howOffer');skip.cmd(sheepHost,'howTo',true);skip.step();assert.match(skip.game.view(sheepHost,true).html,/Skip guide/);skip.cmd(sheepHost,'howToSkip');skip.step();assert.equal(skip.game.testState().phase,'roundIntro');
});

test('Sheep answer reactions: phones react to the revealed answer, TV shows counts, own reactions are not counted and Most liked can be awarded',()=>{
 const f=sheepFixture();f.game.start(f.ps,{voice:false,howToOffer:false});f.until('answer');const q=f.game.testState().engine.questions[0];for(let i=0;i<3;i++)f.cmd(i?{id:'p'+i,role:'player'}:sheepHost,'sheepSubmit',q.answers[0].label);
 f.until('roundtable');const order=require('../games/sheep/sheep-shared').revealOrder(f.game.testState().engine),first=order[0].id,other=f.ps.find(p=>p.id!==first).id,phone=f.game.view({id:other,role:'player'},true);assert.match(phone.html,/sheep-react-btn/);
 const react=(id,emoji,index=0)=>f.game.command({id,role:id==='p0'?'host':'player'},{matchId:phone.id,serial:-1,type:'sheepReact',value:{index,emoji}},true);
 react(other,'😂');react(first,'👏');assert.match(f.game.view(sheepTv,true).html,/<span class="sheep-reactions">😂 1 · 👏 1<\/span>/);assert.match(f.game.view({id:other,role:'player'},true).html,/aria-pressed="true"[^>]*>😂/);
 react(other,'😂');assert.match(f.game.view(sheepTv,true).html,/<span class="sheep-reactions">👏 1<\/span>/);react(other,'😂');
 assert.throws(()=>react(other,'💩'),/Unknown reaction/);assert.throws(()=>react(other,'😂',1),/Reactions closed/);assert.throws(()=>f.game.command(sheepTv,{matchId:phone.id,serial:-1,type:'sheepReact',value:{index:0,emoji:'😂'}},true),/Contestants only/);
 f.until('ready');assert.throws(()=>react(other,'😂'),/Reactions closed/);
 f.game.command(sheepHost,{matchId:phone.id,serial:f.game.view(sheepHost,true).serial,type:'finishEarly'},true);const r=f.results[0];assert.equal(r.players.find(p=>p.id===first).stats.likes,1,'own reaction not counted');assert.equal(r.players.find(p=>p.id===other).stats.likes,0);
});

test('Sheep Golden Fleece misses on a roll of ten percent or more and never appears in test matches',()=>{
 let rolls=[.1];const f=sheepFixture({luckyRandom:()=>rolls.shift()??0,luckyAvailable:()=>true,luckyGrant:()=>{throw Error('no grant')}});f.game.start(f.ps,{voice:false,howToOffer:false});assert.equal(rolls.length,1,'demo matches never roll');f.game.stop();
});

test('Sheep result record carries the cash breakdown used by the final results table',()=>{
 const f=sheepFixture();f.game.start(f.ps,{voice:false,howToOffer:false,pack:'demo'});for(let r=0;r<10;r++){f.until('answer');const q=f.game.testState().engine.questions[r];for(let i=0;i<3;i++)f.cmd(i?{id:'p'+i,role:'player'}:sheepHost,'sheepSubmit',q.answers[i===2?1:0].label);f.until('ready');f.cmd(sheepHost,'sheepAdvance');}
 f.until('done');const r=f.results[0];for(const p of r.players){const s=p.stats;assert.equal(s.winningsPence,s.roundPence-s.penaltyPence+s.podiumPence+s.awardBonusPence,p.id);assert.equal(s.finalSheep,p.rank===null);}
 const {summaryFor}=require('../winner-results');const sum=summaryFor({done:true,gameId:'sheep',id:r.matchId},[r]);for(const p of sum.players){const s=r.players.find(x=>x.id===p.id).stats;assert.deepEqual(p.breakdown,{rounds:s.roundPence,penalties:s.penaltyPence,podium:s.podiumPence,awards:s.awardBonusPence});assert.equal(p.finalSheep,s.finalSheep);}
 assert.match(f.game.view(sheepTv,true).html,/Final results/);
});

test('Sheep phone redesign: phones get their own cards (waiting stats, answer with lock-in Bloobies, locked answer, personal result, final board) and the host keeps a control strip, while the TV keeps the farm',()=>{
 const f=sheepFixture(),p1={id:'p1',role:'player'},p2={id:'p2',role:'player'},html=a=>f.game.view(a,true).html;
 f.game.start(f.ps,{voice:false,howToOffer:false});f.until('intro');
 for(const a of [sheepHost,p1]){assert.match(html(a),/class="shp" data-shp="wait"/);assert.match(html(a),/shp-stats/);assert.doesNotMatch(html(a),/sheep-farm|Watch the TV\./);}
 assert.match(html(sheepTv),/sheep-farm/);assert.doesNotMatch(html(sheepTv),/class="shp"/);
 assert.match(html(sheepHost),/class="shp-host"[\s\S]*sheepPause[\s\S]*sheepAdvance[\s\S]*lanSheepAbort/);assert.doesNotMatch(html(p1),/class="shp-host"/);
 f.until('answer');const q=f.game.testState().engine.questions[0];
 assert.match(html(p1),/data-shp="answer"/);assert.match(html(p1),/id="lanSheepAnswer"/);assert.match(html(p1),/shp-question[\s\S]*THINK LIKE THE FLOCK/);assert.match(html(p1),/data-clock/);
 assert.equal((html(p1).match(/class="shp-lock"/g)||[]).length,3);
 f.cmd(sheepHost,'sheepSubmit',q.answers[0].label);
 assert.match(html(p1),/class="shp-lock done" data-shp-locked="true"/);
 assert.match(html(sheepHost),/data-shp="locked"[\s\S]*YOUR ANSWER<\/small><b>/);assert.match(html(sheepHost),/Waiting for 2 more…/);
 f.cmd(p1,'sheepSubmit',q.answers[0].label);f.cmd(p2,'sheepSubmit',q.answers[1].label);
 f.until('result');
 assert.match(html(sheepHost),/data-shp="result"[\s\S]*You(?:'|&#39;|&#x27;)re in the winning flock![\s\S]*\+£50/);
 assert.match(html(p2),/You hold the Sheep[\s\S]*only lonely answer/);assert.doesNotMatch(html(p2),/shp-cash/);
 assert.match(html(p1),/P2 holds the Sheep/);
 f.until('ready');assert.match(html(sheepHost),/sheep-next-round/);assert.doesNotMatch(html(p1),/sheep-next-round/);
 f.cmd(sheepHost,'finishEarly');
 assert.match(html(p1),/data-shp="final"[\s\S]*shp-board/);assert.match(html(p1),/class="me"><i>\d<\/i><span>P1 \(you\)/);assert.match(html(p2),/Final Sheep/);assert.doesNotMatch(html(sheepHost),/class="shp-host"/);
 f.game.stop();
});

test('Sheep phone pick and Who in the Room? rounds: big choices with a separate Lock, and four labelled reactions at the round table',()=>{
 const f=sheepFixture(),p1={id:'p1',role:'player'},html=a=>f.game.view(a,true).html;
 f.game.start(f.ps,{voice:false,howToOffer:false,pack:'demo'});f.until('answer');
 const q=f.game.testState().engine.questions[0];for(let i=0;i<3;i++)f.cmd(i?{id:'p'+i,role:'player'}:sheepHost,'sheepSubmit',q.answers[i?1:0].label);
 f.until('roundtable');const h=html(p1);assert.match(h,/data-shp="react"/);
 for(const label of ['Funny','Nice one','Yikes','So sheep'])assert.ok(h.includes('<small>'+label+'</small>'),label);
 while(f.game.testState().engine.questions[f.game.testState().engine.round].type!=='choice'){
  if(f.game.testState().phase==='answer'){const r=f.game.testState().engine.questions[f.game.testState().engine.round];for(let i=0;i<3;i++)f.cmd(i?{id:'p'+i,role:'player'}:sheepHost,'sheepSubmit',r.answers[0].label);}
  else f.tick();
 }
 f.until('answer');const s=html(p1);assert.match(s,/data-shp="split"/);assert.match(s,/PICK ONE/);assert.match(s,/Most popular pick wins/);
 assert.ok((s.match(/class="shp-choice"/g)||[]).length>=4);assert.match(s,/id="lanSheepLock" disabled/);assert.match(s,/onclick="lanSheepPick\(this\)"/);
 const pick=f.game.testState().engine.questions[1];for(let i=0;i<3;i++)f.cmd(i?{id:'p'+i,role:'player'}:sheepHost,'sheepSubmit',pick.answers[0].label);
 f.until('ready');f.cmd(sheepHost,'sheepAdvance');f.until('answer');assert.equal(f.game.testState().engine.kinds[2],'room');const room=html(p1);assert.match(room,/WHO IN THE ROOM\?/);assert.equal((room.match(/class="shp-choice"/g)||[]).length,3);assert.equal((room.match(/shp-choice-blob/g)||[]).length,3);assert.match(f.game.view({id:'tv',role:'tv'},true).html,/WHO IN THE ROOM\? · SHEEP CAN EARN CASH/);
 f.game.stop();
});

test('Sheep round kinds: Be the Sheep pays lonely answers and a lonely Sheep hands it to the biggest group; Double pays and fines twice',()=>{
 const E=require('../games/sheep/sheep-engine');const ids=['a','b','c','d','e'];
 let r=E.resolve(ids,{a:'X',b:'X',c:'X',d:'Y',e:'Z'},'d',false,()=>0,{mode:'black'});
 assert.deepEqual(ids.filter(id=>r.awards[id]),['d','e']);assert.equal(r.awards.d,5000);assert.equal(r.sheep,'a');
 r=E.resolve(ids,{a:'X',b:'X',c:'Y',d:'Y',e:'Z'},'d',false,()=>0,{mode:'black'});assert.equal(r.sheep,'d','tied biggest groups: the Sheep stays');
 r=E.resolve(ids,{a:'X',b:'X',c:'X',d:'Y',e:null},'d',false,()=>0,{mode:'black'});assert.equal(r.sheep,'e','a blank still takes the Sheep');assert.equal(r.awards.d,5000);
 r=E.resolve(ids,{a:'X',b:'X',c:'X',d:'Y',e:null},null,false,()=>0,{mult:2});assert.equal(r.awards.a,10000);assert.equal(r.penalties.e,5000);assert.equal(r.sheep,'e');
});
test('Sheep reveals the current Sheep last, and race matches end when a player without the Sheep reaches the target',()=>{
 const {revealOrder}=require('../games/sheep/sheep-shared'),E=require('../games/sheep/sheep-engine');
 const players=['a','b','c','d'].map(id=>({id}));
 assert.deepEqual(revealOrder({players,round:1,sheep:'c'}).map(p=>p.id),['b','d','a','c']);
 assert.deepEqual(revealOrder({players,round:1,sheep:'d',result:{previous:'c'}}).map(p=>p.id),['b','d','a','c'],'order holds after the Sheep moves');
 const ps=players.map(p=>({...p,name:p.id.toUpperCase()})),open=i=>({prompt:'Q'+i,type:'open',answers:[{label:'X',aliases:[]},{label:'Y',aliases:[]}]});
 const g=E.create(ps,Array.from({length:20},(_,i)=>open(i)),()=>0,null,{target:2});
 const play=ans=>{ps.forEach((p,i)=>g.submit(p.id,ans[i]));g.reveal();g.next();};
 play(['X','X','X','Y']);play(['X','X','Y','Y']);assert.equal(g.state.phase,'answer','tied round: nobody scores');
 play(['X','X','X','Y']);assert.equal(g.state.phase,'finish');assert.deepEqual(g.state.final.filter(x=>x.rank===1).map(x=>x.id),['a','b','c']);assert.equal(g.state.final.find(x=>x.id==='d').rank,null);
 const h=E.create(ps,Array.from({length:20},(_,i)=>open(i)),()=>0,null,{target:1});
 h.submit('a','X');h.submit('b','X');h.submit('c','Y');h.submit('d',null);h.reveal();
 assert.equal(h.state.sheep,'d');assert(h.raceWon());h.next();assert.equal(h.state.phase,'finish');
});
test('Sheep LAN plans a mixed line-up, offers the race setting and records special-round stats',()=>{
 const {createSheepLan}=require('../games/sheep/sheep-lan');let now=0,results=[];
 const ps=Array.from({length:4},(_,i)=>({id:'p'+i,name:'Player '+i,avatar:'colour:red',contestant:true,online:true})),host={id:'p0',role:'host'},tv={id:'tv',role:'tv'};
 const game=createSheepLan({now:()=>now,fast:true,onResult:r=>results.push(r)});
 const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};
 const until=phase=>{for(let i=0;i<200&&game.testState().phase!==phase;i++){now+=100000;game.tick()}assert.equal(game.testState().phase,phase)};
 game.start(ps,{voice:false,pack:'demo',howToOffer:false,matchLength:'race5'});
 const e=game.testState().engine;assert.equal(e.target,5);assert.equal(e.questions.length,20);assert(!e.kinds.includes('double'));
 until('answer');assert.match(game.view(tv,true).html,/ROUND 1 · FIRST TO 5/);
 for(let round=0;game.testState().phase!=='done'&&round<20;round++){
  until('answer');const q=game.testState().engine.questions[game.testState().engine.round];
  for(let i=0;i<4;i++)cmd(i?{id:'p'+i,role:'player'}:host,'sheepSubmit',i<3?q.answers[0].label:q.answers[1].label);
  for(let j=0;j<200&&!['ready','finish','awards','done'].includes(game.testState().phase);j++){now+=100000;game.tick();}
  if(game.testState().phase==='ready')cmd(host,'sheepAdvance');
  for(let j=0;j<200&&!['answer','done'].includes(game.testState().phase);j++){now+=100000;game.tick();}
 }
 assert.equal(game.testState().phase,'done');const r=results[0];assert.equal(r.raceTarget,5);
 assert(r.players.some(x=>x.stats.raceWin));assert(r.roundKinds.length<20);
 assert(r.players.every(x=>['roomPicks','blackWins','doubleWins'].every(k=>Number.isInteger(x.stats[k]))));
 const glory=require('../glory.js');assert(glory.sheepStats.some(([k])=>k==='raceWins'));
 game.stop();game.start(ps,{voice:false,pack:'demo-full',howToOffer:false});const k=game.testState().engine.kinds;
 assert.equal(k.length,12);assert.equal(k[11],'double');assert.deepEqual([k[2],k[5],k[8]].sort(),['black','room','split']);game.stop();
});
test('everyday words group with the listed answer and a game has at most two pick rounds',()=>{const E=require('../games/sheep/sheep-engine');const q={answers:[{label:'Go to the toilet',aliases:[]},{label:'Have a cup of tea',aliases:[]},{label:'Go to school',aliases:[]}]};
 for(const t of ['Poop','poo','a wee','use the loo'])assert.equal(E.matchAnswer(q,t),'Go to the toilet');assert.equal(E.matchAnswer(q,'cuppa'),'Have a cup of tea');assert.equal(E.unlistedAnswer({answers:[]},'Poo',['Poop']),'Poop');
 const two={answers:[{label:'Mum',aliases:[]},{label:'Mother',aliases:[]}]};assert.equal(E.matchAnswer(two,'mummy'),null);
 const mk=(t,n)=>Array.from({length:n},(_,i)=>({id:t+i,prompt:t+i,type:t,answers:[{label:'A',aliases:[]},{label:'B',aliases:[]},{label:'C',aliases:[]},{label:'D',aliases:[]}]}));
 for(let seed=1;seed<6;seed++){let x=seed;const rng=()=>(x=(x*16807)%2147483647)/2147483647;const plan=E.plan({open:mk('open',20),pick:mk('pick',20),binary:mk('binary',5).map(q=>({...q,type:'choice',answers:q.answers.slice(0,2)})),room:[{id:'r',prompt:'Who?',type:'room',answers:[]}]},rng);assert(plan.questions.filter(q=>q.style==='pick').length<=2);}
});
test('host can group two answers after a round and the cash and Sheep are worked out again',()=>{
 let now=0;const ps=Array.from({length:4},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true}));const host={id:'p0',role:'host'},player={id:'p1',role:'player'};const game=createSheepLan({now:()=>now,fast:true});game.start(ps,{voice:false,answerSeconds:20,showHowTo:false});
 const until=phase=>{for(let i=0;i<200&&game.testState().phase!==phase;i++){now+=100000;game.tick()}assert.equal(game.testState().phase,phase)};
 const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};
 until('answer');const st=game.testState();assert.equal(st.engine.questions[0].type,'open');
 ['Remote','TV remote','Sofa','Lamp'].forEach((a,i)=>cmd({id:'p'+i,role:i?'player':'host'},'sheepSubmit',a));
 until('ready');const r0=game.testState().engine.result;assert(r0.groups.every(g=>g.players.length===1));
 assert.match(game.view(host,true).html,/Group answers/);assert.throws(()=>cmd(player,'sheepFix',true));
 cmd(host,'sheepFix',true);assert.equal(game.testState().deadline,0);const html=game.view(host,true).html;assert.match(html,/GROUP ANSWERS/);assert.match(html,/TV remote/);
 const from=r0.groups.find(g=>g.players.includes('p1')).answer,to=r0.groups.find(g=>g.players.includes('p0')).answer;
 cmd(host,'sheepGroup',{from,to});const r=game.testState().engine.result;assert.deepEqual(r.groups[0].players.sort(),['p0','p1']);assert(r.awards.p0>0&&r.awards.p1>0);assert.throws(()=>cmd(host,'sheepGroup',{from,to}));
 cmd(host,'sheepFix',false);assert.doesNotMatch(game.view(host,true).html,/GROUP ANSWERS/);cmd(host,'sheepAdvance');assert.notEqual(game.testState().phase,'ready');
});
