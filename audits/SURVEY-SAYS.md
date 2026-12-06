# Survey Says! — Game Build Standard audit

**Date:** 5 December 2026  
**Audit standard:** GAME-BUILD-STANDARD.md v1.1  
**Audited game build:** shared hub v0.20.5, index.html blob 6b417afac5dd42293f3826c1de4e2ffe841f184d. Survey Says! gameplay previously approved at v0.17.4.  
**Scope:** Survey Says! and its interfaces with shared systems; no gameplay changes in this audit.  
**Status:** Feature complete (gameplay approved); not release ready.

## Evidence and limitations

- Reviewed current repository implementation, including shared lobby and Survey Says! source, settings, rendering, scoring, rewards, presenter, guides and saved records.
- Executed existing main-round stress suite against current inline JS: 1,200 mixed simulated matches plus 60 automated paced bot matches, 5,994 main rounds in the mixed suite, 337,137 assertions, zero failures. Suite intentionally disables Big Money. Uses mocked DOM, not actual browsers or network clients.
- Executed 25 additional targeted runtime assertions, 24 passed, one failed (late main-round guess accepted). These targeted checks were run in the audit harness, not yet saved as a separate regression test file.
- Browser/container could not retrieve current remote HTML for viewport rendering (DNS/network access unavailable). No actual layout measurements or screenshots of this build were produced. Source inspection alone cannot verify TV fit, physical audio, or phone touch ergonomics. No physical TV, device pairing or LAN/network test was performed.
- Production question content was not generated or exposed. Existing demo fixtures are public development content only.

## Standard checklist

| Requirement | Status | Evidence / gap |
|---|---|---|
| Name, logo, slogan, category, palette, visual style | Implemented | Survey Says!; Gameshows; blue/gold show identity, opposing blue/red teams; approved slogan. Original SVG/CSS visual identity. |
| Player counts and format | Simulated / minor gap | Team engine supports 2–8 contestants; main suite varies player counts and presenter roles. Catalogue still advertises 4–8. Confirm desired wording (e.g. 2–8, best 4–8) and test manual uneven rosters. |
| Settings / Quick Start | Simulated | Quick/standard/extended; automatic or human presenter, team selection, answer times, optional duel/finale, sound/music/voice/subtitles/animations/pacing/wake lock. |
| Main scoring / rounds / ties | Simulated | Face-off, play/pass, strikes, bank and steal, single/double scoring, optional duel; draw branch tested (see below). |
| Cash / prizes / Big Money | Simulated / partial audit | Fixed eligible prize slot from round 2+, no steals or host reveals; collection and fictional cash, sequential answers, 200/100 target and five-star bonus. Targeted tests confirmed full bonus and zero-bonus results, team split, solo and captain selection. Re-run all prize paths, exact thresholds, duplicate/alias cases and nomination inactivity before release. |
| Presenter personality / voice / subtitles | Implemented / physical check pending | Context-specific lines for duplicate, timeouts, play/pass, challenge, steal, close games, bonus milestones, occasional puns. Speech via browser synthesis, captions and timed phases. End-to-end audio/commentary and subtitle timing not verified on devices. |
| Original theme / sound effects | Implemented / physical check pending | Original synthesised theme, cues and background music. Source ducking handles presentation/intro, but Big Money reveal is a separate phase; check and improve ducking while finale narration plays. |
| How to Play | Implemented / layout pending | Seven illustrated steps, host navigation and shared TV presentation in local preview; player waiting prompt. Actual device synchronisation pending. |
| TV layout (mandatory no scroll) | Not verified; high risk | TV main show width capped at 1000px and content flows vertically. No bounded full-screen stage with enforced viewport-fit acceptance. Potential overflow in dense board, unlimited steal suggestions, Big Money, rewards/awards, shared guide and lobby. Intro/results and local test chrome include controls unsuitable for production TV. Must redesign phase layouts, then measure. |
| Phone layout | Implemented / unverified | Responsive player controls, answer forms, reactions/history, captain selection, and waiting states. Must test 360×640 / 390×844 / 430×932 and reduced keyboard height; keep primary actions visible. |
| Lobby library / voting / avatars | Implemented | Registered game, selection, per-game votes, local simulated avatars and interactions. |
| Lobby game stats | Missing for Survey Says! | partyStage renders a game-specific stats section for Cards of Stupidity, not Survey Says!. Need played count, top player and one rotating meaningful stat backed by game-specific records. |
| Previous winner crown | Local implementation / partial | Winner identities saved and looked up by selected game; matches name + bot flag rather than stable account/player ID. LastGameWinners skips draws (retains last outright winners); record/confirm intended draw behaviour. |
| Stats and profile integration | Partial | Local match history, wins/draws, answer/steal/buzzer metrics, cash and prize collections; only first non-bot contestant's history stored per match, name-based identity; demo stats not a persistent multi-user leaderboard. Test-skip path excluded but ordinary bot demo matches stored locally. Need separate production records and stable IDs. |
| Return / replay / cleanup | Partial | Simulated lobby and replay paths implemented; verify speech, pending callbacks, timers, votes and game-specific state cleanup on abort/reconnect and cross-game transitions. |
| Real multiplayer / privacy | Blocked by shared platform | Current Survey Says! uses local preview, not authoritative independent-device state. Production private rooms, server-side secret answer banks, permissions, reconnection, unique IDs and deduplicated writes pending. |
| Simulation and regression | Verified for main suite | 1,260 total simulated matches, zero regression failures; 24/25 targeted audit assertions pass. No other game's test suite was executed in this game-specific audit. |
| Content readiness | Pending | Current main and Big Money demo banks are small fixtures. Need unseen UK-friendly content, editorial/answer alias QA, repeat prevention and private storage; clearly identify fictional survey values unless actual survey evidence exists. |
| Production release / dev controls | Pending | Developer shortcuts, test perspective switching, local demo history and test content intentionally retained. Exclude from family-facing build. |

## Scenario and commentary audit

| Scenario | Current behaviour and evidence |
|---|---|
| No one buzzes | Retries up to three attempts then no round points; different quiet-buzzer commentary on retry. Targeted check passed. |
| Face-off no answer / both miss | Challenger gets opportunity, both zero retries up to limit; targeted checks passed. |
| Incorrect or duplicate normal turn | Cross, no retry, advances turn; third strike opens steal. Timeout-specific and duplicate humour lines implemented; targeted checks passed. |
| No steal suggestions / no final answer | Collect stage ends, captain decision stage ends, original team keeps bank; tested. Current timeout line is generic; consider more explicit 'No final answer in time' and 'Team X keeps the bank' at natural pace. |
| Steal captain | Highest multiplied score on eligible team, random if tied; implementation and previous tests; targeted highest-score check passed. |
| Tied main score | Draw is recorded, no cash awarded, no Big Money; mystery prize already earned remains. Presenter says draw. Tests confirm draw, no cash, saved record and draw line. Current crown lookup retains previous outright champion. Review whether this remains desired; do not add a tiebreaker without approval. |
| Big Money solo / pair / larger winning team | Solo target 100; pair 200; larger team highest scorer chooses two. Tested solo, pair, captain eligibility. Captain confirmation has no inactivity deadline or fallback (needs decision). |
| Big Money fifth top answer | Immediate celebration when earned, before second answer if first finalist finds it; full bonus and payout tested. |
| Big Money no answers | Blank submissions score zero, lost jackpot and impossible-cash announcements, safe main winnings; tested all-timeout outcome. |
| Big Money speech and narrative | Questions are narrated before timer; Q1/Q3 contextual reactions, milestone announcements, faster resolved outcomes. Check actual TTS, word choice, single-player wording, passing/timeouts and question-5 tension on devices. |
| Late actions | FAIL: main handleGuess accepts an answer when deadline has passed but timeout callback has not yet fired. Also inspect buzz, steal suggestions/captain selection and review deadlines; enforce authoritative phase/deadline validation consistently. FinaleSubmit already checks deadline. |
| Disconnect/reconnect or unauthorized device | Not testable in local simulation; pending real multiplayer. |

## Screen test matrix (all required browser measurements pending)

TV: 1280×720, 1280×650 usable window, 1920×1080, 2560×1440, 3840×2160, plus actual laptop-to-55-inch TV scaling. Use 16:9 landscape, safe inset, no scroll and no clipped essential content. Exercise lobby with 8 contestants in same vote zone, every guide page, intro, face-off, 10-answer board, three strikes, large suggestion list (paginate/rotate), prize reel, full five-question Big Money matrix, all rewards and awards, return to lobby. Measure document/stage/nested overflow and essential bounds; inspect screenshots and readability. Do not just set overflow:hidden.

Phones: 360×640, 390×844, 430×932, plus keyboard-reduced viewport. Test buzzer, play/pass, active answer input and countdown, waiting, suggestions/retraction and captain selection, finalists, locked answers, reactions, host round and guide navigation, settings and history. Main actions must remain reachable without routine scrolling; longer secondary content may scroll.

## Prioritised outstanding work

1. **Release blocker — TV/phone layout contract.** Shared full-screen TV stage, responsive phase layouts, safe areas, compact secondary content, paginated suggestions/awards, no player/dev UI on production TV; validate real browser sizes and actual hardware.
2. **Release blocker — input deadlines.** Reject expired/unauthorised actions before state mutation; add deterministic regression tests. Ensure no duplicate awards. Keep approved mechanics.
3. **Release blocker — shared real multiplayer.** Private host/TV/phones, authoritative state, reconnect/refresh, stable player IDs, private answer data; real hardware testing.
4. **Completeness — shared records and lobby.** Survey Says! lobby metrics, per-game crowns and tie policy, unified records, separate test from real results, game-specific stats aggregation.
5. **Presenter and content QA.** Test actual audio, subtitle/animation timing, complete scenario commentary, clarify draw and captain inactivity if needed, review production question banks privately.
6. **Final release verification.** Full viewport matrix, device and all-game regression, private production content, remove test controls. Record user approval.

No gameplay changes were made by this audit. Proposed screen dimensions are now part of the shared standard. Preserve the approved Survey Says! rules unless a defect or an explicitly agreed decision requires a change.


## Remediation update — v0.21.0 (following v1.2 content standard)

Applied to both main and multiplayer-lan, preserving approved gameplay and other games' mechanics.

- TV uses a measured, fitted landscape reference stage with safe inset; phone controls are compact and long public steal lists rotate in four-suggestion pages. Production LAN TV omits controller/roster chrome. Remaining physical readability, keyboard and audio checks are required.
- Enforce deadlines on buzzer, guesses, suggestions, retractions, final steal locks and review approvals; finale captain gets 30 seconds, then the initial two highest scorers qualify. Main game ties remain a draw; crown retains the last outright winners. No tiebreaker added.
- Added game-specific lobby counts, leader and correct-answer stats; LAN uses shared history. Demo and full-pack results are tagged separately and displayed separately in LAN Glory. Name-based legacy identity and lack of secure account-level cross-device profile identity remain platform limitations.
- Corrected advertised 2–8 players; finale matching now uses conservative one-character typo tolerance as in main rounds; improved steal timeout and music ducking.
- Private content generated separately (not in public Git): Everyday 80 main + 80 finale, Christmas 20 + 20, Mixed 100 + 100. Six main/five finale demo fixtures remain. 200 unique IDs/prompts, 1,204 canonical answers, 256 extra normalised aliases; main boards 5, 6 or 8 answers. Structural validations passed; fictional survey values, editorial/answer coverage still require review. LAN private pack loader and persisted non-repeat rotation reserve questions at match start; private JSON and usage file excluded from Git. File is delivered separately to user, never exposed as static asset. Local file access is not encryption.
- Main and LAN inline JS regression: each 1,200 mixed plus 60 paced bot matches, 337,137 main-game assertions, zero failures. Eleven additional assertions verified deadlines, captain fallback, typo matching and suggestion pages.
- LAN CI [run 47585756248](https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/47585756248): all 12 server tests and two browser tests passed, including private synthetic pack rotation/privacy, 2/4/6/8 controllers, reconnect, shared history, lobby, face-off, board and worst-case 8-player lobby/guide/10-answer board/28 suggestions/finale/awards, and 360×640 / 390×844 / 430×932 answer controls. Actual independent browser contexts and server HTTP tests, not home-device evidence. A subsequent record-mode separation patch was syntax checked; its latest CI run is [47585886101](https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/47585886101), queued at audit time.
- For the physical test use [LAN-TESTING.md](https://github.com/philiphughes86-del/Park-Ave-Play-Box/blob/multiplayer-lan/LAN-TESTING.md), not the public GitHub Pages demo. Use PC as TV and phone as host/contestant, same Wi-Fi, demo pack, bots. No production spoilers.

**Remaining release work:** physical PC/phone/55-inch TV verification, actual speech and music timing, full pack editorial QA, secure long-lived identity/private deployment and production developer-control removal. This is a LAN test build, not final release. No other game's feature sign-off has been changed.
