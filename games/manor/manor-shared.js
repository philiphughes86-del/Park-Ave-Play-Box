'use strict';
// Midnight at Park Manor: content and pure rules shared by the server, the TV and the phones.
// Everything here is generic: a real floor plan or room detail never belongs in this repository (see manor-house.js).
// The server draws up the picture hunt and sends the same list of things to every screen.
(function(root){
 const ITEMS=Object.freeze([
  {id:'boots',icon:'👢',name:'boots',one:'boots'},{id:'hat',icon:'🎩',name:'hat',one:'a hat'},{id:'scarf',icon:'🧣',name:'scarf',one:'a scarf'},
  {id:'gloves',icon:'🧤',name:'gloves',one:'gloves'},{id:'glasses',icon:'👓',name:'glasses',one:'glasses'},{id:'coat',icon:'🧥',name:'coat',one:'a coat'},{id:'tie',icon:'👔',name:'tie',one:'a tie'}]);
 const WORN=4;
 // Five sweet and five savoury, so "sweet or savoury?" rules out about half of the guests.
 const TREATS=Object.freeze([
  {id:'cookie',icon:'🍪',name:'Cookie',one:'a cookie',type:'sweet'},{id:'gummy',icon:'🐻',name:'Gummy bear',one:'a gummy bear',type:'sweet'},{id:'chocolate',icon:'🍫',name:'Chocolate',one:'chocolate',type:'sweet'},{id:'cupcake',icon:'🧁',name:'Cupcake',one:'a cupcake',type:'sweet'},{id:'doughnut',icon:'🍩',name:'Doughnut',one:'a doughnut',type:'sweet'},
  {id:'cheese',icon:'🧀',name:'Cheese',one:'cheese',type:'savoury'},{id:'pie',icon:'🥧',name:'Pork pie',one:'a pork pie',type:'savoury'},{id:'cracker',icon:'🍘',name:'Cracker',one:'a cracker',type:'savoury'},{id:'pretzel',icon:'🥨',name:'Pretzel',one:'a pretzel',type:'savoury'},{id:'popcorn',icon:'🍿',name:'Popcorn',one:'popcorn',type:'savoury'}]);
 const TYPES=Object.freeze({sweet:{icon:'🍬',name:'Sweet'},savoury:{icon:'🧂',name:'Savoury'}});
 // The three things a room can tell you about, and the three lines of questioning. Each line has three stages.
 const LINES=Object.freeze([
  {id:'treat',icon:'🍪',name:'The treat',short:'Treat',learn:'What was stolen'},{id:'room',icon:'🏠',name:'The room',short:'Room',learn:'Where it was hidden'},{id:'clothes',icon:'🧥',name:'The clothing',short:'Clothing',learn:'What the thief wore'}]);
 const STAGES=Object.freeze(['','Easy question','Awkward question','Straight answer']);
 // Stage two answers, most suspicious first. The thief never gives the last one about the real treat or room.
 const ATE=Object.freeze(['Very recently','A day or so ago','Last week','Not for me']),BEEN=Object.freeze(['Just now','Earlier this evening','This morning','Not today']);
 const ROOMS=Object.freeze([
  {id:'conservatory',floor:0,name:'Conservatory',puzzle:'slide',title:'Free the watering can',look:'pots',key:'watering can'},
  {id:'kitchen',floor:0,name:'Kitchen',puzzle:'dot',title:'Move the burnt biscuit',dot:'burnt biscuit',tile:'#e3a857'},
  {id:'office',floor:0,name:'Office',puzzle:'sums',title:'Open the safe',icons:['🔑','📎','💡']},
  {id:'utility',floor:0,name:'Utility',puzzle:'pairs',title:'Sort the socks'},
  {id:'lounge',floor:0,name:'Lounge',puzzle:'order',title:'Light the candles',pad:'🕯️'},
  {id:'garage',floor:0,name:'Garage',puzzle:'slide',title:'Free the car',look:'boxes',key:'car'},
  {id:'bed1',floor:1,name:'Bedroom 1',puzzle:'pairs',title:'Find the matching socks'},
  {id:'bathroom',floor:1,name:'Bathroom',puzzle:'slide',title:'Free the rubber duck',look:'towels',key:'duck'},
  {id:'bed3',floor:1,name:'Bedroom 3',puzzle:'dot',title:'Move the black marble',dot:'black marble',tile:'#4fae7b'},
  {id:'bed2',floor:1,name:'Bedroom 2',puzzle:'sums',title:'Open the jewellery box',icons:['💍','💎','👑']},
  {id:'nursery',floor:1,name:'Nursery',puzzle:'order',title:'Play the lullaby',pad:'🔔'},
  {id:'bed4',floor:1,name:'Bedroom 4',puzzle:'dot',title:'Move the black button',dot:'black button',tile:'#d8405f'}]);
 // "in the Kitchen", but "in Bedroom 1".
 const place=id=>{const name=ROOMS.find(r=>r.id===id).name;return name.startsWith('Bedroom')?name:'the '+name};
 const LEVELS=Object.freeze(['child','easy','normal','hard']);
 const HOWTO=Object.freeze({
  order:'Watch the lights, then tap them in the same order.',slide:'Slide things out of the way and get the KEY out on the right.',
  dot:'Tap a piece next to the gap to slide it. Get the KEY to the spot shown.',
  pairs:'Tap the two socks that are exactly the same.',sums:'Work out each number, then type the three-digit code.'});
 const guide=Object.freeze([
  {title:'Somebody took a treat',body:'One of you is secretly the thief. Hold the button on your phone to see your secret, the four things you wore, your favourite treat and the room you were in. The thief took their own favourite treat, and hid it in the room they were in.',visual:'🕵️ Who · 🍪 What · 🏠 Where'},
  {title:'Search a room',body:'Each hour, first vote for what you want to know about: the treat, the room or the clothing. Then choose one of the rooms that can tell you. Everybody solves the same puzzle. If anybody gets it wrong, that room is locked for good. Beware: every second search, the thief can play a trick on every phone.',visual:'🗳️ → 🧩 → 🔎'},
  {title:'Read the evidence',body:'Treat rooms narrow down what was stolen. Room clues narrow down where it is hidden. Clothing rooms show something the thief wore. One of the twelve rooms is the hiding place itself, and only the thief knows which.',visual:'🍪 4 rooms · 🏠 4 rooms · 🧥 4 rooms'},
  {title:'The chair',body:'After each search, vote somebody into the chair and choose what to ask about. A first question is easy. Ask the same person about the same thing again and it gets awkward. The third time, you name a treat, a room or some clothing, and they must give a straight yes or no. Nobody can refuse, and a yes or no is always true.',visual:'🙂 → 😅 → 😱'},
  {title:'The picture hunt and midnight',body:'Halfway through, you have thirty seconds to find treats in one busy picture. Any treat you find was not stolen. At midnight you get two guesses at who, what and where. Get all three right and the thief is caught.',visual:'🔍 → 🕛 → ⚖️'}]);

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
 // Move the black dot (Phil, 23 December 2026): one gap, one black dot, and every other piece is the same.
 // Only the dot and the gap matter, so a position is [dot, gap] and a whole board can be searched at once.
 const dotNext=(n,gap)=>[gap%n?gap-1:-1,gap%n<n-1?gap+1:-1,gap-n,gap+n].filter(c=>c>=0&&c<n*n);
 const dotSlide=([dot,gap],cell)=>[cell===dot?gap:dot,cell];
 // How many slides every position is from the goal.
 function dotMap(n,goal){const far=new Map(),queue=[],id=([d,g])=>d*100+g;for(let g=0;g<n*n;g++)if(g!==goal){far.set(id([goal,g]),0);queue.push([goal,g])}
  for(let k=0;k<queue.length;k++)for(const c of dotNext(n,queue[k][1])){const to=dotSlide(queue[k],c);if(!far.has(id(to))){far.set(id(to),far.get(id(queue[k]))+1);queue.push(to)}}
  return {far:pos=>far.get(id(pos)),all:queue}}
 // The shortest way from here, as the cells to tap.
 function dotWay(p,from){const m=dotMap(p.n,p.goal),out=[];let pos=from;while(m.far(pos)>0){const c=dotNext(p.n,pos[1]).find(c=>m.far(dotSlide(pos,c))===m.far(pos)-1);out.push(c);pos=dotSlide(pos,c)}return out}
 function dotDone(p,taps){if(!Array.isArray(taps)||!taps.length||taps.length>1500)return false;let pos=[p.dot,p.gap];for(const c of taps){if(!dotNext(p.n,pos[1]).includes(c))return false;pos=dotSlide(pos,c)}return pos[0]===p.goal}
 // The thief can move the goal: somewhere new, about as far from the start as before.
 function dotMoveGoal(p,rng){const now=p.sol.length,options=Array.from({length:p.n*p.n},(_,i)=>i).filter(g=>g!==p.goal&&g!==p.dot).map(goal=>{const q={...p,goal};return {...q,sol:dotWay(q,[p.dot,p.gap])}}),near=options.filter(q=>Math.abs(q.sol.length-now)<=4);return (near.length?near:options)[int(rng,(near.length||options.length))]}
 const makers={
  dot(level,rng){const [n,low,high]={child:[3,3,5],easy:[4,8,12],normal:[4,13,21],hard:[5,20,29]}[level];
   for(;;){const goal=int(rng,n*n),m=dotMap(n,goal),from=m.all.filter(x=>m.far(x)>=low&&m.far(x)<=high);if(!from.length)continue;const [dot,gap]=from[int(rng,from.length)],p={n,dot,gap,goal};return {...p,sol:dotWay(p,[dot,gap])}}},
  order(level,rng){const length={child:3,easy:5,normal:6,hard:8}[level],pads=6,seq=[];while(seq.length<length){const v=int(rng,pads);if(seq.at(-1)!==v)seq.push(v)}return {pads,seq}},
  slide(level,rng){const [n,count,low,high]={child:[5,5,2,2],easy:[6,9,5,6],normal:[6,10,7,9],hard:[6,11,10,13]}[level],exit=2;let best=null;
   for(let tries=0;tries<200;tries++){
    const p={n,pieces:[{x:0,y:exit,len:2,v:false}]},g=Array(n*n).fill(0);g[exit*n]=g[exit*n+1]=1;
    for(let t=0;t<200&&p.pieces.length<count;t++){const v=rng()<.55,len=rng()<.68?2:3,x=int(rng,v?n:n-len+1),y=int(rng,v?n-len+1:n);if(!v&&y===exit)continue;const cells=Array.from({length:len},(_,k)=>v?(y+k)*n+x:y*n+x+k);if(cells.some(c=>g[c]))continue;cells.forEach(c=>g[c]=1);p.pieces.push({x,y,len,v})}
    const m=slideMap(p,slideStart(p));if(!m)continue;const top=Math.min(high,Math.max(...m.far));if(top<1||best&&top<=best.top)continue;const from=m.far.flatMap((d,k)=>d===top?[k]:[]),pos=m.all[from[int(rng,from.length)]];
    best={top,p:{n,pieces:p.pieces.map((q,i)=>q.v?{...q,y:pos[i]}:{...q,x:pos[i]})}};if(top>=low)break}
   const p=best.p;p.sol=slideWay(p,slideStart(p));return p},
  pairs(level,rng){const size={child:6,easy:12,normal:16,hard:20}[level],rounds={child:2,easy:2,normal:3,hard:3}[level];
   return {sets:Array.from({length:rounds},()=>{
    // Neighbouring designs share a colour or a pattern, so near misses are always in the drawer.
    const seen=new Set(),socks=[];while(socks.length<size-1){const v=[int(rng,4),int(rng,4),int(rng,3)],k=v.join();if(!seen.has(k)){seen.add(k);socks.push(v)}}
    const twin=int(rng,socks.length),all=shuffle([...socks.map((v,i)=>({v,t:i===twin})),{v:socks[twin].slice(),t:true}],rng);
    return {socks:all.map(x=>x.v),pair:all.flatMap((x,i)=>x.t?[i]:[])}})}},
  sums(level,rng){const top={child:4,easy:9,normal:9,hard:9}[level],vals=[0,0,0].map(()=>1+int(rng,top));
   // Easy starts from a double. Normal gives three pairs and no way straight in. Hard counts some things twice.
   const lines={child:null,easy:[[0,0],[0,1],[1,2]],normal:[[0,1],[1,2],[0,2]],hard:[[0,1],[1,1,2],[0,0,2]]}[level];
   return {vals,count:!lines,lines:(lines||[]).map(l=>({of:l,sum:l.reduce((t,i)=>t+vals[i],0)}))}}};
 function makePuzzle(type,level,rng){if(!makers[type]||!LEVELS.includes(level))throw Error('Unknown puzzle');return {type,level,...makers[type](level,rng)}}
 const list=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isInteger);
 function solved(p,a){
  if(p.type==='order')return list(a,p.seq.length)&&p.seq.every((v,i)=>v===a[i]);
  if(p.type==='slide')return slideDone(p,a);
  if(p.type==='dot')return dotDone(p,a);
  if(p.type==='pairs')return Array.isArray(a)&&a.length===p.sets.length&&p.sets.every((s,i)=>list(a[i],2)&&a[i].slice().sort((x,y)=>x-y).join()===s.pair.join());
  if(p.type==='sums')return list(a,3)&&p.vals.every((v,i)=>v===a[i]);
  return false}
 const solution=p=>p.type==='order'?p.seq:['slide','dot'].includes(p.type)?p.sol:p.type==='pairs'?p.sets.map(s=>s.pair):p.vals;

 // ---- the thief's tricks ----
 // A trick lands on every phone at once, the thief's own included, so nobody can tell whose phone it came from.
 const TRICKS=Object.freeze({
  splat:{icon:'🍓',name:'Jam everywhere',log:'Threw jam all over your screens'},flip:{icon:'🙃',name:'Upside down',log:'Turned your screens upside down'},shake:{icon:'📳',name:'Shake',log:'Shook your screens'},
  fast:{icon:'⏩',name:'Lights too fast',log:'Sped up the lights'},slow:{icon:'🐌',name:'Lights too slow',log:'Slowed the lights right down'},reset:{icon:'↩️',name:'Put it all back',log:'Put everything back where it started'},
  goal:{icon:'🎯',name:'Move the goal',log:'Moved the goal when you were nearly there'},muddle:{icon:'🌀',name:'Muddle the socks',log:'Muddled up the socks'},keys:{icon:'🔀',name:'Swap the keys',log:'Swapped the numbers around'},dark:{icon:'🔦',name:'Lights out',log:'Turned out the lights at the garden party'}});
 const tricksFor=type=>type==='hunt'?['splat','shake','dark']:['splat','flip','shake',...{order:['fast','slow'],slide:['reset'],dot:['reset','goal'],pairs:['muddle'],sums:['keys']}[type]];

 // ---- the picture hunt ----
 const SCENE=Object.freeze({w:1400,h:800,top:178,left:168,right:1296,bottom:770});
 const JUNK=Object.freeze('🎈 🎁 🪑 🌻 🌷 🌱 🐶 🐈 🦆 🐓 🚲 🛴 🪁 ⚽ 🏀 🎾 🏏 🎸 🥁 🎺 📻 🧸 🪀 🧺 🧹 🔨 🧰 💡 👒 🧢 👑 🧦 👟 ☂️ 📚 📦 ⏰ 🔔 🎨 🧩 🎲 🚀 🦖 🐢 🐌 🦋 🐝 🐞 🍎 🍌 🍇 🥕 🌽 🍕 🌭 🍔 🍟 🥪 🥐 🍉 🍍 🍓 🍺 ☕ 🥛 🧃 🍽️ 🥄 🎂 🍭 🍬 🥚 🍄 🌵 🍁 🎯 🎳 🦔 🦉 🐧 🍅 🍒 🍰 🥠 🥮 🦊 🐹 🐵 🍞 🥞 🧇 🍋 🍊 🍑 🥝'.split(' '));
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

 // ---- the chair ----
 const treat=id=>TREATS.find(t=>t.id===id);
 // The question as it is put to the person in the chair. target is a treat, a room or one or two items.
 function ask(line,stage,target){
  if(line==='treat')return stage===1?'Do you like sweet treats, or savoury ones?':stage===2?'When did you last eat '+(target?treat(target).one:'…')+'?':'Is '+(target?treat(target).one:'…')+' your favourite treat?';
  if(line==='room')return stage===1?'Were you upstairs, or downstairs?':stage===2?'When were you last in '+(target?place(target):'…')+'?':'Were you in '+(target?place(target):'…')+' when it happened?';
  return 'Were you wearing '+(target?.length?target.map(i=>ITEMS[i].one).join(', or '):'…')+'?'}
 // The reply to put on the TV: an icon and the words. Every reply is worked out by the server.
 function say(r){
  if(r.line==='treat')return r.stage===1?{icon:TYPES[r.answer].icon,text:TYPES[r.answer].name+', please'}:r.stage===2?{icon:treat(r.target).icon,text:ATE[r.answer]}:{icon:treat(r.target).icon,text:r.answer?'Yes, that is my favourite':'No, not my favourite'};
  if(r.line==='room')return r.stage===1?{icon:r.answer?'⬆️':'⬇️',text:r.answer?'I was upstairs':'I was downstairs'}:r.stage===2?{icon:'🏠',text:BEEN[r.answer]}:{icon:'🏠',text:r.answer?'Yes, I was in there':'No, I was somewhere else'};
  const yes=r.target.filter(i=>r.answer.includes(i)),no=r.target.filter(i=>!r.answer.includes(i)),names=(l,w)=>l.map(i=>ITEMS[i].one).join(w);
  return {icon:r.target.map(i=>ITEMS[i].icon).join(' '),text:yes.length&&no.length?'I wore '+names(yes,' and ')+', but not '+names(no,' or '):yes.length?'Yes, '+(yes.length>2?'all of them':yes.length>1?'both':'I wore '+names(yes,'')):'No, '+(no.length>2?'none of them':no.length>1?'neither':'not '+names(no,''))}}

 const api={dotNext,dotSlide,dotWay,dotMoveGoal,TRICKS,tricksFor,TYPES,LINES,STAGES,ATE,BEEN,ask,say,place,ITEMS,WORN,TREATS,ROOMS,LEVELS,HOWTO,guide,SCENE,JUNK,TAP,mulberry,int,shuffle,slideStart,slideRange,slideOut,slideWay,makePuzzle,solved,solution,scene,hit};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBManorShared=api;
})(typeof globalThis==='object'?globalThis:this);
