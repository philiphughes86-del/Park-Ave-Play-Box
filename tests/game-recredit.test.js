'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createRoom}=require('../server');
const A='a'.repeat(32),B='b'.repeat(32),C='c'.repeat(32);
const person=(profileId,name,cash,extra={})=>({id:'m-'+name,name,avatar:'colour:blue',bot:false,...(profileId?{profileId}:{}),stats:{winningsPence:cash},...extra});
const lost=(matchId,players,extra={})=>({gameId:'lost',matchId,mode:'teams',contentMode:'full',gloryEligible:true,winnerIds:[players[0].id],awards:[],players,...extra});
function setup(t,records){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'recredit-')),historyFile=path.join(dir,'lan-history.json');t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 fs.writeFileSync(historyFile,JSON.stringify(records));
 fs.writeFileSync(historyFile+'.profiles.json',JSON.stringify({schema:1,players:[[A,'Phil'],[B,'Sam'],[C,'Alex']].map(([id,name])=>({id,name,key:null})),legacy:[]}));
 const open=()=>{const room=createRoom(()=>5000000,{fast:true,historyFile});t.after(()=>room.close());return room;};
 return {historyFile,open,room:open()};
}
const row=(admin,name)=>admin.profiles.find(p=>p.name===name);
const ask=g=>({action:'recreditGame',index:g.index,key:g.key,expectedOwed:g.owed});

test('Re-credit pays every player in an uncredited game once, and survives a restart',t=>{
 const {room,open,historyFile}=setup(t,[lost('one',[person(A,'Phil',10000),person(B,'Sam',5000)]),lost('two',[person(A,'Phil',30000),person(B,'Sam',20000)],{gloryEligible:false})]);
 const before=room.devicesAdmin(),[latest,older]=before.games;
 assert.deepEqual([latest.key,latest.status,latest.owed],['lost:two','owed',50000]);
 assert.deepEqual([older.key,older.status,older.owed],['lost:one','credited',0]);
 assert.equal(row(before,'Phil').wallet.earned,10000);
 assert.throws(()=>room.deviceAdminAction({...ask(latest),expectedOwed:1}),/amount changed/);
 assert.throws(()=>room.deviceAdminAction({...ask(latest),key:'lost:one'}),/no longer in the list/);
 const after=room.deviceAdminAction(ask(latest));
 assert.equal(row(after,'Phil').wallet.earned,40000);assert.equal(row(after,'Sam').wallet.earned,25000);
 assert.equal(row(after,'Phil').wallet.credits,0,'counts as game winnings, not a developer credit');
 assert.equal(row(after,'Phil').wallet.available,40000);
 assert.deepEqual([after.games[0].status,after.games[0].recreditedAt,after.games[0].endedEarly],['credited',5000000,true]);
 assert.throws(()=>room.deviceAdminAction(ask(latest)),/already been credited/);
 const saved=JSON.parse(fs.readFileSync(historyFile,'utf8'));assert.equal(saved.length,2);assert.equal(saved[1].recredit.pence,50000);
 const again=open().devicesAdmin();assert.equal(row(again,'Phil').wallet.earned,40000);assert.equal(again.games[0].status,'credited');
});

test('Re-credit never offers bot or demo games, and links a player saved without a profile',t=>{
 const {room}=setup(t,[
  lost('bots',[person(A,'Phil',100),person(null,'Bot 1',100,{bot:true})],{gloryEligible:false}),
  lost('demo',[person(A,'Phil',100),person(B,'Sam',100)],{gloryEligible:false,contentMode:'demo'}),
  lost('none',[person(A,'Phil',0)],{gloryEligible:false}),
  lost('stranger',[person(null,'Nobody',100)],{gloryEligible:false}),
  lost('unlinked',[person(null,'alex',700)],{gloryEligible:false})]);
 const admin=room.devicesAdmin();
 assert.deepEqual(admin.games.map(g=>g.status),['owed','noProfile','noCash','demo','bots']);
 for(const g of admin.games.slice(1))assert.throws(()=>room.deviceAdminAction(ask(g)),/no winnings to credit/);
 assert.equal(row(room.deviceAdminAction(ask(admin.games[0])),'Alex').wallet.earned,700);
});

test('Re-credit warns when the same amount was already added by hand',t=>{
 const {room}=setup(t,[lost('two',[person(A,'Phil',30000),person(B,'Sam',20000)],{gloryEligible:false})]);
 const phil=room.join({role:'host',name:'Phil'}),sam=room.join({role:'player',name:'Sam'});
 room.deviceAdminAction({action:'bindDeveloper',id:A});
 room.action(phil.token,{type:'grantCash',value:{profileId:sam.state.self.profileId,amountPence:20000,request:'by-hand-0001'}});
 assert.deepEqual(room.devicesAdmin().games[0].players.map(p=>[p.name,p.handCredit]),[['Phil',false],['Sam',true]]);
});

test('Re-credit pays nothing if the history file cannot be saved',t=>{
 const {room,historyFile}=setup(t,[lost('two',[person(A,'Phil',30000)],{gloryEligible:false})]);
 fs.mkdirSync(historyFile+'.tmp');
 const g=room.devicesAdmin().games[0];assert.throws(()=>room.deviceAdminAction(ask(g)),/Nothing was paid/);
 const admin=room.devicesAdmin();assert.equal(admin.games[0].status,'owed');assert.equal(row(admin,'Phil').wallet.earned,0);
});
