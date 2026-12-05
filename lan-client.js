/* LAN lobby adapter. Loaded only by server.js; the original offline demo is untouched. */
(() => {
  'use strict';
  const originalJoin = renderJoin;
  const storageKey='pav-lan-session';
  let token='', state=null, busy=false, offline=false, lastSeen=0, generation=0, reactionTimer=null, clockOffset=0;
  try{token=sessionStorage.getItem(storageKey)||'';}catch{}
  const stash=()=>{try{if(token)sessionStorage.setItem(storageKey,token);else sessionStorage.removeItem(storageKey);}catch{}};
  const selfIndex=()=>state?.roster.findIndex(p=>p.id===state.self.id)??-1;
  const setStatus=()=>{$('status').textContent=offline?'● CONNECTION LOST':state?'● '+state.roster.filter(p=>p.contestant&&p.online).length+' CONNECTED':'● LAN PARTY';};
  async function request(path,data,t=token){
    const response=await fetch('/api/'+path,{method:data===undefined?'GET':'POST',headers:{...(t?{Authorization:'Bearer '+t}:{}),...(data===undefined?{}:{'Content-Type':'application/json'})},...(data===undefined?{}:{body:JSON.stringify(data)}),cache:'no-store',signal:AbortSignal.timeout(5000)});
    const body=await response.json();
    if(!response.ok)throw Object.assign(new Error(body.error||'Request failed'),{status:response.status});
    return body;
  }
  function reset(){
    generation++;token='';stash();state=null;joined=false;offline=false;lobbyEmotes={};lobbyVotes={};guideGame=null;guidePage=0;clearTimeout(reactionTimer);joinDraft={...profile};tab='join';stopMusic();render();setStatus();
  }
  function apply(next){
    if(state&&next.revision<state.revision)return;
    const redraw=!state||next.revision!==state.revision||offline;
    lastSeen=Date.now();offline=false;clockOffset=lastSeen-next.serverTime;
    state=next;joined=true;role=next.self.role;lobbyView=role;viewMode=role==='tv'?'tv':'player';
    profile={name:next.self.name,avatar:next.self.avatar};
    if(role==='tv')tvName=next.self.name;
    selectedGame=Math.max(0,catalog.findIndex(g=>g[0]===next.selectedGame));
    bots=next.bots;hostPlays=next.hostPlays;lobbyActor=selfIndex();
    guideGame=next.guidePage!==null&&gameGuides[next.selectedGame]?next.selectedGame:null;
    guidePage=guideGame?Math.min(next.guidePage,gameGuides[guideGame].length-1):0;
    lobbyVotes=Object.fromEntries(Object.entries(next.votes).map(([id,v])=>[id,Object.fromEntries(next.roster.map((p,i)=>[i,v[p.id]]).filter(([,v])=>v))]));
    lobbyEmotes=Object.fromEntries(next.roster.map((p,i)=>[i,next.reactions[p.id]]).filter(([,v])=>v).map(([i,v])=>[i,{kind:v.kind,at:v.at+clockOffset}]));
    tab='lobby';
    if(redraw){render();clearTimeout(reactionTimer);if(Object.keys(lobbyEmotes).length)reactionTimer=setTimeout(()=>{if(tab==='lobby')renderPartyLobby();},1850);}
    setStatus();
  }
  async function poll(){
    const current=token, epoch=generation;
    if(current&&!busy){
      try{const s=await request('state',undefined,current);if(epoch===generation&&token===current)apply(s);}
      catch(e){if(epoch===generation&&token===current){if(e.status===401){reset();notify('Session expired. Please join again.');}else if(!offline&&Date.now()-lastSeen>1500){offline=true;setStatus();if(state)renderPartyLobby();}}}
    }
    setTimeout(poll,500);
  }
  async function send(type,value,extra={}){
    if(!state||busy||offline)return;
    const current=token,epoch=generation;busy=true;
    try{const result=await request('action',{type,value,...extra},current);if(epoch!==generation||current!==token)return;if(result.left)reset();else apply(result);}
    catch(e){if(epoch!==generation)return;if(e.status===401)reset();notify(e.message);}
    finally{busy=false;}
  }
  partyRoster=()=>state?.roster||[];
  canChoose=()=>!!(state&&role==='host'&&!offline);
  renderJoin=function(){
    originalJoin();
    const note=$('main').querySelector('.notice');if(note)note.textContent='Live local Wi-Fi party. Choose one host, one TV display and a player on each additional device.';
    setStatus();
  };
  joinParty=async function(){
    if(busy)return;captureJoin();const name=String(joinDraft.name||'').trim().slice(0,24);if(!name){notify('Enter a display name first.');return;}
    busy=true;generation++;
    try{const result=await request('join',{role,name,avatar:joinDraft.avatar},'');token=result.token;stash();unlockAudio();apply(result.state);if(role!=='tv')save('profile',profile);window.scrollTo(0,0);}
    catch(e){notify(e.message);}finally{busy=false;}
  };
  changeDevice=()=>send('leave');
  nav=()=>{};
  lobbyPerspective=()=>{};
  selectGame=i=>{if(canChoose())send('game',catalog[(i+catalog.length)%catalog.length][0]);};
  setBotCount=d=>send('bots',bots+d);
  toggleHostPlays=()=>send('hostPlays',!hostPlays);
  openGameGuide=()=>{if(canChoose()&&gameGuides[catalog[selectedGame][0]])send('guide',0);};
  guideMove=d=>{if(canChoose()&&guideGame)send('guide',Math.max(0,Math.min(gameGuides[guideGame].length-1,guidePage+d)));};
  closeGameGuide=()=>send('guide',null);
  castVote=v=>send('vote',v,{game:state?.selectedGame});
  lobbyReact=v=>send('emote',v);
  quickMatch=showSetup=()=>notify('Live Survey Says! gameplay is not connected in this build.');
  idleControls=function(){
    const i=selfIndex(),p=state?.roster[i];if(!p)return '';
    const v=lobbyVotes[state.selectedGame]?.[i]||'undecided';
    return '<section class="panel idlepanel"><div class="row"><div><div class="eyebrow">WAITING ROOM</div><h2>Make some noise!</h2></div><div class="avatarwrap" id="phoneavatar"><div'+avatarStyle(i)+'>'+p.avatar+'</div>'+reactHTML(i)+'</div></div><div class="emotegrid">'+reactions.map(e=>'<button class="chip" onclick="lobbyReact(\''+e+'\')">'+e+'</button>').join('')+'</div><div class="actiongrid">'+Object.entries(avatarActions).map(([k,a])=>'<button class="chip" onclick="lobbyReact(\''+k+'\')">'+a.icon+' '+a.label+'</button>').join('')+'</div>'+(p.contestant?'<label class="label">Fancy this game?</label><div class="votegrid">'+[['yes','👍 Yes'],['undecided','🤔 Undecided'],['no','👎 No']].map(([k,label])=>'<button class="btn '+(v===k?'votemaybe':'secondary')+'" onclick="castVote(\''+k+'\')">'+label+'</button>').join('')+'</div>':'')+'</section>';
  };
  window.lanRemove=id=>send('remove',id);
  renderPartyLobby=function(){
    if(!state){renderJoin();return;}
    const oldVotes=snapshotVotes(),g=catalog[selectedGame],host=role==='host',tv=role==='tv';
    document.body.dataset.lobbyView=role;
    const roster='<section class="panel"><div class="eyebrow">LIVE DEVICES · '+state.screenCount+' TV SCREEN(S)</div><p class="small">'+(state.hostOnline?'Host connected':'Waiting for party host')+'</p>'+state.roster.map(p=>'<div class="row" style="margin:8px 0"><span>'+p.avatar+' '+esc(p.name)+(p.partyHost?' · Host':'')+(p.bot?' · Bot':'')+'</span><span class="small muted">'+(p.online?'Connected':'Reconnecting…')+(!p.online&&host&&!p.partyHost?' <button class="chip" onclick="lanRemove(\''+p.id+'\')">Remove</button>':'')+'</span></div>').join('')+'</section>';
    let stage=guideGame?(role==='player'?'<section class="panel"><h2>How to play</h2><p>Look at the TV · Page '+(guidePage+1)+'</p></section>':guideStage()):role==='player'?'<section class="panel waitingphone"><div class="eyebrow">LIVE · WI-FI PARTY</div><div class="rolesymbol">'+profile.avatar+'</div><h1>You’re in!</h1><p>Selected game</p><div class="currentgame" style="--game-col:'+g[5]+'"><div class="rolesymbol">'+gameSymbol(g)+'</div><h2>'+esc(g[1])+'</h2><p class="muted">Waiting for the host</p></div></section>':partyStage();
    // Browser-local crown history is not shared yet. Do not show inconsistent crowns.
    const controls=host?(guideGame?guideController():'<section class="hostdeck"><div class="eyebrow">HOST CONTROLLER</div><h2>Choose tonight’s game</h2><div class="carouselcontrols"><button class="arrowbtn" onclick="moveGame(-1)">‹</button><div class="carouselcard"><strong>'+esc(g[1])+'</strong></div><button class="arrowbtn" onclick="moveGame(1)">›</button></div><div class="actions"><button class="chip" onclick="gamePicker()">All games</button>'+(gameGuides[g[0]]?'<button class="chip" onclick="openGameGuide()">How to play</button>':'')+'<button class="btn" disabled>Start game · not connected yet</button></div><div class="row"><span>Simulated players: '+bots+'</span><div class="actions"><button class="chip" onclick="setBotCount(-1)" '+(bots===0?'disabled':'')+'>−</button><button class="chip" onclick="setBotCount(1)" '+(state.roster.filter(p=>p.contestant).length>=8?'disabled':'')+'>+</button></div></div><label class="label"><input type="checkbox" '+(hostPlays?'checked':'')+' onchange="toggleHostPlays()"> Party host also plays</label></section>'):'';
    $('main').innerHTML=(offline?'<div class="notice">Connection lost. Reconnecting automatically…</div>':'')+stage+controls+(!tv&&!guideGame?idleControls():'')+roster+'<div class="lobbyfoot"><span class="small muted">LAN networking preview · lobby only</span><button class="chip" onclick="changeDevice()">Leave party</button></div>';
    $('main').querySelectorAll('.champion-crown').forEach(el=>el.remove());
    if(offline)$('main').querySelectorAll('button,input,select').forEach(el=>el.disabled=true);
    animateVotes(oldVotes);
  };
  const originalRender=render;
  render=function(){originalRender();$('nav').innerHTML='';$('previewbar').innerHTML='';setStatus();};
  // Do not use browser-local crown history in a live lobby until shared stats are implemented.
  lobbyCrown=()=> '';
  render();poll();
})();
