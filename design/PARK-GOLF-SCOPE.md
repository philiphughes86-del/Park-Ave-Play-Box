# Park Golf — full scope (game 10, working title)

**Status (21 December 2026): first playable LAN build (0.1.0, Under Development) in the Arcade category.** Phil's answers to the six decisions (20 December) are recorded at the end. Not yet signed off after a physical playtest.

Park Golf is our first arcade game: top-down mini golf on the TV where **every player shoots at the same time**, balls crash into each other, and Mystery Boxes hand out pranks such as square balls, giant balls and barriers. Phones are slingshot controllers. Three themed areas of six holes give 18 holes; a new theme is one data file.

What exists on branch `claude/project-thread-3hq32g`:

| File | What it is |
|---|---|
| `games/golf/golf-physics.js` | The physics engine: fixed 240 Hz steps, walls, bumpers, ball-to-ball collisions with mass, friction surfaces, slopes, boost pads, ramps and jumps, tunnels, moving sliders and windmills, the cup (capture, lip-out), water, pranks. Pure and deterministic, runs in Node and the browser. |
| `games/golf/golf-courses.js` | Theme registry and all 18 holes as data (Football, Motor Racing, Christmas). |
| `games/golf/golf-render.js` | Canvas renderer that draws any hole from the same data, themed. Used by the mockups and the sandbox; the starting point for the real TV renderer. |
| `games/golf/golf-ai.js` | Walking-distance field to the cup and a shot picker. Used by the hole audit and later by bots. |
| `games/golf/golf-preview.html` | Playable sandbox: open it in a browser, pick a hole, drag back on a ball to shoot, try pranks, fire an 8-ball volley. |
| `games/golf/golf.test.cjs` | 6 tests: registry, add-a-theme, 8-ball collisions, determinism, pranks, cup and water. |
| `dev-tools/park-golf-audit.cjs` | Proves every hole can be holed in par or better with the real physics and that no shot can get stuck. |

Mockups (project files, `park-golf/`): `tv-1-aim.png`, `tv-2-volley.png` (a real physics frame), `tv-3-prank.png`, `tv-4-hole-intro.png`, `tv-5-scorecard.png`, `tv-6-course-select.png`, `phones.png`, `all-18-holes.png`.

## At a glance

| Area | Proposal |
|---|---|
| Name | Park Golf (working title) |
| Slogan | “Everyone putts. Nobody waits.” |
| Category | New **Arcade** category in the hub (first of its kind); falls back to Party games if we don't want a new tab |
| Players | 1–8 (bots fill in for testing); ideal 3–6 |
| Format | Solo stroke play; optional teams later (team score = best ball per hole) |
| Length | Quick 6 (one theme, ~10 min), Classic 9 (three holes from each theme, ~15 min), Full 18 (~30 min) |
| Presenter | New voice: **Clive**, a hushed, deadpan golf commentator who gets far too excited about pranks. One Voice 1; optional Voice 2 later for theme guests |
| Palette | Fairway green #2fbf71, night green #0c211e, flag gold #ffd43b, cream; each theme brings its own palette on the course |
| Screens | TV: one hole fills the screen, no camera movement. Phones: private slingshot controller, prank cards, scorecard |

## How a hole plays: the volley loop

The key decision: **simultaneous volleys, not turns.** Everyone aims at once, then all balls launch together. This is what makes 8-player mini golf fast (nobody waits through seven other putts), makes ball collisions happen constantly, and suits our polling network (each phone sends one shot per volley; nothing needs real-time streaming).

1. **Hole intro** (about 8 s): TV shows the whole hole with a dotted fly-through of the line, the hole card (number, name, par, hazards) and Clive's line. Balls sit on the tee in a row.
2. **Aim** (20 s default, host setting 10/20/30 s): each phone aims privately. The TV shows every player's live aim arrow in their colour, so the room can see who is aiming at whom. Lock in early or the clock locks your last aim. A player who never touched the pad takes no stroke that volley.
3. **Go!** The server simulates the whole volley the moment the last shot locks (13 ms on average for 8 balls; worst seen 49 ms), then sends the TV a recording to play back at 60 fps with trails, BONK! bursts, splashes and sound cues from the event list.
4. **Settle**: balls stop where they stop. Holed balls drop out. Water or out of bounds puts the ball back where it was hit from, plus one stroke.
5. Repeat until everyone is holed or reaches the **stroke cap** (par + 3; capped players score par + 4 and their ball is lifted with a little “picked up” animation).
6. **Hole result**: phones show your strokes, birdie/par/bogey and cash; TV updates the scorecard every three holes and after each theme.

An optional **Classic turns** mode (one player at a time, everyone else watches) can come later for 2–3 players; the engine already supports it because a turn is a volley with one shot.

## Phone controls

- **Slingshot pad** (main control): your ball sits in the middle of a big pad. Drag away from where you want to go; the arrow points the other way and a ring fills to show power. Release does not shoot; it just sets the aim, so a fumble never wastes a stroke.
- **Mini map** above the pad: the whole hole in the same orientation as the TV, your ball highlighted, your aim line drawn live. Other balls are shown faded.
- **Nudge buttons** ◀ 1° / 1° ▶ for fine aim; **Lock in shot** big button; your held prank sits between the nudges.
- Waiting phones show “Watch the TV”, a live mini map and the shared eight-button reaction row.
- Portrait first (390 × 844, 360 × 640, 430 × 932). Landscape is supported with the map left and pad right. Haptic buzz when the aim window opens and when you hit something hard.
- Accessibility: the aim line on the TV means children can be helped from the sofa; an optional **Assist** setting per player shows a longer guide line and bigger cup on their phone.

## Physics engine

**Architecture: the server simulates, the TV replays.** Our LAN client polls every 180 ms, so streaming positions live is not an option. Instead the server owns the only physics run: it simulates the full volley from the locked shots (fixed 1/240 s steps, extra sub-steps when balls are fast so nothing tunnels through walls), then publishes compact keyframes (30 fps, one `[x, y, height, spin]` per ball; 73 frames for a typical 2.4 s volley is about 14 KB). The TV interpolates to 60 fps. Moving obstacles are pure functions of a shared clock, so the TV draws windmills and sliders without any data. Reconnects just reload the last state; a TV that joins mid-volley jumps to the right frame.

What the engine models today:

| Feature | Detail |
|---|---|
| Rolling | Constant rolling friction per surface plus light drag. Fairway 520, snow 640, kerb 560, mud 1150, sand 1850, ice 135 (units/s²). Full power 1300 units/s rolls about 1600 units on fairway (one screen width). |
| Walls | Any polygon edge; bounce 0.72 with slight scrub. Low walls can be jumped. |
| Bumpers | Circles with bounce above 1 and a minimum kick (tyre stacks, snowmen, corner flags, baubles). |
| Ball to ball | Elastic collisions with mass, restitution 0.9, overlap correction. Big balls really barge; tiny balls fly. |
| Slopes and boosts | Force zones (terrace, banked hairpin, DRS strip, ski slope). Strong slopes keep a ball rolling until it leaves them. |
| Ramps and jumps | A ramp lifts the ball into the air; while airborne it ignores friction, low walls and water, and lands with a bounce. |
| Tunnels | Enter anywhere at any speed, exit at the far end with 90% of the speed (Monaco tunnel, the chimney). |
| Movers | Sliders (defensive wall, goalkeeper, safety car, lollipop man, reindeer) and rotors (turnstile, toy windmill) push balls using their own velocity. |
| Cup | Captures below 470 units/s; faster balls lip out with a deflection. A gentle slope round the cup pulls slow balls in. |
| Water / out | Ball returns to its shot position, plus one stroke. |
| Mystery boxes | Rolling through one gives that player a prank card. |

**Proof it works** (all from `dev-tools/park-golf-audit.cjs` and `games/golf/golf.test.cjs`, run 20 December):

- Every hole was solved by a search over real shots (240 aims × 10 powers per stroke) in par or better. Hole-in-ones exist on 8 holes but are rare (1–8 of 2,400 sampled first shots).
- 300 random shots per hole: none ran out the 14 s volley limit, none escaped the course; only Sleigh Ride sends balls into water (35 of 300, by design).
- Moving obstacles are checked for squeeze traps: each one either overlaps a wall or leaves at least 40 units (room for a Giant ball).
- 8 balls launched together on four holes: they collide, settle with no overlaps and stay in bounds. Same inputs give identical results.
- Single-ball shot: about 0.5 ms. 8-ball volley: 13 ms average, 49 ms worst over 90 volleys. Light enough for the laptop server.

| Hole | Name | Par | Best found | Aces in 2,400 first shots | Water in 300 random shots |
|---|---|---|---|---|---|
| football-1 | Kick-Off | 2 | 1 | 4 | 0 |
| football-2 | The Wall | 3 | 1 | 2 | 0 |
| football-3 | Corner Kick | 3 | 2 | 0 | 0 |
| football-4 | Penalty! | 2 | 1 | 2 | 0 |
| football-5 | The Terrace | 3 | 2 | 0 | 0 |
| football-6 | Trophy Parade | 4 | 4 | 0 | 0 |
| racing-1 | Starting Grid | 2 | 1 | 5 | 0 |
| racing-2 | The Chicane | 3 | 2 | 0 | 0 |
| racing-3 | Hairpin | 3 | 2 | 0 | 0 |
| racing-4 | Pit Stop | 3 | 2 | 0 | 0 |
| racing-5 | The Tunnel | 3 | 2 | 0 | 0 |
| racing-6 | Chequered Flag | 3 | 1 | 8 | 0 |
| christmas-1 | Snowy Start | 2 | 2 | 0 | 0 |
| christmas-2 | Candy Cane Lane | 3 | 3 | 0 | 0 |
| christmas-3 | Frozen Pond | 3 | 1 | 1 | 0 |
| christmas-4 | Santa’s Workshop | 3 | 2 | 0 | 0 |
| christmas-5 | Down the Chimney | 3 | 2 | 0 | 0 |
| christmas-6 | Sleigh Ride | 3 | 1 | 2 | 35 |

“Best found” is what the search found, not a guaranteed minimum; real players will do worse, which is what pars are for. Pars total 17 per theme, 51 for 18 holes.

## Courses: three themes, 18 holes

Every hole is a 1600 × 900 playfield: it fits one TV screen with no scrolling or camera moves, which is what lets eight people watch eight balls at once. See `park-golf/all-18-holes.png`.

**Stadium Field (football).** Red walls, striped pitch, packed red, white and green stands. No club crest, club name, player names or song lyrics.

| # | Hole | Par | Feature |
|---|---|---|---|
| 1 | Kick-Off | 2 | Three static defenders across the centre circle |
| 2 | The Wall | 3 | A sliding defensive wall in front of the goal; cup in the net |
| 3 | Corner Kick | 3 | L-shaped; bank off the bouncy corner flag |
| 4 | Penalty! | 2 | A goalkeeper slides across the goal mouth |
| 5 | The Terrace | 3 | Cup up on the terrace; the slope rolls you back down; counter-attack boost pad |
| 6 | Trophy Parade | 4 | Serpentine with a turnstile; cup on the trophy podium |

**Grand Prix (F1-inspired motor racing).** Asphalt, red and white kerbs, tyre stacks, grandstands. Generic livery, no F1 or team marks.

| # | Hole | Par | Feature |
|---|---|---|---|
| 1 | Starting Grid | 2 | DRS boost strip, tyre stacks and a sliding safety car |
| 2 | The Chicane | 3 | S-bend with a kerb island and a gravel trap |
| 3 | Hairpin | 3 | U-turn with banking that helps you round |
| 4 | Pit Stop | 3 | Cup in the pit garage; speed-limiter zone and lollipop gates |
| 5 | The Tunnel | 3 | Two separate halves joined by a tunnel guarded by a marshal |
| 6 | Chequered Flag | 3 | Oval round the island, or the risky ramp jump over the pit wall |

**Winter Wonderland (Christmas).** Snow, ice, candy canes, snowmen, presents, night sky with trees.

| # | Hole | Par | Feature |
|---|---|---|---|
| 1 | Snowy Start | 2 | Ice lane with a snowman guarding the cup |
| 2 | Candy Cane Lane | 3 | Zigzag of candy cane walls |
| 3 | Frozen Pond | 3 | Ice rink with three snowmen |
| 4 | Santa’s Workshop | 3 | Toy windmill between the workshops |
| 5 | Down the Chimney | 3 | Roof to living room through the chimney; reindeer patrol |
| 6 | Sleigh Ride | 3 | Ski jump over the river, or the long way over the bridge |

**Adding a theme or hole is data only.** A theme is one `registerTheme({ id, name, palette, prankNames, holes })` call. A hole lists `bounds`, `solids`, `bumpers`, `zones`, `movers`, `teleports`, `ramps`, `boxes`, `tee`, `cup` and `par` using a small set of shapes. The audit then proves it is holeable and trap-free, and the renderer draws it from the `kind`/`art` labels. New art for a new element kind is the only code. Candidate next themes: Pirate Cove, Space Station, Haunted House, Jungle, Halloween, Easter.

## Pranks

Mystery Boxes sit on every hole (one or two). Roll through one and you get a random prank card; trailing players are dealt better cards (rubber-banding). You hold one card at a time and play it during any aim phase; the TV announces it with a banner and Clive's line. Host setting: **Pranks Off / Normal / Chaos** (Chaos = a box at the start of every hole for everyone).

| Prank | Target | Lasts | What it does | Football / Racing / Christmas names |
|---|---|---|---|---|
| Cube ball | Rival | 2 shots | Square, tumbles at odd angles, high friction, dead bounces, harder to sink | Square Ball / Square Tyres / Ice Cube |
| Giant ball | Rival | 2 shots | 1.9× size, 3.4× mass: barges others, very hard to sink | Beach Ball / Monster Truck / Giant Snowball |
| Tiny ball | Rival | 2 shots | 0.6× size, a quarter the mass: gets knocked everywhere | Marble / Go-Kart / Snowflake |
| Ice ball | Rival | 1 shot | Friction × 0.3: rolls forever | Wet Pitch / Oil Slick / Black Ice |
| Glue ball | Rival | 1 shot | Friction × 2.6: stops short | Muddy Boots / Flat Tyre / Deep Snow |
| Wonky | Rival | 1 shot | Ball snakes from side to side | Swerve / Wonky Steering / Too Much Sherry |
| Shrink cup | Rival | 2 shots | Their cup is 60% size | Tiny Net / Narrow Garage / Stocking Filler |
| Reverse | Rival | 1 shot | Their phone aim is mirrored | Wrong Way Round / Reverse Gear / Topsy-Turvy |
| Fog | Rival | 1 shot | Their phone map goes blank (TV still shows it) | Floodlight Failure / Spray Out / Blizzard |
| Barrier | Place | 3 volleys | Drop a short wall anywhere on the course | Defensive Wall / Safety Barrier / Snow Wall |
| Puddle | Place | 3 volleys | A slick that spins balls off line | Rain Puddle / Oil Spill / Slush Puddle |
| Power boost | Self | 1 shot | 1.5× maximum power | Thunderbolt / Turbo / Rocket Sleigh |
| Ghost | Self | 1 shot | Pass through balls and barriers | Ghost Striker / Slipstream / Ghost of Christmas Past |
| Magnet | Self | 1 shot | The cup pulls your ball in from close range | Magnet Net / Tractor Beam / Christmas Magic |
| Bouncy | Self | 1 shot | Extra-bouncy walls and balls | Bouncy Boots / Rubber Bumpers / Bouncy Baubles |
| Shield | Self | 2 shots | Blocks the next prank aimed at you | Shin Pads / Halo / Earmuffs |
| Shockwave | Everyone | Instant | Shoves every resting ball a little | Mexican Wave / Sonic Boom / Avalanche |

All physics pranks are already in the engine and covered by tests (ice, glue, cube, power, giant barging, ghost, barrier, shrink cup). Reverse, Fog and Shield are phone or rules effects; Shockwave needs a small engine hook.

## Scoring and cash

Stroke play: lowest total strokes wins. Fictional cash, aimed at the economy note's “comparable cash per minute”:

| Source | Cash |
|---|---|
| Hole placing (by strokes, ties share) | £40 / £30 / £20 / £10, then £5 |
| Hole-in-one | +£50 |
| Birdie or better | +£15 |
| Prank landed (target finishes worse than par) | +£5 |
| Final placing | £100 / £60 / £40 (shared podium) |

Rough Classic 9 with four players: about £260 mean per player, in line with Survey Says (£304) and Cards (£191). Full 18 pays about double for twice the time. To be checked by simulation with bots before release. Stats: holes-in-one, birdies, best round per course, pranks played, BONKs. Awards: Sharpshooter (most birdies), Bulldozer (most collisions), Prankster, Water Magnet.

## Screens

**TV** (1920 × 1080 reference): logo top left, hole pill (hole, theme, name, par), aim clock top right (or “Waiting for Host”), the hole on the left at 1450 × 816, player rail on the right (Bloobie, name, status such as Aiming / Locked in / Holed, strokes this hole, total to par, held prank), Clive's caption bar along the bottom. The rail turns into the hole card during the intro. Scorecard and final results use the shared podium.

**Phones**: aim pad, prank card with target picker, watching with reactions, hole result. See `park-golf/phones.png`.

Both follow the Game Build Standard: no TV scroll at 1280 × 720 to 3840 × 2160, safe insets, 28 px+ key text, 44 px touch targets, shared keep-awake, full screen, Waiting for Host, turn haptics, reconnect without duplicates, ambient TV animation (crowd flicker, snowfall, heat haze), reduced motion respected.

## Standards checklist for the build

- Branded loading screen with about 12 rotating course-themed messages (“Mowing the pitch…”, “Warming the tyres…”, “Gritting the ice…”), presenter-name preparation, bounded fallback.
- Clive's opening (once per match), player introductions, per-volley commentary from events (aces, BONKs, water, lip-outs, prank plays), dialogue manifest `dialogue/golf.js`, prepared clips only, captions always on.
- How to Play: five TV pages (Aim together, Pull back to shoot, Mystery Boxes and pranks, Hazards, Scoring), host Yes/No offer like Vault.
- Original theme tune per area plus SFX: putt tap, wall clack, ball clack, bumper boing, cup rattle and drop, splash, crowd cheer / engine roar / sleigh bells per theme.
- Bots for solo testing using `golf-ai.js` with a skill setting.
- Save/resume between holes; rules version in `game-save.js`; registered in `launcher-inventory.js`.
- Content contract (2B): holes are the content. 18 holes; a Classic 9 uses 9; Quick 6 uses one theme. Rotate the mixed-9 selection so back-to-back games differ.

## Build plan

1. **Engine hardening** (done as a prototype): physics, courses, audit, sandbox, tests.
2. **LAN game shell**: `golf-lan.js` room engine (setup, intro, aim windows, volley simulation, results, pause, reconnect), host settings, bots, save rules, lobby registration as Under Development.
3. **TV renderer**: keyframe playback at 60 fps, trails, bursts, sound hooks, hole intro, scorecard, shared podium.
4. **Phone controller**: slingshot pad, mini map, nudges, lock-in, prank cards, reactions, results.
5. **Pranks and boxes** wired through the rules (hold one, rubber-banding, shield).
6. **Presentation**: Clive's dialogue pack, loading screen, How to Play, music, SFX, theme art pass (ChatGPT asset brief like Vault's).
7. **Playtest and balance**: real phones, pars, aim clock, cash simulation, readiness audit.

## Phil's decisions (20 December 2026)

1. **Both modes, chosen in settings.** Together (everyone at once, default) or Turns. In Turns the lowest total goes first; ties are random.
2. **Football theme is “Stadium Field”** in red, white and green. No club names, crests or songs. Hole 5 is now “The Terrace”.
3. **Presenter**: a hushed golf commentator. Phil will find the reference voice; Clive is the working name and `dialogue/golf.js` holds the fixed lines.
4. **New Arcade category** in the lobby, with room for more arcade games.
5. **Pranks can be switched off**, and cards are not all nasty: power-ups help the player (Double Power, Free Shot, Penalty Shield, Bigger Cup, Ghost, Magnet, Bouncy, Shield). Trailing players are dealt power-ups more often.
6. **20 seconds to aim** (10 and 30 also offered), and **everyone readies up** on their phone before the next hole.

## Risks

- Phones aiming a tiny ball on a small map: mitigated by the big slingshot pad, nudges and the TV aim arrows. Needs a real-phone test early.
- TV playback smoothness on the laptop: the renderer draws static scenery once and only balls and movers each frame; to be measured at 4K.
- Collisions at the tee when eight balls launch together: tee slots are spaced 24 units apart and the first volley often produces a big BONK, which we think is part of the fun; a staggered first volley is an easy switch if not.
- Pars are first guesses from the solver and need family playtest tuning.


## 21 December 2026 — approved course selection and backdrop art (0.8.0)

Supersedes the original six-hole/theme and ordered-mix prototype scope above. The shipped registry contains 54 unique holes, 18 in each of Stadium Field, Grand Prix and Winter Wonderland. Start game opens a shared course-selection stage before the existing Clive intro; choose a course with swipes, arrows or the four labelled buttons, and 9 or 18 holes. The host's selection is authoritative and shown to all devices; the normal ready-up gate remains. The default is Mix, 9 holes. Single-theme rounds play the front nine or full eighteen in course order. Mix draws 3 or 6 unique holes from the full 18 of each theme and shuffles the entire balanced list using the match seed; the order is not grouped by theme or original hole number. The legacy six-hole and full18 engine inputs remain supported for development/tests.

Original 1600×900 WebP overhead miniatures (football stadium, racing paddock and snowy woodland) are bundled as `assets/golf/course-{football,racing,christmas}.webp`. The new selection cards use the same images, with a three-panel Mix preview. The TV decodes each asset once and draws it within the existing cached static canvas layer; the original procedural scenery remains a missing-image fallback. Actual playable surfaces, collision geometry, physics, pranks, strokes, scoring and voice cues are unchanged. No new voice generation required. The course edition is development-only pending family playtest and exact-commit CI.

## 21 December 2026 — 0.8.2 visual and narrated hole briefing polish

Overhead art stays inside the course frame for clarity; the surrounding console for each hole now takes its own theme palette (dark red, charcoal or deep blue), including phone shells and mixed rounds. Winter edging is blue/white; candy-cane obstacles remain red/white. All 54 existing hole-specific fixed voice cues now describe real hazards and their effects; the TV shows a compact data-driven hazard guide and full caption while phones show the current briefing. The intro waits for the clip duration or a bounded subtitle-reading time before starting the aim clock, except an explicit host skip. The current round hole number stays in the heading rather than a fixed clip, as Mixed is shuffled. Voice manifest 0.4: 54 changed clips, 254 total, no new cues. Regenerate only changed audio in Voice Studio. Local 21 engine and 4 LAN tests passed; browser tests added, pending CI and a physical family test. No changes to hole geometry or rules.
