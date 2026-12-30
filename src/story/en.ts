/**
 * Every word in the game. lv.ts and ru.ts say the same in Latvian and Russian; a new
 * language is one more copy of this file, with the keys kept, added to the list in lang.ts.
 * {you} {f1} {f2} {best} {left} are filled in while playing. {f1.g} asks for a grammatical
 * case, which `decline` in each language makes. [Q] [F] [C] become the key, or the name
 * of the button on a touch screen.
 */
export type Line = readonly [who: string, text: string];
export interface Choice { id: string; text: string; then?: readonly Line[] }
export interface Talk { lines: readonly Line[]; choices?: readonly Choice[] }

export const decline = (name: string, _case: string) => name;

export const PEOPLE: Record<string, string> = { you: '{you}', f1: '{f1}', f2: '{f2}', arch: 'Vēra, archaeologist', care: 'Caretaker', att: 'Museum attendant', rest: 'Restorer', voice: 'A child’s voice', anna: 'Anna’s letter', '': '' };

export const CHAPTERS = [
  { title: 'The Trench', sub: 'Cēsis, August 1984. Five days of summer left.' },
  { title: 'The Lantern', sub: 'The next evening' },
  { title: 'The Tower Without a Stair', sub: 'Three days left. Grey sky, no wind.' },
  { title: 'The Count’s Papers', sub: 'Two days left. Rain.' },
  { title: 'The Dog', sub: 'The last night' },
  { title: 'Out Through the Hill', sub: '1 September, before sunrise' },
  { title: 'Thirty-Six Years', sub: 'Cēsis, autumn 2020' },
];

/** One goal per step: what the notebook says, a stronger hint, and what gets written down afterwards. */
export const GOALS: Record<string, { goal: string; hint: string; log: string }> = {
  meet: { goal: 'Find {f1} and {f2} on the sports pitch.', hint: 'They are on the worn grass in the middle of the big field, south of the castle.', log: '{f1} and {f2} were already at the pitch. {f2} had brought sticks.' },
  duel: { goal: 'Fight {f2} for the castle.', hint: 'Talk to {f2}. Watch which way the stick goes, then block the same way.', log: 'Fought {f2} for the castle. When we fight, I can nearly see the banners.' },
  dig: { goal: 'See what the archaeologists have found.', hint: 'The trench is on the slope of the moat, between the bridge and the round South Tower.', log: 'Vēra showed us a silver spoon. C v S, 1770. It had been in the ground longer than anyone’s grandmother.' },
  token: { goal: 'Something is shining at the edge of the trench.', hint: 'Look at the heap of loose earth on the castle side of the trench.', log: 'Found a lead token with a dog scratched on it. I should have handed it in. I didn’t.' },
  window: { goal: 'Go up Riekstu kalns with the others and look back at the castle.', hint: 'Riekstu kalns is the round hill in the park, west of the castle. Go round by the north or down past the ruined tower, climb to the top, then look at the West Tower.', log: 'Two red lights in the West Tower window. They moved. They looked back.' },
  plan: { goal: 'Meet {f1} and {f2} at the bridge.', hint: 'They are at the field end of the wooden bridge.', log: 'We are going up the West Tower. {f1} says a torch is no good, it has to be a real flame.' },
  lantern: { goal: 'Borrow a lantern from the caretaker’s shed.', hint: 'The shed is east of the South Tower. The caretaker walks round it. Crouch, stay behind things, and go in when the lamp is turned away.', log: 'Borrowed the lantern. We will bring it back. Probably.' },
  shield: { goal: 'In the courtyard, look at the castle with knights’ eyes.', hint: 'Hold [Q] in the courtyard and look at the painted shields on the pillars by the south side. One of them has a dog.', log: 'If you look with knights’ eyes there are pillars all round the courtyard, with shields. One has a dog. The same dog.' },
  star: { goal: 'Search the place where the dog shield hung.', hint: 'Let go of [Q]. At the foot of where that pillar stood there is a stone with a scratched dog.', log: 'Behind the stone: a wooden star, with some gold still on it, and a hole for a nail.' },
  climb: { goal: 'Climb the West Tower to the Master’s Chamber.', hint: 'The door is in the gate passage, on the left as you come in over the bridge. Take the spiral stair up two turns.', log: 'It is properly dark in there. {f2} went quiet after the first turn.' },
  sky: { goal: 'What did this ceiling look like?', hint: 'Hold [Q] and look straight up. One star is missing.', log: 'The ceiling was a night sky, blue with gold stars. One star is missing. We are holding it.' },
  pin: { goal: 'Find the bare iron pin where the star is missing.', hint: 'Let go of [Q] and look up at the knot of ribs near the north wall, on the stair side.', log: 'The pin is bent. It points at the north wall, at a little dark hole.' },
  channel: { goal: 'Look into the hole in the north wall.', hint: 'It is high in the north wall, near the corner by the stairs.', log: 'The hole goes up through the wall, on a slant. It comes out somewhere on the stair above.' },
  listen: { goal: 'Go up the stair and listen at the other end of the hole.', hint: 'Go about three turns up from the chamber and find the hole in the stair wall. Cover the lantern with [F] before you listen.', log: 'I heard {f1} talking below. And then I heard someone else.' },
  stone: { goal: 'Nine steps down from the hole.', hint: 'Count nine steps down from the hole, then try the stone in the wall.', log: 'Nine steps down there was a loose stone. Behind it, half a drawing: a round tower with a stair inside.' },
  eyes: { goal: 'Go back down.', hint: 'Take the stair all the way down to the ground floor.', log: 'It was at the bottom of the stairs. Two red eyes. It didn’t bark.' },
  run: { goal: 'Get out of the tower!', hint: 'Out through the ground floor room and the tunnel to the gate passage.', log: 'We ran. None of us will say who ran first.' },
  south: { goal: 'Meet the others at the South Tower.', hint: 'They are by its little door, on the east side, near the shed. Mind the caretaker.', log: 'The drawing is the South Tower. It shows a stair. The South Tower has no stair.' },
  tally: { goal: 'Look in the prison under the floor.', hint: 'Go in and use the hatch in the middle of the floor.', log: 'Somebody counted days on the prison wall. Lower down, somebody small drew a dog.' },
  rubble: { goal: 'Find a way into the wall.', hint: 'There is a low opening in the room on the ground floor. Crouch ([C]), crawl in, and clear the stones.', log: 'There are passages inside the walls. You have to be twelve to fit.' },
  hollow: { goal: 'The passage ends too soon. Knock on the wall.', hint: 'Try each part of the end wall. One of them sounds different.', log: 'One part of the wall sounded like a drum. It was only thin plaster and small stones.' },
  shieldstone: { goal: 'Climb the stair nobody knows about.', hint: 'Go up. Look at the wall with the lantern lit.', log: 'A shield cut in the stone. W K V A. And words in Latin: If God is for us, who can be against us.' },
  letter: { goal: 'Go up to the top room.', hint: 'Keep climbing. Look on the floor by the far wall.', log: 'Anna’s ribbon and Anna’s letter. She was here. She lived.' },
  yard: { goal: 'Meet the others outside the museum.', hint: 'They are in the yard behind the New Castle, on the side away from the field.', log: '{f1}’s idea: the counts had everything drawn. If there is a plan of the old cellars, it is in the museum.' },
  portrait: { goal: 'Get past the attendant and look for the count.', hint: 'The count’s portrait is in the room to the left as you go in. Keep a wall or a case between you and the attendant.', log: 'Count Carl von Sievers looks as if he has just been told a joke. His desk is upstairs in the round tower.' },
  desk: { goal: 'Open the count’s desk in the tower study.', hint: 'Go through the right-hand room to the round tower and up the stair. The lock takes a year. You have seen his initials with a year already, on the spoon.', log: '1770. The same as on the spoon.' },
  match: { goal: 'Match our drawing to the count’s plan.', hint: 'Turn the drawing until its thick walls lie on top of the plan’s thick walls.', log: 'The two drawings fit. There was a stove under the west hall, and behind the stove a door.' },
  away: { goal: 'Get out of the museum.', hint: 'Go back down and out by the front door.', log: 'Walked out past the front desk with my heart going like a drum.' },
  night: { goal: 'Meet the others in the courtyard.', hint: 'They are in the courtyard, close to the west side.', log: 'Last night of the holidays. Everyone said they weren’t scared.' },
  stove: { goal: 'Find where the stove stood, in the west cellars.', hint: 'Go down into the dug-out cellars on the west side of the courtyard and hold [Q]. Look for the arch.', log: 'With knights’ eyes the stove is there, and the arch behind it.' },
  stones: { goal: 'Clear the stones from the arch.', hint: 'Let go of [Q]. The loose stones are in the west wall of the cellar.', log: 'There is cold air coming from behind the stones. The others will keep watch. I am the only one who fits.' },
  hound: { goal: 'Follow the passage.', hint: 'Keep going down. The room you want is the third one, on the right.', log: 'The passage is real. All of it was real.' },
  calm: { goal: 'Do not run.', hint: 'Put back anything you took. Cover the lantern with [F], go close, and hold out the token.', log: 'It smelled the token for a long time. Then it lay down.' },
  chest: { goal: 'Open the chest.', hint: 'Look at the lid. It wants something of yours.', log: 'I left {left}. It seemed right.' },
  out: { goal: 'Follow the dog.', hint: 'It is going along the passage, away from the way you came in.', log: 'It walked in front all the way, and waited at the corners.' },
  hill: { goal: 'The dog has gone up the hill.', hint: 'Climb to the top of Riekstu kalns.', log: 'The sun came up, and it was a very old dog, and then it was just the morning.' },
  friends: { goal: 'Find {f1} and {f2}.', hint: 'They are at the foot of the hill, on the castle side.', log: 'They had been looking for me all night. {f2} hit me and then hugged me.' },
  back: { goal: 'Take the lantern back to the caretaker.', hint: 'The caretaker is at the shed, east of the South Tower.', log: 'The caretaker knew. Has known since 1977.' },
  tell: { goal: 'Vēra is at the trench. Decide what to say.', hint: 'Go to the trench on the moat slope and talk to Vēra.', log: 'I decided. School starts in two hours.' },
  news: { goal: 'They say something has been discovered in the South Tower.', hint: 'Go to the South Tower. The restorer is by the door on the east side.', log: 'Thirty-six years, and they have only just found it.' },
  again: { goal: 'See the stone again.', hint: 'Go in through the passage in the wall, which has been cleared, and up the stair.', log: 'It is lower on the wall than I remember.' },
  last: { goal: 'Go out into the air.', hint: 'Go back down, out of the tower, and look towards the trench.', log: '' },
};

export const TALK: Record<string, Talk> = {
  meet: { lines: [
    ['f2', '{you}! You’re late. The Livonian Order has already invaded.'],
    ['f1', 'You can’t invade your own castle, {f2}. The Order lived here.'],
    ['f2', 'Then I’m Ivan the Terrible and I’m invading it. Get a stick.'],
    ['f1', 'Five days until school. I would like it written down that we spent one of them on this.'],
  ] },
  duelStart: { lines: [['f2', 'Three hits wins. Loser carries the sticks home.']], choices: [{ id: 'fight', text: 'On guard!' }, { id: 'skip', text: 'You win, Ivan. (Skip the fight)' }] },
  duelWon: { lines: [['f2', 'I slipped.'], ['f1', 'You surrendered. I heard it. Come on, they’ve found something in the moat, I saw them all bending over.']] },
  duelLost: { lines: [['f2', 'Bow to your Tsar!'], ['f1', 'The Tsar can carry his own stick. Come on, they’ve found something in the moat, I saw them all bending over.']] },
  dig: { lines: [
    ['arch', 'Careful of the string, please. The string is the most important thing here.'],
    ['f2', 'Is it gold?'],
    ['arch', 'It’s a teaspoon.'],
    ['arch', 'But look. Silver. And on the back: C, v, S, and a year. 1770. One of the von Sievers counts, we think. They owned all this once.'],
    ['f1', 'So somebody dropped it?'],
    ['arch', 'Somebody dropped it, and somebody was scolded for it, and two hundred years later you three come along. That’s most of archaeology.'],
    ['you', 'What about 1577?'],
    ['arch', 'Ah. You know about that.'],
    ['arch', 'The Tsar’s army was at the walls for five days. There were about three hundred people inside, a lot of them women and children. They thought that being captured would be worse than dying. So they went into the west hall together, and they used the gunpowder.'],
    ['arch', 'We found some of them ten years ago. I was there. We don’t play in that part. All right?'],
    ['f2', 'All right.'],
    ['f1', 'Did everybody die?'],
    ['arch', 'No. A man who wrote it down at the time says: all except those who were hiding elsewhere in the castle. That’s all he says. I’ve always wanted to ask him who.'],
  ] },
  token: { lines: [
    ['', 'A grey disc, heavy for its size. Lead. Somebody has scratched a dog on it, sitting up very straight.'],
    ['f2', 'What is it?'],
    ['you', 'Nothing. A bottle top.'],
    ['f1', 'That’s not a bottle top. {you}, you have to give that to her.'],
    ['you', 'I will. Tomorrow.'],
    ['f1', 'You know what the dog is, don’t you? There’s an iron chest under the castle, full of gold and silver, and a black dog sits on it with eyes like fire. My grandmother told me. One man went down. He came out through the hill in the park with a silver candlestick, and he never said another word as long as he lived.'],
    ['f2', 'Because there’s no such thing as an iron chest.'],
    ['f1', 'Come up Riekstu kalns, then. You can see the whole castle from there. If there’s no such thing, you won’t mind looking.'],
  ] },
  window: { lines: [
    ['f2', 'There. See? Nothing. A tower. Some jackdaws.'],
    ['f1', '…{f2}.'],
    ['f2', 'It’s somebody with a cigarette.'],
    ['f1', 'Two cigarettes? Next to each other?'],
    ['', 'The two red lights go out. Then, one after the other, they come back on, a little closer to the window.'],
    ['f2', 'I have to be home by ten.'],
  ] },
  plan: { lines: [
    ['f1', 'I asked my grandmother. She says it doesn’t hurt people who aren’t greedy.'],
    ['f2', 'How does it know?'],
    ['f1', 'She says it asks. She didn’t say how.'],
    ['you', 'We go up the West Tower and look. That’s all. Just look.'],
    ['f1', 'Not with a torch. It has to be a real flame. The caretaker has a lantern in the shed.'],
    ['f2', 'The caretaker also has a stick, and it’s bigger than mine.'],
  ] },
  lantern: { lines: [['', 'An old stable lantern, half a candle in it, on a nail by the door. It smells of paraffin and mice.'], ['f1', 'Borrowing. This is borrowing.'], ['you', 'Now the courtyard. If there’s a dog, there’s something about a dog.']] },
  shield: { lines: [['you', 'There were pillars. All the way round, with a walk on top. And shields… {f1}, one of them has a dog on it.'], ['f1', 'Which one? Where was it standing?']] },
  star: { lines: [['', 'The stone comes away like a drawer. Inside is a wooden star as big as your hand. There is still some gold in the grain.'], ['f2', 'Treasure!'], ['f1', 'It’s wood.'], ['f2', 'Treasure made of wood!'], ['f1', 'It has a nail hole. It came off something. Off a ceiling, maybe. The Master had a ceiling like the sky.']] },
  climb: { lines: [['f2', 'It’s just a room.'], ['f1', 'It’s the Master’s room. He ran half the Baltic from here. Look up.']] },
  sky: { lines: [['you', 'It was blue. Dark blue, with gold stars on all the crossings. Except one. There’s one missing.'], ['f1', 'Our one. Where?']] },
  pin: { lines: [['', 'A bare iron pin, bent hard over to one side. It didn’t fall like that. Somebody bent it, to point.'], ['f2', 'At the wall?'], ['f1', 'At that hole.']] },
  channel: { lines: [['', 'A square dark hole, as wide as your arm. Air comes out of it. It runs upwards, slanting, into the thickness of the wall.'], ['f1', 'It goes to the stairs! Somebody could stand up there and hear everything the Master said.'], ['f2', 'A spy hole.'], ['f1', 'You go up and find the other end. We’ll stay here and say something.'], ['f2', 'Why do we have to stay here?'], ['f1', 'Because you said it was just a room.']] },
  listenLit: { lines: [['', 'The flame hisses and spits right beside your ear. You can’t hear anything over it.']] },
  listen: { lines: [
    ['', 'You put your ear to the stone. It is cold, and it hums a little, like a shell.'],
    ['f2', '…and if it’s a dog, it’s only a dog. My uncle has a dog…'],
    ['f1', 'Shh. Can {you} hear us?'],
    ['', 'Then, much closer than either of them:'],
    ['voice', 'One. Two. Three. Four.'],
    ['voice', 'Five. Six. Seven. Eight.'],
    ['voice', 'Nine down from the hole. That’s where I put it. Don’t tell.'],
    ['', 'It is nobody you know.'],
  ] },
  stoneNo: { lines: [['', 'Solid. It doesn’t move at all.']] },
  stone: { lines: [['', 'The stone rocks under your hand. Behind it, rolled up small, is half a sheet of something thicker than paper.'], ['', 'A round tower, cut open like a cake. There is a stair inside it, going round and round. At the very top somebody has drawn a girl. Next to the girl, sitting up very straight, is a dog.'], ['f2', '{you}? {you}, can we come up now? Something is walking about down here.']] },
  eyes: { lines: [['', 'At the bottom of the stair, below the last step, the dark has two red eyes in it.'], ['', 'It doesn’t bark. It doesn’t come any closer. It looks at your pocket, where the token is.'], ['f2', 'RUN!']] },
  run: { lines: [['f2', 'I wasn’t running. I was fetching help.'], ['f1', 'It could have caught us. It’s a dog. We’re children. It didn’t even try.'], ['care', 'Who’s there? Who’s got my lantern?'], ['f2', 'Now we’re running.']] },
  south: { lines: [
    ['f1', 'It’s this tower. Look, the two bands of arches. Your drawing is the South Tower.'],
    ['f2', 'But there’s no stair in it. Everybody knows that. One room, and the prison underneath. You can see the upper floors from outside, and nobody’s ever been up.'],
    ['f1', 'So either the drawing is wrong or everybody is.'],
    ['f2', 'I’ll stand guard. Somebody has to. I’m not being cowardly, I’m being a guard.'],
  ] },
  tally: { lines: [['', 'A round stone pit. Four paces across, no window. It is the quietest place you have ever been.'], ['', 'There are scratches on the wall, in fives. Days. You stop counting at forty.'], ['', 'And lower down, at the height a small child could reach: a dog. Beside it, an arrow pointing up and to the side, into the wall.']] },
  rubble1: { lines: [['f1', 'It goes on! It’s inside the wall. Can you shift them?']] },
  rubble: { lines: [['f1', 'I’ll hold the hatch open and listen for the caretaker. Go on, {you}. You’re thinner than I am.']] },
  hollowNo: { lines: [['', 'Knock, knock. Solid stone, right the way through.']] },
  hollow: { lines: [['', 'Knock, knock. It booms.'], ['', 'You push with both feet. The whole patch of wall sags, sighs, and slides away into the dark. Beyond it is a step. And above it, another.']] },
  shieldstone: { lines: [['', 'A shield, cut into the stone by somebody who took their time. Four letters: W K V A.'], ['', 'Under it: SI DEUS PRO NOBIS QUIS CONTRA NOS.'], ['', 'You put a page of the notebook over it and rub with the side of the pencil until it comes up out of the paper, white on grey.'], ['you', 'Nobody has seen this. Nobody has stood here. Not for hundreds of years.']] },
  annaEyes: { lines: [['', 'For a moment the room has a blanket in it, and a jug, and a girl with her knees drawn up, and her hand on the neck of a very large dog. She is holding a finger to her lips.']] },
  letter: { lines: [
    ['', 'A ribbon that was once red, tied round a folded sheet. Old German. {f1} reads it later, slowly, with a dictionary and her grandmother’s help. It says:'],
    ['anna', 'We put our best things in the chest so that the soldiers should not have them. My horse, and Klaus’s spoon, and Dorte’s ribbon’s sister, and the three coins.'],
    ['anna', 'It is under the west hall, behind the door by the great stove. I told Nero to stay with it until we come back. He is a good dog. He stays.'],
    ['anna', 'Then they all went to the west hall and I was up here because I was being punished for the star.'],
    ['anna', 'I heard it. I will not write about it.'],
    ['anna', 'I am going now with the miller’s people, to the river. I called him and called him. He will not leave it. Nobody has told him he may.'],
    ['anna', 'If you find this, please tell him.'],
  ] },
  letterAfter: { lines: [['f2', 'So it isn’t a treasure.'], ['f1', 'It’s a dog that was told to stay.'], ['you', 'Four hundred years.'], ['f1', 'Nobody knows where the stove was. The west hall’s just holes in the ground. But the counts had the whole castle drawn, before they made the park. It’ll be in the museum.']] },
  yard: { lines: [['f1', 'There’s one attendant, and three rooms. The count had a study in the round tower. That’s where papers would be.'], ['f2', 'Children only with a grown-up. It says so on the door.'], ['you', 'So we don’t get seen.'], ['f2', 'If it goes wrong, come back and tell me, and I’ll go in and ask about the toilets. For a very long time.']] },
  distract: { lines: [['f2', 'You want me to do the toilets?']], choices: [{ id: 'yes', text: 'Do the toilets.', then: [['f2', 'This is what Ivan the Terrible has come to.']] }, { id: 'no', text: 'Not yet.' }] },
  spoon: { lines: [['', 'The spoon from the trench, already in a case, on a square of green cloth. The card says: Silver, C v S, 1770. Found this week.'], ['', 'It has been polished. You liked it better muddy.']] },
  portrait: { lines: [['', 'Count Carl Eberhard von Sievers. The card says: Major. Bought Cēsis Castle in 1777. His writing desk may be seen in the tower study, by appointment. The lock is original, and is opened with a year.'], ['you', 'Not 1777. That’s when he got the castle. What year does a person put on his own spoons?']] },
  deskNo: { lines: [['', 'The lock clicks, thinks about it, and stays shut.']] },
  desk: { lines: [['', 'Four small brass wheels go round. The middle drawer lets go with a sigh.'], ['', 'Bills. Seeds. A letter about a cow. And underneath, folded in eight: THE OLD CASTLE, WITH ITS CELLARS, AS FOUND.']] },
  match: { lines: [['you', 'It fits. Anna drew the other half without knowing it. That’s the west hall. That’s the stove. And there’s a door behind it, going down.'], ['', 'You copy it into the notebook, and put the count’s plan back exactly as it was, cow and all.']] },
  away: { lines: [['f2', 'I know everything about the toilets now. They were put in in 1961.'], ['f1', 'Did you find it?'], ['you', 'Tomorrow night. It has to be tomorrow. After that it’s school.']] },
  night: { lines: [
    ['f1', 'Nobody has to do this.'],
    ['f2', 'I know. I’m here anyway. I’d like that remembered.'],
    ['f1', 'It’s that part of the castle, {you}. Where they all… Vēra said we don’t play there.'],
    ['you', 'We’re not playing. She asked us to tell him.'],
  ] },
  stove: { lines: [['you', 'There. The stove, as big as a cow shed. And an arch behind it, in the west wall, with a door.'], ['f1', 'There’s only a heap of stones there now.']] },
  stones: { lines: [['', 'The last stone rolls away. The hole breathes out, cold, and the candle leans over.'], ['f2', 'I don’t fit. I tried. I honestly tried.'], ['f1', 'We’ll be here. We’re not going anywhere. Shout, and we’ll… shout back.']] },
  candle: { lines: [['', 'A ledge with a thick coat of dust on it. In the dust, a clean round mark, the size of a candlestick.'], ['you', 'So he did take it. And he never said a word.']] },
  serpent: { lines: [['', 'A carved stone from some doorway: a snake with the head of a duck. It looks embarrassed about it.'], ['you', '{f1}’s grandmother’s other story. The serpent with the duck’s head. It’s a carving. It was always just a carving.']] },
  gold: { lines: [['', 'Real gold. Coins, spilled across the floor like corn. One would never be missed.']], choices: [{ id: 'take', text: 'Take one.', then: [['', 'The growl starts so low that you feel it in your feet first.']] }, { id: 'leave', text: 'Leave them.' }] },
  goldBack: { lines: [['', 'You put the coin back exactly where it was. The growl goes down, and down, and stops.']] },
  hound: { lines: [['', 'It is sitting on the chest. It is the biggest dog you have ever seen, and it is blacker than the dark behind it.'], ['', 'It has been sitting up very straight for four hundred and seven years.']] },
  calmLit: { lines: [['', 'The dog flinches from the flame, and shows you every one of its teeth. The light is too bright for it.']] },
  calmGold: { lines: [['', 'It isn’t looking at the token. It is looking at the pocket with the gold in it.']] },
  calm: { lines: [
    ['', 'You hold out the token, flat on your hand, the way you would with a horse. Your hand isn’t shaking very much.'],
    ['', 'Warm breath. It smells the lead for a long time. The scratched dog. The place where a small thumb used to rub it.'],
    ['you', 'Nero.'],
    ['', 'One ear moves.'],
    ['you', 'Anna got out. She was all right. She called you.'],
    ['you', 'She says you can go now.'],
    ['', 'The dog lets out a breath as if it had been holding it. It climbs down off the chest, stiffly, back legs last. It lies down, and puts its head on its paws.'],
  ] },
  chest: { lines: [['', 'There is no keyhole. There are words cut into the lid, in a child’s letters, and by now you can guess them: ONE THING IN, THEN LOOK.'], ['', 'It wants something of yours. Something you would mind losing.']], choices: [
    { id: 'best', text: 'Leave {best}, the best thing you ever found.' }, { id: 'token', text: 'Leave the token with the dog on it.' }, { id: 'star', text: 'Leave the gold star.' }, { id: 'coins', text: 'Leave the whole matchbox of coins.' }] },
  chestOpen: { lines: [
    ['', 'You set it on the lid. Something inside goes click, like a tongue.'],
    ['', 'A wooden horse with three legs. A spoon with a K on it. Half a red ribbon. Three small coins, the kind you would get for running an errand.'],
    ['', 'No gold. It was never gold. These were the best things they had.'],
    ['', 'You look at every one of them. You don’t take anything. You put yours in with them, and close the lid.'],
    ['', 'The dog gets up. It walks past you to the way out, and looks back over its shoulder.'],
  ] },
  exit: { lines: [['', 'Roots, and then leaves, and then a grey light that isn’t a candle. You push, and the hill lets you go.']] },
  hill: { lines: [['', 'It is sitting at the very top, looking east. It isn’t sitting up straight any more.'], ['', 'The first edge of the sun comes over the town, over St John’s, over the walls. The dog’s eyes aren’t red at all. They are brown.'], ['', 'It leans on you, once, the way big dogs do, so that you have to take a step.'], ['', 'Then there is only the grass, pressed flat, getting up again slowly.']] },
  friends: { lines: [
    ['f2', 'You went in on that side! That side! We’ve been shouting down a hole for FIVE HOURS!'],
    ['f1', 'Did you tell him?'],
    ['you', 'I told him.'],
    ['f1', 'And?'],
    ['you', 'He went.'],
    ['f2', '…Was there gold?'],
    ['you', 'There was a horse with three legs.'],
    ['', 'Nobody says anything for a bit. It is a good kind of nothing.'],
  ] },
  back: { lines: [
    ['care', 'So. My lantern has come home by itself, has it? With three children attached.'],
    ['you', 'We borrowed it. We’re sorry.'],
    ['care', 'You’ve got clay to the knees, and there’s no clay like that above the ground.'],
    ['care', 'Seven years ago, in the autumn, it was four hundred years to the night. I was in here. And I heard them. Music, first. People talking. Somebody shifting furniture, like before a party. No screaming, nothing like that. It was… friendly.'],
    ['care', 'And then a dog, going round and round outside, whining to be let in. I got up to open the door. There was nothing there. I’ve left it off the latch every night since.'],
    ['f1', 'You can shut it now.'],
    ['care', '…Can I?'],
    ['care', 'Well. Well, then. Off you go. You’ll be late for school.'],
  ] },
  tell: { lines: [['arch', 'You’re up early. Is it something about the dig, or something about why there are leaves in {you}’s hair?'], ['', 'The token, the stair, the shield in the stone. She would want to know. She has wanted to know all her life.']], choices: [
    { id: 'all', text: 'Tell her everything.', then: [['', 'You tell her everything. The stair, the letter, the dog. She doesn’t laugh. She writes down two words, and then stops writing and just listens.'], ['arch', 'I can’t put a dog in the report. And if I put in the stair, they’ll send men with drills.'], ['arch', 'Let’s say it will keep. It’s good at keeping. Somebody will come along who does it properly.'], ['arch', 'So that’s who was hiding. Anna. Thank you.']] },
    { id: 'some', text: 'Tell her only that somebody lived.', then: [['you', 'The ones who were hiding. One of them was called Anna. She got out, to the river, with the miller’s people.'], ['arch', 'How can you possibly know that?'], ['you', 'I can’t tell you yet.'], ['arch', '…Yet is all right. In this job, yet is very good.']] },
    { id: 'none', text: 'Say nothing.', then: [['you', 'I just wanted to say good luck. With the string.'], ['arch', 'Thank you. It’s good string.'], ['', 'It isn’t a lie. It’s only a thing that three people know, and now it always will be.']] }] },
  tellEnd: { lines: [['f2', 'Race you. Last one to school is Ivan the Terrible.'], ['f1', 'Same time next summer?'], ['you', 'Same time next summer.']] },
  news: { lines: [
    ['rest', 'Mind the cable. Are you here for the inscription? You and half the newspapers.'],
    ['rest', 'There’s a spiral stair in there that nobody has been able to reach for centuries. We cleared the passage, and there it was. A shield, some initials, a line of Latin. Nobody had any idea.'],
    ['you', 'Nobody?'],
    ['rest', 'Well, that’s the odd thing. There’s pencil dust in the letters. As if somebody had once taken a rubbing.'],
    ['rest', 'Go on up, if you like. You look as if you’ve come a long way.'],
  ] },
  again: { lines: [['', 'W K V A. If God is for us, who can be against us.'], ['', 'You used to have to reach up to touch it.'], ['', 'Low down, beside the step, where nobody has looked because you would have to be about twelve, there are four more marks. You remember the nail. You remember {f2} holding the candle and complaining.'], ['', 'Three initials. And a dog, sitting up very straight.']] },
  last: { lines: [['', 'There is a dog by the old trench. Black, big, rather old. No collar. It is lying in the sun as if it had nowhere it needed to be.'], ['', 'It lifts its head and looks at you. Brown eyes. Its tail hits the grass, once, twice.'], ['', 'Somebody has left something on the stone beside it. You know what it is before you bend down. It is {left}.'], ['you', 'Good dog.']] },
  caught: { lines: [['care', 'Out! Out, out, out! This is a monument, not a playground!'], ['', 'You are marched to the gate by one ear. It takes a while to get back.']] },
  caughtAtt: { lines: [['att', 'And where is your grown-up? No? Then the museum is closed to you, young person.'], ['', 'You are shown to the door. The rain has not improved.']] },
  scared: { lines: [['', 'You don’t remember deciding to run. You are outside, in the air, with your hands on your knees. Everything you found is still in your pocket.']] },
};

/** Things friends say if you talk to them during a step. */
export const CHAT: Record<string, readonly Line[]> = {
  1: [['f2', 'If we find gold, I’m buying a motorbike.'], ['f1', 'They say in 1971 a digger went straight through a pot of silver. Nearly a thousand coins. My grandmother says they never found all of it.'], ['f2', 'Hold [Q] and squint. It works better if you squint.']],
  2: [['f1', 'Stay near the light and it isn’t so bad.'], ['f2', 'I’m not holding your sleeve. I’m checking the cloth.'], ['f1', 'There was a boy in the twenties who said he saw a serpent down there, with the head of a duck. He came out in St John’s church in the middle of the sermon.']],
  3: [['f2', 'All quiet. Nothing to report. Please hurry up.'], ['f1', 'If she drew the stair, she’d been on the stair.']],
  4: [['f1', 'Count’s desk. Count’s plan. In and out.'], ['f2', 'I’m ready. Toilets. Just say the word.']],
  5: [['f1', 'I told my mother I was at {f2}’s.'], ['f2', 'I told my mother I was at {f1}’s.']],
  6: [['f2', 'I’m going to fall asleep in mathematics.'], ['f1', 'Nero. It’s a good name for a dog.']],
};

export const PROMPT: Record<string, string> = {
  talk: 'Talk', token: 'Pick it up', lantern: 'Take the lantern', star: 'Pull the stone', pin: 'Look at the iron pin', channel: 'Look into the hole', listen: 'Listen', stone: 'Try this stone',
  hatchDown: 'Climb down into the prison', hatchUp: 'Climb out', tally: 'Look at the scratches', rubble: 'Clear the stones', knock: 'Knock', shieldstone: 'Look at the carving', letter: 'Pick up the ribbon',
  spoon: 'Look in the case', portrait: 'Look at the portrait', desk: 'Open the desk', stones: 'Clear the stones', enter: 'Squeeze through the gap', candle: 'Look at the ledge', serpent: 'Look at the carving',
  gold: 'Look at the gold', goldBack: 'Put the coin back', calm: 'Hold out the token', chest: 'Look at the chest', exit: 'Push through the roots', find: 'Pick up', again: 'Touch the stone', dog: 'Sit down beside the dog', caveShut: 'Look into the cave',
};
export const THOUGHT: Record<string, string> = {
  dark: 'Too dark. The lantern would help. ([F])', noLantern: 'It’s black as a boot down there. Not without a light.', courage: 'You are getting scared. Get to the light, or to your friends.', edge: 'Home is that way. Not yet.',
  crouch: 'It’s very low. Crouch first. ([C])', caveShut: 'Roots and an iron grating. Cold air comes out. It smells of clay.', seen: 'They’ve seen something!', chapter3: 'Drawing in your pocket, clay on your knees.', gold: 'Your pocket feels very heavy.', saved: 'Saved', keep: 'The museum is shut for you today. Try again, more quietly.',
};

/** Finds for the matchbox: name and the note you write beside it. */
export const FINDS: Record<string, readonly [string, string]> = {
  schilling: ['Riga schilling', 'Thin as a leaf. You could blow it away.'], ferding: ['Silver ferding', 'Older than the explosion. {f1} says don’t clean it.'], kopek: ['Three kopeks, 1961', 'For the lemonade machine. Finders keepers.'],
  button: ['Soldier’s button', 'Brass. Some soldier went home with his coat open.'], shard: ['Green glazed shard', 'A bit of a stove, Vēra says. With a bit of a face on it.'], ore: ['Swedish öre', 'Big as a biscuit. Bad for pockets.'],
  bead: ['Blue glass bead', 'Somebody looked for this for a long time.'], ball: ['Musket ball', 'Window lead, melted down. {f1} told me. She knows everything.'], nail: ['Hand-made nail', 'Square. Every one different.'],
  key: ['Tiny key', 'Too small for a door. A diary, maybe.'], marble: ['Clay marble', 'So they played here too.'], solidus: ['Polish solidus', 'A king with a worn-off nose.'],
  bone: ['Bone die', 'Always lands on two. Somebody cheated.'], thimble: ['Thimble', 'Fits my little finger.'], pfennig: ['Pfennig', 'From the war before the last one.'], horseshoe: ['Pony shoe', 'Lucky. It doesn’t fit in the matchbox.'],
  buckle: ['Belt buckle', 'It says W. Strick? Or just scratches.'], whistle: ['Bone whistle', 'It still works. Don’t blow it at night.'], tile: ['Roof tile with a paw print', 'A dog walked on it while it was wet. A big dog.'], seal: ['Lump of red wax', 'Half a lion.'],
};

export const UI = {
  title: 'The Black Dog of Cēsis', tag: 'Cēsis Castle, August 1984. You are twelve, and the castle is yours until dark.',
  begin: 'New game', resume: 'Continue', free: 'Walk freely', settings: 'Settings', credits: 'Credits', back: 'Back', start: 'Begin',
  you: 'Your name', f1: 'Your friend who knows every legend', f2: 'Your friend who is brave in daylight', best: 'The best thing you ever found as a child', bestDefault: 'a green glass marble', youDefault: 'Robin', f1Default: 'Ilze', f2Default: 'Andris', nobody: 'You',
  overwrite: 'This replaces your saved game.',
  matchbox: 'Matchbox', now: 'Now', nothing: 'Nothing yet.', hintAsk: 'I’m stuck, give me a hint',
  duel: 'Block the way the stick comes: A left, W above, D right', duelSkip: 'X to skip the fight', lock: 'W and S turn the wheel, A and D change wheel, E opens', match: 'A and D turn our drawing. E when it fits.', closeKey: 'X to step away', fits: 'Not yet. The thick walls don’t meet.',
  tabs: ['Diary', 'Map', 'Sketches', 'Matchbox'], bookKeys: '1 to 4 turn the page, H for a hint, Tab closes', mapKeys: 'Tab closes', pin: 'What do you remember about this spot?', pinPlace: 'The wall was lower here, and we climbed over it', pinIt: 'Pin it', cancel: 'Cancel', copy: 'Copy my pinned memories', copied: 'Copied', outside: 'outside',
  keys: [['W S, ↑ ↓', 'Walk forward and back'], ['A D, ← →', 'Turn left and right'], ['Z X', 'Step sideways'], ['T G', 'Look up and down'], ['Mouse', 'Look anywhere'], ['E', 'Talk, take, use'], ['Q (hold)', 'Knights’ eyes: see it as it was'], ['F', 'Lantern: light or cover'], ['C', 'Crouch'], ['Shift, Space', 'Run, jump'], ['Tab', 'Notebook, map and hints'], ['N', 'Pin a real memory to this spot'], ['Esc', 'Pause']],
  freeKeys: 'V fly (E up, Z down) · 1 to 9, 0 jump to a place · Tab map · N pin a memory · Esc menu', freeNote: 'Walk the whole castle with nothing locked and nobody chasing you. Pin a memory anywhere with N.', pause: 'Paused', goOn: 'Go on', toTitle: 'Back to the title', nothingFound: 'Empty. It smells of matches.', loading: 'Building the castle…',
  set: { lang: 'Language', text: 'Text size', small: 'Small', medium: 'Medium', large: 'Large', volume: 'Sound', music: 'Music', captions: 'Describe important sounds in words', calm: 'Reduce head movement', bright: 'Brighter darkness', skip: 'Always skip stick fights', speed: 'Turning and mouse speed', quality: 'Sharper picture (needs a faster computer)', strafe: 'A and D step sideways instead of turning' },
  endStats: 'You found {n} of {m} small things.', again: 'Every ending leaves something different on the stone.',
  next: 'E', end: 'The end', thanks: 'For everyone who ever looked for treasure there, and went home with muddy knees.',
  touch: {
    walk: 'Slide your thumb here to walk', look: 'Drag here to look around',
    home: 'For the whole screen: tap Share, then Add to Home Screen, and start the game from there.',
    eyes: 'Eyes', lamp: 'Lamp', crouch: 'Crouch', jump: 'Jump', up: 'Up', down: 'Down', fly: 'Fly', book: 'Notebook', pause: 'Pause', close: 'Close', skip: 'Skip', leave: 'Step away', open: 'Open', fits: 'It fits', pin: 'Pin a memory here',
    duel: 'Tap the side the stick comes from: left, top or right', lock: 'Tap above or below a number to turn its wheel', match: 'Drag to turn our drawing until it fits',
    keys: [['Left thumb', 'Walk. Push further to run'], ['Right thumb', 'Look around'], ['Tap', 'Talk, take, use what is in front of you'], ['Eyes', 'Knights’ eyes: hold, or tap to keep them open'], ['Lamp', 'Lantern: light or cover'], ['Notebook', 'Your goal, map and hints']],
    free: 'Walk the whole castle with nothing locked and nobody chasing you. The pause menu can take you to a place, or pin a memory where you stand.',
  },
  north: 'N', metres: 'm',
};
/** Shown for people who play without sound. */
export const CAPTIONS: Record<string, string> = { howl: 'A dog howls, a long way down', growl: 'A deep growl', breath: 'Something large breathes', whine: 'A dog whines', boom: 'The wall booms like a drum', train: 'A train, far away', bell: 'The bell of St John’s' };
export const CREDITS = [
  'The castle, the 1577 siege, the 1984 spoon, the listening hole and the inscription found in 2020 are real. So are the legend of the black dog and the tale of the serpent with a duck’s head. Anna, Nero, the letter, the star, the passage and everyone you meet are invented.',
  'About three hundred people died in the castle in September 1577. This story is told with respect for them.',
  'Layout measured from the site plan by CesisCastle, Wikimedia Commons, CC BY-SA 4.0. Hill, pond, church and town © OpenStreetMap contributors, ODbL.',
  'History: Wikipedia (English and Latvian), medievalheritage.eu, ambermarks.com, Cēsīm 810, and the Cēsis Castle papers of Z. Apala and I. Dirveiks.',
  'Stone, ground, wood, cloth and skies: scans and photographs from Poly Haven, CC0. Trees grown with ez-tree by Daniel Greenheck, MIT licence.',
  'Ilze’s and Andris’s walk and run: recordings of a real person from the 100STYLE dataset by Ian Mason, Sebastian Starke and Taku Komura, CC BY 4.0 (zenodo.org/records/8127870), averaged and fitted to them. The way they stand, glance and blink: Humanoit, © 2026 Avetis Zakharyan and Humanoit contributors, MIT licence.',
  'People made with Humanoit. The Black Dog of Cēsis uses Unreal® Engine. Unreal® is a trademark or registered trademark of Epic Games, Inc. in the United States of America and elsewhere. Unreal® Engine, Copyright 1998 – 2026, Epic Games, Inc. All rights reserved.',
];
/** What was left in the chest, if not your best thing. */
export const LEFT: Record<string, string> = { token: 'the lead token with the dog', star: 'the gold star', coins: 'a matchbox of old coins' };
/** Notebook sketches, by the step that earns them. */
export const SKETCH: Record<string, string> = { token: 'The token. Lead, very heavy.', sky: 'The Master’s ceiling. One star is missing.', stone: 'Half a drawing, from behind the ninth stone.', eyes: 'What was at the bottom of the stairs.', shieldstone: 'Rubbing. South Tower, on the stair nobody knows about.', match: 'The count’s plan, copied. The stove, and a door behind it.', chest: 'It has three legs. It was the best thing she had.' };
/** What the cards under the museum’s pictures say: the picture, who made it and when, and a word about it. The painters are invented. */
export const LABELS: Record<string, [string, string, string]> = {
  count: ['Count Carl Eberhard von Sievers', 'J. G. Wendler, 1779. Oil on canvas', 'Major. Bought Cēsis Castle in 1777.'],
  young: ['The Count as a Young Man', 'Unknown painter, undated. Oil on canvas', 'With a hunting rifle, and a dog whose name nobody wrote down.'],
  hound: ['The Black Dog', 'Unknown painter. Oil on canvas', 'Written on the back: “He comes when he likes.”'],
  s1: ['The Count’s Steward', 'J. G. Wendler, 1781. Oil on canvas', 'He kept the accounts of the estate and wrote down every candle.'],
  s2: ['Lady in Blue Satin', 'Unknown painter, about 1840. Oil on canvas', 'Her name is lost. The pearls were borrowed for the sitting.'],
  s3: ['A Country Pastor', 'H. Treyberg, 1768. Oil on canvas', 'He collected the old tales about the castle and its black dog.'],
  s4: ['The Housekeeper of the New Castle', 'M. Ozolkalne, 1852. Oil on canvas', 'For forty years she carried all the keys but one.'],
  castle: ['The Old Castle at Sunset', 'H. Treyberg, 1793. Oil on canvas', 'The painter gave the towers new roofs. In truth they had none.'],
  winter: ['Winter by the Castle', 'P. Sudmalis, 1868. Oil on canvas', 'Townspeople crossing the ice with a sledge.'],
  winter2: ['Winter by the Castle', 'Colour print after P. Sudmalis, 1901', 'The painting itself hangs in the green room.'],
  still: ['Bread, Lemon and Candle', 'Unknown painter, 18th century. Oil on canvas', 'The candle has only just gone out.'],
  sea: ['Ships off Riga', 'A. Lindvart, 1825. Oil on canvas', 'Merchant ships waiting for the wind.'],
  sea2: ['Ships off Riga', 'Copy by a pupil of A. Lindvart, about 1830', 'The first one hangs across the room. Can you tell them apart?'],
  mill: ['Windmill at Dusk', 'M. Ozolkalne, 1860. Oil on canvas', 'The miller is still awake.'],
  wood: ['Stag by a Forest Stream', 'P. Sudmalis, 1874. Oil on canvas', 'Painted in the woods along the Gauja.'],
  river: ['Raftsmen on the Gauja', 'P. Sudmalis, 1871. Oil on canvas', 'Behind them, the red sandstone cliffs.'],
  plan: ['Wenden, castle and town', 'In the manner of about 1575. Engraving, coloured by hand', 'Wenden is the old German name of Cēsis.'],
  livonia: ['Map of Livonia', 'In the manner of about 1575. Engraving, coloured by hand', 'Look for Wenden: that is Cēsis.'],
};
/** Places, as shown on the map, in the corner of the screen and on the free-walk buttons. The code uses the English names. */
export const PLACE = {
  'East gate': 'East gate', Bridge: 'Bridge', Courtyard: 'Courtyard', 'Great hall': 'Great hall', 'Under the North Tower': 'Under the North Tower', 'Riekstu kalns': 'Riekstu kalns', 'Ruined west tower': 'Ruined west tower', 'New Castle yard': 'New Castle yard', Moat: 'Moat', 'Master’s Chamber': 'Master’s Chamber', 'Great hall, east wing': 'Great hall, east wing', Chapel: 'Chapel', 'South wing': 'South wing', 'West wing cellars': 'West wing cellars', 'Gate passage': 'Gate passage', 'South bailey': 'South bailey', 'Castle park': 'Castle park', 'West Tower': 'West Tower', 'South Tower': 'South Tower', 'North Tower': 'North Tower', 'Ruined tower': 'Ruined tower', 'Lademacher Tower': 'Lademacher Tower', 'New Castle': 'New Castle', 'New Castle, museum': 'New Castle, museum', 'West Tower, cellar': 'West Tower, cellar', 'West Tower, ground floor': 'West Tower, ground floor', 'West Tower, Master’s Chamber': 'West Tower, Master’s Chamber', 'West Tower, stair': 'West Tower, stair', 'West Tower, third floor': 'West Tower, third floor', 'West Tower, attic': 'West Tower, attic', 'South Tower, prison': 'South Tower, prison', 'South Tower, top room': 'South Tower, top room',
};
export type PlaceName = keyof typeof PLACE;
