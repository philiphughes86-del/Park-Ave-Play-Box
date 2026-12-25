'use strict';
// Lost in Translation 0.3 screens (Phil's playthrough feedback, 20 December).
// TV: fixed 1280×720 canvas in --u units. Both team rails (with Bloobies, so phone reactions land on a character) stay on
// screen in every phase. Team Up shows the nonsense phrase on the TV; Pass the Mic never does (only the reader sees it);
// the Showdown shows it to everyone. Team colours come from the captains' picks (Survey palette).
// Phone: role screens inside the shared console (captain colour pick, How to Play choice, decoders, judges, reader,
// typed guesses, buzzer, recap, final scores and cash).
(function(root){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const pts=n=>(Number(n)||0).toLocaleString('en-GB')+' pts';
 const signed=n=>(n>0?'+':n<0?'−':'')+Math.abs(Number(n)||0).toLocaleString('en-GB');
 const money=p=>'£'+Math.round((Number(p)||0)/100).toLocaleString('en-GB');
 const stageIcon={teamup:'🗣️',mic:'🎤',showdown:'🔔'};
 const stageBlurb={teamup:'One team decodes together and shouts the phrase. The other team holds the answer and taps who said it.',mic:'One player reads without knowing the answer. Everyone else types what they hear for 60 seconds.',showdown:'Two minutes on the clock. Buzz and type. A wrong answer locks your team out for 10 seconds.'};
 const stageValue={teamup:'50 pts a card · pass −25',mic:'50 pts a decoder · reader’s team +25 each',showdown:'100 pts a card · 2:00 round'};
 let draft={key:'',value:''};
 const btn=(type,label,value='',disabled=false,cls='')=>'<button type="button" class="lit-btn '+cls+'" data-lit-action="'+type+'" data-lit-value="'+esc(value)+'"'+(disabled?' disabled':'')+'>'+esc(label)+'</button>';
 const logo='<div class="lit-brand"><img class="lit-logo" src="/assets/lost-in-translation/logo.webp" alt="Lost in Translation" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="lit-wordmark" hidden><b>LOST IN</b><b>TRANSLATION</b></span></div>';
 const portrait='<span class="lit-sheila"><img src="/assets/lost-in-translation/sophie.webp" alt="Sheila" class="lit-host" onerror="this.hidden=true"><b aria-hidden="true">S</b></span>';
 const short=t=>esc(t.name.replace('Team ','')).toUpperCase();
 const teamVars=g=>'--t0:'+esc(g.teams[0].hex)+';--t1:'+esc(g.teams[1].hex);
 function chips(g){
  const out=[];
  if(g.golden)out.push('<span class="lit-chip lit-chip-gold">★ GOLDEN CARD · '+pts(g.cardValue)+'</span>');
  if(g.hinted)out.push('<span class="lit-chip lit-chip-hint">💡 Hint used · half points</span>');
  return out.length?'<div class="lit-chips">'+out.join('')+'</div>':'';
 }
 function tiles(text){return '<div class="lit-tiles">'+String(text||'').split(/\s+/).filter(Boolean).map(w=>'<span class="lit-tile">'+esc(w)+'</span>').join('')+'</div>'}
 function hintLine(g){return g.hint?'<div class="lit-hint">💡 Sheila’s Hint: '+g.hint.words+' words · starts with <b>“'+esc(g.hint.first)+'”</b></div>':''}
 function resultMark(c){return c.result==='correct'?(c.golden?'★ ':'✓ ')+signed(c.value)+(c.by?' · '+c.by:''):c.result==='pass'?'Passed '+signed(c.value):'Time'}
 function pillText(m,g){
  if(m.phase==='colours')return 'CAPTAINS · CHOOSE YOUR COLOURS';
  if(m.phase==='howto')return 'HOW TO PLAY?';
  if(m.phase==='guide')return 'HOW TO PLAY · '+(g.guidePage+1)+' OF '+g.guideTotal;
  if(m.phase==='plan')return 'TONIGHT’S SHOW · ROUND '+(g.stage+1)+' OF '+g.plan.length;
  if(m.phase==='final')return 'FINAL SCORES';
  if(m.phase==='convert')return 'POINTS INTO PLAYBOX CASH';
  if(m.done)return 'FINAL RESULTS';
  if(g.showdown)return 'SHOWDOWN · CARD '+(g.showdown.index+1)+' · '+pts(g.showdown.value);
  if(m.phase==='turnEnd'){const t=g.teams[g.side];return 'TIME’S UP · '+short(t)+' '+signed(g.turnPoints)}
  if(m.phase==='micReveal')return 'PASS THE MIC · THE ANSWER';
  return 'ROUND '+(g.stage+1)+' · '+g.stageTitle.toUpperCase()+(g.turns>1?' · TURN '+g.turn+' OF '+g.turns:'');
 }
 function rail(g,t,art){
  const on=g.side===t.id&&['ready','play','turnEnd'].includes(g.phaseName),reader=g.mic?.reader.id,solved=id=>g.mic?.solved.findIndex(x=>x.id===id)??-1;
  return '<aside class="lit-rail lit-team-'+t.id+(on?' lit-on':'')+'"><h3>'+short(t)+'</h3><div class="lit-cash">'+(Number(t.points)||0).toLocaleString('en-GB')+'<small>pts</small></div><div class="lit-mem">'+t.members.map(p=>{const k=solved(p.id);return '<div class="lit-m'+(p.id===reader?' lit-mic':'')+(k>=0?' lit-solved':'')+'">'+(k>=0?'<span class="lit-vote">✓'+(k+1)+'</span>':'')+'<span class="lit-av">'+art(p)+'</span><small>'+esc(p.name)+'</small></div>'}).join('')+'</div></aside>';
 }
 function caption(m,g){
  const cue=m.cues?.at?.(-1);
  if(m.paused)return '<footer class="lit-caption"><span class="lit-sheila lit-paused">❚❚</span><div><b>PAUSED</b><span>The host has paused the game.</span></div></footer>';
  const reading=g.side>=0?g.teams[g.side]:null;
  const text=cue?cue.text:m.phase==='play'?esc(reading.name)+', read it out and shout the phrase!':m.phase==='mic'?esc(g.mic.reader.name)+' is reading. Type what you hear!':m.phase==='sdClue'?'Fingers on buzzers!':m.phase==='sdBuzz'?(g.showdown?.buzz?.name||'')+' is typing…':m.phase==='colours'?'Captains, pick your team colours on your phone.':'';
  return '<footer class="lit-caption">'+portrait+'<div><b>SHEILA</b><span>'+esc(text)+'</span></div></footer>';
 }
 function recap(cards,limit){
  const shown=cards.slice(-limit),more=cards.length-shown.length;
  return '<div class="lit-recap">'+shown.map(c=>'<div class="lit-rc lit-rc-'+c.result+(c.golden?' lit-rc-gold':'')+'"><div><strong>'+esc(c.answer)+'</strong><i>'+esc(c.clue)+(c.hinted?' · 💡':'')+'</i></div><span>'+esc(resultMark(c))+'</span></div>').join('')+(more>0?'<div class="lit-rc lit-rc-more">+'+more+' earlier</div>':'')+'</div>';
 }
 function roles(g,decode,judge){return '<div class="lit-roles"><div class="lit-role-box lit-team-'+decode.id+'"><b>'+esc(decode.name)+'</b><span>🗣️ Decode: read the nonsense out loud and shout the real phrase</span></div><div class="lit-role-box lit-team-'+judge.id+'"><b>'+esc(judge.name)+'</b><span>✅ Judge: you have the answer. Tap whoever says it first</span></div></div>'}
 function finalPanels(g){const f=g.final,w=f.teamWinner;return '<div class="lit-final">'+g.teams.map(t=>'<div class="lit-final-team lit-team-'+t.id+(w===t.id?' lit-winner':'')+'"><small>'+(w===t.id?'🏆 WINNERS':w===null?'DEAD HEAT':'')+'</small><h2>'+esc(t.name)+'</h2><div class="lit-final-pts">'+(f.teamPoints[t.id]||0).toLocaleString('en-GB')+'<small>pts</small></div><span>'+t.correct+' cards cracked</span></div>').join('')+'</div>'}
 function convertTable(g,art){const f=g.final;return '<div class="lit-convert"><div class="lit-convert-rule">£1 for every team point, shared between the team · everyone gets at least £300</div><div class="lit-convert-grid">'+g.teams.map(t=>'<div class="lit-convert-team lit-team-'+t.id+'"><h3>'+esc(t.name)+' · '+(f.teamPoints[t.id]||0).toLocaleString('en-GB')+' pts → '+money(Math.max(0,f.teamPoints[t.id]||0)*100)+'</h3><div class="lit-convert-row lit-convert-head"><span></span><b>Player</b><span>Share</span><span>Bonus</span><strong>Total</strong></div>'+f.players.filter(p=>p.team===t.id).map(p=>'<div class="lit-convert-row"><span class="lit-av lit-av-sm">'+art(p)+'</span><b>'+esc(p.name)+'</b><span>'+money(p.cash)+'</span><span>+'+money(p.bonus+p.awards)+'</span><strong>'+money(p.total)+'</strong></div>').join('')+'</div>').join('')+'</div></div>'}
 function micGrid(g){const mic=g.mic;return '<div class="lit-micgrid">'+mic.players.map(p=>'<div class="lit-mg lit-team-'+p.team+(p.solved>=0?' lit-mg-ok':'')+'"><b>'+esc(p.name)+'</b><span>'+(p.solved>=0?'✓ '+(p.solved+1)+(p.solved===0?'st':p.solved===1?'nd':p.solved===2?'rd':'th'):p.bot?'bot':p.guesses?p.guesses+' guess'+(p.guesses>1?'es':''):'thinking…')+'</span></div>').join('')+'</div>'}
 function tvStage(m,g,art){
  const reading=g.side>=0?g.teams[g.side]:null,other=g.side>=0?g.teams[1-g.side]:null;
  if(m.phase==='colours')return '<div class="lit-colours">'+g.teams.map(t=>{const cap=t.members.find(p=>p.id===g.captains[t.id]);return '<div class="lit-colour-team lit-team-'+t.id+'"><h2>'+esc(t.name)+'</h2><small>'+(g.colourConfirmed[t.id]?'Colour confirmed ✓':'Captain '+esc(cap?.name||'')+' is choosing')+'</small><div class="lit-colour-mem">'+t.members.map(p=>'<span><span class="lit-av lit-av-sm">'+art(p)+'</span>'+esc(p.name)+(p.id===cap?.id?' · Captain':'')+'</span>').join('')+'</div></div>'}).join('')+'</div>';
  if(m.phase==='howto')return '<div class="lit-card"><small>BEFORE WE START</small><h1>Quick How to Play?</h1><p>Host, choose Yes or No on your phone.</p></div>';
  if(m.phase==='guide'){const p=g.guide||{};return '<div class="lit-guide"><div class="lit-card"><small>HOW TO PLAY · '+(g.guidePage+1)+' OF '+g.guideTotal+'</small><h1>'+esc(p.title)+'</h1><div class="lit-guide-visual">'+esc(p.visual)+'</div><p>'+esc(p.body)+'</p></div></div>'}
  if(m.phase==='plan')return '<div class="lit-plan">'+g.plan.map((r,i)=>'<div class="lit-rnd'+(i===g.stage?' lit-now':'')+(i<g.stage?' lit-past':'')+'"><span class="lit-n">'+(r.key==='showdown'?'FINAL':'ROUND '+(i+1))+(i===g.stage?' · UP NEXT':'')+'</span><span class="lit-ic">'+stageIcon[r.key]+'</span><h4>'+esc(r.title)+'</h4><p>'+esc(stageBlurb[r.key])+'</p><span class="lit-vs">'+esc(stageValue[r.key])+'</span></div>').join('')+'</div>'+(m.settings.golden?'<div class="lit-chips"><span class="lit-chip lit-chip-gold">★ Golden cards = double points · same number for each team</span></div>':'');
  if(m.phase==='ready'&&g.stageKey==='mic'){const r=g.nextReader,t=g.teams[r.team],p=t.members.find(x=>x.id===r.id)||r;return '<div class="lit-ready"><span class="lit-ready-av">'+art(p)+'</span><h1>'+esc(r.name)+' has the mic</h1><p>'+esc(r.name)+' reads the nonsense out loud and can’t see the answer.<br>Everyone else, on both teams, types what they hear.</p><span class="lit-chip lit-team-chip lit-team-'+t.id+'">60 seconds · 50 pts for each decoder · '+esc(t.name)+' +25 for each</span></div>'}
  if(m.phase==='ready')return '<div class="lit-ready"><h1>'+esc(reading.name)+', you’re up!</h1>'+roles(g,reading,other)+'<span class="lit-chip lit-team-chip lit-team-'+reading.id+'">'+m.settings.seconds+' seconds · 50 pts a card · pass −25</span></div>';
  if(m.phase==='play')return chips(g)+'<div class="lit-card'+(g.golden?' lit-card-gold':'')+'"><small>'+esc((g.category||'').toUpperCase())+' · '+esc(reading.name.toUpperCase())+' DECODING</small>'+tiles(g.clue)+'<div class="lit-listen">'+esc(other.name)+' judges: tap whoever says it first</div></div>'+hintLine(g)+
   (g.last?'<div class="lit-last lit-rc-'+g.last.result+'"><span class="lit-last-k">LAST CARD</span><s>'+esc(g.last.clue)+'</s><b>'+esc(g.last.answer)+'</b><em>'+esc(resultMark(g.last))+'</em></div>':'')+
   '<div class="lit-chips"><span class="lit-chip lit-team-chip lit-team-'+g.side+'">This turn: '+g.turnCorrect+' cracked · '+g.turnPassed+' passed · '+signed(g.turnPoints)+' pts</span></div>';
  if(m.phase==='turnEnd'){const l=g.last;return (l?'<div class="lit-card lit-flip'+(l.golden?' lit-card-gold':'')+'"><s class="lit-strike">'+esc(l.clue)+'</s><span class="lit-answer-big">'+esc(l.answer)+(l.result==='correct'?'<span class="lit-tick">✓</span>':'')+'</span><span class="lit-chip lit-chip-dark">'+esc(resultMark(l))+'</span></div>':'<div class="lit-card"><h1>No cards this turn</h1></div>')+recap(g.turnCards,6)}
  if(m.phase==='mic'){const mic=g.mic,rt=g.teams[mic.reader.team],p=rt.members.find(x=>x.id===mic.reader.id)||mic.reader;return (mic.golden?'<div class="lit-chips"><span class="lit-chip lit-chip-gold">★ GOLDEN CARD · double points</span></div>':'')+'<div class="lit-card lit-mic-card'+(mic.golden?' lit-card-gold':'')+'"><span class="lit-av lit-av-big">'+art(p)+'</span><div><small>'+esc((mic.category||'').toUpperCase())+'</small><h1>🎤 '+esc(mic.reader.name)+' is reading</h1><p>Type what you hear. As many guesses as you like.</p></div></div>'+micGrid(g)+'<div class="lit-chips"><span class="lit-chip">'+mic.solved.length+' of '+mic.players.filter(x=>!x.bot).length+' cracked it</span>'+(mic.allGuessed?'<span class="lit-chip">Everyone has guessed · '+esc(mic.reader.name)+' can end the turn</span>':'')+'</div>'}
  if(m.phase==='micReveal'){const mic=g.mic;return '<div class="lit-card lit-flip'+(mic.golden?' lit-card-gold':'')+'"><s class="lit-strike">'+esc(mic.clue)+'</s><span class="lit-answer-big">'+esc(mic.answer)+(mic.solved.length?'<span class="lit-tick">✓</span>':'')+'</span><span class="lit-chip lit-chip-dark">Read by '+esc(mic.reader.name)+(mic.solved.length?' · '+esc(g.teams[mic.reader.team].name)+' +'+mic.solved.length*mic.readerPoints:'')+'</span></div>'+(mic.solved.length?'<div class="lit-recap">'+mic.solved.map((x,i)=>'<div class="lit-rc lit-rc-correct lit-team-'+x.team+'"><div><strong>'+(i+1)+'. '+esc(x.name)+'</strong><i>'+(Math.round(x.ms/100)/10)+'s</i></div><span>+'+x.points+'</span></div>').join('')+'</div>':'<div class="lit-chips"><span class="lit-chip">Nobody cracked it</span></div>')}
  if(g.showdown){
   const sd=g.showdown,r=sd.result,round='<span class="lit-chip lit-sd-round">Round clock <b data-lit-until="'+(sd.roundEnd||'')+'" data-lit-static="'+Math.ceil(sd.leftMs/1000)+'">'+fmt(sd.leftMs)+'</b></span>';
   if(r)return '<div class="lit-card lit-flip'+(r.winnerId?' lit-card-gold':'')+'"><small>'+esc((r.category||'').toUpperCase())+'</small><s class="lit-strike">'+esc(r.clue)+'</s><span class="lit-answer-big">'+esc(r.answer)+(r.winnerId?'<span class="lit-tick">✓</span>':'')+'</span><span class="lit-chip lit-chip-dark">'+(r.winnerId?esc(r.winnerName)+' · '+esc(g.teams[r.team].name)+' +'+r.value:'Nobody got it')+'</span></div>'+wrongs(sd)+'<div class="lit-chips">'+round+'</div>';
   const panel=t=>{const b=sd.buzz&&sd.buzz.team===t.id?sd.buzz:null,locked=sd.locks[t.id]>0;return '<div class="lit-bz lit-team-'+t.id+(b?' lit-hit':'')+(locked?' lit-locked':'')+'"><div class="lit-bz-k">'+short(t)+' · '+pts(t.points)+'</div>'+(b?'<span class="lit-av lit-av-big">'+art(t.members.find(p=>p.id===b.id)||b)+'</span><div class="lit-big">'+esc(b.name).toUpperCase()+' BUZZED!</div><div class="lit-lock">Typing the answer…</div>':locked?'<div class="lit-big">🔒 <span data-lit-until="'+sd.lockUntil[t.id]+'">'+Math.ceil(sd.locks[t.id]/1000)+'s</span></div><div class="lit-lock">Locked out</div>':'<div class="lit-big">🔔</div><div class="lit-lock">Ready to buzz</div>')+'</div>'};
   return '<div class="lit-card"><small>'+esc((sd.category||'').toUpperCase())+' · ANYONE CAN BUZZ</small>'+tiles(sd.clue)+'</div><div class="lit-buzzrow">'+g.teams.map(panel).join('')+'</div>'+wrongs(sd)+'<div class="lit-chips">'+round+'</div>';
  }
  if(m.phase==='final')return finalPanels(g);
  if(m.phase==='convert')return convertTable(g,art);
  if(m.done&&g.final)return finalPanels(g);
  return '';
 }
 const fmt=ms=>{const s=Math.max(0,Math.ceil((Number(ms)||0)/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
 function wrongs(sd){return sd.wrongs.length?'<div class="lit-wrongs">'+sd.wrongs.map(w=>'<span class="lit-wrong lit-team-'+w.team+'">✗ '+esc(w.name)+': '+(w.text===null?'<i>ran out of time</i>':'“'+esc(w.text)+'”')+'</span>').join('')+'</div>':''}
 function renderTV(m,g,art){
  const showClock=['play','mic','sdClue','sdBuzz','colours','howto'].includes(m.phase);
  return '<section class="lit-stage lit-tv lit-phase-'+esc(m.phase)+'" style="'+teamVars(g)+'"><div class="lit-canvas">'+logo+'<div class="lit-pill">'+esc(pillText(m,g))+'</div>'+(showClock?'<div class="lit-clock'+(m.phase==='sdBuzz'?' lit-clock-buzz':'')+'" data-lit-clock data-clock>'+(m.paused?Math.ceil(m.remaining/1000)+'s':'—')+'</div>':'')+
   g.teams.map(t=>rail(g,t,art)).join('')+
   '<div class="lit-main">'+tvStage(m,g,art)+'</div>'+caption(m,g)+'</div></section>';
 }
 // ---------- phone ----------
 function strip(m,g){
  const mid=g.showdown?'SHOWDOWN':['colours','howto','guide'].includes(m.phase)?'GET READY':m.phase==='plan'?'ROUND '+(g.stage+1)+'/'+g.plan.length:['final','convert'].includes(m.phase)||m.done?'FINAL':'ROUND '+(g.stage+1);
  const sub=m.phase==='play'?(g.golden?'★ '+pts(g.cardValue):pts(g.cardValue)):m.phase==='mic'&&g.mic?.golden?'★ double':'';
  const clock=['play','mic','sdClue','sdBuzz','colours','howto'].includes(m.phase)?'<span class="lit-ring" data-lit-clock data-clock>'+(m.paused?Math.ceil(m.remaining/1000)+'s':'—')+'</span>':'';
  return '<div class="lit-strip"><div class="lit-team-0">'+short(g.teams[0])+'<b class="lit-scores">'+(g.teams[0].points||0).toLocaleString('en-GB')+'</b></div><div class="lit-mid">'+mid+(sub?'<b>'+esc(sub)+'</b>':'')+clock+'</div><div class="lit-rt lit-team-1">'+short(g.teams[1])+'<b>'+(g.teams[1].points||0).toLocaleString('en-GB')+'</b></div></div>';
 }
 function form(key,label,placeholder,locked,button){if(draft.key!==key)draft={key,value:''};return '<form class="lit-form" data-lit-form="'+esc(button)+'"><input id="litAnswer" class="field" maxlength="100" autocomplete="off" aria-label="'+esc(label)+'" placeholder="'+esc(placeholder)+'" value="'+esc(draft.value)+'"'+(locked?' disabled':'')+'><button type="submit" class="lit-btn lit-gold-btn"'+(locked?' disabled':'')+'>'+esc(label)+'</button></form>'}
 function phoneBody(m,g,me,locked,canHost){
  let body='',actions='';
  const roleLine=t=>'<div class="lit-role">'+t+'</div>';
  const mine=m.playerIndex>=0?g.teams[m.playerIndex]:null;
  if(m.phase==='colours'){
   const t=mine,captain=t&&g.captains[t.id]===me?.id,done=t&&g.colourConfirmed[t.id];
   if(captain&&!done){const taken=g.colourConfirmed[1-t.id]?g.teams[1-t.id].colour:null;body=roleLine('Captain, pick your colour')+'<div class="lit-colour-grid">'+(g.palette||[]).map(c=>'<button type="button" class="lit-swatch" style="--pick:'+esc(c.hex)+'" data-lit-action="lostColour" data-lit-value="'+esc(c.id)+'" aria-pressed="'+(t.colour===c.id)+'"'+(taken===c.id||locked||!m.actionWindow?' disabled':'')+'>'+esc(c.name)+'</button>').join('')+'</div>';actions=btn('lostColourConfirm','Confirm '+t.name.replace('Team ',''),'',locked||!m.actionWindow||taken===t.colour,'lit-ok');}
   else body='<div class="lit-big-emoji">🎨</div><h2 class="lit-h">'+(done?'Colour confirmed':'Waiting for your captain')+'</h2><p class="lit-copy">'+(t?'You’re on <b>'+esc(t.name)+'</b>.':'Watch the TV.')+'</p>';
  }else if(m.phase==='howto'){
   if(g.host){body=roleLine('How to Play')+'<h2 class="lit-h">Play a quick How to Play?</h2><p class="lit-copy">Sheila explains the rounds and everyone’s role on the TV.</p>';actions=btn('lostHowTo','Yes','true',!canHost,'lit-ok')+btn('lostHowTo','No','false',!canHost,'lit-ghost');}
   else body='<div class="lit-big-emoji">❓</div><h2 class="lit-h">How to Play?</h2><p class="lit-copy">The host is choosing. Watch the TV.</p>';
  }else if(m.phase==='guide'){
   const p=g.guide||{};
   body=roleLine('How to play · '+(g.guidePage+1)+' of '+g.guideTotal)+'<div class="lit-pcard"><small>'+esc(String(p.title||'').toUpperCase())+'</small><strong class="lit-pcard-s">'+esc(p.visual)+'</strong></div><p class="lit-copy">'+esc(p.body)+'</p>';
   if(g.host)actions=btn('lostGuide','Back','back',!canHost||g.guidePage===0,'lit-ghost')+btn('lostGuide','Next','next',!canHost)+btn('lostGuide','Skip','skip',!canHost,'lit-ghost');
  }else if(m.phase==='plan'){
   const r=g.plan[g.stage];
   body=roleLine('Tonight’s show')+'<div class="lit-pcard"><small>'+(r.key==='showdown'?'FINAL':'ROUND '+(g.stage+1))+' · '+esc(stageValue[r.key].toUpperCase())+'</small><strong>'+stageIcon[r.key]+' '+esc(r.title)+'</strong></div><p class="lit-copy">'+esc(stageBlurb[r.key])+'</p>'+(g.host?'':'<p class="lit-wait">Watch the TV. The host will start the round.</p>');
   if(g.host)actions=btn('lostAdvance',r.key==='showdown'?'Start the Showdown':'Start round '+(g.stage+1),'',!canHost);
  }else if(m.phase==='ready'){
   if(g.stageKey==='mic'){const r=g.nextReader,reader=r?.id===me?.id;body='<div class="lit-big-emoji">'+(reader?'🎤':'⌨️')+'</div><h2 class="lit-h">'+(reader?'You have the mic!':esc(r?.name)+' has the mic')+'</h2><p class="lit-copy">'+(reader?'Read the nonsense out loud, clearly. You won’t see the answer. Your team scores for everyone who cracks it.':'Listen and type what you hear. As many guesses as you like for 60 seconds.')+'</p>';}
   else{const decoding=m.playerIndex===g.side;body='<div class="lit-big-emoji">'+(decoding?'🗣️':'✅')+'</div><h2 class="lit-h">'+(decoding?'Your team decodes':'Your team judges')+'</h2><p class="lit-copy">'+(decoding?'Read the nonsense out loud together and shout the real phrase. Pass costs 25 points.':'You’ll see the answer. Tap the name of whoever says it first.')+'</p>';}
   if(g.host)actions=btn('lostBegin','Start turn','',!canHost);
  }else if(m.phase==='play'){
   if(g.testHost&&!g.judge){
    body=roleLine('Practice · read it aloud')+chips(g)+'<div class="lit-pcard'+(g.golden?' lit-gold':'')+'"><small>READ IT ALOUD</small><strong>'+esc(g.clue)+'</strong>'+(g.testRevealed?'<div class="lit-practice-answer"><small>Revealed answer</small><b>'+esc(g.answer)+'</b></div>':'')+'</div><span class="lit-status">Host-controlled practice · demo cards</span>';
    actions=(g.testRevealed?btn('lostTestCorrect','Mark correct','',locked||!m.actionWindow,'lit-ok'):btn('lostTestReveal','Reveal answer','',locked||!m.actionWindow))+btn('lostTestPass','Pass −25','',locked||!m.actionWindow,'lit-pass');
   }else if(g.decoding){
    body=roleLine('Decode it together')+chips(g)+'<div class="lit-pcard'+(g.golden?' lit-gold':'')+'"><small>'+(g.golden?'★ GOLDEN · ':'')+esc((g.category||'').toUpperCase())+'</small><strong>'+esc(g.clue)+'</strong></div>'+hintLine(g)+'<p class="lit-copy">Say it out loud and shout the real phrase. The other team marks it.</p>';
    actions=(m.settings.hints?btn('lostHint',g.hinted?'💡 Hint shown':'💡 Hint','',locked||!m.actionWindow||!g.hintAvailable,'lit-ghost'):'')+btn('lostPass','Pass −25','',locked||!m.actionWindow,'lit-pass');
   }else if(g.judge){
    const t=g.teams[g.side];
    body=roleLine('You’re judging')+'<div class="lit-pcard lit-pink"><small>THE ANSWER · KEEP IT QUIET</small><strong>'+esc(g.answer)+'</strong></div><div class="lit-hint lit-hint-judge">They’re reading: <b>'+esc(g.clue)+'</b></div>'+(g.hinted?'<div class="lit-hint">💡 Hint used · half points</div>':'')+'<p class="lit-copy">Who said it first? Tap their name.</p>';
    actions='<div class="lit-credit">'+t.members.map(p=>btn('lostGotIt',p.name,p.id,locked||!m.actionWindow,'lit-ok')).join('')+'</div>';
   }else body='<p class="lit-wait">Watch the TV.</p>';
  }else if(m.phase==='turnEnd'){
   const t=g.teams[g.side];
   body='<div class="lit-pcard lit-team-card lit-team-'+t.id+'"><small>'+esc(g.stageTitle.toUpperCase())+' · '+esc(t.name.toUpperCase())+'</small><strong>'+signed(g.turnPoints)+' pts</strong><span>'+g.turnCorrect+' cracked · '+g.turnPassed+' passed</span></div><div class="lit-mini">'+g.turnCards.map(c=>'<div><span>'+(c.golden?'★ ':'')+(c.hinted?'💡 ':'')+esc(c.answer)+'</span><b class="lit-rc-'+c.result+'">'+esc(resultMark(c))+'</b></div>').join('')+'</div>'+(g.host?'':'<p class="lit-wait">Waiting for the host</p>');
   if(g.host)actions=btn('lostAdvance',g.exhausted?'Finish':'Next','',!canHost);
  }else if(m.phase==='mic'){
   const mic=g.mic;
   if(mic.reader.id===me?.id){body=roleLine('Read it out loud')+(mic.golden?'<div class="lit-chips"><span class="lit-chip lit-chip-gold">★ GOLDEN · double points</span></div>':'')+'<div class="lit-pcard'+(mic.golden?' lit-gold':'')+'"><small>'+esc((mic.category||'').toUpperCase())+' · YOU CAN’T SEE THE ANSWER</small><strong>'+esc(mic.clue)+'</strong></div><span class="lit-status">'+mic.solved.length+' cracked it'+(mic.allGuessed?' · everyone has guessed':'')+'</span>';actions=btn('lostEndMic','End turn','',locked||!mic.canEnd,'lit-ghost');}
   else if(g.testHost&&mic.clue){body=roleLine('Practice · '+esc(mic.reader.name)+' is reading')+'<div class="lit-pcard lit-pcard-sm"><small>READ IT ALOUD FOR THE BOT</small><strong>'+esc(mic.clue)+'</strong></div>'+form(m.id+':mic:'+mic.reader.id,'Guess','Type what you hear',locked,'lostGuess');actions=btn('lostEndMic','End turn','',locked||!mic.allGuessed,'lit-ghost');}
   else{
    const solved=mic.mine.some(x=>x.ok);
    body=roleLine('Listen to '+esc(mic.reader.name))+(mic.golden?'<div class="lit-chips"><span class="lit-chip lit-chip-gold">★ GOLDEN · double points</span></div>':'')+(solved?'<div class="lit-pcard lit-gold"><small>YOU CRACKED IT</small><strong>'+esc(mic.mine.find(x=>x.ok).text)+'</strong><span>+'+mic.points+' for your team</span></div>':form(m.id+':mic:'+mic.reader.id,'Guess','Type what you hear',locked,'lostGuess'))+
     '<div class="lit-mini lit-guesses">'+mic.mine.filter(x=>!x.ok).slice().reverse().map(x=>'<div><span>'+esc(x.text)+'</span><b class="lit-rc-pass">✗</b></div>').join('')+'</div>';
   }
  }else if(m.phase==='micReveal'){
   const mic=g.mic;body=roleLine('Pass the Mic · the answer')+'<div class="lit-pcard'+(mic.golden?' lit-gold':'')+'"><small>'+esc(mic.clue)+'</small><strong>'+esc(mic.answer)+'</strong><span>'+(mic.solved.length?mic.solved.length+' cracked it':'Nobody got it')+'</span></div><div class="lit-mini">'+mic.solved.map((x,i)=>'<div><span>'+(i+1)+'. '+esc(x.name)+'</span><b>+'+x.points+'</b></div>').join('')+'</div>';
   if(g.host)actions=btn('lostAdvance','Next','',!canHost);
  }else if(g.showdown){
   const sd=g.showdown,r=sd.result;
   if(r){body=roleLine('Showdown')+'<div class="lit-pcard'+(r.winnerId?' lit-gold':'')+'"><small>THE ANSWER</small><strong>'+esc(r.answer)+'</strong><span>'+(r.winnerId?esc(r.winnerName)+' +'+r.value:'Nobody got it')+'</span></div>';if(g.host)actions=btn('lostAdvance','Next card','',!canHost);}
   else if(sd.isBuzzer){body=roleLine('You buzzed! Type the answer')+'<div class="lit-pcard lit-pcard-sm"><small>'+esc((sd.category||'').toUpperCase())+'</small><strong>'+esc(sd.clue)+'</strong></div>'+form(m.id+':sd:'+sd.index+':'+sd.wrongs.length,'Lock in answer','Type the real phrase',locked,'lostAnswer');}
   else if(m.phase==='sdBuzz'){body=roleLine('Showdown')+'<div class="lit-pcard lit-pcard-sm"><small>'+esc((sd.category||'').toUpperCase())+'</small><strong>'+esc(sd.clue)+'</strong></div><div class="lit-big-emoji">⌨️</div><h2 class="lit-h">'+esc(sd.buzz?.name)+' is answering…</h2>'+phoneWrongs(sd);}
   else{
    const t=m.playerIndex,lockMs=t>=0?sd.locks[t]:0;
    body=roleLine('Showdown')+'<div class="lit-pcard lit-pcard-sm"><small>'+esc((sd.category||'').toUpperCase())+'</small><strong>'+esc(sd.clue)+'</strong></div>'+(t>=0?'<button type="button" class="lit-buzz" data-lit-action="lostBuzz" data-lit-value=""'+(locked||!sd.canBuzz?' disabled':'')+'>'+(lockMs?'🔒 <span data-lit-until="'+sd.lockUntil[t]+'">'+Math.ceil(lockMs/1000)+'s</span>':'BUZZ!')+'</button>':'')+'<p class="lit-copy">'+(lockMs?'Your team is locked out for a few seconds.':'Buzz, then type the answer.')+'</p>'+phoneWrongs(sd);
   }
  }else if(['final','convert'].includes(m.phase)||m.done){
   const f=g.final,p=f?.players.find(x=>x.id===me?.id),w=f?.teamWinner;
   body=roleLine(m.phase==='convert'?'Points into PlayBox cash':'Final scores')+'<h2 class="lit-h">'+(w===null||w===undefined?'A dead heat!':esc(g.teams[w].name)+' wins!')+'</h2><p class="lit-copy">'+g.teams.map(t=>esc(t.name)+' '+pts(f?.teamPoints[t.id])).join(' · ')+'</p>'+(p&&m.phase!=='final'?'<div class="lit-pcard lit-gold"><small>YOUR CASH</small><strong>'+money(p.total)+'</strong><span>'+pts(p.points)+' scored · team share '+money(p.cash)+' · bonus '+money(p.bonus+p.awards)+'</span></div>':p?'<div class="lit-pcard"><small>YOU SCORED</small><strong>'+pts(p.points)+'</strong></div>':'');
   if(g.host&&!m.done)actions=btn('lostAdvance',m.phase==='convert'?'Show the podium':'Next','',!canHost);
  }
  return {body,actions};
 }
 function phoneWrongs(sd){return sd.wrongs.length?'<div class="lit-mini">'+sd.wrongs.map(w=>'<div><span>✗ '+esc(w.name)+'</span><b class="lit-rc-pass">'+(w.text===null?'out of time':'“'+esc(w.text)+'”')+'</b></div>').join('')+'</div>':''}
 function render(el,m,opts={}){
  if(!m?.lost)return;
  const g={...m.lost,phaseName:m.phase},isTV=m.mainScreen,locked=m.paused||opts.offline,canHost=g.canHostAct&&!locked,art=opts.avatarMarkup||(()=>'');
  g.guide=api.guide[g.guidePage]||api.guide[0];
  if(g.showdown){const now=opts.serverNow||Date.now();g.showdown={...g.showdown,roundEnd:['sdClue','sdBuzz'].includes(m.phase)&&!m.paused?now+g.showdown.leftMs:null,lockUntil:g.showdown.locks.map(x=>x?now+x:0)}}
  const self=g.self?{id:g.self}:null;
  // Keep a half-typed guess across redraws (other players' guesses and buzzes redraw the screen).
  const live=el.querySelector?.('#litAnswer');if(live&&draft.key)draft.value=live.value;
  if(isTV)el.innerHTML=renderTV(m,g,art);
  else{
   const {body,actions}=phoneBody({...m,id:g.self||''},g,self,locked,canHost);
   el.innerHTML='<section class="lit-stage lit-phone lit-phase-'+esc(m.phase)+(m.playerIndex>=0?' lit-local-'+m.playerIndex:'')+'" style="'+teamVars(g)+'">'+strip(m,g)+'<div class="lit-body">'+body+'</div>'+(actions?'<div class="lit-actions">'+actions+'</div>':'')+(m.paused?'<footer class="lit-caption-phone">Game paused</footer>':'')+'</section>';
  }
  el.querySelectorAll('[data-lit-action]').forEach(b=>b.addEventListener('click',()=>{if(b.disabled)return;b.disabled=true;const v=b.dataset.litValue,value=v==='true'?true:v==='false'?false:v;Promise.resolve(opts.command?.(b.dataset.litAction,value)).finally(()=>{if(b.isConnected)b.disabled=false;});}));
  const f=el.querySelector?.('[data-lit-form]');
  if(f){const input=f.querySelector('input'),type=f.dataset.litForm;input.addEventListener('input',()=>{draft.value=input.value});f.addEventListener('submit',e=>{e.preventDefault();const v=input.value.trim();if(!v)return;const b=f.querySelector('button');b.disabled=true;draft.value='';input.value='';Promise.resolve(opts.command?.(type,v)).finally(()=>{if(b.isConnected)b.disabled=false;});});}
 }
 function refreshClock(el,m,serverNow=Date.now()){
  el.querySelectorAll('[data-lit-clock]').forEach(c=>{const n=Math.max(0,Math.ceil((m.paused?m.remaining:m.deadline-serverNow)/1000));c.textContent=n+'s';});
  el.querySelectorAll('[data-lit-until]').forEach(c=>{const until=Number(c.dataset.litUntil);if(!until||m.paused)return;const left=Math.max(0,until-serverNow);c.textContent=c.closest('.lit-sd-round')?fmt(left):Math.ceil(left/1000)+'s';});
 }
 const api={render,refreshClock,guide:[
  {title:'How it works',body:'Every card is a famous phrase spelt as nonsense. Say it out loud, quickly, and listen to the sound. The real phrase pops out.',visual:'Awfa wunan wunfa awl'},
  {title:'Team Up',body:'One team decodes together: the nonsense is on the TV and their phones, and they shout the real phrase. The other team sees the answer and taps whoever said it first. 50 points a card; a pass costs 25.',visual:'🗣️ decode · ✅ judge'},
  {title:'Pass the Mic',body:'One player reads the nonsense aloud without knowing the answer. Everyone else, on both teams, types what they hear: as many guesses as you like for 60 seconds. 50 points for each decoder, 25 to the reader’s team for each.',visual:'🎤 → ⌨️ ⌨️ ⌨️'},
  {title:'Showdown',body:'Two minutes on the clock. The phrase is on the TV: buzz, then type your answer. A wrong answer locks your team out for 10 seconds. 100 points a card.',visual:'🔔 2:00'},
  {title:'Golden cards and cash',body:'Golden cards are worth double and each team gets the same number. At the end every point is worth £1 to your team, shared between you, and nobody leaves with less than £300.',visual:'★ → £'}
 ]};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBLostUI=api;
})(typeof globalThis==='object'?globalThis:this);
