'use strict';
(function(root){const api=(function foundation(){
 const colours=[['purple','#a78aef'],['pink','#f18cbd'],['blue','#6199e5'],['green','#73c99a'],['orange','#eea45c'],['red','#e86a71'],['ginger','#bc7b49'],['yellow','#e9cf57'],['brown','#81553b'],['lime','#abd64f'],['teal','#42b9b1'],['navy','#48558a'],['white','#f6f2eb'],['black','#42404a'],['peach','#ffc2a7'],['grey','#a7abb4']];
 const groups={colour:colours,pattern:['plain','spots','stripes','cow-print','marble','leopard','zebra','camouflage'],material:['none','rainbow','lava','water','fire','galaxy','sparkle','ice','electricity','slime','disco','ghost','golden'],face:['happy','cheeky','sleepy','surprised','angry','cool'],hat:['none','cap','party-hat','crown','witch-hat','headphones','halo','horns','flower'],accessory:['none','glasses','bow-tie','scarf'],particles:['none','stars','hearts','bubbles','embers','snow'],movement:['bounce','wobble','float','roll'],victory:['cheer','dance','spin','confetti']};
 const free={colour:16,pattern:3,material:1,face:4,hat:3,accessory:2,particles:1,movement:1,victory:1};
 const catalogue=Object.freeze([...Object.entries(groups).flatMap(([slot,items])=>items.map((v,i)=>{
 const [value,colour]=Array.isArray(v)?v:[v,null],starter=i<free[slot];
 const rarity=starter?'Common':slot==='material'?(['lava','golden'].includes(value)?'Legendary':['rainbow','fire','galaxy','electricity','disco'].includes(value)?'Epic':'Rare'):i%3===0?'Rare':i%3===1?'Common':'Uncommon';
 return Object.freeze({id:slot+':'+value,slot,value,name:value.replace(/-/g,' '),colour,starter,rarity});
 })),Object.freeze({id:'hat:champion-halo',slot:'hat',value:'halo',name:'Champion halo',rarity:'Exclusive',starter:false})]);
 const byId=new Map(catalogue.map(x=>[x.id,x])),defaults=Object.freeze(Object.fromEntries(Object.keys(groups).map(slot=>[slot,catalogue.find(x=>x.slot===slot).id]))),starters=catalogue.filter(x=>x.starter).map(x=>x.id);
 const weights={gold:{Common:10,Uncommon:25,Rare:35,Epic:25,Legendary:5},silver:{Common:25,Uncommon:35,Rare:30,Epic:9,Legendary:1},bronze:{Common:45,Uncommon:35,Rare:15,Epic:5,Legendary:0}};
 Object.values(weights).forEach(Object.freeze);Object.freeze(weights);
 function normalise(raw={}){raw=raw||{};const owned=[...new Set([...starters,...(Array.isArray(raw.owned)?raw.owned.filter(id=>byId.has(id)):[])])],equipped={...defaults};for(const slot of Object.keys(defaults)){const id=raw.equipped?.[slot];if(owned.includes(id)&&byId.get(id)?.slot===slot)equipped[slot]=id;}return {version:1,owned,equipped};}
 function equip(raw,slot,id){const p=normalise(raw);if(!Object.hasOwn(defaults,slot)||!p.owned.includes(id)||byId.get(id)?.slot!==slot)throw Error('Cosmetic is locked or in the wrong slot');p.equipped[slot]=id;return p;}
 function grant(raw,id){if(!byId.has(id))throw Error('Unknown cosmetic');const p=normalise(raw);if(!p.owned.includes(id))p.owned.push(id);return p;}
 function offers(raw,tier='gold',rng=Math.random,count=3){if(!Object.hasOwn(weights,tier))throw Error('Unknown reward tier');const p=normalise(raw),pool=catalogue.filter(x=>!p.owned.includes(x.id)&&weights[tier][x.rarity]>0),out=[];while(pool.length&&out.length<count){const rarities=Object.keys(weights[tier]).filter(r=>pool.some(x=>x.rarity===r));let v=rng()*rarities.reduce((n,r)=>n+weights[tier][r],0);const r=rarities.find(r=>(v-=weights[tier][r])<0)||rarities.at(-1);const candidates=pool.filter(x=>x.rarity===r),item=candidates[Math.min(candidates.length-1,Math.floor(rng()*candidates.length))];out.push(item.id);pool.splice(pool.indexOf(item),1);}return out;}
 function claim(raw,offer,id){if(!Array.isArray(offer)||!offer.includes(id)||!byId.has(id)||byId.get(id).rarity==='Exclusive')throw Error('Not an offered prize');if(normalise(raw).owned.includes(id))throw Error('Already owned');return grant(raw,id);}
 function achievements(raw,verifiedStats){return Number(verifiedStats?.wins)>=25?grant(raw,'hat:champion-halo'):normalise(raw);}
 function appearance(raw){return Object.fromEntries(Object.entries(normalise(raw).equipped).map(([slot,id])=>[slot,slot==='colour'?byId.get(id).colour:byId.get(id).value]));}
 return Object.freeze({catalogue,defaults,weights,normalise,equip,grant,offers,claim,achievements,appearance});
})();if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBCosmetics=api;})(typeof globalThis==='object'?globalThis:this);
