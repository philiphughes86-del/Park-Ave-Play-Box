'use strict';
// Household-local puzzle files. Only labels/counts and current masked puzzle cross LAN.
const fs=require('node:fs'),path=require('node:path');
const CATEGORIES=Object.freeze({"It's a saying":"A phrase","Something you do":"An activity","An object":"An everyday thing","Food and drink":"Something edible or drinkable","An animal":"A living thing","A place":"Somewhere you can go","A job":"A person at work","Nature and weather":"The natural world","Sport and games":"A pastime","Something you wear":"A personal item","A toy or game":"Something for play","At school":"School life","Films":"Screen entertainment","Songs":"Music"});
const normalize=s=>String(s).toUpperCase().replace(/[^A-Z]/g,'');
function validateFortunePacks(data){
 if(data?.version!==1||!Array.isArray(data.packs)||!data.packs.length)throw Error('Invalid Fortune Wheel private pack format.');
 const ids=new Set(),answers=new Set(),packIds=new Set();
 for(const p of data.packs){
  if(!/^[a-z][a-z0-9-]{1,24}$/.test(p.id)||['demo','mixed'].includes(p.id)||packIds.has(p.id)||typeof p.label!=='string'||!p.label.trim()||p.label.length>48)throw Error('Invalid Fortune Wheel pack ID or label.');
  packIds.add(p.id);
  for(const [kind,min] of [['main',5],['finale',1]]){
   if(!Array.isArray(p[kind])||p[kind].length<min)throw Error('Insufficient Fortune Wheel '+kind+' puzzles in '+p.id);
   for(const q of p[kind]){
    const answer=normalize(q.answer);
    if(typeof q.id!=='string'||!/^[a-z0-9-]{1,60}$/.test(q.id)||ids.has(q.id)||!Object.hasOwn(CATEGORIES,q.category)||typeof q.answer!=='string'||q.answer!==q.answer.trim()||!/^[A-Z]+(?:[A-Z '’-]*[A-Z])?$/.test(q.answer)||answer.length<3||q.answer.length>36||q.answer.split(' ').some(w=>!w||w.length>15)||answers.has(answer)||kind==='finale'&&![...answer].some(c=>!'RSTLNE'.includes(c)))throw Error('Invalid or duplicate Fortune Wheel puzzle ID: '+String(q.id).slice(0,60));
    ids.add(q.id);answers.add(answer);
   }
  }
 }
 return data.packs;
}
function loadFortunePacks(filename=path.join(__dirname,'../..','fortune-wheel-private-packs.json')){if(!fs.existsSync(filename))return [];return validateFortunePacks(JSON.parse(fs.readFileSync(filename,'utf8').replace(/^\uFEFF/,'')));}
function createFortuneDeck(packs=[],usageFile=null,rng=Math.random){
 const all=packs||[];let used={main:[],finale:[]};
 if(usageFile&&fs.existsSync(usageFile)){try{const data=JSON.parse(fs.readFileSync(usageFile,'utf8'));for(const k of ['main','finale'])if(Array.isArray(data[k]))used[k]=[...new Set(data[k].filter(x=>typeof x==='string'))];}catch{}}
 // Release build (20 Dec): the demo pack is offered only when no private pack is installed (fresh installs and CI).
 const summary=()=>all.length?all.map(p=>({id:p.id,label:p.label,main:p.main.length,finale:p.finale.length})):[{id:'demo',label:'Demo · repeatable test puzzles',main:7,finale:2}];
 const defaultId=()=>(all.find(p=>p.id==='family')||all[0])?.id||'demo';
 function prepare(id,count,includeFinale){
  if(id==='demo'||!id)return null;
  const pack=all.find(p=>p.id===id);if(!pack)throw Object.assign(Error('That private Fortune Wheel pack is not installed.'),{status:400});
  const next={main:used.main.slice(),finale:used.finale.slice()};
  const pick=(kind,n)=>{
   const pool=pack[kind],picked=[],categories=new Set(),cycle=new Set();
   while(picked.length<n){
    let available=pool.filter(q=>!next[kind].includes(q.id)&&!cycle.has(q.id));
    if(!available.length){
     if(cycle.size===pool.length){cycle.clear();categories.clear();}
     const scope=new Set(pool.map(q=>q.id));next[kind]=next[kind].filter(id=>!scope.has(id)).concat([...cycle]);
     available=pool.filter(q=>!cycle.has(q.id));
    }
    if(available.length>1&&picked.length)available=available.filter(q=>q.id!==picked.at(-1).id);
    const diverse=available.filter(q=>!categories.has(q.category));if(diverse.length)available=diverse;
    const q=available[Math.min(available.length-1,Math.floor(rng()*available.length))];picked.push(q);cycle.add(q.id);categories.add(q.category);next[kind].push(q.id);
   }
   return picked.map(q=>[q.category,q.answer]);
  };
  return {label:pack.label,id:pack.id,categories:[...new Set(pack.main.map(q=>q.category))],main:pick('main',count),finale:includeFinale?pick('finale',1)[0]:null,commit(){used=next;if(usageFile){fs.writeFileSync(usageFile+'.tmp',JSON.stringify(used),{mode:0o600});fs.renameSync(usageFile+'.tmp',usageFile);}}};
 }
 return {summary,prepare,defaultId};
}
module.exports={CATEGORIES,validateFortunePacks,loadFortunePacks,createFortuneDeck};
