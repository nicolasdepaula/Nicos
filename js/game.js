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
const BODY_MOD = { buff: { atk: 8, def: 4, spd: -4 }, skinny: { spd: 8, def: -4 }, round: { hp: 10, def: 6, spd: -6 }, tiny: { spd: 10, hp: -6 }, average: {},
  lean: { spd: 8, def: -4 }, stocky: { atk: 6, def: 6, hp: 4, spd: -6 }, curvy: { hp: 6, pow: 4, def: -4 } };
function heroStats() {
  const m = BODY_MOD[G.look.body] || {}, s = {};
  for (const k in HERO_BASE) s[k] = statFrom(HERO_BASE[k] + (m[k] || 0), G.lv, k === 'hp');
  return s;
}
const xpNeed = lv => 12 + lv * 12;
function randomLook() {
  const fig = rnd(OPT.fig);
  return {
    fig, body: rnd(BODIES[fig]), hair: rnd(fig === 'fem' ? ['ponytail', 'bun', 'loose', 'bob', 'braid', 'halfup', 'swept', 'fringe', 'afro'] : ['messy', 'short', 'spiky', 'wavy', 'sidepart', 'tied', 'manbun', 'shaven', 'shaggy', 'afro']), hairC: rnd(OPT.hairC.slice(0, 8)),
    eye: rnd(OPT.eye), skin: rnd(OPT.skin.slice(0, 6)), fit: rnd(OPT.fit), top: rnd(OPT.top), shirt: orRnd(OPT.shirt), under: 'orig', bottom: rnd(['jeans', 'cargo', 'shorts', fig === 'fem' ? rnd(['skirt', 'longskirt']) : 'cargo']), pants: orRnd(OPT.pants),
    tie: Math.random() < 0.15 ? 'plaid' : 'none', tieC: rnd(OPT.shirt),
    shoes: orRnd(OPT.shoes), mask: rnd(OPT.civMask.slice(1)), outfit: 'civ', cos: randomCostume(),
  };
}
// an outfit's own colour most of the time, a random one otherwise
const orRnd = (list) => Math.random() < 0.6 ? 'orig' : rnd(list);
function randomCostume() {
  // most new heroes keep a suit's own colours; some get a fresh coat of paint
  const own = Math.random() < 0.6, c1 = own ? 'orig' : rnd(OPT.costumeC), c2 = own ? 'orig' : rnd(OPT.costumeC.filter(c => c !== c1));
  return { fit: rnd(OPT.fit), c3: 'orig', suit: 'spandex', c1, c2, pat: rnd(OPT.pat), cape: rnd(['short', 'long']), capeC: c2, briefs: Math.random() < 0.5, briefsC: c2, belt: 'utility', emblem: Math.random() < 0.25 ? rnd(OPT.emblem.slice(0, 7)) : 'none', gloves: 'short', boots: 'tall', mask: 'domino', maskC: rnd(OPT.costumeC), extra: 'none' };
}
function newGame(look, name, picks) {
  G = {
    v: 2, name, look, style: picks.style, lv: 1, xp: 0, hp: 0, moves: [picks.atk, picks.buff, picks.debuff, null], known: [picks.atk, picks.buff, picks.debuff], pp: {}, ppMax: {},
    power: null, cash: 40, items: { bar: 3, burrito: 0, coffee: 1, sauce: 0, smoke: 1 }, d: 0,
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
  for (const id of ['title', 'intro', 'create', 'moves']) $('#s-' + id).hidden = m !== id;
  $('#game').hidden = !(m === 'hub' || m === 'battle');
  document.body.dataset.mode = m;
  $('#bhud').hidden = m !== 'battle';
  $('#whud').hidden = m !== 'hub';
  $('#hub').hidden = m !== 'hub';
  if (m === 'hub') { showPanel(false); updateWHud(); playMusic('town'); }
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
}

// ---------- message box ----------
let sayRes = null;
function showPanel(on) { $('#panel').hidden = !on; document.body.classList.toggle('talking', !!on); }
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
async function talk(lines) { for (const l of [].concat(lines)) await say(l); if (MODE === 'hub') showPanel(false); }
let cmdList = null, cmdCols = 2;
function showCmds(list, cols = 2, cls = '') {
  cmdList = list; cmdCols = cols;
  const el = $('#cmds'); el.className = cls;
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

// ---------- the hub: pick your next fight ----------
// Each district has two rivals and a boss. Beat both rivals to call out the boss; beat the boss to unlock the next district.
const TRAINERS = [
  { id: 't1', d: 0, n: 'Punk Vex', team: [['punk', 5]], hi: 'Hey! This plaza is Vex territory! Pay the toll!', lo: 'Ow. Okay. You can use the plaza. Whatever.' },
  { id: 't2', d: 0, n: 'Graffiti Kid Rio', team: [['goon', 8], ['snatcher', 7]], hi: 'You stepped on my art! It was on the ground! It\'s floor art!', lo: 'Fine! I\'ll paint you as the hero. With a big nose.' },
  { id: 't3', d: 1, n: 'Deckhand Sal', team: [['dock', 17]], hi: 'Landlubber on my dock! Time for a beating!', lo: 'Arr. You fight like a seasoned sailor.' },
  { id: 't4', d: 1, n: 'Biker Twins', team: [['biker', 23], ['biker', 22]], hi: 'Nobody rides through here without our say-so!', lo: 'Our bikes... are actually fine. We are not.' },
  { id: 't5', d: 2, n: 'Ninja Kenta', team: [['ninja', 35]], hi: '...', lo: '...Well fought.' },
  { id: 't6', d: 2, n: 'Security Unit 7', team: [['sentry', 45], ['drone', 44]], hi: 'INTRUDER DETECTED. INITIATING HOSTILITY.', lo: 'ERROR. ERROR. HOSTILITY FAILED.' },
  { id: 't7', d: 3, n: 'Lord Snobsworth', team: [['dandy', 60]], hi: 'You are simply not on the guest list, peasant.', lo: 'I shall write a strongly worded letter.' },
  { id: 't8', d: 3, n: 'The Haunted Gardener', team: [['ghost', 67], ['eliteninja', 66]], hi: 'The garden is haunted. So am I. Leave.', lo: 'The roses... they approve of you.' },
  { id: 't9', d: 4, n: 'Commander Byte', team: [['cyber', 83]], hi: 'Overlord Null predicted you would come. Probability of your survival: low.', lo: 'Recalculating...' },
  { id: 't10', d: 4, n: 'Null\'s Experiments', team: [['wraith', 91], ['megablob', 90]], hi: 'GRAAAAH!', lo: '...blorp.' },
];
const TIPS = [
  ['Mrs. Edna says: hurt? Rest. It is free, and so is my advice.', 'A jogger heard heroes get a real superpower at level 10. Who decides that? Nobody knows.'],
  ['A fisherman says: sewer slime hates fire, ice and electricity. Punching it just makes it jiggle.', 'Captain Barnacle runs the docks. Level 30. And mean.'],
  ['An engineer says: robots and drones fry with electricity and water.', 'Don\'t bother insulting robots. No feelings. People have tried.'],
  ['A butler says: ghosts can\'t be punched. Light, loud noise and see-through powers work.', 'Word is a technique called Radiant Punch comes to heroes around level 45.'],
  ['A rebel says: Overlord Null is level 100. Bring snacks. So many snacks.'],
];
const HUB = { guest: null, tip: '' };
const RIVAL_LOOK = {};
const unlocked = d => d === 0 || G.beaten.includes(BOSSES[d - 1].id);
const rivalLook = t => RIVAL_LOOK[t.id] || (RIVAL_LOOK[t.id] = Object.assign(FOES[t.team[0][0]].look(), { expr: 'angry' }));
function enterHub() {
  if (G.d === undefined) G.d = 0;
  HUB.guest = null; HUB.tip = rnd(TIPS[G.d]);
  setMode('hub'); renderHub();
}
function renderHub() {
  const d = G.d, D = DISTRICTS[d], boss = BOSSES[d];
  const rivals = TRAINERS.filter(t => t.d === d), next = rivals.find(t => !G.beaten.includes(t.id));
  const bossDone = G.beaten.includes(boss.id), rivalsDone = !next;
  const btn = (k, t, sub, o = {}) => `<button class="hbtn ${o.c || ''}" data-h="${k}" ${o.dis ? 'disabled' : ''}><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  $('#hub').innerHTML = `<div class="hhead"><h2>${esc(D.n)}</h2><span>Danger level ${D.min}–${D.max}</span></div>
    <div class="hgrid">
      ${btn('patrol', 'Patrol', 'Random street fight', { c: 'main' })}
      ${next ? btn('rival', 'Rival: ' + esc(next.n), 'Lv ' + next.team.map(x => x[1]).join(' + ')) : btn('rival', 'Rivals beaten', 'Both rivals beaten', { dis: true })}
      ${bossDone ? btn('boss', 'Rematch: ' + esc(boss.n), 'Lv ' + boss.lv) : btn('boss', 'Boss: ' + esc(boss.n), rivalsDone ? 'Lv ' + boss.lv : 'Beat both rivals first', { c: 'boss', dis: !rivalsDone })}
      ${btn('travel', 'Travel', DISTRICTS.filter((x, i) => unlocked(i)).length + ' of 5 districts open')}
      ${btn('rest', 'Rest', G.hp < heroStats().hp ? 'Heal and refill PP' : 'You are fit to fight')}
      ${btn('shop', 'Corner store', '$' + G.cash)}
      ${btn('ward', 'Wardrobe', G.power != null ? 'Costume and clothes' : 'Clothes · costume at Lv 10')}
    </div><p class="tip">${esc(HUB.tip)}</p>`;
  updateWHud();
  const f = $('#hub .hbtn:not([disabled])'); if (f) f.focus({ preventScroll: true });
}
async function hubAction(k) {
  if (HUB.busy) return;
  HUB.busy = true;
  try {
    if (k === 'patrol') await wildBattle();
    else if (k === 'rival') { const t = TRAINERS.find(t => t.d === G.d && !G.beaten.includes(t.id)); if (t) await trainerBattle(t); }
    else if (k === 'boss') await bossFight(G.d);
    else if (k === 'travel') await travel();
    else if (k === 'rest') { rest(); await talk('You catch your breath and patch yourself up. HP and PP fully restored.'); }
    else if (k === 'shop') await shop();
    else if (k === 'ward') await wardrobe(G.power != null ? 'cos' : 'body');
  } finally { HUB.busy = false; }
  if (MODE === 'hub') renderHub();
}
async function travel() {
  const i = await openModal('Travel', `<p>Where to? Each district is tougher than the last. Beat a district's boss to open the next one.</p><div class="mlist">${DISTRICTS.map((D, i) => `<button class="btn shopi" data-m="${i}" ${unlocked(i) && i !== G.d ? '' : 'disabled'}><span>${esc(D.n)} <small>${unlocked(i) ? `Danger level ${D.min}–${D.max}${i === G.d ? ' · you are here' : ''}` : 'Locked: beat ' + esc(BOSSES[i - 1].n)}</small></span></button>`).join('')}<button class="btn ghost" data-m="x">Stay here</button></div>`);
  if (i === undefined || i === 'x' || i === null) return;
  G.d = +i; saveGame(); enterHub();
}
async function trainerBattle(n) {
  HUB.guest = rivalLook(n); SFX.enc();
  await talk(`<b>${esc(n.n)}:</b> ${esc(n.hi)}`);
  const foes = n.team.map(([k, lv], i) => makeFoe(k, lv, { hpMul: n.team.length > 1 ? 0.8 : 1, dm: n.team.length > 1 ? 0.85 : 1, look: i === 0 ? () => HUB.guest : undefined }));
  const r = await startBattle({ foes, trainer: true, d: n.d, intro: [`${esc(n.n)} steps up to fight!`] });
  setMode('hub');
  if (r === 'win') { G.beaten.push(n.id); await talk(`<b>${esc(n.n)}:</b> ${esc(n.lo)}`); }
  HUB.guest = null;
  await postBattle(r); saveGame();
}
async function wildBattle() {
  const d = G.d, D = DISTRICTS[d];
  const r = Math.random(), count = r < D.multi[0] ? 1 : r < D.multi[0] + D.multi[1] ? 2 : 3;
  const base = Math.max(D.min, Math.min(D.max, G.lv + Math.floor(Math.random() * 5) - 3));
  const foes = [];
  for (let i = 0; i < count; i++) foes.push(makeFoe(rnd(D.foes), Math.max(1, Math.min(100, base + Math.floor(Math.random() * 3) - 1 - (count > 1 ? 1 : 0))), { hpMul: count === 1 ? 1 : count === 2 ? 0.75 : 0.6, dm: count === 1 ? 1 : count === 2 ? 0.8 : 0.66 }));
  const intro = count === 1 ? `${cap(art(foes[0].n))} jumps out of the shadows!` : count === 2 ? `${cap(art(foes[0].n))} and ${art(foes[1].n)} block your way!` : 'A whole gang surrounds you!';
  const res = await startBattle({ foes, d, intro: [intro] });
  setMode('hub');
  await postBattle(res);
}
const art = n => (/^[AEIOU]/i.test(n) ? 'an ' : 'a ') + n;
async function bossFight(i) {
  const b = BOSSES[i];
  HUB.guest = b.look();
  await talk(`<b>${esc(b.n)}:</b> ${esc(b.hi)}`);
  if (G.lv < b.lv - 10 && (await ask(`${esc(b.n)} is level ${b.lv}. You are level ${G.lv}. Fight anyway?`, ['Fight!', 'Maybe later'])) === 1) { showPanel(false); HUB.guest = null; return; }
  const look = HUB.guest;
  const foes = [makeFoe(b.foe, b.lv, { n: b.n, look: () => look, b: b.b, mv: b.mv, boss: true })];
  for (const k of b.team) foes.push(makeFoe(k, b.lv - 4, { hpMul: 0.65, dm: 0.75 }));
  const ordered = foes.length === 3 ? [foes[1], foes[0], foes[2]] : foes;
  const r = await startBattle({ foes: ordered, boss: true, d: i, intro: [`${esc(b.n)} and their goons attack!`] });
  setMode('hub');
  if (r === 'win') {
    const first = !G.beaten.includes(b.id);
    if (first) G.beaten.push(b.id);
    await talk(`<b>${esc(b.n)}:</b> ${esc(b.lo)}`);
    HUB.guest = null;
    if (b.id === 'b5' && first) await ending();
    else if (first) { await talk(`The road to <b>${esc(DISTRICTS[i + 1].n)}</b> is open. You head there.`); G.d = i + 1; HUB.tip = rnd(TIPS[G.d]); }
    saveGame();
  }
  HUB.guest = null;
  await postBattle(r);
}
async function ending() {
  SFX.fanfare();
  await openModal('THE CITY IS SAVED', `<div class="ending"><p><b>${esc(G.name)}</b> defeated Overlord Null at level ${G.lv}.</p><p class="rank">${esc(rankOf(G.lv))}</p><p>${G.lv >= 91 ? 'Humanity sleeps safely tonight. You are, officially, its savior.' : 'Technically you saved humanity. The title committee wants you to hit level 91 first, though. Paperwork.'}</p><p class="small">Battles won: ${G.stats.wins}. Times knocked out: ${G.stats.losses}.</p><button class="btn" data-m="ok">Keep fighting</button></div>`, { noClose: true });
}

// ---------- rest & shop ----------
function rest() { G.hp = heroStats().hp; restorePP(); G.status = null; SFX.heal(); saveGame(); updateWHud(); }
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
  // slot 4 belongs to the superpower: each new technique takes over from the last one
  const old = moveById(G.moves[3]);
  G.moves[3] = id; SFX.lvl();
  await say(`<b>${esc(old.n)}</b> grows into a new technique: <b>${esc(m.n)}</b>!`);
}
// Style moves get stronger once each: attacks at level 4, self-boosts at 6, dirty tricks at 8.
async function upgradeMoves() {
  for (const cat in UPGRADE_LV) {
    if (UPGRADE_LV[cat] !== G.lv) continue;
    const i = G.moves.findIndex(id => id && STYLE_MOVES[id] && STYLE_MOVES[id].cat === cat && STYLE_MOVES[id].upId);
    if (i < 0) continue;
    const old = moveById(G.moves[i]), nw = moveById(old.upId), left = G.pp[old.id] / G.ppMax[old.id];
    G.moves[i] = nw.id; if (!G.known.includes(nw.id)) G.known.push(nw.id);
    G.ppMax[nw.id] = nw.pp; G.pp[nw.id] = Math.max(1, Math.round(nw.pp * (isNaN(left) ? 1 : left)));
    SFX.fanfare();
    await openModal('Move upgrade!', `<p>All that practice pays off. <b>${esc(old.n)}</b> becomes:</p>${moveCard(nw)}<button class="btn" data-m="ok">Nice</button>`, { noClose: true });
  }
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
    await say(`${esc(G.name)} hits <b>level ${G.lv}</b>!`);
    await openModal(`Level ${G.lv}!`, `<table class="lvt">${Object.keys(nw).map(k => `<tr><td>${{ hp: 'HP', atk: 'Attack', def: 'Defense', spd: 'Speed', pow: 'Power' }[k]}</td><td>${old[k]}</td><td class="up">+${nw[k] - old[k]}</td><td><b>${nw[k]}</b></td></tr>`).join('')}</table><button class="btn" data-m="ok">Continue</button>`, { noClose: true });
    if (rankOf(G.lv) !== oldRank) await rankUp();
    if (G.lv === 10 && G.power == null) await powerReveal();
    else if (G.power != null) { const pm = powerMoves(G.power).find(m => m.lvl === G.lv); if (pm) await learnMove(pm.id); }
    await upgradeMoves();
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
  await pickHeroName(p);
  G.look.outfit = 'costume';
  if (B) { G.cosPending = true; await say('Your costume is waiting. You can design it right after this fight.'); }
  else await wardrobe('cos');
}
async function pickHeroName(p) {
  const stop = ['Super', 'Self', 'Control', 'Touch', 'Vision', 'Eyes', 'Fingers', 'Limbs', 'Fields', 'Waves', 'Ray', 'Wrists', 'Whispering', 'Beams', 'Breath', 'Stop', 'Growth', 'Bending'];
  const words = p.n.replace(/[^A-Za-z\s-]/g, '').split(/[\s-]+/).filter(x => x && !stop.includes(x));
  const w = (words[0] || p.n.split(/\s+/).pop()).replace(/(kinesis|bending|shifting)$/i, '') || p.n;
  const ideas = [`Captain ${w}`, `The ${w}`, `${w} Kid`, `Doctor ${w}`, `Lady ${w}`, `${w} Knight`];
  const html = `<p>${esc(G.name)} is not just ${esc(G.name)} any more. Every superhero needs a name.</p>
    <div class="row name"><label for="hn-in">Hero name</label><input id="hn-in" type="text" maxlength="18" autocomplete="off" value="${esc(rnd(ideas))}"></div>
    <p class="small">Ideas: ${ideas.map(esc).join(', ')}</p><button class="btn" data-m="ok">That's me</button>`;
  const pr = openModal('Your hero name', html, { noClose: true });
  const inp = $('#hn-in'); inp.focus(); inp.select();
  inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') closeModal('ok'); };
  await pr;
  const v = (inp.value || '').trim().slice(0, 18);
  G.civName = G.name; G.name = v || ideas[0];
  await say(`From now on, the city knows you as <b>${esc(G.name)}</b>.`);
}
async function postBattle(r) {
  if (r === 'win' && MODE === 'hub') await randomEvent();
  if (G.cosPending && MODE === 'hub') { delete G.cosPending; await wardrobe('cos'); }
}

// ---------- after a won fight: something happens on the way back ----------
const itemN = id => ITEMS.find(t => t.id === id).n;
const give = (id, n = 1) => { G.items[id] = (G.items[id] || 0) + n; };
const healPct = p => { const mx = heroStats().hp, a = Math.min(mx - G.hp, Math.ceil(mx * p)); G.hp += a; updateWHud(); return a; };
const EVENTS = [
  () => ({ t: 'A grateful shopkeeper', p: 'The owner of the corner shop you just protected runs out with a paper bag. "For the hero! Take it, take it!"',
    o: [['Take it', () => { give('bar', 2); return `You get 2 ${itemN('bar')}s.`; }], ['Tell them to keep it', () => { G.cash += 10; return 'They insist on slipping $10 into your pocket anyway.'; }]] }),
  () => ({ t: 'A dropped wallet', p: 'One of the thugs dropped a wallet. There is $30 inside, a bus pass and a photo of a very proud grandmother.',
    o: [['Hand it in', () => { G.cash += 15; return 'The owner turns up an hour later and gives you a $15 reward. And a hug you did not ask for.'; }], ['Keep the cash', () => { G.cash += 30; return 'Crime-fighting pays. Sort of. You feel a little worse about yourself.'; }]] }),
  () => ({ t: 'A cat on a fire escape', p: 'A cat is stuck two floors up, yowling at the whole street.',
    o: [['Climb up', () => { if (Math.random() < 0.7) { give('coffee'); return `You bring it down. Its owner thanks you with a ${itemN('coffee')}. The cat scratches you anyway.`; } const mx = heroStats().hp; G.hp = Math.max(1, G.hp - Math.ceil(mx * 0.1)); updateWHud(); return 'The railing gives way and you land in a dumpster. The cat climbs down by itself, judging you.'; }], ['Leave it', () => 'The cat climbs down on its own and stares at you. You did not need its respect anyway.']] }),
  () => ({ t: 'A local reporter', p: 'A reporter from the Raincourt Gazette shoves a microphone at you. "Any comment for our readers?"',
    o: [['Say something heroic', () => `Tomorrow's headline: "${esc(G.name)} says the streets are safe tonight." Your mother cuts it out and frames it.`], ['Vanish mysteriously', () => { G.cash += 5; return 'Tomorrow\'s headline: "WHO WAS THAT?" Somebody sells the blurry photo and feels bad enough to send you $5.'; }]] }),
  () => ({ t: 'A food cart', p: 'A food cart owner waves you over. "Heroes eat for cheap! Burrito, five bucks."',
    o: [['Buy one ($5)', () => { if (G.cash < 5) return 'You check your pockets. Lint. The owner gives you a pity napkin.'; G.cash -= 5; give('burrito'); return `You get a ${itemN('burrito')}. It is the size of your forearm.`; }], ['No thanks', () => 'You walk away. The smell follows you for three blocks.']] }),
  () => ({ t: 'Heavy shopping bags', p: 'An old lady is struggling with four bags of shopping and a cat carrier.',
    o: [['Help her carry them', () => { const a = healPct(0.3); return `She feeds you homemade cookies at her kitchen table.${a ? ` You get ${a} HP back.` : ' You were fine already, but the cookies were great.'}`; }], ['Wave and keep walking', () => 'She shouts something after you. It is not a compliment.']] }),
  () => ({ t: 'A selfie, please', p: 'A kid holds up a phone. "Can I get a picture? Nobody at school will believe this."',
    o: [['Strike a pose', () => { G.cash += 20; return 'The photo goes a little bit viral. A gym sends you $20 to wear their logo. You will not.'; }], ['Not now, kid', () => 'The kid takes a blurry photo of you leaving anyway.']] }),
  () => ({ t: 'Behind a dumpster', p: 'Something rattles behind a dumpster.',
    o: [['Take a look', () => { if (Math.random() < 0.6) { give('smoke'); return `You find a ${itemN('smoke')} somebody dropped. Finders keepers.`; } return 'A raccoon. It hisses. You leave with your dignity, mostly.'; }], ['Not worth it', () => 'Probably just a raccoon. Probably.']] }),
  () => ({ t: 'A hooded stranger', p: 'A hooded stranger falls into step beside you.',
    o: [['Listen', () => G.power == null ? 'They whisper: "Big things happen at level ten." Then they trip over a curb and run off.' : 'They whisper: "Your power is only getting started. Every few levels it learns something new." Then they are gone.'], ['Walk faster', () => 'They match your pace for a block, then peel off into an alley. Creepy.']] }),
  () => ({ t: 'A hot sauce sample', p: 'A man in a chili costume is handing out free samples of "Volcano Tears".',
    o: [['Try one', () => { give('sauce'); return `Your eyes water for ten minutes. He gives you a whole bottle of ${itemN('sauce')} for being brave.`; }], ['Politely decline', () => 'He looks so disappointed. The chili costume makes it worse.']] }),
  () => ({ t: 'A police officer', p: 'A police officer jogs up, out of breath. "Thanks for the help. Also, you know vigilantism is technically illegal?"',
    o: [['"Technically?"', () => 'They shrug, hand you a parking ticket for "loitering heroically" and tear it up a second later.'], ['Run', () => 'You are around the corner before they finish the sentence.']] }),
];
async function randomEvent() {
  const e = rnd(EVENTS)();
  const i = await openModal(e.t, `<p>${e.p}</p><div class="mlist">${e.o.map(([l], k) => `<button class="btn" data-m="${k}">${esc(l)}</button>`).join('')}</div>`, { noClose: true });
  const out = e.o[+i || 0][1]();
  SFX.coin();
  await openModal(e.t, `<p>${out}</p><button class="btn" data-m="ok">Carry on</button>`, { noClose: true });
  saveGame(); updateWHud();
}

// ---------- creator / wardrobe ----------
let CR = null;
function openCreator(mode, tab) {
  return new Promise(res => {
    CR = { mode, tab: tab || 'body', view: 'qr', res, look: JSON.parse(JSON.stringify(mode === 'new' ? randomLook() : G.look)), name: mode === 'new' ? rnd(['Alex', 'Sam', 'Jordan', 'Riley', 'Casey', 'Morgan', 'Jamie', 'Robin', 'Dana', 'Kai']) : G.name };
    if (mode === 'new') CR.look.mask = 'none';
    setMode('create'); renderCreator();
  });
}
async function wardrobe(tab) {
  const back = MODE;
  const look = await openCreator('edit', tab);
  if (look) { G.look = look; saveGame(); }
  if (back === 'hub') enterHub(); else setMode(back);
}
function renderCreator() {
  const L = CR.look, C = L.cos;
  const lockCos = CR.mode === 'new' || G.power == null;
  $('#c-head').textContent = CR.mode === 'new' ? 'Create your hero' : 'Wardrobe';
  $('#c-name').value = CR.name; $('#c-namerow').hidden = CR.mode !== 'new';
  $('#c-tabs').innerHTML = [['body', 'Body'], ['clothes', 'Street clothes'], ['cos', lockCos ? 'Costume (Lv 10)' : 'Costume']].map(([k, n]) => `<button class="tab ${CR.tab === k ? 'on' : ''}" data-tab="${k}" ${k === 'cos' && lockCos ? 'disabled' : ''}>${n}</button>`).join('');
  const rows = [];
  const cyc = (label, key, list, obj = L, name) => rows.push(`<div class="row"><span>${label}</span><div class="cyc"><button data-cyc="${key}" data-d="-1" data-o="${obj === L ? 'L' : 'C'}" aria-label="Previous ${label}">◀</button><b>${esc(name || (key === 'body' && bodyLabel(obj)) || LABEL[key + ":" + (obj[key] ?? list[0])] || LABEL[obj[key] ?? list[0]] || cap(String(obj[key] ?? list[0])))}</b><button data-cyc="${key}" data-d="1" data-o="${obj === L ? 'L' : 'C'}" aria-label="Next ${label}">▶</button></div></div>`);
  const sw = (label, key, list, obj = L, role) => {
    // the first swatch of an outfit's colour keeps the colour it is drawn in on the sheet
    const own = role ? heroRoleHex(L, role) : null; if (role && !own) return;
    const all = role ? ['orig', ...list] : list, on = (c) => obj[key] === c || (c === 'orig' && (!obj[key] || obj[key] === 'orig'));
    rows.push(`<div class="row"><span>${label}</span><div class="sw">${all.map(c => `<button style="background:${c === 'orig' ? own : c}" class="${on(c) ? 'on' : ''} ${c === 'orig' ? 'own' : ''}" data-sw="${key}" data-c="${c}" data-o="${obj === L ? 'L' : 'C'}" aria-label="${label} ${c === 'orig' ? 'as drawn' : c}" title="${c === 'orig' ? 'As drawn' : ''}"></button>`).join('')}</div></div>`);
  };
  if (CR.tab === 'body') { cyc('Figure', 'fig', OPT.fig); cyc('Body type', 'body', BODIES[L.fig] || BODIES.masc); cyc('Hair', 'hair', OPT.hair); sw('Hair colour', 'hairC', OPT.hairC); sw('Eyes', 'eye', OPT.eye); sw('Skin', 'skin', OPT.skin); }
  else if (CR.tab === 'clothes') {
    const civ = Object.assign({}, L, { outfit: 'civ' });
    cyc('Outfit', 'fit', OPT.fit, L, heroOutfitLabel(L, false));
    sw('Top colour', 'shirt', OPT.shirt, L, heroFigHas(civ, 't') && 't'); sw('Layer underneath', 'under', OPT.shirt, L, heroFigHas(civ, 'u') && 'u');
    sw('Bottoms colour', 'pants', OPT.pants, L, heroFigHas(civ, 'p') && 'p'); sw('Shoes', 'shoes', OPT.shoes, L, heroFigHas(civ, 'f') && 'f');
    cyc('Disguise', 'mask', OPT.civMask);
    if (G && G.power != null) rows.push(`<div class="row"><span>Wear</span><div class="seg"><button class="${L.outfit === 'civ' ? 'on' : ''}" data-act="wearciv">Street clothes</button><button class="${L.outfit === 'costume' ? 'on' : ''}" data-act="wearcos">Costume</button></div></div>`);
  }
  else {
    rows.push(`<div class="row"><span>Wear</span><div class="seg"><button class="${L.outfit === 'civ' ? 'on' : ''}" data-act="wearciv">Street clothes</button><button class="${L.outfit === 'costume' ? 'on' : ''}" data-act="wearcos">Costume</button></div></div>`);
    const hero = Object.assign({}, L, { outfit: 'costume' });
    cyc('Suit', 'fit', OPT.fit, C, heroOutfitLabel(L, true));
    sw('Main colour', 'c1', OPT.costumeC, C, heroFigHas(hero, 'a') && 'a'); sw('Accent colour', 'c2', OPT.costumeC, C, heroFigHas(hero, 'b') && 'b'); sw('Trim colour', 'c3', OPT.costumeC, C, heroFigHas(hero, 'c') && 'c');
    cyc('Emblem', 'emblem', OPT.emblem, C);
    cyc('Mask', 'mask', OPT.cosMask, C); if (['domino', 'cowl', 'helmet', 'bandana', 'lucha'].includes(C.mask)) sw('Mask colour', 'maskC', OPT.costumeC, C);
  }
  $('#c-rows').innerHTML = rows.join('');
  $('#c-next').textContent = CR.mode === 'new' ? 'Next: pick your style' : 'Done';
  $('#c-cancel').hidden = CR.mode === 'new';
  drawPreview();
}
function drawPreview() {
  const cv = $('#c-pv'), c = cv.getContext('2d');
  c.clearRect(0, 0, cv.width, cv.height);
  const g = c.createRadialGradient(cv.width / 2, cv.height - 30, 4, cv.width / 2, cv.height - 50, 90); g.addColorStop(0, '#3a2a6a'); g.addColorStop(1, '#1a1230'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
  const mid = cv.width / 2;
  if (CR.view === 'qb') { drawSprite(c, heroSprite(CR.look, { view: 'qb', scale: 2 }), mid - 8, cv.height + 4); return; }
  if (CR.view === 'back') { drawSprite(c, heroSprite(CR.look, { view: 'back', scale: 1 }), mid, cv.height - 10); return; }
  if (CR.view === 'portrait') { const s = heroSprite(CR.look, { view: 'portrait', scale: 2 }); drawSprite(c, s, Math.round(mid - s.w / 2), Math.round(cv.height / 2 - s.h / 2)); return; }
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(mid, cv.height - 10, 30, 4, 0, 0, 7); c.fill();
  drawSprite(c, heroSprite(CR.look, { view: 'qr', scale: 1, pose: 'guard' }), mid, cv.height - 10);
}
function creatorClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const L = CR.look, C = L.cos; SFX.click();
  if (b.dataset.tab) { CR.tab = b.dataset.tab; if (CR.tab === 'cos') L.outfit = 'costume'; }
  else if (b.dataset.cyc) { const o = b.dataset.o === 'L' ? L : C, key = b.dataset.cyc, list = key === 'body' ? BODIES[L.fig] || BODIES.masc : OPT[{ mask: o === L ? 'civMask' : 'cosMask' }[key] || key]; const i = list.indexOf(o[key] ?? list[0]); o[key] = list[(i + +b.dataset.d + list.length) % list.length];
    if (key === 'fig' && !BODIES[L.fig].includes(L.body)) L.body = { skinny: 'lean', buff: 'stocky', round: 'stocky' }[L.body] && BODIES[L.fig].includes({ skinny: 'lean', buff: 'stocky', round: 'stocky' }[L.body]) ? { skinny: 'lean', buff: 'stocky', round: 'stocky' }[L.body] : 'average';
    if (key === 'tie' && !L.tieC) L.tieC = '#a8343a'; }
  else if (b.dataset.sw) { const o = b.dataset.o === 'L' ? L : C; o[b.dataset.sw] = b.dataset.c; }
  else if (b.dataset.act) { const a = b.dataset.act; if (a === 'wearciv') L.outfit = 'civ'; if (a === 'wearcos') L.outfit = 'costume'; if (a === 'briefs1') C.briefs = true; if (a === 'briefs0') C.briefs = false; }
  else if (b.dataset.rot) { const vs = ['qr', 'portrait', 'qb', 'back']; CR.view = vs[(Math.max(0, vs.indexOf(CR.view)) + +b.dataset.rot + 4) % 4]; }
  else if (b.id === 'c-rand') { const keep = { outfit: L.outfit, cos: L.cos }; if (CR.tab === 'cos') L.cos = randomCostume(); else { CR.look = Object.assign(randomLook(), CR.tab === 'body' || CR.mode !== 'new' ? keep : {}); if (CR.mode === 'new') CR.look.mask = 'none'; } }
  else if (b.id === 'c-next') { CR.name = ($('#c-name').value || '').trim().slice(0, 18) || 'Alex'; const r = CR.res; CR.res = null; r(CR.look); return; }
  else if (b.id === 'c-cancel') { const r = CR.res; CR.res = null; r(null); return; }
  else return;
  renderCreator();
}

// ---------- fighting style ----------
function pickMoves() {
  return new Promise(res => {
    let pick = null;
    setMode('moves');
    const render = () => {
      $('#mv-cols').innerHTML = STYLES.map(st => `<button class="mvpick style ${pick === st.id ? 'on' : ''}" data-id="${st.id}"><h3>${esc(st.n)}</h3><p class="small">${esc(st.d)}</p>${['atk', 'buff', 'debuff'].map(k => moveCard(st.moves[k], `<small class="upt">Lv ${UPGRADE_LV[k]}: becomes ${esc(STYLE_MOVES[st.moves[k].upId].n)}</small>`)).join('')}</button>`).join('');
      $('#mv-go').disabled = !pick;
    };
    $('#mv-cols').onclick = e => { const b = e.target.closest('.mvpick'); if (!b) return; SFX.click(); pick = b.dataset.id; render(); };
    $('#mv-go').onclick = () => { SFX.click(); const st = STYLES.find(x => x.id === pick); res({ style: pick, atk: st.moves.atk.id, buff: st.moves.buff.id, debuff: st.moves.debuff.id }); };
    $('#mv-back').onclick = () => { SFX.click(); res(null); };
    render();
  });
}
async function startNewGame() {
  if (loadSave() && !(await confirmBox('Start a new game? Your saved hero will be overwritten.'))) return;
  let look, picks;
  await playIntro();
  while (true) {
    look = await openCreator('new');
    picks = await pickMoves();
    if (picks) break;
  }
  newGame(look, CR.name, picks);
  saveGame();
  enterHub();
  HUB.busy = true;
  await talk([`This is Old Town. Somebody has to keep it safe. Today, that somebody is <b>${esc(G.name)}</b>.`, 'Go on <b>Patrol</b> to find street fights, take on your district\'s two <b>rivals</b>, then call out its <b>boss</b> to open the next district.', 'Resting is free. Reach level 10 and you will get a real superpower.']);
  HUB.busy = false; renderHub();
}
function confirmBox(text) { return openModal('Are you sure?', `<p>${esc(text)}</p><div class="mlist"><button class="btn" data-m="yes">Yes</button><button class="btn ghost" data-m="no">No</button></div>`).then(v => v === 'yes'); }

// ---------- menus ----------
async function pauseMenu() {
  if (HUB.busy || MODE !== 'hub') return;
  HUB.busy = true;
  while (true) {
    const st = heroStats();
    const pr = openModal('Menu', `<div class="herocard"><canvas id="hc-cv" width="72" height="104"></canvas><div><h3>${esc(G.name)}</h3><p class="rank">${esc(rankOf(G.lv))}</p><p>Level ${G.lv} · HP ${G.hp}/${st.hp} · $${G.cash}</p><div class="xbar big"><i style="width:${G.xp / xpNeed(G.lv) * 100}%"></i></div><p class="small">${G.xp}/${xpNeed(G.lv)} XP to next level</p><p class="small">Attack ${st.atk} · Defense ${st.def} · Speed ${st.spd} · Power ${st.pow}</p>${G.power != null ? `<p>Superpower: <b>${esc(POWERS[G.power].n)}</b></p>` : '<p class="small">Superpower: unlocks at level 10</p>'}</div></div>
      <div class="mlist two"><button class="btn" data-m="bag">Bag</button><button class="btn" data-m="ward">Wardrobe</button><button class="btn" data-m="save">Save</button><button class="btn" data-m="set">Settings</button><button class="btn ghost" data-m="title">Quit to title</button></div>`);    drawCard($('#hc-cv'));
    const i = await pr;

    if (i === 'bag') await bagMenu();
    else if (i === 'ward') { HUB.busy = false; await wardrobe(); return; }
    else if (i === 'save') { saveGame(); await openModal('Saved', '<p>Game saved.</p><button class="btn" data-m="ok">OK</button>'); }
    else if (i === 'set') await settingsMenu();
    else if (i === 'title') { saveGame(); showTitle(); HUB.busy = false; return; }
    else break;
  }
  HUB.busy = false;
  if (MODE === 'hub') renderHub();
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
  await openModal('Settings', `${chk('sfx', 'Sound effects')}${chk('music', 'Music')}${rng('vol', 'Master volume')}${rng('mvol', 'Music volume')}${sel('text', 'Battle text speed', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']])}${chk('shake', 'Screen shake')}
    <p class="small">Keys: arrows or WASD to pick, Z / Enter to confirm, X / Esc for the menu and to go back, M to mute. Or just click and tap.</p><button class="btn" data-m="ok">Done</button>`);
}
function onSettingChange(e) {
  const el = e.target.closest('[data-set]'); if (!el) return;
  const k = el.dataset.set; SET[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value;
  saveSettings(); fitStage();
}
function applySettings() { $('#mute').textContent = SET.muted ? 'Sound off' : 'Sound on'; }
function drawCard(cv) {
  if (!cv) return; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  const g = c.createRadialGradient(36, 70, 4, 36, 60, 60); g.addColorStop(0, '#3a2a6a'); g.addColorStop(1, '#1a1230'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
  // the hero's portrait
  drawSprite(c, heroSprite(G.look, { view: 'portrait', scale: 2 }), -14, cv.height - 80);
}
function updateWHud() {
  if (!G) return;
  const st = heroStats(), p = G.hp / st.hp;
  $('#whud').innerHTML = `<div class="hb hero mini"><div class="hbn"><b>${esc(G.name)}</b><span>Lv${G.lv}</span></div><div class="bar"><i class="${hpCol(p)}" style="width:${p * 100}%"></i></div><div class="hpn">${G.hp}/${st.hp} · ${esc(rankOf(G.lv))}</div><div class="xbar"><i style="width:${G.xp / xpNeed(G.lv) * 100}%"></i></div></div>`;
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
  drawSprite(c, sprite(looks[1], { view: 'q', scale: 1, pose: 'guard' }), 158, 118);
  drawSprite(c, sprite(looks[2], { view: 'q', scale: 1, pose: 'guard' }), 208, 112);
  drawSprite(c, sprite(looks[3], { view: 'q', scale: 1 }), 252, 104);
  drawSprite(c, heroSprite(hero, { view: 'qb', scale: 2, pose: 'guard' }), 70, 206);
}

// ---------- render loop ----------
let lastT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000 || 0); lastT = now;
  const c = $('#cv').getContext('2d');
  c.imageSmoothingEnabled = false;
  if (MODE === 'battle' && B) drawBattle(c, now);
  else if (MODE === 'hub' && G) drawHub(c, now / 1000);
  requestAnimationFrame(frame);
}
function drawHub(c, t) {
  c.drawImage(battleBG(G.d), 0, 0);
  if (!drawHub.vig) { const v = document.createElement('canvas'); v.width = 320; v.height = 180; const vc = v.getContext('2d'); const g = vc.createRadialGradient(90, 120, 30, 140, 100, 230); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,4,24,0.6)'); vc.fillStyle = g; vc.fillRect(0, 0, 320, 180); drawHub.vig = v; }
  c.drawImage(drawHub.vig, 0, 0);
  const bob = Math.round(Math.sin(t * 2.2) * 0.8);
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(96, 166, 34, 5, 0, 0, 7); c.fill();
  drawSprite(c, heroSprite(G.look, { view: 'qr', scale: 1, pose: 'guard' }), 96, 166 + bob);
  if (HUB.guest) {
    const k = HUB.guest.kind || 'human';
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(236, 150, 26, 5, 0, 0, 7); c.fill();
    drawSprite(c, sprite(HUB.guest, { view: 'q', scale: 1, pose: 'guard', ph: k === 'human' ? 0 : (Math.floor(t * 6) % 6) * Math.PI / 3 }), 236, 150 + bob);
  }
}

// ---------- input ----------
const KEYMAP = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
function navHub(dx, dy) {
  const bs = $$('#hub .hbtn'); if (!bs.length) return;
  let i = bs.indexOf(document.activeElement); if (i < 0) { const f = bs.find(b => !b.disabled); if (f) f.focus(); return; }
  const st = dx + dy * 2;
  for (let j = i + st; j >= 0 && j < bs.length; j += st) if (!bs[j].disabled) { bs[j].focus({ preventScroll: true }); return; }
}
function pressA() {
  if (!$('#modal').hidden) return;
  if (sayRes) { sayRes(); return; }
  if (cmdList) { const f = document.activeElement; if (f && f.classList.contains('cmd')) f.click(); return; }
  if (MODE === 'hub') { const f = document.activeElement; if (f && f.classList.contains('hbtn')) f.click(); }
}
function pressB() {
  if (!$('#modal').hidden) { if (!$('#m-close').hidden) closeModal('x'); return; }
  if (sayRes) { sayRes(); return; }
  if (cmdList) { const b = cmdList.find(c => c.c === 'back'); if (b) { SFX.click(); b.f(); } return; }
  if (MODE === 'hub') pauseMenu();
}
function onKey(e) {
  if (e.target.closest && e.target.closest('input[type=text], select')) { if (e.key === 'Escape') e.target.blur(); return; }
  const k = e.key;
  if (k === 'm' || k === 'M') { SET.muted = !SET.muted; saveSettings(); return; }
  if (KEYMAP[k] && $('#modal').hidden) {
    const v = DIRV[KEYMAP[k]];
    if (cmdList) { e.preventDefault(); navCmds(v[0], v[1]); return; }
    if (MODE === 'hub' && !sayRes) { e.preventDefault(); navHub(v[0], v[1]); return; }
  }
  if (['z', 'Z', 'Enter', ' '].includes(k)) {
    if (!$('#modal').hidden || MODE === 'create' || MODE === 'moves' || MODE === 'title') return;
    const f = document.activeElement;
    if (f && (f.classList.contains('cmd') || f.classList.contains('hbtn')) && k !== 'z' && k !== 'Z') return;
    e.preventDefault(); pressA();
  }
  if (['x', 'X', 'Escape', 'Backspace'].includes(k)) { if (MODE === 'hub' || MODE === 'battle' || !$('#modal').hidden) { e.preventDefault(); pressB(); } }
}

// ---------- boot ----------
function init() {
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', fitStage);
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
  $('#t-cont').onclick = () => { SFX.click(); G = loadSave(); if (G) enterHub(); };
  $('#t-set').onclick = () => { SFX.click(); settingsMenu(); };
  $('#mute').onclick = () => { SET.muted = !SET.muted; saveSettings(); };
  $('#menu-btn').onclick = () => { SFX.click(); if (MODE === 'hub') pauseMenu(); };
  $('#hub').addEventListener('click', e => { const b = e.target.closest('.hbtn'); if (b && !b.disabled) { SFX.click(); hubAction(b.dataset.h); } });
  const kick = () => { audio(); playMusic(MUS.track || 'title'); };
  document.addEventListener('pointerdown', kick, { once: true }); document.addEventListener('keydown', kick, { once: true });
  applySettings();
  showTitle();
  requestAnimationFrame(frame);
}
