'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {createRoom}=require('../server');
// Host "Refresh all screens": bumps refreshEpoch so every device reloads into the same live match.
test('only the host can refresh every screen, and the match carries on',()=>{
 let t=Date.now();const room=createRoom(()=>t,{fast:true});const h=room.join({role:'host',name:'Host'}),p=room.join({role:'player',name:'Ava'});room.join({role:'tv',name:'TV'});
 room.action(h.token,{type:'game',value:'sheep'});room.action(h.token,{type:'bots',value:2});try{room.action(p.token,{type:'ready',value:true})}catch{}
 room.action(h.token,{type:'matchStart',value:{}});const m=room.state(h.token).match;assert.ok(m);
 assert.equal(room.state(p.token).refreshEpoch,0);
 assert.throws(()=>room.action(p.token,{type:'partyControl',value:{matchId:m.id,action:'refresh'}}),/Host only/);
 room.action(h.token,{type:'partyControl',value:{matchId:m.id,action:'refresh'}});
 assert.equal(room.state(p.token).refreshEpoch,1);assert.equal(room.state(p.token).match.id,m.id);
 room.close();
 const client=fs.readFileSync(path.join(__dirname,'..','lan-client.js'),'utf8');
 assert.match(client,/function refreshIfAsked\(next\)/);assert.ok(client.includes("action('Refresh all screens','refresh')"));
});
