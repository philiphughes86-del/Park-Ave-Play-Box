'use strict';
const gameNames={wizardingworld:'Wizarding World',fortunewheel:'Fortune Wheel',fortunes:'Survey Says!',avalie:"Avalie's Adventure",sheep:"Don't Be a Sheep!",dicebluff:'Dice Bluff',stupidity:'Cards of Stupidity'};
const developmentGame=id=>id==='fortunewheel';
const nameKey=n=>String(n||'').trim().toLowerCase();
const eligible=r=>!developmentGame(r.gameId)&&Object.hasOwn(gameNames,r.gameId)&&r.gloryEligible!==false&&(r.gameId==='stupidity'?r.recordMode==='family':r.contentMode==='full')&&![...(r.players||[]),...(r.winningPlayers||[])].some(p=>p.bot&&!(r.gameId==='stupidity'&&r.recordMode==='family'&&r.rando===true&&p.rando===true&&p.id==='cards-rando'))&&(!['fortunes','wizardingworld'].includes(r.gameId)||r.gloryEligible===true);
const won=(r,p)=>r.gameId==='fortunes'?r.winner!==-1&&r.winner===p.team:Array.isArray(r.winnerIds)&&r.winnerIds.includes(p.id);
const cash=p=>Number.isFinite(p.stats?.winningsPence)?Math.round(p.stats.winningsPence):0;
const money=n=>(n/100).toLocaleString('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:n%100===0?0:2});
const playerKey=p=>p.profileId||nameKey(p.name);
function aggregate(records,display){
 const by=new Map(),colours=new Map(),accessories=new Map(),lastPlayed=new Map();
 for(const [index,r] of records.entries())for(const p of r.players||[]){if(p.bot||!nameKey(p.name))continue;const key=playerKey(p),row=by.get(key)||{key,name:display(key)||p.name,avatar:p.avatar,played:0,wins:0,cash:0,prizes:0,correct:0,streak:0,longestStreak:0,colours:[]};row.name=display(key)||p.name;row.avatar=p.avatar;row.played++;row.wins+=Number(won(r,p));row.streak=won(r,p)?(lastPlayed.get(key)===index-1?row.streak:0)+1:0;row.longestStreak=Math.max(row.longestStreak,row.streak);lastPlayed.set(key,index);row.cash+=cash(p);row.prizes+=(p.stats?.prizes||[]).reduce((n,x)=>n+(Number(x.valuePence)||0),0);row.correct+=Number(p.stats?.correct)||0;if(r.gameId==='wizardingworld'){row.wizarding??={};for(const k of ['beans','teleports','moves','passives','beanCash','ingredients','spells','errands','turns','rolls','highRolls','lowRolls','trialAttempts','trialFails','shields','keys','rareBeans','housePoints'])row.wizarding[k]=(row.wizarding[k]||0)+(Number(p.stats?.[k])||0);row.wizarding.collection??={beans:{},cards:{}};for(const [id,count] of Object.entries(p.stats||{})){const m=/^(bean|card)_([a-z0-9_]+)$/.exec(id);if(!m||!Number.isSafeInteger(count)||count<1)continue;const pool=row.wizarding.collection[m[1]==='bean'?'beans':'cards'];pool[m[2]]=(pool[m[2]]||0)+count;}}by.set(key,row);
 for(const [slot,id] of [['hat',p.hatColour],['scarf',p.scarfColour]])if(typeof id==='string'&&/^colour:[a-z]+$/.test(id)){const key=slot+':'+id,x=accessories.get(key)||{slot,avatar:id,played:0,wins:0,cash:0};x.played++;x.wins+=Number(won(r,p));x.cash+=cash(p);accessories.set(key,x)}const base=p.baseColour||p.avatar;if(typeof base==='string'&&/^colour:[a-z]+$/.test(base)){const c=colours.get(base)||{avatar:base,played:0,wins:0,cash:0};let personal=row.colours.find(x=>x.avatar===base);if(!personal){personal={avatar:base,played:0,wins:0,cash:0};row.colours.push(personal);}for(const x of [c,personal]){x.played++;x.wins+=Number(won(r,p));x.cash+=cash(p);}colours.set(base,c);}
 }
 for(const p of by.values())if(lastPlayed.get(p.key)!==records.length-1)p.streak=0;
 return {played:records.length,players:[...by.values()].sort((a,b)=>b.cash-a.cash||b.wins-a.wins||a.name.localeCompare(b.name)),colours:[...colours.values()],accessories:[...accessories.values()]};
}
function leaders(rows,metric){if(!rows.length)return [];const max=Math.max(...rows.map(p=>p[metric]));return max>0?rows.filter(p=>p[metric]===max).sort((a,b)=>String(a.name||a.avatar).localeCompare(String(b.name||b.avatar))):[];}
function colourName(id){return id.slice(7).replace(/^./,c=>c.toUpperCase());}
function headlines(s,champions=[]){
 if(!s.played)return ['The first family record is waiting to be set.'];
 const out=[s.played+' family game'+(s.played===1?'':'s')+' played!'];
 for(const [metric,label,fmt] of [['cash','lifetime cash',money],['wins','wins',n=>String(n)],['played','games played',n=>String(n)],['longestStreak','longest win streak',n=>n+' consecutive wins']]){const l=leaders(s.players,metric);if(l.length)out.push(l.map(p=>p.name).join(' & ')+' · '+label+' leader: '+fmt(l[0][metric])+'.');}
 for(const [metric,label,fmt] of [['played','most-used Bloobie',n=>n+' appearances'],['wins','most victorious Bloobie',n=>n+' wins'],['cash','richest Bloobie',money]]){const l=leaders(s.colours,metric);if(l.length)out.push(l.map(p=>colourName(p.avatar)).join(' & ')+': '+label+' · '+fmt(l[0][metric])+'.');}
 for(const slot of ['hat','scarf']){const rows=(s.accessories||[]).filter(x=>x.slot===slot);for(const [metric,label] of [['played','most worn'],['wins','most wins']]){const l=leaders(rows,metric);if(l.length)out.push(l.map(p=>colourName(p.avatar)).join(' & ')+' '+slot+' · '+label+': '+l[0][metric]+'.')}}
 for(const c of champions)out.push(c.name+' '+(c.streak>1?'has won '+c.streak+' consecutive games!':'is a reigning champion!'));
 return [...new Set(out)];
}
function buildGlory(results,display=()=>undefined,canonical=id=>id){
 const records=results.filter(eligible).map(r=>({...r,players:(r.players||[]).map(p=>p.profileId?{...p,profileId:canonical(p.profileId)}:p)})),all=aggregate(records,display),games={};
 for(const id of Object.keys(gameNames)){const rows=records.filter(r=>r.gameId===id),s=aggregate(rows,display),last=rows.at(-1),champions=[];
 if(last)for(const p of last.players||[]){if(!won(last,p)||p.bot)continue;const key=playerKey(p);let streak=0;for(let i=rows.length-1;i>=0;i--){const match=rows[i],player=(match.players||[]).find(x=>playerKey(x)===key);if(!player||!won(match,player))break;streak++;}champions.push({key,name:display(key)||p.name,avatar:p.avatar,streak});}
 games[id]={...s,champions,news:headlines(s,champions).map(line=>gameNames[id]+' · '+line)};
 }
 return {all:{...all,news:headlines(all)},games};
}
module.exports={buildGlory,eligible,nameKey,developmentGame};
