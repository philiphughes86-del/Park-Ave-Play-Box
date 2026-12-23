'use strict';
(function(root){const m={
  "id": "sheep",
  "title": "Don't Be a Sheep!",
  "version": "3.7",
  "presenter": "Rich",
  "role": "Game Surveyor",
  "lines": [
    {"id": "award-flock-favourite", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The Flock Favourite award, for agreeing with the majority most often, goes to"},
    {"id": "award-round-master", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The Round Master award, for the most winning flocks, goes to"},
    {"id": "award-sheep-magnet", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The Sheep Magnet award, for collecting the Sheep most often, goes to"},
    {"id": "award-woolly-wanderer", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The Woolly Wanderer award, for the longest time spent as the Sheep, goes to"},
    {"id": "award-top-earner", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The Top Earner award, for the healthiest bank balance, goes to"},
    {"id": "award-safe-hooves", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The Safe Pair of Hooves award, for avoiding the Sheep most consistently, goes to"},
    {"id": "award-always-ready", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The Always Ready award, for answering every time, goes to"},
    {"id": "award-daydreamer", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The Daydreamer award, for the most missed answers, goes to"},
    {"id": "award-comeback-kid", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The Comeback Kid award, for winning rounds after holding the Sheep, goes to"},
    {"id": "award-flock-survivor", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The Flock Survivor award, for holding the Sheep and still escaping it, goes to"},
    {"id": "award-most-liked", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The Most Liked award, for the answers you all enjoyed most, goes to"},
    {"id": "award-room-favourite", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The Room Favourite award, for being picked most in Who in the Room, goes to"},
    {"id": "award-true-black-sheep", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The True Black Sheep award, for standing alone and winning, goes to"},
    {"id": "award-double-trouble", "slot": 1, "scene": "awards", "kind": "fixed", "text": "The Double Trouble award, for winning the Double Round, goes to"},
    {"id": "awardAnd", "slot": 1, "scene": "awards", "kind": "fixed", "text": "and"},
    {"id": "sheepFinish", "slot": 1, "scene": "finish", "kind": "fixed", "text": "finishes the game as the Sheep."},
    {
      "id": "goldenFleece",
      "slot": 1,
      "scene": "result",
      "kind": "fixed",
      "text": "Golden Fleece! A member of the winning flock has found a free Mystery Box! Time to open it!"
    },
    {
      "id": "goldenFleecePrefix",
      "slot": 1,
      "scene": "result",
      "kind": "fixed",
      "text": "Golden Fleece!"
    },
    {
      "id": "goldenFleeceSuffix",
      "slot": 1,
      "scene": "result",
      "kind": "fixed",
      "text": "has found a free Mystery Box! Time to open it!"
    },
    {
      "id": "splitHolding",
      "slot": 1,
      "scene": "reveal",
      "kind": "fixed",
      "text": "Let's see where the flock goes!"
    },
    {
      "id": "welcome",
      "slot": 1,
      "text": "Good evening. I'm Rich, your game surveyor, and this is Don't Be a Sheep.",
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
      "id": "round-9",
      "slot": 1,
      "text": "Great minds may think alike. Our evidence remains inconclusive.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "special",
      "slot": 1,
      "text": "Split the Flock. A temporary suspension of the financial restrictions on the Sheep. Even the Sheep may earn cash in the winning group.",
      "scene": "special",
      "kind": "fixed"
    },
    {
      "id": "special-2",
      "slot": 1,
      "text": "A special round. The Sheep is eligible for the reward. Consider it an experimental adjustment to the methodology.",
      "scene": "special",
      "kind": "fixed"
    },
    {
      "id": "room",
      "slot": 1,
      "scene": "special",
      "kind": "fixed",
      "text": "Who in the Room. Tonight, the subjects of the experiment are each other. Pick a player."
    },
    {
      "id": "room-2",
      "slot": 1,
      "scene": "special",
      "kind": "fixed",
      "text": "A study of the people present. Choose the player who best fits the question. Choose as the flock would."
    },
    {
      "id": "room-3",
      "slot": 1,
      "scene": "special",
      "kind": "fixed",
      "text": "Who in the Room. Please be honest, but not too honest."
    },
    {
      "id": "black",
      "slot": 1,
      "scene": "special",
      "kind": "fixed",
      "text": "Be the Sheep. For one round only, originality is rewarded. Stand alone to earn cash."
    },
    {
      "id": "black-2",
      "slot": 1,
      "scene": "special",
      "kind": "fixed",
      "text": "A reversal of the methodology. This time, you want the answer nobody else gives."
    },
    {
      "id": "black-3",
      "slot": 1,
      "scene": "special",
      "kind": "fixed",
      "text": "Be the Sheep. If the Sheep stands alone, the Sheep goes to the biggest group. Choose wisely."
    },
    {
      "id": "double",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "The Double Round. Every reward is doubled, and so is the cost of a blank. One last chance to lose the Sheep."
    },
    {
      "id": "double-2",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Our final experiment pays double. The Sheep is, as ever, available for adoption."
    },
    {
      "id": "double-3",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "Last round, double money. Choose your company very carefully."
    },
    {
      "id": "pick",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "This time, the answers are on your phone. Pick the one the flock will pick."
    },
    {
      "id": "pick-2",
      "slot": 1,
      "scene": "round",
      "kind": "fixed",
      "text": "A multiple choice experiment. Choose the popular option, not your favourite."
    },
    {
      "id": "raceWin",
      "slot": 1,
      "scene": "finish",
      "kind": "fixed",
      "text": "We have reached the target, and we have a winner."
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
      "text": "Missing or invalid answers incur a deduction. The methodology does not accommodate blank spaces.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "missing-2",
      "slot": 1,
      "text": "A penalty for each missing or invalid answer. Participation was, after all, a fairly central component.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "missing-3",
      "slot": 1,
      "text": "No response. A remarkable contribution to the literature on silence.",
      "scene": "result",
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
      "text": "Each eligible member of the winning group gets paid. Financial rewards for intellectual conformity.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "winner-2",
      "slot": 1,
      "text": "Cash for each eligible winner. A modest subsidy for thinking alike.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "winner-3",
      "slot": 1,
      "text": "The eligible winners are paid. The treasury endorses your predictability.",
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
      "id": "reaction-7",
      "slot": 1,
      "text": "Fascinating. Statistically questionable, but fascinating.",
      "scene": "reveal",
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
    },
    {
      "id": "welcome-2",
      "slot": 1,
      "text": "Welcome to Don't Be a Sheep. I'm Rich, and tonight we study the herd instinct.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "welcome-3",
      "slot": 1,
      "text": "I'm Rich, your game surveyor. Welcome to Don't Be a Sheep, where originality is gently discouraged.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-offer",
      "slot": 1,
      "text": "Before we begin, does the room require a briefing on the methodology? Our host will decide.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-offer-2",
      "slot": 1,
      "text": "A brief question for our host. Shall I explain the rules, or are we all seasoned conformists?",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-offer-3",
      "slot": 1,
      "text": "Now, a procedural matter. Host, do we need a quick explanation of how this works?",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-yes",
      "slot": 1,
      "text": "Very good. A short briefing, then.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-yes-2",
      "slot": 1,
      "text": "Splendid. Do pay attention. There may be a test. There is, in fact, a test.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-no",
      "slot": 1,
      "text": "No briefing required. Remarkable confidence.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-no-2",
      "slot": 1,
      "text": "Straight in, then. I admire the recklessness.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-timeout",
      "slot": 1,
      "text": "No decision from the host. I shall take that as a no.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-1",
      "slot": 1,
      "text": "Each round, I ask a question. Type an answer, or pick one from a list on your phone. Think like everyone else, not like yourself.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-2",
      "slot": 1,
      "text": "The largest single group earns cash, as long as at least two of you agree. If the largest groups tie, nobody earns.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-3",
      "slot": 1,
      "text": "Give the only lonely answer and you become the Sheep. The Sheep earns nothing in an ordinary round. A blank answer costs you, and may make you the Sheep anyway.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-4",
      "slot": 1,
      "text": "Rounds three, six and nine are special, and even the Sheep can earn in them. Split the Flock gives fixed choices. Who in the Room asks you to pick a player. In Be the Sheep, you want to stand alone.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-5",
      "slot": 1,
      "text": "The last round pays double, so the Sheep can still escape. After that, the richest players reach the podium, with awards too. Whoever finishes as the Sheep misses out.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-done",
      "slot": 1,
      "text": "That concludes the briefing. Let the experiment begin.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "howto-done-2",
      "slot": 1,
      "text": "Methodology explained. Pencils at the ready.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "final-2",
      "slot": 1,
      "text": "The last question. Choose your company carefully.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "final-3",
      "slot": 1,
      "text": "Final round. The Sheep is still available for adoption.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "holding-2",
      "slot": 1,
      "text": "Answers are in. Let us see who followed the herd.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "holding-3",
      "slot": 1,
      "text": "Submissions closed. Time to count the sheep.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "splitHolding-2",
      "slot": 1,
      "text": "The flock must choose. Let us see where everyone wanders.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "unlisted",
      "slot": 1,
      "text": "That one is not in my survey. Bold.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "unlisted-2",
      "slot": 1,
      "text": "An answer of your own invention. I shall make a note.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "unlisted-3",
      "slot": 1,
      "text": "Off the list entirely. The flock may not follow.",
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
