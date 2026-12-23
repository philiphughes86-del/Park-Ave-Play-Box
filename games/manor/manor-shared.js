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
  {id:'conservatory',floor:0,name:'Conservatory',puzzle:'slide',title:'Free the watering can',look:'pots',key:'watering can'},
  {id:'kitchen',floor:0,name:'Kitchen',puzzle:'order',title:'Set the table',pad:'🍽️'},
  {id:'office',floor:0,name:'Office',puzzle:'sums',title:'Open the safe',icons:['🔑','📎','💡']},
  {id:'utility',floor:0,name:'Utility',puzzle:'pairs',title:'Sort the socks'},
  {id:'lounge',floor:0,name:'Lounge',puzzle:'order',title:'Light the candles',pad:'🕯️'},
  {id:'garage',floor:0,name:'Garage',puzzle:'slide',title:'Free the car',look:'boxes',key:'car'},
  {id:'bed1',floor:1,name:'Bedroom 1',puzzle:'pairs',title:'Find the matching socks'},
  {id:'bathroom',floor:1,name:'Bathroom',puzzle:'slide',title:'Free the rubber duck',look:'towels',key:'duck'},
  {id:'bed3',floor:1,name:'Bedroom 3',puzzle:'sums',title:'Open the toy box',icons:['🚗','🧸','⭐']},
  {id:'bed2',floor:1,name:'Bedroom 2',puzzle:'sums',title:'Open the jewellery box',icons:['💍','💎','👑']},
  {id:'nursery',floor:1,name:'Nursery',puzzle:'order',title:'Play the lullaby',pad:'🔔'},
  {id:'bed4',floor:1,name:'Bedroom 4',puzzle:'pairs',title:'Pair up the socks'}]);
 // "in the Kitchen", but "in Bedroom 1".
 const place=id=>{const name=ROOMS.find(r=>r.id===id).name;return name.startsWith('Bedroom')?name:'the '+name};
 const LEVELS=Object.freeze(['child','easy','normal','hard']);
 const HOWTO=Object.freeze({
  order:'Watch the lights, then tap them in the same order.',slide:'Slide things out of the way and get the KEY out on the right.',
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
 // Free the car: pieces slide along their own line. Piece 0 lies flat in the exit row and leaves on the right.
 // A piece is {x,y,len,v}; a position is the list of how far along its line each piece stands.
 const slideStart=p=>p.pieces.map(q=>q.v?q.y:q.x);
 function slideGrid(p,pos){const g=Array(p.n*p.n).fill(-1);p.pieces.forEach((q,i)=>{for(let k=0;k<q.len;k++)g[q.v?(pos[i]+k)*p.n+q.x:q.y*p.n+pos[i]+k]=i});return g}
 // The lowest and highest place piece i can reach in one slide.
 function slideRange(p,pos,i,g=slideGrid(p,pos)){const q=p.pieces[i],at=k=>q.v?g[k*p.n+q.x]:g[q.y*p.n+k];let lo=pos[i],hi=pos[i];
  while(lo>0&&at(lo-1)<0)lo--;while(hi+q.len<p.n&&at(hi+q.len)<0)hi++;return [lo,hi]}
 const slideOut=(p,pos)=>pos[0]===p.n-p.pieces[0].len;
 // Every position that can be reached, with how many slides the shortest way out takes from each.
 // A position is packed into one number, three bits a piece, so a whole puzzle is searched in a few milliseconds.
 function slideMap(p,start,cap=2500){
  const code=start.reduce((c,v,i)=>c+v*8**i,0),ids=new Map([[code,0]]),all=[start],codes=[code],links=[];
  for(let k=0;k<all.length;k++){const pos=all[k],g=slideGrid(p,pos),to=links[k]=[];
   for(let i=0;i<pos.length;i++){const [lo,hi]=slideRange(p,pos,i,g);for(let v=lo;v<=hi;v++){if(v===pos[i])continue;const c=codes[k]+(v-pos[i])*8**i;let id=ids.get(c);if(id===undefined){if(all.length>=cap)return null;id=all.length;ids.set(c,id);const next=pos.slice();next[i]=v;all.push(next);codes.push(c)}to.push(id)}}}
  const far=Array(all.length).fill(-1),queue=[];all.forEach((pos,k)=>{if(slideOut(p,pos)){far[k]=0;queue.push(k)}});
  for(let k=0;k<queue.length;k++)for(const id of links[queue[k]])if(far[id]<0){far[id]=far[queue[k]]+1;queue.push(id)}
  return {all,links,far}}
 // The shortest way out from here, as [piece, how far] slides.
 function slideWay(p,start){const m=slideMap(p,start);if(!m||m.far[0]<0)return null;const out=[];let k=0;while(m.far[k]>0){const id=m.links[k].find(x=>m.far[x]===m.far[k]-1),i=m.all[k].findIndex((v,j)=>v!==m.all[id][j]);out.push([i,m.all[id][i]-m.all[k][i]]);k=id}return out}
 function slideDone(p,moves){if(!Array.isArray(moves)||!moves.length||moves.length>400)return false;const pos=slideStart(p);
  for(const m of moves){if(!Array.isArray(m)||m.length!==2||!m.every(Number.isInteger)||!p.pieces[m[0]]||!m[1])return false;const [lo,hi]=slideRange(p,pos,m[0]),to=pos[m[0]]+m[1];if(to<lo||to>hi)return false;pos[m[0]]=to}
  return slideOut(p,pos)}
 const makers={
  order(level,rng){const length={child:3,easy:4,normal:5,hard:6}[level],pads=6,seq=[];while(seq.length<length){const v=int(rng,pads);if(seq.at(-1)!==v)seq.push(v)}return {pads,seq}},
  slide(level,rng){const [n,count,low,high]={child:[5,5,2,2],easy:[5,6,3,4],normal:[6,9,5,6],hard:[6,10,7,9]}[level],exit=2;let best=null;
   for(let tries=0;tries<200;tries++){
    const p={n,pieces:[{x:0,y:exit,len:2,v:false}]},g=Array(n*n).fill(0);g[exit*n]=g[exit*n+1]=1;
    for(let t=0;t<200&&p.pieces.length<count;t++){const v=rng()<.55,len=rng()<.68?2:3,x=int(rng,v?n:n-len+1),y=int(rng,v?n-len+1:n);if(!v&&y===exit)continue;const cells=Array.from({length:len},(_,k)=>v?(y+k)*n+x:y*n+x+k);if(cells.some(c=>g[c]))continue;cells.forEach(c=>g[c]=1);p.pieces.push({x,y,len,v})}
    const m=slideMap(p,slideStart(p));if(!m)continue;const top=Math.min(high,Math.max(...m.far));if(top<1||best&&top<=best.top)continue;const from=m.far.flatMap((d,k)=>d===top?[k]:[]),pos=m.all[from[int(rng,from.length)]];
    best={top,p:{n,pieces:p.pieces.map((q,i)=>q.v?{...q,y:pos[i]}:{...q,x:pos[i]})}};if(top>=low)break}
   const p=best.p;p.sol=slideWay(p,slideStart(p));return p},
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
  if(p.type==='slide')return slideDone(p,a);
  if(p.type==='pairs')return Array.isArray(a)&&a.length===p.sets.length&&p.sets.every((s,i)=>list(a[i],2)&&a[i].slice().sort((x,y)=>x-y).join()===s.pair.join());
  if(p.type==='sums')return list(a,3)&&p.vals.every((v,i)=>v===a[i]);
  return false}
 const solution=p=>p.type==='order'?p.seq:p.type==='slide'?p.sol:p.type==='pairs'?p.sets.map(s=>s.pair):p.vals;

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

 const api={place,ITEMS,WORN,TREATS,ROOMS,LEVELS,HOWTO,guide,SCENE,JUNK,TAP,mulberry,int,shuffle,slideStart,slideRange,slideOut,slideWay,makePuzzle,solved,solution,scene,hit};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBManorShared=api;
})(typeof globalThis==='object'?globalThis:this);
