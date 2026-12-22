// Downtown Exorcist · js/game/story-ch2.js
// Chapter 2: Bound by an Oath. Kaz, Purrsec, Grenkov's missions, the Drowned Rat and the oath.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ Chapter 2: Bound by an Oath
// A week on: Isabella is away with her family, Blanche calls, and Grenkov starts handing out missions.
// S.chStep: null = from the top, 'grenkov' = on the way to Lantern Row, 'town' = between missions,
// 'partner' = picked the third mission; then Kaz, Purrsec and the bar (see below).
// S.ms: { done: [mission ids], cur: { id, n (laid to rest), at (on the spot) } | null }
const MISSIONS = [
  { id: 'm1', name: 'Strays on Chainer Street', place: 'site', where: 'The Chainer Street site', reward: 50, goal: 4, foes: ['restless_worker'], sizes: [1, 1, 2],
    txt: 'A few of the workers have drifted back to the building site. Put them to rest. Four, Grenkov thinks.',
    arrive: `The Chainer Street site. The scaffolds are up again and the new crew has gone home. Then the air goes cold around the pallets, the way it did last time.`,
    idle: [`The Chainer Street site. Wet planks, a cement mixer, and a cold that has nothing to do with the weather.`, `Somewhere up on the scaffold, boards creak under feet that aren't there.`],
    cold: [`Shapes in caps rise out of the puddles.`, `In the old building's archway, something shuffles out of the dark to meet you.`, `A hard hat rolls off a pallet by itself. Then its owner comes looking for it.`] },
  { id: 'm2', name: 'The laundromat alley', place: 'alley', where: 'The back alleys', reward: 75, goal: 5, foes: ['restless_worker', 'child_spirit'], sizes: [1, 2, 2],
    txt: 'The night shift at the laundromat keeps feeling cold hands in the alley out back. Eidolons, five or so.',
    arrive: `The alley behind the laundromat, after dark. The same alley where all of this started. The dryers hum behind the wall, and your breath begins to smoke.`,
    idle: [`The back alleys. Steam from the laundromat vents, rain in the gutters, and somewhere, a giggle that shouldn't be there.`, `The alley again. The streetlight at the end of it flickers every time you look away.`],
    cold: [`Small wet footprints run past you and stop. Something turns around.`, `Behind the bins, someone in work clothes is standing very still, facing the wall.`, `The vents stop steaming all at once. The cold comes down the alley like a tide.`] },
  { id: 'm3', name: 'Something bigger', sub: 'a weak teran',
    txt: `Not just eidolons this time. Grenkov's note says three words: "a weak teran".` },
];
const msOf = (id) => MISSIONS.find((m) => m.id === id);
const nextJob = () => MISSIONS.find((m) => !S.ms.done.includes(m.id));
async function chapter2(under) {
  gameLayout(); vnHide(); menu('', []);
  S.ms = S.ms || { done: [], cur: null };
  if (S.chStep === 'after') return chapter2End(under || await blackIn(1500));
  if (S.chStep === 'daemon' || S.chStep === 'daemon2') return daemonHub(under || await blackIn(1500));
  if (S.chStep === 'bar') { barPrep(); if (under) blackOut(under, 1500, false); return; }
  if (S.chStep === 'teran') return barBus(under || await blackIn(1500));
  if (S.chStep === 'dealer') return toPurrsec(under || await blackIn(1500));
  if (S.chStep === 'kaz') { if (!S.metKaz || S.allyId !== 'kaz') { S.metKaz = 1; setAlly('kaz', { weapon: 'thorn_bat' }); joinAlly(); } return kazBus(under || await blackIn(1500)); }
  if (S.chStep === 'partner') { gameLayout(); if (under) blackOut(under, 1500, false); return meetKaz(); }
  if (S.chStep === 'town') { if (S.ms.cur && S.ms.cur.at) jobHub(); else townHub(); if (under) blackOut(under, 1500, false); return; }
  if (S.chStep === 'grenkov') return toGrenkov(under || await blackIn(1500));
  S.ally = null; // Isabella's away
  S.hp = stat('maxHp'); S.sp = stat('maxSp'); drawHud();
  clearStage('room', { art: null, focus: null });
  if (!under) under = await blackIn(1800);
  const card = await titleCard('Chapter 2', 'Bound by an Oath', { hold: 2600, keep: true });
  if (under) under.remove();
  await sleep(900);
  setArt('cereal', 1);
  log('<b>Chapter 2: Bound by an Oath.</b> A week later.', true);
  await blackOut(card, 4200);
  await talk(P.cereal());
  menu('', []);
  await popup({ kicker: 'Party', title: 'Isabella left the party',
    body: 'Isabella will be busy with her family for a while. Until she\'s back, you\'re on your own.' });
  await talk(P.blancheCall());
  S.chStep = 'grenkov'; save();
  toGrenkov(await blackIn(1800));
}
// the city in the rain (on the move again), then Lantern Row, and the missions board
async function toGrenkov(dark) {
  gameLayout(); vnHide(); menu('', []);
  clearStage('avenue', { art: null, focus: null, pour: true });
  setArt('cityday', 1); log('Raincourt. Rain over the Vell.', true);
  await sleep(600); blackOut(dark, 2600, false); await sleep(4400);
  const d = await blackIn(1600);
  Object.assign(view, { scene: 'parlour', pour: false }); setArt('parlour', 1); log('9 Lantern Row.', true);
  await sleep(500); blackOut(d, 1800, false); await sleep(1400);
  setArt(null, 900); await sleep(1000); // face to face with him
  await talk(P.jobs());
  S.chStep = 'town'; save();
  setArt('missions', 900); await sleep(1000);
  await talk(P.jobsFirst());
  board(() => leaveGrenkov());
}
async function leaveGrenkov() {
  menu('', []);
  const d = await blackIn(1200);
  townHub(); blackOut(d, 1400, false);
}
// Grenkov's missions: like Blanche's shop, but jobs. One at a time, in the order he gives them
function board(done) {
  vnHide();
  Object.assign(view, { scene: 'parlour', hero: null, enemies: [], pour: false });
  if (view.art !== 'missions') setArt('missions', 700);
  const cur = S.ms.cur;
  const list = MISSIONS.map((m) => {
    const fin = S.ms.done.includes(m.id), mine = cur && cur.id === m.id;
    return { label: m.name, sub: fin ? 'done' : mine ? `${cur.n}/${m.goal}` : m.reward ? `$${m.reward}` : m.sub, disabled: fin,
      help: (m.where ? `${m.where}. ` : '') + m.txt + (m.reward ? ` Reward: $${m.reward}.` : '') + (mine ? ' (Taken.)' : ''), on: () => takeJob(m, done) };
  });
  list.push({ label: 'Leave', back: true, help: 'Back out into the rain.', on: done });
  menu(`Missions · $${S.cash}`, list);
  $('.menu').classList.add('list', 'left');
  quitOk = true;
}
async function takeJob(m, done) {
  menu('', []);
  const cur = S.ms.cur;
  if (cur && cur.id === m.id) { log(`That one's already yours: <b>${esc(m.name)}</b>, ${cur.n}/${m.goal}.`); return board(done); }
  if (cur) { await talk(P.jobsOne()); return board(done); }
  if (m !== nextJob()) { await talk(P.jobsOrder()); return board(done); }
  if (m.id === 'm3') { // not alone, this time
    await talk(P.partner());
    S.chStep = 'partner'; save();
    return meetKaz();
  }
  S.ms.cur = { id: m.id, n: 0, at: 0 }; sfx('up'); save();
  await popup({ kicker: 'Mission taken', title: m.name, body: m.txt, foot: `${m.where}. Reward: $${m.reward}, as soon as it's done.` });
  board(done);
}
// Grenkov calls Kaz in, teapot and all; he joins you
async function meetKaz() {
  vnHide(); menu('', []);
  Object.assign(view, { scene: 'parlour', hero: null, enemies: [], pour: false });
  if (view.art !== 'missions') setArt('missions', 700);
  await talk(P.kazCall());
  setArt('kaz', 900); await sleep(1100);
  await talk(P.kaz());
  S.metKaz = 1; setAlly('kaz', { weapon: 'thorn_bat' }); joinAlly(); S.chStep = 'kaz'; save(); drawHud();
  menu('', []);
  await popup({ kicker: 'Party', title: 'Kaz joined the party', body: 'Kaz, Apeiron exorcist, Sayu\'s older brother, and a man who can make a bandage go a very long way.' });
  kazBus(await blackIn(1800));
}
async function kazBus(dark) {
  gameLayout(); vnHide(); menu('', []);
  if (!allyIn()) joinAlly();
  clearStage('avenue', { art: null, focus: null });
  setArt('kazbus', 1); log('The bus downtown. Rain on the windows.', true);
  await sleep(600); blackOut(dark, 2600, false); await sleep(2000);
  await talk(P.kazBus());
  S.chStep = 'dealer'; save();
  menu('', []);
  const d = await blackIn(1100); await sleep(500); // a while later
  blackOut(d, 1300, false); await sleep(900);
  await talk(P.kazStop());
  toPurrsec(await blackIn(1800));
}
// in the dark: off the bus, the door, the stairs, a keyboard; then, slowly, her
async function toPurrsec(dark) {
  gameLayout(); vnHide(); menu('', []);
  if (!allyIn()) joinAlly();
  if (!dark || !stage.wrap.contains(dark)) dark = await blackIn(1); // a new stage: black again
  clearStage('parlour', { art: null, focus: null });
  setArt('purrsec', 1); focusArt(0.52, 0.42, 1.9); // under the black, close on her
  log('Downtown, next to the bus stop.', true);
  const spots = [[30, 40], [64, 30], [44, 62], [70, 66], [50, 46]];
  for (const [i, [kind, txt]] of P.purrIn().entries()) {
    const w = document.createElement('span'); w.className = 'onom ' + kind; w.textContent = txt;
    w.style.left = spots[i][0] + '%'; w.style.top = spots[i][1] + '%'; w.style.translate = '-50% -50%';
    dark.append(w); sfx(kind);
    await sleep(kind === 'keys' ? 1900 : 1400);
  }
  await sleep(900);
  dark.querySelectorAll('.onom').forEach((w) => w.remove());
  blackOut(dark, 4200, false); await sleep(2600);
  sfx('keys'); focusArt(0.5, 0.5, 1); await sleep(2400);
  view.focus = null;
  await talk(P.purrsec());
  setArt('purrshop', 900); await sleep(1100);
  if (!S.purr) { // Kaz's gift
    await talk(P.purrGift());
    menu('', []);
    S.inv.combat_gloves = (S.inv.combat_gloves || 0) + 1; equip('hero', 'hands', 'combat_gloves');
    if (S.allyId === 'kaz' && !S.eq.ally.hands) { S.inv.combat_gloves = (S.inv.combat_gloves || 0) + 1; equip('ally', 'hands', 'combat_gloves'); }
    S.purr = 1; sfx('up'); save();
    await popup({ kicker: 'A gift from Kaz', title: 'Combat gloves', body: `${statLine('combat_gloves')}. ${D.GEAR.combat_gloves.txt}`, foot: 'Put on. You can swap them from the ☰ menu.' });
  }
  S.purr = 1; save();
  await new Promise((res) => purrShop(res));
  menu('', []);
  setArt('purrsec', 900); await sleep(1100);
  await talk(P.purrBye());
  vnHide(); menu('', []);
  S.chStep = 'teran'; save();
  barBus(await blackIn(1800));
}
// ---- chapter 2, night: the bus, one last stop at Blanche's, the Drowned Rat, and the daemon by the jukebox.
// S.chStep: 'bar' = before the job, 'daemon' = the bar is down and she's waiting, 'daemon2' = her true form, 'after' = she's down (the end of the chapter, then chapter 3)
async function barBus(dark) {
  gameLayout(); vnHide(); menu('', []);
  if (!allyIn()) joinAlly();
  clearStage('bar', { art: null, focus: null, miasma: null });
  if (!dark || !stage.wrap.contains(dark)) dark = await blackIn(1);
  setArt('nightcity', 1); log('Night. Heavy rain.', true);
  await sleep(700); blackOut(dark, 3200, false); await sleep(2400);
  await talk(P.barBus());
  S.chStep = 'bar'; save();
  barPrep();
}
// before the job: Blanche's, or straight to the bar
function barPrep(msg) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  if (!allyIn()) joinAlly();
  clearStage('bar', { underArt: null, miasma: null });
  if (view.art !== 'nightcity') setArt('nightcity', 700);
  save();
  log(msg || `The night bus, heading east through the rain. Stillwater Lane is on the way.`, true);
  menu('Before the job', [
    { label: "Blanche's", help: 'One last stop: supplies, and free healing. 14 Stillwater Lane.', on: async () => {
      menu('', []); const d = await blackIn(1000);
      Object.assign(view, { scene: 'clinic' }); setArt('blanche', 1);
      log(pick([`Blanche looks up from a stack of files. "${esc(S.name)}! And Kaz! At this hour? Sit, sit. Who's hurt?"`, `"A job tonight? In this rain?" Blanche sighs, and reaches for the bandages anyway.`]), true);
      blackOut(d, 1200, false);
      blancheShop(async () => { menu('', []); const e = await blackIn(1000); barPrep(`Back on the night bus. Next stop: the Drowned Rat.`); blackOut(e, 1200, false); });
    } },
    { label: 'To the bar', sub: 'mission', help: 'The Drowned Rat, a dive bar on the east side. Once you walk in, there\'s no leaving until the job is done.', on: async () => { menu('', []); toBar(await blackIn(1600)); } },
  ]);
  quitOk = true;
}
// in: a crowded bar, nobody possessed. Then every head turns
async function toBar(dark) {
  vnHide(); menu('', []);
  S.hp = Math.max(S.hp, 1);
  Object.assign(view, { scene: 'bar', hero: null, enemies: [], miasma: null });
  setArt('bar', 1); log('The Drowned Rat, on the east side.', true);
  await sleep(600); blackOut(dark, 2200, false); await sleep(1800);
  await talk(P.barIn());
  menu('', []); await sleep(500);
  sfx('knock'); setArt('barmad', 500); await sleep(900);
  await talk(P.barTurn());
  await talk(P.barRules());
  barWave(0);
}
// three rounds of three, back to back. Losing puts you back at the start of that round
const BAR_WAVES = [['street_thug', 'gang_member', 'madman'], ['rioter', 'debt_collector', 'assassin'], ['informant', 'club_brawler', 'hitman']];
function barWave(k) {
  const snap = { hp: S.hp, sp: S.sp, ahp: S.ally.hp, asp: S.ally.sp, items: { ...S.items } };
  const go = () => battle(BAR_WAVES[k], { scene: 'bar', story: true, humane: true, hpMul: 1.3,
    onWin: async () => {
      if (k < BAR_WAVES.length - 1) { // a breath between rounds
        S.hp = Math.min(stat('maxHp'), S.hp + Math.round(stat('maxHp') * 0.2)); if (S.ally.hp > 0) S.ally.hp = Math.min(aStat('maxHp'), S.ally.hp + Math.round(aStat('maxHp') * 0.2)); else S.ally.hp = Math.round(aStat('maxHp') * 0.2);
        drawHud(); log(`You both catch your breath. <b>+20% HP.</b>`);
        await sleep(500); await talk(P.barWave(k)); return barWave(k + 1); }
      barAfter();
    },
    onLose: () => retryMenu(P.barFallen(), snap, go),
  });
  go();
}
// a checkpoint menu after losing: back to just before the fight (a little patched up), or the title screen
async function retryMenu(lines, snap, go) {
  menu('', []);
  await talk(lines);
  menu('You fell', [
    { label: 'Try again', help: 'Back to just before this fight (a little patched up), for another go.', on: () => {
      Object.assign(S, { hp: Math.max(snap.hp, Math.ceil(stat('maxHp') * 0.6)), sp: snap.sp, items: { ...snap.items } });
      S.ally.hp = Math.max(snap.ahp, Math.ceil(aStat('maxHp') * 0.6)); S.ally.sp = snap.asp; drawHud(); gameLayout(); go(); } },
    { label: 'Title screen', help: 'Your progress is saved from just before this fight.', on: () => { save(); title(); } },
  ]);
}
// the bar is down. Then, by the jukebox, the one who did it
async function barAfter() {
  vnHide(); menu('', []);
  Object.assign(view, { scene: 'bar', hero: null, enemies: [] });
  setArt(null, 900); await sleep(1000); // the two of them, visual-novel style, in the wrecked bar
  await talk(P.barWhat());
  menu('', []);
  fullHeal(); drawHud(); // a breather
  setArt('jukebox', 1400); await sleep(1600);
  await talk(P.mvdSpeech());
  S.chStep = 'daemon'; save();
  daemonFight();
}
// from a save: she's still by the jukebox
async function daemonHub(dark) {
  gameLayout(); vnHide(); menu('', []);
  if (!allyIn()) joinAlly();
  clearStage('bar', { art: null, focus: null, miasma: null });
  const two = S.chStep === 'daemon2';
  if (two && !S.oath && !S.oathPr) S.oathPr = oathOf();
  S.hp = stat('maxHp'); S.sp = stat('maxSp'); S.ally.hp = aStat('maxHp'); S.ally.sp = two ? 0 : aStat('maxSp'); drawHud();
  setArt(two ? 'truedaemon' : 'jukebox', 1); if (two) view.miasma = 'truedaemon';
  log(two ? 'The Drowned Rat. The lights are out, and something with four arms is waiting in the dark.' : 'The Drowned Rat, wrecked. By the jukebox, the woman is waiting.', true);
  if (dark) blackOut(dark, 1500, false);
  menu(two ? 'Her true form' : 'By the jukebox', [{ label: 'Face her', sub: 'boss', help: two ? 'The Mindless Violence Daemon, in her true form. Very strong.' : 'The Mindless Violence Daemon.', on: () => { menu('', []); two ? daemonTrueFight(S.mvSpent) : daemonFight(); } }]);
  quitOk = true;
}
// phase one: Kaz's Void Burst takes three quarters of her; at a quarter left, she drops the act
function daemonFight() {
  view.miasma = null;
  const snap = { hp: S.hp, sp: S.sp, ahp: S.ally.hp, asp: S.ally.sp, items: { ...S.items } };
  const go = () => battle(['mv_daemon'], { scene: 'bar', story: true, boss: true, bossSub: 'Boss · The Drowned Rat', floor: true, voidPct: 0.75, breakAt: 0.25,
    tips: { 1: P.mvdTips() },
    breakTalk: (st) => P.mvdHurt(st.spent),
    onBreak: (st) => daemonTrue(st.spent),
    onWin: () => daemonTrue(true), // (never: she can't go down before the break)
    onLose: () => retryMenu(P.mvdFallen(), snap, go),
  });
  go();
}
// a dark screen, then slowly, what she really is
async function daemonTrue(spent) {
  vnHide(); menu('', []);
  const d = await blackIn(1600);
  S.chStep = 'daemon2'; S.mvSpent = spent ? 1 : 0; metFoe('mv_daemon').won += 1;
  if (!S.oath && !S.oathPr) S.oathPr = oathOf(); // his strongest attribute, right now, picks the angel
  S.hp = Math.max(S.hp, stat('maxHp')); S.ally.hp = Math.max(S.ally.hp, aStat('maxHp')); S.sp = stat('maxSp'); drawHud(); save(); // a moment, in the dark
  Object.assign(view, { scene: 'bar', hero: null, enemies: [], hold: false });
  view.miasma = 'truedaemon'; setArt('truedaemon', 1);
  log('The Drowned Rat. The lights go out.', true);
  await sleep(1200); blackOut(d, 4000, false); await sleep(3600);
  await talk(P.mvdTrue(spent));
  daemonTrueFight(spent);
}
// phase two: she's very strong, and Kaz can't really fight anymore
function daemonTrueFight() {
  const snap = { hp: S.hp, sp: S.sp, ahp: S.ally.hp, asp: S.ally.sp, items: { ...S.items } };
  const numb = S.oath ? {} : P.mvdNumb();
  const go = () => { view.miasma = null; view.fightMiasma = !S.oath; battle(['mv_true'], { after: shaken(numb), scene: 'bar', story: true, boss: true, bossSub: 'Boss · Her true form', allySpent: true,
    oath: !S.oath, floor: !S.oath, protect: !S.oath, foePr: S.oath ? D.BEATS[S.oath][0] : null,
    onWin: barEnd,
    onLose: () => retryMenu(P.mvdFallen(), snap, go),
  }); };
  go();
}
// she comes apart; the bar wakes up
async function barEnd() {
  vnHide(); menu('', []);
  S.chStep = 'after'; S.mvSpent = 0; save();
  await sleep(700);
  chapter2End();
}
// the end of chapter 2: on the floor of the Drowned Rat with Kaz, eyes closing; then waking up at
// Blanche's, an exorcist now, and told to rest. S.chStep 'after' plays it (from the top)
async function chapter2End(under) {
  gameLayout(); vnHide(); menu('', []);
  const pr = S.oath || S.oathPr || 'kratos';
  if (!S.ally) joinAlly();
  S.hp = Math.max(1, Math.min(S.hp, Math.ceil(stat('maxHp') * 0.1))); S.ally.hp = Math.max(1, Math.min(S.ally.hp, Math.ceil(aStat('maxHp') * 0.15))); drawHud();
  clearStage('bar', { miasma: null, fightMiasma: false });
  setArt('aftermath', under ? 1 : 1600); log('The Drowned Rat. It\'s over.', true);
  if (under) blackOut(under, 1500, false);
  await sleep(under ? 1500 : 1700);
  await talk(P.mvdEnd()); vnHide(); menu('', []);
  const lids = await eyesShut(5200, 0.18); // almost shut: he can still just see the bar
  await talk(P.barQuiet()); vnHide(); menu('', []);
  view.hush = true; // no music, nothing
  await eyesShut(2600, 0, lids);
  await sleep(3200);
  setArt('recovery', 1); log('Blanche\'s, 14 Stillwater Lane. Some time later.', true);
  view.hush = false; fullHeal(); drawHud();
  await eyesOpen(lids, 4200);
  await talk(P.wakeUp(pr)); vnHide(); menu('', []);
  const dark = await eyesShut(4200, 0);
  await talk(P.sleepOn(pr)); vnHide(); menu('', []);
  const card = await titleCard('Chapter 2 · Bound by an Oath', 'End', { fadeIn: 1, hold: 3000, keep: true });
  eyesGone(dark);
  S.ch = 3; S.chStep = null; save();
  await sleep(1400);
  chapter3(card);
}
// ---- the oath. Which principle answers him: the attribute he has grown most on his own
// (his job's bonus and the points he put in; not the levels' even growth, gear or weapons).
// Ties go to his job's attribute, then the usual order
const START_BASE = { str: 7, def: 4, agi: 6, vit: 2, ins: 2, wil: 2 }, AUTO_GROW = ['str', 'def', 'agi'];
const pureAttr = (k) => (S.base[k] || 0) - START_BASE[k] - (AUTO_GROW.includes(k) ? S.lvl - 1 : 0);
function oathOf() {
  const job = S.job && D.JOBS[S.job] && D.JOBS[S.job].attr, order = D.ATTRS.map((a) => a[0]);
  const keys = job ? [job, ...order.filter((k) => k !== job)] : order;
  const best = keys.reduce((b, k) => (pureAttr(k) > pureAttr(b) ? k : b), keys[0]);
  return D.ATTRS.find((a) => a[0] === best)[2];
}
// the angel who answers for each principle (art: assets/angels, cut by tools/build_angels.py)
const ANGELS = { kratos: ['menadel', 'Menadel'], metanoia: ['aniel', 'Aniel'], gnosis: ['haamiah', 'Haamiah'], harmonia: ['rehael', 'Rehael'], genesis: ['ieiazel', 'Ieiazel'], apeiron: ['hahahel', 'Hahahel'] };
const angelName = (pr) => (view.angelNamed ? ANGELS[pr][1] : '???');
let angelIm = null, angelFace = null, angelSign = null;
// mid-fight: he steps in front of Kaz, the world stops, and an angel answers
async function oathScene() {
  const pr = S.oathPr || (S.oathPr = oathOf()), dpr = D.BEATS[pr][0], P1 = D.PRINCIPLES[pr].name;
  menu('', []); B.turn = null; drawHud();
  await talk(P.oathDire()); vnHide(); menu('', []);
  [angelIm, angelFace, angelSign] = await Promise.all([`assets/angels/${ANGELS[pr][0]}.png`, `assets/angels/${ANGELS[pr][0]}_face.png`, `assets/principles/${pr}.png`].map(A.get));
  view.angelNamed = 0;
  if (!A.img.art_oath) { const c = document.createElement('canvas'); c.width = 16; c.height = 9; A.img.art_oath = c; }
  stage.ov.style.visibility = 'hidden'; const lg = $('.log'); if (lg) lg.style.visibility = 'hidden';
  view.oathPr = pr; sfx('crit'); setArt('oath', 2200); await sleep(2600);
  await talk(P.angel(pr));
  await choose('The oath', ['Swear it']);
  await talk(P.angelVow(pr));
  S.oath = pr; S.hp = stat('maxHp'); S.sp = stat('maxSp'); sfx('up'); glow(1600); drawHud(); save();
  const at = D.ATTRS.find((a) => a[2] === pr), sk = D.OATH_SKILLS[pr];
  menu('', []);
  await popup({ kicker: 'Oath sworn', title: `${P1}`,
    html: `Your strongest attribute, ${at[1]}, called ${ANGELS[pr][1]}, an angel of ${P1}. <b>+${D.OATH_BONUS} ${at[1]}</b> for good, and you're back on your feet: full HP and SP.<br><br><b>Oath Skills</b> (beside the moves you've picked up levelling, which open now too)<br>${sk.map((k) => `<b>${esc(k.name)}</b> (${k.sp} SP): ${esc(k.txt)}`).join('<br>')}` });
  setArt(null, 1200); view.fightMiasma = false; await sleep(1300);
  stage.ov.style.visibility = ''; if (lg) lg.style.visibility = '';
  B.foes.forEach((f) => { if (f.boss) { f.pr = dpr; f.hidePr = false; f.tag._h = null; } });
  Object.assign(B.opt, { floor: false, protect: false, foePr: dpr });
  drawHud();
  await talk(P.oathAfter(pr, dpr)); vnHide();
}
// the angel's scene: no picture yet, so it's painted here. A sky in the principle's colour,
// turning rays, a winged figure of light, and the principle's sign behind him
const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function drawOath(x, W, H, dt) {
  const pr = view.oathPr || 'kratos', [r, g, b] = rgbOf(D.PRINCIPLES[pr].color), t = clock();
  const cx = W / 2, cy = H * 0.44, sh = (k) => `${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)}`;
  x.save();
  let gr = x.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, `rgb(${sh(0.12)})`); gr.addColorStop(0.62, `rgb(${sh(0.5)})`); gr.addColorStop(0.66, `rgb(${sh(0.75)})`); gr.addColorStop(1, `rgb(${sh(0.18)})`);
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'lighter';
  // rays
  x.save(); x.translate(cx, cy); x.rotate(t / 14000);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2, w = 0.07;
    x.fillStyle = `rgba(${sh(1)},${i % 2 ? 0.07 : 0.13})`;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - w) * W, Math.sin(a - w) * W); x.lineTo(Math.cos(a + w) * W, Math.sin(a + w) * W); x.closePath(); x.fill();
  }
  x.restore();
  // the light behind him
  gr = x.createRadialGradient(cx, cy, 0, cx, cy, H * 0.75);
  gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.18, `rgba(${sh(1)},0.55)`); gr.addColorStop(1, `rgba(${sh(1)},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  // the sign, huge and faint
  if (angelSign && angelSign.width) {
    const s2 = H * 0.86 * (1 + 0.02 * Math.sin(t / 900));
    x.globalAlpha = 0.2 + 0.06 * Math.sin(t / 1300); x.imageSmoothingEnabled = true;
    x.drawImage(angelSign, cx - s2 / 2, cy - s2 / 2, s2, s2); x.globalAlpha = 1;
  }
  // the angel: too bright to really see. Fades up out of the light, drifting a little
  if (angelIm && angelIm.width) {
    const k = clamp((dt - 600) / 1800, 0, 1), fh = H * 1.02, fw = fh * angelIm.width / angelIm.height;
    const ax = cx - fw / 2, ay = H * 0.02 + Math.sin(t / 1400) * H * 0.012;
    x.imageSmoothingEnabled = true; x.globalCompositeOperation = 'source-over';
    x.globalAlpha = k; x.drawImage(angelIm, ax, ay, fw, fh);
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = k * (0.45 + 0.12 * Math.sin(t / 800)); x.drawImage(angelIm, ax, ay, fw, fh);
    x.globalAlpha = 1;
  }
  // motes drifting up
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const k = ((t / 9000 + i * 0.6180339) % 1), px = ((i * 0.3819 + Math.sin(t / 3000 + i) * 0.02) % 1) * W, py = H * (1.05 - k * 1.1);
    x.fillStyle = `rgba(255,255,255,${0.5 * Math.sin(k * Math.PI)})`; x.beginPath(); x.arc(px, py, 1 + (i % 3), 0, 7); x.fill();
  }
  // the world stopping: a white flash fading
  if (dt < 1600) { x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgba(255,255,255,${1 - dt / 1600})`; x.fillRect(0, 0, W, H); }
  x.restore();
}
// Purrsec's store: principle weapons and gear. Two tabs (weapons, gear), each split again (weapons by damage
// type, gear by slot); every row says how it compares with what you have on. The list sits on the left
const PURR_GEAR = ['balaclava', 'track_jacket', 'cargo', 'skate_shoes', 'knee_pads'];
// and once you're sworn (chapter 3 on): the heavy stuff, and her own warded set
const PURR_GEAR3 = ['warded_hood', 'warded_coat', 'warded_trousers', 'warded_gloves', 'warded_boots', 'riot_helmet', 'stab_vest', 'armoured_trousers', 'tactical_gloves', 'steel_toes'];
const purrTab = { top: 'weapon', weapon: 'blunt', gear: 'head' }; // the tabs you had open last time
function purrShop(done) {
  if (view.art !== 'purrshop') setArt('purrshop', 700);
  vnHide();
  // the best (rev) once the Infant Revenant is down, new stock first in every tab
  const late = S.ch >= 3, rev = newStock();
  const weapons = Object.keys(D.WEAPONS).filter((k) => D.WEAPONS[k].dealer && (D.WEAPONS[k].rev ? rev : late || !D.WEAPONS[k].late));
  const gear = PURR_GEAR.concat(late ? PURR_GEAR3 : [], rev ? Object.keys(D.GEAR).filter((k) => D.GEAR[k].rev) : []);
  const priceOf = (k) => (D.WEAPONS[k] ? D.WEAPONS[k].dealer : D.GEAR[k].price);
  const row = (k) => {
    const price = priceAt('purrsec', priceOf(k)), it = itemOf(k), slot = slotOf(k);
    const have = (S.inv[k] || 0) + ['hero', ...MATES].filter((w) => S.eq[w] && Object.values(S.eq[w]).includes(k)).length;
    const head = D.WEAPONS[k] ? `${prName(it.pr)} weapon. ` : `${D.SLOTS.find(([sl]) => sl === slot)[1]}. `;
    const mates = slot === 'weapon' ? [] : matesIn().filter((w) => !boundOf(w, slot)).map((w) => `${AL(w).name}: ${cmpTip(w, k)}`);
    return { label: (it.rev ? '★ ' : '') + it.name, sub: `$${price} · ${cmpTip('hero', k)}${have ? ' · have' : ''}`, icon: iconOf(k), disabled: S.cash < price, brief: `${statLine(k)}.`,
      help: `${it.rev ? 'New stock. ' : ''}${head}${statLine(k)}. ${it.txt} ${cmpLine('hero', k)}${mates.length ? ` (${mates.join(', ')})` : ''}`,
      on: async () => {
        S.cash -= price; S.inv[k] = (S.inv[k] || 0) + 1; sfx('up'); drawHud(); save();
        log(`Bought: <b>${esc(it.name)}</b>. $${S.cash} left.`);
        const cur = S.eq.hero[slot];
        menu('', []);
        const on = await popup({ kicker: 'Bought', title: it.name, body: `${statLine(k)}. ${cmpLine('hero', k)}`,
          buttons: [{ label: 'Put it on', primary: true, value: true }, { label: 'Keep it in the bag', value: false }] });
        if (on) { equip('hero', slot, k); log(`You put on the <b>${esc(it.name)}</b>${cur ? ` (the ${esc(itemOf(cur).name)} goes in the bag)` : ''}.`); }
        purrShop(done);
      } };
  };
  // what you'd rather have cash for: anything in the bag with a price (gifts and keepsakes have none)
  const worth = (k) => Math.round((priceOf(k) || (D.WEAPONS[k] || {}).price || 0) * 0.4), bag2 = Object.keys(S.inv).filter((k) => S.inv[k] > 0 && itemOf(k) && worth(k) > 0);
  const sellRow = (k) => ({ label: itemOf(k).name, sub: `+$${worth(k)}${S.inv[k] > 1 ? ` · have ${S.inv[k]}` : ''}`, icon: iconOf(k), brief: `${statLine(k)}.`, help: `${statLine(k)}. ${itemOf(k).txt} Purrsec gives you $${worth(k)} for it.`,
    on: () => { S.inv[k]--; S.cash += worth(k); sfx('up'); drawHud(); save(); log(`Sold: <b>${esc(itemOf(k).name)}</b>, for $${worth(k)}. ${pick(['"I know a guy," Purrsec says.', '"Don\'t ask where it goes."', '"This? Fine. You\'re lucky I\'m bored."', 'She drops it in a box marked JUNK, then moves the box somewhere safe.'])} $${S.cash} in your pocket.`); purrShop(done); } });
  const top = purrTab.top, sub = purrTab[top], selling = top === 'sell';
  const subs = top === 'weapon' ? [['blunt', 'Blunt'], ['slash', 'Slash'], ['pierce', 'Pierce']] : D.SLOTS.filter(([sl]) => sl !== 'weapon');
  const inTab = (k) => (selling ? false : top === 'weapon' ? D.WEAPONS[k] && D.WEAPONS[k].hits.some((h) => h[0] === sub) : D.GEAR[k] && D.GEAR[k].slot === sub);
  const shown = (top === 'weapon' ? weapons : gear).filter(inTab).sort((x, y) => (itemOf(y).rev ? 1 : 0) - (itemOf(x).rev ? 1 : 0) || priceOf(x) - priceOf(y));
  const count = (s) => (top === 'weapon' ? weapons.filter((k) => D.WEAPONS[k].hits.some((h) => h[0] === s)) : gear.filter((k) => D.GEAR[k].slot === s)).length;
  const go = (f) => () => { f(); purrShop(done); };
  const list = [
    { label: 'Weapons', tab: 1, sel: top === 'weapon', help: 'Principle weapons: consecrated, and each one lifts its principle\'s attribute.', on: go(() => (purrTab.top = 'weapon')) },
    { label: 'Gear', tab: 1, sel: top === 'gear', help: 'Clothes and armour, by where they go.', on: go(() => (purrTab.top = 'gear')) },
    { label: 'Sell', sub: String(bag2.length), tab: 1, sel: selling, help: 'What\'s in your bag and not on anybody. She pays less than half, and she\'s not sorry.', on: go(() => (purrTab.top = 'sell')) },
    ...(selling ? [] : subs).map(([s2, n]) => ({ label: n, sub: String(count(s2)), tab: 2, sel: sub === s2, help: top === 'weapon' ? `${n} weapons (some do two kinds of damage, and show under both).` : `${n}: what she has for it.`, on: go(() => (purrTab[top] = s2)) })),
    ...(selling ? (bag2.length ? bag2.sort((x, y) => worth(y) - worth(x)).map(sellRow) : [{ label: 'Nothing to sell', disabled: true, help: 'Only what\'s in your bag: to sell something you\'re wearing, take it off first. Gifts and keepsakes aren\'t for sale.' }]) : shown.length ? shown.map(row) : [{ label: 'Nothing here yet', disabled: true, help: 'Purrsec has nothing for this. Come back later in the story.' }]),
    { label: 'Done', back: true, help: 'Leave the store.', on: done },
  ];
  menu(`Purrsec's · $${S.cash}`, list);
  $('.menu').classList.add('list', 'left');
}
// between missions: Raincourt, Lantern Row and Blanche's
function townHub(msg) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  S.ms = S.ms || { done: [], cur: null };
  clearStage('avenue', { underArt: null, pour: true });
  if (view.art !== 'cityday') setArt('cityday', 700);
  save();
  const cur = S.ms.cur, m = cur && msOf(cur.id);
  log(msg || pick([`Raincourt. The rain hasn't stopped all week.`, `Raincourt. Umbrellas, buses, and the river running high under the bridges.`]), true);
  log(m ? `<b>Mission:</b> ${esc(m.name)}. <u>${cur.n}/${m.goal}</u>` : `<b>No mission.</b> Mr. Grenkov might have something for you.`);
  menu('Raincourt', [
    m ? { label: 'Head out', sub: `${cur.n}/${m.goal}`, help: `${m.name}: ${m.where}. Once you're there, no leaving until the job is done.`, on: goJob } : null,
    { label: 'Mr. Grenkov', help: 'Missions, at 9 Lantern Row. No phone, so the only way to find out what jobs he has is to go and ask.', on: visitGrenkov },
    { label: "Blanche's", help: 'Supplies, and free healing. 14 Stillwater Lane.', on: visitBlanche },
    S.purr ? { label: "Purrsec's", help: 'Principle weapons and gear, downtown, next to the bus stop.', on: visitPurrsec } : null,
  ].filter(Boolean));
  quitOk = true;
}
async function visitGrenkov() {
  menu('', []);
  const d = await blackIn(1000);
  Object.assign(view, { scene: 'parlour', pour: false }); setArt('missions', 1);
  log(pick([`Grenkov doesn't look up from his book. "Apprentice. Here for work?"`, `The green door opens before you knock. "Apprentice. Come in, before the rain does."`, `Grenkov waves his cup at you. "Sit. Let's see what I have."`]), true);
  blackOut(d, 1200, false);
  board(() => leaveGrenkov());
}
async function visitBlanche() {
  menu('', []);
  const d = await blackIn(1000);
  Object.assign(view, { scene: 'clinic', pour: false }); setArt('blanche', 1);
  log(pick([`Blanche looks up from a stack of files. "${esc(S.name)}! Come in, come in. Sit. Are you hurt? Show me."`, `The office smells of coffee and antiseptic. "There's my favourite apprentice," Blanche says.`, `"Sweetheart! You look tired. Are you eating?"`]), true);
  blackOut(d, 1200, false);
  blancheShop(async () => { menu('', []); const e = await blackIn(1000); townHub(); blackOut(e, 1200, false); });
}
async function visitPurrsec() {
  menu('', []);
  const d = await blackIn(1000);
  Object.assign(view, { scene: 'parlour', pour: false }); setArt('purrshop', 1);
  log(pick([`Purrsec doesn't look up. "You again. Browse."`, `The keyboard clatter stops for exactly one second. "Hi. Don't drip on anything."`, `"Hirano's friend. Fine. Be quick."`]), true);
  blackOut(d, 1200, false);
  purrShop(async () => { menu('', []); const e = await blackIn(1000); townHub(); blackOut(e, 1200, false); });
}
// on the job: explore until enough of them are laid to rest
async function goJob() {
  menu('', []);
  const d = await blackIn(1400);
  S.ms.cur.at = 1; save();
  jobHub(msOf(S.ms.cur.id).arrive); blackOut(d, 1600, false);
}
function jobHub(msg) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  const cur = S.ms.cur, m = msOf(cur.id);
  clearStage(m.place, { underArt: null });
  const art = PLACE_ART[m.place]; if (view.art !== art) setArt(art, 700);
  save();
  log(msg || pick(m.idle), true);
  log(`<b>Mission:</b> ${esc(m.name)}. <u>${cur.n}/${m.goal} laid to rest</u>`);
  menu(m.where, [{ label: 'Explore', sub: `${cur.n}/${m.goal}`, help: 'Search the place. Eidolons, mostly. Sometimes something useful.', on: jobExplore }]);
  quitOk = true;
}
async function jobExplore() {
  menu('', []);
  const cur = S.ms.cur, m = msOf(cur.id);
  if (Math.random() < 0.25) { // nothing to fight: something useful, or just the cold
    const finds = [
      [`Tucked behind a drainpipe: a small glass bottle with a cross scratched into the cap. Somebody's been here before you.`, () => (S.items.holy_water = (S.items.holy_water || 0) + 1), 'Holy water'],
      [`A first-aid box, forgotten and still sealed.`, () => (S.items.bandage = (S.items.bandage || 0) + 1), 'Bandage'],
      [`A soggy envelope in a puddle, with a few notes still in it. Nobody's coming back for it.`, () => { S.cash += rnd(5, 12); }, ''],
      [`A cold draught from nowhere. Nothing there. You stare into the dark a little longer anyway.`, () => {}, ''],
    ];
    const [t, give, what] = pick(finds); give(); if (what) sfx('up');
    return jobHub(t + (what ? ` <b>Found: ${what}.</b>` : ''));
  }
  const n = Math.min(m.goal - cur.n, pick(m.sizes));
  log(pick(m.cold));
  await sleep(700);
  battle(Array.from({ length: n }, () => pick(m.foes)), { tier: 1, scene: m.place, again: true, scale: true,
    onWin: () => {
      cur.n = Math.min(m.goal, cur.n + n); save();
      if (cur.n >= m.goal) return jobDone(m);
      jobHub(`${n > 1 ? 'They fade' : 'It fades'} into cold smoke. <b>${cur.n}/${m.goal}</b> laid to rest.`);
    },
    onLose: () => { S.hp = Math.ceil(stat('maxHp') / 2); S.sp = stat('maxSp'); cur.at = 0; save(); townHub(`<em>You come to on a bench, soaked through, with no idea how you got there. The job is still waiting.</em>`); },
    onFlee: () => jobHub(`You back off and catch your breath. The cold doesn't follow. Not yet.`),
  });
}
async function jobDone(m) {
  S.ms.done.push(m.id); S.ms.cur = null; S.cash += m.reward; sfx('up'); save();
  await popup({ kicker: 'Mission complete', title: m.name, body: `The place is quiet again. Mr. Grenkov's reward: $${m.reward}.`, foot: `$${S.cash} in your pocket. He might have something new for you.` });
  const d = await blackIn(1400);
  townHub(`Back in the city. <b>+$${m.reward}</b> from Mr. Grenkov.`); blackOut(d, 1600, false);
}
// back in the cellar (from a save): the Bloated Mass is waiting
function cellarHub() {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  if (!allyIn()) joinAlly();
  clearStage('cellar');
  setArt('cellar_dark', 700); save();
  log(`The cellar under the backyard. Blood on the floor, and in the corner, something that breathes.`, true);
  menu('The cellar', [{ label: 'Face it', sub: 'boss', help: 'The Bloated Mass, and the children by its side.', on: () => { menu('', []); setArt('shed', 800); massFight(); } }]);
  quitOk = true;
}
