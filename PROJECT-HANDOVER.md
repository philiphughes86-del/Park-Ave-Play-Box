# Park Ave Play Box — build instructions and handover

## Standing instructions for every project chat

- **Implement agreed changes directly in GitHub**, rather than giving Phil a brief, patch to paste, or instructions to implement himself. Use the connected GitHub tools. The repository is `philiphughes86-del/Park-Ave-Play-Box`; the live home LAN branch is `multiplayer-lan`. Do not edit `main` or GitHub Pages unless expressly requested.
- Inspect the latest branch head and relevant source before editing. Read `PROJECT-HANDOVER.md`, `GAME-BUILD-STANDARD.md` and `.agents/skills/park-ave-game-build/SKILL.md` in the repository. The live branch is the source of truth; do not assume a previous chat's version is current.
- When discussing a genuinely undecided design, agree its rules first. Once Phil approves a change, make the implementation in the current turn. Group related changes into substantial passes; do not stop for approval after every small edit. If blocked, explain the actual tool error and what was or was not committed. Never invent a commit or deployment.
- Use GitHub fetch_file and update_file, or stage blobs and create a tree/commit with the current head as parent, then update_ref with expected_sha and no force. Split large tool batches to respect connector call limits. Check the head after publishing. Preserve unrelated changes and local/private assets.
- Run proportionate targeted checks and existing CI. Do not run expensive visual captures on every commit; screenshots are optional/manual. Distinguish simulation, automated browser checks and real LAN playtests. Report actual results, remaining issues, version and exact commit link. Phil checks real TV/phone visuals at home; never claim physical sign-off or installation from a commit.
- Keep game and launcher release tracking aligned (launcher-inventory.js and game-save.js); bump rules/schema versions for incompatible changes and respect save compatibility. No private family records, voice samples or production answer banks in Git.

## Shared design direction

UK English. Private family LAN party games, usually 4–6 players, support 2–8 where appropriate. Separate authoritative TV display and portrait phone controllers, no unnecessary scrolling. Server decides outcomes and validates action eligibility. Preserve reconnect identity, shared lobby, Bloobies, crowns, stats, host controls and turn vibration. Use consistent tactile controls, always-visible subtitles and optional sound/voice. Fixed dialogue is pre-generated per game; generate dynamic names/inputs only when needed with bounded fallback. Stable cue IDs and unchanged audio must be reused.

## Adventure working state — 9 December 2026

- Rainbow Classic: crystal ball rub-to-reveal; blue-grey standard, purple rainbow effect, red enchanted apple prank. Slow interior swirl, stationary pedestal, larger TV globe; inactive phone grey. Progressive number fade during rubbing still needs refinement/visual confirmation.
- Capybara Paradise: spinner benchmark; gold standard rim, rainbow rim for movement magic, orange rim for movement pranks.
- Demon Hunters: approved four-reel chrome/neon prototype. Three numeric reels (0/1/2, probabilities 40/35/25%), fourth separate magic reel (75% dash, 12.5% rainbow, 12.5% cursed charm when both enabled). All spin together, stop left to right. Add numbers, explicitly show adjusted movement if affected by a card, move then resolve magic card. Ava narrates introduction and sums; standard chrome/blue, rainbow iridescence, purple/crimson prank, inactive phone grey. Movement only, no real-money gambling. Check live branch for implementation status and CI; physical playtest and local voice generation are pending.
- Duck Splash: large TV bubbles bounce within the play area, each displaying a movement number or magic icon. Single phone bubble: tap pops one, hold quickly pops the rest at 125 ms intervals, leaving the server-selected survivor. Private result persists during taps/reconnect/save; rainbow and pink Slippery Soap prank styles, grey inactive controller. Await physical visual and gesture checks. Pineapple Sponge: plan scratchcard replacing lucky shells; agree design before changing rules. Wizarding Academy sixth world on hold until existing five are polished.
- Shared board sizes: 2/3/4/5 shortcut/setback pairs by tile count <=36/60/90/over90. Start tile matches world material; themed shortcuts/setbacks and prank icons (apple/orange/cursed charm/soap/burger). Shared loading readiness, named characters, live accessory preview and 100% progress; analogue setup controller below touch swipe card.
- Preserve existing LAN release workflow. Automatic screenshots were removed from normal builds by request; optional manual capture is not a blocking gate. Mobile chat may not show screenshot attachments; do not pass a mockup off as a real screenshot.

## Start a new chat

Read this file and the current branch before working. Continue from the most recent approved decisions and implement requested changes directly on multiplayer-lan. Keep this handover updated when major decisions or project-wide workflows change.
