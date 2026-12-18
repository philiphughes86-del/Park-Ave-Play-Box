'use strict';
// Child profiles (family-profiles.js): cheaper Mystery Boxes, host only when alone,
// Cards of Stupidity hidden while she hosts and from her own leaderboards.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createRoom}=require('../server'),{childProfile}=require('../family-profiles');
const CHILD='86c4d973ecc64f543ef23f9680756dea',KEY='ab'.repeat(24);
function childRoom(clock){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'papb-child-')),historyFile=path.join(dir,'history.json');
 fs.writeFileSync(historyFile,'[]');
 fs.writeFileSync(historyFile+'.profiles.json',JSON.stringify({schema:1,players:[{id:CHILD,name:'avalie',key:KEY}],legacy:[]}));
 const room=createRoom(clock,{fast:true,historyFile});
 return {room,done:()=>{room.close();fs.rmSync(dir,{recursive:true,force:true});}};
}
const joinChild=room=>room.join({role:'player',name:'avalie',profileKey:KEY});
test('Child profile is matched by profile ID and opens paid boxes at £750',()=>{
 assert.equal(childProfile(CHILD).boxPrice,75000);assert.equal(childProfile('0'.repeat(32)),null);
 const B=require('../avatars/cosmetics').mystery;let p=B.normalise({freeUsed:true});
 assert.equal(B.view(p,80000,75000).price,75000);assert.equal(B.view(p,80000).price,100000);
 assert.throws(()=>B.open(p,70000,'child-box-short',p.revision,()=>.5,0,75000),/You need £750 available/);
 assert.throws(()=>B.open(p,80000,'adult-box-short',p.revision,()=>.5),/You need £1,000 available/);
 p=B.open(p,80000,'child-box-ok',p.revision,()=>.5,0,75000);assert.equal(p.spent,75000);
});
test('Child profile room: wardrobe price, no hosting with adults, no Cards while hosting',()=>{
 let t=1e12;const {room,done}=childRoom(()=>t);
 try{
  // Alone she hosts; Cards of Stupidity cannot be chosen or started.
  const kid=joinChild(room);let s=room.state(kid.token);
  assert.equal(s.self.profileId,CHILD);assert.equal(s.self.role,'host');assert.equal(s.self.child,true);assert.equal(s.childHost,true);assert.equal(s.self.wardrobe.price,75000);
  assert.throws(()=>room.action(kid.token,{type:'game',value:'stupidity'}),/child profile is hosting/);
  room.action(kid.token,{type:'game',value:'sheep'});
  // An adult joining takes over hosting straight away.
  const mum=room.join({role:'player',name:'Mama'});
  assert.equal(room.state(mum.token).self.role,'host');s=room.state(kid.token);assert.equal(s.self.role,'player');assert.equal(s.childHost,false);
  assert.equal(room.state(mum.token).self.wardrobe.price,100000);assert.equal(room.state(mum.token).self.child,false);
  // She cannot be given hosting while an adult is connected.
  assert.throws(()=>room.action(mum.token,{type:'transferHost',value:s.self.id}),/Child profiles can only host/);
  assert.throws(()=>room.deviceAdminAction({action:'host',id:s.self.id}),/Child profiles can only host/);
  // The adult can pick Cards; if hosting falls back to her, the selection is cleared.
  room.action(mum.token,{type:'game',value:'stupidity'});assert.equal(room.state(kid.token).selectedGame,'stupidity');
  const dad=room.join({role:'player',name:'Dad'});
  t+=20000;room.state(kid.token);room.state(dad.token); // Mama drops offline; Dad (adult) is preferred over the child.
  t+=50000;s=room.state(kid.token);room.state(dad.token);
  assert.equal(room.state(dad.token).self.role,'host');assert.equal(room.state(kid.token).self.role,'player');
  room.action(dad.token,{type:'leave'});
  s=room.state(kid.token);assert.equal(s.self.role,'host','only player left');assert.equal(s.childHost,true);assert.equal(s.selectedGame,null);
 }finally{done();}
});
test('Device manager lists the child profile',()=>{
 const {room,done}=childRoom(Date.now);try{const row=room.devicesAdmin().profiles.find(p=>p.id===CHILD);assert.equal(row.child,true);}finally{done();}
});
test('Cards of Stupidity needs the 18+ tick only while a child profile is connected',()=>{
 const {room,done}=childRoom(Date.now);
 try{
  const mum=room.join({role:'player',name:'Mama'});room.join({role:'player',name:'Dad'});room.join({role:'player',name:'Gran'});
  room.action(mum.token,{type:'game',value:'stupidity'});assert.equal(room.state(mum.token).childPresent,false);
  room.action(mum.token,{type:'matchStart',value:{pack:'general',limit:2}});assert.equal(room.state(mum.token).match.gameId,'stupidity');
 }finally{done();}
 const second=childRoom(Date.now);
 try{
  const {room}=second,mum=room.join({role:'player',name:'Mama'});room.join({role:'player',name:'Dad'});joinChild(room);
  assert.equal(room.state(mum.token).self.role,'host');assert.equal(room.state(mum.token).childPresent,true);
  room.action(mum.token,{type:'game',value:'stupidity'});
  assert.throws(()=>room.action(mum.token,{type:'matchStart',value:{pack:'general',limit:2}}),/requires confirmation/);
  room.action(mum.token,{type:'matchStart',value:{pack:'general',limit:2,adultConfirmed:true}});assert.equal(room.state(mum.token).match.gameId,'stupidity');
 }finally{second.done();}
});
