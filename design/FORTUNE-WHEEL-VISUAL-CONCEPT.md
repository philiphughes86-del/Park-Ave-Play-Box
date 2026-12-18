# Fortune Wheel — proposed visual redesign (18 December 2026)

**Concept only, awaiting Phil's approval.** Do not change mechanics or production content in this pass. Current LAN inspected at 2e57b746af61a981d593f058e3e3460a7053c197. Existing engine: 12 wedges, 8 round variants, special tags, bonus finale, round/banked points, server-authoritative spin position and timing. Current game version in prior audit 0.6.0. Keep presenter voices pending audition.

## Visual identity
Premium modern gameshow console: deep wine/burgundy #351323 / #170E19, warm champagne gold #F5D382, teal #169F9B, ivory #FFF4DC. High contrast; teal/red teams retain assigned identity, not colour alone. Reuse Plus Jakarta Sans, Bloobies, shared menus, footer, subtitle area, tactile button language and results. Use existing logo if installed, not a TV franchise's art. No copy of any branded set.
Research references for principles only: brightly lit radial wheel and clear focal object (https://jordanhass.com/podcast/spinthewheel); modular readable letter board and deliberate spacing (https://www.buzzerblog.com/2023/12/29/first-details-of-wheel-of-fortune-uk-and-jeopardy-uk-released/). Original layout, shapes and palette; no third-party assets required.

## Shared TV layout
- Header: logo, named round + count, timer only where applicable, current state.
- Oversized central puzzle board: separate ivory bevelled tiles with dark letters, hidden tile has no glyph; reveal flips or lights up briefly. Word boundaries via gaps, wrap only whole words; fit hardest long puzzle. No grid of unused cells; preserve punctuation and authoritative masked data.
- Compact score pods with Bloobie, round and banked points clearly distinguished; highlight active player/team. Fit 8 players without reducing below sofa legibility.
- Oversized circular wheel dock: upper half deliberately visible at bottom during spin/choose and existing permitted phases; fixed top-centre pointer, physical segmented gold rim, subtle click pegs, real radial labels and crisp text. Render dynamically from existing WHEEL, tags and index/offset, not baked artwork. Width responsive; no overflow or controls on TV. Preserve spin timing and exact authoritative landing. All tagged/special wedges must be distinguishable; label BANKRUPT/LOSE TURN clearly, not by colour alone. Temporarily show result as unambiguous points or effect.
- One subtitle region, avoid duplicate caption/status, distinguish waiting for host. Quick Solve/finale use board-focused layout without wheel per engine. Retain intro/guide/awards stage.

## Phone layouts (phase-specific)
Compact shared player name/Bloobie/cash header, round/timer, fixed shared bottom controls and independent host menu. No repeated logo during gameplay.
1. Choose: compact board and bank/round points; accessible buy-vowel, solve, conditional Bank & Pass; large lower dock wheel swipe/tap. Keep only available actions enabled.
2. Spin: wheel animates with matching authoritative landing; disabled input.
3. Letter: landed points, board, large consonant keyboard; used letters disabled; no vowel mixed in. Reuse ABC/QWERTY preference.
4. Buy Vowel: optional local focused selection state with cost and five large keys, cancel; only affordable unused vowels enabled. No new game phase required.
5. Solve: board, answer field and shared keyboard, explicit submit. Keep input visible and preserved through polling.
6. Watching: board, current player and concise waiting state, no interactive controls or useless wheel taking space. Host can still operate shared room.
7. Round complete: revealed puzzle, earned/banked points, progress and shared results. Adapt existing rescue, gamble, Quick Solve buzz, bonus picking/finale to dedicated focused controls.

## Acceptance
The mockups are visual directions, not screenshots or approved gameplay. They may show illustrative values and condensed labels; actual state/eligibility comes from current server. No rules changes. Check 1280×650/720, 1920×1080, QHD/4K, portrait 360×640/390×844/430×932 and landscape controllers; long puzzle, long names, all modes and 8 players. Existing tests must retain authoritative spin and phase/privacy checks. Inspect physical TV/phone before sign-off. Integration after design approval, following newest LAN architecture. Do not disrupt Claude's other title work.


## Phil's visual feedback — 18 December, follow-up
- TV layout approved as direction; phone storyboard layout approved broadly, but styling must use current shared console rather than replicate concept styling exactly.
- A bottom-docked half wheel around 95% of TV width. Make the visible arc sufficiently tall that labels stay legible all the way through rotation, not just at the pointer. Prefer original gold rim, click pegs, distinct high contrast colours, large stacked/radially aligned numbers upright from top centre towards hub; no branded reference artwork or exact commercial layout. Keep board and player strip above, one caption region.
- Target approximately 24 sectors including a high-value jackpot closely flanked by two narrow Bankrupt strips; repeat numeric values, ordinary Lose Turn, regular Bankrupt risk and removable bonus/prize cards placed over numeric wedges. Use an original sector arrangement and existing rewards; exact jackpot payout, probabilities and tag availability still need confirmation. Server weighted arc selection and renderer must use the same sector geometry, including narrow strips; do not treat thin strips as equal probability or move the wheel to a false label. No outcome changes from swipe speed. Keep special tags as a card overlay without covering the base points; consume only on a successful consonant. Validate payout/bankruptcy rates and Glory balance before release.
- Endgame: server detects whether actual unrevealed puzzle consonants remain, not all unused alphabet consonants. Broadcast only a boolean/notice, never reveal hidden letters. Disable spin when only vowels remain on phone and reject forged spin commands server-side; show a clear TV/phone instruction. Choice pending: allow affordable vowel buys as well as solve, or require solve. Keep quick/finale rules unchanged and ensure bots follow the same restriction.

### Current round types (verified from engine at f565307912a870f331f34ffef9188f88c8241f38)
A 3- or 5-round game picks that many different round types randomly from eight; optional finale follows if exactly one leader has positive banked points. No need to enable all eight today.
- Classic Solve: spin for points per matching consonant; optional vowel purchase for 250 round points; solve to bank own round points +500.
- Quick Solve: reveal one distinct letter every three seconds; first eligible player to buzz can solve; incorrect/timeout removes that player/side from further attempts in this round; correct solve wins 750 points.
- Spin & Solve: same as Classic, extra Bank & Pass button moves current round points to permanent bank, passes turn; normal solve still pays own round points +500.
- Double Trouble: numeric wedges doubled, an additional wedge becomes Bankrupt; usual solve rules.
- Mystery Wheel: six random bonus tag cards on preselected wedges; BOX (demo box), GAMBLE (keep points or 40% chance of +5,000 otherwise bankrupt), FREE SPIN (rescue once after ordinary lost turn), DOUBLE UP (next successful consonant doubled), GOLDEN TICKET (up to two tickets, +1,000 finale prize each), BONUS (+1,000 round points). Tags claimed/removed when hit consonant; current GAMBLE card resolved before removal. All other variants currently have no overlays.
- Letter Rush: active choice timer capped at 12 seconds (normal or shorter timer if configured); standard letter/solve values.
- Blind Fortune: broad category until at most 60% of answer letters remain hidden; then precise category revealed.
- High Stakes: 1.5× numeric values (rounded to 50), extra Bankrupt and vowels cost 400.
- Fortune Finale: sole positive points leader chooses 3 consonants and 1 vowel after RSTLNE (pre-revealed); 30s to solve for 1,500 plus golden ticket bonuses.

These details explain current behavior, not a proposed change to round mix. Before redesign of rules agree which variants to keep, whether overlay cards appear in every round or enhance the mystery variant, and jackpot scoring. Visual layout and endgame guard must not change private puzzle banks, unrelated games or shared player identity.
