'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
// The lobby How to Play narration for CHAOS! and Vault Heist reads exactly what the guide pages show.
test('CHAOS! and Vault Heist lobby narration matches their How to Play pages',()=>{
 const src=fs.readFileSync(path.join(__dirname,'..','lan-client.js'),'utf8'),lobby=require('../dialogue/lobby.js');
 for(const g of ['chaos','vault','golf']){const guides=eval(src.match(new RegExp('gameGuides\\.'+g+'=(\\[.*?\\]);\\n'))[1]);const spoken=lobby[g].filter(l=>l.scene==='how-to-play').map(l=>l.text);
  assert.deepEqual(spoken,guides.map(p=>p.title+'. '+p.body),g);}
});
