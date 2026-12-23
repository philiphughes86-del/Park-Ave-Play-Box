'use strict';
// Inspector Éclair, a retired French detective who came for the pudding (Phil, 23 December 2026: "a retired inspector,
// maybe of a French nature"). He is an original character: grand, dry, and rather too interested in the evidence.
// Every line is fixed, so Voice Studio can prepare it once. Names appear on the TV, never in his lines.
// The first text keeps the plain id; the others are -v2, -v3 and take turns between matches and hours.
const lines=[];
const add=(scene,id,...texts)=>texts.forEach((text,i)=>lines.push({id:i?id+'-v'+(i+1):id,slot:1,scene,kind:'fixed',text}));

add('intro','welcome',
 "Bonsoir, and welcome to Midnight at Park Manor. I am Inspector Eclair. I am retired. I came for the pudding.",
 "Good evening, mes amis. Inspector Eclair, retired, at your service. This is Midnight at Park Manor, and I have been here ten minutes, and already there is a crime.",
 "Welcome to Midnight at Park Manor. My name is Inspector Eclair. I have solved ninety-nine cases. I was hoping to stop there.",
 "Good evening. Inspector Eclair, retired detective, keen eater. Welcome to Midnight at Park Manor, where I was promised a quiet night.",
 "Ah, bonsoir. I am Inspector Eclair, and this is Midnight at Park Manor. Please wipe your feet. I may need the footprints.",
 "Welcome, everyone, to Midnight at Park Manor. Inspector Eclair, at your service. I was asleep in the big armchair until somebody screamed about a snack.");
add('intro','crime',
 "Somebody in this house has stolen a treat. One of you. Sitting there. With that face.",
 "A treat has vanished from the table, and I regret to say the thief is still in the room.",
 "One of you is a thief. The rest of you have crumbs on your jumpers, which does not help me at all.",
 "There were ten treats on the table. Now there are nine. I may be retired, but I can still count.",
 "Somebody could not wait for pudding. That somebody is looking at me right now.",
 "A treat is missing, a door was left open, and one of you is breathing very quickly.",
 "The crime is simple. The criminal, I suspect, is simpler. Let us begin.",
 "I turned my back for one minute. One minute. And a treat was gone.");
add('intro','howto-offer',
 "Would you like me to explain how we catch a thief? Host, you may decide.",
 "Shall I explain my method first? It is a very good method. Host, yes or no?",
 "Have you done this before, or shall I explain? Host, the choice is yours.",
 "I can explain the rules. I do it beautifully. Host, shall I?");
add('intro','secrets',
 "Hold the button on your phone to see your secret. Do not gasp. The thief never gasps.",
 "Look at your phones, please, and remember what you wore tonight. One of you will not enjoy what you read.",
 "Peek at your secret, then put on your most innocent face. Mon Dieu. Is that your most innocent face?",
 "Your phone knows what you wore, what you love to eat, and where you were. So, soon, will I.",
 "Read your secret carefully. I will be asking about it later, and I never forget a coat.",
 "Hold the button, read, and let go. If you are the thief, please continue to look bored.",
 "Look at your secret now. Hide the screen. The person beside you is not your friend tonight.");
add('guide','guide-1',"One of you is the thief. They took their own favourite treat, and hid it in the room they were in. Your phone knows, and it will tell only you.");
add('guide','guide-2',"First, vote for what you want to know. The treat, the room, or the clothing. Then pick a room, and everyone solves the same puzzle. One mistake, and the room is locked. And watch your phones. Our thief likes to play tricks.");
add('guide','guide-3',"Four rooms tell us about the treat. Four tell us where it is hidden. Four tell us what the thief wore. And one of the twelve is the hiding place itself.");
add('guide','guide-4',"Then somebody sits in my chair. The first question is easy. Ask them the same thing again, and it becomes awkward. The third time, they must tell the whole truth. Nobody may refuse.");
add('guide','guide-5',"Halfway through, you have thirty seconds to search one very busy picture. Whatever you find was not stolen. At midnight, you have two guesses. Who, what, and where. All three, or the thief walks free.");

add('room','clue-first',
 "Three things we do not know. What was taken, where it is, and what the thief wore. Which shall we chase first?",
 "The treat, the room, or the clothing. Pick one, and I will tell you which doors to knock on.",
 "Every case begins with one good question. So. What do you want to know?",
 "We know nothing at all. It is a wonderful place to start. What shall we find out?",
 "First decision of the night. Do we follow the food, the footsteps, or the fashion?",
 "Before we open any doors, tell me what we are looking for.");
add('room','clue',
 "What is missing from our story? Vote for the thing you most want to know.",
 "Treat, room, or clothing. What would help us most?",
 "Look at the board. Where is the biggest hole? Let us fill it.",
 "Another hour. What do we still not know? A great deal, I think.",
 "Choose what we chase next. And notice who wants to chase something else.",
 "The clock moves, and so must we. What are we looking for now?",
 "My little book has too many empty pages. Which one shall we fill?",
 "Do not all shout at once. What do we need to know?",
 "A good detective follows the evidence. A hungry one follows the crumbs. You decide.",
 "Somebody here would like us to ask the wrong thing. Let us not.",
 "I have a theory. It is a bad one. Bring me something better.",
 "Think of the person you suspect. What would prove it?");
add('room','clue-last',
 "One last thing to find out before midnight. Choose the piece you cannot do without.",
 "The final search. What is the one thing you still need?",
 "After this, there are no more doors to open. What matters most?",
 "Last chance to learn something. I suggest we use it well.");
add('room','for-treat',
 "We follow the food. These rooms can tell us what was taken.",
 "The treat, then. Good. I was thinking about food already.",
 "So, what was stolen? One of these rooms will help.",
 "We go looking for sugar. Or salt. We shall see.",
 "Follow your nose. These are the rooms that smell of something.");
add('room','for-room',
 "We look for the hiding place. These rooms can point the way.",
 "Where did it go? Somebody left a trail in one of these.",
 "The hiding place, then. Somebody carried a treat through this house, and nobody saw.",
 "These rooms will narrow the map. Choose one.",
 "Footsteps, crumbs, a door left open. Pick a room and we shall see.");
add('room','for-clothes',
 "The clothing. These rooms may show us what our thief had on.",
 "A thief always leaves a thread. Which room shall we check?",
 "What was the thief wearing? One of these rooms knows.",
 "Fashion, my favourite clue. Choose a room.",
 "Somebody brushed past a door handle tonight. Let us find out in what.");
add('room','room-first',
 "The house is quiet. Too quiet. Where shall we look first?",
 "Alors. Twelve rooms, and one of them smells of guilt. Where do we begin?",
 "We begin. Choose a room, and watch who argues.",
 "Which door first? They all look innocent. So do you.",
 "I have my torch, my brush, and half a sandwich. Lead the way.",
 "Pick a door. Any door. Then watch who pulls a face.");
add('room','room',
 "Another hour, another room. Where next?",
 "Bon. Who is pushing us away from a room? That is what I would ask.",
 "Choose carefully. Somebody here is hoping you will not.",
 "Where to now? And please, one at a time. I am old.",
 "Which room shall it be? I will bring the torch.",
 "Pick a door, and pick it together, if such a thing is possible.",
 "I see somebody shaking their head. Interesting. Which room?",
 "My knees do not enjoy these stairs. Choose wisely.",
 "Let us not wander about all night. Which door?",
 "Point to a room. Not you. You point too quickly.",
 "One of these rooms could end the whole case. No, I do not know which.",
 "Lead on. I will walk behind, and watch your shoes.");
add('room','room-last',
 "This is our last search. Make it count.",
 "One room left before midnight. No pressure. A great deal of pressure.",
 "The final door. I hope it is a good one.",
 "Last room of the night. My brush is nearly bald.");
add('room','tie',
 "A tie. How very democratic. Vote again, and quickly.",
 "You cannot agree. I am not surprised. Once more, please.",
 "Half say one thing, half say another. This is how wars start. Vote again.",
 "It is a tie. If you cannot decide this time, I will decide for you.",
 "Nobody wins. Try again, and somebody be brave enough to change their mind.",
 "A perfect split. Beautiful, and completely useless. Again, please.");
add('room','lucky',
 "Still tied. Then I close my eyes and point.",
 "You have had two chances. I choose. Do not argue with an old man.",
 "Enough. I have picked for you. You are welcome.",
 "Two votes and no answer. So, I flipped a coin. It was a chocolate coin.");
const rooms={conservatory:["To the conservatory. Mind the plants. They have seen everything.",
  "The conservatory. All that glass, and still nobody saw a thing.",
  "The conservatory it is. If a plant moves, tell me."],kitchen:["To the kitchen. The scene of many crimes, most of them soup.",
  "The kitchen. I volunteer to search the fridge.",
  "Into the kitchen. Count the spoons."],office:["To the office. Touch nothing. Especially the paperwork.",
  "The office. Somebody has been sitting in that chair. It is still spinning.",
  "The office, then. Where good intentions go to be filed."],
 utility:["To the utility room. Where socks go to disappear.",
  "The utility room. The washing machine has seen dreadful things.",
  "To the utility room. Mind the ironing board. It bites."],lounge:["To the lounge. Look under the cushions. Always the cushions.",
  "The lounge. Somebody has lost the remote again. That is a separate case.",
  "To the lounge. The sofa is hiding something. The sofa is always hiding something."],garage:["To the garage. It is cold, it is dark, and it is full of things you promised to fix.",
  "The garage. Bring a coat. Not that coat. That coat is evidence.",
  "To the garage. Do not touch the car. I said do not touch the car."],
 bed1:["To bedroom one. Knock first. We are not animals.",
  "Bedroom one. Try not to wake the pillows.",
  "Bedroom one, please. And no bouncing."],bed2:["To bedroom two. Somebody has made the bed. Suspicious.",
  "Bedroom two. Check the wardrobe. Slowly.",
  "To bedroom two. I hope nobody left their socks out. I have been hurt before."],bed3:["To bedroom three. Check behind the curtains.",
  "Bedroom three. Something in here is ticking. I hope it is a clock.",
  "To bedroom three. Tread softly. The floor tells tales."],bed4:["To bedroom four. Under the bed, if you please.",
  "Bedroom four. The last door on the left, or possibly the right.",
  "To bedroom four. If there is a monster, ask it for an alibi."],
 bathroom:["To the bathroom. One at a time, please.",
  "The bathroom. The duck knows more than it is saying.",
  "To the bathroom. Whoever used the last of the soap, we will speak later."],nursery:["To the nursery. Quietly. Teddy is a witness.",
  "The nursery. Tiptoe. If you wake the baby, you are all guilty.",
  "To the nursery. The rocking horse is still moving."]};
for(const [id,texts] of Object.entries(rooms))add('room','go-'+id,...texts);

add('puzzle','puzzle',
 "The room is locked with a little puzzle. Everybody must solve it. Everybody.",
 "Phones ready. One mistake, and this door stays shut.",
 "Work quickly, work carefully, and do not look at your neighbour. Well. Look a little.",
 "A puzzle, mes amis. Try as often as you like, until the time runs out.",
 "Here is your puzzle. It is the same for everyone, so no excuses.",
 "Everybody must get this right. I will be watching the slow ones.",
 "The door has a clever lock. Are you cleverer? Let us find out.",
 "Concentrate, please. One wrong answer costs us the room.",
 "It is a harder lock than it looks. Take a breath, then begin.",
 "Somebody may get this wrong on purpose. Do not let it be a surprise.",
 "Fingers ready. The thief must solve it too, of course. If they want to.");
add('puzzle','last-one',
 "We are waiting for one person. I say nothing. I only look.",
 "Everybody has finished. Almost everybody.",
 "One of you is still working. Or pretending to.",
 "One left. Take your time. No, do not take your time.",
 "We are one short. I can hear somebody sweating.",
 "Only one of you to go. The door is waiting. So is my supper.",
 "Nearly there. One of you is having a long night.");
add('puzzle','trick',
 "What is this? Somebody is playing tricks with your phones.",
 "Do not panic. It is only the thief, having a little fun.",
 "Ha. A trick. Look around. Who is not surprised?",
 "Sabotage! How rude. How very well done. Keep going.",
 "Your phones have gone strange. Mine is always like this. Carry on.",
 "Somebody is misbehaving. Stay calm, it will pass.",
 "Now that is just childish. Keep going, all of you.",
 "The thief does not want this door open. Interesting.",
 "Mischief! Somebody is trying very hard not to laugh.",
 "Hold steady. The trick will wear off. The guilt will not.");
add('evidence','dusted',
 "Everyone was right. The door is open. My brush, please.",
 "Magnifique. All correct. Let us dust.",
 "Well done, all of you. Even the thief. Now, what do we have here?",
 "Every one of you was right. I am moved. Pass me the brush.",
 "The lock clicks. In we go. Do not touch anything.",
 "Bravo. The door is open, and there is something on the floor.",
 "All correct. I did not expect that. Let us have a look.",
 "Perfect. Stand back, and let an old man crawl about on the carpet.",
 "The door swings open. What is this?");
add('evidence','item-boots',"Bootprints. Muddy ones. The thief wore boots.",
 "Mud on the rug. The thief wore boots, and did not use the mat.",
 "One, two, one, two. Big heavy steps. The thief wore boots.");
add('evidence','item-hat',"A hat was here. You can see the dent in the lampshade. The thief wore a hat.",
 "A hat box, open and empty. The thief wore a hat.",
 "Something knocked the light on the way past. Something tall. The thief wore a hat.");
add('evidence','item-scarf',"Woolly threads, caught on the door. The thief wore a scarf.",
 "A loose bit of wool, still warm. The thief wore a scarf.",
 "Something long was dragged through the jam. The thief wore a scarf.");
add('evidence','item-gloves',"No fingerprints at all. Which means gloves. The thief wore gloves.",
 "Not one fingerprint. A careful thief. A thief who wore gloves.",
 "A clean handle in a house like this? The thief wore gloves.");
add('evidence','item-glasses',"A smudged lens. The thief wore glasses, and still did not see me coming.",
 "Somebody breathed on a lens and wiped it on the curtain. The thief wore glasses.",
 "A tiny screw, from a pair of spectacles. The thief wore glasses.");
add('evidence','item-coat',"A button, from a coat. The thief wore a coat. Indoors. Who does this?",
 "Something heavy brushed past these coats and took one down. The thief wore a coat.",
 "Big pockets leave big crumbs. The thief wore a coat.");
add('evidence','item-tie',"A silk thread. The thief wore a tie. A thief with standards.",
 "There is gravy here, in a long thin line. The thief wore a tie.",
 "Something was shut in this drawer and pulled out again. The thief wore a tie.");
add('evidence','crumbs',
 "Crumbs! A trail of them. That rules out most of the house.",
 "Aha. The crumbs lead away from here. Look at the map.",
 "A trail of crumbs. The thief is not a tidy eater.",
 "Follow the crumbs. No, do not eat the crumbs.",
 "More crumbs. That leaves very few places to look.",
 "A little trail, and it does not lead far. Look at the map.");
add('evidence','type-sweet',
 "Sugar on the carpet. It was something sweet that was stolen.",
 "My finger is sticky. Our thief has a sweet tooth.",
 "I taste icing. Do not ask how. The missing treat is sweet.");
add('evidence','type-savoury',
 "Salt. Definitely salt. The missing treat is savoury.",
 "No sugar here at all. Our thief prefers something savoury.",
 "A salty little fingerprint. The stolen treat was savoury.");
add('evidence','wrappers',
 "A torn wrapper. That crosses off nearly everything. Look at the board.",
 "Aha. A bit of packet. Very few treats could have come from this.",
 "A shopping list, with one thing circled. We are getting warm.");
add('evidence','floor-0',
 "Footsteps, and they stop at the bottom of the stairs. It was hidden downstairs.",
 "Dust on every stair, and nobody has stepped in it. The treat is downstairs.",
 "The stairs creak, and nobody heard a creak. It never left the ground floor.");
add('evidence','floor-1',
 "A crumb on the third stair. It went up. The treat is upstairs.",
 "Somebody took these stairs two at a time. It was hidden upstairs.",
 "A sticky hand on the banister, going up. The treat is upstairs.");
add('evidence','found-here',
 "Aha! This is the hiding place. The treat was here. We know where.",
 "Here it is. The hiding place. And a very guilty little plate.",
 "Stop. Nobody move. This is the hiding place. We have found it.",
 "Behind here, of course. The hiding place. I should have looked here first.");
add('evidence','locked-one',
 "Non. One of you was wrong, and the room is locked. An honest slip? Perhaps. Perhaps not.",
 "The door stays shut. And we all know who to thank.",
 "One mistake. How unlucky. Or how convenient.",
 "Click. Locked. One of you has cost us a room.",
 "So close. All but one. I am writing down a name.",
 "One wrong answer, and the clue is gone for good. Who benefits? I only ask.",
 "Non. The lock says no. Somebody has some explaining to do.");
add('evidence','locked-many',
 "Several of you were wrong. The room is locked, and I need to sit down.",
 "The door stays shut. That was not one mistake. That was a team effort.",
 "More than one mistake. Either there are many thieves, or many of you are tired.",
 "The lock has beaten you. I will not say it was easy. It was a little easy.");

add('chair','chair',
 "Now. Somebody must sit in my chair. Who has been too quiet?",
 "The chair is empty. Who would you like to see in it?",
 "Let us ask some questions. Point at somebody. It is not rude if I say so.",
 "Who sits next? I have my own ideas, but I am retired.",
 "My chair is warm, and it is waiting. Who shall we ask?",
 "Who has not looked me in the eye? Put them in the chair.",
 "Somebody new, or somebody again? If you ask twice, the questions get harder.",
 "Bring me a suspect. A nice nervous one.",
 "It is a comfortable chair. For about ten seconds. Who is next?",
 "Choose who sits. The ones who laugh loudest are often the ones to watch.",
 "Take your time. Argue. I learn more from the arguing.",
 "Who sits? I will fetch the bright lamp.");
add('chair','question',"What shall we ask about? The treat, the room, or the clothes?",
 "A new face in my chair. We start gently. What shall we ask about?",
 "Sit down. Relax. Not that much. What does everyone want to know?",
 "Welcome to the chair. The first question is always the friendly one.",
 "Make yourself comfortable. What are we asking about?",
 "Let us begin with something simple. Choose a subject.");
add('chair','question-again',
 "You again. Then we can ask something more difficult.",
 "Back in the chair. The easy questions are finished, if you follow the same line.",
 "We have met before, I think. Shall we go a little deeper?",
 "Ah. My favourite guest. Push harder, or try something new?",
 "Still warm from last time. What do we ask now?",
 "Careful with this one. Ask about the same thing again, and they must give us more.");
add('chair','target-treat',
 "Which treat are we asking about? Watch their eyes when you choose.",
 "Name a treat. Any treat still on our list.",
 "Pick the treat you most suspect.");
add('chair','target-room',
 "Which room are we asking about? Choose one still on the map.",
 "Name a room, and let us see if they flinch.",
 "Pick a room. Somebody was in it.");
add('chair','target-clothes',
 "Which item shall we ask about? The board may give you an idea.",
 "Hat, coat, gloves. Choose one, and we shall see.",
 "Pick something they might have worn.");
add('chair','ask-treat-1',
 "A simple one. Sweet, or savoury?",
 "When the plate comes round, do you reach for sweet or savoury?",
 "Tell us about your taste. Sweet things, or savoury?");
add('chair','ask-treat-2',
 "And when did you last eat one of those? Think carefully.",
 "You have a crumb, just there. When did you last eat one?",
 "A simple question with a very awkward answer. When did you last have one?");
add('chair','ask-treat-3',
 "No more games. Your favourite treat, please. The real one.",
 "Of every treat on the table, which do you love the most? The whole truth.",
 "This is the question I have been saving. What is your favourite?");
add('chair','ask-room-1',
 "When it happened, were you upstairs, or downstairs?",
 "Up the stairs, or down? You must remember that much.",
 "Let us begin with the stairs. Which side of them were you on?");
add('chair','ask-room-2',
 "And when were you last in that room? Take care.",
 "Somebody saw a shadow in there. When were you last inside?",
 "Did you pass through there tonight? When, exactly?");
add('chair','ask-room-3',
 "Enough. When the treat vanished, exactly which room were you in?",
 "One room. One answer. Where were you?",
 "Look at me, not at them. Which room were you standing in?");
add('chair','ask-clothes-1',
 "Were you wearing that tonight? Yes, or no?",
 "A quick one. Did you have that on?",
 "Let us talk about your outfit. Was that part of it?");
add('chair','ask-clothes-2',
 "Two items this time. Which of them did you wear?",
 "I will add one of my own. Were you wearing these?",
 "Twice the question, and nowhere to hide. Well?");
add('chair','ask-clothes-3',
 "Turn out the wardrobe. Everything you wore, please.",
 "From your head to your toes. What were you wearing? All of it.",
 "No more bits and pieces. Show us the whole outfit.");
add('chair','answer-match',
 "How interesting. So was the thief.",
 "That matches our thief. Of course, it may match your grandmother too.",
 "Oh dear. That does not help you at all.",
 "That fits our thief perfectly. I am sure it is a coincidence. I am not sure at all.",
 "Hm. You and the thief have something in common.",
 "I have underlined that. Twice.",
 "A match. Everyone is looking at you now. I would look away too.",
 "Well, well. That is exactly what I hoped you would not say.",
 "It fits. It does not prove it. But it fits.");
add('chair','answer-clear',
 "Then it was not you. My apologies. You may go back to the biscuits.",
 "That clears you completely. I never doubted it. I doubted it a little.",
 "Then you are innocent. How disappointing. How lovely, I mean.",
 "It cannot have been you. You may stop shaking.",
 "Off the list you go. Now, help me watch the others.",
 "A clean answer. You are in the clear, my friend.",
 "So, not you. That makes the rest of you look worse.");
add('chair','answer-plain',
 "Noted. It may matter later.",
 "Good. I will write that down in my very small book.",
 "Thank you. You may stand. Slowly.",
 "I do not know what that means yet. But I will.",
 "Interesting. Or not. We will see.",
 "Hold on to that, everyone. We may need it.",
 "One more piece. It does not fit anywhere yet.",
 "Thank you. That was either very helpful, or not at all.",
 "Into the book it goes. Next to the shopping list.");

add('chair','answer-shifty',
 "As recently as that? Goodness me.",
 "I see. And you were not going to mention it?",
 "That is not proof. But it is not nothing.",
 "Everyone heard that. Carry on. Dig a little deeper.",
 "It could be innocent. So could the cat. It was never the cat.",
 "That answer came with a lot of blinking.");
add('chair','answer-truth',
 "The whole truth, at last. Keep it on the board. It will matter.",
 "So that is the truth. We cannot use it yet. But we will.",
 "Honest, complete, and a little bit boring. Thank you.");
add('hunt','hunt',
 "Now, the garden party. Ten treats should be in this picture. Find them, and tell me which one is not there.",
 "Look closely at this picture. One treat is missing, and that is the one we are looking for.",
 "Thirty seconds, ten treats, one missing. Find every treat you can.",
 "Eyes open, everyone. Each treat you find is one that was not stolen.",
 "The garden party. What a mess. Find the treats, quickly.",
 "Half a minute. Tap every treat you see. Go.");
add('hunt','hunt-close',
 "Only three left. Keep looking. One of them is not there at all.",
 "Three to go. Trust your eyes, not your stomach.",
 "Nearly. Two more, and we have our answer.",
 "Do not blink now. You are so close.");
add('hunt','hunt-one',
 "Then it is certain. We know exactly what was stolen.",
 "Nine found, and one missing. We have our treat.",
 "There it is. Or rather, there it is not. We know what was taken.",
 "Only one treat unaccounted for. That is our stolen property.");
add('hunt','hunt-more',
 "Time is up. The stolen treat is one of those you could not find.",
 "Enough. It is one of the treats still on the list. We will have to use our heads.",
 "Not quite all of them. The rest stay under suspicion.",
 "Time. You found some. The others may be innocent, or they may be eaten.");

add('midnight','midnight',
 "The clock strikes midnight. No more searching. Now, we decide.",
 "Midnight. The searching is over, the pudding is gone, and somebody is about to be very embarrassed.",
 "Twelve chimes. Put down your brushes. It is time to point fingers.",
 "The last bell. One of you is hoping we get this wrong.",
 "Midnight at last. I should be in bed. So should the thief, in a cell.");
add('midnight','accuse',
 "Your first guess. Who took it, what was it, and where was it hidden?",
 "Look at the board. Look at each other. Then vote. Who, what, and where.",
 "Take a good look at the board. Then name the thief, the treat, and the room.",
 "Three answers, please. Who, what, and where. You have one more guess after this, so be brave.",
 "Make your accusation. And if it is you, do try to look shocked.");
add('midnight','accuse-last',
 "One last guess. Change what must be changed, and keep what is right.",
 "This is your final guess. After this, I go home.",
 "Your first guess is there on the screen. What will you change?",
 "Last chance. One wrong word, and the thief goes home with a full stomach.",
 "Think about what was right last time. Then think again.");
add('midnight','right-0',"None of it is right. Not one thing. In forty years, I have never seen this.","Nothing. You have nothing. Somebody in this room is trying very hard not to smile.",
 "Zero. A perfect zero. It is almost impressive.",
 "None. We begin again, with only one guess left. Wonderful.");
add('midnight','right-1',"One of the three is right. I will not say which.","One is correct. Only one. So, who talked you into the other two?",
 "One right. It is a start. It is also very nearly the end.",
 "You have one of the three. Guard it, if you can work out which it is.");
add('midnight','right-2',"Two of the three are right. So close. Which one is wrong?","Two are correct. The thief is sweating now.",
 "Two out of three. One small change, and we have them.",
 "So nearly. Somebody has stopped smiling.");
add('reveal','caught',
 "All three are right. The case is closed. Take off the hat, my friend. It was you.",
 "Who, what, and where. All correct. I may have to come out of retirement.",
 "You have done it. The thief is caught, and I did almost nothing. Parfait.",
 "Correct in every detail. Hand over the treat. What is left of it.",
 "The case is solved. I will take the credit in my memoirs, naturally.",
 "That is our thief. Somebody fetch the tiny handcuffs.",
 "All three. Tonight, I am proud of you. Tomorrow, I will deny it.");
add('reveal','escaped',
 "Non. That is not it. The thief has won, and is sitting among you.",
 "I am sorry, mes amis. The thief walks free. Quite slowly. Very full.",
 "Wrong. And look, somebody is already smiling. There is your thief.",
 "No. The thief goes free, and takes the last clean napkin.",
 "Wrong, I am afraid. A clever thief. Or a very lucky one.",
 "The thief has beaten us all. Even me. Mostly you.",
 "Not this time. Our thief has been laughing since supper.");
const treats={cookie:"It was the cookie. It is always the cookie.",gummy:"A gummy bear. Taken in the prime of its life.",chocolate:"The chocolate. I understand. I do not forgive, but I understand.",cracker:"A cracker. All of this, for one dry cracker.",pretzel:"The pretzel. A twisted crime, from a twisted mind.",popcorn:"The popcorn. I thought I heard something pop.",
 cupcake:"The cupcake. There was icing on the banister.",doughnut:"The doughnut. The hole, we have as evidence.",cheese:"The cheese. In France, this is a very serious crime.",pie:"The pork pie. The whole pork pie. I am almost impressed."};
for(const [id,text] of Object.entries(treats))add('reveal','treat-'+id,text);
add('reveal','replay',
 "Now, let us see exactly what our thief got up to.",
 "And this is how it was done.",
 "Let us go back over the evening. Slowly. And enjoy their face.",
 "Now I will explain everything. This is my favourite part.",
 "Here is what was happening while you were all arguing.");
add('closing','closing-caught',
 "Good work, detectives. Now, is there any pudding left?",
 "Justice is done. Sleep well. Lock the biscuit tin.",
 "Case one hundred, closed. Now I really am retired.",
 "Well done, everyone. Except one of you. You know who you are.",
 "That is that. Would somebody pass the biscuits? The ones we have left.");
add('closing','closing-escaped',
 "Until next time. Count your biscuits. Au revoir.",
 "The perfect crime. I shall tell nobody. Bonne nuit.",
 "I will leave my card on the table. If anybody confesses, call me after breakfast.",
 "A good thief, a good night, and no pudding. Au revoir.",
 "Do not be sad. You suspected everyone. That is almost the same as being right.");
add('closing','closing-early',
 "We stop here. The case stays open. So does the biscuit tin.",
 "An early night. Very well. The thief thanks you.",
 "We leave it there. I was just about to solve it, of course.",
 "Good night, then. The thief sleeps well tonight.");
module.exports={id:'manor',title:'Midnight at Park Manor',presenter:'Inspector Éclair',version:'0.2',lines};
