'use strict';
// Private production questions are read only on the server, for gameplay and local voice preparation.
const fs=require('node:fs'),E=require('./sheep-engine');
function loadPrivateSheep(filename){
 if(!filename)return null;
 const extra=require('node:path').join(require('node:path').dirname(filename),'sheep-extra-packs.json'),files=[filename,...(require('node:path').basename(filename)==='sheep-private-packs.json'?[extra]:[])].filter(f=>fs.existsSync(f));if(!files.length)return null;
 const bad=()=>{throw Object.assign(Error('The private Sheep pack is invalid. Check the installed file before playing.'),{status:400});};
 let data;try{const inputs=files.map(f=>JSON.parse(fs.readFileSync(f,'utf8')));if(inputs.some(d=>d.version!==1||!Array.isArray(d.packs)||!d.packs.length))bad();data={version:1,packs:inputs.flatMap((d,i)=>d.packs.map(p=>({...p,supplement:files[i]===extra})))};}catch{bad();}
 if(data.version!==1||!Array.isArray(data.packs)||!data.packs.length)bad();
 const seenIds=new Set(),seenPrompts=new Set(),packIds=new Set(),all=[];
 for(const p of data.packs){
  if(!p||typeof p.id!=='string'||!/^[a-z][a-z0-9-]{1,40}$/.test(p.id)||packIds.has(p.id)||typeof p.label!=='string'||!p.label.trim()||p.label.length>60||!Array.isArray(p.questions))bad();
  packIds.add(p.id);
  const ownPrompts=new Set();
  for(const q of p.questions){
   if(!q||typeof q.id!=='string'||!/^[a-z0-9-]{1,80}$/.test(q.id)||seenIds.has(q.id)||typeof q.prompt!=='string'||!E.normal(q.prompt)||q.prompt.length>180||ownPrompts.has(E.normal(q.prompt))||(!p.supplement&&seenPrompts.has(E.normal(q.prompt)))||!['open','choice','pick','room'].includes(q.type)||!Array.isArray(q.answers)||(q.type==='room'?q.answers.length!==0:q.answers.length<2)||q.answers.length>40||q.type==='choice'&&(![2,3].includes(q.answers.length)||!(/^(Would you rather|If you |Which )/i.test(q.prompt)))||q.type==='pick'&&(q.answers.length<4||q.answers.length>8))bad();
   seenIds.add(q.id);ownPrompts.add(E.normal(q.prompt));const already=seenPrompts.has(E.normal(q.prompt));
   const aliases=new Set();
   for(const a of q.answers){
    if(!a||typeof a.label!=='string'||!E.normal(a.label)||a.label.length>100||!Array.isArray(a.aliases)||a.aliases.length>100)bad();
    for(const v of [a.label,...a.aliases]){if(typeof v!=='string'||!E.normal(v)||v.length>100||aliases.has(E.normal(v)))bad();aliases.add(E.normal(v));}
   }
   if(!already){seenPrompts.add(E.normal(q.prompt));all.push(q);}
  }
 }
 const pools={open:all.filter(q=>q.type==='open'),binary:all.filter(q=>q.type==='choice'&&q.answers.length===2),multi:all.filter(q=>q.type==='choice'&&q.answers.length===3),pick:all.filter(q=>q.type==='pick'),room:all.filter(q=>q.type==='room')};
 if(pools.open.length<8||!pools.binary.length||!pools.multi.length)bad();
 return {all,pools,label:data.packs.length===1?data.packs[0].label:'Mixed private packs'};
}
// Unused questions come first in each pool, so a family sees the whole pack before repeats.
function preparePrivateSheep(filename,usageFile=null,rng=Math.random,{race=false}={}){
 const loaded=loadPrivateSheep(filename);if(!loaded)return null;
 const {pools,label}=loaded,kinds=Object.keys(pools);
 const used=Object.fromEntries(kinds.map(k=>[k,[]]));
 if(usageFile&&fs.existsSync(usageFile)){try{const old=JSON.parse(fs.readFileSync(usageFile,'utf8'));for(const k of kinds)if(Array.isArray(old[k]))used[k]=old[k].filter(id=>typeof id==='string');}catch{throw Object.assign(Error('The Sheep question rotation file could not be read. Preserve it and check the file.'),{status:400});}}
 const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.min(i,Math.floor(rng()*(i+1)));[a[i],a[j]]=[a[j],a[i]];}return a;};
 const ordered={},taken={};
 for(const k of kinds){const valid=new Set(pools[k].map(q=>q.id));taken[k]=new Set(used[k].filter(id=>valid.has(id)));if(taken[k].size>=pools[k].length)taken[k].clear();ordered[k]=[...shuffle(pools[k].filter(q=>!taken[k].has(q.id))),...shuffle(pools[k].filter(q=>taken[k].has(q.id)))];}
 const {questions,kinds:roundKinds}=E.plan(ordered,{race,rng});
 const next={};
 for(const k of kinds){const ids=new Set(taken[k]);for(const q of questions)if(pools[k].some(x=>x.id===q.id))ids.add(q.id);next[k]=[...ids];}
 return {questions,kinds:roundKinds,label,commit(){if(usageFile){fs.writeFileSync(usageFile+'.tmp',JSON.stringify(next));fs.renameSync(usageFile+'.tmp',usageFile);}}};
}
// Stable content IDs and exact text retain previously generated audio.
function sheepVoiceContent(questions){
 const seen=new Set(),lines=[],hash=require('node:crypto').createHash;
 function add(text,kind){if(seen.has(text))return;seen.add(text);lines.push({id:'content-'+hash('sha256').update(text).digest('hex').slice(0,20),slot:1,text,kind});}
 for(const q of questions)add(q.prompt,'question');
 for(const q of questions)if(q.type==='choice'||q.type==='pick')for(const a of q.answers)add(a.label,'answer');
 return lines;
}
module.exports={preparePrivateSheep,loadPrivateSheep,sheepVoiceContent};
