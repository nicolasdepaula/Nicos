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
const CALL_DAY = TRAIN_DAY + 4; // after day 8 in the library, three free days; on the fourth morning, the stranger's call
const trainLeft = () => TRAIN_DAY - ((S.day && S.day.n) || 1);
const trainReady = () => trainLeft() <= 0;
const trainWhen = () => (trainReady() ? 'Training: today' : trainLeft() === 1 ? 'Training: tomorrow' : `Training in ${trainLeft()} days`);
const PERIODS = [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['night', 'Night']];
const MATES3 = ['kaz', 'isabella', 'grenkov', 'blanche', 'purrsec', 'wren', 'billy', 'winnie', 'john'];
// the ones you know: Wren only once she's caught up with you (her first night, endDay)
const MET_LATER = { wren: 'wren', billy: 'billy', winnie: 'winnie', john: 'johnIn' }; // friends you meet during the free days: they join your phone once S.seen has this (John: once chapter 3 is over)
const matesKnown = () => MATES3.filter((w) => !MET_LATER[w] || S.seen[MET_LATER[w]]);
const MATE_NAME = { kaz: 'Kaz', isabella: 'Isabella', grenkov: 'Mr. Grenkov', blanche: 'Blanche', purrsec: 'Purrsec', wren: 'Wren', billy: 'Billy', winnie: 'Winnie', john: 'John', sayu: 'Sayu' };
const mateFace = (w) => ({ purrsec: 'calm', grenkov: 'calm', john: 'calm', billy: 'grin' })[w] || 'smile'; // on their pin and in your phone
// their event is next, and when: John doesn't plan anything, he's just out walking
const eventHint = (w) => (w === 'john' ? 'John walks through Old Town on his own' : `${MATE_NAME[w]} has something in mind for the two of you`);
const MATE_HIM = { kaz: 'him', isabella: 'her', grenkov: 'him', blanche: 'her', purrsec: 'her', wren: 'her', billy: 'him', winnie: 'her', john: 'him', sayu: 'her' };
// the four places that never move (x, y: share of the map's width and height)
const MAP_FIXED = { home: [0.343, 0.744], blanche: [0.197, 0.426], purrsec: [0.859, 0.347], grenkov: [0.618, 0.496], rat: [0.72, 0.70] }; // rat: the Drowned Rat (Ilmondo, at night)
// where colleagues and missions turn up: [x, y, name, picture by day, picture by night]
const MAP_SPOTS = [
  [0.49, 0.17, 'the palace gardens', 'cityday', 'nightcity', 'in'],
  [0.095, 0.33, 'the old mansion on the west side', 'lantern', 'street', 'by'],
  [0.255, 0.58, 'the west bridge', 'cityday', 'nightcity', 'on'],
  [0.49, 0.71, 'the fountain in the park', 'cityday', 'nightcity', 'by'],
  [0.63, 0.87, 'the docks', 'cityday', 'street', 'at'],
  [0.86, 0.87, 'the old factories', 'lantern', 'street', 'by'],
  [0.825, 0.59, 'the east bank', 'cityday', 'nightcity', 'on'],
  [0.74, 0.14, 'the financial district', 'avenue', 'avenue', 'in'],
  [0.215, 0.79, 'Vellgate Central Station', 'avenue', 'street', 'at'],
  [0.08, 0.13, 'the lake up north', 'cityday', 'nightcity', 'by'],
  [0.45, 0.36, 'Old Town', 'lantern', 'street', 'in'],
  [0.95, 0.52, 'the far end of the river', 'cityday', 'nightcity', 'at'],
];
const spotAt = (i) => `${MAP_SPOTS[i][5]} ${MAP_SPOTS[i][2]}`; // "in Old Town", "by the lake up north"
// where that is on the map; on a phone the lake's pin moves out from under the health bars
const spotPin = (i) => (i === 9 && innerHeight <= 540 ? [0.215, 0.2] : MAP_SPOTS[i]);
const VELLGATE = 8; // Vellgate Central, the grand terminal on the river (the stranger's meeting place, from day 12)
// what the clock on the map says under the day: the countdown to day 8, or the night's appointment
const clockNote = () => (S.chStep === 'out' ? [trainWhen(), trainReady()] : S.chStep === 'caller' ? ['Tonight: the Vellgate', S.day.t === 2] : ['', false]);
const shuffled = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const periodName = (t = S.day.t) => PERIODS[t][0];
// the weather: Raincourt rains more often than not. Only the map shows it (for now)
const WEATHER = { rain: ['☂', 'Rain'], cloud: ['☁', 'Cloudy'], sun: ['☀', 'Sunny'] };
const wx = () => (S.day && S.day.w) || 'rain';
const wxName = () => (wx() === 'sun' && S.day.t === 2 ? 'Clear' : WEATHER[wx()][1]);
// the old man from Hollin Road turns up once, on a day between the third and the sixth
const OLDMAN_SPOT = 3; // the fountain in the park
const oldManToday = () => !!S.day && S.day.old && !S.seen.oldman3 && S.day.t < 2;
function newDay(n, t = 0) {
  const last = S.day && S.day.mate && S.day.mate.who;
  if (!S.oldDay) S.oldDay = rnd(3, 6);
  const old = n === S.oldDay && !S.seen.oldman3;
  const busy = (i) => (old && i === OLDMAN_SPOT) || (i === VELLGATE && ['roam', 'caller'].includes(S.chStep)); // the Vellgate stays clear for her
  const spots = shuffled(MAP_SPOTS.map((_, i) => i).filter((i) => !busy(i)));
  const who = Math.random() < 0.7 ? pick(matesKnown().filter((w) => w !== last)) : null;
  // some days, whoever's free is in a great mood: time together counts twice
  const x2 = !!who && !affNext(who) && (S.aff[who] || 0) < affMax(who) - 1 && Math.random() < 0.25;
  const offers = shuffled(jobPlaces()).slice(0, perk('grenkov') ? 4 : 3).map(makeJob); // each at a different place
  // now and then one job can't wait: better paid, but gone at the end of the day
  if (Math.random() < 0.35) { const j = pick(offers); j.urgent = n; j.reward = Math.round(j.reward * 1.4); }
  const r = Math.random(), w = r < 0.45 ? 'rain' : r < 0.78 ? 'cloud' : 'sun';
  const folk = rollFolk(spots[1], S.day && S.day.folk && S.day.folk.id, [spots[0], old && OLDMAN_SPOT]); // the townsfolk (townsfolk.js)
  return { n, t, home: 0, w, old, folk, mate: who ? { who, spot: spots[0], done: 0, x2 } : null, offers };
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
// scene: the stage and fight backdrop; art: the picture there; pin: where it is on the map; big: a heavier spirit for the harder jobs
const JOB_PLACES = {
  site: { scene: 'site', art: 'site', pin: [0.605, 0.30], where: 'The Chainer Street site', foes: ['restless_worker'],
    names: ['Strays on Chainer Street', 'The night shift at Chainer Street'],
    txt: ['Workers who never clocked out, back on the scaffolds again.', 'The new crew won\'t work past four. They say someone keeps handing them tools.'],
    arrive: MISSIONS[0].arrive, idle: MISSIONS[0].idle, cold: MISSIONS[0].cold },
  alley: { scene: 'alley', art: 'street', pin: [0.47, 0.545], where: 'The back alleys', foes: ['restless_worker', 'child_spirit'],
    names: ['The laundromat alley', 'Cold hands, back streets'],
    txt: ['The night shift at the laundromat is feeling cold hands again.', 'A newsagent keeps finding small wet footprints behind his shop.'],
    arrive: MISSIONS[1].arrive, idle: MISSIONS[1].idle, cold: MISSIONS[1].cold },
  house: { scene: 'house', art: 'hinside', pin: [0.30, 0.22], where: 'The house on Hollin Road', foes: ['child_spirit'], big: 'wailing_woman', heavy: 'Crying on Hollin Road',
    names: ['Hollin Road, again', 'Lights on Hollin Road'],
    txt: ['The house on Hollin Road is supposed to be quiet now. The neighbours say it isn\'t.', 'Somebody saw a light upstairs at Hollin Road. The house has no power.'],
    arrive: `The house on Hollin Road. Tape across the door, dust on the stairs. The quiet here has a shape to it.`,
    idle: [`Hollin Road. Peeling wallpaper, and a draught from a room with no windows.`, `Upstairs, a door opens by itself, very slowly, and stays open.`],
    cold: [`A child's laugh, from the next room. Then from this one.`, `Your breath smokes. Someone small is standing at the top of the stairs.`, `The floorboards creak in a line towards you.`] },
  yard: { scene: 'yard', art: 'yard', pin: [0.30, 0.22], where: 'The backyard on Hollin Road', foes: ['child_spirit', 'restless_worker'], big: 'hanged_man', heavy: 'The tree on Hollin Road',
    names: ['The swing set', 'Something in the backyard'],
    txt: ['The swing in the Hollin Road yard moves when there\'s no wind.', 'Dogs won\'t go near the backyard on Hollin Road. Grenkov would like to know why.'],
    arrive: `The backyard on Hollin Road. Long grass, a rusted swing, and the cellar hatch, nailed shut.`,
    idle: [`The yard. Rain on the long grass, and the swing creaking all on its own.`, `The cellar hatch is still nailed shut. You check twice anyway.`],
    cold: [`The swing stops dead in the middle of its arc.`, `Something stands up in the long grass where nothing was.`, `The tree at the end of the yard creaks under a weight it isn't carrying.`] },
  bar: { scene: 'bar', art: 'barbg', pin: [0.72, 0.70], where: 'The Drowned Rat', foes: ['restless_worker', 'child_spirit'],
    names: ['Last orders at the Drowned Rat', 'Leftovers at the Drowned Rat'],
    txt: ['The daemon is gone, but the Drowned Rat still has company after closing.', 'The landlord of the Drowned Rat hears glasses moving when the bar is empty.'],
    arrive: `The Drowned Rat, after closing. Chairs on the tables, the jukebox dark. It still smells of that night.`,
    idle: [`The Drowned Rat. A glass slides an inch along the bar, and stops.`, `The jukebox clicks on by itself, plays half a song, and dies.`],
    cold: [`Someone is sitting on the stool where she sat. Then they turn around.`, `The cold rolls out from behind the bar, and something comes with it.`, `In the mirror behind the bottles, there are more people than in the room.`] },
  // once you've hunted witches with Winnie: the ones who keep coming back to the old cemetery (sent running, not laid to rest)
  cemetery: { scene: 'cemetery', art: 'cemetery', pin: [0.10, 0.62], where: 'The old cemetery', foes: WITCHES, witch: true, after: 'witches',
    names: ['Witches in the old cemetery', 'A party among the graves'],
    txt: ['Candles in the old cemetery again, and music. Winnie says it\'s a coven that didn\'t learn its lesson.', 'Somebody has been digging behind the rail yards again. Grenkov would rather it were foxes.'],
    arrive: `The old cemetery, behind the rail yards. Somewhere among the graves, music, and laughing.`,
    idle: [`The old cemetery. Wet headstones, and the smell of candle wax.`, `A bottle rolls down the path between the graves and stops at your feet.`],
    cold: [`Laughter, close by. "Look, girls. Company."`, `Three shadows step out from behind the same tomb.`, `A heel clicks on stone. "You're the one Winnie brought. Oh, this'll be fun."`] },
};
// the investigations: some jobs are a question to answer before the fight. Look around for three clues (and
// what they wake up), then say what's going on: right, and you go straight to the source, for a bonus; wrong,
// and it comes for you mob-handed, for less. ans is always the first option (shown shuffled)
const CASES = {
  site: { name: 'Who lays out the tools?', txt: 'The new crew find their tools laid out every morning, cleaned and oiled. Nobody on the crew does it. Find out who, and why.',
    spots: [['The site office', 0], ['Under the scaffold', 1], ['The foreman\'s cabin', 2], ['The skip', 'h', 'Under the rubble in the skip: a crowbar and a bag of stripped <b>copper wire</b>, hidden. Somebody on the crew is stealing.'], ['The cement mixer', 't'], ['The tool shed', 'f']],
    clues: ['In the site office, an old punch clock nobody uses. Behind it, a card for <b>R. Doyle</b>, punched in at 4:10 every morning. The last punch is from this morning.',
      'Under the scaffold, a toolbox older than anything else on the site. On the lid, the initials <b>R.D.</b> Everything inside is spotless.',
      'Pinned up in the foreman\'s cabin, a yellow safety notice from 1961: <b>a man fell from the third level</b>. The scaffold had never been checked.'],
    q: 'Who keeps laying out the tools?', opts: ['Ray Doyle, the man who fell in 1961: he\'s still starting his shift', 'The foreman, covering up the old accident', 'Someone on the new crew, putting back what he stole'],
    right: 'You say his name out loud: Ray Doyle. Up on the third level, something stops moving, and listens.', wrong: 'You say it out loud. The cold disagrees: it gets worse, and it brings friends.' },
  alley: { name: 'Small wet footprints', txt: 'A newsagent on Cutler Street keeps finding small, wet footprints behind his shop, going round in circles. Find out where they come from.',
    spots: [['The storm drain', 0], ['The shop window', 1], ['The back step', 2], ['The laundromat bins', 'h', 'Behind the laundromat next door: a heap of wet socks, child-size, and <b>a dryer that runs by itself</b> at night.'], ['The cellar hatch', 't'], ['The fire escape', 'f']],
    clues: ['The footprints are small and bare. Every time, they start at <b>the storm drain</b> behind the shop, and go back into it.',
      'Taped inside the newsagent\'s window, faded almost white: a missing poster from 1987. A boy of seven, <b>last seen by the canal</b>.',
      'The newsagent admits he leaves a sweet on the back step at night, "for luck". Every morning it\'s gone, and the wrapper is <b>wet</b>.'],
    q: 'Where is the child coming from?', opts: ['The storm drain: it runs down to the old canal', 'The newsagent\'s cellar', 'The laundromat next door'],
    right: 'You kneel by the drain and say you\'ve found him. The water down there goes very still. Then something small climbs up out of it.', wrong: 'You get it wrong, and something knows. Small wet footprints come at you from every side.' },
  bar: { name: 'Last orders', txt: 'The landlord of the Drowned Rat hears a glass sliding along the bar after closing, at the same time every night. Find out who\'s drinking.',
    spots: [['Behind the bar', 0], ['The stool at the end', 1], ['The landlord', 2], ['The cash tin', 'h', 'In the cash tin, a ledger. Old Tom\'s tab: $14.20, circled in red over and over: <b>NEVER PAID</b>.'], ['The cellar', 't'], ['The jukebox', 'f']],
    clues: ['Behind the bar, a slate of tabs nobody paid, going back decades. At the top, chalked over and over so it never fades: <b>OLD TOM: ONE MORE</b>.',
      'The stool at the end of the bar is the only one nobody sits on. The regulars call it "Tom\'s". The seat is <b>ice cold</b>.',
      'The landlord admits it: his father ran the place before him, and always poured <b>one last whisky</b> at closing and left it on the bar. He stopped after the funeral.'],
    q: 'What does it want?', opts: ['Its last drink: pour Old Tom\'s whisky and say goodnight', 'The tab, paid off', 'The stool, taken away'],
    right: 'You pour a whisky and set it at the end of the bar. "Last orders, Tom." The glass slides an inch, very gently. Then the rest of them come out to see.', wrong: 'Whatever you meant to settle, it wasn\'t that. The bottles start rattling on the shelves.' },
  cemetery: { name: 'Candles among the graves', txt: 'Someone keeps leaving black candles on the same graves in the old cemetery. Winnie thinks a coven is planning something. Find out where they\'ll meet.',
    spots: [['The candle graves', 0], ['The muddy path', 1], ['A leaning headstone', 2], ['The mausoleum door', 'h', 'On the mausoleum door: fresh black wax, and <b>a chalk circle</b>, half rubbed out.'], ['The open grave', 't'], ['The groundskeeper\'s hut', 'f']],
    clues: ['Black candles, burnt right down, on three graves in a row. The row points at <b>the far wall</b>.',
      'Fresh footprints in the mud, heels and boots, all going the same way: toward <b>the old chapel ruin</b>.',
      'A torn flyer stuck to a headstone: "Midnight. Bring wine. Wear black. <b>Don\'t tell the hammer girl.</b>"'],
    q: 'Where will the coven meet?', opts: ['The chapel ruin by the far wall', 'The mausoleum on the hill', 'The fence by the rail yards'],
    right: 'The chapel ruin, at midnight. You\'re there first. When they arrive, wine and all, they are not pleased to see you.', wrong: 'Wrong place. You hear them laughing behind you, all of them, and they\'ve had time to get ready.' },
};
const CLUES_NEED = 3;
// an investigation's search: each spot is a clue (its index in clues), a false lead ('h', with its own text; it points at a
// wrong answer), a trap ('t': something wakes) or a find ('f': something useful). Every search makes the place colder:
// at COLD_MAX, something wakes up. j.seen: the spots searched; j.notes: what you've written down (clue indexes, or 'h')
const COLD_MAX = 3;
const invInit = (j) => { if (!j.seen) { j.seen = {}; j.notes = []; j.cold = 0; for (let i = 0; i < (j.clues || 0); i++) { const k = CASES[j.inv].spots.findIndex((s) => s[1] === i); j.seen[k] = 1; j.notes.push(i); } } return j; };
const realClues = (j) => j.notes.filter((n) => n !== 'h').length;
const noteText = (j, n) => (n === 'h' ? CASES[j.inv].spots.find((s) => s[1] === 'h')[2] : CASES[j.inv].clues[n]);
const jobLv = () => Math.max(0, S.lvl - 7); // how much harder (and better paid) than at the start of chapter 3
// the places that could have work today: not the one you already have a job at
const jobPlaces = () => Object.keys(JOB_PLACES).filter((k) => (!JOB_PLACES[k].after || S.seen[JOB_PLACES[k].after]) && !(S.task && S.task.pl === k));
function makeJob(pl) {
  const P0 = JOB_PLACES[pl], heavy = !!P0.big && S.lvl >= 8 && Math.random() < 0.4;
  const inv = !heavy && CASES[pl] && Math.random() < 0.4 ? pl : null; // an investigation: clues first, then a question
  const goal = heavy ? rnd(4, 5) : inv ? CLUES_NEED : rnd(5, 7), witch = P0.witch ? 1.25 : 1;
  return { pl, heavy, goal, n: 0, at: 0, inv, clues: 0, pr: P0.witch ? null : pick(D.RING), // the spirits' principle this time: so the right weapon (and company) changes from job to job
    name: heavy ? P0.heavy : inv ? CASES[inv].name : pick(P0.names),
    txt: heavy ? `${pick(P0.txt)} And there\'s something bigger than an eidolon in there, Grenkov thinks.` : inv ? CASES[inv].txt : pick(P0.txt),
    // pay: enough that the best of Purrsec's new stock is four to six jobs away, at the level you'd be by then
    reward: Math.round(((heavy ? 85 : inv ? 75 : 45) + goal * 9) * witch * (1 + 0.2 * jobLv())),
    xp: Math.round(((heavy ? 145 : inv ? 130 : 95) + goal * 10) * witch * (1 + 0.25 * jobLv())) };
}
// what a choice on the map costs, said before you make it
const afterK = (k) => (S.day.t + k >= 3 ? (S.day.t + k > 3 ? 'and you sleep it off' : 'then home to sleep') : `then it's ${PERIODS[S.day.t + k][0]}`);
const costFoot = (k) => `⏱ Takes the ${periodName()}, ${afterK(k)}.`;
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
  const list = S.day.offers.map((j) => ({ label: j.name, sub: `$${j.reward}${j.urgent ? ' · urgent' : ''}`, disabled: !!S.task, icon: j.pr ? `assets/principles/${j.pr}.png` : null, brief: `${JOB_PLACES[j.pl].where}. ${jobPr(j)}`,
    help: `${JOB_PLACES[j.pl].where}. ${j.txt} ${jobPr(j)} Reward: $${j.reward} and ${j.xp} XP. Doing it takes two periods of the day.${j.urgent ? ' Urgent, so it pays more: start it before the day is over, or Grenkov gives it to someone else.' : ''}${S.task ? ' (One at a time: finish the one you have first.)' : ''}`,
    on: () => take3(j) }));
  if (!list.length) list.push({ label: 'Nothing left today', disabled: true, help: 'Come back tomorrow: he\'ll have new ones.' });
  if (S.task) list.unshift({ label: S.task.name, sub: 'yours', disabled: true, help: `${JOB_PLACES[S.task.pl].where}. ${S.task.txt} It's on your map.` });
  list.push({ label: 'Leave', back: true, help: 'Back out into the city. Seeing Grenkov takes no time at all.', on: async () => { menu('', []); const e = await blackIn(1000); cityMap(); blackOut(e, 1200, false); } });
  menu(`Missions · $${S.cash}`, list);
  $('.menu').classList.add('list', 'left');
  quitOk = true;
}
async function take3(j) {
  menu('', []);
  S.task = j; S.day.offers = S.day.offers.filter((o) => o !== j); sfx('up'); save();
  await popup({ kicker: 'Mission taken', title: j.name, body: `${j.txt} ${jobPr(j)}`, foot: `${JOB_PLACES[j.pl].where}: it's on your map. Reward: $${j.reward}.` });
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
  if (j.pr) log(`The cold here is ${prIcon(j.pr)} <b>${prName(j.pr)}</b>.`);
  if (j.inv) {
    invInit(j); const C = CASES[j.inv], left = C.spots.length - Object.keys(j.seen).length;
    log(`<b>Mission:</b> ${esc(j.name)}. <u>${j.notes.length} ${j.notes.length === 1 ? 'note' : 'notes'}</u> · the cold: ${'❄'.repeat(j.cold)}${'·'.repeat(COLD_MAX - j.cold)}`);
    menu(P0.where, [
      { label: 'Search', sub: left ? `${left} places left` : 'nothing left', disabled: !left, help: `${C.txt} Every place you search makes it colder. When the cold peaks, something wakes up.`, on: search3 },
      { label: 'Your notes', sub: `${j.notes.length}`, disabled: !j.notes.length, help: 'What you\'ve found so far.', on: notes3 },
      { label: 'Solve it', sub: j.notes.length >= 2 ? 'ready' : 'need 2 notes', disabled: j.notes.length < 2, help: `${C.q} Get it right and you go straight to the source, for a bonus (a bigger one if you found every real clue). Get it wrong and the whole place turns on you.`, on: solve3 },
    ]);
    quitOk = true; return;
  }
  log(`<b>Mission:</b> ${esc(j.name)}. <u>${j.n}/${j.goal} ${P0.witch ? 'sent running' : 'laid to rest'}</u>`);
  menu(P0.where, [{ label: 'Explore', sub: `${j.n}/${j.goal}`, help: j.heavy && j.n === j.goal - 1 ? 'The big one is in here somewhere. Get ready.' : P0.witch ? 'Search between the graves. Witches, in twos and threes.' : 'Search the place. Eidolons, mostly. Sometimes something useful.', on: explore3 }]);
  quitOk = true;
}
// an investigation's clues so far, as a list (in the deduction's help)
const cluesSoFar = (j) => invInit(j).notes.map((n, i) => `${i + 1}. ${noteText(j, n).replace(/<\/?b>/g, '')}`).join(' ');
// your notebook, in the log
function notes3() {
  const j = S.task;
  log(`<b>Your notes:</b>${j.notes.map((n) => `<br>· ${noteText(j, n)}`).join('')}`);
}
// where to look: the places you haven't searched yet, in no particular order
function search3() {
  const j = invInit(S.task), C = CASES[j.inv];
  const order = j.order || (j.order = shuffled(C.spots.map((_, i) => i)));
  menu('Where do you look?', order.filter((i) => !j.seen[i]).map((i) => ({ label: C.spots[i][0], help: `The cold: ${j.cold}/${COLD_MAX}.${j.cold === COLD_MAX - 1 ? ' One more search and something wakes.' : ''}`, on: () => look3(i) }))
    .concat([{ label: 'Back', back: true, on: () => jobHub3() }]), 'choice');
}
async function look3(i) {
  menu('', []);
  const j = S.task, C = CASES[j.inv], P0 = JOB_PLACES[j.pl], [where, kind, txt] = C.spots[i];
  j.seen[i] = 1; j.cold++; save();
  let msg;
  if (typeof kind === 'number' || kind === 'h') { j.notes.push(kind === 'h' ? 'h' : kind); sfx('up'); msg = `<b>${esc(where)}.</b> ${kind === 'h' ? txt : C.clues[kind]} <u>(noted)</u>`; }
  else if (kind === 'f') { const [t, give, what] = pick(FINDS), got = give(); sfx('up'); drawHud(); msg = `<b>${esc(where)}.</b> ${t} <b>Found: ${got || what}.</b>`; }
  else msg = `<b>${esc(where)}.</b> You lean in, and the dark leans back.`;
  if (kind === 't' || j.cold >= COLD_MAX) { // something wakes up
    j.cold = 0; save(); log(msg); await sleep(600);
    const n = pick(matesIn().length > 1 ? [2, 3] : [1, 2]), ids = Array.from({ length: n }, () => pick(P0.foes));
    log(kind === 't' ? `It was waiting for you.` : pick(P0.cold)); await coldIn(P0, ids);
    return battle(ids, { ...jobFight(j),
      onWin: () => jobHub3(`${P0.witch ? 'They run for it.' : `${n > 1 ? 'They fade' : 'It fades'} into cold smoke.`} The air warms up a little. Now, where were you?`),
      onLose: () => { j.at = 0; comeTo(); save(); spend(2, `<em>You come to on a bench, soaked through, hours later. Your notes are still in your pocket.</em>`); },
      onFlee: () => jobHub3(`You back off and catch your breath. Your notes are still in your pocket.`) });
  }
  jobHub3(msg);
}
// what every fight on a job has in common: what it can drop (D.LOOT: better as you level), enemies that grow with you,
// and the principle of that job's spirits
const jobFight = (j) => ({ tier: Math.min(4, Math.max(1, Math.floor((S.lvl - 5) / 2))), scene: JOB_PLACES[j.pl].scene, scale: true, eidPr: j.pr || null, again: true });
// "Kratos. Harmonia or Metanoia would do nicely.": what Grenkov's note says about them
const jobPr = (j) => (j.pr ? `The note says ${prName(j.pr)}: ${D.weakTo(j.pr).map(prName).join(' and ')} beat it.` : JOB_PLACES[j.pl].witch ? 'Witches: every one carries a consecrated weapon.' : '');
// a lucky find, while searching or exploring: what it says, what it does (returns its own words for it, or the third is used)
const FINDS = [
  [`Tucked behind a pipe: a small glass bottle with a cross scratched into the cap.`, () => { S.items.holy_water = (S.items.holy_water || 0) + 1; }, 'Holy water'],
  [`A first-aid box, forgotten and still sealed.`, () => { S.items.painkillers = (S.items.painkillers || 0) + 1; }, 'Painkillers'],
  [`A soggy envelope with a few notes still in it. Nobody's coming back for it.`, () => { const n = rnd(10, 24) + 3 * jobLv(); S.cash += n; return `$${n}`; }, ''],
];
// the answer: three options, shuffled. Right: the source alone, and a bonus. Wrong: a crowd, and less pay
async function solve3() {
  const j = S.task, C = CASES[j.inv], P0 = JOB_PLACES[j.pl];
  const opts = shuffled(C.opts.map((t, i) => ({ t, ok: i === 0 })));
  log(`<b>${esc(C.q)}</b>${invInit(j).notes.map((n) => `<br>· ${noteText(j, n)}`).join('')}`);
  menu(C.q, opts.map((o) => ({ label: o.t, help: cluesSoFar(j), on: async () => {
    menu('', []);
    j.right = o.ok; save();
    log(o.ok ? `<b>${esc(C.right)}</b>` : `<em>${esc(C.wrong)}</em>`); sfx(o.ok ? 'up' : 'hurt');
    const foes = P0.foes, big = P0.big && S.lvl >= 8 ? P0.big : null;
    const ids = o.ok ? (big ? [big, pick(foes)] : [pick(foes), pick(foes)]) : (big ? [big, pick(foes), pick(foes)] : [pick(foes), pick(foes), pick(foes)]);
    await coldIn(P0, ids, !!big); await sleep(500);
    battle(ids, { ...jobFight(j), hpMul: o.ok ? 1 : 1.15, boss: !!big,
      onWin: () => { if (o.ok) j.reward = Math.round(j.reward * (realClues(j) >= CLUES_NEED ? 1.4 : 1.25)); else j.reward = Math.round(j.reward * 0.75); save(); jobDone3(); },
      onLose: () => { j.at = 0; j.right = null; comeTo(); save(); spend(2, `<em>You come to on a bench, soaked through, hours later. You still know what you know: the job is waiting.</em>`); },
      onFlee: () => jobHub3(`You back off and catch your breath. You know the answer now; it'll keep.`),
    });
  } })), 'choice');
}
// something's coming: a shape at the back of the picture, a sound, the dark closing in (dread.js). Witches don't bother
async function coldIn(P0, ids, big) {
  if (P0.witch) return sleep(700);
  dread(big ? 0.8 : 0.5, 900); sfx(big ? 'breath' : pick(['whisper', 'creak', ids.includes('child_spirit') ? 'giggle' : 'breath']));
  loom(ids[0], { at: [0.6 + Math.random() * 0.12, 0.84], h: big ? 0.58 : 0.42, ms: 900, dark: 0.96 });
  await sleep(big ? 2000 : 1200);
}
async function explore3() {
  menu('', []);
  const j = S.task, P0 = JOB_PLACES[j.pl], last = j.heavy && j.n === j.goal - 1;
  if (!last && Math.random() < 0.2) { // nothing to fight: something useful, or just the cold
    if (Math.random() < 0.25) return jobHub3('A cold draught from nowhere. Nothing there. You stare into the dark a little longer anyway.');
    const [t, give, what] = pick(FINDS), got = give(); sfx('up'); drawHud();
    return jobHub3(`${t} <b>Found: ${got || what}.</b>`);
  }
  const n = last ? 1 : Math.min(j.goal - j.n, pick(matesIn().length > 1 ? [2, 2, 3] : [1, 2, 2]));
  const ids = last ? [P0.big].concat(Array.from({ length: matesIn().length }, () => pick(P0.foes))) : Array.from({ length: n }, () => pick(P0.foes));
  log(last ? `The cold gets worse. Much worse. Whatever's been keeping the others here is close.` : pick(P0.cold));
  await coldIn(P0, ids, last);
  battle(ids, { ...jobFight(j), boss: last,
    onWin: () => {
      j.n = Math.min(j.goal, j.n + n); save();
      if (j.n >= j.goal) return jobDone3();
      jobHub3(P0.witch ? `${n > 1 ? 'They scatter' : 'She runs'} into the dark between the graves. <b>${j.n}/${j.goal}</b> sent running.` : `${n > 1 ? 'They fade' : 'It fades'} into cold smoke. <b>${j.n}/${j.goal}</b> laid to rest.`);
    },
    onLose: () => { j.at = 0; comeTo(); save(); spend(2, `<em>You come to on a bench, soaked through, hours later. The job is still waiting.</em>`); },
    onFlee: () => jobHub3(`You back off and catch your breath. The cold doesn't follow. Not yet.`),
  });
}
async function jobDone3() {
  const j = S.task, tip = perk('wren') ? Math.round(j.reward * 0.1) : 0; // Wren pays her sources
  S.task = null; S.cash += j.reward + tip; S.jobs3 = (S.jobs3 || 0) + 1; sfx('up'); save();
  await popup({ kicker: 'Mission complete', title: j.name, body: `${j.inv ? (j.right ? 'You worked it out, and Grenkov is impressed (he doesn\'t say so): a bonus on top. ' : 'You got there in the end, the hard way. Grenkov docks you a little for the mess. ') : ''}The place is quiet again. Mr. Grenkov pays you $${j.reward}${tip ? `, Wren sends $${tip} for "the tip-off"` : ''}, and the work itself is worth ${j.xp} XP.`, foot: `$${S.cash} in your pocket.` });
  gainXp(j.xp); drawHud(); save();
  spend(2, `Job done. <b>+$${j.reward + tip}</b>, <b>+${j.xp} XP</b>.`);
}

// ------------------------------------------------------------------ Blanche's, Purrsec's, home, and time off
async function visitShop3(who) {
  menu('', []); const cost = NEXT.only && NEXT.only() ? 0 : 1; // (getting ready takes no time)
  const d = await blackIn(1000); mapOff();
  if (who === 'blanche') {
    clearStage('clinic', { art: null }); setArt('blanche', 1);
    log(pick([`Blanche looks up from a stack of files. "${esc(S.name)}! Come in, come in. Sit. Are you hurt? Show me."`, `The office smells of coffee and antiseptic. "There's my favourite neophyte," Blanche says.`, `"Sweetheart! You look tired. Are you eating?"`]), true);
    blackOut(d, 1200, false);
    if (blancheHurt()) { await sleep(900); if (view.art !== 'blanche') return; blancheHeal(); } // she doesn't wait to be asked
    blancheShop(() => spend(cost));
  } else {
    clearStage('parlour', { art: null }); setArt('purrshop', 1);
    log(pick([`Purrsec doesn't look up. "You again. Browse."`, `The keyboard clatter stops for exactly one second. "Hi. Don't drip on anything."`, `"Look who swore an oath. Prices are the same. Browse."`]), true);
    blackOut(d, 1200, false);
    purrShop(() => spend(cost));
  }
}
// affection: each time together is a heart. The one that brings you to 5 is their first
// affection event, which opens the hearts up to 10
const AFF_EVENT = 5;
const affMax = (who) => (S.affEv[who] ? 10 : AFF_EVENT - 1); // time together stops at 4 until the event
const affNext = (who) => (S.aff[who] || 0) === AFF_EVENT - 1 && !S.affEv[who]; // their event is next...
const affNow = (who) => affNext(who) && S.day.t === AFF_T[who]; // ...and this is its time of day
// when each event happens: Isabella runs at dawn, Grenkov, Blanche, Wren and John in the afternoon, Kaz, Purrsec, Billy and Winnie at night
const AFF_T = { isabella: 0, grenkov: 1, blanche: 1, wren: 1, john: 1, kaz: 2, purrsec: 2, billy: 2, winnie: 2 };
// what each first event earns you, for good: Grenkov an extra mission on his board, Blanche and
// Purrsec a discount at their shops, Kaz more cash from won fights, Isabella more XP from them
const PERK = { grenkov: 'One more mission on his board every day.', blanche: '10% off everything at her shop.', purrsec: '10% off everything at her store.', kaz: '+15% cash from every fight you win.', isabella: '+15% XP from every fight you win.', wren: '+10% on every mission\'s pay: she pays her sources, and she\'s decided you\'re one.', billy: '+20% damage with punches, kicks and every other unarmed strike.' , winnie: 'She hears about every witch party in town: the whole party does 20% more damage to witches.', john: 'He prays for you, and doesn\'t mention it: eidolons, terans and daemons do 10% less damage to the whole party.' };
const perk = (who) => !!(S && S.affEv && S.affEv[who] && !FREE);
const priceAt = (who, p) => (perk(who) ? Math.round(p * 0.9) : p);
const AFF_WHERE = { grenkov: 'a china shop in Old Town', isabella: 'the park', blanche: 'a café on Stillwater Lane', kaz: 'a comedy club downtown', purrsec: 'her basement', wren: 'a café terrace in Old Town', billy: 'his dojo downtown', winnie: 'her flat' }; // (John's is a street: he doesn't stop anywhere)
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
  clearStage('room', { art: null }); setArt(null, 1); log(who === 'john' ? 'Old Town, in the afternoon.' : `With ${name}, at ${AFF_WHERE[who]}.`, true);
  blackOut(d, 1400, false); await sleep(900);
  await playParts(P.affEv[who]());
  vnHide(); menu('', []);
  S.day.mate.done = 1; S.affEv[who] = 1; S.aff[who] = AFF_EVENT;
  if (who === 'grenkov') S.day.offers.push(makeJob(pick(jobPlaces().filter((k) => !S.day.offers.some((o) => o.pl === k)))));
  save();
  await popup({ kicker: 'Closer', title: name, html: `${hearts(who)}<br>A side of ${esc(name)} you hadn't seen. You can grow closer still: up to ten hearts now.<br><br><b>From now on:</b> ${PERK[who]}`, stamp: '♥' });
  spend(1);
}
// from their first event on, you can ask any of them to meet up (from the Bonds contacts, on the map):
// a period of the day, once a day each. Grenkov has no phone, so you knock, and not at night
function meetWhy(who) {
  if (awayNow().includes(who)) return `${MATE_NAME[who]} has something to do today. Leave ${MATE_HIM[who]} be.`;
  if (NEXT.only && NEXT.only()) return 'Not today. There\'s too much to get ready.'; // (that morning costs no time, so there's none to spend)
  if (!S.affEv[who]) return `Grow closer to ${MATE_NAME[who]} first.`;
  if (!S.day || !$('.cmap') || $('.popup')) return 'Open your phone on the city map to meet up.';
  if (who === 'grenkov' && S.day.t === 2) return 'Mr. Grenkov is asleep. Knock in the morning.';
  if ((S.day.met || []).includes(who) || (S.day.mate && S.day.mate.who === who && S.day.mate.done)) return `You've already seen ${MATE_HIM[who]} today.`;
  return '';
}
function meetUp(who) {
  if (meetWhy(who)) return;
  closeMenu();
  const m = S.day.mate && S.day.mate.who === who ? S.day.mate // already out on the map today: that's where you meet
    : { who, spot: pick(MAP_SPOTS.map((_, i) => i).filter((i) => i !== (S.day.mate && S.day.mate.spot))), done: 0 };
  m.invited = 1;
  hangout(m);
}
const hearts = (who) => { const a = S.aff[who] || 0, mx = affMax(who); return `<span class="hearts">${'♥'.repeat(Math.min(mx, a))}${'♡'.repeat(Math.max(0, mx - a))}</span>`; };
async function hangout(m = S.day.mate) {
  const sp = MAP_SPOTS[m.spot], night = S.day.t === 2, name = MATE_NAME[m.who];
  if (affNow(m.who)) return affEvent(m.who);
  menu('', []);
  const d = await blackIn(1200); mapOff();
  clearStage('avenue', { art: null }); setArt(night ? sp[4] : sp[3], 1);
  log(`${cap(spotAt(m.spot))}, with ${name}.`, true);
  blackOut(d, 1400, false); await sleep(1200);
  const scenes = P.hangs[m.who], prev = S.hang[m.who], k = pick(scenes.map((_, i) => i).filter((i) => i !== prev || scenes.length < 2));
  S.hang[m.who] = k;
  await talk([...(m.invited ? P.meetUp[m.who](sp[2]) : [['narr', '', `You find ${name} ${spotAt(m.spot)}.`]]), ...scenes[k]()]);
  vnHide(); menu('', []);
  const gain = m.x2 && !affNext(m.who) ? 2 : 1;
  m.done = 1; if (m.invited) S.day.met = (S.day.met || []).concat(m.who);
  S.aff[m.who] = Math.min(affMax(m.who), (S.aff[m.who] || 0) + gain); save();
  const a = S.aff[m.who], top = a >= affMax(m.who);
  await popup({ kicker: 'Time together', title: name, html: `${hearts(m.who)}<br>${top ? `You and ${esc(name)} are as close as you can be, for now.` : affNext(m.who) ? `You and ${esc(name)} are a little closer. ${esc(eventHint(m.who))}: find ${MATE_HIM[m.who]} in the <b>${PERIODS[AFF_T[m.who]][0]}</b>.` : `You and ${esc(name)} are ${gain > 1 ? '<b>a lot</b>' : 'a little'} closer.`}`, stamp: gain > 1 ? '♥♥' : '♥' });
  spend(1);
}
async function homeVisit() {
  const v = await popup({ kicker: 'Home', title: 'Your place', body: 'A couch, a bowl, and a lock that mostly works.', foot: `⏱ A rest takes the ${periodName()}, ${afterK(1)}. Calling it a day ends it here.`,
    buttons: [{ label: 'Rest a while', primary: true, value: 'rest' }, { label: 'Call it a day', value: 'sleep' }, { label: 'Not now', value: null }] });
  if (v === 'rest') { fullHeal(); drawHud(); return spend(1, `You nap on the couch for a few hours. <b>Full HP and SP.</b>`); }
  if (v === 'sleep') { menu('', []); S.day.t = 3; save(); return endDay(); }
}
// the day's over: home, to sleep; and the next one starts on the couch
async function endDay(under) { // under: the black that's already up
  menu('', []);
  const d = under || await blackIn(1500); mapOff();
  if (!S.seen.wren) { // the first night home: Wren Calloway, who's been following you for three days
    clearStage('alley', { art: null }); setArt('nightcity', 1); log('On the way home.', true);
    blackOut(d, 1600, false); await sleep(1300);
    await talk(P.wrenMeet()); await ask('What do you tell her?', P.wrenMeetAsk()); await talk(P.wrenMeetEnd());
    vnHide(); menu('', []); S.seen.wren = 1; save();
    await popup({ kicker: 'New contact', title: 'Wren Calloway', html: 'Raincourt Courier. She\'s on your phone now (☰ → Bonds), and she\'ll turn up around the city like the others.<br><br>Whatever you do, don\'t tell her what you really do.', stamp: '✎' });
  } else {
    const night = NEXT.night && NEXT.night(); // the story may have something for tonight
    clearStage('room', { art: null }); setArt('home', 1); log('', true);
    blackOut(d, 1600, false); await sleep(1300);
    if (night) await night(); else await talk(P.dayEnd());
    vnHide(); menu('', []);
  }
  const e = await blackIn(2200);
  const carry = Math.max(0, S.day.t - 3);
  const lapsed = S.task && S.task.urgent && !S.task.at ? S.task : null; // an urgent job not started: Grenkov gives it to someone else
  if (lapsed) S.task = null;
  S.day = newDay(S.day.n + 1, carry); S.day.home = 1; fullHeal(); drawHud(); save();
  await sleep(1200);
  if (lapsed) S.seen.lapsed = lapsed.name.replace(/^Urgent: /, '');
  wakeUp3(e);
}
// the third morning out: a café in the commercial district, and Billy Keane behind the counter (no time spent)
async function billyMeet() {
  const d = await blackIn(1200); mapOff();
  clearStage('avenue', { art: null }); setArt('avenue', 1); log('The commercial district.', true);
  blackOut(d, 1400, false); await sleep(1100);
  await talk(P.billyMeet()); await ask('What do you tell him?', P.billyMeetAsk()); await talk(P.billyMeetEnd());
  vnHide(); menu('', []); S.seen.billy = 1; save();
  await popup({ kicker: 'New contact', title: 'Billy Keane', html: 'Bready or Not, and karate. He\'s on your phone now (☰ → Bonds), and he\'ll turn up around the city like the others.<br><br>No time spent: it\'s still the morning.', stamp: '☕' });
}
async function wakeUp3(dark) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  if (S.day.t >= 3) return endDay(dark); // closed in the evening, with the day already over: the night first, and then the morning
  clearStage('room', { art: null });
  const art = pick(['morning', 'cereal']); setArt(art, 1);
  log(`<b>Day ${S.day.n} · ${PERIODS[S.day.t][1]}.</b>`, true);
  if (dark) { blackOut(dark, 1800, false); await sleep(1500); await talk((NEXT.wake && NEXT.wake()) || P.wake3(art, S.day.t)); vnHide(); }
  if (S.seen.lapsed) { const nm = S.seen.lapsed; delete S.seen.lapsed; save(); await popup({ kicker: 'A note under the door', title: 'Too late', body: `"${nm}" couldn't wait, so it went to somebody else. Mr. Grenkov's handwriting, very neat, very disappointed.` }); }
  if (S.chStep === 'out' && trainReady()) { // the eighth morning: no time for anything else
    await popup({ kicker: `Day ${S.day.n}`, title: 'Seven days are up', body: 'Mr. Grenkov said the eighth day. You head straight for 9 Lantern Row.', stamp: '!' });
    return laundryDay();
  }
  if (S.chStep === 'roam' && S.day.n >= CALL_DAY) await strangerCall(); // three days on: a number you don't know
  if (S.chStep === 'roam2' && S.day.t === 0 && S.day.n >= S.r2 + JOHN_AFTER) return johnDay(); // a week after the revenant: to Grenkov's, for work
  if (S.chStep === 'roam3' && S.day.t === 0) return johnBack(); // (a save from before the story went on: the Quarter is empty now)
  if (rankDue()) return rankCall(); // chapter 4: Blanche, about the girl
  if (NEXT.morning && await NEXT.morning()) return;
  if (newStock() && !S.seen.stock) await stockCalls(); // after the Infant Revenant: Blanche and Purrsec ring
  menu('Home', [{ label: 'Head out', help: 'Out into Raincourt.', on: async () => {
    menu('', []); S.day.home = 0; save();
    if (S.day.n >= 3 && !S.seen.billy) await billyMeet(); // the third morning: coffee, and a new friend
    const e = await blackIn(1000); cityMap(); blackOut(e, 1200, false);
  } }]);
  quitOk = true;
}

// ------------------------------------------------------------------ the map
function mapOff() { const m = $('.cmap'); if (m) m.remove(); }
function cityMap(msg) {
  vnHide();
  if (!$('.log')) gameLayout(); else drawHud();
  if (!S.day) S.day = newDay(1);
  if (S.day.t >= 3) return endDay(); // the day was over already (a save from the way home)
  if (S.task && S.task.at) return jobHub3(); // mid-mission (from a save)
  if (NEXT.shut && NEXT.shut()) return wakeUp3(); // the story has the days to itself
  if (S.chStep === 'out' && trainReady()) return laundryDay(); // the eighth day, after a job that ran into it
  if (!(NEXT.only && NEXT.only()) && ilmGiftNow()) return ilmGift(); // Gus, outside the Drowned Rat, with a deck of cards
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
const PIN_CROP = { vellgate: ['nightcity', 0.5, 0.55, 1.6], grenkov: ['missions', 0.82, 0.15, 3.4], blanche: ['blanche', 0.81, 0.16, 3.4], purrsec: ['purrshop', 0.66, 0.29, 3.2], home: ['morning', 0.25, 0.42, 3], homeN: ['home', 0.28, 0.38, 3], rat: ['barbg', 0.325, 0.38, 2.1] };
// the weather over the map: rain streaks, a sun flare (a moon glow at night), or cloud shadows drifting by
function mapWeather(cv) {
  if (!cv) return;
  const w = wx(), night = S.day.t === 2, dpr = Math.min(2, window.devicePixelRatio || 1);
  const drops = Array.from({ length: 300 }, () => [Math.random(), Math.random(), 0.6 + Math.random() * 0.8]);
  const clouds = Array.from({ length: 6 }, (_, i) => [Math.random(), 0.1 + Math.random() * 0.8, 0.18 + Math.random() * 0.16, 0.5 + Math.random() * 0.8, i]);
  let last = performance.now();
  const frame = (t) => {
    if (!cv.isConnected) return;
    const W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const x = cv.getContext('2d'), dt = Math.min(50, t - last) / 1000; last = t;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    if (w === 'rain') {
      x.fillStyle = night ? 'rgba(20,30,60,0.25)' : 'rgba(55,70,100,0.30)'; x.fillRect(0, 0, W, H);
      x.strokeStyle = night ? 'rgba(180,200,240,0.6)' : 'rgba(235,242,255,0.7)'; x.lineWidth = 1.3; x.beginPath();
      drops.forEach((d) => { d[1] += d[2] * dt * 1.4; d[0] -= d[2] * dt * 0.18; if (d[1] > 1.05) { d[1] = -0.05; d[0] = Math.random() * 1.1; } if (d[0] < -0.05) d[0] += 1.1;
        const px = d[0] * W, py = d[1] * H, l = 12 + d[2] * 16; x.moveTo(px, py); x.lineTo(px + l * 0.13, py - l); });
      x.stroke();
    } else if (w === 'cloud') {
      x.fillStyle = night ? 'rgba(10,10,25,0.12)' : 'rgba(40,45,60,0.10)'; x.fillRect(0, 0, W, H);
      clouds.forEach((c) => {
        c[0] += c[3] * dt * 0.012; if (c[0] > 1.4) { c[0] = -0.4; c[1] = 0.1 + Math.random() * 0.8; }
        const cx = c[0] * W, cy = c[1] * H, r = c[2] * W;
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(10,15,30,${night ? 0.25 : 0.45})`); g.addColorStop(0.6, `rgba(10,15,30,${night ? 0.12 : 0.22})`); g.addColorStop(1, 'rgba(10,15,30,0)');
        x.save(); x.translate(cx, cy); x.scale(1.6, 0.8); x.translate(-cx, -cy); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore();
      });
    } else if (!night) { // sun: warm light from the top right, a slow flare across the map
      const p = 0.5 + 0.5 * Math.sin(t / 2600), sx = W * 0.92, sy = H * 0.06;
      x.globalCompositeOperation = 'screen';
      let g = x.createRadialGradient(sx, sy, 0, sx, sy, W * 0.55); g.addColorStop(0, `rgba(255,230,160,${0.55 + 0.1 * p})`); g.addColorStop(0.25, 'rgba(255,200,120,0.18)'); g.addColorStop(1, 'rgba(255,200,120,0)');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      [[0.25, 0.06, '255,240,200'], [0.45, 0.035, '200,230,255'], [0.62, 0.05, '255,210,160'], [0.8, 0.02, '255,255,255']].forEach(([k, r, c]) => {
        const fx = sx + (W * 0.5 - sx) * k * 2, fy = sy + (H * 0.55 - sy) * k * 2, rr = r * W * (0.9 + 0.2 * p);
        g = x.createRadialGradient(fx, fy, 0, fx, fy, rr); g.addColorStop(0, `rgba(${c},0.22)`); g.addColorStop(0.7, `rgba(${c},0.08)`); g.addColorStop(1, `rgba(${c},0)`);
        x.fillStyle = g; x.beginPath(); x.arc(fx, fy, rr, 0, Math.PI * 2); x.fill();
      });
      x.globalCompositeOperation = 'source-over';
    } else { // a clear night: moonlight
      const g = x.createRadialGradient(W * 0.1, H * 0.05, 0, W * 0.1, H * 0.05, W * 0.5); g.addColorStop(0, 'rgba(190,210,255,0.22)'); g.addColorStop(1, 'rgba(190,210,255,0)');
      x.globalCompositeOperation = 'screen'; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
// the old man from Hollin Road, by the fountain: a thank-you, and his coat
async function oldMan3() {
  menu('', []);
  const d = await blackIn(1200); mapOff();
  clearStage('avenue', { art: null }); setArt('cityday', 1); log('The fountain in the park.', true);
  blackOut(d, 1400, false); await sleep(1000);
  await talk(P.oldMan3());
  vnHide(); menu('', []);
  S.seen.oldman3 = 1; S.inv.old_coat = (S.inv.old_coat || 0) + 1; save();
  const on = await popup({ kicker: 'A gift', title: 'The old man\'s coat', body: `${statLine('old_coat')}.`, foot: 'Torso. You can change it any time from the Party menu.',
    buttons: [{ label: 'Put it on', primary: true, value: true }, { label: 'Keep it in the bag', value: false }] });
  if (on) equip('hero', 'torso', 'old_coat');
  spend(1, 'You leave him by the fountain, with the pigeons.');
}
function drawMap() {
  mapOff();
  const t = S.day.t, night = t === 2, m = S.day.mate, j = S.task, sleepy = night;
  const pins = [
    mapPin('home', MAP_FIXED.home, 'Home', '#7ddc6a'),
    mapPin('blanche', MAP_FIXED.blanche, awayNow().includes('blanche') ? 'Closed' : 'Blanche\'s', '#6fb4ff', awayNow().includes('blanche') ? ' off' : ''),
    mapPin('purrsec', MAP_FIXED.purrsec, 'Purrsec\'s', '#b48cff'),
    mapPin('grenkov', MAP_FIXED.grenkov, sleepy ? 'Asleep' : 'Grenkov\'s', '#f2c14e', sleepy ? ' off' : ''),
  ];
  if (S.ilm && night && !(j && j.pl === 'bar')) pins.push(mapPin('rat', MAP_FIXED.rat, 'The Drowned Rat', '#d98a4a'));
  if (S.chStep === 'caller' && night) pins.push(mapPin('vellgate', MAP_SPOTS[VELLGATE], 'The Vellgate', '#ffb86b', ' hot')); // where she said she'd be
  if (j) pins.push(mapPin('job', JOB_PLACES[j.pl].pin, 'Mission', '#ff6a5a', ' hot'));
  if (folkHere()) { const e = ENCOUNTERS[S.day.folk.id]; pins.push(mapPin('folk', spotPin(S.day.folk.spot), encLabel(e), '#d9b98a', ' hot')); }
  if (oldManToday()) pins.push(mapPin('oldman', MAP_SPOTS[OLDMAN_SPOT], 'The old man', '#e8d7b0', ' hot'));
  if (m && !m.done && !(night && m.who === 'grenkov')) pins.push(mapPin('mate', spotPin(m.spot), MATE_NAME[m.who], '#ff8fc8', ' hot'));
  const more = NEXT.pins ? NEXT.pins() : []; more.forEach((p) => pins.push(mapPin(p.key, p.at, p.label, p.color, ' hot')));
  const only = NEXT.only && NEXT.only(); if (only) pins.splice(0, pins.length, ...pins.filter((h) => only.some((k) => h.includes(`data-k="${k}"`)))); // the story leaves only these open
  const el = document.createElement('div');
  el.className = 'cmap ' + PERIODS[t][0];
  el.innerHTML = `<div class="board"><img src="${(A.img[night ? 'art_map_night' : 'art_map_day'] || {}).src || ''}" alt="The map of Raincourt"><canvas class="wx"></canvas>${pins.join('')}</div>
    <button class="pbtn" title="Your party"><span class="pfs"></span><b>Party</b></button><button class="qbtn" title="How the map works">?</button>
    <div class="clock"><img src="${A.url(A.img['ic_' + PERIODS[t][0]])}" alt=""><div><b>${PERIODS[t][1]}</b><small>Day ${S.day.n} · ${WEATHER[wx()][0]} ${wxName()}</small>${clockNote()[0] ? `<em class="${clockNote()[1] ? 'now' : ''}">${clockNote()[0]}</em>` : ''}</div></div>`;
  stage.wrap.append(el); if (NEXT.map) NEXT.map(el);
  // the pictures in the pins, once they have a size
  const size = el.querySelector('.ic').clientWidth || 48;
  el.querySelectorAll('.pin').forEach((b) => {
    const k = b.dataset.k, ic = b.querySelector('.ic');
    if (k === 'mate') { const cv = document.createElement('canvas'); ic.append(cv); pixelCanvas(cv, A.face(mateFace(m.who), m.who), size * 0.92); ic.classList.add('face');
      const a = S.aff[m.who] || 0; if (affNow(m.who)) b.querySelector('.ico').insertAdjacentHTML('beforeend', '<i class="bd gold">♥!</i>'); else if (m.x2 && !affNext(m.who)) b.querySelector('.ico').insertAdjacentHTML('beforeend', '<i class="bd love x2">♥×2</i>'); else if (a) b.querySelector('.ico').insertAdjacentHTML('beforeend', `<i class="bd love">♥${a}</i>`); return; }
    if (k === 'folk') { const e = ENCOUNTERS[S.day.folk.id], cv = document.createElement('canvas'); ic.append(cv); pixelCanvas(cv, A.face(e.mood, 'npc_' + e.who), size * 1.45); ic.classList.add('face', 'folk'); b.querySelector('.ico').insertAdjacentHTML('beforeend', '<i class="bd">?</i>'); return; }
    if (k === 'oldman') { const cv = document.createElement('canvas'); ic.append(cv); pixelCanvas(cv, A.face('smile', 'oldman'), size * 0.92); ic.classList.add('face'); return; }
    const [key, fx, fy, z] = k === 'job' ? [JOB_PLACES[j.pl].art, 0.5, 0.5, 1.5] : (more.find((p) => p.key === k) || {}).crop || PIN_CROP[k === 'home' && night ? 'homeN' : k];
    const im = A.img['art_' + key]; if (!im || !im.width) return;
    const h = size * z, w = (h * im.width) / im.height;
    Object.assign(ic.style, { backgroundImage: `url("${im.src}")`, backgroundSize: `${w}px ${h}px`, backgroundPosition: `${clamp(size / 2 - fx * w, size - w, 0)}px ${clamp(size / 2 - fy * h, size - h, 0)}px` }); // never past the picture's edge
    const mine = more.find((p) => p.key === k); if (mine) b.querySelector('.ico').insertAdjacentHTML('beforeend', `<i class="bd">${mine.badge}</i>`);
    if (k === 'job') b.querySelector('.ico').insertAdjacentHTML('beforeend', '<i class="bd">!</i>');
    if (k === 'grenkov' && sleepy) b.querySelector('.ico').insertAdjacentHTML('beforeend', '<i class="bd zz">z</i>');
    if (k === 'vellgate') b.querySelector('.ico').insertAdjacentHTML('beforeend', '<i class="bd gold">?</i>');
  });
  el.querySelectorAll('.pin').forEach((b) => b.addEventListener('click', () => { sfx('blip'); mapGo(b.dataset.k); }));
  mapWeather(el.querySelector('canvas.wx'));
  // the party button: your face and theirs
  const fs = el.querySelector('.pbtn .pfs');
  [['smile', 'hero']].concat(partyNow().map((id) => [D.ALLIES[id].faces[0], D.ALLIES[id].sheet])).forEach(([mood, sh]) => { const cv = document.createElement('canvas'); fs.append(cv); pixelCanvas(cv, A.face(mood, sh), 40); });
  el.querySelector('.pbtn').addEventListener('click', () => { if (!$('.popup')) partyPick(drawMap); });
  el.querySelector('.qbtn').addEventListener('click', () => { if (!$('.popup')) guide3(); });
}
async function mapGo(k) {
  if ($('.popup') || S.day.t > 2 || $('.titlecard:not(.gone)')) return; // (the day's over, or it's already going dark: on the way somewhere)
  const t = S.day.t, per = periodName();
  const ask = async (title, body, go, label = 'Go', foot = costFoot(1)) => { if (await popup({ kicker: PERIODS[t][1], title, body, foot, buttons: [{ label, primary: true, value: true }, { label: 'Not now', value: false }] })) go(); };
  if (NEXT.go && NEXT.go(k)) return;
  if (k === 'home') return homeVisit();
  if (k === 'grenkov') {
    if (t === 2) return popup({ kicker: '9 Lantern Row', title: 'Lights out', body: 'The windows at number 9 are dark. Mr. Grenkov goes to bed early, and he does not take visitors in his nightshirt. Come back in the morning.' });
    return visitGren3();
  }
  if (k === 'blanche' && awayNow().includes('blanche')) return popup({ kicker: '14 Stillwater Lane', title: 'Closed', body: 'There\'s a card in the window, in very neat handwriting. "Back tomorrow. If you\'re bleeding, go home, lie down and put your feet up. B."' });
  if (k === 'blanche') return ask('Blanche\'s office', `14 Stillwater Lane. Supplies, holy water, and free patching up. Takes the ${per}.`, () => visitShop3('blanche'));
  if (k === 'purrsec') return ask('Purrsec\'s', `Downtown, next to the bus stop. Weapons and gear, no questions. Takes the ${per}.`, () => visitShop3('purrsec'));
  if (k === 'job') return ask(S.task.name, `${JOB_PLACES[S.task.pl].where}. ${S.task.txt} ${S.task.n ? `${S.task.n}/${S.task.goal} done. ` : ''}Takes ${jobCost()}. Once you're there, no leaving until it's done.${S.task.pl === 'bar' && S.ilm ? ' No cards there until it\'s quiet again.' : ''}`, goJob3, 'Take the job', `⏱ Takes ${jobCost()}, ${afterK(2)}.   💰 Pays $${S.task.reward} and ${S.task.xp} XP.${S.task.urgent ? '   ⚠ Today only.' : ''}`);
  if (k === 'folk') return folkGo();
  if (k === 'rat') return ask('The Drowned Rat', `The back table, and a game of Ilmondo. ${S.ilm.w + S.ilm.l ? `You've won ${S.ilm.w} and lost ${S.ilm.l}.` : 'Gus said he\'d teach you.'} A game takes the night; looking in doesn't.`, ratVisit, 'Go in', '⏱ Free to look in. A game takes the night.');
  if (k === 'vellgate') return vellgate();
  if (k === 'oldman') return ask('The old man', `By the fountain in the park, on a bench: the old man from Hollin Road. He looks like he's waiting for someone. Spend the ${per} with him?`, oldMan3, 'Go and say hello');
  if (k === 'mate') { const m = S.day.mate; if (m.x2 && !affNext(m.who)) return ask(MATE_NAME[m.who], `${MATE_NAME[m.who]} is ${spotAt(m.spot)}, and in a great mood today. Time together counts double today: two hearts instead of one. Spend the ${per} with ${MATE_HIM[m.who]}?`, hangout, 'Spend time'); return ask(MATE_NAME[m.who], affNow(m.who) ? `${m.who === 'john' ? 'John is walking through Old Town, and he isn\'t about to stop. You could go along.' : `${MATE_NAME[m.who]} has something in mind today, and wants you along. A special one.`} Spend the ${per} with ${MATE_HIM[m.who]}?` : affNext(m.who) ? `${MATE_NAME[m.who]} is ${spotAt(m.spot)}. ${esc(eventHint(m.who))}, but ${m.who === 'john' ? 'that\'s in' : 'it\'s for'} the ${PERIODS[AFF_T[m.who]][0]}. Spend the ${per} with ${MATE_HIM[m.who]} anyway? (No heart this time.)` : `${MATE_NAME[m.who]} is ${spotAt(m.spot)}, and has a little time. Spend the ${per} with ${MATE_HIM[m.who]}?`, hangout, 'Spend time'); }
}

// ------------------------------------------------------------------ the party: you and up to two exorcists
const PARTY_IDS = ['isabella', 'kaz', 'grenkov', 'blanche'];
const awayNow = () => (NEXT.away && S.fin && S.day ? NEXT.away() : []); // who the story has kept busy for the day
const partyIds = () => PARTY_IDS.concat(S.seen && S.seen.witches ? ['winnie'] : [], S.seen && S.seen.johnIn ? ['john'] : [], S.seen && S.seen.sayuIn ? ['sayu'] : []).filter((id) => !awayNow().includes(id)); // Winnie, once you've hunted witches with her; John, once chapter 3 is over; Sayu, after the Town Hall
const ALLY_GEAR = { isabella: { weapon: 'colada' }, kaz: { weapon: 'thorn_bat' }, grenkov: { weapon: 'grenkov_cane' }, blanche: { weapon: 'blanche_scalpel' }, winnie: { weapon: 'witchbreaker' } };
// a good pair for each oath: between the three of you, most principles are beaten, and what beats you, they beat
const STARTER = { harmonia: ['kaz', 'blanche'], kratos: ['kaz', 'blanche'], genesis: ['kaz', 'grenkov'], gnosis: ['isabella', 'grenkov'], apeiron: ['grenkov', 'blanche'], metanoia: ['isabella', 'blanche'] };
const partyNow = () => matesIn().map(idOf);
// who stands beside you: their gear is kept for when they're back, and so are their wounds (S.sore, until everybody's put right: fullHeal())
function applyParty(ids) {
  const sore = S.sore = S.sore || {}; matesIn().forEach((w) => (sore[idOf(w)] = S[w]));
  if (S.allyId && S.eq.ally) { S.gear = S.gear || {}; S.gear[S.allyId] = S.eq.ally; }
  S.ally = null; dropAlly2();
  ids.slice(0, 2).forEach((id, i) => {
    const w = i ? 'ally2' : 'ally';
    setAlly(id, ALLY_GEAR[id], w);
    joinAlly(w);
    if (sore[id]) { S[w].hp = Math.min(S[w].hp, sore[id].hp); S[w].sp = Math.min(S[w].sp, sore[id].sp); delete sore[id]; }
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
// back(): once it's closed. head: other words for the top of it (kicker, title), when somebody's waiting for you to choose; and must: who's coming whatever you say
function partyPick(back, head) {
  const must = (head && head.must) || [], fill = (l) => must.concat(l.filter((id) => partyIds().includes(id) && !must.includes(id))).slice(0, 2);
  let sel = fill(partyNow());
  const me = S.oath, rec = fill(STARTER[me] || []).filter((id) => partyIds().includes(id));
  const card = (id) => {
    const a = D.ALLIES[id], same = a.pr === me, helps = me && D.weakTo(me).some((w) => D.BEATS[a.pr].includes(w));
    const note = must.includes(id) ? '<b class="sure">Coming with you.</b>' : same ? `<em>Same principle as you: what beats you beats ${a.his === 'his' ? 'him' : 'her'} too.</em>` : helps ? `<b>Beats what beats you.</b>` : '';
    const skills = a.skills.map((k) => D.ALLY_SKILLS[k]).filter(oathReady).map((k) => k.name).join(' · ');
    return `<span role="button" class="pm${sel.includes(id) ? ' on' : ''}${rec.includes(id) ? ' rec' : ''}${must.includes(id) ? ' must' : ''}" data-id="${id}"><canvas></canvas><span class="nm">${a.name}${rec.includes(id) ? ' <i>★</i>' : ''}</span><span class="pr">${prIcon(a.pr)} ${prName(a.pr)}</span><span class="skl">${skills}</span><span class="nt">${note}</span></span>`;
  };
  const html = `<span class="ppick${partyIds().length > 6 ? ' seven' : partyIds().length > 5 ? ' six' : ''}">${partyIds().map(card).join('')}</span><span class="pverd"></span>${me ? `<span class="prec">★ Suggested for a ${prIcon(me)} ${prName(me)} oath: <b>${rec.map((id) => D.ALLIES[id].name).join(' and ')}</b>. Only a suggestion: take whoever you like.</span>` : ''}`;
  const p = popup({ kicker: 'You and up to two more', title: 'Your party', ...head, must: undefined, html, buttons: [{ label: 'Done', primary: true, value: 'done' }].concat(rec.length ? [{ label: '★ Suggested', value: 'rec' }] : []).concat(head ? [] : [{ label: 'Cancel', value: null }]) });
  const el = [...document.querySelectorAll('.popup')].pop(); el.classList.add('wide');
  const verdict = () => { el.querySelector('.pverd').innerHTML = sel.length ? `<b>${['You'].concat(sel.map((id) => D.ALLIES[id].name)).join(', ')}.</b> ${partyVerdict(sel)}${must.length && sel.length < 2 ? ' There\'s room for one more.' : ''}` : 'Just you. Pick up to two.'; };
  el.querySelectorAll('.pm').forEach((b) => {
    const id = b.dataset.id; pixelCanvas(b.querySelector('canvas'), A.face(D.ALLIES[id].faces[0], D.ALLIES[id].sheet), 52);
    b.addEventListener('click', (e) => {
      e.stopPropagation(); sfx('blip');
      if (must.includes(id)) return; // no use arguing
      if (sel.includes(id)) sel = sel.filter((x) => x !== id); else { sel.push(id); if (sel.length > 2) sel.splice(must.length, 1); }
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
  ['[data-k="grenkov"]', 'Mr. Grenkov\'s', 'Missions. Looking at his board <b>costs no time</b>. Doing a mission takes <b>two</b> periods, and you see it through once you\'re there. His door shuts at nightfall (no board, no visits), but a mission you already have can still be done at night: it eats the night <b>and</b> the next morning, and he comes along if he\'s in your party.'],
  ['[data-k="blanche"]', 'Blanche\'s office', 'One period. Free patching up, and new stock now you\'ve sworn: <b>holy water blessed in each principle</b> (it burns spirits its principle beats), stronger salves and tonics.'],
  ['[data-k="purrsec"]', 'Purrsec\'s', 'One period. New stock for sworn exorcists: <b>principle weapons</b> and a <b>warded</b> set of gear. Dearer, and worth it.'],
  ['[data-k="mate"]', 'Friends', 'Some days, one of the others has a little free time: a pink pin. Spending a period with them brings you closer <span class="hearts">♥</span>. Something happens when you\'re close enough.'],
  ['[data-k="home"]', 'Home', 'Rest for a period to get back to full, or call it a day early.'],
  ['.pbtn', 'Your party', () => `You don\'t have to go alone any more. Take up to <b>two</b> exorcists: ${partyIds().map((id) => MATE_NAME[id]).join(', ')}. Principles matter in a fight, so there\'s a ★ suggested pair for your oath, but it\'s only a suggestion: pick the people you like.`],
];
async function guide3(i = 0) {
  document.querySelectorAll('.cmap .spot').forEach((e) => e.classList.remove('spot'));
  if (i >= GUIDE.length) return;
  const [sel, title, html] = GUIDE[i], last = i === GUIDE.length - 1;
  if (sel) document.querySelectorAll('.cmap ' + sel.split(',').join(',.cmap ')).forEach((e) => e.classList.add('spot'));
  if (sel && !document.querySelector('.cmap .spot')) return guide3(i + 1); // nothing to point at today
  const v = popup({ kicker: `Guide · ${i + 1}/${GUIDE.length}`, title, html: typeof html === 'function' ? html() : html, buttons: last ? [{ label: 'Pick my party', primary: true, value: 'party' }, { label: 'Later', value: 'end' }] : [{ label: 'Next', primary: true, value: 'next' }, { label: 'Skip', value: 'end' }] });
  const el = [...document.querySelectorAll('.popup')].pop(), at = document.querySelector('.cmap .spot');
  el.classList.add('guide');
  if (at) { const r = at.getBoundingClientRect(); el.classList.add(r.left + r.width / 2 < innerWidth / 2 ? 'right' : 'left'); }
  if (await v === 'next') return guide3(i + 1);
  document.querySelectorAll('.cmap .spot').forEach((e) => e.classList.remove('spot'));
  if (await v === 'party') return partyPick(drawMap);
}
