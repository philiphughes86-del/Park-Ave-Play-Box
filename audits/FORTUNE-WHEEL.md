# Fortune Wheel — Ready to Release audit
18 December 2026 · inspected multiplayer-lan 6f676739444a652b4b76a461ba17998053da863b · Wheel 0.6.0, rules 7 / save 6

**Decision: NO-GO for Final.** Core gameplay is substantially implemented, but this is still explicitly a development game. Phil reports the layout and functions need work and one of the female presenter voices is unsuitable. No game files were changed in this audit. Claude should own the remediation on the current LAN head.

## Evidence
- Read current Wheel engine, private content loader, Ann/Deb dialogue manifest, LAN client wheel renderer, server registration, launcher inventory, save registry, Glory classification, existing LAN and browser test titles and project history.
- Executed 60 isolated deterministic bot matches using the current Wheel engine and dialogue, alternating teams/individual, 2–8 contestants, 3/5 rounds, optional finale enabled, fast mode and no voice. 60/60 reached done; all eight round types exercised, including rescue/gamble/bonus states. No physical or browser test run in this audit. These simulations do not establish human balance, networking, audio or screen quality.
- Existing LAN tests cover authoritative spin/permissions/save/cash, all round types, team rotation and split, private content, expanded duo ceremony, narration gate and intro timing. Browser suites assert console identity, team controller permissions, wheel bottom docking and lobby presenters. Historical 0.6.0 commit 182a40b passed both candidate jobs 49281160311 and was promoted; this is historical, not exact current SHA verification.

## Checklist
| Requirement | Status | Evidence / remaining action |
|---|---|---|
| Identity, logo, slogan and category | Implemented, unverified | Gameshow, Spin it. Spell it. Solve it. Red/gold/teal, shared logo/lobby helpers. Confirm installed art (historical Ann/checkerboard issue). |
| Quick Start/settings | Partial | Setup exposes pack/mode/round count/timer/finale; current under-development modal needs redesign to match touch-first final games. Verify 2–8 plus team selection/rotation, no bots in records. |
| Gameplay and phase rules | Implemented, partially verified | Eight modes (classic, quick, bank, double, mystery, rush, blind, stakes), rescue/gamble, finale; 60 bot matches pass. Human round-by-round test needed, confirm tags/bonus/solve/reveal pacing, pass/timeout, back-to-lobby and fairness. |
| Turn ownership, networking | Implemented, unverified here | Server serial and phase checks, host-only pause/finish, member rotation; test parallel commands, stale taps/reconnect, spectator, pause during spin, simultaneous Quick Solve buzz, duplicate actions. |
| Shared timing and audio | Partial | Voice gate and prepared clip duration exist; intro and awards queue exist; test actual clips on device, correct speaker names, subtitles, music/sound toggles, ducking, late clip fallback. |
| Presenters | Blocked on preference | Ann and Deb, 313 fixed entries in manifest v0.6. Phil wants at least one replacement female voice. Identify which presenter first; audition several supported voice choices using a short script before regenerating affected clips. Reuse unchanged other bank and cue identifiers; verify pair/joint lines. |
| TV layout | Partial, P0 | Current fw-* custom stage, wheel dock, scoreboard/masked board, used letters and captions. Phil reports needs work. Rebuild in current shared stage language; measure all phases at 1280×720/650, 1920×1080, QHD and 4K; no cropping/sidebars/overflow. |
| Phone layout | Partial, P0 | Wheel dock and shared match console; verify portrait compact controls, no scrolling on spin/letter/solve, shared QWERTY/ABC/device keyboard, tactile swipe/tap, clear disabled and waiting states. Host menu independent; no TV mirror by default. |
| Loading/How to Play | Partial | Intro presentation and lobby guide exist, but validate current loading contract, actual readiness/progress/name preparation, optional illustrated guide navigation with host next/skip, no timer while open. |
| Original content and rotations | Partial | Five demo main + two finale, private loader validates ids/categories/dedup and rotates draws. Private Family/Kids packs referenced in handover, not present in Git by design; verify installed counts, category spread, answer length and ambiguity, repeated match capacity. Do not show Phil private answers. |
| Scoring and payout | Implemented, unverified | Ten Fortune Points = £1; shared team banks split; award bonus; check all numerical payouts and typical earnings vs other games, including ties/zero scores. |
| Awards/final result | Partial | Staged ceremony and winner view implemented; match final artwork, shared podium, results pagination and trophy. Check award recipients and tie split. |
| Glory, history, Mystery Box | **Missing for release by design** | Engine ceremonyResult explicitly gloryEligible:false; glory.js developmentGame blocks Fortune Wheel; browser isDevelopmentGame also identifies Wheel, existing tests enforce no family records. Only after final approval, enable eligible completed full human matches, preserve no-bot/demo/abandoned rules, dedupe match id, implement Wheel-specific stats/headlines, awards and prior-winner trophy. Update deliberate development exclusion tests, not weaken unrelated checks. |
| Save/reconnect | Implemented, unverified | checkpoint/restore handles phase timers and spin, validates plan/team membership; test interruption of each risky phase, launcher schema/version alignment. |
| Stress/physical/release checks | Not verified | Stress Lab already offers Fortune Wheel. Run ten-minute physical PC/TV stress and inspect diagnostics. Full shared preflight and exact-SHA Windows + browser CI required; real TV/phone and family playtest sign-off. |

## Proposed implementation passes
1. **TV/phone visual redesign first:** align with Survey Says and Cards final screens, compact header, large readable word tiles and score strips, wheel centered in bottom region only in appropriate phases, avoid duplicate headings/captions. Rework chooser/letter/solve views and host setup, not gameplay rules. Visual check each phase, standard viewports, long team names and eight players.
2. **Functionality & human gameplay audit:** exercise each of eight variants and Fortune Finale, spin/miss/bank/bankrupt/lose/free-spin/tags/bonus, Quick Solve buzz and lock, wrong solve/timeout, team-member advancement, cash/winner/award flow, reconnect/save/pause. Fix genuine issues after Phil reviews. Add specific regressions before publishing.
3. **Presenter/audio:** Phil identifies Ann or Deb for replacement; audition supported local voice profiles with sample welcome, suspense, casual filler and results. Preserve the liked performer, generate only affected fixed or joint clips after selection. Audition pace and audio on target PC. Verify local art and music assets.
4. **Private pack and Glory:** audit installed Family/Kids pack metadata/content privately, expand if needed. Enable eligible family-only records and rewards only after release gate, verify all end paths and no duplicate payment.
5. **Readiness sign-off:** full preflight, exact head CI, 10-minute game stress logs and human playthrough. Only then remove prototype label and publish Final.

Priority choices: Lost in Translation is game seven, wife's original card game ahead of Memory Machine; Bingo parked, Dice Bluff deprioritised. This audit is intended for Claude's next Wheel development pass and is not a final release sign-off.

## 18 December 2026 — v0.8.2 Round identities
11 original, transparent WebP badges shipped in assets/wheel/rounds/ (10 engine round types plus Fortune Finale). Round intro uses the artwork alongside Ann and Deb, the active TV header uses its compact variant, and TV/controller round backgrounds and neutral round labels adopt the palette. Main lobby, wheel geometry/segment colours, puzzle board, team colours, scoring, narration and save rules/schema are unchanged. Text fallback for missing images; restricted, cacheable local routes. Alternate round badges cover engine-supported variants without changing the short/long rotation. Local targeted suite: 21 pass including 80 bot simulations, exact badge coverage and WebP header checks. Visual TV/phone acceptance and exact CI are pending after publication.

### v0.8.2 CI follow-up
Run 50325612986: six jobs passed; other-games browser regression failed at the obsolete header selector expecting Wheel.png during Classic Solve. Replace with an exact Classic round theme, visible compact Classic Solve WebP, decoded image dimensions and accessible name assertion. Keep the existing 24-wedge, used-letter and viewport dock geometry checks. Local syntax check and 21 targeted tests passed; full browser suite pending on the follow-up SHA. Test-only change; no release/rules/schema change.


## 18 December 2026 — v0.9.0 Rules and presentational pass
- Short: Quick Fire, Classic Solve, two distinct randomly selected specials, Final Dash; long inserts an additional Quick Fire and Classic Solve. Both conclude with one Fortune Finale for highest points, ties resolved by puzzles solved then seeded chance. Letter Rush and standalone Treasure Wheel are retired (unused artwork preserved).
- Ann and Deb introduce three visible round cards in the first Classic: Mystery Box on a 500-point wedge, Double Up on 750, Shield on 1,000 (scaled 350/550/700 in two-player individual matches). Box pays 1,000 banked points (95%) or a real Bloobie Mystery Box (5%, eligible released family matches only). Practice displays outcome but never persists a cosmetic. Other prize cards require a successful consonant, double must be activated before a later spin, shield/free spin persist until spent; Gamble explained in full on first landing, shorter on later landings.
- Spin & Solve: 26 equal letter sectors, 500 per new matching letter, solve or pass even on misses. Blind Fortune hides actual category until a category wedge lands. Final Dash letter selection remains 12s maximum, but solve uses normal configured answer timer. Intro/guide never mounts a gameplay timer.
- 100 Fortune Points = £1 of Play Box cash. 1,000 automated bot matches median winning score: short individual 5,400, long individual 6,000, short teams 8,700, long teams 9,000 (team bank is shared across members); awards separate. Bots differ from humans; conversion provisional. Gameplay still under development; Glory and permanent cosmetic reward saving remain release-gated.
- 28 local isolated engine/UI/dialogue tests passed; updated LAN assertions, full CI and physical testing still pending. Generate new/changed fixed Ann and Deb clips through Voice Studio. Prior saves incompatible; start fresh.


## v0.9.1 — prize rules and cash balancing
Cash wheel uses the same weighted £50/100/150/200/250/300/500 distribution as Survey Says, stored separately from Fortune Points. One Mystery Box opportunity per match (5% cosmetic; otherwise cash), carried into later numbered-wheel puzzles if unclaimed; cosmetic persistence is release/family gated. Prize cash and point conversion shared across team members; ten points = £1, prize cash doesn't affect the winner or Finale selection. Double Up doubles the landed wedge immediately for the rest of that puzzle; no held card. Single shield returns to a vacant numbered wedge after use and persists into subsequent numbered rounds if unclaimed; spent shield cannot block again until won. Same locked TV/phone styling; prize cash displayed separately in point bank. Start a fresh match for rules/save change. Voice Studio regenerate only changed/new lines. Prior v0.9.0 LAN build succeeded. Physical playtest and new CI pending.

Validation: 30 targeted tests passed; 1,000 seeded bot matches completed with no duplicate live or held shields, no duplicate box opportunity; 783 claimed prizes, 30 simulated box outcomes. Median winning points converted before prizes/awards: £500 short individual, £575 long individual, £820 short team bank, £975 long team bank. These are simulated, not human playtest results.


## v0.9.2 — fully random Double Up
Classic and applicable specials choose the Double Up wedge uniformly among all available numeric wedges, including jackpot and low values. No Bankrupt, Lose Turn, Category, or overlapping prize cards. Other prize placement is unchanged; first Classic announcements retain the existing staged placement and display the actual wedge value. One general fixed placement voice line replaces the two value-specific ones. Rules version bumped; start a fresh match. Targeted regressions include 1,200 seeded placements across Classic, Mystery and High Stakes.
31 targeted tests passed, including all numeric wedges reachable over 1,200 seeded placements. Exact CI and physical check pending.


## v0.9.3 — opening round preview and gameshow splash
After contestant introductions, Ann and Deb unveil the actual selected tonight's lineup (five/seven main rounds plus Finale), using the existing original badges and existing round-name dialogue with one new introductory cue. Each logo highlights in order, and round/finale introductions use a full-screen palette-matched rotating sunbeam background, large badge and subtitle, with no gameplay timer. Portrait phones get a compact lineup; existing category, prize placement, board, wheel and controls unchanged. Reduced-motion and shared pause respected. No rules/schema change. Physical TV and phone visuals/voice generation pending.
32 targeted tests passed, including seven-round actual lineup order, Finale artwork, checkpoint during the preview, and no answer leaks or timer markup during the splash. Full LAN CI and physical visuals pending.


## v0.9.4 — prize introduction overlap fix
User TV screenshot showed the Classic Solve badge covering the Mystery Box heading. TV prize scene now has its own bounded stage with separate header, correctly constrained presenters/round badge and prize heading/subtitles; lower wheel dock unchanged. Phone and other scenes unchanged. Added pure markup regression and Chromium viewport test for 1280×720, 1920×1080, 2048×1016, 3840×2160 and 1176×1168. No dialogue, game rules or save schema changes. Local browser executable missing; CI browser regression and physical verification pending.
33 targeted tests passed; browser test syntax checked, runtime measurements await CI. No local browser runtime was available for rendering.


### v0.9.4 CI follow-up
Run 50338508871: six of seven jobs passed; other-games browser job failed before layout assertions because locally installed Wheel.png was absent from the GitHub checkout (ENOENT). The new browser test uses self-contained image fixtures for the locally installed main logo and presenters, retaining the actual checked-in Classic Solve badge and every viewport/overlap assertion. No runtime/gameplay/version changes. Exact follow-up CI pending.

## v0.9.5 — ready-to-release pass (Claude)
Decision moves from NO-GO to **conditional GO for a family test release** (not Final). TV final results now use the shared podium and a Fortune cash table, each award shows on the shared gold award panel while Ann & Deb present it, and the TV How to Play uses the shared `.pav-howto` layout. Play format moved to the Players settings tab. The choose-phase caption no longer touches the wheel pointer. New `dev-tools/fortune-wheel-release-audit.cjs`: 2,600 seeded matches all completed, reconciled and survived a mid-match restore. Evidence and the earnings matrix: docs/FORTUNE-WHEEL-RELEASE-AUDIT.md. No rules, dialogue or save change.

## v0.9.6 — Survey's payout floor (Phil chose it, 19 December)
`fortunePayouts` in the engine: £50 per extra human above two, points cash topped up to at least £300, winning side's humans at least £50 above the best losing human; prize cash and awards on top; no bonus for bots, draws (no premium) or a host's early finish. TV table and phone breakdown show it as Game bonus. Rules 13 (start a fresh match), save 10. 2,600 re-simulated matches all reconcile and respect the floor and margin. Also fixes the phone results Bloobie overlapping the player's name.
