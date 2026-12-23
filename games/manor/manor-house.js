'use strict';
// Midnight at Park Manor 0.1: drawings. The house here is an invented one. A family can keep its own floor plan on the
// host computer in data/games/manor/house.json (ignored by Git); manor-ui.js swaps it in when the server offers one.
// Both use the same shape: {floors:[{box:[x,y,w,h],under,over,rooms:{id:{b:[x,y,w,h],p?,s}}}]} with SVG strings.
(function(root){
 const r=(x,y,w,h,c,q=0,e='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+q+'" '+e+'/>';
 const c=(x,y,q,f,e='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+q+'" fill="'+f+'" '+e+'/>';
 const o=(x,y,a,b,f,e='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'" '+e+'/>';
 const W=262,H=200;
 const boards=(a,b,w=W,h=H)=>{let s=r(0,0,w,h,a);for(let i=0;i*17<h;i++){s+=r(0,i*17,w,1.5,b);for(let j=0;j*70<w;j++){const k=j*70+(i%2)*35;if(k<w)s+=r(k,i*17,1.5,Math.min(17,h-i*17),b)}}return s};
 const tiles=(a,b,z=20,w=W,h=H)=>{let s=r(0,0,w,h,a);for(let i=0;i*z<w;i++)for(let j=0;j*z<h;j++)if((i+j)%2)s+=r(i*z,j*z,Math.min(z,w-i*z),Math.min(z,h-j*z),b);return s};
 const plant=(x,y,q=13)=>c(x,y,q*.7,'#b5643c')+[0,60,120,180,240,300].map(a=>'<ellipse cx="'+x+'" cy="'+(y-q*.6)+'" rx="'+q*.35+'" ry="'+q*.75+'" fill="'+(a%120?'#4fae6b':'#3b8f57')+'" transform="rotate('+a+' '+x+' '+y+')"/>').join('');
 const lamp=(x,y)=>r(x-11,y-11,22,22,'#8c5a34',4)+c(x,y,8,'#ffe08a');
 const bed=(x,y,w,h,a,b)=>r(x-3,y-6,w+6,8,'#5b3a26',3)+r(x,y,w,h,'#f6eedd',6)+r(x+6,y+6,w/2-9,20,'#fff',6)+r(x+w/2+3,y+6,w/2-9,20,'#fff',6)+r(x,y+34,w,h-34,a,6)+r(x,y+34,w,11,b,3);
 const books=(x,y,n)=>Array.from({length:n},(_,i)=>r(x+i*9,y,7,16,['#c8553d','#e0b04a','#4f9d8f','#6f7fd1','#a78aef'][i%5],1)).join('');
 const art={
  conservatory:()=>tiles('#8fc7b5','#a5d6c5',22)+plant(28,54,20)+plant(234,54,20)+plant(30,168,16)+plant(232,168,16)+plant(131,36,13)+c(131,112,31,'#e6c79a')+c(131,112,23,'#f3dcb6')+r(68,97,24,30,'#c98d55',8)+r(170,97,24,30,'#c98d55',8)+c(124,107,6,'#fff')+c(140,117,6,'#fff'),
  office:()=>boards('#7a5a86','#694b75')+r(74,38,114,46,'#c98d55',4)+r(112,43,40,8,'#1d2440',2)+r(116,59,32,10,'#e8e2d6',2)+c(131,104,18,'#2a2430')+c(131,104,11,'#544a66')+r(0,40,20,136,'#5b3a26')+[0,1,2,3,4,5,6,7,8,9].map(i=>r(3,46+i*12,13,9,['#c8553d','#e0b04a','#4f9d8f','#6f7fd1'][i%4],1)).join('')+o(131,154,62,24,'#e0b04a','opacity=".5"')+r(222,138,34,48,'#9fb0bd',4)+c(239,162,9,'#54616d')+c(239,162,3,'#dfe8ee'),
  kitchen:()=>boards('#a9794c','#8f633a')+r(0,0,262,30,'#e8e2d6')+r(0,0,34,130,'#e8e2d6')+r(150,4,40,21,'#9fb0bd',4)+r(5,56,25,40,'#2a2430',4)+[[12,66],[23,66],[12,86],[23,86]].map(([x,y])=>c(x,y,4.5,'#ff8a3c')).join('')+r(92,88,128,70,'#7a4a2a',12)+r(96,91,120,63,'#935c36',10)+[118,156,194].map(x=>r(x-12,72,24,18,'#4f9d8f',7)+r(x-12,157,24,18,'#4f9d8f',7)+c(x,107,9,'#fff')+c(x,139,9,'#fff')).join(''),
  utility:()=>tiles('#5d86ad','#6d96bd',22)+r(0,150,262,50,'#e8e2d6')+[18,64].map(x=>r(x,155,40,38,'#fff',5)+c(x+20,176,12,'#7fb0d8')+c(x+20,176,7,'#bfe0f5')).join('')+r(160,160,46,28,'#9fb0bd',5)+r(16,42,52,36,'#c98d55',9)+r(22,48,40,24,'#f18cbd',7)+r(190,34,56,16,'#5b3a26',3)+['#c8553d','#e0b04a','#4f9d8f'].map((k,i)=>r(195+i*17,37,12,10,k,2)).join('')+o(134,112,46,20,'#e6c79a','opacity=".55"'),
  lounge:()=>boards('#a4573f','#8e4833')+r(58,52,146,100,'#e8c98f',6)+r(66,60,130,84,'#c65f4b',4)+r(62,154,138,42,'#3f8276',10)+r(70,154,122,26,'#5fb3a4',8)+r(6,54,42,92,'#3f8276',10)+r(20,62,28,76,'#5fb3a4',8)+r(100,78,62,42,'#7a4a2a',6)+c(118,98,7,'#fff')+r(248,58,9,88,'#1d1830',3)+plant(236,176,15)+lamp(24,172),
  garage:()=>r(0,0,W,H,'#6b6f7c')+r(0,0,262,20,'#8c5a34')+[[14,'#c8553d'],[42,'#e0b04a'],[70,'#4f9d8f'],[196,'#6f7fd1'],[226,'#c8553d']].map(([x,k])=>r(x,3,18,13,k,2)).join('')+c(66,138,25,'none','stroke="#1d1830" stroke-width="5"')+c(156,138,25,'none','stroke="#1d1830" stroke-width="5"')+'<path d="M66 138L98 104H140L156 138M98 104L114 138H66" stroke="#ff7a5c" stroke-width="6" fill="none"/>'+r(198,124,54,54,'#c98d55',3)+r(220,124,10,54,'#e6b67c')+r(206,72,40,38,'#c98d55',3)+r(222,72,8,38,'#e6b67c'),
  bed1:()=>boards('#7d5790','#6c497e')+bed(80,48,104,126,'#e07fae','#f3aeca')+lamp(58,56)+lamp(206,56)+r(6,120,26,70,'#5b3a26',4)+o(226,164,24,22,'#f3aeca','opacity=".5"'),
  bathroom:()=>tiles('#4fa3ac','#62b4bc',18)+r(34,42,150,56,'#fff',22)+r(43,50,132,40,'#bfe6f5',17)+[[66,62],[88,74],[112,60],[140,74],[158,62]].map(([x,y])=>c(x,y,9,'#eefaff')).join('')+c(100,68,8,'#ffd23f')+r(212,46,42,40,'#fff',6)+o(233,66,14,11,'#bfe6f5')+o(60,166,20,16,'#fff')+r(38,178,44,20,'#fff',5)+r(130,130,66,38,'#f18cbd',8,'opacity=".7"'),
  bed3:()=>boards('#4f8a68','#427758')+bed(160,46,84,126,'#8fce9b','#bfe8c5')+r(8,36,76,30,'#c98d55',4)+c(46,80,13,'#e0b04a')+c(74,142,38,'#ffd97a','opacity=".55"')+r(58,132,30,16,'#c8553d',5)+c(65,150,5,'#1d1830')+c(82,150,5,'#1d1830')+lamp(140,56),
  bed2:()=>boards('#4668a8','#3a5993')+bed(80,48,104,126,'#6f9be0','#a9c6f5')+lamp(58,56)+lamp(206,56)+r(186,186,70,12,'#5b3a26',3)+c(28,160,20,'#e0b04a')+c(28,160,12,'#f3d488'),
  nursery:()=>boards('#4f9aa0','#438a90')+c(100,122,48,'#f6d98a')+c(100,122,34,'#fbe9b8')+r(188,60,60,92,'#fff',6)+r(195,67,46,78,'#f7b6d4',5)+r(199,71,38,18,'#fff',5)+[0,1,2,3,4,5].map(i=>r(188,75+i*13,60,2,'#d9d2c4')).join('')+r(6,60,28,70,'#e6c79a',4)+books(7,66,3)+[['#c8553d',78,112],['#6f7fd1',98,106],['#4fae6b',88,128]].map(([k,x,y])=>r(x,y,16,16,k,2)).join('')+c(126,138,10,'#a9794c')+c(126,124,8,'#a9794c')+c(119,118,4,'#a9794c')+c(133,118,4,'#a9794c'),
  bed4:()=>boards('#a8743f','#936333')+bed(80,46,104,120,'#e8a04e','#f7cb8c')+lamp(58,54)+lamp(206,54)+o(132,184,80,14,'#c65f4b')+r(4,86,22,80,'#5b3a26',4)+r(236,84,22,60,'#dff3fa',3)};
 const WALL='#171022',GLASS='#8fd0ff',grid=[[['conservatory','office'],['kitchen','utility'],['lounge','garage']],[['bed1','bathroom'],['bed2','bed3'],['nursery','bed4']]];
 const HALL=60,FW=W*2+HALL+32,FH=H*3+32;
 function floor(cells,i){
  const rooms={},hx=8+W+8;let under=r(0,0,FW,FH,WALL,10)+'<g transform="translate('+hx+' 8)">'+boards('#5a4a78','#4b3d66',HALL,FH-16)+r(8,H+30,HALL-16,140,'#8c5a34')+Array.from({length:12},(_,k)=>r(8,H+30+k*12,HALL-16,2,'#5b3a26')).join('')+(i?plant(30,60,13):r(14,FH-46,32,22,'#c65f4b',3))+'</g>',over='';
  cells.forEach((row,y)=>row.forEach((id,x)=>{const X=x?hx+HALL+8:8,Y=8+y*(H+8);rooms[id]={b:[X,Y,W,H],s:'<g transform="translate('+X+' '+Y+')">'+art[id]()+'</g>'};
   over+=r(x?X-9:X+W-1,Y+H/2-24,10,48,'#a9794c',2)+r(x?FW-7:-1,Y+H/2-38,8,76,GLASS,2)}));
  over+=i?r(FW/2-22,-1,44,8,GLASS,2):r(FW/2-24,FH-8,48,10,'#a9794c',2);
  return {box:[0,0,FW,FH],under,over,rooms}}
 const house={floors:grid.map(floor)};
 const roomShape=(room,fill,extra='')=>room.p?'<path d="'+room.p+'" fill="'+fill+'" '+extra+'/>':r(...room.b,fill,2,extra);

 // ---- the front of the house, for the opening and closing screens ----
 // `own` is the drawing from a private home plan; it stands under the same night sky.
 function front(own){
  const win=(x,y,w,h,on)=>r(x-6,y-6,w+12,h+12,'#2a2036',4)+r(x,y,w,h,on?'#ffd27a':'#2c3a66',2)+r(x+w/2-2,y,4,h,'#2a2036')+r(x,y+h*.45,w,4,'#2a2036');
  const stars=Array.from({length:70},(_,i)=>c((i*i*37+i*379)%1920,(i*i*53+i*97)%540,1.5+i%3,'#fff','opacity="'+(.35+(i%5)/9)+'"')).join('');
  const tree=(x,k)=>'<g transform="translate('+x+' 900) scale('+k+')">'+r(-12,-150,24,160,'#1a1230')+c(0,-190,80,'#1f1a3c')+c(-55,-150,55,'#1b1636')+c(55,-150,58,'#1b1636')+'</g>';
  return '<svg class="pm-front" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="pmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#120b2e"/><stop offset=".7" stop-color="#3a2a63"/><stop offset="1" stop-color="#5a3f78"/></linearGradient><radialGradient id="pmMoon"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></radialGradient></defs>'
   +r(0,0,1920,1080,'url(#pmSky)')+stars+c(1600,210,240,'url(#pmMoon)')+c(1600,210,78,'#ffefc4')+c(1574,192,13,'#ecd7a0')+c(1622,236,18,'#ecd7a0')
   +(own||o(960,960,1300,150,'#1b1538')+tree(150,1.5)+tree(390,1)+tree(1800,1.55)+tree(1560,.95)
   +'<path d="M560 560L700 430H1220L1360 560z" fill="#2f2446"/><path d="M810 470L960 330L1110 470z" fill="#3b2d55"/>'+r(640,360,58,120,'#4a3448')+r(1222,360,58,120,'#4a3448')
   +r(590,560,740,350,'#6a4050')+r(830,470,260,440,'#7a4a56')+Array.from({length:21},(_,i)=>r(590,576+i*16,740,1.5,'#5a3444')).join('')
   +win(640,610,90,100,1)+win(640,770,90,100,1)+win(745,610,60,100,0)+win(745,770,60,100,1)+win(1190,610,90,100,0)+win(1190,770,90,100,1)+win(1115,610,60,100,1)+win(1115,770,60,100,0)+win(870,560,70,100,1)+win(980,560,70,100,1)
   +c(960,440,40,'#2a2036')+c(960,440,32,'#fff6e0')+'<path d="M960 440V414M960 440L953 420" stroke="#a5342c" stroke-width="5" stroke-linecap="round"/>'
   +r(896,730,128,180,'#2a2036',10)+r(906,742,108,168,'#a5342c',6)+r(918,756,84,60,'#ffd27a',6)+c(994,846,7,'#ffcf6b')+r(866,900,188,18,'#8c7a92')+r(842,916,236,18,'#a08ea6')
   +'<path d="M842 934H1078L1300 1080H620z" fill="#4a3f63"/>'+r(0,1010,1920,70,'#140e2c'))+'</svg>'}

 // ---- Inspector Éclair: an original vector portrait until finished art exists ----
 function inspector(){return '<svg viewBox="0 0 200 200" class="pm-eclair" role="img" aria-label="Inspector Éclair"><rect width="200" height="200" fill="#3a2a63"/><path d="M22 200c4-46 36-62 78-62s74 16 78 62z" fill="#b08a55"/><path d="M100 140l-30 10 22 50h16l22-50z" fill="#fff3dc"/><path d="M78 146l22 16 22-16-8 32H86z" fill="#a5342c"/><g fill="#fff3dc"><circle cx="92" cy="160" r="2.6"/><circle cx="106" cy="164" r="2.6"/><circle cx="99" cy="172" r="2.6"/></g><path d="M70 146l-26 12 20 42h14zM130 146l26 12-20 42h-14z" fill="#967344"/><ellipse cx="54" cy="98" rx="10" ry="14" fill="#e3a882"/><ellipse cx="146" cy="98" rx="10" ry="14" fill="#e3a882"/><path d="M56 72c0-10 88-10 88 0v30c0 30-22 46-44 46s-44-16-44-46z" fill="#f0bd97"/><path d="M52 76c-4 14-2 26 4 34l6-34zM148 76c4 14 2 26-4 34l-6-34z" fill="#c9c6d2"/><ellipse cx="100" cy="66" rx="78" ry="13" fill="#1d2440"/><path d="M52 64c0-34 18-48 48-42 30-6 48 8 48 42-20 8-76 8-96 0z" fill="#2b3560"/><path d="M51 58c24 9 74 9 98 0l1 9c-26 9-74 9-100 0z" fill="#ffcf6b"/><path d="M66 86q12-9 24-2M110 82q14-7 24 5" stroke="#c9c6d2" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="80" cy="97" r="4.5" fill="#2a1730"/><circle cx="120" cy="97" r="4.5" fill="#2a1730"/><path d="M100 98q12 16 0 20-10 0-9-6" fill="#e3a882"/><path d="M100 120c-8-8-22-8-30 2-6 7-16 7-20-2 0 16 16 22 28 16 8-4 16-6 22-10 6 4 14 6 22 10 12 6 28 0 28-16-4 9-14 9-20 2-8-10-22-10-30-2z" fill="#dcd9e4"/><path d="M90 138q10 6 20 0" stroke="#8a3f3a" stroke-width="4" fill="none" stroke-linecap="round"/></svg>'}
 const logo=()=>'<svg class="pm-lobby-logo papb-title-art" viewBox="0 0 420 150" role="img" aria-label="Midnight at Park Manor"><g font-family="\'PAPB Fredoka\',system-ui,sans-serif" font-weight="700" text-anchor="middle" paint-order="stroke fill" stroke-linejoin="round"><text x="210" y="82" font-size="86" fill="#ffcf6b" stroke="#4a2410" stroke-width="12">Midnight</text><text x="210" y="132" font-size="42" fill="#fff3dc" stroke="#1c1440" stroke-width="10">at Park Manor</text></g></svg>';
 // A home plan comes from the family's own computer, but it is still only allowed to be a drawing.
 const drawing=t=>typeof t==='string'&&!/<\s*(script|foreignObject|iframe|image|use|a)\b|\son\w+\s*=|javascript:|href/i.test(t);
 function usable(h){const ids=grid.flat(2);return (h?.front===undefined||drawing(h.front))&&Array.isArray(h?.floors)&&h.floors.length===2&&h.floors.every(f=>Array.isArray(f.box)&&f.box.length===4&&f.box.every(Number.isFinite)&&drawing(f.under)&&drawing(f.over)&&f.rooms&&Object.values(f.rooms).every(x=>Array.isArray(x.b)&&x.b.length===4&&x.b.every(Number.isFinite)&&drawing(x.s)&&(!x.p||/^[MLHVZz\d\s.,-]+$/.test(x.p))))&&ids.every(id=>h.floors.some(f=>f.rooms[id]))}
 const api={house,front,inspector,logo,roomShape,usable};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBManorHouse=api;
})(typeof globalThis==='object'?globalThis:this);
