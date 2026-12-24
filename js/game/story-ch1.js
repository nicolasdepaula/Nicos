// Downtown Exorcist · js/game/story-ch1.js
// Chapter 1: Principles. 9 Lantern Row, Chainer Street with Isabella; a few days later, Blanche,
// the haunted house on Hollin Road and the cellar.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ Chapter 1: Principles
// The morning after; the bus across the river; 9 Lantern Row and the man behind the green door.
// S.chStep (in order, as in STEPS): null = from the top, 'inside'/'offer' = at Grenkov's, 'site',
// 'foreman', 'mission', 'return' = back to Lantern Row; then a few days later: 'call' = the phone
// rings, 'blanche', 'night', 'house', 'spawn', 'yard', 'cellar', 'after' = the end of the chapter
async function chapter1(under) {
  gameLayout(); vnHide(); menu('', []);
  if (S.chStep === 'night') return nightMission(under || await blackIn(1500));
  if (S.chStep === 'house' || S.chStep === 'spawn' || S.chStep === 'yard') { if (under) blackOut(under, 1500, false); return houseHub(); }
  if (S.chStep === 'cellar') { if (under) blackOut(under, 1500, false); return cellarHub(); }
  if (S.chStep === 'after') return chapter1End(under || await blackIn(1200));
  if (S.chStep === 'blanche') return toBlanche(under || await blackIn(1500));
  if (S.chStep === 'call') return phoneCall(under || await blackIn(1500));
  if (S.chStep === 'site') return walkToSite(under || await blackIn(1500));
  if (S.chStep === 'foreman') {
    clearStage('site', { art: null, focus: null });
    blackOut(under || await blackIn(1), 2000, false); await talk(P.foreman().slice(5)); return foremanFight(); }
  if (S.chStep === 'mission') { if (under) blackOut(under, 1500, false); return siteHub(); }
  if (S.chStep === 'return') return backToGrenkov(under || await blackIn(1500));
  if (S.chStep) return chapterInside(under || await blackIn(1500), S.chStep);
  clearStage('room', { art: null, hero: 'front', heroX: 196 });
  if (!under) under = await blackIn(1800);
  const card = await titleCard('Chapter 1', 'Principles', { hold: 2600, keep: true });
  if (under) under.remove();
  await sleep(900);
  // he wakes on the couch, and it all comes back
  setArt('morning', 1);
  log('<b>Chapter 1: Principles.</b> The morning after.', true);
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
// she fights, he watches: holy water, then her oath skill (the second sword is already out, as he found her)
function lessonFight() {
  setAlly('isabella', { weapon: 'colada' }); joinAlly();
  S.items.holy_water = Math.max(3, S.items.holy_water || 0); drawHud();
  battle(['restless_worker'], { scene: 'site', story: true, solo: true, colada: 'atk', tips: P.tipsA, script: { 1: 'Items', 2: 'Oath Skills' },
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
  battle(['restless_worker', 'restless_worker', 'restless_worker'], { scene: 'site', story: true, tips: P.tipsB,
    onWin: foremanIntro, onLose: () => fallen(secondWave) });
}
async function foremanIntro() {
  await sleep(500);
  S.chStep = 'foreman'; save();
  setArt('site', 900); await sleep(700);
  await talk(P.foreman());
  await ask('It lurches toward you.', P.foremanAsk());
  foremanFight();
}
// the boss: he winds up for a huge blow (block it, or let Isabella cover you). Losing is possible
function foremanFight() {
  if (!allyIn()) joinAlly();
  fullHeal(); drawHud();
  battle(['possessed_worker'], { scene: 'site', story: true, boss: true, bossSub: 'Boss · Chainer Street', tips: P.tipsC, hold: true, focusAlly: true, // the eidolon in him goes for the sworn exorcist first
    rite: { lesson: () => talk(P.rites.foreman()), then: (got) => talk(P.rites.after.foreman[got.grade]()), keep: true }, // the first eidolon he pulls out himself (rites.js)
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
    body: 'She fights beside you, on her own turn, with her own gear. Her sword is Colada, and it never leaves her hand. Her oath skills call the rest of the set. For three rounds, Second Blade strikes after each of her attacks, or Guardian Blade takes part of every blow aimed at her. All of Colada calls every one of them, at one enemy.',
    buttons: [{ label: 'OK', primary: true, value: true }], stamp: 'Joined' });
  setArt('site', 1200); await sleep(600);
  S.chStep = 'mission'; S.mission = 0; save();
  await popup({ kicker: 'New mission', title: 'Clear the Chainer Street site',
    body: `Six eidolons are still drifting around the site. Find them and put them to rest before they find another body to wear.`,
    foot: 'There is no resting on the job: patch yourselves up with items. Gear, moves and items for both of you are in the ☰ menu, top right.' });
  siteHub();
  skillToast();
}
// the site, between fights: explore, rest, gear
const MISSION = 6;
function siteHub(msg) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  if (!allyIn()) joinAlly();
  clearStage('site', { underArt: null });
  if (view.art !== 'site') setArt('site', 700);
  save();
  const n = S.mission || 0;
  log(msg || `The Chainer Street site. Isabella leans on a scaffold pole, Colada on her shoulder, watching the archway.`, true);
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
      [`The site's medic kit, still bolted to the cabin wall. Isabella pries it open with the tip of her sword.`, () => (S.items.bandage = (S.items.bandage || 0) + 1), 'Bandage'],
      [`Under a pallet, somebody's forgotten wages in a soggy envelope.`, () => { S.cash += rnd(6, 14); }, ''],
      [`A cold draught from a stairwell. Nothing there. Isabella stares into the dark for a long moment anyway.`, () => {}, ''],
    ];
    const [t, give, what] = pick(finds); give(); if (what) sfx('up');
    return siteHub(t + (what ? ` <b>Found: ${what}.</b>` : ''));
  }
  const n = Math.min(left, pick([1, 1, 2, 2, 3]));
  log(pick([`The air turns cold around a stack of pallets. Shapes in caps rise out of the puddles.`, `In the old building's archway, something shuffles out of the dark to meet you.`, `Up on the scaffold, the boards creak under feet that aren't there.`]));
  await sleep(700);
  battle(Array(n).fill('restless_worker'), { scene: 'site',
    rite: S.rites.know.bell ? undefined : { lesson: () => talk(P.rites.bell()), then: (got) => talk(P.rites.after.bell[got.grade]()) }, // the first of them: Isabella hands him the bell (rites.js)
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
    onLose: () => { comeTo(); siteHub(`<em>You come to behind a pallet. Isabella dragged you there, and she does not look happy about it.</em>`); },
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
  const words = P.oaths(); await talk(words.slice(0, -3));
  await riteCourse();
  await talk(words.slice(-3));
  vnHide();
  const out = await blackIn(2000);
  Object.assign(view, { scene: 'lantern' }); setArt('farewell', 1);
  log('Lantern Row. A light drizzle.', true);
  await sleep(700); blackOut(out, 2600, false); await sleep(2200);
  await talk(P.farewell());
  menu('', []);
  const d = await blackIn(2600); // and a few days go by
  S.chStep = 'call'; save();
  await sleep(1200);
  phoneCall(d);
}

// two rites Isabella hasn't shown him: the seal and the stakes, on Mr. Grenkov's own drawing (rites.js). It's his picture of the three of them, close up on the paper
async function riteCourse() {
  if (OPT.rites === 'off') return;
  await talk(P.rites.seal()); vnHide(); if (view.art !== 'lesson') setArt('lesson', 500);
  const close = async (x, y, z) => { focusArt(x, y, z, 1100); await sleep(1200); };
  await close(0.64, 0.66, 2.1);
  let got = await rite('seal', { lesson: true, seal: 'triangle', at: [0.5, 0.52, 0.42] }); S.rites.know.seal = 1;
  await close(0.5, 0.5, 1); await talk(P.rites.after.seal[got.grade]()); await talk(P.rites.stakes()); vnHide();
  await close(0.72, 0.5, 2.1);
  got = await rite('stakes', { lesson: true, at: [0.5, 0.52, 0.9] }); S.rites.know.stakes = 1; save();
  await close(0.5, 0.5, 1); await talk(P.rites.after.stakes[got.grade]());
  setArt(null, 900); await sleep(900); view.focus = null;
}

// ------------------------------------------------------------------ Chapter 1, a few days later
// Isabella calls with a mission (a "haunted" house, tonight), but first, Blanche.
const BLANCHE = '14 Stillwater Lane, in the commercial district';
function ring() { sfx('ring'); setTimeout(() => sfx('ring'), 260); setTimeout(() => sfx('ring'), 1100); setTimeout(() => sfx('ring'), 1360); }
// the phone rings, a few days after Chainer Street
async function phoneCall(under) {
  gameLayout(); vnHide(); menu('', []);
  fullHeal();
  clearStage('room', { art: null, focus: null, hero: 'front', heroX: 196 });
  if (!under) under = await blackIn(1800);
  setArt('room_day', 1);
  log('A few days later.', true);
  await blackOut(under, 4200);
  await talk(P.call());
  S.chStep = 'blanche'; save();
  await popup({ kicker: 'New lead', title: "Blanche's",
    body: `Meet Isabella at ${BLANCHE}. Blanche is a healing exorcist who arranges and sells exorcism items.`,
    foot: 'Tonight: the haunted house on the other side of the city.' });
  toBlanche(await blackIn(2000));
}
// across the river by bus; Isabella at the stop; the walk; Blanche's office and shop
async function toBlanche(dark) {
  gameLayout(); vnHide(); menu('', []);
  clearStage('avenue', { art: null, focus: null, pour: true });
  setArt('cityday', 1); log('Raincourt, midday. Rain over the Vell.', true);
  await sleep(600); blackOut(dark, 3000, false); await sleep(1600);
  await talk(P.bus());
  let d = await blackIn(1600);
  setArt('busstop', 1); log('The commercial district.', true);
  await sleep(500); blackOut(d, 2000, false); await sleep(1400);
  await talk(P.busstop());
  setArt(null, 900); await sleep(1000); // the two of them, visual-novel style, down the avenue
  await talk(P.avenue());
  await talk(P.intercom());
  vnHide();
  d = await blackIn(1400);
  Object.assign(view, { scene: 'clinic', pour: false }); setArt('hug', 1); log(`Blanche's office, second floor.`, true);
  await sleep(400); blackOut(d, 1800, false); await sleep(1200);
  await talk(P.hug());
  setArt('blanche', 900); await sleep(1100);
  await talk(P.store());
  await new Promise((res) => blancheShop(res));
  setArt(null, 900); await sleep(1000);
  await talk(P.bye());
  vnHide(); menu('', []);
  S.chStep = 'night'; S.blanche = 1; save();
  const end = await blackIn(2400); // fade to black: that night
  await sleep(800);
  nightMission(end);
}
// Blanche's shop: supplies for cash, healing for free, in three tabs (healing, spirit, for the fight). The list sits on the left, clear of her
const SHOP = ['bandage', 'holy_water', 'painkillers', 'energy'];
const BL_TABS = [['heal', 'Healing', 'Bandages, pills and better: HP back, bleeding stopped.'], ['sp', 'Spirit', 'For your SP, and your nerves.'], ['fight', 'Battle', 'Thrown at whatever you\'re fighting: holy water and worse.']];
const blTabOf = (k) => (D.ITEMS[k].battle ? 'fight' : D.ITEMS[k].use.hp ? 'heal' : 'sp');
let blTab = 'heal';
const blancheHurt = () => S.hp < stat('maxHp') || S.sp < stat('maxSp') || matesIn().some((w) => S[w].hp < aStat('maxHp', w) || S[w].sp < aStat('maxSp', w));
function blancheHeal() { // on the house, with a soft green light
  fullHeal(); glow(1900, 'green'); drawHud(); save();
  log(pick([`Blanche's hands glow, warm and green. Every ache you had is simply gone.`, `"Hold still." A soft green light, a smell like clean linen, and you feel brand new.`, `Blanche hums while she works. It takes ten seconds. You feel better than you have in years.`]) + ' <b>Full HP and SP.</b>');
}
function blancheShop(done, free) { // free: one of the free days, when there may be a patient (patients.js)
  if (view.art !== 'blanche') setArt('blanche', 700);
  const hurt = blancheHurt();
  const all = SHOP.concat(S.ch >= 3 ? Object.keys(D.ITEMS).filter((k) => D.ITEMS[k].late) : [], newStock() ? Object.keys(D.ITEMS).filter((k) => D.ITEMS[k].rev) : []);
  const list = all.filter((k) => blTabOf(k) === blTab).sort((x, y) => D.ITEMS[x].price - D.ITEMS[y].price).map((k) => { const it = D.ITEMS[k], price = priceAt('blanche', it.price); return { label: (it.rev ? '★ ' : '') + it.name, sub: `$${price} · have ${S.items[k] || 0}`, disabled: S.cash < price, help: (it.rev ? 'New stock. ' : '') + it.txt + (price < it.price ? ` (Your price: $${price}, down from $${it.price}.)` : ''),
    on: () => { S.cash -= price; S.items[k] = (S.items[k] || 0) + 1; sfx('up'); save(); log(`Bought: <b>${esc(it.name)}</b>. $${S.cash} left.`); blancheShop(done, free); } }; });
  list.unshift({ label: 'Get patched up', sub: hurt ? 'free' : 'all good', disabled: !hurt, help: `Blanche puts you right: full HP and SP${allyIn() ? ' for everyone' : ''}. On the house.`,
    on: () => { blancheHeal(); blancheShop(done, free); } });
  if (free && patientNow()) list.unshift({ label: 'See a patient', sub: `up to $${patientPay('clean')}`, help: `${folkName(patientNow())} is behind the screen, and it isn't the flu. One short rite, no fight, and Blanche pays you.`, brief: 'One short rite, and she pays you', on: () => patientGo(() => blancheShop(done, true)) });
  list.unshift(...BL_TABS.map(([k, n, h]) => ({ label: n, sub: String(all.filter((i) => blTabOf(i) === k).length), tab: 1, sel: blTab === k, help: h, on: () => { blTab = k; blancheShop(done, free); } })));
  list.push({ label: 'Done', back: true, help: 'Leave the shop.', on: done });
  menu(`Blanche's · $${S.cash}`, list);
  const el = $('.menu'); el.classList.add('list', 'left');
}
// ---- chapter 1, that night: across the city by bus, the house on Hollin Road, and the investigation.
// S.chStep: 'night' = from the bus, 'house' = inside, investigating, 'spawn' = looking for where they come from.
// S.hh: what you've done in the house (eidolons put to rest, clues found, the two who show up once)
const HOUSE_GOAL = 5;
async function nightMission(dark) {
  gameLayout(); vnHide(); menu('', []);
  if (!allyIn()) joinAlly();
  fullHeal(); drawHud();
  clearStage('house', { art: null, focus: null });
  setArt('nightcity', 1); log('Night. Heavy rain over the Vell.', true);
  await sleep(700); blackOut(dark, 3200, false); await sleep(2200);
  await talk(P.nightBus());
  let d = await blackIn(1800);
  setArt('hhouse', 1); log('Hollin Road, on the far side of the city.', true);
  await sleep(600); blackOut(d, 2200, false); await sleep(1600);
  await talk(P.houseOut());
  d = await blackIn(1400);
  setArt('hinside', 1); log('Inside the house.', true);
  await sleep(500); blackOut(d, 1800, false); await sleep(1400);
  setArt(null, 900); await sleep(900); // the two of them, visual-novel style, in the hall
  await talk(P.houseIn());
  S.chStep = 'house'; S.hh = S.hh || { kills: 0, kids: 0, clues: {} }; save();
  await popup({ kicker: 'Mission', title: 'The house on Hollin Road',
    body: `Investigate the house. Find out how many eidolons are here, what kind, and why.`,
    foot: 'No leaving until the job is done.' });
  houseHub();
}
// what turns up when you search: the clues (each once), told in a line or two
const CLUES = [
  ['calendar', `A calendar on the kitchen wall, brown with age, still on a month ninety years ago. Every Sunday has a small, neat tick beside it. The last Sunday doesn't.`],
  ['bedroom', `Upstairs, a small bedroom with two beds. A sailor-collared shirt folded on one pillow, a hair ribbon on the other. Two children lived here.`],
  ['clippings', `In a desk drawer, a bundle of newspaper clippings: children gone missing, in different years, all over Raincourt. Every one of them circled in red ink. Isabella reads them in silence, then puts them back exactly where they were.`],
  ['notice', `On the hall table, a newspaper ninety years old, gone soft with damp. A short column on page six: the owner of this house, questioned over the missing children, has been found dead. The case is closed.`],
  ['shoe', `Under the stairs, a single child's shoe with a buckle, the old-fashioned kind. Isabella turns it over: there's a name written inside, and it isn't one of the two children in the photograph.`],
  ['cans', `In the front room: crushed energy drink cans, crisp packets, a phone torch someone dropped and never came back for. Recent. "Teenagers," Isabella says. "On a dare."`],
  ['cupboard', `Inside the cupboard under the stairs, the wood is covered in small scratches, low down. Isabella closes the door, and doesn't open it again.`],
  ['photo', null],
];
function houseHub(msg) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  if (!allyIn()) joinAlly();
  S.hh = S.hh || { kills: 0, kids: 0, clues: {} };
  const yard = S.chStep === 'yard', src = S.chStep === 'spawn';
  clearStage(yard ? 'yard' : 'house', { underArt: null });
  if (view.art !== (yard ? 'yard' : 'hinside')) setArt(yard ? 'yard' : 'hinside', 700);
  save();
  const h = S.hh, nc = Object.keys(h.clues).length;
  if (yard || src) {
    log(msg || (yard ? `The backyard. Rain hisses in the long grass. The swings have stopped moving.` : `The hall again. Somewhere in this house is the place the children keep coming from.`), true);
    log(`<b>Mission:</b> ${yard ? 'search the backyard' : 'find where the eidolons come from'}. <u>${h.kills} laid to rest</u>`);
    menu(yard ? 'The backyard' : 'The house on Hollin Road', [
      { label: yard ? 'Investigate' : 'Search for the source', help: yard ? 'Search the yard: the fence, the shed, the long grass.' : 'Follow the cold. Isabella thinks it\'s strongest toward the back of the house.', on: yard ? investigateYard : searchSource },
    ]);
    quitOk = true;
    return;
  }
  log(msg || pick([`The hall of the house on Hollin Road. Rain ticks against the boarded windows. Isabella waits at the foot of the stairs, Colada drawn.`, `The house is quiet again. Too quiet. Isabella nods toward the next room.`]), true);
  log(`<b>Mission:</b> investigate the house. <u>${h.kills} eidolon${h.kills === 1 ? '' : 's'} laid to rest · ${nc}/${CLUES.length} clues</u>`);
  menu('The house on Hollin Road', [
    { label: 'Investigate', sub: `${nc}/${CLUES.length} clues`, help: 'Search the rooms: the kitchen, the stairs, upstairs. Clues, supplies, and eidolons.', on: investigate },
  ]);
  quitOk = true;
}
async function investigate() {
  menu('', []);
  const h = S.hh, left = CLUES.filter(([id]) => !h.clues[id]);
  const r = Math.random();
  // the two who show up once: the woman, then the man (after a few searches)
  if (!h.woman && h.kills >= 1 && r < 0.3) return houseFight(['wailing_woman'], 'woman');
  if (!h.man && h.woman && h.kills >= 3 && r < 0.35) return houseFight(['hanged_man'], 'man');
  // the photograph turns up for sure once you've been at it a while
  if (!h.clues.photo && (h.kills >= 3 || Object.keys(h.clues).length >= 4) && r < 0.45) return findPhoto();
  if (r < 0.5) {
    const n = h.kills < 2 ? pick([1, 2, 2]) : pick([2, 2, 3]);
    return houseFight(Array(n).fill('child_spirit'));
  }
  if (!h.machete && h.kills >= 2 && r < 0.58) {
    h.machete = 1; S.inv.machete = (S.inv.machete || 0) + 1; sfx('up');
    return houseHub(`Behind the cellar door, propped against the wall: a machete. The blade is crusted with something dark and long dried. Isabella looks at it, then at you. You take it anyway. <b>Found: ${esc(itemOf('machete').name)}</b> <u>(${esc(statLine('machete'))})</u>. It's ordinary steel: eidolons will barely feel it.`);
  }
  if (r < 0.7) {
    const [t, give, what] = pick([
      [`A bathroom cabinet, rusted shut. Isabella forces it: a roll of bandages, still sealed.`, () => (S.items.bandage = (S.items.bandage || 0) + 1), 'Bandage'],
      [`In a coat on the hall stand, a little tin first-aid kit.`, () => (S.items.bandage = (S.items.bandage || 0) + 1), 'Bandage'],
      [`Kitchen drawers: string, candles, a spoon. Nothing you can use.`, () => {}, ''],
      [`The cold gets suddenly worse by the stairs, then passes. Isabella keeps her eyes on the landing for a long moment.`, () => {}, ''],
    ]);
    give(); if (what) sfx('up');
    return houseHub(t + (what ? ` <b>Found: ${what}.</b>` : ''));
  }
  const words = left.filter(([id]) => id !== 'photo');
  if (!words.length) return h.clues.photo ? houseFight(Array(pick([1, 2])).fill('child_spirit')) : findPhoto();
  const [id, t] = pick(words);
  h.clues[id] = 1; save();
  houseHub(`<b>Clue.</b> ${t}`);
}
// after the count doesn't add up: following the cold to the back of the house, then the yard
async function searchSource() {
  menu('', []);
  const h = S.hh; h.src = (h.src || 0) + 1; save();
  if (h.src >= 3) return toYard();
  if (Math.random() < 0.55) return houseFight(Array(pick([1, 2, 2])).fill('child_spirit'));
  const [t, what] = pick([
    [`The cold is worse in the kitchen. Frost has grown on the inside of the back door, in the shape of small handprints.`, ''],
    [`Isabella stops at the foot of the stairs, listens, and shakes her head. "Not up. Back. Further back."`, ''],
    [`A pantry: empty jars, a dead mouse, and a first-aid tin someone forgot.`, 'Bandage'],
    [`Muddy little footprints cross the kitchen floor toward the back door. Bare feet. They only go one way.`, ''],
  ]);
  if (what) { S.items.bandage = (S.items.bandage || 0) + 1; sfx('up'); }
  houseHub(t + (what ? ` <b>Found: ${what}.</b>` : ''));
}
async function toYard() {
  vnHide(); setArt(null, 600); await sleep(600);
  await talk(P.yard());
  houseFight(['child_spirit', 'child_spirit', 'child_spirit'], null, { scene: 'yard', after: () => { S.chStep = 'yard'; save(); houseHub(`The last of them comes apart like breath on a cold window. The swings creak once more, and then they're still.`); } });
}
// one more look around the yard: the trapdoor, the cellar and what lives in it
async function investigateYard() {
  menu('', []);
  await talk(P.trapdoor());
  S.chStep = 'cellar'; save();
  await talk(P.cellar());
  massFight();
}
function massFight() {
  Object.assign(view, { scene: 'cellar' }); // (the picture and the thing in it stay up until the fight starts: P.cellar)
  houseFight(['child_spirit', 'bloated_mass', 'child_spirit'], 'mass', { scene: 'cellar', boss: true, bossSub: 'Boss · Under Hollin Road', after: async () => {
    S.chStep = 'after'; save();
    chapter1End();
  } });
}
async function findPhoto() {
  S.hh.clues.photo = 1; save();
  await talk(P.photo());
  if (!(await houseCheck())) houseHub(`<b>Clue.</b> A photograph of the family who lived here: a mother, a father, a boy and a girl.`);
}
// enough laid to rest, and the photograph seen: Isabella starts to wonder
async function houseCheck() {
  const h = S.hh;
  if (S.chStep !== 'house' || h.kills < HOUSE_GOAL || !h.clues.photo) return false;
  setArt(null, 700); await sleep(800);
  await talk(P.spawn());
  S.chStep = 'spawn'; save();
  houseHub(`Isabella stands in the hall with her eyes half closed, feeling for the cold. "Toward the back," she says.`);
  return true;
}
const FIGHT_LINE = {
  child: [`A small shape steps out from behind the dust sheets. Then another.`, `Somewhere upstairs, a child giggles. The temperature drops like a stone.`, `Little footprints of frost cross the floorboards toward you.`],
  woman: `A woman's voice, sobbing, coming from the kitchen. The lamp swings on its own. She drifts through the wall, hair floating around her like she's underwater.`,
  man: `A creak overhead, slow and rhythmic, like a rope taking weight. A man steps down the stairs without touching them.`,
  mass: `The Bloated Mass drags itself out of its corner, and the floor shakes.`,
};
async function houseFight(ids, one, extra = {}) {
  const h = S.hh = S.hh || { kills: 0, kids: 0, clues: {} }, first = { child_spirit: ['kid1', P.childFirst], wailing_woman: ['woman1', P.womanFirst], hanged_man: ['man1', P.manFirst] }[ids[0]];
  if (first && !S.seen[first[0]] && (extra.scene || 'house') === 'house') { // the first time you see one of them, you see it coming
    S.seen[first[0]] = 1; save();
    if (view.art !== 'hinside') { setArt('hinside', 700); await sleep(700); }
    await talk(first[1]());
  } else { log(one ? FIGHT_LINE[one] : pick(FIGHT_LINE.child)); if (!extra.boss) { dread(0.45, 900); sfx(pick(['whisper', 'giggle', 'creak'])); } await sleep(1100); }
  // a checkpoint: losing puts you back here (a little patched up), to try the same fight again
  const snap = fightSnap();
  const numb = P.massNumb();
  const go = () => battle(ids, { scene: extra.scene || 'house', story: true, boss: !!extra.boss, bossSub: extra.bossSub,
    after: one === 'mass' ? shaken(numb) : null,
    onWin: async () => {
      h.kills += ids.length; h.kids = (h.kids || 0) + ids.filter((x) => x === 'child_spirit').length;
      if (one) h[one] = 1;
      save();
      if (extra.after) return extra.after();
      if (await houseCheck()) return;
      houseHub(one === 'woman' ? `The woman's sobbing thins into silence. For a moment she looks at the stairs, then she's gone.` : one === 'man' ? `The man folds into cold smoke and is gone. Upstairs, the creaking stops.`
        : `${ids.length > 1 ? 'They fade' : 'It fades'} into cold smoke. <b>${h.kills}</b> laid to rest so far.`);
    },
    onLose: () => retryMenu(P.houseFallen(), snap, go),
    onFlee: () => houseHub(`You back out into the hall, and the cold follows you a little way before it gives up. Isabella says nothing. She doesn't have to.`),
  });
  go();
}
// the end of chapter 1: wrecked, in the cellar; out into the rain; the old man by the gate
async function chapter1End(under) {
  gameLayout(); vnHide(); menu('', []);
  // still standing, just: both of them barely
  if (!S.ally) joinAlly();
  S.hp = Math.max(S.hp, Math.ceil(stat('maxHp') * 0.12)); S.ally.hp = Math.max(S.ally.hp, Math.ceil(aStat('maxHp') * 0.1)); drawHud();
  clearStage('cellar', { focus: null });
  setArt('cellar', under ? 1 : 1400); log('The cellar under the backyard. Quiet, at last.', true);
  if (under) blackOut(under, 1800, false);
  await sleep(1400);
  await talk(P.massDown());
  let d = await blackIn(2200);
  Object.assign(view, { scene: 'hollin' }); setArt('leave', 1);
  log('Hollin Road. Still raining.', true);
  await sleep(700); blackOut(d, 2600, false); await sleep(2200);
  await talk(P.leaveHouse());
  setArt(null, 1000); await sleep(1000); // her, by the gate: face to face
  await talk(P.oldMan());
  vnHide(); setArt('leave', 1200); await sleep(1800);
  menu('', []);
  const card = await titleCard('Chapter 1 · Principles', 'End', { fadeIn: 2600, hold: 3000, keep: true });
  S.ch = 2; S.chStep = null; fullHeal(); save();
  await sleep(1400);
  chapter2(card);
}
