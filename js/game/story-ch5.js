// Downtown Exorcist · js/game/story-ch5.js
// SPOILERS. Chapter 5, no name yet: six months later, and he says what's happened since. It's only been told this far.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// Work in progress: it's a look ahead, so nothing here is saved. It's offered at home once chapter 4 is over (fiveReady()), and afterwards the free days carry on as they
// were, before the six months. When the chapter goes on from here it becomes S.ch 5, with its steps in STEPS.
const PLACEHOLDER = ['ch5_flat', 'ch5_witches', 'ch5_training', 'ch5_blanche', 'ch5_isabella']; // cards saying what goes there (tools/build_placeholders.py), until the user's pictures come
const fiveReady = () => !!(S && !FREE && S.ch === 4 && S.fin && S.fin.last && S.seen.four);
P.sixMonths = () => [
  // (the sunny days are only weather: the user said so. Odd, and nothing behind it)
  ['hero', 'shock', `Yes, that's the sun. In Raincourt. It's been out for days in a row now.`],
  ['hero', 'stern', `It's very weird. I keep taking an umbrella with me, just in case. People have started to stare.`],
  ['hero', 'smile', `But no, nothing's behind it. I asked. Sometimes weather is just weather.`],
  ['hero', 'smile', `Anyway. It's been a while.`],
  ['hero', 'stern', `Six months since we beat Will, to be more precise. And a lot has happened in the meantime.`],
  // his old place
  ['hero', 'smile', `For starters, I left my old place.`, () => setArt('room_grey', 1100)],
  ['hero', 'hurt', `Cleaning it up was harder than it seemed. And it seemed pretty hard.`],
  ['hero', 'shock', `Turns out there was a perfectly nice room under all that.`, () => setArt('room_empty', 2200)],
  // Kaz, and Sayu
  ['hero', 'smile', `Kaz wanted somebody to share a place with, to save some money. I've tasted that man's cooking. I said yes before he'd finished asking.`, () => setArt('ch5_flat', 1100)],
  ['hero', 'stern', `Sayu came along, of course. Without Kaz, she's barely functional as a regular human being.`],
  ['hero', 'shock', `You've seen how I used to live. Next to her, I'm the tidiest person on Earth.`],
  ['hero', 'smile', `She's saved my life about a thousand times by now. If she hadn't, I'd be a lot less kind about it.`],
  // Winnie and John
  ['hero', 'smile', `Winnie's still at it, and she's getting even more of a reputation for hunting witches.`, () => setArt('ch5_witches', 1100)],
  ['hero', 'stern', `John often goes with her now. It's in honour of his mentor. Who has died twice, at this point.`],
  // Mr. Grenkov
  ['hero', 'smile', `And Grenkov finally decided to train me properly. The exorcist arts, from the man himself.`, () => setArt('ch5_training', 1100)],
  ['hero', 'smile', `Between that and what I did to help stop Will, he says I more than deserve to be Rank 2.`],
  ['hero', 'stern', `Getting there usually takes a lot longer. But he's willing to take it to trial, and speak on my behalf.`],
  ['hero', 'shock', `Grenkov. Saying nice things about me. In front of people.`],
  // Blanche
  ['hero', 'stern', `Then there's Blanche. She's been very mysterious.`, () => setArt('ch5_blanche', 1100)],
  ['hero', 'stern', `We've seen a lot less of her since Will. And these last couple of months, not at all.`],
  ['hero', 'stern', `Grenkov's even selling the exorcist supplies in her place, for the time being. He has yet to call me "sweetheart".`],
  ['hero', 'stern', `What's she been working on? Absolutely no one knows.`],
  // Isabella
  ['hero', 'smile', `And Isabella... Isabella's probably the one who's stayed pretty much the same.`, () => setArt('ch5_isabella', 1100)],
  ['hero', 'smile', `Still a very good exorcist. Still an exercise junkie. Still going to St. Cassian's.`],
  ['hero', 'stern', `Little did she know that hers was the life that was going to change the most...`],
];
async function chapter5() {
  if (!fiveReady()) return;
  menu('', []); let c = await blackIn(1400); mapOff();
  const card = await titleCard('Raincourt', 'Chapter 5', { hold: 1800, keep: true }); if (c) c.remove();
  clearStage('avenue', { art: null, focus: null, fair: true }); setArt('cityday', 1); log('', true); // a sunny day over the city, whatever today's weather is
  blackOut(card, 2000, false); await sleep(5200); // time to look at it
  await talk(P.sixMonths()); vnHide(); menu('', []);
  c = await titleCard('WIP', 'Thanks for playing', { fadeIn: 2600, hold: 3000, keep: true });
  view.fair = false; if (S.day.home) wakeUp3(); else cityMap();
  blackOut(c, 1400, false);
}
