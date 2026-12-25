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
  // Votes in the chair have no clock, so the host moves them on.
  to(phase){for(let i=0;i<9000&&engine.testState().phase!==phase;i++){const s=engine.testState();if(!s.deadline&&['chair','question','target'].includes(s.phase)&&!s.players.every(p=>p.bot))cmd('p0','manorNext');else wait(500)}assert.equal(engine.testState().phase,phase)}}};
const vote=(g,ids,key,option)=>ids.forEach(id=>{if(!['who','chair'].includes(key)||option!==id)g.cmd(id,'manorVote',{key,option})});
const solveAll=(g,ids=g.ids)=>ids.forEach(id=>g.cmd(id,'manorSolve',S.solution(g.view(id).manor.puzzle.data)));
// Vote for a kind of clue, then a room that gives it. 'here' is the hiding place, whatever kind it was dealt.
const toRoom=(g,kind)=>{g.to('clue');const s=g.s(),id=kind==='here'?s.hideout:S.ROOMS.map(r=>r.id).find(r=>r!==s.hideout&&s.contents[r]===kind&&s.rooms[r].status==='open');vote(g,g.ids,'clue',s.contents[id]);g.to('room');vote(g,g.ids,'room',id);g.to('puzzle');return id};
// Put one person in the chair and ask one line of questioning.
const sit=(g,who,line,target)=>{g.to('chair');vote(g,g.ids,'chair',who);g.to('question');const rest=g.ids.filter(x=>x!==who);vote(g,rest,'question',line);for(let i=0;i<30&&g.s().phase==='question';i++)g.wait(500);
 if(g.s().phase==='target')vote(g,rest,'target',target??g.s().ballot.cats[0].options[0]);g.to('answered');return g.s().reply};

test('content: twelve rooms on two floors, ten treats, seven items and a line for every one of them',()=>{
 assert.equal(S.ROOMS.length,12);assert.equal(S.ROOMS.filter(r=>r.floor===0).length,6);assert.equal(S.TREATS.length,10);assert.equal(S.TREATS.filter(t=>t.type==='sweet').length,5,'as many sweet as savoury');assert.equal(S.ITEMS.length,7);
 const ids=new Set(D.lines.map(l=>l.id));assert.equal(ids.size,D.lines.length);
 for(const id of [...S.ROOMS.map(r=>'go-'+r.id),...S.TREATS.map(t=>'treat-'+t.id),...S.ITEMS.map(i=>'item-'+i.id),...S.guide.map((_,i)=>'guide-'+(i+1))])assert.ok(ids.has(id),id);
 for(const l of D.lines.filter(l=>/^welcome/.test(l.id))){assert.ok(l.text.includes(D.presenter.replace('É','E')));assert.ok(l.text.includes(D.title))}
 for(const r of S.ROOMS)for(const type of S.PUZZLES){if(!S.fitsRoom(r.id,type)){assert.equal(type,'pour');continue}const d=S.dress(r.id,type);assert.ok(d.title,r.id+' '+type);if(type==='sums')assert.equal(new Set(d.icons).size,3);if(type==='cut')assert.ok(S.CUTS[d.thing]&&!S.TREATS.some(t=>t.id===d.thing));if(type==='slide')assert.ok(d.look&&d.key)}
 assert.deepEqual(S.ROOMS.filter(r=>S.fitsRoom(r.id,'pour')).map(r=>r.id).sort(),['bathroom','kitchen','utility']);
});
test('every line the engine can ask for exists',()=>{
 const ids=new Set(D.lines.map(l=>l.id));
 for(const id of ['welcome','crime','howto-offer','secrets','tie','lucky','clue-first','clue','clue-last','room-first','room','room-last','puzzle','trick','last-one','dusted','locked-one','locked-many','crumbs','wrappers','type-sweet','type-savoury','floor-0','floor-1','found-here','chair','question','question-again','answer-match','answer-clear','answer-shifty','answer-truth','answer-plain','hunt','hunt-close','hunt-one','hunt-more','midnight','accuse','accuse-last','right-0','right-1','right-2','caught','escaped','replay','closing-caught','closing-escaped','closing-early',...S.LINES.flatMap(l=>['for-'+l.id,'target-'+l.id,...[1,2,3].map(n=>'ask-'+l.id+'-'+n)])])assert.ok(ids.has(id),id);
 // The lines heard every single hour have the most variety.
 for(const id of ['clue','room','puzzle','chair','question','dusted','answer-match','answer-plain'])assert.ok(D.lines.filter(l=>l.id===id||l.id.startsWith(id+'-v')).length>=6,id);
});
test('all thirteen puzzles can be solved at every level, never start solved, and reject wrong or malformed answers',()=>{
 const rng=S.mulberry(3);
 for(const type of S.PUZZLES)for(const level of S.LEVELS)for(let i=0;i<(type==='slide'?25:['shelf','join'].includes(type)?40:type==='arrows'?72:150);i++){
  const p=S.makePuzzle(type,level,rng,S.ROOMS[i%12].id);assert.ok(S.solved(p,S.solution(p)),type+level);
  for(const bad of [null,undefined,{},[],'1',[99,99,99],[[0,0]]])assert.equal(S.solved(p,bad),false);
  if(type==='slide'){const start=S.slideStart(p),[low,high]={child:[2,2],easy:[4,5],normal:[6,7],hard:[9,11]}[level];assert.equal(S.slideOut(p,start),false);assert.ok(p.sol.length>=low&&p.sol.length<=high,level+' takes '+p.sol.length);
   assert.equal(S.solved(p,p.sol.slice(0,-1)),false);assert.equal(S.solved(p,[[0,p.n]]),false,'nothing can jump over a piece');assert.equal(S.solved(p,[[99,1]]),false)}
  if(type==='cut')for(const [turn,x] of S.solution(p)){assert.ok(x>50&&x<950);assert.equal(S.cutRight(p,turn,0),false);assert.equal(S.cutRight(p,turn,1000),false);assert.equal(S.cutGrams(p,turn,1000),p.turns[turn].whole);assert.ok(S.cutGrams(p,turn,300)<S.cutGrams(p,turn,600))}
  if(type==='join'){assert.equal(p.sol.flat().length,p.n*p.n);assert.ok(S.solved(p,p.sol.map(l=>l.slice().reverse())),'either way round');assert.equal(S.solved(p,p.sol.slice(1)),false);assert.equal(S.solved(p,p.sol.map((l,k)=>k?l:[l[0],l.at(-1)])),false,'a line cannot jump');assert.equal(S.solved(p,p.sol.map((l,k)=>k===1?p.sol[0]:l)),false,'no square twice');
   for(const e of p.ends)assert.ok(!S.joinNext(p.n,e[0]).includes(e[1]),'dots of a colour never start side by side')}
  if(type==='pour'){assert.equal(S.solved(p,p.sol.slice(0,-1)),false);assert.equal(S.solved(p,[[0,0]]),false);assert.equal(S.solved(p,[[p.bottles.length-1,0]]),false,'nothing to pour from an empty bottle');assert.ok(p.bottles.every(b=>!S.pourFull(b,p.cap)));assert.equal(p.bottles.filter(b=>!b.length).length,2)}
  if(type==='clock'){assert.equal(new Set(p.times).size,3);assert.ok(S.solved(p,p.times.map(t=>t+p.near)));assert.equal(S.solved(p,[p.times[0],p.times[1],p.times[2]+p.near+1]),false)}
  if(type==='dot'){const [low,high]={child:[3,5],easy:[10,15],normal:[24,32],hard:[34,44]}[level];assert.notEqual(p.dot,p.goal);assert.ok(![p.dot,p.gap,p.goal].some(c=>p.stuck.includes(c)));assert.ok(p.sol.length>=low&&p.sol.length<=high,level+' takes '+p.sol.length);assert.equal(S.solved(p,p.sol.slice(0,-1)),false);assert.equal(S.solved(p,[p.gap]),false,'only a piece beside the gap can move');
   const q=S.dotMoveGoal(p,rng);assert.notEqual(q.goal,p.goal);assert.ok(S.solved(q,q.sol));assert.equal(S.solved(q,p.sol),false)}
  if(type==='cut')assert.equal(p.need,1);
  if(type==='mix'){assert.equal(S.solved(p,p.target.map(()=>0)),false);assert.ok(p.paints.every((_,k)=>!S.solved(p,p.paints.map((_,j)=>j===k?1:0))),'never just one paint');assert.equal(S.solved(p,p.target.map(c=>c*9)),false,'no more than the bowl holds')}
  if(type==='arrows'){const cells=p.arrows.flatMap(a=>a.cells),held=p.arrows.findIndex((_,k)=>!S.arrowFree(p,[],k));assert.equal(new Set(cells).size,cells.length);assert.ok(p.arrows.length>=4&&held>=0);assert.equal(S.solved(p,[held,...p.sol.filter(k=>k!==held)]),false,'a blocked arrow cannot go first');assert.equal(S.solved(p,p.sol.slice(1)),false);assert.equal(S.solved(p,p.sol.map(()=>p.sol[0])),false)}
  if(type==='words'){assert.equal(p.letters.length,p.n*p.n);assert.equal(new Set(p.words).size,p.words.length);assert.ok(S.solved(p,p.sol.map(l=>l.slice().reverse())),'either way round');assert.equal(S.solved(p,p.sol.slice(1)),false);assert.equal(S.solved(p,p.sol.map(()=>p.sol[0])),false)}
  if(type==='shelf'){assert.equal(S.solved(p,p.sol.slice(0,-1)),false);assert.equal(S.solved(p,[[0,0,0]]),false);const all=p.shelves.flat().filter(v=>v>=0);assert.ok(all.length===p.kinds*3&&p.kinds<=10&&p.shelves.length===p.kinds+1);assert.ok(!p.shelves.some(S.shelfSame));assert.equal(S.shelfMove([[1,1,1],[-1,-1,-1]],0,0,1),null,'a finished shelf stays shut')}
  if(type==='pairs')assert.equal(p.sets[0].socks.length,{child:6,easy:16,normal:25,hard:30}[level]);
  if(type==='pairs')for(const set of p.sets)assert.equal(set.socks.length-new Set(set.socks.map(String)).size,1,'exactly one matching pair');
 }
});
test('the picture always hides nine treats, leaves out the stolen one, and a tap finds only what is under it',()=>{
 for(let seed=0;seed<60;seed++){const missing=S.TREATS[seed%10].id,o=S.scene(seed,missing),treats=o.filter(x=>x.kind==='treat');
  assert.equal(treats.length,9);assert.ok(!treats.some(t=>t.id===missing));assert.ok(!o.some(x=>x.kind==='junk'&&S.TREATS.some(t=>t.icon===x.e)),'no look-alike treats in the clutter');
  for(const t of treats)assert.ok(S.hit(o,t.x,t.y));assert.equal(S.hit(o,2,2),null)}
});
test('deal: everyone wears a different four of seven, the rooms hold four clues of each kind, and first questions split the group',()=>{
 for(let seed=0;seed<40;seed++){const g=setup(8,{seed}),s=g.s();assert.equal(new Set(s.players.map(p=>p.outfit.join())).size,8);assert.ok(s.players.every(p=>p.outfit.length===4));
  const kinds=Object.values(s.contents);for(const l of S.LINES)assert.equal(kinds.filter(k=>k===l.id).length,4);
  const thief=s.players.find(p=>p.id===s.thief),others=s.players.filter(p=>p!==thief),type=id=>S.TREATS.find(t=>t.id===id).type,floor=id=>S.ROOMS.find(r=>r.id===id).floor;
  assert.equal(thief.fav,s.treat);assert.equal(thief.room,s.hideout);assert.ok(others.every(p=>p.room!==s.hideout));assert.equal(new Set(s.players.map(p=>p.room)).size,8);
  for(const n of [others.filter(p=>type(p.fav)===type(s.treat)).length,others.filter(p=>floor(p.room)===floor(s.hideout)).length])assert.ok(n===3||n===4,'about half share it')}
});
test('secrets: nobody else’s phone, nor the TV, is told the thief, the treat, the room or an outfit before the reveal',()=>{
 const g=setup(5,{seed:4}),s=g.s();
 for(let guard=0;guard<9000&&s.phase!=='reveal';guard++){if(!s.deadline)g.cmd('p0','manorNext');
  for(const id of ['tv',...g.ids.filter(id=>id!==s.thief)]){const v=g.view(id),m=v.manor;assert.equal(m.solution,null);assert.ok(m.players.every(p=>!['outfit','thief','fav','room'].some(k=>k in p)));if(id==='tv')assert.equal(m.secret,null);else{assert.equal(m.secret.thief,false);assert.deepEqual(Object.keys(m.secret).sort(),['fav','outfit','room','thief']);assert.notEqual(m.secret.room,s.hideout);assert.equal(v.cues.length,0)}
   if(m.ballot&&!['clue','room','chair'].includes(m.ballot.kind))assert.equal(m.ballot.open,null)}
  g.wait(500);
 }
 assert.equal(s.phase,'reveal');const mine=g.view(s.thief).manor.secret;assert.equal(mine.thief,true);assert.equal(mine.room,s.hideout);
 assert.equal(g.view('tv').manor.solution.who,s.thief);
});
test('anyone can be the thief',()=>{
 const seen=new Set();for(let seed=0;seed<80;seed++)seen.add(setup(4,{seed}).s().thief);assert.equal(seen.size,4);
});
test('everybody right: the room is dusted and shows something the thief really wore',()=>{
 const g=setup(4),id=toRoom(g,'clothes');solveAll(g);g.to('outcome');const s=g.s();
 assert.equal(s.rooms[id].status,'dusted');assert.equal(s.outcome.finding.kind,'clothes');assert.ok(s.players.find(p=>p.id===s.thief).outfit.includes(s.outcome.finding.item));assert.ok(!s.where.includes(id));
});
test('treat and room clues halve the list, then cut deeper, and never lose the truth; finding the hiding place settles where',()=>{
 for(let seed=0;seed<12;seed++)for(const [kind,list,real] of [['treat','what','treat'],['room','where','hideout']]){const g=setup(4,{seed});let last=99;
  for(let k=0;k<3;k++){const s=g.s();if(s.phase!=='clue')g.to('clue');if(!g.s().ballot.cats[0].options.includes(kind))break;
   toRoom(g,kind);solveAll(g);g.to('outcome');assert.ok(s[list].includes(s[real]));assert.ok(s[list].length<last);last=s[list].length;if(k===0)assert.ok(last<=6)}}
 const g=setup(4);toRoom(g,'here');solveAll(g);g.to('outcome');assert.deepEqual(g.s().where,[g.s().hideout]);assert.equal(g.s().outcome.finding.kind,'here');
 // Once the hiding place is known, room clues are no longer offered.
 g.to('clue');assert.ok(!g.s().ballot.cats[0].options.includes('room'));assert.equal(g.view('tv').manor.clues.room.settled,true);
});
test('one person wrong: the TV names them and the room is locked for good, but the thief is not given away',()=>{
 const g=setup(5),id=toRoom(g,'clothes'),s=g.s();g.cmd(s.thief,'manorFumble');
 const p=g.view(s.thief).manor.puzzle;assert.equal(p.fumbled,true);g.cmd(s.thief,'manorSolve',S.solution(p.data));assert.equal(s.solved[s.thief],undefined,'a fumble sticks');
 assert.throws(()=>g.cmd(g.ids.find(x=>x!==s.thief),'manorFumble'),/Keep trying/);
 solveAll(g,g.ids.filter(x=>x!==s.thief));assert.equal(s.phase,'puzzle','the group still has to wait and wonder');assert.ok(s.deadline-1e6>0);
 g.to('outcome');assert.deepEqual(g.view('tv').manor.outcome,{room:id,missed:[s.thief],hinted:[],finding:null});assert.equal(s.rooms[id].status,'locked');assert.ok(!JSON.stringify(g.view('tv').manor.puzzle).includes('fumbled'));
 g.to('clue');vote(g,g.ids,'clue','clothes');g.to('room');assert.ok(!s.ballot.cats[0].options.includes(id));assert.ok(s.where.includes(id),'a locked room can still be the hiding place');
});
test('everybody can see who passed and who failed, search by search',()=>{
 const online={p3:true},g=setup(4,{online:id=>online[id]??true}),s=g.s(),tries=()=>Object.fromEntries(g.view('tv').manor.players.map(p=>[p.id,p.tries]));
 toRoom(g,'clothes');g.wait(4000);solveAll(g,['p0','p1','p3']);assert.deepEqual(tries().p0,[],'nothing is given away early');g.to('outcome');
 assert.equal(tries().p2.at(-1),false);assert.ok(tries().p0.at(-1)>=4000);assert.deepEqual(g.view('p1').manor.players.find(p=>p.id==='p2').tries,[false],'phones see it too');
 g.to('clue');toRoom(g,'room');online.p3=false;solveAll(g,['p0','p1','p2']);g.to('outcome');assert.equal(tries().p3.at(-1),null,'a phone that dropped off is not a failure');assert.equal(tries().p2.length,2);assert.equal(s.stats.p2.misses,1);
});
test('a wrong puzzle answer can be tried again, and a dropped phone never locks a room',()=>{
 let g=setup(4);toRoom(g,'clothes');assert.throws(()=>g.cmd('p1','manorSolve',[9]),/Try again/);solveAll(g);assert.equal(Object.keys(g.s().solved).length,4);
 const off=new Set();g=setup(4,{online:id=>!off.has(id)});toRoom(g,'clothes');off.add('p3');solveAll(g,['p0','p1','p2']);g.to('outcome');assert.deepEqual(g.s().outcome.missed,[]);
});
test('votes: ties get one second vote, nobody can vote for themselves, and late taps are ignored',()=>{
 const g=setup(4);g.to('clue');vote(g,g.ids,'clue','treat');g.to('room');const [a,b]=g.s().ballot.cats[0].options;vote(g,['p0','p1'],'room',a);vote(g,['p2','p3'],'room',b);g.wait(4000);
 assert.equal(g.s().phase,'room');assert.equal(g.s().ballot.tie,true);assert.deepEqual(g.s().ballot.cats[0].options.slice().sort(),[a,b].sort());
 const old=g.view('p1');vote(g,g.ids,'room',b);g.to('roomResult');assert.equal(g.s().room,b);
 g.engine.command({id:'p1',role:'player'},{type:'manorVote',value:{key:'room',option:a},matchId:old.id,phase:old.phase,serial:old.serial});assert.equal(g.s().room,b);
 g.to('puzzle');solveAll(g);g.to('chair');assert.throws(()=>g.cmd('p1','manorVote',{key:'chair',option:'p1'}),/options shown/);assert.throws(()=>g.cmd('p1','manorVote',{key:'chair',option:'nobody'}),/options shown/);
});
test('undecided twice: a room is drawn from the tied ones, and the chair leans towards somebody who has not sat',()=>{
 const g=setup(4);g.to('clue');vote(g,g.ids,'clue','clothes');g.to('room');const [a,b]=g.s().ballot.cats[0].options;
 for(const tie of [false,true]){assert.equal(g.s().phase,'room');assert.equal(g.s().ballot.tie,tie);vote(g,['p0','p1'],'room',a);vote(g,['p2','p3'],'room',b);g.wait(3500)}
 assert.equal(g.s().phase,'roomResult');assert.equal(g.s().lucky,true);assert.ok([a,b].includes(g.s().room));
 const h=setup(4);h.to('clue');h.cmd('p0','manorNext');assert.equal(h.s().phase,'room','no votes at all still moves on');
 let fresh=0,again=0;for(let seed=0;seed<40;seed++){const g=setup(4,{seed});sit(g,'p1','treat');sit(g,'p2','treat');g.to('chair');g.cmd('p0','manorNext');assert.equal(g.s().lucky,true);g.s().chair==='p1'?again++:fresh++}
 assert.ok(fresh>again*3,fresh+' fresh, '+again+' again');
});
test('the chair and its questions have no time limit: they end when everybody still here has locked in',()=>{
 const off=new Set(),g=setup(4,{online:id=>!off.has(id)});g.to('chair');assert.equal(g.s().deadline,0);g.wait(600000,5000);assert.equal(g.s().phase,'chair');
 vote(g,['p0','p1'],'chair','p2');g.cmd('p2','manorVote',{key:'chair',option:'p0'});g.wait(30000);assert.equal(g.s().phase,'chair','one person is still thinking');
 off.add('p3');g.wait(5000);assert.equal(g.s().phase,'question','a phone that drops off cannot hold everybody up');assert.equal(g.s().deadline,0);
 g.cmd('p0','manorNext');assert.notEqual(g.s().phase,'question','the host can always move it on');
});
test('three stages: a line of questioning only goes up when the same person is asked it again, and every hard answer is true',()=>{
 const g=setup(5,{seed:3}),s=g.s(),P=id=>s.players.find(p=>p.id===id),type=id=>S.TREATS.find(t=>t.id===id).type;
 let a=sit(g,'p1','treat');assert.deepEqual([a.stage,a.answer],[1,type(P('p1').fav)]);
 a=sit(g,'p2','treat');assert.equal(a.stage,1,'a newcomer starts at stage one');
 g.to('chair');assert.ok(!s.ballot.cats[0].options.includes('p2'),'nobody sits twice running');
 a=sit(g,'p1','treat');assert.equal(a.stage,2);assert.ok(a.answer>=0&&a.answer<4);assert.ok(s.what.includes(a.target));
 a=sit(g,'p2','room');assert.deepEqual([a.stage,a.answer],[1,S.ROOMS.find(r=>r.id===P('p2').room).floor],'another subject starts again');
});
test('stage three is a true yes or no about something the group names, and a no can be followed by another guess',()=>{
 const g=setup(5,{seed:3}),s=g.s(),P=id=>s.players.find(p=>p.id===id),type=id=>S.TREATS.find(t=>t.id===id).type;let a;s.known.p1.asked.treat=2;
 const k1=s.known.p1,fav=P('p1').fav;Object.assign(s,{what:S.TREATS.map(t=>t.id)});k1.ate={};const wrong=S.TREATS.find(t=>t.type===type(fav)&&t.id!==fav).id;
 a=sit(g,'p1','treat',wrong);assert.deepEqual([a.stage,a.target,a.answer],[3,wrong,false]);assert.equal(k1.fav,null,'a no never gives the favourite away');sit(g,'p3','room');
 g.to('chair');vote(g,g.ids,'chair','p1');g.to('question');vote(g,['p0','p2','p3','p4'],'question','treat');g.wait(3500);assert.equal(s.phase,'target');assert.ok(!s.ballot.cats[0].options.includes(wrong),'the same treat is not offered twice');
 vote(g,['p0','p2','p3','p4'],'target',fav);g.to('answered');assert.deepEqual([s.reply.stage,s.reply.answer],[3,true]);assert.equal(k1.fav,fav);
 assert.equal(sit(g,'p3','room').stage,2);g.to('chair');vote(g,g.ids,'chair','p1');g.to('question');assert.ok(!s.ballot.cats[0].options.includes('treat'),'nothing left to ask about the treat');
 assert.throws(()=>g.cmd('p1','manorVote',{key:'question',option:'room'}),/not open/,'the person in the chair has no say');
 const h=setup(5,{seed:8}),k=h.s(),Q=id=>k.players.find(p=>p.id===id);
 let c=sit(h,'p1','clothes',2);assert.deepEqual(c.target,[2]);assert.equal(k.known.p1.items[2],Q('p1').outfit.includes(2));sit(h,'p2','room');
 c=sit(h,'p1','clothes');assert.equal(c.target.length,2);for(const i of c.target)assert.equal(k.known.p1.items[i],Q('p1').outfit.includes(i));sit(h,'p2','room');
 c=sit(h,'p1','clothes');assert.equal(c.target.length,3);assert.deepEqual(c.answer,c.target.filter(i=>Q('p1').outfit.includes(i)));assert.equal(Object.keys(k.known.p1.items).length,6);
});
test('tricks: only the thief can play one, every phone gets it, it wears off, and the next is two searches away',()=>{
 const g=setup(4),s=g.s();toRoom(g,'clothes');const guest=g.ids.find(id=>id!==s.thief),kinds=g.view(s.thief).manor.tricks.kinds;
 assert.ok(kinds.length>=4);for(const id of ['tv',...g.ids.filter(id=>id!==s.thief)])assert.ok(!('tricks' in g.view(id).manor),'nobody else hears about tricks');
 assert.throws(()=>g.cmd(guest,'manorTrick','shake'),/Keep trying/);assert.throws(()=>g.cmd(s.thief,'manorTrick','dark'),/tricks shown/);
 g.cmd(s.thief,'manorTrick','shake');for(const id of ['tv',...g.ids])assert.equal(g.view(id).manor.trick.kind,'shake');assert.ok(!JSON.stringify(g.view('tv').manor.trick).includes(s.thief));
 assert.throws(()=>g.cmd(s.thief,'manorTrick','flip'),/not ready/);g.cmd('p0','manorPause',true);g.wait(30000);g.cmd('p0','manorPause',false);assert.ok(s.trick,'a pause does not use it up');
 g.wait(T.trick+500);assert.equal(s.trick,null);assert.equal(s.phase,'puzzle');solveAll(g);g.to('outcome');assert.deepEqual(s.outcome.missed,[]);
 for(const ready of [false,true]){g.to('clue');g.to('puzzle');assert.equal(g.view(s.thief).manor.tricks.ready,ready)}
 g.to('hunt');assert.equal(g.view(s.thief).manor.tricks.ready,true,'the picture hunt has one of its own');g.cmd(s.thief,'manorTrick','dark');assert.equal(g.view(guest).manor.trick.kind,'dark');g.wait(T.trick+500);assert.equal(g.view(s.thief).manor.tricks.ready,false);
 for(const type of [...S.PUZZLES,'hunt'])for(const k of S.tricksFor(type))assert.ok(S.TRICKS[k].log);
});
test('no puzzle repeats in a game, a room avoids the one it had last time, and pouring stays in its three rooms',()=>{
 let poured=0;for(let seed=0;seed<14;seed++){const g=setup(4,{seed}),last={};for(let game=0;game<3;game++){const s=g.s(),seen=[];let left=[...s.kinds];assert.deepEqual([...left].sort(),[...S.PUZZLES].sort());
   while(s.phase!=='midnight'){const want=['puzzle','midnight'].find(x=>x===s.phase);if(want==='puzzle'){assert.notEqual(s.kind,last[s.room],'a room gets something new');assert.ok(left.includes(s.kind)&&S.fitsRoom(s.room,s.kind));left=[...s.kinds];if(s.kind==='pour')poured++;last[s.room]=s.kind;seen.push(s.kind);solveAll(g);for(let i=0;i<20&&s.phase==='puzzle';i++)g.wait(500)}else if(!s.deadline)g.cmd('p0','manorNext');else g.wait(500)}
   assert.equal(new Set(seen).size,seen.length,'nothing twice');g.engine.stop();g.engine.start(g.players,{showHowTo:false})}}
 assert.ok(poured>=8&&poured<=36,'pouring turns up often enough: '+poured+' of 42 games');
});
test('the black dot: from half time the thief can move the goal, and only for those still working',()=>{
 let g,s;for(let seed=0;;seed++){g=setup(4,{seed});g.to('clue');s=g.s();if(s.thief!=='p1')continue;s.kinds=['dot'];const id='kitchen';vote(g,g.ids,'clue',s.contents[id]);g.to('room');vote(g,g.ids,'room',id);g.to('puzzle');break}
 const tricks=()=>g.view('p1').manor.tricks,data=()=>g.view('p2').manor.puzzle.data;assert.ok(tricks().kinds.includes('reset')&&!tricks().kinds.includes('goal'));assert.deepEqual(tricks().later,['goal']);assert.throws(()=>g.cmd('p1','manorTrick','goal'),/tricks shown/);
 g.cmd('p0','manorSolve',S.solution(data()));g.wait(s.puzzleMs/2);const before=data();g.cmd('p1','manorTrick','goal');const after=data();
 assert.notEqual(after.goal,before.goal);assert.deepEqual([after.dot,after.gap],[before.dot,before.gap]);assert.ok(s.solved.p0!==undefined,'finished stays finished');
 assert.throws(()=>g.cmd('p2','manorSolve',S.solution(before)),/Try again/);solveAll(g,['p1','p2','p3']);g.to('outcome');assert.deepEqual(s.outcome.missed,[]);
});
test('every kind of puzzle has four lines of its own, and the general ones step in until those have clips',()=>{
 for(const k of S.PUZZLES)assert.equal(D.lines.filter(l=>l.id==='puzzle-'+k||l.id.startsWith('puzzle-'+k+'-v')).length,4,k);
 const own=/^puzzle-(?!v)/;for(const [ready,want] of [[null,true],[()=>false,false],[()=>true,true]]){
  let asked=0;const engine=createManorLan({now:()=>1e6,rng:S.mulberry(3),chooseVoice:ready&&((text,{fallback})=>{asked++;const bank=!own.test(fallback[0])||ready();return bank?{bank,text,duration:900}:{bank,text,duration:0}})||undefined});
  engine.start([0,1,2,3].map(i=>({id:'p'+i,name:'P'+i})),{showHowTo:false});const s=engine.testState();s.queue=[];Object.assign(s,{room:'kitchen',phase:'roomResult',deadline:1});engine.tick();assert.equal(s.phase,'puzzle');const line=s.cues[0].line;assert.equal(own.test(line),want,line);if(want)assert.ok(line.startsWith('puzzle-'+s.kind));if(ready)assert.ok(asked>0)}
});
test('no puzzle shows anything that could be mistaken for evidence, and every room has its own things',()=>{
 const clues=[...S.TREATS,...S.ITEMS],icons=clues.map(x=>x.icon),names=clues.flatMap(x=>x.name.toUpperCase().split(' '));
 for(const r of S.ROOMS){const d=S.dress(r.id,'shelf');assert.equal(new Set(d.goods).size,10,r.id);assert.ok(!d.goods.some(g=>icons.includes(g)),r.id);
  for(const level of S.LEVELS)for(let i=0;i<30;i++)for(const w of S.makePuzzle('words',level,S.mulberry(i),r.id).words)assert.ok(!names.includes(w),w)}
 const near=S.colourGap;assert.ok(near([0,0,0],[255,255,255])>99);const [red,green,blue]=S.mixColour(['yellow','blue'],[1,1]);assert.ok(green>red&&green>blue,'yellow and blue make green');
});
test('each puzzle has its own time limit, and a mixed table gets the longer one',()=>{
 assert.deepEqual(Object.keys(S.SECONDS).sort(),[...S.PUZZLES].sort());for(const k of S.PUZZLES){assert.ok(S.SECONDS[k]>=30&&S.SECONDS[k]<=90);assert.equal(S.timeFor(k,['normal','easy']),S.SECONDS[k]*1000);assert.equal(S.timeFor(k,['normal','child']),S.SECONDS[k]*1000+15000)}
 const g=setup(4),s=g.s();g.to('puzzle');assert.equal(s.deadline-s.phaseAt,S.timeFor(s.kind,['normal']));
});
test('two hints each for the whole game, named once the puzzle is over, and never a fastest time',()=>{
 const g=setup(4),s=g.s(),hints=id=>g.view(id).manor.puzzle.hints;g.to('puzzle');assert.equal(hints('p1'),2);
 g.cmd('p1','manorHint');assert.equal(hints('p1'),1);assert.equal(hints('p2'),2);assert.ok(!JSON.stringify(g.view('p2')).includes('hinted')&&!JSON.stringify(g.view('tv')).includes('hinted'),'nobody is told yet');
 g.wait(1000);solveAll(g);assert.equal(s.stats.p1.fastestMs,null);assert.equal(s.stats.p1.puzzles,1);assert.ok(s.stats.p2.fastestMs>=1000);
 g.to('outcome');assert.deepEqual(g.view('tv').manor.outcome.hinted,['p1']);
 g.to('puzzle');assert.equal(hints('p1'),1,'no fresh hints');g.cmd('p1','manorHint');assert.throws(()=>g.cmd('p1','manorHint'),/both of your hints/);solveAll(g);g.cmd('p2','manorHint');assert.equal(s.hints.p2,2,'finished players keep theirs');
 g.to('outcome');assert.deepEqual(s.outcome.hinted,['p1']);g.to('puzzle');solveAll(g);g.to('outcome');assert.deepEqual(s.outcome.hinted,[]);
});
test('awkward answers: the thief never denies the real treat or room outright, others often look guilty, and nobody true is ever cleared',()=>{
 const heat=[0,0,0,0],mild=[0,0,0,0];
 for(let seed=0;seed<90;seed++){const g=setup(4,{seed}),s=g.s(),guilty=s.thief,other=g.ids.find(id=>id!==guilty&&s.players.find(p=>p.id===id).fav!==s.treat&&S.TREATS.find(t=>t.id===s.players.find(p=>p.id===id).fav).type===S.TREATS.find(t=>t.id===s.treat).type);
  if(!other)continue;const third=g.ids.find(id=>id!==guilty&&id!==other);sit(g,guilty,'treat');sit(g,other,'treat');
  g.to('chair');if(!s.what.includes(s.treat))assert.fail();heat[sit(g,guilty,'treat',s.treat).answer]++;mild[sit(g,other,'treat',s.treat).answer]++;
  g.to('chair');assert.equal(g.view('tv').manor.players.find(p=>p.id===guilty).clear,false)}
 assert.equal(heat[3],0);assert.ok(heat[0]>heat[2]&&heat[0]+heat[1]>2*heat[2]&&heat[2]>0,heat.join());assert.ok(mild[0]+mild[1]>12&&mild[3]>mild[0],mild.join());
});
test('when only one subject is left to ask somebody about, the question is asked without an empty vote',()=>{
 const g=setup(4,{seed:2}),s=g.s(),x=s.players.find(p=>p.id!==s.thief),k=s.known[x.id];g.to('chair');k.fav=x.fav;k.asked.treat=3;S.ITEMS.forEach((_,i)=>{k.items[i]=true});k.asked.clothes=3;
 vote(g,g.ids.filter(id=>id!==x.id),'chair',x.id);g.cmd(x.id,'manorVote',{key:'chair',option:g.ids.find(id=>id!==x.id)});for(let i=0;i<40&&s.phase==='chair';i++)g.wait(500);
 assert.equal(s.phase,'answer');assert.equal(s.question.line,'room');assert.equal(s.ballot,null);
});
test('the picture hunt happens once, halfway, and whatever is not found stays a suspect',()=>{
 for(const n of [4,7]){const g=setup(n);g.to('hunt');const s=g.s();assert.equal(s.total,7);assert.equal(s.hour,3);
  const spots=g.view('p0').manor.hunt.picture.filter(o=>o.kind==='treat');g.cmd('p1','manorTap',{x:spots[0].x,y:spots[0].y});g.cmd('p1','manorTap',{x:spots[1].x,y:spots[1].y});assert.equal(s.hunt.found.length,1,'taps are paced');
  assert.throws(()=>g.cmd('p2','manorTap',{x:'a'}),/Tap the picture/);for(const o of spots.slice(1)){g.cmd('p2','manorTap',{x:o.x,y:o.y});g.wait(500)}
  assert.deepEqual(s.what,[s.treat]);g.to('huntResult');g.to('clue');assert.ok(!s.ballot.cats[0].options.includes('treat'),'nothing more to learn about the treat');g.to('midnight')}
});
const midnight=(g,pick)=>{g.to('accuse');const s=g.s(),want=pick(s);for(const id of g.ids)for(const c of s.ballot?.cats.slice()||[]){let o=want[c.key];if(c.key==='who'&&o===id)o=c.options.find(x=>x!==id);g.cmd(id,'manorVote',{key:c.key,option:o})}g.wait(3500)};
test('midnight: right first time ends it; a wrong first guess says only how many are right and gives one last guess',()=>{
 let g=setup(5);midnight(g,s=>({who:s.thief,what:s.treat,where:s.hideout}));assert.equal(g.s().phase,'reveal');g.to('done');let r=g.result();
 assert.equal(r.caught,true);assert.ok(!r.winnerIds.includes(g.s().thief));assert.equal(r.winnerIds.length,4);
 for(const p of r.players)assert.equal(p.stats.rightGuesses,p.id===r.thiefId?0:3,'the thief gets nothing for knowing the answer');assert.ok(!r.awards.find(a=>a.title==='Super Sleuth').recipientIds.includes(r.thiefId));
 g=setup(5);const wrong=s=>({who:s.players.find(p=>p.id!==s.thief).id,what:s.what[0],where:s.where[0]});midnight(g,wrong);assert.equal(g.s().phase,'verdict');
 const v=g.view('p1').manor;assert.equal(v.verdicts.length,1);assert.deepEqual(Object.keys(v.verdicts[0]).sort(),['right','what','where','who']);assert.equal(v.solution,null);
 g.to('accuse');assert.equal(g.view('p1').manor.verdicts.length,1,'the first guess stays on screen for the last one');midnight(g,wrong);assert.equal(g.s().phase,'reveal');g.to('done');r=g.result();assert.equal(r.caught,false);assert.deepEqual(r.winnerIds,[g.s().thief]);assert.equal(CASH.thief,20000);{const st=r.players.find(p=>p.id===r.thiefId).stats;assert.equal(st.gameCashPence,st.puzzles*CASH.puzzle+st.treatsFound*CASH.treat+CASH.thief,'getting away with it pays, and guessing does not')}assert.equal(r.thiefName,g.s().players.find(p=>p.id===g.s().thief).name);
});
test('cash: everyone gets at least £300, the winning side is £50 clear, bots get no bonus and an early finish pays nothing (saved for profiles, no win)',()=>{
 for(let seed=0;seed<30;seed++){const g=setup(4+seed%5,{seed,bots:seed%3});g.to('done');const r=g.result(),humans=r.players.filter(p=>!p.bot),win=humans.filter(p=>r.winnerIds.includes(p.id)),lose=humans.filter(p=>!r.winnerIds.includes(p.id)),base=p=>p.stats.winningsPence-p.stats.awardBonusPence;
  for(const p of humans)assert.ok(base(p)>=30000);if(win.length&&lose.length)assert.ok(Math.min(...win.map(base))>=Math.max(...lose.map(base))+5000);for(const p of r.players.filter(p=>p.bot))assert.equal(p.stats.gameBonusPence,0);
  assert.equal(r.gloryEligible,!r.players.some(p=>p.bot),'only all-human matches count');assert.ok(r.awards.every(a=>a.recipientIds.every(id=>humans.some(p=>p.id===id))))}
 const g=setup(4);g.to('chair');g.cmd('p0','finishEarly');assert.equal(g.s().phase,'done');assert.deepEqual(g.result().winnerIds,[]);assert.equal(g.result().gloryEligible,true,'saved for profiles');assert.equal(g.result().endedEarly,true,'but credits no win');assert.ok(g.result().players.every(p=>p.stats.winningsPence===0));
});
test('pause freezes every clock, host-only controls stay host-only, and bad starts are refused',()=>{
 const g=setup(4,{bots:1});g.to('clue');const left=g.s().deadline-g.view('tv').deadline;assert.equal(left,0);g.cmd('p0','manorPause',true);const phase=g.s().phase,rem=g.s().remaining;g.wait(300000);assert.equal(g.s().phase,phase);assert.throws(()=>vote(g,['p1'],'clue',g.s().ballot.cats[0].options[0]),/paused/);
 g.cmd('p0','manorPause',false);assert.equal(g.s().remaining,rem);assert.equal(g.s().phase,phase);assert.throws(()=>g.cmd('p1','manorNext'),/Host only/);assert.throws(()=>g.cmd('p1','manorPause',true),/Host only/);
 const make=n=>Array.from({length:n},(_,i)=>({id:'x'+i,name:'x',bot:false})),e=createManorLan();for(const bad of [make(3),make(9),make(4).map(p=>({...p,bot:true})),make(4).map(p=>({...p,id:'same'}))])assert.throws(()=>e.start(bad),/needs/);
});
test('How to Play is offered, can be skipped, and runs through all five pages',()=>{
 const g=setup(4,{config:{showHowTo:true}});g.to('howto');assert.throws(()=>g.cmd('p1','manorHowTo',true),/Host only/);g.cmd('p0','manorHowTo',true);for(let i=0;i<5;i++){assert.equal(g.view('tv').manor.guidePage,i);g.cmd('p0','manorGuide','next')}assert.equal(g.s().phase,'secrets');
 const h=setup(4,{config:{showHowTo:true}});h.to('howto');h.cmd('p0','manorHowTo',false);assert.equal(h.s().phase,'secrets');
});
test('computer guests finish hundreds of games of every size, and both sides win their share',()=>{
 for(let n=4;n<=8;n++){let caught=0;const games=30;for(let seed=0;seed<games;seed++){const g=setup(n,{seed:seed*7+n,bots:n,config:{simulation:true}});g.to('done');const s=g.s();assert.ok(s.where.includes(s.hideout)&&s.what.includes(s.treat));assert.equal(g.view('tv').manor.players.find(p=>p.id===s.thief).clear,false,'the evidence never clears the real thief');caught+=g.result().caught?1:0}
  assert.ok(caught/games>.3&&caught/games<.9,n+' players: '+caught+' of '+games)}
});
test('a home floor plan may only be a drawing',()=>{
 assert.ok(H.usable(H.house));const copy=()=>structuredClone(H.house);
 for(const bad of ['<script>x</script>','<rect onload="x"/>','<image href="http://x"/>','<foreignObject/>']){const h=copy();h.floors[0].rooms.kitchen.s=bad;assert.equal(H.usable(h),false,bad)}
 const own=copy();own.front='<rect width="9" height="9"/>';assert.ok(H.usable(own));assert.ok(H.front(own.front).includes(own.front));own.front='<script>x</script>';assert.equal(H.usable(own),false);
 const missing=copy();delete missing.floors[1].rooms.nursery;assert.equal(H.usable(missing),false);assert.equal(H.usable(null),false);
});
test('the family house is a safe drawing with all twelve rooms, and the server offers it with the logo',async()=>{
 const plan=require('./house.json');assert.ok(H.usable(plan));assert.ok(plan.front);assert.deepEqual(plan.floors.flatMap(f=>Object.keys(f.rooms)).sort(),S.ROOMS.map(r=>r.id).sort());assert.ok(!/<text|https?:|<image/i.test(JSON.stringify(plan)),'no words, links or photos');
 const {createRoom,createServer}=require('../../server'),server=createServer(createRoom());await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{for(const [file,type] of [['house.json','application/json'],['logo.png','image/png']]){const res=await fetch('http://127.0.0.1:'+server.address().port+'/games/manor/'+file);assert.equal(res.status,200);assert.ok(res.headers.get('content-type').startsWith(type));await res.arrayBuffer()}}finally{server.closeAllConnections();server.close()}
});
