'use strict';
// Vault Heist 0.1 — puzzle element library (design agreed with Phil, 20 December 2026).
// Every element reads facts that only the TV shows (serial plate, lamp board, where things sit on the door, who is
// playing) through a short "if … otherwise if … otherwise" ladder printed on a manual page. The first rung that is
// true gives the answer, so a manual is only useful together with the door — and the door is only useful with the
// right manual. Elements are pure data + functions: no timers or networking live here.

const WIRE_COLOURS=Object.freeze(['red','blue','yellow','green','white','black']);
const LAMP_COLOURS=Object.freeze(['red','blue','yellow','green','pink','white']);
const BUTTON_COLOURS=Object.freeze(['red','blue','yellow','white']);
const BUTTON_LABELS=Object.freeze(['PRESS','HOLD','ABORT','OPEN']);
const SYMBOLS=Object.freeze(['moon','star','triangle','diamond','sun','club','cross','dot','flower','heart','bolt','crown']);
const SYMBOL_GLYPH=Object.freeze({moon:'☾',star:'✦',triangle:'▲',diamond:'◆',sun:'☀',club:'♣',cross:'✚',dot:'●',flower:'✿',heart:'♥',bolt:'⚡',crown:'♛'});
const ORDINAL=['first','second','third','fourth','fifth','sixth'];
const SERIAL_LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O: they look like 1 and 0 on a TV
const VOWELS=new Set(['A','E','U']);

const pick=(rng,a)=>a[Math.floor(rng()*a.length)];
const shuffle=(rng,a)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const sample=(rng,a,n)=>shuffle(rng,a).slice(0,n);
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);

// ---------- facts shown on the TV ----------
function makeSerial(rng){
 for(;;){
  const chars=Array.from({length:6},()=>rng()<.45?String(Math.floor(rng()*10)):pick(rng,SERIAL_LETTERS));
  const digits=chars.filter(c=>/\d/.test(c)).length;
  if(digits>=2&&digits<=4)return chars.slice(0,3).join('')+'-'+chars.slice(3).join('');
 }
}
const serialChars=f=>f.serial.replace('-','').split('');
const serialDigits=f=>serialChars(f).filter(c=>/\d/.test(c)).map(Number);
const litLamps=f=>f.lamps.filter(Boolean).length;
const darkLamps=f=>f.lamps.filter(x=>!x).length;
function makeLamps(rng){
 const n=6+Math.floor(rng()*2),dark=1+Math.floor(rng()*3);
 const lamps=Array.from({length:n},()=>pick(rng,LAMP_COLOURS));
 for(const i of sample(rng,[...lamps.keys()],dark))lamps[i]=null;
 return lamps;
}

// ---------- shared conditions (rungs) ----------
// Each condition is a sentence and a test over the vault facts and this element's public parameters.
const CONDITIONS=[
 {id:'serial-vowel',text:()=>'the serial contains a vowel (A, E or U)',test:f=>serialChars(f).some(c=>VOWELS.has(c))},
 {id:'serial-ends-number',text:()=>'the serial ends in a number',test:f=>/\d$/.test(f.serial)},
 {id:'serial-first-digit-odd',text:()=>'the first digit in the serial is odd',test:f=>serialDigits(f)[0]%2===1},
 {id:'serial-more-letters',text:()=>'the serial has more letters than digits',test:f=>serialDigits(f).length<3},
 {id:'two-dark',text:()=>'two or more lamps are dark',test:f=>darkLamps(f)>=2},
 {id:'lamp-colour',make:rng=>({colour:pick(rng,LAMP_COLOURS)}),text:a=>'a '+a.colour+' lamp is lit',test:(f,p,a)=>f.lamps.includes(a.colour)},
 {id:'no-lamp-colour',make:rng=>({colour:pick(rng,LAMP_COLOURS)}),text:a=>'no '+a.colour+' lamp is lit',test:(f,p,a)=>!f.lamps.includes(a.colour)},
 {id:'many-lit',text:()=>'more than 4 lamps are lit',test:f=>litLamps(f)>4},
 {id:'big-team',text:()=>'there are more than 4 players',test:f=>f.players.length>4},
 {id:'name-letter',make:(rng,f)=>({letter:pick(rng,f.players.map(p=>p.name.trim().charAt(0).toUpperCase()).filter(c=>/[A-Z]/.test(c)).concat(['M','S','J']))}),text:a=>'a player\u2019s name starts with '+a.letter,test:(f,p,a)=>f.players.some(x=>x.name.trim().toUpperCase().startsWith(a.letter))},
 {id:'top-row',text:()=>'this element is on the top row of the door',test:(f,p)=>p.slot.row===0},
 {id:'bottom-row',text:()=>'this element is on the bottom row of the door',test:(f,p)=>p.slot.row===2},
 {id:'wide-slot',text:()=>'this element takes up a wide slot',test:(f,p)=>p.slot.w===2}
];
const CONDITION=Object.fromEntries(CONDITIONS.map(c=>[c.id,c]));
function makeCondition(rng,f,extra=[]){
 const c=pick(rng,CONDITIONS.concat(extra));
 return {id:c.id,args:c.make?c.make(rng,f):{},local:extra.includes(c)?c:null};
}
const conditionDef=(cond,extra=[])=>cond.local||CONDITION[cond.id]||extra.find(x=>x.id===cond.id);
function conditionText(cond,extra=[]){return conditionDef(cond,extra).text(cond.args)}
function conditionTrue(cond,f,p,extra=[]){return !!conditionDef(cond,extra).test(f,p,cond.args)}

// Two conditions share a subject when one is the other's opposite or they read the same fact.
function conditionSubject(c){const id=c.id.replace(/^no-lamp-colour$/,'lamp-colour').replace(/^door-lacks$/,'door-has');const a=c.args||{};return id+':'+(a.colour||a.type||a.letter||'')+(a.n?':'+a.n:'')}
// Very small outcome pools (two choices) can only make one-rung ladders.
function makeLadderFallback(rng,f,p,{rungs,extra,outcome}){return rungs>1?makeLadder(rng,f,p,{rungs:rungs-1,extra,outcome}):[{outcome:outcome(rng)}]}
// A ladder is [{cond,outcome}, …, {outcome}] — the final rung has no condition ("otherwise").
function makeLadder(rng,f,p,{rungs=2,extra=[],outcome}){
 // Playtest fix (Phil, 20 December): every rung gives a different outcome ("if X, no pattern; otherwise no pattern"
 // read as broken), and no two rungs test the same thing ("a white lamp is lit … otherwise if no white lamp is lit").
 // Family playtest (20 Dec): "the top one always seemed right". Pick which line will apply first (any rung or the
 // final "Otherwise", evenly), then choose conditions so the earlier ones are false on this door and that one is true.
 const subjects=new Set(),outcomes=new Set(),out=[];
 const target=Math.floor(rng()*(rungs+1));
 const fresh=()=>{for(let t=0;t<40;t++){const o=outcome(rng),k=JSON.stringify(o);if(!outcomes.has(k)){outcomes.add(k);return o}}return null};
 for(let guard=0;out.length<rungs&&guard<600;guard++){const c=makeCondition(rng,f,extra);const key=conditionSubject(c);if(subjects.has(key))continue;
  const i=out.length,want=i<target?false:i===target?true:null;if(want!==null&&guard<500&&conditionTrue(c,f,p,extra)!==want)continue;
  const o=fresh();if(o===null)break;subjects.add(key);out.push({cond:{id:c.id,args:c.args},outcome:o})}
 const last=fresh();
 if(last===null||out.length<rungs)return makeLadderFallback(rng,f,p,{rungs,extra,outcome});
 out.push({outcome:last});
 return out;
}
function ladderOutcome(ladder,f,p,extra=[]){for(const r of ladder)if(!r.cond||conditionTrue(r.cond,f,p,extra))return r.outcome;return null}
function ladderLines(ladder,describe,extra=[]){
 if(ladder.length===1)return [cap(describe(ladder[0].outcome))+'.']; // nothing to decide: just do it
 return ladder.map((r,i)=>r.cond?(i?'Otherwise, if ':'If ')+conditionText(r.cond,extra)+', '+describe(r.outcome)+'.':'Otherwise, '+describe(r.outcome)+'.');
}

// Number sources used by the dial and keypad ("turn the dial to the number of lit lamps").
const DIGIT_SOURCES=[
 {id:'lit',text:'the number of lit lamps',value:f=>litLamps(f)%10},
 {id:'dark',text:'the number of dark lamps',value:f=>darkLamps(f)%10},
 {id:'serial1',text:'the first digit in the serial (skip the letters)',value:f=>serialDigits(f)[0]},
 {id:'serial2',text:'the second digit in the serial (skip the letters)',value:f=>serialDigits(f)[1]},
 {id:'serialLast',text:'the last digit in the serial',value:f=>serialDigits(f).at(-1)},
 {id:'players',text:'the number of players',value:f=>f.players.length%10},
 {id:'elements',text:'the number of puzzles on the door (not counting the lamp board)',value:f=>f.elementCount%10}
];
const DIGIT=Object.fromEntries(DIGIT_SOURCES.map(d=>[d.id,d]));

// ---------- element definitions ----------
// make(rng,f,slot) → public params (what the TV and the operator see)
// ladders(rng,f,p,ctx) → one ladder per part
// answer(outcome,f,p,ctx) → the expected value for a part, or null if this outcome is impossible on this door
// describe(outcome) → manual wording; check(expected,value,ctx) → correct?
const ELEMENTS={
 wires:{
  title:'Wires',verb:'cut a wire',parts:1,operators:1,
  extra:[
   {id:'many-wires',text:()=>'there are more than 4 wires',test:(f,p)=>p.wires.length>4},
   {id:'no-yellow',text:()=>'there is no yellow wire',test:(f,p)=>!p.wires.includes('yellow')},
   {id:'last-white',text:()=>'the last wire is white',test:(f,p)=>p.wires.at(-1)==='white'}
  ],
  make(rng){const n=3+Math.floor(rng()*4);return {wires:Array.from({length:n},()=>pick(rng,WIRE_COLOURS)),cut:[]}},
  outcome(rng){const r=rng();return r<.4?{kind:'nth',n:Math.floor(rng()*3)}:r<.7?{kind:'last',colour:pick(rng,WIRE_COLOURS)}:{kind:'first',colour:pick(rng,WIRE_COLOURS)}},
  answer(o,f,p){if(o.kind==='nth')return o.n<p.wires.length?o.n:null;const i=o.kind==='last'?p.wires.lastIndexOf(o.colour):p.wires.indexOf(o.colour);return i<0?null:i},
  describe(o){return o.kind==='nth'?'cut the '+ORDINAL[o.n]+' wire':'cut the '+o.kind+' '+o.colour+' wire'},
  check:(e,v)=>Number.isInteger(v)&&v===e,
  publicValue:v=>v
 },
 symbols:{
  title:'Symbol grid',verb:'press a square',parts:1,operators:1,
  make(rng){return {grid:sample(rng,SYMBOLS,9),pressed:null}},
  outcomeFor:p=>rng=>({symbol:pick(rng,p.grid)}),
  answer(o,f,p){return p.grid.includes(o.symbol)?o.symbol:null},
  describe(o){return 'press the '+o.symbol+' ('+SYMBOL_GLYPH[o.symbol]+')'},
  check:(e,v)=>v===e
 },
 button:{
  title:'Big button',verb:'press the button',parts:1,operators:1,timed:true,
  extra:[
   {id:'button-colour',make:rng=>({colour:pick(rng,BUTTON_COLOURS)}),text:a=>'the button is '+a.colour,test:(f,p,a)=>p.colour===a.colour},
   {id:'button-label',make:rng=>({label:pick(rng,BUTTON_LABELS)}),text:a=>'the button says '+a.label,test:(f,p,a)=>p.label===a.label}
  ],
  make(rng){return {colour:pick(rng,BUTTON_COLOURS),label:pick(rng,BUTTON_LABELS),pressed:false}},
  outcome(rng){return rng()<.35?{kind:'now'}:{kind:'after',secs:pick(rng,[3,5,7])}},
  answer(o,f,p,ctx){return o.kind==='after'&&ctx.stepIndex===0?null:o},
  describe(o){return o.kind==='now'?'press it straight away':'press it exactly '+o.secs+' seconds after the step before it is finished'},
  // value = {at: server time of the press}; ctx = {prevDoneAt, tolerance}
  check(e,v,ctx){if(e.kind==='now')return true;return typeof v?.at==='number'&&Math.abs(v.at-(ctx.prevDoneAt+e.secs*1000))<=ctx.tolerance}
 },
 dial:{
  title:'Dial',verb:'turn the dial',parts:2,operators:1,
  make(rng){return {position:Math.floor(rng()*10)}},
  outcome(rng){return {source:pick(rng,DIGIT_SOURCES).id}},
  answer(o,f){const v=DIGIT[o.source].value(f);return Number.isInteger(v)?v:null},
  describe(o){return 'turn the dial to '+DIGIT[o.source].text},
  check:(e,v)=>v===e
 },
 keypad:{
  title:'Keypad',verb:'enter a code',parts:1,operators:1,
  make(){return {entered:''}},
  // A code of four digits from four sources. "dial1" reads the dial's first answer, so the keypad depends on the dial.
  outcomeFor:(p,f,ctx)=>rng=>{const pool=DIGIT_SOURCES.map(d=>d.id).filter(id=>DIGIT[id].value(f)!==undefined);if(ctx.hasDial)pool.push('dial1');return {sources:sample(rng,pool,4)}},
  answer(o,f,p,ctx){const d=o.sources.map(s=>s==='dial1'?ctx.dial1:DIGIT[s].value(f));return d.every(Number.isInteger)?d.join(''):null},
  describe(o){return 'enter '+o.sources.map(s=>s==='dial1'?'the dial\u2019s first number':DIGIT[s].text).join(', then ')},
  check:(e,v)=>String(v)===e,
  uses:o=>o.sources.includes('dial1')?['dial1']:[]
 },
 switches:{
  title:'Switch bank',verb:'set the switches',parts:1,operators:1,
  extra:[{id:'many-switches',text:()=>'there are more than 4 switches',test:(f,p)=>p.switches.length>4}],
  // Variant: a bank of 4, 5 or 6 switches.
  make(rng){const n=4+Math.floor(rng()*3);return {switches:Array.from({length:n},()=>rng()<.5)}},
  outcomeFor:p=>rng=>({pattern:Array.from({length:p.switches.length},()=>rng()<.5)}),
  answer(o,f,p){return o.pattern.length===p.switches.length?o.pattern.slice():null},
  describe(o){return 'set the switches to '+o.pattern.map(x=>x?'up':'down').join(', ')},
  check:(e,v)=>Array.isArray(v)&&v.length===e.length&&v.every((x,i)=>!!x===e[i])
 },
 handles:{
  title:'Twin handles',verb:'hold a handle',parts:1,operators:2,minPlayers:3,
  make(){return {holding:[]}},
  outcome(rng){return {secs:pick(rng,[3,4,5])}},
  answer(o){return o},
  describe(o){return 'both handle holders hold together for '+o.secs+' seconds'},
  check:()=>true
 }
};
// ---- pass 3 elements (20 December): key ring, colour pads, Bloobie lock ----
const KEY_COLOURS=Object.freeze(['gold','silver','copper','black']);
const KEY_SHAPES=Object.freeze(['round','square','triangle','star']);
const PAD_COLOURS=Object.freeze(['red','blue','yellow','green','purple','orange']);
const BLOOBIE_COLOURS=Object.freeze(['purple','pink','green','blue','orange','black']);
const BLOOBIE_PATTERNS=Object.freeze(['plain','spots','stripes']);
const BLOOBIE_FACES=Object.freeze(['happy','grumpy','surprised','sleepy']);
// Door-reading rungs ("if slot 2 is the wires"). They need facts.door = [{n,type}], set by the generator.
const typeTitle=t=>ELEMENTS[t]?ELEMENTS[t].title.toLowerCase():t;
const DOOR_CONDITIONS=[
 {id:'slot-type',make:(rng,f)=>{const d=pick(rng,f.door||[{n:1,type:'wires'}]);return {n:d.n,type:rng()<.55?d.type:pick(rng,CORE_TYPES)}},text:a=>'slot '+a.n+' is the '+typeTitle(a.type),test:(f,p,a)=>(f.door||[]).some(d=>d.n===a.n&&d.type===a.type)},
 {id:'door-has',make:rng=>({type:pick(rng,CORE_TYPES)}),text:a=>'the door has a '+typeTitle(a.type),test:(f,p,a)=>(f.door||[]).some(d=>d.type===a.type)},
 {id:'door-lacks',make:rng=>({type:pick(rng,CORE_TYPES)}),text:a=>'the door has no '+typeTitle(a.type),test:(f,p,a)=>!(f.door||[]).some(d=>d.type===a.type)}
];
Object.assign(ELEMENTS,{
 keyring:{
  title:'Key ring',verb:'turn a key',parts:1,operators:1,
  extra:DOOR_CONDITIONS.slice(0,2),
  // Variant: a ring of 3 or 4 keys, every colour and head shape different.
  make(rng){const n=3+Math.floor(rng()*2),colours=sample(rng,KEY_COLOURS,n),shapes=sample(rng,KEY_SHAPES,n);return {keys:colours.map((c,i)=>({colour:c,shape:shapes[i]})),turned:null}},
  outcomeFor:p=>rng=>{const k=pick(rng,p.keys);return rng()<.5?{kind:'colour',colour:k.colour}:{kind:'shape',shape:k.shape}},
  answer(o,f,p){const i=p.keys.findIndex(k=>o.kind==='colour'?k.colour===o.colour:k.shape===o.shape);return i<0?null:i},
  describe(o){return o.kind==='colour'?'turn the '+o.colour+' key':'turn the key with the '+o.shape+' head'},
  check:(e,v)=>v===e
 },
 colours:{
  title:'Colour pads',verb:'tap a colour sequence',parts:1,operators:1,
  extra:[{id:'pads-red-first',text:()=>'the top-left pad is red',test:(f,p)=>p.pads[0]==='red'}],
  // Variant: four pads or six pads.
  make(rng){return {pads:sample(rng,PAD_COLOURS,rng()<.5?4:6),entered:[]}},
  outcomeFor:p=>rng=>{const n=3+Math.floor(rng()*2);return {seq:Array.from({length:n},()=>pick(rng,p.pads))}},
  answer(o,f,p){return o.seq.every(c=>p.pads.includes(c))?o.seq.slice():null},
  describe(o){return 'tap '+o.seq.join(', ')},
  check:(e,v)=>Array.isArray(v)&&v.length===e.length&&v.every((x,i)=>x===e[i])
 },
 bloobie:{
  title:'Bloobie lock',verb:'dress the Bloobie',parts:1,operators:1,
  extra:DOOR_CONDITIONS,
  // Three short ladders, one per look, combined into one answer: {colour, pattern, face}.
  facets:[
   {key:'colour',heading:'Colour',outcome:rng=>pick(rng,BLOOBIE_COLOURS),describe:o=>'make the Bloobie '+o},
   {key:'pattern',heading:'Pattern',outcome:rng=>pick(rng,BLOOBIE_PATTERNS),describe:o=>o==='plain'?'give it no pattern':'give it white '+o},
   {key:'face',heading:'Face',outcome:rng=>pick(rng,BLOOBIE_FACES),describe:o=>'give it a '+o+' face'}
  ],
  make(rng){return {colour:pick(rng,BLOOBIE_COLOURS),pattern:'plain',face:'happy'}},
  outcome(){return null},
  answer(o){return o},
  describe(o){return String(o)},
  check:(e,v)=>!!v&&v.colour===e.colour&&v.pattern===e.pattern&&v.face===e.face
 }
});
const CORE_TYPES=Object.freeze(['wires','symbols','button','dial','keypad','switches','handles','keyring','colours','bloobie']);
// Crew roles (Phil, 20 December). Each lock belongs to one specialism; the Researcher carries the paperwork.
const ROLES=Object.freeze({
 electronics:{title:'Electronics',icon:'⚡',blurb:'Wires, switches and keypads.'},
 tech:{title:'Tech',icon:'⚙️',blurb:'Dials, keys and handles.'},
 thinker:{title:'Thinker',icon:'🧠',blurb:'Timing, symbols, colours and the Bloobie.'},
 researcher:{title:'Researcher',icon:'📚',blurb:'Carries the most blueprint pages. Reads them out.'}
});
const ROLE_OF=Object.freeze({wires:'electronics',switches:'electronics',keypad:'electronics',dial:'tech',keyring:'tech',handles:'tech',button:'thinker',symbols:'thinker',colours:'thinker',bloobie:'thinker'});
// Vault brands: the door plate and every manual page carry brand + model. Fakes use another brand or model.
const BRANDS=Object.freeze([
 {id:'sentinel',name:'Sentinel',trim:'#e8743b'},
 {id:'ironclad',name:'Ironclad',trim:'#9aa7b4'},
 {id:'blackstone',name:'Blackstone',trim:'#4b5a7c'},
 {id:'kessler',name:'Kessler & Vane',trim:'#c9a24a'},
 {id:'aurum',name:'Aurum',trim:'#e0b84f'}
]);

module.exports={ELEMENTS,CORE_TYPES,ROLES,ROLE_OF,BRANDS,KEY_COLOURS,KEY_SHAPES,PAD_COLOURS,BLOOBIE_COLOURS,BLOOBIE_PATTERNS,BLOOBIE_FACES,DOOR_CONDITIONS,CONDITIONS,DIGIT_SOURCES,DIGIT,WIRE_COLOURS,LAMP_COLOURS,BUTTON_COLOURS,BUTTON_LABELS,SYMBOLS,SYMBOL_GLYPH,SERIAL_LETTERS,
 pick,shuffle,sample,cap,conditionSubject,makeSerial,makeLamps,serialDigits,litLamps,darkLamps,makeLadder,ladderOutcome,ladderLines,conditionTrue};
