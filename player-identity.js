'use strict';
const fs=require('node:fs'),{randomBytes}=require('node:crypto');
const {eligible,nameKey}=require('./glory');
const boxes=require('./avatars/cosmetics').mystery;
const {childProfile}=require('./family-roles');
const id=()=>randomBytes(16).toString('hex'),secret=()=>randomBytes(24).toString('hex');
function fail(message,status=409){throw Object.assign(Error(message),{status});}
function createIdentity(file,history=[]){
 const byId=new Map(),legacy=new Map();
 if(file&&fs.existsSync(file)){
   const data=JSON.parse(fs.readFileSync(file,'utf8'));
   if(data.schema!==1||!Array.isArray(data.players)||!Array.isArray(data.legacy))throw Error('Invalid player identity store; restore the local backup.');
   for(const p of data.players){if(!/^[a-f0-9]{32}$/.test(p.id)||typeof p.name!=='string'||p.key!==null&&!/^[a-f0-9]{48}$/.test(p.key)||byId.has(p.id))throw Error('Invalid player profile');byId.set(p.id,p);}
   for(const [n,p] of data.legacy)if(byId.has(p))legacy.set(n,p);
 }
 function save(){if(!file)return;fs.writeFileSync(file+'.tmp',JSON.stringify({schema:1,players:[...byId.values()],legacy:[...legacy]},null,2),{mode:0o600});fs.renameSync(file+'.tmp',file);}
 const canonical=id=>{const seen=new Set();while(byId.get(id)?.mergedInto&&!seen.has(id)){seen.add(id);id=byId.get(id).mergedInto;}return id;};
 const named=name=>[...byId.values()].find(p=>!p.mergedInto&&nameKey(p.name)===nameKey(name));
 function create(name,key=null){const p={id:id(),name,key};byId.set(p.id,p);return p;}
 let changed=false;
 // Import older qualifying records once by their historical name. The legacy alias
 // never changes on rename; subsequent matches carry the durable profile ID.
 for(const r of history.filter(eligible))for(const p of r.players||[]){if(p.bot||!nameKey(p.name)||p.profileId)continue;const n=nameKey(p.name);let existing=legacy.get(n);if(!existing){const x=named(p.name)||create(p.name);existing=x.id;legacy.set(n,existing);changed=true;}p.profileId=existing;}
 // A history backup may outlive a directory backup; preserve IDs even if a recovery key is lost.
 for(const r of history.filter(eligible))for(const p of r.players||[]){if(!p.bot&&/^[a-f0-9]{32}$/.test(p.profileId||'')&&!byId.has(p.profileId)){byId.set(p.profileId,{id:p.profileId,name:p.name,key:null});changed=true;}}
 if(changed)save();
 function resolve(name,key){
   if(key){if(typeof key!=='string'||!/^[a-f0-9]{48}$/.test(key))fail('Invalid player recovery key.',400);const p=[...byId.values()].find(x=>x.key===key);if(!p)fail('Player recovery key not recognised. Check the key or join as a different player.',403);return byId.get(canonical(p.id));}
   let p=named(name);if(p?.key)fail('That player already has a profile. Use their recovery key or choose another name.');
   if(!p)p=create(name);return p;
 }
 function claim(p){if(!p.key){p.key=secret();save();}return p;}
 function restoreMember(m){if(m.role==='tv')return;let p=byId.get(canonical(m.profileId))||named(m.name);if(!p)p=create(m.name);claim(p);m.profileId=p.id;m.name=p.name;}
 function rename(id,name){const p=byId.get(id);if(!p)fail('Player profile unavailable.',404);const other=named(name);if(other&&other.id!==p.id)fail('That name belongs to another player.');const old=p.name;p.name=name;try{save();}catch(e){p.name=old;throw e;}return p;}
 function setKeyboard(id,value){const p=byId.get(canonical(id));if(!p)fail('Player profile unavailable.',404);if(typeof value==='boolean')value=value?'abc':'qwerty';if(!['qwerty','abc','device'].includes(value))fail('Invalid keyboard setting.',400);const old=[p.abcKeyboard,p.keyboard];p.keyboard=value;p.abcKeyboard=value==='abc';try{save();}catch(e){if(old[0]===undefined)delete p.abcKeyboard;else p.abcKeyboard=old[0];if(old[1]===undefined)delete p.keyboard;else p.keyboard=old[1];throw e;}}
 function rememberColour(id,colour){const p=byId.get(canonical(id));if(!p||p.colour===colour)return;const old=p.colour;p.colour=colour;try{save();}catch(e){p.colour=old;throw e;}}
 function newNamed(name){let unique=name,n=2;while(named(unique)){const suffix=' ('+(n++)+')';unique=name.slice(0,24-suffix.length)+suffix;}return create(unique);}
 function mutateBloobie(id,fn){const p=byId.get(canonical(id));if(!p)fail('Player profile unavailable.',404);const previous=p.bloobie,next=fn(boxes.normalise(previous));p.bloobie=next;try{save()}catch(e){if(previous===undefined)delete p.bloobie;else p.bloobie=previous;throw e;}return next;}
 // Corrections are wallet credits, never fabricated game results. Retain the audit trail through profile merges.
 function cashGrants(id){const target=canonical(id);return [...byId.values()].filter(p=>canonical(p.id)===target).flatMap(p=>Array.isArray(p.cashGrants)?p.cashGrants:[]).sort((a,b)=>a.at-b.at);}
 function grantCash(id,amount,request,at){
   const p=byId.get(canonical(id));if(!p)fail('Player profile unavailable.',404);
   if(!Number.isSafeInteger(amount)||amount<1||amount>1000000||typeof request!=='string'||!/^[a-zA-Z0-9_-]{8,80}$/.test(request))fail('Enter an amount from £0.01 to £10,000.',400);
   const previous=cashGrants(id).find(x=>x.request===request);if(previous){if(previous.amount!==amount)fail('This credit request has already been used.');return previous;}
   const old=p.cashGrants,receipt={request,amount,at};p.cashGrants=[...(old||[]),receipt];try{save()}catch(e){if(old===undefined)delete p.cashGrants;else p.cashGrants=old;throw e;}return receipt;
 }
 function grantDeveloper(id){const p=byId.get(id);if(!p||p.mergedInto||!p.key||nameKey(p.name)!=='phil')fail('Select the existing, claimed Phil profile.');const existing=[...byId.values()].find(x=>x.developer===true);if(existing&&existing.id!==id)fail('Developer profile is already assigned.');if(existing)return p;p.developer=true;try{save()}catch(e){delete p.developer;throw e;}return p;}
 function merge(source,target){if(byId.get(source)?.developer||byId.get(target)?.developer)fail('Developer profile merges are disabled to protect access.');const a=byId.get(source),b=byId.get(target);if(!a||!b||a.mergedInto||b.mergedInto||source===target)fail('Choose two distinct active profiles.',400);a.mergedInto=target;const previous=b.colour,oldKey=b.key,oldBloobie=b.bloobie;b.bloobie=boxes.merge(a.bloobie,b.bloobie);if(!b.colour)b.colour=a.colour;if(!b.key)b.key=secret();try{save();}catch(e){delete a.mergedInto;b.colour=previous;b.key=oldKey;if(oldBloobie===undefined)delete b.bloobie;else b.bloobie=oldBloobie;throw e;}return b;}
 return {grantDeveloper,grantCash,cashGrants,isDeveloper:id=>byId.get(id)?.developer===true&&!byId.get(id)?.mergedInto,get:id=>byId.get(canonical(id)),resolve,claim,restoreMember,rename,setKeyboard,rememberColour,newNamed,merge,mutateBloobie,canonical,list:()=>[...byId.values()].filter(p=>!p.mergedInto).map(p=>({id:p.id,name:p.name,colour:p.colour||null,developer:p.developer===true,child:!!childProfile(p.id)})),display:id=>byId.get(canonical(id))?.name};
}
module.exports={createIdentity};
