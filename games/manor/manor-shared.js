'use strict';
// Midnight at Park Manor: content and pure rules shared by the server, the TV and the phones.
// Rooms are generic here. The drawing of the house is in house.json; photos and personal room details stay out of this repository.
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
 // Any puzzle can turn up in any room, except pouring, which only suits three. Each room dresses it in its own things.
 // order: title, light · sums: title, icons · dot: the black piece, colour of the rest · pairs: title · cut: what to cut · clock: title · join: title · pour: title, what the bottles look like
 // mix: title, what it is mixed in · arrows: title · words: title · shelf: title, ten things to sort
 const DRESS={
  conservatory:{order:['Water the plants','🪴'],slide:'pots',sums:['Open the seed box','🌻🌱🍅'],dot:['black seed','#7dbb5a'],pairs:'Pair the gardening socks',cut:'marrow',clock:'Set the sprinkler timers',join:'Lay the garden hoses',mix:['Paint the plant pots','tin'],arrows:'Clear the sunflower',words:'Find the garden words',shelf:['Tidy the potting shelves','🌵 🌻 🌹 🍅 🥕 🐸 🐝 🦋 🐌 🍓']},
  kitchen:{order:['Set the table','🍽️'],slide:'pots',sums:['Open the biscuit tin','🥄🥕🥚'],dot:['burnt biscuit','#e3a857'],pairs:'Pair the oven socks',cut:'loaf',clock:'Boil three perfect eggs',join:'Wire up the kitchen',pour:['Sort the sauces','sauce'],mix:['Season the soup','soup'],arrows:'Clear the teapot',words:'Find the kitchen words',shelf:['Tidy the kitchen cupboards','🍎 🍌 🥕 🥚 🍞 🥛 🍯 🍇 🍋 🥫']},
  office:{order:['Start the computers','🖥️'],slide:'boxes',sums:['Open the safe','🔑📎💡'],dot:['ink blot','#5b8fd8'],pairs:'Pair the lost property socks',cut:'sandwich',clock:'Stop the office clocks',join:'Wire up the computers',mix:['Refill the ink','tin'],arrows:'Clear the printer',words:'Find the office words',shelf:['Tidy the stationery','📎 📌 📕 ✂️ 🖨️ ☎️ 💡 🔋 📦 📐']},
  utility:{order:['Start the washing','🧺'],slide:'towels',sums:['Open the fuse box','🔌🔋💡'],dot:['black peg','#e9925a'],pairs:'Sort the socks',cut:'soap',clock:'Stop the washing machines',join:'Connect the pipes',pour:['Sort the cleaning products','spray'],mix:['Mix the dye','tin'],arrows:'Clear the washing basket',words:'Find the washing words',shelf:['Tidy the utility shelves','🧺 🧽 🧼 🧴 🪣 🔋 💡 🧻 🔌 🧹']},
  lounge:{order:['Light the candles','🕯️'],slide:'boxes',sums:['Open the drinks cabinet','🎲🎵🎈'],dot:['black draught','#d8405f'],pairs:'Pair the slipper socks',cut:'cake',clock:'Stop the mantel clocks',join:'Untangle the fairy lights',mix:['Mix the wall paint','tin'],arrows:'Clear the sofa',words:'Find the lounge words',shelf:['Tidy the lounge shelves','🎲 🎸 📺 🕯️ 📚 🎧 🧩 🎮 ☕ 🎻']},
  garage:{order:['Test the lights','💡'],slide:'boxes',sums:['Open the toolbox','🔧🔩🔨'],dot:['flat tyre','#9aa5b8'],pairs:'Pair the football socks',cut:'plank',clock:'Time three laps',join:'Rewire the car',mix:['Respray the car','tin'],arrows:'Clear the car',words:'Find the garage words',shelf:['Tidy the tool shelves','🔧 🔨 🔩 🚗 🔋 🚲 ⚽ 🪚 🪜 🧰']},
  bed1:{order:['Turn on the lamps','🛏️'],slide:'towels',sums:['Open the bedside drawer','📖🌙⏰'],dot:['black sheep','#b79bff'],pairs:'Find the matching socks',cut:'sandwich',clock:'Stop the alarm clocks',join:'Plug in the lamps',mix:['Mix the wall paint','tin'],arrows:'Clear the alarm clock',words:'Find the bedtime words',shelf:['Tidy the bedside shelves','⏰ 📖 🧸 🌙 ☂️ 📱 🎧 ☕ 🌸 🔑']},
  bathroom:{order:['Pop the bubbles','🫧'],slide:'towels',sums:['Open the cabinet','🧼🧴🚿'],dot:['bath plug','#57b8c9'],pairs:'Fish out the matching socks',cut:'soap',clock:'Run three baths',join:'Connect the plumbing',pour:['Sort the shampoo','pump'],mix:['Colour the bath water','bath'],arrows:'Clear the duck',words:'Find the bathroom words',shelf:['Tidy the bathroom cabinet','🧼 🧴 🧽 🪥 🦆 🧻 🪒 🐳 🌸 🪞']},
  bed3:{order:['Wake the toys','🧸'],slide:'boxes',sums:['Open the toy box','🚗🧸⭐'],dot:['black marble','#4fae7b'],pairs:'Match the odd socks',cut:'clay',clock:'Stop the racing cars',join:'Build the train tracks',mix:['Mix the model paint','tin'],arrows:'Clear the rocket',words:'Find the toy words',shelf:['Tidy the toy shelves','🚗 🤖 🦖 🚀 🧸 ⚽ 🪀 🎨 🧩 🪁']},
  bed2:{order:['Light the mirror','🪞'],slide:'towels',sums:['Open the jewellery box','💍💎👑'],dot:['black pearl','#f2a3b8'],pairs:'Pair the best socks',cut:'soap',clock:'Stop the music boxes',join:'String the necklaces',mix:['Mix the nail polish','tin'],arrows:'Clear the diamond',words:'Find the sparkly words',shelf:['Tidy the dressing table','💍 💎 👑 🪞 💄 🌸 🎀 👛 🌹 🦋']},
  nursery:{order:['Play the lullaby','🔔'],slide:'boxes',sums:['Open the play chest','🦆🎈🍼'],dot:['black brick','#e9cf57'],pairs:'Pair the baby socks',cut:'cake',clock:'Stop the mobiles',join:'Join up the dots',mix:['Paint the nursery','tin'],arrows:'Clear the elephant',words:'Find the baby words',shelf:['Tidy the nursery shelves','🦆 🍼 🧸 🎈 🔔 ⭐ 🐘 🐰 🌈 🎁']},
  bed4:{order:['Ring the bells','🛎️'],slide:'boxes',sums:['Open the suitcase','🎒👒📷'],dot:['black button','#d8405f'],pairs:'Pair up the socks',cut:'pizza',clock:'Stop the travel clocks',join:'Mend the patchwork',mix:['Repaint the guest room','tin'],arrows:'Clear the backpack',words:'Find the holiday words',shelf:['Tidy the holiday shelves','📷 🧳 🎒 🌍 ✈️ ☂️ 🔑 🐚 📕 🎫']}};
 const LOOKS={pots:['watering can','Free the watering can'],boxes:['car','Free the toy car'],towels:['duck','Free the rubber duck']};
 // Never one of the ten treats, or it would look like evidence. How each thing to cut is drawn: its colour, its edge, its specks, and how lumpy it is.
 const CUTS=Object.freeze({loaf:['#d9a05b','#a96b2f','#f3d9a0'],sandwich:['#f0d9a8','#a96b2f','#7dbb5a'],pizza:['#ffcf5c','#c9853a','#d8402f'],clay:['#e8775a','#b04a32','#f2a08a'],marrow:['#7dbb5a','#3f7d3a','#c9e8a0'],soap:['#f5b5d3','#c9729d','#ffffff'],cake:['#f7dfb0','#a5593a','#e8564f'],plank:['#c9985f','#8a5b2c','#8a5b2c']});
 const PUZZLES=Object.freeze(['order','slide','pairs','sums','dot','cut','clock','join','pour','mix','arrows','words','shelf']);
 const fitsRoom=(room,type)=>!!DRESS[room][type];
 function dress(room,type){const d=DRESS[room][type];
  return type==='order'?{title:d[0],pad:d[1]}:type==='slide'?{title:room==='garage'?'Free the car':LOOKS[d][1],look:d,key:LOOKS[d][0]}:type==='sums'?{title:d[0],icons:[...d[1]]}:type==='dot'?{title:'Move the '+d[0],dot:d[0],key:d[0],tile:d[1]}:type==='cut'?{title:d==='plank'?'Saw the plank':'Cut the '+d,thing:d}:['pour','mix'].includes(type)?{title:d[0],look:d[1]}:type==='shelf'?{title:d[0],goods:d[1].split(' ')}:{title:d}}
 const ROOMS=Object.freeze([
  {id:'conservatory',floor:0,name:'Conservatory'},{id:'kitchen',floor:0,name:'Kitchen'},{id:'office',floor:0,name:'Office'},{id:'utility',floor:0,name:'Utility'},{id:'lounge',floor:0,name:'Lounge'},{id:'garage',floor:0,name:'Garage'},
  {id:'bed1',floor:1,name:'Bedroom 1'},{id:'bathroom',floor:1,name:'Bathroom'},{id:'bed3',floor:1,name:'Bedroom 3'},{id:'bed2',floor:1,name:'Bedroom 2'},{id:'nursery',floor:1,name:'Nursery'},{id:'bed4',floor:1,name:'Bedroom 4'}]);
 // "in the Kitchen", but "in Bedroom 1".
 const place=id=>{const name=ROOMS.find(r=>r.id===id).name;return name.startsWith('Bedroom')?name:'the '+name};
 const LEVELS=Object.freeze(['child','easy','normal','hard']);
 const HOWTO=Object.freeze({
  order:'Watch the lights, then tap them in the same order.',slide:'Slide things out of the way and get the KEY out on the right.',
  dot:'Tap a piece next to the gap to slide it. Get the KEY to the spot shown.',
  pairs:'Tap the two socks that are exactly the same.',sums:'Work out each number, then type the three-digit code.',
  cut:'Drag the knife, then cut. Only the bright side goes on the scales. One good cut does it.',clock:'Stop all three clocks at the times shown.',
  join:'Drag to join each pair of dots. Fill every square, and never cross a line.',pour:'Tap a bottle, then tap where to pour it. Get each colour into its own bottle.',
  mix:'Add scoops until your mix matches the colour on the left.',arrows:'Tap an arrow to send it off. It needs a clear way out. Three crashes and they all come back.',
  words:'Drag across the letters to find every word. They can run any way, even backwards.',shelf:'Put three the same on one shelf to pack them away. Clear every shelf.'});
 // How long each puzzle lasts, in seconds (Phil, 24 December 2026). Everybody shares one clock, so if anybody plays the smallest or the hardest boards it runs a little longer.
 const SECONDS=Object.freeze({order:60,slide:60,pairs:40,sums:45,dot:50,cut:30,clock:50,join:50,pour:75,mix:50,arrows:50,words:60,shelf:75});
 const timeFor=(type,levels)=>1000*(SECONDS[type]+(levels.some(l=>l==='child'||l==='hard')?15:0));
 const HINTS=2; // for each player, for the whole game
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
 // Bolted squares are in the way of both, and never move.
 // Only the dot and the gap matter, so a position is [dot, gap] and a whole board can be searched at once.
 const dotNext=(n,gap,stuck=[])=>[gap%n?gap-1:-1,gap%n<n-1?gap+1:-1,gap-n,gap+n].filter(c=>c>=0&&c<n*n&&!stuck.includes(c));
 const dotSlide=([dot,gap],cell)=>[cell===dot?gap:dot,cell];
 // How many slides every position is from the goal.
 function dotMap(n,goal,stuck=[]){const far=new Map(),queue=[],id=([d,g])=>d*100+g;for(let g=0;g<n*n;g++)if(g!==goal&&!stuck.includes(g)){far.set(id([goal,g]),0);queue.push([goal,g])}
  for(let k=0;k<queue.length;k++)for(const c of dotNext(n,queue[k][1],stuck)){const to=dotSlide(queue[k],c);if(!far.has(id(to))){far.set(id(to),far.get(id(queue[k]))+1);queue.push(to)}}
  return {far:pos=>far.get(id(pos)),all:queue}}
 // The shortest way from here, as the cells to tap.
 function dotWay(p,from){const m=dotMap(p.n,p.goal,p.stuck),out=[];let pos=from;while(m.far(pos)>0){const c=dotNext(p.n,pos[1],p.stuck).find(c=>m.far(dotSlide(pos,c))===m.far(pos)-1);out.push(c);pos=dotSlide(pos,c)}return out}
 function dotDone(p,taps){if(!Array.isArray(taps)||!taps.length||taps.length>1500)return false;let pos=[p.dot,p.gap];for(const c of taps){if(!dotNext(p.n,pos[1],p.stuck).includes(c))return false;pos=dotSlide(pos,c)}return pos[0]===p.goal}
 // The thief can move the goal: somewhere new, about as far from the start as before.
 function dotMoveGoal(p,rng){const now=p.sol.length,options=Array.from({length:p.n*p.n},(_,i)=>i).filter(g=>g!==p.goal&&g!==p.dot&&!(p.stuck||[]).includes(g)).map(goal=>{const q={...p,goal};return {...q,sol:dotWay(q,[p.dot,p.gap])}}).filter(q=>q.sol.length),near=options.filter(q=>Math.abs(q.sol.length-now)<=4);return (near.length?near:options)[int(rng,(near.length||options.length))]}
 // Match the weight (Phil, 23 December 2026): cut a lumpy shape so the left piece weighs what the scales ask for.
 // Every miss brings a fresh shape with a new weight, so it has to be judged by eye. half[] is the height at each step across.
 const STEPS=24;
 function cutShape(rng){const a=rng()*6.3,b=rng()*6.3,k=.12+rng()*.16,lean=(rng()-.5)*.7;
  return Array.from({length:STEPS+1},(_,i)=>{const t=i/STEPS*2-1,h=Math.sqrt(Math.max(0,1-Math.pow(Math.abs(t),2.6)));return Math.round(1000*h*(.72+lean*t*.55+k*Math.sin(t*3.1+a)+k*.5*Math.sin(t*6.3+b)))/1000})}
 // The share of the whole that lies left of x, where x runs from 0 to 1000.
 function cutShare(half,x){const area=to=>{let sum=0;for(let i=0;i<STEPS;i++){const w=Math.max(0,Math.min(1,to-i));if(!w)break;sum+=w*(half[i]+(half[i+1]-half[i])*w/2)}return sum};return area(Math.max(0,Math.min(1000,x))/1000*STEPS)/area(STEPS)}
 const cutGrams=(p,turn,x)=>{const t=p.turns[turn%p.turns.length];return Math.round(t.whole*cutShare(t.half,x))};
 const cutRight=(p,turn,x)=>{const t=p.turns[turn%p.turns.length];return Math.abs(cutGrams(p,turn,x)-t.want)<=t.near};
 function cutSpot(p,turn){const t=p.turns[turn%p.turns.length];let lo=0,hi=1000;while(hi-lo>1){const mid=(lo+hi)>>1;if(t.whole*cutShare(t.half,mid)<t.want)lo=mid;else hi=mid}return hi}
 // Join the dots (Phil, 23 December 2026): one line for each colour, every square used, and no line may cross another.
 // One wandering line through every square is cut into pieces, so there is always a way to fill the board.
 const joinNext=(n,c)=>[c%n?c-1:-1,c%n<n-1?c+1:-1,c-n,c+n].filter(x=>x>=0&&x<n*n);
 function joinWander(n,rng){let w=Array.from({length:n*n},(_,i)=>{const y=Math.floor(i/n),x=i%n;return y*n+(y%2?n-1-x:x)});
  for(let k=0;k<n*n*8;k++){if(rng()<.5)w.reverse();const end=w.at(-1),to=joinNext(n,end).filter(c=>c!==w.at(-2)),at=w.indexOf(to[int(rng,to.length)]);w=w.slice(0,at+1).concat(w.slice(at+1).reverse())}return w}
 // Lines that double back beside themselves look odd and invite short cuts, so the tidiest of many boards wins.
 const joinMess=(n,line)=>{let bad=joinNext(n,line[0]).includes(line.at(-1))?6:0;line.forEach((c,i)=>{for(const x of joinNext(n,c)){const k=line.indexOf(x);if(k>i+1)bad++}});return bad};
 function joinDone(p,lines){if(!Array.isArray(lines)||lines.length!==p.ends.length)return false;const used=new Set();
  return lines.every((l,i)=>Array.isArray(l)&&l.length>1&&l.length<=p.n*p.n&&l.every((c,k)=>{if(!Number.isInteger(c)||c<0||c>=p.n*p.n||used.has(c)||k&&!joinNext(p.n,l[k-1]).includes(c))return false;used.add(c);return true})&&[l[0],l.at(-1)].sort((a,b)=>a-b).join()===p.ends[i].slice().sort((a,b)=>a-b).join())&&used.size===p.n*p.n}
 // Sort the sauces (Phil): pour the top colour onto the same colour, or into an empty bottle. A bottle is a list from the bottom up.
 function pour(bottles,cap,from,to){const a=bottles[from],b=bottles[to];if(!a||!b||from===to||!a.length||b.length>=cap||b.length&&b.at(-1)!==a.at(-1))return null;
  const c=a.at(-1);let k=0;while(k<a.length&&a[a.length-1-k]===c)k++;k=Math.min(k,cap-b.length);
  return bottles.map((x,i)=>i===from?x.slice(0,x.length-k):i===to?x.concat(Array(k).fill(c)):x)}
 const pourFull=(b,cap)=>b.length===cap&&b.every(c=>c===b[0]),pourOver=(bottles,cap)=>bottles.every(b=>!b.length||pourFull(b,cap));
 // A way to finish from here, or null when there is none. It never pours a one-colour bottle into an empty one.
 function pourWay(cap,start,limit=6000){const seen=new Set(),out=[];let left=limit;
  const go=b=>{if(pourOver(b,cap))return true;const key=b.map(x=>x.join('')).sort().join('|');if(seen.has(key)||--left<0)return false;seen.add(key);
   const moves=[];b.forEach((x,i)=>{if(!x.length||pourFull(x,cap))return;const one=x.every(c=>c===x[0]);let empty=false;b.forEach((y,j)=>{if(!y.length){if(one||empty)return;empty=true}const next=pour(b,cap,i,j);if(next)moves.push([y.length?0:1,i,j,next])})});
   for(const [,i,j,next] of moves.sort((p,q)=>p[0]-q[0])){out.push([i,j]);if(go(next))return true;out.pop()}return false};
  return go(start)?out:null}
 function pourDone(p,moves){if(!Array.isArray(moves)||!moves.length||moves.length>1000)return false;let b=p.bottles;for(const m of moves){if(!Array.isArray(m)||m.length!==2||!m.every(Number.isInteger))return false;b=pour(b,p.cap,m[0],m[1]);if(!b)return false}return pourOver(b,p.cap)}
 // ---- four more puzzles (Phil, 24 December 2026) ----
 // Mix the colour: scoops of paint go into a bowl, and the mix has to look like the colour asked for.
 // Paints soak up light, so they are multiplied together rather than averaged: blue and yellow make green.
 const PAINTS=Object.freeze({red:['Red',[217,34,49]],yellow:['Yellow',[255,210,31]],blue:['Blue',[31,79,208]],white:['White',[251,250,245]],black:['Black',[38,35,43]]});
 function mixColour(paints,counts){const all=counts.reduce((t,c)=>t+c,0);if(!all)return null;return [0,1,2].map(k=>Math.round(Math.exp(paints.reduce((t,p,i)=>t+counts[i]*Math.log(PAINTS[p][1][k]),0)/all)))}
 const lab=rgb=>{const [r,g,b]=rgb.map(v=>{v/=255;return v>.04045?((v+.055)/1.055)**2.4:v/12.92}),f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,x=f((.4124*r+.3576*g+.1805*b)/.95047),y=f(.2126*r+.7152*g+.0722*b),z=f((.0193*r+.1192*g+.9505*b)/1.08883);return [116*y-16,500*(x-y),200*(y-z)]};
 const colourGap=(a,b)=>{const p=lab(a),q=lab(b);return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])};
 // How well the mix matches, out of 100. Each level says how good is good enough.
 const mixMatch=(p,counts)=>{const c=mixColour(p.paints,counts);return c?Math.max(0,Math.round(100-1.5*colourGap(c,mixColour(p.paints,p.target)))):0};

 // Clear the arrows: every room has a picture made of arrows. An arrow only leaves when nothing is in front of it.
 const PICS={
  conservatory:['feb701 7f6156 cb5817 93a51a a7542d e8890a ceb00c 839326','//........00.00/......0.00000000/......0000550000/......00522225000/....00052111142000/....0002111111250/.....052111111450/....00521111114500/....0002111111250/.....002411114200/.....0002244425000/.....0000555500/.......00000000/.......00.00/.......33.36333/......377733773/.......3333333/..........3/..........3/'],
  kitchen:['ed5a45 f8922c fd8959 cd412a f58233 f67350 e86434 e4523c','/////..........00/..........00/.........07700/.......10000004....3/..7700.411444110..00/.77.0005766667000.00/.70..022000000000000/.00..025000000000000/..00.02000000000000/..00005000000000000/...000000000000000/.....000000000000/......0000000000/........7000007/........333333//'],
  office:['eaeaea 696a6a 95ca62 a1a6a8 85969e cfd6d9 637e8b 8fa3ac','/.......00000000/.......00000000/......1000000003/......1500000003/......1500000004/.....115555555511/....55777777777755/...5557777777774555/...5557777777777555/...5537777777777355/..555477777777774555/..377666666666666773/..777666666666666727/..777777774477777777/..777111111111116777/..777113333333341777/..774130000000501477/...7610000005311167/....11111111111111/....11111111111111/'],
  utility:['f6b563 a2623b cf8a47 fdcd81 da9c5b b37a48 efa550 edbb75','///...033..........440/..21033........41176/..51.33.......011..66/..51.333......21...66/..4407334444444440306/.33422334111115522433/.0037473755555544730/..666003300000000666/..222663306666666225/..46422070222225246/..62444462246642462/...6433367777200626/...0304264774222606/...6444333673302220/...6437764447260024/...037042733722460/.....463376077022/........744470/'],
  lounge:['fed500 198bd6 c67e5b feea47 6790a5 3dade1 eccc65 2b79bc','/...............000/..............00000/..............00000/..............00000/..............33633/..............33633/................2/................2/................2/.....55555..55554/....55555555555555/....55555555555555/..555555555555555555/.11755555555555555711/.11755555555555555711/.11111111111111111111/.11111111111111111111/..177777777777777771/...7111111111111117/...2..............2/'],
  garage:['f03126 a3d3eb 7d6566 d48b89 d43a43 86929c d7d1cf e86460','////////.........000000/.......0022222220/......045111511120/.....04511115111120/...000203111511115000/..0000444444444444076/.66000040000000000446/.34444444444444444447/.04442244444444422444/.44425524444444225244/..442662444444426624/....2522.......2252/.....22.........22/'],
  bed1:['7fafc0 f03f36 f7f5f4 7e625d e3c5bf ce3e3d 9e8080 fd796f','/....055........150/....55555.00.51155/...115555....115555/...1115555555555555/...5156511111156555/.....511422224115/....51724222242715/....17222222222271/...5144222222224415/...1722242222462275/...1722263446422271/...1442222332222471/...1722222222222271/...1722222222222215/....14422222222441/....17222222222211/.....174422224471/......5174424715/......0.11111130/...............0/'],
  bathroom:['0ea147 d4ccc6 ff5c0f 866158 c5b921 b18f78 fbbe18 4a7f55','/.......000/......00000/.....400700/..6664007000/...66600000/.......7777/.......7777/......1777.......33/......5111555555533/.....33335555555353/.....33335555555355/.....33335555555353/.....33333555553353/.....3333333333333/......33333333333/........333333/.........2..2/.......222..2/.......22..22/..........222/'],
  bed3:['c1453e fffefe 60818e f6d85b 996167 98b6c4 d67055 f4de8f','/..................00/.........1.....006000/.........1....6660000/............55500000/...........555500000/..........5555550000/.........5555225544/........25552225222/....00042555522522/...00005525555522/..00004552555522/.00000454025522/..000.24045222/....330045222/...3760022440/...3600760000/...7607360000/..37373.00000/..3.33...000/.........00/'],
  bed2:['b4e5fa 0589d2 5fb4f2 86d4f9 dbf2fd 349de4 1f8ae4 77c4f4','//.......00000000/.....000000000000/....00000000000002/...4400000000000711/..44440000000000611/..403372773044403251/.73333722230444333337/..623332230044433330/...6623770000403300/....66620000000000/.....666444444000/......6674444400/......665444400/.......66044400/........624400/.........6440/..........34///'],
  nursery:['bdbdbd 696968 8b8b8b ecdeae b2ac99 cfcab8 afafaf a2a2a1','//...000/..00060..0000/..006000000000/..060000000000/..0600000000006/..60000006000070/..600021070006600/.5600062070067000/.3300000020770000/..400035777600000/...006776000000000/...00..7000000000.00/..00..27000000000/..000026000722000/...000.000.222.00/.......007.222.000/......0006.22..00/......000//'],
  bed4:['f34638 636a6e fcaf75 98574f cc7a21 f87152 c3705f cf3e3b','/......0..1/....55731.1..5555/....50736531555500/....066666660000337/....6000005565073330/...000000005565.3330/...000000000566.7770/..0000222000003..777/..00052220000737.777/..00000000000773.7770/..00000000000073.7770/..00000000000073.777/..055555555700737.77/.0022222225770737.11/.0055555557770737333/.0055555550770744333/..0555555507707443/..055555555770773/..0000000000007/.....00000000/']};
 const PIC=22,AWAY=[[0,-1],[1,0],[0,1],[-1,0]];
 // The picture shrunk to n squares across, cropped to its edges: a colour for each square, or null.
 function picture(room,n){const [pal,art]=PICS[room],colours=pal.split(' ').map(c=>'#'+c),rows=art.split('/'),at=(x,y)=>rows[y]?.[x]??'.',xs=[],ys=[];for(let y=0;y<PIC;y++)for(let x=0;x<PIC;x++)if(at(x,y)!=='.'){xs.push(x);ys.push(y)}
  const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0+1,h=Math.max(...ys)-y0+1,size=Math.max(w,h),ox=x0-(size-w)/2,oy=y0-(size-h)/2;
  return Array.from({length:n*n},(_,i)=>{const seen={};let full=0;for(let a=0;a<4;a++)for(let b=0;b<4;b++){const c=at(Math.floor(ox+(i%n+(a+.5)/4)*size/n),Math.floor(oy+(Math.floor(i/n)+(b+.5)/4)*size/n));if(c!=='.'){full++;seen[c]=(seen[c]||0)+1}}
   return full>=8?colours[Object.entries(seen).sort((a,b)=>b[1]-a[1])[0][0]]:null})}
 const arrowRay=(n,head,dir)=>{const out=[],[dx,dy]=AWAY[dir];let x=head%n+dx,y=Math.floor(head/n)+dy;while(x>=0&&x<n&&y>=0&&y<n){out.push(y*n+x);x+=dx;y+=dy}return out};
 // Can arrow i leave, once the ones in out have gone?
 const arrowFree=(p,out,i)=>{const ray=arrowRay(p.n,p.arrows[i].cells.at(-1),p.arrows[i].dir);return !p.arrows.some((a,k)=>k!==i&&!out.includes(k)&&a.cells.some(c=>ray.includes(c)))};
 // The first arrow laid is the last to leave, so each new one only has to see past those already there.
 function layArrows(n,colours,long,rng){const open=new Set(colours.flatMap((c,i)=>c?[i]:[])),taken=new Set(),arrows=[],step=(c,d)=>{const x=c%n+AWAY[d][0],y=Math.floor(c/n)+AWAY[d][1];return x<0||y<0||x>=n||y>=n?-1:y*n+x},near=c=>[0,1,2,3].map(d=>step(c,d)).filter(x=>open.has(x));
  for(;;){let best=null;for(const head of open)for(let d=0;d<4;d++){const neck=step(head,(d+2)%4);if(!open.has(neck))continue;const ray=arrowRay(n,head,d);if(ray.some(c=>taken.has(c)))continue;const score=ray.filter(c=>open.has(c)).length+rng()*3;if(!best||score>best.score)best={score,head,d,neck,ray}}
   if(!best)break;const cells=[best.head,best.neck],size=2+int(rng,long-1);cells.forEach(c=>open.delete(c));
   while(cells.length<size){const next=near(cells.at(-1)).filter(c=>!best.ray.includes(c));if(!next.length)break;const c=next.map(c=>[near(c).length+rng(),c]).sort((a,b)=>a[0]-b[0])[0][1];cells.push(c);open.delete(c)}
   cells.forEach(c=>taken.add(c));arrows.push({cells:cells.reverse(),dir:best.d,ray:best.ray})}
  // Squares left over join the tail beside them, where that blocks nobody who has to leave sooner.
  for(let more=true;more;){more=false;for(let i=0;i<arrows.length;i++)for(const c of near(arrows[i].cells[0]))if(!arrows.slice(i).some(a=>a.ray.includes(c))){arrows[i].cells.unshift(c);open.delete(c);more=true;break}}
  return {left:open.size,arrows:arrows.map(({cells,dir})=>{const seen={};for(const c of cells)seen[colours[c]]=(seen[colours[c]]||0)+1;return {cells,dir,c:Object.entries(seen).sort((a,b)=>b[1]-a[1])[0][0]}})}}
 function arrowsDone(p,order){if(!Array.isArray(order)||order.length!==p.arrows.length||new Set(order).size!==order.length)return false;const out=[];for(const i of order){if(!Number.isInteger(i)||!p.arrows[i]||!arrowFree(p,out,i))return false;out.push(i)}return true}

 // Word search: words that suit the room, never a treat or anything to wear, or they would look like evidence.
 const WORDS={conservatory:'FERN POT SOIL SEED TROWEL CACTUS FLOWER WINDOW SPADE PETAL ORCHID LEAF GLASS',kitchen:'PAN OVEN SPOON KETTLE FRIDGE TOASTER KNIFE PLATE WHISK TAP BOWL RECIPE',office:'PEN DESK PAPER PRINTER STAPLER MOUSE FOLDER CHAIR EMAIL INK MEETING',utility:'MOP IRON BUCKET WASHER BASKET LAUNDRY SPRAY PEGS BROOM DRYER TOWEL',lounge:'SOFA LAMP RUG CUSHION REMOTE CANDLE CURTAIN BLANKET TELLY BOOK FIRE',garage:'CAR TYRE SPANNER HAMMER LADDER PAINT TOOLBOX DRILL BIKE NAIL ENGINE',
  bed1:'BED PILLOW DUVET DREAM SLEEP ALARM LAMP MATTRESS SNORE NIGHT WARDROBE',bathroom:'SOAP SINK SHOWER TOWEL SPONGE BUBBLES MIRROR SHAMPOO TAP BATH DUCK',bed3:'TOY ROBOT PUZZLE TEDDY MARBLE ROCKET TRAIN DRAGON GAME BLOCKS KITE',bed2:'RING MIRROR PEARL BRUSH MAKEUP CROWN PERFUME DRESSER GOLD LOCKET GEM',nursery:'COT RATTLE BOTTLE NAPPY TEDDY LULLABY MOBILE CRADLE DUMMY PRAM BIB',bed4:'MAP TICKET SUITCASE CAMERA GUEST HOTEL BEACH POSTCARD PLANE TRAVEL KEY'};
 // The squares from one to another in a straight line, or null when they are not in line.
 function wordLine(n,from,to){const dx=to%n-from%n,dy=Math.floor(to/n)-Math.floor(from/n),k=Math.max(Math.abs(dx),Math.abs(dy));if(dx&&dy&&Math.abs(dx)!==Math.abs(dy))return null;return Array.from({length:k+1},(_,i)=>from+i*(Math.sign(dy)*n+Math.sign(dx)))}
 const wordAt=(p,from,to)=>{const line=wordLine(p.n,from,to);if(!line)return -1;const s=line.map(c=>p.letters[c]).join('');return p.words.findIndex(w=>w===s||w===[...s].reverse().join(''))};
 const wordsDone=(p,a)=>Array.isArray(a)&&a.length===p.words.length&&a.every((x,i)=>list(x,2)&&x.every(c=>c>=0&&c<p.n*p.n)&&wordAt(p,x[0],x[1])===i);
 // Random letters can spell things nobody wants on a family phone, so those grids are drawn again.
 const RUDE='shpx fuvg phag nefr gvg cvff cbb jnax fyhg fyht qnza pbpx qvpx gjng ohz frk ovgpu juber penc snet ncr'.split(' ').map(w=>w.replace(/[a-z]/g,c=>String.fromCharCode((c.charCodeAt(0)-84)%26+65)));
 const wordRude=(n,letters)=>{const lines=[];for(let i=0;i<n*n;i++)for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){const x=i%n,y=Math.floor(i/n);if(n<=x-dx||x-dx>=0&&y-dy>=0&&x-dx<n)continue;let s='';for(let a=x,b=y;a>=0&&a<n&&b<n;a+=dx,b+=dy)s+=letters[b*n+a];lines.push(s,[...s].reverse().join(''))}return lines.some(s=>RUDE.some(w=>s.includes(w)))};

 // Sort the shelves: three the same on a shelf are packed away. A shelf is a list of rows, the front one first, and -1 is a gap.
 const shelfSame=r=>r[0]>=0&&r[0]===r[1]&&r[1]===r[2];
 function shelfSettle(rows){const out=rows.slice();while(out.length&&(shelfSame(out[0])||out.length>1&&out[0].every(v=>v<0)))out.shift();return out.length?out:[[-1,-1,-1]]}
 function shelfMove(shelves,from,slot,to){const a=shelves[from],b=shelves[to];if(!a||!b||from===to||!(a[0][slot]>=0))return null;const gap=b[0].indexOf(-1);if(gap<0)return null;
  const front=a[0].slice(),into=b[0].slice();into[gap]=front[slot];front[slot]=-1;return shelves.map((s,i)=>i===from?shelfSettle([front,...s.slice(1)]):i===to?shelfSettle([into,...s.slice(1)]):s)}
 const shelfEmpty=shelves=>shelves.every(s=>s.length===1&&s[0].every(v=>v<0));
 // A way to finish from here, or null when none turns up. The most promising position is always tried next.
 function shelfWay(start,limit=1500){
  const rate=st=>{let left=0,deep=0;const best={};for(const s of st){deep+=s.length-1;s.forEach(r=>{left+=r.filter(v=>v>=0).length});for(const v of s[0])if(v>=0)best[v]=Math.max(best[v]||0,s[0].filter(x=>x===v).length)}return left*2+deep-Object.values(best).reduce((t,k)=>t+(k-1)*2,0)};
  const key=st=>st.map(s=>s.map((r,i)=>i?r.join():r.slice().sort().join()).join('/')).sort().join('|'),seen=new Set([key(start)]),queue=[{st:start,f:0,k:0,up:null,move:null}];
  for(let n=0;queue.length&&n<limit;n++){let b=0;for(let i=1;i<queue.length;i++)if(queue[i].f<queue[b].f)b=i;const at=queue[b];queue[b]=queue.at(-1);queue.pop();
   if(shelfEmpty(at.st)){const out=[];for(let x=at;x.move;x=x.up)out.unshift(x.move);return out}
   at.st.forEach((s,i)=>s[0].forEach((v,j)=>{if(v<0||s[0].indexOf(v)!==j)return;at.st.forEach((_,to)=>{const next=shelfMove(at.st,i,j,to);if(!next)return;const id=key(next);if(seen.has(id))return;seen.add(id);queue.push({st:next,k:at.k+1,f:rate(next)+(at.k+1)*.4,up:at,move:[i,j,to]})})}))}
  return null}
 function shelfDone(p,moves){if(!Array.isArray(moves)||!moves.length||moves.length>1000)return false;let st=p.shelves;for(const m of moves){if(!list(m,3))return false;st=shelfMove(st,...m);if(!st)return false}return shelfEmpty(st)}
 const makers={
  mix(level,rng){const [paints,used,low,high,near]={child:[['red','yellow','blue'],2,2,3,86],easy:[['red','yellow','blue','white'],2,3,4,90],normal:[['red','yellow','blue','white'],3,5,6,93],hard:[['red','yellow','blue','white','black'],3,7,9,95]}[level];
   for(;;){const all=low+int(rng,high-low+1),pick=shuffle(paints.map((_,i)=>i),rng).slice(0,used);if([0,1,2].every(i=>pick.includes(i)))continue; // red, yellow and blue together only make mud
    const target=paints.map((_,i)=>pick.includes(i)?1:0);for(let k=used;k<all;k++)target[pick[int(rng,used)]]++;const p={paints,target,near,max:12,scoops:level==='hard'?0:all};
    // Never a colour that is nearly one of the paints, or that fewer scoops of something else would match.
    if(paints.some((_,i)=>mixMatch(p,paints.map((_,k)=>k===i?1:0))>=near-15)||level!=='child'&&paints.some((_,i)=>paints.some((_,j)=>i<j&&mixMatch(p,paints.map((_,k)=>k===i||k===j?1:0))>=near)))continue;return p}},
  arrows(level,rng,room){const [n,long]={child:[7,4],easy:[9,5],normal:[12,7],hard:[13,7]}[level],colours=picture(room,n);let best=null;
   for(let t=0;t<12;t++){const {left,arrows}=layArrows(n,colours,long,rng),p={n,arrows},score=left*2+arrows.filter((_,i)=>arrowFree(p,[],i)).length;if(!best||score<best.score)best={score,p}}
   return {...best.p,sol:best.p.arrows.map((_,i)=>i).reverse()}},
  words(level,rng,room){const [n,count,short,dirs]={child:[6,3,3,[[1,0],[0,1]]],easy:[7,4,3,[[1,0],[0,1],[1,1]]],normal:[9,6,4,[[1,0],[0,1],[1,1],[-1,0],[0,-1],[-1,-1],[1,-1],[-1,1]]],hard:[11,8,3,[[1,0],[0,1],[1,1],[-1,0],[0,-1],[-1,-1],[1,-1],[-1,1]]]}[level];
   for(;;){const words=shuffle(WORDS[room].split(' ').filter(w=>w.length>=short&&w.length<=Math.min(n,level==='child'?5:n)),rng).slice(0,count).sort((a,b)=>b.length-a.length),grid=Array(n*n).fill(''),sol=[];
    for(const w of words){let put=null;for(let t=0;t<200&&!put;t++){const [dx,dy]=dirs[int(rng,dirs.length)],x=int(rng,n),y=int(rng,n),ex=x+dx*(w.length-1),ey=y+dy*(w.length-1);if(ex<0||ey<0||ex>=n||ey>=n)continue;const line=wordLine(n,y*n+x,ey*n+ex);if(line.every((c,i)=>!grid[c]||grid[c]===w[i]))put=line}if(!put)break;put.forEach((c,i)=>{grid[c]=w[i]});sol.push([put[0],put.at(-1)])}
    if(sol.length<count)continue;
    // The spare squares use letters from the words themselves, so no letter gives a word away.
    const pool=words.join('');for(let t=0;t<20;t++){const letters=grid.map(c=>c||pool[int(rng,pool.length)]).join('');if(!wordRude(n,letters))return {n,letters,words,sol}}}},
  shelf(level,rng){const [count,kinds,gaps]={child:[4,3,3],easy:[4,5,3],normal:[6,8,4],hard:[6,10,3]}[level];
   for(;;){const goods=shuffle(Array.from({length:kinds*3},(_,i)=>i%kinds),rng),front=count*3-gaps,holes=shuffle(Array.from({length:count*3},(_,i)=>i),rng).slice(0,gaps),shelves=Array.from({length:count},(_,i)=>[[0,1,2].map(k=>holes.includes(i*3+k)?-1:goods.pop())]);
    const behind=shuffle(shelves.map((_,i)=>i),rng);for(let k=0;goods.length;k++){const row=goods.splice(0,3);while(row.length<3)row.push(-1);shelves[behind[k%count]].push(shuffle(row,rng))}
    if(shelves.some(s=>s.some(shelfSame)||s[0].every(v=>v<0)))continue;const sol=shelfWay(shelves,400);if(sol)return {kinds,shelves,sol}}},
  join(level,rng){const [n,colours]={child:[4,3],easy:[5,4],normal:[7,6],hard:[8,7]}[level];let best=null;
   for(let tries=0;!best||tries<150;tries++){const w=joinWander(n,rng);for(let k=0;k<12;k++){
    const cuts=shuffle(Array.from({length:n*n-1},(_,i)=>i+1),rng).slice(0,colours-1).sort((a,b)=>a-b),lines=[0,...cuts].map((c,i)=>w.slice(c,cuts[i]));if(lines.some(l=>l.length<3))continue;
    const mess=lines.reduce((t,l)=>t+joinMess(n,l),0);
    // Of the tidy boards, the one whose lines go furthest out of their way is the hardest to see.
    const round=lines.reduce((t,l)=>{const a=l[0],b=l.at(-1);return t+l.length-1-Math.abs(a%n-b%n)-Math.abs(Math.floor(a/n)-Math.floor(b/n))},0),score=round-mess*4;if(!best||score>best.score)best={score,lines}}}
   const sol=best.lines;return {n,ends:sol.map(l=>[l[0],l.at(-1)]),sol}},
  pour(level,rng){const [colours,cap]={child:[3,3],easy:[4,4],normal:[5,4],hard:[7,4]}[level];
   for(;;){const mix=shuffle(Array.from({length:colours*cap},(_,i)=>i%colours),rng),bottles=[...Array.from({length:colours},(_,i)=>mix.slice(i*cap,i*cap+cap)),[],[]];
    if(bottles.some(b=>b.length&&b.filter((c,i)=>i&&c===b[i-1]).length>1))continue;const sol=pourWay(cap,bottles);if(sol)return {cap,bottles,sol}}},
  cut(level,rng){const need=1,tolerance={child:.1,easy:.07,normal:.055,hard:.035}[level]; // one good cut is enough (Phil)
   return {need,turns:Array.from({length:30},()=>{const whole=120+int(rng,121);return {half:cutShape(rng),whole,want:Math.round(whole*(.22+rng()*.56)),near:Math.max(2,Math.round(whole*tolerance))}})}},
  // Stop the clock (Phil): times in thousandths of a second, stopped one after another.
  clock(level,rng){const [near,top]={child:[350,4],easy:[160,5],normal:[80,6],hard:[50,7]}[level],times=[];
   while(times.length<3){const t=level==='child'?1000*(2+int(rng,3)):1500+250*int(rng,(top-1.5)*4+1);if(!times.includes(t))times.push(t)}return {times,near}},
  dot(level,rng){const [n,low,high,bolts]={child:[3,3,5,0],easy:[4,10,15,1],normal:[5,24,32,4],hard:[5,34,44,5]}[level];
   for(;;){const goal=int(rng,n*n),stuck=shuffle([...Array(n*n).keys()].filter(c=>c!==goal),rng).slice(0,bolts),m=dotMap(n,goal,stuck),from=m.all.filter(x=>m.far(x)>=low&&m.far(x)<=high);if(!from.length)continue;const [dot,gap]=from[int(rng,from.length)],p={n,dot,gap,goal,stuck};return {...p,sol:dotWay(p,[dot,gap])}}},
  order(level,rng){const length={child:4,easy:6,normal:8,hard:10}[level],pads=6,seq=[];while(seq.length<length){const v=int(rng,pads);if(seq.at(-1)!==v)seq.push(v)}return {pads,seq}},
  slide(level,rng){const [n,count,low,high]={child:[5,5,2,2],easy:[6,9,4,5],normal:[6,10,6,7],hard:[6,11,9,11]}[level],exit=2;let best=null;
   for(let tries=0;tries<200;tries++){
    const p={n,pieces:[{x:0,y:exit,len:2,v:false}]},g=Array(n*n).fill(0);g[exit*n]=g[exit*n+1]=1;
    for(let t=0;t<200&&p.pieces.length<count;t++){const v=rng()<.55,len=rng()<.68?2:3,x=int(rng,v?n:n-len+1),y=int(rng,v?n-len+1:n);if(!v&&y===exit)continue;const cells=Array.from({length:len},(_,k)=>v?(y+k)*n+x:y*n+x+k);if(cells.some(c=>g[c]))continue;cells.forEach(c=>g[c]=1);p.pieces.push({x,y,len,v})}
    const m=slideMap(p,slideStart(p));if(!m)continue;const top=Math.min(high,Math.max(...m.far));if(top<1||best&&top<=best.top)continue;const from=m.far.flatMap((d,k)=>d===top?[k]:[]),pos=m.all[from[int(rng,from.length)]];
    best={top,p:{n,pieces:p.pieces.map((q,i)=>q.v?{...q,y:pos[i]}:{...q,x:pos[i]})}};if(top>=low)break}
   const p=best.p;p.sol=slideWay(p,slideStart(p));return p},
  pairs(level,rng){const size={child:6,easy:16,normal:25,hard:30}[level],rounds={child:2,easy:2,normal:3,hard:3}[level];
   return {sets:Array.from({length:rounds},()=>{
    // Neighbouring designs share a colour or a pattern, so near misses are always in the drawer.
    const seen=new Set(),socks=[];while(socks.length<size-1){const v=[int(rng,4),int(rng,4),int(rng,3)],k=v.join();if(!seen.has(k)){seen.add(k);socks.push(v)}}
    const twin=int(rng,socks.length),all=shuffle([...socks.map((v,i)=>({v,t:i===twin})),{v:socks[twin].slice(),t:true}],rng);
    return {socks:all.map(x=>x.v),pair:all.flatMap((x,i)=>x.t?[i]:[])}})}},
  sums(level,rng){const top={child:4,easy:9,normal:9,hard:9}[level],vals=[0,0,0].map(()=>1+int(rng,top));
   // Easy starts from a double. Normal gives three pairs and no way straight in. Hard counts some things twice.
   const lines={child:null,easy:[[0,0],[0,1],[1,2]],normal:[[0,1],[1,2],[0,2]],hard:[[0,1],[1,1,2],[0,0,2]]}[level];
   return {vals,count:!lines,lines:(lines||[]).map(l=>({of:l,sum:l.reduce((t,i)=>t+vals[i],0)}))}}};
 function makePuzzle(type,level,rng,room='kitchen'){if(!makers[type]||!LEVELS.includes(level))throw Error('Unknown puzzle');return {type,level,...makers[type](level,rng,room)}}
 const list=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isInteger);
 function solved(p,a){
  if(p.type==='order')return list(a,p.seq.length)&&p.seq.every((v,i)=>v===a[i]);
  if(p.type==='slide')return slideDone(p,a);
  if(p.type==='dot')return dotDone(p,a);
  if(p.type==='join')return joinDone(p,a);
  if(p.type==='pour')return pourDone(p,a);
  if(p.type==='mix')return list(a,p.paints.length)&&a.every(c=>c>=0)&&a.reduce((t,c)=>t+c,0)<=p.max&&mixMatch(p,a)>=p.near;
  if(p.type==='arrows')return arrowsDone(p,a);
  if(p.type==='words')return wordsDone(p,a);
  if(p.type==='shelf')return shelfDone(p,a);
  if(p.type==='cut')return Array.isArray(a)&&a.length===p.need&&a.every(c=>list(c,2)&&c[0]>=0&&c[0]<5000&&c[1]>=0&&c[1]<=1000&&cutRight(p,c[0],c[1]));
  if(p.type==='clock')return list(a,3)&&p.times.every((t,i)=>Math.abs(t-a[i])<=p.near);
  if(p.type==='pairs')return Array.isArray(a)&&a.length===p.sets.length&&p.sets.every((s,i)=>list(a[i],2)&&a[i].slice().sort((x,y)=>x-y).join()===s.pair.join());
  if(p.type==='sums')return list(a,3)&&p.vals.every((v,i)=>v===a[i]);
  return false}
 const solution=p=>p.type==='order'?p.seq:['slide','dot','join','pour','arrows','words','shelf'].includes(p.type)?p.sol:p.type==='mix'?p.target:p.type==='cut'?Array.from({length:p.need},(_,i)=>[i,cutSpot(p,i)]):p.type==='clock'?p.times:p.type==='pairs'?p.sets.map(s=>s.pair):p.vals;

 // ---- the thief's tricks ----
 // A trick lands on every phone at once, the thief's own included, so nobody can tell whose phone it came from.
 const TRICKS=Object.freeze({
  splat:{icon:'🍓',name:'Jam everywhere',log:'Threw jam all over your screens'},flip:{icon:'🙃',name:'Upside down',log:'Turned your screens upside down'},shake:{icon:'📳',name:'Shake',log:'Shook your screens'},
  fast:{icon:'⏩',name:'Lights too fast',log:'Sped up the lights'},slow:{icon:'🐌',name:'Lights too slow',log:'Slowed the lights right down'},reset:{icon:'↩️',name:'Put it all back',log:'Put everything back where it started'},
  goal:{icon:'🎯',name:'Move the goal',log:'Moved the goal when you were nearly there'},muddle:{icon:'🌀',name:'Muddle the socks',log:'Muddled up the socks'},keys:{icon:'🔀',name:'Swap the keys',log:'Swapped the numbers around'},slip:{icon:'🧈',name:'Slippery knife',log:'Buttered the knife'},hide:{icon:'🙈',name:'Hide the numbers',log:'Hid the numbers on the clocks'},grey:{icon:'🩶',name:'No more colours',log:'Took all the colour away'},dark:{icon:'🔦',name:'Lights out',log:'Turned out the lights at the garden party'}});
 const tricksFor=type=>type==='hunt'?['splat','shake','dark']:['splat','flip','shake',...{order:['fast','slow'],slide:['reset'],dot:['reset','goal'],pairs:['muddle'],sums:['keys'],cut:['slip','reset'],clock:['hide','reset'],join:['grey','reset'],pour:['grey','reset'],mix:['grey','reset'],arrows:['reset'],words:['reset'],shelf:['reset']}[type]];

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

 const api={colourGap,PAINTS,mixColour,mixMatch,AWAY,arrowFree,wordLine,wordAt,shelfMove,shelfWay,SECONDS,timeFor,HINTS,PUZZLES,fitsRoom,joinNext,pour,pourFull,pourWay,CUTS,dress,cutGrams,cutRight,cutSpot,dotNext,dotSlide,dotWay,dotMoveGoal,TRICKS,tricksFor,TYPES,LINES,STAGES,ATE,BEEN,ask,say,place,ITEMS,WORN,TREATS,ROOMS,LEVELS,HOWTO,guide,SCENE,JUNK,TAP,mulberry,int,shuffle,slideStart,slideRange,slideOut,slideWay,makePuzzle,solved,solution,scene,hit};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBManorShared=api;
})(typeof globalThis==='object'?globalThis:this);
