'use strict';
// Park Golf ball locker: each family profile keeps its ball look (colour, pattern, trail) and the trails it has
// earned, for ever (Phil, 21 December: cosmetics are end-of-game rewards, not mystery-box prizes).
// Stored beside the match history as <history>.golf-locker.json. Bots and guests without a profile never save.
const fs=require('node:fs');
const TRAILS=Object.freeze({none:'No trail',sparkle:'Sparkle Trail',comet:'Comet Trail',rainbow:'Rainbow Trail',streamers:'Streamer Trail',confetti:'Confetti Cannon',flames:'Flame Trail',smoke:'Tyre Smoke',chequered:'Chequered Flag Trail',snow:'Snowflake Trail',tinsel:'Tinsel Trail'});
// How each trail is earned. Everyone starts with Sparkle so the locker has something to choose from.
const EARN=Object.freeze({sparkle:'Starter trail',comet:'Win a match',rainbow:'Score a hole in one',streamers:'Finish a round with a Stadium Field hole',confetti:'Birdie a Stadium Field hole',flames:'Finish a round with a Grand Prix hole',smoke:'Birdie a Grand Prix hole',chequered:'Win a match with a Grand Prix hole',snow:'Finish a round with a Winter Wonderland hole',tinsel:'Birdie a Winter Wonderland hole'});
const STARTER=['none','sparkle'];
const PATTERNS=Object.freeze({plain:'Plain',stripe:'Stripe',spots:'Spots',star:'Star',checks:'Checks',half:'Two-tone'});
const COLOURS=Object.freeze(['bloobie','#ff5c5c','#ff9f43','#ffd84a','#5fe08f','#2fd0c4','#4f8ff0','#b18cff','#ff7ab8','#f6f2eb','#42404a']);

function clean(raw){
 const owned=[...new Set([...STARTER,...(Array.isArray(raw?.owned)?raw.owned:[]).filter(t=>Object.hasOwn(TRAILS,t))])];
 const look=raw?.look||{};
 return {owned,look:{colour:COLOURS.includes(look.colour)?look.colour:'bloobie',pattern:Object.hasOwn(PATTERNS,look.pattern)?look.pattern:'plain',trail:owned.includes(look.trail)?look.trail:'none'}};
}
function createGolfLocker(file){
 let data={};
 if(file)try{const x=JSON.parse(fs.readFileSync(file,'utf8'));if(x&&typeof x==='object')data=x}catch{}
 const save=()=>{if(!file)return;try{fs.writeFileSync(file+'.tmp',JSON.stringify(data),{mode:0o600});fs.renameSync(file+'.tmp',file)}catch(e){console.error('Park Golf locker save failed',e.message)}};
 return {
  get(key){return clean(key?data[key]:null)},
  setLook(key,look){if(!key)return clean(null);const cur=clean(data[key]);data[key]={owned:cur.owned,look:clean({owned:cur.owned,look:{...cur.look,...look}}).look};save();return clean(data[key])},
  unlock(key,trails){if(!key)return [];const cur=clean(data[key]),fresh=[...new Set(trails)].filter(t=>Object.hasOwn(TRAILS,t)&&!cur.owned.includes(t));if(!fresh.length)return [];data[key]={owned:[...cur.owned,...fresh],look:cur.look};save();return fresh}
 };
}
module.exports={createGolfLocker,clean,TRAILS,EARN,PATTERNS,COLOURS,STARTER};
