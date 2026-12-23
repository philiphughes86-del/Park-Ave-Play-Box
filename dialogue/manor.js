'use strict';
// Inspector Éclair, a retired French detective who came for the pudding (Phil, 23 December 2026: "a retired inspector,
// maybe of a French nature"). He is an original character: grand, dry, and rather too interested in the evidence.
// Every line is fixed, so Voice Studio can prepare it once. Names appear on the TV, never in his lines.
// The first text keeps the plain id; the others are -v2, -v3 and take turns between matches and hours.
const lines=[];
const add=(scene,id,...texts)=>texts.forEach((text,i)=>lines.push({id:i?id+'-v'+(i+1):id,slot:1,scene,kind:'fixed',text}));

add('intro','welcome',
 "Bonsoir, and welcome to Midnight at Park Manor. I am Inspector Éclair. I am retired. I came for the pudding.",
 "Good evening, mes amis. Inspector Éclair, retired, at your service. This is Midnight at Park Manor, and I have been here ten minutes, and already there is a crime.",
 "Welcome to Midnight at Park Manor. My name is Inspector Éclair. I have solved ninety-nine cases. I was hoping to stop there.");
add('intro','crime',
 "Somebody in this house has stolen a treat. One of you. Sitting there. With that face.",
 "A treat has vanished from the table, and I regret to say the thief is still in the room.",
 "One of you is a thief. The rest of you have crumbs on your jumpers, which does not help me at all.");
add('intro','howto-offer',
 "Would you like me to explain how we catch a thief? Host, you may decide.",
 "Shall I explain my method first? It is a very good method. Host, yes or no?");
add('intro','secrets',
 "Hold the button on your phone to see your secret. Do not gasp. The thief never gasps.",
 "Look at your phones, please, and remember what you wore tonight. One of you will not enjoy what you read.",
 "Peek at your secret, then put on your most innocent face. Mon Dieu. Is that your most innocent face?");
add('guide','guide-1',"One of you is the thief. Your phone knows, and it will tell only you. The rest must discover who, what, and where.");
add('guide','guide-2',"Vote for a room, then everyone solves the same puzzle. All correct, and I dust for evidence. One mistake, and the room is locked. And I will say who did it. I always say who did it.");
add('guide','guide-3',"Most rooms show what the thief was wearing. Some have crumbs, which cross rooms off the map. And one is the hiding place. Only the thief knows which is which.");
add('guide','guide-4',"Then somebody sits in my chair. They choose which question to answer, and the screen never lies. So listen to what they do not say.");
add('guide','guide-5',"Halfway through, we search one very busy picture for the missing treat. At midnight, you have two guesses. Who, what, and where. All three, or the thief walks free.");

add('room','room-first',
 "The house is quiet. Too quiet. Where shall we look first?",
 "Alors. Twelve rooms, and one of them smells of guilt. Where do we begin?",
 "We begin. Choose a room, and watch who argues.");
add('room','room',
 "Another hour, another room. Where next?",
 "Bon. Who is pushing us away from a room? That is what I would ask.",
 "Choose carefully. Somebody here is hoping you will not.",
 "Where to now? And please, one at a time. I am old.");
add('room','room-last',
 "This is our last search. Make it count.",
 "One room left before midnight. No pressure. A great deal of pressure.");
add('room','tie',
 "A tie. How very democratic. Vote again, and quickly.",
 "You cannot agree. I am not surprised. Once more, please.");
const rooms={conservatory:"To the conservatory. Mind the plants. They have seen everything.",kitchen:"To the kitchen. The scene of many crimes, most of them soup.",office:"To the office. Touch nothing. Especially the paperwork.",
 utility:"To the utility room. Where socks go to disappear.",lounge:"To the lounge. Look under the cushions. Always the cushions.",garage:"To the garage. It is cold, it is dark, and it is full of things you promised to fix.",
 bed1:"To bedroom one. Knock first. We are not animals.",bed2:"To bedroom two. Somebody has made the bed. Suspicious.",bed3:"To bedroom three. Check behind the curtains.",bed4:"To bedroom four. Under the bed, s'il vous plaît.",
 bathroom:"To the bathroom. One at a time, please.",nursery:"To the nursery. Quietly. Teddy is a witness."};
for(const [id,text] of Object.entries(rooms))add('room','go-'+id,text);

add('puzzle','puzzle',
 "The room is locked with a little puzzle. Everybody must solve it. Everybody.",
 "Phones ready. One mistake, and this door stays shut.",
 "Work quickly, work carefully, and do not look at your neighbour. Well. Look a little.",
 "A puzzle, mes amis. Try as often as you like, until the time runs out.");
add('puzzle','last-one',
 "We are waiting for one person. I say nothing. I only look.",
 "Everybody has finished. Almost everybody.",
 "One of you is still working. Or pretending to.");
add('evidence','dusted',
 "Everyone was right. The door is open. My brush, please.",
 "Magnifique. All correct. Let us dust.",
 "Well done, all of you. Even the thief. Now, what do we have here?");
add('evidence','item-boots',"Bootprints. Muddy ones. The thief wore boots.");
add('evidence','item-hat',"A hat was here. You can see the dent in the lampshade. The thief wore a hat.");
add('evidence','item-scarf',"Woolly threads, caught on the door. The thief wore a scarf.");
add('evidence','item-gloves',"No fingerprints at all. Which means gloves. The thief wore gloves.");
add('evidence','item-glasses',"A smudged lens. The thief wore glasses, and still did not see me coming.");
add('evidence','item-coat',"A button, from a coat. The thief wore a coat. Indoors. Who does this?");
add('evidence','item-tie',"A silk thread. The thief wore a tie. A thief with standards.");
add('evidence','crumbs',
 "Crumbs! A trail of them. That rules out most of the house.",
 "Aha. The crumbs lead away from here. Look at the map.",
 "A trail of crumbs. The thief is not a tidy eater.");
add('evidence','found-here',
 "Voilà! This is the hiding place. The treat was here. We know where.",
 "Here it is. The hiding place. And a very guilty little plate.");
add('evidence','locked-one',
 "Non. One of you was wrong, and the room is locked. An honest slip? Perhaps. Perhaps not.",
 "The door stays shut. And we all know who to thank.",
 "One mistake. How unlucky. Or how convenient.");
add('evidence','locked-many',
 "Several of you were wrong. The room is locked, and I need to sit down.",
 "The door stays shut. That was not one mistake. That was a team effort.");

add('chair','chair',
 "Now. Somebody must sit in my chair. Who has been too quiet?",
 "The chair is empty. Who would you like to see in it?",
 "Let us ask some questions. Point at somebody. It is not rude if I say so.",
 "Who sits next? I have my own ideas, but I am retired.");
add('chair','question',
 "Choose your question well. They will pick which half to answer.",
 "What shall we ask? Remember, they must tell the truth. Just not all of it.",
 "Three questions. You may ask one.");
add('chair','answer',
 "Take your time. Not too much time. We are watching.",
 "Both answers are true. The one you leave out is the interesting one.",
 "Well? The chair is not getting any more comfortable.");
add('chair','answer-match',
 "How interesting. So was the thief.",
 "That matches our thief. Of course, it may match your grandmother too.",
 "Oh dear. That does not help you at all.");
add('chair','answer-clear',
 "Then it was not you. My apologies. You may go back to the biscuits.",
 "That clears you completely. I never doubted it. I doubted it a little.");
add('chair','answer-dodge',
 "I notice what you did not say. We all notice.",
 "A careful answer. A little too careful, perhaps?",
 "And the other thing? No? As you wish. It is on the board.");
add('chair','answer-plain',
 "Noted. It may matter later.",
 "Good. I will write that down in my very small book.",
 "Thank you. You may stand. Slowly.");

add('hunt','hunt',
 "Now, the garden party. Ten treats should be in this picture. Find them, and tell me which one is not there.",
 "Look closely at this picture. One treat is missing, and that is the one we are looking for.");
add('hunt','hunt-close',
 "Only three left. Keep looking. One of them is not there at all.",
 "Three to go. Trust your eyes, not your stomach.");
add('hunt','hunt-one',
 "Then it is certain. We know exactly what was stolen.",
 "Nine found, and one missing. We have our treat.");
add('hunt','hunt-more',
 "Time is up. The stolen treat is one of those you could not find.",
 "Enough. It is one of the treats still on the list. We will have to use our heads.");

add('midnight','midnight',
 "The clock strikes midnight. No more searching. Now, we decide.",
 "Midnight. The searching is over, the pudding is gone, and somebody is about to be very embarrassed.");
add('midnight','accuse',
 "Your first guess. Who took it, what was it, and where was it hidden?",
 "Look at the board. Look at each other. Then vote. Who, what, and where.");
add('midnight','accuse-last',
 "One last guess. Change what must be changed, and keep what is right.",
 "This is your final guess. After this, I go home.");
add('midnight','right-0',"None of it is right. Not one thing. In forty years, I have never seen this.","Nothing. You have nothing. Somebody in this room is trying very hard not to smile.");
add('midnight','right-1',"One of the three is right. I will not say which.","One is correct. Only one. So, who talked you into the other two?");
add('midnight','right-2',"Two of the three are right. So close. Which one is wrong?","Two are correct. The thief is sweating now.");
add('reveal','caught',
 "All three are right. The case is closed. Take off the hat, my friend. It was you.",
 "Who, what, and where. All correct. I may have to come out of retirement.",
 "You have done it. The thief is caught, and I did almost nothing. Parfait.");
add('reveal','escaped',
 "Non. That is not it. The thief has won, and is sitting among you.",
 "I am sorry, mes amis. The thief walks free. Quite slowly. Very full.",
 "Wrong. And look, somebody is already smiling. There is your thief.");
const treats={cookie:"It was the cookie. It is always the cookie.",gummy:"A gummy bear. Taken in the prime of its life.",chocolate:"The chocolate. I understand. I do not forgive, but I understand.",beer:"The beer. At this hour. Honestly.",biscuit:"A biscuit. All of this, for a biscuit.",
 cupcake:"The cupcake. There was icing on the banister.",doughnut:"The doughnut. The hole, we have as evidence.",cheese:"The cheese. In France, this is a very serious crime.",strawberry:"A strawberry. The healthiest crime I have ever solved.",pie:"The pie. The whole pie. I am almost impressed."};
for(const [id,text] of Object.entries(treats))add('reveal','treat-'+id,text);
add('reveal','replay',
 "Now, let us see exactly what our thief got up to.",
 "And this is how it was done.");
add('closing','closing-caught',
 "Good work, detectives. Now, is there any pudding left?",
 "Justice is done. Sleep well. Lock the biscuit tin.");
add('closing','closing-escaped',
 "Until next time. Count your biscuits. Au revoir.",
 "The perfect crime. I shall tell nobody. Bonne nuit.");
add('closing','closing-early',
 "We stop here. The case stays open. So does the biscuit tin.",
 "An early night. Very well. The thief thanks you.");
module.exports={id:'manor',title:'Midnight at Park Manor',presenter:'Inspector Éclair',version:'0.1',lines};
