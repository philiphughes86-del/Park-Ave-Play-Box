/* Original family-friendly commentary. */
(function(root){const manifest={
  "id": "avalie",
  "title": "Avalie's Adventure",
  "version": "1.2",
  "lines": [
    {"id":"applyWheel-1","slot":1,"text":"Hold on! Let’s apply your rainbow effect!","scene":"applyWheel","kind":"fixed"},
    {"id":"applyWheel-2","slot":1,"text":"A little rainbow magic for your spinner!","scene":"applyWheel","kind":"fixed"},
    {
      "id": "welcome-1",
      "slot": 1,
      "text": "I'm {{voice1}}. Welcome to Avalie's Adventure! Ready for a little magic and a lot of surprises?",
      "scene": "welcome",
      "kind": "fixed"
    },
    {
      "id": "welcome-2",
      "slot": 1,
      "text": "I'm {{voice1}}, your guide for Avalie's Adventure. Let's see where the path takes us!",
      "scene": "welcome",
      "kind": "fixed"
    },
    {
      "id": "classic-1",
      "slot": 1,
      "text": "Welcome to the original rainbow adventure. Forty-eight tiles stand between you and the finish.",
      "scene": "classic",
      "kind": "fixed"
    },
    {
      "id": "demon-1",
      "slot": 1,
      "text": "Welcome to Demon Hunter Adventure. Sixty-one neon platforms, mysterious portals and a few demons along the way.",
      "scene": "demon",
      "kind": "fixed"
    },
    {
      "id": "capybara-1",
      "slot": 1,
      "text": "Welcome to Capybara Paradise. Thirty-seven stepping stones through a tropical hideaway.",
      "scene": "capybara",
      "kind": "fixed"
    },
    {
      "id": "unicorn-1",
      "slot": 1,
      "text": "Welcome to Unicorn Kingdom. Ninety-one magical tiles. This is our longest adventure!",
      "scene": "unicorn",
      "kind": "fixed"
    },
    {
      "id": "duck-1",
      "slot": 1,
      "text": "Welcome to Duck Splash. Twenty-five bubbly tiles. Let's make a splash!",
      "scene": "duck",
      "kind": "fixed"
    },
    {
      "id": "players-1",
      "slot": 1,
      "text": "Our adventurers are ready. Good luck, everyone!",
      "scene": "players",
      "kind": "fixed"
    },
    {
      "id": "players-2",
      "slot": 1,
      "text": "Here come our brave adventurers!",
      "scene": "players",
      "kind": "fixed"
    },
    {
      "id": "starter-1",
      "slot": 1,
      "text": "Let's find out who goes first!",
      "scene": "starter",
      "kind": "fixed"
    },
    {
      "id": "starter-2",
      "slot": 1,
      "text": "Who will become our Rainbow Player?",
      "scene": "starter",
      "kind": "fixed"
    },
    {
      "id": "rainbowPlayer-1",
      "slot": 1,
      "text": "Congratulations! Our Rainbow Player will lead the way.",
      "scene": "rainbowPlayer",
      "kind": "fixed"
    },
    {
      "id": "rainbowPlayer-2",
      "slot": 1,
      "text": "Look at those rainbow colours! You're up first.",
      "scene": "rainbowPlayer",
      "kind": "fixed"
    },
    {
      "id": "goldIntro-1",
      "slot": 1,
      "text": "One tile on this board hides a special prize. Let's find it!",
      "scene": "goldIntro",
      "kind": "fixed"
    },
    {
      "id": "goldIntro-2",
      "slot": 1,
      "text": "Keep your eyes peeled. There's a Golden Tile waiting to be discovered.",
      "scene": "goldIntro",
      "kind": "fixed"
    },
    {
      "id": "goldReveal-1",
      "slot": 1,
      "text": "There it is! Land on the Golden Tile first to claim the prize.",
      "scene": "goldReveal",
      "kind": "fixed"
    },
    {
      "id": "goldReveal-2",
      "slot": 1,
      "text": "That's the Golden Tile! Who will get there first?",
      "scene": "goldReveal",
      "kind": "fixed"
    },
    {
      "id": "goldClaim-1",
      "slot": 1,
      "text": "You've found the Golden Tile! What a lovely surprise.",
      "scene": "goldClaim",
      "kind": "fixed"
    },
    {
      "id": "goldClaim-2",
      "slot": 1,
      "text": "We have a treasure hunter! That special prize is yours.",
      "scene": "goldClaim",
      "kind": "fixed"
    },
    {
      "id": "one-1",
      "slot": 1,
      "text": "Oof!",
      "scene": "one",
      "kind": "fixed"
    },
    {
      "id": "one-2",
      "slot": 1,
      "text": "Oh dear, just one!",
      "scene": "one",
      "kind": "fixed"
    },
    {
      "id": "one-3",
      "slot": 1,
      "text": "A little baby step.",
      "scene": "one",
      "kind": "fixed"
    },
    {
      "id": "six-1",
      "slot": 1,
      "text": "Oooh!",
      "scene": "six",
      "kind": "fixed"
    },
    {
      "id": "six-2",
      "slot": 1,
      "text": "Lovely six!",
      "scene": "six",
      "kind": "fixed"
    },
    {
      "id": "six-3",
      "slot": 1,
      "text": "Now that's a spin!",
      "scene": "six",
      "kind": "fixed"
    },
    {
      "id": "ladder-1",
      "slot": 1,
      "text": "Fantastic! Up you go!",
      "scene": "ladder",
      "kind": "fixed"
    },
    {
      "id": "ladder-2",
      "slot": 1,
      "text": "What a shortcut!",
      "scene": "ladder",
      "kind": "fixed"
    },
    {
      "id": "snake-1",
      "slot": 1,
      "text": "Oh dear! That's a snake.",
      "scene": "snake",
      "kind": "fixed"
    },
    {
      "id": "snake-2",
      "slot": 1,
      "text": "Ouch! Back you go.",
      "scene": "snake",
      "kind": "fixed"
    },
    {
      "id": "portal-1",
      "slot": 1,
      "text": "A portal! Off you go!",
      "scene": "portal",
      "kind": "fixed"
    },
    {
      "id": "portal-2",
      "slot": 1,
      "text": "A magical shortcut!",
      "scene": "portal",
      "kind": "fixed"
    },
    {
      "id": "demonAttack-1",
      "slot": 1,
      "text": "Watch out! A demon attack!",
      "scene": "demonAttack",
      "kind": "fixed"
    },
    {
      "id": "demonAttack-2",
      "slot": 1,
      "text": "Oh no! That demon sent you backwards.",
      "scene": "demonAttack",
      "kind": "fixed"
    },
    {
      "id": "river-1",
      "slot": 1,
      "text": "Woohoo! A river ride!",
      "scene": "river",
      "kind": "fixed"
    },
    {
      "id": "river-2",
      "slot": 1,
      "text": "What a lovely shortcut down the river.",
      "scene": "river",
      "kind": "fixed"
    },
    {
      "id": "mud-1",
      "slot": 1,
      "text": "Oh no! A muddy setback.",
      "scene": "mud",
      "kind": "fixed"
    },
    {
      "id": "mud-2",
      "slot": 1,
      "text": "Oof! Slipped in the mud.",
      "scene": "mud",
      "kind": "fixed"
    },
    {
      "id": "bridge-1",
      "slot": 1,
      "text": "A rainbow bridge! How magical.",
      "scene": "bridge",
      "kind": "fixed"
    },
    {
      "id": "bridge-2",
      "slot": 1,
      "text": "What a lovely shortcut through the clouds.",
      "scene": "bridge",
      "kind": "fixed"
    },
    {
      "id": "storm-1",
      "slot": 1,
      "text": "Oh dear! A storm cloud!",
      "scene": "storm",
      "kind": "fixed"
    },
    {
      "id": "storm-2",
      "slot": 1,
      "text": "That storm has blown you backwards!",
      "scene": "storm",
      "kind": "fixed"
    },
    {
      "id": "slide-1",
      "slot": 1,
      "text": "Wheeee! Down the water slide!",
      "scene": "slide",
      "kind": "fixed"
    },
    {
      "id": "slide-2",
      "slot": 1,
      "text": "A splashy shortcut!",
      "scene": "slide",
      "kind": "fixed"
    },
    {
      "id": "whirlpool-1",
      "slot": 1,
      "text": "Oh no! A whirlpool!",
      "scene": "whirlpool",
      "kind": "fixed"
    },
    {
      "id": "whirlpool-2",
      "slot": 1,
      "text": "Round and round and backwards you go!",
      "scene": "whirlpool",
      "kind": "fixed"
    },
    {
      "id": "card-1",
      "slot": 1,
      "text": "A rainbow card! What will it be?",
      "scene": "card",
      "kind": "fixed"
    },
    {
      "id": "card-2",
      "slot": 1,
      "text": "Time for a little rainbow magic.",
      "scene": "card",
      "kind": "fixed"
    },
    {
      "id": "card-3",
      "slot": 1,
      "text": "Let's see what surprise is waiting.",
      "scene": "card",
      "kind": "fixed"
    },
    {
      "id": "chain-1",
      "slot": 1,
      "text": "Another rainbow!",
      "scene": "chain",
      "kind": "fixed"
    },
    {
      "id": "chain-2",
      "slot": 1,
      "text": "Two surprises in a row!",
      "scene": "chain",
      "kind": "fixed"
    },
    {
      "id": "chain-3",
      "slot": 1,
      "text": "The rainbow magic keeps going!",
      "scene": "chain",
      "kind": "fixed"
    },
    {
      "id": "treat-1",
      "slot": 1,
      "text": "Chocolate time!",
      "scene": "treat",
      "kind": "fixed"
    },
    {
      "id": "treat-2",
      "slot": 1,
      "text": "A little treat for our adventurer!",
      "scene": "treat",
      "kind": "fixed"
    },
    {
      "id": "skip-1",
      "slot": 1,
      "text": "Oh dear, a missed turn.",
      "scene": "skip",
      "kind": "fixed"
    },
    {
      "id": "skip-2",
      "slot": 1,
      "text": "A little rest this time.",
      "scene": "skip",
      "kind": "fixed"
    },
    {
      "id": "near-1",
      "slot": 1,
      "text": "The finish is getting very close now.",
      "scene": "near",
      "kind": "fixed"
    },
    {
      "id": "near-2",
      "slot": 1,
      "text": "Oooh, we're almost there!",
      "scene": "near",
      "kind": "fixed"
    },
    {
      "id": "near-3",
      "slot": 1,
      "text": "Who will reach the finish first?",
      "scene": "near",
      "kind": "fixed"
    },
    {
      "id": "exact-1",
      "slot": 1,
      "text": "So close! It has to be exactly right.",
      "scene": "exact",
      "kind": "fixed"
    },
    {
      "id": "exact-2",
      "slot": 1,
      "text": "Not quite the number you needed.",
      "scene": "exact",
      "kind": "fixed"
    },
    {
      "id": "finish1-1",
      "slot": 1,
      "text": "We have our first finisher!",
      "scene": "finish1",
      "kind": "fixed"
    },
    {
      "id": "finish1-2",
      "slot": 1,
      "text": "What a race! That's our champion!",
      "scene": "finish1",
      "kind": "fixed"
    },
    {
      "id": "finish2-1",
      "slot": 1,
      "text": "Second place is decided!",
      "scene": "finish2",
      "kind": "fixed"
    },
    {
      "id": "finish2-2",
      "slot": 1,
      "text": "That's another adventurer across the finish!",
      "scene": "finish2",
      "kind": "fixed"
    },
    {
      "id": "finish3-1",
      "slot": 1,
      "text": "And there's our third finisher!",
      "scene": "finish3",
      "kind": "fixed"
    },
    {
      "id": "finish3-2",
      "slot": 1,
      "text": "Our podium is complete!",
      "scene": "finish3",
      "kind": "fixed"
    },
    {
      "id": "ceremony-1",
      "slot": 1,
      "text": "It's time to celebrate our adventurers!",
      "scene": "ceremony",
      "kind": "fixed"
    },
    {
      "id": "ceremony-2",
      "slot": 1,
      "text": "Let's meet our podium finishers!",
      "scene": "ceremony",
      "kind": "fixed"
    },
    {
      "id": "bronze-1",
      "slot": 1,
      "text": "In third place, winning one hundred pounds!",
      "scene": "bronze",
      "kind": "fixed"
    },
    {
      "id": "silver-1",
      "slot": 1,
      "text": "In second place, winning two hundred pounds!",
      "scene": "silver",
      "kind": "fixed"
    },
    {
      "id": "gold-1",
      "slot": 1,
      "text": "Our champion wins three hundred pounds and the crown!",
      "scene": "gold",
      "kind": "fixed"
    },
    {
      "id": "awards-1",
      "slot": 1,
      "text": "But the adventure isn't all about finishing first. Let's celebrate some special moments.",
      "scene": "awards",
      "kind": "fixed"
    },
    {
      "id": "treasure-1",
      "slot": 1,
      "text": "Here's our Treasure Hunter!",
      "scene": "treasure",
      "kind": "fixed"
    },
    {
      "id": "shortcut-1",
      "slot": 1,
      "text": "Our Shortcut Superstar found the most boosts.",
      "scene": "shortcut",
      "kind": "fixed"
    },
    {
      "id": "disaster-1",
      "slot": 1,
      "text": "Oh dear! Our Disaster Magnet had the biggest setbacks.",
      "scene": "disaster",
      "kind": "fixed"
    },
    {
      "id": "collector-1",
      "slot": 1,
      "text": "Our Rainbow Collector found the most rainbow cards.",
      "scene": "collector",
      "kind": "fixed"
    },
    {
      "id": "globe-1",
      "slot": 1,
      "text": "Our Globetrotter travelled the furthest.",
      "scene": "globe",
      "kind": "fixed"
    },
    {
      "id": "choc-1",
      "slot": 1,
      "text": "Our Sweet Tooth found the most treat spaces.",
      "scene": "choc",
      "kind": "fixed"
    },
    {
      "id": "speed-1",
      "slot": 1,
      "text": "Our Speed Runner finished in the fewest spins.",
      "scene": "speed",
      "kind": "fixed"
    },
    {
      "id": "farewell-1",
      "slot": 1,
      "text": "Well done, everyone! See you on the next adventure.",
      "scene": "farewell",
      "kind": "fixed"
    },
    {
      "id": "farewell-2",
      "slot": 1,
      "text": "What an adventure! Until next time.",
      "scene": "farewell",
      "kind": "fixed"
    },
    {
      "id": "treat-classic-1",
      "slot": 1,
      "text": "Chocolate time!",
      "scene": "treat-classic",
      "kind": "fixed"
    },
    {
      "id": "treat-classic-2",
      "slot": 1,
      "text": "Enjoy your chocolate!",
      "scene": "treat-classic",
      "kind": "fixed"
    },
    {
      "id": "treat-capybara-1",
      "slot": 1,
      "text": "Watermelon time!",
      "scene": "treat-capybara",
      "kind": "fixed"
    },
    {
      "id": "treat-capybara-2",
      "slot": 1,
      "text": "Enjoy your watermelon!",
      "scene": "treat-capybara",
      "kind": "fixed"
    },
    {
      "id": "treat-demon-1",
      "slot": 1,
      "text": "Popcorn time!",
      "scene": "treat-demon",
      "kind": "fixed"
    },
    {
      "id": "treat-demon-2",
      "slot": 1,
      "text": "Enjoy your popcorn!",
      "scene": "treat-demon",
      "kind": "fixed"
    },
    {
      "id": "treat-duck-1",
      "slot": 1,
      "text": "Gummy bears time!",
      "scene": "treat-duck",
      "kind": "fixed"
    },
    {
      "id": "treat-duck-2",
      "slot": 1,
      "text": "Enjoy your gummy bears!",
      "scene": "treat-duck",
      "kind": "fixed"
    },
    {
      "id": "treat-unicorn-1",
      "slot": 1,
      "text": "Chocolate drops time!",
      "scene": "treat-unicorn",
      "kind": "fixed"
    },
    {
      "id": "treat-unicorn-2",
      "slot": 1,
      "text": "Enjoy your chocolate drops!",
      "scene": "treat-unicorn",
      "kind": "fixed"
    }
  ],
  "templates": [
    {
      "id": "player-intro",
      "scene": "players",
      "text": "Ready to go, {player}?",
      "fallback": [
        "players-1",
        "players-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "starter-name",
      "scene": "rainbowPlayer",
      "text": "{player}, you're our Rainbow Player!",
      "fallback": [
        "rainbowPlayer-1",
        "rainbowPlayer-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "gold-space",
      "scene": "goldReveal",
      "text": "Tile {space} has turned gold!",
      "fallback": [
        "goldReveal-1",
        "goldReveal-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "gold-player",
      "scene": "goldClaim",
      "text": "{player} found the Golden Tile!",
      "fallback": [
        "goldClaim-1",
        "goldClaim-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "ladder-destination",
      "scene": "ladder",
      "text": "Fantastic! {player} takes a ladder — up to tile {space}!",
      "fallback": [
        "ladder-1",
        "ladder-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "snake-destination",
      "scene": "snake",
      "text": "Oh dear! {player} hits a snake — back to tile {space}!",
      "fallback": [
        "snake-1",
        "snake-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "portal-destination",
      "scene": "portal",
      "text": "Fantastic! {player} finds a portal — up to tile {space}!",
      "fallback": [
        "portal-1",
        "portal-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "demonAttack-destination",
      "scene": "demonAttack",
      "text": "Oh dear! {player} is caught by a demon — back to tile {space}!",
      "fallback": [
        "demonAttack-1",
        "demonAttack-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "river-destination",
      "scene": "river",
      "text": "Fantastic! {player} takes a river ride — up to tile {space}!",
      "fallback": [
        "river-1",
        "river-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "mud-destination",
      "scene": "mud",
      "text": "Oh dear! {player} hits a mudslide — back to tile {space}!",
      "fallback": [
        "mud-1",
        "mud-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "bridge-destination",
      "scene": "bridge",
      "text": "Fantastic! {player} crosses a rainbow bridge — up to tile {space}!",
      "fallback": [
        "bridge-1",
        "bridge-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "storm-destination",
      "scene": "storm",
      "text": "Oh dear! {player} hits a storm cloud — back to tile {space}!",
      "fallback": [
        "storm-1",
        "storm-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "slide-destination",
      "scene": "slide",
      "text": "Fantastic! {player} takes a water slide — up to tile {space}!",
      "fallback": [
        "slide-1",
        "slide-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "whirlpool-destination",
      "scene": "whirlpool",
      "text": "Oh dear! {player} hits a whirlpool — back to tile {space}!",
      "fallback": [
        "whirlpool-1",
        "whirlpool-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "podium-1",
      "scene": "gold",
      "text": "{player}, first place and three hundred pounds!",
      "fallback": [
        "gold-1"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "podium-2",
      "scene": "silver",
      "text": "{player}, second place and two hundred pounds!",
      "fallback": [
        "silver-1"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "podium-3",
      "scene": "bronze",
      "text": "{player}, third place and one hundred pounds!",
      "fallback": [
        "bronze-1"
      ],
      "slot": 1,
      "kind": "dynamic"
    },
    {
      "id": "exact-needed",
      "scene": "exact",
      "text": "{player} needs exactly {remaining}.",
      "fallback": [
        "exact-1",
        "exact-2"
      ],
      "slot": 1,
      "kind": "dynamic"
    }
  ],
  "exchanges": [],
  "runtime": {
    "mode": "prepared-only",
    "voiceSlots": 1,
    "loadingInputs": [
      "player"
    ],
    "fallback": "Prepared same-speaker cues or exact subtitles only; no live synthesis in preview."
  }
};
if(typeof module==='object'&&module.exports)module.exports=manifest;else root.PAPBAvalieDialogue=manifest;})(typeof globalThis!=='undefined'?globalThis:this);
