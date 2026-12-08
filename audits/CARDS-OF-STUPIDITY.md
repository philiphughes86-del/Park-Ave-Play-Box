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

---

## Polish pass — v0.21.2 (6 December 2026)

**Current standard:** v1.2, including content size/replayability requirements. This pass retains the approved v0.19.2 rules and card library. Browser and LAN branches both receive the card-specific changes; their other-game/platform implementations are not force-merged.

### Changes implemented

- TV: separate stage-only card view, shared question displayed once, compact numbered red/white answer fills in up to four columns for voting, gold winners above responsive other-answer grids, horizontal cash grid, presenter caption strip. Cards lobby and guide also use a scaled landscape stage and safe inset. Actual LAN TV view excludes host/developer controls and persistent header; connection/sound/leave-TV controls remain as relevant. Local test perspective controls remain available.
- Phone: two-column red/white hand and vote grids; star/lock and exchange confirmation moved above the hand into sticky controls; mobile browser demo defaults to the player perspective; selection/confirmation disabled while paused. Long content may still scroll. The question remains at the top; compactness and real touch accessibility require measurement.
- Presenter: voting instruction and contextual result narration for no votes, round winner, ties, clean sweep, doubled payout, spent stars and final champion(s). Anonymous losing players are not named in speech/captions. Result dwell estimated from narration length, minimum five seconds; vote duration remains twenty seconds. Independent captions and animation controls, phase/speech-aware music ducking, latest-cue-only handling on LAN reconnection. Actual TTS duration, audio and subtitle timing remain unverified.
- Records: match IDs and duplicate-write protection; explicit joint-win/loss/no-winner counters; LAN host must opt in to family recording and have no bots. Bot matches, unchecked matches and legacy records of unknown provenance are test records, retained without deletion. Family and test Cards stats/crowns are isolated; family cash joins the existing private-pack cash leaderboard. Lobby labels active record scope. Browser remains a local test environment. Stable cross-session identities are still name-based; no automatic legacy promotion or retrospective identity migration.
- No new questions, answers, scoring changes or partner mode. No other game's approved gameplay changed.

### Evidence from this pass

- Re-ran the saved engine audit: **108 simulated matches, 468 rounds, 45,612 assertions, zero failures** (random card order means totals vary). Same engine on both branches.
- Five-round mocked browser flow: **88 checks passed** and 35 speech calls observed; mobile default, TV-only markup, eight-card hand, actions before hand, vote/cash grids, secret stars, anonymous clean-sweep narration, final champion and version consistency. No pixel rendering or audible output.
- LAN room-state harness with mocked filesystem/dependencies and controlled clock: **43 checks passed**, two complete three-player matches, independent host/player/TV snapshots, same-token reconnect after offline threshold, one saved record per match, family/test separation and cash/crown scope, server rejects family classification with bots, abort not saved, persisted records reload. Not HTTP traffic, real network clients or physical hardware.
- Real Chromium source retrieval remains blocked by DNS; public raw source retrieval was also unavailable. No actual viewport dimensions, overflow measurements, screenshot QA, live deployment, all-game regression or physical TV/phone/audio testing claimed. The new fit function scales to measured stage height rather than silently clipping; dense phases may require additional layout refinement to meet sofa-distance text-size targets and the strict 16:9 contract.
- Record decision: explicit opt-in for family matches; existing unclassified LAN results remain test data. This is intentionally conservative and reversible through an explicitly agreed migration.

### Updated release gates

| Area | Current status |
|---|---|
| TV and phone layout | Implemented improvements; actual viewport acceptance pending at all standard sizes. |
| Presenter/accessibility | Contextual narration and settings implemented; physical audio, speech-completion pacing, subtitle/animation timing and touch tests pending. |
| Shared records | Match deduplication, explicit scope and tie/loss stats implemented; stable durable player identities and all-game migration/regression pending. |
| Real multiplayer | In-process token reconnect and record tests passed; independent HTTP clients, real Wi-Fi/TV/phones, refresh and disconnect/rejoin acceptance pending. |
| Content v1.2 | Current approved public test library unchanged: General 148/359, Christmas 128/229, Mix 276/467, shared 151 red characters. A standard ten-round match consumes ten questions plus one/two played cards per contestant each round and up to two extra exchanges per player per non-final round. Within-match question rotation exists; cross-match persisted question rotation and separate private production inventory are not implemented. Approximate upper bound without question repetition if rotation is added: 14 complete ten-round General matches, 12 Christmas, 27 Mix; not a current repeat-free guarantee. No private production pack generated by this pass. |
| Release readiness | Feature complete, not release ready. Full viewport matrix, real network and physical-device test, stable IDs, private adult-only deployment and production/test content split remain blockers. |

No gameplay or content approval is being reopened. The presentation changes require a normal playtest and the full screen-design acceptance matrix before sign-off.

---

## Voice Engine 2.0 — dialogue preparation (6 December 2026)

**Standard:** v1.9. **Manifest:** [dialogue/stupidity.js](../dialogue/stupidity.js), version 1.0. Present on main and multiplayer-lan.

**Creative direction:** one facilitator only (Voice 1), working character name Malcolm: dry British humour, understated, slightly weary, reads the absurd content straight. Not a gameshow announcer. Natural conversational pace, approximately 0.95–1.0× as an audition starting point; allow a beat before punchlines and room laughter. Never rate an anonymous entry or encourage a particular vote. Use the chosen local profile's display name in the opening via `{{voice1}}`. No Voice 2, no co-host exchanges. Existing Kokoro default for this game is bm_fable; final profile ID, name, speed and authorised reference are not yet selected or published. No third-party voice reference has been imported.

### Script inventory

| Type | Count |
|---|---:|
| Fixed facilitator lines (9 scene groups) | 101 |
| Personalised runtime templates (not batch generated) | 18 |
| Full question readings, with spoken blanks | 276 |
| White answers | 467 |
| Red characters | 151 |
| Unique spoken question fragments | 303 |
| Voice Builder preparable entries (all Voice 1) | 1,298 |

The known-content catalogue reuses existing deck strings via a read-only export. Stable content IDs are hashes of exact text. The LAN server registers it only for this game's Voice Builder catalogue. No additional card content or audio assets were created; this covers the current test deck, not a future private production inventory.

### Runtime direction (not implemented in this script-only pass)

- Play one named opening per match; choose the Christmas/mixed version according to pack, then introduce rules briefly and progress to the first draw.
- Pick one round transition and only necessary instructions. Waiting reminders should be infrequent, not tied to polls or redraws.
- Reveal anonymous completed answers in their shuffled order. Read straight, allow laughter, do not add subjective reactions before voting. For prepared playback, use a full known question plus individual card/fragment clips as appropriate; a completed sentence is a runtime combination, not a separately pre-generated asset for every permutation. Preserve punctuation, pacing and subtitle meaning; use exact visual answer with a neutral same-speaker fallback when a complete reading cannot be played.
- Read the voting prompt before the 20-second action window starts when narration is wired. Distinguish all-voted, timeout and host-close endings. Five-second warning is optional and must not overlap narration.
- Announce the actual scoring branch once: sole winner, tie, clean sweep, successful star, or clean sweep plus star. The plain £100 fallback applies ONLY to an unboosted, non-sweep sole win. For a tie with successful stars, use the tie-star lines instead of the ordinary win line. Never imply every tied player used a star. A no-vote round with spent stars has a dedicated line.
- Losing stars: use singular/plural and anonymous-safe branches; never speak an anonymous losing player's name, star balance or other identifying information. Only use named spent-star templates when author reveals are enabled.
- Explain card exchange briefly, wait for confirmations and move on. End with actual cash winner(s), or no champion if all cash totals are zero. For target mode, use target-reached cue only if achieved; final-round cue only in fixed-round mode. Do not repeat rule explanations each round. Abort and host-pause lines are separate from ordinary endings.
- Runtime templates use single-brace live values and ordered same-speaker fallbacks. Prepared fixed lines use double-brace presenter-name tokens consistent with Survey Says. Actual clip choice, timing, no-overlap, publication and offline playback still need runtime integration and acceptance.

### Evidence

Manifest validation passed 412 checks (unique cue IDs/texts, valid single speaker, bounded text length, named openings, valid fallback references). Mock Voice Builder catalogue checks passed 8 assertions, discovering 1,298 entries for Voice 1 and zero for Voice 2, resolving the presenter token, excluding dynamic templates and showing zero prepared clips. Existing engine audit passed 108 matches, 468 rounds, 45,649 assertions, zero failures after adding the catalogue export. These were source/in-process tests, not audio or local UI tests.

**Script-ready, not audio-ready:** zero generated or auditioned clips in this pass. No TTS request made, no voice assignment changed, no audio published and no playback adapter added. Current game narration continues to use its existing implementation until integration. User/local administrator selects an authorised reference and profile; actual pack generation, audition, publication, runtime cue routing, private full content and real-device audio checks remain open. No gameplay, scoring, card text or other-game presenter assignment changed.

### Dialogue v1.1 — adult deadpan facilitator and names-only loading

Approved direction: dry, straight-faced British comedy delivery; Jack Dee is a creative reference, not an assigned or authorised sample. The local administrator chooses a permitted voice asset. Working character name Malcolm remains replaceable with the selected Voice 1 profile. No Voice 2.

- Both branches contain dialogue manifest v1.1: 113 fixed lines, one standalone player-name template. 23 previous lines revised and 12 added. Occasional swearing is deliberate for this 18+ game; delivery remains restrained, never judging anonymous answers before votes.
- 1,197 known-content entries unchanged (questions, answer cards, characters, spoken fragments). Total Voice Builder catalogue 1,310 static entries. Arbitrary runtime sentence, award and score templates removed; exact totals remain on screen. Names are the only permitted match-time preparation inputs.
- LAN integration: loading screen lists participants and name readiness; uses cached names when present and requests only missing names from the selected local profile. Preparation waits until ready/failed or the 30-second bound; host can continue without missing names. Queued obsolete name jobs are cancelled on departure/skip; one already-running name job can finish but no new generation requests are submitted during rounds. Names are not committed.
- The named opening precedes the first draw. Question audio uses known exact text; completed answers assemble prepared question fragments and card clips in order. Prepared PCM WAV sequences are read/assembled without synthesis; incompatible or missing clips produce on-screen text rather than a different voice. Results use fixed outcome-specific variants with cached winner names when available, and generic same-presenter lines otherwise. Losing names are never spoken when anonymous. Voting has a separate prompt phase followed by the full 20 seconds. Result dwell uses known prepared duration, bounded fallback when missing; host may explicitly skip.
- Scope: prepared playback and loading implemented on multiplayer-lan, where local Voice Builder exists. Main browser demo retains its existing browser narration/gameplay; both have the revised manifest. No changes to scoring, hand size, deck content, stars or other game assignments.
- Evidence: 18 prepared-flow scenarios, 90 rounds, 2,035 assertions (all passed) with mocked cached/missing clips, loading, names-only requests, anonymous stars, prompt gating, and preserved scoring. Existing engine regression: 108 matches, 468 rounds, 45,646 assertions, zero failures. Syntax checks passed. These are in-process tests; actual WAV assembly, clip joins, pronunciation, playback/timing, real loading screen and private release pack still require local verification. Zero audio generated, auditioned or published in this pass.

## 2026-12-08 — v2.0.0 three-colour expansion

- Approved hand: four white phrases/actions, two red characters, two green items. Played cards and exchanges preserve each colour's quota. Separate decks/discards, disjoint card IDs, server-side typed slot validation, bots choose legal completions, colour-labelled controls/results, and same-type replacement.
- Typed doubles prohibit identical specific colours; ANY+ANY and mixed specific/ANY remain legal. Soft question selection targets 30% white, 20% green, 15% red, 15% ANY, 20% doubles while avoiding immediate repeat categories and recent themes. Questions do not repeat within a 20-round match.
- Existing bundled playable/demo bank reclassified and expanded (not a separate private production-pack distribution). General 198 questions / 342 white / 153 green / 195 red. Christmas 165 / 219 / 100 / 195. Combined unique spoken bank 363 questions, 454 white, 239 green, 195 red; 401 question fragments. 114 fixed presenter and 8 lobby/guide lines: 1,774 catalogue entries for one presenter; names remain match-time only. Retain unchanged card texts to reuse cached clips. Jack's three-colour opening, green cue, other colour cues and illustrated guide updated. Existing unreferenced optional fixed lines remain in catalogue; no audio generated here.
- Implemented both browser demo and LAN; LAN release 2.0.0, rules 2, save schema 2. Old two-colour checkpoints rejected rather than silently migrated; completed historical records untouched.
- Evidence: 36 bot-driven twenty-round matches across both branches (720 rounds, 36,966 checks); additional 36 LAN manual-style 20-round simulations across 3–8 players, all three packs, prepared/unprepared narration (720 rounds, 38,283 checks, 3,762 two-card exchanges, 3,186 rejected wrong-colour submissions, 3,456 prepared sequence requests checked for catalogue/name coverage). No failures. In-process simulations, not subjective humour ratings or real-device playback. Reproducible regression and save checks added to LAN game-save.test.js.
- Remaining gates: full GitHub workflow, actual TV/mobile layout, local voice generation/audition, real LAN play, subjective comedy quality and private production-pack separation. Do not claim release ready.
