'use strict';
// Only unmodified files from LAN 185c2d8 qualify. No directory scans or deletion.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const originals = {
  'games/adventure/adventure-engine.js': '9c151c92cdd5bfc9ea170e6abe7adff45faa0cb46fb7b59332d7e123313f0a3e',
  'games/adventure/adventure-guide.js': '4f758fe9a88c66145860e8427d36dd496712b177149aeac3d42b5809a33c8994',
  'games/adventure/adventure-lan.js': 'b69a0c887fbe772d15be8a872da4da1d6bea5ffa349f48b6f78f605976593fbc',
  'games/adventure/adventure-preview.html': 'f7ac9e5d27b73c194c3e75fd544731bf6c2e05fa62e1d287b112bf1bec8e2176',
  'games/cards/cards-browser.js': '57c65bf8a811c2e5cbe5ef8b056818254313e6097b717ca5789fe3279de9ad2c',
  'games/cards/cards-engine.js': '7add47f25f7890c824c1935473def894df6c35f6dc3a030c55b765729d413d4e',
  'games/dice-bluff/dice-bluff-engine.js': 'c3702c70ad8ffaad0802fa867dd8542e9d2ee0dc4e8966e31b95d0f074359ee7',
  'games/dice-bluff/dice-bluff-lan.js': '5def61ed14cd00b64dfd087a4dd436101bfc690cb0fcd0f9aba618755f00c8fa',
  'games/fortune-wheel/fortune-wheel-content.js': 'e7b08e37542aaf5a2c6a7ebf9f2d4aea2002cf82f820779c21ef94ef877bf75c',
  'games/fortune-wheel/fortune-wheel-lan.js': '9b8166949579469136c4153787081921d91b91d8c328040da6826adde0d8af72',
  'games/sheep/sheep-browser.js': '64c609f5ee5f12b4814aa963b02ad374b1ac0ef2a404e848caaee082c70b7278',
  'games/sheep/sheep-content.js': '752e9b0092023727b47e8a75053cefdcaa731e3ee2d0fb147e5444b8df02b487',
  'games/sheep/sheep-engine.js': '25a58d5d8949917eb9142f220efd1689e0618f418e2a951807974828f15169df',
  'games/sheep/sheep-lan.js': 'bf255b01be5710ef798351d95cb10662c6bf7ef3ee40e2c6a04b297e54294cf7',
  'games/sheep/sheep-questions.js': '4d6bcdbaf4a96c6f60d65f6ad0e39faac537031ed84bdbb53d1de5220ad02789',
  'games/sheep/sheep-shared.js': '35942cbb5e3e1c54c829e39219585e1ea0bffaf68ecb32e4817725b1d56aa6d3',
  'games/survey/survey-content.js': '2e391e65ea55c2ded370a82c2b9074a8faf313eba75eaf20ecd339a427156240',
  'games/survey/survey-engine.js': '7d6943b164345e8c136eb69b04f2401645f43e31b8f1e65cd0fafa63a34c5445',
  'games/wizarding/wizarding-engine.js': 'c8dbdd6ee908211c17a0641fee291031b5f229c97726bd9c9945d4e60632555f',
  'games/wizarding/wizarding-lan-ui.js': 'a9d2e8a6abd8e6f7b484a9e2fb02106bac72ca239ff34c0efe2c320d2c3120e4',
  'games/wizarding/wizarding-lan.js': '89205502826086a9b7909169d53a6addfae748ffb074a3640c3931aa32fc8a9d',
  'games/wizarding/wizarding-trials.js': '9f6f6846513c49626a5f5dc85fe23a72c9afd30973ca20558529cc3fe77e6f44',
  'games/wizarding/wizarding-world-prototype.html': 'c40140d1e875d7edc2af04e3f056d88eebe9ea7d86be51340acbb8253b7d90d3',
  'tests/adventure-lan.test.js': 'b6dd0644dc21074a709910e280756058abc8153d5c6a86d82c2aff9f6d11feb7',
  'tests/dice-bluff-lan.test.js': '3c19d363be8111b7db24091647e53d719d964e8fc41ec8d1bd3122d3128fbecb',
  'tests/experience.test.js': 'a88f2a79b782c523d60157518a6eeb6b9b63bd886ad07dcf3ec67b100ea507a9',
  'tests/game-save.test.js': '483ecc66db1f7446ae0aa58e51161e5d86c219b0cf8c3b93b9826b9256be9d65',
  'tests/lan.browser.test.js': 'd136bf781415c04c45cba8e1b7196c6986f0b06ae91a8277662f0b4a140a5399',
  'tests/lan.test.js': 'bbaa316448261f2b5733d8f383acee3094598681f4667db945abc020591af5e8',
  'tests/sheep-lan.test.js': '126c06c5a4edbd82a65a0f99e2c239292d4053b38090272c1a01ee61af973da3',
  'tests/voice-studio.test.js': '3e13e588630a39bfc290c41693e99c7bc38e3423de9a0f87c8f681e1411071b3',
  'pages/admin/device-manager.html': '36d8f308823ce8711f76c1bb96d92f94d6b3d42cd331eea438a03247f5998914',
  'pages/admin/voice-studio.html': '4e8d1ad40bd6cdfc85d9087da2f0d79bcdbab47c37badfdcd84d78bf3ecbaea4',
};

function archiveFlatLayout(root) {
  const backup = path.join(root, '.playbox-updates');
  if (!fs.lstatSync(backup, {throwIfNoEntry:false})?.isDirectory()) return [];
  const moved = [];
  let folder;
  for (const [file, hash] of Object.entries(originals)) {
    const name = path.basename(file);
    const source = path.join(root, name);
    const stat = fs.lstatSync(source, {throwIfNoEntry:false});
    if (!stat?.isFile() || stat.size > 1024 * 1024) continue;
    // Developer tests are intentionally excluded from launcher downloads.
    if (!file.startsWith('tests/') && !fs.statSync(path.join(root, file), {throwIfNoEntry:false})?.isFile()) continue;
    const bytes = fs.readFileSync(source, 'utf8').replace(/\r\n/g, '\n');
    if (createHash('sha256').update(bytes).digest('hex') !== hash) continue;
    folder ??= fs.mkdtempSync(path.join(backup, 'flat-layout-'));
    fs.renameSync(source, path.join(folder, name));
    moved.push(name);
  }
  return moved;
}
module.exports = {archiveFlatLayout, originals};
