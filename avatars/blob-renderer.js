'use strict';
(function(root){const api=(function renderer(api){
 let serial=0;
 const body='M38 12 Q58 2 66 29 Q67 44 91 64 Q96 79 68 82 Q40 90 12 78 Q1 71 20 59 Q30 48 30 30 Q30 17 38 12Z';
 const palettes={rainbow:['#fa586e','#ffb84a','#f8e55b','#72d782','#54ccea','#8b75ec'],lava:['#442326','#d73c24','#ffb647'],water:['#b2f4ff','#44b8ef','#2464ba'],fire:['#ffde70','#ef6b24','#a52c24'],galaxy:['#29203d','#6652a7','#1c214d'],sparkle:['#f9c3ec','#d789ce','#9b65d9'],ice:['#effbff','#96dfff','#5897ce'],electricity:['#faff8d','#69c4ff','#6552bb'],slime:['#e1ffab','#8bd74c','#389b55'],disco:['#ff73b8','#60d4dc','#b980ff'],ghost:['#e9e5ff','#b5b3df'],golden:['#fff0a6','#e5b54d','#a56b25']};
 const points=[[24,45],[55,16],[77,67],[34,72],[65,54],[17,72]];
 const dots=(positions,c,r=4)=>positions.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
 const stars=(positions,c)=>positions.map(([x,y])=>`<path d="M${x-4} ${y}h8 M${x} ${y-4}v8" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`).join('');
 const patterns={spots:dots(points,'#fff',6),stripes:'<path d="M0 30L100 10M0 52L100 32M0 74L100 54M0 96L100 76" stroke="#fff" stroke-width="9" opacity=".3"/>','cow-print':dots([[29,21],[81,67],[22,72]],'#3a3441',13),marble:'<path d="M0 34Q40 55 100 20M0 75Q38 25 100 68" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/>',leopard:points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#b67743" stroke="#533423" stroke-width="2"/>`).join(''),zebra:'<path d="M0 26L45 42 0 51M100 44L60 56 100 71M0 76L45 83" stroke="#28232e" stroke-width="7" fill="none"/>',camouflage:dots(points,'#4c6046',9)};
 const hats={crown:'<path d="M29 4L38 12 48 0 59 12 69 4 64 23H34Z" fill="#f7cb51" stroke="#a97528"/>',cap:'<path d="M29 23Q27 1 49 2Q68 3 68 23H80V27H47Z" fill="#e56070"/>','party-hat':'<path d="M30 24L48 0 68 24Z" fill="#ef8cc8" stroke="#c26e91"/><path d="M40 12l15 5" stroke="#ffe0a2" stroke-width="3"/>',halo:'<ellipse cx="48" cy="5" rx="21" ry="5" stroke="#f4c949" stroke-width="3" fill="none"/>','witch-hat':'<path d="M18 25H79L59 15 43 0 35 18Z" fill="#4b345d"/><path d="M34 18h25" stroke="#e7b34f" stroke-width="4"/>',headphones:'<path d="M29 35V20Q29 2 49 2Q69 2 69 20V35" stroke="#34323e" stroke-width="4" fill="none"/><rect x="24" y="29" width="10" height="17" rx="4" fill="#63d4d2"/><rect x="64" y="29" width="10" height="17" rx="4" fill="#63d4d2"/>',horns:'<path d="M32 23Q19 18 22 4L42 18M58 19L76 4Q78 18 66 25" fill="#e76e80" stroke="#a54c58"/>',flower:dots([[66,8],[72,15],[65,22],[58,15]],'#f38cbe',5)+dots([[65,15]],'#ffe47e',4)};
 function render(profile={},opts={}){
 const a=api.appearance(profile),id='papbBlob'+(++serial),m=opts.rainbow===true?'rainbow':a.material,colors=palettes[m],size=Math.max(20,Math.min(512,Number(opts.size)||96)),motion=opts.reducedMotion!==true;
 const state=['shock','laugh','jump','wave','dance','cheer','bow','spin','celebrate'].includes(opts.state)?opts.state:'idle';
 const cls='papb-blob'+(motion?' papb-'+(state==='idle'?a.movement:state==='celebrate'?a.victory:state):'');
 let defs=`<clipPath id="${id}c"><path d="${body}"/></clipPath>`;
 if(colors)defs+=`<linearGradient id="${id}g" x1="0%" y1="0%" x2="100%" y2="100%">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)*100}%" stop-color="${c}"/>`).join('')}</linearGradient>`;
 let detail=patterns[a.pattern]||'';
 if(['lava','electricity'].includes(m))detail+='<path d="M20 9L42 35 29 50 54 66 46 91M85 25L64 43 76 53 61 85" stroke="#ffdf72" stroke-width="3" fill="none"/>';
 if(['water','slime'].includes(m))detail+=`<g${motion?' class="papb-water"':''}><path d="M0 61Q15 45 33 61T66 61T100 61V100H0Z" fill="#147bc3" opacity=".4"/>${dots(points,'#d7ffff',3)}</g>`;
 if(['sparkle','galaxy','ice','golden','disco'].includes(m))detail+=`<g${motion?' class="papb-twinkle"':''}>${stars(points,'#fff3cc')}</g>`;
 if(m==='fire')detail+='<path d="M9 70Q23 29 35 65Q44 32 54 64Q70 39 91 72V90H0Z" fill="#ffb632" opacity=".8"/>';
 let face='<ellipse cx="41" cy="36" rx="4" ry="5.5" fill="#292337"/><ellipse cx="55" cy="36" rx="4" ry="5.5" fill="#292337"/>'+dots([[40,34],[54,34]],'white',1.3)+'<path d="M44 47Q49 53 54 46" stroke="#292337" stroke-width="2" fill="none" stroke-linecap="round"/>';
 if(a.face==='sleepy')face='<path d="M36 35q5 5 10 0M50 35q5 5 10 0" stroke="#292337" stroke-width="2" fill="none"/><ellipse cx="48" cy="48" rx="3" ry="4" fill="#292337"/>';
 if(a.face==='surprised'||state==='shock')face=dots([[41,36],[55,36]],'#292337',4)+'<ellipse cx="48" cy="48" rx="4" ry="5" fill="#292337"/>';
 if(a.face==='cheeky'||state==='laugh')face+='<ellipse cx="50" cy="51" rx="3" ry="4" fill="#ef83a3"/>';
 if(a.face==='angry')face+='<path d="M35 28l10 5M60 28l-10 5" stroke="#292337" stroke-width="2"/>';
 if(a.face==='cool'||a.accessory==='glasses')face+='<rect x="34" y="30" width="13" height="10" rx="3" fill="#292337"/><rect x="49" y="30" width="13" height="10" rx="3" fill="#292337"/><path d="M47 34h2" stroke="#292337" stroke-width="2"/>';
 const accessory=a.accessory==='bow-tie'?'<path d="M33 59L48 64 62 59V70L48 66 33 70Z" fill="#e65d88"/>':a.accessory==='scarf'?'<path d="M27 54Q47 64 69 54L72 63Q47 71 26 62Z" fill="#e65d88"/><path d="M64 61L76 78 66 83 56 65Z" fill="#e65d88"/>':'';
 const particles=a.particles==='none'?'':a.particles==='bubbles'?dots([[10,20],[88,14],[91,43]],'#8fe7f4',4):a.particles==='hearts'?dots([[10,20],[88,14],[91,43]],'#ff91b8',4):stars([[10,20],[88,14],[91,43]],a.particles==='embers'?'#ffb04a':'#ffe6a0');
 return `<svg xmlns="http://www.w3.org/2000/svg" class="${cls}" viewBox="0 -8 100 102" width="${size}" height="${size}" aria-hidden="true"><defs>${defs}</defs><ellipse cx="50" cy="85" rx="38" ry="6" fill="#292337" opacity=".18"/><g class="papb-body"><path d="${body}" fill="${colors?'url(#'+id+'g)':a.colour}" stroke="#292337" stroke-width="2"/><g clip-path="url(#${id}c)">${detail}</g>${face}<path d="M36 19Q42 13 48 16" stroke="white" stroke-width="3" opacity=".4" fill="none" stroke-linecap="round"/>${accessory}${hats[a.hat]||''}</g>${particles}</svg>`;
 }
 return {render};
})(typeof module==='object'&&module.exports?require('./cosmetics'):root.PAPBCosmetics);if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBBlob=api;})(typeof globalThis==='object'?globalThis:this);
