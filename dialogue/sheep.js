'use strict';
(function(root){const m={
  "id": "sheep",
  "title": "Don't Be a Sheep!",
  "version": "3.3",
  "presenter": "Rich",
  "role": "Game Surveyor",
  "lines": [
    {"id":"goldenFleece","slot":1,"scene":"result","kind":"fixed","text":"Golden Fleece! A member of the winning flock has found a free Mystery Box! Time to open it!"},
    {"id":"goldenFleecePrefix","slot":1,"scene":"result","kind":"fixed","text":"Golden Fleece!"},
    {"id":"goldenFleeceSuffix","slot":1,"scene":"result","kind":"fixed","text":"has found a free Mystery Box! Time to open it!"},
    {"id":"splitHolding","slot":1,"scene":"reveal","kind":"fixed","text":"Let's see where the flock goes!"},
    {
      "id": "welcome",
      "slot": 1,
      "text": "I'm Rich, your game surveyor. Welcome to Don't Be a Sheep. Tonight, independent thought is a financial liability. A troubling premise, but an excellent game.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "round",
      "slot": 1,
      "text": "Pencils at the ready. We're conducting another regrettably unscientific experiment.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-2",
      "slot": 1,
      "text": "Consider the most conventional answer imaginable. An unusual request, I appreciate.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-3",
      "slot": 1,
      "text": "Please resist the temptation to be interesting.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-4",
      "slot": 1,
      "text": "We shall now investigate the outer limits of collective banality.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-5",
      "slot": 1,
      "text": "Another opportunity to demonstrate an impressive lack of originality.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-6",
      "slot": 1,
      "text": "Let us resume our investigation into the predictable human mind.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-7",
      "slot": 1,
      "text": "Prepare for another entirely unofficial census.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-8",
      "slot": 1,
      "text": "Time for another excursion into the intellectual middle ground.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round2",
      "slot": 1,
      "text": "Great minds may think alike. Our evidence remains inconclusive.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "special",
      "slot": 1,
      "text": "Split the Flock. A temporary suspension of the Sheep's financial restrictions. Even the Sheep may earn fifty pounds in the winning group.",
      "scene": "special",
      "kind": "fixed"
    },
    {
      "id": "special-2",
      "slot": 1,
      "text": "A special round. The Sheep is eligible for the hundred pound reward. Consider it an experimental adjustment to the methodology.",
      "scene": "special",
      "kind": "fixed"
    },
    {
      "id": "final",
      "slot": 1,
      "text": "Our final experiment. One last opportunity to transfer the Sheep before the results become regrettably permanent.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "locked",
      "slot": 1,
      "text": "Submissions are closed. Let us examine the evidence, one specimen at a time.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "locked-2",
      "slot": 1,
      "text": "The data is in. I shall now attempt to make sense of it.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "locked-3",
      "slot": 1,
      "text": "No further amendments, please. We are entering the peer review phase.",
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
      "text": "Each missing or invalid answer incurs a fifty pound deduction. The methodology does not accommodate blank spaces.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "missing-2",
      "slot": 1,
      "text": "A fifty pound penalty per missing or invalid answer. Participation was, after all, a fairly central component.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "timeout",
      "slot": 1,
      "text": "No response. A remarkable contribution to the literature on silence.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "unanimous",
      "slot": 1,
      "text": "Unanimity. A spectacular achievement in collective predictability.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "unanimous-2",
      "slot": 1,
      "text": "Complete agreement. I have rarely witnessed such a disciplined absence of individuality.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "unanimous-3",
      "slot": 1,
      "text": "An entirely uniform data set. Rather satisfying, if intellectually uneventful.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "transfer",
      "slot": 1,
      "text": "A fresh Sheep. Individualism has once again proved an expensive hobby.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "transfer-2",
      "slot": 1,
      "text": "The flock has acquired a new statistical anomaly.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "transfer-3",
      "slot": 1,
      "text": "An unexpected change of ownership. I shall amend the livestock register.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "stays",
      "slot": 1,
      "text": "The Sheep appears to be settling in. We may need to discuss tenancy arrangements.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "stays-2",
      "slot": 1,
      "text": "A continuing association with the Sheep. The research is becoming longitudinal.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "stays-3",
      "slot": 1,
      "text": "The Sheep remains remarkably attached. I shall record this as a developing partnership.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "multiple",
      "slot": 1,
      "text": "Several independent thinkers. Inconveniently, there is only one Sheep to distribute.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "multiple-2",
      "slot": 1,
      "text": "Multiple statistical outliers. We shall leave the livestock arrangements unchanged.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "tie",
      "slot": 1,
      "text": "The largest groups are tied. No round winnings. A thoroughly democratic inconvenience.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "tie-2",
      "slot": 1,
      "text": "Identical group sizes at the top. The budget survives another round.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "noSheep",
      "slot": 1,
      "text": "No Sheep yet. An unexpectedly orderly experiment.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "noSheep-2",
      "slot": 1,
      "text": "No Sheep is currently allocated. The livestock register remains blank.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "winner",
      "slot": 1,
      "text": "Each eligible member of the winning group receives fifty pounds. Financial rewards for intellectual conformity.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "winner-2",
      "slot": 1,
      "text": "Fifty pounds for each eligible winner. A modest subsidy for thinking alike.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "winner-3",
      "slot": 1,
      "text": "Fifty pounds each for the eligible winners. The treasury endorses your predictability.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "noCash",
      "slot": 1,
      "text": "No round winnings. An economical, if somewhat disappointing, result.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "noCash-2",
      "slot": 1,
      "text": "Nothing to distribute this round. An outstanding achievement in budgetary restraint.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "close",
      "slot": 1,
      "text": "The leading scores are remarkably close. I may have to pretend this was planned.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "close-2",
      "slot": 1,
      "text": "A narrow margin at the top. Things have become unexpectedly competitive.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "review",
      "slot": 1,
      "text": "The host has amended the ruling. The cash has been recalculated. A rare triumph for peer review.",
      "scene": "review",
      "kind": "fixed"
    },
    {
      "id": "review-2",
      "slot": 1,
      "text": "The ruling is revised and the ledger corrected. I shall update the footnotes.",
      "scene": "review",
      "kind": "fixed"
    },
    {
      "id": "uphold",
      "slot": 1,
      "text": "The original ruling stands. The methodology survives another interrogation.",
      "scene": "review",
      "kind": "fixed"
    },
    {
      "id": "uphold-2",
      "slot": 1,
      "text": "The host has upheld the decision. We may return to our extremely important research.",
      "scene": "review",
      "kind": "fixed"
    },
    {
      "id": "end",
      "slot": 1,
      "text": "Our research concludes. The final Sheep is excluded from the podium, but retains their accrued cash after penalties. Individualism has its limitations.",
      "scene": "finish",
      "kind": "fixed"
    },
    {
      "id": "endClean",
      "slot": 1,
      "text": "Our research concludes without a final Sheep. An unexpected administrative convenience.",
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
    },
    {
      "id": "champions",
      "slot": 1,
      "text": "Our eligible champions are",
      "scene": "finish",
      "kind": "fixed"
    },
    {
      "id": "champion",
      "slot": 1,
      "text": "Our eligible champion is",
      "scene": "finish",
      "kind": "fixed"
    },
    {
      "id": "signature",
      "slot": 1,
      "text": "Fascinating. Statistically questionable, but fascinating.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "holding",
      "slot": 1,
      "text": "Okay, everyone. Let's see what you've all been thinking.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reaction",
      "slot": 1,
      "text": "Interesting.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reaction-2",
      "slot": 1,
      "text": "Hmm. Okay.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reaction-3",
      "slot": 1,
      "text": "Sure.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reaction-4",
      "slot": 1,
      "text": "Noted.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reaction-5",
      "slot": 1,
      "text": "Fascinating.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reaction-6",
      "slot": 1,
      "text": "I see.",
      "scene": "reveal",
      "kind": "fixed"
    }
  ],
  "loading": [
    "Calibrating the flock…",
    "Assessing collective intelligence…",
    "Checking the livestock register…",
    "Sharpening the metaphorical pencils…",
    "Preparing a dubious hypothesis…",
    "Counting statistically significant sheep…",
    "Consulting the Flock Report…",
    "Establishing a control group…",
    "Arranging the evidence…",
    "Reviewing the methodology…",
    "Calculating absolutely nothing yet…",
    "Preparing the next intellectual adventure…"
  ]
};if(typeof module==='object'&&module.exports)module.exports=m;else root.PAPBSheepDialogue=m;})(globalThis);
