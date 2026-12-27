'use strict';
// Shared preflight is also the authoritative CI command list.
// Run from any directory with Node 22. --browser requires installed Playwright/Chromium.
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const args=process.argv.slice(2);
if(args.some(a=>a!=='--browser'))throw Error('Usage: node dev-tools/lan-preflight.cjs [--browser]');
const syntax=['server.js','display-watch.js','games/manor/manor-shared.js','games/manor/manor-house.js','games/manor/manor-lan.js','games/manor/manor-ui.js','dialogue/manor.js','games/vault/vault-elements.js','games/vault/vault-engine.js','games/vault/vault-lan.js','games/vault/vault-ui.js','dialogue/vault.js','dev-tools/vault-sim.cjs','games/lost-in-translation/lost-lan.js','dialogue/lost.js','games/adventure/adventure-engine.js','games/adventure/adventure-lan.js','games/adventure/adventure-guide.js','dialogue/avalie.js','glory.js','lan-client.js','voice-engine.js','voice-studio.js','voice-bank.js','launcher-inventory.js','game-save.js','games/survey/survey-engine.js','games/cards/cards-engine.js','games/cards/cards-browser.js','dialogue/stupidity.js','games/sheep/sheep-engine.js','games/sheep/sheep-lan.js','games/sheep/sheep-browser.js','games/sheep/sheep-shared.js','games/wizarding/wizarding-engine.js','games/wizarding/wizarding-trials.js','games/wizarding/wizarding-lan.js','games/wizarding/wizarding-lan-ui.js','games/wizarding/wizarding-3d-preview.cjs','dialogue/wizardingworld.js','avatars/cosmetics.js','family-roles.js','player-identity.js','avatars/blob-renderer.js','avatars/legacy-bridge.js','games/fortune-wheel/fortune-wheel-geometry.js','games/fortune-wheel/fortune-wheel-ui.js','games/fortune-wheel/fortune-wheel-lan.js','tests/lan.browser.test.js','dev-tools/lost-pack-audit.cjs'];
const suites=[
 ['dev-tools/sheep-test.cjs'],
 ['tests/sheep-audit.cjs'],
 ['tests/cards-audit.cjs'],
 ['tests/adventure-audit.cjs'],
 ['--test','tests/sheep-lan.test.js'],
 ['--test','games/lost-in-translation/lost.test.cjs'],
 ['--test','games/vault/vault.test.cjs'],
 ['--test','games/golf/golf.test.cjs'],
 ['--test','games/manor/manor.test.cjs'],
 ['--test','tests/tv-dropout.test.js'],
 ['--test','tests/presenter-voice.test.js'],
 ['--test','tests/fortune-wheel-redesign.test.cjs'],
 ['--test','tests/wizarding-3d-preview.test.cjs'],
 ['--test','avatars/cosmetics.test.cjs','avatars/big-100-patterns.test.cjs','avatars/big-100-emotes.test.cjs'],
 ['--test','tests/lan.test.js','tests/experience.test.js','tests/child-profile.test.js','tests/game-recredit.test.js','tests/voice-studio.test.js','launcher.test.js','tests/adventure-lan.test.js','tests/game-save.test.js','tests/winner-floor.test.js','tests/sheep-music.test.js','tests/lobby-guide-voice.test.js','tests/phone-keyboard.test.js','tests/refresh-screens.test.js','tests/dice-bluff-lan.test.js']
];
let failures=[];
function run(argv){console.log('\n> node '+argv.join(' '));const result=spawnSync(process.execPath,argv,{cwd:root,stdio:'inherit'});if(result.status!==0){failures.push(argv.join(' '));console.error(result.error||result.signal||'Exit '+result.status);}}
for(const file of syntax)run(['--check',file]);
for(const suite of suites)run(suite);
if(args.includes('--browser'))run(['--test','tests/lan.browser.test.js','tests/wizarding-3d-preview.browser.test.cjs']);
if(failures.length){console.error('\nPreflight failed:\n'+failures.map(s=>' - '+s).join('\n'));process.exitCode=1;}else console.log('\nPreflight passed.');
