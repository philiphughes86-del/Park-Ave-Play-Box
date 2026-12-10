'use strict';
// A conservative compatibility gate. Any changed rules/adapter source requires a new
// explicit compatibility audit; CSS/art-only changes outside these files are safe.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const versions={dicebluff:{release:'1.0.0',rules:1,save:1,files:['dice-bluff-engine.js','dice-bluff-lan.js','dialogue/dicebluff.js']},fortunes:{release:'1.0.2',rules:1,save:1,files:['survey-engine.js','index.html','dialogue/fortunes.js','survey-content.js']},stupidity:{release:'2.1.0',rules:3,save:2,files:['cards-engine.js','dialogue/stupidity.js']},sheep:{release:'1.0.0',rules:1,save:1,files:['sheep-engine.js','sheep-lan.js','dialogue/sheep.js']},avalie:{release:'6.6.29',rules:18,save:5,files:['adventure-engine.js','adventure-lan.js']}};
for(const v of Object.values(versions)){const hash=createHash('sha256');for(const file of v.files){let data=fs.readFileSync(path.join(__dirname,file),'utf8').replace(/\r\n/g,'\n');if(file==='index.html')data=data.match(/<script>([\s\S]*?)<\/script>/)?.[1]||data;hash.update(file+'\0'+data+'\0');}v.fingerprint=hash.digest('hex');}
function capture(id,engine){const v=versions[id];if(!v||!engine?.checkpoint)return null;const data=engine.checkpoint();return data?{id,release:v.release,rules:v.rules,save:v.save,fingerprint:v.fingerprint,data}:null;}
function restore(record,engines){const v=versions[record?.id];if(!v||record.rules!==v.rules||record.save!==v.save||record.fingerprint!==v.fingerprint||!record.data||!engines[record.id]?.restore)return false;try{engines[record.id].restore(record.data);return true;}catch(e){engines[record.id].stop();console.error('Game restore rejected:',e.message);return false;}}
module.exports={versions,capture,restore};
