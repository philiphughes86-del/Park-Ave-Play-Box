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


## Voice Engine 2.0 / Game Build Standard v1.9 audit — 6 December 2026

**Audited build:** LAN v0.21.2, dialogue manifest v2.0, commit [74d82e6](https://github.com/philiphughes86-del/Park-Ave-Play-Box/commit/74d82e63e45038b34a809280bed212d94860b204). Standard: main GAME-BUILD-STANDARD.md v1.9 (blob 86bfa686a9952e9444ab6d772d7e57d1f839b215). The original approved LAN visual design is retained. Prototype 2 is not merged. No private voice files, family records or production questions were read or published.

### Changes applied

- Extended the existing `dialogue/fortunes.js` manifest to 241 fixed cue entries (158 slot 1, 83 slot 2), 12 documented dynamic templates and 14 curated exchanges (12 three-turn, 2 two-turn). Counts are authored script entries, not unique generated recordings; known question, answer and score clips are additional. The dynamic templates document runtime fields/fallbacks; the runtime currently assembles corresponding lines at event sites rather than using a generic template interpreter.
- Jerry leads questions, reveals, contestant instructions and mystery prizes. Janine handles scores/stakes, encouragement, prize values, award commentary and selected finale milestones. Named opening and team introductions, optional two-/three-turn exchanges, first-round-type instructions, exact questions, contextual score and bonus reactions, and closing cues are wired. Slots follow locally published assignments; single-host mode omits optional co-host exchanges and uses the primary for essential scoring lines.
- Banter is selected as a complete exchange only when all its assigned clips are available. Maximum four per match, ordinarily one per round, no repeat of a scene. Active answer timers are not used for banter. Fixed cues and known questions do not queue synthesis on playback. Optional live input preparation uses the existing local-admin setting; otherwise ready exact clips, compatible cached fallback or exact-text emergency fallback is used.
- Question narration disables generic fallback even when a suspense sound plays. Existing prize scripts retained. Known question/answer/point text is available to the local voice-bank generator. Exact dynamic numeric updates may still require a cached personalised clip or fallback; visible game score remains authoritative.
- No change to approved scoring, rewards, eligibility, main-round timers, private content or networking protocol. No change to shared voice assignment/publication files. New manifest makes the previously published fingerprint stale until missing clips are generated and the pack is saved to game on the PC; unchanged text/profile cache keys remain reusable.

### Standard v1.9 assessment

| Requirement | Current status | Evidence / remaining action |
|---|---|---|
| Identity, slogan, category, colour and visual style | Approved / retained | Existing Survey Says! LAN styling, blue/gold, Blue/Red teams; Prototype 2 declined. |
| 2–8 contestants, settings, timers and gameplay | Automated pass | 1,260 stress matches plus LAN suite; existing draw, steal captain, prize and Big Money rules preserved. |
| Fictional cash, prizes, stats and crowns | Implemented / automated pass with shared caveat | Local LAN history and separate demo/full results, prior winner lookup; name-based legacy aggregation and secure persistent family identity still require shared platform sign-off. |
| Presenter, opening, contextual dialogue, Voice 1/2 | Implemented / automated pass | Manifest v2.0, named opening, dual/single host integration test, speaker slots, question exactness, optional banter and finale milestones. User-selected voice IDs, final script audio readiness and audition count are not known remotely. |
| Voice Builder / offline bank | Platform automated pass; production bank not verified | Existing local admin, generation, save-to-game and offline cache tests passed. Generate missing Survey Says! clips on PC, audition both voices, publish; verify exact or same-presenter fallback, no model required to play prepared clips, audio duration and first-word audibility. Emergency browser speech may not reproduce the assigned character. Full offline scenario audit still needed; some rare/dynamic lines are exact-text emergency fallbacks rather than ready scripted clips. |
| Theme tune, sound effects, subtitles | Implemented / physical verification pending | Existing audio and captions retained; active speaker name displayed in presenter caption. Check audio mix, subtitle alignment, clip-to-clip timing, host-directed advancement and interruptions, including fast/unpaced mode and human-presenter mode. |
| How to Play | Implemented / browser verified | Shared TV guide and host controls; original approved rules retained. |
| TV layout / phone portrait | Browser pass / physical verification pending | CI worst-case scenes and portrait controls pass. Previous matrix includes 1280×720, 2560×1440, 3840×2160 and phone 360×640, 390×844, 430×932; verify 55-inch viewing distance, browser chrome, keyboard and full-screen toggle on target devices. |
| Shared multiplayer experience | Implemented in part / automated and limited physical evidence | User previously reported LAN working; not a sign-off of this commit. Host-wait status, ambient animation, team/action metadata, haptics controls, reconnect, QR and role permissions implemented; host wait/action-window tests pass. Verify actual fullscreen, wake-lock preference/unsupported HTTP, haptic one-shot and sleep/wake on real devices. |
| Avatar reactions | Partial | Existing main-game/lobby reactions work. Non-finalists can react in Big Money but original LAN TV does not render their avatars; prior feedback remains unresolved. This was present in rejected Prototype 2 but not brought across with dialogue work. |
| Demo/full question content | Prior structural validation; actual installed inventory not verified | Demo: six main/five finale fixtures. Previously delivered private Everyday 80+80, Christmas 20+20, total 100 main/100 finale; about 20 standard mixed games before initial rotation exhausted. Private pack remains local, not present in public repository; editorial review and local installation/Voice Builder count verification pending. No spoilers. |
| Real multiplayer and private content | Automated pass / physical acceptance partial | LAN tests cover distinct 2/4/6/8 controllers, roles, refresh/reconnect, private Big Money answers and synthetic private pack rotation. Actual home LAN connectivity previously reported working. Repeat current-build PC/TV and multiple phone acceptance, including internet-off operation. |
| All-game regression / deployment | Partial / shared release blocker | Survey stress and shared LAN/Voice Studio/browser workflow passed. No independent full simulation of every other game was run in this pass. One-click Windows distribution, production developer-control removal, private backup/restore and clean laptop rehearsal remain platform release work. |

### Test evidence

- Latest source regression: 1,200 deterministic main-game matches plus 60 paced automated bot matches, 5,994 mixed-suite rounds, 337,137 assertions, zero failures. This suite disables Big Money; the new end-to-end dialogue test and existing LAN Big Money test cover finale paths separately.
- [LAN CI run 47655589083](https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/47655589083): **29/29** Node tests (LAN, shared experience, Voice Studio), **3/3** browser tests, zero failures. New dual-host test drives a four-contestant paced match from named opening through a full £1,500 Big Money result, validates alternating opening exchange, resolved names, no fixed runtime synthesis, scoreboard slot 2, exact question requests with no generic fallback, and private audio queue. New single-host test confirms no optional Voice 2 dialogue. Voice test doubles do not constitute real neural audio audition.
- Initial integration workflow [47655234458](https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/47655234458) also passed 27 Node and three browser tests. Latest commit supersedes it.

### Next acceptance pass

1. Update LAN build while preserving private-voices, local questions, pack usage and history. In local Voice Studio select Survey Says!, set Jerry/Janine as Voice 1/2, generate missing clips, audition and explicitly Save to game. Record actual voice IDs, assigned names, ready/total counts and selected pack content counts.
2. Demo game on PC/TV plus phone(s): named welcome, at least one three-turn exchange, first Double Up, score change, duplicate/timeout, steal, prize if awarded, Big Money question/reveal timing, immediate fifth-star milestone, closing. Check speaker subtitles and music ducking. Test a second match and single-host assignment; ensure fixed bank reuses audio. Rehearse offline, with generation model stopped.
3. Resolve Big Money spectator reaction visibility in retained layout; finish physical screen/wake/haptics/fullscreen/reconnect checks; complete editorial content and production packaging/privacy work.

**Gate:** Approved core gameplay remains feature complete. Dialogue integration and latest automated workflow pass, but production presenter bank/physical audio and current-build physical acceptance are not signed off. Not release ready under v1.9. Do not interpret a green workflow as completion of every release requirement.

## Pre-show loading update — standard v2.0

LAN commit [71e6b49](https://github.com/philiphughes86-del/Park-Ave-Play-Box/commit/71e6b49f6c4a1ef802e966f0eb7cd0206dee28ca). Existing Survey Says visual identity and gameplay retained. With an explicitly assigned automatic presenter, a pre-show branded loading stage prepares team introductions, named turn/captain prompts and standalone player names for the assigned speaker slots using local private cache. Actual ready/total and unavailable counts, no live gameplay timer, host-only continue, automatic 30-second cap and queued-job cancellation; cached audio remains usable offline. Voice-off/human/unassigned presenter bypasses synthesis and keeps existing ready screen. Existing host Start Show remains. Standalone names are cached for future reuse; currently the prepared named phrases/team introductions are directly used. Initial test caught a loading render error and outdated Cards voice-manifest expectation; both corrected. Regression: 1,260 simulated matches, 337,137 assertions, no failures. New targeted Node tests cover gate/skip, automatic completion, timeout, slot deduplication and offline cache. Node tests passed; browser rerun pending at audit time. [Workflow](https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/47660091229). Physical cold-cache generation latency, exact audio delivery, loading-screen fit on actual TV/phones and fallback rehearsal remain unverified. The 30-second budget is a provisional default, not a measured synthesis duration.

## Loading presentation refinement — v2.1

User preference: loading is part of the show, hiding presenter preparation. LAN commit 55b8a3e7f90097ff616ec18d26d16764a308f697 adds twelve rotating Survey Says messages (1.8-second cadence), retains the logo and animated lights, removes technical clip counts, progress bar, fallback warning and preparation details from normal LAN snapshots/UI. Real readiness continues to gate the same bounded preparation stage; no change to timing, cache or game rules. Host-only continue is now labelled Continue to the show. Local diagnostics remain separate from family gameplay. Updated shared standard and skill accordingly. Automated test now asserts no technical text in all three device views. Physical appearance and generation latency remain to verify.

## Live playtest polish — 6 December 2026

LAN commit [bf026e0](https://github.com/philiphughes86-del/Park-Ave-Play-Box/commit/bf026e04c6036a41610dcfcf99ed133abc5e6a57). User playtest feedback applied to original visual design: 12-second name-preparation cap (previously 30), 1.2-second minimum, production automatic start after loading, only prepare currently useful full lines, centred teams, in-stage pulsing host wait, separate welcome before face-off, one submission/suspense cue, condensed correct-answer commentary, shorter presentation gaps, visible pending/last submitted answer, enlarged contestant avatars, original vector Jerry/Janine portraits and caption entrance, non-finalist reaction row in Big Money. Voice and rules preserved. Audio unlock now starts in join gesture and retries on TV gestures, sound enable remains available if browser audio is suspended, music independent of SFX and raised modestly. Actual playback not verified; browser may still require click. The 12-second limit is provisional and may produce more fallback lines on slow cold-cache hardware. 

Regression: 1,260 simulated matches, 337,137 assertions, zero failures. New auto-opening test verifies no face-off in welcome, pending submission and one suspense request plus correct/wrong sound events. Node LAN/experience/voice/launcher tests passed; browser workflow pending. The separate Windows updater self-test in [run 47679040904](https://github.com/philiphughes86-del/Park-Ave-Play-Box/actions/runs/47679040904) failed with Unsafe ZIP entry in Update Play Box.ps1. Launcher/updater files not edited in Survey Says pass; coordinate with launcher work rather than bypass archive validation. Use direct pinned ZIP if updating manually; preserve local private assets and history. Physical PC/phone screen, voice pacing, music and effects acceptance still required.
