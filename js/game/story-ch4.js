// Downtown Exorcist · js/game/story-ch4.js
// Chapter 4. It has no title yet, and no story beyond its first morning: the free days carry on (city.js).
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// S.chStep: null = the chapter card, then home, the morning after; 'free' = free days in the city
// (under: a black screen or a card that's still up, to fade out from)
async function chapter4(under) {
  gameLayout(); vnHide(); menu('', []);
  await A.dress(S.outfit);
  if (S.chStep !== 'free') {
    clearStage('room', { art: null, focus: null });
    if (!under) under = await blackIn(1200);
    const card = await titleCard('Raincourt', 'Chapter 4', { hold: 2000, keep: true });
    if (under) under.remove();
    under = card;
    S.chStep = 'free'; if (!S.day) { S.day = newDay(1); S.day.home = 1; } save();
    await popup({ kicker: 'New contact', title: 'John Bellarmine', stamp: '✝', html: 'He can join your party now: the <b>Party</b> button on the map. He\'s on your phone too (☰ → Bonds), and you\'ll find him around the city like the others. Walking, mostly.' });
  }
  if (S.day && S.day.home) return wakeUp3(under);
  cityMap();
  if (under) blackOut(under, 1500, false);
}
