// Downtown Exorcist · js/game/story-prologue.js
// The prologue: walking home, the thugs, Sayu.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ prologue
// First the dream he has almost every day: a dark room, a pale blue light, and something enormous that
// his fists go straight through (dream(), below). Then the evening: walking home, three thugs. Two of them are a warm-up (tips, can't be lost). Then the big one
// steps in with a red aura, and he can't be beaten: you black out. Sayu heals you, asks what you
// saw, sends you to Mr. Grenkov. The big one comes back; with her you win, and something
// tears out of him. She leaves; you go home. S.tut: 1 = prologue to play, 0 = done.
const fakeFoe = (id, x, aura = false) => ({ ...D.ENEMIES[id], id, x, hp: 1, maxHp: 1, st: {}, fx: {}, aura });
async function prologue() {
  await dream();
  Object.assign(view, { art: null, scene: 'alley', hero: 'front', heroX: 150, enemies: [], sayu: false, spirits: [] });
  log('<b>Prologue: The Messenger.</b> Raincourt, a little after midnight.', true);
  menu('', []);
  // black, the title, then the city slowly fading up behind it, then the street
  setArt('city', 1);
  await titleCard('Prologue', 'The Messenger', { hold: 2600, out: 4500 });
  await talk(P.city());
  await talk(P.open());
  // the three of them, before the fight: two in front, the big one behind (no aura yet)
  Object.assign(view, { hero: 'back', ally: null, ally2: null, front: 'hero', base: 166, fx: {}, pose: {}, pk: {}, swings: [],
    enemies: [{ ...fakeFoe('possessed', 345), boss: false }, fakeFoe('street_thug', 180), fakeFoe('gang_member', 262)] });
  await talk(P.thugs());
  await ask('What do you say?', P.thugsAsk());
  await talk(P.thugs2());
  battle(['street_thug', 'gang_member'], {
    story: true, boss: true, protect: true, hpMul: 0.7, tips: P.tips,
    phase2: async () => {
      await sleep(700);
      await talk(P.boss());
      await ask('The big one is coming.', P.bossAsk());
      addFoe('possessed');
      B.foes[B.foes.length - 1].x = 262;
      await cutIn('boss', { id: 'possessed', name: '???', sub: 'Something is wrong with him' });
    },
    onLose: wakeUp, onWin: wakeUp,
  });
}
// The dream. Not a battle(): nothing in it can win, lose or be learned, so it has its own three rounds,
// with only Punch and Kick, and every blow does 0. The thing itself is drawn by drawNightmare() (stage.js)
async function dream() {
  B = null; menu('', []); view.art = null;
  clearStage('dream', { ally: null, ally2: null, dream: {} });
  await sleep(900);
  memory(true);
  await sleep(1300);
  await talk(P.dreamDark());
  if (!view.dream.light) { view.dream.light = performance.now(); sfx('holy'); } // the talk was skipped
  if (!view.dream.foe) { view.dream.foe = performance.now(); sfx('aura'); }
  vnHide();
  B = { opt: { story: true, boss: true }, round: 0, guard: {}, ps: {}, as: {}, as2: {}, foes: [], queue: [] };
  Object.assign(view, { hero: 'back', front: 'hero', solo: false, fx: {}, pose: {}, pk: {}, swings: [], throws: [] });
  drawHud();
  log('<em>It fills the whole room.</em>', true);
  for (B.round = 1; B.round <= 3; B.round++) {
    const m = await new Promise((done) => menu(`Round ${B.round}`, [D.BASIC.punch, D.BASIC.kick].map((k) => ({ label: k.name, sub: typeTag(k.type), help: k.txt, on: () => done(k) })), 'fight'));
    menu('', []);
    const now = performance.now();
    setPose('hero', m.pose, 620); fxOf('hero').lunge = now + 320;
    await sleep(170);
    sfx('swish'); floatAt(NM.x * SW - OX, 96, '0', 'miss zero');
    log(`${m.name}: <b>no damage</b>. ${P.dreamHits[B.round - 1]}`);
    if (B.round === 3) { view.dream.flare = performance.now() + 5000; sfx('aura'); quake(500); }
    await sleep(B.round === 3 ? 1300 : 1500);
  }
  // and it's gone, all at once
  B = null; menu('', []); stage.ov.innerHTML = '';
  clearStage('dark'); drawHud(); if ($('.log')) $('.log').innerHTML = '';
  await sleep(1800);
  await talk(P.dreamWake());
  vnHide();
}
async function wakeUp() {
  menu('', []);
  const dark = await blackIn(2400);
  await sleep(1600);
  Object.assign(view, { scene: 'alley', hero: 'front', heroX: 150, enemies: [], sayu: true, spirits: [] });
  stage.ov.innerHTML = '';
  log('You come to on the wet pavement.', true);
  setArt('reach', 1);
  blackOut(dark, 4200, false);
  glow(4200); S.hp = stat('maxHp'); S.sp = stat('maxSp'); drawHud();
  await talk(P.wake());
  await ask('...', P.wakeAsk());
  await talk(P.wake2());
  for (let tries = 0; ; tries++) {
    const opts = ['One of them had a weird aura around him.', tries ? '...Nothing. I saw nothing.' : `Abnormal? I got mugged. Wrong street, wrong night.`, 'I saw stars. Does that count?'];
    const pickd = await choose('What did you see?', opts);
    if (pickd === 0) { await talk([['hero', 'stern', opts[0]]]); break; }
    await talk([['hero', pickd === 1 ? 'stern' : 'grin', opts[pickd]], ...(pickd === 2 ? P.stars() : tries ? P.liar() : P.shrug())]);
  }
  await talk(P.saw());
  await ask('...', P.sawAsk());
  await talk(P.saw2());
  // he's back
  Object.assign(view, { hero: 'back', sayu: false, enemies: [fakeFoe('possessed2', 262, true)] });
  joinAlly(); view.ally = 'back'; drawHud();
  await talk(P.back());
  await ask('Sayu stands beside you.', P.backAsk());
  await talk(P.bless());
  fightBack();
}
function fightBack() {
  if (!allyIn()) joinAlly();
  S.hp = stat('maxHp');
  battle(['possessed2'], {
    story: true, boss: true, allyAuto: true, blessed: true, tips: P.tips2, focusHero: true, opener: true,
    onWin: exorcised,
    onLose: async () => {
      glow(1600);
      await talk([['sayu', 'stern', `Up. UP. I did not fix you twice for you to quit on me now. Again!`]]);
      gameLayout(); joinAlly(); fightBack();
    },
  });
  log(`<b>Blessed:</b> Sayu's light runs under your skin. <u>You hit harder and take less damage this fight.</u>`);
}
async function exorcised() {
  // the first line plays over the fight, while the thing is still tearing loose
  await talk(P.after().slice(0, 1));
  // let the strip finish: four panels, the last an empty street
  const left = 6400 - (performance.now() - view.artT0); if (left > 0) await sleep(left * OPT.speed);
  S.ally = null; // she's not staying
  Object.assign(view, { art: null, scene: 'alley', hero: 'front', heroX: 150, enemies: [], sayu: true });
  drawHud();
  await talk(P.after().slice(1));
  await ask('...', P.afterAsk());
  await talk(P.after2());
  if (view.echo) view.echo.out = performance.now();
  await talk(P.leave());
  await ask('Before she goes...', P.leaveAsk());
  await talk(P.leave2());
  view.sayu = false;
  const night = await blackIn(2200);
  await sleep(1200);
  Object.assign(view, { art: null, scene: 'room', hero: 'front', heroX: 196 });
  blackOut(night, 3200, false);
  log('Home.', true);
  await talk(P.home());
  await ask('Night falls.', P.homeAsk());
  menu('', []);
  const card = await titleCard('Prologue · The Messenger', 'End', { fadeIn: 2600, hold: 3000, keep: true });
  S.tut = 0; S.hp = stat('maxHp'); S.sp = stat('maxSp'); S.ch = 1; save();
  await sleep(1400);
  chapter1(card);
}
