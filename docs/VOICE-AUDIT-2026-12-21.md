# Presenter voice follow-up — 21 December 2026

Approved after the nine-game presenter audit. Base LAN head: 7b1bec7c52d4e03e5f6b156bd65f069598621aff (Park Golf 0.3.0 ball locker). Only Clive, Sheila and Nova are in scope.

| Title | Release | Manifest | Previous game lines | New fixed lines | Current game + lobby entries |
|---|---|---|---:|---:|---:|
| Park Golf | 0.3.1 | 0.2 | 38 | 90 | 128 + 6 = 134 |
| Lost in Translation | 0.3.3 | 3.2 | 96 | 23 | 119 + 5 = 124 |
| Vault Heist | 0.4.2 | 0.5 | 87 | 13 | 100 + 6 = 106 |

126 new fixed cues; three existing texts corrected (Golf turn and final-hole prompts, Vault welcome-v2). Existing IDs, presenter assignments and unchanged recordings retained. Lost's known private answer clips and all six other games' scripts are unchanged. Counts exclude private authored content and dynamically generated names/answers. Generate only missing/changed clips in each game's Voice Studio, audition and Save to game. No audio files in Git.

## Game-specific evidence

- **Park Golf:** theme hole arrivals; first/occasional turn/aim and neutral launch rotation; rare ace/eagle/par/bogey/hazard/penalty protection/single collision/box and pickup responses; tie, early stop or full finish and genuinely earned trail reward reactions. Resolve one prioritised public outcome only after replay end. Routine commentary does not interrupt recent result narration or extend action deadlines. Pause defers pending narration; no playback replays on repeated state reads. Commentary distinguishes actual protection and eagle scores; the ball locker, stroke cap, prize maths, powers and rules remain unchanged. Removed unreachable legacy mid-round trail pickup branch (trails now earned at match end). Count every newly collected box for commentary, including cash boxes. Automated: real LAN adapter simulations for 6/9/18 hole lengths, 10/20/30 second aim, Turns and Together; scripted genuine physical-engine ace, eagle, protected/unprotected water, single collision, pause, missing clip, voice off, tie, early stop, trail reward.
- **Lost in Translation:** rotate openings and ready/reader/mic prompts through existing phase-aware selection (previously fixed IDs); additional hints, passes, unsolved and early-stop reactions. Fixed narrator never reads hidden clues; exact prepared revealed answers or existing context-correct fallbacks remain. Active input/timers unchanged. Tested opening/reader/handover/hint rotation in successive matches; existing exact-answer, prepared fallback, privacy, rapid input and pause checks retained.
- **Vault Heist:** existing room-scoped rotation and prioritised/rate-limited progress retained. Added crew and briefing variants, start, milestone, strike, terminal and results lines; corrected outdated job-card wording. Tested actual crew/briefing/start/early finish/results flow across matches, countdown and timer invariants. Existing engine verification and private clue checks retained.

Local targeted result: **56/56 passed**, using the pulled LAN sources plus the existing test-fixture dependencies, including the actual index.html for the palette test. Command: `node --test tests/presenter-voice.test.js games/golf/golf.test.cjs games/lost-in-translation/lost.test.cjs games/vault/vault.test.cjs`. No gameplay rules/save schema changes (all three save:0). Full GitHub Actions and actual TV/phone playback, voice quality and subtitle synchrony are unverified pending CI and physical audition. No production question/answer data accessed.
