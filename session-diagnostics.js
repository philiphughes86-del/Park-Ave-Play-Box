'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const actions=new Set('bloobieSeen giftMysteryBox bloobieBox bloobieEquip bloobieReact partyControl winnerAction matchStart matchCommand adventureReact guideAdvance leave kickParty transferHost voiceChoice game bots hostPlays setupFocus setup guidePause guide remove renamePlayer pickTeam ready avatarColour vote emote'.split(' '));
const gameIds=new Set(['fortunes','avalie','sheep','fortunewheel','stupidity','dicebluff','wizardingworld']);
const safeGame=x=>gameIds.has(x)?x:null;
const stages=new Set(['idle','starting','loading','ready','preparing','generating','encoding','complete','error']);
const roles=new Set(['host','player','tv']);
const num=x=>Number.isFinite(x)?x:null;
function createDiagnostics(dir,{maxBytes=2*1024*1024,keep=30,now=Date.now}={}){
 const session=new Date(now()).toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomBytes(4).toString('hex');
 let segment=0,size=0,closed=false,lastState='',lastHealth=now(),file;
 const peers=new Map(),matches=new Map();
 const ordinal=(map,key)=>{if(!key)return null;if(!map.has(key))map.set(key,map.size+1);return map.get(key)};
 const prune=()=>{const files=fs.readdirSync(dir).filter(x=>/^session-[\dTZ-]+-[a-f0-9]{8}-\d+\.jsonl$/.test(x)).sort();while(files.length>=keep){const old=files.shift();if(path.join(dir,old)!==file)try{fs.unlinkSync(path.join(dir,old))}catch{}}};
 function rotate(){file=path.join(dir,'session-'+session+'-'+String(++segment).padStart(3,'0')+'.jsonl');size=0;prune();}
 function write(event,data={}){if(closed)return;try{const line=JSON.stringify({at:new Date(now()).toISOString(),session,event,...data})+'\n',n=Buffer.byteLength(line);if(n>maxBytes)return;if(!file||size+n>maxBytes)rotate();fs.appendFileSync(file,line);size+=n;}catch{/* Logging must never interrupt a game. */}}
 try{fs.mkdirSync(dir,{recursive:true});}catch{}
 let build='unknown';try{const v=JSON.parse(fs.readFileSync(path.join(path.dirname(dir),'.playbox-installed.json'),'utf8'));if(/^[a-f0-9]{40}$/.test(v.sha))build=v.sha}catch{}
 write('session.start',{build,node:process.version,pid:process.pid});
 function state(st){const m=st?.match,roster=st?.roster||[];const row={game:safeGame(m?.gameId||st?.selectedGame),match:ordinal(matches,m?.id),phase:typeof m?.phase==='string'&&/^[a-zA-Z0-9_-]{1,40}$/.test(m.phase)?m.phase:null,round:num(m?.round),paused:!!m?.paused,done:!!m?.done,players:roster.filter(p=>!p.bot&&p.online).length,bots:roster.filter(p=>p.bot).length,displays:num(st?.screenCount)};const key=JSON.stringify(row);if(key!==lastState){lastState=key;write('state',row)}}
 function action(st,type){if(!actions.has(type))type='other';write('action',{action:type,device:ordinal(peers,st?.self?.id),role:roles.has(st?.self?.role)?st.self.role:null,game:safeGame(st?.match?.gameId||st?.selectedGame),match:ordinal(matches,st?.match?.id)});state(st)}
 function joined(st){write('join',{device:ordinal(peers,st?.self?.id),role:roles.has(st?.self?.role)?st.self.role:null});state(st)}
 function health(v={},generating=false){const t=now(),memory=process.memoryUsage();write('health',{rssMB:Math.round(memory.rss/1048576),heapMB:Math.round(memory.heapUsed/1048576),externalMB:Math.round(memory.external/1048576),intervalMs:t-lastHealth,generating:!!generating,voiceStage:stages.has(v.stage)?v.stage:null,voiceDevice:['cpu','cuda'].includes(v.device)?v.device:null,voiceActive:!!v.active});lastHealth=t}
 function cardActivity(x){if(!['dealt','played','exchanged'].includes(x?.event)||!['general','christmas','mixed'].includes(x.pack)||!['answer','item','character','word'].includes(x.type)||typeof x.text!=='string'||!x.text.trim())return;const cardHash=crypto.createHash('sha256').update(x.type+'\0'+x.text.normalize('NFC').trim()).digest('hex');write('cards.'+x.event,{game:'stupidity',match:ordinal(matches,x.matchId),round:num(x.round),pack:x.pack,mode:x.mode==='family'?'family':'test',cardType:x.type,cardHash});}
 const displayLast=new Map();function displayHealth(st,data){const id=st?.self?.id,t=now();if(st?.self?.role!=='tv'||!id||t-(displayLast.get(id)??-Infinity)<8000)return;displayLast.set(id,t);write('display.health',{device:ordinal(peers,id),game:safeGame(st?.match?.gameId||st?.selectedGame),match:ordinal(matches,st?.match?.id),fps:data.fps,maxFrameMs:data.maxFrameMs,width:data.width,height:data.height,quality:data.quality,jsHeapMB:data.jsHeapMB});}
 return {state,action,joined,health,cardActivity,displayHealth,device:(id,role,online)=>write('connection',{device:ordinal(peers,id),role:roles.has(role)?role:null,online:!!online}),result:r=>write('match.result',{game:safeGame(r.gameId),match:ordinal(matches,r.matchId),eligible:r.gloryEligible===true,players:(r.players||[]).map(p=>({device:ordinal(peers,p.id),bot:!!p.bot,cashPence:num(p.stats?.winningsPence)}))}),failure:(status)=>write('request.failure',{status:num(status)}),voice:(type,game)=>{if(['build-bank','stop-bank','save-to-game','regenerate-flag','played','missing'].includes(type))write('voice',{action:type,game:safeGame(game)})},close(){if(!closed){write('session.end');closed=true}}};
}
module.exports={createDiagnostics};
