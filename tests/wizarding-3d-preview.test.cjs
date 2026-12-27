'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const E=require('../games/wizarding/wizarding-engine');
const {buildPreview,renderPreview}=require('../games/wizarding/wizarding-3d-preview.cjs');
test('3D preview contains both true engine graphs and five engine-generated shifts, without hidden routes',()=>{
 const d=buildPreview();
 assert.deepEqual(d.slots,E.slots);assert.deepEqual(Object.keys(d.layouts),E.layoutModes);
 for(const [mode,l] of Object.entries(d.layouts)){
  assert.equal(l.states.length,6);assert.equal(l.starts.length,4);
  for(let i=0;i<l.states.length;i++){
   const s=l.states[i],nodes=new Map(s.nodes.map(n=>[n.id,n])),full=E.board(s.order.map(r=>[r]),[],mode);
   assert.equal(nodes.size,Object.values(full).filter(n=>!n.hidden).length);
   for(const n of s.nodes){const original=full[n.id];assert.ok(original&&!original.hidden);assert.equal(n.x,original.x);assert.equal(n.y,original.y);assert.equal(n.room,original.room);assert.deepEqual(n.local,original.local);assert.deepEqual(n.links,original.links.filter(id=>!full[id].hidden));assert.ok(n.links.every(id=>nodes.has(id)));}
   assert.ok(l.starts.every(id=>nodes.has(id)),'stable token IDs survive shifts');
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
  uniformMatrix4fv:(_,__,values)=>assert.ok(values.every(Number.isFinite)),
  uniform3fv:(_,values)=>assert.ok(values.every(Number.isFinite)),
  drawArrays:()=>{draws++;}
 },{get:(o,k)=>o[k]??(()=>{})});
 function el(){return {style:{setProperty(){}},classList:{add(){}},dataset:{},clientWidth:1280,clientHeight:600,width:1,height:1,
  append(){},addEventListener(){},setAttribute(){},getContext:()=>gl};}
 const document={getElementById(k){if(!els.has(k))els.set(k,el());return els.get(k);},createElement:el,createTextNode:t=>t};
 document.getElementById('castle-data').textContent=json;
 const window={},context={document,window,console,performance:{now:()=>now},devicePixelRatio:1,ResizeObserver:class{observe(){}},requestAnimationFrame:fn=>{frames.set(++id,fn);return id;}};
 const advance=(ms=0)=>{now+=ms;const work=[...frames.values()];frames.clear();for(const fn of work)fn(now);};
 vm.runInNewContext(js,context);advance(16);assert.ok(meshes>=18&&draws>=18);
 const inspect=()=>window.PAPBWizard3D.inspect(),initial=inspect();
 document.getElementById('shift').onclick();advance(500);assert.equal(inspect().shifting,true);
 advance(2500);assert.equal(inspect().step,1);assert.equal(inspect().locations[0],initial.locations[0]);assert.notDeepEqual(inspect().selectedPosition,initial.selectedPosition);
 document.getElementById('walk').onclick();assert.equal(inspect().walking,true);advance(20000);assert.equal(inspect().walking,false);assert.notEqual(inspect().locations[0],initial.locations[0]);
 document.getElementById('layout').onchange({target:{value:'rings'}});advance(16);assert.equal(inspect().points,299);
});
