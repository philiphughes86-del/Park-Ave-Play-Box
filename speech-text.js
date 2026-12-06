'use strict';
const crypto=require('node:crypto');
const canonical=s=>s.replace(/[\u2018\u2019\u02bc]/g,"'").toLowerCase();
const escaped=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
function speakText(text,voice,rules=[]){
 const map=new Map();
 for(const r of rules.filter(r=>!r.voice))map.set(canonical(r.word),r.spoken);
 for(const r of rules.filter(r=>r.voice===voice))map.set(canonical(r.word),r.spoken);
 if(!map.size)return text;
 const alternatives=[...map.keys()].sort((a,b)=>b.length-a.length).map(escaped).map(s=>s.replace(/'/g,"['\u2018\u2019\u02bc]"));
 const pattern=new RegExp("(?<![\\p{L}\\p{N}_])(?:"+alternatives.join('|')+")(?![\\p{L}\\p{N}_])",'giu');
 return text.replace(pattern,m=>map.get(canonical(m))??m);
}
const clipKey=(game,slot,voice,text)=>crypto.createHash('sha256').update(JSON.stringify([game,slot,voice,text])).digest('hex');
module.exports={speakText,canonical,clipKey};
