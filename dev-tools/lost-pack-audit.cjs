'use strict';
// Lost in Translation private pack audit. Usage: node dev-tools/lost-pack-audit.cjs <pack.json> [--list]
// Prints counts only, so it is safe to run where players can see the output. --list prints the card ids flagged
// for each problem (still no clue or answer text). Checks:
//  copied   – a clue that keeps half or more of the answer's words, or 3+ answer words, unchanged (too easy)
//  fragment – tokens that can't be read aloud naturally: a lone letter other than A/I, or no vowel sound
//  awkward  – tokens that start with a consonant pair English words never begin with (e.g. "Kstoo", "Vgot")
//  length   – clue word count far from the answer's syllable count (usually unguessable)
//  dupes    – answers that repeat or nearly repeat another card or a demo card
const fs=require('node:fs'),path=require('node:path');
const {validate,demo,canonical}=require(path.join(__dirname,'..','games','lost-in-translation','lost-content'));
const file=process.argv[2];if(!file)throw Error('Usage: node dev-tools/lost-pack-audit.cjs <pack.json> [--list]');
const list=process.argv.includes('--list');
const packs=validate(JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')));
const words=t=>canonical(t).split(' ').filter(Boolean);
const syllables=w=>Math.max(1,(w.toLowerCase().replace(/e$/,'').match(/[aeiouy]+/g)||[]).length);
const badStart=/^(?![aeiouy])(?!(bl|br|ch|chr|cl|cr|dr|rh|kr|ps|dw|fl|fr|gh|gl|gn|gr|kn|ph|pl|pr|qu|sc|sch|scr|sh|shr|sk|sl|sm|sn|sp|spl|spr|squ|st|str|sw|th|thr|tr|tw|wh|wr|kh|ts|zh)[aeiouy])[b-df-hj-np-tv-xz]{2,}/i;
function audit(card,others){
 const out=[],a=words(card.answer),c=card.clue.split(/\s+/),cw=words(card.clue);
 const kept=cw.filter(w=>a.includes(w)&&w.length>1).length;
 if(kept>=Math.max(3,Math.ceil(a.length/2)))out.push('copied');
 if(c.some(t=>/^[b-hj-z]$/i.test(t)||!/[aeiouy]/i.test(t)))out.push('fragment');
 if(c.some(t=>badStart.test(t)))out.push('awkward');
 const syl=a.reduce((n,w)=>n+syllables(w),0);if(c.length>syl+3||c.length*2<syl)out.push('length');
 const key=a.join(''),near=others.find(o=>o!==card&&(words(o.answer).join('')===key||key.length>8&&(key.includes(words(o.answer).join(''))&&words(o.answer).join('').length>8)));
 if(near)out.push('dupes');
 return out;
}
let total=0;const counts={},ids={};
for(const p of packs){
 const others=[...p.cards,...demo];
 for(const card of p.cards){total++;for(const k of audit(card,others)){counts[k]=(counts[k]||0)+1;(ids[k]=ids[k]||[]).push(card.id);}}
 const diff=[1,2,3].map(d=>p.cards.filter(c=>c.difficulty===d).length),cats=new Set(p.cards.map(c=>c.category));
 console.log(p.id+': '+p.cards.length+' cards · easy/medium/hard '+diff.join('/')+' · '+cats.size+' categories');
}
console.log(total+' cards checked');
for(const k of ['copied','fragment','awkward','length','dupes'])console.log((k+':').padEnd(10)+(counts[k]||0)+(list&&ids[k]?'  '+ids[k].join(' '):''));
