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
  // Course lengths the host can pick. 'mixed9' takes holes 1, 3 and 5 or 2, 4 and 6 of each theme.
  function buildCourse(kind,themeId,seed=0){
    if(kind==='theme6')return themes[themeId].holes.slice();
    if(kind==='mixed9'){const off=seed%2;return order.flatMap(id=>themes[id].holes.filter((h,i)=>i%2===off))}
    if(kind==='full18')return allHoles();
    throw Error('Unknown course '+kind);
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
        boxes:[{id:'b1',x:1300,y:450},{id:'b2',x:300,y:690}],deco:[{kind:'trophy',x:1330,y:690}]}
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
        teleports:[{id:'tunnel',in:[640,240,30],out:[930,640,1,0]}],
        bumpers:[{x:600,y:430,r:24,kind:'tyres'},{x:1150,y:600,r:26,kind:'tyres'},{x:1310,y:430,r:24,kind:'tyres'}],
        boxes:[{id:'b1',x:600,y:600},{id:'b2',x:1400,y:560}],deco:[{kind:'tunnelMouth',x:640,y:240},{kind:'tunnelExit',x:900,y:640},{kind:'harbour',x:800}]},
      {name:'Chequered Flag',par:4,tee:{x:880,y:680,dir:[-1,0]},cup:{x:1140,y:660},
        bounds:[P(ellipse(800,450,690,340,40))],
        solids:[P(ellipse(800,450,420,130,28),{kind:'island'}),R(990,545,20,250,{kind:'pitWall'})],
        ramps:[{rect:[600,150,60,160],dir:[1,0],lift:.38,art:'ramp'}],
        bumpers:[{x:1355,y:450,r:26,bounce:1.25,kind:'tyres'}],
        zones:[{kind:'sand',rect:[700,110,150,230],art:'gravel'}],
        boxes:[{id:'b1',x:200,y:450},{id:'b2',x:1150,y:240}],deco:[{kind:'finishLine',x:1060}]}
    ]
  });

  // ===================== WINTER WONDERLAND (Christmas) =====================
  registerTheme({
    id:'christmas',name:'Winter Wonderland',tagline:'Ice, snowmen and Santa’s busiest workshop',
    palette:{grass:'#e9f2fb',grass2:'#dbe8f5',wall:'#b3262e',wallTop:'#f4f4f4',line:'#ffffff',accent:'#2f9e44',sky:'#0b1a2e',ice:'#9fd8f5'},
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
        boxes:[{id:'b1',x:780,y:210},{id:'b2',x:1000,y:600}],deco:[{kind:'bridge',x:780,y:210}]}
    ]
  });

  return {registerTheme,themes,order,allHoles,buildCourse,helpers:{R,P,bar,ellipse,lane}};
});
