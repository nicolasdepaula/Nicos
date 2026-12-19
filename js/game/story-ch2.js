// Downtown Exorcist · js/game/story-ch2.js
// Chapter 2: Principles (Blanche, the haunted house on Hollin Road, the cellar).
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ Chapter 2: Principles
// A few days on: Isabella calls with a mission (a "haunted" house, tonight), but first, Blanche.
// S.chStep: null = from the top, 'blanche' = the call is done (the story stops there for now)
const BLANCHE = '14 Stillwater Lane, in the commercial district';
function ring() { sfx('ring'); setTimeout(() => sfx('ring'), 260); setTimeout(() => sfx('ring'), 1100); setTimeout(() => sfx('ring'), 1360); }
async function chapter2(under) {
  gameLayout(); vnHide(); menu('', []);
  if (S.chStep === 'night') return nightMission(under || await blackIn(1500));
  if (S.chStep === 'house') { if (under) blackOut(under, 1500, false); return houseHub(); }
  if (S.chStep === 'spawn' || S.chStep === 'yard') { if (under) blackOut(under, 1500, false); return houseHub(); }
  if (S.chStep === 'cellar') { if (under) blackOut(under, 1500, false); return cellarHub(); }
  if (S.chStep === 'after') return chapter2End(under || await blackIn(1200));
  if (S.chStep === 'blanche') return toBlanche(under || await blackIn(1500));
  fullHeal();
  clearStage('room', { art: null, focus: null, hero: 'front', heroX: 196 });
  if (!under) under = await blackIn(1800);
  const card = await titleCard('Chapter 2', 'Principles', { hold: 2600, keep: true });
  if (under) under.remove();
  await sleep(900);
  setArt('morning', 1);
  log('<b>Chapter 2: Principles.</b> A few days later.', true);
  await blackOut(card, 4200);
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
// Blanche's shop: supplies for cash, healing for free. The list sits on the left, clear of her
const SHOP = ['bandage', 'holy_water', 'painkillers', 'energy'];
function blancheShop(done) {
  if (view.art !== 'blanche') setArt('blanche', 700);
  const hurt = S.hp < stat('maxHp') || S.sp < stat('maxSp') || matesIn().some((w) => S[w].hp < aStat('maxHp', w) || S[w].sp < aStat('maxSp', w));
  const list = SHOP.map((k) => { const it = D.ITEMS[k]; return { label: it.name, sub: `$${it.price} · have ${S.items[k] || 0}`, disabled: S.cash < it.price, help: it.txt,
    on: () => { S.cash -= it.price; S.items[k] = (S.items[k] || 0) + 1; sfx('up'); save(); log(`Bought: <b>${esc(it.name)}</b>. $${S.cash} left.`); blancheShop(done); } }; });
  list.unshift({ label: 'Get patched up', sub: hurt ? 'free' : 'all good', disabled: !hurt, help: `Blanche puts you right: full HP and SP${allyIn() ? ' for both of you' : ''}. On the house.`,
    on: () => { fullHeal(); glow(1400); sfx('up'); drawHud(); save();
      log(pick([`Blanche's hands glow, warm and white. Every ache you had is simply gone.`, `"Hold still." A soft light, a smell like clean linen, and you feel brand new.`, `Blanche hums while she works. It takes ten seconds. You feel better than you have in years.`])); blancheShop(done); } });
  list.push({ label: 'Done', back: true, help: 'Leave the shop.', on: done });
  menu(`Blanche's · $${S.cash}`, list);
  const el = $('.menu'); el.classList.add('list', 'left');
}
// ---- chapter 2, night: across the city by bus, the house on Hollin Road, and the investigation.
// S.chStep: 'night' = from the bus, 'house' = inside, investigating, 'spawn' = the story stops there.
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
  log(msg || pick([`The hall of the house on Hollin Road. Rain ticks against the boarded windows. Isabella waits at the foot of the stairs, sabre drawn.`, `The house is quiet again. Too quiet. Isabella nods toward the next room.`]), true);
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
  Object.assign(view, { scene: 'cellar' });
  houseFight(['child_spirit', 'bloated_mass', 'child_spirit'], 'mass', { scene: 'cellar', boss: true, bossSub: 'Boss · Under Hollin Road', after: async () => {
    S.chStep = 'after'; save();
    chapter2End();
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
  const h = S.hh;
  log(one ? FIGHT_LINE[one] : pick(FIGHT_LINE.child));
  await sleep(700);
  // a checkpoint: losing puts you back here (a little patched up), to try the same fight again
  const snap = { hp: S.hp, sp: S.sp, ahp: S.ally.hp, asp: S.ally.sp, items: { ...S.items } };
  const go = () => battle(ids, { district: 0, scene: extra.scene || 'house', story: true, boss: !!extra.boss, bossSub: extra.bossSub,
    onWin: async () => {
      h.kills += ids.length; h.kids = (h.kids || 0) + ids.filter((x) => x === 'child_spirit').length;
      if (one) h[one] = 1;
      save();
      if (extra.after) return extra.after();
      if (await houseCheck()) return;
      houseHub(one === 'woman' ? `The woman's sobbing thins into silence. For a moment she looks at the stairs, then she's gone.` : one === 'man' ? `The man folds into cold smoke and is gone. Upstairs, the creaking stops.`
        : `${ids.length > 1 ? 'They fade' : 'It fades'} into cold smoke. <b>${h.kills}</b> laid to rest so far.`);
    },
    onLose: async () => {
      menu('', []);
      await talk(P.houseFallen());
      menu('You fell', [
        { label: 'Try again', help: 'Back to just before this fight (a little patched up), for another go.', on: () => {
          Object.assign(S, { hp: Math.max(snap.hp, Math.ceil(stat('maxHp') * 0.6)), sp: snap.sp, items: { ...snap.items } });
          S.ally.hp = Math.max(snap.ahp, Math.ceil(aStat('maxHp') * 0.6)); S.ally.sp = snap.asp; drawHud(); gameLayout(); go(); } },
        { label: 'Title screen', help: 'Your progress is saved from just before this fight.', on: () => { save(); title(); } },
      ]);
    },
    onFlee: () => houseHub(`You back out into the hall, and the cold follows you a little way before it gives up. Isabella says nothing. She doesn't have to.`),
  });
  go();
}
// the end of chapter 2: wrecked, in the cellar; out into the rain; the old man by the gate
async function chapter2End(under) {
  gameLayout(); vnHide(); menu('', []);
  // still standing, just: both of them barely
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
  const card = await titleCard('Chapter 2 · Principles', 'End', { fadeIn: 2600, hold: 3000, keep: true });
  S.ch = 3; S.chStep = null; fullHeal(); save();
  await sleep(1400);
  chapter3(card);
}
