// Scene mirrors only the challenge view already presented to the player. No solution or production match state.
const SCENE_FONT={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],J:[7,2,2,2,18,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,21,19,17,17,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,27,17],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
 '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[30,1,1,14,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],'6':[14,16,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,1,14],'?':[14,17,1,2,4,0,4]
};
const scStone=rgb('#514858'),scBrass=rgb('#cba565'),scDark=rgb('#252432'),scCream=rgb('#f1deab'),scRim=rgb('#746958'),scGreen=rgb('#76ed9b'),scRed=rgb('#df655d'),scViolet=rgb('#c2a0fc'),scSoil=rgb('#39271f');
const potionColours={amber:'#e6b74c',blue:'#60a5fa',green:'#5fca91',violet:'#be83ee'};
let challengeMesh=null,challengeMeshKey=null,challengeSerial=0,challengeBuilds=0,challengeDraws=0,challengeTris=0,challengeTrailMesh=null,challengeTrailArray=null,challengeTrailCount=0,challengePreference='split',challengeSnakeMesh=null,challengeBubbleMesh=null,challengeTurnMesh=null,challengeTurnKey=null;
const SCENE_NAMES=['Phoenix tablet','Enchanted greenhouse','Serpent platform','Moonlight crystal','Alchemist’s cauldron'];
function challengeKind(){const a=adventure;return a?.phase==='trial'?a.trial:(a?.phase==='weave'||a?.phase==='spellResult')&&a.weave?5:null;}
function challengeVisible(){return adventurePanelOpen&&stage.dataset.challenge==='split'&&challengeKind()!==null;}
function challengePanelMode(){
 const kind=challengeKind(),enabled=kind!==null,previous=stage.dataset.challenge||'',next=enabled?challengePreference:'';
 stage.dataset.challenge=next;$('challengeToggle').hidden=!enabled;$('challengeToggle').textContent=challengePreference==='split'?'Full controls':'Show 3D';$('challengeSceneLabel').hidden=next!=='split';
 if(enabled&&!adventure.scenePlacement){
  const rid=byId.get(locations[adventure.who])?.room,c=rid===undefined?[14,0,14]:center(roomRect(state,rid)),yaw=target.yaw;
  adventure.scenePlacement={at:[c[0],1.23,c[2]],yaw,rid};
  // Position the lifted platform at the centre of the camera rather than beneath its controls.
  target={...target,x:c[0]-Math.sin(yaw)*1.05,z:c[2]-Math.cos(yaw)*1.05,elev:.93,span:5.9};
  follow=false;mode='room';challengeMeshKey=null;
 }
 if(!enabled){if(challengeMesh){destroy(challengeMesh);challengeMesh=null;}challengeMeshKey=null;if(challengeTurnMesh){destroy(challengeTurnMesh);challengeTurnMesh=null;challengeTurnKey=null;}challengeDraws=challengeTris=challengeTrailCount=0;if(adventure)adventure.scenePlacement=null;}
 if(previous!==next)resize();
}
function challengeHide(){const previous=stage.dataset.challenge||'';stage.dataset.challenge='';$('challengeToggle').hidden=true;$('challengeSceneLabel').hidden=true;if(challengeMesh){destroy(challengeMesh);challengeMesh=null;}challengeMeshKey=null;if(challengeTurnMesh){destroy(challengeTurnMesh);challengeTurnMesh=null;challengeTurnKey=null;}challengeDraws=challengeTris=challengeTrailCount=0;if(adventure)adventure.scenePlacement=null;if(previous)resize();}
$('challengeToggle').onclick=()=>{challengePreference=challengePreference==='split'?'controls':'split';challengePanelMode();schedule();};
function challengeSnapshot(t,a){
 const common={kind:t.kind,waiting:!!t.waiting&&!t.show,result:t.result?{ok:!!t.result.ok}:null,ready:!!t.ready,show:!!t.show};
 if(t.kind===0)return {...common,count:t.count,history:t.history.slice(-3).map(h=>({guess:h.guess,marks:h.marks.slice()}))};
 if(t.kind===1)return {...common,garden:t.garden.map(g=>({slot:g.slot,removed:!!g.removed,selected:!!g.selected,art:g.art?{...g.art}:null}))};
 if(t.kind===2)return {...common,maze:common.waiting?null:{size:t.maze.size,masks:t.maze.masks.slice(),rotations:t.maze.rotations.slice(),fixed:t.maze.fixed.slice()},route:t.route.slice(),faults:t.feedbackActive?t.faults.slice():[]};
 if(t.kind===3)return {...common,count:t.count,preview:t.previewRune?{points:t.previewRune.points.map(p=>p.slice()),hex:t.previewRune.hex}:null,chosen:a.sequence.map(q=>({rune:q.rune,hex:t.coloured?t.colours.find(c=>c.id===q.colour)?.hex||'#eee':'#cfe6ff'}))};
 return {...common,colors:common.waiting?[]:t.colors.slice(),selected:common.waiting?[]:t.selected.slice()};
}
function sceneFlat(v,x,y,z,w,d,col){face(v,[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],col);}
function sceneLine(v,a,b,width,col){const dx=b[0]-a[0],dz=b[2]-a[2],n=Math.hypot(dx,dz);if(n<.00001)return;const x=-dz/n*width/2,z=dx/n*width/2;face(v,[a[0]+x,a[1],a[2]+z],[a[0]-x,a[1],a[2]-z],[b[0]-x,b[1],b[2]-z],[b[0]+x,b[1],b[2]+z],col);}
function sceneGlyph(v,ch,x,y,z,size,col){const p=SCENE_FONT[ch]||SCENE_FONT['?'];for(let row=0;row<7;row++)for(let c=0;c<5;c++)if(p[row]&(1<<(4-c)))sceneFlat(v,x+(c-2)*size,y,z+(row-3)*size,size*.92,size*.92,col);}
function sceneTablet(v,w,d,col=scStone){
 // Feet, layered trim and a chamfered raised marble surface (all one batch).
 for(const x of [-w*.39,w*.39])for(const z of [-d*.37,d*.37])box(v,x,-.46,z,.22,.88,.22,wood);
 box(v,0,-.08,0,w+.16,.23,d+.16,scRim);box(v,0,.045,0,w+.04,.08,d+.04,scBrass);box(v,0,.105,0,w,.07,d,col);
}
function sceneMushroom(v,x,z,m){
 const col=rgb(fungusColours[m.color]),y=.31,thick=m.stem===1?.071:.043;
 if(m.stem===2){cone(v,x-.022,y+.095,z,thick,thick,.19,scCream,7);cone(v,x+.02,y+.17,z,thick,thick,.10,scCream,7);}else cone(v,x,y+.095,z,thick*1.15,thick,.19,scCream,7);
 const r=m.shape===3?.133:.178,capY=y+.24,h=m.shape===2?.052:m.shape===1?.15:m.shape===3?.14:.095;
 if(m.shape===1)cone(v,x,capY,z,r,.012,h*1.7,col,9);else ellipsoid(v,x,capY,z,r,h,r,col,9,4);
 const top=capY+h+.015,mark=shade(scCream,1.02);
 if(m.mark>=1&&m.mark<=3)for(let i=0;i<m.mark+1;i++){const a=i*Math.PI*2/(m.mark+1);ellipsoid(v,x+Math.cos(a)*r*.52,top-h*.21,z+Math.sin(a)*r*.52,.026,.012,.026,mark,6,3);}
 if(m.mark===4||m.mark===5)for(const q of [-.057,.025])sceneLine(v,[x-.10,top,z+q-.045*(m.mark===4?1:-1)],[x+.10,top,z+q+.045*(m.mark===4?1:-1)],.025,mark);
 if(m.mark===6||m.mark===7)for(let i=0;i<14;i++){const a=i*.62,b=(i+1)*.62,r0=.012+i*.007,r1=r0+.007;sceneLine(v,[x+Math.cos(a)*r0,top,z+Math.sin(a)*r0],[x+Math.cos(b)*r1,top,z+Math.sin(b)*r1],.017,mark);if(m.mark===7)sceneLine(v,[x-Math.cos(a)*r0,top,z-Math.sin(a)*r0],[x-Math.cos(b)*r1,top,z-Math.sin(b)*r1],.013,mark);}
}
function sceneWord(v,s){
 sceneTablet(v,3.7,3.3,rgb('#3d3943'));
 const cols={gold:rgb('#a4792f'),ember:rgb('#aa5435'),ash:rgb('#615c70')},n=s.count,unit=Math.min(.55,3.15/n),rows=[...s.history];if(!s.result)rows.push(null);
 if(!rows.length)rows.push(null);
 const rowSpacing=.63,z0=-(rows.length-1)*rowSpacing/2;
 rows.forEach((h,j)=>{for(let i=0;i<n;i++){const x=(i-(n-1)/2)*unit,z=z0+j*rowSpacing,c=h?cols[h.marks[i]]||cols.ash:rgb('#504457');box(v,x,.21,z,unit*.92,.14,.53,c);sceneFlat(v,x,.286,z,unit*.76,.42,shade(c,.89));if(h)sceneGlyph(v,h.guess[i],x,.292,z,.047,scCream);else{box(v,x,.293,z+.13,unit*.41,.015,.025,scBrass);}}});
 for(const x of [-1.65,1.65]){cone(v,x,.37,-1.34,.13,.09,.46,scBrass,8);gem(v,x,.68,-1.34,.10,.22,flame);}
}
function sceneGarden(v,s){
 const cols=6,rows=Math.ceil(s.garden.length/cols),unit=.53;sceneTablet(v,3.62,Math.max(2.2,rows*unit+.38),rgb('#345246'));
 for(const g of s.garden){const x=(g.slot%cols-2.5)*unit,z=(Math.floor(g.slot/cols)-(rows-1)/2)*unit;
  const terracotta=g.removed?rgb('#544952'):g.selected?scBrass:rgb('#9a653e');cone(v,x,.23,z,.134,.20,.20,terracotta,9);cone(v,x,.337,z,.184,.203,.05,shade(terracotta,1.18),9);cone(v,x,.37,z,.16,.16,.015,scSoil,9);
  if(g.art)sceneMushroom(v,x,z,g.art);else if(!g.removed){cone(v,x,.42,z,.195,.15,.10,rgb('#76857f'),9);gem(v,x,.50,z,.032,.07,scCream);}else sceneFlat(v,x,.385,z,.21,.06,scRim);
 }
}
function mazePoint(s,i){const n=s.maze.size,u=3.55/n;return [(i%n-(n-1)/2)*u,.39,(Math.floor(i/n)-(n-1)/2)*u];}
function scenePipeTile(v,s,i,x,z,rot=s.maze.rotations[i]){
 const u=3.55/s.maze.size,mask=((s.maze.masks[i]<<rot)|(s.maze.masks[i]>>(4-rot)))&15,c=s.faults.includes(i)?scRed:s.route.includes(i)?scGreen:scBrass,fixed=s.maze.fixed.includes(i);
 box(v,x,.214,z,u*.93,.14,u*.93,fixed?rgb('#68667b'):rgb('#4b465a'));box(v,x,.30,z,u*.83,.055,u*.83,shade(scDark,1.18));cone(v,x,.37,z,u*.115,u*.115,.08,c,8);
 for(let d=0;d<4;d++)if(mask&(1<<d)){const dx=[0,1,0,-1][d],dz=[-1,0,1,0][d];box(v,x+dx*u*.245,.36,z+dz*u*.245,dx?u*.49:u*.19,.10,dz?u*.49:u*.19,c);}
 if(fixed)gem(v,x-u*.31,.364,z+u*.31,u*.055,.09,scCream);
}
function sceneMaze(v,s,turn=null){
 sceneTablet(v,3.94,3.94,rgb('#393744'));if(!s.maze)return;const n=s.maze.size,u=3.55/n;
 for(let i=0;i<n*n;i++){if(turn?.id===i)continue;const [x,,z]=mazePoint(s,i);scenePipeTile(v,s,i,x,z);}
 const start=mazePoint(s,0),end=mazePoint(s,n*n-1);box(v,start[0]-u*.69,.36,start[2],u*.40,.12,u*.19,scGreen);box(v,end[0]+u*.69,.36,end[2],u*.40,.12,u*.19,scGreen);gem(v,end[0]+u*.73,.48,end[2],.09,.22,scGreen);
}
function sceneShape(v,points,x,y,z,size,col,width=.045){for(let i=1;i<points.length;i++){const p=points[i-1],q=points[i];sceneLine(v,[x+(p[0]-.5)*size,y,z+(p[1]-.5)*size],[x+(q[0]-.5)*size,y,z+(q[1]-.5)*size],width,col);}}
function sceneRune(v,s){
 sceneTablet(v,3.65,3.3,rgb('#3b3459'));cone(v,0,.34,-.53,.57,.38,.33,scBrass,12);gem(v,0,.72,-.53,.39,.67,rgb('#8e83ce'));ring(v,0,.49,-.53,.75,.65,.04,scViolet,18);
 if(s.preview){cone(v,0,1.06,-.52,.87,.79,.05,scDark,16);ring(v,0,1.09,-.52,.83,.77,0,rgb(s.preview.hex),18);sceneShape(v,s.preview.points,0,1.105,-.52,2.1,rgb(s.preview.hex),.070);}
 const n=s.count,u=Math.min(.47,3.15/n);for(let i=0;i<n;i++){const x=(i-(n-1)/2)*u,q=s.chosen[i];cone(v,x,.23,.95,u*.43,u*.43,.16,q?scBrass:scRim,10);cone(v,x,.32,.95,u*.36,u*.36,.03,scDark,10);if(q){const pts=Trials.templates[q.rune].map(p=>p.map(n=>.5+n*.32));sceneShape(v,pts,x,.343,.95,u*.87,rgb(q.hex),.024);}}
}
function scenePotion(v,s){
 sceneTablet(v,3.8,3.4,rgb('#51434a'));const col=rgb(s.result?(s.result.ok?'#73e39c':'#a24962'):potionColours[s.colors[Math.min(s.selected.length,3)]]||'#a98ada');
 for(const x of [-.43,.43])for(const z of [-.43,.43])cone(v,x,.25,z,.13,.095,.28,iron,8);
 cone(v,0,.31,-.15,.36,.45,.18,rgb('#25232e'),16);ring(v,0,.40,-.15,.45,.70,.19,rgb('#34303d'),20);ring(v,0,.59,-.15,.70,.77,.21,rgb('#45414c'),20);ring(v,0,.80,-.15,.77,.67,.20,rgb('#36323e'),20);ring(v,0,1.00,-.15,.67,.73,.06,iron,20);ring(v,0,1.06,-.15,.73,.61,0,scBrass,20);ring(v,0,1.06,-.15,.61,.60,-.065,rgb('#25212f'),20);cone(v,0,1.015,-.15,.60,.60,.025,col,20);
 for(const x of [-.79,.79]){cone(v,x,.73,-.15,.13,.20,.19,scBrass,8);}
 // Four ash trays show the ingredient selection order, never its hidden solution.
 for(let i=0;i<4;i++){const x=(i-1.5)*.73,c=rgb(potionColours[s.colors[i]]||'#807384');box(v,x,.24,1.13,.63,.19,.46,scRim);box(v,x,.35,1.13,.52,.07,.35,c);if(s.selected[i]!==undefined)gem(v,x,.48,1.13,.083,.22,rgb(data.houses[s.selected[i]].colour));}
 for(let i=0;i<4;i++){const x=i%2?1.48:-1.48,z=i<2?-.76:.45;cone(v,x,.25,z,.26,.25,.17,scRim,10);sceneGlyph(v,String(i+1),x,.343,z,.037,scCream);}
}
function weavePoint(p){return [(p[0]-.5)*3.34,.55,(p[1]-.5)*3.34];}
function sceneWeave(v,a){
 sceneTablet(v,3.7,3.7,rgb('#453755'));ring(v,0,.15,0,1.62,1.59,0,scBrass,32);ring(v,0,.151,0,1.35,1.33,0,scViolet,24);
 a.weave.targets.forEach((p,i)=>{const [x,y,z]=weavePoint(p),r=a.weave.radius*3.34;ring(v,x,.16,z,r+.025,r,0,scBrass,12);ellipsoid(v,x,y,z,r*.74,r*.74,r*.74,i===0?rgb('#e8bb64'):rgb('#a890ef'),12,5);sceneGlyph(v,String(i+1),x,y+r*.74+.015,z,.035,scDark);});
}
function challengeWorld(p){const q=adventure.scenePlacement,c=Math.cos(q.yaw),s=Math.sin(q.yaw);return [q.at[0]+p[0]*c+p[2]*s,q.at[1]+p[1],q.at[2]+p[2]*c-p[0]*s];}
// Stage the miniature beside the apparatus without moving its authoritative board tile.
function challengeWizardPoint(i){
 const a=adventure,p=tokenPoint(i).slice();if(!challengeVisible()||!a.scenePlacement)return p;const q=a.scenePlacement;
 const dx=p[0]-q.at[0],dz=p[2]-q.at[2],c=Math.cos(q.yaw),s=Math.sin(q.yaw),lx=dx*c-dz*s,lz=dx*s+dz*c;
 if(i!==a.who&&(Math.abs(lx)>2.02||Math.abs(lz)>2.02))return p;
 const rect=q.rid===undefined?[10,10,9,9]:roomRect(state,q.rid),candidates=[[-2.32,.60],[2.32,.60],[-2.32,-.85],[2.32,-.85],[-1.85,-2.15],[1.85,-2.15]].map(([x,z])=>challengeWorld([x,0,z])).filter(f=>f[0]>=rect[0]-.16&&f[0]<=rect[0]+rect[2]-.84&&f[2]>=rect[1]-.16&&f[2]<=rect[1]+rect[3]-.84);
 candidates.sort((f,g)=>Math.hypot(f[0]-p[0],f[2]-p[2])-Math.hypot(g[0]-p[0],g[2]-p[2]));const pos=candidates[i===a.who?0:Math.min(i+1,candidates.length-1)];
 return pos?[pos[0],p[1],pos[2]]:p;
}
function challengeTrail(now,a){
 challengeTrailCount=0;if(!a.stroke?.length||a.stroke.length<2)return;
 const v=[],stride=Math.max(1,Math.ceil((a.stroke.length-1)/220)),fade=a.weave.fade,points=a.stroke;
 for(let i=1;i<points.length;i+=stride){const j=Math.min(points.length-1,i+stride-1),p=points[i-1],q=points[j],age=Math.max(0,now-(a.weaveStrokeStart||now)-q[2]);if(fade&&age>=fade)continue;const start=weavePoint(p),end=weavePoint(q),col=fade?mix(scDark,scViolet,Math.max(.18,1-age/fade)):scViolet;start[1]=end[1]=.50;sceneLine(v,start,end,.055,col);}
 if(!v.length)return;if(!challengeTrailMesh){challengeTrailArray=new Float32Array(220*6*6);challengeTrailMesh={buffer:gl.createBuffer(),count:0};gl.bindBuffer(gl.ARRAY_BUFFER,challengeTrailMesh.buffer);gl.bufferData(gl.ARRAY_BUFFER,challengeTrailArray,gl.DYNAMIC_DRAW);}
 challengeTrailMesh.count=v.length/6;challengeTrailCount=challengeTrailMesh.count/6;challengeTrailArray.set(v);gl.bindBuffer(gl.ARRAY_BUFFER,challengeTrailMesh.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,challengeTrailArray.subarray(0,v.length));draw(challengeTrailMesh,adventure.scenePlacement.at,adventure.scenePlacement.yaw);
}
function drawChallengeScene(now){
 challengeDraws=challengeTris=challengeTrailCount=0;
 if(!challengeVisible()||!adventure.scenePlacement)return;
 const a=adventure,k=challengeKind(),s=a.sceneView,p=a.scenePlacement,draw0=renderStats.drawCalls,tri0=renderStats.triangles;
 if(k<5&&!s||k===5&&!a.weave)return;
 // The static mesh changes only when the public view or weave arrangement changes, not per render frame.
 const turn=k===2&&!s.result&&s.maze&&a.sceneTurn&&now-a.sceneTurn.at<180?a.sceneTurn:null;const key=k===5?'weave:'+a.scenePattern:'trial:'+a.sceneRevision+(turn?':turn':'');
 if(key!==challengeMeshKey){const v=[];if(k===0)sceneWord(v,s);else if(k===1)sceneGarden(v,s);else if(k===2)sceneMaze(v,s,turn);else if(k===3)sceneRune(v,s);else if(k===4)scenePotion(v,s);else sceneWeave(v,a);if(challengeMesh)destroy(challengeMesh);challengeMesh=mesh(v);challengeMeshKey=key;challengeBuilds++;}
 atmosphereUniforms(false);draw(challengeMesh,p.at,p.yaw);
 if(k===2&&s.maze){
  if(turn){if(challengeTurnKey!==key){if(challengeTurnMesh)destroy(challengeTurnMesh);const tile=[];scenePipeTile(tile,s,turn.id,0,0,turn.from);challengeTurnMesh=mesh(tile);challengeTurnKey=key;}const at=mazePoint(s,turn.id);at[1]=0;draw(challengeTurnMesh,challengeWorld(at),p.yaw-ease(Math.max(0,Math.min(1,(now-turn.at)/180)))*Math.PI/2);}
  else if(challengeTurnMesh){destroy(challengeTurnMesh);challengeTurnMesh=null;challengeTurnKey=null;}
  if(!challengeSnakeMesh){const v=[];ellipsoid(v,0,0,0,.095,.082,.14,scGreen,10,5);for(const x of [-.045,.045])ellipsoid(v,x,.053,-.085,.018,.021,.019,scDark,6,3);challengeSnakeMesh=mesh(v);}
  const path=s.route.length?s.route:[0],u=s.route.length?Math.min(path.length-1,Math.max(0,(now-(a.sceneResultAt||now))/2300)*(path.length-1)):0;
  for(let i=0;i<5;i++){const f=Math.max(0,u-i*.39),j=Math.min(path.length-1,Math.floor(f)),p0=mazePoint(s,path[j]),p1=mazePoint(s,path[Math.min(path.length-1,j+1)]),q=f-j;const pos=p0.map((x,k)=>lerp(x,p1[k],q));if(!s.route.length)pos[0]-=3.55/s.maze.size*.59;pos[1]+=.145;draw(challengeSnakeMesh,challengeWorld(pos),p.yaw+Math.atan2(p1[0]-p0[0],p1[2]-p0[2]));if(f===0)break;}
 }
 if(k===4){
  if(!challengeBubbleMesh){const v=[];ellipsoid(v,0,0,0,.055,.065,.055,rgb('#e6d6ff'),7,4);challengeBubbleMesh=mesh(v);}
  for(let i=0;i<4;i++){const x=i%2?1.48:-1.48,z=i<2?-.76:.45;if(!s.selected.includes(i))draw(adventureMesh[i],challengeWorld([x,.64,z]),p.yaw);}
  const drops=a.sceneDrops||[];for(const drop of drops){const q=(now-drop.at)/680;if(q<0||q>=1)continue;const x=drop.id%2?1.48:-1.48,z=drop.id<2?-.76:.45;draw(adventureMesh[drop.id],challengeWorld([lerp(x,0,q),lerp(.64,1.08,q)+Math.sin(Math.PI*q)*.95,lerp(z,-.15,q)]),p.yaw+q*5);}
  if(activeAmbient())for(let i=0;i<5;i++){const t=(ambientEpoch/850+i*.2)%1,b=[Math.cos(i*2.4)*.38,1.08+Math.sin(t*Math.PI)*.45,Math.sin(i*2.4)*.38-.15];draw(challengeBubbleMesh,challengeWorld(b));}
 }
 if(k===5)challengeTrail(now,a);
 challengeDraws=renderStats.drawCalls-draw0;challengeTris=renderStats.triangles-tri0;
 const label=$('challengeSceneLabel'),name=k===5?'Wand Weaving':SCENE_NAMES[k],location=p.rid===undefined?'Dining Hall':data.rooms[p.rid].name;
 const status=k===1?(s.show?'Memorise the mushrooms':s.waiting?'Preparing the garden':s.result?'Mushroom revealed':'Mushrooms hidden'):k===3?(s.preview?'Memorise the rune':s.waiting?'Prepare to memorise':'Recall the sequence'):k===2&&s.result?(s.result.ok?'Serpent released':'Path blocked'):k===4?s.result?(s.result.ok?'Potion complete':'Potion fizzled'):'Add ingredients':k===5?'Follow the numbered orbs':'';
 const copy=location+' · '+name+(status?' · '+status:'');if(label.textContent!==copy)label.textContent=copy;
}
function challengeInspect(){const a=adventure,s=a?.sceneView,k=challengeKind();return {kind:k,mode:stage.dataset.challenge||null,visible:challengeVisible(),builds:challengeBuilds,drawCalls:challengeDraws,triangles:challengeTris,trailSegments:challengeTrailCount,rotating:challengeVisible()&&k===2&&!!a.sceneTurn&&performance.now()-a.sceneTurn.at<180,visibleMushrooms:k===1&&s?s.garden.filter(g=>g.art).length:0,visibleRune:k===3&&!!s?.preview,chosenIngredients:k===4&&s?s.selected.length:0,orbs:k===5?a?.weave?.targets?.length||0:0};}
