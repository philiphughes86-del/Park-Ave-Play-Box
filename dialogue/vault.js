'use strict';
// Vault Heist assistant: a calm, precise, slightly dry high-tech assistant in the style of a spy film's gadget expert
// (Phil, 20 December 2026). "Nova" is a placeholder name until Phil picks one. Fixed lines only, no player names or
// vault details, so Voice Studio can prepare every clip in advance and nothing secret is ever spoken.
module.exports={id:'vault',title:'Vault Heist',presenter:'Nova',version:'0.2',lines:[
 {id:'welcome',slot:1,scene:'briefing',kind:'fixed',text:"Good evening. I'm Nova, your heist assistant, and this is Vault Heist. Find your job card, read your blueprint, and talk to each other. Nobody opens this vault alone."},
 {id:'start',slot:1,scene:'crack',kind:'fixed',text:"Briefing over. The clock is running. Good luck."},
 {id:'step-1',slot:1,scene:'crack',kind:'fixed',text:"Step complete."},
 {id:'step-2',slot:1,scene:'crack',kind:'fixed',text:"Good. Keep it moving."},
 {id:'step-3',slot:1,scene:'crack',kind:'fixed',text:"Nicely done. On to the next step."},
 {id:'first-module',slot:1,scene:'crack',kind:'fixed',text:"That's the first module done."},
 {id:'cracked-1',slot:1,scene:'crack',kind:'fixed',text:"Module cracked. The bag is getting heavier."},
 {id:'cracked-2',slot:1,scene:'crack',kind:'fixed',text:"Another module open."},
 {id:'cracked-3',slot:1,scene:'crack',kind:'fixed',text:"That one's finished. Lovely work."},
 {id:'halfway',slot:1,scene:'crack',kind:'fixed',text:"You're halfway there."},
 {id:'last-step',slot:1,scene:'crack',kind:'fixed',text:"One step left. Make it count."},
 {id:'strike-1',slot:1,scene:'crack',kind:'fixed',text:"Strike. That wasn't right."},
 {id:'strike-2',slot:1,scene:'crack',kind:'fixed',text:"Strike. Wrong move, and it's costing you."},
 {id:'strike-order',slot:1,scene:'crack',kind:'fixed',text:"Strike. Not yet. Check the order."},
 {id:'strike-last',slot:1,scene:'crack',kind:'fixed',text:"Two strikes. One more and the vault locks down."},
 {id:'time-3',slot:1,scene:'crack',kind:'fixed',text:"Three minutes remaining."},
 {id:'time-1',slot:1,scene:'crack',kind:'fixed',text:"One minute left. Stay calm."},
 {id:'time-30',slot:1,scene:'crack',kind:'fixed',text:"Thirty seconds."},
 {id:'time-10',slot:1,scene:'crack',kind:'fixed',text:"Ten seconds!"},
 {id:'chaos-power',slot:1,scene:'crack',kind:'fixed',text:"Power cut! The door panel is dark. Work from memory and keep talking."},
 {id:'chaos-power-back',slot:1,scene:'crack',kind:'fixed',text:"Power's back."},
 {id:'chaos-shuffle',slot:1,scene:'crack',kind:'fixed',text:"Someone's blueprint has been shuffled. Check your pages."},
 {id:'chaos-switch',slot:1,scene:'crack',kind:'fixed',text:"Security swap! Two of you have traded a page. Look again."},
 {id:'open',slot:1,scene:'open',kind:'fixed',text:"The vault is open. Beautifully done. Let's count the money."},
 {id:'lockdown-time',slot:1,scene:'lockdown',kind:'fixed',text:"Time's up. The vault has locked down. You keep what's in the bag."},
 {id:'lockdown-strikes',slot:1,scene:'lockdown',kind:'fixed',text:"Three strikes. Lockdown. You keep what's in the bag."},
 {id:'results',slot:1,scene:'results',kind:'fixed',text:"Here's the haul. Everyone gets an equal share."}
]};
