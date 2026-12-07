/* Local single-browser preview of the shared game setup navigation. */
(()=>{
'use strict';
let setup=null,editing=false,guideTimer=null,guideEpoch=0,guidePaused=false,lastTitle=null,lastVoice=null;
const originalRender=renderPartyLobby,originalClose=closeModal,originalSelect=selectGame,originalReturn=returnGameLibrary,originalChange=changeDevice,originalGuide=renderSharedGuide,originalGuideMove=guideMove,originalGuideClose=closeGameGuide,originalOpenGuide=openGameGuide;
const gameName=()=>catalog[selectedGame]?.[0];
const getRows=()=>{
 const fields=[...$('dialog').querySelectorAll('select,input[type=checkbox]')];
 return fields.flatMap((el,i)=>{
  if(el.disabled)return [];
  const prev=el.previousElementSibling,wrap=el.closest('label');
  const label=(wrap?.textContent||prev?.matches('label')&&prev.textContent||el.id||'Option '+(i+1)).trim().slice(0,80);
  const value=el.type==='checkbox'?(el.checked?'On':'Off'):(el.selectedOptions[0]?.textContent||el.value);
  const group=/time|pacing/i.test(label)?'Timers':/voice|sound|music|subtitle|animation/i.test(label)?'Presentation':/presenter|teams|hosting|players/i.test(label)?'Players':/length|pack|round|finale|target|victory/i.test(label)?'Format':'Advanced';
  return [{group,label,value:String(value)}];
 });
};
function cancelVoice(){guideEpoch++;clearTimeout(guideTimer);guideTimer=null;if(lastVoice){window.speechSynthesis?.cancel();lastVoice=null;}}
function speak(text,done){
 try{if(window.speechSynthesis&&window.SpeechSynthesisUtterance){const u=new SpeechSynthesisUtterance(text);u.lang='en-GB';u.rate=.94;lastVoice=u;u.onend=done;u.onerror=()=>{};window.speechSynthesis.speak(u);}}catch{}
}
function guidePlayback(){
 cancelVoice();if(!guideGame||guidePaused)return;const p=gameGuides[guideGame]?.[guidePage];if(!p)return;
 const epoch=guideEpoch,text=p.title+'. '+p.body,done=()=>{if(epoch!==guideEpoch||!guideGame||guidePaused)return;cancelVoice();if(guidePage===gameGuides[guideGame].length-1)closeGameGuide();else{guidePage++;renderLobby();guidePlayback();}};
 if(setup?.voice!==false)speak(text,done);
 guideTimer=setTimeout(done,Math.max(6500,text.split(/\s+/).length*450));
}
function cleanSetup(){cancelVoice();setup=null;editing=false;guidePaused=false;}
selectGame=function(i){cleanSetup();originalSelect(i);};
returnGameLibrary=function(){cleanSetup();originalReturn();};
changeDevice=function(){cleanSetup();originalChange();};
renderSharedGuide=function(){originalGuide();if(canChoose())$('main').querySelector('.guide-controller')?.insertAdjacentHTML('beforeend','<button class="chip" onclick="togglePreviewGuidePause()">'+(guidePaused?'Resume guide':'Pause guide')+'</button>');};
window.togglePreviewGuidePause=()=>{guidePaused=!guidePaused;if(guidePaused)cancelVoice();renderLobby();if(!guidePaused)guidePlayback();};
guideMove=function(d){originalGuideMove(d);if(!guidePaused)guidePlayback();};
closeGameGuide=function(){cancelVoice();guidePaused=false;originalGuideClose();};
openGameGuide=function(){originalOpenGuide();guidePaused=false;guidePlayback();};
function setupViews(g){
 const stage=sharedSetupStage(g,setup);
 const controls='<section class="hostdeck"><div class="eyebrow">HOST · GAME SETUP</div><h2>'+esc(g[1])+'</h2>'+setupMenuHTML(true)+'<p class="small muted">Local browser preview. Live TV settings and recorded voices are available on LAN.</p></section>';
 const switcher=role==='host'?'<div class="lobbypreview"><span class="small muted">Local test perspectives</span><div class="actions">'+['host','tv','player'].map(v=>'<button class="chip '+(lobbyView===v?'active':'')+'" onclick="lobbyPerspective(\''+v+'\')">'+(v==='host'?'Host controls':v==='tv'?'TV only':'Player phone')+'</button>').join('')+'</div></div>':'';
 $('main').innerHTML=(lobbyView==='tv'?stage:canChoose()?((browserDualLobby?'<div class="browser-lobby-split">'+stage+controls+'</div>':controls)):'<section class="panel"><h2>'+esc(g[1])+'</h2><p>The host is preparing the game.</p></section>')+switcher;
 surveyScreenLayout();
}
renderPartyLobby=function(){
 if(setup&&setup.game!==gameName())cleanSetup();
 if(setup&&!guideGame){setupViews(catalog[selectedGame]);return;}
 originalRender();
};
function draftFromDialog(){
 if(!setup||!editing)return;
 setup.rows=getRows();setup.group=setup.rows.some(r=>r.group==='Format')?'Format':setup.rows[0]?.group||'Format';
 const voice=setup.rows.find(r=>/voice/i.test(r.label));setup.voice=!voice||voice.value==='On';
}
$('dialog').addEventListener('change',()=>{if(editing)draftFromDialog();});
closeModal=function(){
 if(editing){draftFromDialog();editing=false;if(setup)setup.screen='menu';originalClose();if(tab==='lobby')renderLobby();}
 else originalClose();
};
window.setupMenuAction=function(action){
 if(!canChoose()||selectedGame<0)return;
 const id=gameName();
 if(action==='open'){setup={game:id,screen:'menu',rows:[],group:'Format',voice:true};renderLobby();return;}
 if(!setup)return;
 if(action==='lobby'){cleanSetup();guideGame=null;renderLobby();return;}
 if(action==='guide'){if(gameGuides[id])openGameGuide();else notify('Guide is available in the LAN build.');return;}
 if(action==='settings'){
  if(id==='avalie'||id==='dicebluff'){notify('This standalone preview has its own setup controls.');showSetup();return;}
  setup.screen='settings';showSetup();if($('modal').hidden){setup.screen='menu';return;}
  editing=true;draftFromDialog();renderLobby();return;
 }
 if(action==='start'){
  // The existing local preview launch controls still validate the game setup.
  if(id==='avalie'||id==='dicebluff'){cleanSetup();quickMatch();return;}
  if(id==='fortunes'&&setup.rows.length){cleanSetup();launchSetup();return;}
  showSetup();if(!$('modal').hidden){editing=true;draftFromDialog();}
 }
};
// A game launched through the existing local form must not re-open the setup menu on return.
const baseRender=render;
render=function(){if(tab!=='lobby'&&tab!=='play'&&setup)cleanSetup();baseRender();};
})();
