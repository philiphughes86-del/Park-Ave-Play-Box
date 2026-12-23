'use strict';
// Run the existing Survey Says rules in one server-owned, browser-free context.
// Only role-specific rendered HTML and public metadata leave this context.
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const {randomBytes}=require('node:crypto');
const dialogue=require('../../dialogue/fortunes');
// Only interchangeable commentary can change speaker. Questions, answer names,
// scores, instructions and personalised cues stay in their authored slot.
const reactionIds={suspense:['voice-suspense-0','voice-suspense-1','voice-suspense-2','voice-suspense-3','suspense','suspense-alt','suspense-10'],'top-check':['finale-is-top','jerry-top-check-1','jerry-top-check-2']};
function pickSurveyReaction(group,mix,dual,choose,random=Math.random){
  if(!group)return null;
  const target=Math.ceil((mix.total+1)*.30);
  // Save some opportunities for the actual verdict instead of making Janine
  // the suspense announcer every time. A larger deficit takes priority.
  const preferred=dual&&mix.secondary<target&&(group!=='suspense'||mix.secondary<target-1||random()<.45)?2:1;
  // Keep the prior Jerry outcome/name handling unless replacing it with a ready Janine reaction.
  for(const slot of preferred===2?[2,1]:[1]){
    const ids=slot===2?dialogue.lines.filter(l=>l.scene===group&&l.id.startsWith('janine-'+group+'-')).map(l=>l.id):(reactionIds[group]||[]);
    const ready=ids.map(id=>dialogue.lines.find(l=>l.id===id)).map(l=>({line:l,cue:choose(l.text,{slot,fallback:[]})})).filter(x=>x.cue?.bank&&x.cue.duration>0&&x.cue.duration<=3500);
    if(!ready.length)continue;
    const fresh=ready.filter(x=>!mix.recent.includes(x.line.id));
    const pool=fresh.length?fresh:ready.filter(x=>x.line.id!==mix.recent.at(-1));
    const options=pool.length?pool:ready,selected=options[Math.floor(random()*options.length)];
    mix.recent.push(selected.line.id);if(mix.recent.length>6)mix.recent.shift();
    return {slot,cue:selected.cue};
  }
  return null;
}
const source=fs.readFileSync(path.join(__dirname,'../..','index.html'),'utf8').match(/<script>([\s\S]*?)<\/script>/)[1].replace(/render\(\);\s*$/,'');
function createEngine({onChange=()=>{},onResult=()=>{},fast=false,prepareVoice=()=>{},prepareMatchVoice=()=>{},chooseVoice=()=>null,voiceAssignment=()=>({explicit:false}),prepareNames=null,nameProgress=()=>null,cancelNames=()=>{},autoStart=!fast,luckyAvailable=()=>false,luckyGrant=()=>false}={}){
  const elements=new Map(), noop=()=>{};
  const node=()=>({innerHTML:'',textContent:'',value:'',hidden:false,dataset:{},classList:{toggle:noop,remove:noop,add:noop},addEventListener:noop,querySelectorAll:()=>[]});
  const document={getElementById:id=>{if(!elements.has(id))elements.set(id,node());return elements.get(id);},querySelectorAll:()=>[],addEventListener:noop,body:node(),visibilityState:'visible'};
  const timers=new Map();let sequence=0,suspended=false;
  function arm(id,t){t.due=Date.now()+t.remaining;t.handle=setTimeout(()=>{timers.delete(id);t.fn();},t.remaining);t.handle.unref?.();}
  function later(fn,ms){const id=++sequence,t={fn,remaining:Math.max(0,fast&&ms!==45000?Math.min(ms,10):ms),handle:null};timers.set(id,t);if(!suspended)arm(id,t);return id;}
  function cancel(id){const t=timers.get(id);if(t)clearTimeout(t.handle);timers.delete(id);}
  function suspendTimers(){if(suspended)return;suspended=true;for(const t of timers.values()){clearTimeout(t.handle);t.remaining=Math.max(0,t.due-Date.now());t.handle=null;}}
  function resumeTimers(){if(!suspended)return;suspended=false;for(const [id,t] of timers)arm(id,t);}
  function resetTimers(){for(const id of timers.keys())cancel(id);suspended=false;}
  const context=vm.createContext({document,window:{scrollTo:noop},localStorage:{getItem:()=>null,setItem:noop},setTimeout:later,clearTimeout:cancel,console,PAPBAvatar:require('../../avatars/legacy-bridge')});
  // Load the shared guide dependencies before the inline hub code, as the browser does.
  context.PAPBAdventure=require('../adventure/adventure-engine');
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../..','games/adventure/adventure-guide.js'),'utf8'),context,{filename:'games/adventure/adventure-guide.js'});
  vm.runInContext(source,context,{filename:'survey-original.js'});
  context.surveyLuckyAvailable=(match,id)=>luckyAvailable('fortunes',match,id);context.surveyLuckyGrant=(match,id)=>luckyGrant('fortunes',match,id);context.surveyScript=dialogue;context.pickSurveyReaction=pickSurveyReaction;context.prepareNames=prepareNames;context.nameProgress=nameProgress;context.cancelNames=cancelNames;context.fastPreparation=fast;context.autoStartSurvey=autoStart;
  context.suspendTimers=suspendTimers;context.resumeTimers=resumeTimers;context.resetTimers=resetTimers;context.changed=onChange;context.result=onResult;context.prepareVoice=prepareVoice;context.prepareMatchVoice=prepareMatchVoice;context.chooseVoice=chooseVoice;context.voiceAssignment=voiceAssignment;context.newId=()=>randomBytes(12).toString('hex');
  const engine=vm.runInContext(`
    (() => {
      const draw=renderGame;
      let matchId=null, cueSeq=0, cues=[], saved=false, roomRoster=[];
      let lastDemoFinaleOrder='';
      const emit=(text,kind,speak=true,line={})=>{
        if(!text&&!kind)return null;
        let chosen=null;
        if(speak&&text&&game?.settings.voice&&game.settings.host!=='human'){
          const label=line.label||'';let slot=line.slot===2&&voiceAssignment().secondary?2:1;
          let fallback=line.fallback||[];
          if(!fallback.length&&!line.noFallback){
            if(label==='ANSWER SUBMITTED')fallback=['submitted','submitted-alt'];
            else if((kind||line.kind)==='suspense')fallback=['suspense','suspense-alt','suspense-2'];
            else if(label==='CORRECT ANSWER')fallback=line.top?['top','top-alt']:['correct','correct-alt'];
            else if(label==='INCORRECT ANSWER')fallback=game.activeSubmission?.status==='duplicate'?['duplicate','duplicate-alt','duplicate-2']:game.activeSubmission?.value==='No answer'?['timeout','timeout-alt']:['wrong','wrong-alt'];
            else if(label==='NEXT CONTESTANT'||label==='TEAM TURN')fallback=['turn'];
            else if(label==='PLAY OR PASS')fallback=['choice'];
            else if(label==='HEAD TO HEAD')fallback=['head-to-head'];
            else if(label==='STEAL WARNING')fallback=['steal-warning'];
          }
          const mix=game.dialogueMix??={total:0,secondary:0,recent:[]};
          const group=label==='ANSWER SUSPENSE'?'suspense':label==='TOP ANSWER CHECK'?'top-check':label==='CORRECT ANSWER'?(line.top?'top':'correct'):label==='INCORRECT ANSWER'?(game.activeSubmission?.status==='duplicate'?'duplicate':game.activeSubmission?.value==='No answer'?'timeout':'wrong'):null;
          const reaction=voiceAssignment().explicit&&slot===1?pickSurveyReaction(group,mix,!!voiceAssignment().secondary,chooseVoice):null;
          if(reaction){slot=reaction.slot;chosen=reaction.cue;}
          const exact=chosen||chooseVoice(text,{slot,fallback:[]});
          if(exact?.bank)chosen=exact;
          else if(line.canonical){const canonical=chooseVoice(line.canonical,{slot,fallback:[]});if(canonical?.bank)chosen=canonical;}
          if(!chosen&&!line.optionalPrepared){const groups={suspense:'suspense',submitted:'submitted',correct:'correct',top:'top',wrong:'wrong',duplicate:'duplicate',timeout:'timeout',turn:'turn',choice:'choice',buzz:'buzz'};const group=groups[fallback[0]];if(group)fallback=[...new Set([...fallback,...surveyScript.lines.filter(l=>l.scene===group&&l.slot===slot&&(!l.id.startsWith('banter-'))).map(l=>l.id)])];chosen=chooseVoice(text,{slot,fallback});}
          if(line.optionalPrepared&&!chosen?.bank)return null;
          mix.total++;if(slot===2)mix.secondary++;
          game.speakerSlot=slot;game.speaker=chosen?.speaker||(slot===2?'Janine':'Jerry');
          if(chosen){text=chosen.text;game.message=text;if(game.phase==='finish')game.awardMessage=text;if(game.presentation){game.presentation.text=text;game.presentation.label=chosen.speaker;}}
        }
        const cue={id:++cueSeq,text:text||'',kind:kind||null,speak,...(chosen||{}),...(voiceAssignment().explicit&&speak?{preparedOnly:true}:{})};
        cues.push(cue);if(cues.length>24)cues.shift();return cue;
      };
      render=renderGame=()=>{changed();};
      syncMusic=duckMusic=syncWakeLock=unlockAudio=()=>{};
      tone=kind=>emit('',kind,false);
      present=(text,kind,line={})=>{const cue=emit(text,kind,true,line);if(line.label==='ANSWER TIMER')changed();return cue;};
      const originalSpeak=speakStep;
      speakStep=(line,done)=>{if(line.kind)tone(line.kind);const cue=emit(line.silent?'':line.text,null,!line.silent,line);if(line.optionalPrepared&&!cue){if(line.revealSubmission&&game.activeSubmission)game.activeSubmission.visible=true;done();return;}if(cue?.bank&&cue.duration&&!line.silent){const g=game,serial=g.serial;autoTimer=setTimeout(()=>{if(game===g&&g.serial===serial)done();},cue.duration+Math.min(line.pause??80,400)+160);changed();}else{originalSpeak({...line,kind:null,text:cue?.text||line.text,pause:Math.min(line.pause??80,400)},done);changed();}};
      ssAnswerReady=text=>!!chooseVoice(text,{slot:1,fallback:[]})?.bank;
      ssQueueSubmission=(i,value,finale)=>{if(!ssEnabled()||!String(value||'').trim())return;const safe=ssSafe(value);if(safe==='your answer'||safe==='nothing')return;prepareVoice(ssSafe(who(i))+(finale?' said ':' says ')+safe+'.',1,finale?80:100);};
      partyRoster=()=>roomRoster;
      // Only the LAN voice bridge enables the authored dual-host bank.
      const lineById=id=>surveyScript.lines.find(l=>l.id===id);
      ssEnabled=()=>!!(game?.settings.voice&&game.settings.host!=='human'&&voiceAssignment().explicit);
      ssDual=()=>ssEnabled()&&!!voiceAssignment().secondary;
      const resolveLine=id=>{const l=lineById(id);if(!l)return null;let text=l.text;if(text.includes('{{voice1}}'))text=text.split('{{voice1}}').join(ssName(1));if(text.includes('{{voice2}}'))text=text.split('{{voice2}}').join(ssName(2));return {text,slot:l.slot,noFallback:true};};
      ssLine=(id,kind=null,opts={})=>{const l=resolveLine(id);if(l)say(l.text,kind,{...l,...opts});};
      ssName=slot=>chooseVoice('Welcome to Survey Says!',{slot})?.speaker||(slot===2?'Janine':'Jerry');
      ssBanterLines=scene=>{if(!ssDual()||!paced())return [];let g=game,b=g.dialogueBanter??={count:0,used:[],rounds:[]};if(b.count>=Math.min(8,g.types.length+3)||b.rounds.includes(g.r)&&!['opening','close'].includes(scene)||(['opening','close'].includes(scene)&&b.used.includes(scene)))return [];let candidates=surveyScript.exchanges.filter(x=>x.scene===scene).map(x=>x.cues.map(resolveLine)).filter(seq=>seq.every(l=>l&&chooseVoice(l.text,{slot:l.slot,fallback:[]})?.bank));if(!candidates.length)return [];let chosen=candidates[Math.floor(Math.random()*candidates.length)];b.count++;b.used.push(scene);if(!['opening','close'].includes(scene))b.rounds.push(g.r);return chosen.map(l=>({...l,pause:120}));};
      ssBanter=scene=>ssBanterLines(scene).forEach(l=>say(l.text,null,l));
      ssParticipation=losing=>{const ids=ssDual()?(losing?['participation-janine-1','participation-janine-2','participation-janine-3']:['participation-janine-neutral']):['participation-jerry'];const options=ids.map(resolveLine),ready=options.filter(l=>chooseVoice(l.text,{slot:l.slot,fallback:[]})?.bank);const pool=ready.length?ready:options;return pool[Math.floor(Math.random()*pool.length)];};
      ssClosing=()=>{if(!ssEnabled()||!paced())return [];return (ssDual()?['close-request','close-reply','close-farewell']:['close-farewell']).map(resolveLine);};
      let lastIntro=-1;const openingIntro=()=>{const variants=Array.from({length:7},(_,i)=>i).filter(i=>i!==lastIntro).filter(i=>i===0||['j','n'].slice(0,ssDual()?2:1).every(k=>{const l=resolveLine('intro-variant-'+i+'-'+k);return l&&chooseVoice(l.text,{slot:l.slot,fallback:[]})?.bank}));const i=variants[Math.floor(Math.random()*variants.length)]??0;lastIntro=i;return i===0?[resolveLine('intro-jerry'),...(ssDual()?[resolveLine('intro-janine')]:[])]:[resolveLine('intro-variant-'+i+'-j'),...(ssDual()?[resolveLine('intro-variant-'+i+'-n')]:[])];};
      const teamIntro=t=>'Team '+teamName(t)+': '+members(t).map(i=>ssSafe(who(i))).join(', ')+'.';
      ssNamedTurn=i=>{let text=ssSafe(who(i))+', over to you.';return chooseVoice(text,{slot:1,fallback:[]})?.bank?text:null;};
      ssCaptainName=i=>{let text=ssSafe(who(i))+', you are the captain of your team.';return chooseVoice(text,{slot:ssDual()?2:1,fallback:[]})?.bank?text:null;};
      const originalEnterPhase=enterPhase;enterPhase=(phase,seconds,actor)=>{originalEnterPhase(phase,seconds,actor);if(phase==='roundEnd'&&game.settings.autoAdvance){const g=game;autoTimer=setTimeout(()=>{if(game===g&&g.phase==='roundEnd')revealRest()},1500);}};
      const autoFinale=()=>{const g=game;if(g?.settings.autoAdvance&&g.phase==='finaleSetup'&&g.finale.selectionLocked)autoTimer=setTimeout(()=>{if(game===g&&g.phase==='finaleSetup')beginFinale()},2500);};
      const origStartFinale=startFinale,origConfirm=confirmFinalists,origDefault=lockDefaultFinalists;startFinale=()=>{origStartFinale();autoFinale()};confirmFinalists=(...a)=>{const ok=origConfirm(...a);if(ok)autoFinale();return ok};lockDefaultFinalists=()=>{origDefault();autoFinale()};
      const originalNewRound=newRound;
      newRound=()=>{originalNewRound();if(ssEnabled()){for(const a of current().a){const text=a[0]+'!';if(!chooseVoice(text,{slot:1,fallback:[]})?.bank)prepareVoice(text,1,45);} }};
      const originalBeginShow=beginShow;

      const openingPickCount=t=>Object.values(game.openingPicks||{}).filter(x=>x===t).length;
      // Optional How to Play after the welcome: presenters offer it, the host chooses Yes or No (20 seconds, then No).
      const howToText={'howto-offer':'Before we start, would you like a quick reminder of how to play?','howto-skip':'No reminder needed. You all know what you are doing!','howto-1':'We asked one hundred people a question. Your job is to find the answers on the board.','howto-2':'Each round starts with a face-off. Buzz first and give the best answer to win control for your team.','howto-3':'The winning team plays or passes. Take turns finding answers, but three strikes hands the other team a chance to steal.','howto-4':'Double Up rounds are worth twice the points, and the winning team can play The Golden Five for a big cash bonus.','howto-done':'That is all there is to it. Let us play!'};
      const howToLine=(id,label)=>({...(ssEnabled()&&resolveLine(id)||{text:howToText[id],slot:['howto-2','howto-4','howto-offer-janine'].includes(id)&&ssDual()?2:1,noFallback:true}),label,scene:id});
      function offerHowTo(done){const g=game;if(!g||!paced()||g.howToOffered||g.settings.howToOffer===false){done();return;}g.howToOffered=true;const lines=[howToLine('howto-offer','HOW TO PLAY?')];if(ssEnabled()&&ssDual()){const l=resolveLine('howto-offer-janine');if(l)lines.push({...l,label:'HOW TO PLAY?',scene:'howto-offer'});}runPresentation(lines,null,()=>{if(game!==g)return;g.phase='howTo';g.serial++;g.deadline=Date.now()+20000;g.howToDone=done;g.presentation={label:'HOW TO PLAY?',text:'Host, choose Yes or No.',scene:'howto-offer'};renderGame();autoTimer=setTimeout(()=>{if(game===g&&g.phase==='howTo')answerHowTo(false)},20000);});}
      function answerHowTo(yes){const g=game,done=g.howToDone;if(g.phase!=='howTo'||typeof done!=='function')return;stopClocks();g.howToDone=null;g.deadline=0;g.howToChoice=!!yes;const lines=yes?['howto-1','howto-2','howto-3','howto-4','howto-done'].map(id=>howToLine(id,'HOW TO PLAY')):[howToLine('howto-skip','HOW TO PLAY')];runPresentation(lines,null,()=>{if(game===g)done();});}
      surveyAfterOpening=offerHowTo;
      function finishOpening(){const g=game;stopClocks();g.deadline=0;g.teamsRevealed=true;g.opening=true;g.phase='intro';g.serial++;if(ssEnabled()){for(const t of [0,1])prepareVoice(teamIntro(t),ssDual()?2:1,90);for(let r=0;r<g.types.length;r++){const ids=[0,1].map(t=>members(t)[r%members(t).length]);prepareVoice(who(ids[0])+' and '+who(ids[1])+', join me at the front for the face-off!',1,70);}}const lines=[0,1].flatMap(t=>[{text:'Team '+teamName(t)+'!',slot:1,noFallback:true,revealTeams:true},{text:teamIntro(t),slot:ssDual()?2:1,noFallback:true}]);if(g.preShowSelection){const intro=ssEnabled()?openingIntro():[{text:'Welcome to Survey Says!',slot:1}];if(paced()&&g.settings.music!==false&&g.settings.sound!==false)intro.unshift({text:'Survey Says!',kind:'intro',label:'WELCOME TO SURVEY SAYS!',scene:'theme',silent:true,duration:8000});lines.unshift(...intro.filter(Boolean));g.preShowSelection=false;}if(paced())runPresentation(lines,null,()=>offerHowTo(()=>{g.opening=false;newRound()}));else{g.opening=false;newRound()}}
      function finishColours(){const g=game;for(const t of [0,1])if(!g.colourConfirmed[t]){let preferred=g.teamColours[t]||(t?'yellow':'purple');g.teamColours[t]=g.teamColours[1-t]!==preferred?preferred:surveyTeamPalette.find(([id])=>id!==g.teamColours[1-t])[0];g.colourConfirmed[t]=true;}finishOpening();}
      function chooseColours(){const g=game;stopClocks();g.captains=[0,1].map(t=>members(t).find(i=>!person(i).bot)??members(t)[0]);if(!g.settings.customColours){finishOpening();return;}g.phase='colourPick';g.serial++;g.teamColours=['purple','yellow'];g.colourConfirmed=[false,false];g.teamsRevealed=true;g.deadline=Date.now()+45000;g.message='Captains, choose your team colours!';g.speakerSlot=1;if(!g.preShowSelection)present(g.message,null,{slot:1,noFallback:true});if(g.captains.every(i=>person(i).bot)){finishColours();return;}renderGame();autoTimer=setTimeout(()=>{if(game===g&&g.phase==='colourPick')finishColours()},45000);}
      function finishTeamPick(){const g=game;stopClocks();for(let i=0;i<g.roster.length;i++)if(!Object.hasOwn(g.openingPicks,i)){g.openingPicks[i]=openingPickCount(0)<=openingPickCount(1)?0:1;}g.roster.forEach((p,i)=>p.team=g.openingPicks[i]);chooseColours();}
      function chooseTeams(){const g=game;stopClocks();g.opening=false;if(!g.settings.openingTeams){chooseColours();return;}g.phase='teamPick';g.serial++;g.openingPicks={};g.teamsRevealed=false;g.deadline=Date.now()+45000;g.message="Let's meet our teams! Choose your side.";g.speakerSlot=2;if(!g.preShowSelection)present(g.message,null,{slot:2,noFallback:true});renderGame();autoTimer=setTimeout(()=>{if(game===g&&g.phase==='teamPick')finishTeamPick()},45000);}
      function openingScene(g,i,main){const picking=g.phase==='teamPick',max=Math.ceil(g.roster.length/2);const teamFor=j=>picking?g.openingPicks[j]:g.roster[j].team;const confirmed=t=>!picking&&g.colourConfirmed[t];const title=picking?'CHOOSE YOUR TEAM':'CAPTAINS · CHOOSE YOUR COLOURS';if(main)return '<section class="show introshow"><div class="eyebrow">'+(g.preShowSelection?'GETTING READY · ':'')+title+'</div>'+surveyLogo('compact')+clockHTML()+'<div class="pav-opening-roster">'+[0,1].map(t=>'<div class="team" style="--team-accent:'+teamColourHex(g.teamColours?.[t]||(t?'yellow':'purple'))+'"><h2>'+ (picking?'TEAM '+(t?'2':'1'):'TEAM '+teamName(t).toUpperCase())+'</h2><small>'+(picking?openingPickCount(t)+' / '+max:confirmed(t)?'Colour confirmed':'Waiting for captain')+'</small><p>'+g.roster.map((p,j)=>teamFor(j)===t?'<span>'+avatarMarkup(p)+' '+esc(p.name)+(g.captains?.[t]===j&&!picking?' · Captain':'')+'</span>':'').join('')+'</p></div>').join('')+'</div>'+surveyCaption(g)+'</section>';if(i<0)return '<section class="pav-opening-pick"><h2>'+title+'</h2><p>Watch the TV.</p></section>';if(picking)return '<section class="pav-opening-pick"><h2>Choose your team</h2><div class="pav-team-picker">'+[0,1].map(t=>'<button class="btn" '+(teamFor(i)===t?'aria-pressed="true"':openingPickCount(t)>=max?'disabled':'')+' onclick="lanOpeningTeam('+t+')">'+(t?'Team 2 ▶':'◀ Team 1')+' · '+openingPickCount(t)+' / '+max+'</button>').join('')+'</div><p>'+(teamFor(i)===undefined?'Swipe left or right to pick a side.':'Team '+(teamFor(i)+1)+' selected · waiting for everyone')+'</p>'+clockHTML()+'</section>';const t=teamFor(i);return '<section class="pav-opening-pick"><h2>'+ (g.captains[t]===i?'Captain, pick your colour':'Waiting for your captain')+'</h2><p>Team '+teamName(t)+'</p>'+(g.captains[t]===i&&!confirmed(t)?'<div class="pav-colour-grid">'+surveyTeamPalette.map(([id,hex])=>'<button class="btn" style="--pick:'+hex+'" '+(confirmed(1-t)&&g.teamColours[1-t]===id?'disabled ':'')+'aria-pressed="'+(g.teamColours[t]===id)+'" onclick="lanCaptainColour(&quot;'+id+'&quot;)">'+teamColourLabel(id)+'</button>').join('')+'</div><button class="btn ss-colour-confirm" '+(confirmed(1-t)&&g.teamColours[1-t]===g.teamColours[t]?'disabled':'')+' onclick="lanConfirmCaptainColour()">Confirm '+teamColourLabel(g.teamColours[t])+'</button>':'')+clockHTML()+'</section>';}

      beginShow=()=>{if(game?.phase==='intro'&&(game.settings.customColours||game.settings.openingTeams)){const g=game;g.opening=true;const lines=[{text:'Welcome to Survey Says!',slot:1,noFallback:true}];if(ssEnabled()){lines.splice(0,1,...openingIntro());}if(paced()&&g.settings.music!==false&&g.settings.sound!==false)lines.unshift({text:'Survey Says!',kind:'intro',label:'WELCOME TO SURVEY SAYS!',scene:'theme',silent:true,duration:8000});if(paced())runPresentation(lines,null,chooseTeams);else chooseTeams();return;}if(game?.phase==='intro'&&ssEnabled()&&paced()){game.opening=true;if(game.settings.sound&&game.settings.music!==false)say('Survey Says!','intro',{label:'WELCOME TO SURVEY SAYS!',scene:'theme',silent:true,duration:1800});openingIntro().forEach(l=>say(l.text,null,l));ssLine(ssDual()?'intro-teams-janine':'intro-teams',null,{revealTeams:true});for(const t of [0,1])say(teamIntro(t),null,{slot:ssDual()?2:1,noFallback:true});let lines=game.lines;game.lines=[];runPresentation(lines,null,()=>offerHowTo(()=>{game.opening=false;newRound()}));return;}originalBeginShow();};
      const originalFinish=finishMatch;const originalAwards=playAwards;playAwards=winner=>{if(ssEnabled()){const g=game;for(const a of g.awards){const text=(a.teams?a.teams.map(t=>'Team '+teamName(t)).join(' and '):a.players.map(i=>who(i)).join(' and '))+', '+a.title.toLowerCase()+' tonight, with '+a.value+' '+a.unit+'.';prepareVoice(text,ssDual()?2:1,100);}prepareVoice('Team '+teamName(0)+', you scored '+g.scores[0]+' points. Team '+teamName(1)+', you scored '+g.scores[1]+' points.',ssDual()?2:1,100);}originalAwards(winner);};
      finishMatch=()=>{
        if(!game||game.done)return;
        originalFinish();
        if(!saved){
          saved=true;
          const winner=game.scores[0]===game.scores[1]?-1:game.scores[0]>game.scores[1]?0:1;
          result({id:matchId,gameId:'fortunes',contentMode:game.contentMode||'demo',date:new Date().toISOString(),winner,teamColours:game.teamColours||['purple','yellow'],scores:game.scores.slice(),winningPlayers:game.roster.filter(p=>p.team===winner).map(championIdentity),players:game.roster.filter(p=>!p.bot).map(p=>({id:p.id,name:p.name,avatar:p.avatar,team:p.team,stats:game.stats[game.roster.indexOf(p)]})),finale:game.finale&&game.finale.revealCount>=5?{team:game.finale.team??null,players:(game.finale.players||[]).map(i=>typeof i==='number'?game.roster[i]?.id:i).filter(Boolean),total:game.finale.total||0,topCount:game.finale.topCount||0,bonus:game.finale.bonus||0}:null});
        }
      };
      const fail=(message,status=409)=>{throw Object.assign(new Error(message),{status});};
      const check=(test,message='That action is not available now.',status=409)=>{if(!test)fail(message,status);};
      const index=m=>game?.roster.findIndex(p=>p.id===m.id)??-1;
      const presenter=m=>game?.host?.id===m.id;
      const stripPreview=html=>html.replace(/<label class="label"(?: for="previewPlayer")?>Test as player<\\/label><select[^>]*>[\\s\\S]*?<\\/select>/g,'').replace(/PHONE CONTROLLER · SIMULATED/g,'YOUR PHONE CONTROLLER').replace(/ · Local simulation/g,' · Live Wi-Fi').replace(/TEST MATCH COMPLETE/g,'MATCH COMPLETE').replace(/Test records/g,'Glory records');
      const control=(text,call)=>'<button class="btn" onclick="'+call+'">'+text+'</button>';
      function finishLoading(skipped=false){
        let g=game;if(!g||g.phase!=='loading')return;
        clearTimeout(autoTimer);const p=nameProgress()||{total:g.nameTotal,ready:0,failed:g.nameTotal};g.nameLoading={total:p.total,ready:p.ready,failed:p.failed,skipped:!!skipped,unavailable:Math.max(0,p.total-p.ready)};
        cancelNames();g.phase='intro';g.serial++;g.deadline=0;g.message='Waiting for the party host to start.';if(autoStartSurvey&&(g.settings.customColours||g.settings.openingTeams)){g.preShowSelection=true;chooseTeams();}else if(autoStartSurvey)beginShow();changed();
      }
      function beginLoading(){
        const g=game;if(!prepareNames||!ssEnabled()){if(autoStartSurvey){g.phase='loading';g.serial++;g.deadline=0;g.loadingStarted=Date.now();g.nameTotal=0;autoTimer=setTimeout(()=>{if(game===g&&g.phase==='loading')finishLoading()},fastPreparation?10:5000);}return;}
        const teamSlot=ssDual()?2:1,lines=g.settings.customColours||g.settings.openingTeams?[]:[{text:teamIntro(0),slot:teamSlot},{text:teamIntro(1),slot:teamSlot}];
        // Actual dialogue text is cached; no questions or hidden answers are generated here.
        for(let i=0;i<g.roster.length;i++){const n=ssSafe(who(i));lines.push({text:n+', over to you.',slot:1});lines.push({text:n+', you are the captain of your team.',slot:ssDual()?2:1});}
        // Only prepare full lines actually consumed by this game. Standalone names are not spoken independently.
        if(!autoStartSurvey)for(let i=0;i<g.roster.length;i++){const n=ssSafe(who(i));lines.push({text:n,slot:1});if(ssDual())lines.push({text:n,slot:2});}
        if(!g.settings.openingTeams)for(let r=0;r<g.types.length;r++){const ids=[0,1].map(t=>{const team=members(t);return team[r%team.length]});lines.push({text:who(ids[0])+' and '+who(ids[1])+', join me at the front for the face-off!',slot:1});}
        const p=prepareNames(lines);if(!p){if(autoStartSurvey){g.phase='loading';g.serial++;g.deadline=0;g.loadingStarted=Date.now();g.nameTotal=0;autoTimer=setTimeout(()=>{if(game===g&&g.phase==='loading')finishLoading()},fastPreparation?10:5000);}return;}
        g.phase='loading';g.serial++;g.deadline=0;g.nameTotal=p.total;g.loadingStarted=Date.now();const min=fastPreparation?0:5000,limit=fastPreparation?180:120000;
        const tick=()=>{if(game!==g||g.phase!=='loading')return;const progress=nameProgress();let elapsed=Date.now()-g.loadingStarted;if(elapsed>=limit||elapsed>=min&&!progress?.active){finishLoading(elapsed>=limit&&!!progress?.active);return;}autoTimer=setTimeout(tick,150);};
        autoTimer=setTimeout(tick,150);
      }
      function view(m,hasTV=false){
        if(!game)return null;
        const g=game,i=index(m),admin=m.role==='host',tv=m.role==='tv',main=tv,audible=tv||(admin&&!hasTV),isPresenter=presenter(m);
        const previous={role,playerIndex,viewMode};
        let html='';
        try{
          role=m.role;playerIndex=i;viewMode='tv';if(!['loading','teamPick','colourPick'].includes(g.phase))draw();
          const board=$('main').innerHTML;
          if(['teamPick','colourPick'].includes(g.phase)){html=openingScene(g,i,main);}else if(g.phase==='loading'){
            html='<section class="show introshow survey-loading"><div class="eyebrow">SURVEY SAYS! · GETTING READY</div><div class="intro-logo">'+surveyLogo()+'</div><div class="survey-loading-lights" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><h1 data-survey-holding-message role="status">Warming up the buzzers…</h1><p class="muted">Preparing tonight’s show</p>'+'</section>';
          }else if(g.phase==='howTo'){html=main?board:admin?'<section class="panel ss-howto-phone"><div class="eyebrow">SURVEY SAYS! · HOW TO PLAY</div><h2>Play a quick How to Play?</h2><p>Jerry and Janine will explain the rules on the TV.</p><div class="ss-howto-buttons"><button class="btn" onclick="lanHowTo(true)">Yes</button><button class="btn secondary" onclick="lanHowTo(false)">No</button></div>'+clockHTML()+'</section>':'<section class="panel ss-howto-phone"><h2>How to play?</h2><p>The host is choosing. Watch the TV.</p></section>';
          }else if(g.opening){html=main?board:'<section class="panel"><h2>Welcome to Survey Says!</h2><p>Watch the show. Your controls will appear when the round starts.</p></section>';
          }else if(g.phase==='intro'){
            html=main?board.replace(/<button class="btn" onclick="beginShow\\(\\)">[\\s\\S]*?<\\/button>/,''):'<section class="panel"><h2>Ready to play!</h2><p>Waiting for the host to start the show.</p></section>';
            if(admin)html+=control('Start show →','beginShow()');
          }else if(g.done){
            html=main?board.replace(/<div class="actions" style="justify-content:center">[\\s\\S]*?<\\/div><\\/section>$/,'</section>'):'<section class="panel ss-phone-ceremony"><div class="eyebrow">SURVEY SAYS! · AWARDS</div><h2>Tonight’s stars</h2>'+(g.awardMessage?'<p class="ss-ceremony-line">'+esc(g.awardMessage)+'</p>':'<p>Awards are being revealed.</p>')+'<p class="muted">React to the winners below. Your personal results will be ready shortly.</p></section>';
            if(admin&&g.awardsComplete)html+=control('Return everyone to lobby','lanReturn()');else if(admin)html+=control('⏩ Skip to final results','lanSkipSurveyScene()');
            else if(!tv&&g.awardsComplete)html+='<p class="notice">Your final results are ready.</p>';
          }else{
            if(main)html=board;
            if(i>=0){
              role='player';playerIndex=i;viewMode='player';
              if(g.finale){draw();html+=stripPreview($('main').innerHTML);}
              else html+=stripPreview(playerPanel(g,current()));
            }else if(!main&&!isPresenter)html='<section class="panel"><h2>Watch the show</h2><p>Follow the current round on the TV.</p></section>';
            if(isPresenter&&g.phase==='review')html+='<section class="panel">'+reviewPanel()+'</section>';
            if(admin){
              if(g.phase==='roundEnd')html+=roundHostControls();
              if(g.phase==='finaleSetup'&&g.finale.selectionLocked&&!g.settings.autoAdvance)html+=control('Start Big Money','beginFinale()');
              if(g.phase==='finaleResult'&&!g.settings.autoAdvance)html+=control('Tonight’s Stars →','finishMatch()');
            }
          }
          if(i>=0&&main&&!['teamPick','colourPick'].includes(g.phase)&&g.done)html='<div class="notice">'+esc(g.roster[i].name)+(g.teamsRevealed?' · TEAM '+teamName(g.roster[i].team).toUpperCase():'')+'</div>'+html;if(admin&&g.phase==='presentation'&&g.skipPresentation)html+=control(g.opening?'⏩ Skip to face-off':g.roundAwarded&&!g.finale?'⏩ Skip to next round / results':'⏩ Skip commentary','lanSkipSurveyScene()');if(admin&&g.phase==='finaleReveal'&&g.skipFinaleNarration)html+=control('⏩ Next reveal','lanSkipSurveyScene()');
          if(admin)html+='<details class="panel ss-host-tools" '+(g.paused?'open':'')+'><summary>Party host controls</summary>'+(g.phase!=='loading'&&!(g.done&&g.awardsComplete)?control(g.paused?'▶ Resume game':'Ⅱ Pause game','lanPauseSurvey()'):'')+control('End match / return to lobby','lanReturn()')+'</details>';
          const phase=g.phase,f=g.finale;
          let action=null;
          if(!g.done){
            if(isPresenter&&phase==='review')action='Review answer';
            else if(i>=0){
              if(phase==='presentation'&&g.presentation?.scene==='bonusReady'&&g.hiddenPrize?.claimedBy===i)action='Spin your bonus wheel';else if(phase==='teamPick'&&!Object.hasOwn(g.openingPicks,i))action='Choose your team';else if(phase==='colourPick'&&g.captains.includes(i)&&!g.colourConfirmed[g.roster[i].team])action='Choose team colour';else if(phase==='howTo'&&admin)action='Choose How to Play';else if(phase==='buzz'&&canFaceBuzz(g,i))action='Get ready to buzz';
              else if(['face1','face2','play'].includes(phase)&&g.actor===i)action='Your turn';
              else if(phase==='choice'&&g.actor===i)action='Play or Pass';
              else if(phase==='steal'&&person(i).team===1-g.team&&(g.conferenceStage==='suggest'||g.actor===i))action=g.conferenceStage==='suggest'?'Suggest an answer':'Choose the final answer';
              else if(phase==='finaleSetup'&&f?.captain===i&&!f.selectionLocked)action='Choose finalists';
              else if(phase==='finalePlay'&&f?.players.includes(i)&&!f.locked[f.players.indexOf(i)])action='Your Big Money answer';
            }
          }
          const actionWindow=action?matchId+':'+g.serial+':'+g.r+':'+phase+':'+(f?.index??-1)+':'+action:null;
          const waitingForHost=(!g.settings.autoAdvance&&(['intro','roundEnd','finaleResult'].includes(phase)||(phase==='finaleSetup'&&f?.selectionLocked)))||(phase==='finish'&&g.awardsComplete);
          return {luckyRevealPlayer:g.presentation?.scene==='prizeReveal'&&g.hiddenPrize?.luckyBox?g.roster[g.hiddenPrize.claimedBy]?.id:null,personalPoints:i>=0&&!g.moneyConverted?(g.stats[i]?.matchPoints||0):null,answerReaction:!tv&&i>=0&&['presentation','roundEnd'].includes(g.phase)&&!g.done&&!g.paused&&g.activeSubmission&&g.activeSubmission.visible!==false&&g.activeSubmission.value!=='No answer'&&g.activeSubmission.actor!==i?{id:g.activeSubmission.reactionId,answer:g.activeSubmission.value,selected:g.activeSubmission.reactions?.[i]||null}:null,personalCash:i>=0?(g.rewardsFinalized?surveyRevealedCash(g,i):Math.floor((g.scores[g.roster[i].team]||0)*100/Math.max(1,members(g.roster[i].team).length))+(g.stats[i]?.bonusPence||0)):0,flaggable:!tv&&g.questionVisible&&current()?.q?[{id:'question',kind:'question',text:current().q},...(g.answerLog||[]).filter(e=>e.status!=='pending').map((e,j)=>({id:'answer-'+j,kind:'answer',text:current().q+' · Submitted: '+e.value+(e.canonical?' · Accepted: '+e.canonical:' · '+e.status)}))]:[],action:g.paused?null:action,actionWindow:g.paused?null:actionWindow,waitingForHost:!g.paused&&waitingForHost,paused:!!g.paused,id:matchId,gameId:'fortunes',phase:g.phase,loadingStarted:g.phase==='loading'?g.loadingStarted:undefined,serial:g.serial,round:g.r,finaleIndex:g.finale?.index??-1,deadline:g.deadline,html:stripPreview(html),playerIndex:i,teamColours:g.teamColours||['purple','yellow'],team:i>=0&&g.teamsRevealed?g.roster[i].team:null,teamsRevealed:!!g.teamsRevealed,mainScreen:main,cueSeq,presentationScene:g.presentation?.scene||null,settings:{sound:g.settings.sound,music:g.settings.music,voice:g.settings.voice,host:g.settings.host,backgroundMusic:g.settings.backgroundMusic,keepAwake:g.settings.keepAwake,animations:g.settings.animations},message:g.message,cues:audible?cues.slice():[],done:g.done,ceremonyReady:g.done&&!!g.awardsComplete,ceremonyResult:g.done&&g.awardsComplete?{winner:g.scores[0]===g.scores[1]?-1:g.scores[0]>g.scores[1]?0:1,teamColours:g.teamColours||['purple','yellow'],scores:g.scores.slice(),awards:(g.awards||[]).map(a=>({title:a.title,icon:a.icon,value:a.value,unit:a.unit,bonusPence:a.bonusPence||0,recipients:a.teams?a.teams.map(t=>'Team '+teamName(t)):a.players.map(i=>g.roster[i].name)})),players:g.roster.map((p,i)=>({id:p.id,name:p.name,avatar:p.avatar,bot:!!p.bot,team:p.team,stats:{winningsPence:g.stats[i]?.winningsPence||0,matchPoints:g.stats[i]?.matchPoints||0,teamCashPence:g.stats[i]?.teamCashPence||0,mainCashPence:g.stats[i]?.mainCashPence||0,finaleCashPence:g.stats[i]?.finaleCashPence||0,playerCountBonusPence:g.stats[i]?.playerCountBonusPence||0,participationPence:g.stats[i]?.participationPence||0,winnerBonusPence:g.stats[i]?.winnerBonusPence||0,bonusPence:g.stats[i]?.bonusPence||0,awardBonusPence:g.stats[i]?.awardBonusPence||0}}))}:null};
        }finally{role=previous.role;playerIndex=previous.playerIndex;viewMode=previous.viewMode;}
      }
      function start(roster,config={},privateQuestions=null){
        check(!game,'A match is already running.');
        roomRoster=roster.slice();
        let ps=roomRoster.filter(p=>p.contestant&&p.online);
        check(ps.length>=2,'Need two connected contestants.');
        const d={...defaults,autoAdvance:config.autoAdvance===true&&config.pacing!==false,openingTeams:config.openingTeams===true&&config.teams==='players',customColours:config.customColours===true};
        for(const k of ['sound','music','voice','subtitles','animations','duel','pacing','keepAwake','backgroundMusic','finale'])if(typeof config[k]==='boolean')d[k]=config[k];
        if(['quick','standard','extended'].includes(config.length))d.length=config.length;
        d.turnSeconds=surveyAnswerSeconds(config.turnSeconds);
        let host=null;
        if(config.host==='human'){
          host=roomRoster.find(p=>p.id===config.presenterId&&!p.bot&&p.online);
          check(host,'Choose a connected human presenter.');
          ps=ps.filter(p=>p.id!==host.id);d.host='human';
          if(['review','auto','manual'].includes(config.approval))d.approval=config.approval;
        }
        check(ps.length>=2,'Need two contestants after selecting the presenter.');
        let lineup;
        if(config.teams==='manual'){
          lineup=ps.map(p=>({...p,team:config.teamById?.[p.id]}));
          check(lineup.every(p=>p.team===0||p.team===1)&&lineup.some(p=>p.team===0)&&lineup.some(p=>p.team===1),'Choose two non-empty teams.');
        }else lineup=shuffle(ps).map((p,i)=>({...p,team:i%2}));
        matchId=newId();cues=[];cueSeq=0;saved=false;
        let previousBank=bank;try{if(privateQuestions)bank=privateQuestions.main;beginMatch(d,lineup,host);if(privateQuestions)game.selectedFinaleQuestions=privateQuestions.finale.slice();else if(!fastPreparation){const order=shuffle(finaleBank.slice());const signature=order.slice(0,5).map(q=>q.q).join('\\n');if(signature===lastDemoFinaleOrder&&order.length>1)order.push(order.shift());lastDemoFinaleOrder=order.slice(0,5).map(q=>q.q).join('\\n');game.selectedFinaleQuestions=order.slice(0,5);}game.contentMode=privateQuestions?'full':'demo';game.luckyMatchId=matchId;}finally{bank=previousBank;}beginLoading();changed();
      }
      function command(m,data){
        check(game&&data.matchId===matchId,'This match has changed.');
        const g=game,i=index(m),admin=m.role==='host',type=data.type,v=data.value;
        check(m.role!=='tv','The TV is display only.',403);
        check(type==='return'||(data.serial===g.serial&&data.phase===g.phase&&data.round===g.r&&data.finaleIndex===(g.finale?.index??-1)),'The game has moved on.');
        if(type==='return'){check(admin,'Only the party host can end the match.',403);cancelNames();stopClocks();resetTimers();game=null;changed();return;}
        if(type==='finishEarly'){check(admin,'Host only.',403);if(g.done)return;check(!['loading','teamPick','colourPick','intro'].includes(g.phase),'Finish team setup first.');cancelNames();stopClocks();resetTimers();g.paused=false;g.serial++;g.lines=[];g.skipPresentation=null;g.bonusSpinStart=null;g.presentation=null;if(!(g.finale?.revealCount>=5))g.finale=null;g.endedEarly=true;emit('','stopSpeech',false);finishMatch();changed();return;}
        if(type==='pause'){check(admin,'Only the party host can pause.',403);check(g.phase!=='loading'&&!(g.done&&g.awardsComplete),'Cannot pause now.');if(g.paused){const elapsed=Date.now()-g.pausedAt;for(const key of ['deadline','buzzReadyAt','crossAt','prizeFlashAt'])if(g[key])g[key]+=elapsed;if(g.finale?.starAt)g.finale.starAt+=elapsed;if(g.hiddenPrize?.spinStarted)g.hiddenPrize.spinStarted+=elapsed;g.paused=false;g.pausedAt=0;resumeTimers();}else{g.paused=true;g.pausedAt=Date.now();suspendTimers();}changed();return;}
        check(!g.paused,'Game paused.');
        if(type==='answerReact'){const e=g.activeSubmission;check(i>=0&&!person(i).bot&&['presentation','roundEnd'].includes(g.phase)&&!g.done&&e&&e.visible!==false&&e.value!=='No answer'&&e.actor!==i&&v?.id===e.reactionId,'Answer reaction unavailable.',409);const kind={good:'great',bad:'facepalm'}[v?.kind]||v?.kind,liked=k=>k==='great'||k==='funny';check(['great','funny','awkward','facepalm'].includes(kind),'Unknown answer reaction.');e.reactions??={};const previous=e.reactions[i];if(previous===kind)return;if(liked(previous))g.stats[e.actor].answerLikes=Math.max(0,(g.stats[e.actor].answerLikes||0)-1);if(liked(kind))g.stats[e.actor].answerLikes=(g.stats[e.actor].answerLikes||0)+1;e.reactions[i]=kind;g.emotes[i]={kind:liked(kind)?'cheer':'shock',at:Date.now()};changed();return;}
        if(type==='gameReact'){check(i>=0&&g.phase!=='intro','Only contestants can react.',403);check(Object.hasOwn(avatarActions,v)||reactions.includes(v),'Unknown reaction.');g.emotes[i]={kind:v,at:Date.now()};changed();return;}
        if(type==='skipScene'){check(admin,'Only the party host can do that.',403);check((g.phase==='presentation'&&g.skipPresentation)||(g.done&&g.skipAwards)||(g.phase==='finaleReveal'&&g.skipFinaleNarration),'No presentation to skip.');emit('', 'stopSpeech',false);if(g.done)g.skipAwards();else if(g.phase==='finaleReveal')g.skipFinaleNarration();else{if(g.opening)g.skipOpeningToBuzz=true;const advance=g.roundAwarded&&!g.finale;g.skipPresentation();if(advance&&g.phase==='roundEnd')nextRound();}changed();return;}
        check(!g.done,'Match has finished.');
        if(g.deadline&&Date.now()>=g.deadline){if(g.phase==='teamPick')finishTeamPick();else if(g.phase==='colourPick')finishColours();else timeoutPhase();fail('Time has expired.');}
        const hostOnly=()=>check(admin,'Only the party host can do that.',403);
        const actorOnly=()=>check(i>=0&&i===g.actor,'It is not your turn.',403);
        const answer=()=>{check(typeof v==='string'&&v.trim()&&v.length<=120,'Enter an answer.');return v.trim();};
        switch(type){
          case 'bonusSpin':{check(g.phase==='presentation'&&g.presentation?.scene==='bonusReady'&&i>=0&&g.hiddenPrize?.claimedBy===i&&typeof g.bonusSpinStart==='function','Only the bonus winner can spin.',403);check(g.bonusSpinStart(),'The wheel has already been spun.');break;}
          case 'openingTeam':{check(g.phase==='teamPick'&&i>=0&&!person(i).bot&&[0,1].includes(v),'Team selection is unavailable.');check(g.openingPicks[i]===v||openingPickCount(v)<Math.ceil(g.roster.length/2),'That team is full.');g.openingPicks[i]=v;if(g.roster.every((p,j)=>p.bot||Object.hasOwn(g.openingPicks,j)))finishTeamPick();break;}
          case 'captainColour':{const t=g.roster[i]?.team;check(g.phase==='colourPick'&&[0,1].includes(t)&&g.captains[t]===i&&!g.colourConfirmed[t],'Only the captain can choose.');check(surveyTeamPalette.some(([id])=>id===v),'Unknown colour.');check(!g.colourConfirmed[1-t]||g.teamColours[1-t]!==v,'That colour is taken.');g.teamColours[t]=v;break;}
          case 'confirmCaptainColour':{const t=g.roster[i]?.team;check(g.phase==='colourPick'&&[0,1].includes(t)&&g.captains[t]===i&&!g.colourConfirmed[t],'Only the captain can confirm.');check(!g.colourConfirmed[1-t]||g.teamColours[1-t]!==g.teamColours[t],'That colour is taken. Choose another.');g.colourConfirmed[t]=true;if(g.colourConfirmed.every((ok,j)=>ok||person(g.captains[j]).bot))finishColours();break;}
          case 'howTo':hostOnly();check(g.phase==='howTo'&&typeof v==='boolean','How to Play is not being offered.');answerHowTo(v);break;
          case 'skipLoading':hostOnly();fail('The show starts automatically.');break;
          case 'beginShow':hostOnly();check(g.phase==='intro');beginShow();break;
          case 'buzz':check(i>=0&&g.phase==='buzz'&&canFaceBuzz(g,i),'You are not an active buzzer.',403);buzzPlayer(i);break;
          case 'guess':actorOnly();check(['face1','face2','play','steal'].includes(g.phase));{const value=answer();if(g.phase==='steal'){g.stealSource=i;g.selectedSuggestion=null;}handleGuess(value);}break;
          case 'choice':actorOnly();check(g.phase==='choice'&&typeof v==='boolean');choice(v);break;
          case 'suggest':check(i>=0&&g.phase==='steal'&&g.conferenceStage==='suggest'&&person(i).team===1-g.team,'You cannot suggest now.',403);check(conferenceAdd(i,answer()),'Already suggested.');break;
          case 'retract':check(i>=0&&g.phase==='steal'&&Number.isInteger(v)&&removeSuggestion(v,i),'Not your suggestion.',403);break;
          case 'lock':actorOnly();check(g.phase==='steal'&&Number.isInteger(v)&&chooseCaptainAnswer(v,i),'Choose a valid suggestion.');break;
          case 'review':check(presenter(m),'Only the designated presenter can review.',403);check(g.phase==='review'&&Number.isInteger(v)&&v>=-1&&(v===-1||current().a[v]&&!g.opened.includes(v)));resolveReview(v);break;
          case 'revealNext':hostOnly();check(g.phase==='roundEnd'&&!g.revealSequence,'Wait for the current reveal sequence.');revealNext();break;
          case 'revealRest':hostOnly();check(g.phase==='roundEnd'&&!g.revealSequence,'Wait for the current reveal sequence.');revealRest();break;
          case 'nextRound':hostOnly();check(g.phase==='roundEnd');emit('', 'stopSpeech',false);nextRound();break;
          case 'finalePick':check(i>=0&&g.phase==='finaleSetup'&&g.finale.captain===i,'Only the captain can choose finalists.',403);check(Array.isArray(v)&&v.length===2&&v.every(Number.isInteger));playerIndex=i;check(finalePick(v[0],v[1]));break;
          case 'confirmFinalists':check(i>=0&&g.phase==='finaleSetup'&&g.finale.captain===i,'Only the captain can confirm.',403);playerIndex=i;check(confirmFinalists(i));break;
          case 'beginFinale':hostOnly();check(g.phase==='finaleSetup'&&g.finale.selectionLocked);beginFinale();break;
          case 'finaleAnswer':check(i>=0&&g.phase==='finalePlay'&&g.finale.players.includes(i),'You are not a finalist.',403);check(typeof v==='string'&&v.length<=120&&finaleSubmit(v,i),'Answer already locked.');break;
          case 'finishMatch':hostOnly();check(g.phase==='finaleResult');finishMatch();break;
          default:fail('Unknown game action.',400);
        }
        changed();
      }
      const checkpoint=()=>{
        if(!game||!['intro','buzz','face1','face2','choice','play','steal','review','roundEnd','finaleSetup','finalePlay','finish'].includes(game.phase)||game.opening||game.phase==='finish'&&!game.awardsComplete)return null;
        if(game.paused||game.revealSequence||Object.values(game).some(v=>typeof v==='function'))return null;
        const data=JSON.parse(JSON.stringify({game,matchId,cueSeq,saved,roomRoster}));
        data.game.deadline=game.deadline?Math.max(1,game.deadline-Date.now()):0;
        return data;
      };
      const restore=d=>{
        if(!d?.game||!d.matchId||!Array.isArray(d.game.roster)||!Array.isArray(d.game.questions))throw Error('Invalid survey checkpoint');
        stopClocks();game=d.game;matchId=d.matchId;cueSeq=d.cueSeq;saved=d.saved;roomRoster=d.roomRoster;cues=[];
        game.deadline=game.deadline?Date.now()+game.deadline:0;game.emotes={};tab='game';schedulePhase();
      };
      return {checkpoint,restore,content:()=>[...seed,...finaleBank].map(q=>({q:q.q,a:q.a.map(a=>a[0]),points:q.a.map(a=>a[1])})),start,command,view,active:()=>!!game,stop:()=>{cancelNames();stopClocks();resetTimers();game=null;},testState:()=>game};
    })()
  `,context,{filename:'survey-lan-bridge.js'});
  return {checkpoint:engine.checkpoint,restore:engine.restore,content:engine.content,start:engine.start,command:engine.command,view:engine.view,active:engine.active,stop(){engine.stop();resetTimers();},...(fast?{testState:engine.testState}:{})};
}
module.exports={createEngine,pickSurveyReaction};
