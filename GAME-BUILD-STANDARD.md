# Park Ave Play Box — Game Build Standard v1.0

**Purpose:** Every game has its own identity and mechanics, but feels like a natural part of one family games night. This is the mandatory design, implementation and sign-off checklist for new games and the retrospective review standard for existing games. Use UK English and family-friendly content.

## 1. Design brief — before building

Complete a short per-game brief, agree the core rules, and record open decisions. Avoid guessing important mechanics.

| Area | Required specification |
|---|---|
| Identity | Unique game name, logo, short slogan, colour palette, typography/art direction and visual style. Use original assets. |
| Category | Gameshows, Board games, Card games or Social games (map to existing hub category labels); minimum, ideal and maximum contestant counts; individual/team format. Target 4–6, support 2–8 where practical. |
| Gameplay | Objective, core loop, actions and eligibility, rounds/turn order, timers, win/loss/end conditions, ties, exceptional cases and expected duration. |
| Settings | Sensible Quick Start defaults; host-adjustable duration, difficulty, team/solo and game-specific options only when useful. Respect shared accessibility/audio preferences. |
| Scoring and prizes | Explain each score/reward source, multiplier, bonus, penalty, ties, team splits and payout. Keep typical earning opportunities broadly comparable across games. All cash and prizes are fictional. Explicitly decide whether collectibles/prizes suit this game; do not force them into every title. |
| Presenter | Decide whether a presenter/narrator is appropriate. Distinguish party host (controls the room) from the in-game presenter and any player captain. Define intro, turn transitions, outcomes and context-aware commentary. |
| Screen roles | Shared TV stage vs private phone controller; what spectators see; host-only controls; what information must remain secret. |

## 2. Build the game's individual experience

- [ ] Logo and slogan appear correctly in the game library, lobby, opening and relevant game screens.
- [ ] Distinct palette and visual style applied consistently; TV layout legible from across the room and phone controls comfortable in portrait.
- [ ] Quick Start and game settings work with agreed player counts and defaults.
- [ ] Core gameplay, timers, reveals, score calculations, rewards and end-of-match behaviour implemented.
- [ ] Presenter character and pacing suit the game; voice and subtitles stay aligned, respect preferences, avoid repetitive rules and do not spoil hidden answers. Read questions/instructions before starting response timers when appropriate.
- [ ] Original theme tune and sound cues (start, input, success/failure, milestones, results as relevant); separate controls, volume balance and music ducking during speech.
- [ ] TV has clear phases, scores/status, readable instructions, appropriate animations and a satisfying results sequence.
- [ ] Individual phones show only the correct player's permitted controls and private information. Waiting, locked-in, timeout and spectator states are explicit.
- [ ] Finalise an illustrated How to Play guide **after gameplay is agreed**: short steps, animated examples where useful, TV presentation with host Back/Next/Close controls. Other devices prompt players to watch the TV. No spoilers or unnecessary internal details.

## 3. Integrate with shared Play Box systems

- [ ] Register the game in its category/library and lobby; display its logo, slogan, colour and available settings.
- [ ] Support per-game lobby voting and avatar/emote interactions; retain existing party membership and preferences when switching games; clear match-specific state appropriately.
- [ ] Crown system: previous winner(s) of the selected game, including shared/team winners if appropriate. Show only for eligible players present in the lobby; switch with selected game. Define any extra game-specific markers (e.g. Sheep) and when they clear. No prior-match gameplay advantage unless explicitly designed.
- [ ] Statistics: games played, wins/ties/losses, game-specific meaningful performance metrics, fictional cash/prizes where applicable; lobby displays appropriate game stats (e.g. games played, top player, random stat). Use stable player and game IDs, avoid duplicate records.
- [ ] Results update the shared profiles/leaderboards, with clear attribution and consistent team splitting. Development/test/abandoned matches cannot contaminate real stats.
- [ ] Return to lobby and replay work without stale timers, speech, state or inappropriate crowns/markers.
- [ ] Reuse the shared avatar, controller, lobby, networking, settings, stats and presentation components where practical; avoid game-specific forks of platform code.
- [ ] Real multiplayer: authoritative shared room/game state, separate TV and player devices, unique player identities and role permissions, server-validated actions, secret information kept private, reconnect/rejoin and late/duplicate inputs handled. Private household access; do not put production question/answer banks, family data or secrets in public source. Local simulation is not evidence of real multiplayer.

## 4. Test and sign off

Run simulations and targeted edge-case tests before requesting approval. Record build/version, scenarios, runs, assertions, failures and known limitations. Never describe simulated tests as physical-device tests.

- [ ] All supported player counts and configurations; minimum/maximum, odd team sizes, solo/team paths, uneven teams if allowed.
- [ ] Normal complete matches; all intended scoring, win/loss, bonus, reward and tie paths, including exact thresholds.
- [ ] No input, timeout, wrong/duplicate/invalid answers or actions, late input, repeated submit, inactive/non-authorised player actions.
- [ ] Phase transitions, host/captain selection (including ties), fast/slow play, skipped or cancelled stages, bot-only and mixed human/bot games.
- [ ] Presenter audit: commentary makes sense for each outcome, especially timeouts, ties, close games, impossible/achieved targets and no eligible rewards; no premature reveals.
- [ ] Multi-device test: TV plus separate phone(s), preferably 2–8 supported clients; role separation, input synchronisation, private state, refresh/reconnect/disconnection, no double awards. Test the intended private deployment and local fallback where supported.
- [ ] Actual browser/device checks for audio/voice/subtitles, animations, layout, readable text, touch targets and responsiveness.
- [ ] Regression tests: existing games, lobby, settings, stats, crowns and avatars still work.
- [ ] Production content reviewed for correctness, variety, family suitability and accepted alternatives; test fixtures remain separate. Keep unseen questions/answers private for contestants.
- [ ] Remove or disable development/admin shortcuts and simulated controls in the family-facing release; test builds remain available separately.

### Status gates

1. **Concept agreed** — identity, rules, scoring, settings and role design agreed.
2. **Playable prototype** — core loop and outcomes work in local simulation; iterate with Phil.
3. **Feature complete** — mechanics, presentation, How to Play, shared integration and gameplay sign-off complete; freeze features unless a genuine issue is found. Record any pending platform/release work explicitly.
4. **Release ready** — production content, scenario and commentary audit, real multi-device testing, regression and private deployment complete, development controls excluded; user approval recorded.

Feature completeness is not the same as release readiness. If a shared platform capability is not yet available, mark it as pending rather than claiming it is complete. Not-applicable items must have a reason. A new game a day is an aspiration for playable prototypes, not a requirement to rush sign-off.

## 5. Per-game build record (copy for each title)

- Name / category / logo / slogan / palette / visual direction:
- Player counts / format / approximate duration:
- Objective / phases / controls / timers / tie rules:
- Defaults / game settings:
- Scoring / fictional cash / prizes / shared reward policy:
- Presenter / voice / subtitles / audio cues / theme:
- TV and phone screen states:
- How to Play steps:
- Lobby integration / crowns / special markers / stats / avatar interactions:
- Test plan / simulation evidence / physical-device evidence:
- Content readiness / multiplayer readiness / release restrictions:
- Status / version / approved decisions / remaining issues / approval date:

Keep this standard updated as shared systems evolve; do not silently change approved mechanics in existing games when applying it.
