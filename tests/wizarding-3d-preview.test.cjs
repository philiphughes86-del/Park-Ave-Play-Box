'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const E=require('../games/wizarding/wizarding-engine');
const {buildPreview,renderPreview,trialSource}=require('../games/wizarding/wizarding-3d-preview.cjs');
test('3D preview contains both true engine graphs and five engine-generated shifts, without hidden routes',()=>{
 const d=buildPreview();
 assert.equal(d.version,'0.7');assert.deepEqual(d.slots,E.slots);assert.deepEqual(Object.keys(d.layouts),E.layoutModes);assert.deepEqual(d.rooms.filter(r=>r.teacher).map(r=>r.teacher),E.rooms.filter(r=>r.teacher).map(r=>r.teacher));
 for(const [mode,l] of Object.entries(d.layouts)){
  assert.equal(l.states.length,6);assert.equal(l.starts.length,4);
  for(let i=0;i<l.states.length;i++){
   const s=l.states[i],nodes=new Map(s.nodes.map(n=>[n.id,n])),full=E.board(s.order.map(r=>[r]),[],mode);
   assert.equal(nodes.size,Object.values(full).filter(n=>!n.hidden).length);
   for(const n of s.nodes){const original=full[n.id];assert.ok(original&&!original.hidden);assert.equal(n.x,original.x);assert.equal(n.y,original.y);assert.equal(n.room,original.room);assert.deepEqual(n.local,original.local);assert.deepEqual(n.links,original.links.filter(id=>!full[id].hidden));assert.ok(n.links.every(id=>nodes.has(id)));}
   assert.ok(l.starts.every(id=>nodes.has(id)),'stable token IDs survive shifts');assert.ok(l.patrol.every((id,j)=>nodes.get(id)?.type==='corridor'&&nodes.get(id).links.includes(l.patrol[(j+1)%l.patrol.length])),'Mumble walks only connected real corridor tiles');
   if(i){const before=l.states[i-1],moved=before.order.filter((r,j)=>s.order[j]!==r).sort((a,b)=>a-b);assert.deepEqual(s.moved.slice().sort((a,b)=>a-b),moved);assert.equal(moved.length,4);}
  }
  const room=l.states[0].nodes.find(n=>n.id===l.starts[0]).room;
  assert.ok(l.states[1].moved.includes(room),'the initial Embercrest wizard occupies a shifting room');
  assert.notEqual(l.states[0].order.indexOf(room),l.states[1].order.indexOf(room));
 }
 assert.deepEqual(buildPreview(),d,'repeatable synthetic board');
});
test('3D HTML embeds only synthetic preview data and runnable inline JavaScript, no external dependency',()=>{
 const html=renderPreview(),json=html.match(/<script id="castle-data" type="application\/json">([\s\S]*?)<\/script>/)[1],js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 assert.deepEqual(JSON.parse(json),buildPreview());
 assert.doesNotThrow(()=>new vm.Script(js));
 assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+href=|\/api\//);
 assert.match(js,/canvas\.getContext\('webgl'/);
});
test('3D client creates finite mesh geometry and runs walk, shift and layout controls with a simulated graphics context',()=>{
 const html=renderPreview(),js=html.match(/<script>([\s\S]*?)<\/script>/)[1],json=html.match(/<script id="castle-data" type="application\/json">([\s\S]*?)<\/script>/)[1];
 let now=0,id=0,frames=new Map(),draws=0,meshes=0,els=new Map();
 const gl=new Proxy({
  getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:()=>0,
  getUniformLocation:()=>0,createBuffer:()=>({}),createShader:()=>({}),createProgram:()=>({}),
  bufferData:(_,values)=>{assert.ok(values.length>0&&values.length%6===0);assert.ok(values.every(Number.isFinite));meshes++;},
  bufferSubData:(_,__,values)=>{assert.ok(values.length<=192*24*6);assert.ok(values.every(Number.isFinite));},
  uniformMatrix4fv:(_,__,values)=>assert.ok(values.every(Number.isFinite)),
  uniform3fv:(_,values)=>assert.ok(values.every(Number.isFinite)),
  uniform4fv:(_,values)=>{assert.equal(values.length,4);assert.ok(values.every(Number.isFinite));},
  drawArrays:()=>{draws++;}
 },{get:(o,k)=>o[k]??(()=>{})});
 function el(){return {style:{setProperty(){}},classList:{add(){}},dataset:{},isConnected:true,getBoundingClientRect:()=>({left:0,top:0,width:420,height:420}),clientWidth:1280,clientHeight:600,width:1,height:1,events:{},
  append(){},addEventListener(name,fn){this.events[name]=fn;},setPointerCapture(){},setAttribute(){},getContext:()=>gl};}
 const document={getElementById(k){if(!els.has(k))els.set(k,el());return els.get(k);},createElement:el,createTextNode:t=>t};
 document.getElementById('castle-data').textContent=json;
 const rngFor=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),math=Object.create(Math);math.random=rngFor(13);const window={},context={document,window,Math:math,console,structuredClone,cancelAnimationFrame:id=>frames.delete(id),performance:{now:()=>now},devicePixelRatio:1,ResizeObserver:class{observe(){}},requestAnimationFrame:fn=>{frames.set(++id,fn);return id;}};
 const advance=(ms=0)=>{now+=ms;const work=[...frames.values()];frames.clear();for(const fn of work)fn(now);};
 vm.runInNewContext(js,context);advance(16);assert.ok(meshes>=18&&draws>=18);
 const inspect=()=>window.PAPBWizard3D.inspect(),initial=inspect();
 assert.equal(initial.detail,'rich');assert.equal(initial.lighting,'candle');assert.ok(initial.halos>0&&initial.halos<=32);assert.ok(initial.renderStats.triangles>30000&&initial.renderStats.triangles<130000);
 assert.ok(initial.renderStats.drawCalls<=85,'room detail stays in batched meshes');
 assert.equal(initial.professors.length,7);assert.ok(initial.professors.every(p=>p.clearance>.64));assert.ok(initial.particles>0&&initial.particles<=192);
 const modes=document.getElementById('lighting');
 modes.onchange({target:{value:'moon'}});advance(16);assert.equal(inspect().lighting,'moon');assert.equal(inspect().halos,initial.halos);assert.deepEqual(inspect().meshBuilds,initial.meshBuilds);
 modes.onchange({target:{value:'classic'}});advance(16);assert.equal(inspect().lighting,'classic');assert.equal(inspect().halos,0);assert.equal(inspect().renderStats.drawCalls,initial.renderStats.drawCalls-1);assert.deepEqual(inspect().locations,initial.locations);assert.deepEqual(inspect().meshBuilds,initial.meshBuilds);
 modes.onchange({target:{value:'candle'}});advance(16);

 const mumbleBefore=initial.mumble.position;for(let i=0;i<24;i++)advance(40);assert.notDeepEqual(inspect().mumble.position,mumbleBefore);
 document.getElementById('ambient').onclick();advance(16);const quiet=inspect();assert.equal(quiet.ambient,false);assert.equal(quiet.particles,0);
 const freeze=quiet.mumble.position;advance(1000);assert.deepEqual(inspect().mumble.position,freeze);document.getElementById('ambient').onclick();advance(16);
 // Casting, bean reveals and celebration cannot mutate any board, location or shift.
 for(const kind of ['spell','bean','celebrate']){const loc=inspect().locations.slice();document.getElementById('magicKind').value=kind;document.getElementById('magic').onclick();advance(420);assert.equal(inspect().magic,kind);if(kind==='spell')assert.equal(inspect().poses[0],'cast');if(kind==='celebrate')assert.equal(inspect().poses[0],'cheer');assert.ok(inspect().particles>0&&inspect().particles<=192);advance(3000);assert.equal(inspect().magic,null);assert.deepEqual(inspect().locations,loc);assert.equal(inspect().step,0);}
 document.getElementById('tour').onclick();advance(600);assert.equal(inspect().tour,0);assert.equal(inspect().mode,'tour');advance(1800);assert.equal(inspect().tour,1);assert.equal(document.getElementById('tourTitle').textContent,'Embercrest');
 document.getElementById('tour').onclick();advance(16);assert.equal(inspect().tour,null);assert.equal(inspect().mode,'overview');
 document.getElementById('tour').onclick();advance(13000);assert.equal(inspect().tour,null);assert.deepEqual(inspect().locations,initial.locations);
 document.getElementById('reset').onclick();advance(16);
 
 document.getElementById('detail').onchange({target:{value:'basic'}});advance(16);const basic=inspect();assert.equal(basic.detail,'basic');assert.equal(basic.lighting,'classic');assert.equal(basic.halos,0);assert.ok(basic.renderStats.triangles<initial.renderStats.triangles);assert.ok(basic.renderStats.drawCalls<initial.renderStats.drawCalls);assert.deepEqual(basic.locations,initial.locations);assert.deepEqual(basic.roomOrder,initial.roomOrder);
 document.getElementById('detail').onchange({target:{value:'rich'}});advance(16);
 const canvas=document.getElementById('castle'),finger=(pointerId,x,y)=>({pointerId,clientX:x,clientY:y,button:0});
 canvas.events.pointerdown(finger(1,100,100));canvas.events.pointerdown(finger(2,200,100));canvas.events.pointermove(finger(2,280,100));
 for(let i=0;i<25;i++)advance(16);assert.ok(inspect().camera.span<initial.camera.span*.8);canvas.events.pointerup(finger(2,280,100));canvas.events.pointerup(finger(1,100,100));assert.equal(inspect().walking,false,'pinch release is not a walk');
 document.getElementById('room').onchange({target:{value:'6'}});advance(16);assert.equal(inspect().mode,'room');

 document.getElementById('shift').onclick();advance(500);assert.equal(inspect().shifting,true);assert.ok(inspect().particles>0&&inspect().particles<=192);
 advance(2500);assert.equal(inspect().step,1);assert.equal(inspect().locations[0],initial.locations[0]);assert.notDeepEqual(inspect().selectedPosition,initial.selectedPosition);assert.equal(inspect().professors.length,7);assert.equal(inspect().meshBuilds.rooms-initial.meshBuilds.rooms,4,'only four shifted rooms rebuilt');assert.equal(inspect().meshBuilds.ground,initial.meshBuilds.ground,'permament ground remains cached');assert.ok(inspect().meshBuilds.reusedRooms-initial.meshBuilds.reusedRooms>=8);const originalTeacher=initial.professors.find(p=>p.room===6),shiftedTeacher=inspect().professors.find(p=>p.room===6);assert.notDeepEqual(shiftedTeacher.position,originalTeacher.position);
 document.getElementById('walk').onclick();assert.equal(inspect().walking,true);advance(20000);assert.equal(inspect().walking,false);assert.notEqual(inspect().locations[0],initial.locations[0]);
 document.getElementById('layout').onchange({target:{value:'rings'}});advance(16);assert.equal(inspect().points,299);assert.equal(inspect().professors.length,7);
 for(const layout of ['rings','courtyard']){document.getElementById('layout').onchange({target:{value:layout}});advance(16);for(let i=0;i<6;i++){const snap=inspect();assert.equal(snap.step,i);assert.equal(snap.professors.length,7);assert.ok(snap.professors.every(p=>p.clearance>.64));assert.ok(snap.particles<=192);if(i<5){document.getElementById('shift').onclick();advance(500);assert.ok(inspect().particles<=192);advance(2500);}}}
 // Every lesson uses a genuine route to its classroom; its visual effect grants no game reward.
 document.getElementById('reset').onclick();advance(16);
 for(const r of buildPreview().rooms.filter(r=>r.teacher)){
  document.getElementById('lessonRoom').value=String(r.id);document.getElementById('lesson').onclick();assert.equal(inspect().lesson.room,r.id);
  if(inspect().lesson.phase==='walk')advance(30000);
  assert.equal(inspect().lesson.phase,'class');assert.equal(inspect().poses[0],'cast');assert.equal(inspect().locations[0],'r'+r.id+':goal');
  advance(1200);assert.ok(inspect().particles>0&&inspect().particles<=192);assert.equal(inspect().step,0);advance(2200);assert.equal(inspect().lesson,null);
 }
 document.getElementById('lessonRoom').value='4';document.getElementById('lesson').onclick();advance(500);document.getElementById('lesson').onclick();advance(16);assert.equal(inspect().lesson,null);assert.equal(inspect().walking,false);
 // Standalone stress test runs six simultaneous mock pupils, validates every path and restores the prior preview.
 document.getElementById('shift').onclick();advance(3000);const beforeStress=inspect();
 document.getElementById('stressDuration').value='1';document.getElementById('stress').onclick();advance(16);assert.equal(inspect().stress.locations.length,6);assert.equal(inspect().stress.maxConcurrent,6);
 const d=buildPreview();let sawShift=false,sawSix=false;
 for(let i=0;i<245&&inspect().stress;i++){
  const snap=inspect(),st=snap.stress,nodes=new Map(d.layouts[snap.layout].states[snap.step].nodes.map(n=>[n.id,n]));
  if(st.routes.length===6)sawSix=true;if(snap.shifting)sawShift=true;
  for(const w of st.routes)assert.ok(w.path.every((id,j)=>nodes.has(id)&&(j===0||nodes.get(w.path[j-1]).links.includes(id))));
  assert.ok(st.locations.every(id=>nodes.has(id)));assert.ok(snap.renderStats.drawCalls<=95&&snap.renderStats.triangles<150000);assert.ok(snap.particles<=192);assert.ok(snap.halos<=32);advance(250);
 }
 const after=inspect(),report=after.stressReport;assert.equal(after.stress,null);assert.ok(sawShift&&sawSix);assert.equal(report.reason,'complete');assert.equal(report.maxConcurrentWizards,6);assert.equal(report.lighting,'candle');assert.equal(report.groundMeshesBuilt,0);assert.ok(report.markerMeshesBuilt>0&&report.markerMeshesBuilt<=report.roomShifts);assert.ok(report.maxHalos>0&&report.maxHalos<=32);assert.ok(report.completedWalks>=30&&report.roomShifts>=2&&report.sampledFrames>0&&report.roomMeshesReused>=8);assert.equal(after.step,beforeStress.step);assert.deepEqual(after.locations,beforeStress.locations);assert.deepEqual(after.roomOrder,beforeStress.roomOrder);
 console.log('Synthetic 1-minute stress scenario:',JSON.stringify({walks:report.completedWalks,shifts:report.roomShifts,waves:report.waves,roomsBuilt:report.roomMeshesBuilt,roomsReused:report.roomMeshesReused,drawCalls:report.maxDrawCalls,triangles:report.maxTriangles,particles:report.maxParticles,halos:report.maxHalos,groundBuilds:report.groundMeshesBuilt,markerBuilds:report.markerMeshesBuilt}));
 document.getElementById('stress').onclick();advance(500);document.getElementById('stress').onclick();advance(16);assert.equal(inspect().stressReport.reason,'stopped');assert.deepEqual(inspect().locations,beforeStress.locations);

 const clickAction=action=>document.getElementById('adventureBody').onclick({target:{closest:()=>({dataset:{adventureAction:action}})}});
 document.getElementById('reset').onclick();advance(16);document.getElementById('adventure').onclick();
 assert.equal(inspect().adventure.phase,'menu');assert.equal(document.getElementById('adventurePanel').hidden,false);
 assert.equal(document.getElementById('shift').disabled,true);
 // Each room has a single scene mesh, updated only when visible challenge state changes.
 let peakSceneTriangles=0,peakSceneDraws=0;
 for(let k=0;k<5;k++){
  const seed=1729+k,practiceEngine=vm.runInNewContext(trialSource(),{structuredClone}),fixture=practiceEngine.make(rngFor(seed),'medium')[k];math.random=rngFor(seed);
  clickAction('trial:'+k);advance(30000);assert.equal(inspect().adventure.phase,'trial');assert.equal(inspect().adventure.trial,k);assert.equal(inspect().locations[0],k===4?d.hallId:'r'+k+':goal');assert.equal(inspect().challenge.kind,k);
  advance(k===3?3600:500);let snap=inspect();
  assert.equal(snap.challenge.mode,'split');assert.ok(snap.challenge.visible&&snap.challenge.drawCalls>0&&snap.challenge.triangles>0);
  if(k===1){assert.equal(snap.challenge.visibleMushrooms,30);const builds=snap.challenge.builds;for(let i=0;i<6;i++)advance(40);assert.equal(inspect().challenge.builds,builds,'memory reveal does not rebuild scene every frame');advance(6000);assert.equal(inspect().challenge.visibleMushrooms,0,'hidden mushrooms removed from 3D mesh');}
  if(k===2){
   // A real rotation animates the selected tile; complete the test-only generated puzzle through existing controls.
   clickAction('rotate:0');advance(60);assert.equal(inspect().challenge.rotating,true);advance(250);assert.equal(inspect().challenge.rotating,false);
   fixture.maze.rotations[0]=(fixture.maze.rotations[0]+1)%4;
   const builds=inspect().challenge.builds;for(let i=0;i<5;i++)advance(40);assert.equal(inspect().challenge.builds,builds);
   for(let i=0;i<fixture.maze.masks.length;i++)for(let n=fixture.maze.rotations[i];n!==fixture.maze.solution[i];n=(n+1)%4)clickAction('rotate:'+i);
   clickAction('release');advance(1000);assert.equal(inspect().adventure.result.ok,true);assert.ok(inspect().challenge.drawCalls>=3,'serpent follows validated route');assert.ok(inspect().adventure.progress[0].items.includes(2));
  }
  if(k===3){assert.equal(snap.challenge.visibleRune,true);advance(20000);assert.equal(inspect().challenge.visibleRune,false,'recall screen never displays hidden rune');}
  if(k===4){clickAction('ingredient:0');advance(350);assert.equal(inspect().challenge.chosenIngredients,1);clickAction('resetBrew');advance(40);assert.equal(inspect().challenge.chosenIngredients,0);}
  snap=inspect();peakSceneDraws=Math.max(peakSceneDraws,snap.challenge.drawCalls);peakSceneTriangles=Math.max(peakSceneTriangles,snap.challenge.triangles);
  assert.ok(snap.challenge.drawCalls<=16&&snap.renderStats.drawCalls<95&&snap.renderStats.triangles<150000&&snap.challenge.triangles<16000);
  if(k!==2){assert.ok(snap.adventure.trialReady);assert.match(document.getElementById('adventureBody').innerHTML,k===0?/advWord/:k===1?/garden-grid/:k===3?/rune-options/:/recipe-clues/);}
  const buildCount=snap.challenge.builds,loc=snap.locations.slice();document.getElementById('challengeToggle').onclick();advance(40);assert.equal(inspect().challenge.mode,'controls');assert.equal(inspect().challenge.drawCalls,0);document.getElementById('challengeToggle').onclick();advance(40);assert.equal(inspect().challenge.mode,'split');assert.equal(inspect().challenge.builds,buildCount,'control view toggle retains scene mesh');assert.deepEqual(inspect().locations,loc);clickAction('menu');advance(40);assert.equal(inspect().challenge.kind,null);assert.equal(inspect().challenge.drawCalls,0);
 }
 clickAction('spells');assert.equal(inspect().adventure.phase,'spells');clickAction('spell:insight');advance(30000);assert.equal(inspect().adventure.phase,'weave');assert.match(document.getElementById('adventureBody').innerHTML,/weavePad/);
 advance(40);assert.equal(inspect().challenge.orbs,4);const weaveBuilds=inspect().challenge.builds,pad=document.getElementById('weavePad'),point=(x,y)=>({pointerId:1,clientX:x,clientY:y,preventDefault(){}});
 pad.onpointerdown(point(100,100));advance(20);pad.onpointermove(point(115,110));advance(50);pad.onpointermove(point(130,120));advance(50);assert.ok(inspect().challenge.trailSegments>0);assert.equal(inspect().challenge.builds,weaveBuilds,'live wand stroke does not rebuild orb mesh');advance(1700);assert.equal(inspect().challenge.trailSegments,0,'learned trace expires in 3D as in the controller');pad.onpointercancel();clickAction('spells');clickAction('menu');
 console.log('Challenge scene peak extra batches/triangles:',peakSceneDraws,peakSceneTriangles);
 clickAction('roll');advance(900);assert.equal(inspect().adventure.effect,'roll');advance(2000);assert.equal(inspect().adventure.phase,'rollResult');clickAction('rollWalk');advance(30000);assert.equal(inspect().adventure.phase,'menu');
 clickAction('portal');advance(30000);assert.equal(inspect().adventure.phase,'portal');const from=inspect().locations[0],dest=d.layouts.courtyard.states[0].nodes.find(n=>n.floo&&n.id!==from).id;clickAction('teleport:'+dest);advance(1200);assert.equal(inspect().locations[0],dest);advance(1500);assert.equal(inspect().adventure.phase,'menu');
 clickAction('ceremony');advance(30000);assert.equal(inspect().adventure.effect,'ceremony');advance(4000);assert.equal(inspect().adventure.phase,'menu');
 document.getElementById('adventureClose').onclick();advance(16);assert.equal(inspect().adventure.phase,null);assert.equal(document.getElementById('adventurePanel').hidden,true);assert.ok(!document.getElementById('shift').disabled);
});
test('All five practice trials use production generators and validators at every difficulty without exposing the production word bank',()=>{
 const T=vm.runInNewContext(trialSource(),{structuredClone});
 for(const d of ['easy','medium','hard']){
  assert.ok(T.bank[d].length>=12);assert.ok(T.bank[d].every(w=>!E.trialTools.bank[d].includes(w)));
  let seed=42;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let j=0;j<4;j++){
   const all=T.make(rng,d);
   for(let k=0;k<5;k++){
    const z=all[k];T.start(z,k,d,1000,350,false,false,rng);const now=z.clock.readyAt+1;
    assert.equal(T.view(z,k,d,now,false,null).ready,true);
    let result;
    if(k===0){assert.equal(T.action(z,k,{type:'guess',word:'?'},now),null);result=T.action(z,k,{type:'guess',word:z.answer},now);}
    if(k===1){const slot=z.garden.indexOf(z.answer);assert.equal(T.action(z,k,{type:'pick',slot},now-5000),null);result=T.action(z,k,{type:'pick',slot},now);}
    if(k===2){for(let i=0;i<z.maze.masks.length;i++){for(let n=0;n<4&&z.maze.rotations[i]!==z.maze.solution[i];n++)assert.ok(T.action(z,k,{type:'rotate',id:i},now)?.draft);}result=T.action(z,k,{type:'release'},now);}
    if(k===3){const sequence=z.answer.map((rune,i)=>({rune,colour:z.colours?.[i]??null}));assert.equal(T.action(z,k,{type:'recall',sequence},now-2000),null);result=T.action(z,k,{type:'recall',sequence},now);}
    if(k===4){assert.equal(T.action(z,k,{type:'brew',id:z.action},now),null);for(const id of z.answer)assert.ok(T.action(z,k,{type:'ingredient',id},now)?.draft);result=T.action(z,k,{type:'brew',id:z.action},now);}
    assert.equal(result?.ok,true,'valid practice solution accepted without printing answers');
   }
  }
  for(const mode of ['learn','master']){const w=T.weaveLayout(rng,mode),points=T.weaveSolution(w);assert.equal(w.targets.length,mode==='learn'?4:7);assert.ok(T.weaveCheck(w,points).ok);assert.equal(T.weaveCheck(w,points.slice(0,2)).ok,false);}
 }
});
