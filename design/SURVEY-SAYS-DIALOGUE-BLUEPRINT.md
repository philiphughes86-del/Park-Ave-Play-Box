# Survey Says! — Jerry & Janine dialogue blueprint v1.0

Status: proposed authoring specification, not runtime implementation. Existing LAN visuals and rules stay unchanged. The voice-system work is independent. Source review: multiplayer-lan index.html v0.21.2 (blob 46a3db843b36b3ea71cf7a3461c5628cc64db082), survey-engine.js. These are original lines, not quotations or an attempt to replicate a real performer's voice. All names/answers/scores below are placeholders or synthetic examples; no production questions.

## 1. Casting and performance

Jerry (main host): observational comic, curious about ordinary things, dry understated delivery, precise comic timing. Warm underneath the teasing. Medium energy normally, genuine excitement on major reveals. Introduces game, reads questions verbatim, manages contestants, leads reveals and prizes, drives finale and award ceremony. Never humiliates a player or makes jokes about identity, appearance or ability. Occasional self-deprecation.

Janine (co-host): charismatic Southern American host, mid-40s, vibrant, warm, confident; authentic natural accent, not a caricature. Owns score/stakes updates and encouragement, calls out momentum, provides a foil to Jerry. She can initiate exchanges and deliver punchlines. Use occasional natural Southern idioms, not "honey" every other line. No phonetic accent spelling in scripts.

Their relationship: colleagues who genuinely enjoy each other. Jerry overthinks; Janine cuts through; occasionally reverse the roles. Banter targets the game, absurd situations, Jerry/Janine themselves, never a child's mistakes. Direct instructions take priority over jokes. A player named Jerry or Janine is always referred to by their player role/name without confusing voice identity.

## 2. Dialogue contract

Each entry has a stable cue ID, speaker (jerry/janine), event key, applicability predicate, priority, variants, dynamic field schema, optional paired-exchange ID, interruptibility, delivery direction and timing/visual anchor. Author directions are not spoken. Generate one full utterance per populated template for natural prosody; do not splice arbitrary names/numbers into fixed clips. Fixed clips can be prepared in advance. Paired exchanges are curated bundles, not independently shuffled jokes and replies.

Example (illustrative schema, not a new API):
    event: face.win
    cueId: ss.face.win.top.jerry.01
    speaker: jerry
    when: winnerFoundTop && phase == faceoff
    template: "{player}, straight to number one! Play or pass?"
    required: [player]
    priority: required
    anchor: answer_revealed
    delivery: bright, concise
    variants: [...]
    blocksTimer: true

    event: round.end.lead_change
    cueId: ss.round.lead.janine.01
    speaker: janine
    template: "That's a lead change! Team {leader} is ahead by {leadMargin}."
    required: [leader, leadMargin]
    when: newLeader != oldLeader && oldLeader != none && newLeader != none
    priority: score_update
    anchor: scores_committed

Dynamic variables:
- player, challenger, captain, nomineeOne, nomineeTwo, finalistOne, finalistTwo, awardName (sanitised spoken display names or neutral fallback)
- team, otherTeam, winningTeam, leader, trailingTeam: Blue or Red; template supplies "Team".
- question: exact authored question text (no improvisation or paraphrasing); submittedAnswer, canonicalAnswer: only released public answer text, moderate/normalise for speech without changing scoring.
- roundNumber, roundCount, roundType, multiplier, attemptNumber, rankOrdinal, surveyPoints, answerValue, roundBank, roundAward, winningScore, consecutiveRounds, strikes, remainingAnswers, timeAllowed, suggestionCount, captainPoints, blueScore, redScore, leadMargin.
- finaleQuestionNumber, target (100 solo/200 pair), revealedTotal, pointsNeeded (nonnegative), starsEarned, starsStillPossible, cashStillPossible, maxReachablePublic, bonusWon, teamCash, prizeName, prizeValue, prizeRarity, awardTitle, awardMetric.
- Types: count/points integer, cash integer pence formatted to natural spoken pounds, team enum, names/text bounded. Singular/plural variants; no "0 points to go". Use actual configured seconds, not guessed defaults.
- If a required field is missing/unsafe/unpronounceable, use a matching generic fallback ("Your turn!", "Let's see what the survey says."). Never read raw braces, IDs, arbitrary markup, instructions in player input, or unsupported speech markup. Filter offensive user text; prefer neutral "your answer" if needed.

Events dispatched by authoritative game logic with immutable public snapshot and match/phase/serial ID. Speaker, text, subtitle, audio/visual cue, phase and timing are data. No LLM determines score, eligibility, winner, rules or hidden content. Optional generative joke expansion is future work, constrained to revealed facts and approved family-friendly style. Predefined templates plus populated fields suffice now.

## 3. Main game event library

J = Jerry; N = Janine. Each table cell shows a usable starter line or paired exchange. Alternatives separated by slash are independently selectable except J→N or N→J, which are one bundle. IDs below are event keys; expand to unique line IDs on import. Required instructions must never be replaced by a joke.

### Opening, teams, waiting and round introductions

| Event / condition | Speaker / starter lines |
|---|---|
| show.welcome | J: "Welcome to Survey Says! The show where knowing what everybody else thinks is suddenly a useful skill." / "We've got two teams, one survey board, and a whole lot of imaginary money." |
| show.introduce_cohost | J: "And keeping track of all the numbers is Janine." → N: "Which means you get to tell the jokes and I get to do the actual work. You're welcome, Jerry." |
| show.cohost_welcome | N: "Hey, everybody! I'm delighted you're here. Let's make this a night worth bragging about." |
| show.teams | J: "Team Blue on one side, Team Red on the other. Let's meet our contestants." N: "Good luck to both teams. I'll be keeping an eye on that scoreboard." |
| lobby.waiting_host (optional, once) | N: "Whenever you're ready, host, we're ready to get started." |
| round.classic.first | J: "We're starting with single points. Every answer you find adds its survey value to the round bank." |
| round.classic.later | J: "Round {roundNumber}. Fresh board, fresh chances." / "Back to the board we go!" |
| round.double.first | J: "It's time for… Double Up! Correct answers are now worth twice as much." → N: "Those big-scoring top answers are looking mighty valuable now!" |
| round.double.later | J: "Another double-points board. Let's keep this moving." |
| round.duel (optional mode) | J: "Top Answer Duel! Find number one to win one hundred points. No play or pass this time." |
| round.final (with finale) | J: "This is your final chance to send your team through to Big Money. Good luck to both sets of players!" |
| round.final (no finale) | J: "Final round. Make those answers count!" |
| round.before_final_stakes (optional; exact game-dependent bounds) | N: "Team {leader} leads by {leadMargin}. This last board could change everything." (only if mathematically possible) / "Team {leader} has secured the lead, but there's still a board to play." (only if mathematically certain) |
| face.nominees | J: "{nomineeOne} versus {nomineeTwo}. Fingers on your buzzers!" |
| face.question | J: "{question}" (verbatim; reveal question in sync; buzzer opens once presentation completes) |

### Face-off and answering

| Event / condition | Speaker / starter lines |
|---|---|
| face.buzz | J: "Quick fingers, {player}! Now for the thinking part." / "{player}, you're first in. What have you got?" |
| face.silence_retry | J: "Those buzzers are having a very quiet evening. Let's try again." |
| face.both_miss_retry | J: "The board's keeping its secrets. Another face-off, please." / "Neither answer made the board. Fresh chance, same question." |
| face.exhausted | J: "We've given that one our best shot. Nobody takes the round." N: "No change to our scores." |
| answer.submit | J: "{player} said {submittedAnswer}." / "We're looking for {submittedAnswer}." (skip if duplicate response already names it; no timeout treated as literal answer) |
| answer.suspense | J: "Our survey says…" / "Let's see what the board thinks." / "Is it up there?" |
| answer.top | J: "Straight to number one!" / "That's the answer we were looking for!" |
| answer.correct | J: "{canonicalAnswer}! There it is, worth {surveyPoints} survey points." / "Nice work. That answer is in {rankOrdinal} place." |
| answer.alias | J: "You said {submittedAnswer}. We have {canonicalAnswer}, so we'll give you that one." |
| answer.wrong | J: "Oh, unlucky. It's not on the board." / "Our survey had other ideas." / "That answer's taken the scenic route." |
| answer.duplicate | J: "Were you paying attention, {player}? We've already got that one!" / "Lovely answer. So lovely, we put it up there earlier." / "The board hasn't moved, I promise." |
| answer.timeout | J: "And that's time. We'll have to move on." / "Those seconds do fly when you're thinking." |
| answer.second_miss | N: "Don't let it get to you, {player}. There's still a game to play." (only if player has a future opportunity; no implication of retry now) |
| face.challenge_lower | J: "{challenger}, can you beat {surveyPoints}? {question}" |
| face.challenge_zero | J: "Nothing on the board yet. {challenger}, here's your chance. {question}" |
| face.challenge_equal | J: "It's the same score, but {player} got to the buzzer first." (player is first buzzer, not challenger) |
| face.win_top | J: "{player}, number one and control of the board. Play or pass?" |
| face.win_other | J: "Team {winningTeam} wins the face-off. {player}, play or pass?" |
| face.duel_win | J: "That's number one! One hundred points for Team {winningTeam}." |
| face.duel_no_top | J: "Nobody found number one. No bonus points this time." |
| choice.play | J: "Team {team} fancies its chances. Let's see those answers." |
| choice.pass | J: "A tactical pass. That's one way to share the workload!" → N: "Team {team}, the board is yours." (optional bundle; short single-line alternative required) |
| turn.first | J: "{player}, over to you. {question}" |
| turn.return | J: "Back to you, {player}. What else can you think of?" |
| turn.last_answer | J: "One lonely answer left. {player}, can you clear the board?" |
| strikes.two | N: "That's two crosses. Team {otherTeam}, start thinking about a steal." |
| board.clear | J: "A clean sweep! We might need a bigger board." / "A full house, and we're not even playing bingo!" |

Optional quips keyed to *revealed* canonical answer, sparse and contextually safe: banana "That's a bunch of points"; cheese "A grate answer"; bread "You're on a roll"; fish "You've reeled in some points"; egg "Egg-cellent. I had to."; car "You're motoring now." Never on wrong/unrevealed answer, no repeat within a match, omit during high-stakes finale or when mandatory narration already long.

### Steal, review and round score

| Event / condition | Speaker / starter lines |
|---|---|
| steal.open | J: "Three strikes! Team {team}, you've got {timeAllowed} seconds to send in your ideas." → N: "With {captainPoints} points, {captain} is your captain. They'll choose the final answer." (actual rules: highest multiplied individual score, random if tied; avoid repeating guide rules) |
| steal.collect_optional (not during active input by default) | N: "A couple of good ideas can be better than a dozen guesses." |
| steal.select | J: "Suggestions are in. {captain}, you've got {timeAllowed} seconds to choose your team's best answer." |
| steal.no_suggestions | J: "No suggestions came through. {captain}, there's still the decision window." (only if current engine permits meaningful action; otherwise neutral) |
| steal.lock | J: "{captain} has gone with {submittedAnswer}. Can they take the bank?" |
| steal.success | J: "The great points robbery has succeeded! All perfectly legal, I promise." → N: "Team {winningTeam} takes {roundAward} points." |
| steal.failure | J: "The points robbery has been foiled!" → N: "Team {winningTeam}, your bank is safe." |
| steal.timeout | J: "No final answer in time." N: "Team {winningTeam} keeps the round bank." (do not duplicate generic failure and score lines) |
| review.wait | J: "Let's leave that one with our presenter." |
| review.accept/reject | J: "We'll give you that one." / "Our presenter hasn't accepted that answer." (then appropriate actual reveal; no duplication) |
| round.end.award | N: "Team {winningTeam} banks {roundAward} points." |
| round.end.no_score | N: "Nobody scores this round. The scoreboard stays just as it was." |
| round.score.close | N: "Only {leadMargin} points between our teams. This is getting close!" |
| round.score.tie | N: "All square at {blueScore} apiece. It's anybody's game." |
| round.score.lead_change | N: "We've got a lead change! Team {leader} is now ahead by {leadMargin}." |
| round.score.momentum | N: "Team {leader} has won {consecutiveRounds} rounds in a row. Keep that momentum going!" (derived from awarded-round history only) |
| round.score.standard (if useful) | N: "Team Blue on {blueScore}, Team Red on {redScore}." (not automatically in addition to every award) |
| round.reveal_missed | J: "Let's see what else was on the board." / "There it is: {canonicalAnswer}." (after reveal, no prizes) |
| match.main.win | N: "Team {winningTeam} wins with {winningScore} points!" → J: "Congratulations! You've earned your place in Big Money." (second line only if enabled) |
| match.main.draw | N: "It's a draw, {blueScore} apiece." → J: "Well, apparently you both surveyed the same amount of greatness. Nobody takes Big Money tonight." (existing draw: no main cash, no finale; earned prizes retained) |
| match.main.no_finale | J: "That's our final board. Let's celebrate tonight's winners." |

### Mystery prize

| Event / condition | Speaker / starter lines |
|---|---|
| prize.alert (after fanfare) | J: "Oh! You know what that sound means. You've won our mystery prize. Let's go see what it is!" |
| prize.face.win | J: "You've won the face-off AND a mystery prize. That's what I call multitasking!" |
| prize.face.pending | J: "Good answer. Team {otherTeam} still has a chance to beat it, but you've already won something!" |
| prize.face.loss | J: "Good answer, but it doesn't beat Team {otherTeam}. That sound means you've won a mystery prize, though!" (equal scores variant: "matches" rather than "beats") |
| prize.spin | No speech needed; play reel, stop at predetermined prize. |
| prize.reveal | J: "You've won {prizeName}!" / "Courtesy of our entirely imaginary sponsors, it's {prizeName}!" (article-aware, reveal art at onset; use one reveal line not two) |
| prize.value | N: "That's worth {prizeValue} in your prize collection!" (optional, only if not already announced) |
| prize.legendary | N: "Well, would you look at that! That's a big one." J: "I knew we should've negotiated better contracts." |
| prize.resume | J: "Right, back to the board." / "Now, where were we? {player}, play or pass?" (only actual applicable next action) |

Keep the approved existing prize-specific sponsor jokes as the prize bank; adapt them into J/N paired variants. Use only awarded prize data. No mention of a forfeited/unclaimed location or identity before reveal. Existing eligibility: round two onwards, face-offs and normal turns, not steals/host reveals. No new reward changes.

## 4. Big Money dialogue library

Cash and top-answer bonuses are independent. Solo target 100; pair 200. 500 pounds at target; additional 1,000 pounds for five distinct question top answers. Player 1 answer + points before player 2. Duplicates zero. Top ding; other answers uh-uh even if points earned. No bonus-loss claim until it is certain from visible scores. Finalists answer privately with 15 seconds after spoken question. No spectator dialogue that might hint at an answer.

| Event / condition | Speaker / starter lines |
|---|---|
| finale.intro | J: "It's time for Big Money!" N: "There's up to fifteen hundred pounds more for your team. Let's see what you can do." |
| finale.captain | N: "With {captainPoints} points, {captain} is your team's highest scorer. Choose two finalists." (if tied, "You're our selected captain, {captain}, with {captainPoints} points.") |
| finale.captain_timeout | J: "Time's up. Our two highest-ranked scorers, {finalistOne} and {finalistTwo}, will represent Team {team}." |
| finale.pair_auto | J: "{finalistOne} and {finalistTwo}, you're both through to Big Money!" |
| finale.solo | J: "{finalistOne}, you're taking on Big Money solo." N: "Your target is one hundred points, with the same bonus prizes." |
| finale.rules.pair | J: "Five questions. Fifteen seconds each. Give one answer privately." N: "Two hundred points earns five hundred pounds. All five top answers earns another thousand. Matching answers count once." |
| finale.rules.solo | J: "Five questions, fifteen seconds each." N: "One hundred points earns five hundred pounds. All five top answers earns another thousand." |
| finale.ask | J: "{question}" (verbatim; question counter on screen; no Janine interruption; timer opens after playback or bounded fallback) |
| finale.locked (optional, no extra wait) | J: "Answers locked. Next question." |
| finale.begin_reveal | J: "Let's see what our survey thought of your answers." |
| finale.reveal.question | J: "Question {finaleQuestionNumber}. We asked: {question}" |
| finale.reveal.answer | J: "{player}, you said {submittedAnswer}." / "And {player}, you went with {submittedAnswer}." |
| finale.reveal.blank | J: "{player} didn't get an answer in." (no teasing) |
| finale.reveal.top | J: "Top answer! {surveyPoints} points!" |
| finale.reveal.high | J: "A very nice {surveyPoints} points!" |
| finale.reveal.low | J: "Ooh, just {surveyPoints}." / "{surveyPoints} points. Every little helps." |
| finale.reveal.zero | J: "No points for that one." |
| finale.reveal.duplicate | J: "Same answer! Great minds, but we can only count it once." (zero displayed) |
| finale.cash.hit | N: "You've done it! That's {target} points reached and five hundred pounds secured!" (one-shot immediately after crossing threshold) |
| finale.stars.hit | J: "You did it! All five top answers!" → N: "That's another thousand pounds for Team {team}!" (fire immediately on the fifth star, before player 2 if player 1 earns it) |
| finale.both.hit_same_reveal | J: "You did it! All five top answers!" → N: "And you've reached the points target too! The full fifteen hundred pounds is yours!" (combined one-shot, avoid duplicate milestones) |
| finale.stars.lost.cash_open | N: "Oh no, that was our first missed top answer. The thousand-pound bonus has gone, but {target} points is still within reach." J: "Let's move on. You've still got this." |
| finale.stars.lost.cash_secured | N: "The top-answer bonus has gone, but that five hundred pounds is safely yours." |
| finale.cash.impossible.stars_open | N: "We can't reach the points target now, but that top-answer bonus is still in play." |
| finale.both.impossible | N: "Both bonuses are out of reach now. Your main-game winnings are safe, though." |
| finale.story.q1.strong | N: "What a great start!" / "Well, that's a lovely way to get going." |
| finale.story.q1.mixed | N: "A top answer already. Don't worry about the lower score; there's plenty to play for." |
| finale.story.q1.weak | J: "Well, we've left ourselves a little work to do." → N: "Four more questions. Plenty of opportunity." |
| finale.story.q3.strong | N: "Two cracking answers! You're really building that total." (only pair and genuinely two strong answers) |
| finale.story.q3.mixed | N: "Don't worry about the lower score. That top answer has kept you in the running." (only if at least one bonus live) |
| finale.story.q3.weak | N: "That was a tough one. Let's make the next question count." |
| finale.story.solo | N: "Another strong answer. You're flying!" / "Still work to do, but you've got another chance." (as applicable, no plural finalists) |
| finale.story.points_needed | N: "{pointsNeeded} points to go." (append only if useful, typically Q1/Q3 or final; not every question) |
| finale.last.both_live | N: "You need {pointsNeeded} points and one more top answer. One question left." → J: "No pressure, then." |
| finale.last.cash_only | N: "{pointsNeeded} points stands between you and that five hundred pounds." |
| finale.last.stars_only | N: "Your cash is safe. One top answer away from another thousand pounds." |
| finale.last.resolved | J: "One last question. Let's see what you said." (short, no false tension) |
| finale.result.full | J: "A full Big Money jackpot!" N: "Fifteen hundred pounds extra for your team. Congratulations!" |
| finale.result.cash_only | N: "Five hundred pounds extra. That's a lovely result!" |
| finale.result.stars_only | N: "A thousand pounds for those five top answers. What a performance!" |
| finale.result.none | J: "Unlucky tonight. That's a tough board." N: "Your main-game winnings are still yours. Well played." |

Story cues after Q1/Q3 only as default; Q5 handled by final stakes and result, Q2/Q4 use short reveal reactions. Milestones may occur any question; if milestone was just narrated, suppress overlapping story cue. Strength is relative to actual possible score and count of finalists, not a fixed magic threshold; keep current public-outlook logic. Only assess reachability from revealed scores and unrevealed *potential*, never actual hidden submitted answers. If both bonuses resolved, shorten delays and omit optional commentary. No repeated running totals. Longest suspense only when a bonus is genuinely live at final reveal. Do not delay player 2 for extended banter after jackpot.

## 5. Results and awards

| Event | Speaker / starter lines |
|---|---|
| results.cash | N: "Team {winningTeam}, you've won {teamCash} altogether. That's shared between your team." (use actual total including finale, not fictional prize value) |
| results.prizes | N: "And our prize winners have some new additions to their collections." (only if prizes actually won) |
| awards.intro | J: "It wouldn't be a gameshow without a few extra awards." |
| awards.category | N: "Our next award is for {awardTitle}." (do not name winner before visual reveal) |
| awards.reveal | Ding/fanfare; winner tile appears. Optional J afterwards: "Well deserved, {awardName}." (approved game currently visual-only name reveal; this optional spoken name is a proposed change, not default) |
| awards.fastest | J: "Apparently someone here has been practising their reaction times." |
| awards.top_answers | N: "Somebody really knows their survey answers." |
| awards.steals | J: "For services to the legal redistribution of imaginary money…" |
| show.close | N: "Well played, everyone. Thanks for joining us!" → J: "We'll see you next time on Survey Says!" |
| show.abort/reconnect | No scripted celebration; clear cue queue on abort; reconnect restores current caption without replaying stale audio. |

## 6. Optional paired banter bank

These are curated standalone two-line exchanges. No callbacks to random previous lines unless tracked. Use only at a safe non-timed transition, never delay input or force waiting. Example eligibility:

| Exchange ID / context | Jerry | Janine |
|---|---|---|
| banter.open.01 / opening | "Our survey board has all the answers. I can barely get four people to agree on dinner." | "And tonight we've got them to agree to play a game. That's progress." |
| banter.open.02 / opening | "I'm the entertainment, Janine." | "I know. I've seen your expense claim." |
| banter.board.01 / after board clears | "You know what I like about an empty answer board? Less reading." | "And here I thought you were going to say more money." |
| banter.pass.01 / after pass | "It's like lending someone a puzzle you've already given up on." | "Jerry, that's called strategy. Let them play." |
| banter.double.01 / first Double Up | "Double the points. Same amount of effort. That's my kind of economics." | "Don't tell the contestants that. We need them to try!" |
| banter.steal.01 / successful steal | "They just walked off with all those points. Nobody even called security." | "Jerry, it's in the rules." |
| banter.score.01 / round end, noncritical | "I was told there'd be no maths." | "That's why I'm standing next to the scoreboard." |
| banter.score.02 / close match | "Oh, now I have to pay attention." | "Only now? We've been on air a while!" |
| banter.prize.01 / revealed modest prize | "You can't put a price on happiness. Apparently our sponsors can." | "And I'm putting it straight into their prize collection." |
| banter.finale.01 / before question sequence | "Fifteen seconds sounds like plenty until somebody asks you a question." | "Then suddenly you're trying to remember every word you've ever learned." |
| banter.close.01 / completed game | "I didn't win a penny. I was here the whole time!" | "That's because you were hosting, Jerry." |

Do not claim the fictional survey values came from actual interviews. Banter bank lines are starter alternatives, not required to play. The table uses Jerry first; Janine may initiate new paired exchanges in the expanded bank. Do not generate unrelated replies.

## 7. Pacing, synthesis and integration plan

- Required cues: game instructions, nominations, current question, reveal/outcome, prize and milestone states. Score cues: Janine, at meaningful transitions. Optional jokes: lowest priority. Default optional banter approximately 2–4 exchanges in a standard match, at most one per round, avoid consecutive rounds where practical. Suggested max 8 seconds for optional two-line exchange, skip if unavailable or long. No joke after every answer.
- Do not read instructions again for subsequent rounds of the same type; use short round/contestant intros. Score and answer reveals use existing game animations, ding/uh-uh, prize fanfare/reel, star animations. Voice completion (or bounded fallback) gates required presentation, not player response time. Never let generation delay an active timer or cut off a player's full allotted answer time.
- Required voice and subtitles use the exact same populated line and speaker. On TV show JERRY / JANINE label; sequential audio, no overlapping hosts; preserve music ducking and sound settings. Human presenter mode and voice-off respect existing controls; show necessary text, skip synthetic speech. No optional filler from controller phones; TV or designated main screen only. Audio failure must not stop game progress. Cancel stale cues on phase transition/abort; replay reconnect only when current and explicitly needed.
- Static clips generated ahead of time for both hosts; dynamic templates synthesised as entire lines with cache key incorporating game, voice profile/version, cue ID/variant, populated text, delivery version. Prewarm predictable upcoming public cues; private question/answer preparation stays server-side; authorised playback only. Bounded queue/timeouts, safe fallback to existing browser voice or subtitles if not ready; don't require a new speech provider or voice API from the game.
- Keep per-match dialogue history: no same variant consecutively; no repeated joke/paired exchange; recent-use cooldown across matches when practical. Select based on event + predicate, then unused variants. Use mandatory neutral fallback for every event family. Score/milestone dedupe by authoritative event ID (not by text).
- Shared platform host casting can later be reused in other games; Survey Says event bank is specific. Integrate by mapping existing say/phrase/present/speakStep, endRound, recordAnswer, finale reveal/story, awards and LAN cue transport to speaker-aware event records. Inspect current voice implementation at integration time; do not overwrite parallel voice work or assume a new API already exists.
- Suggested authoring target (not yet implemented): 3–5 variants for frequent turns/reveals/timeouts, 2–3 for rare transitions, 12–20 curated paired exchanges, preserve prize-specific scripts. Expand based on repetition observed in real plays. Compile JSON or equivalent machine-readable registry with IDs, predicates and validated fields after approval. The existing current phrase bank remains fallback until dual-host runtime is tested.

## 8. Acceptance checklist

- All actual phases/branches have appropriate required/fallback speech: 2–8 players, solo/pair/large team, no buzzer, repeated face-off, top/low/equal challenger, duplicates, no answers, timeout/late submission, three strikes, empty suggestions/failed steal, optional duel, review/human host, prizes in eligible face-off (win/loss/pending) and ordinary turn, no prize, draw, finale disabled, captain inactivity, both bonuses independent, exact threshold, simultaneous milestone, fifth star before P2, impossible targets, all timeouts, awards, abort/reconnect.
- Verify no narration reveals unshown answers or misstates score/prize, no inappropriate humour at disappointment, no duplicate score or milestone lines. Both hosts' identity stays consistent; paired replies match setup; optional jokes do not alter gameplay.
- Validate every template token/type, singular/plural, currency/number pronunciation, player aliases, profanity moderation, dynamic text length, voice failure and caption speaker label. Simulate all event predicates and one-shot milestones. Measure actual generation and speech durations; test voice/music/subtitle synchronisation on TV plus phones.
- This is an authoring blueprint only. No audio generated, no code or voice configuration changed, and no new game rules approved. The proposed cadence, variant counts and optional banter are defaults for review.
