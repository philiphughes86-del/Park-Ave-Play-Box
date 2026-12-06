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
