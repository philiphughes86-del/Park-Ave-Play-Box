'use strict';
// Midnight at Park Manor screens. TV: a fixed 1920×1080 canvas in --u units ("12u" in an inline style becomes
// calc(12*var(--u))). Phones: every phone has the same layout, so nobody can spot the thief from across the sofa.
(function(root){
 const S=root.PAPBManorShared||(typeof require==='function'?require('./manor-shared'):null),A=root.PAPBManorHouse||(typeof require==='function'?require('./manor-house'):null);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const U=html=>html.replace(/style="[^"]*"/g,t=>t.replace(/(-?\d+(?:\.\d+)?)u\b/g,'calc($1*var(--u))'));
 const room=id=>S.ROOMS.find(r=>r.id===id),treat=id=>S.TREATS.find(t=>t.id===id),item=i=>S.ITEMS[i];
 const capital=t=>t[0].toUpperCase()+t.slice(1),names=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l.at(-1),either=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' or '+l.at(-1);
 let plan=A.house,asked=false;
 // The family's own floor plan, if this computer has one. Without it, the invented house is used.
 function loadPlan(redraw){if(asked||typeof fetch!=='function')return;asked=true;fetch('/games/manor/house.json').then(r=>r.status===200?r.json():null).then(h=>{if(h&&A.usable(h)){plan=h;redraw()}}).catch(()=>{})}

 // ---------- shared pieces ----------
 const where=g=>g.where.map(id=>room(id).name);
 const line=id=>S.LINES.find(l=>l.id===id),stageOf=(p,id)=>Math.min(3,p.known.asked[id]+1),dots=n=>'<span class="pm-stagedots">'+[1,2,3].map(k=>'<i class="'+(k<=n?'on':'')+'"></i>').join('')+'</span>';
 const floorTag=f=>f?'⬆️ Upstairs':'⬇️ Downstairs';
 const typeName=t=>S.TYPES[t].icon+' '+S.TYPES[t].name;
 // One clue, in words: an icon, a headline and what it means.
 function clue(f,id){
  if(f.kind==='here')return ['🎉','The hiding place!','The treat was hidden here, in '+S.place(id)+'. That settles where.'];
  if(f.kind==='clothes')return [item(f.item).icon,'The thief wore '+item(f.item).one,'Anybody who wasn’t wearing '+item(f.item).one+' is in the clear.'];
  if(f.kind==='treat')return f.type?[S.TYPES[f.type].icon,'It was something '+f.type,'That leaves '+f.treats.map(t=>treat(t).icon).join(' ')+'. Anybody who prefers '+(f.type==='sweet'?'savoury':'sweet')+' is in the clear.']:['🧻',f.treats.length>1?'It was one of these '+f.treats.length:'It was the '+treat(f.treats[0]).name.toLowerCase(),f.treats.map(t=>treat(t).icon+' '+treat(t).name).join(' or ')+'. Every other treat is crossed off.'];
  return f.floor!==undefined?[f.floor?'⬆️':'⬇️','It was hidden '+(f.floor?'upstairs':'downstairs'),'Anybody who was '+(f.floor?'downstairs':'upstairs')+' at the time is in the clear.']:['👣','A trail of crumbs','It was hidden in '+either(f.rooms.map(S.place))+'.']}
 const roomPicture=(id,uid,ratio=1.55)=>{const f=plan.floors.find(f=>f.rooms[id]),r=f.rooms[id],[x,y,w,h]=r.b,vw=Math.min(w,h*ratio),vh=vw/ratio;return '<svg viewBox="'+[x+(w-vw)/2,y+(h-vh)/2,vw,vh].join(' ')+'" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+r.s+'</svg>'};

 // ---------- TV ----------
 const clockFace=(cx,cy,h)=>'<g transform="translate('+cx+' '+cy+')"><circle r="50" fill="#ffcf6b"/><circle r="42" fill="#fff6e0"/>'+Array.from({length:12},(_,i)=>'<circle cx="'+34*Math.sin(i*Math.PI/6)+'" cy="'+-34*Math.cos(i*Math.PI/6)+'" r="3" fill="#3a2016"/>').join('')+'<path d="M0 0L'+21*Math.sin(h*Math.PI/6)+' '+-21*Math.cos(h*Math.PI/6)+'" stroke="#3a2016" stroke-width="7" stroke-linecap="round"/><path d="M0 0V-31" stroke="#a5342c" stroke-width="4" stroke-linecap="round"/></g>';
 const AREA=[[48,170,600,650],[692,170,600,650]];
 function house(m,g,art){
  const votes=m.phase==='room'?g.ballot.open:m.phase==='roomResult'?g.roomVotes:null,opts=m.phase==='room'?g.ballot.cats[0].options:[],showing=votes&&!(g.ballot?.tie&&m.phase==='room'&&!Object.keys(votes).length),tally={};
  if(showing)for(const [pid,v] of Object.entries(votes))if(v.room)(tally[v.room]??=[]).push(pid);
  const top=m.phase==='roomResult'?[g.room]:(()=>{const n=Math.max(0,...Object.values(tally).map(a=>a.length));return n?Object.keys(tally).filter(k=>tally[k].length===n):[]})();
  let svg='<svg class="pm-a" style="left:0;top:0;width:1920u;height:1080u" viewBox="0 0 1920 1080" aria-hidden="true"><defs><radialGradient id="pmGlow"><stop offset="0" stop-color="#ffe6a0" stop-opacity=".3"/><stop offset="1" stop-color="#1a0f33" stop-opacity=".3"/></radialGradient></defs>',html='';
  plan.floors.forEach((f,i)=>{
   const [ax,ay,aw,ah]=AREA[i],[bx,by,bw,bh]=f.box,k=Math.min(aw/bw,ah/bh),ox=ax+(aw-bw*k)/2-bx*k,oy=ay+(ah-bh*k)-by*k;
   svg+='<g transform="translate('+ox+' '+oy+') scale('+k+')">'+f.under;
   for(const [id,r] of Object.entries(f.rooms)){const st=g.rooms[id];if(!st)continue;
    svg+='<clipPath id="pmClip-'+id+'">'+A.roomShape(r,'#000')+'</clipPath><g clip-path="url(#pmClip-'+id+')">'+r.s+A.roomShape(r,'url(#pmGlow)')+(st.status!=='open'||m.phase==='room'&&!opts.includes(id)?A.roomShape(r,'#0d0922','opacity=".7"'):'')+'</g>';}
   svg+=f.over;
   for(const id of top)if(f.rooms[id])svg+=A.roomShape(f.rooms[id],'none','stroke="#ffcf6b" stroke-width="'+8/k+'"');
   svg+='</g>';
   html+='<div class="pm-a pm-f pm-floor" style="left:'+(ax+(i?10:120))+'u;top:128u;width:'+(aw-(i?130:120))+'u">'+(i?'Upstairs':'Downstairs')+'</div>';
   for(const [id,r] of Object.entries(f.rooms)){const st=g.rooms[id];if(!st)continue;const [x,y,w,h]=r.b,L=x*k+ox,T=y*k+oy,w2=w*k,h2=h*k,low=T+30<ay+20&&r.p;
    const fd=st.finding,tag=st.status==='locked'?'🔒 Locked':fd?.kind==='clothes'?item(fd.item).icon+' '+capital(item(fd.item).name):fd?.kind==='treat'?(fd.type?typeName(fd.type):'🧻 Wrappers'):fd?.kind==='room'?(fd.floor!==undefined?floorTag(fd.floor):'👣 Crumbs'):fd?.kind==='here'?'🎉 Hidden here!':'';
    html+='<div class="pm-a pm-room" style="left:'+L+'u;top:'+(low?T+h2-36:T+7)+'u;width:'+w2+'u"><span class="pm-f">'+esc(room(id).name)+'</span></div>';
    if(tag)html+='<div class="pm-a pm-f pm-tag'+(fd?.kind==='here'?' pm-gold':'')+'" style="left:'+L+'u;top:'+(T+h2/2-8)+'u;width:'+w2+'u">'+tag+'</div>';
    else if(!tally[id])html+='<div class="pm-a pm-tag pm-clue'+(m.phase==='room'&&!opts.includes(id)?' pm-off':'')+'" style="left:'+L+'u;top:'+(T+h2/2-6)+'u;width:'+w2+'u"><span>'+line(st.clue).icon+' '+line(st.clue).short+'</span></div>';
    if(tally[id]){const n=tally[id].length,size=Math.min(72,(w2-16)/Math.min(n,4)-4,(h2-44)/(n>4?2:1));html+='<div class="pm-a pm-crowd" style="left:'+L+'u;top:'+(T+38)+'u;width:'+w2+'u;height:'+(h2-42)+'u">'+tally[id].map(pid=>'<span class="pm-av" style="width:'+size+'u;height:'+size+'u">'+art(g.players.find(p=>p.id===pid))+'</span>').join('')+'</div>'}
   }});
  return svg+clockFace(672,120,g.clock)+'</svg>'+html;
 }
 const logo='<div class="pm-a pm-logo pm-f" style="left:44u;top:22u">Midnight <span>at Park Manor</span></div>';
 const TITLES={secrets:['Your secrets','Look at your phones'],clue:['What do we need?',''],room:['Which room?',''],roomResult:['The votes are in',''],puzzle:['Solve the puzzle','Everybody must get it right'],outcome:['The evidence',''],chair:['Who’s in the chair?',''],question:['Ask about what?','Ask again to go further'],target:['Ask about which?','Choose one'],answer:['In the chair','They cannot refuse'],answered:['In the chair','What does it tell you?'],midnight:['Midnight','Time to name the thief'],accuse:['Make your guess',''],verdict:['Your first guess','One more to come'],huntResult:['The picture hunt','What was stolen?']};
 function heading(m,g){let [t,sub]=TITLES[m.phase]||['',''];
  if(m.phase==='room')sub='Clues about '+line(g.clue).name.toLowerCase();
  if(['clue','roomResult','puzzle','outcome','chair','question','answer','answered'].includes(m.phase)&&!sub)sub='Search '+(g.hour+1)+' of '+g.total;
  if(m.phase==='accuse')sub=g.verdicts.length?'Your last guess':'Your first guess';if(g.ballot?.tie){t='It’s a tie!';sub='Vote again, or I choose'}
  const timed=!!(m.deadline||m.remaining)&&['secrets','clue','room','puzzle','accuse'].includes(m.phase);
  return '<div class="pm-a pm-panel pm-head" style="left:1310u;top:30u;width:500u;height:140u"><div><div class="pm-f pm-gold pm-t1">'+t+'</div><div class="pm-sub">'+sub+'</div></div>'+(timed?'<div class="pm-f pm-time" data-pm-clock></div>':'')+'</div>'}
 function board(g,art){
  const compact=g.players.length>6,h=compact?36:42;
  const cell=(t,cls='')=>'<div class="pm-cell '+cls+'" style="height:'+h+'u">'+t+'</div>';
  // Hints from awkward questions colour a cell from red (very recent) to green (not them).
  const heat=(answers,left)=>{const v=Object.entries(answers).filter(([k])=>left.includes(k)).map(([,a])=>a);return v.length?' pm-heat'+Math.min(...v):''};
  const treatCell=p=>{const k=p.known;return cell(k.fav?treat(k.fav).icon:k.type?S.TYPES[k.type].icon:Object.keys(k.ate).length?'•':'',(k.fav?(g.what.includes(k.fav)?'pm-match':''):heat(k.ate,g.what)||(k.type&&k.type===g.treatType?'pm-match':''))+(p.clear?' pm-out':''))};
  const roomCell=p=>{const k=p.known;return cell(k.room?'📍':k.floor!==null?(k.floor?'⬆️':'⬇️'):Object.keys(k.been).length?'•':'',(k.room?(g.where.includes(k.room)?'pm-match':''):heat(k.been,g.where)||(k.floor!==null&&k.floor===g.floor?'pm-match':''))+(p.clear?' pm-out':''))};
  const rows=g.players.map(p=>'<div class="pm-name'+(p.clear?' pm-out':'')+'"><span class="pm-av" style="width:'+(h-4)+'u;height:'+(h-4)+'u">'+art(p)+'</span><b>'+esc(p.name)+'</b></div>'+S.ITEMS.map((_,i)=>{const k=p.known.items[i],hot=g.evidence.includes(i);return cell(k===true?'✓':k===false?'✗':'',(k===true?'pm-yes':k===false?'pm-no':'')+(hot&&k===true?' pm-match':'')+(p.clear?' pm-out':''))}).join('')+treatCell(p)+roomCell(p)).join('');
  const clear=g.players.filter(p=>p.clear).map(p=>p.name),shown=g.where.length<=5?either(where(g)):g.where.length+' rooms left';
  return '<div class="pm-a pm-panel pm-board" style="left:1310u;top:186u;width:566u;height:634u"><div class="pm-grid" style="gap:'+4+'u"><div class="pm-f pm-gold pm-t2">Who?</div>'+S.ITEMS.map(x=>'<div class="pm-ico">'+x.icon+'</div>').join('')+'<div class="pm-ico">🍪</div><div class="pm-ico">🏠</div><div class="pm-f pm-gold" style="font-size:23u">The thief</div>'+S.ITEMS.map((_,i)=>cell(g.evidence.includes(i)?'✓':'?','pm-thief'+(g.evidence.includes(i)?' pm-yes':''))).join('')+cell(g.what.length===1?treat(g.what[0]).icon:g.treatType?S.TYPES[g.treatType].icon:'?','pm-thief'+(g.treatType?' pm-yes':''))+cell(g.where.length===1?'📍':g.floor!==null?(g.floor?'⬆️':'⬇️'):'?','pm-thief'+(g.floor!==null?' pm-yes':''))+rows+'</div>'+
   '<div class="pm-line"><div class="pm-f pm-gold pm-t2">What?</div>'+(g.what.length>4?'<b class="pm-wide">'+g.what.map(t=>treat(t).icon).join(' ')+'</b>':g.what.map(t=>'<span class="pm-pick">'+treat(t).icon+(g.what.length<3?'<b>'+treat(t).name+'</b>':'')+'</span>').join(''))+'</div>'+
   '<div class="pm-line"><div class="pm-f pm-gold pm-t2">Where?</div><b class="pm-wide">'+esc(shown)+'</b></div>'+
   (compact?'':'<div class="pm-note">'+(clear.length?esc(names(clear))+(clear.length>1?' don’t':' doesn’t')+' match the thief, so '+(clear.length>1?'they are':'that’s one')+' in the clear. ':'')+(g.players.some(p=>Object.keys(p.known.ate).length||Object.keys(p.known.been).length)?'Red means very recent. Green means it wasn’t them.':'')+'</div>')+'</div>'}
 // Who passed and who failed, all night long.
 const wrongs=p=>p.tries.filter(t=>t===false).length,took=p=>p.tries.filter(t=>t!==null).length;
 const marks=p=>p.tries.length?'<div class="pm-marks" aria-label="'+wrongs(p)+' of '+took(p)+' puzzles wrong">'+p.tries.map(t=>'<i class="'+(t===false?'pm-x':t===null?'':'pm-v')+'">'+(t===false?'✗':t===null?'–':'✓')+'</i>').join('')+'</div>':'';
 const hintNote=g=>{const who=g.outcome?.hinted||[];return who.length?'<div class="pm-hinted">💡 '+esc(names(who.map(id=>g.players.find(p=>p.id===id).name)))+' used a hint on this one</div>':''};
 const tryList=g=>'<div class="pm-tries">'+g.players.map(p=>{const t=p.tries.at(-1);return '<span class="'+(t===false?'pm-x':t===null?'pm-off':'pm-v')+'"><i>'+(t===false?'✗':t===null?'–':'✓')+'</i> '+esc(p.name)+(t===false?'':t===null?' <small>phone away</small>':' <small>'+Math.max(1,Math.round(t/1000))+'s</small>')+'</span>'}).join('')+'</div>'+hintNote(g);
 function strip(m,g,art,line){return '<div class="pm-a pm-guests" style="top:838u">'+g.players.map(p=>{const [t,cls='']=line(p);return '<div class="pm-g '+cls+'"><span class="pm-av">'+art(p)+'</span><div><b class="pm-f">'+esc(p.name)+'</b><small>'+esc(t)+'</small>'+marks(p)+'</div></div>'}).join('')+'</div>'}
 function caption(m){const cue=m.cues?.at?.(-1);
  return '<div class="pm-a pm-cap" role="status"><div class="pm-face">'+A.inspector(true)+'</div><div><small>'+(m.paused?'PAUSED':'INSPECTOR ÉCLAIR')+'</small><b'+((cue?.text||'').length>150?' class="pm-longcap"':'')+'>'+esc(m.paused?'The host has paused the game.':(cue?.text||'').replace(/\bEclair\b/g,'Éclair'))+'</b></div></div>'}
 const stage=(inner,cls='')=>'<div class="pm-a pm-stage '+cls+'" style="left:48u;top:118u;width:1238u;height:702u">'+inner+'</div>';
 const bar=(n,of)=>'<div class="pm-bar"><i style="width:'+Math.round(100*n/Math.max(1,of))+'%"></i></div>';
 const seatSvg='<svg class="pm-seat" viewBox="0 0 900 670" aria-hidden="true"><path d="M450 -40L130 610H770z" fill="#fff0b8" opacity=".15"/><ellipse cx="450" cy="610" rx="270" ry="34" fill="#0d0922" opacity=".6"/><rect x="290" y="190" width="320" height="330" rx="60" fill="#7a2f3c"/><rect x="318" y="216" width="264" height="250" rx="44" fill="#943c4b"/><rect x="250" y="400" width="70" height="190" rx="26" fill="#6a2633"/><rect x="580" y="400" width="70" height="190" rx="26" fill="#6a2633"/><rect x="300" y="470" width="300" height="110" rx="22" fill="#8a3645"/></svg>';
 const lineRow=(p,id,extra='')=>{const n=stageOf(p,id);return '<span>'+line(id).icon+'</span><b class="pm-f"><small>'+line(id).name+' · '+S.STAGES[n]+' '+dots(n)+'</small>'+S.ask(id,n)+'</b>'+extra};
 const targetText=(q,o)=>q.line==='clothes'?item(o).icon+' '+capital(item(o).name):q.line==='treat'?treat(o).icon+' '+treat(o).name:room(o).name;
 function chairStage(m,g,art){
  const p=g.players.find(x=>x.id===g.chair),face='<span class="pm-av pm-a" style="left:474u;top:180u;width:290u;height:290u">'+art(p)+'</span>',tot=g.ballot?.totals[m.phase]||{};
  if(m.phase==='question')return stage(seatSvg+face+'<div class="pm-asks">'+S.LINES.map(l=>{const n=tot[l.id],off=n===undefined;return '<div class="pm-ask'+(off?' pm-off':'')+'">'+lineRow(p,l.id,off?'':'<em class="pm-f">'+(n||'')+'</em>')+'</div>'}).join('')+'</div>','pm-chair pm-asking');
  const q=g.question,bubble='<div class="pm-bubble pm-q pm-f"><small>'+S.STAGES[q.stage]+' '+dots(q.stage)+'</small>'+S.ask(q.line,q.stage,m.phase==='target'?null:q.target)+'</div>';
  if(m.phase==='target')return stage(seatSvg+face+bubble+'<div class="pm-picks">'+g.ballot.cats[0].options.map(o=>'<div class="pm-f'+(tot[o]?' pm-lead':'')+(q.line==='clothes'&&g.evidence.includes(o)?' pm-hotpick':'')+'">'+targetText(q,o)+(tot[o]?'<em>'+tot[o]+'</em>':'')+'</div>').join('')+'</div>','pm-chair pm-asking');
  const a=g.reply&&S.say(g.reply);
  return stage(seatSvg+face+bubble+(a?'<div class="pm-bubble pm-r pm-f'+(g.reply.clear?' pm-isclear':g.reply.match?' pm-ismatch':'')+'"><div class="pm-sayicon">'+a.icon+'</div>“'+esc(a.text)+'”<small>'+verdictLine(g,p)+'</small></div>':'<div class="pm-bubble pm-r pm-f">…<small>'+esc(p.name)+' has to answer</small></div>'),'pm-chair')}
 // What an answer means, for the TV and the phones.
 const verdictLine=(g,p,you)=>{const n=you?'You':esc(p.name),q=g.reply;return p.clear?n+(you?' are':' is')+' in the clear':q.match?(q.stage===2&&q.line!=='clothes'?'Suspicious, but not proof':'That fits the thief'):q.stage===2&&q.line!=='clothes'?'Not very suspicious':q.stage===3&&q.line!=='clothes'?(q.answer?'That one is still on the board':'Not that one, then'):'We don’t know yet if that fits the thief'};
 function outcomeStage(g,art){
  const out=g.outcome,r=room(out.room),f=out.finding;
  if(!f){const who=out.missed.map(id=>g.players.find(p=>p.id===id));return stage('<div class="pm-card pm-bad"><h1 class="pm-f">🔒 '+capital(S.place(r.id))+' is locked</h1><div class="pm-faces">'+who.map(p=>'<div><span class="pm-av" style="width:'+(who.length>4?110:170)+'u;height:'+(who.length>4?110:170)+'u">'+art(p)+'</span><b class="pm-f">'+esc(p.name)+'</b><small>Wrong '+wrongs(p)+' of '+took(p)+'</small></div>').join('')+'</div><h2 class="pm-f">'+esc(names(who.map(p=>p.name)))+' got it wrong</h2><p>No dusting, and nobody can search here again. The treat might still be in there.</p>'+tryList(g)+'</div>')}
  const view=clue(f,r.id);
  return stage('<div class="pm-card pm-good"><small class="pm-kick">Everyone got it right · '+r.name+'</small><div class="pm-find">'+view[0]+'</div><h1 class="pm-f">'+esc(view[1])+'</h1><p>'+esc(view[2])+'</p>'+tryList(g)+'</div>')}
 // The first vote: what do you want to know about?
 function clueStage(g,art){const b=g.ballot;
  return stage('<div class="pm-cols pm-clues">'+S.LINES.map(l=>{const c=g.clues[l.id],on=b.cats[0].options.includes(l.id),v=Object.entries(b.open).filter(([,x])=>x.clue===l.id).map(([k])=>k);
   return '<div class="pm-panel pm-col'+(on?'':' pm-off')+'"><div class="pm-find">'+l.icon+'</div><h3 class="pm-f pm-gold">'+l.name+'</h3><b>'+l.learn+'</b><p>'+(on||c.rooms.length&&!c.settled?c.rooms.map(r=>room(r).name).join('<br>'):c.settled?'You already know this':'No rooms left')+'</p><div class="pm-votes">'+v.map(k=>'<span class="pm-av">'+art(g.players.find(x=>x.id===k))+'</span>').join('')+'</div></div>'}).join('')+'</div>')}
 // At the last guess, the first one stays on screen with its score.
 const lastGuess=(g,cls)=>{const v=g.verdicts.at(-1);return v?'<div class="'+cls+'"><b>First guess</b><span>'+esc(g.players.find(p=>p.id===v.who).name)+' · '+treat(v.what).icon+' '+treat(v.what).name+' · '+room(v.where).name+'</span><em>'+v.right+' of 3 right</em></div>':''};
 const optionText=(g,key,o,art)=>key==='who'?'<span class="pm-av">'+art(g.players.find(p=>p.id===o))+'</span><b>'+esc(g.players.find(p=>p.id===o).name)+'</b>':key==='what'?'<span class="pm-em">'+treat(o).icon+'</span><b>'+treat(o).name+'</b>':'<span class="pm-em">🏠</span><b>'+room(o).name+'</b>';
 function accuseStage(g,art){const b=g.ballot;
  return stage(lastGuess(g,'pm-last pm-f')+'<div class="pm-cols">'+['who','what','where'].map(key=>{const cat=b.cats.find(c=>c.key===key),sure=b.fixed[key],opts=cat?.options||(sure!==undefined?[sure]:[]),tot=b.totals[key]||{},max=Math.max(1,...Object.values(tot));
   return '<div class="pm-panel pm-col"><h3 class="pm-f pm-gold">'+capital(key)+'?</h3><div class="pm-opts'+(opts.length>8?' pm-tight':'')+'">'+opts.map(o=>'<div class="pm-op'+(!cat?' pm-sure':tot[o]===max&&tot[o]?' pm-lead':'')+'">'+optionText(g,key,o,art)+(cat?'<em class="pm-f">'+(tot[o]||'')+'</em>':'<em class="pm-f">✓</em>')+'</div>').join('')+'</div>'+(cat?'':'<small>'+(b.tie?'Decided':'The evidence settled this')+'</small>')+'</div>'}).join('')+'</div>',g.verdicts.length?'pm-haslast':'')}
 const guess=(g,v,art)=>'<div class="pm-guess">'+['who','what','where'].map(k=>'<div>'+optionText(g,k,v[k],art)+'</div>').join('')+'</div>';
 const rightText=['None of the three are right','One of the three is right','Two of the three are right','All three are right!'];
 function revealStage(m,g,art){
  const s=g.solution,p=g.players.find(x=>x.id===s.who),t=treat(s.what);
  const top='<div class="pm-a pm-f pm-reveal" style="left:60u;right:60u;top:104u"><span class="pm-gold">'+esc(p.name)+'</span> took the <span class="pm-gold">'+t.name.toLowerCase()+'!</span> It was in <span class="pm-gold">'+S.place(s.where)+'.</span></div>';
  const spot='<svg class="pm-a" style="left:560u;top:190u;width:800u;height:600u" viewBox="0 0 800 600" aria-hidden="true"><path d="M400 -60L110 540H690z" fill="#fff0b8" opacity=".16"/><ellipse cx="400" cy="532" rx="250" ry="34" fill="#0d0922" opacity=".6"/></svg><span class="pm-av pm-a" style="left:790u;top:350u;width:340u;height:340u">'+art(p)+'</span><div class="pm-a" style="left:1090u;top:540u;font-size:120u;line-height:1">'+t.icon+'</div>';
  const verdict='<div class="pm-a pm-f pm-verdict '+(s.caught?'pm-won':'pm-lost')+'" style="left:600u;width:720u;top:752u">'+(s.caught?'The thief is caught!':'The thief gets away!')+'</div>';
  const guesses='<div class="pm-a pm-panel pm-side" style="left:60u;top:220u;width:540u;height:580u"><h3 class="pm-f pm-gold">Your guesses</h3>'+(g.verdicts.length?g.verdicts.map((v,i)=>'<small>'+(i?'Last guess':'First guess')+'</small>'+guess(g,v,art)+'<b class="pm-f '+(v.right===3?'pm-won':'pm-gold')+'">'+rightText[v.right]+'</b>').join(''):'<p>The game ended before midnight.</p>')+'</div>';
  const right='<div class="pm-a pm-panel pm-side" style="right:60u;top:220u;width:540u;height:580u">'+(m.phase==='reveal'?'<h3 class="pm-f pm-gold">What '+esc(p.name)+' wore</h3>'+p.outfit.map(i=>'<div class="pm-wore"><span>'+item(i).icon+'</span><b>'+capital(item(i).name)+'</b><em>'+(g.evidence.includes(i)?'You found this':'You missed this')+'</em></div>').join(''):'<h3 class="pm-f pm-gold">What '+esc(p.name)+' got up to</h3>'+s.log.map(e=>'<div class="pm-log"><span>'+e.icon+'</span><div><small>'+(e.hour>=12?'Midnight':e.hour+' o’clock')+'</small><b>'+esc(e.text)+'</b></div></div>').join(''))+'</div>';
  return top+spot+guesses+right+verdict}
 const votedLine=g=>p=>[p.voted===null?'In the chair':p.away?'Phone away':p.voted?'Voted':'Thinking…',p.voted?'pm-done':p.clear?'pm-dim':''];
 function tv(m,g,art){
  const cap=caption(m),front=cls=>'<div class="pm-a pm-frontwrap '+(cls||'')+'">'+A.front(plan?.front)+'</div>';
  if(m.phase==='intro')return front()+'<div class="pm-a pm-f pm-big" style="left:0;right:0;top:84u">Midnight<span>at Park Manor</span></div><div class="pm-a pm-lineup" style="left:160u;right:160u;top:770u">'+g.players.map(p=>'<div><span class="pm-av">'+art(p)+'</span><b class="pm-f">'+esc(p.name)+'</b></div>').join('')+'</div>'+cap;
  if(m.phase==='howto')return front('pm-soft')+'<div class="pm-a pm-panel pm-centre"><h1 class="pm-f">Quick How to Play?</h1><p>Host, choose Yes or No on your phone.</p><div class="pm-f pm-time" data-pm-clock></div></div>'+cap;
  if(m.phase==='guide'){const p=S.guide[g.guidePage];return front('pm-soft')+logo+'<div class="pm-a pm-panel pm-centre pm-guide"><small class="pm-kick">How to play · '+(g.guidePage+1)+' of '+S.guide.length+'</small><h1 class="pm-f">'+p.title+'</h1><div class="pm-visual pm-f">'+p.visual+'</div><p>'+p.body+'</p></div>'+cap}
  if(m.phase==='hunt')return huntTV(m,g)+cap;
  if(['reveal','replay','done'].includes(m.phase))return logo+(g.solution?revealStage(m,g,art):'')+strip(m,g,art,p=>g.verdicts.length?[p.thief?(g.solution.caught?'Caught!':'The thief'):g.verdicts.some(v=>v.who===p.id)?'Wrongly accused':'Innocent',p.thief?'pm-hot':'']:[p.thief?'The thief':'Innocent',p.thief?'pm-hot':''])+cap;
  const right=heading(m,g)+board(g,art);
  let left,note;
  if(m.phase==='puzzle'){const r=S.dress(g.room,g.puzzle.type);left=stage('<div class="pm-card pm-solve"><div class="pm-pic">'+roomPicture(g.room,'tv',2.4)+'</div><h1 class="pm-f">'+r.title+'</h1><p>'+S.HOWTO[g.puzzle.type].replace('KEY',r.key||'')+' Try as often as you like.</p>'+bar(g.puzzle.solved,g.puzzle.of)+'<h2 class="pm-f">'+(g.trick?'<span class="pm-lost">'+S.TRICKS[g.trick.kind].icon+' The thief is playing tricks!</span>':g.puzzle.solved+' of '+g.puzzle.of+' solved')+'</h2></div>');note=p=>[p.away?'Phone away':p.solved?'Solved it ✓':'Working…',p.solved?'pm-done':'']}
  else if(m.phase==='clue'){left=clueStage(g,art);const open=g.ballot.open;note=p=>[open[p.id]?.clue?S.LINES.find(l=>l.id===open[p.id].clue).name:p.away?'Phone away':'Thinking…',open[p.id]?.clue?'pm-done':'']}
  else if(m.phase==='outcome'){left=outcomeStage(g,art);note=p=>g.outcome.missed.includes(p.id)?['Got it wrong','pm-hot']:p.tries.at(-1)===null?['Phone away','pm-dim']:['Got it right','pm-done']}
  else if(m.phase==='chair'){const open=g.ballot.open,tally=id=>Object.entries(open).filter(([,v])=>v.chair===id).map(([k])=>k),opts=g.ballot.cats[0].options;
   left=stage('<div class="pm-seats pm-n'+opts.length+'">'+opts.map(id=>{const p=g.players.find(x=>x.id===id),v=tally(id);return '<div class="pm-panel"><span class="pm-av pm-lg">'+art(p)+'</span><b class="pm-f">'+esc(p.name)+'</b><div class="pm-votes">'+v.map(k=>'<span class="pm-av">'+art(g.players.find(x=>x.id===k))+'</span>').join('')+'</div></div>'}).join('')+'</div>');note=p=>{const v=open[p.id]?.chair,t=v&&g.players.find(x=>x.id===v);return [t?'Wants '+t.name:p.away?'Phone away':'Thinking…',v?'pm-done':'']}}
  else if(['question','target','answer','answered'].includes(m.phase)){left=chairStage(m,g,art);note=['question','target'].includes(m.phase)?votedLine(g):p=>[p.id===g.chair?'In the chair':p.clear?'In the clear':'Listening',p.id===g.chair?'pm-hot':p.clear?'pm-dim':'']}
  else if(m.phase==='huntResult'){left=stage('<div class="pm-card pm-good"><small class="pm-kick">The picture hunt</small><div class="pm-find">'+g.what.map(t=>treat(t).icon).slice(0,5).join(' ')+'</div><h1 class="pm-f">'+(g.what.length===1?'The thief stole the '+treat(g.what[0]).name.toLowerCase():'It was one of these '+g.what.length)+'</h1><p>'+(g.what.length===1?'Every other treat was in the picture.':either(g.what.map(t=>treat(t).name))+'. You found the rest, so they were never stolen.')+'</p></div>');note=p=>['',''];}
  else if(m.phase==='midnight'){left=stage('<div class="pm-card"><div class="pm-find">🕛</div><h1 class="pm-f">It’s midnight</h1><p>Two guesses. Get who, what and where all right, or the thief walks free.</p></div>');note=p=>[p.clear?'In the clear':'A suspect',p.clear?'pm-dim':'']}
  else if(m.phase==='accuse'){left=accuseStage(g,art);note=votedLine(g)}
  else if(m.phase==='verdict'){const v=g.verdicts.at(-1);left=stage('<div class="pm-card"><small class="pm-kick">Your first guess</small>'+guess(g,v,art)+'<h1 class="pm-f pm-count">'+v.right+' out of 3</h1><p>'+rightText[v.right]+'. The Inspector won’t say which. Talk it over, then make your last guess.</p></div>');note=p=>[p.id===v.who?'Accused':p.clear?'In the clear':'A suspect',p.id===v.who?'pm-hot':'']}
  else{left=house(m,g,art);const votes=m.phase==='room'?g.ballot.open:m.phase==='roomResult'?g.roomVotes:{};note=p=>m.phase==='secrets'?[p.away?'Phone away':p.ready?'Ready ✓':'Peeking…',p.ready?'pm-done':'']:[votes[p.id]?.room?room(votes[p.id].room).name:p.away?'Phone away':m.phase==='roomResult'?'No vote':'Thinking…',votes[p.id]?.room?'pm-done':'']}
  if(m.phase==='huntResult')note=p=>[p.clear?'In the clear':'',p.clear?'pm-dim':''];
  return logo+left+right+strip(m,g,art,note)+cap}

 // ---------- the picture ----------
 const K=2,FONT='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif',COLS=['#6199e5','#f18cbd','#e86a71','#73c99a','#e9cf57','#a78aef','#eea45c','#42b9b1'];
 function paint(canvas,objects){
  const {w,h}=S.SCENE;canvas.width=w*K;canvas.height=h*K;const x=canvas.getContext('2d');if(!x)return;x.scale(K,K);
  const R=(a,b,c,d,f)=>{x.fillStyle=f;x.fillRect(a,b,c,d)},rnd=S.mulberry(7);
  R(0,0,w,h,'#5f9a52');for(let i=0;i<320;i++){const a=rnd()*w,b=170+rnd()*630;x.strokeStyle='#4c8443';x.lineWidth=2;x.beginPath();x.moveTo(a,b);x.lineTo(a+3,b-9);x.lineTo(a+6,b);x.stroke()}
  R(0,0,w,122,'#8d4a3a');for(let i=0;i<15;i++)R(0,i*8.4,w,1.4,'#743a33');
  for(const a of [90,290,900,1120]){R(a,20,130,76,'#2a2036');R(a+6,26,118,64,'#ffd97a');R(a+62,26,5,64,'#2a2036')}R(560,4,150,118,'#2a2036');R(570,14,130,108,'#a5342c');R(600,28,70,40,'#ffd97a');
  R(0,122,w,40,'#b58a62');for(let i=0;i<28;i++)R(i*50,122,2,40,'#94704e');
  x.fillStyle='#2f6b3f';x.fillRect(0,162,120,640);x.fillRect(1330,162,70,640);for(let i=0;i<170;i++){const left=i%2;x.fillStyle=i%3?'#3a7d4b':'#28603a';x.beginPath();x.arc(left?rnd()*120:1330+rnd()*70,168+rnd()*630,9+rnd()*10,0,7);x.fill()}
  x.textAlign='center';x.textBaseline='middle';
  const emoji=(e,a,b,z)=>{x.font=z*.86+'px '+FONT;x.fillStyle='#222';x.fillText(e,a,b)};
  for(const o of objects){
   if(o.kind==='table'){x.fillStyle='rgba(0,0,0,.22)';x.beginPath();x.ellipse(o.x,o.y+12,76,42,0,0,7);x.fill();x.fillStyle='#d3cbbd';x.beginPath();x.ellipse(o.x,o.y+7,75,42,0,0,7);x.fill();x.save();x.beginPath();x.ellipse(o.x,o.y,75,42,0,0,7);x.fillStyle='#fff';x.fill();x.clip();for(let i=-80;i<80;i+=28)R(o.x+i,o.y-44,14,88,['rgba(220,70,70,.35)','rgba(80,120,220,.3)','rgba(80,170,110,.32)'][o.v]);x.restore()}
   else if(o.kind==='guest')guest(x,o,emoji);
   else emoji(o.e,o.x,o.y,o.z);
  }}
 function guest(x,o,emoji){
  const {x:a,y:b}=o;x.fillStyle='rgba(0,0,0,.2)';x.beginPath();x.ellipse(a,b+27,29,7,0,0,7);x.fill();
  x.beginPath();x.moveTo(a-29,b+26);x.quadraticCurveTo(a-20,b+4,a-17,b-10);x.quadraticCurveTo(a-14,b-29,a,b-29);x.quadraticCurveTo(a+14,b-29,a+17,b-10);x.quadraticCurveTo(a+20,b+4,a+29,b+26);x.quadraticCurveTo(a+15,b+33,a,b+27);x.quadraticCurveTo(a-15,b+33,a-29,b+26);x.closePath();x.fillStyle=COLS[o.c];x.fill();x.strokeStyle='rgba(20,10,40,.55)';x.lineWidth=2;x.stroke();
  x.fillStyle='#1d1830';for(const d of [-6,6]){x.beginPath();x.arc(a+d,b-10,2.6,0,7);x.fill()}x.strokeStyle='#1d1830';x.lineWidth=2;x.beginPath();if(o.f===0)x.arc(a,b-5,5,.3,2.8);else if(o.f===1)x.arc(a,b-1,3,0,7);else if(o.f===2){x.moveTo(a-4,b-1);x.lineTo(a+4,b-1)}else x.arc(a,b-6,7,.2,2.9);x.stroke();
  if(o.h===1){x.fillStyle='#ffcf6b';x.beginPath();x.moveTo(a-9,b-26);x.lineTo(a,b-46);x.lineTo(a+9,b-26);x.fill()}else if(o.h===2){x.fillStyle='#1d1830';x.fillRect(a-10,b-44,20,18);x.fillRect(a-16,b-28,32,4)}else if(o.h===3){x.fillStyle='#a5342c';x.beginPath();x.arc(a,b-27,11,3.14,0);x.fill();x.fillRect(a-14,b-29,28,4)}else if(o.h===4)emoji('🎀',a+8,b-26,17);else if(o.h===5)emoji('🌼',a-8,b-25,16);
 }
 const ring=(g,t)=>{const o=g.hunt.picture.find(o=>o.id===t);return o?'<i class="pm-ring" style="left:'+(o.x/S.SCENE.w*100)+'%;top:'+(o.y/S.SCENE.h*100)+'%"></i>':''};
 const huntList=(g,big)=>S.TREATS.map(t=>{const f=g.hunt.found.find(f=>f.treat===t.id);return '<div class="pm-treat'+(f?' pm-got':'')+'"><span>'+t.icon+'</span>'+(big?'<b>'+t.name+'</b><em>'+(f?esc(g.players.find(p=>p.id===f.by)?.name||'✓'):'?')+'</em>':'')+'</div>'}).join('');
 const huntTV=(m,g)=>logo+'<div class="pm-a pm-f pm-hunthead" style="left:560u;top:24u;width:900u">Find every treat. The one that isn’t there was stolen.</div><div class="pm-a pm-f pm-time" style="right:150u;top:12u" data-pm-clock></div><div class="pm-a pm-picture" style="left:44u;top:104u;width:1470u;height:840u"><canvas data-pm-canvas></canvas><div data-pm-rings></div></div><div class="pm-a pm-panel pm-treats" style="left:1540u;top:104u;width:336u;height:840u"><h3 class="pm-f pm-gold">Treats</h3><div data-pm-list></div></div>';

 // ---------- phone ----------
 const local={key:'',peeking:false,peeked:'',puzzle:null,hunt:null,tab:'who'};
 const act=(type,label,value,cls='',off=false)=>'<button type="button" class="pm-btn '+cls+'" data-pm-act="'+type+'"'+(value===undefined?'':' data-pm-value="'+esc(JSON.stringify(value))+'"')+(off?' disabled':'')+'>'+label+'</button>';
 function peekBar(g,first){const s=g.secret;if(!s)return '';const t=s.thief;
  return '<div class="pm-secret'+(t?' pm-bad-secret':'')+'">'+(first?'<div class="pm-role"><span class="pm-emoji">'+(t?'🤫':'🕵️')+'</span><small>You are</small><h1 class="pm-f">'+(t?'The thief':'An investigator')+'</h1></div>':'<b class="pm-f">'+(t?'You are the thief 🤫':'You are an investigator')+'</b>')+'<p>'+(t?'You took the '+treat(s.fav).name.toLowerCase()+' '+treat(s.fav).icon+' and hid it in '+S.place(s.room)+(first?'. Don’t let them work it out.':'. Keep them away from there.'):(first?'One of the others stole a treat. This is what they can ask you about.':'Watch who steers you away from a room.'))+'</p><span class="pm-worn">'+s.outfit.map(i=>'<i>'+item(i).icon+'<small>'+capital(item(i).name)+'</small></i>').join('')+'</span><span class="pm-worn pm-facts"><i>'+treat(s.fav).icon+'<small>Favourite: '+treat(s.fav).name.toLowerCase()+'</small></i><i>'+(room(s.room).floor?'⬆️':'⬇️')+'<small>You were in '+S.place(s.room)+'</small></i>'+'</span></div><button type="button" class="pm-peek" data-pm-peek aria-label="Hold to peek at your secret">'+(first?'👁 Hold to reveal who you are':'👁 Hold to peek · your secret')+'</button>'}
 function map(m,g){
  const b=g.ballot,opts=b?.cats.find(c=>c.key==='room')?.options||[],mine=b?.mine.room;
  return [1,0].map(f=>'<small class="pm-k">'+(f?'UPSTAIRS':'DOWNSTAIRS')+'</small><div class="pm-map">'+S.ROOMS.filter(r=>r.floor===f).map(r=>{const st=g.rooms[r.id],on=opts.includes(r.id);return '<button type="button" class="pm-tile'+(mine===r.id?' pm-on':'')+'" data-pm-act="manorVote" data-pm-value="'+esc(JSON.stringify({key:'room',option:r.id}))+'"'+(on&&!m.paused?'':' disabled')+' aria-pressed="'+(mine===r.id)+'">'+roomPicture(r.id,'t'+r.id,1.9)+'<b>'+r.name+'</b>'+(st.status==='locked'?'<i>🔒</i>':st.finding?'<i>'+clue(st.finding,r.id)[0]+'</i>':'<em class="pm-know">'+line(st.clue).icon+'</em>')+'</button>'}).join('')+'</div>').join('')}
 const pickRow=(m,g,key,o,inner,on,cls='')=>'<button type="button" class="pm-opt '+cls+(on?' pm-on':'')+'" data-pm-act="manorVote" data-pm-value="'+esc(JSON.stringify({key,option:o}))+'" aria-pressed="'+!!on+'"'+(m.paused?' disabled':'')+'>'+inner+'</button>';
 const wait=(icon,title,text)=>'<div class="pm-wait"><div class="pm-emoji">'+icon+'</div><h2 class="pm-f">'+title+'</h2><p>'+text+'</p></div>';
 function accusePhone(m,g,art){
  const b=g.ballot,cats=b.cats;if(!cats.some(c=>c.key===local.tab))local.tab=(cats.find(c=>b.mine[c.key]===undefined)||cats[0]).key;
  const cat=cats.find(c=>c.key===local.tab),label=k=>{const v=b.mine[k]??b.fixed[k];return v===undefined?'?':k==='who'?esc(g.players.find(p=>p.id===v).name):k==='what'?treat(v).name:room(v).name};
  return '<div class="pm-tabs" role="tablist">'+['who','what','where'].map(k=>{const on=cats.some(c=>c.key===k);return '<button type="button" role="tab" data-pm-tab="'+k+'" aria-selected="'+(k===local.tab)+'"'+(on?'':' disabled')+'><small>'+capital(k)+(on?'':' ✓')+'</small><b>'+label(k)+'</b></button>'}).join('')+'</div><div class="pm-choices pm-c'+Math.min(3,cat.options.length>4?3:2)+(cat.options.length>9?' pm-many':'')+'">'+cat.options.filter(o=>o!==g.self||local.tab!=='who').map(o=>pickRow(m,g,local.tab,o,optionText(g,local.tab,o,art),b.mine[local.tab]===o)).join('')+'</div>'+lastGuess(g,'pm-lastphone')}
 // A clue on your own phone also says what it means for you.
 function outcomeWords(g,o,f,me){const [icon,title,text]=clue(f,o.room),s=g.secret;if(!me)return [icon,title,text];
  const fits=f.kind==='clothes'?s.outfit.includes(f.item):f.type?treat(s.fav).type===f.type:f.floor!==undefined?room(s.room).floor===f.floor:null;
  return [icon,title,fits===null?text:fits?'That fits you too. Expect questions.':'That doesn’t fit you, so you know it wasn’t you. Now make them believe it.']}
 function phoneBody(m,g,art){
  const me=g.players.find(p=>p.id===g.self),b=g.ballot,mineDone=b&&b.cats.every(c=>b.mine[c.key]!==undefined);
  const next=(t,quiet)=>g.host&&g.canNext?act('manorNext',t,undefined,quiet?'pm-ghost':''):'';
  let body='',foot='',title='';
  switch(m.phase){
   case 'intro':body='<div class="pm-wait"><div class="pm-titleart">'+A.logo()+'</div><p>Watch the TV. Your secret arrives in a moment.</p></div>';foot=next('Start');break;
   case 'howto':title='How to Play?';body=g.host?wait('🕵️','Explain the game first?','Inspector Éclair explains the rules on the TV. It takes about a minute.'):wait('🕵️','How to Play?','The host is choosing. Watch the TV.');if(g.host)foot=act('manorHowTo','No, start',false,'pm-ghost',m.paused)+act('manorHowTo','Yes, explain',true,'',m.paused);break;
   case 'guide':{const p=S.guide[g.guidePage];title='How to play '+(g.guidePage+1)+' of '+S.guide.length;body='<div class="pm-wait"><div class="pm-visual pm-f">'+p.visual+'</div><h2 class="pm-f">'+p.title+'</h2><p>'+p.body+'</p></div>';if(g.host)foot=act('manorGuide','Back','back','pm-ghost',m.paused||!g.guidePage)+act('manorGuide','Skip','skip','pm-ghost',m.paused)+act('manorGuide','Next','next','',m.paused);break}
   case 'secrets':title='Who are you tonight?';body=me?wait('🤫','Keep your screen to yourself','Thief or investigator? Hold the button below to find out, and to see what you wore. You can peek again at any time.'):wait('🏠','Watch the TV','Everyone is reading their secret.');if(me)foot=act('manorReady',me.ready?'Ready ✓':'I’ve seen it',undefined,'',m.paused||me.ready||local.peeked!==m.id);break;
   case 'clue':title=b.tie?'A tie! Vote again':'What do you want to know about?';body='<div class="pm-choices pm-c1">'+S.LINES.map(l=>{const c=g.clues[l.id],on=b.cats[0].options.includes(l.id);return on?pickRow(m,g,'clue',l.id,'<span class="pm-em">'+l.icon+'</span><b>'+l.name+'</b><small>'+c.rooms.map(r=>room(r).name).join(', ')+'</small>',b.mine.clue===l.id,'pm-long'):'<div class="pm-opt pm-long pm-closed"><span class="pm-em">'+l.icon+'</span><b>'+l.name+'</b><small>'+(c.settled?'You already know this':c.rooms.length?'Not in this vote':'No rooms left')+'</small></div>'}).join('')+'</div>';foot=next('Close the vote',true);break;
   case 'room':title=b.tie?'A tie! Vote again':b.mine.room?'You chose '+S.place(b.mine.room):'Find '+line(g.clue).icon+' '+line(g.clue).short.toLowerCase()+' clues in…';body=map(m,g);foot=next('Close the vote',true);break;
   case 'roomResult':body=wait('🚪','To '+S.place(g.room)+'!','Get ready. Everybody solves the same puzzle.');foot=next('Go');break;
   case 'outcome':{const o=g.outcome,f=o.finding;body=!f?wait('🔒',capital(S.place(o.room))+' is locked',o.missed.includes(g.self)?'You got it wrong, and everybody knows.':esc(names(o.missed.map(id=>g.players.find(p=>p.id===id).name)))+' got it wrong. Was it on purpose?'):wait(...outcomeWords(g,o,f,me));body+=tryList(g);foot=next('Next');break}
   case 'chair':title=b.tie?'A tie! Vote again':'Who sits in the chair?';body='<div class="pm-choices pm-c2">'+b.cats[0].options.filter(id=>id!==g.self).map(id=>{const p=g.players.find(x=>x.id===id);return pickRow(m,g,'chair',id,'<span class="pm-av">'+art(p)+'</span><b>'+esc(p.name)+'</b><small>'+(p.clear?'In the clear':took(p)?(wrongs(p)?'<span class="pm-wrong">'+wrongs(p)+' of '+took(p)+' wrong</span>':(took(p)>1?'All '+took(p)+' right':'Got it right'))+(p.sat?' · sat':''):p.sat?'Sat before':'')+'</small>',b.mine.chair===id)}).join('')+'</div>';foot=next('Close the vote',true);break;
   case 'question':case 'target':{const p=g.players.find(x=>x.id===g.chair),q=g.question;
    if(b.except===g.self)body=wait('🪑','You’re in the chair',m.phase==='question'?'They’re choosing what to ask. Look innocent.':'“'+S.ask(q.line,q.stage)+'” They’re choosing which.');
    else if(m.phase==='question'){title=b.tie?'A tie! Vote again':'Ask '+esc(p.name)+' about…';body='<div class="pm-choices pm-c1">'+b.cats[0].options.map(id=>pickRow(m,g,'question',id,'<span class="pm-em">'+line(id).icon+'</span><b>'+S.ask(id,stageOf(p,id))+'</b><small>'+S.STAGES[stageOf(p,id)]+' '+dots(stageOf(p,id))+'</small>',b.mine.question===id,'pm-long')).join('')+'</div>'}
    else{const o=b.cats[0].options,n=o.length;title=b.tie?'A tie! Vote again':S.ask(q.line,q.stage);body='<div class="pm-choices pm-c'+(n>4?3:2)+(n>9?' pm-many':'')+'">'+o.map(x=>pickRow(m,g,'target',x,(q.line==='room'?'':'<span class="pm-em">'+(q.line==='treat'?treat(x):item(x)).icon+'</span>')+'<b>'+(q.line==='room'?room(x).name:capital((q.line==='treat'?treat(x):item(x)).name))+'</b>'+(q.line==='clothes'&&g.evidence.includes(x)?'<small class="pm-gold">Thief wore this</small>':''),b.mine.target===x)).join('')+'</div>'+(q.line==='clothes'&&q.stage>1?'<p class="pm-tip">Inspector Éclair adds '+(q.stage>2?'two more':'a second one')+'.</p>':'')}
    foot=next('Close the vote',true);break}
   case 'answer':{const p=g.players.find(x=>x.id===g.chair),q=S.ask(g.question.line,g.question.stage,g.question.target);body=p.id===g.self?wait('😅',q,'You have to answer. It goes on the TV in a moment.'):wait('👀','Watch '+esc(p.name),'“'+q+'”');break}
   case 'answered':{const p=g.players.find(x=>x.id===g.chair),a=S.say(g.reply);body=wait(a.icon,'“'+esc(a.text)+'”',verdictLine(g,p,p.id===g.self)+'. Talk about it!');foot=next('Next');break}
   case 'huntResult':body=wait(g.what.slice(0,3).map(t=>treat(t).icon).join(' '),g.what.length===1?'It was the '+treat(g.what[0]).name.toLowerCase():'It’s one of '+g.what.length,g.what.length===1?'Every other treat was in the picture.':'The treats you didn’t find are still suspects.');foot=next('Next');break;
   case 'midnight':body=wait('🕛','It’s midnight','Two guesses at who, what and where.');foot=next('Next');break;
   case 'accuse':title=b.tie?'A tie! Vote again':g.verdicts.length?'Your last guess':'Your first guess';body=accusePhone(m,g,art);foot='<span class="pm-state">'+(mineDone?'All in. You can still change your mind.':'Choose one in each tab.')+'</span>'+next('Close the vote',true);break;
   case 'verdict':{const v=g.verdicts.at(-1);body=wait('⚖️',v.right+' out of 3',rightText[v.right]+'. Talk it over, then make your last guess.');foot=next('Last guess');break}
   case 'reveal':case 'replay':case 'done':{const s=g.solution,p=s&&g.players.find(x=>x.id===s.who),won=s&&me&&(s.caught===(me.id!==s.who));body=s?wait(treat(s.what).icon,me?(won?'You win!':me.id===s.who?'You were caught!':'The thief got away!'):s.caught?'The thief is caught!':'The thief got away!',esc(p.name)+' took the '+treat(s.what).name.toLowerCase()+' and hid it in '+S.place(s.where)+'.'):wait('🌙','Good night','');if(!m.done)foot=next('Next');break}
  }
  return {title,body,foot,peek:me&&!['intro','howto','guide','reveal','replay','done','puzzle','hunt'].includes(m.phase)}}
 const time='<span class="pm-ptime pm-f" data-pm-clock></span>',timed=p=>['secrets','clue','room','puzzle','hunt','accuse','howto'].includes(p);
 const phoneTop=(m,g,title)=>'<div class="pm-ptop"><small>'+(['intro','howto','guide','secrets'].includes(m.phase)?'Park Manor':g.clock>=12?'Midnight':g.hourName+' · search '+Math.min(g.total,g.hour+1)+' of '+g.total)+'</small>'+(timed(m.phase)&&(m.deadline||m.remaining)?time:'')+'</div>'+(title?'<h2 class="pm-f pm-ptitle">'+title+'</h2>':'');

 // ----- puzzles: answers are checked on the phone for speed and again on the server -----
 const fresh=p=>p.type==='mix'?{pours:[],said:null,know:[]}:p.type==='arrows'?{out:[],crash:0,lit:[],note:'',hold:false}:p.type==='words'?{found:p.words.map(()=>null),drag:null,lit:[]}:p.type==='shelf'?{shelves:p.shelves,moves:[],pick:null,tip:null}:p.type==='order'?{taps:[],lit:-1}:p.type==='slide'?{pos:S.slideStart(p),moves:[],tip:null}:p.type==='dot'?{at:[p.dot,p.gap],taps:[],tip:-1,moved:null}:p.type==='join'?{lines:p.ends.map(()=>[]),on:-1,hints:0}:p.type==='pour'?{bottles:p.bottles,moves:[],pick:-1,tip:null}:p.type==='cut'?{turn:0,x:500,cuts:[],said:null,guide:false}:p.type==='clock'?{got:[],from:0,miss:'',bar:false}:p.type==='pairs'?{set:0,done:[],pick:[],wrong:false}:{digits:[]};
 function sock(v){const c=['#e86a71','#6199e5','#73c99a','#e9cf57'][v[0]],t=['#fff6e0',['#ffd92e','#ff9a2e','#5b1fa0','#d3208f'][v[0]],'#2a2036'][v[2]],id='s'+v.join('');
  const mark=[Array.from({length:6},(_,i)=>'<rect x="0" y="'+(4+i*13)+'" width="80" height="6" fill="'+t+'"/>').join(''),Array.from({length:18},(_,i)=>'<circle cx="'+(14+(i%4)*13+(i%8>3?6:0))+'" cy="'+(12+Math.floor(i/4)*14)+'" r="3.6" fill="'+t+'"/>').join(''),Array.from({length:5},(_,i)=>'<path d="M10 '+(12+i*14)+'l10 8 10-8 10 8 10-8 10 8 10-8" stroke="'+t+'" stroke-width="5" fill="none"/>').join(''),'<path d="M22 0V80M36 0V80M50 0V80M0 60H80" stroke="'+t+'" stroke-width="5"/>'][v[1]];
  const shape='M22 6H48V44L70 58Q76 72 62 76H44Q22 74 22 54z';return '<svg viewBox="14 0 62 79" aria-hidden="true"><clipPath id="'+id+'"><path d="'+shape+'"/></clipPath><path d="'+shape+'" fill="'+c+'"/><g clip-path="url(#'+id+')">'+mark+'</g><path d="'+shape+'" fill="none" stroke="#1c1033" stroke-width="3"/><rect x="19" y="3" width="32" height="10" rx="4" fill="'+t+'" stroke="#1c1033" stroke-width="2.5"/></svg>'}
 // What slides, drawn in cells of 100: the thing to free, and what is in its way.
 const FREE={
  boxes:'<path d="M8 66V46q0-8 9-9l28-4 24-19q5-4 12-4h52q8 0 14 5l24 20 14 4q9 2 9 11v16q0 6-7 6H15q-7 0-7-6z" fill="#e8564f" stroke="#1c1033" stroke-width="5"/><path d="M58 34l18-14q3-2 7-2h18v16zM110 18h22q5 0 9 3l16 13h-47z" fill="#cfeaff" stroke="#1c1033" stroke-width="4"/><path d="M180 46h12v9h-12z" fill="#ffe28a"/><path d="M8 48h9v9H8z" fill="#ffb3a0"/><g fill="#2a2036" stroke="#1c1033" stroke-width="4"><circle cx="52" cy="72" r="17"/><circle cx="150" cy="72" r="17"/></g><g fill="#d9d9e6"><circle cx="52" cy="72" r="7"/><circle cx="150" cy="72" r="7"/></g>',
  pots:'<path d="M52 34q-34 0-34 24t34 24" fill="none" stroke="#2f8f6b" stroke-width="11"/><path d="M112 62l52-34 10 12-58 44z" fill="#49b98b" stroke="#1c1033" stroke-width="5" stroke-linejoin="round"/><path d="M158 18l28 26-8 9-29-25z" fill="#7ad9b0" stroke="#1c1033" stroke-width="5" stroke-linejoin="round"/><path d="M50 24h66l6 62q0 5-6 5H50q-6 0-6-5z" fill="#49b98b" stroke="#1c1033" stroke-width="5" stroke-linejoin="round"/><path d="M48 44h70" stroke="#2f8f6b" stroke-width="7"/><path d="M58 24q25-24 50 0" fill="none" stroke="#1c1033" stroke-width="7"/>',
  towels:'<path d="M22 46q-6-20 8-24 10 16 34 18 40 4 52-4 8 12 34 12 20 0 26 2-2 38-46 40H72q-44 0-50-44z" fill="#ffd34d" stroke="#1c1033" stroke-width="5" stroke-linejoin="round"/><circle cx="140" cy="32" r="25" fill="#ffd34d" stroke="#1c1033" stroke-width="5"/><path d="M120 50q18 10 40 2l-4 14h-40z" fill="#ffd34d"/><path d="M160 26q22-2 28 7-8 11-29 9z" fill="#ff8a3d" stroke="#1c1033" stroke-width="4" stroke-linejoin="round"/><circle cx="146" cy="26" r="5" fill="#1c1033"/><path d="M62 58q18 22 46 4" fill="none" stroke="#e0a82a" stroke-width="7" stroke-linecap="round"/>'};
 function blocker(look,len,v,i){
  const L=len*100-12,W=88,shade=i%3;let art='';
  if(look==='boxes'){const c=['#c58d55','#b27a45','#d3a06b'][shade];art='<rect x="2" y="2" width="'+L+'" height="'+W+'" rx="8" fill="'+c+'" stroke="#1c1033" stroke-width="5"/><rect x="5" y="37" width="'+(L-6)+'" height="16" fill="#ecd2a4"/><path d="M'+(L-34)+' 14v14M'+(L-22)+' 14v14M'+(L-40)+' 30h24" stroke="#7a4d25" stroke-width="4" stroke-linecap="round"/>'}
  else if(look==='pots'){const c=['#c96f4a','#b75f3d','#d9825d'][shade];art='<rect x="2" y="2" width="'+L+'" height="'+W+'" rx="16" fill="'+c+'" stroke="#1c1033" stroke-width="5"/><rect x="13" y="14" width="'+(L-22)+'" height="'+(W-24)+'" rx="10" fill="#5a3a2c"/>'+Array.from({length:len*2},(_,k)=>{const x=38+k*((L-72)/(len*2-1));return '<circle cx="'+x+'" cy="'+(k%2?54:38)+'" r="19" fill="'+['#58b368','#3f9a58'][k%2]+'"/><circle cx="'+x+'" cy="'+(k%2?52:36)+'" r="7" fill="'+['#ffd0dd','#fff0a8','#ff9db5'][(k+i)%3]+'"/>'}).join('')}
  else{const c=['#7ec4e8','#f2a3b8','#a6d9b0'][shade];art='<rect x="2" y="2" width="'+L+'" height="'+W+'" rx="20" fill="'+c+'" stroke="#1c1033" stroke-width="5"/>'+[26,42].map(x=>'<path d="M'+x+' 5V'+(W-1)+'M'+(L+4-x)+' 5V'+(W-1)+'" stroke="#fff" stroke-width="7" opacity=".75"/>').join('')}
  return '<svg viewBox="0 0 '+(v?W+4:L+4)+' '+(v?L+4:W+4)+'" preserveAspectRatio="none" aria-hidden="true">'+(v?'<g transform="translate(92 0) rotate(90)">'+art+'</g>':art)+'</svg>'}
 const secs=t=>(t/1000).toFixed(2);
 // A lumpy shape seen from above, with the knife across it. After a cut the left piece moves away and the scales give their answer.
 function cutBoard(p,st,r){
  const t=p.turns[st.turn%p.turns.length],[fill,edge,speck]=S.CUTS[r.thing],n=t.half.length-1,pt=(i,side)=>(40+i/n*1000)+' '+(330+side*t.half[i]*270),all=[...t.half.keys()];
  const shape='M'+all.map(i=>pt(i,-1)).join('L')+'L'+all.reverse().map(i=>pt(i,1)).join('L')+'z',rnd=S.mulberry(st.turn*97+t.whole),said=st.said,at=40+(said?said.x:st.x);
  const body='<path d="'+shape+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="16" stroke-linejoin="round"/>'+Array.from({length:26},()=>{const i=2+Math.floor(rnd()*(n-3)),y=330+(rnd()*2-1)*t.half[i]*190;return '<circle cx="'+(40+i/n*1000)+'" cy="'+y+'" r="'+(9+rnd()*13)+'" fill="'+speck+'" opacity=".8"/>'}).join('');
  const part=(id,x,w,cls)=>'<clipPath id="'+id+'"><rect x="'+x+'" y="0" width="'+w+'" height="660"/></clipPath><g class="'+cls+'"><g clip-path="url(#'+id+')">'+body+'</g></g>';
  return '<div class="pm-cut"><div class="pm-cuthead pm-f"><span>Get <b>'+t.want+'g</b> on the bright side</span><small>The whole thing weighs '+t.whole+'g. Within '+t.near+'g is fine.</small></div><div class="pm-cutboard" data-pm-cutboard><svg viewBox="0 0 1080 660" aria-hidden="true">'+(said?part('pmCutA',0,at,'pm-pieceA')+part('pmCutB',at,1080-at,'pm-pieceB'):body)+(st.guide&&!said?'<rect x="'+(40+S.cutSpot(p,st.turn)-95+rnd()*60)+'" y="20" width="130" height="620" fill="#6fe0a8" opacity=".4"/>':'')+'</svg>'+(said?'':'<i class="pm-side pm-in" style="width:'+(at/10.8)+'%" data-pm-in><span class="pm-f">⚖️ Weighed</span></i><i class="pm-side pm-out" style="left:'+(at/10.8)+'%" data-pm-out><span>Not weighed</span></i>')+(said?'':'<i class="pm-knife" data-pm-knife style="left:'+(at/10.8)+'%"><b>🔪</b></i>')+'</div></div><div class="pm-cutside"><div class="pm-scales'+(said?said.ok?' pm-hit':' pm-off2':'')+'"><b class="pm-f">'+(said?said.grams+'g':'0g')+'</b><small>'+(said?said.ok?'Lovely cut!':Math.abs(said.grams-t.want)+'g too '+(said.grams>t.want?'heavy':'light'):'Scales')+'</small></div><button type="button" class="pm-btn" data-pm-chop'+(said?' disabled':'')+'>Cut</button></div>'}
 // Eight colours, each with its own shape for anybody who finds colours hard to tell apart.
 const HUES=[['#e5484d','●'],['#3d8bfd','▲'],['#ffd23f','■'],['#2fae66','◆'],['#ff8a2b','★'],['#a45ee5','✚'],['#ff9ecb','♥'],['#35d0c8','✖']];
 const shape=(i,x,y,z)=>'<text class="pm-shape" x="'+x+'" y="'+y+'" font-size="'+z+'" text-anchor="middle" dominant-baseline="central" fill="#1c1033" opacity=".6">'+HUES[i][1]+'\uFE0E</text>';
 function joinArt(p,st){const n=p.n,at=c=>[(c%n)*100+50,Math.floor(c/n)*100+50],box=n*100;
  return '<svg viewBox="-6 -6 '+(box+12)+' '+(box+12)+'" aria-hidden="true">'+st.lines.map((l,i)=>l.map(c=>'<rect x="'+(c%n)*100+'" y="'+Math.floor(c/n)*100+'" width="100" height="100" fill="'+HUES[i][0]+'" opacity=".22"/>').join('')).join('')+
   Array.from({length:n+1},(_,i)=>'<path d="M'+i*100+' 0V'+box+'M0 '+i*100+'H'+box+'" stroke="#8d78c9" stroke-width="4"/>').join('')+
   st.lines.map((l,i)=>l.length>1?'<path d="M'+l.map(c=>at(c).join(' ')).join('L')+'" fill="none" stroke="'+HUES[i][0]+'" stroke-width="36" stroke-linecap="round" stroke-linejoin="round"/>':'').join('')+
   p.ends.map((e,i)=>e.map(c=>{const [x,y]=at(c);return '<circle cx="'+x+'" cy="'+y+'" r="36" fill="'+HUES[i][0]+'" stroke="'+(st.on===i?'#fff':'#1c1033')+'" stroke-width="5"/>'+shape(i,x,y,40)}).join('')).join('')+'</svg>'}
 const joined=(p,st)=>st.lines.filter((l,i)=>l.length>1&&p.ends[i].includes(l.at(-1))&&p.ends[i].includes(l[0])).length;
 const joinNote=(p,st)=>{const used=st.lines.reduce((t,l)=>t+l.length,0),all=p.n*p.n;return joined(p,st)===p.ends.length&&used<all?'All joined, but '+(all-used)+' '+(all-used===1?'square is':'squares are')+' still empty':'Filled '+used+' of '+all};
 // A bottle fills from the bottom. A finished one gets its top on, to suit the room.
 const TOPS={sauce:'<path d="M50 34L57 6h6l7 28z" fill="#e5484d" stroke="#1c1033" stroke-width="4" stroke-linejoin="round"/>',spray:'<path d="M50 36V22H34V8h44l8 12H72v16z" fill="#eceaf6" stroke="#1c1033" stroke-width="4" stroke-linejoin="round"/>',pump:'<path d="M44 36V26h12V14H34V6h36v20h6v10z" fill="#eceaf6" stroke="#1c1033" stroke-width="4" stroke-linejoin="round"/>'};
 const BOTTLE='M42 36H78V54C98 60 106 70 106 88V262Q106 280 88 280H32Q14 280 14 262V88C14 70 22 60 42 54z';
 function bottle(b,cap,look,id){const h=212/cap;return '<svg viewBox="0 0 120 286" aria-hidden="true"><clipPath id="'+id+'"><path d="'+BOTTLE+'"/></clipPath><path d="'+BOTTLE+'" fill="#fff" fill-opacity=".1"/><g clip-path="url(#'+id+')">'+b.map((c,i)=>'<rect x="10" y="'+(280-(i+1)*h)+'" width="100" height="'+(h+1)+'" fill="'+HUES[c][0]+'"/>'+shape(c,60,280-(i+.5)*h,34)).join('')+'</g><path d="'+BOTTLE+'" fill="none" stroke="#f0e9ff" stroke-width="6"/>'+(S.pourFull(b,cap)?TOPS[look]:'')+'</svg>'}
 // ----- mixing colours, clearing arrows, finding words and sorting shelves -----
 const css=c=>c?'rgb('+c.join()+')':'';
 const mixCounts=(p,st)=>p.paints.map((_,i)=>st.pours.filter(x=>x===i).length);
 // What the colour is mixed in. It fills up with every scoop.
 function vessel(look,c,k,max){const top=108-k/max*62,fill=(l,r,b)=>k?'<path d="M'+l+' '+top+'H'+r+'V'+b+'H'+l+'z" fill="'+c+'"/><path d="M'+l+' '+top+'H'+r+'" stroke="#fff" stroke-width="5" opacity=".45"/>':'';
  const [shape,extra]=look==='bath'?['M16 36H184V78Q184 118 144 118H56Q16 118 16 78z','<path d="M50 118l-8 14M150 118l8 14" stroke="#d9d2ee" stroke-width="9" stroke-linecap="round"/><path d="M160 36V16q0-8-9-8t-9 8v6" fill="none" stroke="#d9d2ee" stroke-width="7" stroke-linecap="round"/>']:look==='soup'?['M36 36H164V100Q164 122 142 122H58Q36 122 36 100z','<path d="M36 56H18V74H36M164 56H182V74H164" fill="none" stroke="#9aa5b8" stroke-width="9" stroke-linejoin="round"/>']:['M44 36H156V122H44z','<path d="M46 40Q100-22 154 40" fill="none" stroke="#9aa5b8" stroke-width="5"/>'];
  return '<svg viewBox="0 0 200 138" aria-hidden="true">'+extra+'<clipPath id="pmV"><path d="'+shape+'"/></clipPath><path d="'+shape+'" fill="#f4f0ff" fill-opacity=".14"/><g clip-path="url(#pmV)">'+fill(10,190,124)+'</g><path d="'+shape+'" fill="none" stroke="#f0e9ff" stroke-width="6" stroke-linejoin="round"/></svg>'}
 function mixBoard(p,st,r){const counts=mixCounts(p,st),all=st.pours.length,full=all>=p.max;
  return '<div class="pm-mix"><div class="pm-mixtop"><div><i style="background:'+css(S.mixColour(p.paints,p.target))+'"></i><small>Match this</small></div><div>'+vessel(r.look,css(S.mixColour(p.paints,counts)),all,p.max)+'<small>Your mix</small></div></div><p aria-live="polite" class="'+(st.said===null?'':'pm-lost')+'">'+(st.said!==null?st.said+'% match. You need '+p.near+'%.':all?'Yours has '+all+(all===1?' scoop.':' scoops.')+(p.scoops?' It takes '+p.scoops+'.':''):p.scoops?'It takes '+p.scoops+' scoops.':'Add some scoops.')+'</p>'+
   '<div class="pm-jars" style="--k:'+p.paints.length+'">'+p.paints.map((k,i)=>'<button type="button" data-pm-scoop="'+i+'"'+(full?' disabled':'')+' aria-label="Add '+S.PAINTS[k][0].toLowerCase()+'"><i style="background:'+css(S.PAINTS[k][1])+'">'+(counts[i]?'<b class="pm-f">'+counts[i]+'</b>':'')+'</i><small>'+(st.know.includes(i)?'Use '+p.target[i]:S.PAINTS[k][0])+'</small></button>').join('')+'</div><div class="pm-mixfoot"><button type="button" class="pm-btn pm-ghost pm-small" data-pm-undo'+(all?'':' disabled')+'>Undo</button><button type="button" class="pm-btn pm-ghost pm-small" data-pm-again'+(all?'':' disabled')+'>Empty it</button><button type="button" class="pm-btn pm-small" data-pm-check'+(all?'':' disabled')+'>Check</button></div></div>'}
 const hearts=st=>'❤️'.repeat(3-st.crash)+'🖤'.repeat(st.crash),arrowNote=(p,st)=>st.note||(p.arrows.length-st.out.length)+' left';
 function arrowBoard(p,st){const n=p.n,at=c=>[(c%n)*100+50,Math.floor(c/n)*100+50];
  return '<div class="pm-square pm-arrows" data-pm-arrows><svg viewBox="0 0 '+n*100+' '+n*100+'" role="img" aria-label="A picture made of arrows">'+p.arrows.map((a,i)=>{if(st.out.includes(i))return '';const d='M'+a.cells.map(c=>at(c).join(' ')).join('L'),[x,y]=at(a.cells.at(-1));
   return '<g data-pm-arrow="'+i+'" class="'+(st.lit.includes(i)?'pm-lit':'')+'"><path d="'+d+'" class="pm-hitline"/><path d="'+d+'" class="pm-shaft" stroke="'+a.c+'"/><path d="M-34 14L0-44L34 14z" transform="translate('+x+' '+y+') rotate('+a.dir*90+')" fill="'+a.c+'" stroke="'+a.c+'" stroke-width="10" stroke-linejoin="round"/></g>'}).join('')+'</svg></div><div class="pm-joinside"><span data-pm-hearts>'+hearts(st)+'</span><p data-pm-left aria-live="polite">'+arrowNote(p,st)+'</p></div>'}
 function wordArt(p,st){const n=p.n,at=c=>[(c%n)*100+50,Math.floor(c/n)*100+50],line=([a,b],c)=>'<path d="M'+at(a).join(' ')+'L'+at(b).map((v,i)=>i?v:v+.1).join(' ')+'" stroke="'+c+'" stroke-width="78" stroke-linecap="round" opacity=".75"/>';
  return '<svg viewBox="0 0 '+n*100+' '+n*100+'" aria-hidden="true">'+st.lit.map(c=>'<circle cx="'+at(c)[0]+'" cy="'+at(c)[1]+'" r="44" fill="none" stroke="#6fe0a8" stroke-width="9"/>').join('')+st.found.map((f,i)=>f?line(f,HUES[i%8][0]):'').join('')+(st.drag?line(st.drag,'#cbbcf0'):'')+[...p.letters].map((l,c)=>'<text x="'+at(c)[0]+'" y="'+(at(c)[1]+3)+'" font-size="66" text-anchor="middle" dominant-baseline="central" fill="#fff6e0">'+l+'</text>').join('')+'</svg>'}
 const wordList=(p,st)=>p.words.map((w,i)=>'<span class="'+(st.found[i]?'pm-gone':'')+'">'+w+'</span>').join('');
 const wordBoard=(p,st)=>'<div class="pm-square pm-words" data-pm-words role="img" aria-label="Grid of letters">'+wordArt(p,st)+'</div><div class="pm-wordlist" data-pm-wordlist>'+wordList(p,st)+'</div>';
 function shelfBoard(p,st,r){const tip=Array.isArray(st.tip)?st.tip:null;
  return '<div class="pm-shelves" style="--r:'+Math.ceil(p.shelves.length/2)+';--l:'+Math.ceil(p.shelves.length/4)+'" data-pm-shelves>'+st.shelves.map((s,i)=>{const shut=S.shelfSame(s);return '<div data-pm-shelf="'+i+'" class="'+(tip?.[2]===i?'pm-lit':'')+(shut?' pm-shut':'')+'">'+s.map((v,k)=>v<0?'<i></i>':shut?'<i>'+r.goods[v]+'</i>':'<button type="button" data-pm-good="'+k+'" class="'+(st.pick?.[0]===i&&st.pick[1]===k?'pm-up':'')+(tip?.[0]===i&&tip[1]===k?' pm-lit':'')+'" aria-label="Shelf '+(i+1)+', thing '+(k+1)+'">'+r.goods[v]+'</button>').join('')+(shut?'<em>✓</em>':'')+'</div>'}).join('')+'</div><div class="pm-pourside">'+(st.tip==='stuck'?'<p>That’s a tricky spot. Go back a step or two.</p>':'')+'<button type="button" class="pm-btn pm-ghost pm-small" data-pm-undo'+(st.moves.length?'':' disabled')+'>Undo</button><button type="button" class="pm-btn pm-ghost pm-small" data-pm-again'+(st.moves.length?'':' disabled')+'>Start again</button></div>'}
 function bindArrows(sec,p,L,submit){const st=L.st,box=sec.querySelector('[data-pm-arrows]');if(!box)return;const say=()=>{sec.querySelector('[data-pm-hearts]').textContent=hearts(st);sec.querySelector('[data-pm-left]').textContent=arrowNote(p,st)};
  box.addEventListener('pointerdown',e=>{const g=e.target.closest('[data-pm-arrow]');if(!g||e.button||st.hold)return;e.preventDefault();const i=Number(g.dataset.pmArrow),[dx,dy]=S.AWAY[p.arrows[i].dir];if(st.out.includes(i))return;
   if(S.arrowFree(p,st.out,i)){st.note='';st.out.push(i);g.style.pointerEvents='none';g.style.transform='translate('+dx*p.n*105+'px,'+dy*p.n*105+'px)';g.classList.add('pm-away');say();if(st.out.length===p.arrows.length){st.hold=true;setTimeout(()=>{if(local.puzzle===L&&!L.sent)submit(st.out.slice())},300)}return}
   st.crash++;g.classList.remove('pm-crash');void g.getBoundingClientRect();g.style.setProperty('--dx',dx*28+'px');g.style.setProperty('--dy',dy*28+'px');g.classList.add('pm-crash');say();
   if(st.crash>=3){st.hold=true;setTimeout(()=>{if(local.puzzle!==L||L.sent)return;Object.assign(st,fresh(p),{note:'Three crashes. All back!'});L.draw()},650)}})}
 // The line snaps to the nearest straight or diagonal direction, so a wobbly finger still works.
 function bindWords(sec,p,L,flipped,submit){const st=L.st,box=sec.querySelector('[data-pm-words]'),n=p.n;if(!box)return;let held=false;
  const cell=e=>{const b=box.getBoundingClientRect(),f=(v,from,size)=>{const k=(v-from)/size;return Math.max(0,Math.min(n-1,Math.floor((flipped()?1-k:k)*n)))};return [f(e.clientX,b.left,b.width),f(e.clientY,b.top,b.height)]},paint=()=>{box.innerHTML=wordArt(p,st)};
  const snap=(from,[x,y])=>{const x0=from%n,y0=Math.floor(from/n),dx=x-x0,dy=y-y0;if(!dx&&!dy)return from;const a=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*Math.PI/4,sx=Math.round(Math.cos(a)),sy=Math.round(Math.sin(a));let k=Math.max(Math.abs(dx),Math.abs(dy));while(k&&(x0+sx*k<0||x0+sx*k>=n||y0+sy*k<0||y0+sy*k>=n))k--;return (y0+sy*k)*n+x0+sx*k};
  box.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();const [x,y]=cell(e);held=true;box.setPointerCapture?.(e.pointerId);st.drag=[y*n+x,y*n+x];paint()});
  box.addEventListener('pointermove',e=>{if(!held)return;const to=snap(st.drag[0],cell(e));if(to!==st.drag[1]){st.drag[1]=to;paint()}});
  box.addEventListener('pointerup',()=>{if(!held)return;held=false;const line=st.drag,i=S.wordAt(p,...line);st.drag=null;
   if(i>=0&&!st.found[i]){st.found[i]=S.wordLine(n,...line).map(c=>p.letters[c]).join('')===p.words[i]?line:line.reverse();st.lit=[];if(st.found.every(Boolean)){submit(st.found.map(x=>x.slice()));return}sec.querySelector('[data-pm-wordlist]').innerHTML=wordList(p,st)}
   if(box.isConnected)paint()});
  box.addEventListener('pointercancel',()=>{held=false;st.drag=null;if(box.isConnected)paint()})}
 // A thing follows the finger to another shelf. Tapping it and then a shelf works too.
 function bindShelf(sec,p,L,flipped,submit){const st=L.st,box=sec.querySelector('[data-pm-shelves]');if(!box)return;
  const go=to=>{const next=S.shelfMove(st.shelves,...st.pick,to);if(!next)return false;st.moves.push([...st.pick,to]);st.shelves=next;st.pick=null;st.tip=null;if(S.solved(p,st.moves))submit(st.moves.map(x=>x.slice()));else L.draw();return true};
  const press=(i,k)=>{if(st.pick&&st.pick[0]!==i&&go(i))return;st.pick=k<0||st.pick?.[0]===i&&st.pick[1]===k?null:[i,k];L.draw()};
  box.addEventListener('pointerdown',e=>{const shelf=e.target.closest('[data-pm-shelf]'),good=e.target.closest('[data-pm-good]');if(!shelf||e.button)return;e.preventDefault();const i=Number(shelf.dataset.pmShelf);if(!good){press(i,-1);return}
   const k=Number(good.dataset.pmGood),x=e.clientX,y=e.clientY;let far=false,over=null;good.setPointerCapture?.(e.pointerId);
   const under=u=>{const el=document.elementFromPoint(u.clientX,u.clientY)?.closest('[data-pm-shelf]');return el&&el!==shelf&&box.contains(el)?el:null};
   good.addEventListener('pointermove',u=>{const dx=u.clientX-x,dy=u.clientY-y;if(!far&&Math.hypot(dx,dy)<8)return;far=true;good.classList.add('pm-carry');const way=flipped()?-1:1;good.style.transform='translate('+way*dx+'px,'+way*dy+'px) scale(1.2)';const now=under(u);if(now!==over){over?.classList.remove('pm-over');over=now;over?.classList.add('pm-over')}});
   good.addEventListener('pointerup',u=>{if(L.sent||!good.isConnected)return;if(!far){press(i,k);return}const to=under(u);st.pick=[i,k];if(to&&go(Number(to.dataset.pmShelf)))return;st.pick=null;L.draw()});
   good.addEventListener('pointercancel',()=>{if(good.isConnected)L.draw()})});
  box.addEventListener('click',e=>{const good=e.target.closest('[data-pm-good]');if(!e.detail&&good)press(Number(good.closest('[data-pm-shelf]').dataset.pmShelf),Number(good.dataset.pmGood))})}
 // What to do next, for the puzzles whose hint walks you through a few moves.
 const nextTip=(p,st)=>p.type==='pour'?S.pourWay(p.cap,st.bottles)?.[0]||'stuck':p.type==='dot'?S.dotWay(p,st.at)[0]??-1:p.type==='slide'?S.slideWay(p,st.pos)?.[0]||null:S.shelfWay(st.shelves)?.[0]||'stuck';
 function puzzleBoard(p,st,r,trick){
  if(p.type==='mix')return mixBoard(p,st,r);if(p.type==='arrows')return arrowBoard(p,st);if(p.type==='words')return wordBoard(p,st);if(p.type==='shelf')return shelfBoard(p,st,r);
  if(p.type==='join')return '<div class="pm-join" data-pm-join role="img" aria-label="Grid of coloured dots">'+joinArt(p,st)+'</div><div class="pm-joinside"><p data-pm-filled aria-live="polite">'+joinNote(p,st)+'</p><button type="button" class="pm-btn pm-ghost pm-small" data-pm-wipe>Clear it all</button></div>';
  if(p.type==='pour'){const n=st.bottles.length;return '<div class="pm-bottles" style="--c:'+(n>5?Math.ceil(n/2):n)+';--rows:'+(n>5?2:1)+';--all:'+n+'">'+st.bottles.map((b,i)=>'<button type="button" data-pm-bottle="'+i+'" class="'+(st.pick===i?'pm-up':'')+(st.tip?.includes?.(i)?' pm-lit':'')+'" aria-label="Bottle '+(i+1)+', '+(b.length?b.length+' of '+p.cap+' full':'empty')+'">'+bottle(b,p.cap,r.look,'pmB'+i)+(st.tip?.[0]===i?'<b class="pm-f">1</b>':st.tip?.[1]===i?'<b class="pm-f">2</b>':'')+'</button>').join('')+'</div><div class="pm-pourside">'+(st.tip==='stuck'?'<p>You can’t finish from here. Go back a step or two.</p>':'')+'<button type="button" class="pm-btn pm-ghost pm-small" data-pm-undo'+(st.moves.length?'':' disabled')+'>Undo</button><button type="button" class="pm-btn pm-ghost pm-small" data-pm-again'+(st.moves.length?'':' disabled')+'>Start again</button></div>'}
  if(p.type==='order')return '<div class="pm-pads">'+Array.from({length:p.pads},(_,i)=>{const n=st.taps.lastIndexOf(i);return '<button type="button" data-pm-pad="'+i+'" class="'+(st.lit===i?'pm-lit':'')+(n>=0?' pm-tapped':'')+'" aria-label="Place '+(i+1)+'">'+(r.pad||'🔔')+'</button>'}).join('')+'</div><div class="pm-dots">'+p.seq.map((_,i)=>'<i class="'+(i<st.taps.length?'on':'')+'"></i>').join('')+'</div><button type="button" class="pm-btn pm-ghost pm-small" data-pm-watch'+(st.ready?'>Watch again':' disabled>Watch carefully…')+'</button>';
  if(p.type==='slide'){const pct=100/p.n,name={boxes:'Box',pots:'Plants',towels:'Towel'}[r.look];
   return '<div class="pm-slide pm-look-'+r.look+'" style="--n:'+p.n+'"><div data-pm-tray>'+Array.from({length:p.n*p.n},()=>'<i></i>').join('')+p.pieces.map((q,i)=>{const x=q.v?q.x:st.pos[i],y=q.v?st.pos[i]:q.y,tip=st.tip?.[0]===i?(q.v?(st.tip[1]>0?'↓':'↑'):st.tip[1]>0?'→':'←'):'';
    return '<button type="button" data-pm-piece="'+i+'" class="'+(i?'':'pm-key')+(tip?' pm-lit':'')+'" style="left:'+x*pct+'%;top:'+y*pct+'%;width:'+(q.v?1:q.len)*pct+'%;height:'+(q.v?q.len:1)*pct+'%" aria-label="'+(i?name+' '+i:'The '+r.key)+'">'+(i?blocker(r.look,q.len,q.v,i):'<svg viewBox="0 0 200 100" aria-hidden="true">'+FREE[r.look]+'</svg>')+(tip?'<b class="pm-f">'+tip+'</b>':'')+'</button>'}).join('')+'<b class="pm-exit" style="top:'+(p.pieces[0].y*pct)+'%;height:'+pct+'%">➜</b></div></div>'}
  if(p.type==='dot'){const n=p.n,[dot,gap]=st.at,near=S.dotNext(n,gap,p.stuck),bolt=c=>(p.stuck||[]).includes(c),cells=[...Array(n*n).keys()];
   return '<div class="pm-goal"><b class="pm-f">Goal</b><div style="--n:'+n+'">'+cells.map(c=>'<i'+(bolt(c)?' class="pm-bolt"':'')+'>'+(c===p.goal?'<u></u>':'')+'</i>').join('')+'</div></div><div class="pm-dotboard" style="--n:'+n+';--tile:'+r.tile+'">'+cells.map(c=>c===gap?'<i></i>':bolt(c)?'<i class="pm-bolt"></i>':'<button type="button" data-pm-dot="'+c+'" class="'+(c===dot?'pm-black':'')+(near.includes(c)?' pm-near':'')+(st.tip===c?' pm-lit':'')+'" aria-label="'+(c===dot?'The '+r.dot:'Piece')+', row '+(Math.floor(c/n)+1)+', column '+(c%n+1)+'"><span'+(st.moved?.to===c?' class="pm-slid" style="--dx:'+st.moved.dx+';--dy:'+st.moved.dy+'"':'')+'></span></button>').join('')+'</div>'}
  if(p.type==='cut')return cutBoard(p,st,r);
  if(p.type==='clock')return '<div class="pm-clocks">'+p.times.map((t,i)=>{const got=st.got[i],now=i===st.got.length;return '<div class="'+(got!==undefined?'pm-hit':now?'pm-now':'')+'"><b class="pm-f">'+secs(t)+'</b><span class="pm-led"'+(now?' data-pm-run':'')+'>'+(got!==undefined?secs(got):now&&st.miss?st.miss:'0.00')+'</span>'+(got!==undefined?'<em>✓</em>':'<em></em>')+'</div>'}).join('')+'<div class="pm-clockbar"'+(st.bar?'':' hidden')+'><i data-pm-bar></i></div></div><div class="pm-clockside"><p>Within '+(p.near/1000).toFixed(2).replace(/0$/,'')+' of a second</p><button type="button" class="pm-btn pm-buzz'+(st.from?' pm-stop':'')+'" data-pm-buzz>'+(st.from?'Stop':'Start')+'</button></div>';
  if(p.type==='pairs'){const set=p.sets[Math.min(st.set,p.sets.length-1)];return '<div class="pm-dots">'+p.sets.map((_,i)=>'<i class="'+(i<st.set?'on':'')+'"></i>').join('')+'</div><div class="pm-socks pm-s'+(set.socks.length>9?4:3)+(set.socks.length>25?' pm-s30':set.socks.length>16?' pm-s24':set.socks.length>12?' pm-s16':'')+(st.wrong?' pm-shake':'')+'">'+(st.order||set.socks.map((_,i)=>i)).map(i=>[set.socks[i],i]).map(([v,i])=>'<button type="button" data-pm-sock="'+i+'" class="'+(st.pick.includes(i)?'pm-on':'')+(st.glow===i?' pm-lit':'')+'" aria-label="Sock '+(i+1)+'">'+sock(v)+'</button>').join('')+'</div>'}
  const ic=r.icons;
  return '<div class="pm-sums">'+(p.count?'<div class="pm-count">'+p.vals.map((v,i)=>'<span>'+ic[i].repeat(v)+'</span>').join('')+'</div><p>How many of each?</p>':p.lines.map(l=>'<div>'+l.of.map(i=>ic[i]).join(' + ')+' = <b>'+l.sum+'</b></div>').join(''))+'<div class="pm-code'+(st.wrong?' pm-shake':'')+'">'+ic.map((e,i)=>'<span><small>'+e+'</small><b class="pm-f">'+(st.digits[i]??'')+'</b></span>').join('')+'</div></div><div class="pm-keys">'+(trick?.kind==='keys'?S.shuffle([1,2,3,4,5,6,7,8,9],S.mulberry(trick.id*17)):[1,2,3,4,5,6,7,8,9]).map(n=>'<button type="button" data-pm-key="'+n+'">'+n+'</button>').join('')+'<button type="button" data-pm-key="del" aria-label="Delete">⌫</button></div>'}
 // ----- the thief's tricks: every phone shows the same trick, the thief's included -----
 const blobs=t=>{const rnd=S.mulberry(t.id*7919);return Array.from({length:7},(_,i)=>({x:8+(i%3)*32+rnd()*16,y:10+Math.floor(i/3)*30+rnd()*14,z:92+rnd()*50,turn:Math.floor(rnd()*360),c:['#d8324f','#c02545','#e9553f'][i%3]}))};
 function trickLayer(t){
  if(t?.kind==='dark')return '<div class="pm-dark"></div>';if(t?.kind!=='splat')return '';
  const gone=local.wiped?.id===t.id?local.wiped.list:[];
  return '<div class="pm-splats">'+blobs(t).map((b,i)=>gone.includes(i)?'':'<button type="button" data-pm-splat="'+i+'" aria-label="Wipe the jam" style="left:'+b.x+'%;top:'+b.y+'%;width:'+b.z+'px;height:'+b.z+'px"><svg viewBox="0 0 100 100" aria-hidden="true" style="transform:rotate('+b.turn+'deg)"><path d="M50 10c12-14 24 4 20 16 14-6 26 8 14 18 14 4 12 22-4 20 4 16-12 22-20 12-4 16-22 14-22-2-14 10-28-2-18-14C4 58 4 40 20 40 8 28 24 14 36 26 34 14 42 6 50 10z" fill="'+b.c+'"/><ellipse cx="42" cy="38" rx="9" ry="6" fill="#fff" opacity=".35"/></svg></button>').join('')+'</div>'}
 function bindSplats(root,t){root.querySelectorAll('[data-pm-splat]').forEach(b=>b.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();if(local.wiped?.id!==t.id)local.wiped={id:t.id,list:[]};local.wiped.list.push(Number(b.dataset.pmSplat));b.remove()}))}
 // The thief holds the same button everybody else has. Only then do the tricks appear.
 function tricksPanel(g,fumble,hints=0){const t=g.tricks;if(!t||!local.tricks)return '';
  return '<div class="pm-tricks"><b>'+(t.ready?'Play a trick on every phone. Yours too, so nobody knows.':t.next&&t.next<=g.total?'Your next trick is ready at search '+t.next+'.':'No more tricks here.')+(fumble&&wrongs(g.players.find(p=>p.id===g.self))?' Careful: everybody can see you’ve got '+wrongs(g.players.find(p=>p.id===g.self))+' wrong.':'')+'</b><div>'+(t.ready?t.kinds.map(k=>'<button type="button" data-pm-trick="'+k+'"><span>'+S.TRICKS[k].icon+'</span>'+S.TRICKS[k].name+'</button>').join('')+t.later.map(k=>'<button type="button" disabled><span>'+S.TRICKS[k].icon+'</span>'+S.TRICKS[k].name+' (from half time)</button>').join(''):'')+(fumble?'<button type="button" data-pm-trick="fumble"><span>🔒</span>Get this wrong</button>':'')+(fumble&&hints?'<button type="button" data-pm-trick="hint"><span>💡</span>Use a hint ('+hints+' left)</button>':'')+'<button type="button" data-pm-trick=""><span>✕</span>Close</button></div></div>'}
 function bindTricks(sec,opts,redraw){sec.querySelectorAll('[data-pm-trick]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.pmTrick;local.tricks=false;redraw();if(k==='hint')opts.hint?.();else if(k)Promise.resolve(k==='fumble'?opts.command('manorFumble'):opts.command('manorTrick',k)).catch(()=>{})}))}
 function puzzlePhone(sec,m,g,opts){
  const key=m.id+':puzzle:'+m.round,p=g.puzzle,r=S.dress(g.room,p.type);
  if(!p.data)return phoneFull(sec,m,g,opts,{title:r.title,body:wait('🧩',r.title,'Everyone is working on the puzzle. Watch the TV.'),foot:'',peek:false});
  if(local.key!==key||!local.puzzle){local.key=key;local.tricks=false;local.puzzle={key,st:fresh(p.data),sent:false};if(p.data.type==='order')setTimeout(()=>showOrder(sec,p.data,key),700)}
  const L=local.puzzle,st=L.st,trick=g.trick;L.trick=trick;L.paused=m.paused;
  // Some tricks change the puzzle itself, once, the moment they arrive.
  if(trick&&L.tricked!==trick.id){L.tricked=trick.id;if(!L.sent&&!p.mine){
   if(trick.kind==='reset')Object.assign(st,fresh(p.data));
   if(trick.kind==='muddle')st.order=S.shuffle(p.data.sets[0].socks.map((_,i)=>i),S.mulberry(trick.id*31+m.round));
   if(['fast','slow'].includes(trick.kind)&&!L.showing)setTimeout(()=>{if(local.puzzle===L)showOrder(sec,p.data,key)},60)}}
  const draw=()=>{
   // One hint lights up the next five moves, one after another.
   if(st.more&&!L.sent&&(st.tip===null||st.tip===-1)){st.more--;st.tip=nextTip(p.data,st)}
   const thief=g.secret?.thief,done=p.mine||L.sent;
   sec.innerHTML='<section class="pm-phone pm-puzzle'+(trick&&!done?' pm-trick-'+trick.kind:'')+'">'+phoneTop(m,g,r.title)+'<p class="pm-how">'+S.HOWTO[p.type].replace('KEY',r.key||'')+(p.data.stuck?.length?' Bolted squares never move.':'')+'</p><div class="pm-play">'+(done?wait('✅','Solved!',p.solved+' of '+p.of+' have finished. Don’t tell them the answer. Or do.'):puzzleBoard(p.data,st,r,trick)+trickLayer(trick))+'</div>'+(done?'':p.fumbled?'<p class="pm-tip">You’ll get this wrong when time runs out. Keep tapping and look busy.</p>':'')+(done?'':'<button type="button" class="pm-hold" data-pm-hold'+(thief||p.hints?'':' disabled')+'><i></i><b class="pm-f">'+(thief?'Hold for tricks':p.hints?'Hold for a hint ('+p.hints+' left)':'No hints left')+'</b></button>')+(done?'':tricksPanel(g,!p.fumbled,p.hints))+paused(m)+'</section>';
   bindPuzzle();opts.tick?.()};
  const submit=a=>{if(p.fumbled){Object.assign(st,fresh(p.data),p.data.type==='order'?{ready:true}:['pairs','sums'].includes(p.data.type)?{wrong:true}:{});draw();return}L.sent=true;draw();Promise.resolve(opts.command('manorSolve',a)).then(ok=>{if(ok===false){L.sent=false;draw()}})};
  const flash=()=>{st.wrong=true;draw();setTimeout(()=>{if(local.puzzle===L){st.wrong=false;L.draw()}},450)};
  // The game counts the hints, so ask it first.
  const useHint=()=>{if(L.asking||L.showing||L.sent||!p.hints)return;L.asking=true;Promise.resolve(opts.command('manorHint')).then(ok=>{L.asking=false;if(ok===false||local.puzzle!==L||L.sent)return;hint(p.data,st);if(p.data.type==='order')showOrder(sec,p.data,key,true);else L.draw()}).catch(()=>{L.asking=false})};
  function bindPuzzle(){
   if(m.paused)return;// Act the moment a finger lands: quick, and a redraw can never swallow the tap. Keyboards still send a plain click.
   const on=(sel,fn)=>sec.querySelectorAll(sel).forEach(b=>{b.addEventListener('pointerdown',e=>{if(!e.button)fn(b)});b.addEventListener('click',e=>{if(!e.detail)fn(b)})});
   on('[data-pm-pad]',b=>{if(L.showing||!st.ready)return;const i=Number(b.dataset.pmPad);st.taps.push(i);const k=st.taps.length-1;if(p.data.seq[k]!==i){st.taps=[];sec.querySelector('.pm-pads').classList.add('pm-shake');setTimeout(()=>{if(local.puzzle===L)L.draw()},420);return}if(st.taps.length===p.data.seq.length)submit(st.taps.slice());else draw()});
   on('[data-pm-watch]',()=>{st.taps=[];showOrder(sec,p.data,key)});
   if(p.data.type==='slide')dragPieces(sec,p.data,st,trick?.kind==='flip'?-1:1,(i,by)=>{
    const last=st.moves.at(-1);if(last?.[0]===i){last[1]+=by;if(!last[1])st.moves.pop()}else st.moves.push([i,by]);st.pos[i]+=by;st.tip=null;
    if(S.slideOut(p.data,st.pos))submit(st.moves.length>300?S.solution(p.data):st.moves.map(x=>x.slice()));else draw()});
   on('[data-pm-dot]',b=>{const c=Number(b.dataset.pmDot),gap=st.at[1],n=p.data.n;if(!S.dotNext(n,gap).includes(c))return;
    st.at=S.dotSlide(st.at,c);st.taps.push(c);st.tip=-1;st.moved={to:gap,dx:c%n-gap%n,dy:Math.floor(c/n)-Math.floor(gap/n)};
    if(st.at[0]===p.data.goal)submit(st.taps.length>1400?S.solution(p.data):st.taps.slice());else{draw();st.moved=null}});
   if(p.data.type==='join'){bindJoin(sec,p.data,st,trick?.kind==='flip',submit);on('[data-pm-wipe]',()=>{Object.assign(st,{lines:p.data.ends.map(()=>[]),on:-1});draw()})}
   if(p.data.type==='mix'){const st1=()=>{st.said=null;draw()};
    on('[data-pm-scoop]',b=>{if(st.pours.length<p.data.max){st.pours.push(Number(b.dataset.pmScoop));st1()}});on('[data-pm-undo]',()=>{st.pours.pop();st1()});on('[data-pm-again]',()=>{st.pours=[];st1()});
    on('[data-pm-check]',()=>{const counts=mixCounts(p.data,st);if(S.solved(p.data,counts))submit(counts);else{st.said=S.mixMatch(p.data,counts);draw()}})}
   if(p.data.type==='arrows')bindArrows(sec,p.data,L,submit);
   if(p.data.type==='words')bindWords(sec,p.data,L,()=>L.trick?.kind==='flip',submit);
   if(p.data.type==='shelf'){const replay=moves=>{st.moves=moves;st.shelves=moves.reduce((s,m)=>S.shelfMove(s,...m),p.data.shelves);Object.assign(st,{pick:null,tip:null});draw()};
    on('[data-pm-undo]',()=>replay(st.moves.slice(0,-1)));on('[data-pm-again]',()=>replay([]));bindShelf(sec,p.data,L,()=>L.trick?.kind==='flip',submit)}
   if(p.data.type==='pour'){
    const replay=moves=>{st.moves=moves;st.bottles=moves.reduce((b,[x,y])=>S.pour(b,p.data.cap,x,y),p.data.bottles);Object.assign(st,{pick:-1,tip:null});draw()};
    on('[data-pm-undo]',()=>replay(st.moves.slice(0,-1)));on('[data-pm-again]',()=>replay([]));
    on('[data-pm-bottle]',b=>{const i=Number(b.dataset.pmBottle);if(st.tip==='stuck')st.tip=null;
     if(st.pick<0){if(st.bottles[i].length&&!S.pourFull(st.bottles[i],p.data.cap))st.pick=i;draw();return}
     const next=st.pick===i?null:S.pour(st.bottles,p.data.cap,st.pick,i);
     // A tap that cannot pour picks that bottle up instead.
     if(!next){st.pick=st.pick===i||!st.bottles[i].length||S.pourFull(st.bottles[i],p.data.cap)?-1:i;draw();return}
     st.moves.push([st.pick,i]);st.bottles=next;st.pick=-1;st.tip=null;if(S.solved(p.data,st.moves))submit(st.moves.map(x=>x.slice()));else draw()})}
   if(p.data.type==='cut')bindCut(sec,p.data,L,()=>L.trick,submit);
   if(p.data.type==='clock')on('[data-pm-buzz]',()=>{const t=performance.now(),i=st.got.length;
    if(!st.from){st.from=t;st.miss='';draw();return}
    const ran=Math.round(t-st.from),off=ran-p.data.times[i];st.from=0;st.bar=false;
    if(Math.abs(off)>p.data.near)st.miss=secs(ran)+(off>0?' late':' early');else{st.got.push(ran);if(st.got.length===3){submit(st.got.slice());return}}
    draw()});
   on('[data-pm-sock]',b=>{const i=Number(b.dataset.pmSock);st.glow=null;if(st.pick.includes(i)){st.pick=[];draw();return}st.pick.push(i);if(st.pick.length<2){draw();return}const pair=st.pick.slice().sort((a,b)=>a-b);st.pick=[];if(pair.join()!==p.data.sets[st.set].pair.join()){flash();return}st.done.push(pair);st.set++;if(st.set===p.data.sets.length)submit(st.done);else draw()});
   on('[data-pm-key]',b=>{const v=b.dataset.pmKey;if(v==='del'){st.digits.pop();draw();return}if(st.digits.length>=3)return;st.digits.push(Number(v));if(st.digits.length<3){draw();return}const d=st.digits.slice();if(S.solved(p.data,d))submit(d);else{st.digits=[];flash()}});
   const hold=sec.querySelector('[data-pm-hold]');bindTricks(sec,{...opts,hint:useHint},()=>L.draw());if(trick)bindSplats(sec,trick);
   if(hold)holdButton(hold,()=>{if(g.secret.thief){local.tricks=true;L.draw()}else useHint()});
  }
  runFrames(sec,p.data,L);
  L.draw=draw;L.drawLit=i=>{st.lit=i;draw()};
  if(same(sec,[key,m.paused,p.fumbled,p.mine,p.mine||L.sent?p.solved:'',trick?.id,g.tricks?.ready,g.tricks?.kinds.length,p.hints].join()))return;
  if(trick?.kind==='goal'&&!L.sent&&!p.mine&&!p.fumbled&&st.at?.[0]===p.data.goal&&st.taps.length){submit(st.taps.slice());return}
  if(L.showing)return; // the lights are playing; they redraw themselves
  draw();
 }
 // A line follows the finger from square to square. It stops at other lines, and going back over itself rubs it out.
 function bindJoin(sec,p,st,flipped,submit){const box=sec.querySelector('[data-pm-join]'),n=p.n;if(!box)return;let held=false;
  const cell=e=>{const b=box.getBoundingClientRect(),f=(v,from,size)=>{const k=(v-from)/size;return Math.max(0,Math.min(n-1,Math.floor((flipped?1-k:k)*n)))};return f(e.clientY,b.top,b.height)*n+f(e.clientX,b.left,b.width)};
  const paint=()=>{box.innerHTML=joinArt(p,st);sec.querySelector('[data-pm-filled]').textContent=joinNote(p,st)};
  const step=to=>{const line=st.lines[st.on],back=line.indexOf(to);if(back>=0){line.length=back+1;return true}
   if(line.length>1&&p.ends[st.on].includes(line.at(-1)))return false;
   if(!S.joinNext(n,line.at(-1)).includes(to)||st.lines.some(l=>l.includes(to))||p.ends.some((e,i)=>i!==st.on&&e.includes(to)))return false;line.push(to);return true};
  box.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();const c=cell(e),dot=p.ends.findIndex(x=>x.includes(c)),on=dot>=0?dot:st.lines.findIndex(l=>l.includes(c));st.on=on;if(on<0){paint();return}
   held=true;box.setPointerCapture?.(e.pointerId);if(dot>=0)st.lines[on]=[c];else st.lines[on].length=st.lines[on].indexOf(c)+1;paint()});
  box.addEventListener('pointermove',e=>{if(!held)return;const to=cell(e);let moved=false;
   // A quick finger skips squares, so walk there one at a time.
   for(let k=0;k<n*2&&st.lines[st.on].at(-1)!==to;k++){const at=st.lines[st.on].at(-1),dx=to%n-at%n,dy=Math.floor(to/n)-Math.floor(at/n),ways=[dx?at+Math.sign(dx):-1,dy?at+Math.sign(dy)*n:-1];if(Math.abs(dy)>Math.abs(dx))ways.reverse();if(!ways.some(w=>w>=0&&step(w)))break;moved=true}
   if(moved){paint();if(S.solved(p,st.lines)){held=false;submit(st.lines.map(l=>l.slice()))}}});
  for(const x of ['pointerup','pointercancel'])box.addEventListener(x,()=>{held=false;if(st.on>=0){st.on=-1;if(box.isConnected)paint()}})}
 // The knife follows the finger. A slippery one slides about by itself, so the cut has to be timed.
 const slipped=(st,trick)=>Math.max(0,Math.min(1000,Math.round(st.x+(trick?.kind==='slip'?150*Math.sin(performance.now()/330):0))));
 function knifeAt(sec,at){const to=at/10.8+'%',q=s=>sec.querySelector(s);q('[data-pm-knife]').style.left=to;q('[data-pm-in]').style.width=to;q('[data-pm-out]').style.left=to}
 function bindCut(sec,p,L,trick,submit){const st=L.st,board=sec.querySelector('[data-pm-cutboard]'),chop=sec.querySelector('[data-pm-chop]');if(!board||st.said)return;let held=false;
  const move=e=>{const b=board.getBoundingClientRect();let f=(e.clientX-b.left)/b.width;if(trick()?.kind==='flip')f=1-f;st.x=Math.max(0,Math.min(1000,Math.round(f*1080-40)));place()},place=()=>{const k=sec.querySelector('[data-pm-knife]');if(k)knifeAt(sec,40+slipped(st,trick()))};
  board.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();held=true;board.setPointerCapture?.(e.pointerId);move(e)});board.addEventListener('pointermove',e=>{if(held)move(e)});for(const n of ['pointerup','pointercancel'])board.addEventListener(n,()=>{held=false});
  const cut=()=>{if(st.said)return;const x=slipped(st,trick()),ok=S.cutRight(p,st.turn,x);st.said={x,grams:S.cutGrams(p,st.turn,x),ok};if(ok)st.cuts.push([st.turn,x]);L.draw();
   const said=st.said;setTimeout(()=>{if(local.puzzle!==L||st.said!==said)return;if(st.cuts.length===p.need){submit(st.cuts.slice());return}Object.assign(st,{turn:st.turn+1,x:500,said:null,guide:false});L.draw()},ok?850:1300)};
  chop.addEventListener('pointerdown',e=>{if(!e.button)cut()});chop.addEventListener('click',e=>{if(!e.detail)cut()})}
 // Clocks and slippery knives move between redraws. One loop per puzzle keeps them going, and stops with it.
 function runFrames(sec,p,L){if(L.running||!['cut','clock'].includes(p.type))return;L.running=true;
  const frame=()=>{if(local.puzzle!==L||!sec.isConnected||L.sent)return;const st=L.st;
   if(p.type==='clock'&&st.from){const ran=performance.now()-st.from,want=p.times[st.got.length],led=sec.querySelector('[data-pm-run]'),bar=sec.querySelector('[data-pm-bar]');
    if(L.paused){st.from=0;st.miss='';L.draw()}else if(ran>want+3000){st.from=0;st.miss='Too late';L.draw()}else{if(led)led.textContent=L.trick?.kind==='hide'?'?.??':secs(ran);if(bar)bar.style.width=Math.min(100,ran/want*100)+'%'}}
   if(p.type==='cut'&&L.trick?.kind==='slip'){const k=sec.querySelector('[data-pm-knife]');if(k)knifeAt(sec,40+slipped(st,L.trick))}
   requestAnimationFrame(frame)};requestAnimationFrame(frame)}
 // A piece follows the finger along its own line and settles in the nearest space. Arrow keys move it one space.
 function dragPieces(sec,p,st,way,move){
  const tray=sec.querySelector('[data-pm-tray]');if(!tray)return;
  tray.querySelectorAll('[data-pm-piece]').forEach(b=>{const i=Number(b.dataset.pmPiece),q=p.pieces[i];let from=null,range=null;
   const by=e=>Math.max(range[0]-st.pos[i],Math.min(range[1]-st.pos[i],way*((q.v?e.clientY:e.clientX)-from)/(tray.clientWidth/p.n)));
   b.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();from=q.v?e.clientY:e.clientX;range=S.slideRange(p,st.pos,i);b.setPointerCapture?.(e.pointerId);b.classList.add('pm-drag')});
   b.addEventListener('pointermove',e=>{if(from!==null)b.style.transform='translate'+(q.v?'Y':'X')+'('+by(e)*tray.clientWidth/p.n+'px)'});
   b.addEventListener('pointerup',e=>{if(from===null)return;const d=Math.round(by(e));from=null;b.classList.remove('pm-drag');b.style.transform='';if(d)move(i,d)});
   b.addEventListener('pointercancel',()=>{from=null;b.classList.remove('pm-drag');b.style.transform=''});
   b.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key];if(!d||q.v!==/Up|Down/.test(e.key))return;e.preventDefault();const r=S.slideRange(p,st.pos,i),to=st.pos[i]+d;if(to>=r[0]&&to<=r[1]){move(i,d);sec.querySelector('[data-pm-piece="'+i+'"]')?.focus()}})})}
 function hint(p,st){
  if(p.type==='join'){const right=i=>[st.lines[i].join(),st.lines[i].slice().reverse().join()].includes(p.sol[i].join()),i=p.sol.findIndex((_,k)=>!right(k));
   // Up to two lines are drawn in for you, and anything in their way is rubbed out.
   if(i>=0&&st.hints<2){st.hints++;const line=p.sol[i];st.lines=st.lines.map((l,k)=>k===i?line.slice():l.some(c=>line.includes(c))?[]:l)}}
  else if(['pour','dot','slide','shelf'].includes(p.type)){if('pick' in st)st.pick=p.type==='pour'?-1:null;st.tip=nextTip(p,st);st.more=4}
  else if(p.type==='mix'){const i=p.target.findIndex((k,j)=>k&&!st.know.includes(j));if(i>=0)st.know.push(i)}
  else if(p.type==='arrows')st.lit=p.arrows.flatMap((_,i)=>!st.out.includes(i)&&S.arrowFree(p,st.out,i)?[i]:[]);
  else if(p.type==='words'){const i=st.found.indexOf(null);if(i>=0)st.lit=S.wordLine(p.n,...p.sol[i]).slice(0,2)}
  else if(p.type==='cut')st.guide=true;
  else if(p.type==='clock')st.bar=true;
  else if(p.type==='pairs')st.glow=p.sets[st.set].pair[0];
  else if(p.type==='sums'){st.hints=(st.hints||0)+1;st.digits=p.vals.slice(0,Math.min(2,st.hints))}}
 function showOrder(sec,p,key,slow){const L=local.puzzle;if(!L||L.key!==key||L.sent||L.showing)return;L.showing=true;L.st.ready=false;L.st.taps=[];let k=0;const beat=()=>L.trick?.kind==='fast'?260:L.trick?.kind==='slow'?1500:slow?900:620;
  const step=()=>{if(local.puzzle!==L||!sec.isConnected)return;if(L.sent){L.showing=false;return}if(k>=p.seq.length){L.showing=false;L.st.ready=true;L.drawLit(-1);return}L.drawLit(p.seq[k++]);setTimeout(()=>{if(local.puzzle===L&&sec.isConnected)L.drawLit(-1)},beat()*.7);setTimeout(step,beat())};step()}
 function holdButton(b,done){let t=null;const stop=()=>{clearTimeout(t);t=null;b.classList.remove('pm-holding')};b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('pm-holding');t=setTimeout(()=>{stop();done()},900)});for(const n of ['pointerup','pointercancel','pointerleave'])b.addEventListener(n,stop);b.addEventListener('contextmenu',e=>e.preventDefault())}

 // ----- the picture hunt: drag, pinch and tap -----
 function huntPhone(sec,m,g,opts){
  const key=m.id+':hunt';
  sec.pmKey='';if(local.key!==key||!sec.querySelector('[data-pm-canvas]')){
   local.key=key;local.tricks=false;local.hunt={k:0,x:0,y:0};
   sec.innerHTML='<section class="pm-phone pm-hunt">'+phoneTop(m,g,'Tap a treat when you spot it')+'<div class="pm-view" data-pm-view><div class="pm-sheet"><canvas data-pm-canvas></canvas><div data-pm-rings></div></div><div class="pm-zoom"><button type="button" data-pm-zoom="1.5" aria-label="Zoom in">＋</button><button type="button" data-pm-zoom="0.667" aria-label="Zoom out">−</button></div></div><div class="pm-mini" data-pm-list></div>'+(g.secret?(g.secret.thief?'':peekBar(g).split('<button')[0])+'<button type="button" class="pm-peek" data-pm-peek>👁 Hold to peek · your secret</button>':'')+'<div data-pm-panel></div><div data-pm-pausenote></div></section>';
   const peek=sec.querySelector('[data-pm-peek]');peek?.addEventListener('contextmenu',e=>e.preventDefault());peek?.addEventListener('pointerdown',e=>{e.preventDefault();if(g.secret.thief){local.tricks=true;local.panel?.()}else{local.peeking=true;sec.firstElementChild.classList.add('pm-peeking')}});
   paint(sec.querySelector('[data-pm-canvas]'),g.hunt.picture);panZoom(sec,opts);
  }
  sec.querySelector('[data-pm-rings]').innerHTML=g.hunt.found.map(f=>ring(g,f.treat)).join('');sec.querySelector('[data-pm-list]').innerHTML=huntList(g,false);sec.querySelector('[data-pm-pausenote]').innerHTML=paused(m);
  const view=sec.querySelector('[data-pm-view]'),t=g.trick;view.classList.toggle('pm-shaking',t?.kind==='shake');
  if(view.dataset.trick!==String(t?.id||'')){view.dataset.trick=String(t?.id||'');view.querySelectorAll('.pm-splats,.pm-dark').forEach(e=>e.remove());if(t){view.insertAdjacentHTML('beforeend',trickLayer(t));bindSplats(view,t)}}
  local.panel=()=>{sec.querySelector('[data-pm-panel]').innerHTML=tricksPanel(g,false);bindTricks(sec,opts,()=>local.panel())};local.panel();
 }
 function panZoom(sec,opts){
  const view=sec.querySelector('[data-pm-view]'),sheet=view.querySelector('.pm-sheet'),H=local.hunt,{w,h}=S.SCENE,pts=new Map();let moved=0,last=null,size=[0,0];
  const box=()=>view.getBoundingClientRect();
  const fit=()=>{const b=box();return Math.max(b.width/w,b.height/h)};
  const apply=()=>{const b=box(),min=fit();if(!b.width)return;if(!H.k||size[0]!==b.width||size[1]!==b.height){size=[b.width,b.height];if(!H.k){H.k=min*1.25;H.x=(b.width-w*H.k)/2;H.y=(b.height-h*H.k)/2}}H.k=Math.max(min,Math.min(min*7,H.k));H.x=Math.min(0,Math.max(b.width-w*H.k,H.x));H.y=Math.min(0,Math.max(b.height-h*H.k,H.y));sheet.style.transform='translate('+H.x+'px,'+H.y+'px) scale('+H.k+')'};
  const zoom=(f,cx,cy)=>{const k=Math.max(fit(),Math.min(fit()*7,H.k*f));H.x=cx-(cx-H.x)*k/H.k;H.y=cy-(cy-H.y)*k/H.k;H.k=k;apply()};
  sheet.style.width=w+'px';sheet.style.height=h+'px';apply();requestAnimationFrame(apply);if(typeof ResizeObserver==='function')new ResizeObserver(apply).observe(view);
  view.addEventListener('pointerdown',e=>{if(e.target.closest('[data-pm-zoom]'))return;view.setPointerCapture?.(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1)moved=0;last=null});
  // With the lights out, the torch follows the finger.
  for(const n of ['pointerdown','pointermove'])view.addEventListener(n,e=>{const b=box();view.style.setProperty('--tx',e.clientX-b.left+'px');view.style.setProperty('--ty',e.clientY-b.top+'px')});
  view.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pts.set(e.pointerId,[e.clientX,e.clientY]);moved+=Math.abs(dx)+Math.abs(dy);
   if(pts.size===1){if(moved>8){H.x+=dx;H.y+=dy;apply()}return}
   const [a,b]=[...pts.values()],b0=box(),d=Math.hypot(a[0]-b[0],a[1]-b[1]),cx=(a[0]+b[0])/2-b0.left,cy=(a[1]+b[1])/2-b0.top;if(last){H.x+=cx-last[1];H.y+=cy-last[2];zoom(d/Math.max(1,last[0]),cx,cy)}last=[d,cx,cy];moved=99});
  const up=e=>{if(!pts.delete(e.pointerId))return;last=null;if(e.type==='pointerup'&&!pts.size&&moved<=8){const b=box();opts.command('manorTap',{x:Math.round((e.clientX-b.left-H.x)/H.k),y:Math.round((e.clientY-b.top-H.y)/H.k)});const dot=document.createElement('i');dot.className='pm-poke';dot.style.left=e.clientX-b.left+'px';dot.style.top=e.clientY-b.top+'px';view.append(dot);setTimeout(()=>dot.remove(),500)}};
  view.addEventListener('pointerup',up);view.addEventListener('pointercancel',up);
  view.addEventListener('wheel',e=>{e.preventDefault();const b=box();zoom(e.deltaY<0?1.15:.87,e.clientX-b.left,e.clientY-b.top)},{passive:false});
  view.querySelectorAll('[data-pm-zoom]').forEach(z=>z.addEventListener('click',()=>{const b=box();zoom(Number(z.dataset.pmZoom),b.width/2,b.height/2)}));
 }

 // ---------- render ----------
 const paused=m=>m.paused?'<div class="pm-pausenote pm-f">❚❚ Paused</div>':'';
 // Other people’s taps refresh every phone. Redrawing a button under a finger would lose the tap, so leave an unchanged screen alone.
 const same=(sec,key)=>{const hit=sec.pmKey===key&&!!sec.firstElementChild;sec.pmKey=key;return hit};
 function phoneFull(sec,m,g,opts,part){
  const {title,body,foot,peek}=part;
  const html='<section class="pm-phone pm-p-'+esc(m.phase)+(local.peeking&&peek?' pm-peeking':'')+'">'+phoneTop(m,g,title)+'<div class="pm-body">'+body+'</div>'+(peek?peekBar(g,m.phase==='secrets'):'')+(foot?'<div class="pm-foot">'+foot+'</div>':'')+paused(m)+'</section>';
  if(same(sec,m.id+':'+m.round+html))return;
  sec.innerHTML=html;
  sec.querySelectorAll('[data-pm-act]').forEach(b=>b.addEventListener('click',()=>{if(b.disabled)return;const v=b.dataset.pmValue===undefined?undefined:JSON.parse(b.dataset.pmValue);if(b.dataset.pmAct==='manorVote'&&m.phase==='accuse'){const cats=g.ballot.cats,next=cats.find(c=>c.key!==v.key&&g.ballot.mine[c.key]===undefined);if(next)local.tab=next.key}else b.disabled=true;Promise.resolve(opts.command(b.dataset.pmAct,v)).catch(()=>{}).finally(()=>{if(b.isConnected)b.disabled=false})}));
  sec.querySelectorAll('[data-pm-tab]').forEach(b=>b.addEventListener('click',()=>{local.tab=b.dataset.pmTab;render(sec,m,opts)}));
  const p=sec.querySelector('[data-pm-peek]');
  if(p){const stage=sec.firstElementChild,show=v=>{local.peeking=v;stage.classList.toggle('pm-peeking',v)};p.addEventListener('pointerdown',e=>{e.preventDefault();show(true);if(local.peeked!==m.id){local.peeked=m.id;const r=sec.querySelector('[data-pm-act="manorReady"]');if(r&&!m.paused)r.disabled=false}});p.addEventListener('contextmenu',e=>e.preventDefault())}
 }
 if(typeof document==='object')for(const n of ['pointerup','pointercancel'])document.addEventListener(n,()=>{if(!local.peeking)return;local.peeking=false;document.querySelectorAll('.pm-peeking').forEach(e=>e.classList.remove('pm-peeking'))});
 function render(sec,m,opts={}){
  if(!m?.manor)return;const g=m.manor,art=opts.avatarMarkup||(()=>'');loadPlan(()=>{if(sec.isConnected){sec.pmKey='';opts.redraw?.()}});
  opts.tick=()=>refreshClock(sec,m,opts.serverNow?.()??Date.now());
  if(m.mainScreen){
   const key=m.id+':'+m.phase+':'+m.serial,isNew=sec.dataset.scene!==key,keep=m.phase==='hunt'&&sec.dataset.hunt===m.id&&sec.querySelector('[data-pm-canvas]');
   sec.dataset.scene=key;
   if(keep){sec.querySelector('.pm-cap').outerHTML=U(caption(m))}
   else{sec.innerHTML='<div class="pm-tv pm-tv-'+esc(m.phase)+(isNew?' pm-new':'')+'"><div class="pm-canvas">'+U(tv(m,g,art))+(m.paused?'<div class="pm-pausetv pm-f">Paused</div>':'')+'</div></div>';delete sec.dataset.hunt;if(m.phase==='hunt'){sec.dataset.hunt=m.id;paint(sec.querySelector('[data-pm-canvas]'),g.hunt.picture)}}
   if(m.phase==='hunt'){sec.querySelector('[data-pm-rings]').innerHTML=g.hunt.found.map(f=>ring(g,f.treat)).join('');sec.querySelector('[data-pm-list]').innerHTML=huntList(g,true)}
  }else if(m.phase==='puzzle')puzzlePhone(sec,m,g,opts);
  else if(m.phase==='hunt'){local.puzzle=null;huntPhone(sec,m,g,opts)}
  else{local.puzzle=null;phoneFull(sec,m,g,opts,phoneBody(m,g,art))}
  opts.tick();
 }
 function refreshClock(el,m,serverNow=Date.now()){el.querySelectorAll('[data-pm-clock]').forEach(c=>{const n=Math.max(0,Math.ceil((m.paused?m.remaining:m.deadline-serverNow)/1000));c.textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0');c.classList.toggle('pm-low',n<=10)})}
 const api={render,refreshClock,inspector:A.inspector,logo:A.logo};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBManorUI=api;
})(typeof globalThis==='object'?globalThis:this);
