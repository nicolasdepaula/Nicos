// Downtown Exorcist · js/game/story-last.js
// The day he works it out (the end of act 1, SPOILERS): to Mr. Grenkov's with it, where the next one would have been, the river road, and
// Will Parris, twice. It starts at the right answer (arcSolved(), story-act1.js) and plugs into the days through NEXT (core.js).
// The user's script; still being written: it stops when Will goes down the second time.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// S.fin, from here on: solved (the day he got it), stage: how far into that day he is (0 the news, 1 the river, 2 the fight, 3 the second
// half of it), was: who was in the party before, last: it's over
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
    ['hero', 'stern', `To do what?`],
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
  if (F.stage < 3) { await lastFight(1); await lastEnough(); F.stage = 3; save(); }
  else { const d = await blackIn(900); clearStage('river', { art: null, focus: null }); setArt('will_eyes', 1); log('The river road.', true); blackOut(d, 1200, false); await sleep(2200); }
  await lastFight(2); await lastEnd();
}
// to Mr. Grenkov's: the two of them, stuck; and then him, through the door
async function lastNews() {
  if (S.day.home) { clearStage('room', { art: null, focus: null }); setArt('home', 700); await sleep(500); }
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
    menu('', []);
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
async function wideOpen(round) {
  if (B.full || round < 2) return;
  const low = ['hero'].concat(matesIn()).some((u) => hpOf(u) < statOf(u, 'maxHp') * 0.4); if (round < 3 && !low) return;
  const boss = B.foes.find((f) => f.boss); if (!(boss.hp > 0)) return;
  menu('', []); view.live = true; await talk(LAST_TALK.full()); view.live = false; if (!B) return;
  matesIn().forEach((u) => { const me = S[u]; me.hp = Math.max(1, me.hp); }); // (whoever was down gets up by themselves)
  Object.assign(view, { ally: 'back', ally2: 'back' });
  for (const id of LAST_TWO) { const u = MATES.find((x) => idOf(x) === id); sfx('aura'); quake(900, 9); await oathCut(u, { name: id === 'grenkov' ? 'Mr. Grenkov' : 'Dr. Abelard' }, AL(u).splash, '★★★★'); if (!B) return; }
  B.full = true; S.seen.full = 1; sfx('boom'); quake(1200, 12); glow(1500, 'gold');
  ['hero'].concat(matesIn()).forEach((u) => { const me = mate(u), mx = statOf(u, 'maxHp'), n = mx - me.hp; me.hp = mx; me.sp = statOf(u, 'maxSp'); if (n > 0) floatAt(posX(u), 120, '+' + n, 'heal'); ['bleed', 'stun', 'blind', 'weaken', 'fear'].forEach((s) => (bst(u)[s] = 0)); });
  log(`<b>Mr. Grenkov and Blanche aren't holding back any more.</b> Everybody's on their feet, and healed. Their blows land much harder, his barely move them, and their SP comes back every round.`); drawHud(); await sleep(1300);
}
// he's down. (What comes next isn't written yet: the days are the player's again)
async function lastEnd() {
  const F = S.fin; menu('', []); await sleep(600); view.live = true; await talk(LAST_TALK.fell()); view.live = false;
  const c = await titleCard('Chapter 4', 'To be continued', { fadeIn: 2600, hold: 1200, keep: true });
  F.last = 1; const was = F.was || []; delete F.was; delete F.stage; applyParty(was); fullHeal(); S.day.home = 0; save();
  await popup({ kicker: 'To be continued', title: 'Will Parris', stamp: '★', body: `You worked it out on day ${F.solved}. He was at ${Math.round(arcPower() * 100)}% of his strength.`, foot: 'The story isn\'t written past here yet. The days are yours again.' });
  cityMap(); blackOut(c, 1400, false);
}

// ---- plugging it in
{
  const { morning, shut, goal } = NEXT;
  NEXT.morning = async () => { if (!lastOn()) return morning(); await lastDay(); return true; };
  NEXT.shut = () => lastOn() || shut();
  NEXT.goal = () => (S.ch === 4 && S.fin && S.fin.solved ? (S.fin.last ? ['To be continued', 'Will Parris is down. (The story continues soon.) Until then, the days are yours.'] : ['The river road', `They're the major arcana, and today's is ${ARC[S.fin.solved].real}. Stop him before he gets to ${lastPlace()[0]}.`]) : goal());
}
