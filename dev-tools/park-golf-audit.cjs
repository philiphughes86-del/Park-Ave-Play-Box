'use strict';
// Park Golf hole audit: proves every hole can be holed in par or better with the real physics,
// reports hole-in-one chances, how many random shots end in water, and simulation speed.
// Usage: node dev-tools/park-golf-audit.cjs [holeId ...]
const G=require('../games/golf/golf-physics.js'),C=require('../games/golf/golf-courses.js'),AI=require('../games/golf/golf-ai.js');
const only=process.argv.slice(2);
const rows=[];
for(const hole of C.allHoles()){
  if(only.length&&!only.includes(hole.id))continue;
  const course=G.compileHole(hole),field=AI.distanceField(course);
  // movers must either touch a wall or leave room for the biggest ball (no squeeze traps)
  const segD=(s,x,y)=>{const ex=s.bx-s.ax,ey=s.by-s.ay,l2=ex*ex+ey*ey;let t=l2?((x-s.ax)*ex+(y-s.ay)*ey)/l2:0;t=t<0?0:t>1?1:t;return Math.hypot(x-s.ax-ex*t,y-s.ay-ey*t)};
  let squeeze=0;for(const m of course.movers){if(m.kind==='rotor'){const tip=m.len+m.width/2;for(const b of course.segments){const d=segD(b,m.x,m.y)-tip;if(!(d>1&&d<40))continue;
      // ignore the far side of a wall: a point just in front of it (towards the rotor) is inside a solid
      const ex=b.bx-b.ax,ey=b.by-b.ay,l2=ex*ex+ey*ey;let t=l2?((m.x-b.ax)*ex+(m.y-b.ay)*ey)/l2:0;t=t<0?0:t>1?1:t;const px=b.ax+ex*t,py=b.ay+ey*t,dl=Math.hypot(m.x-px,m.y-py)||1;
      const qx=px+(m.x-px)/dl*2,qy=py+(m.y-py)/dl*2;if(course.solids.some(s=>G.pointInPoly(qx,qy,s.poly)))continue;squeeze++}continue}for(let k=0;k<=40;k++){const ms=G.moverSegments(m,m.kind==='rotor'?k/40*Math.PI*2/m.speed:k/40*m.period);
    for(const a of ms.segs)for(const b of course.segments){const d=Math.min(segD(b,a.ax,a.ay),segD(b,a.bx,a.by),segD(a,b.ax,b.ay),segD(a,b.bx,b.by))-(a.r||0);if(d>1&&d<40)squeeze++}}}
  const t0=Date.now();let sims=0;
  const tee=G.teeSlots(hole,1)[0];
  const teeDist=field.at(tee.x,tee.y);
  // beam search over strokes
  let beam=[{x:tee.x,y:tee.y,clock:0,path:[]}],solved=null,aces=0;
  for(let stroke=1;stroke<=hole.par+1&&!solved;stroke++){
    const next=[];
    for(const node of beam){
      const r=AI.bestShots(course,field,{id:'a',x:node.x,y:node.y},{clock:node.clock,keep:4,angles:stroke===1?240:160});sims+=r.tried;
      if(stroke===1)aces=r.holedCount;
      for(const s of r.picked){const path=node.path.concat([{angle:+s.angle.toFixed(3),power:s.power}]);if(s.holed){solved=solved||{strokes:stroke,path};}next.push({x:s.x,y:s.y,clock:s.clockEnd,score:s.score,path})}
    }
    next.sort((a,b)=>a.score-b.score);beam=next.filter((n,i,arr)=>arr.findIndex(m=>Math.hypot(m.x-n.x,m.y-n.y)<40)===i).slice(0,5);
  }
  // random-shot robustness: 300 random shots from the tee, none may escape or run the full timer
  const rnd=G.rng(G.hashSeed(hole.id));let water=0,capped=0,maxDur=0;
  for(let i=0;i<300;i++){const r=G.simulateVolley(course,{clock:rnd()*20,balls:[{id:'a',x:tee.x,y:tee.y}]},[{id:'a',angle:rnd()*Math.PI*2,power:rnd()}],{record:false});sims++;if(r.results[0].water)water++;if(r.capped)capped++;maxDur=Math.max(maxDur,r.duration)}
  const ms=Date.now()-t0;
  rows.push({hole:hole.id,name:hole.name,par:hole.par,best:solved?solved.strokes:'>'+(hole.par+1),aceShots:aces,water300:water,capped300:capped,longestVolley:maxDur.toFixed(1)+'s',squeeze,sims,msPerSim:(ms/sims).toFixed(2),path:solved?JSON.stringify(solved.path):''});
  console.log(`${hole.id.padEnd(12)} par ${hole.par}  best ${String(rows.at(-1).best).padEnd(3)} aces ${String(aces).padEnd(4)} water ${String(water).padEnd(3)} capped ${capped} squeeze ${squeeze}  longest ${rows.at(-1).longestVolley}  ${rows.at(-1).msPerSim} ms/sim`);
}
if(process.env.GOLF_AUDIT_JSON)require('fs').writeFileSync(process.env.GOLF_AUDIT_JSON,JSON.stringify(rows,null,1));
const bad=rows.filter(r=>typeof r.best!=='number'||r.best>r.par||r.capped300>0||r.squeeze>0);
if(bad.length){console.log('\nHoles needing work: '+bad.map(r=>r.hole).join(', '));process.exitCode=1}else console.log('\nAll holes holeable in par or better; no shot ran out the timer.');
