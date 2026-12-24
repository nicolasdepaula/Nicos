// Downtown Exorcist · js/game/story-last.js
// The day he works it out (the end of act 1, SPOILERS): to Mr. Grenkov's with it, where the next one would have been, the river road, and
// Will Parris, twice; how he dies; and John, in the rain. The end of act 1. It starts at the right answer (arcSolved(), story-act1.js) and plugs into the days
// through NEXT (core.js). The user's script.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// S.fin, from here on: solved (the day he got it), stage: how far into that day he is (0 the news, 1 the river, 2 the fight, 3 the second
// half of it, 4 Will, afterwards, 5 John), was: who was in the party before, last: it's over
const lastOn = () => !!(S && S.ch === 4 && S.fin && S.fin.solved && !S.fin.last && S.day && S.day.t === 0);
const LAST_TWO = ['grenkov', 'blanche'];

// ---- how he knows: one line for each he's met, and the latest two are the ones he brings up
const LAST_WHY = {
  2: `Irene, in a chair between two pillars, one black and one white. The High Priestess.`,
  4: `A huge old man in armour, and he picks the Town Hall. The Emperor.`,
  5: `The Vicar, with a red stole made out of a curtain, and two people kneeling in front of him. The Hierophant.`,
  6: `The Pair, with one set of wings between them, because there's meant to be an angel over their heads. The Lovers.`,
  7: `The Racer's bike had no engine in it. It only had to look like a chariot.`,
  8: `The Tamer kept putting his hand back on exactly the same spot on that lion. Strength.`,
  9: `The Hiker had a little six-pointed star inside his torch. It isn't a torch. It's the Hermit's lantern.`,
  10: `Somebody ticked off every sign on the Spinner's wheel, one by one. The Wheel of Fortune.`,
  11: `They couldn't get the Headmistress to hold a pair of scales, so they embroidered one on her skirt. Justice.`,
  12: `The Acrobat could have climbed down whenever he liked. But he was the Hanged Man. He had to hang.`,
  13: `They bleached the Constable's horse white, right down to the eyelashes. Because Death rides a white one.`,
  14: `The Sommelier's cups. Half wine and half water, to the drop. Temperance.`,
  15: `The Landlord's collars were loose enough to slip off. They are in the picture, too. The Devil.`,
  16: `The Stoker wasn't meant to be a man at all. He was a building, with somebody falling off the top of him, on fire. The Tower.`,
  17: `Somebody unpicked stars off the Swimmer until there was the right number. The Star.`,
  18: `A dog, and another one filed down until it looked like a wolf, both howling at the Dog Walker. The Moon.`,
  19: `They wanted the Birthday Boy on a white horse, and had to make do with a tricycle. The Sun.`,
};
// where today's one would have been: the place, and why it has to be there. Nobody ever gets to it (all of them are along the river road)
const LAST_PLACE = {
  5: ['St. Aldric\'s', `The old seminary, out past the bridges. It's where they used to make priests.`],
  6: ['the registry office', `The one by the river. Half of Raincourt got married in there.`],
  7: ['the old racecourse', `They raced carts on it, a hundred years ago. There's one on the gate, in bronze.`],
  8: ['the lion house', `At the old zoo. There hasn't been a lion in it since the war, but nobody's ever taken the sign down.`],
  9: ['the lighthouse', `At the mouth of the Vell. One lamp, and one old man, on his own, at the end of everything.`],
  10: ['the fairground pier', `There's a big wheel at the end of it. It's the biggest wheel in the city.`],
  11: ['the courthouse', `There's a statue on the roof, with a sword, and a pair of scales. You can see her from the bridge.`],
  12: ['Gallows Green', `...I don't think I have to explain that one.`],
  13: ['the crematorium', `Down past the last bridge. I really hope I'm wrong about that one.`],
  14: ['the old Temperance Hall', `It's got the word over the DOOR. Nobody's had a drink in there for a hundred years.`],
  15: ['the Black Goat', `It's a nightclub, down in a cellar by the water. There's a goat on the sign. With horns. And chains on the walls, I'm told.`],
  16: ['the old radio tower', `It's been struck by lightning twice. There's a plaque.`],
  17: ['the observatory', `Up on the hill, past the bridges. If you wanted a star, where else would you go?`],
  18: ['the greyhound track', `Nothing but dogs, running round and round, at night, under one big white light.`],
  19: ['the Palm House', `In the botanical gardens. It's all glass. It's the one place in Raincourt where it's always sunny.`],
  20: ['the war memorial', `There's a stone angel on top of it, blowing a trumpet. And all those names underneath, waiting.`],
};
const lastPlace = () => LAST_PLACE[S.fin.solved] || LAST_PLACE[20];
const lastFought = () => ARC[clamp(S.fin.solved - 1, 4, 19)].real;

// ---- the news
const LAST_TALK = {
  got: () => [
    ['hero', 'grin', `I've got it. I've GOT it. I've actually cracked it!`],
    ['narr', '', `You're halfway down the stairs before you notice you've only got one boot on. You go back for the other one. You don't tie it.`],
  ],
  stuck: () => [
    ['narr', '', `9 Lantern Row. The curtains are shut. It could be any time at all.`],
    ['grenkov', 'stern', `No.`],
    ['blanche', 'stern', `I haven't said anything yet.`],
    ['grenkov', 'stern', `You were about to say the stitches again. It is not the stitches. We have been through the stitches.`],
    ['narr', '', `He crosses something out. Under it there's a whole page of things he's crossed out.`],
    ['blanche', 'stern', `Every one of them's been on my table, Grigori. I've had my hands on every single one. And I still can't tell you what they're FOR.`],
    ['grenkov', 'stern', `...I have done this all my life. I ought to see it.`],
    ['blanche', 'calm', `So should I.`],
    ['narr', '', `The candle spits. And then somebody starts hitting the front door with both hands.`, () => { sfx('thump'); quake(420, 6); }],
  ],
  told: () => {
    const n = S.fin.solved, late = [n - 1, n - 2].filter((k) => LAST_WHY[k] && k > 2).sort((a, b) => a - b), why = late.length > 1 ? late : [2, 4], [at, reason] = lastPlace();
    return [
      ['grenkov', 'stern', `Apprentice. What is happening? Is somebody dead?`],
      ['hero', 'grin', `No! Well, yes. Lots of people. But I know what they ARE!`],
      ['blanche', 'gasp', `Sweetheart, breathe. Sit down. Your boot's undone.`],
      ['hero', 'grin', `They're tarot cards. The major arcana. All of them!`],
      ['narr', '', `Nobody says anything. Mr. Grenkov puts his pen down very slowly.`],
      ['hero', 'stern', `Look. The Showman had four things on his table. A cup, a knife, a coin and a stick. Those are the four suits. One arm up, one arm down. He's the Magician.`],
      ...why.map((k) => ['hero', 'stern', LAST_WHY[k]]),
      ['hero', 'stern', `They were never dressed up as people. They were dressed up as PICTURES.`],
      ['blanche', 'gasp', `And the girl?`],
      ['hero', 'stern', `The Fool. The Fool hasn't got a number. She's zero. You can hit nothing as hard as you like, and it's still nothing.`],
      ['blanche', 'gasp', `...Oh. Oh, that's why. That's WHY!`],
      ['blanche', 'happy', n <= 6 ? `You worked that out already? On your own? Oh, you clever, clever thing!` : `You worked that out on your own? With a notebook? Oh, you clever, clever thing!`],
      ['blanche', 'smile', `I've got four diplomas on my wall, darling, and I was still counting thread.`],
      ['narr', '', `Mr. Grenkov hasn't moved. He's looking straight through you, at something a long way off.`],
      ['grenkov', 'stern', `It is an order.`],
      ['hero', 'stern', `Huh?`],
      ['grenkov', 'stern', `Cards have an order. So he has an order. For the first time, we know what he will do before he does it. How do we use that?`],
      ['hero', 'stern', `I was getting to that. It's the places.`],
      ['hero', 'stern', `Not all of them. But most of them were found somewhere that matched. The Fool was in a school. The High Priestess was in a library. And where do you put an Emperor?`],
      ['grenkov', 'squint', `In the Town Hall.`],
      ['hero', 'grin', `In the Town Hall! So the next card might tell us where he's going.`],
      ['blanche', 'calm', `And what's the next card, sweetheart?`],
      ['hero', 'stern', `${cap(ARC[n].real)}. There hasn't been one today yet.`],
      ...(n >= 20 ? [['grenkov', 'stern', `The twentieth. Then after this one, there is only the World.`], ['hero', 'stern', `...Yeah. So let's not have a tomorrow like that.`]] : []),
      ['narr', '', `Blanche unfolds a map of the city over the cups. All three of you lean in.`],
      ['hero', 'stern', `${cap(at)}. It's got to be. ${reason}`],
      ['grenkov', 'stern', `...Yes. That is where I would put it.`],
      ['hero', 'stern', `Should I call the others? Isabella could be here in ten minutes. Kaz and Winnie, John...`],
      ['blanche', 'calm', `No, darling. It's a lovely lead, but it's only a lead. If we're wrong, I don't want everybody standing in the same wrong place.`],
      ['blanche', 'smile', `Let them keep looking everywhere else. The three of us can go and see.`],
      ['grenkov', 'stern', `Get your boot on, apprentice.`],
      ['hero', 'stern', `It IS on.`],
      ['grenkov', 'squint', `Then tie it.`],
    ];
  },
  car: () => {
    const [at] = lastPlace();
    return [
      ['narr', '', `Blanche drives. She drives the way she does everything else: quickly, kindly, and without asking anybody.`],
      ['blanche', 'calm', `I think we'd better leave the car a long way off, and walk the rest. I don't want him to hear us coming.`],
      ['grenkov', 'stern', `It would be better still if he never arrived. If we could stop him before he gets to ${at}.`],
      ['hero', 'stern', `Hang on. Luckily for us, there's only one proper way to get to ${at}. The river road. If you're coming from the city, you've got to walk along it.`],
      ['hero', 'grin', `So let's not go there at all. Let's wait for him on the way.`],
      ['blanche', 'happy', `Oh, he's on FIRE today, Grigori.`],
      ['grenkov', 'calm', `Do not encourage it. ...It is a good plan.`],
    ];
  },
  hide: () => [
    ['narr', '', `The river road. It's a beautiful day, for once. There isn't a soul on it.`],
    ['hero', 'stern', `So. Where do we hide?`],
    ['grenkov', 'stern', `The corner of that house. I will stand behind the wall. I am good with walls.`],
    ['blanche', 'smile', `I'll take the bushes on the left. Don't look at me like that. I've hidden in worse, in better shoes.`],
    ['hero', 'smile', `And I'll go behind the lamp post.`],
    ['grenkov', 'squint', `You are wider than the lamp post.`],
    ['hero', 'stern', `...I'll go behind the tree.`],
    ['blanche', 'calm', `On your count, sweetheart. Nobody moves until he's right in front of us.`],
  ],
  wait: () => [
    ['narr', '', `So you wait.`],
    ['narr', '', `The river goes by. A leaf comes down. Your foot goes to sleep.`],
  ],
  comes: () => [
    ['narr', '', `And then there's somebody on the road.`],
    ['narr', '', `He's got a hood up, in the sun. He's carrying a sack over one shoulder, and it's heavy. He isn't in any hurry.`],
    ['hero', 'stern', `(Not yet.)`],
    ['narr', '', `You can hear his boots now. And something else, dragging a little, inside the sack.`, () => focusArt(0.22, 0.7, 1.5, 5000)],
    ['hero', 'stern', `(Not yet...)`],
    ['hero', 'stern', `(One.)`, () => sfx('thump')],
    ['hero', 'stern', `(Two.)`, () => { sfx('thump'); focusArt(0.22, 0.7, 2.1, 1600); }],
    ['hero', 'stern', `Three!`, () => { sfx('crit'); quake(300, 5); }],
    ['narr', '', `All three of you step out in front of him.`],
    ['narr', '', `He stops. He doesn't look surprised. He puts up one hand, and takes hold of his hood.`],
    ['narr', '', `"So we meet again..."`],
  ],
  met: () => [
    ['grenkov', 'stern', `Again? I do not know you.`],
    ['e:will:???', '', `No?`],
    ['blanche', 'gasp', `...`],
    ['blanche', 'gasp', `Grigori. Look at his eyes.`, () => focusArt(0.545, 0.35, 1.7, 2600)],
    ['grenkov', 'stern', `I see stitches. I have seen a great many stitches this month.`],
    ['blanche', 'stern', `Not the stitches. The EYES. ...They're Will's.`],
    ['grenkov', 'shock', `Will is dead, Blanche. This person in front of us cannot be...`],
    ['blanche', 'stern', `True. Because we haven't been seeing any corpses getting up for no reason lately, have we?`],
    ['narr', '', `Mr. Grenkov opens his mouth. He closes it again.`],
    ['e:will:???', '', `She always was the quick one.`, () => focusArt(0.5, 0.5, 1, 2200)],
    ['e:will:Will', '', `Will Parris. Exorcist. It's all right, Grigori. I'd hardly know me, either.`],
    ['hero', 'shock', `Will Parris? THE Will Parris? The one who could find anything?`],
    ['e:will:Will', '', `I still can. How do you think I found all of them?`],
    ['hero', 'stern', `(John's mentor. Oh, no. ...Oh, John.)`],
    ['blanche', 'gasp', `You died. You died in the Confluence. We buried you, Will.`],
    ['e:will:Will', '', `You buried some of me.`],
    ['hero', 'stern', `Wait. What's the Confluence?`],
    ['grenkov', 'stern', `Ten years ago. Every infernal creature there is, everywhere, all at once. Most of us did not come home.`, must(() => { memory(true); setTimeout(() => { if (view.memory) memory(false); }, 1100 / OPT.speed); })],
    ['hero', 'shock', `...!`],
    ['narr', '', `And it's gone again. The road, the river, the sun. Nobody else has noticed.`],
    ['e:will:Will', '', `I did die. And then a witch found a use for me. She had a ritual to finish, and I was a part of it.`],
    ['e:will:Will', '', `She failed. So I was given this. This... life, if you want to call it one. To get up, and do it again. Properly, this time.`],
  ],
  plans: () => {
    const n = S.fin.solved;
    return [
      ['blanche', 'stern', `Do WHAT again, Will? What is it all for?`],
      ['e:will:Will', '', `No.`],
      ['hero', 'stern', `No?`],
      ['e:will:Will', '', `Only a fool explains his plans to the people who've come to stop him. And it would be a waste of time. I haven't got much of that, and neither have you.`],
      ['grenkov', 'stern', `Then I will say it plainly. You will not be allowed to go on with this.`],
      ['narr', '', `He puts the sack down. He does it gently, as if whoever's in it were asleep.`],
      ['e:will:Will', '', `The power from the Fool to ${lastFought()}...`],
      ...(n >= 15 ? [['blanche', 'stern', `Grigori. That's nearly all of them.`]] : n <= 6 ? [['e:will:Will', '', `It's fewer than I'd have liked. You were quick.`]] : []),
      ['e:will:Will', '', `That should be enough to defeat you all.`],
    ];
  },
  fell1: () => [['narr', '', `You're looking at the sky through the leaves. It's a very blue sky. Somebody has you by the collar, and is pulling.`], ['blanche', 'stern', `Up. Up, sweetheart. He's not finished, so neither are we.`], ['hero', 'hurt', `...Again.`]],
  enough: () => [
    ['narr', '', `He goes down on his knees. The light runs out of his hands, and between the stones.`],
    ['blanche', 'gasp', `That's enough! Will, that's ENOUGH. Please.`],
    ['grenkov', 'stern', `Stop this. Stop it before you truly die a second time. I do not want to see it once more.`],
    ['blanche', 'stern', `We'll find a way to cure you. I don't care what she did, or how long it takes. I'll sit up every night with you, if I have to.`],
    ['e:will:Will', '', `A cure.`],
    ['e:will:Will', '', `You think somebody did this TO me. You still don't see it. I've been given the greatest opportunity anybody ever had.`],
    ['grenkov', 'stern', `And John? What do I tell John?`],
    ['narr', '', `For a second, he isn't looking at any of you.`],
    ['e:will:Will', '', `...Tell him nothing. He'll understand, when it's done.`],
    ['hero', 'stern', `When WHAT'S done?`],
    ['e:will:Will', '', `To get rid of them. Every infernal creature there is. Not one street. Not one night. ALL of them.`],
    ['e:will:Will', '', `And I am not going to fumble that. Not for you. Not for anybody.`],
    ['blanche', 'gasp', `Those were PEOPLE, Will!`],
    ['e:will:Will', '', `They were corpses. I only ever wanted to use as many as I needed.`],
    ['e:will:Will', '', `But I can always find some more...`],
  ],
  more: () => [['e:will_two:Will', '', `Or CREATE some more!`, () => { sfx('boom'); quake(900, 9); }]],
  fell2: () => [['narr', '', `White. Everything's white. Then there are stones, against your cheek, and somebody very big standing between you and it.`], ['grenkov', 'stern', `Breathe. Then get up. In that order.`], ['hero', 'hurt', `...Right. Again.`]],
  // the third round of the second half (wideOpen()): on the stage, with him standing there
  full: () => [
    ['narr', '', `You hit them, and they keep coming. You hit them harder, and they keep coming. And he's hardly even looking at you.`],
    ['hero', 'hurt', `We can't... There's no END to them.`],
    ['grenkov', 'stern', `Blanche.`],
    ['blanche', 'stern', `I know, Grigori.`],
    ['grenkov', 'stern', `I had hoped that nobody would ever make me do this again.`],
    ['blanche', 'calm', `So had I. Stay behind us for a second, sweetheart.`],
    ['hero', 'shock', `What are you two...`],
    ['grenkov', 'stern', `You asked me once how many more than three, apprentice.`],
    ['grenkov', 'stern', `Count.`],
  ],
  // the picture of the two of them, right after that; and then they're back in it, in their shirtsleeves
  pair: () => [
    ['narr', '', `Two coats land on the road. Neither of them looks round. They each put out a fist, and the fists meet in the middle, as if they'd done it a thousand times.`],
    ['narr', '', `Somewhere under your feet, the street hums.`, () => quake(700, 4)],
    ['grenkov', 'calm', `You have been practising.`],
    ['blanche', 'smile', `Ten years, Grigori. Every night, after the last patient. And you?`],
    ['grenkov', 'calm', `Every morning. Before the tea.`],
    ['blanche', 'calm', `I couldn't have kept up with you for a minute, before the Confluence.`],
    ['grenkov', 'stern', `No. And I could not have kept up with what you are now. We had to be stronger. There were so few of us left to do it.`],
    ['blanche', 'stern', `He doesn't know, does he? Will. He only remembers the two we used to be.`],
    ['grenkov', 'glare', `Then it is time that we showed him.`],
    ['grenkov', 'stern', `And you also, apprentice. You have seen what one star can do. Now you will see four.`],
    ['hero', 'shock', `FOUR?!`],
    ['blanche', 'grin', `Oh, don't let him be modest, sweetheart. I'VE got four. He's a candidate for his fifth.`],
    ['hero', 'shock', `A fifth? You said five was a LEGEND!`],
    ['grenkov', 'squint', `It is only an application. There are a great many forms.`],
    ['blanche', 'smile', `Ready, Grigori?`],
    ['grenkov', 'glare', `Always.`],
  ],
  // afterwards. The colour goes out of the picture while they talk (view.drain); and then he does
  dead: () => [
    ['narr', '', `And then it's only a road again. The river, and a lamp, and somebody lying under it. For a while, nobody says anything.`],
    ['hero', 'hurt', `Is it... Is that it? Is it over?`],
    ['blanche', 'calm', `It's over, sweetheart.`],
    ['grenkov', 'stern', `There will not be another card.`],
    ['hero', 'stern', `The World. He never got to it.`],
    ['grenkov', 'calm', `No. Because you worked it out. Remember that part also, when you think about today.`],
    ['narr', '', `Mr. Grenkov sits down on the kerb, quite suddenly, like somebody whose strings have been cut. He looks at his hands.`],
    ['grenkov', 'closed', `I carried his coffin, Blanche.`],
    ['blanche', 'calm', `I know. I was on the other side of it.`],
    ['narr', '', `Under the lamp, the stitches are letting go. One, and then another, all by themselves. There's a little less of him every time you look.`],
    ['blanche', 'gasp', `Grigori. He's still breathing.`],
  ],
  words: () => [
    ['narr', '', `She's on her knees beside him before she's finished saying it. His eyes don't open.`],
    ['e:will_last:Will', '', `Black magic. For power. Me... I used to hunt people for less.`],
    ['blanche', 'calm', `Shh. Don't talk, Will.`],
    ['e:will_last:Will', '', `Twenty-two cards, Blanche... and I was the Fool all along.`],
    ['narr', '', `Another stitch.`],
    ['e:will_last:Will', '', `At least I can rest, now. The two most gifted exorcists I ever knew... and look at you. Look what you've become.`],
    ['e:will_last:Will', '', `There isn't a thing in Hell... that stands a chance.`],
    ['narr', '', `His voice gives out. Blanche takes his hand, and Mr. Grenkov takes the other one. For a long moment there's only the river.`],
    ['e:will_last:Will', '', `Oh... and say hello to John for me.`],
    ['e:will_last:Will', '', `I'm sure he grew up to be a fine exorcist, too...`],
    ['narr', '', `And he's gone.`],
  ],
  // the commercial district, on foot, and somebody he knows
  walk: () => [
    ['narr', '', `They wouldn't let you help with the rest of it. "Go home, sweetheart," Blanche said. So you're walking home. The long way.`],
    ['narr', '', `It's raining a little. Not enough to run from. People go past you with their shopping, and nobody knows.`],
    ['hero', 'hurt', `("Say hello to John for me.")`],
    ['hero', 'stern', `(How do you even start a sentence like that?)`],
  ],
  beckon: () => [
    ['narr', '', `And then you look up. A long way down the pavement there's somebody leaning against the wall, with his face turned up to the rain.`],
    ['hero', 'stern', `(...John.)`],
    ['narr', '', `He's seen you. He doesn't wave. He lifts one hand, two fingers, just enough. Come here.`, () => focusArt(0.17, 0.18, 1.8, 5200)],
    ['narr', '', `You go.`],
  ],
  rain1: () => [
    ['narr', '', `He doesn't look at you. He's looking at where the sky would be.`],
    ['john', 'calm', `Blanche told me what happened. She had the decency to do it in person.`],
    ['hero', 'hurt', `John. I'm so sorry.`],
    ['john', 'calm', `You asked them about the Confluence.`],
    ['hero', 'stern', `They said... every infernal creature there is, all at once. They said most of you didn't come home.`],
    ['john', 'calm', `Yes.`],
    ['john', 'calm', `Raincourt had many exorcists, ten years ago. I knew all of them. They taught me. They fed me.`],
    ['john', 'stern', `Then the invasion came, with no warning. They went out to protect this city. And the world.`],
    ['john', 'stern', `They died doing it. Almost everyone I knew. Not Blanche. Not Mr. Grenkov.`],
    ['narr', '', `A bus goes by. He waits for it.`],
    ['john', 'closed', `Among them, my mentor. Will Parris.`],
  ],
  rain2: () => [
    ['narr', '', `The rain runs down his face. Some of it is rain.`],
    ['john', 'stern', `To think that he, of all men, gave in to witchcraft.`],
    ['john', 'closed', `It is as if my heart had been torn out of my chest.`],
    ['narr', '', `He says it exactly the way he says everything else. It's the worst thing you've ever heard.`],
    ['hero', 'hurt', `He was sorry, John. At the end. He said to say hello to you. He said he was sure you'd grown up to be a fine exorcist.`],
    ['narr', '', `It's a long time before he answers.`],
    ['john', 'closed', `Then he regretted it. At least there is that.`],
  ],
  photo: () => [
    ['narr', '', `He takes something out of the inside of his coat. The corners have gone soft.`],
    ['john', 'calm', `I still carry this. After all these years.`],
    ['hero', 'smile', `...You look furious.`],
    ['john', 'calm', `He had touched my hair.`],
    ['john', 'stern', `I never had a father. I had him.`],
    ['john', 'stern', `I loved him. I was too childish to tell him so.`],
    ['narr', '', `His thumb is over the edge of it, where it's most worn. It's been there a lot.`],
    ['john', 'calm', `I hope that he can rest now. In peace, and for good.`],
    ['john', 'closed', `And one day, if God in His mercy is willing, I will meet him in Heaven. Where he belongs.`],
    ['john', 'closed', `And I will tell him all of it.`],
  ],
  thanks: () => [['john', 'closed', `Thank you.`]],
  fell: () => [['narr', '', `The light goes out. The dead go down first, all together, as if somebody had let go of them.`], ['narr', '', `And then Will does.`]],
};

// ---- the day itself. Wherever the game was closed, it picks up from the last of its stages
async function lastDay() {
  const F = S.fin; F.stage = F.stage || 0;
  menu('', []); vnHide(); mapOff(); if (!$('.log')) gameLayout();
  if (!F.was) { F.was = partyNow(); save(); }
  if (F.stage < 1) { await lastNews(); applyParty(LAST_TWO); fullHeal(); drawHud(); F.stage = 1; save(); }
  if (F.stage < 2) { await lastRoad(); F.stage = 2; save(); }
  else if (F.stage === 2) { const d = await blackIn(900); clearStage('river', { art: null, focus: null }); log('The river road.', true); blackOut(d, 1200, false); await sleep(1300); }
  if (F.stage < 4) { holdBack(); wideNow = false; } // (closed in the middle of the second half)
  if (F.stage < 3) { await lastFight(1); await lastEnough(); F.stage = 3; save(); }
  else if (F.stage === 3) { const d = await blackIn(900); clearStage('river', { art: null, focus: null }); setArt('will_eyes', 1); log('The river road.', true); blackOut(d, 1200, false); await sleep(2200); }
  if (F.stage < 4) { await lastFight(2); await sleep(600); view.live = true; await talk(LAST_TALK.fell()); view.live = false; setArt('will_dead', 2200); view.still = true; await sleep(2300); holdBack(); F.stage = 4; save(); }
  else if (F.stage === 4) { const d = await blackIn(900); clearStage('river', { art: null, focus: null }); setArt('will_dead', 1); log('The river road.', true); blackOut(d, 1600, false); await sleep(1500); }
  if (F.stage < 5) { await lastWords(); F.stage = 5; save(); }
  await lastJohn(); await lastEnd();
}
// to Mr. Grenkov's: the two of them, stuck; and then him, through the door
async function lastNews() {
  if (S.day.home) { clearStage('room', { art: null, focus: null }); setArt(homeArt(), 700); await sleep(500); }
  await talk(LAST_TALK.got()); vnHide(); S.day.home = 0;
  await arcPlace('stuck', '<b>9 Lantern Row.</b> Morning, somewhere behind the curtains.');
  await talk(LAST_TALK.stuck()); vnHide();
  const d = await blackIn(700); clearStage('parlour', { art: null, focus: null }); await sleep(300); blackOut(d, 900, false); await sleep(800);
  await talk(LAST_TALK.told()); vnHide();
}
// the car, the river, and somebody with a sack
async function lastRoad() {
  await arcPlace('cityday', 'In Blanche\'s car.'); await talk(LAST_TALK.car());
  let d = await blackIn(1200); clearStage('river', { art: null, focus: null }); log('The river road.', true); await sleep(300); blackOut(d, 1400, false); await sleep(1300);
  await talk(LAST_TALK.hide()); vnHide();
  setArt('river', 900); await sleep(1100); await talk(LAST_TALK.wait());
  setArt('river_man', 2200); view.still = true; dread(0.45, 3000); await sleep(2400);
  await talk(LAST_TALK.comes()); vnHide();
  dread(0, 2500); view.focus = null; setArt('will_face', 3600); await sleep(4000); // his hood comes down, slowly
  view.still = false; await talk(LAST_TALK.met()); vnHide(); view.memory = false;
  view.focus = null; setArt(null, 900); await sleep(1000);
  await talk(LAST_TALK.plans()); vnHide();
}
// both halves of it. He's as strong as the day he was found out (arcPower()), in health and in blows; the first half is much the easier (measured: simulated fights, on Normal). Losing either: another go at that half
const LAST_POWER = { 1: () => ({ hpMul: arcPower() ** 0.5, atkMul: arcPower() ** 0.35 }), 2: () => ({ hpMul: arcPower() ** 0.4, atkMul: arcPower() ** 0.3 }) };
const lastFight = (k) => new Promise((won) => {
  const snap = fightSnap();
  const go = async () => {
    menu('', []); holdBack(); wideNow = false;
    if (!view.pale) { view.pale = { t0: clock(), at: [0.7, 0.45] }; sfx('mirror'); await sleep(1700); }
    if (k === 2) view.pale.t0 = clock() - 9000;
    paleWhite(0, 1, 1100); sfx('holy'); await sleep(1300);
    const opt = { scene: 'river', story: true, scale: true, hold: true, live: true, onWin: won, onLose: fell, ...LAST_POWER[k]() };
    if (k === 1) battle(['will'], { ...opt, bossSub: 'The river road', intro: '<b>The daylight goes out of the street, and into him.</b>', tips: { 1: [['tip', '', `He's Metanoia: strong against Mr. Grenkov's Harmonia. When he pulls the light in, block: next round, all of it comes out.`]] } });
    else battle(['dead_woman', 'will_two', 'dead_man'], { ...opt, final: true, protect: true, untilFull: true, onRound: wideOpen, tips: { 1: [['tip', '', `As long as he's on his feet, the dead get up again. A fallen one buys you a round or two: use it on him. Silence keeps them down.`]] }, intro: '<b>Something under the road is knocking.</b>' });
  };
  const fell = () => retryMenu(LAST_TALK[k === 1 ? 'fell1' : 'fell2'](), snap, go);
  go();
});
// the two of them, not holding back: other exorcists altogether, for as long as it lasts (D.ALLIES: grenkov_full, blanche_full), with whatever they had on; and back
function swapTwo(to) {
  MATES.forEach((w) => { const id = to(idOf(w)); if (!S[w] || !id || !D.ALLIES[id] || id === idOf(w)) return; S[w === 'ally' ? 'allyId' : 'allyId2'] = id; S[w].hp = Math.min(S[w].hp, aStat('maxHp', w)); S[w].sp = Math.min(S[w].sp, aStat('maxSp', w)); });
}
const letGoOne = (w) => { if (S[w] && idOf(w) === realOf(S.seen.four)) S[w === 'ally' ? 'allyId' : 'allyId2'] = S.seen.four; }; // (after a story fight they sat out: battle())
const letGo = () => swapTwo((id) => id + '_full'), holdBack = () => swapTwo((id) => (D.ALLIES[id] || {}).of);
// what's left of him. The colour goes out of the picture while they talk, and the last of it when he does
async function lastWords() {
  document.body.classList.add('bare'); wideNow = true; view.still = true; view.drain = clock();
  await talk(LAST_TALK.dead()); vnHide(); await sleep(900);
  await talk(LAST_TALK.words()); vnHide(); view.hush = true; await sleep(1600);
}
// and somebody has to tell John. (Somebody already has)
async function lastJohn() {
  menu('', []); document.body.classList.add('bare'); const d = await blackIn(3400); wideNow = false; clearStage('avenue', { art: null, focus: null }); view.still = true; setArt('avenue', 1); log('The commercial district.', true); await sleep(1500); blackOut(d, 3200, false); await sleep(3000);
  await talk(LAST_TALK.walk()); vnHide(); setArt('john_street', 2200); await sleep(2500); await talk(LAST_TALK.beckon()); vnHide();
  view.still = false; // (what he's got to say has music under it: score.js)
  for (const [art, ms, lines] of [['john_rain1', 1600, 'rain1'], ['john_rain2', 2400, 'rain2'], ['john_photo', 2000, 'photo']]) { setArt(art, ms); view.focus = null; await sleep(ms + 300); await talk(LAST_TALK[lines]()); vnHide(); }
  setArt('john_smile', 2800); await sleep(3600); await talk(LAST_TALK.thanks()); await sleep(1500);
}
// his knees, and what he says; and then his eyes
async function lastEnough() {
  view.pale = null; view.still = true; setArt('will_down', 1100); await sleep(1500);
  await talk(LAST_TALK.enough()); vnHide(); // (the last thing he says runs straight on into the next picture)
  sfx('mirror'); setArt('will_eyes', 1300); view.pale = { t0: clock(), at: [0.6, 0.45] }; await sleep(1900);
  await talk(LAST_TALK.more()); vnHide(); view.still = false;
  ['hero'].concat(matesIn()).forEach((u) => { const me = mate(u); me.hp = Math.max(me.hp, Math.ceil(statOf(u, 'maxHp') * 0.8)); me.sp = Math.max(me.sp, Math.ceil(statOf(u, 'maxSp') * 0.8)); }); // Blanche, between one breath and the next
  drawHud();
}
// the second half, from its third round on (or sooner, if it's going badly): the two of them stop holding back (B.full: combat.js). Until then he can't go down
const WIDE = 0.55; // what's left of his blows, and the dead's, with those two in the way (measured: played with a bit of thought, it's won on any day; at random, only the early ones)
async function wideOpen(round) {
  if (B.full || round < 2) return;
  const low = ['hero'].concat(matesIn()).some((u) => hpOf(u) < statOf(u, 'maxHp') * 0.4); if (round < 3 && !low) return;
  const boss = B.foes.find((f) => f.boss); if (!(boss.hp > 0)) return;
  menu('', []); view.live = true; await talk(LAST_TALK.full()); view.live = false; if (!B) return;
  // the picture of the two of them, over the fight; and while it's up, they change places with who they really are
  document.body.classList.add('bare'); stage.ov.style.visibility = 'hidden'; sfx('aura'); const pale = view.pale; view.pale = null; wideNow = true; setArt('full_pair', 1100); await sleep(1300);
  await talk(LAST_TALK.pair()); vnHide(); if (!B) return;
  letGo(); Object.assign(view, { ally: 'back', ally2: 'back' }); B.full = true; B.foes.forEach((f) => (f.atk = Math.round(f.atk * WIDE))); S.seen.full = 1;
  ['hero'].concat(matesIn()).forEach((u) => { const me = mate(u); me.hp = statOf(u, 'maxHp'); me.sp = statOf(u, 'maxSp'); ['bleed', 'stun', 'blind', 'weaken', 'fear'].forEach((s) => (bst(u)[s] = 0)); });
  setArt(null, 900); view.pale = pale; await sleep(950); document.body.classList.remove('bare'); stage.ov.style.visibility = ''; if (!B) return;
  sfx('boom'); quake(1200, 12); glow(1500, 'gold'); drawHud();
  log(`<b>Mr. Grenkov and Blanche aren't holding back any more.</b> Everybody's on their feet, and healed, and his light has to get past the two of them now: it hits half as hard. The two of them have new Oath Skills, and get ${AL('ally').spBack} SP back every round.`); await sleep(1200); if (!B) return;
  view.live = true; await talk([['tip', '', `Mr. Grenkov: a wall in front of one of you that lasts three rounds, unsteady ground under an enemy, and two walls that close. Blanche: she takes the damage out of anybody and carries it herself, and then she gives it back, harder.`]]); if (B) view.live = false;
}
// the end of the chapter, and of act 1: the party from before, and the days are the player's again
async function lastEnd() {
  const F = S.fin; menu('', []);
  const c = await titleCard('Chapter 4 · The World on a String', 'End', { fadeIn: 4800, hold: 3000, keep: true });
  F.last = 1; const was = F.was || []; delete F.was; delete F.stage; view.still = false; holdBack(); applyParty(was); fullHeal(); S.day.home = 0; save(); document.body.classList.remove('bare');
  await popup({ kicker: 'Chapter 4', title: 'The World on a String', stamp: '★', html: `You worked it out on day ${F.solved}. Will Parris was at ${Math.round(arcPower() * 100)}% of his strength.<br><br>The days are yours again.`, foot: 'And there\'s one more thing.' });
  await fourPick(); // (four.js)
  cityMap(); blackOut(c, 1400, false);
}

// ---- plugging it in
{
  const { morning, shut, goal } = NEXT;
  NEXT.morning = async () => { if (!lastOn()) return morning(); await lastDay(); return true; };
  NEXT.shut = () => lastOn() || shut();
  NEXT.goal = () => (S.ch === 4 && S.fin && S.fin.solved ? (S.fin.last ? ['The days are yours', 'Will Parris is at rest. Missions, friends, a rest: whatever you like. Chapter 5 is waiting at home: only its beginning, so far.'] : ['The river road', `They're the major arcana, and today's is ${ARC[S.fin.solved].real}. Stop him before he gets to ${lastPlace()[0]}.`]) : goal());
}
