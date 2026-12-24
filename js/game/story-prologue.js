// Downtown Exorcist · js/game/story-prologue.js
// The prologue: walking home, the thugs, Sayu.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ prologue
// First ten years ago, a cellar and what was waiting outside it (tenYears(), below). Then the dream he has almost every day: a dark room, a pale blue light, and something enormous that
// his fists go straight through (dream(), below). Then the evening: walking home, three thugs. Two of them are a warm-up (tips, can't be lost). Then the big one
// steps in with a red aura, and he can't be beaten: you black out. Sayu heals you, asks what you
// saw, sends you to Mr. Grenkov. The big one comes back; with her you win, and something
// tears out of him. She leaves; you go home. S.tut: 1 = prologue to play, 0 = done.
const fakeFoe = (id, x, aura = false) => ({ ...D.ENEMIES[id], id, x, hp: 1, maxHp: 1, st: {}, fx: {}, aura });
async function prologue() {
  await tenYears();
  await dream();
  Object.assign(view, { art: null, scene: 'alley', hero: 'front', heroX: 150, enemies: [], sayu: false, spirits: [] });
  log('<b>Prologue: The Messenger.</b> Raincourt, a little after midnight.', true);
  menu('', []);
  // black, the title, then the city slowly fading up behind it, then the street
  setArt('city', 1);
  await titleCard('Prologue', 'The Messenger', { hold: 2600, out: 4500 });
  await talk(P.city());
  await talk(P.open());
  // the three of them, before the fight: two in front, the big one behind (no aura yet). They talk where they stand, and the
  // big one steps back into the dark (P.thugs2), so the fight starts without the picture changing
  const [x1, x2] = slots()[2];
  vnHide(); Object.assign(view, { live: true, hero: 'back', ally: null, ally2: null, front: 'hero', base: 166, fx: {}, pose: {}, pk: {}, swings: [],
    enemies: [{ ...fakeFoe('possessed', slots()[3][2]), boss: false }, fakeFoe('street_thug', x1), fakeFoe('gang_member', x2)] });
  await sleep(900);
  await talk(P.thugs());
  await ask('What do you say?', P.thugsAsk());
  await talk(P.thugs2());
  battle(['street_thug', 'gang_member'], {
    story: true, boss: true, protect: true, hpMul: 0.7, tips: P.tips,
    phase2: async () => {
      await sleep(700);
      view.live = true; // he comes out of the dark while they talk (P.boss)
      await talk(P.boss());
      await ask('The big one is coming.', P.bossAsk());
      view.live = false;
      if (!alive().length) bigOne(); // (the talk was skipped)
      drawHud();
      await cutIn('boss', { id: 'possessed', name: '???', sub: 'Something is wrong with him' });
    },
    after: async (id) => { // nothing he does gets through to the big one
      const big = B.phase2Done && alive()[0]; if (!big || id !== 'hero') return;
      B.numb = (B.numb || 0) + 1; const l = P.bossNumb(B.numb); if (l) { await sleep(300); await talk(l); }
    },
    onLose: wakeUp, onWin: wakeUp,
  });
}
// the big one, stepping back out of the dark
function bigOne() { addFoe('possessed'); const f = alive()[0]; f.x = 262; view.enemies = B.foes; return f; }
// Ten years ago. Nobody in it is named, and nothing says who they are or were (LORE.md): not here, not in the gallery. The red sets in halfway
// through a sentence and stays: through the last picture, through the dark after it, and into the dream (view.linger: skipping a talk doesn't clear it)
const setsIn = () => { if (view.memory) return; view.linger = view.hush = true; memory(true); sfx('aura'); quake(1100, 8); dread(0.4, 1400); };
async function tenYears() {
  B = null; menu('', []); clearStage('dark', { art: null, ally: null, ally2: null }); document.body.classList.add('bare');
  const d = await titleCard('Raincourt', 'Ten years ago', { hold: 1500, keep: true, cls: 'when' });
  view.scene = 'past_cellar'; setArt('past_cultist', 1); await sleep(900);
  await blackOut(d, 3000);
  await talk(P.past.cultist());
  setArt('past_pair', 1600); await sleep(1700);
  await talk(P.past.pair());
  setsIn(); // (the talk was skipped)
  await sleep(1500);
  // the same cellar, and all three of them
  view.hush = false; setArt(null, 1300); await sleep(1400);
  await talk(P.past.cellar());
  vnHide(); sfx('step'); await sleep(1300);
  // up the stairs, and out
  const up = await blackIn(700); Object.assign(view, { scene: 'past_night', linger: 'thin' }); setArt('past_ghosts', 1); sfx('step'); await sleep(1500);
  sfx('scream'); quake(1400, 9); dread(0.3, 900); blackOut(up, 1100, false); await sleep(2800); // (a good look at all of them before anybody speaks)
  await talk(P.past.outside());
  // going dark while the last of it is said, and only the red is left
  Object.assign(view, { scene: 'dark', live: true }); setArt(null, 6500);
  await talk(P.past.yes());
  vnHide(); await sleep(4600);
}
// The dream. Not a battle(): nothing in it can win, lose or be learned, so it has its own three rounds,
// with only Punch and Kick, and every blow does 0. The thing itself is drawn by drawNightmare() (stage.js)
async function dream() {
  B = null; menu('', []); view.art = null;
  const red = view.memory; clearStage('dream', { ally: null, ally2: null, dream: {}, memory: red });
  await sleep(900);
  if (!red) memory(true); // (it's still there from ten years ago, as a rule)
  document.body.classList.remove('bare');
  await sleep(1300);
  await talk(P.dreamDark());
  if (!view.dream.light) { view.dream.light = clock(); sfx('holy'); } // the talk was skipped
  if (!view.dream.foe) { view.dream.foe = clock(); sfx('aura'); }
  vnHide();
  B = { opt: { story: true, boss: true }, round: 0, guard: {}, ps: {}, as: {}, as2: {}, foes: [], queue: [] };
  Object.assign(view, { hero: 'back', front: 'hero', solo: false, fx: {}, pose: {}, pk: {}, swings: [], throws: [] });
  drawHud();
  log('<em>It fills the whole room.</em>', true);
  for (B.round = 1; B.round <= 3; B.round++) {
    const m = await new Promise((done) => menu(`Round ${B.round}`, [D.BASIC.punch, D.BASIC.kick].map((k) => ({ label: k.name, sub: typeTag(k.type), help: k.txt, on: () => done(k) })), 'fight'));
    menu('', []);
    const t0 = clock();
    setPose('hero', m.pose, 620); fxOf('hero').lunge = t0 + 320;
    await sleep(170);
    sfx('swish'); floatAt(NM.x * SW - OX, 96, '0', 'miss zero');
    log(`${m.name}: <b>no damage</b>. ${P.dreamHits[B.round - 1]}`);
    await sleep(700);
    // each one goes through it, and each time he makes out a little more of what he's hitting
    await talk(P.dreamNo(B.round, m === D.BASIC.kick));
  }
  // it leans down to him. And it's gone, all at once
  view.dream.near = clock(); view.dream.flare = clock() + 9000; dread(1, 900); sfx('scream'); quake(1500, 9);
  await sleep(1500);
  B = null; menu('', []); stage.ov.innerHTML = '';
  view.dread = null; creep(); clearStage('dark'); drawHud(); if ($('.log')) $('.log').innerHTML = '';
  await sleep(1800);
  await titleCard('Raincourt', 'Ten years later', { hold: 1200, out: 900, cls: 'when' });
  await sleep(500);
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
  glow(4200, 'gold'); S.hp = stat('maxHp'); S.sp = stat('maxSp'); drawHud();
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
  joinAlly(); drawHud(); vnHide(); // back on their feet, on the stage, with him in front of them: from here to the end of the fight the picture is the same one
  Object.assign(view, { live: true, hero: 'back', front: 'hero', ally: 'back', pk: {}, sayu: false, enemies: [fakeFoe('possessed2', 262, true)] });
  dread(0.6, 1800); sfx('aura'); await sleep(900);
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
    rite: { lesson: () => talk(P.rites.sayu()), easy: true, by: 'Sayu', tip: 'Take hold of it and drag, away from him. When the line turns red, let go until it passes.' }, // (the pull: rites.js)
    onWin: exorcised,
    onLose: async () => {
      glow(1600, 'gold');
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
  const left = 6400 - (clock() - view.artT0); if (left > 0) await sleep(left * OPT.speed);
  S.ally = null; // she's not staying
  Object.assign(view, { art: null, scene: 'alley', hero: 'front', heroX: 150, enemies: [], sayu: true });
  drawHud();
  await talk(P.after().slice(1));
  await ask('...', P.afterAsk());
  await talk(P.after2());
  if (view.echo) view.echo.out = clock();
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
