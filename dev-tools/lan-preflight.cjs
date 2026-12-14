'use strict';
// Shared preflight is also the authoritative CI command list.
// Run from any directory with Node 22. --browser requires installed Playwright/Chromium.
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const args=process.argv.slice(2);
if(args.some(a=>a!=='--browser'))throw Error('Usage: node dev-tools/lan-preflight.cjs [--browser]');
const syntax=['server.js','lan-client.js','voice-engine.js','voice-studio.js','voice-bank.js','launcher-inventory.js','game-save.js','survey-engine.js','sheep-engine.js','sheep-lan.js','sheep-browser.js','sheep-shared.js','wizarding-engine.js','wizarding-trials.js','wizarding-lan.js','wizarding-lan-ui.js','dialogue/wizardingworld.js','lan.browser.test.js'];
const suites=[
 ['dev-tools/sheep-test.cjs'],
 ['tests/sheep-audit.cjs'],
 ['--test','sheep-lan.test.js'],
 ['--test','lan.test.js','experience.test.js','voice-studio.test.js','launcher.test.js','adventure-lan.test.js','game-save.test.js','dice-bluff-lan.test.js']
];
let failures=[];
function run(argv){console.log('\n> node '+argv.join(' '));const result=spawnSync(process.execPath,argv,{cwd:root,stdio:'inherit'});if(result.status!==0){failures.push(argv.join(' '));console.error(result.error||result.signal||'Exit '+result.status);}}
for(const file of syntax)run(['--check',file]);
for(const suite of suites)run(suite);
if(args.includes('--browser'))run(['--test','lan.browser.test.js']);
if(failures.length){console.error('\nPreflight failed:\n'+failures.map(s=>' - '+s).join('\n'));process.exitCode=1;}else console.log('\nPreflight passed.');
