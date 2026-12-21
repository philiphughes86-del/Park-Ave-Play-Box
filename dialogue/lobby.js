module.exports={
  chaos:[{"id":"lobby-title","slot":1,"scene":"lobby","text":"CHAOS!"},{"id":"lobby-guide-0","slot":1,"scene":"how-to-play","text":"Collect stars. Everyone starts with five cards. Star cards hide in the deck. The first player to bank the target number of stars (five by default) wins. Each star pays £50, the winner gets £150 more, and everyone gets at least £300 for a full game. Your stars show on the TV, your hand stays on your phone."},{"id":"lobby-guide-1","slot":1,"scene":"how-to-play","text":"Play, then draw. On your turn play one card or a matching creature pair, then draw a card to end your turn. Or skip the play and just draw."},{"id":"lobby-guide-2","slot":1,"scene":"how-to-play","text":"Attack, Steal, Prank. Attack knocks a star off a player back into the deck. Steal takes a card or the Treat. Pranks make people skip, draw two, swap hands or let you peek."},{"id":"lobby-guide-3","slot":1,"scene":"how-to-play","text":"Four seconds to Nope. After every action everyone gets four seconds to play NOPE. The target can drop a Trap Door instead. A Shield blocks one attack. Nope the Nope to bring it back!"},{"id":"lobby-guide-4","slot":1,"scene":"how-to-play","text":"Chaos cards and the Treat. Draw a Chaos card and it fires straight away for everybody: reverse, tornado, treasure hunt, duel and more. Whoever holds the Treat at the end gets a real treat too."}],
  golf:[{"id":"lobby-title","slot":1,"scene":"lobby","text":"Park Golf!"},{"id":"lobby-guide-0","slot":1,"scene":"how-to-play","text":"Your phone is your putter. Every hole fits on the TV. Your phone shows the hole and a big pad with your ball in the middle."},{"id":"lobby-guide-1","slot":1,"scene":"how-to-play","text":"Pull back like a slingshot. Drag away from where you want the ball to go. The further you pull, the harder you hit. Fine-tune with the nudge buttons, then lock in."},{"id":"lobby-guide-2","slot":1,"scene":"how-to-play","text":"Together or Turns. Together: everyone aims at the same time, then all the balls go at once and crash into each other. Turns: one player at a time, lowest score first."},{"id":"lobby-guide-3","slot":1,"scene":"how-to-play","text":"Mystery boxes. Roll through a ? box to win a card. Power-ups help you (double power, a free shot, a bigger cup, a penalty shield). Pranks are for rivals (square ball, beach ball, a wall in their way)."},{"id":"lobby-guide-4","slot":1,"scene":"how-to-play","text":"Scoring. Water costs a stroke. Fewest strokes wins each hole and the cash; lowest total wins the match. After each hole everyone readies up for the next."}],
  vault:[{"id":"lobby-title","slot":1,"scene":"lobby","text":"Vault Heist!"},{"id":"lobby-guide-0","slot":1,"scene":"how-to-play","text":"Crack the vault together. The TV shows a vault door full of locks: wires, buttons, dials, keypads, keys, colour pads, even a Bloobie to dress up. Nobody can open it alone: the instructions for your locks are usually on somebody else’s phone."},{"id":"lobby-guide-1","slot":1,"scene":"how-to-play","text":"Your crew role. Everyone gets a role. Electronics works wires, switches and keypads. Tech works dials, keys and handles. The Thinker handles timing, symbols, colours and the Bloobie. From four players a Researcher carries extra blueprint pages."},{"id":"lobby-guide-2","slot":1,"scene":"how-to-play","text":"Nova’s briefing. Before the clock starts, Nova shows the vault’s brand and model, the order the locks must be opened in, and who works each one. It stays on the Briefing tab of your phone."},{"id":"lobby-guide-3","slot":1,"scene":"how-to-play","text":"Blueprints and fakes. Read your blueprint sheets out loud. Only sheets for tonight’s brand and model are real: the others are fakes, and some are duplicates. Manuals read the door: the lamps, the serial number and what sits in each slot."},{"id":"lobby-guide-4","slot":1,"scene":"how-to-play","text":"Strikes, time and the haul. A wrong move, or the right move out of order, is a strike. Three strikes or running out of time locks the vault down. Each lock you crack banks part of the £300 bag; opening the vault adds a bonus and up to £200 for speed. Hard brings power cuts and scrambled pages."}],
  lost:[{id:'lobby-title',slot:1,scene:'lobby',text:'Lost in Translation!'},...require('./lost').lines.filter(l=>/^guide-[2-5]$/.test(l.id)).map(l=>({...l,id:'lobby-guide-'+(Number(l.id.slice(-1))-2),scene:'how-to-play'}))],
  wizardingworld:[{"id":"lobby-title","slot":1,"scene":"lobby","text":"Wizarding World"},{"id":"lobby-guide-0","slot":1,"scene":"how-to-play","text":"Choose a house. Swish your wand for movement. When Castle Chaos is ready, choose whether to use it before you move. Tap a full-distance destination, doorway or objective and confirm. Everyone plans privately before the shared reveal."},{"id":"lobby-guide-1","slot":1,"scene":"how-to-play","text":"Reach each common room’s ingredient tile and solve its private trial. Your puzzle stays the same when you retry, so use the feedback."},{"id":"lobby-guide-2","slot":1,"scene":"how-to-play","text":"Learn up to three permanent spells. Exchange a lesson token at the Key Hut for a key. Entering a locked common room uses the matching key and unlocks that room permanently."},{"id":"lobby-guide-3","slot":1,"scene":"how-to-play","text":"When castle movement is enabled, unoccupied rooms can exchange locations at round boundaries or when a wizard uses Castle Chaos. Check your map for open and locked entrances."},{"id":"lobby-guide-4","slot":1,"scene":"how-to-play","text":"Collect all four ingredients, then return to the Great Hall to win. Development matches do not count towards family records or Mystery Boxes."}],
  fortunewheel:[{"id":"lobby-title","slot":1,"scene":"lobby","text":"Fortune Wheel!"},{"id":"lobby-guide-0","slot":1,"scene":"how-to-play","text":"Spin for points, then choose an unused consonant. Ten Fortune Points become one pound of cash."},{"id":"lobby-guide-1","slot":2,"scene":"how-to-play","text":"Buy a vowel from your round points, or solve to bank your points plus five hundred. Bankrupt loses your round bank."},{"id":"lobby-guide-2","slot":1,"scene":"how-to-play","text":"Each match has different rounds, including Quick Solve, Spin and Solve and Mystery Wheel. Watch the category clue."},{"id":"lobby-guide-3","slot":2,"scene":"how-to-play","text":"The sole leader plays the Fortune Finale. Choose three consonants and one vowel, then solve in thirty seconds."}],
  "fortunes": [
    {
      "id": "lobby-title",
      "slot": 1,
      "scene": "lobby",
      "text": "Surveyyyyy says!"
    },
    {
      "id": "lobby-guide-0",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Two teams. One survey.. Find the most popular answers. Take turns, earn survey points and win the most points by the end of the main game."
    },
    {
      "id": "lobby-guide-1",
      "slot": 2,
      "scene": "how-to-play",
      "text": "Win the face-off. One contestant from each team races to buzz. The higher survey answer wins. A number-one answer wins immediately; otherwise the challenger gets a chance. The winner chooses Play or Pass."
    },
    {
      "id": "lobby-guide-2",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Find answers together. The playing team takes turns. Type an answer on your phone before time runs out. Correct answers add points to the round bank. Already revealed answers count as incorrect."
    },
    {
      "id": "lobby-guide-3",
      "slot": 2,
      "scene": "how-to-play",
      "text": "Three crosses? Time to steal!. Three incorrect answers and answers still on the board? Time to steal! Send as many ideas as you like to your team, or remove your own suggestions. A couple of good ideas may be better than too many! Your highest scorer so far (random if tied) chooses the team's best answer. One new correct answer wins the round bank."
    },
    {
      "id": "lobby-guide-4",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Double Up! and hidden prizes. In Double Up!, later rounds count double. Revealing answers can provide a chance to win a mystery prize."
    },
    {
      "id": "lobby-guide-5",
      "slot": 2,
      "scene": "how-to-play",
      "text": "Win The Golden Five!. The winning team’s highest scorer (including double points) chooses two finalists. Teams of one or two qualify automatically. Both answer the same five questions privately, with 20 seconds per question. Duplicate answers score once. Reach 200 points for £500; find all five top answers for another £1,000. Solo finalists need 100 points."
    },
    {
      "id": "lobby-guide-6",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Celebrate your winnings. Cash and fictional prizes build your profile collection and leaderboards. Enjoy the end-of-show awards, and use your avatar reactions to cheer or commiserate."
    }
  ],
  "stupidity": [
    {
      "id": "lobby-title",
      "slot": 1,
      "scene": "lobby",
      "text": "Cards of Stupidity!"
    },
    {
      "id": "lobby-guide-0",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Make them laugh. An adults-only game for 3–8 players. Everyone competes individually. Choose General, Christmas or Mix, then aim to earn the most fictional cash over the chosen rounds, or reach the cash target first. No dedicated presenter is needed."
    },
    {
      "id": "lobby-guide-1",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Get to know your hand. Your phone holds eight private cards: four white phrases, two red characters and two green items. Match the colour shown in each blank. ANY accepts all three colours. Double questions use two different colours, or include ANY. Select cards in the correct order."
    },
    {
      "id": "lobby-guide-2",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Back yourself with a star. You have three secret stars for the entire game. Before locking your answer, attach one to a selected card if you think it will win. You can use one star per round. It doubles your own winnings, including any clean-sweep bonus. Lose the round and the star is spent."
    },
    {
      "id": "lobby-guide-3",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Enjoy the reveal, then vote. The question is drawn automatically. Once everyone locks their cards, answers appear anonymously, one at a time in random order. Enjoy the jokes before voting opens. You then have 20 seconds to vote for someone else’s answer. Voting ends early if everyone votes."
    },
    {
      "id": "lobby-guide-4",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Win up to £300 in one round. The answer with the most votes wins £100. Tied winners split that £100 equally. A clean sweep means every other player votes for your answer: add £50. A successful star doubles your whole award. No votes means no prize."
    },
    {
      "id": "lobby-guide-5",
      "slot": 1,
      "scene": "how-to-play",
      "text": "See who won — and who risked a star. Winning answers turn gold and their authors are always revealed. The host can choose whether losing authors are named. Used stars appear only after voting: gold for a successful boost and red for a wasted one. Remaining star counts are public when player reveals are enabled."
    },
    {
      "id": "lobby-guide-6",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Refresh, repeat and claim Glory. Played cards are replaced automatically. Between rounds, exchange up to two cards or keep your hand and confirm you are ready. New cards are highlighted; replacements preserve the four-white, two-red, two-green balance. The richest player wins, with tied leaders sharing the title. Winnings count towards Glory."
    }
  ],
  "sheep": [
    {
      "id": "lobby-title",
      "slot": 1,
      "scene": "lobby",
      "text": "Don't be a sheep!"
    },
    {
      "id": "lobby-guide-0",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Think like the flock. Answer privately. The single largest matching group earns £100 per eligible player. Tied largest groups earn nothing."
    },
    {
      "id": "lobby-guide-1",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Avoid being the odd one out. Exactly one unique valid answer takes the Sheep. Multiple unique answers leave it where it is. The Sheep cannot earn in a standard round."
    },
    {
      "id": "lobby-guide-2",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Always give a valid answer. Missing or invalid answers cost £50 and take priority for the Sheep. If several players fail, the current Sheep keeps it if among them, otherwise one is picked at random."
    },
    {
      "id": "lobby-guide-3",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Split the Flock. Rounds 3 and 7 are special choices. Even the Sheep can earn £100 in the winning group. The usual Sheep transfer rules apply."
    },
    {
      "id": "lobby-guide-4",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Challenge a ruling. Challenge a result on your phone. The party host can correct answers, move or clear the Sheep. Cash is recalculated before the next round."
    },
    {
      "id": "lobby-guide-5",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Finish without the Sheep. After ten rounds the eligible podium earns £50, £25 and £10. Tied places share bonuses. The final Sheep cannot win or receive a bonus."
    }
  ],
  "dicebluff": [
    {
      "id": "lobby-title",
      "slot": 1,
      "scene": "lobby",
      "text": "Dice Bluff! Know your dice. Read your rivals."
    },
    {
      "id": "lobby-guide-0",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Roll privately. Choose three, four or five dice. Shake or tap Roll. Only your phone knows your dice."
    },
    {
      "id": "lobby-guide-1",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Raise or Bluff. Raise the quantity, or keep it and raise the face. Ones are wild unless bidding ones. Switching to ones halves quantity rounded up; switching back doubles plus one. Call Bluff to challenge."
    },
    {
      "id": "lobby-guide-2",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Twists and golden dice. From round three, twists change what you know. Golden Rounds add three communal dice. Inspect two privately. Gold Rush adds a public die and forces a bid on that face."
    },
    {
      "id": "lobby-guide-3",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Spot On and Last Stand. Exact bids restore one die up to your starting maximum. Only with more than six dice in play and at least four unknown to you. Last Stand locks the face and disables wild ones."
    },
    {
      "id": "lobby-guide-4",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Final Showdown. The final two play without twists, golden dice or Spot On. Last Bloobie standing wins."
    }
  ],
  "avalie": [
{"id":"lobby-world-classic","slot":1,"scene":"lobby","text":"Rainbow Classic"},
{"id":"lobby-world-capybara","slot":1,"scene":"lobby","text":"Capybara Paradise"},
{"id":"lobby-world-demon","slot":1,"scene":"lobby","text":"Demon Hunters"},
{"id":"lobby-world-duck","slot":1,"scene":"lobby","text":"Duck Splash"},
{"id":"lobby-world-unicorn","slot":1,"scene":"lobby","text":"Pineapple Sponge"},
    {
      "id": "lobby-title",
      "slot": 1,
      "scene": "lobby",
      "text": "Avalie's Adventure! Let the magic begin!"
    },
    {
      "id": "lobby-guide-0",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Choose your adventure. Race your friends from the starting platform to the finish. Five worlds, five different lengths. Up to three finishers earn a place on the podium. The last remaining player does not need to finish."
    },
    {
      "id": "lobby-guide-1",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Meet the Rainbow Player. The opening spinner chooses who goes first. That player wears rainbow colours for this adventure. Everyone else keeps their own colour."
    },
    {
      "id": "lobby-guide-2",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Spin, move and watch the TV. When your phone says Your Turn, spin the wheel. Move the number of spaces shown, then follow any special tile or card instructions. Your phone tracks your tile and race position."
    },
    {
      "id": "lobby-guide-3",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Shortcuts and setbacks. Use the colour key on the TV. Land on a ladder to move forwards, or a snake to move backwards. Faded colours mark their destinations, not a second shortcut or setback."
    },
    {
      "id": "lobby-guide-4",
      "slot": 1,
      "scene": "how-to-play",
      "text": "A little rainbow magic. Land on a rainbow tile to draw an action card. Cards can move players, change a future spin or ask you to choose another player. A card that moves someone onto another rainbow triggers another draw."
    },
    {
      "id": "lobby-guide-5",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Find the Golden Tile. After choosing the Rainbow Player, the camera reveals a random Golden Tile. The first player to land on it claims the cosmetic prize; passing over it does not count.  When treats are enabled, landing on tile seven with a spin or winning the game earns a treat."
    },
    {
      "id": "lobby-guide-6",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Race to the podium. The game ends when three players finish or only one unfinished player remains, whichever comes first. First place wins £300, second £200 and third £100 in fictional cash.  If exact finish is enabled, an overshoot leaves you where you are; otherwise reaching or passing the finish counts."
    },
    {
      "id": "lobby-guide-7",
      "slot": 1,
      "scene": "how-to-play",
      "text": "Cheer each other on. Use your phone reactions while waiting or after you finish. The champion keeps the crown for the next adventure. Everyone gets a game played; those still racing when the podium closes record a non-finish. Ready to spin?"
    }
  ]
};
