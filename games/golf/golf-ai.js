'use strict';
// Park Golf helpers for bots and the hole audit: a walking-distance field to the cup and a
// sampling shot picker. Bots use the same physics as players, so a bot shot is always fair.
(function(root,factory){const api=factory(typeof require==='function'?require('./golf-physics.js'):root.ParkGolfPhysics);if(typeof module==='object'&&module.exports)module.exports=api;else root.ParkGolfAI=api;})(typeof self!=='undefined'?self:this,function(G){
  const CELL=10,W=160,H=90;
  function distanceField(course){
    const walk=new Uint8Array(W*H),dist=new Float64Array(W*H).fill(Infinity);
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=i*CELL+5,y=j*CELL+5;
      if(!course.bounds.some(p=>G.pointInPoly(x,y,p)))continue;
      if(course.solids.some(s=>G.pointInPoly(x,y,s.poly)))continue;
      if(course.zones.some(z=>z.kind==='water'&&G.inShape(x,y,z)))continue;walk[j*W+i]=1}
    const cell=(x,y)=>Math.max(0,Math.min(H-1,Math.floor(y/CELL)))*W+Math.max(0,Math.min(W-1,Math.floor(x/CELL)));
    const links={};for(const tp of course.teleports){const a=cell(tp.out[0],tp.out[1]),b=cell(tp.in[0],tp.in[1]);(links[a]=links[a]||[]).push(b)}
    // Dijkstra with a simple binary heap
    const heap=[];const push=(d,c)=>{heap.push([d,c]);let k=heap.length-1;while(k){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}};
    const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===k)break;[heap[m],heap[k]]=[heap[k],heap[m]];k=m}}return top};
    const start=cell(course.cup.x,course.cup.y);dist[start]=0;push(0,start);
    const nb=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
    while(heap.length){const[d,c]=pop();if(d>dist[c])continue;const i=c%W,j=(c-i)/W;
      for(const[di,dj,w]of nb){const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=W||nj>=H)continue;const n=nj*W+ni;if(!walk[n])continue;const nd=d+w*CELL;if(nd<dist[n]){dist[n]=nd;push(nd,n)}}
      for(const n of links[c]||[]){if(d+20<dist[n]){dist[n]=d+20;push(d+20,n)}}}
    return {dist,at:(x,y)=>dist[cell(x,y)]};
  }

  // Try a fan of shots and keep the best few landing spots (by walking distance to the cup).
  function bestShots(course,field,ball,opts={}){
    const angles=opts.angles||180,powers=opts.powers||[.06,.09,.12,.18,.25,.32,.4,.5,.6,.72,.86,1],keep=opts.keep||5,state={clock:opts.clock||0,balls:[ball],items:opts.items||[]};
    const out=[];
    for(let a=0;a<angles;a++){const angle=a/angles*Math.PI*2;for(const power of powers){
      const r=G.simulateVolley(course,state,[{id:ball.id,angle,power}],{record:false,maxTime:12,seed:opts.seed||7});const res=r.results[0];
      if(res.water)continue;const score=res.holed?-1:field.at(res.x,res.y);if(!Number.isFinite(score))continue;
      out.push({angle,power,x:res.x,y:res.y,holed:res.holed,score,clockEnd:r.clockEnd})}}
    out.sort((a,b)=>a.score-b.score);
    const picked=[];for(const s of out){if(picked.length>=keep)break;if(s.holed){picked.push(s);continue}if(picked.every(p=>Math.hypot(p.x-s.x,p.y-s.y)>40))picked.push(s)}
    return {picked,tried:angles*powers.length,holedCount:out.filter(s=>s.holed).length};
  }

  // Bot: choose a shot with skill 0..1 (aim and power noise). Deterministic with a seed.
  function botShot(course,field,ball,skill,seed,clock){
    const {picked}=bestShots(course,field,ball,{angles:120,keep:3,seed,clock});const rnd=G.rng(seed);
    const best=picked[0]||{angle:0,power:.5};const noise=(1-skill);
    return {id:ball.id,angle:best.angle+(rnd()-.5)*.22*noise,power:Math.max(.1,Math.min(1,best.power*(1+(rnd()-.5)*.3*noise)))};
  }
  return {distanceField,bestShots,botShot};
});
