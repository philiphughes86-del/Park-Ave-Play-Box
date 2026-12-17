'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {mystery} = require('./cosmetics');
const {render} = require('./blob-renderer');
const css = fs.readFileSync(path.join(__dirname,'blob.css'),'utf8');
const base = mystery.normalise().look;
const patterns = {
  honeycomb:null, terrazzo:null, 'retro-arcade':null, 'knitted-wool':null,
  'digital-matrix':'papbMatrixFall', 'shooting-stars':'papbCometFlight',
  'colour-drip':'papbColourDrip', rainstorm:'papbRainFall', aurora:'papbAuroraWave',
  'ocean-depths':'papbOceanTide', fireworks:'papbFireworkBurst', kaleidoscope:'papbKaleidoscopeTurn'
};
const glows = {
  'soft-moonlight':['moon','papbMoonBreathe'], 'fairy-dust':['fairy','papbFairyTwinkle'],
  'shadow-aura':['shadow','papbShadowDrift'], 'solar-storm':['solar','papbSolarFlare']
};
assert.equal(mystery.items.length,106);
assert.equal(mystery.items.filter(i=>!i.starter).length,100);
assert.equal(mystery.items.filter(i=>i.slot==='pattern' && i.animated).length,17);
const frames = [], ids = new Set(), motionNames = new Set();
for (const [value,keyframes] of Object.entries(patterns)) {
  const id = 'pattern:'+value;
  assert.equal(!!mystery.item(id).animated,!!keyframes,value);
  const svg = render({}, {bloobie:{...base,pattern:id,patternColour:'#1379ac'}});
  assert.match(svg, new RegExp('class="papb-pattern-'+value+'"'));
  const layer = svg.match(/class="papb-pattern-layer" clip-path="url\(#([^)]*)\)">([\s\S]*?)<\/g><path class="papb-outline"/);
  assert.ok(layer && layer[2].includes('papb-pattern-'+value),value+' inside clip');
  assert.ok(layer[2].includes('#1379ac'),value+' uses selected colour');
  assert.ok(svg.includes('id="'+layer[1]+'"'),value+' clip exists');
  assert.ok(!ids.has(layer[1]),'independent clip ID'); ids.add(layer[1]);
  frames.push(layer[2].replace(/papbBlob(?:Client)?\d+/g,'instance'));
  if (keyframes) {
    assert.match(css,new RegExp('@keyframes '+keyframes+'\\b'));
    assert.ok(!motionNames.has(keyframes)); motionNames.add(keyframes);
  }
  assert.match(render({}, {bloobie:{...base,pattern:id},reducedMotion:true}), /class="papb-blob papb-reduced-motion"/);
}
assert.equal(new Set(frames).size,12);
for (const [value,[marker,keyframes]] of Object.entries(glows)) {
  const id = 'glow:'+value;
  const item = mystery.item(id);
  assert.ok(item);
  const svg = render({}, {bloobie:{...base,glow:id}});
  assert.match(svg,new RegExp('class="papb-glow-'+marker+'"'));
  assert.ok(svg.includes(item.colour),'glow hue');
  assert.match(css,new RegExp('@keyframes '+keyframes+'\\b'));
  assert.ok(!motionNames.has(keyframes)); motionNames.add(keyframes);
}
assert.match(css,/\.papb-blob\.papb-reduced-motion \*\{animation:none!important\}/);
assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
console.log('Big 100 pattern/glow checks passed: 12 patterns, 4 glows, 106 total items (100 unlocks).');
