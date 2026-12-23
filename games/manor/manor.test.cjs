'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const S=require('./manor-shared'),H=require('./manor-house'),D=require('../../dialogue/manor'),{createManorLan,CASH,T}=require('./manor-lan');
const setup=(n,{seed=1,config={},bots=0,online=()=>true}={})=>{
 let time=1e6,result=null;const rng=S.mulberry(seed),engine=createManorLan({now:()=>time,rng,fast:true,isOnline:online,onResult:r=>result=r});
 const players=Array.from({length:n},(_,i)=>({id:'p'+i,name:'Player '+i,bot:i>=n-bots}));engine.start(players,{showHowTo:false,...config});
 const member=id=>({id,role:id==='p0'?'host':'player'}),view=id=>engine.view(id==='tv'?{id:'tv',role:'tv'}:member(id));
 const cmd=(id,type,value,extra={})=>{const v=view(id);return engine.command(member(id),{type,value,matchId:v.id,phase:v.phase,serial:v.serial,...extra})};
 const wait=(ms,step=500)=>{for(let t=0;t<ms;t+=step){time+=step;engine.tick()}};
 return {engine,players,view,cmd,wait,s:()=>engine.testState(),result:()=>result,ids:players.map(p=>p.id),
  to(phase){for(let i=0;i<4000&&engine.testState().phase!==phase;i++)wait(500);assert.equal(engine.testState().phase,phase)}}};
const vote=(g,ids,key,option)=>ids.forEach(id=>{if(!['who','chair'].includes(key)||option!==id)g.cmd(id,'manorVote',{key,option})});
const solveAll=(g,ids=g.ids)=>ids.forEach(id=>g.cmd(id,'manorSolve',S.solution(g.view(id).manor.puzzle.data)));
const toRoom=(g,kind)=>{g.to('room');const id=g.s().ballot.cats[0].options.find(r=>g.s().contents[r]===kind);vote(g,g.ids,'room',id);g.to('puzzle');return id};

test('content: twelve rooms on two floors, ten treats, seven items and a line for every one of them',()=>{
 assert.equal(S.ROOMS.length,12);assert.equal(S.ROOMS.filter(r=>r.floor===0).length,6);assert.equal(S.TREATS.length,10);assert.equal(S.ITEMS.length,7);
 const ids=new Set(D.lines.map(l=>l.id));assert.equal(ids.size,D.lines.length);
 for(const id of [...S.ROOMS.map(r=>'go-'+r.id),...S.TREATS.map(t=>'treat-'+t.id),...S.ITEMS.map(i=>'item-'+i.id),...S.guide.map((_,i)=>'guide-'+(i+1))])assert.ok(ids.has(id),id);
 for(const l of D.lines.filter(l=>/^welcome/.test(l.id))){assert.ok(l.text.includes(D.presenter.replace('É','E')));assert.ok(l.text.includes(D.title))}
 assert.deepEqual([...new Set(S.ROOMS.map(r=>r.puzzle))].sort(),['order','pairs','slide','sums']);
});
test('every line the engine can ask for exists',()=>{
 const src=require('node:fs').readFileSync(__dirname+'/manor-lan.js','utf8'),ids=new Set(D.lines.map(l=>l.id));
 for(const id of ['welcome','crime','howto-offer','secrets','tie','room-first','room','room-last','puzzle','last-one','dusted','locked-one','locked-many','crumbs','found-here','chair','question','answer','answer-match','answer-clear','answer-dodge','answer-plain','hunt','hunt-close','hunt-one','hunt-more','midnight','accuse','accuse-last','right-0','right-1','right-2','caught','escaped','replay','closing-caught','closing-escaped','closing-early']){assert.ok(ids.has(id),id);assert.ok(src.includes(id.startsWith('right-')?"'right-'":"'"+id+"'"),id+' is used')}
});
test('all four puzzles can be solved at every level, never start solved, and reject wrong or malformed answers',()=>{
 const rng=S.mulberry(3);
 for(const type of ['order','slide','pairs','sums'])for(const level of S.LEVELS)for(let i=0;i<(type==='slide'?25:150);i++){
  const p=S.makePuzzle(type,level,rng);assert.ok(S.solved(p,S.solution(p)),type+level);
  for(const bad of [null,undefined,{},[],'1',[99,99,99],[[0,0]]])assert.equal(S.solved(p,bad),false);
  if(type==='slide'){const start=S.slideStart(p),[low,high]={child:[2,2],easy:[3,4],normal:[5,6],hard:[7,9]}[level];assert.equal(S.slideOut(p,start),false);assert.ok(p.sol.length>=low&&p.sol.length<=high,level+' takes '+p.sol.length);
   assert.equal(S.solved(p,p.sol.slice(0,-1)),false);assert.equal(S.solved(p,[[0,p.n]]),false,'nothing can jump over a piece');assert.equal(S.solved(p,[[99,1]]),false)}
  if(type==='pairs')for(const set of p.sets)assert.equal(set.socks.length-new Set(set.socks.map(String)).size,1,'exactly one matching pair');
 }
});
test('the picture always hides nine treats, leaves out the stolen one, and a tap finds only what is under it',()=>{
 for(let seed=0;seed<60;seed++){const missing=S.TREATS[seed%10].id,o=S.scene(seed,missing),treats=o.filter(x=>x.kind==='treat');
  assert.equal(treats.length,9);assert.ok(!treats.some(t=>t.id===missing));assert.ok(!o.some(x=>x.kind==='junk'&&S.TREATS.some(t=>t.icon===x.e)),'no look-alike treats in the clutter');
  for(const t of treats)assert.ok(S.hit(o,t.x,t.y));assert.equal(S.hit(o,2,2),null)}
});
test('deal: everyone wears a different four of seven, and the rooms hold seven Who, four Where and one hiding place',()=>{
 for(let seed=0;seed<40;seed++){const g=setup(8,{seed}),s=g.s();assert.equal(new Set(s.players.map(p=>p.outfit.join())).size,8);assert.ok(s.players.every(p=>p.outfit.length===4));
  const kinds=Object.values(s.contents);assert.equal(kinds.filter(k=>k==='who').length,7);assert.equal(kinds.filter(k=>k==='where').length,4);assert.equal(kinds.filter(k=>k==='here').length,1)}
});
test('secrets: nobody else’s phone, nor the TV, is told the thief, the treat, the room or an outfit before the reveal',()=>{
 const g=setup(5,{seed:4}),s=g.s();
 for(let guard=0;guard<4000&&s.phase!=='reveal';guard++){
  for(const id of ['tv',...g.ids.filter(id=>id!==s.thief)]){const v=g.view(id),m=v.manor;assert.equal(m.solution,null);assert.ok(m.players.every(p=>!('outfit' in p)&&!('thief' in p)));if(id==='tv')assert.equal(m.secret,null);else{assert.equal(m.secret.thief,false);assert.ok(!('contents' in m.secret)&&!('treat' in m.secret)&&!('room' in m.secret));assert.equal(v.cues.length,0)}
   if(m.ballot&&!['room','chair'].includes(m.ballot.kind))assert.equal(m.ballot.open,null)}
  g.wait(500);
 }
 assert.equal(s.phase,'reveal');const mine=g.view(s.thief).manor.secret;assert.equal(mine.thief,true);assert.equal(mine.room,s.hideout);
 assert.equal(g.view('tv').manor.solution.who,s.thief);
});
test('"never the thief" is respected, and falls back safely when everybody is ticked',()=>{
 for(let seed=0;seed<40;seed++)assert.ok(!['p0','p1'].includes(setup(4,{seed,config:{neverThief:['p0','p1']}}).s().thief));
 assert.ok(setup(4,{config:{neverThief:['p0','p1','p2','p3']}}).s().thief);
});
test('everybody right: the room is dusted, a Who clue is really worn by the thief and the room is crossed off',()=>{
 const g=setup(4),id=toRoom(g,'who');solveAll(g);g.to('outcome');const s=g.s();
 assert.equal(s.rooms[id].status,'dusted');assert.equal(s.outcome.finding.kind,'who');assert.ok(s.players.find(p=>p.id===s.thief).outfit.includes(s.outcome.finding.item));assert.ok(!s.where.includes(id));
});
test('crumbs cut the map to about a third and always keep the real hiding place; finding it settles the room',()=>{
 let g=setup(4),s;toRoom(g,'where');solveAll(g);g.to('outcome');s=g.s();assert.equal(s.where.length,4);assert.ok(s.where.includes(s.hideout));
 g=setup(4);toRoom(g,'here');solveAll(g);g.to('outcome');s=g.s();assert.deepEqual(s.where,[s.hideout]);
});
test('one person wrong: the TV names them and the room is locked for good, but the thief is not given away',()=>{
 const g=setup(5),id=toRoom(g,'who'),s=g.s();g.cmd(s.thief,'manorFumble');
 const p=g.view(s.thief).manor.puzzle;assert.equal(p.fumbled,true);g.cmd(s.thief,'manorSolve',S.solution(p.data));assert.equal(s.solved[s.thief],undefined,'a fumble sticks');
 assert.throws(()=>g.cmd(g.ids.find(x=>x!==s.thief),'manorFumble'),/Keep trying/);
 solveAll(g,g.ids.filter(x=>x!==s.thief));assert.equal(s.phase,'puzzle','the group still has to wait and wonder');assert.ok(s.deadline-1e6>0);
 g.to('outcome');assert.deepEqual(g.view('tv').manor.outcome,{room:id,missed:[s.thief],finding:null});assert.equal(s.rooms[id].status,'locked');assert.ok(!JSON.stringify(g.view('tv').manor.puzzle).includes('fumbled'));
 g.to('room');assert.ok(!s.ballot.cats[0].options.includes(id));assert.ok(s.where.includes(id),'a locked room can still be the hiding place');
});
test('a wrong puzzle answer can be tried again, and a dropped phone never locks a room',()=>{
 let g=setup(4);toRoom(g,'who');assert.throws(()=>g.cmd('p1','manorSolve',[9]),/Try again/);solveAll(g);assert.equal(Object.keys(g.s().solved).length,4);
 const off=new Set();g=setup(4,{online:id=>!off.has(id)});toRoom(g,'who');off.add('p3');solveAll(g,['p0','p1','p2']);g.to('outcome');assert.deepEqual(g.s().outcome.missed,[]);
});
test('votes: ties get one second vote, nobody can vote for themselves, and late taps are ignored',()=>{
 const g=setup(4);g.to('room');const [a,b]=g.s().ballot.cats[0].options;vote(g,['p0','p1'],'room',a);vote(g,['p2','p3'],'room',b);g.wait(4000);
 assert.equal(g.s().phase,'room');assert.equal(g.s().ballot.tie,true);assert.deepEqual(g.s().ballot.cats[0].options.slice().sort(),[a,b].sort());
 const old=g.view('p1');vote(g,g.ids,'room',b);g.to('roomResult');assert.equal(g.s().room,b);
 g.engine.command({id:'p1',role:'player'},{type:'manorVote',value:{key:'room',option:a},matchId:old.id,phase:old.phase,serial:old.serial});assert.equal(g.s().room,b);
 g.to('puzzle');solveAll(g);g.to('chair');assert.throws(()=>g.cmd('p1','manorVote',{key:'chair',option:'p1'}),/options shown/);assert.throws(()=>g.cmd('p1','manorVote',{key:'chair',option:'nobody'}),/options shown/);
});
test('the chair: the answer is always true, the other half is marked as skipped, and nobody sits twice running',()=>{
 const g=setup(5);let last=null;
 for(let h=0;h<4;h++){
  g.to('chair');const s=g.s(),sit=s.ballot.cats[0].options.find(id=>id!==last)||s.ballot.cats[0].options[0];if(last)assert.ok(!s.ballot.cats[0].options.includes(last));
  vote(g,g.ids,'chair',sit);g.to('question');
  assert.equal(s.questions.length,3);const who=s.chair;last=who;assert.throws(()=>g.cmd(who,'manorVote',{key:'question',option:0}),/not open/);
  vote(g,g.ids.filter(x=>x!==who),'question',0);g.to('answer');assert.equal(g.view(who).manor.choices.length,2);assert.ok(g.ids.filter(x=>x!==who).every(x=>g.view(x).manor.choices===null));
  const [a,b]=s.question;assert.throws(()=>g.cmd(g.ids.find(x=>x!==who),'manorAnswer',a),/in the chair/);g.cmd(who,'manorAnswer',a);
  assert.equal(s.known[who][a],s.players.find(p=>p.id===who).outfit.includes(a));assert.ok(s.known[who][b]!==undefined);
 }
});
test('the picture hunt happens once, halfway, and whatever is not found stays a suspect',()=>{
 for(const [n,total] of [[4,4],[7,5]]){const g=setup(n);g.to('hunt');const s=g.s();assert.equal(s.total,total);assert.equal(s.hour,2);
  const spots=g.view('p0').manor.hunt.picture.filter(o=>o.kind==='treat');g.cmd('p1','manorTap',{x:spots[0].x,y:spots[0].y});g.cmd('p1','manorTap',{x:spots[1].x,y:spots[1].y});assert.equal(s.hunt.found.length,1,'taps are paced');
  assert.throws(()=>g.cmd('p2','manorTap',{x:'a'}),/Tap the picture/);for(const o of spots.slice(1)){g.cmd('p2','manorTap',{x:o.x,y:o.y});g.wait(500)}
  assert.deepEqual(s.what,[s.treat]);g.to('huntResult');g.to('room');g.to('midnight')}
});
const midnight=(g,pick)=>{g.to('accuse');const s=g.s(),want=pick(s);for(const id of g.ids)for(const c of s.ballot?.cats.slice()||[]){let o=want[c.key];if(c.key==='who'&&o===id)o=c.options.find(x=>x!==id);g.cmd(id,'manorVote',{key:c.key,option:o})}g.wait(3500)};
test('midnight: right first time ends it; a wrong first guess says only how many are right and gives one last guess',()=>{
 let g=setup(5);midnight(g,s=>({who:s.thief,what:s.treat,where:s.hideout}));assert.equal(g.s().phase,'reveal');g.to('done');let r=g.result();
 assert.equal(r.caught,true);assert.ok(!r.winnerIds.includes(g.s().thief));assert.equal(r.winnerIds.length,4);
 g=setup(5);const wrong=s=>({who:s.players.find(p=>p.id!==s.thief).id,what:s.what[0],where:s.where[0]});midnight(g,wrong);assert.equal(g.s().phase,'verdict');
 const v=g.view('p1').manor;assert.equal(v.verdicts.length,1);assert.deepEqual(Object.keys(v.verdicts[0]).sort(),['right','what','where','who']);assert.equal(v.solution,null);
 midnight(g,wrong);assert.equal(g.s().phase,'reveal');g.to('done');r=g.result();assert.equal(r.caught,false);assert.deepEqual(r.winnerIds,[g.s().thief]);assert.equal(r.thiefName,g.s().players.find(p=>p.id===g.s().thief).name);
});
test('cash: everyone gets at least £300, the winning side is £50 clear, bots get no bonus and an early finish pays nothing',()=>{
 for(let seed=0;seed<30;seed++){const g=setup(4+seed%5,{seed,bots:seed%3});g.to('done');const r=g.result(),humans=r.players.filter(p=>!p.bot),win=humans.filter(p=>r.winnerIds.includes(p.id)),lose=humans.filter(p=>!r.winnerIds.includes(p.id)),base=p=>p.stats.winningsPence-p.stats.awardBonusPence;
  for(const p of humans)assert.ok(base(p)>=30000);if(win.length&&lose.length)assert.ok(Math.min(...win.map(base))>=Math.max(...lose.map(base))+5000);for(const p of r.players.filter(p=>p.bot))assert.equal(p.stats.gameBonusPence,0);
  assert.equal(r.gloryEligible,!r.players.some(p=>p.bot),'only all-human matches count');assert.ok(r.awards.every(a=>a.recipientIds.every(id=>humans.some(p=>p.id===id))))}
 const g=setup(4);g.to('chair');g.cmd('p0','finishEarly');assert.equal(g.s().phase,'done');assert.deepEqual(g.result().winnerIds,[]);assert.equal(g.result().gloryEligible,false,'an early finish never counts');assert.ok(g.result().players.every(p=>p.stats.winningsPence===0));
});
test('pause freezes every clock, host-only controls stay host-only, and bad starts are refused',()=>{
 const g=setup(4,{bots:1});g.to('room');const left=g.s().deadline-g.view('tv').deadline;assert.equal(left,0);g.cmd('p0','manorPause',true);const phase=g.s().phase,rem=g.s().remaining;g.wait(300000);assert.equal(g.s().phase,phase);assert.throws(()=>vote(g,['p1'],'room',g.s().ballot.cats[0].options[0]),/paused/);
 g.cmd('p0','manorPause',false);assert.equal(g.s().remaining,rem);assert.equal(g.s().phase,phase);assert.throws(()=>g.cmd('p1','manorNext'),/Host only/);assert.throws(()=>g.cmd('p1','manorPause',true),/Host only/);
 const make=n=>Array.from({length:n},(_,i)=>({id:'x'+i,name:'x',bot:false})),e=createManorLan();for(const bad of [make(3),make(9),make(4).map(p=>({...p,bot:true})),make(4).map(p=>({...p,id:'same'}))])assert.throws(()=>e.start(bad),/needs/);
});
test('How to Play is offered, can be skipped, and runs through all five pages',()=>{
 const g=setup(4,{config:{showHowTo:true}});g.to('howto');assert.throws(()=>g.cmd('p1','manorHowTo',true),/Host only/);g.cmd('p0','manorHowTo',true);for(let i=0;i<5;i++){assert.equal(g.view('tv').manor.guidePage,i);g.cmd('p0','manorGuide','next')}assert.equal(g.s().phase,'secrets');
 const h=setup(4,{config:{showHowTo:true}});h.to('howto');h.cmd('p0','manorHowTo',false);assert.equal(h.s().phase,'secrets');
});
test('computer guests finish hundreds of games of every size, and both sides win their share',()=>{
 for(let n=4;n<=8;n++){let caught=0;const games=60;for(let seed=0;seed<games;seed++){const g=setup(n,{seed:seed*7+n,bots:n,config:{simulation:true}});g.to('done');const s=g.s();assert.ok(s.where.includes(s.hideout)&&s.what.includes(s.treat));caught+=g.result().caught?1:0}
  assert.ok(caught/games>.15&&caught/games<.85,n+' players: '+caught+' of '+games)}
});
test('a home floor plan may only be a drawing',()=>{
 assert.ok(H.usable(H.house));const copy=()=>structuredClone(H.house);
 for(const bad of ['<script>x</script>','<rect onload="x"/>','<image href="http://x"/>','<foreignObject/>']){const h=copy();h.floors[0].rooms.kitchen.s=bad;assert.equal(H.usable(h),false,bad)}
 const own=copy();own.front='<rect width="9" height="9"/>';assert.ok(H.usable(own));assert.ok(H.front(own.front).includes(own.front));own.front='<script>x</script>';assert.equal(H.usable(own),false);
 const missing=copy();delete missing.floors[1].rooms.nursery;assert.equal(H.usable(missing),false);assert.equal(H.usable(null),false);
});
