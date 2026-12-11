'use strict';
module.exports={
  "id": "fortunewheel",
  "title": "Fortune Wheel",
  "version": "0.1",
  "lines": [
    {
      "id": "welcome",
      "slot": 1,
      "scene": "intro",
      "kind": "fixed",
      "text": "Welcome to Fortune Wheel! Spin, find the letters and solve the puzzle."
    },
    {
      "id": "spin",
      "slot": 1,
      "scene": "spin",
      "kind": "fixed",
      "text": "Round and round it goes."
    },
    {
      "id": "bankrupt",
      "slot": 1,
      "scene": "spin",
      "kind": "fixed",
      "text": "Bankrupt! The round bank is gone."
    },
    {
      "id": "lose-turn",
      "slot": 1,
      "scene": "spin",
      "kind": "fixed",
      "text": "Lose a turn!"
    },
    {
      "id": "bonus",
      "slot": 1,
      "scene": "bonus",
      "kind": "fixed",
      "text": "Bonus puzzle! Solve it for another five hundred pounds."
    },
    {
      "id": "finish",
      "slot": 1,
      "scene": "done",
      "kind": "fixed",
      "text": "That is Fortune Wheel!"
    }
  ],
  "exchanges": [],
  "runtime": {
    "mode": "prepared-only",
    "voiceSlots": 1
  }
};
