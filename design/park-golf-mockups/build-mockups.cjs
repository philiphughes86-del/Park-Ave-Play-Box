// Park Golf mockup builder (20 Dec 2026). Writes HTML to /tmp/pg; screenshot with Playwright at 1920x1080, scale 2.
// Needs /tmp/pg/blobs.json made from avatars/blob-renderer.js (eight colours). Paths assume the repo at /home/user/Park-Ave-Play-Box.
const fs=require('fs');
const B=JSON.parse(fs.readFileSync('/tmp/pg/blobs.json'));
const blob=(c,s)=>B[c].replace(/width="64" height="64"/,`width="${s}" height="${s}"`);
const R='/home/user/Park-Ave-Play-Box/', F=R+'assets/fonts/';
const P=[{n:'Phil',c:'blue',hex:'#4f8ff0'},{n:'Mia',c:'pink',hex:'#ff7ab8'},{n:'Jo',c:'teal',hex:'#2fd0c4'},{n:'Sam',c:'green',hex:'#5fe08f'},{n:'Ann',c:'yellow',hex:'#ffd84a'},{n:'Avalie',c:'purple',hex:'#b18cff'}];
const head=(w,h,extra='')=>`<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${F}Fredoka.css"><link rel="stylesheet" href="${F}PlusJakartaSans.css"><link rel="stylesheet" href="${R}avatars/blob.css">
<script src="${R}games/golf/golf-physics.js"></script><script src="${R}games/golf/golf-courses.js"></script><script src="${R}games/golf/golf-render.js"></script>
<style>*{box-sizing:border-box;margin:0;padding:0}
body{width:${w}px;height:${h}px;overflow:hidden;position:relative;font-family:'PAPB PlusJakartaSans','Noto Color Emoji',sans-serif;color:#f6fff8;
 background:radial-gradient(ellipse at 50% 30%,#163a33 0%,#0c211e 55%,#07130f 100%)}
.fred{font-family:'PAPB Fredoka',sans-serif;font-weight:700}
.logo{font-family:'PAPB Fredoka',sans-serif;font-weight:700;line-height:.86;color:#fff;letter-spacing:1px;text-shadow:0 4px 0 #0b5d38,0 0 0 #000;
 -webkit-text-stroke:2px #0b5d38;transform:rotate(-4deg);display:inline-block;text-align:center}
.logo b{color:#7cff9c;font-weight:700;display:block}
.mock{position:absolute;right:20px;bottom:6px;font-size:14px;color:rgba(255,255,255,.28)}
${extra}</style></head><body>`;
const tvCss=`
.top{position:absolute;left:48px;right:48px;top:22px;height:92px;display:flex;align-items:center;gap:24px}
.top .logo{font-size:44px;width:190px}
.pill{border:3px solid #ffd43b;border-radius:999px;padding:14px 34px;font-weight:800;font-size:28px;letter-spacing:3px;text-transform:uppercase;background:rgba(0,0,0,.25)}
.pill small{color:#ffd43b;font-size:28px}
.timer{margin-left:auto;background:#e8434f;border-radius:22px;padding:12px 30px;font-size:44px;font-weight:900;min-width:180px;text-align:center;box-shadow:0 6px 0 rgba(0,0,0,.25)}
.timer span{display:block;font-size:15px;letter-spacing:3px;font-weight:800;opacity:.85;margin-bottom:-4px}
.whost{position:absolute;right:20px;top:10px;background:#ffd43b;color:#3a2a00;border-radius:12px;padding:6px 14px;font-weight:800;font-size:18px}
.field{position:absolute;left:48px;top:128px;width:1450px;height:816px;border-radius:26px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,.55),0 0 0 4px rgba(255,255,255,.08)}
.field canvas{width:1450px;height:816px;display:block}
.rail{position:absolute;left:1518px;top:128px;width:356px;height:816px;display:flex;flex-direction:column;gap:10px}
.row{flex:1;border-radius:20px;background:rgba(255,255,255,.06);display:flex;align-items:center;gap:12px;padding:8px 14px;border:3px solid transparent;position:relative}
.row .nm{font-size:26px;font-weight:800;line-height:1.05}
.row .st{font-size:17px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;margin-top:4px;opacity:.9}
.row .sc{margin-left:auto;text-align:right}
.row .sc b{font-size:40px;font-weight:900;display:block;line-height:1}
.row .sc i{font-style:normal;font-size:17px;font-weight:700;opacity:.75}
.row .pr{position:absolute;left:52px;top:6px;font-size:22px}
.cap{position:absolute;left:220px;right:220px;top:960px;height:96px;border-radius:24px;background:rgba(4,14,12,.85);border:2px solid rgba(255,255,255,.08);display:flex;align-items:center;gap:20px;padding:0 26px}
.cap .face{width:68px;height:68px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff7e0,#e8b77a);display:flex;align-items:center;justify-content:center;font-size:40px;flex:none;border:3px solid #ffd43b}
.cap .who{color:#ffd43b;font-weight:900;letter-spacing:3px;font-size:18px}
.cap .say{font-size:28px;font-weight:700;margin-top:2px}
.banner{position:absolute;left:50%;transform:translateX(-50%);padding:16px 40px;border-radius:22px;font-weight:900;font-size:34px;white-space:nowrap;box-shadow:0 10px 30px rgba(0,0,0,.5)}
`;
function rail(rows){return `<div class="rail">${rows.map(r=>{const p=P[r.i];return `<div class="row" style="${r.active?`border-color:${p.hex};background:${p.hex}22`:''}">${blob(p.c,66)}${r.prank?`<span class="pr">${r.prank}</span>`:''}<div><div class="nm">${p.n}</div><div class="st" style="color:${r.stc||'#cfe'}">${r.st}</div></div><div class="sc"><b>${r.strokes}</b><i>${r.tot}</i></div></div>`}).join('')}</div>`}
function cap(text,who='CLIVE'){return `<div class="cap"><div class="face">🧢</div><div><div class="who">${who}</div><div class="say">${text}</div></div></div>`}
function top(hole,theme,timer,label='AIM'){return `<div class="top"><div class="logo">PARK<b>GOLF</b></div><div class="pill">Hole ${hole} · ${theme} · <small>Par ${arguments[4]||3}</small></div>${timer?`<div class="timer"><span>${label}</span>${timer}</div>`:''}</div>`}
const fieldCanvas=`<div class="field"><canvas id="c" width="2900" height="1632"></canvas></div>`;
const S=2900/1600;
const js=body=>`<script>const G=ParkGolfPhysics,C=ParkGolfCourses,Rn=ParkGolfRender;const P=${JSON.stringify(P)};
const hole=id=>C.allHoles().find(h=>h.id===id);const g=document.getElementById('c').getContext('2d');${body}</script>`;
const files={};

// 1. Aim phase — The Kop, The Wall, second volley
files['tv-1-aim']=head(1920,1080,tvCss)+top('2 of 18','The Kop: The Wall','0:14','AIM',3)+fieldCanvas+
rail([{i:0,st:'Locked in ✓',stc:'#7cff9c',strokes:1,tot:'+1 total'},{i:1,st:'Aiming…',strokes:1,tot:'E total',active:1},{i:2,st:'Locked in ✓',stc:'#7cff9c',strokes:1,tot:'−1 total',prank:'🧊'},{i:3,st:'Aiming…',strokes:1,tot:'+2 total'},{i:4,st:'Holed · 1!',stc:'#ffd43b',strokes:'⛳',tot:'−2 total'},{i:5,st:'Aiming…',strokes:1,tot:'+1 total'}])+
cap('Ann has holed it! Everyone else, mind that wall. It moves, and it does not care.')+
js(`const h=hole('football-2');const pos=[[620,330],[760,610],[880,420],[540,520],null,[980,300]];
const balls=pos.map((p,i)=>p&&{x:p[0],y:p[1],colour:P[i].hex,label:P[i].n,shape:i===2?'cube':undefined,spin:.4}).filter(Boolean);
const aims=[[0,-.02,.78],[1,-.22,.55],[2,.05,.66],[3,-.05,.9],[5,.22,.6]].map(([i,a,pw])=>({ball:{x:pos[i][0],y:pos[i][1]},angle:Math.atan2(450-pos[i][1],1355-pos[i][0])+a,power:pw,colour:P[i].hex}));
Rn.draw(g,{hole:h,theme:C.themes.football,t:1.1,scale:${S},number:2,balls,aims});`)+`<div class="mock">Mockup · prototype renderer</div></body></html>`;

// 2. Volley in motion — Grand Prix, The Chicane (real simulation)
files['tv-2-volley']=head(1920,1080,tvCss)+top('8 of 18','Grand Prix: The Chicane','',null,3)+fieldCanvas+
rail([{i:0,st:'Rolling',strokes:1,tot:'+1 total'},{i:1,st:'Rolling',strokes:1,tot:'E total',prank:'🟥'},{i:2,st:'Rolling',strokes:1,tot:'−1 total'},{i:3,st:'Rolling',strokes:1,tot:'+2 total',prank:'🚚'},{i:4,st:'Rolling',strokes:1,tot:'−2 total'},{i:5,st:'Rolling',strokes:1,tot:'+1 total'}])+
cap('And they are away! Oh, Sam is driving a Monster Truck… and Mia’s tyres have gone square.')+
`<div class="banner" style="top:150px;background:#e10600">GO! GO! GO!</div>`+
js(`const h=hole('racing-2'),c=G.compileHole(h);const tees=G.teeSlots(h,6);
const mods=[{},{shape:'cube',frictionMul:2.1,restitutionMul:.6,captureMul:.75},{},{radiusMul:1.9,massMul:3.4,captureMul:.55},{},{}];
const balls=tees.map((p,i)=>({id:'p'+i,x:p.x,y:p.y,mods:mods[i]}));
const shots=[[-0.02,.62],[.05,.7],[-.08,.66],[.0,.74],[.1,.58],[-.12,.7]].map(([a,pw],i)=>({id:'p'+i,angle:a,power:pw}));
const r=G.simulateVolley(c,{clock:2,balls,items:[{kind:'barrier',x:640,y:250,angle:Math.PI/2,len:90,width:12}]},shots,{seed:5,fps:30});
const hit=r.events.find(e=>e.type==='ball'&&e.t>.6)||r.events.find(e=>e.type==='ball');const T=hit?Math.min(r.duration,hit.t+.12):.9;
let fi=r.frames.findIndex(f=>f[0]>=T);if(fi<0)fi=r.frames.length-1;const f=r.frames[fi];
const trails=balls.map((b,i)=>({colour:P[i].hex,pts:r.frames.slice(Math.max(0,fi-12),fi+1).map(fr=>fr[1][i]).filter(Boolean)}));
const bs=f[1].map((s,i)=>s&&{x:s[0],y:s[1],z:s[2],spin:s[3],colour:P[i].hex,r:9*(mods[i].radiusMul||1),shape:mods[i].shape}).filter(Boolean);
const bursts=[];if(hit){const i=+hit.ball.slice(1);const s=f[1][i];if(s)bursts.push({x:s[0]+10,y:s[1]-62,text:'BONK!'})}
Rn.draw(g,{hole:h,theme:C.themes.racing,t:2+T,scale:${S},number:2,balls:bs,trails,bursts,items:[{kind:'barrier',x:640,y:250,angle:Math.PI/2,len:90,width:12}]});
document.title=JSON.stringify({T,events:r.events.length,dur:r.duration});`)+`<div class="mock">Mockup · real physics frame</div></body></html>`;

// 3. Prank moment — Winter Wonderland, Santa's Workshop
files['tv-3-prank']=head(1920,1080,tvCss)+top('16 of 18','Winter Wonderland: Santa’s Workshop','0:09','AIM',3)+fieldCanvas+
rail([{i:0,st:'Aiming…',strokes:2,tot:'+3 total',active:1},{i:1,st:'Locked in ✓',stc:'#7cff9c',strokes:2,tot:'+1 total'},{i:2,st:'Giant Snowball!',stc:'#ff8f8f',strokes:2,tot:'−2 total',prank:'⛄'},{i:3,st:'Locked in ✓',stc:'#7cff9c',strokes:2,tot:'+4 total'},{i:4,st:'Aiming…',strokes:2,tot:'E total'},{i:5,st:'Holed · 2',stc:'#ffd43b',strokes:'⛳',tot:'+2 total'}])+
cap('Phil has thrown a Giant Snowball at Jo. That is a festive way to ruin someone’s Christmas.')+
`<div class="banner" style="top:150px;background:linear-gradient(90deg,#b3262e,#2f9e44);border:4px solid #fff">🎁 Phil played <span style="color:#ffe066">Giant Snowball</span> on Jo</div>`+
js(`const h=hole('christmas-4');const pos=[[430,520],[520,330],[600,450],[470,640],[1010,600],null];
const balls=pos.map((p,i)=>p&&{x:p[0],y:p[1],colour:P[i].hex,label:P[i].n,r:i===2?17:9}).filter(Boolean);
const aims=[[0,.02,.7],[4,-.1,.4]].map(([i,a,pw])=>({ball:{x:pos[i][0],y:pos[i][1]},angle:Math.atan2(450-pos[i][1],1320-pos[i][0])+a,power:pw,colour:P[i].hex}));
Rn.draw(g,{hole:h,theme:C.themes.christmas,t:.35,scale:${S},number:4,balls,aims,items:[{kind:'barrier',x:1140,y:450,angle:Math.PI/2,len:90,width:12}]});`)+`<div class="mock">Mockup · prototype renderer</div></body></html>`;

// 4. Hole intro
files['tv-4-hole-intro']=head(1920,1080,tvCss+`
.icard{flex:1;border-radius:26px;background:linear-gradient(180deg,#1b3a5c,#0e2238);border:4px solid #fff;padding:30px 28px;display:flex;flex-direction:column}
.icard .num{font-size:150px;line-height:.85;color:#ffd43b}.icard .nm{font-size:58px;line-height:1;margin-top:8px}.icard .meta{font-size:26px;font-weight:800;opacity:.9;margin-top:10px;letter-spacing:1px}
.tips{display:flex;flex-direction:column;gap:12px;margin-top:26px}.tips span{background:rgba(255,255,255,.1);border-radius:16px;padding:12px 16px;font-size:22px;font-weight:700}
.lead{margin-top:auto;display:flex;align-items:center;gap:10px;font-size:24px}
`)+top('18 of 18','Winter Wonderland','',null,3)+fieldCanvas+
`<div class="rail"><div class="icard"><div class="fred num">18</div><div class="fred nm">Sleigh Ride</div><div class="meta">Par 3 · Final hole</div><div class="tips"><span>⛷️ Ski jump clears the river</span><span>🌊 River: back to your spot, +1</span><span>🌉 Or play safe over the bridge</span><span>🎁 Mystery box on the bridge</span></div><div class="lead">${blob('yellow',44)}<b>Ann leads on −3</b></div></div></div>`+
cap('The final hole. One ski jump, one icy river, and one very nervous Ann.')+
js(`const h=hole('christmas-6');const tees=G.teeSlots(h,6);Rn.draw(g,{hole:h,theme:C.themes.christmas,t:0,scale:${S},number:18,balls:tees.map((p,i)=>({x:p.x,y:p.y,colour:P[i].hex}))});
g.save();g.scale(${S},${S});g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=5;g.setLineDash([4,14]);g.lineCap='round';g.beginPath();g.moveTo(260,450);g.quadraticCurveTo(450,640,595,620);g.quadraticCurveTo(900,560,1080,600);g.quadraticCurveTo(1260,640,1370,640);g.stroke();g.restore();`)+`<div class="mock">Mockup · camera holds the whole hole, a dotted fly-through shows the line</div></body></html>`;

// 5. Scorecard after a hole
const card=[['Ann',4,[2,3,2,1,3,4],-2],['Jo',2,[3,2,3,2,2,4],-1],['Mia',1,[3,3,3,2,2,4],0],['Avalie',5,[2,4,3,2,3,4],1],['Phil',0,[3,3,3,2,4,4],2],['Sam',3,[3,4,3,3,3,5],4]];
files['tv-5-scorecard']=head(1920,1080,tvCss+`
.sheet{position:absolute;left:150px;right:150px;top:150px;bottom:150px;border-radius:30px;background:#fbfaf3;color:#173326;padding:34px 44px;box-shadow:0 20px 60px rgba(0,0,0,.6)}
.sheet h2{font-size:46px;display:flex;align-items:center;gap:20px}.sheet h2 small{font-size:24px;color:#2f8f5b;font-family:'PAPB PlusJakartaSans';font-weight:800;letter-spacing:3px}
table{width:100%;border-collapse:separate;border-spacing:0 8px;margin-top:14px;font-size:28px;font-weight:800}
th{font-size:18px;letter-spacing:2px;color:#5d7a6b;text-align:center;padding:4px}
td{text-align:center;padding:8px;background:#eef4ea}td:first-child{text-align:left;border-radius:16px 0 0 16px;display:flex;align-items:center;gap:12px}td:last-child{border-radius:0 16px 16px 0}
.bird{background:#ffe066!important;border-radius:50%}.ace{background:#ff6b6b!important;color:#fff;border-radius:50%}.bog{color:#a33}
.cash{color:#0b7a43}
`)+top('6 of 18','Scorecard · The Kop complete','',null,17)+
`<div class="whost">Waiting for Host</div><div class="sheet"><h2 class="fred">The Kop scorecard <small>HOLES 1–6 · PAR 17</small></h2><table><tr><th></th>${[1,2,3,4,5,6].map(n=>`<th>${n}<br>PAR ${[2,3,3,2,3,4][n-1]}</th>`).join('')}<th>TOTAL</th><th>CASH SO FAR</th></tr>
${card.map(([n,ci,sc,tot],r)=>`<tr><td>${blob(P[ci].c,48)}${n}</td>${sc.map((s,k)=>{const par=[2,3,3,2,3,4][k];return `<td><span class="${s===1?'ace':s<par?'bird':s>par?'bog':''}" style="display:inline-block;width:46px;line-height:46px">${s}</span></td>`}).join('')}<td>${tot>0?'+'+tot:tot===0?'E':tot}</td><td class="cash">${['£205','£160','£120','£95','£60','£40'][r]}</td></tr>`).join('')}</table></div>`+
cap('Ann leads at the Kop End with a hole-in-one on the fourth. Lovely stuff. On to the Grand Prix.')+`<div class="mock">Mockup</div></body></html>`;

// 6. Course select (host setup)
files['tv-6-course-select']=head(1920,1080,tvCss+`
.title{position:absolute;left:0;right:0;top:44px;text-align:center}.title .logo{font-size:96px}
.sub{position:absolute;left:0;right:0;top:250px;text-align:center;font-size:30px;font-weight:700;opacity:.9}
.themes{position:absolute;left:90px;right:90px;top:320px;display:flex;gap:40px}
.th{flex:1;border-radius:28px;overflow:hidden;background:rgba(255,255,255,.07);border:4px solid rgba(255,255,255,.12)}
.th.sel{border-color:#ffd43b;box-shadow:0 0 0 6px rgba(255,212,59,.25)}
.th canvas{width:100%;display:block;aspect-ratio:16/9}
.th .lbl{padding:18px 24px}.th .lbl b{font-size:38px;display:block}.th .lbl span{font-size:22px;opacity:.85}
.opts{position:absolute;left:90px;right:90px;top:830px;display:flex;gap:24px;justify-content:center}
.opt{border-radius:20px;padding:18px 30px;background:rgba(255,255,255,.08);font-size:26px;font-weight:800;text-align:center;min-width:250px;border:3px solid transparent}
.opt small{display:block;font-size:18px;font-weight:700;opacity:.75;margin-top:4px}.opt.on{border-color:#7cff9c;background:rgba(124,255,156,.15)}
`)+`<div class="title"><div class="logo">PARK<b>GOLF</b></div></div><div class="sub">Pick a course on the host phone · everyone plays every shot at once</div>
<div class="themes">${[['football','The Kop','Moving defenders, a goalkeeper and the Kop terrace'],['racing','Grand Prix','Chicanes, DRS boosts, a tunnel and a jump'],['christmas','Winter Wonderland','Ice, snowmen, a windmill and a chimney']].map(([id,n,d],i)=>`<div class="th ${i===0?'sel':''}"><canvas id="t${i}" width="1100" height="619"></canvas><div class="lbl"><b class="fred">${n}</b><span>${d}</span></div></div>`).join('')}</div>
<div class="opts"><div class="opt">Quick 6<small>one theme · ~10 min</small></div><div class="opt on">Classic 9<small>3 holes per theme · ~15 min</small></div><div class="opt">Full 18<small>all themes · ~30 min</small></div><div class="opt on">Pranks: Normal<small>Off · Normal · Chaos</small></div></div>
<div class="whost">Waiting for Host</div>
<script>const C=ParkGolfCourses,Rn=ParkGolfRender;[['football',5],['racing',5],['christmas',3]].forEach(([id,k],i)=>{const h=C.themes[id].holes[k];const g=document.getElementById('t'+i).getContext('2d');Rn.draw(g,{hole:h,theme:C.themes[id],t:.6,scale:1100/1600})})</script><div class="mock">Mockup</div></body></html>`;

// ---- phones ----
const phoneCss=`
body{display:flex;gap:44px;padding:40px 44px 70px;background:#0a1512}
.ph{width:390px;height:844px;border-radius:44px;overflow:hidden;position:relative;background:linear-gradient(180deg,#123b2e,#0b231c);box-shadow:0 0 0 10px #1d2a26,0 20px 50px rgba(0,0,0,.6);display:flex;flex-direction:column;padding:16px 16px 18px}
.cap2{position:absolute;bottom:22px;font-size:22px;font-weight:700;color:#cfe;width:390px;text-align:center}
.hd{display:flex;align-items:center;gap:10px;font-weight:800;font-size:19px}.hd .r{margin-left:auto;font-size:15px;opacity:.8;text-align:right}
.band{margin-top:10px;border:2px solid #ffd43b;border-radius:14px;padding:10px 14px;display:flex;justify-content:space-between;font-weight:800;letter-spacing:2px;font-size:14px}
.band b{font-size:20px;letter-spacing:0}
.mini{margin-top:10px;border-radius:14px;overflow:hidden;box-shadow:0 0 0 2px rgba(255,255,255,.12)}
.mini canvas{width:358px;height:201px;display:block}
.pad{margin-top:12px;flex:1;border-radius:22px;background:radial-gradient(circle at 50% 50%,rgba(255,255,255,.10),rgba(255,255,255,.03));position:relative;overflow:hidden;border:2px dashed rgba(255,255,255,.18)}
.btn{border-radius:18px;padding:16px;text-align:center;font-weight:900;font-size:22px}
.go{background:#ffd43b;color:#3a2a00;box-shadow:0 5px 0 #b38f00}
.sec{background:rgba(255,255,255,.1)}
.row2{display:flex;gap:10px;margin-top:10px}.row2 .btn{flex:1;font-size:18px;padding:12px}
.react{display:flex;gap:8px;margin-top:10px}.react div{flex:1;height:52px;border-radius:14px;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-size:26px}
.pcard{margin:16px auto 0;width:250px;border-radius:24px;background:#fff9ef;color:#2b1a1a;overflow:hidden;box-shadow:0 14px 30px rgba(0,0,0,.45);transform:rotate(-3deg)}
.pcard .t{background:linear-gradient(90deg,#b3262e,#2f9e44);color:#fff;font-weight:900;letter-spacing:3px;text-align:center;padding:8px;font-size:14px}
.pcard .art{font-size:92px;text-align:center;padding:10px 0 0}.pcard .n{font-family:'PAPB Fredoka';font-weight:700;font-size:32px;text-align:center}
.pcard .d{font-size:16px;font-weight:700;text-align:center;padding:6px 18px 18px;color:#5a4040}
.tg{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px}.tg div{border-radius:16px;background:rgba(255,255,255,.08);padding:8px;display:flex;align-items:center;gap:8px;font-weight:800;font-size:18px;border:3px solid transparent}
.tg .on{border-color:#ffd43b;background:rgba(255,212,59,.15)}
.big{font-size:44px;text-align:center;line-height:1.05;margin-top:16px}
.sl{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.06);border-radius:14px;padding:6px 12px;margin-top:8px;font-weight:800;font-size:18px}
.sl b{margin-left:auto}
`;
const ph=(i,inner,label)=>`<div><div class="ph">${inner}</div><div class="cap2">${label}</div></div>`;
const hd=(i,right)=>`<div class="hd">${blob(P[i].c,40)}<span>${P[i].n}</span><span class="r">${right}</span></div>`;
files['phones']=head(4*390+5*44+40,844+130,phoneCss)+
ph(1,hd(1,'Hole 2 · Stroke 2<br>E total')+`<div class="band">YOUR SHOT · PULL BACK TO AIM <b>0:14</b></div><div class="mini"><canvas id="m1" width="716" height="402"></canvas></div>
<div class="pad"><svg width="354" height="290" viewBox="0 0 354 290" style="position:absolute;left:0;top:0">
<defs><marker id="ah" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#ff7ab8"/></marker></defs>
<circle cx="177" cy="150" r="96" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="16"/>
<path d="M177 150 m0 -96 a96 96 0 1 1 -79 151" fill="none" stroke="#ff7ab8" stroke-width="16" stroke-linecap="round"/>
<line x1="177" y1="150" x2="96" y2="214" stroke="rgba(255,255,255,.55)" stroke-width="5" stroke-dasharray="3 10" stroke-linecap="round"/>
<circle cx="96" cy="214" r="22" fill="rgba(255,255,255,.2)" stroke="#fff" stroke-width="3"/>
<line x1="177" y1="150" x2="262" y2="83" stroke="#ff7ab8" stroke-width="8" stroke-linecap="round" marker-end="url(#ah)"/>
<circle cx="177" cy="150" r="20" fill="#fff" stroke="#ff7ab8" stroke-width="7"/>
<text x="177" y="276" text-anchor="middle" fill="#fff" font-size="20" font-weight="800">Power 72%</text></svg></div>
<div class="row2"><div class="btn sec">◀ 1°</div><div class="btn sec" style="flex:1.6">🎁 Beach Ball</div><div class="btn sec">1° ▶</div></div><div class="btn go" style="margin-top:10px">Lock in shot</div>`,'1 · Aim: drag back like a slingshot')+
ph(0,hd(0,'Hole 16 · Stroke 2<br>+3 total')+`<div class="band" style="border-color:#7cff9c">MYSTERY BOX! <b>🎁</b></div>
<div class="pcard"><div class="t">PRANK</div><div class="art">⛄</div><div class="n">Giant Snowball</div><div class="d">Turn a rival’s ball into a huge, heavy snowball for 2 shots. Hard to sink, great for barging.</div></div>
<div style="margin-top:18px;font-weight:800;letter-spacing:2px;font-size:14px;opacity:.8">CHOOSE WHO GETS IT</div>
<div class="tg">${[1,2,3,4].map(k=>`<div class="${k===2?'on':''}">${blob(P[k].c,38)}${P[k].n}</div>`).join('')}</div>
<div style="flex:1"></div><div class="row2"><div class="btn sec">Keep for later</div></div><div class="btn go" style="margin-top:10px">Throw it at Jo</div>`,'2 · Prank: pick a rival')+
ph(3,hd(3,'Hole 8 · Stroke 1<br>+2 total')+`<div class="band" style="border-color:#7cff9c;color:#7cff9c">LOCKED IN ✓ <b style="color:#fff">WATCH THE TV</b></div><div class="mini"><canvas id="m3" width="716" height="402"></canvas></div>
<div class="big fred">📺<br>Eyes on<br>the TV!</div><div style="text-align:center;opacity:.8;font-weight:700;margin-top:6px">You’re a Monster Truck this shot 🚚</div>
<div style="flex:1"></div><div class="react">${['😂','😱','😈','🎉'].map(e=>`<div>${e}</div>`).join('')}</div><div class="react">${['👏','🙈','🔥','⛳'].map(e=>`<div>${e}</div>`).join('')}</div>`,'3 · Waiting: watch and react')+
ph(4,hd(4,'Hole 4 · Penalty!<br>Par 2')+`<div class="band" style="border-color:#ff6b6b">HOLE COMPLETE <b>🏆</b></div>
<div class="big fred" style="color:#ffd43b">HOLE IN ONE!</div><div style="text-align:center;font-weight:800;font-size:22px;margin-top:4px">+£40 hole win · +£50 ace bonus</div>
<div style="margin-top:16px;font-weight:800;letter-spacing:2px;font-size:14px;opacity:.8">THIS HOLE</div>
${[[4,'1 · Ace'],[2,'2 · Par'],[1,'3 · Bogey'],[0,'3 · Bogey'],[5,'4 · +2'],[3,'4 · +2']].map(([k,s])=>`<div class="sl">${blob(P[k].c,34)}${P[k].n}<b>${s}</b></div>`).join('')}
<div style="flex:1"></div><div style="text-align:center;font-weight:800;opacity:.85">Total −3 · 1st place</div>`,'4 · Hole result')+
`<script>const C=ParkGolfCourses,Rn=ParkGolfRender;const P=${JSON.stringify(P)};
(function(){const h=C.allHoles().find(h=>h.id==='football-2');const g=document.getElementById('m1').getContext('2d');Rn.draw(g,{hole:h,theme:C.themes.football,t:1,scale:716/1600,balls:[{x:760,y:610,colour:P[1].hex,r:14},{x:620,y:330,colour:'rgba(255,255,255,.6)',glow:false},{x:880,y:420,colour:'rgba(255,255,255,.6)',glow:false}],aims:[{ball:{x:760,y:610},angle:-0.68,power:.72,colour:P[1].hex}]})})();
(function(){const h=C.allHoles().find(h=>h.id==='racing-2');const g=document.getElementById('m3').getContext('2d');Rn.draw(g,{hole:h,theme:C.themes.racing,t:1,scale:716/1600,balls:[{x:520,y:300,colour:P[3].hex,r:17},{x:460,y:340,colour:P[0].hex},{x:600,y:260,colour:P[1].hex,shape:'cube'}]})})();
</script><div class="mock">Mockup · 390 × 844 phones</div></body></html>`;

for(const[k,v]of Object.entries(files))fs.writeFileSync('/tmp/pg/'+k+'.html',v);
console.log(Object.keys(files).join(' '));
