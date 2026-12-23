'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const lobby=require('../dialogue/lobby');
const ids=['fortunes','stupidity','sheep','wizardingworld','fortunewheel','lost','vault','avalie','golf','manor'];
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
 const v=require('../dialogue/vault'),l=require('../dialogue/lost'),a=require('../dialogue/avalie');
 const check=(m,n,groups)=>{assert.ok(m.lines.length>=n);for(const id of groups)assert.ok(m.lines.some(x=>x.id===id),m.id+' missing '+id)};
 check(v,65,['welcome','start','step-1','cracked-1','strike-last','time-10','chaos-power','chaos-power-back','chaos-shuffle','chaos-switch','open','lockdown-early','lockdown-time','lockdown-strikes','results']);
 check(l,90,['pass','mic-golden-first','mic-golden-another','sd-buzz','sd-wrong','sd-timeout','sd-nobody','tie','closing-early']);
 assert.equal(v.presenter,'Nova');assert.match(v.lines.find(x=>x.id==='welcome').text,/Nova/);
 assert.equal(a.lines.find(x=>x.id==='prankDraw-orange-0').text,'Uh oh! A mango prank! Who is going to be the unlucky adventurer?');
});

test('Clive, Sheila and Nova have usable variation banks with truthful named introductions',()=>{
 const g=require('../dialogue/golf'),l=require('../dialogue/lost'),v=require('../dialogue/vault');
 const pool=(m,id)=>m.lines.filter(x=>x.id===id||x.id.startsWith(id+'-v'));
 for(const [m,min,groups] of [
  [g,254,{'welcome':3,'aim':7,'turn':13,'go':12,'score-leader':5,'score-tie':3,'award-sharp':2,'award-bonks':2,'award-pranks':2,'award-wins':2,'award-water':2,'hole-football':3,'hole-racing':3,'hole-christmas':3,'ace':4,'eagle':3,'birdie':4,'par':3,'bogey':3,'water-protected':3,'bonk':5,'quiet':5,'final-early':2,'final-tie':2,'final-trails':2}],
  [l,119,{'welcome':3,'ready':3,'ready-mic':3,'ready-mic-2':4,'ready-mic-go':4,'hint':4,'pass':5,'closing-early':3}],
  [v,100,{'welcome':3,'crew':3,'briefing':2,'start':4,'halfway':4,'last-step':4,'open':4,'lockdown-early':3,'results':4}]
 ]) {
  assert.ok(m.lines.length>=min);
  for(const [id,count] of Object.entries(groups))assert.ok(pool(m,id).length>=count,m.id+': '+id);
  for(const line of pool(m,'welcome')){assert.ok(line.text.includes(m.presenter),line.id);assert.ok(line.text.includes(m.title),line.id)}
 }
 assert.ok(pool(g,'turn').every(x=>!/twenty seconds|20 seconds/i.test(x.text)));
 assert.ok(pool(v,'welcome').every(x=>!/job card/i.test(x.text)));
});

// Phil, 23 December 2026: Chatterbox trips over marks inside words (Éclair, everyone's) and money signs. Everyday
// contractions such as "that's" and "you've" record well, so they stay. Reword anything else instead of allowing it here.
test('No recorded line has accents, possessive apostrophes, money signs, brackets or long dashes',()=>{
 const everyday=/^(?:(?:that|let|it|here|there|what|who)['’]s|(?:you|we|they)['’](?:ve|re|ll)|i['’](?:m|ve|ll|d)|(?:is|was|are|were|do|does|did|has|have|ca|wo|could|should|would)n['’]t)$/i;
 for(const id of ids){
  const manifest=require('../dialogue/'+id);
  for(const l of [...manifest.lines,...(lobby[id]||[]),...(manifest.templates||[])]){
   const words=(l.text.match(/[\p{L}\p{N}]*['’][\p{L}\p{N}]*/gu)||[]).filter(w=>!everyday.test(w));
   assert.deepEqual(words,[],id+' '+l.id+': '+l.text);
   assert.doesNotMatch(l.text,/[^\x00-\x7f‘’“”…]|["“”()\[\]*#&@%\/+]|\d,\d|[!?]\./,id+' '+l.id+': '+l.text);
  }
 }
});
