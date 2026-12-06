'use strict';
// Separate browser contexts imitate independent phones and the shared display.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createRoom,createServer}=require('./server');
test('host PC, TV and two phone browsers share the same live match',async t=>{
  const room=createRoom(Date.now,{fast:true}),server=createServer(room);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser=await chromium.launch({headless:true});
  t.after(async()=>{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));});
  const base='http://127.0.0.1:'+server.address().port,errors=[];
  async function connect(role,name,phone){
    const context=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1440,height:900},isMobile:phone,hasTouch:phone});
    const page=await context.newPage();page.on('pageerror',e=>errors.push(name+': '+e.message));
    await page.goto(base);
    await page.locator('.rolecard').filter({hasText:role}).click();
    await page.locator('#joinName').fill(name);
    await page.locator('button.joinbtn').click();
    await page.locator(role==='TV display'?'.survey-tv-status':'.lobbyfoot').waitFor();
    return page;
  }
  const host=await connect('Party host','Host PC',false);
  await host.locator('input[type=checkbox]').filter({visible:true}).first().uncheck();
  const tv=await connect('TV display','TV',false);
  await tv.locator('.lan-join-card').waitFor();
  const qr=tv.locator('.lan-join-card img');if(await qr.count()){await qr.evaluate(img=>img.decode());assert.ok(await qr.evaluate(img=>img.complete&&img.naturalWidth>0));assert.match(await tv.locator('.lan-join-card small').textContent(),/^http:\/\/\d+\.\d+\.\d+\.\d+:\d+$/);}
  async function fitTV(){for(const [width,height] of [[1280,650],[1280,720],[1920,1080],[2560,1440],[3840,2160]]){await tv.setViewportSize({width,height});await tv.waitForTimeout(250);const dims=await tv.evaluate(()=>{let stage=document.querySelector('#main>.show,#main>.party-stage'),r=stage.getBoundingClientRect();return {width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,left:r.left,right:r.right,top:r.top,bottom:r.bottom,scale:stage.dataset.fitScale}});assert.ok(dims.scale&&dims.scrollWidth<=width+1&&dims.scrollHeight<=height+1&&dims.left>=-1&&dims.top>=-1&&dims.right<=width+1&&dims.bottom<=height+1,JSON.stringify(dims));}await tv.setViewportSize({width:2560,height:1440});}
  await fitTV();
  const a=await connect('Player','Alice',true);
  const b=await connect('Player','Bob',true);
  await host.getByText('Bob',{exact:false}).first().waitFor();
  await a.getByRole('button',{name:'👍 Yes',exact:true}).click();
  await tv.locator('[data-voter]').filter({hasText:'Alice'}).waitFor();
  await host.getByRole('button',{name:'Game settings',exact:true}).click();
  await host.locator('#lanLength').selectOption('quick');
  await host.locator('#lan-pacing').uncheck();
  await host.locator('#lan-sound').uncheck();
  await host.locator('#lan-voice').uncheck();
  await host.locator('#lan-finale').uncheck();
  await host.getByRole('button',{name:'Start match',exact:true}).click();
  await host.getByRole('button',{name:'Start show →',exact:true}).click();
  await tv.locator('.phasebanner').getByText('HEAD TO HEAD',{exact:true}).waitFor();
  await fitTV();
  await a.getByRole('button',{name:'🔔 BUZZ!',exact:true}).waitFor();
  await b.getByRole('button',{name:'🔔 BUZZ!',exact:true}).waitFor();
  await a.getByRole('button',{name:'🔔 BUZZ!',exact:true}).click();
  await a.locator('#guess').waitFor();
  await b.getByText('Alice is answering',{exact:true}).waitFor();
  assert.equal(await b.locator('#guess').count(),0);
  assert.equal(await a.getByText('Test as player',{exact:true}).count(),0);
  await a.reload();
  await a.locator('#guess').waitFor();
  const q=room.testState().questions[0],answer=q.a[0][0];
  await a.locator('#guess').fill(answer);
  await a.locator('form:has(#guess) button').click();
  await tv.locator('.answerword').getByText(answer,{exact:true}).waitFor();
  await fitTV();
  await a.getByRole('button',{name:'Play',exact:true}).click();
  await a.locator('#guess').waitFor();
  const g=room.testState();
  while(g.phase==='play'){
    const next=q.a.find((_,i)=>!g.opened.includes(i))[0];
    await a.locator('#guess').fill(next);
    await a.locator('form:has(#guess) button').click();
    await tv.locator('.answerword').getByText(next,{exact:true}).waitFor();
  }
  await host.getByRole('button',{name:'Next round →',exact:true}).waitFor();
  assert.equal(await b.getByRole('button',{name:'Next round →',exact:true}).count(),0);
  assert.equal(await tv.getByRole('button',{name:'Next round →',exact:true}).count(),0);
  await host.getByRole('button',{name:'Next round →',exact:true}).click();
  await a.getByRole('button',{name:'🔔 BUZZ!',exact:true}).waitFor();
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
   await page.setViewportSize({width,height});await page.waitForTimeout(160);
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
 assert.equal(await page.locator('.survey-p2.stage-show').count(),1);
 assert.equal(await page.locator('.survey-p2 .showteam').count(),2);
 assert.equal(await page.locator('.survey-p2 .p2-logo').count(),1);
 await page.evaluate(()=>{
  game.phase='steal';game.actor=1;game.team=0;game.conferenceStage='suggest';
  game.suggestions=Array.from({length:28},(_,i)=>({value:'Synthetic suggestion '+i+' with more words for the rotation check',key:'x'+i,authors:[1,3,5,7]}));renderGame();
 });
 await fit('many steal suggestions');
 assert.equal(await page.locator('.survey-steal-page').count(),7);
 assert.equal(await page.locator('.survey-steal-page:visible').count(),1);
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
 assert.equal(await page.locator('.p2-audience-player').count(),6);
 await page.evaluate(()=>{playerIndex=1;gameReact(reactions[0],1);});
 assert.ok(await page.locator('.p2-audience [data-game-avatar="1"] .floatingemote').count());
 await page.evaluate(()=>{finishMatch();stopClocks();game.awardsShown=game.awards.length;renderGame();});
 await fit('eight-player awards');
 assert.deepEqual(errors,[]);
});
