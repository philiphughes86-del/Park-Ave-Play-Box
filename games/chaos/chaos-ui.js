'use strict';
// CHAOS! screens (mockups approved with Phil, 19 December 2026). Pure markup plus click wiring; the server owns the game.
// TV: fixed 1280×720 canvas in --u units (draw pile, played card, response countdown, player rail with star vaults,
// Chaos Carl caption). It never shows a card from anyone's hand. Phone: the player's own hand inside the shared console.
(function(root){
 const Cards=root.PAPBChaosCards||(typeof require==='function'?require('./chaos-cards'):null);
 const C=Cards.CARDS;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const typeLabel={creature:'Creature',action:'Action',prank:'Prank',defence:'Defence',treasure:'Treasure',treat:'Treat',star:'Star',chaos:'Chaos'};
 const TARGETED=['attack','steal','skip','draw2','swap','peek','king'];
 let sel={key:'',uids:[],target:null,takeTreat:false},pick={key:'',uid:null};
 function art(kind,cls=''){const c=C[kind]||{icon:'?'};return c.art?'<span class="cx-art '+cls+'"><img src="/assets/chaos/'+c.art+'" alt="" draggable="false" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><i hidden>'+c.icon+'</i></span>':'<span class="cx-art '+cls+'"><i>'+c.icon+'</i></span>'}
 function card(kind,opts={}){
  const c=C[kind];if(!c)return '';
  return '<'+(opts.button?'button type="button"':'div')+' class="cx-card cx-t-'+c.type+(opts.cls?' '+opts.cls:'')+'"'+(opts.attrs||'')+'><span class="cx-band">'+esc(opts.band||typeLabel[c.type])+'</span>'+art(kind)+'<b class="cx-name">'+esc(c.name)+'</b>'+(opts.text===false?'':'<small class="cx-text">'+esc(opts.text||c.text)+'</small>')+(opts.foot?'<em class="cx-foot">'+esc(opts.foot)+'</em>':'')+'</'+(opts.button?'button':'div')+'>';
 }
 const back='<div class="cx-back"><span>CHAOS!</span></div>';
 const stars=(n,target)=>'<span class="cx-stars" aria-label="'+n+' of '+target+' stars">'+Array.from({length:target},(_,i)=>'<i class="'+(i<n?'on':'off')+'">★</i>').join('')+'</span>';
 const logo='<div class="cx-brand"><img class="cx-logo-img" src="/assets/chaos/logo.png" alt="CHAOS!" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="cx-wordmark" hidden>CHAOS!</span></div>';
 const carl='<span class="cx-carl"><img src="/assets/chaos/carl.png" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><i hidden>🎙️</i></span>';
 const pname=(g,id)=>g.players.find(p=>p.id===id)?.name||'';
 function pill(m,g){
  if(m.phase==='guide')return 'HOW TO PLAY · '+(g.guidePage+1)+' OF '+g.guide.length;
  if(m.phase==='intro')return 'DEALING 5 CARDS EACH';
  if(m.done)return 'FINAL RESULTS';
  if(m.phase==='event'||m.phase==='show'&&g.event)return 'CHAOS! · '+(C[g.event?.kind]?.name||'').toUpperCase();
  return 'TURN '+g.turnNo+' · '+(g.currentName||'').toUpperCase()+'’S TURN';
 }
 function status(m,g){
  const x=g.pending;
  if(m.phase==='respond'&&x)return x.cancelled?'Noped! Can anyone Nope the Nope?':x.royal?'Royal Roar! Only a Nope can stop it.':'Anyone can Nope'+(x.target&&x.type!=='pair'?' · '+x.targetName+' can use a Trap Door':'');
  if(m.phase==='turn')return g.currentName+': play one card or pair, then draw.';
  if(m.phase==='choose')return g.choose?.byName+' is choosing…';
  return g.log.at(-1)?.text||'';
 }
 // ---------- TV ----------
 function rail(m,g,av){
  const n=g.players.length,cols=n<=6?n:4;
  return '<div class="cx-rail" style="--cols:'+cols+'" data-rows="'+(n>6?2:1)+'">'+g.players.map(p=>{
   const turn=p.id===g.current&&!m.done,target=g.pending?.target===p.id,won=g.winnerId===p.id||g.leaders.includes(p.id);
   const tags=[];if(turn)tags.push('<b class="cx-tag cx-tag-turn">'+(m.phase==='respond'?'PLAYING':'TURN')+'</b>');if(target)tags.push('<b class="cx-tag cx-tag-target">TARGET</b>');if(p.stars===g.target-1&&!m.done)tags.push('<b class="cx-tag cx-tag-away">ONE STAR AWAY!</b>');if(p.shield)tags.push('<b class="cx-tag cx-tag-shield">🛡️ Shield</b>');if(p.charm)tags.push('<b class="cx-tag cx-tag-charm">🦄 Charm</b>');if(p.treat)tags.push('<b class="cx-tag cx-tag-treat">🍬 Treat</b>');if(p.skip)tags.push('<b class="cx-tag">⏭️ Skipped next</b>');
   return '<div class="cx-pl'+(turn?' cx-on':'')+(target?' cx-aimed':'')+(won?' cx-won':'')+'"><div class="cx-pl-top"><span class="cx-av">'+av(p)+'</span><span class="cx-pl-name">'+esc(p.name)+'</span><span class="cx-hand">🂠 '+p.handCount+'</span></div>'+stars(p.stars,g.target)+'<div class="cx-tags">'+tags.slice(0,2).join('')+'</div></div>';
  }).join('')+'</div>';
 }
 function tvCentre(m,g,av){
  const x=g.pending,e=g.event;
  if(m.phase==='guide'){const p=g.guide[g.guidePage]||g.guide[0];return '<div class="cx-wide"><div class="cx-guide"><small>HOW TO PLAY · '+(g.guidePage+1)+' / '+g.guide.length+'</small><h1>'+esc(p.title)+'</h1><p>'+esc(p.body)+'</p></div></div>'}
  if(m.phase==='intro')return '<div class="cx-wide"><div class="cx-hero"><div class="cx-hero-logo">CHAOS!</div><p>First to '+g.target+' stars wins. Five cards each. Watch out for Chaos!</p></div></div>';
  if(m.done){const w=g.players.find(p=>p.id===g.winnerId),t=g.players.find(p=>p.treat);return '<div class="cx-wide"><div class="cx-hero">'+(w?'<span class="cx-av cx-av-big">'+av(w)+'</span><h1>'+esc(w.name)+' wins!</h1><p>'+stars(w.stars,g.target)+'</p>':'<h1>Game over</h1><p>'+(g.leaders.length?esc(g.leaders.map(id=>pname(g,id)).join(' and '))+' finished with the most stars.':'Nobody collected a star.')+'</p>')+(t&&m.settings.treats?'<p class="cx-treat-line">🍬 '+esc(t.name)+' holds the Treat. Real-life treats for '+esc(w&&w.id!==t.id?w.name+' and '+t.name:t.name)+'!</p>':'')+'</div></div>'}
  if(m.phase==='respond'&&x){
   return '<div class="cx-play"><div class="cx-played'+(x.cancelled?' cx-noped':'')+'">'+card(x.kind,{band:x.type==='pair'?'Creature pair':undefined,foot:'PLAYED BY '+x.byName.toUpperCase()})+(x.cancelled?'<span class="cx-stamp">NOPE!</span>':'')+'</div>'+(x.target?'<div class="cx-arrow"><span>'+esc(x.byName)+'</span><b>➜</b><span>'+esc(x.targetName)+'</span>'+(x.takeTreat?'<em>🍬 going for the Treat</em>':'')+'</div>':'')+'</div>';
  }
  if(m.phase==='show'&&g.show)return '<div class="cx-wide"><div class="cx-hero cx-show"><div class="cx-show-icon">'+esc(g.show.icon)+'</div><h1>'+esc(g.show.title)+'</h1><p>'+esc(g.show.text)+'</p></div></div>';
  if(m.phase==='choose'){const ch=g.choose;return '<div class="cx-wide"><div class="cx-hero"><div class="cx-backs">'+back+back+(ch?.kind==='dig'?back:'')+'</div><h1>'+esc(ch?.byName)+(ch?.kind==='peek'?' is peeking…':ch?.kind==='dig'?' is digging through the deck…':' is hopping…')+'</h1></div></div>'}
  if(m.phase==='event'&&e){
   const title=(C[e.kind]?.icon||'')+' '+esc(C[e.kind]?.name||'');
   if(e.kind==='hunt'){
    if(e.step==='result')return '<div class="cx-wide"><h1 class="cx-ev-title">'+title+'</h1><div class="cx-found">'+g.players.map(p=>'<div class="cx-found-row"><span class="cx-av">'+av(p)+'</span><b>'+esc(p.name)+'</b><span>'+(e.results?.[p.id]||[]).map(f=>f==='star'?'⭐ Star!':f==='card'?'🃏 Card':f==='shield'?'🛡️ Shield':'💨 Empty').join(' · ')+'</span></div>').join('')+'</div></div>';
    return '<div class="cx-wide"><h1 class="cx-ev-title">'+title+'</h1><p class="cx-ev-sub">Pick a chest on your phone. One hides a star. Pip holders open two.</p><div class="cx-chests">🧰 🧰 🧰 🧰</div><div class="cx-ticks">'+g.players.map(p=>'<span class="'+(e.picked.includes(p.id)?'on':'')+'">'+(e.picked.includes(p.id)?'✓ ':'… ')+esc(p.name)+'</span>').join('')+'</div></div>';
   }
   if(e.kind==='duel'){
    if(e.step==='target')return '<div class="cx-wide"><h1 class="cx-ev-title">'+title+'</h1><p class="cx-ev-sub">'+esc(e.byName)+' is choosing an opponent…</p></div>';
    if(e.step==='pick')return '<div class="cx-wide"><h1 class="cx-ev-title">'+title+'</h1><div class="cx-duel"><div class="cx-duelist">'+esc(e.byName)+(e.chosen.includes(e.by)?' ✓':'')+'</div><b>VS</b><div class="cx-duelist">'+esc(e.opponentName)+(e.chosen.includes(e.opponent)?' ✓':'')+'</div></div><p class="cx-ev-sub">Both choose a creature in secret. Highest power wins a star.</p></div>';
    const r=e.result,side=s=>'<div class="cx-duel-side'+(r.winner===s.id?' cx-win':'')+'">'+(s.kind?card(s.kind,{text:'Power '+s.power}):'<div class="cx-card cx-empty">No creature<br>Power 0</div>')+'<b>'+esc(s.name)+'</b></div>';
    return '<div class="cx-wide"><h1 class="cx-ev-title">'+title+'</h1><div class="cx-duel">'+side(r.a)+'<b>VS</b>'+side(r.b)+'</div><p class="cx-ev-sub">'+(r.winner?esc(pname(g,r.winner))+' wins a star!':'A draw. Nobody wins.')+'</p></div>';
   }
   if(e.kind==='quick'){
    if(e.step==='result')return '<div class="cx-wide"><h1 class="cx-ev-title">'+title+'</h1><div class="cx-grid">'+e.grid.map((k,i)=>'<span class="'+(i===e.odd?'cx-odd':'')+'">'+C[k].icon+'</span>').join('')+'</div><p class="cx-ev-sub">'+(e.winnerName?esc(e.winnerName)+' found it first!':'Nobody found the odd one out.')+'</p></div>';
    return '<div class="cx-wide"><h1 class="cx-ev-title">'+title+'</h1><p class="cx-ev-sub cx-big-sub">📱 Look at your phone! Find the odd creature out.</p><div class="cx-ticks">'+e.locked.map(id=>'<span class="off">🔒 '+esc(pname(g,id))+'</span>').join('')+'</div></div>';
   }
  }
  // Turn: the current player in the spotlight, with the latest events.
  const c=g.players.find(p=>p.id===g.current);
  return '<div class="cx-turn">'+(c?'<span class="cx-av cx-av-big">'+av(c)+'</span><h1>'+esc(c.name)+'’s turn</h1><p>Play one card or a matching pair, then draw.</p>':'')+'</div>';
 }
 function tvSide(m,g){
  if(m.phase==='respond'&&g.pending){const x=g.pending;return '<div class="cx-resp"><h3>ANY INTERRUPTIONS?</h3><div class="cx-ring"><b data-clock>'+(m.paused?Math.ceil(m.remaining/1000)+'s':'4s')+'</b></div>'+(x.nopes.length?'<div class="cx-nopes">'+x.nopes.map((n,i)=>'<span>'+(n.mossy?'🍄':'✋')+' '+esc(n.name)+(i?' Noped the Nope':' Noped')+'</span>').join('')+'</div>':'<p>Anyone can play <b>Nope</b>'+(x.target&&x.type!=='pair'&&!x.royal?'<br>'+esc(x.targetName)+' can drop through a <b>Trap Door</b>':x.royal?'<br><b>No Trap Door</b> can stop the King':'')+'</p>')+'</div>'}
  return '<div class="cx-log"><h3>LATEST</h3>'+g.log.slice(-4).reverse().map(l=>'<div class="cx-log-row"><span>'+esc(l.icon)+'</span><p>'+esc(l.text)+'</p></div>').join('')+(['turn','event','choose'].includes(m.phase)&&m.deadline?'<div class="cx-turn-clock">⏱ <b data-clock>—</b></div>':'')+'</div>';
 }
 function renderTV(m,g,av){
  const cue=m.cues?.at?.(-1),wide=['guide','intro','show','choose','event','done'].includes(m.phase);
  const caption=m.paused?'<footer class="cx-caption"><span class="cx-carl"><i>❚❚</i></span><div><b>PAUSED</b><span>The host has paused the game.</span></div></footer>':'<footer class="cx-caption">'+carl+'<div><b>CHAOS CARL</b><span>'+esc(cue?.text||status(m,g))+'</span></div></footer>';
  return '<section class="cx-stage cx-tv cx-phase-'+esc(m.phase)+'"><div class="cx-canvas">'+logo+'<div class="cx-pill">'+esc(pill(m,g))+'</div><div class="cx-dir">FIRST TO '+g.target+' ★ · <b>'+(g.dir>0?'↻ CLOCKWISE':'↺ ANTICLOCKWISE')+'</b></div>'+
   '<div class="cx-pile">'+back+'<div class="cx-pile-label"><b>'+g.deckCount+'</b> cards left</div></div>'+
   '<div class="cx-centre'+(wide?' cx-centre-wide':'')+'">'+tvCentre(m,g,av)+'</div>'+(wide?'':'<div class="cx-side">'+tvSide(m,g)+'</div>')+rail(m,g,av)+caption+'</div></section>';
 }
 // ---------- phone ----------
 const btn=(type,label,value,disabled,cls='')=>'<button type="button" class="cx-btn '+cls+'" data-cx-action="'+type+'" data-cx-value="'+esc(value?JSON.stringify(value):'')+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 function handGrid(g,selectable,selected=[]){
  const me=g.me;if(!me.hand.length)return '<p class="cx-empty-hand">No cards in your hand.</p>';
  const counts={};for(const c of me.hand)counts[c.kind]=(counts[c.kind]||0)+1;
  return '<div class="cx-hand-grid">'+me.hand.map(c=>card(c.kind,{button:selectable,text:false,cls:(selected.includes(c.uid)?'cx-sel':'')+(C[c.kind].type==='creature'&&counts[c.kind]>=2?' cx-pair':''),attrs:selectable?' data-cx-card="'+esc(c.uid)+'"':''})).join('')+'</div>';
 }
 function selection(m,g){
  const key=m.id+':'+g.turnNo;if(sel.key!==key)sel={key,uids:[],target:null,takeTreat:false};
  const ok=g.me.playable.find(o=>o.length===sel.uids.length&&o.every(u=>sel.uids.includes(u)));
  const kind=sel.uids.length?g.me.hand.find(c=>c.uid===sel.uids[0])?.kind:null;
  return {ok,kind};
 }
 function phoneTurn(m,g,locked){
  const {ok,kind}=selection(m,g),me=g.me;let detail='',actions='';
  if(kind){
   const c=C[kind],needs=TARGETED.includes(kind),pair=c.type==='creature';
   const why=!ok?(pair&&sel.uids.length<2?'Creatures need a matching pair.':kind==='mossy'?'Save Mossy pairs for an interruption, where they work as a Nope.':kind==='nope'||kind==='trapdoor'?'Save this for an interruption.':'You can’t play this right now.'):'';
   const list=needs?(me.targets[kind]||[]):[];if(needs&&sel.target&&!list.includes(sel.target))sel.target=null;
   detail='<div class="cx-detail"><b>'+esc(pair?c.name+' pair':c.name)+'</b><span>'+esc(c.text)+'</span>'+(why?'<em>'+esc(why)+'</em>':'')+'</div>'+
    (ok&&needs?'<div class="cx-targets"><small>PLAY IT ON</small>'+list.map(id=>{const p=g.players.find(q=>q.id===id);return '<button type="button" class="cx-target'+(sel.target===id?' cx-sel':'')+'" data-cx-target="'+esc(id)+'">'+esc(p.name)+' <span>★'+p.stars+' · 🂠'+p.handCount+(p.treat?' · 🍬':'')+(p.shield?' · 🛡️':'')+'</span></button>'}).join('')+'</div>':'')+
    (ok&&kind==='steal'&&sel.target&&g.players.find(p=>p.id===sel.target)?.treat?'<label class="cx-check"><input type="checkbox" data-cx-treat'+(sel.takeTreat?' checked':'')+'> Take the Treat instead of a random card</label>':'');
  }else detail='<div class="cx-detail cx-hint">Tap a card to see what it does. Tap a creature to select its pair.</div>';
  actions=btn('chaosPlay','Play '+(kind?esc(C[kind].type==='creature'?C[kind].name+' pair':C[kind].name):'a card'),{cards:sel.uids,target:sel.target,takeTreat:sel.takeTreat},locked||!ok||TARGETED.includes(kind)&&!sel.target,'cx-gold')+btn('chaosDraw','Just draw & end turn',{},locked,'cx-ghost');
  return {body:handGrid(g,true,sel.uids)+detail,actions,cls:'cx-myturn'};
 }
 function phoneBody(m,g,locked){
  const me=g.me,x=g.pending,e=g.event;
  if(m.phase==='guide'){const p=g.guide[g.guidePage]||g.guide[0];return {body:'<div class="cx-msg"><small>HOW TO PLAY · '+(g.guidePage+1)+' / '+g.guide.length+'</small><h2>'+esc(p.title)+'</h2><p>'+esc(p.body)+'</p></div>',actions:g.host?btn('chaosGuide','Back','back',locked||g.guidePage===0,'cx-ghost')+btn('chaosGuide','Next','next',locked)+btn('chaosGuide','Skip','skip',locked,'cx-ghost'):''}}
  if(m.phase==='intro')return {body:'<div class="cx-msg"><div class="cx-hero-logo cx-hero-phone">CHAOS!</div><p>First to '+g.target+' stars wins. Here are your five cards.</p></div>'+(me?handGrid(g,false):''),actions:g.host?btn('chaosBegin','Start the first turn','',locked):''};
  if(m.done){const w=g.players.find(p=>p.id===g.winnerId),t=g.players.find(p=>p.treat);return {body:'<div class="cx-msg"><div class="cx-big">🏆</div><h2>'+(w?esc(w.name)+' wins!':'Game over')+'</h2>'+(me?'<p>You finished with '+g.players.find(p=>p.id===me.id).stars+' ★</p>':'')+(t&&m.settings.treats?'<p class="cx-treat-line">🍬 '+esc(t.name)+' holds the Treat!</p>':'')+'</div>'}}
  if(!me)return {body:'<div class="cx-msg"><p>Watch the TV.</p></div>'};
  if(m.phase==='turn'&&me.myTurn)return phoneTurn(m,g,locked);
  if(m.phase==='respond'&&x){
   const r=g.respond||{},mine=x.target===me.id,any=r.nope||r.mossy||r.trapdoor;
   const head=mine?'<h2 class="cx-alarm">'+esc(x.byName)+(x.kind==='attack'||x.kind==='king'?' is coming for a star!':x.kind==='steal'?' is stealing from you!':' is pranking you!')+'</h2>':'<div class="cx-msg"><p><b>'+esc(x.byName)+'</b> played '+esc(x.type==='pair'?C[x.kind].name+' pair':C[x.kind].name)+(x.targetName?' on <b>'+esc(x.targetName)+'</b>':'')+(x.cancelled?' · <b class="cx-red">Noped!</b>':'')+'</p></div>';
   const actions=(r.trapdoor?btn('chaosRespond','🕳️ Drop through the Trap Door',{kind:'trapdoor'},locked,'cx-mint'):'')+(r.nope?btn('chaosRespond','✋ '+(x.cancelled?'Nope the Nope!':'NOPE!'),{kind:'nope'},locked,'cx-blue'):'')+(r.mossy?btn('chaosRespond','🍄 Spore Cloud (Mossy pair Nope)',{kind:'mossy'},locked,'cx-ghost'):'');
   return {body:head+'<div class="cx-mid">'+card(x.kind,{band:x.type==='pair'?'Creature pair':undefined})+'</div><div class="cx-timer"><b data-clock>4s</b> '+(any?'Decide before the clock runs out':'No card you can use right now')+'</div>',actions,cls:mine?'cx-alert':''};
  }
  if(m.phase==='choose'&&g.choose&&g.choose.options){
   const ch=g.choose,key=m.id+':'+m.serial;if(pick.key!==key)pick={key,uid:null};
   if(ch.kind==='peek')return {body:'<div class="cx-msg"><small>PEEK</small><h2>'+esc(ch.targetName)+'’s hand</h2></div><div class="cx-hand-grid">'+ch.options.map(o=>card(o.kind,{text:false})).join('')+'</div>',actions:btn('chaosChoose','Done',{uid:null},locked)};
   return {body:'<div class="cx-msg"><small>'+(ch.kind==='dig'?'DRAGON DIG · KEEP ONE, THE REST GO BACK':'HOP · KEEP ONE, DISCARD THE OTHER')+'</small></div><div class="cx-hand-grid cx-choose">'+ch.options.map(o=>card(o.kind,{button:!o.locked,cls:(o.locked?'cx-locked':'')+(pick.uid===o.uid?' cx-sel':''),attrs:o.locked?'':' data-cx-pick="'+esc(o.uid)+'"',text:o.locked?'Chaos cards can’t be kept':false})).join('')+'</div>',actions:btn('chaosChoose','Keep this card',{uid:pick.uid},locked||!pick.uid,'cx-gold')};
  }
  if(m.phase==='event'&&e){
   const title='<div class="cx-msg cx-chaos-head"><small>CHAOS CARD</small><h2>'+(C[e.kind]?.icon||'')+' '+esc(C[e.kind]?.name||'')+'</h2></div>';
   if(e.kind==='hunt'){
    const h=e.mine;if(!h)return {body:title};
    if(e.step==='result')return {body:title+'<div class="cx-chests-grid">'+h.contents.map((f,i)=>'<div class="cx-chest'+(h.picks.includes(i)?' cx-open':' cx-dim')+'">'+(f==='star'?'⭐':f==='card'?'🃏':f==='shield'?'🛡️':'💨')+'<small>'+(h.picks.includes(i)?'YOURS':'')+'</small></div>').join('')+'</div>',cls:'cx-chaos'};
    const left=h.allowed-h.picks.length;
    return {body:title+(h.allowed>1?'<div class="cx-note">🐉 You hold Pip, so you open two chests.</div>':'')+'<div class="cx-chests-grid">'+[0,1,2,3].map(i=>'<button type="button" class="cx-chest'+(h.picks.includes(i)?' cx-open':'')+'" data-cx-action="chaosChest" data-cx-value="'+esc(JSON.stringify({index:i}))+'"'+(locked||h.picks.includes(i)||!left?' disabled':'')+'>🧰<small>'+(h.picks.includes(i)?'PICKED':'TAP')+'</small></button>').join('')+'</div><div class="cx-timer"><b data-clock>—</b> '+(left?'Pick '+left+' chest'+(left>1?'s':''):'Waiting for everyone else')+'</div>',cls:'cx-chaos'};
   }
   if(e.kind==='duel'){
    if(e.step==='target'&&e.by===me.id)return {body:title+'<div class="cx-msg"><p>Choose your opponent.</p></div><div class="cx-targets">'+g.players.filter(p=>p.id!==me.id).map(p=>btn('chaosDuelTarget',esc(p.name)+' <span>★'+p.stars+' · 🂠'+p.handCount+'</span>',{target:p.id},locked,'cx-target')).join('')+'</div>',cls:'cx-chaos'};
    if(e.step==='pick'&&e.inDuel&&!e.chosen.includes(me.id))return {body:title+'<div class="cx-msg"><p>Choose a creature in secret. Highest power wins a star.</p></div><div class="cx-hand-grid">'+(e.creatures||[]).map(c=>card(c.kind,{button:true,text:'Power '+C[c.kind].power,attrs:' data-cx-action="chaosDuelPick" data-cx-value="'+esc(JSON.stringify({uid:c.uid}))+'"'+(locked?' disabled':'')})).join('')+'</div>',actions:btn('chaosDuelPick','Play no creature',{uid:'none'},locked,'cx-ghost'),cls:'cx-chaos'};
    if(e.step==='result'){const r=e.result;return {body:title+'<div class="cx-msg"><p>'+esc(r.a.name)+' '+(r.a.kind?C[r.a.kind].icon+' '+r.a.power:'0')+' vs '+esc(r.b.name)+' '+(r.b.kind?C[r.b.kind].icon+' '+r.b.power:'0')+'</p><h2>'+(r.winner?esc(pname(g,r.winner))+' wins a star!':'A draw!')+'</h2></div>',cls:'cx-chaos'}}
    return {body:title+'<div class="cx-msg"><p>'+(e.step==='target'?esc(e.byName)+' is choosing an opponent…':esc(e.byName)+' vs '+esc(e.opponentName)+' · choosing creatures…')+'</p></div>',cls:'cx-chaos'};
   }
   if(e.kind==='quick'){
    if(e.step==='result')return {body:title+'<div class="cx-msg"><h2>'+(e.winnerName?esc(e.winnerName)+' found it!':'Nobody found it.')+'</h2></div>',cls:'cx-chaos'};
    const out=e.locked.includes(me.id);
    return {body:title+'<div class="cx-msg"><p>'+(out?'Wrong one! You’re locked out.':'Tap the odd creature out. Fastest finger wins a star!')+'</p></div><div class="cx-quick">'+(e.grid||[]).map((k,i)=>'<button type="button" data-cx-action="chaosQuick" data-cx-value="'+esc(JSON.stringify({index:i}))+'"'+(locked||out?' disabled':'')+'>'+C[k].icon+'</button>').join('')+'</div>',cls:'cx-chaos'};
   }
  }
  if(m.phase==='show'&&g.show)return {body:'<div class="cx-msg"><div class="cx-big">'+esc(g.show.icon)+'</div><h2>'+esc(g.show.title)+'</h2><p>'+esc(g.show.text)+'</p></div>'+handGrid(g,false)};
  // Someone else's turn (or choosing): watch, and plan with your own hand.
  const who=m.phase==='choose'?g.choose?.byName+' is choosing…':esc(g.currentName)+'’s turn';
  return {body:'<div class="cx-watch"><b>'+who+'</b><span>'+esc(g.log.at(-1)?.text||'')+'</span></div>'+handGrid(g,false)};
 }
 function strip(m,g){
  const me=g.me?g.players.find(p=>p.id===g.me.id):null;
  const label=m.done?'FINAL RESULTS':m.phase==='turn'&&g.me?.myTurn?'YOUR TURN · PLAY 1, THEN DRAW':m.phase==='respond'?(g.pending?.target===g.me?.id?'YOU’RE UNDER ATTACK':'INTERRUPTION?'):m.phase==='event'?'CHAOS! EVERYONE PLAYS':m.phase==='turn'?(g.currentName||'').toUpperCase()+'’S TURN':'CHAOS!';
  return '<div class="cx-strip'+(g.me?.myTurn&&m.phase==='turn'?' cx-go':'')+'"><span>'+esc(label)+'</span>'+(m.deadline&&!m.done?'<b data-clock>—</b>':'')+'</div>'+(me?'<div class="cx-vault"><small>MY STAR VAULT</small>'+stars(me.stars,g.target)+(me.shield?'<i title="Star Shield">🛡️</i>':'')+(me.charm?'<i title="Twinkle Charm">🦄</i>':'')+(me.treat?'<i title="The Treat">🍬</i>':'')+'</div>':'');
 }
 function render(el,m,opts={}){
  if(!m?.chaos)return;
  const g=m.chaos,locked=m.paused||!!opts.offline,av=opts.avatarMarkup||(()=>'');
  if(m.mainScreen){el.innerHTML=renderTV(m,g,av);return}
  const {body,actions='',cls=''}=phoneBody(m,g,locked);
  el.innerHTML='<section class="cx-stage cx-phone cx-phase-'+esc(m.phase)+' '+cls+'">'+strip(m,g)+'<div class="cx-body">'+body+'</div>'+(actions?'<div class="cx-actions">'+actions+'</div>':'')+(m.paused?'<footer class="cx-paused">Game paused</footer>':'')+'</section>';
  const rerender=()=>render(el,m,opts);
  el.querySelectorAll('[data-cx-card]').forEach(b=>b.addEventListener('click',()=>{
   const uid=b.dataset.cxCard,c=g.me.hand.find(x=>x.uid===uid);if(!c)return;
   if(sel.uids.includes(uid)){sel.uids=[];sel.target=null}
   else if(C[c.kind].type==='creature'){const mate=g.me.hand.find(x=>x.kind===c.kind&&x.uid!==uid);sel.uids=mate?[uid,mate.uid]:[uid]}
   else sel.uids=[uid];
   sel.takeTreat=false;rerender();
  }));
  el.querySelectorAll('[data-cx-target]').forEach(b=>b.addEventListener('click',()=>{sel.target=b.dataset.cxTarget;sel.takeTreat=false;rerender()}));
  el.querySelectorAll('[data-cx-treat]').forEach(b=>b.addEventListener('change',()=>{sel.takeTreat=b.checked;rerender()}));
  el.querySelectorAll('[data-cx-pick]').forEach(b=>b.addEventListener('click',()=>{pick.uid=b.dataset.cxPick;rerender()}));
  el.querySelectorAll('[data-cx-action]').forEach(b=>b.addEventListener('click',()=>{
   if(b.disabled)return;b.disabled=true;let value;try{value=b.dataset.cxValue?JSON.parse(b.dataset.cxValue):undefined}catch{value=undefined}
   Promise.resolve(opts.command?.(b.dataset.cxAction,value)).finally(()=>{if(b.isConnected)b.disabled=false;});
  }));
 }
 const api={render,card};if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBChaosUI=api;
})(typeof globalThis==='object'?globalThis:this);
