# Presenter release pass — 20 December 2026

Approved by Phil after the nine-game voice audit. Nova is the confirmed Vault Heist presenter. No scoring, puzzle, deck or save-schema change; this pass is about dialogue accuracy, variety and its delivery.

| Game | Host/lobby cues | Status |
| --- | ---: | --- |
| Survey Says! | 478 | Published bank protected; no wording changes. |
| Cards of Stupidity | 202 | Published bank protected; fixed/private/live answer model unchanged. |
| Don't Be A Sheep | 104 | Published bank protected; current special rounds, double-round award and blank penalty agree with the current rules. |
| Wizarding World | 534 | Published bank protected; reviewed grouped trial success/failure, modern puzzle/retry, errand, ingredient and reward narration. Physical pacing/voice check still needed. |
| Fortune Wheel | 459 | Published bank protected; existing dual-presenter event variation retained. |
| Lost in Translation | 101 (96 fixed + 5 lobby) | 36 new Sheila lines; passes, correct fallback, golden microphone, Showdown and final outcomes rotate. No hidden clue narration or timed-input gating. |
| CHAOS! | 115 | 77 new Carl lines; creature-specific public play, actions, defences, star milestones, treasure/treat, chaos challenge, turn and winner variation. |
| Vault Heist | 79 | 52 new Nova lines; concise step/module, warning, strike, security, briefing, success and lockdown reactions. Manual finish has a distinct cue. |
| Avalie's Adventure | 659 | One corrected fixed mango-prank line, ID retained. Other world and game scripts untouched. |

New fixed cue entries: 165, plus one changed existing line. Counts refer to authored dialogue entries, not distinct generated audio files or private question banks. Unchanged IDs/text/assigned voices are preserved. Voice Studio should generate only missing/changed text and publish the updated packs; the home-PC audio is not in Git.

## Delivery

Carl and Nova choose a bounded, highest-priority public cue at each state-change notification. Routine commentary cannot overwrite a more significant pending result. Carl's routine next-turn comment also yields to a recently delivered outcome. Nova's ordinary progress chatter is rate-limited so players can communicate. No unlimited audio queue, no response-window or countdown extension, no voice-dependent game RNG changes. Urgent new outcomes may supersede earlier commentary intentionally. Exact prepared audio/fallback wording matches captions. Ordinary phones do not get private speech requests. Rare host lines rotate across successive games in a room. Lost uses meaning-matched rotating fallback reactions when the exact revealed answer is not ready, and pass/mic reactions do not gate gameplay.

## Checks

- CHAOS!, Vault and Lost existing tests plus targeted regression cases: 51 tests passed on the pinned LAN source with these edits.
- Additional nine-game manifest and save-version checks: 14 tests passed. New manifest checks run in the ordinary LAN preflight.
- 84 seeded CHAOS! simulations, 2–8 bots, fast server clocks: 590 selected normal-star, 126 selected one-away, 61 selected treat and 84 winner cues all observed in TV state; all 2,407 selected cues reached a state-change notification in the separate trace. Compared with previous trace (628 normal star selections, no published normal star). Milestone and winner cues intentionally take priority over the generic star cue, so selection totals differ. These are server visibility tests, not sound playback.
- Local full preflight initially encountered missing shipped WebP fixtures (restored from the exact repository blobs) and the test environment's restricted network-interface enumeration. Local rerun uses a test-runner-only loopback fallback for that syscall; production code and CI are not altered. The full non-browser LAN preflight then passed under this local-only workaround.
- Physical TV/phone audio mix, pronunciation, exact installed recordings, voice-disabled captions and publisher generation checks remain home LAN acceptance items. No private content or assets are included in this pass.

Versions: CHAOS! 0.1.3; Vault Heist 0.2.2; Lost in Translation 0.3.1; Avalie's Adventure 6.6.65. Rules/save versions unchanged.
