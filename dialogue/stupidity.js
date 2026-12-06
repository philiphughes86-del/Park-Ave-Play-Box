'use strict';
// Single facilitator. Voice 1 resolves to the local game's assigned presenter.
// Fixed lines are prepared by Voice Builder; templates are runtime-only.
module.exports={
  "id": "stupidity",
  "title": "Cards of Stupidity",
  "version": "1.0",
  "lines": [
    {
      "id": "intro-named",
      "slot": 1,
      "text": "I'm {{voice1}}, and this is Cards of Stupidity. A game of questionable judgement and entirely imaginary money. Let's see how low the tone can go.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "intro-alt",
      "slot": 1,
      "text": "I'm {{voice1}}. Welcome to Cards of Stupidity. The rules are simple. The company is questionable. Let's get on with it.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "intro-christmas",
      "slot": 1,
      "text": "I'm {{voice1}}, and welcome to Cards of Stupidity. Nothing says Christmas quite like regretting what you've just said in front of the family.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "intro-mixed",
      "slot": 1,
      "text": "I'm {{voice1}}. Welcome to Cards of Stupidity. A little Christmas cheer, a lot of bad judgement, and not a penny of real money.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "intro-rules",
      "slot": 1,
      "text": "Pick the funniest cards, vote for somebody else's answer, and try to finish with the most cash. All entirely fictional, I'm afraid.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "intro-stars",
      "slot": 1,
      "text": "You've got three secret stars. Use one when you're feeling confident. A winning star doubles your prize. A losing one is gone.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "intro-colours",
      "slot": 1,
      "text": "Two red character cards, six white answer cards. Match the colour of the blank, or use either colour if it says any.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "intro-ready",
      "slot": 1,
      "text": "Right. Phones ready. Reputations optional.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "round-first",
      "slot": 1,
      "text": "Let's start with something innocent. Relatively speaking.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-next",
      "slot": 1,
      "text": "Right, next question.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-next-2",
      "slot": 1,
      "text": "Moving swiftly on.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-next-3",
      "slot": 1,
      "text": "Another round. Another opportunity to disappoint.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-next-4",
      "slot": 1,
      "text": "Let's see what you've got this time.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-next-5",
      "slot": 1,
      "text": "On we go.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-next-6",
      "slot": 1,
      "text": "Fresh question. Same questionable company.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-next-7",
      "slot": 1,
      "text": "Next card, please.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-next-8",
      "slot": 1,
      "text": "Let's have another one.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-final",
      "slot": 1,
      "text": "Last question. Make it count.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-final-alt",
      "slot": 1,
      "text": "One last chance to earn some imaginary money.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-target",
      "slot": 1,
      "text": "Someone's getting close to the cash target.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "round-close",
      "slot": 1,
      "text": "Not much between the leaders now.",
      "scene": "round",
      "kind": "fixed"
    },
    {
      "id": "pick-one",
      "slot": 1,
      "text": "Choose one card to complete the question.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "pick-two",
      "slot": 1,
      "text": "Two blanks. Pick your cards in order.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "pick-red",
      "slot": 1,
      "text": "This blank needs a red character card.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "pick-white",
      "slot": 1,
      "text": "This blank needs a white answer card.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "pick-any",
      "slot": 1,
      "text": "Either colour will do for this blank.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "pick-mixed",
      "slot": 1,
      "text": "Check the colours and the order of both blanks.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "pick-star-reminder",
      "slot": 1,
      "text": "If you're particularly proud of your answer, you could use one of your stars.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "waiting",
      "slot": 1,
      "text": "We're still waiting for a few cards.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "waiting-alt",
      "slot": 1,
      "text": "Take your time. There's no rush.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "waiting-one",
      "slot": 1,
      "text": "Just one more answer to go.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "waiting-host",
      "slot": 1,
      "text": "We're waiting for the host to continue.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "not-enough",
      "slot": 1,
      "text": "We need at least two answers before we can reveal them.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "reveal-start",
      "slot": 1,
      "text": "Right. The answers are in. Nobody's name attached. Probably for the best.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reveal-start-alt",
      "slot": 1,
      "text": "Cards locked. Let's hear what you've come up with.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reveal-start-partial",
      "slot": 1,
      "text": "The host has closed submissions. Let's see the answers we have.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reveal-first",
      "slot": 1,
      "text": "First answer.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reveal-next",
      "slot": 1,
      "text": "Next one.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reveal-next-2",
      "slot": 1,
      "text": "And another.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reveal-next-3",
      "slot": 1,
      "text": "Moving on.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reveal-next-4",
      "slot": 1,
      "text": "Here's the next answer.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reveal-last",
      "slot": 1,
      "text": "And finally.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reveal-visual",
      "slot": 1,
      "text": "That one's on the screen. I'll leave you to read it.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reveal-visual-alt",
      "slot": 1,
      "text": "The full answer is on the TV.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "question-visual",
      "slot": 1,
      "text": "The question's on the screen. Choose your cards.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "vote-open",
      "slot": 1,
      "text": "That's all of them. Twenty seconds to vote for somebody else's answer.",
      "scene": "vote",
      "kind": "fixed"
    },
    {
      "id": "vote-open-alt",
      "slot": 1,
      "text": "Time to vote. Pick your favourite, and no voting for yourself. Twenty seconds.",
      "scene": "vote",
      "kind": "fixed"
    },
    {
      "id": "vote-open-2",
      "slot": 1,
      "text": "Choose the funniest answer. Your vote, your responsibility.",
      "scene": "vote",
      "kind": "fixed"
    },
    {
      "id": "vote-open-3",
      "slot": 1,
      "text": "Votes, please. Twenty seconds on the clock.",
      "scene": "vote",
      "kind": "fixed"
    },
    {
      "id": "vote-five",
      "slot": 1,
      "text": "Five seconds left.",
      "scene": "vote",
      "kind": "fixed"
    },
    {
      "id": "vote-all",
      "slot": 1,
      "text": "Everyone's voted. Let's see the result.",
      "scene": "vote",
      "kind": "fixed"
    },
    {
      "id": "vote-timeout",
      "slot": 1,
      "text": "Time's up. The votes we have will decide it.",
      "scene": "vote",
      "kind": "fixed"
    },
    {
      "id": "vote-host-closed",
      "slot": 1,
      "text": "The host has closed voting. Let's count what we've got.",
      "scene": "vote",
      "kind": "fixed"
    },
    {
      "id": "round-win",
      "slot": 1,
      "text": "We have a winner. One hundred pounds.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "round-win-alt",
      "slot": 1,
      "text": "That's the winning answer. A hundred imaginary pounds well earned.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "round-win-2",
      "slot": 1,
      "text": "The votes are in. A hundred pounds to the winner.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "round-win-3",
      "slot": 1,
      "text": "The winner takes the hundred. Fair enough.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "tie",
      "slot": 1,
      "text": "It's a tie. The winners share the hundred-pound prize.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "tie-alt",
      "slot": 1,
      "text": "Joint winners. The round prize is split between them.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "tie-2",
      "slot": 1,
      "text": "You couldn't agree on one winner. Share the money, then.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "sweep",
      "slot": 1,
      "text": "A clean sweep. Every other player voted for that answer. One hundred and fifty pounds.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "sweep-alt",
      "slot": 1,
      "text": "Unanimous, apart from the author. That's a fifty-pound bonus.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "sweep-2",
      "slot": 1,
      "text": "Everybody else agrees. A clean sweep, and a hundred and fifty pounds.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "star-win",
      "slot": 1,
      "text": "A successful star. Double winnings.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "star-win-alt",
      "slot": 1,
      "text": "Someone backed themselves, and it paid off. Double the prize.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "star-win-2",
      "slot": 1,
      "text": "A star on the winning answer. That doubles their share.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "sweep-star",
      "slot": 1,
      "text": "A clean sweep and a star. Three hundred pounds. That's as good as it gets.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "sweep-star-alt",
      "slot": 1,
      "text": "Every other vote and a successful star. Three hundred imaginary pounds in one round.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "sweep-star-2",
      "slot": 1,
      "text": "Well, look at that. A three-hundred-pound round.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "star-tie",
      "slot": 1,
      "text": "Shared winners, with a successful star in the mix. Only boosted shares are doubled.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "star-tie-alt",
      "slot": 1,
      "text": "It's a tie, but a winning star doubles its owner's share.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "star-lost-one",
      "slot": 1,
      "text": "One player spent a star and didn't win. No bonus this time.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "star-lost-many",
      "slot": 1,
      "text": "Some stars have gone to waste. Better luck next round.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "star-lost-alt",
      "slot": 1,
      "text": "A wasted star. Confidence is a dangerous thing.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "no-votes",
      "slot": 1,
      "text": "Not a single vote. No prize this round.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "no-votes-alt",
      "slot": 1,
      "text": "Nobody voted. The imaginary bank keeps its money.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "no-votes-stars",
      "slot": 1,
      "text": "No votes, no winner. Any stars played this round are spent.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "result-score",
      "slot": 1,
      "text": "Here's where the cash stands.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "result-score-alt",
      "slot": 1,
      "text": "Let's have a look at the damage to the leaderboard.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "result-lead",
      "slot": 1,
      "text": "A change at the top of the leaderboard.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "result-close",
      "slot": 1,
      "text": "Still very close. Plenty to play for.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "refresh",
      "slot": 1,
      "text": "You can swap up to two cards, or keep your hand and confirm you're ready.",
      "scene": "refresh",
      "kind": "fixed"
    },
    {
      "id": "refresh-alt",
      "slot": 1,
      "text": "Keep what you've got, or trade up to two cards. Then we'll carry on.",
      "scene": "refresh",
      "kind": "fixed"
    },
    {
      "id": "refresh-2",
      "slot": 1,
      "text": "Up to two swaps if your hand's not doing you any favours.",
      "scene": "refresh",
      "kind": "fixed"
    },
    {
      "id": "refresh-wait",
      "slot": 1,
      "text": "Just waiting for everyone to confirm their hand.",
      "scene": "refresh",
      "kind": "fixed"
    },
    {
      "id": "refresh-ready",
      "slot": 1,
      "text": "Everyone ready. Next round.",
      "scene": "refresh",
      "kind": "fixed"
    },
    {
      "id": "refresh-skip",
      "slot": 1,
      "text": "The host has moved us on. Any unconfirmed hands stay as they are.",
      "scene": "refresh",
      "kind": "fixed"
    },
    {
      "id": "pause",
      "slot": 1,
      "text": "We're paused. Have a moment.",
      "scene": "control",
      "kind": "fixed"
    },
    {
      "id": "resume",
      "slot": 1,
      "text": "Right. Back to it.",
      "scene": "control",
      "kind": "fixed"
    },
    {
      "id": "abort",
      "slot": 1,
      "text": "We'll leave it there. This unfinished game won't count towards the records.",
      "scene": "control",
      "kind": "fixed"
    },
    {
      "id": "connection",
      "slot": 1,
      "text": "We're waiting for a device to reconnect.",
      "scene": "control",
      "kind": "fixed"
    },
    {
      "id": "audio-fallback",
      "slot": 1,
      "text": "Follow the instructions on the screen.",
      "scene": "control",
      "kind": "fixed"
    },
    {
      "id": "champion",
      "slot": 1,
      "text": "We have our champion. The richest player takes the crown.",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "champion-alt",
      "slot": 1,
      "text": "There's your winner. A well-earned crown and absolutely no real money.",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "joint-champions",
      "slot": 1,
      "text": "Joint champions. The crown is shared.",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "joint-champions-alt",
      "slot": 1,
      "text": "There's nothing between the leaders. Joint winners it is.",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "target-win",
      "slot": 1,
      "text": "The cash target has been reached. That's the game.",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "no-champion",
      "slot": 1,
      "text": "Nobody earned any cash, so there's no champion this time.",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "close",
      "slot": 1,
      "text": "That's Cards of Stupidity. Thank you for lowering the tone with me. Back to the lobby.",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "close-alt",
      "slot": 1,
      "text": "Well, that was an education. Thanks for playing Cards of Stupidity.",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "close-christmas",
      "slot": 1,
      "text": "Merry Christmas. I hope nobody remembers any of that at dinner.",
      "scene": "close",
      "kind": "fixed"
    }
  ],
  "exchanges": [],
  "templates": [
    {
      "id": "round-number",
      "slot": 1,
      "text": "Round {round}. Here comes your question.",
      "scene": "round",
      "fallback": [
        "round-next",
        "round-next-2",
        "round-next-5"
      ],
      "kind": "dynamic"
    },
    {
      "id": "question-exact",
      "slot": 1,
      "text": "{question}",
      "scene": "submit",
      "fallback": [
        "question-visual"
      ],
      "kind": "dynamic"
    },
    {
      "id": "waiting-count",
      "slot": 1,
      "text": "Still waiting for {remaining} answers.",
      "scene": "submit",
      "fallback": [
        "waiting"
      ],
      "kind": "dynamic"
    },
    {
      "id": "reveal-number",
      "slot": 1,
      "text": "Answer {answerNumber}.",
      "scene": "reveal",
      "fallback": [
        "reveal-next",
        "reveal-next-4"
      ],
      "kind": "dynamic"
    },
    {
      "id": "reveal-completed",
      "slot": 1,
      "text": "{completedAnswer}",
      "scene": "reveal",
      "fallback": [
        "reveal-visual",
        "reveal-visual-alt"
      ],
      "kind": "dynamic"
    },
    {
      "id": "round-winner",
      "slot": 1,
      "text": "{player} wins the round and takes {award}.",
      "scene": "result",
      "fallback": [
        "round-win",
        "round-win-alt"
      ],
      "kind": "dynamic"
    },
    {
      "id": "round-tied",
      "slot": 1,
      "text": "{winners} share the round prize.",
      "scene": "result",
      "fallback": [
        "tie",
        "tie-alt",
        "tie-2"
      ],
      "kind": "dynamic"
    },
    {
      "id": "clean-sweep-player",
      "slot": 1,
      "text": "{player} gets every other vote. A clean sweep and one hundred and fifty pounds.",
      "scene": "result",
      "fallback": [
        "sweep",
        "sweep-2"
      ],
      "kind": "dynamic"
    },
    {
      "id": "star-winner",
      "slot": 1,
      "text": "{player} used a star. Double the winnings, taking the total to {award}.",
      "scene": "result",
      "fallback": [
        "star-win",
        "star-win-alt"
      ],
      "kind": "dynamic"
    },
    {
      "id": "star-sweep-player",
      "slot": 1,
      "text": "{player} has a clean sweep and a successful star. Three hundred pounds.",
      "scene": "result",
      "fallback": [
        "sweep-star",
        "sweep-star-alt"
      ],
      "kind": "dynamic"
    },
    {
      "id": "tie-star-player",
      "slot": 1,
      "text": "{player} used a winning star, doubling their share to {award}.",
      "scene": "result",
      "fallback": [
        "star-tie",
        "star-tie-alt"
      ],
      "kind": "dynamic"
    },
    {
      "id": "star-spent-named",
      "slot": 1,
      "text": "{player} spent a star without winning. {starsRemaining} remaining.",
      "scene": "result",
      "fallback": [
        "star-lost-one",
        "star-lost-alt"
      ],
      "kind": "dynamic"
    },
    {
      "id": "star-spent-anonymous",
      "slot": 1,
      "text": "One player spent a star without winning.",
      "scene": "result",
      "fallback": [
        "star-lost-one",
        "star-lost-alt"
      ],
      "kind": "dynamic"
    },
    {
      "id": "lead-player",
      "slot": 1,
      "text": "{player} has taken the lead.",
      "scene": "result",
      "fallback": [
        "result-lead"
      ],
      "kind": "dynamic"
    },
    {
      "id": "lead-margin",
      "slot": 1,
      "text": "Only {margin} between the leaders.",
      "scene": "result",
      "fallback": [
        "result-close"
      ],
      "kind": "dynamic"
    },
    {
      "id": "target-near",
      "slot": 1,
      "text": "{player} needs another {remainingCash} to reach the cash target.",
      "scene": "round",
      "fallback": [
        "round-target"
      ],
      "kind": "dynamic"
    },
    {
      "id": "match-champion",
      "slot": 1,
      "text": "{player} wins Cards of Stupidity with {cashTotal}.",
      "scene": "close",
      "fallback": [
        "champion",
        "champion-alt"
      ],
      "kind": "dynamic"
    },
    {
      "id": "match-tied",
      "slot": 1,
      "text": "{winners} are joint champions with {cashTotal} each.",
      "scene": "close",
      "fallback": [
        "joint-champions",
        "joint-champions-alt"
      ],
      "kind": "dynamic"
    }
  ]
};
