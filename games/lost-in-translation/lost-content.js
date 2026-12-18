'use strict';
const fs=require('node:fs'),path=require('node:path');
const norm=s=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
const demo=Object.freeze([
 {id:'demo-1',category:'Everyday',clue:'Ache Wick Cup Puff Tea',answer:'A quick cup of tea',difficulty:1},
 {id:'demo-2',category:'Sayings',clue:'Fee Ling Hun Duh Thee Whether',answer:'Feeling under the weather',difficulty:2},
 {id:'demo-3',category:'Everyday',clue:'Lettuce Go Two Thy Shops',answer:'Let us go to the shops',difficulty:1},
 {id:'demo-4',category:'Sayings',clue:'All Fur Wun Anne Wun Fur All',answer:'All for one and one for all',difficulty:1},
 {id:'demo-5',category:'Everyday',clue:'Witch Weighs Thee Stay Shun',answer:'Which way is the station?',difficulty:2},
 {id:'demo-6',category:'Sayings',clue:'Knot My Cup Puff Tea',answer:'Not my cup of tea',difficulty:1}
]);
function validate(data){
 if(data?.version!==1||!Array.isArray(data.packs)||!data.packs.length)throw Error('Invalid translation pack.');
 const ids=new Set(),answers=new Set(),clues=new Set(),packs=new Set();
 for(const p of data.packs){
  if(!/^[a-z][a-z0-9-]{1,30}$/.test(p.id)||p.id==='demo'||packs.has(p.id)||typeof p.label!=='string'||p.label.length>50||typeof p.adult!=='boolean'||!Array.isArray(p.cards)||p.cards.length<12)throw Error('Invalid translation pack metadata.');
  packs.add(p.id);
  for(const c of p.cards){
   const validText=(v,n)=>typeof v==='string'&&v.trim()===v&&v.length>2&&v.length<=n;
   if(!/^[a-z0-9-]{1,60}$/.test(c.id)||ids.has(c.id)||!validText(c.clue,100)||!validText(c.answer,100)||!validText(c.category,35)||![1,2,3].includes(c.difficulty)||norm(c.clue)===norm(c.answer)||answers.has(norm(c.answer))||clues.has(norm(c.clue)))throw Error('Invalid or duplicate puzzle ID: '+String(c.id).slice(0,60));
   ids.add(c.id);answers.add(norm(c.answer));clues.add(norm(c.clue));
  }
 }
 return data.packs;
}
function load(filename){if(!filename||!fs.existsSync(filename))return [];return validate(JSON.parse(fs.readFileSync(filename,'utf8').replace(/^\uFEFF/,'')));}
function createDeck(packs=[],usageFile=null,rng=Math.random){
 let used=new Set();
 if(usageFile&&fs.existsSync(usageFile)){try{const d=JSON.parse(fs.readFileSync(usageFile,'utf8'));if(Array.isArray(d))used=new Set(d.filter(x=>typeof x==='string'));}catch{}}
 const summary=()=>[{id:'demo',label:'Demo · repeatable test cards',adult:false,count:demo.length},...packs.map(p=>({id:p.id,label:p.label,adult:p.adult,count:p.cards.length}))];
 function open(id,difficulty='mixed'){
  const pack=id==='demo'?{id:'demo',cards:demo,adult:false}:packs.find(p=>p.id===id);
  if(!pack)throw Error('Install the selected private puzzle pack first.');
  const pool=pack.cards.filter(c=>difficulty==='mixed'||c.difficulty===Number(difficulty));
  if(!pool.length)throw Error('No cards at that difficulty.');
  const matchDrawn=new Set();
  return {draw(){
   let available=pool.filter(c=>!used.has(c.id)&&!matchDrawn.has(c.id));
   if(!available.length){
    available=pool.filter(c=>!matchDrawn.has(c.id));
    if(!available.length){if(id!=='demo')return null;matchDrawn.clear();available=pool.slice();}
    for(const c of pool)used.delete(c.id);
   }
   const card=available[Math.min(available.length-1,Math.max(0,Math.floor(rng()*available.length)))];
   matchDrawn.add(card.id);
   if(id!=='demo'){
    const next=new Set(used);next.add(card.id);
    if(usageFile){fs.mkdirSync(path.dirname(usageFile),{recursive:true});fs.writeFileSync(usageFile+'.tmp',JSON.stringify([...next]),{mode:0o600});fs.renameSync(usageFile+'.tmp',usageFile);}
    used=next;
   }
   return {...card};
  },adult:pack.adult};
 }
 return {summary,open};
}
module.exports={demo,validate,load,createDeck};
