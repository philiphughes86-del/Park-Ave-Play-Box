'use strict';
const {installedPath}=require('./installation-paths');
const http = require('node:http');
const {gzip}=require('node:zlib');
function stateDelta(oldValue,newValue,depth=0){
  if(Object.is(oldValue,newValue))return null;
  if(depth>=10||!oldValue||!newValue||Array.isArray(oldValue)||Array.isArray(newValue)||typeof oldValue!=='object'||typeof newValue!=='object')
    return JSON.stringify(oldValue)===JSON.stringify(newValue)?null:{replace:newValue};
  const set=Object.create(null),remove=[],nested=Object.create(null);
  for(const key of Object.keys(newValue)){
    if(!Object.hasOwn(oldValue,key))set[key]=newValue[key];
    else {const change=stateDelta(oldValue[key],newValue[key],depth+1);if(change){if(Object.hasOwn(change,'replace'))set[key]=change.replace;else nested[key]=change;}}
  }
  for(const key of Object.keys(oldValue))if(!Object.hasOwn(newValue,key))remove.push(key);
  return Object.keys(set).length||remove.length||Object.keys(nested).length?{set,remove,nested}:null;
}

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {randomBytes,createHash} = require('node:crypto');
const {createEngine}=require('./games/survey/survey-engine');
const {createFortuneWheel,puzzleCountForRounds}=require('./games/fortune-wheel/fortune-wheel-lan');
const {createWizardingLan}=require('./games/wizarding/wizarding-lan');
const {createLostLan,answerLine}=require('./games/lost-in-translation/lost-lan');
const lostContent=require('./games/lost-in-translation/lost-content');
const {createVaultLan}=require('./games/vault/vault-lan');
const {createGolfLan}=require('./games/golf/golf-lan');
const {createGolfLocker}=require('./games/golf/golf-locker');
const {createManorLan}=require('./games/manor/manor-lan');
const {createAdventureLan}=require('./games/adventure/adventure-lan');
const {createSheepLan,demo:sheepDemo}=require('./games/sheep/sheep-lan');
const {loadSurveyPacks,createSurveyDeck}=require('./games/survey/survey-content');
const {loadFortunePacks,createFortuneDeck}=require('./games/fortune-wheel/fortune-wheel-content');
const {joinOptions,qrMatrix}=require('./lan-qr');
const {buildGlory}=require('./glory');
const {summaryFor,creditStatus,recredited}=require('./winner-results');
const {createIdentity}=require('./player-identity');
const {childProfile,ADULT_GAMES}=require('./family-roles');
const {createCardsEngine,summarizeCards,cardsVoiceContent,createCardsUsage,loadCardsPacks,demoCardsBank}=require('./games/cards/cards-engine');
const cardsDialogue=require('./dialogue/stupidity');
const {voices,defaultVoices}=require('./voice-engine');
const {createStudio,createVoiceStack,localAdmin}=require('./voice-studio');
const {createBank}=require('./voice-bank');
const avatarColours=require('./avatars/legacy-bridge');
const boxes=require('./avatars/cosmetics').mystery;
const saves=require('./game-save');
const avatars = ['🦊','🐼','🦁','🐸','🐱','🐵','🐨','🐙','🐶','🐧','🦉','🐯','🐻','🐰','🦄','🐲','🐝','🐹','🦝','🦦','🦖','🐥','🐮','🐷'];
const emotes = new Set(['👏','😂','❤️','🔥','🙌','😮','🎉','👍','👎','😡','jump','wave','dance','cheer','laugh','shock','bow','spin']);
const developmentGame=require('./glory').developmentGame;
const games = ['fortunes','avalie','sheep','fortunewheel','wizardingworld','journey','bomb','undercover','above','bingo','traitors','lyrics','marble','bluff','ranking','draw','lost','vault','escape','auction','press','one','chase','pointless','quiz','couples','reaction','musicbingo','stupidity','golf','manor'];
// Match launch and lobby setup must agree; dialogue availability is independent of playability.
const playableGames=Object.freeze(['fortunes','stupidity','avalie','sheep','fortunewheel','wizardingworld','lost','vault','golf','manor']);
function fail(message,status=400){throw Object.assign(new Error(message),{status});}
function createRoom(now=Date.now, {historyFile=null, fast=false, privatePacks=null, packUsageFile=null, fortunePacks=[], fortuneUsageFile=null, lostPacks=[], lostUsageFile=null, sessionFile=null, diagnostics=null, studio=createStudio(),sheepPaths={},cardsBank=demoCardsBank,cardsTimers=null}={}){
  const members = new Map();
  let remoteUpdateEnabled=false,remoteUpdateRequest=null,remoteUpdateStatus='Not checked';
  function updateQueue(){if(remoteUpdateRequest&&now()-remoteUpdateRequest.at>3600000)remoteUpdateRequest=null;return remoteUpdateRequest;}
  function updateAccess(enabled,status,clearId){const next=enabled===true,detail=String(status||'').slice(0,160),clear=!!remoteUpdateRequest&&(!next||remoteUpdateRequest.id===clearId);if(remoteUpdateEnabled!==next||remoteUpdateStatus!==detail||clear){remoteUpdateEnabled=next;remoteUpdateStatus=detail;if(clear)remoteUpdateRequest=null;touch();}}
  function updateInfo(){return {enabled:remoteUpdateEnabled,request:updateQueue(),status:remoteUpdateStatus};}
  let revision=0, selectedGame=null, hostPlays=true, bots=0, guidePage=null, setup=null, guideEpoch=0, matchHadBots=null, matchConfig=null, matchRosterKey=null, resultScene=null,pauseRequest=null,refreshEpoch=0;
  let autoPause=false,tvOutage=null,tvArmed=false,tvGrace=0,tvChecked=0,tvSince=null,onAutoPause=()=>{};
  const ready=new Set();let gloryCache=null,gloryCount=-1;
  const familyGlory=()=>{const credits={};for(const p of identities.list()){const key=identities.canonical(p.id),n=identities.cashGrants(p.id).reduce((t,r)=>t+r.amount,0);if(n)credits[key]={pence:n,avatar:p.colour?(String(p.colour).startsWith('colour:')?p.colour:'colour:'+p.colour):undefined};}const sig=results.length+':'+JSON.stringify(credits);if(gloryCount!==sig){gloryCache=buildGlory(results,identities.display,identities.canonical,credits);gloryCount=sig;}return gloryCache;};
  const lobbyDialogue=require('./dialogue/lobby');
  const primaryLobbyAudio=m=>{const tv=[...members.values()].find(x=>x.role==='tv'&&x.online);return tv?tv.id===m.id:m.role==='host';};
  const votes={}, reactions={}, boxOpenings={};
  const touch=()=>revision++;
  let gameplayStress=null;
  const stressSessions=new Map();
  let results=[];
  if(historyFile)try{results=JSON.parse(fs.readFileSync(historyFile,'utf8'));if(!Array.isArray(results))results=[];}catch(e){if(e.code!=='ENOENT')console.error('History load failed',e.message);}
  const identities=createIdentity(historyFile?historyFile+'.profiles.json':null,results);
  function saveHistory(){if(!historyFile)return;fs.writeFileSync(historyFile+'.tmp',JSON.stringify(results,null,2));fs.renameSync(historyFile+'.tmp',historyFile);}
  // Actual card/wheel draws grant a persistent per-profile match receipt.
  function luckyProfile(game,id,playerId){if(!id||matchHadBots!==false||selectedGame!==game||!['avalie','fortunes','sheep','stupidity'].includes(game))return null;const m=[...members.values()].find(p=>p.id===playerId&&p.role!=='tv'&&p.profileId);if(!m)return null;const profile=identities.canonical(m.profileId),old=boxes.normalise(identities.get(profile)?.bloobie),key=game+':'+id;if(old.luckyClaims.includes(key)||old.gifts>=boxes.items.length-old.owned.length)return null;return {profile,old,key};}
  const luckyAvailable=(game,id,playerId)=>!!luckyProfile(game,id,playerId);
  const luckyRequest=key=>'lucky-'+createHash('sha256').update(key).digest('hex').slice(0,32);
  function luckyGrant(game,id,playerId){const p=luckyProfile(game,id,playerId);if(!p)return false;try{const next=boxes.openLucky(p.old,p.key,luckyRequest(p.key),()=>randomBytes(4).readUInt32BE()/4294967296,now());if(next.revision===p.old.revision)return false;identities.mutateBloobie(p.profile,()=>next);touch();return true;}catch(e){console.error('Lucky discovery save failed:',e.message);return false;}}
  function collectLuckyDiscoveries(r){const id=r.matchId||r.id,key=r.gameId+':'+id;return (r.players||[]).filter(p=>p.profileId&&!p.bot&&boxes.normalise(identities.get(p.profileId)?.bloobie).luckyClaims.includes(key)).map(p=>({id:p.id,name:p.name}));}
  const cardsUsageFile=historyFile?historyFile+'.cards-pack-usage.json':null;
  const cardsUsage=createCardsUsage({key:s=>createHash('sha256').update(String(s).normalize('NFC').trim().toLowerCase()).digest('hex'),read:()=>cardsUsageFile?JSON.parse(fs.readFileSync(cardsUsageFile,'utf8')):[],write:rows=>{if(cardsUsageFile){fs.writeFileSync(cardsUsageFile+'.tmp',JSON.stringify(rows));fs.renameSync(cardsUsageFile+'.tmp',cardsUsageFile);}}});
  let voiceBank=null;const options={fast,onChange:touch,luckyAvailable,luckyGrant,prepareVoice:(text,slot,priority)=>voiceBank?.prepare('fortunes',text,slot,priority),prepareMatchVoice:lines=>voiceBank?.prepareMatch('fortunes',lines),chooseVoice:(text,opts)=>voiceBank?.choose('fortunes',text,opts),voiceAssignment:()=>studio.assignment('fortunes'),onResult:r=>{if(gameplayStress){gameplayStress.result={...r,gloryEligible:false};touch();return;}if((r.matchId||r.id)&&results.some(x=>x.gameId===r.gameId&&(x.matchId||x.id)===(r.matchId||r.id)))return;r.gloryEligible=matchHadBots===false&&r.gloryEligible!==false;for(const p of r.players||[]){const member=[...members.values()].find(m=>m.id===p.id);if(member?.profileId)p.profileId=member.profileId;const colour=p.baseColour||p.avatar;if(avatarColours.palette.includes(colour))p.baseColour=colour;}for(const p of r.winningPlayers||[]){const member=[...members.values()].find(m=>m.id===p.id);if(member?.profileId)p.profileId=member.profileId;}r.luckyDiscoveries=collectLuckyDiscoveries(r);r.playedAt=now();results.push(r);diagnostics?.result(r);try{saveHistory();}catch(e){console.error('History save failed',e.message);}touch();}};
  const survey=createEngine({...options,prepareNames:lines=>voiceBank?.prepareMatch('fortunes',lines),nameProgress:()=>{const p=voiceBank?.preparation();return p?.game==='fortunes'?p:null;},cancelNames:()=>voiceBank?.cancelPreparation('fortunes')}), cards=createCardsEngine({...options,...(cardsTimers||{}),bank:cardsBank,usage:cardsUsage,script:cardsDialogue,onCardActivity:x=>diagnostics?.cardActivity?.(x),prepareNames:names=>voiceBank?.prepareMatch('stupidity',names),prepareContent:(text,priority)=>voiceBank?.prepareCards(text,priority),nameProgress:()=>{const p=voiceBank?.preparation();return p?.game==='stupidity'?p:null;},cancelNames:()=>voiceBank?.cancelPreparation('stupidity'),choosePrepared:texts=>voiceBank?.chooseSequence('stupidity',texts),presenterName:()=>{const a=studio.assignment('stupidity');return (a.explicit&&studio.catalog().find(p=>p.id===a.primary)?.name)||'Jack';}}), surveyDeck=createSurveyDeck(privatePacks,packUsageFile);let surveyMode=results.findLast(r=>r.gameId==='fortunes')?.contentMode||'demo',cardsMode=results.findLast(r=>r.gameId==='stupidity')?.recordMode||'family';
  const cardRecordMode=r=>r.recordMode==='family'?'family':'test';
  const activeCardsMode=()=>bots>0?'test':cardsMode;
  const cardRecords=mode=>results.filter(r=>r.gameId==='stupidity'&&cardRecordMode(r)===mode);
  const adventure=createAdventureLan({...options,now,preparePrankVoice:(text)=>voiceBank?.prepare('avalie',text,1,25),nameProgress:()=>{const p=voiceBank?.preparation();return p?.game==='avalie'?p:null;}});
  const sheep=createSheepLan({...options,...sheepPaths,now,prepareLive:(text,slot,priority)=>voiceBank?.prepare('sheep',text,slot,priority),prepareNames:lines=>voiceBank?.prepareMatch('sheep',lines),nameProgress:()=>{const p=voiceBank?.preparation();return p?.game==='sheep'?p:null;},cancelNames:()=>voiceBank?.cancelPreparation('sheep'),chooseVoice:(text,opts)=>voiceBank?.choose('sheep',text,opts),chooseSequence:parts=>voiceBank?.chooseSequence('sheep',parts),presenterName:()=>studio.catalog().find(p=>p.id===studio.assignment('sheep').primary)?.name||'Emma'});
  const fortuneDeck=createFortuneDeck(fortunePacks,fortuneUsageFile);
  // Real cosmetic boxes use a profile-bound, idempotent receipt. Development, demo and bot matches never grant one.
  function grantFortuneTreasureBox(id,playerId){if(selectedGame!=='fortunewheel'||matchHadBots!==false||gameplayStress||!(/^[a-f0-9]{24}$/).test(id))return false;const member=[...members.values()].find(p=>p.id===playerId&&p.role!=='tv'&&p.profileId);if(!member)return false;const profile=identities.canonical(member.profileId),old=boxes.normalise(identities.get(profile)?.bloobie),key='fortunewheel:'+id;if(old.luckyClaims.includes(key))return true;const next=boxes.luckyDiscovery(old,key,0,1);if(next.revision===old.revision)return false;identities.mutateBloobie(profile,()=>next);touch();return true;}
  const fortuneWheel=createFortuneWheel({...options,now,onChange:touch,grantTreasureBox:grantFortuneTreasureBox,prepareNames:lines=>{if(studio.published('fortunewheel'))voiceBank?.prepareMatch('fortunewheel',lines);},cancelNames:()=>voiceBank?.cancelPreparation('fortunewheel'),chooseVoice:(text,opts)=>studio.published('fortunewheel')?voiceBank?.choose('fortunewheel',text,opts):null,chooseJoint:parts=>studio.published('fortunewheel')?voiceBank?.chooseJoint('fortunewheel',parts):null});
  function grantWizardBeanBox(id,playerId,receipt){if(selectedGame!=='wizardingworld'||matchHadBots!==false||!(/^[a-f0-9]{32}$/).test(id)||!Number.isSafeInteger(receipt))return false;const m=members.get(playerId)||[...members.values()].find(q=>q.id===playerId);if(!m?.profileId||m.role==='tv')return false;const profile=identities.canonical(m.profileId),old=boxes.normalise(identities.get(profile)?.bloobie),key='wizardingworld:'+id+':'+receipt;if(old.luckyClaims.includes(key))return true;const next=boxes.luckyDiscovery(old,key,0,1);if(next.revision===old.revision)return false;identities.mutateBloobie(profile,()=>next);touch();return true;}
  const wizarding=createWizardingLan({now,fast,onChange:touch,onResult:options.onResult,grantBeanBox:grantWizardBeanBox,chooseVoice:(text,opts)=>studio.published('wizardingworld')?voiceBank?.choose('wizardingworld',text,opts):null,chooseSequence:parts=>studio.published('wizardingworld')?voiceBank?.chooseSequence('wizardingworld',parts):null,prepareNames:lines=>voiceBank?.prepareMatch('wizardingworld',lines),cancelNames:()=>voiceBank?.cancelPreparation('wizardingworld')});
  const lostDeck=lostContent.createDeck(lostPacks,lostUsageFile);
  const lost=createLostLan({now,fast,onChange:touch,onResult:options.onResult,deck:lostDeck,chooseVoice:(text,opts)=>studio.published('lost')?voiceBank?.choose('lost',text,opts):null});
  const vault=createVaultLan({now,fast,onChange:touch,onResult:options.onResult,chooseVoice:(text,opts)=>studio.published('vault')?voiceBank?.choose('vault',text,opts):null});
  const golfLocker=createGolfLocker(historyFile?historyFile+'.golf-locker.json':null);
  const golf=createGolfLan({now,fast,onChange:touch,onResult:options.onResult,locker:golfLocker,lockerKey:p=>p.profileId?identities.canonical(p.profileId):null,prepareNames:lines=>{if(studio.published('golf'))voiceBank?.prepareMatch('golf',lines)},cancelNames:()=>voiceBank?.cancelPreparation('golf'),chooseVoice:(text,opts)=>studio.published('golf')?voiceBank?.choose('golf',text,opts):null});
  const manor=createManorLan({now,fast,onChange:touch,onResult:options.onResult,isOnline:id=>[...members.values()].some(m=>m.id===id&&m.online),chooseVoice:(text,opts)=>studio.published('manor')?voiceBank?.choose('manor',text,opts):null});
  const current=()=>manor.active()?manor:golf.active()?golf:vault.active()?vault:lost.active()?lost:wizarding.active()?wizarding:fortuneWheel.active()?fortuneWheel:sheep.active()?sheep:adventure.active()?adventure:cards.active()?cards:survey;
  const engine={active:()=>survey.active()||cards.active()||adventure.active()||sheep.active()||fortuneWheel.active()||wizarding.active()||lost.active()||vault.active()||golf.active()||manor.active(),view:(...a)=>current().view(...a),command:(m,c)=>current().command(m,c,[...members.values()].some(x=>x.role==='tv'&&x.online)),start:(...a)=>(selectedGame==='stupidity'?cards:survey).start(...a),stop:()=>{survey.stop();cards.stop();adventure.stop();sheep.stop();fortuneWheel.stop();wizarding.stop();lost.stop();vault.stop();golf.stop();manor.stop();},testState:()=>current().testState()};
  // Private one-shot handover. Never served by the static file routes.
  const saveEngines={fortunes:survey,stupidity:cards,sheep,avalie:adventure,fortunewheel:fortuneWheel,wizardingworld:wizarding,lost,vault,golf};
  const wizardSaveFile=sessionFile?sessionFile+'.wizarding-save.json':null;
  let wizardSave=null;if(wizardSaveFile)try{const data=JSON.parse(fs.readFileSync(wizardSaveFile,'utf8'));if(data?.record?.id==='wizardingworld'&&data.record.data?.g&&Number.isFinite(data.created))wizardSave=data;}catch(e){if(e.code!=='ENOENT')console.error('Wizarding save read failed:',e.message);}
  const wizardSaveSummary=()=>wizardSave?{created:wizardSave.created,round:wizardSave.record.data.g.round,players:wizardSave.record.data.g.players.length,bots:wizardSave.record.data.g.players.filter(p=>p.bot).length,compatible:saves.compatible(wizardSave.record)}:null;
  let handover=null,restoreNotice=null;
  function saveHandover(returnLobby=false){
    if(!sessionFile)fail('Session handover is not configured.',409);
    if(gameplayStress)stopGameplayStress();
    let matchSave=null;const hadMatch=engine.active();if(hadMatch&&!returnLobby){try{matchSave=saves.capture(selectedGame,current());}catch(e){console.error('Checkpoint unavailable:',e.message);}}
    const data={schema:1,created:Date.now(),revision,selectedGame,hostPlays,bots,guidePage,votes,matchHadBots,matchConfig,matchRosterKey,resultScene,members:[...members],surveyMode,cardsMode,hadMatch,matchSave,returnLobby:!!returnLobby};
    fs.writeFileSync(sessionFile+'.tmp',JSON.stringify(data),{mode:0o600});fs.renameSync(sessionFile+'.tmp',sessionFile);if(hadMatch)engine.stop();
  }
  function restoreHandover(){
    if(!sessionFile||!fs.existsSync(sessionFile))return;
    try{
      const d=JSON.parse(fs.readFileSync(sessionFile,'utf8'));
      if(d.schema!==1||!Number.isFinite(d.created)||Date.now()-d.created>86400000||!Array.isArray(d.members)||d.members.length>12||!Number.isSafeInteger(d.revision))throw Error('Invalid or expired handover');
      const ids=new Set(),tokens=new Set();
      for(const [token,m] of d.members){if(!/^[a-f0-9]{48}$/.test(token)||tokens.has(token)||!m||!['host','player','tv'].includes(m.role)||! /^[a-f0-9]{20}$/.test(m.id)||ids.has(m.id)||typeof m.name!=='string')throw Error('Invalid saved member');tokens.add(token);ids.add(m.id);}
      if(d.members.filter(([,m])=>m.role==='host').length>1)throw Error('Duplicate host');
      for(const [token,m] of d.members){identities.restoreMember(m);members.set(token,{...m,lastSeen:now(),online:false});}
      selectedGame=games.includes(d.selectedGame)?d.selectedGame:null;hostPlays=d.hostPlays!==false;bots=Math.max(0,Math.min(7,Number(d.bots)||0));guidePage=Number.isInteger(d.guidePage)?d.guidePage:null;matchHadBots=typeof d.matchHadBots==='boolean'?d.matchHadBots:null;matchConfig=d.matchConfig&&typeof d.matchConfig==='object'?d.matchConfig:null;matchRosterKey=typeof d.matchRosterKey==='string'?d.matchRosterKey:null;resultScene=d.resultScene||null;
      for(const [id,v] of Object.entries(d.votes||{}))if(games.includes(id))votes[id]=v;
      surveyMode=d.surveyMode||surveyMode;cardsMode=d.cardsMode||cardsMode;revision=d.revision+1;handover=d.created;restoreNotice='Update complete. Welcome back!';
      if(d.returnLobby){engine.stop();guidePage=null;resultScene=null;matchHadBots=null;matchConfig=null;matchRosterKey=null;restoreNotice='Update complete. Everyone is back in the lobby.';}else if(d.hadMatch){if(d.matchSave?.id===selectedGame&&saves.restore(d.matchSave,saveEngines)){restoreNotice='Update complete. Your game has resumed.';}else{engine.stop();guidePage=null;restoreNotice='Update complete. This game could not safely resume. Everyone is back in the lobby.';if(d.matchSave)try{fs.writeFileSync(sessionFile+'.incompatible',JSON.stringify(d.matchSave),{mode:0o600});}catch{}}}
      fs.unlinkSync(sessionFile);
    }catch(e){members.clear();console.error('Session handover restore failed:',e.message);try{fs.renameSync(sessionFile,sessionFile+'.rejected')}catch{}}
  }
  restoreHandover();
  const HOST_GRACE=45000;
  // Child profiles (family-roles.js) only host when no other player is connected.
  const isChild=m=>!!m&&m.role!=='tv'&&!!childProfile(identities.canonical(m.profileId));
  const boxPriceFor=m=>childProfile(identities.canonical(m?.profileId))?.boxPrice;
  const childHosting=()=>isChild([...members.values()].find(x=>x.role==='host'));
  // Cards of Stupidity skips the 18+ confirmation when no child profile is connected.
  const childPresent=()=>[...members.values()].some(x=>x.online&&isChild(x));
  // Include disconnected child members: they can rejoin an existing match.
  const adultPackBlocked=()=>[...members.values()].some(x=>isChild(x));
  const requireAdultPack=config=>{if(config.pack==='adult'&&(adultPackBlocked()||config.adultConfirmed!==true))fail('After Dark requires an adult-only party and explicit confirmation.',403);};
  const onlineAdults=except=>[...members.values()].filter(x=>x!==except&&x.role!=='tv'&&x.online&&!isChild(x));
  function promote(next){
    const old=[...members.values()].find(x=>x.role==='host');
    if(!next||next.role==='tv'||next===old)return;
    if(old)old.role='player';
    next.role='host';setup=null;guidePage=null;guideEpoch++;ready.clear();
    if(isChild(next)&&ADULT_GAMES.includes(selectedGame))selectedGame=null;
    // A transferred host should play by default unless the lobby is already at capacity.
    if(!engine.active())hostPlays=[...members.values()].filter(x=>x.role!=='tv').length+bots<=8;
    if(!hostPlays)for(const v of Object.values(votes))delete v[next.id];
    touch();
  }
  function electHost(){
    const host=[...members.values()].find(m=>m.role==='host');
    // A child host hands over as soon as any adult player is connected.
    if(host&&isChild(host)){const adult=onlineAdults(host).find(x=>x.role==='player');if(adult){promote(adult);return;}}
    if(host&&(host.online||now()-host.lastSeen<HOST_GRACE))return;
    const online=[...members.values()].filter(m=>m.role==='player'&&m.online),next=online.find(x=>!isChild(x))||online[0];
    if(next)promote(next);
  }
  function sweep(){
    for(const [token,m] of members){
      const online=now()-m.lastSeen<15000;
      if(m.online!==online){m.online=online;diagnostics?.device(m.id,m.role,online);touch();}
      if(!engine.active()&&now()-m.lastSeen>=600000){members.delete(token);for(const v of Object.values(votes))delete v[m.id];delete reactions[m.id];touch();}
    }
    electHost();
  }
  // The TV picture is needed to play, so a lost screen pauses the match until the host resumes it.
  const TV_SILENT=8000;
  const activeView=()=>{const m=[...members.values()].find(x=>x.role==='host')||[...members.values()][0];return m&&engine.active()?{m,view:engine.view(m,[...members.values()].some(x=>x.role==='tv'&&x.online))}:null;};
  const pauseTypes={fortunes:'pause',stupidity:'pause',sheep:'sheepPause',fortunewheel:'fwPause',wizardingworld:'wizardPause',avalie:'adventurePause',lost:'lostPause',vault:'vaultPause',golf:'golfPause',manor:'manorPause'};
  // Some moments (loading, How to Play) cannot be paused. Those stay pending and are retried while the picture is away.
  function pauseForTV(){
    const now_=activeView();if(!now_?.view||now_.view.id!==tvOutage?.matchId||now_.view.done){tvOutage=null;return;}
    const {m,view:v}=now_;
    // Cards hides its own pause flag while loading and its command is a toggle, so wait for the game to begin.
    if(!v.paused&&v.phase!=='loading')try{engine.command({...m,role:'host'},{type:pauseTypes[v.gameId],match:v.id,matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex,value:true});}catch{}
    if(activeView()?.view?.paused){tvOutage.pending=false;pauseRequest=null;touch();}
  }
  function tvLost(reason,name=null){
    if(gameplayStress||reason!=='reported'&&!autoPause)return;
    const v=activeView()?.view;if(!v||v.done)return;
    tvOutage={matchId:v.id,reason,name,at:now(),back:reason==='reported'||reason==='graphics',pending:true};
    pauseForTV();touch();
  }
  function tvBack(reason){if(tvOutage?.reason!==reason||tvOutage.back)return;if(tvOutage.pending)tvOutage=null;else tvOutage.back=true;touch();}
  function watchTV(){
    const t=now(),gap=t-tvChecked;tvChecked=t;
    if(!engine.active()){tvOutage=null;tvArmed=false;tvSince=null;return;}tvSince??=t;
    // A long gap between checks means this PC stalled or slept, so every device looks silent.
    if(gap>3000)tvGrace=t+TV_SILENT;
    const tvs=[...members.values()].filter(x=>x.role==='tv');
    // Only a TV that has answered since the match began can go missing from it.
    if(tvs.some(x=>t-x.lastSeen<TV_SILENT)){tvArmed||=tvs.some(x=>x.lastSeen>tvSince);tvBack('screen');}
    else if(!tvs.length)tvArmed=false;
    else if(tvArmed&&t>=tvGrace){tvArmed=false;tvLost('screen');}
    if(tvOutage?.pending){if(tvOutage.back&&t-tvOutage.at>15000)tvOutage=null;else pauseForTV();}
  }
  // Messages from display-watch.js about the screens plugged into this PC.
  function displaySignal(x){
    const v=activeView()?.view;diagnostics?.displaySignal?.({match:v,selectedGame},x);
    if(x.event==='restored'){tvBack('hdmi');return;}
    if(x.event!=='lost'&&!(x.event==='graphics'&&x.provider==='Display'))return;
    // Only matters when nobody has another working Play Box screen elsewhere.
    const online=[...members.values()].filter(m=>m.online),tvs=online.filter(m=>m.role==='tv'),screens=tvs.length?tvs:online.filter(m=>m.role==='host');
    if(screens.length&&screens.every(m=>m.localDisplay))tvLost(x.event==='lost'?'hdmi':'graphics');
  }
  function noteDisplay(token,local){const m=members.get(token);if(m)m.localDisplay=local;}
  function tvNotice(match){
    if(!match||tvOutage?.matchId!==match.id||tvOutage.pending)return null;
    if(!match.paused){tvOutage=null;return null;}
    return {reason:tvOutage.reason,name:tvOutage.name,at:tvOutage.at,back:tvOutage.back};
  }
  function identify(token){
    sweep();watchTV();
    const simulated=stressSessions.get(token);if(simulated&&gameplayStress&&now()<gameplayStress.until)return simulated;
    const m=members.get(token);
    if(!m)fail('Session expired. Join the party again.',401);
    if(!m.online){m.online=true;diagnostics?.device(m.id,m.role,true);touch();}
    m.lastSeen=now();electHost();return m;
  }
  function syncParticipation(m){if(m.role==='tv'||!m.profileId)return;const played=familyGlory().all.players.find(p=>p.key===identities.canonical(m.profileId))?.played||0,old=boxes.normalise(identities.get(m.profileId)?.bloobie),next=boxes.participation(old,played);if(next.participationClaimed!==old.participationClaimed){try{identities.mutateBloobie(m.profileId,()=>next);touch()}catch(e){console.error('Participation reward save failed:',e.message);}}}
  function cosmeticNews(){const profiles=identities.list().map(p=>({name:p.name,box:boxes.normalise(identities.get(p.id)?.bloobie)})),recent=profiles.flatMap(p=>(p.box.openings.length?p.box.openings:p.box.last?[{item:p.box.last.item,request:p.box.last.request,at:0}]:[]).map(o=>({...o,name:p.name}))).sort((a,b)=>b.at-a.at).slice(0,5),out=recent.map(o=>{const item=boxes.item(o.item);return o.name+' unlocked '+item.name+' from a Mystery Box. '+({Legendary:'Legendary',Rare:'Rare',Uncommon:'Stylish',Common:'Fresh'}[item.rarity])+'.';});const opened=profiles.map(p=>({name:p.name,n:p.box.owned.filter(id=>!boxes.item(id)?.starter).length})).sort((a,b)=>b.n-a.n);if(opened[0]?.n)out.push(opened[0].name+' leads the cosmetic collection with '+opened[0].n+' of '+boxes.items.filter(x=>!x.starter).length+' unlocks. Collector.');const total=opened.reduce((n,p)=>n+p.n,0);if(total)out.push(total+' cosmetics unlocked across the family. Variety.');return out;}
  // Glory and match results show each player's last known Bloobie (saved profile colour + cosmetics incl. hat/tint), not the colour stored in old records.
  function profileLook(key,fallback){const nk=String(key||'').trim().toLowerCase(),byName=identities.get(key)?null:identities.list().find(x=>String(x.name||'').trim().toLowerCase()===nk),full=identities.get(key)||(byName&&identities.get(byName.id));if(!full)return null;return {avatar:full.colour||fallback||null,bloobie:boxes.appearance(full.bloobie)};}
  function gloryLooks(g){const looks={};const add=(key,avatar)=>{if(!key||Object.hasOwn(looks,key))return;const l=profileLook(key,avatar);if(l)looks[key]=l;};for(const p of g.all.players)add(p.key,p.avatar);for(const s of Object.values(g.games||{})){for(const p of s.players||[])add(p.key,p.avatar);for(const c of s.champions||[])add(c.key,c.avatar);}return looks;}
  const familyGloryView=()=>{const g=familyGlory();return {...g,looks:gloryLooks(g)};};
  function decorateSummaryLooks(summary,record){for(const p of summary.players||[]){if(p.bot)continue;const row=record?.players?.find(x=>x.id===p.id),live=roster().find(x=>x.id===p.id&&x.bloobie);const l=row?.profileId?profileLook(identities.canonical(row.profileId),p.avatar):live?{avatar:live.avatar,bloobie:live.bloobie}:null;if(l){p.avatar=l.avatar||p.avatar;p.bloobie=l.bloobie;}}return summary;}
  const lifetimeFor=m=>{const row=familyGlory().all.players.find(p=>p.key===identities.canonical(m.profileId));const grants=identities.cashGrants(m.profileId).reduce((n,r)=>n+r.amount,0);return Math.max(0,(row?.cash||0)-(row?.credited||0))+grants;};
  function roster(){
    const all=[...members.values()].filter(m=>m.role!=='tv');
    all.sort((a,b)=>Number(b.role==='host')-Number(a.role==='host'));
    return all.map(m=>({id:m.id,profileId:m.profileId||null,name:m.name,avatar:m.avatar,bloobie:boxes.appearance(identities.get(m.profileId)?.bloobie),partyHost:m.role==='host',contestant:m.role!=='host'||hostPlays,bot:false,online:m.online}))
      .concat(Array.from({length:bots},(_,i)=>({id:'bot-'+i,name:selectedGame==='stupidity'?(i===0?'Rando':'Rando '+(i+1)):'Bot '+(i+1),avatar:avatarColours.palette[i%avatarColours.palette.length],partyHost:false,contestant:true,bot:true,online:true})));
  }
  function setupContestants(){return roster().filter(p=>p.contestant&&p.online);}
  function setupTeamPicks(){const picks=setup?.teamPicks||{};return Object.fromEntries(setupContestants().filter(p=>!p.bot&&(picks[p.id]===0||picks[p.id]===1)).map(p=>[p.id,picks[p.id]]));}
  function setupCanStart(){const ps=setupContestants();if(selectedGame==='wizardingworld'&&(ps.length<2||ps.length>8))return false;if(selectedGame==='lost'&&(ps.length<4||ps.length>8||ps.every(p=>p.bot)||![...members.values()].some(x=>x.role==='tv'&&x.online)))return false;if(selectedGame==='vault'&&(ps.length<1||ps.length>8||ps.every(p=>p.bot)||![...members.values()].some(x=>x.role==='tv'&&x.online)))return false;if(selectedGame==='golf'&&(ps.length<1||ps.length>8||ps.every(p=>p.bot)||![...members.values()].some(x=>x.role==='tv'&&x.online)))return false;if(selectedGame==='manor'&&(ps.length<4||ps.length>8||ps.every(p=>p.bot)||![...members.values()].some(x=>x.role==='tv'&&x.online)))return false;if(!ps.every(p=>p.bot||p.partyHost||ready.has(p.id)))return false;if(setup?.teamMode!=='players')return true;const picks=setupTeamPicks(),max=Math.ceil(ps.length/2);return ps.filter(p=>!p.bot).every(p=>Object.hasOwn(picks,p.id))&&[0,1].every(t=>Object.values(picks).filter(x=>x===t).length<=max);}
  function pickedLineup(){const picks=setupTeamPicks();for(const p of setupContestants().filter(p=>p.bot)){const n=[0,1].map(t=>Object.values(picks).filter(x=>x===t).length);picks[p.id]=n[0]<=n[1]?0:1;}return picks;}
  function glory(mode='demo'){
    const by=new Map();
    for(const r of results.filter(r=>(r.gameId==='stupidity'?(cardRecordMode(r)==='family'?'full':'demo'):(r.contentMode||'demo'))===mode))for(const p of r.players||[]){
      if(r.gameId==='stupidity'&&r.recordMode==='family'&&p.bot)continue;const key=p.name.trim().toLowerCase(),row=by.get(key)||{name:p.name,avatar:p.avatar,played:0,wins:0,draws:0,cash:0,prizes:0,correct:0,top:0};
      row.played++;row.wins+=Number(['stupidity','avalie','sheep','dicebluff'].includes(r.gameId)?r.winnerIds?.includes(p.id):r.winner===p.team);row.draws+=Number(['stupidity','avalie','sheep','dicebluff'].includes(r.gameId)?!(r.winnerIds?.length):r.winner===-1);
      row.cash+=p.stats?.winningsPence||0;row.prizes+=(p.stats?.prizes||[]).reduce((sum,x)=>sum+(x.valuePence||0),0);row.correct+=p.stats?.correct||0;row.top+=p.stats?.top||0;
      by.set(key,row);
    }
    return [...by.values()].sort((a,b)=>b.wins-a.wins||b.cash-a.cash||a.name.localeCompare(b.name));
  }
  function surveyStats(){const rows=results.filter(r=>r.gameId==='fortunes'&&(r.contentMode||'demo')===surveyMode),by=new Map();for(const r of rows)for(const p of r.players||[]){let key=p.name.trim().toLowerCase(),x=by.get(key)||{name:p.name,wins:0,cash:0,correct:0};x.wins+=Number(r.winner===p.team);x.cash+=p.stats?.winningsPence||0;x.correct+=p.stats?.correct||0;by.set(key,x)}let players=[...by.values()].sort((a,b)=>b.wins-a.wins||b.cash-a.cash);const colours=Object.fromEntries([...new Set(rows.flatMap(r=>r.teamColours||[]))].map(n=>[n,{played:rows.filter(r=>r.teamColours?.includes(n)).length,wins:rows.filter(r=>r.winner>=0&&r.teamColours?.[r.winner]===n).length}]));return {played:rows.length,teamColours:colours,players,correct:players.reduce((n,p)=>n+p.correct,0),cash:players.reduce((n,p)=>n+p.cash,0),mode:surveyMode}}
  const rosterKey=()=>roster().filter(p=>p.contestant&&p.online).map(p=>p.id).sort().join('|');
  function winnerState(match){
    const summary=summaryFor(match,gameplayStress?.result?[...results,gameplayStress.result]:results);if(!summary)return null;
    const champions=familyGlory().games[match.gameId]?.champions||[],record=results.findLast(r=>r.gameId===match.gameId&&(r.matchId||r.id)===match.id);if(record&&require('./glory').eligible(record))for(const p of summary.players){const row=record.players?.find(x=>x.id===p.id),key=row?.profileId?identities.canonical(row.profileId):String(row?.name||p.name||'').trim().toLowerCase();p.streak=champions.find(c=>c.key===key)?.streak||0;}decorateSummaryLooks(summary,record);
    if(resultScene?.id!==match.id)resultScene={id:match.id,at:now(),opened:false};
    const delay=['fortunes','avalie','fortunewheel','sheep','stupidity'].includes(match.gameId)?0:6500;
    if(!resultScene.opened&&now()-resultScene.at>=delay){resultScene.opened=true;touch();}
    const all=summary.awards||[],count=match.gameId==='fortunewheel'?match.awardsShown:all.length;return {...summary,luckyDiscoveries:results.findLast(r=>r.gameId===match.gameId&&(r.matchId||r.id)===match.id)?.luckyDiscoveries||[],awardsTotal:match.gameId==='fortunewheel'?match.awardsTotal:all.length,awardsShown:count,awardPresenting:!!match.awardPresenting,shown:resultScene.opened,replayAvailable:!!matchConfig&&matchRosterKey===rosterKey()};
  }
  // Cache only historical aggregates, never a player-specific snapshot.
  // History is append-only within a room; content mode changes select a new cache entry.
  let historySummaryCount=-1;
  const historySummaries=new Map();
  function historySummary(key,build){
    if(historySummaryCount!==results.length){historySummaryCount=results.length;historySummaries.clear();}
    if(!historySummaries.has(key))historySummaries.set(key,build());
    // Keep in-process callers isolated just like HTTP JSON consumers.
    return structuredClone(historySummaries.get(key));
  }
  const stressGames=['fortunes','stupidity','sheep','avalie','fortunewheel','wizardingworld','lost','vault','golf','manor'];
  function startStressMatch(){
    const run=gameplayStress;
    const players=roster().filter(p=>p.contestant&&p.online).map((p,i)=>({...p,bot:true,profileId:null,name:i===0?'Bot 8':p.name}));
    run.result=null;run.doneAt=null;resultScene=null;matchHadBots=true;
    if(run.game==='fortunes')survey.start(players,{length:'quick',autoAdvance:true,pacing:true,finale:true});
    else if(run.game==='stupidity')cards.start(players,{pack:'general',adultConfirmed:true,personal:false,recordMode:'test',limit:3});
    else if(run.game==='sheep')sheep.start(players,{pack:'demo',autoAdvance:true});
    else if(run.game==='avalie')adventure.start(players,{board:'capybara',size:'small',customiseWorld:true,endMode:'first',recordFamily:false});
    else if(run.game==='fortunewheel')fortuneWheel.start(players,{pack:'demo',rounds:3,bonus:true});
    else if(run.game==='lost')lost.start(players,{simulation:true,rounds:2,micTurns:2,seconds:30,howToOffer:false});
    else if(run.game==='vault')vault.start(players,{simulation:true,difficulty:'normal',showHowTo:false});
    else if(run.game==='golf')golf.start(players,{simulation:true,mode:'together',length:'mixed9',aimSeconds:10,showHowTo:false});
    else if(run.game==='manor')manor.start(players,{simulation:true,debate:'short',showHowTo:false});
    else wizarding.start(players,{recordFamily:false,simultaneous:true});
    run.matches++;touch();
  }
  function stopGameplayStress(){
    if(!gameplayStress)return;
    const prior=gameplayStress;clearTimeout(prior.timer);gameplayStress=null;stressSessions.clear();engine.stop();bots=prior.bots;hostPlays=prior.hostPlays;selectedGame=prior.previousGame;guidePage=prior.guidePage;matchHadBots=null;matchConfig=null;matchRosterKey=null;resultScene=null;pauseRequest=null;setup=null;ready.clear();for(const id of prior.ready)ready.add(id);touch();
  }
  function snapshot(m){
    if(gameplayStress&&now()>=gameplayStress.until)stopGameplayStress();
    adventure.tick();sheep.tick();fortuneWheel.tick();wizarding.tick();lost.tick();vault.tick();golf.tick();manor.tick();syncParticipation(m);
    const hasTV=[...members.values()].some(x=>x.role==='tv'&&x.online);
    let match=engine.view(m,hasTV);
    if(gameplayStress&&match?.done){
      const run=gameplayStress;run.doneAt??=now();
      // Leave the winner/awards presentation on screen before cycling another game.
      const dwell=now()-run.doneAt;
      if(dwell>=60000||dwell>=15000&&match.ceremonyReady!==false&&!match.awardPresenting){
        engine.stop();try{startStressMatch();}catch(e){console.error('Stress restart failed:',e.message);stopGameplayStress();}match=engine.view(m,hasTV);
      }
    }
    const p=roster(),winner=winnerState(match);if(cards.active()){const r=cards.testState().players.find(p=>p.rando===true);if(r)p.push({id:r.id,name:r.name,avatar:r.avatar,bot:true,rando:true,contestant:true,online:true,partyHost:false});}
    if(match?.mainScreen){const ids=match.gameId==='avalie'&&match.gate?.kind==='action'?(match.adventure.events||[]).filter(e=>e.type==='card'&&e.card?.[0]==='mysteryBox').map(e=>e.id):match.luckyRevealPlayer?[match.luckyRevealPlayer]:[];match.luckyOpenings=ids.flatMap(id=>{const member=p.find(x=>x.id===id),key=match.gameId+':'+match.id;if(!member?.profileId)return [];const profile=boxes.normalise(identities.get(member.profileId)?.bloobie),request=luckyRequest(key),opening=profile.openings.find(x=>x.request===request);return opening?[{id,name:member.name,request,reward:boxes.item(opening.item)}]:[];});}
    diagnostics?.state({match,selectedGame,roster:p,screenCount:[...members.values()].filter(x=>x.role==='tv'&&x.online).length});
    return {refreshEpoch,gameplayStress:gameplayStress?{until:gameplayStress.until,game:gameplayStress.game,matches:gameplayStress.matches,...(m.role==='host'&&identities.isDeveloper(m.profileId)?{sessions:[...stressSessions.keys()]}:{})}:null,handover,restoreNotice,...(m.role==='host'?{wizardSave:wizardSaveSummary(),wizardSaveEnabled:!!wizardSaveFile}:{}),voiceChoices:studio.choices(),voices:studio.catalog(),revision,selectedGame,hostPlays,bots,guidePage,setup:setup?{...structuredClone(setup),canStart:setupCanStart(),teamPicks:setupTeamPicks()}:null,guideEpoch,lobbyAudio:primaryLobbyAudio(m),lobbyPrepared:!!studio.assignment(selectedGame)?.explicit,ready:[...ready],familyGlory:familyGloryView(),cosmeticNews:cosmeticNews(),roster:p,screenCount:[...members.values()].filter(x=>x.role==='tv'&&x.online).length,hostOnline:[...members.values()].some(x=>x.role==='host'&&x.online),votes:structuredClone(votes),boxOpenings:Object.fromEntries(Object.entries(boxOpenings).filter(([,x])=>now()-x.at<5200)),reactions:Object.fromEntries(Object.entries(reactions).filter(([,v])=>now()-v.at<(v.shared?2800:1800))),serverTime:now(),pauseRequest:match&&pauseRequest?.matchId===match.id?pauseRequest:null,tvNotice:tvNotice(match),autoPause,match,winner,results:results.slice(-100),glory:historySummary('glory-demo',()=>glory()),productionGlory:historySummary('glory-full',()=>glory('full')),cardsStats:historySummary('cards-'+activeCardsMode(),()=>summarizeCards(cardRecords(activeCardsMode()))),cardsFamilyStats:historySummary('cards-family',()=>summarizeCards(cardRecords('family'))),cardsTestStats:historySummary('cards-test',()=>summarizeCards(cardRecords('test'))),cardsRecordMode:activeCardsMode(),sheepStats:{played:results.filter(r=>r.gameId==='sheep'&&r.gloryEligible).length,sheep:results.findLast(r=>r.gameId==='sheep'&&r.gloryEligible)?.sheep||null,top:results.filter(r=>r.gameId==='sheep'&&r.gloryEligible).flatMap(r=>(r.players||[]).filter(p=>!p.bot)).sort((a,b)=>(b.stats?.winningsPence||0)-(a.stats?.winningsPence||0))[0]?.name||null},surveyStats:historySummary('survey-'+surveyMode,()=>surveyStats()),surveyPacks:surveyDeck.summary(),fortunePacks:fortuneDeck.summary().filter(p=>!p.adult||!adultPackBlocked()),lostPacks:lostDeck.summary().map(p=>({id:p.id,label:p.label,adult:p.adult,count:p.count})),sheepPacks:selectedGame==='sheep'?{...sheep.packSummary(),adultAvailable:!adultPackBlocked()}:null,champions:Object.fromEntries(games.map(id=>[id,results.findLast(r=>r.gameId===id&&(id!=='fortunes'||(r.contentMode||'demo')===surveyMode&&r.winner!==-1)&&(id!=='stupidity'||cardRecordMode(r)===activeCardsMode()))?.winningPlayers?.filter(p=>id!=='stupidity'||activeCardsMode()!=='family'||!p.bot)||[]])),...(m.role!=='tv'&&identities.isDeveloper(m.profileId)?{launcherUpdate:updateInfo()}:{}),childHost:childHosting(),childPresent:childPresent(),self:{abcKeyboard:m.role!=='tv'&&identities.get(m.profileId)?.abcKeyboard===true,keyboard:m.role==='tv'?'qwerty':(()=>{const p=identities.get(m.profileId);return ['qwerty','abc','device'].includes(p?.keyboard)?p.keyboard:p?.abcKeyboard===true?'abc':'qwerty';})(),developer:m.role!=='tv'&&identities.isDeveloper(m.profileId),id:m.id,role:m.role,name:m.name,avatar:m.avatar,profileId:m.profileId||null,profileKey:identities.get(m.profileId)?.key||null,cashGrants:m.role==='tv'?[]:identities.cashGrants(m.profileId).slice(-30),wardrobe:m.role==='tv'?null:boxes.view(identities.get(m.profileId)?.bloobie,lifetimeFor(m),boxPriceFor(m)),child:isChild(m)}};
  }
  function join(data){
    sweep();
    const requested=data.role;let name=typeof data.name==='string'?data.name.trim().slice(0,24):'';
    if(!['host','player','tv'].includes(requested)||!name)fail('Choose a valid role and name.');
    // A recovery credential is independent of the browser's ephemeral session token.
    if(data.resumeOnly&&(!engine.active()||requested==='tv'||!data.profileKey))fail('No active player session.',409);
    if(requested!=='tv'&&data.profileKey){
      const identity=identities.resolve(name,data.profileKey);
      const prior=[...members.entries()].find(([,m])=>m.profileId===identity.id);
      if(prior&&data.resumeOnly){const [oldToken,m]=prior;if(!engine.view(m,[...members.values()].some(x=>x.role==='tv'&&x.online))?.selfId)fail('No active contestant session.',409);m.online=true;m.lastSeen=now();electHost();touch();return {token:oldToken,state:snapshot(m)};}
      if(prior){const [oldToken,m]=prior,newToken=randomBytes(24).toString('hex');members.delete(oldToken);m.online=true;m.lastSeen=now();m.name=identity.name;members.set(newToken,m);electHost();touch();return {token:newToken,state:snapshot(m)};}
    }
    if(data.resumeOnly)fail('No active player session.',409);
    if(engine.active()&&requested!=='tv')fail('A match is in progress. Rejoin using your existing device or wait for the lobby.',409);
    if(requested==='host'&&[...members.values()].some(m=>m.role==='host'))fail('A party host already exists. Join as a player.',409);
    const role=requested==='tv'?'tv':[...members.values()].some(m=>m.role==='host')?'player':'host';
    const identity=role==='tv'?null:data.simpleJoin===true&&!data.profileKey?(()=>{try{return identities.resolve(name,null)}catch(e){if(e.status!==409)throw e;return identities.newNamed(name);}})():identities.resolve(name,data.profileKey);
    if(identity){name=identity.name;if([...members.values()].some(m=>m.profileId===identity.id))fail('That player is already in the party. Reconnect using the original tab, or ask the host to remove the disconnected device.',409);}
    if(role==='host')hostPlays=true;
    if(role!=='tv'&&!(role==='host'&&!hostPlays)&&roster().filter(p=>p.contestant).length>=8)fail('The lobby is full. Ask the host to remove a bot.',409);
    if(role==='tv'&&[...members.values()].filter(m=>m.role==='tv').length>=3)fail('TV limit reached.',409);
    const colour=avatarColours.colourId(role==='tv'?data.avatar:identity?.colour||data.avatar);
    const token=randomBytes(24).toString('hex'),m={id:randomBytes(10).toString('hex'),name,role,avatar:colour,online:true,lastSeen:now()};if(identity){identities.claim(identity);m.profileId=identity.id;identities.rememberColour(identity.id,colour);gloryCount=-1;}
    members.set(token,m);electHost();touch();return {token,state:snapshot(m)};
  }
  // Bounded per-session receipts: repeat delivery of an accepted command is not a new action.
  const actionReceipts=new WeakMap();
  function action(token,data){
    if(data.requestId===undefined)return applyAction(token,data);
    if(typeof data.requestId!=='string'||!/^[a-zA-Z0-9_-]{16,80}$/.test(data.requestId))fail('Invalid action receipt.',400);
    const m=identify(token),signature=JSON.stringify(data);
    let receipts=actionReceipts.get(m);
    if(!receipts){receipts=new Map();actionReceipts.set(m,receipts);}
    const prior=receipts.get(data.requestId);
    if(prior!==undefined){if(prior!==signature)fail('Action receipt already used.',409);return snapshot(m);}
    const response=applyAction(token,data);
    receipts.set(data.requestId,signature);
    if(receipts.size>64)receipts.delete(receipts.keys().next().value);
    return response;
  }
  function applyAction(token,data){
    const m=identify(token),type=data.type,value=data.value;
    if(m.stress)fail('Simulated polling session is read-only.',403);
    if(type==='gameplayStressStop'||type==='gameplayStressStart'){
      if(m.role!=='host'||!identities.isDeveloper(m.profileId))fail('Developer host required.',403);
      if(type==='gameplayStressStop'){stopGameplayStress();return snapshot(m);}
      if(gameplayStress||engine.active()||setup||voiceBank?.batchActive()||roster().filter(p=>!p.bot).length!==1)fail('Use an idle lobby with only your developer host and TV.',409);
      const config=typeof value==='number'?{game:'wizardingworld',minutes:value}:value;
      if(!config||!stressGames.includes(config.game))fail('Choose a playable stress test game.',400);
      if(![2,5,10,15,30,60,120].includes(config.minutes))fail('Invalid test duration.',400);
      if(config.game==='stupidity'&&config.adultConfirmed!==true)fail('Confirm the adult card pack.',400);
      gameplayStress={until:now()+config.minutes*60000,bots,hostPlays,previousGame:selectedGame,guidePage,ready:[...ready],game:config.game,matches:0,timer:null};
      selectedGame=config.game;hostPlays=true;bots=7;guidePage=null;ready.clear();
      try{startStressMatch();}catch(e){stopGameplayStress();throw e;}
      for(const p of roster().filter(p=>p.bot)){stressSessions.set(randomBytes(24).toString('hex'),{id:p.id,name:p.name,avatar:p.avatar,role:'player',online:true,stress:true});}
      gameplayStress.timer=setTimeout(stopGameplayStress,config.minutes*60000);gameplayStress.timer.unref?.();touch();return snapshot(m);
    }
    if(gameplayStress){
      // Adventure presentation advances through acknowledgements from the actual display.
      const presentation=type==='matchCommand'&&gameplayStress.game==='avalie'&&['adventureCharactersReady','adventureAssetsReady','adventurePresentation','adventureAwardReveal','adventureAck'].includes(value?.type);
      if(!presentation)fail('Stop the automated gameplay test first.',409);
    }

    // The locally bound developer can recover host controls without disconnecting the current host.
    // Use the existing promotion path, including its active-match roster and host notifications.
    if(type==='takeHost'){
      if(m.role==='tv'||!identities.isDeveloper(m.profileId)||isChild(m))fail('Developer profile only.',403);
      if(m.role!=='host')promote(m);
      return snapshot(m);
    }

    if(type==='keyboardPreference'){if(m.role==='tv'||!m.profileId)fail('Player only.',403);if(typeof value!=='boolean'&&!['qwerty','abc','device'].includes(value))fail('Invalid keyboard preference.',400);identities.setKeyboard(m.profileId,value);touch();return snapshot(m);}
    if(type==='wizardResume'){
      if(m.role!=='host')fail('Only the party host can resume a saved adventure.',403);
      if(engine.active()||selectedGame!=='wizardingworld'||voiceBank?.batchActive())fail('Choose Wizarding World in the idle lobby first.',409);
      if(!wizardSave||!wizardSaveSummary().compatible)fail('No compatible saved adventure is available.',409);
      try{wizarding.restore(wizardSave.record.data,roster());}catch(e){fail(e.message,409);}
      matchHadBots=wizardSave.record.data.g.players.some(p=>p.bot);matchConfig={boardLayout:wizardSave.record.data.g.boardLayout,music:wizardSave.record.data.music,sound:wizardSave.record.data.sound!==false,shiftEvery:wizardSave.record.data.g.shiftEvery,shiftMode:wizardSave.record.data.g.shiftMode,trialDifficulty:wizardSave.record.data.g.trialDifficulty,uniqueCards:wizardSave.record.data.g.uniqueCards,recordFamily:wizardSave.record.data.recordFamily===true};matchRosterKey=rosterKey();resultScene=null;guidePage=null;setup=null;pauseRequest=null;ready.clear();guideEpoch++;touch();return snapshot(m);
    }
    if(type==='launcherUpdate'){if(m.role==='tv'||!identities.isDeveloper(m.profileId)||!remoteUpdateEnabled)fail('Remote updates require launcher permission and the registered developer profile.',403);if(value==='queue'){if(!updateQueue()){remoteUpdateRequest={id:randomBytes(12).toString('hex'),at:now()};touch();}}else if(value==='cancel'){remoteUpdateRequest=null;touch();}else fail('Unknown update request.',400);return snapshot(m);}
    if(type==='bloobieSeen'){if(m.role==='tv'||!m.profileId||engine.active())fail('Lobby player only.',403);const slot=value?.slot;if(!['face','pattern','paint','glow','hat','reaction'].includes(slot))fail('Unknown wardrobe tab.');const old=boxes.normalise(identities.get(m.profileId)?.bloobie);if(old.unseen.some(id=>boxes.item(id)?.slot===slot)){identities.mutateBloobie(m.profileId,p=>boxes.acknowledge(p,slot));touch();}return snapshot(m);}
    if(type==='giftMysteryBox'||type==='grantCash'){if(m.role==='tv'||!identities.isDeveloper(m.profileId))fail('Developer profile only.',403);const recipient=identities.list().find(p=>p.id===value?.profileId);if(!recipient||!roster().some(p=>p.profileId===recipient.id&&!p.bot))fail('Choose a registered player in the party.',400);if(type==='grantCash'){identities.grantCash(recipient.id,value?.amountPence,value?.request,now());}else try{identities.mutateBloobie(recipient.id,p=>boxes.gift(p))}catch(e){fail(e.message,409)}touch();return snapshot(m);}
    if(type==='bloobieBox'||type==='bloobieEquip'){if(m.role==='tv'||!m.profileId)fail('Player only.',403);if(engine.active())fail('Return to the lobby to customise your Bloobie.',409);const priorBox=identities.get(m.profileId)?.bloobie?.last?.request;try{identities.mutateBloobie(m.profileId,p=>type==='bloobieBox'?boxes.open(p,lifetimeFor(m),value?.request,value?.revision,()=>randomBytes(4).readUInt32BE()/4294967296,now(),boxPriceFor(m)):boxes.equip(p,value?.slot,value?.value,value?.revision));}catch(e){fail(e.message,409)}if(type==='bloobieBox'){const last=boxes.view(identities.get(m.profileId)?.bloobie,lifetimeFor(m),boxPriceFor(m)).last;if(last&&last.request!==priorBox)boxOpenings[m.id]={request:last.request,reward:last.reward,at:now()+650};}touch();return snapshot(m);}
    if(type==='bloobieReact'){if(m.role==='tv'||!m.profileId)fail('Player only.',403);const look=boxes.appearance(identities.get(m.profileId)?.bloobie);if(!look.reactions.includes('reaction:'+value))fail('Equip that reaction first.',403);if(engine.active()){const v=engine.view(m,[...members.values()].some(x=>x.role==='tv'&&x.online));if(v?.paused||!roster().some(p=>p.id===m.id&&p.contestant))fail('Reaction unavailable.',409);}if(reactions[m.id]&&now()-reactions[m.id].at<2500)return snapshot(m);reactions[m.id]={kind:value,at:now(),shared:true};touch();return snapshot(m);}
    if(type==='partyControl'){if(!engine.active()||m.role==='tv')fail('Active player only.',403);const v=engine.view(m,[...members.values()].some(x=>x.role==='tv'&&x.online));if(value?.matchId!==v.id)fail('Match changed.',409);const act=value.action;if(act==='refresh'){if(m.role!=='host')fail('Host only.',403);refreshEpoch++;touch();return snapshot(m);}if(act==='autoPause'){if(m.role!=='host'||typeof value.on!=='boolean')fail('Host only.',403);autoPause=value.on;onAutoPause(autoPause);touch();return snapshot(m);}if(act==='tvBlack'){if(v.done||!roster().some(p=>p.id===m.id&&p.contestant)&&m.role!=='host')fail('Not available now.',409);diagnostics?.displaySignal?.({match:v,selectedGame},{event:'reported'});if(tvOutage?.matchId!==v.id)tvLost('reported',m.name);return snapshot(m);}if(act==='requestPause'){if(m.role==='host'||v.done||v.paused||v.playerIndex<0)fail('Pause request unavailable.',409);if(pauseRequest?.matchId===v.id&&now()-pauseRequest.at<5000)return snapshot(m);pauseRequest={matchId:v.id,name:m.name,at:now()};touch();return snapshot(m);}if(act==='leave'){if(m.role==='host')fail('Host must end the match or return to lobby.',403);m.online=false;m.lastSeen=now()-16000;touch();return {left:true};}if(m.role!=='host'&&!(act==='pause'&&!v.paused&&!v.done&&roster().some(p=>p.id===m.id&&p.contestant)))fail('Host only.',403);if(act==='saveWizard'){if(v.gameId!=='wizardingworld'||v.done||!wizardSaveFile)fail('Saving is unavailable.',409);const record=saves.capture('wizardingworld',wizarding);if(!record)fail('Begin the adventure before saving.',409);const data={created:Date.now(),record};try{fs.writeFileSync(wizardSaveFile+'.tmp',JSON.stringify(data),{mode:0o600});fs.renameSync(wizardSaveFile+'.tmp',wizardSaveFile);}catch(e){fail('Could not save the adventure; the current game is unchanged.',500);}wizardSave=data;engine.stop();resultScene=null;pauseRequest=null;setup=null;guidePage=null;ready.clear();touch();return snapshot(m);}if(act==='abandon'){engine.stop();resultScene=null;pauseRequest=null;setup=null;ready.clear();touch();return snapshot(m);}const types={fortunes:{pause:'pause',finish:'finishEarly',skip:'skipScene'},stupidity:{pause:'pause',finish:'finishEarly',skip:'advance'},sheep:{pause:'sheepPause',finish:'finishEarly',skip:'sheepAdvance'},fortunewheel:{pause:'fwPause',finish:'finishEarly'},wizardingworld:{pause:'wizardPause',finish:'wizardFinish'},avalie:{pause:'adventurePause',finish:'adventureFinish'},lost:{pause:'lostPause',finish:'finishEarly'},vault:{pause:'vaultPause',finish:'finishEarly'},golf:{pause:'golfPause',finish:'finishEarly'},manor:{pause:'manorPause',finish:'finishEarly'}};const cmdType=types[v.gameId]?.[act];if(!cmdType)fail('That control is unavailable.',409);if(act==='pause'&&typeof value.on==='boolean'&&value.on===!!v.paused)return snapshot(m);if(act==='skip'&&!(v.gameId==='fortunes'&&['presentation','finaleReveal','finish'].includes(v.phase)||v.gameId==='stupidity'&&['reveal','votePrompt','draw'].includes(v.phase)||v.gameId==='sheep'&&['intro','roundIntro','roundtable','result','finish'].includes(v.phase)))fail('No commentary to skip.',409);engine.command(act==='pause'&&m.role!=='host'?{...m,role:'host'}:m,{type:cmdType,match:v.id,matchId:v.id,serial:v.serial,phase:v.phase,round:v.round,finaleIndex:v.finaleIndex,value:act==='pause'?!v.paused:undefined});if(act==='pause'||act==='finish')pauseRequest=null;touch();return snapshot(m);}
    if(type==='winnerAction'){
      if(m.role!=='host')fail('Only the party host can control the results.',403);
      const view=engine.view(m,[...members.values()].some(x=>x.role==='tv'&&x.online)),summary=summaryFor(view,results);
      if(!summary||value?.matchId!==view.id)fail('The results have changed.',409);
      if(value.action==='show'){if(resultScene?.id===view.id)resultScene.opened=true;else resultScene={id:view.id,at:now(),opened:true};touch();return snapshot(m);}
      if(value.action==='award'){if(!['stupidity','sheep'].includes(view.gameId)||!resultScene?.opened)fail('Awards unavailable.',409);resultScene.awardsShown=Math.min(summary.awards?.length||0,(resultScene.awardsShown||0)+1);touch();return snapshot(m);}
      if(view.gameId==='fortunewheel'&&view.awardPresenting)fail('The awards ceremony is still playing.',409);
      if(!['replay','settings','lobby'].includes(value.action))fail('Invalid results action.',400);
      if(value.action==='replay'&&(!matchConfig||matchRosterKey!==rosterKey()))fail('The contestants have changed. Choose New Settings instead.',409);
      if(value.action==='replay'&&voiceBank?.batchActive())fail('Finish or stop the Voice Builder batch first.',409);
      const config=matchConfig;engine.stop();resultScene=null;guidePage=null;guideEpoch++;ready.clear();
      if(value.action==='lobby'){setup=null;touch();return snapshot(m);}
      setup=selectedGame==='avalie'&&value.action==='settings'?{game:selectedGame,screen:'world',world:config?.board||'classic',worldSize:config?.size||null,rows:[{group:'Game',label:'Treats',value:config?.treats!==false?'On':'Off'},{group:'Game',label:'Exact finish',value:config?.exactFinish===true?'On':'Off'},{group:'Game',label:'End of race',value:config?.endMode==='first'?'First to win ends the game':'End when one player remains'},{group:'Game',label:'Rainbow cards',value:config?.rainbows!==false?'On':'Off'},{group:'Game',label:'Orange pranks',value:config?.pranks!==false?'On':'Off'},{group:'Game',label:'Treasure card details',value:config?.treasureShow!==false?'On':'Off'},{group:'Players',label:'Family records',value:config?.recordFamily===true?'On':'Off'}],group:'Overview',paused:false,voice:true}:{game:selectedGame,screen:'menu',rows:[],group:'Overview',paused:false,voice:true};touch();
      if(value.action==='replay'){setup=null;return action(token,{type:'matchStart',value:config});}
      return snapshot(m);
    }
    if(type==='matchStart'){
      if(voiceBank?.batchActive())fail('Finish or stop the Voice Builder batch before starting a game.',409);
      if(m.role!=='host')fail('Only the party host can start.',403);
      if(isChild(m)&&ADULT_GAMES.includes(selectedGame))fail('That game is not available while a child profile is hosting.',403);
      if(!playableGames.includes(selectedGame))fail('Choose a playable game first.');
      if(selectedGame==='lost'&&![...members.values()].some(x=>x.role==='tv'&&x.online))fail('Lost in Translation needs the TV screen connected.',409);
      if(selectedGame==='vault'&&![...members.values()].some(x=>x.role==='tv'&&x.online))fail('Vault Heist needs the TV screen connected.',409);
      if(selectedGame==='golf'&&![...members.values()].some(x=>x.role==='tv'&&x.online))fail('Park Golf needs the TV screen connected.',409);
      if(selectedGame==='manor'&&![...members.values()].some(x=>x.role==='tv'&&x.online))fail('Midnight at Park Manor needs the TV screen connected.',409);
      if(engine.active())fail('A match is already running.',409);
      if(selectedGame==='wizardingworld'&&setupContestants().length<2)fail('Add at least one test bot or another wizard (2–8 contestants).',409);
      if(setup&&!setupCanStart())fail('Waiting for all contestants to be ready and choose their teams.',409);
      matchHadBots=roster().some(p=>p.contestant&&p.online&&p.bot);
      if(selectedGame==='manor'){const config=value&&typeof value==='object'?value:{},players=roster().filter(p=>p.contestant&&p.online);try{manor.start(players,{difficulty:config.difficulty,debate:config.debate,showHowTo:config.showHowTo!==false,voice:config.voice!==false,music:config.music!==false,sound:config.sound!==false});}catch(e){fail(e.message,e.status||409)}}else if(selectedGame==='golf'){const config=value&&typeof value==='object'?value:{},players=roster().filter(p=>p.contestant&&p.online);if(setup?.screen==='course'){const mixed=setup.courseTheme==='mixed',length=(mixed?'mixed':'theme')+setup.courseHoles;if(config.length!==length||!mixed&&config.theme!==setup.courseTheme)fail('Confirm the selected Park Golf course.',409);}try{golf.start(players,{mode:config.mode,length:config.length,theme:config.theme,aimSeconds:Number(config.aimSeconds),pranks:config.pranks!==false,showHowTo:config.showHowTo!==false,voice:config.voice!==false,music:config.music!==false,sound:config.sound!==false,simulation:config.simulation===true});}catch(e){fail(e.message,e.status||409)}}else if(selectedGame==='vault'){const config=value&&typeof value==='object'?value:{},players=roster().filter(p=>p.contestant&&p.online);try{vault.start(players,{difficulty:config.difficulty,showHowTo:config.showHowTo!==false,hints:config.hints!==false,voice:config.voice!==false,music:config.music!==false,sound:config.sound!==false,simulation:config.simulation===true});}catch(e){fail(e.message,e.status||409)}}else if(selectedGame==='lost'){const config=value&&typeof value==='object'?value:{},players=roster().filter(p=>p.contestant&&p.online);try{lost.start(players,{pack:typeof config.pack==='string'?config.pack:lostDeck.defaultId(),difficulty:config.difficulty,seconds:Number(config.seconds),rounds:Number(config.rounds),micTurns:Number(config.micTurns),hints:config.hints!==false,golden:config.golden!==false,adultConfirmed:config.adultConfirmed===true,voice:config.voice!==false,music:config.music!==false,sound:config.sound!==false,howToOffer:config.howToOffer!==false});}catch(e){fail(e.message,e.status||409)}}else if(selectedGame==='wizardingworld'){wizarding.start(roster(),value&&typeof value==='object'?value:{});}else if(selectedGame==='fortunewheel'){const config=value&&typeof value==='object'?value:{},count=[3,5].includes(Number(config.rounds))?Number(config.rounds):3;requireAdultPack(config);const draw=fortuneDeck.prepare(config.pack||fortuneDeck.defaultId(),puzzleCountForRounds(count),!fast||config.bonus!==false);fortuneWheel.start(roster(),config,draw);if(draw)try{draw.commit()}catch(e){console.error('Fortune Wheel private rotation save failed:',e.message);}}else if(selectedGame==='sheep'){const config=value&&typeof value==='object'?value:{};requireAdultPack(config);sheep.start(roster(),config);}else if(selectedGame==='avalie'){const c=familyGlory().games.avalie.champions[0],member=c&&roster().find(p=>!p.bot&&(p.profileId?identities.canonical(p.profileId):p.name.trim().toLowerCase())===c.key),champion=member?{id:member.id,name:member.name,bot:false,streak:c.streak}:null;if(setup?.screen==='world'&&value?.board!==setup.world)fail('Confirm the selected adventure world.',409);adventure.start(roster(),value&&typeof value==='object'?value:{},champion);if(value?.voice!==false&&studio.published('avalie')){const players=roster().filter(p=>p.contestant&&p.online);voiceBank?.prepareMatch('avalie',players.map(p=>'Ready to go, '+p.name+'?').concat(require('./games/adventure/adventure-engine').openingLines(adventure.view({role:'tv'},true).adventure).map(x=>x.text)));}}else if(selectedGame==='fortunes'){const config={...(value&&typeof value==='object'?value:{})};if(!config.openingTeams&&setup?.teamMode==='players'){config.teams='manual';config.teamById=pickedLineup();}else if(config.teams==='players'&&!config.openingTeams)fail('Choose teams during setup.',409);config.duel=false;const count=config.length==='quick'?3:config.length==='extended'?7:5;const draw=surveyDeck.prepare(config.pack||surveyDeck.defaultId(),count,config.finale!==false);survey.start(roster(),config,draw);surveyMode=draw?'full':'demo';if(draw)try{draw.commit()}catch(e){console.error('Private content usage save failed',e.message);}}else {const config=value&&typeof value==='object'?value:{},mode=bots===0&&config.recordMode==='family'?'family':'test';engine.start(roster(),{...config,adultConfirmed:config.adultConfirmed===true||!childPresent(),rando:config.rando===true,recordMode:mode});cardsMode=mode;}matchConfig=structuredClone(value&&typeof value==='object'?value:{});if(!matchConfig.openingTeams&&setup?.teamMode==='players'){matchConfig.teams='manual';matchConfig.teamById=pickedLineup();}matchRosterKey=rosterKey();resultScene=null;guidePage=null;setup=null;guideEpoch++;ready.clear();touch();return snapshot(m);
    }
    if(type==='matchCommand'){if(['lock','retract'].includes(value?.type)&&value.revision!==revision)fail('The suggestion list changed. Please choose again.',409);engine.command(m,value||{});if(adventure.active()&&value?.type==='adventureReact'){const old=reactions[m.id];if(!old||now()-old.at>=800)reactions[m.id]={kind:value.kind,at:now()};}touch();return snapshot(m);}
    if(type==='guideAdvance'){
      if(engine.active()||!primaryLobbyAudio(m))fail('Only the main display advances the guide.',403);
      if(!setup||setup.screen!=='guide'||setup.paused||value?.epoch!==guideEpoch||value?.page!==guidePage)return snapshot(m);
      const count=(lobbyDialogue[selectedGame]?.length||1)-1;
      if(guidePage+1>=count){guidePage=null;setup.screen='menu';}else guidePage++;
      guideEpoch++;touch();return snapshot(m);
    }
    if(type==='leave'&&m.role==='tv'){members.delete(token);touch();return {left:true};}
    if(type==='kickParty'){if(m.role!=='host')fail('Host only.',403);const found=[...members].find(([,p])=>p.id===value&&p.id!==m.id&&p.role!=='host');if(!found)fail('Device no longer exists.',404);if(engine.active()&&found[1].role!=='tv')fail('Return to lobby before removing a contestant.',409);members.delete(found[0]);ready.delete(value);for(const v of Object.values(votes))delete v[value];delete reactions[value];touch();return snapshot(m);}
    if(engine.active())fail('Wait for the match to end.',409);
    if(type==='leave'){
      members.delete(token);ready.delete(m.id);for(const v of Object.values(votes))delete v[m.id];delete reactions[m.id];electHost();touch();return {left:true};
    }
    if(['game','bots','hostPlays','guide','setup','setupFocus','guidePause','remove','voiceChoice','transferHost'].includes(type)&&m.role!=='host')fail('Only the party host can do that.',403);
    if(type==='transferHost'){
      const next=[...members.values()].find(x=>x.id===value&&x.role==='player'&&x.online);if(!next)fail('Choose a connected player.');if(isChild(next)&&onlineAdults(next).length)fail('Child profiles can only host when no other player is connected.',403);promote(next);
    }else if(type==='voiceChoice'){
      fail('Presenter voices are assigned in local Voice Studio only.',403);
    }else if(type==='game'){
      if(value!==null&&!games.includes(value))fail('Unknown game.');if(childHosting()&&ADULT_GAMES.includes(value))fail('That game is not available while a child profile is hosting.',403);selectedGame=value;guidePage=null;setup=null;guideEpoch++;ready.clear();
    }else if(type==='bots'){
      if(!Number.isInteger(value)||value<0||value>7||roster().filter(p=>p.contestant).length-bots+value>8)fail('Maximum eight contestants.');
      for(let i=value;i<bots;i++){for(const v of Object.values(votes))delete v['bot-'+i];delete reactions['bot-'+i];}bots=value;if(bots===0)cardsMode='family';
    }else if(type==='hostPlays'){
      if(typeof value!=='boolean')fail('Invalid setting.');if(value&&!hostPlays&&roster().filter(p=>p.contestant).length>=8)fail('Eight contestants already joined.');hostPlays=value;if(!value)for(const v of Object.values(votes))delete v[m.id];
    }else if(type==='setupFocus'){
      if(!setup||setup.screen!=='menu'||!Number.isInteger(value)||value<0||value>3)fail('Invalid menu selection.');setup.menuIndex=value;
    }else if(type==='setup'){
      if(!playableGames.includes(selectedGame))fail('Choose a playable game first.');
      if(value===null){setup=null;guidePage=null;guideEpoch++;ready.clear();}
      else {if(!value||!(['menu','settings'].includes(value.screen)||selectedGame==='avalie'&&value.screen==='world'||selectedGame==='golf'&&value.screen==='course')||value.game!==selectedGame)fail('Invalid setup screen.');
        const rows=value.rows===undefined?(setup?.rows||[]):value.rows;
        if(!Array.isArray(rows)||rows.length>48||rows.some(r=>!r||!['Game','Players','Show'].includes(r.group)||typeof r.label!=='string'||r.label.length>80||typeof r.value!=='string'||r.value.length>160))fail('Invalid settings summary.');
        if(selectedGame==='avalie'&&value.world!==undefined&&!['classic','demon','capybara','unicorn','duck'].includes(value.world))fail('Unknown adventure world.',400);
        if(selectedGame==='golf'&&(value.courseTheme!==undefined&&!['football','racing','christmas','mixed'].includes(value.courseTheme)||value.courseHoles!==undefined&&![9,18].includes(value.courseHoles)))fail('Unknown Park Golf course or hole count.',400);
        setup={game:selectedGame,screen:value.screen,...(selectedGame==='avalie'?{world:value.world||setup?.world||'classic',worldSize:['small','medium','large'].includes(value.worldSize)?value.worldSize:(setup?.world===value.world?setup.worldSize:null)}:{}),...(selectedGame==='golf'?{courseTheme:value.courseTheme??setup?.courseTheme??'mixed',courseHoles:value.courseHoles??setup?.courseHoles??9}:{}),rows:rows.map(r=>({group:r.group,label:r.label,value:r.value})),group:['Overview','Game','Players','Show'].includes(value.group)?value.group:'Game',paused:false,voice:value.voice!==false,focusLabel:typeof value.focusLabel==='string'?value.focusLabel.slice(0,80):'',teamMode:selectedGame==='fortunes'&&value.teamMode==='players'?'players':'random',teamPicks:value.teamMode==='players'&&setup?.teamMode==='players'?setupTeamPicks():{},menuIndex:setup?.menuIndex??2};guidePage=null;guideEpoch++;
      }
    }else if(type==='guidePause'){
      if(!setup||setup.screen!=='guide'||typeof value!=='boolean')fail('Guide is not open.');setup.paused=value;guideEpoch++;
    }else if(type==='guide'){
      const count=(lobbyDialogue[selectedGame]?.length||1)-1;
      if(value!==null&&(!Number.isInteger(value)||value<0||value>=count))fail('Invalid page.');guidePage=value;guideEpoch++;
      if(setup){setup.screen=value===null?'menu':'guide';setup.paused=false;}
    }else if(type==='remove'){
      const found=[...members].find(([,x])=>x.id===value&&x.role!=='host'&&!x.online);
      if(!found)fail('Only disconnected devices can be removed.');members.delete(found[0]);for(const v of Object.values(votes))delete v[value];delete reactions[value];
    }else if(type==='renamePlayer'){
      if(m.role==='tv'||!m.profileId||typeof value!=='string'||!value.trim()||value.trim().length>24)fail('Enter a display name of 1–24 characters.',400);
      m.name=identities.rename(m.profileId,value.trim()).name;gloryCount=-1;
    }else if(type==='pickTeam'){
      const ps=setupContestants();if(setup?.teamMode!=='players'||!ps.some(p=>p.id===m.id&&!p.bot)||![0,1].includes(value))fail('Team pick is unavailable.',403);const picks=setupTeamPicks();if(Object.entries(picks).filter(([id,t])=>id!==m.id&&t===value).length>=Math.ceil(ps.length/2))fail('That team is full.',409);if(picks[m.id]!==value){picks[m.id]=value;setup.teamPicks=picks;ready.delete(m.id);}
    }else if(type==='ready'){
      if(m.role==='tv'||!setup||!roster().some(p=>p.id===m.id&&p.contestant)||typeof value!=='boolean')fail('Ready is only available to contestants during setup.',403);
      if(value)ready.add(m.id);else ready.delete(m.id);
    }else if(type==='avatarColour'){
      if(m.role==='tv')fail('TV screens do not have a Bloobie.',403);
      if(!avatarColours.palette.includes(value))fail('Invalid Bloobie colour.');
      identities.rememberColour(m.profileId,value);m.avatar=value;
    }else if(type==='vote'){
      if(m.role==='tv'||(m.role==='host'&&!hostPlays))fail('Only contestants can vote.',403);
      if(data.game!==selectedGame)fail('The selected game changed.',409);
      if(!['yes','no','undecided'].includes(value))fail('Invalid vote.');
      const v=votes[selectedGame]??={};if(value==='undecided')delete v[m.id];else v[m.id]=value;
    }else if(type==='emote'){
      if(m.role==='tv'||!emotes.has(value))fail('Invalid reaction.',403);
      reactions[m.id]={kind:value,at:now()};
    }else fail('Unknown action.');
    touch();return snapshot(m);
  }
  // The latest games, newest first. A manual cash credit of exactly the same amount is flagged so a game is not paid twice by hand.
  function gameCredits(){
    return results.map((r,index)=>({r,index})).slice(-30).reverse().map(({r,index})=>{const g=creditStatus(r,identities);
      return {...g,index,players:g.players.map(p=>({...p,handCredit:!p.credited&&p.cash>0&&!!p.profileId&&identities.cashGrants(p.profileId).some(x=>x.amount===p.cash&&(!g.playedAt||x.at>=g.playedAt))}))};});
  }
  function recreditGame({index,key,expectedOwed}){
    const r=Number.isSafeInteger(index)?results[index]:null,g=r&&creditStatus(r,identities);
    if(!g||g.key!==key)fail('That game is no longer in the list. Refresh and try again.',404);
    if(g.status!=='owed')fail(g.status==='credited'?'That game has already been credited.':'That game has no winnings to credit.',409);
    if(g.owed!==expectedOwed)fail('The amount changed. Refresh and check it again.',409);
    results[index]=recredited(r,identities,now());
    try{saveHistory();}catch(e){results[index]=r;console.error('Re-credit save failed:',e.message);fail('Could not save the re-credit. Nothing was paid.',500);}
    gloryCount=-1;historySummaryCount=-1;touch();
  }
  function devicesAdmin(){
    sweep();const stats=familyGlory().all.players;
    return {matchActive:engine.active(),games:gameCredits(),devices:[...members.values()].map(m=>({id:m.id,name:m.name,role:m.role,online:m.online,avatar:m.role==='tv'?null:m.avatar,profileId:m.profileId||null})),profiles:identities.list().map(p=>{
      const row=stats.find(x=>x.key===p.id),cash=(row?.cash||0)-(row?.credited||0),earned=Math.max(0,cash),total=lifetimeFor({profileId:p.id}),credits=total-earned;
      const raw=identities.get(p.id)?.bloobie,spent=boxes.normalise(raw).spent,view=boxes.view(raw,total,boxPriceFor({profileId:p.id}));
      // Read-only: reconcile the actual persisted spend, never infer purchases or repair balances from unlocks.
      return {...p,played:row?.played||0,cash,wallet:{earned,credits,spent,available:view.available,shortfall:Math.max(0,spent-total),boxPrice:view.price}};
    })};
  }
  function deviceAdminAction(data){sweep();if(!data||typeof data!=='object')fail('Invalid action.');const {action,id,source,target}=data;
    if(action==='bindDeveloper'){identities.grantDeveloper(id);touch();}
    else if(action==='reconcileWalletBox'){
      if(engine.active())fail('Finish the current game before correcting a wallet.',409);
      const row=devicesAdmin().profiles.find(p=>p.id===id),w=row?.wallet;
      if(!w||!w.shortfall||w.shortfall>w.boxPrice||data.expectedShortfall!==w.shortfall||data.expectedPrice!==w.boxPrice)fail('Wallet changed or is not eligible for a one-box correction. Refresh the audit.',409);
      // Preserve the original spending and earnings; this is an explicit local-admin make-good, not a reconstructed purchase.
      identities.grantCash(id,w.boxPrice,'wallet-reconcile-'+randomBytes(16).toString('hex'),now());touch();
    }
    else if(action==='recreditGame')recreditGame(data);
    else if(action==='host'){const m=[...members.values()].find(x=>x.id===id&&x.role==='player'&&x.online);if(!m)fail('Choose an online player.');if(isChild(m)&&onlineAdults(m).length)fail('Child profiles can only host when no other player is connected.',403);promote(m);}
    else if(action==='kick'){const found=[...members].find(([,m])=>m.id===id);if(!found)fail('Device no longer exists.',404);if(engine.active()&&found[1].role!=='tv')fail('Finish the current game before removing a player.',409);members.delete(found[0]);ready.delete(id);for(const v of Object.values(votes))delete v[id];delete reactions[id];electHost();touch();}
    else if(action==='merge'){if(engine.active())fail('Finish the current game before merging profiles.',409);if(source===target)fail('Choose different profiles.');const a=[...members.values()].find(m=>m.profileId===source),b=[...members.values()].find(m=>m.profileId===target);if(a&&b)fail('Remove one of the two connected devices first.',409);if(results.some(r=>{const ids=(r.players||[]).map(p=>identities.canonical(p.profileId));return ids.includes(source)&&ids.includes(target);}))fail('These profiles appeared in the same match. Merge blocked to protect the results.',409);const to=identities.merge(source,target);if(a){a.profileId=to.id;a.name=to.name;}gloryCount=-1;touch();}
    else fail('Unknown device action.');return devicesAdmin();}
  return {displaySignal,noteDisplay,setAutoPauseListener:fn=>{onAutoPause=fn;},studio,saveHandover,devicesAdmin,deviceAdminAction,updateAccess,updateInfo,avatarAvailability:()=>{sweep();return {taken:[]};},serverStatus:()=>{sweep();return {players:[...members.values()].filter(m=>m.role!=='tv'&&m.online).length,displays:[...members.values()].filter(m=>m.role==='tv'&&m.online).length,selectedGame,matchActive:engine.active()};},setVoiceBank:b=>{voiceBank=b;},isPlaying:()=>engine.active(),voicesChanged:touch,voiceContent:game=>{if(game==='sheep')return sheep.voiceContent();if(game==='lost')return lostVoiceContent([{cards:lostContent.demo},...(lostPacks||[])]); // Sheila reads each answer once it is revealed; generated locally from the private pack, never stored in Git.
     // Pre-generate active prompts and explicit choice options, never open-answer labels.
    if(game==='stupidity')return cardsVoiceContent(cardsBank);if(game!=='fortunes')return [];const qs=[...survey.content(),...(privatePacks||[]).flatMap(p=>[...p.main,...p.finale].map(q=>({q:q.q,a:q.a.map(a=>a[0])})))];const seen=new Set(),lines=[];for(const q of qs){for(const [text,kind] of [[q.q,'question'],...q.a.map(a=>[a+'!','answer'])]){if(seen.has(text))continue;seen.add(text);lines.push({id:'content-'+require('node:crypto').createHash('sha256').update(text).digest('hex').slice(0,20),slot:1,text,kind});}}const points=new Set();for(const q of qs)for(const p of q.points||[])points.add(p);for(const p of (privatePacks||[]))for(const q of [...p.main,...p.finale])for(const a of q.a)points.add(a[1]);for(let p=1;p<=100;p++)if(points.has(p)){for(const text of [p+' points!',p+' points.','Top answer! '+p+' points.',...(p>=25?['A very nice '+p+' points!']:p<=10?['Ooh, just '+p+' points.']:[])]){if(!seen.has(text)){seen.add(text);lines.push({id:'content-'+require('node:crypto').createHash('sha256').update(text).digest('hex').slice(0,20),slot:1,text,kind:'score'});}}}return lines;},join,action,state:token=>snapshot(identify(token)),close:()=>{if(gameplayStress)stopGameplayStress();else engine.stop();},...(fast?{testState:engine.testState}:{})};
}
function createServer(room=createRoom(),{voice=createVoiceStack(room.studio),launcherToken=null,diagnostics=null}={}){
  let shuttingDown=false,maintenance=false;const instance=randomBytes(16).toString('hex');
  // Identify the actual browser bundle, not just the installed version label. A sleeping tab can miss the maintenance response.
  // Any change to a file a phone or TV page runs (lobby, game pages, dialogue, Bloobies) gives a new revision,
  // so open phones and TVs reload themselves on their next poll after the Play Box restarts with an update.
  const clientFiles=['index.html','lan-client.js'];for(const dir of ['games','dialogue','avatars'])(function walk(rel){for(const d of fs.readdirSync(path.join(__dirname,rel),{withFileTypes:true}).sort((x,y)=>x.name<y.name?-1:1)){const f=rel+'/'+d.name;if(d.isDirectory())walk(f);else if(/\.(?:html|js|css)$/.test(d.name)&&!/\.test\.c?js$/.test(d.name))clientFiles.push(f)}})(dir);
  const clientRevision=createHash('sha256');for(const file of clientFiles){clientRevision.update(file+'\0');clientRevision.update(fs.readFileSync(path.join(__dirname,file)));}const browserRevision=clientRevision.digest('hex');
  const bank=createBank(room.studio,voice,{isPlaying:room.isPlaying,onChange:room.voicesChanged,contentLines:room.voiceContent});room.setVoiceBank(bank);
  // Return a polling response immediately while a cold inventory is calculated.
  // Hash local asset files off the game server thread; voice scans yield between small batches.
  let inventorySnapshot=null,inventoryJob=null,inventoryWorker=null,inventoryChecked=0,inventoryError=null,inventoryClosed=false;
  const inventoryIdle=()=>!inventoryClosed&&!room.isPlaying()&&!bank.active()&&!voice.progress?.().active;
  function scanInventory(){
    if(inventoryJob||!inventoryIdle())return;
    inventoryError=null;
    inventoryJob=(async()=>{
      const {Worker}=require('node:worker_threads');
      const components=await new Promise((resolve,reject)=>{
        const worker=new Worker(require.resolve('./launcher-inventory'),{workerData:{playboxInventory:true,root:__dirname}});inventoryWorker=worker;
        worker.once('message',resolve);worker.once('error',reject);worker.once('exit',code=>{inventoryWorker=null;if(code!==0)reject(Error('Inventory scan stopped.'));});
      });
      const games=[];
      for(const g of bank.games().filter(g=>g.id!=='dicebluff'&&Object.hasOwn(saves.versions,g.id))){
        if(!inventoryIdle())throw Error('Inventory deferred while busy.');
        games.push({id:g.id,title:g.title,version:saves.versions[g.id].release,rules:saves.versions[g.id].rules,save:saves.versions[g.id].save,voice:await bank.inventoryAsync(g.id,inventoryIdle),development:developmentGame(g.id),finalised:!!saves.versions[g.id].finalised});
      }
      inventorySnapshot={components,games};inventoryChecked=Date.now();
    })().catch(()=>{inventoryError='Inventory scan deferred or unavailable.';inventoryChecked=Date.now();}).finally(()=>{inventoryJob=null;});
  }
  const stressDisplaySamples=[];
  const heardClips=[];const flagFile=path.join(room.studio.folder,'flagged-clips.json');let audioFlags=[];try{const x=JSON.parse(fs.readFileSync(flagFile,'utf8'));if(Array.isArray(x))audioFlags=x.slice(-500);}catch{}
  function saveFlags(){fs.mkdirSync(room.studio.folder,{recursive:true});fs.writeFileSync(flagFile+'.tmp',JSON.stringify(audioFlags,null,2));fs.renameSync(flagFile+'.tmp',flagFile);}
  const heartbeat=diagnostics?setInterval(()=>diagnostics.health(voice.progress?.()||{},bank.active()),10000):null;heartbeat?.unref();
  // Cache only recent authenticated poll snapshots; actions retain their full replies.
  const pollBases=new Map();
  const server=http.createServer(async(req,res)=>{
    const json=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
    try{
      const url=new URL(req.url,'http://localhost'),route=url.pathname;
      if(maintenance&&(route.startsWith('/api/')||route.startsWith('/admin/voices')))return json(503,{error:'Play Box is updating.',maintenance:true});
      if(shuttingDown&&route!=='/admin/server/status')fail('Server is shutting down.',503);
      if(['/admin/devices','/admin/devices/state','/admin/devices/action'].includes(route)){
        if(!localAdmin(req))fail('Device management is only available on the host PC via localhost.',403);
        if(maintenance)fail('Play Box is updating.',503);
        if(route==='/admin/devices'&&req.method==='GET'){const body=fs.readFileSync(installedPath(__dirname,'pages/admin','','device-manager.html'));res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"});return res.end(body);}
        if(route.endsWith('/state')&&req.method==='GET')return json(200,room.devicesAdmin());
        if(route.endsWith('/action')&&req.method==='POST'){if(req.headers['x-pav-admin']!=='devices'||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))fail('Invalid admin request.',403);let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>32768)fail('Request too large.',413);}let body;try{body=JSON.parse(raw);}catch{fail('Invalid JSON.');}return json(200,room.deviceAdminAction(body));}fail('Unknown device management action.',404);
      }
      if(['/admin/server/status','/admin/server/stop','/admin/server/inventory','/admin/server/update-control'].includes(route)){
        if(!localAdmin(req))fail('Server control is available only on the desktop via localhost.',403);
        const generating=bank.active()||!!voice.progress?.().active;
        if(route.endsWith('/update-control')&&req.method==='POST'){if(!launcherToken||req.headers.authorization!=='Bearer '+launcherToken)fail('Owning launcher only.',403);if(maintenance||shuttingDown)fail('Server is stopping.',409);const enabled=req.headers['x-pav-remote-updates'];if(!['0','1'].includes(enabled))fail('Invalid update setting.',400);let status='';try{status=decodeURIComponent(String(req.headers['x-pav-update-status']||'').slice(0,640))}catch{}room.updateAccess(enabled==='1',status,req.headers['x-pav-clear-request']);return json(200,room.updateInfo());}
        if(route.endsWith('/inventory')&&req.method==='GET'){
          if(!inventoryJob&&Date.now()-inventoryChecked>(inventoryError?3000:10000))scanInventory();
          return json(200,{...(inventorySnapshot||{components:[],games:[]}),pending:!!inventoryJob,deferred:!inventoryIdle(),error:inventoryError});
        }
        if(route.endsWith('/status')&&req.method==='GET'){
          const port=req.socket.localPort,lan=joinOptions(port,req.socket.localAddress,os.networkInterfaces()).map(x=>x.url),qr=lan.map(url=>({url,matrix:qrMatrix(url)}));
          const progress=voice.progress?.()||{};return json(200,{app:'Park Ave Play Box',instance,pid:process.pid,...room.serverStatus(),maintenance,generating,launcherUpdate:room.updateInfo(),voiceInstalled:!!voice.available,chatterboxInstalled:room.studio.installed(),device:progress.device||null,lan,qr,managed:!!launcherToken});
        }
        if(route.endsWith('/stop')&&req.method==='POST'){
          if(maintenance)fail('Update is already underway.',409);
          if(!launcherToken||req.headers.authorization!=='Bearer '+launcherToken)fail('Only the launcher that started this server can stop it.',403);
          if(req.headers['x-pav-remote-request']&&(!room.updateInfo().enabled||room.updateInfo().request?.id!==req.headers['x-pav-remote-request']||req.headers['x-pav-update']!=='1'||req.headers['x-pav-idle-update']!=='1'))fail('Remote update request was cancelled or expired.',409);
          if(generating||room.isPlaying()&&(req.headers['x-pav-update']!=='1'||req.headers['x-pav-idle-update']==='1'))fail('Finish the game and voice generation before stopping the server.',409);
          if(req.headers['x-pav-update']==='1'){
            room.saveHandover(req.headers['x-pav-return-lobby']==='1'&&req.headers['x-pav-idle-update']!=='1');maintenance=true;
            // Allow several state polls to see maintenance before closing the listener.
            res.setHeader('Connection','close');const timer=setTimeout(()=>{shuttingDown=true;server.close();server.closeAllConnections?.();},1200);timer.unref?.();
            return json(200,{stopping:true,maintenance:true});
          }
          shuttingDown=true;res.setHeader('Connection','close');res.once('finish',()=>{server.close();server.closeIdleConnections?.();});return json(200,{stopping:true});
        }
        fail('Unknown server control action.',405);
      }
      if(route==='/admin/voices'||route.startsWith('/admin/voices/')){
        if(!localAdmin(req))fail('Voice Studio is only available on the host PC via localhost.',403);
        if(req.method==='GET'&&route==='/admin/voices'){
          res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'"});const studioHtml=fs.readFileSync(installedPath(__dirname,'pages/admin','','voice-studio.html'),'utf8');const favicon=fs.existsSync(installedPath(__dirname,'assets/branding','Logo','APP.png'))?'<link rel="icon" type="image/png" href="/Logo/APP.png">':fs.existsSync(installedPath(__dirname,'assets/branding','Logo','APP.ico'))?'<link rel="icon" href="/Logo/APP.ico">':'';return res.end(studioHtml.replace('<style>',favicon+'<style>'));
        }
        if(req.method==='GET'&&route==='/admin/voices/state')return json(200,{...room.studio.info(),active:room.isPlaying(),generating:!!voice.progress?.().active||bank.active()});
        if(req.method==='GET'&&route==='/admin/voices/samples')return json(200,{folder:room.studio.samplesFolder,files:room.studio.samples()});
        if(req.method==='GET'&&route==='/admin/voices/sample'){const name=url.searchParams.get('name'),b=room.studio.sample(name);res.writeHead(200,{'Content-Type':/\.mp3$/i.test(name)?'audio/mpeg':'audio/wav','Content-Length':b.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(b);}
        if(req.method==='GET'&&route==='/admin/voices/dictionary')return json(200,{rules:room.studio.dictionary(),voices:room.studio.catalog()});
        if(req.method==='GET'&&route==='/admin/voices/games')return json(200,{games:bank.games().filter(g=>g.id!=='dicebluff'&&Object.hasOwn(saves.versions,g.id)),voices:room.studio.catalog()});
        if(req.method==='GET'&&route==='/admin/voices/bank'){const status=bank.status(url.searchParams.get('game'));if(url.searchParams.get('summary')==='1'){const {lines,...summary}=status;return json(200,summary);}return json(200,status);}
        if(req.method==='GET'&&route==='/admin/voices/clip'){const s=bank.status(url.searchParams.get('game')),l=s.lines.find(x=>x.id===url.searchParams.get('id'));const wave=l&&(url.searchParams.get('previous')==='1'?bank.read(s.game,l.slot,l.voice,l.text):bank.readDraft(s.game,l.slot,l.voice,l.text));if(!wave)fail('Clip not generated.',404);res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':wave.length,'Cache-Control':'no-store'});return res.end(wave);}
        if(req.method==='GET'&&route==='/admin/voices/flags')return json(200,{flags:audioFlags});
        if(req.method==='GET'&&route==='/admin/voices/progress')return json(200,voice.progress?.()||{stage:'idle',active:false});
        if(req.method!=='POST'||!['/admin/voices/import','/admin/voices/variant','/admin/voices/preview','/admin/voices/assign','/admin/voices/remove','/admin/voices/assign-game','/admin/voices/build-bank','/admin/voices/stop-bank','/admin/voices/rename','/admin/voices/save-to-game','/admin/voices/dictionary','/admin/voices/override','/admin/voices/regenerate-flag','/admin/voices/dismiss-flag'].includes(route))fail('Unknown studio action.',404);
        if(room.isPlaying())fail('Finish the current game before editing or testing voices.',409);
        if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))fail('Expected JSON.',415);
        let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>12*1024*1024)fail('Voice upload too large.',413);}
        let b;try{b=JSON.parse(raw);}catch{fail('Invalid JSON.');}
        if(route.endsWith('/dismiss-flag')){if(!audioFlags.some(x=>x.id===b.id))fail('Flag not found.',404);audioFlags=audioFlags.filter(x=>x.id!==b.id);saveFlags();return json(200,{ok:true});}
        if(route.endsWith('/regenerate-flag')){const report=audioFlags.find(x=>x.id===b.id);if(!report)fail('Flag not found.',404);if(report.contentKind)fail('Content reports are not audio recordings.',409);if(report.composite&&!report.parts?.length)fail('Older composite report: locate the individual lines in the pack builder.',409);await bank.regenerateFlag(report);audioFlags=audioFlags.filter(x=>x.id!==report.id);saveFlags();return json(200,{ok:true});}
        if(route.endsWith('/stop-bank')){const batch=bank.stop();diagnostics?.voice('stop-bank',batch?.game);return json(200,{batch});}
        if(route.endsWith('/build-bank')){const result=bank.build(b.game,{only:b.id||null,force:b.force===true,scope:b.scope==='essential'?'essential':'all'});diagnostics?.voice('build-bank',b.game);return json(200,result);}
        if(bank.active())fail('Finish or stop voice bank generation first.',409);
        if(route.endsWith('/dictionary')||route.endsWith('/override')){if(voice.progress?.().active)fail('Finish voice generation first.',409);if(route.endsWith('/dictionary'))return json(200,{rules:room.studio.editRule(b),voices:room.studio.catalog()});return json(200,bank.override(b.game,b.id,b.spoken));}
        if(route.endsWith('/save-to-game')){const result=bank.publish(b.game);diagnostics?.voice('save-to-game',b.game);return json(200,result);}
        if(route.endsWith('/rename')){const result=room.studio.rename(b);room.voicesChanged();return json(200,result);}
        if(route.endsWith('/assign-game')){const result=room.studio.saveDraft(b);room.voicesChanged();return json(200,result);}
        if(route.endsWith('/remove')){
          if(room.isPlaying()||voice.progress?.().active)fail('Finish the game or voice generation before removing a presenter.',409);
          const result=room.studio.remove(b);voice.forget?.(result.removed);try{bank.removeVoice(result.removed);}catch(e){result.warning='Presenter removed; some cached audio could not be deleted.';}room.voicesChanged();return json(200,result);
        }
        if(route.endsWith('/variant')){if(voice.progress?.().active)fail('Finish voice generation first.',409);const result=room.studio.variant(b);room.voicesChanged();return json(200,result);}
        if(route.endsWith('/import')){const result=room.studio.add(b);room.voicesChanged();return json(200,result);}
        if(route.endsWith('/assign'))fail('Category-wide assignments are retired. Use Game Voice Packs.',410);
        const profile=room.studio.profile(b.id);
        if(!profile||typeof b.text!=='string'||!b.text.trim()||b.text.length>500)fail('Choose an imported voice and enter up to 500 characters.');
        const settings=b.settings==null?undefined:require('./voice-studio').voiceSettings(b.settings);
        const start=Date.now();let wave;try{wave=await voice.preview(room.studio.speech('preview',1,profile.id,b.text),profile.id,{force:b.force===true,settings});}catch(e){fail('Chatterbox preview failed: '+e.message,503);}
        if(res.destroyed)return;
        res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':wave.length,'Cache-Control':'no-store','X-Generation-Ms':String(Date.now()-start),'X-Content-Type-Options':'nosniff'});return res.end(wave);
      }
      if(route.startsWith('/api/')){
        const token=(req.headers.authorization||'').replace(/^Bearer /,'');
        if(req.method==='GET'&&route==='/api/stress-report'){
          if(!localAdmin(req)&&(!token||!room.state(token).self.developer))fail('Developer profile required.',403);
          const file=installedPath(__dirname,'data/logs','launcher-logs','stress-report.json');
          if(!fs.existsSync(file))return json(404,{error:'No stress report yet.'});
          const bytes=fs.readFileSync(file);res.writeHead(200,{'Content-Type':'application/json','Content-Disposition':'attachment; filename="play-box-stress.json"','Cache-Control':'no-store'});return res.end(bytes);
        }
        if(req.method==='GET'&&route==='/api/avatar-colours')return json(200,room.avatarAvailability());
        if(req.method==='GET'&&route==='/api/state'){
          // Same address at both ends: this page is open on the Play Box PC itself.
          room.noteDisplay(token,req.socket.remoteAddress===req.socket.localAddress);
          const snapshot={...room.state(token),clientRevision:browserRevision};
          const accepted=String(req.headers['accept-encoding']||'').split(',').some(x=>/^\s*gzip\s*(?:;\s*q=(?!0(?:\.0*)?\s*$)[0-9.]+)?\s*$/i.test(x));
          const full=JSON.stringify(snapshot),base=pollBases.get(token),requested=req.headers['x-pav-state-base'];
          let payload=full,delta=false;
          if(typeof requested==='string'&&base?.tag===requested&&Date.now()-base.at<45000&&base.snapshot.clientRevision===snapshot.clientRevision&&!(snapshot.match?.gameId==='wizardingworld'&&snapshot.match.phase==='puzzle')){
            const change=stateDelta(base.snapshot,snapshot);
            const candidate=JSON.stringify({base:requested,change});
            if(candidate.length<full.length*.8){payload=candidate;delta=true;}
          }
          const tag=randomBytes(12).toString('hex');
          // Store a detached copy: engines may mutate arrays/objects in place (e.g. Survey team colours), and a shared reference would hide that change from the next delta.
          pollBases.delete(token);pollBases.set(token,{tag,snapshot:JSON.parse(full),at:Date.now()});
          while(pollBases.size>16)pollBases.delete(pollBases.keys().next().value);
          const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-PAV-State-Tag':tag,'X-PAV-State-Delta':delta?'1':'0','X-Content-Type-Options':'nosniff'};
          const raw=Buffer.from(payload);
          if(!accepted||raw.length<1024){headers['Content-Length']=raw.length;res.writeHead(200,headers);return res.end(raw);}
          const body=await new Promise((resolve,reject)=>gzip(raw,{level:1},(err,out)=>err?reject(err):resolve(out)));
          headers['Vary']='Accept-Encoding';headers['Content-Encoding']='gzip';headers['Content-Length']=body.length;
          res.writeHead(200,headers);return res.end(body);
        }
        if(req.method==='GET'&&route==='/api/lobby-voice'){
          const s=room.state(token),id=url.searchParams.get('game'),lineId=url.searchParams.get('line');
          if(s.match||!s.lobbyAudio||s.selectedGame!==id)fail('Lobby voice unavailable.',403);
          const worldTitle=id==='avalie'&&s.setup?.screen==='world'&&lineId==='lobby-world-'+s.setup.world;
          if(!worldTitle&&(lineId==='lobby-title'&&s.setup||lineId!=='lobby-title'&&(s.setup?.screen!=='guide'||s.setup.paused||lineId!=='lobby-guide-'+s.guidePage)))fail('Lobby voice expired.',404);
          const line=(require('./dialogue/lobby')[id]||[]).find(l=>l.id===lineId),a=room.studio.assignment(id);
          if(!line||!a.primary||!a.explicit)fail('No assigned lobby voice.',404);
          const slot=line.slot===2&&a.secondary?2:1,voiceId=slot===2?a.secondary:a.primary;const wave=bank.read(id,slot,voiceId,line.text);if(!wave)fail('Prepared lobby audio unavailable.',404);
          res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':wave.length,'Cache-Control':'no-store'});return res.end(wave);
        }
        if(req.method==='GET'&&route==='/api/adventure-voice'){
          const state=room.state(token),m=state.match;
          if(!m||m.gameId!=='avalie'||m.settings.voice===false||url.searchParams.get('match')!==m.id||!(state.self.role==='tv'||state.self.role==='host'&&state.screenCount===0))fail('Adventure commentary unavailable.',403);
          const assignment=room.studio.assignment('avalie');
          if(!assignment.explicit||!room.studio.published('avalie'))fail('Publish the adventure presenter first.',404);
          const manifest=require('./dialogue/avalie'),lineId=url.searchParams.get('line')||'';
          const name='Ava';
          let text,wave;
          if(lineId.startsWith('board-reveal|')){const row=require('./games/adventure/adventure-engine').openingLines(m.adventure).find(x=>x.key===lineId.slice(13));if(!row||m.gate?.kind!=='intro')fail('Unknown board reveal.',404);text=row.text;wave=bank.read('avalie',1,assignment.primary,text);}
          else if(lineId.startsWith('player-intro|')){const player=m.adventure.players.find(p=>p.id===lineId.slice(13));if(!player||m.gate?.kind!=='intro')fail('Unknown adventurer introduction.',404);text='Ready to go, '+player.name+'?';wave=bank.read('avalie',1,assignment.primary,text);}
          else if(lineId.startsWith('prank-choice|')||lineId.startsWith('prank-name|')){const [kind,by,id]=lineId.split('|'),ev=m.adventure.events.find(e=>e.type==='prankTarget'&&e.by===by&&e.id===id),source=m.adventure.players.find(p=>p.id===by),target=m.adventure.players.find(p=>p.id===id);if(m.gate?.kind!=='action'||!ev||!source||!target)fail('Unknown prank target.',404);text=kind==='prank-choice'?source.name+(m.settings.board==='demon'?' has used their Soul against…':' has chosen to prank…'):target.name+'!';wave=bank.read('avalie',1,assignment.primary,text);}
          else if(lineId.startsWith('whirlpool-name|')){const id=lineId.slice('whirlpool-name|'.length),p=m.adventure.players.find(p=>p.id===id),event=m.adventure.events.find(e=>e.type==='whirlpool'&&(e.caughtIds||[e.id,e.other]).includes(id));if(m.gate?.kind!=='action'||m.settings.board!=='duck'||!p||!event)fail('Unknown whirlpool duck.',404);text=p.name+'!';wave=bank.read('avalie',1,assignment.primary,text);}
          else if(lineId.startsWith('treat-contest|')){const id=lineId.slice('treat-contest|'.length),ev=m.adventure.events.find(e=>e.type==='treatContest'&&e.id===id);if(m.gate?.kind!=='action'||!ev)fail('Unknown treat contest.',404);text=require('./games/adventure/adventure-engine').treatContestLine(ev,m.adventure.players,m.settings.board);wave=bank.read('avalie',1,assignment.primary,text);}
          else if(lineId.startsWith('treat-winner|')){const id=lineId.slice(13),w=require('./games/adventure/adventure-engine').treatAnnouncements(m.adventure).find(w=>w.id===id);if(m.adventure.phase!=='done'||!w)fail('Unknown treat winner.',404);text=w.text;wave=bank.read('avalie',1,assignment.primary,text);}
          else if(lineId.startsWith('award-winner|')){const id=lineId.slice(13),p=m.adventure.players.find(p=>p.id===id);if(m.adventure.phase!=='done'||m.settings.board!=='demon'||!p||!require('./games/adventure/adventure-engine').awards(m.adventure).some(a=>a.ids.includes(id)))fail('Unknown award winner.',404);text=p.name+'!';wave=bank.read('avalie',1,assignment.primary,text);}
          else if(lineId.startsWith('roll-result|')){
            const [,id,totalString]=lineId.split('|'),total=Number(totalString);
            const player=m.adventure.players.find(p=>p.id===id);
            if(!player||![1,2,3,4,5,6].includes(total)||m.gate?.kind!=='action'||!m.adventure.events.some(e=>e.type==='roll'&&e.id===id&&e.total===total))fail('Unknown spinner result.',404);
            text=player.name+' just spun a '+['','one','two','three','four','five','six'][total]+'!';
            wave=bank.read('avalie',1,assignment.primary,text);
            if(!wave){
              const fallback=manifest.lines.filter(l=>l.scene==='move-result-'+total||l.scene==='move-result').map(l=>l.id);
              const chosen=bank.choose('avalie',text,{fallback});
              if(chosen?.bank){text=chosen.text;wave=bank.read('avalie',1,assignment.primary,text);}
            }
          }else{
            const line=manifest.lines.find(l=>l.id===lineId&&l.slot===1);
            if(!line)fail('Unknown adventure commentary.',404);
            text=line.text.replace(/\{\{voice1\}\}/g,name);
            wave=bank.read('avalie',1,assignment.primary,text);
          }
          const clip={id:m.id+':adventure:'+lineId+':'+Date.now(),match:m.id,game:'avalie',text,slot:1,voice:assignment.primary,at:Date.now(),status:wave?'played':'missing'};heardClips.push(clip);diagnostics?.voice(clip.status,clip.game);if(heardClips.length>100)heardClips.shift();if(!wave)fail('Prepared adventure audio unavailable.',404);
          res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':wave.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Adventure-Text':encodeURIComponent(text)});return res.end(wave);
        }
        if(req.method==='GET'&&route==='/api/voice-flags'){const st=room.state(token);if(st.self.role==='tv'||!st.match)fail('Active player only.',403);return json(200,{clips:heardClips.filter(x=>x.match===st.match.id).slice(-8).reverse().map(({id,text,slot,voice,at,status})=>({id,text,slot,voice,at,status:status||'played'}))});}
        if(req.method==='GET'&&route==='/api/voice'){
          const state=room.state(token),m=state.match;
          let text,gameId=state.selectedGame||'fortunes',chosen=null;
          if(url.searchParams.get('preview')==='1'){
            if(state.self.role!=='host'||m)fail('Voice preview is host-only in the lobby.',403);
            text='Welcome to Park Avenue Play Box! Players, get ready. Let the games begin!';
          }else{
            if(!m||url.searchParams.get('match')!==m.id||!(state.self.role==='tv'||state.self.role==='host'&&state.screenCount===0)||!m.settings.voice||m.settings.host==='human')fail('Voice cue is not available.',403);
            const cue=m.cues.find(c=>String(c.id)===url.searchParams.get('cue')&&c.speak&&c.text);
            if(!cue)fail('Voice cue expired.',404);
            text=cue.text;gameId=m.gameId;chosen=cue.voice||cue.preparedOnly?cue:null;
          }
          let wave;if(chosen){if(chosen.bank)wave=chosen.preparedOnly&&Array.isArray(chosen.jointParts)?bank.joint(gameId,chosen.jointParts):chosen.preparedOnly&&Array.isArray(chosen.parts)?bank.sequence(gameId,chosen.parts):bank.read(gameId,chosen.slot,chosen.voice,text);if(!wave)fail('Matching prepared audio unavailable.',404);}else if(url.searchParams.get('preview')==='1'&&voice.available){try{wave=await voice.synthesize(text,state.voiceChoices[gameId]||defaultVoices.default,defaultVoices[gameId]||defaultVoices.default);}catch{fail('Local voice unavailable.',503);}}else{wave=bank.read(gameId,1,state.voiceChoices[gameId]||defaultVoices.default,text);if(!wave)fail('Matching prepared audio unavailable.',404);}
          if(res.destroyed)return;
          if(m&&chosen?.bank&&!chosen.parts&&!chosen.jointParts){const id=m.id+':'+chosen.id;if(!heardClips.some(x=>x.id===id)){heardClips.push({id,match:m.id,game:gameId,text,slot:chosen.slot,voice:chosen.voice,at:Date.now()});if(heardClips.length>100)heardClips.shift();}}
          res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':wave.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(wave);
        }
        if(req.method!=='POST'||!['/api/join','/api/action','/api/voice-flags','/api/voice-observation','/api/content-flag','/api/display-health','/api/stress-report'].includes(route))return json(404,{error:'Unknown endpoint.'});
        if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))fail('Expected JSON.',415);
        if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)fail('Cross-origin requests are blocked.',403);
        let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>8192)fail('Request too large.',413);}
        let body;try{body=JSON.parse(raw);}catch{fail('Invalid JSON.');}
        if(!body||typeof body!=='object'||Array.isArray(body))fail('Invalid request.');
        if(maintenance)return json(503,{error:'Play Box is updating.',maintenance:true});if(route==='/api/stress-report'){
          const st=room.state(token);if(!st.self.developer)fail('Developer profile required.',403);
          const sample={at:Date.now(),serverMemory:process.memoryUsage(),serverCpu:process.cpuUsage(),online:st.roster.filter(p=>p.online).length,screenCount:st.screenCount,gameplay:body.gameplay===true,game:st.gameplayStress?.game||(['fortunes','stupidity','sheep','avalie','fortunewheel','wizardingworld','lost','vault','golf','manor'].includes(body.game)?body.game:null),matchNumber:st.gameplayStress?.matches??null,round:st.match?.round??null,phase:st.match?.phase||null};
          for(const key of ['started','elapsedMs','minutes','streams','requests','errors','bytes','maxMs','p95Ms'])if(Number.isFinite(body[key])&&body[key]>=0)sample[key]=body[key];
          if(!Number.isFinite(sample.started))fail('Invalid stress sample.',400);
          sample.reason=['completed','stopped','session changed'].includes(body.reason)?body.reason:'running';
          const file=installedPath(__dirname,'data/logs','launcher-logs','stress-report.json');fs.mkdirSync(path.dirname(file),{recursive:true});
          let report={started:sample.started,game:sample.game,gameplay:sample.gameplay,samples:[]};try{const prior=JSON.parse(fs.readFileSync(file,'utf8'));if(prior.started===sample.started&&Array.isArray(prior.samples))report=prior;}catch{}
          report.samples.push(sample);report.samples=report.samples.slice(-800);report.displaySamples=stressDisplaySamples.filter(x=>x.at>=report.started).slice(-1600);fs.writeFileSync(file,JSON.stringify(report,null,2));return json(200,{ok:true});
        }if(route==='/api/display-health'){const st=room.state(token);if(st.self.role!=='tv')fail('Display only.',403);const n=(value,max)=>Number.isFinite(value)&&value>=0&&value<=max?Math.round(value):null;const data={fps:n(body.fps,1000),maxFrameMs:n(body.maxFrameMs,120000),width:n(body.width,16384),height:n(body.height,16384),quality:['low','medium','high'].includes(body.quality)?body.quality:null,jsHeapMB:n(body.jsHeapMB,65536)};if(st.match?.gameId==='wizardingworld'&&Array.isArray(body.events)){data.events=body.events.slice(0,32).filter(e=>e&&['wand-prepare','wand-draw','wand-result','hall-handoff','camera-handoff','movement','room-transition','board-build','board-prewarm','castle-shift'].includes(e.event)&&['low','medium','high'].includes(e.quality)).map(e=>({event:e.event,quality:e.quality,round:n(e.round,100000),fps:n(e.fps,1000),maxFrameMs:n(e.maxFrameMs,120000),slowFrames:n(e.slowFrames,15000),durationMs:n(e.durationMs,120000),ageMs:n(e.ageMs,120000)})).filter(e=>e.fps!==null&&e.maxFrameMs!==null&&e.slowFrames!==null&&e.durationMs>0&&e.ageMs!==null);}if(data.fps===null||data.quality===null)fail('Invalid display sample.',400);if(Array.isArray(body.incidents)){const allowed=['display-start','page-reloaded','page-hide','page-hidden','page-visible','fullscreen-change','browser-offline','browser-online','connection-lost','connection-restored','frame-gap','scene-empty','scene-restored','render-error','render-recovered','script-error','promise-error','context-lost','context-restored'];data.incidents=body.incidents.slice(0,32).filter(e=>e&&allowed.includes(e.kind)&&n(e.ageMs,86400000)!==null).map(e=>({kind:e.kind,ageMs:n(e.ageMs,86400000),durationMs:n(e.durationMs,86400000),game:['fortunes','avalie','sheep','fortunewheel','stupidity','dicebluff','wizardingworld','lost','vault','golf','manor'].includes(e.game)?e.game:null,phase:typeof e.phase==='string'&&/^[a-zA-Z0-9_-]{1,40}$/.test(e.phase)?e.phase:null,round:n(e.round,100000),visible:e.visible===true}));}const incidentsAccepted=diagnostics?.displayHealth?.(st,data)!==false;if(st.gameplayStress){stressDisplaySamples.push({at:Date.now(),game:st.gameplayStress.game,matchNumber:st.gameplayStress.matches,phase:st.match?.phase||null,round:st.match?.round??null,...data});if(stressDisplaySamples.length>1600)stressDisplaySamples.shift();}return json(200,{ok:true,incidentsAccepted});}if(route==='/api/voice-observation'){const st=room.state(token),m=st.match;if(!m||m.id!==body.match||!(st.self.role==='tv'||st.self.role==='host'&&st.screenCount===0)||!m.settings.voice||!['played','missing'].includes(body.status))fail('Voice observation unavailable.',403);const cue=m.cues.find(c=>c.id===body.cue&&c.speak&&c.text);if(!cue)fail('Voice cue expired.',404);const id=m.id+':'+cue.id,voiceId=cue.voice||room.studio.assignment(m.gameId).primary;const clip={id,match:m.id,game:m.gameId,text:cue.text,slot:cue.slot||1,voice:voiceId,at:Date.now(),status:body.status,composite:!!cue.parts,...(Array.isArray(cue.parts)?{parts:cue.parts.slice(0,32)}:{})};const prior=heardClips.findIndex(x=>x.id===id);if(prior>=0)heardClips.splice(prior,1);heardClips.push(clip);if(heardClips.length>100)heardClips.shift();return json(200,{ok:true});}if(route==='/api/content-flag'){const st=room.state(token),m=st.match;if(st.self.role==='tv'||!['stupidity','fortunes'].includes(m?.gameId)||m.id!==body.match||m.serial!==body.serial)fail('Content report expired.',409);const item=m.flaggable?.find(x=>x.id===body.id);if(!item)fail('Card is not visible to this player.',403);const id='content:'+m.id+':'+m.round+':'+item.id;if(!audioFlags.some(x=>x.id===id)){if(audioFlags.length>=500)fail('Flag list full.',409);audioFlags.push({id,game:m.gameId,contentKind:item.kind,text:item.text,reason:String(body.reason||'Review content').slice(0,200),flaggedAt:Date.now()});saveFlags()}return json(200,{ok:true});}if(route==='/api/voice-flags'){const st=room.state(token);if(st.self.role==='tv'||!st.match)fail('Active player only.',403);const clip=heardClips.find(x=>x.id===body.id&&x.match===st.match.id);if(!clip)fail('Clip expired.',404);if(!audioFlags.some(x=>x.id===clip.id)){if(audioFlags.length>=500)fail('Flag list full.',409);audioFlags.push({...clip,reason:String(body.reason||'Poor audio').slice(0,200),flaggedAt:Date.now()});saveFlags();}return json(200,{ok:true});}const response=route==='/api/join'?room.join(body):room.action(token,body);if(route==='/api/join')diagnostics?.joined(response.state);else diagnostics?.action(response,body.type);return json(200,response);
      }
      if(req.method!=='GET')return json(405,{error:'Method not allowed.'});
      // Only the three public branding assets are exposed; no arbitrary local files.
      const brandFile={'/Logo/PAPB.png':'PAPB.png','/Logo/APP.png':'APP.png','/Logo/APP.ico':'APP.ico','/favicon.ico':'APP.ico'};
      if(Object.hasOwn(brandFile,route)){
        const filename=brandFile[route],file=installedPath(__dirname,'assets/branding','Logo',filename);let bytes;
        try{bytes=fs.readFileSync(file);}catch(e){if(e.code==='ENOENT')return json(404,{error:'Brand asset not installed.'});throw e;}
        res.writeHead(200,{'Content-Type':filename.endsWith('.ico')?'image/x-icon':'image/png','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});return res.end(bytes);
      }
      if(route==='/'||route==='/index.html'||route==='/join'||route==='/tv'){
        let html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
        // Discover optional local brand assets on every page load.
        const brand={logo:fs.existsSync(installedPath(__dirname,'assets/branding','Logo','PAPB.png')),icon:fs.existsSync(installedPath(__dirname,'assets/branding','Logo','APP.png')),ico:fs.existsSync(installedPath(__dirname,'assets/branding','Logo','APP.ico'))};
        if(brand.logo)html=html.replace('<div class="logo">✦</div>','<img class="pav-brand-image" src="/Logo/PAPB.png" alt="Park Ave Play Box">');
        html=html.replace('</head>',(brand.icon?'<link rel="icon" type="image/png" href="/Logo/APP.png">':brand.ico?'<link rel="icon" href="/Logo/APP.ico">':'')+'<script>window.pavBrand='+JSON.stringify(brand)+';</script></head>');
        // Live clients need renderers, not the server's answer banks.
        html=html.replace(/const seed=\[[^\n]*\];/,'const seed=[];').replace(/const finaleBank=\[[\s\S]*?\n\];/,'const finaleBank=[];');
        html=html.replace('<script src="games/cards/cards-engine.js"></script><script src="games/cards/cards-browser.js"></script>','').replace(/<script src="games\/sheep\/sheep-(?:engine|questions|browser)\.js"><\/script>/g,'').replace('</body>','<script>window.lanJoinOptions='+JSON.stringify(joinOptions(req.socket.localPort,req.socket.localAddress,os.networkInterfaces()))+';window.pavEntry='+JSON.stringify(route==='/tv'?'tv':route==='/join'?'player':'legacy')+';window.lanVoiceAvailable='+JSON.stringify(voice.available)+';window.pavClientRevision='+JSON.stringify(browserRevision)+';</script><script src="/wizarding-lan-ui.js?v='+browserRevision+'"></script><link rel="stylesheet" href="/games/fortune-wheel/fortune-wheel-redesign.css?v='+browserRevision+'"><script src="/games/fortune-wheel/fortune-wheel-geometry.js?v='+browserRevision+'"></script><script src="/games/fortune-wheel/fortune-wheel-ui.js?v='+browserRevision+'"></script><script src="/lan-client.js?v='+browserRevision+'"></script></body>');
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end(html);
      }
      if(route==='/dice-bluff-table.webp'){const file=path.join(__dirname,'dice-bluff-table.webp');if(!fs.existsSync(file))return json(404,{error:'Table artwork not installed.'});res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));}
      if(route==='/games/sheep/sheep-shared.js'||route==='/dialogue/sheep.js'||route==='/sheep-shared.js'){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});return res.end(fs.readFileSync(path.join(__dirname,route==='/sheep-shared.js'?'games/sheep/sheep-shared.js':route.slice(1))));}
      if(['/avatars/cosmetics.js','/avatars/blob-renderer.js','/avatars/legacy-bridge.js','/avatars/blob.css'].includes(route)){
        res.writeHead(200,{'Content-Type':route.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(path.join(__dirname,'avatars',path.basename(route))));
      }
      // Temporary, allowlisted offline font comparison stylesheets.
      if(["/assets/fonts/Outfit.css","/assets/fonts/Rubik.css","/assets/fonts/PlusJakartaSans.css","/assets/fonts/NunitoSans.css","/assets/fonts/Sora.css","/assets/fonts/Montserrat.css","/assets/fonts/Fredoka.css","/assets/fonts/BarlowSemiCondensed.css"].includes(route)){
        const file=path.join(__dirname,'assets','fonts',path.basename(route));
        if(!fs.existsSync(file))return json(404,{error:'Font preview asset not installed.'});
        res.writeHead(200,{'Content-Type':'text/css; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));
      }
      // Serve only the bundled public typography resources; no arbitrary files.
      if(route==='/assets/typography.css'||route==='/assets/fonts/InterVariable.woff2'){
        const isFont=route.endsWith('.woff2'),file=path.join(__dirname,'assets',...(isFont?['fonts','InterVariable.woff2']:['typography.css']));
        if(!fs.existsSync(file))return json(404,{error:'Typography asset not installed.'});
        res.writeHead(200,{'Content-Type':isFont?'font/woff2':'text/css; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));
      }
      if(/^\/assets\/sfx\/adventure\/(crystal-rub-loop|crystal-reveal|tile-step|tile-special|rainbow-card|prank-target|golden-reveal|demon-soul|demon-reel-loop|demon-reel-stop)\.mp3$/.test(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file)||!fs.statSync(file).isFile())return json(404,{error:'Optional adventure sound not installed.'});res.writeHead(200,{'Content-Type':'audio/mpeg','Content-Length':fs.statSync(file).size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});return fs.createReadStream(file).pipe(res);}
      if(['/assets/music/sheep-gameplay','/assets/music/survey-says-gameplay','/assets/music/survey-says-finale','/assets/music/survey-says-theme','/assets/music/playbox-lobby','/assets/music/gameshow-intro','/assets/music/adventure-capybara','/assets/music/adventure-classic','/assets/music/adventure-demon','/assets/music/adventure-duck','/assets/music/adventure-unicorn','/assets/music/Wizard_main','/assets/music/fortune-wheel','/assets/music/cards-gameplay','/assets/music/lost-in-translation-gameplay','/assets/music/vault-heist-gameplay','/assets/music/golf-gameplay','/assets/music/park-manor-gameplay'].includes(route)){
        const folder=path.join(__dirname,'assets','music'),types={ogg:'audio/ogg',mp3:'audio/mpeg',wav:'audio/wav'};
        for(const ext of Object.keys(types)){const file=path.join(folder,path.posix.basename(route)+'.'+ext);if(fs.existsSync(file)&&fs.statSync(file).isFile()){const stat=fs.statSync(file);res.writeHead(200,{'Content-Type':types[ext],'Content-Length':stat.size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});return fs.createReadStream(file).pipe(res);}}
        return json(404,{error:'Optional Play Box music not installed.'});
      }
      if(['/assets/presenters/jerry.png','/assets/presenters/janine.png','/assets/presenters/survey-says.png','/assets/presenters/is-it-there.png','/assets/presenters/double-up.png','/assets/presenters/golden-five.png'].includes(route)){
        const file=path.join(__dirname,'assets','presenters',path.basename(route));
        if(!fs.existsSync(file))return json(404,{error:'Presenter asset not installed.'});
        res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));
      }
      if(['/assets/cos/jack.png','/assets/cos/logo.png'].includes(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file)){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store'});return res.end(fs.readFileSync(file));}
      if(/^\/assets\/sheep\/(?:logo|presenter|farm-background|(?:large|medium|small|compact)-(?:standard|premium)(?:-(?:north|south))?|shelter|water-trough|hay-bale|wildflowers|specials\/(?:split|room|black|double))\.png$/.test(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file)){res.writeHead(404);return res.end();}const stat=fs.statSync(file),etag='"'+stat.size.toString(16)+'-'+Math.floor(stat.mtimeMs).toString(16)+'"';const headers={'Content-Type':'image/png','Cache-Control':route.startsWith('/assets/wizarding/')?'private, max-age=300':'private, no-cache','ETag':etag,'X-Content-Type-Options':'nosniff'};if(req.headers['if-none-match']===etag){res.writeHead(304,headers);return res.end();}res.writeHead(200,{...headers,'Content-Length':stat.size});return fs.createReadStream(file).pipe(res);}
      if(/^\/assets\/adventure\/logos\/(classic|demon|capybara|unicorn|duck)\.png$/.test(route)){
        const file=path.join(__dirname,route.slice(1));
        if(!fs.existsSync(file))return json(404,{error:'Optional world logo not installed.'});
        res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));
      }
      if(/^\/assets\/adventure\/characters\/(classic|demon|capybara|unicorn|duck)-(base|mask)\.png$/.test(route)){
        const file=path.join(__dirname,route.slice(1));
        if(!fs.existsSync(file))return json(404,{error:'Optional world character artwork not installed.'});
        res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));
      }
      if(['/assets/adventure/logo.png','/assets/adventure/presenter.png'].includes(route)){
        const file=path.join(__dirname,'assets','adventure',path.basename(route));
        if(!fs.existsSync(file))return json(404,{error:'Adventure artwork not installed.'});
        res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));
      }
      // Read-only visual reward gallery: no room token, rewards, or game-state mutation.
      if(route==='/wizarding-rewards'){
        if(req.method!=='GET')fail('Unknown reward preview action.',404);
        const E=require('./games/wizarding/wizarding-engine'),beans=[];
        for(const group of E.beanRarities){let start=0;for(const prior of E.beanRarities){if(prior===group)break;start+=prior.rate/100;}for(const [i,o] of group.options.entries()){const g=E.create([{name:'Practice wizard',house:0},{name:'Practice partner',house:1}],()=>.42),draws=[start+group.rate/200,(i+.5)/group.options.length];g.phase='result';g.result={kind:'mysteryChoice'};g.rng=()=>draws.shift()??0;E.mysteryChoice(g,'bean');beans.push({...g.result,seq:beans.length+1,announced:true,delay:0,slug:o.flavour.toLowerCase().replace(/[^a-z0-9]+/g,'-')});}}
        const file=path.join(__dirname,'games','wizarding','wizarding-rewards-preview.html'),page=fs.readFileSync(file,'utf8').replace('/* REWARD_DATA */',()=>JSON.stringify({cards:E.magicCards,beans}).replace(/</g,'\\u003c'));
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});return res.end(page);
      }
      if(['/admin/wizarding-trials','/admin/wizarding-trials/engine.js'].includes(route)){
        if(!localAdmin(req))fail('Trial practice is available only on the host PC via localhost.',403);
        if(req.method!=='GET')fail('Unknown trial practice action.',404);
        const folder=path.join(__dirname,'games','wizarding');
        if(route.endsWith('/engine.js')){
          const source=fs.readFileSync(path.join(folder,'wizarding-trials.js'),'utf8'),houses=require('./games/wizarding/wizarding-engine').H;
          res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
          return res.end('(function(){const module={exports:{}};'+source+'\nwindow.PAPBTrialPractice=module.exports;window.PAPBPracticeHouses='+JSON.stringify(houses)+';})();');
        }
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});
        return res.end(fs.readFileSync(path.join(folder,'wizarding-trials-practice.html')));
      }
      // Standalone, synthetic 3D castle demo. Read-only; no live room state.
      if(route==='/wizarding-3d-preview.html'){
        if(req.method!=='GET')fail('Unknown castle preview action.',404);
        const {renderPreview}=require('./games/wizarding/wizarding-3d-preview.cjs');
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});
        return res.end(renderPreview());
      }
      if(route==='/wizarding-world-prototype.html'){
        const file=path.join(__dirname,'games/wizarding/wizarding-world-prototype.html');if(!fs.existsSync(file))return json(404,{error:'Wizarding World development preview not installed.'});
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'"});return res.end(fs.readFileSync(file));
      }
      if(['/games/adventure/adventure-engine.js','/games/adventure/adventure-guide.js','/adventure-preview.html','/adventure-engine.js','/adventure-guide.js','/dialogue/avalie.js','/assets/adventure-guide.css'].includes(route)||/^\/assets\/adventure\/worlds\/(classic|demon|capybara|unicorn|duck|pineapple-sponge)\.(webp|svg)$/.test(route)||/^\/assets\/adventure\/crystal\/(orb|stand)\.webp$/.test(route)||/^\/assets\/adventure\/logos\/(classic|demon|capybara|unicorn|duck)\.svg$/.test(route)){
        const file=path.join(__dirname,route.startsWith('/adventure-')?'games/adventure':'',route.slice(1));if(!fs.existsSync(file))return json(404,{error:'Adventure asset not installed.'});
        const mime=route.endsWith('.html')?'text/html; charset=utf-8':route.endsWith('.css')?'text/css; charset=utf-8':route.endsWith('.webp')?'image/webp':route.endsWith('.svg')?'image/svg+xml':'text/javascript; charset=utf-8';
        res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));
      }
      if(['/games/fortune-wheel/fortune-wheel-geometry.js','/games/fortune-wheel/fortune-wheel-ui.js','/games/fortune-wheel/fortune-wheel-redesign.css'].includes(route)){res.writeHead(200,{'Content-Type':route.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(path.join(__dirname,route.slice(1))));}
      if(/^\/assets\/vault\/(logo|nova|background|door|open|lockdown|role-(?:electronics|tech|thinker|researcher))\.(png|webp)$/.test(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file)){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':route.endsWith('.png')?'image/png':'image/webp','Cache-Control':'private, max-age=300','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));}
      if(/^\/assets\/golf\/(logo|clive|clive-avatar|lobby|trophy|theme-(?:football|racing|christmas)|course-(?:football|racing|christmas))\.(png|webp)$/.test(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file)){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':route.endsWith('.png')?'image/png':'image/webp','Cache-Control':'private, max-age=300','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));}
      if(['/games/manor/manor-shared.js','/games/manor/manor-house.js','/games/manor/manor-ui.js','/games/manor/manor.css'].includes(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file)){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':route.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));}
      // Optional drawing of the family's own house. It lives in the ignored data folder and is never part of the repository.
      if(['/assets/manor/inspector.webp','/assets/manor/inspector-face.webp'].includes(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file)){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));}
      if(route==='/games/manor/logo.png'){const file=[path.join(__dirname,'data','games','manor','logo.png'),path.join(__dirname,'assets','manor','logo.png')].find(f=>fs.existsSync(f));if(!file||fs.statSync(file).size>5e6){res.writeHead(404,{'Cache-Control':'no-store'});return res.end();}res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));}
      if(route==='/games/manor/house.json'){const file=[path.join(__dirname,'data','games','manor','house.json'),path.join(__dirname,'games','manor','house.json')].find(f=>fs.existsSync(f));if(!file||fs.statSync(file).size>2e6){res.writeHead(204,{'Cache-Control':'no-store'});return res.end();}res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));}
      if(['/games/golf/golf-ui.js','/games/golf/golf.css','/games/golf/golf-physics.js','/games/golf/golf-courses.js','/games/golf/golf-render.js'].includes(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file)){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':route.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));}
      if(['/games/vault/vault-ui.js','/games/vault/vault.css'].includes(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file)){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':route.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));}
      if(['/games/lost-in-translation/lost-ui.js','/games/lost-in-translation/lost.css','/assets/lost-in-translation/logo.webp','/assets/lost-in-translation/sophie.webp'].includes(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file)){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':route.endsWith('.css')?'text/css; charset=utf-8':route.endsWith('.webp')?'image/webp':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(file));}
      if(/^\/assets\/wheel\/rounds\/(quick|classic|treasure|mystery|stakes|dash|bank|double|rush|blind|finale)\.webp$/.test(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file)){res.writeHead(404);return res.end();}const stat=fs.statSync(file),etag='"'+stat.size.toString(16)+'-'+Math.floor(stat.mtimeMs).toString(16)+'"',headers={'Content-Type':'image/webp','Cache-Control':'private, max-age=300','ETag':etag,'X-Content-Type-Options':'nosniff'};if(req.headers['if-none-match']===etag){res.writeHead(304,headers);return res.end();}res.writeHead(200,{...headers,'Content-Length':stat.size});return fs.createReadStream(file).pipe(res);}
      if(['/assets/wheel/Ann.png','/assets/wheel/Deb.png','/assets/wheel/Wheel.png','/assets/wizarding/logo.png','/assets/wizarding/presenter.png'].includes(route)||/^\/assets\/wizarding\/houses\/(embercrest|goldbriar|thornscale|moonmere)\.png$/.test(route)||/^\/assets\/wizarding\/rolls\/roll-(?:0[1-9]|[12][0-9]|3[0-2])\.png$/.test(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file)){res.writeHead(404);return res.end();}const stat=fs.statSync(file),etag='"'+stat.size.toString(16)+'-'+Math.floor(stat.mtimeMs).toString(16)+'"',headers={'Content-Type':'image/png','Cache-Control':'private, no-cache','ETag':etag,'X-Content-Type-Options':'nosniff'};if(req.headers['if-none-match']===etag){res.writeHead(304,headers);return res.end();}res.writeHead(200,{...headers,'Content-Length':stat.size});return fs.createReadStream(file).pipe(res);}
      if(route==='/assets/wizarding/rooms/castle-wall.svg'){res.writeHead(200,{'Content-Type':'image/svg+xml','X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=3600'});return res.end(fs.readFileSync(path.join(__dirname,'assets/wizarding/rooms/castle-wall.svg')));}
      if(route==='/assets/wizarding/trials/illustrations.svg'){res.writeHead(200,{'Content-Type':'image/svg+xml','X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=3600'});return res.end(fs.readFileSync(path.join(__dirname,'assets/wizarding/trials/illustrations.svg')));}
      if(/^\/assets\/wizarding\/rooms\/(great-hall|red-common-room|yellow-common-room|green-common-room|blue-common-room|charms-classroom|defence-classroom|dark-arts-classroom|transfiguration-classroom|divination-classroom|enchantments-classroom|key-hut|ministry-of-magic|dining-hall|herbology-classroom|castle-board|castle-stage)\.webp$/.test(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file))return json(404,{error:'Optional Wizarding room art not installed.'});const stat=fs.statSync(file),etag='"'+stat.size.toString(16)+'-'+Math.floor(stat.mtimeMs).toString(16)+'"',headers={'Content-Type':'image/webp','Cache-Control':'private, max-age=300','ETag':etag,'X-Content-Type-Options':'nosniff'};if(req.headers['if-none-match']===etag){res.writeHead(304,headers);return res.end();}res.writeHead(200,{...headers,'Content-Length':stat.size});return fs.createReadStream(file).pipe(res);}
      if(/^\/assets\/wizarding\/tiles\/stone-(32|64|128)\.webp$/.test(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file))return json(404,{error:'Optional Wizarding tile art not installed.'});const stat=fs.statSync(file),etag='"'+stat.size.toString(16)+'-'+Math.floor(stat.mtimeMs).toString(16)+'"',headers={'Content-Type':'image/webp','Cache-Control':'private, max-age=300','ETag':etag,'X-Content-Type-Options':'nosniff'};if(req.headers['if-none-match']===etag){res.writeHead(304,headers);return res.end();}res.writeHead(200,{...headers,'Content-Length':stat.size});return fs.createReadStream(file).pipe(res);}
      if(route==='/assets/wizarding/cards/mystery-card.png'){const dir=path.join(__dirname,'assets','wizarding','cards'),file=['mystery-card.png','Golden Midnight Mystery Card.png'].map(n=>path.join(dir,n)).find(f=>fs.existsSync(f));if(!file)return json(404,{error:'Optional Wizarding card art not installed.'});const stat=fs.statSync(file),etag='"'+stat.size.toString(16)+'-'+Math.floor(stat.mtimeMs).toString(16)+'"',headers={'Content-Type':'image/png','Cache-Control':'private, max-age=300','ETag':etag,'X-Content-Type-Options':'nosniff'};if(req.headers['if-none-match']===etag){res.writeHead(304,headers);return res.end();}res.writeHead(200,{...headers,'Content-Length':stat.size});return fs.createReadStream(file).pipe(res);}
      if(/^\/assets\/wizarding\/cards\/(swiftstep|secondwind|roomrunner|beanward|spellweaver|hearthkeeper|keykeeper|trialcharm)\.webp$/.test(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file))return json(404,{error:'Optional Wizarding card art not installed.'});const stat=fs.statSync(file),etag='"'+stat.size.toString(16)+'-'+Math.floor(stat.mtimeMs).toString(16)+'"',headers={'Content-Type':'image/webp','Cache-Control':'private, max-age=300','ETag':etag,'X-Content-Type-Options':'nosniff'};if(req.headers['if-none-match']===etag){res.writeHead(304,headers);return res.end();}res.writeHead(200,{...headers,'Content-Length':stat.size});return fs.createReadStream(file).pipe(res);}
      if(/^\/assets\/wizarding\/beans\/(?:crystal-bean-card\.webp|crystal-colour-mask\.png|pattern-(?:speckles|stripes|swirls|stars)\.png)$/.test(route)){const file=path.join(__dirname,route.slice(1));if(!fs.existsSync(file))return json(404,{error:'Optional Wizarding bean art not installed.'});const stat=fs.statSync(file),etag='"'+stat.size.toString(16)+'-'+Math.floor(stat.mtimeMs).toString(16)+'"',headers={'Content-Type':route.endsWith('.png')?'image/png':'image/webp','Cache-Control':'private, max-age=300','ETag':etag,'X-Content-Type-Options':'nosniff'};if(req.headers['if-none-match']===etag){res.writeHead(304,headers);return res.end();}res.writeHead(200,{...headers,'Content-Length':stat.size});return fs.createReadStream(file).pipe(res);}
      if(route==='/wizarding-lan-ui.js'){res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end(fs.readFileSync(path.join(__dirname,'games/wizarding/wizarding-lan-ui.js')));}
      if(route==='/lan-client.js'){
        res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});return res.end(fs.readFileSync(path.join(__dirname,'lan-client.js')));
      }
      json(404,{error:'Not found.'});
    }catch(e){diagnostics?.failure(e.status||500);json(e.status||500,{error:e.status?e.message:'Server error.'});if(!e.status)console.error(e);}
  });
  server.on('close',()=>{inventoryClosed=true;void inventoryWorker?.terminate();clearInterval(heartbeat);bank.close();room.close();voice.close();diagnostics?.close();});return server;
}
function lostVoiceContent(packs){const seen=new Set(),lines=[];for(const p of packs||[])for(const c of p.cards||[]){const text=answerLine(c.answer);if(seen.has(text))continue;seen.add(text);lines.push({id:'content-'+require('node:crypto').createHash('sha256').update(text).digest('hex').slice(0,20),slot:1,text,kind:'answer',scene:'content'});}return lines;}
function loadLostPacks(file){try{return lostContent.load(file);}catch{console.warn('Lost in Translation private pack could not be loaded. Check data/games/lost/lost-private-packs.json.');return [];}}
function startServer(){
  const port=Number(process.env.PORT||8080),diagnostics=require('./session-diagnostics').createDiagnostics(installedPath(__dirname,'data/logs','launcher-logs'),{root:__dirname});
  const pack=(game,file)=>installedPath(__dirname,'data/games/'+game,'',file);
  const room=createRoom(Date.now,{diagnostics,sheepPaths:{privatePackFile:pack('sheep','sheep-private-packs.json'),privateUsageFile:pack('sheep','sheep-pack-usage.json')},historyFile:path.join(__dirname,'lan-history.json'),sessionFile:path.join(__dirname,'.playbox-session.json'),privatePacks:loadSurveyPacks(pack('survey','survey-private-packs.json')),packUsageFile:pack('survey','survey-pack-usage.json'),fortunePacks:loadFortunePacks(pack('fortune-wheel','fortune-wheel-private-packs.json'),true),fortuneUsageFile:pack('fortune-wheel','fortune-wheel-pack-usage.json'),lostPacks:loadLostPacks(pack('lost','lost-private-packs.json')),lostUsageFile:pack('lost','lost-pack-usage.json'),cardsBank:loadCardsPacks(pack('cards','cards-private-packs.json'),{log:m=>console.warn(m)}).bank}),displays=require('./display-watch').watchDisplays(x=>room.displaySignal(x),{enabled:false});room.setAutoPauseListener(on=>displays.setEnabled(on));
  const server=createServer(room,{launcherToken:process.env.PAV_LAUNCHER_TOKEN||null,diagnostics});server.on('close',()=>displays.close());return server.listen(port,'0.0.0.0',()=>{
    console.log('Park Ave Play Box LAN lobby: http://localhost:'+port);
    for(const list of Object.values(os.networkInterfaces()))for(const n of list||[])if(n.family==='IPv4'&&!n.internal)console.log('On your phone: http://'+n.address+':'+port);
  });
}
if(require.main===module)startServer();
module.exports={createRoom,createServer,startServer};
