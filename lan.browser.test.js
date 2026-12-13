'use strict';
// Separate browser contexts imitate independent phones and the shared display.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createRoom,createServer}=require('./server');
test('host PC, TV and two phone browsers share the same live match',async t=>{
  // Use temporary local fixtures in clean CI; never overwrite real user logos.
  const fs=require('node:fs'),path=require('node:path'),dir=path.join(__dirname,'Logo'),fixture=path.join(dir,'PAPB.png'),existed=fs.existsSync(fixture);
  if(!existed){fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(fixture,Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64'));}
  t.after(()=>{if(!existed)fs.rmSync(fixture,{force:true});});
  const room=createRoom(Date.now,{fast:true}),server=createServer(room);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({headless:true});
  t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));});
  const base='http://127.0.0.1:'+server.address().port,errors=[];
  async function connect(role,name,phone){
    const context=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1440,height:900},isMobile:phone,hasTouch:phone});
    const page=await context.newPage();page.on('pageerror',e=>errors.push(name+': '+e.message));
    if(phone)await page.addInitScript(()=>{Object.defineProperty(AbortSignal,'timeout',{value:undefined,configurable:true});});
    await page.goto(base+(role==='TV display'?'/tv':'/join'));
    assert.equal(await page.locator('.rolecard').count(),0);
    assert.equal(await page.locator('[data-avatar-colour],#joinProfileKey').count(),0);
    await page.locator('#joinName').fill(name);
    await page.locator('button.joinbtn').click();
    await page.locator(role==='TV display'?'#main>.party-stage .lan-join-card':'#main>.pav-phone-shell').waitFor();
    return page;
  }
  const host=await connect('Player','Host PC',false);
  await host.getByRole('button',{name:/Mystery Box/}).click();
  await host.getByRole('button',{name:'Open free Mystery Box',exact:true}).click();
  await host.locator('.pav-box-stage .pav-box-reward').waitFor();assert.equal(await host.locator('.pav-box-stage .pav-box-prop').count(),1);assert.ok(await host.locator('.pav-box-stage').evaluate(e=>e.contains(e.querySelector('.pav-box-reward'))));
  assert.equal(await host.getByRole('button',{name:'Open Mystery Box · £1,000',exact:true}).isDisabled(),true);
  await host.getByRole('button',{name:/My Bloobie →/}).click();
  await host.locator('.pav-wardrobe-tabs').waitFor();const unlocked=await host.evaluate(async()=>{const token=sessionStorage.getItem('pav-lan-session');return (await (await fetch('/api/state',{headers:{Authorization:'Bearer '+token}})).json()).self.wardrobe;});for(const [slot,label] of [['face','Expression'],['pattern','Pattern'],['glow','Glow']])assert.equal(await host.getByRole('button',{name:label,exact:true}).count(),Number(unlocked.owned.some(x=>x.slot===slot&&!x.starter)));if(unlocked.last.reward.slot==='pattern'){await host.locator('[data-cosmetic="'+unlocked.last.reward.id+'"]').click();await host.getByRole('button',{name:'Pattern colour teal',exact:true}).click();await host.getByRole('button',{name:'Pattern colour teal',exact:true,pressed:true}).waitFor();}await host.getByRole('button',{name:'Reactions',exact:true}).click();
  await host.getByLabel('Reaction slot 1',{exact:true}).waitFor();
  assert.equal(await host.locator('.pav-loadout .pav-reaction-choose').count(),4);
  await host.getByRole('button',{name:'🎮 Lobby',exact:true}).click();
  assert.equal(await host.locator('.pav-four-reactions button').count(),4);
  await host.getByRole('button',{name:'Party management',exact:true}).click();
  await host.locator('.partytools input[type=checkbox]').uncheck();
  await host.getByRole('button',{name:'🎮 Lobby',exact:true}).click();
  await host.locator('.arrowbtn').last().click();
  const tv=await connect('TV display','TV',false);
  await tv.locator('.lan-join-card').waitFor();
  await tv.locator('.papb-blob').first().waitFor();
  assert.equal(await host.locator('.party-stage').count(),0,'host remains a controller');
  const tvBrand=tv.locator('#main .pav-lobby-brand img');await tvBrand.waitFor();await tvBrand.evaluate(img=>img.decode());assert.ok(await tvBrand.evaluate(img=>img.naturalWidth>0));
  const qr=tv.locator('.lan-join-card img');if(await qr.count()){await qr.evaluate(img=>img.decode());assert.ok(await qr.evaluate(img=>img.complete&&img.naturalWidth>0));assert.match(await tv.locator('.lan-join-card small').textContent(),/^http:\/\/\d+\.\d+\.\d+\.\d+:\d+\/join$/);}
  async function fitTV(){for(const [width,height] of [[1280,650],[1280,720],[1920,1080],[2560,1440],[3840,2160]]){await tv.setViewportSize({width,height});await tv.waitForTimeout(250);const dims=await tv.evaluate(()=>{let stage=document.querySelector('#main>.show,#main>.party-stage'),r=stage.getBoundingClientRect();return {width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,left:r.left,right:r.right,top:r.top,bottom:r.bottom,scale:stage.dataset.fitScale}});assert.ok(dims.scale&&dims.scrollWidth<=width+1&&dims.scrollHeight<=height+1&&dims.left>=-1&&dims.top>=-1&&dims.right<=width+1&&dims.bottom<=height+1,JSON.stringify(dims));}await tv.setViewportSize({width:2560,height:1440});}
  await fitTV();
  // Dual View is temporarily unavailable: verify it cannot open, including direct invocation.
  await host.getByRole('button',{name:'Party management',exact:true}).click();
  assert.equal(await host.getByRole('button',{name:/Dual View/}).count(),0);
  await host.evaluate(()=>window.lanDevTV());
  assert.equal(await host.locator('#lan-dual-pane,#lan-dual-toolbar').count(),0);
  assert.equal(await host.evaluate(()=>document.body.dataset.lanDual),undefined);
  await host.getByRole('button',{name:'Close party management',exact:true}).click();
  await host.locator('[data-phone-page=lobby]').waitFor();
  assert.equal(await host.getByRole('button',{name:/Dual View/}).count(),0);
  // A stale direct developer preview must not silently join as a TV.
  const stalePreview=await host.context().newPage();
  await stalePreview.goto(base+'/tv?devTV=1');
  await stalePreview.getByRole('heading',{name:'Dual View temporarily unavailable'}).waitFor();
  assert.equal(await stalePreview.locator('button.joinbtn').count(),0);
  await stalePreview.close();

  await host.getByRole('button',{name:'All games',exact:true}).click();
  assert.equal(await host.locator('#dialog .pav-library-tile').count(),6);assert.equal(await host.locator('#dialog .pav-library-tile .pav-development-badge').count(),2);
  assert.match(await host.locator('#dialog .pav-library-tile').last().textContent(),/Cards of Stupidity.*18\+/);
  await tv.evaluate(()=>{window.__lobbyMotions=[];const original=Element.prototype.animate;Element.prototype.animate=function(frames,options){if(this.matches('.party-stage,[data-voter]'))window.__lobbyMotions.push({stage:this.matches('.party-stage'),frames,options});return original.call(this,frames,options);};});
  await host.locator('#dialog .pav-library-tile').filter({hasText:'Fortune Wheel'}).click();
  await tv.locator('#main .party-stage[data-pav-lobby-game="fortunewheel"]').waitFor();
  await host.getByRole('button',{name:'TV library',exact:true}).click();
  await tv.locator('#main .party-stage[data-pav-lobby-game="neutral"] .pav-game-library').waitFor();
  assert.equal(await tv.locator('#main .pav-library-tile').count(),6);
  await host.getByRole('button',{name:'Next game',exact:true}).click();
  await tv.locator('#main .party-stage[data-pav-lobby-game="fortunes"]').waitFor();
  await tv.waitForFunction(()=>!document.querySelector('#main>.party-stage')?.getAnimations().some(a=>a.playState==='running'));
  const motions=await tv.evaluate(()=>window.__lobbyMotions);
  assert.equal(motions.filter(m=>m.stage).length,3,'each of the three game/library switches animates once');
  assert.ok(motions.filter(m=>m.stage).every(m=>m.frames.length===3&&m.frames[1].translate.endsWith('px')&&m.frames[1].offset===.76&&m.options.duration===420),'stage has a brief spring settle');
  assert.equal(motions.filter(m=>!m.stage).length,0,'Bloobies inherit the lobby transition instead of moving independently');
  await tv.setViewportSize({width:1920,height:1080});
  await tv.waitForFunction(()=>{const el=document.querySelector('#main>.party-stage');return el?.dataset.fitScale===Math.min(innerWidth/1600,innerHeight/Math.max(900,el.offsetHeight)).toFixed(3);});
  const canvas=await tv.locator('#main>.party-stage').evaluate(el=>{const r=el.getBoundingClientRect(),main=document.querySelector('#main').getBoundingClientRect();return {w:el.offsetWidth,h:el.offsetHeight,fitHeight:Number(el.dataset.fitHeight),scale:Number(el.dataset.fitScale),border:getComputedStyle(el).borderTopWidth,radius:getComputedStyle(el).borderRadius,shared:document.body.dataset.pavTvCanvas,mainW:main.width,mainH:main.height,contentFits:[...el.children].filter(x=>!x.matches('.stage-art')).every(x=>{const b=x.getBoundingClientRect();return b.top>=r.top-1&&b.bottom<=r.bottom+1&&b.left>=r.left-1&&b.right<=r.right+1;})};});
  assert.equal(canvas.w,1600,JSON.stringify(canvas));
  assert.ok(canvas.h>=900&&canvas.fitHeight===canvas.h&&Math.abs(canvas.scale-Math.min(1.2,1080/canvas.h))<.001,JSON.stringify(canvas));
  assert.deepEqual({border:canvas.border,radius:canvas.radius,shared:canvas.shared,mainW:canvas.mainW,mainH:canvas.mainH,contentFits:canvas.contentFits},{border:'0px',radius:'0px',shared:'yes',mainW:1920,mainH:1080,contentFits:true},JSON.stringify(canvas));
  // Force a taller in-flow section: the backdrop stays full-screen while
  // the content canvas must safely scale instead of hiding the bottom.
  await tv.locator('#main>.party-stage').evaluate(el=>{const x=document.createElement('div');x.id='testTallLobby';x.style.cssText='height:480px;flex:none';el.append(x);});
  await tv.waitForFunction(()=>{const el=document.querySelector('#main>.party-stage');return el.offsetHeight>900&&Number(el.dataset.fitHeight)===el.offsetHeight&&Number(el.dataset.fitScale)<1.2;});
  await tv.locator('#testTallLobby').evaluate(el=>el.remove());
  await tv.setViewportSize({width:2560,height:1440});
  await tv.evaluate(()=>{window.__lobbyArtwork=document.querySelector('#main .stage-art');window.__lobbyTitle=document.querySelector('#main .stage-title');window.__lobbyRoot=document.querySelector('#main .party-stage');});
  const a=await connect('Player','Alice',true);
  const b=await connect('Player','Bob',true);
  assert.equal(await a.locator('header').isVisible(),false);
  assert.equal(await a.locator('#main .pav-phone-brand').count(),0);
  assert.ok(await a.locator('.personal-lobby .pav-game-logo').isVisible());
  assert.equal(await a.locator('.wallet-life b').textContent(),'£0');assert.equal(await a.locator('.wallet-available b').textContent(),'£0');assert.equal(await a.locator('.pav-four-reactions button').count(),4);
  assert.ok(await host.locator('.pav-remote-current .pav-game-logo').isVisible());
  assert.equal(await tv.getByRole('button',{name:'Leave TV',exact:true}).count(),0);
  assert.equal(await tv.locator('.party-stage .stage-top .lobby-pill:visible').count(),0);
  assert.ok(await a.getByRole('button',{name:'Toggle full screen',exact:true}).isVisible());
  for(const page of [a,host]){for(const [width,height] of [[360,640],[390,844],[375,560]]){await page.setViewportSize({width,height});const dims=await page.evaluate(()=>{const s=document.querySelector('.pav-phone-shell'),c=s.querySelector('.pav-phone-content'),n=s.querySelector('.pav-phone-nav');return {h:innerHeight,doc:document.documentElement.scrollHeight,box:s.getBoundingClientRect().height,content:c.clientHeight,scroll:c.scrollHeight,nav:n.getBoundingClientRect().bottom};});assert.ok(dims.doc<=height+1&&dims.box<=height+1&&dims.scroll<=dims.content+2&&dims.nav<=height+1,JSON.stringify(dims));}await page.setViewportSize({width:390,height:844});}
  await a.getByRole('button',{name:'Jump',exact:true}).click();
  await tv.locator('[data-voter]').filter({hasText:'Alice'}).locator('[data-bloobie-react="jump"]').waitFor();assert.equal(await tv.locator('[data-voter]').filter({hasText:'Bob'}).locator('[data-bloobie-react="jump"]').count(),0);
  await tv.locator('[data-voter]').filter({hasText:'Bob'}).waitFor();
  await b.getByRole('button',{name:'Cheer',exact:true}).click();
  await tv.locator('[data-voter]').filter({hasText:'Bob'}).locator('[data-bloobie-react="cheer"]').waitFor();
  assert.ok(await tv.evaluate(()=>window.__lobbyArtwork===document.querySelector('#main .stage-art')&&window.__lobbyTitle===document.querySelector('#main .stage-title')&&window.__lobbyRoot===document.querySelector('#main .party-stage')),'TV lobby artwork, title and root must remain mounted across joins and reactions');
  await a.getByRole('button',{name:'🏆 Glory',exact:true}).click();
  await a.locator('.pav-console-page').getByText('No family records yet.',{exact:false}).waitFor();
  assert.equal(await a.locator('#modal').isVisible(),false);
  await a.getByRole('button',{name:'Bloobie colours',exact:true}).click();
  await a.getByText('Most used',{exact:true}).first().waitFor();
  assert.equal(await a.getByText('Most used',{exact:true}).count(),2);
  assert.ok(await a.getByRole('heading',{name:'My colour records',exact:true}).isVisible());
  await a.getByRole('button',{name:'● My Bloobie',exact:true}).click();
  await a.getByText('Choose your colour',{exact:true}).waitFor();assert.equal(await a.locator('.pav-wardrobe-tabs button').count(),2);await a.getByRole('button',{name:'Reactions',exact:true}).click();assert.equal(await a.locator('.pav-loadout .pav-reaction-choose').count(),4);await a.getByRole('button',{name:'Reaction slot 1',exact:true}).click();await a.locator('.pav-reaction-grid').waitFor();assert.ok(await a.locator('.pav-reaction-choice').count()>=4);const selected=await a.locator('.pav-reaction-choice[aria-pressed=true]').getAttribute('data-reaction-id');const alternate=await a.locator('.pav-reaction-choice[aria-pressed=false]').first().getAttribute('data-reaction-id');await a.locator('.pav-reaction-choice[data-reaction-id="'+alternate+'"]').click();await a.locator('#modal').waitFor({state:'hidden'});await a.getByRole('button',{name:'Reaction slot 1',exact:true}).click();assert.equal(await a.locator('.pav-reaction-choice[aria-pressed=true]').getAttribute('data-reaction-id'),alternate);await a.locator('.pav-reaction-choice[data-reaction-id="'+selected+'"]').click();await a.locator('#modal').waitFor({state:'hidden'});await tv.locator('[data-voter]').filter({hasText:'Alice'}).locator('[data-bloobie-react]').waitFor({state:'detached'});await tv.waitForTimeout(250);const avatar=tv.locator('[data-voter]').filter({hasText:'Alice'}).locator('svg.papb-blob').first();await avatar.evaluate(e=>window.__previewBlob=e);await a.locator('.pav-reaction-preview').first().click();await tv.locator('[data-voter]').filter({hasText:'Alice'}).locator('[data-bloobie-react]').waitFor();await a.locator('.pav-bloobie-preview [data-bloobie-react]').waitFor();await tv.locator('[data-voter]').filter({hasText:'Alice'}).locator('[data-bloobie-react]').waitFor({state:'detached'});assert.ok(await avatar.evaluate(e=>e===window.__previewBlob),'reaction expiry must retain the original Bloobie SVG');await a.getByRole('button',{name:'Base Colour',exact:true}).click();
  assert.equal(await a.locator('#modal').isVisible(),false);assert.equal(await a.locator('#main #editPlayerName').isVisible(),true);
  const stableId=await a.evaluate(async()=>{const token=sessionStorage.getItem('pav-lan-session');return (await (await fetch('/api/state',{headers:{Authorization:'Bearer '+token}})).json()).self.profileId;});
  await a.locator('#editPlayerName').fill('Alicia');await a.getByRole('button',{name:'Save name',exact:true}).click();await tv.locator('[data-voter]').filter({hasText:'Alicia'}).waitFor();
  await a.locator('#editPlayerName').fill('Alice');await a.getByRole('button',{name:'Save name',exact:true}).click();await tv.locator('[data-voter]').filter({hasText:'Alice'}).waitFor();
  assert.equal(await a.evaluate(async()=>{const token=sessionStorage.getItem('pav-lan-session');return (await (await fetch('/api/state',{headers:{Authorization:'Bearer '+token}})).json()).self.profileId;}),stableId);
  await a.getByRole('button',{name:'🎮 Lobby',exact:true}).click();
  await tv.locator('.pav-glory-news[data-news-scope="fortunes"]').waitFor();
  await host.getByRole('button',{name:'Setup Game →',exact:true}).click();
  await a.getByRole('button',{name:'✓ I’m ready',exact:true}).click();
  await host.getByText('1 / 2 ready',{exact:true}).waitFor();
  assert.equal(await host.getByRole('button',{name:'Start game',exact:true}).isEnabled(),false);
  await b.getByRole('button',{name:'✓ I’m ready',exact:true}).click();
  await host.getByText('2 / 2 ready',{exact:true}).waitFor();
  await tv.locator('.pav-setup-screen').waitFor();
  assert.equal(await host.locator('.pav-host-remote .pav-setup-menu button').count(),4);
  assert.equal(await host.locator('.pav-stick').count(),0);
  await host.getByRole('button',{name:'How to play',exact:true}).click();
  await tv.locator('.shared-guide:not(.pav-setup-screen)').waitFor();
  await host.getByRole('button',{name:'Pause guide',exact:true}).click();
  await host.getByRole('button',{name:'Next →',exact:true}).click();
  await host.getByRole('button',{name:'✕ Close guide',exact:true}).click();
  await tv.locator('.pav-setup-screen').waitFor();
  await host.getByRole('button',{name:'Settings',exact:true}).click();
  await host.locator('#main>.pav-settings-phone').waitFor();
  assert.equal(await host.locator('#modal').isVisible(),false);
  await host.locator('#lanLength').selectOption('quick');
  await tv.locator('.pav-setup-value').filter({hasText:'Quick · 3 rounds'}).waitFor();
  await host.getByRole('button',{name:'Timers',exact:true}).click();
  await host.locator('#lanSeconds').selectOption('45');
  await tv.locator('.pav-setup-value').filter({hasText:'45 seconds'}).waitFor();
  await host.getByRole('button',{name:'Format',exact:true}).click();
  await host.locator('#lan-finale').uncheck();
  await host.getByRole('button',{name:'Players',exact:true}).click();
  await host.locator('#lanPresenter').selectOption('control');
  await host.getByRole('button',{name:'Presentation',exact:true}).click();
  await host.locator('#lan-sound').uncheck();
  await host.getByRole('button',{name:'Back to setup',exact:true}).click();
  await tv.locator('.pav-setup-screen .pav-setup-menu').waitFor();
  assert.equal(await host.locator('#main>.pav-settings-phone').count(),0);
  assert.equal(await host.locator('#modal>#dialog').count(),1,'normal modal restored for other game actions');
  // Adding and removing a bot is a real server action; restore roster before match.
  const botControls=host.locator('.pav-remote-bots');
  await botControls.getByRole('button',{name:'+',exact:true}).click();
  await botControls.getByText('Test bots · 1',{exact:true}).waitFor();
  await botControls.getByRole('button',{name:'−',exact:true}).click();
  await botControls.getByText('Test bots · 0',{exact:true}).waitFor();
  await host.getByRole('button',{name:'Start game',exact:true}).click();
  await host.waitForFunction(()=>document.querySelector('#main>.show')||document.querySelector('#main .show')||document.body.dataset.game==='yes');
  assert.equal(room.testState().settings.turnSeconds,45,'the TV setting must reach the actual game engine');
  await host.getByRole('button',{name:'Start show →',exact:true}).click();
  await a.getByRole('button',{name:'Green',exact:true}).click();
  await a.getByRole('button',{name:'Confirm Green',exact:true}).click();
  await b.getByRole('button',{name:'Pink',exact:true}).click();
  await b.getByRole('button',{name:'Confirm Pink',exact:true}).click();
  await tv.locator('.phasebanner').getByText('HEAD TO HEAD',{exact:true}).waitFor();
  await fitTV();
  await a.getByRole('button',{name:'🔔 BUZZ!',exact:true}).waitFor();
  await b.getByRole('button',{name:'🔔 BUZZ!',exact:true}).waitFor();
  await host.getByRole('button',{name:'Party management',exact:true}).click();await host.getByRole('button',{name:'Pause game',exact:true}).click();await tv.getByText('GAME PAUSED',{exact:true}).waitFor();await host.locator('.pav-shared-pause').waitFor();assert.equal(await host.getByRole('button',{name:'Party management',exact:true}).count(),1);await host.getByRole('button',{name:'Party management',exact:true}).click();await host.getByRole('button',{name:'Resume game',exact:true}).click();await tv.locator('.pav-paused-overlay').waitFor({state:'detached'});
  assert.equal(await a.locator('#main>.pav-phone-shell[data-phone-page=game]').count(),1);
  assert.equal(await a.getByRole('button',{name:'Toggle full screen',exact:true}).count(),1);
  await a.getByRole('button',{name:'Party management',exact:true}).click();
  await a.getByRole('button',{name:'Return to game',exact:true}).click();
  assert.equal(await a.locator('.pav-game-menu').count(),0);
  await a.getByRole('button',{name:'🔔 BUZZ!',exact:true}).click();
  await a.locator('#guess').waitFor();
  await b.getByText('Alice is answering',{exact:true}).waitFor();
  assert.equal(await b.locator('#guess').count(),0);
  assert.equal(await a.getByText('Test as player',{exact:true}).count(),0);
  await a.reload();
  await a.locator('#guess').waitFor();
  const q=room.testState().questions[0],answer=q.a[0][0];
  // The TV may receive the authoritative next turn before the phone receives its POST reply.
  // Wait for the exact action window and the accepted command, not simply an existing input.
  async function submitCorrect(value,index,{delayReply=false}={}){
    const before=room.testState(),serial=before.serial,phase=before.phase;
    await a.waitForFunction(({serial,phase})=>{const form=document.querySelector('form:has(#guess)');return form?.dataset.actionWindow?.includes(':'+serial+':0:'+phase+':')&&!form.querySelector('button[type=submit]').disabled;},{serial,phase});
    let release;const gate=new Promise(r=>release=r);let intercept;
    if(delayReply){intercept=async route=>{const response=await route.fetch();await gate;await route.fulfill({response});};await a.route('**/api/action',intercept,{times:1});}
    try{
      const responsePromise=a.waitForResponse(r=>r.url().endsWith('/api/action')&&r.request().method()==='POST'&&r.request().postDataJSON()?.value?.type==='guess');
      await a.locator('#guess').fill(value);await a.locator('form:has(#guess) button').click();
      if(delayReply){await tv.locator('.answerword').getByText(value,{exact:true}).waitFor();assert.equal(await a.locator('form:has(#guess) button').isDisabled(),true,'pending answer must not accept a second submission');release();}
      const response=await responsePromise;assert.equal(response.status(),200,await response.text());
      assert.ok(room.testState().opened.includes(index),'server did not record the expected answer');
      await tv.locator('.answerword').getByText(value,{exact:true}).waitFor();
    }finally{release();if(intercept)await a.unroute('**/api/action',intercept);}
  }
  await submitCorrect(answer,0);
  await fitTV();
  await a.getByRole('button',{name:'PLAY',exact:true}).click();
  await a.locator('#guess').waitFor();
  let delayed=false;
  while(room.testState().phase==='play'){
    const index=q.a.findIndex((_,i)=>!room.testState().opened.includes(i));assert.ok(index>=0);
    await submitCorrect(q.a[index][0],index,{delayReply:!delayed});delayed=true;
  }
  assert.equal(room.testState().opened.length,q.a.length,'every answer should be recorded');
  await host.getByRole('button',{name:'Next round →',exact:true}).waitFor();
  assert.equal(await b.getByRole('button',{name:'Next round →',exact:true}).count(),0);
  assert.equal(await tv.getByRole('button',{name:'Next round →',exact:true}).count(),0);
  await host.getByRole('button',{name:'Next round →',exact:true}).click();
  await a.getByRole('button',{name:'🔔 BUZZ!',exact:true}).waitFor();
  await host.getByRole('button',{name:'Party management',exact:true}).click();host.once('dialog',d=>d.accept());await host.getByRole('button',{name:'End game & save results',exact:true}).click();await host.getByRole('button',{name:'Check leaderboard',exact:true}).waitFor();await a.getByRole('button',{name:'Check awards',exact:true}).click();await a.getByRole('heading',{name:'Tonight’s awards',exact:true}).waitFor();await a.getByRole('button',{name:'Back to final results',exact:true}).click();await a.getByRole('button',{name:'Check leaderboard',exact:true}).click();await a.getByRole('heading',{name:'Match leaderboard',exact:true}).waitFor();assert.ok(await a.locator('.ss-mobile-leader-row').count()>=2);await a.getByRole('button',{name:'Back to final results',exact:true}).click();await a.getByRole('button',{name:'Return to lobby',exact:true}).click();await a.getByRole('heading',{name:'Ready for the next game',exact:true}).waitFor();assert.equal(await host.getByRole('button',{name:'Play again',exact:true}).count(),1);assert.equal(await host.getByRole('button',{name:'New settings',exact:true}).count(),1);await host.getByRole('button',{name:'Return to lobby',exact:true}).click();await a.locator('[data-phone-page=lobby]').waitFor();
  assert.deepEqual(errors,[]);
});

test('Survey Says TV worst-case scenes and portrait player input fit the viewport',async t=>{
 const browser=await chromium.launch({headless:true});
 t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:2560,height:1440}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(require('node:url').pathToFileURL(require('node:path').join(__dirname,'index.html')).href);
 await page.evaluate(()=>{
  role='host';joined=true;selectedGame=0;lobbyView='tv';viewMode='tv';tab='lobby';bots=7;
  render();
 });
 async function fit(label){
  for(const [width,height] of [[1280,720],[2560,1440],[3840,2160]]){
   await page.setViewportSize({width,height});
   // Wait for the viewport-specific scale, not an arbitrary frame delay.
   // Keep the independent bounds and internal overflow assertions below.
   await page.waitForFunction(({width,height})=>{const stage=document.querySelector('#main>.show,#main>.party-stage');if(!stage)return false;const measured=stage.matches('.stage-show')?900:Math.max(900,stage.offsetHeight,stage.matches('.party-stage:not(.shared-guide)')?0:stage.scrollHeight);return innerWidth===width&&innerHeight===height&&Math.abs(Number(stage.dataset.fitScale)-Math.min(width/1600,height/measured))<.00051;},{width,height},{timeout:5000});
   const d=await page.evaluate(()=>{
    const stage=document.querySelector('#main>.show,#main>.party-stage'),r=stage.getBoundingClientRect();
    return {sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,r:[r.left,r.top,r.right,r.bottom],fit:stage.dataset.fitScale,stageW:stage.scrollWidth,stageH:stage.scrollHeight,clientW:stage.clientWidth,clientH:stage.clientHeight};
   });
   assert.ok(d.fit&&d.sw<=width+1&&d.sh<=height+1&&d.r[0]>=-1&&d.r[1]>=-1&&d.r[2]<=width+1&&d.r[3]<=height+1,label+' '+width+'×'+height+': '+JSON.stringify(d));
   assert.ok(d.stageW<=d.clientW+2&&d.stageH<=d.clientH+2,label+' stage content overflows: '+JSON.stringify(d));
  }
 }
 await fit('eight-player lobby');
 for(let i=0;i<7;i++){
  await page.evaluate(i=>{guideGame='fortunes';guidePage=i;renderLobby();},i);
  await fit('guide '+i);
 }
 await page.evaluate(()=>{
  guideGame=null;
  const roster=Array.from({length:8},(_,i)=>({name:'Contestant '+i+' Long Name',avatar:avatars[i],team:i%2,bot:false}));
  beginMatch({...defaults,pacing:false,voice:false,sound:false,animations:false},roster,null);game.autoBots=false;stopClocks();viewMode='tv';render();
 });
 await fit('intro');
 await page.evaluate(()=>{
  newRound();stopClocks();game.questions[0]={q:'A deliberately long synthetic question for checking the layout on television screens and the readability of the question and answers from a distance.',a:Array.from({length:10},(_,i)=>['Synthetic answer '+i+' with extra words',20-i*2,''])};
  game.phase='play';game.team=0;game.actor=0;game.opened=[0,1,2,3,4,5,6,7,8];game.boardVisible=true;game.questionVisible=true;game.strikes=2;game.activeSubmission={actor:0,value:'Long submitted answer for testing the size of the board and subtitle panel',status:'correct',canonical:'Synthetic answer'};game.message='A longer presenter caption should stay readable and must not be clipped even when the board has ten possible answers.';renderGame();
 });
 await fit('ten-answer board');
 const before=await page.locator('.board-logo').boundingBox();await page.evaluate(()=>{game.deadline=Date.now()+15000;renderGame();});await page.waitForTimeout(100);const after=await page.locator('.board-logo').boundingBox();assert.ok(Math.abs(before.y-after.y)<2,'timer must not move board logo');await page.evaluate(()=>{game.deadline=0;renderGame();});
 await page.evaluate(()=>{
  game.phase='steal';game.actor=1;game.team=0;game.conferenceStage='suggest';
  game.suggestions=Array.from({length:28},(_,i)=>({value:'Synthetic suggestion '+i+' with more words for the rotation check',key:'x'+i,authors:[1,3,5,7]}));renderGame();
 });
 await fit('many steal suggestions');
 assert.equal(await page.locator('.survey-all-suggestions .suggestionrow:visible').count(),28);
 const bounds=await page.evaluate(()=>{const list=document.querySelector('.survey-all-suggestions'),r=list.getBoundingClientRect(),caption=document.querySelector('.survey-presenter').getBoundingClientRect();return {inside:[...list.querySelectorAll('.suggestionrow')].every(e=>{const b=e.getBoundingClientRect();return b.top>=r.top-1&&b.bottom<=r.bottom+1&&b.left>=r.left-1&&b.right<=r.right+1}),separate:r.bottom<=caption.top+1};});assert.ok(bounds.inside&&bounds.separate,'suggestion tiles stay inside their reserved space and clear subtitles');
 await page.evaluate(()=>{
  game.phase='play';game.team=0;game.actor=0;playerIndex=0;viewMode='player';render();
 });
 for(const [width,height] of [[360,640],[390,844],[430,932]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(150);
  const d=await page.evaluate(()=>{const r=document.querySelector('#guess').getBoundingClientRect(),b=document.querySelector('form:has(#guess) button').getBoundingClientRect();return {sw:document.documentElement.scrollWidth,inputBottom:r.bottom,buttonBottom:b.bottom};});
  assert.ok(d.sw<=width+1&&d.inputBottom<=height&&d.buttonBottom<=height,JSON.stringify(d));
 }
 await page.setViewportSize({width:2560,height:1440});
 await page.evaluate(()=>{
  viewMode='tv';game.scores=[500,0];startFinale();stopClocks();let f=game.finale;f.players=[0,2];f.selectionLocked=true;f.revealCount=5;f.total=240;f.topCount=5;f.bonus=1500;f.revealStep='complete';f.answers=f.players.map((id,j)=>f.questions.map((q,i)=>({value:'Illustrative long answer for player '+j+' question '+i,points:j?12:40,top:!j,j:j})));game.phase='finaleResult';render();
 });
 await fit('Big Money full results');
 await page.evaluate(()=>{finishMatch();stopClocks();game.awardsShown=game.awards.length;renderGame();});
 await fit('eight-player awards');assert.equal(await page.locator('.survey-result-row').count(),8);assert.equal(await page.locator('.survey-team-cash').count(),2);
 assert.deepEqual(errors,[]);
});

test('Voice Studio import conversion and remove duplicate in actual browser',async t=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{createStudio}=require('./voice-studio');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-studio-ui-')),studio=createStudio(dir);
 const room=createRoom(Date.now,{studio}),server=createServer(room,{voice:{available:false,progress:()=>({active:false}),close(){}}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});
 t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto('http://127.0.0.1:'+server.address().port+'/admin/voices');
 await page.getByText('No custom presenters imported yet.').waitFor();
 await page.locator('#dictWord').fill('Avalie');await page.locator('#dictSpoken').fill('Eh-Va-Lee');await page.locator('#dictSave').click();await page.locator('#dictionaryRows').getByText('Avalie → Eh-Va-Lee').waitFor();assert.equal(studio.dictionary()[0].word,'Avalie');
 // Test PCM conversion and valid WAV upload without a live AI runtime.
 const wav=Buffer.from(await page.evaluate(async()=>{const audio=new AudioBuffer({length:2400,sampleRate:24000,numberOfChannels:2});audio.getChannelData(0).fill(.5);audio.getChannelData(1).fill(.25);return [...new Uint8Array(await toMonoWav(audio).arrayBuffer())];}));
 assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.readUInt16LE(22),1);assert.equal(wav.readUInt32LE(24),24000);assert.equal(wav.readInt16LE(44),12288);
 for(let i=0;i<2;i++){await page.locator('#name').fill('Jerry');await page.locator('#clip').setInputFiles({name:'sample.wav',mimeType:'audio/wav',buffer:wav});await page.locator('#permitted').check();await page.locator('#add').click();await page.waitForFunction(n=>document.querySelectorAll('#savedVoices .voice-row').length===n&&!document.getElementById('add').disabled,i+1);}
 await page.locator('#savedVoices .voice-row').filter({hasText:'copy 2'}).getByRole('button',{name:'Remove'}).click();
 await page.waitForFunction(()=>document.querySelectorAll('#savedVoices .voice-row').length===1&&/Removed Jerry/.test(document.getElementById('manageStatus').textContent));
 assert.match(await page.locator('#manageStatus').textContent(),/Removed Jerry/);
 assert.equal(studio.info().profiles.length,1);
 await page.reload();await page.locator('#savedVoices .voice-row').waitFor();assert.equal(await page.locator('#savedVoices .voice-row').count(),1);
 await page.locator('#name').fill('Janine');await page.locator('#clip').setInputFiles({name:'sample.wav',mimeType:'audio/wav',buffer:wav});await page.locator('#permitted').check();await page.locator('#add').click();await page.waitForFunction(()=>document.querySelectorAll('#savedVoices .voice-row').length===2&&!document.getElementById('add').disabled);const imported=studio.info().profiles;const primary=imported.find(p=>p.name==='Jerry').id,secondary=imported.find(p=>p.name==='Janine').id;
 await page.locator('#tabPacks').click();await page.locator('#primary option[value="'+primary+'"]').waitFor({state:'attached'});assert.equal(await page.locator('#primary option[value^="bm_"],#primary option[value^="bf_"],#secondary option[value^="bm_"],#secondary option[value^="bf_"]').count(),0);await page.locator('#primary').selectOption(primary);await page.locator('#secondary').selectOption(secondary);await page.locator('#saveGameVoices').click();await page.waitForFunction(()=>!document.getElementById('buildBank').disabled);assert.equal(studio.draft('fortunes').secondary,secondary);assert.equal(studio.assignment('fortunes').explicit,false);assert.ok(await page.locator('#bankLines .voice-row').filter({hasText:'cohost-intro'}).count());
 await page.locator('#clipSearch').fill('lobby-title');assert.equal(await page.locator('#missingOnly').isChecked(),false);await page.locator('#bankLines .voice-row').filter({hasText:'lobby-title'}).waitFor();assert.equal(await page.locator('#bankLines .voice-row').count(),1);assert.match(await page.locator('#clipMatches').textContent(),/Showing 1 of /);await page.locator('#clipVoice').selectOption('2');assert.equal(await page.locator('#bankLines .voice-row').count(),0);await page.locator('#clipVoice').selectOption('1');assert.equal(await page.locator('#bankLines .voice-row').count(),1);await page.locator('#clearClipSearch').click();assert.equal(await page.locator('#clipSearch').inputValue(),'');assert.ok(await page.locator('#bankLines .voice-row').count()>1);
 assert.deepEqual(errors,[]);
});

test('connected TV and phone automatically reload and keep session after maintenance restart',async t=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pav-browser-maintenance-')),sessionFile=path.join(dir,'session.json');
 const browser=await chromium.launch({headless:true}),voice=()=>({available:false,progress:()=>({active:false}),close(){}});
 let room=createRoom(Date.now,{fast:true,sessionFile}),server=createServer(room,{voice:voice(),launcherToken:'owner'});
 const listen=port=>new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});
 await listen(0);const port=server.address().port,base='http://127.0.0.1:'+port;
 t.after(async()=>{await browser.close();server.closeAllConnections();if(server.listening)await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});});
 const h=room.join({role:'player',name:'Host'}),p=room.join({role:'player',name:'Phone'}),d=room.join({role:'tv',name:'Display'});
 room.action(h.token,{type:'game',value:'fortunes'});room.action(p.token,{type:'vote',game:'fortunes',value:'yes'});
 const pages=[];
 for(const [device,viewport] of [[h,{width:390,height:844}],[p,{width:390,height:844}],[d,{width:1280,height:720}]]){
   const ctx=await browser.newContext({viewport});const page=await ctx.newPage();
   await page.addInitScript(token=>{if(!sessionStorage.getItem('pav-lan-session'))sessionStorage.setItem('pav-lan-session',token);},device.token);
   await page.goto(base);await page.locator(device===d?'.lan-join-card':'.lobbyfoot').waitFor();
   pages.push({page,device});
 }
 const closed=new Promise(r=>server.once('close',r));
 const res=await fetch(base+'/admin/server/stop',{method:'POST',headers:{Authorization:'Bearer owner','X-PAV-Update':'1'}});assert.equal(res.status,200);
 for(const {page} of pages)await page.locator('#pav-maintenance').waitFor({timeout:10000});
 await closed;
 room=createRoom(Date.now,{fast:true,sessionFile});server=createServer(room,{voice:voice(),launcherToken:'owner'});await listen(port);
 for(const {page,device} of pages){
   await page.locator('#pav-maintenance').waitFor({state:'detached',timeout:15000});
   await page.locator(device===d?'.lan-join-card':'.lobbyfoot').waitFor({timeout:15000});
   assert.equal(await page.evaluate(()=>sessionStorage.getItem('pav-lan-session')),device.token);
   assert.equal(await page.locator('.joinbtn').count(),0);
   assert.equal(room.state(device.token).self.id,device.state.self.id);
 }
 assert.equal(room.state(h.token).self.role,'host');assert.equal(room.state(p.token).votes.fortunes[p.state.self.id],'yes');
});


test('Adventure podium keeps revealed Bloobies mounted and shows ceremony captions',async t=>{
 const room=createRoom(Date.now,{fast:true}),server=createServer(room);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));});
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/adventure-preview.html?podium=1');
 await page.locator('#avaliePresenter').waitFor({state:'visible'});
 assert.ok((await page.locator('#avalieCaption').textContent()).trim());
 await page.locator('.award-place.arrived').first().waitFor({timeout:15000});
 await page.evaluate(()=>{window.firstRevealedBloobie=document.querySelector('.award-place.arrived .podium-person')});
 await page.waitForFunction(()=>document.querySelectorAll('.award-place.arrived').length>=2,{},{timeout:15000});
 assert.ok(await page.evaluate(()=>window.firstRevealedBloobie.isConnected&&[...document.querySelectorAll('.award-place.arrived .podium-person')].includes(window.firstRevealedBloobie)));
 assert.deepEqual(errors,[]);
});


test('Adventure phone focuses movement controls and restores waiting layout',async t=>{
 const room=createRoom(Date.now,{fast:true}),server=createServer(room,{voice:{available:false,progress:()=>({active:false}),close(){}}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));});
 const h=room.join({role:'player',name:'Host'}),p=room.join({role:'player',name:'Phil'}),q=room.join({role:'player',name:'Craig'}),d=room.join({role:'tv',name:'Display'});
 room.action(h.token,{type:'game',value:'avalie'});
 room.action(h.token,{type:'matchStart',value:{board:'capybara',showGuide:false,voice:false}});
 let m=room.state(d.token).match;
 room.action(d.token,{type:'matchCommand',value:{type:'adventureAck',match:m.id,seq:m.gate.seq}});
 m=room.state(d.token).match;
 const actor=[h,p,q].find(x=>x.state.self.id===m.adventure.actor);assert.ok(actor);
 const ctx=await browser.newContext({viewport:{width:360,height:640},isMobile:true,hasTouch:true});const page=await ctx.newPage();
 await page.addInitScript(token=>sessionStorage.setItem('pav-lan-session',token),actor.token);
 await page.goto('http://127.0.0.1:'+server.address().port+'/join');
 await page.locator('.pav-adventure-console').waitFor();
 const frame=page.frameLocator('#adventureFrame');
 await frame.locator('.spin-action').waitFor({timeout:15000});
 // The embedder and embedded document must agree on their colour scheme,
 // otherwise Chromium can paint an opaque white canvas on a transparent iframe.
 const parentScheme=await page.locator('#adventureFrame').evaluate(el=>getComputedStyle(el).colorScheme);
 const childScheme=await frame.locator('html').evaluate(el=>getComputedStyle(el).colorScheme);
 assert.equal(parentScheme,'dark');assert.equal(childScheme,'dark');
 assert.equal(await frame.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
 // Inspect real composited pixels, not just declared CSS.
 const shot=await page.locator('#adventureFrame').screenshot();
 const pixel=await page.evaluate(async src=>{const img=new Image();img.src=src;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d');x.drawImage(img,0,0);return Array.from(x.getImageData(2,Math.floor(c.height*.8),1,1).data);},'data:image/png;base64,'+shot.toString('base64'));
 assert.ok(Math.min(...pixel.slice(0,3))<150, 'White controller canvas: '+pixel.join(','));
 await page.locator('.av-action-focus').waitFor();
 assert.equal(await page.locator('.pav-adventure-console .pav-game-logo').isVisible(),false);
 assert.equal(await frame.locator('#ownAvatar').isVisible(),false);assert.equal(await frame.locator('#personalProgress').isVisible(),false);assert.equal(await frame.locator('#reactionPanel').isVisible(),false);
 for(const [width,height] of [[360,640],[390,844],[430,932],[844,390]]){
  await page.setViewportSize({width,height});
  assert.equal(await page.locator('.av-rotate-prompt').isVisible(),height>width);
  assert.equal(await page.locator('.av-rotate-prompt').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
  assert.equal(await page.locator('#adventureFrame').evaluate(el=>getComputedStyle(el).opacity),height>width?'0':'1');
  const outer=await page.locator('.pav-adventure-console').evaluate(el=>{const logo=el.querySelector('.pav-game-logo').getBoundingClientRect(),f=el.querySelector('iframe').getBoundingClientRect();return {logo:logo.height,top:f.top,bottom:f.bottom,height:f.height,scroll:el.scrollHeight,client:el.clientHeight};});
  assert.ok(outer.logo===0&&outer.height>=height-100&&outer.bottom<=height+1&&outer.scroll<=outer.client+2,JSON.stringify(outer));
  const inner=await frame.locator('.spin-action').evaluate(el=>{const b=el.getBoundingClientRect(),w=document.querySelector('#phoneSpinner').getBoundingClientRect(),a=document.querySelector('#phoneSpinnerWheels .spin-unit').getBoundingClientRect();return {top:b.top,bottom:b.bottom,wheelTop:w.top,wheelBottom:w.bottom,wheelWidth:a.width,wheelHeight:a.height,height:innerHeight,width:innerWidth,scroll:document.documentElement.scrollHeight};});
  assert.ok(inner.top>=0&&inner.bottom<=inner.height+1&&inner.wheelTop>=0&&inner.wheelBottom<=inner.height+1&&inner.wheelWidth>=Math.min(inner.width,inner.height)*.9&&Math.abs(inner.wheelWidth-2*inner.wheelHeight)<3&&inner.scroll<=inner.height+2,JSON.stringify(inner));
 }
 // An independent non-active contestant must see progress, effects and every reaction without scrolling.
 const waiter=[h,p,q].find(x=>x.state.self.id!==actor.state.self.id&&m.adventure.players.some(z=>z.id===x.state.self.id));assert.ok(waiter);
 const waitingContext=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
 const waitingPage=await waitingContext.newPage();await waitingPage.addInitScript(token=>sessionStorage.setItem('pav-lan-session',token),waiter.token);
 await waitingPage.goto('http://127.0.0.1:'+server.address().port+'/join');
 const waitingFrame=waitingPage.frameLocator('#adventureFrame');await waitingFrame.locator('#reactionPanel').waitFor({state:'visible',timeout:15000});assert.equal(await waitingFrame.locator('[data-reaction]').count(),4);for(const kind of ['jump','dance','spin','cheer'])assert.equal(await waitingFrame.locator('[data-reaction="'+kind+'"]').count(),1);await waitingFrame.getByRole('button',{name:'Jump',exact:true}).click();await waitingPage.waitForFunction(()=>document.querySelector('#adventureFrame')?.contentDocument?.querySelector('#ownAvatar .phone-reaction'));
 for(const [width,height] of [[844,390],[740,320],[360,640],[390,844]]){
  await waitingPage.setViewportSize({width,height});
  const layout=await waitingFrame.locator('#controller').evaluate(el=>{const b=el.getBoundingClientRect();return {height:b.height,client:el.clientHeight,scroll:el.scrollHeight,items:['#personalProgress','#effect','#reactionPanel','#actions',...Array.from(el.querySelectorAll('[data-reaction]')).map(x=>'[data-reaction="'+x.dataset.reaction+'"]')].map(sel=>{const r=el.querySelector(sel).getBoundingClientRect();return {sel,top:r.top,bottom:r.bottom,height:r.height};}),innerHeight};});
  assert.ok(layout.scroll<=layout.client+2,JSON.stringify(layout));
  assert.ok(layout.items.every(x=>x.height>0&&x.top>=-1&&x.bottom<=layout.innerHeight+1),JSON.stringify(layout));
 }
 await waitingContext.close();
 await page.reload();await frame.locator('.spin-action').waitFor();await page.setViewportSize({width:844,height:390});assert.equal(await frame.locator('.spin-action').isEnabled(),true);assert.equal(room.state(d.token).match.adventure.revision,0);
 // A physical swipe on the visible wheel submits one authorised spin.
 const wheel=frame.locator('#phoneSpinnerWheels .spin-unit.arc').first();
 await wheel.waitFor({state:'visible'});const wb=await wheel.boundingBox();assert.ok(wb&&wb.width>20,JSON.stringify(wb));
 await page.mouse.move(wb.x+wb.width*.2,wb.y+wb.height*.5);await page.mouse.down();await page.mouse.move(wb.x+wb.width*.8,wb.y+wb.height*.5,{steps:5});await page.mouse.up();
 await page.waitForFunction(()=>document.querySelector('#adventureFrame')?.contentDocument?.querySelector('#phoneSpinnerLabel')?.textContent.includes('Spinning'));
 assert.equal(await frame.locator('#phoneSpinner').isVisible(),true);
 for(let tries=0;tries<50&&room.state(d.token).match.adventure.revision<1;tries++)await new Promise(r=>setTimeout(r,50));assert.equal(room.state(d.token).match.adventure.revision,1);
 const after=room.state(d.token).match;room.action(d.token,{type:'matchCommand',value:{type:'adventureAck',match:after.id,seq:after.gate.seq}});if(room.state(d.token).match.adventure.actor!==actor.state.self.id){await page.locator('.av-action-focus').waitFor({state:'detached'});assert.equal(await frame.locator('#ownAvatar').isVisible(),true);}
});

test('Adventure world selector is shared, logo assets load, and swipe moves both axes',async t=>{
 const fs=require('node:fs'),path=require('node:path'),logoFile=path.join(__dirname,'assets','adventure','logos','capybara.png'),hadLogo=fs.existsSync(logoFile);
 if(!hadLogo){fs.writeFileSync(logoFile,Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1sAAAAASUVORK5CYII=','base64'));t.after(()=>fs.rmSync(logoFile,{force:true}));}
 const room=createRoom(Date.now,{fast:true}),server=createServer(room,{voice:{available:false,progress:()=>({active:false}),close(){}}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));});
 const h=room.join({role:'player',name:'Host'}),d=room.join({role:'tv',name:'TV'});room.action(h.token,{type:'game',value:'avalie'});room.action(h.token,{type:'bots',value:2});
 const page=await browser.newPage({viewport:{width:390,height:844}}),tv=await browser.newPage({viewport:{width:1280,height:720}});
 for(const [p,token] of [[page,h.token],[tv,d.token]]){await p.addInitScript(token=>sessionStorage.setItem('pav-lan-session',token),token);await p.goto(base);}
 await page.getByRole('button',{name:'Setup Game →'}).click();await page.locator('.pav-host-touch').waitFor();await page.getByRole('button',{name:'Settings',exact:true}).click();await page.locator('.pav-touch-settings-list').waitFor();
 assert.equal(await page.locator('.pav-touch-setting:visible').count(),8);assert.equal(await page.locator('#avTreasureShow').isChecked(),true);assert.equal(await page.locator('#avUseBloobies').isChecked(),false);assert.equal(await page.locator('.pav-stick').count(),0);
 await page.locator('#avExact').check();await page.locator('#avExact').uncheck();
 await page.locator('#avEndMode').selectOption('last');await tv.locator('.pav-setup-value').filter({hasText:'End when one player remains'}).waitFor();await page.locator('#avEndMode').selectOption('first');
 await page.locator('#avRainbows').uncheck();await page.locator('#avPranks').uncheck();
 await tv.locator('.pav-setup-value').filter({hasText:'Pranks'}).filter({hasText:'Off'}).waitFor();
 await page.getByRole('button',{name:'Back to setup',exact:true}).click();await page.locator('.pav-host-touch').waitFor();await page.getByRole('button',{name:'Start game',exact:true}).click();await page.locator('.pav-av-world-remote').waitFor();await tv.locator('.pav-av-world-stage').waitFor();assert.equal(await tv.locator('.av-world-party .stage-player').count(),3);assert.equal(await tv.locator('.pav-av-world-strip').count(),0);assert.equal(await page.locator('.pav-av-world-remote .pav-remote-arrows button').count(),2);const wc=page.locator('.pav-av-world-card'),wb=await wc.boundingBox();await page.mouse.move(wb.x+wb.width*.5,wb.y+wb.height*.8);await page.mouse.down();await page.mouse.move(wb.x+wb.width*.5,wb.y+wb.height*.2,{steps:6});await page.mouse.up();await tv.locator('.pav-av-world-feature img[src$="capybara.png"]').waitFor();assert.equal(await page.getByText('Rainbow wheel chance',{exact:true}).count(),0);const png=await fetch(base+'/assets/adventure/logos/capybara.png');assert.equal(png.status,200);assert.match(png.headers.get('content-type'),/image\/png/);assert.equal(room.state(h.token).setup.world,'capybara');const size=room.state(h.token).setup.worldSize;const duration=await tv.locator('.pav-av-world-feature .pav-duration').textContent();assert.match(duration,/50–80 mins/);await page.getByRole('button',{name:'Large · 91',exact:true}).click();await tv.locator('.pav-av-world-feature .pav-duration').filter({hasText:'70–110 mins'}).waitFor();await page.getByRole('button',{name:'Medium · 61',exact:true}).click();await tv.locator('.pav-av-world-feature .pav-duration').filter({hasText:'50–80 mins'}).waitFor();assert.match(await tv.locator('.pav-av-world-feature p').textContent(),/^Map Size - [A-Za-z]+ \(\d+ Tiles\) · \d+–\d+ mins$/);assert.ok((await tv.locator('.pav-av-world-feature p').textContent()).includes(size[0].toUpperCase()+size.slice(1)));await page.reload();await page.locator('.pav-av-world-remote').waitFor();assert.match(await page.getByLabel('Finish rule').textContent(),/Exact finish: Off/);assert.match(await page.getByLabel('Card settings').textContent(),/Sunshine cards: Off · Mango pranks: Off/);assert.equal(await page.locator('.pav-av-world-card').evaluate(el=>getComputedStyle(el).touchAction),'none');
 for(const key of ['classic','capybara','demon','unicorn','duck']){const res=await fetch(base+'/assets/adventure/logos/'+key+'.svg');assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/image\/svg\+xml/);}
 await page.getByRole('button',{name:'Start adventure',exact:true}).click();await page.locator('#adventureFrame').waitFor();assert.equal(room.state(h.token).match.settings.board,'capybara');assert.equal(room.state(h.token).match.guide,null);assert.equal(room.state(h.token).match.settings.exactFinish,false);assert.equal(room.state(h.token).match.settings.endMode,'first');assert.equal(room.state(h.token).match.adventure.exactFinish,false);assert.equal(room.state(h.token).match.settings.rainbows,false);assert.equal(room.state(h.token).match.settings.pranks,false);assert.equal(room.state(h.token).match.adventure.wheel.length,6);assert.ok(room.state(h.token).match.adventure.wheel.every(w=>w.kind==='number'));assert.equal(room.state(h.token).match.settings.recordFamily,false);
});

test('Adventure shared world UI uses distinct palettes and retains each board layout',async t=>{
 const room=createRoom(Date.now,{fast:true}),server=createServer(room);await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));});
 const page=await browser.newPage({viewport:{width:1440,height:900}});const palettes={classic:['#70538e','#ff537e'],demon:['#38266b','#67eaff'],capybara:['#345e55','#a2e6cf'],unicorn:['#176c83','#ffe66d'],duck:['#255f81','#ffe58b']};
 for(const [board,[panel,track]] of Object.entries(palettes)){await page.goto('http://127.0.0.1:'+server.address().port+'/adventure-preview.html?board='+board);await page.locator('body[data-adventure-world="'+board+'"] #avPanel stop').first().waitFor({state:'attached'});assert.equal(await page.locator('#avPanel stop').first().getAttribute('stop-color'),panel);assert.equal(await page.locator('#avTrack stop').first().getAttribute('stop-color'),track);assert.equal(await page.locator('#tiles > [id^="tile-"]').count(),await page.evaluate(b=>PAPBAdventure.worldSizes[b][PAPBAdventure.defaultSize(b)],board));if(board==='capybara'){const geometry=await page.evaluate(()=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 1600 900');const samples=[0,7,15,30,40,-1].map(t=>{svg.innerHTML=window.PAPBAdventurePreviewGauge(t);const g=svg.firstElementChild,fill=g.querySelector('[data-sunshine-fill]'),bg=g.querySelector('rect');return {value:Number(g.dataset.temperature),top:Number(fill.getAttribute('y')),height:Number(fill.getAttribute('height')),right:Number(bg.getAttribute('x'))+Number(bg.getAttribute('width')),bottom:Number(bg.getAttribute('y'))+Number(bg.getAttribute('height'))}});const logo=document.querySelector('.avalie-board-logo'),stage=logo.closest('.stage'),a=logo.getBoundingClientRect(),b=stage.getBoundingClientRect();return {samples,logoCentre:(a.left+a.width/2-b.left)/b.width}});assert.deepEqual(geometry.samples.map(s=>s.value),[0,7,15,30,30,0]);assert.ok(geometry.samples.every(s=>Math.abs(s.top+s.height-678)<.01&&s.right<1054&&s.bottom<744));assert.ok(geometry.samples[0].top>geometry.samples[1].top&&geometry.samples[1].top>geometry.samples[2].top&&geometry.samples[2].top>geometry.samples[3].top);assert.ok(geometry.logoCentre>.10&&geometry.logoCentre<.16,JSON.stringify(geometry));}}
});

test('LAN serves each world PNG, mascot mask and optional music from local asset folders',async t=>{const fs=require('node:fs'),path=require('node:path'),room=createRoom(Date.now,{fast:true}),server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));});const base='http://127.0.0.1:'+server.address().port;for(const key of ['classic','demon','capybara','unicorn','duck']){for(const [rel,mime] of [['assets/adventure/logos/'+key+'.png','image/png'],['assets/adventure/characters/'+key+'-base.png','image/png'],['assets/adventure/characters/'+key+'-mask.png','image/png'],['assets/music/adventure-'+key+'.mp3','audio/mpeg']]){const file=path.join(__dirname,rel),had=fs.existsSync(file);fs.mkdirSync(path.dirname(file),{recursive:true});if(!had)fs.writeFileSync(file,Buffer.from('asset-route-test'));try{const url=rel.endsWith('.mp3')?rel.slice(0,-4):rel,res=await fetch(base+'/'+url);assert.equal(res.status,200,rel);assert.equal(res.headers.get('content-type'),mime);}finally{if(!had)fs.unlinkSync(file);}}}const sea=await fetch(base+'/assets/adventure/worlds/unicorn.svg');assert.equal(sea.status,200);assert.match(sea.headers.get('content-type'),/image\/svg/);});

 test('Sheep compact phone setup has a contained logo and reliable return from settings',async t=>{const room=createRoom(Date.now,{fast:true}),server=createServer(room,{voice:{available:false,progress:()=>({active:false}),close(){}}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));});const h=room.join({role:'player',name:'Host'}),d=room.join({role:'tv',name:'TV'});room.action(h.token,{type:'game',value:'sheep'});room.action(h.token,{type:'bots',value:3});const page=await browser.newPage({viewport:{width:360,height:640}}),tv=await browser.newPage({viewport:{width:1280,height:720}});const base='http://127.0.0.1:'+server.address().port;for(const [p,token] of [[page,h.token],[tv,d.token]]){await p.addInitScript(token=>sessionStorage.setItem('pav-lan-session',token),token);await p.goto(base);}await page.getByRole('button',{name:'Setup Game →'}).click();await page.locator('.pav-host-touch').waitFor();assert.equal(await page.locator('.pav-host-touch .pav-setup-option').count(),4);const bounds=await page.locator('.pav-host-touch .pav-game-logo').evaluate(e=>{const r=e.getBoundingClientRect(),c=e.querySelector('.sheep-logo').getBoundingClientRect(),menu=e.parentElement.querySelector('.pav-setup-menu').getBoundingClientRect();return {contained:c.top>=r.top-1&&c.bottom<=r.bottom+1,overlap:r.bottom>menu.top+1}});assert(bounds.contained&&!bounds.overlap,JSON.stringify(bounds));await page.getByRole('button',{name:'Settings',exact:true}).click();await page.locator('.pav-touch-settings-list').waitFor();await page.locator('#lanSheepTime').selectOption('30');await page.getByRole('button',{name:'Done · Back to setup',exact:true}).click();await page.locator('.pav-host-touch').waitFor();await tv.locator('.pav-setup-menu').waitFor();assert.equal(room.state(h.token).setup.screen,'menu');await page.getByRole('button',{name:'Settings',exact:true}).click();await page.locator('#lanSheepTime').waitFor();assert.equal(await page.locator('#lanSheepTime').inputValue(),'30');await page.getByRole('button',{name:'Back to setup',exact:true}).click();await page.locator('.pav-host-touch').waitFor();});

test('Sheep V2 uses dedicated upright entrances, integrated facilities and legacy fallback',async t=>{
 const fs=require('node:fs'),browser=await chromium.launch({headless:true});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1280,height:720}}),png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
 await page.route('http://sheep-art.test/**',async route=>{const url=new URL(route.request().url());if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><script>window.gameGuides={};</script><script src="/sheep-shared.js"></script></head><body><main id="fixture"></main></body></html>'});if(url.pathname==='/sheep-shared.js')return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(require('node:path').join(__dirname,'sheep-shared.js'),'utf8')});if(url.pathname.endsWith('/compact-premium-north.png'))return route.fulfill({status:404,body:''});return route.fulfill({contentType:'image/png',body:png});});
 await page.goto('http://sheep-art.test/');
 const draw=async n=>page.evaluate(n=>{const players=Array.from({length:8},(_,i)=>({id:String(i),name:'P'+i,cash:0})),state={players,round:0,answers:Object.fromEntries(players.map(p=>[p.id,'Answer '+p.id])),attempts:{}};const f=document.querySelector('#fixture');f.innerHTML=sheepRenderPens(state,{revealed:n,animate:false,avatar:()=>'<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="purple"/></svg>'});Object.assign(f.firstElementChild.style,{width:'1100px',height:'520px',boxSizing:'border-box'});},n);
 await draw(0);const holdingSize=await page.locator('.sheep-holding-field .sheep-pen-blob svg').first().boundingBox();assert.ok(holdingSize.width>=20);
 await draw(6);
 await page.waitForFunction(()=>document.documentElement.classList.contains('sheep-has-art')&&document.documentElement.classList.contains('sheep-art-small')&&document.documentElement.classList.contains('sheep-v2-small'));
 const top=page.locator('.sheep-pen-top .sheep-pen').first(),bottom=page.locator('.sheep-pen-bottom .sheep-pen').first();
 const geometry=el=>{const r=el.getBoundingClientRect(),c=getComputedStyle(el,'::before');return {ratio:r.width/r.height,image:c.backgroundImage,transform:c.transform,gate:getComputedStyle(el,'::after').display,sign:getComputedStyle(el.querySelector('.sheep-pen-sign')).transform}};
 const a=await top.evaluate(geometry),b=await bottom.evaluate(geometry);
 assert.ok(Math.abs(a.ratio-800/528)<.03,JSON.stringify(a));assert.ok(Math.abs(b.ratio-800/528)<.03,JSON.stringify(b));
 assert.match(a.image,/small-premium-south\.png/);assert.match(b.image,/small-premium-north\.png/);assert.equal(a.transform,'none');assert.equal(b.transform,'none');assert.equal(await bottom.locator('.sheep-pen-sign').evaluate(el=>getComputedStyle(el).transform.startsWith('matrix(1, 0, 0, 1,')),true);assert.equal(await top.locator('.sheep-graze-slot').count(),1);assert.equal(await top.locator('.sheep-pen-members').evaluate(el=>getComputedStyle(el).display),'grid');const visible=await top.locator('.sheep-pen-blob svg').boundingBox();assert.ok(visible.width>=20&&visible.height>=20,JSON.stringify(visible));assert.ok(Math.abs(visible.width-holdingSize.width)<.1&&Math.abs(visible.height-holdingSize.height)<.1,JSON.stringify({visible,holdingSize}));const name=await top.locator('.sheep-pen-name').evaluate(el=>{const r=el.getBoundingClientRect(),style=getComputedStyle(el),range=document.createRange();range.selectNodeContents(el);return {width:r.width,height:r.height,textWidth:range.getBoundingClientRect().width,fontSize:parseFloat(style.fontSize),visibility:style.visibility,display:style.display};});assert.ok(name.width>0&&name.height>=10&&name.fontSize>=10&&name.visibility==='visible'&&name.display!=='none'&&name.width+1>=name.textWidth,JSON.stringify(name));assert.equal(await top.locator('.sheep-entrance').evaluate(el=>getComputedStyle(el).display),'none');assert.equal(await top.locator('.sheep-pen-facilities').evaluate(el=>getComputedStyle(el).display),'none');assert.equal(await bottom.locator('.sheep-pen-facilities').evaluate(el=>getComputedStyle(el).display),'none');assert.equal(a.gate,'none');
 await draw(8);assert.equal(await page.locator('.sheep-pen[data-pen-size="compact"]').count(),8);await page.waitForFunction(()=>document.documentElement.classList.contains('sheep-art-compact'));assert.equal(await top.evaluate(el=>getComputedStyle(el,'::before').backgroundImage.includes('compact-premium.png')),true);assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('sheep-v2-compact')),false);assert.equal(await top.locator('.sheep-pen-facilities').evaluate(el=>getComputedStyle(el).display),'none');
 const patches=await page.locator('.sheep-pen>.sheep-pen-sign,.sheep-holding-field>.sheep-pen-sign').evaluateAll(labels=>labels.map(el=>{const p=el.parentElement.getBoundingClientRect(),r=el.getBoundingClientRect(),style=getComputedStyle(el),soil=getComputedStyle(el,'::before');return {center:Math.abs((r.left+r.right-p.left-p.right)/2),inside:r.top>=p.top&&r.bottom<=p.bottom,transparent:style.backgroundColor==='rgba(0, 0, 0, 0)',border:style.borderTopWidth,texture:soil.backgroundImage.includes('data:image/svg+xml'),shape:soil.clipPath.startsWith('polygon(')};}));assert.ok(patches.length===9&&patches.every(p=>p.center<2&&p.inside&&p.transparent&&p.border==='0px'&&p.texture&&p.shape),JSON.stringify(patches));
 const compactSize=await top.locator('.sheep-pen-blob svg').boundingBox();assert.ok(Math.abs(compactSize.width-holdingSize.width)<.1);
 const gates=await page.locator('.sheep-pen').evaluateAll(pens=>pens.map(p=>{const r=p.getBoundingClientRect(),g=p.querySelector('.sheep-gate-point').getBoundingClientRect();return {center:Math.abs((g.left+g.right-r.left-r.right)/2),relativeY:(g.top+g.height/2-r.top)/r.height,north:!!p.closest('.sheep-pen-bottom')};}));assert.ok(gates.every(g=>g.center<1&&Math.abs(g.relativeY-(g.north?.072:.928))<.04),JSON.stringify(gates));
 await page.evaluate(()=>{const players=Array.from({length:8},(_,i)=>({id:String(i),name:'P'+i,cash:0})),state={players,round:0,answers:Object.fromEntries(players.map(p=>[p.id,'Same answer'])),attempts:{}};const f=document.querySelector('#fixture');f.innerHTML=sheepRenderPens(state,{revealed:8,animate:false,avatar:()=>'<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="purple"/></svg>'});Object.assign(f.firstElementChild.style,{width:'1100px',height:'520px',boxSizing:'border-box'});});
 await page.waitForFunction(()=>document.documentElement.classList.contains('sheep-v2-large'));
 const pen=page.locator('.sheep-pen-top .sheep-pen').first(),slots=pen.locator('.sheep-graze-slot');assert.equal(await slots.count(),8);
 const metrics=await pen.evaluate(el=>{const r=el.getBoundingClientRect(),sign=el.querySelector('.sheep-pen-sign').getBoundingClientRect(),members=el.querySelector('.sheep-pen-members');return {display:getComputedStyle(members).display,center:Math.abs((sign.left+sign.right-r.left-r.right)/2),avatars:[...el.querySelectorAll('.sheep-pen-blob svg')].map(svg=>{const b=svg.getBoundingClientRect();return {width:b.width,height:b.height}})}});
 assert.equal(metrics.display,'grid');assert.ok(metrics.center<2,JSON.stringify(metrics));assert.ok(metrics.avatars.every(a=>Math.abs(a.width-holdingSize.width)<.1&&Math.abs(a.height-holdingSize.height)<.1),JSON.stringify({metrics,holdingSize}));
});

test('duplicate base colours keep independent player identities, wardrobe and reactions',async t=>{
 const room=createRoom(Date.now,{fast:true}),server=createServer(room,{voice:{available:false,progress:()=>({active:false}),close(){}}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});
 t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));});
 const h=room.join({role:'player',name:'Purple One',avatar:'colour:purple'}),p=room.join({role:'player',name:'Purple Two',avatar:'colour:purple'}),tv=room.join({role:'tv',name:'TV'});
 room.action(h.token,{type:'bots',value:1});
 room.action(h.token,{type:'bloobieEquip',value:{slot:'patternColour',value:'#123456',revision:room.state(h.token).self.wardrobe.revision}});
 room.action(p.token,{type:'bloobieEquip',value:{slot:'patternColour',value:'#654321',revision:room.state(p.token).self.wardrobe.revision}});
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 await page.addInitScript(token=>sessionStorage.setItem('pav-lan-tv-session',token),tv.token);await page.goto('http://127.0.0.1:'+server.address().port+'/tv');
 const one=page.locator('.stage-player svg[data-bloobie-player="'+h.state.self.id+'"]'),two=page.locator('.stage-player svg[data-bloobie-player="'+p.state.self.id+'"]'),bot=page.locator('.stage-player svg[data-bloobie-player="bot-0"]');
 await one.waitFor();await two.waitFor();await bot.waitFor();
 assert.equal(await one.getAttribute('data-bloobie-colour'),'colour:purple');assert.equal(await two.getAttribute('data-bloobie-colour'),'colour:purple');assert.equal(await bot.getAttribute('data-bloobie-colour'),'colour:purple');
 await page.waitForFunction(([a,b])=>{const svg=id=>document.querySelector('.stage-player svg[data-bloobie-player="'+id+'"]');return svg(a)?.dataset.bloobieLook?.includes('#123456')&&svg(b)?.dataset.bloobieLook?.includes('#654321');},[h.state.self.id,p.state.self.id]);
 assert.equal(await bot.locator('.papb-bot-pattern').count(),1);
 room.action(h.token,{type:'bloobieReact',value:'jump'});await page.waitForFunction(id=>document.querySelector('.stage-player svg[data-bloobie-player="'+id+'"]')?.dataset.bloobieReact==='jump',h.state.self.id);assert.equal(await two.getAttribute('data-bloobie-react'),null);assert.equal(await bot.getAttribute('data-bloobie-react'),null);
});

test('Sheep farm bounds stay fixed while subtitle and reveal rows change',async t=>{
 const fs=require('node:fs'),path=require('node:path'),{createSheepLan}=require('./sheep-lan'),browser=await chromium.launch({headless:true});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1600,height:900}});await page.setContent('<html><body data-pav-tv-canvas="yes" style="margin:0"><main id="main"></main></body></html>');
 await page.evaluate(()=>{window.gameGuides={};});await page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'sheep-shared.js'),'utf8')});
 let now=0;const game=createSheepLan({now:()=>now,fast:true}),ps=Array.from({length:3},(_,i)=>({id:'p'+i,name:'P'+i,avatar:'colour:red',contestant:true,online:true})),tv={id:'tv',role:'tv'};
 game.start(ps,{pack:'demo',voice:false,animations:true});
 const until=phase=>{for(let i=0;i<100&&game.testState().phase!==phase;i++){now+=10000;game.tick();}assert.equal(game.testState().phase,phase);};
 until('answer');for(let i=0;i<3;i++){const actor={id:'p'+i,role:i===0?'host':'player'},v=game.view(actor,true);game.command(actor,{matchId:v.id,serial:v.serial,type:'sheepSubmit',value:game.testState().engine.questions[0].answers[0].label},true);}
 const boxes=async()=>{await page.evaluate(html=>{document.querySelector('#main').innerHTML=html;Object.assign(document.querySelector('.sheep-live').style,{width:'1600px',padding:'36px',fontSize:'25px'});},game.view(tv,true).html);const farm=page.locator('.sheep-farm'),caption=page.locator('.sheep-caption');return {farm:await farm.boundingBox(),caption:await caption.boundingBox(),question:await page.locator('.sheep-tv-integrated>h1').boundingBox()};};
 until('sheepWalk');const before=await boxes();assert.match(await page.locator('.sheep-caption').textContent(),/ says…$/);assert.equal(await page.locator('.sheep-commentary-host img').getAttribute('alt'),'Rich');const portrait=await page.locator('.sheep-commentary-host').boundingBox();assert.ok(portrait.height<=52&&portrait.width<=52&&portrait.y>=before.caption.y&&portrait.y+portrait.height<=before.caption.y+before.caption.height,JSON.stringify({portrait,caption:before.caption}));until('roundtable');const narrated=await boxes();assert.notEqual(await page.locator('.sheep-caption').textContent(),'');
 until('ready');const result=await boxes();assert.equal(await page.locator('.sheep-caption').textContent(),'');assert.ok(before.farm.height>750,JSON.stringify(before));assert.ok(before.question.y>=before.farm.y&&before.question.y+before.question.height<=before.farm.y+before.farm.height*.17,JSON.stringify(before));assert.ok(before.caption.y>=before.farm.y+before.farm.height*.85&&before.caption.y+before.caption.height<=before.farm.y+before.farm.height,JSON.stringify(before));assert.equal(await page.locator('.sheep-tv-integrated>.eyebrow').isVisible(),false);for(const x of [narrated,result])for(const key of ['x','y','width','height']){assert.ok(Math.abs(before.farm[key]-x.farm[key])<1,JSON.stringify({before,x,key}));assert.ok(Math.abs(before.caption[key]-x.caption[key])<1,JSON.stringify({before,x,key}));}game.stop();
});

test('transparent Sheep pens share timber geometry and connect each gate to the main path',async t=>{
 const fs=require('node:fs'),path=require('node:path'),browser=await chromium.launch({headless:true});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 await page.route('http://sheep-unified.test/**',async route=>{const p=new URL(route.request().url()).pathname;if(p==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><script>window.gameGuides={};</script><script src="/sheep-shared.js"></script></head><body><main id="fixture"></main></body></html>'});if(p==='/sheep-shared.js')return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(path.join(__dirname,'sheep-shared.js'),'utf8')});const size=({large:2400,medium:1200,small:800,compact:600})[p.split('/').at(-1).split('-')[0]],w=size||1344,h=size?528:756;return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><rect width="'+w+'" height="'+(size?28:h)+'" fill="#aa804e"/></svg>'});});
 await page.goto('http://sheep-unified.test/');
 const draw=async n=>page.evaluate(n=>{const players=Array.from({length:8},(_,i)=>({id:String(i),name:'P'+i,cash:0})),state={players,round:0,answers:Object.fromEntries(players.map((p,i)=>[p.id,i===0||i===1?'Same':'Answer '+i])),attempts:{}};const f=document.querySelector('#fixture');f.innerHTML=sheepRenderPens(state,{revealed:n,animate:false,avatar:()=>'<span>●</span>'});Object.assign(f.firstElementChild.style,{width:'1100px',height:'520px',boxSizing:'border-box'});},n);
 for(const n of [4,6,8]){await draw(n);await page.waitForFunction(()=>document.documentElement.classList.contains('sheep-has-art')&&[...document.querySelectorAll('[data-pen-size]')].every(p=>document.documentElement.classList.contains('sheep-unified-'+p.dataset.penSize)));
 const info=await page.locator('.sheep-pen').evaluateAll(pens=>{const path=document.querySelector('.sheep-farm-path').getBoundingClientRect();return pens.map(p=>{const r=p.getBoundingClientRect(),e=p.querySelector('.sheep-entrance'),b=e.getBoundingClientRect(),style=getComputedStyle(e),north=!!p.closest('.sheep-pen-bottom');return {height:r.height,center:Math.abs((b.left+b.right-r.left-r.right)/2),image:getComputedStyle(p,'::before').backgroundImage,texture:style.backgroundImage,display:style.display,overlap:north?path.bottom-b.top:b.bottom-path.top};});});
 assert.ok(info.every(p=>p.center<2&&p.display==='block'&&p.image.includes('-standard-')&&p.texture.includes('data:image/png')&&p.overlap>2),JSON.stringify(info));assert.ok(Math.max(...info.map(p=>p.height))-Math.min(...info.map(p=>p.height))<2,JSON.stringify(info));}
});

test('approved dark Sheep TV farm uses shared vector timber and connected gates without local PNGs',async t=>{
 const fs=require('node:fs'),path=require('node:path'),browser=await chromium.launch({headless:true});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1600,height:900}});await page.setContent('<html><body data-pav-tv-canvas="yes" style="margin:0"><main id="main"></main></body></html>');
 await page.evaluate(()=>{window.gameGuides={};});await page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'sheep-shared.js'),'utf8')});
 for(const n of [1,2,3,4,5,6,7,8]){
 await page.evaluate(n=>{const players=Array.from({length:8},(_,i)=>({id:String(i),name:'P'+i,cash:0})),state={players,round:0,answers:Object.fromEntries(players.map(p=>[p.id,'Answer '+p.id]))};document.querySelector('#main').innerHTML='<section class="sheep-live sheep-farm-stage sheep-tv-integrated" style="width:1600px"><h1>Example question</h1>'+sheepRenderPens(state,{revealed:n,animate:false,avatar:()=>'<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="purple"/></svg>'})+'<p class="sheep-caption">Commentary</p></section>';window.sheepPaintCottage();},n);
 const info=await page.evaluate(()=>{const farm=document.querySelector('.sheep-farm'),path=document.querySelector('.sheep-farm-path').getBoundingClientRect(),h=document.querySelector('.sheep-holding-field');return {background:getComputedStyle(farm).backgroundImage,holding:getComputedStyle(h,'::before').backgroundImage,pens:[...farm.querySelectorAll('.sheep-pen')].map(el=>{const r=el.getBoundingClientRect(),g=el.querySelector('.sheep-gate-point').getBoundingClientRect(),e=el.querySelector('.sheep-entrance').getBoundingClientRect(),north=!!el.closest('.sheep-pen-bottom');return {height:r.height,center:Math.abs(g.left-r.left-r.width/2),overlap:north?path.bottom-e.top:e.bottom-path.top,gateWidth:e.width,art:getComputedStyle(el,'::before').backgroundImage,avatar:el.querySelector('.sheep-pen-blob svg').getBoundingClientRect().width};})};});
 assert.ok(info.background.includes('data:image/svg+xml')&&info.holding.includes('data:image/svg+xml'));const ground=await page.locator('.sheep-farm').evaluate(el=>getComputedStyle(el,'::before').backgroundImage);assert.ok(ground.includes('data:image/svg+xml')&&decodeURIComponent(ground).includes('clipPath id="track"'));assert.equal(info.pens.length,n);const labels=await page.locator('.sheep-pen>.sheep-pen-sign').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect(),badge=getComputedStyle(el.querySelector('.sheep-pen-count'));return {clearance:Math.min(r.top-p.top,p.bottom-r.bottom),bg:badge.backgroundColor,fg:badge.color};}));assert.ok(labels.every(x=>x.clearance>=15&&x.bg==='rgb(255, 240, 200)'&&x.fg==='rgb(59, 39, 27)'),JSON.stringify(labels));assert.ok(info.pens.every(p=>p.art.includes('data:image/svg+xml')&&p.center<2&&p.overlap>=2&&p.gateWidth===74&&p.avatar===(n===1?88:104)),JSON.stringify(info.pens.map(({art,...p})=>p)));assert.ok(Math.max(...info.pens.map(p=>p.height))-Math.min(...info.pens.map(p=>p.height))<1);
 }
});


test('Sheep TV avatars stay large and separate during animated grazing at eight-player densities',async t=>{
 const fs=require('node:fs'),path=require('node:path'),browser=await chromium.launch({headless:true});t.after(()=>browser.close());
 const page=await browser.newPage({viewport:{width:1600,height:900}});await page.setContent('<html><body data-pav-tv-canvas="yes" style="margin:0"><main id="main"></main></body></html>');await page.evaluate(()=>{window.gameGuides={};});await page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'sheep-shared.js'),'utf8')});
 for(const [answers,revealed,size] of [[['A','B','A','B','A','B','C','D'],8,104],[['A','B','C','A','A','A','A','A'],8,70],[['A','B','C','D','E','A','A','A'],8,70],[Array(8).fill('A'),8,88],[Array(8).fill('A'),0,88],[Array(8).fill('A'),1,88],[Array(8).fill('A'),2,104]]){
 await page.evaluate(({answers,revealed})=>{const players=answers.map((_,i)=>({id:String(i),name:'Player '+i,cash:0})),state={players,round:0,answers:Object.fromEntries(players.map((p,i)=>[p.id,answers[i]]))};document.querySelector('#main').innerHTML='<section class="sheep-live sheep-farm-stage sheep-tv-integrated" style="width:1600px"><h1>Example question</h1>'+sheepRenderPens(state,{revealed,animate:true,scoreStage:'none',avatar:()=>'<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40"/></svg>'})+'<p class="sheep-caption">Commentary</p></section>';window.sheepPaintCottage();},{answers,revealed});
 for(const ms of [0,2100,4300,6700]){const metrics=await page.evaluate(ms=>{for(const member of document.querySelectorAll('.sheep-pen-member'))for(const a of member.getAnimations()){a.pause();a.currentTime=ms;}return [...document.querySelectorAll('.sheep-graze-slot')].map(slot=>{const a=slot.getBoundingClientRect(),member=slot.querySelector('.sheep-pen-member').getBoundingClientRect(),b=slot.querySelector('.sheep-pen-blob svg').getBoundingClientRect();return {size:b.width,slot:[a.width,a.height],member:[member.width,member.height],inside:member.left>=a.left-1&&member.right<=a.right+1&&member.top>=a.top-1&&member.bottom<=a.bottom+1};});},ms);assert.equal(metrics.length,8);assert.ok(metrics.every(m=>Math.abs(m.size-size)<.1&&m.inside),JSON.stringify({answers,revealed,ms,metrics}));}
 }
});


test('Capybara award wheel keeps every actual Bloobie within its own sector at 2–8 players',async t=>{
 const room=createRoom(Date.now,{fast:true}),server=createServer(room,{voice:{available:false,progress:()=>({active:false}),close(){}}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));});
 const page=await browser.newPage({viewport:{width:1600,height:900},reducedMotion:'reduce'});await page.route('**/adventure-preview.html?board=capybara&podium=1',async route=>{const response=await route.fetch(),html=await response.text(),end='})();\n</script></body></html>';assert.ok(html.includes(end));await route.fulfill({response,body:html.replace(end,'window.__awardTest={get view(){return view},set view(v){view=v},get lanMatch(){return lanMatch},set lanMatch(v){lanMatch=v},spinnerMarkup};'+end)});});await page.goto('http://127.0.0.1:'+server.address().port+'/adventure-preview.html?board=capybara&podium=1');await page.locator('#avaliePresenter').waitFor({state:'visible'});
 const results=await page.evaluate(()=>{const api=window.__awardTest,original=api.view,seed=original.players[0],originalLan=api.lanMatch,fixture=document.createElement('div');fixture.className='av-shared-world-award';document.body.append(fixture);const measurements=[];try{for(let count=2;count<=8;count++){api.view={...original,players:Array.from({length:count},(_,i)=>({...seed,id:'sector-'+i,name:'Player '+i}))};api.lanMatch={settings:{useBloobies:true}};fixture.innerHTML=api.spinnerMarkup(0,false,false,api.view.players.map((p,i)=>({kind:'number',raw:i,value:i,weight:1,awardId:p.id})),0,.15);const wheel=fixture.querySelector('.spin-wheel'),inverse=wheel.getScreenCTM().inverse();const corners=[...wheel.querySelectorAll('.av-award-sector>svg')].map((token,i)=>{const m=inverse.multiply(token.getScreenCTM()),box=token.viewBox.baseVal;return [[box.x,box.y],[box.x+box.width,box.y],[box.x,box.y+box.height],[box.x+box.width,box.y+box.height]].map(([x,y])=>{const p=new DOMPoint(x,y).matrixTransform(m),dx=p.x-100,dy=p.y-100,angle=Math.atan2(dx,-dy)*180/Math.PI,delta=((angle-i*360/count+540)%360)-180;return {radius:Math.hypot(dx,dy),delta:Math.abs(delta)};});});measurements.push({count,corners});}}finally{api.view=original;api.lanMatch=originalLan;fixture.remove();}return measurements;});
 for(const {count,corners} of results){assert.equal(corners.length,count);assert.ok(corners.flat().every(p=>p.radius<=90&&p.radius>=24&&p.delta<=180/count+.1),JSON.stringify({count,corners}));}
});


test('Sheep question and answering use full-width personal pens, lock badges and larger avatars',async t=>{
 const fs=require('node:fs'),path=require('node:path'),{createSheepLan}=require('./sheep-lan'),browser=await chromium.launch({headless:true});t.after(()=>browser.close());const page=await browser.newPage({viewport:{width:1600,height:900}});await page.setContent('<html><body data-pav-tv-canvas="yes" style="margin:0"><main id="main"></main></body></html>');await page.evaluate(()=>{window.gameGuides={};});await page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'sheep-shared.js'),'utf8')});let now=0;const game=createSheepLan({now:()=>now,fast:true}),ps=Array.from({length:8},(_,i)=>({id:'p'+i,name:'Player '+i,avatar:'colour:red',contestant:true,online:true})),tv={id:'tv',role:'tv'},host={id:'p0',role:'host'};game.start(ps,{voice:false});const until=phase=>{for(let i=0;i<50&&game.testState().phase!==phase;i++){now+=1000;game.tick()}assert.equal(game.testState().phase,phase);};
 for(const phase of ['roundIntro','question','answer']){until(phase);if(phase==='answer'){const v=game.view(host,true);game.command(host,{matchId:v.id,serial:v.serial,type:'sheepSubmit',value:game.testState().engine.questions[0].answers[0].label},true);}await page.evaluate(html=>{document.querySelector('#main').innerHTML=html;document.querySelector('.sheep-live').style.width='1600px';window.sheepPaintCottage();},game.view(tv,true).html);assert.equal(await page.locator('.sheep-pen-intro').count(),8);assert.equal(await page.locator('.sheep-holding-field').isVisible(),false);const metrics=await page.locator('.sheep-pen-intro').evaluateAll(els=>els.map(el=>{const r=el.querySelector('.sheep-graze-slot').getBoundingClientRect(),m=el.querySelector('.sheep-pen-member').getBoundingClientRect(),b=el.querySelector('.sheep-pen-blob svg').getBoundingClientRect();return {size:b.width,inside:m.left>=r.left-1&&m.right<=r.right+1&&m.top>=r.top-1&&m.bottom<=r.bottom+1};}));assert.ok(metrics.every(m=>Math.abs(m.size-120)<.1&&m.inside),JSON.stringify(metrics));if(phase==='answer'){assert.equal(await page.locator('.sheep-person-answer.locked').count(),1);assert.equal(await page.locator('.sheep-person-answer.waiting').count(),7);assert.ok(await page.locator('.sheep-answer-clock').isVisible());}}
 game.stop();
});

test('Bloobie trophy stays beside its owner and reaction effects are distinct',async t=>{
 const room=createRoom(),server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));});
 const page=await browser.newPage({viewport:{width:1920,height:1080}});await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>typeof PAPBAvatar!=='undefined'&&typeof bloobieTrophySVG==='function');
 const sizes=await page.evaluate(()=>{const a=document.createElement('section');a.className='party-stage survey';a.style.cssText='position:fixed;inset:0;z-index:9999';a.innerHTML='<div class="bloobie-lineup"><div class="vote-token"><div class="avatarwrap"><div class="champion-trophy">'+bloobieTrophySVG(3)+'</div><div class="stage-avatar">'+PAPBAvatar.render({avatar:'colour:orange'})+'</div></div></div></div><div class="pav-winner-person"><div class="pav-winner-avatar"><span class="pav-result-trophy">'+bloobieTrophySVG(3)+'</span>'+PAPBAvatar.render({avatar:'colour:orange'})+'</div></div>';document.body.append(a);document.body.dataset.surveyTv='yes';const rect=s=>a.querySelector(s).getBoundingClientRect();const trophy=rect('.champion-trophy'),avatar=rect('.stage-avatar'),result=rect('.pav-result-trophy');const svg=a.querySelector('.stage-avatar .papb-blob'),names={};for(const k of ['oops','facepalm','cry','love','melt']){svg.dataset.bloobieReact=k;names[k]=getComputedStyle(svg.querySelector('.papb-body')).animationName;}svg.dataset.bloobieReact='love';const hearts=getComputedStyle(svg.querySelector('.papb-love-hearts')).display,stars=getComputedStyle(svg.querySelector('.papb-react-fx')).display;return {trophy:trophy.width,avatar:avatar.width,offset:trophy.left-avatar.left,result:result.width,names,hearts,stars};});
 assert.ok(sizes.trophy>0&&sizes.trophy<=sizes.avatar*.4,JSON.stringify(sizes));assert.ok(Math.abs(sizes.offset)<sizes.avatar,JSON.stringify(sizes));assert.ok(sizes.result>0&&sizes.result<=50);assert.equal(new Set(Object.values(sizes.names)).size,5);assert.equal(sizes.hearts,'block');assert.equal(sizes.stars,'none');
});

test('Wizarding World launches from the live lobby onto TV and player controllers',async t=>{
 const room=createRoom(Date.now,{fast:true}),server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));});const base='http://127.0.0.1:'+server.address().port;
 async function join(name,path){const page=await browser.newPage();await page.goto(base+path);await page.locator('#joinName').fill(name);await page.locator('button.joinbtn').click();return page;}
 const host=await join('Wizard host','/join'),player=await join('Wizard player','/join'),tv=await join('Wizard TV','/tv');const wizardErrors=[];for(const p of [host,player,tv])p.on('pageerror',e=>wizardErrors.push(e.stack||e.message));await host.getByRole('button',{name:'All games',exact:true}).click();await host.locator('#dialog .pav-library-tile').filter({hasText:'Wizarding World'}).click();await host.getByRole('button',{name:'Setup Game →'}).click();await player.getByRole('button',{name:'✓ I’m ready',exact:true}).click();await host.getByRole('button',{name:'Settings',exact:true}).click();await host.locator('#wwSimultaneous').uncheck();await host.getByRole('button',{name:'Done · Back to setup',exact:true}).click();await host.getByRole('button',{name:'Start game',exact:true}).click();await tv.locator('.ww-loading-roster').waitFor();assert.equal(await tv.locator('.ww-loading-card').count(),2);assert.equal(await tv.locator('.ww-loading-card .papb-blob').count(),2);assert.equal(await tv.locator('.ww-loading-card .ww-wizard-hat').count(),0);assert.equal(await host.locator('.ww-houses button').count(),4);assert.equal(await host.locator('.ww-scarfs').count(),0);assert.equal(await host.locator('.ww-phone-identity .ww-wizard-hat').count(),0);assert.equal(await host.getByRole('button',{name:'Ready',exact:true}).isDisabled(),true);await host.locator('[data-ww-action="house:2"]').click();await tv.locator('.ww-loading-card .ww-wizard-hat[data-house-colour="#54bb84"]').waitFor();await host.locator('.ww-phone-identity .ww-wizard-hat[data-house-colour="#54bb84"]').waitFor();await host.getByRole('button',{name:'Ready',exact:true}).click();await player.locator('[data-ww-action="house:1"]').click();await tv.locator('.ww-loading-card .ww-wizard-hat[data-house-colour="#e6b84b"]').waitFor();await player.getByRole('button',{name:'Ready',exact:true}).click();await host.getByRole('button',{name:'Move',exact:true}).waitFor();assert.equal(await host.getByRole('button',{name:'Cast',exact:true}).isDisabled(),true);await host.locator('[data-ww-action="tab:map"]').click();await host.locator('.ww-private-map').waitFor();await tv.getByText('Castle overview',{exact:true}).waitFor();assert.equal(await tv.locator('.ww-tv button,.ww-subtitle,.pav-tv-fullscreen').count(),0);assert.equal(await tv.locator('.ww-log').count(),1);assert.equal(await tv.locator('.ww-tv .ww-head').count(),0);const hall=tv.locator('.ww-tv-map [data-ww-tile="c:9,8"] .ww-hall-art');await hall.waitFor();assert.equal(await tv.locator('.ww-tv-map [data-ww-room-label]').count(),12);assert.equal(await tv.locator('.ww-tv-map .ww-room-plaque-art').count(),12);assert.equal(await tv.locator('.ww-tv-map .ww-door-crest').count(),4);assert.equal(await tv.locator('.ww-tv-map [data-ww-tile] text').evaluateAll(els=>els.filter(e=>e.textContent==='Mystery bean').length),0);const sizes=await tv.locator('.ww-tv-map [data-ww-room-group] text:not(.ww-room-icon)').evaluateAll(els=>[...new Set(els.map(e=>e.getAttribute('font-size')))]);assert.equal(sizes.length,1,'Overview room label typography is uniform');const cornerDimensions=await tv.locator('.ww-tv-map [data-ww-room-label="0"],.ww-tv-map [data-ww-room-label="1"],.ww-tv-map [data-ww-room-label="2"],.ww-tv-map [data-ww-room-label="3"]').evaluateAll(es=>es.map(e=>[Number(e.getAttribute('width')),Number(e.getAttribute('height'))]));assert.equal(cornerDimensions.length,4);assert.ok(cornerDimensions.every(d=>Math.abs(d[0]-cornerDimensions[0][0])<.01&&Math.abs(d[1]-cornerDimensions[0][1])<.01),'All four starting common room plaques are equal');assert.equal(await host.locator('.ww-private-map .ww-goal-room').count(),1);assert.equal(await tv.locator('.ww-card-goal b').first().textContent(),'Key tokens: 0');const cardBg=await tv.locator('.ww-wizard-card').first().evaluate(e=>getComputedStyle(e).backgroundImage);assert.match(cardBg,/linear-gradient/);assert.equal(await tv.locator('.ww-card-spells').count(),room.testState().players.length);assert.deepEqual(await tv.locator('[data-ww-card]').evaluateAll(els=>els.map(e=>Number(e.dataset.wwCard))),room.testState().players.map(p=>p.id));const initialWidth=(await hall.boundingBox()).width;assert.equal(await tv.locator('.ww-tv-map [data-ww-tile="c:9,8"] .ww-face').count(),0,'Great Hall is artwork, not a raised stone tile');await host.getByRole('button',{name:'My position',exact:true}).click();await tv.getByText('Castle overview',{exact:true}).waitFor();assert.equal(await tv.locator('.ww-minimap').count(),0);await player.locator('[data-ww-action="tab:map"]').click();await tv.getByText('Castle overview',{exact:true}).waitFor();const beforePreview=room.testState().players[1].loc;await player.locator('.ww-private-map [data-ww-action="browse:0"]').first().dispatchEvent('click',{bubbles:true});await player.locator('.ww-private-map[data-ww-scene="room:0"] [data-ww-tile="r0:goal"]').waitFor();assert.equal(await player.locator('.ww-private-map .ww-reachable').count(),0);assert.equal(await player.locator('.ww-private-map [data-ww-tile="r0:2,1"]').count(),0);assert.equal(room.testState().players[1].loc,beforePreview);await player.getByRole('button',{name:'Return to main area'}).click();await player.locator('.ww-private-map[data-ww-scene="castle"]').waitFor();room.testState().rng=()=>.2;await host.locator('[data-ww-action="tab:wand"]').click();await host.getByRole('button',{name:'Move',exact:true}).click();await host.getByRole('button',{name:'Swish wand'}).click();await tv.getByText('Following wizard',{exact:true}).waitFor();await tv.waitForFunction(initial=>document.querySelector('.ww-tv-map [data-ww-tile="c:9,8"] .ww-hall-art').getBoundingClientRect().width>initial*1.2,initialWidth);await tv.waitForFunction(()=>Array.from(document.querySelectorAll('.ww-tv-map [data-ww-opacity]')).some(n=>Number(n.dataset.wwOpacity)<.3));await host.locator('.ww-private-map .ww-reachable').first().waitFor();assert.equal(await host.getByLabel('Choose destination',{exact:true}).count(),0);assert.equal(await host.getByRole('button',{name:'Stay here',exact:true}).count(),0);assert.equal(await tv.locator('.ww-global-quests').count(),1);assert.equal(await tv.locator('.ww-leaderboard h3').count(),0);assert.equal(await tv.locator('.ww-global-quests p').count(),0);assert.equal(await tv.locator('.ww-house-crest').count(),room.testState().players.length);const wizardCardSizes=await tv.locator('.ww-wizard-card').evaluateAll(els=>els.map(e=>({w:e.offsetWidth,h:e.offsetHeight})));assert.ok(wizardCardSizes.every(x=>Math.abs(x.w-wizardCardSizes[0].w)<=1&&Math.abs(x.h-wizardCardSizes[0].h)<=1),'Wizard cards have equal dimensions');assert.equal(await tv.locator('.ww-comment-eyebrow').count(),0);assert.equal(await tv.locator('.ww-professor-avatar img').count(),1);assert.equal(await tv.locator('.ww-quest').count(),3);assert.equal(await tv.locator('.ww-leaderboard').count(),1);assert.equal(await tv.locator('.ww-wizard-card').count(),room.testState().players.length,'One mini card per wizard');assert.equal(await tv.locator('.ww-card-items').count(),room.testState().players.length);const wall=await tv.request.get(base+'/assets/wizarding/rooms/castle-wall.svg');assert.equal(wall.status(),200);assert.equal(await tv.locator('.ww-tv-map .ww-hall-art').count(),1);assert.equal(await tv.locator('.ww-current').count(),0);await player.locator('.ww-private-map').waitFor();await tv.waitForFunction(()=>{const r=document.querySelector('.ww-tv').getBoundingClientRect();return r.width>=innerWidth*.98&&r.height>=innerHeight*.98});const check=await host.locator('.ww-private-map').evaluate(svg=>{const bounds=svg.getBoundingClientRect();const tiles=[...svg.querySelectorAll('.ww-reachable .ww-face')];return {count:tiles.length,visible:tiles.every(tile=>{const r=tile.getBoundingClientRect();return r.left>=bounds.left-1&&r.right<=bounds.right+1&&r.top>=bounds.top-1&&r.bottom<=bounds.bottom+1})}});assert.ok(check.count>0);assert.equal(check.visible,true,'All reachable tiles fit the default phone map');const waiting=player.locator('.ww-private-map');const viewBefore=await waiting.evaluate(s=>s.innerHTML);const bounds=await waiting.boundingBox();await player.mouse.move(bounds.x+bounds.width/2,bounds.y+bounds.height/2);await player.mouse.down();await player.mouse.move(bounds.x+bounds.width/2+55,bounds.y+bounds.height/2+20,{steps:5});await player.mouse.up();assert.notEqual(await waiting.evaluate(s=>s.innerHTML),viewBefore,'Waiting player can pan private map');await host.locator('.ww-private-map .ww-reachable').first().dispatchEvent('click',{bubbles:true});await player.locator('[data-ww-action="tab:spells"]').click();await player.locator('.ww-phone[data-tab=spells] .ww-spell').first().waitFor();await host.locator('button[data-ww-action="confirmMove"]').click();assert.equal(await tv.locator('.ww-private-map,.ww-dpad,.ww-spells,.ww-puzzle').count(),0);await player.waitForFunction(()=>document.querySelector('.ww-turnflag')?.textContent==='YOUR TURN');await player.getByRole('button',{name:'Move',exact:true}).waitFor();await player.locator('[data-ww-action="tab:spells"]').click();await player.locator('.ww-phone[data-tab=spells] .ww-spell').first().waitFor();assert.equal(await player.locator('.ww-spell').count(),3);assert.equal(room.serverStatus().matchActive,true);const st=await host.evaluate(async()=>{const token=sessionStorage.getItem('pav-lan-session');return (await (await fetch('/api/state',{headers:{Authorization:'Bearer '+token}})).json())});assert.equal(st.familyGlory.all.played,0);assert.equal(st.results.length,0);assert.deepEqual(wizardErrors,[]);
});

test('Solo Wizarding host can add and remove bots, change castle timing and begin from shared setup',async t=>{
 const room=createRoom(Date.now,{fast:true}),server=createServer(room,{voice:{available:false,progress:()=>({active:false}),close(){}}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));});
 const h=room.join({role:'player',name:'Solo wizard'}),d=room.join({role:'tv',name:'Castle TV'});room.action(h.token,{type:'game',value:'wizardingworld'});const page=await browser.newPage({viewport:{width:390,height:844}}),tv=await browser.newPage({viewport:{width:1280,height:720}}),base='http://127.0.0.1:'+server.address().port;
 for(const [p,token] of [[page,h.token],[tv,d.token]]){await p.addInitScript(token=>sessionStorage.setItem('pav-lan-session',token),token);await p.goto(base);}
 await tv.locator('.ww-magic-atmosphere').waitFor();assert.equal(await tv.locator('.ww-magic-atmosphere i').count(),32);assert.equal(await tv.locator('.pav-development-badge').count(),0);await page.getByRole('button',{name:'Setup Game →'}).click();await tv.locator('.pav-setup-menu').waitFor();await page.locator('.pav-host-touch .ww-brand-wrap').waitFor();const start=page.getByRole('button',{name:'Start game',exact:true});assert.equal(await start.isDisabled(),true);
 const bots=page.locator('.pav-remote-bots');for(let i=1;i<=3;i++){await bots.getByRole('button',{name:'+',exact:true}).click();await bots.getByText('Test bots · '+i,{exact:true}).waitFor();}
 await bots.getByRole('button',{name:'−',exact:true}).click();await bots.getByText('Test bots · 2',{exact:true}).waitFor();assert.equal(await start.isEnabled(),true);
 await page.getByRole('button',{name:'Settings',exact:true}).click();await page.locator('.pav-settings-phone-brand .ww-brand-wrap').waitFor();await page.locator('#wwSimultaneous').uncheck();await page.locator('#wwMode').selectOption('full');await page.locator('#wwShift').selectOption('2');await page.locator('#wwDifficulty').selectOption('hard');await page.locator('#wwMusic').uncheck();await page.getByRole('button',{name:'Done · Back to setup',exact:true}).click();await start.click();await tv.locator('.ww-loading-roster').waitFor();assert.equal(await tv.locator('.ww-loading-card').count(),3);assert.equal(await tv.locator('.ww-loading-card .ww-wizard-hat').count(),2);await page.locator('[data-ww-action="house:0"]').click();await page.getByRole('button',{name:'Ready',exact:true}).click();await page.getByRole('button',{name:'Move',exact:true}).click();await page.getByRole('button',{name:'Swish wand'}).waitFor();
 const wandBox=await page.getByRole('button',{name:'Swish wand'}).boundingBox();assert.ok(wandBox.height>=150,'Phone wand has a generous gesture area');assert.equal(await page.locator('.ww-dashboard button').count(),2);assert.equal(await page.locator('.ww-dashboard-items').count(),0);assert.equal(await page.locator('.ww-phone .pav-phone-top').count(),1);const m=room.state(d.token).match;assert.equal(m.settings.shiftEvery,2);assert.equal(m.settings.trialDifficulty,'hard');assert.equal(m.settings.music,false);assert.equal(m.wizard.players.length,3);assert.equal(m.wizard.players.filter(p=>p.bot).length,2);assert.equal(m.settings.recordFamily,false);assert.equal(m.wizard.shiftIn,2);assert.equal(m.settings.shiftMode,'full');
 assert.equal(m.wizard.order.length,12);assert.equal(new Set(m.wizard.order.flat()).size,12);assert.equal(m.wizard.nodes.filter(n=>n.type==='corridor').length,116);assert.equal(m.wizard.nodes.filter(n=>n.floo).length,4);assert.equal(m.wizard.nodes.filter(n=>n.type==='gate').length,12);await tv.waitForFunction(()=>document.querySelectorAll('.ww-tv-map [data-ww-tile^="gate:"]').length===12);assert.equal(await tv.locator('.ww-tv-map [data-ww-tile^="gate:"]').count(),12);assert.equal(await tv.locator('.ww-tv-map [data-ww-tile^="r"]').count(),0);assert.equal(await tv.locator('.ww-current').count(),0);assert.equal(await tv.locator('.ww-leaderboard').count(),1);assert.equal(await tv.locator('.ww-global-quests').count(),1);const plaques=await tv.locator('.ww-tv-map [data-ww-room-label]').evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));assert.equal(plaques.length,12);for(let i=0;i<plaques.length;i++)for(let j=i+1;j<plaques.length;j++){const a=plaques[i],b=plaques[j];assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,'Room labels must not overlap');}
 const g=room.testState(),p=g.players[0],gate=g.nodes['gate:'+p.house],outside=gate.links.find(id=>g.nodes[id].room===undefined);p.loc=outside;p.revealed=[p.house];p.spells=['swift'];p.magic=3;p.nextWand={kind:'swift',value:null};g.rng=()=>.55;
 await page.getByRole('button',{name:'Swish wand'}).click();await page.locator('.ww-private-map .ww-reachable').first().waitFor();assert.equal(await page.getByLabel('Choose destination',{exact:true}).count(),0);await page.locator('[data-ww-action="tab:spells"]').click();assert.equal(await page.locator('[data-ww-action="spell:0"]').isDisabled(),true,'Spells cannot be cast after rolling');await page.locator('[data-ww-action="tab:map"]').click();await page.waitForFunction(()=>document.querySelector('.ww-controlslot .ww-status')?.textContent.includes('8 moves'));const door=page.locator('.ww-private-map [data-ww-tile="'+gate.id+'"].ww-reachable');await door.waitFor();await door.dispatchEvent('click',{bubbles:true});await page.locator('button[data-ww-action="confirmMove"]').click();
 const goal=page.locator('.ww-private-map [data-ww-tile="r'+p.house+':goal"].ww-reachable');assert.equal(room.state(d.token).match.wizard.left,7);assert.equal(await page.getByRole('button',{name:'End turn',exact:true}).count(),0);await tv.locator('.ww-tv-map[data-ww-scene="room:'+p.house+'"] [data-ww-tile="r'+p.house+':goal"]').waitFor();assert.equal(room.state(d.token).match.wizard.overview,false);
 const outsideTile=page.locator('.ww-private-map [data-ww-tile="'+outside+'"].ww-reachable');await outsideTile.waitFor();await outsideTile.dispatchEvent('click',{bubbles:true});await page.locator('button[data-ww-action="confirmMove"]').click();await door.waitFor();await door.dispatchEvent('click',{bubbles:true});await page.locator('button[data-ww-action="confirmMove"]').click();await goal.waitFor();assert.equal(room.state(d.token).match.wizard.left,5);
 await goal.waitFor();await goal.dispatchEvent('click',{bubbles:true});await page.locator('button[data-ww-action="confirmMove"]').click();await page.getByRole('button',{name:'Attempt trial'}).waitFor();assert.equal(room.state(d.token).match.wizard.left,0);assert.ok((await page.getByRole('button',{name:'End turn',exact:true}).isEnabled()));await page.getByRole('button',{name:'Attempt trial'}).click();await page.locator('.ww-phone[data-tab=scene] .ww-puzzle').waitFor();assert.equal(await page.locator('.ww-private-map').isVisible(),false);await tv.locator('.ww-public-trial .ww-puzzle').waitFor();assert.equal(await tv.locator('.ww-public-trial button').count(),0);const raw=p.puzzles[p.house].answer,answer=Array.isArray(raw)?raw:[raw];for(let i=0;i<answer.length;i++){await page.locator('[data-ww-action="choice:'+answer[i]+'"]').click();await tv.waitForFunction(i=>{const slot=document.querySelectorAll('.ww-public-trial .ww-answer-slots span')[i];return !!slot&&slot.textContent!=='?'},i);}await page.getByRole('button',{name:'Submit answer'}).click();await page.getByText('✓ TRIAL COMPLETE!',{exact:true}).waitFor();await tv.getByText('Trial complete!',{exact:true}).waitFor();assert.equal(await tv.locator('.ww-tv-event').count(),0);assert.ok(room.testState().players[0].items.includes(p.house));

});


test('Wizarding simultaneous phones can cast independently and select only full moves',async t=>{const room=createRoom(Date.now,{fast:true}),server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));});const h=room.join({role:'host',name:'First wizard'}),p=room.join({role:'player',name:'Second wizard'}),d=room.join({role:'tv',name:'TV'});room.action(h.token,{type:'game',value:'wizardingworld'});room.action(h.token,{type:'matchStart',value:{simultaneous:true}});const a=await browser.newPage({viewport:{width:390,height:844}}),b=await browser.newPage({viewport:{width:390,height:844}}),base='http://127.0.0.1:'+server.address().port;for(const [page,token] of [[a,h.token],[b,p.token]]){await page.addInitScript(token=>sessionStorage.setItem('pav-lan-session',token),token);await page.goto(base);}await a.locator('[data-ww-action="house:0"]').click();await a.getByRole('button',{name:'Ready',exact:true}).click();await b.locator('[data-ww-action="house:1"]').click();await b.getByRole('button',{name:'Ready',exact:true}).click();await Promise.all([a.getByRole('button',{name:'Move',exact:true}).click(),b.getByRole('button',{name:'Move',exact:true}).click()]);await Promise.all([a.getByRole('button',{name:'Swish wand'}).waitFor(),b.getByRole('button',{name:'Swish wand'}).waitFor()]);assert.equal(await a.getByRole('button',{name:'Skip turn',exact:true}).count(),0);assert.equal(await b.getByRole('button',{name:'Skip turn',exact:true}).count(),0);room.testState().rng=()=>.7;await Promise.all([a.getByRole('button',{name:'Swish wand'}).click(),b.getByRole('button',{name:'Swish wand'}).click()]);for(const page of [a,b])await page.locator('.ww-private-map .ww-reachable').first().waitFor();const before=room.testState().players[0].loc;assert.equal(await a.locator('.ww-private-map [aria-label="Move 1 spaces"]').count(),0);await a.locator('.ww-private-map [aria-label="Move 6 spaces"]').first().dispatchEvent('click',{bubbles:true});await a.getByText('Move 6 of 6 spaces?').waitFor();assert.equal(room.testState().players[0].loc,before);await a.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(room.testState().players[0].loc,before);assert.equal(room.state(p.token).match.wizard.left,6);assert.equal(room.state(d.token).match.round,1);});


test('Wizarding Secret Passage requires a pattern and consumes the turn',async t=>{const room=createRoom(Date.now,{fast:true}),server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));});const h=room.join({role:'host',name:'Passage wizard'}),p=room.join({role:'player',name:'Other wizard'});room.join({role:'tv',name:'TV'});room.action(h.token,{type:'game',value:'wizardingworld'});room.action(h.token,{type:'matchStart',value:{simultaneous:true}});for(const [who,house] of [[h,0],[p,1]]){const m=room.state(who.token).match;room.action(who.token,{type:'matchCommand',value:{type:'wizardReady',value:{house},matchId:m.id,serial:m.wizard.actionSerial}});}const g=room.testState(),q=g.players[0];q.loc='r4:goal';q.discovered=[4];q.lessons=[4];q.spells=['passage'];q.magic=10;g.rng=()=>.42;const page=await browser.newPage({viewport:{width:390,height:844}}),base='http://127.0.0.1:'+server.address().port;await page.addInitScript(token=>sessionStorage.setItem('pav-lan-session',token),h.token);await page.goto(base);assert.equal(await page.locator('.ww-private-map').isVisible(),false);assert.equal(await page.locator('.ww-tv-map').count(),0);await page.getByRole('button',{name:'Cast',exact:true}).click();await page.locator('[data-ww-action="spell:0"]').click();await page.locator('.ww-phone[data-tab=cast] .ww-trace').waitFor();assert.equal(await page.locator('.ww-private-map').isVisible(),false);assert.equal(await page.getByRole('button',{name:'Cast spell · use turn'}).isDisabled(),true);const before=q.loc,pattern=room.state(h.token).match.wizard.spells.passage.pattern;const dots=await page.locator('.ww-trace').evaluate((svg,pattern)=>pattern.map(n=>{const pt=svg.createSVGPoint();pt.x=30+n%3*70;pt.y=30+Math.floor(n/3)*70;const p=pt.matrixTransform(svg.getScreenCTM());return {x:p.x,y:p.y}}),pattern);await page.mouse.move(dots[0].x,dots[0].y);await page.mouse.down();for(const pt of dots.slice(1))await page.mouse.move(pt.x,pt.y);await page.mouse.up();await page.getByRole('button',{name:'Cast spell · use turn'}).click();await page.waitForFunction(()=>document.querySelector('.ww-turnflag')?.textContent==='ROUTE LOCKED');assert.equal(q.loc,before);assert.equal(q.passageReady,true);assert.equal(room.state(p.token).match.phase,'roll');});

test('Wizarding host without a TV has exclusive house, wand, map and spell scenes',async t=>{const room=createRoom(Date.now,{fast:true}),server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));});const h=room.join({role:'host',name:'Host phone'});room.action(h.token,{type:'game',value:'wizardingworld'});room.action(h.token,{type:'bots',value:1});room.action(h.token,{type:'matchStart',value:{simultaneous:true}});const page=await browser.newPage({viewport:{width:390,height:844}}),base='http://127.0.0.1:'+server.address().port;await page.addInitScript(token=>sessionStorage.setItem('pav-lan-session',token),h.token);await page.goto(base);await page.locator('.ww-house-picker').waitFor();assert.equal(await page.locator('.ww-tv-map').count(),0);assert.equal(await page.locator('.ww-private-map').isVisible(),false);await page.locator('[data-ww-action="house:0"]').click();await page.getByRole('button',{name:'Ready',exact:true}).click();await page.getByRole('button',{name:'Move',exact:true}).click();await page.getByRole('button',{name:'Swish wand'}).waitFor();assert.equal(await page.locator('.ww-private-map').isVisible(),false);assert.equal(await page.locator('[data-ww-action="tab:spells"]').isDisabled(),true);await page.locator('[data-ww-action="tab:map"]').click();await page.locator('.ww-private-map').waitFor();await page.locator('.ww-tabs [data-ww-action="tab:spells"]').click();await page.locator('.ww-spell').first().waitFor();assert.equal(await page.locator('.ww-private-map').isVisible(),false);await page.locator('.ww-tabs [data-ww-action="tab:map"]').click();await page.locator('.ww-private-map').waitFor();await page.locator('.ww-tabs [data-ww-action="tab:wand"]').click();await page.getByRole('button',{name:'Move',exact:true}).click();await page.getByRole('button',{name:'Swish wand'}).waitFor();assert.equal(await page.locator('.ww-private-map').isVisible(),false);});


test('Wizarding Floo choices and guidance are private, and the selected fireplace ends movement',async t=>{const room=createRoom(Date.now,{fast:true}),server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));});const h=room.join({role:'host',name:'Floo wizard'}),p=room.join({role:'player',name:'Other wizard'});room.join({role:'tv',name:'TV'});room.action(h.token,{type:'game',value:'wizardingworld'});room.action(h.token,{type:'matchStart',value:{simultaneous:true}});for(const [who,house] of [[h,0],[p,1]]){const m=room.state(who.token).match;room.action(who.token,{type:'matchCommand',value:{type:'wizardReady',value:{house},matchId:m.id,serial:m.wizard.actionSerial}});}const g=room.testState(),q=g.players[0],n=g.nodes['floo:0:0'];q.loc=n.links[0];q.magic=7;q.items=[0];q.token=true;g.rng=()=>.42;const page=await browser.newPage({viewport:{width:390,height:844}}),base='http://127.0.0.1:'+server.address().port;await page.addInitScript(token=>sessionStorage.setItem('pav-lan-session',token),h.token);await page.goto(base);await page.getByRole('button',{name:'Move',exact:true}).click();await page.getByRole('button',{name:'Swish wand'}).waitFor();assert.equal(await page.locator('.ww-room-badges span').count(),4);assert.equal(await page.locator('.ww-room-badges span').first().getAttribute('data-access'),'Open');assert.equal(await page.locator('.ww-room-badges span').first().textContent(),'Embercrest');assert.equal(await page.locator('.ww-room-badges span').nth(1).getAttribute('data-access'),'Locked');assert.match(await page.locator('.ww-guidance').textContent(),/Harold/);await page.getByRole('button',{name:'Swish wand'}).click();const tile=page.locator('.ww-private-map [data-ww-tile="'+n.id+'"].ww-reachable');await tile.waitFor();await tile.dispatchEvent('click',{bubbles:true});await page.getByRole('button',{name:'Confirm move',exact:true}).click();await page.getByRole('heading',{name:'Choose a hearth'}).waitFor();assert.equal(await page.locator('.ww-private-map .ww-floo-destination').count(),3);assert.equal(await page.locator('.ww-private-map').isVisible(),true);const dest=room.state(h.token).match.wizard.personal.flooOptions.find(x=>x.id!==n.pair);await page.locator('[data-ww-action="floo:'+dest.id+'"]').dispatchEvent('click',{bubbles:true});await page.getByText('Route locked in',{exact:true}).waitFor();assert.equal(q.loc,dest.id);assert.equal(room.state(h.token).match.wizard.personal.magic,undefined);assert.equal(room.state(p.token).match.phase,'roll');});

test('Wizarding shows a public bean box and flavour after movement',async t=>{const room=createRoom(Date.now,{fast:true}),server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))});const h=room.join({role:'host',name:'Bean wizard'}),p=room.join({role:'player',name:'Other wizard'}),d=room.join({role:'tv',name:'TV'});room.action(h.token,{type:'game',value:'wizardingworld'});room.action(h.token,{type:'matchStart',value:{simultaneous:false}});const cmd=(who,type,value)=>{const m=room.state(who.token).match;room.action(who.token,{type:'matchCommand',value:{type,value,matchId:m.id,serial:m.serial}})};cmd(h,'wizardReady',{house:0});cmd(p,'wizardReady',{house:1});cmd(h,'wizardBegin');const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'});await page.addInitScript(token=>sessionStorage.setItem('pav-lan-tv-session',token),d.token);await page.goto('http://127.0.0.1:'+server.address().port+'/tv');await page.locator('.ww-tv-map').waitFor();const g=room.testState();g.players[0].loc='c:7,6';if(!g.beanLocations.includes('c:8,6')){g.beanLocations[0]='c:8,6';g.nodes=require('./wizarding-engine').board(g.order,g.beanLocations);}g.rng=()=>0;cmd(h,'wizardRoll');g.rng=()=>.96;cmd(h,'wizardMoveTo','c:8,6');await page.locator('.ww-bean-reveal[data-flavour=mystery]').waitFor({state:'attached'});assert.match(await page.locator('.ww-bean-outcome').textContent(),/Unknown flavour/);assert.equal(await page.locator('.ww-bean-pop').count(),1);assert.equal(await page.locator('.ww-professor-avatar img').getAttribute('src'),'/assets/wizarding/presenter.png');});

test('Pineapple Sponge has five outer tips, top start and distinct inward numbered routes for each size',async t=>{const room=createRoom(Date.now,{fast:true}),server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r))});const page=await browser.newPage({viewport:{width:1280,height:720}});await page.goto('http://127.0.0.1:'+server.address().port+'/adventure-preview.html?board=unicorn');await page.locator('#mini-start').waitFor({state:'attached'});for(const size of [37,61,91]){const pts=await page.evaluate(n=>window.PAPBAdventurePreviewStar(n),size);assert.equal(pts.length,size);assert.ok(Math.abs(pts[0][0])<.001&&pts[0][1]===Math.min(...pts.map(p=>p[1])));assert.deepEqual(pts.at(-1),[0,0]);const radius=Math.hypot(...pts[0]);assert.equal(pts.filter(p=>Math.abs(Math.hypot(...p)-radius)<.001).length,5);for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++)assert.ok(Math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1])>.80,'tiles must remain separate: '+size+' '+i+' '+j);for(let i=1;i<pts.length;i++)assert.ok(Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])<2,'no large route gap');}const a=await page.locator('#mini-start').getAttribute('transform'),b=await page.locator('#mini-1').getAttribute('transform');assert.notEqual(a,b);});

test('Wizarding serpent has a live hard board, immediate feedback and no room title swipe',async t=>{const room=createRoom(Date.now,{fast:true}),server=createServer(room);await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));});const h=room.join({role:'host',name:'Serpent wizard'}),p=room.join({role:'player',name:'Other wizard'}),d=room.join({role:'tv',name:'TV'});room.action(h.token,{type:'game',value:'wizardingworld'});room.action(h.token,{type:'matchStart',value:{simultaneous:false,trialDifficulty:'hard'}});const cmd=(who,type,value)=>{const m=room.state(who.token).match;room.action(who.token,{type:'matchCommand',value:{type,value,matchId:m.id,serial:m.serial}})};cmd(h,'wizardReady',{house:2});cmd(p,'wizardReady',{house:1});const g=room.testState(),z=g.players[0].puzzles[2];g.players[0].loc='r2:goal';cmd(h,'wizardTrial');const page=await browser.newPage({viewport:{width:390,height:844}}),tv=await browser.newPage({viewport:{width:1280,height:720}}),base='http://127.0.0.1:'+server.address().port;await page.addInitScript(token=>sessionStorage.setItem('pav-lan-session',token),h.token);await tv.addInitScript(token=>sessionStorage.setItem('pav-lan-tv-session',token),d.token);await Promise.all([page.goto(base),tv.goto(base+'/tv')]);await page.locator('.ww-serpent-board').waitFor();await tv.locator('.ww-serpent-board').waitFor();assert.equal(await page.locator('.ww-serpent-board button').count(),20);assert.equal(await tv.locator('.ww-serpent-board .ww-stone').count(),20);assert.equal(await tv.locator('.ww-public-trial button').count(),0);assert.equal(await page.getByRole('button',{name:'Submit answer'}).count(),0);await page.locator('[data-step="0"][data-ww-action="serpent:'+z.answer[0]+'"]').click();await tv.locator('.ww-serpent-board .ww-safe').waitFor();await page.locator('[data-step="1"][data-ww-action="serpent:'+((z.answer[1]+1)%4)+'"]').click();await tv.locator('.ww-serpent-board .ww-unsafe').waitFor();await page.getByRole('button',{name:'Continue · next turn'}).waitFor();assert.equal(await tv.locator('.ww-room-transition').count(),0);assert.equal(await tv.locator('.ww-tv-map').isVisible(),false);});
