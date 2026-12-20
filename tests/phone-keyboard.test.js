'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
// The device keyboard hook is shared by every game: any focused text field is centred, and Survey hides its score strip and board while typing.
test('device keyboard: shared hook covers every game and Survey makes room for the answer box',()=>{
 const client=read('lan-client.js');
 assert.match(client,/function fitPhoneKeyboard\(\)/);assert.match(client,/matches\?\.\('input:not\(\[type=checkbox\]\):not\(\[type=radio\]\),textarea'\)/);assert.match(client,/scrollIntoView\?\.\(\{block:'center'\}\)/);
 assert.ok(read('index.html').includes('body[data-pav-native-keyboard][data-survey-phone=yes] .ss-phone[data-ss-role=act]:not([data-ss-phase=choice]) :is(.ss-scorestrip,.ss-miniboard){display:none}'));
});
