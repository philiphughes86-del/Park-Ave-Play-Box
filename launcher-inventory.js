'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const definitions=[
 ['launcher','Control Centre','21',['Play Box Launcher.ps1','launcher.xaml','Update Play Box.ps1','launcher-inventory.js']],
 ['server','LAN server','1.0.98',['server.js','lan-client.js','lan-qr.js','launcher-server.js','session-diagnostics.js','glory.js','player-identity.js','winner-results.js','device-manager.html']],
 ['lobby','Lobby & interface','0.25.97',['index.html','lan-client.js','assets/typography.css','assets/fonts']],
 ['avatars','Bloobies & cosmetics','2.3.4',['avatars']],
 ['voice','Voice Studio & engine','1.0.16',['voice-studio.js','voice-bank.js','voice-engine.js','voice-studio.html','speech-text.js','voice-worker.py','chatterbox-worker.py','dialogue/lobby.js']],
 ['saves','Session & game saves','1.0.14',['game-save.js','server.js']],
 ['fortunes','Survey Says!','1.5.11',['survey-engine.js','survey-content.js','index.html','dialogue/fortunes.js','assets/presenters']],
 ['stupidity','Cards of Stupidity','2.5.3',['cards-engine.js','cards-browser.js','dialogue/stupidity.js']],
 ['sheep',"Don't Be A Sheep",'1.1.27',['sheep-engine.js','sheep-lan.js','sheep-content.js','sheep-browser.js','sheep-questions.js','sheep-shared.js','dialogue/sheep.js','assets/sheep']],
 ['wizardingworld','Wizarding World','0.6.46',['wizarding-world-prototype.html','wizarding-engine.js','wizarding-trials.js','wizarding-lan.js','wizarding-lan-ui.js','dialogue/wizardingworld.js','assets/wizarding','assets/music/Wizard_main.mp3']],
 ['fortunewheel','Fortune Wheel (prototype)','0.6.0',['fortune-wheel-lan.js','fortune-wheel-content.js','dialogue/fortunewheel.js','lan-client.js','index.html','assets/wheel','assets/music/fortune-wheel.mp3']],
 ['avalie',"Avalie's Adventure",'6.6.54',['adventure-preview.html','adventure-engine.js','adventure-lan.js','adventure-guide.js','lan-client.js','index.html','dialogue/avalie.js','assets/adventure','assets/adventure-guide.css']]
];
const required={
 launcher:['Play Box Launcher.ps1','launcher.xaml','Update Play Box.ps1','launcher-inventory.js'],
 server:['server.js','lan-client.js','lan-qr.js','launcher-server.js','device-manager.html'],
 lobby:['index.html','lan-client.js'],
 avatars:['avatars/blob-renderer.js','avatars/blob.css','avatars/cosmetics.js','avatars/legacy-bridge.js'],
 voice:['voice-studio.js','voice-bank.js','voice-engine.js','voice-studio.html','speech-text.js'],
 saves:['game-save.js'],
 fortunes:['survey-engine.js','index.html','survey-content.js'],
 stupidity:['cards-engine.js','cards-browser.js'],
 sheep:['sheep-engine.js','sheep-lan.js','sheep-questions.js','sheep-shared.js'],
 fortunewheel:['fortune-wheel-lan.js','fortune-wheel-content.js','dialogue/fortunewheel.js'],
 wizardingworld:['wizarding-world-prototype.html','wizarding-engine.js','wizarding-trials.js','wizarding-lan.js','wizarding-lan-ui.js'],
 avalie:['adventure-preview.html','adventure-engine.js','adventure-lan.js','adventure-guide.js']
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
if(require.main===module)console.log(JSON.stringify(inventory(process.argv[2]||__dirname)));
module.exports={inventory};
