// Downtown Exorcist · js/game/story-ch3.js
// Chapter 3: Fool's Errand. A few days after the Drowned Rat: mended, sworn, and on his own again.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ Chapter 3: Fool's Errand
// S.chStep: null = from the top (Kaz goes home, his call, a change of clothes), 'out' = dressed and
// ready to go (the story stops there for now)
// the hero's oath outfits (assets/outfits/<principle>/), worn from this chapter on: S.outfit
const OUTFIT_NAME = { kratos: 'Church Grim', metanoia: 'Gargoyle', harmonia: 'Church Bells', genesis: 'Yew Tree', gnosis: 'Stained Glass', apeiron: 'Pilgrim' };
// the hero's splash art (the gear and skill menus): his oath outfit's, once he wears one
const heroSplash = () => (S && S.outfit ? 'splash_' + S.outfit : 'splash');
async function chapter3(under) {
  gameLayout(); vnHide(); menu('', []);
  if (S.chStep === 'out') { // free days in the city (city.js)
    await A.dress(S.outfit);
    if (S.day && S.day.home) wakeUp3(); else cityMap();
    if (under) blackOut(under, 1500, false); return;
  }
  S.ally = null; dropAlly2(); // Kaz has gone home to mend (his gear stays with him: S.eq.ally)
  fullHeal(); drawHud();
  clearStage('room', { art: null, focus: null });
  if (!under) under = await blackIn(1800);
  const card = await titleCard('Chapter 3', 'Fool\'s Errand', { hold: 2600, keep: true });
  if (under) under.remove();
  await sleep(900);
  setArt('cereal', 1);
  log('<b>Chapter 3: Fool\'s Errand.</b> A few days later.', true);
  await blackOut(card, 4200);
  await popup({ kicker: 'Party', title: 'Kaz left the party', body: 'He\'s gone home to let his ribs knit. For now, it\'s just you.',
    buttons: [{ label: 'OK', primary: true, value: true }], stamp: 'Left' });
  await talk(P.foolsCall());
  await talk(P.newLook()); vnHide(); menu('', []);
  // a change of clothes: his oath's outfit, from now on
  const pr = S.oath || S.oathPr || 'kratos', d = await blackIn(1400);
  S.outfit = pr; await A.dress(pr); save();
  setArt(null, 1); clearStage('room', { art: 'street', over: true, focus: null, hero: 'front', heroX: 192 }); // out the door, in the new clothes
  await sleep(500); blackOut(d, 1600, false); await sleep(1500);
  await talk(P.newLook2(pr)); vnHide(); menu('', []);
  view.hero = null; setArt('splash_' + pr); await sleep(2800); // the new look, full size
  await popup({ kicker: 'New look', title: OUTFIT_NAME[pr], body: `Your ${D.PRINCIPLES[pr].name} oath, worn on your sleeve. This is how you look from now on: in the streets, in fights, everywhere.`,
    buttons: [{ label: 'OK', primary: true, value: true }], stamp: 'Worn' });
  S.chStep = 'out'; S.day = newDay(1); save(); // still the morning: out into the city
  const end = await blackIn(1800);
  await sleep(600);
  cityMap(); blackOut(end, 1600, false);
}
