# Economy balance — 12 December 2026
Four players, 2,850 completed simulated matches. Cash is fictional. Real LAN history and private content were not accessed.
 
| Game / world | Matches | Mean per player (£) | Mean match-highest (£) | Highest observed (£) |
|---|---:|---:|---:|---:|
| Survey Says | 300 | 304 | 529 | 1475 |
| Cards of Stupidity | 400 | 191 | 322 | 537.50 |
| Don't Be A Sheep (before adjustment, new awards) | 1000 | 574 | 788 | 1100 |
| Fortune Wheel (demo) | 400 | 287 | 815 | 2200 |
| Adventure: Rainbow Classic | 150 | 302 | 450 | 675 |
| Adventure: Demon Hunters | 150 | 253 | 405 | 700 |
| Adventure: Capybara Paradise | 150 | 277 | 430 | 675 |
| Adventure: Pineapple Sponge | 150 | 407 | 574 | 850 |
| Adventure: Duck Splash | 150 | 260 | 391 | 600 |
 
## Method
Actual repository JavaScript engines evaluated in a seeded JavaScript harness. Cards: 10 rounds, four bots with random choices/votes. Sheep: 10 synthetic rounds, independent responses (60%, 22%, 11%, 5%, 2% missed), including special rounds; use real resolve, podium and new LAN award logic. Survey: five rounds plus Golden Five, two teams of two, stubbed DOM/timers; random buzzing, 70% main answer success, 60% steal success, 90% valid finale answers biased towards common answers. Survey run preceded removal of one non-cash team-award category. Fortune: actual bot AI, demo bank, three rounds and bonus. Adventure: default board size, last-player end mode, random eligible targets, five worlds. Mean total movement attempts: Classic 72, Demon 55, Capybara 55, Pineapple 129, Duck 38. All simulated matches completed. Retired Dice Bluff excluded from active catalogue.
 
## Decision
Sheep was the clear outlier. Halving round winnings and penalties while keeping placement and award prizes unchanged projects mean £312, mean match-highest £439, sample maximum £600 on the same 1,000 games. Implemented in 1.0.3 including reviewed rounds, guides, payout tests and Rich script version 3.2. Existing historical earnings untouched. Regenerate changed money lines.
 
No measured human duration is available from fast simulations. Compare actual minutes played against cash earned per player in family testing before adjusting other games. Fortune Wheel has a long payout tail, but the prototype is demo-only and not counted in family Glory. Consider reducing its largest wedges only after testing real puzzle durations. Pineapple has longer races, so higher per-match earnings may be appropriate. Goal: comparable cash per minute, not identical cash per match. All game figures are sample estimates, not theoretical maxima. 
