'use strict';
(function(root){const m={
  "id": "dicebluff",
  "title": "Dice Bluff",
  "version": "1.0",
  "lines": [
    {
      "id": "intro_1",
      "slot": 1,
      "text": "Right then! A handful of dice, a room full of people you supposedly trust. What could possibly go wrong?",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "intro_2",
      "slot": 1,
      "text": "Welcome to Dice Bluff. Know your dice. Read your rivals. Confidence is not the same thing as competence.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "intro_3",
      "slot": 1,
      "text": "The last player with a die remaining wins. Everybody else gets to look suitably suspicious.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "round_1",
      "slot": 1,
      "text": "A fresh roll. A fresh opportunity to lie.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round_2",
      "slot": 1,
      "text": "Give those dice a good shake. Keep the result to yourself.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round_3",
      "slot": 1,
      "text": "New round. Same delightfully questionable company.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round_4",
      "slot": 1,
      "text": "Let us see what chance has in store for you.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round_5",
      "slot": 1,
      "text": "Forget the last round. It is a whole new opportunity for disaster.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "golden_1",
      "slot": 1,
      "text": "A little gold changes everything.",
      "scene": "golden",
      "kind": "fixed"
    },
    {
      "id": "golden_2",
      "slot": 1,
      "text": "Three golden dice join the table. Privately inspect two of them. All three count.",
      "scene": "golden",
      "kind": "fixed"
    },
    {
      "id": "golden_3",
      "slot": 1,
      "text": "Everybody knows something. Nobody knows everything.",
      "scene": "golden",
      "kind": "fixed"
    },
    {
      "id": "laststand_1",
      "slot": 1,
      "text": "Last Stand. Ones are not wild and the opening face is locked.",
      "scene": "laststand",
      "kind": "fixed"
    },
    {
      "id": "laststand_2",
      "slot": 1,
      "text": "One lonely die. The rules have changed. Make this one count.",
      "scene": "laststand",
      "kind": "fixed"
    },
    {
      "id": "laststand_3",
      "slot": 1,
      "text": "No wild ones this round. A rather important little detail.",
      "scene": "laststand",
      "kind": "fixed"
    },
    {
      "id": "showdown_1",
      "slot": 1,
      "text": "And then there were two. No twists, no golden dice, no second chances.",
      "scene": "showdown",
      "kind": "fixed"
    },
    {
      "id": "showdown_2",
      "slot": 1,
      "text": "Two remarkably untrustworthy individuals and a handful of dice. Let the showdown begin.",
      "scene": "showdown",
      "kind": "fixed"
    },
    {
      "id": "showdown_3",
      "slot": 1,
      "text": "It is just you and your rival now. Who blinks first?",
      "scene": "showdown",
      "kind": "fixed"
    },
    {
      "id": "twistDraw_1",
      "slot": 1,
      "text": "Oh, a little twist in proceedings!",
      "scene": "twistDraw",
      "kind": "fixed"
    },
    {
      "id": "twistDraw_2",
      "slot": 1,
      "text": "Time to draw a card. Let us see what fate has in mind.",
      "scene": "twistDraw",
      "kind": "fixed"
    },
    {
      "id": "twistDraw_3",
      "slot": 1,
      "text": "A twist awaits. I do hope you are feeling adventurous.",
      "scene": "twistDraw",
      "kind": "fixed"
    },
    {
      "id": "peek_1",
      "slot": 1,
      "text": "A little knowledge can be a dangerous thing.",
      "scene": "peek",
      "kind": "fixed"
    },
    {
      "id": "peek_2",
      "slot": 1,
      "text": "One private glimpse. Make it count.",
      "scene": "peek",
      "kind": "fixed"
    },
    {
      "id": "borrow_1",
      "slot": 1,
      "text": "Sharing is caring. Apparently.",
      "scene": "borrow",
      "kind": "fixed"
    },
    {
      "id": "borrow_2",
      "slot": 1,
      "text": "A borrowed die. It goes back at the end of the round.",
      "scene": "borrow",
      "kind": "fixed"
    },
    {
      "id": "swap_1",
      "slot": 1,
      "text": "Two players. Twice the knowledge. Half the trust.",
      "scene": "swap",
      "kind": "fixed"
    },
    {
      "id": "swap_2",
      "slot": 1,
      "text": "You know what they know, and they know what you know. Beautifully complicated.",
      "scene": "swap",
      "kind": "fixed"
    },
    {
      "id": "double_1",
      "slot": 1,
      "text": "One secret was clearly not enough.",
      "scene": "double",
      "kind": "fixed"
    },
    {
      "id": "double_2",
      "slot": 1,
      "text": "Two opponents, two little glimpses. Keep them to yourself.",
      "scene": "double",
      "kind": "fixed"
    },
    {
      "id": "reroll_1",
      "slot": 1,
      "text": "Happy with your dice? What a shame.",
      "scene": "reroll",
      "kind": "fixed"
    },
    {
      "id": "reroll_2",
      "slot": 1,
      "text": "Back into the cup they go. You must keep the new roll.",
      "scene": "reroll",
      "kind": "fixed"
    },
    {
      "id": "cannon_1",
      "slot": 1,
      "text": "Nobody move. Actually, everybody move.",
      "scene": "cannon",
      "kind": "fixed"
    },
    {
      "id": "cannon_2",
      "slot": 1,
      "text": "One die from every hand gets another roll. Previous knowledge may no longer be reliable.",
      "scene": "cannon",
      "kind": "fixed"
    },
    {
      "id": "odds_1",
      "slot": 1,
      "text": "Mathematics enters the room. Bluffing is still very much encouraged.",
      "scene": "odds",
      "kind": "fixed"
    },
    {
      "id": "odds_2",
      "slot": 1,
      "text": "A private estimate, not a guarantee. Do remember the difference.",
      "scene": "odds",
      "kind": "fixed"
    },
    {
      "id": "goldrush_1",
      "slot": 1,
      "text": "One golden die. One compulsory bidding face. Feeling lucky?",
      "scene": "goldrush",
      "kind": "fixed"
    },
    {
      "id": "goldrush_2",
      "slot": 1,
      "text": "Gold Rush! Everybody sees the extra die. You must raise on its face.",
      "scene": "goldrush",
      "kind": "fixed"
    },
    {
      "id": "goldplayed_1",
      "slot": 1,
      "text": "The golden die is in play. That face is now compulsory for this bid.",
      "scene": "goldplayed",
      "kind": "fixed"
    },
    {
      "id": "goldplayed_2",
      "slot": 1,
      "text": "Well, that is your bidding face decided for you.",
      "scene": "goldplayed",
      "kind": "fixed"
    },
    {
      "id": "bid_1",
      "slot": 1,
      "text": "That is a remarkably confident prediction.",
      "scene": "bid",
      "kind": "fixed"
    },
    {
      "id": "bid_2",
      "slot": 1,
      "text": "Someone has either done the maths or completely abandoned it.",
      "scene": "bid",
      "kind": "fixed"
    },
    {
      "id": "bid_3",
      "slot": 1,
      "text": "An interesting little development.",
      "scene": "bid",
      "kind": "fixed"
    },
    {
      "id": "bid_4",
      "slot": 1,
      "text": "Such confidence. I wonder where it comes from.",
      "scene": "bid",
      "kind": "fixed"
    },
    {
      "id": "bid_5",
      "slot": 1,
      "text": "Look around the table. What are those faces telling you?",
      "scene": "bid",
      "kind": "fixed"
    },
    {
      "id": "bluff_1",
      "slot": 1,
      "text": "Oh! An accusation! Things have taken a delightful little turn.",
      "scene": "bluff",
      "kind": "fixed"
    },
    {
      "id": "bluff_2",
      "slot": 1,
      "text": "The accusations have been made. Time for the evidence.",
      "scene": "bluff",
      "kind": "fixed"
    },
    {
      "id": "bluff_3",
      "slot": 1,
      "text": "Let us see who has been telling porkies.",
      "scene": "bluff",
      "kind": "fixed"
    },
    {
      "id": "bluff_4",
      "slot": 1,
      "text": "All that confidence. Now comes the difficult part.",
      "scene": "bluff",
      "kind": "fixed"
    },
    {
      "id": "exact_1",
      "slot": 1,
      "text": "Not too many. Not too few. Exactly right. Quite a prediction.",
      "scene": "exact",
      "kind": "fixed"
    },
    {
      "id": "exact_2",
      "slot": 1,
      "text": "Someone is feeling very precise.",
      "scene": "exact",
      "kind": "fixed"
    },
    {
      "id": "exact_3",
      "slot": 1,
      "text": "A chance to win back a die. Or make matters considerably worse.",
      "scene": "exact",
      "kind": "fixed"
    },
    {
      "id": "reveal_1",
      "slot": 1,
      "text": "Here comes the evidence.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reveal_2",
      "slot": 1,
      "text": "Every matching die counts.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reveal_3",
      "slot": 1,
      "text": "Keep your eyes on that counter.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "settle_1",
      "slot": 1,
      "text": "And there is the final count.",
      "scene": "settle",
      "kind": "fixed"
    },
    {
      "id": "settle_2",
      "slot": 1,
      "text": "All the dice are on the table. Time for the verdict.",
      "scene": "settle",
      "kind": "fixed"
    },
    {
      "id": "caught_1",
      "slot": 1,
      "text": "Caught red-handed. The bid was too high.",
      "scene": "caught",
      "kind": "fixed"
    },
    {
      "id": "caught_2",
      "slot": 1,
      "text": "The numbers did not quite match the confidence.",
      "scene": "caught",
      "kind": "fixed"
    },
    {
      "id": "caught_3",
      "slot": 1,
      "text": "Not enough matching dice. The bidder loses one.",
      "scene": "caught",
      "kind": "fixed"
    },
    {
      "id": "stands_1",
      "slot": 1,
      "text": "The bid stands. That accusation has cost you.",
      "scene": "stands",
      "kind": "fixed"
    },
    {
      "id": "stands_2",
      "slot": 1,
      "text": "Enough matching dice. The challenger loses one.",
      "scene": "stands",
      "kind": "fixed"
    },
    {
      "id": "stands_3",
      "slot": 1,
      "text": "Well, that accusation did not quite go to plan.",
      "scene": "stands",
      "kind": "fixed"
    },
    {
      "id": "exactWin_1",
      "slot": 1,
      "text": "Exactly right! Look at you, making mathematics entertaining!",
      "scene": "exactWin",
      "kind": "fixed"
    },
    {
      "id": "exactWin_2",
      "slot": 1,
      "text": "Absolutely spot on. Have a die back.",
      "scene": "exactWin",
      "kind": "fixed"
    },
    {
      "id": "exactWin_3",
      "slot": 1,
      "text": "Precision rewarded. Nicely done.",
      "scene": "exactWin",
      "kind": "fixed"
    },
    {
      "id": "exactLose_1",
      "slot": 1,
      "text": "Precision is a wonderful thing when you are actually precise.",
      "scene": "exactLose",
      "kind": "fixed"
    },
    {
      "id": "exactLose_2",
      "slot": 1,
      "text": "Not quite exact. That costs you a die.",
      "scene": "exactLose",
      "kind": "fixed"
    },
    {
      "id": "exactLose_3",
      "slot": 1,
      "text": "Close is not the same as exact.",
      "scene": "exactLose",
      "kind": "fixed"
    },
    {
      "id": "one_1",
      "slot": 1,
      "text": "One die. One tiny, lonely little die. Best look after that.",
      "scene": "one",
      "kind": "fixed"
    },
    {
      "id": "one_2",
      "slot": 1,
      "text": "Down to the last die. No pressure whatsoever.",
      "scene": "one",
      "kind": "fixed"
    },
    {
      "id": "eliminated_1",
      "slot": 1,
      "text": "Your poker face can have a well-earned rest.",
      "scene": "eliminated",
      "kind": "fixed"
    },
    {
      "id": "eliminated_2",
      "slot": 1,
      "text": "That is the last die gone. You can still enjoy the chaos.",
      "scene": "eliminated",
      "kind": "fixed"
    },
    {
      "id": "winner_1",
      "slot": 1,
      "text": "Congratulations! You are officially the least trustworthy person in the room. A tremendous achievement.",
      "scene": "winner",
      "kind": "fixed"
    },
    {
      "id": "winner_2",
      "slot": 1,
      "text": "The last Bloobie standing. A worthy champion, and a deeply suspicious individual.",
      "scene": "winner",
      "kind": "fixed"
    },
    {
      "id": "winner_3",
      "slot": 1,
      "text": "You have outlasted everybody. Nicely played.",
      "scene": "winner",
      "kind": "fixed"
    },
    {
      "id": "fragment_1",
      "slot": 1,
      "text": "The final bid is",
      "scene": "fragment",
      "kind": "fixed"
    },
    {
      "id": "fragment_2",
      "slot": 1,
      "text": "called Bluff",
      "scene": "fragment",
      "kind": "fixed"
    },
    {
      "id": "fragment_3",
      "slot": 1,
      "text": "called Spot On",
      "scene": "fragment",
      "kind": "fixed"
    },
    {
      "id": "fragment_4",
      "slot": 1,
      "text": "matching dice",
      "scene": "fragment",
      "kind": "fixed"
    },
    {
      "id": "fragment_5",
      "slot": 1,
      "text": "wild ones",
      "scene": "fragment",
      "kind": "fixed"
    },
    {
      "id": "fragment_6",
      "slot": 1,
      "text": "loses a die",
      "scene": "fragment",
      "kind": "fixed"
    },
    {
      "id": "fragment_7",
      "slot": 1,
      "text": "gains a die",
      "scene": "fragment",
      "kind": "fixed"
    },
    {
      "id": "fragment_8",
      "slot": 1,
      "text": "is our champion",
      "scene": "fragment",
      "kind": "fixed"
    },
    {
      "id": "fragment_9",
      "slot": 1,
      "text": "dice remaining",
      "scene": "fragment",
      "kind": "fixed"
    },
    {
      "id": "fragment_10",
      "slot": 1,
      "text": "exactly right",
      "scene": "fragment",
      "kind": "fixed"
    },
    {
      "id": "fragment_11",
      "slot": 1,
      "text": "not enough",
      "scene": "fragment",
      "kind": "fixed"
    },
    {
      "id": "fragment_12",
      "slot": 1,
      "text": "the bid stands",
      "scene": "fragment",
      "kind": "fixed"
    },
    {
      "id": "fragment_13",
      "slot": 1,
      "text": "the bid was too high",
      "scene": "fragment",
      "kind": "fixed"
    }
  ],
  "loading": [
    "Polishing the dice…",
    "Shuffling the twist deck…",
    "Checking for loaded dice…",
    "Practising our poker faces…",
    "Trusting absolutely nobody…",
    "Warming up the gaming room…",
    "Counting the golden dice…",
    "Preparing the table…"
  ]
};if(typeof module==='object'&&module.exports)module.exports=m;else root.PAPBDiceBluffDialogue=m;})(globalThis);
