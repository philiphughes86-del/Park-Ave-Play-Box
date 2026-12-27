'use strict';
// A conservative compatibility gate. Any changed rules/adapter source requires a new
// explicit compatibility audit; CSS/art-only changes outside these files are safe.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const versions={manor:{release:'1.6.2',rules:12,save:0,files:['games/manor/manor-lan.js','games/manor/manor-shared.js','dialogue/manor.js']},golf:{release:'0.9.1',rules:17,save:1,files:['games/golf/golf-lan.js','games/golf/golf-physics.js','games/golf/golf-courses.js','games/golf/golf-ai.js','games/golf/golf-locker.js','dialogue/golf.js']},vault:{release:'0.4.6',rules:5,save:1,files:['games/vault/vault-lan.js','games/vault/vault-engine.js','games/vault/vault-elements.js','dialogue/vault.js']},lost:{release:'0.3.6',rules:5,save:1,files:['games/lost-in-translation/lost-lan.js','games/lost-in-translation/lost-content.js','dialogue/lost.js']},wizardingworld:{release:'0.7.16',finalised:true,rules:64,save:53,files:['games/wizarding/wizarding-engine.js','games/wizarding/wizarding-trials.js','games/wizarding/wizarding-lan.js']},fortunewheel:{release:'0.10.2',rules:16,save:12,files:['games/fortune-wheel/fortune-wheel-lan.js','games/fortune-wheel/fortune-wheel-geometry.js','games/fortune-wheel/fortune-wheel-content.js','dialogue/fortunewheel.js']},dicebluff:{release:'1.0.1',rules:1,save:1,files:['games/dice-bluff/dice-bluff-engine.js','games/dice-bluff/dice-bluff-lan.js','dialogue/dicebluff.js']},fortunes:{release:'1.5.29',finalised:true,rules:9,save:1,files:['games/survey/survey-engine.js','index.html','dialogue/fortunes.js','games/survey/survey-content.js']},stupidity:{release:'2.8.6',finalised:true,rules:17,save:8,files:['games/cards/cards-engine.js','dialogue/stupidity.js']},sheep:{release:'1.4.3',finalised:true,rules:9,save:1,files:['games/sheep/sheep-engine.js','games/sheep/sheep-lan.js','games/sheep/sheep-content.js','dialogue/sheep.js']},avalie:{release:'6.6.68',finalised:true,rules:32,save:6,files:['games/adventure/adventure-engine.js','games/adventure/adventure-lan.js']}};
for(const v of Object.values(versions)){const hash=createHash('sha256');for(const file of v.files){let data=fs.readFileSync(path.join(__dirname,file),'utf8').replace(/\r\n/g,'\n');if(file==='index.html')data=data.match(/<script>([\s\S]*?)<\/script>/)?.[1]||data;hash.update(file+'\0'+data+'\0');}v.fingerprint=hash.digest('hex');}
// Only these exact, path-only revisions retain their pre-move save keys.
// Any future source change still produces a distinct fingerprint.
const relocated = {
  wizardingworld: ['1b798e49b0b4dbc2f48b09da9bf3a1066740f464a42e10882c7bf50b956c1d79', 'e73f48f2545100201cb3724ba40c0d7b629dba3013d3096ea48f97b5eba9d7bf'],
  fortunewheel: ['34c35b3497728332e7e41fe2f1771750d9d707406d959d716be8db4754716b09', '3fbe701736c088892bd4074698fbd3b5823a6e2ad53ec697742a36210cbefc61'],
  dicebluff: ['ee1c6cf4581672b9ca68cef83ade7be58c61fb0a9b6279c11439868a2718d7d5', '0263543c4b6d5b785b815d9c236ad1b2395a4b3b86372d1f46a92024f7d8f238'],
  fortunes: ['150f28540452761e5badcb1906edeedee38a9eb40e558a80c4e585f5bf3e9b4a', '063aea530d08db7ca733298ba77d466600e76304664735cb4e62b4509c5c4dbb'],
  stupidity: ['be013516693fa1284b068a62ce8f1cf97beff80a455e426f5c735adf6ebb5731', '06a4b7f081c6e58b2bbe4a47d3c648e6b896d67a59c96da22d4d2a6924475716'],
  sheep: ['122e4fd1accb367e9f0c36629c2378f66e1c07d9a8f507335e25cf93b468668b', '0efd4b41e688eff18066227a7d1c1918f72fff7ad7151c273200d79c5ca46f83'],
  avalie: ['0ae4a526bfb82820c066a18c5f9866936f91ccef750a55bfe83ee2e77d2a31c6', '2f17bfd4ba7e40296168681f7e6c8e846b363fff70d8f49bfea4ecc25b0a2b5c'],
};
for (const [id, [current, previous]] of Object.entries(relocated)) {
  if (versions[id]?.fingerprint === current) versions[id].fingerprint = previous;
}
// Wizarding 0.7.4 only adds a subtitle fallback for errand teams 3+ (no state change), so 0.7.3 saves still resume.
if(versions.wizardingworld.fingerprint==='1b00d079ed740ef14ce80edac685bc5d84a68a394d879fc934cefbc7ebfea96e')versions.wizardingworld.fingerprint='2adb0acff3009c4766086e57825935237e002dcfbeea2bc1b086fcd7b5005827';
// Wizarding 0.7.11 rewords bean and Magic Card text and 0.7.12 restores TV reward reveals (narration queue is not saved; no state change), so 0.7.8-0.7.11 saves still resume.
if(versions.wizardingworld.fingerprint==='82f0e708acb9efe86e9df9f5e9bd0ee22919a75f5004152fc0d7877022516863')versions.wizardingworld.fingerprint='1db4b53d5d66a0595ee7160d09d157f0bb66af2bc09e08a4b5bad1f600daf0ae';
// TV redesign (shared final results podium) is presentation only in the Survey script, so 1.5.23 Survey saves still resume.
if(versions.fortunes.fingerprint==='95fe451ec0ffc6d6b14038ad4dd5d2c675f037d85a785491bcb24078f9c6b6ed')versions.fortunes.fingerprint='b59c5907a7b1963d1a23485dfeb88ccd75614717bd0f23737de2ef475a7dbca2';
// Sheep 1.2.2 only adds recipient Bloobies to the TV award scene (presentation), so 1.2.1 saves still resume.
if(versions.sheep.fingerprint==='3eeeba4405129766542e36ba62f31fca25ee8be94681c557215c9a437eb1173c')versions.sheep.fingerprint='2d58fa4e4a8a19e08edf8cec272ead1bda0fc65d8a084c3a12d13b849b5e577f';
// Survey 1.5.25 only adds the presenter name to the TV caption (fuller TV layout), so earlier saves still resume.
if(versions.fortunes.fingerprint==='c6755efce51691e39baf526ab02137f1de08eb348842e2bf73cb1e06613055bd')versions.fortunes.fingerprint='b59c5907a7b1963d1a23485dfeb88ccd75614717bd0f23737de2ef475a7dbca2';
// Survey 1.5.26 only rebuilds How to Play into the shared TV layout, so earlier saves still resume.
if(versions.fortunes.fingerprint==='c740a71d306b91743ba99908abddadca486a4b9c2cb97b1aca2162db6b29aba1')versions.fortunes.fingerprint='b59c5907a7b1963d1a23485dfeb88ccd75614717bd0f23737de2ef475a7dbca2';
// Survey 1.5.27 only renames the shared settings tabs (Game, Players, Show), so earlier saves still resume.
if(versions.fortunes.fingerprint==='a834e893d461286f11923ba45773daf727f4a158a233e432015ee70c0c3ba78f')versions.fortunes.fingerprint='b59c5907a7b1963d1a23485dfeb88ccd75614717bd0f23737de2ef475a7dbca2';
// Sheila's lobby name is a Lost-only copy change in the shared HTML, not a Survey rules change.
if(versions.fortunes.fingerprint==='b340d99fb8c44a33aa0e8847e5176c5c019cc98b0678a0f801b836e4bb1a7e03')versions.fortunes.fingerprint='b59c5907a7b1963d1a23485dfeb88ccd75614717bd0f23737de2ef475a7dbca2';
// Lost in Translation 0.2 only changes its lobby player count (4–8) in the shared HTML, not Survey rules.
if(versions.fortunes.fingerprint==='90c97ba9884d4f1b555f6fdf0c04a921f2f9c2e10a998187e4ee4fac78cc9c3e')versions.fortunes.fingerprint='b3654f03da78cdd0f513e5189d7012235965b8fa11a51a8ba3ccbff56f3b0d53';
// The shared results page also knows Park Manor now: presentation only, so earlier Survey saves still resume.
if(versions.fortunes.fingerprint==='78b39abb0118f044e63878684f37093baef8932ed35621130c75cbd296d176d6')versions.fortunes.fingerprint='5bc9fc56a02fd870f18b0b5628f7977a27beeb250dca46353ee126e937c9e49a';
// Adventure 6.6.67 only rewords card text (Magic Muddle, Topsy Turvy, Follow the Leader, Orange Thief, Bubble Float), so 6.6.66 saves still resume.
if(versions.avalie.fingerprint==='48f291d52c40224ec6a44897864e1b941281653c1f7c38133c54df4eb598c8a7')versions.avalie.fingerprint='18067f4c3eb9fe54c7402d7a5de707fe5b8effc7f9452907edfd59e53dc3370b';
// Title artwork changes only: preserve exact previously accepted save keys.
if(versions.fortunes.fingerprint==='94989aaf1982de95fc981d5f3b074409c48f506608abfa4e9b374c2900d5991b')versions.fortunes.fingerprint='b3654f03da78cdd0f513e5189d7012235965b8fa11a51a8ba3ccbff56f3b0d53';
if(versions.stupidity.fingerprint==='5daf4bd1fb5a17b3d7626b2140aee6122b578caaf808df808330425fec6abb6d')versions.stupidity.fingerprint='db0b6d8836d6ce42936449090258f911ce54acd7871382fdb4c8b739b90c692e';
// Release pass 20 Dec: demo packs leave the setup menus, prototype labels go, the Sheep crowded pen fits, Lost and CHAOS! get shared results , Sheep music is louder and Cards, Lost, CHAOS! and Vault get music slots; no rules or saved state change, so earlier saves still resume.
if(versions.fortunewheel.fingerprint==='45e195fbfe9441f8940477e0ab51ee2db20fa5fab6be917738bd2726e80d85e8')versions.fortunewheel.fingerprint='e9b47791c595551290fd8e127ea99e91e8a10e430605b0fb91d82752ae19be86';
if(versions.fortunes.fingerprint==='86fd99ca1338de4498c3d17c68aec9eb4663d202f2f8827b06814de5401cdc13')versions.fortunes.fingerprint='b3654f03da78cdd0f513e5189d7012235965b8fa11a51a8ba3ccbff56f3b0d53';
if(versions.sheep.fingerprint==='1018d700e4785313d0664c0d38be955ccb71d4fbbe046e2bf1ba05ff7dd20ca6')versions.sheep.fingerprint='9590a43ac9ff963ca199184d3a9bc664ce498b12e0c018273e83adeff1d263ea';
// 23 December 2026: presenter wording only (no possessives, accents or money signs in recorded lines). Rules and saved
// state are unchanged, so games saved just before it still resume.
const rewordedLines={
 golf:['17966761dea8c944dea5634a3f53809f5d019c8a22cf6accc5ae9fe347d8babc','01b4e30f44d343880a2d9c071bc9872bf04992fa15f3f44934dabb4a4cc873cd'],
 vault:['4aa6cdaaaf345d6a6d7265c9d87c63527e8f5eafea2ac11a95f5ab18d6aefdbe','30879d766bf982cdd7d0e14eb89816b7f05d58ad128d7e6aa045bedef5e1e9da'],
 lost:['3e8aa84b098221b1e3ecacce376ac88d44bdf370a9ccbbac0ef02182cc2ffecd','a33104719327e03fac880bfa9231a1c0de7de317ec1a36b9f6464d6309592ff7'],
 fortunewheel:['9a52874e230b682ca385c40fb68694acbed3492f136e582268393c172c7c304b','cb67cbd8ebc0251ceb6683bd5376dc0fad4e4ac9fc93bc834d46b0d6c606e70e'],
 fortunes:['7066ffed82ef31cf118a69441aa053206c981ba9785fd03bedcc9bd3b63f430f','5bc9fc56a02fd870f18b0b5628f7977a27beeb250dca46353ee126e937c9e49a'],
 stupidity:['ee23e19774fdf07a72e8382fbc7a4989c4299eae51bfe5430394ae87d2400148','db0b6d8836d6ce42936449090258f911ce54acd7871382fdb4c8b739b90c692e'],
 sheep:['4b4a234d4d06f40f891ee1a682d4ef8f7e7770cbc2348ec6d054e672c4f54e21','509c8fec7b0f5901fe71f78a1d74baf0665340d057204bb35d938e920dfc9880']
};
for(const [id,[current,previous]] of Object.entries(rewordedLines))if(versions[id].fingerprint===current)versions[id].fingerprint=previous;
// Cards-only result copy and table changes leave the exact Survey save key unchanged.
if(versions.fortunes.fingerprint==='122b7cef533246a3842c472390713821f1d6756be14f65403c465f8735006cbe')versions.fortunes.fingerprint='5bc9fc56a02fd870f18b0b5628f7977a27beeb250dca46353ee126e937c9e49a';
function capture(id,engine){const v=versions[id];if(!v||!v.save||!engine?.checkpoint)return null;const data=engine.checkpoint();return data?{id,release:v.release,rules:v.rules,save:v.save,fingerprint:v.fingerprint,data}:null;}
// Exact audited 0.6.92/0.6.93 Wizarding checkpoints use the same schema. Restore replaces only uncompleted Moonstone stars.
const moonstoneCompatible=new Map([['226652be590e690581b59409f703f085d622e2ee3eab03e4d3cbdf2e9007562b','0.6.96'],['4e9e6827319b3045fb5f251e7f3a5de12005493409ad5d910d9a0482efed6ddb','0.6.93'],['39cb6cd268de41dbb1a06f54ad8038c5903bbb9fbc7cfd7a1c7abecc834e8296','0.6.92']]);
// Golf 0.8.6 only changes future completed-result eligibility. State, scoring,
 // physics and card rules are unchanged, so retain the exact audited 0.8.5 save key.
if(versions.golf.fingerprint==='e06af5d67ca0e06bd2dc3392ec540602e1f5b73b6c56aaf4e27da5310071d2f0')versions.golf.fingerprint='01b4e30f44d343880a2d9c071bc9872bf04992fa15f3f44934dabb4a4cc873cd';
// 25 Dec: End game & save results now records cash for profiles (result records only, no saved-state change), and Lost's
// Showdown clock keeps running while someone types (same saved fields), so saves made before this still resume.
if(versions.wizardingworld.fingerprint==='fc7ce5a71faffb429b707030076665c20b14ac926bfee129f72d9ec014095a7a')versions.wizardingworld.fingerprint='1db4b53d5d66a0595ee7160d09d157f0bb66af2bc09e08a4b5bad1f600daf0ae';
if(versions.fortunewheel.fingerprint==='627a8c09fe8009706e8dec1bb2f7e39a5873764d7938139ed3ea5f5c6a22d512')versions.fortunewheel.fingerprint='cb67cbd8ebc0251ceb6683bd5376dc0fad4e4ac9fc93bc834d46b0d6c606e70e';
if(versions.golf.fingerprint==='b771a7d8a9bd41d3cb97bbc8b658523e98090fe63bea768b07d8817f434c1a79')versions.golf.fingerprint='f6581b7d25949da34a9aaf7ee88ba98fd2f8829461882f59d2bcf0ef23c3203e';
if(versions.vault.fingerprint==='d437c75465a5149066babc48bbef0d18249bd5522ec68d50bd9a4b099638a8fc')versions.vault.fingerprint='30879d766bf982cdd7d0e14eb89816b7f05d58ad128d7e6aa045bedef5e1e9da';
if(versions.lost.fingerprint==='877ad30b2f30139687a5fd10e1380d402def1c729e2e78553c6f46c90d1e910d')versions.lost.fingerprint='a33104719327e03fac880bfa9231a1c0de7de317ec1a36b9f6464d6309592ff7';
// Exact 0.8.4 Golf saves have identical state fields; resumed shots finish unchanged,
 // and the new between-shot card rule takes effect at the next card window.
const golfLatest=v=>v.save===1&&(v.rules===13&&v.fingerprint==='01b4e30f44d343880a2d9c071bc9872bf04992fa15f3f44934dabb4a4cc873cd'||v.rules===14&&v.fingerprint==='6e02bae8ad816418a046d20c50e9336106e5940b99aae0bc42a722d36a8f0baf'||v.rules===15&&v.fingerprint==='3210f9c0e1c8c66587bdc295b577c4dcd9f99bf93eddc1f1bd4b377dc11c4215'||v.rules===16&&v.fingerprint==='dc3131eba8ba054b10dcd7d0e7b60221803c30f75eac420778452ab4c744ee9d'||v.rules===17&&v.fingerprint==='f6581b7d25949da34a9aaf7ee88ba98fd2f8829461882f59d2bcf0ef23c3203e');
const golfCardWindowCompatible=(r,v)=>r.id==='golf'&&r.release==='0.8.4'&&r.rules===12&&r.save===1&&r.fingerprint==='bc19cf865f5f8d511d8b8ef1a6d92a4a0c3c085215e16b5b926ce3208bed1a79'&&golfLatest(v);
// 0.7.5–0.7.7 have identical checkpoint fields. Restore initializes shared reward offers and validates pending choices.
// Golf 0.8.8: balls pass through each other in Together mode. Saved state fields are identical, so exact
 // 0.8.7 saves resume and the change applies from the next shot.
const golfPassThroughCompatible=(r,v)=>r.id==='golf'&&['0.8.5','0.8.6','0.8.7'].includes(r.release)&&r.rules===13&&r.save===1&&r.fingerprint==='01b4e30f44d343880a2d9c071bc9872bf04992fa15f3f44934dabb4a4cc873cd'&&golfLatest(v)&&v.rules>13;
// Golf 0.8.9: ghost balls pass through bumpers and moving obstacles, tiny balls bounce harder. Same state fields.
const golfGhostCompatible=(r,v)=>r.id==='golf'&&r.release==='0.8.8'&&r.rules===14&&r.save===1&&r.fingerprint==='6e02bae8ad816418a046d20c50e9336106e5940b99aae0bc42a722d36a8f0baf'&&golfLatest(v)&&v.rules>14;
// Golf 0.9.0: in Turns the last hole winner goes first, ties keep the previous order. Same state fields; applies from the next hole.
const golfHonourCompatible=(r,v)=>r.id==='golf'&&r.release==='0.8.9'&&r.rules===15&&r.save===1&&r.fingerprint==='3210f9c0e1c8c66587bdc295b577c4dcd9f99bf93eddc1f1bd4b377dc11c4215'&&golfLatest(v)&&v.rules>15;
// Golf 0.9.1: no card time between shots; cards are played from the phone during play. Same state fields, and a
 // save made during the old card time still resumes and carries on into aiming.
const golfLiveCardsCompatible=(r,v)=>r.id==='golf'&&r.release==='0.9.0'&&r.rules===16&&r.save===1&&r.fingerprint==='dc3131eba8ba054b10dcd7d0e7b60221803c30f75eac420778452ab4c744ee9d'&&golfLatest(v)&&v.rules>16;
const wizardRewardsCompatible=(r,v)=>r.id==='wizardingworld'&&((['0.7.5','0.7.6','0.7.7'].includes(r.release)&&r.rules===62&&r.save===52&&r.fingerprint==='1df5ac11ee31359f3e8d3cc0d936d9b0346d607abf5a04de75ad319a19667814')||(r.release==='0.7.8'&&r.rules===63&&r.save===53&&r.fingerprint==='08b161dbfdd93f8e57d11afcf13f63e6eeae00acfe77078359fa7a4797ced0da'))&&v.rules===64&&v.save===53&&v.fingerprint==='1db4b53d5d66a0595ee7160d09d157f0bb66af2bc09e08a4b5bad1f600daf0ae';
function compatible(record){const v=versions[record?.id];return !!(v&&v.save>0&&record.data&&(golfCardWindowCompatible(record,v)||golfPassThroughCompatible(record,v)||golfGhostCompatible(record,v)||golfHonourCompatible(record,v)||golfLiveCardsCompatible(record,v)||wizardRewardsCompatible(record,v)||record.rules===v.rules&&record.save===v.save&&(record.fingerprint===v.fingerprint||record.id==='wizardingworld'&&moonstoneCompatible.get(record.fingerprint)===record.release)));}
function restore(record,engines){if(!compatible(record)||!engines[record.id]?.restore)return false;try{engines[record.id].restore(record.data);return true;}catch(e){engines[record.id].stop();console.error('Game restore rejected:',e.message);return false;}}
module.exports={versions,capture,compatible,restore};

// Sheep 1.4.3 adds an opt-in question pool and holding layout, leaving existing match checkpoints unchanged.
if(versions.sheep.fingerprint==='17e57017193001def0099d4bc43735fc5d558ca355c69672e812161c24d02035')versions.sheep.fingerprint='509c8fec7b0f5901fe71f78a1d74baf0665340d057204bb35d938e920dfc9880';
