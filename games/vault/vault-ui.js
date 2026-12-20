'use strict';
// Vault Heist screens (mockups approved with Phil, 19–20 December 2026). Pure markup plus click wiring; the server
// owns the vault. TV: a 1920 × 1080 canvas scaled with --u (door grid, timer, strikes, the bag, steps, player rail,
// assistant caption). It never shows a blueprint page. Phone: the player's own blueprint book and their own controls.
(function(root){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const GLYPH={moon:'☾',star:'✦',triangle:'▲',diamond:'◆',sun:'☀',club:'♣',cross:'✚',dot:'●',flower:'✿',heart:'♥',bolt:'⚡',crown:'♛'};
 const COLOUR={red:'#e86a71',blue:'#6199e5',yellow:'#e9cf57',green:'#73c99a',white:'#f6f2eb',black:'#2b2b33',pink:'#f18cbd'};
 const ORD=['1st','2nd','3rd','4th','5th','6th'];
 const KEYC={gold:'#e7b84a',silver:'#c9d1dc',copper:'#c8703a',black:'#30343c'};
 const PADC={red:'#e5484d',blue:'#3e7be0',yellow:'#f0c93a',green:'#3fb874'};
 const BLOBC={purple:'#8e5bd6',pink:'#ef7fb5',green:'#4cc27a',blue:'#4a8fe6',orange:'#f08a3c',black:'#2b2d35'};
 const KEY_PATH={round:'<circle cx="20" cy="16" r="11"/>',square:'<rect x="9" y="5" width="22" height="22" rx="3"/>',triangle:'<path d="M20 3 L33 27 L7 27 Z"/>',star:'<path d="M20 3l3.8 8.2 8.9 1-6.6 6 1.8 8.8L20 22.6 12.1 27l1.8-8.8-6.6-6 8.9-1z"/>'};
 function keySVG(k){return '<svg viewBox="0 0 40 80" class="vh-key" aria-label="'+esc(k.colour+' '+k.shape+' key')+'"><g fill="'+KEYC[k.colour]+'" stroke="#ffffff70" stroke-width="1.5">'+KEY_PATH[k.shape]+'<rect x="17" y="27" width="6" height="44" rx="2"/><rect x="23" y="52" width="8" height="5"/><rect x="23" y="62" width="6" height="5"/></g><circle cx="20" cy="16" r="3.5" fill="#0006"/></svg>'}
 function bloobieSVG(b){
  const c=BLOBC[b.colour]||'#8e5bd6';let pat='';
  if(b.pattern==='spots')pat='<g fill="#fff" opacity=".9"><circle cx="34" cy="44" r="6"/><circle cx="66" cy="40" r="5"/><circle cx="50" cy="78" r="6"/><circle cx="74" cy="70" r="4.5"/><circle cx="28" cy="70" r="4"/></g>';
  if(b.pattern==='stripes')pat='<g stroke="#fff" stroke-width="6" opacity=".85" fill="none"><path d="M14 52 Q50 44 86 52"/><path d="M12 68 Q50 60 88 68"/><path d="M18 84 Q50 77 82 84"/></g>';
  const eyes={happy:'<circle cx="38" cy="50" r="5"/><circle cx="62" cy="50" r="5"/>',grumpy:'<circle cx="38" cy="52" r="4.5"/><circle cx="62" cy="52" r="4.5"/><path d="M30 42 L45 47 M70 42 L55 47" stroke="#151515" stroke-width="4" stroke-linecap="round"/>',surprised:'<circle cx="38" cy="49" r="7" fill="#fff" stroke="#151515" stroke-width="3"/><circle cx="62" cy="49" r="7" fill="#fff" stroke="#151515" stroke-width="3"/><circle cx="38" cy="49" r="3"/><circle cx="62" cy="49" r="3"/>',sleepy:'<path d="M31 51 Q38 56 45 51 M55 51 Q62 56 69 51" stroke="#151515" stroke-width="4" fill="none" stroke-linecap="round"/>'}[b.face]||'';
  const mouth={happy:'<path d="M40 64 Q50 74 60 64" stroke="#151515" stroke-width="4" fill="none" stroke-linecap="round"/>',grumpy:'<path d="M40 70 Q50 62 60 70" stroke="#151515" stroke-width="4" fill="none" stroke-linecap="round"/>',surprised:'<ellipse cx="50" cy="68" rx="6" ry="7" fill="#151515"/>',sleepy:'<path d="M44 67 H56" stroke="#151515" stroke-width="4" stroke-linecap="round"/><text x="70" y="34" font-size="14" font-weight="900" fill="#fff">z</text>'}[b.face]||'';
  return '<svg viewBox="0 0 100 100" class="vh-blob" aria-label="'+esc(b.colour+' Bloobie, '+b.pattern+', '+b.face)+'"><defs><clipPath id="vhb"><path d="M50 8 C78 8 92 34 92 60 C92 84 74 94 50 94 C26 94 8 84 8 60 C8 34 22 8 50 8Z"/></clipPath></defs><path d="M50 8 C78 8 92 34 92 60 C92 84 74 94 50 94 C26 94 8 84 8 60 C8 34 22 8 50 8Z" fill="'+c+'" stroke="#0007" stroke-width="2"/><g clip-path="url(#vhb)">'+pat+'</g><ellipse cx="36" cy="26" rx="10" ry="6" fill="#fff" opacity=".35"/><g fill="#151515">'+eyes+'</g>'+mouth+'</svg>';
 }
 const money=p=>'£'+Math.round((p||0)/100).toLocaleString('en-GB');
 const mmss=ms=>{const t=Math.max(0,Math.ceil(ms/1000));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
 const logo=g=>g?.art?.logo?'<img class="vh-logo-img" src="'+esc(g.art.logo)+'" alt="Vault Heist">':'<div class="vh-logo">VAULT <b>HEIST</b></div>';

 // ---- local (per device) state ----
 let L={id:'',tab:'blueprint',page:0,pinned:[],sel:{},keypad:{},switches:{},colours:{},bloobie:{},holding:null,lastHint:0};
 const local=m=>{if(L.id!==m.id)L={id:m.id,tab:'blueprint',page:0,pinned:[],sel:{},keypad:{},switches:{},colours:{},bloobie:{},holding:null,lastHint:0};return L};

 // ---- sound effects (synthesised; no files). TV plays everything, phones only their own strike. ----
 let actx=null,heard={id:'',n:0,tick:-1};
 function tone(f,dur,{type='sine',vol=.18,at=0,to=null}={}){
  try{actx=actx||new (root.AudioContext||root.webkitAudioContext)();if(actx.state==='suspended')actx.resume();const t=actx.currentTime+at,o=actx.createOscillator(),g=actx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(actx.destination);o.start(t);o.stop(t+dur+.02)}catch{}
 }
 const SFX={
  step:()=>{tone(880,.12,{type:'triangle'});tone(1320,.14,{type:'triangle',at:.08})},
  cracked:()=>[660,880,1100,1320].forEach((f,i)=>tone(f,.25,{type:'triangle',at:i*.07})),
  strike:()=>{tone(140,.45,{type:'sawtooth',vol:.22});tone(110,.5,{type:'square',vol:.12,at:.05})},
  power:()=>tone(600,1.1,{type:'sawtooth',vol:.2,to:40}),
  chaos:()=>{tone(300,.2,{type:'square',vol:.12});tone(450,.2,{type:'square',vol:.12,at:.22})},
  open:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,.5,{type:'triangle',at:i*.12})),
  lockdown:()=>{for(let i=0;i<3;i++)tone(220,.35,{type:'sawtooth',vol:.2,at:i*.45,to:150})},
  tick:()=>tone(1500,.05,{type:'square',vol:.07})
 };
 function sounds(m,g){
  if(typeof document==='undefined'||m.settings?.sound===false)return;
  const ev=g.events||[];
  if(heard.id!==m.id){heard={id:m.id,n:ev.length?ev.at(-1).at:0,tick:-1};return}
  const fresh=ev.filter(e=>e.at>heard.n);if(!fresh.length)return;heard.n=fresh.at(-1).at;
  const tv=m.mainScreen;
  for(const e of fresh.slice(-2)){
   if(e.kind==='strike'&&(tv||e.playerId===g.me))SFX.strike();
   if(!tv)continue;
   if(e.kind==='step')(e.cracked?SFX.cracked:SFX.step)();
   if(e.kind==='chaos')(e.chaos==='power'?SFX.power:SFX.chaos)();
   if(e.kind==='open')SFX.open();
   if(e.kind==='lockdown')SFX.lockdown();
  }
 }
 // ---- clock (one shared interval updates every [data-vh-clock]) ----
 let clockFn=()=>Date.now(),clockState=null;
 function paintClock(){
  if(typeof document==='undefined'||!clockState)return;
  const m=clockState,left=m.paused?m.remaining:m.deadline?m.deadline-clockFn():0;
  if(m.mainScreen&&m.phase==='crack'&&!m.paused&&m.settings?.sound!==false){const sec=Math.ceil(left/1000);if(sec<=10&&sec>0&&sec!==heard.tick){heard.tick=sec;SFX.tick()}}
  document.querySelectorAll('[data-vh-clock]').forEach(el=>{const t=mmss(left);if(el.textContent!==t)el.textContent=t;el.classList.toggle('urgent',m.phase==='crack'&&left<=30000)});
 }
 if(typeof setInterval==='function'&&typeof document!=='undefined')setInterval(paintClock,250);

 const pname=(g,id)=>g.players.find(p=>p.id===id)?.name||'';
 const recentChaos=(g,now)=>{const e=g.events.filter(x=>x.kind==='chaos').at(-1);return e&&now-e.at<4000?e:null};
 const recentStrike=(g,now)=>{const e=g.events.filter(x=>x.kind==='strike').at(-1);return e&&now-e.at<2500?e:null};

 // ---------- TV elements ----------
 function tvElement(e,g){
  const st=e.state||{},title=e.title||e.type;let body='';
  if(e.type==='wires')body='<div class="vh-wires">'+st.wires.map((c,i)=>'<i class="'+(st.cut.includes(i)?'cut':'')+'" style="--w:'+COLOUR[c]+'"></i>').join('')+'</div>';
  if(e.type==='symbols')body='<div class="vh-grid3">'+st.grid.map(s=>'<i class="'+(st.pressed===s?'on':'')+'">'+GLYPH[s]+'</i>').join('')+'</div>';
  if(e.type==='button')body='<div class="vh-bigbtn'+(st.pressed?' pressed':'')+'" style="--b:'+COLOUR[st.colour]+'"><span>'+esc(st.label)+'</span></div>';
  if(e.type==='dial')body='<div class="vh-dial">'+Array.from({length:10},(_,i)=>{const a=i/10*2*Math.PI-Math.PI/2;return '<em style="left:'+(50+42*Math.cos(a))+'%;top:'+(50+42*Math.sin(a))+'%" class="'+(i===st.position?'on':'')+'">'+i+'</em>'}).join('')+'<b>'+st.position+'</b></div>';
  if(e.type==='keypad')body='<div class="vh-keypad"><div class="vh-screen">'+esc((st.entered||'').padEnd(4,'·'))+'</div><div class="vh-keys">'+[1,2,3,4,5,6,7,8,9,'✱',0,'#'].map(k=>'<i>'+k+'</i>').join('')+'</div></div>';
  if(e.type==='switches')body='<div class="vh-switches">'+st.switches.map(u=>'<i class="'+(u?'up':'down')+'"><b></b></i>').join('')+'</div>';
  if(e.type==='handles')body='<div class="vh-handles">'+e.operators.map(id=>'<span class="'+((st.holding||[]).includes(id)?'holding':'')+'">'+esc(pname(g,id))+((st.holding||[]).includes(id)?' · HOLDING':'')+'</span>').join('')+'</div>';
  if(e.type==='keyring')body='<div class="vh-keyring">'+st.keys.map((k,i)=>'<span class="'+(st.turned===i?'turned':'')+'">'+keySVG(k)+'</span>').join('')+'</div>';
  if(e.type==='colours')body='<div class="vh-pads">'+st.pads.map(c=>'<i style="--p:'+PADC[c]+'"></i>').join('')+'</div>'+(st.entered&&st.entered.length?'<div class="vh-entered">'+st.entered.map(c=>'<i style="--p:'+PADC[c]+'"></i>').join('')+'</div>':'');
  if(e.type==='bloobie')body='<div class="vh-bloobie">'+bloobieSVG(st)+'</div>';
  return '<div class="vh-el vh-el-'+e.type+(e.cracked?' cracked':'')+(e.slot.w===2?' wide':'')+'" style="grid-column:'+(e.slot.col+1)+' / span '+e.slot.w+';grid-row:'+(e.slot.row+1)+'"><h4><span>SLOT '+e.slot.n+'</span> '+esc(title.toUpperCase())+'</h4>'+(e.cracked?'<em class="vh-ok">✓</em>':'')+body+'</div>';
 }
 function plate(d){
  return '<div class="vh-el vh-plate wide" style="grid-column:'+(d.plate.col+1)+' / span 2;grid-row:'+(d.plate.row+1)+'"><h4>LAMP BOARD</h4><div class="vh-lamps">'+d.lamps.map(c=>'<i class="'+(c?'lit':'dark')+'" style="--l:'+(COLOUR[c]||'#1e2a31')+'"></i>').join('')+'</div><div class="vh-serial"><small>MODEL '+esc(d.model)+' · SERIAL</small><b>'+esc(d.serial)+'</b></div></div>';
 }
 function door(d,g){return '<div class="vh-door"><div class="vh-doorplate">MODEL '+esc(d.model)+' · SN '+esc(d.serial)+'</div><div class="vh-doorgrid">'+plate(d)+d.elements.map(e=>tvElement(e,g)).join('')+'</div></div>'}
 function strikesHTML(d){return '<span class="vh-strikes">STRIKES'+Array.from({length:d.maxStrikes},(_,i)=>'<i class="'+(i<d.strikes?'on':'')+'"></i>').join('')+'</span>'}

 function results(m,g,av,phone){
  const p=g.payout;if(!p)return '';
  const rows=[['The bag',p.bagPence,''],['Vault bonus',p.vaultBonusPence,''],['Time bonus',p.timeBonusPence,''],['Strikes',-p.strikePence,'neg']];
  return '<div class="vh-results'+(phone?' phone':'')+'"><h2>'+(p.opened?'VAULT CRACKED':'LOCKDOWN')+'</h2><p>'+(p.opened?'Everyone takes an equal share of the haul.':'The door slammed shut, but you keep what was in the bag.')+'</p>'+
   '<div class="vh-break">'+rows.filter(r=>r[1]||r[0]==='The bag').map(r=>'<div class="'+r[2]+'"><span>'+r[0]+'</span><b>'+(r[1]<0?'−'+money(-r[1]):money(r[1]))+'</b></div>').join('')+'<div class="total"><span>Each player</span><b>'+money(p.totalPence)+'</b></div></div>'+
   (phone?'':'<div class="vh-share">'+g.players.map(x=>'<div><span class="vh-av">'+av(x)+'</span><b>'+esc(x.name)+'</b><em>'+money(p.totalPence)+'</em></div>').join('')+'</div>')+
   ((g.awards||[]).length?'<div class="vh-awards">'+g.awards.map(a=>'<span>'+a.icon+' <b>'+esc(a.title)+'</b> '+esc(a.recipients.join(' & '))+'</span>').join('')+'</div>':'')+'</div>';
 }

 function renderTV(m,g,av,now){
  const d=g.door,ph=m.phase,strike=recentStrike(g,now);
  const total=d.stepsTotal,done=d.stepsDone;
  const caption=(m.cues&&m.cues[0])?m.cues[0].text:ph==='briefing'?'Find your job card and read your blueprint.':'';
  const players='<div class="vh-players">'+g.players.map(p=>{const last=g.events.filter(e=>(e.playerIds||[e.playerId]).includes(p.id)).at(-1);const s=last&&now-last.at<4000?(last.kind==='strike'?'<em class="bad">STRIKE</em>':'<em class="good">✓ STEP DONE</em>'):'<em>'+p.steps+' step'+(p.steps===1?'':'s')+'</em>';return '<div class="vh-p'+(last&&now-last.at<4000?' recent':'')+'"><span class="vh-av">'+av(p)+'</span><div><b>'+esc(p.name)+'</b>'+s+'</div></div>'}).join('')+'</div>';
  let overlay='';
  if(ph==='briefing')overlay='<div class="vh-overlay vh-brief"><h2>THE BRIEFING</h2><ol><li><span>Open your <b>blueprint</b>. Page 1 says which parts of the door are yours.</span></li><li><span>Find the manual pages for <b>Model '+esc(d.model)+'</b>. Other models are fakes.</span></li><li><span>Find the <b>sequence page</b>: the steps must go in that order.</span></li><li><span>Read pages out loud. Most of your pages are for someone else!</span></li></ol><div class="vh-countdown">Cracking starts in <b data-vh-clock>—</b></div></div>';
  if(ph==='open'||ph==='lockdown')overlay='<div class="vh-overlay vh-end '+ph+'"><h2>'+(ph==='open'?'VAULT OPEN!':'LOCKDOWN')+'</h2><div class="vh-bigmoney">'+money(g.payout?.totalPence)+'<small>each</small></div></div>';
  if(m.done)overlay='<div class="vh-overlay vh-final">'+results(m,g,av,false)+'</div>';
  return '<section class="vh-tv vh-phase-'+esc(ph)+(g.power===false?' vh-power-off':'')+'"'+(g.art?.background?' style="--vh-bg:url('+esc(g.art.background)+')"':'')+'><div class="vh-canvas">'+
   '<header class="vh-head">'+logo(g)+'<div class="vh-pill">MODEL '+esc(d.model)+' · '+esc(String(g.difficulty).toUpperCase())+'</div><div class="vh-timer"><b data-vh-clock>'+mmss(d.timerSeconds*1000)+'</b>'+strikesHTML(d)+'</div></header>'+
   '<aside class="vh-pot"><small>IN THE BAG</small><b>'+money(d.banked)+'</b><span>of '+money(30000)+'</span><hr><small>OPEN IT FOR</small><span>+'+money(d.vaultBonusPence)+' bonus<br>+ up to '+money(d.timeBonusPence)+' for speed<br><i>−'+money(d.strikePence)+' a strike</i></span></aside>'+
   door(d,g)+
   '<aside class="vh-steps"><small>STEPS CRACKED</small><div>'+Array.from({length:total},(_,i)=>'<i class="'+(i<done?'d':'')+'"></i>').join('')+'</div><b>'+done+' of '+total+'</b></aside>'+
   players+'<div class="vh-caption"><span class="vh-ai">'+(g.art?.nova?'<img class="vh-ai-img" src="'+esc(g.art.nova)+'" alt="Nova" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><i hidden aria-hidden="true">✦</i>':'<i aria-hidden="true">✦</i>')+'</span><div><small>NOVA</small><p>'+esc(caption)+'</p></div></div>'+
   (g.power===false?'<div class="vh-blackout"><b>⚡ POWER CUT</b><span>Work from memory. Keep talking.</span></div>':'')+(strike?'<div class="vh-flash">STRIKE!</div>':'')+(m.paused?'<div class="vh-paused">Paused</div>':'')+overlay+
  '</div></section>';
 }

 // ---------- phone ----------
 function miniMap(d,mine){
  return '<div class="vh-mini">'+'<i class="plate" style="grid-column:'+(d.plate.col+1)+' / span 2;grid-row:'+(d.plate.row+1)+'">lamps</i>'+d.elements.map(e=>'<i class="'+(mine.includes(e.id)?'mine':'')+'" style="grid-column:'+(e.slot.col+1)+' / span '+e.slot.w+';grid-row:'+(e.slot.row+1)+'">'+e.slot.n+'</i>').join('')+'</div>';
 }
 function pageHTML(pg,g){
  if(pg.kind==='role'){const mine=g.mine;return '<div class="vh-page role"><small>RESPONSIBILITY CARD</small><h3>You operate:</h3>'+miniMap(g.door,pg.elements)+(mine.length?'<ul>'+mine.map(e=>'<li><b>'+esc(e.title)+'</b> (slot '+e.slot.n+')'+(e.partner?' with <b>'+esc(pname(g,e.partner))+'</b>':'')+'</li>').join('')+'</ul>':'<p>No controls this time. Your pages are your job: read them to the team.</p>')+'<p class="muted">Your other pages help someone else. Some of them are fakes.</p></div>'}
  if(pg.kind==='sequence')return '<div class="vh-page seq"><span class="vh-badge">MODEL '+esc(pg.model)+'</span><small>SEQUENCE'+(pg.of>1?' · PART '+pg.half+' OF '+pg.of:'')+'</small><h3>Order of steps</h3><ol>'+pg.steps.map(s=>'<li value="'+s.n+'">'+esc(s.text)+'</li>').join('')+'</ol>'+(pg.of>1?'<p class="muted">'+(pg.half===1?'Someone else has the rest of the list.':'Someone else has the start of the list.')+'</p>':'')+'</div>';
  if(pg.kind==='manual')return '<div class="vh-page manual"><span class="vh-badge">MODEL '+esc(pg.model)+'</span><small>MANUAL · '+esc(pg.title.toUpperCase())+' · SLOT '+pg.slot+'</small><h3>'+esc(pg.title)+'</h3>'+(pg.intro?'<p><b>'+esc(pg.intro)+'</b></p>':'')+pg.sections.map(s=>(s.heading?'<h5>'+esc(s.heading)+'</h5>':'')+'<ul>'+s.lines.map(l=>'<li>'+esc(l)+'</li>').join('')+'</ul>').join('')+'</div>';
  return '';
 }
 function blueprint(m,g,l){
  const pages=g.pages||[];if(!pages.length)return '';
  l.page=Math.min(Math.max(0,l.page),pages.length-1);const pg=pages[l.page],pinned=l.pinned.includes(pg.id);
  const pins=l.pinned.map(id=>pages.findIndex(p=>p.id===id)).filter(i=>i>=0);
  return '<div class="vh-book"><div class="vh-pagenav"><button type="button" data-vh-page="'+(l.page-1)+'"'+(l.page?'':' disabled')+' aria-label="Previous page">◂</button><b>PAGE '+(l.page+1)+' OF '+pages.length+'</b><button type="button" data-vh-page="'+(l.page+1)+'"'+(l.page<pages.length-1?'':' disabled')+' aria-label="Next page">▸</button>'+(pg.kind!=='role'?'<button type="button" class="vh-pin'+(pinned?' on':'')+'" data-vh-pin="'+esc(pg.id)+'">📌 '+(pinned?'Pinned':'Pin')+'</button>':'')+'</div>'+
   (pins.length?'<div class="vh-pins">'+pins.map(i=>'<button type="button" data-vh-page="'+i+'" class="'+(i===l.page?'on':'')+'">📌 '+(i+1)+'</button>').join('')+'</div>':'')+pageHTML(pg,g)+'</div>';
 }
 function control(e,g,m,l,locked){
  const st=e.state||{},sel=l.sel[e.id],dis=locked||e.cracked||m.phase!=='crack'?' disabled':'';
  const hint=g.hint&&g.hint.kind==='answer'&&g.hint.element===e.id?g.hint.answer:undefined;
  const glow=v=>hint!==undefined&&JSON.stringify(hint)===JSON.stringify(v)?' glow':'';
  let body='';
  if(e.type==='wires')body='<div class="vh-cwires">'+st.wires.map((c,i)=>'<button type="button" data-vh-sel="'+e.id+'" data-vh-v="'+i+'" class="'+(sel===i?'on':'')+(st.cut.includes(i)?' cut':'')+glow(i)+'" style="--w:'+COLOUR[c]+'"'+dis+'><span>'+ORD[i]+'</span></button>').join('')+'</div><button type="button" class="vh-go" data-vh-act="'+e.id+'" data-vh-v="'+(sel??'')+'"'+(sel===undefined?' disabled':dis)+'>✂️ Cut the '+(sel===undefined?'…':ORD[sel])+' wire</button>';
  if(e.type==='symbols')body='<div class="vh-cgrid">'+st.grid.map(s=>'<button type="button" data-vh-sel="'+e.id+'" data-vh-v="&quot;'+s+'&quot;" class="'+(sel===s?'on':'')+(st.pressed===s?' pressed':'')+glow(s)+'"'+dis+'>'+GLYPH[s]+'</button>').join('')+'</div><button type="button" class="vh-go" data-vh-act="'+e.id+'" data-vh-v="&quot;'+(sel||'')+'&quot;"'+(sel===undefined?' disabled':dis)+'>Press '+(sel?GLYPH[sel]:'…')+'</button>';
  if(e.type==='button')body='<button type="button" class="vh-cbtn" style="--b:'+COLOUR[st.colour]+'" data-vh-act="'+e.id+'" data-vh-v="null"'+dis+'><span>'+esc(st.label)+'</span></button><p class="muted center">Pressing sends straight away. Timing can matter!</p>';
  if(e.type==='dial')body='<div class="vh-cdial">'+Array.from({length:10},(_,i)=>{const a=i/10*2*Math.PI-Math.PI/2;return '<button type="button" data-vh-sel="'+e.id+'" data-vh-v="'+i+'" class="'+(sel===i?'on':'')+(st.position===i?' at':'')+glow(i)+'" style="left:'+(50+40*Math.cos(a))+'%;top:'+(50+40*Math.sin(a))+'%"'+dis+'>'+i+'</button>'}).join('')+'<b>'+(sel??st.position)+'</b></div><button type="button" class="vh-go" data-vh-act="'+e.id+'" data-vh-v="'+(sel??'')+'"'+(sel===undefined?' disabled':dis)+'>Set the dial to '+(sel??'…')+'</button>';
  if(e.type==='keypad'){const v=l.keypad[e.id]||'';body='<div class="vh-cscreen'+(hint!==undefined?' glow':'')+'">'+esc(v.padEnd(4,'·'))+(hint!==undefined?'<small>'+esc(hint)+'</small>':'')+'</div><div class="vh-ckeys">'+[1,2,3,4,5,6,7,8,9,'⌫',0,'C'].map(k=>'<button type="button" data-vh-key="'+e.id+'" data-vh-k="'+k+'"'+dis+'>'+k+'</button>').join('')+'</div><button type="button" class="vh-go" data-vh-act="'+e.id+'" data-vh-v="&quot;'+v+'&quot;"'+(v.length?dis:' disabled')+'>Enter code</button>'}
  if(e.type==='switches'){const v=l.switches[e.id]||st.switches;body='<div class="vh-cswitches">'+v.map((u,i)=>'<button type="button" data-vh-sw="'+e.id+'" data-vh-i="'+i+'" class="'+(u?'up':'down')+(hint!==undefined&&hint[i]===u?' glow':'')+'"'+dis+'><b></b><span>'+(u?'UP':'DOWN')+'</span></button>').join('')+'</div><button type="button" class="vh-go" data-vh-act="'+e.id+'" data-vh-v="'+esc(JSON.stringify(v))+'"'+dis+'>Set the switches</button>'}
  if(e.type==='handles'){const h=st.holding||[],partner=e.partner?pname(g,e.partner):'';body='<button type="button" class="vh-hold'+(h.includes(g.me)?' on':'')+'" data-vh-hold="'+e.id+'"'+dis+'><b>HOLD</b><span>KEEP YOUR<br>THUMB DOWN</span></button><p class="center">'+(partner?(h.includes(e.partner)?'<b class="good">'+esc(partner)+' is holding!</b>':'Waiting for <b>'+esc(partner)+'</b>…'):'')+'</p>'}
  if(e.type==='keyring')body='<div class="vh-ckeyring">'+st.keys.map((k,i)=>'<button type="button" data-vh-sel="'+e.id+'" data-vh-v="'+i+'" class="'+(sel===i?'on':'')+glow(i)+'"'+dis+'>'+keySVG(k)+'<span>'+esc(k.colour)+'<br>'+esc(k.shape)+'</span></button>').join('')+'</div><button type="button" class="vh-go" data-vh-act="'+e.id+'" data-vh-v="'+(sel??'')+'"'+(sel===undefined?' disabled':dis)+'>🔑 Turn the '+(sel===undefined?'…':esc(st.keys[sel].colour))+' key</button>';
  if(e.type==='colours'){const v=l.colours[e.id]||[];body='<div class="vh-cseq'+(hint!==undefined?' glow':'')+'">'+(v.length?v.map(c=>'<i style="--p:'+PADC[c]+'"></i>').join(''):'<span class="muted">Tap the pads in order</span>')+'</div>'+(hint!==undefined?'<p class="center muted">'+esc(hint.join(', '))+'</p>':'')+'<div class="vh-cpads">'+st.pads.map(c=>'<button type="button" data-vh-pad="'+e.id+'" data-vh-c="'+c+'" style="--p:'+PADC[c]+'"'+dis+'><span>'+c+'</span></button>').join('')+'</div><div class="vh-row"><button type="button" class="vh-ghost" data-vh-padclear="'+e.id+'"'+dis+'>Clear</button><button type="button" class="vh-go" data-vh-act="'+e.id+'" data-vh-v="'+esc(JSON.stringify(v))+'"'+(v.length?dis:' disabled')+'>Send '+v.length+' tap'+(v.length===1?'':'s')+'</button></div>'}
  if(e.type==='bloobie'){const v=l.bloobie[e.id]||{colour:st.colour,pattern:st.pattern,face:st.face},opt=(k,list)=>'<div class="vh-bopts">'+list.map(x=>'<button type="button" data-vh-blob="'+e.id+'" data-vh-k="'+k+'" data-vh-x="'+x+'" class="'+(v[k]===x?'on':'')+(hint!==undefined&&hint[k]===x?' glow':'')+'"'+(k==='colour'?' style="--p:'+BLOBC[x]+'"':'')+dis+'>'+(k==='colour'?'<i></i>':'')+x+'</button>').join('')+'</div>';body='<div class="vh-cblob">'+bloobieSVG(v)+'</div><h5>Colour</h5>'+opt('colour',['purple','pink','green','blue','orange','black'])+'<h5>Pattern</h5>'+opt('pattern',['plain','spots','stripes'])+'<h5>Face</h5>'+opt('face',['happy','grumpy','surprised','sleepy'])+'<button type="button" class="vh-go" data-vh-act="'+e.id+'" data-vh-v="'+esc(JSON.stringify(v))+'"'+dis+'>Lock in this Bloobie</button>'}
  return '<div class="vh-ctl'+(e.cracked?' cracked':'')+'"><h4>'+esc(e.title)+' <span>slot '+e.slot.n+'</span>'+(e.cracked?' <em>✓ Cracked</em>':'')+'</h4>'+body+'</div>';
 }
 function renderPhone(m,g,av,now,locked,host){
  const l=local(m),me=g.players.find(p=>p.id===g.me);
  if(!me)return '<section class="vh-phone"><div class="vh-top">'+logo(g)+'</div><p class="vh-note">Watch the TV. The team is cracking the vault!</p></section>';
  const d=g.door,strike=recentStrike(g,now),mineStrike=strike&&strike.playerId===g.me;
  const ch=recentChaos(g,now),chaosNote=!ch?'':ch.chaos==='power'?'⚡ Power cut on the TV!':(ch.playerIds||[]).includes(g.me)?(ch.chaos==='shuffle'?'🌀 Your pages were shuffled!':'🔀 One of your pages was swapped!'):'';
  if(m.done||m.phase==='open'||m.phase==='lockdown')return '<section class="vh-phone"><div class="vh-top"><span class="vh-av">'+av(me)+'</span><b>'+esc(me.name)+'</b></div>'+results(m,g,av,true)+'<p class="vh-note">Look at the TV!</p></section>';
  if(m.phase==='briefing'&&l.tab==='controls'&&!g.mine.length)l.tab='blueprint';
  const tabs='<nav class="vh-tabs"><button type="button" data-vh-tab="blueprint" class="'+(l.tab==='blueprint'?'on':'')+'">📘 Blueprint <small>'+g.pages.length+'</small></button><button type="button" data-vh-tab="controls" class="'+(l.tab==='controls'?'on':'')+'">🎛️ My controls <small>'+g.mine.length+'</small></button></nav>';
  const body=l.tab==='controls'?(g.mine.length?g.mine.map(e=>control(e,g,m,l,locked)).join(''):'<p class="vh-note">You have no controls this time. Your blueprint pages are your job: read them out to the team.</p>')+(m.phase==='briefing'?'<p class="vh-note">Controls unlock when the briefing ends.</p>':''):blueprint(m,g,l);
  const begin=m.phase==='briefing'&&host?'<button type="button" class="vh-go vh-begin" data-vh-begin>Everyone ready? Start cracking now</button>':'';
  const hint=g.canHint&&m.phase==='crack'?'<div class="vh-hint">'+(g.hint?'<p>💡 '+esc(g.hint.text)+'</p>':'')+'<button type="button" data-vh-hint>💡 '+(g.hint?'Another hint':'I need a hint')+'</button></div>':'';
  return '<section class="vh-phone vh-phase-'+esc(m.phase)+'"><div class="vh-top"><span class="vh-av">'+av(me)+'</span><div><b>'+esc(me.name)+'</b><small>'+(m.phase==='briefing'?'BRIEFING · READ YOUR PAGES':'MODEL '+esc(d.model)+' · '+d.stepsDone+'/'+d.stepsTotal+' STEPS')+'</small></div><div class="vh-tclock"><b data-vh-clock>—</b>'+strikesHTML(d)+'</div></div>'+tabs+'<div class="vh-pbody">'+body+'</div>'+begin+hint+(strike?'<div class="vh-pflash">'+(mineStrike?'STRIKE! That was you.':'STRIKE!')+'</div>':'')+(chaosNote?'<div class="vh-pflash vh-chaos">'+chaosNote+'</div>':'')+(m.paused?'<footer class="vh-paused">Game paused</footer>':'')+'</section>';
 }

 function render(el,m,opts={}){
  if(!m?.vault)return;
  clockFn=opts.serverNow||clockFn;clockState=m;
  const g=m.vault,av=opts.avatarMarkup||(()=>''),now=clockFn(),locked=m.paused||!!opts.offline;
  sounds(m,g);
  if(m.mainScreen){el.innerHTML=renderTV(m,g,av,now);paintClock();return}
  el.innerHTML=renderPhone(m,g,av,now,locked,!!opts.host);paintClock();
  const l=local(m),rerender=()=>render(el,m,opts);
  const send=(type,value)=>Promise.resolve(opts.command?.(type,value));
  el.querySelectorAll('[data-vh-tab]').forEach(b=>b.addEventListener('click',()=>{l.tab=b.dataset.vhTab;rerender()}));
  el.querySelectorAll('[data-vh-page]').forEach(b=>b.addEventListener('click',()=>{l.page=Number(b.dataset.vhPage);rerender()}));
  el.querySelectorAll('[data-vh-pin]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.vhPin;l.pinned=l.pinned.includes(id)?l.pinned.filter(x=>x!==id):[...l.pinned,id];rerender()}));
  el.querySelectorAll('[data-vh-sel]').forEach(b=>b.addEventListener('click',()=>{l.sel[b.dataset.vhSel]=JSON.parse(b.dataset.vhV);rerender()}));
  el.querySelectorAll('[data-vh-key]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.vhKey,k=b.dataset.vhK,v=l.keypad[id]||'';l.keypad[id]=k==='C'?'':k==='⌫'?v.slice(0,-1):(v+k).slice(0,6);rerender()}));
  el.querySelectorAll('[data-vh-sw]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.vhSw,e=g.mine.find(x=>x.id===id),v=(l.switches[id]||e.state.switches).slice();v[Number(b.dataset.vhI)]=!v[Number(b.dataset.vhI)];l.switches[id]=v;rerender()}));
  el.querySelectorAll('[data-vh-pad]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.vhPad;l.colours[id]=(l.colours[id]||[]).concat(b.dataset.vhC).slice(0,6);rerender()}));
  el.querySelectorAll('[data-vh-padclear]').forEach(b=>b.addEventListener('click',()=>{delete l.colours[b.dataset.vhPadclear];rerender()}));
  el.querySelectorAll('[data-vh-blob]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.vhBlob,e=g.mine.find(x=>x.id===id),cur=l.bloobie[id]||{colour:e.state.colour,pattern:e.state.pattern,face:e.state.face};l.bloobie[id]={...cur,[b.dataset.vhK]:b.dataset.vhX};rerender()}));
  el.querySelectorAll('[data-vh-act]').forEach(b=>b.addEventListener('click',()=>{
   if(b.disabled)return;b.disabled=true;const id=b.dataset.vhAct;let value=null;try{value=JSON.parse(b.dataset.vhV)}catch{}
   delete l.sel[id];delete l.keypad[id];delete l.switches[id];delete l.colours[id];
   send('vaultAct',{element:id,value}).finally(()=>{if(b.isConnected)b.disabled=false});
  }));
  el.querySelectorAll('[data-vh-hold]').forEach(b=>{
   const id=b.dataset.vhHold;
   const down=ev=>{if(b.disabled)return;ev.preventDefault();if(l.holding===id)return;l.holding=id;send('vaultAct',{element:id,hold:true})};
   b.addEventListener('pointerdown',down);b.addEventListener('contextmenu',ev=>ev.preventDefault());
  });
  el.querySelectorAll('[data-vh-begin]').forEach(b=>b.addEventListener('click',()=>{b.disabled=true;send('vaultBegin').finally(()=>{if(b.isConnected)b.disabled=false})}));
  el.querySelectorAll('[data-vh-hint]').forEach(b=>b.addEventListener('click',()=>{b.disabled=true;send('vaultHint').finally(()=>{if(b.isConnected)b.disabled=false})}));
  // A redraw can replace the hold button mid-press, so release is caught on the window.
  if(typeof window!=='undefined'&&!root.__vhRelease){root.__vhRelease=true;const up=()=>{if(L.holding){const id=L.holding;L.holding=null;Promise.resolve(lastOpts.command?.('vaultAct',{element:id,hold:false})).catch(()=>{})}};window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);window.addEventListener('blur',up)}
  lastOpts=opts;
 }
 let lastOpts={};
 const api={render,money,mmss};if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBVaultUI=api;
})(typeof globalThis==='object'?globalThis:this);
