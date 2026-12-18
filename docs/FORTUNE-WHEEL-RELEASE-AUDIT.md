# Fortune Wheel — ready-to-release audit (18 December 2026)
Source audited: multiplayer-lan after TV redesign pass 6 (49372fd) plus this pass (Fortune Wheel 0.9.5, rules 12 / save 10 unchanged, interface 0.26.64, server 1.0.165). Demo puzzles only: no private pack content, answers, IDs or usage history are in this document or the runner.

**Decision: conditional GO for a family test release, not Final.** The game plays through cleanly in every advertised count, mode and length, the TV now uses the shared results, award and How to Play screens, and every cash total reconciles. Before Phil declares it released: a payout decision (below), one family playthrough on the real TV and phones, Voice Studio clips for the new and changed Ann and Deb lines, and the release switch that turns on Glory, records and the real Mystery Box cosmetic (still blocked by `developmentGame('fortunewheel')`, by design).

## Method
`node dev-tools/fortune-wheel-release-audit.cjs 100` runs the real engine on a virtual clock with seeded randomness. Every contestant uses the engine's own decision logic, but waits a seeded human-like delay per decision (choose 2.5–8 s, letter 2–6 s, solve 4–14 s, finale pick 8–18 s, Quick Fire buzz 1.5–6 s) instead of the bot's fixed 1 second. Narration is modelled as prepared clips of 300 ms per word + 350 ms (the Survey audit convention). The host answers the How to Play offer after 4 s (yes a quarter of the time). Each match is checkpointed and restored into a fresh engine at a seeded point mid-match, then played to the end of the awards ceremony. Checks on every match: finishes, exactly one ceremony result, each player's total = points cash + prize cash + awards, team point and prize splits add up to the team bank to the penny, winners = highest points, at most three awards, Fortune Finale played. Bots are not people: the timings and solve rates are estimates, not measured family play.

Completed 2600 / 2600 matches. Round types seen: {"quick":3900,"classic":3900,"blind":1085,"bank":1019,"dash":2600,"mystery":1040,"stakes":1044,"double":1012}. Unsolved by round: {"quick":94}

All 2,600 matches finished and reconciled; all 2,600 survived a mid-match save and restore. Only Quick Fire ever ended unsolved (94 of 3,900, when every side had buzzed wrongly). Active minutes run from the first turn after the opening show to the end of the awards.

## Matrix — fictional earnings (100 matches per row)
| Players | Mode | Length | Matches | Minutes | Active min (90th) | £/player | £/player/min median | 10th–90th | Winner £ | Other £ | Prize cash share | Unsolved puzzles | Ties | Finale wins | Restored mid-match |
|---:|---|---|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 2 | individual | short | 100 | 16.1 | 15.1 (18.1) | 568 | 36.6 | 10.5–67.5 | 826 | 309 | 11% | 9 | 0 | 35 | 100 |
| 3 | individual | short | 100 | 16.8 | 15.7 (18.5) | 392 | 19.1 | 3.3–56.0 | 724 | 219 | 11% | 1 | 3 | 37 | 100 |
| 4 | individual | short | 100 | 16.3 | 15.2 (18.1) | 314 | 14.8 | 0.0–51.2 | 749 | 169 | 8% | 0 | 0 | 42 | 100 |
| 5 | individual | short | 100 | 16.9 | 15.6 (18.5) | 233 | 9.4 | 0.0–40.6 | 617 | 135 | 10% | 0 | 1 | 43 | 100 |
| 6 | individual | short | 100 | 16.9 | 15.6 (18.5) | 200 | 6.6 | 0.0–35.4 | 626 | 113 | 12% | 0 | 1 | 54 | 100 |
| 7 | individual | short | 100 | 16.8 | 15.4 (19.2) | 155 | 4.9 | 0.0–28.9 | 527 | 92 | 11% | 0 | 1 | 33 | 100 |
| 8 | individual | short | 100 | 17.3 | 15.8 (18.8) | 136 | 4.3 | 0.0–26.6 | 492 | 84 | 10% | 0 | 2 | 38 | 100 |
| 3 | teams | short | 100 | 15.7 | 14.6 (17.1) | 447 | 27.8 | 3.9–59.5 | 648 | 221 | 6% | 4 | 1 | 34 | 100 |
| 4 | teams | short | 100 | 15.8 | 14.6 (17.3) | 357 | 23.6 | 7.2–44.6 | 520 | 190 | 7% | 4 | 1 | 41 | 100 |
| 5 | teams | short | 100 | 16.0 | 14.7 (17.1) | 287 | 17.4 | 4.9–37.2 | 433 | 144 | 8% | 9 | 0 | 34 | 100 |
| 6 | teams | short | 100 | 16.5 | 15.2 (18.1) | 266 | 15.3 | 4.9–33.6 | 382 | 146 | 7% | 5 | 2 | 39 | 100 |
| 7 | teams | short | 100 | 16.3 | 14.8 (17.5) | 242 | 15.8 | 4.1–30.7 | 339 | 141 | 8% | 2 | 1 | 39 | 100 |
| 8 | teams | short | 100 | 16.5 | 14.9 (17.9) | 205 | 12.7 | 4.0–27.0 | 298 | 113 | 7% | 6 | 0 | 44 | 100 |
| 2 | individual | long | 100 | 20.8 | 19.8 (23.2) | 715 | 32.1 | 11.3–66.2 | 1047 | 383 | 9% | 8 | 0 | 40 | 100 |
| 3 | individual | long | 100 | 21.5 | 20.4 (23.1) | 519 | 19.9 | 5.6–53.5 | 940 | 302 | 9% | 2 | 2 | 35 | 100 |
| 4 | individual | long | 100 | 21.6 | 20.4 (23.7) | 377 | 15.0 | 1.3–41.2 | 800 | 235 | 8% | 0 | 1 | 45 | 100 |
| 5 | individual | long | 100 | 22.1 | 20.8 (24.2) | 291 | 9.2 | 0.0–33.9 | 733 | 179 | 10% | 0 | 1 | 40 | 100 |
| 6 | individual | long | 100 | 22.5 | 21.1 (24.5) | 229 | 8.0 | 0.0–25.9 | 605 | 151 | 10% | 0 | 3 | 33 | 100 |
| 7 | individual | long | 100 | 22.2 | 20.7 (23.7) | 197 | 5.6 | 0.0–25.4 | 612 | 123 | 11% | 0 | 5 | 36 | 100 |
| 8 | individual | long | 100 | 22.3 | 20.8 (24.0) | 162 | 4.5 | 0.0–21.1 | 534 | 107 | 10% | 0 | 2 | 32 | 100 |
| 3 | teams | long | 100 | 21.2 | 20.0 (23.2) | 592 | 25.6 | 7.4–59.8 | 865 | 330 | 6% | 8 | 0 | 44 | 100 |
| 4 | teams | long | 100 | 21.1 | 19.8 (22.8) | 463 | 21.8 | 8.9–42.2 | 648 | 279 | 8% | 6 | 0 | 43 | 100 |
| 5 | teams | long | 100 | 21.2 | 19.8 (23.5) | 359 | 15.9 | 5.2–36.0 | 516 | 197 | 7% | 7 | 2 | 41 | 100 |
| 6 | teams | long | 100 | 21.0 | 19.5 (22.8) | 311 | 15.0 | 6.3–28.1 | 433 | 187 | 6% | 7 | 1 | 45 | 100 |
| 7 | teams | long | 100 | 21.3 | 19.8 (22.2) | 281 | 14.0 | 4.9–24.4 | 401 | 168 | 7% | 9 | 0 | 38 | 100 |
| 8 | teams | long | 100 | 21.6 | 19.9 (24.1) | 257 | 11.9 | 4.5–22.6 | 363 | 149 | 7% | 7 | 1 | 42 | 100 |

## Earnings comparison
- Survey Says (after Phil's approved payout floor) averages about £385–£413 per player at 4–6 players in about 21 minutes.
- Fortune Wheel short games take about 15 active minutes (long about 20), almost the same at every player count. Solo games pay the winner well (£480–£830) but everyone else little: non-winners average £84–£309 and the 10th percentile is £0 from 4 players up, because only solvers bank points. Teams spread cash better.
- No rules were changed. Phil has been asked (decision card) whether to apply Survey's approved floor: £50 per extra human above two, at least £300 per human, winners at least £50 above the best losing human.

## Checklist (READY-TO-RELEASE.md gates)
| Gate | Status | Evidence / remaining action |
|---|---|---|
| Rules and counts | Verified (simulated) | 2–8 solo, 3–8 teams, short and long, 100 each; all eight round types and the Finale reached; restore mid-match in every match. Human round-by-round play still needed. |
| Content and repeatability | Partial | Demo pack repeats by design. Private Family/Kids packs are outside Git; the loader refuses a pack with fewer than 7 puzzles for a long game. Installed pack size and editorial review to confirm locally. |
| Audience and packs | Implemented / unverified | Family and Kids packs selectable; no adult content. |
| Earnings | Partial | Matrix above. Payout floor decision pending with Phil. |
| Presenter | Partial | Ann and Deb manifest covers every phase; new/changed fixed lines from 0.8–0.9.x still need generating in Voice Studio and hearing on the TV. |
| Settings and guide | Verified | Shared Game / Players / Show tabs (format now sits under Players), plain labels and hints; lobby guide and How to Play match the 0.9 rules. |
| TV | Verified (browser) | Results podium + cash table, award scene and How to Play checked at 1280×720, 1920×1080, 2560×1440 and 3840×2160 with 8 long names, solo and teams. Choose-phase caption no longer touches the wheel pointer. Prize scene and wheel dock tests unchanged. Real TV check pending. |
| Phones | Implemented / unverified | Existing phone tests (portrait and landscape, team controller rights) pass. Phone redesign was approved earlier; a real-phone pass at 360×640, 390×844 and 430×932 is still owed. |
| Shared integration | Verified | `sharedResultsLayout`/`sharedPodium`, shared award panel look, `.pav-howto` structure, `fieldGroup` tabs. |
| Stability | Verified (simulated) | No engine exception in 2,600 matches; preflight 351/351. Stress Lab and a 10-minute physical run still to do. |
| Glory, records, Mystery Box | Blocked by design | Development gate stays on until Phil declares release; then turn on records with the existing no-bot/no-demo rules. |
