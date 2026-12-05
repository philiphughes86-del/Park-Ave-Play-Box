/* Local browser simulation only. LAN uses the same engine on the server. */
(() => {
 'use strict';
 const original={showSetup,quickMatch,renderGame,nav,setPreviewPlayer,wantsWake,lastGameWinners,renderGlory};
 let match=null,roster=[],focus=0,picks=[],pickKey='',records=read('cos-history',[]);
 if(!Array.isArray(records))records=[];
 const host={id:'local-host',role:'host'},tv={id:'local-tv',role:'tv'};
 const player=()=>({...roster[focus],role:'player'});
 function count(){return players().length;}
 function ready(){if(!canChoose()||count()<3||count()>8){notify('Add simulated players in Party settings. Cards of Stupidity needs 3–8 contestants.');return false;}return true;}
 showSetup=()=>{if(catalog[selectedGame][0]!=='stupidity')return original.showSetup();if(!ready())return;
 modal('<div class="eyebrow">18+ ONLY · SELECT YOUR PACK</div><h2>Cards of Stupidity</h2><label class="label">Content pack</label><select id="cosPack" class="field"><option value="general" selected>Crude General · 18+</option><option value="christmas">Crude Christmas · 18+</option></select><label class="label"><input id="cosAdult" type="checkbox"> I confirm all players are aged 18 or over</label><label class="label">Victory condition</label><select id="cosMode" class="field" onchange="cosLimits()"><option value="rounds">Most points after X rounds</option><option value="target">First to X round wins</option></select><label class="label">Target</label><select id="cosLimit" class="field"><option>5</option><option selected>10</option><option>15</option><option>20</option></select><p class="notice">Your hand: 2 red character cards + 6 white answer cards. Match RED and WHITE blanks to the required card colour. ANY accepts either.</p><label class="label"><input type="checkbox" id="cosTwists"> Partners in Crime (5+ players)</label><label class="label">Simulated players</label><select id="cosSimulation" class="field"><option value="auto">Bots choose and vote automatically</option><option value="manual">Control every player myself</option></select><p class="notice">Adults only. Both packs contain very strong language, sexual references, gross-out jokes and dark comedy. Double blanks are included.</p><div class="actions" style="margin-top:14px"><button class="btn" onclick="cosLaunch()">Start game</button><button class="btn secondary" onclick="closeModal()">Cancel</button></div>');
 };
 window.cosLimits=()=>{$('cosLimit').innerHTML=$('cosMode').value==='target'?'<option>3</option><option selected>5</option><option>7</option><option>10</option>':'<option>5</option><option selected>10</option><option>15</option><option>20</option>';};
 window.cosLaunch=()=>{const pack=$('cosPack').value,adultConfirmed=$('cosAdult').checked;if(!adultConfirmed){notify('Confirm all players are adults.');return;}start({pack,adultConfirmed,mode:$('cosMode').value,limit:Number($('cosLimit').value),twists:$('cosTwists').checked},$('cosSimulation').value==='manual');};
 quickMatch=()=>{if(catalog[selectedGame][0]!=='stupidity')return original.quickMatch();if(ready()){showSetup();if($('cosLimit'))$('cosLimit').value='5';}};
 function start(config,manual){
  if(!ready())return;
  const people=players();roster=people.map((p,i)=>({...p,id:'local-'+i,originalBot:!!p.bot,bot:manual?false:!!p.bot,online:true,contestant:true}));
  if(roster.every(p=>p.bot))roster[0].bot=false;
  focus=Math.max(0,roster.findIndex(p=>!p.bot));picks=[];pickKey='';
  match=globalThis.createDemoCardsEngine({onResult:r=>{r.players=r.players.map(p=>({...p,bot:roster.find(x=>x.id===p.id)?.originalBot??p.bot}));r.winningPlayers=r.players.filter(p=>r.winnerIds.includes(p.id)).map(p=>({name:p.name,avatar:p.avatar,bot:p.bot}));records.push(r);save('cos-history',records);}});
  try{match.start(roster,config);}catch(e){match=null;notify(e.message);return;}
  closeModal();guideGame=null;guidePage=0;tab='game';viewMode='dev';stopMusic();render();syncWakeLock();window.scrollTo(0,0);
 }
 function state(){return match?.testState();}
 function needed(p){const g=state();if(!g||p.bot)return false;if(g.phase==='submit'){const ids=g.groups.find(x=>x.includes(p.id));return ids?.[0]===p.id&&!g.submissions[ids[0]];}if(g.phase==='result')return !g.done&&!Object.hasOwn(g.swapped,p.id);return g.phase==='vote'&&!Object.hasOwn(g.votes,p.id)&&g.entries.some(e=>!e.owners.includes(p.id));}
 function nextFocus(){if(needed(roster[focus]))return;const i=roster.findIndex(needed);if(i>=0)focus=i;}
 function paint(){const g=state();if(!g)return;const key=g.id+':'+g.serial+':'+focus;if(key!==pickKey){pickKey=key;picks=[];}
  const required=g.phase==='submit'?g.slotTypes[picks.length]:null;
  for(const el of document.querySelectorAll('[data-cos-card]')){const i=picks.indexOf(Number(el.dataset.cosCard));if(el.dataset.baseDisabled===undefined)el.dataset.baseDisabled=el.disabled?'1':'0';const blocked=i<0&&!!required&&required!=='any'&&el.dataset.cosType!==required;el.disabled=el.dataset.baseDisabled==='1'||blocked;el.style.opacity=blocked?'.45':'';if(!el.dataset.originalText)el.dataset.originalText=el.textContent;el.textContent=(i>=0?(i+1)+'. ':'')+el.dataset.originalText;el.setAttribute('aria-pressed',String(i>=0));el.classList.toggle('cos-chosen',i>=0);}
  const b=$('cosSubmit');if(b){b.disabled=g.phase!=='result'&&picks.length!==g.blanks;b.textContent=g.phase==='result'?(picks.length?'Exchange '+picks.length+' card'+(picks.length===1?'':'s'):'Keep hand / ready'):picks.length===g.blanks?'Lock answer':('Pick '+(picks.length+1)+' / '+g.blanks+' · '+(required==='character'?'RED':required==='answer'?'WHITE':'ANY'));}
 }
 function draw(){const g=state();if(!g)return;const phase={submit:g.blanks===2?'DOUBLE TROUBLE · PICK TWO':'PICK YOUR ANSWER',vote:'VOTE ANONYMOUSLY',result:g.done?'FINAL RESULTS':'ROUND RESULTS'}[g.phase];
  const board=match.view(tv,true).html,phone=match.view(player(),true).html;
  const selector='<div class="panel cos-sim"><div class="eyebrow">SIMULATED PLAYER DEVICE</div><label class="label" for="cosPlayer">Test as player</label><select class="field" id="cosPlayer" onchange="cosFocus(this.value)">'+roster.map((p,i)=>'<option value="'+i+'" '+(i===focus?'selected':'')+'>'+esc(p.name)+(p.bot?' · auto bot':needed(p)?' · your turn':'')+'</option>').join('')+'</select></div>';
  const controls='<div class="panel cos-host"><div class="eyebrow">HOST / TEST CONTROLS</div><div class="actions">'+(!g.done?'<button class="btn" onclick="cosAdvance()">'+(g.phase==='result'?'Next round →':g.phase==='submit'?'Close submissions':'Close voting')+'</button>':'')+(g.phase==='result'&&!g.done&&Object.keys(g.swapped).length<g.players.length?'<button class="chip" onclick="cosSkip()">Skip remaining exchanges</button>':'')+'<button class="btn secondary" onclick="lanReturn()">'+(g.done?'Return to lobby':'End game')+'</button></div></div>';
  $('main').innerHTML='<div class="cos-shell"><div class="cos-brand"><span>🃏 CARDS OF STUPIDITY</span><small>'+phase+'</small></div>'+(viewMode==='tv'?board:viewMode==='player'?selector+phone:'<div class="cos-layout"><div>'+board+'</div><div>'+selector+phone+'</div></div>')+controls+'</div>';paint();
 }
 renderGame=()=>match?draw():original.renderGame();
 setPreviewPlayer=v=>{if(!match)return original.setPreviewPlayer(v);window.cosFocus(v);};
 window.cosFocus=v=>{if(!match)return;const i=Number(v);if(Number.isInteger(i)&&roster[i]){focus=i;picks=[];pickKey='';draw();}};
 function cmd(type,value,actor){if(!match)return;const g=state();try{match.command(actor,{type,value,matchId:g.id,serial:g.serial,phase:g.phase});if(type==='return'){leave();return;}nextFocus();draw();}catch(e){notify(e.message);}}
 window.cosPick=(el,id,n)=>{if(!match||el.disabled||roster[focus].bot)return;const g=state(),i=picks.indexOf(id);if(i>=0){picks=g.phase==='submit'?picks.slice(0,i):picks.filter(x=>x!==id);}else if(picks.length<n){const required=g.phase==='submit'?g.slotTypes[picks.length]:null;const type=g.players.flatMap(p=>p.hand).find(c=>c.id===id)?.type;if(required&&required!=='any'&&required!==type){notify('Choose a '+(required==='character'?'red character':'white answer')+' card for this blank.');return;}picks.push(id);}paint();};
 window.cosSubmit=()=>{if(!roster[focus]?.bot)cmd(state()?.phase==='result'?'exchange':'submit',picks.slice(),player());};window.cosVote=id=>{if(!roster[focus]?.bot)cmd('vote',id,player());};
 window.cosAdvance=()=>cmd('advance',null,host);window.cosSkip=()=>cmd('advance','skip',host);
 function leave(){match?.stop();match=null;roster=[];picks=[];pickKey='';lobbyVotes={};tab='lobby';closeModal();render();syncWakeLock();window.scrollTo(0,0);}
 window.cosLeave=leave;
 window.lanReturn=()=>{if(!match)return;if(state().done)leave();else modal('<h2>End this card game?</h2><p>Unfinished games will not be recorded.</p><div class="actions"><button class="btn danger" onclick="cosLeave()">End game</button><button class="btn secondary" onclick="closeModal()">Keep playing</button></div>');};
 nav=t=>{if(match&&t!=='game'){window.lanReturn();return;}return original.nav(t);};
 wantsWake=()=>match?tab==='game'&&document.visibilityState!=='hidden':original.wantsWake();
 lastGameWinners=id=>id==='stupidity'?(records.at(-1)?.winningPlayers||[]):original.lastGameWinners(id);
 renderGlory=()=>{original.renderGlory();let counts=new Map();for(const r of records)for(const p of r.players){let k=p.name+'|'+p.bot,x=counts.get(k)||{name:p.name,avatar:p.avatar,played:0,wins:0,rounds:0,votes:0};x.played++;x.wins+=Number(r.winnerIds.includes(p.id));x.rounds+=p.stats.roundWins;x.votes+=p.stats.votesReceived;counts.set(k,x);}
 const rows=[...counts.values()].sort((a,b)=>b.wins-a.wins||b.rounds-a.rounds);
 $('main').innerHTML+='<div class="panel"><h2>🃏 Cards of Stupidity</h2><p class="small muted">'+records.length+' completed browser test matches</p>'+rows.map(x=>'<div class="listline"><div><strong>'+esc(x.avatar)+' '+esc(x.name)+'</strong><div class="small muted">'+x.played+' played · '+x.rounds+' round wins · '+x.votes+' votes</div></div><strong>'+x.wins+' wins</strong></div>').join('')+'</div>';
 };
 const style=document.createElement('style');style.textContent='.cos-shell{max-width:1120px;margin:auto}.cos-brand{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px;border-radius:15px;background:linear-gradient(135deg,#633a85,#3c235b);font-weight:950;letter-spacing:.03em}.cos-brand small{font-size:10px;color:#f2dafc;text-align:right}.cos-layout{display:grid;gap:12px}.cos-shell .panel{margin-top:10px}.cos-shell [data-cos-card]{min-height:68px!important;white-space:normal;overflow-wrap:anywhere}.cos-shell .cos-chosen{outline:3px solid #f1cf65;outline-offset:-3px}.cos-shell .cos-chosen[data-cos-type=answer]{background:#ffe9a2!important}.cos-shell .cos-chosen[data-cos-type=character]{background:#b9374a!important;color:white!important}.cos-shell #cosSubmit{margin-top:12px;width:100%}.cos-shell .cos-host{background:#211a36}.cos-shell .cos-sim{background:#292442}.cos-shell .panel h1{line-height:1.16;overflow-wrap:anywhere}.cos-shell button{touch-action:manipulation}@media(min-width:800px){.cos-layout{grid-template-columns:1.15fr .85fr;align-items:start}}';document.head.appendChild(style);
})();
