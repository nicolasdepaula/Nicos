// Downtown Exorcist · js/game/story-act1.js
// The end of act 1 (chapter 4, once the ranks have been explained): the stitched-up people who turn up one a day. It plugs itself
// into the free days through NEXT (core.js). The script it follows is ACT1-FINALE.md; what's really going on is in LORE.md.
// Its rule: until it's solved, nothing on screen may say what they are, or call one by its real name.
// Still being written: it stops at the right answer.
'use strict';

// S.fin: null until it starts. n: how many have turned up (1 to 21), day: the day the last one did, seen: {n: 1} the ones you've been to,
// told: the last one the morning told you about, clues: what his near misses have reminded him of (keys of ARC_CLUES), prep: the morning he gets ready (arcPrep()),
// open: one a day from here on (arcDay()), guess: the day of the last answer, wrong: what you've said so far, by, called: who's rung, and for which one,
// solved: how many there were when you got it
const ARC_WAIT = 3; // days after the ranks: two free days, and then the first of them
const ARC_LAST = 21, ARC_FREE = 5; // the last one, which is the end of everything; and the first of the ones with a day like all the others: arcDay()
const arcOn = () => !!(S && S.fin && S.fin.open && !S.fin.solved);
const arcPower = () => 1 + 0.08 * Math.max(0, ((S.fin && (S.fin.solved || S.fin.n)) || ARC_FREE) - ARC_FREE); // how strong he is by now: his health and his blows
const arcNow = () => ARC[S.fin.n];
const byDay = (l) => l[S.day.n % l.length]; // in turn, so that two days running are never the same
// a line only if they're with you
const w = (who, mood, text) => (partyNow().includes(who) ? [[who, mood, text]] : []);

// ---- the twenty-one. real: its true name (only once it's solved). name: what you call it until then. where, art, spot: the place, its picture,
// and where it goes on the map (an index in MAP_SPOTS). note: what you write down. lead: how the morning tells you. look: the visit.
// miss: the morning after, if you didn't go. fight: the idea for its fight, for the ones that have no picture yet
const ARC = {
  1: { real: 'the Magician', name: 'The Showman', art: 'market_crowd', where: 'The street fair, downtown',
    note: 'A man in a red coat and hat at a folding table, doing tricks with a cup, a knife, a stick and a coin. One arm up, one arm down. He owed Purrsec forty dollars.',
    fight: 'He uses something every turn: cups heal, knives cut, coins shield, sticks hit hard. It\'s the table you have to beat: when it\'s empty, so is he.' },
  2: { real: 'the High Priestess', name: 'The lady in the library', art: 'stacks', where: 'The library',
    note: 'A woman in pale blue, in a chair between two pillars, one black and one white. Her face was Irene\'s, a friend of Blanche\'s who died five years ago. She counted her stitches under her breath, and they closed.',
    fight: 'At a quarter of her health she counts her stitches, and heals completely. Finish her first, or make her lose count.' },
  3: { real: 'the Empress', name: 'The woman in the park', art: 'park_crowd', where: 'Central Raincourt Park',
    note: 'A very tall woman on a bench, in a dress covered in roses, with people kneeling all around her, waiting to be told what to do. She wouldn\'t leave. Mr. Grenkov carried her out, and she dropped at the gate.',
    fight: 'Mr. Grenkov dealt with this one by himself.' },
  4: { real: 'the Emperor', name: 'The Patriarch', art: 'townhall', where: 'The Town Hall',
    note: 'A huge old man in armour, waiting in the rain behind the pillars of the Town Hall, with an axe as tall as you are. He never said a word. The strongest of them so far. If Sayu hadn\'t been there...',
    fight: 'He hits very hard, and that\'s all he does.' },
  // from the fifth on, one a day (arcDay()). scene: where the fight is, always somewhere with nobody in it. dark: it's night by the time you get there.
  // next: the news, the morning after. clue: what he notices once it's over. fight: its one trick, until its pictures are in
  5: { real: 'the Hierophant', name: 'The Vicar', foe: 'vicar', art: 'mausoleum', scene: 'mausoleum', where: 'The old chapel, behind the cemetery',
    note: 'A priest in black and red in front of an altar nobody uses, with a golden staff as tall as he is. Two men were kneeling in front of him, listening.',
    lead: 'The bell in the old chapel has been ringing since six. It isn\'t Sunday, and nobody is pulling the rope.',
    look: () => [
      ['narr', '', `Nobody's prayed in here for eighty years. It's cold, and the bell is so loud that the dust is jumping.`],
      ['narr', '', `There's a priest in front of the altar, in black, with a red stole down to his knees. He's got a golden staff, with a cross on the end of it as big as a dinner plate. He knocks it on the floor, once, and the bell stops.`],
      ['narr', '', `Two men are kneeling in front of him, nodding. One's a bus driver. He's still got his badge on.`],
      ['hero', 'stern', `Come on, up you get. You'll miss your shift.`],
      ['narr', '', `They don't even turn round. "Shh," says the bus driver. "He's explaining."`],
      ...w('john', 'stern', `That is not a priest.`), ...w('isabella', 'stern', `He has a congregation. We will take them outside first.`), ...w('sayu', 'smile', `I'll get the bus driver! You get the scary one!`), ...w('winnie', 'calm', `He hasn't said a word. What's he explaining?`),
      ['narr', '', `You get the two of them out of the door by their collars. When you turn round, he's coming down the aisle.`]],
    next: () => [['narr', '', `The radio: "...and two men were led out of a disused chapel last night, after eighteen hours on their knees. One of them has asked to go back."`]],
    clue: 'The red stole is somebody\'s curtain, cut to size. The staff\'s made of taps and bed knobs, painted gold. Nobody dressed him up as a priest from any church. They dressed him up as a priest from a PICTURE.' },
  6: { real: 'the Lovers', name: 'The Pair', foe: 'pair', art: 'lantern', scene: 'lantern', where: 'Lantern Row, Old Town',
    note: 'A man and a woman hand in hand, stitched together at the fingers. Between the two of them they had one pair of red wings: his on one side, hers on the other.',
    lead: 'A couple have been standing in the middle of Lantern Row since dawn. They won\'t move, and they won\'t let go.',
    look: () => [
      ['narr', '', `They're under the lamp, a few doors down from the green one, holding hands. When you get close, you see why they don't let go. Small, neat stitches, all the way round.`],
      ['narr', '', `They've got wings. One each: a big red one on his left, a big red one on her right. If you half close your eyes, it looks like somebody's standing behind them with their arms open.`],
      ['hero', 'stern', `Are you two all right?`],
      ['narr', '', `They look at each other. They seem to be deciding. Then they look at you, and they both look sorry.`],
      ...w('kaz', 'calm', `Mm. I don't think they wanted to come.`), ...w('winnie', 'calm', `Oh, that's horrible. That's really horrible. I don't have a joke.`), ...w('grenkov', 'stern', `This is my street. Somebody did this in my street.`), ...w('sayu', 'stern', `...I don't like this one.`)],
    next: () => [['blaphone', 'calm', `The two from Lantern Row are still at my office, sweetheart. I had to push the beds together. I didn't have the heart not to.`]],
    clue: 'One wing each. It isn\'t two angels. It\'s ONE, shared out between two people. There was supposed to be an angel standing over them, and somebody couldn\'t find one, so they made do.' },
  7: { real: 'the Chariot', name: 'The Racer', foe: 'racer', art: 'avenue', scene: 'avenue', where: 'The avenue, downtown',
    note: 'A young woman in leather and goggles, leaning on a big motorbike in the middle of an empty avenue. She looked as if she\'d already won.',
    lead: 'The police are asking people to stay off the avenue. They won\'t say why. They sound embarrassed.',
    look: () => [
      ['narr', '', `No cars, no buses, no people. Only black lines on the road, round and round, and a smell of rubber.`],
      ['narr', '', `She's leaning on a motorbike the size of a horse, arms folded, goggles pushed up in her hair. The headlight's on. It's looking at you. So is she.`],
      ['hero', 'stern', `They say you've gone up and down here four hundred times since this morning.`],
      ['narr', '', `She shrugs. She pats the seat, the way you'd pat a dog. The engine starts by itself.`],
      ...w('winnie', 'shout', `I want one! No, I don't! Yes, I DO!`), ...w('isabella', 'calm', `Do not stand in front of it. When you hear it roar, cover yourself.`), ...w('sayu', 'happy', `Race you! ...No? Fine! Kicking it is!`), ...w('grenkov', 'stern', `She is not wearing a helmet.`)],
    next: () => [['narr', '', `The radio: "...no explanation for the motorbike found on the avenue last night. It has no chain, no petrol, and, engineers say, no engine. It was still warm."`]],
    clue: 'There\'s nothing inside the bike. No chain, no petrol, no engine: it\'s a shell. She was never supposed to go anywhere. She\'s only supposed to look like somebody who WINS, with something to ride.' },
  8: { real: 'Strength', name: 'The Tamer', foe: 'tamer', art: 'yard', scene: 'yard', dark: 1, where: 'The garden on Hollin Road',
    note: 'A boy in a red scarf, with one hand on the head of a lion. Neither of them was afraid of the other.',
    lead: 'The neighbours on Hollin Road say there\'s a lion in the garden of the empty house. They\'ve said it four times now, and they\'re getting cross.',
    look: () => [
      ['narr', '', `The swing, the fence, the long grass. You'd hoped never to see this garden again. In the middle of it, in the rain, there's a lion.`],
      ['hero', 'shock', `That's a lion. That's an actual lion.`],
      ['narr', '', `There's a boy next to it, in a red scarf, about your age. He's got one hand on its head. He isn't holding it. He's just resting it there, the way you'd lean on a wall.`],
      ['narr', '', `There are stitches at his wrists. There are some on the lion, too. It looks up at him to see what he wants to do about you.`],
      ...w('kaz', 'calm', `He's not forcing it. I don't think he could. I think it just likes him.`), ...w('john', 'calm', `I would rather he held on.`), ...w('blanche', 'gasp', `Oh, look at its little FACE. ...Get behind me, sweetheart.`), ...w('sayu', 'shock', `KITTY!`)],
    next: () => [['wrentext', 'smile', `There was a LION on Hollin Road and a boy was JUST PETTING IT. I have eleven photos and in every one of them my thumb is over the lens. EVERY ONE.`]],
    clue: 'Every time you knocked him away from it, he went back to exactly the same place, and put his hand on exactly the same spot. As if somebody had told him: like THAT. Don\'t move.' },
  9: { real: 'the Hermit', name: 'The Hiker', foe: 'hiker', art: 'hinside', scene: 'house', where: 'The empty house on Hollin Road',
    note: 'An old man in a white hood, alone in an empty house, with a rucksack, a crooked stick and a big torch. He seemed to be looking for somebody.',
    lead: 'There\'s a light going from room to room in the empty house on Hollin Road. It stops at every window, and looks out.',
    look: () => [
      ['narr', '', `The front door's open. It's always dark in here, whatever time it is outside. There's only one light, and it's going away from you, down the hall.`],
      ['hero', 'stern', `Hello? Sir?`],
      ['narr', '', `White hood, white beard, a rucksack with a bedroll on it. He looks as if he'd walked here from another century. He turns the torch on you, right in the eyes, and holds it there.`],
      ['narr', '', `He looks at you for a long time. Then he shakes his head, as if you'd come too early.`],
      ['hero', 'stern', `(I think he wanted to be by himself.)`],
      ...w('john', 'calm', `I understand him.`), ...w('winnie', 'smile', `He's like John, but chattier!`), ...w('grenkov', 'squint', `A good coat. A good stick. Nobody talking. I see nothing wrong with this.`), ...w('sayu', 'smile', `Has he got snacks in that bag? I bet he's got snacks in that bag!`)],
    next: () => [['narr', '', `The radio: "...and the light on Hollin Road has gone out. Several of the neighbours have rung in to say they miss it."`]],
    clue: 'There\'s no bulb in the torch. Behind the glass, there\'s a little star, cut out of brass by hand. Six points, all the same. A torch doesn\'t need a star in it to work. Somebody COPIED that from somewhere.' },
  10: { real: 'the Wheel of Fortune', name: 'The Spinner', foe: 'spinner', art: 'vellhall', scene: 'vellhall', where: 'The great hall of the Vellgate',
    note: 'A woman in red and gold, spinning a golden wheel on one hand, under the station clock. Sometimes it was good for you, sometimes it wasn\'t. She didn\'t seem to mind which.',
    lead: 'They\'ve closed the Vellgate. There\'s a woman with a wheel in the great hall. Half the people who played have won something. The other half are in hospital.',
    look: () => [
      ['narr', '', `No trains, no crowds. Four thousand people come through here every hour, and today there's only her, under the big clock, and a wheel ticking round.`],
      ['narr', '', `Red silk, gold coins, gold leaves in her hair. She's got the wheel balanced on the tips of her fingers. It's as big as a cartwheel, and there are signs all round the edge that you can't read.`],
      ['narr', '', `She smiles at you, as if you'd bought a ticket, and gives it a push.`],
      ['hero', 'stern', `What happens if it stops on a bad one?`],
      ['narr', '', `She shrugs. She'd like to know, too.`],
      ...w('isabella', 'squint', `I do not like things that cannot be prepared for.`), ...w('kaz', 'smile', `Mm. Up, down. That's most weeks, really.`), ...w('sayu', 'happy', `Can I have a go?`)],
    next: () => [['wrentext', 'oh', `So the lady at the Vellgate had a wheel that NEVER STOPPED. A man won four hundred dollars standing next to it. The man behind him broke his leg. COINCIDENCE???`]],
    clue: 'The signs round the wheel were painted by hand, with a very small brush. There\'s a pencil tick next to each one. Somebody was checking them off, one by one, against something. Something with the wheel already ON it.' },
  11: { real: 'Justice', name: 'The Headmistress', foe: 'headmistress', art: 'gryphon', scene: 'gryphon', where: 'The Gryphon Quarter, at St. Cassian\'s',
    note: 'A stern woman in a dark red dress at the end of a school corridor, one hand on a golden sword. A pair of scales was embroidered on her skirt.',
    lead: 'St. Cassian\'s has sent everybody home. A lady has been standing outside the headmaster\'s office all morning, and people keep walking up to her and confessing.',
    look: () => [
      ['narr', '', `The corridor's empty. It smells of polish. There's somebody at the far end who wasn't here the last time, and she's looking right at you.`],
      ['narr', '', `A long red dress, gold in her hair, and one hand on a sword, point down, as if it were an umbrella. She looks you up and down. It takes a while. You stand up straighter.`],
      ['hero', 'stern', `...What did I do?`],
      ['narr', '', `You think about the noodles you never paid for in March. One of her eyebrows goes up.`],
      ...w('john', 'stern', `I have nothing to say to her.`), ...w('winnie', 'shout', `Don't look at ME! Look at Kaz! Look at somebody nice!`), ...w('isabella', 'shock', `I returned that book. It was one day. ONE.`), ...w('sayu', 'shock', `It was just the one orange!`)],
    next: () => [['narr', '', `The radio: "...eleven people have now confessed at St. Cassian's College. Three of the crimes hadn't been reported. One was from primary school."`]],
    clue: 'There should have been a real pair of scales, in her other hand. You can see the marks where they tried. It must have been too heavy to stay on, so somebody sat down and embroidered one on her dress. It took them hours. It HAD to be there.' },
  12: { real: 'the Hanged Man', name: 'The Acrobat', foe: 'acrobat', art: 'site', scene: 'site', where: 'The Chainer Street site',
    note: 'A man in striped trousers, hanging upside down from the scaffolding on a rope, with his arms out. He was having a lovely time.',
    lead: 'There\'s a man up the scaffolding on Chainer Street. Well, down the scaffolding. The fire brigade came, and he asked them not to.',
    look: () => [
      ['narr', '', `The crew have gone home. There's a rope coming down from the top of the scaffolding, and there's a man on the end of it, by the feet. Striped trousers. Arms out wide, as if he were waiting for the applause.`],
      ['hero', 'shock', `Hang on! No, sorry, I mean... we'll get you down!`],
      ['narr', '', `He opens his eyes, and grins at you. He hasn't gone red. He's as white as paper. He swings a little, and waits.`],
      ['narr', '', `You tilt your head to see him properly. The whole street turns over with it, and for one second everything makes perfect sense. Then it's gone.`],
      ...w('kaz', 'smile', `He looks more comfortable than I've been all week.`), ...w('isabella', 'calm', `Nobody is holding him there. He is waiting.`), ...w('sayu', 'smile', `Is it good for your back? It LOOKS good for your back!`), ...w('winnie', 'laugh', `Hey! Hang in there! ...Oh, come ON, he SMILED!`)],
    next: () => [['wrentext', 'huff', `A MAN HUNG UPSIDE DOWN ON CHAINER STREET ALL DAY AND WHEN THEY ASKED IF HE WAS OKAY HE SAID NEVER BETTER. I'm on it!!`]],
    clue: 'He could have climbed down whenever he liked. He was only ever supposed to HANG there. The Showman had one arm up and one arm down, just so. You\'ve started drawing them, as little stick men. They look like something. You can nearly SEE it.' },
  13: { real: 'Death', name: 'The Constable', foe: 'constable', art: 'cemetery', scene: 'cemetery', dark: 1, where: 'The old cemetery',
    note: 'A mounted policeman in black riot gear, on a white horse, riding round and round the graves. There was only a skull under the visor. Every clock nearby had stopped.',
    lead: 'Every clock on the east side stopped at the same minute this morning. There are hoofprints in the old cemetery, going round and round.',
    look: () => [
      ['narr', '', `You hear it first. Hooves on wet stone. Slow. Not coming closer. Not going away, either.`],
      ['narr', '', `The horse is so white that it lights up the graves. It walks between them without stepping on one. There's a policeman on its back, all in black: helmet, vest, boots. For a moment, you're relieved.`],
      ['hero', 'smile', `Oh, thank God. Officer! There's a...`],
      ['narr', '', `He turns his head. There's nobody you'd want to know in there. It's just teeth, all the way round.`],
      ['hero', 'stern', `(It isn't in a hurry. That's what's scaring me. It isn't in any hurry at all.)`],
      ...w('john', 'stern', `Stand behind me.`), ...w('winnie', 'calm', `...I'm going to be quiet for this one, if that's okay.`), ...w('sayu', 'stern', `Okay. No jokes. Just this once.`)],
    next: () => [['blaphone', 'stern', `Every clock in this office stopped yesterday, darling. Even the one with no batteries that I keep for the look of it. They all started again when you brought him in. ...I'd rather they hadn't.`]],
    clue: 'It isn\'t a white horse. It\'s a brown one, bleached, right down to the eyelashes. Any horse would have done to ride on. Somebody needed it to be WHITE.' },
  14: { real: 'Temperance', name: 'The Sommelier', foe: 'sommelier', art: 'barbg', scene: 'bar', where: 'The Drowned Rat',
    note: 'A handsome blond man in a gold and black coat, behind the bar, pouring from one golden cup into another and back again. He never spilled a drop.',
    lead: 'Nobody in the Drowned Rat has had a drink since last night. They\'re all just watching the new man pour.',
    look: () => [
      ['narr', '', `It's never been this quiet in here. They've all been sent home, and none of them wanted to go. There's one man left, and he isn't a regular. His shoes are clean.`],
      ['narr', '', `Gold curls, a coat like a theatre curtain, a golden cup in each hand. He pours one into the other, slantwise, which wine doesn't do. Not a drop falls. He pours it back.`],
      ['hero', 'stern', `(I could watch that all day.)`],
      ['narr', '', `You look at your phone. You have been. It's been an hour.`],
      ['narr', '', `He holds one of the cups out to you. He looks so hopeful. There's a very neat line of stitches all round his wrist.`],
      ...w('isabella', 'calm', `I am too young to drink, and he is too dead to pour.`), ...w('winnie', 'calm', `Is he ever going to DRINK it?`), ...w('grenkov', 'calm', `That is how one cools tea.`), ...w('blanche', 'smile', `Oh, he IS handsome. Most of him.`)],
    next: () => [['narr', '', `The radio: "...and the Drowned Rat is open again. Regulars say that every single drink in the house is now exactly the right strength. They want it stopped."`]],
    clue: 'One cup\'s full of wine. The other one\'s full of water. There\'s a line scratched on the inside of both, so that it\'s always exactly half and half. Nobody would ever have looked in there. It wasn\'t for us. It had to be RIGHT.' },
  15: { real: 'the Devil', name: 'The Landlord', foe: 'landlord', art: 'shed', scene: 'cellar', where: 'The cellar on Hollin Road',
    note: 'A big, cheerful man in a fur coat, in a cellar, holding two people on gold chains. The collars were so loose that they could have slipped out of them. They didn\'t.',
    lead: 'Somebody has moved into the cellar on Hollin Road. The neighbours can hear him laughing. They say the worst part is that it makes you want to go down and see.',
    look: () => [
      ['narr', '', `You know these steps. It's hot down here now, and it smells of matches. Somewhere, a radio is playing the same song again and again.`],
      ['narr', '', `A man in a long red coat with a fur collar, enormous, smiling at you as if you were late for the party. He's got a gold chain in each hand.`],
      ['narr', '', `There's somebody on the end of each one, on their hands and knees, white as paper, stitched at the elbows. Three of them, this time. The collars hang so loose that they could lift them off with one finger.`],
      ['hero', 'stern', `Take it off! It's not even tight! Just take it off!`],
      ['narr', '', `They look at you. They look up at him. One of them shuffles a little closer to his boots.`],
      ...w('john', 'stern', `It is not a daemon. It is somebody's idea of one.`), ...w('kaz', 'calm', `Mm. This one's the saddest, I think.`), ...w('sayu', 'stern', `Hey. HEY. You two. Look at me. It's home time.`)],
    next: () => [['wrentext', 'sheepish', `Nobody's laughing on Hollin Road any more. I asked a neighbour if she was relieved and she said "of course". Then she said she'd bought a coat just like his. Off the record, I didn't sleep great.`]],
    clue: 'The collars were made too big on purpose. You can see where somebody let them out, link by link, until they were loose enough to leave. It wouldn\'t have meant the same thing if they were tight. It has to MEAN something.' },
  16: { real: 'the Tower', name: 'The Stoker', foe: 'stoker', art: 'townhall', scene: 'townhall', dark: 1, where: 'The Town Hall',
    note: 'A man as big as a building, not moving, holding somebody up in the air at arm\'s length. The one he was holding was on fire, and never burned down.',
    lead: 'The Town Hall clock\'s been struck by lightning eleven times since this morning. There\'s a fire in the square, too. It doesn\'t spread. It doesn\'t go out, either.',
    look: () => [
      ['narr', '', `The square's empty. The rain's coming down in ropes, and in the middle of it there's a fire that doesn't mind.`],
      ['narr', '', `He's the biggest one so far. Boots like flowerpots, black marks up both his arms, like cracks in a wall. He stands there as if somebody had built him.`],
      ['narr', '', `He's holding somebody up by the collar, right out in front of him, with their feet off the ground and their arms flung out. They're burning, all over, like a match. It never gets any lower.`],
      ['hero', 'shock', `Let them down! LET THEM DOWN!`],
      ['narr', '', `There's a crack, and everything goes white. When you can see again, he's looking at you.`],
      ...w('isabella', 'stern', `When something that size comes down, it comes down on everybody. Stay apart.`), ...w('winnie', 'shout', `Okay! That's a LOT of man! I'm fine! This is fine!`), ...w('sayu', 'stern', `Catch them if they fall. I'll get him.`)],
    next: () => [['narr', '', `The radio: "...the Town Hall is shut until further notice. The architect said, quote, it had to happen sooner or later. He then asked us not to print that."`]],
    clue: 'He didn\'t hate them. He wasn\'t even looking at them. It was only his job to be very tall, and for somebody to be coming down off the top of him, on fire. One of them was the person. The other one was the BUILDING.' },
  17: { real: 'the Star', name: 'The Swimmer', foe: 'swimmer', art: 'vellgate', scene: 'vellgate', dark: 1, where: 'The square outside the Vellgate',
    note: 'A woman with long fair hair and a black swimsuit covered in stars, standing in the puddles outside the station at night. Everybody who saw her felt better.',
    lead: 'People have been going to the square outside the Vellgate since before dawn. They come back looking rested. Nobody can say what they went for.',
    look: () => [
      ['narr', '', `The last train's gone, and the square is yours. It's raining, and it's a lovely night anyway. It's been a lovely night here since yesterday, people say, without a morning in it.`],
      ['narr', '', `She's standing in the biggest puddle, one hand in her hair, dressed for the seaside. There are stars on her swimsuit: a big gold one, and little white ones all round it.`],
      ['narr', '', `She isn't cold. You aren't, either, all of a sudden.`],
      ['hero', 'smile', `(...My shoulder's stopped hurting.)`],
      ['narr', '', `She smiles at you. She doesn't want to fight. You're not sure she knows what it is.`],
      ...w('kaz', 'smile', `Can we just... stay for a minute? Before?`), ...w('john', 'calm', `One minute.`), ...w('sayu', 'smile', `...She looks like a holiday.`)],
    next: () => [['blaphone', 'smile', `I went by the Vellgate the other night, sweetheart. I know, I know. But I'd heard about it, and I was so tired. ...I'm not tired now. That's what frightens me.`]],
    clue: 'The swimsuit came from a shop. The stars didn\'t. Somebody sewed on one big one with eight points, and then small ones, and then unpicked a few and moved them. They were counting. They weren\'t decorating. There\'s a right NUMBER of stars.' },
  18: { real: 'the Moon', name: 'The Dog Walker', foe: 'dogwalker', art: 'fight', scene: 'alley', dark: 1, where: 'The back alleys, by the old arch',
    note: 'A round-faced man in a flat cap, grinning in the dark between a black dog and a white one. You could never be sure he was standing where you saw him.',
    lead: 'All the dogs in Raincourt started howling at four, all at the same spot. They\'re loudest by the old arch.',
    look: () => [
      ['narr', '', `You've walked down this alley all your life. Tonight it's longer.`],
      ['narr', '', `There's a man at the end of it, short, in a flat cap, with a big, round, pale face, grinning from ear to ear. He's got a dog on each side, one dark, one light. They're howling. They're howling at HIM.`],
      ['narr', '', `You blink, and he's a little to the left. You blink, and he isn't.`],
      ['hero', 'stern', `Who's there? Behind me?`],
      ['narr', '', `${partyNow().length ? 'It\'s only your friend. No, it isn\'t. Yes. It is. ...Is it?' : 'Nobody. You came alone. ...Didn\'t you?'}`],
      ...w('winnie', 'calm', `I'm Winnie. If I say I'm not Winnie, don't listen to her.`), ...w('isabella', 'stern', `Trust nothing you see here. Count us. Count us again.`), ...w('sayu', 'smile', `I'm the real one! Ask me something only I'd know! ...Not THAT!`)],
    next: () => [['narr', '', `Nobody slept. On the radio they keep playing the same song, and you can't tell if they know. A man rings in to say his house is on the wrong side of the street.`]],
    clue: 'They powdered his face until it shone, and padded his cheeks to make it rounder. The dark dog\'s teeth have been filed, so that it looks a bit more like a wolf. He isn\'t meant to be a man out with his dogs at all. He\'s meant to be the thing they\'re howling AT.' },
  19: { real: 'the Sun', name: 'The Birthday Boy', foe: 'birthday_boy', art: 'market', scene: 'market', where: 'The market, downtown',
    note: 'A small boy on a tricycle, waving a red flag twice his size, having the best day of his life. It was four in the morning, and it was noon.',
    lead: 'It\'s four in the morning and the sun is up. Only over the market. The birds are very confused.',
    look: () => [
      ['narr', '', `Nobody's opened a stall. It's as bright as the middle of July. You can hear a bicycle bell.`],
      ['narr', '', `He's about five, with yellow curls, pedalling a tricycle round and round the empty square. There's a red flag over his shoulder twice his size.`],
      ['hero', 'shock', `He's just a kid.`],
      ['narr', '', `He sees you, and he's so happy about it that you have to shade your eyes. His stitches are the smallest you've seen. It's getting hot.`],
      ['hero', 'hurt', `(No. No, we're not doing this one like the others.)`],
      ['hero', 'smile', `Hey, mate. ...Want to play? Bet you can't catch us.`],
      ['narr', '', `He rings his bell. He does. He REALLY does.`],
      ...w('kaz', 'calm', `Mm. He only needs tiring out. It worked on Sayu.`), ...w('john', 'calm', `Nobody hurts him. We play until he sleeps.`), ...w('sayu', 'smile', `Hiii! I like your flag! Can I see your flag?`)],
    next: () => [['narr', '', `The radio: "...and it did set, in the end. A lot of people clapped. If you've lost a small red flag, it's at the front desk."`]],
    clue: 'There\'s a wooden horse in the gutter, white, with one ear missing. They\'d wanted him on a HORSE. He must have kept falling off, so they went and found something he could ride. It was that one thing they couldn\'t get right, and they hid it.' },
  20: { real: 'Judgement', name: 'The Bugler', foe: 'bugler', art: 'tombs', scene: 'cemetery', dark: 1, where: 'The opened graves, in the old cemetery',
    note: 'A soldier in a red parade uniform, with a white flag with a red cross on his back, playing one long note over the old cemetery. Every opened grave was getting up to answer.',
    lead: 'One long note, just after midnight. You heard it with your teeth. So did everybody else, and some of them aren\'t alive.',
    look: () => [
      ['narr', '', `You don't need the address. You just follow the sound, to where all the opened graves are.`],
      ['narr', '', `He's standing to attention in the middle of them, in a red coat with gold braid and a feather in his hat. There's a flag on his back: white, with a red cross. He hasn't stopped to breathe since midnight.`],
      ['narr', '', `And round him, in every grave that somebody opened, something's moving. Hands on the edges. They look so relieved.`],
      ['hero', 'stern', `They think it's for them. They think somebody's come to get them.`],
      ['narr', '', `The bugle comes down. He takes a breath. You have the feeling that after this one, there's only one thing left.`],
      ...w('john', 'stern', `Nobody else gets up tonight.`), ...w('isabella', 'stern', `After this, I think we are out of time.`), ...w('sayu', 'stern', `Then let's not be late.`)],
    clue: 'You\'ve got twenty little drawings now, and the girl. You lay them out on the ground, in the order they came. They look like a set. They look like a set with ONE missing.' },
};

// ---- things people have said, that he only makes sense of once he's thinking along the right lines (a near miss: ARC_NEAR)
const ARC_CLUES = {
  reels: { t: 'A receipt, in the pocket of a coat hanging on the cemetery gate: black thread, <b>twenty-two</b> reels. Paid in cash.' },
  digger: { t: 'A gravedigger, having his tea: "Took his time, whoever it was. Put the flowers back how he found them. He had a <b>list</b>."' },
  witch: { t: 'A witch, sitting on the floor with a headache: "Him? He doesn\'t come to our parties. He says we\'ve no <b>discipline</b>. He folds his coat before he does anything."' },
  page: { t: 'A page, torn very neatly out of a book, in Mr. Grenkov\'s handwriting: "...the traveller sets out with <b>nothing</b>, and at the end of the road he has the world."' },
  gus: { t: 'Gus, at the back table: "Fella laid his drinks out in a row. Said he was putting them in <b>order</b>. Twenty-one of them, and an empty glass at the front."' },
  sketch: { t: 'A pencil sketch of the girl from the school. She\'s at the edge of a cliff, looking up, with a little dog at her heels. She\'s never had a dog. Somebody had drawn a neat <b>frame</b> round her.' },
  gran: { t: 'An old lady at a window: "My gran told people\'s <b>futures</b> at the kitchen table. It was half of it pictures. She never liked it when the tower came up."' },
  box: { t: 'An empty box, long and narrow, about the size of a hand, lined with purple silk. Something <b>flat</b> was kept in it.' },
  drawing: { t: 'A child\'s drawing, taped to a lamp post: all the strange people in town, each of them in their own tall <b>rectangle</b>, like a window.' },
  deck: { t: 'Purrsec, by text: "someone bought a very old <b>deck</b> at auction. paid way too much. 78 pieces, and he only wanted 22 of them. who does that."' },
};

// ---- the mornings
// (from wakeUp3(), city.js) true: the day has been taken over
async function arcMorning() {
  if (S.ch !== 4 || S.chStep !== 'free' || !S.seen.rank) return false;
  if (!S.fin) {
    if (S.day.n < S.seen.rank + ARC_WAIT) return false;
    S.fin = { n: 0, day: 0, seen: {}, told: 0, clues: [], open: 0, guess: '', wrong: [], solved: 0 };
  }
  const F = S.fin; if (F.solved) return false;
  if (F.n >= ARC_FREE - 1 && !F.open && F.seen[ARC_FREE - 1] && F.day !== S.day.n) { await arcPrep(); return true; } // the morning after the fourth
  if (F.day !== S.day.n) { F.n = Math.min(ARC_LAST, F.n + 1); F.day = S.day.n; save(); }
  if (F.n >= ARC_LAST) { await arcWorld(); return true; }
  if (F.n < ARC_FREE) { if (F.seen[F.n]) return false; await arcStory(F.n); return true; }
  if (F.seen[F.n]) { S.day.t = 3; save(); endDay(); return true; } // (closed on the way home)
  await arcDay(); return true;
}
async function arcPlace(art, title) {
  menu('', []); vnHide();
  const d = await blackIn(1200); mapOff();
  clearStage('avenue', { art: null, focus: null }); setArt(art, 1); log(title, true);
  blackOut(d, 1400, false); await sleep(1100);
}
// ---- the fights: the ones whose pictures are in. foe: in js/data.js; face: the picture of them close up, and where their face is in it
// (shares of the picture). (the third day hasn't got one)
const ARC_FIGHTS = { ...Object.fromEntries(Object.entries(ARC).filter(([, a]) => a.foe).map(([n, a]) => [n, { foe: a.foe }])), 1: { foe: 'showman', scene: 'market', sub: 'The street fair', face: ['showman', 0.48, 0.24] }, 2: { foe: 'lady', scene: 'stacks', sub: 'The library', face: ['irene', 0.56, 0.33] }, 4: { foe: 'patriarch', scene: 'townhall', sub: 'The Town Hall' } };
// the fight itself: done once it's won. Losing it: another go, from how you were, with other people if you like (it always offers to change them). (T.fight: the story's
// part of it. What's said the first time isn't said again)
const arcFight = (n) => (ARC_FIGHTS[n] ? new Promise((won) => {
  const F = { scene: ARC[n].scene, sub: ARC[n].where, ...ARC_FIGHTS[n] }, T = ARC_STORY[n] || {}, snap = fightSnap(); let said = T.fight ? T.fight() : {};
  const go = () => battle([F.foe], { scene: F.scene, story: true, scale: true, hold: true, bossSub: F.sub, intro: T.intro, live: true, ...said, onWin: won, onLose: fell });
  const fell = () => { said = { ...said, tips: null, onKnit: null }; return retryMenu(T.fell ? T.fell() : [['narr', '', `You're on your back, looking at the ${n === 2 || ['mausoleum', 'house', 'vellhall', 'gryphon', 'bar', 'cellar'].includes(ARC[n].scene) ? 'ceiling' : 'sky'}. Somebody has you under the arms, and is pulling.`], ['hero', 'hurt', `...Again. Let me go again.`]], snap, go, T.fixed ? null : T.party || true); };
  go();
}) : null);
// the white light they all have (ambience.js): round their face and into the fight, or, with no picture of them yet, only the light
async function arcLight(n) {
  const f = ARC_FIGHTS[n] && ARC_FIGHTS[n].face; if (!f) { view.pale = { t0: clock(), at: [0.5, 0.45] }; sfx('mirror'); return sleep(2600); }
  if (view.art !== f[0]) { setArt(f[0], 800); await sleep(900); }
  return paleIn([f[1], f[2]]);
}

// ---- the first four: they happen by themselves, one a day (the fourth takes all day, and most of the night)
const ARC_STORY = {
  // Purrsec rings about a dead man who owes her forty dollars. The fair, the crowd, Purrsec in it; his show; and then only him
  1: { call: () => [
    ['narr', '', `Your phone goes off before the kettle does. No number, no name. Just a small grey cat.`, () => ring()],
    ['hero', 'stern', `Purrs...`],
    ['purrphone', 'glare', `What did I say about my name and the phone?`],
    ['hero', 'stern', `Good morning, person I don't know.`],
    ['purrphone', 'think', `Professional question. How dead do people stay?`],
    ['hero', 'stern', `...Usually? Very.`],
    ['purrphone', 'bored', `That's what I thought.`],
    ['purrphone', 'bored', `So there's a street fair on, downtown. Lilies. Overpriced honey. And there's a guy here with a folding table, doing magic tricks.`],
    ['hero', 'stern', `That isn't a crime. Sadly.`],
    ['purrphone', 'bored', `He owes me forty dollars.`],
    ['hero', 'stern', `Then ask him for it.`],
    ['purrphone', 'calm', `He died. Like, a few months ago.`],
    ['hero', 'shock', `...Oh.`],
    ['hero', 'stern', `Okay. Don't go near him. It's probably an eidolon, and you won't even be able to s...`],
    ['hero', 'stern', `Wait. How do you know he's there?`],
    ['purrphone', 'bored', `I'm looking at him.`],
    ['hero', 'shock', `You can SEE him?`],
    ['purrphone', 'bored', `I can see all of them.`],
    ['hero', 'shock', `ALL of them? You've got the sight? YOU?`],
    ['purrphone', 'glare', `Why are you being weird about it?`],
    ['hero', 'shock', `Because it's one in a great many! I got a whole speech! There was tea!`],
    ['purrphone', 'laugh', `Pfft. I sell holy swords out of a basement. Who did you think checks that they work?`],
    ['hero', 'stern', `Does Kaz know?`],
    ['purrphone', 'bored', `Nobody's ever asked. They ask if it comes in black.`],
    ['hero', 'stern', `So this whole time, you could have been an exor...`],
    ['purrphone', 'glare', `Nope. We've done this one. I love my life.`],
    ['purrphone', 'think', `Anyway. That's not the weird part.`],
    ['hero', 'stern', `That's not the weird part?`],
    ['purrphone', 'sweat', `Everybody else can see him too.`, () => dread(0.3, 2500)],
    ['narr', '', `You look out of the window, at the ordinary people in the ordinary street.`],
    ['hero', 'shock', `Everybody everybody?`],
    ['purrphone', 'sweat', `There's a lady with a pram. She's clapping.`],
    ['hero', 'stern', `Stay where you are. We're coming.`],
    ['purrphone', 'bored', `I'm by the phone cases. Bring somebody who hits things.`],
    ['narr', '', `She hangs up first. She always does.`]],
  party: { kicker: 'Downtown, to the street fair', title: 'Who\'s coming with you?' },
  look: () => [
    ['narr', '', `It looks as if half of Raincourt is here. Peaches, lilies, phone cases, a man selling honey that nobody can afford.`],
    ['hero', 'stern', `(It's a really nice day. That's never a good sign.)`],
    ...w('kaz', 'calm', `Mm. Somebody's making waffles. ...I didn't say anything.`), ...w('winnie', 'laugh', `Apprentice! There's a stall that's ONLY hats! ...After. I know. After.`),
    ...w('isabella', 'stern', `So many people. If this goes wrong, it goes wrong for all of them.`), ...w('john', 'stern', `Too many people.`),
    ...w('grenkov', 'stern', `Twelve dollars, for honey. The dead are not the only criminals here.`), ...w('blanche', 'smile', `Ooh, lilies! ...Yes, yes, darling. Afterwards.`),
    ['narr', '', `They're all drifting the same way, though. Slowly, without looking at each other, as if each of them had thought of it alone.`, () => dread(0.2, 3000)],
    ['hero', 'stern', `(By the phone cases, she said. Where are the...)`],
    ['purrsec', 'yell', `HEY! New guy! HERE!`, () => { dread(0, 1500); setArt('purr_wave', 800); }],
    ['narr', '', `First a hand comes out of the crowd, and then the rest of her, squeezed between two backpacks. You've never seen Purrsec outdoors before. She doesn't look as if she recommends it.`],
    ...(partyNow().includes('kaz') ? [['kaz', 'smile', `Morning, Purr. You're outside.`], ['purrsec', 'glare', `Don't call me Purr. And don't tell anyone.`]] : []),
    ['purrsec', 'glare', `Could you walk any slower? Come on. Come ON.`],
    ['hero', 'stern', `What's happened?`],
    ['purrsec', 'sweat', `Nothing. Yet. I've got a really, really bad feeling about whatever's next. And I don't get feelings. I get data.`],
    ['narr', '', `She has you by the sleeve, and she's pulling. Elbows. Somebody's ice cream. The lady with the pram.`],
    ['narr', '', `And then you hear the clapping. All of it at the same time, like one pair of hands.`, () => { sfx('clap'); dread(0.35, 3000); }],
    ['narr', '', `The crowd opens up. In the middle, behind a folding table, stands a man in a red coat and a red hat.`, () => setArt('market_show', 1000)],
    ['narr', '', `He takes a cup out of a box. He takes a knife out of the cup. Then a stick, which is longer than the box was. Then a coin, from behind nobody's ear.`],
    ['narr', '', `One arm goes up to the sky. The other points at the ground. He holds it there, and everybody claps. Once.`, () => sfx('clap')],
    ['purrsec', 'calm', `That's him. That's the cup guy.`],
    ['purrsec', 'bored', `He used to sit right outside my shop. Magic tricks, and then three cups, one ball. People's money went in. It didn't come out.`],
    ['hero', 'stern', `And you lent him forty dollars.`],
    ['purrsec', 'glare', `He came down my stairs and asked. "Just till Friday." It was ONE time. He did a thing with a coin.`],
    ['purrsec', 'calm', `...It was a good thing.`],
    ['purrsec', 'think', `Friday comes, no cup guy. So I ask around. And people say the mafia killed him. Wrong table, wrong people, wrong amount of money.`],
    ['hero', 'stern', `I'm sorry.`],
    ['purrsec', 'bored', `Now, normally? I'd see him standing there and go: okay. He lied. People lie about being dead all the time. It's cheaper than paying.`],
    ['purrsec', 'sweat', `But...`],
    ...w('winnie', 'calm', `But he's not doing a trick, is he.`), ...w('john', 'stern', `That is not a man.`),
    ['purrsec', 'sweat', `Just look at him. Take a really good look.`],
    ['narr', '', `You take a really good look.`, () => { view.hush = true; focusArt(0.52, 0.4, 2.3, 2600); dread(0.6, 2600); }],
    ['narr', '', `His skin is white. Not pale: white. And there are stitches in it. Round his wrists, up his neck, along his jaw. Small, and dark, and very, very neat.`, () => { view.focus = null; setArt('showman', 800); sfx('boom'); dread(0.8, 900); }],
    ['hero', 'shock', `(The girl. From the school. He looks just like the girl.)`],
    ['narr', '', `The same skin. The same needlework. The same blue eyes, with the same white ring.`],
    ['hero', 'hurt', `(But she was terrified of us. He's having a lovely time.)`, () => sfx('whisper')],
    ...w('isabella', 'shock', `Those are her stitches. The same hand did this.`), ...w('blanche', 'stern', `I'd know that needlework anywhere by now. It's the same hand, sweetheart.`),
    ...w('grenkov', 'stern', `So. There are two.`), ...w('kaz', 'calm', `Mm. Is that what she looks like? Your girl?`),
    ['purrsec', 'sweat', `So he's one of yours.`, () => { view.hush = false; dread(0.4, 2500); setArt('market_show', 900); }],
    ['hero', 'stern', `I don't know whose he is. How many people are there here?`],
    ['purrsec', 'think', `Two hundred and something. And they won't leave. I told a guy there was a gas leak. He shushed me.`],
    ['hero', 'stern', `I need them gone. All of them, right now, and nobody hurt. Can you make some kind of distraction?`],
    ['purrsec', 'grin', `Can I make a distraction.`],
    ['narr', '', `She already has her phone out. Her thumbs are quicker than his hands.`, () => sfx('keys')],
    ['purrsec', 'calm', `See, nobody runs from danger any more. They film it. If you want a crowd to move, you give them something for free.`],
    ['hero', 'stern', `Purrsec. What are you doing?`],
    ['purrsec', 'grin', `Marketing.`],
    ['narr', '', `Every phone in the street buzzes at the same moment.`, () => { setArt('market_crowd', 700); sfx('buzzer'); dread(0, 900); }],
    ['narr', '', `"BREADY OR NOT. EVERYTHING FREE. FIRST FIFTY PEOPLE. GO GO GO."`],
    ['narr', '', `For a second, nobody breathes. And then two hundred people remember that they have legs.`, () => { sfx('thump'); quake(900, 5); }],
    ...(S.seen.billy ? [['hero', 'shock', `That's Billy's bakery! Does Billy know about this?`], ['purrsec', 'laugh', `He's about to.`]] : [['hero', 'shock', `Is any of that true?`], ['purrsec', 'laugh', `It is now.`]]),
    ['purrsec', 'sweat', `Okay. Your turn. I'm going to go and stand somewhere that isn't here.`],
    ['narr', '', `And then there's nobody. Stalls, and lilies, and wet stones. Nobody but you, and him.`, () => { setArt('market', 1500); dread(0.35, 3000); }],
    ['narr', '', `It's so quiet that you can hear the lamps.`],
    ['narr', '', `He finishes his bow. Then he looks up. At you.`, () => { view.hush = true; setArt('showman', 700); sfx('boom'); dread(0.75, 900); }],
    ['narr', '', `He's still smiling. He picks a coin up off the table, and it's burning.`, () => { view.hush = false; }]],
  intro: '<em>He lays four rows of things out on the table: cups, knives, coins and sticks.</em>',
  // it's the light the girl had, and no principle either. Then somebody lands a blow, and it isn't like the girl at all
  fight: () => { let felt = 0; return {
    tips: {
      1: [
        ['hero', 'shock', `(That light again. Like milk in water. It came off her, too.)`],
        ...(partyNow().includes('john') ? [['john', 'stern', `There is an energy. I still cannot name it.`]] : [['hero', 'stern', `(And his principle? ...Nothing. It's like looking for a word that isn't there. Same as her.)`]]),
        ['hero', 'hurt', `(We hit her with everything we had, and it did nothing at all. If he's the same...)`],
        ['hero', 'stern', `(One way to find out.)`]],
      3: [
        ['hero', 'stern', `(He never stops. A cup, a knife, a coin, a stick, and then another cup.)`],
        ['hero', 'stern', `(Okay. But it's a table, not a warehouse. We don't have to beat him. We have to beat the TABLE.)`]] },
    after: async () => {
      const f = B && B.foes[0]; if (felt || !f || f.hp <= 0 || f.hp >= f.maxHp) return;
      felt = 1; await sleep(380); view.live = true; // (on the stage: no portraits)
      await talk([['hero', 'shock', `Wait. He felt that. He FELT that!`], ...w('isabella', 'stern', `Then he is not like her. Good.`), ...w('john', 'stern', `Good.`), ...w('winnie', 'smug', `Oh, THAT I can work with!`), ...w('grenkov', 'grin', `Then we may proceed, apprentice.`)]);
      view.live = false;
    },
    onBare: async () => { view.live = true; await talk([['hero', 'grin', `Nothing up your sleeve? NOW! Everybody, now!`]]); view.live = false; } }; },
  won: () => [
    ['narr', '', `He goes down on his hands and knees, and stays there. His hat rolls off, and lands the right way up for coins.`],
    ['narr', '', `This time, nobody claps.`]],
  // Purrsec, once it's quiet; and then Blanche's
  coda: () => [
    ['narr', '', `Something rustles behind the phone cases. Purrsec comes out from under the counter very slowly, with a phone case held out in front of her like a shield.`],
    ['purrsec', 'sweat', `Is he, like. Done?`],
    ['hero', 'stern', `He's done.`],
    ['purrsec', 'bored', `Cool. So what was the deal with THAT?`],
    ['hero', 'stern', `You know when somebody brings you a laptop, and you open it up, and it's got parts in it from six other laptops?`],
    ['purrsec', 'think', `...And it turns on?`],
    ['hero', 'stern', `And it turns on.`],
    ['purrsec', 'sweat', `Okay, I hate that. Who built it?`],
    ['hero', 'stern', `We don't know.`],
    ['purrsec', 'think', `What's it running?`],
    ['hero', 'stern', `We don't know that either. There was one before him: a girl. The best doctor in the city sat up all night with her, and do you know what she found out? That it's very good sewing.`],
    ...w('blanche', 'smile', `It IS very good sewing.`),
    ['hero', 'stern', `Then there's a priest I know. He went through everything she isn't, one by one, until he ran out of words. It didn't take long. He hasn't got many.`],
    ...w('john', 'calm', `That is accurate.`),
    ['purrsec', 'bored', `So it's a "dunno".`],
    ['hero', 'grin', `It's a "dunno" from the finest minds in the business.`],
    ['purrsec', 'bored', `I could've got a "dunno" for free.`],
    ['narr', '', `She crouches down by the hat. People have been throwing money into it all morning. She counts it out on the stones: ten, twenty, thirty, forty. Exactly forty. She leaves the rest where it is.`],
    ['purrsec', 'calm', `There. We're even.`],
    ['narr', '', `She isn't talking to you.`],
    ['purrsec', 'think', `...It really was a good thing, with the coin.`],
    ['hero', 'stern', `Are you all right?`],
    ['purrsec', 'glare', `I'm in direct sunlight. No.`],
    ['purrsec', 'bored', `Find whoever's doing this, okay? I've got a lot of dead customers. I'd like them to stay that way.`],
    ['narr', '', S.seen.billy ? `Two streets away, somebody is shouting "BRO!", over and over. You can't tell if he's happy.` : `Two streets away, the longest queue in the history of Raincourt is forming outside a very small bakery.`]],
  after: () => [
    ['blanche', 'calm', `Four people. At least. The hands are from two different ones.`],
    ['hero', 'stern', `Purrsec knew him. The face, anyway. She says the mafia got him, a few months back.`],
    ['blanche', 'calm', `Then that's where the face came from, sweetheart. I couldn't tell you about the rest.`],
    ['hero', 'stern', `And the principle?`],
    ['blanche', 'stern', `Same as our girl. As if somebody had wiped it off with a cloth.`],
    ['blanche', 'calm', `But she couldn't be scratched, and you put him on the floor. Same stitches. Same hand. So what's different about her?`],
    ...(partyNow().includes('john') ? [['narr', '', `John is looking at the needlework. He looks at it for longer than he looks at most things.`], ['john', 'calm', `The knot is unusual.`], ['hero', 'stern', `You know about knots?`], ['john', 'calm', `I was taught one like it.`], ['narr', '', `He doesn't say by whom.`]] : [])] },
  // the night before, he writes it all down (night: 1). Then Blanche rings: a friend who's been dead for five years was seen in the library. The empty reading
  // room; Blanche, behind you; and somebody in the chair. Afterwards nobody goes to the office: she's carrying her friend to be buried
  2: { call: () => [
    ['narr', '', `Your phone rings before you've found your other sock.`, () => ring()],
    ['blaphone', 'calm', `Good morning, sweetheart. Are you up? Have you eaten? Sit down for me, would you?`],
    ['hero', 'stern', `(She never asks me to sit down.)`],
    ['hero', 'stern', `Blanche? What's wrong?`],
    ['blaphone', 'calm', `When I was at medical school, there was somebody who got me through it. Irene. She was years ahead of me, she hadn't slept since the spring, and she still found the time. Notes. Soup. Half of what I know about looking after people, I got from her.`],
    ['blaphone', 'calm', `Somebody saw her last night. In the library. Just wandering about, all on her own.`],
    ['hero', 'smile', `That's nice, isn't it? You should go and say hello.`],
    ['narr', '', `For a while, all you can hear is a spoon going round and round in a cup.`],
    ['blaphone', 'calm', `She died five years ago, darling.`, () => dread(0.3, 2500)],
    ['hero', 'shock', `...Oh.`],
    ['blaphone', 'calm', `I wrote her obituary. It was in the Courier. They cut the bit about the soup.`],
    ['hero', 'stern', `And whoever saw her was sure?`],
    ['blaphone', 'calm', `The night porter. He'd known her for years. He said "Good evening, Doctor", and he was halfway home before he remembered.`],
    ['hero', 'stern', `(An ordinary man. And he could see her. Just like the Showman.)`],
    ['blaphone', 'stern', `One dead man doing tricks in the street, and the very next day, this. I don't believe in coincidences, sweetheart, not this week. I think it's got something to do with our stitched-up people.`],
    ['hero', 'stern', `Then we'll go and look.`],
    ['blaphone', 'stern', `I'M going. You're coming with me. I'll meet you there.`],
    ['blaphone', 'calm', `And bring somebody, would you? Just in case I'm not much use.`]],
  party: { kicker: 'Blanche will meet you at the library', title: 'Who else is coming with you?', must: ['blanche'] },
  look: () => [
    ['narr', '', `The library doors are standing wide open. Inside, every lamp is lit, and there's nobody reading by any of them.`],
    ['hero', 'stern', `Hello?`],
    ['narr', '', `Your voice goes all the way up to the ceiling. It doesn't come back.`, () => dread(0.2, 3000)],
    ...w('kaz', 'calm', `Mm. It's nice and quiet. ...It's a bit too nice and quiet.`), ...w('winnie', 'calm', `(Why am I whispering? There's nobody to whisper AT!)`),
    ...w('isabella', 'stern', `The doors open, the lamps lit, and not one person at the desk. I do not like it.`), ...w('john', 'stern', `There should be people.`),
    ...w('grenkov', 'stern', `A library with nobody in it. I have dreamed of this. It was not like this.`),
    ['narr', '', `Long tables. Open books. At the far end, between two pillars, one black and one white, there's an empty chair.`],
    ['hero', 'stern', `(You know that feeling, when somebody's reading over your shoulder?)`, () => dread(0.4, 3000)],
    ['blanche', 'stern', `Sweetheart.`, () => { sfx('thump'); setArt('stacks_blanche', 700); }],
    ['hero', 'shock', `Blanche! Don't DO that!`],
    ['blanche', 'calm', `Did you see anything? Is anything off? Anything fishy, anything at all?`],
    ['hero', 'stern', `No. Nothing. I've got a bad feeling about how empty it is, that's all. It's a library, it's broad daylight, and there's nobody in it.`],
    ['hero', 'stern', `But I haven't seen a thing.`],
    ['narr', '', `She isn't looking at you any more. She's looking past your shoulder.`, () => { view.hush = true; dread(0.6, 1800); }],
    ['blanche', 'gasp', `Then... who is that person behind you?`],
    ['narr', '', `You turn round.`],
    ['narr', '', `There's a woman in the chair. It was empty. A few seconds ago, it was EMPTY.`, () => { sfx('boom'); setArt('stacks_lady', 600); dread(0.75, 900); }],
    ['narr', '', `Long black hair, hanging all the way down over her face. A pale blue dress. White hands on the arms of the chair. She doesn't move.`, () => { view.hush = false; }],
    ...w('kaz', 'stern', `Mm. No. I was looking right at that chair.`), ...w('winnie', 'calm', `Nope. Nope, nope, nope.`), ...w('isabella', 'stern', `Nobody passed me. Nobody.`),
    ...w('john', 'stern', `She did not come in.`), ...w('grenkov', 'stern', `I did not hear her. Apprentice, I hear everything.`),
    ['narr', '', `You walk towards her, the ${partyNow().length > 1 ? 'three' : 'two'} of you, between the tables. The floor creaks under every step. She doesn't look up.`, () => focusArt(0.577, 0.4, 2, 5200)],
    ['blanche', 'calm', `I don't really need to go any closer.`],
    ['hero', 'stern', `Blanche...`],
    ['blanche', 'calm', `I already know what's going to happen, darling. So do you.`],
    ['narr', '', `She goes closer anyway. And the woman lifts her head.`],
    ['narr', '', `Her hair slides to one side. White skin. Small, dark, very neat stitches. Pale blue eyes, and the very beginning of a smile.`, () => { sfx('mirror'); setArt('irene', 900); view.focus = null; }],
    ['blanche', 'gasp', `Oh... Irene...`],
    ['narr', '', `Her voice comes apart in the middle of the name. Her hand goes up to her mouth. She's about to cry.`],
    ['hero', 'hurt', `Blanche. You don't have to...`],
    ['narr', '', `She breathes in through her nose. When the hand comes down again, there's a doctor behind it.`],
    ['blanche', 'stern', `Yes, I do. Get ready, sweetheart. She's getting up.`]],
  intro: '<em>She gets up out of the chair. Her feet don\'t make a sound.</em>',
  fight: () => { let shut = 0; const say = async (lines) => { view.live = true; await talk(lines); view.live = false; }; return { // (on the stage: no portraits)
    tips: { 1: [
      ['hero', 'stern', `(Same light. Same stitches. And the same nothing underneath, where a principle ought to be.)`],
      ['blanche', 'stern', `I'll patch you up, you hit her. Don't look at me like that, sweetheart. I'm FINE.`]] },
    onKnit: () => say([
      ['blanche', 'gasp', `Her stitches! Look! They're closing, all by themselves!`],
      ['hero', 'shock', `Her lips are moving. What's she saying?`],
      ['blanche', 'stern', `Numbers. She's counting them shut. If she gets to the end, we start all over again, darling.`],
      ['blanche', 'stern', `So give her EVERYTHING, now! Or make her lose count! Daze her, shut her up, I don't care how!`],
      ...w('winnie', 'smug', `Shut her up? I've got a ROOM for that!`), ...w('kaz', 'calm', `Mm. Everything. I can do that. Once.`), ...w('isabella', 'stern', `One stroke, then. A good one.`), ...w('john', 'stern', `I will interrupt her.`), ...w('grenkov', 'stern', `It is rude to interrupt. Interrupt her, apprentice.`)]),
    onRenew: async () => { if (shut++) return;
      await say([
        ['hero', 'shock', `She's good as new! We did all of that for NOTHING?`],
        ['blanche', 'stern', `Not for nothing. It's going through the same holes, sweetheart. It won't hold as well the second time.`],
        ['blanche', 'stern', `She'll do it every time, though. Get her down there again, and this time, keep something back for the end.`]]); } }; },
  won: () => [
    ['narr', '', `She sinks to her knees, and her hair comes down round her like a curtain.`],
    ['narr', '', `Then the light goes out, and it's only a library.`]],
  // nothing at all for a while; and then outside
  dark: async () => {
    menu('', []); vnHide(); view.hush = true;
    const d = await blackIn(1700); clearStage('avenue', { art: null, focus: null }); log('', true); await sleep(1600);
    setArt('burial', 1); await sleep(700); blackOut(d, 3200, false); await sleep(2400); view.hush = false;
  },
  after: () => [
    ['narr', '', `Blanche won't let anybody else carry her.`],
    ['hero', 'hurt', `Blanche.`],
    ['blanche', 'calm', `It'd be nice to examine her. Properly, like the other one. Under a good light, with a notebook. She might tell us something.`],
    ['hero', 'stern', `But you're not going to.`],
    ['blanche', 'calm', `No, sweetheart. I'm going to give her a proper burial. Today. I've done it once, and I'll do it again, and this time she's going to stay there.`],
    ['blanche', 'calm', `If there's any of her still in there... if somebody's got hold of her soul, and they're hurting it, in any way at all, and I'd left her on a table for a week because she was INTERESTING...`],
    ['blanche', 'calm', `I wouldn't be able to live with myself.`],
    ['narr', '', `She moves her arm a little, so that Irene's head is resting on her shoulder.`],
    ...w('john', 'calm', `I will say the words.`), ...(partyNow().includes('john') ? [['blanche', 'calm', `Thank you, John. Keep them short. She couldn't stand a long sermon.`], ['john', 'calm', `I know no other kind.`]] : []),
    ...w('winnie', 'calm', `I'll get flowers. Big ones. The silly kind.`), ...w('kaz', 'calm', `I'll walk with you, if that's all right. I don't have to say anything.`),
    ...w('isabella', 'calm', `Then I will walk in front. Nobody will stop you.`), ...w('grenkov', 'calm', `There is a good corner, under the lime tree. I will speak to the man with the keys.`),
    ['hero', 'stern', `Do you want me to come?`],
    ['blanche', 'calm', `No, darling. You go and be useful. I'd like to have a word with her on the way.`]],
  gone: 'blanche', bye: 'Blanche has gone to bury her friend. Her office is shut for the day.' },
  // he tries to work it out for himself, walking; Kaz rings: Mr. Grenkov wants everybody at his place. Isabella and John aren't there. Mr. Grenkov
  // has met the third one already, and tells you about it. No fight: then everybody goes looking for clues, and Blanche stays with the body
  3: { out: ['isabella', 'john'], gone: 'blanche', bye: 'Everybody has gone looking for clues. Blanche is busy with the new body: her office is shut for the day.', call: () => [
    ['narr', '', `Nobody rings. You lie there and wait for it, and nobody rings.`],
    ['hero', 'stern', `(Fine. Then today I'll do some looking of my own.)`],
    ['narr', '', `You take the notebook, a pen that nearly works, and the long way into town.`]],
  road: async () => {
    await arcPlace('avenue', 'The commercial district.');
    await talk([
      ['narr', '', `Shop windows, umbrellas, people in a hurry. You walk with the notebook open, and apologise to two lamp posts.`],
      ['hero', 'stern', `(Okay. What have they got in common? A girl in a school. A man who did tricks for coins. A doctor.)`],
      ['hero', 'stern', `(Nothing. Different ages, different jobs, different ends of town. I don't think any of them ever met.)`],
      ['hero', 'stern', `(So forget who they WERE. What about how we found them?)`],
      ['narr', '', `You turn back a page. The man behind his table, with everything laid out just so, one arm up and one arm down. Irene in her chair, exactly halfway between the black pillar and the white one.`],
      ['hero', 'stern', `(Nobody stands like that. Nobody sits like that. It's as if somebody had ARRANGED them.)`],
      ['narr', '', `You write that down and underline it. Then your phone rings.`, () => ring()],
      ['kazphone', 'calm', () => `Hi, ${S.name}. Sorry. Were you in the middle of something?`],
      ['hero', 'stern', `...Not any more. What's up?`],
      ['kazphone', 'calm', `Mm. Mr. Grenkov's calling everybody to his place. All the exorcists. Well, I'm calling. He's standing next to me, telling me how.`],
      ['kazphone', 'stern', `He says it's got something to do with the stitched-up people.`],
      ['hero', 'stern', `I'm on my way.`],
      ['narr', '', `You hang up, and you run. You don't wait for the bus. You overtake the bus.`]]); vnHide();
    await arcPlace('council', 'Mr. Grenkov\'s place.');
    await talk([
      ['narr', '', `Every candle in the room is lit. Mr. Grenkov and Blanche have the armchairs. Kaz has his arms folded. Winnie is leaning on the table, and she isn't even smiling.`],
      ['grenkov', 'stern', `Apprentice. You are out of breath. Good. It means that you understood the message.`],
      ['hero', 'stern', `Is this... everyone? Where are Isabella and John?`],
      ['grenkov', 'stern', `Isabella went out to investigate what is happening with these people. She has been away ever since.`],
      ['hero', 'shock', `By herself? Is she all right?`],
      ['grenkov', 'calm', `She has two swords and no patience. It is the city I would worry about.`],
      ['blanche', 'calm', `He's been looking at the door all morning, sweetheart.`],
      ['grenkov', 'squint', `It is a good door.`],
      ['grenkov', 'stern', `John was, unfortunately, out of reach.`],
      ['kaz', 'calm', `Mm. I left him a message. It's quite long. I kept apologising.`],
      ['narr', '', `Two empty places at the table. And then you think of a third.`],
      ['hero', 'stern', `What about Sayu? Why is she never around for any of this?`],
      ['narr', '', `Kaz looks at the candle for a moment. He doesn't seem worried. He seems used to it.`],
      ['kaz', 'smile', `Mm. She beats to her own drum. She always has.`],
      ['winnie', 'smile', `And it's a LOUD drum! Don't you worry about her. She'll show up when you least expect it, and when you need it the most!`],
      ['narr', '', `Rain. The walk home from work. Something behind you, and nobody else in the whole street. And then, out of nowhere, a hand.`, () => setArt('reach', 900)],
      ['hero', 'smile', `(...Yeah. That's exactly what she did.)`],
      ['grenkov', 'stern', `Apprentice. You are here also, I hope.`, must(() => setArt('council', 900))],
      ['hero', 'stern', `Yes. Sorry. I'm here.`],
      ['grenkov', 'stern', `Then I begin. I have been out searching, as I said I would.`],
      ['grenkov', 'calm', `It is not very hard to find one of these stitched-up weirdos, once you know that you are looking for them.`],
      ['winnie', 'smile', `He said "weirdos"!`],
      ['grenkov', 'stern', `This time, it was at the Central Raincourt Park.`]]); vnHide();
    await arcPlace('park_crowd', 'Central Raincourt Park, earlier.');
    await talk([
      ['grenkov', 'stern', `She was on a bench, under the trees. She was surrounded by people. But you could not miss her. She was much taller than any of them.`],
      ['grenkov', 'stern', `They stood around her, and they knelt, and they did not speak. It was as if they were waiting for orders.`],
      ['hero', 'stern', `She was controlling them?`],
      ['grenkov', 'stern', `Every one. So I did not fight her there. I provoked her, to make her follow me somewhere else.`],
      ['hero', 'stern', `Provoked her how?`],
      ['grenkov', 'calm', `I said something about the flowers. It does not matter. She did not move.`],
      ['grenkov', 'calm', `So I moved the others. Once you know how to make a barrier, it is an easy task. She was on the inside, with me. The people were on the outside.`],
      ['narr', '', `He says it the way other people talk about putting the bins out.`],
      ['grenkov', 'stern', `Then there were two of us, and it was quiet.`, () => setArt('park_lady', 1100)],
      ['grenkov', 'stern', `She tried it on me as well. She looked at me, and she smiled, and something knocked at the back of my head, very politely.`],
      ['hero', 'shock', `And?`],
      ['grenkov', 'calm', `And I was not at home. She could not quite do it. I have had a lot of practice with resisting such things. Perhaps I was the right person, at the right time.`],
      ['winnie', 'laugh', `Wow! You're REALLY good at this! I always forget that when I look at you!`],
      ['grenkov', 'squint', `Thank you. I think.`],
      ['kaz', 'calm', `Mm. I'd never have thought of that. Moving away first, to see if she'd follow. That's quite clever.`],
      ['grenkov', 'calm', `It is only manners. One does not start a fight in a crowd.`],
      ['blanche', 'stern', `And did you get anything out of it, Grigori? Anything we can use?`],
      ['grenkov', 'stern', `I tried to bring her here alive.`, () => setArt('grenkov_tells', 900)],
      ['grenkov', 'stern', `She was not heavy. She did not struggle. And as soon as we left the park, one step past the gate, she "died".`],
      ['hero', 'stern', `Died? From what?`],
      ['grenkov', 'stern', `From nothing. No wound, no reason. As the girl at the school dropped, with nobody touching her. As your showman did, and Blanche's friend, once they were beaten.`],
      ['narr', '', `Blanche looks at the candle.`],
      ['grenkov', 'calm', `I went out to bring back an answer. In the end, I have only brought in a corpse. Again.`]]); vnHide();
    await arcPlace('council', 'Mr. Grenkov\'s place.');
    await talk([
      ['narr', '', `For a while, nobody says anything. One of the candles gives up.`],
      ['blanche', 'stern', `Where is she?`],
      ['grenkov', 'stern', `In the back room. On the good table.`],
      ['blanche', 'calm', `Then I'm staying. I want to see her before anybody else has an idea. This one, I CAN look at.`],
      ['kaz', 'calm', `Mm. The rest of us could spread out. We'd cover more of the city that way.`],
      ['winnie', 'smile', `Ooh, yes! I'll take the rooftops!`],
      ['grenkov', 'stern', `Nobody said rooftops. Look for anything that is new. Anything that is where it should not be.`],
      ['hero', 'stern', `And if we find another one?`],
      ['grenkov', 'stern', `You do not go near it alone. Apprentice, that sentence was for you.`]]); vnHide();
  } },
  // the notes again, and a whole day of walking about with them; the last stop is the Town Hall, at night, in the rain, and it's shut. He
  // turns round to go home, and doesn't see what's behind him. Sayu does. The two of them fight it (only them: whoever else was in the
  // party is back afterwards), and then she's in
  4: { fixed: true, call: () => [
    ['narr', '', `The notebook is still open on your chest when you wake up. It's the first thing you see. It's the last thing you saw, too.`],
    ['hero', 'stern', `(Okay. From the top. The girl. The Showman. Irene. The woman in the park.)`],
    ['hero', 'stern', `(Somebody put them there. So let's go and look at "there".)`]],
  road: async () => {
    if (!S.fin.mates) { S.fin.mates = partyNow(); applyParty([]); } // (on his own today; who was with you, for afterwards)
    await arcPlace('cassian', 'St. Cassian\'s College, in the morning.');
    await talk([
      ['narr', '', `You start where it started. The porter remembers you. He'd rather not.`],
      ['narr', '', `Lessons, bells, somebody practising the violin badly. The toilets on the first floor have a new door. Nobody uses them.`]]); vnHide();
    await arcPlace('market', 'The market, downtown.');
    await talk([
      ['narr', '', `Apples. Flowers. A ring of chalk on the stones, nearly washed away, where a folding table stood.`],
      ['narr', '', `You stand in the middle of it and put one arm up and one arm down. A lady selling honey asks if you're all right.`],
      ['hero', 'stern', `Research.`]]); vnHide();
    await arcPlace('stacks', 'The library.');
    await talk([
      ['narr', '', `The chair is still there, between the two pillars. You measure it with your feet. It's exactly in the middle.`],
      ['hero', 'stern', `(I knew it would be. I don't know why I knew.)`]]); vnHide();
    await arcPlace('avenue', 'The commercial district, in the afternoon.');
    await talk([
      ['narr', '', `The park, where the bench is just a bench. The river, both sides of it. Every alley with a lamp that doesn't work.`],
      ['narr', '', `Lunch is an apple. So is dinner.`]]); vnHide();
    await arcPlace('vellgate', 'The Vellgate, after dark.');
    await talk([
      ['narr', '', `The trains come in, and the trains go out, and nobody on them has any stitches.`],
      ['hero', 'stern', `(One more. One more place, and then home.)`]]); vnHide();
    const d = await blackIn(1600); clearStage('townhall', { art: null, focus: null }); setArt('townhall', 1); log('The Town Hall, late at night.', true); await sleep(700); sfx('thunder');
    blackOut(d, 2600, false); await sleep(2400);
    await talk([
      ['narr', '', `By the time you get to the Town Hall, the rain is coming down as if somebody up there had a grudge.`],
      ['narr', '', `The square's empty. The big clock says it's nearly midnight, and it sounds disappointed about it.`],
      ['hero', 'hurt', `(I'm so tired. My feet hurt. My HAIR hurts.)`],
      ['hero', 'stern', `(This should be the last one, I think. And then it's home, and dry socks.)`],
      ['narr', '', `You go up the steps and try the door, just in case. Then you see the little brass sign. "Open 9 to 5."`],
      ['hero', 'hurt', `(...Shut. Of course it's shut. It's the middle of the night.)`],
      ['hero', 'stern', `(I don't know what I thought I'd find. I just... I really wanted it to be here.)`]]);
    view.still = true; setArt('townhall_turn', 1400); await sleep(900);
    await talk([
      ['hero', 'stern', `(Well. Fair enough. I wouldn't let me in either. I'll come back in the morning.)`],
      ['narr', '', `You pull your hood up, and turn round.`]]); vnHide();
    // three pictures of him walking away, a third of the screen at a time, and what's behind him a little closer in each. Slowly
    log('', true); menu('', []); dread(0.15, 5000);
    const e = await blackIn(1600); setArt('townhall_walk1', 1); await sleep(900); blackOut(e, 2600, false); await sleep(3400);
    await talk([['hero', 'stern', `(Dry socks. Toast. Bed. In that order.)`]]); vnHide();
    dread(0.3, 5000); setArt('townhall_walk2', 2600); await sleep(4200);
    await talk([['hero', 'stern', `(...Do I have any bread?)`]]); vnHide();
    dread(0.42, 4500); setArt('townhall_walk3', 3000); await sleep(4600);
    sfx('sting'); await sleep(500);
    clearStage('nowhere', { art: null, focus: null, still: true, hush: true }); // his face, and nothing else
    await talk([['hero', 'shock', `Wha-`]]); vnHide();
    await sayuKick();
    await talk([
      ['sayu', 'happy', `Hiii! Miss me?`],
      ['hero', 'shock', `S-Sayu?!`],
      ['sayu', 'smile', `That's TWO! Two times I've saved your life now! I'm keeping count. At five, you owe me an orange tree.`],
      ['hero', 'stern', `How did you... Where did you come FROM?`],
      ['sayu', 'happy', `Up! ...And look at YOU! An oath, and a principle, and everything! I leave you alone for five minutes, and you go and get all full of principles!`],
      ['hero', 'smile', `It's just the one.`],
      ['sayu', 'smile', `That's how it starts!`],
      ['narr', '', `Behind her, the paving stones move. Something very big is getting up, and it isn't in a hurry.`, () => { sfx('thump'); quake(420, 7); dread(0.45, 900); }],
      ['sayu', 'stern', `Ooh. I kicked him REALLY hard, too. This guy's pretty strong.`],
      ['hero', 'stern', `White skin. Stitches. He's another one of them.`],
      ['sayu', 'smile', `No idea what that means! Tell me after. So? You and me again, like old times?`],
      ['hero', 'grin', `Like old times. You're going to stand at the back and shout?`],
      ['sayu', 'grin', `Nope! This time, I'm not holding back.`]]); vnHide(); menu('', []);
    applyParty(['sayu']); fullHeal(); drawHud();
    // and round him, the light they all have
    view.pale = { t0: clock(), at: [0.5, 0.45] }; sfx('mirror'); await sleep(1500); paleWhite(0, 1, 1300); await sleep(1500);
    await arcFight(4); if (view.pale) view.pale.out = view.pale.out || clock();
    await sleep(900); await arcPlace('townhall', 'Outside the Town Hall. It\'s still raining.');
  },
  intro: '<em>He picks up his axe as if it weighed nothing. The rain runs off it, and off him.</em>',
  fell: () => [['narr', '', `You're on your back in a puddle. Something golden is between you and the axe, and it's bending.`], ['sayu', 'stern', `Nope! Not today! Up, up, UP! That one didn't count!`]],
  fight: () => ({ tips: { 1: [
    ['sayu', 'smile', `Quick tour! I'm Harmonia, and me and Cahetel do EVERYTHING together. So!`],
    ['sayu', 'smile', `Wing Shield: I put a wing round one of us, and the first hit that lands does nothing. Zero!`],
    ['sayu', 'smile', `Angel Down: healing. You, me, whoever. You've had that one. You were on the floor.`],
    ['sayu', 'happy', `Heaven's Punishment: I go up. Then I come down. On HIM.`],
    ['sayu', 'grin', `And Angel's Grace: everybody hits harder and gets hurt less. I'm a genius! Go, go, go!`]] } }),
  after: () => [
    ['narr', '', `He goes down like a building. The light goes with him, and then it's just the rain, and a big old man on the steps who could almost be asleep.`],
    ['sayu', 'happy', `WOO! Did you SEE that? We're so GOOD at this!`],
    ['hero', 'smile', `You had WINGS.`],
    ['sayu', 'grin', `I know! They're great, aren't they? Hard on jackets.`],
    ['hero', 'stern', `Sayu, where have you BEEN? Everybody's been asking. Well, I've been asking. Kaz just shrugs.`],
    ['sayu', 'smile', `Oh, you know! Here and there! Mostly there!`],
    ['hero', 'stern', `Where's "there"?`],
    ['sayu', 'happy', `It's like here, but further! Do you want a bit of orange?`],
    ['narr', '', `She has an orange. You didn't see where it came from. You have a feeling that's all the answer you're getting.`],
    ['sayu', 'smile', `Your turn. Who's the big guy, and why's he full of string?`],
    ['narr', '', `So you tell her, sitting on the steps under the big door. The girl at the school. The Showman, and Irene, and the woman in the park. The needlework. The light. One a day.`],
    ['narr', '', `She stops chewing about halfway through. She doesn't start again.`],
    ['sayu', 'stern', `...Somebody's doing this to people? On PURPOSE?`],
    ['hero', 'stern', `On purpose, and in order. That's what I think. I just can't work out what order.`],
    ['sayu', 'stern', `Right. That's it, then. I'm in.`],
    ['hero', 'smile', `Just like that?`],
    ['sayu', 'smile', `Just like that! You need all the help you can get, and I'm the BEST help. Ask anyone! Ask me!`],
    ['hero', 'smile', `Mr. Grenkov's going to be so happy.`],
    ['sayu', 'happy', `He's going to make me do a week of PRACTICE!`],
    ['hero', 'stern', `...That's one more for Blanche, then. She's running out of tables.`],
    ['sayu', 'smile', `Hang on. One MORE? You've fought other ones like him?`],
    ['hero', 'stern', `Three of them. But this one was the strongest, by far.`],
    ['sayu', 'happy', `THREE! Look at you! I pick you up off the pavement ONE time, and now you go round beating up the scary ones!`],
    ['hero', 'grin', `I had a good teacher.`],
    ['sayu', 'grin', `You did! And Mr. Grenkov helped a bit, too!`],
    ['hero', 'stern', `Do you want the feet, or the heavy end?`],
    ['sayu', 'smile', `...You're the one with the principles!`]],
  // black, and what happened next
  end: async () => {
    vnHide(); menu('', []); const d = await blackIn(1800);
    clearStage('dark', { art: null, focus: null }); log('', true); blackOut(d, 600, false); await sleep(700);
    await talk([
      ['narr', '', `It takes the two of you most of an hour to get him to Stillwater Lane, in a wheelbarrow you're going to return. It's a very quiet hour, for anybody walking with Sayu.`],
      ['narr', '', `Blanche opens the door in her dressing gown. She looks at the wheelbarrow, and then at who's pushing it, and she hugs Sayu for so long that the rain gets in.`],
      ['narr', '', `Then she turns on the good lamp, puts her gloves on, and sends you both home to bed.`],
      ['narr', '', `Sayu walks with you as far as the corner. "See you tomorrow!" she shouts, from much further away than she ought to be.`],
      ['narr', '', `You look up at the rooftops. You go home. You do have bread.`]]); vnHide();
    const F = S.fin, back = F.mates || []; delete F.mates; F.seen[4] = 1; S.seen.sayuIn = 1; applyParty(back); S.day.home = 0; S.day.t = 3; fullHeal(); save();
    await popup({ kicker: 'A new party member', title: 'Sayu Hirano', stamp: '✦', html: `${prIcon('harmonia')} <b>Harmonia.</b> She can come with you from now on, on missions and in free battle.<br><br>A shield, a cure, a kick from a great height and a blessing: she goes well with anybody.` });
    endDay();
  } },
};
// she comes out of nowhere, and he stays there for a while: white, the blow, and then very slowly closer to where it landed
async function sayuKick() {
  view.hush = true; menu('', []); await sleep(260); sfx('swish'); await sleep(170);
  view.focus = null; sfx('boom'); sfx('crit'); glow(1500, 'white'); setArt('sayu_kick', 500); view.live = false; if (view.dread) dread(0, 300);
  quake(1100, 20); focusArt(0.66, 0.34, 1.32, 6500); await sleep(420); sfx('thud'); sfx('slowmo'); quake(800, 10); await sleep(2700);
  await talk([
    ['narr', '', `A heel. That's all you see. It comes in from somewhere above the lamp posts, and it hits the side of his head like a bell being rung with a car.`],
    ['narr', '', `For a moment nothing moves. Not him, not you, not the rain.`]]); vnHide();
  view.hush = false; sfx('thunder'); sfx('boom'); quake(1000, 16); await sleep(700); // and then he goes
  view.focus = null; view.still = false; setArt('sayu_wink', 1200); await sleep(1300);
}
async function arcStory(n) {
  const A0 = ARC[n], T = ARC_STORY[n];
  if (T.out) { applyParty(partyNow().filter((id) => !T.out.includes(id))); if (S.day.mate && T.out.includes(S.day.mate.who)) S.day.mate = null; save(); } // nowhere to be found all day (NEXT.away)
  await talk(T.call()); vnHide();
  if (T.road) await T.road();
  if (T.end) { await talk(T.after()); return T.end(); } // (the fourth: it goes on until bedtime)
  if (T.party) { menu('', []); await new Promise((ok) => partyPick(ok, T.party)); }
  if (!T.look) return arcDone(n); // somebody else has been there already
  await arcPlace(A0.art, `${A0.where}.`);
  await talk(T.look()); vnHide(); await arcLight(n); await arcFight(n); if (view.pale) view.pale.out = view.pale.out || clock();
  view.live = true; // (what's said over him is said on the stage, so you can see him: battle() and the next place turn it off again)
  if (T.won) { menu('', []); await sleep(700); await talk(T.won()); vnHide(); }
  if (T.coda) { await sleep(500); await talk(T.coda()); vnHide(); }
  if (T.dark) await T.dark(); else await arcPlace('clinic', 'Blanche\'s office, later.');
  await talk(T.after()); vnHide();
  arcDone(n);
}
// the morning's story is over: the rest of the day is yours
function arcDone(n) {
  const T = ARC_STORY[n]; menu('', []);
  S.fin.seen[n] = 1; S.day.home = 0;
  if (T.gone) { applyParty(partyNow().filter((id) => id !== T.gone)); if (S.day.mate && S.day.mate.who === T.gone) S.day.mate = null; } // she's busy for the rest of the day (NEXT.away)
  save();
  spend(1, T.bye);
}
// the end of a day like that, at home, before you sleep (city.js endDay()): what's done and said that night, by the day it was
const ARC_NIGHT = {
  // he writes it all down, and tells everybody
  1: async () => {
    await talk([
      ['narr', '', `Home. You take one shoe off. Then you find a notebook with a few pages left in it, before the day starts to go blurry.`],
      ['hero', 'stern', `(Okay. Everything I saw. Even the stupid bits.)`]]); vnHide();
    await popup({ kicker: 'In your notes', title: 'The Showman', stamp: '✎', html: `<span class="jot"><i>Dead for months. EVERYBODY could see him, not just us.</i><i>White skin, neat stitches, that white light. Like the girl from the school.</i><i>No principle. Same as her. But we could hurt him. Nothing hurt her. Why?</i>
      <i>At least four people, Blanche says. One was Purrsec's cup guy.</i><i>Cup, knife, coin, stick. Always that order. One arm up, one down.</i><i>Who SEWS like that?</i></span>` });
    await talk([
      ['narr', '', `Then you tell everyone what happened today. All the exorcists, one after another, until your thumbs hurt. Mr. Grenkov hasn't got a phone, so Kaz promises to take it to him with his tea.`],
      ['hero', 'stern', `(There. Now everybody knows as much as I do. Poor things.)`],
      ['narr', '', `You mean to take the other shoe off. You're asleep before you get to it.`]]);
  },
  // Blanche, after the burial
  2: async () => {
    await talk([
      ['narr', '', `You're halfway under the blanket when the phone rings.`, () => ring()],
      ['blaphone', 'calm', `It's only me, sweetheart. Did I wake you?`],
      ['hero', 'stern', `No. How did it go?`],
      ['blaphone', 'calm', `It was small. It was nice. The sun came out for about a minute, right at the end. She'd have said that was showing off.`],
      ['hero', 'stern', `And how are you?`],
      ['narr', '', `She thinks about it. You can hear the spoon going round in the cup again.`],
      ['blaphone', 'calm', `I've been better, darling. I keep wanting to ring her up and tell her about it. Isn't that silly?`],
      ['hero', 'hurt', `It isn't silly.`],
      ['blaphone', 'calm', `Anyway. That isn't why I rang. I've been to see Grigori. He's stepping in: from tomorrow, he's going to help with the searches himself.`],
      ['hero', 'shock', `Mr. Grenkov? Out in the street? On purpose?`],
      ['blaphone', 'calm', `He's already found his good hat. If he finds anything, he'll let you know. You, and all the other exorcists.`],
      ['hero', 'stern', `He hasn't got a phone.`],
      ['blaphone', 'smile', `I did mention that. He said, "I will let them know," in that voice. So I expect he will.`],
      ['blaphone', 'calm', `Get some sleep, sweetheart. Both shoes off. ...And thank you. For today.`],
      ['hero', 'stern', `Goodnight, Blanche.`],
      ['narr', '', `She doesn't hang up straight away. Neither do you.`]]);
  },
  // a day of looking, and what he makes of it
  3: async () => {
    await talk([
      ['narr', '', `Home. You've been up and down half of Raincourt today, and so has everybody else. Nobody has found another one. Winnie has found a very good hat.`],
      ['hero', 'stern', `(Notebook. Before I forget which street was which.)`]]); vnHide();
    await popup({ kicker: 'In your notes', title: 'The woman in the park', stamp: '✎', html: `<span class="jot"><i>Taller than anybody. She got inside people's heads. Not Mr. Grenkov's.</i><i>He insulted her FLOWERS and she still wouldn't leave.</i><i>One step out of the park, and she dropped. No reason.</i>
      <i>The Showman and his table. Irene and her chair. Her and her bench.</i><i>They didn't wander in. Somebody PLACED them there. Most likely.</i><i>So who is doing the placing, and why?</i></span>` });
    await talk([
      ['hero', 'stern', `(If somebody's placing them, then there's a reason. An order to it. Something that makes it THESE people, in THESE places.)`],
      ['hero', 'stern', `(There's a pattern here. I just can't see it yet. And if I could... I think that could be the key to all of this.)`],
      ['narr', '', `You fall asleep with the pen in your hand. In the morning, there'll be a line on your face, and it won't be a clue.`]]);
  },
};
// ---- the morning after the Town Hall: the last quiet one. The game says what's coming, and gives him all the time he wants to get ready: Blanche's and
// Purrsec's cost nothing, the save can be copied to another slot, and nothing happens until he goes home (S.fin.prep: 1 while it lasts)
const arcPrepOn = () => !!(S && S.fin && S.fin.prep);
async function arcPrep() {
  const F = S.fin, first = !F.prep;
  if (first) {
    await talk([
      ['blaphone', 'calm', `Good morning, sweetheart. Did you two get dry? Did you EAT?`],
      ['hero', 'smile', `I had toast.`],
      ['blaphone', 'calm', `I've been up with your big man all night. He's better made than the last one. They all are. Whoever's doing this is getting stronger, darling. I can feel it, every time he finishes one.`],
      ['hero', 'stern', `One a day. So there'll be another one today.`],
      ['blaphone', 'stern', `And tomorrow. And the day after. So before you go anywhere, you come and see me. Bandages. Pills. A proper look at that shoulder. And ring that grumpy girl with the knives.`],
      ['hero', 'stern', `(She's right. Once this starts, I don't think I'll get a day off.)`]]); vnHide();
    F.prep = 1; S.day.home = 0; S.day.t = 0; save();
    await popup({ kicker: 'Before you go on', title: 'Get ready', stamp: '!', html: `<b>From here on, things can get very tricky if you're careless</b>, and there may be no going back for a long stretch: no shops, no missions, no days off.<br><br>
      <b>Save in more than one slot.</b><br><b>Spend your points:</b> attributes and abilities (☰).<br><b>Stock up</b> at Blanche's and Purrsec's. Today, it takes no time at all.<br><br>When you're ready, go <b>home</b>. That's where it starts.` });
    await A.dress(S.outfit);
  }
  const d = await blackIn(1000); cityMap('Take your time. When you\'re ready, go home.'); blackOut(d, 1200, false);
  try { localStorage.setItem(slotKey(SLOT) + '-night', JSON.stringify(S)); } catch (e) { /* storage full: arcBack() copes */ } // where the end of the world sends you back to
}
// what's still worth doing before going home (the button on the map, and what the front door asks)
const arcTodo = () => [S.pts > 0 || pending('hero') ? 'You have <b>points to spend</b> (☰).' : S.apts > 0 ? 'You have <b>ability points to spend</b> (☰).' : '', S.fin.copied || SLOT === 'wip' ? '' : 'This game is only in <b>one save slot</b>.'].filter(Boolean);
async function arcCopy() {
  if (SLOT === 'wip') return popup({ kicker: 'Save slots', title: 'Only a preview', body: 'The preview has a save of its own. In a real game, you pick another slot here, and this one is copied into it.' });
  const n = await popup({ kicker: 'You\'re in slot ' + SLOT, title: 'Copy this game', html: slotList().filter((x) => x.n !== SLOT).map(({ n: k, s }) => `<b>Slot ${k}:</b> ${s ? `${esc(s.name)}, ${slotLine(s)}` : 'empty'}`).join('<br>'),
    buttons: slotList().filter((x) => x.n !== SLOT).map(({ n: k, s }) => ({ label: `Slot ${k}${s ? '' : ' (empty)'}`, primary: !s, value: k })).concat([{ label: 'Back', value: 0 }]) });
  if (!n) return;
  const old = loadSave(n);
  if (old && !(await popup({ kicker: `Slot ${n}`, title: 'Copy over this one?', body: `This replaces ${old.name}'s game (${slotLine(old)}).`, buttons: [{ label: 'Replace it', primary: true, value: true }, { label: 'Keep it', value: false }] }))) return arcCopy();
  try { S.fin.copied = 1; save(); const j = JSON.stringify(S); localStorage.setItem(slotKey(n), j); localStorage.setItem(slotKey(n) + '-night', j); sfx('up'); log(`Copied to slot ${n}. You're still playing in slot ${SLOT}.`); } catch (e) { S.fin.copied = 0; report('no room to copy the save'); log('There was no room to copy it.'); }
  drawMap();
}
async function arcHome() { // home, and there's no way back out
  const todo = arcTodo();
  if (!(await popup({ kicker: 'Home', title: 'Ready?', html: `${todo.length ? todo.join('<br>') + '<br><br>' : ''}Once you go in, it begins, and there may be no going back for a long time. No shops until it's over.`, buttons: [{ label: 'I\'m ready', primary: true, value: true }, { label: 'Not yet', value: false }] }))) return;
  const F = S.fin, d = await blackIn(1500); mapOff();
  Object.assign(F, { prep: 0, open: 1, n: ARC_FREE, day: S.day.n, guess: '' }); S.day.home = 1; S.day.t = 0; if (S.task && !S.task.at) S.task = null; fullHeal(); drawHud(); save();
  clearStage('room', { art: null }); setArt('morning', 1); log(`<b>Day ${S.day.n}. Home.</b>`, true); blackOut(d, 1600, false); await sleep(1300);
  await arcDay();
}

// ---- a day of it, from the fifth to the twentieth: his notes; what he thinks they are; if he hasn't got it, somebody rings about another one; out of the
// door, and who's coming; the fight; something he notices; to Blanche's with it; and home. The game can be closed anywhere: it picks up at the last step
// done (guess: the day of the last answer; by: who's rung so far; seen: the ones he's dealt with)
async function arcDay() {
  const F = S.fin, n = F.n, C = arcNow();
  S.day.home = 1; save(); view.dread = null;
  if (F.told < n) { F.told = n; save(); const news = n > ARC_FREE && ARC[n - 1].next; if (news) { await talk(news()); vnHide(); } }
  if (!arcSpent()) {
    await new Promise((ok) => { menu('Home', [{ label: 'Open the notebook', help: 'Go through everything you know. Your party, bag and abilities are in ☰.', on: () => { menu('', []); ok(); } }]); quitOk = true; }); // (somewhere to stop, and to use the ☰ menu)
    await talk(ARC_THINK[(n - ARC_FREE) % ARC_THINK.length]()); vnHide();
    await arcNotes();
    const said = await arcAsk();
    if (!arcOn() || S.fin !== F) return;
    const r = said === null ? { k: 'pass' } : arcJudge(said);
    F.guess = arcPeriod(); if (!['right', 'pass', 'empty'].includes(r.k)) F.wrong.push(said.trim()); save();
    if (r.k === 'right') return arcSolved();
    if (r.say) { await talk(r.say); vnHide(); }
    if (r.clue) await arcHint(r.clue);
  }
  await talk(arcCall(C)); vnHide(); menu('', []);
  const d = await blackIn(1200); clearStage('avenue', { art: null, focus: null }); setArt('cityday', 1); log('On your way.', true); blackOut(d, 1200, false); await sleep(900); // out of the door, and then who with
  await new Promise((ok) => partyPick(ok, { kicker: C.where, title: 'Who\'s coming with you?' }));
  await arcPlace(C.art, `${C.where}${C.dark ? ', after dark' : ''}.`);
  await talk(C.look()); vnHide(); await arcLight(n); await arcFight(n); if (view.pale) view.pale.out = view.pale.out || clock();
  F.seen[n] = 1; save(); view.live = true; menu('', []); await sleep(600);
  await talk([['narr', '', byDay([`Then the light goes out, the way it always does, and it's very quiet.`, `And it stops. They all just stop, like a clock. The light goes last.`, `The light goes. What's left is very still, and a lot smaller than it was.`])], ['hero', 'stern', byDay([`(...Hang on.)`, `(Wait. Look at that.)`, `(That's odd.)`])]]); vnHide();
  await popup({ kicker: 'Something you noticed', title: C.name, body: C.clue, stamp: '✎', foot: 'It\'s in your notes.' });
  await arcPlace('clinic', 'Blanche\'s office, later.');
  await talk(arcDrop(n)); vnHide(); fullHeal(); glow(1900, 'green'); drawHud(); log('Blanche sees to everybody before she lets you go. <b>Full HP and SP.</b>'); await sleep(1700);
  S.day.t = 3; save(); endDay();
}
const ARC_THINK = [
  () => [['hero', 'stern', `(Okay. From the top. Everything I know.)`], ['narr', '', `You find a clean page.`]],
  () => [['narr', '', `Tea. Pen. Notebook. The cover's coming off.`], ['hero', 'stern', `(There's a pattern. There HAS to be. Who, where, and how they're standing.)`]],
  () => [['hero', 'stern', `(If somebody showed me all of this at once, I'd know what it was. I'm sure I would.)`], ['narr', '', `You write it all out again, from the beginning. It helps a bit.`]],
  () => [['narr', '', `You draw them this time. Little stick people, one after another, right across two pages.`], ['hero', 'stern', `(I've seen this before. Not them. THIS. Where have I seen this?)`]],
];
// everything he knows so far, written out: what they share, the places, and what he noticed about the last few
function arcNotes() {
  const F = S.fin, seen = Object.keys(F.seen).map(Number).sort((a, b) => a - b), late = seen.filter((n) => ARC[n].clue).slice(-3);
  return popup({ kicker: `In your notes · ${seen.length} of them, and the girl`, title: 'What I know', stamp: '✎', html: `<span class="jot"><i>White skin. Small, neat stitches. The same hand, every time.</i><i>Each one's made of several people. No principle at all.</i><i>One a day. The girl was first, and nothing could hurt her.</i>
    <i>They don't wander in. Somebody PLACES them, and sets everything out round them.</i><i>They stay where they're put. One step outside the park, and she dropped.</i><i>Where: the toilets at St. Cassian's, ${seen.map((n) => lower(ARC[n].where.split(',')[0])).join(', ')}.</i>
    ${late.map((n) => `<i>${esc(ARC[n].name)}: ${esc(ARC[n].clue)}</i>`).join('')}</span>`, buttons: [{ label: 'So what are they?', primary: true, value: true }] });
}
const lower = (t) => t.replace(/^The /, 'the ');
async function arcHint(key) { // close: something somebody said comes back to him
  const F = S.fin, k = !F.clues.includes(key) ? key : pick(Object.keys(ARC_CLUES).filter((x) => !F.clues.includes(x))); if (!k) return;
  F.clues.push(k); save(); sfx('up');
  await popup({ kicker: 'That reminds you of something', title: 'You\'re getting warmer', html: ARC_CLUES[k].t, foot: 'It\'s in your notes.' });
}
// who rings about today's: anybody but whoever it was last. Mr. Grenkov hasn't got a phone, so he uses somebody else's
const ARC_CALLS = {
  kaz: [['kazphone', 'calm', [`Hi. Sorry, it's me. There's another one.`, `Mm. Hi. Did I wake you? It's about... you know. One of them.`, `Hello. I'd have texted, but it felt rude. There's another one.`]], ['kazphone', 'calm', (at) => `${at}. I'd go now, if I were you. ...Mm. You're already putting your shoes on. Sorry.`]],
  isabella: [['isaphone', 'stern', [`Another one has been seen.`, `Are you awake? Good. There is another.`, `I will be brief. It has happened again.`]], ['isaphone', 'stern', (at) => `${at}. Be quick, and be careful. In that order.`]],
  winnie: [['winphone', 'smile', [`Guess what! No, don't guess, it's horrible. There's another one!`, `Hiii! It's me! It's bad!`, `Knock knock! It's another stitchy person! That's the whole joke!`]], ['winphone', 'smile', (at) => `${at}! Bring me something back! Not one of THEM!`]],
  john: [['johnphone', 'stern', [`It is John. There is another.`, `Good morning. That is the end of the good news.`, `It is John. You know why I am calling.`]], ['johnphone', 'calm', (at) => `${at}.`], ['narr', '', () => `He's hung up. For John, that was a long call.`]],
  blanche: [['blaphone', 'calm', [`Sweetheart, have you eaten? Eat something. There's another one.`, `It's only me, darling. I'm afraid it's happened again.`, `Good morning, sweetheart. I've just cleared a table. I think we'll need it.`]], ['blaphone', 'calm', (at) => `${at}. And take a COAT.`]],
  sayu: [['phone', 'happy', [`Good MORNING! Bad news!`, `Wakey wakey! There's another one! I saw it from a roof!`, `It's me! Your favourite! We've got a stitchy one!`]], ['phone', 'grin', (at) => `${at}! I'd race you, but I'd win!`]],
};
const ARC_GRENKOV = [ // whose phone it is, what you say, and how he came by it
  [`It's Kaz.`, `Morning, Kaz!`, `KAZ IS NOT HERE.`, `Mr. Grenkov?! What have you done with Kaz?`, `He is making tea. He left his telephone on the table, and it was buzzing at me, so I pressed it until it stopped. Now there is you.`],
  [`It's Winnie. Her picture comes up. She's pulling a face.`, `Hiii, Winnie!`, `Do not "hiii" me.`, `AAH! Mr. Grenkov?! Why have you got Winnie's phone?`, `She is on a roof. She threw it down to me, so that it would not get wet. I do not know what I have done to deserve it.`],
  [`It's Blanche. You answer with your mouth full.`, `Mmf?`, `APPRENTICE.`, `AAH! ...That was my toast. Why are you on Blanche's phone?!`, `Dr. Abelard is driving. She says that I must hold it, and speak normally. THIS IS NORMALLY.`],
];
function arcCall(C) {
  const F = S.fin, by = F.by || [], count = (id) => by.filter((x) => x === id).length, ids = [...Object.keys(ARC_CALLS), 'grenkov'].filter((id) => id !== by[by.length - 1]), least = Math.min(...ids.map(count));
  if (F.called !== F.n) { F.by = by.concat(pick(ids.filter((id) => count(id) === least))); F.called = F.n; save(); }
  const who = F.by[F.by.length - 1], k = F.by.filter((x) => x === who).length - 1, lead = ['narr', '', C.lead], up = () => ring();
  if (who === 'grenkov') { const [ph, hi, boo, huh, why] = ARC_GRENKOV[k % ARC_GRENKOV.length];
    return [['narr', '', `Your phone rings. ${ph}`, up], ['hero', 'smile', hi], ['grenphone', 'stern', boo, () => { sfx('thump'); quake(380, 7); }], ['hero', 'shock', huh], ['grenphone', 'squint', why], ['hero', 'stern', `...You scared the life out of me.`],
      ['grenphone', 'stern', `Good. You will need to be awake. There is another one.`], lead, ['grenphone', 'stern', `${C.where}. Go. ...How does one make this stop? Apprentice? It is still`], ['narr', '', `Click.`]]; }
  const [open, ...rest] = ARC_CALLS[who];
  return [['narr', '', `The phone. Of course.`, up], [open[0], open[1], open[2][k % open[2].length]], lead, ...rest.map(([w0, m, f]) => [w0, m, f(C.where)])];
}
// at Blanche's, with today's one. She's running out of room, and out of time
const ARC_DROPS = [
  [`Put it down there, sweetheart. Gently. ...Same stitches. Same hand.`, `Same everything.`, `Nearly. Every one of them's a bit better made than the one before.`],
  [`On the end table, darling. Mind the cat. It isn't mine. It just comes to look at them.`, `Anything?`, `Several people. No principle. A very neat knot. I could have written that before you came in.`],
  [`You're late. I was starting to worry. Are you hurt? Show me.`, `I'm fine. Is it the same as the others?`, `It's the same as the others. Sit down anyway.`],
  [`I'm out of tables, sweetheart. I've started on the floor.`, `Is he still getting stronger?`, `I can feel it in my teeth. Every single time.`],
  [`Another one. ...I used to like mornings, you know.`, `We'll work it out.`, `I know we will. I'd just like it to be soon, darling.`],
  [`He isn't making mistakes any more. Look at that. You can hardly see the thread.`, `So he's nearly there.`, `He's nearly there. If you've got an idea, any idea at all, now would be lovely.`],
  [`Grigori came by. He stood there and looked at all of them for an hour. He didn't complain about anything.`, `...That bad?`, `That bad, sweetheart.`],
];
const arcDrop = (n) => { const i = n < 9 ? (n - ARC_FREE) % 3 : n < 14 ? [3, 4, 1][(n - 9) % 3] : [5, 6, 4][(n - 14) % 3], [a, b, c] = ARC_DROPS[i], deep = n >= 14 ? 'stern' : 'calm'; return [['blanche', deep, a], ['hero', 'stern', b], ['blanche', deep, c]]; };
// at home, that night, once it's a day like all the others
const arcEvening = () => talk(byDay([
  [['narr', '', `Home. You put the notebook next to the couch, where you can reach it. Just in case.`]],
  [['narr', '', `You eat standing up, looking at the drawings. You fall asleep still looking at them.`]],
  [['narr', '', `You lie there going through them in order, the way other people count sheep. It doesn't help. Then it does.`]],
  [['narr', '', `Boots off. Lamp off. Somewhere out there, somebody very neat is threading a needle.`]],
]));

// ---- saying what you think. arcJudge(what they typed): { k: 'right' | a near miss (ARC_NEAR) | 'empty' | 'no' }
const arcWords = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// one slip away: a letter wrong, missing, doubled, or two swapped
function arcSlip(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const ra = a.slice(i), rb = b.slice(i);
  return ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1) || (ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2));
}
const arcRight = (t) => t.split(' ').some((x) => (x.length >= 5 && x !== 'arcane' && ['tarot', 'tarots', 'arcana', 'arcanas', 'arcanum'].some((k) => arcSlip(x, k)))) || /\bmajor arcan/.test(t);
// near misses: what sets them off, what he thinks, and which clue it reminds him of (ARC_CLUES)
const ARC_NEAR = [
  ['names', /\b(the fool|magicians?|(high )?priestess|empress|emperor|hierophant|hermit|temperance|wheel of fortune|hanged man|chariot|lovers)\b/, `(That's... huh. That's exactly what you'd call that one. So what would you call ALL of them? All together?)`, 'sketch'],
  ['cards', /\b(cards?|decks?|poker|ilmondo|pack|packs)\b/, `(Cards. Flat things, with a picture on each. ...Yes. YES. But what kind of cards?)`, 'deck'],
  ['zodiac', /\b(zodiac|horoscopes?|astrolog\w*|star signs?|constellations?)\b/, `(Star signs? No. But it's the right sort of shop. It's just the wrong shelf.)`, 'box'],
  ['fortune', /\b(fortunes?|futures?|prophec\w*|prophet\w*|divination|psychics?|crystal ball|occult|omens?)\b/, `(Somebody telling your fortune... Telling it with WHAT, though?)`, 'gran'],
  ['set', /\b(numbers?|numbered|sets?|series|order|sequence|collection|collecting|21|22|twenty (one|two))\b/, `(It's a set. They come in an order. I'd bet my couch on it. But a set of what?)`, 'gus'],
  ['picture', /\b(pictures?|paintings?|painted|drawings?|images?|portraits?|photos?|photographs?|illustrations?|posters?|art|artworks?|scenes?|scenery)\b/, `(Pictures! They're standing like people in a picture! So where do you get a whole SET of pictures like that?)`, 'drawing'],
  ['pose', /\b(poses?|posing|posed|positions?|statues?|cop(y|ies|ied|ying)|imitat\w*|recreat\w*|arrange\w*|symbol\w*|acting|roles?|characters?)\b/, `(They're copying something. Every one of them. The arms, the things they're holding. But copying WHAT?)`, 'sketch'],
  ['items', /\b(cups?|knife|knives|daggers?|swords?|coins?|sticks?|wands?|staffs?|pentacles?|items?|objects?|props?)\b/, `(A cup, a knife, a coin and a stick. I've seen those four together before. On somebody's kitchen table...)`, 'gran'],
  ['story', /\b(stor(y|ies)|journeys?|roads?|travell?\w*|books?|tales?|myths?|legends?)\b/, `(A story? With somebody setting out at the start, and all of them on the way...)`, 'page'],
  ['who', /\b(witch(es)?|exorcists?|necromanc\w*|grave ?robbers?|john|winnie|purrsec|wren)\b/, `(No. That's WHO. What I need is WHAT.)`, 'witch'],
  ['kind', /\b(d(a)?emons?|eidolons?|terans?|revenants?|ghosts?|zombies?|corpses?|frankenstein\w*|dolls?|puppets?|devils?|monsters?|spirits?|rituals?|sacrifices?)\b/, `(That's what they're made of. It isn't what they're supposed to BE.)`, 'digger'],
  ['place', /\b(places?|locations?|spots?|maps?|streets?|city)\b/, `(I've joined the places up on the map. It's just a scribble. It isn't WHERE they are. It's what they look like when you find them.)`, 'reels'],
];
const ARC_NO = [`(No. That's not it. I'd KNOW if it was.)`, `(I've written it down. Now I've crossed it out. Next.)`, `(That would be so much simpler. It isn't that, though.)`, `(...No. Somewhere, Mr. Grenkov is shaking his head, and he doesn't know why.)`];
function arcJudge(text) {
  const t = arcWords(text);
  if (!t) return { k: 'empty', say: [['hero', 'stern', `(...Nothing. I've got nothing.)`]] };
  if (arcRight(t)) return { k: 'right' };
  const near = ARC_NEAR.find((x) => x[1].test(t));
  return near ? { k: near[0], say: [['hero', 'stern', near[2]]], clue: near[3] } : { k: 'no', say: [['hero', 'stern', ARC_NO[S.fin.wrong.length % ARC_NO.length]]] };
}
const arcPeriod = () => `${S.day.n}`; // one answer a day
const arcSpent = () => S.fin.guess === arcPeriod();
// the line to type on, and everybody he's met. Resolves with what they typed, or null
function arcAsk() {
  return new Promise((done) => {
    const F = S.fin, seen = Object.keys(F.seen).map(Number).sort((a, b) => a - b), el = document.createElement('div'); el.className = 'popup arcask';
    el.innerHTML = `<form class="card box"><small>One answer a day</small><h2>What are they?</h2>
      <div class="say"><input type="text" maxlength="60" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="What you think they are" placeholder="They're all..."><button class="btn go" type="submit">That's it</button></div>
      <div class="notes">${F.clues.length ? `<h4>Things people have said</h4>${F.clues.map((k) => `<p>${ARC_CLUES[k].t}</p>`).join('')}` : ''}${F.wrong.length ? `<h4>Not it</h4><p>${F.wrong.map(esc).join(' · ')}</p>` : ''}<h4>All of them</h4><p><b>The girl from the school.</b> Afraid of everybody. The first of them, and the only one nothing could hurt.</p>${seen.map((n) => `<p><b>${esc(ARC[n].name)}.</b> ${esc(ARC[n].note)}${ARC[n].clue ? ` <i>${esc(ARC[n].clue)}</i>` : ''}</p>`).join('')}</div>
      <div class="acts"><button class="btn" type="button" data-x>I don't know yet</button></div></form>`;
    document.body.append(el); sfx('blip');
    const close = async (v) => { if (el.dataset.closing) return; el.dataset.closing = '1'; el.classList.add('out'); await sleep(220); el.remove(); done(v); };
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(null); } }); // (typing mustn't work the game behind it)
    const inp = el.querySelector('input');
    el.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); if (arcWords(inp.value)) close(inp.value); else inp.focus(); }); // (nothing typed: a slip of the finger mustn't cost him the day's answer)
    el.querySelector('[data-x]').addEventListener('click', () => close(null));
    el.addEventListener('click', (e) => { e.stopPropagation(); });
    setTimeout(() => (inp && !matchMedia('(pointer: coarse)').matches ? inp : el.querySelector('[data-x]')).focus({ preventScroll: true }), 30); // on a phone the keyboard waits for a tap: it would hide the notes
  });
}

// ---- he's got it
async function arcSolved() {
  const F = S.fin, n = F.n, next = n + 1 < ARC_LAST ? ARC[n + 1] : null;
  menu('', []); F.solved = n; save();
  await talk([
    ['narr', '', `You ring Blanche. She puts you on speaker.`],
    ['hero', 'stern', `It's tarot. They're the major arcana. The girl's the Fool. That's why nothing could touch her. She's zero.`],
    ['narr', '', `Nobody says anything. On the other end, a cup is put down very slowly.`],
    ['grenkov', 'stern', `The Magician. The High Priestess. The Empress. The Emperor.`],
    ...(n <= ARC_FREE ? [['blaphone', 'happy', `Oh, you clever, clever thing! Already!`], ['grenkov', 'calm', `...That was quick, apprentice. That was very quick.`]] : n < 15 ? [['blaphone', 'smile', `Oh, you clever thing.`]] : [['blaphone', 'stern', `Then there's hardly any time left.`]]),
    ['hero', 'stern', `There are twenty-two of them. The last one's the World.`],
    ['grenkov', 'stern', `Then we know what he is making. And we know what comes next.`],
    ['hero', 'stern', next ? `${cap(next.real)}. So where would you put ${next.real}?` : `The World. Tomorrow. So it's tonight, isn't it?`],
    ['grenkov', 'stern', `Where he will be tonight. Come to Blanche's, apprentice. Bring nobody. And say nothing to John.`],
    ['hero', 'stern', `Why not John?`],
    ['blaphone', 'calm', `Because if we're wrong, he never needs to know we thought it. And if we're right...`],
    ['blaphone', 'stern', `This one's ours, sweetheart.`],
  ]);
  vnHide(); menu('', []);
  await popup({ kicker: 'To come: the last night', title: 'The World can wait', stamp: '★', body: `You worked it out on day ${n}. He is at ${Math.round(arcPower() * 100)}% of his strength.`, foot: 'The story isn\'t written past here yet. The days are yours again.' });
  S.day.home = 0; const d = await blackIn(1200); cityMap(); blackOut(d, 1200, false);
}

// ---- the last one: too late
async function arcWorld() {
  menu('', []); vnHide(); const d = await blackIn(1600);
  document.body.classList.add('bare'); clearStage('dark', { art: null, focus: null }); log('', true); blackOut(d, 600, false); await sleep(1500); // (bare: nobody's health matters any more)
  await talk([['narr', '', `The next morning does not come.`]]);
  let e = await blackIn(300); clearStage('alley'); setArt('nightcity', 1); view.azure = clock() + 2200; await sleep(500); blackOut(e, 2600, false); await sleep(3600);
  await talk([
    ['narr', '', `The sky is as dark as it was at midnight. The rain's never come down this hard, and a light blue miasma is taking over the entire city.`],
    ['narr', '', `People go outside in despair, wondering what's happening.`],
    ['narr', '', `Soon, they see something rising into the sky.`]]);
  sfx('aura'); quake(900, 5); e = await blackIn(900); view.azure = 0; setArt('world_rise', 1); await sleep(300); view.artT0 = clock(); blackOut(e, 1600, false); await sleep(9400); // up with it, all the way to its eyes
  await talk([['narr', '', `Nobody knows what it is. A person? An angel? A daemon? A god?`]]);
  e = await blackIn(1600); setArt('world_sky', 1); await sleep(600); view.artT0 = clock(); sfx('boom'); quake(1100, 6); blackOut(e, 2400, false); await sleep(4200);
  await talk([['narr', '', `Soon, the entire sky has been taken by that figure.`]]);
  e = await blackIn(2600); clearStage('dark', { art: null, focus: null }); await sleep(900); blackOut(e, 300, false);
  await talk([
    ['narr', '', `Soon, all infernal creatures were purged from Raincourt.`],
    ['narr', '', `Together with the city itself, and all its inhabitants.`]]);
  vnHide(); menu('', []);
  const card = await titleCard('', 'Game over', { fadeIn: 1200, hold: 1800, keep: true });
  const back = await popup({ kicker: 'Game over', title: 'Too late', body: 'There was a pattern in it, and you ran out of mornings.', buttons: [{ label: 'Go back to the morning before it started', primary: true, value: true }, { label: 'Main menu', value: false }] });
  document.body.classList.remove('bare');
  if (back) arcBack();
  if (card) card.remove();
  if (back) hub(); else title();
}
// the save as it was that morning; if the copy's gone, this one, with the investigation starting over
function arcBack() {
  const n = readSave(slotKey(SLOT) + '-night');
  if (n && n.name === S.name && n.fin) S = n;
  else { S.fin = { n: ARC_FREE - 1, day: S.day.n - 1, seen: { 1: 1, 2: 1, 3: 1, 4: 1 }, told: 4, clues: [], open: 0, guess: '', wrong: [], solved: 0, prep: 1 }; S.day.t = 0; S.day.home = 0; }
  save(); drawHud();
}

// ---- plugging it in
NEXT.morning = arcMorning;
NEXT.night = () => { if (arcOn()) return arcEvening; const n = S.ch === 4 && S.fin && !S.fin.open && S.fin.day === S.day.n && S.fin.seen[S.fin.n] ? S.fin.n : 0; return ARC_NIGHT[n] || null; };
NEXT.away = () => { const T = S.fin && S.fin.day === S.day.n && !S.fin.open && ARC_STORY[S.fin.n]; return T ? (T.out || []).concat(T.gone && S.fin.seen[S.fin.n] ? [T.gone] : []) : []; }; // who has better things to do today
NEXT.wake = () => (arcOn() || (S.fin && !S.fin.open && S.fin.seen[ARC_FREE - 1]) ? [['narr', '', byDay([`Morning. You're awake before the alarm. You're always awake before the alarm, now.`, `You open your eyes, and the first thing you do is count them.`, `Morning. Rain, buses, somebody's radio. For about four seconds, you don't remember.`])]] : null);
NEXT.shut = () => arcOn() && !S.fin.prep; // no city map: every day has its own errand
NEXT.only = () => (arcPrepOn() ? ['home', 'blanche', 'purrsec'] : null); // the only pins there are
NEXT.map = (el) => {
  if (!arcPrepOn()) return;
  const b = document.createElement('button'), n = arcTodo().length; b.className = 'arcbtn' + (n ? '' : ' off'); b.innerHTML = '<b>Copy your save</b><small>into another slot, just in case</small>';
  b.addEventListener('click', () => { if (!$('.popup') && !$('.talk')) { sfx('blip'); arcCopy(); } }); el.append(b);
};
NEXT.go = (k) => {
  if (!arcPrepOn()) return false;
  if (k === 'home') arcHome(); else visitShop3(k);
  return true;
};
NEXT.goal = () => {
  if (S.ch !== 4 || !S.fin) return null;
  const F = S.fin;
  if (F.solved) return ['The last night', 'You know what they are, and what comes next. (The story continues soon.) Until then, the days are yours.'];
  if (F.open) return ['What are they?', `A new one every day: ${Object.keys(F.seen).length} so far, and the girl. Work out what they are, before he finishes. You get one answer a day, in the morning, and whoever is making them gets stronger every day.`];
  if (F.prep) return ['Get ready', 'Shops, points, and a copy of your save. Then go home: that\'s where it starts, and there may be no going back for a long time.'];
  return ['Stitches', `More of them are turning up, one a day, made by the same hand as the girl from the school. ${F.seen[2] ? 'Mr. Grenkov is helping with the searches.' : 'Keep your phone on.'}`];
};
// from the title screen: straight into it, on a save of its own (it never touches the three real slots)
NEXT.title = () => { if (SLOT === 'wip') SLOT = 1; return { label: 'Preview: end of act 1', help: 'The part still being written, on a save of its own.', on: () => {
  const go = (n, late, prep) => async () => {
    await loading(); SLOT = 'wip'; S = newState('Marshall', true, 'docks');
    Object.assign(S, { ch: 4, chStep: 'free', lvl: 12, cash: 900, oath: 'kratos', outfit: 'kratos', metG: 1, metKaz: 1, purr: 1, metPurr: 1, blanche: 1, r2: 14, oldDay: 3 });
    Object.assign(S.seen, { rank: 22, map: 1, wren: 1, billy: 1, oldman3: 1, library: 1, principles: 1, stock: 1, winnie: 1, witches: 1, revenant: 1, john: 1, cassian: 1, drama: 1, girl: 1, johnIn: 1, gren3: 1, tapFoe: 1, order: 1, ...(n > ARC_FREE - 1 || prep ? { sayuIn: 1 } : {}) });
    // as strong as somebody who has played this far: eleven levels, eleven points, and Purrsec's gear
    const b = S.base, up = S.lvl - 1; b.maxHp += 8 * up; b.maxSp += 2 * up; b.str += up + 4; b.def += up; b.agi += up + 2; b.vit += 3; b.wil += 2;
    Object.assign(S.eq.hero, { weapon: 'grim_sabre', head: 'warded_hood', torso: 'warded_coat', legs: 'warded_trousers', hands: 'warded_gloves', feet: 'warded_boots' }); Object.assign(S.items, { bandage: 4, salve: 2, energy: 3 });
    applyParty(['isabella', 'john']); S.day = newDay(24 + n); S.day.home = 1;
    if (n > 1) S.fin = { n: n - 1, day: 23 + n, seen: Object.fromEntries(Array.from({ length: n - 1 }, (_, i) => [i + 1, 1])), told: n - 1, clues: [], open: n > ARC_FREE - 1 && !prep ? 1 : 0, guess: '', wrong: [], solved: 0 };
    if (late) { Object.assign(S.day, { t: 3, home: 0 }); S.fin.day = S.day.n; }
    fullHeal(); save(); if (late) { gameLayout(); clearStage('room', { art: null }); setArt('home', 1); endDay(); } else intro();
  };
  menu('End of act 1', [
    { label: 'From the start', sub: 'day 1', help: 'The first morning: Purrsec calls.', on: go(1) },
    { label: 'The library', sub: 'day 1, at night', help: 'After the Showman: notes, and then Blanche\'s call.', on: go(2, true) },
    { label: 'The meeting', sub: 'day 3', help: 'Notes in the rain, and everybody at Mr. Grenkov\'s.', on: go(3) },
    { label: 'The Town Hall', sub: 'day 4', help: 'A long day of looking, and somebody in the rain.', on: go(4) },
    { label: 'Get ready', sub: 'day 5', help: 'The morning after the Town Hall: get ready, and then it starts.', on: go(5, false, true) },
    { label: 'Nearly too late', sub: 'day 19', help: 'Two days before the end.', on: go(19) },
    { label: 'Back', back: true, on: title }]);
} }; };
