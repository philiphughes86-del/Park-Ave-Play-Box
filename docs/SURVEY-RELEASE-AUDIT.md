# Survey Says! — release simulation evidence (17 December 2026)
Source audited: multiplayer-lan `afdfec9cec0e3385fc3d4b10eeb4156764032086` (1.5.13), whose gameplay and scoring rules are preserved by the guide/settings patch in 1.5.14. Full CI on 1.5.13 passed run 50012693627. The private pack used in this simulation is the expanded 160 main / 130 Golden Five inventory, not the demo. No production prompts, answers, IDs or usage history are included in this document or runner.

## Method
Run `node dev-tools/survey-release-audit.cjs 100` with the approved private pack file in the server root. The optional `--edges` runs just the edge cells (20 each). The harness uses the real LAN engine in a Node VM, intercepts its virtual clock, supplies deterministic seeded answer/choice decisions, and invokes authoritative commands; it does not use a separately reimplemented scoring model. The 42-cell full matrix runs 100 matches per cell with 2–8 human contestants, three lengths and finale on/off. Run the same sequence against a fresh deck to reproduce seeds and question rotation; private usage is in memory only. No actual records or voice generation are written. Correct guesses are sampled from the selected question with a probability of 72% in main turns, 55% in steals, 78% in the finale; sometimes a repeated/incorrect response or timeout is chosen. Players choose pass 20% of the time. Human input delays are sampled (main 2.6–9.8 seconds, face-off buzz 0.6–2.4 seconds, finale 2.3–6.5 seconds). Steal clocks, actual reveal steps, award ceremony, bonus wheel and dialogue word-duration estimates count towards simulated elapsed time from first active buzzer to final awards completion. For paced runs the mock voice bank reports ready audio with a bounded approximate duration of 300ms/word plus 350ms; no real speech/player/network timing is claimed. For unpaced variants, the timer does not measure the overlapping audio tail. Exclude voluntary pause from the authority test. Lucky Mystery Box opt-in disabled in the simulation; bonus-wheel cash is included. Family Glory storage, network transport, local generated audio and physical timing need separate verification.

## Outcomes
- 4,200 complete matrix matches: 37 ties, 437 solo and 1,646 paired finales, 452 matches with a finale bonus, 7,133 steal conference opportunities, 5,449 simulated answer timeouts, 3,500 staged wheel opportunities. All checked final round completion, exactly one engine result callback, finale eligibility and five completed reveals, solo/pair threshold and bonus, correct team cash including exact penny splits, personal and awards cash reconciliation, and human-only result entries.
- 240 additional edge matches (20 each): mixed test bot, manual 1-vs-4 lineup, legacy human presenter, 20/45/60-second timers, pick-own teams and custom captain colours, host control with paced, actual current host control unpaced, voices off, deliberately unpaced, authority/pause/checkpoint/reconnect. The last fixture tests display-only rejection, stale action rejection, pause rejecting actions, unchanged remaining deadline after resume, checkpoint restore and same match identity. All completed; no real network disconnect is simulated.
- The first edge run hit the harness's incorrect assumption that bot bonus spins wait for a human. The harness now allows the existing 700ms automatic bot spin. All 240 reran successfully. No production rules changed.
- CI/browser regressions, full local installation, actual generated narration and device latency remain separate evidence.

## Full matrix — fictional earnings
All cells are based on 100 matches. Winner means member of the match-winning team, other includes ties/losses. All amounts are fictional; the per-minute median and percentiles are across individual human player/match observations, not a ratio of aggregate averages.
| Players | Length | Finale | Matches | Minutes mean | Room £ mean | £/player mean | £/player/min median | 10th–90th | Winner £ mean | Other £ mean | Finale bonus matches |
|---:|---|---|---:|---:|---:|---:|---:|---|---:|---:|---:|
| 2 | quick | Off | 100 | 11.1 | 630 | 315 | 25.7 | 4.7–56.5 | 450 | 185 | 0 |
| 2 | quick | On | 100 | 13.5 | 855 | 428 | 26.5 | 2.1–67.4 | 673 | 187 | 40 |
| 2 | standard | Off | 100 | 18.3 | 829 | 414 | 21.7 | 7.2–40.3 | 574 | 255 | 0 |
| 2 | standard | On | 100 | 20.5 | 1074 | 537 | 20.9 | 7.7–52.8 | 793 | 281 | 42 |
| 2 | extended | Off | 100 | 24.8 | 1117 | 558 | 21.8 | 10.2–37.2 | 739 | 385 | 0 |
| 2 | extended | On | 100 | 27.4 | 1294 | 647 | 20.6 | 8.0–41.7 | 917 | 378 | 39 |
| 3 | quick | Off | 100 | 10.9 | 655 | 218 | 16.0 | 3.0–41.7 | 302 | 134 | 0 |
| 3 | quick | On | 100 | 14.0 | 810 | 270 | 12.6 | 1.0–48.5 | 421 | 116 | 29 |
| 3 | standard | Off | 100 | 18.1 | 850 | 283 | 12.5 | 4.1–34.4 | 393 | 178 | 0 |
| 3 | standard | On | 100 | 20.7 | 944 | 315 | 10.9 | 4.4–29.4 | 442 | 188 | 25 |
| 3 | extended | Off | 100 | 24.6 | 1130 | 377 | 12.1 | 4.4–30.1 | 522 | 244 | 0 |
| 3 | extended | On | 100 | 27.7 | 1261 | 420 | 11.9 | 5.8–27.7 | 551 | 279 | 28 |
| 4 | quick | Off | 100 | 10.6 | 653 | 163 | 13.1 | 0.0–31.5 | 249 | 80 | 0 |
| 4 | quick | On | 100 | 14.6 | 875 | 219 | 10.5 | 1.8–32.6 | 340 | 97 | 15 |
| 4 | standard | Off | 100 | 17.7 | 841 | 210 | 10.7 | 4.4–21.7 | 281 | 142 | 0 |
| 4 | standard | On | 100 | 21.2 | 959 | 240 | 8.8 | 3.1–23.6 | 342 | 137 | 14 |
| 4 | extended | Off | 100 | 24.6 | 1122 | 280 | 10.9 | 5.1–18.4 | 357 | 205 | 0 |
| 4 | extended | On | 100 | 28.0 | 1209 | 302 | 10.0 | 4.0–19.4 | 425 | 192 | 16 |
| 5 | quick | Off | 100 | 10.8 | 681 | 136 | 10.0 | 2.1–26.7 | 197 | 80 | 0 |
| 5 | quick | On | 100 | 14.3 | 804 | 161 | 8.3 | 1.5–23.9 | 235 | 85 | 14 |
| 5 | standard | Off | 100 | 17.7 | 887 | 177 | 8.5 | 2.6–19.6 | 247 | 111 | 0 |
| 5 | standard | On | 100 | 21.0 | 955 | 191 | 7.3 | 3.0–17.8 | 261 | 121 | 12 |
| 5 | extended | Off | 100 | 24.4 | 1108 | 222 | 8.4 | 3.8–15.6 | 293 | 149 | 0 |
| 5 | extended | On | 100 | 28.0 | 1245 | 249 | 7.8 | 3.1–16.2 | 340 | 155 | 19 |
| 6 | quick | Off | 100 | 10.9 | 689 | 115 | 8.8 | 2.6–19.5 | 158 | 73 | 0 |
| 6 | quick | On | 100 | 14.4 | 899 | 150 | 7.1 | 2.2–22.1 | 215 | 84 | 25 |
| 6 | standard | Off | 100 | 17.8 | 865 | 144 | 6.9 | 2.2–14.1 | 195 | 93 | 0 |
| 6 | standard | On | 100 | 21.3 | 945 | 157 | 5.8 | 1.7–14.9 | 229 | 87 | 16 |
| 6 | extended | Off | 100 | 24.3 | 1131 | 188 | 7.1 | 2.8–13.0 | 259 | 121 | 0 |
| 6 | extended | On | 100 | 27.6 | 1205 | 201 | 6.3 | 3.1–13.1 | 265 | 138 | 14 |
| 7 | quick | Off | 100 | 10.7 | 700 | 100 | 7.4 | 2.2–16.6 | 137 | 62 | 0 |
| 7 | quick | On | 100 | 14.4 | 796 | 114 | 6.0 | 1.7–16.1 | 163 | 64 | 14 |
| 7 | standard | Off | 100 | 17.6 | 855 | 122 | 5.9 | 1.9–12.5 | 169 | 76 | 0 |
| 7 | standard | On | 100 | 21.1 | 984 | 141 | 5.2 | 1.3–13.8 | 205 | 76 | 16 |
| 7 | extended | Off | 100 | 24.3 | 1106 | 158 | 5.8 | 2.5–10.9 | 209 | 107 | 0 |
| 7 | extended | On | 100 | 27.9 | 1279 | 183 | 5.2 | 2.4–12.5 | 248 | 116 | 23 |
| 8 | quick | Off | 100 | 11.0 | 730 | 91 | 6.8 | 0.0–15.2 | 133 | 50 | 0 |
| 8 | quick | On | 100 | 14.4 | 778 | 97 | 5.1 | 0.9–14.8 | 151 | 45 | 19 |
| 8 | standard | Off | 100 | 17.6 | 897 | 112 | 5.4 | 1.5–11.0 | 153 | 72 | 0 |
| 8 | standard | On | 100 | 20.9 | 982 | 123 | 4.7 | 1.3–11.4 | 176 | 70 | 15 |
| 8 | extended | Off | 100 | 24.2 | 1174 | 147 | 5.5 | 2.6–9.4 | 189 | 107 | 0 |
| 8 | extended | On | 100 | 28.1 | 1280 | 160 | 4.7 | 1.9–9.9 | 227 | 96 | 17 |

## Edge cells
| Edge | Matches | Mean minutes | Mean room £ | Mean human £ | Median human £/min | 10th–90th | Winner £ | Other £ |
|---|---:|---:|---:|---:|---:|---|---:|---:|
| mixed-bot | 20 | 20.5 | 938 | 193 | 7.2 | 2.8–21.1 | 304 | 103 |
| manual-uneven | 20 | 20.2 | 983 | 197 | 5.4 | 0.4–26.1 | 313 | 93 |
| human-presenter | 20 | 19.4 | 1080 | 216 | 8.7 | 1.9–21.1 | 316 | 108 |
| 20-second | 20 | 21.7 | 934 | 187 | 7.2 | 2.6–16.3 | 255 | 115 |
| 60-second | 20 | 22.3 | 856 | 171 | 6.0 | 2.7–13.5 | 224 | 116 |
| 45-second | 20 | 22.2 | 796 | 159 | 6.1 | 1.1–14.1 | 221 | 95 |
| pick-own-colours | 20 | 20.9 | 885 | 177 | 6.9 | 2.6–15.6 | 254 | 106 |
| host-control-paced | 20 | 21.6 | 1020 | 204 | 6.8 | 2.6–17.6 | 278 | 130 |
| host-control-ui | 20 | 7.2 | 1042 | 208 | 20.9 | 4.5–66.5 | 327 | 80 |
| voice-off | 20 | 19.8 | 1063 | 213 | 8.9 | 2.6–20.6 | 288 | 135 |
| pacing-off | 20 | 6.9 | 1007 | 201 | 20.8 | 5.1–56.9 | 288 | 112 |
| authority-restore | 20 | 21.5 | 948 | 190 | 7.0 | 1.8–17.0 | 277 | 103 |

## Interpretation
For the standard five-round game with Golden Five enabled, median earnings fall from £20.9/player/minute at two players to £8.8 at four, £7.3 at five and £5.8 at six; £4.7 at eight. The room pot stays broadly similar because each team shares the same awarded points (plus finale bonus), rather than multiplying awarded money by headcount. Winner and non-winner mean cash also depend on team size and uneven lineups. The standard paced 4–6 player games took about 21 minutes in this timing model. These values are the first comparison baseline, not measured household duration or a recommendation to inflate payouts. Against the provisional £25/player/minute comparison point, Survey Says pays appreciably less for the usual roster, especially on larger teams. Actual unpaced host control makes the response clock run much sooner and is not comparable to fully paced games. Keep rewards and approved gameplay unchanged until Phil's physical timing/feedback and other games' comparable audit results inform any proposed rebalance.

## Private content quality checks
The real current loader accepted all 290 entries: 160 main (5–8 answers), 130 finale (5 answers); 1,640 canonical answers and 126 explicitly listed aliases. All point totals are 100 with a unique top answer; no exact normalised duplicate prompts, IDs or overlapping aliases within questions. 18 main and 9 finale point distributions; longest question 83 characters and answer 24. An additional token similarity/overlap screen found one near-duplicate prompt pair and one repeated canonical answer set across questions. Edit-distance-one (both terms >=5 characters) and simple singular/plural alias collision heuristic found zero within-question cross-answer pairs. A limited word-list screen flagged four questions for possible mature context and one for US wording. These are candidate flags, not inappropriate-content findings; packs have no explicit age labels. No production content altered or revealed. Semantic ambiguity, suitability for a seven-year-old, cultural phrasing and whether each alias is fair still require editorial review; this automated screening alone is not sign-off. Depletion continues according to the already-tested persisted rotation.


### 17 December — Survey earnings and results v1.5.15
Approved fictional payout rules: full matches only, human contestants receive £50 per additional human above two; floor £300 on team share including Golden Five and player-count bonus; winning human team members earn at least £50 more per person than the highest losing human team-derived payout (before personal wheel/awards). Draws have no winner premium. Bots do not count for the bonus or receive top-ups; early host finish preserves old earned cash only, preventing cash farming. Main and Golden Five split to pennies, no change to match points, prizes, winner identity or £25 awards; personal awards can make an individual losing player richer than a winning player and are explicitly itemised. Added 3 Janine loser top-up variants (one spoken only if needed), neutral Janine and single-presenter Jerry fallbacks; manifest 3.6, 444 fixed/authored cues. Final TV results show every player's seven component amounts and total alongside team score; phone shows own identical breakdown. No separate cash count-up animation in this pass. Guide updated. Survey 1.5.15 rules 9/schema 1, interface 0.26.17, server 1.0.132; fresh match required. No changes to existing historic cash.
CI 50020028618: previous Adventure swipe repair passed shared browser suite, but preflight failed an obsolete exact-text catchphrase assertion; now validates any context-matched prepared suspense variant and its assigned speaker, retaining independent reveal, suspense SFX and canonical answer assertions. Added actual engine/ceremony/summary test and 420 payout calculation scenarios (7 counts × 5 scores × 3 finale values × bot on/off × early on/off), plus expanded shared browser viewport fixture for final TV and phone. Local targeted payout tests and 12/12 repeated opening dialogue checks passed. Re-ran 4,200 full private-pack virtual-clock matches plus all 240 edge matches; all reconciled. Standard 4–6 players average £413/£392/£385, winners £479/£446/£443, other £348/£339/£328; estimated 21 minutes. Mock narration and no physical devices. Exact build CI and real-screen/audio check pending. See docs/SURVEY-RELEASE-AUDIT.md for updated matrix. User should generate only five newly authored clips when build passes.

## Revised full matrix (1.5.15)
Same virtual-clock method and 100 matches per cell. Amounts in fictional pounds; median calculated per human per minute. Actual household timing remains unverified.

| Players | Length | Finale | Matches | Mean minutes | Mean/player £ | Median/person/min £ | Mean winner £ | Mean other £ |
|---:|---|---|---:|---:|---:|---:|---:|---:|
| 2 | quick | Off | 100 | 11.2 | 436 | 35.1 | 501 | 374 |
| 2 | quick | On | 100 | 13.6 | 538 | 32.3 | 699 | 381 |
| 2 | standard | Off | 100 | 18.4 | 477 | 23.5 | 586 | 369 |
| 2 | standard | On | 100 | 20.6 | 596 | 22.7 | 796 | 397 |
| 2 | extended | Off | 100 | 24.8 | 577 | 21.9 | 741 | 419 |
| 2 | extended | On | 100 | 27.4 | 672 | 20.6 | 919 | 424 |
| 3 | quick | Off | 100 | 11 | 403 | 33.9 | 450 | 356 |
| 3 | quick | On | 100 | 14.1 | 449 | 26.4 | 547 | 349 |
| 3 | standard | Off | 100 | 18.2 | 431 | 21.2 | 503 | 362 |
| 3 | standard | On | 100 | 20.8 | 455 | 18 | 553 | 358 |
| 3 | extended | Off | 100 | 24.7 | 498 | 17.9 | 627 | 380 |
| 3 | extended | On | 100 | 27.8 | 527 | 16.6 | 649 | 394 |
| 4 | quick | Off | 100 | 10.7 | 378 | 33.6 | 427 | 330 |
| 4 | quick | On | 100 | 14.7 | 425 | 24.8 | 506 | 343 |
| 4 | standard | Off | 100 | 17.8 | 384 | 20 | 426 | 343 |
| 4 | standard | On | 100 | 21.3 | 413 | 17.2 | 479 | 348 |
| 4 | extended | Off | 100 | 24.7 | 410 | 15.6 | 464 | 357 |
| 4 | extended | On | 100 | 28 | 433 | 13.9 | 528 | 347 |
| 5 | quick | Off | 100 | 10.9 | 375 | 32.5 | 416 | 337 |
| 5 | quick | On | 100 | 14.4 | 393 | 24.8 | 446 | 338 |
| 5 | standard | Off | 100 | 17.7 | 382 | 20.1 | 431 | 336 |
| 5 | standard | On | 100 | 21.1 | 392 | 16.8 | 446 | 339 |
| 5 | extended | Off | 100 | 24.5 | 401 | 15.6 | 463 | 338 |
| 5 | extended | On | 100 | 28.1 | 429 | 13.9 | 509 | 346 |
| 6 | quick | Off | 100 | 11 | 365 | 31.8 | 400 | 330 |
| 6 | quick | On | 100 | 14.5 | 396 | 24.7 | 448 | 343 |
| 6 | standard | Off | 100 | 17.9 | 373 | 19.6 | 413 | 332 |
| 6 | standard | On | 100 | 21.4 | 385 | 16.2 | 443 | 328 |
| 6 | extended | Off | 100 | 24.3 | 400 | 15.8 | 465 | 338 |
| 6 | extended | On | 100 | 27.7 | 410 | 13.7 | 471 | 350 |
| 7 | quick | Off | 100 | 10.8 | 371 | 32.9 | 411 | 331 |
| 7 | quick | On | 100 | 14.4 | 381 | 24.6 | 429 | 333 |
| 7 | standard | Off | 100 | 17.6 | 382 | 21 | 431 | 335 |
| 7 | standard | On | 100 | 21.1 | 403 | 17.7 | 467 | 339 |
| 7 | extended | Off | 100 | 24.3 | 417 | 16.7 | 474 | 359 |
| 7 | extended | On | 100 | 28 | 443 | 14.8 | 515 | 369 |
| 8 | quick | Off | 100 | 11 | 398 | 35.2 | 447 | 350 |
| 8 | quick | On | 100 | 14.4 | 404 | 26.6 | 464 | 345 |
| 8 | standard | Off | 100 | 17.6 | 418 | 23.2 | 465 | 372 |
| 8 | standard | On | 100 | 20.9 | 428 | 19.5 | 487 | 370 |
| 8 | extended | Off | 100 | 24.2 | 451 | 18.2 | 498 | 407 |
| 8 | extended | On | 100 | 28.1 | 463 | 15.5 | 532 | 396 |

All 12 × 20 edge cells completed and reconciled, including authority/restore, uneven teams, mixed bot, different timers and legacy presenter configurations.
