'use strict';
// Park Golf canvas renderer (prototype 0.1): draws a hole, balls, aim lines and effects
// from the same data the physics uses. Theme look comes from the theme palette and the
// `kind`/`art` labels on each element, so a new theme mostly needs new palette entries.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ParkGolfRender=api;})(typeof self!=='undefined'?self:this,function(){
  const TAU=Math.PI*2;
  function rnd(seed){let a=seed>>>0||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
  const poly=(g,pts)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()};
  const shapePath=(g,s)=>{if(s.circle){g.beginPath();g.arc(s.circle[0],s.circle[1],s.circle[2],0,TAU)}else if(s.rect){g.beginPath();g.rect(...s.rect)}else poly(g,s.poly)};
  const rr=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h)};
  const bboxOf=pts=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[x,y]of pts){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}return{x0,y0,x1,y1}};
  const sPts=s=>s.rect?[[s.rect[0],s.rect[1]],[s.rect[0]+s.rect[2],s.rect[1]],[s.rect[0]+s.rect[2],s.rect[1]+s.rect[3]],[s.rect[0],s.rect[1]+s.rect[3]]]:s.poly;

  // ---------- scenery outside the course ----------
  function scenery(g,theme,seed,backdrop){if(backdrop){g.drawImage(backdrop,0,0,1600,900);return}const p=theme.palette,r=rnd(seed);
    if(theme.id==='football'){g.fillStyle='#14070b';g.fillRect(0,0,1600,900);
      // stands: rows of red seats with a crowd
      for(let row=0;row<26;row++){const y=row*36;g.fillStyle=row%2?'#5c0d18':'#4a0a14';g.fillRect(0,y,1600,36);
        for(let x=0;x<1600;x+=14){const c=r();if(c<.55){g.fillStyle=(p.crowd||['#c8102e','#ffffff','#f6eb61','#c8102e','#e8e8e8','#ff8a96'])[Math.floor(r()*6)];g.beginPath();g.arc(x+r()*6,y+12+r()*10,4.2,0,TAU);g.fill()}}}
      const grad=g.createRadialGradient(800,450,200,800,450,900);grad.addColorStop(0,'rgba(255,255,255,0.06)');grad.addColorStop(1,'rgba(0,0,0,0.55)');g.fillStyle=grad;g.fillRect(0,0,1600,900)}
    else if(theme.id==='racing'){g.fillStyle=p.verge;g.fillRect(0,0,1600,900);
      for(let i=0;i<1600;i+=40){g.fillStyle=i%80?'rgba(255,255,255,.035)':'rgba(0,0,0,.05)';g.fillRect(i,0,40,900)}
      g.fillStyle='#c9b48a';for(let i=0;i<900;i++){g.globalAlpha=.25;g.fillRect(r()*1600,r()*900,3,3)}g.globalAlpha=1;
      // grandstand strip top and bottom
      for(const y0 of [0,872]){g.fillStyle='#1b1f27';g.fillRect(0,y0,1600,28);for(let x=0;x<1600;x+=10){g.fillStyle=['#e10600','#fff','#1e5bd6','#ffd400'][Math.floor(r()*4)];g.globalAlpha=.7;g.fillRect(x,y0+8+r()*10,5,5)}g.globalAlpha=1}}
    else if(theme.id==='christmas'){const grad=g.createLinearGradient(0,0,0,900);grad.addColorStop(0,'#0b1a2e');grad.addColorStop(1,'#16324f');g.fillStyle=grad;g.fillRect(0,0,1600,900);
      for(let i=0;i<70;i++){const x=r()*1600,y=r()*900,s=18+r()*26;tree(g,x,y,s)}
      g.fillStyle='#fff';for(let i=0;i<260;i++){g.globalAlpha=.3+r()*.6;g.beginPath();g.arc(r()*1600,r()*900,1+r()*2.2,0,TAU);g.fill()}g.globalAlpha=1}
    else{g.fillStyle=p.sky||'#111';g.fillRect(0,0,1600,900)}
  }
  function tree(g,x,y,s){g.fillStyle='#0f4d2a';for(let k=0;k<3;k++){g.beginPath();g.moveTo(x,y-s+k*s*.35);g.lineTo(x-s*.55+k*4,y+k*s*.35-s*.1);g.lineTo(x+s*.55-k*4,y+k*s*.35-s*.1);g.closePath();g.fill()}g.fillStyle='#fff';g.globalAlpha=.8;g.beginPath();g.moveTo(x,y-s);g.lineTo(x-s*.2,y-s*.6);g.lineTo(x+s*.2,y-s*.6);g.fill();g.globalAlpha=1}

  // ---------- course surface ----------
  function surface(g,hole,theme){const p=theme.palette;
    g.save();g.beginPath();for(const b of hole.bounds){if(b.rect)g.rect(...b.rect);else{b.poly.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()}}g.clip();
    g.fillStyle=p.grass;g.fillRect(0,0,1600,900);
    if(theme.id==='football'){for(let x=0;x<1600;x+=80){g.fillStyle=(x/80)%2?p.grass2:p.grass;g.fillRect(x,0,80,900)}}
    else if(theme.id==='racing'){const r=rnd(5);for(let i=0;i<5000;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.04)':'rgba(0,0,0,.08)';g.fillRect(r()*1600,r()*900,2,2)}
      g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=26;g.setLineDash([]);}
    else if(theme.id==='christmas'){const r=rnd(9);for(let i=0;i<900;i++){g.fillStyle='rgba(150,180,220,.18)';g.beginPath();g.arc(r()*1600,r()*900,1+r()*3,0,TAU);g.fill()}
      for(let i=0;i<120;i++){g.fillStyle='rgba(255,255,255,.9)';const x=r()*1600,y=r()*900;g.fillRect(x,y,2,2)}}
    // zones
    for(const z of hole.zones||[])zone(g,z,theme);
    for(const d of hole.deco||[])decoUnder(g,d,hole,theme);
    g.restore();
  }
  function zone(g,z,theme){g.save();shapePath(g,z);
    if(z.kind==='ice'){const b=z.circle?{x0:z.circle[0]-z.circle[2],y0:z.circle[1]-z.circle[2],x1:z.circle[0]+z.circle[2],y1:z.circle[1]+z.circle[2]}:bboxOf(sPts(z));
      const gr=g.createLinearGradient(b.x0,b.y0,b.x1,b.y1);gr.addColorStop(0,'#bfe6fb');gr.addColorStop(.5,'#8fd0f2');gr.addColorStop(1,'#c9ecff');g.fillStyle=gr;g.fill();g.clip();
      g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=3;for(let i=-900;i<1600;i+=70){g.beginPath();g.moveTo(i,b.y0);g.lineTo(i+180,b.y1);g.stroke()}g.restore();g.save();shapePath(g,z);g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=4;g.stroke()}
    else if(z.kind==='sand'){g.fillStyle='#d8c089';g.fill();g.clip();const r=rnd(3);for(let i=0;i<500;i++){g.fillStyle=r()<.5?'#b99d63':'#efe0b4';g.fillRect(r()*1600,r()*900,3,3)}}
    else if(z.kind==='mud'){g.fillStyle=theme.id==='racing'?'rgba(30,90,214,.22)':'#6b4a2b';g.fill();g.clip();g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=8;for(let i=0;i<3000;i+=40){g.beginPath();g.moveTo(i,0);g.lineTo(i-900,900);g.stroke()}
      if(z.art==='speedLimit'){const b=bboxOf(sPts(z));sign(g,b.x0+60,b.y0+50,'60')}}
    else if(z.kind==='water'){const b=bboxOf(sPts(z));const gr=g.createLinearGradient(b.x0,0,b.x1,0);gr.addColorStop(0,'#1c5d99');gr.addColorStop(.5,'#2f86c9');gr.addColorStop(1,'#1c5d99');g.fillStyle=gr;g.fill();g.clip();
      g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=3;for(let y=b.y0;y<b.y1;y+=28){g.beginPath();for(let x=b.x0;x<=b.x1;x+=8)g.lineTo(x,y+Math.sin(x*.08+y)*4);g.stroke()}
      if(theme.id==='christmas'){g.fillStyle='rgba(255,255,255,.85)';const r=rnd(4);for(let i=0;i<10;i++){const x=b.x0+r()*(b.x1-b.x0),y=b.y0+r()*(b.y1-b.y0);poly(g,[[x,y],[x+22,y+4],[x+16,y+16],[x-4,y+12]]);g.fill()}}}
    else if(z.kind==='slope'){g.fillStyle='rgba(0,0,0,.12)';g.fill();g.clip();const b=bboxOf(sPts(z));const[fx,fy]=z.force,l=Math.hypot(fx,fy),ux=fx/l,uy=fy/l;
      if(z.art==='terrace'){for(let y=b.y0;y<b.y1;y+=26){g.fillStyle=((y-b.y0)/26)%2?'rgba(0,0,0,.10)':'rgba(255,255,255,.05)';g.fillRect(b.x0,y,b.x1-b.x0,26)}}
      g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=5;g.lineCap='round';
      for(let x=b.x0+40;x<b.x1;x+=110)for(let y=b.y0+40;y<b.y1;y+=110){chev(g,x,y,ux,uy,16)}}
    else if(z.kind==='boost'){const b=bboxOf(sPts(z));const[fx,fy]=z.force,l=Math.hypot(fx,fy),ux=fx/l,uy=fy/l;
      const gr=g.createLinearGradient(b.x0,b.y0,b.x1,b.y1);const col=theme.id==='racing'?['#00c2ff','#7ae3ff']:theme.id==='christmas'?['#2f9e44','#8ce99a']:['#ffffff','#b2f2bb'];gr.addColorStop(0,col[0]);gr.addColorStop(1,col[1]);g.fillStyle=gr;g.globalAlpha=.85;rr(g,b.x0,b.y0,b.x1-b.x0,b.y1-b.y0,10);g.fill();g.globalAlpha=1;
      g.strokeStyle=theme.id==='football'?'#c8102e':'#fff';g.lineWidth=6;g.lineCap='round';const cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;for(let k=-1;k<=1;k++)chev(g,cx+ux*k*28,cy+uy*k*28,ux,uy,14);
      if(z.art==='drs'){g.fillStyle='#fff';g.font='800 20px sans-serif';g.textAlign='center';g.fillText('DRS',cx,b.y0-8)}}
    else if(z.kind==='sprinkler'){const[cx,cy,r]=z.circle;const gr=g.createRadialGradient(cx,cy,4,cx,cy,r);gr.addColorStop(0,'rgba(20,70,40,.45)');gr.addColorStop(1,'rgba(20,70,40,.12)');g.fillStyle=gr;g.fill();g.strokeStyle='rgba(165,216,255,.7)';g.lineWidth=3;g.setLineDash([8,8]);g.beginPath();g.arc(cx,cy,r,0,TAU);g.stroke();g.setLineDash([]);
      g.fillStyle='#5c636a';g.beginPath();g.arc(cx,cy,9,0,TAU);g.fill();g.fillStyle='#ced4da';g.beginPath();g.arc(cx,cy,5,0,TAU);g.fill()}
    else if(z.kind==='lights'){const b=bboxOf(sPts(z));const[fx,fy]=z.force,l=Math.hypot(fx,fy),ux=fx/l,uy=fy/l;g.fillStyle='rgba(20,20,24,.55)';rr(g,b.x0,b.y0,b.x1-b.x0,b.y1-b.y0,10);g.fill();
      g.strokeStyle='rgba(255,255,255,.5)';g.setLineDash([12,10]);g.lineWidth=3;g.stroke();g.setLineDash([]);
      g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=6;g.lineCap='round';const cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;for(let k=-1;k<=1;k++)chev(g,cx+ux*k*28,cy+uy*k*28,ux,uy,14)}
    else if(z.kind==='gust'){g.fillStyle='rgba(160,200,235,.18)';g.fill();g.clip();const b=bboxOf(sPts(z));g.strokeStyle='rgba(120,160,200,.35)';g.lineWidth=3;g.lineCap='round';
      const[fx,fy]=z.force,l=Math.hypot(fx,fy),ux=fx/l,uy=fy/l;for(let x=b.x0+30;x<b.x1;x+=70)for(let y=b.y0+30;y<b.y1;y+=70){g.beginPath();g.moveTo(x-ux*12-uy*6,y-uy*12+ux*6);g.quadraticCurveTo(x,y,x+ux*14,y+uy*14);g.stroke()}}
    g.restore()}
  // live state of the timed theme elements; same maths as golf-physics.js zoneForce
  function liveZone(g,z,t){g.save();
    if(z.kind==='sprinkler'){const[cx,cy,r]=z.circle,a=t*(z.speed||1.6),sp=z.spread||.7;
      const gr=g.createRadialGradient(cx,cy,6,cx,cy,r);gr.addColorStop(0,'rgba(200,235,255,.95)');gr.addColorStop(.7,'rgba(120,195,255,.55)');gr.addColorStop(1,'rgba(120,195,255,.1)');g.fillStyle=gr;g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,r,a-sp,a+sp);g.closePath();g.fill();
      g.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<26;i++){const f=((t*1.7+i*.37)%1),aa=a+(((i*7)%11)/11-.5)*sp*1.6,rr2=r*f;g.globalAlpha=1-f;g.beginPath();g.arc(cx+Math.cos(aa)*rr2,cy+Math.sin(aa)*rr2,2.5,0,TAU);g.fill()}}
    else if(z.kind==='lights'){const b=bboxOf(sPts(z)),p=z.period||4,on=((t%p)+p)%p<p*(z.on??.5);const[fx,fy]=z.force,l=Math.hypot(fx,fy),ux=fx/l,uy=fy/l;
      if(on){g.globalAlpha=.55+.25*Math.sin(t*10);g.strokeStyle='#51cf66';g.lineWidth=7;g.lineCap='round';const cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;for(let k=-1;k<=1;k++)chev(g,cx+ux*k*28,cy+uy*k*28,ux,uy,14);g.globalAlpha=1}
      const px=b.x1+10,py=b.y0-6;g.fillStyle='#111';rr(g,px,py,26,58,8);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke();
      g.fillStyle=on?'#3b1d1d':'#ff2b2b';g.beginPath();g.arc(px+13,py+15,9,0,TAU);g.fill();g.fillStyle=on?'#2bff6a':'#1d3b25';g.beginPath();g.arc(px+13,py+43,9,0,TAU);g.fill()}
    else if(z.kind==='gust'){const k=Math.sin(Math.PI*t/(z.period||3))**2;if(k>.08){shapePath(g,z);g.clip();const b=bboxOf(sPts(z));const[fx,fy]=z.force,l=Math.hypot(fx,fy),ux=fx/l,uy=fy/l;
      g.strokeStyle='rgba(255,255,255,'+(.25+.6*k)+')';g.fillStyle='#fff';g.lineWidth=2.5;g.lineCap='round';const w=b.x1-b.x0,h=b.y1-b.y0;
      for(let i=0;i<26;i++){const ox=((i*97)%w),oy=((i*53)%h),d=(t*260*(.6+k))%(w+h);const x=b.x0+((ox+ux*d)%w+w)%w,y=b.y0+((oy+uy*d)%h+h)%h;g.beginPath();g.moveTo(x-ux*26*k,y-uy*26*k);g.lineTo(x,y);g.stroke();g.beginPath();g.arc(x,y,2.6,0,TAU);g.fill()}}}
    g.restore()}
  function chev(g,x,y,ux,uy,s){const px=-uy,py=ux;g.beginPath();g.moveTo(x-ux*s+px*s,y-uy*s+py*s);g.lineTo(x,y);g.lineTo(x-ux*s-px*s,y-uy*s-py*s);g.stroke()}
  function sign(g,x,y,t){g.fillStyle='#fff';g.beginPath();g.arc(x,y,26,0,TAU);g.fill();g.strokeStyle='#e10600';g.lineWidth=7;g.stroke();g.fillStyle='#111';g.font='900 22px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y+1)}

  function decoUnder(g,d,hole,theme){const p=theme.palette;g.save();g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=5;
    if(d.kind==='centreCircle'){g.beginPath();g.arc(d.x,d.y,d.r,0,TAU);g.stroke();g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(d.x,d.y,6,0,TAU);g.fill()}
    if(d.kind==='halfway'){g.beginPath();g.moveTo(d.x,0);g.lineTo(d.x,900);g.stroke()}
    if(d.kind==='penaltySpot'){g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.arc(d.x,d.y,7,0,TAU);g.fill();g.beginPath();g.arc(d.x,d.y,120,-.9,.9);g.stroke()}
    if(d.kind==='box18'){g.strokeRect(d.x-260,d.y-220,260,440);g.strokeRect(d.x-110,d.y-120,110,240)}
    if(d.kind==='box6'){g.strokeRect(d.x-340,d.y-250,340,500);g.strokeRect(d.x-150,d.y-130,150,260)}
    if(d.kind==='cornerArc'){g.beginPath();g.arc(d.x,d.y,50,Math.PI/2,Math.PI);g.stroke()}
    if(d.kind==='grid'){for(let k=0;k<4;k++){const x=d.x+160+k*90,y=k%2?400:500;g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=4;g.beginPath();g.moveTo(x,y-30);g.lineTo(x,y+30);g.moveTo(x,y-30);g.lineTo(x+40,y-30);g.moveTo(x,y+30);g.lineTo(x+40,y+30);g.stroke()}
      chequer(g,d.x-60,300,24,300)}
    if(d.kind==='finishLine'){chequer(g,d.x,450+130,26,800-580)}
    if(d.kind==='pitBoxes'){for(let x=420;x<1250;x+=130){g.strokeStyle='rgba(255,212,0,.65)';g.lineWidth=4;g.strokeRect(x,d.y-40,100,60)}}
    if(d.kind==='roofTiles'){const r=rnd(2);for(let y=120;y<390;y+=22)for(let x=150+(y/22%2)*20;x<1450;x+=40){g.fillStyle='rgba(120,40,40,'+(0.10+r()*.08)+')';g.fillRect(x,y,36,18)}}
    if(d.kind==='bridge'){g.fillStyle='#8b5a2b';g.fillRect(d.x-95,d.y-45,190,90);g.fillStyle='rgba(0,0,0,.2)';for(let x=d.x-95;x<d.x+95;x+=19)g.fillRect(x,d.y-45,3,90)}
    if(d.kind==='stand'){}
    if(d.kind==='lamps'){}
    g.restore()}
  function chequer(g,x,y,s,h){for(let j=0;j*s<h;j++)for(let i=0;i<2;i++){g.fillStyle=(i+j)%2?'#111':'#fff';g.fillRect(x+i*s,y+j*s,s,Math.min(s,h-j*s))}}

  // ---------- walls (course edge rim) ----------
  // Bound polygons describe the playable surface; the collision line is their edge.
  // Paint the entire rim on the non-playable side, including the rims of cut-outs.
  // A centred stroke used to cover 13 units of playable turf (more than a ball radius).
  function rims(g,hole,theme){const p=theme.palette;
    const kerb=theme.id==='racing';
    const rim=(b,inside)=>{const pts=sPts(b);g.save();g.lineJoin='round';
      poly(g,pts);
      if(!inside)g.rect(-100,-100,1800,1100);
      g.clip('evenodd');
      g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=18;g.shadowOffsetY=8;poly(g,pts);g.strokeStyle=p.wall;g.lineWidth=52;g.stroke();g.shadowColor='transparent';
      if(kerb){g.setLineDash([26,26]);g.strokeStyle=p.kerbA;g.lineWidth=40;poly(g,pts);g.stroke();g.lineDashOffset=26;g.strokeStyle=p.kerbB;g.stroke();g.setLineDash([])}
      else if(theme.id==='christmas'){g.setLineDash([22,22]);g.strokeStyle='#f4f4f4';g.lineWidth=40;poly(g,pts);g.stroke();g.setLineDash([])}
      g.strokeStyle=theme.id==='christmas'?'#12375d':'rgba(255,255,255,.45)';g.lineWidth=theme.id==='christmas'?16:6;poly(g,pts);g.stroke();g.restore()};
    for(const b of hole.bounds)rim(b,false);
    for(const s of hole.solids||[])if(s.kind==='out')rim(s,true);
  }

  // ---------- solids ----------
  function solid(g,s,theme){const p=theme.palette,pts=sPts(s),b=bboxOf(pts),w=b.x1-b.x0,h=b.y1-b.y0,cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;g.save();
    g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=12;g.shadowOffsetY=6;
    const k=s.kind||'wall';
    if(k==='defender'){rr(g,b.x0,b.y0,w,h,10);g.fillStyle='#c8102e';g.fill();g.shadowColor='transparent';g.fillStyle='#fff';g.fillRect(b.x0+4,cy-4,w-8,8);g.fillStyle='#f1c27d';g.beginPath();g.arc(cx,b.y0+12,9,0,TAU);g.fill();g.fillStyle='#3b2416';g.beginPath();g.arc(cx,b.y0+9,9,Math.PI,TAU);g.fill()}
    else if(k==='post'){rr(g,b.x0,b.y0,w,h,5);g.fillStyle='#ffffff';g.fill()}
    else if(k==='dugout'){rr(g,b.x0,b.y0,w,h,16);g.fillStyle='#1c2430';g.fill();g.shadowColor='transparent';g.fillStyle='rgba(160,220,255,.35)';rr(g,b.x0+8,b.y0+8,w-16,h*.45,10);g.fill();g.fillStyle='#c8102e';for(let y=b.y0+h*.6;y<b.y1-10;y+=18)rr(g,b.x0+12,y,w-24,12,5),g.fill()}
    else if(k==='pitWall'){poly(g,pts);g.fillStyle='#b9bec7';g.fill();g.shadowColor='transparent';g.save();poly(g,pts);g.clip();for(let x=b.x0;x<b.x1;x+=60){g.fillStyle=(x/60|0)%2?'#e10600':'#1b1f27';g.fillRect(x,b.y0,60,6);g.fillRect(x,b.y1-6,60,6)}g.restore()}
    else if(k==='kerb'){poly(g,pts);g.fillStyle='#fff';g.fill();g.shadowColor='transparent';g.save();poly(g,pts);g.clip();for(let y=b.y0-200;y<b.y1;y+=24){g.fillStyle='#e10600';g.beginPath();g.moveTo(b.x0-50,y);g.lineTo(b.x1+50,y+60);g.lineTo(b.x1+50,y+72);g.lineTo(b.x0-50,y+12);g.fill()}g.restore()}
    else if(k==='island'){poly(g,pts);g.fillStyle=p.verge||'#2b8a3e';g.fill();g.shadowColor='transparent';g.save();g.clip();g.lineWidth=28;g.setLineDash([18,18]);g.strokeStyle='#e10600';g.stroke();g.lineDashOffset=18;g.strokeStyle='#fff';g.stroke();g.restore();
      g.fillStyle='rgba(255,255,255,.9)';g.font='900 54px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('PARK AVE GP',cx,cy)}
    else if(k==='candy'){poly(g,pts);g.fillStyle='#fff';g.fill();g.shadowColor='transparent';g.save();poly(g,pts);g.clip();for(let i=-1000;i<1600;i+=36){g.strokeStyle='#d6262f';g.lineWidth=14;g.beginPath();g.moveTo(i,0);g.lineTo(i+900,900);g.stroke()}g.restore()}
    else if(k==='present'){rr(g,b.x0,b.y0,w,h,6);g.fillStyle=['#d6262f','#2f9e44','#1e5bd6','#f59f00'][Math.floor((b.x0+b.y0)/7)%4];g.fill();g.shadowColor='transparent';g.fillStyle='#ffd43b';g.fillRect(cx-5,b.y0,10,h);g.fillRect(b.x0,cy-5,w,10);g.beginPath();g.arc(cx-8,b.y0,8,0,TAU);g.arc(cx+8,b.y0,8,0,TAU);g.fill()}
    else if(k==='workshop'){rr(g,b.x0,b.y0,w,h,10);g.fillStyle='#8b5a2b';g.fill();g.shadowColor='transparent';g.fillStyle='rgba(0,0,0,.18)';for(let y=b.y0+12;y<b.y1;y+=22)g.fillRect(b.x0,y,w,3);g.fillStyle='#fff';rr(g,b.x0-6,b.y0-6,w+12,22,10);g.fill();g.fillStyle='#ffd43b';g.fillRect(cx-22,cy-18,44,36);g.fillStyle='#8b5a2b';g.fillRect(cx-2,cy-18,4,36);g.fillRect(cx-22,cy-2,44,4)}
    else if(k==='bridgeRail'){poly(g,pts);g.fillStyle='#8b5a2b';g.fill()}
    else{poly(g,pts);g.fillStyle=p.wall;g.fill();g.shadowColor='transparent';g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;g.stroke()}
    if(s.low){g.shadowColor='transparent';g.fillStyle='rgba(255,255,255,.9)';g.font='800 14px sans-serif';g.textAlign='center';g.save();g.translate(cx,cy);g.rotate(-Math.PI/2);g.fillText('JUMP IT',0,5);g.restore()}
    g.restore()}

  function bumper(g,b,theme){g.save();g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=10;g.shadowOffsetY=6;const{x,y,r}=b;
    if(b.kind==='tyres'){for(let k=0;k<1;k++){g.fillStyle='#16181c';g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}g.shadowColor='transparent';g.strokeStyle=['#e10600','#1e5bd6','#ffd400'][Math.floor(x+y)%3];g.lineWidth=r*.22;g.beginPath();g.arc(x,y,r*.68,0,TAU);g.stroke();g.fillStyle='#2b2f36';g.beginPath();g.arc(x,y,r*.38,0,TAU);g.fill()}
    else if(b.kind==='snowman'){g.fillStyle='#fff';g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.shadowColor='transparent';g.beginPath();g.arc(x,y-r*.15,r*.6,0,TAU);g.fillStyle='#f8fbff';g.fill();g.strokeStyle='rgba(120,150,190,.45)';g.lineWidth=2;g.stroke();
      g.fillStyle='#1b1b1b';g.beginPath();g.arc(x,y-r*.15,r*.36,0,TAU);g.fill();g.fillStyle='#d6262f';g.fillRect(x-r*.38,y-r*.2,r*.76,r*.12);g.fillStyle='#f76707';g.beginPath();g.moveTo(x,y-r*.15);g.lineTo(x+r*.5,y);g.lineTo(x,y+r*.0);g.fill()}
    else if(b.kind==='bauble'){const gr=g.createRadialGradient(x-r*.35,y-r*.35,2,x,y,r);gr.addColorStop(0,'#fff');gr.addColorStop(.25,'#ff6b6b');gr.addColorStop(1,'#a51111');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.shadowColor='transparent';g.fillStyle='#ffd43b';g.fillRect(x-5,y-r-6,10,8)}
    else if(b.kind==='cornerFlag'){g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.shadowColor='transparent';g.strokeStyle='#fff';g.lineWidth=3;g.stroke();g.fillStyle='#ddd';g.fillRect(x-2,y-r-14,4,r+14);g.fillStyle='#c8102e';poly(g,[[x+2,y-r-14],[x+26,y-r-6],[x+2,y-r+2]]);g.fill()}
    else if(b.kind==='ball'){g.fillStyle='#fff';g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.shadowColor='transparent';g.fillStyle='#111';for(let k=0;k<5;k++){const a=k/5*TAU;pent(g,x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,r*.22)}pent(g,x,y,r*.3)}
    else{g.fillStyle=theme.palette.accent;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.shadowColor='transparent';g.strokeStyle='#fff';g.lineWidth=4;g.stroke()}
    g.restore()}
  function pent(g,x,y,r){g.beginPath();for(let k=0;k<5;k++){const a=k/5*TAU-Math.PI/2;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.closePath();g.fill()}

  // ---------- movers ----------
  function sliderAt(m,t){const k=.5-.5*Math.cos(2*Math.PI*t/m.period+(m.phase||0));return{x:m.from[0]+(m.to[0]-m.from[0])*k,y:m.from[1]+(m.to[1]-m.from[1])*k}}
  function mover(g,m,t,theme){g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=14;g.shadowOffsetY=8;
    if(m.kind==='slider'){const c=sliderAt(m,t),[w,h]=m.size,x=c.x-w/2,y=c.y-h/2;
      // faint track
      g.save();g.shadowColor='transparent';g.strokeStyle='rgba(255,255,255,.16)';g.lineWidth=Math.min(w,h);g.lineCap='round';g.beginPath();g.moveTo(...m.from);g.lineTo(...m.to);g.stroke();g.restore();
      if(m.art==='wall'){const n=Math.max(2,Math.round(h/42));for(let k=0;k<n;k++){const yy=y+k*h/n;rr(g,x,yy+2,w,h/n-4,8);g.fillStyle='#c8102e';g.fill();g.save();g.shadowColor='transparent';g.fillStyle='#f1c27d';g.beginPath();g.arc(x+w/2,yy+h/n/2,7,0,TAU);g.fill();g.restore()}}
      else if(m.art==='keeper'){rr(g,x,y,w,h,10);g.fillStyle='#22b14c';g.fill();g.shadowColor='transparent';g.fillStyle='#ffe066';g.beginPath();g.arc(x+w/2,y+6,8,0,TAU);g.arc(x+w/2,y+h-6,8,0,TAU);g.fill();g.fillStyle='#f1c27d';g.beginPath();g.arc(x+w/2,y+h/2,9,0,TAU);g.fill()}
      else if(m.art==='safetyCar'){rr(g,x,y,w,h,12);g.fillStyle='#f2f2f2';g.fill();g.shadowColor='transparent';g.fillStyle='#ffb000';g.fillRect(x+4,y+h/2-6,w-8,12);g.fillStyle='#1b1f27';rr(g,x+8,y+10,w-16,14,4);g.fill();g.fillStyle='#ff8800';g.fillRect(x+6,y+2,w-12,5)}
      else if(m.art==='reindeer'){rr(g,x,y,w,h,10);g.fillStyle='#8b5a2b';g.fill();g.shadowColor='transparent';g.fillStyle='#d6262f';g.beginPath();g.arc(x+w/2,y+6,7,0,TAU);g.fill();g.strokeStyle='#5c3b1b';g.lineWidth=3;g.beginPath();g.moveTo(x+w/2,y+10);g.lineTo(x-8,y-6);g.moveTo(x+w/2,y+10);g.lineTo(x+w+8,y-6);g.stroke()}
      else{rr(g,x,y,w,h,8);g.fillStyle=m.art==='lollipop'?'#ffd400':m.art==='marshal'?'#ff8800':theme.palette.wall;g.fill();g.shadowColor='transparent';if(m.art==='lollipop'){g.fillStyle='#e10600';g.beginPath();g.arc(x+w/2,y+12,12,0,TAU);g.fill();g.fillStyle='#fff';g.font='900 10px sans-serif';g.textAlign='center';g.fillText('STOP',x+w/2,y+15)}}}
    if(m.kind==='rotor'){const a0=(m.phase||0)+m.speed*t;
      for(let k=0;k<m.arms;k++){const a=a0+k*TAU/m.arms;g.save();g.translate(m.x,m.y);g.rotate(a);
        if(m.art==='toyWindmill'){rr(g,0,-m.width/2,m.len,m.width,m.width/2);g.fillStyle='#fff';g.fill();g.save();g.clip();for(let i=-30;i<m.len;i+=24){g.fillStyle=k%2?'#d6262f':'#2f9e44';g.beginPath();g.moveTo(i,-m.width);g.lineTo(i+12,-m.width);g.lineTo(i+24,m.width);g.lineTo(i+12,m.width);g.fill()}g.restore()}
        else{rr(g,0,-m.width/2,m.len,m.width,m.width/2);const gr=g.createLinearGradient(0,-m.width/2,0,m.width/2);gr.addColorStop(0,'#e9ecef');gr.addColorStop(1,'#868e96');g.fillStyle=gr;g.fill()}
        g.restore()}
      g.shadowColor='transparent';g.fillStyle=m.art==='toyWindmill'?'#ffd43b':'#c8102e';g.beginPath();g.arc(m.x,m.y,m.width*.9,0,TAU);g.fill();g.strokeStyle='#fff';g.lineWidth=3;g.stroke()}
    g.restore()}

  function features(g,hole,theme,t){
    for(const rp of hole.ramps||[]){const b=bboxOf(sPts(rp));g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=10;g.shadowOffsetX=8;const gr=g.createLinearGradient(b.x0,0,b.x1,0);gr.addColorStop(0,theme.id==='christmas'?'#dbe8f5':'#6c727c');gr.addColorStop(1,theme.id==='christmas'?'#ffffff':'#c4c9d1');g.fillStyle=gr;rr(g,b.x0,b.y0,b.x1-b.x0,b.y1-b.y0,6);g.fill();g.shadowColor='transparent';g.strokeStyle=theme.palette.accent;g.lineWidth=5;g.lineCap='round';const cy=(b.y0+b.y1)/2;for(let k=0;k<2;k++)chev(g,b.x0+24+k*22,cy,rp.dir[0],rp.dir[1],14);g.restore()}
    for(const tp of hole.teleports||[]){const[x,y,r]=tp.in;g.save();
      if(theme.id==='christmas'){g.fillStyle='#8b2f1f';g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=12;rr(g,x-r-14,y-r-14,(r+14)*2,(r+14)*2,6);g.fill();g.shadowColor='transparent';g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=2;for(let yy=y-r-14;yy<y+r+14;yy+=12){g.beginPath();g.moveTo(x-r-14,yy);g.lineTo(x+r+14,yy);g.stroke()}g.fillStyle='#fff';rr(g,x-r-18,y-r-20,(r+18)*2,14,7);g.fill()}
      else{g.fillStyle='#2b2f36';g.beginPath();g.arc(x,y,r+16,0,TAU);g.fill();g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=3;g.stroke()}
      const gr=g.createRadialGradient(x,y,2,x,y,r);gr.addColorStop(0,'#000');gr.addColorStop(1,'#222');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
      const[ox,oy]=tp.out;g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=4;g.setLineDash([2,12]);g.lineCap='round';g.beginPath();g.arc(ox,oy,22,0,TAU);g.stroke();g.setLineDash([]);g.restore()}
    for(const bx of hole.boxes||[]){if(bx.taken)continue;g.save();g.translate(bx.x,bx.y);g.rotate(Math.sin(t*2+bx.x)*.12);g.shadowColor=theme.palette.accent;g.shadowBlur=22;rr(g,-15,-15,30,30,7);
      const gr=g.createLinearGradient(-15,-15,15,15);gr.addColorStop(0,'#ffe066');gr.addColorStop(1,'#f59f00');g.fillStyle=gr;g.fill();g.shadowColor='transparent';g.strokeStyle='#fff';g.lineWidth=3;g.stroke();g.fillStyle='#5f3a00';g.font='900 22px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('?',0,1);g.restore()}
  }
  function cup(g,hole,theme,number,cups=[]){const{x,y}=hole.cup;g.save();const sizes=[...new Set(cups.map(c=>c.r))],r=sizes.length===1?sizes[0]:15;
    g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.arc(x,y,r+13,0,TAU);g.fill();
    g.fillStyle='#0b0b0b';g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=3;g.stroke();
    if(sizes.length>1){for(const size of sizes){if(size===15)continue;g.strokeStyle=cups.find(c=>c.r===size).colour;g.lineWidth=3;g.setLineDash([3,3]);g.beginPath();g.arc(x,y,size,0,TAU);g.stroke()}g.setLineDash([])}
    // flag (leans up-right so it never hides the cup)
    g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=5;g.beginPath();g.moveTo(x+4,y+3);g.lineTo(x+50,y-22);g.stroke();
    g.strokeStyle='#f1f3f5';g.lineWidth=4;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-78);g.stroke();
    const fc=theme.id==='football'?'#c8102e':theme.id==='racing'?null:'#2f9e44';
    if(fc){g.fillStyle=fc;poly(g,[[x,y-78],[x+46,y-66],[x,y-52]]);g.fill()}else{g.save();poly(g,[[x,y-78],[x+46,y-72],[x+46,y-52],[x,y-58]]);g.clip();chequer(g,x,y-80,10,30);chequer(g,x+20,y-80,10,30);chequer(g,x+40,y-80,10,30);g.restore()}
    if(number){g.fillStyle='#fff';g.font='900 15px sans-serif';g.textAlign='center';g.textBaseline='middle';if(fc)g.fillText(number,x+15,y-65)}
    g.restore()}

  // ---------- balls, aim, trails ----------
  function light(c){c=String(c).replace('#','');if(c.length===3)c=c.replace(/./g,x=>x+x);const n=parseInt(c,16);if(isNaN(n))return false;return(.299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255))>170}
  function mix(a,b,k){const p=c=>{c=String(c).replace('#','');if(c.length===3)c=c.replace(/./g,x=>x+x);const n=parseInt(c,16);return isNaN(n)?[255,255,255]:[n>>16&255,n>>8&255,n&255]};const x=p(a),y=p(b);return 'rgb('+x.map((v,i)=>Math.round(v+(y[i]-v)*k)).join(',')+')'}
  // Ball patterns from the ball locker, drawn inside the ball and turned by its spin so they roll.
  function pattern(g,x,y,r,kind,spin,colour){g.save();g.beginPath();g.arc(x,y,r,0,TAU);g.clip();g.translate(x,y);g.rotate(spin);const ink=light(colour)?'rgba(20,30,40,.8)':'rgba(255,255,255,.92)';g.fillStyle=ink;g.strokeStyle=ink;
    if(kind==='stripe')g.fillRect(-r,-r*.28,r*2,r*.56);
    else if(kind==='half')g.fillRect(-r,0,r*2,r);
    else if(kind==='spots'){for(const[a,b]of[[-.45,-.35],[.4,-.2],[-.05,.45]]){g.beginPath();g.arc(a*r,b*r,r*.22,0,TAU);g.fill()}}
    else if(kind==='star'){g.beginPath();for(let k=0;k<10;k++){const a=k/10*TAU-Math.PI/2,q=k%2?r*.28:r*.7;g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.closePath();g.fill()}
    else if(kind==='checks'){const c=r*.5;for(let i=-2;i<2;i++)for(let j=-2;j<2;j++)if((i+j)&1)g.fillRect(i*c,j*c,c,c)}
    g.restore()}
  function ball(g,b){const r=(b.r||9)*(1+(b.z||0)/90);g.save();
    g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(b.x+3+(b.z||0)*.5,b.y+4+(b.z||0)*.6,r*1.05,r*.85,0,0,TAU);g.fill();
    const y=b.y-(b.z||0)*.6;
    if(b.glow===true){const halo=g.createRadialGradient(b.x,y,r*.5,b.x,y,r*2);halo.addColorStop(0,b.colour);halo.addColorStop(1,'transparent');g.globalAlpha=.55;g.fillStyle=halo;g.beginPath();g.arc(b.x,y,r*2,0,TAU);g.fill();g.globalAlpha=1}
    g.translate(b.x,y);g.rotate(b.spin||0);
    if(b.shape==='cube'){g.fillStyle=b.colour;rr(g,-r,-r,2*r,2*r,3);g.fill();g.strokeStyle='#292337';g.lineWidth=2;g.stroke()}
    const d=r*110/41*(b.shape==='cube'?.83:1);
    if(b.img?.full){if(b.img.base&&b.img.pattern&&b.img.front){g.drawImage(b.img.base,-d/2,-d/2,d,d);g.save();g.beginPath();g.arc(0,0,r,0,TAU);g.clip();g.rotate((b.time||0)*.5);g.drawImage(b.img.pattern,-d/2,-d/2,d,d);g.restore();g.drawImage(b.img.front,-d/2,-d/2,d,d)}else g.drawImage(b.img.full,-d/2,-d/2,d,d)}
    else{if(b.shape!=='cube'){g.fillStyle=b.colour;g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.lineWidth=1.5;g.strokeStyle='#292337';g.stroke()}g.fillStyle='#292337';for(const x of [-.28,.28]){g.beginPath();g.arc(x*r,-r*.12,r*.13,0,TAU);g.fill()}g.strokeStyle='#292337';g.lineWidth=Math.max(1,r*.1);g.beginPath();g.arc(0,r*.02,r*.28,.2,Math.PI-.2);g.stroke()}
    g.restore();
    const rl=r*1.25;
    // card effects on this ball, as small icons beside its name tag
    if(b.badge){g.save();g.font='20px sans-serif';g.textAlign='left';g.textBaseline='middle';const tw=b.label?(g.font='800 15px sans-serif',g.measureText(b.label).width+14):0;g.font='20px sans-serif';g.fillText(b.badge,b.x+tw/2+4,y-rl-17.5);g.restore()}
    if(b.label){g.save();g.font='800 15px sans-serif';const w=g.measureText(b.label).width+14;g.fillStyle=b.colour;rr(g,b.x-w/2,y-rl-28,w,20,10);g.fill();g.fillStyle=light(b.colour)?'#14211c':'#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(b.label,b.x,y-rl-17.5);g.restore()}}
  function aim(g,b,angle,power,colour,distance){const len=Math.min(1600,Math.max(0,distance??power*230));if(len<12)return;const ux=Math.cos(angle),uy=Math.sin(angle),ex=b.x+ux*len,ey=b.y+uy*len,head=Math.min(16,len*.4);g.save();g.strokeStyle=colour;g.fillStyle=colour;g.lineCap='round';g.lineWidth=5;g.setLineDash([2,14]);g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=6;
    if(len>20){g.beginPath();g.moveTo(b.x+ux*12,b.y+uy*12);g.lineTo(ex,ey);g.stroke()}g.setLineDash([]);g.beginPath();g.moveTo(ex,ey);g.lineTo(ex-ux*head-uy*head*.7,ey-uy*head+ux*head*.7);g.lineTo(ex-ux*head+uy*head*.7,ey-uy*head-ux*head*.7);g.closePath();g.fill();g.restore()}
  // Trail styles: a plain coloured streak, or a trail won from a mystery box.
  const TRAIL_COL={streamers:['#c8102e','#ffffff','#2f9e44'],confetti:['#ff6b6b','#ffd43b','#69db7c','#4dabf7','#da77f2'],rainbow:['#ff5c5c','#ff9f43','#ffd84a','#5fe08f','#4f8ff0','#b18cff'],tinsel:['#ffd43b','#e03131','#2f9e44','#ced4da']};
  function fancyTrail(g,pts,colour,style,t){const n=pts.length;g.save();g.lineCap='round';g.lineJoin='round';
    if(style==='rainbow'||style==='streamers'){const cols=TRAIL_COL[style],w=style==='rainbow'?3.2:4;for(let c=0;c<cols.length;c++){g.strokeStyle=cols[c];g.lineWidth=w;g.globalAlpha=.85;g.beginPath();for(let i=0;i<n;i++){const k=i/n,[x,y]=pts[i],[px,py]=pts[Math.max(0,i-1)],dx=x-px,dy=y-py,l=Math.hypot(dx,dy)||1,o=(c-(cols.length-1)/2)*w*k*(style==='streamers'?1.6+Math.sin(t*12+i)*.6:1);i?g.lineTo(x-dy/l*o,y+dx/l*o):g.moveTo(x-dy/l*o,y+dx/l*o)}g.stroke()}}
    else if(style==='flames'){for(let i=1;i<n;i++){const k=i/n,[x,y]=pts[i];g.globalAlpha=k*.85;g.fillStyle=k>.7?'#fff3bf':k>.4?'#ffa94d':'#e8590c';g.beginPath();g.arc(x+Math.sin(t*30+i)*2,y+Math.cos(t*27+i)*2,3+k*9,0,TAU);g.fill()}}
    else if(style==='smoke'){for(let i=1;i<n;i++){const k=i/n,[x,y]=pts[i];g.globalAlpha=(1-k)*.45+.08;g.fillStyle='#ced4da';g.beginPath();g.arc(x,y,14-k*8,0,TAU);g.fill()}}
    else if(style==='chequered'){for(let i=1;i<n;i+=2){const k=i/n,[x,y]=pts[i];g.globalAlpha=k*.9;g.fillStyle=(i>>1)%2?'#111':'#fff';g.fillRect(x-4-k*3,y-4-k*3,8+k*6,8+k*6)}}
    else if(style==='snow'||style==='sparkle'||style==='comet'||style==='confetti'||style==='tinsel'){
      if(style==='comet'){for(let i=1;i<n;i++){const k=i/n;g.globalAlpha=k*.6;g.strokeStyle='#e7f5ff';g.lineWidth=2+k*12;g.beginPath();g.moveTo(pts[i-1][0],pts[i-1][1]);g.lineTo(pts[i][0],pts[i][1]);g.stroke()}}
      for(let i=1;i<n;i++){const k=i/n,[x,y]=pts[i],h=((i*37)%17)/17-.5;g.globalAlpha=k*.95;
        if(style==='snow'){g.strokeStyle='#ffffff';g.lineWidth=1.6;const r=3+k*3;g.save();g.translate(x+h*18,y+h*12);g.rotate(t*2+i);for(let a=0;a<3;a++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(-r,0);g.lineTo(r,0);g.stroke()}g.restore()}
        else if(style==='confetti'||style==='tinsel'){const cols=TRAIL_COL[style];g.fillStyle=cols[i%cols.length];g.save();g.translate(x+h*22,y-h*16);g.rotate(t*6+i);g.fillRect(-3,-1.5,6,3);g.restore()}
        else{g.fillStyle=style==='comet'?'#fff':colour;const r=1.5+k*3*(1+Math.sin(t*20+i)*.5);g.beginPath();for(let q=0;q<8;q++){const a=q/8*TAU,rq=q%2?r*.4:r*1.6;g.lineTo(x+h*14+Math.cos(a)*rq,y+h*10+Math.sin(a)*rq)}g.fill()}}}
    g.restore()}
  function trail(g,pts,colour,style,t){if(pts.length<2)return;if(style)return fancyTrail(g,pts,colour,style,t||0);g.save();g.lineCap='round';g.lineJoin='round';for(let i=1;i<pts.length;i++){g.globalAlpha=i/pts.length*.7;g.strokeStyle=colour;g.lineWidth=2+i/pts.length*8;g.beginPath();g.moveTo(pts[i-1][0],pts[i-1][1]);g.lineTo(pts[i][0],pts[i][1]);g.stroke()}g.restore()}
  function burst(g,x,y,text,colour){g.save();g.translate(x,y);g.fillStyle=colour||'#ffd43b';g.beginPath();for(let k=0;k<16;k++){const a=k/16*TAU,r=k%2?22:46;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.shadowColor='rgba(0,0,0,.4)';g.shadowBlur=10;g.fill();g.shadowColor='transparent';g.fillStyle='#1b1b1b';g.font='900 22px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,0,1);g.restore()}
  function barrier(g,it,theme){g.save();g.translate(it.x,it.y);g.rotate(it.angle||0);g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=10;rr(g,-it.len/2,-it.width/2-2,it.len,it.width+4,8);g.fillStyle=theme.id==='christmas'?'#f8fbff':theme.id==='racing'?'#e10600':'#c8102e';g.fill();g.shadowColor='transparent';g.strokeStyle='#fff';g.lineWidth=3;g.setLineDash([10,8]);g.stroke();g.setLineDash([]);g.restore()}
  function puddle(g,it){g.save();const gr=g.createRadialGradient(it.x,it.y,2,it.x,it.y,it.r);gr.addColorStop(0,'rgba(40,40,40,.9)');gr.addColorStop(1,'rgba(90,60,140,.5)');g.fillStyle=gr;g.beginPath();g.ellipse(it.x,it.y,it.r,it.r*.8,0,0,TAU);g.fill();g.restore()}

  // ---------- frames: a static layer (drawn once per hole) and a dynamic layer (every frame) ----------
  function drawStatic(g,o){const{hole,theme}=o;g.save();if(o.scale)g.scale(o.scale,o.scale);
    scenery(g,theme,7,o.backdrop);surface(g,hole,theme);
    features(g,{...hole,boxes:[]},theme,0);if(!o.dynamicCup)cup(g,hole,theme,o.number);
    // kind 'out': a hole cut out of the course, showing the scenery underneath (for loops and rings)
    for(const s of hole.solids||[])if(s.kind!=='out')solid(g,s,theme);
    for(const b of hole.bumpers||[])bumper(g,b,theme);
    for(const s of hole.solids||[])if(s.kind==='out'){g.save();poly(g,sPts(s));g.clip();scenery(g,theme,7,o.backdrop);g.restore()}
    rims(g,hole,theme);g.restore()}
  function drawDynamic(g,o){const{hole,theme,t=0}=o;g.save();if(o.scale)g.scale(o.scale,o.scale);
    features(g,{boxes:o.boxes||hole.boxes||[]},theme,t);
    for(const z of hole.zones||[])if(z.kind==='sprinkler'||z.kind==='lights'||z.kind==='gust')liveZone(g,z,t);
    for(const it of o.items||[])it.kind==='barrier'?barrier(g,it,theme):puddle(g,it);
    for(const tr of o.trails||[])trail(g,tr.pts,tr.colour,tr.style,t);
    for(const m of hole.movers||[])mover(g,m,t,theme);
    if(o.cups)cup(g,hole,theme,o.number,o.cups);
    for(const a of o.aims||[])aim(g,a.ball,a.angle,a.power,a.colour,a.distance);
    for(const b of o.balls||[])ball(g,b);
    for(const bu of o.bursts||[])burst(g,bu.x,bu.y,bu.text,bu.colour);
    g.restore()}
  function draw(g,o){drawStatic(g,{...o,dynamicCup:!!o.cups});drawDynamic(g,o)}
  return {draw,drawStatic,drawDynamic,ball,aim,trail,burst};
});
