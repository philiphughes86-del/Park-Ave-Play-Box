'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createRoom,createServer}=require('../server');
test('Wizarding standalone 3D preview draws, walks, shifts occupied rooms and never mutates the LAN match',async t=>{
 // Freeze only the server clock: the real browser animations still run at wall-clock speed.
 // The longer preview must not trip the unrelated 15-second idle host timeout.
 const fixedNow=Date.now(),room=createRoom(()=>fixedNow,{fast:true}),server=createServer(room);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;t.after(async()=>{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));room.close();});
 browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const host=room.join({role:'host',name:'Preview host'}),before=room.state(host.token);
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[],unexpectedRequests=[];
 page.on('request',r=>{const path=new URL(r.url()).pathname;if(r.method()!=='GET'||!['/wizarding-3d-preview.html','/favicon.ico'].includes(path))unexpectedRequests.push(r.method()+' '+path);});
 page.on('pageerror',e=>errors.push(e.message));
 const result=await page.goto('http://127.0.0.1:'+server.address().port+'/wizarding-3d-preview.html');assert.equal(result.status(),200);
 await page.waitForFunction(()=>window.PAPBWizard3D?.inspect().renderSize[0]>100&&window.PAPBWizard3D.inspect().renderStats.drawCalls>0);
 const snapshot=()=>page.evaluate(()=>window.PAPBWizard3D.inspect());
 let s=await snapshot();assert.equal(s.layout,'courtyard');assert.equal(s.step,0);assert.equal(s.points,401);
 assert.ok(await page.locator('#castle').evaluate(c=>!!c.getContext('webgl')));
 assert.equal(s.detail,'rich');const rich=s.renderStats;assert.ok(rich.drawCalls<=85&&rich.triangles>30000&&rich.triangles<130000);
 assert.equal(s.professors.length,7);assert.ok(s.particles>0&&s.particles<=192);assert.equal(s.lighting,'candle');assert.ok(s.halos>0&&s.halos<=32);
 await page.locator('#lighting').selectOption('moon');await page.waitForFunction(()=>window.PAPBWizard3D.inspect().lighting==='moon');
 await page.locator('#lighting').selectOption('classic');await page.waitForFunction(()=>window.PAPBWizard3D.inspect().lighting==='classic'&&window.PAPBWizard3D.inspect().halos===0);assert.deepEqual((await snapshot()).meshBuilds,s.meshBuilds);assert.deepEqual((await snapshot()).locations,s.locations);
 await page.locator('#lighting').selectOption('candle');await page.waitForFunction(()=>window.PAPBWizard3D.inspect().halos>0);
 await page.locator('#ambient').click();await page.waitForFunction(()=>!window.PAPBWizard3D.inspect().ambient&&window.PAPBWizard3D.inspect().particles===0);
 const frozen=(await snapshot()).mumble.position;await page.waitForTimeout(200);assert.deepEqual((await snapshot()).mumble.position,frozen);
 await page.locator('#ambient').click();await page.waitForFunction(()=>window.PAPBWizard3D.inspect().particles>0);
 await page.locator('#tour').click();await page.waitForFunction(()=>window.PAPBWizard3D.inspect().tour===0);await page.locator('#tour').click();await page.waitForFunction(()=>window.PAPBWizard3D.inspect().tour===null);
 await page.locator('#magicKind').selectOption('spell');await page.locator('#magic').click();await page.waitForFunction(()=>window.PAPBWizard3D.inspect().magic==='spell');await page.waitForFunction(()=>window.PAPBWizard3D.inspect().magic===null);assert.deepEqual((await snapshot()).locations,s.locations);
 await page.locator('#lessonRoom').selectOption('6');await page.locator('#lesson').click();await page.waitForFunction(()=>window.PAPBWizard3D.inspect().lesson?.phase==='class');await page.waitForFunction(()=>window.PAPBWizard3D.inspect().lesson===null);assert.deepEqual((await snapshot()).locations,s.locations);
 await page.locator('#overview').click();
 await page.locator('#detail').selectOption('basic');await page.waitForFunction(n=>window.PAPBWizard3D.inspect().detail==='basic'&&window.PAPBWizard3D.inspect().renderStats.drawCalls<n,rich.drawCalls);
 assert.ok((await snapshot()).renderStats.triangles<rich.triangles);
 assert.deepEqual((await snapshot()).locations,s.locations);
 await page.locator('#detail').selectOption('rich');await page.waitForFunction(n=>window.PAPBWizard3D.inspect().renderStats.drawCalls===n,rich.drawCalls);
 await page.locator('#room').selectOption('6');await page.waitForFunction(()=>window.PAPBWizard3D.inspect().mode==='room');
 await page.locator('#overview').click();await page.locator('#reset').click();

 const start=s.selectedPosition,location=s.locations[0],order=s.roomOrder;
 await page.locator('#shift').click();await page.waitForFunction(()=>window.PAPBWizard3D.inspect().step===1);
 const beforeShift=s;s=await snapshot();assert.equal(s.meshBuilds.ground,beforeShift.meshBuilds.ground);assert.equal(s.locations[0],location);assert.notDeepEqual(s.roomOrder,order);assert.notDeepEqual(s.selectedPosition,start);
 await page.locator('#follow').click();assert.equal((await snapshot()).follow,true);
 await page.locator('#walk').click();await page.waitForFunction(prev=>!window.PAPBWizard3D.inspect().walking&&window.PAPBWizard3D.inspect().locations[0]!==prev,location);
 await page.locator('#overview').click();await page.locator('#rotateR').click();await page.waitForFunction(()=>window.PAPBWizard3D.inspect().camera.yaw>-.2);
 await page.locator('#layout').selectOption('rings');assert.equal((await snapshot()).points,299);
 await page.locator('#quality').selectOption('720');await page.setViewportSize({width:3840,height:2160});await page.waitForFunction(()=>window.PAPBWizard3D.inspect().renderSize[1]<=720);assert.ok((await snapshot()).renderSize[0]<=1280);
 await page.setViewportSize({width:390,height:844});await page.locator('#walk').waitFor({state:'visible'});assert.ok(await page.locator('#walk').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
 // In portrait, the actual potion challenge can be practised independently at the hall; the LAN match stays unchanged.
 await page.locator('#players button').nth(3).click();await page.locator('#adventure').click();
 await page.locator('[data-adventure-action="trial:4"]').click();await page.locator('[data-adventure-action="ingredient:0"]').waitFor({state:'visible'});
 await page.waitForFunction(()=>window.PAPBWizard3D.inspect().challenge.visible&&window.PAPBWizard3D.inspect().challenge.drawCalls>0);
 const portrait=await page.evaluate(()=>{const c=document.querySelector('#castle').getBoundingClientRect(),p=document.querySelector('#adventurePanel').getBoundingClientRect();return {canvasHeight:c.height,canvasBottom:c.bottom,panelTop:p.top,panelBottom:p.bottom,height:innerHeight};});
 assert.ok(portrait.canvasHeight>100&&portrait.canvasBottom<=portrait.panelTop+2&&portrait.panelBottom<=portrait.height+2);
 await page.locator('#challengeToggle').click();await page.waitForFunction(()=>window.PAPBWizard3D.inspect().challenge.mode==='controls'&&window.PAPBWizard3D.inspect().challenge.drawCalls===0);
 await page.locator('#challengeToggle').click();await page.waitForFunction(()=>window.PAPBWizard3D.inspect().challenge.visible&&window.PAPBWizard3D.inspect().challenge.drawCalls>0);
 await page.setViewportSize({width:844,height:390});await page.waitForFunction(()=>{const c=document.querySelector('#castle').getBoundingClientRect(),p=document.querySelector('#adventurePanel').getBoundingClientRect();return c.width>150&&c.right<=p.left+2&&p.right<=innerWidth+2;});
 await page.locator('[data-adventure-action="ingredient:0"]').click();assert.ok(await page.locator('[data-adventure-action="ingredient:0"]').isDisabled());await page.waitForFunction(()=>window.PAPBWizard3D.inspect().challenge.chosenIngredients===1);
 await page.locator('[data-adventure-action="resetBrew"]').click();assert.ok(await page.locator('[data-adventure-action="ingredient:0"]').isEnabled());await page.waitForFunction(()=>window.PAPBWizard3D.inspect().challenge.chosenIngredients===0);
 assert.ok(await page.locator('#adventureClose').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
 await page.locator('#adventureClose').click();assert.equal((await snapshot()).adventure.phase,null);await page.locator('#reset').click();
 await page.setViewportSize({width:844,height:390});await page.waitForFunction(()=>document.querySelector('#castle').getBoundingClientRect().height>100);assert.ok(await page.locator('#detail').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));assert.ok(await page.locator('#magic').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));assert.ok(await page.locator('#stress').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));assert.ok(await page.locator('#lighting').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
 const preStress=await snapshot();await page.locator('#stressDuration').selectOption('1');await page.locator('#stress').click();await page.waitForFunction(()=>window.PAPBWizard3D.inspect().stress?.maxConcurrent===6);await page.locator('#perfOverlay').waitFor({state:'visible'});await page.waitForFunction(()=>window.PAPBWizard3D.inspect().stress?.walks>0);await page.locator('#stress').click();await page.waitForFunction(()=>window.PAPBWizard3D.inspect().stressReport?.reason==='stopped');const postStress=await snapshot();assert.deepEqual(postStress.locations,preStress.locations);assert.equal(postStress.step,preStress.step);assert.ok(postStress.stressReport.completedWalks>0);assert.equal(postStress.stressReport.lighting,'candle');assert.ok(await page.locator('#report').isVisible());
 assert.deepEqual(errors,[]);assert.deepEqual(unexpectedRequests,[],'preview does not request live match data or send actions');assert.equal(room.state(host.token).revision,before.revision);assert.equal(room.state(host.token).match,before.match);
});

