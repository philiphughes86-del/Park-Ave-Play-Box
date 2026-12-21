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
      {name:'Kick-Off',par:2,tee:{x:230,y:450,dir:[1,0]},cup:{x:1350,y:450},
        bounds:[R(120,250,1360,400)],
        solids:[R(745,295,30,70,{kind:'defender'}),R(745,415,30,70,{kind:'defender'}),R(745,535,30,70,{kind:'defender'})],
        zones:[{kind:'sprinkler',circle:[1080,450,80],force:1100,speed:1.6,spread:.7}],
        boxes:[{id:'b1',x:760,y:272}],deco:[{kind:'centreCircle',x:800,y:450,r:110},{kind:'halfway',x:800}]},
      {name:'The Wall',par:3,tee:{x:300,y:450,dir:[1,0]},cup:{x:1355,y:450},
        bounds:[R(150,140,1300,620)],
        solids:[R(1320,360,80,12,{kind:'post'}),R(1320,528,80,12,{kind:'post'}),R(1388,360,12,180,{kind:'post'}),R(560,180,30,70,{kind:'defender'}),R(560,650,30,70,{kind:'defender'})],
        movers:[{kind:'slider',size:[26,170],from:[1080,290],to:[1080,610],period:3.6,art:'wall'}],
        boxes:[{id:'b1',x:700,y:200},{id:'b2',x:700,y:700}],deco:[{kind:'box18',x:1450,y:450}]},
      {name:'Corner Kick',par:3,tee:{x:260,y:250,dir:[1,0]},cup:{x:1300,y:700},
        bounds:[P([[150,120],[1450,120],[1450,800],[1150,800],[1150,380],[150,380]])],
        bumpers:[{x:1420,y:150,r:28,bounce:1.25,kind:'cornerFlag'},{x:1150,y:380,r:16,bounce:1.2,kind:'cornerFlag'}],
        solids:[R(600,170,30,70,{kind:'defender'}),R(900,260,30,70,{kind:'defender'})],
        zones:[{kind:'sprinkler',circle:[1300,600,75],force:1000,speed:-1.4,spread:.7}],
        boxes:[{id:'b1',x:1300,y:450}],deco:[{kind:'cornerArc',x:1450,y:120}]},
      {name:'Penalty!',par:2,tee:{x:470,y:450,dir:[1,0]},cup:{x:1232,y:450},
        bounds:[R(300,150,1000,600)],
        solids:[R(1180,355,90,12,{kind:'post'}),R(1180,533,90,12,{kind:'post'}),R(1258,355,12,190,{kind:'post'})],
        movers:[{kind:'slider',size:[24,74],from:[1125,395],to:[1125,505],period:2.2,art:'keeper'}],
        bumpers:[{x:900,y:250,r:22,bounce:1.2,kind:'ball'},{x:900,y:650,r:22,bounce:1.2,kind:'ball'}],
        boxes:[{id:'b1',x:700,y:230}],deco:[{kind:'penaltySpot',x:470,y:450},{kind:'box6',x:1300,y:450}]},
      {name:'The Terrace',par:3,tee:{x:260,y:690,dir:[1,0]},cup:{x:1320,y:230},
        bounds:[R(150,120,1300,660)],
        zones:[{kind:'slope',rect:[150,120,1300,250],force:[0,640],art:'terrace'},{kind:'boost',rect:[600,620,120,60],force:[2600,0],art:'arrows'}],
        solids:[R(820,430,90,160,{kind:'dugout'})],
        boxes:[{id:'b1',x:450,y:470}],deco:[{kind:'stand',y:120}]},
      {name:'Trophy Parade',par:4,tee:{x:260,y:210,dir:[1,0]},cup:{x:1330,y:690},
        bounds:[R(150,100,1300,700)],
        solids:[R(150,320,1000,24),R(450,555,1000,24)],
        movers:[{kind:'rotor',x:800,y:450,len:100,arms:4,width:16,speed:1.7,art:'turnstile'}],
        zones:[{kind:'boost',rect:[600,620,120,120],force:[2400,0],art:'arrows'}],
        bumpers:[{x:1400,y:610,r:20,kind:'ball'}],
        boxes:[{id:'b1',x:1300,y:450},{id:'b2',x:300,y:700}],deco:[{kind:'trophy',x:1330,y:690}]}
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
        boxes:[{id:'b1',x:950,y:330}],deco:[{kind:'grid',x:260},{kind:'kerbs',top:300,bottom:600}]},
      {name:'The Chicane',par:3,tee:{x:230,y:310,dir:[1,0]},cup:{x:1380,y:590},
        bounds:[P([[120,140],[760,140],[980,420],[1480,420],[1480,760],[840,760],[620,480],[120,480]])],
        solids:[P([[740,330],[790,330],[900,560],[850,560]],{kind:'kerb'})],
        zones:[{kind:'sand',rect:[1180,650,200,110],art:'gravel'}],
        bumpers:[{x:1450,y:450,r:24,kind:'tyres'}],
        boxes:[{id:'b1',x:540,y:180}],deco:[{kind:'kerbEdges'}]},
      {name:'Hairpin',par:3,tee:{x:240,y:270,dir:[1,0]},cup:{x:250,y:630},
        bounds:[R(120,120,1360,660)],
        solids:[R(120,430,1030,40,{kind:'pitWall'})],
        zones:[{kind:'slope',rect:[1250,120,230,660],force:[-560,0],art:'banking'}],
        bumpers:[{x:1440,y:160,r:30,kind:'tyres'},{x:1440,y:740,r:30,kind:'tyres'}],
        boxes:[{id:'b1',x:700,y:620}],deco:[{kind:'kerbEdges'}]},
      {name:'Pit Stop',par:3,tee:{x:220,y:275,dir:[1,0]},cup:{x:800,y:690},
        bounds:[R(120,150,1360,610)],
        solids:[R(350,400,900,120,{kind:'pitWall'})],
        zones:[{kind:'mud',rect:[350,520,900,240],art:'speedLimit'},{kind:'lights',rect:[1290,300,120,120],force:[0,2800],period:3.4,on:.5}],
        movers:[{kind:'slider',size:[18,80],from:[600,600],to:[600,680],period:2.6,art:'lollipop'},{kind:'slider',size:[18,80],from:[1000,680],to:[1000,600],period:2.6,art:'lollipop'}],
        boxes:[{id:'b1',x:900,y:200}],deco:[{kind:'pitBoxes',y:700}]},
      {name:'The Tunnel',par:3,tee:{x:230,y:600,dir:[1,0]},cup:{x:1360,y:260},
        bounds:[R(120,150,600,600),R(880,150,600,600)],
        teleports:[{id:'tunnel',in:[640,240,30],out:[930,640,1,0]}],
        movers:[{kind:'slider',size:[22,90],from:[520,240],to:[520,330],period:2.4,art:'marshal'}],
        bumpers:[{x:1300,y:330,r:24,kind:'tyres'},{x:1420,y:200,r:24,kind:'tyres'},{x:1150,y:450,r:30,kind:'tyres'}],
        boxes:[{id:'b1',x:300,y:250}],deco:[{kind:'tunnelMouth',x:640,y:240},{kind:'tunnelExit',x:900,y:640},{kind:'harbour',x:800}]},
      {name:'Chequered Flag',par:3,tee:{x:620,y:680,dir:[-1,0]},cup:{x:1230,y:610},
        bounds:[P(ellipse(800,450,690,340,40))],
        solids:[P(ellipse(800,450,420,130,28),{kind:'island'}),R(792,580,16,210,{kind:'pitWall',low:true})],
        ramps:[{rect:[690,640,60,110],dir:[1,0],lift:.38,art:'ramp'}],
        bumpers:[{x:1120,y:690,r:30,bounce:1.25,kind:'tyres'},{x:1180,y:530,r:26,bounce:1.25,kind:'tyres'}],
        zones:[{kind:'sand',poly:[[1330,280],[1480,380],[1480,520],[1330,620],[1300,450]],art:'gravel'}],
        boxes:[{id:'b1',x:120+80,y:450}],deco:[{kind:'finishLine',x:1080}]}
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
        bounds:[R(120,280,1360,340)],
        zones:[{kind:'ice',rect:[480,280,600,340]},{kind:'gust',rect:[640,280,240,340],force:[0,560],period:3}],
        bumpers:[{x:1170,y:450,r:34,bounce:1.1,kind:'snowman'}],
        solids:[bar(900,300,960,380,14,{kind:'candy'}),bar(900,600,960,520,14,{kind:'candy'})],
        boxes:[{id:'b1',x:780,y:320}],deco:[{kind:'trees'}]},
      {name:'Candy Cane Lane',par:3,tee:{x:270,y:690,dir:[0,-1]},cup:{x:1350,y:200},
        bounds:[R(150,120,1300,660)],
        solids:[bar(470,120,470,560,22,{kind:'candy'}),bar(810,780,810,340,22,{kind:'candy'}),bar(1150,120,1150,560,22,{kind:'candy'})],
        bumpers:[{x:640,y:180,r:22,kind:'bauble'},{x:980,y:720,r:22,kind:'bauble'}],
        zones:[{kind:'gust',rect:[832,120,296,420],force:[-520,0],period:3.6}],
        boxes:[{id:'b1',x:300,y:200},{id:'b2',x:1000,y:200}],deco:[{kind:'lamps'}]},
      {name:'Frozen Pond',par:3,tee:{x:300,y:450,dir:[1,0]},cup:{x:1310,y:450},
        bounds:[P([[320,120],[1280,120],[1440,280],[1440,620],[1280,780],[320,780],[160,620],[160,280]])],
        zones:[{kind:'ice',circle:[800,450,310]}],
        bumpers:[{x:800,y:450,r:40,bounce:1.1,kind:'snowman'},{x:690,y:300,r:26,kind:'snowman'},{x:910,y:600,r:26,kind:'snowman'}],
        solids:[R(1180,380,22,140,{kind:'present'})],
        boxes:[{id:'b1',x:800,y:180}],deco:[{kind:'skaters'}]},
      {name:'Santa’s Workshop',par:3,tee:{x:280,y:450,dir:[1,0]},cup:{x:1320,y:450},
        bounds:[R(150,150,1300,600)],
        solids:[R(700,150,200,170,{kind:'workshop'}),R(700,580,200,170,{kind:'workshop'}),R(1180,300,60,60,{kind:'present'}),R(1180,540,60,60,{kind:'present'})],
        movers:[{kind:'rotor',x:800,y:450,len:160,arms:4,width:22,speed:1.25,art:'toyWindmill'}],
        boxes:[{id:'b1',x:400,y:220}],deco:[{kind:'workshopSign',x:800,y:235}]},
      {name:'Down the Chimney',par:3,tee:{x:250,y:250,dir:[1,0]},cup:{x:1300,y:650},
        bounds:[R(150,110,1300,280),R(150,500,1300,280)],
        teleports:[{id:'chimney',in:[1290,250,32],out:[260,640,1,0]}],
        movers:[{kind:'slider',size:[22,100],from:[900,200],to:[900,300],period:2.8,art:'reindeer'}],
        solids:[R(700,560,70,70,{kind:'present'}),R(980,680,70,70,{kind:'present'})],
        bumpers:[{x:1380,y:560,r:24,kind:'bauble'}],
        boxes:[{id:'b1',x:600,y:330}],deco:[{kind:'roofTiles'},{kind:'fireplace',x:1360,y:650},{kind:'chimney',x:1290,y:250}]},
      {name:'Sleigh Ride',par:3,tee:{x:230,y:450,dir:[1,0]},cup:{x:1380,y:640},
        bounds:[R(120,120,1360,660)],
        zones:[{kind:'water',rect:[700,210,160,570],art:'river'},{kind:'slope',rect:[120,120,460,660],force:[180,0],art:'downhill'}],
        ramps:[{rect:[560,560,70,120],dir:[1,0],lift:.44,art:'skiJump'}],
        solids:[bar(700,210,860,210,10,{kind:'bridgeRail'})],
        bumpers:[{x:1150,y:400,r:30,kind:'snowman'}],
        boxes:[{id:'b1',x:780,y:165}],deco:[{kind:'bridge',x:780,y:165}]}
    ]
  });

  return {registerTheme,themes,order,allHoles,buildCourse,helpers:{R,P,bar,ellipse}};
});
