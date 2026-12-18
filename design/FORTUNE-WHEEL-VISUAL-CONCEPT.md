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
