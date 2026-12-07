/* Browser-only preview of the shared phone shell; no simulated matches enter family Glory. */
(()=>{
'use strict';
let page='lobby',scope='all',metric='cash',section='rankings';
const oldRender=renderPartyLobby,oldChange=changeDevice,oldPick=pickBloobie,oldPerspective=lobbyPerspective;
const empty={all:{players:[],colours:[],played:0},games:{}};
window.phoneDestination=id=>{if(!joined||tab!=='lobby'||lobbyView==='tv'||!['lobby','glory','bloobie','party'].includes(id))return;page=id;renderLobby();window.scrollTo(0,0);};
window.gloryScope=id=>{scope=id;renderLobby();};
window.gloryMetric=id=>{metric=id;renderLobby();};
window.glorySection=id=>{section=id;renderLobby();};
openBloobiePicker=()=>phoneDestination('bloobie');
pickBloobie=id=>{if(page!=='bloobie')return oldPick(id);const own=PAPBAvatar.colourId(profile.avatar),taken=new Set(partyRoster().slice(1).map(p=>PAPBAvatar.colourId(p.avatar)));if(taken.has(id)&&id!==own)return;profile.avatar=id;save('profile',profile);renderLobby();};
changeDevice=function(){page='lobby';oldChange();};
lobbyPerspective=function(v){page='lobby';oldPerspective(v);};
renderPartyLobby=function(){
 oldRender();
 if($('main').querySelector('.pav-settings-phone'))return;
 const main=$('main'),stage=main.querySelector('.party-stage:not(.shared-guide)');
 if(stage){const voting=stage.querySelector('.stage-voting'),g=catalog[selectedGame];if(voting?.lastElementChild&&!voting.lastElementChild.matches('.pav-glory-news'))voting.lastElementChild.outerHTML=gloryNewsMarkup(g[0],['The first family record is waiting to be set.']);}
 if(lobbyView==='tv'||guideGame||main.querySelector('.browser-lobby-split')||main.querySelector('.pav-phone-shell'))return;
 const own=partyRoster()[0]||profile,host=canChoose(),tools=main.querySelector('.partytools'),switcher=main.querySelector('.lobbypreview');
 const shell=document.createElement('div');shell.className='pav-phone-shell';shell.innerHTML=phoneConsoleTop(host);
 if(page==='lobby'){for(const el of [...main.children])if(el!==switcher&&!el.matches('.lobbyfoot'))shell.append(el);}
 else if(page==='glory'){shell.insertAdjacentHTML('beforeend',gloryView(empty,scope,metric,section,own.name));}
 else if(page==='bloobie'){shell.insertAdjacentHTML('beforeend',bloobieScene(own,new Set(partyRoster().slice(1).map(p=>PAPBAvatar.colourId(p.avatar)))));}
 else {shell.insertAdjacentHTML('beforeend','<section class="pav-console-page"><h1>Party management</h1><p class="small muted">Host transfer is available on LAN with connected players.</p><button class="btn secondary" onclick="changeDevice()">Leave party</button></section>');if(tools)shell.append(tools);}
 if(switcher)shell.append(switcher);
 shell.insertAdjacentHTML('beforeend',phoneConsoleNav(page));main.replaceChildren(shell);
 surveyScreenLayout();
};
})();
