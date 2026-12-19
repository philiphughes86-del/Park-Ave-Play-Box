# Park Ave Play Box — Ready to Release v1.0

**17 December 2026.** Use with [GAME-BUILD-STANDARD.md](../GAME-BUILD-STANDARD.md), not in place of it. Complete a separate record for each title and each materially different mode or content pack. The live `multiplayer-lan` branch, local private pack/voice inventory and exact physical installation provide the evidence. Older audits are historical; refresh them against the current build. Do not expose unseen production content in this public document.

## Decision and evidence

Use **Verified**, **Implemented / unverified**, **Partial**, **Missing**, **Blocked** or **Not applicable (reason)** for each item. Record exact commit, game/interface/rules/save versions, local pack and audio inventory date, automated run, physical devices, issue owner and recheck result. A green CI run is code evidence, not a family playtest. Release ready requires every relevant critical item verified, private deployment and Phil's approval. A conditional GO identifies a playable test build with named gaps; it is not publication approval.

| Gate | Required evidence and test |
|---|---|
| Rules and counts | Run complete seeded matches at each supported human count, minimum, typical 4–6 and maximum, odd/uneven team rosters, host as contestant, mixed bots, no bots, any solo/team/short/long modes. Check invalid, repeated, late and disconnected actions, ties, abort/replay, pause, restore and host handoff. Bots do not earn family records. |
| Content and repeatability | Inventory actual private production packs by type and age label, IDs, unique/near-duplicate prompts, aliases and ambiguity, and content consumed in short/default/long matches. Compute conservative repeat-free matches as the minimum of floor(usable questions of each required type / maximum consumed per match); record depletion behaviour, persisted rotation and whether abandoned draws count. Simulate many different seeds and cold restarts, verify Q1 can come from anywhere in the eligible pack and later positions are independently shuffled without duplicates in a match. Look for serial runs, repeated variants and predictable category order. Do not show Phil the production answer bank; review a small dedicated demo sample only. |
| Audience and packs | Family content must be intelligible and suitable for a UK child of about seven, with ordinary British wording/cultural context and no reliance on US references; question authorship and answers need human editorial review. Separate selectable 18+ After Dark content where appropriate, opt-in with a clear age confirmation; no accidental mixing into family, demo or random/mixed packs. Cards of Stupidity remains an adult-only title; do not relabel it as suitable for children. A non-question game may mark these items N/A with a reason. |
| Earnings | Record actual elapsed play minutes from first active question/turn to final result, excluding loading and long voluntary pauses. For every human, calculate fictional cash earned / elapsed minute; report median and 10th–90th percentile across representative simulations, winner and non-winner averages, total room payout, match duration and variation by count/mode. Compare the same player-count mix across titles and sanity-check with a physical game. **£25 per human player per active minute is a proposed comparison point, not a previously confirmed rule or hard gate.** Phil previously accepted broadly comparable rewards with some games paying less. Do not rebalance rules solely to hit a number; first identify whether duration, team split or bonuses explain differences. |
| Presenter | Audit available fixed cue IDs by scene and branch, distinct alternatives actually selected, frequency over repeated games and recent-line avoidance. Verify prepared audio ready/missing/failed counts, assigned voices, fallback meaning, correct subtitles and offline playback; listen to opening, routine turns, wrong/no answer, tie, bonus, results and failure paths. Narrator introduces themself, the game title and a short in-character aim/how-to in about 15–30 seconds, then leads into play. It is an overview, not the full guide. It plays once per match and never starts a response timer early. Test voice off, skipped/failed audio and reconnect. |
| Settings and guide | Quick Start defaults, terminology, visible options, disabled combinations, pack restrictions, save/restore and live propagation to all devices match the approved rules. Test every setting, plus useful pairs, at min/max player counts. The TV-led How to Play guide shows the current rules, input, scoring, exceptional state and end condition with matching art and host Back/Next/Close; contestant screens direct players to the TV. Optional Show How to Play before a match must be skippable by the current host, with no timer running. |
| TV and phones | Inspect all phases, including dense results and long text, on 1280×720, 1920×1080, 2560×1440 and 3840×2160 TV, plus short browser height, and 360×640, 390×844, 430×932 phones. Measure nested overflow and essential bounding boxes, no TV scrolling/cropping, active phone controls reachable without routine scrolling, touch targets, status/colour, landscape/portrait, accessibility and reduced motion. Real 55-inch viewing distance, HDMI/audio, touch and iPhone behaviour need physical checks. Check waiting, spectator, host, TV, reconnection, full screen and screen wake. |
| Shared integration | Confirm room joining, QR, privacy, server authority, stats/Glory, cash attribution, trophy/streak, one record per eligible match, return to lobby, fresh replay, cross-game switching, no stale voice/timers and no dev controls in the family build. Test network interruption and same identity recovery. Check launcher private assets, voice packs, production content and offline LAN installation. |
| Stability | Run targeted game engine/LAN/browser regressions and full shared CI on the exact commit. Stress and blackout/device diagnostics may be scheduled separately, but unresolved relevant failures keep release pending. Record actual throughput, lag or visual evidence rather than assuming CI proves TV performance. |

### Simulation protocol

For each game: fixed seeds for reproducing failures and varied seeds for breadth; at least 100 completed matches per supported count/mode combination where inexpensive, plus targeted edge fixtures. Capture durations with realistic response/voice/reveal dwell and an accelerated clock as a separate measure; do not report a fast simulation's wall-clock time as game duration. Tabulate phase frequency, cash distributions, content draws/repeat intervals, cue use, timeouts and failed invariants. Run privacy/authorization, checkpoint/restart and browser fit once per representative mode, then a real TV plus at least two phones. Preserve the seed and build for failures. Content and voice audition are editorial/physical tasks; structural checks cannot pass them.

### Working order and status today

1. **Survey Says!** First full audit below.
2. **Don't Be a Sheep.** Recount open/special questions and answer moderation, Sheep penalties and tie payouts; verify 3–8 participants and Rich's varied reveals.
3. **Cards of Stupidity.** Adult-only 18+ pack and card combinatorics, discard/star/voting, anonymity, private hands, Jack's tone and short/long modes.
4. **Avalie's Adventure.** Five worlds and board sizes, roll distributions, treat/gold/prank outcomes, expected cash and race length; content/UK question checks N/A. Reproduce dropped gesture/presentation update on Wi-Fi interruption and inspect iframe flashes before approval.
5. **Wizarding World.** Complex count/team modes, spell/trial and reward distributions, exact save/reconnect, TV frame rate and voice/audio coverage after the first releases.
6. **Fortune Wheel.** Private question/phrase packs and depletion, modes, payout, Ann/Deb audio and finale; finish after Wizarding polish.
7. **Dice Bluff and further titles.** Audit their present state before committing to three new releases by 24 December; scope/content and physical time remain constraints.

Shared stress/data-saver measurement is parked for Phil's later test today. No publication follows from this checklist alone.

## Survey Says! — first pass (source audit, 17 December)

| Item | Current evidence / next proof | Status |
|---|---|---|
| Private full content | 17 December private inventory supplied; exact current `loadSurveyPacks` accepts all 120 questions. See count-only audit below. Below the initial 100 main / 100 finale target; substantial finale expansion needed. Editorial review remains. | Structural checks verified; content depth partial |
| Draw order | Actual current `createSurveyDeck` exercised against private packs and copied usage history, 300 draws per General, Family Favourites, Christmas and Mixed (1,200 total). Every drawn sequence distinct, no intra-match duplicates or repeats before sufficient unused content was exhausted; usage restored from disk between draws. Full game integration and demo path still need runtime checks. | Verified (deck only); runtime pending |
| Counts, modes and cash | The earlier Survey audit used an old local prototype; it is not current LAN sign-off. Simulate each advertised 2–8 roster/team format and round/finale setting, tally match duration and per-human earnings. Test face-off, play/pass, three strikes, steals, prizes, Big Money thresholds and team splits. | Pending current simulation |
| Presenter and guide | `dialogue/fortunes.js` has multiple intro variants and many authored lines. Count distinct *reachable* alternatives by scene, confirm Jerry/Janine assignment and local ready audio, and audition concise aim explanation, subtitles and first timer. Compare current LAN guide and settings with implemented rules. | Implemented / unverified |
| Screens and release | Run dense 10-answer board, long UK wording, 8 players, steal, Big Money and results through the TV/phone viewport matrix and physical TV. Confirm private question isolation, return/stats and full CI on the release commit. | Pending |

**Survey decision:** conditional test candidate; no release approval yet. The first session has a count-only pack report and isolated deck test; remaining work is the seeded count/mode and earnings matrix, editorial content review, cue coverage report, browser fit measurements and real TV/phone result. Do not infer production content readiness from the six-question demo.


### Survey private content inventory — 17 December

The actual supplied private question pack and usage snapshot were inspected locally using the repository's current loader/deck (blob f5866f94). Neither file, question text, answer text, IDs nor detailed usage history is committed here.

| Pack | Main | Golden Five | Repeat-free standard matches from a fresh cycle (5 main / 5 finale) |
|---|---:|---:|---:|
| General | 30 | 10 | 2 |
| Family favourites | 30 | 10 | 2 |
| Christmas special | 30 | 10 | 2 |
| Mixed (same three packs, not additional content) | 90 | 30 | 6 |

**Total:** 90 main and 30 finale (120 unique normalised prompts), 690 canonical answers. All main questions have six board answers, all finale questions have five. Loader verifies point totals, unique top answer, ID uniqueness, lengths and unambiguous normalised aliases within each question. Limited automated near-duplicate wording screen flagged five pairs for editorial review; identical canonical answer sets: zero. Only five main and four finale point patterns; more varied valid answer counts and scoring distributions could improve variety. Limited word-list audience screen found four potentially adult-sensitive and one potentially US-specific question candidate; not a determination of unsuitability. Review all content against UK family age-seven standard before release. Populate age labels and ensure any future After Dark pack is excluded from default Mixed/family selection (the present deck pools every pack into Mixed).

**Repeatability:** the initial 100 main / 100 finale combined goal is short by 10 main and 70 finale. The finale, not main, limits complete games. A proposed stronger inventory is 60 main / 50 finale each for General and Family, 40 main / 30 finale for Christmas (160 / 130 total, allowing 10, 10 and 6 standard full games per individual pack, respectively). Agree expansion scope before changing private files. Actual usage snapshot contains valid known unique IDs with no duplicates or unknown entries; the remaining repeat-free capacity depends on pack choice. No edits to either private file. Tests used copied temporary usage, never consumed Phil's real question rotation.

**Isolated draw test:** 1,200 draws, 300 each across four selectors; mixed 3/5/7/8 main draws and finale on/off; new deck instance restored persisted usage per iteration. All 300 sequences per selector unique; zero invalid/duplicate draws and zero previously used draws where enough unseen questions remained. First position varied across all 30 main and ten finale questions for each individual pack, and 87/90 main and all 30 finale questions for Mixed in this run. No measured full-match duration, gameplay, true randomness proof or physical sign-off follows from this test.


### Survey content expansion and launcher inventory — 17 December

Phil approved expansion to General 60 main / 50 Golden Five, Family Favourites 60 / 50, Christmas 40 / 30 (160 / 130 overall). Expanded private file delivered separately; no production text or IDs in Git. All 120 original entries remain intact, so existing usage is compatible; no changes to the real usage file. The exact current loader accepted 290 questions and 1,200 isolated draws across all four selectors completed with no within-match duplicates or invalid lengths. Main board counts now span five to eight, and the draft uses varied points. Editorial review of the original flagged prompts, final content wording/aliases and local audio coverage remains; generated rank weights are game values, not measured survey data. A local file and restart are necessary to install the pack. The combined selector is displayed as **All** (retains the existing mixed internal identifier and non-repeat rotation). Demo intentionally remains selectable until Phil approves the final bot playthrough; remove from family release only after approval.

Launcher inventory: cold scans now run a file-hash worker and yield between small batches of voice catalogue metadata; the endpoint returns a pending status immediately and retains the last completed inventory. Launcher retries shortly instead of clearing the list on a slow scan. Local physical Windows confirmation pending. The executable change contains no scoring, game rules or checkpoint schema changes. Survey release 1.5.12, shared interface 0.26.14, server 1.0.129, voice 1.0.19, Control Centre 25.


### Survey presenter and screen source audit — 17 December (1.5.13)

| Area | Finding and implementation | Status |
|---|---|---|
| Presenter inventory | Previous manifest 415 authored lines (286 Jerry/129 Janine), but main answer suspense was pinned to the same Jerry cue and routine verdicts were Jerry-only. Intro variants 2/4/5 omitted the game title. Added 24 short fixed alternatives (22 Janine, two Jerry), and revised those three intros. Manifest 3.5: 439 authored cues; known content and dynamic player names remain separate. | Source verified; local audio generation/audition pending |
| Runtime variety | Main suspense, correct/top/wrong/duplicate/timeout commentary and Golden Five suspense/top checks can substitute a prepared, context-matched cue. Target approximately 30% Janine of spoken opportunities, with recent cue avoidance and some suspense opportunities reserved for Jerry so Janine can react to outcomes. No extra speech steps, no wait for generation, maximum 3.5 seconds for substitute clips. Missing clips use existing flow. Jerry retains question text, canonical answers and named turns; existing Janine scoreboard, instructions and bonus cues retained. The target is not a hard quota (ready audio, match events and voice assignments matter). | Isolated rotation test passed; full integration and local audio pending |
| TV | Existing shared fixed stage, timer slot, ten-answer board, steal suggestion grid, finale and awards regression reviewed. Identical-text subtitle reuse could retain the wrong presenter portrait when speaker changes; reuse now also checks source and identity. Allow long submissions and opening roster names to wrap. Added 1920×1080 and short 1280×650 to existing TV viewport matrix. | Source fix; actual browser CI and 55-inch verification pending |
| Phone | Role-specific server-rendered controls and action windows, shared keyboard, colour pick, bonus wheel and waiting states reviewed. Increase captain colour target height to 44px (including compact landscape), allow long question/reaction text to wrap, clarify spectator waiting message. Existing phone portrait fit tests retained. No broad redesign before Phil's physical feedback. | Implemented / unverified on devices |

No rules/scoring/schema changes; conservative source fingerprint changes, so start a fresh Survey match rather than installing during a saved match. No production question text committed. Structural simulation uses mock ready durations, not actual speech or match timing; the full 2–8 participant/payout matrix and private audio/pack inventory still need validation. Conditional test candidate only.


### Survey gameplay, earnings, settings and private-pack audit — 17 December (1.5.14)

- **Gameplay:** 4,200 full seeded matches against the actual LAN engine (100 each of 42 count/length/finale combinations), plus 240 edge matches. Score, team split, bonus, award and final-result callback invariants passed; authority, pause and same-match checkpoint/reconnect tested in the virtual harness. See [detailed simulation evidence](SURVEY-RELEASE-AUDIT.md) and `dev-tools/survey-release-audit.cjs`. Full transport/family records/physical match verification remains.
- **Earnings:** standard paced game with Golden Five, median fictional £/human/minute: 2 players £20.9; 3 £10.9; 4 £8.8; 5 £7.3; 6 £5.8; 7 £5.2; 8 £4.7. Mock ready narration and simulated human delays, not measured family play. The £25 comparison remains provisional. No cash or rules rebalance authorised; compare other titles and real duration first.
- **Guide/settings:** corrected appointed captain and 30+30 second steal, face-off retry, optional finale/tie, per-team shared £1/point, personal bonus and £25 awards. Removed dead human-presenter answer approval and per-player team assignment fields from the current LAN settings (current modes are automatic, automatic with host control and no voices; teams random or player choice). No Host now correctly sets the setup preview's voice flag. Fixed captain gameplay is retained, not changed to highest-scorer captain. Existing Auto with Host Control disables pacing as well as auto-advance: it may allow response clocks while audio plays, and deliberate manual/paced clarification or change should be agreed after Phil's physical feedback; no semantic change in this pass. Tests update guide and visible settings. Exact new CI/device confirmation pending.
- **Content quality:** current expanded 290-question file accepted by actual loader. 1,640 answers, 126 aliases, 18/9 main/finale point patterns; no invalid/duplicate IDs/prompts or exact ambiguous aliases. Additional screen found one near-duplicate prompt pair, one identical answer set, zero edit-distance-one or simple plural cross-answer conflicts, four possible mature-context flags and one US-wording flag. Automated lexical flags require contextual editorial review; no text revealed, no private pack changes. Age labels absent (no adult Survey pack in current inventory). See detailed report.
- **Release decision:** 1.5.13 exact CI passed run 50012693627. 1.5.14 is a settings/guide-only patch (new source fingerprint; install after active match). Still conditional test candidate pending current exact CI, real TV/phone/audio, editorial checks, confirmed local private inventory, Glory/network and Phil's approval. Demo remains available until the agreed final playthrough is accepted.


### Survey 1.5.14 CI follow-up — 17 December
Exact push run 50017632204 failed solely in the shared Adventure world-selector browser test (`lan.browser.test.js:622`, null swipe bounding box before pointer input). Preflight, performance, Windows launcher smoke, both Wizarding shards and other-game browser checks passed; shared passed 56/57. Fixture now waits for the actual card to be visible and actionable, then obtains non-zero current bounds via a bounded Playwright wait before performing the existing real mouse swipe and TV/room assertions. No production source or game version changes. Replacement exact CI pending; keep installation gated until green.

Proposed Survey earnings adjustment (not yet agreed/implemented): aim for typical individual fictional cash around £300–£700, add £50 per additional contestant above two to each human, and Janine announces a minimum participation top-up for low-scoring teams. Agree minimum, winner margin, tie/uneven teams, bot treatment and personal bonus treatment before updating rules, results, narration and guide. Existing economy unchanged. Discard the provisional £25/min target as a fixed target, compare measured play across games.


### 17 December — Survey earnings and results v1.5.15
Approved fictional payout rules: full matches only, human contestants receive £50 per additional human above two; floor £300 on team share including Golden Five and player-count bonus; winning human team members earn at least £50 more per person than the highest losing human team-derived payout (before personal wheel/awards). Draws have no winner premium. Bots do not count for the bonus or receive top-ups; early host finish preserves old earned cash only, preventing cash farming. Main and Golden Five split to pennies, no change to match points, prizes, winner identity or £25 awards; personal awards can make an individual losing player richer than a winning player and are explicitly itemised. Added 3 Janine loser top-up variants (one spoken only if needed), neutral Janine and single-presenter Jerry fallbacks; manifest 3.6, 444 fixed/authored cues. Final TV results show every player's seven component amounts and total alongside team score; phone shows own identical breakdown. No separate cash count-up animation in this pass. Guide updated. Survey 1.5.15 rules 9/schema 1, interface 0.26.17, server 1.0.132; fresh match required. No changes to existing historic cash.
CI 50020028618: previous Adventure swipe repair passed shared browser suite, but preflight failed an obsolete exact-text catchphrase assertion; now validates any context-matched prepared suspense variant and its assigned speaker, retaining independent reveal, suspense SFX and canonical answer assertions. Added actual engine/ceremony/summary test and 420 payout calculation scenarios (7 counts × 5 scores × 3 finale values × bot on/off × early on/off), plus expanded shared browser viewport fixture for final TV and phone. Local targeted payout tests and 12/12 repeated opening dialogue checks passed. Re-ran 4,200 full private-pack virtual-clock matches plus all 240 edge matches; all reconciled. Standard 4–6 players average £413/£392/£385, winners £479/£446/£443, other £348/£339/£328; estimated 21 minutes. Mock narration and no physical devices. Exact build CI and real-screen/audio check pending. See docs/SURVEY-RELEASE-AUDIT.md for updated matrix. User should generate only five newly authored clips when build passes.

CI correction: exact run 50022307085 preflight found two already-existing Survey experience fixtures that still asserted pre-top-up totals (£101/£48 and £54/£54 draw). Replaced these with independent raw share, participation, winner margin and final cash assertions while preserving safe-skip, team reveal and farewell checks. Both corrected targeted tests passed locally. No production or version change. Exact replacement workflow pending.

## Don't Be A Sheep — release pass 1.2.0 (17 December)

| Item | Evidence | Status |
|---|---|---|
| Answer rejections | Fuzzy plurals/typos/articles plus accept-unlisted pens; 0 label conflicts across both private packs | Done, needs family play |
| How to Play | Offer after welcome, 5 TV slides, host-only answer, timeout, skip | Done |
| Rich's lines | No money mentions, random variants, 36 lines to voice | Done, voicing pending |
| Golden Fleece | 1 in 10 matches, demo never rolls | Done |
| Reactions and Most liked | Contestant-only, toggles, own not counted | Done |
| Final results and Glory | Survey-style table, reconciled breakdown, Sheep Glory tiles and news | Done |
| TV fit | Browser test, every phase, 8 players, four TV sizes | Done |
| Private content | 275 questions after the new supplement; delivered outside Git | Install pending |
| Phone screens | Separate redesign thread later | Not in this pass |
| Final playthrough | Phil's family game | Pending |

## Fortune Wheel — release pass 0.9.5 (18 December)
Full record: [FORTUNE-WHEEL-RELEASE-AUDIT.md](FORTUNE-WHEEL-RELEASE-AUDIT.md). **Conditional GO for a family test release, not Final.**

| Item | Evidence | Status |
|---|---|---|
| Counts and modes | 2,600 seeded matches (2–8 solo, 3–8 teams, short/long), all finished, reconciled and restored mid-match | Done (simulated) |
| Final results | Shared podium + Fortune cash table (points, points cash, prize cash, awards, total; teams grouped Red/Teal) | Done |
| Awards | Shared gold award panel while Ann & Deb present each award | Done |
| How to Play | Shared `.pav-howto` offer and four slides on the TV | Done |
| Settings | Game / Players / Show tabs | Done |
| TV fit | Browser test at four TV sizes, 8 long names | Done |
| Earnings | Survey's floor applied (0.9.6): £300 minimum, £50 per extra human, winners £50 clear; 4–6 solo players now average £445–£535 | Done (simulated) |
| Voice | New/changed Ann & Deb lines | Generate in Voice Studio |
| Glory and Mystery Box cosmetic | Development gate lifted 19 Dec (0.9.7): full private packs played to the end with no bots record Glory and can win the real cosmetic | Done |
| Final playthrough | Phil's family game on the real TV and phones | Pending |
