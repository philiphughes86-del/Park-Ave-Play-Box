'use strict';
(function(root){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const guide=[
 ['Read it aloud','One decoder reads the strange phrase. Say the real words when you hear them.','Ache Wick Cup Puff Tea'],
 ['Everyone agrees','Every opposing judge confirms a correct answer on their phone.','✓ + ✓ = Next card'],
 ['Keep going','Pass if stuck. Each correct phrase earns £100 for your team.','60 seconds · £100'],
 ['Swap sides','Take equal turns and rotate decoders. Highest score wins.','Team Coral ↔ Team Blue']
 ];
 const btn=(type,label,value='',disabled=false)=>'<button type="button" class="lit-btn" data-lit-action="'+type+'" data-lit-value="'+esc(value)+'"'+(disabled?' disabled':'')+'>'+esc(label)+'</button>';
 function render(el,m,opts={}){
  if(!m?.lost)return;
  const g=m.lost,me=g.teams[m.playerIndex],isTV=m.mainScreen,locked=m.paused||opts.offline,canHost=g.canHostAct&&!locked,art=opts.avatarMarkup||(()=>''),team=g.teams[g.side];
  const logo='<img class="lit-logo" src="/assets/lost-in-translation/logo.webp" alt="Lost in Translation" onerror="this.outerHTML=\'<strong class=lit-wordmark>Lost in Translation</strong>\'">';
  const hostArt='<img src="/assets/lost-in-translation/sophie.webp" alt="Sheila" class="lit-host" onerror="this.hidden=true">';
  const score='<div class="lit-scores">'+g.teams.map(t=>'<article class="lit-team lit-team-'+t.id+(t.id===g.side?' lit-active':'')+'"><div><strong>'+esc(t.name)+'</strong><div class="lit-members">'+t.members.map(p=>'<span>'+art(p)+'<small>'+esc(p.name)+'</small></span>').join('')+'</div></div><em>£'+(t.correct*100).toLocaleString('en-GB')+'</em></article>').join('')+'</div>';
  const clock=m.phase==='play'?'<div class="lit-timer" data-lit-clock data-clock aria-label="Time remaining">'+(m.paused?Math.ceil(m.remaining/1000):'—')+'</div>':'';
  const role=g.testHost&&m.phase==='play'?'Bot practice':g.isDecoder?'Your turn':g.judge?(g.voted?'Confirmed':'Judge'):m.phase==='play'?'Listening':m.phase==='turnEnd'?'Turn complete':m.done?'Final':'Get ready';
  const identity=me?'<span class="lit-identity lit-team-'+me.id+'">'+esc(me.name)+'</span>':'';
  const header='<header class="lit-head">'+(isTV?logo:'<div class="lit-phone-status">'+identity+'<strong>'+role+'</strong></div>')+'<div class="lit-round">'+(m.settings.botPractice?'Practice · ':'')+'Round '+Math.min(m.round+1,m.settings.rounds)+' of '+m.settings.rounds+'</div>'+clock+'</header>';
  let main='',actions='',caption='';
  if(m.phase==='guide'){
   const p=guide[g.guidePage]||guide[0];
   main='<div class="lit-guide"><h1>'+esc(p[0])+'</h1><div class="lit-clue">'+esc(p[2])+'</div><p>'+esc(p[1])+'</p></div>';
   if(isTV)main='<div class="lit-presented">'+main+hostArt+'</div>';
   if(!isTV&&!g.host)main='<h1>How to play</h1><p>Watch the TV.</p>';
   if(g.host&&!isTV)actions=btn('lostGuide','Back','back',!canHost||g.guidePage===0)+btn('lostGuide','Next','next',!canHost)+btn('lostGuide','Skip guide','skip',!canHost);
  }else if(m.phase==='ready'){
   main='<div class="lit-ready">'+hostArt+'<div><h1>'+esc(g.decoder.name)+', you’re up!</h1><p>'+esc(team.name)+' · '+m.settings.seconds+' seconds</p><p>'+ (g.host?'Start when everyone is ready.':'Get ready to listen.')+'</p></div></div>';
   if(g.host&&!isTV)actions=btn('lostBegin','Start turn','',!canHost);
  }else if(m.phase==='play'){
   const status=g.confirmed+' of '+g.required+' judges confirmed';
   main='<div class="lit-play"><div class="lit-context">'+esc(g.decoder.name)+' is decoding'+(g.category?' · '+esc(g.category):'')+'</div>';
   if(g.testHost&&!isTV){
    main+='<div class="lit-clue"><small>'+(g.decoder.bot?'Simulating a bot decoder':'Read it aloud')+'</small><strong>'+esc(g.clue)+'</strong>'+(g.testRevealed?'<div class="lit-practice-answer"><small>Revealed answer</small><b>'+esc(g.answer)+'</b></div>':'')+'</div><div class="lit-judge-status">Host-controlled practice · demo cards</div>';
    actions=(g.testRevealed?btn('lostTestCorrect','Mark correct','',locked||!m.actionWindow):btn('lostTestReveal','Reveal answer','',locked||!m.actionWindow))+btn('lostTestPass','Pass','',locked||!m.actionWindow);
   }else if(g.judge&&!isTV){main+='<div class="lit-answer"><small>Correct answer · keep it secret</small><strong>'+esc(g.answer)+'</strong></div><div class="lit-judge-status">'+esc(status)+'</div>';actions=btn('lostGotIt',g.voted?'Confirmed ✓':'Got it!', '',locked||g.voted||!m.actionWindow)}
   else{main+='<div class="lit-clue"><small>Read it aloud</small><strong>'+esc(g.clue)+'</strong></div><div class="lit-judge-status">'+esc(status)+'</div>';if(g.isDecoder&&!isTV)actions=btn('lostPass','Pass','',locked||!m.actionWindow);else if(!isTV)caption='Listen, but don’t give hints.';}
   main+='</div>';
  }else if(m.phase==='turnEnd'){
   main='<h1>Time’s up!</h1><div class="lit-result"><strong>'+g.turnCorrect+'</strong><span>phrases decoded · £'+(g.turnCorrect*100).toLocaleString('en-GB')+'</span><small>'+g.turnPassed+' passed</small></div>';
   if(g.host&&!isTV)actions=btn('lostAdvance',g.exhausted?'Finish':'Next turn','',!canHost);
  }else if(m.done){
   const [a,b]=g.teams;main='<h1>'+esc(a.correct===b.correct?'A draw!':(a.correct>b.correct?a.name:b.name)+' wins!')+'</h1><p>Well played, everyone.</p>';if(isTV)main='<div class="lit-ready">'+hostArt+'<div>'+main+'</div></div>';
  }
  if(m.paused)caption='Game paused';
  if(m.cues?.length&&isTV&&!m.paused){const cue=m.cues.at(-1);caption=(cue.speaker?cue.speaker+': ':'')+cue.text;}
  el.innerHTML='<section class="lit-stage '+(isTV?'lit-tv':'lit-phone')+' lit-phase-'+esc(m.phase)+(me?' lit-local-'+me.id:'')+'">'+header+score+'<div class="lit-main">'+main+'</div>'+(actions?'<div class="lit-actions">'+actions+'</div>':'')+(caption?'<footer class="lit-caption">'+esc(caption)+'</footer>':'')+'</section>';
  el.querySelectorAll('[data-lit-action]').forEach(b=>b.addEventListener('click',()=>{if(b.disabled)return;b.disabled=true;Promise.resolve(opts.command?.(b.dataset.litAction,b.dataset.litValue)).finally(()=>{if(b.isConnected)b.disabled=false;});}));
 }
 function refreshClock(el,m,serverNow=Date.now()){const c=el.querySelector('[data-lit-clock]');if(c)c.textContent=Math.max(0,Math.ceil((m.paused?m.remaining:m.deadline-serverNow)/1000))+'s';}
 const api={render,refreshClock,guide};if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBLostUI=api;
})(typeof globalThis==='object'?globalThis:this);
