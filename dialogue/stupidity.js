'use strict';
// Single deadpan facilitator; adult language is deliberate. No live sentence synthesis.
module.exports={
  "id": "stupidity",
  "title": "Cards of Stupidity",
  "version": "2.7",
  "lines": [
    {
      "id": "missing-answer-1",
      "slot": 1,
      "scene": "answer-reaction",
      "kind": "fixed",
      "text": "Well, that’s certainly a choice."
    },
    {
      "id": "missing-answer-2",
      "slot": 1,
      "scene": "answer-reaction",
      "kind": "fixed",
      "text": "I’m not even going to read that."
    },
    {
      "id": "missing-answer-3",
      "slot": 1,
      "scene": "answer-reaction",
      "kind": "fixed",
      "text": "Good grief."
    },
    {
      "id": "intro-named",
      "slot": 1,
      "text": "I'm {{voice1}}. Welcome to Cards of Stupidity. A game of appalling judgement and pretend money. God knows why I'm here.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "intro-alt",
      "slot": 1,
      "text": "I'm {{voice1}}. This is Cards of Stupidity. Leave your dignity at the door. Assuming you've brought any.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "intro-christmas",
      "slot": 1,
      "text": "I'm {{voice1}}. Welcome to Cards of Stupidity. A festive evening of bad taste and things you probably shouldn't say at Christmas dinner.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "intro-mixed",
      "slot": 1,
      "text": "I'm {{voice1}}. Welcome to Cards of Stupidity. Christmas cheer, filthy answers and absolutely bugger all in real prize money.",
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
      "text": "Four white words, phrases or sayings, two red characters and two green objects. Any colour can fill any blank. You've got one minute to play and thirty seconds to trade up to two cards.",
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
      "text": "Another round. Another chance to make an arse of yourselves.",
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
      "text": "Fresh question. Same bloody people.",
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
      "text": "Let's see what other nonsense you've got.",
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
      "text": "Last round. One final chance to talk complete bollocks.",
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
      "text": "This blank needs a white phrase card.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "pick-green",
      "slot": 1,
      "text": "This blank needs a green item card.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "pick-any",
      "slot": 1,
      "text": "Pick any card from your hand. Make it count.",
      "scene": "submit",
      "kind": "fixed"
    },
    {
      "id": "pick-mixed",
      "slot": 1,
      "text": "Two blanks, two cards, any colours. In that order.",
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
      "text": "Take your time. I've clearly got nowhere better to be.",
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
      "text": "Right. The answers are in. Nobody's name attached. Probably for the bloody best.",
      "scene": "reveal",
      "kind": "fixed"
    },
    {
      "id": "reveal-start-alt",
      "slot": 1,
      "text": "Cards locked. Let's see what this shower has come up with.",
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
      "text": "Vote for somebody else's answer. Twenty seconds. Try not to make a complete balls of it.",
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
      "text": "We have a winner. Fifty pounds.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "round-win-alt",
      "slot": 1,
      "text": "That's the winning answer. Fifty imaginary quid. What a way to make a living.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "round-win-2",
      "slot": 1,
      "text": "The votes are in. Fifty pounds to the winner.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "round-win-3",
      "slot": 1,
      "text": "Fifty quid for that. The world's gone mad.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "tie",
      "slot": 1,
      "text": "It's a tie. The winners share the fifty-pound prize.",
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
      "text": "You couldn't agree on which bit of nonsense was funniest. Split the money, then.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "sweep",
      "slot": 1,
      "text": "A clean sweep. Every other player voted for that answer. Seventy-five pounds.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "sweep-alt",
      "slot": 1,
      "text": "Unanimous, apart from the author. That's a twenty-five-pound bonus.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "sweep-2",
      "slot": 1,
      "text": "Every other player voted for that. Bloody hell. A clean sweep and a hundred and fifty pounds.",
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
      "text": "Someone actually backed themselves. And the bloody thing worked. Double winnings.",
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
      "text": "A clean sweep and a star. One hundred and fifty pounds. That's as good as it gets.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "sweep-star-alt",
      "slot": 1,
      "text": "Every other vote and a successful star. One hundred and fifty imaginary pounds in one round.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "sweep-star-2",
      "slot": 1,
      "text": "A hundred and fifty quid for that. Fucking hell. A clean sweep and a successful star.",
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
      "text": "Well. That was a fucking waste of a star, wasn't it?",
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
      "text": "Nobody voted. Bugger all for everybody.",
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
      "text": "Trade up to two cards, or keep your hand. You have thirty seconds.",
      "scene": "refresh",
      "kind": "fixed"
    },
    {
      "id": "refresh-alt",
      "slot": 1,
      "text": "Trade up to two cards, or keep your hand. You have thirty seconds.",
      "scene": "refresh",
      "kind": "fixed"
    },
    {
      "id": "refresh-2",
      "slot": 1,
      "text": "Trade up to two cards, or keep your hand. You have thirty seconds.",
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
      "text": "We have our champion. The richest player takes the trophy.",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "champion-alt",
      "slot": 1,
      "text": "There's your winner. A trophy, a load of pretend money, and a thoroughly questionable sense of humour.",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "joint-champions",
      "slot": 1,
      "text": "Joint champions. Trophies all round.",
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
      "text": "Well, that was an education. Thanks for playing Cards of Stupidity. I need a lie down.",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "close-christmas",
      "slot": 1,
      "text": "Merry Christmas. I hope nobody remembers any of that at dinner.",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "winner-name-intro",
      "slot": 1,
      "text": "The round goes to...",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "champion-name-intro",
      "slot": 1,
      "text": "And our champion is...",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "tied-name-intro",
      "slot": 1,
      "text": "Our joint round winners are...",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "joint-name-intro",
      "slot": 1,
      "text": "Our joint champions are...",
      "scene": "close",
      "kind": "fixed"
    },
    {
      "id": "name-and",
      "slot": 1,
      "text": "And",
      "scene": "control",
      "kind": "fixed"
    },
    {
      "id": "star-sole",
      "slot": 1,
      "text": "A winning star. One hundred pounds. Bloody good timing.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "star-sole-alt",
      "slot": 1,
      "text": "Fifty quid doubled. One hundred pounds for that little masterpiece.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "star-sole-2",
      "slot": 1,
      "text": "One hundred pounds. Someone had the balls to use a star.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "tie-star-many",
      "slot": 1,
      "text": "Joint winners. The fifty-pound base prize is shared, and any winning stars double their own shares.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "star-lost-many-alt",
      "slot": 1,
      "text": "A few stars down the bloody drain there.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "no-votes-stars-alt",
      "slot": 1,
      "text": "No votes. No cash. And any stars you used have gone. What a bloody shambles.",
      "scene": "result",
      "kind": "fixed"
    },
    {
      "id": "opening-short",
      "slot": 1,
      "text": "I'm {{voice1}}. Cards of Stupidity. Right, let's get on with this.",
      "scene": "intro",
      "kind": "fixed"
    },
    {
      "id": "pick-one-2",
      "slot": 1,
      "scene": "question",
      "kind": "fixed",
      "text": "One card. No excuses."
    },
    {
      "id": "pick-one-3",
      "slot": 1,
      "scene": "question",
      "kind": "fixed",
      "text": "Find the funniest thing in your hand."
    },
    {
      "id": "pick-one-4",
      "slot": 1,
      "scene": "question",
      "kind": "fixed",
      "text": "Choose carefully. Or recklessly. I have no preference."
    },
    {
      "id": "pick-one-5",
      "slot": 1,
      "scene": "question",
      "kind": "fixed",
      "text": "One answer, any colour. Show us what you have got."
    },
    {
      "id": "pick-two-2",
      "slot": 1,
      "scene": "question",
      "kind": "fixed",
      "text": "Two cards this time. The order matters."
    },
    {
      "id": "pick-two-3",
      "slot": 1,
      "scene": "question",
      "kind": "fixed",
      "text": "Double trouble. Pick two from any part of your hand."
    },
    {
      "id": "pick-two-4",
      "slot": 1,
      "scene": "question",
      "kind": "fixed",
      "text": "Two blanks to fill. This could be glorious."
    },
    {
      "id": "missing-answer-4",
      "slot": 1,
      "scene": "answer-reaction",
      "kind": "fixed",
      "text": "That took an unexpected turn."
    },
    {
      "id": "missing-answer-5",
      "slot": 1,
      "scene": "answer-reaction",
      "kind": "fixed",
      "text": "I shall pretend I did not see that."
    },
    {
      "id": "missing-answer-6",
      "slot": 1,
      "scene": "answer-reaction",
      "kind": "fixed",
      "text": "A bold contribution."
    },
    {
      "id": "missing-answer-7",
      "slot": 1,
      "scene": "answer-reaction",
      "kind": "fixed",
      "text": "Well, there goes the last shred of dignity."
    },
    {
      "id": "missing-answer-8",
      "slot": 1,
      "scene": "answer-reaction",
      "kind": "fixed",
      "text": "Someone has been saving that one."
    },
    {
      "id": "missing-answer-9",
      "slot": 1,
      "scene": "answer-reaction",
      "kind": "fixed",
      "text": "I have questions. None of them are appropriate."
    },
    {
      "id": "missing-answer-10",
      "slot": 1,
      "scene": "answer-reaction",
      "kind": "fixed",
      "text": "Right. Moving swiftly on."
    },
    {
      "id": "refresh-3",
      "slot": 1,
      "scene": "refresh",
      "kind": "fixed",
      "text": "Thirty seconds to improve your hand. Or make it worse."
    },
    {
      "id": "refresh-4",
      "slot": 1,
      "scene": "refresh",
      "kind": "fixed",
      "text": "Keep the good stuff, trade up to two. No pressure."
    },
    {
      "id": "refresh-5",
      "slot": 1,
      "scene": "refresh",
      "kind": "fixed",
      "text": "Time for a quick clear out. Thirty seconds."
    },
    {
      "id": "refresh-6",
      "slot": 1,
      "scene": "refresh",
      "kind": "fixed",
      "text": "You can keep every card, or exchange up to two."
    },
    {
      "id": "round-win-4",
      "slot": 1,
      "scene": "result",
      "kind": "fixed",
      "text": "The votes are in. We have a winner."
    },
    {
      "id": "round-win-5",
      "slot": 1,
      "scene": "result",
      "kind": "fixed",
      "text": "That one has won the room."
    },
    {
      "id": "round-win-6",
      "slot": 1,
      "scene": "result",
      "kind": "fixed",
      "text": "A thoroughly deserved victory. Probably."
    },
    {
      "id": "round-win-7",
      "slot": 1,
      "scene": "result",
      "kind": "fixed",
      "text": "And that is our winning answer."
    }
  ],
  "exchanges": [],
  "templates": [
    {
      "id": "player-name",
      "slot": 1,
      "kind": "dynamic",
      "scene": "loading",
      "text": "{player}",
      "fallback": [
        "champion",
        "round-win"
      ],
      "notes": "Only the standalone name is eligible for synthesis during loading. Use outcome-specific generic dialogue when unavailable; never concatenate arbitrary generated templates."
    },
    {"id":"award-generic","slot":1,"text":"And now, another award for tonight's questionable achievements.","scene":"close","kind":"fixed"}
  ],
  "runtime": {
    "mode": "prepared-only",
    "loadingInputs": [
      "player"
    ],
    "knownContent": "question, answer, character, question-fragment",
    "fallback": "exact subtitles only when matching prepared audio is unavailable",
    "voiceSlots": 1
  }
};
