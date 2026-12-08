/* Browser-only preview of the shared phone shell; no simulated matches enter family Glory. */
(()=>{
'use strict';
let page='lobby',scope='all',metric='cash',section='rankings',sample=false;
const oldRender=renderPartyLobby,oldChange=changeDevice,oldPick=pickBloobie,oldPerspective=lobbyPerspective;
const empty={all:{players:[],colours:[],played:0},games:{}};
// Visual fixture only: never saved, counted as a match, or sent to LAN.
function sampleGlory(){
 const names=[profile.name,'Demo Player 2','Demo Player 3','Demo Player 4'],avatars=['colour:blue','colour:orange','colour:purple','colour:green'];
 const games={};for(const [i,g] of playableLobbyGames().entries()){
  const players=names.map((name,j)=>({key:name.trim().toLowerCase(),name,avatar:avatars[j],played:6+i+j,wins:Math.max(0,4-j),cash:g[0]==='dicebluff'?0:(5-j)*(i+1)*12500,prizes:j===0?5000:0,correct:g[0]==='fortunes'?12-j:0}));
  const colours=players.map(p=>({avatar:p.avatar,played:p.played,wins:p.wins,cash:p.cash}));games[g[0]]={played:9+i,players,colours,champions:[{key:players[0].key,name:players[0].name,avatar:players[0].avatar,streak:2+i}],news:[players[0].name+' leads the sample cash standings.']};
 }
 const all={played:0,players:names.map((name,i)=>({key:name.trim().toLowerCase(),name,avatar:avatars[i],played:0,wins:0,cash:0,prizes:0,correct:0})),colours:[]};
 for(const g of Object.values(games)){all.played+=g.played;g.players.forEach((p,i)=>{for(const k of ['played','wins','cash','prizes','correct'])all.players[i][k]+=p[k];});}
 all.colours=all.players.map(p=>({avatar:p.avatar,played:p.played,wins:p.wins,cash:p.cash}));for(const s of [all,...Object.values(games)])for(const p of s.players)p.colours=[{avatar:p.avatar,played:p.played,wins:p.wins,cash:p.cash}];all.news=['Sample family leaderboard · illustration only'];return {all,games};
}
window.toggleGlorySample=()=>{sample=!sample;renderLobby();};
window.playerNameDraft=()=>{};
window.savePlayerName=()=>{const name=$('editPlayerName')?.value.trim();if(!name)return;profile={...profile,name};save('profile',profile);renderLobby();notify('Display name saved in this preview.');};
window.phoneDestination=id=>{if(!joined||tab!=='lobby'||lobbyView==='tv'||!['lobby','glory','bloobie','party'].includes(id))return;page=id;renderLobby();window.scrollTo(0,0);};
window.gloryScope=id=>{scope=id;renderLobby();};
window.gloryMetric=id=>{metric=id;renderLobby();};
window.glorySection=id=>{section=id;renderLobby();};
openBloobiePicker=()=>phoneDestination('bloobie');
pickBloobie=id=>{if(page!=='bloobie')return oldPick(id);const own=PAPBAvatar.colourId(profile.avatar),taken=new Set(partyRoster().slice(1).map(p=>PAPBAvatar.colourId(p.avatar)));if(taken.has(id)&&id!==own)return;profile.avatar=id;save('profile',profile);renderLobby();};
changeDevice=function(){page='lobby';oldChange();};
lobbyPerspective=function(v){page='lobby';oldPerspective(v);};
window.previewWinner=function(){const main=$('main'),g=catalog.find(x=>x[0]==='fortunes'),own={...profile,id:'preview-you'},summary={id:'preview',gameId:'fortunes',title:'Team Blue wins!',players:[{id:own.id,name:own.name,avatar:own.avatar,won:true,team:0,cash:32500},{id:'preview-2',name:'Sample teammate',avatar:'colour:blue',won:true,team:0,cash:32500},{id:'preview-3',name:'Sample opponent',avatar:'colour:red',won:false,team:1,cash:14000}],scores:[650,140],hasCash:true,replayAvailable:true};main.innerHTML=sharedWinnerPhone(summary,g,own,true);main.querySelector('.pav-winner-phone').insertAdjacentHTML('afterbegin','<p class="small muted">IO sample ceremony · not a real match</p>');main.querySelector('.pav-winner-phone').insertAdjacentHTML('beforeend','<button class="chip" onclick="previewWinnerTV()">Preview TV ceremony</button>');window.previewWinnerTV=()=>{main.querySelector('.pav-winner-phone').innerHTML='<div class="eyebrow">IO sample TV ceremony</div><h1>'+esc(summary.title)+'</h1>'+sharedWinnerCards(summary)+'<button class="btn" onclick="previewWinner()">Back to phone results</button>';};syncPhoneFullscreen();};
window.winnerAction=action=>{page='lobby';renderLobby();if(action==='settings'||action==='replay')notify('Sample only · live replay and settings are available on LAN.');};
renderPartyLobby=function(){
 oldRender();
 if($('main').querySelector('.pav-settings-phone'))return;
 const main=$('main'),stage=main.querySelector('.party-stage:not(.shared-guide)');
 if(stage){const voting=stage.querySelector('.stage-voting'),g=catalog[selectedGame];if(voting?.lastElementChild&&!voting.lastElementChild.matches('.pav-glory-news'))voting.lastElementChild.outerHTML=gloryNewsMarkup(g[0],['The first family record is waiting to be set.']);}
 if(lobbyView==='tv'||guideGame||main.querySelector('.browser-lobby-split')||main.querySelector('.pav-phone-shell'))return;
 const own=partyRoster()[0]||profile,host=canChoose(),tools=main.querySelector('.partytools'),switcher=main.querySelector('.lobbypreview');
 const shell=document.createElement('div');shell.className='pav-phone-shell';shell.dataset.phonePage=page;shell.dataset.phoneHost=host?'yes':'no';shell.style.setProperty('--bloobie-col',bloobieHex(own.avatar));shell.innerHTML=phoneConsoleTop(host)+'<div class="pav-phone-content"></div>';const content=shell.lastElementChild;
 if(page==='lobby'){if(tools)tools.remove();for(const el of [...main.children])if(el!==switcher&&!el.matches('.lobbyfoot'))content.append(el);}
 else if(page==='glory'){content.insertAdjacentHTML('beforeend','<section class="panel"><div class="row"><strong>IO design preview</strong><button class="chip" onclick="toggleGlorySample()">'+(sample?'Hide sample stats':'Show sample stats')+'</button></div><p class="small muted">'+(sample?'Illustrative figures only — not real records.':'Family records are stored on your LAN server.')+'</p></section>'+gloryView(sample?sampleGlory():empty,scope,metric,section,own.name));}
 else if(page==='bloobie'){content.insertAdjacentHTML('beforeend',bloobieScene(own,new Set(partyRoster().slice(1).map(p=>PAPBAvatar.colourId(p.avatar)))).replace('<h2>Choose your colour</h2>',playerNameEditor(own.name)+'<h2>Choose your colour</h2>'));}
 else {content.insertAdjacentHTML('beforeend','<section class="pav-console-page"><h1>Party management</h1><p class="small muted">Host transfer is available on LAN with connected players.</p><button class="btn secondary" onclick="changeDevice()">Leave party</button></section>');if(tools)content.append(tools);content.insertAdjacentHTML('beforeend','<button class="chip" onclick="previewWinner()">Preview winner ceremony</button>');}
 if(switcher&&page==='party'){const dev=document.createElement('details');dev.className='panel';dev.innerHTML='<summary>Developer · preview perspectives</summary>';dev.append(switcher);content.append(dev);}
 shell.insertAdjacentHTML('beforeend',phoneConsoleNav(page));main.replaceChildren(shell);
 $('nav').innerHTML='';surveyScreenLayout();syncPhoneFullscreen();
};
})();
