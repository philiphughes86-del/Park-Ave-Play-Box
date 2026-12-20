'use strict';
// Vault Heist 0.1 — vault generator, solvability checker and rules engine (design agreed with Phil, 20 December 2026).
// Design doc: "Vault Heist: game design" (Claude Docs). One vault per game; 1–8 players; the whole team shares the payout.
//  - The TV shows a door of 3–10 elements on a 4 × 3 grid plus the lamp board / serial plate.
//  - Every player gets a blueprint: a responsibility card, then manual pages (usually for someone else's element),
//    the sequence page (split in halves from 4 players), duplicates and decoys for other vault models.
//  - Elements must be done in the hidden order. Out of order or wrong = a strike. Three strikes or time out = lockdown.
// Pure and seedable: no timers, sockets or Date.now here. vault-lan.js wraps this for the party server.
const E=require('./vault-elements');
const {ELEMENTS,pick,shuffle,sample}=E;

const MODEL_LETTERS='ABCDEFGHJKLMNPRSTUVWXYZ';
const LOOK_ALIKE=Object.freeze({K:'R',R:'K',M:'N',N:'M',P:'R',B:'R',E:'F',F:'E',C:'G',G:'C',U:'V',V:'U',W:'M',X:'K',H:'N',T:'Y',Y:'T',L:'J',J:'L',D:'B',A:'R',S:'Z',Z:'S'});
const DIFFICULTY=Object.freeze({
 easy:{timer:1.25,strikePence:5000,bonusMult:0.75,rungs:2,duplicate:.5,decoys:[0,1]},
 normal:{timer:1,strikePence:10000,bonusMult:1,rungs:3,duplicate:.15,decoys:[1,2]},
 hard:{timer:0.8,strikePence:15000,bonusMult:1.5,rungs:4,duplicate:0,decoys:[2,3]}
});
const ELEMENT_COUNT=Object.freeze({1:[3,3],2:[3,4],3:[4,5],4:[5,6],5:[6,7],6:[7,8],7:[8,9],8:[9,10]});
const TIMER_SECONDS=Object.freeze({1:240,2:270,3:300,4:300,5:360,6:360,7:420,8:420});
const MAX_STRIKES=3,BAG_PENCE=30000,VAULT_BONUS_PENCE=30000,TIME_BONUS_PENCE=20000;
const GRID_COLS=4,GRID_ROWS=3;
const REPEATABLE=new Set(['wires','symbols','switches','button']);

function seededRng(seed){let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
const range=(rng,[lo,hi])=>lo+Math.floor(rng()*(hi-lo+1));

// ---------- layout ----------
// The lamp board is always a wide slot. Everything else is small (1 cell) or wide (2 cells in one row).
function layout(rng,count){
 const spare=GRID_COLS*GRID_ROWS-2-count;
 for(let attempt=0;attempt<60;attempt++){
  const wides=attempt<50?Math.min(spare,Math.floor(rng()*(spare+1))):0;
  const items=shuffle(rng,[{plate:true,w:2},...Array.from({length:count},(_,i)=>({w:i<wides?2:1}))]);
  const grid=Array.from({length:GRID_ROWS},()=>Array(GRID_COLS).fill(false));const placed=[];let ok=true;
  for(const it of items){
   let done=false;
   for(let r=0;r<GRID_ROWS&&!done;r++)for(let c=0;c+it.w<=GRID_COLS&&!done;c++)if(!grid[r].slice(c,c+it.w).some(Boolean)){for(let k=0;k<it.w;k++)grid[r][c+k]=true;placed.push({...it,row:r,col:c});done=true}
   if(!done){ok=false;break}
  }
  if(!ok)continue;
  placed.sort((a,b)=>a.row-b.row||a.col-b.col);
  let n=0;for(const p of placed)if(!p.plate)p.n=++n;
  return {plate:placed.find(p=>p.plate),slots:placed.filter(p=>!p.plate)};
 }
 throw Error('Vault layout failed');
}

function chooseTypes(rng,count,players){
 const pool=E.CORE_TYPES.filter(t=>(ELEMENTS[t].minPlayers||1)<=players);
 const types=shuffle(rng,pool).slice(0,Math.min(count,pool.length));
 while(types.length<count)types.push(pick(rng,[...REPEATABLE]));
 return shuffle(rng,types);
}

// ---------- chain ----------
// Steps are {el, part}. A second part never sits straight after its first, so other players act in between.
function buildChain(rng,elements){
 const order=shuffle(rng,elements.filter(e=>true));
 const steps=order.map(e=>({el:e.id,part:0}));
 for(const e of order.filter(e=>e.parts===2)){
  const first=steps.findIndex(s=>s.el===e.id&&s.part===0);
  const lo=Math.min(first+2,steps.length);
  const at=lo+Math.floor(rng()*(steps.length-lo+1));
  steps.splice(at,0,{el:e.id,part:1});
 }
 return steps;
}

const label=e=>ELEMENTS[e.type].title+' (slot '+e.slot.n+')';
const stepLabel=(e,part)=>label(e)+(e.parts===2?part?' \u2014 second number':' \u2014 first number':'');
const playerName=(v,id)=>v.players.find(p=>p.id===id)?.name||'?';

// ---------- crew roles ----------
// 1–3 players share Electronics, Tech and Thinker between them; from 4 players a Researcher joins and roles repeat.
function assignRoles(rng,ps){
 const roles=Object.fromEntries(ps.map(p=>[p.id,[]])),order=shuffle(rng,ps.map(p=>p.id)),n=ps.length;
 if(n<=3)['electronics','tech','thinker'].forEach((r,i)=>roles[order[i%n]].push(r));
 else{const list=['electronics','tech','thinker','researcher'];order.forEach((id,i)=>roles[id].push(list[i%4]))}
 return roles;
}

// ---------- generate ----------
function generate({players,difficulty='normal',seed,rng}={}){
 if(!Array.isArray(players)||players.length<1||players.length>8)throw Object.assign(Error('Vault Heist needs 1–8 players.'),{status:400});
 rng=rng||seededRng(seed??Math.floor(Math.random()*2**32));
 const diff=DIFFICULTY[difficulty]?difficulty:'normal',D=DIFFICULTY[diff];
 for(let attempt=0;attempt<40;attempt++){
  const v=tryGenerate(rng,players,diff,D);
  if(v&&!verify(v).length)return v;
 }
 throw Error('Could not build a solvable vault');
}

function tryGenerate(rng,players,diff,D){
 const n=players.length,count=range(rng,ELEMENT_COUNT[n]);
 const ps=players.map(p=>({id:p.id,name:String(p.name||'Player').trim()||'Player',colour:p.colour||null,child:!!p.child}));
 const brand=pick(rng,E.BRANDS);
 const facts={brand:brand.id,brandName:brand.name,model:pick(rng,MODEL_LETTERS),serial:E.makeSerial(rng),lamps:E.makeLamps(rng),players:ps.map(p=>({id:p.id,name:p.name,colour:p.colour})),elementCount:count};
 const grid=layout(rng,count),types=chooseTypes(rng,count,n);
 facts.door=grid.slots.map((slot,i)=>({n:slot.n,type:types[i]})); // for door-reading rungs (Bloobie lock, key ring)
 const elements=grid.slots.map((slot,i)=>{const type=types[i],def=ELEMENTS[type];return {id:'e'+slot.n,type,slot:{n:slot.n,row:slot.row,col:slot.col,w:slot.w},parts:def.parts,params:def.make(rng,facts),operators:[],ladders:[],answers:[]}});
 const byId=Object.fromEntries(elements.map(e=>[e.id,e]));
 const steps=buildChain(rng,elements);
 const stepIndex=(id,part)=>steps.findIndex(s=>s.el===id&&s.part===part);
 // Ladders and answers. Dial first: the keypad may read the dial's first number.
 const dial=elements.find(e=>e.type==='dial');
 const ordered=elements.slice().sort((a,b)=>(a.type==='dial'?0:1)-(b.type==='dial'?0:1));
 for(const e of ordered){
  const def=ELEMENTS[e.type];
  if(def.facets){ // one submit, several short ladders (Bloobie lock)
   let ok=false;const p={...e.params,slot:e.slot},extra=def.extra||[];
   for(let t=0;t<40&&!ok;t++){
    const ladders=def.facets.map(fc=>E.makeLadder(rng,facts,p,{rungs:Math.max(1,D.rungs-1),extra,outcome:fc.outcome}));
    const answer=Object.fromEntries(def.facets.map((fc,i)=>[fc.key,E.ladderOutcome(ladders[i],facts,p,extra)]));
    if(def.facets.every(fc=>answer[fc.key]===e.params[fc.key]))continue; // never already solved
    e.ladders=ladders;e.answers=[answer];e.uses=[];ok=true;
   }
   if(!ok)return null;
   continue;
  }
  for(let part=0;part<e.parts;part++){
   const ctx={stepIndex:stepIndex(e.id,part),hasDial:!!dial&&stepIndex(dial.id,0)<stepIndex(e.id,0),dial1:dial?.answers[0]};
   const outcome=def.timed&&ctx.stepIndex===0?()=>({kind:'now'}):def.outcomeFor?def.outcomeFor(e.params,facts,ctx):def.outcome;
   let ok=false;
   for(let t=0;t<40&&!ok;t++){
    const p={...e.params,slot:e.slot};
    const ladder=E.makeLadder(rng,facts,p,{rungs:D.rungs,extra:def.extra||[],outcome});
    const answer=def.answer(E.ladderOutcome(ladder,facts,p,def.extra||[]),facts,p,ctx);
    if(answer===null||answer===undefined)continue;
    if(e.type==='dial'&&part===1&&answer===e.answers[0])continue; // two different numbers
    // Every rung's outcome must also be possible on this door, so a manual never reads as obviously broken.
    if(ladder.some(r=>{const a=def.answer(r.outcome,facts,p,ctx);return a===null||a===undefined}))continue;
    e.ladders[part]=ladder;e.answers[part]=answer;e.uses=def.uses?def.uses(E.ladderOutcome(ladder,facts,p,def.extra||[])):[];ok=true;
   }
   if(!ok)return null;
  }
 }
 // Crew roles, then operators: each lock goes to a player with its specialism, unless that player is already
 // two locks busier than someone else. The twin handles take two players (Tech first).
 const roles=assignRoles(rng,ps),load=Object.fromEntries(ps.map(p=>[p.id,0]));
 const workers=ps.filter(p=>n<4||!roles[p.id].every(r=>r==='researcher')).map(p=>p.id);
 const byLoad=ids=>shuffle(rng,ids).sort((a,b)=>load[a]-load[b]);
 for(const e of shuffle(rng,elements.filter(e=>ELEMENTS[e.type].operators===1))){
  const role=E.ROLE_OF[e.type],own=byLoad(workers.filter(id=>roles[id].includes(role))),any=byLoad(workers);
  const id=own.length&&load[own[0]]<load[any[0]]+2?own[0]:any[0];e.operators=[id];load[id]++;
 }
 for(const e of elements.filter(e=>ELEMENTS[e.type].operators===2)){
  const tech=byLoad(workers.filter(id=>roles[id].includes('tech'))),rest=byLoad(workers.filter(id=>!tech.includes(id)));
  let two=[...tech,...rest].slice(0,2);if(two.length<2)two=byLoad(ps.map(p=>p.id)).slice(0,2);
  e.operators=two;two.forEach(id=>load[id]++);
 }
 // Pages.
 const pages=Object.fromEntries(ps.map(p=>[p.id,[]]));let pageSeq=0;
 const give=(id,page)=>pages[id].push({id:'pg'+(++pageSeq),...page});
 const pageCount=id=>pages[id].length-(roles[id].includes('researcher')?2:0); // the Researcher carries extra paperwork
 const leastBusy=(exclude=[])=>{const pool=ps.filter(p=>!exclude.includes(p.id));const from=pool.length?pool:ps;return shuffle(rng,from).sort((a,b)=>pageCount(a.id)-pageCount(b.id))[0].id};
 for(const p of ps)give(p.id,{kind:'role',roles:roles[p.id].slice(),elements:elements.filter(e=>e.operators.includes(p.id)).map(e=>e.id)});
 const manualFor=(e,model,ladders=e.ladders,params=e.params,brandName=facts.brandName)=>{
  const def=ELEMENTS[e.type],extra=def.extra||[];
  const sections=def.facets?ladders.map((ladder,i)=>({heading:def.facets[i].heading,lines:E.ladderLines(ladder,o=>def.facets[i].describe(o),extra)})):ladders.map((ladder,part)=>({heading:e.parts===2?(part?'Second number':'First number'):null,lines:E.ladderLines(ladder,o=>def.describe(o),extra)}));
  const who=def.operators===2?e.operators.map(id=>playerName({players:ps},id)).join(' and ')+' each hold a handle.':null;
  return {kind:'manual',brand:brandName,model,element:e.id,type:e.type,slot:e.slot.n,title:def.title,intro:who,sections};
 };
 const realManuals=[];
 for(const e of elements){
  const holder=leastBusy(n>1?e.operators:[]);
  const page=manualFor(e,facts.model);realManuals.push({e,page});
  give(holder,page);
 }
 // The unlock order is public now: Nova reads it out in the briefing (Phil, 20 December), so there is no sequence page.
 // Duplicates.
 if(n>1)for(const {e,page} of realManuals)if(rng()<D.duplicate){const holders=ps.filter(p=>pages[p.id].some(x=>x.kind==='manual'&&x.element===e.id&&x.model===facts.model)).map(p=>p.id);give(leastBusy([...holders,...e.operators]),{...page,duplicate:true})}
 // Decoys: real-looking manuals for another vault model. Hard uses look-alike model letters.
 for(const p of ps){
  let count=range(rng,D.decoys);if(p.child)count=diff==='hard'?Math.min(1,count):0;if(n===1)count=Math.min(count,1);
  for(let i=0;i<count;i++){
   const fake=decoy(rng,facts,elements,diff,manualFor);if(fake)give(p.id,{...fake,decoy:true});
  }
 }
 for(const p of ps){const [role,...rest]=pages[p.id];pages[p.id]=[role,...shuffle(rng,rest)]}
 const childIds=ps.filter(p=>p.child).map(p=>p.id);
 const order=steps.map((st,i)=>{const e=byId[st.el];return {n:i+1,element:e.id,part:st.part,type:e.type,slot:e.slot.n,text:stepLabel(e,st.part),operators:e.operators.slice()}});
 return {version:2,difficulty:diff,facts,roles,order,plate:{row:grid.plate.row,col:grid.plate.col,w:2},elements,steps,players:ps,pages,childIds,
  timerSeconds:Math.round(TIMER_SECONDS[n]*D.timer),strikePence:D.strikePence,bonusMult:D.bonusMult,maxStrikes:MAX_STRIKES};
}

function decoy(rng,facts,elements,diff,manualFor){
 // Hard: the real brand with a look-alike model letter. Otherwise another brand, or the same brand with another model.
 let model=facts.model,brandName=facts.brandName;
 if(diff==='hard'&&LOOK_ALIKE[facts.model])model=LOOK_ALIKE[facts.model];
 else if(rng()<.5)brandName=pick(rng,E.BRANDS.filter(b=>b.id!==facts.brand)).name;
 else model=pick(rng,MODEL_LETTERS.replace(facts.model,'').split(''));
 const type=pick(rng,E.CORE_TYPES),def=ELEMENTS[type],slot=pick(rng,elements).slot;
 const fake={id:'e'+slot.n,type,slot,parts:def.parts,params:def.make(rng,facts),operators:elements.find(e=>ELEMENTS[e.type].operators===2)?.operators||[]};
 const p={...fake.params,slot};
 const outcome=def.outcomeFor?def.outcomeFor(fake.params,facts,{hasDial:true}):def.outcome;
 const ladders=def.facets?def.facets.map(fc=>E.makeLadder(rng,facts,p,{rungs:Math.max(1,DIFFICULTY[diff].rungs-1),extra:def.extra||[],outcome:fc.outcome})):Array.from({length:def.parts},()=>E.makeLadder(rng,facts,p,{rungs:DIFFICULTY[diff].rungs,extra:def.extra||[],outcome}));
 if(def.operators===2&&fake.operators.length<2)return null;
 return manualFor(fake,model,ladders,fake.params,brandName);
}

// ---------- solvability ----------
function verify(v){
 const problems=[],byId=Object.fromEntries(v.elements.map(e=>[e.id,e])),ids=new Set(v.players.map(p=>p.id));
 const all=Object.values(v.pages).flat();
 const seen=new Set();
 v.steps.forEach((s,i)=>{
  const e=byId[s.el];if(!e){problems.push('step '+(i+1)+' has no element');return}
  seen.add(s.el+':'+s.part);
  if(!e.operators.length||!e.operators.every(id=>ids.has(id)))problems.push(e.id+' has no operator');
  if(ELEMENTS[e.type].operators===2&&new Set(e.operators).size!==2)problems.push(e.id+' needs two different players');
  const answer=e.answers[s.part];if(answer===null||answer===undefined)problems.push(e.id+' part '+s.part+' has no answer');
  if(e.type==='button'&&e.answers[0]?.kind==='after'&&i===0)problems.push('timed button cannot be first');
  if(e.parts===2&&s.part===1){const first=v.steps.findIndex(x=>x.el===e.id&&x.part===0);if(first<0||first>=i)problems.push(e.id+' second part comes first')}
  if((e.uses||[]).includes('dial1')){const d=v.elements.find(x=>x.type==='dial');const di=d?v.steps.findIndex(x=>x.el===d.id&&x.part===0):-1;if(di<0||di>i)problems.push(e.id+' needs the dial first')}
 });
 for(const e of v.elements)for(let p=0;p<e.parts;p++)if(!seen.has(e.id+':'+p))problems.push(e.id+' part '+p+' missing from the chain');
 for(const e of v.elements)if(!all.some(pg=>pg.kind==='manual'&&!pg.decoy&&pg.element===e.id&&pg.model===v.facts.model&&pg.brand===v.facts.brandName))problems.push(e.id+' has no real manual');
 if(all.some(pg=>pg.decoy&&pg.model===v.facts.model&&pg.brand===v.facts.brandName))problems.push('a decoy carries the real brand and model');
 if(!Array.isArray(v.order)||v.order.length!==v.steps.length||v.order.some((x,i)=>x.element!==v.steps[i].el||x.part!==v.steps[i].part))problems.push('briefing order does not match the chain');
 for(const p of v.players)if(v.pages[p.id]?.[0]?.kind!=='role')problems.push(p.id+' has no responsibility card');
 if(v.players.length>1)for(const e of v.elements){const holders=v.players.filter(p=>v.pages[p.id].some(pg=>pg.kind==='manual'&&!pg.decoy&&pg.element===e.id));if(holders.length&&holders.every(p=>e.operators.includes(p.id))&&v.players.length>e.operators.length)problems.push(e.id+' manual only with its operator')}
 for(const c of v.childIds)if(v.pages[c].filter(pg=>pg.decoy).length>(v.difficulty==='hard'?1:0))problems.push('child has too many decoys');
 return problems;
}

// ---------- run ----------
function createRun(v,{now=0}={}){
 const pub=Object.fromEntries(v.elements.map(e=>[e.id,structuredClone(e.params)]));
 return {vault:v,status:'crack',step:0,strikes:0,startedAt:now,endsAt:now+v.timerSeconds*1000,doneAt:[],lastDoneAt:now,pub,holding:{},banked:0,
  crackedElements:[],events:[],stats:Object.fromEntries(v.players.map(p=>[p.id,{steps:0,strikes:0,fastestMs:null,hints:0}]))};
}
const elementOf=(run,id)=>run.vault.elements.find(e=>e.id===id);
const currentStep=run=>run.vault.steps[run.step]||null;
function bagShare(run,e){const n=run.vault.elements.length,base=Math.floor(BAG_PENCE/n);return e.id===run.vault.elements.at(-1).id?BAG_PENCE-base*(n-1):base}

function strike(run,playerId,reason,t,element=null){
 run.strikes++;run.stats[playerId]&&run.stats[playerId].strikes++;
 const s=currentStep(run);
 run.events.push({kind:'strike',playerId,reason,at:t,element,expected:s?{element:s.el,part:s.part,n:run.step+1}:null});
 if(run.strikes>=run.vault.maxStrikes){run.status='lockdown';run.endedAt=t;run.events.push({kind:'lockdown',reason:'strikes',at:t})}
 return {ok:false,strike:true,reason,lockdown:run.status==='lockdown'};
}
function complete(run,playerIds,t){
 const s=currentStep(run),e=elementOf(run,s.el);
 const ms=t-run.lastDoneAt;
 for(const id of playerIds){const st=run.stats[id];st.steps++;if(st.fastestMs===null||ms<st.fastestMs)st.fastestMs=ms}
 run.doneAt[run.step]=t;run.lastDoneAt=t;run.step++;
 const finished=!run.vault.steps.slice(run.step).some(x=>x.el===e.id);
 if(finished){run.crackedElements.push(e.id);run.banked+=bagShare(run,e)}
 run.events.push({kind:'step',element:e.id,part:s.part,playerIds,at:t,cracked:finished});
 if(run.step>=run.vault.steps.length){run.status='open';run.endedAt=t;run.events.push({kind:'open',at:t})}
 return {ok:true,cracked:finished,opened:run.status==='open'};
}

// action = {element, value} for a submit, or {element, hold:true|false} for the twin handles.
function act(run,playerId,action,t){
 if(run.status!=='crack')return {ok:false,error:'The vault is closed.'};
 if(t>=run.endsAt){tick(run,t);return {ok:false,error:'Time is up.'}}
 const e=elementOf(run,action?.element);
 if(!e)return {ok:false,error:'Unknown element.'};
 if(!e.operators.includes(playerId))return {ok:false,error:'That is not your element.'};
 if(run.crackedElements.includes(e.id))return {ok:false,error:'Already cracked.'};
 const def=ELEMENTS[e.type],s=currentStep(run);
 if(def.operators===2){
  const h=run.holding[e.id]||(run.holding[e.id]={});
  if(action.hold===false){delete h[playerId];return {ok:true,holding:Object.keys(h)}}
  if(action.hold!==true)return {ok:false,error:'Hold or release the handle.'};
  if(!s||s.el!==e.id)return strike(run,playerId,'order',t,e.id);
  h[playerId]=t;return {ok:true,holding:Object.keys(h)};
 }
 if(!s||s.el!==e.id)return strike(run,playerId,'order',t,e.id);
 const child=run.vault.childIds.includes(playerId);
 const ctx={prevDoneAt:run.lastDoneAt,tolerance:child?2000:1000,stepIndex:run.step};
 const value=e.type==='button'?{at:t}:action.value;
 applyPublic(run,e,s.part,action.value);
 if(!def.check(e.answers[s.part],value,ctx))return strike(run,playerId,'wrong',t,e.id);
 return complete(run,[playerId],t);
}
function applyPublic(run,e,part,value){
 const p=run.pub[e.id];
 if(e.type==='wires'&&Number.isInteger(value)&&value>=0&&value<p.wires.length&&!p.cut.includes(value))p.cut.push(value);
 if(e.type==='symbols'&&p.grid.includes(value))p.pressed=value;
 if(e.type==='button')p.pressed=true;
 if(e.type==='dial'&&Number.isInteger(value)&&value>=0&&value<=9)p.position=value;
 if(e.type==='keypad'&&/^\d{1,6}$/.test(String(value)))p.entered=String(value);
 if(e.type==='switches'&&Array.isArray(value)&&value.length===p.switches.length)p.switches=value.map(Boolean);
 if(e.type==='keyring'&&Number.isInteger(value)&&value>=0&&value<p.keys.length)p.turned=value;
 if(e.type==='colours'&&Array.isArray(value)&&value.length<=6&&value.every(c=>E.PAD_COLOURS.includes(c)))p.entered=value.slice();
 if(e.type==='bloobie'&&value&&typeof value==='object'){if(E.BLOOBIE_COLOURS.includes(value.colour))p.colour=value.colour;if(E.BLOOBIE_PATTERNS.includes(value.pattern))p.pattern=value.pattern;if(E.BLOOBIE_FACES.includes(value.face))p.face=value.face}
}

function tick(run,t){
 if(run.status!=='crack')return;
 if(t>=run.endsAt){run.status='lockdown';run.endedAt=run.endsAt;run.events.push({kind:'lockdown',reason:'time',at:run.endsAt});return}
 const s=currentStep(run);if(!s)return;
 const e=elementOf(run,s.el);
 if(ELEMENTS[e.type].operators===2){
  const h=run.holding[e.id]||{},need=e.answers[0].secs*1000;
  if(e.operators.every(id=>typeof h[id]==='number')){const since=Math.max(...e.operators.map(id=>h[id]));if(t-since>=need){run.holding[e.id]={};run.pub[e.id].holding=[];complete(run,e.operators,since+need)}}
  run.pub[e.id]&&(run.pub[e.id].holding=Object.keys(run.holding[e.id]||{}));
 }
}

// ---------- cash (per player; every player gets the same) ----------
function payout(run){
 const v=run.vault,opened=run.status==='open';
 const left=opened?Math.max(0,(run.endsAt-run.endedAt)/(v.timerSeconds*1000)):0;
 const bonus=opened?Math.round(VAULT_BONUS_PENCE*v.bonusMult):0;
 const time=opened?Math.round(TIME_BONUS_PENCE*v.bonusMult*left):0;
 const strikes=run.strikes*v.strikePence;
 const bonuses=Math.max(0,bonus+time-strikes);
 // Phil (family playtest, 20 Dec): a failed vault pays less. A lockdown keeps half the bag (at most £150).
 const lost=opened?0:Math.ceil(run.banked/2);
 const total=Math.round((run.banked-lost+bonuses)/100)*100; // whole pounds
 return {lockdownPence:lost,bagPence:run.banked,vaultBonusPence:bonus,timeBonusPence:time,strikePence:Math.min(strikes,bonus+time),totalPence:total,timeLeft:left,opened};
}

// ---------- views ----------
function publicDoor(run){
 const v=run.vault;
 return {brand:v.facts.brand,brandName:v.facts.brandName,model:v.facts.model,serial:v.facts.serial,lamps:v.facts.lamps.slice(),plate:v.plate,
  elements:v.elements.map(e=>({id:e.id,type:e.type,title:ELEMENTS[e.type].title,slot:e.slot,state:structuredClone(run.pub[e.id]),cracked:run.crackedElements.includes(e.id),operators:e.operators.slice()})),
  stepsDone:run.step,stepsTotal:v.steps.length,strikes:run.strikes,maxStrikes:v.maxStrikes,status:run.status,endsAt:run.endsAt,timerSeconds:v.timerSeconds,
  banked:run.banked,bonusMult:v.bonusMult,strikePence:v.strikePence,vaultBonusPence:Math.round(VAULT_BONUS_PENCE*v.bonusMult),timeBonusPence:Math.round(TIME_BONUS_PENCE*v.bonusMult)};
}
function playerPages(run,playerId){
 const v=run.vault;
 return (v.pages[playerId]||[]).map(pg=>{const {decoy,duplicate,...shown}=pg;return structuredClone(shown)}); // decoys look real
}
// After a lockdown (family playtest, 20 Dec): the step the crew was on, the real manual's lines for it with which
// conditions were true on this door, the line that applied and the right answer, plus who carried that page.
function answerText(e,part){
 const a=e.answers[part],p=e.params;
 if(e.type==='dial')return 'Set the dial to '+a;
 if(e.type==='keypad')return 'Enter '+a;
 if(e.type==='wires')return 'Cut the '+['first','second','third','fourth','fifth','sixth'][a]+' wire ('+p.wires[a]+')';
 if(e.type==='keyring')return 'Turn the '+p.keys[a].colour+' '+p.keys[a].shape+' key';
 if(e.type==='switches')return 'Switches: '+a.map(x=>x?'UP':'DOWN').join(', ');
 if(e.type==='colours')return 'Tap '+a.join(', ');
 if(e.type==='symbols')return 'Press the '+a;
 if(e.type==='bloobie')return 'Make it '+a.colour+', '+a.pattern+', '+a.face;
 if(e.type==='button')return a.kind==='now'?'Press it straight away':'Press it '+a.secs+' seconds after the step before';
 if(e.type==='handles')return 'Both hold for '+a.secs+' seconds';
 return '';
}
function explain(run){
 const v=run.vault,s=currentStep(run);if(!s)return null;
 const e=elementOf(run,s.el),def=ELEMENTS[e.type],extra=def.extra||[],p={...e.params,slot:e.slot},f=v.facts;
 const rungs=ladder=>{let hit=false;return ladder.map((r,i)=>{const truth=r.cond?E.conditionTrue(r.cond,f,p,extra):null;const applied=!hit&&(truth!==false);if(applied)hit=true;return {truth,applied,i}})};
 const lines=(ladder,describe)=>{const words=E.ladderLines(ladder,describe,extra),info=rungs(ladder);return words.map((text,i)=>({text,truth:info[i]?.truth??null,applied:!!info[i]?.applied}))};
 const sections=def.facets?def.facets.map((fc,i)=>({heading:fc.heading,lines:lines(e.ladders[i],o=>fc.describe(o))})):[{heading:e.parts===2?(s.part?'Second number':'First number'):null,lines:lines(e.ladders[s.part],o=>def.describe(o))}];
 const holders=v.players.filter(pl=>v.pages[pl.id].some(pg=>pg.kind==='manual'&&!pg.decoy&&pg.element===e.id)).map(pl=>pl.name);
 const strikes=run.events.filter(x=>x.kind==='strike').map(x=>({who:playerName(v,x.playerId),reason:x.reason,element:x.element?ELEMENTS[elementOf(run,x.element).type].title+' (slot '+elementOf(run,x.element).slot.n+')':null,expected:x.expected?stepLabel(elementOf(run,x.expected.element),x.expected.part)+' (step '+x.expected.n+')':null}));
 return {n:run.step+1,title:def.title,slot:e.slot.n,part:e.parts===2?(s.part?'second number':'first number'):null,brand:f.brandName,model:f.model,
  operators:e.operators.map(id=>playerName(v,id)),holders,sections,answer:answerText(e,s.part),strikes};
}
function myElements(run,playerId){
 const left=run.vault.steps.slice(run.step);
 return run.vault.elements.filter(e=>e.operators.includes(playerId)).map(e=>({id:e.id,nextPart:e.parts===2?(left.find(x=>x.el===e.id)?.part??null):null,type:e.type,title:ELEMENTS[e.type].title,slot:e.slot,state:structuredClone(run.pub[e.id]),cracked:run.crackedElements.includes(e.id),partner:e.operators.length>1?e.operators.find(id=>id!==playerId):null}));
}
// Kids' hints: first which phone holds the page for their current job, then the answer itself.
function hint(run,playerId,level=1){
 const s=currentStep(run);if(!s)return null;
 const e=elementOf(run,s.el);if(!e.operators.includes(playerId))return {kind:'wait',text:'Your job is not next. Help someone else read their page!'};
 run.stats[playerId].hints++;
 const holders=run.vault.players.filter(p=>run.vault.pages[p.id].some(pg=>pg.kind==='manual'&&!pg.decoy&&pg.element===e.id)).map(p=>p.name);
 if(level<2)return {kind:'page',element:e.id,text:'It\u2019s your turn! '+holders.join(' or ')+' has the page for your '+ELEMENTS[e.type].title.toLowerCase()+'.'};
 const a=e.answers[s.part];
 return {kind:'answer',element:e.id,answer:e.type==='button'?null:structuredClone(a),text:'Look for the glowing option.'};
}

module.exports={explain,assignRoles,generate,verify,createRun,act,tick,payout,publicDoor,playerPages,myElements,hint,seededRng,layout,
 DIFFICULTY,ELEMENT_COUNT,TIMER_SECONDS,MAX_STRIKES,BAG_PENCE,VAULT_BONUS_PENCE,TIME_BONUS_PENCE,LOOK_ALIKE};
