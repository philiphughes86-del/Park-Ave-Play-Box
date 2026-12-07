# Don't Be a Sheep! — Game Build Standard audit

**Date:** 6 December 2026 | **Standard:** v1.2 | **Inspected hub:** v0.21.4 | **Source commit:** 39e9623334c41cd08128f686e8ed5b1eeb708dad
**Status:** playable browser prototype; core rules implemented and engine verified; presentation/shared integration incomplete against v1.2; not release ready. No gameplay changes in this audit-only pass.

## 1. Design brief and approved rules

Social & Creative; individual game for 3–8 (ideal 4–6). Identity: Don't Be a Sheep!, “Think alike. Stay with the flock.”, green/cream/sky-blue countryside styling, animated typographic sheep logo. Ten rounds: eight open questions, one binary and one multi-choice round at 3 and 7 (random order). Round 10 always open. Default 20-second answer window, adjustable 10/15/20/30/45/60 seconds, manual simulation untimed. Questions read before timer. Largest unique group (at least two) receives £100 per eligible player; tied largest groups pay nothing. Exactly one unique valid answer takes Sheep; multiple unique answers retain previous Sheep. Missing/invalid answers take priority, £50 penalty each; existing holder retains if among missing players, otherwise random among missing. Only one Sheep. Standard rounds block holder earnings, special rounds allow them. New game begins with no Sheep. Final holder excluded from podium but retains accumulated cash; first/second/third receive £50/£25/£10; tied ranks share occupied bonus slots in pence. Negative balances allowed. Maximum individual payout £1,050. Fictional cash only; collectibles not applicable (not part of approved design).

Host review: challenge after reveal, block progression until resolved; host can accept, regroup, invalidate, retain/reassign/clear Sheep, reject challenge; round ledger recalculates. Presenter reads introductions, questions, player answers, outcome and champion; real party host adjudicates. Approximate duration not measured; depends on timer, narration, number of contestants and review pauses.

## 2. Requirement checklist

Status meanings: **Verified** = actual test or directly inspected data; **Implemented/unverified** = code exists, runtime UX not observed; **Partial** = incomplete implementation; **Missing** = absent; **Blocked** = required environment/dependency unavailable; **N/A** = explained.

| Requirement | Status | Evidence / gap |
|---|---|---|
| Identity/logo/slogan/category | Implemented/unverified | Catalog, lobby and animated logo; slogan in lobby; consistent slogan/logo in opening/library not established. |
| Distinct palette/typography | Implemented/unverified | Green stage and gold results styling; emoji mascot; visual review outstanding. |
| Player count / core scoring / round schedule | Verified (engine) | 600 seeded matches, counts 3–8, 10 rounds each. |
| Quick Start / settings | Partial | Quick Start opens settings rather than immediate default start; timer stored; voice/SFX toggles; manual testing. Shared preference integration unverified. |
| Presenter / pacing | Partial | Intro, round introduction, question, sequential reveal, result and champion; estimated speech timers rather than actual speech completion; no persistent dedicated subtitle channel; commentary branches need browser review. |
| Original theme / SFX / ducking | Missing/partial | Sheep game explicitly sets music false; no Sheep entry in shared musicThemes; shared tone and sound toggle exist; no dedicated tune, independent music toggle or ducking verification. |
| TV phase design and results | Partial | Clear question, reveal and grouped results; vertical stack of groups and scorecards; TV branch still appends host/test controls. No bounded Sheep-specific TV stage. |
| Phone controls | Partial | Separate simulated player panel, waiting/locked state, challenge button; no phone-local countdown; preview selector/chrome remain; touch/keyboard untested. |
| Challenge / review ledger | Verified (engine), UI unverified | Repeated review restores round baseline, corrects penalties/awards and transfers Sheep. Host-only check is a browser role check, not server authorization. |
| How to Play | Implemented/unverified | Six illustrated steps including penalty, specials, challenge, podium; shared guide navigation; TV fit not measured. |
| Lobby vote / avatars / emotes | Implemented/unverified | Reuses shared lobby, catalogue and avatar components; cross-game regression unrun. |
| Crown / previous Sheep | Implemented/unverified | Last completed browser match, rank-one eligible players (shared wins), Sheep marker by display name+bot flag, no carryover to new match. |
| Glory/global cash | Partial | Per-player matches/wins, cash, paid rounds, Sheep transfers/rounds, majority rate, misses and penalties. Shared demo cash aggregation. No explicit tie/loss breakdown or game-specific lobby stats verified; display-name identity is not stable across changes. |
| Persistence / test isolation | Partial | Browser localStorage demo history; one record guard, no record on abandoned match. No production store or server-enforced match ID. |
| Return / replay / cleanup | Implemented/unverified | Timer, scene, speech and challenge cleanup present; UI end-to-end replay not exercised. |
| Real multiplayer / roles / reconnect | Blocked | Repository is public browser testing prototype; no LAN server files in main tree. Simulation is not evidence of networking or private state. |
| Collectible prizes | N/A | Approved design uses fictional cash and podium bonuses only. |

## 2A. Screen contract

All actual viewport checks are **blocked/unverified**, not passed. GitHub file access succeeded through the connector, but local clone failed because github.com could not resolve from the execution environment; complete browser assets were not available locally. Existing screenshot is prior user mobile feedback, not a current layout test.

| Screen / viewport | Status |
|---|---|
| TV 1280×720, 1920×1080, 2560×1440, 3840×2160 | Unverified; source risk: stacked result groups, 8-player scores, large logo and visible host controls. |
| TV 1280×650, OS zoom/scaling | Unverified |
| Phone 360×640, 390×844, 430×932 | Unverified; source risk: selector, logo, app chrome, no local countdown and keyboard occlusion. |
| TV lobby, guide, intro, answer timer, round-table, dense results, penalties/challenge, final podium, return | Unverified |
| Host review overlay / touch / keyboard / long labels / sofa distance | Unverified |

Priority: reuse or adapt bounded shared TV stage, remove developer/host controls in production TV, arrange dense groups and scorecards in flexible grids or paginate, show local countdown and primary input on phone, measure all bounding boxes and scroll extents at reference sizes. Do not hide overflow as a substitute for fitting content.

## 2B. Content inventory and replayability

Actual inspected public browser bank: 200 prompts; 50 open, 116 binary, 34 multi-choice. It includes general and seasonal content but no separate selectable seasonal pack. Shared Survey Says browser question bank is also eligible as open content; actual custom browser inventory varies. Do not count it as additional guaranteed unique Sheep production content.

| Inventory | Open | Binary | Multi | Total |
|---|---:|---:|---:|---:|
| Public browser inventory | 50 | 116 | 34 | 200 |
| Synthetic audit fixtures (new test) | 10 | 1 | 1 | 12 |
| Verified separate private production inventory | 0 | 0 | 0 | 0 |
| Proposed private full-content target (not approved) | 160 | 30 | 30 | 220 |
| Consumed per match | 8 | 1 | 1 | 10 |

The 50-open pool limits theoretical disjoint complete matches to floor(50/8) = 6 (binary 116, multi 34). Current draw shuffles anew every match; repeats may occur immediately. All ten questions are selected at start even if match is abandoned; no persisted rotation. Proposed 160 open plus 30 each of binary/multi would yield 20 distinct complete matches with persisted rotation; this is a recommendation, not actual content. Public 200 are demo/development material and cannot qualify as private production content. No production question answers included in this audit.

Actual programmatic bank inspection: 200 prompts, 0 exact normalised duplicate prompts, 0 cross-answer normalised alias conflicts within questions; longest prompt 55 chars, longest canonical answer 22 chars. These are structural checks only, not editorial approval; near-duplicates, completeness of broad open-answer lists, family suitability, UK wording, ambiguity, and balance require editorial review. No stable question IDs. Host review is useful but not a substitute for quality content. Add private inventory and rotation per type, isolate demo/production records, server-side validation and role projections.

## 3. Actual QA evidence

Engine copied verbatim from GitHub into local Node.js environment and verified against Git blob SHA 64a27d3df52753beafa851c47f1a2489c3348a1e using git hash-object. Node v22.16.0 syntax check passed. New reproducible targeted test: `node tests/sheep-audit.cjs` (local copy used './sheep-engine' import because engine and test were colocated; repository test uses '../sheep-engine'). Seed 20261206; **600 complete matches, 6,000 rounds, 226,164 assertions, no failures**. 100 runs each for 3,4,5,6,7,8 contestants. Synthetic questions, simulated inputs; no real bot UI/voice/browser/networking tested.

Covered: new-match clear Sheep; special schedule 3/7; invalid/omitted input; outsider/duplicate/late-phase rejection; unique/multiple-unique and missing answer precedence; penalty accounting; normal/special payouts; repeated review/idempotence, correction and override; per-player cumulative balance; final eligible winner and podium bonus totals; phase progression and repeated finish rejection. Existing `dev-tools/sheep-test.cjs` inspected, not executed as a complete suite (bank and checkout not available locally). No other game regression or physical-device run performed. Assertions are not distinct manual scenarios.

Source-observed bugs/risks for next scoped fix:
- If host marks a previously accepted answer invalid, browser noAnswer() only consults the pre-review invalid flag; it may label that player “No response” despite an original submission. Correct display reason without changing scoring.
- Browser submit checks stage and paused but not current wall-clock deadline; 200 ms polling leaves a potential late-input race. Add authoritative deadline rejection (server in production).
- Narration uses estimated duration and may cut off slower speech; dedicated subtitles and actual speech completion/fallback required.
- Review UI and results need compact role-specific layout; host review permission must be server-side for release.

## 4. Priority and sign-off

1. **Presentation:** bounded TV, compact phone, role separation, dedicated theme/music toggle/ducking, subtitles and reliable narration; fix invalid-review label and deadline race.
2. **Content:** separate private full library, increase open content (target above proposed), editorial validation and persisted rotation.
3. **Platform:** stable identities, game-specific lobby stats and explicit ties/losses, demo/production separation, authoritative private LAN integration and reconnect.
4. **Verification:** run existing and new regression suites, actual browser measurements and audio/interaction tests, physical TV + phones, cross-game regression, private release and user approval.

No mechanics changed, no private content generated or published, no release approval inferred. Core rules are strong; feature completion against the full standard and release sign-off remain pending.

## 5. Presentation follow-up — v0.21.5

After Phil's review, added an original Sheep melody to shared lobby/game music, separate in-game music and subtitle toggles, speech ducking, a green/cream Sheep-specific guide using the existing six pages and full logo, and situational commentary for unanimous answers, transfers, continued Sheep ownership, ties, close standings and the final round. These are source changes, not verified audiovisual playback. The game rules and cash ledger were not changed. Browser speech timing still uses estimates; no actual TV/phone layout measurements, real audio or networking tests performed in this pass. Remaining content, privacy, stats, viewport and release gaps above remain open. Lobby voice chatter is not added; in-game commentary is intended to be light-touch.

## 6. Restoration to IO and authoritative LAN — 7 December 2026 (standard v2.1)

Recovered the archived rules engine, 200 public demo fixtures (50 open, 116 binary, 34 multi), browser simulation and tests. Added server-side Sheep match controller, role-specific views, timed input, host-only reviews, test-history crown and Sheep marker, lobby statistics, current Bloobie avatars, theme, themed guide and dialogue manifest. Cards of Stupidity moved to the end of the carousel and Cards category last in the directory. Presenter: default existing Emma (bf_emma), one slot, warm teasing family comedy; local admin can assign another permitted profile and publish the Sheep-only voice bank. Named opening, 12 loading lines on LAN, name preparation with 12s bound, prepared clips and subtitle/browser fallback. No generated voice files published. All Sheep LAN matches are currently demo/test records, not family production history. Public fixture bank is not a private production pack. Non-repeat rotation and private full pack remain missing; physical device/audio/layout acceptance, complete regression and voice audition outstanding. Source-added lifecycle tests cover 3–8 players, role restrictions, timeout, correction, full match and replay; check CI for actual run result. Previous shared LAN and Windows launcher CI failed before restoration, so release status remains blocked until full regression passes. No gameplay rule changes.
