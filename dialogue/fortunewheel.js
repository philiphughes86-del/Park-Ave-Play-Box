'use strict';
module.exports={
  "id": "fortunewheel",
  "title": "Fortune Wheel",
  "version": "0.3",
  "lines": [
    {
      "id": "welcome",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "I'm Ann, and welcome to Fortune Wheel! Spin it, spell it, solve it. Here are tonight's rounds."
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
      "text": "Blind Fortune. The category stays hidden until enough letters are revealed."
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
      "text": "Then our winner plays the Fortune Finale for fifteen hundred points, or more with Golden Tickets!"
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
      "text": "That's Fortune Wheel! Ten Fortune Points become one pound of Glory cash."
    },
    {
      "id": "deb-intro",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "And I'm Deb. Let's see whether this lot can spell."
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
      "id": "solo-intro",
      "slot": 2,
      "scene": "intro",
      "kind": "fixed",
      "text": "Just you against the wheel today. Let's see how high you can score!"
    }
  ],
  "exchanges": [],
  "runtime": {
    "mode": "prepared-only",
    "voiceSlots": 2
  }
};
