/* LAN lobby adapter. Loaded only by server.js; the original offline demo is untouched. */
(() => {
  'use strict';
  // Temporarily disabled: the embedded TV can take over fullscreen and trap the host.
  // Restore only after embedded fullscreen prevention and real pointer tests pass.
  const dualViewEnabled=false;
  if(!dualViewEnabled&&new URLSearchParams(location.search).get('devTV')==='1'){
    document.getElementById('main').innerHTML='<section class="panel"><h2>Dual View temporarily unavailable</h2><p>Use a separate TV display and player controller.</p></section>';
    document.getElementById('nav').innerHTML='';document.getElementById('previewbar').innerHTML='';
    return;
  }
  const originalJoin = renderJoin;
  if(!catalog.some(g=>g[0]==='avalie'))catalog.splice(1,0,['avalie',"Avalie's Adventure",'🌈','Board & Strategy','2–8','#7855b0']);
  gameTaglines.avalie='Five worlds. One magical adventure.';
  if(!catalog.some(g=>g[0]==='dicebluff'))catalog.splice(catalog.length-1,0,['dicebluff','Dice Bluff','🎲','Board & Strategy','2–8','#183e2c']);
  gameTaglines.dicebluff='Know your dice. Read your rivals.';
  gameGuides.dicebluff=[{title:'Roll privately',body:'Choose three, four or five dice. Shake or tap Roll. Only your phone knows your dice.',visual:'<div class="guide-bank">⚁ ⚄ ⚅</div>'},{title:'Raise or Bluff',body:'Raise the quantity, or keep it and raise the face. Ones are wild unless bidding ones. Switching to ones halves quantity rounded up; switching back doubles plus one. Call Bluff to challenge.',visual:'<div class="guide-bank">4 × ⚂ → 4 × ⚃</div>'},{title:'Twists and golden dice',body:'From round three, twists change what you know. Golden Rounds add three communal dice. Inspect two privately. Gold Rush adds a public die and forces a bid on that face.',visual:'<div class="guide-bank">⚄ ⚁ ?</div>'},{title:'Spot On and Last Stand',body:'Exact bids restore one die up to your starting maximum. Only with more than six dice in play and at least four unknown to you. Last Stand locks the face and disables wild ones.',visual:'<div class="guide-bank">SPOT ON!</div>'},{title:'Final Showdown',body:'The final two play without twists, golden dice or Spot On. Last Bloobie standing wins.',visual:'<div class="guide-bank">🎲 VS 🎲</div>'}];
  const diceIdeaBank=catalog.slice();catalog.splice(0,catalog.length,...catalog.filter(g=>['fortunes','avalie','sheep','dicebluff','stupidity'].includes(g[0])));
  if(!catalog.some(g=>g[0]==='stupidity'))catalog.push(['stupidity','Cards of Stupidity','🃏','Cards','3–8','#794494']);
  const obsolete=catalog.findIndex(g=>g[0]==='wrong');if(obsolete>=0)catalog.splice(obsolete,1);
  gameTaglines.stupidity='Adults only · The crudest answer wins.';
  window.sheepLobbyStatsHTML=()=>{const s=state?.sheepStats||{};return '<div class="cos-lobby-stats"><div class="cos-stat-summary"><div><small>TEST GAMES</small><b>'+(s.played||0)+'</b></div><div><small>TOP CASH</small><b>'+esc(s.top||'—')+'</b></div><div><small>PREVIOUS SHEEP</small><b>'+esc(s.sheep?.name||'—')+'</b></div></div></div>';};
  surveyLobbyData=()=>state?.surveyStats||{played:0,players:[],correct:0,cash:0,mode:'demo'};
  const originalStage=partyStage;partyStage=()=>originalStage().replace(['stupidity','avalie','sheep','dicebluff'].includes(catalog[selectedGame][0])?'COMING SOON':'__never__','READY TO PLAY');
  // Shared game library uses the playable catalogue.
  let cosSelected=[],cosKey='',cosStarCard=null,cosDeckState={},joinAddressIndex=0,availableTaken=[];
  const joinAddresses=Array.isArray(window.lanJoinOptions)?window.lanJoinOptions:[];
  const brand=window.pavBrand||{};
  warmLobbyArtwork(!!brand.logo);
  if(brand.logo||brand.icon){const old=document.querySelector('header .brand .logo');if(old){const img=document.createElement('img');img.className=brand.logo?'pav-brand-image':'pav-app-image';img.src=brand.logo?'/Logo/PAPB.png':'/Logo/APP.png';img.alt='Park Ave Play Box';img.onerror=()=>img.replaceWith(old);old.replaceWith(img);}}
  function joinQRCard(){const opt=joinAddresses[joinAddressIndex];return '<aside class="lan-join-card"><strong>JOIN THE PARTY</strong>'+(opt?'<img alt="Scan to join Park Ave Play Box" src="'+esc(opt.image)+'"><span>Scan with your phone camera</span><small>'+esc(opt.url)+'</small>'+(joinAddresses.length>1?'<button class="chip" onclick="lanNextAddress()">Other network '+(joinAddressIndex+1)+' / '+joinAddresses.length+'</button>':''):'<span>No local network address found. Connect the PC to your home network and reload.</span>')+'</aside>'}
  window.lanNextAddress=()=>{if(joinAddresses.length>1){joinAddressIndex=(joinAddressIndex+1)%joinAddresses.length;renderPartyLobby()}};
  const devScreen=new URLSearchParams(location.search).get('devTV')==='1',entry=devScreen?'tv':window.pavEntry||'legacy';const storageKey=devScreen?'pav-lan-dev-tv-session':entry==='tv'?'pav-lan-tv-session':'pav-lan-session';
  let playerProfileKey='';try{playerProfileKey=localStorage.getItem('pav-player-profile-key')||'';}catch{}
  function savePlayerKey(key){playerProfileKey=key||'';try{if(key)localStorage.setItem('pav-player-profile-key',key);else localStorage.removeItem('pav-player-profile-key');}catch{}}
  let nameDraft=null;
  let phonePage='lobby',gloryFilter='all',glorySort='cash',gloryTab='rankings',newsScope='',newsSignature='',newsIndex=0,newsOrder=[],newsAt=0;
  let token='', state=null, busy=false, offline=false, lastSeen=0, generation=0, reactionTimer=null, clockOffset=0, heardMatch='',heardCue=0, lastMatchId='';
  try{token=sessionStorage.getItem(storageKey)||'';}catch{}
  let vibration=true,lastAlert='',voiceAudio=null,voiceUrl=null,voiceEpoch=0,voiceRequest=null;
  try{vibration=localStorage.getItem('pav-turn-vibration')!=='off';lastAlert=sessionStorage.getItem('pav-turn-alert')||'';}catch{}
  function stopLocalVoice(){
    surveyVoiceActive=false;duckMusic();voiceEpoch++;voiceRequest?.abort();voiceRequest=null;
    if(voiceAudio){voiceAudio.pause();voiceAudio=null;}
    if(voiceUrl){URL.revokeObjectURL(voiceUrl);voiceUrl=null;}
  }
  async function speakLocal(cue,m,preview=false){
    if(!preview&&(!game?.settings.voice||game.settings.host==='human'))return;
    stopLocalVoice();window.speechSynthesis?.cancel();
    const epoch=voiceEpoch;
    if(m?.gameId==='fortunes'&&!preview){surveyVoiceActive=true;duckMusic();}
    const sheepDone=()=>{if(m?.gameId==='sheep'&&state?.match?.id===m.id&&state.match.serial===m.serial&&!state.match.paused)cmd('sheepAck');};
    const sheepFallback=()=>{if(m?.gameId!=='sheep'||cue.voice||cue.preparedOnly)return false;try{const u=new SpeechSynthesisUtterance(cue.text);u.lang='en-GB';u.rate=.94;u.onend=()=>{if(epoch===voiceEpoch)sheepDone();};window.speechSynthesis.speak(u);return true;}catch{return false;}};
    const fallback=()=>{
      if(epoch!==voiceEpoch)return;
      surveyVoiceActive=false;duckMusic();
      if(preview){try{const u=new SpeechSynthesisUtterance('Welcome to Park Avenue Play Box! Players, get ready. Let the games begin!');u.lang='en-GB';window.speechSynthesis.speak(u);}catch{}}
      else if(!cue.voice&&!cue.preparedOnly&&state?.match?.id===m.id&&!state.match.paused){if(!sheepFallback())present(cue.text,null);}else if(!preview)console.warn('Prepared presenter clip unavailable; retaining captions.',cue.id);
    };
    if((preview&&!window.lanVoiceAvailable)||(!preview&&(cue.voice||cue.preparedOnly)&&!cue.bank)){if(!preview)reportVoiceEvent(cue,m,'missing');fallback();return;}
    try{
      const abort=new AbortController();voiceRequest=abort;const timer=setTimeout(()=>abort.abort(),1800);
      let response,blob;try{
        response=await fetch('/api/voice?'+(preview?'preview=1':'match='+encodeURIComponent(m.id)+'&cue='+cue.id),{headers:{Authorization:'Bearer '+token},signal:abort.signal,cache:'no-store'});
        if(!response.ok)throw Error('Voice unavailable');blob=await response.blob();
      }finally{clearTimeout(timer);if(voiceRequest===abort)voiceRequest=null;}
      if(epoch!==voiceEpoch||(!preview&&state?.match?.id!==m.id))return;
      voiceUrl=URL.createObjectURL(blob);voiceAudio=new Audio(voiceUrl);voiceAudio.preload='auto';
      voiceAudio.onended=()=>{if(epoch===voiceEpoch){if(voiceUrl)URL.revokeObjectURL(voiceUrl);voiceUrl=null;voiceAudio=null;surveyVoiceActive=false;duckMusic();sheepDone();}};
      if(!state?.match?.paused||preview){await voiceAudio.play();if(!preview)reportVoiceEvent(cue,m,'played');}
    }catch{if(epoch===voiceEpoch){if(!preview)reportVoiceEvent(cue,m,'missing');stopLocalVoice();if(preview)notify('Local voice unavailable; check the voice installation.');else if(!cue.voice&&!cue.preparedOnly&&state?.match?.id===m.id&&!state.match.paused){if(!sheepFallback())present(cue.text,null);}else if(!preview)console.warn('Prepared presenter clip unavailable; retaining captions.',cue.id);}}
  }
  let lobbyAudioKey='',lobbyAudioTimer=null,lobbyGuideTimer=null,lobbySpeech=null,lobbyAudioBlocked=false;
  function cancelLobbyAudio(){
    clearTimeout(lobbyAudioTimer);clearTimeout(lobbyGuideTimer);lobbyAudioTimer=lobbyGuideTimer=null;
    if(lobbySpeech){window.speechSynthesis?.cancel();lobbySpeech=null;}
    stopLocalVoice();if(musicBus&&audioCtx&&musicKey.startsWith('lobby:'))try{musicBus.gain.setTargetAtTime(.07,audioCtx.currentTime,.12)}catch{}
  }
  function refreshLobbyAudio(){
    const s=state,id=s?.selectedGame,guide=s?.setup?.screen==='guide',page=s?.guidePage,world=id==='avalie'&&s?.setup?.screen==='world'?s.setup.world:null;
    const key=!s||s.match||offline||!s.lobbyAudio||!id||s.setup&&!guide&&!world||guide&&s.setup.paused?'':id+':'+(guide?'guide:'+page+':'+s.guideEpoch:world?'world:'+world:'title');
    if(key&& !guide && (lobbyAudioBlocked||!audioCtx||audioCtx.state!=='running'))return;
    if(key===lobbyAudioKey)return;lobbyAudioKey=key;cancelLobbyAudio();if(!key)return;
    const p=guide?gameGuides[id]?.[page]:null;
    const line=guide?'lobby-guide-'+page:world?'lobby-world-'+world:'lobby-title';
    const titleLines={fortunes:'Surveyyyyy says!',avalie:"Avalie’s Adventure! Let the magic begin!",sheep:"Don't be a sheep!",dicebluff:"Dice Bluff! Know your dice. Read your rivals.",stupidity:"Cards of Stupidity. Well, this should be embarrassing."};
    const text=p?p.title+'. '+p.body:world?({classic:'Rainbow Classic',capybara:'Capybara Paradise',demon:'Demon Hunters',duck:'Duck Splash',unicorn:'Pineapple Sponge'}[world]):titleLines[id];if(!text)return;
    const done=()=>{if(key!==lobbyAudioKey)return;surveyVoiceActive=false;duckMusic();clearTimeout(lobbyGuideTimer);if(musicBus&&audioCtx&&musicKey.startsWith('lobby:'))try{musicBus.gain.setTargetAtTime(.07,audioCtx.currentTime,.12)}catch{}if(guide)setupCommand('guideAdvance',{epoch:s.guideEpoch,page});};
    const fallback=()=>{if(key!==lobbyAudioKey)return;surveyVoiceActive=false;duckMusic();if(!guide)return; // Unprepared title clips stay silent rather than using the wrong presenter.
      if(s.setup.voice!==false&&!s.lobbyPrepared&&window.speechSynthesis&&window.SpeechSynthesisUtterance){try{const u=new SpeechSynthesisUtterance(text);lobbySpeech=u;u.lang='en-GB';u.rate=.94;u.onend=done;u.onerror=()=>{};window.speechSynthesis.speak(u);}catch{}}
      lobbyGuideTimer=setTimeout(done,Math.max(6500,text.split(/\s+/).length*430));};
    lobbyAudioTimer=setTimeout(async()=>{
      if(key!==lobbyAudioKey)return;
      if(guide&&s.setup.voice===false){fallback();return;}
      const epoch=voiceEpoch,abort=new AbortController();voiceRequest=abort;
      try{const res=await fetch('/api/lobby-voice?game='+encodeURIComponent(id)+'&line='+encodeURIComponent(line),{headers:{Authorization:'Bearer '+token},signal:abort.signal,cache:'no-store'});if(!res.ok)throw Error('No prepared clip');const blob=await res.blob();if(key!==lobbyAudioKey||epoch!==voiceEpoch)return;
        surveyVoiceActive=true;duckMusic();if(musicBus&&audioCtx&&musicKey.startsWith('lobby:'))musicBus.gain.setTargetAtTime(.018,audioCtx.currentTime,.1);
        voiceUrl=URL.createObjectURL(blob);voiceAudio=new Audio(voiceUrl);voiceAudio.onended=()=>{if(key===lobbyAudioKey){if(voiceUrl)URL.revokeObjectURL(voiceUrl);voiceUrl=null;voiceAudio=null;done();}};voiceAudio.onerror=fallback;await voiceAudio.play();
        if(guide)lobbyGuideTimer=setTimeout(done,Math.max(10000,text.split(/\s+/).length*700));
      }catch(e){if(key===lobbyAudioKey){if(!guide&&e?.name==='NotAllowedError'){lobbyAudioBlocked=true;lobbyAudioKey='';cancelLobbyAudio();paintTVActivation();}else fallback();}}finally{if(voiceRequest===abort)voiceRequest=null;}
    },guide?120:250);
  }
  function alertTurn(m){
    if(role==='tv'||offline||!m.actionWindow||document.visibilityState==='hidden'||m.paused||lastAlert===m.actionWindow)return;
    lastAlert=m.actionWindow;try{sessionStorage.setItem('pav-turn-alert',lastAlert);}catch{}
    if(vibration&&typeof navigator.vibrate==='function')try{navigator.vibrate([90,60,90]);}catch{}
  }
  const vibrationLabel=()=>typeof navigator.vibrate==='function'?'Turn vibration: '+(vibration?'On':'Off'):'Turn vibration unavailable · visual alerts on';
  window.lanVibration=()=>{
    vibration=!vibration;try{localStorage.setItem('pav-turn-vibration',vibration?'on':'off');}catch{}
    if(vibration&&typeof navigator.vibrate==='function')try{navigator.vibrate(80);}catch{}
    notify('Turn vibration '+(vibration?'on':'off'));document.querySelectorAll('[data-vibration]').forEach(b=>b.textContent=vibrationLabel());
  };
  const vibrationButton=()=>'<button class="chip" data-vibration onclick="lanVibration()" '+(typeof navigator.vibrate!=='function'?'disabled':'')+'>'+vibrationLabel()+'</button>';

  const dbStyle=document.createElement('style');dbStyle.textContent=".db-live{background:#10281e;color:#f6ead1;text-align:center;border-radius:16px;padding:12px;max-width:1400px;margin:auto}.db-table{position:relative;aspect-ratio:16/9;isolation:isolate;background:radial-gradient(ellipse at 50% 54%,#24543a 0%,#123b29 59%,#d0a464 60%,#80502c 61%,#41291a 69%,#10251c 70%);background-image:url('/dice-bluff-table.webp'),radial-gradient(ellipse at 50% 54%,#24543a 0%,#123b29 59%,#d0a464 60%,#80502c 61%,#41291a 69%,#10251c 70%);background-size:100% 100%;border-radius:14px;overflow:hidden;max-height:70dvh;margin:auto}.db-table:before{content:\"\";position:absolute;inset:0;pointer-events:none}.db-table.golden:before{background:radial-gradient(ellipse at 50% 46%,#ffd26469,transparent 65%);mix-blend-mode:screen}.db-table.showdown:before{background:radial-gradient(ellipse 27% 43% at 17% 53%,#f4c77e50,transparent),radial-gradient(ellipse 27% 43% at 83% 53%,#f4c77e50,transparent),radial-gradient(ellipse at 50% 56%,transparent 31%,#0008)}.db-centre,.db-seat{position:absolute;transform:translate(-50%,-50%);display:grid;justify-items:center;gap:4px}.db-centre{left:50%;top:53%;width:30%;background:#09271acd;border-radius:14px;padding:8px}.db-centre b{color:#e7c580;font-size:clamp(12px,2vw,28px)}.db-centre strong{font-size:clamp(18px,3vw,46px)}.db-seat{width:19%;color:white;font-size:clamp(10px,1.3vw,18px);filter:drop-shadow(0 2px 3px #0009)}.db-seat svg{width:clamp(28px,5vw,85px);height:auto}.db-seat b,.db-seat small{background:#0b211bdf;padding:2px 5px;border-radius:5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.db-seat.active svg{filter:drop-shadow(0 0 10px #f6cf81)}.db-seat.out{opacity:.4}.db-seat.spot{z-index:2;animation:dbfocus .8s both}@keyframes dbfocus{from{transform:translate(-50%,-50%) scale(.98)}to{transform:translate(-50%,-50%) scale(1.1)}}.db-cup{width:clamp(15px,3vw,40px);height:clamp(13px,2vw,30px);border-radius:3px 3px 9px 9px;background:linear-gradient(110deg,#fff4,transparent,#0005),var(--pc);box-shadow:0 3px 4px #0008}.db-die{display:inline-grid;place-items:center;color:#14241a;background:var(--die);font-size:clamp(22px,3vw,42px);width:1.1em;height:1.1em;line-height:1;border-radius:5px;box-shadow:0 2px 3px #0006}.db-seat .db-die{font-size:clamp(13px,1.7vw,27px)}.db-match{outline:2px solid #fff4b0;box-shadow:0 0 9px #ffd273}.db-hand,.db-host{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:6px;margin:8px 0}.db-phone{max-width:460px;margin:auto}.db-phone h2 svg{width:54px;height:54px;vertical-align:middle}.db-phone .btn{margin:4px;min-height:42px}.db-phone .db-hand .btn{min-width:40px;padding:8px}.db-phone strong{font-size:24px}.db-verdict{border:1px solid #d0a45c;border-radius:12px;padding:10px;margin:10px 0;background:#173c2a}.db-caption{background:#092219;padding:8px;border-radius:8px;font-style:italic}.db-spectators{font-size:12px;color:#a8baaa}.db-live .danger{background:#9a2936}.db-gold{color:#e6c477}@media(max-width:500px){.db-table{aspect-ratio:16/9}.db-centre{padding:3px;gap:1px}.db-centre small{font-size:7px}.db-seat{gap:1px}.db-seat b,.db-seat small{font-size:8px}.db-seat svg{width:28px}.db-phone .db-hand .btn{min-width:35px;margin:1px;padding:5px}.db-live{padding:8px}}@media(prefers-reduced-motion:reduce){.db-seat.spot{animation:none}}";document.head.appendChild(dbStyle);
  const style=document.createElement('style');style.textContent=
    '.pav-ambient-stage{isolation:isolate}.pav-ambient{position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit;opacity:.38;background-image:radial-gradient(circle at 16px 22px,rgba(210,225,255,.65) 0 1px,transparent 2px),radial-gradient(circle at 42px 54px,rgba(220,205,255,.4) 0 1.5px,transparent 2.5px),radial-gradient(ellipse at 30% 40%,rgba(135,160,255,.26),transparent 60%);background-size:91px 103px,137px 151px,130% 130%;animation:pav-drift 35s linear infinite}@keyframes pav-drift{from{background-position:0 0,0 0,0 0}to{background-position:91px -103px,-137px -151px,0 0}}.pav-host-wait{display:block;width:max-content;margin-left:auto;padding:6px 11px;border:1px solid rgba(255,218,135,.45);border-radius:999px;background:#18213be8;color:#ffe2a0;font-size:clamp(12px,1.35vw,20px);font-weight:700}.pav-action-alert{margin:0 0 8px;padding:9px 12px;border-radius:9px;background:#263f69;border:1px solid #79abff;color:white;font-weight:750}.pav-device-settings{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;margin-top:12px}.noanimations .pav-ambient{animation:none;display:none}@media(prefers-reduced-motion:reduce){.pav-ambient{animation:none;display:none}}';
  document.head.appendChild(style);
  function decorateExperience(m){
    if(role==='tv'){
      const stage=$('main').querySelector('.show,.cos-tv-stage');
      if(stage&&m.settings.animations){stage.classList.add('pav-ambient-stage');if(getComputedStyle(stage).position==='static')stage.style.position='relative';const layer=document.createElement('div');layer.className=m.gameId==='fortunes'?'survey-bokeh':'pav-ambient';layer.setAttribute('aria-hidden','true');if(m.gameId==='fortunes'){let seed=0;for(const ch of m.id)seed=(Math.imul(seed,31)+ch.charCodeAt(0))>>>0;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},elapsed=Date.now()/1000;for(let i=0;i<32;i++){const dot=document.createElement('i'),size=4+rand()*25,y=3+rand()*94,duration=28+rand()*40,offset=rand()*duration;dot.style.cssText='--y:'+y+'%;--size:'+size+'px;--duration:'+duration+'s;--delay:-'+((elapsed+offset)%duration)+'s;--alpha:'+(0.08+rand()*.19)+';--blur:'+(1+rand()*5)+'px;--drift:'+(-35+rand()*70)+'px';layer.append(dot);}}stage.prepend(layer);}
      const status=$('main').querySelector('.survey-tv-status,.cos-tv-status');if(stage&&status&&m.gameId==='fortunes')stage.append(status);
      if(stage&&m.gameId==='fortunes'){const b=document.createElement('button');b.className='chip pav-tv-fullscreen';b.setAttribute('aria-label','Toggle full screen');b.innerHTML=fullScreenIcon();b.onclick=togglePhoneFullscreen;stage.append(b);syncPhoneFullscreen();}
      if(status&&m.waitingForHost&&!offline){const label=document.createElement('span');label.className='pav-host-wait';label.textContent='Waiting for Host';status.prepend(label);}
    }else{
      if(m.action&&!offline&&!['fortunes','stupidity'].includes(m.gameId)){const label=document.createElement('div');label.className='pav-action-alert';label.textContent=m.action;label.setAttribute('role','status');$('main').prepend(label);}
      // Vibration stays enabled and configurable from the party menu, not the playing surface.
    }
  }
  const stash=()=>{try{if(token)sessionStorage.setItem(storageKey,token);else sessionStorage.removeItem(storageKey);}catch{}};
  const selfIndex=()=>state?.roster.findIndex(p=>p.id===state.self.id)??-1;
  const setStatus=()=>{$('status').textContent=offline?'● CONNECTION LOST':state?'● '+state.roster.filter(p=>p.contestant&&p.online).length+' CONNECTED':'● LAN PARTY';};
  function joinStatus(message='',pending=false){const panel=$('main')?.querySelector('.joinpanel');if(!panel)return;let status=panel.querySelector('[data-join-status]');if(!status){status=document.createElement('p');status.dataset.joinStatus='';status.setAttribute('role','status');status.style.cssText='margin:12px 0 0;line-height:1.4;overflow-wrap:anywhere';panel.append(status);}status.textContent=message;status.hidden=!message;const button=panel.querySelector('.joinbtn');if(button){button.disabled=pending;button.setAttribute('aria-busy',String(pending));}}
  async function request(path,data,t=token){
    // AbortSignal.timeout is not present in some mobile browsers/webviews.
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),path==='join'?10000:5000);
    try{
      const response=await fetch('/api/'+path,{method:data===undefined?'GET':'POST',headers:{...(t?{Authorization:'Bearer '+t}:{}),...(data===undefined?{}:{'Content-Type':'application/json'})},...(data===undefined?{}:{body:JSON.stringify(data)}),cache:'no-store',signal:controller.signal});
      const body=await response.json();
      if(!response.ok)throw Object.assign(new Error(body.error||'Request failed'),{status:response.status,maintenance:!!body.maintenance});
      return body;
    }catch(e){if(controller.signal.aborted)throw new Error('The server did not respond. Check your phone is on the same Wi-Fi, then try again.');throw e;}finally{clearTimeout(timer);}
  }
  let updating=false;
  function showMaintenance(){
    if(updating)return;updating=true;offline=true;stopLocalVoice();window.speechSynthesis?.cancel();stopMusic();closeModal();
    const layer=document.createElement('div');layer.id='pav-maintenance';layer.setAttribute('role','status');layer.style.cssText='position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:radial-gradient(ellipse at top,#3b285e,#111426 75%);color:#fff;text-align:center;padding:24px';
    layer.innerHTML='<div style="width:min(520px,95vw)">'+(brand.logo?'<img src="/Logo/PAPB.png" alt="Park Ave Play Box" style="width:min(220px,50vw);height:auto">':'<h2>PARK AVE PLAY BOX</h2>')+'<div style="display:flex;justify-content:center;gap:10px;margin:20px 0">'+PAPBAvatar.palette.slice(0,4).map(c=>PAPBAvatar.render(c)).join('')+'</div><h1>A little upgrade is underway...</h1><p style="margin:16px 0;color:#d4c9ed">Stay connected. We will bring you back automatically.</p><p class="small">Waiting for Play Box to restart</p></div>';
    document.body.append(layer);setStatus();
  }
  function reset(){
    document.querySelector('.pav-shared-pause')?.remove();document.querySelector('.pav-audio-report')?.remove();window.lanCloseDual?.();phonePage='lobby';document.querySelector('.pav-game-menu')?.remove();nameDraft=null;setupEditing=false;unmountPhoneSettings();lobbyAudioKey='';cancelLobbyAudio();stopLocalVoice();window.speechSynthesis?.cancel();generation++;token='';stash();state=null;game=null;lastMatchId='';joined=false;offline=false;lobbyEmotes={};lobbyVotes={};guideGame=null;guidePage=0;clearTimeout(reactionTimer);joinDraft={...profile};tab='join';stopMusic();render();setStatus();
  }
  const lobbyKey=s=>{if(!s)return '';const {revision,serverTime,reactions,match,...rest}=s;return JSON.stringify(rest);};
  function paintLobbyReactions(previous,next,force=false){
    const before=previous?.reactions||{},after=next.reactions||{};
    next.roster.forEach((p,i)=>{const a=before[p.id],b=after[p.id];if(force||a?.at!==b?.at||a?.kind!==b?.kind)refreshLobbyEmote(i);});
    clearTimeout(reactionTimer);
    const active=Object.entries(lobbyEmotes);
    if(active.length)reactionTimer=setTimeout(()=>{if(tab!=='lobby')return;for(const [i,e] of Object.entries(lobbyEmotes)){if(Date.now()-e.at>=1800){delete lobbyEmotes[i];refreshLobbyEmote(Number(i));}}},Math.max(20,1805-Math.min(...active.map(([,e])=>Date.now()-e.at))));
  }
  // Preserve live presentation nodes on reaction-only and unrelated room updates.
  function patchUnchangedMatch(m,previous){if(!previous||m.id!==previous.id||!['fortunes','stupidity','sheep'].includes(m.gameId))return false;for(const key of ['phase','serial','round','finaleIndex','mainScreen','paused','action','actionWindow','waitingForHost','playerIndex','team','teamsRevealed','done','presentationScene','personalCash'])if(m[key]!==previous[key])return false;if(JSON.stringify(m.settings)!==JSON.stringify(previous.settings)||JSON.stringify(m.teamColours)!==JSON.stringify(previous.teamColours))return false;if(m.html===previous.html)return true;if(m.gameId==='fortunes'&&m.mainScreen&&m.presentationScene==='prizeSpin'&&previous.presentationScene==='prizeSpin'&&$('main').querySelector('.ss-bonus-rotor.is-spinning'))return true;if(m.gameId==='stupidity'){const t=html=>{const el=document.createElement('template');el.innerHTML=html;el.content.querySelectorAll('[data-clock]').forEach(x=>x.textContent='');return el.innerHTML};if(t(m.html)===t(previous.html))return true;const root=$('main'),next=document.createElement('template');next.innerHTML=m.html;if(m.phase==='result'&&m.mainScreen){const current=root.querySelector('.cos-results'),incoming=next.content.querySelector('.cos-results');if(current&&incoming&&current.outerHTML===incoming.outerHTML){const old=root.querySelector('.cos-tv-stage'),fresh=next.content.querySelector('.cos-tv-stage');if(old&&fresh){const a=[...old.children],b=[...fresh.children];if(a.length===b.length&&a.every((x,i)=>x===current||x.outerHTML===b[i].outerHTML||x.classList.contains('cos-vote-clock')&&b[i].classList.contains('cos-vote-clock')||x.tagName==='P'&&b[i].tagName==='P'&&x.textContent.startsWith('Refreshing hands'))){for(let i=0;i<a.length;i++)if(a[i].tagName==='P'&&a[i].textContent.startsWith('Refreshing hands'))a[i].textContent=b[i].textContent;return true}}}}return false;}if(m.gameId!=='fortunes')return false;
    const parse=html=>{const t=document.createElement('template');t.innerHTML=html;const avatars=[...t.content.querySelectorAll('[data-game-avatar]')].map(el=>({id:el.dataset.gameAvatar,html:el.innerHTML}));t.content.querySelectorAll('[data-game-avatar]').forEach(el=>el.replaceChildren());t.content.querySelectorAll('[data-clock]').forEach(el=>el.textContent='');return {html:t.innerHTML,avatars};};const before=parse(previous.html),after=parse(m.html);if(before.html!==after.html)return false;for(const a of after.avatars){if(before.avatars.find(x=>x.id===a.id)?.html===a.html)continue;for(const el of $('main').querySelectorAll('[data-game-avatar]'))if(el.dataset.gameAvatar===a.id)el.innerHTML=a.html;}return true;
  }
  function apply(next){
    if(updating||(next.handover&&state&&next.handover!==state.handover)){location.reload();return;}
    if(state&&next.revision<state.revision)return;
    const wasOffline=offline,redraw=!state||next.revision!==state.revision||offline;
    const previousState=state,priorMatch=state?.match,priorRole=state?.self.role;
    lastSeen=Date.now();offline=false;clockOffset=lastSeen-next.serverTime;
    if(!state&&next.restoreNotice)notify(next.restoreNotice);
    state=next;if(role==='host'&&next.pauseRequest&&next.pauseRequest.at!==previousState?.pauseRequest?.at)notify(next.pauseRequest.name+' requests a pause. Open Party management.');if(next.match?.gameId!=='avalie'||next.match?.settings?.board!=='demon'||next.match?.paused||!next.match?.settings?.sound||priorMatch?.gate?.seq!==next.match?.gate?.seq)stopDemonAudio();joined=true;role=next.self.role;syncAdventureOrientation(next.match);window.pavLobbyAudible=role==='tv'||role==='host'&&next.screenCount===0;lobbyView=role;viewMode=role==='tv'?'tv':'player';
    if(role==='tv'&&!previousState){unlockAudio();if(!devScreen&&document.documentElement.requestFullscreen&&!document.fullscreenElement)try{document.documentElement.requestFullscreen().catch(()=>{});}catch{}}
    paintTVActivation();
    if(next.match)phonePage='lobby';else document.querySelector('.pav-game-menu')?.remove();
    if(priorRole&&priorRole!==role)phonePage='lobby';
    if(next.match&&lobbyAudioKey){lobbyAudioKey='';cancelLobbyAudio();}
    if(setupEditing&&(!next.setup||role!=='host'||next.selectedGame!==setupDraftGame)){setupEditing=false;unmountPhoneSettings();rawCloseModal();}
    if(priorRole&&priorRole!==role){closeModal();notify(role==='host'?'You are now the party host.':'Party host transferred.');}
    profile={name:next.self.name,avatar:next.self.avatar};if(role!=='tv'){save('profile',profile);if(next.self.profileKey&&next.self.profileKey!==playerProfileKey)savePlayerKey(next.self.profileKey);}
    if(role==='tv')tvName=next.self.name;
    selectedGame=catalog.findIndex(g=>g[0]===next.selectedGame);
    bots=next.bots;hostPlays=next.hostPlays;lobbyActor=selfIndex();
    guideGame=next.guidePage!==null&&gameGuides[next.selectedGame]?next.selectedGame:null;
    guidePage=guideGame?Math.min(next.guidePage,gameGuides[guideGame].length-1):0;
    lobbyVotes=Object.fromEntries(Object.entries(next.votes).map(([id,v])=>[id,Object.fromEntries(next.roster.map((p,i)=>[i,v[p.id]]).filter(([,v])=>v))]));
    lobbyEmotes=Object.fromEntries(next.roster.map((p,i)=>[i,next.reactions[p.id]]).filter(([,v])=>v).map(([i,v])=>[i,{kind:v.kind,at:v.at+clockOffset}]));
    if(next.match){
      const m=next.match, entering=lastMatchId!==m.id;lastMatchId=m.id;
      if(next.winner?.shown){if(redraw||entering||!previousState?.winner?.shown||priorRole!==role)drawSharedWinner(m,next.winner);syncWakeLock();setStatus();return;}
      if(m.gameId==='dicebluff'){tab='game';game={gameId:'dicebluff',phase:m.phase,settings:{...m.settings},paused:m.paused,done:m.done};viewMode=m.mainScreen?'tv':'player';if(entering){closeModal();dbDraftKey='';stopLocalVoice();window.speechSynthesis?.cancel();}if(redraw||entering||priorMatch?.mainScreen!==m.mainScreen){drawDiceBluff(m);offerFinalResults();}syncSharedPause(m);alertTurn(m);syncWakeLock();stopMusic();setStatus();const audible=role==='tv'||role==='host'&&next.screenCount===0;if(heardMatch!==m.id){heardMatch=m.id;heardCue=0;}if(m.paused&&!priorMatch?.paused){stopLocalVoice();window.speechSynthesis?.cancel();}if(audible&&!m.paused&&m.settings.voice){const cue=m.cues.filter(x=>x.id>heardCue&&x.speak).at(-1);if(cue){if(cue.bank)speakLocal(cue,m);else if(!cue.voice){try{window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(cue.text);u.lang='en-GB';window.speechSynthesis.speak(u);}catch{}}}}heardCue=Math.max(heardCue,m.cueSeq||0);return;}
      if(m.gameId==='avalie'){tab='game';game={gameId:'avalie',phase:m.phase,settings:{...m.settings,music:m.mainScreen&&m.settings.music},done:m.done,paused:!!m.paused,adventureMoving:m.gate?.kind==='action'};viewMode=m.mainScreen?'tv':'player';if(entering)closeModal();drawAdventure(m);syncSharedPause(m);alertTurn(m);syncWakeLock();syncMusic();duckMusic();setStatus();return;}
      tab='game';playerIndex=m.playerIndex;viewMode=m.mainScreen?'tv':'player';
      game={gameId:m.gameId||'fortunes',paused:!!m.paused,settings:{...m.settings},phase:m.phase,done:m.done,finaleMusic:m.gameId==='fortunes'&&m.finaleIndex>=0,deadline:m.deadline+clockOffset,presentation:m.presentationScene?{scene:m.presentationScene}:null};
      // Only the main TV speaks when it is present; otherwise the host device does.
      const audible=role==='tv'||(role==='host'&&next.screenCount===0);
      if(!audible){game.settings.sound=false;game.settings.voice=false;game.settings.music=false;}if(m.paused&&!priorMatch?.paused){if(m.gameId==='fortunes'){voiceAudio?.pause();window.speechSynthesis?.pause();syncMusic();}else{stopLocalVoice();window.speechSynthesis?.cancel();}}if(m.gameId==='fortunes'&&!m.paused&&priorMatch?.paused&&audible){voiceAudio?.play().catch(()=>{});window.speechSynthesis?.resume();}
      if(heardMatch!==m.id){heardMatch=m.id;heardCue=m.phase==='intro'&&m.gameId!=='sheep'?m.cueSeq:Math.max(0,m.cueSeq-1);}
      if(audible&&!m.paused){if(m.gameId==='fortunes'&&m.phase==='steal'&&priorMatch?.phase!=='steal')tone('stealTension');const fresh=m.cues.filter(c=>c.id>heardCue),lastSpeech=fresh.filter(c=>c.speak&&c.text).at(-1);const stop=fresh.filter(x=>x.kind==='stopSpeech').at(-1);if(stop){stopLocalVoice();window.speechSynthesis?.cancel();}for(const cue of fresh)if(cue.kind&&cue.kind!=='stopSpeech'&&(!stop||cue.id>stop.id))tone(cue.kind);if(lastSpeech&&(!stop||lastSpeech.id>stop.id))speakLocal(lastSpeech,m);heardCue=Math.max(heardCue,m.cueSeq||0);}
      else if(!audible)heardCue=m.cueSeq||heardCue;
      const keepHolding=priorRole===role&&!wasOffline&&['stupidity','fortunes'].includes(m.gameId)&&m.phase==='loading'&&priorMatch?.id===m.id&&priorMatch.phase==='loading'&&priorMatch.mainScreen===m.mainScreen&&$('main').querySelector(m.gameId==='stupidity'?'[data-cos-holding-message]':'[data-survey-holding-message]');
      if((redraw||entering)&&!keepHolding){if(entering)closeModal();if(entering||wasOffline||priorRole!==role||!patchUnchangedMatch(m,priorMatch)){drawMatch(m,priorMatch);offerFinalResults();}}
      syncSharedPause(m);syncAnswerReactions(m);alertTurn(m);syncWakeLock();syncMusic();duckMusic();setStatus();return;
    }
    document.querySelector('.pav-shared-pause')?.remove();
    if(game){document.querySelector('.pav-audio-report')?.remove();delete document.body.dataset.surveyTeam;stopLocalVoice();game=null;stopMusic();window.speechSynthesis?.cancel();syncWakeLock();document.body.classList.remove('noanimations');}
    lastMatchId='';tab='lobby';
    if(!previousState||priorMatch||wasOffline||lobbyKey(previousState)!==lobbyKey(next)){render();paintLobbyReactions(previousState,next,true);}else paintLobbyReactions(previousState,next);
    setStatus();syncMusic();duckMusic();refreshLobbyAudio();paintTVActivation();
  }
  let resumeTried=false;
  async function resumeAdventure(){if(resumeTried||entry==='tv'||!playerProfileKey||!profile.name||busy)return;resumeTried=true;busy=true;joinStatus('Checking your saved player…',true);try{const result=await request('join',{role:'player',name:profile.name,profileKey:playerProfileKey,resumeOnly:true},'');token=result.token;stash();apply(result.state);}catch(e){if(!e.status){console.warn('Player recovery failed',e);joinStatus('Could not recover automatically. Tap Join to try again.');}else joinStatus();}finally{busy=false;const b=$('main')?.querySelector('.joinbtn');if(b){b.disabled=false;b.setAttribute('aria-busy','false');}}}
  async function poll(){
    const current=token, epoch=generation;
    if(current&&!busy){
      if(!state)joinStatus('Reconnecting to the party…',true);
      try{const s=await request('state',undefined,current);if(epoch===generation&&token===current)apply(s);}
      catch(e){if(epoch===generation&&token===current){if(e.maintenance){showMaintenance();}else if(e.status===401){if(updating){location.reload();return;}reset();resumeTried=false;notify('Session expired. Recovering your player if possible.');}else if(!state){joinStatus('Could not reconnect. Check Wi-Fi and reload this page, or tap Join to retry.',false);console.warn('Initial connection failed',e);}else if(!offline&&Date.now()-lastSeen>1500){offline=true;setStatus();if(state){if(state.match?.gameId==='dicebluff')drawDiceBluff(state.match);else if(state.match?.gameId==='avalie')drawAdventure(state.match);else if(state.match)drawMatch(state.match,state.match);else renderPartyLobby();}}}}
    }
    if(!current&&!busy){await resumeAdventure();if(!token)try{const a=await request('avatar-colours',undefined,'');availableTaken=a.taken||[];paintJoinColours();}catch{}}
    setTimeout(poll,state?.match?180:500);
  }
  let adventureProgressQueue=null,adventureProgressRunning=false;
  function queueAdventureProgress(command){const q=adventureProgressQueue;if(q&&q.match===command.match&&q.type===command.type&&q.revision===command.revision&&['adventureRub','adventureScratch'].includes(command.type)){if(command.type==='adventureRub')q.progress=Math.max(q.progress,command.progress);else q.cells=[...new Set([...q.cells,...command.cells])]}else adventureProgressQueue={...command};void flushAdventureProgress()}
  async function flushAdventureProgress(){if(adventureProgressRunning||busy||offline||!adventureProgressQueue)return;const q=adventureProgressQueue;adventureProgressQueue=null;const m=state?.match;if(m?.id!==q.match)return;if(q.type==='adventurePresentation'||q.type==='adventureAck'||q.type==='adventureAssetsReady'){if(!m.mainScreen||m.gate?.seq!==q.seq||q.type==='adventurePresentation'&&m.gate.kind!=='action')return}else if(m.adventure?.revision!==q.revision||m.gate||m.paused||!m.actionWindow)return;adventureProgressRunning=true;try{await send('matchCommand',q)}finally{adventureProgressRunning=false;if(adventureProgressQueue)void flushAdventureProgress()}}
  async function send(type,value,extra={}){
    if(!state||busy||offline)return false;
    const current=token,epoch=generation;busy=true;paintGuessPending();
    try{const result=await request('action',{type,value,...extra},current);if(epoch!==generation||current!==token)return false;if(result.left){resumeTried=true;reset();}else apply(result);return true;}
    catch(e){if(epoch!==generation)return false;if(e.maintenance){showMaintenance();return false;}if(e.status===401)reset();notify(e.message);return false;}
    finally{busy=false;paintGuessPending();if(adventureProgressQueue&&!adventureProgressRunning)void flushAdventureProgress();}
  }
  partyRoster=()=>state?.roster||[];
  canChoose=()=>!!(state&&role==='host'&&!offline);
  function paintJoinColours(){
    if(state)return;
    const used=new Set(availableTaken);
    let picked=PAPBAvatar.colourId(joinDraft.avatar);
    if(used.has(picked))picked=PAPBAvatar.palette.find(c=>!used.has(c))||picked;
    joinDraft.avatar=picked;
    document.querySelectorAll('[data-avatar-colour]').forEach(b=>{const id=b.dataset.avatarColour;b.disabled=used.has(id);b.classList.toggle('active',id===picked);b.title=b.disabled?'Colour taken':id.replace('colour:','');});
  }
  renderJoin=function(){
    if(entry==='tv')role='tv';else if(entry==='player'||role!=='tv')role='player';
    joinDraft.avatar=PAPBAvatar.colourId(joinDraft.avatar);originalJoin();paintJoinColours();
    const legacy=$('main').querySelector('.rolecard[onclick="selectRole(\'host\')"]');if(legacy)legacy.remove();
    const grid=$('main').querySelector('.rolegrid');if(grid)grid.style.gridTemplateColumns='repeat(2,minmax(0,1fr))';
    const note=$('main').querySelector('.notice');if(note)note.textContent=entry==='tv'?'Shared TV display · players join by scanning the QR code.':entry==='player'?'Enter your name to join. You can choose your Bloobie later.':'Choose Player or TV display. The first player automatically becomes party host.';
    if(entry!=='legacy'){grid?.remove();$('main').querySelector('.joinpanel h2').textContent=entry==='tv'?'Connect TV':'Join as a player';$('main').querySelector('.joinhero p').textContent=entry==='tv'?'Your shared game display.':'Your phone is your personal controller.';}
    if(role!=='tv'){const colour=$('main').querySelector('[data-avatar-colour]')?.parentElement;if(colour){colour.previousElementSibling?.remove();colour.remove();}}
    setStatus();
  };
  window.forgetPlayerProfile=()=>{savePlayerKey('');const field=$('joinProfileKey');if(field)field.value='';notify('Saved player profile cleared on this device.');};
  joinParty=async function(){
    if(busy)return;captureJoin();const name=String(joinDraft.name||'').trim().slice(0,24);if(!name){notify('Enter a display name first.');return;}
    busy=true;generation++;resumeTried=true;joinStatus('Joining the party…',true);unlockAudio();
    try{const result=await request('join',{role:entry==='tv'?'tv':entry==='player'?'player':role==='tv'?'tv':'player',name,avatar:joinDraft.avatar,...(role!=='tv'?{simpleJoin:true,profileKey:name.toLowerCase()===String(profile.name||'').trim().toLowerCase()?playerProfileKey||undefined:undefined}:{})},'');token=result.token;stash();unlockAudio();apply(result.state);if(role!=='tv')save('profile',profile);window.scrollTo(0,0);}
    catch(e){console.warn('Join failed',e);joinStatus(e.message||'Could not join. Please try again.');notify(e.message);try{availableTaken=(await request('avatar-colours',undefined,'')).taken||[];paintJoinColours();}catch{}}finally{busy=false;const b=$('main')?.querySelector('.joinbtn');if(b){b.disabled=false;b.setAttribute('aria-busy','false');}}
  };
  changeDevice=()=>send('leave');
  nav=()=>{};
  lobbyPerspective=()=>{};
  selectGame=i=>{if(canChoose())send('game',catalog[(i+catalog.length)%catalog.length][0]);};
  returnGameLibrary=()=>{if(canChoose()){closeModal();send('game',null);}};
  setBotCount=d=>send('bots',bots+d);
  toggleHostPlays=()=>send('hostPlays',!hostPlays);
  openGameGuide=()=>{if(canChoose()&&gameGuides[catalog[selectedGame][0]])setupCommand('guide',0);};
  guideMove=d=>{if(canChoose()&&guideGame)setupCommand('guide',Math.max(0,Math.min(gameGuides[guideGame].length-1,guidePage+d)));};
  closeGameGuide=()=>setupCommand('guide',null);
  window.toggleGuidePause=()=>setupCommand('guidePause',!state?.setup?.paused);
  castVote=v=>send('vote',v,{game:state?.selectedGame});
  lobbyReact=v=>send('emote',v);
  function buildSettingsDialog(){
    if(!canChoose()||state.match)return;
    if(state.selectedGame==='dicebluff'){modal('<h2>Dice Bluff</h2><label class="label">Starting dice</label><select id="dbStartDice" class="field"><option value="3">3 · Quick</option><option value="4">4 · Standard</option><option value="5" selected>5 · Full</option></select>'+['twists','golden','exact','voice','subtitles','animations','sound'].map(k=>'<label class="label"><input type="checkbox" id="dbOpt-'+k+'" checked> '+({twists:'Twist cards',golden:'Golden Rounds',exact:'Spot On'}[k]||k)+'</label>').join('')+'<label class="label"><input id="dbFamily" type="checkbox" '+(state.bots?'disabled':'checked')+'> Count in family records (no bots)</label><button class="btn" onclick="lanDiceLaunch()">Start game</button>');return;}
    if(state.selectedGame==='sheep'){modal('<h2>Don’t Be a Sheep!</h2><label class="label">Answer time</label><select id="lanSheepTime" class="field">'+[10,15,20,30,45,60].map(n=>'<option '+(n===20?'selected':'')+'>'+n+'</option>').join('')+'</select>'+['voice','music','sound','subtitles','animations'].map(k=>'<label class="label"><input type="checkbox" id="sheep-opt-'+k+'" checked> '+k+'</label>').join('')+'<p class="small muted">Ten rounds. Demo/test records only until the private pack is installed.</p><button class="btn" onclick="lanSheepLaunch()">Start game</button>');return;}
    if(state.selectedGame==='avalie'){modal('<h2>Avalie’s Adventure</h2><label class="label"><input id="avTreats" type="checkbox" checked> Real-life treats</label><label class="label"><input id="avExact" type="checkbox"> Exact finish</label><label class="label">End of race<select id="avEndMode"><option value="last" selected>End when one player remains</option><option value="first">First to win ends the game</option></select></label><label class="label"><input id="avRainbows" type="checkbox" checked> Rainbow cards</label><label class="label"><input id="avPranks" type="checkbox" checked> Pranks</label><label class="label"><input id="avTreasureShow" type="checkbox" checked> Treasure or Trouble: show card details (Pineapple Sponge)</label><label class="label"><input id="avFamily" type="checkbox" '+(state.bots?'disabled':'')+'> Count in family records (no bots)</label><button class="btn" onclick="lanAdventureLaunch()">Choose world</button>');return;}
    if(state.selectedGame==='stupidity'){modal('<div class="eyebrow">18+ ONLY · PRIVATE HANDS</div><h2>Cards of Stupidity</h2><label class="label">Pack</label><select id="cosPack" class="field"><option value="general" selected>Crude General · 18+</option><option value="christmas">Crude Christmas · 18+</option><option value="mixed">Crude Mix · Both packs</option></select><label class="label"><input type="checkbox" id="cosAdult"> I confirm all players are aged 18 or over</label><label class="label"><input type="checkbox" id="cosFamily" '+(state.bots?'disabled':'')+'> Count this match in family records (no bots)</label><p class="small muted">Bot matches and unchecked games use separate test statistics.</p><label class="label">Victory condition</label><select id="cosMode" class="field" onchange="cosLimits()"><option value="rounds">Most cash after X rounds</option><option value="target">First to cash target</option></select><label class="label">Target</label><select id="cosLimit" class="field"><option>5</option><option selected>10</option><option>15</option><option>20</option></select><p class="notice">Your hand: 4 white phrase cards + 2 red character cards + 2 green item cards. All colours can fill any blank. 60 seconds to answer, 30 seconds to trade.</p><label class="label"><input type="checkbox" id="cosAuthors" checked> Reveal losing players after voting</label><p class="small muted">£100 per round, split between tied winners. A clean sweep earns £50 extra. Each player has 3 secret stars that double their winning cash, including the clean-sweep bonus. All money is fictional.</p><label class="label"><input type="checkbox" id="cosSound" checked> Sound effects</label><label class="label"><input type="checkbox" id="cosMusic" checked> Theme music</label><label class="label"><input type="checkbox" id="cosVoice" checked> Read questions, reveals and results aloud</label><label class="label"><input type="checkbox" id="cosSubtitles" checked> Presenter captions</label><label class="label"><input type="checkbox" id="cosAnimations" checked> Animations</label><p class="small muted">Automatic show · 20-second voting · no dedicated presenter required.</p><p class="small muted">Adults only. Both packs contain very strong language, sexual references, gross-out jokes and dark comedy. Double blanks are included.</p><button class="btn" onclick="cosLaunch()">Start game</button>');return;}
    const ps=state.roster.filter(p=>p.contestant&&p.online);

    const presenters=state.roster.filter(p=>!p.bot&&p.online);
    modal('<div class="eyebrow">LIVE MATCH SETUP</div><h2>Survey Says!</h2><label class="label">Question pack</label><select class="field" id="lanSurveyPack">'+(state.surveyPacks||[{id:'demo',label:'Demo'}]).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.label)+(p.id==='demo'?'':' · '+p.main+' main / '+p.finale+' The Golden Five')+'</option>').join('')+'</select><p class="small muted">Demo questions can repeat. Private packs stay on the laptop server.</p><label class="label">Game length</label><select class="field" id="lanLength"><option value="quick">Quick · 3 rounds</option><option value="standard" selected>Standard · 5 rounds</option><option value="extended">Extended · 7 rounds</option></select><label class="label">Presenter</label><select class="field" id="lanPresenter"><option value="">Auto</option><option value="control">Auto with Host Control</option><option value="silent">No Host (voices off)</option></select><label class="label">Answer approval (human presenter only)</label><select class="field" id="lanApproval"><option value="review">Review unmatched answers</option><option value="auto">Automatic matching</option><option value="manual">Approve all answers</option></select><label class="label">Team allocation</label><select class="field" id="lanTeams"><option value="random">Random</option><option value="players">Pick own</option></select>'+ps.map((p,i)=>'<div class="row"><span>'+esc(p.name)+'</span><select class="field" style="width:110px" id="lanTeam-'+p.id+'"><option value="0" '+(i%2===0?'selected':'')+'>Purple</option><option value="1" '+(i%2===1?'selected':'')+'>Yellow</option></select></div>').join('')+'<label class="label">Answer time</label><select class="field" id="lanSeconds"><option>20</option><option selected>30</option><option>45</option><option>60</option></select>'+['pacing','sound','music','voice','finale','subtitles','animations','backgroundMusic','keepAwake'].map(k=>'<label class="label"><input type="checkbox" id="lan-'+k+'" '+(k!=='duel'?'checked':'')+'> '+k+'</label>').join('')+'<div class="actions"><button class="btn" onclick="lanLaunch()">Start match</button><button class="chip" onclick="closeModal()">Cancel</button></div>');
  }
  let settingFocus=0;let setupEditing=false,setupGroup='Overview',setupDraft=null,setupDraftGame=null,setupPreviewTimer=null,setupLaunching=false;
  const rawCloseModal=closeModal;
  const fieldGroup=id=>/^(lanLength|lanSurveyPack|lan-finale|lan-duel|cosPack|cosMode|cosLimit|avBoard|avEndMode|dbStartDice)$/.test(id)?'Format':/^(lanPresenter|lanApproval|lanTeams|lanTeam-)/.test(id)?'Players':/^(lanSeconds|lan-pacing|lanSheepTime)$/.test(id)?'Timers':/(voice|music|sound|subtitles|animations)/i.test(id)?'Presentation':'Advanced';
  const fieldLabel={lanSurveyPack:'Question pack',lanLength:'Game length','lan-finale':'The Golden Five','lan-duel':'Final duel',lanPresenter:'Presenter',lanApproval:'Answer approval',lanTeams:'Teams',lanSeconds:'Time to answer','lan-pacing':'Automatic pacing',lanSheepTime:'Time to answer',cosPack:'Card pack',cosMode:'Victory condition',cosLimit:'Target',cosAdult:'Adults confirmed',cosFamily:'Family records',cosAuthors:'Reveal authors',avBoard:'World',avTreats:'Treats',avExact:'Exact finish',avEndMode:'End of race',avRainbows:'Rainbow cards',avPranks:'Pranks',avGuide:'Opening guide',avTreasureShow:'Treasure card details',avFamily:'Family records',avVoice:'Presenter voice',avSound:'Sound effects',avSubtitles:'Subtitles',dbStartDice:'Starting dice',dbFamily:'Family records'};
  function fieldName(el){if(fieldLabel[el.id])return fieldLabel[el.id];if(el.id.startsWith('lanTeam-'))return 'Team · '+(state.roster.find(p=>p.id===el.id.slice(8))?.name||'Player');const raw=el.id.replace(/^(lan-|cos|sheep-opt-|av|dbOpt-)/,'');return raw.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());}
  function captureSettings(){
    const fields={},rows=[];let voice=true;
    for(const el of $('dialog').querySelectorAll('input[type=checkbox][id],select[id]')){
      const value=el.type==='checkbox'?el.checked:el.value;
      fields[el.id]=value;
      let label=fieldName(el),display=el.type==='checkbox'?(value?'On':'Off'):(el.selectedOptions[0]?.textContent||value);
      if(['lanSeconds','lanSheepTime'].includes(el.id))display=value+' seconds';
      if(/voice$/i.test(el.id))voice=!!value;
      rows.push({group:fieldGroup(el.id),label,value:String(display).slice(0,160)});
    }
    setupDraft={fields,rows,voice};setupDraftGame=state.selectedGame;
    return setupDraft;
  }
  function restoreSettings(fields){for(const [id,v] of Object.entries(fields||{})){const el=$(id);if(!el)continue;if(el.type==='checkbox'){if(!el.disabled)el.checked=!!v;}else if(id==='lanSeconds')el.value=String(surveyAnswerSeconds(v));else if([...el.options].some(o=>o.value===String(v)))el.value=v;if(id==='cosMode')cosLimits();}}
  function savedSetup(){try{const fields=JSON.parse(localStorage.getItem('pav-setup-'+state.selectedGame)||'{}');if(state.selectedGame==='avalie')delete fields.avFamily;return fields;}catch{return {};}}
  async function setupCommand(type,value){for(let i=0;busy&&i<40;i++)await new Promise(r=>setTimeout(r,50));if(!state||offline)return false;return send(type,value);}
  function publishSettings(screen){clearTimeout(setupPreviewTimer);const d=setupDraft||{rows:[],voice:true};return setupCommand('setup',{game:state.selectedGame,screen,group:setupGroup,rows:d.rows,voice:d.voice,focusLabel:surveyFocusedLabel(),teamMode:'random',...(state.selectedGame==='avalie'?{world:state.setup?.world||'classic'}:{})});}
  function schedulePreview(){if(!setupEditing)return;captureSettings();clearTimeout(setupPreviewTimer);setupPreviewTimer=setTimeout(()=>{if(setupEditing)publishSettings('settings');},80);}
  const settingIds=()=>state?.selectedGame==='avalie'?['avTreats','avExact','avEndMode','avRainbows','avPranks','avTreasureShow','avFamily']:['lanSurveyPack','lanLength','lanPresenter','lanTeams','lanSeconds','lan-finale'];
  function surveyFocusedLabel(){return ['fortunes','avalie'].includes(state?.selectedGame)?fieldLabel[settingIds()[settingFocus]]||'Settings':'';}
  function paintSettingProgress(){
    const root=$('main'),el=root.querySelector('.pav-remote-settings-progress'),field=$(settingIds()[settingFocus]),label=root.querySelector('.pav-swipe-setting-name'),value=root.querySelector('.pav-swipe-setting-value');
    if(el)el.textContent='SETTING '+(settingFocus+1)+' / '+settingIds().length;
    if(label)label.textContent=surveyFocusedLabel();
    if(value)value.textContent=field?.type==='checkbox'?(field.checked?'On':'Off'):field?.id==='lanSeconds'?field.value+' seconds':field?.selectedOptions?.[0]?.textContent||'';
  }
  function swipeCard(g,content,settings=false){
    const mode=settings?'settings':'setup',arrows=settings?[['Previous setting',"surveySettingMove('row',-1)",'↑'],['Previous option',"surveySettingMove('value',-1)",'←'],['Next option',"surveySettingMove('value',1)",'→'],['Next setting',"surveySettingMove('row',1)",'↓']]:[['Up','lanSetupMove(-2)','↑'],['Left','lanSetupMove(-1)','←'],['Right','lanSetupMove(1)','→'],['Down','lanSetupMove(2)','↓']];
    const button=(i,side)=>'<button class="arrowbtn pav-swipe-arrow '+side+'" aria-label="'+arrows[i][0]+'" onclick="'+arrows[i][1]+'">'+arrows[i][2]+'</button>';
    return '<div class="pav-swipe-remote" data-remote="'+mode+'">'+ '<div class="pav-remote-current pav-swipe-card" style="--game-col:'+g[5]+'" onpointerdown="pavCardSwipeStart(event)" onpointerup="pavCardSwipeEnd(event)" onpointercancel="pavCardSwipeCancel()" onlostpointercapture="pavCardSwipeCancel()">'+phoneGameLogo(g)+content+'</div><div class="pav-analogue" aria-label="Directional control">'+button(0,'up')+button(1,'left')+'<button type="button" class="pav-stick" aria-label="Analogue stick, drag in any direction" onpointerdown="pavStickStart(event)" onpointermove="pavStickMove(event)" onpointerup="pavStickEnd(event)" onpointercancel="pavStickCancel()" onlostpointercapture="pavStickCancel()" onkeydown="pavStickKey(event)"><span></span></button>'+button(2,'right')+button(3,'down')+'</div></div>';
  }
  let stickTouch=null;
  window.pavStickStart=ev=>{if(!ev.isPrimary||ev.button!==0)return;stickTouch={id:ev.pointerId,x:ev.clientX,y:ev.clientY,el:ev.currentTarget,mode:ev.currentTarget.closest('[data-remote]').dataset.remote};ev.currentTarget.setPointerCapture(ev.pointerId);};
  window.pavStickMove=ev=>{const g=stickTouch;if(!g||g.id!==ev.pointerId)return;const dx=ev.clientX-g.x,dy=ev.clientY-g.y,len=Math.max(1,Math.hypot(dx,dy)),scale=Math.min(1,19/len);g.el.style.setProperty('--sx',dx*scale+'px');g.el.style.setProperty('--sy',dy*scale+'px');};
  window.pavStickCancel=()=>{if(!stickTouch)return;stickTouch.el.style.removeProperty('--sx');stickTouch.el.style.removeProperty('--sy');stickTouch=null;};
  function stickDirection(mode,axis,delta){if(mode==='settings')surveySettingMove(axis==='x'?'value':'row',delta);else lanSetupMove(axis==='x'?delta:delta*2);}
  window.pavStickEnd=ev=>{const g=stickTouch;if(!g||g.id!==ev.pointerId)return;const dx=ev.clientX-g.x,dy=ev.clientY-g.y;window.pavStickCancel();if(Math.max(Math.abs(dx),Math.abs(dy))<12)return;const horizontal=Math.abs(dx)>Math.abs(dy);stickDirection(g.mode,horizontal?'x':'y',(horizontal?dx:dy)<0?-1:1);};
  window.pavStickKey=ev=>{const map={ArrowUp:['y',-1],ArrowDown:['y',1],ArrowLeft:['x',-1],ArrowRight:['x',1]},dir=map[ev.key];if(!dir)return;ev.preventDefault();stickDirection(ev.currentTarget.closest('[data-remote]').dataset.remote,...dir);};
  let cardTouch=null;
  window.pavCardSwipeStart=ev=>{if(ev.target.closest('button')||!ev.isPrimary||ev.button!==0)return;cardTouch={x:ev.clientX,y:ev.clientY,id:ev.pointerId,mode:ev.currentTarget.dataset.remote||ev.currentTarget.parentElement.dataset.remote};ev.currentTarget.setPointerCapture(ev.pointerId);};
  window.pavCardSwipeCancel=()=>{cardTouch=null;};
  window.pavCardSwipeEnd=ev=>{if(!cardTouch||cardTouch.id!==ev.pointerId)return;const start=cardTouch;cardTouch=null;const dx=ev.clientX-start.x,dy=ev.clientY-start.y;if(Math.max(Math.abs(dx),Math.abs(dy))<35)return;const horizontal=Math.abs(dx)>Math.abs(dy),delta=(horizontal?dx:dy)<0?-1:1;if(start.mode==='world'){lanAdventureWorldMove(-delta);return}if(start.mode==='settings')surveySettingMove(horizontal?'value':'row',delta);else lanSetupMove(horizontal?delta:delta*2);};
  window.surveySettingMove=(axis,delta)=>{if(!setupEditing||!['fortunes','avalie'].includes(state.selectedGame))return;const n=settingIds().length;if(axis==='row'){settingFocus=(settingFocus+delta+n)%n;}else{const field=$(settingIds()[settingFocus]);if(field?.disabled)return;if(field?.type==='checkbox')field.checked=!field.checked;else if(field?.options.length)field.selectedIndex=(field.selectedIndex+delta+field.options.length)%field.options.length;}for(const id of settingIds())$(id)?.classList.toggle('pav-setting-focused',id===settingIds()[settingFocus]);paintSettingProgress();schedulePreview();};
  function groupSettings(){
    const dialog=$('dialog'),fields=[...dialog.querySelectorAll('input[type=checkbox][id],select[id]')],groups=new Map();
    const storage=document.createElement('div');storage.hidden=true;for(const node of [...dialog.children])storage.append(node);
    const list=document.createElement('div');list.className='pav-touch-settings-list';
    for(const field of fields){
      const group=fieldGroup(field.id),row=document.createElement('label');row.className='pav-touch-setting';row.dataset.group=group;row.htmlFor=field.id;
      const name=document.createElement('span');name.className='pav-touch-setting-name';name.textContent=fieldName(field);
      if(field.id==='cosAdult')name.textContent='I confirm all players are aged 18 or over';
      if(['avFamily','cosFamily','dbFamily'].includes(field.id)){const note=document.createElement('small');note.textContent='No bots';name.append(note);}
      if(field.type==='checkbox'){field.classList.add('pav-touch-switch');field.setAttribute('role','switch');}else field.classList.add('pav-touch-select');
      row.append(name,field);list.append(row);if(!groups.has(group))groups.set(group,[]);groups.get(group).push(row);
    }
    dialog.append(storage);const tabs=document.createElement('div');tabs.className='pav-touch-settings-tabs';
    const compact=fields.length<=8,keys=setupGroups.filter(k=>groups.has(k));
    if(compact)setupGroup='Overview';else if(!groups.has(setupGroup))setupGroup=keys[0]||'Format';
    function showGroup(key,notify=true){setupGroup=key;for(const row of list.children)row.hidden=key!=='Overview'&&row.dataset.group!==key;for(const btn of tabs.children)btn.setAttribute('aria-pressed',String(btn.dataset.group===key));if(notify)schedulePreview();}
    if(!compact)for(const key of keys){const button=document.createElement('button');button.type='button';button.className='chip';button.textContent=key;button.dataset.group=key;button.onclick=()=>showGroup(key);tabs.append(button);}
    tabs.hidden=compact;dialog.append(tabs,list);
    if(state.selectedGame==='stupidity'){const note=document.createElement('p');note.className='small pav-touch-note';note.textContent='18+ only · very strong language and dark humour. Bot matches use test statistics.';dialog.append(note);}
    const reset=document.createElement('button');reset.type='button';reset.className='chip pav-touch-reset';reset.textContent='Reset defaults';reset.onclick=resetSetupDefaults;dialog.append(reset);
    mountPhoneSettings(catalog[selectedGame]);$('main').querySelector('.pav-settings-phone').classList.add('pav-touch-settings');showGroup(setupGroup,false);syncPhoneFullscreen();
  }
  function prepareSettings(useDefaults=false){
    const previous=setupDraftGame===state.selectedGame?setupDraft?.fields:null;
    const shared=state.selectedGame==='avalie'&&state.setup?.game==='avalie'?Object.fromEntries(['avTreats','avExact','avEndMode','avRainbows','avPranks','avTreasureShow','avFamily'].flatMap(id=>{const row=state.setup.rows?.find(r=>r.label===fieldLabel[id]||(id==='avPranks'&&r.label==='Orange pranks'));return id==='avEndMode'&&row?[[id,row.value==='First to win ends the game'?'first':'last']]:row&&['On','Off'].includes(row.value)?[[id,row.value==='On']]:[]})):{};
    buildSettingsDialog();if($('modal').hidden)return false;
    restoreSettings(useDefaults?{}:previous||{...savedSetup(),...shared});
    captureSettings();return true;
  }
  window.resetSetupDefaults=()=>{if(!setupEditing)return;setupDraft=null;setupDraftGame=null;prepareSettings(true);groupSettings();schedulePreview();};
  function settingsDialog(){
    if(!canChoose()||!state.setup||state.setup.game!==state.selectedGame)return;
    if(!prepareSettings())return;settingFocus=0;setupEditing=true;setupGroup='Overview';groupSettings();publishSettings('settings');
  }
  $('dialog').addEventListener('change',schedulePreview);
  closeModal=function(){
    if(!setupEditing){rawCloseModal();return;}
    captureSettings();setupEditing=false;unmountPhoneSettings();rawCloseModal();
    if(!setupLaunching&&!offline&&role==='host'&&state?.setup){renderPartyLobby();publishSettings('menu');}
  };
  async function launchConfigured(config){
    clearTimeout(setupPreviewTimer);setupLaunching=true;setupEditing=false;captureSettings();unmountPhoneSettings();rawCloseModal();
    const id=state.selectedGame,fields={...setupDraft.fields};
    delete fields.cosAdult;delete fields.avFamily;for(const key of Object.keys(fields))if(key.startsWith('lanTeam-'))delete fields[key];
    const ok=await setupCommand('matchStart',config);setupLaunching=false;
    if(ok)try{localStorage.setItem('pav-setup-'+id,JSON.stringify(fields));}catch{}
  }
function teamPickControl(){if(state?.setup?.teamMode!=='players'||!state.roster.some(p=>p.id===state.self.id&&p.contestant&&p.online))return '';const picks=state.setup.teamPicks||{},mine=picks[state.self.id],max=Math.ceil(state.roster.filter(p=>p.contestant&&p.online).length/2);const n=t=>Object.values(picks).filter(x=>x===t).length;return '<section class="pav-team-pick"><div class="eyebrow">CHOOSE YOUR TEAM</div><div class="pav-team-picker"><button class="btn" aria-label="Choose Purple" '+(mine===0?'aria-pressed="true"':n(0)>=max?'disabled':'')+' onclick="lanPickTeam(0)">◀ Purple · '+n(0)+'/'+max+'</button><button class="btn" aria-label="Choose Yellow" '+(mine===1?'aria-pressed="true"':n(1)>=max?'disabled':'')+' onclick="lanPickTeam(1)">Yellow · '+n(1)+'/'+max+' ▶</button></div><small>'+(mine===0?'You chose Purple':mine===1?'You chose Yellow':'Choose a side to get ready')+'</small></section>';}
  window.lanPickTeam=team=>send('pickTeam',team);
  let pickTouch=null;document.addEventListener('touchstart',ev=>{if(ev.target.closest?.('.pav-team-pick'))pickTouch=ev.changedTouches[0].clientX;},{passive:true});document.addEventListener('touchend',ev=>{if(pickTouch===null)return;const dx=ev.changedTouches[0].clientX-pickTouch;pickTouch=null;if(Math.abs(dx)>35)window.lanPickTeam(dx<0?0:1);},{passive:true});
function hostSetupRemote(g){
    if(g[0]==='avalie'&&state.setup?.screen==='world')return adventureWorldRemote(g);
    const selected=state.setup?.menuIndex??2,active=state.roster.filter(p=>p.contestant&&p.online),ready=active.filter(p=>p.bot||p.partyHost||state.ready?.includes(p.id)).length;
    return '<section class="pav-host-remote pav-host-touch"><div class="eyebrow">HOST · GAME SETUP</div>'+phoneGameLogo(g)+setupMenuHTML(true,-1,state.setup?.canStart!==false)+'<div class="pav-remote-bots"><span>Test bots · '+bots+'</span><div class="actions"><button class="chip" onclick="setBotCount(-1)" '+(!bots?'disabled':'')+'>−</button><button class="chip" onclick="setBotCount(1)" '+(bots>=7||state.roster.filter(p=>p.contestant).length>=8?'disabled':'')+'>+</button></div></div><div class="pav-remote-ready"><span>'+ready+' / '+active.length+' ready</span>'+(active.some(p=>p.id===state.self.id)?'<span class="small">✓ Host ready</span>':'')+'</div>'+teamPickControl()+'</section>';
  }
  window.lanSetupMove=delta=>{if(!canChoose()||state?.setup?.screen!=='menu')return;const i=state.setup.menuIndex??2;let next=i;if(Math.abs(delta)===2)next=(i+2)%4;else next=(i&2)+((i+delta+2)%2);if(next!==i)send('setupFocus',next);};
  window.lanSetupEnter=()=>{if(canChoose()&&state?.setup?.screen==='menu')setupMenuAction(setupOptions[state.setup.menuIndex??2][0]);};
    window.setupMenuAction=async action=>{
    if(!canChoose()||!state.selectedGame)return;
    if(action==='open'){
      setupDraft=null;setupDraftGame=null;setupGroup='Overview';
      if(prepareSettings())rawCloseModal();
      await publishSettings('menu');
    }else if(action==='settings')settingsDialog();
    else if(action==='guide')openGameGuide();
    else if(action==='lobby'){clearTimeout(setupPreviewTimer);setupEditing=false;unmountPhoneSettings();rawCloseModal();await setupCommand('setup',null);}
    else if(action==='start'){
      if(state.setup?.canStart===false){notify('Waiting for contestants to be ready.');return;}
      if(!prepareSettings())return;
      if(state.selectedGame==='stupidity'&&!$('cosAdult').checked){setupEditing=true;setupGroup='Advanced';groupSettings();publishSettings('settings');notify('Confirm all players are adults, then return to setup.');return;}
      const launch=$('dialog').querySelector('button[onclick="lanLaunch()"],button[onclick="cosLaunch()"],button[onclick="lanSheepLaunch()"],button[onclick="lanAdventureLaunch()"],button[onclick="lanDiceLaunch()"]');
      if(launch)launch.click();else rawCloseModal();
    }
  };
  window.lanSheepLaunch=()=>{const config={answerSeconds:Number($('lanSheepTime').value)};for(const k of ['voice','music','sound','subtitles','animations'])config[k]=$('sheep-opt-'+k).checked;launchConfigured(config);};
  window.lanLaunch=()=>{
    const presenterId=$('lanPresenter').value;
    const config={pack:$('lanSurveyPack')?.value||'demo',length:$('lanLength').value,host:'system',autoAdvance:presenterId!=='control',presenterId:null,approval:$('lanApproval').value,teams:$('lanTeams').value,openingTeams:true,customColours:true,turnSeconds:Number($('lanSeconds').value),teamById:{}};
    for(const p of state.roster)if($('lanTeam-'+p.id))config.teamById[p.id]=Number($('lanTeam-'+p.id).value);
    for(const k of ['pacing','sound','music','voice','finale','subtitles','animations','backgroundMusic','keepAwake'])config[k]=$('lan-'+k).checked;
    if(presenterId==='silent')config.voice=false;if(!config.pacing)config.autoAdvance=false;
    launchConfigured(config);
  };
  window.cosLimits=()=>{$('cosLimit').innerHTML=$('cosMode').value==='target'?'<option value="3">£300</option><option value="5" selected>£500</option><option value="7">£700</option><option value="10">£1,000</option>':'<option>5</option><option selected>10</option><option>15</option><option>20</option>';};
  window.cosLaunch=()=>{const pack=$('cosPack').value,adultConfirmed=$('cosAdult').checked;if(!adultConfirmed){notify('Confirm that all players are adults.');return;}const config={pack,adultConfirmed,recordMode:$('cosFamily').checked?'family':'test',mode:$('cosMode').value,limit:Number($('cosLimit').value),revealAuthors:$('cosAuthors').checked,sound:$('cosSound').checked,music:$('cosMusic').checked,voice:$('cosVoice').checked,subtitles:$('cosSubtitles').checked,animations:$('cosAnimations').checked};launchConfigured(config);};
  showSetup=settingsDialog;
  quickMatch=()=>{if(!state?.selectedGame)return;if(state.selectedGame==='dicebluff'){settingsDialog();return;}if(state?.selectedGame==='sheep'){send('matchStart',{answerSeconds:20});return;}if(state?.selectedGame==='avalie'){settingsDialog();return;}if(state?.selectedGame==='stupidity'){settingsDialog();if($('cosLimit'))$('cosLimit').value='5';}else send('matchStart',{length:'quick'});};

  window.lanAdventureLaunch=async()=>{captureSettings();rawCloseModal();await publishSettings('world');};
  function adventureWorldRemote(g){const key=state.setup.world||'classic',size=state.setup.worldSize||PAPBAdventure.defaultSize(key),fields=setupDraftGame==='avalie'?setupDraft?.fields:null,exact=fields?.avExact??(state.setup.rows?.find(r=>r.label==='Exact finish')?.value==='On'),rainbows=fields?.avRainbows??(state.setup.rows?.find(r=>r.label==='Rainbow cards')?.value!=='Off'),pranks=fields?.avPranks??(state.setup.rows?.find(r=>r.label==='Pranks'||r.label==='Orange pranks')?.value!=='Off');return '<section class="pav-av-world-remote" data-remote="world"><div class="eyebrow">CHOOSE YOUR ADVENTURE</div><div class="pav-remote-nav"><div class="pav-av-world-card" data-remote="world" onpointerdown="pavCardSwipeStart(event)" onpointerup="pavCardSwipeEnd(event)" onpointercancel="pavCardSwipeCancel()" onlostpointercapture="pavCardSwipeCancel()" style="--world-bg:'+(key==='unicorn'?'url(assets/adventure/worlds/pineapple-sponge.webp),url(assets/adventure/worlds/unicorn.svg)':'url(assets/adventure/worlds/'+key+'.webp)')+'">'+ '<span class="eyebrow">'+(adventureWorldKeys.indexOf(key)+1)+' / '+adventureWorldKeys.length+'</span>'+adventureWorldLogo(key)+'<small>Swipe up or down to browse</small></div><div class="pav-remote-arrows"><button class="arrowbtn" aria-label="Previous world" onclick="lanAdventureWorldMove(-1)">↑</button><button class="arrowbtn" aria-label="Next world" onclick="lanAdventureWorldMove(1)">↓</button></div></div><div class="actions av-size-options">'+Object.entries(PAPBAdventure.worldSizes[key]).map(([k,n])=>'<button class="chip" aria-pressed="'+(size===k)+'" onclick="lanAdventureOptions(\''+k+'\')">'+k[0].toUpperCase()+k.slice(1)+' · '+n+'</button>').join('')+'</div><small class="av-world-meta" aria-label="Finish rule">'+(exact?'Exact finish: On · land exactly on the finish':'Exact finish: Off · reach or pass the finish')+'</small><small class="av-world-meta" aria-label="Card settings">'+(key==='demon'?'Invitations':key==='capybara'?'Sunshine cards':key==='duck'?'Bubble cards':key==='unicorn'?'Patty cards':'Rainbow cards')+': '+(rainbows?'On':'Off')+' · '+(key==='demon'?'Souls':key==='capybara'?'Mango pranks':key==='unicorn'?'Chum cards':'Pranks')+': '+(pranks?'On':'Off')+'</small><button class="btn" '+(state.setup.canStart===false?'disabled':'')+' onclick="lanAdventureConfirmWorld()">Start adventure</button><button class="chip" onclick="lanAdventureBack()">Back to setup</button></section>';}
  window.lanAdventureOptions=size=>{if(!canChoose()||state.setup?.screen!=='world')return;setupCommand('setup',{game:'avalie',screen:'world',group:'Overview',world:state.setup.world,worldSize:size||state.setup.worldSize||PAPBAdventure.defaultSize(state.setup.world),rows:state.setup.rows,voice:true})};
  window.lanAdventureWorldMove=delta=>{if(!canChoose()||state.setup?.screen!=='world')return;const keys=adventureWorldKeys,n=keys.length,key=keys[(keys.indexOf(state.setup.world)+delta+n)%n];setupCommand('setup',{game:'avalie',screen:'world',group:'Overview',world:key,worldSize:PAPBAdventure.defaultSize(key),rows:state.setup.rows,voice:true});};
  window.lanAdventureBack=()=>{if(canChoose()&&state.setup?.screen==='world')publishSettings('menu');};
  window.lanAdventureConfirmWorld=()=>{if(!canChoose()||state.setup?.screen!=='world'||state.setup.canStart===false)return;const key=state.setup.world;if(!prepareSettings())return;const config={board:key,size:state.setup.worldSize||PAPBAdventure.defaultSize(key),customiseCapy:key==='capybara',customiseWorld:key!=='capybara',treats:$('avTreats').checked,pranks:$('avPranks').checked,treasureShow:$('avTreasureShow').checked,rainbows:$('avRainbows').checked,exactFinish:$('avExact').checked,endMode:$('avEndMode').value,showGuide:false,voice:true,sound:true,subtitles:true,recordFamily:$('avFamily').checked&&!state.bots};launchConfigured(config);};
  window.lanAdventureCommand=(type,value)=>{if(state?.match?.gameId!=='avalie')return;if(type==='adventureAbort'&&!confirm('End this adventure and return to the lobby?'))return;if(type==='adventureFinish'&&!confirm('Finish the adventure now and rank everyone by current standings?'))return;if(type==='adventureForceStart'&&!confirm('Start with everyone’s current outfits?'))return;send('matchCommand',{type,value,match:state.match.id})};
  function postAdventure(){const frame=$('adventureFrame'),m=state?.match;if(!frame||m?.gameId!=='avalie')return;if(m.mainScreen&&m.settings.board==='unicorn'&&m.settings.sound&&!m.paused&&!m.gate){const key=m.id+':'+m.adventure.revision,n=m.sandCells?.length||0;if(frame.dataset.scratchKey!==key){frame.dataset.scratchKey=key;frame.dataset.scratchCount='0'}if(n>Number(frame.dataset.scratchCount||0)){frame.dataset.scratchCount=String(n);playAdventureScratch()}}if(m.mainScreen&&m.settings.board==='duck'&&m.settings.sound&&!m.paused){const v=m.gate?.kind==='action'?m.gate.before:m.adventure;if(v&&m.gate?.kind!=='intro')for(const index of v.duckPopped||[])adventureBubbleOnce(frame,m,v.revision,index,false);}frame.contentWindow?.postMessage({type:'papb-adventure-state',match:m,role,self:state.self,reactions:state.reactions,offline,presenterName:'Ava'},location.origin)}
  function fitAdventureController(){
    const frame=$('adventureFrame'),tools=$('adventureHostTools');
    if(!frame||frame.dataset.playerFrame!=='yes')return;
    // The shared shell allocates all remaining height with flexbox.
    // Do not calculate from an iframe offset or impose a minimum viewport height.
    if(frame.closest('.pav-adventure-console')){frame.style.height='0px';frame.style.minHeight='0';return;}
    const viewport=Math.min(window.innerHeight,window.visualViewport?.height||window.innerHeight);
    const top=frame.getBoundingClientRect().top;
    frame.style.height=Math.max(0,Math.floor(viewport-top-(tools?.getBoundingClientRect().height||0)))+'px';
   }
   window.addEventListener('resize',fitAdventureController);
   window.visualViewport?.addEventListener('resize',fitAdventureController);
   function fitPhoneKeyboard(){const active=document.activeElement,editing=!!active?.closest('.pav-phone-shell[data-phone-page=game]')&&/^(INPUT|TEXTAREA)$/.test(active.tagName),h=Math.min(window.innerHeight,window.visualViewport?.height||window.innerHeight);document.body.classList.toggle('pav-keyboard-open',editing);document.documentElement.style.setProperty('--pav-visible-height',h+'px');if(editing)requestAnimationFrame(()=>active.scrollIntoView({block:'nearest',inline:'nearest'}));}window.visualViewport?.addEventListener('resize',fitPhoneKeyboard);document.addEventListener('focusin',fitPhoneKeyboard);document.addEventListener('focusout',()=>setTimeout(fitPhoneKeyboard,80));
  // Focus only the actual contestant's movement phase, including their gated result.
  function adventureFocus(m){if(m?.gameId!=='avalie'||m.mainScreen||!m.selfId||m.guide!==null||m.paused||offline||m.gate?.kind==='intro')return false;const v=m.adventure,p=v?.players.find(x=>x.id===m.selfId);if(!p)return false;if(m.gate?.kind==='action')return (m.gate.before?.controller||m.gate.before?.actor)===m.selfId&&v.events?.some(e=>e.type==='roll'&&(e.controlledBy||e.id)===m.selfId);return !m.done&&v.phase==='roll'&&(v.controller||v.actor)===m.selfId&&!v.podium.includes(m.selfId)&&(v.race||!(v.players.find(q=>q.id===v.actor)?.effects.skip||v.players.find(q=>q.id===v.actor)?.effects.prankSkip))}
  let adventureOrientationWanted=false;
  function syncAdventureOrientation(m=state?.match){const wanted=!!(document.fullscreenElement&&['demon','capybara','unicorn'].includes(m?.settings?.board)&&adventureFocus(m));if(wanted===adventureOrientationWanted)return;adventureOrientationWanted=wanted;try{if(wanted)screen.orientation?.lock?.('landscape')?.catch(()=>{});else screen.orientation?.unlock?.()}catch{}}
  document.addEventListener('fullscreenchange',()=>syncAdventureOrientation());
  function drawAdventure(m){
    if(m.mainScreen&&voiceAudio){if(m.paused)voiceAudio.pause();else if(voiceAudio.paused&&!voiceAudio.ended)voiceAudio.play().catch(()=>{});}
    document.body.dataset.game='yes';document.body.dataset.screen='game';document.body.dataset.view=m.mainScreen?'tv':'player';delete document.body.dataset.surveyTeam;document.body.dataset.surveyTv='no';document.body.dataset.surveyPhone='no';document.body.dataset.cosTv='no';
    $('nav').innerHTML='';$('previewbar').innerHTML='';
    let frame=$('adventureFrame');if(!frame||frame.dataset.match!==m.id||frame.dataset.mainScreen!==String(m.mainScreen)){$('main').innerHTML='<iframe id="adventureFrame" title="Avalie’s Adventure" data-match="'+esc(m.id)+'" src="/adventure-preview.html?lanFrame=1&v=290" style="display:block;border:0;width:100%;height:75dvh;min-height:360px;border-radius:12px;color-scheme:dark;background:#100c24"></iframe><div id="adventureHostTools"></div>';frame=$('adventureFrame');frame.dataset.mainScreen=String(m.mainScreen);frame.addEventListener('load',postAdventure);if(!m.mainScreen){const root=$('main'),own=state.roster[selfIndex()]||profile,g=catalog.find(x=>x[0]==='avalie');const tools=$('adventureHostTools'),shell=document.createElement('div');shell.className='pav-phone-shell av-adventure-phone';shell.dataset.phonePage='game';shell.dataset.phoneHost=role==='host'?'yes':'no';shell.style.setProperty('--bloobie-col',bloobieHex(own.avatar));shell.innerHTML=phoneConsoleTop(role==='host')+'<div class="pav-phone-content pav-adventure-console">'+'<div class="pav-game-logo">'+adventureWorldLogo(m.settings.board)+'</div></div>';root.append(shell);shell.querySelector('.pav-phone-content').append(frame,tools);syncPhoneFullscreen();}}
    const phoneShell=frame.closest('.av-adventure-phone');if(phoneShell){const focus=adventureFocus(m);phoneShell.classList.toggle('av-action-focus',focus);phoneShell.classList.toggle('av-landscape-play',focus&&['demon','capybara','unicorn'].includes(m.settings.board));phoneShell.classList.toggle('av-demon-focus',focus&&m.settings.board==='demon');let rotate=phoneShell.querySelector('.av-rotate-prompt');if(!rotate){rotate=document.createElement('div');rotate.className='av-rotate-prompt';rotate.innerHTML='<span aria-hidden="true">↻</span><strong>Rotate your phone</strong><small>Turn to landscape to play</small>';phoneShell.querySelector('.pav-adventure-console').append(rotate)}const p=m.adventure?.players.find(p=>p.id===m.selfId);if(p)phoneShell.style.setProperty('--bloobie-col',bloobieHex(p.avatar));const fx=p?.effects||{},pranked=!!p&&(!!p.prankNotice||Object.keys(fx).some(k=>k.startsWith('prank')||k==='upsideDown')),rain=!pranked&&m.settings.rainbows!==false&&m.guide===null&&m.gate?.kind!=='intro'&&!!p&&!m.done&&((m.adventure.starter===p.id&&p.rolls===0&&m.adventure.actor===p.id)||['extraSixes','sixWeight','highWheel','fixed','boost','dice','evenWheel'].some(k=>!!fx[k])||fx.mult>1||fx.opposite||Object.keys(fx).some(k=>/^weight[1-6]$/.test(k)));phoneShell.classList.toggle('av-rainbow-phone',!!rain);phoneShell.classList.toggle('av-pranked-phone',pranked&&!m.done);syncAdventureOrientation(m);}
    const fullTV=role==='tv'&&m.mainScreen;
    frame.style.position=fullTV?'fixed':'';
    frame.style.inset=fullTV?'0':'';
    frame.style.zIndex=fullTV?'100':'';
    frame.style.width=fullTV?'100vw':'100%';
    frame.dataset.playerFrame=m.mainScreen?'no':'yes';
    if(m.mainScreen)frame.style.height=fullTV?'100dvh':'72dvh';
    frame.style.minHeight=fullTV||!m.mainScreen?'0':'360px';
    frame.style.borderRadius=fullTV||!m.mainScreen?'0':'12px';
    const tools=$('adventureHostTools');const host=role==='host';if(phoneShell){phoneShell.querySelector('.av-host-header')?.remove();const toolbar=phoneShell.querySelector('.pav-phone-tools');if(toolbar&&!toolbar.querySelector('.pav-audio-flag')){const flag=document.createElement('button');flag.className='pav-icon-button pav-audio-flag';flag.textContent='⚑';flag.setAttribute('aria-label','Report audio');flag.title='Report audio';flag.onclick=window.lanFlagAudio;toolbar.prepend(flag)}}let html=offline?'<p class="notice">Connection lost · reconnecting…</p>':'';
    if(host){if(m.guide!==null)html+='<div class="panel"><strong>How to play · '+(m.guide+1)+' / 8</strong><div class="actions"><button class="btn secondary" '+(m.guide===0?'disabled':'')+' onclick="lanAdventureCommand(\'adventureGuide\',-1)">Back</button><button class="btn" onclick="lanAdventureCommand(\'adventureGuide\','+(m.guide===7?'\'start\'':'1')+')">'+(m.guide===7?'Start adventure':'Next')+'</button><button class="chip" onclick="lanAdventureCommand(\'adventureGuide\',\'start\')">Skip</button><button class="chip" onclick="lanAdventureCommand(\'adventureGuide\',\'close\')">Close</button></div></div>';else if(!phoneShell)html+='<div class="actions">'+(m.done?(m.finalResults?'<button class="btn" onclick="lanAdventureCommand(\'adventureReturn\')">Return to lobby</button>':'<button class="btn" onclick="lanAdventureCommand(\'adventureFinalResults\')">View final results →</button>'):'<button class="chip" onclick="lanAdventureCommand(\'adventureFinish\')">End game</button>')+'</div>'}
    if(host&&m.gate?.kind==='intro'&&m.gate.assetsReady&&!m.preparation?.active&&!m.paused&&Object.values(m.customisation||{}).some(p=>!p.ready))html+='<div class="actions"><button class="btn" onclick="lanAdventureCommand(\'adventureForceStart\')">Start with current outfits</button></div>';
    if(tools.innerHTML!==html)tools.innerHTML=html;if(phoneShell){compactHeader(phoneShell,state.roster[selfIndex()]||profile,m);tools.hidden=!!host;tools.dataset.hostMenu='true';}else if(host){tools.hidden=true;tools.dataset.hostMenu='true';mountCombinedMenu(m);}if(offline)tools.querySelectorAll('button').forEach(b=>b.disabled=true);fitAdventureController();postAdventure();
  }
  let demonAudioLoop=null,demonAudioTimers=[],demonAudioClips=new Set();
  function stopDemonAudio(){if(demonAudioLoop){demonAudioLoop.pause();demonAudioLoop=null}for(const t of demonAudioTimers)clearTimeout(t);demonAudioTimers=[];for(const a of demonAudioClips)a.pause();demonAudioClips.clear()}
  function playAdventureReels(duration,elapsed){stopDemonAudio();const m=state?.match,seq=m?.gate?.seq,valid=()=>state?.match?.id===m?.id&&state?.match?.gate?.seq===seq&&state?.match?.settings.sound&&!state?.match?.paused;
   if(!valid()||elapsed>=duration)return;
   const loop=new Audio('/assets/sfx/adventure/demon-reel-loop.mp3');loop.loop=true;loop.volume=.36;demonAudioLoop=loop;loop.play().catch(()=>{});
   for(let j=0;j<4;j++){const delay=duration*(.58+j*.14)-elapsed;if(delay<0)continue;demonAudioTimers.push(setTimeout(()=>{if(!valid())return;if(j===3){loop.pause();if(demonAudioLoop===loop)demonAudioLoop=null}const a=new Audio('/assets/sfx/adventure/demon-reel-stop.mp3');a.volume=.62;demonAudioClips.add(a);a.addEventListener('ended',()=>demonAudioClips.delete(a),{once:true});a.play().catch(()=>{demonAudioClips.delete(a);if(valid())playAdventureReelFallback(150,149*.86)})},delay))}
  }
  function playAdventureReelFallback(duration,elapsed){if(!audioCtx||audioCtx.state!=='running')return;try{const start=audioCtx.currentTime;for(let j=0;j<4;j++){const wait=duration*(.58+j*.14)-elapsed;if(wait<0)continue;const at=start+wait/1000,o=audioCtx.createOscillator(),gain=audioCtx.createGain();o.type='triangle';o.frequency.setValueAtTime(180+j*55,at);o.frequency.exponentialRampToValueAtTime(65,at+.10);gain.gain.setValueAtTime(.09,at);gain.gain.exponentialRampToValueAtTime(.001,at+.14);o.connect(gain);gain.connect(audioCtx.destination);o.start(at);o.stop(at+.15)}}catch{}}
  function adventureBubbleOnce(frame,m,revision,index,demo=false){const batch=m.id+':'+(demo?'demo:'+m.gate?.seq:revision);if(frame.dataset.bubbleSoundKey!==batch){frame.dataset.bubbleSoundKey=batch;frame._bubbleSounds=new Set()}if(!frame._bubbleSounds.has(index)){frame._bubbleSounds.add(index);playAdventureBubble()}}
  let adventureScratchAt=0;function playAdventureScratch(){if(performance.now()-adventureScratchAt<85)return;adventureScratchAt=performance.now();if(!audioCtx||audioCtx.state!=='running'){unlockAudio();return}try{const c=audioCtx,b=c.createBuffer(1,Math.floor(c.sampleRate*.15),c.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/a.length);const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();src.buffer=b;f.type='bandpass';f.frequency.value=1900;f.Q.value=.6;g.gain.value=.16;src.connect(f);f.connect(g);g.connect(c.destination);src.start()}catch{}}
  function playAdventureBubble(){if(!audioCtx||audioCtx.state!=='running'){unlockAudio();audioCtx?.resume()?.then(()=>{if(audioCtx.state==='running')playAdventureBubble()}).catch(()=>{});return}try{const ctx=audioCtx,at=ctx.currentTime,o=ctx.createOscillator(),gain=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(940,at);o.frequency.exponentialRampToValueAtTime(105,at+.09);gain.gain.setValueAtTime(.18,at);gain.gain.exponentialRampToValueAtTime(.001,at+.14);o.connect(gain);gain.connect(ctx.destination);o.start(at);o.stop(at+.15);const buf=ctx.createBuffer(1,Math.round(ctx.sampleRate*.055),ctx.sampleRate),samples=buf.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.exp(-i/(samples.length*.11));const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),ng=ctx.createGain();src.buffer=buf;filter.type='bandpass';filter.frequency.value=1300;ng.gain.value=.25;src.connect(filter);filter.connect(ng);ng.connect(ctx.destination);src.start(at)}catch{}}
  function playAdventureHoof(){if(!audioCtx||audioCtx.state!=='running')return;try{const ctx=audioCtx,at=ctx.currentTime;for(let k=0;k<2;k++){const t=at+k*.055,buf=ctx.createBuffer(1,Math.round(ctx.sampleRate*.09),ctx.sampleRate),a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.exp(-i/(a.length*.10));const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=buf;f.type='bandpass';f.frequency.value=k?950:650;f.Q.value=.8;g.gain.value=k?.34:.42;src.connect(f);f.connect(g);g.connect(ctx.destination);src.start(t);const o=ctx.createOscillator(),og=ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(k?230:170,t);o.frequency.exponentialRampToValueAtTime(75,t+.06);og.gain.setValueAtTime(.055,t);og.gain.exponentialRampToValueAtTime(.001,t+.08);o.connect(og);og.connect(ctx.destination);o.start(t);o.stop(t+.09)}}catch{}}
  function playAdventureStep(board){if(board==='classic'){playAdventureHoof();return}const a=new Audio('/assets/sfx/adventure/tile-step.mp3');a.volume=.72;a.play().catch(playAdventureHoof)}
  function playAdventureCrystal(kind){const local=new Audio('/assets/sfx/adventure/crystal-reveal.mp3');local.volume=.38;local.play().catch(()=>playAdventureCrystalFallback(kind));}
  function playAdventureCrystalFallback(kind){if(!audioCtx||audioCtx.state!=='running')return;try{const notes=kind==='prank'?[784,622,880]:kind==='rainbow'?[523,659,784,1047,1319,1568]:[784,1047,1319];const start=audioCtx.currentTime;notes.forEach((freq,j)=>{const t=start+j*.11,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.042,t+.035);g.gain.exponentialRampToValueAtTime(.001,t+.65);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.67)})}catch{}}
  function playAdventureMagic(){if(!audioCtx||audioCtx.state!=='running')return;try{const start=audioCtx.currentTime;[523,659,784,1047,1319].forEach((freq,j)=>{const at=start+j*.09,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(.045,at+.025);g.gain.exponentialRampToValueAtTime(.001,at+.36);o.connect(g);g.connect(audioCtx.destination);o.start(at);o.stop(at+.38)})}catch{}}
  function playAdventureCelebration(){if(!audioCtx||audioCtx.state!=='running')return;try{const ctx=audioCtx,now=ctx.currentTime;for(let i=0;i<55;i++){const t=now+i*.055+(i%4)*.014,buf=ctx.createBuffer(1,Math.round(ctx.sampleRate*.07),ctx.sampleRate),a=buf.getChannelData(0);for(let j=0;j<a.length;j++)a[j]=(Math.random()*2-1)*Math.exp(-j/(a.length*.16));const src=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();src.buffer=buf;f.type='bandpass';f.frequency.value=1200+i%7*220;g.gain.value=.065;src.connect(f);f.connect(g);g.connect(ctx.destination);src.start(t)}}catch{}}
  function playAdventureTicks(){if(!audioCtx||audioCtx.state!=='running')return;try{const start=audioCtx.currentTime;for(let n=0;n<32;n++){const t=start+2.7*(1-Math.pow(1-n/32,.43)),o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='triangle';o.frequency.setValueAtTime(1650,t);o.frequency.exponentialRampToValueAtTime(650,t+.034);g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+.04);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.045);}}catch{}}
  window.addEventListener('message',ev=>{const frame=$('adventureFrame'),m=state?.match;if(ev.origin!==location.origin||!frame||ev.source!==frame.contentWindow||m?.gameId!=='avalie')return;const data=ev.data;if(data?.type==='papb-adventure-ready'){postAdventure();return}if(data?.type==='papb-adventure-step-sound'&&data.match===m.id&&m.mainScreen&&m.settings.sound&&m.gate?.kind==='action'&&m.gate.seq===data.seq&&Number.isInteger(data.event)&&Number.isInteger(data.tile)){const move=m.adventure.events[data.event];if(move?.type==='move'&&data.tile>=Math.min(move.from,move.to)&&data.tile<=Math.max(move.from,move.to)){if(frame.dataset.stepSeq!==String(data.seq)){frame.dataset.stepSeq=String(data.seq);frame._stepSounds=new Set()}const key=data.event+':'+data.tile;if(!frame._stepSounds.has(key)){frame._stepSounds.add(key);playAdventureStep(m.settings.board)}}return}if(data?.type==='papb-adventure-celebrate'&&data.match===m.id&&m.mainScreen&&m.settings.sound&&m.gate?.seq===data.seq){if(frame.dataset.celebrated!==String(data.seq)){frame.dataset.celebrated=String(data.seq);playAdventureCelebration()}return}if(data?.type==='papb-adventure-bubble-sound'&&data.match===m.id&&m.mainScreen&&m.settings.board==='duck'&&m.settings.sound&&!m.paused&&Number.isInteger(data.index)&&data.index>=0&&data.index<16&&(data.demo===true?m.gate?.kind==='intro':m.gate?.kind!=='intro'&&data.revision===(m.gate?.before?.revision??m.adventure.revision))){adventureBubbleOnce(frame,m,data.revision,data.index,data.demo===true);return}if(data?.type==='papb-adventure-scratch-sound'&&data.match===m.id&&m.mainScreen&&m.settings.board==='unicorn'&&m.settings.sound&&!m.paused&&m.gate?.seq===data.seq&&m.gate?.kind==='intro'){playAdventureScratch();return}if(data?.type==='papb-adventure-award-pop'&&data.match===m.id&&m.mainScreen&&m.settings.board==='duck'&&m.settings.sound&&!m.paused&&m.gate?.seq===data.seq&&(data.kind==='card'||m.adventure.phase==='done')&&Number.isInteger(data.index)&&data.index>=0&&data.index<16){playAdventureBubble();return}if(data?.type==='papb-adventure-reel-sound'&&data.match===m.id&&m.mainScreen&&m.settings.board==='demon'&&m.settings.sound&&m.gate?.kind==='action'&&m.gate.seq===data.seq){if(frame.dataset.reelSound!==String(data.seq)){frame.dataset.reelSound=String(data.seq);playAdventureReels(Math.max(0,Math.min(4000,Number(data.duration)||0)),Math.max(0,Number(data.elapsed)||0))}return}if(data?.type==='papb-adventure-crystal-sound'&&data.match===m.id&&m.mainScreen&&m.settings.board==='classic'&&m.settings.sound&&m.gate?.kind==='action'&&m.gate.seq===data.seq){if(frame.dataset.crystalSound!==String(data.seq)){frame.dataset.crystalSound=String(data.seq);playAdventureCrystal(data.kind)}return}if(data?.type==='papb-adventure-magic-sound'&&data.match===m.id&&m.mainScreen&&m.settings.sound&&m.gate?.seq===data.seq){if(frame.dataset.magicSound!==String(data.seq)){frame.dataset.magicSound=String(data.seq);playAdventureMagic()}return}if(data?.type==='papb-adventure-spin-sound'&&data.match===m.id&&m.mainScreen&&m.settings.sound&&m.gate?.kind==='action'&&m.gate.seq===data.seq){if(frame.dataset.spinSound!==String(data.seq)){frame.dataset.spinSound=String(data.seq);playAdventureTicks();}return}if(data?.type==='papb-adventure-commentary'&&data.match===m.id&&m.mainScreen&&(role==='tv'||role==='host'&&state.screenCount===0)&&typeof data.line==='string'){
      stopLocalVoice();surveyVoiceActive=true;duckMusic();const epoch=voiceEpoch;const abort=new AbortController();voiceRequest=abort;
      let finished=false;const finish=()=>{if(finished)return;finished=true;clearInterval(watchdog);if(epoch===voiceEpoch)stopLocalVoice();frame.contentWindow?.postMessage({type:'papb-adventure-commentary-finished',match:m.id,request:data.request},location.origin)};
      let voiceRemaining=75000,voiceLast=Date.now();const watchdog=setInterval(()=>{const now=Date.now();if(!state?.match?.paused)voiceRemaining-=now-voiceLast;voiceLast=now;if(voiceRemaining<=0)finish()},100);
      fetch('/api/adventure-voice?match='+encodeURIComponent(m.id)+'&line='+encodeURIComponent(data.line),{headers:{Authorization:'Bearer '+token},signal:abort.signal,cache:'no-store'}).then(r=>{if(!r.ok)throw Error('No prepared clip');const caption=r.headers.get('X-Adventure-Text');if(caption&&epoch===voiceEpoch)frame.contentWindow?.postMessage({type:'papb-adventure-commentary-text',match:m.id,request:data.request,text:decodeURIComponent(caption)},location.origin);return r.blob()}).then(blob=>{if(epoch!==voiceEpoch||state?.match?.id!==m.id){finish();return}voiceUrl=URL.createObjectURL(blob);voiceAudio=new Audio(voiceUrl);voiceAudio.onloadedmetadata=()=>{if(Number.isFinite(voiceAudio?.duration))voiceRemaining=Math.max(voiceRemaining,voiceAudio.duration*1000+5000)};voiceAudio.onended=finish;voiceAudio.onerror=finish;if(!state?.match?.paused)return voiceAudio.play()}).catch(finish);return;
    }if(data?.type!=='papb-adventure-command'||data.command?.match!==m.id)return;if(data.command.type==='adventureAbort'&&!confirm('End this adventure and return to the lobby?'))return;if(data.command.type==='adventureFinish'&&!confirm('Finish the adventure now and rank everyone by current standings?'))return;if(['adventureRub','adventureScratch','adventurePresentation','adventureAck','adventureAssetsReady'].includes(data.command.type)){queueAdventureProgress(data.command);return}send('matchCommand',data.command)});

  let guessPending=false;
  function paintGuessPending(){const form=$('guess')?.closest('form');if(!form)return;form.dataset.actionWindow=state?.match?.actionWindow||'';const button=form.querySelector('button[type=submit]');if(button){button.disabled=guessPending||busy||offline;button.textContent=guessPending?'Sending…':'Send';}}
  window.winnerAction=action=>{if(role==='host'&&state?.winner)setupCommand('winnerAction',{action,matchId:state.winner.id});};
  let surveyResultView='results',surveyResultMatch=null;
  window.surveyResultPage=page=>{if(role==='tv'||state?.winner?.gameId!=='fortunes'||!state.winner.shown||!['results','leaderboard','awards','lobby'].includes(page)||page==='lobby'&&role==='host')return;surveyResultView=page;drawSharedWinner(state.match,state.winner);};
  function drawSharedWinner(m,summary){if(surveyResultMatch!==summary.id){surveyResultMatch=summary.id;surveyResultView='results';}if(role==='host'&&surveyResultView==='lobby')surveyResultView='results';
    document.querySelector('.pav-shared-pause')?.remove();
    for(let i=0;i<2;i++)$('main').style.setProperty('--survey-team-'+i,teamColourHex(summary.teamColours?.[i]||(i?'yellow':'purple')));
    tab='game';game={gameId:m.gameId,done:true,phase:'winner',settings:{...m.settings,music:false,voice:false}};viewMode=role==='tv'?'tv':'player';stopLocalVoice();stopMusic();window.speechSynthesis?.cancel();rawCloseModal();
    document.body.dataset.game='yes';document.body.dataset.screen='game';document.body.dataset.view=viewMode;document.body.dataset.pavLanTv=role==='tv'?'yes':'no';delete document.body.dataset.surveyTeam;document.body.classList.toggle('noanimations',m.settings.animations===false);
    $('nav').innerHTML='';$('previewbar').innerHTML='';const g=catalog[selectedGame],own=state.roster[selfIndex()]||{...profile,id:state.self.id};$('main').innerHTML=role==='tv'?sharedWinnerStage(summary,g):summary.gameId==='fortunes'?surveyResultsPhone(summary,g,own,role==='host',surveyResultView):sharedWinnerPhone(summary,g,own,role==='host');surveyScreenLayout();syncPhoneFullscreen();
  }
  function offerFinalResults(){if(role!=='host'||!state?.winner||state.winner.shown)return;const root=$('main');for(const b of root.querySelectorAll('button[onclick]')){if(/^(lanReturn\(\)|lanSheepCommand\('return'\)|lanDiceCommand\('diceReturn'\)|lanAdventureCommand\('adventureReturn'\))$/.test(b.getAttribute('onclick'))){b.textContent='View final results →';b.setAttribute('onclick',"winnerAction('show')");}}}
  function drawMatch(m,previous){
    const colours=m.gameId==='fortunes'?m.teamColours:null;for(let i=0;i<2;i++)$('main').style.setProperty('--survey-team-'+i,teamColourHex(colours?.[i]||(i?'yellow':'purple')));
    const reviewDraft=m.gameId==='sheep'&&previous?.id===m.id&&previous?.serial===m.serial?{open:$('main').querySelector('.sheep-live details')?.open,owner:$('lanSheepOwner')?.value,rows:[...$('main').querySelectorAll('[data-sheep-review-mode],[data-sheep-review-answer]')].map(e=>({mode:e.dataset.sheepReviewMode,id:e.dataset.sheepReviewAnswer,value:e.value}))}:null;
    const previousScores=Object.fromEntries([...$('main').querySelectorAll('.railscore[data-team]')].map(el=>[el.dataset.team,el.textContent]));
    const previousTeams=$('main').querySelector('.survey-team-reveal.revealed'),previousCaption=$('main').querySelector('.survey-presenter'),active=document.activeElement, draftIds=['guess','suggestion','finaleInput','lanSheepAnswer'];
    const same=previous?.id===m.id&&previous.serial===m.serial&&previous.phase===m.phase&&previous.finaleIndex===m.finaleIndex;
    const drafts=same?draftIds.map(id=>({id,value:$(id)?.value,focused:active?.id===id,start:$(id)?.selectionStart,end:$(id)?.selectionEnd})).filter(d=>d.value!==undefined):[];
    document.body.dataset.game='yes';document.body.dataset.pavLanTv=role==='tv'?'yes':'no';if(m.gameId==='fortunes'&&m.playerIndex>=0&&role!=='tv'){document.body.dataset.surveyTeam=m.teamsRevealed?(m.team===1?'red':'blue'):'avatar';const colour=PAPBCosmetics.catalogue.find(x=>x.id===PAPBAvatar.colourId(profile.avatar))?.colour||'#a78aef';document.body.style.setProperty('--survey-blob',colour);}else delete document.body.dataset.surveyTeam;document.body.dataset.screen='game';document.body.dataset.view=viewMode;document.body.classList.toggle('noanimations',!m.settings.animations);
    $('nav').innerHTML='';$('previewbar').innerHTML='';
    const soundButton=(m.mainScreen||role==='host'&&state?.screenCount===0)&&(m.settings.sound||m.settings.music||m.settings.voice)&&(!audioCtx||audioCtx.state!=='running')?'<button class="chip" onclick="lanSound(this)">🔊 Enable sound on this screen</button>':'';
    $('main').innerHTML=role==='tv'&&['fortunes','stupidity','sheep'].includes(m.gameId||'fortunes')?m.html+'<div class="'+(m.gameId==='stupidity'?'cos-tv-status':'survey-tv-status')+'">'+(offline?'<div class="notice">Connection lost. Reconnecting…</div>':'')+soundButton+'</div>':(offline?'<div class="notice">Connection lost. Reconnecting…</div>':'')+soundButton+m.html;const holdingLogo=$('main').querySelector('[data-cos-holding-logo]');if(holdingLogo)holdingLogo.innerHTML=cosLogo();surveyScreenLayout();surveyPageTick();
    decorateExperience(m);
    mountMatchConsole(m);
    if(m.gameId==='fortunes'&&m.phase==='teamPick'&&role!=='tv'){const pick=$('main').querySelector('.pav-opening-pick');if(pick){let x=null;pick.addEventListener('touchstart',ev=>{x=ev.changedTouches[0].clientX},{passive:true});pick.addEventListener('touchend',ev=>{if(x===null)return;const dx=ev.changedTouches[0].clientX-x;x=null;if(Math.abs(dx)>35)lanOpeningTeam(dx<0?0:1)},{passive:true});}}

    if(m.gameId==='fortunes'&&previous?.id===m.id)$('main').querySelectorAll('.railscore[data-team]').forEach(el=>{if(previousScores[el.dataset.team]!=null&&previousScores[el.dataset.team]!==el.textContent)el.classList.add('pav-score-changed');});
    const nextTeams=$('main').querySelector('.survey-team-reveal.revealed');if(previousTeams&&nextTeams&&previous?.id===m.id)nextTeams.style.animation='none';
    const nextCaption=$('main').querySelector('.survey-presenter');if(previousCaption&&nextCaption&&previousCaption.textContent===nextCaption.textContent)nextCaption.replaceWith(previousCaption);
    surveyScreenLayout();

    if(m.gameId==='stupidity'){const key=m.id+':'+m.serial;if(key!==cosKey){cosKey=key;cosSelected=[];cosStarCard=null;cosDeckState={};}mountCosDeck($('main'),cosDeckState);cosPaint();}
    if(offline)$('main').querySelectorAll('button,input,select').forEach(el=>el.disabled=true);
    for(const d of drafts){const el=$(d.id);if(el){el.value=d.value;if(d.focused){el.focus({preventScroll:true});try{el.setSelectionRange(d.start,d.end);}catch{}}}}
    if(reviewDraft){const d=$('main').querySelector('.sheep-live details');if(d)d.open=!!reviewDraft.open;if($('lanSheepOwner')&&reviewDraft.owner)$('lanSheepOwner').value=reviewDraft.owner;for(const row of reviewDraft.rows){const el=[...$('main').querySelectorAll('[data-sheep-review-mode],[data-sheep-review-answer]')].find(e=>row.mode?e.dataset.sheepReviewMode===row.mode:e.dataset.sheepReviewAnswer===row.id);if(el)el.value=row.value;}}
    paintGuessPending();refreshClock();
  }
  const holdingMessages=['Shuffling the deck…','Turning off filters…','Lowering the tone…','Removing basic decency…','Preparing terrible choices…','Warming up the host…','Ignoring better judgement…','Loading utter bollocks…','Hiding the evidence…','Pretending this is respectable…','Adding unnecessary filth…','Finalising tonight’s nonsense…'];
  const surveyHoldingMessages=["Warming up the buzzers…","Polishing the survey board…","Counting the imaginary money…","Checking Jerry's cue cards…","Giving Janine the last word…","Untangling the studio cables…","Dusting off the top answers…","Testing the big red X…","Hiding tonight's bonus money…","Asking the audience to settle down…","Practising our dramatic pauses…","Getting ready for Survey Says!"];
  function refreshClock(){const m=state?.match;if(m?.gameId==='sheep'&&m.phase==='loading'){const el=$('main').querySelector('[data-sheep-holding]');if(el){const lines=globalThis.PAPBSheepDialogue.loading;el.textContent=lines[Math.floor(Math.max(0,Date.now()-clockOffset-m.loadingStarted)/1800)%lines.length];}return;}if(m?.gameId==='fortunes'&&m.phase==='loading'){const el=$('main').querySelector('[data-survey-holding-message]');if(el){const elapsed=Math.max(0,Date.now()-clockOffset-m.loadingStarted),line=surveyHoldingMessages[Math.floor(elapsed/1800)%surveyHoldingMessages.length];if(el.textContent!==line)el.textContent=line;}return;}if(m?.gameId==='stupidity'&&m.phase==='loading'){const el=$('main').querySelector('[data-cos-holding-message]');if(el){const elapsed=Math.max(0,Date.now()-clockOffset-m.loadingStarted),line=holdingMessages[Math.floor(elapsed/1800)%holdingMessages.length];if(el.textContent!==line)el.textContent=line;}return;}if(!state?.match?.deadline||state.match.paused)return;const left=Math.max(0,Math.ceil((state.match.deadline+clockOffset-Date.now())/1000));document.querySelectorAll('[data-clock]').forEach(el=>{el.textContent=left+'s';el.classList.toggle('urgent',left<=5);});}
  setInterval(refreshClock,200);
  window.lanSkipSurveyLoading=()=>notify('The show starts automatically.');window.lanSkipSurveyScene=()=>cmd('skipScene');window.lanPauseSurvey=()=>cmd('pause');window.lanOpeningTeam=t=>cmd('openingTeam',t);window.lanCaptainColour=colour=>cmd('captainColour',colour);window.lanConfirmCaptainColour=()=>cmd('confirmCaptainColour');window.spinSurveyBonus=()=>cmd('bonusSpin');

  let dbDraftKey='',dbFace=2,dbQty=1,dbTargets=[],dbCovered=false,dbMotion=false,dbShake=0,dbMotionAt=0;
  const dbFaceGlyph=['','⚀','⚁','⚂','⚃','⚄','⚅'];
  const dbCards={peek:['Sneak Peek','Inspect one random die from an opponent.'],borrow:['Borrow','Temporarily borrow one die.'],swap:['Double Vision','Swap equal-sized hands. Both retain their knowledge.'],double:['Double Trouble','Inspect one die from each of two opponents.'],reroll:['Shake Up','Reroll your entire hand.'],cannon:['Loose Cannon','Reroll one die from everyone.'],odds:['Number Cruncher','Unlock private probability estimates.'],goldrush:['Gold Rush','On a legal turn, roll an extra public die and raise on that face.']};
  const dbColour=p=>PAPBCosmetics.catalogue.find(x=>x.id===PAPBAvatar.colourId(p?.avatar))?.colour||'#c0a667';
  const dbDie=(v,col='#e6c477',match=false)=>'<span class="db-die '+(match?'db-match':'')+'" style="--die:'+esc(col)+'">'+(dbFaceGlyph[v]||'?')+'</span>';
  const dbName=(s,i)=>esc(s.players[i]?.name||'Player');
  const dbButton=(text,call,disabled=false,extra='')=>'<button class="btn '+extra+'" '+(disabled?'disabled':'')+' onclick="'+call+'">'+text+'</button>';
  const dbAct=(a,v)=>cmd('diceAction',{action:a,...v});
  window.lanDiceLaunch=()=>{const config={startingDice:Number($('dbStartDice').value),recordFamily:$('dbFamily').checked};for(const k of ['twists','golden','exact','voice','subtitles','animations','sound'])config[k]=$('dbOpt-'+k).checked;launchConfigured(config);};
  window.lanDiceAction=(a,i)=>{if(state?.match?.gameId!=='dicebluff')return;if(a==='inspect'){const d=state.match.private?.golden[i];if(d)dbAct(a,{id:d.id});}else if(a==='raise')dbAct(a,{q:dbQty,f:dbFace});else if(a==='resolve')dbAct(a,{targets:dbTargets});else dbAct(a,{});};
  window.lanDiceHost=a=>{if(a==='diceAbort'&&!confirm('End Dice Bluff?'))return;cmd(a);};
  window.lanDiceFace=f=>{const m=state?.match;if(!m?.private?.minimum[f-1])return;dbFace=f;dbQty=Math.min(m.dice.total,Math.max(dbQty,m.private.minimum[f-1]));drawDiceBluff(m);};
  window.lanDiceQty=d=>{const m=state?.match;if(!m)return;dbQty=Math.max(m.private.minimum[dbFace-1]||1,Math.min(m.dice.total,dbQty+d));drawDiceBluff(m);};
  window.lanDiceTarget=i=>{const m=state.match,need=m.dice.twist==='double'?2:1;dbTargets=dbTargets.includes(i)?dbTargets.filter(x=>x!==i):[...dbTargets,i].slice(-need);drawDiceBluff(m);};
  window.lanDiceCover=()=>{dbCovered=!dbCovered;drawDiceBluff(state.match);};
  window.lanDiceMotion=async()=>{try{if(typeof DeviceMotionEvent==='undefined')throw Error();if(typeof DeviceMotionEvent.requestPermission==='function'&&await DeviceMotionEvent.requestPermission()!=='granted')throw Error();dbMotion=true;notify('Shake your phone to roll. The button remains available.');}catch{notify('Motion unavailable. Use Roll dice.');}};
  window.addEventListener('devicemotion',e=>{const m=state?.match;if(!dbMotion||m?.gameId!=='dicebluff'||m.paused||offline||m.phase!=='roll'||m.playerIndex<0||m.dice.rolled.includes(m.playerIndex))return;const a=e.accelerationIncludingGravity;if(!a)return;const t=Date.now();if(Math.hypot(a.x||0,a.y||0,a.z||0)>18){if(t-dbMotionAt>500)dbShake=t;dbMotionAt=t;if(t-dbShake>500){dbMotion=false;dbAct('roll',{});}}});
  function dbTable(s){
    const players=s.players,active=players.filter(p=>p.handCount>0),final=s.showdown&&active.length===2,shown=final?active:players,bid=s.bid;
    const match=v=>v===bid?.f||(!s.lastStand&&bid?.f!==1&&v===1);
    const count=s.revealed.flatMap(x=>x.dice).filter(d=>match(d.value)).length;
    const revealed=['reveal','settle','result','end'].includes(s.phase);
    let h='<div class="db-table '+(final?'showdown':s.golden.length?'golden':'')+'"><div class="db-centre"><small>ROUND '+s.round+' · '+s.total+' DICE</small><b>'+(final?'FINAL SHOWDOWN':s.golden.length?'GOLDEN ROUND':'DICE BLUFF')+'</b><small>'+(s.lastStand?'LAST STAND · ONES NOT WILD':'ONES ARE WILD')+'</small>'+(bid?'<strong>'+bid.q+' × '+dbDie(bid.f)+'</strong><small>'+dbName(s,bid.actor)+'</small>':'')+(revealed&&bid?'<strong>'+count+' / '+bid.q+'</strong><small>MATCHING DICE</small>':'')+'</div>';
    shown.forEach((p,j)=>{const a=-Math.PI/2+j*2*Math.PI/shown.length,x=final?(j?83:17):50+36*Math.cos(a),y=final?53:53+28*Math.sin(a),r=s.revealed.find(x=>x.id===p.id);h+='<div class="db-seat '+(!p.lives?'out ':'')+(s.turn===p.id?'active ':'')+(s.revealed.at(-1)?.id===p.id?'spot':'')+'" style="left:'+x+'%;top:'+y+'%;--pc:'+dbColour(p)+'">'+avatarMarkup(p.avatar)+'<b>'+esc(p.name)+'</b><small>'+p.lives+' dice</small>'+(r?'<div class="db-hand">'+r.dice.map(d=>dbDie(d.value,dbColour(players[d.owner]),match(d.value))).join('')+'</div>':p.lives?'<div class="db-cup"></div>':'')+'</div>';});
    h+='</div>';if(final&&players.length>2)h+='<div class="db-spectators">Spectators: '+players.filter(p=>!active.includes(p)).map(p=>esc(p.name)).join(' · ')+'</div>';
    if(s.golden.length){const g=s.revealed.find(x=>x.id===-1)?.dice||s.golden;h+='<div class="db-hand db-gold">Golden dice '+g.map(d=>dbDie(d.value)).join('')+'</div>'}
    return h;
  }
  function dbVerdict(s){const r=s.result;if(!r)return '';const p=s.players[r.loser??r.gainer];return '<div class="db-verdict"><h2>'+(r.gainer!==null?'SPOT ON!':r.exact?'NOT EXACT':r.count>=s.bid.q?'THE BID STANDS!':'BLUFF CAUGHT!')+'</h2><p>'+dbName(s,s.bidder??s.bid.actor)+' bid '+s.bid.q+' × '+dbFaceGlyph[s.bid.f]+'. '+dbName(s,r.challenger)+' called '+(r.exact?'Spot On':'Bluff')+'.</p><strong>'+r.exactCount+' matching faces'+(r.wildCount?' + '+r.wildCount+' wild ones':'')+' = '+r.count+'</strong><p>'+esc(p.name)+' '+(r.gainer!==null?'gains':'loses')+' a die · '+r.before+' → '+r.after+'</p>'+(s.phase==='end'?'<h2>'+(s.winner===null?'Joint lead · match ended':'👑 '+dbName(s,s.winner)+' wins!')+'</h2>':'')+'</div>';}
  function dbPhone(m){
    const s=m.dice,p=s.players[m.playerIndex],v=m.private;if(!p||!v)return '<p>Watch the TV.</p>';
    const turn=s.turn===p.id,disabled=m.paused||offline,known=v.knowledge||[],card=dbCards[s.twist]||['Twist',''];
    let h='<div class="db-phone"><h2>'+avatarMarkup(p.avatar)+' '+esc(p.name)+'</h2><p>'+p.lives+' dice · '+s.total+' total · Round '+s.round+'</p>';
    if(!p.lives)return h+'<p>You are eliminated. Watch the table.</p></div>';
    const own=known.filter(d=>d.holder===p.id),other=known.filter(d=>d.holder!==p.id&&d.owner!==-1);
    if(s.phase!=='roll'||s.rolled.includes(p.id)){h+='<div class="db-hand"><b>My dice</b>'+own.map(d=>dbDie(dbCovered?null:d.value,dbColour(s.players[d.owner]))).join('')+'</div>';if(other.length)h+='<div class="db-hand"><b>Known opponent dice</b>'+other.map(d=>dbDie(dbCovered?null:d.value,dbColour(s.players[d.holder]))).join('')+'</div>';if(v.golden.length)h+='<div class="db-hand"><b>Golden dice</b>'+v.golden.map(d=>dbDie(dbCovered?null:d.value)).join('')+'</div>';h+='<button class="chip" onclick="lanDiceCover()">'+(dbCovered?'Show':'Cover')+' private dice</button>';}
    if(s.bid)h+='<p>Current bid: <b>'+s.bid.q+' × '+dbFaceGlyph[s.bid.f]+'</b> by '+dbName(s,s.bid.actor)+'</p>';
    if(s.phase==='roll'&&!s.rolled.includes(p.id))h+=dbButton('🎲 Roll dice',"lanDiceAction('roll')",disabled)+'<button class="chip" onclick="lanDiceMotion()">Enable phone shake</button>';
    else if(s.phase==='inspect'&&v.golden.filter(d=>d.value!==null).length<2)h+='<p>Choose two golden dice to inspect privately.</p><div class="db-hand">'+v.golden.map((d,i)=>dbButton(d.value?dbFaceGlyph[d.value]:'?', "lanDiceAction('inspect',"+i+")",disabled||d.value!==null)).join('')+'</div>';
    else if(turn&&s.phase==='twistDraw')h+=dbButton('Draw twist',"lanDiceAction('flip')",disabled);
    else if(turn&&s.phase==='twist'){const need=s.twist==='double'?2:['peek','borrow','swap'].includes(s.twist)?1:0;h+='<h3>'+esc(card[0])+'</h3><p>'+esc(card[1])+'</p><div class="db-hand">'+(v.eligible||[]).map(i=>dbButton(dbName(s,i),"lanDiceTarget("+i+")",disabled,dbTargets.includes(i)?'':'secondary')).join('')+'</div>'+dbButton('Use twist',"lanDiceAction('resolve')",disabled||dbTargets.length!==need);}
    else if(s.phase==='bid'&&turn){const min=v.minimum[dbFace-1];h+='<h3>Your turn</h3>'+(v.goldReady?dbButton('Gold Rush',"lanDiceAction('goldrush')",disabled):'')+(s.goldLock?'<p>Gold Rush: you must bid '+dbFaceGlyph[s.goldLock.face]+'</p>':'')+'<div class="db-hand">'+[1,2,3,4,5,6].map(f=>dbButton(dbFaceGlyph[f],"lanDiceFace("+f+")",disabled||v.minimum[f-1]===null,dbFace===f?'':'secondary')).join('')+'</div><div class="db-hand">'+dbButton('−','lanDiceQty(-1)',disabled||!min||dbQty<=min,'secondary')+'<strong>'+dbQty+'</strong>'+dbButton('+','lanDiceQty(1)',disabled||!min||dbQty>=s.total,'secondary')+'</div><p>'+known.filter(d=>d.value===dbFace||(!s.lastStand&&dbFace!==1&&d.value===1)).length+' known matches · '+(s.total-known.length)+' unknown</p>'+(v.odds&&v.probabilities?'<p>Estimated chance: '+(v.probabilities[dbFace-1]?.[dbQty-1]??0)+'%</p>':'')+dbButton('Raise bid',"lanDiceAction('raise')",disabled||!min||dbQty<min)+dbButton('BLUFF!',"lanDiceAction('bluff')",disabled||!s.bid||!!s.goldLock,'danger');}
    else if(!['result','end'].includes(s.phase))h+='<p>Waiting for '+(s.phase==='roll'?'other players':s.phase==='reveal'||s.phase==='settle'?'the reveal':dbName(s,s.turn))+'…</p>';
    if(v.exactEligible)h+=dbButton('SPOT ON! · Exact total',"lanDiceAction('exact')",disabled,'secondary');
    if(s.result)h+=dbVerdict(s);return h+'</div>';
  }
  function drawDiceBluff(m){
    const s=m.dice,v=m.private,key=m.id+':'+s.serial+':'+m.playerIndex;
    if(dbDraftKey!==key){dbDraftKey=key;dbTargets=[];dbCovered=false;if(v){dbFace=[2,3,4,5,6,1].filter(f=>v.minimum[f-1]!==null).sort((a,b)=>v.minimum[a-1]-v.minimum[b-1])[0]||2;dbQty=v.minimum[dbFace-1]||1;}}
    document.body.dataset.game='yes';document.body.dataset.pavLanTv=role==='tv'?'yes':'no';document.body.dataset.screen='game';document.body.dataset.view=viewMode;delete document.body.dataset.surveyTeam;document.body.dataset.surveyTv='no';document.body.dataset.surveyPhone='no';document.body.dataset.cosTv='no';$('nav').innerHTML='';$('previewbar').innerHTML='';
    let h='<section class="db-live">'+(offline?'<p class="notice">Connection lost · reconnecting…</p>':'')+(m.paused?'<p class="notice">Paused</p>':'');
    if(m.mainScreen){h+=dbTable(s);if(s.phase==='twistDraw'||s.phase==='twist')h+='<h2>'+dbName(s,s.turn)+' · '+(s.phase==='twistDraw'?'Twist draw':esc(dbCards[s.twist]?.[0]||'Twist'))+'</h2>';if(s.events.length)h+='<p>'+s.events.map(e=>dbName(s,e.actor)+' · '+esc(dbCards[e.card]?.[0]||e.card)+(e.targets.length?' → '+e.targets.map(i=>dbName(s,i)).join(', '):'')).join(' | ')+'</p>';if(m.caption&&m.settings.subtitles)h+='<p class="db-caption">'+esc(m.caption)+'</p>';h+=dbVerdict(s);}
    if(!m.mainScreen||role==='host'&&m.playerIndex>=0)h+=dbPhone(m);
    if(role==='host')h+='<div class="db-host">'+(s.phase==='result'?dbButton('Next round',"lanDiceHost('diceNext')",offline||m.paused):'')+(m.done?dbButton('Return to lobby',"lanDiceHost('diceReturn')",offline):dbButton(m.paused?'Resume':'Pause',"lanDiceHost('dicePause')",offline,'secondary')+dbButton('End game',"lanDiceHost('diceAbort')",offline,'secondary'))+'</div>';
    $('main').innerHTML=h+'</section>';mountMatchConsole(m);surveyScreenLayout();
  }

  function cmd(type,value){const m=state?.match;if(!m)return Promise.resolve(false);return send('matchCommand',{type,value,matchId:m.id,serial:m.serial,phase:m.phase,round:m.round,finaleIndex:m.finaleIndex,revision:state.revision});}
  window.lanSheepCommand=(type,value)=>cmd(type,value);window.lanSheepSubmit=()=>cmd('sheepSubmit',$('lanSheepAnswer')?.value||'');window.lanSheepChoice=el=>cmd('sheepSubmit',state.match.choices[Number(el.dataset.sheepChoice)]);window.lanSheepAbort=()=>{if(confirm('End this game?'))cmd('sheepAbort');};window.lanSheepReview=uphold=>{const corrections={};const scope=document.querySelector('.pav-game-menu')||document;for(const el of scope.querySelectorAll('[data-sheep-review-mode]')){const id=el.dataset.sheepReviewMode;if(el.value==='invalid')corrections[id]=null;else if(el.value==='accept'){const a=[...scope.querySelectorAll('[data-sheep-review-answer]')].find(x=>x.dataset.sheepReviewAnswer===id);if(!a?.value.trim()){notify('Enter the accepted answer.');return;}corrections[id]=a.value.trim();}}const v=scope.querySelector('#lanSheepOwner')?.value||'auto';cmd('sheepReview',{uphold,corrections,sheep:v==='none'?null:v});};
  function cosPaint(){const m=state?.match,required=m?.phase==='submit'?m.slotTypes?.[cosSelected.length]:null;if(!cosSelected.includes(cosStarCard))cosStarCard=null;for(const el of document.querySelectorAll('[data-cos-card]')){const i=cosSelected.indexOf(Number(el.dataset.cosCard));if(el.dataset.baseDisabled===undefined)el.dataset.baseDisabled=el.disabled?'1':'0';const blocked=i<0&&!!required&&required!=='any'&&el.dataset.cosType!==required;el.disabled=el.dataset.baseDisabled==='1'||blocked;el.style.opacity=blocked?'.45':'';el.style.outline=i>=0?'3px solid #e4aa42':'';el.style.outlineOffset=i>=0?'-3px':'';el.setAttribute('aria-pressed',String(i>=0));if(!el.dataset.originalText)el.dataset.originalText=el.textContent;el.textContent=(i>=0?(i+1)+'. ':'')+(cosStarCard===Number(el.dataset.cosCard)?'★ ':'')+el.dataset.originalText;el.classList.toggle('cos-star-selected',cosStarCard===Number(el.dataset.cosCard));if(i>=0)el.dataset.order=String(i+1);else delete el.dataset.order;}const sb=$('cosStar');if(sb){sb.disabled=!!m?.paused||!m?.starsRemaining||!cosSelected.length;sb.textContent=cosStarCard!==null?'★ Star attached · tap to remove':'☆ Secret star · '+m.starsRemaining+' left';sb.setAttribute('aria-pressed',String(cosStarCard!==null));}const b=$('cosSubmit');if(b){const n=Number(document.querySelector('[data-cos-card]')?.dataset.cosLimit||1),refresh=state?.match?.phase==='result';b.disabled=!!m?.paused||(!refresh&&cosSelected.length!==n);b.textContent=refresh?(cosSelected.length?'Exchange '+cosSelected.length+' card'+(cosSelected.length===1?'':'s'):'Keep hand / ready'):cosSelected.length===n?'Lock answer':('Pick '+(cosSelected.length+1)+' / '+n);}}
  window.cosPick=(el,id,n)=>{if(el.disabled||state?.match?.paused)return;const m=state?.match,i=cosSelected.indexOf(id);if(i>=0){cosSelected=m?.phase==='submit'?cosSelected.slice(0,i):cosSelected.filter(x=>x!==id);}else if(cosSelected.length<n){const required=m?.phase==='submit'?m.slotTypes?.[cosSelected.length]:null;if(required&&required!=='any'&&required!==el.dataset.cosType){notify('Match the colour of the blank.');return;}cosSelected.push(id);}cosPaint();};
  window.cosToggleStar=()=>{const m=state?.match;if(m?.phase!=='submit'||m.paused||!m.starsRemaining||!cosSelected.length)return;const last=cosSelected.at(-1);cosStarCard=cosStarCard===last?null:last;cosPaint();};window.cosSubmit=()=>{const refresh=state?.match?.phase==='result';cmd(refresh?'exchange':'submit',refresh?cosSelected.slice():{cards:cosSelected.slice(),starCard:cosStarCard});};window.cosVote=id=>cmd('vote',id);window.cosAdvance=()=>cmd('advance');window.cosPause=()=>cmd('pause');window.cosSkip=()=>cmd('advance','skip');
  beginShow=()=>cmd('beginShow');
  buzzPlayer=()=>cmd('buzz');
  submitGuess=async e=>{e?.preventDefault();const el=$('guess'),value=el?.value.trim(),windowId=state?.match?.actionWindow;if(!value||!windowId||busy||guessPending||offline)return;
    guessPending=true;paintGuessPending();
    try{const accepted=await cmd('guess',value);if(accepted&&state?.match?.actionWindow===windowId&&$('guess')?.value.trim()===value)$('guess').value='';}
    finally{guessPending=false;paintGuessPending();}
  };
  choice=v=>cmd('choice',v);
  sendSuggestion=e=>{e.preventDefault();const el=$('suggestion');if(el?.value.trim()){cmd('suggest',el.value.trim());el.value='';}};
  retractSuggestion=j=>cmd('retract',j);lockSuggestion=j=>cmd('lock',j);
  resolveReview=i=>cmd('review',i);revealNext=()=>cmd('revealNext');revealRest=()=>cmd('revealRest');nextRound=()=>cmd('nextRound');
  finalePick=(slot,id)=>cmd('finalePick',[slot,id]);confirmFinalists=()=>cmd('confirmFinalists');beginFinale=()=>cmd('beginFinale');
  finaleSend=e=>{e.preventDefault();const el=$('finaleInput');if(el?.value.trim()){cmd('finaleAnswer',el.value.trim());el.value='';}};finaleSkip=()=>cmd('finaleAnswer','');
  finishMatch=()=>cmd('finishMatch');gameReact=v=>cmd('gameReact',v);
let tvActivation=null;
  function paintTVActivation(){
    if(role!=='tv'||!state||offline||updating){tvActivation?.remove();tvActivation=null;return;}
    const sound=!!state.lobbyAudio&&(!audioCtx||audioCtx.state!=='running'||lobbyAudioBlocked);
    const full=!!document.fullscreenElement||Math.abs(window.innerHeight-(window.screen?.height||0))<6;
    const insideButton=$('main')?.querySelector('.pav-tv-fullscreen');
    if(insideButton&&!full&&!devScreen){tvActivation?.remove();tvActivation=null;return;}
    const wantFull=!devScreen&&!full&&!!document.documentElement.requestFullscreen;
    if(!sound&&!wantFull){tvActivation?.remove();tvActivation=null;return;}
    if(!tvActivation){tvActivation=document.createElement('button');tvActivation.type='button';tvActivation.className='chip pav-tv-fullscreen';tvActivation.style.cssText='position:fixed;top:max(12px,calc((100dvh - 100vw * 9 / 16) / 2 + 12px));right:max(16px,calc((100vw - 100dvh * 16 / 9) / 2 + 16px));z-index:2147480000;background:#192944a0;color:white;border:1px solid #ffffff30;min-height:42px;padding:8px 12px';tvActivation.addEventListener('click',()=>{
      if(!devScreen&&!document.fullscreenElement&&document.documentElement.requestFullscreen)try{document.documentElement.requestFullscreen().catch(()=>{});}catch{}
      lobbyAudioBlocked=false;unlockAudio();const p=audioCtx?.resume();if(p?.then)p.then(()=>{syncMusic();refreshLobbyAudio();paintTVActivation();}).catch(()=>{});else{syncMusic();refreshLobbyAudio();paintTVActivation();}
    });document.body.append(tvActivation);}
    const stage=$('adventureFrame')?.contentDocument?.querySelector('.stage')||$('main')?.querySelector('.party-stage,.survey-tv,.cos-tv-stage');const b=stage?.getBoundingClientRect();if(b&&b.width>0){tvActivation.style.top=Math.max(8,b.top+12)+'px';tvActivation.style.right=Math.max(12,innerWidth-b.right+16)+'px'}tvActivation.innerHTML=wantFull?fullScreenIcon():'🔊';tvActivation.title=sound?(wantFull?'Enter full screen and enable sound':'Enable TV sound'):'Enter full screen';tvActivation.setAttribute('aria-label',tvActivation.title);
  }
  window.addEventListener('resize',paintTVActivation);
  document.addEventListener('fullscreenchange',paintTVActivation);
    window.lanSound=el=>{unlockAudio();if(audioCtx?.state==='running')el.hidden=true;else audioCtx?.resume()?.then(()=>{if(audioCtx.state==='running'){el.hidden=true;syncMusic();duckMusic();}}).catch(()=>{});};
  document.addEventListener('pointerdown',()=>{if(role==='tv'&&(!audioCtx||audioCtx.state!=='running'||lobbyAudioBlocked)){lobbyAudioBlocked=false;unlockAudio();audioCtx?.resume()?.then(()=>{syncMusic();refreshLobbyAudio();paintTVActivation();}).catch(()=>{});}},{passive:true});
  window.lanReturn=()=>{if(state?.match?.done||confirm('End the match for everyone?'))cmd('return');};
  setPreviewPlayer=()=>{};devSkipRound=devSkipFinale=()=>{};
  const originalDesiredMusic=desiredMusic;
  desiredMusic=()=>tab==='game'?originalDesiredMusic():tab==='lobby'&&state?.lobbyAudio&&state?.setup?.screen!=='guide'?originalDesiredMusic():'';
  

  idleControls=function(){
    const i=selfIndex(),p=state?.roster[i];if(!p)return '';
    const v=lobbyVotes[state.selectedGame]?.[i]||'undecided';
    return '<section class="panel idlepanel"><div class="row"><div><div class="eyebrow">WAITING ROOM</div><h2>Make some noise!</h2></div><div class="avatarwrap" id="phoneavatar"><div'+avatarStyle(i)+'>'+avatarMarkup(p.avatar)+'</div>'+reactHTML(i)+'</div></div><div class="emotegrid">'+reactions.map(e=>'<button class="chip" onclick="lobbyReact(\''+e+'\')">'+e+'</button>').join('')+'</div><div class="actiongrid">'+Object.entries(avatarActions).map(([k,a])=>'<button class="chip" onclick="lobbyReact(\''+k+'\')">'+a.icon+' '+a.label+'</button>').join('')+'</div>'+'</section>';
  };
  window.lanRemove=id=>{if(confirm('Remove this device from the party?'))send('kickParty',id)};
  window.lanTransferHost=()=>{if(!canChoose()||state.match)return;const eligible=state.roster.filter(p=>p.online&&!p.bot&&!p.partyHost);modal('<h2>Change host</h2><p class="muted">Choose a connected player.</p>'+eligible.map(p=>'<button class="directoryrow" onclick="lanConfirmTransfer(\''+p.id+'\')">'+esc(p.name)+'</button>').join('')+(!eligible.length?'<p>No other connected players.</p>':'')+'<button class="btn secondary" onclick="closeModal()">Cancel</button>');};
  window.lanConfirmTransfer=id=>{const p=state.roster.find(x=>x.id===id);if(!p)return;modal('<h2>Change host?</h2><p>Pass host controls to '+esc(p.name)+'?</p><div class="actions"><button class="btn" onclick="lanExecuteTransfer(\''+id+'\')">Confirm change host</button><button class="btn secondary" onclick="closeModal()">Cancel</button></div>');};
  window.lanExecuteTransfer=id=>{closeModal();send('transferHost',id);};
  cardsStatsData=()=>({...state?.cardsStats||{played:0,champions:[],players:[],totalCash:0},mode:state?.cardsRecordMode||'test'});
  window.phoneDestination=id=>{if(role==='tv'||!state||!['lobby','glory','bloobie','party'].includes(id))return;if(state.match){if(id==='party')toggleGamePartyMenu();return;}if(id==='party'&&phonePage==='party')id='lobby';if(id!==phonePage)nameDraft=null;phonePage=id;renderPartyLobby();window.scrollTo(0,0);};
  const devKey=()=> 'pav-dev-profile-'+(state?.self?.profileId||'none');const isDev=()=>{try{return localStorage.getItem(devKey())==='1'}catch{return false}};
  window.lanDevMode=on=>{try{localStorage.setItem(devKey(),on?'1':'0')}catch{}renderPartyLobby();};
  function reportVoiceEvent(cue,m,status){if(m?.id&&cue?.id)request('voice-observation',{match:m.id,cue:cue.id,status}).catch(()=>{});}
  window.cosFlagContent=()=>{const m=state?.match;if(!['stupidity','fortunes'].includes(m?.gameId)||!m.flaggable?.length)return;modal('<h2>Report game content</h2><p class="small muted">Choose a question or answer for later review.</p><select class="field" id="cosFlagItem">'+m.flaggable.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.kind+': '+x.text)+'</option>').join('')+'</select><input class="field" id="cosFlagReason" maxlength="140" placeholder="Reason (optional)"><button class="btn" id="cosFlagSend">Submit report</button>');$('cosFlagSend').onclick=async()=>{try{await request('content-flag',{match:m.id,serial:m.serial,id:$('cosFlagItem').value,reason:$('cosFlagReason').value});closeModal();notify('Content flagged for review.')}catch(e){notify(e.message)}};};
  window.lanFlagAudio=async()=>{if(document.querySelector('.pav-audio-report'))return;try{const data=await request('voice-flags');if(!data.clips.length){notify('No recent voice clips yet.');return;}const layer=document.createElement('section');layer.className='pav-audio-report';layer.setAttribute('role','dialog');layer.setAttribute('aria-label','Report presenter audio');layer.innerHTML='<div class="row"><h2>Report audio</h2><button class="chip" aria-label="Close audio reporting">✕</button></div><p>Select the clip that needs attention.</p><div class="pav-report-list"></div><label>Reason<select class="field" id="pav-report-reason"><option>Poor pronunciation</option><option>Awkward delivery</option><option>Missing audio</option><option>Clipped or cut off</option><option>Wrong audio</option><option>Other</option></select></label><input class="field" id="pav-report-note" maxlength="140" placeholder="Optional notes"><button class="btn" disabled>Report selected clip</button>';const close=layer.querySelector('button'),submit=layer.querySelector('.btn');close.onclick=()=>layer.remove();for(const [i,clip] of data.clips.entries()){const label=document.createElement('label');label.className='pav-report-row';const radio=document.createElement('input');radio.type='radio';radio.name='pav-report-clip';radio.value=clip.id;radio.onchange=()=>{submit.disabled=false;if(clip.status==='missing')layer.querySelector('select').value='Missing audio'};const content=document.createElement('span');content.textContent=clip.text;const meta=document.createElement('small');meta.textContent='Voice '+clip.slot+' · '+(clip.status==='missing'?'Missing audio':'Prepared clip');content.append(meta);label.append(radio,content);layer.querySelector('.pav-report-list').append(label);}submit.onclick=async()=>{const selected=layer.querySelector('input[type=radio]:checked');if(!selected)return;submit.disabled=true;try{await request('voice-flags',{id:selected.value,reason:layer.querySelector('select').value+' '+layer.querySelector('#pav-report-note').value});layer.remove();notify('Audio flagged for Voice Studio.');}catch(e){notify(e.message);submit.disabled=false;}};document.body.append(layer);}catch(e){notify(e.message)}};
  function syncSharedPause(m){let o=document.querySelector('.pav-shared-pause');if(!m?.paused){o?.remove();return;}if(!o){o=document.createElement('div');o.className='pav-paused-overlay pav-shared-pause';o.innerHTML='<strong>Ⅱ</strong><span>GAME PAUSED</span>';document.body.append(o);}if(role!=='tv'){o.style.pointerEvents='auto';if(!o.querySelector('button')){const b=document.createElement('button');b.className='btn secondary pav-pause-menu-open';b.textContent='☰';b.setAttribute('aria-label','Party management');b.onclick=()=>toggleGamePartyMenu();b.style.pointerEvents='auto';o.append(b)}}}
  function syncAnswerReactions(m){const root=$('main'),bar=root.querySelector('.pav-match-reactions');if(!bar||m.gameId!=='fortunes')return;const r=m.answerReaction,key=JSON.stringify(r);if(bar.dataset.answerKey===key)return;bar.dataset.answerKey=key;bar.innerHTML=r?'<div class="ss-answer-react-title">'+esc(r.answer)+' · What do you think?</div><div class="ss-answer-react">'+[['good','👍 Good answer!'],['bad','👎 Bad answer'],['neutral','No reaction']].map(([k,t])=>'<button aria-pressed="'+(r.selected===k)+'" data-answer-kind="'+k+'">'+t+'</button>').join('')+'</div>':phoneReactionStrip().replaceAll('lobbyReact(', 'gameReact(');if(r)for(const b of bar.querySelectorAll('[data-answer-kind]'))b.onclick=()=>cmd('answerReact',{id:r.id,kind:b.dataset.answerKind});}
  window.pavPartyControl=async action=>{const m=state?.match;if(!m)return;if(action==='finish'&&!confirm('End this match and save the results earned so far?'))return;if(action==='abandon'&&!confirm(m.done?'Return everyone to the lobby?':'Return everyone to the lobby without saving this match?'))return;if(action==='leave'&&!confirm('Leave your controller? The match continues. You may need to rejoin for your turn.'))return;document.querySelector('.pav-game-menu')?.remove();if(await send('partyControl',{matchId:m.id,action})&&action==='requestPause')notify('Pause requested.');};
  function compactHeader(shell,own,m){if(!shell)return;shell.classList.add('pav-compact');const top=shell.querySelector('.pav-phone-top');if(!top)return;let id=top.querySelector('.pav-compact-identity');if(!id){id=document.createElement('div');id.className='pav-compact-identity';top.prepend(id);}const extra=m.gameId==='dicebluff'?(m.dice?.players[m.playerIndex]?.lives??0)+' dice':m.gameId==='avalie'?'Tile '+(m.adventure?.players.find(p=>p.id===m.selfId)?.pos??0):'£'+((m.personalCash||0)/100).toLocaleString('en-GB');const markup=avatarMarkup(own.avatar)+'<span>'+esc(own.name)+' · '+esc(extra)+'</span>';if(id.innerHTML!==markup)id.innerHTML=markup;}
  function toggleGamePartyMenu(){
    const old=document.querySelector('.pav-game-menu');if(old){old.remove();return}
    const menu=document.createElement('section');menu.className='pav-game-menu';menu.setAttribute('role','dialog');menu.setAttribute('aria-label','Party management');
    menu.innerHTML='<div class="row"><h1>Party management</h1><button class="pav-icon-button" aria-label="Close party management" onclick="phoneDestination(\'party\')">✕</button></div><button class="btn" onclick="phoneDestination(\'party\')">Return to game</button>'+vibrationButton()+'<div class="panel">'+state.roster.map(p=>'<div class="row"><span>'+avatarMarkup(p.avatar)+' '+esc(p.name)+'</span><small>'+ (p.online?'Connected':'Reconnecting…')+'</small>'+(role==='host'&&p.id!==state.self.id&&!p.bot?'<button class="chip pav-menu-danger" data-kick-id="'+esc(p.id)+'" '+(state.match?'disabled title="Return to lobby before removing a contestant"':'')+'>Remove</button>':'')+'</div>').join('')+'</div><button class="btn secondary" onclick="if(confirm(\'Leave the party?\'))changeDevice()">Leave party</button>';
    const m=state.match,controls=document.createElement('div');controls.className='panel pav-common-controls';const action=(label,a,css='secondary',disabled=false)=>'<button class="btn '+css+'" '+(disabled?'disabled':'')+' onclick="pavPartyControl(&quot;'+a+'&quot;)">'+label+'</button>';if(role==='host'){const canSkip=!m.paused&&(m.gameId==='fortunes'&&['presentation','finaleReveal','finish'].includes(m.phase)||m.gameId==='stupidity'&&['reveal','votePrompt','draw'].includes(m.phase)||m.gameId==='sheep'&&['intro','roundIntro','roundtable','result','finish'].includes(m.phase));controls.innerHTML='<h2>Game controls</h2>'+(state.pauseRequest?'<p class="notice">'+esc(state.pauseRequest.name)+' requests a pause.</p>':'')+(m.done?'':action(m.paused?'Resume game':'Pause game','pause')+action('Skip current commentary','skip','secondary',!canSkip)+action('End game & save results','finish','pav-menu-save',m.gameId==='avalie'&&(!!m.gate||m.paused||m.guide!==null)))+(m.gameId==='avalie'&&m.done&&!m.finalResults?'<button class="btn" onclick="lanAdventureCommand(\'adventureFinalResults\')">View final results →</button>':'')+action(m.done?'Return to lobby':'Return to lobby without saving','abandon','pav-menu-danger')+'<p class="pav-menu-note">Family records follow the match settings. Unfinished rounds are not scored.</p>';for(const el of $('main').querySelectorAll('[data-host-menu]')){const clone=el.cloneNode(true);clone.hidden=false;clone.removeAttribute('id');if(clone.tagName==='DETAILS'){clone.open=true;clone.querySelector('summary')?.remove()}for(const b of [...clone.querySelectorAll('button')])if(/^(?:Ⅱ |▶ )?(?:pause|resume|end game|end match|return (?:everyone )?to lobby|skip commentary)$/i.test(b.textContent.trim())||/lanReturn\(|lanSheepAbort\(|diceAbort|dicePause|cosPause|lanPauseSurvey/.test(b.getAttribute('onclick')||''))b.remove();if(clone.tagName==='BUTTON'&&clone.getAttribute('onclick')==='lanSkipSurveyScene()')continue;if(clone.tagName==='BUTTON'&&!clone.textContent.includes('Skip'))continue;if(clone.querySelector('button')||clone.tagName==='BUTTON')controls.append(clone)}controls.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('button').getAttribute('onclick')?.includes('pavPartyControl')){if(!e.target.closest('details'))menu.remove()}});}else{controls.innerHTML='<h2>Game controls</h2>'+action(m.paused?'Game paused':'Pause game','pause','secondary',m.paused||m.done)+action('Leave game / party','leave','pav-menu-danger');}menu.insertBefore(controls,menu.children[1]);menu.querySelector('button[onclick*="changeDevice"]')?.remove();for(const b of menu.querySelectorAll('[data-kick-id]'))b.onclick=()=>{if(confirm('Remove this device from the party?')){menu.remove();send('kickParty',b.dataset.kickId)}};document.body.append(menu);
  }
  function markCommonHostControls(body){for(const el of body.querySelectorAll('.ss-host-tools,.pav-game-host-actions,.sheep-actions,.db-host,button[onclick="lanSkipSurveyScene()"],details:has([data-sheep-review-mode])')){el.dataset.hostMenu='true';el.hidden=true;}}
  function mountCombinedMenu(m){if(role!=='host'||!m.mainScreen)return;const root=$('main');markCommonHostControls(root);if(!root.querySelector('.pav-combined-menu-button')){const b=document.createElement('button');b.className='pav-combined-menu-button';b.textContent='☰';b.setAttribute('aria-label','Party management');b.onclick=()=>toggleGamePartyMenu();root.append(b);}}
  function mountMatchConsole(m){
    if(role==='tv')return;if(m.mainScreen){mountCombinedMenu(m);return;}
    const root=$('main');if(root.querySelector(':scope > .pav-phone-shell'))return;
    const own=state.roster[selfIndex()]||profile,g=catalog.find(x=>x[0]===m.gameId)||catalog[selectedGame];
    const body=document.createElement('div');body.className='pav-match-body';while(root.firstChild)body.append(root.firstChild);
    root.innerHTML='<div class="pav-phone-shell" data-phone-page="game" data-phone-host="'+(role==='host'?'yes':'no')+'" style="--bloobie-col:'+(m.gameId==='fortunes'&&m.teamsRevealed&&m.playerIndex>=0?teamColourHex(m.teamColours?.[m.team]||(m.team===1?'yellow':'purple')):bloobieHex(own.avatar))+'">'+phoneConsoleTop(role==='host')+'<div class="pav-phone-content"><div class="pav-match-identity"><div class="avatarwrap">'+avatarMarkup(own.avatar)+'</div><strong>'+esc(own.name)+(m.gameId==='fortunes'&&m.teamsRevealed&&m.playerIndex>=0?'<small class="pav-team-tag">TEAM '+esc(teamColourLabel(m.teamColours?.[m.team]||(m.team===1?'yellow':'purple')).toUpperCase())+'</small>':'')+'</strong>'+phoneGameLogo(g)+'</div></div></div>';
    root.querySelector('.pav-phone-content').append(body);compactHeader(root.querySelector('.pav-phone-shell'),own,m);if(role==='host')markCommonHostControls(body);if(['stupidity','fortunes'].includes(m.gameId)&&m.flaggable?.length){const flag=document.createElement('button');flag.className='pav-icon-button';flag.textContent='⚑';flag.setAttribute('aria-label','Report game content');flag.title='Report game content';flag.onclick=window.cosFlagContent;root.querySelector('.pav-phone-tools').prepend(flag);}if(isDev()){const flag=document.createElement('button');flag.className='pav-icon-button pav-audio-flag';flag.textContent='⚑';flag.setAttribute('aria-label','Report audio');flag.title='Report audio';flag.onclick=window.lanFlagAudio;root.querySelector('.pav-phone-tools').prepend(flag);}if(m.gameId==='fortunes'&&m.playerIndex>=0&&!m.done&&m.phase!=='intro'&&!m.paused){body.querySelectorAll('.waiting-emotes').forEach(el=>el.remove());const reactionsBar=document.createElement('div');reactionsBar.className='pav-match-reactions';reactionsBar.innerHTML=phoneReactionStrip().replaceAll('lobbyReact(', 'gameReact(');body.append(reactionsBar);}syncPhoneFullscreen();
  }
  window.lanGlory=()=>phoneDestination('glory');
  window.gloryScope=id=>{gloryFilter=id;renderPartyLobby();};
  window.gloryMetric=id=>{glorySort=id;renderPartyLobby();};
  window.glorySection=id=>{gloryTab=id;renderPartyLobby();};
  window.lanReady=()=>send('ready',!state.ready?.includes(state.self.id));
  window.playerNameDraft=value=>{nameDraft=value;};
  window.savePlayerName=async()=>{const name=$('editPlayerName')?.value.trim();if(!name)return;const previous=nameDraft;nameDraft=null;if(await send('renamePlayer',name)){notify('Display name saved.');renderPartyLobby();}else{nameDraft=previous;renderPartyLobby();}};
  window.showPlayerRecovery=()=>{if(!state?.self?.profileKey)return;modal('<h2>Your player recovery key</h2><p class="small muted">Keep this private. Use it on another device to recover your player profile. Anyone with this key can use your profile.</p><input class="field" readonly value="'+esc(state.self.profileKey)+'" onclick="this.select()"><button class="btn secondary" onclick="closeModal()">Close</button>');};
  function newsFor(id){return (id==='neutral'?state?.familyGlory?.all:state?.familyGlory?.games?.[id])?.news||['The first family record is waiting to be set.'];}
  function syncNews(){
    if(role!=='tv'||tab!=='lobby'||state?.setup)return;
    const bar=$('main').querySelector('.pav-glory-news'),node=bar?.querySelector('.pav-news-text');if(!node)return;
    const scope=bar.dataset.newsScope,items=newsFor(scope),signature=JSON.stringify(items),now=Date.now();
    if(scope!==newsScope||signature!==newsSignature){newsScope=scope;newsSignature=signature;newsOrder=shuffle(items);newsIndex=0;newsAt=now;}
    else if(now-newsAt>=8000&&newsOrder.length>1){newsIndex=(newsIndex+1)%newsOrder.length;newsAt=now;}
    const line=newsOrder[newsIndex]||items[0];if(node.textContent!==line){node.textContent=line;node.classList.remove('news-enter');void node.offsetWidth;node.classList.add('news-enter');}
  }
  setInterval(syncNews,500);
  window.lanDevTV=()=>{if(!dualViewEnabled)return;const existing=document.getElementById('lan-dual-pane');if(existing){window.lanCloseDual();return;}if(role!=='host'||devScreen)return;
    const panel=document.createElement('section');panel.id='lan-dual-pane';panel.innerHTML='<iframe title="Live TV preview" src="/tv?devTV=1" tabindex="-1"></iframe>';
    const toolbar=document.createElement('div');toolbar.id='lan-dual-toolbar';toolbar.setAttribute('aria-label','Developer preview controls');toolbar.style.cssText='position:fixed;inset:0 0 auto 0;margin:0;width:100%;max-width:none;min-width:0;height:48px;max-height:none;box-sizing:border-box;border:0;border-bottom:1px solid #536080;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 8px;background:#10182c;color:#dfe7fa;font-size:12px;z-index:2147483647;pointer-events:auto';
    toolbar.innerHTML='<strong>TV PREVIEW · 50/50</strong><button type="button" class="chip" style="min-height:36px;flex:none;pointer-events:auto" onclick="lanCloseDual()">Close Dual View</button>';
    document.body.append(panel,toolbar);document.body.dataset.lanDual='yes';
    // Place the control above iframe compositor layers, without blocking the phone half.
    if(typeof toolbar.showPopover==='function'){try{toolbar.setAttribute('popover','manual');toolbar.showPopover();}catch{toolbar.removeAttribute('popover');}}
  };
  window.lanCloseDual=()=>{const panel=document.getElementById('lan-dual-pane'),toolbar=document.getElementById('lan-dual-toolbar');toolbar?.remove();if(!panel){delete document.body.dataset.lanDual;return;}let devToken='';try{devToken=sessionStorage.getItem('pav-lan-dev-tv-session')||'';sessionStorage.removeItem('pav-lan-dev-tv-session');}catch{}if(devToken)fetch('/api/action',{method:'POST',headers:{Authorization:'Bearer '+devToken,'Content-Type':'application/json'},body:JSON.stringify({type:'leave'}),keepalive:true}).catch(()=>{});panel.remove();delete document.body.dataset.lanDual;window.dispatchEvent(new Event('resize'));};
    neutralLobbyStatsHTML=()=>'<div class="cos-lobby-stats"><div class="cos-stat-summary"><div><small>PARTY PLAYERS</small><b>'+state.roster.filter(p=>p.contestant).length+'</b></div><div><small>GAMES PLAYED</small><b>'+(state.surveyStats?.played||0)+' Survey Says · '+(state.cardsStats?.played||0)+' Cards</b></div><div><small>STATUS</small><b>Waiting for host</b></div></div></div>';
  openBloobiePicker=()=>phoneDestination('bloobie');
  pickBloobie=id=>{send('avatarColour',id);};
  // A TV lobby is a persistent scene, not a new page for each roster update.
  // Keep the mounted artwork (and its CSS animations) until the game/guide changes.
  function paintTVLobby(html,gameId){
    const main=$('main'),template=document.createElement('template');
    template.innerHTML=html;
    const incoming=template.content.querySelector(':scope > .party-stage')||template.content.firstElementChild;
    const current=main.querySelector(':scope > .party-stage');
    const status=template.content.lastElementChild,oldStatus=main.lastElementChild;
    const selectors=['.stage-top','.lan-join-band','.stage-voting'];
    const direct=(root,selector)=>root?.querySelector(':scope > '+selector);
    const canPatch=current&&incoming?.matches('.party-stage:not(.shared-guide)')&&
      current.matches('.party-stage:not(.shared-guide)')&&current.dataset.pavLobbyGame===gameId&&
      current.className===incoming.className&&main.children.length===2&&
      template.content.children.length===2&&direct(current,'.stage-art')&&direct(incoming,'.stage-art')&&
      selectors.every(s=>direct(current,s)&&direct(incoming,s));
    if(!canPatch){
      const previousId=current?.dataset.pavLobbyGame;
      main.replaceChildren(template.content);
      const mounted=main.querySelector(':scope > .party-stage:not(.shared-guide)');
      if(mounted){mounted.dataset.pavLobbyGame=gameId;animateLobbySwitch(mounted,previousId,gameId);}
      return;
    }
    const patch=(oldNode,newNode)=>{if(!oldNode.isEqualNode(newNode))oldNode.replaceWith(newNode);};
    // QR/address and logo are independent of player roster changes.
    patch(direct(current,'.stage-top'),direct(incoming,'.stage-top'));
    patch(direct(current,'.lan-join-band'),direct(incoming,'.lan-join-band'));
    const oldVoting=direct(current,'.stage-voting'),newVoting=direct(incoming,'.stage-voting');
    const oldChildren=Array.from(oldVoting.children),newChildren=Array.from(newVoting.children);
    if(oldChildren.length===newChildren.length&&oldChildren.every((el,i)=>el.className===newChildren[i].className)){
      oldChildren.forEach((el,i)=>{if(el.matches('.pav-glory-news')&&newChildren[i].dataset.newsScope===el.dataset.newsScope)return;patch(el,newChildren[i]);});
    }else patch(oldVoting,newVoting);
    if(oldStatus&&status)patch(oldStatus,status);
  }
  renderPartyLobby=function(){
    if(!state){unmountPhoneSettings();renderJoin();return;}
    if(role==='host'&&setupEditing){surveyScreenLayout();return;}
    const previousLobbyId=$('main').querySelector(':scope > .party-stage')?.dataset.pavLobbyGame,previousWorld=$('main').querySelector('.pav-av-world-stage')?.dataset.avWorld;
    const oldVotes=snapshotVotes(),g=catalog[selectedGame],host=role==='host',tv=role==='tv',settingsOpen=!!$('main').querySelector('.partytools')?.open,toolsOpen=!!$('main').querySelector('.lobby-tools')?.open;
    document.body.dataset.lobbyView=role;
    const roster='<section class="panel"><div class="eyebrow">LIVE DEVICES · '+state.screenCount+' TV SCREEN(S)</div><p class="small">'+(state.hostOnline?'Host connected':'Waiting for party host')+'</p>'+state.roster.map(p=>'<div class="row" style="margin:8px 0"><span>'+avatarMarkup(p.avatar)+' '+esc(p.name)+(p.partyHost?' · Host':'')+(p.bot?' · Bot':'')+'</span><span class="small muted">'+(p.online?'Connected':'Reconnecting…')+(host&&!p.partyHost&&!p.bot?' <button class="chip" onclick="lanRemove(\''+p.id+'\')">Remove</button>':'')+'</span></div>').join('')+'</section>';
    let stage=guideGame?(!tv?'<section class="panel"><h2>How to play</h2><p>Look at the TV · Page '+(guidePage+1)+'</p></section>':guideStage()):!tv?phoneLobbyCard(state.roster[selfIndex()]||profile,g,selfIndex(),host,state.familyGlory?.all?.players?.find(p=>p.key===state.self.profileId)?.cash||0):partyStage();
    if(brand.logo&&!guideGame){const logo='<img class="pav-brand-image" src="/Logo/PAPB.png" alt="Park Ave Play Box" onerror="this.remove()">';if(tv)stage=stage.replace('<span class="lobby-pill">● PARTY LOBBY</span>','<div class="pav-lobby-brand">'+logo+'<span class="lobby-pill">● PARTY LOBBY</span></div>');}
    if(tv&&!guideGame){if(!document.fullscreenElement)stage=stage.replace('<div class="stage-top">','<div class="stage-top"><button class="chip pav-tv-fullscreen" onclick="togglePhoneFullscreen()" aria-label="Toggle full screen" title="Enter full screen">'+fullScreenIcon()+'</button>');stage=stage.replace('<div class="lobby-feature">','<div class="lan-join-band"><div class="lobby-feature">').replace('<div class="stage-voting">',joinQRCard()+'</div><div class="stage-voting">');}
    if(state.setup&&!guideGame){const active=state.roster.filter(p=>p.contestant&&p.online),count=active.filter(p=>p.bot||p.partyHost||state.ready?.includes(p.id)).length;stage=tv?sharedSetupStage(g,state.setup).replace('</section>','<p class="pav-ready-label">'+count+' / '+active.length+' contestants ready</p></section>') :'<section class="pav-player-setup"><div class="eyebrow">GAME SETUP</div>'+phoneGameLogo(g)+'<p>Follow the host’s choices on the TV.</p>'+(state.setup.screen==='world'&&g[0]==='avalie'?adventureWorldLogo(state.setup.world||'classic')+'<p>Choosing our world…</p>':teamPickControl())+'<p class="pav-ready-label">'+count+' / '+active.length+' ready</p>'+(active.some(p=>p.id===state.self.id)?'<button class="btn" onclick="lanReady()">'+(state.ready?.includes(state.self.id)?'✓ Ready · Undo': '✓ I’m ready')+'</button>':'')+'</section>';}
    if(tv&&!guideGame&&!state.setup){const temp=document.createElement('template');temp.innerHTML=stage;const voting=temp.content.querySelector('.stage-voting');if(voting?.lastElementChild){voting.lastElementChild.outerHTML=gloryNewsMarkup(g[0],newsFor(g[0]));}stage=temp.innerHTML;}
    // Browser-local crown history is not shared yet. Do not show inconsistent crowns.
    const controls=host?(guideGame?guideController().replace('</section>','<button class="chip" onclick="toggleGuidePause()">'+(state.setup?.paused?'Resume guide':'Pause guide')+'</button></section>'):state.setup?hostSetupRemote(g):'<section class="hostdeck lobby-mobile-host"><div class="eyebrow">HOST CONTROLLER</div><h2>Choose tonight’s game</h2>'+remoteNavigatorHTML(g)+'<div class="actions">'+(location.hostname==='localhost'||location.hostname==='127.0.0.1'?'<a class="chip" href="/admin/voices" target="_blank" rel="noopener">Voice Studio</a>':'')+''+(['fortunes','stupidity','avalie','sheep','dicebluff'].includes(g[0])?'<button class="btn" onclick="setupMenuAction(\'open\')">Setup Game →</button>':'')+'</div></section>'):'';
    let lobbyHTML=tv?stage+'<div class="'+(g[0]==='stupidity'?'cos-tv-status':'survey-tv-status')+'">'+(offline?'<div class="notice">Connection lost. Reconnecting…</div>':'')+'</div>':(offline?'<div class="notice">Connection lost. Reconnecting automatically…</div>':'')+stage+controls+'<div class="lobby-utility lobbyfoot">'+vibrationButton()+'<button class="chip" onclick="lanGlory()">🏆 Glory</button><button class="chip" onclick="changeDevice()">Leave party</button></div><details class="lobby-tools" '+(toolsOpen?'open':'')+'><summary>Devices &amp; developer tools</summary>'+roster+(host&&dualViewEnabled?'<button class="chip" onclick="lanDevTV()">Dual View · TV + phone</button>':'')+'</details>';
    if(!tv){
      const own=state.roster[selfIndex()]||profile;
      let content=host&&state.setup&&!guideGame?controls:stage+controls;
      if(phonePage==='glory')content=gloryView(state.familyGlory,gloryFilter,glorySort,gloryTab,own.name,state.self.profileId);
      if(phonePage==='bloobie')content=bloobieScene(own,new Set(state.roster.filter(p=>p.id!==state.self.id).map(p=>p.avatar))).replace('<h2>Choose your colour</h2>',playerNameEditor(nameDraft??own.name)+'<h2>Choose your colour</h2>').replace('<h2>Choose your colour</h2>','<div class="pav-dev-profile"><label>Developer mode<small>Report presenter audio during games</small></label><input type="checkbox" aria-label="Developer mode" '+(isDev()?'checked':'')+' onchange="lanDevMode(this.checked)"></div><h2>Choose your colour</h2>').replace('</section>','<button class="chip" onclick="showPlayerRecovery()">Player recovery key</button></section>');
      if(phonePage==='party')content='<section class="pav-console-page"><div class="row"><h1>Party management</h1><button class="chip" aria-label="Close party management" onclick="phoneDestination(\'lobby\')">✕</button></div><button class="btn" onclick="phoneDestination(\'lobby\')">Return to lobby</button>'+roster+(host?'<button class="btn" onclick="lanTransferHost()">Change host</button><div class="panel partytools"><div class="row"><span>Simulated players</span><div class="actions"><button class="chip" onclick="setBotCount(-1)" '+(bots===0?'disabled':'')+'>−</button><button class="chip" onclick="setBotCount(1)" '+(bots>=7||state.roster.filter(p=>p.contestant).length>=8?'disabled':'')+'>+</button></div></div><label class="label"><input type="checkbox" '+(hostPlays?'checked':'')+' onchange="toggleHostPlays()"> Party host also plays</label></div>'+(dualViewEnabled?'<button class="chip" onclick="lanDevTV()">Dual View · TV + phone</button>':''):'')+vibrationButton()+'<button class="btn secondary" onclick="changeDevice()">Leave party</button></section>';
      // Keep the legacy testing disclosure on the host lobby until developer tools are split out.
      lobbyHTML=phoneShellHTML(own,host,phonePage,(offline?'<div class="notice">Connection lost. Reconnecting automatically…</div>':'')+content);if(host&&state.setup&&!guideGame&&phonePage==='lobby')lobbyHTML=lobbyHTML.replace('data-phone-host="yes"','data-phone-host="yes" data-setup-host="yes"');
    }
    if(tv&&state.setup?.screen==='settings'&&state.setup.group!=='Overview'&&$('main').querySelector('.pav-setup-screen .pav-setup-values')){
      const old=$('main').querySelector('.pav-setup-screen'),tmp=document.createElement('template');tmp.innerHTML=stage;const incoming=tmp.content.firstElementChild;
      const oldRows=new Map([...old.querySelectorAll('[data-setup-label]')].map(e=>[e.dataset.setupLabel,e.textContent]));
      const cols=incoming.querySelector('.pav-setup-columns');for(const el of cols.querySelectorAll('[data-setup-label]'))if(oldRows.has(el.dataset.setupLabel)&&oldRows.get(el.dataset.setupLabel)!==el.textContent)el.classList.add('changed');
      if(!old.querySelector('.pav-setup-columns').isEqualNode(cols))old.querySelector('.pav-setup-columns').replaceWith(cols);
    }else if(tv&&!guideGame&&!state.setup)paintTVLobby(lobbyHTML,g[0]);else $('main').innerHTML=lobbyHTML;surveyScreenLayout();
    if(tv&&state.setup?.screen==='world'&&previousWorld&&previousWorld!==state.setup.world)animateLobbySwitch($('main').querySelector('.pav-av-world-stage'),previousWorld,state.setup.world);
    
    if(offline)$('main').querySelectorAll('button,input,select').forEach(el=>el.disabled=true);
    if(!tv||!previousLobbyId||previousLobbyId===g[0])animateVotes(oldVotes);syncNews();syncPhoneFullscreen();
  };
  const originalRender=render;
  render=function(){originalRender();$('nav').innerHTML='';$('previewbar').innerHTML='';setStatus();};
  // Do not use browser-local crown history in a live lobby until shared stats are implemented.
  lobbyCrown=p=>{if(p.bot)return '';const c=state.selectedGame==='avalie'?(state?.champions?.avalie||[]).filter(x=>!x.bot).map(x=>({key:x.profileId||x.name.trim().toLowerCase(),streak:1})).find(x=>x.key===(p.profileId||p.name.trim().toLowerCase())):state?.familyGlory?.games?.[state.selectedGame]?.champions?.find(x=>x.key===(p.profileId||p.name.trim().toLowerCase()));return c?'<div class="champion-crown" role="img" aria-label="Reigning champion, '+c.streak+' wins">👑'+(c.streak>1?'<span class="pav-streak">×'+c.streak+'</span>':'')+'</div>':'';};
  render();if(new URLSearchParams(location.search).get('devTV')==='1'&&!token){role='tv';joinDraft={name:'Developer TV',avatar:'colour:purple'};renderJoin();const field=$('joinName');if(field)field.value='Developer TV';joinParty();}poll();
})();
