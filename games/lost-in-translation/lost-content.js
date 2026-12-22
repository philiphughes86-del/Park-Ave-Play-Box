'use strict';
const fs=require('node:fs'),path=require('node:path');
const norm=s=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
const demo=Object.freeze([
 {id:'demo-1',category:'Everyday',clue:'Akwikk kuppuh tee',answer:'A quick cup of tea',difficulty:1},
 {id:'demo-2',category:'Sayings',clue:'Feelin undathuh wethuh',answer:'Feeling under the weather',difficulty:2},
 {id:'demo-3',category:'Everyday',clue:'Lettuss goetuh thushopps',answer:'Let us go to the shops',difficulty:1},
 {id:'demo-4',category:'Sayings',clue:'Awfa wunan wunfa awl',answer:'All for one and one for all',difficulty:1},
 {id:'demo-5',category:'Everyday',clue:'Witchwayz thuhstayshun',answer:'Which way is the station?',difficulty:2},
 {id:'demo-6',category:'Sayings',clue:'Nottmuh kuppuh tee',answer:'Not my cup of tea',difficulty:1}
]);
function validate(data){
 if(data?.version!==1||!Array.isArray(data.packs)||!data.packs.length)throw Error('Invalid translation pack.');
 const ids=new Set(),answers=new Set(),clues=new Set(),packs=new Set();
 for(const p of data.packs){
  if(!/^[a-z][a-z0-9-]{1,30}$/.test(p.id)||p.id==='demo'||packs.has(p.id)||typeof p.label!=='string'||p.label.length>50||typeof p.adult!=='boolean'||!Array.isArray(p.cards)||p.cards.length<12)throw Error('Invalid translation pack metadata.');
  packs.add(p.id);
  for(const c of p.cards){
   const validText=(v,n)=>typeof v==='string'&&v.trim()===v&&v.length>2&&v.length<=n;
   if(!/^[a-z0-9-]{1,60}$/.test(c.id)||ids.has(c.id)||!validText(c.clue,100)||!validText(c.answer,100)||!validText(c.category,35)||![1,2,3].includes(c.difficulty)||norm(c.clue)===norm(c.answer)||answers.has(norm(c.answer))||clues.has(norm(c.clue))||c.alts!==undefined&&(!Array.isArray(c.alts)||c.alts.length>6||!c.alts.every(a=>validText(a,100))))throw Error('Invalid or duplicate puzzle ID: '+String(c.id).slice(0,60));
   ids.add(c.id);answers.add(norm(c.answer));clues.add(norm(c.clue));
  }
 }
 return data.packs;
}
function load(filename){if(!filename||!fs.existsSync(filename))return [];return validate(JSON.parse(fs.readFileSync(filename,'utf8').replace(/^\uFEFF/,'')));}
function createDeck(packs=[],usageFile=null,rng=Math.random){
 let used=new Set();
 if(usageFile&&fs.existsSync(usageFile)){try{const d=JSON.parse(fs.readFileSync(usageFile,'utf8'));if(Array.isArray(d))used=new Set(d.filter(x=>typeof x==='string'));}catch{}}
 // Release build (20 Dec): the demo cards are offered only when no private pack is installed; bot practice still uses them.
 const summary=()=>packs.length?packs.map(p=>({id:p.id,label:p.label,adult:p.adult,count:p.cards.length})):[{id:'demo',label:'Demo · repeatable test cards',adult:false,count:demo.length}];
 const defaultId=()=>(packs.find(p=>!p.adult)||packs[0])?.id||'demo';
 function open(id,difficulty='mixed',saved=null){
  const pack=id==='demo'?{id:'demo',cards:demo,adult:false}:packs.find(p=>p.id===id);
  if(!pack)throw Error('Install the selected private puzzle pack first.');
  const pool=pack.cards.filter(c=>difficulty==='mixed'||c.difficulty===Number(difficulty));
  if(!pool.length)throw Error('No cards at that difficulty.');
  const ids=pool.map(c=>c.id),signature=require('node:crypto').createHash('sha256').update(JSON.stringify(pool)).digest('hex');
  if(saved&&(saved.signature!==signature||!Array.isArray(saved.drawn)||saved.drawn.some(x=>!ids.includes(x))||saved.last!==null&&!ids.includes(saved.last)))throw Error('Translation pack changed since the game was saved.');
  const drawn=new Set(saved?.drawn||[]);let last=saved?.last||null;
  return {draw(){
   let next=new Set(used),available=pool.filter(c=>!drawn.has(c.id)&&(id==='demo'||!next.has(c.id)));
   if(!available.length){
    if(drawn.size===pool.length)drawn.clear();
    // A new usage cycle only starts after all eligible cards have been used or drawn.
    for(const c of pool)next.delete(c.id);
    for(const x of drawn)next.add(x);
    available=pool.filter(c=>!drawn.has(c.id));
   }
   if(available.length>1)available=available.filter(c=>c.id!==last);
   const card=available[Math.min(available.length-1,Math.max(0,Math.floor(rng()*available.length)))];
   if(id!=='demo'){
    next.add(card.id);
    if(usageFile){fs.mkdirSync(path.dirname(usageFile),{recursive:true});fs.writeFileSync(usageFile+'.tmp',JSON.stringify([...next]),{mode:0o600});fs.renameSync(usageFile+'.tmp',usageFile);}
    used=next;
   }
   drawn.add(card.id);last=card.id;
   return {...card};
  },adult:pack.adult,checkpoint:()=>({signature,drawn:[...drawn],last})};
 }
 return {summary,open,defaultId};
}
// Showdown answers are typed on a phone, so small slips are forgiven: case, punctuation, spacing, "&"/"and",
// digits written as words, a dropped leading article, and roughly one wrong letter in eight. Optional card.alts
// lists other wordings an editor accepts. Anything further is shown on the TV as a wrong answer.
const numbers={0:'zero',1:'one',2:'two',3:'three',4:'four',5:'five',6:'six',7:'seven',8:'eight',9:'nine',10:'ten'};
function canonical(text){return String(text||'').normalize('NFKD').toLowerCase().replace(/&/g,' and ').replace(/\b(\d+)\b/g,d=>numbers[d]||d).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();}
function stripArticle(t){return t.replace(/^(a|an|the) /,'');}
function distance(a,b){if(a===b)return 0;let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const cur=[i];for(let j=1;j<=b.length;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur;}return prev[b.length];}
function matchesAnswer(text,card){
 const guess=canonical(text);if(!guess||!card)return false;
 // Retyping the nonsense clue never counts, even when its spelling happens to sit close to the answer.
 const squash=t=>canonical(t).replace(/ /g,''),g0=squash(text),clue=card.clue?squash(card.clue):'';
 if(clue&&distance(g0,clue)<=Math.min(...[card.answer,...(Array.isArray(card.alts)?card.alts:[])].map(t=>distance(g0,squash(t)))))return false;
 for(const target of [card.answer,...(Array.isArray(card.alts)?card.alts:[])]){
  const t=canonical(target);
  for(const [g,a] of [[guess,t],[stripArticle(guess),stripArticle(t)]]){const x=g.replace(/ /g,''),y=a.replace(/ /g,'');if(!y)continue;if(x===y||distance(x,y)<=Math.floor(y.length/8))return true;}
 }
 return false;
}
module.exports={demo,validate,load,createDeck,matchesAnswer,canonical};
