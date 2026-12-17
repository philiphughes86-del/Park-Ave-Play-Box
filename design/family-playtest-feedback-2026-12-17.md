# Park Ave Play Box — Family playtest feedback

**17 December 2026 | Phil's evening family playtest | Implementation handover for Claude**

Status: reported family feedback, not fixes already implemented. This is a separate companion to [Wizarding Spell Mastery & Blue Trial](wizarding-spell-mastery-and-blue-trial.md), which contains the agreed Wizarding redesign, the balance simulations and approved Spellweaver change. Read the current `multiplayer-lan` branch and PROJECT-HANDOVER.md before implementation. Continue from the latest code rather than reverting the recent phone redesigns. Follow the project's publish-first release policy for approved implementation, with updated regression tests and real-device retest.

## Priorities

| Priority | Game | Issue |
|---|---|---|
| P0 — blocks play | Avalie's Adventure | Persistent TV flicker in every world; game currently unplayable on the TV |
| P1 | Cards of Stupidity | Weak adult content and recognisably poor Rando submissions |
| P1 | Cards of Stupidity | Two-answer custom entry missing; trade timer waits after everybody finishes; inconsistent generated speech |
| P1 | Wizarding World | Unreliable spell and Blue Trial gesture recognition — use the separate agreed design |
| Preserve | Wizarding World | Excellent new player screens — Phil is very happy with these |

## 1. Cards of Stupidity

### 1.1 Trade phase should end as soon as everyone is ready

**Reported:** The trade remains on-screen for the full 30 seconds despite all players having traded.

**Required behaviour:** Keep the existing 30-second maximum and deliberate confirmation (including Keep hand with no swaps). Once every eligible player has locked their trade/keep decision, immediately transition to the existing new-card deal phase. Do not wait for the deadline. Rando should also submit/complete its automatic trade or keep decision. Unconfirmed players still have the remaining timer; preserve timeout and host advance behaviour. Do not change the existing rule that played and traded cards are only replaced at the subsequent deal.

**Validation:** Test 2+ eligible players as appropriate to the live game, human-only and mixed human/Rando cases, all keep, mixed keep/trade, all trade, slow/disconnected player timeout, repeat confirmation/reconnect and no duplicate deal. Retain deal presentation and Jack's narration pacing.

### 1.2 Rando needs better judgement and more human-like submissions

**Reported:** The family often recognises which entry belongs to Rando. Its answers frequently do not fit the prompt.

**Required behaviour:** Improve Rando's card selection using the actual question, its available hand and slot-specific rules. It should prioritise grammar, semantic fit, natural phrasing, coherent combinations and deliberate adult humour over unrelated random cards. For two-slot prompts evaluate both cards together in their correct slots. Maintain valid colour/type restrictions, anonymity, variety and some human-like unpredictability; Rando should not always choose the highest-scoring candidate or consistently win. Do not give it extra cards, hidden human selections or the ability to cheat. Avoid relying on a live external generation call for every round; prefer a lightweight suitability/tagging scorer or equivalent robust mechanism, with a legal fallback.

**Validation:** Check a representative private set of one- and two-slot prompts across allowed colour combinations. Audit semantic/grammar fit as well as mechanically valid submissions. Run blinded examples where a reviewer cannot trivially identify Rando, and confirm it neither stalls the round nor sees other players' private inputs. Compare weak-answer rate and bot win distribution before/after; human judgement is still needed for humour.

### 1.3 Live voice generation for typed answers

**Reported:** Jack's speech for custom typed words/answers often sounds poor. Phil wonders if the game is rushing generation.

**Required investigation:** Inspect the actual dynamic voice pipeline and playback readiness before deciding the cause; this is a symptom, not a diagnosis. Check generation queueing, clips being accepted before they are fully written/ready, text normalisation and pronunciation, short/long text, punctuation, audio truncation, concurrent answer requests, stitching and failed-generation fallback. Generate custom answer speech as early as safely possible once that answer is known, preserve anonymity and reveal order, and reuse exact valid clips. If not ready by the reveal, use a short existing holding line or bounded subtitle-only/generic fallback rather than clipping speech or blocking play indefinitely. Keep fixed banked dialogue separate from genuinely live typed content. Do not unnecessarily regenerate the existing voice pack.

**Validation:** Audition actual generated single- and two-answer lines on the local voice engine, including longer and awkward text; confirm audio completeness, natural timing, no overlapping reads, no premature answer reveal, correct subtitles and graceful fallback. Measure generation versus reveal latency before/after. Real listening is required; passing an automated check is not proof of improved voice quality.

### 1.4 Write your own answer for two-card questions

**Reported:** On a Play Two Cards question the player cannot type two separate answers.

**Required behaviour:** The Write your own flow should provide two independently selectable input controls for two-slot prompts. A player can enter an answer for each permitted slot, edit either one without overwriting the other, and mix a typed answer with a legal hand card where permitted. Display an assembled preview with each answer in the correct blank, followed by the existing Lock in action. Single-slot entry remains unchanged. Custom answers must obey the actual permitted slot/colour rules; do not accidentally allow impossible red/green/white combinations. Preserve the shared player keyboard, portrait/landscape usability, privacy and ability to return to the hand.

**Validation:** Two typed answers, one typed plus one selected card in either order, back/edit without losing the other slot, empty/invalid input, reconnect and server validation. Confirm both answers are revealed in the correct slots, with correct captions and Jack's dynamic audio.

### 1.5 Major editorial improvement — adult card content

**Reported:** Many cards are unfunny, insufficiently rude or dark, and feel like disconnected random words. The family constantly trades these cards out. The existing content is not delivering the intended appeal of the game.

**Creative direction:** This is explicitly an **adults-only** family party game, intended to be very rude, filthy, outrageous, awkward, irreverent and darkly funny, with original UK-friendly humour and punchlines that genuinely work in multiple prompts. Aim for uncomfortable, absurd and borderline comedy rather than safe, bland filler or arbitrary combinations of names/nouns. Preserve the agreed boundaries: adult content only, no sexual content involving minors, no hate or targeted abuse. Do not copy commercial card game wording or question/answer banks.

- Review question and answer decks together, not just increase the counts. Remove/rewrite low-value cards, repetitive vague nouns and weak prompts; add strong short punchlines and flexible phrases as well as some specific setups.
- Ensure red character cards have a recognisable comic premise, personality, stereotype of a fictional role or funny description rather than a large pile of unrelated celebrities whose names are interchangeable. A few recognisable cultural references are fine when the joke actually works.
- Respect the established card distribution and colour/slot restrictions. Two-part prompts must have a useful variety of coherent red/green/white combinations, without frequently producing throwaway rounds. Keep UK cultural accessibility, including appropriate Scottish, Welsh and Irish flavour without targeted hate.
- Test content by assembling random legal hands across the prompt library and measuring how frequently players have multiple plausible funny submissions; use this to triage weak prompts and cards. Rando quality and deck quality are connected. Validate grammar and slot compatibility as well as editorial quality; human playtest assesses whether jokes actually land.
- Phil enjoys playing without spoilers. Show only a small hand-picked demo sample for sign-off and keep the full playable bank unseen/private, following the existing private pack/rotation and local install workflow. Do not publish private production packs, voice samples or family data in Git. Update fixed voice manifests for new/changed content while keeping unchanged clip IDs and recordings.

**Acceptance:** Demonstrably fewer throwaway submissions/trades, substantially stronger adult tone and varied replayable prompts. Provide content audit counts, compatibility results and a small spoiler-safe demo only; family playtest is the final humour check.

### 1.6 Red character cards that represent the players

**Requested:** Add a couple of red character cards representing a player in the current game. When such a card is played, the submitting player chooses which player's name it represents. We already have questions involving players; this adds the player's name as a flexible character answer.

**Proposed flow:** Add two generic player-name red wildcard cards to the deck. A wildcard behaves as a legal red character in a compatible slot. On selection, show a compact current-player picker; insert the chosen player's display name into that slot's answer preview. Changing the chosen player must not affect the other card/slot. The submit action captures the selected player ID server-side, validates that they are a legitimate match participant, and resolves/snapshots the name for that round. Changing/resetting the card selection cancels the unused choice, not the other pick. A name-based card is not an extra free card and is not an unrestricted wildcard for other colours. Decide the exact self/Rando eligibility convention with Phil if needed; default suggestion is to allow any eligible participant, including yourself when appropriate.

Keep submissions anonymous until the existing reveal/author ceremony; the chosen name is an answer, not proof that person submitted it. Rando can choose a sensible eligible name when it legally holds such a card. Support dynamic prepared names/subtitles via the existing private voice pipeline, never publish family names in the content pack.

**Validation:** Two wildcard cards present at expected deck frequency; single/two-slot legal red placement and invalid colour rejection; choosing, changing and removing a player; render/narration of the chosen name; no author leak; disconnected-player/roster and reconnect handling. Ensure it respects normal draw/trade rules.

## 2. Avalie's Adventure — TV flicker (urgent release blocker)

**Reported:** Unplayable on the actual TV. The screen continually flickers as if repeatedly trying to load content. It occurs across **every world**, not only one theme.

This is a critical physical TV regression. Investigate before further polish or marking Adventure final. Preserve Phil's approved phone redesign, all five worlds, game rules and assets; do not merely remove all animations or revert unrelated work without isolating the culprit.

**Investigation plan:**
- Reproduce on current LAN TV display rather than only a standalone preview. Test an actual match with normal polling, both idle/waiting and during roll/move/reveal transitions, all five worlds, especially the physical 4K TV presentation. Ask Phil for a short video/diagnostics log if needed to distinguish whole-frame blackouts from reload/flicker.
- Check shared TV rendering/iframe lifecycle, repeated reload or cache-version mismatch, state poll and reconnect updates, unnecessary full DOM/SVG rebuilds, asset/image decode/fallback loops, layer visibility changes and game gate transitions. Inspect the recent camera glide/compositing and phone-layout changes for unintended shared display effects; these are hypotheses, not established causes. Use the existing `?glide=0` diagnostic comparison where available, without assuming glide itself is the cause.
- Check TV console, HTTP/poll history, display-health FPS/long frame data and asset requests. Determine whether the game is reloading, repainting a full board, toggling layers, or showing a transient blank frame. Verify cause with a controlled A/B and apply a targeted fix.
- Preserve separate authoritative TV/phone roles, stable scene content across identical/incremental state updates, ability to reconnect, all movement animations and local optional asset fallbacks. Use stable render identity and avoid rebuilding expensive layers unless the data actually changes.

**Acceptance:** Stable TV scene while idle, waiting on phones, rolling and moving; no repeated iframe/page reload or blank/flicker between ordinary polls; no regression in gameplay, phone controls or animations. Browser regression across all worlds, representative 4K and lower resolutions, longer stability run with several clients; physical family TV recheck remains essential. Automated headless frame-rate checks alone cannot sign this off.

## 3. Wizarding World

**Positive feedback:** Phil described the new player screens as amazing and specifically praised the work. Preserve those screens and their navigation, landscape/portrait behaviour, My wizard/Map/Errands presentation and existing artwork style.

**Reported:** The previous handwriting detection was inconsistent, regularly rejecting a gesture as too large or unrecognised. The Blue Trial's fallback tap-shape option helps but does not address the desired challenge; lesson colour-selection currently feels arbitrary or too easy.

**Agreed resolution (do not implement the older rough alternatives from the playtest notes):** Use the separate [Wizarding spell mastery and Blue Trial design](wizarding-spell-mastery-and-blue-trial.md). That document supersedes the original suggestion to simply connect a static shape or use a colour-clue lesson:

- Blue Trial: remember the animated rune sequence, then select the shapes and colours; Easy four shapes only, Medium five shape/colour pairs, Hard seven pairs. Restore star and genuine failure.
- Classroom learning: continuous Wand Weaving through glowing targets, with a harder mastery challenge and permanent trail, not unreliable freehand recognition.
- Learned/Mastered spell progression, optional upgrade costs, all seven abilities, map classroom information, Glory records, approved Spellweaver retune and balance study are detailed in that document.

Implement and test the two documents together where appropriate, but treat the detailed spell/trial document as the authoritative rules for Wizarding. Do not reopen approved phone UI or reintroduce freehand lesson detection as the default.

## Release and verification checklist

- Treat Adventure TV flicker as the immediate blocker. Cards was previously marked finalised, but these family issues warrant a targeted reopening/retest before claiming final readiness; do not silently mark the current playtest as signed off.
- Implement the approved fixes and improvements on `multiplayer-lan` from current live source. Preserve private assets/content and unrelated game changes. Follow actual version/rules/save compatibility policy; distinguish UI-only fixes, rule changes and content changes.
- Update outdated tests and add regressions for trade completion, two-answer custom slots, player-name red cards, Rando legality and suitability, voice fallback/ordering, and Adventure stable display updates. Use the separate Wizarding acceptance checklist for the new mechanics.
- Run targeted simulation/CI and longer TV stability checks as appropriate. Report exact published commit(s), true test outcomes, missing assets/voice generation, remaining decisions and physical LAN retest requirements separately.
- Nothing in this document asserts that any issue has been fixed or that a new family-play build has been tested.
