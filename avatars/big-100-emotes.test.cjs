'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {mystery, catalogue, equip, normalise} = require('./cosmetics');
const {render} = require('./blob-renderer');
const css = fs.readFileSync(require('node:path').join(__dirname,'blob.css'),'utf8');
const base = mystery.normalise();
assert.equal(base.look.hatColour,'default');
assert.equal(mystery.normalise({look:{hatColour:'#ABCDEF'}}).look.hatColour,'#abcdef');
assert.equal(mystery.normalise({look:{hatColour:'red;evil'}}).look.hatColour,'default');
assert.throws(()=>mystery.equip(base,'hatColour','<script>',base.revision),/valid hat colour/);
assert.throws(()=>mystery.equip(base,'hatColour','#123456',base.revision+1),/wardrobe changed/);
let p=mystery.equip(base,'hatColour','#1379AC',base.revision);
assert.equal(p.look.hatColour,'#1379ac');
assert.equal(mystery.equip(p,'hatColour','default',p.revision).look.hatColour,'default');
assert.equal(mystery.view(p,0).look.hatColour,'#1379ac');
assert.throws(()=>mystery.equip(base,'hat','hat:cap',base.revision),/not unlocked/);
const hats=mystery.items.filter(i=>i.slot==='hat');
assert.equal(hats.length,12);
for(const hat of hats){
 const owned=mystery.normalise({owned:[hat.id]});
 const selected=mystery.equip(owned,'hat',hat.id,owned.revision);
 const tint=mystery.equip(selected,'hatColour','#1379ac',selected.revision);
 assert.equal(mystery.appearance(tint).hat,hat.id);
 const tinted=render({}, {bloobie:tint.look});
 assert.ok(tinted.includes('#1379ac'),hat.id+' does not tint');
 assert.ok(tinted.includes('papb-wardrobe-hat'));
 assert.ok(!render({}, {bloobie:tint.look,hideHat:true}).includes('papb-wardrobe-hat'),hat.id+' game suppression');
 assert.ok(!render({}, {bloobie:selected.look}).includes('#1379ac'),hat.id+' default');
 const none=mystery.equip(tint,'hat','none',tint.revision);
 assert.ok(!render({}, {bloobie:none.look}).includes('#1379ac'),hat.id+' removed');
 assert.equal(none.look.hatColour,'#1379ac');
}
const reactions=mystery.items.filter(i=>i.slot==='reaction');
assert.equal(reactions.length,31);
assert.equal(reactions.filter(i=>!i.starter).length,27);
const names=new Set(),motions=new Set();
const keyframes = name=>{
 const start=css.indexOf('@keyframes '+name+'{');
 assert.notEqual(start,-1,name);
 let depth=0,bodyStart=css.indexOf('{',start);
 for(let i=bodyStart;i<css.length;i++){
  if(css[i]==='{')depth++;
  if(css[i]==='}'&&!--depth)return css.slice(bodyStart+1,i);
 }
 throw Error('Unclosed keyframes '+name);
};
const svg=render({}, {bloobie:base.look});
const artKeys=['dance','cheer','chuckle','gasp','groan','rage','dizzy','flex','mic-drop','mind-blown','hide','rocket','earthquake','popcorn','sneeze','balloon','victory-flag','slow-clap'];
for(const reaction of reactions){
 const key=reaction.value;
 const prefix='.papb-blob[data-bloobie-react="'+key+'"] .papb-body,.sheep-character[data-bloobie-react="'+key+'"],svg[data-reaction-motion="'+key+'"]';
 const line=css.split('\n').find(l=>l.startsWith(prefix));
 assert.ok(line,key+' missing cross-character selector');
 const name=line.match(/animation:(\w+) 2\.5s ease-in-out 1!important/)[1];
 assert.ok(!names.has(name),key+' shares animation name');names.add(name);
 const motion=keyframes(name).replace(/\s+/g,'');
 assert.ok(!motions.has(motion),key+' shares exact keyframes');motions.add(motion);
 if(artKeys.includes(key)){
  assert.ok(svg.includes('papb-emote-art-'+key+'"'),key+' prop missing');
  assert.ok(css.includes('[data-bloobie-react="'+key+'"] .papb-emote-art-'+key+'{display:block}'),key+' prop not activated');
 }
}
assert.equal(names.size,31);
assert.equal(motions.size,31);
assert.ok(svg.includes('papb-wave-hand')&&svg.includes('papb-palm')&&svg.includes('papb-cry-face')&&svg.includes('papb-sleep-z'));
assert.match(css,/\.papb-blob\.papb-reduced-motion\[data-bloobie-react\] \.papb-body\{animation:none!important\}/);
const bridge=require('./legacy-bridge');
assert.doesNotMatch(bridge.render('colour:purple'),/papb-reduced-motion/);
assert.match(bridge.render('colour:purple',{reducedMotion:true}),/papb-reduced-motion/);
assert.equal(mystery.items.filter(i=>!i.starter).length,100);
console.log('Big 100 emote/hat tests passed: 31 unique finite primary motions, 18 added prop/face overlays, 12 recolourable hats.');
// Exhaust the entire expanded economy, preserving free box, wallet and rarity odds.
assert.deepEqual(mystery.odds({}),{Common:40,Uncommon:35,Rare:20,Legendary:5});
let collection=mystery.normalise(),picked=new Set();
for(let i=0;i<100;i++){
 collection=mystery.open(collection,10000000,'big100-open-'+i,collection.revision,()=>.999);
 assert.ok(!picked.has(collection.last.item));picked.add(collection.last.item);
}
assert.equal(picked.size,100);
assert.equal(collection.owned.length,106);
assert.equal(collection.spent,9900000);
assert.equal(mystery.view(collection,10000000).canOpen,false);
assert.throws(()=>mystery.open(collection,10000000,'big100-final',collection.revision),/No mystery rewards/);
