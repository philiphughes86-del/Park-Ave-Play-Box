# Cards of Stupidity — Game Build Standard audit

**Date:** 5 December 2026  
**Standard:** GAME-BUILD-STANDARD.md v1.1  
**Audited builds:** main hub v0.20.5 (index blob 6b417afac5dd42293f3826c1de4e2ffe841f184d); multiplayer-lan hub v0.20.2 (index blob 56d26c5f18bf1c8b09858ed1a2d93a74c4118bc8). Shared cards-engine.js blob 8658d0d2c419bf8b24ed8d8f820a96fe7f636b12 on both branches.  
**Status:** Feature complete (approved gameplay; shared release work pending). Not release ready.  
**Scope:** Retrospective application of the repository's park-ave-game-build skill. No changes to gameplay or content.

## Approved design / build record

- Cards of Stupidity; Card games (Cards); “Adults only · The crudest answer wins.” Original animated card logo, charcoal/cherry red/ivory/gold identity, gold winners, red spent stars.
- 3–8 individual contestants, ideal 4–6. Partners in Crime removed by approval. No dedicated presenter; party host has pause/advance/return controls.
- General, Christmas, Mix. Adults only, confirmed at setup. Explicit game-specific 18+ exception to the standard's family-friendly content default: do not convert this into a children's game. Mild guide examples. No hate or sexual content involving minors. Approved content direction frozen; release editorial check still required.
- Draw (1.5s), question and private submission (untimed), random anonymous sequential reveals (4–14s estimated by word count), 20s voting (early finish when all eligible votes received), round results and optional 0–2 card exchange. At least 5s results dwell before automatic continuation when everyone ready. Host can skip remaining exchanges or close submissions with at least two entries.
- Fixed private hand: two red character cards, six white answers; colour-specific or unrestricted blanks, one/two cards in order, same-type replacement, new highlight. One secret star per round, three per match.
- Settings: default ten rounds, 5/10/15/20 available; Quick Start five rounds with confirmation; cash target £300/£500/£700/£1,000; authors on/off, music, sound, voice, content pack. Bot modes are development controls.
- £100 base round pool split among winners, penny remainder distributed; every other contestant voting for a winner adds £50, then successful star doubles that player's award. £25–£300 per winning player possible in a four-player game; no votes means zero. Highest cash wins, ties share title, no collectible prizes (not needed for this game). Cash is fictional. Expected duration varies with discussion and reveal lengths; no measured match duration yet.
- Seven illustrated guide pages; game-specific crowns and Glory, including clean sweeps and star success.

## Actual evidence

- Inspected both branches' engine, browser adapter, shared index, LAN server and client, and current guide/stats integration. Same engine blob on both branches; hub versions differ.
- Added reproducible engine audit at [tests/cards-audit.js](../tests/cards-audit.js). Run from root: `node tests/cards-audit.js`. First harness run incorrectly expected host skip to fail despite two or more bots having submitted; corrected the test precondition, not the game.
- Final run: **108 complete simulated matches, 468 rounds, 45,642 assertions, zero failures**. Randomly shuffled cards/bot votes; assertion totals can vary on rerun. All six supported player counts and three packs, fixed-round clean sweep/tie/no votes, target mode, mixed and all-bot matches. Includes rejection, privacy, timer, pause, exchange, payout conservation, one record and cleanup checks.
- Additional 18 targeted assertions passed: stale phase, host partial submissions, clean sweep in partial-submission round, unused stars, host skip exchange, abort without saving, lobby stats, selected-game crown, seven guide pages, setup and Glory. UI checks use a mocked DOM, not a visual browser.
- Card-bank structural inspection: General 148 questions / 359 white answers / 31 typed questions; Christmas 128 / 229 / 25; shared 151 characters; Mix 276 questions / 467 distinct white answers. Zero duplicate white answers within either pack, invalid blank counts or invalid typed rules found. No card text reproduced here.
- Existing separate regression suites were not located through available repository search; no cross-title full regression or existing LAN CI execution claimed. New suite is saved for reruns.
- Browser environment has Chromium but could not resolve raw.githubusercontent.com to retrieve remote source. No browser layout measurements, live deployment checks, networked device tests, physical audio or TV viewing checks performed.

## Standard checklist

| Requirement | Status | Evidence / gap |
|---|---|---|
| Identity, category, logo, slogan, palette | Implemented / visual check pending | Unique original brand and themed lobby/guide/cards; check actual opening and all library/TV contexts. |
| Player counts and individual format | Verified in simulation | 3–8, all counts, human/bot mixes; rejects 0–2 and 9. Team paths N/A because partner play removed. |
| Quick Start / settings | Implemented / mock checked | Age confirmation, three packs, cash or round target, reveal authors and audio. Shared accessibility options (subtitles, animation toggle and volume) not fully surfaced in card settings. |
| Gameplay, timers, results, ties, rewards | Verified in simulation | Typed slots, private hand, sequential reveals, expired votes, no votes, cash target, clean sweep, star spend/win, ties, exchange and automatic next. |
| Presenter / voice / subtitles | Partial | Browser speech reads question and answer text; visible text provides corresponding content. Draw/reveal/vote/result cues; no dedicated spoken contextual outcomes for timeout, ties, clean sweep, star failure, close match, or match champion. Reveal timing is estimated, not speech-completion driven; physical alignment pending. |
| Theme and sound cues | Implemented / unverified | Original synthesised theme, draw/flip/vote/win/close cues, separate toggles, phase ducking. Input/confirmation cues and actual speech/music balance require review. |
| TV layout (mandatory) | Not verified; high risk | Main TV voting uses vertical stack of up to eight full sentences; winner(s), remaining cards and eight-row leaderboard appear together in results. No proven bounded 16:9 stage or pagination. Local TV preview contains developer controls; LAN still includes shared header. See matrix. |
| Phone layout | Implemented / high-risk unverified | Eight vertically stacked cards before star and lock controls; routine scrolling likely necessary at compact heights. Voting buttons for up to eight full sentences; waiting/locked states implemented, but explicit spectator/timeout UX needs review. Actual touch target and contrast measurements pending. |
| How to Play | Mock verified / layout pending | Seven themed steps, host Back/Next/Close, player watch-TV prompt. Mild examples avoid adult content before confirmation. |
| Lobby library / votes / avatars | Implemented | Registered in Cards with themed logo/slogan; shared lobby votes and emotes. Cross-game full regression pending. |
| Crown | Mock verified / partial identity | Game-specific last completed winner(s), no absent crown; local exact name + bot flag, LAN case-insensitive name + bot flag; no stable durable player ID. No-vote all-zero match clears previous crown; confirm preferred policy if relevant, do not change silently. |
| Stats / shared profiles | Partial | Game played/wins, win rate, rounds, votes, cash, best game/round, clean sweeps, stars and lobby summary. Ties/losses not explicitly tracked separately; name-based grouping, no match ID on record for durable deduplication. Browser test data separate from LAN files, but LAN bot test matches are stored with real results. No historical backfill for missing stats. |
| Return / replay cleanup | Simulated / partial | Abandoned match unrecorded, stop cancels engine timer, browser leave cancels speech/music/clock. Validate actual replay/reconnect and cross-game transitions. |
| Authoritative LAN / privacy | Implemented source / unverified on network | Server routes actions through shared engine, role/phase checks, token session, per-device views, persistent history; serves LAN adapter not browser card bank. Engine rejects spectator/invalid/stale/expired actions; private hand and stars checked. No actual HTTP/multi-device/reconnect run in this audit. Household-only access, stable identity, production privacy and test isolation remain release requirements. |
| Scenario tests and regression | Verified for new engine suite / partial | 108 matches, 468 rounds, 45,642 assertions, plus 18 targeted checks. Existing other-game regression not executed. |
| Production content | Partial | Approved adult content direction; bank passes structural checks, not editorial or family suitability review. Public fixtures remain accessible in browser source regardless of age confirmation; age confirmation is not access control. Private release content and deployment policy needed. |
| Development controls excluded | Pending | Demo bots, manual player switching, host/test shortcuts and preview controls still present. |

## Scenario / presenter audit

| Scenario | Evidence and action |
|---|---|
| Normal rounds, all player counts / packs | Passed, including all-bot and mixed human/bot matches. |
| Colour-specific answers, wrong cards, invalid stars | Passed server-side engine validation; repeat submissions rejected. |
| Private hands / anonymous reveal | Passed: TV no hand, each phone only its own cards, no vote controls or star badges before voting; losing author names hidden if configured. |
| Voting timeout and no votes | Expired input rejected even before timeout callback; zero votes gives no round winner or payout. No-vote fixed-round match finishes without champion. Add appropriate spoken outcome if desired. |
| Self-vote / repeat / spectator / stale action | Passed rejection checks. |
| Ties / exact cash / clean sweep / stars | Passed base-pool conservation, £150 sweep, £300 boosted sweep, all-player tie, target completion, star budget and red/gold reveal. |
| Partial submission / host inactivity | Host can close with two submissions; other contestants can still vote; targeted £300 sweep passes. No automatic submission timeout; fewer than two responses require host abort or continued waiting. |
| Cash-target inactivity | No mandatory maximum rounds; zero-vote rounds can continue indefinitely. Agreed settings preserved; consider host fallback policy before release. |
| Hand exchange / skip | Passed fixed hand conservation, replacements from correct deck, repeat exchange rejection, no immediate return of selected cards. Host skip works. |
| Pause, resume, cancellation | Reveal pauses and resumes with remaining deadline; stop/return aborts without record. Physical speech resume and late/reconnected client cues unverified. |
| End of match | One record, cash-based champion, no duplicate awards on repeated tick. No dedicated spoken champion/outcome commentary beyond cue; screen and real audio check pending. |
| Network loss, reconnect, simultaneous requests | Source has session and polling paths; independent clients and persistence across real restart need tests. |
| Final commentary | Current speech is primarily question and answer readings. Audit context-specific spoken responses for tied winners, successful/spent star, sweep, timeout, no reward, close/target win; do not spoil anonymous submissions. |

## Required screen matrix — measurements pending

TV: 1280×720, 1280×650 usable browser window, 1920×1080, 2560×1440, 3840×2160, plus actual laptop-to-55-inch 4K TV at intended display scaling. Validate all lobby/guide pages, draw, longest double question, submit waiting, every individual reveal, 8-answer voting, all-eight tie winners, one winner plus seven portraits, full leaderboard, final match awards and return. Check document/stage/nested overflow and essential element bounds within 1 CSS px; no hidden clipping. Use 16:9 safe inset, reference 28–32px primary text and 22–24px secondary; responsive columns/pagination instead of vertical stack or excessive font shrinking. Remove persistent app/test chrome from production TV.

Phones: 360×640, 390×844, 430×932 and reduced available height with chrome/keyboard. Test full hand with longest cards, red/white double selection, stars, lock confirmation, waiting, voting/countdown, timeout, result, exchange, host pause/skip and guide settings. Keep question and primary controls accessible without routine scroll (compact card grids or sticky action area); ≥44px targets, horizontal overflow, touch and zoom checks.

## Prioritised release work

1. **Release blocker — screen layout.** Shared bounded TV stage; phase-specific compact/paginated voting and results; phone hand/actions layout. Measure every required viewport, then actual TV/phone.
2. **Release blocker — real LAN/private deployment.** Test independent host, TV, phones, refresh/reconnect, duplicate and simultaneous input, persistence, no hidden answer leakage. Align branch/platform changes before release.
3. **Release blocker — records and release isolation.** Stable player/match identity, deduplication, clear real versus test/bot records, explicit ties/losses; secure adult-only production access, private content, remove demo controls.
4. **Presenter/accessibility polish.** Context-aware outcome and timeout narration, subtitles and actual speech pacing, animation/audio settings, touch and sound checks.
5. **Regression and sign-off.** Run all existing game/platform suites, privately review production content, verify deployment and obtain release approval.

No approved mechanics, scoring, card content or visual direction were altered. Feature development remains frozen unless a genuine defect is found or Phil explicitly approves a change. This audit does not certify release readiness.
