# Park Ave Play Box — Game Build Standard v2.2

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
| Presenter | Decide whether a presenter/narrator is appropriate. Distinguish party host (controls the room) from the in-game presenter and any player captain. Define the named presenter persona, signature opening self-introduction, game-title delivery, player/team introductions where applicable, turn transitions, outcomes and context-aware commentary. |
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

## 2C. Shared multiplayer experience contract — mandatory for every applicable game

- **Player/team identity:** use the same authoritative assigned team or individual-player colour on the TV, phone controller, scoreboards and results; make the local identity and team visibly clear. Use consistent accents on relevant buttons and turn states without overriding semantic success/error colours; never rely on colour alone. Do not reveal secret teams, roles or hidden information.
- **Keep screen awake:** expose a per-device, clearly labelled keep-awake/battery-saving setting, defaulting to on during active play where supported. Save that device's preference; release the wake lock when disabled or no longer needed and reacquire it when the page becomes visible if appropriate. Show when the browser cannot provide it (ordinary HTTP LAN phone URLs may be unsupported; secure context/browser permissions may be needed). Turning the setting off must not voluntarily leave the room or clear the player's identity. Device sleep may suspend network activity; reconnect and restore the same player/team/current permitted controls on wake without duplicate players or actions. Do not promise uninterrupted sockets while the OS sleeps or use deceptive media workarounds.
- **Full screen:** provide an explicit TV full-screen/exit-full-screen control (with keyboard/browser fallback, e.g. F11); optionally expose a compact phone full-screen control where supported. Keep controls accessible and unobtrusive, honour browser/user gesture requirements, and preserve safe areas and responsive layout on entering/exiting full screen.
- **Shared stage status:** where host input is required to progress, TV shows the shared, discreet, legible **Waiting for Host** label in the top right inside the safe inset until the authoritative phase changes. Host sees the matching actionable control; other devices show appropriate waiting states. Never imply players can act if waiting for the host.
- **TV visual life:** give the shared stage a subtle, game-themed ambient animation (e.g. slow particles, swirls, soft light drift) where appropriate. It sits behind content, is not an input target, does not imply gameplay state, respects reduced motion and animation settings, and must not cause clipping, layout shifts or distracting movement. Foreground reveal animation remains game-specific.
- **Presenter opening:** every narrated game opens once per match with its named in-game presenter introducing themselves, welcoming players, announcing the game title in character and leading naturally into the first activity or team/player introduction. Give the opening a distinctive delivery (e.g. energetic gameshow announcement, deadpan comedy, suspenseful narration), with synchronized titles, music and subtitles where appropriate. Keep the displayed/spoken presenter identity consistent with the selected voice profile. A phone reconnect, redraw or new round must not replay the full opening. Finish the intro or apply a bounded skip/fallback before active response timers begin; never disclose secret identities or answers. If a game intentionally has no narrator, document why this requirement is not applicable.
- **Presenter quality:** when narration is used, assign each game a default named voice identity and distinctive delivery style; a recurring presenter may deliberately host several games (Jerry is the legacy Gameshows default; explicit per-game assignments take precedence), selected from the shared voice catalogue (Chatterbox custom profiles, Kokoro built-in voices or another supported local engine). Record the stable voice ID, speed and personality in the game brief; allow only the local administrator to audition and change the game-specific assignment. Choose a natural, intelligible English-speaking voice (UK English preferred where appropriate) suited to the game's character. Expressive local engines such as Chatterbox Turbo or Nano may be evaluated alongside Kokoro; use only voice references/assets for which the necessary permissions are established. A model's open-source licence does not by itself grant rights to third-party voices or demo audio. Benchmark on the intended laptop before adopting an additional engine; keep a verified fallback. Provide a voice preview and independent speech/music/effects settings. Prefer optional local neural TTS for private household use; cache reusable lines where practical and retain a browser-voice or subtitle-only fallback. Fixed cues and live names/answers must be handled without revealing private inputs. Narration completion or a bounded fallback controls transitions; no stuck game if audio fails. Any cloud TTS is opt-in, with cost, data and connectivity implications explained before enabling; no secrets or private production questions transmitted by default. Verify audio on the designated TV/host output, not duplicate playback on every phone.
- **Turn alerts and haptics:** when a real player first becomes eligible for a new turn, buzzer, answer, vote, captain decision or other required action, alert that player's phone with a brief vibration (default on, device-local opt-out) and an unmistakable visual state such as Your turn or Your vote. Use an authoritative per-player action-window identity to trigger once per opportunity, not on each poll, countdown, redraw, emote or ordinary reconnect. No vibration for spectators, bots or waiting players. Respect browser support, user activation and visibility; unsupported devices (including ordinary iOS Safari vibration) retain the visual alert. Do not promise haptics while the phone is asleep. Verify on actual devices, with no effect on game eligibility or timing.
- **Voice Studio:** provide a local host-PC-only admin interface to import authorised reference WAV or MP3 files, name and audition reusable presenter profiles, and assign them to individual games. Jerry may be the legacy Gameshows default, superseded by explicit per-game Voice 1 / Voice 2 assignments; custom audio stays private and excluded from public Git. Keep Kokoro and browser speech as tested fallbacks if Chatterbox is absent or exceeds the live generation budget. Keep custom profiles and category assignments across restarts and updates; record actual generation latency and voice consistency before release.
- **Solo physical testing:** authorised host can add/remove clearly labelled simulated players in development/test lobbies before launch, within the game's player limits, while real phones retain their own player controls. Test mixed human/bot play; bots and developer shortcuts are not silently enabled in a family-facing release.

### Voice Engine 2.0 — per-game dialogue contract (mandatory for new games)

- **Development workflow:** design the game, import/preview an authorised WAV or MP3 presenter reference in local Voice Builder, save that game's assignments, author its dialogue manifest, generate **only that game's** scripted voice pack, audition and regenerate clips as required, then test gameplay. Do not build a global pack across unrelated games. Voice references, generated audio and family inputs are private local assets excluded from Git.
- **Presenter slots:** exactly one required Voice 1 and an optional Voice 2; never more than two. Use persistent game-scoped assignments, stable presenter IDs and saved display names (or an explicit in-script character name). The optional co-host can announce scores, explain rules, or have authored back-and-forth exchanges. No voice 2 lines if unassigned. Do not impose a shared category voice on an explicitly assigned game. Reuse voices only when deliberately selected; do not require the full planned game catalogue to have voices in advance.
- **Dialogue manifest:** every game owns a versioned script under `dialogue/<gameId>.js` (or equivalent shared manifest registry), with a stable cue ID, speaker slot (1 or 2), exact subtitle/spoken text, scene/trigger context, optional name tokens, and ordered, context-appropriate same-speaker fallback cue IDs for dynamic lines. Example: `{id:'answer-suspense',slot:1,text:'Let us see if that answer is on the board.'}`. Record deliberate pacing, pauses, sound effects and co-host transitions in game logic. Distinguish fixed dialogue, known content (questions/answers), and runtime player names/inputs. Maintain enough variants to avoid repetitive reactions and audit all outcome paths. Name tokens such as `{{voice1}}` and `{{voice2}}` resolve against saved assignments before generation. Keep script content and personality in the individual game build, not the shared platform.
- **Permanent bank:** store only selected game's generated clips under its stable game ID, presenter ID/slot, exact resolved text and generation version; retain across restarts/upgrades, reuse unchanged clips, show ready/missing/failed counts and allow per-clip audition/regeneration and resumable generation. Assignments and voice content must not overwrite other games. New games must register their manifest before generation. Do not treat an incomplete or unauditioned bank as production-ready.
- **Runtime:** preload predictable questions, answers, introductions and names in the lobby/intro; queue unexpected dialogue on the server as soon as input is validated, never expose unrevealed content to clients. Choose ready exact/personalised audio first, otherwise a pre-generated generic line from the same presenter that preserves meaning and outcome (e.g. “Let us see if that answer is on the board.”). Select audio and exact subtitle atomically and freeze the decision; never play late results, switch voice halfway, overlap narration, or wait indefinitely for synthesis. Emergency fallback only if no matching clip is ready: same exact text via verified local/browser fallback or subtitle-only. Audio and subtitle must correspond, not speak a different line. Use actual clip duration/playback completion plus bounded failure recovery before enabling timed actions. Include configurable lead-in/validated audio-output wake-up, and test first-word audibility. Queue and cancel generation safely; do not let obsolete jobs delay time-critical ones.
- **Acceptance:** demonstrate single/dual host assignment persistence, isolated pack generation, missing/stale clip regeneration, ready and deliberately delayed dynamic input, same-presenter fallback with matching subtitles, no secret audio access, no late/overlapping narration, correct timed actions, reconnect/replay, offline operation and actual TV output. Document platform support gaps rather than marking unsupported paths complete. Record the chosen presenters, script version, generated/approved counts and physical sign-off in each game's build record.

### Voice Builder publication and offline playback (v1.9)

- Local Voice Studio has two sections: Presenter Library (private sample folder, authorised WAV/MP3 import, consistent benchmark, audition, rename/remove) and Game Voice Packs (select title, draft mandatory Voice 1 and optional Voice 2, checklist, build, audition and Save to game).
- Generate missing dialogue for **both** assigned slots in the same job, with separate slot totals and current clip/slot progress. Never generate every line in every available voice: speaker slots determine the asset owner. Include known game content as well as dialogue manifest entries; changed text or assignments show missing clips. Keep the existing published game assignment until the new complete pack is explicitly published. Existing banks survive restarts, application upgrades and changes to other games.
- Presenter choices are developer/local-admin-only, not a family lobby or phone control. Retire category-wide assignment UI; preserve legacy settings for older builds only. Scripts remain game-owned and may refer to either speaker by saved name. Never require Python, GPU or an installed TTS model merely to play existing generated audio.
- Default runtime mode is prepared audio only. Optional validated live player-input enhancement may be enabled by local admin, but fixed dialogue, questions and known content are development-time assets, not runtime generation jobs. Missing dynamic lines select an appropriate same-presenter cached alternative, otherwise a bounded exact-subtitle fallback. No generation on playback request. Release requires full dialogue coverage and offline playback audit, not merely completion of the current manifest.
- Keep original Voice Samples and private-voices (including generated banks, assignments and publication metadata) out of source control and preserve on update. Never serve unrevealed content or sample files to player devices.

### Pre-game loading and presenter name preparation (v2.1)

- Every game must define a branded loading/holding screen between lobby launch and the opening scene. Use its approved logo, palette and appropriate ambient animation; show a clear waiting state on each phone and a no-scroll landscape TV stage. Respect animation/reduced-motion settings. A game with no presenter still uses this stage for relevant setup or a brief transition.
- Once the authoritative contestant roster and game-specific presenter assignments are fixed, prepare local player-name audio and predictable personalised introductions/turn prompts for each assigned speaker who needs them. Cache by game, presenter slot/profile, exact spoken text and generation version; reuse on later matches and prepare only missing clips. Do not regenerate the full scripted bank or expose names/audio to unrelated clients. Names and generated recordings remain private local data; no cloud generation without explicit opt-in.
- Keep technical preparation backstage: the TV and phone loading screens use a game-specific bank of approximately 12 playful, rotating in-world status messages, with no voice-generation counts, percentages, technical warnings or mention of name preparation. These messages are entertainment, not claims about measured progress. Real readiness and errors remain available only through local developer/Voice Studio diagnostics. Do not display a fake numerical progress bar. No response timer, buzzer or other gameplay input may become active while loading. Automatically enter the game's opening sequence once loading completes unless an explicitly approved game rule requires a separate start. Give only the party host a way to continue without exposing preparation. Use a bounded fallback (game-specific, tune after hardware tests; Survey Says initial cap 12 seconds). Never force model installation or indefinite waiting to play an already prepared game. When voice is disabled or a human presenter is selected, skip synthesis and use only a brief loading transition or existing ready screen.
- On completion, timeout, skip or abandonment, cancel obsolete queued preparation jobs; any already-running local synthesis may finish into the private cache but must not trigger stale speech or a phase transition. Use ready exact name clips where supported, otherwise an appropriate same-presenter fallback or exact text emergency narration. Preserve the authoritative roster, roles, state and timer on refresh/reconnect.
- Acceptance: test cold/fully cached/mixed cache, one and two assigned hosts, voice off, model unavailable, failed generation, timeout and authorised skip, return to lobby and replay, no secret content in preparation requests, role permissions and actual TV/phone fit. Record real generation latency and physical playback before sign-off. Existing games are audited against this requirement; any missing loading stage is tracked rather than assumed complete.


### Pronunciation and source sample controls

- Presenter Library provides Unused / Imported / All sample filtering using source audio SHA-256, not filenames; original samples stay untouched. Legacy converted MP3 imports may lack their original fingerprint.
- Keep a private editable pronunciation dictionary with global and presenter-specific rules; specific rules take precedence. Apply whole word/phrase matching case-insensitively and recognise curly and straight apostrophes. Apply rules once, not recursively. Benchmark preview uses the draft dictionary; the default script uses expanded contractions.
- Separate the spoken synthesis input from the canonical subtitle and game logic. An individual dialogue override takes precedence over the dictionary and can be reset. Show the resolved spoken text and flag affected existing clips for regeneration. Never auto-start generation on a dictionary edit.
- Version audio by original text, resolved spoken text, voice and game. Unchanged clips keep existing keys. Keep previous published speech available while corrections are generated and auditioned; publish the pronunciation snapshot with the game. Runtime uses published rules, not unpublished edits. Regeneration of an identical spoken-text version is an explicit replacement operation. Validate pronunciation by listening; automated checks cannot establish subjective voice quality.

## 3. Integrate with shared Play Box systems

### Shared party host and desktop update contract

- LAN joining offers Player and TV display. The first real player is automatically assigned the party host by the authoritative server; displays and simulated players are never eligible. Party host is distinct from presenter, player captain and contestant status. Use the current server-assigned role on every action and render; do not assume the initial joining role remains fixed.
- Retain host authority for a 45-second reconnect grace. After departure or expiry, promote the earliest connected real player; a former host can reconnect without stealing control. The current host can pass controls to a connected player in the lobby. Match participant identities, turns and scoring must not be rebuilt on a host change. Verify role changes, host-only permissions, active-match recovery and full-capacity behaviour.
- Desktop launcher updates use the verified LAN branch, explicit user approval and an idle server with no connected devices. Never update or restart during a match or voice generation. Preserve private local assets, models, player data and logos, stage checks before applying, and retain application backups. Shared features on GitHub.io remain a separate offline prototype unless explicitly requested.


- [ ] Register the game in its category/library and lobby; display its logo, slogan, colour and available settings.
- [ ] Support per-game lobby voting and avatar/emote interactions; retain existing party membership and preferences when switching games; clear match-specific state appropriately.
- [ ] Trophy and streak system: previous eligible winner(s) of the selected game, including shared/team winners if appropriate. Place the trophy at floor level to the character's left, with the consecutive-win count in its base; reserve the right for game-specific treats or markers. Glory includes longest streak. Show only for eligible players present in the lobby; switch with selected game. Define any extra game-specific markers (e.g. Sheep) and when they clear. No prior-match gameplay advantage unless explicitly designed.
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
- [ ] Presenter audit: verify the named opening plays once per match, identifies the selected game and presenter, introduces teams/players when relevant, and hands over cleanly before active timers; commentary makes sense for each outcome, especially timeouts, ties, close games, impossible/achieved targets and no eligible rewards; no premature reveals.
- [ ] Multi-device test: TV plus separate phone(s), preferably 2–8 supported clients; role separation, input synchronisation, private state, refresh/reconnect/disconnection, no double awards. Test the intended private deployment and local fallback where supported.
- [ ] Actual browser/device checks for audio/voice/subtitles, animations, layout, readable text, touch targets and responsiveness; pass the screen design contract in section 2A at each required size and phase.
- [ ] Regression tests: existing games, lobby, settings, stats, crowns and avatars still work.
- [ ] Production content reviewed for correctness, variety, family suitability and accepted alternatives; test fixtures remain separate. Pass the content size and replayability contract in section 2B where applicable. Keep unseen questions/answers private for contestants.
- [ ] Remove or disable development/admin shortcuts and simulated controls in the family-facing release; test builds remain available separately.

### Physical multiplayer acceptance — required before release

Record the exact LAN build, TV/host configuration and actual phone/browser devices used. Do not equate CI, headless browsers or bots with real-device sign-off. Use explicit Passed / Failed / Not yet tested / Not applicable (reason) outcomes; unchecked items are not automatically failures. Test PC/TV plus a real phone as a minimum, then multiple independent human phones and the supported player-count range where practical. Simulated players supplement but do not replace physical testing. Check, as applicable:

- Connection and QR/manual joining; unique identities and correct player/team colours across TV and phones; host game selection, votes, emotes, How to Play and bot controls.
- Correct individual actions, first valid buzzer arrival, answer input, touch/keyboard, timers, bots, team-specific/secret views, host-only actions, host-wait label, scores and complete game/finale. Check haptic alerts exactly once per eligible action window, no alert for other players, opt-out, refresh/reconnect and unsupported-device visual fallback.
- TV no-scroll layout, fullscreen entry/exit, phone portrait layout, ambient/foreground motion and reduced motion, assigned presenter profile and game-specific delivery, named opening introduction and title announcement, local admin voice preview and published assignments, real presenter voice quality, subtitle synchronisation, music/effects and audio fallback.
- Device-level keep-awake toggle and unsupported-browser feedback; refresh, short Wi-Fi interruption, screen lock/wake and restoration of same identity/team/phase; no duplicate actions or awards.
- Complete match, return to lobby, shared stats, previous-winner crowns, replay and persistence across server restart.

Keep shared platform issues separate from game-specific feedback and assign ownership; do not approve a title as release ready while relevant checks remain unverified or failed.

### Christmas deployment package — shared platform release requirement

- Provide a single Windows installer or self-contained private distribution for the actual playing laptop, with a one-click Park Ave Play Box shortcut. Bundle or automatically provision compatible, tested Node.js, Python and local Kokoro runtime/model dependencies. Do not require separate development-tool installation by the family.
- The normal launch starts the local server, checks readiness and opens the TV lobby full-screen (or with a clear fullscreen control if browser restrictions require it). Display the join QR code and LAN URL. Prevent duplicate server instances; provide a clear stop/restart and useful local error messages.
- Provide a private transfer path for production question/card packs and existing Glory history. Never commit private content, family data or credentials to public source. Keep mutable records separate from replaceable application files; upgrades must preserve history and voice preferences.
- Include a concise Windows setup and troubleshooting guide: one-time installation, HDMI/TV resolution and audio, trusted private-network firewall access, joining phones, backup/restore and offline operation. No cloud voice dependency during play; initial downloads may require internet. Document the browser-voice fallback.
- Validate the distribution on the target laptop without assuming developer runtimes are already installed. Test first launch, repeat launch, shutdown, updates, voice playback, QR joining, TV presentation and several real phones. Rehearse with internet disconnected but the home LAN operating. Record exact package version and remaining blockers. A ZIP of source plus manual dependency installs does not meet the final one-click deployment gate.

### Status gates

1. **Concept agreed** — identity, rules, scoring, settings and role design agreed.
2. **Playable prototype** — core loop and outcomes work in local simulation; iterate with Phil.
3. **Feature complete** — mechanics, presentation, How to Play, shared integration and gameplay sign-off complete; freeze features unless a genuine issue is found. Record any pending platform/release work explicitly.
4. **Release ready** — production content, scenario and commentary audit, physical multiplayer acceptance (above), regression and private deployment complete (including the shared deployment package gate), development controls excluded; user approval recorded.

Feature completeness is not the same as release readiness. If a shared platform capability is not yet available, mark it as pending rather than claiming it is complete. Not-applicable items must have a reason. A new game a day is an aspiration for playable prototypes, not a requirement to rush sign-off.

## 5. Per-game build record (copy for each title)

- Name / category / logo / slogan / palette / visual direction:
- Player counts / format / approximate duration:
- Objective / phases / controls / timers / tie rules:
- Defaults / game settings:
- Scoring / fictional cash / prizes / shared reward policy:
- Presenter slots (required Voice 1 / optional Voice 2) / names and personalities / stable IDs / permissions / dialogue manifest and version / signature opening / scene cue IDs and same-speaker fallback mappings / bank counts and audition approval / private storage / subtitle and timing acceptance:
- TV and phone screen states / layout matrix / no-scroll and clipping evidence / team and player colour mapping / fullscreen and ambient motion:
- Shared experience: keep-awake and battery-saving behaviour / waiting-for-host / turn alert and haptic support / presenter quality and fallback:
- How to Play steps:
- Lobby integration / crowns / special markers / stats / avatar interactions:
- Test plan / simulation evidence / physical-device evidence (build, devices, passed/failed/not yet tested/not applicable, shared vs game-specific issues):
- Demo and full content counts by pack / consumption per match / repeat-free match capacity / validation / privacy:
- Content readiness / multiplayer readiness / release restrictions:
- Status / version / approved decisions / remaining issues / approval date:

Keep this standard updated as shared systems evolve; do not silently change approved mechanics in existing games when applying it.

## 6. Shared typography (v0.21.6)

- Use the bundled Inter variable font for interface text in both LAN and browser builds. Game logo artwork, decorative lettering and avatar artwork are independent.
- Use the semantic font-size and weight variables in `assets/typography.css`; do not introduce arbitrary sizes for new UI components. The phone scale covers compact metadata (10–12px), labels (13px), body and controls (15–16px), headings (20px), questions (22px) and display titles (32px). The TV scale covers metadata (12–18px), body/player names (22px), headings (24px), answers (26px), questions (36px) and display titles (48px). Existing game-specific exceptions must be checked for fit and accessibility during each game's polish pass.
- Keep labels consistent in weight, use sentence case for readable body text, and retain uppercase for short badges and section markers. Test long names and questions at phone and TV sizes, with no clipping or unnecessary scrolling.
- Self-host the font so LAN play does not need an internet connection. Preserve the SIL Open Font License included with the asset. Keep typography changes in the shared stylesheet so both deployment modes stay aligned.

### Maintenance and game save-state contract

- Each game declares independent release, rules and save-schema versions in the shared save registry. Only compatible checkpoints may resume; rules or schema changes require explicit migration and historical fixture tests. Conservative source fingerprints reject changed rules adapters until audited. Cosmetic assets/CSS may change independently.
- All LAN games provide private authoritative capture/restore adapters. Never serialise private hands, answers or dice into client-visible state. Keep committed randomness, roster IDs, scores, pending effects and remaining timers, with no repeated awards. Do not serialise functions or replay an uncommitted action. Unsupported transitional phases, incompatible saves or failed restore return the entire party to the lobby with a clear explanation. Preserve the rejected save privately for investigation.
- Development mode can explicitly update mid-game; Games Night blocks active-match updates. Neither mode interrupts voice generation. Automated compatibility tests must cover stable phases and incompatible fallback; live device tests are required before release. Continuous crash recovery and multiple suspended games are separate future features.


### Shared player console standard
Use the existing LAN lobby phone shell as the visual baseline: edge-to-edge Bloobie-tinted gradient, consistent top fullscreen and party controls, identity/avatar and game logo, raised tactile controls, game-specific content. Party management must have a close/return action without leaving or disconnecting. Keep TV and player roles separate; Dual View stays disabled until independent pointer/fullscreen regression coverage passes. Prefer fitting portrait screens and only allow internal scrolling when controls cannot safely fit.


### Swipe-card controller and Survey Says optional music
Reuse the lobby's central card and arrow button styling for setup and settings. Four edge arrows and card swipes navigate the TV; only the current setting/value is shown on the phone. Keep hidden backing fields for persistence, not as a visible form. Prefer a single reusable controller and safe portrait sizing.

For Survey Says, copy a chosen loop into the installation root as `assets/music/survey-says-gameplay.ogg`, `.mp3` or `.wav` (keep the actual extension). Only one file is needed. The LAN server serves that fixed optional name, with built-in synthesized fallback if absent. The external track loops on the audible display, stops when paused or leaving gameplay, and ducks during presenter scenes. Credit for the CC0 GameLoops collection: Pudgyplatypus, https://opengameart.org/content/royalty-free-game-music-loops . Original round artwork, if available, goes in `assets/presenters/is-it-there.png`, `double-up.png`, `golden-five.png`; the header and round splash share those paths and have text artwork fallback.

Golden Five uses a separate optional `assets/music/survey-says-finale.wav` (or `.ogg` / `.mp3`) loop. If absent, reuse the gameplay loop when available, otherwise the built-in music. Both tracks retain pause and commentary volume handling.

### Approved Survey Says soundtrack (release candidate)
Optional local files in assets/music: playbox-lobby (TV Show Intro, STAROSTIN, Pixabay); survey-says-theme (Happy Happy Game Show, Kevin MacLeod, Incompetech); survey-says-gameplay and survey-says-finale (Chillstep 1/2, Pudgyplatypus, CC0 GameLoops). gameshow-intro (The Game Show Intro, moodmode, Pixabay) is reserved for future games. Keep original downloaded formats (.ogg/.mp3/.wav). Pixabay tracks are household-local, not distributed as standalone assets. Verify and retain applicable licence attribution for any redistributed audio; no recordings bundled by this change. Common lobby playback on designated audible device; narration ducks music; external tracks optional. Do not expose family records or generated voices.

### Speech normalisation (Voice Studio 1.0.3)
Keep canonical display text and cue IDs unchanged. Draft speech simplifies repeated punctuation, ellipses and explicitly listed exaggerated spellings; normal grammar and arbitrary names remain intact. Apply pronunciation dictionary to normalised speech, with per-presenter precedence and exact per-clip overrides taking priority. Published packs without the normalisation marker retain legacy speech keys until their owner generates missing/changed clips and explicitly saves the game. Unchanged spoken text reuses the same WAV cache. Use explicit engine pacing for dramatic pauses rather than relying on ellipses; no automatic splitting or timing changes to approved dialogue in this pass.

### 13 December — agreed presentation refinements
Mandatory progression controls belong on the host's main phone screen; routine pause/abandon/admin tools stay in the party menu. Automatic results and award sequences follow a short final-round dwell; show award title/recipient only after the relevant introduction, with bounded narration fallback and no mandatory host advance unless explicitly designed. Refresh illustrated guides to current approved rules before enabling optional Show How to Play at match start: a shared post-loading overlay, host next/skip-all controls, no active response timer until closed. Keep an accessible lobby guide. Trophy standard replaces crowns. A user can approve gameplay and physical appearance while exact build/regression and deployment checks remain pending.
