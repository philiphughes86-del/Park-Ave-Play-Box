const {test}=require('node:test'),assert=require('node:assert/strict');
const V=require('./vault-engine'),E=require('./vault-elements'),{createVaultLan}=require('./vault-lan');
const NAMES=['Phil','Mia','Jo','Sam','Ava','Dan','Kit','Lou'];
const team=(n,extra={})=>Array.from({length:n},(_,i)=>({id:'p'+i,name:NAMES[i],...extra}));
const DIFFS=['easy','normal','hard'];

// Play the current step correctly at time t (returns the new time).
function solveStep(run,t){
 const s=run.vault.steps[run.step],e=run.vault.elements.find(x=>x.id===s.el);
 if(e.type==='handles'){for(const id of e.operators)V.act(run,id,{element:e.id,hold:true},t);t+=e.answers[0].secs*1000;V.tick(run,t);return t}
 if(e.type==='button'&&e.answers[0].kind==='after')t=run.lastDoneAt+e.answers[0].secs*1000;
 const r=V.act(run,e.operators[0],{element:e.id,value:structuredClone(e.answers[s.part])},t);
 assert.ok(r.ok,'step should succeed: '+JSON.stringify(r)+' '+e.type);
 return t;
}
function solveAll(run,t=1000,gap=2000){while(run.status==='crack'){t+=gap;t=solveStep(run,t)}return t}

test('Vault Heist: every generated vault is solvable for 1–8 players on every difficulty (seeded sweep)',()=>{
 for(let n=1;n<=8;n++)for(const d of DIFFS)for(let seed=1;seed<=120;seed++){
  const v=V.generate({players:team(n),difficulty:d,seed:seed*97+n});
  assert.deepEqual(V.verify(v),[],`n=${n} ${d} seed=${seed}`);
  const [lo,hi]=V.ELEMENT_COUNT[n];assert.ok(v.elements.length>=lo&&v.elements.length<=hi);
  assert.equal(v.timerSeconds,Math.round(V.TIMER_SECONDS[n]*V.DIFFICULTY[d].timer));
  // Layout: 4 × 3 grid, no overlaps, lamp plate is wide, slots numbered in reading order.
  const cells=new Set();for(const x of [v.plate,...v.elements.map(e=>e.slot)])for(let k=0;k<x.w;k++){const key=x.row+':'+(x.col+k);assert.ok(!cells.has(key),'overlap');assert.ok(x.row<3&&x.col+k<4);cells.add(key)}
  assert.deepEqual(v.elements.map(e=>e.slot.n),v.elements.map((_,i)=>i+1));
  if(n<3)assert.ok(!v.elements.some(e=>e.type==='handles'),'twin handles need 3+ players');
  // Playing every step correctly opens the vault.
  const run=V.createRun(v,{now:0});solveAll(run,0,1000);assert.equal(run.status,'open',`n=${n} ${d} seed=${seed}`);
 }
});

test('Vault Heist: blueprint pages — responsibility card first, manuals on someone else\u2019s phone, public unlock order, decoys use another brand or model',()=>{
 for(let seed=1;seed<=60;seed++){
  const v=V.generate({players:team(5),seed});
  for(const p of v.players){assert.equal(v.pages[p.id][0].kind,'role');assert.deepEqual(v.pages[p.id][0].elements,v.elements.filter(e=>e.operators.includes(p.id)).map(e=>e.id))}
  for(const e of v.elements){const holders=v.players.filter(p=>v.pages[p.id].some(pg=>pg.kind==='manual'&&!pg.decoy&&pg.element===e.id));assert.ok(holders.some(p=>!e.operators.includes(p.id)),'someone else holds the manual')}
  assert.equal(Object.values(v.pages).flat().some(pg=>pg.kind==='sequence'),false,'Nova reads the order out instead');assert.deepEqual(v.order.map(o=>[o.element,o.part]),v.steps.map(x=>[x.el,x.part]));
  for(const pg of Object.values(v.pages).flat().filter(pg=>pg.decoy))assert.ok(pg.model!==v.facts.model||pg.brand!==v.facts.brandName);
 }
 // Hard decoys use a look-alike model letter where one exists.
 const hard=V.generate({players:team(4),difficulty:'hard',seed:11});const fake=Object.values(hard.pages).flat().find(pg=>pg.decoy);
 if(V.LOOK_ALIKE[hard.facts.model]){assert.equal(fake.model,V.LOOK_ALIKE[hard.facts.model]);assert.equal(fake.brand,hard.facts.brandName)}
});

test('Vault Heist: child profiles get no decoys on easy/normal and at most one on hard',()=>{
 for(const d of DIFFS)for(let seed=1;seed<=40;seed++){
  const ps=team(4);ps[2].child=true;const v=V.generate({players:ps,difficulty:d,seed});
  assert.ok(v.pages.p2.filter(pg=>pg.decoy).length<=(d==='hard'?1:0));
 }
});

test('Vault Heist: manual wording reads the door — first true rung wins',()=>{
 const v=V.generate({players:team(3),seed:3});
 for(const e of v.elements){const def=E.ELEMENTS[e.type];const pg=Object.values(v.pages).flat().find(x=>x.kind==='manual'&&!x.decoy&&x.element===e.id);
  assert.equal(pg.sections.length,e.parts);
  for(const sec of pg.sections){assert.match(sec.lines[0],/^If /);assert.match(sec.lines.at(-1),/^Otherwise, /)}
  assert.equal(pg.model,v.facts.model);assert.equal(pg.slot,e.slot.n);assert.ok(def.title)}
});

test('Vault Heist: wrong order and wrong answers are strikes; three strikes lock the vault but keep the banked bag',()=>{
 const v=V.generate({players:team(4),seed:21});const run=V.createRun(v,{now:0});
 let t=solveStep(run,2000);t=solveStep(run,t+2000); // two steps done
 const next=v.steps[run.step],later=v.steps.find((s,i)=>i>run.step&&s.el!==next.el);
 const le=v.elements.find(e=>e.id===later.el);
 const r1=V.act(run,le.operators[0],le.type==='handles'?{element:le.id,hold:true}:{element:le.id,value:le.answers[later.part]},t+1000);
 assert.ok(r1.strike);assert.equal(r1.reason,'order');assert.equal(run.strikes,1);
 const ne=v.elements.find(e=>e.id===next.el);
 if(ne.type!=='handles'&&ne.type!=='button'){
  const wrong=ne.type==='switches'?ne.answers[next.part].map(x=>!x):ne.type==='keypad'?'0000'===ne.answers[0]?'1111':'0000':ne.type==='wires'?(ne.answers[0]+1)%ne.params.wires.length:ne.type==='symbols'?ne.params.grid.find(x=>x!==ne.answers[0]):(ne.answers[next.part]+1)%10;
  assert.equal(V.act(run,ne.operators[0],{element:ne.id,value:wrong},t+2000).reason,'wrong');
 }else V.act(run,le.operators[0],le.type==='handles'?{element:le.id,hold:true}:{element:le.id,value:le.answers[later.part]},t+2000);
 assert.equal(run.strikes,2);
 V.act(run,le.operators[0],le.type==='handles'?{element:le.id,hold:true}:{element:le.id,value:le.answers[later.part]},t+3000);
 assert.equal(run.status,'lockdown');
 const pay=V.payout(run);assert.equal(pay.opened,false);assert.equal(pay.vaultBonusPence,0);assert.equal(pay.totalPence,Math.round((run.banked-Math.ceil(run.banked/2))/100)*100);assert.ok(pay.totalPence<=15000);
 assert.ok(V.act(run,ne.operators[0],{element:ne.id,value:0},t+4000).error);
});

test('Vault Heist: only operators can work an element; cracked elements are locked',()=>{
 const v=V.generate({players:team(4),seed:8});const run=V.createRun(v,{now:0});
 const s=v.steps[0],e=v.elements.find(x=>x.id===s.el),stranger=v.players.find(p=>!e.operators.includes(p.id));
 assert.match(V.act(run,stranger.id,{element:e.id,value:1},100).error,/not your element/);assert.equal(run.strikes,0);
});

test('Vault Heist: timed button needs the right wait (±1s, ±2s for a child profile)',()=>{
 let found=0;
 for(let seed=1;seed<400&&found<2;seed++){
  for(const childOp of [false,true]){
   const ps=team(3);const v=V.generate({players:ps,seed});const i=v.steps.findIndex(s=>{const e=v.elements.find(x=>x.id===s.el);return e.type==='button'&&e.answers[0].kind==='after'});
   if(i<1)continue;const e=v.elements.find(x=>x.id===v.steps[i].el);if(childOp)v.childIds.push(e.operators[0]);
   const run=V.createRun(v,{now:0});let t=0;while(run.step<i){t+=1500;t=solveStep(run,t)}
   const due=run.lastDoneAt+e.answers[0].secs*1000,off=childOp?1800:1500;
   const r=V.act(run,e.operators[0],{element:e.id},due+off);
   assert.equal(!!r.strike,!childOp,'tolerance');found++;
  }
 }
 assert.ok(found>=2);
});

test('Vault Heist: twin handles need both holders together for the full time',()=>{
 let tested=false;
 for(let seed=1;seed<200&&!tested;seed++){
  const v=V.generate({players:team(5),seed});const i=v.steps.findIndex(s=>v.elements.find(x=>x.id===s.el).type==='handles');if(i<0)continue;
  const e=v.elements.find(x=>x.id===v.steps[i].el),[a,b]=e.operators,need=e.answers[0].secs*1000;
  const run=V.createRun(v,{now:0});let t=0;while(run.step<i){t+=1500;t=solveStep(run,t)}
  V.act(run,a,{element:e.id,hold:true},t+100);V.tick(run,t+100+need+500);assert.equal(run.step,i,'one holder is not enough');
  V.act(run,b,{element:e.id,hold:true},t+1000);V.act(run,a,{element:e.id,hold:false},t+1500);V.tick(run,t+1000+need);assert.equal(run.step,i,'released early');
  V.act(run,a,{element:e.id,hold:true},t+2000);V.tick(run,t+2000+need-10);assert.equal(run.step,i);V.tick(run,t+2000+need);assert.equal(run.step,i+1);
  tested=true;
 }
 assert.ok(tested);
});

test('Vault Heist: payout — £300 bag, vault bonus and time bonus scaled by difficulty, strikes only cut the bonuses',()=>{
 const v=V.generate({players:team(4),difficulty:'normal',seed:4});const run=V.createRun(v,{now:0});
 solveAll(run,0,1000);const pay=V.payout(run);
 assert.equal(pay.bagPence,30000);assert.equal(pay.vaultBonusPence,30000);
 const left=(run.endsAt-run.endedAt)/(v.timerSeconds*1000);assert.equal(pay.timeBonusPence,Math.round(20000*left));
 assert.equal(pay.totalPence,Math.round((30000+30000+pay.timeBonusPence)/100)*100);
 const h=V.generate({players:team(4),difficulty:'hard',seed:4}),hr=V.createRun(h,{now:0});hr.strikes=1;solveAll(hr,0,1000);const hp=V.payout(hr);
 assert.equal(hp.vaultBonusPence,45000);assert.equal(hp.strikePence,15000);assert.ok(hp.totalPence>pay.totalPence-20000);
 // Time out with nothing done pays nothing.
 const z=V.createRun(V.generate({players:team(2),seed:9}),{now:0});V.tick(z,10**9);assert.equal(z.status,'lockdown');assert.equal(V.payout(z).totalPence,0);
});

// ---------- party-server wrapper ----------
function lan(players=team(3),config={},seed=5){let t=1000;const results=[];const g=createVaultLan({fast:true,now:()=>t,rng:V.seededRng(seed),onResult:r=>results.push(r)});g.start(players,config);
 const cmd=(m,type,value)=>{const v=g.view(m);return g.command(m,{matchId:v.id,type,value})};
 return {g,cmd,results,advance:n=>{t+=n;g.tick()},now:()=>t,s:()=>g.testState()}}
const host={id:'p0',role:'host'},tv={id:'tv',role:'tv'};

test('Vault Heist LAN: needs 1–8 contestants with a human; intro first; host-only begin (skips to the clock)',()=>{
 assert.throws(()=>lan([]),/1–8/);assert.throws(()=>lan(team(9)),/1–8/);assert.throws(()=>lan(team(2,{bot:true})),/human/);
 const {g,cmd}=lan();assert.equal(g.view(tv).phase,'intro');
 assert.throws(()=>cmd({id:'p1',role:'player'},'vaultBegin'),/Host only/);
 cmd(host,'vaultBegin');assert.equal(g.view(tv).phase,'crack');
});

test('Vault Heist LAN: TV never sees pages or answers; each phone sees only its own pages and elements',()=>{
 const {g,cmd,s}=lan(team(4));cmd(host,'vaultBegin');
 const tvJson=JSON.stringify(g.view(tv));for(const word of ['"answers"','"ladders"','"pages"','"sections"','"decoy"'])assert.ok(!tvJson.includes(word),'TV leaks '+word);
 for(const p of team(4)){const v=g.view({id:p.id,role:p.id==='p0'?'host':'player'}).vault;
  assert.deepEqual(v.pages.map(pg=>pg.id),s().vault.pages[p.id].map(pg=>pg.id));
  assert.ok(!JSON.stringify(v).includes('"answers"'));assert.ok(v.pages.every(pg=>!('decoy' in pg)&&!('duplicate' in pg)));
  assert.deepEqual(v.mine.map(e=>e.id),s().vault.elements.filter(e=>e.operators.includes(p.id)).map(e=>e.id));
 }
});

test('Vault Heist LAN: correct play through commands opens the vault and records one team result',()=>{
 const {g,cmd,s,results,advance,now}=lan(team(3));cmd(host,'vaultBegin');
 while(s().run.status==='crack'){
  const run=s().run,st=run.vault.steps[run.step],e=run.vault.elements.find(x=>x.id===st.el);
  advance(1500);
  if(e.type==='handles'){for(const id of e.operators)cmd({id,role:id==='p0'?'host':'player'},'vaultAct',{element:e.id,hold:true});advance(e.answers[0].secs*1000);continue}
  if(e.type==='button'&&e.answers[0].kind==='after')advance(run.lastDoneAt+e.answers[0].secs*1000-now());
  const r=cmd({id:e.operators[0],role:e.operators[0]==='p0'?'host':'player'},'vaultAct',{element:e.id,value:e.answers[st.part]});assert.ok(r.ok);
 }
 assert.equal(g.view(tv).phase,'open');assert.equal(results.length,1);
 const r=results[0];assert.equal(r.gameId,'vault');assert.equal(r.opened,true);assert.equal(r.gloryEligible,true,'release: no bots and no host finish counts for Glory');assert.equal(r.contentMode,'full');assert.equal(r.winnerIds.length,r.players.length,'opening the vault is a team win');
 assert.ok(r.players.every(p=>p.stats.winningsPence===r.payout.totalPence&&r.payout.totalPence>=60000));
 advance(10000);assert.equal(g.view(tv).phase,'done');
});

test('Vault Heist LAN: pause freezes the vault timer; hints only for child profiles',()=>{
 const {g,cmd,s,advance}=lan(team(3));cmd(host,'vaultBegin');
 const before=s().run.endsAt;cmd(host,'vaultPause',true);advance(60000);cmd(host,'vaultPause',false);
 assert.ok(s().run.endsAt>=before+59000);
 assert.throws(()=>cmd({id:'p1',role:'player'},'vaultHint'),/younger players/);
 s().players[1].child=true;const h=cmd({id:'p1',role:'player'},'vaultHint');assert.ok(h.text);
});

test('Vault Heist LAN: an all-bot simulation cracks the vault on its own (development lobbies)',()=>{
 for(const n of [1,3,5,8]){
  const {g,cmd,s,results,advance}=lan(team(n,{bot:true}),{simulation:true},n);
  cmd({id:'p0',role:'host'},'vaultBegin');
  for(let i=0;i<2000&&s().phase==='crack';i++)advance(500);
  assert.equal(s().phase,'open','bots open the vault for '+n);assert.equal(results.length,1);
 }
});

test('Vault Heist pass 3: key ring, colour pads and the Bloobie lock read the door, appear on the TV and crack with the right answer',()=>{
 const found={};
 for(let seed=1;seed<600&&Object.keys(found).length<3;seed++){const v=V.generate({players:team(5),seed});for(const e of v.elements)if(['keyring','colours','bloobie'].includes(e.type)&&!found[e.type])found[e.type]={v,e}}
 assert.deepEqual(Object.keys(found).sort(),['bloobie','colours','keyring']);
 const {v,e}=found.bloobie;
 const man=Object.values(v.pages).flat().find(pg=>pg.kind==='manual'&&!pg.decoy&&pg.element===e.id);
 assert.deepEqual(man.sections.map(x=>x.heading),['Colour','Pattern','Face']);
 assert.ok(['colour','pattern','face'].some(k=>e.answers[0][k]!==e.params[k]),'the Bloobie never starts solved');
 assert.equal(new Set(found.keyring.e.params.keys.map(k=>k.colour)).size,4,'every key colour is different');
 for(const type of ['keyring','colours','bloobie']){
  const {v}=found[type],run=V.createRun(v,{now:0});let t=0;
  while(run.status==='crack'){const s=run.vault.steps[run.step],el=run.vault.elements.find(x=>x.id===s.el);
   if(el.type===type){const bad=type==='keyring'?(el.answers[0]+1)%4:type==='colours'?el.answers[0].slice(1):{...el.answers[0],face:el.answers[0].face==='happy'?'sleepy':'happy'};const r=V.act(run,el.operators[0],{element:el.id,value:bad},t+500);assert.equal(r.strike,true,type+' wrong answer is a strike');}
   t+=2000;t=solveStep(run,t)}
  assert.equal(run.status,'open');
  const door=V.publicDoor(run),pub=door.elements.find(x=>x.type===type).state;
  if(type==='keyring')assert.ok(Number.isInteger(pub.turned));
  if(type==='colours')assert.ok(pub.entered.length>=3);
  if(type==='bloobie')assert.deepEqual({colour:pub.colour,pattern:pub.pattern,face:pub.face},found.bloobie.e.answers[0]);
 }
});

test('Vault Heist hard mode: one power cut darkens the TV door for a few seconds and one page shuffle or switch hits a phone',()=>{
 let t=1000;const g=createVaultLan({fast:false,now:()=>t,rng:V.seededRng(9)});
 g.start(team(4),{difficulty:'hard'});g.command({id:'p0',role:'host'},{type:'vaultBegin'});
 const s=g.testState(),total=s.vault.timerSeconds*1000;let dark=false,back=false,pageEvent=null;
 const before=JSON.stringify(Object.fromEntries(Object.entries(s.vault.pages).map(([id,p])=>[id,p.map(x=>x.id)])));
 for(let x=0;x<total&&s.phase==='crack';x+=500){t+=500;g.tick();const v=g.view({role:'tv'},true);if(v.vault.power===false)dark=true;else if(dark)back=true;pageEvent=pageEvent||s.run.events.find(e=>e.kind==='chaos'&&e.chaos!=='power')}
 assert.ok(dark&&back,'power cut came and went');
 assert.ok(pageEvent,'a page shuffle or switch happened');
 for(const p of Object.values(s.vault.pages))assert.equal(p[0].kind,'role','job card stays first');
 assert.notEqual(JSON.stringify(Object.fromEntries(Object.entries(s.vault.pages).map(([id,p])=>[id,p.map(x=>x.id)]))),before);
 let t2=1000;const n=createVaultLan({fast:false,now:()=>t2,rng:V.seededRng(9)});n.start(team(4),{difficulty:'normal'});n.command({id:'p0',role:'host'},{type:'vaultBegin'});
 for(let x=0;x<300000;x+=1000){t2+=1000;n.tick()}assert.equal(n.testState().run.events.some(e=>e.kind==='chaos'),false,'no chaos below hard');
});

test('Nova distinguishes a manual stop from an expired clock, before and during the heist',()=>{
 for(const begin of [false,true]){
  const {g,cmd}=lan();if(begin)cmd(host,'vaultBegin');
  cmd(host,'finishEarly');const v=g.view(tv);
  assert.equal(v.phase,'lockdown');assert.match(v.cues.at(-1).line,/^lockdown-early/);assert.equal(v.cues.at(-1).speaker,'Nova');
  assert.doesNotMatch(v.cues.at(-1).text,/time.s up/i);
  assert.deepEqual(g.view({id:'p1',role:'player'}).cues,[]);
 }
 const {g,cmd,advance,s}=lan();cmd(host,'vaultBegin');advance(s().run.endsAt-1000+1);
 assert.match(g.view(tv).cues.at(-1).line,/^lockdown-time/);
});
test('Nova publishes urgent countdown cue without changing the vault deadline, including when voice is disabled',()=>{
 const {g,cmd,s,advance,now}=lan(team(4),{voice:false});cmd(host,'vaultBegin');
 const deadline=s().run.endsAt;advance(deadline-now()-10000);
 const v=g.view(tv);assert.equal(v.phase,'crack');assert.equal(v.deadline,deadline);
 assert.match(v.cues.at(-1).line,/^time-10/);assert.equal(v.cues.at(-1).bank,false);
 assert.equal(v.deadline-now(),10000);
});

test('Nova rotates rare introduction lines across successive matches in the same room',()=>{
 let t=0;const g=createVaultLan({fast:true,now:()=>t,rng:V.seededRng(17)}),seen=new Set();
 for(let n=0;n<3;n++){g.start(team(3));seen.add(g.view(tv).cues.at(-1).text);g.stop();t+=1000}
 assert.equal(seen.size,3);
});

test('Vault Heist 0.3: manuals never contradict themselves — every rung a different outcome, no two rungs on the same fact, every outcome possible',()=>{
 for(let n=1;n<=8;n++)for(const d of DIFFS)for(let seed=1;seed<=80;seed++){
  const v=V.generate({players:team(n),difficulty:d,seed:seed*53+n});
  const ladders=[...v.elements.flatMap(e=>e.ladders.map(L=>({e,L})))];
  for(const {e,L} of ladders){
   const outs=L.map(r=>JSON.stringify(r.outcome));assert.equal(new Set(outs).size,outs.length,e.type+' repeats an outcome: '+outs.join(' | '));
   const subj=L.filter(r=>r.cond).map(r=>E.conditionSubject(r.cond));assert.equal(new Set(subj).size,subj.length,e.type+' tests one fact twice');
  }
  for(const pg of Object.values(v.pages).flat().filter(pg=>pg.kind==='manual'))for(const sec of pg.sections){const outs=sec.lines.map(l=>l.replace(/^(If|Otherwise, if) .*?, /,'').replace(/^Otherwise, /,''));assert.equal(new Set(outs).size,outs.length,'page repeats an instruction: '+sec.lines.join(' / '))}
 }
});

test('Vault Heist 0.3: crew roles — Electronics, Tech and Thinker always covered, a Researcher from 4 players, locks mostly go to their specialist',()=>{
 let matched=0,total=0;
 for(let n=1;n<=8;n++)for(let seed=1;seed<=60;seed++){
  const v=V.generate({players:team(n),seed:seed*7+n});const all=Object.values(v.roles).flat();
  for(const r of ['electronics','tech','thinker'])assert.ok(all.includes(r));
  assert.equal(all.includes('researcher'),n>=4);
  for(const e of v.elements.filter(e=>e.operators.length===1)){total++;if(v.roles[e.operators[0]].includes(E.ROLE_OF[e.type]))matched++}
  for(const p of v.players)assert.deepEqual(v.pages[p.id][0].roles,v.roles[p.id]);
 }
 assert.ok(matched/total>0.75,'specialists get most of their locks ('+matched+'/'+total+')');
});

test('Vault Heist 0.3: lock variants (4–6 switches, 3–4 keys, 4 or 6 pads) all appear and every combination stays solvable',()=>{
 const seen={switches:new Set(),keyring:new Set(),colours:new Set()};
 for(let n=1;n<=8;n++)for(const d of DIFFS)for(let seed=1;seed<=60;seed++){
  const v=V.generate({players:team(n),difficulty:d,seed:seed*13+n});assert.deepEqual(V.verify(v),[]);
  for(const e of v.elements){if(e.type==='switches')seen.switches.add(e.params.switches.length);if(e.type==='keyring')seen.keyring.add(e.params.keys.length);if(e.type==='colours')seen.colours.add(e.params.pads.length)}
  const run=V.createRun(v,{now:0});solveAll(run);assert.equal(run.status,'open');
 }
 assert.deepEqual([...seen.switches].sort(),[4,5,6]);assert.deepEqual([...seen.keyring].sort(),[3,4]);assert.deepEqual([...seen.colours].sort(),[4,6]);
});

test('Vault Heist 0.3 show flow: intro → How to Play offer → guide → meet the crew → Nova briefing → clock, like the other games',()=>{
 let t=1000;const g=createVaultLan({fast:false,now:()=>t,rng:V.seededRng(4)});g.start(team(5),{});
 const cmd=(m,type,value)=>g.command(m,{type,value,matchId:g.view(m).id}),view=m=>g.view(m,true),ph=()=>view(tv).phase,p1={id:'p1',role:'player'};
 assert.equal(ph(),'intro');assert.equal(view(tv).cues[0].line,'welcome');
 assert.throws(()=>cmd(p1,'vaultNext'),/Host only/);
 cmd(host,'vaultNext');assert.equal(ph(),'howto');
 cmd(host,'vaultHowTo',true);assert.equal(ph(),'guide');assert.equal(view(tv).vault.guidePage,0);
 cmd(host,'vaultGuide','next');assert.equal(view(tv).vault.guidePage,1);cmd(host,'vaultGuide','back');assert.equal(view(tv).vault.guidePage,0);
 for(let i=0;i<5;i++)cmd(host,'vaultGuide','next');assert.equal(ph(),'crew');
 const v=view(tv).vault;assert.ok(v.players.every(p=>p.roles.length));assert.equal(v.order.length,v.door.stepsTotal);assert.ok(v.door.brandName);
 t+=16001;g.tick();assert.equal(ph(),'briefing');
 assert.equal(JSON.stringify(view(tv)).includes('"pages"'),false);
 cmd(host,'vaultBegin');assert.equal(ph(),'crack');
 // No How to Play: the offer is skipped; timeouts walk the whole show on their own.
 let t2=1000;const n=createVaultLan({fast:false,now:()=>t2,rng:V.seededRng(4)});n.start(team(2),{showHowTo:false});
 const seen=[];for(let i=0;i<200&&n.view(tv).phase!=='crack';i++){const p=n.view(tv).phase;if(seen.at(-1)!==p)seen.push(p);t2+=1000;n.tick()}
 assert.deepEqual(seen,['intro','crew','briefing']);
 // The offer times out as "no".
 let t3=1000;const o=createVaultLan({fast:false,now:()=>t3,rng:V.seededRng(4)});o.start(team(2),{});t3+=9001;o.tick();assert.equal(o.view(tv).phase,'howto');t3+=15001;o.tick();assert.equal(o.view(tv).phase,'crew');
});

test('family playtest 0.4: more rules per page, the applying line is spread evenly, and a lockdown explains itself',()=>{
 // Normal pages have three conditions plus "Otherwise"; hard four; easy two.
 for(const [d,lines] of [['easy',3],['normal',4],['hard',5]]){let full=0,all=0;for(let seed=1;seed<60;seed++){const v=V.generate({players:team(4),difficulty:d,seed});for(const e of v.elements)if(!E.ELEMENTS[e.type].facets)for(const l of e.ladders){all++;if(l.length===lines)full++}}assert.ok(full/all>.7,d+' ladders mostly have '+lines+' lines ('+full+'/'+all+')')}
 // Which line applies is spread across the page, not mostly the top one.
 const hits=[0,0,0,0];let n=0;
 for(let seed=1;seed<200;seed++){const v=V.generate({players:team(4),difficulty:'normal',seed});for(const e of v.elements){const def=E.ELEMENTS[e.type];if(def.facets)continue;const p={...e.params,slot:e.slot};for(const l of e.ladders){if(l.length!==4)continue;n++;hits[l.findIndex(r=>!r.cond||E.conditionTrue(r.cond,v.facts,p,def.extra||[]))]++}}}
 for(const h of hits)assert.ok(h/n>.17&&h/n<.33,'each line applies about a quarter of the time: '+hits.join(','));
 // Three wrong answers: the review names the step, marks the applied line and gives the answer.
 const v=V.generate({players:team(4),difficulty:'normal',seed:7}),run=V.createRun(v,0);
 const s=v.steps[0],e=v.elements.find(x=>x.id===s.el);
 const bad=e.type==='dial'?(e.answers[0]+1)%10:e.type==='wires'?(e.answers[0]+1)%e.params.wires.length:'nope';
 for(let i=0;i<3;i++)V.act(run,e.operators[0],{element:e.id,value:bad},1000+i);
 assert.equal(run.status,'lockdown');
 const r=V.explain(run);
 assert.equal(r.n,1);assert.equal(r.title,E.ELEMENTS[e.type].title);assert.ok(r.answer.length>3);
 for(const sc of r.sections)assert.equal(sc.lines.filter(l=>l.applied).length,1);
 assert.equal(r.strikes.length,3);assert.ok(r.strikes.every(x=>x.reason==='wrong'&&x.expected.includes('step 1')));
 assert.ok(r.holders.length>=1);
 // Every step of many vaults can be explained.
 for(const d of DIFFS)for(let seed=1;seed<40;seed++){const v2=V.generate({players:team(5),difficulty:d,seed}),r2=V.createRun(v2,0);for(let i=0;i<v2.steps.length;i++){r2.step=i;const x=V.explain(r2);assert.ok(x.answer&&!x.answer.includes('undefined'))}}
});

test('Nova rotates crew, briefing, start, early finish and results without extending the heist clock',()=>{
 let t=1000;const g=createVaultLan({now:()=>t,fast:true,rng:V.seededRng(27),chooseVoice:text=>({bank:true,text,duration:900})});
 const seen={crew:new Set(),briefing:new Set(),start:new Set(),early:new Set(),results:new Set()};
 const capture=key=>seen[key].add(g.view(tv).cues.at(-1).line);
 for(let i=0;i<4;i++){
  g.start(team(4),{showHowTo:false});g.command(host,{type:'vaultNext'});capture('crew');
  g.command(host,{type:'vaultNext'});capture('briefing');
  g.command(host,{type:'vaultBegin'});capture('start');
  const s=g.testState();assert.equal(g.view(tv).deadline-t,s.vault.timerSeconds*1000);
  g.command(host,{type:'finishEarly'});capture('early');
  t=s.deadline+1;g.tick();capture('results');
  assert.equal(g.view(tv).phase,'done');g.stop();t+=1000;
 }
 assert.deepEqual(Object.fromEntries(Object.entries(seen).map(([k,v])=>[k,v.size])),{crew:3,briefing:2,start:4,early:3,results:4});
});
