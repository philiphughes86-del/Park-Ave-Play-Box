'use strict';
// CHAOS! card catalogue (rules agreed with Phil, 19 December 2026). Shared by the server engine and the browser screens.
// Icons are emoji placeholders until the ChatGPT character art arrives (see the art brief); art files live in assets/chaos/.
(function(root){
 const C=Object.freeze({
  pip:{name:'Pip',type:'creature',icon:'🐉',power:3,art:'creatures/pip.png',text:'Pair: Dragon Dig. Peek at the top 3 cards and keep one.'},
  bumble:{name:'Bumble',type:'creature',icon:'🐰',power:2,art:'creatures/bumble.png',text:'Pair: Hop. Draw 2 cards, keep 1.'},
  mossy:{name:'Mossy',type:'creature',icon:'🍄',power:1,art:'creatures/mossy.png',text:'Pair: Spore Cloud. Works as a Nope during any interruption.'},
  twinkle:{name:'Twinkle',type:'creature',icon:'🦄',power:4,art:'creatures/twinkle.png',text:'Pair: Twinkle Charm. Win your next Chaos challenge for a bonus star.'},
  king:{name:'King',type:'creature',icon:'🦁',power:5,art:'creatures/king.png',text:'Pair: Royal Roar. An Attack no Trap Door can stop.'},
  attack:{name:'Attack',type:'action',icon:'⚔️',text:'Knock one star out of a player’s vault. It goes back into the deck.'},
  steal:{name:'Steal',type:'action',icon:'🫳',text:'Take a random card from a player, or take the Treat.'},
  skip:{name:'Skip',type:'prank',icon:'⏭️',text:'The target misses their next turn.'},
  draw2:{name:'Draw 2',type:'prank',icon:'🎴',text:'The target draws 2 cards.'},
  swap:{name:'Swap',type:'prank',icon:'🔀',text:'Swap hands with another player.'},
  peek:{name:'Peek',type:'prank',icon:'👀',text:'Look at another player’s whole hand.'},
  trapdoor:{name:'Trap Door',type:'defence',icon:'🕳️',text:'Escape an Attack, Steal or Prank aimed at you.'},
  nope:{name:'Nope',type:'defence',icon:'✋',text:'Cancel any Action, Prank or creature pair. A Nope can be Noped.'},
  shield:{name:'Star Shield',type:'defence',icon:'🛡️',text:'Play on your turn. Blocks the next star you would lose.'},
  treasure:{name:'Treasure',type:'treasure',icon:'🧰',text:'Open a chest: a Star (rare), an extra card or a Star Shield.'},
  treat:{name:'The Treat',type:'treat',icon:'🍬',text:'Held face up. At the end, the winner and the Treat holder get a real-life treat.'},
  star:{name:'Star',type:'star',icon:'⭐',text:'Goes straight into your star vault.'},
  reverse:{name:'Reverse',type:'chaos',icon:'🔄',text:'Play order flips direction.'},
  tornado:{name:'Tornado',type:'chaos',icon:'🌪️',text:'Everyone passes their whole hand to the left.'},
  draw2all:{name:'Everyone Draws 2',type:'chaos',icon:'🎲',text:'Everyone picks up 2 cards.'},
  butterfingers:{name:'Butterfingers',type:'chaos',icon:'💨',text:'Everyone loses a random card.'},
  hunt:{name:'Treasure Hunt',type:'chaos',icon:'🗝️',text:'Everyone picks a chest. One hides a star. Pip holders open two.'},
  duel:{name:'Duel',type:'chaos',icon:'⚡',text:'Pick an opponent. Both secretly choose a creature. Higher power wins a star.'},
  quick:{name:'Quick Challenge',type:'chaos',icon:'⏱️',text:'Find the odd creature out on your phone. Fastest correct tap wins a star.'}
 });
 // First-draft deck for 2–6 players (82 cards). 7–8 players add a second copy of each Chaos card except
 // Treasure Hunt and keep 12 stars (doubling the stars, as first drafted, ended 7–8 player games in about 3 turns each).
 const BASE=Object.freeze({pip:5,bumble:5,mossy:5,twinkle:5,king:5,attack:6,steal:5,skip:2,draw2:2,swap:1,peek:1,trapdoor:5,nope:5,shield:3,treasure:5,treat:1,star:12,reverse:2,tornado:1,draw2all:1,butterfingers:1,hunt:2,duel:1,quick:1});
 const CREATURES=Object.freeze(['pip','bumble','mossy','twinkle','king']);
 const SPECIAL=Object.freeze(['star','treat',...Object.keys(C).filter(k=>C[k].type==='chaos')]);
 function counts(players){const c={...BASE};if(players>=7){for(const k of Object.keys(c))if(C[k].type==='chaos'&&k!=='hunt')c[k]*=2}return c}
 const api={CARDS:C,BASE,CREATURES,SPECIAL,counts};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.PAPBChaosCards=api;
})(typeof globalThis==='object'?globalThis:this);
