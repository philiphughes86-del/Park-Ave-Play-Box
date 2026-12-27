'use strict';
const fs = require('node:fs');
const path = require('node:path');
const E = require('./wizarding-engine');

function seeded(seed) { return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; }
function snapshot(g) {
  // This is a synthetic development board, never a live match or its private routes.
  // Keep hidden shortcuts out of the visual model entirely.
  const visible = Object.values(g.nodes).filter(n => !n.hidden);
  const ids = new Set(visible.map(n => n.id));
  return {
    order: g.order.map(a => a[0]),
    moved: (g.event?.type === 'shift' ? g.event.moved : []) || [],
    nodes: visible.map(n => ({
      id: n.id, x: n.x, y: n.y, type: n.type, links: n.links.filter(id => ids.has(id)),
      ...(n.room !== undefined ? { room: n.room, local: n.local } : {}),
      ...(n.bean ? { bean: true } : {}), ...(n.floo ? { floo: true } : {}),
      ...(n.hallDoor ? { hallDoor: true } : {})
    }))
  };
}
const PRACTICE_WORDS={easy:'INKY BEEP NOOK TILT VIAL CALF JOLT CUSP TUFT JAZZ PEEK PUCK GASP RIFT SIFT GLUM BUNK PUMA',medium:'PLAIT PREEN FIZZY FUDGE BRISK LUCID GLINT BERRY CRISP PIVOT CUBIC VIVID BLURT CLOUT FLAKY PULPY KNELT',hard:'TINKLE BUMBLE TANGLE TWIRLY WOBBLE TENDON DIMPLE RACKET JIGGLE TICKLE JOSTLE TUSSLE FUMBLE MUDDLE'};
function trialSource(){
 const original=fs.readFileSync(path.join(__dirname,'wizarding-trials.js'),'utf8'),pattern=/const bank=\{[\s\S]*?\};(?=\s*for\(const d of Object.keys\(bank\)\))/;
 if(!pattern.test(original))throw Error('Cannot isolate practice word bank');
 for(const [d,words] of Object.entries(PRACTICE_WORDS))if(words.split(' ').some(w=>E.trialTools.bank[d].includes(w)))throw Error('Practice words must not overlap playable word bank');
 const source=original.replace(pattern,'const bank='+JSON.stringify(PRACTICE_WORDS)+';');
 return '(function(){const module={exports:{}};\n'+source+'\nreturn module.exports;})()';
}
function rollSamples(){
 return E.H.map((h,house)=>{const g=E.create([{name:h.name,house},{name:'Practice guest',house:(house+1)%4}],seeded(734+house),{boardLayout:'courtyard'}),p=g.players[0],out={};
 for(const room of [false,true])for(const mode of ['basic','learn10','learn8','master']){
 const die=mode==='basic'||mode==='learn8'?8:10;out[(room?'room':'corridor')+'-'+mode]=Array.from({length:die},(_,i)=>{p.loc=room?'r'+house+':goal':'c:6,14';p.spells=mode==='basic'?[]:['mastery'];p.mastered=mode==='master'?['mastery']:[];p.wandD10=mode!=='learn8';g.phase='roll';if(!E.roll(g,i+1))throw Error('Practice roll fixture failed');return g.event.breakdown;});}return out;});
}
function buildPreview() {
  const layouts = {};
  for (const mode of E.layoutModes) {
    const g = E.create([{name:'Embercrest',house:0},{name:'Goldbriar',house:1},{name:'Thornscale',house:2},{name:'Moonmere',house:3}], seeded(2726), {boardLayout:mode,shiftMode:'full'});
    const states = [snapshot(g)];
    for (let i = 0; i < 5; i++) { E.shift(g); states.push(snapshot(g)); }
    // One token starts inside a classroom shifted by the first engine-generated event.
    const occupiedRoom = states[1].moved[0] ?? 4;
    const starts = [
      'r' + occupiedRoom + ':goal',
      states[0].nodes.find(n => n.type === 'corridor' && n.x === 6 && n.y === 14)?.id || E.hallId,
      'gate:2', E.hallId
    ];
    // A scenic, strictly decorative patrol uses the existing connected outer-ring corridors.
    const patrol = [];
    for (let x=6; x<=22; x++) patrol.push('c:'+x+',6');
    for (let y=7; y<=22; y++) patrol.push('c:22,'+y);
    for (let x=21; x>=6; x--) patrol.push('c:'+x+',22');
    for (let y=21; y>=7; y--) patrol.push('c:6,'+y);
    const nodes=new Map(states[0].nodes.map(n=>[n.id,n]));
    if(!patrol.every((id,i)=>nodes.get(id)?.type==='corridor'&&nodes.get(id).links.includes(patrol[(i+1)%patrol.length]))) throw Error('Preview patrol must follow connected corridors');
    layouts[mode] = {states, starts, patrol};
  }
  return {
    version: '0.7', hallId: E.hallId,rollSamples:rollSamples(),trialNames:E.trialTools.names,spells:Object.fromEntries(E.rooms.filter(r=>r.pool).map(r=>{const id=r.pool[0],s=E.spells[id];return [id,{name:s.name,learned:s.learned,mastered:s.mastered,room:r.id}]})),
    rooms: E.rooms.map(({id,name,colour,house,teacher,pool}) => ({id,name,colour,...(pool?{spell:pool[0]}:{}),...(house!==undefined?{house}:{}),...(teacher?{teacher}:{})})),
    houses: E.H.map(({name,colour,item,icon},id) => ({id,name,colour,item,icon})),
    slots: E.slots.map(({rect,approach}) => ({rect,approach})), layouts
  };
}
function renderPreview() {
  return fs.readFileSync(path.join(__dirname,'wizarding-3d-preview.html'),'utf8')
    .replace('/* CASTLE_DATA */', () => JSON.stringify(buildPreview()).replace(/</g,'\\u003c'))
    .replace('/* ADVENTURE_CODE */',()=>fs.readFileSync(path.join(__dirname,'wizarding-3d-adventure.js'),'utf8').replace('/* TRIAL_ENGINE */ null',()=>trialSource()))
    .replace('/* CHALLENGE_CODE */',()=>fs.readFileSync(path.join(__dirname,'wizarding-3d-challenges.js'),'utf8'));
}
module.exports = {buildPreview, renderPreview, trialSource};
