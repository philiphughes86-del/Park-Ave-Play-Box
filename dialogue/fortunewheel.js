'use strict';
module.exports={
  "id": "fortunewheel",
  "title": "Fortune Wheel",
  "version": "0.7",
  "lines": [
    {
      "id": "welcome",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "I'm Ann. Welcome to Fortune Wheel!"
    },
    {
      "id": "intro-classic",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Classic Solve!"
    },
    {
      "id": "round-classic",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Classic Solve. Spin the wheel, find consonants and solve to bank your points."
    },
    {
      "id": "intro-quick",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Quick Solve!"
    },
    {
      "id": "round-quick",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Quick Solve. Everyone can buzz in as the letters appear. Solve first for seven hundred and fifty points."
    },
    {
      "id": "intro-bank",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Spin and Solve!"
    },
    {
      "id": "round-bank",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Spin and Solve. Bank and pass if you fancy playing it safe, or risk another spin."
    },
    {
      "id": "intro-double",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Double Trouble!"
    },
    {
      "id": "round-double",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Double Trouble. Double points, but an extra bankrupt wedge. Lovely."
    },
    {
      "id": "intro-mystery",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Mystery Wheel!"
    },
    {
      "id": "round-mystery",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Mystery Wheel. Find the special tags and claim them with a correct consonant."
    },
    {
      "id": "intro-rush",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Letter Rush!"
    },
    {
      "id": "round-rush",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Letter Rush. You've got twelve seconds per action. No hanging about!"
    },
    {
      "id": "intro-blind",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Blind Fortune!"
    },
    {
      "id": "round-blind",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Blind Fortune. Start with a broad clue; the precise category appears as more letters are revealed."
    },
    {
      "id": "intro-stakes",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "High Stakes!"
    },
    {
      "id": "round-stakes",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "High Stakes. Bigger wedges, dearer vowels and extra risk."
    },
    {
      "id": "intro-finale",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "And our leader plays the Fortune Finale!"
    },
    {
      "id": "spin",
      "slot": 1,
      "scene": "spin",
      "kind": "fixed",
      "text": "Round and round it goes!"
    },
    {
      "id": "bankrupt",
      "slot": 2,
      "scene": "spin",
      "kind": "fixed",
      "text": "Oh no! Bankrupt. There go your round points."
    },
    {
      "id": "lose-turn",
      "slot": 2,
      "scene": "spin",
      "kind": "fixed",
      "text": "Lose a turn. At least your points are safe."
    },
    {
      "id": "letter",
      "slot": 1,
      "scene": "letter",
      "kind": "fixed",
      "text": "Choose a consonant."
    },
    {
      "id": "hit",
      "slot": 1,
      "scene": "letter",
      "kind": "fixed",
      "text": "It's on the board!"
    },
    {
      "id": "miss",
      "slot": 2,
      "scene": "letter",
      "kind": "fixed",
      "text": "Not a single one. Unlucky!"
    },
    {
      "id": "wrong",
      "slot": 2,
      "scene": "solve",
      "kind": "fixed",
      "text": "That's not quite right."
    },
    {
      "id": "solved",
      "slot": 1,
      "scene": "solve",
      "kind": "fixed",
      "text": "You've solved it! Fantastic!"
    },
    {
      "id": "unsolved",
      "slot": 2,
      "scene": "solve",
      "kind": "fixed",
      "text": "Time to reveal the answer."
    },
    {
      "id": "timeout",
      "slot": 2,
      "scene": "turn",
      "kind": "fixed",
      "text": "Time's up. Moving on!"
    },
    {
      "id": "bank",
      "slot": 2,
      "scene": "turn",
      "kind": "fixed",
      "text": "Points safely banked. Who's next?"
    },
    {
      "id": "free-choice",
      "slot": 1,
      "scene": "turn",
      "kind": "fixed",
      "text": "You've got a Free Spin. Do you want to use it?"
    },
    {
      "id": "free-used",
      "slot": 2,
      "scene": "turn",
      "kind": "fixed",
      "text": "Another chance. Make it count!"
    },
    {
      "id": "gamble",
      "slot": 1,
      "scene": "turn",
      "kind": "fixed",
      "text": "Keep your points or gamble for five thousand. What'll it be?"
    },
    {
      "id": "quick-resume",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Keep watching the letters."
    },
    {
      "id": "buzz",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "We've got a buzz! What's your answer?"
    },
    {
      "id": "bonus-pick",
      "slot": 1,
      "scene": "bonus",
      "kind": "fixed",
      "text": "Choose three more consonants and one vowel."
    },
    {
      "id": "bonus-solve",
      "slot": 2,
      "scene": "bonus",
      "kind": "fixed",
      "text": "Thirty seconds. You've got this!"
    },
    {
      "id": "bonus-win",
      "slot": 1,
      "scene": "bonus",
      "kind": "fixed",
      "text": "You've won the Fortune Finale!"
    },
    {
      "id": "bonus-miss",
      "slot": 2,
      "scene": "bonus",
      "kind": "fixed",
      "text": "Not this time. Still a cracking game!"
    },
    {
      "id": "finish",
      "slot": 1,
      "scene": "done",
      "kind": "fixed",
      "text": "That's Fortune Wheel! Ten Fortune Points become one pound of cash."
    },
    {
      "id": "deb-intro",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "And I'm Deb. Here are tonight's rounds!"
    },
    {
      "id": "intro-classic-ann",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Classic Solve!"
    },
    {
      "id": "intro-quick-ann",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Quick Solve!"
    },
    {
      "id": "intro-bank-ann",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Spin and Solve!"
    },
    {
      "id": "intro-double-ann",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Double Trouble!"
    },
    {
      "id": "intro-mystery-ann",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Mystery Wheel!"
    },
    {
      "id": "intro-rush-ann",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Letter Rush!"
    },
    {
      "id": "intro-blind-ann",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Blind Fortune!"
    },
    {
      "id": "intro-stakes-ann",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "High Stakes!"
    },
    {
      "id": "team-intro",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Red versus Teal! Share your points, help your teammates and take turns at the wheel."
    },
    {
      "id": "spin-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Give it a good spin, pet!",
      "group": "spin"
    },
    {
      "id": "spin-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Let's see where it lands.",
      "group": "spin"
    },
    {
      "id": "spin-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Round she goes!",
      "group": "spin"
    },
    {
      "id": "spin-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Come on, wheel!",
      "group": "spin"
    },
    {
      "id": "spin-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Howay, give it some welly!",
      "group": "spin"
    },
    {
      "id": "spin-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Here we go again!",
      "group": "spin"
    },
    {
      "id": "spin-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "No pressure, wheel.",
      "group": "spin"
    },
    {
      "id": "spin-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Big money, please!",
      "group": "spin"
    },
    {
      "id": "letter-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Pick an unused consonant.",
      "group": "letter"
    },
    {
      "id": "letter-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Which consonant are you thinking?",
      "group": "letter"
    },
    {
      "id": "letter-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Time to find a letter.",
      "group": "letter"
    },
    {
      "id": "letter-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Let's see that next consonant.",
      "group": "letter"
    },
    {
      "id": "letter-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Go on, pick a consonant!",
      "group": "letter"
    },
    {
      "id": "letter-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Choose wisely, pet.",
      "group": "letter"
    },
    {
      "id": "letter-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Something good, please! Pick a consonant.",
      "group": "letter"
    },
    {
      "id": "letter-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "What letter are we having?",
      "group": "letter"
    },
    {
      "id": "hit-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Lovely! That's on the board.",
      "group": "hit"
    },
    {
      "id": "hit-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Yes! More points in your round bank.",
      "group": "hit"
    },
    {
      "id": "hit-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "There it is! Keep going.",
      "group": "hit"
    },
    {
      "id": "hit-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Good choice, nicely done.",
      "group": "hit"
    },
    {
      "id": "hit-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Champion! It's there!",
      "group": "hit"
    },
    {
      "id": "hit-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Aye, that's a good one!",
      "group": "hit"
    },
    {
      "id": "hit-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Look at those letters!",
      "group": "hit"
    },
    {
      "id": "hit-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Get in! Keep that turn going.",
      "group": "hit"
    },
    {
      "id": "miss-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "No match this time. Unlucky.",
      "group": "miss"
    },
    {
      "id": "miss-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Not on this board, I'm afraid.",
      "group": "miss"
    },
    {
      "id": "miss-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "No letters to reveal. We move on.",
      "group": "miss"
    },
    {
      "id": "miss-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "That's a miss, unfortunately.",
      "group": "miss"
    },
    {
      "id": "miss-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, pet! Not a single one.",
      "group": "miss"
    },
    {
      "id": "miss-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Not there! The wheel's not your problem this time.",
      "group": "miss"
    },
    {
      "id": "miss-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "I thought that might be there!",
      "group": "miss"
    },
    {
      "id": "miss-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "No joy there, man.",
      "group": "miss"
    },
    {
      "id": "wrong-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "That's not the solution, I'm afraid.",
      "group": "wrong"
    },
    {
      "id": "wrong-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Not quite the phrase we're looking for.",
      "group": "wrong"
    },
    {
      "id": "wrong-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Good try, but that's not it.",
      "group": "wrong"
    },
    {
      "id": "wrong-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "We'll keep the puzzle going.",
      "group": "wrong"
    },
    {
      "id": "wrong-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, not quite!",
      "group": "wrong"
    },
    {
      "id": "wrong-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Nope, not the one, pet.",
      "group": "wrong"
    },
    {
      "id": "wrong-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Nice try! Back to the board.",
      "group": "wrong"
    },
    {
      "id": "wrong-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "I was ready to celebrate then! Not this time.",
      "group": "wrong"
    },
    {
      "id": "bankrupt-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh no! Your round bank is gone.",
      "group": "bankrupt"
    },
    {
      "id": "bankrupt-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Bankrupt! That's the risk of another spin.",
      "group": "bankrupt"
    },
    {
      "id": "bankrupt-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Your saved points are safe, but the round bank is empty.",
      "group": "bankrupt"
    },
    {
      "id": "bankrupt-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "That's a painful landing. Bankrupt!",
      "group": "bankrupt"
    },
    {
      "id": "bankrupt-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, man! Bankrupt!",
      "group": "bankrupt"
    },
    {
      "id": "bankrupt-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "And there goes the round bank. Ouch!",
      "group": "bankrupt"
    },
    {
      "id": "bankrupt-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "That wheel's got a wicked sense of humour.",
      "group": "bankrupt"
    },
    {
      "id": "bankrupt-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Nooo! Not the bankrupt wedge!",
      "group": "bankrupt"
    },
    {
      "id": "lose-turn-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Lose a turn! Your points stay safe.",
      "group": "lose-turn"
    },
    {
      "id": "lose-turn-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "That's a pass to the next contestant.",
      "group": "lose-turn"
    },
    {
      "id": "lose-turn-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "No points lost, but your turn is over.",
      "group": "lose-turn"
    },
    {
      "id": "lose-turn-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "The wheel says it's somebody else's go.",
      "group": "lose-turn"
    },
    {
      "id": "lose-turn-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, unlucky! Lose a turn.",
      "group": "lose-turn"
    },
    {
      "id": "lose-turn-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Never mind, pet. At least the points are safe.",
      "group": "lose-turn"
    },
    {
      "id": "lose-turn-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Sit this one out. Your round bank is still there.",
      "group": "lose-turn"
    },
    {
      "id": "lose-turn-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "That was a rather unhelpful spin!",
      "group": "lose-turn"
    },
    {
      "id": "solved-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Yes! That's the puzzle solved!",
      "group": "solved"
    },
    {
      "id": "solved-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Superb! You've found our answer.",
      "group": "solved"
    },
    {
      "id": "solved-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Fantastic solve! Those points are yours.",
      "group": "solved"
    },
    {
      "id": "solved-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Beautifully done! That's the solution.",
      "group": "solved"
    },
    {
      "id": "solved-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Get in! What a solve!",
      "group": "solved"
    },
    {
      "id": "solved-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Champion! You got it!",
      "group": "solved"
    },
    {
      "id": "solved-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, that was a cracking answer!",
      "group": "solved"
    },
    {
      "id": "solved-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "That's it! Look at you!",
      "group": "solved"
    },
    {
      "id": "unsolved-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "We'll reveal the answer now.",
      "group": "unsolved"
    },
    {
      "id": "unsolved-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "No solve this round. Here's what we were looking for.",
      "group": "unsolved"
    },
    {
      "id": "unsolved-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Let's see the completed board.",
      "group": "unsolved"
    },
    {
      "id": "unsolved-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "That one got away from us.",
      "group": "unsolved"
    },
    {
      "id": "unsolved-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Well, that was a tricky one!",
      "group": "unsolved"
    },
    {
      "id": "unsolved-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Nobody cracked it. Let's have a look.",
      "group": "unsolved"
    },
    {
      "id": "unsolved-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, now it seems obvious!",
      "group": "unsolved"
    },
    {
      "id": "unsolved-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Time to put us all out of our misery.",
      "group": "unsolved"
    },
    {
      "id": "timeout-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Time is up. Next contestant, please.",
      "group": "timeout"
    },
    {
      "id": "timeout-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "That's the end of the time allowance.",
      "group": "timeout"
    },
    {
      "id": "timeout-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "We'll move along to the next turn.",
      "group": "timeout"
    },
    {
      "id": "timeout-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "The clock has beaten you this time.",
      "group": "timeout"
    },
    {
      "id": "timeout-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Time's up, pet!",
      "group": "timeout"
    },
    {
      "id": "timeout-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, the clock's not waiting for anyone!",
      "group": "timeout"
    },
    {
      "id": "timeout-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Too much thinking, not enough time!",
      "group": "timeout"
    },
    {
      "id": "timeout-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Howay, next turn!",
      "group": "timeout"
    },
    {
      "id": "bank-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Points safely banked. A sensible choice.",
      "group": "bank"
    },
    {
      "id": "bank-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Those points are now secure.",
      "group": "bank"
    },
    {
      "id": "bank-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Banked and passed. On we go.",
      "group": "bank"
    },
    {
      "id": "bank-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Playing it safe pays off this time.",
      "group": "bank"
    },
    {
      "id": "bank-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Aye, put those points away!",
      "group": "bank"
    },
    {
      "id": "bank-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Very sensible. I like a bit of safety.",
      "group": "bank"
    },
    {
      "id": "bank-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Bank it! No wheel can take those now.",
      "group": "bank"
    },
    {
      "id": "bank-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "That's one way to avoid a nasty surprise!",
      "group": "bank"
    },
    {
      "id": "free-choice-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "You have a Free Spin. Use it or pass?",
      "group": "free-choice"
    },
    {
      "id": "free-choice-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Would you like to spend your Free Spin?",
      "group": "free-choice"
    },
    {
      "id": "free-choice-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "You can rescue your turn with that Free Spin.",
      "group": "free-choice"
    },
    {
      "id": "free-choice-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "A Free Spin is available if you want to stay in play.",
      "group": "free-choice"
    },
    {
      "id": "free-choice-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "You've got a lifeline, pet! Use your Free Spin?",
      "group": "free-choice"
    },
    {
      "id": "free-choice-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Fancy another go with that Free Spin?",
      "group": "free-choice"
    },
    {
      "id": "free-choice-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Not finished yet! Want to use your rescue?",
      "group": "free-choice"
    },
    {
      "id": "free-choice-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Go on, decide whether to use that Free Spin.",
      "group": "free-choice"
    },
    {
      "id": "free-used-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Free Spin used. You're still playing.",
      "group": "free-used"
    },
    {
      "id": "free-used-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Another opportunity. Make it count.",
      "group": "free-used"
    },
    {
      "id": "free-used-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "You've rescued your turn.",
      "group": "free-used"
    },
    {
      "id": "free-used-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "The Free Spin keeps you at the wheel.",
      "group": "free-used"
    },
    {
      "id": "free-used-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Back in the game, pet!",
      "group": "free-used"
    },
    {
      "id": "free-used-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "A second chance! Don't waste it!",
      "group": "free-used"
    },
    {
      "id": "free-used-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "That's your lifeline spent. Here we go!",
      "group": "free-used"
    },
    {
      "id": "free-used-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Lucky you! Another go!",
      "group": "free-used"
    },
    {
      "id": "gamble-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Keep your points or risk them for five thousand more.",
      "group": "gamble"
    },
    {
      "id": "gamble-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Will you take the gamble? Five thousand extra points or bankrupt.",
      "group": "gamble"
    },
    {
      "id": "gamble-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Play it safe, or take the chance for a big bonus.",
      "group": "gamble"
    },
    {
      "id": "gamble-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "It's your choice: keep the round bank or gamble.",
      "group": "gamble"
    },
    {
      "id": "gamble-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Five thousand extra points! Tempted?",
      "group": "gamble"
    },
    {
      "id": "gamble-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, this is where it gets interesting! Gamble or keep?",
      "group": "gamble"
    },
    {
      "id": "gamble-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "How brave are you feeling? Keep it or risk it!",
      "group": "gamble"
    },
    {
      "id": "gamble-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Big bonus or bankrupt. No pressure, pet!",
      "group": "gamble"
    },
    {
      "id": "quick-resume-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Keep watching the board.",
      "group": "quick-resume"
    },
    {
      "id": "quick-resume-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "More letters are coming.",
      "group": "quick-resume"
    },
    {
      "id": "quick-resume-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Stay ready for the next reveal.",
      "group": "quick-resume"
    },
    {
      "id": "quick-resume-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "The puzzle continues.",
      "group": "quick-resume"
    },
    {
      "id": "quick-resume-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Eyes on the letters!",
      "group": "quick-resume"
    },
    {
      "id": "quick-resume-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Howay, somebody must know it!",
      "group": "quick-resume"
    },
    {
      "id": "quick-resume-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Keep those fingers ready!",
      "group": "quick-resume"
    },
    {
      "id": "quick-resume-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Still time to work it out!",
      "group": "quick-resume"
    },
    {
      "id": "buzz-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "We've got a buzz. Give us your solution.",
      "group": "buzz"
    },
    {
      "id": "buzz-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "First to the buzzer! What's your answer?",
      "group": "buzz"
    },
    {
      "id": "buzz-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "You're in. Let's hear the solution.",
      "group": "buzz"
    },
    {
      "id": "buzz-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Tell us what you think the puzzle says.",
      "group": "buzz"
    },
    {
      "id": "buzz-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, quick fingers! What's the answer?",
      "group": "buzz"
    },
    {
      "id": "buzz-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Go on, pet! What have you got?",
      "group": "buzz"
    },
    {
      "id": "buzz-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Somebody's confident! Let's hear it.",
      "group": "buzz"
    },
    {
      "id": "buzz-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Straight in there! Give us the answer.",
      "group": "buzz"
    },
    {
      "id": "bonus-pick-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Choose three consonants and one vowel.",
      "group": "bonus-pick"
    },
    {
      "id": "bonus-pick-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Pick your extra letters for the finale.",
      "group": "bonus-pick"
    },
    {
      "id": "bonus-pick-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Three consonants, one vowel. Choose carefully.",
      "group": "bonus-pick"
    },
    {
      "id": "bonus-pick-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Add four letters to the board, starting with your choices.",
      "group": "bonus-pick"
    },
    {
      "id": "bonus-pick-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Right, pet, three consonants and a vowel!",
      "group": "bonus-pick"
    },
    {
      "id": "bonus-pick-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Let's get those extra letters picked!",
      "group": "bonus-pick"
    },
    {
      "id": "bonus-pick-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Choose carefully. This is the big one!",
      "group": "bonus-pick"
    },
    {
      "id": "bonus-pick-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Four extra letters: three consonants and a vowel.",
      "group": "bonus-pick"
    },
    {
      "id": "bonus-solve-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Thirty seconds. Give us your solution.",
      "group": "bonus-solve"
    },
    {
      "id": "bonus-solve-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Your final puzzle starts now.",
      "group": "bonus-solve"
    },
    {
      "id": "bonus-solve-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "You've got thirty seconds to solve it.",
      "group": "bonus-solve"
    },
    {
      "id": "bonus-solve-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "The clock is ready. Best of luck!",
      "group": "bonus-solve"
    },
    {
      "id": "bonus-solve-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Howay! You can do this! Thirty seconds!",
      "group": "bonus-solve"
    },
    {
      "id": "bonus-solve-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Come on, pet! Solve that puzzle!",
      "group": "bonus-solve"
    },
    {
      "id": "bonus-solve-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "This is it! Thirty seconds!",
      "group": "bonus-solve"
    },
    {
      "id": "bonus-solve-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Big moment! Let's hear that answer!",
      "group": "bonus-solve"
    },
    {
      "id": "bonus-win-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "You've won the Fortune Finale, well done!",
      "group": "bonus-win"
    },
    {
      "id": "bonus-win-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Outstanding! The finale prize is yours.",
      "group": "bonus-win"
    },
    {
      "id": "bonus-win-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "That's the final answer! Congratulations.",
      "group": "bonus-win"
    },
    {
      "id": "bonus-win-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "What a finish! You've won the bonus.",
      "group": "bonus-win"
    },
    {
      "id": "bonus-win-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Champion! You've won the finale!",
      "group": "bonus-win"
    },
    {
      "id": "bonus-win-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Get in! What a way to finish!",
      "group": "bonus-win"
    },
    {
      "id": "bonus-win-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, that was brilliant! The bonus is yours!",
      "group": "bonus-win"
    },
    {
      "id": "bonus-win-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "What a cracking finale! Well done, pet!",
      "group": "bonus-win"
    },
    {
      "id": "bonus-miss-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Not this time, but what a great game.",
      "group": "bonus-miss"
    },
    {
      "id": "bonus-miss-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "The finale has beaten us today.",
      "group": "bonus-miss"
    },
    {
      "id": "bonus-miss-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "That's not the answer. Congratulations on getting this far.",
      "group": "bonus-miss"
    },
    {
      "id": "bonus-miss-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Unlucky! Let's reveal the final puzzle.",
      "group": "bonus-miss"
    },
    {
      "id": "bonus-miss-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, pet! So unlucky!",
      "group": "bonus-miss"
    },
    {
      "id": "bonus-miss-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Not today, but you've done brilliantly.",
      "group": "bonus-miss"
    },
    {
      "id": "bonus-miss-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Ah, the wheel wins this one!",
      "group": "bonus-miss"
    },
    {
      "id": "bonus-miss-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Never mind! That was a cracking effort.",
      "group": "bonus-miss"
    },
    {
      "id": "vowel-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "There's your vowel on the board.",
      "group": "vowel"
    },
    {
      "id": "vowel-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "That vowel was worth buying.",
      "group": "vowel"
    },
    {
      "id": "vowel-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Yes, another part of the puzzle is revealed.",
      "group": "vowel"
    },
    {
      "id": "vowel-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Good vowel choice!",
      "group": "vowel"
    },
    {
      "id": "vowel-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Aye, money well spent!",
      "group": "vowel"
    },
    {
      "id": "vowel-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "There it is, pet!",
      "group": "vowel"
    },
    {
      "id": "vowel-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "That's a helpful little vowel!",
      "group": "vowel"
    },
    {
      "id": "vowel-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Nice! The letters are coming together.",
      "group": "vowel"
    },
    {
      "id": "gamble-win-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "The gamble paid off! Five thousand extra points.",
      "group": "gamble-win"
    },
    {
      "id": "gamble-win-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "You've won the mystery gamble.",
      "group": "gamble-win"
    },
    {
      "id": "gamble-win-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Five thousand added to your round bank!",
      "group": "gamble-win"
    },
    {
      "id": "gamble-win-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "That's a successful gamble. Well done.",
      "group": "gamble-win"
    },
    {
      "id": "gamble-win-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Get in! Five thousand more!",
      "group": "gamble-win"
    },
    {
      "id": "gamble-win-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "You brave thing! That paid off!",
      "group": "gamble-win"
    },
    {
      "id": "gamble-win-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Champion! That's a big bonus!",
      "group": "gamble-win"
    },
    {
      "id": "gamble-win-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, look at that bank now!",
      "group": "gamble-win"
    },
    {
      "id": "gamble-keep-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "You've kept your points safely in the round bank.",
      "group": "gamble-keep"
    },
    {
      "id": "gamble-keep-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "No gamble today. Your points remain.",
      "group": "gamble-keep"
    },
    {
      "id": "gamble-keep-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "A sensible decision. The bank stays intact.",
      "group": "gamble-keep"
    },
    {
      "id": "gamble-keep-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Keeping your round points. On we go.",
      "group": "gamble-keep"
    },
    {
      "id": "gamble-keep-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Aye, don't blame you! Keep the points.",
      "group": "gamble-keep"
    },
    {
      "id": "gamble-keep-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Playing it safe, pet. Fair enough.",
      "group": "gamble-keep"
    },
    {
      "id": "gamble-keep-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "No risk this time!",
      "group": "gamble-keep"
    },
    {
      "id": "gamble-keep-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Wise choice. Let's keep playing.",
      "group": "gamble-keep"
    },
    {
      "id": "quick-miss-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Not the answer. The other contestants can still buzz.",
      "group": "quick-miss"
    },
    {
      "id": "quick-miss-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "That solution isn't correct. Back to the board.",
      "group": "quick-miss"
    },
    {
      "id": "quick-miss-v1-3",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Unlucky. The remaining players get another chance.",
      "group": "quick-miss"
    },
    {
      "id": "quick-miss-v1-4",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "We'll reveal more letters for everyone else.",
      "group": "quick-miss"
    },
    {
      "id": "quick-miss-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, not quite! Anybody else?",
      "group": "quick-miss"
    },
    {
      "id": "quick-miss-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Nope! The rest of you, get ready.",
      "group": "quick-miss"
    },
    {
      "id": "quick-miss-v2-3",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Nice try, pet! Still open to the others.",
      "group": "quick-miss"
    },
    {
      "id": "quick-miss-v2-4",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "That wasn't it. Eyes back on the board!",
      "group": "quick-miss"
    },
    {
      "id": "tag-box-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "You've claimed the mystery box tag.",
      "group": "tag-box"
    },
    {
      "id": "tag-box-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "The box is yours for this match.",
      "group": "tag-box"
    },
    {
      "id": "tag-box-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Ooh, a mystery box!",
      "group": "tag-box"
    },
    {
      "id": "tag-box-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Lovely! A box off the wheel!",
      "group": "tag-box"
    },
    {
      "id": "tag-free-spin-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "You've earned a Free Spin rescue.",
      "group": "tag-free-spin"
    },
    {
      "id": "tag-free-spin-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "A Free Spin is now available for your next miss.",
      "group": "tag-free-spin"
    },
    {
      "id": "tag-free-spin-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Champion! A lifeline for later.",
      "group": "tag-free-spin"
    },
    {
      "id": "tag-free-spin-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "A Free Spin! Keep that handy, pet!",
      "group": "tag-free-spin"
    },
    {
      "id": "tag-double-up-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Double Up! Your next scoring consonant earns double.",
      "group": "tag-double-up"
    },
    {
      "id": "tag-double-up-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "You've picked up Double Up.",
      "group": "tag-double-up"
    },
    {
      "id": "tag-double-up-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Ooh, double the next hit!",
      "group": "tag-double-up"
    },
    {
      "id": "tag-double-up-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Look at that! Double Up!",
      "group": "tag-double-up"
    },
    {
      "id": "tag-golden-ticket-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "A Golden Ticket adds one thousand points to your potential finale prize.",
      "group": "tag-golden-ticket"
    },
    {
      "id": "tag-golden-ticket-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "You've claimed a Golden Ticket.",
      "group": "tag-golden-ticket"
    },
    {
      "id": "tag-golden-ticket-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "A Golden Ticket! That's a lovely prize.",
      "group": "tag-golden-ticket"
    },
    {
      "id": "tag-golden-ticket-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Keep that ticket safe, pet!",
      "group": "tag-golden-ticket"
    },
    {
      "id": "tag-bonus-v1-1",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "One thousand extra round points!",
      "group": "tag-bonus"
    },
    {
      "id": "tag-bonus-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "You've collected the bonus tag.",
      "group": "tag-bonus"
    },
    {
      "id": "tag-bonus-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Get in! A thousand more!",
      "group": "tag-bonus"
    },
    {
      "id": "tag-bonus-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Oh, lovely! Extra points!",
      "group": "tag-bonus"
    },
    {
      "id": "round-classic-extra-ann",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Spin, find consonants or buy vowels, then solve to bank your round points plus five hundred.",
      "group": "round-classic"
    },
    {
      "id": "round-classic-extra-deb",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Spin for points, buy vowels if you need them, and solve for your round bank plus five hundred!",
      "group": "round-classic"
    },
    {
      "id": "round-quick-extra-ann",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Letters appear automatically. Each side gets one chance to buzz and solve for seven hundred and fifty points.",
      "group": "round-quick"
    },
    {
      "id": "round-quick-extra-deb",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "One attempt per side, pet! Buzz as the letters appear. Seven hundred and fifty points if you crack it.",
      "group": "round-quick"
    },
    {
      "id": "round-bank-extra-ann",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "You may bank your round points and pass, or keep risking the wheel. Solve for the puzzle bonus.",
      "group": "round-bank"
    },
    {
      "id": "round-bank-extra-deb",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Bank and pass if you're nervous, or spin again. Solve the puzzle to add five hundred.",
      "group": "round-bank"
    },
    {
      "id": "round-double-extra-ann",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Number wedges are doubled, but there's another bankrupt wedge. Solve to bank your round points.",
      "group": "round-double"
    },
    {
      "id": "round-double-extra-deb",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Double the points, extra bankrupt risk! Solve to keep those points, pet.",
      "group": "round-double"
    },
    {
      "id": "round-mystery-extra-ann",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Correct consonants collect special tags you land on. Solve to bank your points.",
      "group": "round-mystery"
    },
    {
      "id": "round-mystery-extra-deb",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Keep an eye out for special tags! Find a matching consonant to claim one.",
      "group": "round-mystery"
    },
    {
      "id": "round-rush-extra-ann",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Each action gives you at most twelve seconds. Spin, choose a letter or solve quickly.",
      "group": "round-rush"
    },
    {
      "id": "round-rush-extra-deb",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Howay, twelve seconds per action at most! No time for a cup of tea!",
      "group": "round-rush"
    },
    {
      "id": "round-blind-extra-ann",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "We start with a broad clue. Reveal letters to unlock the precise category, then solve.",
      "group": "round-blind"
    },
    {
      "id": "round-blind-extra-deb",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Start with a broad clue, pet. More letters will unlock the proper category.",
      "group": "round-blind"
    },
    {
      "id": "round-stakes-extra-ann",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "The number wedges are bigger, vowels cost four hundred and there's extra bankrupt risk.",
      "group": "round-stakes"
    },
    {
      "id": "round-stakes-extra-deb",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Big points, big decisions! Vowels cost four hundred, and there's another bankrupt wedge.",
      "group": "round-stakes"
    },
    {
      "id": "award-puzzle-master-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Puzzle Master! For the most puzzles solved."
    },
    {
      "id": "award-puzzle-master-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Puzzle Master! For the most puzzles solved."
    },
    {
      "id": "award-big-bank-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Big Bank! For the highest banked score."
    },
    {
      "id": "award-big-bank-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Big Bank! For the highest banked score."
    },
    {
      "id": "award-letter-legend-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Letter Legend! For revealing the most letters."
    },
    {
      "id": "award-letter-legend-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Letter Legend! For revealing the most letters."
    },
    {
      "id": "award-consonant-king-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Consonant King! For the most consonant matches."
    },
    {
      "id": "award-consonant-king-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Consonant King! For the most consonant matches."
    },
    {
      "id": "award-vowel-hunter-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Vowel Hunter! For buying the most vowels."
    },
    {
      "id": "award-vowel-hunter-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Vowel Hunter! For buying the most vowels."
    },
    {
      "id": "award-wheel-warrior-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Wheel Warrior! For the most spins."
    },
    {
      "id": "award-wheel-warrior-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Wheel Warrior! For the most spins."
    },
    {
      "id": "award-bankrupt-magnet-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Bankrupt Magnet! For finding bankrupt the most."
    },
    {
      "id": "award-bankrupt-magnet-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Bankrupt Magnet! For finding bankrupt the most."
    },
    {
      "id": "award-biggest-hit-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Biggest Hit! For the highest single-letter score."
    },
    {
      "id": "award-biggest-hit-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Biggest Hit! For the highest single-letter score."
    },
    {
      "id": "award-close-call-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Close Call! For the most missed letters."
    },
    {
      "id": "award-close-call-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Close Call! For the most missed letters."
    },
    {
      "id": "award-bonus-star-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Bonus Star! For cracking the Fortune Finale."
    },
    {
      "id": "award-bonus-star-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Bonus Star! For cracking the Fortune Finale."
    },
    {
      "id": "award-safe-hands-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Safe Hands! For the most points voluntarily banked."
    },
    {
      "id": "award-safe-hands-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Safe Hands! For the most points voluntarily banked."
    },
    {
      "id": "award-prize-hunter-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Prize Hunter! For collecting the most wheel tags."
    },
    {
      "id": "award-prize-hunter-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Prize Hunter! For collecting the most wheel tags."
    },
    {
      "id": "intro-duo-ann",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Deb, are you ready?"
    },
    {
      "id": "intro-duo-deb",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Aye! Let's get that wheel spinning!"
    },
    {
      "id": "award-intro-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Before we go, it's time for tonight's special awards!"
    },
    {
      "id": "award-intro-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Twenty-five pounds for every award winner. Lovely!"
    },
    {
      "id": "award-reveal-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Congratulations to our award winners!"
    },
    {
      "id": "award-reveal-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "Champion! That's another twenty-five pounds each!"
    },
    {
      "id": "winner-ann",
      "slot": 1,
      "scene": "awards",
      "kind": "fixed",
      "text": "Congratulations to our Fortune Wheel champions!"
    },
    {
      "id": "winner-deb",
      "slot": 2,
      "scene": "awards",
      "kind": "fixed",
      "text": "What a cracking game! Give yourselves a round of applause!"
    },
    {
      "id": "joint-finale-ann",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Fortune Finale!"
    },
    {
      "id": "joint-finale-deb",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Fortune Finale!"
    },
    {
      "id": "joint-game-ann",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Fortune Wheel!"
    },
    {
      "id": "joint-game-deb",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Fortune Wheel!"
    }
  ],
  "exchanges": [
    {
      "id": "joint-classic",
      "cues": [
        "intro-classic-ann",
        "intro-classic"
      ]
    },
    {
      "id": "joint-quick",
      "cues": [
        "intro-quick-ann",
        "intro-quick"
      ]
    },
    {
      "id": "joint-bank",
      "cues": [
        "intro-bank-ann",
        "intro-bank"
      ]
    },
    {
      "id": "joint-double",
      "cues": [
        "intro-double-ann",
        "intro-double"
      ]
    },
    {
      "id": "joint-mystery",
      "cues": [
        "intro-mystery-ann",
        "intro-mystery"
      ]
    },
    {
      "id": "joint-rush",
      "cues": [
        "intro-rush-ann",
        "intro-rush"
      ]
    },
    {
      "id": "joint-blind",
      "cues": [
        "intro-blind-ann",
        "intro-blind"
      ]
    },
    {
      "id": "joint-stakes",
      "cues": [
        "intro-stakes-ann",
        "intro-stakes"
      ]
    },
    {"id": "intro-treasure-ann", "slot": 1, "scene": "play", "kind": "fixed", "text": "Next, the Treasure Wheel."},
    {"id": "intro-treasure", "slot": 2, "scene": "play", "kind": "fixed", "text": "Find special rewards on the wheel and claim them with a correct letter."},
    {"id": "round-treasure", "slot": 1, "scene": "play", "kind": "fixed", "text": "Time for the Treasure Wheel. Watch for those prize cards."},
    {"id": "intro-dash-ann", "slot": 1, "scene": "play", "kind": "fixed", "text": "We finish with the Final Dash."},
    {"id": "intro-dash", "slot": 2, "scene": "play", "kind": "fixed", "text": "One fixed letter value, no more spins. Choose a letter, then solve or pass."},
    {"id": "round-dash", "slot": 1, "scene": "play", "kind": "fixed", "text": "Final Dash! The letter value is fixed. One letter, then solve or pass."},
    {"id": "dash-solve", "slot": 2, "scene": "play", "kind": "fixed", "text": "Can you solve it now, or will you pass?"},
    {"id": "shield-choice", "slot": 2, "scene": "play", "kind": "fixed", "text": "Bankrupt! Will you use your shield to save your points?"},
    {"id": "shield-used", "slot": 1, "scene": "play", "kind": "fixed", "text": "Shield used. Your points are safe!"},
    {"id": "tag-bankrupt-shield", "slot": 2, "scene": "play", "kind": "fixed", "text": "You have earned a Bankrupt Shield! Keep it for when you need it."}
  ],
  "runtime": {
    "mode": "prepared-only",
    "voiceSlots": 2,
    "jointAnnouncements": true
  }
};
