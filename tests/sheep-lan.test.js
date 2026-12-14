'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{createSheepLan}=require('../games/sheep/sheep-lan');
test('3–8 contestants, private answers, no challenge, ten rounds, results and return',()=>{
for(let count=3;count<=8;count++){
 let now=0,results=[];const ps=Array.from({length:count},(_,i)=>({id:'p'+i,name:'Player '+i,avatar:'colour:red',contestant:true,online:true}));const host={id:'p0',role:'host'},player={id:'p1',role:'player'},tv={id:'tv',role:'tv'};
 const game=createSheepLan({now:()=>now,fast:true,onResult:r=>results.push(r)});
 const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};
 const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=100000;game.tick()}assert.equal(game.testState().phase,phase)};
 game.start(ps,{voice:false,pack:'demo-full'});assert.equal(game.view(tv,true).phase,'loading');assert.throws(()=>cmd(player,'sheepAdvance'));until('answer');
 for(let round=0;round<10;round++){
 const st=game.testState(),q=st.engine.questions[round],a=q.answers[0].label;assert.equal(q.type==='choice',[2,6].includes(round));assert.equal(st.engine.round,round);{const html=game.view(tv,true).html;assert.equal((html.match(/data-pen-kind="intro"/g)||[]).length,count);assert.match(html,/sheep-person-answer waiting/);}
 assert.throws(()=>cmd(tv,'sheepSubmit',a));cmd(host,'sheepSubmit',a);assert.match(game.view(tv,true).html,/sheep-person-answer locked/);assert(!game.view(player,true).html.includes('✓ Answer locked'));assert.throws(()=>cmd(host,'sheepSubmit',a));
 for(let j=1;j<count;j++)cmd({id:'p'+j,role:'player'},'sheepSubmit',j===count-1?q.answers[1].label:a);
 if(q.type==='choice'){assert.equal(game.testState().phase,'locked');const html=game.view(tv,true).html;assert.equal((html.match(/data-pen-kind="answer" data-pen-count="0"/g)||[]).length,q.answers.length);assert.match(html,/sheep-split-path-members/);now+=100000;game.tick();assert.equal(game.testState().phase,'result');assert.equal((game.view(tv,true).html.match(/data-sheep-player=/g)||[]).length,count);assert.equal(game.view(tv,true).split,true);assert(!game.view(tv,true).html.includes('sheep-split-path-members'));}until('ready');assert.equal(game.testState().engine.sheep,'p'+(count-1));
 if(round===0){assert.throws(()=>cmd(player,'sheepChallenge'));assert.throws(()=>cmd(host,'sheepReview',{uphold:true}));assert(!game.view(player,true).html.includes('Challenge decision'));assert(!game.view(host,true).html.includes('Review round'));assert.equal(game.view(tv,true).deadline-now,5000)}
 cmd(host,'sheepAdvance');if(round!==9){assert.equal(game.view(tv,true).phase,'roundIntro');assert.equal((game.view(tv,true).html.match(/data-pen-kind="intro"/g)||[]).length,count);until('answer');}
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
test('private packs reserve questions, rotate across starts, keep specials in rounds 3 and 7',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{preparePrivateSheep}=require('../games/sheep/sheep-content');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sheep-pack-')),file=path.join(dir,'pack.json'),usage=path.join(dir,'usage.json');
 try{const q=(id,type,n)=>({id,type,prompt:type==='open'?'Open '+id:'Would you rather choose '+id+'?',answers:Array.from({length:n},(_,i)=>({label:'Answer '+i,aliases:[]}))});
 const questions=[...Array.from({length:16},(_,i)=>q('o-'+i,'open',4)),...Array.from({length:2},(_,i)=>q('b-'+i,'choice',2)),...Array.from({length:2},(_,i)=>q('m-'+i,'choice',3))];
 fs.writeFileSync(file,JSON.stringify({version:1,packs:[{id:'family-mix',label:'Family Mix',questions}]}));
 assert.equal(preparePrivateSheep(path.join(dir,'absent.json'),usage),null);
 const first=preparePrivateSheep(file,usage,()=>0);assert.equal(first.questions.length,10);assert.deepEqual(first.questions.map((q,i)=>q.type==='choice'?i+1:0).filter(Boolean),[3,7]);first.commit();
 const second=preparePrivateSheep(file,usage,()=>0);assert(!second.questions.some(q=>first.questions.some(x=>x.id===q.id)));second.commit();
 const third=preparePrivateSheep(file,usage,()=>0);assert.equal(new Set(third.questions.map(q=>q.id)).size,10);
 let now=0;const game=createSheepLan({now:()=>now,fast:true,privatePackFile:file,privateUsageFile:usage});
 
 const roster=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true})),tv={id:'tv',role:'tv'};
 const oldUsage=fs.readFileSync(usage,'utf8');assert.deepEqual(game.packSummary(),{fullAvailable:true});
 game.start(roster,{voice:false});assert.equal(game.testState().engine.questions.length,10);const demoId=game.testState().engine.questions[0].prompt;assert(!questions.some(q=>q.prompt===demoId));game.stop();
 game.start(roster,{voice:false,pack:'demo'});assert.equal(game.testState().engine.questions[0].prompt,demoId);game.stop();assert.equal(fs.readFileSync(usage,'utf8'),oldUsage);
 game.start(roster,{voice:false,pack:'full'});assert.equal(game.testState().engine.questions.length,10);assert(game.view(tv,true).html.includes('Family Mix'));game.stop();
 questions[0].answers[1].aliases=['Answer 0'];fs.writeFileSync(file,JSON.stringify({version:1,packs:[{id:'family-mix',label:'Family Mix',questions}]}));assert.throws(()=>preparePrivateSheep(file,usage),/private Sheep pack is invalid/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('Sheep prepares actual accepted answers live, uses exact audio or fixed reactions without exposing unrevealed answers',()=>{
 let now=0,queued=[],ready=new Set(['Interesting.','Hmm. Okay.','Okay, everyone. Let\'s see what you\'ve all been thinking.']);
 const ps=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true}));
 const host={id:'p0',role:'host'},tv={id:'tv',role:'tv'};
 const game=createSheepLan({now:()=>now,fast:true,prepareLive:(text,slot,priority)=>queued.push({text,slot,priority}),chooseVoice:(text,{fallback=[]}={})=>ready.has(text)?{text,bank:true,voice:'rich',slot:1,duration:100}:null,chooseSequence:parts=>parts.every(t=>ready.has(t))?{parts,bank:true,voice:'rich',slot:1,duration:100}:null});
 const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=1000;game.tick()}assert.equal(game.testState().phase,phase)};
 const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};
 game.start(ps,{voice:true});const questions=game.testState().engine.questions;assert(queued.some(x=>x.text===questions[0].prompt));until('answer');
 const a=questions[0].answers[0].label,b=questions[0].answers[1].label;
 cmd(host,'sheepSubmit',a);assert(queued.some(x=>x.text===a&&x.priority===25));assert.throws(()=>cmd({id:'p1',role:'player'},'sheepSubmit','invalid-not-a-real-answer-xx'));assert(!queued.some(x=>x.text==='invalid-not-a-real-answer-xx'));
 cmd({id:'p1',role:'player'},'sheepSubmit',b);cmd({id:'p2',role:'player'},'sheepSubmit',b);assert.equal(game.testState().phase,'locked');ready.add(a);until('roundtable');
 let v=game.view(tv,true);assert.equal(v.cues[0].text,a);assert.equal(v.cues[0].voice,'rich');assert.equal(game.view({id:'p2',role:'player'},true).cues.length,0);
 now+=1000;game.tick();assert.equal(game.testState().phase,'sheepWalk');assert.equal(game.view(tv,true).cues.length,0);until('roundtable');v=game.view(tv,true);assert.equal(v.cues[0].text,'Interesting.');assert.equal(v.cues[0].voice,'rich');assert(v.html.includes(b));ready.add(b);assert.equal(game.view(tv,true).cues[0].text,'Interesting.');
 now+=1000;game.tick();assert.equal(game.testState().phase,'sheepWalk');until('roundtable');v=game.view(tv,true);assert.equal(v.cues[0].text,b);game.stop();
});

test('Sheep voice catalogue follows active content, includes prompts and fixed choices only, and never consumes rotation',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sheep-voice-catalogue-')),file=path.join(dir,'private.json'),usage=path.join(dir,'usage.json');
 try{
  const game=createSheepLan({fast:true,privatePackFile:file,privateUsageFile:usage});
  const demo=[...globalThis.SheepQuestions.filter(q=>q.type==='open'),...globalThis.SheepDemoContext];
  const expected=qs=>new Set([...qs.map(q=>q.prompt),...qs.filter(q=>q.type==='choice').flatMap(q=>q.answers.map(a=>a.label))]);
  const check=(qs,lines)=>{assert.deepEqual(new Set(lines.map(x=>x.text)),expected(qs));assert.equal(lines.length,expected(qs).size);for(const x of lines){assert.equal(x.id,'content-'+crypto.createHash('sha256').update(x.text).digest('hex').slice(0,20));assert.equal(x.slot,1);assert(['question','answer'].includes(x.kind));}};
  check(demo,game.voiceContent());
  const q=(id,type,n)=>({id,type,prompt:type==='open'?'Private prompt '+id:'Would you rather choose '+id+'?',answers:Array.from({length:n},(_,i)=>({label:type==='open'?'Hidden open label '+id+' '+i:'Fixed choice '+i,aliases:['Alias '+id+' '+i]}))});
  const questions=[...Array.from({length:8},(_,i)=>q('o-'+i,'open',4)),q('b-1','choice',2),q('m-1','choice',3)];
  fs.writeFileSync(file,JSON.stringify({version:1,packs:[{id:'private-test',label:'Private test',questions}]}));
  const lines=game.voiceContent();check(questions,lines);
  assert(!lines.some(x=>x.text.startsWith('Hidden open label')||x.text.startsWith('Alias ')));
  assert.equal(lines.filter(x=>x.kind==='question').length,10);
  assert.equal(lines.filter(x=>x.kind==='answer').length,3);
  assert.deepEqual(game.voiceContent(),lines);assert(!fs.existsSync(usage));
  fs.unlinkSync(file);check(demo,game.voiceContent());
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
 cmd(host,'sheepSubmit',a);cmd(phone,'sheepSubmit',a);cmd({id:'p2',role:'player'},'sheepSubmit',b);until('sheepWalk');assert.equal(game.view(tv,true).walk.playerIndex,0);assert.ok(!game.view(tv,true).html.includes(' says… '));assert.ok(!game.view(phone,true).html.includes(' says… '));cmd(tv,'sheepAck');assert.equal(game.view(tv,true).phase,'sheepWalk');cmd(host,'sheepPause');step();assert.equal(game.view(tv,true).phase,'sheepWalk');cmd(host,'sheepPause');step();assert.equal(game.view(tv,true).phase,'roundtable');assert.ok(game.view(tv,true).html.includes('P0 says… '+a));assert.equal(game.view(tv,true).html.split('P0 says… '+a).length,2);assert.ok(game.view(phone,true).html.includes('P0 says… <strong>'+a));until('ready');game.stop();
});

test('eight players progress from question one through question two with no audio acknowledgements',()=>{
 let now=0;const players=Array.from({length:8},(_,i)=>({id:'p'+i,name:'Player '+i,avatar:'colour:red',contestant:true,online:true})),host={id:'p0',role:'host'},tv={id:'tv',role:'tv'},game=createSheepLan({now:()=>now,fast:false,privatePackFile:null,privateUsageFile:null});
 const tick=()=>{now+=20000;game.tick();};const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++)tick();assert.equal(game.testState().phase,phase);};const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{type,value,matchId:v.id,serial:v.serial},true);};
 game.start(players,{voice:true,animations:true,pack:'demo-full'});until('intro');assert(!game.view(tv,true).html.includes('Answer privately on your phone'));tick();assert.equal(game.testState().phase,'roundIntro');until('answer');
 for(let round=0;round<2;round++){assert.equal(game.testState().engine.round,round);const q=game.testState().engine.questions[round],a=q.answers[0].label;for(let i=0;i<8;i++)cmd(i?{id:'p'+i,role:'player'}:host,'sheepSubmit',a);
 until('sheepWalk');cmd(host,'sheepPause');tick();assert(game.view(tv,true).paused);cmd(host,'sheepPause');until('ready');assert.equal(game.view(tv,true).waitingForHost,false);assert.match(game.view(host,true).html,/class="btn sheep-next-round"/);cmd(host,'sheepAdvance');until('answer');}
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
 cmd(host,'sheepPause');tick(10000);assert.equal(game.view(tv,true).walk.remaining,4500);cmd(host,'sheepPause');tick(4499);assert.equal(game.view(tv,true).phase,'sheepWalk');tick(1);assert.equal(game.view(tv,true).phase,'roundtable');assert.ok(game.view(tv,true).html.includes('P2 says'));assert.ok(game.view(phone,true).html.includes('P2 says'));game.stop();
});

test('fixed ten-round demo advances automatically and presents awards before final results',()=>{
 let now=0,results=[];const players=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true})),host={id:'p0',role:'host'},tv={id:'tv',role:'tv'},game=createSheepLan({now:()=>now,fast:true,onResult:r=>results.push(r)});
 assert.deepEqual(game.packSummary(),{fullAvailable:false});assert.throws(()=>game.start(players,{pack:'full'}),/not installed/);assert(!game.active());assert.throws(()=>game.start(players,{pack:'unknown'}),/valid Sheep question pack/);
 const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=100000;game.tick();}assert.equal(game.testState().phase,phase);};const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{type,value,matchId:v.id,serial:v.serial},true);};
 game.start(players,{pack:'demo',voice:false});until('answer');assert.match(game.view(tv,true).html,/ROUND 1 \/ 10/);const q=game.testState().engine.questions[0];assert.equal(game.testState().engine.questions.length,10);
 for(let i=0;i<3;i++)cmd(i?{id:'p'+i,role:'player'}:host,'sheepSubmit',q.answers[0].label);
 until('sheepWalk');let html=game.view(tv,true).html;assert.match(html,/sheep-farm-stage/);assert.match(html,/<p class="sheep-caption" aria-live="polite">[^<]+ says…<\/p>/);assert.match(html,/sheep-result-slot sheep-slot-empty/);until('roundtable');html=game.view(tv,true).html;assert.match(html,/<p class="sheep-caption" aria-live="polite">[^<]+<\/p>/);until('ready');html=game.view(tv,true).html;assert.match(html,/<p class="sheep-caption" aria-live="polite"><\/p>/);assert.match(html,/sheep-current-answer sheep-slot-empty/);assert.match(game.view(host,true).html,/Next round/);now+=12000;game.tick();until('answer');for(let r=1;r<10;r++){assert.equal(game.testState().engine.round,r);const q=game.testState().engine.questions[r];for(let i=0;i<3;i++)cmd(i?{id:'p'+i,role:'player'}:host,'sheepSubmit',q.answers[0].label);until('ready');now+=12000;game.tick();if(r<9)until('answer');}until('awards');assert.equal(game.view(tv,true).done,false);assert.match(game.view(tv,true).html,/END OF GAME/);assert.equal(results.length,0);until('done');assert.equal(game.testState().engine.round,9);assert.equal(results.length,1);assert.equal(results[0].recordMode,'test');assert.equal(results[0].gloryEligible,false);cmd(host,'return');assert(!game.active());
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

 test('Golden Fleece rolls once per eligible round at the strict two percent boundary and chooses a paid flock member',()=>{const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'sheep-fleece-')),file=path.join(dir,'sheep-private-packs.json');try{const q=(id,n)=>({id,prompt:n===4?'Open '+id:'Would you rather choose '+id+'?',type:n===4?'open':'choice',answers:Array.from({length:n},(_,i)=>({label:'Answer '+i,aliases:[]}))});const questions=[...Array.from({length:8},(_,i)=>q('open-'+i,4)),q('binary',2),q('multi',3)];fs.writeFileSync(file,JSON.stringify({version:1,packs:[{id:'fleece-fixture',label:'Test',questions}]}));let now=0,rolls=[.02,.01999,.999],grants=[];const ps=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true}));const game=createSheepLan({now:()=>now,fast:true,privatePackFile:file,privateUsageFile:null,luckyRandom:()=>{assert(rolls.length);return rolls.shift()},luckyAvailable:()=>true,luckyGrant:(g,m,id)=>{grants.push([g,id]);return true}}),host={id:'p0',role:'host'},tv={id:'tv',role:'tv'};const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=100000;game.tick()}assert.equal(game.testState().phase,phase)};const cmd=(actor,type,value)=>{const v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type,value},true)};game.start(ps,{pack:'full',voice:false,autoAdvance:false});for(let round=0;round<3;round++){until('answer');const a=game.testState().engine.questions[round].answers;for(let j=0;j<3;j++)cmd(j===0?host:{id:'p'+j,role:'player'},'sheepSubmit',a[j===2?1:0].label);let reveal=null;for(let i=0;i<100&&game.testState().phase!=='ready';i++){now+=100000;game.tick();const v=game.view(tv,true);if(v.luckyRevealPlayer)reveal=v;}assert.equal(game.testState().phase,'ready');assert.equal(grants.length,round?1:0);if(round===1){assert.equal(reveal.luckyRevealPlayer,'p1');assert.match(reveal.html,/Golden Fleece!/);}else assert.equal(reveal,null);cmd(host,'sheepAdvance');}assert.deepEqual(grants,[['sheep','p1']]);assert.equal(rolls.length,0);game.stop();}finally{fs.rmSync(dir,{recursive:true,force:true});}});

test('A lone Sheep has pink rails at result, never when sharing an answer pen',()=>{const {renderPens}=require('../games/sheep/sheep-shared'),players=[{id:'a',name:'A',cash:0},{id:'b',name:'B',cash:0},{id:'c',name:'C',cash:0}],state={players,round:0,answers:{a:'One',b:'Two',c:'Two'},sheep:'a'},avatar=()=>'<i></i>',result={awards:{a:0,b:0,c:0},penalties:{a:0,b:0,c:0}};assert.match(renderPens(state,{result,avatar}),/sheep-pen-sheep sheep-pen-answer[^>]+data-pen-key="answer:One"/);state.sheep='b';assert(!renderPens(state,{result,avatar}).includes('sheep-pen-sheep'));});
