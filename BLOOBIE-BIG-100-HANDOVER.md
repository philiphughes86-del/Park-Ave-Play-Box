# Bloobie Big 100 — handover to Claude
17 December 2026 · isolated feature branch `bloobie-big-100`

## Purpose and boundaries
Phil approved the expansion to **100 unlockable cosmetics plus 6 starters (106 items)**. This branch intentionally contains only avatars/ source, isolated tests and preview, and this handover. It is not deployed to multiplayer-lan. Claude owns shared UI, network, game integration, release and full CI. Reconcile against the latest LAN branch, do not overwrite its newer work or blindly merge any stale shared file.

## Content complete
| Slot | Unlockable | Starter |
|---|---:|---:|
| Paint | 7 | 0 |
| Static patterns | 16 | 1 |
| Animated patterns | 17 | 0 |
| Face | 9 | 1 |
| Glow | 12 | 0 |
| Reaction | 27 | 4 |
| Hat | 12 | 0 |
| Total | 100 | 6 |

40 additional unlocks: Honeycomb, Terrazzo, Retro Arcade, Knitted Wool; Digital Matrix, Shooting Stars, Colour Drip, Rainstorm, Aurora, Ocean Depths, Fireworks, Kaleidoscope; Smug, Determined; Soft Moonlight, Fairy Dust, Shadow Aura, Solar Storm; Cap, Beanie, Party Hat, Cowboy Hat, Top Hat, Pirate Hat, Chef Hat, Frog Hat, Wizard Hat, Rubber Duck, Astronaut Helmet, Golden Halo; Mic Drop, Mind Blown, Hide, Rocket, Earthquake, Popcorn, Sneeze, Balloon, Victory Flag, Slow Clap. No new paint styles.

Blue Neon, Green Toxic, Pink Aura and Ice Blue now Rare (previously Legendary), plus Rare Soft Moonlight and Fairy Dust. Shadow Aura and Solar Storm Legendary. Original rarity weights 40/35/20/5, pity protection, price, starter identifiers and owned items unchanged. All art is procedural SVG/CSS, no external images, JS animation loops or network resources.

## Files to integrate
- `avatars/cosmetics.js`: v2 mystery catalogue; `look.hat` defaults to `none`; `look.hatColour` defaults to `default` (original artwork). `mystery.equip(profile,'hatColour','#rrggbb',revision)` sets colour; `'default'` resets. Invalid values/revisions rejected; hat equipping still checks ownership. Hat colour is a free customisation, not an extra unlock. One saved tint is shared across hats; removing a hat preserves the tint. Existing profiles without fields normalise safely without a schema bump.
- `avatars/blob-renderer.js`: all new patterns, fills, glows, hats, expressions and reaction overlays. Hat colour affects only the per-hat mapped material; fixed accents such as eyes/beak/star/trim remain. Wardrobe hats are inside `.papb-wardrobe-hat` and can be suppressed with `PAPBAvatar.render(player,{hideHat:true})`; legacy hats stay separate. `opts.reducedMotion` stops animation explicitly; the adapter now uses `suppressIdleMotion` for legacy idle suppression instead, so legacy tokens may still react.
- `avatars/blob.css`: eight distinct animated patterns, four differentiated glow treatments, 31 named finite primary reaction motions, each a 2.5s one-shot, all also selectable for sheep and Adventure motion tokens. Normal Bloobies have bespoke overlay art for 18 reactions in addition to the existing wave/facepalm/tears/sleep/love art. No new recurring animation timers. Respect shared pause, noanimations and reduced-motion.
- `avatars/legacy-bridge.js`: forwards the render opts, separates historical idle suppression from actual reduced-motion preference.
- `avatars/big-100-patterns.test.cjs`, `avatars/big-100-emotes.test.cjs`: standalone tests.
- `avatars/big-100-preview.html`: open from feature checkout in a browser (relative JS/CSS). Browse all cosmetics, change base/pattern/hat colour, reset hat colour, toggle reduced motion and individually replay emotes. No shared server changes or player data needed.

## Shared integration checklist (Claude)
Inspected current LAN source 17 December; line numbers may drift. Do not simply copy the entire old branch over LAN.
1. **index.html** `bloobieTabs` / `bloobieScene`: add Hats tab (when owned), No hat (none) option, Hat colour picker (reuse accessible pattern palette and add Original style reset). Only show colour picker for equipped hat. Send through existing `pavEquipBloobie('hatColour',value)` with revision; preview using `avatarMarkup` and `look.hatColour`. Check 16-colour palette and optional valid custom hex UI if desired. Mystery reward preview already spreads look and assigns reward slot, but verify hat reveal + My Bloobie destination and unread badge.
2. **server.js** `bloobieSeen` currently allowlists face/pattern/paint/glow/reaction; add hat. Existing `bloobieEquip` delegates to boxes.equip so handle new slots via updated module, keep player-only lobby restrictions, and verify persistent profile/reconnect + public roster look. Existing `bloobieReact` validates current four equipped IDs, so no additional allowlist should be needed there. Retain 2500ms cooldown and paused rejection.
3. **lan-client.js** `paintBloobies` destructures pattern, face, glow, paint, patternColour to build signature; add hat and hatColour, and account for game-specific suppression in signature/cache path. The default-look shortcut must require no hat. Ensure TV/phone redraw on changed hat or tint and no repeated DOM replacements at identical snapshots. Retain Wizard's built-in .ww-wizard-hat independently. Where Wizard/Adventure uses alternate character art, do not add wardrobe hats; where Wizard/Adventure uses actual Bloobie SVG in game, pass hideHat:true or remove only .papb-wardrobe-hat in those match surfaces (including live refresh). Normal lobby and My Bloobie unaffected. Keep trophies/crowns independent. Check overlays layering at small TV token sizes.
4. Reaction mapping: catalogue now has 31 (4 starters + 27 unlocks). Client picker/reward routes generally use catalogue. Audit all game-specific reaction whitelists, captions, adventure bridges, sheep and Wizard rendering so all 31 equipped reactions trigger. Alternative characters should use respective CSS body motion rather than Bloobie-only SVG props, and must not receive cosmetic hats. Check whether dedicated alternate-character motion styles override the common CSS.
5. **tests/experience.test.js** existing economy test hardcodes 66 items, 60 opens and 5,900,000 spent; change to 106, 100 unique opens, 9,900,000 spent (existing lifetime 10,000,000 sufficient). Preserve free gift, uniqueness, exhaustion, wallet, locked/wrong-slot, duplicate reactions checks. **tests/lan.browser.test.js** existing "All equipped emotes have unique finite animations" assertion hardcodes 21; update to 31, retaining all duration, cross-surface equality, expiry/reduced-motion checks. Add real rendered preview assertions per new prop plus game hat suppression and live tint redraw. Search other hardcoded counts and rarity expectations. Add standalone avatar test commands to `dev-tools/lan-preflight.cjs`; shared preflight currently does not run them.
6. Test actual rendered emote comparisons across all 31; verify `data-bloobie-react` expiry restores chosen face and cycle and pause behavior. Local branch tests prove 31 unique keyframe names and distinct exact keyframe bodies, not human-perceived visual uniqueness. Check actual phone & TV (smallest avatar token; 2–8 players), Wizard performance and stress test: numerous dormant SVG prop nodes are display:none; ensure no expensive animation/layout while inactive. Check animations don't clip and hats coexist with champion trophy. Check original 8 glows remain visible and Rare drops now attainable.
7. Reconcile versions/release metadata as required by current LAN standards, run complete preflight + browser/Windows release CI on exact integrated SHA. Do not rely on feature branch status as release approval.

## Emote visual audit intent
| Emote | Distinguishing motion / art |
|---|---|
| Jump | Two vertical hops |
| Dance | Side step with music notes |
| Spin | Two upright full rotations |
| Cheer | Upright celebration + confetti |
| Swing | Pendulum tilt |
| Rolling laugh | Rolls onto both sides |
| Chuckle | Small quick shoulder bobs and half smile |
| Oops | Startle, nervous tilt and sweat |
| Gasp | Tall recoil, wide open O mouth |
| Rage | Tight angry trembling, red steam and eyebrows |
| Disappointed | Long slumped sigh with air puff |
| Love it | Gentle pulse with rising hearts |
| Cry | Uneven sobs with tears |
| Dizzy | Waning, irregular side stumble with circling stars/spiral eyes |
| Sleep | Lean, eyes closed and Zs |
| Wave | Visible oscillating hand |
| Bow | Deep forward squash/lean |
| Facepalm | Hand moves onto face |
| Flex | Wide pose with flexed arms |
| Backflip | One airborne reverse rotation |
| Melt | Compresses down to a puddle and reforms |
| Mic Drop | Lean then tumbling microphone |
| Mind Blown | Rapid upward recoil with starburst |
| Hide | Shrinks and covers eyes with hands |
| Rocket | One high launch with exhaust then lands |
| Earthquake | Rapid broad side-to-side shocks with crack marks |
| Popcorn | Toss popcorn kernels from tub |
| Sneeze | Wind-up, forward lurch, tissue and puff |
| Balloon | Slow inflation and lift, visible balloon |
| Victory Flag | Raises and waves chequered flag |
| Slow Clap | Deliberate two-hand claps |

## Validation done on feature branch
- Node syntax checks for cosmetics, renderer, adapter.
- `node --test avatars/cosmetics.test.cjs avatars/big-100-patterns.test.cjs avatars/big-100-emotes.test.cjs`: 7 test results passing including legacy unit tests. 100-item exhaustion/unique reward/wallet check also passed.
- Parsed 106 generated SVGs with XML parser, no duplicate SVG IDs. All 12 hat tint targets, hideHat behavior, validated persistence, 31 primary emote selectors/different exact body motions tested.
- Local Chromium launcher is unavailable (wrapper present but executable missing); no actual browser, physical TV/phone, stress or full LAN preflight verification. Preview gallery implemented but visually unverified. Shared tests intentionally unchanged because Claude owns shared files, and known old count assertions must be updated during integration. All 40 additions implemented at cosmetic-content level, not integrated/released.
