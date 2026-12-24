'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const {createRoom,createServer}=require('../server'),{watchDisplays,parseLine}=require('../display-watch');
function party(clock,opts={}){
 const signals=[],room=createRoom(()=>clock.t,{fast:true,diagnostics:{displaySignal:(st,x)=>signals.push(x.event),device(){},state(){},cardActivity(){}},...opts});
 const h=room.join({role:'host',name:'Host'}),p=room.join({role:'player',name:'Player'}),tv=room.join({role:'tv',name:'TV'});
 const start=(game='fortunes',value={voice:false,pacing:false,length:'quick'})=>{room.action(h.token,{type:'game',value:game});const m=room.action(h.token,{type:'matchStart',value}).match;assert.equal(room.state(h.token).autoPause,false,'off until the host turns it on');return room.action(h.token,{type:'partyControl',value:{matchId:m.id,action:'autoPause',on:true}}).match;};
 const control=(dev,value)=>room.action(dev.token,{type:'partyControl',value:{matchId:room.state(h.token).match.id,...value}});
 // Phones and TV poll all the time; step in small amounts so silence is real silence.
 const run=(ms,tvOn=true)=>{for(let i=0;i<ms;i+=500){clock.t+=500;room.state(p.token);if(tvOn)room.state(tv.token);}return room.state(h.token);};
 return {room,h,p,tv,start,control,run,signals};
}
const begin=x=>{const m=x.start(),v=x.room.state(x.h.token).match;x.room.action(x.h.token,{type:'matchCommand',value:{matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex,type:'beginShow'}});return m;};

test('A TV screen that goes silent pauses the match once, and only the host resumes it',()=>{const clock={t:1e6},x=party(clock);try{
 begin(x);let st=x.run(2000);assert.equal(st.match.paused,false);assert.equal(st.tvNotice,null);
 st=x.run(6000,false);assert.equal(st.match.paused,false,'a short stall is ignored');
 st=x.run(4000,false);assert.equal(st.match.paused,true);assert.equal(st.tvNotice.reason,'screen');assert.equal(st.tvNotice.back,false);
 st=x.run(1000);assert.equal(st.match.paused,true,'stays paused when the TV returns');assert.equal(st.tvNotice.back,true);
 assert.throws(()=>x.control(x.p,{action:'pause',on:false}),/Host only/);
 st=x.control(x.h,{action:'pause',on:false});assert.equal(st.match.paused,false);assert.equal(st.tvNotice,null);
 x.run(10000,false);x.control(x.h,{action:'pause',on:false});st=x.run(20000,false);assert.equal(st.match.paused,false,'a host may play on without the TV');
}finally{x.room.close();}});

test('A sleeping PC, a TV that leaves on purpose and a switched off setting never pause the match',()=>{const clock={t:1e6},x=party(clock);try{
 begin(x);x.run(1000);clock.t+=12000;let st=x.run(3000);assert.equal(st.match.paused,false);
 assert.throws(()=>x.control(x.p,{action:'autoPause',on:false}),/Host only/);assert.equal(x.control(x.h,{action:'autoPause',on:false}).autoPause,false);
 st=x.run(12000,false);assert.equal(st.match.paused,false);x.run(1000);
 assert.equal(x.control(x.p,{action:'tvBlack'}).match.paused,true,'the button works with the switch off');x.control(x.h,{action:'pause',on:false});
 const told=[];x.room.setAutoPauseListener(on=>told.push(on));x.control(x.h,{action:'autoPause',on:true});assert.deepEqual(told,[true]);
 x.room.action(x.tv.token,{type:'leave'});for(let i=0;i<30;i++){clock.t+=500;x.room.state(x.p.token);}assert.equal(x.room.state(x.h.token).match.paused,false);
}finally{x.room.close();}});

test('A lost HDMI connection pauses only when the Play Box screen is on this PC',()=>{const clock={t:1e6},x=party(clock);try{
 x.room.displaySignal({event:'lost'});begin(x);x.run(1000);
 x.room.displaySignal({event:'lost',how:'disconnected'});assert.equal(x.run(500).match.paused,false,'TV page is on another device');
 x.room.noteDisplay(x.tv.token,true);x.room.displaySignal({event:'displays',displays:[]});assert.equal(x.run(500).match.paused,false);
 x.room.displaySignal({event:'graphics',provider:'nvlddmkm',id:153});assert.equal(x.run(500).match.paused,false,'only a full driver reset pauses');
 x.room.displaySignal({event:'lost',how:'disconnected'});let st=x.run(500);assert.equal(st.match.paused,true);assert.equal(st.tvNotice.reason,'hdmi');assert.equal(st.tvNotice.back,false);
 x.room.displaySignal({event:'restored'});st=x.run(500);assert.equal(st.match.paused,true);assert.equal(st.tvNotice.back,true);
 // Pressing Pause as the automatic pause lands must not resume the game.
 assert.equal(x.control(x.h,{action:'pause',on:true}).match.paused,true);
 x.control(x.h,{action:'pause',on:false});x.room.displaySignal({event:'graphics',provider:'Display',id:4101});st=x.run(500);assert.equal(st.match.paused,true);assert.equal(st.tvNotice.reason,'graphics');
}finally{x.room.close();}});

test('Any player can report a black TV, which pauses and is logged',()=>{const clock={t:1e6},x=party(clock);try{
 begin(x);x.run(500);const st=x.control(x.p,{action:'tvBlack'});assert.equal(st.match.paused,true);assert.equal(st.tvNotice.name,'Player');assert.ok(x.signals.includes('reported'));
 assert.throws(()=>x.control(x.tv,{action:'tvBlack'}),/Active player/);
}finally{x.room.close();}});

for(const [game,players,value] of [['stupidity',3],['sheep',3],['fortunewheel',1],['wizardingworld',2],['avalie',2],['lost',4],['vault',2],['golf',2],['manor',4]])test('A lost HDMI connection pauses '+game,async()=>{const clock={t:1e6},x=party(clock);try{
 for(let i=2;i<players;i++)x.room.join({role:'player',name:'Extra '+i});
 x.room.noteDisplay(x.tv.token,true);x.start(game,{voice:false,showHowTo:false,...value});x.run(500);
 x.room.displaySignal({event:'lost',how:'disconnected'});let st=x.run(500);
 // Cards and Survey cannot pause while loading; the pause must land once the game begins.
 for(let i=0;i<100&&!st.match.paused;i++){await new Promise(r=>setTimeout(r,30));st=x.run(500);}
 assert.equal(st.match.paused,true);assert.equal(st.tvNotice.reason,'hdmi');
 assert.equal(x.control(x.h,{action:'pause',on:false}).match.paused,false);
}finally{x.room.close();}});

test('The state poll marks a TV page opened on this PC as local',async t=>{const room=createRoom(),server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();server.close();});
 const seen=[],note=room.noteDisplay;room.noteDisplay=(token,local)=>{seen.push(local);note(token,local);};const tv=room.join({role:'tv',name:'TV'});
 assert.equal((await fetch('http://127.0.0.1:'+server.address().port+'/api/state',{headers:{Authorization:'Bearer '+tv.token}})).status,200);assert.deepEqual(seen,[true]);});

test('Display watch accepts only known messages, runs only on Windows and stops with the server',()=>{
 assert.equal(parseLine('nonsense'),null);assert.equal(parseLine('{"event":"other"}'),null);
 assert.deepEqual(parseLine('{"event":"displays","displays":[{"model":"SAM7123","width":3840,"height":2160,"hz":120,"serial":"x"}]}'),{event:'displays',displays:[{model:'SAM7123',width:3840,height:2160,hz:120}]});
 watchDisplays(()=>assert.fail(),{platform:'linux',spawn:()=>assert.fail()}).close();
 const child=Object.assign(new EventEmitter(),{stdout:Object.assign(new EventEmitter(),{setEncoding(){}}),killed:false,kill(){this.killed=true;}}),rows=[];
 const w=watchDisplays(x=>rows.push(x),{platform:'win32',spawn:()=>child});child.stdout.emit('data','{"event":"lost","how":"disc');child.stdout.emit('data','onnected","count":0}\r\n{"bad"\r\n');assert.deepEqual(rows,[{event:'lost',count:0,how:'disconnected'}]);w.close();assert.equal(child.killed,true);
});

test('Switching automatic pausing off ends the watcher process and on starts a new one',()=>{
 const made=[],spawn=()=>{const c=Object.assign(new EventEmitter(),{stdout:Object.assign(new EventEmitter(),{setEncoding(){}}),killed:false,kill(){this.killed=true;this.emit('exit');}});made.push(c);return c;},rows=[];
 const w=watchDisplays(x=>rows.push(x),{platform:'win32',spawn,restartMs:0});w.setEnabled(false);assert.equal(made[0].killed,true);
 made[0].stdout.emit('data','{"event":"lost"}\n');assert.deepEqual(rows,[],'a stopped watcher is ignored');assert.equal(made.length,1);
 w.setEnabled(true);w.setEnabled(true);assert.equal(made.length,2);w.close();assert.equal(made[1].killed,true);w.setEnabled(false);w.setEnabled(true);assert.equal(made.length,2);
});

test('The watcher process does not start with the server',()=>{
 const w=watchDisplays(()=>{},{platform:'win32',enabled:false,spawn:()=>assert.fail('must not start')});w.close();
 assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname,'../server.js'),'utf8'),/watchDisplays\(x=>room\.displaySignal\(x\),\{enabled:false\}\)/);
});

test('The Windows watcher looks at the display only when told of a change',()=>{
 const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../display-watch.ps1'),'utf8'),tick=src.match(/void Tick\(\)\{[\s\S]*?\n  \}/)[0];
 assert.doesNotMatch(tick,/Check|Sample|Later|Enum/);
});
