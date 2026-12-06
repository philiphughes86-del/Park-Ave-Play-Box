# Avalie's Adventure — build record and standard audit (v2.1)

Audit date: 6 December 2026. Acceptance basis: GAME-BUILD-STANDARD.md v2.1 (sections 1–6). Main/GitHub Pages offline browser prototype. Source inspection and engine simulation evidence only: no claim of actual browser, television or physical LAN acceptance. The earlier v0.2 build record is superseded.

## Approved design and rules

- Slot 2, Board & Strategy. Individual race, 2–8 contestants (ideal 4–6), original design credited to Avalie. Five board sizes: Duck Splash 25 triangles, Capybara Paradise 37 circular stones, Classic Original 48 glass squares (default/middle), Demon Hunter 61 neon hexagons, Unicorn Kingdom 91 crystal platforms.
- Full world artwork, ambient bokeh, 3D materials, world-specific tile role colours, faded jump destinations, number-only tiles and bottom-left legend. Next corner stays visible without special tags/glow. Large minimap. Individual themed pieces inherit player colours.
- Spinner 1–6 by default, weighted 42-card action bank, immediate effects and chained rainbow card landings; target cards prompt eligible player. Random Rainbow Player first, then camera-led Golden Tile reveal. Single first-landing cosmetic prize, currently preview-only. Optional chocolate at tile 7 and first-place chocolate. Exact finish optional, off by default.
- End at min(3, player count) finishers. First £300, second £200, third £100 fictional cash; two-player pool £500, otherwise £600. Each contestant receives played=1; non-podium contestants get unfinished=1, rank=null, cash=0. DNF is not match abandonment. Awards use actual engine event counters; tied achievement awards shared, zero-value awards omitted.
- Local preview crown per game (not world), retained on matching present player for next match. Test-only browser session records; standalone, bot-only and local lobby crowns isolated. No production rewards or persistent Glory claims.

## Standard status

| Standard | Status | Evidence / outstanding |
|---|---|---|
| 1 Identity, category, core rules | Prototype implemented | Board size, materials, rules and payouts agreed; final logo, slogan, lobby artwork and game-specific theme tune need approval. |
| 2 Core settings, outcomes, rewards | Prototype implemented | 2–8, five worlds, exact-finish toggle, treats, chained cards, single Golden Tile claim, cash, DNF and awards. Actual cosmetic unlock missing. |
| 2 TV presentation and individual controllers | Partial | 16:9 preview, spinner, camera, colour legend, minimap, ceremonial start/end, full-screen option; local actor selector and same-browser tabs only. |
| 2 Illustrated How to Play | Pending | Final shared TV guide with host Back/Next/Close, examples and matching phone waiting state. |
| 2A TV and phone screen contract | Not yet tested | Inspect all phases at 1280×720, 1920×1080, 2560×1440, 3840×2160 and short window; phone 360×640, 390×844, 430×932. Measure clipping, scroll, safe inset, touch, long names and 8-player layout. |
| 2B Content / replayability | Partial | 42 weighted demo action cards, repeated draws intentionally part of gameplay; review card variety, balance, wording, interactions and separate final content approval. No question bank needed. |
| 2C Identity, fullscreen, ambient | Partial | Shared avatar renderer, themed pieces, full-screen and bokeh present; actual independent TV/phones, shared wake lock, haptics, host status, reduced motion and preferences require integration/test. |
| Voice Engine 2.0 | Script ready; audio pending | dialogue/avalie.js v1.0 registered in main Voice Studio bank: 81 fixed cues and 18 dynamic templates, 46 scenes, one speaker, suggested default Lily (bf_lily, assignment not auditioned/approved). Family-friendly narrator, selective reactions and themed commentary. Subtitle-only preview, exact dynamic lines and generic same-speaker fallback mappings. No generated clips, publication or playback verification. |
| Pre-game loading/name prep | Partial | Branded brief holding screen with 12 possible playful messages, narrator opening, board/player introductions. Actual private cached name prep, rotating status, bounded skip/timeout and reconnect handling pending. |
| Music/SFX and audio controls | Partial | Original short podium fanfare and commentary toggle. Dedicated theme, movement/spinner/card/jump SFX, separate speech/music/effects controls, volume balance, music ducking and audio preference persistence pending. |
| 3 Lobby registration, replay, crown | Partial | Browser library entry and local lobby crown; world selection and bot demos. Proper themed lobby art, shared voting and authoritative return/replay still needed. |
| 3 Shared stats and profiles | Pending integration | Engine result data includes played/finished/DNF, cash, rolls, movement, snakes/ladders, rainbow cards, treats and Golden Tile. Session-only demo history. Stable server IDs, idempotent persistent records, shared Glory/lobby statistics and reward grants missing. |
| 3 Real multiplayer | Pending | Server has no authoritative Avalie game integration; separate LAN devices, role permissions, reconnect/host reassignment, input validation, mixed human/bot and offline operation remain release blockers. No multiplayer-lan branch changes in this pass. |
| 4 Test / sign-off | Partial | Syntax, manifest reference checks and engine simulation. No physical devices or browser viewport measurements; regression, audio audit, edge cases, release controls and family review outstanding. |
| 6 Shared typography | Partial | Shared Inter/semantic text styles in preview; newer ceremony CSS uses responsive size exceptions; inspect readability and fit against standard. |
| Shared deployment | Platform blocker | Private installer/target laptop, local audio assets, updates, QR, physical LAN acceptance and offline rehearsal require separate platform sign-off. |

## Evidence

Earlier: 6,000 games for Golden Tile and rainbow chaining (446,394 actions; 4,529 claims, 11,766 chains, zero duplicate claims); 2,000 games for stats/podium (147,939 actions, 12,530 awards).
v2.1: 1,750 engine games across five worlds, 2–8 players, both exact-finish modes; 131,321 actions; £1,025,000 aggregate fictional payout, 3,750 DNF results; assertions verified every player has played=1, finished+unfinished=1, cash matches rank, no early result, £500/£600 total. Dialogue 81 fixed / 18 templates with valid fallback IDs; full JS syntax checks. These are simulation/source checks, not physical playback or deployment certification.

## Recommended remaining order

1. Approve narrator assignment in local Voice Studio, generate and audition this game's bank only, prepare private player-name audio and wire bounded prepared playback; final theme and sound effects.
2. Final game identity assets and shared illustrated How to Play guide.
3. Integrate server-authoritative LAN game, shared crown/profile/Glory and Golden Tile cosmetic reward, settings and phone accessibility.
4. Run physical screen/device/audio/role/reconnect/regression acceptance and remove development shortcuts for family release.

Gate: playable prototype; not feature complete or release ready. Main only.
