'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const definitions=[
 ['launcher','Control Centre','31',['Play Box Launcher.ps1','launcher.xaml','Update Play Box.ps1','launcher-inventory.js']],
 ['server','LAN server','1.0.210',['server.js','display-watch.js','display-watch.ps1','family-roles.js','installation-paths.js','lan-client.js','lan-qr.js','launcher-server.js','dev-tools/archive-flat-layout.cjs','session-diagnostics.js','glory.js','player-identity.js','winner-results.js','pages/admin/device-manager.html']],
 ['lobby','Lobby & interface','0.28.15',['index.html','lan-client.js','assets/typography.css','assets/fonts']],
 ['avatars','Bloobies & cosmetics','2.4.3',['avatars']],
 ['voice','Voice Studio & engine','1.0.26',['installation-paths.js','voice-studio.js','voice-bank.js','voice-engine.js','pages/admin/voice-studio.html','speech-text.js','voice-worker.py','chatterbox-worker.py','dialogue/lobby.js']],
 ['saves','Session & game saves','1.0.54',['game-save.js','server.js']],
 ['fortunes','Survey Says!','1.5.29',['games/survey/survey-engine.js','games/survey/survey-content.js','index.html','dialogue/fortunes.js','assets/presenters']],
 ['stupidity','Cards of Stupidity','2.8.6',['games/cards/cards-engine.js','games/cards/cards-browser.js','dialogue/stupidity.js']],
 ['sheep',"Don't Be A Sheep",'1.4.3',['games/sheep/sheep-engine.js','games/sheep/sheep-lan.js','games/sheep/sheep-content.js','games/sheep/sheep-browser.js','games/sheep/sheep-questions.js','games/sheep/sheep-shared.js','dialogue/sheep.js','assets/sheep']],
 ['wizardingworld','Wizarding World','0.7.19',['games/wizarding/wizarding-world-prototype.html','games/wizarding/wizarding-3d-preview.html','games/wizarding/wizarding-3d-preview.cjs','games/wizarding/wizarding-3d-adventure.js','games/wizarding/wizarding-3d-challenges.js','games/wizarding/wizarding-engine.js','games/wizarding/wizarding-trials.js','games/wizarding/wizarding-trials-practice.html','games/wizarding/wizarding-rewards-preview.html','games/wizarding/wizarding-lan.js','games/wizarding/wizarding-lan-ui.js','dialogue/wizardingworld.js','assets/wizarding','assets/music/Wizard_main.mp3']],
 ['fortunewheel','Fortune Wheel','0.10.2',['games/fortune-wheel/fortune-wheel-lan.js','games/fortune-wheel/fortune-wheel-geometry.js','games/fortune-wheel/fortune-wheel-ui.js','games/fortune-wheel/fortune-wheel-redesign.css','games/fortune-wheel/fortune-wheel-content.js','dialogue/fortunewheel.js','lan-client.js','index.html','assets/wheel','assets/music/fortune-wheel.mp3']],
 ['lost','Lost in Translation','0.3.6',['games/lost-in-translation/lost-lan.js','games/lost-in-translation/lost-content.js','games/lost-in-translation/lost-ui.js','games/lost-in-translation/lost.css','dialogue/lost.js','assets/lost-in-translation']],
 ['vault','Vault Heist','0.4.6',['games/vault/vault-lan.js','games/vault/vault-engine.js','games/vault/vault-elements.js','games/vault/vault-ui.js','games/vault/vault.css','dialogue/vault.js']],
 ['golf','Park Golf','0.9.1',['games/golf/golf-lan.js','games/golf/golf-physics.js','games/golf/golf-courses.js','games/golf/golf-ai.js','games/golf/golf-locker.js','games/golf/golf-render.js','games/golf/golf-ui.js','games/golf/golf.css','dialogue/golf.js','assets/golf/course-football.webp','assets/golf/course-racing.webp','assets/golf/course-christmas.webp']],
 ['manor','Midnight at Park Manor','1.6.2',['assets/manor','games/manor/house.json','games/manor/manor-lan.js','games/manor/manor-shared.js','games/manor/manor-house.js','games/manor/manor-ui.js','games/manor/manor.css','dialogue/manor.js']],
 ['avalie',"Avalie's Adventure",'6.6.68',['games/adventure/adventure-preview.html','games/adventure/adventure-engine.js','games/adventure/adventure-lan.js','games/adventure/adventure-guide.js','lan-client.js','index.html','dialogue/avalie.js','assets/adventure','assets/adventure-guide.css']]
];
const required={
 launcher:['Play Box Launcher.ps1','launcher.xaml','Update Play Box.ps1','launcher-inventory.js'],
 server:['server.js','display-watch.js','display-watch.ps1','installation-paths.js','lan-client.js','lan-qr.js','launcher-server.js','pages/admin/device-manager.html'],
 lobby:['index.html','lan-client.js'],
 avatars:['avatars/blob-renderer.js','avatars/blob.css','avatars/cosmetics.js','avatars/legacy-bridge.js'],
 voice:['installation-paths.js','voice-studio.js','voice-bank.js','voice-engine.js','pages/admin/voice-studio.html','speech-text.js'],
 saves:['game-save.js'],
 fortunes:['games/survey/survey-engine.js','index.html','games/survey/survey-content.js'],
 stupidity:['games/cards/cards-engine.js','games/cards/cards-browser.js'],
 sheep:['games/sheep/sheep-engine.js','games/sheep/sheep-lan.js','games/sheep/sheep-questions.js','games/sheep/sheep-shared.js'],
 fortunewheel:['games/fortune-wheel/fortune-wheel-lan.js','games/fortune-wheel/fortune-wheel-geometry.js','games/fortune-wheel/fortune-wheel-ui.js','games/fortune-wheel/fortune-wheel-content.js','dialogue/fortunewheel.js'],
 wizardingworld:['games/wizarding/wizarding-world-prototype.html','games/wizarding/wizarding-3d-preview.html','games/wizarding/wizarding-3d-preview.cjs','games/wizarding/wizarding-3d-adventure.js','games/wizarding/wizarding-3d-challenges.js','games/wizarding/wizarding-engine.js','games/wizarding/wizarding-trials.js','games/wizarding/wizarding-lan.js','games/wizarding/wizarding-lan-ui.js'],
 lost:['games/lost-in-translation/lost-lan.js','games/lost-in-translation/lost-content.js','games/lost-in-translation/lost-ui.js','dialogue/lost.js'],
 vault:['games/vault/vault-lan.js','games/vault/vault-engine.js','games/vault/vault-elements.js','games/vault/vault-ui.js','dialogue/vault.js'],
 golf:['games/golf/golf-lan.js','games/golf/golf-physics.js','games/golf/golf-courses.js','games/golf/golf-ai.js','games/golf/golf-locker.js','games/golf/golf-render.js','games/golf/golf-ui.js','dialogue/golf.js','assets/golf/course-football.webp','assets/golf/course-racing.webp','assets/golf/course-christmas.webp'],
 manor:['games/manor/manor-lan.js','games/manor/manor-shared.js','games/manor/manor-house.js','games/manor/manor-ui.js','dialogue/manor.js'],
 avalie:['games/adventure/adventure-preview.html','games/adventure/adventure-engine.js','games/adventure/adventure-lan.js','games/adventure/adventure-guide.js']
};
function inventory(root=__dirname,{persist=true}={}){
 const marker=path.join(root,'.playbox-inventory.json');let previous={};
 try{previous=JSON.parse(fs.readFileSync(marker,'utf8'));}catch{}
 const result=[];
 for(const [id,name,version,files] of definitions){
  const hash=crypto.createHash('sha256');let latest=0,count=0;
  function walk(rel){
   const file=path.join(root,rel);let stat;try{stat=fs.lstatSync(file)}catch{return}
   if(stat.isSymbolicLink())return;
   if(stat.isDirectory()){let names;try{names=fs.readdirSync(file).sort()}catch{return}for(const n of names)walk(rel+'/'+n);return;}
   if(!stat.isFile())return;
   let bytes;try{bytes=fs.readFileSync(file)}catch{return}
   hash.update(rel+'\0');hash.update(bytes);latest=Math.max(latest,stat.mtimeMs);count++;
  }
  for(const file of files)walk(file);
  const missing=required[id].filter(rel=>{try{return !fs.statSync(path.join(root,rel)).isFile()}catch{return true}});
  const revision=count?hash.digest('hex'):null,old=previous[id];const date=!count?null:old?.revision===revision&&Number.isFinite(Date.parse(old.updated))?old.updated:new Date(latest).toISOString();
  result.push({id,name,version,revision,updated:date,missing});
 }
 const next=Object.fromEntries(result.map(x=>[x.id,{revision:x.revision,updated:x.updated}]));
 if(persist&&JSON.stringify(next)!==JSON.stringify(previous)){try{fs.writeFileSync(marker+'.tmp',JSON.stringify(next),{mode:0o600});fs.renameSync(marker+'.tmp',marker);}catch{}}
 return result;
}
const {isMainThread,parentPort,workerData}=require('node:worker_threads');
if(!isMainThread&&workerData?.playboxInventory)parentPort.postMessage(inventory(workerData.root));
else if(require.main===module)console.log(JSON.stringify(inventory(process.argv[2]||__dirname)));
module.exports={inventory};
