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
   if(!q||typeof q.id!=='string'||!/^[a-z0-9-]{1,80}$/.test(q.id)||seenIds.has(q.id)||typeof q.prompt!=='string'||!E.normal(q.prompt)||q.prompt.length>180||ownPrompts.has(E.normal(q.prompt))||(!p.supplement&&seenPrompts.has(E.normal(q.prompt)))||!['open','choice'].includes(q.type)||!Array.isArray(q.answers)||q.answers.length<2||q.answers.length>40||q.type==='choice'&&(![2,3].includes(q.answers.length)||!(/^(Would you rather|If you |Which )/i.test(q.prompt))))bad();
   seenIds.add(q.id);ownPrompts.add(E.normal(q.prompt));const already=seenPrompts.has(E.normal(q.prompt));
   const aliases=new Set();
   for(const a of q.answers){
    if(!a||typeof a.label!=='string'||!E.normal(a.label)||a.label.length>100||!Array.isArray(a.aliases)||a.aliases.length>100)bad();
    for(const v of [a.label,...a.aliases]){if(typeof v!=='string'||!E.normal(v)||v.length>100||aliases.has(E.normal(v)))bad();aliases.add(E.normal(v));}
   }
   if(!already){seenPrompts.add(E.normal(q.prompt));all.push(q);}
  }
 }
 const pools={open:all.filter(q=>q.type==='open'),binary:all.filter(q=>q.type==='choice'&&q.answers.length===2),multi:all.filter(q=>q.type==='choice'&&q.answers.length===3)};
 if(pools.open.length<8||!pools.binary.length||!pools.multi.length)bad();
 return {all,pools,label:data.packs.length===1?data.packs[0].label:'Mixed private packs'};
}
function preparePrivateSheep(filename,usageFile=null,rng=Math.random){
 const loaded=loadPrivateSheep(filename);if(!loaded)return null;
 const {pools,label}=loaded;
 let used={open:[],binary:[],multi:[]};
 if(usageFile&&fs.existsSync(usageFile)){try{const old=JSON.parse(fs.readFileSync(usageFile,'utf8'));for(const k of Object.keys(used))if(Array.isArray(old[k]))used[k]=old[k].filter(id=>typeof id==='string');}catch{throw Object.assign(Error('The Sheep question rotation file could not be read. Preserve it and check the file.'),{status:400});}}
 const next={};
 function pick(kind,count){
  const pool=pools[kind],valid=new Set(pool.map(q=>q.id)),taken=new Set(used[kind].filter(id=>valid.has(id))),selected=[];
  while(selected.length<count){
   let available=pool.filter(q=>!taken.has(q.id)&&!selected.includes(q));
   if(!available.length){taken.clear();for(const q of selected)taken.add(q.id);available=pool.filter(q=>!taken.has(q.id));}
   const q=available[Math.min(available.length-1,Math.max(0,Math.floor(rng()*available.length)))];selected.push(q);taken.add(q.id);
  }
  next[kind]=[...taken];return selected;
 }
 const open=pick('open',8),specials=[...pick('binary',1),...pick('multi',1)];if(rng()<.5)specials.reverse();
 const questions=Array.from({length:10},(_,i)=>[2,6].includes(i)?specials.shift():open.shift());
 return {questions,label,commit(){if(usageFile){fs.writeFileSync(usageFile+'.tmp',JSON.stringify(next));fs.renameSync(usageFile+'.tmp',usageFile);}}};
}
// Stable content IDs and exact text retain previously generated audio.
function sheepVoiceContent(questions){
 const seen=new Set(),lines=[],hash=require('node:crypto').createHash;
 function add(text,kind){if(seen.has(text))return;seen.add(text);lines.push({id:'content-'+hash('sha256').update(text).digest('hex').slice(0,20),slot:1,text,kind});}
 for(const q of questions)add(q.prompt,'question');
 for(const q of questions)if(q.type==='choice')for(const a of q.answers)add(a.label,'answer');
 return lines;
}
module.exports={preparePrivateSheep,loadPrivateSheep,sheepVoiceContent};
