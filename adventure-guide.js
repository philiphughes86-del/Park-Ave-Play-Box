(function(root){
'use strict';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const worlds=[['duck','Duck Splash!',25],['capybara','Capybara Paradise',37],['classic','Classic Original',48],['demon','Demon Hunter Adventure',61],['unicorn','Unicorn Kingdom',91]];
function pages({board='classic',boards,roles,up='Ladder',down='Snake',avatar,exact=null,treats=null}={}){
 const treat=({classic:'Chocolate',capybara:'Watermelon',demon:'Popcorn',duck:'Gummy bears',unicorn:'Chocolate drops'})[board],b=boards[board],col={...(roles||{normal:'#479cf5',ladder:'#79d951',snake:'#ef4148',treat:'#ff9b49',finish:'#fff0bc'})};
 const av=(i,rain=false)=>avatar(i,rain);
 const tile=(n,k='normal')=>'<span class="ag-tile '+(k==='rainbow'?'ag-rainbow':k==='gold'?'ag-gold':'')+'" style="--tile-col:'+esc(col[k]||col.normal)+'">'+esc(n)+'</span>';
 const faded=c=>'#'+[1,3,5].map(i=>Math.round(parseInt(c.slice(i,i+2),16)*.42+parseInt('d6d9df'.slice(i-1,i+1),16)*.58).toString(16).padStart(2,'0')).join('');col.ladderExit=faded(col.ladder);col.snakeExit=faded(col.snake);
 const row=(...x)=>'<div class="ag-row">'+x.join('')+'</div>';
 const caption=(a,t)=>'<div class="ag-example">'+a+'<span>'+esc(t)+'</span></div>';
 const arrow='<b class="ag-arrow">→</b>';
 const jumps=Object.entries(b.jumps),advance=jumps.find(([from,to])=>to>Number(from)),setback=jumps.find(([from,to])=>to<Number(from));
 return [
 {title:'Choose your adventure',body:'Race your friends from the starting platform to the finish. Five worlds, five different lengths. The first three finishers earn a place on the podium.',visual:'<div class="ag-worlds">'+worlds.map(([key,name,n])=>'<div class="ag-world '+(key===board?'ag-selected':'')+'"><img src="assets/adventure/worlds/'+key+'.webp" alt=""><strong>'+esc(name)+'</strong><span>'+n+' tiles</span></div>').join('')+'</div>'},
 {title:'Meet the Rainbow Player',body:'The opening spinner chooses who goes first. That player wears rainbow colours for this adventure. Everyone else keeps their own colour.',visual:row(caption(av(0),'Player 1'),caption(av(1,true),'Rainbow Player'),caption(av(2),'Player 3'))},
 {title:'Spin, move and watch the TV',body:'When your phone says Your Turn, spin the wheel. Move the number of spaces shown, then follow any special tile or card instructions. Your phone tracks your tile and race position.',visual:row('<div class="ag-phone"><small>YOUR TURN</small>'+av(0)+'<strong>Spin the wheel</strong><span>Tile 3 · 2nd place</span></div>',arrow,caption(row(tile(3),tile(4),tile(5,'rainbow'),tile(6)),'Example: spin 3'))},
 {title:'Shortcuts and setbacks',body:'Use the colour key on the TV. Land on a '+up.toLowerCase()+' to move forwards, or a '+down.toLowerCase()+' to move backwards. Faded colours mark their destinations, not a second shortcut or setback.',visual:'<div class="ag-jumps">'+caption(row(tile(advance[0],'ladder'),arrow,tile(advance[1],'ladderExit')),up+' → destination')+caption(row(tile(setback[0],'snake'),arrow,tile(setback[1],'snakeExit')),down+' → destination')+'</div>'},
 {title:'A little rainbow magic',body:'Land on a rainbow tile to draw an action card. Cards can move players, change a future spin or ask you to choose another player. A card that moves someone onto another rainbow triggers another draw.',visual:row(tile(b.rainbows[0],'rainbow'),arrow,'<div class="ag-card"><small>RAINBOW CARD</small><strong>Lucky Three</strong><span>Move forward 3 spaces</span></div>',arrow,tile(Number(b.rainbows[0])+3))},
 {title:'Find the Golden Tile',body:'After choosing the Rainbow Player, the camera reveals a random Golden Tile. The first player to land on it claims the cosmetic prize; passing over it does not count. '+(treats===false?'Treats are switched off for this game.':'When treats are enabled, landing on tile 7 with a spin or winning the game earns '+treat.toLowerCase()+'.'),visual:row(caption(tile(7,'treat'),treat+' (optional)'),caption(tile(12,'gold'),'One Golden Tile prize'),caption(av(2),'First to land wins'))},
 {title:'Race to the podium',body:'The game ends when three players finish (or both in a two-player game). First place wins £300, second £200 and third £100 in fictional cash. '+(exact===true?'Exact finish is ON: an overshoot leaves you where you are.':exact===false?'Exact finish is OFF: reaching or passing the final tile counts.':'If exact finish is enabled, an overshoot leaves you where you are; otherwise reaching or passing the finish counts.'),visual:'<div class="ag-podium">'+[2,1,3].map(n=>'<div class="ag-place ag-place-'+n+'">'+av(n-1)+'<strong>'+['','£300','£200','£100'][n]+'</strong><b>'+n+'</b></div>').join('')+'</div>'},
 {title:'Cheer each other on',body:'Use your phone reactions while waiting or after you finish. The champion keeps the crown for the next adventure. Everyone gets a game played; those still racing when the podium closes record a non-finish. Ready to spin?',visual:row(caption(av(0),'Your adventurer'),'<div class="ag-reactions">👏　😂　😮　😡</div>')}
 ];
}
root.PAPBAdventureGuide={pages};
})(typeof globalThis!=='undefined'?globalThis:this);
