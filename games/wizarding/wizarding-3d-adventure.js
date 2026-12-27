// Embedded inside the standalone visual preview; no production match, network calls or saves.
const Trials=/* TRIAL_ENGINE */ null;
const practice=Array.from({length:4},()=>({items:new Set(),spells:new Map(),white:0,reserved:new Set(),keys:new Set(),shadowUsed:false,wandD10:true,puzzles:new Map(),brewed:false}));
let adventure=null,adventureFx=null,adventureDifficulty='medium',adventureMesh=[],practiceKeyMesh,adventurePanelOpen=false;
const runeGlyph=['○','△','□','◇','☆','↪','ϟ'],fungusColours=['#cc4b4c','#eabd42','#9d66d5','#56a9e5','#58b96c','#eee0b8'],fungusMarks=['','••','•••','••••','╱╱','╲╲','◎','◎◎'],fungusShapes=['round','pointed','flat','bell-shaped'],fungusStems=['slender','thick','twisted'];
const htmlEscape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const A=$('adventurePanel'),AB=$('adventureBody'),AD=$('adventureTitle'),AS=$('adventureSatchel');
const progressFor=()=>practice[adventure?.who??selected];
const actionButton=(value,label,extra='')=>'<button type="button" data-adventure-action="'+value+'" '+extra+'>'+htmlEscape(label)+'</button>';
function makeAdventureProps(){
 const out=[];cone(out,0,0,0,.31,.11,.25,gold,12);ring(out,0,.10,0,.32,.22,0,cream);gem(out,0,.25,0,.15,.35,gold);const scale=mesh(out);
 const m=[];cone(m,0,-.13,0,.09,.11,.29,cream,10);ellipsoid(m,0,.06,0,.28,.15,.25,rgb('#be79d1'),12,6);for(const dx of [-.13,.12])ellipsoid(m,dx,.16,.06,.045,.027,.04,cream,8,4);const mushroom=mesh(m);
 const moon=[];gem(moon,0,0,0,.26,.52,rgb('#b4ddff'));ring(moon,0,.02,0,.32,.28,0,gold);const moonstone=mesh(moon);
 const k=[];ring(k,0,.18,0,.17,.11,.03,gold,14);box(k,0,-.07,0,.085,.42,.08,gold);box(k,.10,-.22,0,.20,.08,.08,gold);box(k,.10,-.10,0,.16,.075,.08,gold);
 adventureMesh=[lessonMeshes.get(4)[0],mushroom,scale,moonstone];practiceKeyMesh=mesh(k);
}
function satchelHtml(){const p=progressFor();return '<span>'+htmlEscape(data.houses[adventure?.who??selected].name)+'</span><span>'+p.items.size+'/4 ingredients · '+p.spells.size+'/3 spells · '+p.white+' white key · '+p.reserved.size+' reserved · '+p.keys.size+' activated</span>';}
function panel(title,content){adventurePanelOpen=true;A.hidden=false;$('main').dataset.adventure='open';AD.textContent=title;AS.innerHTML=satchelHtml();AB.innerHTML=content;challengePanelMode();updateButtons();schedule();}
function hidePanel(){challengeHide();adventurePanelOpen=false;A.hidden=true;$('main').dataset.adventure='';}
function practiceMenu(){
 if(!adventure)adventure={phase:'menu',who:selected};else adventure.phase='menu';
 adventureFx=null;$('sceneCaption').hidden=true;
 const p=progressFor(),trialList=data.trialNames.map((n,i)=>actionButton('trial:'+i,(p.items.has(i)||i===4&&p.brewed?'✓ ':'')+n,'class="adv-tile"')).join('');
 panel('Your magical adventure', '<div class="adv-intro">Standalone practice · no match turns, scores or saves. Travel to a room and try its challenge.</div><div class="adv-settings"><label for="advDifficulty">Difficulty</label><select id="advDifficulty"><option value="easy" '+(adventureDifficulty==='easy'?'selected':'')+'>Easy</option><option value="medium" '+(adventureDifficulty==='medium'?'selected':'')+'>Medium</option><option value="hard" '+(adventureDifficulty==='hard'?'selected':'')+'>Hard</option></select></div><div class="adv-actions">'+actionButton('roll','Cast movement wand','class="adv-tile"')+actionButton('spells','Learn or master a spell','class="adv-tile"')+actionButton('key','Activate white key','class="adv-tile" '+(!p.white?'disabled':''))+actionButton('portal','Emberway travel','class="adv-tile"')+actionButton('ceremony','Dining Hall ceremony','class="adv-tile"')+'</div><h3>Five trials</h3><div class="adv-actions">'+trialList+'</div>');
}
function openAdventure(){
 if(adventure){leaveAdventure();return;}
 if(walking||animation||magicDemo||lesson||stress||tourState)return;
 adventure={phase:'menu',who:selected};practiceMenu();
}
function leaveAdventure(){
 if(!adventure)return;
 if(adventure.phase==='approach'&&walking){locations[walking.who]=walking.path[Math.min(walking.path.length-1,Math.floor(walking.progress))];walking=null;}
 adventure=null;adventureFx=null;hidePanel();$('sceneCaption').hidden=true;overview();say('Practice paused. Your practice achievements remain until Reset.');updateButtons();schedule();
}
function adventureApproach(kind,target,payload={}){
 const a=adventure;if(!a)return;const path=findRoute(locations[a.who],target);if(!path){say('No visible route to that practice destination.');return;}
 a.phase='approach';a.next={kind,target,...payload};hidePanel();caption(payload.title||'Follow your wizard','Travelling along connected castle tiles');follow=true;focusToken();targetCameraForApproach();
 if(path.length>1)walking={who:a.who,path,start:performance.now(),progress:0};else adventureArrive(performance.now());
 updateButtons();schedule();
}
function targetCameraForApproach(){target.span=10.5;target.elev=.62;}
function adventureArrive(now){
 const a=adventure;if(!a||a.phase!=='approach')return;const next=a.next,rid=byId.get(next.target)?.room;follow=false;mode='room';
 const v=rid===undefined?{x:position(next.target)[0],z:position(next.target)[2],span:next.kind==='ceremony'?12:9.5,elev:.64,yaw:target.yaw}:tourFrameView(rid);
 target={...target,...v,yaw:target.yaw+Math.atan2(Math.sin(v.yaw-target.yaw),Math.cos(v.yaw-target.yaw))};
 $('sceneCaption').hidden=true;
 if(next.kind==='trial'){startTrial(next.trial,now);return;}
 if(next.kind==='spell'){startWeave(next.spell,next.mode);return;}
 if(next.kind==='key'){keyChoice();return;}if(next.kind==='reserve'){const p=progressFor();if(!p.white&&p.reserved.has(next.spell)){p.reserved.delete(next.spell);p.white=1;startAdventureFx('key',1700,{title:'Reserved white key collected'});}else practiceMenu();return;}
 if(next.kind==='portal'){portalChoice(next.target);return;}
 if(next.kind==='ceremony'){beginCeremony(now);return;}
 practiceMenu();
}
function startTrial(k,now=performance.now(),retry=false){
 const a=adventure,p=progressFor(),key=adventureDifficulty+':'+k;let z=p.puzzles.get(key);
 if(!z||!retry){z=Trials.make(Math.random,adventureDifficulty)[k];p.puzzles.set(key,z);}
 a.phase='trial';a.trial=k;a.z=z;a.result=null;a.sequence=[];a.rune=null;a.renderKey='';a.note='';a.word='';a.sceneView=null;a.sceneDrops=[];a.sceneResultAt=0;a.sceneTurn=null;
 const insight=p.spells.get('insight')==='mastered'?2:p.spells.has('insight')?1:false;
 a.insight=k<4?insight:false;Trials.start(z,k,adventureDifficulty,now,350,a.insight,false,Math.random);renderTrial(now,true);
}
function trialButton(i){if(!Number.isInteger(i)||i<0||i>4)return;adventureApproach('trial',i===4?data.hallId:'r'+i+':goal',{trial:i,title:data.trialNames[i]});}
function trialAction(c){
 const a=adventure;if(!a||a.phase!=='trial'||a.result)return false;const from=a.trial===2&&c.type==='rotate'?a.z.maze.rotations[c.id]:null;const r=Trials.action(a.z,a.trial,c,performance.now());if(!r)return false;if(a.trial===2&&r.draft&&c.type==='rotate')a.sceneTurn={id:c.id,from,at:performance.now()};if(a.trial===4&&r.draft){if(c.type==='ingredient')a.sceneDrops=[...(a.sceneDrops||[]).filter(d=>performance.now()-d.at<680),{id:c.id,at:performance.now()}];if(c.type==='reset')a.sceneDrops=[];}
 if(!r.draft){a.z.tries++;a.z.history.push(r);a.z.clock=null;a.result={ok:r.ok,feedback:r.feedback};a.sceneResultAt=performance.now();if(r.ok){const p=progressFor();if(a.trial<4)p.items.add(a.trial);else p.brewed=true;}}
 renderTrial(performance.now(),true);return true;
}
function fungusArt(m){const name=['ruby red','golden yellow','violet','sky blue','emerald green','ivory white'][m.color]+' '+fungusShapes[m.shape]+' cap, '+['plain','two spots','three spots','four spots','rising stripes','falling stripes','one spiral','two spirals'][m.mark]+', '+fungusStems[m.stem]+' stem';
 return {name,html:'<span class="fungus"><span class="fungus-cap shape-'+m.shape+'" style="--fungus:'+fungusColours[m.color]+'">'+fungusMarks[m.mark]+'</span><span class="fungus-stem stem-'+m.stem+'"></span></span>'};}
function mazeCell(t,id){const m=t.maze,r=m.rotations[id],mask=((m.masks[id]<<r)|(m.masks[id]>>(4-r)))&15;const fault=t.feedbackActive&&t.faults.includes(id),good=t.feedbackActive&&!fault||t.route.includes(id);return '<button type="button" data-adventure-action="rotate:'+id+'" aria-label="Rotate pipe '+(id+1)+'" class="pipe '+(fault?'fault':good?'good':'')+'" '+(m.fixed.includes(id)||t.result?'disabled':'')+'><span class="pipe-centre"></span>'+[0,1,2,3].filter(d=>mask&(1<<d)).map(d=>'<span class="pipe-arm arm-'+d+'"></span>').join('')+'</button>';}
function renderTrial(now,force=false){
 const a=adventure;if(!a||a.phase!=='trial')return;const k=a.trial,t=Trials.view(a.z,k,adventureDifficulty,now,a.insight,a.result),key=[t.ready,t.show,t.waiting,t.previewIndex,t.countdown,!!a.result].join(':');
 if(!force&&a.renderKey===key){if(k===2&&!a.result&&$('advClock'))$('advClock').textContent=Math.ceil(t.remaining/1000)+'s';return;}a.renderKey=key;a.sceneView=challengeSnapshot(t,a);a.sceneRevision=++challengeSerial;
 let content='<div class="adv-difficulty">'+adventureDifficulty+' · Attempt '+(t.tries+(a.result?0:1))+'</div>';
 if(a.result){
  content+='<div class="adv-result '+(a.result.ok?'success':'failure')+'"><strong>'+htmlEscape(a.result.ok?(k===4?'Potion complete!':data.houses[k].item+' collected!'):'Not quite yet')+'</strong><p>'+htmlEscape(a.result.feedback)+'</p></div>';
  if(k===0)content+=wordHistory(t);if(k===1)content+='<div class="adv-center">'+t.garden.filter(g=>g.selected&&g.art).map(g=>fungusArt(g.art).html).join('')+'</div>';
  if(k===2)content+='<div class="maze-frame"><span>START</span><div class="maze-grid" style="--cols:'+t.maze.size+'">'+t.maze.masks.map((_,i)=>mazeCell(t,i)).join('')+'</div><span class="finish">FINISH</span></div>';
  content+='<div class="adv-actions">'+(a.result.ok?actionButton('reward','Return to castle','class="adv-primary"'):actionButton('retry','Retry saved puzzle','class="adv-primary"'))+actionButton('fresh','New practice puzzle')+actionButton('menu','Adventure menu')+'</div>';panel(data.trialNames[k],content);return;
 }
 if(t.waiting||t.countdown){content+='<div class="adv-center"><strong>'+htmlEscape(t.countdown?'Memorise in '+t.countdown+'…':'Professor Mumble prepares your challenge…')+'</strong><p>'+htmlEscape(['Find the secret word using its letter clues.','Study the mushrooms, then pick the matching one.','Rotate pipes to connect START to FINISH.','Remember the runes in the order they appear.','Use the recipe clues to brew the potion.'][k])+'</p></div>';panel(data.trialNames[k],content);return;}
 if(t.note)content+='<p class="adv-note">'+htmlEscape(t.note)+'</p>';
 if(k===0){content+='<p>'+htmlEscape(t.wordClue)+(t.first?' · Insight: '+htmlEscape(t.first):'')+'</p>'+wordHistory(t)+(t.help?'<p>'+htmlEscape(t.help)+'</p>':'')+'<div class="adv-word"><input id="advWord" type="text" autocapitalize="characters" autocomplete="off" maxlength="'+t.count+'" placeholder="'+('•'.repeat(t.count))+'" value="'+htmlEscape(a.word)+'" aria-label="Secret word">'+actionButton('guess','Cast word','class="adv-primary"')+'</div><div class="adv-legend"><span class="gold">Correct place</span><span class="ember">Elsewhere</span><span class="ash">Absent</span></div>';}
 if(k===1){content+='<p>'+htmlEscape(t.clue.text)+'</p><div class="adv-note">'+(t.show?'Memorise the mushrooms now · 5 seconds':'The mushrooms are hidden. Choose the remembered position.')+'</div><div class="garden-grid">'+t.garden.map(g=>{const art=g.art?fungusArt(g.art):null;return '<button type="button" data-adventure-action="pick:'+g.slot+'" '+(!t.ready||g.removed?'disabled':'')+' aria-label="'+htmlEscape(art?.name||'Mushroom position '+(g.slot+1))+'" class="fungus-slot '+(g.removed?'removed':'')+'">'+(art?art.html:g.removed?'—':'?')+'</button>';}).join('')+'</div>';}
 if(k===2){content+='<div class="adv-puzzle-top"><span>Connect the path from START to FINISH.</span><strong id="advClock">'+Math.ceil(t.remaining/1000)+'s</strong></div><div class="maze-frame"><span>START</span><div class="maze-grid" style="--cols:'+t.maze.size+'">'+t.maze.masks.map((_,i)=>mazeCell(t,i)).join('')+'</div><span class="finish">FINISH</span></div>'+actionButton('release','Release serpent','class="adv-primary"');}
 if(k===3){if(t.show&&t.previewRune){const r=t.previewRune;content+='<div class="adv-center"><span>Rune '+(t.previewIndex+1)+' of '+t.count+'</span><div class="rune-preview" style="color:'+htmlEscape(r.hex)+'">'+htmlEscape(runeGlyph[t.shapes.find(x=>x.name===r.name)?.id??0])+'</div><strong>'+htmlEscape(r.name+(r.colour?' · '+r.colour:''))+'</strong><p>Remember its position.</p></div>';}else{
  if(t.remembered.length||t.hint?.length)content+='<p class="adv-note">'+htmlEscape((t.hint||t.remembered).map(r=>r.name+(r.colour?' '+r.colour:'')).join(' · '))+'</p>';content+='<p>Recall all '+t.count+' runes in order'+(t.coloured?', including their colours.':'.')+'</p><div class="rune-sequence">'+Array.from({length:t.count},(_,i)=>{const q=a.sequence[i];return '<span style="color:'+htmlEscape(q&&t.coloured?t.colours.find(c=>c.id===q.colour)?.hex||'#eee':'#eee')+'">'+htmlEscape(q?runeGlyph[q.rune]:'?')+'</span>';}).join('')+'</div><div class="rune-options">'+t.shapes.map(r=>actionButton('rune:'+r.id,runeGlyph[r.id]+' '+r.name,a.rune===r.id?'class="chosen"':'')).join('')+'</div>';
  if(t.coloured)content+='<div class="rune-options">'+t.colours.map(c=>'<button data-adventure-action="rcolour:'+c.id+'" style="--rune-colour:'+htmlEscape(c.hex)+'" class="rune-colour" '+(a.rune===null?'disabled':'')+'>'+htmlEscape(c.name)+'</button>').join('')+'</div>';
  content+='<div class="adv-actions">'+actionButton('undoRune','Undo')+actionButton('recall','Submit sequence','class="adv-primary" '+(a.sequence.length!==t.count?'disabled':''))+'</div>';}
 }
 if(k===4){content+='<ul class="recipe-clues">'+t.clues.map(c=>'<li>'+htmlEscape(c)+'</li>').join('')+'</ul><div class="brew-sequence">'+t.colors.map((c,i)=>'<span style="--brew:'+({amber:'#e6b74c',blue:'#60a5fa',green:'#5fca91',violet:'#be83ee'}[c]||'#aaa')+'">'+htmlEscape(t.selected[i]===undefined?c:data.houses[t.selected[i]].icon+' '+data.houses[t.selected[i]].item)+'</span>').join('')+'</div><div class="adv-actions">'+data.houses.map((h,i)=>actionButton('ingredient:'+i,h.icon+' '+h.item,t.selected.includes(i)?'disabled':'')).join('')+'</div><div class="adv-actions">'+actionButton('resetBrew','Reset')+t.actions.map((x,i)=>actionButton('brew:'+i,x,t.selected.length!==4?'disabled':'class="adv-primary"')).join('')+'</div>';}
 panel(data.trialNames[k],content);
}
function wordHistory(t){return '<div class="word-history">'+t.history.map(h=>'<div>'+String(h.guess).split('').map((x,i)=>'<span class="'+(h.marks[i]||'ash')+'">'+htmlEscape(x)+'</span>').join('')+'</div>').join('')+'</div>';}
function spellMenu(){const p=progressFor();adventure.phase='spells';panel('The professors', '<p>Trace the real Wand Weaving challenge. Learn a spell, then try its harder Mastered challenge in a separate practice visit.</p><div class="spell-list">'+Object.entries(data.spells).map(([id,s])=>{const status=p.spells.get(id);return '<section><strong>'+htmlEscape(s.name)+'</strong><small>'+htmlEscape(data.rooms[s.room].teacher)+'</small><p>'+htmlEscape(status==='learned'?s.mastered:s.learned)+'</p>'+actionButton('spell:'+id,status==='mastered'?'Mastered':status==='learned'?'Master spell':'Learn spell',(status==='mastered'||!status&&p.spells.size>=3?'disabled ':'')+'class="adv-primary"')+(p.reserved.has(id)?actionButton('reserve:'+id,'Collect reserved key',p.white?'disabled':''):'')+'</section>';}).join('')+'</div>'+actionButton('menu','Adventure menu'));}
function chooseLesson(id){const s=data.spells[id],p=progressFor(),status=p.spells.get(id);if(!s||status==='mastered'||!status&&p.spells.size>=3)return;adventureApproach('spell','r'+s.room+':goal',{spell:id,mode:status==='learned'?'master':'learn',title:s.name});}
function startWeave(id,mode){
 const a=adventure;a.phase='weave';a.spell=id;a.weaveMode=mode;a.weave=Trials.weaveLayout(Math.random,mode);a.stroke=[];a.weaveNote='';a.weaveResult=null;a.scenePattern=++challengeSerial;a.weaveStrokeStart=0;renderWeave();
}
function renderWeave(){const a=adventure,s=data.spells[a.spell],w=a.weave;panel((a.weaveMode==='master'?'Master ':'Learn ')+s.name,'<p>'+htmlEscape(a.weaveMode==='master'?s.mastered:s.learned)+'</p><p class="adv-note">Touch orb 1 and drag continuously through the numbered orbs. '+(w.fade?'Your trail fades after 1.5 seconds.':'The trail remains. Do not cross it.')+'</p><canvas id="weavePad" class="weave-pad" width="420" height="420" aria-label="Wand Weaving drawing pad"></canvas><div id="weaveNote" class="adv-note">'+htmlEscape(a.weaveNote)+'</div><div class="adv-actions">'+actionButton('weaveRetry','New pattern')+actionButton('spells','Back to professors')+'</div>');bindWeave();}
function bindWeave(){
 const a=adventure,pad=$('weavePad');if(!pad?.getContext)return;const ctx=pad.getContext('2d');if(!ctx||typeof ctx.clearRect!=='function')return;
 let pointer=null,start=0,raf=0;
 const point=e=>{const r=pad.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)),Math.max(0,performance.now()-start)];};
 function paint(now){if(adventure!==a||a.phase!=='weave'||!pad.isConnected)return;const W=pad.width,w=a.weave;ctx.clearRect(0,0,W,W);ctx.lineCap='round';
 for(let i=1;i<a.stroke.length;i++){const x=a.stroke[i-1],y=a.stroke[i],age=now-start-y[2];if(w.fade&&age>=w.fade)continue;ctx.strokeStyle='rgba(211,174,255,'+(w.fade?Math.max(0,1-age/w.fade):.9)+')';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x[0]*W,x[1]*W);ctx.lineTo(y[0]*W,y[1]*W);ctx.stroke();}
 w.targets.forEach((t,i)=>{ctx.beginPath();ctx.arc(t[0]*W,t[1]*W,w.radius*W,0,Math.PI*2);ctx.fillStyle=i===0?'#b88946':'#5a4276';ctx.fill();ctx.strokeStyle='#ead7ff';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#fff2cf';ctx.font='bold 20px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(i+1,t[0]*W,t[1]*W);});
 if(pointer!==null)raf=requestAnimationFrame(paint);}
 pad.onpointerdown=e=>{if(pointer!==null||a.weaveResult)return;e.preventDefault();pointer=e.pointerId;pad.setPointerCapture?.(pointer);start=performance.now();a.weaveStrokeStart=start;a.stroke=[point(e)];paint(start);};
 pad.onpointermove=e=>{if(pointer!==e.pointerId)return;e.preventDefault();const coalesced=e.getCoalescedEvents?.(),points=coalesced?.length?coalesced:[e];for(const p of points){if(a.stroke.length>=1024)break;const q=point(p);q[2]=Math.max(a.stroke.at(-1)[2],q[2]);a.stroke.push(q);}};
 pad.onpointerup=e=>{if(pointer!==e.pointerId)return;e.preventDefault();if(a.stroke.length<1024)a.stroke.push(point(e));pointer=null;cancelAnimationFrame(raf);const res=Trials.weaveCheck(a.weave,a.stroke);finishWeave(res);};
 pad.onpointercancel=()=>{pointer=null;cancelAnimationFrame(raf);if(adventure===a){a.stroke=[];a.weaveNote='Try again with one continuous gesture.';renderWeave();}};
 paint(performance.now());
}
function finishWeave(r){const a=adventure;if(!a||a.phase!=='weave')return;if(!r.ok){a.weaveNote=({crossed:'You crossed the glowing trail.',start:'Begin at orb 1.',jump:'Move the wand smoothly.',lifted:'Reach every orb before lifting.'}[r.reason]||'Try again.');a.stroke=[];if(a.weaveMode==='master'){a.phase='spellResult';panel('Mastery attempt', '<div class="adv-result"><strong>Your spell stays Learned</strong><p>'+htmlEscape(a.weaveNote)+'</p></div>'+actionButton('spells','Return to professors for another visit','class="adv-primary"'));}else renderWeave();return;}
 const p=progressFor(),id=a.spell;a.weaveResult=true;if(a.weaveMode==='master')p.spells.set(id,'mastered');else{p.spells.set(id,'learned');if(p.white)p.reserved.add(id);else p.white=1;}a.phase='spellResult';panel(data.spells[id].name, '<div class="adv-result success"><strong>'+htmlEscape(a.weaveMode==='master'?'Spell mastered!':(p.reserved.has(id)?'Spell learned! White key reserved here.':'Spell learned! White key collected.'))+'</strong><p>'+htmlEscape(a.weaveMode==='master'?data.spells[id].mastered:data.spells[id].learned)+'</p></div>'+actionButton('spellReward','Celebrate at the classroom','class="adv-primary"')+actionButton('spells','More spells'));
}
function rollPractice(){
 const a=adventure,p=progressFor(),mode=p.spells.get('mastery')==='mastered'?'master':p.spells.has('mastery')?(p.wandD10?'learn10':'learn8'):'basic',inRoom=byId.get(locations[a.who])?.room!==undefined,options=data.rollSamples[a.who][(inRoom?'room':'corridor')+'-'+mode];
 if(mode==='learn10'||mode==='learn8')p.wandD10=!p.wandD10;
 a.roll=options[Math.floor(Math.random()*options.length)];a.phase='roll';hidePanel();follow=true;focusToken();caption('Cast the movement wand','The number is being revealed…');adventureFx={kind:'roll',who:a.who,start:performance.now(),duration:1900,progress:0};updateButtons();schedule();
}
function rollResult(){const a=adventure,r=a.roll;a.phase='rollResult';$('sceneCaption').hidden=true;panel('Movement wand','<div class="adv-roll-number">'+r.base+'</div><div class="adv-result success"><strong>'+r.total+' movement spaces</strong><p>D'+r.die+' · '+(r.modifiers.length?r.modifiers.map(m=>htmlEscape(m.label)+' '+(m.value>0?'+':'')+m.value).join(' · '):'No movement modifiers')+'</p></div>'+actionButton('rollWalk','Walk the rolled spaces','class="adv-primary"')+actionButton('roll','Cast again')+actionButton('menu','Adventure menu'));}
function rollWalk(){const a=adventure,max=a.roll.total,origin=locations[a.who],opts=state.nodes.filter(n=>n.type==='corridor').map(n=>findRoute(origin,n.id)).filter(p=>p&&p.length>max).sort((x,y)=>x.length-y.length);const path=opts[0]?.slice(0,max+1);if(!path){practiceMenu();return;}a.phase='approach';a.next={kind:'walkOnly',target:path.at(-1)};hidePanel();follow=true;focusToken();walking={who:a.who,path,start:performance.now(),progress:0};caption('Movement demo',max+' connected spaces');updateButtons();schedule();}
function keyMenu(){const p=progressFor(),a=adventure;if(!p.white){practiceMenu();return;}const canOther=p.spells.has('shadow')&&!p.shadowUsed;
 if(canOther){a.phase='keyMenu';panel('Activate a white key','<p>Shadow Step allows one activation at another classroom during this practice run.</p><div class="adv-actions">'+actionButton('keyHut','Visit the Hut')+data.rooms.filter(r=>r.teacher&&r.spell!=='shadow').map(r=>actionButton('keyClass:'+r.id,r.name)).join('')+'</div>'+actionButton('menu','Adventure menu'));return;}
 adventureApproach('key','r10:goal',{title:'The Hut · activate your key'});
}
function keyChoice(){const p=progressFor(),a=adventure;a.phase='key';const opts=data.houses.filter(h=>h.id!==a.who&&!p.keys.has(h.id)),atHut=a.next.target==='r10:goal',choose=p.spells.has('shadow')&&(atHut||p.spells.get('shadow')==='mastered');
 a.keyOther=!atHut;panel('Activate a white key','<p>'+(!opts.length?'All missing house keys are activated.':choose?'Choose a missing house key.':'Activate a random missing house key.')+'</p><div class="adv-actions">'+(choose?opts.map(h=>actionButton('activate:'+h.id,h.name,'style="border-color:'+h.colour+'"')).join(''):opts.length?actionButton('activateRandom','Activate random key','class="adv-primary"'):'')+'</div>'+actionButton('menu','Adventure menu'));}
function activateKey(id){const p=progressFor(),a=adventure;if(a.phase!=='key'||!p.white||id===a.who||p.keys.has(id)||!data.houses[id])return;p.white--;p.keys.add(id);if(a.keyOther)p.shadowUsed=true;startAdventureFx('key',1700,{colour:data.houses[id].colour,title:data.houses[id].name+' key activated'});}
function portalMenu(){const a=adventure,portals=state.nodes.filter(n=>n.floo),route=portals.map(n=>({n,p:findRoute(locations[a.who],n.id)})).filter(x=>x.p).sort((x,y)=>x.p.length-y.p.length)[0];if(route)adventureApproach('portal',route.n.id,{title:'Emberway Network'});}
function portalChoice(from){const a=adventure;a.phase='portal';a.from=from;panel('Emberway Network','<p>Choose a destination portal. This is a visual practice teleport, without live-match cooldowns.</p><div class="adv-actions">'+state.nodes.filter(n=>n.floo&&n.id!==from).map(n=>actionButton('teleport:'+n.id,'Portal '+(n.x<14?'West':n.x>14?'East':n.y<14?'North':'South')+' · '+n.x+', '+n.y)).join('')+'</div>'+actionButton('menu','Adventure menu'));}
function teleportTo(id){const a=adventure;if(a.phase!=='portal'||id===a.from||!byId.get(id)?.floo)return;startAdventureFx('portal',2100,{from:a.from,to:id,title:'Travelling through the Emberway'});}
function beginCeremony(now){startAdventureFx('ceremony',3500,{title:progressFor().brewed?'The Alchemist’s Ceremony':'Dining Hall celebration rehearsal'});}
function startAdventureFx(kind,duration,opts={}){const a=adventure;if(!a)return;a.phase='effect';hidePanel();follow=kind!=='ceremony';if(follow)focusToken();caption(opts.title||'Magic comes to life','Practice scene · no house points awarded');adventureFx={...opts,kind,who:a.who,start:performance.now(),duration,progress:0};updateButtons();schedule();}
function adventureTick(now){const a=adventure;if(!a)return;if(a.phase==='trial'){if(a.trial===2&&!a.result&&a.z.clock&&now>=a.z.clock.deadline)trialAction({type:'timeout'});else renderTrial(now);}
 if(adventureFx){const fx=adventureFx;fx.progress=Math.min(1,(now-fx.start)/fx.duration);if(fx.kind==='portal'&&fx.progress>=.5&&locations[fx.who]!==fx.to){locations[fx.who]=fx.to;focusToken();}
 if(fx.progress>=1){adventureFx=null;if(fx.kind==='roll')rollResult();else{$('sceneCaption').hidden=true;practiceMenu();say('Practice scene complete.');}}}}
function adventureEffects(v){const f=adventureFx;if(!f)return;const p=tokenPoint(f.who),q=f.progress,colour=rgb(f.colour||data.houses[f.who].colour),t=q*14;
 if(f.kind==='roll'){const wand=wandTip(f.who);ringSparks(v,wand,t,20,.35+Math.sin(q*Math.PI)*.45,colour,true);if(q>.45){const spot=[p[0],p[1]+2.05,p[2]];ringSparks(v,spot,t,15,.6,gold);if(q>.65){$('sceneTitle').textContent='Wand roll · '+adventure.roll.base;$('sceneSubtitle').textContent=adventure.roll.total+' movement spaces';}}}
 else if(f.kind==='portal'){for(const id of [f.from,f.to]){const a=position(id);ringSparks(v,[a[0],a[1]+.8,a[2]],t,18,.6+Math.sin(q*Math.PI)*.4,greenTint,true);ringSparks(v,[a[0],a[1]+.4,a[2]],-t,14,.8,greenTint);}}
 else if(f.kind==='ceremony'){for(let i=0;i<4;i++){const a=t*.16+i*Math.PI/2,spot=[14+Math.cos(a)*1.65,1.9+Math.sin(q*Math.PI)*.7,14+Math.sin(a)*1.65];draw(adventureMesh[i],spot,t);ringSparks(v,spot,t+i,12,.45,rgb(data.houses[i].colour));}}
 else{const spot=[p[0],p[1]+2.15+Math.sin(q*Math.PI)*.6,p[2]],m=f.kind==='ingredient'?adventureMesh[f.item]:f.kind==='key'?practiceKeyMesh:bookMesh;draw(m,spot,t);ringSparks(v,spot,t,26,.55+Math.sin(q*Math.PI)*.3,colour);ringSparks(v,[p[0],p[1]+.3,p[2]],-t,18,1.05,colour);}
}
function adventureClick(e){
 const b=e.target?.closest?.('[data-adventure-action]');if(!b||b.disabled||!adventure)return;const action=b.dataset.adventureAction,[k,arg]=action.split(':'),a=adventure,n=Number(arg);
 const diff=$('advDifficulty')?.value;if(['easy','medium','hard'].includes(diff))adventureDifficulty=diff;
 if(k==='menu'){practiceMenu();return;}if(k==='trial'){trialButton(n);return;}if(k==='spells'){spellMenu();return;}if(k==='spell'){chooseLesson(arg);return;}if(k==='reserve'&&!progressFor().white&&progressFor().reserved.has(arg)){adventureApproach('reserve','r'+data.spells[arg].room+':goal',{spell:arg,title:'Collect reserved white key'});return;}if(k==='roll'){rollPractice();return;}if(k==='rollWalk'){rollWalk();return;}if(k==='key'){keyMenu();return;}if(k==='keyHut'){adventureApproach('key','r10:goal',{title:'The Hut · activate your key'});return;}if(k==='keyClass'){adventureApproach('key','r'+n+':goal',{title:data.rooms[n].name+' · Shadow Step'});return;}if(k==='activateRandom'){const opts=data.houses.filter(h=>h.id!==a.who&&!progressFor().keys.has(h.id));if(opts.length)activateKey(opts[Math.floor(Math.random()*opts.length)].id);return;}if(k==='portal'){portalMenu();return;}if(k==='teleport'){teleportTo(action.slice(9));return;}if(k==='activate'){activateKey(n);return;}if(k==='ceremony'){adventureApproach('ceremony',data.hallId,{title:'Dining Hall ceremony'});return;}
 if(k==='weaveRetry'){startWeave(a.spell,a.weaveMode);return;}if(k==='spellReward'){startAdventureFx('spell',2000,{title:data.spells[a.spell].name});return;}
 if(k==='reward'){if(a.trial===4){beginCeremony(performance.now());return;}startAdventureFx('ingredient',2100,{item:a.trial,title:data.houses[a.trial].item+' collected!'});return;}
 if(k==='retry'||k==='fresh'){startTrial(a.trial,performance.now(),k==='retry');return;}
 if(a.phase!=='trial'||a.result)return;
 if(k==='guess'){a.word=String($('advWord').value||'').toUpperCase().replace(/[^A-Z]/g,'');if(!trialAction({type:'guess',word:a.word}))$('advWord').focus?.();return;}
 if(k==='pick'||k==='rotate'||k==='ingredient'||k==='brew'){trialAction({type:k,...(k==='pick'?{slot:n}:{id:n})});return;}
 if(k==='release'||k==='resetBrew'){trialAction({type:k==='resetBrew'?'reset':'release'});return;}
 if(k==='rune'){if(a.sequence.length>=a.z.answer.length)return;const shape=Trials.view(a.z,a.trial,adventureDifficulty,performance.now(),a.insight,null);if(!shape.ready)return;if(shape.coloured)a.rune=n;else a.sequence.push({rune:n,colour:null});renderTrial(performance.now(),true);return;}
 if(k==='rcolour'&&a.rune!==null){a.sequence.push({rune:a.rune,colour:n});a.rune=null;renderTrial(performance.now(),true);return;}
 if(k==='undoRune'){a.rune=null;a.sequence.pop();renderTrial(performance.now(),true);return;}
 if(k==='recall'){trialAction({type:'recall',sequence:a.sequence});}
}
$('adventure').onclick=openAdventure;$('adventureClose').onclick=leaveAdventure;AB.onclick=adventureClick;AB.oninput=e=>{if(e.target?.id==='advWord'&&adventure?.phase==='trial')adventure.word=String(e.target.value).toUpperCase().replace(/[^A-Z]/g,'');};AB.onkeydown=e=>{if(e.target?.id==='advWord'&&e.key==='Enter'){e.preventDefault();adventureClick({target:{closest:()=>({dataset:{adventureAction:'guess'}})}});}};
function adventureInspect(){const a=adventure;return {phase:a?.phase||null,trial:a?.trial??null,spell:a?.spell||null,effect:adventureFx?.kind||null,trialReady:a?.phase==='trial'?Trials.view(a.z,a.trial,adventureDifficulty,performance.now(),a.insight,a.result).ready:false,result:a?.result?{...a.result}:null,progress:practice.map(p=>({items:[...p.items],spells:[...p.spells.entries()],white:p.white,reserved:p.reserved.size,keys:[...p.keys],brewed:p.brewed}))};}
