// Downtown Exorcist · js/game/story-ch1.js
// Chapter 1: Bound by an Oath (9 Lantern Row, then Chainer Street with Isabella).
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ Chapter 1: Bound by an Oath
// The morning after; the bus across the river; 9 Lantern Row and the man behind the green door.
// S.ch: 1 = chapter 1 to play, 2 = played (the story stops there for now)
async function chapter1(under) {
  gameLayout(); vnHide(); menu('', []);
  if (S.chStep === 'site') return walkToSite(under || await blackIn(1500));
  if (S.chStep === 'foreman') {
    clearStage('site', { art: null, focus: null });
    blackOut(under || await blackIn(1), 2000, false); await talk(P.foreman().slice(5)); return foremanFight(); }
  if (S.chStep === 'mission') { if (under) blackOut(under, 1500, false); return siteHub(); }
  if (S.chStep === 'return') return backToGrenkov(under || await blackIn(1500));
  if (S.chStep) return chapterInside(under || await blackIn(1500), S.chStep);
  clearStage('room', { art: null, hero: 'front', heroX: 196 });
  if (!under) under = await blackIn(1800);
  const card = await titleCard('Chapter 1', 'Bound by an Oath', { hold: 2600, keep: true });
  if (under) under.remove();
  await sleep(900);
  // he wakes on the couch, and it all comes back
  setArt('morning', 1);
  log('<b>Chapter 1: Bound by an Oath.</b> The morning after.', true);
  await blackOut(card, 4200);
  await talk(P.morning());
  await ask('...', P.morningAsk());
  await talk(P.morning2());
  // out into the city: the day panorama, a light drizzle; the bus over the river
  let dark = await blackIn(2200);
  await sleep(700);
  setArt('cityday', 1); log('Raincourt, mid-morning. A light drizzle.', true);
  blackOut(dark, 3200, false); await sleep(1400);
  await talk(P.day());
  await ask('On the bus...', P.dayAsk());
  await talk(P.day2());
  // Lantern Row
  dark = await blackIn(2000);
  await sleep(600);
  setArt('lantern', 1); log('9 Lantern Row, Old Town.', true);
  blackOut(dark, 3000, false); await sleep(1200);
  await talk(P.row());
  await ask('The bell is dead.', P.rowAsk());
  await talk(P.knock());
  // the third knock never lands: the door opens
  setArt('door', 500);
  await sleep(900);
  await talk(P.door());
  await ask('...', P.doorAsk());
  await talk(P.door2());
  await ask('He lets you in.', P.doorAsk2());
  await talk(P.door3());
  dark = await blackIn(2600);
  S.chStep = 'inside'; save();
  await sleep(900);
  chapterInside(dark, 'inside');
}
// inside 9 Lantern Row: cold tea, the truth about last night, and an offer.
// S.chStep marks where to pick up: 'inside' (just came in) or 'offer' (his question)
async function chapterInside(dark, from) {
  gameLayout(); vnHide(); menu('', []);
  clearStage('parlour', { art: null, focus: null });
  log('Inside 9 Lantern Row.', true);
  blackOut(dark, 3000, false); await sleep(1300);
  if (from === 'inside') {
    await talk(P.in1());
    await ask('He hands you a cup.', P.teaAsk());
    await talk(P.in2());
    await ask('...', P.sightAsk());
    await talk(P.in3());
    S.chStep = 'offer'; save();
  } else await talk(P.offerAgain());
  const yes = (await choose('Do you want to become an exorcist?', ['Yes. Teach me.', 'No. I just want my normal life back.'])) === 0;
  if (!yes) return normalLife();
  await talk(P.yes());
  await ask('...', P.warnAsk());
  await talk(P.draw());
  // his drawings: the picture, then a closer look at each creature as he explains it
  setArt('lesson', 1200); view.focus = null;
  await sleep(1300);
  await talk(P.lesson());
  // back at the table: he's not ready, so he goes to watch someone who is
  setArt(null, 900); await sleep(300); view.focus = null; await sleep(700);
  await talk(P.weak());
  await ask('...', P.weakAsk());
  await talk(P.weak2());
  await ask('He sips his cold tea.', P.isaAsk());
  await talk(P.weak3());
  S.chStep = 'site'; save();
  walkToSite(await blackIn(2200));
}
// "No": he goes home, and that's the end of it. Game over, with the chance to answer again
async function normalLife() {
  await talk(P.no());
  const dark = await blackIn(2600);
  await sleep(900);
  Object.assign(view, { scene: 'room' }); setArt('home', 1);
  log('Home.', true);
  blackOut(dark, 3600, false); await sleep(1600);
  await talk(P.no2());
  menu('', []);
  const card = await titleCard('Game over', 'A Normal Life', { fadeIn: 3000, hold: 3000, keep: true });
  card.classList.remove('off'); // the words come back and stay while you choose
  menu('The end?', [
    { label: 'Answer again', help: 'Back to his question, at 9 Lantern Row.', on: () => { setArt(null, 1); chapterInside(card, 'offer'); } },
    { label: 'Title screen', on: () => { card.remove(); title(); } },
  ]);
}

// ------------------------------------------------------------------ Chapter 1: Chainer Street
// Grenkov sends him to watch Isabella work: a building site on Chainer Street, haunted by its
// old crew. S.chStep: 'site' (on his way), 'foreman' (the boss), 'mission' (clearing the rest)
async function walkToSite(dark) {
  gameLayout(); vnHide(); menu('', []);
  clearStage('site', { art: null, focus: null });
  setArt('cityday', 1);
  log('Chainer Street, ten minutes away on foot.', true);
  blackOut(dark, 3000, false); await sleep(1500);
  await talk(P.walk());
  setArt('site', 1400); await sleep(1500);
  await talk(P.site());
  await ask('(Look around.)', P.siteAsk());
  await talk(P.site2());
  setArt('scaffold', 1200); await sleep(1300);
  await talk(P.scaffold());
  setArt(null, 600);
  lessonFight();
}
// she fights, he watches: holy water, then her special
function lessonFight() {
  setAlly('isabella', { weapon: 'oath_sabre' }); joinAlly();
  S.items.holy_water = Math.max(3, S.items.holy_water || 0); drawHud();
  battle(['restless_worker'], { district: 0, scene: 'site', story: true, solo: true, tips: P.tipsA, script: { 1: 'Items', 2: 'Oath Skills' },
    onWin: workers, onLose: () => { gameLayout(); lessonFight(); } });
}
async function workers() {
  await sleep(500);
  await talk(P.afterA().slice(0, 7));
  // the knife she throws him: consecrated steel (whatever he held goes in the bag)
  const cur = S.eq.hero.weapon;
  if (cur && cur !== 'blessed_knife') S.inv[cur] = (S.inv[cur] || 0) + 1;
  S.eq.hero.weapon = 'blessed_knife'; sfx('up'); drawHud(); save();
  await talk(P.afterA().slice(7));
  secondWave();
}
function secondWave() {
  fullHeal(); drawHud();
  battle(['restless_worker', 'restless_worker', 'restless_worker'], { district: 0, scene: 'site', story: true, tips: P.tipsB,
    onWin: foremanIntro, onLose: () => fallen(secondWave) });
}
async function foremanIntro() {
  await sleep(500);
  S.chStep = 'foreman'; save();
  await talk(P.foreman());
  await ask('It lurches toward you.', P.foremanAsk());
  foremanFight();
}
// the boss: he winds up for a huge blow (block it, or let Isabella cover you). Losing is possible
function foremanFight() {
  if (!allyIn()) joinAlly();
  fullHeal(); drawHud();
  battle(['possessed_worker'], { district: 0, scene: 'site', story: true, boss: true, bossSub: 'Boss · Chainer Street', tips: P.tipsC, hold: true,
    onWin: afterForeman, onLose: () => fallen(foremanFight) });
}
// down: she shouts, and you get to try again
async function fallen(retry) {
  menu('', []);
  await talk(P.fallen());
  menu('You fell', [
    { label: 'Try again', help: 'Back on your feet, at full strength, for another go.', on: () => { gameLayout(); retry(); } },
    { label: 'Title screen', help: 'Your progress is saved from just before this fight.', on: () => { save(); title(); } },
  ]);
}
async function afterForeman() {
  // the fight stays up a moment: the thing in him tears loose and rises
  await talk(P.meet().slice(0, 2));
  await sleep(1200);
  view.hold = false; view.enemies = [];
  setArt('meet', 1400); await sleep(1500);
  await talk(P.meet().slice(2));
  await ask('...', P.meetAsk());
  await talk(P.meet2());
  await ask('...', P.meetAsk2());
  // she's with you now: her picture, then the site
  setArt('isabella', 900); await sleep(1100);
  await popup({ kicker: 'Party', title: 'Isabella joined the party',
    body: 'She fights beside you, on her own turn, with her own gear. Her oath skills: Returning Blade (she throws her sabre: it never misses) and Cover (she takes the hits meant for you).',
    buttons: [{ label: 'OK', primary: true, value: true }], stamp: 'Joined' });
  setArt('site', 1200); await sleep(600);
  S.chStep = 'mission'; S.mission = 0; save();
  await popup({ kicker: 'New mission', title: 'Clear the Chainer Street site',
    body: `Six eidolons are still drifting around the site. Find them and put them to rest before they find another body to wear.`,
    foot: 'There is no resting on the job: patch yourselves up with items. Gear, skills and items for both of you are in the ☰ menu, top right.' });
  siteHub();
  skillToast();
}
// the site, between fights: explore, rest, gear, skills
const MISSION = 6;
function siteHub(msg) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  if (!allyIn()) joinAlly();
  clearStage('site', { underArt: null });
  if (view.art !== 'site') setArt('site', 700);
  save();
  const n = S.mission || 0;
  log(msg || `The Chainer Street site. Isabella leans on a scaffold pole, sabre on her shoulder, watching the archway.`, true);
  log(`<b>Mission:</b> put the site's eidolons to rest. <u>${n}/${MISSION}</u>`);
  menu(`Chainer Street site`, [
    { label: 'Explore', sub: `${n}/${MISSION}`, help: 'Search the yard, the scaffolds and the old building. Eidolons, mostly. Sometimes something useful.', on: explore },
  ]);
  quitOk = true;
}
async function explore() {
  menu('', []);
  const left = MISSION - (S.mission || 0);
  if (Math.random() < 0.28) { // nothing to fight: something useful, or just the cold
    const finds = [
      [`Behind a stack of blocks: a small glass bottle with a cross scratched into the cap. Isabella nods. "One of mine. Keep it."`, () => (S.items.holy_water = (S.items.holy_water || 0) + 1), 'Holy water'],
      [`A first-aid box in the site office, untouched. Bandages, still sealed.`, () => (S.items.bandage = (S.items.bandage || 0) + 2), '2 Bandages'],
      [`A hi-vis jacket hangs on a nail. In its pocket: a roll of bandages, barely used.`, () => (S.items.bandage = (S.items.bandage || 0) + 1), 'Bandage'],
      [`The site's medic kit, still bolted to the cabin wall. Isabella pries it open with the tip of her sabre.`, () => (S.items.bandage = (S.items.bandage || 0) + 1), 'Bandage'],
      [`Under a pallet, somebody's forgotten wages in a soggy envelope.`, () => { S.cash += rnd(6, 14); }, ''],
      [`A cold draught from a stairwell. Nothing there. Isabella stares into the dark for a long moment anyway.`, () => {}, ''],
    ];
    const [t, give, what] = pick(finds); give(); if (what) sfx('up');
    return siteHub(t + (what ? ` <b>Found: ${what}.</b>` : ''));
  }
  const n = Math.min(left, pick([1, 1, 2, 2, 3]));
  log(pick([`The air turns cold around a stack of pallets. Shapes in caps rise out of the puddles.`, `In the old building's archway, something shuffles out of the dark to meet you.`, `Up on the scaffold, the boards creak under feet that aren't there.`]));
  await sleep(700);
  battle(Array(n).fill('restless_worker'), { district: 0, scene: 'site',
    onWin: () => {
      S.mission = Math.min(MISSION, (S.mission || 0) + n);
      // no resting on the job, so the site is generous with bandages (this part of the game only)
      const aid = Math.random() < 0.4;
      if (aid) S.items.bandage = (S.items.bandage || 0) + 1;
      save();
      if (S.mission >= MISSION) return missionDone();
      siteHub(`${n > 1 ? 'They fade' : 'It fades'} into cold smoke. <b>${S.mission}/${MISSION}</b> laid to rest.` +
        (aid ? ` Where ${n > 1 ? 'they' : 'it'} stood, someone's old first-aid pouch lies in the mud. <b>Found: Bandage.</b>` : ''));
    },
    onLose: () => { S.hp = Math.ceil(stat('maxHp') / 2); S.ally.hp = Math.max(S.ally.hp, Math.ceil(aStat('maxHp') / 2)); siteHub(`<em>You come to behind a pallet. Isabella dragged you there, and she does not look happy about it.</em>`); },
    onFlee: () => siteHub(`You back off down the ladder. Isabella follows you, unimpressed.`),
  });
}
async function missionDone() {
  view.hold = false;
  await talk(P.cleared());
  S.chStep = 'return'; save();
  backToGrenkov(await blackIn(2600));
}
// the site is clean: back to 9 Lantern Row, then out into the drizzle, and the chapter ends
async function backToGrenkov(dark) {
  gameLayout(); vnHide(); menu('', []);
  if (!allyIn()) joinAlly();
  fullHeal(); drawHud();
  clearStage('parlour', { art: null, focus: null });
  log('9 Lantern Row, late afternoon.', true);
  await sleep(600); blackOut(dark, 2400, false); await sleep(1400);
  await talk(P.oaths());
  vnHide();
  const out = await blackIn(2000);
  Object.assign(view, { scene: 'lantern' }); setArt('farewell', 1);
  log('Lantern Row. A light drizzle.', true);
  await sleep(700); blackOut(out, 2600, false); await sleep(2200);
  await talk(P.farewell());
  menu('', []);
  const card = await titleCard('Chapter 1 · Bound by an Oath', 'End', { fadeIn: 2600, hold: 3000, keep: true });
  S.ch = 2; S.chStep = null; save();
  await sleep(1400);
  chapter2(card);
}
