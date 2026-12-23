'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
// The device keyboard hook is shared by every game: any focused text field is centred, and Survey hides its score strip and board while typing.
test('device keyboard: shared hook covers every game and Survey makes room for the answer box',()=>{
 const client=read('lan-client.js');
 assert.match(client,/function fitPhoneKeyboard\(\)/);assert.match(client,/matches\?\.\('input:not\(\[type=checkbox\]\):not\(\[type=radio\]\),textarea'\)/);assert.match(client,/scrollIntoView\?\.\(\{block:'center'\}\)/);
 assert.ok(read('index.html').includes('body[data-pav-native-keyboard][data-survey-phone=yes] .ss-phone[data-ss-role=act]:not([data-ss-phase=choice]) :is(.ss-scorestrip,.ss-miniboard){display:none}'));
});
test('Lost, Vault, Park Golf and Park Manor phone stages fill the screen edge to edge',()=>{
 const html=read('index.html');
 assert.ok(html.includes('#main .pav-phone-content:has(>.pav-match-body>:is(.lit-live-phone,.vh-live-phone,.pg-live-phone,.pm-live-phone)){padding:0!important}'));
 assert.match(html,/:is\(\.lit-stage,\.vh-phone,\.pg-phone,\.pm-phone\)\{flex:1 0 auto;min-height:100%;border-radius:0!important\}/);
 assert.match(read('games/lost-in-translation/lost.css'),/\.lit-phone \.lit-colour-grid\{grid-template-columns:repeat\(8,1fr\)/);
});
test('Lost, Vault, Park Golf and Park Manor paint their background behind the phone header, like Sheep',()=>{
 const html=read('index.html');
 for(const g of ['lit','vh','pg','pm'])assert.ok(html.includes('#main>.pav-phone-shell:has(.'+g+'-live-phone){background:'),g);
 assert.ok(html.includes(':is(.lit-stage,.vh-phone,.pg-phone,.pm-phone){background:transparent!important}'));
});
