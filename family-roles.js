'use strict';
// Child profiles (Phil, 18 December 2026). Matched by the durable profile ID shown in
// Control Centre → Player ID bank, never by display name, so a rename keeps the rules.
// A child profile:
//  - opens paid Mystery Boxes at boxPrice (pence) instead of the standard £1,000;
//  - cannot be the party host unless no other (non-child) player is connected, and hands
//    hosting back as soon as an adult joins or reconnects;
//  - while hosting, Cards of Stupidity is hidden from the game library and cannot be chosen;
//  - never sees Cards of Stupidity in their own Glory leaderboards.
const CHILD_PROFILES=Object.freeze({
  '86c4d973ecc64f543ef23f9680756dea':Object.freeze({label:'Avalie',boxPrice:75000})
});
const ADULT_GAMES=Object.freeze(['stupidity']);
const childProfile=id=>typeof id==='string'&&Object.hasOwn(CHILD_PROFILES,id)?CHILD_PROFILES[id]:null;
module.exports={CHILD_PROFILES,ADULT_GAMES,childProfile};
