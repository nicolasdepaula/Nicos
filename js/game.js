// ============================================================
//  SUPER RANDOM — game: state, overworld, menus, creator, progression
// ============================================================
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const rnd = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const fill = (s, t) => s.replace(/\{T\}/g, cap(t)).replace(/\{t\}/g, t);

// ---------- state ----------
let G = null, MODE = 'title';
const HERO_BASE = { hp: 100, atk: 72, def: 64, spd: 68, pow: 76 };
const BODY_MOD = { buff: { atk: 8, def: 4, spd: -4 }, skinny: { spd: 8, def: -4 }, round: { hp: 10, def: 6, spd: -6 }, tiny: { spd: 10, hp: -6 }, average: {} };
function heroStats() {
  const m = BODY_MOD[G.look.body] || {}, s = {};
  for (const k in HERO_BASE) s[k] = statFrom(HERO_BASE[k] + (m[k] || 0), G.lv, k === 'hp');
  return s;
}
const xpNeed = lv => 12 + lv * 12;
function randomLook() {
  const fig = rnd(OPT.fig);
  return {
    fig, body: rnd(OPT.body.slice(0, 4)), hair: rnd(fig === 'fem' ? ['long', 'bob', 'ponytail', 'bun', 'short', 'afro'] : ['short', 'spiky', 'quiff', 'afro', 'mohawk', 'bowl']), hairC: rnd(OPT.hairC.slice(0, 6)),
    eye: rnd(OPT.eye), skin: rnd(OPT.skin.slice(0, 6)), top: rnd(OPT.top), shirt: rnd(OPT.shirt), bottom: rnd(['jeans', 'jeans', 'shorts', fig === 'fem' ? 'skirt' : 'jeans']), pants: rnd(OPT.pants),
    shoes: rnd(OPT.shoes), mask: rnd(OPT.civMask.slice(1)), outfit: 'civ', cos: randomCostume(),
  };
}
function randomCostume() {
  const c1 = rnd(OPT.costumeC), c2 = rnd(OPT.costumeC.filter(c => c !== c1));
  return { suit: 'spandex', c1, c2, pat: rnd(OPT.pat), cape: rnd(['short', 'long']), capeC: c2, briefs: Math.random() < 0.5, briefsC: c2, belt: 'utility', emblem: rnd(OPT.emblem.slice(0, 7)), gloves: 'short', boots: 'tall', mask: 'domino', maskC: c2, extra: 'none' };
}
function newGame(look, name, picks) {
  G = {
    v: 2, name, look, lv: 1, xp: 0, hp: 0, moves: [picks.atk, picks.buff, picks.debuff, null], known: [picks.atk, picks.buff, picks.debuff], pp: {}, ppMax: {},
    power: null, cash: 40, items: { bar: 3, burrito: 0, coffee: 1, sauce: 0, smoke: 1 }, pos: { x: 7, y: 10, dir: 'down' }, rest: { x: 7, y: 10, dir: 'down' },
    beaten: [], stats: { wins: 0, losses: 0, steps: 0 }, seen: [0],
  };
  for (const id of G.known) { const m = moveById(id); G.ppMax[id] = m.pp; G.pp[id] = m.pp; }
  G.hp = heroStats().hp;
}
function restorePP() { for (const id in G.ppMax) G.pp[id] = G.ppMax[id]; }
function saveGame() { if (!G) return; try { localStorage.setItem('sr2-save', JSON.stringify(G)); } catch (e) { } }
function loadSave() { try { const g = JSON.parse(localStorage.getItem('sr2-save')); return g && g.v === 2 ? g : null; } catch (e) { return null; } }

// ---------- screens & stage ----------
function setMode(m) {
  MODE = m;
  for (const id of ['title', 'create', 'moves']) $('#s-' + id).hidden = m !== id;
  $('#game').hidden = !(m === 'world' || m === 'battle');
  document.body.dataset.mode = m;
  $('#bhud').hidden = m !== 'battle';
  $('#whud').hidden = m !== 'world';
  if (m === 'world') { showPanel(false); updateWHud(); playMusic('town'); }
  if (m === 'title') playMusic('title');
  if (m === 'create' || m === 'moves') playMusic('hideout');
  fitStage();
}
function fitStage() {
  const st = $('#stage'); if (!st) return;
  const W = window.innerWidth, H = window.innerHeight - ($('#game').hidden ? 0 : 0);
  let w = Math.min(W, H * 16 / 9);
  const scale = Math.max(1, Math.floor(w / 320 * 2) / 2);
  w = Math.min(W, Math.max(320, w));
  st.style.width = w + 'px'; st.style.height = (w * 9 / 16) + 'px';
  st.style.setProperty('--u', (w / 320) + 'px');
  const touch = SET.pad === 'on' || (SET.pad === 'auto' && matchMedia('(pointer: coarse)').matches);
  document.body.classList.toggle('touch', touch);
}

// ---------- message box ----------
let sayRes = null;
function showPanel(on) { $('#panel').hidden = !on; }
function setMsg(html) { const m = $('#msg'); m.innerHTML = html; m.classList.remove('in'); void m.offsetWidth; m.classList.add('in'); }
function say(html, noWait) {
  showPanel(true); setMsg(html); showCmds(null);
  if (noWait) return Promise.resolve();
  $('#panel').classList.add('wait');
  return new Promise(res => {
    const done = () => { clearTimeout(tm); sayRes = null; $('#panel').classList.remove('wait'); res(); };
    const auto = MODE === 'battle' ? { slow: 2600, normal: 1500, fast: 750 }[SET.text] + html.replace(/<[^>]+>/g, '').length * 14 : 1e9;
    const tm = setTimeout(done, auto);
    sayRes = done;
  });
}
async function talk(lines) { for (const l of [].concat(lines)) await say(l); if (MODE === 'world') showPanel(false); }
let cmdList = null, cmdCols = 2;
function showCmds(list, cols = 2) {
  cmdList = list; cmdCols = cols;
  const el = $('#cmds');
  if (!list) { el.hidden = true; el.innerHTML = ''; $('#panel').classList.remove('choosing'); return; }
  $('#panel').classList.add('choosing');
  el.hidden = false; el.style.setProperty('--cols', cols);
  el.innerHTML = list.map((b, i) => `<button class="cmd ${b.c || ''}" data-i="${i}" ${b.dis ? 'disabled' : ''} ${b.tip ? `title="${esc(b.tip)}"` : ''}>${b.col ? `<i style="background:${b.col}"></i>` : ''}<span>${esc(b.t)}</span>${b.sub ? `<small>${esc(b.sub)}</small>` : ''}</button>`).join('');
  const first = el.querySelector('button:not([disabled])'); if (first) first.focus({ preventScroll: true });
}
function onCmdClick(e) { const b = e.target.closest('.cmd'); if (!b || !cmdList) return; const it = cmdList[+b.dataset.i]; if (it && !it.dis) { SFX.click(); it.f(); } }
function navCmds(dx, dy) {
  const bs = $$('#cmds .cmd'); if (!bs.length) return;
  let i = bs.indexOf(document.activeElement); if (i < 0) i = 0;
  let j = i + dx + dy * cmdCols;
  if (j < 0 || j >= bs.length) return;
  bs[j].focus({ preventScroll: true });
}
function ask(html, opts, cols = 1) {
  return new Promise(res => { showPanel(true); setMsg(html); showCmds(opts.map((t, i) => ({ t, f: () => { showCmds(null); res(i); } })), cols); });
}

// ---------- modal ----------
let modalRes = null;
function openModal(title, html, o = {}) {
  $('#m-title').textContent = title; $('#m-body').innerHTML = html; $('#modal').hidden = false;
  $('#modal').classList.toggle('wide', !!o.wide);
  $('#m-close').hidden = !!o.noClose;
  const f = $('#m-body button:not([disabled])'); if (f) f.focus({ preventScroll: true });
  return new Promise(r => modalRes = r);
}
function closeModal(v) { $('#modal').hidden = true; const r = modalRes; modalRes = null; if (r) r(v); }

// ---------- world ----------
const P = { x: 7, y: 10, dir: 'down', moving: 0, fx: 0, fy: 0, tx: 0, ty: 0, prog: 0, frame: 0, busy: false };
const held = {};
let NPCS = [], lastD = -1, encSteps = 0, bannerT = 0;
const TRAINERS = [
  { id: 't1', x: 10, y: 6, dir: 'down', n: 'Punk Vex', team: [['punk', 5]], hi: 'Hey! This plaza is Vex territory! Pay the toll!', lo: 'Ow. Okay. You can use the plaza. Whatever.' },
  { id: 't2', x: 14, y: 16, dir: 'left', n: 'Graffiti Kid Rio', team: [['goon', 8], ['snatcher', 7]], hi: 'You stepped on my art! It was on the ground! It\'s floor art!', lo: 'Fine! I\'ll paint you as the hero. With a big nose.' },
  { id: 't3', x: 30, y: 6, dir: 'down', n: 'Deckhand Sal', team: [['dock', 17]], hi: 'Landlubber on my dock! Time for a beating!', lo: 'Arr. You fight like a seasoned sailor.' },
  { id: 't4', x: 34, y: 16, dir: 'left', n: 'Biker Twins', team: [['biker', 23], ['biker', 22]], hi: 'Nobody rides through here without our say-so!', lo: 'Our bikes... are actually fine. We are not.' },
  { id: 't5', x: 50, y: 6, dir: 'down', n: 'Ninja Kenta', team: [['ninja', 35]], hi: '...', lo: '...Well fought.' },
  { id: 't6', x: 54, y: 16, dir: 'left', n: 'Security Unit 7', team: [['sentry', 45], ['drone', 44]], hi: 'INTRUDER DETECTED. INITIATING HOSTILITY.', lo: 'ERROR. ERROR. HOSTILITY FAILED.' },
  { id: 't7', x: 70, y: 6, dir: 'down', n: 'Lord Snobsworth', team: [['dandy', 60]], hi: 'You are simply not on the guest list, peasant.', lo: 'I shall write a strongly worded letter.' },
  { id: 't8', x: 74, y: 16, dir: 'left', n: 'The Haunted Gardener', team: [['ghost', 67], ['eliteninja', 66]], hi: 'The garden is haunted. So am I. Leave.', lo: 'The roses... they approve of you.' },
  { id: 't9', x: 90, y: 6, dir: 'down', n: 'Commander Byte', team: [['cyber', 83]], hi: 'Overlord Null predicted you would come. Probability of your survival: low.', lo: 'Recalculating...' },
  { id: 't10', x: 94, y: 16, dir: 'left', n: 'Null\'s Experiments', team: [['wraith', 91], ['megablob', 90]], hi: 'GRAAAAH!', lo: '...blorp.' },
];
const CIVS = [
  { x: 13, y: 8, n: 'Mrs. Edna', lines: ['The dark alleys are crawling with punks. Walk in there if you want a fight.', 'Hurt? Rest in your hideout, dear. Purple door.'] },
  { x: 5, y: 16, n: 'Jogger', lines: ['They say heroes get a real superpower at level 10. Who decides that? Nobody knows.'] },
  { x: 33, y: 8, n: 'Fisherman', lines: ['Sewer slime hates fire, ice and electricity. Punching it just makes it jiggle.', 'Captain Barnacle guards the road east. He is level 30. And mean.'] },
  { x: 52, y: 8, n: 'Engineer', lines: ['Robots and drones fry with electricity and water.', "Don't bother insulting them. No feelings. Trust me, I've tried."] },
  { x: 72, y: 8, n: 'Butler', lines: ["Ghosts can't be punched, sir or madam. Light, loud noise and see-through powers work.", 'I hear a technique called Radiant Punch comes to heroes around level 45.'] },
  { x: 92, y: 8, n: 'Rebel', lines: ['Overlord Null is level 100. Bring snacks. So many snacks.'] },
];
const BOSS_POS = [[18, 11], [38, 11], [58, 11], [78, 11], [97, 11]];
function buildNpcs() {
  NPCS = [];
  TRAINERS.forEach(t => { const F = FOES[t.team[0][0]]; NPCS.push(Object.assign({ kind: 'trainer', L: Object.assign(F.look(), { expr: 'angry' }) }, t)); });
  CIVS.forEach((c, i) => NPCS.push(Object.assign({ kind: 'civ', dir: 'down', L: Object.assign(person({}), { expr: 'happy', hat: null }) }, c)));
  BOSSES.forEach((b, i) => { if (!G.beaten.includes(b.id)) NPCS.push({ kind: 'boss', id: b.id, x: BOSS_POS[i][0], y: BOSS_POS[i][1], dir: 'left', n: b.n, L: b.look(), boss: b, i }); });
}
const barrierOpen = x => { const d = Math.floor(x / 20); return G.beaten.includes(BOSSES[d] && BOSSES[d].id); };
function walkable(x, y) {
  const t = tileAt(x, y);
  if (t === 'X') return barrierOpen(x);
  if (SOLID.has(t)) return false;
  return !NPCS.some(n => n.x === x && n.y === y);
}
const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
function enterWorld() {
  Object.assign(P, { x: G.pos.x, y: G.pos.y, dir: G.pos.dir || 'down', moving: 0, prog: 0, busy: false });
  buildNpcs(); setMode('world'); lastD = -1; checkDistrict();
}
function updateWorld(dt) {
  if (P.busy || !$('#modal').hidden || sayRes || cmdList) return;
  if (P.moving) {
    P.prog += dt * (held.run ? 9 : 5.2);
    if (P.prog >= 1) { P.x = P.tx; P.y = P.ty; P.moving = 0; P.prog = 0; onStep(); }
    return;
  }
  const d = held.up ? 'up' : held.down ? 'down' : held.left ? 'left' : held.right ? 'right' : null;
  if (!d) return;
  if (P.dir !== d) { P.dir = d; P.turnT = 0.08; return; }
  if (P.turnT > 0) { P.turnT -= dt; return; }
  const [vx, vy] = DIRV[d];
  if (walkable(P.x + vx, P.y + vy)) { P.moving = 1; P.tx = P.x + vx; P.ty = P.y + vy; P.frame++; }
  else if (!P.bumpT || performance.now() - P.bumpT > 300) { SFX.bump(); P.bumpT = performance.now(); }
}
async function onStep() {
  G.pos = { x: P.x, y: P.y, dir: P.dir }; G.stats.steps++;
  if (G.stats.steps % 10 === 0) saveGame();
  checkDistrict();
  if (await checkTrainers()) return;
  if (tileAt(P.x, P.y) === '"') {
    encSteps++;
    if (encSteps >= 3 && Math.random() < 0.13) { encSteps = 0; await wildBattle(); }
  }
}
function checkDistrict() {
  const d = districtAt(P.x);
  if (d !== lastD) { lastD = d; const D = DISTRICTS[d]; $('#banner').innerHTML = `<b>${esc(D.n)}</b><span>Danger level ${D.min}–${D.max}</span>`; $('#banner').classList.remove('show'); void $('#banner').offsetWidth; $('#banner').classList.add('show'); if (!G.seen.includes(d)) G.seen.push(d); }
}
async function checkTrainers() {
  for (const n of NPCS) {
    if (n.kind !== 'trainer' || G.beaten.includes(n.id)) continue;
    const [vx, vy] = DIRV[n.dir];
    for (let k = 1; k <= 4; k++) {
      const x = n.x + vx * k, y = n.y + vy * k;
      if (x === P.x && y === P.y) { await trainerBattle(n, k); return true; }
      if (!walkable(x, y)) break;
    }
  }
  return false;
}
async function trainerBattle(n, dist) {
  P.busy = true; held.up = held.down = held.left = held.right = false;
  n.alert = performance.now(); SFX.enc();
  await wait(600); n.alert = 0;
  const [vx, vy] = DIRV[n.dir];
  for (let k = 1; k < dist; k++) { n.walkFrom = [n.x, n.y]; n.x += vx; n.y += vy; n.walkT = performance.now(); await wait(200); }
  n.walkFrom = null;
  P.dir = n.dir === 'down' ? 'up' : n.dir === 'up' ? 'down' : n.dir === 'left' ? 'right' : 'left';
  await talk(`<b>${esc(n.n)}:</b> ${esc(n.hi)}`);
  const foes = n.team.map(([k, lv]) => makeFoe(k, lv, { hpMul: n.team.length > 1 ? 0.8 : 1, dm: n.team.length > 1 ? 0.85 : 1 }));
  const r = await startBattle({ foes, trainer: true, d: districtAt(n.x), intro: [`${esc(n.n)} wants to fight!`] });
  if (r === 'win') { G.beaten.push(n.id); setMode('world'); await talk(`<b>${esc(n.n)}:</b> ${esc(n.lo)}`); }
  else enterWorld();
  await postBattle();
  P.busy = false; saveGame();
}
async function wildBattle() {
  P.busy = true; held.up = held.down = held.left = held.right = false;
  const d = districtAt(P.x), D = DISTRICTS[d];
  const r = Math.random(), count = r < D.multi[0] ? 1 : r < D.multi[0] + D.multi[1] ? 2 : 3;
  const base = Math.max(D.min, Math.min(D.max, G.lv + Math.floor(Math.random() * 5) - 3));
  const foes = [];
  for (let i = 0; i < count; i++) foes.push(makeFoe(rnd(D.foes), Math.max(1, Math.min(100, base + Math.floor(Math.random() * 3) - 1 - (count > 1 ? 1 : 0))), { hpMul: count === 1 ? 1 : count === 2 ? 0.75 : 0.6, dm: count === 1 ? 1 : count === 2 ? 0.8 : 0.66 }));
  const intro = count === 1 ? `${cap(art(foes[0].n))} jumps out of the shadows!` : count === 2 ? `${cap(art(foes[0].n))} and ${art(foes[1].n)} block your way!` : 'A whole gang surrounds you!';
  const res = await startBattle({ foes, d, intro: [intro] });
  if (res === 'lose') enterWorld(); else setMode('world');
  await postBattle();
  P.busy = false;
}
const art = n => (/^[AEIOU]/i.test(n) ? 'an ' : 'a ') + n;
async function interact() {
  const [vx, vy] = DIRV[P.dir], x = P.x + vx, y = P.y + vy;
  const n = NPCS.find(n => n.x === x && n.y === y);
  P.busy = true;
  if (n) {
    n.dir = P.dir === 'up' ? 'down' : P.dir === 'down' ? 'up' : P.dir === 'left' ? 'right' : 'left';
    if (n.kind === 'civ') await talk(n.lines.map(l => `<b>${esc(n.n)}:</b> ${esc(l)}`));
    else if (n.kind === 'trainer') { if (G.beaten.includes(n.id)) await talk(`<b>${esc(n.n)}:</b> ${esc(n.lo)}`); else await trainerBattle(n, 1); }
    else if (n.kind === 'boss') await bossFight(n);
    P.busy = false; return;
  }
  const t = tileAt(x, y);
  if (t === 'H') await hideout();
  else if (t === 'C') await safehouse();
  else if (t === 'S') await shop();
  else if (t === 'n') { const d = districtAt(x), D = DISTRICTS[d]; await talk(`<b>${esc(D.n)}</b>. Danger level ${D.min}–${D.max}.${d === 0 ? ' Your hideout is the purple door.' : ' Red door: safehouse. Green door: corner store.'}`); }
  else if (t === 'X' && !barrierOpen(x)) await talk(`Police barricade. ${esc(BOSSES[Math.floor(x / 20)].n)} is guarding the road. Beat them to get through.`);
  else if (t === 'c') await talk(rnd(['A parked car. Its alarm is judging you.', 'Somebody left their keys in it. Heroes do not steal cars.']));
  else if (t === 'h') await talk('A fire hydrant. Heroic restraint: you do not open it.');
  else if (t === 'F') await talk('A fountain full of coins and wishes. Mostly coins.');
  else if (t === '~') await talk('The water is dark and smells like fish. And other things.');
  P.busy = false;
}
async function bossFight(n) {
  const b = n.boss;
  await talk(`<b>${esc(b.n)}:</b> ${esc(b.hi)}`);
  if (G.lv < b.lv - 10 && (await ask(`${esc(b.n)} is level ${b.lv}. You are level ${G.lv}. Fight anyway?`, ['Fight!', 'Maybe later'])) === 1) { showPanel(false); return; }
  const foes = [makeFoe(b.foe, b.lv, { n: b.n, look: b.look, b: b.b, mv: b.mv, boss: true })];
  for (const k of b.team) foes.push(makeFoe(k, b.lv - 4, { hpMul: 0.65, dm: 0.75 }));
  foes.unshift(foes.splice(0, 1)[0]);
  const ordered = foes.length === 3 ? [foes[1], foes[0], foes[2]] : foes;
  const r = await startBattle({ foes: ordered, boss: true, d: n.i, intro: [`${esc(b.n)} and their goons attack!`] });
  if (r === 'win') {
    G.beaten.push(b.id); buildNpcs(); setMode('world');
    await talk(`<b>${esc(b.n)}:</b> ${esc(b.lo)}`);
    if (b.id === 'b5') await ending();
    else await talk(`The barricade lifts. ${esc(DISTRICTS[n.i + 1].n)} is open.`);
    saveGame();
  } else enterWorld();
  await postBattle();
}
async function ending() {
  SFX.fanfare();
  await openModal('THE CITY IS SAVED', `<div class="ending"><canvas id="end-cv" width="80" height="112"></canvas><p><b>${esc(G.name)}</b> defeated Overlord Null at level ${G.lv}.</p><p class="rank">${esc(rankOf(G.lv))}</p><p>${G.lv >= 91 ? 'Humanity sleeps safely tonight. You are, officially, its savior.' : 'Technically you saved humanity. The title committee wants you to hit level 91 first, though. Paperwork.'}</p><p class="small">Battles won: ${G.stats.wins}. Times knocked out: ${G.stats.losses}. Steps walked: ${G.stats.steps}.</p><button class="btn" data-m="ok">Keep patrolling</button></div>`, { noClose: true });
}

// ---------- hideout, safehouse, shop ----------
function rest() { G.hp = heroStats().hp; restorePP(); G.status = null; G.rest = { x: P.x, y: P.y, dir: P.dir }; SFX.heal(); saveGame(); }
async function hideout() {
  playMusic('hideout');
  while (true) {
    const i = await openModal('Your hideout', `<p>A secret base behind a laundromat. It smells like detergent and justice.</p><div class="mlist">
      <button class="btn" data-m="rest">Rest <small>Heal fully, refill PP, save</small></button><button class="btn" data-m="ward">Wardrobe</button>
      <button class="btn" data-m="board">Move board</button><button class="btn" data-m="save">Save game</button><button class="btn ghost" data-m="x">Leave</button></div>`);
    if (i === 'rest') { rest(); await openModal('Your hideout', `<p>You nap on the couch. Fully healed, PP refilled, game saved.</p><button class="btn" data-m="ok">Nice</button>`); }
    else if (i === 'ward') await wardrobe();
    else if (i === 'board') await moveBoard();
    else if (i === 'save') { saveGame(); await openModal('Saved', '<p>Game saved.</p><button class="btn" data-m="ok">OK</button>'); }
    else break;
  }
  playMusic('town');
}
async function safehouse() {
  while (true) {
    const i = await openModal('Safehouse', `<p>A friendly nurse patches up heroes, no questions asked. Well, some questions.</p><div class="mlist">
      <button class="btn" data-m="rest">Rest <small>Heal fully, refill PP, save</small></button><button class="btn" data-m="board">Move board</button><button class="btn ghost" data-m="x">Leave</button></div>`);
    if (i === 'rest') { rest(); await openModal('Safehouse', '<p>All patched up. This is now where you wake up if you get knocked out.</p><button class="btn" data-m="ok">Thanks</button>'); }
    else if (i === 'board') await moveBoard();
    else break;
  }
}
async function shop() {
  let note = 'The clerk does not look up from their phone.';
  while (true) {
    const i = await openModal('Corner store', `<p>${esc(note)}</p><p class="cash">Cash: <b>$${G.cash}</b></p><div class="mlist">${ITEMS.map(it => `<button class="btn shopi" data-m="${it.id}" ${G.cash < it.price ? 'disabled' : ''}><span>${esc(it.n)} <small>${esc(it.d)}</small></span><b>$${it.price}</b><em>×${G.items[it.id] || 0}</em></button>`).join('')}<button class="btn ghost" data-m="x">Leave</button></div>`, { wide: true });
    const it = ITEMS.find(t => t.id === i);
    if (!it) break;
    G.cash -= it.price; G.items[it.id] = (G.items[it.id] || 0) + 1; SFX.coin(); note = `Bought ${it.n}. "Have a heroic day," mumbles the clerk.`; saveGame();
  }
}

// ---------- moves ----------
function moveCard(m, extra = '') {
  const e = EFFECTS[m.tag] || { n: '', c: '#fff' };
  const kind = m.cat === 'atk' ? (m.tgt === 'all' ? 'Attack · all enemies' : 'Attack') : m.cat === 'buff' ? 'Self' : (m.tgt === 'all' ? 'Debuff · all enemies' : 'Debuff');
  return `<div class="mv"><div class="mvh"><b>${esc(m.n)}</b><em style="background:${e.c}">${esc(e.n)}</em></div><div class="mvs">${kind}${m.pw ? ` · Power ${m.pw}` : ''}${m.pw ? ` · Acc ${m.acc}` : ''} · PP ${m.pp}</div><p>${esc(m.d || '')}</p>${extra}</div>`;
}
function learnPP(id) { const m = moveById(id); if (G.ppMax[id] === undefined) { G.ppMax[id] = m.pp; G.pp[id] = m.pp; } }
async function learnMove(id) {
  const m = moveById(id);
  if (G.moves.includes(id)) return;
  if (!G.known.includes(id)) G.known.push(id);
  learnPP(id);
  const empty = G.moves.indexOf(null);
  if (empty >= 0) { G.moves[empty] = id; SFX.lvl(); await say(`${esc(G.name)} learned <b>${esc(m.n)}</b>!`); return; }
  const pick = await openModal('New move!', `<p>${esc(G.name)} wants to learn:</p>${moveCard(m)}<p>Forget a move to make room? Forgotten moves stay on your move board.</p><div class="mlist">${G.moves.map((mid, i) => `<button class="btn" data-m="${i}">Forget ${esc(moveById(mid).n)}</button>`).join('')}<button class="btn ghost" data-m="x">Don't learn it now</button></div>`, { noClose: true });
  if (pick === 'x' || pick === undefined) { await say(`${esc(m.n)} was saved to your move board.`); return; }
  const old = moveById(G.moves[+pick]);
  G.moves[+pick] = id; SFX.lvl();
  await say(`1, 2 and... poof! Forgot ${esc(old.n)} and learned <b>${esc(m.n)}</b>!`);
}
async function moveBoard() {
  let sel = 0;
  while (true) {
    const slots = G.moves.map((id, i) => `<button class="slot ${i === sel ? 'on' : ''}" data-m="s${i}"><small>Slot ${i + 1}</small>${id ? `<b>${esc(moveById(id).n)}</b><span>${G.pp[id]}/${G.ppMax[id]} PP</span>` : '<b>Empty</b>'}</button>`).join('');
    const known = G.known.map(id => { const m = moveById(id), on = G.moves.includes(id); return `<button class="kmove ${on ? 'eq' : ''}" data-m="k${id}">${moveCard(m, on ? '<small class="eqt">Equipped</small>' : '')}</button>`; }).join('');
    const r = await openModal('Move board', `<p>Pick a slot, then pick a move to put in it.</p><div class="slots">${slots}</div><div class="known">${known}</div><button class="btn" data-m="x">Done</button>`, { wide: true });
    if (!r || r === 'x') break;
    if (r[0] === 's') sel = +r.slice(1);
    else {
      const id = r.slice(1), at = G.moves.indexOf(id);
      if (at >= 0) [G.moves[at], G.moves[sel]] = [G.moves[sel], G.moves[at]]; else G.moves[sel] = id;
      SFX.click();
    }
  }
  saveGame();
}

// ---------- progression ----------
async function gainXP(xp) {
  G.xp += xp;
  while (G.lv < 100 && G.xp >= xpNeed(G.lv)) {
    G.xp -= xpNeed(G.lv);
    const old = heroStats(), oldRank = rankOf(G.lv);
    G.lv++;
    const nw = heroStats(); G.hp = Math.min(nw.hp, G.hp + nw.hp - old.hp);
    if (B) B.hero.st = nw, B.hero.lv = G.lv;
    renderHud(); SFX.lvl();
    await say(`${esc(G.name)} grew to <b>level ${G.lv}</b>!`);
    await openModal(`Level ${G.lv}!`, `<table class="lvt">${Object.keys(nw).map(k => `<tr><td>${{ hp: 'HP', atk: 'Attack', def: 'Defense', spd: 'Speed', pow: 'Power' }[k]}</td><td>${old[k]}</td><td class="up">+${nw[k] - old[k]}</td><td><b>${nw[k]}</b></td></tr>`).join('')}</table><button class="btn" data-m="ok">Continue</button>`, { noClose: true });
    if (rankOf(G.lv) !== oldRank) await rankUp();
    if (G.lv === 10 && G.power == null) await powerReveal();
    else if (G.power != null) { const pm = powerMoves(G.power).find(m => m.lvl === G.lv); if (pm) await learnMove(pm.id); }
    if (LEARNSET[G.lv]) await learnMove(LEARNSET[G.lv].id);
  }
  if (G.lv >= 100) G.xp = 0;
  renderHud();
}
async function rankUp() {
  SFX.fanfare();
  const i = RANKS.indexOf(rankOf(G.lv));
  await openModal('New rank!', `<div class="rankup"><small>Rank ${i + 1} of 10</small><h2>${esc(rankOf(G.lv))}</h2><p>${esc(['', 'You bought a mask. A real one. People are starting to notice.', 'The neighborhood watch has your poster on their fridge.', 'The mayor knows your name. Mispronounces it, but knows it.', 'You have a fan club. It meets on Tuesdays.', 'Kids dress up as you for Halloween.', 'There is a statue of you. It looks nothing like you.', 'The army calls YOU for help now.', 'Other countries send thank-you cards.', 'Humanity owes you one. A big one.'][i])}</p></div><button class="btn" data-m="ok">Onward</button>`, { noClose: true });
}
async function powerReveal() {
  const pi = Math.floor(Math.random() * POWERS.length);
  const done = openModal('SUPERPOWER UNLOCKED', `<div class="reel"><p>Level 10. Something strange is happening to you...</p><div id="reel">???</div><div id="reel-info"></div><button class="btn" data-m="ok" id="reel-ok" disabled>...</button></div>`, { noClose: true });
  SFX.whoosh();
  let k = 0;
  await new Promise(res => { const step = () => { k++; $('#reel').textContent = rnd(POWERS).n; SFX.tick(); if (k < 26) setTimeout(step, 40 + k * k * 0.6); else res(); }; step(); });
  G.power = pi;
  const p = POWERS[pi], sig = powerMoves(pi)[0];
  $('#reel').textContent = p.n; $('#reel').classList.add('got'); SFX.fanfare();
  $('#reel-info').innerHTML = `<div class="chips">${p.e.map(t => `<em style="background:${EFFECTS[t].c}">${EFFECTS[t].n}</em>`).join('')}</div>${moveCard(sig)}<p>More techniques unlock at levels ${POWER_UNLOCKS.slice(1).join(', ')}. You are officially a superhero, and your costume is ready.</p>`;
  $('#reel-ok').disabled = false; $('#reel-ok').textContent = 'Amazing'; $('#reel-ok').focus();
  await done;
  await learnMove(sig.id);
  G.look.outfit = 'costume';
  if (B) { G.cosPending = true; await say('Your costume is waiting. You can design it right after this fight.'); }
  else await wardrobe('cos');
}
async function postBattle() {
  if (G.cosPending && MODE === 'world') { delete G.cosPending; await wardrobe('cos'); }
}

// ---------- creator / wardrobe ----------
let CR = null;
function openCreator(mode, tab) {
  return new Promise(res => {
    CR = { mode, tab: tab || 'body', view: 'front', res, look: JSON.parse(JSON.stringify(mode === 'new' ? randomLook() : G.look)), name: mode === 'new' ? rnd(['Captain Average', 'The Moth', 'Night Pigeon', 'Lady Justice-ish', 'Kid Volt', 'Mister Mild']) : G.name };
    if (mode === 'new') CR.look.mask = 'none';
    setMode('create'); renderCreator();
  });
}
async function wardrobe(tab) {
  const back = MODE;
  const look = await openCreator('edit', tab);
  if (look) { G.look = look; saveGame(); }
  if (back === 'world') { setMode('world'); } else setMode(back);
}
function renderCreator() {
  const L = CR.look, C = L.cos;
  const lockCos = CR.mode === 'new' || G.power == null;
  $('#c-head').textContent = CR.mode === 'new' ? 'Create your hero' : 'Wardrobe';
  $('#c-name').value = CR.name; $('#c-namerow').hidden = CR.mode !== 'new';
  $('#c-tabs').innerHTML = [['body', 'Body'], ['clothes', 'Street clothes'], ['cos', lockCos ? 'Costume (Lv 10)' : 'Costume']].map(([k, n]) => `<button class="tab ${CR.tab === k ? 'on' : ''}" data-tab="${k}" ${k === 'cos' && lockCos ? 'disabled' : ''}>${n}</button>`).join('');
  const rows = [];
  const cyc = (label, key, list, obj = L) => rows.push(`<div class="row"><span>${label}</span><div class="cyc"><button data-cyc="${key}" data-d="-1" data-o="${obj === L ? 'L' : 'C'}" aria-label="Previous ${label}">◀</button><b>${esc(LABEL[obj[key]] || cap(String(obj[key])))}</b><button data-cyc="${key}" data-d="1" data-o="${obj === L ? 'L' : 'C'}" aria-label="Next ${label}">▶</button></div></div>`);
  const sw = (label, key, list, obj = L) => rows.push(`<div class="row"><span>${label}</span><div class="sw">${list.map(c => `<button style="background:${c}" class="${obj[key] === c ? 'on' : ''}" data-sw="${key}" data-c="${c}" data-o="${obj === L ? 'L' : 'C'}" aria-label="${label} ${c}"></button>`).join('')}</div></div>`);
  if (CR.tab === 'body') { cyc('Figure', 'fig', OPT.fig); cyc('Body type', 'body', OPT.body); cyc('Hair', 'hair', OPT.hair); sw('Hair colour', 'hairC', OPT.hairC); sw('Eyes', 'eye', OPT.eye); sw('Skin', 'skin', OPT.skin); }
  else if (CR.tab === 'clothes') { cyc('Top', 'top', OPT.top); sw('Top colour', 'shirt', OPT.shirt); cyc('Bottoms', 'bottom', OPT.bottom); sw('Bottoms colour', 'pants', OPT.pants); sw('Shoes', 'shoes', OPT.shoes); cyc('Disguise', 'mask', OPT.civMask); if (G && G.power != null) rows.push(`<div class="row"><span>Wear</span><div class="seg"><button class="${L.outfit === 'civ' ? 'on' : ''}" data-act="wearciv">Street clothes</button><button class="${L.outfit === 'costume' ? 'on' : ''}" data-act="wearcos">Costume</button></div></div>`); }
  else {
    rows.push(`<div class="row"><span>Wear</span><div class="seg"><button class="${L.outfit === 'civ' ? 'on' : ''}" data-act="wearciv">Street clothes</button><button class="${L.outfit === 'costume' ? 'on' : ''}" data-act="wearcos">Costume</button></div></div>`);
    cyc('Suit', 'suit', OPT.suit, C); cyc('Pattern', 'pat', OPT.pat, C); sw('Main colour', 'c1', OPT.costumeC, C); sw('Accent colour', 'c2', OPT.costumeC, C);
    cyc('Cape', 'cape', OPT.cape, C); if (C.cape !== 'none') sw('Cape colour', 'capeC', OPT.costumeC, C);
    rows.push(`<div class="row"><span>Briefs over tights</span><div class="seg"><button class="${C.briefs ? 'on' : ''}" data-act="briefs1">Yes, obviously</button><button class="${!C.briefs ? 'on' : ''}" data-act="briefs0">No</button></div></div>`);
    if (C.briefs) sw('Briefs colour', 'briefsC', OPT.costumeC, C);
    cyc('Belt', 'belt', OPT.belt, C); cyc('Emblem', 'emblem', OPT.emblem, C); cyc('Gloves', 'gloves', OPT.gloves, C); cyc('Boots', 'boots', OPT.boots, C);
    cyc('Mask', 'mask', OPT.cosMask, C); if (['domino', 'cowl', 'helmet', 'bandana', 'lucha'].includes(C.mask)) sw('Mask colour', 'maskC', OPT.costumeC, C);
    cyc('Extra', 'extra', OPT.extra, C);
  }
  $('#c-rows').innerHTML = rows.join('');
  $('#c-next').textContent = CR.mode === 'new' ? 'Next: pick your moves' : 'Done';
  $('#c-cancel').hidden = CR.mode === 'new';
  drawPreview();
}
function drawPreview() {
  const cv = $('#c-pv'), c = cv.getContext('2d');
  c.clearRect(0, 0, cv.width, cv.height);
  const g = c.createRadialGradient(48, 120, 4, 48, 100, 70); g.addColorStop(0, '#3a2a6a'); g.addColorStop(1, '#1a1230'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(48, 121, 20, 4, 0, 0, 7); c.fill();
  drawSprite(c, sprite(CR.look, { view: CR.view, scale: 1.05, pose: CR.view === 'front' ? 'idle' : 'idle', sway: 0 }), 48, 122);
}
function creatorClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const L = CR.look, C = L.cos; SFX.click();
  if (b.dataset.tab) { CR.tab = b.dataset.tab; if (CR.tab === 'cos') L.outfit = 'costume'; }
  else if (b.dataset.cyc) { const o = b.dataset.o === 'L' ? L : C, key = b.dataset.cyc, list = OPT[{ mask: o === L ? 'civMask' : 'cosMask' }[key] || key]; const i = list.indexOf(o[key]); o[key] = list[(i + +b.dataset.d + list.length) % list.length]; }
  else if (b.dataset.sw) { const o = b.dataset.o === 'L' ? L : C; o[b.dataset.sw] = b.dataset.c; }
  else if (b.dataset.act) { const a = b.dataset.act; if (a === 'wearciv') L.outfit = 'civ'; if (a === 'wearcos') L.outfit = 'costume'; if (a === 'briefs1') C.briefs = true; if (a === 'briefs0') C.briefs = false; }
  else if (b.dataset.rot) { const vs = ['front', 'right', 'back', 'left']; CR.view = vs[(vs.indexOf(CR.view) + +b.dataset.rot + 4) % 4]; }
  else if (b.id === 'c-rand') { const keep = { outfit: L.outfit, cos: L.cos }; if (CR.tab === 'cos') L.cos = randomCostume(); else { CR.look = Object.assign(randomLook(), CR.tab === 'body' || CR.mode !== 'new' ? keep : {}); if (CR.mode === 'new') CR.look.mask = 'none'; } }
  else if (b.id === 'c-next') { CR.name = ($('#c-name').value || '').trim().slice(0, 18) || 'Nameless Hero'; const r = CR.res; CR.res = null; r(CR.look); return; }
  else if (b.id === 'c-cancel') { const r = CR.res; CR.res = null; r(null); return; }
  else return;
  renderCreator();
}

// ---------- starting moves ----------
function pickMoves() {
  return new Promise(res => {
    const pick = { atk: null, buff: null, debuff: null };
    setMode('moves');
    const render = () => {
      $('#mv-cols').innerHTML = [['atk', 'Attack', 'Hit things.'], ['buff', 'Self-boost', 'Heal or power up.'], ['debuff', 'Dirty trick', 'Weaken the enemy.']].map(([k, n, d]) => `<section><h3>${n}</h3><p class="small">${d}</p>${STARTER[k].map(m => `<button class="mvpick ${pick[k] === m.id ? 'on' : ''}" data-k="${k}" data-id="${m.id}">${moveCard(m)}</button>`).join('')}</section>`).join('');
      $('#mv-go').disabled = !(pick.atk && pick.buff && pick.debuff);
    };
    $('#mv-cols').onclick = e => { const b = e.target.closest('.mvpick'); if (!b) return; SFX.click(); pick[b.dataset.k] = b.dataset.id; render(); };
    $('#mv-go').onclick = () => { SFX.click(); res(pick); };
    $('#mv-back').onclick = () => { SFX.click(); res(null); };
    render();
  });
}
async function startNewGame() {
  if (loadSave() && !(await confirmBox('Start a new game? Your saved hero will be overwritten.'))) return;
  let look, picks;
  while (true) {
    look = await openCreator('new');
    picks = await pickMoves();
    if (picks) break;
  }
  newGame(look, CR.name, picks);
  saveGame();
  enterWorld();
  P.busy = true;
  await talk([`This is Old Town. Somebody has to keep it safe. Today, that somebody is <b>${esc(G.name)}</b>.`, 'Walk into the dark, grimy alleys to find trouble. Talk to people with <kbd>Z</kbd> or <kbd>A</kbd>.', 'Hurt? Your hideout is the purple door right behind you. Reach level 10 and you will get a real superpower.']);
  P.busy = false;
}
function confirmBox(text) { return openModal('Are you sure?', `<p>${esc(text)}</p><div class="mlist"><button class="btn" data-m="yes">Yes</button><button class="btn ghost" data-m="no">No</button></div>`).then(v => v === 'yes'); }

// ---------- menus ----------
async function pauseMenu() {
  if (P.busy || MODE !== 'world') return;
  P.busy = true; held.up = held.down = held.left = held.right = false;
  while (true) {
    const st = heroStats();
    const i = await openModal('Menu', `<div class="herocard"><canvas id="hc-cv" width="72" height="104"></canvas><div><h3>${esc(G.name)}</h3><p class="rank">${esc(rankOf(G.lv))}</p><p>Level ${G.lv} · HP ${G.hp}/${st.hp} · $${G.cash}</p><div class="xbar big"><i style="width:${G.xp / xpNeed(G.lv) * 100}%"></i></div><p class="small">${G.xp}/${xpNeed(G.lv)} XP to next level</p><p class="small">Attack ${st.atk} · Defense ${st.def} · Speed ${st.spd} · Power ${st.pow}</p>${G.power != null ? `<p>Superpower: <b>${esc(POWERS[G.power].n)}</b></p>` : '<p class="small">Superpower: unlocks at level 10</p>'}</div></div>
      <div class="mlist two"><button class="btn" data-m="board">Moves</button><button class="btn" data-m="bag">Bag</button><button class="btn" data-m="ward">Wardrobe</button><button class="btn" data-m="save">Save</button><button class="btn" data-m="set">Settings</button><button class="btn ghost" data-m="title">Quit to title</button></div>`);
    if (i === 'board') await moveBoard();
    else if (i === 'bag') await bagMenu();
    else if (i === 'ward') { await wardrobe(); break; }
    else if (i === 'save') { saveGame(); await openModal('Saved', '<p>Game saved.</p><button class="btn" data-m="ok">OK</button>'); }
    else if (i === 'set') await settingsMenu();
    else if (i === 'title') { saveGame(); showTitle(); P.busy = false; return; }
    else break;
  }
  P.busy = false;
}
async function bagMenu() {
  while (true) {
    const st = heroStats();
    const i = await openModal('Bag', `<p>HP ${G.hp}/${st.hp} · $${G.cash}</p><div class="mlist">${ITEMS.map(it => `<button class="btn shopi" data-m="${it.id}" ${!G.items[it.id] || ['smoke', 'sauce', 'coffee'].includes(it.id) ? 'disabled' : ''}><span>${esc(it.n)} <small>${esc(it.d)}</small></span><em>×${G.items[it.id] || 0}</em></button>`).join('')}<button class="btn ghost" data-m="x">Back</button></div>`);
    const it = ITEMS.find(t => t.id === i);
    if (!it) return;
    if (G.hp >= st.hp) { await openModal('Bag', '<p>You are already at full health.</p><button class="btn" data-m="ok">OK</button>'); continue; }
    G.items[it.id]--; G.hp = Math.min(st.hp, G.hp + (it.id === 'burrito' ? st.hp : Math.ceil(st.hp * 0.4))); SFX.heal(); updateWHud();
  }
}
async function settingsMenu() {
  const chk = (k, l) => `<label class="srow"><span>${l}</span><input type="checkbox" data-set="${k}" ${SET[k] ? 'checked' : ''}></label>`;
  const rng = (k, l) => `<label class="srow"><span>${l}</span><input type="range" min="0" max="1" step="0.05" data-set="${k}" value="${SET[k]}"></label>`;
  const sel = (k, l, o) => `<label class="srow"><span>${l}</span><select data-set="${k}">${o.map(([v, n]) => `<option value="${v}" ${SET[k] === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
  await openModal('Settings', `${chk('sfx', 'Sound effects')}${chk('music', 'Music')}${rng('vol', 'Master volume')}${rng('mvol', 'Music volume')}${sel('text', 'Battle text speed', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']])}${chk('shake', 'Screen shake')}${sel('pad', 'Touch controls', [['auto', 'Automatic'], ['on', 'Always show'], ['off', 'Hide']])}
    <p class="small">Keys: arrows or WASD to move, Shift to run, Z / Enter to talk and confirm, X / Esc for the menu and to go back, M to mute.</p><button class="btn" data-m="ok">Done</button>`);
}
function onSettingChange(e) {
  const el = e.target.closest('[data-set]'); if (!el) return;
  const k = el.dataset.set; SET[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value;
  saveSettings(); fitStage();
}
function applySettings() { $('#mute').textContent = SET.muted ? 'Sound off' : 'Sound on'; }
function updateWHud() {
  if (!G) return;
  const st = heroStats(), p = G.hp / st.hp;
  $('#whud').innerHTML = `<div class="hb hero mini"><div class="hbn"><b>${esc(G.name)}</b><span>Lv${G.lv}</span></div><div class="bar"><i class="${hpCol(p)}" style="width:${p * 100}%"></i></div><div class="hpn">${G.hp}/${st.hp} · ${esc(rankOf(G.lv))}</div></div>`;
}

// ---------- title ----------
function showTitle() {
  B = null; setMode('title');
  const s = loadSave();
  $('#t-cont').hidden = !s;
  if (s) { $('#t-cont small').textContent = `${s.name}, Lv ${s.lv} · ${rankOf(s.lv)}`; }
  drawTitleArt();
}
function drawTitleArt() {
  const cv = $('#t-cv'), c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height);
  const s = loadSave(), looks = [s ? Object.assign({}, s.look, { outfit: s.power != null ? 'costume' : s.look.outfit }) : null, FOES.punk.look(), FOES.sentry.look(), FOES.ghost.look()];
  const hero = looks[0] || Object.assign(randomLook(), { outfit: 'costume', mask: 'none' });
  drawSprite(c, sprite(looks[1], { view: 'front', scale: 0.9, pose: 'guard' }), 150, 118);
  drawSprite(c, sprite(looks[2], { view: 'front', scale: 0.8, pose: 'guard' }), 196, 112);
  drawSprite(c, sprite(looks[3], { view: 'front', scale: 0.8 }), 236, 104);
  drawSprite(c, sprite(hero, { view: 'back', scale: 1.4, pose: 'guard' }), 60, 196);
}

// ---------- render loop ----------
let lastT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
  const c = $('#cv').getContext('2d');
  c.imageSmoothingEnabled = false;
  if (MODE === 'battle' && B) drawBattle(c, now);
  else if (MODE === 'world' && G) { updateWorld(dt); drawWorld(c, now / 1000); }
  requestAnimationFrame(frame);
}
function drawWorld(c, t) {
  if (!MAP_CV) renderMap();
  const fx = P.moving ? P.x + (P.tx - P.x) * P.prog : P.x, fy = P.moving ? P.y + (P.ty - P.y) * P.prog : P.y;
  const cx = Math.round(Math.max(0, Math.min(MAP_W * TS - 320, fx * TS + 8 - 160))), cy = Math.round(Math.max(0, Math.min(MAP_H * TS - 180, fy * TS + 8 - 96)));
  c.fillStyle = '#000'; c.fillRect(0, 0, 320, 180);
  c.drawImage(MAP_CV, cx, cy, 320, 180, 0, 0, 320, 180);
  drawMapLive(c, cx, cy, t);
  // barricades
  for (let x = 19; x < MAP_W; x += 20) if (!barrierOpen(x)) for (let y = 10; y <= 13; y++) objectTile(c, 'X', x * TS - cx, y * TS - cy, x, y, DSTYLE[0], 0);
  // entities sorted by y
  const ents = NPCS.map(n => {
    let nx = n.x, ny = n.y;
    if (n.walkFrom) { const k = Math.min(1, (performance.now() - n.walkT) / 200); nx = n.walkFrom[0] + (n.x - n.walkFrom[0]) * k; ny = n.walkFrom[1] + (n.y - n.walkFrom[1]) * k; }
    return { y: ny, x: nx, L: n.L, dir: n.dir, n, walk: !!n.walkFrom };
  });
  ents.push({ y: fy, x: fx, L: G.look, dir: P.dir, me: 1, walk: P.moving });
  ents.sort((a, b) => a.y - b.y);
  const VIEW = { down: 'front', up: 'back', left: 'left', right: 'right' };
  for (const e of ents) {
    const X = Math.round(e.x * TS + 8 - cx), Y = Math.round(e.y * TS + 15 - cy);
    if (X < -20 || X > 340 || Y < -10 || Y > 210) continue;
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(X, Y - 1, 6, 2.5, 0, 0, 7); c.fill();
    const kind = e.L.kind || 'human';
    if (kind !== 'human') { drawSprite(c, sprite(e.L, { view: 'front', scale: kind === 'blob' ? 0.5 : 0.36, ph: (Math.floor(t * 4) % 4) * Math.PI / 2 }), X, Y - (kind === 'drone' ? 2 : 0)); }
    else {
      const ph = e.walk ? [0, Math.PI / 2, Math.PI, Math.PI * 1.5][(e.me ? P.frame * 2 + (P.prog > 0.5 ? 1 : 0) : Math.floor(t * 8)) % 4] : 0;
      drawSprite(c, sprite(e.L, { view: VIEW[e.dir], scale: 0.42, chibi: true, pose: e.walk ? 'walk' : 'idle', ph }), X, Y);
    }
    if (e.n && e.n.alert) { c.fillStyle = '#fff'; c.fillRect(X - 3, Y - 40, 7, 10); c.fillStyle = '#d6262e'; c.fillRect(X - 1, Y - 38, 3, 5); c.fillRect(X - 1, Y - 32, 3, 1); }
    if (e.n && e.n.kind === 'boss') { c.font = '8px Silkscreen'; c.fillStyle = '#ffd23f'; c.textAlign = 'center'; c.fillText('BOSS', X, Y - 32 - Math.round(Math.abs(Math.sin(t * 3)) * 2)); c.textAlign = 'left'; }
  }
  // lighting by district (blend between districts)
  const d = fx / 20, d0 = Math.max(0, Math.min(4, Math.floor(d - 0.5))), k = Math.max(0, Math.min(1, d - 0.5 - d0));
  c.fillStyle = DSTYLE[d0].tint; c.fillRect(0, 0, 320, 180);
  if (k > 0 && d0 < 4) { c.globalAlpha = k; c.fillStyle = DSTYLE[d0 + 1].tint; c.fillRect(0, 0, 320, 180); c.globalAlpha = 1; }
  if (!drawWorld.vig) { const v = document.createElement('canvas'); v.width = 320; v.height = 180; const vc = v.getContext('2d'); const g = vc.createRadialGradient(160, 90, 90, 160, 90, 200); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,4,24,0.45)'); vc.fillStyle = g; vc.fillRect(0, 0, 320, 180); drawWorld.vig = v; }
  c.drawImage(drawWorld.vig, 0, 0);
  if (tileAt(P.x, P.y) === '"') { c.fillStyle = 'rgba(80,20,80,0.12)'; c.fillRect(0, 0, 320, 180); }
  if (Math.floor(t * 4) % 8 === 0) updateWHud();
}

// ---------- input ----------
const KEYMAP = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
function pressA() {
  if (!$('#modal').hidden) return;
  if (sayRes) { sayRes(); return; }
  if (cmdList) { const f = document.activeElement; if (f && f.classList.contains('cmd')) f.click(); return; }
  if (MODE === 'world' && !P.busy && !P.moving) interact();
}
function pressB() {
  if (!$('#modal').hidden) { if (!$('#m-close').hidden) closeModal('x'); return; }
  if (sayRes) { sayRes(); return; }
  if (cmdList) { const b = cmdList.find(c => c.c === 'back'); if (b) { SFX.click(); b.f(); } return; }
  if (MODE === 'world') pauseMenu();
}
function onKey(e) {
  if (e.target.closest && e.target.closest('input[type=text], select')) { if (e.key === 'Escape') e.target.blur(); return; }
  const k = e.key;
  if (k === 'm' || k === 'M') { SET.muted = !SET.muted; saveSettings(); return; }
  if (KEYMAP[k] && MODE === 'world' && !cmdList && $('#modal').hidden) { held[KEYMAP[k]] = true; e.preventDefault(); return; }
  if (KEYMAP[k] && cmdList) { e.preventDefault(); const v = DIRV[KEYMAP[k]]; navCmds(v[0], v[1]); return; }
  if (k === 'Shift') held.run = true;
  if (['z', 'Z', 'Enter', ' '].includes(k)) {
    if (!$('#modal').hidden || MODE === 'create' || MODE === 'moves' || MODE === 'title') return;
    if (cmdList && document.activeElement && document.activeElement.classList.contains('cmd') && k !== 'z' && k !== 'Z') return;
    e.preventDefault(); pressA();
  }
  if (['x', 'X', 'Escape', 'Backspace'].includes(k)) { if (MODE === 'world' || MODE === 'battle' || !$('#modal').hidden) { e.preventDefault(); pressB(); } }
}
function onKeyUp(e) { if (KEYMAP[e.key]) held[KEYMAP[e.key]] = false; if (e.key === 'Shift') held.run = false; }

// ---------- boot ----------
function init() {
  document.addEventListener('keydown', onKey); document.addEventListener('keyup', onKeyUp);
  window.addEventListener('resize', fitStage);
  window.addEventListener('blur', () => { for (const k in held) held[k] = false; });
  $('#cmds').addEventListener('click', onCmdClick);
  $('#panel').addEventListener('click', e => { if (!e.target.closest('.cmd') && sayRes) sayRes(); });
  $('#cv').addEventListener('click', e => {
    if (B && B.picking) { const r = $('#cv').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 320, y = (e.clientY - r.top) / r.height * 180; const f = B.picking.find(f => { const [fx, fy] = foeXY(f); return Math.abs(x - fx) < 22 && y < fy + 4 && y > fy - 90; }); if (f && B.onPick) { SFX.click(); B.onPick(f); } }
    else if (sayRes) sayRes();
  });
  $('#modal').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b && !b.disabled) { SFX.click(); closeModal(b.dataset.m); } if (e.target.id === 'm-close') closeModal('x'); });
  $('#m-body').addEventListener('input', onSettingChange); $('#m-body').addEventListener('change', onSettingChange);
  $('#s-create').addEventListener('click', creatorClick);
  $('#t-new').onclick = () => { SFX.click(); startNewGame(); };
  $('#t-cont').onclick = () => { SFX.click(); G = loadSave(); if (G) enterWorld(); };
  $('#t-set').onclick = () => { SFX.click(); settingsMenu(); };
  $('#mute').onclick = () => { SET.muted = !SET.muted; saveSettings(); };
  $('#menu-btn').onclick = () => { SFX.click(); if (MODE === 'world') pauseMenu(); };
  // touch pad
  $$('#pad [data-dir]').forEach(b => {
    const d = b.dataset.dir;
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (cmdList) { const v = DIRV[d]; navCmds(v[0], v[1]); return; } held[d] = true; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointerup', () => held[d] = false); b.addEventListener('pointercancel', () => held[d] = false); b.addEventListener('lostpointercapture', () => held[d] = false);
  });
  $('#pad-a').addEventListener('pointerdown', e => { e.preventDefault(); pressA(); });
  $('#pad-b').addEventListener('pointerdown', e => { e.preventDefault(); pressB(); });
  const kick = () => { audio(); playMusic(MUS.track || 'title'); };
  document.addEventListener('pointerdown', kick, { once: true }); document.addEventListener('keydown', kick, { once: true });
  applySettings();
  showTitle();
  requestAnimationFrame(frame);
}
