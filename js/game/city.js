// Downtown Exorcist · js/game/city.js
// Chapter 3 on: free days in Raincourt. The city map and the time of day, Mr. Grenkov's random
// missions, Blanche's and Purrsec's, time off with a colleague, and going home to sleep.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ the day
// S.day: { n (day number), t (0 morning, 1 afternoon, 2 night), home (just woke up, still in),
//   mate: { who, spot, done } | null (the colleague who's free today), offers: [missions at Grenkov's] }
// S.task: the mission you've taken ({ pl, name, txt, goal, n, reward, xp, heavy, spot, at }), or null.
// S.aff: affection with each colleague (+1 for each time spent together). S.hang: the last scene had with each.
// What things cost: Grenkov's board nothing (but he's asleep at night); Blanche's, Purrsec's, time with
// a colleague or a rest at home one period; a mission two (started at night: the night and the next morning).
// Three periods and the day is over: home, to sleep, and the next day starts.
// Grenkov gives you seven days after the oath; on the eighth, your training starts
const TRAIN_DAY = 8;
const trainLeft = () => TRAIN_DAY - ((S.day && S.day.n) || 1);
const trainReady = () => trainLeft() <= 0;
const trainWhen = () => (trainReady() ? 'Training: today' : trainLeft() === 1 ? 'Training: tomorrow' : `Training in ${trainLeft()} days`);
const PERIODS = [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['night', 'Night']];
const MATES3 = ['kaz', 'isabella', 'grenkov', 'blanche', 'purrsec'];
const MATE_NAME = { kaz: 'Kaz', isabella: 'Isabella', grenkov: 'Mr. Grenkov', blanche: 'Blanche', purrsec: 'Purrsec' };
const MATE_HIM = { kaz: 'him', isabella: 'her', grenkov: 'him', blanche: 'her', purrsec: 'her' };
// the four places that never move (x, y: share of the map's width and height)
const MAP_FIXED = { home: [0.343, 0.744], blanche: [0.197, 0.426], purrsec: [0.859, 0.347], grenkov: [0.618, 0.496] };
// where colleagues and missions turn up: [x, y, name, picture by day, picture by night]
const MAP_SPOTS = [
  [0.49, 0.17, 'the palace gardens', 'cityday', 'nightcity'],
  [0.11, 0.37, 'the old mansion on the west side', 'lantern', 'street'],
  [0.27, 0.60, 'the west bridge', 'cityday', 'nightcity'],
  [0.49, 0.71, 'the fountain in the park', 'cityday', 'nightcity'],
  [0.64, 0.83, 'the docks', 'cityday', 'street'],
  [0.84, 0.85, 'the old factories', 'lantern', 'street'],
  [0.80, 0.64, 'the east bank', 'cityday', 'nightcity'],
  [0.74, 0.14, 'the financial district', 'avenue', 'avenue'],
  [0.20, 0.79, 'Central Station', 'avenue', 'street'],
  [0.08, 0.13, 'the lake up north', 'cityday', 'nightcity'],
  [0.45, 0.36, 'Old Town', 'lantern', 'street'],
  [0.93, 0.56, 'the far end of the river', 'cityday', 'nightcity'],
];
const shuffled = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const periodName = (t = S.day.t) => PERIODS[t][0];
function newDay(n, t = 0) {
  const last = S.day && S.day.mate && S.day.mate.who;
  const spots = shuffled(MAP_SPOTS.map((_, i) => i).filter((i) => !(S.task && S.task.spot === i)));
  const who = Math.random() < 0.7 ? pick(MATES3.filter((w) => w !== last)) : null;
  return { n, t, home: 0, mate: who ? { who, spot: spots[0], done: 0 } : null, offers: spots.slice(1, 4).map(makeJob) };
}
// spend k periods of the day, then back to the map (or, once the night's gone, home to sleep)
async function spend(k, msg) {
  menu('', []);
  S.day.t += k; save();
  if (S.day.t >= 3) return endDay();
  const d = await blackIn(1000);
  cityMap(msg); blackOut(d, 1200, false);
}

// ------------------------------------------------------------------ Grenkov's missions (random, from places you know)
// scene: the stage and fight backdrop; art: the picture there; big: a heavier spirit for the harder jobs
const JOB_PLACES = {
  site: { scene: 'site', art: 'site', where: 'The Chainer Street site', foes: ['restless_worker'],
    names: ['Strays on Chainer Street', 'The night shift at Chainer Street'],
    txt: ['Workers who never clocked out, back on the scaffolds again.', 'The new crew won\'t work past four. They say someone keeps handing them tools.'],
    arrive: MISSIONS[0].arrive, idle: MISSIONS[0].idle, cold: MISSIONS[0].cold },
  alley: { scene: 'alley', art: 'street', where: 'The back alleys', foes: ['restless_worker', 'child_spirit'],
    names: ['The laundromat alley', 'Cold hands, back streets'],
    txt: ['The night shift at the laundromat is feeling cold hands again.', 'A newsagent keeps finding small wet footprints behind his shop.'],
    arrive: MISSIONS[1].arrive, idle: MISSIONS[1].idle, cold: MISSIONS[1].cold },
  house: { scene: 'house', art: 'hinside', where: 'The house on Hollin Road', foes: ['child_spirit'], big: 'wailing_woman',
    names: ['Hollin Road, again', 'Lights on Hollin Road'],
    txt: ['The house on Hollin Road is supposed to be quiet now. The neighbours say it isn\'t.', 'Somebody saw a light upstairs at Hollin Road. The house has no power.'],
    arrive: `The house on Hollin Road. Tape across the door, dust on the stairs. The quiet here has a shape to it.`,
    idle: [`Hollin Road. Peeling wallpaper, and a draught from a room with no windows.`, `Upstairs, a door opens by itself, very slowly, and stays open.`],
    cold: [`A child's laugh, from the next room. Then from this one.`, `Your breath smokes. Someone small is standing at the top of the stairs.`, `The floorboards creak in a line towards you.`] },
  yard: { scene: 'yard', art: 'yard', where: 'The backyard on Hollin Road', foes: ['child_spirit', 'restless_worker'], big: 'hanged_man',
    names: ['The swing set', 'Something in the backyard'],
    txt: ['The swing in the Hollin Road yard moves when there\'s no wind.', 'Dogs won\'t go near the backyard on Hollin Road. Grenkov would like to know why.'],
    arrive: `The backyard on Hollin Road. Long grass, a rusted swing, and the cellar hatch, nailed shut.`,
    idle: [`The yard. Rain on the long grass, and the swing creaking all on its own.`, `The cellar hatch is still nailed shut. You check twice anyway.`],
    cold: [`The swing stops dead in the middle of its arc.`, `Something stands up in the long grass where nothing was.`, `The tree at the end of the yard creaks under a weight it isn't carrying.`] },
  bar: { scene: 'bar', art: 'barbg', where: 'The Drowned Rat', foes: ['restless_worker', 'child_spirit'],
    names: ['Last orders at the Drowned Rat', 'Leftovers at the Drowned Rat'],
    txt: ['The daemon is gone, but the Drowned Rat still has company after closing.', 'The landlord of the Drowned Rat hears glasses moving when the bar is empty.'],
    arrive: `The Drowned Rat, after closing. Chairs on the tables, the jukebox dark. It still smells of that night.`,
    idle: [`The Drowned Rat. A glass slides an inch along the bar, and stops.`, `The jukebox clicks on by itself, plays half a song, and dies.`],
    cold: [`Someone is sitting on the stool where she sat. Then they turn around.`, `The cold rolls out from behind the bar, and something comes with it.`, `In the mirror behind the bottles, there are more people than in the room.`] },
};
const jobLv = () => Math.max(0, S.lvl - 7); // how much harder (and better paid) than at the start of chapter 3
function makeJob(spot) {
  const pl = pick(Object.keys(JOB_PLACES)), P0 = JOB_PLACES[pl], heavy = !!P0.big && S.lvl >= 8 && Math.random() < 0.4;
  const goal = heavy ? rnd(2, 3) : rnd(3, 5);
  return { pl, spot, heavy, goal, n: 0, at: 0,
    name: heavy ? `Something heavier: ${P0.where.replace(/^The /, 'the ')}` : pick(P0.names),
    txt: heavy ? `${pick(P0.txt)} And something bigger than an eidolon, Grenkov thinks.` : pick(P0.txt),
    reward: Math.round(((heavy ? 70 : 40) + goal * 8) * (1 + 0.15 * jobLv())),
    xp: Math.round(((heavy ? 160 : 100) + goal * 12) * (1 + 0.25 * jobLv())) };
}
const jobCost = (t = S.day.t) => (t === 0 ? 'the morning and the afternoon' : t === 1 ? 'the rest of the day' : 'the night, and the next morning');
async function visitGren3() {
  menu('', []);
  const d = await blackIn(1000); mapOff();
  clearStage('parlour', { art: null }); setArt('missions', 1);
  log(pick([`Grenkov doesn't look up from his book. "Neophyte. Here for work?"`, `The green door opens before you knock. "Neophyte. Come in, before the rain does."`, `Grenkov waves his cup at you. "Sit. Let us see what I have."`]), true);
  blackOut(d, 1200, false);
  if (!S.seen.gren3) { await sleep(900); setArt(null, 900); await talk(P.grenOath()); vnHide(); S.seen.gren3 = 1; save(); }
  board3();
}
function board3() {
  vnHide();
  if (view.art !== 'missions') setArt('missions', 700);
  const list = S.day.offers.map((j) => ({ label: j.name, sub: `$${j.reward}`, disabled: !!S.task,
    help: `${JOB_PLACES[j.pl].where}. ${j.txt} Reward: $${j.reward} and ${j.xp} XP. Doing it takes two periods of the day.${S.task ? ' (One at a time: finish the one you have first.)' : ''}`,
    on: () => take3(j) }));
  if (!list.length) list.push({ label: 'Nothing left today', disabled: true, help: 'Come back tomorrow: he\'ll have new ones.' });
  if (S.task) list.unshift({ label: S.task.name, sub: 'yours', disabled: true, help: `${JOB_PLACES[S.task.pl].where}. ${S.task.txt} It's on your map.` });
  list.push({ label: 'Exorcist training', sub: trainReady() ? 'ready' : trainLeft() === 1 ? 'tomorrow' : `in ${trainLeft()} days`, disabled: !trainReady(),
    help: trainReady() ? 'Mr. Grenkov is ready to start your training as an exorcist.' : `Mr. Grenkov starts your training on day ${TRAIN_DAY}. Today is day ${S.day.n}: rest, practise, take missions.`, on: training });
  list.push({ label: 'Leave', back: true, help: 'Back out into the city. Seeing Grenkov takes no time at all.', on: async () => { menu('', []); const e = await blackIn(1000); cityMap(); blackOut(e, 1200, false); } });
  menu(`Missions · $${S.cash}`, list);
  $('.menu').classList.add('list', 'left');
  quitOk = true;
}
async function take3(j) {
  menu('', []);
  S.task = j; S.day.offers = S.day.offers.filter((o) => o !== j); sfx('up'); save();
  await popup({ kicker: 'Mission taken', title: j.name, body: j.txt, foot: `${JOB_PLACES[j.pl].where}: it's on your map. Reward: $${j.reward}.` });
  board3();
}
async function training() {
  menu('', []);
  await popup({ kicker: 'Main story', title: 'Exorcist training', body: 'Mr. Grenkov is ready to train you properly. This is where Chapter 3 goes on, and it\'s coming soon. Until then, the city is yours.' });
  board3();
}
// on the job: no leaving until it's done (or you are)
async function goJob3() {
  menu('', []);
  const d = await blackIn(1400); mapOff();
  S.task.at = 1; save();
  jobHub3(JOB_PLACES[S.task.pl].arrive); blackOut(d, 1600, false);
}
function jobHub3(msg) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  const j = S.task, P0 = JOB_PLACES[j.pl];
  clearStage(P0.scene, { underArt: null });
  if (view.art !== P0.art) setArt(P0.art, 700);
  save();
  log(msg || pick(P0.idle), true);
  log(`<b>Mission:</b> ${esc(j.name)}. <u>${j.n}/${j.goal} laid to rest</u>`);
  menu(P0.where, [{ label: 'Explore', sub: `${j.n}/${j.goal}`, help: j.heavy && j.n === j.goal - 1 ? 'The big one is in here somewhere. Get ready.' : 'Search the place. Eidolons, mostly. Sometimes something useful.', on: explore3 }]);
  quitOk = true;
}
async function explore3() {
  menu('', []);
  const j = S.task, P0 = JOB_PLACES[j.pl], last = j.heavy && j.n === j.goal - 1;
  if (!last && Math.random() < 0.2) { // nothing to fight: something useful, or just the cold
    const finds = [
      [`Tucked behind a pipe: a small glass bottle with a cross scratched into the cap.`, () => (S.items.holy_water = (S.items.holy_water || 0) + 1), 'Holy water'],
      [`A first-aid box, forgotten and still sealed.`, () => (S.items.painkillers = (S.items.painkillers || 0) + 1), 'Painkillers'],
      [`A soggy envelope with a few notes still in it. Nobody's coming back for it.`, () => { S.cash += rnd(8, 20); }, ''],
      [`A cold draught from nowhere. Nothing there. You stare into the dark a little longer anyway.`, () => {}, ''],
    ];
    const [t, give, what] = pick(finds); give(); if (what) sfx('up');
    return jobHub3(t + (what ? ` <b>Found: ${what}.</b>` : ''));
  }
  const n = last ? 1 : Math.min(j.goal - j.n, pick([1, 1, 2, 2, 3]));
  const ids = last ? [P0.big].concat(Math.random() < 0.5 ? [pick(P0.foes)] : []) : Array.from({ length: n }, () => pick(P0.foes));
  log(last ? `The cold gets worse. Much worse. Whatever's been keeping the others here is close.` : pick(P0.cold));
  await sleep(700);
  battle(ids, { district: Math.min(4, Math.max(1, Math.floor((S.lvl - 5) / 2))), scene: P0.scene, hpMul: 1 + 0.08 * jobLv(), boss: last,
    onWin: () => {
      j.n = Math.min(j.goal, j.n + n); save();
      if (j.n >= j.goal) return jobDone3();
      jobHub3(`${n > 1 ? 'They fade' : 'It fades'} into cold smoke. <b>${j.n}/${j.goal}</b> laid to rest.`);
    },
    onLose: () => { j.at = 0; S.hp = Math.ceil(stat('maxHp') / 2); S.sp = stat('maxSp'); save(); spend(2, `<em>You come to on a bench, soaked through, hours later. The job is still waiting.</em>`); },
    onFlee: () => jobHub3(`You back off and catch your breath. The cold doesn't follow. Not yet.`),
  });
}
async function jobDone3() {
  const j = S.task;
  S.task = null; S.cash += j.reward; S.jobs3 = (S.jobs3 || 0) + 1; sfx('up'); save();
  await popup({ kicker: 'Mission complete', title: j.name, body: `The place is quiet again. Mr. Grenkov's reward: $${j.reward}, and the experience: ${j.xp} XP.`, foot: `$${S.cash} in your pocket.` });
  gainXp(j.xp); drawHud(); save();
  spend(2, `Job done. <b>+$${j.reward}</b>, <b>+${j.xp} XP</b>.`);
}

// ------------------------------------------------------------------ Blanche's, Purrsec's, home, and time off
async function visitShop3(who) {
  menu('', []);
  const d = await blackIn(1000); mapOff();
  if (who === 'blanche') {
    clearStage('clinic', { art: null }); setArt('blanche', 1);
    log(pick([`Blanche looks up from a stack of files. "${esc(S.name)}! Come in, come in. Sit. Are you hurt? Show me."`, `The office smells of coffee and antiseptic. "There's my favourite neophyte," Blanche says.`, `"Sweetheart! You look tired. Are you eating?"`]), true);
    blackOut(d, 1200, false);
    blancheShop(() => spend(1));
  } else {
    clearStage('parlour', { art: null }); setArt('purrshop', 1);
    log(pick([`Purrsec doesn't look up. "You again. Browse."`, `The keyboard clatter stops for exactly one second. "Hi. Don't drip on anything."`, `"Look who swore an oath. Prices are the same. Browse."`]), true);
    blackOut(d, 1200, false);
    purrShop(() => spend(1));
  }
}
// affection: each time together is a heart. The one that brings you to 5 is their first
// affection event, which opens the hearts up to 10
const AFF_EVENT = 5;
const affMax = (who) => (S.affEv[who] ? 10 : AFF_EVENT - 1); // time together stops at 4 until the event
const affNext = (who) => (S.aff[who] || 0) === AFF_EVENT - 1 && !S.affEv[who]; // their event is next...
const affNow = (who) => affNext(who) && S.day.t === AFF_T[who]; // ...and this is its time of day
// when each event happens: Isabella runs at dawn, Grenkov and Blanche in the afternoon, Kaz and Purrsec at night
const AFF_T = { isabella: 0, grenkov: 1, blanche: 1, kaz: 2, purrsec: 2 };
const AFF_WHERE = { grenkov: 'a china shop in Old Town', isabella: 'the park', blanche: 'a café on Stillwater Lane', kaz: 'a comedy club downtown', purrsec: 'her basement' };
// play an event's parts: lines, choices, and the search
async function playParts(parts) {
  for (const p of parts) {
    if (Array.isArray(p)) await talk(p);
    else if (p.ask) await ask(p.ask, p.opts);
    else if (p.search) {
      let left = p.spots.filter((s) => !s[2]), misses = 0;
      for (;;) {
        const opts = left.concat(misses >= 2 ? p.spots.filter((s) => s[2]) : []);
        const s = opts[await choose(p.search, opts.map((o) => o[0]))];
        await talk(s[1]);
        if (s[2]) break;
        left = left.filter((o) => o !== s); misses++;
        if (misses === 1) await talk(p.miss);
        if (misses === 2) await talk(p.late);
      }
    }
  }
}
async function affEvent(who) {
  const name = MATE_NAME[who];
  menu('', []);
  const d = await blackIn(1200); mapOff();
  clearStage('room', { art: null }); setArt(null, 1); log(`With ${name}, at ${AFF_WHERE[who]}.`, true);
  blackOut(d, 1400, false); await sleep(900);
  await playParts(P.affEv[who]());
  vnHide(); menu('', []);
  S.day.mate.done = 1; S.affEv[who] = 1; S.aff[who] = AFF_EVENT; save();
  await popup({ kicker: 'Closer', title: name, html: `${hearts(who)}<br>A side of ${esc(name)} you hadn't seen. You can grow closer still: up to ten hearts now.`, stamp: '♥' });
  spend(1);
}
const hearts = (who) => { const a = S.aff[who] || 0, mx = affMax(who); return `<span class="hearts">${'♥'.repeat(Math.min(mx, a))}${'♡'.repeat(Math.max(0, mx - a))}</span>`; };
async function hangout() {
  const m = S.day.mate, sp = MAP_SPOTS[m.spot], night = S.day.t === 2, name = MATE_NAME[m.who];
  if (affNow(m.who)) return affEvent(m.who);
  menu('', []);
  const d = await blackIn(1200); mapOff();
  clearStage('avenue', { art: null }); setArt(night ? sp[4] : sp[3], 1);
  log(`${sp[2][0].toUpperCase() + sp[2].slice(1)}, with ${name}.`, true);
  blackOut(d, 1400, false); await sleep(1200);
  const scenes = P.hangs[m.who], prev = S.hang[m.who], k = pick(scenes.map((_, i) => i).filter((i) => i !== prev || scenes.length < 2));
  S.hang[m.who] = k;
  await talk([['narr', '', `You find ${name} at ${sp[2]}.`], ...scenes[k]()]);
  vnHide(); menu('', []);
  m.done = 1; S.aff[m.who] = Math.min(affMax(m.who), (S.aff[m.who] || 0) + 1); save();
  const a = S.aff[m.who], top = a >= affMax(m.who);
  await popup({ kicker: 'Time together', title: name, html: `${hearts(m.who)}<br>${top ? `You and ${esc(name)} are as close as you can be, for now.` : affNext(m.who) ? `You and ${esc(name)} are a little closer. ${cap(MATE_HIM[m.who] === 'him' ? 'he' : 'she')} has something in mind for the two of you: find ${MATE_HIM[m.who]} in the <b>${PERIODS[AFF_T[m.who]][0]}</b>.` : `You and ${esc(name)} are a little closer.`}`, stamp: '♥' });
  spend(1);
}
async function homeVisit() {
  const v = await popup({ kicker: 'Home', title: 'Your place', body: 'A couch, a bowl, and a lock that mostly works.',
    buttons: [{ label: 'Rest a while', primary: true, value: 'rest' }, { label: 'Call it a day', value: 'sleep' }, { label: 'Not now', value: null }] });
  if (v === 'rest') { fullHeal(); drawHud(); return spend(1, `You nap on the couch for a few hours. <b>Full HP and SP.</b>`); }
  if (v === 'sleep') { menu('', []); S.day.t = 3; save(); return endDay(); }
}
// the day's over: home, to sleep; and the next one starts on the couch
async function endDay() {
  menu('', []);
  const d = await blackIn(1500); mapOff();
  clearStage('room', { art: null }); setArt('home', 1); log('', true);
  blackOut(d, 1600, false); await sleep(1300);
  await talk(P.dayEnd()); vnHide(); menu('', []);
  const e = await blackIn(2200);
  const carry = Math.max(0, S.day.t - 3);
  S.day = newDay(S.day.n + 1, carry); S.day.home = 1; fullHeal(); drawHud(); save();
  await sleep(1200);
  wakeUp3(e);
}
async function wakeUp3(dark) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  clearStage('room', { art: null });
  const art = pick(['morning', 'cereal']); setArt(art, 1);
  log(`<b>Day ${S.day.n} · ${PERIODS[S.day.t][1]}.</b>`, true);
  if (dark) { blackOut(dark, 1800, false); await sleep(1500); await talk(P.wake3(art, S.day.t)); vnHide(); }
  if (trainReady() && !S.seen.train) { S.seen.train = 1; save(); await popup({ kicker: `Day ${S.day.n}`, title: 'Seven days are up', body: 'Mr. Grenkov is waiting at 9 Lantern Row to start your training as an exorcist.', stamp: '!' }); }
  menu('Home', [{ label: 'Head out', help: 'Out into Raincourt.', on: async () => { menu('', []); S.day.home = 0; save(); const e = await blackIn(1000); cityMap(); blackOut(e, 1200, false); } }]);
  quitOk = true;
}

// ------------------------------------------------------------------ the map
function mapOff() { const m = $('.cmap'); if (m) m.remove(); }
function cityMap(msg) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  if (!S.day) S.day = newDay(1);
  if (S.task && S.task.at) return jobHub3(); // mid-mission (from a save)
  const night = S.day.t === 2;
  clearStage('room', { art: null }); setArt(night ? 'map_night' : 'map_day', 600);
  save();
  drawMap();
  log(msg || `<b>Day ${S.day.n} · ${PERIODS[S.day.t][1]}.</b> Where to?`, true);
  if (msg) log(`<b>Day ${S.day.n} · ${PERIODS[S.day.t][1]}.</b> Where to?`);
  menu('', []);
  quitOk = true;
  if (!S.seen.map) { S.seen.map = 1; save(); setTimeout(() => guide3(), 700); }
}
// one place on the map: a round picture (a face, or a crop of the place) and its name
function mapPin(key, [x, y], label, c, extra = '') {
  return `<button class="pin${extra}" data-k="${key}" style="left:${(x * 100).toFixed(1)}%;top:${(y * 100).toFixed(1)}%;--c:${c}"><i class="ico"><i class="ic"></i></i><span>${esc(label)}</span></button>`;
}
// what each pin shows: [picture key, x, y (the point to centre, as a share), zoom] or a face
const PIN_CROP = { grenkov: ['missions', 0.82, 0.15, 3.4], blanche: ['blanche', 0.81, 0.16, 3.4], purrsec: ['purrshop', 0.66, 0.29, 3.2], home: ['morning', 0.25, 0.42, 3], homeN: ['home', 0.28, 0.38, 3] };
function drawMap() {
  mapOff();
  const t = S.day.t, night = t === 2, m = S.day.mate, j = S.task, sleepy = night;
  const pins = [
    mapPin('home', MAP_FIXED.home, 'Home', '#7ddc6a'),
    mapPin('blanche', MAP_FIXED.blanche, 'Blanche\'s', '#6fb4ff'),
    mapPin('purrsec', MAP_FIXED.purrsec, 'Purrsec\'s', '#b48cff'),
    mapPin('grenkov', MAP_FIXED.grenkov, sleepy ? 'Asleep' : 'Mr. Grenkov', '#f2c14e', (sleepy ? ' off' : '') + (trainReady() && !sleepy ? ' hot' : '')),
  ];
  if (j) pins.push(mapPin('job', MAP_SPOTS[j.spot], 'Mission', '#ff6a5a', ' hot'));
  if (m && !m.done && !(night && m.who === 'grenkov')) pins.push(mapPin('mate', MAP_SPOTS[m.spot], MATE_NAME[m.who], '#ff8fc8', ' hot'));
  const el = document.createElement('div');
  el.className = 'cmap ' + PERIODS[t][0];
  el.innerHTML = `<div class="board"><img src="${(A.img[night ? 'art_map_night' : 'art_map_day'] || {}).src || ''}" alt="The map of Raincourt">${pins.join('')}</div>
    <button class="pbtn" title="Your party"><span class="pfs"></span><b>Party</b></button><button class="qbtn" title="How the map works">?</button>
    <div class="clock"><img src="${A.img['ic_' + PERIODS[t][0]].src}" alt=""><div><b>${PERIODS[t][1]}</b><small>Day ${S.day.n}</small><em class="${trainReady() ? 'now' : ''}">${trainWhen()}</em></div></div>`;
  stage.wrap.append(el);
  // the pictures in the pins, once they have a size
  const size = el.querySelector('.ic').clientWidth || 48;
  el.querySelectorAll('.pin').forEach((b) => {
    const k = b.dataset.k, ic = b.querySelector('.ic');
    if (k === 'mate') { const cv = document.createElement('canvas'); ic.append(cv); pixelCanvas(cv, A.face(m.who === 'purrsec' ? 'calm' : m.who === 'grenkov' ? 'calm' : 'smile', m.who), size * 0.92); ic.classList.add('face');
      const a = S.aff[m.who] || 0; if (affNow(m.who)) b.querySelector('.ico').insertAdjacentHTML('beforeend', '<i class="bd gold">♥!</i>'); else if (a) b.querySelector('.ico').insertAdjacentHTML('beforeend', `<i class="bd love">♥${a}</i>`); return; }
    const [key, fx, fy, z] = k === 'job' ? [JOB_PLACES[j.pl].art, 0.5, 0.5, 1.5] : PIN_CROP[k === 'home' && night ? 'homeN' : k];
    const im = A.img['art_' + key]; if (!im || !im.width) return;
    const h = size * z, w = (h * im.width) / im.height;
    Object.assign(ic.style, { backgroundImage: `url("${im.src}")`, backgroundSize: `${w}px ${h}px`, backgroundPosition: `${clamp(size / 2 - fx * w, size - w, 0)}px ${clamp(size / 2 - fy * h, size - h, 0)}px` }); // never past the picture's edge
    if (k === 'job') b.querySelector('.ico').insertAdjacentHTML('beforeend', '<i class="bd">!</i>');
    if (k === 'grenkov' && sleepy) b.querySelector('.ico').insertAdjacentHTML('beforeend', '<i class="bd zz">z</i>');
    if (k === 'grenkov' && !sleepy && trainReady()) b.querySelector('.ico').insertAdjacentHTML('beforeend', '<i class="bd gold">!</i>');
  });
  el.querySelectorAll('.pin').forEach((b) => b.addEventListener('click', () => { sfx('blip'); mapGo(b.dataset.k); }));
  // the party button: your face and theirs
  const fs = el.querySelector('.pbtn .pfs');
  [['smile', 'hero']].concat(partyNow().map((id) => [D.ALLIES[id].faces[0], D.ALLIES[id].sheet])).forEach(([mood, sh]) => { const cv = document.createElement('canvas'); fs.append(cv); pixelCanvas(cv, A.face(mood, sh), 40); });
  el.querySelector('.pbtn').addEventListener('click', () => { if (!$('.popup')) partyPick(drawMap); });
  el.querySelector('.qbtn').addEventListener('click', () => { if (!$('.popup')) guide3(); });
}
async function mapGo(k) {
  if ($('.popup')) return;
  const t = S.day.t, per = periodName();
  const ask = async (title, body, go, label = 'Go') => { if (await popup({ kicker: PERIODS[t][1], title, body, buttons: [{ label, primary: true, value: true }, { label: 'Not now', value: false }] })) go(); };
  if (k === 'home') return homeVisit();
  if (k === 'grenkov') {
    if (t === 2) return popup({ kicker: '9 Lantern Row', title: 'Lights out', body: 'The windows at number 9 are dark. Mr. Grenkov goes to bed early, and he does not take visitors in his nightshirt. Come back in the morning.' });
    return visitGren3();
  }
  if (k === 'blanche') return ask('Blanche\'s office', `14 Stillwater Lane. Supplies, holy water, and free patching up. Takes the ${per}.`, () => visitShop3('blanche'));
  if (k === 'purrsec') return ask('Purrsec\'s', `Downtown, next to the bus stop. Weapons and gear, no questions. Takes the ${per}.`, () => visitShop3('purrsec'));
  if (k === 'job') return ask(S.task.name, `${JOB_PLACES[S.task.pl].where}. ${S.task.txt} ${S.task.n ? `${S.task.n}/${S.task.goal} done. ` : ''}Takes ${jobCost()}. Once you're there, no leaving until it's done.`, goJob3, 'Take the job');
  if (k === 'mate') { const m = S.day.mate; return ask(MATE_NAME[m.who], affNow(m.who) ? `${MATE_NAME[m.who]} has something in mind today, and wants you along. A special one. Spend the ${per} with ${MATE_HIM[m.who]}?` : affNext(m.who) ? `${MATE_NAME[m.who]} is at ${MAP_SPOTS[m.spot][2]}. ${cap(MATE_HIM[m.who] === 'him' ? 'he' : 'she')} has something in mind for the two of you, but it's for the ${PERIODS[AFF_T[m.who]][0]}. Spend the ${per} with ${MATE_HIM[m.who]} anyway? (No heart this time.)` : `${MATE_NAME[m.who]} is at ${MAP_SPOTS[m.spot][2]}, and has a little time. Spend the ${per} with ${MATE_HIM[m.who]}?`, hangout, 'Spend time'); }
}

// ------------------------------------------------------------------ the party: you and up to two exorcists
const PARTY_IDS = ['isabella', 'kaz', 'grenkov', 'blanche'];
const ALLY_GEAR = { isabella: { weapon: 'oath_sabre' }, kaz: { weapon: 'thorn_bat' }, grenkov: { weapon: 'grenkov_cane' }, blanche: { weapon: 'blanche_scalpel' } };
// a good pair for each oath: between the three of you, most principles are beaten, and what beats you, they beat
const STARTER = { harmonia: ['kaz', 'blanche'], kratos: ['kaz', 'blanche'], genesis: ['kaz', 'grenkov'], gnosis: ['isabella', 'grenkov'], apeiron: ['grenkov', 'blanche'], metanoia: ['isabella', 'blanche'] };
const partyNow = () => matesIn().map(idOf);
// who stands beside you: their gear is kept for when they're back, and so are their wounds
function applyParty(ids) {
  const keep = {}; matesIn().forEach((w) => (keep[idOf(w)] = S[w]));
  if (S.allyId && S.eq.ally) { S.gear = S.gear || {}; S.gear[S.allyId] = S.eq.ally; }
  S.ally = null; dropAlly2();
  ids.slice(0, 2).forEach((id, i) => {
    const w = i ? 'ally2' : 'ally';
    setAlly(id, ALLY_GEAR[id], w);
    if (keep[id]) S[w] = keep[id]; else joinAlly(w);
  });
  drawHud(); save();
}
const prList = (ps) => ps.map((p) => `${prIcon(p)} ${prName(p)}`).join(' and ');
const prIcons = (ps) => ps.map((p) => prIcon(p)).join('');
// what a party is good and bad against, in a sentence or two
function partyVerdict(ids) {
  const me = S.oath, team = [me].concat(ids.map((id) => D.ALLIES[id].pr)).filter(Boolean);
  if (!me) return '';
  const beat = new Set(team.flatMap((p) => D.BEATS[p]));
  const mine = D.weakTo(me), covered = mine.filter((w) => ids.some((id) => D.BEATS[D.ALLIES[id].pr].includes(w)));
  const twice = D.RING.filter((q) => team.filter((p) => D.BEATS[q].includes(p)).length >= 2);
  const out = [`Strong against ${beat.size === 6 ? '<b>all six</b>' : prIcons(D.RING.filter((p) => beat.has(p)))}.`];
  out.push(`What beats you ${prIcons(mine)}: ${covered.length === mine.length ? '<b>they beat both.</b>' : covered.length ? `they beat ${prIcons(covered)}.` : '<em>nobody here beats it.</em>'}`);
  if (twice.length) out.push(`<em>Careful: ${prIcons(twice)} beat${twice.length > 1 ? '' : 's'} two of you.</em>`);
  return out.join(' ');
}
function partyPick(back) {
  let sel = partyNow().filter((id) => PARTY_IDS.includes(id));
  const me = S.oath, rec = STARTER[me] || [];
  const card = (id) => {
    const a = D.ALLIES[id], same = a.pr === me, helps = me && D.weakTo(me).some((w) => D.BEATS[a.pr].includes(w));
    const note = same ? `<em>Same principle as you: what beats you beats ${a.his === 'his' ? 'him' : 'her'} too.</em>` : helps ? `<b>Beats what beats you.</b>` : '';
    const skills = a.skills.map((k) => D.ALLY_SKILLS[k].name).join(' · ');
    return `<span role="button" class="pm${sel.includes(id) ? ' on' : ''}${rec.includes(id) ? ' rec' : ''}" data-id="${id}"><canvas></canvas><span class="nm">${a.name}${rec.includes(id) ? ' <i>★</i>' : ''}</span><span class="pr">${prIcon(a.pr)} ${prName(a.pr)}</span><span class="skl">${skills}</span><span class="nt">${note}</span></span>`;
  };
  const html = `<span class="ppick">${PARTY_IDS.map(card).join('')}</span><span class="pverd"></span>${me ? `<span class="prec">★ Suggested for a ${prIcon(me)} ${prName(me)} oath: <b>${rec.map((id) => D.ALLIES[id].name).join(' and ')}</b>. Only a suggestion: take whoever you like.</span>` : ''}`;
  const p = popup({ kicker: 'You and up to two more', title: 'Your party', html, buttons: [{ label: 'Done', primary: true, value: 'done' }].concat(rec.length ? [{ label: '★ Suggested', value: 'rec' }] : []).concat([{ label: 'Cancel', value: null }]) });
  const el = [...document.querySelectorAll('.popup')].pop(); el.classList.add('wide');
  const verdict = () => { el.querySelector('.pverd').innerHTML = sel.length ? `<b>${['You'].concat(sel.map((id) => D.ALLIES[id].name)).join(', ')}.</b> ${partyVerdict(sel)}` : 'Just you. Pick up to two.'; };
  el.querySelectorAll('.pm').forEach((b) => {
    const id = b.dataset.id; pixelCanvas(b.querySelector('canvas'), A.face(D.ALLIES[id].faces[0], D.ALLIES[id].sheet), 52);
    b.addEventListener('click', (e) => {
      e.stopPropagation(); sfx('blip');
      if (sel.includes(id)) sel = sel.filter((x) => x !== id); else { sel.push(id); if (sel.length > 2) sel.shift(); }
      el.querySelectorAll('.pm').forEach((c) => c.classList.toggle('on', sel.includes(c.dataset.id)));
      verdict();
    });
  });
  verdict();
  return p.then(async (v) => {
    if (v === 'rec') sel = rec.slice();
    if (v) { applyParty(sel); sfx('up'); log(sel.length ? `<b>Your party:</b> you, ${sel.map((id) => D.ALLIES[id].name).join(' and ')}.` : '<b>You go alone.</b>'); }
    if (back) back();
  });
}

// ------------------------------------------------------------------ the first time on the map: a short tour
const GUIDE = [
  [null, 'The city is yours', 'No more waiting on the next job. Tap a place on the map to go there: the round pictures are who and what is around right now.'],
  ['.clock', 'Your day', 'Every day has a <b>morning</b>, an <b>afternoon</b> and a <b>night</b>: the corner shows which. Most things take one of them. When all three are gone, you go home to sleep.'],
  ['[data-k="grenkov"]', 'Mr. Grenkov', 'Missions. Looking at his board <b>costs no time</b>. Doing a mission takes <b>two</b> periods, and you see it through once you\'re there. His door shuts at nightfall (no board, no visits), but a mission you already have can still be done at night: it eats the night <b>and</b> the next morning, and he comes along if he\'s in your party.'],
  ['[data-k="blanche"]', 'Blanche\'s office', 'One period. Free patching up, and new stock now you\'ve sworn: <b>holy water blessed in each principle</b> (it burns spirits its principle beats), stronger salves and tonics.'],
  ['[data-k="purrsec"]', 'Purrsec\'s', 'One period. New stock for sworn exorcists: <b>principle weapons</b> and a <b>warded</b> set of gear. Dearer, and worth it.'],
  ['[data-k="mate"]', 'Friends', 'Some days, one of the others has a little free time: a pink pin. Spending a period with them brings you closer <span class="hearts">♥</span>. Something happens when you\'re close enough.'],
  ['[data-k="home"]', 'Home', 'Rest for a period to get back to full, or call it a day early.'],
  ['.pbtn', 'Your party', 'You don\'t have to go alone any more. Take up to <b>two</b> exorcists: Isabella, Kaz, Mr. Grenkov or Blanche. Principles matter in a fight, so there\'s a ★ suggested pair for your oath, but it\'s only a suggestion: pick the people you like.'],
];
async function guide3(i = 0) {
  document.querySelectorAll('.cmap .spot').forEach((e) => e.classList.remove('spot'));
  if (i >= GUIDE.length) return;
  const [sel, title, html] = GUIDE[i], last = i === GUIDE.length - 1;
  if (sel) document.querySelectorAll('.cmap ' + sel.split(',').join(',.cmap ')).forEach((e) => e.classList.add('spot'));
  if (sel && !document.querySelector('.cmap .spot')) return guide3(i + 1); // nothing to point at today
  const v = popup({ kicker: `Guide · ${i + 1}/${GUIDE.length}`, title, html, buttons: last ? [{ label: 'Pick my party', primary: true, value: 'party' }, { label: 'Later', value: 'end' }] : [{ label: 'Next', primary: true, value: 'next' }, { label: 'Skip', value: 'end' }] });
  const el = [...document.querySelectorAll('.popup')].pop(), at = document.querySelector('.cmap .spot');
  el.classList.add('guide');
  if (at) { const r = at.getBoundingClientRect(); el.classList.add(r.left + r.width / 2 < innerWidth / 2 ? 'right' : 'left'); }
  if (await v === 'next') return guide3(i + 1);
  document.querySelectorAll('.cmap .spot').forEach((e) => e.classList.remove('spot'));
  if (await v === 'party') return partyPick(drawMap);
}
