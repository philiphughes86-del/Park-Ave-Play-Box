# Fortune Wheel — ready-to-release audit (18 December 2026)
Source audited: multiplayer-lan after TV redesign pass 6 (49372fd) plus this pass (Fortune Wheel 0.9.6, rules 13 / save 10, interface 0.26.65, server 1.0.166). Figures below are after Phil's payout floor (0.9.6); the 0.9.5 figures without it are kept in the earnings section for comparison. Demo puzzles only: no private pack content, answers, IDs or usage history are in this document or the runner.

**Decision: conditional GO for a family test release, not Final.** The game plays through cleanly in every advertised count, mode and length, the TV now uses the shared results, award and How to Play screens, and every cash total reconciles. Before Phil declares it released: one family playthrough on the real TV and phones, Voice Studio clips for the new and changed Ann and Deb lines, and the release switch that turns on Glory, records and the real Mystery Box cosmetic (still blocked by `developmentGame('fortunewheel')`, by design).

## Method
`node dev-tools/fortune-wheel-release-audit.cjs 100` runs the real engine on a virtual clock with seeded randomness. Every contestant uses the engine's own decision logic, but waits a seeded human-like delay per decision (choose 2.5–8 s, letter 2–6 s, solve 4–14 s, finale pick 8–18 s, Quick Fire buzz 1.5–6 s) instead of the bot's fixed 1 second. Narration is modelled as prepared clips of 300 ms per word + 350 ms (the Survey audit convention). The host answers the How to Play offer after 4 s (yes a quarter of the time). Each match is checkpointed and restored into a fresh engine at a seeded point mid-match, then played to the end of the awards ceremony. Checks on every match: finishes, exactly one ceremony result, each player's total = points cash + game bonus + prize cash + awards, every human's points cash + game bonus is at least £300, a sole winning side is at least £50 clear of the best losing human, team point and prize splits add up to the team bank to the penny, winners = highest points, at most three awards, Fortune Finale played. Contestants are driven by the engine's bot logic but paid as humans. Bots are not people: the timings and solve rates are estimates, not measured family play.

Completed 2600 / 2600 matches. Round types seen: {"quick":3900,"classic":3900,"blind":1085,"bank":1019,"dash":2600,"mystery":1040,"stakes":1044,"double":1012}. Unsolved by round: {"quick":94}

All 2,600 matches finished and reconciled; all 2,600 survived a mid-match save and restore. Only Quick Fire ever ended unsolved (94 of 3,900, when every side had buzzed wrongly). Active minutes run from the first turn after the opening show to the end of the awards.

## Matrix — fictional earnings (100 matches per row)
| Players | Mode | Length | Matches | Minutes | Active min (90th) | £/player | £/player/min median | 10th–90th | Winner £ | Other £ | Prize cash share | Unsolved puzzles | Ties | Finale wins | Restored mid-match |
|---:|---|---|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 2 | individual | short | 100 | 16.1 | 15.1 (18.1) | 620 | 37.2 | 20.5–68.4 | 828 | 413 | 10% | 9 | 0 | 35 | 100 |
| 3 | individual | short | 100 | 16.8 | 15.7 (18.5) | 526 | 28.1 | 18.0–60.1 | 777 | 394 | 8% | 1 | 3 | 37 | 100 |
| 4 | individual | short | 100 | 16.3 | 15.2 (18.1) | 493 | 25.3 | 18.1–57.6 | 852 | 374 | 5% | 0 | 0 | 42 | 100 |
| 5 | individual | short | 100 | 16.9 | 15.6 (18.5) | 447 | 23.1 | 17.7–51.9 | 769 | 365 | 5% | 0 | 1 | 43 | 100 |
| 6 | individual | short | 100 | 16.9 | 15.6 (18.5) | 445 | 23.6 | 17.3–48.9 | 827 | 368 | 6% | 0 | 1 | 54 | 100 |
| 7 | individual | short | 100 | 16.8 | 15.4 (19.2) | 429 | 23.7 | 17.3–46.7 | 780 | 369 | 4% | 0 | 1 | 33 | 100 |
| 8 | individual | short | 100 | 17.3 | 15.8 (18.8) | 436 | 24.4 | 16.9–46.3 | 794 | 384 | 3% | 0 | 2 | 38 | 100 |
| 3 | teams | short | 100 | 15.7 | 14.6 (17.1) | 573 | 35.0 | 20.0–63.5 | 737 | 388 | 5% | 4 | 1 | 34 | 100 |
| 4 | teams | short | 100 | 15.8 | 14.6 (17.3) | 497 | 31.2 | 20.1–52.6 | 624 | 367 | 5% | 4 | 1 | 41 | 100 |
| 5 | teams | short | 100 | 16.0 | 14.7 (17.1) | 477 | 30.3 | 20.8–47.6 | 593 | 363 | 5% | 9 | 0 | 34 | 100 |
| 6 | teams | short | 100 | 16.5 | 15.2 (18.1) | 482 | 30.5 | 21.2–46.4 | 587 | 374 | 4% | 5 | 2 | 39 | 100 |
| 7 | teams | short | 100 | 16.3 | 14.8 (17.5) | 499 | 33.1 | 21.5–52.3 | 595 | 399 | 4% | 2 | 1 | 39 | 100 |
| 8 | teams | short | 100 | 16.5 | 14.9 (17.9) | 507 | 33.5 | 22.9–48.8 | 602 | 413 | 3% | 6 | 0 | 44 | 100 |
| 2 | individual | long | 100 | 20.8 | 19.8 (23.2) | 747 | 32.6 | 17.1–66.2 | 1047 | 448 | 8% | 8 | 0 | 40 | 100 |
| 3 | individual | long | 100 | 21.5 | 20.4 (23.1) | 613 | 23.3 | 14.6–56.5 | 991 | 418 | 8% | 2 | 2 | 35 | 100 |
| 4 | individual | long | 100 | 21.6 | 20.4 (23.7) | 535 | 21.7 | 13.9–46.2 | 901 | 412 | 6% | 0 | 1 | 45 | 100 |
| 5 | individual | long | 100 | 22.1 | 20.8 (24.2) | 489 | 18.3 | 13.3–41.5 | 885 | 388 | 6% | 0 | 1 | 40 | 100 |
| 6 | individual | long | 100 | 22.5 | 21.1 (24.5) | 462 | 18.4 | 13.4–36.2 | 807 | 390 | 5% | 0 | 3 | 33 | 100 |
| 7 | individual | long | 100 | 22.2 | 20.7 (23.7) | 464 | 18.8 | 13.7–37.3 | 864 | 393 | 5% | 0 | 5 | 36 | 100 |
| 8 | individual | long | 100 | 22.3 | 20.8 (24.0) | 462 | 19.2 | 13.9–35.9 | 835 | 407 | 4% | 0 | 2 | 32 | 100 |
| 3 | teams | long | 100 | 21.2 | 20.0 (23.2) | 696 | 29.5 | 15.5–63.7 | 968 | 435 | 5% | 8 | 0 | 44 | 100 |
| 4 | teams | long | 100 | 21.1 | 19.8 (22.8) | 583 | 27.1 | 16.4–47.7 | 750 | 417 | 6% | 6 | 0 | 43 | 100 |
| 5 | teams | long | 100 | 21.2 | 19.8 (23.5) | 535 | 24.7 | 16.4–43.3 | 679 | 387 | 5% | 7 | 2 | 41 | 100 |
| 6 | teams | long | 100 | 21.0 | 19.5 (22.8) | 518 | 24.7 | 17.5–39.0 | 635 | 398 | 4% | 7 | 1 | 45 | 100 |
| 7 | teams | long | 100 | 21.3 | 19.8 (22.2) | 537 | 26.0 | 17.7–38.2 | 659 | 422 | 4% | 9 | 0 | 38 | 100 |
| 8 | teams | long | 100 | 21.6 | 19.9 (24.1) | 559 | 27.7 | 18.7–38.7 | 666 | 449 | 3% | 7 | 1 | 42 | 100 |

## Earnings comparison
- **0.9.6 applies Survey's approved floor (Phil, 19 December):** each human gets £50 per extra human above two, their points cash is topped up to at least £300, and the winning side's humans finish at least £50 above the best losing human. Prize cash (Mystery Box) and £25 awards sit on top. Bots get none of it, a draw has no winner premium, and a host's early finish keeps only what was earned. Shown as **Game bonus** in the TV table and phone breakdown.
- With the floor, solo games at 4–6 players average £445–£493 per player (short) and £462–£535 (long); non-winners average about £365–£390. Survey Says averages about £385–£413 at 4–6 players. Fortune Wheel's shorter games make its per-minute rate higher (median about £23–£25 a minute short, £18–£22 long, 4–8 solo).
- Before the floor (0.9.5): solo non-winners averaged £84–£309 and the 10th percentile was £0 from 4 players up, because only solvers bank points.
- Ann & Deb's results line ("Ten Fortune Points become one pound of cash, plus any cash prizes you banked") is still true; no new voice lines were added for the bonus.

## Checklist (READY-TO-RELEASE.md gates)
| Gate | Status | Evidence / remaining action |
|---|---|---|
| Rules and counts | Verified (simulated) | 2–8 solo, 3–8 teams, short and long, 100 each; all eight round types and the Finale reached; restore mid-match in every match. Human round-by-round play still needed. |
| Content and repeatability | Partial | Demo pack repeats by design. Private Family/Kids packs are outside Git; the loader refuses a pack with fewer than 7 puzzles for a long game. Installed pack size and editorial review to confirm locally. |
| Audience and packs | Implemented / unverified | Family and Kids packs selectable; no adult content. |
| Earnings | Verified (simulated) | Survey's floor applied in 0.9.6; matrix above. Real family game to sanity-check. |
| Presenter | Partial | Ann and Deb manifest covers every phase; new/changed fixed lines from 0.8–0.9.x still need generating in Voice Studio and hearing on the TV. |
| Settings and guide | Verified | Shared Game / Players / Show tabs (format now sits under Players), plain labels and hints; lobby guide and How to Play match the 0.9 rules. |
| TV | Verified (browser) | Results podium + cash table, award scene and How to Play checked at 1280×720, 1920×1080, 2560×1440 and 3840×2160 with 8 long names, solo and teams. Choose-phase caption no longer touches the wheel pointer. Prize scene and wheel dock tests unchanged. Real TV check pending. |
| Phones | Implemented / unverified | Existing phone tests (portrait and landscape, team controller rights) pass. Phone redesign was approved earlier; a real-phone pass at 360×640, 390×844 and 430×932 is still owed. |
| Shared integration | Verified | `sharedResultsLayout`/`sharedPodium`, shared award panel look, `.pav-howto` structure, `fieldGroup` tabs. |
| Stability | Verified (simulated) | No engine exception in 2,600 matches; preflight 351/351. Stress Lab and a 10-minute physical run still to do. |
| Glory, records, Mystery Box | Blocked by design | Development gate stays on until Phil declares release; then turn on records with the existing no-bot/no-demo rules. |
