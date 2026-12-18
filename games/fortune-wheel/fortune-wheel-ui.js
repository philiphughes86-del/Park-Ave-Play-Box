'use strict';
// Fortune Wheel 0.7 screens (approved mockup v2, 18 Dec 2026). Pure markup helpers shared by
// the TV and phone renderers in lan-client.js; no DOM access and no game authority here.
(function(root){
 const geo=typeof module==='object'&&module.exports?require('./fortune-wheel-geometry'):root.PAPBFortuneGeometry;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const pts=v=>Number(v||0).toLocaleString('en-GB');
 const VOWELS='AEIOU',CONSONANTS=[...'BCDFGHJKLMNPQRSTVWXYZ'],ALPHABET=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
 // One colour per base value everywhere on the wheel; scaled rounds keep the base colour.
 const valueFill={250:'#1d7f86',500:'#2f5d9a',750:'#d0596b',1000:'#7a3f9e',1250:'#c9862f'};
 const tagLabel={'FREE SPIN':'FREE SPIN','BANKRUPT SHIELD':'SHIELD','GOLDEN TICKET':'TICKET','DOUBLE UP':'×2','BONUS':'BONUS','BOX':'BOX','GAMBLE':'GAMBLE'};
 const roundName=s=>s.plan?.[Math.min(s.round,s.plan.length-1)]?.name||'Fortune Wheel';
 const sideName=p=>p?.activeMember||p?.name||'';
 // Original round badges and fixed palettes. The wheel values, timers and team colours are independent.
 const roundThemes=Object.freeze({
  quick:{name:'Quick Fire',accent:'#ffab4d',glow:'#b83814',deep:'#411808'},
  classic:{name:'Classic Solve',accent:'#f6c96e',glow:'#9b2647',deep:'#4a1426'},
  treasure:{name:'Treasure Wheel',accent:'#82e5a7',glow:'#18754a',deep:'#0c3825'},
  mystery:{name:'Mystery Wheel',accent:'#d4a0ff',glow:'#6233a4',deep:'#2d164c'},
  stakes:{name:'High Stakes',accent:'#ff8f80',glow:'#aa1f30',deep:'#420e20'},
  dash:{name:'Final Dash',accent:'#8fd4ff',glow:'#2358ae',deep:'#102d58'},
  bank:{name:'Spin & Solve',accent:'#82e8df',glow:'#16797d',deep:'#103d45'},
  double:{name:'Double Trouble',accent:'#ffb77b',glow:'#812a85',deep:'#401542'},
  rush:{name:'Letter Rush',accent:'#c6ee7d',glow:'#4c7f24',deep:'#243b13'},
  blind:{name:'Blind Fortune',accent:'#a9acff',glow:'#383d8a',deep:'#1a1d45'},
  finale:{name:'Fortune Finale',accent:'#ffdd8c',glow:'#886022',deep:'#251b0d'}
 });
 function roundBrand(m){const s=m.wheelGame;if(!s)return null;const stage=s.introStage;
  if(m.phase==='intro'&&!['round','category','categorySpin','finale'].includes(stage))return null;
  const id=stage==='finale'&&m.phase==='intro'||['bonusPick','bonus','bonusEnd'].includes(m.phase)?'finale':s.roundType;
  return Object.hasOwn(roundThemes,id)?{id,...roundThemes[id]}:null;
 }
 function roundBrandAttrs(m){const b=roundBrand(m);return b?' data-fw-theme="'+b.id+'" style="--fw-round-accent:'+b.accent+';--fw-round-glow:'+b.glow+';--fw-round-deep:'+b.deep+'"':'';}
 function roundLogo(m,compact=false){const b=roundBrand(m);if(!b)return '';return '<span class="fw-round-brand'+(compact?' compact':'')+'"><img src="/assets/wheel/rounds/'+b.id+'.webp" alt="'+esc(b.name)+'" draggable="false" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden class="fw-round-fallback">'+esc(b.name)+'</span></span>';}


 function wheelVisible(s,m,isTV){if(['quick','quickSolve','bonusPick','bonus','bonusEnd','intro','dashLetter','dashSolve','roundEnd','done'].includes(m.phase)||s.roundType==='dash')return false;if(isTV)return true;return (m.phase==='choose'&&!s.onlyVowelsRemain&&!!m.actionWindow)||(m.phase==='spin'&&m.playerIndex===s.turn);}

 function wheel(s,m,opts={}){
  if(typeof opts==='boolean')opts={phone:opts};
  const R=300,phone=!!opts.phone,top=-R-16,height=16+R*(phone?.56:.5);
  const last=s.lastSpin,idx=last?.index??0,rest=last?geo.rest(s.wheel,idx,last.offset):geo.rest(s.wheel,7,0),
   previous=last?.previous==null?rest:geo.rest(s.wheel,last.previous,last.previousOffset),stop=previous+1800+((rest-previous+360)%360),
   spinMs=s.spin?.durationMs||2800,serverNow=opts.serverNow??Date.now(),
   elapsed=m.phase==='spin'?Math.max(0,Math.min(spinMs-1,serverNow-(s.spin?.startedAt??serverNow))):0;
  const P=(a,r)=>[(Math.sin(a*Math.PI/180)*r).toFixed(2),(-Math.cos(a*Math.PI/180)*r).toFixed(2)];
  const art=geo.sectors(s.wheel).map(sec=>{
   const {value,index:i,start,width,centre}=sec,base=geo.values[i],a=P(start,R),b=P(start+width,R),tag=s.tags?.[i];
   const fill=value==='BANKRUPT'?'#141016':value==='LOSE TURN'?'#f6efe0':base===2500?'url(#fwr-jackpot)':valueFill[base]||'#1d7f86';
   const ink=value==='LOSE TURN'?'#8a1f35':base===2500?'#3d1722':'#fff8ea';
   let label='';
   if(typeof value==='number')label='<text y="'+(-R*.83)+'" font-size="'+(R*.068)+'" font-weight="900" fill="'+ink+'" text-anchor="middle" dominant-baseline="middle">'+pts(value)+'</text>';
   else if(width>=6)label=value==='LOSE TURN'?'<text y="'+(-R*.86)+'" font-size="'+(R*.036)+'" font-weight="900" fill="'+ink+'" text-anchor="middle" letter-spacing="1"><tspan x="0">LOSE</tspan><tspan x="0" dy="1.1em">TURN</tspan></text>':'<text y="'+(-R*.83)+'" font-size="'+(R*.034)+'" font-weight="900" fill="'+ink+'" text-anchor="middle" dominant-baseline="middle" letter-spacing="1">'+esc(value)+'</text>';
   const card=tag?'<g class="fwr-tag"><rect x="'+(-R*.075)+'" y="'+(-R*.665)+'" width="'+(R*.15)+'" height="'+(R*.075)+'" rx="'+(R*.012)+'" fill="#fff6e0" stroke="#e3a843" stroke-width="'+(R*.006)+'"/><text y="'+(-R*.627)+'" font-size="'+(R*.028)+'" font-weight="900" fill="#7a1d33" text-anchor="middle" dominant-baseline="middle">'+esc(tagLabel[tag]||tag)+'</text></g>':'';
   const peg=P(start,R*.972);
   return '<path d="M0 0L'+a.join(' ')+'A'+R+' '+R+' 0 0 1 '+b.join(' ')+'Z" fill="'+fill+'" stroke="#3a1a12" stroke-width="1"/><g transform="rotate('+centre.toFixed(3)+')">'+label+card+'</g><circle cx="'+peg[0]+'" cy="'+peg[1]+'" r="'+(R*.009)+'" fill="#ffe29a" stroke="#8a5a1c" stroke-width="1"/>';
  }).join('');
  const aria=m.phase==='spin'?'Wheel spinning':s.spin?.value!=null?String(s.spin.value):'Fortune Wheel';
  const svg='<svg class="fwr-wheel-svg" viewBox="'+(-R-12)+' '+top+' '+(2*R+24)+' '+height+'" role="img" aria-label="'+esc(aria)+'" font-family="PAPB PlusJakartaSans, PAPB Inter, sans-serif"><defs><linearGradient id="fwr-jackpot" x1="0" x2="1"><stop stop-color="#ffe9a8"/><stop offset=".5" stop-color="#ffd36b"/><stop offset="1" stop-color="#ffe9a8"/></linearGradient><linearGradient id="fwr-rim" x2="0" y2="1"><stop stop-color="#fff0b0"/><stop offset=".5" stop-color="#ad742b"/><stop offset="1" stop-color="#efc778"/></linearGradient></defs><g class="fw-rotor fwr-rotor '+(m.phase==='spin'?'spinning':'')+'" style="--fw-stop:'+stop.toFixed(3)+'deg;--fw-rest:'+rest.toFixed(3)+'deg;--fw-from:'+previous.toFixed(3)+'deg;--fw-spin-ms:'+spinMs+'ms;--fw-spin-delay:-'+Math.round(elapsed)+'ms">'+art+'<circle r="'+R+'" fill="none" stroke="url(#fwr-rim)" stroke-width="'+(R*.022)+'"/><circle r="'+(R*.2)+'" fill="#d9a548" stroke="#ffdc87" stroke-width="3"/></g><path d="M'+(-R*.035)+' '+(-R-14)+'H'+(R*.035)+'L0 '+(-R*.9)+'Z" fill="#ffe29a" stroke="#6a3a17" stroke-width="2"/></svg>';
  const call=m.phase==='spin'?'SPINNING…':opts.call||(phone?'SWIPE OR TAP TO SPIN':s.spin?.value!=null&&m.phase==='letter'?(typeof s.spin.value==='number'?pts(s.spin.value)+' PER LETTER':s.spin.value):'');
  return '<div class="fw-wheel fwr-wheel">'+svg+(call?'<strong class="fwr-call">'+esc(call)+'</strong>':'')+'</div>';
 }

 function lines(masked,max){const words=String(masked||'').split(' ').filter(Boolean),out=[];let line=[];for(const w of words){const len=line.reduce((n,x)=>n+x.length+1,0)+w.length;if(line.length&&len>max){out.push(line);line=[];}line.push(w);}if(line.length)out.push(line);return out;}
 function board(s,opts={}){const max=opts.max||(opts.tv?16:11),rows=lines(s.masked,max),longest=Math.max(1,...rows.map(r=>r.join(' ').length));
  return '<div class="fwr-board'+(opts.tv?' fwr-board-tv':'')+'" style="--fwr-longest:'+longest+';--fwr-rows:'+Math.max(1,rows.length)+'">'+(s.category?'<div class="fwr-cat">'+esc(s.category)+'</div>':'')+rows.map(r=>'<div class="fwr-line">'+r.map(w=>'<span class="fwr-word">'+[...w].map(ch=>ch==='_'?'<i class="fwr-t blank"></i>':/^[A-Z]$/.test(ch)?'<i class="fwr-t">'+esc(ch)+'</i>':'<i class="fwr-p">'+esc(ch)+'</i>').join('')+'</span>').join('')+'</div>').join('')+'</div>';}

 function usedRow(s){return '<div class="fwr-used" aria-label="Letters used">'+ALPHABET.map(c=>'<span class="'+(s.used?.includes(c)?'x':'')+'">'+c+'</span>').join('')+'</div>';}
 function held(p){return [p.shield?'🛡 Shield':'',p.freeSpin?'Free Spin':'',p.doubleUp?'×2':'',p.tickets?'★'+p.tickets:''].filter(Boolean).join(' · ');}
 function pods(s,m,avatar=()=>''){const active=m.phase!=='quick'&&!['roundEnd','bonusEnd','intro'].includes(m.phase)?s.turn:-1;
  return '<div class="fwr-pods" style="--fwr-n:'+Math.min(4,s.players.length)+'">'+s.players.map((p,i)=>{const extra=s.mode==='teams'?esc(p.activeMember||''):held(p);return '<div class="fwr-pod'+(i===active?' on':'')+'"'+(s.mode==='teams'?' style="--fwr-team:'+(p.team?'#19a9a1':'#cf354a')+'" data-team="'+(p.team?1:0)+'"':'')+'><span class="fwr-av">'+(p.members?p.members.map(x=>avatar(x)).join(''):avatar(p))+'</span><span class="fwr-n">'+esc(p.name)+(extra?'<small>'+extra+'</small>':'')+'</span><span class="fwr-v"><small>BANKED</small><b>'+pts(p.cash)+'</b></span><span class="fwr-v"><small>ROUND</small><b>'+pts(p.roundCash)+'</b></span></div>'}).join('')+'</div>';}

 function notice(s,m){return s.onlyVowelsRemain?'Only vowels remain! Buy a vowel or solve the puzzle.':s.roundType==='dash'&&['dashLetter','dashSolve'].includes(m.phase)?'Final Dash · '+pts(s.dashValue)+' points per letter':'';}
 function pill(s,m){if(m.phase==='intro')return s.introStage==='round'?esc(roundName(s).toUpperCase()):'FORTUNE WHEEL';if(m.phase.startsWith('bonus'))return 'FORTUNE FINALE';return esc(roundName(s).toUpperCase())+'<i>•</i>PUZZLE '+(Math.min(s.round,s.rounds-1)+1)+' OF '+s.rounds;}
 function doing(s,m){const n=sideName(s.players[s.turn]);return m.phase==='spin'?n+' is spinning…':m.phase==='letter'?n+' is choosing a letter':m.phase==='dashLetter'?n+' is choosing a letter':m.phase==='dashSolve'||m.phase==='quickSolve'||m.phase==='bonus'?n+' is solving…':m.phase==='rescue'?n+' is deciding…':m.phase==='gamble'?n+' is thinking about the gamble':m.phase==='bonusPick'?n+' is choosing letters':m.phase==='quick'?'Everyone can buzz in!':n+' to spin, buy or solve';}
 function solvedBy(s,m){const c=String(m.caption||'');return s.players.find(p=>c.startsWith(p.name+' solved')||c.startsWith(sideName(p)+' solved'))||null;}

 function quickSubmissions(s){return (s.quickAnswers||[]).length?'<div class="fw-quick-submissions">'+s.quickAnswers.slice(-4).map(a=>'<div class="'+(a.correct?'correct':'wrong')+'"><small>'+esc(a.name)+'</small><b>'+esc(a.text)+'</b><span>'+ (a.correct?'✓':'✕')+'</span></div>').join('')+'</div>':'';}
 function tv(m,ctx={}){const s=m.wheelGame,avatar=ctx.avatar||(()=>''),cue=m.cues?.at(-1),speaker=s.speaker||'',text=cue?.text||m.caption||'';
  const head='<header class="fwr-head">'+((m.phase!=='intro'&&roundLogo(m,true))||ctx.logo||'<span class="fwr-wordmark">FORTUNE<br>WHEEL</span>')+'<span class="fwr-pill">'+pill(s,m)+'</span><span class="fwr-timer">⏱ <span class="fw-clock" data-clock></span></span></header>';
  if(m.phase==='intro')return '<div class="fwr-flow">'+head+(ctx.intro||'')+'</div>';
  let stage='';const note=notice(s,m);
  if(wheelVisible(s,m,true))stage='<div class="fw-wheel-dock fwr-dock'+(m.phase==='spin'?' rolling':'')+'">'+wheel(s,m,{serverNow:ctx.serverNow})+'</div>';
  else if(['dashLetter','dashSolve'].includes(m.phase))stage='<div class="fwr-stage"><div class="fwr-gold"><small>FINAL DASH · NO SPIN</small><b>'+pts(s.dashValue)+'</b><span>points per letter</span></div><div class="fwr-ring"><div><b data-clock></b><small>'+(m.phase==='dashSolve'?'TO SOLVE':'TO PICK')+'</small></div></div></div>';
  else if(['quick','quickSolve'].includes(m.phase))stage='<div class="fwr-stage"><div class="fwr-gold"><small>QUICK FIRE</small><b>BUZZ IN!</b><span>'+(m.phase==='quickSolve'?esc(sideName(s.players[s.turn]))+' is solving':'First to buzz on their phone gets to solve')+'</span></div>'+quickSubmissions(s)+'</div>';
  else if(['bonusPick','bonus'].includes(m.phase))stage='<div class="fwr-stage"><div class="fwr-gold"><small>FORTUNE FINALE · '+esc(sideName(s.players[s.turn]))+'</small><b>'+pts(s.bonusPrize)+'</b><span>'+(m.phase==='bonusPick'?'Choose three consonants and a vowel':'Solve in 30 seconds')+'</span></div><div class="fwr-ring"><div><b data-clock></b><small>SECONDS</small></div></div></div>';
  else if(['roundEnd','bonusEnd'].includes(m.phase)){const w=solvedBy(s,m);stage='<div class="fwr-stage"><div class="fwr-win">'+(w?'<small>ROUND WINNER</small><div class="fwr-win-who"><span class="fwr-av">'+(w.members?w.members.map(x=>avatar(x)).join(''):avatar(w))+'</span>'+esc(w.name)+'</div>':'<small>PUZZLE COMPLETE</small><div class="fwr-win-who">'+esc(m.caption)+'</div>')+'</div>'+quickSubmissions(s)+'</div>';}
  else if(m.phase==='rescue'||m.phase==='gamble')stage='<div class="fwr-stage"><div class="fwr-alert"><b>'+(m.phase==='gamble'?'MYSTERY GAMBLE':s.rescueKind==='shield'?'BANKRUPT!':'LOSE A TURN?')+'</b><span>'+esc(m.caption)+'</span></div></div>';
  return '<div class="fwr-flow">'+head+board(s,{tv:true})+usedRow(s)+pods(s,m,avatar)+'<p class="fwr-capline">'+(speaker?'<b>'+esc(speaker)+'</b>':'')+esc(text)+'</p>'+(note?'<p class="fwr-notice" role="status">'+esc(note)+'</p>':'')+'</div>'+stage;}

 // ---------- phone ----------
 const btn=(label,cls,attrs,disabled)=>'<button type="button" class="fwr-btn '+cls+'" '+attrs+(disabled?' disabled':'')+'>'+label+'</button>';
 const act=(label,cls,type,value,disabled)=>btn(label,cls,'data-fw-act="'+type+'"'+(value===undefined?'':' data-fw-value="'+esc(String(value))+'"'),disabled);
 function scoreStrip(p){const h=p?held(p):'';return '<div class="fwr-scores'+(h?' three':'')+'"><div><small>ROUND</small><b>'+pts(p?.roundCash)+'</b></div><div><small>BANKED</small><b>'+pts(p?.cash)+'</b></div>'+(h?'<div><small>HELD</small><span class="fwr-held">'+esc(h)+'</span></div>':'')+'</div>';}
 const strip=(label,teal,clock=true)=>'<div class="fwr-strip"><span class="fwr-lbl'+(teal?' teal':'')+'">'+label+'</span>'+(clock?'<span class="fwr-ptimer"><span data-clock></span></span>':'')+'</div>';
 function letterGrid(letters,s,ctx,type,enabled,limit){return '<div class="fwr-grid">'+letters.map(c=>{const used=s.used.includes(c),blocked=limit?limit(c):false;return btn(c,'fwr-key'+(used?' used':'')+(ctx.pick===c?' sel':''),'data-fw-pick="'+c+'" data-fw-pick-act="'+type+'"',!enabled||used||blocked)}).join('')+'</div>';}
 function solveForm(ctx,label='Lock in answer'){return '<form class="fw-solve fwr-solve" id="fwSolveForm" data-fw-solve><input id="fwSolution" class="field fwr-ans" maxlength="120" placeholder="Type the whole puzzle" autocomplete="off" value="'+esc(ctx.draft||'')+'"></form><div class="fwr-btns fwr-solve-btns '+(ctx.noBack?'one':'two')+'">'+(ctx.noBack?'':btn('Back','dark','data-fw-mode="main"'))+'<button class="fwr-btn gold" type="submit" form="fwSolveForm">'+esc(label)+'</button></div>';}

 function controls(m,ctx={}){const s=m.wheelGame,me=s.players[m.playerIndex],enabled=!!m.actionWindow&&!ctx.offline,mode=ctx.mode||'main',avatar=ctx.avatar||(()=>''),team=s.mode==='teams'&&me?'<div class="fw-team-banner fwr-team" style="--fw-team:'+(me.team?'#19a9a1':'#cf354a')+'">'+esc(me.name)+' · '+esc(s.players[s.turn]?.activeMember||'')+' playing</div>':'';
  const b=board(s)+'<i class="fwr-break"></i>';
  if(['roundEnd','bonusEnd'].includes(m.phase)){const w=solvedBy(s,m),gain=w&&ctx.gain?ctx.gain:0,ranked=s.players.map((p,i)=>({p,i})).sort((a,c)=>c.p.cash-a.p.cash);
   return strip(m.phase==='bonusEnd'?'FORTUNE FINALE':'PUZZLE '+(s.round+1)+' OF '+s.rounds+(w?' SOLVED':''),false,false)+(w?'<div class="fwr-win"><small>ROUND WINNER</small><div class="fwr-win-who"><span class="fwr-av">'+(w.members?w.members.map(x=>avatar(x)).join(''):avatar(w))+'</span>'+esc(w.name)+'</div></div>'+(gain>0?'<div class="fwr-plus">+'+pts(gain)+' pts</div>':''):'<div class="fwr-alert"><b>No solve</b><span>'+esc(m.caption)+'</span></div>')+'<div class="fwr-sol"><small>SOLUTION</small>'+esc(String(s.masked||'').replace(/_/g,' '))+'</div><div class="fwr-rank">'+ranked.map(({p,i})=>'<div class="'+(i===m.playerIndex?'me':'')+'"><span class="fwr-av">'+(p.members?avatar(p.members[0]):avatar(p))+'</span><span>'+esc(p.name)+(i===m.playerIndex?' · you':'')+'</span><b>'+pts(p.cash)+'</b></div>').join('')+'</div><div class="fwr-flex"></div><p class="fwr-hint">'+(s.round+1<s.rounds?'Next: '+esc(s.plan[s.round+1]?.name||'next puzzle'):'Final results next')+'</p>';}
  if(!enabled||!me){const p=s.players[s.turn],cue=m.cues?.at(-1),title=m.paused?'Game paused':m.phase==='intro'?'Get ready!':doing(s,m);
   return team+strip(m.phase==='quick'?'QUICK FIRE':esc(sideName(p).toUpperCase())+'’S TURN',true)+b+'<div class="fwr-watch"><div class="fwr-bigav">'+(p?(p.members?avatar(p.members[p.memberIndex]||p.members[0]):avatar(p)):'')+'</div><h2>'+esc(title)+'</h2>'+(cue?.text||m.caption?'<div class="fwr-speech">'+(s.speaker?'<span class="fwr-r">'+esc(s.speaker.slice(0,1))+'</span>':'')+'<div>'+(s.speaker?'<b>'+esc(s.speaker.toUpperCase())+'</b>':'')+'<span>'+esc(cue?.text||m.caption)+'</span></div></div>':'')+'</div>'+scoreStrip(me);}
  const top=strip(esc(roundName(s).toUpperCase())+' · '+(s.round+1)+'/'+s.rounds);
  if(['bonus','quickSolve'].includes(m.phase)||mode==='solve'&&['choose','dashLetter','dashSolve'].includes(m.phase))return team+strip(m.phase==='bonus'?'FORTUNE FINALE · '+pts(s.bonusPrize):'SOLVE THE PUZZLE')+b+solveForm({...ctx,noBack:['bonus','quickSolve'].includes(m.phase)});
  if(m.phase==='quick')return team+strip('QUICK FIRE')+b+'<div class="fwr-flex"></div><button type="button" class="fwr-buzz" data-fw-act="fwBuzz">BUZZ IN</button><p class="fwr-hint">First to buzz gets to solve.</p><div class="fwr-flex"></div>';
  if(m.phase==='letter'){const v=s.spin?.value,tag=s.spin?.tag;return team+strip('CHOOSE A CONSONANT')+'<div class="fwr-dash"><small>THE WHEEL SAYS</small><b>'+pts(v)+' per letter</b></div>'+(tag?'<p class="fwr-hint">'+esc(tag==='BANKRUPT SHIELD'?'🛡 Bankrupt Shield':tag)+' on this wedge · find a letter to claim it</p>':'')+b+letterGrid(CONSONANTS,s,ctx,'fwLetter',enabled)+'<div class="fwr-flex"></div>'+act(ctx.pick?'Pick '+ctx.pick:'Choose a letter','gold wide','fwLetter',ctx.pick||'',!ctx.pick);}
  if(m.phase==='dashLetter')return team+strip('FINAL DASH · '+(s.round+1)+'/'+s.rounds)+'<div class="fwr-dash"><small>NO SPIN</small><b>'+pts(s.dashValue)+' points per letter</b></div>'+b+letterGrid(CONSONANTS,s,ctx,'fwLetter',enabled)+'<div class="fwr-flex"></div><div class="fwr-btns two">'+btn('Solve','dark','data-fw-mode="solve"')+act(ctx.pick?'Pick '+ctx.pick:'Choose a letter','gold','fwLetter',ctx.pick||'',!ctx.pick)+'</div>';
  if(m.phase==='dashSolve')return team+strip('FINAL DASH · '+(s.round+1)+'/'+s.rounds)+'<div class="fwr-dash"><small>NO SPIN</small><b>'+pts(s.dashValue)+' points per letter</b></div>'+b+'<p class="fwr-hint">'+esc(m.caption)+'</p><div class="fwr-flex"></div><div class="fwr-btns two">'+act('Pass','dark','fwDashPass')+btn('Solve','gold','data-fw-mode="solve"')+'</div>';
  if(m.phase==='bonusPick'){const v=s.extra.filter(c=>VOWELS.includes(c)).length,cs=s.extra.length-v;return team+strip('FORTUNE FINALE')+'<div class="fwr-dash"><small>CHOOSE YOUR LETTERS</small><b>'+cs+'/3 consonants · '+v+'/1 vowel</b></div>'+b+letterGrid(ALPHABET,s,ctx,'fwBonusLetter',enabled,c=>VOWELS.includes(c)?v>=1:cs>=3)+'<div class="fwr-flex"></div>'+act(ctx.pick?'Pick '+ctx.pick:'Choose a letter','gold wide','fwBonusLetter',ctx.pick||'',!ctx.pick);}
  if(m.phase==='rescue'){const shield=s.rescueKind==='shield';return team+strip('YOUR SPIN')+'<div class="fwr-alert"><b>'+(shield?'BANKRUPT!':'LOSE A TURN!')+'</b><span>'+(shield?'You’d lose your '+pts(me.roundCash)+' round points and your turn.':'Your turn would pass to the next player.')+'</span></div><div class="fwr-shield"><div class="fwr-ico">'+(shield?'🛡':'🎟')+'</div><b>'+(shield?'Use your Bankrupt Shield?':'Use your Free Spin?')+'</b><span>'+(shield?'Keep '+pts(me.roundCash)+' pts and keep your turn. You can hold one shield at a time.':'Keep your turn and spin again.')+'</span></div><div class="fwr-flex"></div>'+scoreStrip(me)+'<div class="fwr-btns two">'+act(shield?'Accept bankruptcy':'Pass','dark','fwRescue',false)+act(shield?'Use shield':'Use Free Spin','teal','fwRescue',true)+'</div>';}
  if(m.phase==='gamble')return team+strip('MYSTERY GAMBLE')+'<div class="fwr-alert gold"><b>MYSTERY GAMBLE</b><span>Risk your round points: 40% chance of +5,000, otherwise Bankrupt.</span></div><div class="fwr-flex"></div>'+scoreStrip(me)+'<div class="fwr-btns two">'+act('Keep points','dark','fwGamble',false)+act('Risk it','gold','fwGamble',true)+'</div>';
  if(m.phase==='choose'&&mode==='vowel'){const after=me.roundCash-s.vowelCost;return team+strip('BUY A VOWEL')+b+'<div class="fwr-card fwr-money"><small>COST</small><b>'+pts(s.vowelCost)+' pts</b></div><div class="fwr-flex"></div><div class="fwr-vowels">'+[...VOWELS].map(c=>act(c,'fwr-key'+(s.used.includes(c)?' used':''),'fwVowel',c,s.used.includes(c)||me.roundCash<s.vowelCost)).join('')+'</div><div class="fwr-flex"></div><div class="fwr-card fwr-money"><small>ROUND POINTS AFTER</small><b>'+pts(Math.max(0,after))+' pts</b></div>'+btn('Cancel','dark wide','data-fw-mode="main"');}
  if(m.phase==='choose'){const canVowel=me.roundCash>=s.vowelCost&&[...VOWELS].some(c=>!s.used.includes(c));return team+top+scoreStrip(me)+b+(s.onlyVowelsRemain?'<p class="fwr-notice" role="status">Only vowels remain! Buy a vowel or solve the puzzle.</p>':'')+'<div class="fwr-btns two">'+btn('Buy a vowel · '+pts(s.vowelCost),'dark','data-fw-mode="vowel"',!canVowel)+btn('Solve','gold','data-fw-mode="solve"')+'</div>'+(s.roundType==='bank'?act('Bank & pass','dark wide','fwBank',undefined,!me.roundCash):'')+'<div class="fwr-flex"></div>';}
  return team+top+b+'<p class="fwr-hint">'+esc(m.caption)+'</p>';}

 const api={wheel,board,usedRow,pods,notice,wheelVisible,tv,controls,solvedBy,valueFill,roundThemes,roundBrand,roundBrandAttrs,roundLogo};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBFortuneUI=api;
})(typeof globalThis==='object'?globalThis:this);
