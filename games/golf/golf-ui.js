'use strict';
// Park Golf 0.1 screens. The server owns the game and the physics; this file only draws.
// TV: a 1920 × 1080 stage scaled to fit, a persistent canvas that replays each volley's keyframes at 60 fps,
// live aim arrows, player rail and Clive's captions. Phone: slingshot pad, mini map, cards, ready-up.
// sync() keeps the DOM between polls so an animation or a drag in progress is never torn down.
(function(root){
 const R=root.ParkGolfRender,C=root.ParkGolfCourses,G=root.ParkGolfPhysics;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=p=>'£'+(Math.round(p)/100).toLocaleString('en-GB',{minimumFractionDigits:Math.round(p)%100===0?0:2,maximumFractionDigits:2});
 const toPar=n=>n===0?'E':n>0?'+'+n:String(n);
 const TAU=Math.PI*2;
 const ICON={cube:'🟥',bigBall:'🏐',tinyBall:'⚪',iceBall:'🧊',glueBall:'🟤',wonky:'〰️',shrinkCup:'🎯',reverse:'🔄',fog:'🌫️',barrier:'🧱',puddle:'💧',power:'⚡',freeShot:'🎟️',noPenalty:'🛟',bigCup:'🕳️',ghost:'👻',magnet:'🧲',bouncy:'🏀',shield:'🛡️',shockwave:'🌊'};
 const BLURB={cube:'Their ball turns square for 2 shots: it tumbles off line and is hard to sink.',bigBall:'Their ball becomes huge and heavy for 2 shots: great for barging, hard to sink.',tinyBall:'Their ball shrinks for 2 shots: it bounces wildly and is harder to sink.',iceBall:'Hits every rival: their next shot rolls and rolls.',glueBall:'Their next shot stops short.',wonky:'Their next shot snakes from side to side.',shrinkCup:'Their cup shrinks for 2 shots.',reverse:'Hits every rival: their phone aim is mirrored for a shot.',fog:'Hits every rival: they aim blind for a shot, with no arrow on their phone or the TV.',barrier:'Drop a wall between their ball and the cup for 3 shots.',puddle:'Drop a slippery puddle in their path for 3 shots.',
  power:'Double power on your next shot.',freeShot:'Your next shot does not count as a stroke.',noPenalty:'Water costs you no stroke for your next 3 shots.',bigCup:'Your cup is much bigger for 2 shots.',ghost:'Your next shot passes through bumpers, moving obstacles, other balls and dropped walls. The course edges still stop it.',magnet:'The cup pulls your next shot in from close by.',bouncy:'Extra bouncy walls and balls on your next shot.',shield:'Blocks the next prank aimed at you.',shockwave:'Hits every rival: knocks their balls off line.'};
 // What each card does, for the TV banner, so the whole room knows what just happened (Phil, 21 December)
 const TVFX={cube:'Square ball for 2 shots: it tumbles off line',bigBall:'Huge, heavy ball for 2 shots: hard to sink',tinyBall:'Tiny ball for 2 shots: bounces wildly, hard to sink',iceBall:'Next shot rolls and rolls',glueBall:'Next shot stops short',wonky:'Next shot snakes from side to side',shrinkCup:'Their cup shrinks for 2 shots',reverse:'Phone aim mirrored for a shot',fog:'Aiming blind for a shot: no arrow',barrier:'A wall drops in their way for 3 shots',puddle:'A slippery puddle in their path for 3 shots',
  power:'Double power on the next shot',freeShot:'The next shot does not count',noPenalty:'Water costs no stroke for 3 shots',bigCup:'A much bigger cup for 2 shots',ghost:'Next shot passes through obstacles, not the edges',magnet:'The cup pulls the next shot in',bouncy:'Extra bouncy on the next shot',shield:'Blocks the next prank aimed at them',shockwave:'Every rival ball knocked off line'};
 const L={}; // per-device local state
 // Optional art from the asset pack (assets/golf/); every image falls back to the drawn version when missing.
 const ART=(file,cls,fallback)=>'<img class="'+cls+'" src="/assets/golf/'+file+'" alt="" draggable="false" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>'+fallback+'</span>';
 const LOGO=big=>'<span class="pg-logo-wrap'+(big?' big':'')+'">'+ART('logo.png','pg-logo-art','<span class="pg-logo'+(big?' big':'')+'">PARK<b>GOLF</b></span>')+'</span>';
 const theme=id=>C.themes[id]||C.themes[C.order[0]];
 // Decode each backdrop once per TV session. A missing image retains the original scenery.
 const courseBackdrops=new Map();
 function courseBackdrop(id){if(!C.order.includes(id))return null;if(!courseBackdrops.has(id)){const img=new Image();courseBackdrops.set(id,img);img.src='/assets/golf/course-'+id+'.webp';}const img=courseBackdrops.get(id);return img.complete&&img.naturalWidth>0?img:null;}
 function preloadCourseBackdrops(){C.order.forEach(courseBackdrop);}
 // Round the actual wardrobe SVG, not a ring behind the old jelly shape. Cache each texture
 // once per profile; animated patterns rotate/flow independently of the face, even on canvas.
 function roundBloobieSvg(markup){
  const m=String(markup||'').match(/<svg[\s\S]*<\/svg>/);if(!m)return null;
  const doc=new DOMParser().parseFromString(m[0],'image/svg+xml'),svg=doc.documentElement;
  const body=svg.querySelector('.papb-body'),layer=body?.querySelector('.papb-pattern-layer'),old=svg.querySelector('clipPath path')?.getAttribute('d');
  if(!body||!layer||!old)return null;
  const circle='M50 9 A41 41 0 1 1 50 91 A41 41 0 1 1 50 9Z';
  for(const path of svg.querySelectorAll('path[d]'))if(path.getAttribute('d')===old)path.setAttribute('d',circle);
  for(const child of [...svg.children])if(child!==body&&child.localName!=='defs')child.remove();
  for(const node of body.querySelectorAll('[class*="papb-react"],.papb-bot-pattern'))node.remove();
  const face=body.querySelector('.papb-face');if(face)face.setAttribute('transform','translate(2 8) translate(48 42) scale(1.35) translate(-48 -42)');
  svg.setAttribute('viewBox','-5 -5 110 110');svg.setAttribute('width','128');svg.setAttribute('height','128');
  svg.setAttribute('class','');svg.removeAttribute('data-bloobie-bot');
  const animated=!!layer.querySelector('[class*="papb-spark"],[class*="papb-flow"],[class*="papb-spiral"],[class*="papb-shimmer"],[class*="papb-electric"],[class*="papb-lava"],[class*="papb-pulse"],[class*="papb-water"],[class*="papb-twinkle"],[style*="animation-delay"],[class*="papb-tide"],[class*="papb-kaleidoscope"]');
  const serial=x=>new XMLSerializer().serializeToString(x);
  if(!animated)return {full:serial(svg)};
  const make=mode=>{const copy=svg.cloneNode(true),b=copy.querySelector('.papb-body'),p=b.querySelector('.papb-pattern-layer'),kids=[...b.children],at=kids.indexOf(p);
   kids.forEach((n,i)=>{if(mode==='base'&&i>=at||mode==='pattern'&&i!==at||mode==='front'&&i<=at)n.remove()});return serial(copy)};
  return {full:serial(svg),base:make('base'),pattern:make('pattern'),front:make('front')};
 }
 function bloobImg(p){
  if(!L.avatar||!p)return null;L.bloob=L.bloob||{};
  const key=p.id+'|'+(p.avatar||'')+'|'+JSON.stringify(p.bloobie||null),hit=L.bloob[p.id];
  const ready=img=>img?.complete&&img.naturalWidth;
  if(hit&&hit.key===key)return ready(hit.full)?{full:hit.full,...(ready(hit.base)&&ready(hit.pattern)&&ready(hit.front)?{base:hit.base,pattern:hit.pattern,front:hit.front}:{})}:null;
  let layers=null;try{layers=roundBloobieSvg(L.avatar({...p,bot:false}))}catch{}if(!layers)return null;
  const asset={key};for(const [k,xml] of Object.entries(layers)){const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(xml);asset[k]=img}
  L.bloob[p.id]=asset;return null;
 }
 function drawLook(cv,p,t=0){if(!cv||!p)return;const g=cv.getContext('2d'),W=cv.width,H=cv.height;g.clearRect(0,0,W,H);g.save();g.scale(W/220,H/120);
  const pts=[];for(let i=0;i<22;i++)pts.push([26+i*5.5,62+Math.sin(i/3.2-t*3)*8]);R.trail(g,pts,p.colour,null,t);
  R.ball(g,{x:164,y:62,r:27,colour:p.colour,spin:t*2,img:bloobImg(p),time:t});g.restore()}
 const holeOf=id=>C.allHoles().find(h=>h.id===id);

 // ------------------------------------------------------------------ sound (TV only, synthesised)
 let ac=null;
 function audio(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();return ac}catch{return null}}
 function tone(kind,power=.5){const a=audio();if(!a||a.state!=='running')return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);
  const v=Math.min(.22,.05+power*.18);
  const set={wall:['triangle',420,160,.07],ball:['square',900,500,.05],bumper:['sine',300,700,.14],mover:['triangle',220,120,.08],barrier:['triangle',260,140,.08],holed:['sine',660,990,.25],lip:['triangle',700,350,.12],water:['sawtooth',200,60,.3],box:['sine',880,1320,.2],jump:['sine',300,600,.18],land:['triangle',160,90,.08],tumble:['square',300,240,.03],putt:['triangle',520,300,.06],go:['sine',520,780,.18],tick:['square',1200,1200,.03]}[kind];if(!set)return;
  o.type=set[0];o.frequency.setValueAtTime(set[1],t);o.frequency.exponentialRampToValueAtTime(set[2],t+set[3]);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+set[3]+.04);o.start(t);o.stop(t+set[3]+.06)}

 // ------------------------------------------------------------------ shared drawing helpers
 function ballsAt(m,t){
  // positions for every visible ball at playback time t (seconds since volley start) or the resting state
  const g=m.golf,v=g.volley,out=[];const byId={};
  if(v&&v.frames){const fr=v.frames;let i=fr.findIndex(f=>f[0]>=t);if(i<0)i=fr.length-1;const a=fr[Math.max(0,i-1)],b=fr[i],k=b[0]>a[0]?Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]))):1;
   v.ids.forEach((id,j)=>{const p=a[1][j],q=b[1][j];if(!p||!q){byId[id]=null;return}byId[id]={x:p[0]+(q[0]-p[0])*k,y:p[1]+(q[1]-p[1])*k,z:p[2]+(q[2]-p[2])*k,spin:p[3]+(q[3]-p[3])*k}})}
  for(const p of g.players){if(p.holed||p.picked)continue;let pos;if(p.id in byId)pos=byId[p.id];else if(p.x!=null)pos={x:p.x,y:p.y,z:0,spin:p.spin||0};else continue;if(!pos)continue;
   const sh=v?.shapes?.[p.id]||p.shape||{},fx=v?.fx?.[p.id]||Object.keys(p.effects||{});out.push({id:p.id,x:pos.x,y:pos.y,z:pos.z||0,spin:pos.spin||0,r:sh.r||9,shape:sh.shape,colour:p.colour,pattern:p.pattern,img:bloobImg(p),time:(m.golf.epoch/1000+t),label:p.name,badge:fx.length?fx.slice(0,2).map(k=>ICON[k]||'').join('')+(fx.length>2?'+'+(fx.length-2):''):'',glow:(m.phase==='aim'&&p.aiming)||(m.phase==='roll'&&v?.shooters.includes(p.id))})}
  return out;
 }
 function trailsAt(m,t){const v=m.golf.volley;if(!v?.frames)return [];const out=[];const fr=v.frames.filter(f=>f[0]<=t&&f[0]>=t-.7);
  v.ids.forEach((id,j)=>{const p=m.golf.players.find(x=>x.id===id);const pts=fr.map(f=>f[1][j]).filter(Boolean).map(q=>[q[0],q[1]]);if(pts.length>1)out.push({colour:p.colour,style:null,pts:pts.slice(-Math.ceil(pts.length*5/7))})});return out}
 function burstsAt(m,t){const v=m.golf.volley;if(!v?.events)return [];const out=[];const pos=ballsAt(m,t);
  for(const e of v.events){if(t<e.t||t-e.t>.45)continue;const b=pos.find(x=>x.id===e.ball);
   if(e.type==='ball'&&b)out.push({x:b.x+8,y:b.y-48,text:'BONK!'});
   else if(e.type==='holed'){const h=holeOf(m.golf.holeId);out.push({x:h.cup.x,y:h.cup.y-58,text:'IN!',colour:'#7cff9c'})}
   else if(e.type==='water'||e.type==='out')out.push({x:(b?.x)||800,y:((b?.y)||450)-40,text:'SPLASH',colour:'#74c0fc'})
   else if(e.type==='box'&&b)out.push({x:b.x,y:b.y-48,text:'?!',colour:'#ffd43b'})}
  return out}

 // ------------------------------------------------------------------ TV
 function tvSkeleton(el){
  el.innerHTML='<div class="pg-tv"><div class="pg-canvas"><div class="pg-top">'+LOGO()+'<div class="pg-pill" data-pg-pill></div><div class="pg-timer" data-pg-timer hidden><span>AIM</span><b>0:20</b></div></div>'+
   '<div class="pg-field"><canvas data-pg-canvas></canvas><div class="pg-banner" data-pg-banner hidden></div><div class="pg-overlay" data-pg-overlay hidden></div></div>'+
   '<div class="pg-rail" data-pg-rail></div><div class="pg-cap" data-pg-cap><div class="pg-face">'+ART('clive-avatar.png','pg-face-art','🧢')+'</div><div><div class="pg-who">CLIVE</div><div class="pg-say" data-pg-say>Quiet on the sofa, please.</div></div></div>'+
   '<div class="pg-whost" data-pg-whost hidden>Waiting for Host</div><div class="pg-paused" data-pg-paused hidden>Paused</div></div></div>';
 }
 function fitTV(el){const c=el.querySelector('.pg-canvas');if(!c)return;const k=Math.min(innerWidth/1920,innerHeight/1080);c.style.transform='translate(-50%,-50%) scale('+k+')';return k}
 function effectBadges(p,g){
  const names=theme(g.theme).prankNames||{};
  return Object.entries(p.effects||{}).filter(([,n])=>n>0).map(([k,n])=>'<span class="pg-effect '+(G.PRANKS[k]?.target==='self'?'good':'bad')+'" title="'+esc((names[k]||k)+' · '+n+' remaining')+'" aria-label="'+esc((names[k]||k)+' · '+n+' remaining')+'">'+(ICON[k]||'•')+(n>1?'<sup>'+n+'</sup>':'')+'</span>').join('');
 }
 function tvRow(p,g,m){
  const shot=m.phase==='roll'&&g.volley?.shooters.includes(p.id);
  const st=m.phase==='aim'&&p.aiming?(p.locked?'<span class="ok">Locked in ✓</span>':g.turn===p.id?'<span class="go">Your shot</span>':'Aiming…'):p.holed?'<span class="gold">Holed · '+p.strokes+'</span>':p.picked?'Picked up':m.phase==='holeDone'?(p.ready?'<span class="ok">Ready ✓</span>':'Not ready'):shot?'<span class="go">Taking shot</span>':m.phase==='roll'?'Waiting':m.phase==='cards'&&!p.cardPass?'<span class="go">Card time…</span>':g.turn&&m.phase==='aim'?'Waiting':'';
  const fx=effectBadges(p,g)+(p.hasCard?'<span class="pg-effect held" title="Card held">🎁</span>':'');
  return '<div class="pg-rn"><b>'+esc(p.name)+'</b><small>'+st+'</small>'+(fx?'<div class="pg-fx">'+fx+'</div>':'')+'</div><div class="pg-sc"><b>'+(p.holed?'⛳':p.picked?'—':p.strokes)+'</b><i>'+toPar(p.toPar)+' overall</i></div>';
 }
 function tvOverlay(m,g){
  const ph=m.phase,h=holeOf(g.holeId),th=h?theme(h.theme):null;
  if(ph==='intro')return '<div class="pg-card pg-hero">'+LOGO(true)+'<p>Everyone putts. Nobody waits.</p><div class="pg-chips"><span>'+(m.settings.mode==='turns'?'Turns · last hole winner first':'Together · everyone shoots at once')+'</span><span>'+g.holeCount+' holes</span><span>Pranks '+(m.settings.pranks?'on':'off')+'</span></div></div>';
  if(ph==='locker')return '<div class="pg-card pg-locker"><small>MEET YOUR GOLFERS</small><h2>Your Bloobie is your ball</h2><div class="pg-lockers">'+g.players.map(p=>'<div class="pg-lockcard'+(p.lockerReady?' ready':'')+'" style="--pc:'+p.colour+'"><canvas data-pg-look="'+esc(p.id)+'" width="330" height="180"></canvas><b>'+esc(p.name)+'</b><span>'+(p.lockerReady?'Ready ✓':'Getting ready…')+'</span></div>').join('')+'</div><p class="pg-count">Teeing off in <b data-pg-count>—</b></p></div>';
  if(ph==='howto')return '<div class="pg-card"><small>BEFORE WE TEE OFF</small><h2>Would you like a quick How to Play?</h2><p>The host chooses on their phone.</p><p class="pg-count">Skipping in <b data-pg-count>—</b></p></div>';
  if(ph==='guide'){const pg=g.guide[g.guidePage]||g.guide[0];return '<div class="pg-card"><small>HOW TO PLAY · '+(g.guidePage+1)+' / '+g.guide.length+'</small><h2>'+esc(pg.title)+'</h2><p>'+esc(pg.body)+'</p><div class="pg-dots">'+g.guide.map((_,i)=>'<i class="'+(i===g.guidePage?'on':'')+'"></i>').join('')+'</div></div>'}
  if(ph==='holeDone'&&g.lastHole){const lh=g.lastHole;const ps=lh.results.map(r=>({r,p:g.players.find(x=>x.id===r.id)}));
   const word=(n,par,holed)=>!holed?'Picked up':n===1?'Hole in one!':n-par<=-2?'Eagle':n-par===-1?'Birdie':n===par?'Par':n-par===1?'Bogey':'+'+(n-par);
   const top=g.standings[0],leaders=g.standings.filter(s=>s.total===top?.total).map(s=>g.players.find(p=>p.id===s.id).name);
   return '<div class="pg-card pg-result"><small>HOLE '+lh.number+' RESULT · '+esc(lh.name)+' · PAR '+lh.par+'</small><div class="pg-leader">'+(leaders.length>1?'Joint leaders: ':'Overall leader: ')+esc(leaders.join(' & '))+' · '+toPar(top?.toPar||0)+'</div><div class="pg-res">'+ps.map(({r,p})=>'<div class="pg-resrow" style="--pc:'+p.colour+'"><span class="pg-dot"></span><b>'+esc(p.name)+'</b><span>'+r.strokes+' · '+word(r.strokes,lh.par,r.holed)+'</span><em>+'+money(r.cash)+(r.bonkCash?' <small>('+money(r.bonkCash)+' bonks)</small>':'')+'</em><i>'+(p.ready?'✓':'')+'</i></div>').join('')+'</div><p class="pg-count">Ready up on your phones for the next hole</p></div>'}
  if(ph==='cards'){const who=g.players.filter(p=>!p.cardPass);return '<div class="pg-cardtime"><b>🎁 CARD TIME</b><span>'+(who.length?who.map(p=>'<i style="--pc:'+p.colour+'"><span class="pg-dot"></span>'+esc(p.name)+'</i>').join('')+' choosing on their phone'+(who.length>1?'s':''):'')+'</span><em data-pg-count>—</em></div>'}
  if(ph==='holeIntro'&&h){const tips=C.holeHazards(h);return '<div class="pg-holecard" style="--th:'+th.palette.wall+'"><div class="pg-holetext"><small>'+esc(th.name.toUpperCase())+' · HOLE '+g.holeNumber+' OF '+g.holeCount+' · PAR '+h.par+'</small><h2>'+esc(h.name)+'</h2>'+(tips.length?'<ul class="pg-hazards">'+tips.map(t=>'<li data-pg-hazard="'+esc(t.id)+'">'+esc(t.text)+'</li>').join('')+'</ul>':'')+'</div></div>'}
  if(ph==='awards'){const a=g.awards?.[g.awardIndex];if(a)return '<div class="pg-card pg-award"><small>COURSE AWARDS · '+(g.awardIndex+1)+' / '+g.awards.length+'</small><div class="pg-awardicon">'+a.icon+'</div><h2>'+esc(a.title)+'</h2><p>'+esc(a.recipients.join(' & '))+'</p><b>'+a.value+' '+esc(a.unit)+'</b></div>'}
  if(ph==='final'||ph==='done'){const best=g.standings[0],wins=g.standings.filter(s=>s.total===best?.total).map(s=>g.players.find(p=>p.id===s.id));
   const named=g.endedEarly&&!best?.holes?'Round stopped':wins.map(p=>p.name).join(' & ');
   return '<div class="pg-card pg-result"><div class="pg-champ">'+ART('trophy.png','pg-trophy','🏆')+'<div><small>'+(g.endedEarly?'EARLY FINISH':wins.length>1?'JOINT CHAMPIONS':'CHAMPION')+'</small><h2>'+esc(named)+'</h2></div></div><small>FINAL LEADERBOARD · STROKES / TO PAR / WINNINGS</small><div class="pg-res">'+g.standings.map((s,i)=>{const p=g.players.find(x=>x.id===s.id);return '<div class="pg-resrow pg-finalrow" style="--pc:'+p.colour+'"><span class="pg-dot"></span><b>'+esc(p.name)+'</b><span>'+s.total+' · '+toPar(s.toPar)+'</span><em>'+money(s.cash)+'</em></div>'}).join('')+'</div></div>'}
  return '';
 }
 function scorecard(g,final){
  const ids=g.holes.slice(0,Math.max(...g.players.map(p=>p.scores.length),0));if(!ids.length)return '';
  const hs=ids.map(holeOf),start=final||ids.length<=9?0:ids.length-9,show=hs.slice(start);
  const rows=[...g.players].sort((a,b)=>a.total-b.total);
  return '<table class="pg-table"><tr><th></th>'+show.map((h,i)=>'<th>'+(start+i+1)+'<br><small>PAR '+h.par+'</small></th>').join('')+'<th>TOTAL</th><th>CASH</th></tr>'+rows.map(p=>'<tr style="--pc:'+p.colour+'"><td><span class="pg-dot"></span>'+esc(p.name)+'</td>'+show.map((h,i)=>{const n=p.scores[start+i];const c=n===1?'ace':n<h.par?'bird':n>h.par?'bog':'';return '<td><span class="'+c+'">'+(n??'')+'</span></td>'}).join('')+'<td><b>'+p.total+'</b> <small>'+toPar(p.toPar)+'</small></td><td>'+money(p.cash)+'</td></tr>').join('')+'</table>';
 }
 function tvUpdate(el,m,opts){
  const g=m.golf,h=holeOf(g.holeId),th=h?theme(h.theme):theme(g.theme);
  el.querySelector('[data-pg-pill]').innerHTML=h?'Hole '+g.holeNumber+' of '+g.holeCount+' · '+esc(th.name)+': '+esc(h.name)+' · <small>Par '+h.par+'</small>':'Park Golf';
  // Rail rows are built once per player; only the text inside changes, so each Bloobie SVG is made and painted once.
  const rail=el.querySelector('[data-pg-rail]');
  if(rail.dataset.ids!==g.players.map(p=>p.id).join('|')){rail.dataset.ids=g.players.map(p=>p.id).join('|');rail.dataset.order='';rail.innerHTML=g.players.map(p=>'<div class="pg-row" data-pg-row="'+esc(p.id)+'" style="--pc:'+p.colour+'"><span class="pg-av">'+(L.avatar?L.avatar(p):'')+'</span><div class="pg-rowtext"></div></div>').join('')}
  for(const p of g.players){const row=rail.querySelector('[data-pg-row="'+CSS.escape(p.id)+'"]');if(!row)continue;const html=tvRow(p,g,m);const on=(m.phase==='aim'&&p.aiming)||(m.phase==='roll'&&g.volley?.shooters.includes(p.id));if(row.classList.contains('on')!==on)row.classList.toggle('on',on);const tx=row.lastChild;if(tx.dataset.html!==html){tx.dataset.html=html;tx.innerHTML=html}}
  const rank=['holeDone','final','awards','done'].includes(m.phase)?g.standings.map(x=>x.id):g.turnOrder.length?g.turnOrder:g.players.map(p=>p.id);
  const orderKey=rank.join('|');if(rail.dataset.order!==orderKey){rail.dataset.order=orderKey;for(const id of rank){const row=rail.querySelector('[data-pg-row="'+CSS.escape(id)+'"]');if(row)rail.appendChild(row)}}
  const ov=el.querySelector('[data-pg-overlay]'),html=tvOverlay(m,g);ov.hidden=!html;ov.classList.toggle('clear',m.phase==='holeIntro'||m.phase==='cards');if(ov.dataset.html!==html){ov.innerHTML=html;ov.dataset.html=html}
  const cue=m.cues?.at(-1);if(cue)el.querySelector('[data-pg-say]').textContent=cue.text;
  const bn=el.querySelector('[data-pg-banner]'),b=g.banner;
  const st=el.__pg;
  if(b){const by=g.players.find(p=>p.id===b.by),tg=g.players.find(p=>p.id===b.target);bn.className='pg-banner'+(b.trailPickup?' trail':b.self?' good':'');
   bn.innerHTML=b.trailPickup?'✨ '+esc(by?.name||'')+' found the <em>'+esc(b.name)+'</em>!':(ICON[b.kind]||'🎁')+' '+esc(by?.name||'')+(b.self?' used ':' played ')+'<em>'+esc(b.name)+'</em>'+(b.self?'':b.all?' on everyone':' on '+esc(tg?.name||''))+(b.blocked?' · <em>BLOCKED!</em>':b.blockedIds?.length?' · '+b.blockedIds.map(id=>esc(g.players.find(p=>p.id===id)?.name||'')).join(', ')+' <em>BLOCKED</em>':'')+(!b.trailPickup&&!b.blocked&&TVFX[b.kind]?'<small>'+esc(TVFX[b.kind])+'</small>':'');
   st.bannerFrom=b.from||0;st.banner=true}else{st.banner=false}
  bn.hidden=!(st.banner&&st.serverNow()>=st.bannerFrom);
  el.querySelector('[data-pg-whost]').hidden=!(['holeDone','howto','guide'].includes(m.phase)||m.phase==='intro');
  el.querySelector('[data-pg-paused]').hidden=!m.paused;
 }
 function tvLoop(el){
  const st=el.__pg;if(!st||!el.isConnected){if(st)st.running=false;return}
  const pn=performance.now();st.frameDt=st.lastFrame?pn-st.lastFrame:16.7;st.lastFrame=pn; // arrow easing is the same at 60 or 165 Hz
  const m=st.m,g=m.golf,now=st.serverNow(),cv=el.querySelector('[data-pg-canvas]');
  const bn=el.querySelector('[data-pg-banner]');if(bn)bn.hidden=!(st.banner&&now>=st.bannerFrom);
  if(m.phase==='locker'){const t=now/1000;for(const cv of el.querySelectorAll('[data-pg-look]'))drawLook(cv,g.players.find(p=>p.id===cv.dataset.pgLook),t)}
  // timer
  const tm=el.querySelector('[data-pg-timer]');if(m.phase==='aim'&&m.deadline&&!m.paused){const left=Math.max(0,Math.ceil((m.deadline-now)/1000));tm.hidden=false;tm.querySelector('b').textContent='0:'+String(left).padStart(2,'0');tm.classList.toggle('urgent',left<=5);if(st.lastLeft!==left&&left<=5&&left>0&&m.settings.sound)tone('tick');st.lastLeft=left}else tm.hidden=true;
  const ct=el.querySelector('[data-pg-count]');if(ct&&m.deadline)ct.textContent=Math.max(0,Math.ceil((m.deadline-now)/1000))+' s';
  const h=holeOf(g.holeId);
  if(h&&cv){
   const k=st.scale||1,dpr=Math.min(2,window.devicePixelRatio||1),q=Math.min(k*dpr,1.4),W=Math.round(1450*q),H=Math.round(816*q); // capped: a 4K TV upscales a 2030-wide canvas
   if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;st.staticKey=''}
   const s=W/1600,th=theme(h.theme);
   const backdrop=courseBackdrop(h.theme),key=h.id+':'+W+':'+g.holeNumber+':'+(backdrop?'art':'fallback');if(st.staticKey!==key){st.static=st.static||document.createElement('canvas');st.static.width=W;st.static.height=H;R.drawStatic(st.static.getContext('2d'),{hole:h,theme:th,scale:s,number:g.holeNumber,dynamicCup:true,backdrop});st.course=G.compileHole(h);st.staticKey=key;cv.dataset.pgBackdrop=backdrop?h.theme:'fallback'}
   const ctx=cv.getContext('2d');ctx.drawImage(st.static,0,0);
   const clock=(now-g.epoch)/1000,v=g.volley;let t=0;
   if(v){t=(now-v.startAt)/1000;
    if(st.volleyNo!==v.no){st.volleyNo=v.no;st.evIndex=0;if(m.settings.sound)tone('go')}
    if(m.settings.sound&&v.events)while(st.evIndex<v.events.length&&v.events[st.evIndex].t<=t){const e=v.events[st.evIndex++];tone(e.type==='out'?'water':e.type,e.power||.5)}}
   // a box only vanishes when the replay reaches the ball that takes it
   const gone=new Set(g.boxesTaken);if(v?.events)for(const e of v.events)if(e.type==='box'&&e.t<=t)gone.add(e.box);
   const boxes=(h.boxes||[]).filter(b=>!gone.has(b.id));
   st.aimView=st.aimView||{};const aims=[];
   if(m.phase==='aim')for(const p of g.players){if(!p.aim||p.x==null||p.holed||p.effects?.fog)continue;
    // ease the arrow toward the latest aim so 8 polls a second still look smooth
    const v=st.aimView[p.id]||(st.aimView[p.id]={angle:p.aim.angle,power:p.aim.power});const da=Math.atan2(Math.sin(p.aim.angle-v.angle),Math.cos(p.aim.angle-v.angle)),k=1-Math.pow(.72,Math.min(4,(st.frameDt||16.7)/16.7));v.angle+=da*k;v.power+=(p.aim.power-v.power)*k;
    aims.push({ball:{x:p.x,y:p.y},angle:v.angle,power:v.power,colour:p.colour,distance:G.previewDistance(st.course,{x:p.x,y:p.y,mods:{powerMul:p.shape?.powerMul||1,frictionMul:p.shape?.frictionMul||1}},v.power,clock)})}
   const cupPlayers=m.settings.mode==='turns'&&g.turn?g.players.filter(p=>p.id===g.turn):g.players.filter(p=>!p.holed&&!p.picked);
   const cups=cupPlayers.map(p=>({r:p.shape?.cup||G.CUP_R,colour:p.colour}));
   const liveTime=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?0:now/1000;const balls=ballsAt(m,t).map(b=>({...b,time:liveTime}));
   R.drawDynamic(ctx,{hole:h,theme:th,t:clock,scale:s,number:g.holeNumber,cups,boxes,items:g.items,aims,balls,trails:v?trailsAt(m,t):[],bursts:v?burstsAt(m,t):[]});
  }
  requestAnimationFrame(()=>tvLoop(el));
 }

 // ------------------------------------------------------------------ phone
 function phoneSkeleton(el){
  el.innerHTML='<div class="pg-phone"><header class="pg-ph"><span class="pg-av" data-pg-meav></span><b data-pg-mename></b><span class="pg-phr" data-pg-meinfo></span></header><div class="pg-band" data-pg-band></div><div class="pg-pbody" data-pg-body></div><div class="pg-sheet" data-pg-sheet hidden></div></div>';
 }
 function phoneKey(m,g,me){return [me?.colour,me?.pattern,me?.trail,me?.ball,me?.lockerReady,(g.owned||[]).length,m.phase==='locker'?g.players.map(p=>p.colour).join(','):'',g.holeId,g.volley?.no||'',me?.locked,me?.aiming,g.turn===me?.id,g.card||'',me?.ready,m.paused,g.guidePage,g.host,me?.holed,me?.picked,g.fog,me?.cardPass,JSON.stringify(me?.effects||{}),g.powerMul,g.frictionMul,m.phase==='holeDone'||m.phase==='final'||m.phase==='awards'?m.serial:'',m.phase==='cards'?g.players.filter(p=>!p.cardPass).map(p=>p.id).join(','):'',m.phase,!!L.cardOpen,!!g.cardPlayable,L.cardOpen?g.players.map(p=>p.locked?1:0).join(''):''].join('|')}
 function localAim(m,g,me){const key=m.id+':'+g.holeId+':'+(me?.id||'');if(!L.aims)L.aims={};if(!L.aims[key]){const h=holeOf(g.holeId);L.aims[key]={angle:h&&me?.x!=null?Math.atan2(h.cup.y-me.y,h.cup.x-me.x):0,power:0}}return L.aims[key]}
 function phoneBody(m,g,me,opts){
  const ph=m.phase,host=g.host;
  const hostBtns=(list)=>host?'<div class="pg-hostrow">'+list.map(([cmd,val,label,cls])=>'<button type="button" class="pg-btn '+(cls||'sec')+'" data-pg-cmd="'+cmd+'"'+(val!==undefined?' data-pg-val=\''+JSON.stringify(val)+'\'':'')+'>'+label+'</button>').join('')+'</div>':'';
  if(ph==='intro')return '<div class="pg-watch"><div class="pg-big">📺</div><h2>Watch the TV</h2><p>Clive is introducing tonight’s round.</p></div>'+hostBtns([['golfNext',undefined,'Skip intro']]);
  if(ph==='locker'&&me)return '<div class="pg-lockerph"><canvas data-pg-mylook width="440" height="240"></canvas><h2>Your Bloobie is your ball</h2></div>'+
    '<button type="button" class="pg-btn '+(me.lockerReady?'sec':'go')+' big" data-pg-cmd="golfLockerReady" data-pg-val=\''+JSON.stringify(!me.lockerReady)+'\'>'+(me.lockerReady?'Ready ✓':'Ready')+'</button>'+hostBtns([['golfNext',undefined,'Start now']]);
  if(ph==='howto')return '<div class="pg-watch"><h2>How to Play?</h2><p>'+(host?'Show the quick guide on the TV?':'The host is deciding.')+'</p></div>'+hostBtns([['golfHowTo',true,'Yes, show it','go'],['golfHowTo',false,'No, tee off']]);
  if(ph==='guide')return '<div class="pg-watch"><h2>How to Play</h2><p>Page '+(g.guidePage+1)+' of '+g.guide.length+' is on the TV.</p></div>'+hostBtns([['golfGuide','back','Back'],['golfGuide','next','Next','go'],['golfGuide','skip','Skip']]);
  // Cards live on the phone (Phil, 25 December): tap to open, play it or go back. Nothing pops up.
  if(L.cardOpen&&!(g.card&&g.cardPlayable&&(ph==='holeIntro'||ph==='aim')))L.cardOpen=false;
  if(L.cardOpen)return cardSheet(g,true);
  const cardBtn=g.card&&m.settings.pranks?'<button type="button" class="pg-btn '+(g.cardPlayable?'go':'sec')+' pg-cardbtn" data-pg-opencard'+(g.cardPlayable?'':' disabled')+'>'+(ICON[g.card]||'🎁')+' '+esc(g.cardName)+(g.cardPlayable?' · tap to play':' · not right now')+'</button>':'';
  if(ph==='holeIntro')return '<div class="pg-watch pg-briefing"><h2>Hole '+g.holeNumber+'</h2><p>'+esc(holeOf(g.holeId)?.name||'')+' · Par '+(holeOf(g.holeId)?.par||'')+'</p>'+(g.briefing?'<p class="pg-briefing-text"><strong>Clive</strong><br>'+esc(g.briefing)+'</p>':'<p>Take a look at the hole on the TV.</p>')+'</div>'+cardBtn+hostBtns([['golfNext',undefined,'Start aiming now']]);
  if(ph==='aim'&&me&&me.aiming&&!me.locked){
   const card=g.card&&m.settings.pranks?'<button type="button" class="pg-btn sec pg-nocard" data-pg-opencard'+(g.cardPlayable?'':' disabled')+'>'+(ICON[g.card]||'🎁')+' '+esc(g.cardName)+'</button>':'<span class="pg-nocard">'+(m.settings.pranks?'No card':'')+'</span>';
   return '<div class="pg-pad" data-pg-pad><canvas data-pg-padcv width="680" height="560"></canvas><div class="pg-padhint">Drag back to aim · further = harder</div></div>'+
    '<div class="pg-row3"><button type="button" class="pg-btn sec" data-pg-nudge="-1">◀ 1°</button>'+card+'<button type="button" class="pg-btn sec" data-pg-nudge="1">1° ▶</button></div><button type="button" class="pg-btn go big" data-pg-lock>Lock in shot</button>';
  }
  if(ph==='aim'){const who=g.turn?g.players.find(p=>p.id===g.turn):null;
   const msg=me?.holed?'You’re in! Watch the others.':me?.picked?'Picked up on this hole.':me?.locked?'Locked in ✓ Waiting for the others.':who?esc(who.name)+' is taking their shot.':'Waiting…';
   return '<div class="pg-watch"><h2>'+msg+'</h2><p>Eyes on the TV.</p></div>'+cardBtn;}
  if(ph==='cards'){
   if(me&&g.card&&!me.cardPass)return cardSheet(g);
   const who=g.players.filter(p=>!p.cardPass).map(p=>esc(p.name));
   return '<div class="pg-watch"><div class="pg-big">🎁</div><h2>Card time</h2><p>'+(who.length?who.join(', ')+(who.length>1?' are':' is')+' deciding whether to play a card.':'Back to the putting in a moment.')+'</p>'+(g.card?'<p>You’re keeping '+esc(g.cardName)+' for later.</p>':'')+'</div>'+hostBtns([['golfNext',undefined,'Carry on now']]);}
  if(ph==='roll')return '<div class="pg-watch"><div class="pg-big">📺</div><h2>Eyes on the TV!</h2></div>';
  if(ph==='holeDone'){const lh=g.lastHole,r=lh?.results.find(x=>x.id===me?.id);
   const word=!r?'':!r.holed?'Picked up':r.strokes===1?'HOLE IN ONE!':r.strokes-lh.par<=-2?'Eagle!':r.strokes-lh.par===-1?'Birdie!':r.strokes===lh.par?'Par':r.strokes-lh.par===1?'Bogey':'+'+(r.strokes-lh.par);
   return '<div class="pg-result"><small>HOLE '+(lh?.number||'')+' COMPLETE</small><div class="pg-word">'+word+'</div>'+(r?'<p>'+r.strokes+' strokes · +'+money(r.cash)+'</p>':'')+'<small>OVERALL LEADERBOARD · TO PAR</small><div class="pg-list">'+g.standings.map((s,i)=>{const p=g.players.find(x=>x.id===s.id);return '<div class="pg-li" style="--pc:'+p.colour+'"><span class="pg-dot"></span>'+(i+1)+'. '+esc(p.name)+'<b>'+toPar(s.toPar)+'</b>'+(p.ready?' ✓':'')+'</div>'}).join('')+'</div></div>'+
    (me?'<button type="button" class="pg-btn '+(me.ready?'sec':'go')+' big" data-pg-cmd="golfReady" data-pg-val=\''+JSON.stringify(!me.ready)+'\'>'+(me.ready?'Ready ✓ (tap to undo)':'Ready for the next hole')+'</button>':'')+hostBtns([['golfNext',undefined,'Start next hole now']]);}
  if(ph==='awards'){const a=g.awards?.[g.awardIndex];return a?'<div class="pg-watch"><div class="pg-big">'+a.icon+'</div><h2>'+esc(a.title)+'</h2><p>'+esc(a.recipients.join(' & '))+'</p><b>'+a.value+' '+esc(a.unit)+'</b></div>':''}
  if(ph==='final'||ph==='done')return '<div class="pg-result"><small>FINAL LEADERBOARD</small><div class="pg-list">'+g.standings.map((s,i)=>{const p=g.players.find(x=>x.id===s.id);return '<div class="pg-li" style="--pc:'+p.colour+'"><span class="pg-dot"></span>'+(i+1)+'. '+esc(p.name)+'<b>'+s.total+' ('+toPar(s.toPar)+') · '+money(s.cash)+'</b></div>'}).join('')+'</div></div>';
  return '<div class="pg-watch"><h2>Watch the TV</h2></div>';
 }
 function phoneUpdate(el,m,opts){
  const g=m.golf,me=g.players.find(p=>p.id===g.me),h=holeOf(g.holeId);
  el.querySelector('[data-pg-mename]').textContent=me?.name||'Spectator';
  const avEl=el.querySelector('[data-pg-meav]');if(me&&avEl.dataset.id!==me.id){avEl.dataset.id=me.id;avEl.innerHTML=L.avatar?L.avatar(me):''}
  const info=el.querySelector('[data-pg-meinfo]'),infoHtml=h?'Hole '+g.holeNumber+'/'+g.holeCount+(me?' · Shot '+Math.min(8,(me.attempts||0)+(me.holed||me.picked?0:1))+'<br>'+toPar(me.toPar)+' total':''):'';if(info.dataset.html!==infoHtml){info.dataset.html=infoHtml;info.innerHTML=infoHtml}
  const band=el.querySelector('[data-pg-band]');
  const yourShot=m.phase==='aim'&&me?.aiming&&!me.locked;
  const bandClass='pg-band'+(yourShot?' hot':'');if(band.className!==bandClass)band.className=bandClass;band.style.setProperty('--pc',me?.colour||'#ffd43b');
  const bandHtml=(yourShot?'YOUR SHOT · PULL BACK TO AIM':m.phase==='holeDone'?'HOLE COMPLETE':m.phase==='roll'?'ROLLING…':m.phase==='cards'?'🎁 CARD TIME':h?esc(theme(h.theme).name.toUpperCase())+' · PAR '+h.par:'PARK GOLF')+'<b data-pg-ptimer></b>'+(me&&Object.keys(me.effects||{}).length?'<div class="pg-phonefx">'+effectBadges(me,g)+'</div>':'');if(band.dataset.html!==bandHtml){band.dataset.html=bandHtml;band.innerHTML=bandHtml}
  const key=phoneKey(m,g,me),body=el.querySelector('[data-pg-body]');
  if(body.dataset.key!==key){body.dataset.key=key;body.innerHTML=phoneBody(m,g,me,opts);bindPhone(el,m,opts);el.querySelector('[data-pg-sheet]').hidden=true;drawPad(el)}
 }
 function bindPhone(el,m,opts){
  const send=(type,value)=>Promise.resolve(opts.command?.(type,value));
  el.querySelectorAll('[data-pg-cmd]').forEach(b=>b.addEventListener('click',()=>{if(b.disabled)return;b.disabled=true;let v;try{v=b.dataset.pgVal!==undefined?JSON.parse(b.dataset.pgVal):undefined}catch{}send(b.dataset.pgCmd,v).finally(()=>{if(b.isConnected)b.disabled=false})}));
  const pad=el.querySelector('[data-pg-pad]');
  if(pad){
   const st=()=>el.__pg.m,cvs=pad.querySelector('canvas');
   let dragging=false,lastSent=0;
   const aimNow=()=>{const m2=st(),g2=m2.golf,me=g2.players.find(p=>p.id===g2.me);return localAim(m2,g2,me)};
   const sendAim=(force)=>{const a=aimNow();const t=Date.now();if(!force&&t-lastSent<80)return;lastSent=t;send('golfAim',{angle:a.angle,power:a.power}).catch(()=>{})};
   const fromEvent=ev=>{const r=cvs.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=ev.clientX-cx,dy=ev.clientY-cy;const g2=st().golf;if(g2.mirror)dx=-dx;
    const len=Math.hypot(dx,dy),max=Math.min(r.width,r.height)*.42,a=aimNow();if(len<6)return;a.angle=Math.atan2(-dy,-dx);a.power=Math.min(1,len/max);drawPad(el)};
   pad.addEventListener('pointerdown',ev=>{ev.preventDefault();dragging=true;pad.setPointerCapture?.(ev.pointerId);fromEvent(ev);sendAim()});
   pad.addEventListener('pointermove',ev=>{if(!dragging)return;ev.preventDefault();fromEvent(ev);sendAim()});
   const up=ev=>{if(!dragging)return;dragging=false;sendAim(true)};pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up);
   el.querySelectorAll('[data-pg-nudge]').forEach(b=>b.addEventListener('click',()=>{const a=aimNow();a.angle+=Number(b.dataset.pgNudge)*Math.PI/180*(st().golf.mirror?-1:1);if(!a.power)a.power=.4;drawPad(el);sendAim(true)}));
   el.querySelector('[data-pg-lock]')?.addEventListener('click',ev=>{const b=ev.currentTarget,a=aimNow();if(a.power<.03){b.textContent='Pull back first!';setTimeout(()=>{if(b.isConnected)b.textContent='Lock in shot'},1200);return}b.disabled=true;send('golfShoot',{angle:a.angle,power:a.power}).finally(()=>{if(b.isConnected)b.disabled=false})});
  }
  const redraw=()=>{const b=el.querySelector('[data-pg-body]');if(b)b.dataset.key='';if(el.__pg?.m)phoneUpdate(el,el.__pg.m,opts)};
  el.querySelectorAll('[data-pg-opencard]').forEach(b=>b.addEventListener('click',()=>{if(b.disabled)return;L.cardOpen=true;redraw()}));
  if(m.phase==='cards'&&el.querySelector('[data-pg-body] [data-pg-keep]'))bindCard(el.querySelector('[data-pg-body]'),opts,()=>{});
  else if(L.cardOpen&&el.querySelector('[data-pg-body] [data-pg-keep]'))bindCard(el.querySelector('[data-pg-body]'),opts,()=>{L.cardOpen=false;redraw()},()=>{L.cardOpen=false;redraw()});
  for(const [attr,key] of [['pgLookColour','colour'],['pgLookPattern','pattern'],['pgLookTrail','trail'],['pgLookBall','ball']])el.querySelectorAll('[data-'+attr.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())+']').forEach(b=>b.addEventListener('click',()=>{if(b.disabled)return;b.disabled=true;send('golfLook',{[key]:b.dataset[attr]}).catch(()=>{}).finally(()=>{if(b.isConnected)b.disabled=false})}));
 }
 // The card view is available only during the server-authorised card window.
 function cardSheet(g,live){
  const kind=g.card,self=g.cardTarget==='self',all=g.cardTarget==='all',rivals=g.players.filter(p=>p.id!==g.me&&!p.holed&&!p.picked&&!(live&&p.locked)&&(!['barrier','puddle','shockwave'].includes(kind)||p.teed||p.aiming));
  return '<div class="pg-cardview '+(self?'good':'bad')+'"><div class="t">'+(self?'POWER-UP':all?'PRANK · EVERYONE':'PRANK')+'</div><div class="art">'+(ICON[kind]||'🎁')+'</div><div class="n">'+esc(g.cardName)+'</div><div class="d">'+esc(BLURB[kind]||'')+'</div></div>'+
   (self?'<button type="button" class="pg-btn go big" data-pg-use>Use it now</button>':all&&rivals.length?'<button type="button" class="pg-btn go big" data-pg-use>Play it on everyone</button>':rivals.length?'<div class="pg-sub">CHOOSE WHO GETS IT</div><div class="pg-targets">'+rivals.map(p=>'<button type="button" class="pg-btn sec" style="--pc:'+p.colour+'" data-pg-target="'+esc(p.id)+'"><span class="pg-dot"></span>'+esc(p.name)+'</button>').join('')+'</div>':'<p>Nobody left to prank on this hole.</p>')+
   '<button type="button" class="pg-btn sec" data-pg-keep>'+(live?'Back':'Keep it for later')+'</button>';
 }
 function bindCard(root,opts,done,back){
  const send=(type,v)=>Promise.resolve(opts.command?.(type,v)).catch(()=>{}).finally(done);
  root.querySelector('[data-pg-keep]')?.addEventListener('click',()=>back?back():send('golfCardKeep'));
  root.querySelector('[data-pg-use]')?.addEventListener('click',()=>send('golfPrank',{}));
  root.querySelectorAll('[data-pg-target]').forEach(b=>b.addEventListener('click',()=>send('golfPrank',{target:b.dataset.pgTarget})));
 }
 // The phone never draws the hole (that is the TV's job). The pad is only redrawn when the aim changes,
 // and the loop just keeps the countdown text current, so the phone does almost nothing between polls.
 function drawPad(el){
  const st=el.__pg;if(!st)return;const m=st.m,g=m.golf,me=g.players.find(p=>p.id===g.me);
  const pad=el.querySelector('[data-pg-padcv]');if(!pad||!me)return;const a=localAim(m,g,me),ctx=pad.getContext('2d'),W=pad.width,H=pad.height,cx=W/2,cy=H/2,max=Math.min(W,H)*.42;
  ctx.clearRect(0,0,W,H);ctx.lineCap='round';
  ctx.strokeStyle='rgba(255,255,255,.12)';ctx.lineWidth=22;ctx.beginPath();ctx.arc(cx,cy,max*.78,0,TAU);ctx.stroke();
  if(a.power>0){const blind=!!g.fog;ctx.strokeStyle=me.colour;ctx.beginPath();ctx.arc(cx,cy,max*.78,-Math.PI/2,-Math.PI/2+TAU*a.power);ctx.stroke();
   const sx=g.mirror?-1:1,ux=Math.cos(a.angle)*sx,uy=Math.sin(a.angle);
   if(!blind){ctx.setLineDash([4,16]);ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx-ux*max*a.power,cy-uy*max*a.power);ctx.stroke();ctx.setLineDash([]);
   ctx.fillStyle='rgba(255,255,255,.2)';ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.beginPath();ctx.arc(cx-ux*max*a.power,cy-uy*max*a.power,30,0,TAU);ctx.fill();ctx.stroke();
   ctx.strokeStyle=me.colour;ctx.lineWidth=12;const ex=cx+ux*(60+max*.7*a.power),ey=cy+uy*(60+max*.7*a.power);ctx.beginPath();ctx.moveTo(cx+ux*34,cy+uy*34);ctx.lineTo(ex,ey);ctx.stroke();
    ctx.fillStyle=me.colour;ctx.beginPath();ctx.moveTo(ex+ux*26,ey+uy*26);ctx.lineTo(ex-uy*20,ey+ux*20);ctx.lineTo(ex+uy*20,ey-ux*20);ctx.fill()}
   ctx.fillStyle='#fff';ctx.font='800 34px system-ui,sans-serif';ctx.textAlign='center';ctx.fillText((blind?'Blind · ':'Power ')+Math.round(a.power*100*(g.powerMul||1))+'%'+((g.powerMul||1)>1?' / 200%':''),cx,H-18)}
  R.ball(ctx,{x:cx,y:cy,r:30,colour:me.colour,img:bloobImg(me),time:0,spin:0});if(a.power===0){ctx.font='800 32px system-ui';ctx.fillStyle='#ffd43b';ctx.textAlign='center';ctx.fillText((g.powerMul||1)>1?'DOUBLE POWER · 0–200%':'Power 0%',cx,H-18)}
 }
 function phoneLoop(el){
  const st=el.__pg;if(!st||!el.isConnected){if(st)st.running=false;return}
  const m=st.m,now=st.serverNow();
  const pt=el.querySelector('[data-pg-ptimer]');if(pt){const txt=(m.phase==='aim'||m.phase==='cards')&&m.deadline&&!m.paused?Math.max(0,Math.ceil((m.deadline-now)/1000))+'s':'';if(pt.textContent!==txt)pt.textContent=txt}
  const mine=el.querySelector('[data-pg-mylook]');if(mine){const g=m.golf,me=g.players.find(p=>p.id===g.me);drawLook(mine,me,now/1000)}
  if(!mine&&el.querySelector('[data-pg-padcv]')&&L.bloob?.[m.golf.me]?.full?.complete&&!st.padImageReady){st.padImageReady=true;drawPad(el)}
  setTimeout(()=>phoneLoop(el),mine?66:250);
 }

 // ------------------------------------------------------------------ entry point
 function sync(el,m,opts={}){
  if(!m?.golf)return;
  L.avatar=opts.avatarMarkup||L.avatar;
  const look=holeOf(m.golf.holeId)?.theme||(/^theme/.test(m.settings?.length||'')?m.golf.theme:'mixed');
  if(el.dataset.pgTheme!==look)el.dataset.pgTheme=look;
  const mode=m.mainScreen?'tv':'phone',fresh=el.dataset.pgMatch!==m.id||el.dataset.pgMode!==mode||!el.firstChild;
  if(fresh){el.dataset.pgMatch=m.id;el.dataset.pgMode=mode;el.__pg={m,serverNow:opts.serverNow||(()=>Date.now()),running:false};if(mode==='tv')tvSkeleton(el);else phoneSkeleton(el)}
  const st=el.__pg;st.m=m;st.serverNow=opts.serverNow||st.serverNow;st.opts=opts;
  if(mode==='tv'){preloadCourseBackdrops();st.scale=fitTV(el);if(!st.resize){st.resize=()=>{st.scale=fitTV(el);st.staticKey=''};addEventListener('resize',st.resize)}tvUpdate(el,m,opts);if(!st.running){st.running=true;requestAnimationFrame(()=>tvLoop(el))}if(m.settings.sound&&audio()){} }
  else{phoneUpdate(el,m,opts);if(!st.running){st.running=true;phoneLoop(el)}}
 }
 const api={sync,render:sync,money,roundBloobieSvg};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBGolfUI=api;
})(typeof globalThis==='object'?globalThis:this);
