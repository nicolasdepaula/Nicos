// Downtown Exorcist · js/game/townsfolk.js
// The townsfolk: people around Raincourt who turn up on the city map now and then (chapter 3 on).
// At most one a day, only in their own times of day. Stopping to talk takes no time at all.
// Their faces: assets/npcs (tools/build_npcs.py). Their lines: P.folk (dialogue.js).
// S.folk: how many times you've met each encounter. S.day.folk: today's ({ id, spot, done }) or null.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// who they are: their name, and a few words for the codex of faces
const FOLK = {
  dani: 'Dani', rosa: 'Rosa', tobi: 'Tobi', marco: 'Marco', jess: 'Jess', carmen: 'Carmen', walt: 'Walt', theo: 'Theo', kit: 'Kit',
  edith: 'Edith', rook: 'The young man in the beanie', mia: 'Mia', sal: 'Sal', lena: 'Lena', ollie: 'Ollie', vex: 'Vex', abe: 'Abe', pip: 'Pip', dez: 'Dez',
  lace: 'Odette',
};
const folkName = (id) => FOLK[id] || '???';

// what you get from them
const giveItem = (k, n = 1) => { S.items[k] = (S.items[k] || 0) + n; return `${n > 1 ? n + ' × ' : ''}${D.ITEMS[k].name}`; };
async function giveGear(k, from) {
  folkMet(); S.inv[k] = (S.inv[k] || 0) + 1; save(); sfx('up');
  const g = D.GEAR[k], slot = D.SLOTS.find(([s]) => s === g.slot)[1];
  const on = await popup({ kicker: `From ${from}`, title: g.name, body: `${statLine(k)}.`, foot: `${slot}. You can change it any time from the Party menu.`,
    buttons: [{ label: 'Put it on', primary: true, value: true }, { label: 'Keep it in the bag', value: false }] });
  if (on) equip('hero', g.slot, k);
}
const gift = async (from, title, html) => { folkMet(); sfx('up'); save(); drawHud(); await popup({ kicker: `From ${from}`, title, html }); };
// today's encounter is over: noted along with what they give you, so closing the game on the way home can't make them give it twice
const folkMet = () => { const f = S.day && S.day.folk; if (f && !f.done) { f.done = 1; S.folk[f.id] = (S.folk[f.id] || 0) + 1; } };
// a scuffle in the street: people, not spirits (no weapons, no oaths). Resolves 'win', 'lose' or 'fled'
const folkFight = (ids) => new Promise((res) => battle(ids, { scene: 'alley', humane: true, again: true, hpMul: 1 + 0.15 * jobLv(),
  onWin: () => res('win'), onFlee: () => res('fled'),
  onLose: () => { comeTo(); save(); res('lose'); } }));
// back on the street after a fight: the same picture as before it
const folkBack = () => { clearStage('avenue', { art: null }); setArt(folkArt(), 1); drawHud(); };
const folkArt = () => { const sp = MAP_SPOTS[S.day.folk.spot]; return S.day.t === 2 ? sp[4] : sp[3]; };

// every encounter: who (whose face is on the pin), mood (the pin's face), t (the times of day they're
// about), once (only ever once) or not, when() (only if), spot (always there, if it's free), label (the pin), hook (the popup), run()
const ENCOUNTERS = {
  dez: { who: 'dez', mood: 'sad', t: [2], once: true, label: 'A big bald man', hook: 'Outside a pub, a huge bald man in a tank top is watching you. He looks familiar. Painfully familiar.',
    run: async () => { await playParts(P.folk.dez()); await giveGear('dez_knuckles', 'Dez'); } },
  sal: { who: 'sal', mood: 'happy', t: [0, 1], once: true, label: 'A man in hi-vis', hook: 'A man in a hi-vis vest is waving at you from across the street, with both arms.',
    run: async () => { await playParts(P.folk.sal()); S.cash += 40; await giveGear('hard_hat', 'Sal and the crew'); return '<b>+$40</b> from the lads at Chainer Street.'; } },
  edith: { who: 'edith', mood: 'sad', t: [0, 1], once: true, label: 'An old lady in tears', hook: 'In a bus shelter, an old lady is crying very quietly, the way people do when they don\'t want a fuss.',
    run: async () => {
      await playParts(P.folk.edith());
      const r = await folkFight(['street_thug']); folkBack();
      await talk(r === 'win' ? P.folk.edithWon() : P.folk.edithLost());
      await gift('Edith', 'Her handbag pharmacy', `${giveItem('bandage', 2)} and ${giveItem('painkillers')}.`);
    } },
  tobi: { who: 'tobi', mood: 'sad', t: [1], once: true, label: 'A kid in tears', hook: 'A kid in a beanie is sitting on the kerb, crying with his whole face.',
    run: async () => {
      await playParts(P.folk.tobi());
      const r = await folkFight(['gang_member', 'gang_member']); folkBack();
      if (r !== 'win') { await talk([['narr', '', `When you get your breath back, Tobi is sitting on the kerb next to you, holding a plaster out. The board's gone.`], ['n:tobi', 'sad', `...Thanks for trying. Nobody else ever even tries.`]]); return; }
      await talk(P.folk.tobiWon()); await gift('Tobi', 'His emergency drink', `${giveItem('energy')}. Slightly warm.`);
    } },
  rosa: { who: 'rosa', mood: 'happy', t: [0], label: () => (S.folk.rosa ? 'Rosa\'s diner' : 'A diner'), hook: 'The diner on the corner. Through the steamed-up window, a waitress waves you in.',
    run: async () => {
      await playParts([P.folk.rosa()]);
      S.sp = stat('maxSp'); matesIn().forEach((w) => (S[w].sp = aStat('maxSp', w)));
      await gift('Rosa', 'Coffee, on the house', 'Strong enough to stand a spoon in. <b>Everyone\'s SP is full.</b>');
    } },
  marco: { who: 'marco', mood: 'happy', t: [1, 2], label: () => (S.folk.marco ? 'Marco, busking' : 'A busker'), hook: 'On a street corner, a busker with a battered guitar is playing to nobody. He\'s good.',
    run: async () => {
      await playParts(P.folk.marco());
      const tip = Math.min(5, S.cash); S.cash -= tip;
      const xp = 15 + 3 * S.lvl; gainXp(xp);
      await gift('Marco', 'A song for the road', `${tip ? `You tip $${tip}. ` : ''}It stays with you all day. <b>+${xp} XP.</b>`);
    } },
  jess: { who: 'jess', mood: 'happy', t: [1, 2], once: true, label: 'A ghost hunter', hook: 'A girl in a purple cap is filming herself in front of a boarded-up building, whispering at her phone.',
    run: async () => { await playParts(P.folk.jess()); await gift('Jess', 'Certified holy water', `${giveItem('holy_water', 2)}. Thirty dollars online. It might even be real.`); } },
  abe: { who: 'abe', mood: 'happy', t: [0, 1], label: () => (S.folk.abe ? 'Chess with Abe' : 'Chess in the park'), hook: 'At the stone chess tables, an old man in a flat cap is beating three students at once. And telling them so.',
    run: async () => {
      await playParts(P.folk.abe());
      let good = 0;
      for (const [q, opts] of P.folk.abeMove) { // three moves: one of each three is right, and it's different every game
        const right = rnd(0, 2), i = await choose(q, opts);
        if (i === right) good++;
        await talk([['narr', '', i === right ? pick(['He frowns at the board for a long time.', 'He stops talking. That\'s a good sign.', '"Hm," he says. Just "hm".']) : pick(['He smiles. You wish he hadn\'t.', 'He moves almost before you\'ve let go of your piece.', '"Ah," he says, delighted.'])]]);
      }
      if (good >= 2) { await talk(P.folk.abeWin()); S.cash += 20; await gift('Abe', 'You won!', '<b>+$20.</b> He wants a rematch.'); }
      else { await talk(P.folk.abeLose()); const f = Math.min(5, S.cash); S.cash -= f; save(); drawHud(); if (f) log(`You lost $${f} to Abe.`); }
    } },
  pip: { who: 'pip', mood: 'sad', t: [0, 1, 2], once: true, label: 'Look out!', hook: 'Something is coming round the corner much, much too fast.',
    run: async () => { await playParts(P.folk.pip()); await gift('Pip', 'Sorry drinks', `${giveItem('energy', 3)}. Only a little bit dented.`); } },
  // Walt is always in Old Town (spot 10), where Lantern Row is
  walt: { who: 'walt', mood: 'sad', t: [0, 1], once: true, spot: 10, label: 'Grenkov\'s neighbour', hook: 'On Lantern Row, next door to number 9, an old man is sweeping his steps as if they\'ve wronged him.',
    run: async () => {
      await playParts(P.folk.walt());
      const a = S.aff.grenkov || 0; S.aff.grenkov = Math.min(affMax('grenkov'), a + 1); save();
      await popup({ kicker: 'Lantern Row', title: 'Mr. Grenkov', html: `${hearts('grenkov')}<br>${S.aff.grenkov > a ? 'You see the old man a little differently now.' : 'You won\'t tell him. But you\'ll remember.'}`, stamp: '♥' });
    } },
  vex: { who: 'vex', mood: 'happy', t: [2], once: true, label: 'A card reader', hook: 'Under a shop awning, a girl in a deep hood is reading cards for five dollars.',
    run: async () => { await playParts(P.folk.vex()); const f = Math.min(5, S.cash); S.cash -= f; save(); drawHud(); } },
  dani: { who: 'dani', mood: 'happy', t: [0, 1], once: true, label: 'A face from school', hook: 'Somebody in the crowd is staring at you, open-mouthed, like they\'ve seen a ghost. You\'d know.',
    run: async () => { await playParts(P.folk.dani()); S.cash += 20; await gift('Dani', 'A bet\'s a bet', '<b>+$20.</b> Years late, but who\'s counting.'); } },
  carmen: { who: 'carmen', mood: 'sad', t: [0, 1], once: true, label: 'A lost dog', hook: 'A woman is calling the same name into the bushes, over and over. "Biscuit! BISCUIT!"',
    run: async () => { await playParts(P.folk.carmen()); S.cash += 30; await gift('Carmen', 'For a proper dinner', '<b>+$30.</b> Biscuit regrets nothing.'); } },
  lena: { who: 'lena', mood: 'sad', t: [0], once: true, label: 'A jogger', hook: 'A woman in a track jacket has stopped dead on the path, completely out of breath.',
    run: async () => { await playParts(P.folk.lena()); await gift('Lena', 'Her spare drink', `${giveItem('energy')}.`); } },
  theo: { who: 'theo', mood: 'sad', t: [0, 1], once: true, label: 'A lost student', hook: 'A teenager is turning his phone round and round, as if the map might make sense from another side.',
    run: async () => { await playParts(P.folk.theo()); const xp = 10 + 2 * S.lvl; gainXp(xp); save(); drawHud(); log(`Good deed for the day. <b>+${xp} XP.</b>`); } },
  mia: { who: 'mia', mood: 'sad', t: [1, 2], once: true, label: 'Spilled shopping', hook: 'A shopping bag splits. Oranges go everywhere.',
    run: async () => { await playParts(P.folk.mia()); S.hp = Math.min(stat('maxHp'), S.hp + 15); await gift('Mia', 'An orange', 'Not the bus one. <b>+15 HP.</b>'); } },
  kit: { who: 'kit', mood: 'happy', t: [1], once: true, label: 'A skater', hook: 'A boy on a skateboard is heading straight for you, pointing.',
    run: async () => { await playParts(P.folk.kit()); } },
  ollie: { who: 'ollie', mood: 'happy', t: [1, 2], once: true, label: 'A street magician', hook: 'On the pavement, a guy with blond curls is doing card tricks for anyone who\'ll stand still.',
    run: async () => { await playParts(P.folk.ollie()); await gift('Ollie', 'For the finale', `${giveItem('firecracker')}. He's not allowed to light them in the square any more.`); } },
};
// Odette: the girl in black lace, a witch in the old cemetery until Winnie's hammer changed her mind. A goth,
// and very stoic: one face, whatever she feels. After the revenant, any afternoon or night, again and again
ENCOUNTERS.lace = { who: 'lace', mood: 'happy', t: [1, 2], when: () => !!(S.seen && S.seen.revenant), label: () => (S.folk.lace ? 'Odette' : 'A girl in black lace'),
  hook: () => (S.folk.lace ? 'Odette is sitting on a bench in all her lace, perfectly still, watching the pigeons with no expression at all.' : 'A girl in black lace and platform boots is standing very still, looking straight at you. You know that hatpin.'),
  run: async () => {
    const first = !S.folk.lace;
    await playParts(P.folk.lace(first));
    if (!first && Math.random() < 0.4) return gift('Odette', 'Something she doesn\'t need', `${giveItem(pick(['energy', 'bandage', 'painkillers']))}. "Take it. I'm trying to have fewer things."`);
    return null;
  } };
const encLabel = (e) => (typeof e.label === 'function' ? e.label() : e.label);

// a new day: maybe someone, at a spot nobody else is using. Not the same one two days running
function rollFolk(spot, last, taken = []) {
  if (spot === undefined || Math.random() > 0.65) return null;
  const ok = Object.keys(ENCOUNTERS).filter((k) => { const e = ENCOUNTERS[k]; return k !== last && !(e.once && S.folk[k]) && (!e.when || e.when()); });
  if (!ok.length) return null;
  const id = pick(ok.flatMap((k) => (ENCOUNTERS[k].once ? [k, k, k] : [k]))), at = ENCOUNTERS[id].spot; // the ones you'd miss come up more
  return { id, spot: at !== undefined && !taken.includes(at) ? at : spot, done: 0 };
}
// today's, if they're about at this time of day
const folkHere = () => { const f = S.day && S.day.folk; return !!f && !f.done && !!ENCOUNTERS[f.id] && ENCOUNTERS[f.id].t.includes(S.day.t); };
async function folkGo() {
  const f = S.day.folk, e = ENCOUNTERS[f.id];
  const go = await popup({ kicker: PERIODS[S.day.t][1], title: encLabel(e), body: `${typeof e.hook === 'function' ? e.hook() : e.hook} (${cap(spotAt(f.spot))}.)`, foot: '⏱ A few minutes: it takes no time at all.',
    buttons: [{ label: 'Go and see', primary: true, value: true }, { label: 'Not now', value: false }] });
  if (!go) return;
  menu('', []);
  const d = await blackIn(1000); mapOff();
  clearStage('avenue', { art: null }); setArt(folkArt(), 1); log(cap(MAP_SPOTS[f.spot][2]) + '.', true);
  blackOut(d, 1200, false); await sleep(900);
  const msg = await e.run();
  vnHide(); menu('', []);
  folkMet(); save();
  const b = await blackIn(1000); cityMap(msg || null); blackOut(b, 1200, false);
}
