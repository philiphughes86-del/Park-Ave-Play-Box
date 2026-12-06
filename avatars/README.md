# Blob avatar & rewards foundation (not integrated)

Based on the multiplayer-lan snapshot e41c784e972220fe5787ffa508ef68b3f059d151. No existing runtime, launcher, networking or history files have been changed. This is a foundation, not a completed migration.

- cosmetics.js: shared catalogue, normalisation, ownership/equip validation, rarity-weighted unowned offers, validated pure claim and example achievement.
- blob-renderer.js + blob.css: shared SVG renderer, original reference silhouette, composited layers, temporary rainbow and basic animations. Material and animation polish remains; not all motion concepts are unique yet.
- API: `PAPBBlob.render(profile.cosmetics,{size:64,rainbow:true,reducedMotion:false,state:'celebrate'})`. Keep previous-winner crown in existing lobby code outside this renderer. Use the same API from Avalie's Adventure. The override never changes ownership.
- Catalogue contains 71 options including no-effect options and one example exclusive; 32 starter options. Initial smaller catalogue, not the proposed 114-item full catalogue.

## Integration requirements

Existing LAN server creates ephemeral IDs in join() and aggregates history by normalised names; the existing browser profile is locally stored. Introduce durable server-owned profile IDs and recovery credentials, with explicit host-approved legacy mapping; do not auto-merge ownership by display name. Preserve historical records/cash/prizes. Persist cosmetic updates and claim ledger atomically, never trust client-provided owned items, offers or achievement stats. Reject test/bot progression. Store only private server-side profile data, never commit it.

Survey Says uses the existing mystery-answer trigger in index.html initRewards/recordAnswer, called from survey-engine.js's VM. Replace the award at the actual claimant event, not at random match start (claimant is unknown then). Keep alert/spin/reveal and existing eligibility, remove new fictional prize values from the reveal and voice, and retain existing historical values. Decide whether to grant one random cosmetic immediately or offer a private selection in the existing reveal flow; no separate prize system. Handle exhausted collections gracefully. Use server-created reward IDs and atomic idempotent claims. Cards of Stupidity cash scoring remains unchanged. Existing champions remain independent. Existing avatar fields are raw or escaped emoji strings in multiple renderers (index.html, lan-client.js, cards-engine.js); replace display call sites using safe render output and keep identity separate. Add mobile wardrobe with compact tabs and locked states. Add asset serving, server API, tests for both games and real browser viewport QA. Main branch contains separate Sheep work, not present in this LAN snapshot; integration requires reconciliation. Do not merge until launcher work is complete and regression-tested.

Run `node --test avatar/cosmetics.test.cjs` in a checked-out branch. The foundation logic was exercised in a JavaScript isolate before commit, not in Node or a browser. Full LAN regression and visual checks are pending.

## Launcher 05 integration candidate

Baseline 7dfe7c30e9b024d93474c1f47988e0a41cab3214. Moved modules into updater-approved avatars/ directory. Added allowlisted serving and legacy-emoji-to-blob renderer bridge, applied to the existing lobby/join, reactions, Survey Says stage and results, Cards cash leaderboard and glory rendering call sites. Existing avatar IDs remain unchanged in saved history and network payloads. This is an initial rendering migration, not the full rewards integration. Legacy IDs are mapped to starter colours, not durable cosmetic profiles; some colours repeat. Existing prize flow remains unchanged until durable ownership is implemented and tested. No launcher files changed. No production merge. Browser/Node/regression testing remains necessary.
