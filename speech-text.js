'use strict';
const crypto=require('node:crypto');
const canonical=s=>s.replace(/[\u2018\u2019\u02bc]/g,"'").toLowerCase();
const escaped=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
// Only normalise deliberately exaggerated speech, never general repeated letters.
function normaliseSpeech(text){
 const words={thereeeee:'there',surveyyyyy:'survey',oooh:'ooh',oooooh:'oh',wheeee:'whee'};
 const preserveCase=(word,replacement)=>word===word.toUpperCase()?replacement.toUpperCase():/^[A-Z]/.test(word)?replacement[0].toUpperCase()+replacement.slice(1):replacement;
 return text.replace(/\b(?:thereeeee|surveyyyyy|oooh|oooooh|wheeee)\b/gi,m=>preserveCase(m,words[m.toLowerCase()]))
  .replace(/[!?]{2,}/g,m=>m.includes('?')?'?':'!')
  .replace(/(?:\u2026+|\.{3,})\s*([!?])/g,'$1')
  .replace(/(?:\u2026+|\.{3,})(?=\s*$)/g,'.')
  .replace(/\s*(?:\u2026+|\.{3,})\s*/g,', ');
}
function speakText(text,voice,rules=[],normalise=true){
 const map=new Map();
 const key=word=>canonical(normalise?normaliseSpeech(word):word);
 if(normalise)text=normaliseSpeech(text);
 for(const r of rules.filter(r=>!r.voice))map.set(key(r.word),r.spoken);
 for(const r of rules.filter(r=>r.voice===voice))map.set(key(r.word),r.spoken);
 if(!map.size)return text;
 const alternatives=[...map.keys()].sort((a,b)=>b.length-a.length).map(escaped).map(s=>s.replace(/'/g,"['\u2018\u2019\u02bc]"));
 const pattern=new RegExp("(?<![\\p{L}\\p{N}_])(?:"+alternatives.join('|')+")(?![\\p{L}\\p{N}_])",'giu');
 return text.replace(pattern,m=>map.get(canonical(m))??m);
}
const clipKey=(game,slot,voice,text)=>crypto.createHash('sha256').update(JSON.stringify([game,slot,voice,text])).digest('hex');
module.exports={speakText,normaliseSpeech,canonical,clipKey};
