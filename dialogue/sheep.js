'use strict';
(function(root){const m={
  "id": "sheep",
  "title": "Don't Be a Sheep!",
  "version": "2.1",
  "lines": [
    {
      "id": "welcome",
      "slot": 1,
      "text": "I'm {{voice1}}. Welcome to Don't Be a Sheep! Ten rounds, one woolly nuisance. Think like the flock and try not to get fleeced.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "round",
      "slot": 1,
      "text": "Pens at the ready. Time to think like the flock!",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round2",
      "slot": 1,
      "text": "Great minds think alike. Apparently sheep do too.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "special",
      "slot": 1,
      "text": "Split the Flock! Even the Sheep can earn a hundred pounds this round.",
      "scene": "special",
      "kind": "fixed"
    },
    {
      "id": "final",
      "slot": 1,
      "text": "Final round! One last chance to ditch that Sheep.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "locked",
      "slot": 1,
      "text": "Answers locked. Let's go around the flock.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "says",
      "slot": 1,
      "text": "says",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "missing",
      "slot": 1,
      "text": "No valid answer. That's a fifty pound penalty.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "timeout",
      "slot": 1,
      "text": "No response. The flock has left without you!",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "unanimous",
      "slot": 1,
      "text": "The whole flock agrees. I have never seen such organised sheep!",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "transfer",
      "slot": 1,
      "text": "We have a new Sheep! Try not to get too attached.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "stays",
      "slot": 1,
      "text": "The Sheep stays put. Clearly very comfortable.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "tie",
      "slot": 1,
      "text": "The flock is divided. No winning group this round.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "noSheep",
      "slot": 1,
      "text": "No Sheep yet. You're all getting away with it.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "winner",
      "slot": 1,
      "text": "A hundred pounds for each eligible winner. Nicely herded!",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "noCash",
      "slot": 1,
      "text": "No cash this round. That's a bit of a woolly situation.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "close",
      "slot": 1,
      "text": "It's close at the top. Don't get sheepish now.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "review",
      "slot": 1,
      "text": "The host has changed the ruling. The cash has been recalculated.",
      "scene": "review",
      "kind": "fixed"
    },
    {
      "id": "uphold",
      "slot": 1,
      "text": "The host's decision stands. Back to the flock.",
      "scene": "review",
      "kind": "fixed"
    },
    {
      "id": "end",
      "slot": 1,
      "text": "Congratulations to our champions! And to our final Sheep: better luck next time.",
      "scene": "finish",
      "kind": "fixed"
    },
    {
      "id": "endClean",
      "slot": 1,
      "text": "Congratulations to our champions! The flock has made it home.",
      "scene": "finish",
      "kind": "fixed"
    },
    {
      "id": "sheepName",
      "slot": 1,
      "text": "The Sheep goes to",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "sheepStaysName",
      "slot": 1,
      "text": "The Sheep stays with",
      "scene": "result",
      "kind": "fixed"
    }
  ],
  "loading": [
    "Counting the sheep…",
    "Checking the fences…",
    "Fluffing the wool…",
    "Opening the gate…",
    "Finding the flock…",
    "Polishing the imaginary coins…",
    "Practising our baa…",
    "Untangling the hay…",
    "Checking for escapees…",
    "Warming up the meadow…",
    "Getting the flock together…",
    "One last head count…"
  ]
};if(typeof module==='object'&&module.exports)module.exports=m;else root.PAPBSheepDialogue=m;})(globalThis);
