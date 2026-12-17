# Wizarding World — Spell Mastery & Blue Trial
**Park Ave Play Box | Design handover | 17 December 2026**

Status: consolidated design scope for Phil to hand to Claude. No gameplay implementation or LAN build changes have been made in this design discussion. Spellweaver's retune below was approved by Phil after the balance study. Read the current multiplayer-lan branch and its PROJECT-HANDOVER.md before implementing; preserve the existing game, classroom mapping, optional spells, server authority, house abilities, card uniqueness, save policy and Glory eligibility. This document supersedes the earlier three-tier proposal.

## 1. Objectives
- Replace unreliable freehand symbol recognition in the Blue Trial and classroom lessons with reliable, genuine skill challenges.
- Make mastery a meaningful optional time-versus-benefit decision; no mandatory mastering and no dominant combination of movement rewards.
- Show exactly what a spell does before a player travels to its teacher, learns it or chooses to master it.
- Retain the magical look and feel and the existing TV/phone separation.

## 2. Two spell states and progression
- Player-facing names: **Spell Learned** (bronze treatment) and **Spell Mastered** (gold treatment). No Silver tier. Existing artwork can be reused with border and explicit text; do not rely solely on colour.
- Learn a spell by completing the classroom's basic Wand Weaving challenge. Retain the existing first-learning key/token and points behaviour; maximum three distinct spells, not three lessons in total.
- After learning, offer **Continue journey** or **Master spell next turn**, with both ability descriptions visible and the turn cost stated. Mastering is optional, not part of the victory requirements.
- Recommended starting cost: one additional personal turn to attempt mastery. The attempt replaces movement for that turn. A failed attempt retains Learned and spends that turn; a future attempt is allowed. This is the previously recommended cost, not an explicitly confirmed Phil decision.
- Allow players to revisit a teacher to master an already learned spell even if all three slots are filled. Upgrade the existing slot; no additional key, spell-learning points or duplicate first-spell errand reward on mastery. Do not create compulsory lessons or block normal departures.
- All seven effects remain passive or contextual, with no added manual casting turn or new cooldown system.

## 3. Seven classrooms: ability definitions

| Classroom | Spell | Learned | Mastered |
|---|---|---|---|
| Enchantments | Wand Mastery | Alternate D10 and D8 movement rolls | D10 on every movement roll |
| Transfiguration | Secret Passage | Reveals passages for the next newly eligible common room visited | Reveals passages in all common rooms |
| Defence | Protego | Blocks minor negative movement beans (e.g. -2) | Blocks all harmful bean effects and receives +1 next movement when a harmful effect is blocked |
| Divination | Precise Cast | May deliberately stop up to two movement spaces early | Same early-stop limit; unused one or two spaces carry to the next movement roll, max two saved |
| Charms | Charming Insight | Basic private trial assistance | Enhanced private trial assistance |
| Dark Arts | Shadow Step | Choose any available missing house key at the Hut | Same plus ONE teacher-based key activation per match |
| Herbology | Nature's Bounty | Reveal the bean's actual effect before deciding whether to take it | Reveal both the actual card and bean before choosing ONE (or neither) |

### Specific mechanics
**Wand Mastery:** First eligible movement roll after learning is D10, then D8, then repeat. Show the next die on the player's wand screen. Only movement rolls advance the alternation; lessons, trial attempts and other non-movement turns do not. Save the parity. Mastered never uses D12. The raw expected movement is 4.5 without the spell, 5.0 when Learned and 5.5 when Mastered, excluding other modifiers.

**Secret Passage:** Learned grants the next eligible common room's passages automatically on entry, not a player-selected room or a classroom. Recommended interpretation: once revealed, those passages remain known by that wizard for the rest of the match; they are tied to room identity, not its shifting board position. Mastered unlocks passages in every common room, but never classrooms, Hut or Hall. Preserve room lock/key restrictions. If the proposed natural knowledge of own-house passages is adopted, that room must not consume the Learned spell's one-room benefit. Add useful, distinct internal passages and nearby exit shortcuts within common rooms where the graph supports them, rather than long teleports. Suggested target: one interior option and one alternative exit where possible. Retain the existing maximum ten-tile shortcut saving and validate connectivity and legal routes in both board layouts after shifts. Do not allow chained exits to create unlimited movement. Exact shortcut placement and the own-room natural-knowledge rule remain to be settled/validated against the live implementation.

**Protego:** Use the actual bean outcome, not name or rarity. Learned blocks ordinary movement reductions, but not larger freezing penalties. Mastered prevents all harmful effects (including negative cosmetic pranks) and gains +1 stored movement for a harmful effect blocked by the spell. Harmless and beneficial beans are not suppressed and do not give the +1. Existing independent earned shields and other modifiers must not double-credit a single block. Confirm stacking with Bean Alchemy in tests; no new multiplication.

**Precise Cast:** For a discretionary early stop on an otherwise legal reachable ordinary or Mystery Tile endpoint, unused movement must be 1 or 2, calculated from the effective movement allowance. Learned discards it as usual. Mastered banks exactly the unused amount, max 2. Apply the saved amount once to the next movement roll, clear it, then replace it with any newly saved amount; do not accumulate 2+2. No free bonus for forced special stops or illegal routes. Example: roll 8, stop after 6, save 2; next roll 5+2=7, stop after 5, save 2 again. If the next roll is fully used, saved balance returns to zero. Non-movement turns do not consume it.

**Shadow Step:** Learned retains the existing choice of any eligible missing key at the Hut. Mastered adds a single-use activation at any classroom teacher per match (including a previously visited teacher, even at the three-spell cap). Must hold a white key/token, have no currently active key, and have an eligible missing house key. The player physically reaches the teacher, chooses the key, consumes their token and ends their turn as at the Hut. The one-time allowance is spent only when a valid activation is confirmed, never simply by opening the prompt. No duplicated key or bypass of room locks. Show the remaining use on My wizard.

**Nature's Bounty:** A Mystery Tile generates actual eligible card/bean offers authoritatively once. Learned sees the bean artwork, rarity and exact effect before taking it; a card remains hidden if offered. Mastered reveals both and lets the wizard select the card OR bean OR neither; never grants both. Keep existing eligible/unique card ownership, existing Take/Leave behaviour and card availability fallback. Room-specific bean tiles are bean-only and can be previewed. Do not allow switching away/back, refresh, another poll or reconnect to reroll an offer. Only an actual taken bean triggers its effect/consumption stats and related card benefits; discovery/collection distinctions should use existing conventions. Keep the preview private to the relevant phone until the choice/reveal is resolved.

### Charming Insight — recommended initial values (not yet explicitly approved)
| Trial | Learned | Mastered |
|---|---|---|
| Phoenix word | Reveal 1 additional letter (the first letter is already public) | Reveal up to 2 additional letters |
| Garden mushroom | Remove 25% of remaining incorrect candidates | Remove 50% of remaining incorrect candidates |
| Serpent path | Correct and lock 1 path tile | Correct and lock 3 path tiles |
| Blue Runestone | Reveal first complete rune during recall (shape and colour when applicable) | Reveal first 2 complete runes during recall |
| Final potion | Reveal the first ingredient | Reveal first and last ingredients |

Assistance should remain private to the relevant wizard. Cap to leave meaningful puzzle-solving, especially on Easy, preserve existing trial-specific retries and failure aids, and never reveal the entire answer through a single spell. Exact rounding/selection should be deterministic and server-controlled; do not reveal private answers on the TV or other phones. Check how the existing hint and retry pipelines interact with these changes.

## 4. Blue Trial — Runestone memory
Replace freehand recognition with recall of a sequence of symbols. Keep the current animated magical drawing reveal: draw each symbol, display it briefly, fade it out, reveal next, and then enter recall. Restore the star as a normal available shape.

| Trial difficulty | Sequence length | Colour requirement |
|---|---:|---|
| Easy | 4 | Shape only, one neutral display colour |
| Medium | 5 | Shape and colour |
| Hard | 7 | Shape and colour |

- Recommended eight distinct colours: red, orange, yellow, green, blue, purple, pink, white; use labels and high contrast where practicable. Existing recognisable shape set can be retained with star restored; avoid ambiguous shapes. Repeated shapes and colours (and pairs) are legal.
- Recall is sequence-ordered: choose a shape and (Medium/Hard) colour, confirm each pair, show the filled slots. Allow correcting selections before final submission.
- No correctness feedback during entry. Submit once complete; server checks ordered exact matches. Entire sequence must be correct to pass. Wrong sequence genuinely fails, spending the turn subject to existing house/card immediate-retry rules. No handwriting confusion, accidental invalid input treated as a fail, or unlimited penalty-free guesses.
- Recommended retry convention: replay the same full sequence on the next valid attempt, retaining current trial assistance rules; do not disclose the full correct answer on failure. Exact post-failure feedback is a tuning decision.
- No added countdown for answering at launch; retain a short anticipation countdown and existing reveal pacing if suitable. TV shows the active wizard's public reveal and result; controller sequence/assistance private where appropriate. Give the practice page the same new mechanic.

## 5. Classroom spell learning — Wand Weaving
Replace classroom handwriting recognition with continuous wand/finger movement through magical glowing targets. Maintain each spell's distinctive artwork, colour and celebratory effects.

1. Touch the starting orb; move continuously to the next glowing target.
2. Collect targets in order; the next appears once the previous is reached.
3. A visible magical trail remains behind the wand. Touching/crossing an active older trail collapses the spell. The current tip/immediately adjacent path is exempt from self-collision so normal motion works.
4. Complete all targets to learn or master. Lifting early or crossing the live trail fails the attempt. Handle browser pointer cancellation gracefully (don't punish a disconnect or device interruption). No strict speed timer initially.

Recommended initial tuning:
- Learned: 4 orbs (including start), large targets, trail fades rapidly (roughly 1.5 seconds), generous collision margin.
- Mastered: 7 orbs (including start), somewhat smaller targets, permanent trail, fair collision margin.
- Use a deterministic server-approved valid target layout or generation that guarantees a feasible route; no inaccessible random target traps. Smooth rendering locally, use continuous segment/collision checks with bounded pointer sampling on the server, prevent skipped targets or fabricated success, and support touch/mouse/landscape. Do not require recognition of written shapes.
- Basic and mastery difficulty parameters are recommended starting values to test, not fixed approved counts. Keep the fail/success outcome authoritative, meaningful, and recoverable on reconnect.

## 6. Player map, spellbook and presentation
- Tapping a classroom on the map outside movement selection opens a compact information panel: room name, spell art, name, Learned and Mastered effects, current state, and mastery cost. Do not make the info action interfere with a legal movement destination; use a distinct info control in movement mode if necessary.
- Before each lesson show both effects. On learning, show current outcome and the Mastered upgrade, then the two decisions. On failure retain existing level.
- In My wizard show spell artwork and explicit Learned/Mastered label with bronze/gold treatment; tap for both descriptions and any current state, e.g. next D8/D10, banked steps, unlocked common room or unused Shadow Step activation.
- Update opening classroom overview, How to Play, TV summaries, spell captions and Mumble's fixed dialogue. Reuse unchanged recordings and only add/update genuinely affected fixed lines. The existing house, bean, roll and result presentation remains intact.

## 7. Glory records
- Track distinct spells first learned and distinct spells mastered in each eligible match, as separate counters. E.g. a player learns three and masters two: Learned +3, Mastered +2. Mastering is not another spell learned.
- Add lifetime totals and Records/Me stats **Most spells learned** and **Most spells mastered**, with existing ties/records conventions. Existing stats for spells learned must not be duplicated; support old saved Glory records with missing Mastered defaulting to zero.
- Persist on the same authorised family-match finalisation path as other Wizarding Glory statistics; no bot, preview/practice or aborted-match inflation. Finalisation must be idempotent. Retain existing spell points on first learning; do not introduce additional mastery cash or House Points unless agreed separately.

## 8. Movement reward balance
Live engine inspected on multiplayer-lan: Swiftstep +1, Second Wind +2 on low base rolls, Roomrunner +2 when starting in a room, Bean Alchemy +2 after a bean, Spellweaver +1/+2, Hearthkeeper (recharge), Keykeeper +5 after key activation at the Hut, Trial Charm (retry). There is no +4-per-roll Magic Card in this inspected definition. The +4 after Emberway travel is Thornscale's house ability, not a Magic Card; surge beans can grant +5.

Phil proposes nerfing the excessive movement card to +2. **Recommended:** change Keykeeper's +5 after key activation to +2 if this is the intended card; retain the other existing card values and house/bean bonuses unless separately agreed. **Agreed Spellweaver revision:** +1 movement per roll once at least one spell is learned, plus one immediate failed-mastery retry per match while equipped (see section 11). Never increase movement to +2 based on the number of learned/mastered spells. Make the actual movement modifiers clear in the roll tag. Audit combined effects with Mastered Wand Mastery, shortcut routes and Precise Cast; investigate excessive combinations rather than silently capping or changing unrelated bonuses. Decide whether Keykeeper should apply to the one teacher activation too (recommend restricting it to its existing Hut trigger initially).

## 9. Implementation / acceptance
- Do not mutate unrelated games or private art/voice/storage. Use the live source as truth; follow project's publish-first rules after Phil requests implementation (not during this scope discussion). Update version/rules/save compatibility, live/persisted state, authoritative turn handling for simultaneous AND sequential modes, restore/rejoin and bot policy, instructions and affected dialogue.
- Replace obsolete tests that assume handwriting recognition or D12; add targeted coverage of 4/5/7 memory, failures and retry retention, legal and illegal wand paths (including self-collision and pointer cancellation), every spell at both levels, valid teacher activation and second-use rejection, exact non-stacking carry, the D8/D10 cycle after restore, one-room passage identity after shift, Mystery Tile single-reward and no-redraw behaviour, capped slots/revisit, points/tokens, and Glory finalisation/no duplicate counts.
- Exercise both castle layouts and 2–8 players; verify distinct private hints/offers, simultaneous turn completion, TV/phone layouts in portrait and landscape, map selection and learning/mastery choice visibility, practice controls, and missing-art/voice fallbacks.
- Controlled comparison simulations: Learned-only, master-all, selective and adaptive strategies, using the same seeded conditions and realistic challenge success rates. Compare completion rounds, win rates, turns spent studying, spell selection, movement per turn, beans and key activation savings, and combinations of movement bonuses. Bots must not use private information they don't possess. Tune rather than claiming proposed numbers are already balanced. Follow with Phil's actual family-device playtests.

## 10. Remaining decisions (small enough to tune within scope)
1. Confirm one additional turn for Mastered rather than two, and the initial Wand Weaving target counts/fade.
2. Accept or revise the proposed exact Learned/Mastered Charming Insight hints.
3. Confirm the Keykeeper reduction +5 -> +2 is the movement card intended (rather than changing Thornscale's +4 house perk), and whether natural own-house passage knowledge is part of this pass.
4. Validate and choose actual additional common-room shortcut layouts; confirm the next room's learned passages stay permanently known and safe retry feedback as recommended above.

The core design is settled enough to implement once these recommended defaults are accepted; remaining numeric and layout tuning is explicitly provisional, not a claim of completed balance testing.

## 11. Exploratory balance simulation — 17 December 2026

**Evidence status:** completed offline simulations using a temporary copy of the real LAN engine, not a production implementation. Source branch observed at `832b901e3daaa33bde75dcfca51c8c1a5d2e85b3`; engine blob `46d0c24b25d67399f48f6b7bedd5f61445c7179a`, trials blob `3c4cd6ca12c6a89f0a844d4b077dca87d61ec11f`. No gameplay, versions, assets, or private data were changed in Git.

### Method and limits
- Four real engine-controlled wizard bots, one of each house, full castle shifts, both rings/courtyard layouts (alternating seeded games), existing modern trial bot policy, random starts. White-key award after ingredients was mirrored from the LAN wrapper. Results are complete races to the final potion.
- Scratch engine model: alternating Learned D10/D8; Mastered D10; two-space Precise Cast early-stop limit and optional non-stacking bank; Learned next-common-room passage / Mastered all-common-room passage over **existing** shortcuts; provisional own-house shortcut knowledge; Keykeeper +2. Other engine mechanics unchanged.
- Movement trio (Wand Mastery, Precise Cast, Secret Passage) pre-granted for every wizard, with one personal turn spent upfront per mastered spell. Cards pre-equipped; same-card cohorts intentionally allow duplicate cards for comparison, mixed-card cohorts use distinct cards. This isolates late-game equipment value; it excludes the cost of travelling to and actually learning the three spells, card discovery/availability, human mastery failure, new shortcut placement, the redesigned Blue Trial, new Insight, Protego, Shadow Step and Bounty effects, and actual family play. The goal-directed bot does not deliberately divert to collect beans. No simulated win rate is a prediction of a human family match.
- 216 same-card-control races (24 seeds each for eight cards plus no card) plus 96 mixed-mastery-policy races using Spellweaver (four policies rotated among houses, 24 exposures per house/policy). Then 96 mixed-card races per Spellweaver variant (12 layout/RNG seeds x 8 balanced offsets, 48 appearances per card, 12 per card/house). Matched seeds across variants, not independent pooled observations.
- Average movement allowance = sum of server roll allowances divided by actual movement rolls (not actual number of spaces travelled, not speed through shortcuts). Actual moves per turn include study turns and puzzle time, and do not measure distance saved by a secret exit. Win rate = wins divided by appearances; same-card cohort winner round is not a head-to-head card win rate.

### Highest average movement (same-card comparison; 24 races per combination)
All three movement spells mastered; Keykeeper +2. Every listed result observed from the scratch model.

| House | Magic card | Mean movement allowance/roll |
|---|---|---:|
| Goldbriar | Spellweaver | 7.75 |
| Embercrest | Spellweaver | 7.69 |
| Thornscale | Spellweaver | 7.54 |
| Moonmere | Spellweaver | 7.52 |
| Goldbriar | Swiftstep | 6.91 |
| Goldbriar | Second Wind | 6.80 |
| Thornscale | Swiftstep | 6.76 |
| Embercrest | Swiftstep | 6.71 |

| Equipped card (all houses pooled) | Mean allowance/roll | Average winning round of cohort |
|---|---:|---:|
| Spellweaver | 7.62 | 34.7 |
| Swiftstep | 6.70 | 36.9 |
| Second Wind | 6.55 | 39.0 |
| Roomrunner | 6.47 | 39.3 |
| Bean Alchemy | 5.90 | 41.8 |
| Keykeeper (+2) | 5.87 | 41.2 |
| No card | 5.75 | 42.7 |
| Hearthkeeper | 5.75 | 41.3 |
| Trial Charm | 5.74 | 41.3 |

House results aggregated across the same-card cohorts: Goldbriar mean 6.30 and 57 wins/216 appearances; Thornscale 6.29 and 44/216; Embercrest 6.24 and 48/216; Moonmere 6.05 and 67/216. Moonmere won most despite its lowest mean roll, demonstrating that movement alone is not the same as winning. Keep current house bonuses for now; no empirical reason from this restricted study to nerf Thornscale's +4.

### Mastery strategy comparison
96 races, all three spells Learned upfront, same Spellweaver card, one extra personal turn charged per spell upgraded. Policies rotated across all houses.

| Mastery investment | Mean allowance per movement roll | Actual spaces travelled/personal turn | Wins/96 appearances |
|---|---:|---:|---:|
| None (three Learned) | 7.36 | 6.06 | 27 (28.1%) |
| Wand Mastery only | 7.66 | 6.01 | 26 (27.1%) |
| Wand Mastery + Precise Cast | 7.84 | 5.99 | 20 (20.8%) |
| All three | 7.72 | 5.69 | 23 (24.0%) |

No study policy dominated this controlled experiment. Additional safe learning turns can offset advantages, especially late. These are not full natural-progression strategy results. The goal-directed bot did **not** intentionally bank any saved Precise Cast movement in these races; a separate targeted fixture verified that a roll of 8 moved six, banked two, then a roll of five produced seven and cleared the bank. This supports Phil's concern that Precise Cast may be underused until players deliberately choose Mystery Tiles or plan early stops. Treat its observed race benefit as unmeasured, not proof it is weak. Add bean-seeking/adaptive agents to the post-implementation test.

### Mixed-card head-to-head (current Spellweaver, proposed Keykeeper +2)
96 races, each card equipped 48 times, all players already hold three mastered movement spells. Equal 25% win rate is a reference point in these four-player races, not an acceptance threshold.

| Card | Mean movement/roll | Wins / 48 | Win % |
|---|---:|---:|---:|
| Spellweaver | 7.67 | 34 | 70.8% |
| Swiftstep | 6.58 | 20 | 41.7% |
| Second Wind | 6.55 | 17 | 35.4% |
| Roomrunner | 6.40 | 7 | 14.6% |
| Keykeeper (+2) | 5.90 | 7 | 14.6% |
| Trial Charm | 5.66 | 5 | 10.4% |
| Hearthkeeper | 5.74 | 4 | 8.3% |
| Bean Alchemy | 5.82 | 2 | 4.2% |

This deliberately favours established spellbooks and shortest-route travel, but identifies **Spellweaver** as the strongest sustained movement card. Three learned spells plus a permanent +2 per roll is much more valuable than situational +2 bonuses. The fastest observed roll allowance in the same-card and original mixed cohorts was 17, not the 20-space exceptional scenario discussed earlier. A theoretical 23 allowance assumes mutually unlikely travel and bean bonuses active together; do not present it as a routinely reachable legal roll.

### Spellweaver retune A/B/C/D
Repeat the identical 96 mixed-card race schedule for each alternative, changing ONLY Spellweaver's movement formula in the scratch engine. Four variants x 96 races plus the 312 initial comparisons = **696 completed formal races** (pilot/sanity runs excluded). All card comparisons use 48 appearances per card per variant.

| Spellweaver rule at three Learned spells | Mean allowance/roll | Wins / 48 | Win % |
|---|---:|---:|---:|
| Current: +2 every roll | 7.67 | 34 | 70.8% |
| Alternate +2, +1 | 7.13 | 28 | 58.3% |
| +2 if base roll <=3, otherwise +1 | 7.05 | 29 | 60.4% |
| Flat +1 cap | 6.68 | 24 | 50.0% |
| Swiftstep comparison in flat-cap experiment: +1 | 6.58 | 20 | 41.7% |

The flat +1 cap makes the two cards mathematically equivalent on movement when a spell is learned. The differing measured win rates reflect seed/opponent/path variability, not a unique advantage of the same bonus. The softer +1/+2 variants remain substantially ahead under the spellbook-preloaded control. A full simulation must incorporate the opportunity costs of visiting classrooms, learning, optional training/failure and getting the card before changing all other powers.

### Recommendations for Claude (design proposals, not approved implementation)
1. Keep D8/D10 Learned and D10 Mastered, one additional personal turn to attempt mastery, the proposed two-space Precise Cast carry and restricted common-room passages. The limited mastery-policy study does not justify a mandatory Gold/mastered path.
2. Keep the proposed Keykeeper +5 -> +2 change subject to Phil confirming the intended card; retain existing house and rare bean bonuses pending natural-progression tests.
3. **Approved balance change: Spellweaver (Phil, 17 December 2026).** Flat +1 movement on each movement roll when at least one spell has been learned; no increase for the second or third spell, nor for mastering one. In addition, while holding the card, the wizard may take one immediate retry of a failed mastery challenge per match, without spending a further personal turn. This retry applies only to mastery, not the initial learning challenge or ingredient trial; mark the use when retrying, retain Learned if the retry fails, and prevent resetting the allowance by swapping/re-equipping the card or reconnecting. The +1 cap was included in the 696-race study; the mastery retry was not and must be tested with actual mastery failure probabilities.
4. Do not buff or nerf the low-ranked nonmovement cards from this control alone. Trial Charm and Hearthkeeper confer contextual benefits; the bot does not intentionally hunt beans or use the new Bounty preview, so this experiment undervalues Bean Alchemy and future Bounty/Precise synergy.
5. Before gameplay sign-off repeat with actual lesson arrival, all seven spell variants/failed learning, genuine teacher activation and private clue/reward effects, and mixed routes/bean-seeking policies. Compare win rate by strategy with house/starting order rotated, spell/card pick rate, turns to finish, rewards, and actual spell acquisition cost; look for dominant paths rather than requiring equal peak rolls.

