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
    version: '0.5', hallId: E.hallId,
    rooms: E.rooms.map(({id,name,colour,house,teacher}) => ({id,name,colour,...(house!==undefined?{house}:{}),...(teacher?{teacher}:{})})),
    houses: E.H.map(({name,colour},id) => ({id,name,colour})),
    slots: E.slots.map(({rect,approach}) => ({rect,approach})), layouts
  };
}
function renderPreview() {
  return fs.readFileSync(path.join(__dirname,'wizarding-3d-preview.html'),'utf8')
    .replace('/* CASTLE_DATA */', () => JSON.stringify(buildPreview()).replace(/</g,'\\u003c'));
}
module.exports = {buildPreview, renderPreview};
