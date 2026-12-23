'use strict';
const lines=[
  {"id":"voice-holding-0","slot":1,"scene":"holding","text":"We've got an answer. Let's see what you've come up with."},
  {"id":"voice-holding-1","slot":1,"scene":"holding","text":"Remember, we're looking for the most popular answer."},
  {"id":"voice-holding-2","slot":1,"scene":"holding","text":"The board never lies. Well, not on my shift."},
  {"id":"voice-holding-3","slot":1,"scene":"holding","text":"This could change everything."},
  {"id":"voice-holding-4","slot":1,"scene":"holding","text":"An answer is in. Time for the board to earn its keep."},
  {"id":"voice-holding-5","slot":1,"scene":"holding","text":"The answer is locked. No changing your mind now!"},
  {"id":"voice-holding-6","slot":1,"scene":"holding","text":"Somewhere up there, there might be a very happy contestant."},
  {"id":"voice-holding-7","slot":1,"scene":"holding","text":"The board has been waiting for this one."},
  {"id":"voice-suspense-0","slot":1,"scene":"suspense","text":"Is it thereeeee?"},
  {"id":"voice-suspense-1","slot":1,"scene":"suspense","text":"Let's see if it's up there!"},
  {"id":"voice-suspense-2","slot":1,"scene":"suspense","text":"Right then. Show us the answer!"},
  {"id":"voice-suspense-3","slot":1,"scene":"suspense","text":"What does our survey think?"},
  {"id":"voice-correct-0","slot":1,"scene":"correct","text":"That's how you play this game!"},
  {"id":"voice-correct-1","slot":1,"scene":"correct","text":"Well, I'll be having words with our survey team!"},
  {"id":"voice-correct-2","slot":1,"scene":"correct","text":"Lovely stuff. Bank those points!"},
  {"id":"voice-correct-3","slot":1,"scene":"correct","text":"Now that is a good day of work!"},
  {"id":"voice-correct-4","slot":1,"scene":"correct","text":"There it is. You can relax now!"},
  {"id":"voice-wrong-0","slot":1,"scene":"wrong","text":"You actually pressed submit on that?"},
  {"id":"voice-wrong-1","slot":1,"scene":"wrong","text":"Not even close. But I admire the confidence!"},
  {"id":"voice-wrong-2","slot":1,"scene":"wrong","text":"I admire the optimism. The board doesn't."},
  {"id":"voice-wrong-3","slot":1,"scene":"wrong","text":"I'd love to know the thinking behind that one!"},
  {"id":"voice-wrong-4","slot":1,"scene":"wrong","text":"The board and I need a moment."},
  {"id":"voice-top-0","slot":1,"scene":"top","text":"Straight to the top!"},
  {"id":"voice-top-1","slot":1,"scene":"top","text":"Number one! That's how you do it!"},
  {"id":"voice-duplicate-0","slot":1,"scene":"duplicate","text":"We've got a lovely big television. Have a look at it!"},
  {"id":"voice-duplicate-1","slot":1,"scene":"duplicate","text":"That's a repeat performance!"},
  {"id":"voice-duplicate-2","slot":1,"scene":"duplicate","text":"Lovely answer, but we've already paid out for that one."},
  {"id":"voice-duplicate-3","slot":1,"scene":"duplicate","text":"You can't collect the same points twice!"},
  {"id":"voice-duplicate-4","slot":1,"scene":"duplicate","text":"The board remembers, even if you don't."},
  {"id":"voice-turn-0","slot":1,"scene":"turn","text":"Over to you. Make it count!"},
  {"id":"voice-turn-1","slot":1,"scene":"turn","text":"Your turn. What have you got?"},
  {"id":"voice-turn-2","slot":1,"scene":"turn","text":"Time for your moment of glory!"},
  {"id":"voice-turn-3","slot":1,"scene":"turn","text":"Let's find another one."},
  {"id":"voice-turn-4","slot":1,"scene":"turn","text":"The board is waiting for you."},
  {"id":"voice-turn-5","slot":1,"scene":"turn","text":"Give us something good!"},
  {"id":"voice-turn-6","slot":1,"scene":"turn","text":"You're up. Thinking caps on!"},
  {"id":"voice-turn-7","slot":1,"scene":"turn","text":"Can you keep this going?"},
  {"id":"voice-turn-8","slot":1,"scene":"turn","text":"Your chance to shine!"},
  {"id":"voice-buzz-0","slot":1,"scene":"buzz","text":"That was quick! Now the tricky bit."},
  {"id":"voice-buzz-1","slot":1,"scene":"buzz","text":"The buzzer has spoken. Your answer, please."},
  {"id":"voice-buzz-2","slot":1,"scene":"buzz","text":"Quick on the button. Let's see the answer."},
  {"id":"voice-buzz-3","slot":1,"scene":"buzz","text":"You certainly didn't hang about!"},
  {"id":"voice-buzz-4","slot":1,"scene":"buzz","text":"First in. What have you got?"},
  {"id":"voice-buzz-5","slot":1,"scene":"buzz","text":"You've won the race, not the round!"},
  {"id":"voice-choice-0","slot":1,"scene":"choice","text":"Right, decision time. Play or pass?"},
  {"id":"voice-choice-1","slot":1,"scene":"choice","text":"Keep the board, or hand it over?"},
  {"id":"voice-choice-2","slot":1,"scene":"choice","text":"Feeling brave? Play or pass?"},
  {"id":"voice-choice-3","slot":1,"scene":"choice","text":"Your team has control. What's the plan?"},
  {"id":"voice-scoreboard-0","slot":2,"scene":"scoreboard","text":"Let's talk numbers!"},
  {"id":"voice-scoreboard-1","slot":2,"scene":"scoreboard","text":"Time to check the bank."},
  {"id":"voice-scoreboard-2","slot":2,"scene":"scoreboard","text":"Here's how things are shaping up."},
  {"id":"voice-scoreboard-3","slot":2,"scene":"scoreboard","text":"Let's see who's ahead."},
  {"id":"voice-scoreboard-4","slot":2,"scene":"scoreboard","text":"The scoreboard tells the story."},
  {"id":"voice-scoreboard-5","slot":2,"scene":"scoreboard","text":"Points on the board, please!"},
  {"id":"voice-steal-0","slot":1,"scene":"steal","text":"Daylight robbery! Absolutely scandalous. I love it!"},
  {"id":"voice-alias-0","slot":1,"scene":"alias","text":"We'll give you that one!"},
  {"id":"voice-finale-0","slot":1,"scene":"finale","text":"An answer is in. Let's find out what it earns."},
  {"id":"voice-janineHolding-0","slot":2,"scene":"holding","text":"There are still plenty of points available."},
  {"id":"voice-janineHolding-1","slot":2,"scene":"holding","text":"Let's see what our contestants have come up with."},
  {"id":"voice-janineHolding-2","slot":2,"scene":"holding","text":"This is where the pressure starts to build."},
  {"id":"voice-janineHolding-3","slot":2,"scene":"holding","text":"The answer is locked. The board has the final say."},
  {"id":"voice-janineReply-0","slot":2,"scene":"cohost","text":"Moving swiftly on, Jerry…"},
  {"id":"voice-exchange-0-j","slot":1,"scene":"opening","text":"I've got a feeling this will be a very sensible evening."},
  {"id":"voice-exchange-0-n","slot":2,"scene":"opening","text":"Then you've clearly not met our contestants."},
  {"id":"voice-exchange-1-j","slot":1,"scene":"round","text":"I think that was a brilliant answer."},
  {"id":"voice-exchange-1-n","slot":2,"scene":"round","text":"And that's why we asked a hundred other people."},
  {"id":"voice-exchange-2-j","slot":1,"scene":"round","text":"I'd have said exactly the same thing."},
  {"id":"voice-exchange-2-n","slot":2,"scene":"round","text":"That's not particularly reassuring."},
  {"id":"voice-exchange-3-j","slot":1,"scene":"round","text":"Can I have some of those winnings?"},
  {"id":"voice-exchange-3-n","slot":2,"scene":"round","text":"You can have a round of applause."},
  {"id":"voice-exchange-4-j","slot":1,"scene":"round","text":"I'm excellent at counting points."},
  {"id":"voice-exchange-4-n","slot":2,"scene":"round","text":"That's why we put the numbers on a very large screen."},
  {"id":"voice-exchange-5-j","slot":1,"scene":"double","text":"Twice the points! I should be on twice the wages."},
  {"id":"voice-exchange-5-n","slot":2,"scene":"double","text":"Nice try, Jerry. The budget hasn't changed."},
  {"id":"voice-exchange-6-j","slot":1,"scene":"double","text":"Double the points. Double the excitement."},
  {"id":"voice-exchange-6-n","slot":2,"scene":"double","text":"Let's hope it's not double the wrong answers."},
  {"id":"voice-exchange-7-j","slot":1,"scene":"steal","text":"Daylight robbery!"},
  {"id":"voice-exchange-7-n","slot":2,"scene":"steal","text":"It is still perfectly legal, Jerry."},
  {"id":"voice-exchange-8-j","slot":1,"scene":"clear","text":"I think the board has run out of answers."},
  {"id":"voice-exchange-8-n","slot":2,"scene":"clear","text":"That is generally what clearing it means."},
  {"id":"voice-exchange-9-j","slot":1,"scene":"finale","text":"I can feel a jackpot coming!"},
  {"id":"voice-exchange-9-n","slot":2,"scene":"finale","text":"You said that last time. Let's wait for the numbers."},
  {"id":"voice-exchange-10-j","slot":1,"scene":"finale","text":"Five questions. Even I can count that high."},
  {"id":"voice-exchange-10-n","slot":2,"scene":"finale","text":"Wonderful. I'll handle the money."},
  {"id":"voice-exchange-11-j","slot":1,"scene":"prize","text":"I was hoping that prize was for me."},
  {"id":"voice-exchange-11-n","slot":2,"scene":"prize","text":"You haven't answered a single question."},
  {"id":"voice-exchange-12-j","slot":1,"scene":"pass","text":"I'd call that a very generous gesture."},
  {"id":"voice-exchange-12-n","slot":2,"scene":"pass","text":"I'd call it tactics, Jerry."},
  {"id":"voice-exchange-13-j","slot":1,"scene":"close","text":"Can we play again? I know all the answers now."},
  {"id":"voice-exchange-13-n","slot":2,"scene":"close","text":"That's precisely why you're not allowed to."},
  {"id":"brand-classic","slot":1,"text":"Let us begin with... Is it thereeeee?","scene":"round-intro","kind":"fixed"},
  {"id":"brand-double","slot":1,"text":"It is time for... Double Up!","scene":"round-intro","kind":"fixed"},
  {"id":"brand-finale","slot":1,"text":"It is time for... The Golden Five!","scene":"round-intro","kind":"fixed"},
  {"id":"answer-nudge-7","slot":1,"text":"Take your time. I'm paid by the hour.","scene":"answer-timer","kind":"fixed"},
  {"id":"answer-nudge-8","slot":1,"text":"No pressure. Apart from the giant clock.","scene":"answer-timer","kind":"fixed"},
  {"id":"answer-nudge-9","slot":1,"text":"Come on, we've got more families waiting to play!","scene":"answer-timer","kind":"fixed"},
  {"id":"answer-nudge-10","slot":1,"text":"At this rate, we'll be here until next Christmas!","scene":"answer-timer","kind":"fixed"},
  {"id":"answer-nudge-11","slot":1,"text":"It's a quiz, not a mortgage application!","scene":"answer-timer","kind":"fixed"},
  {"id":"answer-nudge-1","slot":1,"text":"Still time to find an answer.","scene":"answer-timer","kind":"fixed"},
  {"id":"answer-nudge-2","slot":1,"text":"Come on, have a guess!","scene":"answer-timer","kind":"fixed"},
  {"id":"answer-nudge-3","slot":1,"text":"Keep those thinking caps on!","scene":"answer-timer","kind":"fixed"},
  {"id":"answer-nudge-4","slot":1,"text":"Time is ticking away!","scene":"answer-timer","kind":"fixed"},
  {"id":"answer-nudge-5","slot":1,"text":"Go with your first instinct!","scene":"answer-timer","kind":"fixed"},
  {"id":"answer-nudge-6","slot":1,"text":"Let us have your best guess!","scene":"answer-timer","kind":"fixed"},
  {
    "id": "welcome",
    "slot": 1,
    "text": "Welcome to Survey Says!",
    "scene": "welcome",
    "kind": "fixed"
  },
  {
    "id": "get-ready",
    "slot": 1,
    "text": "Both of you, get ready on your buzzers. Here comes your question.",
    "scene": "get",
    "kind": "fixed"
  },
  {
    "id": "submitted",
    "slot": 1,
    "text": "An interesting answer! Let us see what the board thinks.",
    "scene": "submitted",
    "kind": "fixed"
  },
  {
    "id": "submitted-alt",
    "slot": 1,
    "text": "Let us see if that answer is on the board.",
    "scene": "submitted",
    "kind": "fixed"
  },
  {
    "id": "suspense",
    "slot": 1,
    "text": "Our survey says…",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "suspense-alt",
    "slot": 1,
    "text": "Will the survey agree?",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "suspense-2",
    "slot": 1,
    "text": "The board is the boss. Is it up there?",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "suspense-3",
    "slot": 1,
    "text": "Great shout! Is it up there?",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "suspense-4",
    "slot": 1,
    "text": "That sounds like a popular answer. Let us see.",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "suspense-5",
    "slot": 1,
    "text": "Good answer! Our survey says…",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "suspense-6",
    "slot": 1,
    "text": "Are you sure? OK. Is it there?",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "suspense-7",
    "slot": 1,
    "text": "I am not sure I would have picked that one, but let us see!",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "suspense-8",
    "slot": 1,
    "text": "An interesting choice. Our survey says…",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "suspense-9",
    "slot": 1,
    "text": "Could be a surprise. Is it on the board?",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "suspense-10",
    "slot": 1,
    "text": "Let us see what the board thinks.",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "suspense-11",
    "slot": 1,
    "text": "Let us see what happens.",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "correct",
    "slot": 1,
    "text": "Yes! That answer is on the board!",
    "scene": "correct",
    "kind": "fixed"
  },
  {
    "id": "correct-alt",
    "slot": 1,
    "text": "Well done! You found an answer.",
    "scene": "correct",
    "kind": "fixed"
  },
  {
    "id": "wrong",
    "slot": 1,
    "text": "Sorry, that answer is not on the board.",
    "scene": "wrong",
    "kind": "fixed"
  },
  {
    "id": "wrong-alt",
    "slot": 1,
    "text": "Unlucky! Not the answer we were looking for.",
    "scene": "wrong",
    "kind": "fixed"
  },
  {
    "id": "duplicate",
    "slot": 1,
    "text": "We have already had that answer.",
    "scene": "duplicate",
    "kind": "fixed"
  },
  {
    "id": "head-to-head",
    "slot": 1,
    "text": "Time for our next head to head!",
    "scene": "head",
    "kind": "fixed"
  },
  {
    "id": "turn",
    "slot": 1,
    "text": "Your turn. What do you think?",
    "scene": "turn",
    "kind": "fixed"
  },
  {
    "id": "choice",
    "slot": 1,
    "text": "Would you like to play or pass?",
    "scene": "choice",
    "kind": "fixed"
  },
  {
    "id": "steal",
    "slot": 1,
    "text": "The other team has a chance to steal!",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "round",
    "slot": 1,
    "text": "Let us move on to the next round.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "big-money",
    "slot": 1,
    "text": "It is time for The Golden Five!",
    "scene": "big",
    "kind": "fixed"
  },
  {
    "id": "finale-locked",
    "slot": 1,
    "text": "All ten answers are locked in. Let us see how much money you have won!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-solo",
    "slot": 1,
    "text": "All five answers are locked in. Let us see how much money you have won!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-unlucky",
    "slot": 1,
    "text": "Unlucky! Your main game winnings are safe.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "winner",
    "slot": 1,
    "text": "Congratulations! What a performance!",
    "scene": "winner",
    "kind": "fixed"
  },
  {
    "id": "scoreboard",
    "slot": 2,
    "text": "Let us take a look at the scores.",
    "scene": "scoreboard",
    "kind": "fixed"
  },
  {
    "id": "scoreboard-alt",
    "slot": 2,
    "text": "Here is where the teams stand.",
    "scene": "scoreboard",
    "kind": "fixed"
  },
  {
    "id": "reveal",
    "slot": 1,
    "text": "Here is another answer from our survey.",
    "scene": "reveal",
    "kind": "fixed"
  },
  {
    "id": "prize",
    "slot": 1,
    "text": "You have found a mystery prize!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "intro-named",
    "slot": 1,
    "text": "Hello everybody! I am {{voice1}}, and welcome to Survey Says!",
    "scene": "intro",
    "kind": "fixed"
  },
  {
    "id": "cohost-intro",
    "slot": 2,
    "text": "Hello everyone! I am {{voice2}}. Good luck to both teams!",
    "scene": "cohost",
    "kind": "fixed"
  },
  {
    "id": "intro-jerry",
    "slot": 1,
    "text": "Hello everybody! I am {{voice1}}, and welcome to Survey Says! The show where knowing what everybody else thinks is suddenly a useful skill.",
    "scene": "intro",
    "kind": "fixed"
  },
  {
    "id": "intro-janine",
    "slot": 2,
    "text": "Hey, everybody! I am {{voice2}}, and I'll be keeping an eye on that scoreboard. Good luck to both teams!",
    "scene": "intro",
    "kind": "fixed"
  },
  {
    "id": "intro-teams",
    "slot": 1,
    "text": "Team Purple on one side, Team Yellow on the other. Let's meet our contestants!",
    "scene": "intro",
    "kind": "fixed"
  },
  {
    "id": "round-single",
    "slot": 1,
    "text": "We're starting with single points. Every answer you find adds its survey value to the round bank.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "round-next",
    "slot": 1,
    "text": "Fresh board, fresh chances.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "round-double",
    "slot": 1,
    "text": "It's time for… Double Up! Correct answers are now worth twice as much. Make sure you find those big-scoring top answers!",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "round-double-next",
    "slot": 1,
    "text": "Another double-points board. Let's keep this moving.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "round-final",
    "slot": 1,
    "text": "This is your final chance to send your team through to The Golden Five. Good luck to both sets of players!",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "round-final-no-finale",
    "slot": 1,
    "text": "Final round. Make those answers count!",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "round-duel",
    "slot": 1,
    "text": "Top Answer Duel! Find number one to win one hundred points. No play or pass this time.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "nominees",
    "slot": 1,
    "text": "Our two contestants are ready. Fingers on your buzzers!",
    "scene": "nominees",
    "kind": "fixed"
  },
  {
    "id": "buzz",
    "slot": 1,
    "text": "Quick fingers! Now for the thinking part.",
    "scene": "buzz",
    "kind": "fixed"
  },
  {
    "id": "buzz-alt",
    "slot": 1,
    "text": "You won the race to the buzzer. What have you got?",
    "scene": "buzz",
    "kind": "fixed"
  },
  {
    "id": "challenge",
    "slot": 1,
    "text": "Your challenger has a chance to find a higher answer.",
    "scene": "challenge",
    "kind": "fixed"
  },
  {
    "id": "challenge-zero",
    "slot": 1,
    "text": "Nothing on the board yet. Here's your chance.",
    "scene": "challenge",
    "kind": "fixed"
  },
  {
    "id": "top",
    "slot": 1,
    "text": "Straight to number one!",
    "scene": "top",
    "kind": "fixed"
  },
  {
    "id": "top-alt",
    "slot": 1,
    "text": "That's the answer we were looking for!",
    "scene": "top",
    "kind": "fixed"
  },
  {
    "id": "alias",
    "slot": 1,
    "text": "We'll accept that as the answer on the board.",
    "scene": "alias",
    "kind": "fixed"
  },
  {
    "id": "last-answer",
    "slot": 1,
    "text": "One lonely answer left. Can you clear the board?",
    "scene": "last",
    "kind": "fixed"
  },
  {
    "id": "timeout",
    "slot": 1,
    "text": "And that's time. We'll have to move on.",
    "scene": "timeout",
    "kind": "fixed"
  },
  {
    "id": "timeout-alt",
    "slot": 1,
    "text": "Those seconds do fly when you're thinking.",
    "scene": "timeout",
    "kind": "fixed"
  },
  {
    "id": "duplicate-alt",
    "slot": 1,
    "text": "Lovely answer. So lovely, we put it up there earlier.",
    "scene": "duplicate",
    "kind": "fixed"
  },
  {
    "id": "duplicate-2",
    "slot": 1,
    "text": "The board hasn't moved, I promise. We've already got that one!",
    "scene": "duplicate",
    "kind": "fixed"
  },
  {
    "id": "play",
    "slot": 1,
    "text": "The team has chosen to play. Thinking caps on!",
    "scene": "play",
    "kind": "fixed"
  },
  {
    "id": "pass",
    "slot": 1,
    "text": "A tactical pass. That's one way to share the workload!",
    "scene": "pass",
    "kind": "fixed"
  },
  {
    "id": "steal-open",
    "slot": 1,
    "text": "Three strikes! You've got thirty seconds to send in your ideas.",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "steal-captain",
    "slot": 2,
    "text": "Your selected captain will choose the final answer for the team.",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "steal-select",
    "slot": 1,
    "text": "Suggestions are in. Captain, you've got thirty seconds to choose the final answer.",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "steal-success",
    "slot": 1,
    "text": "The great points robbery has succeeded! All perfectly legal, I promise.",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "steal-failed",
    "slot": 1,
    "text": "The points robbery has been foiled!",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "steal-timeout",
    "slot": 1,
    "text": "No final answer in time.",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "steal-warning",
    "slot": 2,
    "text": "That's two crosses. Opposing team, start thinking about a steal.",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "comeback",
    "slot": 2,
    "text": "Don't let it get to you. There's still a game to play.",
    "scene": "comeback",
    "kind": "fixed"
  },
  {
    "id": "prize-pending",
    "slot": 1,
    "text": "Good answer! There's still a chance to beat it, but you've already won a mystery prize!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-win",
    "slot": 1,
    "text": "You've won the face-off AND a mystery prize. That's what I call multitasking!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-loss",
    "slot": 1,
    "text": "Good answer, but it doesn't beat the other team. That sound means you've won a mystery prize, though!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-alert",
    "slot": 1,
    "text": "Oh! You know what that sound means. You've won our mystery prize. Let's go see what it is!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-big",
    "slot": 2,
    "text": "Well, would you look at that! That's a big one.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-value",
    "slot": 2,
    "text": "Another lovely addition to your prize collection!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "finale-rules-pair",
    "slot": 1,
    "text": "Five quick-fire questions. Twenty seconds per question. Answer independently. Matching answers only score once. Good luck!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-rules-solo",
    "slot": 1,
    "text": "Five quick-fire questions. Twenty seconds per question. One answer each time. Good luck!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-target-pair",
    "slot": 2,
    "text": "Two hundred points earns five hundred pounds. All five top answers earns another thousand.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-target-solo",
    "slot": 2,
    "text": "One hundred points earns five hundred pounds. All five top answers earns another thousand.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-top",
    "slot": 1,
    "text": "Top answer!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-low",
    "slot": 1,
    "text": "Every little helps.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-high",
    "slot": 1,
    "text": "A very nice score!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-points",
    "slot": 1,
    "text": "More points on the board.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-zero",
    "slot": 1,
    "text": "No points this time.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-duplicate",
    "slot": 1,
    "text": "Same answer! Zero points.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-blank",
    "slot": 1,
    "text": "No answer in time.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-cash-hit",
    "slot": 2,
    "text": "You have secured the five hundred pound bonus!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-stars-hit",
    "slot": 1,
    "text": "You did it! All five top answers! That is another thousand pounds!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-both-hit",
    "slot": 2,
    "text": "And you've reached the points target too! The full fifteen hundred pounds is yours!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-lost-stars-open",
    "slot": 2,
    "text": "Oh no! We missed the top answer, but the points bonus is still within reach.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-lost-stars-secured",
    "slot": 2,
    "text": "The top-answer bonus has gone, but that five hundred pounds is safely yours.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-lost-stars",
    "slot": 2,
    "text": "The thousand-pound top-answer bonus has gone.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-cash-impossible",
    "slot": 2,
    "text": "Unfortunately, there are not enough points left to reach the cash target.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-cash-impossible-stars",
    "slot": 2,
    "text": "The points target is out of reach, but the top-answer bonus is still possible!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-both-impossible",
    "slot": 2,
    "text": "Both bonuses are out of reach now. Your main-game winnings are safe, though.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-last",
    "slot": 1,
    "text": "One last question. Let's see what you said.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-last-live",
    "slot": 2,
    "text": "One question left, and there's still a bonus in play!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-q1-strong",
    "slot": 2,
    "text": "What a great start!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-q1-mixed",
    "slot": 2,
    "text": "A top answer to get us going. Do not worry about the other one.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-q1-weak",
    "slot": 2,
    "text": "A slow start, but plenty of questions to go.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-q1-average",
    "slot": 2,
    "text": "Not a bad start. Still work to do.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-q3-strong",
    "slot": 2,
    "text": "Two great answers there. You are flying!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-q3-mixed",
    "slot": 2,
    "text": "Do not worry about the lower score. You found the top answer!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-q3-weak",
    "slot": 2,
    "text": "A tough question for both of you. Let us make the next one count.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-q3-average",
    "slot": 2,
    "text": "A useful haul of points. Keep going.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-solo-strong",
    "slot": 2,
    "text": "Another great answer. You are flying!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-cash-safe",
    "slot": 2,
    "text": "The cash is safe. Keep chasing those stars.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-keep-going",
    "slot": 2,
    "text": "There's still a bonus to play for. Keep going!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-result-full",
    "slot": 2,
    "text": "Congratulations! You have won fifteen hundred pounds extra for your team!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-result-cash",
    "slot": 2,
    "text": "Congratulations! You have won five hundred pounds extra for your team!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-result-stars",
    "slot": 2,
    "text": "Congratulations! You have won one thousand pounds extra for your team!",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "finale-result-none",
    "slot": 2,
    "text": "Unlucky! Your main game winnings are safe.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "awards-intro",
    "slot": 1,
    "text": "It wouldn't be a gameshow without a few extra awards.",
    "scene": "awards",
    "kind": "fixed"
  },
  {
    "id": "awards-draw",
    "slot": 2,
    "text": "It is a draw!",
    "scene": "awards",
    "kind": "fixed"
  },
  {
    "id": "awards-blue",
    "slot": 2,
    "text": "Congratulations Team Purple!",
    "scene": "awards",
    "kind": "fixed"
  },
  {
    "id": "awards-red",
    "slot": 2,
    "text": "Congratulations Team Yellow!",
    "scene": "awards",
    "kind": "fixed"
  },
  {
    "id": "close-janine",
    "slot": 2,
    "text": "Well played, everyone. Thanks for joining us!",
    "scene": "close",
    "kind": "fixed"
  },
  {
    "id": "close-jerry",
    "slot": 1,
    "text": "We'll see you next time on Survey Says!",
    "scene": "close",
    "kind": "fixed"
  },
  {
    "id": "legacy-suspense-1",
    "slot": 1,
    "text": "Ooh, that is an interesting answer. Is it up there?",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "legacy-suspense-2",
    "slot": 1,
    "text": "Could this be on the board?",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "legacy-suspense-3",
    "slot": 1,
    "text": "Let us see what our survey says…",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "legacy-suspense-4",
    "slot": 1,
    "text": "Good shout! But did our survey agree?",
    "scene": "suspense",
    "kind": "fixed"
  },
  {
    "id": "legacy-top-0",
    "slot": 1,
    "text": "Top answer! Well done!",
    "scene": "top",
    "kind": "fixed"
  },
  {
    "id": "legacy-top-2",
    "slot": 1,
    "text": "Fantastic! That is our top answer!",
    "scene": "top",
    "kind": "fixed"
  },
  {
    "id": "legacy-top-3",
    "slot": 1,
    "text": "Congratulations, you found number one!",
    "scene": "top",
    "kind": "fixed"
  },
  {
    "id": "legacy-top-4",
    "slot": 1,
    "text": "Number one! No need to write that one in pencil.",
    "scene": "top",
    "kind": "fixed"
  },
  {
    "id": "legacy-top-5",
    "slot": 1,
    "text": "Straight to the top. Save some points for everyone else!",
    "scene": "top",
    "kind": "fixed"
  },
  {
    "id": "legacy-top-6",
    "slot": 1,
    "text": "That is the one we were looking for. Give yourself a little round of applause!",
    "scene": "top",
    "kind": "fixed"
  },
  {
    "id": "legacy-correct-0",
    "slot": 1,
    "text": "Well done!",
    "scene": "correct",
    "kind": "fixed"
  },
  {
    "id": "legacy-correct-1",
    "slot": 1,
    "text": "Great answer!",
    "scene": "correct",
    "kind": "fixed"
  },
  {
    "id": "legacy-correct-2",
    "slot": 1,
    "text": "Yes, it is there!",
    "scene": "correct",
    "kind": "fixed"
  },
  {
    "id": "legacy-correct-3",
    "slot": 1,
    "text": "Nicely done!",
    "scene": "correct",
    "kind": "fixed"
  },
  {
    "id": "legacy-correct-4",
    "slot": 1,
    "text": "That will do very nicely!",
    "scene": "correct",
    "kind": "fixed"
  },
  {
    "id": "legacy-correct-5",
    "slot": 1,
    "text": "A few more points for the imaginary piggy bank.",
    "scene": "correct",
    "kind": "fixed"
  },
  {
    "id": "legacy-correct-6",
    "slot": 1,
    "text": "Look at that! The board is being very generous today.",
    "scene": "correct",
    "kind": "fixed"
  },
  {
    "id": "legacy-correct-7",
    "slot": 1,
    "text": "The survey agrees. I do love it when a plan comes together.",
    "scene": "correct",
    "kind": "fixed"
  },
  {
    "id": "legacy-wrong-0",
    "slot": 1,
    "text": "Oh, unlucky! Not on the board.",
    "scene": "wrong",
    "kind": "fixed"
  },
  {
    "id": "legacy-wrong-1",
    "slot": 1,
    "text": "I am afraid that is not there.",
    "scene": "wrong",
    "kind": "fixed"
  },
  {
    "id": "legacy-wrong-2",
    "slot": 1,
    "text": "Not this time!",
    "scene": "wrong",
    "kind": "fixed"
  },
  {
    "id": "legacy-wrong-3",
    "slot": 1,
    "text": "Our survey did not agree.",
    "scene": "wrong",
    "kind": "fixed"
  },
  {
    "id": "legacy-wrong-4",
    "slot": 1,
    "text": "A good idea, just not one our survey had.",
    "scene": "wrong",
    "kind": "fixed"
  },
  {
    "id": "legacy-wrong-5",
    "slot": 1,
    "text": "The board is having none of it, I am afraid.",
    "scene": "wrong",
    "kind": "fixed"
  },
  {
    "id": "legacy-wrong-6",
    "slot": 1,
    "text": "Oh dear. That answer has taken the scenic route.",
    "scene": "wrong",
    "kind": "fixed"
  },
  {
    "id": "legacy-wrong-7",
    "slot": 1,
    "text": "That is not up there. Keep those thinking caps on!",
    "scene": "wrong",
    "kind": "fixed"
  },
  {
    "id": "legacy-duplicate-1",
    "slot": 1,
    "text": "Lovely answer. So lovely, in fact, that we have already put it on the board!",
    "scene": "duplicate",
    "kind": "fixed"
  },
  {
    "id": "legacy-duplicate-3",
    "slot": 1,
    "text": "That one is already up there. I promise the board has not moved!",
    "scene": "duplicate",
    "kind": "fixed"
  },
  {
    "id": "legacy-timeout-0",
    "slot": 1,
    "text": "Time is up! Those seconds do fly when you are thinking.",
    "scene": "timeout",
    "kind": "fixed"
  },
  {
    "id": "legacy-timeout-1",
    "slot": 1,
    "text": "The clock has beaten us this time.",
    "scene": "timeout",
    "kind": "fixed"
  },
  {
    "id": "legacy-timeout-2",
    "slot": 1,
    "text": "Out of time! On we go.",
    "scene": "timeout",
    "kind": "fixed"
  },
  {
    "id": "legacy-clear-0",
    "slot": 1,
    "text": "A clean sweep! You have cleared the board.",
    "scene": "clear",
    "kind": "fixed"
  },
  {
    "id": "legacy-clear-1",
    "slot": 1,
    "text": "Not a single answer left. We might need a bigger board!",
    "scene": "clear",
    "kind": "fixed"
  },
  {
    "id": "legacy-clear-2",
    "slot": 1,
    "text": "Every answer found. That is a full house, and we are not even playing bingo!",
    "scene": "clear",
    "kind": "fixed"
  },
  {
    "id": "legacy-reset-0",
    "slot": 1,
    "text": "Neither answer made the board. Fresh buzzers, fresh chance!",
    "scene": "reset",
    "kind": "fixed"
  },
  {
    "id": "legacy-reset-1",
    "slot": 1,
    "text": "Well, the board is keeping its secrets. Let us try that face-off again.",
    "scene": "reset",
    "kind": "fixed"
  },
  {
    "id": "legacy-quietBuzz-0",
    "slot": 1,
    "text": "Nobody on the buzzer! Let us give that another go.",
    "scene": "quietBuzz",
    "kind": "fixed"
  },
  {
    "id": "legacy-quietBuzz-1",
    "slot": 1,
    "text": "Those buzzers are having a very quiet evening. Ready to try again?",
    "scene": "quietBuzz",
    "kind": "fixed"
  },
  {
    "id": "prize-script-0-0",
    "slot": 1,
    "text": "You are driving home in a brand-new car! Steering wheel, windows and even seatbelts included. We really have thought of everything.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-0-1",
    "slot": 1,
    "text": "Forget the toaster. This time the imaginary sponsors have found the keys to a brand-new car!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-value-0",
    "slot": 2,
    "text": "That's worth £18,000 in your prize collection!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-1-0",
    "slot": 1,
    "text": "A beautiful dinner set! Finally, a reason to wash up before tomorrow.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-1-1",
    "slot": 1,
    "text": "Our fictional sponsors bring you a dinner set. Dinner not included, unfortunately.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-value-1",
    "slot": 2,
    "text": "That's worth £80 in your prize collection!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-2-0",
    "slot": 1,
    "text": "Thanks to our imaginary sponsors, it is a toaster! Enjoy your toast in the morning. Bread sold separately.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-2-1",
    "slot": 1,
    "text": "A toaster! Two slices, one big dream. Breakfast will never be quite the same.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-value-2",
    "slot": 2,
    "text": "That's worth £35 in your prize collection!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-3-0",
    "slot": 1,
    "text": "Pack your imaginary bags! A sunshine holiday awaits. The weather is guaranteed in our imagination.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-3-1",
    "slot": 1,
    "text": "A sunshine holiday! Sun, sea, sand and absolutely no need to check your fictional bank balance.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-value-3",
    "slot": 2,
    "text": "That's worth £1,500 in your prize collection!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-4-0",
    "slot": 1,
    "text": "A shopping voucher! You can spend it on absolutely nothing, because it is all fictional.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-value-4",
    "slot": 2,
    "text": "That's worth £100 in your prize collection!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-5-0",
    "slot": 1,
    "text": "A microwave! Yesterday’s dinner has never looked so exciting. It even goes ping.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-value-5",
    "slot": 2,
    "text": "That's worth £90 in your prize collection!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-6-0",
    "slot": 1,
    "text": "A coffee machine! Perfect for the morning after another late night playing Survey Says.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-value-6",
    "slot": 2,
    "text": "That's worth £200 in your prize collection!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-7-0",
    "slot": 1,
    "text": "Wireless headphones! Finally, you can pretend not to hear anyone asking you to do the washing up.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-value-7",
    "slot": 2,
    "text": "That's worth £120 in your prize collection!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-8-0",
    "slot": 1,
    "text": "A brand-new bicycle! Two wheels, a saddle, and all the pedalling you could ever wish for.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-value-8",
    "slot": 2,
    "text": "That's worth £300 in your prize collection!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-9-0",
    "slot": 1,
    "text": "A weekend away! Forty-eight glorious imaginary hours without a single survey question.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-value-9",
    "slot": 2,
    "text": "That's worth £400 in your prize collection!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-10-0",
    "slot": 1,
    "text": "A robot vacuum! It does the cleaning, you take all the credit.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-value-10",
    "slot": 2,
    "text": "That's worth £250 in your prize collection!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-script-11-0",
    "slot": 1,
    "text": "A games console! Unfortunately, it does not come with an excuse to stay up past bedtime.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "prize-value-11",
    "slot": 2,
    "text": "That's worth £450 in your prize collection!",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "round-bank-blue",
    "slot": 2,
    "text": "Team Purple takes the round bank.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "round-lead-blue",
    "slot": 2,
    "text": "Team Purple has taken the lead!",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "round-win-blue",
    "slot": 2,
    "text": "Team Purple wins!",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "steal-protect-blue",
    "slot": 2,
    "text": "Team Purple, your bank is safe.",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "steal-captain-team-blue",
    "slot": 2,
    "text": "Team Purple, your captain will choose the final answer.",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "round-bank-red",
    "slot": 2,
    "text": "Team Yellow takes the round bank.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "round-lead-red",
    "slot": 2,
    "text": "Team Yellow has taken the lead!",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "round-win-red",
    "slot": 2,
    "text": "Team Yellow wins!",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "steal-protect-red",
    "slot": 2,
    "text": "Team Yellow, your bank is safe.",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "steal-captain-team-red",
    "slot": 2,
    "text": "Team Yellow, your captain will choose the final answer.",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "round-no-score",
    "slot": 2,
    "text": "No score this round. The board wins that one!",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "round-tie",
    "slot": 2,
    "text": "All square! It could go either way.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "round-close",
    "slot": 2,
    "text": "This is getting close!",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "round-update",
    "slot": 2,
    "text": "Here is where the teams stand.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "banter-open-1",
    "slot": 1,
    "text": "I'm the entertainment, {{voice2}}.",
    "scene": "opening",
    "kind": "fixed"
  },
  {
    "id": "banter-open-2",
    "slot": 2,
    "text": "I know. I've seen your expense claim.",
    "scene": "opening",
    "kind": "fixed"
  },
  {
    "id": "banter-open-3",
    "slot": 1,
    "text": "Thanks, {{voice2}}. I see the budget for this show is in safe hands.",
    "scene": "opening",
    "kind": "fixed"
  },
  {
    "id": "banter-open-alt-1",
    "slot": 1,
    "text": "Our survey board has all the answers. I can barely get four people to agree on dinner.",
    "scene": "opening",
    "kind": "fixed"
  },
  {
    "id": "banter-open-alt-2",
    "slot": 2,
    "text": "And tonight we've got them to agree to play a game. That's progress.",
    "scene": "opening",
    "kind": "fixed"
  },
  {
    "id": "banter-open-alt-3",
    "slot": 1,
    "text": "You're right. Let's not ask what they want for dinner.",
    "scene": "opening",
    "kind": "fixed"
  },
  {
    "id": "banter-double-1",
    "slot": 1,
    "text": "Double the points. Same amount of effort. That's my kind of economics.",
    "scene": "double",
    "kind": "fixed"
  },
  {
    "id": "banter-double-2",
    "slot": 2,
    "text": "Don't tell the contestants that. We need them to try!",
    "scene": "double",
    "kind": "fixed"
  },
  {
    "id": "banter-double-3",
    "slot": 1,
    "text": "Fair point. I'll leave the economics to you.",
    "scene": "double",
    "kind": "fixed"
  },
  {
    "id": "banter-score-1",
    "slot": 1,
    "text": "I was told there would be no maths.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "banter-score-2",
    "slot": 2,
    "text": "That's why I'm standing next to the scoreboard.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "banter-score-3",
    "slot": 1,
    "text": "Thanks, {{voice2}}. I knew I brought you for a reason.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "banter-score-alt-1",
    "slot": 2,
    "text": "I'll handle the numbers, {{voice1}}.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "banter-score-alt-2",
    "slot": 1,
    "text": "You say that like you've seen me try to count.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "banter-score-alt-3",
    "slot": 2,
    "text": "I have. That's why I'm handling the numbers.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "banter-steal-1",
    "slot": 1,
    "text": "They just walked off with all those points. Nobody even called security.",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "banter-steal-2",
    "slot": 2,
    "text": "{{voice1}}, it's in the rules.",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "banter-steal-3",
    "slot": 1,
    "text": "You're right. Perfectly legal points robbery.",
    "scene": "steal",
    "kind": "fixed"
  },
  {
    "id": "banter-clear-1",
    "slot": 1,
    "text": "You know what I like about an empty answer board? Less reading.",
    "scene": "clear",
    "kind": "fixed"
  },
  {
    "id": "banter-clear-2",
    "slot": 2,
    "text": "And here I thought you were going to say more money.",
    "scene": "clear",
    "kind": "fixed"
  },
  {
    "id": "banter-clear-3",
    "slot": 1,
    "text": "Well, that too.",
    "scene": "clear",
    "kind": "fixed"
  },
  {
    "id": "banter-pass-1",
    "slot": 1,
    "text": "It's like lending someone a puzzle you've already given up on.",
    "scene": "pass",
    "kind": "fixed"
  },
  {
    "id": "banter-pass-2",
    "slot": 2,
    "text": "{{voice1}}, that's called strategy.",
    "scene": "pass",
    "kind": "fixed"
  },
  {
    "id": "banter-pass-3",
    "slot": 1,
    "text": "You're right. It's very strategic of them.",
    "scene": "pass",
    "kind": "fixed"
  },
  {
    "id": "banter-close-1",
    "slot": 1,
    "text": "I didn't win a penny. I was here the whole time!",
    "scene": "close",
    "kind": "fixed"
  },
  {
    "id": "banter-close-2",
    "slot": 2,
    "text": "That's because you were hosting, {{voice1}}.",
    "scene": "close",
    "kind": "fixed"
  },
  {
    "id": "banter-close-3",
    "slot": 1,
    "text": "Thanks for clearing that up. See you next time!",
    "scene": "close",
    "kind": "fixed"
  },
  {
    "id": "banter-finale-1",
    "slot": 1,
    "text": "Twenty seconds sounds like plenty until somebody asks you a question.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "banter-finale-2",
    "slot": 2,
    "text": "Then suddenly you're trying to remember every word you've ever learned.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "banter-finale-3",
    "slot": 1,
    "text": "Exactly. Let's give them a fighting chance.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "banter-prize-1",
    "slot": 1,
    "text": "You can't put a price on happiness. Apparently our sponsors can.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "banter-prize-2",
    "slot": 2,
    "text": "And I'm putting it straight into their prize collection.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "banter-prize-3",
    "slot": 1,
    "text": "You're absolutely right. Better theirs than our accounting department.",
    "scene": "prize",
    "kind": "fixed"
  },
  {
    "id": "banter-score-close-1",
    "slot": 2,
    "text": "These teams are making my scoreboard work hard.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "banter-score-close-2",
    "slot": 1,
    "text": "I thought numbers just sat there.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "banter-score-close-3",
    "slot": 2,
    "text": "Not on this show, {{voice1}}.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "banter-double-short-1",
    "slot": 1,
    "text": "Double points. Now that's a bargain.",
    "scene": "double",
    "kind": "fixed"
  },
  {
    "id": "banter-double-short-2",
    "slot": 2,
    "text": "Only if you find the answers!",
    "scene": "double",
    "kind": "fixed"
  },
  {
    "id": "banter-close-score-1",
    "slot": 1,
    "text": "Oh, now I have to pay attention.",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "banter-close-score-2",
    "slot": 2,
    "text": "Only now? We've been on air a while!",
    "scene": "round",
    "kind": "fixed"
  },
  {
    "id": "finale-solo-weak",
    "slot": 2,
    "text": "A tough question that time. Let us make the next one count.",
    "scene": "finale",
    "kind": "fixed"
  },
  {
    "id": "award-category-0",
    "slot": 2,
    "text": "Our next award is for fastest buzzer.",
    "scene": "awards",
    "kind": "fixed"
  },
  {
    "id": "intro-teams-janine",
    "slot": 2,
    "text": "Let's welcome the teams!",
    "scene": "intro",
    "kind": "fixed"
  },
  {
    "id": "close-request",
    "slot": 1,
    "text": "That's the game. Say goodbye, Janine.",
    "scene": "close",
    "kind": "fixed"
  },
  {
    "id": "close-reply",
    "slot": 2,
    "text": "Goodbye, Janine.",
    "scene": "close",
    "kind": "fixed"
  },
  {
    "id": "close-farewell",
    "slot": 1,
    "text": "See you all next time, folks!",
    "scene": "close",
    "kind": "fixed"
  },
  {
    "id": "results-convert",
    "slot": 1,
    "text": "We'll convert those points into pounds. Well, fake pounds, but just imagine if they were real!",
    "scene": "awards",
    "kind": "fixed"
  }
];
const exchanges=[
  {"id":"voice-exchange-0","scene":"opening","cues":["voice-exchange-0-j","voice-exchange-0-n"]},
  {"id":"voice-exchange-1","scene":"round","cues":["voice-exchange-1-j","voice-exchange-1-n"]},
  {"id":"voice-exchange-2","scene":"round","cues":["voice-exchange-2-j","voice-exchange-2-n"]},
  {"id":"voice-exchange-3","scene":"round","cues":["voice-exchange-3-j","voice-exchange-3-n"]},
  {"id":"voice-exchange-4","scene":"round","cues":["voice-exchange-4-j","voice-exchange-4-n"]},
  {"id":"voice-exchange-5","scene":"double","cues":["voice-exchange-5-j","voice-exchange-5-n"]},
  {"id":"voice-exchange-6","scene":"double","cues":["voice-exchange-6-j","voice-exchange-6-n"]},
  {"id":"voice-exchange-7","scene":"steal","cues":["voice-exchange-7-j","voice-exchange-7-n"]},
  {"id":"voice-exchange-8","scene":"clear","cues":["voice-exchange-8-j","voice-exchange-8-n"]},
  {"id":"voice-exchange-9","scene":"finale","cues":["voice-exchange-9-j","voice-exchange-9-n"]},
  {"id":"voice-exchange-10","scene":"finale","cues":["voice-exchange-10-j","voice-exchange-10-n"]},
  {"id":"voice-exchange-11","scene":"prize","cues":["voice-exchange-11-j","voice-exchange-11-n"]},
  {"id":"voice-exchange-12","scene":"pass","cues":["voice-exchange-12-j","voice-exchange-12-n"]},
  {"id":"voice-exchange-13","scene":"close","cues":["voice-exchange-13-j","voice-exchange-13-n"]},
  {
    "id": "open",
    "scene": "opening",
    "cues": [
      "banter-open-1",
      "banter-open-2",
      "banter-open-3"
    ]
  },
  {
    "id": "open-alt",
    "scene": "opening",
    "cues": [
      "banter-open-alt-1",
      "banter-open-alt-2",
      "banter-open-alt-3"
    ]
  },
  {
    "id": "double",
    "scene": "double",
    "cues": [
      "banter-double-1",
      "banter-double-2",
      "banter-double-3"
    ]
  },
  {
    "id": "score",
    "scene": "round",
    "cues": [
      "banter-score-1",
      "banter-score-2",
      "banter-score-3"
    ]
  },
  {
    "id": "score-alt",
    "scene": "round",
    "cues": [
      "banter-score-alt-1",
      "banter-score-alt-2",
      "banter-score-alt-3"
    ]
  },
  {
    "id": "steal",
    "scene": "steal",
    "cues": [
      "banter-steal-1",
      "banter-steal-2",
      "banter-steal-3"
    ]
  },
  {
    "id": "clear",
    "scene": "clear",
    "cues": [
      "banter-clear-1",
      "banter-clear-2",
      "banter-clear-3"
    ]
  },
  {
    "id": "pass",
    "scene": "pass",
    "cues": [
      "banter-pass-1",
      "banter-pass-2",
      "banter-pass-3"
    ]
  },
  {
    "id": "close",
    "scene": "close",
    "cues": [
      "banter-close-1",
      "banter-close-2",
      "banter-close-3"
    ]
  },
  {
    "id": "finale",
    "scene": "finale",
    "cues": [
      "banter-finale-1",
      "banter-finale-2",
      "banter-finale-3"
    ]
  },
  {
    "id": "prize",
    "scene": "prize",
    "cues": [
      "banter-prize-1",
      "banter-prize-2",
      "banter-prize-3"
    ]
  },
  {
    "id": "score-close",
    "scene": "round",
    "cues": [
      "banter-score-close-1",
      "banter-score-close-2",
      "banter-score-close-3"
    ]
  },
  {
    "id": "double-short",
    "scene": "double",
    "cues": [
      "banter-double-short-1",
      "banter-double-short-2"
    ]
  },
  {
    "id": "close-score",
    "scene": "round",
    "cues": [
      "banter-close-score-1",
      "banter-close-score-2"
    ]
  }
];
const templates=[
  {
    "id": "face-nominees",
    "slot": 1,
    "text": "{nomineeOne} versus {nomineeTwo}. Fingers on your buzzers!",
    "fallback": [
      "nominees"
    ],
    "kind": "dynamic"
  },
  {
    "id": "buzz-player",
    "slot": 1,
    "text": "Quick fingers, {player}! Now for the thinking part.",
    "fallback": [
      "buzz",
      "buzz-alt"
    ],
    "kind": "dynamic"
  },
  {
    "id": "submitted-player",
    "slot": 1,
    "text": "{player} says {submittedAnswer}.",
    "fallback": [
      "submitted",
      "submitted-alt"
    ],
    "kind": "dynamic"
  },
  {
    "id": "answer-alias",
    "slot": 1,
    "text": "You said {submittedAnswer}. We have {canonicalAnswer}, so we'll give you that one.",
    "fallback": [
      "alias"
    ],
    "kind": "dynamic"
  },
  {
    "id": "answer-correct",
    "slot": 1,
    "text": "{canonicalAnswer}! {surveyPoints} points.",
    "fallback": [
      "correct",
      "correct-alt"
    ],
    "kind": "dynamic"
  },
  {
    "id": "turn-player",
    "slot": 1,
    "text": "{player}, over to you.",
    "fallback": [
      "turn"
    ],
    "kind": "dynamic"
  },
  {
    "id": "steal-captain-points",
    "slot": 2,
    "text": "With {captainPoints} points, {captain}, you are the captain of your team.",
    "fallback": [
      "steal-captain"
    ],
    "kind": "dynamic"
  },
  {
    "id": "score-award",
    "slot": 2,
    "text": "Team {winningTeam} banks {roundAward} points.",
    "fallback": [
      "round-bank-blue",
      "round-bank-red"
    ],
    "kind": "dynamic"
  },
  {
    "id": "score-close",
    "slot": 2,
    "text": "Only {leadMargin} points between our teams. This is getting close!",
    "fallback": [
      "round-close"
    ],
    "kind": "dynamic"
  },
  {
    "id": "finale-points-needed",
    "slot": 2,
    "text": "{pointsNeeded} points to go.",
    "fallback": [
      "finale-keep-going"
    ],
    "kind": "dynamic"
  },
  {
    "id": "finale-answer",
    "slot": 1,
    "text": "{player} said {submittedAnswer}.",
    "fallback": [
      "submitted"
    ],
    "kind": "dynamic"
  },
  {
    "id": "prize-value",
    "slot": 2,
    "text": "That's worth {prizeValue} in your prize collection!",
    "fallback": [
      "prize-value"
    ],
    "kind": "dynamic"
  }
];
lines.push(
 {id:'qualification-purple',slot:2,scene:'round',text:'Looking at those scores, Team Purple cannot catch Team Yellow now.'},
 {id:'qualification-yellow',slot:2,scene:'round',text:'Looking at those scores, Team Yellow cannot catch Team Purple now.'},
 {id:'qualification-money',slot:1,scene:'round',text:'There is still money on the table, so let us play!'},
 {id:'finale-is-on-board',slot:1,scene:'finale',text:'Is it on the board?'},
 {id:'finale-is-top',slot:1,scene:'finale',text:'But is it our top answer?'},
 {id:'finale-top-confirm',slot:1,scene:'finale',text:'Yes! That is our top answer!'},
 {id:'finale-not-top',slot:1,scene:'finale',text:'Not the top answer this time.'},
 {id:'finale-top-bonus-gone',slot:1,scene:'finale',text:'Ah, that is the top answer bonus gone. But let us keep going and see the other answers.'},
 {id:'finale-effort',slot:1,scene:'finale',text:'Great effort from our finalists!'},
 {id:'finale-jackpot-points',slot:2,scene:'finale',text:'And you have reached the five hundred pound bonus too! The full fifteen hundred pounds is yours!'}
);
lines.push({id:'reveal-missed-intro',slot:2,scene:'round',text:"Let's reveal those answers!"},{id:'face-winner-purple',slot:1,scene:'round',text:'Team Purple wins the face-off!'},{id:'face-winner-yellow',slot:1,scene:'round',text:'Team Yellow wins the face-off!'});lines.push({id:'award-fallback',slot:2,scene:'awards',text:'And here is our next star of the night!'},{id:'award-fallback-single',slot:1,scene:'awards',text:'And here is our next star of the night!'});lines.push({id:'opening-pick-team',slot:2,scene:'opening',text:"Let's meet our teams! Choose your side."},{id:'captains-colour-pick',slot:1,scene:'opening',text:'Captains, choose your team colours!'});for(const colour of ["purple","pink","blue","green","orange","red","ginger","yellow","brown","lime","teal","navy","white","black","peach","grey"]){const name=colour[0].toUpperCase()+colour.slice(1);lines.push({id:'team-colour-'+colour,slot:1,scene:'opening',text:'Team '+name+'!'});if(!['purple','yellow'].includes(colour))lines.push({id:'face-winner-'+colour,slot:1,scene:'round',text:'Team '+name+' wins the face-off!'});lines.push({id:'team-lead-'+colour,slot:2,scene:'round',text:'Team '+name+' takes the lead!'});}lines.push({id:'face-retry-jerry',slot:1,scene:'round',text:'No luck there! Let us give the next two contestants a go.'},{id:'face-retry-janine',slot:2,scene:'round',text:'Come on, someone must know an answer!'},{id:'face-abandon-jerry',slot:1,scene:'round',text:'The survey has beaten us this time. Let us try a new question.'},{id:'face-abandon-janine',slot:2,scene:'round',text:'We will pretend that one never happened!'});for(let i=lines.length-1;i>=0;i--)if(/^prize-(script|value)-\d/.test(lines[i].id))lines.splice(i,1);
for(const line of lines){if(line.scene==='prize')line.text=line.text.replace(/a mystery prize/gi,'bonus money').replace(/our mystery prize/gi,'our bonus money').replace(/your prize collection/gi,'your personal winnings').replace(/their prize collection/gi,'their personal winnings');}
lines.push({"id":"bonus-alert","slot":1,"scene":"prize","kind":"fixed","text":"You've got an answer, and that noise means you've won some bonus money. Let's see what you've got!"},{"id":"bonus-spin-jerry","slot":1,"scene":"prize","kind":"fixed","text":"Give the bonus wheel a spin!"},{"id":"bonus-spin-janine","slot":2,"scene":"prize","kind":"fixed","text":"Give the bonus wheel a spin!"},{"id":"bonus-win-50","slot":1,"scene":"prize","kind":"fixed","text":"You have won fifty pounds in bonus money!"},{"id":"bonus-win-100","slot":1,"scene":"prize","kind":"fixed","text":"You have won one hundred pounds in bonus money!"},{"id":"bonus-win-150","slot":1,"scene":"prize","kind":"fixed","text":"You have won one hundred and fifty pounds in bonus money!"},{"id":"bonus-win-200","slot":1,"scene":"prize","kind":"fixed","text":"You have won two hundred pounds in bonus money!"},{"id":"bonus-win-250","slot":1,"scene":"prize","kind":"fixed","text":"You have won two hundred and fifty pounds in bonus money!"},{"id":"bonus-win-300","slot":1,"scene":"prize","kind":"fixed","text":"You have won three hundred pounds in bonus money!"},{"id":"bonus-win-500","slot":1,"scene":"prize","kind":"fixed","text":"You have won five hundred pounds in bonus money!"});
lines.push(...[{"id":"intro-variant-1-j","slot":1,"scene":"intro","kind":"fixed","text":"Welcome to Survey Says! I'm {{voice1}}. Tonight, being ordinary could make you a fortune."},{"id":"intro-variant-1-n","slot":2,"scene":"intro","kind":"fixed","text":"And I'm {{voice2}}. I'll be keeping score while you lot try to agree with the public."},{"id":"intro-variant-2-j","slot":1,"scene":"intro","kind":"fixed","text":"Hello, I'm {{voice1}}. Welcome to Survey Says! Two teams, one survey board, and absolutely no excuses."},{"id":"intro-variant-2-n","slot":2,"scene":"intro","kind":"fixed","text":"I'm {{voice2}}. Let's hope the answers are better than his jokes."},{"id":"intro-variant-3-j","slot":1,"scene":"intro","kind":"fixed","text":"Welcome back to Survey Says! I'm {{voice1}}. Think like the crowd and you could be our champions."},{"id":"intro-variant-3-n","slot":2,"scene":"intro","kind":"fixed","text":"I'm {{voice2}}. No pressure, everyone. Apart from the scoreboard, the clock and the other team."},{"id":"intro-variant-4-j","slot":1,"scene":"intro","kind":"fixed","text":"I'm {{voice1}}. Welcome to Survey Says! How well do you know the rest of us?"},{"id":"intro-variant-4-n","slot":2,"scene":"intro","kind":"fixed","text":"I'm {{voice2}}. And if you know the answers, please tell your team, not Jerry."},{"id":"intro-variant-5-j","slot":1,"scene":"intro","kind":"fixed","text":"Good evening, contestants! I'm {{voice1}}. Welcome to Survey Says! Find the most popular answers to win."},{"id":"intro-variant-5-n","slot":2,"scene":"intro","kind":"fixed","text":"I'm {{voice2}}. Remember, it's only a game until someone wins."},{"id":"intro-variant-6-j","slot":1,"scene":"intro","kind":"fixed","text":"Hello and welcome to Survey Says! I'm {{voice1}}. The most popular answers are worth the most money."},{"id":"intro-variant-6-n","slot":2,"scene":"intro","kind":"fixed","text":"I'm {{voice2}}. Think obvious, think quickly, and try not to blame your teammates."},{"id":"answer-locked-short","slot":1,"scene":"holding","kind":"fixed","text":"Answer locked!"}]);
lines.push({id:'it-is-there',slot:1,scene:'correct',kind:'fixed',text:'It is there!'});
lines.push({id:'bonus-mystery-box',slot:1,scene:'prize',kind:'fixed',text:"You've found a free Mystery Box! Time to open it!"},{id:'bonus-prize-alert',slot:1,scene:'prize',kind:'fixed',text:"You've found the bonus wheel. Let's see what you've got!"});
// Short interchangeable reactions: one replaces an existing cue, never an extra beat.
lines.push(...[
  {
    "id": "janine-suspense-1",
    "slot": 2,
    "scene": "suspense",
    "text": "Let's see what the board thinks.",
    "kind": "fixed"
  },
  {
    "id": "janine-suspense-2",
    "slot": 2,
    "scene": "suspense",
    "text": "Will the survey agree?",
    "kind": "fixed"
  },
  {
    "id": "janine-suspense-3",
    "slot": 2,
    "scene": "suspense",
    "text": "Is that up there?",
    "kind": "fixed"
  },
  {
    "id": "janine-suspense-4",
    "slot": 2,
    "scene": "suspense",
    "text": "Over to the board!",
    "kind": "fixed"
  },
  {
    "id": "janine-correct-1",
    "slot": 2,
    "scene": "correct",
    "text": "Nice work! More points in the bank.",
    "kind": "fixed"
  },
  {
    "id": "janine-correct-2",
    "slot": 2,
    "scene": "correct",
    "text": "That's another one found!",
    "kind": "fixed"
  },
  {
    "id": "janine-correct-3",
    "slot": 2,
    "scene": "correct",
    "text": "Lovely answer!",
    "kind": "fixed"
  },
  {
    "id": "janine-correct-4",
    "slot": 2,
    "scene": "correct",
    "text": "The board agrees!",
    "kind": "fixed"
  },
  {
    "id": "janine-top-1",
    "slot": 2,
    "scene": "top",
    "text": "Number one! Brilliant!",
    "kind": "fixed"
  },
  {
    "id": "janine-top-2",
    "slot": 2,
    "scene": "top",
    "text": "Right at the top!",
    "kind": "fixed"
  },
  {
    "id": "janine-top-3",
    "slot": 2,
    "scene": "top",
    "text": "That's the big one!",
    "kind": "fixed"
  },
  {
    "id": "janine-wrong-1",
    "slot": 2,
    "scene": "wrong",
    "text": "Unlucky. Not on the board.",
    "kind": "fixed"
  },
  {
    "id": "janine-wrong-2",
    "slot": 2,
    "scene": "wrong",
    "text": "Not this time, I'm afraid.",
    "kind": "fixed"
  },
  {
    "id": "janine-wrong-3",
    "slot": 2,
    "scene": "wrong",
    "text": "Sorry, the survey disagrees.",
    "kind": "fixed"
  },
  {
    "id": "janine-duplicate-1",
    "slot": 2,
    "scene": "duplicate",
    "text": "We've already got that one.",
    "kind": "fixed"
  },
  {
    "id": "janine-duplicate-2",
    "slot": 2,
    "scene": "duplicate",
    "text": "That answer is already on the board.",
    "kind": "fixed"
  },
  {
    "id": "janine-duplicate-3",
    "slot": 2,
    "scene": "duplicate",
    "text": "It's a good answer, but we've had it.",
    "kind": "fixed"
  },
  {
    "id": "janine-timeout-1",
    "slot": 2,
    "scene": "timeout",
    "text": "You are out of time!",
    "kind": "fixed"
  },
  {
    "id": "janine-timeout-2",
    "slot": 2,
    "scene": "timeout",
    "text": "The clock wins that one.",
    "kind": "fixed"
  },
  {
    "id": "janine-timeout-3",
    "slot": 2,
    "scene": "timeout",
    "text": "Out of time, I'm afraid.",
    "kind": "fixed"
  }
]);
lines.push(
 {id:'jerry-top-check-1',slot:1,scene:'top-check',text:'Is that the number one answer?',kind:'fixed'},
 {id:'jerry-top-check-2',slot:1,scene:'top-check',text:'Have you found the top answer?',kind:'fixed'},
 {id:'janine-top-check-1',slot:2,scene:'top-check',text:'But is it number one?',kind:'fixed'},
 {id:'janine-top-check-2',slot:2,scene:'top-check',text:'Will that earn a star?',kind:'fixed'}
);
lines.push(
 {id:'participation-janine-1',slot:2,scene:'awards',kind:'fixed',text:"You might not have won today, but nobody goes home empty-handed. Let's give those winnings a little boost!"},
 {id:'participation-janine-2',slot:2,scene:'awards',kind:'fixed',text:"A little something for taking part. Let's top up those winnings!"},
 {id:'participation-janine-3',slot:2,scene:'awards',kind:'fixed',text:"It wasn't your day on the board, but I've got a little extra cash for you!"},
 {id:'participation-janine-neutral',slot:2,scene:'awards',kind:'fixed',text:"Everyone gets a little something for taking part. Let's top up those winnings!"},
 {id:'participation-jerry',slot:1,scene:'awards',kind:'fixed',text:"Nobody goes home empty-handed. Let's top up those winnings!"}
);
// 1.5.18: repeat-aware round splash lines.
lines.push(
 {id:'brand-classic-again',slot:1,scene:'round-intro',kind:'fixed',text:'Here we go again... Is it thereeeee?'},
 {id:'brand-classic-more',slot:1,scene:'round-intro',kind:'fixed',text:'One more time... Is it thereeeee?'},
 {id:'brand-double-again',slot:1,scene:'round-intro',kind:'fixed',text:'Double Up is back! Twice the points again!'},
 {id:'brand-double-more',slot:1,scene:'round-intro',kind:'fixed',text:'Double Up... one more time!'}
);
// 1.5.18: optional How to Play offered by the presenters after the welcome.
lines.push(
 {id:'howto-offer',slot:1,scene:'howto',kind:'fixed',text:'Before we start, would you like a quick reminder of how to play?'},
 {id:'howto-offer-janine',slot:2,scene:'howto',kind:'fixed',text:'Host, it is your call. Yes or no?'},
 {id:'howto-skip',slot:1,scene:'howto',kind:'fixed',text:'No reminder needed. You all know what you are doing!'},
 {id:'howto-1',slot:1,scene:'howto',kind:'fixed',text:'We asked one hundred people a question. Your job is to find the answers on the board.'},
 {id:'howto-2',slot:2,scene:'howto',kind:'fixed',text:'Each round starts with a face-off. Buzz first and give the best answer to win control for your team.'},
 {id:'howto-3',slot:1,scene:'howto',kind:'fixed',text:'The winning team plays or passes. Take turns finding answers, but three strikes hands the other team a chance to steal.'},
 {id:'howto-4',slot:2,scene:'howto',kind:'fixed',text:'Double Up rounds are worth twice the points, and the winning team can play The Golden Five for a big cash bonus.'},
 {id:'howto-done',slot:1,scene:'howto',kind:'fixed',text:'That is all there is to it. Let us play!'}
);
// 1.5.18: Janine's banked-points line is generated with the score, and custom colours had no
// fixed fallback, so a slow or missing clip left her silent. Each colour now has a fixed fallback.
// Purple and yellow keep their existing round-bank-blue/red clips.
for(const c of ['pink','blue','green','orange','red','ginger','brown','lime','teal','navy','white','black','peach','grey'])
 lines.push({id:'round-bank-team-'+c,slot:2,scene:'round',kind:'fixed',text:'Team '+c[0].toUpperCase()+c.slice(1)+' takes the round bank.'});
module.exports={id:'fortunes',title:'Survey Says!',version:'3.7',lines,exchanges,templates};
