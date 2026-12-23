'use strict';
// Midnight at Park Manor 0.1: content and pure rules shared by the server, the TV and the phones.
// Everything here is generic: a real floor plan or room detail never belongs in this repository (see manor-house.js).
// The server draws up the picture hunt and sends the same list of things to every screen.
(function(root){
 const ITEMS=Object.freeze([
  {id:'boots',icon:'👢',name:'boots',one:'boots'},{id:'hat',icon:'🎩',name:'hat',one:'a hat'},{id:'scarf',icon:'🧣',name:'scarf',one:'a scarf'},
  {id:'gloves',icon:'🧤',name:'gloves',one:'gloves'},{id:'glasses',icon:'👓',name:'glasses',one:'glasses'},{id:'coat',icon:'🧥',name:'coat',one:'a coat'},{id:'tie',icon:'👔',name:'tie',one:'a tie'}]);
 const WORN=4;
 const TREATS=Object.freeze([
  {id:'cookie',icon:'🍪',name:'Cookie'},{id:'gummy',icon:'🐻',name:'Gummy bear'},{id:'chocolate',icon:'🍫',name:'Chocolate'},{id:'beer',icon:'🍺',name:'Beer'},{id:'biscuit',icon:'🍘',name:'Biscuit'},
  {id:'cupcake',icon:'🧁',name:'Cupcake'},{id:'doughnut',icon:'🍩',name:'Doughnut'},{id:'cheese',icon:'🧀',name:'Cheese'},{id:'strawberry',icon:'🍓',name:'Strawberry'},{id:'pie',icon:'🥧',name:'Pie'}]);
 const ROOMS=Object.freeze([
  {id:'conservatory',floor:0,name:'Conservatory',puzzle:'pipes',title:'Water the plants'},
  {id:'kitchen',floor:0,name:'Kitchen',puzzle:'order',title:'Set the table',pad:'🍽️'},
  {id:'office',floor:0,name:'Office',puzzle:'sums',title:'Open the safe',icons:['🔑','📎','💡']},
  {id:'utility',floor:0,name:'Utility',puzzle:'pairs',title:'Sort the socks'},
  {id:'lounge',floor:0,name:'Lounge',puzzle:'order',title:'Light the candles',pad:'🕯️'},
  {id:'garage',floor:0,name:'Garage',puzzle:'pipes',title:'Fix the hose'},
  {id:'bed1',floor:1,name:'Bedroom 1',puzzle:'pairs',title:'Find the matching socks'},
  {id:'bathroom',floor:1,name:'Bathroom',puzzle:'pipes',title:'Run the bath'},
  {id:'bed3',floor:1,name:'Bedroom 3',puzzle:'sums',title:'Open the toy box',icons:['🚗','🧸','⭐']},
  {id:'bed2',floor:1,name:'Bedroom 2',puzzle:'sums',title:'Open the jewellery box',icons:['💍','💎','👑']},
  {id:'nursery',floor:1,name:'Nursery',puzzle:'order',title:'Play the lullaby',pad:'🔔'},
  {id:'bed4',floor:1,name:'Bedroom 4',puzzle:'pairs',title:'Pair up the socks'}]);
 // "in the Kitchen", but "in Bedroom 1".
 const place=id=>{const name=ROOMS.find(r=>r.id===id).name;return name.startsWith('Bedroom')?name:'the '+name};
 const LEVELS=Object.freeze(['child','easy','normal','hard']);
 const HOWTO=Object.freeze({
  order:'Watch the lights, then tap them in the same order.',pipes:'Tap a pipe to turn it. Join the tap on the left to the drain on the right.',
  pairs:'Tap the two socks that are exactly the same.',sums:'Work out each number, then type the three-digit code.'});
 const guide=Object.freeze([
  {title:'Somebody took a treat',body:'One of you is secretly the thief. Hold the button on your phone to peek at your secret and at the four things you wore tonight. The rest of you must work out who did it, what they took and where they hid it.',visual:'🕵️ Who · 🍪 What · 🏠 Where'},
  {title:'Search a room',body:'Each hour, argue about where to look and vote for a room. Everybody then gets the same puzzle. If every single person solves it, you dust the room for evidence. If anybody gets it wrong, the room is locked for good, and I say who did it.',visual:'🗳️ → 🧩 → 🔎'},
  {title:'Read the evidence',body:'Most rooms show something the thief was wearing. Some have a trail of crumbs that crosses rooms off the map. One is the hiding place. Only the thief knows which is which, so watch who is pushing you away from a room.',visual:'👢 7 rooms · 👣 4 rooms · 🍪 1 room'},
  {title:'The chair',body:'After each search, vote somebody into the chair and choose a question. It covers two things they might have worn, and they pick which one to answer. The answer on the screen is always true. What they say out loud may not be.',visual:'🪑 “Boots, or a scarf?”'},
  {title:'The picture hunt and midnight',body:'Halfway through, you hunt for ten treats in one busy picture. The one that is not there was stolen. At midnight you get two guesses at who, what and where. Get all three right and the thief is caught.',visual:'🔍 → 🕛 → ⚖️'}]);

 // ---- numbers ----
 function mulberry(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296}}
 const int=(rng,n)=>Math.min(n-1,Math.floor(rng()*n));
 function shuffle(list,rng){const a=list.slice();for(let i=a.length-1;i>0;i--){const j=int(rng,i+1);[a[i],a[j]]=[a[j],a[i]]}return a}

 // ---- puzzles: make() on the server, solved() on both sides ----
 const turn=(mask,r)=>((mask<<r)|(mask>>(4-r)))&15; // N1 E2 S4 W8, clockwise quarter turns
 const STEP={1:[0,-1,4],2:[1,0,8],4:[0,1,1],8:[-1,0,2]};
 // Follow the water from the west side of the first tile. Returns the tiles it reaches and whether it leaves by the last one.
 function flow(p,rot){let x=0,y=0,from=8;const seen=[];
  for(let k=0;k<=p.n*p.n;k++){const i=y*p.n+x,mask=turn(p.tiles[i],rot[i]&3);if(!(mask&from)||seen.includes(i))return {reached:seen,done:false};
   seen.push(i);const out=mask&~from;if(i===p.n*p.n-1&&out===2)return {reached:seen,done:true};
   const [dx,dy,next]=STEP[out];x+=dx;y+=dy;if(x<0||y<0||x>=p.n||y>=p.n)return {reached:seen,done:false};from=next;}
  return {reached:seen,done:false}}
 function route(n,rng){ // self-avoiding walk from the first tile to the last
  const seen=new Set(),path=[];
  const walk=(x,y)=>{if(x<0||y<0||x>=n||y>=n||seen.has(y*n+x))return false;seen.add(y*n+x);path.push([x,y]);if(x===n-1&&y===n-1)return true;
   for(const [dx,dy] of shuffle([[1,0],[0,1],[-1,0],[0,-1]],rng))if(walk(x+dx,y+dy))return true;path.pop();return false};
  walk(0,0);return path}
 const makers={
  order(level,rng){const length={child:3,easy:4,normal:5,hard:6}[level],pads=6,seq=[];while(seq.length<length){const v=int(rng,pads);if(seq.at(-1)!==v)seq.push(v)}return {pads,seq}},
  pipes(level,rng){const n={child:3,easy:3,normal:4,hard:5}[level];let path=null;
   for(let i=0;i<8;i++){const p=route(n,rng);if(!path||Math.abs(p.length-n*2.4)<Math.abs(path.length-n*2.4))path=p}
   const dir=(a,b)=>b[0]>a[0]?2:b[0]<a[0]?8:b[1]>a[1]?4:1,tiles=Array.from({length:n*n},()=>rng()<.5?5:3),sol=Array(n*n).fill(0);
   path.forEach((c,k)=>{const i=c[1]*n+c[0],mask=(k?dir(c,path[k-1]):8)|(k<path.length-1?dir(c,path[k+1]):2);tiles[i]=[5,10].includes(mask)?5:3;sol[i]=[0,1,2,3].find(r=>turn(tiles[i],r)===mask)});
   const p={n,tiles,sol,path:path.map(([x,y])=>y*n+x)};
   do p.rot=tiles.map(()=>int(rng,4));while(flow(p,p.rot).done);
   return p},
  pairs(level,rng){const size={child:6,easy:8,normal:9,hard:12}[level],rounds={child:2,easy:2,normal:3,hard:4}[level];
   return {sets:Array.from({length:rounds},()=>{
    // Neighbouring designs share a colour or a pattern, so near misses are always in the drawer.
    const seen=new Set(),socks=[];while(socks.length<size-1){const v=[int(rng,4),int(rng,4),int(rng,3)],k=v.join();if(!seen.has(k)){seen.add(k);socks.push(v)}}
    const twin=int(rng,socks.length),all=shuffle([...socks.map((v,i)=>({v,t:i===twin})),{v:socks[twin].slice(),t:true}],rng);
    return {socks:all.map(x=>x.v),pair:all.flatMap((x,i)=>x.t?[i]:[])}})}},
  sums(level,rng){const top={child:4,easy:5,normal:9,hard:9}[level],vals=[0,0,0].map(()=>1+int(rng,top));
   const lines=level==='child'?null:level==='hard'?[[0,1],[1,2],[0,2]]:[[0,0],[0,1],[1,2]];
   return {vals,count:!lines,lines:(lines||[]).map(l=>({of:l,sum:vals[l[0]]+vals[l[1]]}))}}};
 function makePuzzle(type,level,rng){if(!makers[type]||!LEVELS.includes(level))throw Error('Unknown puzzle');return {type,level,...makers[type](level,rng)}}
 const list=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isInteger);
 function solved(p,a){
  if(p.type==='order')return list(a,p.seq.length)&&p.seq.every((v,i)=>v===a[i]);
  if(p.type==='pipes')return list(a,p.n*p.n)&&a.every(r=>r>=0&&r<4)&&flow(p,a).done;
  if(p.type==='pairs')return Array.isArray(a)&&a.length===p.sets.length&&p.sets.every((s,i)=>list(a[i],2)&&a[i].slice().sort((x,y)=>x-y).join()===s.pair.join());
  if(p.type==='sums')return list(a,3)&&p.vals.every((v,i)=>v===a[i]);
  return false}
 const solution=p=>p.type==='order'?p.seq:p.type==='pipes'?p.sol:p.type==='pairs'?p.sets.map(s=>s.pair):p.vals;

 // ---- the picture hunt ----
 const SCENE=Object.freeze({w:1400,h:800,top:178,left:168,right:1296,bottom:770});
 const JUNK=Object.freeze('🎈 🎁 🪑 🌻 🌷 🌱 🐶 🐈 🦆 🐓 🚲 🛴 🪁 ⚽ 🏀 🎾 🏏 🎸 🥁 🎺 📻 🧸 🪀 🧺 🧹 🔨 🧰 💡 👒 🧢 👑 🧦 👟 ☂️ 📚 📦 ⏰ 🔔 🎨 🧩 🎲 🚀 🦖 🐢 🐌 🦋 🐝 🐞 🍎 🍌 🍇 🥕 🌽 🍕 🌭 🍔 🍟 🥪 🥐 🍉 🍍 ☕ 🥛 🧃 🍽️ 🥄 🎂 🍭 🍬 🥚 🍄 🌵 🍁 🎯 🎳 🦔 🦉 🐧 🍅 🍒 🍰 🥠 🥮 🦊 🐹 🐵 🍞 🥞 🧇 🍋 🍊 🍑 🥝'.split(' '));
 const TAP=34;
 function scene(seed,missing){
  const rng=mulberry(seed),out=[];
  const clear=(x,y,z,k)=>out.every(o=>{const dx=o.x-x,dy=(o.y-y)*1.15,r=(o.z+z)*k;return dx*dx+dy*dy>=r*r});
  const put=(kind,z,n,extra,k=.47)=>{for(let i=0,t=0;i<n&&t<500;t++){const x=Math.round(SCENE.left+rng()*(SCENE.right-SCENE.left)),y=Math.round(SCENE.top+rng()*(SCENE.bottom-SCENE.top));if(!clear(x,y,z,k))continue;out.push({kind,x,y,z,...extra(i)});i++}};
  put('table',120,6,()=>({v:int(rng,3)}));
  // Treats go down first, so they always find a place; guests may stand slightly in front of them.
  shuffle(TREATS.filter(t=>t.id!==missing),rng).forEach(t=>{const before=out.length;for(let tries=0;out.length===before&&tries<6;tries++)put('treat',25+int(rng,4),1,()=>({id:t.id,e:t.icon}))});
  put('guest',62,36,()=>({c:int(rng,8),f:int(rng,4),h:int(rng,6)}),.4);
  const junk=shuffle(JUNK,rng);
  for(let round=0;round<3;round++)junk.forEach(e=>put('junk',round?24+int(rng,9):34+int(rng,10),1,()=>({e}),.45));
  return out.sort((a,b)=>a.y-b.y||a.x-b.x)}
 function hit(objects,x,y,found=[]){let best=null,d=TAP*TAP;for(const o of objects)if(o.kind==='treat'&&!found.includes(o.id)){const dx=o.x-x,dy=o.y-y,q=dx*dx+dy*dy;if(q<=d){best=o;d=q}}return best}

 const api={place,ITEMS,WORN,TREATS,ROOMS,LEVELS,HOWTO,guide,SCENE,JUNK,TAP,mulberry,int,shuffle,flow,turn,makePuzzle,solved,solution,scene,hit};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBManorShared=api;
})(typeof globalThis==='object'?globalThis:this);
