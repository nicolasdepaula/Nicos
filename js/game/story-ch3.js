// Downtown Exorcist · js/game/story-ch3.js
// Chapter 3: Fool's Errand. A few days after the Drowned Rat: mended, sworn, and on his own again.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ Chapter 3: Fool's Errand
// S.chStep: null = from the top (Kaz goes home, his call, a change of clothes); 'out' = the seven free
// days (city.js); 'laundry' = day 8, "Required Reading": nobody answers at 9 Lantern Row (from the top);
// 'library' = upstairs in Grenkov's library, choosing abilities; 'roam' = free days again; 'caller' = a
// stranger has called: the Vellgate, tonight; 'vellgate' = that night, in the great hall with Winnie and
// Kaz; 'cemetery' = the old cemetery, hunting witches with them; 'cem2' = the next day: Winnie's call, and that
// night the cemetery again, in the rain, the mausoleum and a revenant; 'roam2' = free days again; a week
// later, 'john' = a priest outside Grenkov's door; 'cassian' = the school he walks you to; 'gryphon' = looking for what's
// wrong there, with him and Isabella; 'toilet' = what Isabella finds; 'office' = that night, at Blanche's, and goodbyes
// outside: the end of the chapter; 'roam4' = free days again (the story stops there for now). 'roam3' = free days in a save
// from when the story stopped after 'gryphon': the next morning John comes for you (johnBack)
// the hero's oath outfits (assets/outfits/<principle>/), worn from this chapter on: S.outfit
const OUTFIT_NAME = { kratos: 'Church Grim', metanoia: 'Gargoyle', harmonia: 'Church Bells', genesis: 'Yew Tree', gnosis: 'Stained Glass', apeiron: 'Pilgrim' };
// the hero's splash art (the gear and skill menus): his oath outfit's, once he wears one
const heroSplash = () => (S && S.outfit ? 'splash_' + S.outfit : 'splash');
// the wardrobe: his oath's outfit or the clothes he started in, his choice once he's been given it.
// What it changes, said wherever he can change it:
const OUTFIT_TIP = 'Outfits change your splash art, your portraits and your sprites (in the streets and in fights). The painted story scenes always show you in the clothes you started in.';
const oathOutfit = () => S.oath || S.oathPr || 'kratos';
// the free days in the city (city.js): before day 8, and after it
const roaming = () => !!S && S.ch === 3 && ['out', 'roam', 'caller', 'roam2', 'roam3', 'roam4'].includes(S.chStep);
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
  if (S.chStep === 'vellgate') { await A.dress(S.outfit); return vellBrief(under); }
  if (S.chStep === 'cemetery') { await A.dress(S.outfit); return S.cem && S.cem.prep ? cemPrep(under) : cemHub(under); }
  if (S.chStep === 'cem2') { await A.dress(S.outfit); return cem2(under); }
  if (S.chStep === 'john') { await A.dress(S.outfit); return johnDay(under); }
  if (S.chStep === 'cassian') { await A.dress(S.outfit); return cassian(under); }
  if (S.chStep === 'toilet') { await A.dress(S.outfit); return girlFound(under); }
  if (S.chStep === 'office') { await A.dress(S.outfit); return girlOffice(under); }
  if (S.chStep === 'gryphon') { await A.dress(S.outfit); return gryphonHub(under); }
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
// Vellgate. (Called from wakeUp3; the meeting is vellgate(), below.)
async function strangerCall() {
  menu('', []);
  await talk(P.stranger()); vnHide(); menu('', []);
  S.chStep = 'caller'; save();
  await popup({ kicker: 'Main story', title: 'The Vellgate, tonight', stamp: '☎',
    html: 'A stranger with a happy voice is waiting for you at the <b>Vellgate</b>, the grand terminal on the river. She\'ll be on your map at night.<br><br>Until then, the day is yours.' });
}
// ------------------------------------------------------------------ That night: the Vellgate
// A short walk from home. Kaz out front with hot meals for the people sleeping there; then, inside, the
// stranger: Winnie Speyer, behind a cardboard sign. Then her mission: witches, in the old cemetery
async function vellgate() {
  menu('', []); mapOff(); vnHide();
  applyParty([]); // on your own tonight: whoever was with you goes home (room for Winnie and Kaz later)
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
  await talk(P.vellIn()); await talk(P.vellIn2()); vnHide(); menu('', []);
  setArt('winniesign', 900); await sleep(1100); // there she is
  await talk(P.vellSign()); vnHide(); menu('', []);
  // face to face: the hall behind them
  setArt(null, 700); clearStage('vellhall', { art: null }); await sleep(700);
  await talk(P.winnie()); vnHide(); menu('', []);
  S.seen.winnie = 1; S.chStep = 'vellgate'; save(); codexCheck();
  vellBrief();
}
// still in the hall: who she is, what witches are, and tonight's job. Then she and Kaz join you (Continue lands here too)
async function vellBrief(under) {
  vnHide(); menu('', []);
  if (!$('.log')) gameLayout(); else drawHud();
  setArt(null, 1); clearStage('vellhall', { art: null });
  log('The great hall of the Vellgate, at night.', true);
  if (under) { blackOut(under, 1500, false); await sleep(1300); }
  await talk(P.winnieBrief()); vnHide(); menu('', []);
  S.seen.witches = 1; applyParty(['winnie', 'kaz']); fullHeal();
  S.cem = { left: CEM_FINDS.slice(), prep: 1 }; S.chStep = 'cemetery'; save(); codexCheck(); drawHud();
  await popup({ kicker: 'Party', title: 'Winnie and Kaz joined the party', stamp: 'Joined',
    html: `<b>Winnie Speyer</b>: ${prIcon('gnosis')} Gnosis, and a warhammer. Her oath skills take their senses away: <b>Dark Room</b> (they can't see), <b>Soundproof Room</b> (they can't hex) and <b>Insanity</b> (raw Gnosis at one of them).<br><br><b>Kaz</b> is back too, ribs and all.` });
  await talk(P.cemPrep()); vnHide();
  cemPrep();
}
// before the cemetery (S.cem.prep): Blanche's and Purrsec's, on the way and as often as you like (no time
// passes tonight), then the cemetery. Continue lands here until you set off
function cemPrep(under) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  cemParty();
  const two = S.cem && S.cem.night === 2;
  if (two) { clearStage('room', { art: null }); setArt('home', 1); } else { clearStage('vellhall', { art: null }); setArt(null, 1); }
  if (under) blackOut(under, 1500, false);
  log(two ? 'Home, that evening. Rain on the window. Winnie said late.' : 'The Vellgate. Winnie and Kaz are waiting by the clock.', true);
  menu('Before the cemetery', [
    { label: 'Blanche\'s', help: 'Stillwater Lane, on the way. Free patching up for all three of you, and holy water, salves and tonics.', on: () => cemShop('blanche') },
    { label: 'Purrsec\'s', help: 'Downtown, by the bus stop. Weapons and gear.', on: () => cemShop('purrsec') },
    { label: 'To the cemetery', help: 'Behind the rail yards. Once you\'re there, no leaving until the night is done.', on: () => { S.cem.prep = 0; save(); if (two) cem2Arrive(); else cemArrive(); } },
  ]);
  quitOk = true;
}
async function cemShop(who) {
  menu('', []);
  const d = await blackIn(1000);
  const back = async () => { menu('', []); cemPrep(await blackIn(1000)); };
  if (who === 'blanche') {
    clearStage('clinic', { art: null }); setArt('blanche', 1);
    log(S.cem.night === 2 ? `"Back to the cemetery? In this?" Blanche looks at the rain, then at the three of you. "Sit. All of you. And come straight here after, whatever happens."` : `Blanche looks at the three of you, and at the hammer. "Witches? Tonight? Sit down, all of you. Nobody leaves my office with so much as a hangnail."`, true);
    blackOut(d, 1200, false); blancheShop(back);
  } else {
    clearStage('parlour', { art: null }); setArt('purrshop', 1);
    log(`Purrsec glances at Winnie, then back at her screens. "Don't touch anything with that hammer." Kaz waits outside.`, true);
    blackOut(d, 1200, false); purrShop(back);
  }
}

// ------------------------------------------------------------------ That night: the old cemetery
// Behind the rail yards. Search it, one find at a time (S.cem.left: what's still out there): footprints,
// what the witches left behind, a few useful things, the opened tombs, and three fights. The first fight
// is always the one with two witches, where Winnie shows what her oath skills do. When it's all found:
// one last witch, who swears it wasn't them; then home, empty-handed, and the free days again
const CEM_FINDS = ['prints', 'ritual', 'doll', 'bandages', 'kit', 'tombs', 'w2', 'w1', 'w3'];
const WITCHES = ['witch_velvet', 'witch_lace', 'witch_leather', 'witch_goth', 'witch_fang'];
const cemParty = () => { if (S.allyId !== 'winnie' || !S.ally || S.allyId2 !== 'kaz' || !S.ally2) applyParty(['winnie', 'kaz']); };
async function cemArrive() {
  menu('', []);
  const d = await blackIn(1600);
  clearStage('cemetery', { art: null }); setArt('cemetery', 1);
  log('<b>The old cemetery.</b> Behind the rail yards, that night.', true);
  await blackOut(d, 2000);
  await talk(P.cemArrive()); vnHide(); menu('', []);
  cemHub();
}
function cemHub(under) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  cemParty();
  if (!S.cem || !S.cem.left) S.cem = { left: CEM_FINDS.slice() };
  clearStage('cemetery', { art: null });
  setArt('cemetery', under ? 1 : 700);
  if (under) blackOut(under, 1500, false);
  save();
  const n = CEM_FINDS.length - S.cem.left.length;
  log(`The old cemetery. ${n ? `Found so far: ${n} of ${CEM_FINDS.length}.` : 'Somewhere in here, witches.'}`, true);
  menu('The old cemetery', [{ label: 'Search', sub: `${n}/${CEM_FINDS.length}`, help: 'Pick a row of graves and look around: footprints, things left behind, and maybe the people who left them. (☰ for items between fights.)', on: cemSearch }]);
  quitOk = true;
}
const cemDone = (k) => { S.cem.left = S.cem.left.filter((x) => x !== k); save(); };
const cemNext = () => (S.cem.left.length ? cemHub() : cemEnd());
async function cemSearch() {
  menu('', []);
  const left = S.cem.left;
  let k = pick(left);
  if (k[0] === 'w' && left.includes('w2')) k = 'w2'; // the first fight is always the two of them: Winnie shows off
  if (k[0] === 'w') return cemFight(k);
  if (k === 'tombs') { setArt('tombs', 900); await sleep(1000); }
  await talk(P.cemFind(k)); vnHide(); menu('', []);
  if (k === 'tombs') { setArt('cemetery', 1200); await sleep(1200); }
  const got = { bandages: { bandage: 2 }, kit: { painkillers: 1, energy: 2 } }[k];
  if (got) {
    Object.entries(got).forEach(([id, n]) => (S.items[id] = (S.items[id] || 0) + n));
    sfx('up'); toast(`<b>Found</b><span>${Object.entries(got).map(([id, n]) => `${n} × ${esc(D.ITEMS[id].name)}`).join(', ')}</span>`, 2200);
  }
  cemDone(k);
  cemNext();
}
// a fight with one, two or three witches (two: always the first, and Winnie's showcase)
async function cemFight(k) {
  const n = +k[1], ids = WITCHES.slice().sort(() => Math.random() - 0.5).slice(0, n), two = S.cem.night === 2;
  await talk(two ? P.cem2Fight(k) : P.cemFight(k)); vnHide(); menu('', []);
  const snap = { hp: S.hp, sp: S.sp, items: { ...S.items }, ally: { ...S.ally }, ally2: { ...S.ally2 } };
  const go = () => battle(ids, { scene: 'cemetery', story: true, scale: true,
    showcase: k === 'w2' && !two ? { 1: 'darkroom', 2: 'soundproof', 3: 'insanity' } : null,
    onWin: async () => {
      matesIn().forEach((w) => { if (S[w].hp <= 0) S[w].hp = Math.ceil(aStat('maxHp', w) * 0.25); }); // back on their feet, just
      cemDone(k); drawHud();
      await talk(two ? P.cem2Won(k) : P.cemWon(k)); vnHide(); menu('', []);
      if (two) cem2Next(); else cemNext();
    },
    onLose: () => cemRetry(snap, go) });
  go();
}
// lost a fight in the cemetery: back to just before it (a little patched up), or the title screen
async function cemRetry(snap, go) {
  menu('', []);
  await talk(P.cemFallen());
  menu('You fell', [
    { label: 'Try again', help: 'Back to just before this fight (a little patched up), for another go.', on: () => {
      Object.assign(S, { hp: Math.max(snap.hp, Math.ceil(stat('maxHp') * 0.6)), sp: snap.sp, items: { ...snap.items } });
      ['ally', 'ally2'].forEach((w) => { if (S[w]) { S[w].hp = Math.max(snap[w].hp || 0, Math.ceil(aStat('maxHp', w) * 0.6)); S[w].sp = snap[w].sp ?? S[w].sp; } });
      drawHud(); gameLayout(); go(); } },
    { label: 'Title screen', help: 'Your progress is saved from just before this fight.', on: () => { save(); title(); } },
  ]);
}
// all found: one more witch, and Winnie doesn't fight her. Then the three of them, and nothing to show for it
async function cemEnd() {
  menu('', []);
  setArt(null, 700); clearStage('cemetery', { art: null }); await sleep(800);
  await talk(P.cemWitch()); vnHide(); menu('', []);
  setArt('cemparty', 1400); await sleep(1500);
  await talk(P.cemParty()); vnHide(); menu('', []);
  // home, empty-handed
  let d = await blackIn(1800);
  clearStage('room', { art: null }); setArt('home', 1); log('Home, late.', true);
  blackOut(d, 1600, false); await sleep(1400);
  await talk(P.cemHome()); vnHide(); menu('', []);
  d = await blackIn(2000);
  S.cem = { night: 2, call: 1 }; S.chStep = 'cem2';
  S.day = newDay((S.day ? S.day.n : CALL_DAY) + 1); S.day.home = 1; fullHeal(); drawHud(); save();
  cem2(d);
}

// ------------------------------------------------------------------ The next day: back to the cemetery
// S.cem.night = 2. In the morning (S.cem.call), Winnie on the phone: open tombs upset the dead, so tonight they
// go back. That evening (S.cem.prep), Blanche's and Purrsec's; then the cemetery in the rain. Outside, the same
// as before (S.cem.left: CEM2_FINDS), until the mausoleum (S.cem.in: MAUS_FINDS inside), and in there, at the
// end, the revenant. Then Blanche's, the black, and the free days
// once the Infant Revenant is down: Purrsec's best weapons and Blanche's best supplies (D.WEAPONS / D.ITEMS .rev)
const newStock = () => S.ch > 3 || (S.ch === 3 && STEPS[3].indexOf(S.chStep) >= STEPS[3].indexOf('roam2'));
// the morning after: they both ring to say so (once)
async function stockCalls() {
  S.seen.stock = 1; save();
  await talk(P.stockCalls()); vnHide();
  await popup({ kicker: 'New stock', title: 'Blanche\'s and Purrsec\'s', stamp: '☎',
    html: 'Blanche has stronger medicine, holy oil and blessed salt. Purrsec has twenty-five new consecrated weapons, in every principle.' });
}
const CEM2_FINDS = ['graves', 'candles', 'shed', 'w1', 'w2', 'maus'];
const MAUS_FINDS = ['plaques', 'hands', 'cold', 'rev'];
function cem2(under) {
  if (!S.cem || S.cem.night !== 2) S.cem = { night: 2, call: 1 };
  if (S.cem.call) return winnieCall(under);
  if (S.cem.prep) return cemPrep(under);
  if (S.cem.in) return mausHub(under);
  return cem2Hub(under);
}
// the morning after: the phone, and a voice he knows this time
async function winnieCall(dark) {
  vnHide(); menu('', []);
  if (!$('.log')) gameLayout(); else drawHud();
  clearStage('room', { art: null }); setArt('morning', 1);
  if (!S.day) S.day = newDay(CALL_DAY + 1);
  log(`<b>Day ${S.day.n} · Morning.</b>`, true);
  if (dark) { blackOut(dark, 1800, false); await sleep(1500); }
  await talk(P.winnieCall()); vnHide(); menu('', []);
  S.cem.call = 0; S.cem.prep = 1; S.day.t = 2; save(); drawHud();
  await popup({ kicker: 'Main story', title: 'The cemetery, tonight', stamp: '☎',
    html: 'Winnie and Kaz will be at the old cemetery tonight, and so will you. The day goes by.<br><br>Before you go: Blanche\'s and Purrsec\'s, as often as you like.' });
  const d = await blackIn(1400);
  cemPrep(d);
}
async function cem2Arrive() {
  menu('', []);
  cemParty();
  const d = await blackIn(1600);
  S.cem.left = CEM2_FINDS.slice(); save();
  clearStage('cemetery', { art: null }); setArt('cemetery', 1);
  log('<b>The old cemetery.</b> The next night, in the rain.', true);
  await blackOut(d, 2000);
  await talk(P.cem2Arrive()); vnHide(); menu('', []);
  codexCheck();
  cem2Hub();
}
function cem2Hub(under) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  cemParty();
  if (!S.cem.left) S.cem.left = CEM2_FINDS.slice();
  clearStage('cemetery', { art: null });
  setArt('cemetery', under ? 1 : 700);
  if (under) blackOut(under, 1500, false);
  save();
  const n = CEM2_FINDS.length - S.cem.left.length;
  log(`The old cemetery, in the rain. ${n ? `Found so far: ${n}.` : 'Something here is awake.'}`, true);
  menu('The old cemetery', [{ label: 'Search', sub: `${n} found`, help: 'Look around again, in the rain: what changed since last night, and who came back. (☰ for items between fights.)', on: cem2Search }]);
  quitOk = true;
}
const cem2Next = () => cem2Hub();
async function cem2Search() {
  menu('', []);
  const left = S.cem.left, found = CEM2_FINDS.length - left.length;
  // the mausoleum turns up once you've looked around a bit (three finds), or when nothing else is left
  let k = pick(found < 3 ? left.filter((x) => x !== 'maus') : left);
  if (left.length === 1) k = left[0];
  if (k[0] === 'w') return cemFight(k);
  if (k === 'maus') return mausEnter();
  await talk(P.cem2Find(k)); vnHide(); menu('', []);
  const got = { shed: { bandage: 2, painkillers: 1 }, candles: { energy: 1 } }[k];
  if (got) {
    Object.entries(got).forEach(([id, n]) => (S.items[id] = (S.items[id] || 0) + n));
    sfx('up'); toast(`<b>Found</b><span>${Object.entries(got).map(([id, n]) => `${n} × ${esc(D.ITEMS[id].name)}`).join(', ')}</span>`, 2200);
  }
  cemDone(k);
  cem2Hub();
}
// the mausoleum: whatever's left outside can wait
async function mausEnter() {
  await talk(P.cem2Find('maus')); vnHide(); menu('', []);
  const d = await blackIn(1200);
  S.cem.in = 1; S.cem.left = MAUS_FINDS.slice(); save();
  clearStage('mausoleum', { art: null }); setArt('mausoleum', 1);
  log('<b>The mausoleum.</b> Out of the rain, at least.', true);
  await blackOut(d, 1600);
  await talk(P.mausIn()); vnHide(); menu('', []);
  mausHub();
}
function mausHub(under) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  cemParty();
  clearStage('mausoleum', { art: null });
  setArt('mausoleum', under ? 1 : 700);
  if (under) blackOut(under, 1500, false);
  save();
  log('Inside the mausoleum. Water drips somewhere in the dark.', true);
  menu('The mausoleum', [{ label: 'Look around', help: 'Slowly. Something in here is awake. (☰ for items: you may want to be at your best.)', on: mausSearch }]);
  quitOk = true;
}
async function mausSearch() {
  menu('', []);
  const left = S.cem.left;
  const k = left.length > 1 ? pick(left.filter((x) => x !== 'rev')) : 'rev'; // it's always the last thing you find
  if (k === 'rev') return revenant();
  await talk(P.mausFind(k)); vnHide(); menu('', []);
  cemDone(k);
  mausHub();
}
// the small sarcophagus, and what's in it. A very hard fight: it changes its principle (Winnie beats its own; for
// two rounds in every four it takes one that beats hers)
async function revenant() {
  setArt('revenant', 900); await sleep(1000);
  await talk(P.revSeen()); vnHide(); menu('', []);
  S.seen.revenant = 1; save(); codexCheck();
  const snap = { hp: S.hp, sp: S.sp, items: { ...S.items }, ally: { ...S.ally }, ally2: { ...S.ally2 } };
  const go = () => battle(['infant_revenant'], { scene: 'mausoleum', story: true, bossSub: 'Revenant · The old cemetery', scale: true,
    onShift: async (f, changed) => { if (changed && !S.cem.shifted) { S.cem.shifted = 1; await talk(P.revShift()); vnHide(); } },
    onWin: revWon, onLose: () => cemRetry(snap, go) });
  go();
}
// beaten, and so are they: Blanche's, then the black, then the free days
async function revWon() {
  menu('', []);
  clearStage('cemetery', { art: null }); setArt('cemhurt', 1400); await sleep(1500);
  await talk(P.revAfter()); vnHide(); menu('', []);
  const d = await blackIn(2200);
  if (d) { // a few words on the black
    d.innerHTML = '<div><small>Stillwater Lane, a little after three in the morning</small><b>Everything goes as planned.</b></div>';
    await sleep(400); d.classList.add('on'); await sleep(3600); d.classList.add('off'); await sleep(1500);
  }
  S.cem = null; S.chStep = 'roam2';
  S.day = newDay((S.day ? S.day.n : CALL_DAY) + 1); S.day.home = 1; S.r2 = S.day.n; fullHeal(); drawHud(); save();
  await popup({ kicker: 'Main story', title: 'Free days', stamp: '…',
    html: 'Somebody is opening the graves in the old cemetery, and it isn\'t the witches. Nobody knows who, yet.<br><br>Until there\'s news, the days are yours again. <b>Winnie</b> can join your party now: the Party button on the map.' });
  wakeUp3(d);
}

// ------------------------------------------------------------------ A week later: John Bellarmine, and St. Cassian's College
// JOHN_AFTER days after the first free day (S.r2), in the morning, he goes to Grenkov's for work and finds a priest
// outside the door. S.sch: who was in the party before (party), and in the Gryphon Quarter, the places not yet looked at
// (left) and how many odd things have turned up (odd)
const JOHN_AFTER = 7;
// a scene in one place: the black lifts on it, people talk in front of it, and the black comes back (returned)
async function schScene(under, place, title, lines, out = 1500) {
  clearStage(place, { art: null, focus: null }); log(title, true);
  await sleep(300); blackOut(under, 1800, false); await sleep(1700);
  await talk(lines); vnHide(); menu('', []);
  return out ? blackIn(out) : null;
}
async function johnDay(under) {
  menu('', []); mapOff(); vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  if (!S.day) S.day = newDay((S.r2 || CALL_DAY + 2) + JOHN_AFTER);
  if (S.chStep !== 'john') { // still at home
    await talk(P.johnMorning()); vnHide(); menu('', []);
    S.sch = { party: partyNow() }; applyParty([]);
    S.chStep = 'john'; S.day.home = 0; save();
  }
  if (!under) under = await blackIn(1400);
  const card = await titleCard(`Day ${S.day.n}`, 'A Man of Few Words', { hold: 2200, keep: true });
  under.remove();
  clearStage('lantern_wet', { art: null, focus: null }); setArt('john_door', 1);
  log('<b>A Man of Few Words.</b> Lantern Row, in the morning.', true);
  await blackOut(card, 2600);
  await talk(P.johnDoor());
  setArt('john_look', 260); await sleep(900);
  await talk(P.johnLook());
  const no = (await ask('Are you an exorcist?', P.johnAsk())) === 1;
  setArt(null, 900); await sleep(900);
  artSeen('lantern_wet');
  await talk(P.johnName()); S.seen.john = 1; // his name is on the box from here on (saved after the talk: the codex note would land on his face)
  await talk(P.johnTalk(no)); vnHide(); menu('', []);
  const d = await blackIn(1800);
  S.chStep = 'cassian'; save();
  cassian(d);
}
// the school: the gates, the corridors, the Gryphon Quarter, and somebody he knows behind one of the doors
async function cassian(under) {
  if (!$('.log')) gameLayout(); else drawHud();
  if (!under) under = await blackIn(1200);
  S.seen.john = 1;
  ['cassian', 'cassian_hall', 'gryphon'].forEach(artSeen);
  let d = await schScene(under, 'cassian', '<b>St. Cassian\'s College.</b> The far side of the city, a long walk later.', P.casGates());
  d = await schScene(d, 'cassian_hall', 'Inside St. Cassian\'s.', P.casHall());
  await schScene(d, 'gryphon', '<b>The Gryphon Quarter.</b> Nobody about.', P.casQuarter(), 0);
  // the last door: first her, then her and what she sees
  setArt('drama1', 900); await sleep(1100);
  await talk(P.casHamlet());
  sfx('pop'); setArt('drama2', 220); await sleep(900);
  await talk(P.casCaught());
  setArt(null, 900); await sleep(900);
  await talk(P.casIsabella()); vnHide(); menu('', []);
  d = await blackIn(1600);
  S.seen.cassian = S.seen.drama = 1; S.chStep = 'gryphon'; schStart(); save();
  await sleep(700);
  clearStage('gryphon', { art: null }); drawHud();
  blackOut(d, 1800, false); await sleep(1500);
  await talk(P.casColada()); vnHide(); menu('', []);
  await popup({ kicker: 'Party', title: 'Isabella and John joined the party', body: 'She has Colada with her. He has his hands.', stamp: 'Joined', buttons: [{ label: 'OK', primary: true, value: true }] });
  gryphonHub();
}
// where to look: [id, the place, something odd (counts) or not]. What they find is in P.schFind
const SCH_SPOTS = [['r2a', 'Room 2A', 0], ['r2b', 'Room 2B', 1], ['r2c', 'Room 2C', 1], ['window', 'The bench by the window', 1], ['chart', 'The star chart on the wall', 1], ['music', 'The music room', 0], ['closet', 'The broom cupboard', 0], ['staff', 'The staff room', 0]];
const SCH_ODD = SCH_SPOTS.filter((s) => s[2]).length;
const SCH_PARTY = ['isabella', 'john'];
function schStart() {
  S.sch = { ...(S.sch || {}), left: shuffled(SCH_SPOTS.map((s) => s[0])), odd: 0 };
  applyParty(SCH_PARTY);
}
function gryphonHub(under) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  if (!S.sch || !S.sch.left) schStart();
  if (partyNow().join() !== SCH_PARTY.join()) applyParty(SCH_PARTY);
  clearStage('gryphon', { art: null }); setArt('gryphon', under ? 1 : 500);
  if (under) blackOut(under, 1500, false);
  save();
  if (S.sch.odd >= SCH_ODD) return gryphonEnd();
  log(`The Gryphon Quarter, with Isabella and John. ${S.sch.odd ? `Odd things found: <b>${S.sch.odd} of ${SCH_ODD}</b>.` : 'Somewhere in here, something is off.'}`, true);
  menu('Where do you look?', S.sch.left.map((k) => ({ label: SCH_SPOTS.find((s) => s[0] === k)[1], help: 'Look for anything out of place: an odd energy, or something slightly off.', on: () => schLook(k) })), 'choice');
  quitOk = true;
}
async function schLook(k) {
  menu('', []);
  const odd = SCH_SPOTS.find((s) => s[0] === k)[2];
  setArt(null, 1);
  if (/^r2|music|closet|staff/.test(k)) { sfx('creak'); await sleep(500); }
  await talk(P.schFind(k)); vnHide(); menu('', []);
  S.sch.left = S.sch.left.filter((x) => x !== k);
  if (odd) { S.sch.odd++; toast(`<b>Something odd</b><span>${S.sch.odd} of ${SCH_ODD}</span>`, 2200); }
  if (k === 'staff') { S.items.energy = (S.items.energy || 0) + 2; sfx('up'); toast(`<b>Found</b><span>2 × ${esc(D.ITEMS.energy.name)}</span>`, 2200); }
  save();
  gryphonHub();
}
// every odd thing found, and one door left that nobody has opened
async function gryphonEnd() {
  menu('', []);
  setArt(null, 1); await sleep(700);
  await talk(P.schEnd()); vnHide(); menu('', []);
  S.chStep = 'toilet'; save();
  sfx('creak');
  girlFound(await blackIn(1400));
}
// a save from when the story stopped here: the Quarter has been emptied, and John walks over to fetch you
async function johnBack() {
  menu('', []);
  await talk(P.johnBack()); vnHide(); menu('', []);
  S.sch = { party: partyNow() }; applyParty(SCH_PARTY); S.chStep = 'toilet'; S.day.home = 0; fullHeal(); save();
  const d = await blackIn(1800);
  await sleep(500);
  const e = await schScene(d, 'gryphon', '<b>The Gryphon Quarter.</b> Late in the afternoon. Not a soul.', P.johnBack2());
  girlFound(e);
}
// the girls' toilet. Isabella goes in alone, and calls the other two; then the white light, and a fight that isn't one
async function girlFound(under) {
  if (!$('.log')) gameLayout(); else drawHud();
  if (!under) under = await blackIn(1200);
  if (partyNow().join() !== SCH_PARTY.join()) { if (!S.sch || !S.sch.party) S.sch = { ...(S.sch || {}), party: [] }; applyParty(SCH_PARTY); }
  clearStage('toilet', { art: null, focus: null }); setArt('toilet_girl', 1);
  log('<b>The girls\' toilet.</b> The Gryphon Quarter.', true);
  await sleep(300); blackOut(under, 2400, false); await sleep(2300);
  await talk(P.girlSeen());
  view.focus = null; focusArt(0.5, 0.4, 1, 1); setArt('stitches', 1200); await sleep(1400);
  await talk(P.girlClose()); vnHide();
  view.pale = { t0: performance.now(), at: [0.5, 0.25] }; sfx('mirror'); await sleep(2600);
  await talk(P.girlLight()); vnHide(); menu('', []);
  focusArt(0.5, 0.225, 3.4, 2600); sfx('holy'); await sleep(1700);
  paleWhite(0, 1, 1500); await sleep(1700);
  girlFight();
}
// nothing works on her (js/data.js: untouch). Round one: the hero, Isabella, her, then John and his Scorching Fists; round two,
// the three of them again, and before anything else can happen she faints
function girlFight() {
  S.seen.girl = 1;
  const said = {};
  const done = () => girlDown();
  battle(['stitched_girl'], { scene: 'toilet', story: true, pose: '_crouch', mustHit: 1, intro: '<em>She doesn\'t get up.</em>',
    order: (n) => (n === 1 ? ['hero', 'isabella', 'foe', 'john'] : ['hero', 'isabella', 'john', 'foe']),
    tips: { 1: P.girlStart() },
    after: async (id, n) => { if (n === 1 && !said[id] && P.girlZero(id)) { said[id] = 1; await sleep(350); await talk(P.girlZero(id)); } },
    cue: async (id, n) => { if (id !== 'john' || n !== 1) return null; await talk(P.johnFists()); return 'scorch'; },
    foeTurn: async (f, n) => {
      await sleep(400);
      if (n === 1) { // she gets to her feet, and that's all
        f.pose = null; log(`<b>???</b> stands up. She does nothing else.`); await sleep(900); return;
      }
      f.pose = '_stagger'; sfx('swish'); await sleep(900);
      await talk(P.girlFaint()); vnHide();
      f.hp = 0; f.pose = null; f.fadeAt = Infinity; f.tag.remove(); sfx('hit'); if (view.pale) view.pale.out = performance.now(); // and the light goes with her
      log('<b>???</b> faints.'); await sleep(2000);
      stopFight(done);
    },
    onWin: done, onLose: done });
  view.pale = { t0: performance.now() - 9000 }; view.focus = null; paleWhite(1, 0, 1600);
}
async function girlDown() {
  view.pale = null;
  await talk(P.girlDown()); vnHide();
  const w = await blackIn(1100); // a few minutes later
  w.innerHTML = '<div><small>Nobody moves. Nobody says anything.</small><b>A few minutes later</b></div>'; await sleep(200); w.classList.add('on'); await sleep(2600); w.classList.add('off'); await sleep(1000);
  await blackOut(w, 1400);
  await talk(P.girlWhat()); vnHide(); menu('', []);
  const d = await blackIn(2000);
  S.chStep = 'office'; fullHeal(); save();
  await sleep(500);
  girlOffice(d);
}
// Blanche's, that night; then the street outside, and the end of the chapter. John can be asked along from here on
async function girlOffice(under) {
  if (!$('.log')) gameLayout(); else drawHud();
  if (!under) under = await blackIn(1200);
  let d = await schScene(under, 'clinic', '<b>14 Stillwater Lane.</b> Blanche\'s office, that night.', P.girlOffice(), 1700);
  d = await schScene(d, 'avenue', 'Stillwater Lane, a few minutes later.', P.girlBye(), 2600);
  await sleep(400);
  const party = (S.sch && S.sch.party) || [];
  S.seen.johnIn = 1; S.sch = null; S.chStep = 'roam4'; applyParty(party.filter((id) => partyIds().includes(id)));
  if (S.task && S.task.urgent && !S.task.at) { S.seen.lapsed = S.task.name.replace(/^Urgent: /, ''); S.task = null; } // an urgent job doesn't wait
  S.day = newDay((S.day ? S.day.n : (S.r2 || CALL_DAY + 2) + JOHN_AFTER) + 1); S.day.home = 1; fullHeal(); drawHud(); save();
  const card = await titleCard('Chapter 3 · Fool\'s Errand', 'End', { fadeIn: 1, hold: 3000, keep: true });
  if (d) d.remove();
  await popup({ kicker: 'Main story', title: 'To be continued', stamp: '…',
    html: 'A girl nobody can hurt is asleep in Blanche\'s office, and nobody knows what she is. The story picks up from here soon.<br><br>Until then, the days are yours again. <b>John</b> can join your party now: the Party button on the map.' });
  wakeUp3(card);
}
