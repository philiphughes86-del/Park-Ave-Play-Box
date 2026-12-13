'use strict';
const E=require('./wizarding-engine'),{randomBytes}=require('node:crypto'),{catalogue}=require('./avatars/cosmetics'),avatar=require('./avatars/legacy-bridge');
const colours=catalogue.filter(x=>x.slot==='colour').map(x=>({id:x.id,colour:x.colour,label:x.name||x.id.slice(7)}));
function createWizardingLan({now=Date.now,fast=false,onChange=()=>{},rng=Math.random}={}){
 let match=null;
 const fail=(message,status=409)=>{throw Object.assign(Error(message),{status})};
 const change=()=>{const g=match.g,p=E.active(g),room=E.at(g,p)?.room??-1,turnChanged=match.lastTurn!==g.turn,roomChanged=match.lastRoom!==room,eventChanged=g.event?.seq!==match.lastEvent,travelChanged=g.travel?.seq!==match.lastTravel;let dwell=900;if(turnChanged||roomChanged)dwell=1500;if(eventChanged&&['roll','learned','cast','trialSuccess','trialFail'].includes(g.event?.type))dwell=Math.max(dwell,1800);if(travelChanged)dwell=Math.max(dwell,650,(g.travel?.steps.length||0)*320);match.lastTurn=g.turn;match.lastRoom=room;match.lastEvent=g.event?.seq;match.lastTravel=g.travel?.seq;match.serial++;match.next=now()+(fast?0:dwell);if(g.shiftCount!==match.lastShift){match.lastShift=g.shiftCount;match.lockUntil=fast?0:now()+2500;match.next=Math.max(match.next,match.lockUntil);}onChange()};
 const me=m=>match.g.players.find(p=>p.memberId===m.id);
 const allReady=()=>match.g.players.every(p=>p.ready);
 const colourFor=id=>colours.find(c=>c.id===id)?.colour||'#b17be5';
 function start(roster,config={}){if(match)fail('A wizarding match is already running.');const players=roster.filter(p=>p.contestant&&p.online);if(players.length<2||players.length>8)fail('Choose 2–8 connected contestants (including bots).',400);
 const g=E.create(players.map((p,i)=>{const scarf=avatar.colourId(p.avatar);return {memberId:p.id,name:p.name,avatar:p.avatar,house:i%4,colour:colourFor(scarf),scarf,bot:!!p.bot,ready:!!p.bot}}),rng,{shiftEvery:config.shiftEvery});
 match={id:randomBytes(12).toString('hex'),g,serial:1,customising:true,paused:false,next:now(),lockUntil:0,lastShift:0,lastTurn:g.turn,lastRoom:E.at(g,E.active(g))?.room??-1,lastEvent:g.event?.seq,lastTravel:g.travel?.seq};onChange();}
 function tick(){if(!match||match.paused||match.customising)return;if(match.lockUntil){if(now()<match.lockUntil)return;match.lockUntil=0;match.serial++;onChange();}if(now()<match.next)return;const g=match.g,p=E.active(g);if(!p.bot||g.phase==='won')return;
 if(g.phase==='roll'){E.roll(g);const r=p.items.length===4?E.path(g,p,n=>n.type==='potion'):null;if(r&&r.length>0&&r.length<=6&&g.left!==r.length&&p.spells.includes('focus'))E.cast(g,p.spells.indexOf('focus'),r.length);else if(p.items.length<4&&p.spells.includes('swift'))E.cast(g,p.spells.indexOf('swift'));}
 else if(['puzzle','learn','result'].includes(g.phase))E.botTurn(g);
 else if(E.canPuzzle(g))E.openPuzzle(g);
 else if(g.phase==='move'){const routes=(p.items.length===4?[E.path(g,p,n=>n.type==='potion',g.visited)]:E.H.map((_,i)=>p.items.includes(i)?null:E.path(g,p,n=>n.house===i&&n.type==='ingredient',g.visited))).filter(r=>r&&r.length).sort((a,b)=>a.length-b.length);const route=routes[0];if(!route||!g.left||!E.move(g,route[0]))E.end(g);}
 change();}
 function trial(g,p){if(g.phase!=='puzzle'||E.active(g)!==p)return null;const i=g.puzzle,z=p.puzzles[i],a=z.answer;return {kind:i,title:i===4?'The final potion':E.H[i].trial,tries:z.tries,history:structuredClone(z.history),...(i===1?{clue:{flower:E.plants[(a>>2)&1],leaves:E.leaves[(a>>1)&1],pot:E.pots[a&1]}}:i===2?{known:a.slice(0,z.known)}:i===3?{runes:a.map(n=>E.glyphs[n])}:i===4?{clues:[1,0,2].map(j=>E.H[a[j]].item+' goes before '+E.H[a[j+1]].item+'.')}:{} )};}
 function view(m,hasTV){if(!match)return null;const g=match.g,p=me(m),actor=E.active(g),mainScreen=m.role==='tv'||m.role==='host'&&!hasTV,phase=match.customising?'customise':g.phase,done=phase==='won',canAct=!match.lockUntil&&!match.paused&&!match.customising&&!done&&m.role!=='tv'&&p===actor&&!p.bot;
 const nodes=Object.values(g.nodes).map(n=>{const {site,...copy}=n;if(n.type==='spell'&&n.house===1&&p?.house!==1)copy.type='floor';if(n.type==='spell'&&p&&p.sites[site]===g.shiftCount)copy.spent=true;return copy});
 const players=g.players.map(({id,memberId,name,avatar,house,colour,scarf,bot,ready,loc,items,ward,jinx,spells})=>({id,memberId,name,avatar,house,colour,scarf,bot,ready,loc,items:items.slice(),ward,jinx,spellCount:spells.length}));
 const personal=p?{id:p.id,house:p.house,colour:p.colour,scarf:p.scarf,ready:p.ready,items:p.items.slice(),spells:p.spells.slice(),casts:p.casts,cooldowns:p.spells.map(s=>E.cooldown(p,s)),notice:p.notice,ward:p.ward,loc:p.loc,learn:canAct&&g.phase==='learn'?structuredClone(g.learn):null,result:canAct&&g.phase==='result'?structuredClone(g.result):null,reachable:canAct?E.reachable(g,p):[],trial:canAct?trial(g,p):null,directions:canAct&&g.phase==='move'&&g.left>0?E.neighbours(g,p,E.at(g,p),g.visited).map(e=>({dir:e.dir,id:e.node.id,blocked:e.node.type==='potion'&&(p.items.length!==4||g.left!==1)})):[],canPuzzle:canAct&&E.canPuzzle(g)}:null;
 return {id:match.id,gameId:'wizardingworld',serial:match.serial,phase,done,paused:match.paused,mainScreen,settings:{animations:true,voice:false,music:false,recordFamily:false,shiftEvery:g.shiftEvery},playerIndex:p?.id??-1,actionWindow:canAct?match.id+':'+match.serial:null,deadline:0,round:g.round,finaleIndex:-1,cues:[],cueSeq:0,ceremonyReady:false,wizard:{players,nodes,order:g.order.slice(),turn:g.turn,left:g.left,roll:g.roll,round:g.round,shiftCount:g.shiftCount,shiftIn:Math.max(0,(g.shiftAt-g.round)*g.players.length-g.turn),winner:g.winner,personal,log:g.log.slice(0,4),houses:E.H,rooms:E.rooms.map(({pool,...r})=>r),spells:Object.fromEntries(Object.entries(E.spells).map(([s,{pattern,...v}])=>[s,v])),event:g.event,travel:g.travel,doors:g.doors.slice(),cross:g.cross,colours,customising:match.customising,allReady:allReady()}};
 }
 function command(m,c){if(!match||c.matchId!==match.id)fail('Wizarding match changed.');const g=match.g,p=me(m),host=m.role==='host';if(m.role==='tv')fail('Player controller only.',403);
 if(c.type==='wizardPause'){if(!host)fail('Host only.',403);match.paused=!!c.value;change();return;}
 if(c.type==='wizardFinish'){if(!host)fail('Host only.',403);match.customising=false;g.phase='won';g.winner=null;change();return;}
 if(c.type==='wizardReturn'){if(!host||g.phase!=='won')fail('Host only after the game.',403);stop();onChange();return;}
 if(match.paused)fail('Game paused.');
 if(match.customising){if(c.type==='wizardReady'){if(!p||p.bot||!c.value||!Number.isInteger(c.value.house)||c.value.house<0||c.value.house>3||!colours.some(x=>x.id===c.value.scarf))fail('Choose a house and scarf.',400);p.house=c.value.house;p.scarf=c.value.scarf;p.colour=colourFor(p.scarf);p.ready=true;change();return;}
 if(c.type==='wizardBegin'&&host&&allReady()){match.customising=false;change();return;}fail('Wait for all wizards to confirm.');}
 if(match.lockUntil)fail('Wait for the castle animation.');
 if(c.serial!==match.serial||p!==E.active(g)||p?.bot||g.phase==='won')fail('It is not your current turn.',403);
 const value=c.value;let ok=false;
 switch(c.type){case 'wizardRoll':ok=E.roll(g);break;case 'wizardMove':ok=E.move(g,value);break;case 'wizardMoveTo':ok=typeof value==='string'&&E.moveTo(g,value);break;case 'wizardLearn':ok=E.learn(g,value?.trace,value?.replace);break;case 'wizardSkipLearn':ok=E.skipLearn(g);break;case 'wizardResult':ok=g.phase==='result'&&E.end(g);break;case 'wizardEnd':ok=['roll','move'].includes(g.phase)&&E.end(g);break;case 'wizardTrial':ok=E.openPuzzle(g);break;case 'wizardAnswer':ok=!!E.submit(g,value);break;case 'wizardCast':ok=Number.isInteger(value?.slot)&&E.cast(g,value.slot,value.target);break;default:fail('Unknown wizarding action.',400);}
 if(!ok)fail('That magical action is not available.',400);if(c.type==='wizardMoveTo'&&!fast)match.lockUntil=now()+Math.max(650,(g.travel.steps.length)*320);change();}
 function stop(){match=null}
 // Development matches deliberately return to the lobby after a server restart, never save family results.
 return {start,view,tick,command,stop,active:()=>!!match,testState:()=>match?.g||null};
}
module.exports={createWizardingLan};
