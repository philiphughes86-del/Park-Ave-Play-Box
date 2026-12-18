'use strict';
module.exports={
  "id": "fortunewheel",
  "title": "Fortune Wheel",
  "version": "1.0",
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
      "text": "Time for Classic! Take turns to spin the wheel and find consonants. Buy a vowel if you can afford it, or solve on your turn."
    },
    {
      "id": "intro-quick",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Quick Fire!"
    },
    {
      "id": "round-quick",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "It's Quick Fire! Letters appear every three seconds. Buzz in as soon as you know the answer!"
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
      "text": "Spin and Solve! Spin the alphabet wheel. Each letter has the same chance. You get five hundred points for each new matching letter, then solve or pass."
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
      "text": "Blind Fortune! The category is hidden. Land on the Category wedge to reveal it and spin again."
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
      "text": "Keep your points or take the gamble? What'll it be?"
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
      "text": "That's Fortune Wheel! Ten Fortune Points become one pound of cash, plus any cash prizes you banked."
    },
    {
      "id": "deb-intro",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "And I'm Deb! Tonight it's all about those letters, that wheel and a little bit of luck."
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
      "text": "Quick Fire!"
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
      "text": "Double Up! This wedge is now worth twice as much.",
      "group": "tag-double-up"
    },
    {
      "id": "tag-double-up-v1-2",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Double Up! This wedge is now worth twice as much.",
      "group": "tag-double-up"
    },
    {
      "id": "tag-double-up-v2-1",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Double Up! This wedge is now worth twice as much.",
      "group": "tag-double-up"
    },
    {
      "id": "tag-double-up-v2-2",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Double Up! This wedge is now worth twice as much.",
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
      "text": "Time for Classic! Take turns spinning for consonants, buy a vowel for two hundred and fifty round points if you can afford it, or solve on your turn.",
      "group": "round-classic"
    },
    {
      "id": "round-classic-extra-deb",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "You can solve instead of spinning on your turn. And don't land on Bankrupt, or your round points will go!",
      "group": "round-classic"
    },
    {
      "id": "round-quick-extra-ann",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Quick Fire! One attempt per side. Letters appear every three seconds; buzz in and solve for seven hundred and fifty points.",
      "group": "round-quick"
    },
    {
      "id": "round-quick-extra-deb",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Quick Fire! Watch the letters appear every three seconds. Buzz in if you know it before someone else does!",
      "group": "round-quick"
    },
    {
      "id": "round-bank-extra-ann",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "One spin, one letter, one chance to solve! Even a letter that finds nothing gives you the chance to guess.",
      "group": "round-bank"
    },
    {
      "id": "round-bank-extra-deb",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "The wheel picks a letter from A to Z. Five hundred per new match. Now solve or pass!",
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
      "id": "round-blind-extra-ann",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "No category clue this time. Land on the Category wedge to reveal it.",
      "group": "round-blind"
    },
    {
      "id": "round-blind-extra-deb",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "That category stays hidden until somebody spins the Category wedge!",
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
    },
    {
      "id": "intro-dash-ann",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "We finish with the Final Dash."
    },
    {
      "id": "intro-dash",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "One fixed letter value, no more spins. Choose a letter, then solve or pass."
    },
    {
      "id": "round-dash",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Final Dash! The letter value is fixed. One letter, then solve or pass."
    },
    {
      "id": "dash-solve",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Can you solve it now, or will you pass?"
    },
    {
      "id": "shield-choice",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "Bankrupt! Will you use your shield to save your points?"
    },
    {
      "id": "shield-used",
      "slot": 1,
      "scene": "play",
      "kind": "fixed",
      "text": "Shield used. Your points are safe!"
    },
    {
      "id": "tag-bankrupt-shield",
      "slot": 2,
      "scene": "play",
      "kind": "fixed",
      "text": "You've earned a Bankrupt Shield! Save it for a later round or use it next time you land on Bankrupt."
    },
    {
      "id": "howto-offer",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Before we start, would you like us to explain how to play?"
    },
    {
      "id": "howto-1",
      "slot": 2,
      "scene": "guide",
      "kind": "fixed",
      "text": "Look at the puzzle board. Every puzzle has a category, and the blanks are letters waiting to be revealed."
    },
    {
      "id": "howto-2",
      "slot": 1,
      "scene": "guide",
      "kind": "fixed",
      "text": "In Quick Fire, buzz in when you know the whole phrase. Each side gets one chance to solve."
    },
    {
      "id": "howto-3",
      "slot": 2,
      "scene": "guide",
      "kind": "fixed",
      "text": "On your turn, spin for consonants, buy vowels with round points, or solve. Bankrupt loses your unbanked points."
    },
    {
      "id": "howto-4",
      "slot": 1,
      "scene": "guide",
      "kind": "fixed",
      "text": "Cash prizes go straight into your Play Box bank. Ten Fortune Points turn into one pound at the end. Team winnings are shared."
    },
    {
      "id": "classic-bankrupt",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "And don't land on Bankrupt! Those round points will be gone."
    },
    {
      "id": "joint-catchphrase-ann",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Spin that wheel!"
    },
    {
      "id": "joint-catchphrase-deb",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Spin that wheel!"
    },
    {
      "id": "category-spin",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Time for a spin of the category wheel! What will it be?"
    },
    {
      "id": "category-settle",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "That's our category. Let's see the puzzle!"
    },
    {
      "id": "quick-filler-ann",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Anyone know it yet? Buzz in if you do!",
      "group": "quick-filler"
    },
    {
      "id": "quick-filler-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "It's starting to take shape. Get in before someone else does!",
      "group": "quick-filler"
    },
    {
      "id": "player-intro-ann",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Our next contestant has come all the way from somewhere. We're just pleased they're here."
    },
    {
      "id": "player-intro-deb",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Lovely to have our next contestant with us. Good luck, you'll need it against this lot!"
    },
    {
      "id": "player-intro-ann-alt",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Our next player looks ready for action. Let's see if the wheel agrees."
    },
    {
      "id": "player-intro-deb-alt",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "A big welcome to our next player! No pressure, but everyone's watching."
    },
    {
      "id": "player-intro-ann-3",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Our next contestant looks very confident. That's usually how the trouble starts."
    },
    {
      "id": "player-intro-deb-3",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Let's hear it for our next contestant. We promise the wheel is mostly friendly."
    },
    {
      "id": "player-intro-ann-4",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Our next contestant is here for the glory. Or possibly just the snacks."
    },
    {
      "id": "player-intro-deb-4",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "A very warm welcome to our next contestant. The letters are ready when you are."
    },
    {
      "id": "category-0",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is a saying."
    },
    {
      "id": "category-0-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "We're looking for a saying."
    },
    {
      "id": "category-1",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is something you do."
    },
    {
      "id": "category-1-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "We're looking for something you do."
    },
    {
      "id": "category-2",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is an object."
    },
    {
      "id": "category-2-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "We're looking for an object."
    },
    {
      "id": "category-3",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is food and drink."
    },
    {
      "id": "category-3-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "We're looking for food and drink."
    },
    {
      "id": "category-4",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is an animal."
    },
    {
      "id": "category-4-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "We're looking for an animal."
    },
    {
      "id": "category-5",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is a place."
    },
    {
      "id": "category-5-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "We're looking for a place."
    },
    {
      "id": "category-6",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is a job."
    },
    {
      "id": "category-6-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "We're looking for a job."
    },
    {
      "id": "category-7",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is nature and weather."
    },
    {
      "id": "category-7-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "We're looking for nature and weather."
    },
    {
      "id": "category-8",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is sport and games."
    },
    {
      "id": "category-8-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "We're looking for sport and games."
    },
    {
      "id": "category-9",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is something you wear."
    },
    {
      "id": "category-9-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "We're looking for something you wear."
    },
    {
      "id": "category-10",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is a toy or game."
    },
    {
      "id": "category-10-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "We're looking for a toy or game."
    },
    {
      "id": "category-11",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is school life."
    },
    {
      "id": "category-11-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "Think of something you might find at school."
    },
    {
      "id": "category-12",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is films."
    },
    {
      "id": "category-12-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "We're looking for films."
    },
    {
      "id": "category-13",
      "slot": 1,
      "scene": "category",
      "kind": "fixed",
      "text": "Your category is songs."
    },
    {
      "id": "category-13-deb",
      "slot": 2,
      "scene": "category",
      "kind": "fixed",
      "text": "We're looking for songs."
    },
    {
      "id": "first-letter-A",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is A."
    },
    {
      "id": "first-letter-A-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is A."
    },
    {
      "id": "first-letter-B",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is B."
    },
    {
      "id": "first-letter-B-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is B."
    },
    {
      "id": "first-letter-C",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is C."
    },
    {
      "id": "first-letter-C-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is C."
    },
    {
      "id": "first-letter-D",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is D."
    },
    {
      "id": "first-letter-D-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is D."
    },
    {
      "id": "first-letter-E",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is E."
    },
    {
      "id": "first-letter-E-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is E."
    },
    {
      "id": "first-letter-F",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is F."
    },
    {
      "id": "first-letter-F-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is F."
    },
    {
      "id": "first-letter-G",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is G."
    },
    {
      "id": "first-letter-G-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is G."
    },
    {
      "id": "first-letter-H",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is H."
    },
    {
      "id": "first-letter-H-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is H."
    },
    {
      "id": "first-letter-I",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is I."
    },
    {
      "id": "first-letter-I-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is I."
    },
    {
      "id": "first-letter-J",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is J."
    },
    {
      "id": "first-letter-J-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is J."
    },
    {
      "id": "first-letter-K",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is K."
    },
    {
      "id": "first-letter-K-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is K."
    },
    {
      "id": "first-letter-L",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is L."
    },
    {
      "id": "first-letter-L-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is L."
    },
    {
      "id": "first-letter-M",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is M."
    },
    {
      "id": "first-letter-M-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is M."
    },
    {
      "id": "first-letter-N",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is N."
    },
    {
      "id": "first-letter-N-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is N."
    },
    {
      "id": "first-letter-O",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is O."
    },
    {
      "id": "first-letter-O-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is O."
    },
    {
      "id": "first-letter-P",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is P."
    },
    {
      "id": "first-letter-P-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is P."
    },
    {
      "id": "first-letter-Q",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is Q."
    },
    {
      "id": "first-letter-Q-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is Q."
    },
    {
      "id": "first-letter-R",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is R."
    },
    {
      "id": "first-letter-R-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is R."
    },
    {
      "id": "first-letter-S",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is S."
    },
    {
      "id": "first-letter-S-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is S."
    },
    {
      "id": "first-letter-T",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is T."
    },
    {
      "id": "first-letter-T-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is T."
    },
    {
      "id": "first-letter-U",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is U."
    },
    {
      "id": "first-letter-U-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is U."
    },
    {
      "id": "first-letter-V",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is V."
    },
    {
      "id": "first-letter-V-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is V."
    },
    {
      "id": "first-letter-W",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is W."
    },
    {
      "id": "first-letter-W-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is W."
    },
    {
      "id": "first-letter-X",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is X."
    },
    {
      "id": "first-letter-X-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is X."
    },
    {
      "id": "first-letter-Y",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is Y."
    },
    {
      "id": "first-letter-Y-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is Y."
    },
    {
      "id": "first-letter-Z",
      "slot": 1,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is Z."
    },
    {
      "id": "first-letter-Z-deb",
      "slot": 2,
      "scene": "quick",
      "kind": "fixed",
      "text": "Your first letter is Z."
    },
    {
      "id": "explain-gamble-first-ann",
      "group": "explain-gamble-first",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "You've landed on Gamble. Find a matching consonant to claim it, then choose to keep your round points, or risk them for five thousand extra points. You've got a forty percent chance of winning; otherwise you lose your round points."
    },
    {
      "id": "explain-gamble-again-ann",
      "group": "explain-gamble-again",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Another gamble! Find a letter, then decide whether to risk those points."
    },
    {
      "id": "explain-gamble-first-deb",
      "group": "explain-gamble-first",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "You've landed on Gamble. Find a matching consonant to claim it, then choose to keep your round points, or risk them for five thousand extra points. You've got a forty percent chance of winning; otherwise you lose your round points."
    },
    {
      "id": "explain-gamble-again-deb",
      "group": "explain-gamble-again",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Another gamble! Find a letter, then decide whether to risk those points."
    },
    {
      "id": "explain-free-spin-first-ann",
      "group": "explain-free-spin-first",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Find a matching consonant and you'll earn a Free Spin. You can save it for any later missed guess or Lose a Turn, then choose to keep your turn."
    },
    {
      "id": "explain-free-spin-again-ann",
      "group": "explain-free-spin-again",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "A Free Spin! Find a consonant to claim it."
    },
    {
      "id": "explain-free-spin-first-deb",
      "group": "explain-free-spin-first",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Find a matching consonant and you'll earn a Free Spin. You can save it for any later missed guess or Lose a Turn, then choose to keep your turn."
    },
    {
      "id": "explain-free-spin-again-deb",
      "group": "explain-free-spin-again",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "A Free Spin! Find a consonant to claim it."
    },
    {
      "id": "explain-double-up-first-ann",
      "group": "explain-double-up-first",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Double Up! This segment is now worth twice as many points for every matching consonant, for the rest of this puzzle."
    },
    {
      "id": "explain-double-up-again-ann",
      "group": "explain-double-up-again",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Double points! That wedge stays doubled until the puzzle ends."
    },
    {
      "id": "explain-double-up-first-deb",
      "group": "explain-double-up-first",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Double Up! This segment is now worth twice as many points for every matching consonant, for the rest of this puzzle."
    },
    {
      "id": "explain-double-up-again-deb",
      "group": "explain-double-up-again",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Double points! That wedge stays doubled until the puzzle ends."
    },
    {
      "id": "explain-golden-ticket-first-ann",
      "group": "explain-golden-ticket-first",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Find a matching consonant to collect a Golden Ticket. If you qualify for the Finale, each ticket adds a thousand points to your potential prize, up to two tickets."
    },
    {
      "id": "explain-golden-ticket-again-ann",
      "group": "explain-golden-ticket-again",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Another Golden Ticket! Find a matching consonant to claim it."
    },
    {
      "id": "explain-golden-ticket-first-deb",
      "group": "explain-golden-ticket-first",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Find a matching consonant to collect a Golden Ticket. If you qualify for the Finale, each ticket adds a thousand points to your potential prize, up to two tickets."
    },
    {
      "id": "explain-golden-ticket-again-deb",
      "group": "explain-golden-ticket-again",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Another Golden Ticket! Find a matching consonant to claim it."
    },
    {
      "id": "explain-bonus-first-ann",
      "group": "explain-bonus-first",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "That's a bonus wedge! Find a matching consonant and you'll add a thousand extra points to your round total."
    },
    {
      "id": "explain-bonus-again-ann",
      "group": "explain-bonus-again",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "A thousand-point bonus if you find a matching consonant!"
    },
    {
      "id": "explain-bonus-first-deb",
      "group": "explain-bonus-first",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "That's a bonus wedge! Find a matching consonant and you'll add a thousand extra points to your round total."
    },
    {
      "id": "explain-bonus-again-deb",
      "group": "explain-bonus-again",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "A thousand-point bonus if you find a matching consonant!"
    },
    {
      "id": "explain-bankrupt-shield-first-ann",
      "group": "explain-bankrupt-shield-first",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Find a matching consonant to collect the shield. It protects your round points and turn from one bankrupt. Once spent, it goes back onto the wheel."
    },
    {
      "id": "explain-bankrupt-shield-again-ann",
      "group": "explain-bankrupt-shield-again",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "A shield! Find a letter to claim it and save it for Bankrupt."
    },
    {
      "id": "explain-bankrupt-shield-first-deb",
      "group": "explain-bankrupt-shield-first",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Find a matching consonant to collect the shield. It protects your round points and turn from one bankrupt. Once spent, it goes back onto the wheel."
    },
    {
      "id": "explain-bankrupt-shield-again-deb",
      "group": "explain-bankrupt-shield-again",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "A shield! Find a letter to claim it and save it for Bankrupt."
    },
    {
      "id": "alphabet-hit",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "There's your letter! Now, can you solve it?"
    },
    {
      "id": "alphabet-miss",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "No new letters that time. You still get a chance to solve."
    },
    {
      "id": "treasure-found",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "A Mystery Box discovery! Lovely stuff!"
    },
    {
      "id": "place-box-350",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Tonight’s Mystery Box goes on the 350 points segment. Land on it for fifty to five hundred pounds of banked cash, or a five percent chance at a Bloobie Mystery Box."
    },
    {
      "id": "place-box-500",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Tonight’s Mystery Box goes on the 500 points segment. Land on it for fifty to five hundred pounds of banked cash, or a five percent chance at a Bloobie Mystery Box."
    },
    {
      "id": "place-double-up-550",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "The Double Up card goes on the 550 points segment. Land on it and that wedge doubles for the rest of the puzzle."
    },
    {
      "id": "place-double-up-750",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "The Double Up card goes on the 750 points segment. Land on it and that wedge doubles for the rest of the puzzle."
    },
    {
      "id": "place-bankrupt-shield-700",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "I’m putting our Bankrupt Shield on the 700 points segment. Find a matching consonant to earn one use of the shield."
    },
    {
      "id": "place-bankrupt-shield-1000",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "I’m putting our Bankrupt Shield on the 1000 points segment. Find a matching consonant to earn one use of the shield."
    },
    {
      "id": "treasure-cash-50",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "You've won 50 pounds in Play Box cash! Straight into the bank, safe from bankruptcy."
    },
    {
      "id": "treasure-cash-100",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "You've won 100 pounds in Play Box cash! Straight into the bank, safe from bankruptcy."
    },
    {
      "id": "treasure-cash-150",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "You've won 150 pounds in Play Box cash! Straight into the bank, safe from bankruptcy."
    },
    {
      "id": "treasure-cash-200",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "You've won 200 pounds in Play Box cash! Straight into the bank, safe from bankruptcy."
    },
    {
      "id": "treasure-cash-250",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "You've won 250 pounds in Play Box cash! Straight into the bank, safe from bankruptcy."
    },
    {
      "id": "treasure-cash-300",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "You've won 300 pounds in Play Box cash! Straight into the bank, safe from bankruptcy."
    },
    {
      "id": "treasure-cash-500",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "You've won 500 pounds in Play Box cash! Straight into the bank, safe from bankruptcy."
    },
    {
      "id": "shield-replaced",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Shield spent! Your points are safe, and we're putting the shield straight back onto the wheel."
    },
    {
      "id": "box-return",
      "slot": 2,
      "scene": "round",
      "kind": "fixed",
      "text": "Tonight's prize is still up for grabs. Let's put the Mystery Box back on the wheel!"
    },
    {
      "id": "shield-return",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "The Bankrupt Shield is back on the wheel, ready for someone to claim."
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
    {
      "id": "joint-catchphrase",
      "cues": [
        "joint-catchphrase-ann",
        "joint-catchphrase-deb"
      ]
    }
  ],
  "runtime": {
    "mode": "prepared-only",
    "voiceSlots": 2,
    "jointAnnouncements": true
  }
};
