'use strict';
(function(root){
 const geo=typeof module==='object'&&module.exports?require('./fortune-wheel-geometry'):root.PAPBFortuneGeometry;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const points=v=>Number(v||0).toLocaleString('en-GB');
 const colours=['#e9bc64','#14131a','#147e83','#9b3d55','#3a769b','#b56538','#485b97','#26877f','#9e324d','#c89543','#317a9b','#a14668','#18151b','#2d8a85','#c18e41','#4b609b','#a8304a','#347c91','#9d3045','#c58c46','#217f82','#8b4b7b','#487ba4','#15131a'];
 const polar=(deg,r)=>[150+Math.sin(deg*Math.PI/180)*r,150-Math.cos(deg*Math.PI/180)*r];
 function wheel(s,m,phone=false){
  const last=s.lastSpin,idx=last?.index??0,rest=last?geo.rest(s.wheel,idx,last.offset):0,previous=last?.previous==null?0:geo.rest(s.wheel,last.previous,last.previousOffset),stop=previous+1800+((rest-previous+360)%360),spinMs=s.spin?.durationMs||2800,
    elapsed=m.phase==='spin'?Math.max(0,Math.min(spinMs-1,Date.now()+(m.serverOffset||0)-(s.spin?.startedAt||Date.now()))):0;
  const art=geo.sectors(s.wheel).map(sec=>{
   const {value,index:i,start,width,centre}=sec,a=polar(start,140),b=polar(start+width,140),tag=s.tags?.[i],special=typeof value!=='number', fill=value==='BANKRUPT'?'#19171d':value==='LOSE TURN'?'#961f37':colours[i%colours.length],ink=i===0?'#3d1b21':'#fff8eb';
   const path='<path d="M150 150 L'+a.join(' ')+' A140 140 0 0 1 '+b.join(' ')+' Z" fill="'+fill+'" stroke="#4c251f" stroke-width=".55"/>';
   const nums=String(value).split('').map((c,n)=>'<tspan x="150" y="'+(26+n*11)+'">'+esc(c)+'</tspan>').join('');
   const label=special?'<text x="150" y="47" font-size="'+(width<8?5.4:8.3)+'" font-weight="900" fill="#fff" text-anchor="middle" transform="rotate(90 150 47)">'+esc(value)+'</text>':'<text x="150" y="26" font-size="10.5" font-weight="950" fill="'+ink+'" text-anchor="middle">'+nums+'</text>';
   const tagLines=tag?tag.split(' '):[];
   const card=tag?'<g><rect x="140" y="72" width="20" height="21" rx="2" fill="#fff2d5" stroke="#b48032" stroke-width="1"/><text x="150" y="'+(tagLines.length===1?84:80)+'" font-size="'+(tag==='BANKRUPT SHIELD'?3.2:4.3)+'" font-weight="900" text-anchor="middle" fill="#401827">'+tagLines.map((t,k)=>'<tspan x="150" dy="'+(k?5:0)+'">'+esc(t)+'</tspan>').join('')+'</text></g>':'';
   const peg=polar(start,143);
   return path+'<g transform="rotate('+centre+' 150 150)">'+label+card+'</g><circle cx="'+peg[0]+'" cy="'+peg[1]+'" r="1.5" fill="#ffdc82" stroke="#91602a" stroke-width=".55"/>';
  }).join('');
  const aria=m.phase==='spin'?'Wheel spinning':s.spin?.value!=null?String(s.spin.value):'Fortune Wheel';
  return '<div class="fw-wheel fw-redesign-wheel"><svg viewBox="0 0 300 153" preserveAspectRatio="none" role="img" aria-label="'+esc(aria)+'"><defs><radialGradient id="fw-redesign-hub"><stop stop-color="#ffe6a5"/><stop offset="1" stop-color="#a57530"/></radialGradient><linearGradient id="fw-redesign-rim" x2="0" y2="1"><stop stop-color="#fff0b0"/><stop offset=".55" stop-color="#ad742b"/><stop offset="1" stop-color="#efc778"/></linearGradient></defs><g class="fw-rotor '+(m.phase==='spin'?'spinning':'')+'" style="--fw-stop:'+stop+'deg;--fw-rest:'+rest+'deg;--fw-from:'+previous+'deg;--fw-spin-ms:'+spinMs+'ms;--fw-spin-delay:-'+elapsed+'ms">'+art+'<circle cx="150" cy="150" r="144" fill="none" stroke="url(#fw-redesign-rim)" stroke-width="5"/><circle cx="150" cy="150" r="53" fill="url(#fw-redesign-hub)" stroke="#ffdc87" stroke-width="2"/><circle cx="150" cy="150" r="45" fill="none" stroke="#9b632c" stroke-width="1.5"/></g><path d="M144 1H156L150 16Z" fill="#ffd780" stroke="#6a3a17" stroke-width=".8"/></svg>'+(phone?'<strong>'+esc(m.phase==='spin'?'SPINNING…':'SWIPE OR PRESS TO SPIN')+'</strong>':'')+'</div>';
 }
 function board(s){const words=String(s.masked||'').split(' '),longest=Math.max(1,...words.map(w=>w.length));
  return '<div class="fw-redesign-board"><div class="fw-category">'+esc(s.category)+'</div><div class="fw-puzzle" style="--fw-longest:'+longest+'">'+words.map(word=>'<span class="fw-word">'+[...word].map(ch=>'<i class="'+(ch==='_'?'blank':/^[A-Z]$/.test(ch)?'letter':'punctuation')+'">'+(ch==='_'?'&nbsp;':esc(ch))+'</i>').join('')+'</span>').join('')+'</div></div>';
 }
 function notice(s,m){return s.onlyVowelsRemain?'<aside class="fw-rule-notice" role="status">Only vowels remain! Buy a vowel or solve the puzzle.</aside>':s.roundType==='dash'&&['dashLetter','dashSolve'].includes(m.phase)?'<aside class="fw-rule-notice">Final Dash · '+points(s.dashValue)+' points per letter</aside>':''}
 function wheelVisible(s,m,isTV){if(['quick','quickSolve','bonusPick','bonus','bonusEnd','intro','dashLetter','dashSolve','done'].includes(m.phase)||s.roundType==='dash')return false;return isTV||(m.phase==='choose'&&!s.onlyVowelsRemain&&!!m.actionWindow)||(m.phase==='spin'&&m.playerIndex===s.turn)}
 function scorePods(s,avatarMarkup=()=>'',active=true){return '<div class="fw-scores fw-redesign-scores" style="--fw-player-count:'+s.players.length+'">'+s.players.map((p,i)=>'<div class="'+(active&&i===s.turn?'active':'')+'"><span class="fw-redesign-avatar">'+(p.members?p.members.map(avatarMarkup).join(''):avatarMarkup(p))+'</span><b>'+esc(p.name)+'</b><span class="fw-score-bank"><small>Banked</small><strong>'+points(p.cash)+'</strong></span><span class="fw-score-round"><small>Round</small><strong>'+points(p.roundCash)+'</strong></span></div>').join('')+'</div>'}
 function controls(m,{offline=false,mode='choose',draft='',keyboardRows=['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']}={}){
  const s=m.wheelGame,p=s.players[m.playerIndex];if(!p)return '<p>Watch the TV</p>';
  const enabled=!!m.actionWindow&&!offline,used=s.used||[],letters=[...keyboardRows.join('')],vowels='AEIOU';
  const act=(label,type,value,disabled=false)=>'<button type="button" class="btn" data-fw-act="'+esc(type)+'"'+(value===undefined?'':' data-fw-value="'+esc(JSON.stringify(value))+'"')+(!enabled||disabled?' disabled':'')+'>'+esc(label)+'</button>';
  const local=(label,mode,disabled=false)=>'<button type="button" class="btn" data-fw-local="'+esc(mode)+'"'+(!enabled||disabled?' disabled':'')+'>'+esc(label)+'</button>';
  const solve='<form class="fw-solve" data-fw-solve><input id="fwSolution" class="field" maxlength="120" placeholder="Type the whole puzzle" autocomplete="off" value="'+esc(draft)+'"><button class="btn" type="submit">Lock in answer</button></form>';
  const banks='<div class="fw-banks"><span>ROUND <b>'+points(p.roundCash)+'</b></span><span>BANKED <b>'+points(p.cash)+'</b></span></div>';
  const team=s.mode==='teams'?'<div class="fw-team-banner" style="--fw-team:'+(p.team?'#19a9a1':'#cf354a')+'">'+esc(p.name)+' · '+esc(s.players[s.turn].activeMember)+' playing</div>':'';
  const tokens='<div class="fw-tokens">'+(p.freeSpin?'Free Spin · ':'')+(p.shield?'Bankrupt Shield · ':'')+(p.doubleUp?'Double Up · ':'')+(p.tickets?p.tickets+' Ticket · ':'')+(p.boxes?p.boxes+' demo box':'')+'</div>';
  let body='',caption='';
  if(!enabled){body='<div class="fw-wait"><h2>'+esc(m.paused?'Game paused':m.phase==='spin'?'Watch the wheel!':m.phase==='intro'?'Get ready!':m.phase==='roundEnd'||m.phase==='bonusEnd'?'Puzzle complete!':'Waiting for '+(s.players[s.turn]?.activeMember||s.players[s.turn]?.name||'next turn'))+'</h2><p>'+esc(m.caption)+'</p></div>'}
  else if(m.phase==='letter'||m.phase==='dashLetter'){
   body='<h2>'+points(m.phase==='dashLetter'?s.dashValue:s.spin?.value)+' points per letter</h2><div class="fw-letters">'+letters.filter(c=>!vowels.includes(c)).map(c=>act(c,'fwLetter',c,used.includes(c))).join('')+'</div>'+(m.phase==='dashLetter'?(mode==='solve'?solve:local('Solve','solve')):'');
  }else if(m.phase==='bonusPick'){const picked=(s.extra||[]),v=picked.filter(c=>vowels.includes(c)).length,c=picked.length-v;body='<h2>Choose letters · '+c+'/3 consonants · '+v+'/1 vowel</h2><div class="fw-letters">'+letters.map(l=>act(l,'fwBonusLetter',l,used.includes(l)||(vowels.includes(l)?v>=1:c>=3))).join('')+'</div>'}
  else if(['bonus','quickSolve','dashSolve'].includes(m.phase)){body='<h2>'+esc(m.phase==='bonus'?points(s.bonusPrize)+' point Fortune Finale':m.phase==='dashSolve'?'Solve or pass':'Your quick solve')+'</h2>'+solve+(m.phase==='dashSolve'?act('Pass','fwDashPass'):'')}
  else if(m.phase==='quick')body='<h2>Know the answer?</h2>'+act('BUZZ IN','fwBuzz');
  else if(m.phase==='gamble')body='<h2>Mystery Gamble</h2>'+act('Keep points','fwGamble',false)+act('Risk it · 5,000 pts','fwGamble',true);
  else if(m.phase==='rescue')body='<h2>'+esc(s.rescueKind==='shield'?'Use your Bankrupt Shield?':'Use your Free Spin?')+'</h2>'+act('Use '+(s.rescueKind==='shield'?'shield':'Free Spin'),'fwRescue',true)+act(s.rescueKind==='shield'?'Accept bankruptcy':'Pass','fwRescue',false);
  else if(mode==='vowels')body='<h2>Buy a vowel · '+points(s.vowelCost)+' pts</h2><div class="fw-vowels"><div>'+[...vowels].map(c=>act(c,'fwVowel',c,used.includes(c)||p.roundCash<s.vowelCost)).join('')+'</div></div>'+local('Cancel','choose');
  else if(mode==='solve')body='<h2>Solve the puzzle</h2>'+solve+local('Cancel','choose');
  else body='<h2>'+esc(s.onlyVowelsRemain?'Only vowels remain!':'Your turn')+'</h2><div class="fw-choose-actions">'+local('Buy vowel','vowels',p.roundCash<s.vowelCost||[...vowels].every(c=>used.includes(c)))+local('Solve','solve')+'</div>'+(s.roundType==='bank'?act('Bank & pass','fwBank',undefined,!p.roundCash):'');
  return team+banks+tokens+'<section class="fw-actions">'+body+'</section>';
 }
 function bindControls(el,{command,setMode,onDraft=()=>{}}={}){
  el.querySelectorAll('[data-fw-act]').forEach(b=>b.addEventListener('click',()=>{if(!b.disabled)command(b.dataset.fwAct,b.dataset.fwValue===undefined?undefined:JSON.parse(b.dataset.fwValue))}));
  el.querySelectorAll('[data-fw-local]').forEach(b=>b.addEventListener('click',()=>{if(!b.disabled)setMode(b.dataset.fwLocal)}));
  const form=el.querySelector('[data-fw-solve]'),input=form?.querySelector('input');input?.addEventListener('input',()=>onDraft(input.value));form?.addEventListener('submit',e=>{e.preventDefault();if(input.value.trim())command('fwSolve',input.value.trim())});
 }
 const api={wheel,board,notice,wheelVisible,scorePods,controls,bindControls};if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBFortuneUI=api;
})(typeof globalThis==='object'?globalThis:this);
