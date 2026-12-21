'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const lobby=require('../dialogue/lobby');
const ids=['fortunes','stupidity','sheep','wizardingworld','fortunewheel','lost','chaos','vault','avalie','golf'];
test('all ten active games have valid, unique presenter and lobby cues and valid template/exchange references',()=>{
 for(const id of ids){
  const manifest=require('../dialogue/'+id),lines=[...manifest.lines,...(lobby[id]||[])],byId=new Set(lines.map(l=>l.id));
  assert.equal(byId.size,lines.length,id+' duplicate cue');
  for(const l of lines){assert.ok(typeof l.text==='string'&&l.text.trim().length>0&&l.text.length<=500,id+': '+l.id);assert.ok(l.slot===1||l.slot===2,id+': '+l.id)}
  for(const t of manifest.templates||[])for(const ref of t.fallback||[])assert.ok(byId.has(ref),id+': missing fallback '+ref);
  for(const ex of manifest.exchanges||[])for(const ref of ex.cues||[])assert.ok(byId.has(ref),id+': missing exchange cue '+ref);
 }
});
test('new presenter banks cover their high-frequency and special public events, and Ava has the corrected mango line',()=>{
 const c=require('../dialogue/chaos'),v=require('../dialogue/vault'),l=require('../dialogue/lost'),a=require('../dialogue/avalie');
 const check=(m,n,groups)=>{assert.ok(m.lines.length>=n);for(const id of groups)assert.ok(m.lines.some(x=>x.id===id),m.id+' missing '+id)};
 check(c,110,['pip','bumble','mossy','twinkle-charm','twinkle','royal','attack','skip','draw2','swap','peek','shield-break','cancelled','restored','star','one-away','winner']);
 check(v,65,['welcome','start','step-1','cracked-1','strike-last','time-10','chaos-power','chaos-power-back','chaos-shuffle','chaos-switch','open','lockdown-early','lockdown-time','lockdown-strikes','results']);
 check(l,90,['pass','mic-golden-first','mic-golden-another','sd-buzz','sd-wrong','sd-timeout','sd-nobody','tie','closing-early']);
 assert.equal(v.presenter,'Nova');assert.match(v.lines.find(x=>x.id==='welcome').text,/Nova/);
 assert.equal(a.lines.find(x=>x.id==='prankDraw-orange-0').text,'Uh oh! A mango prank! Who is going to be the unlucky adventurer?');
});
