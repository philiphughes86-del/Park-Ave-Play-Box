'use strict';
// Park Golf physics engine (prototype 0.1).
// Top-down 2D mini golf with a little height (z) for ramps and jumps.
// Pure functions of the hole data, the ball state and the shots, so the server can
// simulate a whole volley the moment the last shot is locked in, then send the TV a
// compact keyframe recording to play back at 60 fps. No DOM, no timers, no Math.random.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ParkGolfPhysics=api;})(typeof self!=='undefined'?self:this,function(){

  // ---- tuning (world units are 1600 x 900 per hole, about 1 unit = 1 TV pixel at 1080p) ----
  const DT=1/240;                 // fixed physics step
  const MAX_SPEED=1300;           // full-power shot, units per second
  const BALL_R=9, CUP_R=15;
  const CAPTURE_SPEED=470;        // faster than this over the cup lips out
  const WALL_E=.72, BALL_E=.9;    // restitution
  const LINEAR_DAMP=.12;          // gentle air/grass drag on top of rolling friction
  const STOP_SPEED=7;
  const powerMultiplier=mods=>Math.max(0,Math.min(2,mods?.powerMul||1));
  function launchSpeed(power,mods){return Math.pow(Math.max(0,Math.min(1,power)),.8)*MAX_SPEED*powerMultiplier(mods)}
  // Estimate unobstructed travel on the current surface, using the same drag as the simulation.
  function previewDistance(course,ball,power,clock=0){
    const p=ballProps(ball.mods),s=surfaceAt(course,ball.x,ball.y,clock),v=launchSpeed(power,ball.mods),d=s.decel*p.fr;
    if(v<=STOP_SPEED)return 0;
    const dist=u=>u/LINEAR_DAMP-d/(LINEAR_DAMP*LINEAR_DAMP)*Math.log1p(LINEAR_DAMP*u/d);
    return Math.max(0,dist(v)-dist(STOP_SPEED));
  }
  // Preserve angle relative to the tube's entrance axis, rotating into its exit direction.
  function tunnelVelocity(tp,vx,vy){
    const enter=tp.inDir||[1,0],out=tp.out.slice(2),a=Math.atan2(out[1],out[0])-Math.atan2(enter[1],enter[0]);
    const speed=Math.hypot(vx,vy),scale=Math.max(260,speed*.9)/(speed||1);
    if(speed<1)return [out[0]*260,out[1]*260];
    return [(vx*Math.cos(a)-vy*Math.sin(a))*scale,(vx*Math.sin(a)+vy*Math.cos(a))*scale];
  }
  const GRAVITY_Z=1500;           // for ramps
  const SURFACES={
    fairway:{decel:520}, snow:{decel:640}, kerb:{decel:560},
    sand:{decel:1850}, mud:{decel:1150}, ice:{decel:135}
  };

  // ---- pranks: physics modifiers. Names/art per theme live in golf-courses.js ----
  const PRANKS={
    cube:     {target:'rival', volleys:2, mods:{shape:'cube',frictionMul:2.1,restitutionMul:.6,captureMul:.75}},
    bigBall:  {target:'rival', volleys:2, mods:{radiusMul:1.9,massMul:3.4,captureMul:.55}},
    // Tiny ball also bounces harder and is harder to sink, so it matters in Together mode too, where balls pass through each other.
    tinyBall: {target:'rival', volleys:2, mods:{radiusMul:.6,massMul:.25,restitutionMul:1.25,captureMul:.75}},
    // 'all' hits every rival still playing the hole (Phil, 21 December); 'rival' hits one chosen player
    iceBall:  {target:'all',   volleys:1, mods:{frictionMul:.3}},
    glueBall: {target:'rival', volleys:1, mods:{frictionMul:2.6}},
    wonky:    {target:'rival', volleys:1, mods:{wobble:1}},
    shrinkCup:{target:'rival', volleys:2, mods:{cupMul:.6}},
    reverse:  {target:'all',   volleys:1, mods:{}, phoneOnly:'mirrorAim'},
    fog:      {target:'all',   volleys:1, mods:{}, phoneOnly:'hideCourse'},
    barrier:  {target:'place', volleys:3, item:{kind:'barrier',len:90,width:12}},
    puddle:   {target:'place', volleys:3, item:{kind:'puddle',r:34}},
    power:    {target:'self',  volleys:1, mods:{powerMul:2}},
    freeShot: {target:'self',  volleys:1, mods:{}, rule:'freeShot'},
    noPenalty:{target:'self',  volleys:3, mods:{}, rule:'noPenalty'},
    bigCup:   {target:'self',  volleys:2, mods:{cupMul:1.6,captureMul:1.25}},
    // Ghost passes through balls, bumpers, moving obstacles and dropped walls, but not the edges of the course.
    ghost:    {target:'self',  volleys:1, mods:{ghost:true}},
    magnet:   {target:'self',  volleys:1, mods:{magnet:1}},
    bouncy:   {target:'self',  volleys:1, mods:{restitutionMul:1.32}},
    shield:   {target:'self',  volleys:2, mods:{shield:true}},
    shockwave:{target:'all',   volleys:0, instant:'shockwave'}
  };

  function rng(seed){let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
  function hashSeed(...parts){let h=2166136261;for(const p of parts.join('|'))h=Math.imul(h^p.charCodeAt(0),16777619);return h>>>0}

  // ---- geometry helpers ----
  const rectPoly=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  function shapePoly(s){if(s.rect)return rectPoly(...s.rect);if(s.poly)return s.poly;return null}
  function pointInPoly(x,y,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>y)!==(yj>y))&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside}return inside}
  function inShape(x,y,s){if(s.circle){const[cx,cy,r]=s.circle;return(x-cx)**2+(y-cy)**2<=r*r}return pointInPoly(x,y,shapePoly(s))}
  function polySegments(poly,extra){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];out.push({ax:a[0],ay:a[1],bx:b[0],by:b[1],r:0,...extra})}return out}
  function ellipsePoly(cx,cy,rx,ry,n=40){const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p.push([+(cx+Math.cos(a)*rx).toFixed(2),+(cy+Math.sin(a)*ry).toFixed(2)])}return p}

  // ---- compile hole data into collision primitives ----
  function compileHole(hole){
    const bounds=hole.bounds.map(shapePoly);
    const solids=(hole.solids||[]).map(s=>({poly:shapePoly(s),low:!!s.low,bounce:s.bounce||WALL_E,kind:s.kind||'wall'}));
    const segments=[];
    for(const p of bounds)segments.push(...polySegments(p,{bounce:hole.wallBounce||WALL_E,low:false}));
    for(const s of solids)segments.push(...polySegments(s.poly,{bounce:s.bounce,low:s.low}));
    for(const w of hole.rails||[])segments.push({ax:w[0],ay:w[1],bx:w[2],by:w[3],r:w[4]||6,bounce:w[5]||WALL_E,low:false});
    const bumpers=(hole.bumpers||[]).map(b=>({x:b.x,y:b.y,r:b.r,bounce:b.bounce||1.15,kind:b.kind||'bumper'}));
    return {id:hole.id,bounds,solids,segments,bumpers,zones:hole.zones||[],movers:hole.movers||[],
      teleports:hole.teleports||[],ramps:hole.ramps||[],boxes:hole.boxes||[],cup:hole.cup,tees:hole.tees||hole.tee,par:hole.par};
  }

  // tee slots: up to 8 balls side by side across the tee line
  function teeSlots(hole,count){const t=hole.tee;const n=Math.max(1,count);const [dx,dy]=t.dir||[1,0];const px=-dy,py=dx,gap=24;const out=[];for(let i=0;i<n;i++){const o=(i-(n-1)/2)*gap;out.push({x:t.x+px*o,y:t.y+py*o})}return out}

  // ---- moving obstacles are pure functions of the world clock ----
  function sliderAt(m,t){const k=.5-.5*Math.cos(2*Math.PI*t/m.period+(m.phase||0));const dk=Math.PI/m.period*Math.sin(2*Math.PI*t/m.period+(m.phase||0));
    const x=m.from[0]+(m.to[0]-m.from[0])*k,y=m.from[1]+(m.to[1]-m.from[1])*k;return{x,y,vx:(m.to[0]-m.from[0])*dk,vy:(m.to[1]-m.from[1])*dk}}
  function moverSegments(m,t){
    if(m.kind==='slider'){const c=sliderAt(m,t);const[w,h]=m.size;return{segs:polySegments(rectPoly(c.x-w/2,c.y-h/2,w,h),{bounce:m.bounce||WALL_E}),vel:()=>[c.vx,c.vy]}}
    if(m.kind==='rotor'){const ang=(m.phase||0)+m.speed*t;const segs=[];for(let k=0;k<m.arms;k++){const a=ang+k*2*Math.PI/m.arms;segs.push({ax:m.x,ay:m.y,bx:m.x+Math.cos(a)*m.len,by:m.y+Math.sin(a)*m.len,r:m.width/2,bounce:m.bounce||.8})}
      return{segs,vel:(px,py)=>[-(py-m.y)*m.speed,(px-m.x)*m.speed]}}
    return{segs:[],vel:()=>[0,0]};
  }
  function inMoverSweep(m,x,y,r){
    if(m.kind==='rotor')return Math.hypot(x-m.x,y-m.y)<m.len+m.width/2+r;
    if(m.kind==='slider'){const[w,h]=m.size;const x0=Math.min(m.from[0],m.to[0])-w/2-r,x1=Math.max(m.from[0],m.to[0])+w/2+r,y0=Math.min(m.from[1],m.to[1])-h/2-r,y1=Math.max(m.from[1],m.to[1])+h/2+r;return x>x0&&x<x1&&y>y0&&y<y1}
    return false;
  }

  function clearOfMovers(course,b){
    for(const m of course.movers){if(!inMoverSweep(m,b.x,b.y,b.p.r))continue;const cands=[];
      if(m.kind==='rotor'){const d=Math.hypot(b.x-m.x,b.y-m.y)||1,R=m.len+m.width/2+b.p.r+3;for(let k=0;k<16;k++){const a=Math.atan2(b.y-m.y,b.x-m.x)+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/8;cands.push([m.x+Math.cos(a)*R,m.y+Math.sin(a)*R])}void d}
      else{const[w,h]=m.size,pad=b.p.r+3,x0=Math.min(m.from[0],m.to[0])-w/2-pad,x1=Math.max(m.from[0],m.to[0])+w/2+pad,y0=Math.min(m.from[1],m.to[1])-h/2-pad,y1=Math.max(m.from[1],m.to[1])+h/2+pad;
        cands.push([x0,b.y],[x1,b.y],[b.x,y0],[b.x,y1]);cands.sort((p,q)=>Math.hypot(p[0]-b.x,p[1]-b.y)-Math.hypot(q[0]-b.x,q[1]-b.y))}
      for(const[x,y]of cands){if(!outOfPlay(course,x,y)&&!course.segments.some(s=>segDist(s,x,y)<b.p.r+(s.r||0))){b.x=x;b.y=y;break}}}
  }
  function segDist(s,x,y){const ex=s.bx-s.ax,ey=s.by-s.ay,l2=ex*ex+ey*ey;let t=l2?((x-s.ax)*ex+(y-s.ay)*ey)/l2:0;t=t<0?0:t>1?1:t;return Math.hypot(x-s.ax-ex*t,y-s.ay-ey*t)}

  // ---- ball modifiers ----
  function ballProps(mods={}){return{r:BALL_R*(mods.radiusMul||1),mass:(mods.radiusMul||1)**2*(mods.massMul||1),fr:mods.frictionMul||1,e:mods.restitutionMul||1,cap:mods.captureMul||1,cup:mods.cupMul||1,
    ghost:!!mods.ghost,cube:mods.shape==='cube',wobble:mods.wobble||0,magnet:mods.magnet||0}}

  // Timed theme elements, pure functions of the world clock like the movers:
  // sprinkler (Stadium Field) — a rotating jet that shoves balls outwards;
  // lights (Grand Prix) — a pit-exit boost that only works on green;
  // gust (Winter Wonderland) — wind that builds and dies away.
  function zoneForce(z,x,y,tc){
    if(z.kind==='sprinkler'){const[cx,cy]=z.circle,a=tc*(z.speed||1.6),dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy)||1;let da=Math.atan2(dy,dx)-a;da=Math.atan2(Math.sin(da),Math.cos(da));return Math.abs(da)<(z.spread||.7)?[dx/d*(z.force||1100),dy/d*(z.force||1100)]:[0,0]}
    if(z.kind==='lights')return lightsOn(z,tc)?z.force:[0,0];
    if(z.kind==='gust'){const k=Math.sin(Math.PI*tc/(z.period||3))**2;return[z.force[0]*k,z.force[1]*k]}
    return[0,0]}
  function lightsOn(z,tc){const p=z.period||4;return((tc%p)+p)%p<p*(z.on??.5)}
  function surfaceAt(course,x,y,tc){let surf=course.surface||'fairway',ax=0,ay=0,sx=0,sy=0,water=false;
    for(const z of course.zones){if(!inShape(x,y,z))continue;
      if(z.kind==='water')water=true;
      else if(z.kind==='slope'||z.kind==='boost'){ax+=z.force[0];ay+=z.force[1];sx+=z.force[0];sy+=z.force[1]}
      else if(z.kind==='sprinkler'||z.kind==='lights'||z.kind==='gust'){if(tc!=null){const f=zoneForce(z,x,y,tc);ax+=f[0];ay+=f[1]}}
      else if(SURFACES[z.kind])surf=z.kind}
    // sx/sy: only the steady forces, which decide whether a ball can come to rest
    return{decel:SURFACES[surf].decel,surf,ax,ay,sx,sy,water}}

  function outOfPlay(course,x,y){if(!course.bounds.some(p=>pointInPoly(x,y,p)))return true;return course.solids.some(s=>!s.low&&pointInPoly(x,y,s.poly))}

  function collideSeg(b,s,mv){
    const ex=s.bx-s.ax,ey=s.by-s.ay,l2=ex*ex+ey*ey;let t=l2?((b.x-s.ax)*ex+(b.y-s.ay)*ey)/l2:0;t=t<0?0:t>1?1:t;
    const px=s.ax+ex*t,py=s.ay+ey*t;let dx=b.x-px,dy=b.y-py;const R=b.p.r+(s.r||0);const d2=dx*dx+dy*dy;if(d2>=R*R)return 0;
    let d=Math.sqrt(d2);if(d<1e-6){dx=-ey;dy=ex;d=Math.hypot(dx,dy)||1}
    const nx=dx/d,ny=dy/d;b.x+=nx*(R-Math.min(d,R));b.y+=ny*(R-Math.min(d,R));
    const[mvx,mvy]=mv?mv(px,py):[0,0];let rvx=b.vx-mvx,rvy=b.vy-mvy;const vn=rvx*nx+rvy*ny;if(vn>=0)return 0;
    const e=Math.min(1.45,s.bounce*b.p.e);rvx-=(1+e)*vn*nx;rvy-=(1+e)*vn*ny;
    const vt=rvx*-ny+rvy*nx;rvx-=vt*.03*-ny;rvy-=vt*.03*nx; // slight scrub along the wall
    b.vx=rvx+mvx;b.vy=rvy+mvy;return -vn;
  }
  function collideCircle(b,c){const dx=b.x-c.x,dy=b.y-c.y,R=b.p.r+c.r,d2=dx*dx+dy*dy;if(d2>=R*R)return 0;const d=Math.sqrt(d2)||1e-6,nx=dx/d,ny=dy/d;b.x=c.x+nx*R;b.y=c.y+ny*R;const vn=b.vx*nx+b.vy*ny;if(vn>=0)return 0;
    const e=Math.min(1.5,c.bounce*b.p.e);b.vx-=(1+e)*vn*nx;b.vy-=(1+e)*vn*ny;
    // bumpers always give a minimum kick so a gentle touch still pings off
    if(c.bounce>1){const sp=Math.hypot(b.vx,b.vy);if(sp<160){b.vx+=nx*(160-sp);b.vy+=ny*(160-sp)}}return -vn}
  function collideBalls(a,b){if(a.p.ghost||b.p.ghost)return 0;if(a.z>2||b.z>2)return 0;const dx=b.x-a.x,dy=b.y-a.y,R=a.p.r+b.p.r,d2=dx*dx+dy*dy;if(d2>=R*R)return 0;
    const d=Math.sqrt(d2)||1e-6,nx=d2?dx/d:1,ny=d2?dy/d:0,ia=1/a.p.mass,ib=1/b.p.mass,over=(R-d)/(ia+ib);
    a.x-=nx*over*ia;a.y-=ny*over*ia;b.x+=nx*over*ib;b.y+=ny*over*ib;
    const vn=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(vn>=0)return 0;const j=-(1+Math.min(1.45,BALL_E*Math.sqrt(a.p.e*b.p.e)))*vn/(ia+ib);
    a.vx-=j*ia*nx;a.vy-=j*ia*ny;b.vx+=j*ib*nx;b.vy+=j*ib*ny;a.rest=b.rest=false;return -vn}

  // ---- volley simulation ----
  // state: {clock, balls:[{id,x,y,mods}], items:[barriers/puddles]}
  // shots: [{id, angle, power 0..1}]  (angle in radians, 0 = east, TV orientation)
  function simulateVolley(course,state,shots,opts={}){
    const fps=opts.fps||30,maxTime=opts.maxTime||14,rand=rng(opts.seed||1),recording=opts.record!==false;
    const items=(state.items||[]);
    const itemSegs=[],puddles=[];
    for(const it of items){if(it.kind==='barrier'){const a=it.angle||0,h=it.len/2;itemSegs.push({ax:it.x-Math.cos(a)*h,ay:it.y-Math.sin(a)*h,bx:it.x+Math.cos(a)*h,by:it.y+Math.sin(a)*h,r:it.width/2,bounce:.85,barrier:true})}
      if(it.kind==='puddle')puddles.push(it)}
    const balls=state.balls.map(s=>({id:s.id,x:s.x,y:s.y,z:0,vz:0,vx:0,vy:0,spin:s.spin||0,p:ballProps(s.mods),startX:s.x,startY:s.y,holed:false,water:false,rest:true,lipped:false,tpCool:0,travel:0,boxes:[],wobPhase:rand()*6.28}));
    const byId=Object.fromEntries(balls.map(b=>[b.id,b]));
    for(const s of shots){const b=byId[s.id];if(!b)continue;const sp=launchSpeed(s.power,state.balls.find(x=>x.id===s.id).mods);b.vx=Math.cos(s.angle)*sp;b.vy=Math.sin(s.angle)*sp;b.rest=sp<STOP_SPEED}
    const events=[],frames=[];const lastHit={};let t=0,nextFrame=0,quiet=0,sweepWait=0;const clock0=state.clock||0;
    const ev=(type,b,extra)=>{events.push({t:+t.toFixed(3),type,ball:b?.id,...extra})};
    const hitEv=(type,b,imp,extra)=>{if(imp<60)return;const k=b.id+type;if(lastHit[k]&&t-lastHit[k]<.06)return;lastHit[k]=t;ev(type,b,{power:+Math.min(1,imp/900).toFixed(2),...extra})};
    const record=()=>{frames.push([+t.toFixed(3),balls.map(b=>b.holed||b.water?null:[+b.x.toFixed(1),+b.y.toFixed(1),+b.z.toFixed(1),+b.spin.toFixed(2)])])};
    if(recording)record();
    while(t<maxTime){
      const live=balls.filter(b=>!b.holed&&!b.water);
      let maxV=0;for(const b of live)maxV=Math.max(maxV,Math.hypot(b.vx,b.vy)*DT/(b.p.r*.45));
      const sub=Math.max(1,Math.ceil(maxV)),h=DT/sub;
      for(let k=0;k<sub;k++){
        const tc=clock0+t+h*k;
        const movers=course.movers.map(m=>({m,...moverSegments(m,tc)}));
        for(const b of live){if(b.holed||b.water)continue;
          if(b.z>0||b.vz>0){b.vz-=GRAVITY_Z*h;b.z+=b.vz*h;if(b.z<=0){b.z=0;if(b.vz<-220){b.vz=-b.vz*.3;hitEv('land',b,300)}else b.vz=0}}
          const grounded=b.z<=0.01;
          const s=surfaceAt(course,b.x,b.y,tc);let ax=0,ay=0,decel=0;
          if(grounded){ax=s.ax;ay=s.ay;decel=s.decel*b.p.fr;
            for(const pd of puddles)if((b.x-pd.x)**2+(b.y-pd.y)**2<pd.r*pd.r){decel*=.25;const sp=Math.hypot(b.vx,b.vy);if(sp>40){const a=(pd.spin||2.4)*h;const c=Math.cos(a),sn=Math.sin(a);const vx=b.vx*c-b.vy*sn;b.vy=b.vx*sn+b.vy*c;b.vx=vx}}
            const dc=Math.hypot(b.x-course.cup.x,b.y-course.cup.y),sp=Math.hypot(b.vx,b.vy);
            if(b.p.magnet&&dc<130&&dc>1){ax+=(course.cup.x-b.x)/dc*700;ay+=(course.cup.y-b.y)/dc*700}
            else if(dc<CUP_R*b.p.cup*2.2&&dc>1&&sp<CAPTURE_SPEED*b.p.cap){ax+=(course.cup.x-b.x)/dc*260;ay+=(course.cup.y-b.y)/dc*260} // the cup's lip slopes in
            if(b.p.wobble&&sp>30){b.wobPhase+=h*9;const f=Math.sin(b.wobPhase)*Math.min(520,sp*.9);ax+=-b.vy/sp*f;ay+=b.vx/sp*f}}
          b.vx+=ax*h;b.vy+=ay*h;
          let sp=Math.hypot(b.vx,b.vy);
          if(grounded&&sp>0){const ns=Math.max(0,sp-decel*h-sp*LINEAR_DAMP*h);const f=ns/sp;b.vx*=f;b.vy*=f;sp=ns}
          const dx=b.vx*h,dy=b.vy*h;b.x+=dx;b.y+=dy;const dist=Math.hypot(dx,dy);b.travel+=dist;b.spin+=dist/b.p.r;
          if(b.p.cube&&grounded&&b.travel>34&&sp>60){b.travel=0;const a=(rand()-.5)*.5,c=Math.cos(a),sn=Math.sin(a);const vx=b.vx*c-b.vy*sn;b.vy=(b.vx*sn+b.vy*c)*.96;b.vx=vx*.96;hitEv('tumble',b,120)}
          // collisions
          for(const sg of course.segments){if(sg.low&&b.z>4)continue;const imp=collideSeg(b,sg);if(imp)hitEv('wall',b,imp)}
          for(const sg of itemSegs){if(b.p.ghost)continue;const imp=collideSeg(b,sg);if(imp)hitEv('barrier',b,imp)}
          if(b.z<14&&!b.p.ghost)for(const c of course.bumpers){const imp=collideCircle(b,c);if(imp)hitEv('bumper',b,imp,{kind:c.kind})}
          for(const mv of movers){if(b.z>10||b.p.ghost)continue;for(const sg of mv.segs){const imp=collideSeg(b,sg,mv.vel);if(imp){hitEv('mover',b,imp);b.rest=false}}}
          if(b.tpCool>0)b.tpCool-=h;
        }
        // opts.ballsCollide:false lets balls pass through each other (everyone-at-once mode)
        if(opts.ballsCollide!==false)for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){const a=live[i],c=live[j];if(a.holed||a.water||c.holed||c.water)continue;const imp=collideBalls(a,c);if(imp>40)hitEv('ball',a,imp,{other:c.id})}
        // zones, cup, pickups
        for(const b of live){if(b.holed||b.water)continue;const grounded=b.z<=0.01,sp=Math.hypot(b.vx,b.vy);
          if(grounded&&b.tpCool<=0)for(const tp of course.teleports){if((b.x-tp.in[0])**2+(b.y-tp.in[1])**2<tp.in[2]**2){const [vx,vy]=tunnelVelocity(tp,b.vx,b.vy);b.x=tp.out[0];b.y=tp.out[1];b.vx=vx;b.vy=vy;b.tpCool=.4;ev('teleport',b,{to:tp.id,vx:+vx.toFixed(1),vy:+vy.toFixed(1)});break}}
          if(grounded)for(const rp of course.ramps){if(!inShape(b.x,b.y,rp))continue;const[dx,dy]=rp.dir;if((b.vx*dx+b.vy*dy)>sp*.55&&sp>200&&b.vz<=0){b.vz=sp*(rp.lift||.42);b.z=.5;ev('jump',b)}}
          for(const bx of course.boxes){if(b.boxes.includes(bx.id))continue;if((b.x-bx.x)**2+(b.y-bx.y)**2<(b.p.r+16)**2){b.boxes.push(bx.id);ev('box',b,{box:bx.id})}}
          if(grounded){const cr=CUP_R*b.p.cup,dc=Math.hypot(b.x-course.cup.x,b.y-course.cup.y);
            if(dc<cr){if(sp<CAPTURE_SPEED*b.p.cap&&b.p.r<cr*1.25||sp<CAPTURE_SPEED*b.p.cap*.35){b.holed=true;b.vx=b.vy=0;ev('holed',b)}
              else if(!b.lipped){b.lipped=true;const tx=-(b.y-course.cup.y),ty=b.x-course.cup.x,side=Math.sign(tx*b.vx+ty*b.vy)||1,a=side*.35,c=Math.cos(a),sn=Math.sin(a),vx=b.vx*c-b.vy*sn;b.vy=(b.vx*sn+b.vy*c)*.82;b.vx=vx*.82;ev('lip',b)}}
            else if(dc>cr+b.p.r)b.lipped=false;
            const s=surfaceAt(course,b.x,b.y);if(s.water||outOfPlay(course,b.x,b.y)){b.water=true;b.vx=b.vy=0;ev(s.water?'water':'out',b)}}
        }
      }
      t+=DT;
      // resting: slow, and no slope/boost strong enough to beat friction
      let moving=false,onlySweep=true;
      for(const b of balls){if(b.holed||b.water)continue;const sp=Math.hypot(b.vx,b.vy);
        if(b.z>0.01){moving=true;continue}
        const s=surfaceAt(course,b.x,b.y),drive=Math.hypot(s.sx,s.sy)>s.decel*b.p.fr;
        if(sp<STOP_SPEED&&!drive){b.vx=b.vy=0;b.rest=true}else{b.rest=false;moving=true;onlySweep=false}
        if(b.rest&&course.movers.some(m=>inMoverSweep(m,b.x,b.y,b.p.r)))moving=true; // wait for the windmill to clear it
      }
      // a ball parked beside a mover's path that never gets swept: after 4 s, lift it clear
      if(moving&&onlySweep){sweepWait+=DT;if(sweepWait>4){for(const b of balls)if(!b.holed&&!b.water)clearOfMovers(course,b);sweepWait=0;ev('cleared')}}else sweepWait=0;
      if(recording&&t>=nextFrame){record();nextFrame+=1/fps}
      if(!moving){quiet+=DT;if(quiet>.2)break}else quiet=0;
    }
    if(recording)record();
    const capped=t>=maxTime;
    return {duration:+t.toFixed(3),clockEnd:clock0+t,capped,frames,events,
      results:balls.map(b=>({id:b.id,x:+b.x.toFixed(1),y:+b.y.toFixed(1),holed:b.holed,water:b.water,spin:+b.spin.toFixed(2),boxes:b.boxes,returnTo:b.water?[b.startX,b.startY]:null}))};
  }

  return {DT,MAX_SPEED,BALL_R,CUP_R,CAPTURE_SPEED,launchSpeed,previewDistance,powerMultiplier,tunnelVelocity,SURFACES,PRANKS,compileHole,teeSlots,simulateVolley,sliderAt,moverSegments,inShape,pointInPoly,shapePoly,rectPoly,ellipsePoly,rng,hashSeed,zoneForce,lightsOn};
});
