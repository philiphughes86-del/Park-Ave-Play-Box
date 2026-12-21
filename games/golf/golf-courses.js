'use strict';
// Park Golf course registry (prototype 0.1).
// A theme is a plain object: palette, surface styles, prank names and its holes.
// Adding a theme = one new registerTheme({...}) call; the physics never needs to change.
// Every hole is a 1600 x 900 playfield that fits one TV screen with no camera movement.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ParkGolfCourses=api;})(typeof self!=='undefined'?self:this,function(){
  const themes={},order=[];
  const R=(x,y,w,h,extra)=>({rect:[x,y,w,h],...extra});
  const P=(pts,extra)=>({poly:pts,...extra});
  // a thin wall between two points, as a solid polygon
  const bar=(x1,y1,x2,y2,w=14,extra)=>{const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy),nx=-dy/l*w/2,ny=dx/l*w/2;return{poly:[[x1+nx,y1+ny],[x2+nx,y2+ny],[x2-nx,y2-ny],[x1-nx,y1-ny]],...extra}};
  // a fairway following a centre line: square corners, flat ends (Phil's playtest, 21 December: the route
  // should be the course, not a corner of a big empty rectangle)
  const lane=(pts,w)=>{const h=w/2,L=[],Rr=[];const n=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);return[-dy/l,dx/l]};
    for(let i=0;i<pts.length;i++){const a=i>0?n(pts[i-1],pts[i]):null,b=i<pts.length-1?n(pts[i],pts[i+1]):null;let mx,my,k;
      if(a&&b){mx=a[0]+b[0];my=a[1]+b[1];const l=Math.hypot(mx,my);mx/=l;my/=l;k=h/(mx*a[0]+my*a[1])}else{[mx,my]=a||b;k=h}
      L.push([Math.round(pts[i][0]+mx*k),Math.round(pts[i][1]+my*k)]);Rr.push([Math.round(pts[i][0]-mx*k),Math.round(pts[i][1]-my*k)])}
    return{poly:L.concat(Rr.reverse())}};
  const ellipse=(cx,cy,rx,ry,n=36)=>{const p=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;p.push([Math.round(cx+Math.cos(a)*rx),Math.round(cy+Math.sin(a)*ry)])}return p};

  function registerTheme(theme){
    if(!theme||!theme.id||!Array.isArray(theme.holes))throw Error('Theme needs an id and holes');
    theme.holes.forEach((h,i)=>{h.theme=theme.id;h.number=i+1;h.id=h.id||theme.id+'-'+(i+1)});
    if(!themes[theme.id])order.push(theme.id);themes[theme.id]=theme;return theme;
  }
  const allHoles=()=>order.flatMap(id=>themes[id].holes);
  // Course lengths the host can pick: one theme (front 9 or all 18) or a mix of every theme (9 or 18,
  // a seeded pick of 3 or 6 unique holes per theme, then shuffled together). theme6 is the original first six.
  function pick(list,n,seed){const r=(()=>{let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}})();
    const idx=list.map((_,i)=>i);for(let i=idx.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]]}return idx.slice(0,n).map(i=>list[i])}
  function buildCourse(kind,themeId,seed=0){
    if(kind==='theme6')return themes[themeId].holes.slice(0,6);
    if(kind==='theme9')return themes[themeId].holes.slice(0,9);
    if(kind==='theme18')return themes[themeId].holes.slice(0,18);
    if(kind==='mixed9'||kind==='mixed18'||kind==='full18'){const n=kind==='mixed9'?3:6;const balanced=order.flatMap((id,k)=>pick(themes[id].holes,n,seed+k*7919));return pick(balanced,balanced.length,(seed^0x9E3779B9)>>>0)}
    throw Error('Unknown course '+kind);
  }
  const lengths=Object.freeze(['mixed9','mixed18','theme9','theme18','theme6','full18']);

  // Player-facing effects derived from the actual collision/force objects on a hole.
  // These are also used by the pre-shot TV hazard guide; no decorative objects masquerade as traps.
  const HAZARDS=Object.freeze({
    sprinkler:'Sprinkler · turning jet pushes the ball',lights:'Pit lights · boost on green only',gust:'Blizzard · wind pushes the ball',
    ice:'Ice · ball rolls much further',sand:'Gravel · slows the ball sharply',mud:'Speed limit · slows the ball',
    slope:'Slope · pushes in arrow direction',boost:'Arrow pad · accelerates the ball',water:'Water · return with a penalty stroke',
    defender:'Defenders · solid obstacles',post:'Goalposts · solid obstacles',dugout:'Dugout · solid obstacle',
    wall:'Walls · solid obstacles',kerb:'Inner kerb · solid obstacle',pitWall:'Pit wall · solid obstacle',
    out:'Cut-out · go around it',island:'Island · go around it',candy:'Candy canes · solid obstacles',present:'Presents · solid obstacles',
    ball:'Football bumpers · bounce the ball',cornerFlag:'Corner flags · bounce the ball',tyres:'Tyres · springy bumpers',
    snowman:'Snowmen · bounce the ball',bauble:'Baubles · springy bumpers',
    keeper:'Goalkeeper · moves across the goal',movingWall:'Defensive wall · slides across the path',
    turnstile:'Turnstile · spinning obstacle',safetyCar:'Safety car · moves across the track',
    lollipop:'Pit boards · moving obstacles',reindeer:'Reindeer · moving obstacles',toyWindmill:'Toy windmill · spinning obstacle',
    teleport:'Tunnel · entry angle affects exit',chimney:'Chimney · entry angle affects exit',
    ramp:'Ramp · speed launches the ball',skiJump:'Ski jump · speed launches the ball'
  });
  function holeHazards(h){
    const keys=new Set(),add=k=>{if(HAZARDS[k])keys.add(k)};
    for(const z of h.zones||[])add(z.kind);
    if(h.teleports?.length)add(h.theme==='christmas'?'chimney':'teleport');
    if(h.ramps?.length)add(h.theme==='christmas'?'skiJump':'ramp');
    for(const m of h.movers||[])add(m.art==='wall'?'movingWall':m.art);
    for(const b of h.bumpers||[])add(b.kind);
    for(const s of h.solids||[])add(s.kind||'wall');
    return [...keys].map(id=>({id,text:HAZARDS[id]}));
  }

  // ===================== STADIUM FIELD (football) =====================
  // Phil, 20 December: called Stadium Field, in red, white and green. No club names, crests or songs.
  registerTheme({
    id:'football',name:'Stadium Field',tagline:'Red, white and green: big stands, bigger bounces',
    palette:{grass:'#2f9e44',grass2:'#37b24d',wall:'#c8102e',wallTop:'#ff4d5e',line:'#ffffff',accent:'#ffffff',sky:'#1a0b10',crowd:['#c8102e','#ffffff','#2f9e44','#c8102e','#e8e8e8','#69db7c']},
    surface:'fairway',
    prankNames:{cube:'Square Ball',bigBall:'Beach Ball',tinyBall:'Marble',iceBall:'Wet Pitch',glueBall:'Muddy Boots',wonky:'Swerve',shrinkCup:'Tiny Net',reverse:'Wrong Way Round',fog:'Floodlight Failure',barrier:'Defensive Wall',puddle:'Rain Puddle',power:'Thunderbolt',freeShot:'Free Kick',noPenalty:'VAR Check',bigCup:'Open Goal',ghost:'Ghost Striker',magnet:'Magnet Net',bouncy:'Bouncy Boots',shield:'Shin Pads',shockwave:'Mexican Wave'},
    holes:[
      {name:'Kick-Off',par:2,tee:{x:240,y:580,dir:[1,0]},cup:{x:1360,y:330},
        bounds:[lane([[140,580],[600,580],[900,330],[1460,330]],220)],
        solids:[R(1045,220,30,44,{kind:'defender'}),R(1045,308,30,44,{kind:'defender'}),R(1045,396,30,44,{kind:'defender'})],
        zones:[{kind:'sprinkler',circle:[750,455,70],force:1000,speed:1.6,spread:.7}],
        boxes:[{id:'b1',x:1060,y:374}],deco:[{kind:'centreCircle',x:750,y:455,r:80},{kind:'halfway',x:750}]},
      {name:'The Wall',par:3,tee:{x:240,y:680,dir:[1,0]},cup:{x:1360,y:250},
        bounds:[lane([[140,680],[880,680],[880,250],[1460,250]],220)],
        solids:[R(1325,170,80,12,{kind:'post'}),R(1325,318,80,12,{kind:'post'}),R(1393,170,12,160,{kind:'post'}),R(450,570,30,70,{kind:'defender'}),R(640,720,30,70,{kind:'defender'})],
        movers:[{kind:'slider',size:[26,100],from:[1060,250],to:[1210,250],period:3.6,art:'wall'}],
        boxes:[{id:'b1',x:880,y:470},{id:'b2',x:1250,y:180}],deco:[{kind:'box18',x:1460,y:250}]},
      {name:'Corner Kick',par:3,tee:{x:240,y:230,dir:[1,0]},cup:{x:1340,y:700},
        bounds:[lane([[140,230],[1340,230],[1340,800]],220)],
        bumpers:[{x:1420,y:150,r:28,bounce:1.25,kind:'cornerFlag'},{x:1230,y:340,r:16,bounce:1.2,kind:'cornerFlag'}],
        solids:[R(560,120,30,90,{kind:'defender'}),R(860,250,30,90,{kind:'defender'})],
        zones:[{kind:'sprinkler',circle:[1340,560,70],force:1000,speed:-1.4,spread:.7}],
        boxes:[{id:'b1',x:1300,y:430}],deco:[{kind:'cornerArc',x:1450,y:120}]},
      {name:'Penalty!',par:2,tee:{x:420,y:450,dir:[1,0]},cup:{x:1232,y:450},
        bounds:[P([[300,330],[960,250],[1300,250],[1300,650],[960,650],[300,570]])],
        solids:[R(1180,355,90,12,{kind:'post'}),R(1180,533,90,12,{kind:'post'}),R(1258,355,12,190,{kind:'post'})],
        movers:[{kind:'slider',size:[24,74],from:[1125,395],to:[1125,505],period:2.2,art:'keeper'}],
        bumpers:[{x:850,y:325,r:22,bounce:1.2,kind:'ball'},{x:850,y:575,r:22,bounce:1.2,kind:'ball'}],
        boxes:[{id:'b1',x:700,y:395}],deco:[{kind:'penaltySpot',x:420,y:450},{kind:'box6',x:1300,y:450}]},
      {name:'The Terrace',par:3,tee:{x:240,y:680,dir:[1,0]},cup:{x:550,y:230},
        bounds:[lane([[140,680],[1340,680],[1340,230],[440,230]],220)],
        zones:[{kind:'slope',rect:[440,120,560,220],force:[-320,0],art:'terrace'},{kind:'boost',rect:[620,630,120,100],force:[2600,0],art:'arrows'}],
        solids:[R(820,180,90,100,{kind:'dugout'})],
        boxes:[{id:'b1',x:1340,y:450}],deco:[{kind:'stand',y:120}]},
      {name:'Trophy Parade',par:4,tee:{x:260,y:210,dir:[1,0]},cup:{x:1330,y:690},
        bounds:[R(150,100,1300,700)],
        solids:[R(150,320,1000,24),R(450,555,1000,24)],
        movers:[{kind:'rotor',x:800,y:450,len:100,arms:4,width:16,speed:1.7,art:'turnstile'}],
        zones:[{kind:'boost',rect:[600,620,120,120],force:[2400,0],art:'arrows'}],
        bumpers:[{x:1400,y:610,r:20,kind:'ball'}],
        boxes:[{id:'b1',x:1300,y:450},{id:'b2',x:300,y:690}],deco:[{kind:'trophy',x:1330,y:690}]},
      // ---- holes 7–18 (Phil, 21 December: a full 18 for each theme) ----
      {name:'Dribble',par:4,tee:{x:250,y:250,dir:[1,0]},cup:{x:1360,y:250},
        bounds:[lane([[150,250],[560,250],[560,650],[1040,650],[1040,250],[1450,250]],200)],
        solids:[R(460,420,30,60,{kind:'defender'}),R(630,500,30,60,{kind:'defender'}),R(940,420,30,60,{kind:'defender'}),R(1110,330,30,60,{kind:'defender'})],
        zones:[{kind:'boost',rect:[700,610,120,80],force:[2400,0],art:'arrows'}],
        boxes:[{id:'b1',x:560,y:560},{id:'b2',x:1040,y:330}],deco:[]},
      {name:'Through Ball',par:3,tee:{x:240,y:450,dir:[1,0]},cup:{x:1360,y:450},
        bounds:[R(150,340,1300,220)],
        solids:[R(585,340,30,140,{kind:'defender'}),R(985,420,30,140,{kind:'defender'})],
        zones:[{kind:'sprinkler',circle:[1200,450,60],force:900,speed:1.8,spread:.7}],
        boxes:[{id:'b1',x:600,y:520},{id:'b2',x:1000,y:380}],deco:[{kind:'halfway',x:800}]},
      {name:'Half-Time',par:3,tee:{x:250,y:450,dir:[1,0]},cup:{x:1350,y:450},
        bounds:[R(150,150,1300,600)],
        solids:[P(ellipse(800,450,430,170,32),{kind:'out'})],
        zones:[{kind:'sprinkler',circle:[800,215,55],force:900,speed:1.5,spread:.7}],
        bumpers:[{x:700,y:690,r:20,bounce:1.2,kind:'ball'},{x:900,y:690,r:20,bounce:1.2,kind:'ball'}],
        boxes:[{id:'b1',x:1000,y:215},{id:'b2',x:800,y:690}],deco:[{kind:'centreCircle',x:800,y:450,r:200}]},
      {name:'Offside Trap',par:3,tee:{x:250,y:680,dir:[1,0]},cup:{x:1100,y:230},
        bounds:[lane([[150,680],[1100,680],[1100,140]],220)],
        movers:[{kind:'slider',size:[26,100],from:[480,680],to:[780,680],period:3.4,art:'wall'},{kind:'slider',size:[100,26],from:[1100,560],to:[1100,360],period:3,art:'wall'}],
        boxes:[{id:'b1',x:1150,y:610}],deco:[]},
      {name:'Goalmouth Scramble',par:3,tee:{x:250,y:450,dir:[1,0]},cup:{x:1330,y:450},
        bounds:[P([[150,340],[600,340],[600,180],[1450,180],[1450,720],[600,720],[600,560],[150,560]])],
        solids:[R(1290,370,80,12,{kind:'post'}),R(1290,518,80,12,{kind:'post'}),R(1370,370,12,160,{kind:'post'})],
        bumpers:[{x:780,y:300,r:22,bounce:1.25,kind:'ball'},{x:780,y:600,r:22,bounce:1.25,kind:'ball'},{x:950,y:450,r:22,bounce:1.25,kind:'ball'},{x:1110,y:290,r:22,bounce:1.25,kind:'ball'},{x:1110,y:610,r:22,bounce:1.25,kind:'ball'}],
        boxes:[{id:'b1',x:950,y:300}],deco:[{kind:'box18',x:1450,y:450}]},
      {name:'Players’ Tunnel',par:3,tee:{x:250,y:250,dir:[1,0]},cup:{x:1350,y:260},
        bounds:[lane([[150,250],[720,250]],220),lane([[850,650],[1350,650],[1350,140]],220)],
        teleports:[{id:'players',in:[660,250,30],out:[910,650,1,0]}],
        solids:[R(420,140,30,80,{kind:'defender'})],
        bumpers:[{x:1200,y:600,r:20,bounce:1.2,kind:'ball'}],
        boxes:[{id:'b1',x:450,y:300},{id:'b2',x:1350,y:480}],deco:[{kind:'tunnelMouth',x:660,y:250}]},
      {name:'Free Kick',par:2,tee:{x:360,y:450,dir:[1,0]},cup:{x:1232,y:450},
        bounds:[P([[250,300],[1300,250],[1300,650],[250,600]])],
        solids:[R(735,355,30,50,{kind:'defender'}),R(735,425,30,50,{kind:'defender'}),R(735,495,30,50,{kind:'defender'}),R(1180,355,90,12,{kind:'post'}),R(1180,533,90,12,{kind:'post'}),R(1258,355,12,190,{kind:'post'})],
        movers:[{kind:'slider',size:[24,74],from:[1110,400],to:[1110,500],period:2.4,art:'keeper'}],
        boxes:[{id:'b1',x:750,y:318}],deco:[{kind:'penaltySpot',x:360,y:450}]},
      {name:'Pitch Invasion',par:3,tee:{x:250,y:690,dir:[1,0]},cup:{x:1330,y:180},
        bounds:[lane([[150,690],[500,690],[800,400],[1100,400],[1400,140]],220)],
        movers:[{kind:'rotor',x:950,y:400,len:56,arms:3,width:14,speed:2,art:'turnstile'}],
        bumpers:[{x:650,y:560,r:20,bounce:1.2,kind:'ball'}],
        boxes:[{id:'b1',x:690,y:500},{id:'b2',x:1200,y:350}],deco:[]},
      {name:'Water Break',par:3,tee:{x:250,y:450,dir:[1,0]},cup:{x:1350,y:450},
        bounds:[R(150,200,1300,500)],
        zones:[{kind:'water',rect:[620,200,200,320]},{kind:'water',rect:[1030,380,200,320]},{kind:'sprinkler',circle:[430,450,60],force:900,speed:1.6,spread:.7}],
        boxes:[{id:'b1',x:720,y:610},{id:'b2',x:1130,y:290}],deco:[]},
      {name:'Extra Time',par:4,tee:{x:240,y:200,dir:[1,0]},cup:{x:950,y:450},
        bounds:[lane([[150,200],[1380,200],[1380,690],[400,690],[400,450],[1040,450]],180)],
        zones:[{kind:'boost',rect:[600,160,120,80],force:[2400,0],art:'arrows'}],
        solids:[R(780,600,30,60,{kind:'defender'})],
        boxes:[{id:'b1',x:1380,y:450},{id:'b2',x:400,y:600}],deco:[]},
      {name:'Penalty Shootout',par:2,tee:{x:500,y:450,dir:[1,0]},cup:{x:1100,y:450},
        bounds:[R(400,250,800,400)],
        solids:[R(1050,355,90,12,{kind:'post'}),R(1050,533,90,12,{kind:'post'}),R(1128,355,12,190,{kind:'post'})],
        movers:[{kind:'slider',size:[24,100],from:[975,400],to:[975,500],period:1.9,art:'keeper'}],
        bumpers:[{x:780,y:320,r:20,bounce:1.2,kind:'ball'},{x:780,y:580,r:20,bounce:1.2,kind:'ball'}],
        boxes:[{id:'b1',x:700,y:330}],deco:[{kind:'penaltySpot',x:500,y:450},{kind:'box6',x:1200,y:450}]},
      {name:'Cup Final',par:3,tee:{x:290,y:450,dir:[0,1]},cup:{x:1300,y:450},
        bounds:[R(150,120,1300,660)],
        solids:[R(450,330,700,240,{kind:'out'})],
        movers:[{kind:'slider',size:[26,90],from:[640,225],to:[960,225],period:3.6,art:'wall'}],
        zones:[{kind:'sprinkler',circle:[800,675,55],force:950,speed:1.7,spread:.7},{kind:'boost',rect:[520,630,100,90],force:[2400,0],art:'arrows'}],
        boxes:[{id:'b1',x:800,y:170},{id:'b2',x:1000,y:730}],deco:[{kind:'trophy',x:1300,y:450}]}
    ]
  });

  // ===================== GRAND PRIX (motor racing) =====================
  registerTheme({
    id:'racing',name:'Grand Prix',tagline:'Kerbs, chicanes and a pit lane full of chaos',
    palette:{grass:'#3d4148',grass2:'#464b53',wall:'#e8e8e8',wallTop:'#ffffff',line:'#ffffff',accent:'#e10600',sky:'#0b0d12',kerbA:'#e10600',kerbB:'#ffffff',verge:'#2b8a3e'},
    surface:'fairway',
    prankNames:{freeShot:'Pit Pass',noPenalty:'Safety Car',bigCup:'Wide Garage',cube:'Square Tyres',bigBall:'Monster Truck',tinyBall:'Go-Kart',iceBall:'Oil Slick',glueBall:'Flat Tyre',wonky:'Wonky Steering',shrinkCup:'Narrow Garage',reverse:'Reverse Gear',fog:'Spray Out',barrier:'Safety Barrier',puddle:'Oil Spill',power:'Double Turbo',ghost:'Slipstream',magnet:'Tractor Beam',bouncy:'Rubber Bumpers',shield:'Halo',shockwave:'Sonic Boom'},
    holes:[
      {name:'Starting Grid',par:2,tee:{x:220,y:450,dir:[1,0]},cup:{x:1380,y:450},
        bounds:[R(120,300,1360,300)],
        bumpers:[{x:800,y:385,r:30,bounce:1.25,kind:'tyres'},{x:800,y:515,r:30,bounce:1.25,kind:'tyres'}],
        zones:[{kind:'lights',rect:[470,420,150,60],force:[2800,0],period:3,on:.5}],
        movers:[{kind:'slider',size:[40,70],from:[1110,375],to:[1110,525],period:3,art:'safetyCar'}],
        boxes:[{id:'b1',x:960,y:450}],deco:[{kind:'grid',x:260},{kind:'kerbs',top:300,bottom:600}]},
      {name:'The Chicane',par:3,tee:{x:230,y:290,dir:[1,0]},cup:{x:1380,y:590},
        bounds:[lane([[130,290],[700,290],[940,590],[1470,590]],220)],
        solids:[P([[795,395],[825,395],[875,485],[845,485]],{kind:'kerb'})],
        zones:[{kind:'sand',rect:[1150,640,180,60],art:'gravel'}],
        bumpers:[{x:1440,y:510,r:24,kind:'tyres'}],
        boxes:[{id:'b1',x:780,y:480}],deco:[{kind:'kerbEdges'}]},
      {name:'Hairpin',par:3,tee:{x:240,y:250,dir:[1,0]},cup:{x:260,y:650},
        bounds:[lane([[130,250],[1340,250],[1340,650],[130,650]],220)],
        zones:[{kind:'slope',rect:[1230,140,220,620],force:[-300,0],art:'banking'}],
        bumpers:[{x:1415,y:175,r:30,kind:'tyres'},{x:1415,y:725,r:30,kind:'tyres'}],
        boxes:[{id:'b1',x:1340,y:450}],deco:[{kind:'kerbEdges'}]},
      {name:'Pit Stop',par:3,tee:{x:230,y:240,dir:[1,0]},cup:{x:560,y:660},
        bounds:[lane([[130,240],[1080,240],[1340,450],[1080,660],[440,660]],200)],
        zones:[{kind:'mud',rect:[680,560,340,200],art:'speedLimit'},{kind:'lights',rect:[1160,270,110,110],force:[2200,1780],period:3.4,on:.5}],
        movers:[{kind:'slider',size:[18,100],from:[760,660],to:[860,660],period:2.6,art:'lollipop'},{kind:'slider',size:[18,100],from:[980,660],to:[880,660],period:2.6,art:'lollipop'}],
        boxes:[{id:'b1',x:1250,y:450}],deco:[{kind:'pitBoxes',y:700}]},
      {name:'The Tunnel',par:3,tee:{x:230,y:640,dir:[1,0]},cup:{x:1360,y:250},
        bounds:[lane([[130,640],[640,640],[640,140]],200),lane([[860,640],[1360,640],[1360,140]],200)],
        teleports:[{id:'tunnel',in:[640,240,30],inDir:[0,-1],out:[930,640,1,0]}],
        bumpers:[{x:600,y:430,r:24,kind:'tyres'},{x:1150,y:600,r:26,kind:'tyres'},{x:1310,y:430,r:24,kind:'tyres'}],
        boxes:[{id:'b1',x:600,y:600},{id:'b2',x:1400,y:560}],deco:[{kind:'tunnelMouth',x:640,y:240},{kind:'tunnelExit',x:900,y:640},{kind:'harbour',x:800}]},
      {name:'Chequered Flag',par:4,tee:{x:880,y:680,dir:[-1,0]},cup:{x:1140,y:660},
        bounds:[P(ellipse(800,450,690,340,40))],
        solids:[P(ellipse(800,450,420,130,28),{kind:'island'}),R(990,545,20,250,{kind:'pitWall'})],
        ramps:[{rect:[600,150,60,160],dir:[1,0],lift:.38,art:'ramp'}],
        bumpers:[{x:1355,y:450,r:26,bounce:1.25,kind:'tyres'}],
        zones:[{kind:'sand',rect:[700,110,150,230],art:'gravel'}],
        boxes:[{id:'b1',x:200,y:450},{id:'b2',x:1150,y:240}],deco:[{kind:'finishLine',x:1060}]},
      // ---- holes 7–18 ----
      {name:'The Esses',par:3,tee:{x:230,y:650,dir:[1,0]},cup:{x:1380,y:650},
        bounds:[lane([[130,650],[450,650],[650,350],[950,350],[1150,650],[1470,650]],200)],
        bumpers:[{x:560,y:430,r:24,kind:'tyres'},{x:1040,y:430,r:24,kind:'tyres'}],
        zones:[{kind:'sand',rect:[700,250,200,50],art:'gravel'}],
        boxes:[{id:'b1',x:800,y:390}],deco:[{kind:'kerbEdges'}]},
      {name:'Harbour Front',par:3,tee:{x:230,y:450,dir:[1,0]},cup:{x:1380,y:450},
        bounds:[R(130,200,1340,500)],
        zones:[{kind:'water',rect:[450,200,700,110],art:'harbour'},{kind:'water',rect:[450,590,700,110],art:'harbour'}],
        bumpers:[{x:800,y:450,r:30,bounce:1.25,kind:'tyres'}],
        movers:[{kind:'slider',size:[40,70],from:[1250,290],to:[1250,610],period:3.2,art:'safetyCar'}],
        boxes:[{id:'b1',x:650,y:400}],deco:[]},
      {name:'Flyover',par:2,tee:{x:230,y:450,dir:[1,0]},cup:{x:1380,y:450},
        bounds:[R(130,330,1340,240)],
        ramps:[{rect:[590,380,60,140],dir:[1,0],lift:.4,art:'ramp'}],
        zones:[{kind:'sand',rect:[700,330,220,240],art:'gravel'}],
        bumpers:[{x:1130,y:390,r:26,bounce:1.25,kind:'tyres'},{x:1130,y:510,r:26,bounce:1.25,kind:'tyres'}],
        boxes:[{id:'b1',x:1000,y:450}],deco:[]},
      {name:'The Climb',par:3,tee:{x:230,y:700,dir:[1,0]},cup:{x:1380,y:200},
        bounds:[lane([[130,700],[800,700],[800,200],[1470,200]],200)],
        zones:[{kind:'slope',rect:[700,300,200,300],force:[0,300],art:'banking'},{kind:'lights',rect:[400,650,140,100],force:[2600,0],period:3,on:.5}],
        bumpers:[{x:880,y:780,r:24,kind:'tyres'}],
        boxes:[{id:'b1',x:760,y:450}],deco:[{kind:'kerbEdges'}]},
      {name:'Gravel Trap',par:3,tee:{x:230,y:250,dir:[1,0]},cup:{x:1100,y:650},
        bounds:[lane([[130,250],[1100,250],[1100,760]],240)],
        zones:[{kind:'sand',rect:[1100,130,120,240],art:'gravel'},{kind:'lights',rect:[400,200,140,100],force:[2600,0],period:3.2,on:.5}],
        bumpers:[{x:1010,y:360,r:22,kind:'tyres'}],
        boxes:[{id:'b1',x:900,y:320}],deco:[{kind:'kerbEdges'}]},
      {name:'Safety Car',par:2,tee:{x:230,y:450,dir:[1,0]},cup:{x:1380,y:450},
        bounds:[R(130,300,1340,300)],
        movers:[{kind:'slider',size:[40,70],from:[700,380],to:[700,520],period:3,art:'safetyCar'},{kind:'slider',size:[40,70],from:[1020,520],to:[1020,380],period:3,art:'safetyCar'}],
        boxes:[{id:'b1',x:860,y:450}],deco:[{kind:'kerbs',top:300,bottom:600}]},
      {name:'Double Hairpin',par:4,tee:{x:240,y:200,dir:[1,0]},cup:{x:1380,y:700},
        bounds:[lane([[130,200],[1350,200],[1350,450],[250,450],[250,700],[1470,700]],180)],
        zones:[{kind:'slope',rect:[1260,110,180,520],force:[-250,0],art:'banking'},{kind:'slope',rect:[160,360,180,520],force:[250,0],art:'banking'}],
        bumpers:[{x:1420,y:130,r:22,kind:'tyres'},{x:180,y:770,r:22,kind:'tyres'}],
        boxes:[{id:'b1',x:1350,y:330},{id:'b2',x:250,y:575}],deco:[{kind:'kerbEdges'}]},
      {name:'Tunnel Vision',par:3,tee:{x:230,y:200,dir:[1,0]},cup:{x:1380,y:700},
        bounds:[lane([[130,200],[620,200]],200),lane([[660,450],[1060,450]],200),lane([[130,700],[1470,700]],180)],
        teleports:[{id:'tunnel-a',in:[570,200,30],out:[720,450,1,0]},{id:'tunnel-b',in:[1010,450,30],out:[200,700,1,0]}],
        bumpers:[{x:860,y:500,r:22,kind:'tyres'},{x:900,y:660,r:22,kind:'tyres'}],
        boxes:[{id:'b1',x:860,y:400},{id:'b2',x:600,y:740}],deco:[{kind:'tunnelMouth',x:570,y:200},{kind:'tunnelMouth',x:1010,y:450}]},
      {name:'Overtake',par:2,tee:{x:220,y:450,dir:[1,0]},cup:{x:1380,y:450},
        bounds:[R(130,250,1340,400)],
        solids:[R(400,440,880,20,{kind:'pitWall'})],
        zones:[{kind:'lights',rect:[600,300,150,100],force:[2800,0],period:3,on:.5},{kind:'sand',rect:[800,470,200,170],art:'gravel'}],
        boxes:[{id:'b1',x:1000,y:300},{id:'b2',x:600,y:590}],deco:[]},
      {name:'Corkscrew',par:3,tee:{x:230,y:200,dir:[1,0]},cup:{x:500,y:480},
        bounds:[lane([[130,200],[1300,200],[1300,680],[500,680],[500,400]],200)],
        zones:[{kind:'slope',rect:[1200,300,200,300],force:[0,280],art:'banking'},{kind:'slope',rect:[650,580,400,200],force:[-280,0],art:'banking'}],
        bumpers:[{x:1370,y:130,r:22,kind:'tyres'}],
        boxes:[{id:'b1',x:1300,y:450}],deco:[{kind:'kerbEdges'}]},
      {name:'Grid Walk',par:2,tee:{x:220,y:450,dir:[1,0]},cup:{x:1380,y:450},
        bounds:[R(130,320,1340,260)],
        bumpers:[{x:500,y:385,r:24,bounce:1.25,kind:'tyres'},{x:500,y:515,r:24,bounce:1.25,kind:'tyres'},{x:700,y:450,r:24,bounce:1.25,kind:'tyres'},{x:900,y:385,r:24,bounce:1.25,kind:'tyres'},{x:900,y:515,r:24,bounce:1.25,kind:'tyres'},{x:1100,y:450,r:24,bounce:1.25,kind:'tyres'}],
        boxes:[{id:'b1',x:800,y:450}],deco:[{kind:'grid',x:260}]},
      {name:'Victory Lap',par:4,tee:{x:850,y:230,dir:[1,0]},cup:{x:560,y:230},
        bounds:[P(ellipse(800,450,680,330,40))],
        solids:[P(ellipse(800,450,400,120,28),{kind:'island'}),R(700,110,20,230,{kind:'pitWall'})],
        zones:[{kind:'lights',rect:[700,580,160,120],force:[-2800,0],period:3,on:.5}],
        bumpers:[{x:1340,y:450,r:26,bounce:1.25,kind:'tyres'}],
        boxes:[{id:'b1',x:1390,y:450},{id:'b2',x:210,y:450}],deco:[{kind:'finishLine',x:760}]}
    ]
  });

  // ===================== WINTER WONDERLAND (Christmas) =====================
  registerTheme({
    id:'christmas',name:'Winter Wonderland',tagline:'Ice, snowmen and Santa’s busiest workshop',
    palette:{grass:'#e9f2fb',grass2:'#dbe8f5',wall:'#397bb6',wallTop:'#f4f4f4',line:'#ffffff',accent:'#2f9e44',sky:'#0b1a2e',ice:'#9fd8f5'},
    surface:'snow',
    prankNames:{freeShot:'Christmas Bonus',noPenalty:'Guardian Angel',bigCup:'Big Stocking',cube:'Ice Cube',bigBall:'Giant Snowball',tinyBall:'Snowflake',iceBall:'Black Ice',glueBall:'Deep Snow',wonky:'Too Much Sherry',shrinkCup:'Stocking Filler',reverse:'Topsy-Turvy',fog:'Blizzard',barrier:'Snow Wall',puddle:'Slush Puddle',power:'Rocket Sleigh',ghost:'Ghost of Christmas Past',magnet:'Christmas Magic',bouncy:'Bouncy Baubles',shield:'Earmuffs',shockwave:'Avalanche'},
    holes:[
      {name:'Snowy Start',par:2,tee:{x:230,y:450,dir:[1,0]},cup:{x:1380,y:450},
        bounds:[R(120,330,1360,240)],
        zones:[{kind:'ice',rect:[480,330,600,240]},{kind:'gust',rect:[640,330,240,240],force:[0,560],period:3}],
        bumpers:[{x:1200,y:395,r:30,bounce:1.1,kind:'snowman'}],
        solids:[bar(960,330,960,405,14,{kind:'candy'}),bar(960,495,960,570,14,{kind:'candy'})],
        boxes:[{id:'b1',x:880,y:415}],deco:[{kind:'trees'}]},
      {name:'Candy Cane Lane',par:3,tee:{x:290,y:660,dir:[1,0]},cup:{x:1350,y:200},
        bounds:[P([[150,540],[460,540],[460,120],[1450,120],[1450,780],[150,780]])],
        solids:[bar(810,780,810,340,22,{kind:'candy'}),bar(1150,120,1150,560,22,{kind:'candy'})],
        bumpers:[{x:640,y:190,r:22,kind:'bauble'},{x:980,y:710,r:22,kind:'bauble'}],
        zones:[{kind:'gust',rect:[832,120,296,420],force:[-520,0],period:3.6}],
        boxes:[{id:'b1',x:640,y:460},{id:'b2',x:980,y:440}],deco:[{kind:'lamps'}]},
      {name:'Frozen Pond',par:3,tee:{x:300,y:450,dir:[1,0]},cup:{x:1300,y:450},
        bounds:[P([[360,200],[1240,200],[1400,330],[1400,570],[1240,700],[360,700],[200,570],[200,330]])],
        zones:[{kind:'ice',circle:[800,450,250]}],
        bumpers:[{x:800,y:450,r:40,bounce:1.1,kind:'snowman'},{x:690,y:330,r:24,kind:'snowman'},{x:910,y:570,r:24,kind:'snowman'}],
        solids:[R(1180,390,22,120,{kind:'present'})],
        boxes:[{id:'b1',x:800,y:255}],deco:[{kind:'skaters'}]},
      {name:'Santa’s Workshop',par:3,tee:{x:250,y:450,dir:[1,0]},cup:{x:1360,y:450},
        bounds:[P([[150,360],[600,360],[600,220],[1000,220],[1000,360],[1450,360],[1450,540],[1000,540],[1000,680],[600,680],[600,540],[150,540]])],
        solids:[R(1150,360,50,60,{kind:'present'}),R(1270,480,50,60,{kind:'present'})],
        movers:[{kind:'rotor',x:800,y:450,len:160,arms:4,width:22,speed:1.25,art:'toyWindmill'}],
        boxes:[{id:'b1',x:680,y:290}],deco:[{kind:'workshopSign',x:800,y:235}]},
      {name:'Down the Chimney',par:3,tee:{x:250,y:250,dir:[1,0]},cup:{x:1300,y:650},
        bounds:[R(150,110,1300,280),R(150,500,1300,280)],
        teleports:[{id:'chimney',in:[1290,250,32],out:[260,640,1,0]}],
        movers:[{kind:'slider',size:[22,100],from:[900,200],to:[900,300],period:2.8,art:'reindeer'}],
        solids:[R(700,560,70,70,{kind:'present'}),R(980,680,70,70,{kind:'present'})],
        bumpers:[{x:1380,y:560,r:24,kind:'bauble'}],
        boxes:[{id:'b1',x:600,y:250},{id:'b2',x:840,y:620}],deco:[{kind:'roofTiles'},{kind:'fireplace',x:1360,y:650},{kind:'chimney',x:1290,y:250}]},
      {name:'Sleigh Ride',par:3,tee:{x:230,y:640,dir:[1,0]},cup:{x:1380,y:640},
        bounds:[R(120,120,1360,620)],
        solids:[R(340,300,360,240,{kind:'out'}),R(860,300,400,240,{kind:'out'})],
        zones:[{kind:'water',rect:[700,300,160,440],art:'river'}],
        ramps:[{rect:[600,560,70,160],dir:[1,0],lift:.44,art:'skiJump'}],
        bumpers:[{x:1150,y:640,r:30,kind:'snowman'}],
        boxes:[{id:'b1',x:780,y:210},{id:'b2',x:1000,y:600}],deco:[{kind:'bridge',x:780,y:210}]},
      // ---- holes 7–18 ----
      {name:'Gingerbread Alley',par:4,tee:{x:250,y:650,dir:[1,0]},cup:{x:1360,y:650},
        bounds:[lane([[150,650],[600,650],[600,250],[1000,250],[1000,650],[1450,650]],200)],
        bumpers:[{x:530,y:450,r:20,kind:'bauble'},{x:1070,y:450,r:20,kind:'bauble'}],
        solids:[R(760,150,60,60,{kind:'present'})],
        boxes:[{id:'b1',x:650,y:450},{id:'b2',x:950,y:450}],deco:[{kind:'trees'}]},
      {name:'Icicle Run',par:2,tee:{x:230,y:450,dir:[1,0]},cup:{x:1380,y:450},
        bounds:[R(120,340,1360,220)],
        zones:[{kind:'ice',rect:[320,340,900,220]},{kind:'gust',rect:[760,340,220,220],force:[0,-500],period:3.2}],
        bumpers:[{x:680,y:405,r:28,bounce:1.1,kind:'snowman'},{x:1000,y:495,r:28,bounce:1.1,kind:'snowman'}],
        boxes:[{id:'b1',x:840,y:450}],deco:[]},
      {name:'Reindeer Crossing',par:3,tee:{x:230,y:450,dir:[1,0]},cup:{x:1380,y:450},
        bounds:[R(120,300,1360,300)],
        movers:[{kind:'slider',size:[22,100],from:[500,395],to:[500,505],period:2.6,art:'reindeer'},{kind:'slider',size:[22,100],from:[800,505],to:[800,395],period:2.2,art:'reindeer'},{kind:'slider',size:[22,100],from:[1100,395],to:[1100,505],period:3,art:'reindeer'}],
        boxes:[{id:'b1',x:650,y:450},{id:'b2',x:950,y:350}],deco:[{kind:'trees'}]},
      {name:'Snowball Fight',par:3,tee:{x:250,y:450,dir:[1,0]},cup:{x:1330,y:450},
        bounds:[P([[150,340],[560,340],[560,170],[1450,170],[1450,730],[560,730],[560,560],[150,560]])],
        bumpers:[{x:720,y:290,r:30,bounce:1.15,kind:'snowman'},{x:720,y:610,r:30,bounce:1.15,kind:'snowman'},{x:900,y:450,r:34,bounce:1.15,kind:'snowman'},{x:1080,y:280,r:30,bounce:1.15,kind:'snowman'},{x:1080,y:620,r:30,bounce:1.15,kind:'snowman'},{x:1200,y:450,r:22,kind:'bauble'}],
        boxes:[{id:'b1',x:900,y:270}],deco:[]},
      {name:'Frozen Lake Loop',par:3,tee:{x:250,y:450,dir:[1,0]},cup:{x:1350,y:450},
        bounds:[R(150,150,1300,600)],
        solids:[P(ellipse(800,450,420,160,32),{kind:'out'})],
        zones:[{kind:'ice',rect:[380,150,840,600]},{kind:'gust',rect:[650,150,300,130],force:[0,-480],period:3.4}],
        bumpers:[{x:800,y:690,r:26,kind:'snowman'}],
        boxes:[{id:'b1',x:800,y:215},{id:'b2',x:1000,y:690}],deco:[{kind:'skaters'}]},
      {name:'Chimney Pots',par:3,tee:{x:250,y:250,dir:[1,0]},cup:{x:1000,y:650},
        bounds:[lane([[150,250],[1450,250]],220),lane([[150,650],[1450,650]],220)],
        teleports:[{id:'pot-1',in:[700,250,30],out:[220,650,1,0]},{id:'pot-2',in:[1300,250,30],out:[1380,650,-1,0]}],
        solids:[R(560,560,60,60,{kind:'present'})],
        bumpers:[{x:1160,y:700,r:22,kind:'bauble'}],
        boxes:[{id:'b1',x:1000,y:200},{id:'b2',x:760,y:690}],deco:[{kind:'roofTiles'},{kind:'chimney',x:700,y:250},{kind:'chimney',x:1300,y:250},{kind:'fireplace',x:1060,y:650}]},
      {name:'Toy Factory',par:3,tee:{x:250,y:700,dir:[1,0]},cup:{x:1360,y:200},
        bounds:[lane([[150,700],[800,700],[800,200],[1450,200]],200)],
        zones:[{kind:'boost',rect:[700,360,200,140],force:[0,-2200],art:'arrows'}],
        movers:[{kind:'rotor',x:1100,y:200,len:52,arms:4,width:16,speed:1.6,art:'toyWindmill'}],
        solids:[R(450,600,50,50,{kind:'present'}),R(1260,250,50,50,{kind:'present'})],
        boxes:[{id:'b1',x:800,y:600}],deco:[{kind:'workshopSign',x:400,y:600}]},
      {name:'Sledge Hill',par:3,tee:{x:250,y:200,dir:[1,0]},cup:{x:1360,y:650},
        bounds:[lane([[150,200],[700,200],[1000,650],[1450,650]],240)],
        zones:[{kind:'slope',rect:[600,100,500,640],force:[180,300],art:'downhill'},{kind:'ice',rect:[1050,530,200,240]}],
        bumpers:[{x:1200,y:650,r:26,kind:'snowman'}],
        boxes:[{id:'b1',x:880,y:440}],deco:[{kind:'trees'}]},
      {name:'Present Maze',par:4,tee:{x:260,y:600,dir:[0,-1]},cup:{x:1340,y:250},
        bounds:[R(150,150,1300,600)],
        solids:[R(400,150,70,420,{kind:'present'}),R(650,330,70,420,{kind:'present'}),R(900,150,70,420,{kind:'present'}),R(1150,330,70,420,{kind:'present'})],
        bumpers:[{x:560,y:660,r:20,kind:'bauble'},{x:1060,y:660,r:20,kind:'bauble'}],
        boxes:[{id:'b1',x:560,y:250},{id:'b2',x:1060,y:250}],deco:[]},
      {name:'Northern Lights',par:2,tee:{x:230,y:450,dir:[1,0]},cup:{x:1380,y:450},
        bounds:[R(120,320,1360,260)],
        zones:[{kind:'gust',rect:[400,320,250,260],force:[0,480],period:3},{kind:'gust',rect:[900,320,250,260],force:[0,-480],period:3.4},{kind:'water',rect:[650,320,250,50],art:'river'},{kind:'water',rect:[650,530,250,50],art:'river'}],
        boxes:[{id:'b1',x:775,y:450}],deco:[{kind:'trees'}]},
      {name:'Stocking Drop',par:2,tee:{x:330,y:450,dir:[1,0]},cup:{x:1150,y:450},
        bounds:[P([[360,250],[1200,250],[1330,380],[1330,520],[1200,650],[360,650],[230,520],[230,380]])],
        bumpers:[{x:1050,y:350,r:26,kind:'snowman'},{x:1050,y:550,r:26,kind:'snowman'},{x:1250,y:450,r:26,kind:'snowman'},{x:800,y:450,r:30,bounce:1.1,kind:'snowman'}],
        zones:[{kind:'ice',circle:[800,450,160]}],
        boxes:[{id:'b1',x:800,y:310}],deco:[{kind:'fireplace',x:1200,y:450}]},
      {name:'Sleigh Bells Finale',par:3,tee:{x:260,y:450,dir:[0,1]},cup:{x:1340,y:450},
        bounds:[R(120,120,1360,620)],
        solids:[R(400,320,800,260,{kind:'out'})],
        zones:[{kind:'water',rect:[820,580,150,160],art:'river'}],
        ramps:[{rect:[720,600,70,120],dir:[1,0],lift:.44,art:'skiJump'}],
        movers:[{kind:'slider',size:[26,100],from:[600,220],to:[1000,220],period:3.8,art:'reindeer'}],
        bumpers:[{x:1340,y:640,r:26,kind:'snowman'}],
        boxes:[{id:'b1',x:800,y:170},{id:'b2',x:1100,y:660}],deco:[{kind:'trees'}]}
    ]
  });

  return {registerTheme,themes,order,allHoles,buildCourse,lengths,holeHazards,helpers:{R,P,bar,ellipse,lane}};
});
