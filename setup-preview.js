/* Local single-browser preview of the shared game setup navigation. */
(()=>{
'use strict';
let setup=null,editing=false,guideTimer=null,guideEpoch=0,guidePaused=false,lastTitle=null,lastVoice=null,activeCategory='Overview',preparedGame=null,selectCategory=null;
const originalModal=modal,originalRender=renderPartyLobby,originalClose=closeModal,originalSelect=selectGame,originalReturn=returnGameLibrary,originalChange=changeDevice,originalGuide=renderSharedGuide,originalGuideMove=guideMove,originalGuideClose=closeGameGuide,originalOpenGuide=openGameGuide;
const gameName=()=>catalog[selectedGame]?.[0];
const classify=label=>/time|pacing/i.test(label)?'Timers':/voice|sound|music|subtitle|animation/i.test(label)?'Presentation':/presenter|teams|hosting|players|pick team/i.test(label)?'Players':/length|pack|round|finale|target|victory|world|starting dice/i.test(label)?'Format':'Advanced';
function fieldLabel(el,i=0){return (el.closest('label')?.textContent||el.previousElementSibling?.matches('label')&&el.previousElementSibling.textContent||el.getAttribute('aria-label')||el.id||'Option '+(i+1)).trim().slice(0,80);}
const getRows=()=>[...$('dialog').querySelectorAll('select,input[type=checkbox]')].filter(el=>!el.disabled).map((el,i)=>{const label=fieldLabel(el,i);return {group:classify(label),label,value:String(el.type==='checkbox'?(el.checked?'On':'Off'):(el.selectedOptions[0]?.textContent||el.value))};});
function organise(){
 const form=$('dialog'),nodes=[...form.children],groups=new Map();let current='Format';
 for(const node of [...nodes])if(node.tagName==='DETAILS'){for(const child of [...node.children])if(child.tagName!=='SUMMARY')form.insertBefore(child,node);node.remove();}
 const flat=[...form.children];
 for(let i=0;i<flat.length;i++){
  const node=flat[i];
  if(node.matches('h2,.eyebrow')||node.matches('button')||node.querySelector('button[onclick]')){node.hidden=true;continue;}
  const field=node.matches('select,input[type=checkbox]')?node:node.querySelector('select,input[type=checkbox]')||(node.matches('label')&&flat[i+1]?.matches('select')?flat[i+1]:null);
  if(field){const label=node.matches('label')?node.textContent:fieldLabel(field,i);current=classify(label);}
  if(!groups.has(current)){const section=document.createElement('section');section.className='pav-setup-group';section.dataset.group=current;groups.set(current,section);}
  groups.get(current).append(node);
 }
 selectCategory=categoryChooser(form,groups,k=>{activeCategory=k;draftFromDialog();},()=>closeModal(),()=>{activeCategory='Overview';preparedGame=null;unmountPhoneSettings();editing=false;window.setupMenuAction('settings');});
 selectCategory(activeCategory,false);mountPhoneSettings(catalog[selectedGame]);
 // Local preview has no second device. A collapsible shared-view mock stays optional.
 $('main').querySelector('.pav-settings-phone .pav-settings-preview')?.parentElement.remove();
 const details=document.createElement('details');details.className='panel';details.innerHTML='<summary>TV preview · development</summary><div class="pav-settings-preview"></div>';details.addEventListener('toggle',()=>{if(details.open)refreshPreview();});$('main').querySelector('.pav-settings-phone').append(details);
 draftFromDialog();
}
function refreshPreview(){const holder=$('main').querySelector('.pav-settings-preview');if(holder&&holder.parentElement.open&&setup)holder.innerHTML=sharedSetupStage(catalog[selectedGame],setup);}
modal=function(markup){originalModal(markup);if(editing&&setup){organise();$('modal').hidden=true;}};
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
function cleanSetup(){cancelVoice();unmountPhoneSettings();setup=null;editing=false;guidePaused=false;preparedGame=null;}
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
 if(editing&&$('main').querySelector('.pav-settings-phone'))return;
 if(setup&&!guideGame){setupViews(catalog[selectedGame]);return;}
 originalRender();
};
function draftFromDialog(){
 if(!setup||!editing)return;
 setup.rows=getRows();setup.group=activeCategory;refreshPreview();
 const voice=setup.rows.find(r=>/voice/i.test(r.label));setup.voice=!voice||voice.value==='On';
}
$('dialog').addEventListener('change',()=>{if(editing)draftFromDialog();});
closeModal=function(){
 if(editing){draftFromDialog();editing=false;unmountPhoneSettings();if(setup)setup.screen='menu';originalClose();if(tab==='lobby')renderLobby();}
 else originalClose();
};
window.setupMenuAction=function(action){
 if(!canChoose()||selectedGame<0)return;
 const id=gameName();
 if(action==='open'){preparedGame=null;activeCategory='Overview';setup={game:id,screen:'menu',rows:[],group:'Overview',voice:true};renderLobby();return;}
 if(!setup)return;
 if(action==='lobby'){cleanSetup();guideGame=null;renderLobby();return;}
 if(action==='guide'){if(gameGuides[id])openGameGuide();else notify('Guide is available in the LAN build.');return;}
 if(action==='settings'){
  if(id==='avalie'||id==='dicebluff'){notify('This standalone preview has its own setup controls.');showSetup();return;}
  setup.screen='settings';activeCategory='Overview';
  if(preparedGame===id&&$('dialog').querySelector('.pav-settings-categories')){editing=true;selectCategory?.('Overview',false);mountPhoneSettings(catalog[selectedGame]);draftFromDialog();return;}
  showSetup();if($('modal').hidden){setup.screen='menu';return;}
  preparedGame=id;editing=true;organise();return;
 }
 if(action==='start'){
  // The existing local preview launch controls still validate the game setup.
  if(id==='avalie'||id==='dicebluff'){cleanSetup();quickMatch();return;}
  if(id==='fortunes'&&preparedGame===id){cleanSetup();launchSetup();return;}
  if(preparedGame===id){const launch=$('dialog').querySelector('button[onclick="cosStart()"],button[onclick="cosLaunch()"],button[onclick="sheepStart()"]');if(launch){launch.click();return;}}
  window.setupMenuAction('settings');
 }
};
// A game launched through the existing local form must not re-open the setup menu on return.
const baseRender=render;
render=function(){if(tab!=='lobby'&&tab!=='play'&&setup)cleanSetup();baseRender();};
})();
