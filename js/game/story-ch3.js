// Downtown Exorcist · js/game/story-ch3.js
// Chapter 3: Fool's Errand. A few days after the Drowned Rat: mended, sworn, and on his own again.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ Chapter 3: Fool's Errand
// S.chStep: null = from the top (Kaz goes home, his call, a change of clothes); 'out' = the seven free
// days (city.js); 'laundry' = day 8, "Required Reading": nobody answers at 9 Lantern Row (from the top);
// 'library' = upstairs in Grenkov's library, choosing abilities; 'roam' = free days again; 'caller' = a
// stranger has called: the Vellgate, tonight; 'vellgate' = that night, in the great hall with Winnie and
// Kaz (the story stops there for now)
// the hero's oath outfits (assets/outfits/<principle>/), worn from this chapter on: S.outfit
const OUTFIT_NAME = { kratos: 'Church Grim', metanoia: 'Gargoyle', harmonia: 'Church Bells', genesis: 'Yew Tree', gnosis: 'Stained Glass', apeiron: 'Pilgrim' };
// the hero's splash art (the gear and skill menus): his oath outfit's, once he wears one
const heroSplash = () => (S && S.outfit ? 'splash_' + S.outfit : 'splash');
// the wardrobe: his oath's outfit or the clothes he started in, his choice once he's been given it.
// What it changes, said wherever he can change it:
const OUTFIT_TIP = 'Outfits change your splash art, your portraits and your sprites (in the streets and in fights). The painted story scenes always show you in the clothes you started in.';
const oathOutfit = () => S.oath || S.oathPr || 'kratos';
// the free days in the city (city.js): before day 8, and after it
const roaming = () => !!S && S.ch === 3 && ['out', 'roam', 'caller'].includes(S.chStep);
const canChangeOutfit = () => !!S && !FREE && !B && (S.ch > 3 || roaming() || (S.ch === 3 && S.chStep === 'library'));
// the Outfit button (☰ → Party → you): true if he changed
async function wardrobe() {
  const pr = oathOutfit(), now = S.outfit || null;
  const v = await popup({ kicker: 'Outfit', title: 'What to wear', body: OUTFIT_TIP,
    buttons: [{ label: OUTFIT_NAME[pr] + (now === pr ? ' (wearing)' : ''), primary: now !== pr, value: pr }, { label: 'Your old clothes' + (now ? '' : ' (wearing)'), primary: !!now, value: 'old' }, { label: 'Cancel', value: null }] });
  const o = v === 'old' ? null : v;
  if (!v || o === now) return false;
  S.outfit = o; await A.dress(o); save(); drawHud(); sfx('up');
  toast(`<b>${o ? esc(OUTFIT_NAME[o]) : 'Your old clothes'}</b><span>${o ? 'Your oath, worn on your sleeve.' : 'Back to how it started.'}</span>`, 2200);
  return true;
}
async function chapter3(under) {
  gameLayout(); vnHide(); menu('', []);
  if (S.chStep === 'laundry') { await A.dress(S.outfit); return laundryDay(under); }
  if (S.chStep === 'library') { await A.dress(S.outfit); return libraryHub(under); }
  if (S.chStep === 'vellgate') { await A.dress(S.outfit); return vellHall(under); }
  if (roaming()) { // free days in the city (city.js)
    await A.dress(S.outfit);
    if (S.chStep === 'out' && trainReady() && !(S.task && S.task.at)) return laundryDay(under); // the eighth day: straight to Lantern Row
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
  const keep = await popup({ kicker: 'New look', title: OUTFIT_NAME[pr], html: `Your ${esc(D.PRINCIPLES[pr].name)} oath, worn on your sleeve.<br><br>${esc(OUTFIT_TIP)}<br><br>You can change any time: <b>☰ → Party → ${esc(S.name)} → Outfit</b>.`,
    buttons: [{ label: 'Wear it', primary: true, value: true }, { label: 'Keep my old clothes', value: false }], stamp: 'Worn' });
  if (keep === false) { S.outfit = null; await A.dress(null); save(); drawHud(); }
  S.chStep = 'out'; S.day = newDay(1); save(); // still the morning: out into the city
  const end = await blackIn(1800);
  await sleep(600);
  cityMap(); blackOut(end, 1600, false);
}

// ------------------------------------------------------------------ Day 8: Required Reading
// The seven days are up, and he goes straight to 9 Lantern Row. Nobody answers; the door is open; the
// house is empty, bar a thumping from the back. Then the laundry, the tea, abilities, and the library.
async function laundryDay(under) {
  menu('', []); mapOff(); vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  S.chStep = 'laundry'; if (S.day) S.day.home = 0; save();
  clearStage('room', { art: null, focus: null });
  if (!under) under = await blackIn(1400);
  const card = await titleCard(`Day ${S.day ? S.day.n : TRAIN_DAY}`, 'Required Reading', { hold: 2200, keep: true });
  if (under) under.remove();
  await sleep(700);
  clearStage('lantern', { art: null }); setArt('lantern', 1);
  log('<b>Required Reading.</b> 9 Lantern Row, first thing in the morning.', true);
  await blackOut(card, 2600);
  await talk(P.libDoor()); vnHide(); menu('', []);
  // in, through the dark hall
  let d = await blackIn(1100);
  clearStage('parlour', { art: null }); setArt('parlour', 1); log('Inside 9 Lantern Row.', true);
  blackOut(d, 1500, false); await sleep(1400);
  await talk(P.libEmpty()); await ask('What do you do?', P.libEmptyAsk()); await talk(P.libEmpty2()); vnHide(); menu('', []);
  // the door flies open
  sfx('crit'); view.flash = performance.now() + 160; setArt('laundry', 180); await sleep(650);
  await talk(P.libLaundry()); vnHide(); menu('', []);
  d = await blackIn(500); sfx('hit'); // the door slams
  setArt(null, 1); clearStage('parlour', { art: null });
  const later = await titleCard('', 'Some thirty minutes later', { hold: 300, keep: true });
  if (d) d.remove();
  log('Some thirty minutes later. The parlour.', true);
  await blackOut(later, 1800);
  await talk(P.libLater()); vnHide(); menu('', []);
  // upstairs
  d = await blackIn(1300);
  clearStage('library', { art: null }); setArt('library_gren', 1); log('Upstairs at 9 Lantern Row, the first door on the left.', true);
  blackOut(d, 1800, false); await sleep(1700);
  await talk(P.libUp()); vnHide(); menu('', []);
  S.seen.library = 1; S.chStep = 'library'; save(); codexCheck();
  const n = abPts();
  await popup({ kicker: 'Unlocked', title: 'Abilities', stamp: '📖',
    html: `Mr. Grenkov's books: passive strengths that stay with you. One <b>ability point</b> every second level; each book can be read five times over, and the fifth time teaches its special.<br><br>You have <b>${n} ability point${n === 1 ? '' : 's'}</b> to spend. Read in <b>☰ → Party → ${esc(S.name)} → Abilities</b>, here or anywhere else, any time.` });
  libraryHub();
}
// the library: read (the abilities, in the ☰ menu), then down the stairs when you're done
function libraryHub(under) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  S.seen.library = 1;
  clearStage('library', { art: null });
  if (view.art !== 'library_gren') setArt('library_gren', under ? 1 : 700);
  if (under) blackOut(under, 1500, false);
  save();
  log('Mr. Grenkov\'s library. Three storeys of books, and every candle lit.', true);
  menu('The library', [
    { label: 'Read', sub: 'abilities', help: 'Choose your abilities: one ability point every second level. (☰ → Party → you → Abilities, here or anywhere.)', on: () => openMenu('party', 'hero', 'abil') },
    { label: 'Done reading', help: 'Back downstairs. Mr. Grenkov has a few words for you, and then the day is over.', on: leaveLibrary },
  ]);
  quitOk = true;
}
async function leaveLibrary() {
  const n = abPts();
  if (n > 0 && !(await popup({ kicker: 'The library', title: 'Done already?', body: `You still have ${n} ability point${n === 1 ? '' : 's'}. You can spend ${n === 1 ? 'it' : 'them'} later too, from anywhere: ☰ → Party → ${S.name} → Abilities.`,
    buttons: [{ label: 'Go downstairs', primary: true, value: true }, { label: 'Keep reading', value: false }] }))) return;
  menu('', []);
  setArt('library', 1600); await sleep(1700); // the candles burn down; the stacks, empty
  await talk(P.libBye()); vnHide(); menu('', []);
  S.chStep = 'roam'; S.day.t = 3; save(); // the whole day, gone
  endDay();
}

// ------------------------------------------------------------------ Day 12: the stranger's call
// A woman with an odd, happy voice: Grenkov told her to take his apprentice on a mission. Tonight, the
// Vellgate. (On wakeUp3; the meeting itself is still to come.)
async function strangerCall() {
  menu('', []);
  await talk(P.stranger()); vnHide(); menu('', []);
  S.chStep = 'caller'; save();
  await popup({ kicker: 'Main story', title: 'The Vellgate, tonight', stamp: '☎',
    html: 'A stranger with a happy voice is waiting for you at the <b>Vellgate</b>, the grand terminal on the river. She\'ll be on your map at night.<br><br>Until then, the day is yours.' });
}
// ------------------------------------------------------------------ That night: the Vellgate
// A short walk from home. Kaz out front with hot meals for the people sleeping there; then, inside, the
// stranger: Winnie Speyer, behind a cardboard sign. (The mission itself is still to come.)
async function vellgate() {
  menu('', []); mapOff(); vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  let d = await blackIn(1400);
  clearStage('avenue', { art: null, focus: null }); setArt('vellgate', 1);
  log('<b>The Vellgate.</b> Vellgate Central Station, that night.', true);
  blackOut(d, 2000, false); await sleep(1900);
  await talk(P.vellOut()); vnHide(); menu('', []);
  setArt('kazmeals', 1400); await sleep(1400); // closer to the doors
  await talk(P.vellKaz()); vnHide(); menu('', []);
  // ten minutes later, inside
  d = await blackIn(1200);
  clearStage('vellhall', { art: null }); setArt('vellhall', 1); log('The great hall of the Vellgate.', true);
  blackOut(d, 1600, false); await sleep(1500);
  await talk(P.vellIn()); vnHide(); menu('', []);
  if (S.allyId !== 'kaz') setAlly('kaz', { weapon: 'thorn_bat' });
  joinAlly(); S.chStep = 'vellgate'; save(); drawHud(); // he's done with the meals: with you, ribs and all
  await popup({ kicker: 'Party', title: 'Kaz joined the party', body: 'His ribs are still knitting, but he can walk and he can swing a bat. He says that\'s enough.',
    buttons: [{ label: 'OK', primary: true, value: true }], stamp: 'Joined' });
  await talk(P.vellIn2()); vnHide(); menu('', []);
  setArt('winniesign', 900); await sleep(1100); // there she is
  await talk(P.vellSign()); vnHide(); menu('', []);
  // face to face: the hall behind them
  setArt(null, 700); clearStage('vellhall', { art: null }); await sleep(700);
  await talk(P.winnie()); vnHide(); menu('', []);
  S.seen.winnie = 1; save(); codexCheck();
  vellHall();
}
// where the story stops for now: the great hall, with Winnie and Kaz (Continue lands here too)
function vellHall(under) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  clearStage('vellhall', { art: null });
  if (under) blackOut(under, 1500, false);
  log('The great hall of the Vellgate, at night. Winnie, her sign, and Kaz, pretending not to know her.', true);
  menu('The Vellgate', [{ label: 'To be continued', help: 'The story goes on from here, soon.', on: () => popup({ kicker: 'The Vellgate', title: 'To be continued', stamp: '…',
    body: 'Winnie has a mission for you, and Kaz is coming along whether he likes her nicknames or not. That\'s where the story stops for now: the rest is coming soon.' }) }]);
  quitOk = true;
}
