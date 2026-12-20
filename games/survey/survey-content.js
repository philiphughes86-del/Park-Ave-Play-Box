'use strict';
// Production question data is never committed or served as a static asset.
const fs=require('node:fs');
const path=require('node:path');
const norm=s=>String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
function loadSurveyPacks(filename=path.join(__dirname,'../..','survey-private-packs.json')){
 if(!fs.existsSync(filename))return null;
 const data=JSON.parse(fs.readFileSync(filename,'utf8'));
 if(data.version!==1||!Array.isArray(data.packs)||!data.packs.length)throw Error('Invalid private Survey Says pack format');
 const ids=new Set(),packIds=new Set(),questions=new Set();
 for(const p of data.packs){
  if(!/^[a-z][a-z0-9-]{1,24}$/.test(p.id)||packIds.has(p.id)||typeof p.label!=='string'||p.label.length>60)throw Error('Invalid pack ID/label');
  packIds.add(p.id);
  for(const [kind,min,max] of [['main',5,10],['finale',4,8]]){
   if(!Array.isArray(p[kind])||p[kind].length<(kind==='main'?8:5))throw Error('Private pack has insufficient '+kind+' questions: '+p.id);
   for(const q of p[kind]){
    if(typeof q.id!=='string'||ids.has(q.id)||typeof q.q!=='string'||q.q.length>180||!norm(q.q)||questions.has(norm(q.q))||!Array.isArray(q.a)||q.a.length<min||q.a.length>max)throw Error('Invalid/duplicate question: '+q.id);
    ids.add(q.id);questions.add(norm(q.q));
    let total=0,prev=Infinity,aliases=new Set();
    for(const a of q.a){
     if(!Array.isArray(a)||typeof a[0]!=='string'||!norm(a[0])||a[0].length>60||!Number.isInteger(a[1])||a[1]<1||a[1]>prev||typeof a[2]!=='string')throw Error('Invalid answer in '+q.id);
     total+=a[1];prev=a[1];
     for(const key of new Set([a[0],...a[2].split('|')].map(norm).filter(Boolean))){if(aliases.has(key))throw Error('Ambiguous alias in '+q.id);aliases.add(key);}
    }
    if(total!==100||q.a[0][1]===q.a[1][1])throw Error('Points must total 100 with a unique top answer: '+q.id);
   }
  }
 }
 return data.packs;
}
function createSurveyDeck(packs,usageFile=null){
 const all=packs||[];let used={main:[],finale:[]};
 if(usageFile&&fs.existsSync(usageFile)){try{let old=JSON.parse(fs.readFileSync(usageFile,'utf8'));for(const k of ['main','finale'])if(Array.isArray(old[k]))used[k]=old[k].filter(x=>typeof x==='string');}catch{}}
 // Release build (20 Dec): the demo pack is offered only when no private pack is installed (fresh installs and CI).
 const summary=()=>all.length?[...(all.length>1?[{id:'mixed',label:'All · every private pack',main:all.reduce((n,p)=>n+p.main.length,0),finale:all.reduce((n,p)=>n+p.finale.length,0)}]:[]),...all.map(p=>({id:p.id,label:p.label,main:p.main.length,finale:p.finale.length}))]:[{id:'demo',label:'Demo · repeatable test questions',main:6,finale:5}];
 const defaultId=()=>all.length>1?'mixed':all[0]?.id||'demo';
 function prepare(id,count,includeFinale=true){
  if(!id||id==='demo')return null;
  const chosen=id==='mixed'?all:all.filter(p=>p.id===id);
  if(!chosen.length)throw Object.assign(Error('That private content pack is unavailable.'),{status:400});
  let next={main:used.main.slice(),finale:used.finale.slice()};
  function pick(kind,n){
   let pool=chosen.flatMap(p=>p[kind]),selected=[],taken=new Set(next[kind]);
   if(pool.length<n)throw Error('Not enough private questions');
   while(selected.length<n){
    let available=pool.filter(q=>!taken.has(q.id)&&!selected.some(x=>x.id===q.id));
    if(!available.length){const scope=new Set(pool.map(q=>q.id));next[kind]=next[kind].filter(x=>!scope.has(x)).concat(selected.map(q=>q.id));taken=new Set(next[kind]);available=pool.filter(q=>!selected.some(x=>x.id===q.id));}
    let q=available[Math.floor(Math.random()*available.length)];selected.push(q);taken.add(q.id);next[kind].push(q.id);
   }
   return selected.map(q=>({q:q.q,a:q.a.map(a=>a.slice())}));
  }
  const main=pick('main',count),finale=includeFinale?pick('finale',5):[];
  return {main,finale,commit(){used=next;if(usageFile){fs.writeFileSync(usageFile+'.tmp',JSON.stringify(used));fs.renameSync(usageFile+'.tmp',usageFile);}}};
 }
 return {summary,prepare,defaultId};
}
module.exports={loadSurveyPacks,createSurveyDeck};
