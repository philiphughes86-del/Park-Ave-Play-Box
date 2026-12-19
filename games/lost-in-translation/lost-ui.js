'use strict';
// Lost in Translation screens (mockup v1, approved 19 December with Phil's rule changes).
// TV: fixed 1280×720 canvas in --u units. During Team Up and Pass the Mic the TV hides the clue (the reading team must
// listen, not read) and shows one blank tile per word; each finished card is then revealed with its real phrase.
// Phone: role screens inside the shared console (decoder, guesser, quiet teammate, judge, buzzer, recap).
(function(root){
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=p=>'£'+Math.round((Number(p)||0)/100).toLocaleString('en-GB');
 const guide=[
  ['Team Up','The decoder reads nonsense words aloud. Their own team shouts the real phrase. Every opposing judge taps Got It.','Ache Wick Cup Puff Tea'],
  ['Pass the Mic','Worth double. One teammate reads to the next, then the mic passes on.','🎤 → 👂 → 🎤'],
  ['Bonuses','Golden Phrase doubles the value. Three in a row earns £50. Sheila’s Hint halves the value.','★ 🔥 💡'],
  ['Showdown','Everyone sees the clue. Buzz, then type the answer. Wrong answers go up on the TV.','🔔 £300 a clue']
 ];
 const stageIcon={teamup:'🗣️',mic:'🎤',showdown:'🔔'};
 const stageBlurb={teamup:'Decoder reads, your team shouts it, the other team judges.',mic:'One teammate reads to the next, then the mic passes on. Everyone reads.',showdown:'Everyone sees the clue. Buzz, type the answer. Wrong answers lock your team out.'};
 let draft={key:'',value:''};
 const btn=(type,label,value='',disabled=false,cls='')=>'<button type="button" class="lit-btn '+cls+'" data-lit-action="'+type+'" data-lit-value="'+esc(value)+'"'+(disabled?' disabled':'')+'>'+esc(label)+'</button>';
 const logo='<div class="lit-brand"><img class="lit-logo" src="/assets/lost-in-translation/logo.webp" alt="Lost in Translation" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="lit-wordmark" hidden><b>LOST IN</b><b>TRANSLATION</b></span></div>';
 const portrait='<span class="lit-sheila"><img src="/assets/lost-in-translation/sophie.webp" alt="Sheila" class="lit-host" onerror="this.hidden=true"><b aria-hidden="true">S</b></span>';
 function chips(g,m){
  const out=[];
  if(g.golden)out.push('<span class="lit-chip lit-chip-gold">★ GOLDEN PHRASE · '+money(g.cardValue)+'</span>');
  if(g.streak>=2)out.push('<span class="lit-chip lit-chip-fire">🔥 '+g.streak+' in a row</span>');
  if(g.hinted)out.push('<span class="lit-chip lit-chip-hint">💡 Hint used · half value</span>');
  return out.length?'<div class="lit-chips">'+out.join('')+'</div>':'';
 }
 function tiles(text){return '<div class="lit-tiles">'+String(text||'').split(/\s+/).filter(Boolean).map(w=>'<span class="lit-tile">'+esc(w)+'</span>').join('')+'</div>'}
 function blankTiles(n){return '<div class="lit-tiles lit-tiles-blank" aria-label="'+n+' words">'+Array.from({length:n},()=>'<span class="lit-tile">?</span>').join('')+'</div>'}
 function hintLine(g){return g.hint?'<div class="lit-hint">💡 Sheila’s Hint: '+g.hint.words+' words · starts with <b>“'+esc(g.hint.first)+'”</b></div>':''}
 function resultMark(c){return c.result==='correct'?(c.golden?'★ ':'✓ ')+money(c.value+(c.bonus||0)):c.result==='pass'?'Passed':'Time'}
 function pillText(m,g){
  if(m.phase==='guide')return 'HOW TO PLAY · '+(g.guidePage+1)+' OF '+guide.length;
  if(m.phase==='plan')return 'TONIGHT’S SHOW · ROUND '+(g.stage+1)+' OF '+g.plan.length;
  if(m.done)return 'FINAL RESULTS';
  if(g.showdown)return 'SHOWDOWN · CLUE '+(g.showdown.index+1)+' OF '+g.showdown.total+' · '+money(g.showdown.value);
  if(m.phase==='turnEnd'){const t=g.teams[g.side];return 'TIME’S UP · '+t.name.replace('Team ','').toUpperCase()+' +'+money(g.turnBank)}
  return 'ROUND '+(g.stage+1)+' · '+g.stageTitle.toUpperCase()+(g.turns>1?' · TURN '+g.turn+' OF '+g.turns:'');
 }
 function rail(g,t,art){
  const reader=g.decoder?.id,listener=g.guesser?.id;
  return '<aside class="lit-rail lit-team-'+t.id+(t.id===g.side&&!g.showdown?' lit-on':'')+'"><h3>'+esc(t.name.replace('Team ','')).toUpperCase()+'</h3><div class="lit-cash">'+money(t.bank)+'</div><div class="lit-mem">'+t.members.map(p=>'<div class="lit-m'+(p.id===reader&&!g.showdown?' lit-mic':'')+(p.id===listener?' lit-ear':'')+'">'+(g.votes.includes(p.id)?'<span class="lit-vote">✅</span>':'')+'<span class="lit-av">'+art(p)+'</span><small>'+esc(p.name)+'</small></div>').join('')+'</div></aside>';
 }
 function caption(m,g){
  const cue=m.cues?.at?.(-1);
  if(m.paused)return '<footer class="lit-caption"><span class="lit-sheila lit-paused">❚❚</span><div><b>PAUSED</b><span>The host has paused the game.</span></div></footer>';
  const text=cue?cue.text:m.phase==='play'?(g.decoder?.name||'')+(g.guesser?' is reading to '+g.guesser.name:' is reading')+'. Listen carefully!':m.phase==='sdClue'?'Fingers on buzzers!':m.phase==='sdBuzz'?esc(g.showdown?.buzz?.name)+' is typing…':'';
  return '<footer class="lit-caption">'+portrait+'<div><b>SHEILA</b><span>'+esc(text)+'</span></div></footer>';
 }
 function judgeDots(g){return '<div class="lit-judges">Judges '+Array.from({length:g.required},(_,i)=>'<span class="lit-dot'+(i<g.confirmed?' lit-ok':'')+'">'+(i<g.confirmed?'✓':'')+'</span>').join('')+' '+g.confirmed+' of '+g.required+' confirmed</div>'}
 function recap(cards,limit){
  const shown=cards.slice(-limit),more=cards.length-shown.length;
  return '<div class="lit-recap">'+shown.map(c=>'<div class="lit-rc lit-rc-'+c.result+(c.golden?' lit-rc-gold':'')+'"><div><strong>'+esc(c.answer)+'</strong><i>'+esc(c.clue)+(c.hinted?' · 💡':'')+'</i></div><span>'+esc(resultMark(c))+'</span></div>').join('')+(more>0?'<div class="lit-rc lit-rc-more">+'+more+' earlier</div>':'')+'</div>';
 }
 function tvStage(m,g,art){
  const mainTeam=g.teams[g.side];
  if(m.phase==='guide'){const p=guide[g.guidePage]||guide[0];return '<div class="lit-stage-wide lit-guide"><div class="lit-card"><small>HOW TO PLAY</small><h1>'+esc(p[0])+'</h1><div class="lit-guide-visual">'+esc(p[2])+'</div><p>'+esc(p[1])+'</p></div></div>'}
  if(m.phase==='plan')return '<div class="lit-stage-wide"><div class="lit-plan">'+g.plan.map((r,i)=>'<div class="lit-rnd'+(i===g.stage?' lit-now':'')+(i<g.stage?' lit-past':'')+'"><span class="lit-n">'+(r.key==='showdown'?'FINAL':'ROUND '+(i+1))+(i===g.stage?' · UP NEXT':'')+'</span><span class="lit-ic">'+stageIcon[r.key]+'</span><h4>'+esc(r.title)+'</h4><p>'+esc(stageBlurb[r.key])+'</p><span class="lit-v">'+money(r.value)+'</span><span class="lit-vs">'+(r.key==='showdown'?'per clue · '+m.settings.showdown+' clues':'per phrase')+'</span></div>').join('')+'</div>'+
   '<div class="lit-chips">'+(m.settings.golden?'<span class="lit-chip lit-chip-gold">★ Golden Phrase = double value</span>':'')+'<span class="lit-chip lit-chip-fire">🔥 3 in a row = +£50 streak bonus</span>'+(m.settings.hints?'<span class="lit-chip">💡 Sheila’s Hint = half value</span>':'')+'</div></div>';
  if(m.phase==='ready'){const d=g.decoder,line=g.stageKey==='mic'&&g.nextGuesser?esc(d.name)+' reads to '+esc(g.nextGuesser.name)+', then the mic passes on.':esc(mainTeam.name)+' shouts the answers. '+esc(g.teams[1-g.side].name)+' judges.';return '<div class="lit-ready"><span class="lit-ready-av">'+art(mainTeam.members.find(p=>p.id===d.id)||d)+'</span><h1>'+esc(d.name)+', you’re up!</h1><p>'+line+'</p><span class="lit-chip lit-team-chip-'+g.side+'">'+m.settings.seconds+' seconds · '+money(g.stageValue)+' a phrase</span></div>'}
  if(m.phase==='play'){
   const who=g.guesser?esc(g.decoder.name)+' → '+esc(g.guesser.name):esc(g.decoder.name)+' is reading';
   return chips(g,m)+'<div class="lit-card'+(g.golden?' lit-card-gold':'')+'"><small>'+esc((g.category||'').toUpperCase())+' · '+who.toUpperCase()+'</small>'+blankTiles(g.clueWords)+'<div class="lit-listen">👂 '+(g.guesser?esc(g.guesser.name)+', listen!':esc(mainTeam.name)+', listen and shout it out!')+'</div></div>'+hintLine(g)+judgeDots(g)+
    (g.last?'<div class="lit-last lit-rc-'+g.last.result+'"><span class="lit-last-k">LAST CARD</span><s>'+esc(g.last.clue)+'</s><b>'+esc(g.last.answer)+'</b><em>'+esc(resultMark(g.last))+'</em></div>':'')+
    '<div class="lit-chips"><span class="lit-chip lit-team-chip-'+g.side+'">This turn: '+g.turnCorrect+' decoded · '+g.turnPassed+' passed · '+money(g.turnBank)+'</span></div>';
  }
  if(m.phase==='turnEnd'){const l=g.last;return (l?'<div class="lit-card lit-flip'+(l.golden?' lit-card-gold':'')+'"><s class="lit-strike">'+esc(l.clue)+'</s><span class="lit-answer-big">'+esc(l.answer)+(l.result==='correct'?'<span class="lit-tick">✓</span>':'')+'</span><span class="lit-chip '+(l.result==='correct'?'lit-chip-gold':'')+'">'+esc(resultMark(l))+'</span></div>':'<div class="lit-card"><h1>No cards this turn</h1></div>')+recap(g.turnCards,6)}
  if(g.showdown){
   const sd=g.showdown,r=sd.result;
   if(r)return '<div class="lit-stage-wide"><div class="lit-card lit-flip'+(r.winnerId?' lit-card-gold':'')+'"><small>'+esc((r.category||'').toUpperCase())+'</small><s class="lit-strike">'+esc(r.clue)+'</s><span class="lit-answer-big">'+esc(r.answer)+(r.winnerId?'<span class="lit-tick">✓</span>':'')+'</span><span class="lit-chip '+(r.winnerId?'lit-team-chip-'+r.team:'')+'">'+(r.winnerId?esc(r.winnerName)+' · '+esc(g.teams[r.team].name)+' +'+money(r.value):'Nobody got it')+'</span></div>'+wrongs(sd,g)+'</div>';
   const panel=t=>{const b=sd.buzz&&sd.buzz.team===t.id?sd.buzz:null,locked=sd.locked.includes(t.id);return '<div class="lit-bz lit-team-'+t.id+(b?' lit-hit':'')+(locked?' lit-locked':'')+'"><div class="lit-bz-k">'+esc(t.name.replace('Team ','')).toUpperCase()+' · '+money(t.bank)+'</div>'+(b?'<span class="lit-av lit-av-big">'+art(t.members.find(p=>p.id===b.id)||b)+'</span><div class="lit-big">'+esc(b.name).toUpperCase()+' BUZZED!</div><div class="lit-lock">Typing the answer…</div>':locked?'<div class="lit-big">🔒</div><div class="lit-lock">Locked out of this clue</div>':'<div class="lit-big">🔔</div><div class="lit-lock">'+(sd.buzz?'Can buzz if they miss':'Ready to buzz')+'</div>')+'</div>'};
   return '<div class="lit-stage-wide"><div class="lit-card"><small>'+esc((sd.category||'').toUpperCase())+' · ANYONE CAN BUZZ</small>'+tiles(sd.clue)+'</div><div class="lit-buzzrow">'+g.teams.map(panel).join('')+'</div>'+wrongs(sd,g)+'</div>';
  }
  if(m.done){const [a,b]=g.teams;return '<div class="lit-ready"><h1>'+esc(a.bank===b.bank?'A dead heat!':(a.bank>b.bank?a.name:b.name)+' wins!')+'</h1><p>'+esc(a.name)+' '+money(a.bank)+' · '+esc(b.name)+' '+money(b.bank)+'</p></div>'}
  return '';
 }
 function wrongs(sd,g){return sd.wrongs.length?'<div class="lit-wrongs">'+sd.wrongs.map(w=>'<span class="lit-wrong lit-team-'+w.team+'">✗ '+esc(w.name)+': '+(w.text===null?'<i>ran out of time</i>':'“'+esc(w.text)+'”')+'</span>').join('')+'</div>':''}
 function renderTV(m,g,art){
  const showClock=['play','sdClue','sdBuzz'].includes(m.phase);
  const wide=['guide','plan'].includes(m.phase)||!!g.showdown;
  return '<section class="lit-stage lit-tv lit-phase-'+esc(m.phase)+'"><div class="lit-canvas">'+logo+'<div class="lit-pill">'+esc(pillText(m,g))+'</div>'+(showClock?'<div class="lit-clock'+(m.phase==='sdBuzz'?' lit-clock-buzz':'')+'" data-lit-clock data-clock>'+(m.paused?Math.ceil(m.remaining/1000)+'s':'—')+'</div>':'')+
   (wide?'':g.teams.map(t=>rail(g,t,art)).join(''))+
   '<div class="lit-scores lit-scores-tv">'+g.teams.map(t=>'<span class="lit-team-'+t.id+'">'+esc(t.name)+' '+money(t.bank)+'</span>').join('')+'</div>'+
   '<div class="lit-main'+(wide?' lit-main-wide':'')+'">'+tvStage(m,g,art)+'</div>'+caption(m,g)+'</div></section>';
 }
 // ---------- phone ----------
 function strip(m,g){
  const mid=g.showdown?'CLUE '+(g.showdown.index+1)+'/'+g.showdown.total:m.phase==='plan'?'ROUND '+(g.stage+1)+'/'+g.plan.length:m.done?'FINAL':'ROUND '+(g.stage+1);
  const sub=m.phase==='play'?(g.golden?'★ '+money(g.cardValue):g.streak>=2?'🔥 '+g.streak+' in a row':money(g.cardValue)):g.showdown?money(g.showdown.value):'';
  const clock=['play','sdClue','sdBuzz'].includes(m.phase)?'<span class="lit-ring" data-lit-clock data-clock>'+(m.paused?Math.ceil(m.remaining/1000)+'s':'—')+'</span>':'';
  return '<div class="lit-strip"><div class="lit-team-0">CORAL<b class="lit-scores">'+money(g.teams[0].bank)+'</b></div><div class="lit-mid">'+mid+(sub?'<b>'+esc(sub)+'</b>':'')+clock+'</div><div class="lit-rt lit-team-1">BLUE<b>'+money(g.teams[1].bank)+'</b></div></div>';
 }
 function phoneBody(m,g,me,locked,canHost){
  let body='',actions='';
  const roleLine=t=>'<div class="lit-role">'+t+'</div>';
  if(m.phase==='guide'){
   const p=guide[g.guidePage]||guide[0];
   body=roleLine('How to play · '+(g.guidePage+1)+' of '+guide.length)+'<div class="lit-pcard"><small>'+esc(p[0].toUpperCase())+'</small><strong class="lit-pcard-s">'+esc(p[2])+'</strong></div><p class="lit-copy">'+esc(p[1])+'</p>';
   if(g.host)actions=btn('lostGuide','Back','back',!canHost||g.guidePage===0,'lit-ghost')+btn('lostGuide','Next','next',!canHost)+btn('lostGuide','Skip','skip',!canHost,'lit-ghost');
  }else if(m.phase==='plan'){
   const r=g.plan[g.stage];
   body=roleLine('Tonight’s show')+'<div class="lit-pcard"><small>'+(r.key==='showdown'?'FINAL':'ROUND '+(g.stage+1))+' · '+money(r.value)+(r.key==='showdown'?' A CLUE':' A PHRASE')+'</small><strong>'+stageIcon[r.key]+' '+esc(r.title)+'</strong></div><p class="lit-copy">'+esc(stageBlurb[r.key])+'</p>'+(g.host?'':'<p class="lit-wait">Watch the TV. The host will start the round.</p>');
   if(g.host)actions=btn('lostAdvance',r.key==='showdown'?'Start the Showdown':'Start round '+(g.stage+1),'',!canHost);
  }else if(m.phase==='ready'){
   const mine=g.decoder?.id===me?.id;
   body='<div class="lit-big-emoji">'+(mine?'🎤':me?.id===g.nextGuesser?.id?'👂':'⏳')+'</div><h2 class="lit-h">'+(mine?'You’re reading next!':esc(g.decoder?.name)+' is up next')+'</h2><p class="lit-copy">'+(g.stageKey==='mic'&&g.nextGuesser?esc(g.decoder.name)+' reads to '+esc(g.nextGuesser.name)+', then the mic passes on.':me&&m.playerIndex===g.side?'Your team shouts the answers.':'Your team judges this turn.')+'</p>';
   if(g.host)actions=btn('lostBegin','Start turn','',!canHost);
  }else if(m.phase==='play'){
   const status='<span class="lit-status">'+g.confirmed+' of '+g.required+' judges confirmed</span>';
   if(g.testHost){
    body=roleLine(g.decoder.bot?'Practice · '+esc(g.decoder.name)+' is reading':'Practice · read it aloud')+chips(g,m)+'<div class="lit-pcard'+(g.golden?' lit-gold':'')+'"><small>READ IT ALOUD</small><strong>'+esc(g.clue)+'</strong>'+(g.testRevealed?'<div class="lit-practice-answer"><small>Revealed answer</small><b>'+esc(g.answer)+'</b></div>':'')+'</div><span class="lit-status">Host-controlled practice · demo cards</span>';
    actions=(g.testRevealed?btn('lostTestCorrect','Mark correct','',locked||!m.actionWindow,'lit-ok'):btn('lostTestReveal','Reveal answer','',locked||!m.actionWindow))+btn('lostTestPass','Pass','',locked||!m.actionWindow,'lit-pass');
   }else if(g.isDecoder){
    body=roleLine(g.guesser?'Read it to '+esc(g.guesser.name):'Read it aloud to your team')+chips(g,m)+'<div class="lit-pcard'+(g.golden?' lit-gold':'')+'"><small>'+(g.golden?'★ GOLDEN PHRASE · ':'')+esc((g.category||'').toUpperCase())+'</small><strong>'+esc(g.clue)+'</strong></div>'+hintLine(g)+status;
    actions=(m.settings.hints?btn('lostHint',g.hinted?'💡 Hint shown':'💡 Hint','',locked||!m.actionWindow||!g.hintAvailable,'lit-ghost'):'')+btn('lostPass','Pass','',locked||!m.actionWindow,'lit-pass');
   }else if(g.judge){
    body=roleLine('You’re judging')+'<div class="lit-pcard lit-pink"><small>SECRET ANSWER · KEEP IT QUIET</small><strong>'+esc(g.answer)+'</strong></div><div class="lit-hint lit-hint-judge">They’re reading: <b>'+esc(g.clue)+'</b></div>'+(g.hinted?'<div class="lit-hint">💡 Hint used · half value</div>':'')+status;
    actions=btn('lostGotIt',g.voted?'Confirmed ✓':'Got it!','',locked||g.voted||!m.actionWindow,'lit-ok');
   }else if(g.isGuesser||g.teammate&&g.stageKey!=='mic'){
    body='<div class="lit-big-emoji">👂</div><h2 class="lit-h">Listen to '+esc(g.decoder.name)+'</h2><p class="lit-copy">Shout out the real phrase as soon as you hear it.</p><div class="lit-hint">Category: <b>'+esc(g.category)+'</b>'+(g.hint?' · '+g.hint.words+' words · starts with <b>“'+esc(g.hint.first)+'”</b>':'')+'</div><span class="lit-status">This turn: '+g.turnCorrect+' decoded · '+money(g.turnBank)+'</span>';
   }else if(g.teammate){
    body='<div class="lit-big-emoji">🤫</div><h2 class="lit-h">Stay quiet</h2><p class="lit-copy">'+esc(g.decoder.name)+' is reading to '+esc(g.guesser?.name)+'. The mic comes round to you soon.</p><span class="lit-status">This turn: '+g.turnCorrect+' decoded · '+money(g.turnBank)+'</span>';
   }else body='<p class="lit-wait">Watch the TV.</p>';
  }else if(m.phase==='turnEnd'){
   const t=g.teams[g.side];
   body='<div class="lit-pcard lit-team-card-'+t.id+'"><small>'+esc(g.stageTitle.toUpperCase())+' · '+esc(t.name.toUpperCase())+'</small><strong>+'+money(g.turnBank)+'</strong><span>'+g.turnCorrect+' decoded · '+g.turnPassed+' passed</span></div><div class="lit-mini">'+g.turnCards.map(c=>'<div><span>'+(c.golden?'★ ':'')+(c.hinted?'💡 ':'')+esc(c.answer)+'</span><b class="lit-rc-'+c.result+'">'+esc(resultMark(c))+'</b></div>').join('')+'</div>'+(g.host?'':'<p class="lit-wait">Waiting for the host</p>');
   if(g.host)actions=btn('lostAdvance',g.exhausted?'Finish':'Next','',!canHost);
  }else if(g.showdown){
   const sd=g.showdown,r=sd.result;
   if(r){body=roleLine('Showdown · clue '+(sd.index+1)+' of '+sd.total)+'<div class="lit-pcard'+(r.winnerId?' lit-gold':'')+'"><small>THE ANSWER</small><strong>'+esc(r.answer)+'</strong><span>'+(r.winnerId?esc(r.winnerName)+' +'+money(r.value):'Nobody got it')+'</span></div>';if(g.host)actions=btn('lostAdvance',sd.index+1>=sd.total?'Finish':'Next clue','',!canHost);}
   else if(sd.isBuzzer){
    const key=m.id+':'+sd.index+':'+sd.wrongs.length;if(draft.key!==key)draft={key,value:''};
    body=roleLine('You buzzed! Type the answer')+'<div class="lit-pcard lit-pcard-sm"><small>'+esc((sd.category||'').toUpperCase())+'</small><strong>'+esc(sd.clue)+'</strong></div><form class="lit-form" data-lit-form><input id="litAnswer" class="field" maxlength="100" autocomplete="off" aria-label="Your answer" placeholder="Type the real phrase" value="'+esc(draft.value)+'"'+(locked?' disabled':'')+'><button type="submit" class="lit-btn lit-gold-btn"'+(locked?' disabled':'')+'>Lock in answer</button></form>';
   }else if(m.phase==='sdBuzz'){
    body=roleLine('Showdown')+'<div class="lit-pcard lit-pcard-sm"><small>'+esc((sd.category||'').toUpperCase())+'</small><strong>'+esc(sd.clue)+'</strong></div><div class="lit-big-emoji">⌨️</div><h2 class="lit-h">'+esc(sd.buzz?.name)+' is answering…</h2>'+phoneWrongs(sd);
   }else{
    const mine=m.playerIndex,lockedOut=sd.locked.includes(mine);
    body=roleLine('Showdown · clue '+(sd.index+1)+' of '+sd.total)+'<div class="lit-pcard lit-pcard-sm"><small>'+esc((sd.category||'').toUpperCase())+'</small><strong>'+esc(sd.clue)+'</strong></div>'+(mine>=0?'<button type="button" class="lit-buzz lit-buzz-'+mine+'" data-lit-action="lostBuzz" data-lit-value=""'+(locked||!sd.canBuzz?' disabled':'')+'>'+(lockedOut?'LOCKED':'BUZZ!')+'</button>':'')+'<p class="lit-copy">'+(lockedOut?'Your team is locked out of this clue.':'Buzz, then type the answer.')+'</p>'+phoneWrongs(sd);
   }
  }else if(m.done){
   const [a,b]=g.teams;body='<h2 class="lit-h">'+esc(a.bank===b.bank?'A dead heat!':(a.bank>b.bank?a.name:b.name)+' wins!')+'</h2><p class="lit-copy">'+esc(a.name)+' '+money(a.bank)+' · '+esc(b.name)+' '+money(b.bank)+'</p>';
  }
  return {body,actions};
 }
 function phoneWrongs(sd){return sd.wrongs.length?'<div class="lit-mini">'+sd.wrongs.map(w=>'<div><span>✗ '+esc(w.name)+'</span><b class="lit-rc-pass">'+(w.text===null?'out of time':'“'+esc(w.text)+'”')+'</b></div>').join('')+'</div>':''}
 function render(el,m,opts={}){
  if(!m?.lost)return;
  const g=m.lost,isTV=m.mainScreen,locked=m.paused||opts.offline,canHost=g.canHostAct&&!locked,art=opts.avatarMarkup||(()=>'');
  const self=g.self?{id:g.self}:null;
  if(isTV)el.innerHTML=renderTV(m,g,art);
  else{
   const {body,actions}=phoneBody(m,g,self,locked,canHost);
   el.innerHTML='<section class="lit-stage lit-phone lit-phase-'+esc(m.phase)+(m.playerIndex>=0?' lit-local-'+m.playerIndex:'')+'">'+strip(m,g)+'<div class="lit-body">'+body+'</div>'+(actions?'<div class="lit-actions">'+actions+'</div>':'')+(m.paused?'<footer class="lit-caption-phone">Game paused</footer>':'')+'</section>';
  }
  el.querySelectorAll('[data-lit-action]').forEach(b=>b.addEventListener('click',()=>{if(b.disabled)return;b.disabled=true;Promise.resolve(opts.command?.(b.dataset.litAction,b.dataset.litValue)).finally(()=>{if(b.isConnected)b.disabled=false;});}));
  const form=el.querySelector?.('[data-lit-form]');
  if(form){const input=form.querySelector('input');input.addEventListener('input',()=>{draft.value=input.value});form.addEventListener('submit',e=>{e.preventDefault();const v=input.value.trim();if(!v)return;const b=form.querySelector('button');b.disabled=true;Promise.resolve(opts.command?.('lostAnswer',v)).finally(()=>{if(b.isConnected)b.disabled=false;});});}
 }
 function refreshClock(el,m,serverNow=Date.now()){el.querySelectorAll('[data-lit-clock]').forEach(c=>{const n=Math.max(0,Math.ceil((m.paused?m.remaining:m.deadline-serverNow)/1000));c.textContent=n+'s';});}
 const api={render,refreshClock,guide};if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBLostUI=api;
})(typeof globalThis==='object'?globalThis:this);
