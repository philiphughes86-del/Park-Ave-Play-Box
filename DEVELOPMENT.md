# Park Ave Play Box | Chat and Codex development guide

## Start each session

Use the connected GitHub repository [philiphughes86-del/Park-Ave-Play-Box](https://github.com/philiphughes86-del/Park-Ave-Play-Box/tree/multiplayer-lan). Explicitly select **multiplayer-lan** on every read and write. GitHub defaults to main. Leave main, Pages and historical branches alone unless requested. A desktop installation contains private data and may have stale documentation.

Read the current branch head and fetch this file again at that revision. Read GAME-BUILD-STANDARD.md, .agents/skills/park-ave-game-build/SKILL.md, the latest relevant decisions in PROJECT-HANDOVER.md, and the game's source, tests and audit. The 14 December 2026 publish-first section supersedes older candidate workflows. Historical filenames may predate the directory migration in db4b3d1. Check the live tree before editing. Preserve approved mechanics. Ask about unresolved design choices. For an audit or discussion, report findings without publishing changes.

## Find the game

| Title | Source folder | Dialogue ID |
| --- | --- | --- |
| Survey Says! | games/survey/ | fortunes |
| Cards of Stupidity | games/cards/ | stupidity |
| Don't Be a Sheep | games/sheep/ | sheep |
| Avalie's Adventure | games/adventure/ | avalie |
| Wizarding World | games/wizarding/ | wizardingworld |
| Fortune Wheel (preview) | games/fortune-wheel/ | fortunewheel |
| Dice Bluff (retired, retain compatibility) | games/dice-bluff/ | dicebluff |

## Keep the structure clean

- Keep title-specific engines, LAN adapters, content loaders, browser scripts and preview HTML in the game's folder. Never recreate flat copies. Keep shared lobby and platform entry points in place. Survey also runs code from index.html.
- Keep dialogue/<id>.js, dialogue/lobby.js, avatars/ and assets/ paths stable. Use assets/music/ and assets/sfx/adventure/ for existing local sound conventions. Preserve cue IDs, assignments and reusable recordings.
- Keep supporting documents in docs/, audits/ or design/, tools in dev-tools/ and development tests in tests/. Keep launcher.test.js at root because installed updaters execute it. Register tests in dev-tools/lan-preflight.cjs or the LAN workflow. Keep scratch files outside the checkout.
- `pages/admin/` contains the device manager and Voice Studio pages. Keep `/admin/devices` and `/admin/voices` stable. Published desktop installs can use `assets/branding/`, `voice/` and `data/` locally. Never add those household assets to Git. Keep private packs and rotation under `data/games/<game>/`. Keep active logs under `data/logs/`, with old logs archived privately. Keep `index.html` at the root for the static preview, the installed updater and the Survey engine.
- Check every moved path in Node imports, HTML, static preview, server.js allowlists and browser-only script stripping, lan-client.js, launcher-inventory.js, game-save.js, tools, tests and workflow. Test both old HTTP URLs and new disk paths. Keep private modules inaccessible. Review launcher ZIP filtering in Update Play Box.ps1. Existing launchers must be able to stage the release with their current helper. Ship a compatible bridge first if required.
- Never put private packs, audio, samples, family records, sessions, logs, models, keys or local art in public Git. Use synthetic fixtures. Leave the Python environments and writable data paths intact. The launcher archives recognised old sources under .playbox-updates/flat-layout-*. Back up household data separately. Never bulk-delete old paths or backups.

## Finish every approved development pass

1. Fetch the latest LAN SHA. Work from that tree. Review concurrent changes, preserve unrelated fixes and avoid blanket branch merges.
2. Update affected component releases in launcher-inventory.js and game releases in game-save.js together. Check the visible lobby version for UI releases. Review rules, schema and source fingerprints. Test compatible resumes and safe fallback. Never bypass the fingerprint check to force a save through.
3. Add regression coverage, replace obsolete assertions and keep meaningful gates. Run Node 22 `node dev-tools/lan-preflight.cjs` in a clean source checkout. Add `--browser` with the workflow's Playwright and Chromium. Test updater staging, rollback and launcher startup for packaging changes. If Chat lacks a runtime, identify exactly what remains for CI or Codex.
4. Publish the approved change as one commit to multiplayer-lan using the current head as parent and an expected-head check. Stop and reconcile if it changed. Never force push. Confirm the remote SHA. If GitHub access is unavailable, report that nothing was published.
5. Check LAN networking checks for that exact SHA, including browser and Windows jobs. Repair failures and recheck. The desktop launcher handles installation according to its settings. Keep matches and voice jobs uninterrupted. Confirm the installed SHA separately in Control Centre. A successful push alone cannot confirm installation.
6. Update the relevant audit with evidence, versions, remaining gaps and physical checks. Report the commit and workflow links, tests actually run, any changed local assets or voice lines and what needs checking on the TV and phones. Apply the standard's status gates. Keep this guide current when paths or release procedures change.

## Black screen and performance reports

Record the game, phase, time, affected screen, browser, quality mode and whether phone input or audio continued. Compare display FPS, long frames, JS heap if available, server heartbeat, request failures and reconnects at the same time. Test Low versus Auto with identical player counts and local artwork. Distinguish a lost TV signal from a blank page or frozen scene: `display.signal` log rows come from Windows (`display-watch.ps1`) or a player's "TV went black" report, and `display.incident` rows come from the TV page. Keep diagnostic files private. Reproduce, measure before and after, check fallback and reconnect, then verify on the physical display.
