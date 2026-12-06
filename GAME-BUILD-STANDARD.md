# Park Ave Play Box — Game Build Standard v1.2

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

## 2A. Screen design contract — mandatory for every game

### Shared TV / laptop output

- Landscape only, 16:9. Use a responsive 1920 × 1080 reference canvas; validate 1280 × 720, 1920 × 1080, 2560 × 1440 (QHD laptop), 3840 × 2160 (4K TV). Also test browser-window heights such as 1280 × 650 and OS display scaling/zoom; measure the actual CSS viewport, not just physical panel resolution.
- Intended deployment: laptop connected to a 55-inch 4K TV. Full-screen TV mode, independently of host and player devices.
- No vertical or horizontal scrolling, including lobby, guide, setup/intro, every gameplay phase, overlay, timer, voting, results, awards and returning to lobby. Hidden scrollbars or overflow clipping do not count as a pass. Non-16:9 landscape viewports may letterbox or use responsive layout; never crop essential content.
- Use a roughly 3% safe inset on each edge, consistent spacing, readable typography from sofa distance (reference target 28–32 CSS px for important text at 1920 × 1080, 22–24 for secondary labels where practical), and restrained animations. Keep active question, scores, time, phase, status and relevant subtitles visible together.
- Use a bounded stage, flexible grid/flex tracks, proportional spacing and phase-specific layouts. Paginate or rotate large lists/awards/long suggestions and use host-driven reveal steps rather than shrink text indefinitely or scroll. Essential information must be accessible in the phase where it is needed; no silent truncation. Test longest strings, maximum players, maximum board sizes, all overlays, and all-revealed results. No persistent app chrome, phone input controls or developer tools in production TV view.
- Acceptance: document and stage scroll extents do not exceed their viewports (allow 1 CSS px rounding); independently check essential element bounding boxes and text clipping, including nested containers, overlays and animated states. Screenshots/actual browser measurements at the listed viewports plus real TV viewing-distance check. Do not label a source inspection as a visual test.

### Individual phones / party host

- Portrait-first, responsive CSS viewport. Reference 390 × 844; test compact 360 × 640 and large 430 × 932, and available height when browser chrome or software keyboard is visible. Respect dynamic viewport units and safe-area insets.
- Scrolling allowed for long settings/history/help and exceptional content; aim for zero scrolling for normal active turns. Keep question, countdown, essential actions, input and confirmation accessible. Avoid horizontal scrolling; do not hide primary actions below reactions/history. Use collapsible or paginated secondary content as needed.
- Aim for at least 44 × 44 CSS px touch targets for interactive controls; comfortable text, visible focus, adequate contrast and clear disabled/locked states. Test real touch and keyboard interactions and zoom.
- Host phone has room controls and guide navigation; player phone has only relevant player controls and permitted private state. TV must not depend on the host's phone viewport or mirror its scroll position.
- Keep game-specific art and layouts, but reuse the shared TV stage and phone layout contract. Document any layout exceptions and verify them before release.

## 2B. Content size and replayability contract — where applicable

Every content-driven game must explicitly define two separate content inventories before sign-off.

| Inventory | Purpose and acceptance |
|---|---|
| Demo/test content | Small, repeatable fixtures covering normal and edge cases, usable for simulations and playtests. Deliberate repetition is acceptable. Label as demo; do not consume private production questions or mix demo results with production records. |
| Full game content | A separate, sufficient library of original, reviewed content for repeated family games. Record actual counts by pack and content type, target counts, questions/cards/boards consumed per match, estimated distinct full matches before repetition, and how draws rotate. Do not claim a pack is ready from a target count alone. |
| Validation | Check IDs, duplicate/near-duplicate prompts, answer aliases, scoring totals and ambiguity, difficulty, age suitability, UK language, content-specific balance and longest text layout. Test using synthetic fixtures; report remaining editorial QA. |
| Privacy | Keep unseen questions/answers or private decks in a local/server-only store, excluded from Git/public assets/client payloads. Deliver private files without spoilers; show counts and pack names only. Demo fixtures may live in public testing source. Never expose production content to a contestant by default. |

Choose a suitable full-content size based on expected consumption and replay frequency (rather than forcing one count on all genres). For Survey Says!, the initial target is at least 100 main questions and 100 Big Money questions across packs, with the six main/five Big Money fixtures retained for testing. A standard 5-round game with a five-question finale consumes five of each; an extended game consumes seven main questions (eight with optional duel). A specialist seasonal pack may be smaller; disclose its shorter repeat-free lifespan. Record how many questions a match can consume even when abandoned. Use a persisted non-repeat rotation where practical. If a game has no authored consumable content, mark this section not applicable with reason.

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
- [ ] Actual browser/device checks for audio/voice/subtitles, animations, layout, readable text, touch targets and responsiveness; pass the screen design contract in section 2A at each required size and phase.
- [ ] Regression tests: existing games, lobby, settings, stats, crowns and avatars still work.
- [ ] Production content reviewed for correctness, variety, family suitability and accepted alternatives; test fixtures remain separate. Pass the content size and replayability contract in section 2B where applicable. Keep unseen questions/answers private for contestants.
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
- TV and phone screen states / layout matrix / no-scroll and clipping evidence:
- How to Play steps:
- Lobby integration / crowns / special markers / stats / avatar interactions:
- Test plan / simulation evidence / physical-device evidence:
- Demo and full content counts by pack / consumption per match / repeat-free match capacity / validation / privacy:
- Content readiness / multiplayer readiness / release restrictions:
- Status / version / approved decisions / remaining issues / approval date:

Keep this standard updated as shared systems evolve; do not silently change approved mechanics in existing games when applying it.
