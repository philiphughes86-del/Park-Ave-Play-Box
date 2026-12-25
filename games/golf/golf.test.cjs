'use strict';
// Park Golf prototype physics tests. The full 18-hole solvability audit is dev-tools/park-golf-audit.cjs.
const {test}=require('node:test'),assert=require('node:assert/strict');
const G=require('./golf-physics.js'),C=require('./golf-courses.js'),AI=require('./golf-ai.js');
const hole=id=>C.allHoles().find(h=>h.id===id);
const eightBalls=(h,mods={})=>G.teeSlots(h,8).map((p,i)=>({id:'p'+i,x:p.x,y:p.y,mods:mods['p'+i]||{}}));

test('Park Golf registry has 18 holes in each of three themes and the 9 and 18-hole course lengths',()=>{
  assert.deepEqual(C.order,['football','racing','christmas']);
  assert.equal(C.allHoles().length,54);
  for(const t of C.order)assert.equal(C.themes[t].holes.length,18);
  assert.equal(C.buildCourse('theme6','racing').length,6);
  assert.deepEqual(C.buildCourse('theme9','racing').map(h=>h.id),Array.from({length:9},(_,i)=>'racing-'+(i+1)));
  assert.ok(C.buildCourse('theme18','christmas').every((h,i)=>h.id==='christmas-'+(i+1)));
  for(const [k,n] of [['mixed9',9],['mixed18',18]]){const c=C.buildCourse(k,null,5);assert.equal(c.length,n);assert.equal(new Set(c.map(h=>h.id)).size,n);
   for(const t of C.order)assert.equal(c.filter(h=>h.theme===t).length,n/3,k+' takes an equal share of '+t)}
  assert.notDeepEqual(C.buildCourse('mixed9',null,1).map(h=>h.id),C.buildCourse('mixed9',null,2).map(h=>h.id),'different matches get different holes');
  for(const [kind,count] of [['mixed9',9],['mixed18',18],['full18',18]]){
    const seen=new Set(),first=new Set(),last=new Set();let interleaved=false,outOfOrder=false;
    for(let seed=1;seed<=128;seed++){const draw=C.buildCourse(kind,null,seed),ids=draw.map(h=>h.id);
      assert.deepEqual(ids,C.buildCourse(kind,null,seed).map(h=>h.id),'same seed replays exactly');
      assert.equal(draw.length,count);assert.equal(new Set(ids).size,count);
      for(const id of C.order)assert.equal(draw.filter(h=>h.theme===id).length,count/3);
      ids.forEach(id=>seen.add(id));first.add(draw[0].theme);last.add(draw.at(-1).theme);
      interleaved||=draw.filter((h,i)=>i===0||h.theme!==draw[i-1].theme).length>3;
      outOfOrder||=C.order.some(id=>{const a=draw.filter(h=>h.theme===id);return a.some((h,i)=>i>0&&h.number<a[i-1].number)});
    }
    assert.equal(seen.size,54,'every hole can be chosen');assert.equal(first.size,3);assert.equal(last.size,3);assert.ok(interleaved,'themes can alternate');assert.ok(outOfOrder,'holes not sorted within theme');
  }
  assert.equal(new Set(C.allHoles().map(h=>h.id)).size,54);
  for(const h of C.allHoles()){const c=G.compileHole(h);
    for(const p of G.teeSlots(h,8))assert.ok(c.bounds.some(b=>G.pointInPoly(p.x,p.y,b)),h.id+' tee slot in bounds');
    assert.ok(c.bounds.some(b=>G.pointInPoly(h.cup.x,h.cup.y,b)),h.id+' cup in bounds');
    for(const k of Object.keys(G.PRANKS))assert.ok(C.themes[h.theme].prankNames[k],h.theme+' names prank '+k)}
});

test('Park Golf adding a theme needs only data',()=>{
  const before=C.allHoles().length;
  C.registerTheme({id:'test-theme',name:'Test',palette:{},prankNames:{},holes:[{name:'Box',par:2,tee:{x:300,y:450,dir:[1,0]},cup:{x:1300,y:450},bounds:[{rect:[200,300,1200,300]}]}]});
  assert.equal(C.allHoles().length,before+1);
  const h=C.themes['test-theme'].holes[0],c=G.compileHole(h),f=AI.distanceField(c);
  const r=AI.bestShots(c,f,{id:'a',x:300,y:450},{angles:72});assert.ok(r.holedCount>0,'straight hole can be aced');
  C.order.splice(C.order.indexOf('test-theme'),1);delete C.themes['test-theme'];
});

test('Park Golf eight simultaneous balls collide, never overlap at rest and stay in bounds',()=>{
  for(const id of ['football-1','racing-2','christmas-3','football-6']){const h=hole(id),c=G.compileHole(h);
    const balls=eightBalls(h);const shots=balls.map((b,i)=>({id:b.id,angle:(i-3.5)*.12,power:.55+i*.05}));
    const t0=process.hrtime.bigint();const r=G.simulateVolley(c,{clock:3,balls},shots,{seed:11});const ms=Number(process.hrtime.bigint()-t0)/1e6;
    assert.ok(r.events.some(e=>e.type==='ball'),id+' balls hit each other');
    assert.ok(!r.capped,id+' volley settles');assert.ok(ms<400,id+' simulates quickly ('+ms.toFixed(0)+' ms)');
    const rest=r.results.filter(x=>!x.holed&&!x.water);
    for(const x of rest)assert.ok(c.bounds.some(b=>G.pointInPoly(x.x,x.y,b)),id+' ball in bounds');
    for(let i=0;i<rest.length;i++)for(let j=i+1;j<rest.length;j++)assert.ok(Math.hypot(rest[i].x-rest[j].x,rest[i].y-rest[j].y)>=G.BALL_R*2-1,id+' no overlap');
    // keyframes: 30 fps, one entry per ball
    assert.ok(r.frames.length>10&&r.frames.every(f=>f[1].length===8));}
});

test('Park Golf simulation is deterministic for the same inputs',()=>{
  const h=hole('christmas-4'),c=G.compileHole(h),balls=eightBalls(h,{p2:{shape:'cube'},p5:{wobble:1}});
  const shots=balls.map((b,i)=>({id:b.id,angle:i*.05-.2,power:.7}));
  const a=G.simulateVolley(c,{clock:7.25,balls},shots,{seed:99}),b=G.simulateVolley(c,{clock:7.25,balls},shots,{seed:99});
  assert.deepEqual(a.results,b.results);assert.deepEqual(a.frames.at(-1),b.frames.at(-1));
});

test('Park Golf pranks change the physics the way the cards say',()=>{
  const h={id:'lab',par:2,tee:{x:200,y:450,dir:[1,0]},cup:{x:1500,y:120},bounds:[{rect:[100,200,1400,500]}]};const c=G.compileHole(h);
  const roll=(mods,power=.6)=>G.simulateVolley(c,{clock:0,balls:[{id:'a',x:200,y:450,mods}]},[{id:'a',angle:0,power}],{record:false,seed:3}).results[0].x;
  const plain=roll({});
  assert.ok(roll({frictionMul:.3})>plain+150,'ice ball rolls further');
  assert.ok(roll({frictionMul:2.6})<plain-150,'glue ball stops sooner');
  assert.ok(roll({shape:'cube',frictionMul:2.1,restitutionMul:.6})<plain,'cube ball tumbles short');
  assert.ok(roll({powerMul:1.5},.5)>roll({},.5)+100,'power boost goes further');
  // big ball shoves a normal ball much harder than the other way round
  const push=(m1,m2)=>{const r=G.simulateVolley(c,{clock:0,balls:[{id:'a',x:300,y:450,mods:m1},{id:'b',x:500,y:450,mods:m2}]},[{id:'a',angle:0,power:.5}],{record:false});return r.results[1].x-500};
  assert.ok(push({radiusMul:1.9,massMul:3.4},{})>push({},{})+80,'big ball hits harder');
  // ghost ball passes straight through
  const g=G.simulateVolley(c,{clock:0,balls:[{id:'a',x:300,y:450,mods:{ghost:true}},{id:'b',x:500,y:450}]},[{id:'a',angle:0,power:.5}],{record:false});
  assert.equal(g.results[1].x,500);assert.ok(g.results[0].x>520);
  // barrier blocks the line
  const blocked=G.simulateVolley(c,{clock:0,balls:[{id:'a',x:200,y:450}],items:[{kind:'barrier',x:500,y:450,angle:Math.PI/2,len:90,width:12}]},[{id:'a',angle:0,power:.6}],{record:false});
  assert.ok(blocked.results[0].x<500,'barrier stops the ball');
});

test('Park Golf cup captures slow balls and lips out fast ones; water returns the ball',()=>{
  const h={id:'cup',par:2,tee:{x:300,y:450,dir:[1,0]},cup:{x:800,y:450},bounds:[{rect:[100,200,1400,500]}],zones:[{kind:'water',rect:[1100,200,300,500]}]};const c=G.compileHole(h);
  const go=(power,mods)=>G.simulateVolley(c,{clock:0,balls:[{id:'a',x:600,y:450,mods}]},[{id:'a',angle:0,power}],{record:false}).results[0];
  assert.equal(go(.4).holed,true);
  const fast=go(1);assert.equal(fast.holed,false);assert.equal(fast.water,true);assert.deepEqual(fast.returnTo,[600,450]);
  const offLine=mods=>G.simulateVolley(c,{clock:0,balls:[{id:'a',x:600,y:461,mods}]},[{id:'a',angle:0,power:.4}],{record:false}).results[0].holed;
  assert.equal(offLine({}),true,'slightly off-line still drops');assert.equal(offLine({cupMul:.6}),false,'shrunk cup is harder');
});

test('Park Golf timed theme elements: sprinkler jet, pit lights on green only, snow gusts build and fade',()=>{
  const G=require('./golf-physics'),C=require('./golf-courses');
  const spr={kind:'sprinkler',circle:[0,0,80],force:1000,speed:1,spread:.5};
  assert.deepEqual(G.zoneForce(spr,40,0,0).map(Math.round),[1000,0],'the jet points along +x at clock 0 and pushes outward');
  assert.deepEqual(G.zoneForce(spr,-40,0,0),[0,0],'nothing behind the jet');
  assert.ok(G.zoneForce(spr,-40,0,Math.PI)[0]<-900,'half a turn later it shoves the other side');
  const lights={kind:'lights',rect:[0,0,10,10],force:[2800,0],period:4,on:.5};
  assert.equal(G.lightsOn(lights,1),true);assert.equal(G.lightsOn(lights,3),false);assert.deepEqual(G.zoneForce(lights,5,5,3),[0,0]);
  const gust={kind:'gust',rect:[0,0,10,10],force:[0,600],period:3};
  assert.equal(Math.round(G.zoneForce(gust,5,5,0)[1]),0);assert.equal(Math.round(G.zoneForce(gust,5,5,1.5)[1]),600);
  const kinds=t=>new Set(C.themes[t].holes.flatMap(h=>(h.zones||[]).map(z=>z.kind)));
  assert.ok(kinds('football').has('sprinkler')&&kinds('racing').has('lights')&&kinds('christmas').has('gust'),'each theme has its own signature element');
  // a resting ball in a sprinkler is not kept awake forever: the volley still ends
  const course=G.compileHole(C.themes.football.holes[0]);
  const r=G.simulateVolley(course,{clock:0,balls:[{id:'a',x:1080,y:470,mods:{}}]},[],{seed:1});
  assert.equal(r.capped,false);
});

test('Park Golf balls wear Bloobie colours, duplicates get a free house colour, trails are cosmetic',()=>{
  const {ballColours,TRAILS,THEME_TRAILS,COLOURS}=require('./golf-lan');
  const cols=ballColours([{avatar:'colour:blue'},{avatar:'colour:blue'},{avatar:'colour:red'},{avatar:'🐼'}]);
  assert.equal(cols[0],'#6199e5');assert.notEqual(cols[1],cols[0]);assert.ok(COLOURS.includes(cols[1]));assert.equal(cols[2],'#e86a71');assert.equal(cols[3],'#f6f2eb');
  for(const list of Object.values(THEME_TRAILS))for(const k of list)assert.ok(TRAILS[k],k);
});

test('Bloobie ball is mandatory; legacy cosmetic saves are preserved',()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
 const {createGolfLocker}=require('./golf-locker'),{createGolfLan}=require('./golf-lan');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'golf-locker-')),file=path.join(dir,'locker.json');
 try{const lk=createGolfLocker(file);lk.unlock('ava',['comet']);lk.setLook('ava',{colour:'#ff5c5c',pattern:'star',trail:'comet'});
 const before=fs.readFileSync(file,'utf8'),room=createGolfLan({now:()=>1000,fast:true,locker:lk,lockerKey:p=>p.profileId});
 room.start([{id:'a',name:'Ava',avatar:'colour:blue',profileId:'ava'},{id:'b',name:'Bot',bot:true,avatar:'colour:red'}],{showHowTo:false});
 room.command({id:'a',role:'host'},{type:'golfNext'});
 const v=room.view({role:'tv'}).golf;assert.ok(v.players.every(p=>p.ball==='bloobie'&&p.trail===null));assert.equal(v.players[0].colour,'#6199e5');
 assert.throws(()=>room.command({id:'a',role:'host'},{type:'golfLook',value:{ball:'golf'}}),/Bloobie is your ball/);
 room.command({id:'a',role:'host'},{type:'finishEarly'});assert.equal(fs.readFileSync(file,'utf8'),before);
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
});

test('Clive only publishes outcome commentary at the replay end, including genuine ace, eagle, water and single-ball collision',()=>{
 const {createGolfLan}=require('./golf-lan');
 const h={id:'commentary-lab',par:4,tee:{x:600,y:450,dir:[1,0]},cup:{x:800,y:450},bounds:[{rect:[100,200,1400,500]}],zones:[{kind:'water',rect:[1100,200,300,500]}]};
 const players=[{id:'a',name:'Tester A',role:'host',avatar:'colour:blue'},{id:'b',name:'Tester B',role:'player',avatar:'colour:red'}],tv={role:'tv'};
 const run=({expected,strokes=0,shield=false,power=.4,collision=false,voice=true,available=true,seconds=10,pause=false})=>{
  let t=1000;const spoken=[];let g;
  g=createGolfLan({now:()=>t,rng:()=>.42,chooseVoice:text=>available?{bank:true,text,duration:2200}:null,
   onChange:()=>{const c=g.view(tv)?.cues.at(-1);if(c&&spoken.at(-1)?.id!==c.id)spoken.push({...c,at:t})}});
  g.start(collision?players:players.slice(0,1),{length:'theme6',theme:'football',mode:'turns',aimSeconds:seconds,showHowTo:false,voice,pranks:false});
  const s=g.testState();const tickAt=n=>{t=n;g.tick()};const cmd=(type,value)=>g.command(players[0],{type,value});
  for(let i=0;i<3;i++)tickAt(s.deadline+1);
  assert.equal(s.phase,'aim');assert.equal(s.deadline-t,seconds*1000);
  // Reuse an actual physics fixture with a known drop/hazard; only the test swaps the course.
  s.course=G.compileHole(h);s.holes[s.holeIndex]='football-6';
  const actual=C.allHoles().find(x=>x.id===s.holes[s.holeIndex]);
  s.players[0].x=600;s.players[0].y=450;s.players[0].strokes=expected==='eagle'?actual.par-3:strokes;
  if(shield)s.players[0].effects.noPenalty=1;
  if(collision){s.players.forEach(x=>x.teed=true);s.turn='a';s.players[0].x=300;s.players[1].x=390;s.players[1].y=450;s.players[0].y=450;s.course=G.compileHole({...h,cup:{x:1400,y:650},zones:[]})}
  cmd('golfShoot',{angle:0,power});
  assert.equal(s.phase,'roll');assert.equal(s.rollComment.id,expected);
  const at=s.rollComment.at,deadline=s.deadline,cueSeq=s.cueSeq;
  assert.ok(at>=s.volley.startAt+s.volley.duration*1000);
  assert.ok(!spoken.some(c=>c.line===expected||c.line.startsWith(expected+'-v')));
  tickAt(at-1);assert.equal(s.cueSeq,cueSeq,'no premature reaction');
  if(pause){cmd('golfPause',true);tickAt(at+50);assert.equal(s.cueSeq,cueSeq);cmd('golfPause',false);g.tick()}
  else tickAt(at);
  assert.match(g.view(tv).cues.at(-1).line,new RegExp('^'+expected+'(?:-v[0-9]+)?$'));
  assert.equal(g.view(tv).cues.at(-1).bank,voice&&available);assert.deepEqual(g.view(players[0]).cues,[]);
  if(!pause)assert.equal(s.deadline,deadline,'commentary never extends the shot deadline');
  if(shield)assert.equal(s.players[0].strokes,strokes+1,'protected water did not cost a penalty');
  if(collision){assert.equal(s.lastRoll.bonks,1,'a single collision is enough');for(const p of s.players){assert.equal(p.stats.bonks,1);assert.equal(p.cash,100)}assert.ok(g.view(tv).golf.players.every(p=>p.cash===0),'no replay spoilers')}
 };
 run({expected:'ace',seconds:10,pause:true});
 run({expected:'eagle',seconds:20});
 run({expected:'water-protected',shield:true,power:1,seconds:30,voice:false});
 run({expected:'water',power:1,available:false});
 run({expected:'bonk',power:.3,collision:true});
});

test('Clive distinguishes shared victory, an early stop, and narrated awards',()=>{
 const {createGolfLan}=require('./golf-lan'),tv={role:'tv'},p=[{id:'a',role:'host',name:'A'},{id:'b',role:'player',name:'B'}];
 for(const early of [true,false]){
  let t=1000;const g=createGolfLan({now:()=>t,fast:true,rng:()=>.42});g.start(p,{showHowTo:false});
  const s=g.testState();if(early)g.command(p[0],{type:'finishEarly'});
  else {s.holeIndex=s.holes.length-1;s.phase='holeDone';s.players.forEach(x=>{x.scores=Array(s.holes.length).fill(3);x.ready=true});s.deadline=t;g.tick()}
  assert.match(g.view(tv).cues.at(-1).line,early?/^final-early/:/^final-tie/);
 }
 const locker=require('./golf-locker').createGolfLocker();
 const g=createGolfLan({now:()=>5000,fast:true,rng:()=>.42,locker,lockerKey:m=>m.id});g.start(p.slice(0,1),{length:'theme18',theme:'christmas'});
 const s=g.testState();s.holeIndex=s.holes.length-1;s.phase='holeDone';s.players[0].scores=Array(s.holes.length).fill(3);s.players[0].ready=true;s.deadline=5000;g.tick();
 assert.match(g.view(tv).cues.at(-1).line,/^final/);s.players[0].stats.birdies=3;g.command(p[0],{type:'golfNext'});assert.equal(s.phase,'awards');assert.equal(g.view(tv).golf.awards[0].key,'sharp');assert.match(g.view(tv).cues.at(-1).line,/^award-sharp/);
});

test('Clive samples routine commentary across real 6, 9 and 18-hole LAN simulations without gating play',()=>{
 const {createGolfLan}=require('./golf-lan'),tv={role:'tv'};
 const p=Array.from({length:4},(_,i)=>({id:'p'+i,name:'Tester '+i,role:i?'player':'host'}));
 for(const [mode,length,aimSeconds] of [['turns','theme6',10],['together','mixed9',20],['turns','full18',30]]){
  let t=1000,shots=0,preReplay=0;const heard=new Set(),routine=new Set();let routineCount=0,lastId=0,g;
  g=createGolfLan({now:()=>t,rng:()=>.42,chooseVoice:text=>({bank:true,text,duration:900}),onChange:()=>{
   const v=g.view(tv),c=v?.cues.at(-1);if(!c||c.id===lastId)return;lastId=c.id;heard.add(c.line);
   if(/^(turn|aim)(?:-v\d+)?$/.test(c.line)){routine.add(c.line);routineCount++}
   if(v.phase==='roll'&&!/^(go(?:-v\d+)?|effect-.*)$/.test(c.line)&&t<v.golf.volley.startAt+v.golf.volley.duration*1000)preReplay++;
  }});
  g.start(p,{length,mode,aimSeconds,seed:42,showHowTo:false});
  const s=g.testState();
  for(let i=0;i<3000&&s.phase!=='done';i++){
   if(s.phase==='aim'){
    shots++;assert.equal(s.deadline-t,aimSeconds*1000);
    const h=C.allHoles().find(x=>x.id===s.holes[s.holeIndex]);
    const live=s.players.filter(x=>!x.holed&&!x.picked&&(mode==='together'||x.id===s.turn));
    // Vary angles/power against the real course; no test shortcut for physics.
    for(const x of live)g.command(p.find(a=>a.id===x.id),{type:'golfShoot',value:{angle:Math.atan2(h.cup.y-x.y,h.cup.x-x.x)+(s.volleyNo%3-1)*.09,power:.35+(s.volleyNo%4)*.12}});
   }else if(s.phase==='holeDone'){
    t=s.deadline+1;for(const x of p)if(s.phase==='holeDone')g.command(x,{type:'golfReady'});
   }else if(s.phase==='roll'&&s.rollComment){t=Math.max(t,s.rollComment.at);g.tick()}
   else{t=Math.max(t,s.deadline+1);g.tick()}
  }
  assert.equal(s.phase,'done');assert.equal(s.players[0].scores.length,{theme6:6,mixed9:9,full18:18}[length]);
  assert.equal(preReplay,0);assert.ok(routineCount<shots*.65,mode+' routine call count '+routineCount+' of '+shots);
  assert.ok(routine.size>=3,mode+' rotating prompts');assert.ok(heard.size>=12,mode+' meaningful variation');
 }
});

test('Park Golf playtest fixes: one card at a time, card time after a win, boxes vanish on contact, holed balls stay hidden',()=>{
 const {createGolfLan}=require('./golf-lan');
 const lab={id:'box-lab',par:4,tee:{x:300,y:450,dir:[1,0]},cup:{x:1400,y:650},bounds:[{rect:[100,300,1400,300]}],boxes:[{id:'b1',x:700,y:450}]};
 const A={id:'a',name:'Ava',role:'host',avatar:'colour:blue'},B={id:'b',name:'Ben',role:'player',avatar:'colour:red'},tv={id:'tv',role:'tv'};
 let t=1000;const g=createGolfLan({now:()=>t,rng:()=>.42});
 g.start([A,B],{length:'theme6',theme:'football',mode:'turns',showHowTo:false,voice:false,pranks:true,seed:1});
 const s=g.testState(),tickAt=n=>{t=n;g.tick()};
 for(let i=0;i<3;i++)tickAt(s.deadline+1);
 assert.equal(s.phase,'aim');
 s.course=G.compileHole(lab);s.turn='a';
 const [a,b]=s.players;a.x=400;a.y=450;b.x=400;b.y=520;a.card='power';a.cardNew=false;
 // Ava already holds a card, so rolling over the box does nothing and leaves it for Ben
 g.command(A,{type:'golfShoot',value:{angle:0,power:.45}});
 assert.equal(s.phase,'roll');assert.deepEqual(s.boxesTaken,[]);assert.equal(a.card,'power');
 assert.ok(!s.volley.events.some(e=>e.type==='box'),'no box event for a ball that could not take the box');
 a.holed=true;a.x=s.course.cup.x;a.y=s.course.cup.y; // as if Ava had holed earlier on this hole
 tickAt(s.deadline+1);if(s.phase==='roll')tickAt(s.deadline+1);
 assert.equal(s.phase,'aim','holed player cannot use their self boost on this hole');assert.equal(s.turn,'b');
 b.x=400;b.y=450;
 g.command(B,{type:'golfShoot',value:{angle:0,power:.45}});
 assert.equal(s.phase,'roll');assert.deepEqual(s.boxesTaken,['b1']);assert.ok(b.card,'Ben takes the box');
 const rolling=g.view(tv).golf;
 assert.deepEqual(rolling.boxesTaken,[],'the TV keeps the box until the replay reaches it');
 const ev=rolling.volley.events.find(e=>e.type==='box');assert.ok(ev&&ev.box==='b1'&&ev.ball==='b'&&ev.t>0);
 assert.equal(rolling.players[0].holed,true,'a ball holed earlier stays hidden during the next replay');
 assert.equal(rolling.players[1].holed,false);
 tickAt(s.deadline+1);if(s.phase==='roll')tickAt(s.deadline+1); // the first tick may only release Clive's line
 assert.equal(s.phase,'aim','winning a card no longer stops play for card time');assert.ok(b.card,'Ben keeps it on his phone');
 a.holed=false;a.locked=false;s.turn='a';
 const kind=b.card,def=G.PRANKS[kind];
 assert.equal(g.view(B).golf.cardPlayable,true,'the card can be played while Ava aims');
 g.command(B,{type:'golfPrank',value:def.target==='self'?{}:{target:'a'}});
 assert.equal(b.card,null);assert.equal(s.phase,'aim','playing a card never pauses play');assert.equal(s.banner.by,'b');
 // boxes are one grab per hole: the same box can never deal a second card on this hole
 b.x=400;b.y=450;s.turn='b';g.command(B,{type:'golfShoot',value:{angle:0,power:.45}});
 assert.deepEqual(s.boxesTaken,['b1']);assert.equal(b.card,null,'a box already taken this hole gives nothing');
});

test('Park Golf pranks: some hit one chosen rival, some hit every rival (shields still block)',()=>{
 const {createGolfLan}=require('./golf-lan');
 const ps=['a','b','c','d'].map((id,i)=>({id,name:id.toUpperCase(),role:i?'player':'host',avatar:'colour:blue'}));
 let t=1000;const g=createGolfLan({now:()=>t,rng:G.rng(7)});
 g.start(ps,{length:'theme6',theme:'football',mode:'turns',showHowTo:false,voice:false,pranks:true,seed:1});
 const s=g.testState();for(let i=0;i<3;i++){t=s.deadline+1;g.tick()}
 assert.equal(s.phase,'aim');
 const [a,b,c,d]=s.players;
 assert.equal(G.PRANKS.fog.target,'all');assert.equal(G.PRANKS.cube.target,'rival');
 c.effects.shield=1;d.holed=true;
 s.phase='cards';a.card='fog';b.card='cube';c.card='shockwave';a.cardPass=b.cardPass=c.cardPass=false;g.command(ps[0],{type:'golfPrank',value:{}});
 assert.ok(b.effects.fog>0,'every rival still playing is hit');assert.ok(!c.effects.fog,'a shield blocks it');assert.ok(!c.effects.shield,'and is used up');
 assert.ok(!d.effects.fog,'a player who has finished the hole is left alone');assert.ok(!a.effects.fog,'never the player who played it');
 assert.equal(s.banner.all,true);assert.deepEqual(s.banner.blockedIds,['c']);
 assert.equal(s.cues.at(-1).line,'card-fog','Clive says what the card does');
 assert.equal(g.view({id:'tv',role:'tv'}).golf.players[1].effects.fog,1,'the TV can badge the ball');
 b.card='cube';assert.throws(()=>g.command(ps[1],{type:'golfPrank',value:{}}),/Choose a rival/);
 g.command(ps[1],{type:'golfPrank',value:{target:'c'}});assert.ok(c.effects.cube>0);assert.ok(!a.effects.cube,'single-target pranks hit only the chosen rival');
 for(const p of s.players)p.teed=true; // mid-hole: everyone has teed off
 const before=[a.x,a.y,b.x,b.y];c.card='shockwave';g.command(ps[2],{type:'golfPrank',value:{}});
 assert.ok(a.x!==before[0]||a.y!==before[1]);assert.ok(b.x!==before[2]||b.y!==before[3]);
 for(const p of [a,b])assert.ok(s.course.bounds.some(q=>G.pointInPoly(p.x,p.y,q)),'shoved balls stay on the course');
 // the effect rides on the shot: the replay carries it for the TV badge and Clive calls it
 s.turn='b';s.phase='aim';b.effects={power:1};b.aim={angle:0,power:.3};b.locked=false;
 g.command(ps[1],{type:'golfShoot',value:{angle:0,power:.3}});
 if(s.phase==='aim'){for(const p of s.players)p.locked=true}
 assert.ok(s.volley,'the shot is replaying');assert.deepEqual(s.volley.fx.b,['power']);
 assert.equal(s.cues.at(-1).line,'effect-power');assert.deepEqual(g.view({id:'tv',role:'tv'}).golf.volley.fx.b,['power']);
});

test('Park Golf Turns: only the player whose go it is stands on the tee; waiting balls are off the course',()=>{
 const {createGolfLan}=require('./golf-lan');
 const ps=['a','b','c'].map((id,i)=>({id,name:id,role:i?'player':'host',avatar:'colour:blue'})),tv={id:'tv',role:'tv'};
 let t=1000;const g=createGolfLan({now:()=>t,rng:G.rng(3)});
 g.start(ps,{length:'theme6',theme:'football',mode:'turns',showHowTo:false,voice:false,pranks:false,seed:1});
 const s=g.testState();for(let i=0;i<3;i++){t=s.deadline+1;g.tick()}
 assert.equal(s.phase,'aim');const hole=C.allHoles().find(h=>h.id===s.holes[0]);
 const shown=()=>g.view(tv).golf.players.filter(p=>p.x!=null).map(p=>p.id);
 assert.deepEqual(shown(),[s.turn],'only the shooter is on the course');
 const first=P=>s.players.find(p=>p.id===P);assert.equal(first(s.turn).x,hole.tee.x);assert.equal(first(s.turn).y,hole.tee.y);
 const one=s.turn;g.command(ps.find(p=>p.id===one),{type:'golfShoot',value:{angle:Math.atan2(hole.cup.y-hole.tee.y,hole.cup.x-hole.tee.x),power:.02+.1}});
 assert.deepEqual(s.volley.ids,[one],'waiting balls are not in the physics');
 t=s.deadline+1;g.tick();if(s.phase==='roll'){t=s.deadline+1;g.tick()}
 assert.equal(s.phase,'aim');assert.notEqual(s.turn,one);
 assert.deepEqual(shown().sort(),[one,s.turn].sort());
 const me=first(s.turn),other=first(one);assert.ok(Math.hypot(me.x-other.x,me.y-other.y)>=G.BALL_R*2.6,'the next player tees up clear of a ball left near the tee');
 // Together still lines everyone up
 let t2=1000;const h2=createGolfLan({now:()=>t2,rng:G.rng(4)});h2.start(ps,{length:'theme6',theme:'football',mode:'together',showHowTo:false,voice:false,pranks:false});
 const s2=h2.testState();for(let i=0;i<3;i++){t2=s2.deadline+1;h2.tick()}
 assert.equal(h2.view(tv).golf.players.filter(p=>p.x!=null).length,3);
});

test('17% launch preview, double power, and tunnel deflection use the same engine',()=>{
 const course=G.compileHole({id:'fairway',par:4,tee:{x:200,y:450,dir:[1,0]},cup:{x:1400,y:650},bounds:[{rect:[100,200,1400,500]}]});
 const ball={id:'a',x:200,y:450};const distance=G.previewDistance(course,ball,.17);
 const res=G.simulateVolley(course,{clock:0,balls:[ball]},[{id:'a',angle:0,power:.17}],{record:false}).results[0];
 assert.ok(distance>85);assert.ok(Math.abs(res.x-200-distance)<5);
 assert.equal(G.launchSpeed(.5,{powerMul:2}),G.launchSpeed(.5)*2);
 const [vx,vy]=G.tunnelVelocity({inDir:[1,0],out:[10,20,0,1]},300,150);assert.ok(vx<0&&vy>0);assert.ok(Math.abs(vx/vy+.5)<.001);
});
test('all twenty cards can be applied, with public effects and matching cup/power controls',()=>{
 const {createGolfLan}=require('./golf-lan'),ps=['a','b','c'].map((id,i)=>({id,name:id,role:i?'player':'host',avatar:'colour:blue'}));
 for(const [kind,def] of Object.entries(G.PRANKS)){
  let t=1000;const g=createGolfLan({now:()=>t,rng:G.rng(3),fast:true});
  g.start(ps,{length:'theme6',theme:'football',mode:'turns',showHowTo:false,voice:false});
  const s=g.testState();for(let i=0;i<3;i++){t=s.deadline+1;g.tick()}
  s.course=G.compileHole({id:'lab',par:4,tee:{x:200,y:450,dir:[1,0]},cup:{...hole(s.holes[0]).cup},bounds:[{rect:[50,50,1500,800]}]});
  s.players.forEach((p,i)=>Object.assign(p,{teed:true,x:200+i*120,y:450}));const [a,b]=s.players;a.card=kind;a.cardPass=false;s.phase='cards';
  const bx=b.x,by=b.y;g.command(ps[0],{type:'golfPrank',value:{target:'b'}});assert.equal(a.card,null,kind);
  const v=g.view({role:'tv'}).golf,me=g.view(ps[0]).golf,target=v.players.find(p=>p.id==='b');
  if(def.target==='place'){assert.equal(v.items[0].kind,kind);assert.equal(target.effects[kind],3)}
  else if(def.instant){assert.ok(b.x!==bx||b.y!==by,kind+' moves rival')}
  else assert.ok((def.target==='self'?v.players[0]:target).effects[kind]>0,kind);
  if(kind==='bigCup')assert.equal(v.players[0].shape.cup,24);
  if(kind==='shrinkCup')assert.equal(target.shape.cup,9);
  if(kind==='power')assert.equal(me.powerMul,2);
  if(kind==='fog')assert.equal(g.view(ps[1]).golf.fog,true);
  if(kind==='reverse')assert.equal(g.view(ps[1]).golf.mirror,true);
 }
});
test('all 54 holes have specific Clive lines, money is formatted in pounds and pence',()=>{
 const D=require('../../dialogue/golf'),U=require('./golf-ui');
 for(const h of C.allHoles())assert.ok(D.lines.some(l=>l.id==='course-'+h.id));
 assert.equal(U.money(750),'£7.50');assert.equal(U.money(700),'£7');
});

test('Park Golf briefings describe actual traps and use the correct public hole identity',()=>{
 const D=require('../../dialogue/golf');
 const zoneIds=new Set(['sprinkler','lights','gust','ice','sand','mud','slope','boost','water']);
 for(const h of C.allHoles()){
  const cue=D.lines.find(l=>l.id==='course-'+h.id),hazards=C.holeHazards(h),keys=new Set(hazards.map(x=>x.id));
  assert.ok(cue.text.toLowerCase().startsWith(h.name.replace(/’s\b|’/g,'').toLowerCase()),h.id+' correctly named');
  assert.ok(cue.text.length<=180&&cue.text.length>=70,h.id+' readable briefing length');
  for(const x of h.zones||[])if(zoneIds.has(x.kind))assert.ok(keys.has(x.kind),h.id+' explains zone '+x.kind);
  for(const x of h.bumpers||[])assert.ok(keys.has(x.kind),h.id+' explains bumper '+x.kind);
  for(const x of h.solids||[])assert.ok(keys.has(x.kind||'wall'),h.id+' explains solid '+x.kind);
  for(const x of h.movers||[])assert.ok(keys.has(x.art==='wall'?'movingWall':x.art),h.id+' explains mover '+x.art);
  if(h.teleports?.length)assert.ok(keys.has(h.theme==='christmas'?'chimney':'teleport'));
  if(h.ramps?.length)assert.ok(keys.has(h.theme==='christmas'?'skiJump':'ramp'));
  assert.equal(hazards.length,keys.size);
 }
 const snowy=hole('christmas-1'),snow=D.lines.find(l=>l.id==='course-christmas-1').text;
 assert.deepEqual(C.holeHazards(snowy).map(x=>x.id),['ice','gust','snowman','candy']);
 for(const key of ['ice','blizzards','snowman','candy canes'])assert.match(snow,new RegExp(key,'i'));
 assert.deepEqual(C.holeHazards(hole('racing-1')).map(x=>x.id),['lights','safetyCar','tyres']);
 assert.equal(C.themes.christmas.palette.wall,'#397bb6');
});
test('Park Golf finishes hole narration before automatic aiming, with bounded reading fallback and host skip',()=>{
 const {createGolfLan,timings}=require('./golf-lan'),a={id:'a',role:'host',name:'Ava'},b={id:'b',role:'player',name:'Ben'},tv={role:'tv'};
 for(const [voice,available,duration,skip] of [[true,true,12300,false],[true,false,0,false],[false,false,0,false],[true,true,90000,false],[true,true,12300,true]]){
  let t=1000;
  const g=createGolfLan({now:()=>t,rng:()=>.42,chooseVoice:text=>available?{bank:true,duration,text}:null});
  g.start([a,b],{theme:'christmas',length:'theme9',showHowTo:false,voice,pranks:false});
  g.command(a,{type:'golfNext'});g.command(a,{type:'golfNext'});
  const s=g.testState(),view=g.view(tv),line=view.cues.at(-1);
  assert.equal(s.phase,'holeIntro');assert.equal(line.line,'course-christmas-1');
  assert.equal(g.view(b).golf.briefing,line.text);assert.deepEqual(g.view(b).cues,[]);
  assert.equal(g.view(a).actionWindow,null);assert.equal(g.view(b).actionWindow,null);
  const expected=Math.max(timings.holeIntro,Math.min(20000,(voice&&available?duration:line.text.trim().split(/\s+/).length*400)+650));
  assert.equal(s.deadline,t+expected);
  assert.throws(()=>g.command(b,{type:'golfNext'}),/Host only/);
  if(skip)g.command(a,{type:'golfNext'});
  else{t=s.deadline-1;g.tick();assert.equal(s.phase,'holeIntro');t++;g.tick()}
  assert.equal(s.phase,'aim');assert.equal(s.deadline,t+20000);assert.equal(g.view(a).golf.briefing,null);
 }
});

test('a free shot never evades attempt limit, and insurance lasts three shots',()=>{
 const {createGolfLan}=require('./golf-lan');const a={id:'a',name:'Ava',role:'host'};let t=1000;
 const g=createGolfLan({now:()=>t,fast:true,rng:()=>.42});g.start([a],{length:'theme6',theme:'football',showHowTo:false,pranks:false});
 const s=g.testState();for(let i=0;i<3;i++){t=s.deadline+1;g.tick()}
 const p=s.players[0];p.attempts=7;p.strokes=0;p.effects={freeShot:1,noPenalty:3};
 g.command(a,{type:'golfShoot',value:{angle:0,power:.03}});assert.equal(p.attempts,8);assert.equal(p.picked,true);assert.equal(p.strokes,0);assert.equal(p.effects.noPenalty,2);assert.equal(p.effects.freeShot,undefined);
 const v=g.view({role:'tv'}).golf;assert.equal(v.players[0].attempts,7);assert.equal(v.players[0].effects.noPenalty,3);
});

test('cards are played from the phone during play, never during a roll; pranks only hit rivals who have not locked in (Turns and Together)',()=>{
 const {createGolfLan}=require('./golf-lan'),ps=['a','b'].map((id,i)=>({id,name:id,role:i?'player':'host',avatar:'colour:blue'}));
 for(const mode of ['turns','together']){
  let t=1000;const g=createGolfLan({now:()=>t,rng:G.rng(7),fast:true});g.start(ps,{length:'theme6',theme:'football',mode,showHowTo:false,voice:false,pranks:true});
  const s=g.testState();for(let i=0;i<3;i++){t=s.deadline+1;g.tick()}
  assert.equal(s.phase,'aim');
  const [a,b]=s.players;Object.assign(a,{card:'iceBall',cardNew:false,teed:true});b.teed=true;
  if(mode==='turns')s.turn='b';
  // a prank lands straight away on a rival who is still aiming
  g.command(ps[0],{type:'golfPrank',value:{}});assert.equal(a.card,null);assert.equal(b.effects.iceBall,1);assert.equal(s.phase,'aim');
  // a rival who has locked in is safe
  a.card='glueBall';if(mode==='together'){b.aim={angle:0,power:.05};b.locked=true;assert.throws(()=>g.command(ps[0],{type:'golfPrank',value:{target:'b'}}),/locked in/);b.locked=false}
  // power-ups only before you lock in
  if(mode==='together'){a.card='power';a.aim={angle:0,power:.05};a.locked=true;assert.throws(()=>g.command(ps[0],{type:'golfPrank',value:{}}),/locked in/);a.locked=false;a.card='glueBall'}
  for(const member of ps){if(g.view(member).actionWindow)g.command(member,{type:'golfShoot',value:{angle:0,power:.05}})}
  assert.equal(s.phase,'roll');assert.throws(()=>g.command(ps[0],{type:'golfPrank',value:{target:'b'}}),/not during a roll/);assert.equal(a.card,'glueBall');
  for(let i=0;i<4&&s.phase==='roll';i++){t=s.deadline+1;g.tick()}
  assert.notEqual(s.phase,'cards','no card time pop-up between shots');
 }
});

test('Park Golf Together: balls pass through each other; Turns and direct physics still collide',()=>{
 const {createGolfLan}=require('./golf-lan');
 const ps=['a','b'].map((id,i)=>({id,name:id,role:i?'player':'host',avatar:'colour:blue'}));
 const h={id:'flat',par:3,tee:{x:300,y:450,dir:[1,0]},cup:{x:1400,y:650},bounds:[{rect:[100,200,1400,500]}]};
 const play=mode=>{let t=1000;const g=createGolfLan({now:()=>t,rng:G.rng(5)});
  g.start(ps,{length:'theme6',theme:'football',mode,showHowTo:false,voice:false,pranks:false,seed:2});
  const s=g.testState();for(let i=0;i<3;i++){t=s.deadline+1;g.tick()}
  assert.equal(s.phase,'aim');s.course=G.compileHole(h);
  s.players.forEach(p=>{p.teed=true;p.y=450});s.players[0].x=300;s.players[1].x=500;
  if(mode==='turns'){s.turn='a';g.command(ps[0],{type:'golfShoot',value:{angle:0,power:.4}})}
  else{g.command(ps[0],{type:'golfShoot',value:{angle:0,power:.4}});g.command(ps[1],{type:'golfShoot',value:{angle:Math.PI,power:.4}})}
  assert.equal(s.phase,'roll');return s.volley.events.filter(e=>e.type==='ball').length};
 assert.equal(play('together'),0,'head-on shots in Together pass through');
 assert.ok(play('turns')>0,'Turns keeps ball collisions');
 const c=G.compileHole(h),balls=[{id:'a',x:300,y:450},{id:'b',x:500,y:450}],shots=[{id:'a',angle:0,power:.4}];
 assert.ok(G.simulateVolley(c,{clock:0,balls},shots,{record:false}).events.some(e=>e.type==='ball'));
 assert.ok(!G.simulateVolley(c,{clock:0,balls},shots,{record:false,ballsCollide:false}).events.some(e=>e.type==='ball'));
});

test('Park Golf ghost ball passes through bumpers, balls and dropped walls but not the course edge; tiny ball still matters',()=>{
 const flat={id:'flat',par:3,tee:{x:300,y:450,dir:[1,0]},cup:{x:1350,y:250},bounds:[{rect:[100,200,1400,500]}]};
 const ghost=G.PRANKS.ghost.mods,tiny=G.PRANKS.tinyBall.mods;
 const roll=(h,mods,power=.4,items=[])=>G.simulateVolley(G.compileHole(h),{clock:0,balls:[{id:'a',x:300,y:450,mods}],items},[{id:'a',angle:0,power}],{record:false}).results[0];
 const bump={...flat,bumpers:[{x:600,y:450,r:30,kind:'snowman'}]};
 assert.ok(roll(bump,{}).x<600,'a normal ball bounces off the snowman');
 assert.ok(roll(bump,ghost).x>640,'the ghost ball glides through it');
 const bar=[{kind:'barrier',x:600,y:450,angle:Math.PI/2,len:90,width:12}];
 assert.ok(roll(flat,{},.4,bar).x<600&&roll(flat,ghost,.4,bar).x>620,'dropped walls');
 {const r=roll(flat,ghost,1);assert.ok(r.x>100&&r.x<1500&&r.y>200&&r.y<700,'the course edge still stops a ghost ball')}
 const wall=G.compileHole(flat),back=m=>G.simulateVolley(wall,{clock:0,balls:[{id:'a',x:1200,y:450,mods:m}]},[{id:'a',angle:0,power:.5}],{record:false}).results[0].x;
 assert.ok(back(tiny)<back({})-20,'a tiny ball bounces harder off walls');
 assert.ok(tiny.captureMul<1,'a tiny ball is harder to sink');
});

test('Park Golf Turns: the last hole winner tees off first; ties keep the previous order',()=>{
 const {createGolfLan}=require('./golf-lan');
 const ps=['a','b','c'].map((id,i)=>({id,name:id,role:i?'player':'host',avatar:'colour:blue'}));
 let t=1000;const g=createGolfLan({now:()=>t,rng:G.rng(6)});
 g.start(ps,{length:'theme6',theme:'football',mode:'turns',showHowTo:false,voice:false,pranks:false,seed:3});
 const s=g.testState();for(let i=0;i<3;i++){t=s.deadline+1;g.tick()}
 assert.equal(s.phase,'aim');assert.equal(s.turnOrder.length,3);
 const finishHole=strokes=>{s.players.forEach(p=>{p.holed=true;p.strokes=strokes[p.id]});s.phase='holeIntro';s.deadline=t;
  for(let i=0;i<20&&s.phase!=='holeDone';i++){t+=1000;g.tick()}assert.equal(s.phase,'holeDone');
  s.players.forEach(p=>g.command(ps.find(x=>x.id===p.id),{type:'golfReady',value:true}));for(let i=0;i<20&&s.phase!=='aim';i++){t=s.deadline+1;g.tick()}assert.equal(s.phase,'aim')};
 const last=id=>{const sc=s.players.find(p=>p.id===id).scores;return sc[sc.length-1]},total=id=>s.players.find(p=>p.id===id).scores.reduce((a,b)=>a+b,0);
 const honours=(prev,label)=>{for(let i=1;i<s.turnOrder.length;i++){const x=s.turnOrder[i-1],y=s.turnOrder[i];
   assert.ok(last(x)<last(y)||last(x)===last(y)&&prev.indexOf(x)<prev.indexOf(y),label+': '+JSON.stringify({order:s.turnOrder,prev,scores:s.players.map(p=>[p.id,p.scores])}))}};
 let prev=s.turnOrder.slice();finishHole({a:1,b:3,c:4});honours(prev,'hole 1');
 // a leads overall, but c wins hole 2: c goes first on hole 3
 prev=s.turnOrder.slice();finishHole({a:4,b:3,c:1});honours(prev,'hole 2');
 assert.equal(s.turnOrder[0],'c');assert.equal(s.turn,'c','the hole winner tees off, not the overall leader');
 prev=s.turnOrder.slice();finishHole({a:2,b:2,c:2});honours(prev,'tied hole');assert.deepEqual(s.turnOrder,prev,'a tied hole keeps the order from the hole before');assert.deepEqual(s.players.map(p=>p.scores),[[1,4,2],[3,3,2],[4,1,2]]);
});
