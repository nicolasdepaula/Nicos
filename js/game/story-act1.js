// Downtown Exorcist · js/game/story-act1.js
// The end of act 1 (chapter 4, once the ranks have been explained): the stitched-up people who turn up one a day. It plugs itself
// into the free days through NEXT (core.js). The script it follows is ACT1-FINALE.md; what's really going on is in LORE.md.
// Its rule: until it's solved, nothing on screen may say what they are, or call one by its real name.
// Still being written: the ones without a picture yet have a note where their fight goes (arcToCome), and it stops at the right answer.
'use strict';

// S.fin: null until it starts. n: how many have turned up (1 to 21), day: the day the last one did, seen: {n: 1} the ones you've been to,
// told: the last one the morning told you about, clues: the ones found (keys of ARC_CLUES), dry: missions in a row without one,
// open: the free investigation is on, guess: the last period a guess was made in ('day.period'), wrong: what you've said so far,
// solved: how many there were when you got it
const ARC_WAIT = 3; // days after the ranks: two free days, and then the first of them
const ARC_LAST = 21, ARC_FREE = 5; // the last one, which is the end of everything; and the first of the free investigation
const arcOn = () => !!(S && S.fin && S.fin.open && !S.fin.solved && S.fin.n >= ARC_FREE);
const arcPower = () => 1 + 0.06 * Math.max(0, ((S.fin && (S.fin.solved || S.fin.n)) || ARC_FREE) - ARC_FREE); // how strong he is by now: his health and his blows
const arcNow = () => ARC[S.fin.n];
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
  5: { real: 'the Hierophant', name: 'The man with the keys', art: 'lantern', where: 'A church in Old Town', spot: 10,
    note: 'A man in heavy robes, two keys crossed at his feet, two fingers raised. Two people kneeling in front of him, listening.',
    lead: 'The bells in Old Town have been ringing since six. It isn\'t Sunday, and nobody is pulling the ropes.',
    look: () => [
      ['narr', '', `The church doors are open. Every candle is lit, and there are far more candles than there should be.`],
      ['narr', '', `He sits where the altar was, in robes so heavy they've cracked the step. Two keys lie crossed at his feet. He lifts two fingers, and the bells stop.`],
      ['narr', '', `Two men are kneeling in front of him, nodding. One's a bus driver. He's still got his badge on.`],
      ['hero', 'stern', `Come on, up you get. You'll miss your shift.`],
      ['narr', '', `They don't even turn round. "Shh," says the bus driver. "He's explaining."`],
      ...w('john', 'stern', `That is not a sermon.`), ...w('isabella', 'stern', `He has a congregation. We will have to go through them, and we may not hurt them.`)],
    miss: () => [['narr', '', `The radio: "...and in Old Town, two men were led out of a church last night after eighteen hours on their knees. One of them has asked to go back."`]],
    fight: 'His two listeners take the first hits for him.' },
  6: { real: 'the Lovers', name: 'The pair', art: 'cityday', where: 'The west bridge', spot: 2,
    note: 'Two people hand in hand, stitched together at the palm. Something with wings above them.',
    lead: 'The west bridge is closed to traffic. A couple are standing in the middle of it, and they won\'t let go.',
    look: () => [
      ['narr', '', `They're in the middle of the road, holding hands. When you get close you see why they don't let go. Small, neat stitches, all the way round.`],
      ['narr', '', `Somebody's hung a big paper angel from the lamp post above them. It has its arms out over the two of them, as if it were about to say something kind.`],
      ['hero', 'stern', `Are you two all right?`],
      ['narr', '', `They look at each other. They seem to be deciding. Then they look at you, and they both look sorry.`],
      ...w('kaz', 'calm', `Mm. I don't think they wanted to come.`), ...w('winnie', 'calm', `Oh, that's horrible. That's really horrible. I don't have a joke.`)],
    miss: () => [['blaphone', 'calm', `They're at my office, sweetheart, the two from the bridge. I had to push the beds together. I didn't have the heart not to.`]],
    fight: 'Two at once: beat them in the same round, or the first gets up again.' },
  7: { real: 'the Chariot', name: 'The driver', art: 'avenue', where: 'The ring road', spot: 1,
    note: 'A man standing up in a car with no roof and no engine, pulled by two dogs, one black and one white. No reins.',
    lead: 'The police are asking people to stay off the ring road. They won\'t say why. They sound embarrassed.',
    look: () => [
      ['narr', '', `You hear it before you see it. Not an engine. Paws.`],
      ['narr', '', `It comes round the bend on two wheels: a car with the roof torn off and nothing under the bonnet, and a man in armour standing up in it like a statue. Two huge dogs are pulling, one black, one white.`],
      ['hero', 'shock', `There's no reins. How's he steering?`],
      ['narr', '', `The dogs want to go different ways. He looks straight ahead, and they go straight ahead.`],
      ...w('winnie', 'shout', `I want one! No, I don't! Yes, I DO!`), ...w('isabella', 'calm', `He is holding them with his will. Take that from him, and the dogs will do the rest.`)],
    miss: () => [['narr', '', `The radio: "...no explanation for the car found on the ring road this morning, with no engine, no driver, and two very tired dogs."`]],
    fight: 'Always goes first. Every third round he charges: Block it.' },
  8: { real: 'Strength', name: 'The gentle one', art: 'cityday', where: 'The old zoo, by the palace gardens', spot: 0,
    note: 'A woman in white holding a lion\'s mouth shut with her bare hands. Neither of them was trying very hard.',
    lead: 'The old zoo behind the palace gardens has been shut for thirty years. The neighbours say they can hear a lion.',
    look: () => [
      ['narr', '', `The gates are rusted open. Weeds, empty cages, a sign with a cartoon penguin on it. And in the middle of the path, a lion.`],
      ['hero', 'shock', `That's a lion. That's an actual lion.`],
      ['narr', '', `A woman in white is bending over it, flowers in her hair, holding its jaws closed with her hands. Gently, the way you'd close a book. There are stitches at her wrists. There are some on the lion, too.`],
      ['narr', '', `It's looking up at her as if she'd hung the moon.`],
      ...w('kaz', 'calm', `She's not forcing it. I don't think she could. I think it just likes her.`), ...w('john', 'calm', `Do not hit her. I would rather she held on.`)],
    miss: () => [['wrentext', 'smile', `There was a LION at the old zoo and a lady was HOLDING ITS FACE. I have eleven photos and in every one of them my thumb is over the lens. EVERY ONE.`]],
    fight: 'Hits very hard, but only if she was hit the round before.' },
  9: { real: 'the Hermit', name: 'The old man with the lamp', art: 'vellgate', where: 'The rail tunnels, under the Vellgate', spot: 8,
    note: 'An old man in a grey cloak, alone in the tunnels, with a stick and a lamp. There was a star inside the lamp.',
    lead: 'A light has been walking up and down the tunnels under the Vellgate all night. The drivers slow down for it. It never waves.',
    look: () => [
      ['narr', '', `It's a long way down. Then the last of the station lights is behind you, and there's only one light left. It's ahead of you, and it's walking away.`],
      ['hero', 'stern', `Hello? Sir?`],
      ['narr', '', `Grey cloak, long beard, a stick. He lifts his lamp to look at you. There's no flame in it. There's a star: a small one, with six points, turning slowly.`],
      ['narr', '', `He looks at you for a while, shakes his head as if you were too early, and goes on into the dark.`],
      ['hero', 'stern', `(I think he wanted to be by himself.)`],
      ...w('john', 'calm', `I understand him.`), ...w('winnie', 'smile', `He's like John, but chattier!`)],
    miss: () => [['narr', '', `The radio: "...trains are running normally again. Drivers report that the light in the tunnel has gone out. Several of them say they miss it."`]],
    fight: 'Hard to hit while his lamp is lit.' },
  10: { real: 'the Wheel of Fortune', name: 'The big wheel', art: 'nightcity', where: 'The old funfair, at the docks', spot: 4,
    note: 'A wheel turning by itself, with creatures riding on it. Whoever was at the top was laughing. It changed every time.',
    lead: 'The funfair at the docks hasn\'t had electricity since the flood. This morning, the big wheel is going round.',
    look: () => [
      ['narr', '', `No music, no lights, no ticket man. Just the wheel, creaking round against the sky.`],
      ['narr', '', `There's something in every seat. A snake, going down. A thing with a dog's head, coming up. And at the very top, something with a sword and a lion's body, laughing its head off.`],
      ['narr', '', `The wheel turns. Now it's at the bottom. It isn't laughing. The dog is.`],
      ['hero', 'stern', `So it's just... whoever's turn it is.`],
      ...w('isabella', 'squint', `I do not like things that cannot be prepared for.`), ...w('kaz', 'smile', `Mm. Up, down. That's most weeks, really.`)],
    miss: () => [['wrentext', 'oh', `So the big wheel at the docks went round all day with NO POWER. A man won four hundred dollars standing next to it. The man behind him broke his leg. COINCIDENCE???`]],
    fight: 'Each round it lands on good luck or bad, for everybody.' },
  11: { real: 'Justice', name: 'The judge', art: 'avenue', where: 'The courthouse steps', spot: 7,
    note: 'A crowned woman on the courthouse steps. A sword in one hand, held straight up. Scales in the other.',
    lead: 'All the courts are closed today. There\'s already somebody sitting.',
    look: () => [
      ['narr', '', `The statue in front of the courthouse has a blindfold on. The woman sitting underneath it doesn't, and she's looking right at you.`],
      ['narr', '', `Red robe, small crown, a sword pointing straight up in her right hand. In her left, a pair of scales. One side dips as you come up the steps.`],
      ['hero', 'stern', `...What did I do?`],
      ['narr', '', `You think about the noodles you never paid for in March. The scales dip a bit further.`],
      ...w('john', 'stern', `Do not hit her harder than you would like to be hit.`), ...w('winnie', 'shock', `Don't look at ME! Look at Kaz! Look at somebody nice!`)],
    miss: () => [['narr', '', `The radio: "...eleven people walked into the courthouse yesterday and confessed. Three of the crimes hadn't been reported. One was from primary school."`]],
    fight: 'Gives back half of what she takes. Small hits, or Block.' },
  12: { real: 'the Hanged Man', name: 'The calm one', art: 'cityday', where: 'The big tree in the park', spot: 3,
    note: 'A man hanging upside down from a tree by one foot, the other leg crossed behind it. A light round his head. He looked happy.',
    lead: 'There\'s a man up a tree in the park. Well, down a tree. The fire brigade came, and he asked them not to.',
    look: () => [
      ['narr', '', `He's hanging from the big tree by one ankle. The other leg is bent behind it, tidy, as if he were sitting with his legs crossed. His hands are behind his back.`],
      ['hero', 'shock', `Hang on! No, sorry, I mean... we'll get you down!`],
      ['narr', '', `He opens his eyes. There's a soft light all round his head, and he's smiling the way people smile in the bath.`],
      ['narr', '', `You tilt your head to see him properly. The whole park turns over with it, and for one second everything makes perfect sense. Then it's gone.`],
      ...w('kaz', 'smile', `He looks more comfortable than I've been all week.`), ...w('isabella', 'calm', `Nobody did this to him. He is waiting.`)],
    miss: () => [['wrentext', 'huff', `A MAN HUNG UPSIDE DOWN IN THE PARK ALL DAY AND WHEN THEY GOT HIM DOWN HE SAID THANK YOU. I'm on it!!`]],
    fight: 'Does nothing for two rounds, then hits everybody.' },
  13: { real: 'Death', name: 'The rider', art: 'cemetery', where: 'The old cemetery', spot: 5,
    note: 'A rider in black armour on a white horse, with a white rose on a black flag. Every clock nearby had stopped.',
    lead: 'Every clock on the east side stopped at the same minute this morning. So did your phone. It started again when you shook it.',
    look: () => [
      ['narr', '', `There's no wind, and the black flag is moving. A white rose on it, very big, very beautiful.`],
      ['narr', '', `The horse walks between the graves without stepping on one of them. The rider is all black armour. The visor's up, and there's nobody you'd want to know in there.`],
      ['narr', '', `Flowers lie flat where they pass. Behind them, new ones are already coming up.`],
      ['hero', 'stern', `(It isn't in a hurry. That's what's scaring me. It isn't in any hurry at all.)`],
      ...w('john', 'stern', `Stand behind me.`), ...w('winnie', 'calm', `...I'm going to be quiet for this one, if that's okay.`)],
    miss: () => [['blaphone', 'stern', `Every clock in this office stopped yesterday, darling. Even the one with no batteries that I keep for the look of it. ...You didn't go, did you? Good. No, I mean it. Good.`]],
    fight: 'Marks one of you. Two rounds later, a very big blow lands on them.' },
  14: { real: 'Temperance', name: 'The one who pours', art: 'cityday', where: 'The waterworks, on the east bank', spot: 6,
    note: 'Somebody with wings, one foot in the water and one on the bank, pouring from one cup into another without spilling a drop.',
    lead: 'The water is off on the east bank. The waterworks say the pressure is perfect. They say it\'s never been so perfect.',
    look: () => [
      ['narr', '', `Big red wings, patched with somebody else's feathers. One foot is on the concrete and the other is in the water, and the water doesn't mind.`],
      ['narr', '', `There's a cup in each hand. The water goes from one to the other, slantwise, which water doesn't do. Not a drop falls. It pours it back.`],
      ['hero', 'stern', `(I could watch that all day.)`],
      ['narr', '', `You look at your phone. You have been. It's been an hour.`],
      ...w('isabella', 'calm', `Everything in its measure. I would admire it, if it were not made of people.`), ...w('winnie', 'huff', `Is it ever going to DRINK it?`)],
    miss: () => [['narr', '', `The radio: "...and good news on the east bank, where the water is back. Residents say it's exactly the right temperature. Nobody has asked for it to be."`]],
    fight: 'Heals a little every round.' },
  15: { real: 'the Devil', name: 'The landlord', art: 'bar', where: 'A nightclub cellar, by the docks', spot: 4,
    note: 'Something with horns, squatting on a block. Two people chained to it, by the neck. The chains were loose. They could have left.',
    lead: 'There\'s a club by the docks where nobody has gone home for two nights. Not because they can\'t. They keep saying one more.',
    look: () => [
      ['narr', '', `It's hot down here. The music's been the same song since you came in.`],
      ['narr', '', `It squats on a big speaker as if it had grown there: goat's horns, bat's wings, somebody's nice hands. One of them is raised. Hello.`],
      ['narr', '', `Two people stand in front, on long chains. The loops round their necks are so loose they could lift them off with one finger.`],
      ['hero', 'stern', `Take it off! It's not even tight! Just take it off!`],
      ['narr', '', `"I know," says the girl. "I will. In a minute."`],
      ...w('john', 'stern', `It is not a daemon. It is somebody's idea of one.`), ...w('kaz', 'calm', `Mm. This one's the saddest, I think.`)],
    miss: () => [['wrentext', 'sheepish', `That club by the docks finally shut. Everyone just walked out, blinking. I asked one why he'd stayed two days and he said "nobody was making me". Off the record, I didn't sleep great.`]],
    fight: 'One of yours can lose a turn, staring.' },
  16: { real: 'the Tower', name: 'The falling ones', art: 'nightcity', where: 'The unfinished high-rise, in the financial district', spot: 7,
    note: 'Lightning, out of a clear sky, hitting the top of a tall building. Two people falling from it. Then climbing back up, to fall again.',
    lead: 'Lightning hit the half-built high-rise in the financial district this morning. Eleven times. There isn\'t a cloud in the sky.',
    look: () => [
      ['narr', '', `Thirty floors of concrete with no windows in. The top one's on fire.`],
      ['narr', '', `A crack, and the whole street goes white. The roof comes off like the lid of a jar. Two people come down with it, arms out, upside down, one of them wearing a crown.`],
      ['hero', 'shock', `No, no, no...!`],
      ['narr', '', `They hit the ground. They get up. They straighten the crown, walk back in through the door, and start up the stairs.`],
      ...w('isabella', 'stern', `The building will not take many more of those.`), ...w('winnie', 'shout', `Somebody STOP them! It's a lot of STAIRS!`)],
    miss: () => [['narr', '', `The radio: "...what's left of the high-rise. The architect said, quote, it had to happen sooner or later. He then asked us not to print that."`]],
    fight: 'Hits everybody, a little harder every round.' },
  17: { real: 'the Star', name: 'The girl with the jugs', art: 'nightcity', where: 'The lake up north', spot: 9,
    note: 'A young woman kneeling by the lake, pouring one jug into the water and one on the ground. One big light above her, and seven little ones.',
    lead: 'People have been walking up to the lake since before dawn. They come back looking rested. Nobody can say what they went for.',
    look: () => [
      ['narr', '', `It's day everywhere else. Round the lake, it's night, and it's a lovely one.`],
      ['narr', '', `She's kneeling at the edge in a long pale dress, a jug in each hand. One pours into the lake. The other pours out on the grass, and the grass drinks it.`],
      ['narr', '', `Above her there's one big light, and seven small ones round it. You count them twice.`],
      ['hero', 'smile', `(...My shoulder's stopped hurting.)`],
      ['narr', '', `She looks up. She doesn't want to fight. You're not sure she knows what it is.`],
      ...w('kaz', 'smile', `Can we just... stay for a minute? Before?`), ...w('john', 'calm', `One minute.`)],
    miss: () => [['blaphone', 'smile', `I went up to the lake, sweetheart. I know, I know. But I'd heard about it, and I was so tired. ...I'm not tired now. That's what frightens me.`]],
    fight: 'Heals everybody a little, you too. Barely fights back.' },
  18: { real: 'the Moon', name: 'The howling', art: 'nightcity', where: 'The river path, at the far end', spot: 11,
    note: 'A dog and a wolf howling side by side, and something with claws coming up out of the water. All looking up at the same thing.',
    lead: 'All the dogs in Raincourt started howling at four, all at the same spot in the sky. There was nothing there. You looked.',
    look: () => [
      ['narr', '', `The path runs down to the water between two old towers you've never noticed before. You've lived here your whole life.`],
      ['narr', '', `On one side there's a dog, on the other a wolf. You're not sure which is which. Between them, something with a shell and claws is pulling itself out of the river, very slowly.`],
      ['narr', '', `They're all looking up. There's a face in the sky. Its eyes are closed.`],
      ['hero', 'stern', `Who's there? Behind me?`],
      ['narr', '', `It's only your friend. No, it isn't. Yes. It is. ...Is it?`],
      ...w('winnie', 'calm', `I'm Winnie. If I say I'm not Winnie, don't listen to her.`), ...w('isabella', 'stern', `Trust nothing you see here. Count us. Count us again.`)],
    miss: () => [['narr', '', `Nobody slept. On the radio they keep playing the same song, and you can't tell if they know. A man rings in to say his house is on the wrong side of the street.`]],
    fight: 'Your blows can land on somebody else.' },
  19: { real: 'the Sun', name: 'The child on the horse', art: 'cityday', where: 'A sunflower field by the old mansion', spot: 1,
    note: 'A small child on a white horse, waving a red flag over a wall of sunflowers. It was four in the morning, and it was noon.',
    lead: 'It\'s four in the morning and the sun is up. Only over the west side. The birds are very confused.',
    look: () => [
      ['narr', '', `There's a wall, and over the wall, sunflowers, hundreds of them, taller than you. They've got their backs to the sky. They're looking at him.`],
      ['narr', '', `He's about five, in a white shirt with sunflowers in his hair, riding a big white horse with no saddle and waving a red flag twice his size.`],
      ['hero', 'shock', `He's just a kid.`],
      ['narr', '', `He sees you, and he's so happy about it that you have to shade your eyes. His stitches are the smallest you've seen.`],
      ['hero', 'hurt', `(No. No, we're not doing this one like the others.)`],
      ...w('kaz', 'calm', `Mm. Let me talk to the horse. You talk to him.`), ...w('john', 'calm', `Put the weapons down. All of you.`)],
    miss: () => [['narr', '', `The radio: "...and it did set, in the end. A lot of people clapped. If you've lost a small red flag, it's at the front desk."`]],
    fight: 'Not a fight: he has to be talked down from the horse, while it gets hotter.' },
  20: { real: 'Judgement', name: 'The trumpet', art: 'cemetery', where: 'The old cemetery', spot: 5,
    note: 'Somebody with wings, blowing a horn over the old cemetery, and every opened grave getting up to answer.',
    lead: 'One long note, just after midnight. You heard it with your teeth. So did everybody else, and some of them aren\'t alive.',
    look: () => [
      ['narr', '', `You don't need the address. You just follow everyone who's going the other way.`],
      ['narr', '', `Wings, as wide as the chapel. A horn as long as a car, with a little white flag hanging from it. And under it, from every grave that somebody opened, they're standing up. Men, women, children, arms out, looking so relieved.`],
      ['hero', 'stern', `They think it's for them. They think somebody's come to get them.`],
      ['narr', '', `The horn comes down. There's room for one more breath. You have the feeling that after this one, there's only one thing left.`],
      ...w('john', 'stern', `Nobody else gets up tonight.`), ...w('isabella', 'stern', `After this, I think we are out of time.`)],
    fight: 'Calls up one of the dead, once, then fights beside it.' },
};

// ---- what missions turn up. from: only once that many have come. if: only when this is true
const ARC_CLUES = {
  reels: { t: 'A receipt, in the pocket of a coat hanging on a gate: black thread, twenty-two reels. Paid in cash.' },
  digger: { t: 'A gravedigger having his tea: "Took his time, whoever it was. Put the flowers back how he found them."' },
  witch: { t: 'A witch, sitting on the floor with a headache: "Him? He doesn\'t come to our parties. He says we\'ve no <b>discipline</b>. He folds his coat before he does anything."', if: (j) => JOB_PLACES[j.pl].witch },
  page: { t: 'A page, torn very neatly out of a book, in Mr. Grenkov\'s handwriting: "...the traveller sets out with <b>nothing</b>, and at the end of the road he has the world."' },
  gus: { t: 'Gus, on the phone: "Fella at the back table laid his drinks out in a row. Said he was putting them in <b>order</b>. Twenty-one of them, and an empty glass at the front."', if: () => !!S.ilm },
  sketch: { t: 'A pencil sketch of the girl from the school. She\'s at the edge of a cliff, looking up, with a little dog at her heels. She\'s never had a dog.' },
  gran: { t: 'An old lady at a window: "My gran told people\'s futures at the kitchen table. It was half of it pictures. She never liked it when the tower came up."', from: 8 },
  box: { t: 'An empty box, long and narrow, about the size of a hand, lined with purple silk. Something flat was kept in it.', from: 8 },
  drawing: { t: 'A child\'s drawing, taped to a lamp post: all the strange people in town, each of them in their own tall <b>rectangle</b>, like a window.', from: 7 },
  deck: { t: 'Purrsec, on your phone: "someone bought a very old deck at auction. paid way too much. 78 pieces, and he only wanted 22 of them. who does that."', from: 12 },
};
// after a mission: maybe one of them. Two missions in a row with nothing, and the next one is sure to have one
async function arcJobDone(j) {
  if (!arcOn()) return;
  const F = S.fin, left = Object.keys(ARC_CLUES).filter((k) => !F.clues.includes(k) && F.n >= (ARC_CLUES[k].from || 0) && (!ARC_CLUES[k].if || ARC_CLUES[k].if(j)));
  if (!left.length || (F.dry < 2 && Math.random() >= 0.4)) { F.dry++; save(); return; }
  const k = pick(left); F.clues.push(k); F.dry = 0; save(); sfx('up');
  await popup({ kicker: 'Something you noticed', title: 'A clue', html: ARC_CLUES[k].t, foot: 'It\'s in your notes, on the map.' });
}

// ---- the mornings
// (from wakeUp3(), city.js) true: the day has been taken over
async function arcMorning() {
  if (S.ch !== 4 || S.chStep !== 'free' || !S.seen.rank) return false;
  if (!S.fin) {
    if (S.day.n < S.seen.rank + ARC_WAIT) return false;
    S.fin = { n: 0, day: 0, seen: {}, told: 0, clues: [], dry: 0, open: 0, guess: '', wrong: [], solved: 0 };
  }
  const F = S.fin; if (F.solved) return false;
  if (F.n === ARC_FREE - 1 && F.seen[F.n] && !F.open && F.day !== S.day.n) await arcMeeting();
  if (F.day !== S.day.n) { F.n = Math.min(ARC_LAST, F.n + 1); F.day = S.day.n; save(); }
  if (F.n >= ARC_LAST) { await arcWorld(); return true; }
  if (F.n < ARC_FREE) { if (F.seen[F.n]) return false; await arcStory(F.n); return true; }
  arcClear();
  if (F.told < F.n) { // the morning after the one before, if you never went; and where today's is
    const last = ARC[F.n - 1];
    menu('', []);
    await talk((F.n > ARC_FREE && !F.seen[F.n - 1] && last.miss ? last.miss() : []).concat([['narr', '', arcNow().lead], ['hero', 'stern', `(${arcNow().where}. Of course there's another one.)`]]));
    vnHide(); F.told = F.n; save();
  }
  return false;
}
// today's one needs its place on the map to itself: whoever else is there today moves along
function arcClear() {
  const sp = arcNow().spot, D0 = S.day, used = [sp, D0.mate && D0.mate.spot, D0.folk && D0.folk.spot, D0.old && OLDMAN_SPOT, VELLGATE];
  const free = () => { const i = pick(MAP_SPOTS.map((_, k) => k).filter((k) => !used.includes(k))); used.push(i); return i; };
  if (D0.mate && D0.mate.spot === sp) D0.mate.spot = free();
  if (D0.folk && D0.folk.spot === sp) D0.folk.spot = free();
}
async function arcPlace(art, title) {
  menu('', []); vnHide();
  const d = await blackIn(1200); mapOff();
  clearStage('avenue', { art: null, focus: null }); setArt(art, 1); log(title, true);
  blackOut(d, 1400, false); await sleep(1100);
}
// ---- the fights: the ones whose pictures are in. foe: in js/data.js; face: the picture of them close up, and where their face is in it
// (shares of the picture). The rest get a note in its place (arcToCome), and nobody gets a stand-in
const ARC_FIGHTS = { 1: { foe: 'showman', scene: 'market', sub: 'The street fair', face: ['showman', 0.48, 0.24] }, 2: { foe: 'lady', scene: 'stacks', sub: 'The library', face: ['irene', 0.56, 0.33] }, 4: { foe: 'patriarch', scene: 'townhall', sub: 'The Town Hall' } };
// the fight itself: done once it's won. Losing it: another go, from how you were, with other people if you like. (T.fight: the story's
// part of it. What's said the first time isn't said again)
const arcFight = (n) => (ARC_FIGHTS[n] ? new Promise((won) => {
  const F = ARC_FIGHTS[n], T = ARC_STORY[n], snap = fightSnap(); let said = T.fight ? T.fight() : {};
  const go = () => battle([F.foe], { scene: F.scene, story: true, scale: true, hold: true, bossSub: F.sub, intro: T.intro, live: true, ...said, onWin: won, onLose: fell });
  const fell = () => { said = { ...said, tips: null, onKnit: null }; return retryMenu(T.fell ? T.fell() : [['narr', '', `You're on your back, looking at the ${n === 2 ? 'ceiling' : 'sky'}. Somebody has you under the arms, and is pulling.`], ['hero', 'hurt', `...Again. Let me go again.`]], snap, go, T.fixed ? null : T.party || true); };
  go();
}) : arcToCome(n));
// the white light they all have (ambience.js): round their face and into the fight, or, with no picture of them yet, only the light
async function arcLight(n) {
  const f = ARC_FIGHTS[n] && ARC_FIGHTS[n].face; if (!f) { view.pale = { t0: clock(), at: [0.5, 0.45] }; sfx('mirror'); return sleep(2600); }
  if (view.art !== f[0]) { setArt(f[0], 800); await sleep(900); }
  return paleIn([f[1], f[2]]);
}
const arcToCome = (n) => popup({ kicker: 'To come: a fight', title: cap(S.fin.solved ? ARC[n].real : ARC[n].name), body: ARC[n].fight, foot: 'It needs its picture first. For now, you win.' });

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
// the morning after the fourth: everyone at Blanche's, and from here on it's up to you. (A way through until the story gets here: it's still to be written)
async function arcMeeting() {
  await talk([['blaphone', 'calm', `Sweetheart? Come over before you do anything else, would you? Everybody's here. EVERYBODY. I've run out of chairs.`]]); vnHide();
  await arcPlace('clinic', 'Blanche\'s office. Everyone is here.');
  await talk([
    ['narr', '', `Three of them, under sheets. The girl is awake in the corner, watching the lamp. Isabella is back, with mud up to her knees and nothing to show for it. John is by the door, as if he'd been there all along.`],
    ['narr', '', `Sayu is sitting on the filing cabinet. Kaz has brought her breakfast. Neither of them has said a word about it.`],
    ['grenkov', 'stern', `Miss Hirano. You owe me a week of practice.`],
    ['sayu', 'happy', `I missed you too!`],
    ['blanche', 'calm', `One a day. Four days, four of them. Five, with the girl. And not one of them like another.`],
    ['kaz', 'calm', `Mm. But somebody's making them in order. ${S.name}'s right about that.`],
    ['isabella', 'stern', `Then there is an end to it.`],
    ['narr', '', `Nobody likes the sound of that.`],
    ['blanche', 'stern', `Every one he finishes, I can feel it, like a door opening a bit more. Whoever he is, he's getting stronger.`],
    ['grenkov', 'stern', `Then we do not wait for the last one. Apprentice. You have seen all of them, and you have the freshest eyes. Work. Look. When you believe you know what they are, say so.`],
    ['grenkov', 'stern', `If you are wrong, we lose a little pride. If you are silent, we lose the city.`],
  ]);
  vnHide(); menu('', []);
  S.fin.open = 1; save();
  try { const c = JSON.parse(JSON.stringify(S)); Object.assign(c.day, { n: S.day.n - 1, t: 3, home: 0 }); c.fin.day = c.day.n; localStorage.setItem(slotKey(SLOT) + '-night', JSON.stringify(c)); } catch (e) { /* storage full: arcBack() copes */ } // where the end of the world sends you back to: the night before
  await popup({ kicker: 'The investigation', title: 'What are they?', stamp: '?', html: 'A new one turns up <b>every day</b>, and whoever makes them gets stronger each time. Go and look at them. Missions may turn something up, too.<br><br>When you think you know what they are, say so: the <b>What are they?</b> button on the map. You get <b>one guess for each part of the day</b>, and it takes no time.' });
  const d = await blackIn(1200); clearStage('room', { art: null }); setArt('morning', 1); log(`<b>Day ${S.day.n}.</b> Home again, for your coat.`, true); blackOut(d, 1300, false); await sleep(1000);
}

// ---- going to see today's
async function arcVisit() {
  const F = S.fin, n = F.n, C = arcNow();
  await arcPlace(C.art, `${C.where}.`);
  await talk(C.look()); vnHide(); await arcLight(n); await arcFight(n); if (view.pale) view.pale.out = view.pale.out || clock();
  F.seen[n] = 1; save();
  await popup({ kicker: 'In your notes', title: C.name, body: C.note });
  spend(1, `${esc(C.name)} is at Blanche's now, with the others.`);
}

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
const ARC_NEAR = [
  ['names', /\b(the fool|magicians?|(high )?priestess|empress|emperor|hierophant|hermit|temperance|wheel of fortune|hanged man|chariot|lovers)\b/, [['blaphone', 'calm', `Say that again. Slowly. ...And now, sweetheart, say the rest of them. What do you call them all together?`]]],
  ['cards', /\b(cards?|decks?|poker|ilmondo)\b/, [['blaphone', 'calm', `Cards? ...What sort of cards, darling?`]]],
  ['zodiac', /\b(zodiac|horoscopes?|astrolog\w*|star signs?|constellations?)\b/, [['grenkov', 'calm', `You are in the right shop. It is the wrong shelf.`]]],
  ['fortune', /\b(fortunes?|futures?|prophec\w*|divination|psychics?|crystal ball)\b/, [['grenkov', 'stern', `Told with what, apprentice?`]]],
  ['set', /\b(numbers?|numbered|sets?|series|order|sequence|collection|21|22|twenty (one|two))\b/, [['blaphone', 'calm', `Yes. I think so too. But a set of what?`]]],
  ['who', /\b(witch(es)?|exorcists?|necromanc\w*|grave ?robbers?|john|winnie|purrsec|wren)\b/, [['blaphone', 'stern', `That's who, sweetheart. What we need is what.`]]],
  ['kind', /\b(d(a)?emons?|eidolons?|terans?|revenants?|ghosts?|zombies?|corpses?|frankenstein\w*|dolls?|puppets?|devils?|monsters?|spirits?)\b/, [['grenkov', 'squint', `If it were that easy, I would be at home.`]]],
];
const ARC_NO = [
  [['blaphone', 'calm', `Hm. No, I don't think so, sweetheart. Keep looking.`], ['grenkov', 'stern', `No.`], ['blaphone', 'smile', `He means "good try".`], ['grenkov', 'stern', `I mean no.`]],
  [['grenkov', 'stern', `Write that one down, apprentice. So that you do not say it again.`]],
  [['blaphone', 'smile', `I'd love that to be it. It would be so much simpler.`]],
  [['grenkov', 'squint', `I have had tea stronger than that idea.`], ['blaphone', 'calm', `Not with your tea, Grigori. ...No, darling. Try again later.`]],
];
function arcJudge(text) {
  const t = arcWords(text);
  if (!t) return { k: 'empty', say: [['blaphone', 'calm', `Hello? Darling? You're breathing at me.`]] };
  if (arcRight(t)) return { k: 'right' };
  const near = ARC_NEAR.find((x) => x[1].test(t));
  return near ? { k: near[0], say: near[2] } : { k: 'no', say: ARC_NO[S.fin.wrong.length % ARC_NO.length] };
}
const arcPeriod = () => `${S.day.n}.${S.day.t}`;
const arcSpent = () => S.fin.guess === arcPeriod();
// your notes, and the line to type on. Resolves with what they typed, or null
function arcAsk() {
  return new Promise((done) => {
    const F = S.fin, seen = Object.keys(F.seen).map(Number).sort((a, b) => a - b), el = document.createElement('div'); el.className = 'popup arcask';
    el.innerHTML = `<form class="card box"><small>${arcSpent() ? `You've said your piece for this ${periodName()}` : `One guess this ${periodName()}`}</small><h2>What are they?</h2>
      ${arcSpent() ? '' : '<div class="say"><input type="text" maxlength="60" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="What you think they are" placeholder="They\'re all..."><button class="btn go" type="submit">Say it</button></div>'}
      <div class="notes"><p><b>The girl from the school.</b> Afraid of everybody. The first of them, and the only one nothing could hurt.</p>${seen.map((n) => `<p><b>${esc(ARC[n].name)}.</b> ${esc(ARC[n].note)}</p>`).join('')}
        ${F.clues.length ? `<h4>From your missions</h4>${F.clues.map((k) => `<p>${ARC_CLUES[k].t}</p>`).join('')}` : ''}${F.wrong.length ? `<h4>Not it</h4><p>${F.wrong.map(esc).join(' · ')}</p>` : ''}</div>
      <div class="acts"><button class="btn" type="button" data-x>${arcSpent() ? 'Close' : 'Not yet'}</button></div></form>`;
    document.body.append(el); sfx('blip');
    const close = async (v) => { if (el.dataset.closing) return; el.dataset.closing = '1'; el.classList.add('out'); await sleep(220); el.remove(); done(v); };
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(null); } }); // (typing mustn't work the game behind it)
    const inp = el.querySelector('input');
    el.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); if (inp) close(inp.value); });
    el.querySelector('[data-x]').addEventListener('click', () => close(null));
    el.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === el) close(null); });
    setTimeout(() => (inp && !matchMedia('(pointer: coarse)').matches ? inp : el.querySelector('[data-x]')).focus({ preventScroll: true }), 30); // on a phone the keyboard waits for a tap: it would hide the notes
  });
}
async function arcGuess() {
  const said = await arcAsk(); if (said === null || !arcOn() || arcSpent()) return;
  const r = arcJudge(said);
  if (r.k !== 'empty') { S.fin.guess = arcPeriod(); if (r.k !== 'right') S.fin.wrong.push(said.trim()); save(); }
  if (r.k === 'right') return arcSolved();
  await talk([['narr', '', `You ring Blanche. She puts you on speaker, so that Mr. Grenkov can disapprove in person.`]].concat(r.say)); vnHide();
  cityMap(r.k === 'empty' ? 'You hang up. You still have your guess.' : 'Not that, then.');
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
  await popup({ kicker: 'To come: the last night', title: 'The World can wait', stamp: '★', body: `You worked it out with ${n} of them finished. He is at ${Math.round(arcPower() * 100)}% of his strength.`, foot: 'The story isn\'t written past here yet. The days are yours again.' });
  cityMap();
}

// ---- the last one: too late
async function arcWorld() {
  menu('', []); vnHide(); const d = await blackIn(1600);
  clearStage('dark', { art: null, focus: null }); log('', true); blackOut(d, 1200, false); await sleep(900);
  await talk([
    ['narr', '', `You wake up, and it's quiet. No traffic. No rain. The rain has stopped halfway down.`],
    ['narr', '', `There's one message on your phone, from Blanche. It says "Sweetheart", and nothing after it.`],
    ['narr', '', `Outside, everyone in Raincourt is standing in a ring, hand in hand, all the way round the river. There's one gap.`],
    ['narr', '', `It's exactly your size.`]]);
  vnHide(); menu('', []);
  const card = await titleCard('Game over', 'The World', { fadeIn: 1200, hold: 2600, keep: true });
  const back = await popup({ kicker: 'Game over', title: 'Too late', body: 'He finished them. All of them.', buttons: [{ label: 'Go back to the night before the investigation', primary: true, value: true }, { label: 'Main menu', value: false }] });
  if (back) arcBack();
  card.remove();
  if (back) endDay(); else title();
}
// the save as it was that night; if the copy's gone, this one, with the investigation starting over
function arcBack() {
  const n = readSave(slotKey(SLOT) + '-night');
  if (n && n.name === S.name && n.fin) S = n;
  else { S.fin = { n: 4, day: S.day.n, seen: { 1: 1, 2: 1, 3: 1, 4: 1 }, told: 4, clues: [], dry: 0, open: 1, guess: '', wrong: [], solved: 0 }; S.day.t = 3; S.day.home = 0; }
  save(); drawHud();
}

// ---- plugging it in
NEXT.morning = arcMorning;
NEXT.night = () => { const n = S.ch === 4 && S.fin && !S.fin.open && S.fin.day === S.day.n && S.fin.seen[S.fin.n] ? S.fin.n : 0; return ARC_NIGHT[n] || null; };
NEXT.away = () => { const T = S.fin && S.fin.day === S.day.n && !S.fin.open && ARC_STORY[S.fin.n]; return T ? (T.out || []).concat(T.gone && S.fin.seen[S.fin.n] ? [T.gone] : []) : []; }; // who has better things to do today
NEXT.jobDone = arcJobDone;
NEXT.pins = () => (arcOn() && !S.fin.seen[S.fin.n] ? [{ key: 'arc', at: spotPin(arcNow().spot), label: 'Another', color: '#f4f0ff', crop: [arcNow().art, 0.5, 0.5, 1.5], badge: '!' }] : []);
NEXT.map = (el) => {
  if (!arcOn()) return;
  const b = document.createElement('button'); b.className = 'arcbtn' + (arcSpent() ? ' off' : ''); b.innerHTML = `<b>What are they?</b><small>${arcSpent() ? 'your notes' : 'say what you think'}</small>`;
  b.addEventListener('click', () => { if (!$('.popup') && !$('.talk')) { sfx('blip'); arcGuess(); } }); el.append(b);
};
NEXT.go = (k) => {
  if (k !== 'arc') return false;
  popup({ kicker: PERIODS[S.day.t][1], title: arcNow().where, body: `${arcNow().lead} Go and see?`, foot: costFoot(1), buttons: [{ label: 'Go', primary: true, value: true }, { label: 'Not now', value: false }] }).then((v) => { if (v) arcVisit(); });
  return true;
};
NEXT.goal = () => {
  if (S.ch !== 4 || !S.fin) return null;
  const F = S.fin;
  if (F.solved) return ['The last night', 'You know what they are, and what comes next. (The story continues soon.) Until then, the days are yours.'];
  if (F.open) return ['What are they?', `A new one every day: ${F.n} so far, and the girl. Go and see them, look for clues on missions, and say what you think they are (the button on the map). You get one guess for each part of the day.`];
  return ['Stitches', `More of them are turning up, one a day, made by the same hand as the girl from the school. ${F.seen[2] ? 'Mr. Grenkov is helping with the searches.' : 'Keep your phone on.'}`];
};
// from the title screen: straight into it, on a save of its own (it never touches the three real slots)
NEXT.title = () => { if (SLOT === 'wip') SLOT = 1; return { label: 'Preview: end of act 1', help: 'The part still being written, on a save of its own.', on: () => {
  const go = (n, late) => async () => {
    await loading(); SLOT = 'wip'; S = newState('Marshall', true, 'docks');
    Object.assign(S, { ch: 4, chStep: 'free', lvl: 12, cash: 900, oath: 'kratos', outfit: 'kratos', metG: 1, metKaz: 1, purr: 1, metPurr: 1, blanche: 1, r2: 14, oldDay: 3 });
    Object.assign(S.seen, { rank: 22, map: 1, wren: 1, billy: 1, oldman3: 1, library: 1, principles: 1, stock: 1, winnie: 1, witches: 1, revenant: 1, john: 1, cassian: 1, drama: 1, girl: 1, johnIn: 1, gren3: 1, tapFoe: 1, order: 1, ...(n >= ARC_FREE ? { sayuIn: 1 } : {}) });
    // as strong as somebody who has played this far: eleven levels, eleven points, and Purrsec's gear
    const b = S.base, up = S.lvl - 1; b.maxHp += 8 * up; b.maxSp += 2 * up; b.str += up + 4; b.def += up; b.agi += up + 2; b.vit += 3; b.wil += 2;
    Object.assign(S.eq.hero, { weapon: 'grim_sabre', head: 'warded_hood', torso: 'warded_coat', legs: 'warded_trousers', hands: 'warded_gloves', feet: 'warded_boots' }); Object.assign(S.items, { bandage: 4, salve: 2, energy: 3 });
    applyParty(['isabella', 'john']); S.day = newDay(24 + n); S.day.home = 1;
    if (n > 1) S.fin = { n: n - 1, day: 23 + n, seen: Object.fromEntries(Array.from({ length: n - 1 }, (_, i) => [i + 1, 1])), told: n - 1, clues: [], dry: 0, open: n > ARC_FREE - 1 ? 1 : 0, guess: '', wrong: [], solved: 0 };
    if (late) { Object.assign(S.day, { t: 3, home: 0 }); S.fin.day = S.day.n; }
    fullHeal(); save(); if (late) { gameLayout(); clearStage('room', { art: null }); setArt('home', 1); endDay(); } else intro();
  };
  menu('End of act 1', [
    { label: 'From the start', sub: 'day 1', help: 'The first morning: Purrsec calls.', on: go(1) },
    { label: 'The library', sub: 'day 1, at night', help: 'After the Showman: notes, and then Blanche\'s call.', on: go(2, true) },
    { label: 'The meeting', sub: 'day 3', help: 'Notes in the rain, and everybody at Mr. Grenkov\'s.', on: go(3) },
    { label: 'The Town Hall', sub: 'day 4', help: 'A long day of looking, and somebody in the rain.', on: go(4) },
    { label: 'The free investigation', sub: 'day 5', help: 'The morning after the Town Hall.', on: go(5) },
    { label: 'Nearly too late', sub: 'day 19', help: 'Two days before the end.', on: go(19) },
    { label: 'Back', back: true, on: title }]);
} }; };
