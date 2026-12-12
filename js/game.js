// ============================================================
//  SUPER RANDOM — game logic
// ============================================================
{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const art = n => /^([A-Z]|the |your |a )/.test(n) ? n : 'the ' + n;
const fill = (s, n) => s.replace(/\{T\}/g, cap(art(n))).replace(/\{t\}/g, art(n));
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const NEED = [0, 3, 4, 4];       // acts needed per level (level 3 then unlocks the boss)
const TIME = 35, BOSS_TIME = 50;
const FLIP = { cat: 1, lion: 1, dog: 1, raccoon: 1, bird: 1, goose: 1, gull: 1, croc: 1, cow: 1, pigeons: 1 };

// ---------------- sound ----------------
let AC = null, muted = false;
function tone(f, d, type = 'square', vol = 0.06, slide = 0, delay = 0) {
  if (muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + d);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + d + 0.02);
  } catch (e) { }
}
const SFX = {
  click: () => tone(660, 0.05),
  zap: () => tone(900, 0.18, 'sawtooth', 0.05, 180),
  nope: () => { tone(220, 0.12, 'square', 0.05); tone(160, 0.2, 'square', 0.05, 0, 0.12); },
  oops: () => tone(500, 0.3, 'triangle', 0.07, 90),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, 'square', 0.05, 0, i * 0.09)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, 0, i * 0.16)),
  tick: () => tone(1200, 0.02, 'square', 0.03),
  lvl: () => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.12, 'square', 0.05, 0, i * 0.07)),
  boss: () => tone(120, 0.5, 'sawtooth', 0.08, 60),
};

// ---------------- state ----------------
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
function randomLook() {
  return {
    body: rnd(OPT.body), hair: rnd(OPT.hair), hairC: rnd(OPT.hairC.slice(0, 6)), eye: rnd(OPT.eye), skin: rnd(OPT.skin.slice(0, 6)),
    shirt: rnd(OPT.shirt), pants: rnd(OPT.pants), mask: 'none', outfit: 'civ', cos: randomCostume(),
  };
}
function randomCostume() {
  const c1 = rnd(OPT.costumeC); let c2 = rnd(OPT.costumeC); if (c2 === c1) c2 = '#f5c400';
  return { suit: 'spandex', c1, c2, cape: rnd(['short', 'long', 'tattered']), capeC: c2, briefs: true, briefsC: c2, belt: 'utility', emblem: rnd(OPT.emblem.slice(0, 6)), mask: 'domino', maskC: c2, extra: 'none' };
}
let G;
function newGame() {
  const saved = store.get('sr-look');
  G = { look: saved || randomLook(), level: 1, lvActs: 0, hero: 0, villain: 0, powers: [], collateral: 0, evil: 0, fails: 0, done: new Set(), bossReady: false, endless: false, reroll: 1 };
  G.look.outfit = 'civ';
}

// ---------------- screens ----------------
let screen = '';
function show(id) {
  screen = id;
  $$('.screen').forEach(s => s.hidden = s.id !== 's-' + id);
  $('#top').hidden = id === 'title';
  updateTop();
  window.scrollTo(0, 0);
}
function updateTop() {
  if (!G) return;
  $('#t-level').textContent = 'Level ' + G.level;
  const need = NEED[G.level] || 1;
  $('#t-xp').style.width = (G.bossReady ? 100 : Math.min(100, (G.lvActs / need) * 100)) + '%';
  $('#t-xpl').textContent = G.bossReady ? 'BOSS UNLOCKED' : G.endless ? 'Endless mode' : `${G.lvActs}/${need} acts`;
  const tot = G.hero + G.villain, a = tot ? (G.hero - G.villain) / tot : 0;
  $('#t-align i').style.left = (50 - a * 50) + '%';
  $('#t-alabel').textContent = alignTitle();
}
function alignTitle() {
  const tot = G.hero + G.villain; if (!tot) return 'Undecided';
  const a = (G.hero - G.villain) / tot;
  return a > 0.7 ? 'Pure Hero' : a > 0.2 ? 'Hero-ish' : a >= -0.2 ? 'Chaotic Neutral' : a >= -0.7 ? 'Villain-ish' : 'Supervillain';
}

// ---------------- preview canvases ----------------
const previews = [];
function makePreview(cv, getLook, opts = {}) { const c = cv.getContext('2d'); previews.push({ cv, c, getLook, opts }); }
function drawPreviews(t) {
  for (const p of previews) {
    if (!p.cv.offsetParent) continue;
    const c = p.c, w = p.cv.width, h = p.cv.height;
    c.clearRect(0, 0, w, h);
    c.fillStyle = p.opts.bg || '#2b2050'; c.fillRect(0, 0, w, h);
    c.fillStyle = shade(p.opts.bg || '#2b2050', -0.25); c.fillRect(0, h - 5, w, 5);
    c.save(); c.translate(Math.floor(w / 2), h - 5 + (Math.sin(t * 3) > 0.6 ? -1 : 0)); drawChar(c, p.getLook(), { t, pose: p.opts.pose || 'idle' }); c.restore();
  }
}

// ---------------- wardrobe ----------------
let wardTab = 'you', wardNext = null;
function openWardrobe(next, tab) { wardNext = next; wardTab = tab || 'you'; renderWardrobe(); show('ward'); }
function renderWardrobe() {
  const L = G.look, locked = G.level < 2;
  $('#w-tabs').innerHTML = [['you', 'Body'], ['civ', 'Civilian clothes'], ['cos', locked ? 'Costume (level 2)' : 'Costume']]
    .map(([k, n]) => `<button class="tab ${wardTab === k ? 'on' : ''}" data-tab="${k}" ${k === 'cos' && locked ? 'disabled' : ''}>${n}</button>`).join('');
  const rows = [];
  const cyc = (label, key, list, obj = L) => rows.push(`<div class="row"><span>${label}</span><div class="cyc"><button data-cyc="${key}" data-d="-1" data-o="${obj === L ? 'L' : 'C'}" aria-label="Previous ${label}">&lt;</button><b>${esc(LABEL[obj[key]] || cap(String(obj[key])))}</b><button data-cyc="${key}" data-d="1" data-o="${obj === L ? 'L' : 'C'}" aria-label="Next ${label}">&gt;</button></div></div>`);
  const sw = (label, key, list, obj = L) => rows.push(`<div class="row"><span>${label}</span><div class="sw">${list.map(c => `<button style="background:${c}" class="${obj[key] === c ? 'on' : ''}" data-sw="${key}" data-c="${c}" data-o="${obj === L ? 'L' : 'C'}" aria-label="${label} ${c}"></button>`).join('')}</div></div>`);
  if (wardTab === 'you') {
    cyc('Body type', 'body'); cyc('Hair', 'hair'); sw('Hair colour', 'hairC', OPT.hairC); sw('Eye colour', 'eye', OPT.eye); sw('Skin colour', 'skin', OPT.skin);
  } else if (wardTab === 'civ') {
    sw('Shirt', 'shirt', OPT.shirt); sw('Trousers', 'pants', OPT.pants);
    rows.push(`<div class="row"><span>Disguise</span><div class="cyc"><b>${esc(LABEL[L.mask] || 'None')}</b></div></div>
      <div class="row btns"><button class="btn" data-act="rollmask">Grab a random mask</button><button class="btn ghost" data-act="nomask">Take it off</button></div>`);
  } else {
    const C = L.cos;
    rows.push(`<div class="row"><span>Wear</span><div class="seg"><button class="${L.outfit === 'civ' ? 'on' : ''}" data-act="wearciv">Civilian</button><button class="${L.outfit === 'costume' ? 'on' : ''}" data-act="wearcos">Costume</button></div></div>`);
    cyc('Suit', 'suit', OPT.suit, C); sw('Main colour', 'c1', OPT.costumeC, C); sw('Accent colour', 'c2', OPT.costumeC, C);
    cyc('Cape', 'cape', OPT.cape, C); if (C.cape !== 'none') sw('Cape colour', 'capeC', OPT.costumeC, C);
    rows.push(`<div class="row"><span>Briefs over tights</span><div class="seg"><button class="${C.briefs ? 'on' : ''}" data-act="briefs1">Yes, obviously</button><button class="${!C.briefs ? 'on' : ''}" data-act="briefs0">No</button></div></div>`);
    if (C.briefs) sw('Briefs colour', 'briefsC', OPT.costumeC, C);
    cyc('Belt', 'belt', OPT.belt, C); cyc('Chest emblem', 'emblem', OPT.emblem, C); cyc('Mask', 'mask', OPT.cosMask, C);
    if (['domino', 'cowl', 'helmet', 'bandana', 'lucha'].includes(C.mask)) sw('Mask colour', 'maskC', OPT.costumeC, C);
    cyc('Extra', 'extra', OPT.extra, C);
    rows.push(`<div class="row btns"><button class="btn ghost" data-act="randcos">Randomize costume</button></div>`);
  }
  $('#w-rows').innerHTML = rows.join('');
  $('#w-note').textContent = G.level < 2 ? 'Beginners wear civilian clothes. A costume unlocks at level 2.' : (L.outfit === 'costume' ? 'Looking super.' : 'Your costume is ready in the Costume tab.');
  $('#w-done').textContent = wardNext === 'roll' ? 'Get my superpower' : 'Done';
}
const OPTKEY = { body: 'body', hair: 'hair', suit: 'suit', cape: 'cape', belt: 'belt', emblem: 'emblem', mask: 'cosMask', extra: 'extra' };
function wardClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const L = G.look; SFX.click();
  if (b.dataset.tab) { wardTab = b.dataset.tab; if (wardTab === 'cos' && L.outfit === 'civ') L.outfit = 'costume'; }
  else if (b.dataset.cyc) {
    const obj = b.dataset.o === 'L' ? L : L.cos, k = b.dataset.cyc, list = OPT[OPTKEY[k]];
    obj[k] = list[(list.indexOf(obj[k]) + (+b.dataset.d) + list.length) % list.length];
    if (b.dataset.o === 'C') L.outfit = 'costume';
  } else if (b.dataset.sw) { (b.dataset.o === 'L' ? L : L.cos)[b.dataset.sw] = b.dataset.c; if (b.dataset.o === 'C') L.outfit = 'costume'; }
  else {
    const a = b.dataset.act;
    if (a === 'rollmask') { let m; do m = rnd(OPT.civMask.slice(1)); while (m === L.mask); L.mask = m; }
    if (a === 'nomask') L.mask = 'none';
    if (a === 'wearciv') L.outfit = 'civ';
    if (a === 'wearcos') L.outfit = 'costume';
    if (a === 'briefs1') L.cos.briefs = true;
    if (a === 'briefs0') L.cos.briefs = false;
    if (a === 'randcos') { L.cos = randomCostume(); L.cos.suit = rnd(OPT.suit); L.cos.mask = rnd(OPT.cosMask); L.cos.extra = rnd(OPT.extra); L.cos.belt = rnd(OPT.belt); L.cos.briefs = Math.random() < 0.7; L.outfit = 'costume'; }
  }
  store.set('sr-look', L);
  renderWardrobe();
}

// ---------------- power roll ----------------
let rollTimer = null;
function openRoll(title) {
  $('#r-title').textContent = title;
  $('#r-card').hidden = true; $('#r-btns').hidden = true;
  show('roll'); spin();
}
function spin() {
  const owned = new Set(G.powers);
  let pick; do pick = Math.floor(Math.random() * POWERS.length); while (owned.has(pick));
  const reel = $('#r-reel'); let n = 0, delay = 40;
  clearTimeout(rollTimer);
  $('#r-card').hidden = true; $('#r-btns').hidden = true;
  const step = () => {
    reel.textContent = POWERS[Math.floor(Math.random() * POWERS.length)].n; SFX.tick(); n++;
    delay *= 1.12;
    if (delay < 380) rollTimer = setTimeout(step, delay);
    else { reel.textContent = POWERS[pick].n; G.pending = pick; SFX.lvl(); revealPower(pick); }
  };
  step();
}
function chips(p) { return p.e.map(e => `<i style="--c:${EFFECTS[e].c}">${EFFECTS[e].n}</i>`).join(''); }
function revealPower(i) {
  const p = POWERS[i];
  $('#r-card').innerHTML = `<h3>${esc(p.n)}</h3><p>You can ${esc(p.a)} things.</p><div class="chips">${chips(p)}</div>`;
  $('#r-card').hidden = false; $('#r-btns').hidden = false;
  $('#r-reroll').hidden = G.reroll < 1;
  $('#r-reroll').textContent = `Complain to the Power Bureau (${G.reroll} left)`;
}
function acceptPower() {
  G.powers.push(G.pending); G.pending = null; SFX.click();
  if (G.level === 2 && !G.costumeSeen) { G.costumeSeen = true; G.look.outfit = 'costume'; openWardrobe('hub', 'cos'); $('#w-note').textContent = 'Level 2! Time to design a real costume.'; }
  else goHub();
}

// ---------------- hub ----------------
function solvable(ev) {
  const fx = new Set(G.powers.flatMap(i => POWERS[i].e));
  const need = ev.need || GOALS[ev.g].need;
  if (need.some(e => fx.has(e))) return true;
  return ev.props.some(k => (LIB[k].tr || []).some(t => t.g.includes(ev.g) && t.fx.some(e => fx.has(e))));
}
let cards = [];
function pickEvent(side, exclude) {
  let pool = EVENTS.filter(e => !e.boss && (side === '*' || e.side === side) && !G.done.has(e.id) && !exclude.includes(e.id));
  if (!pool.length) { G.done = new Set(); pool = EVENTS.filter(e => !e.boss && (side === '*' || e.side === side) && !exclude.includes(e.id)); }
  const good = pool.filter(solvable);
  return rnd(good.length && Math.random() < 0.8 ? good : pool);
}
function goHub() {
  if (G.bossReady) cards = EVENTS.filter(e => e.boss);
  else { const a = pickEvent('H', []), b = pickEvent('V', [a.id]); cards = [a, b]; if (G.level >= 2) cards.push(pickEvent('*', [a.id, b.id])); }
  $('#h-powers').innerHTML = G.powers.map(i => `<li><b>${esc(POWERS[i].n)}</b><div class="chips">${chips(POWERS[i])}</div></li>`).join('');
  $('#h-msg').textContent = G.bossReady ? 'The final showdown. Pick your side.' : G.level === 1 ? 'Pick a job. Heroic or villainous, your call.' : 'Pick your next job.';
  $('#h-cards').innerHTML = cards.map((e, i) => `<article class="card ${e.side === 'H' ? 'hero' : 'villain'}">
      <canvas width="256" height="144" data-thumb="${i}"></canvas>
      <div><em>${e.boss ? 'BOSS · ' : ''}${e.side === 'H' ? 'Heroic' : 'Villainous'}</em><h3>${esc(e.t)}</h3><p>${esc(e.b)}</p>
      <button class="btn" data-go="${i}">${e.side === 'H' ? 'Save the day' : 'Do crimes'}</button></div></article>`).join('');
  $$('#h-cards canvas').forEach(cv => { const e = cards[+cv.dataset.thumb]; const sc = buildScene(e); renderScene(cv.getContext('2d'), sc, 0.5, true); });
  show('hub');
}

// ---------------- scene ----------------
const scratch = document.createElement('canvas'); scratch.width = 96; scratch.height = 96;
const sctx = scratch.getContext('2d');
function mkObj(k, x, name, role) {
  const L = LIB[k];
  return { k, L, x, y: GY + (L.y || 0), name: name || L.n, role, sc: L.sc || 1, st: {}, dx: 0, dy: 0, tdy: 0, rot: 0, shake: 0, alpha: 1 };
}
function buildScene(ev) {
  const objs = [], slots = [84, 214, 124, 242];
  const gx = ev.boss ? 182 : 168;
  const goal = mkObj(ev.o, gx, ev.name, 'goal');
  if (ev.big) goal.big = 1;
  if (ev.hi) goal.y = GY - (ev.o === 'kite' ? 52 : ev.o === 'balloons' ? 30 : 40);
  let si = 0;
  ev.props.forEach(k => objs.push(mkObj(k, k === 'tree' && ev.hi ? gx : slots[si++], null, 'prop')));
  objs.push(goal);
  return { ev, objs, goal, bg: ev.bg, parts: [], floats: [], player: { x: 30, y: GY, pose: 'idle', ox: 0, oy: 0, alpha: 1 } };
}
function drawObj(c, o, t) {
  const L = o.L;
  sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, 96, 96); sctx.globalCompositeOperation = 'source-over';
  sctx.save(); sctx.translate(48, 90);
  if (L.npc || FLIP[o.k] || o.st.chicken) sctx.scale(-1, 1);
  if (o.st.chicken) DRAW.chicken(sctx, t);
  else if (L.npc) drawChar(sctx, NPC[o.k], { t: o.st.stopped || o.st.frozen ? 0 : t, pose: o.pose || 'idle' });
  else DRAW[L.d || o.k](sctx, o.st.stopped || o.st.frozen ? 0 : t, { v: L.v, big: o.big, defused: o.st.defused });
  sctx.restore();
  const tint = o.st.frozen ? 'rgba(140,210,255,.55)' : o.st.char ? 'rgba(30,15,0,.55)' : o.st.stopped ? 'rgba(150,150,150,.6)' : o.st.hue != null ? `hsla(${o.st.hue},100%,55%,.45)` : o.st.gold ? 'rgba(120,70,20,.5)' : null;
  if (tint) { sctx.globalCompositeOperation = 'source-atop'; sctx.fillStyle = tint; sctx.fillRect(0, 0, 96, 96); sctx.globalCompositeOperation = 'source-over'; }
  const sx = o.shake > 0 ? Math.round(Math.sin(t * 60) * 2) : 0;
  c.save(); c.globalAlpha = o.alpha; c.translate(Math.round(o.x + o.dx + sx), Math.round(o.y + o.dy)); c.rotate(o.rot); c.scale(o.sc, o.sc);
  c.drawImage(scratch, -48, -90); c.restore();
}
function box(o) { const w = o.L.w * o.sc, h = o.L.h * o.sc, x = o.x + o.dx, y = o.y + o.dy; return { x: x - w / 2, y: y - h, w, h, cx: x, cy: y - h / 2, top: y - h, bot: y }; }
const ICON = {
  q: ['.##.', '#..#', '..#.', '.#..', '....', '.#..'], ex: ['#.#', '#.#', '#.#', '#.#', '...', '#.#'],
  heart: ['#.#.', '####', '.##.'], clock: ['.###.', '#.#.#', '#.###', '#...#', '.###.'], star: ['.#.', '###', '.#.'],
  note: ['.##', '.#.', '##.', '##.'], sand: ['####', '#..#', '####'],
};
function drawOverlays(c, o, t) {
  const b = box(o), s = o.st;
  if (s.fire) for (let i = 0; i < 4; i++) { const fh = 5 + Math.round(Math.sin(t * 10 + i * 2) * 2 + 2); px(c, b.x + i * b.w / 4, b.top - fh + 4, 3, fh, i % 2 ? '#ff7a1a' : '#ffb21a'); px(c, b.x + i * b.w / 4 + 1, b.top - fh / 2 + 3, 1, fh / 2, '#ffe066'); }
  if (s.frozen) { c.globalAlpha = 0.35; px(c, b.x - 2, b.top - 2, b.w + 4, b.h + 2, '#cfefff'); c.globalAlpha = 1; px(c, b.x - 1, b.top - 1, 2, 4, '#ffffff'); }
  if (s.goo) { px(c, b.x - 3, b.bot - 2, b.w + 6, 3, '#c8f030'); px(c, b.x, b.bot - 4, b.w * 0.6, 2, '#d7ff4a'); }
  if (s.vines) for (let j = 0; j < b.h; j += 3) px(c, b.x + ((j * 5) % Math.max(1, b.w)), b.top + j, 3, 1, '#2fa83a');
  if (s.cloud) { const cx = b.cx - 8, cy = b.top - 12; px(c, cx, cy, 16, 4, '#8a93a0'); px(c, cx + 3, cy - 2, 9, 2, '#8a93a0'); for (let i = 0; i < 4; i++) px(c, cx + 2 + i * 4, cy + 5 + ((t * 30 + i * 3) % 8), 1, 2, '#6c8cff'); }
  if (s.stink) for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) px(c, b.cx - 5 + i * 5 + Math.round(Math.sin(t * 4 + j) * 1), b.top - 3 - j * 2, 1, 2, '#8dbb2a');
  if (s.hearts) bmp(c, ICON.heart, b.cx - 2, b.top - 6 - Math.round((t * 6) % 4), { '#': '#ff6fd8' });
  if (s.stopped) bmp(c, ICON.clock, b.cx - 2, b.top - 8, { '#': '#ffffff' });
  if (s.qm) bmp(c, ICON.q, b.cx - 2, b.top - 9, { '#': '#ffb347' });
  if (s.ex > 0) bmp(c, ICON.ex, b.cx - 1, b.top - 9, { '#': '#ff4d5e' });
  if (s.food) { px(c, b.x + b.w - 2, b.bot - 4, 6, 1, '#e8c15a'); px(c, b.x + b.w - 2, b.bot - 3, 6, 1, '#3ecf4a'); px(c, b.x + b.w - 2, b.bot - 2, 6, 1, '#e8c15a'); }
  if (s.dizzy || s.dazzle) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; bmp(c, ICON.star, b.cx + Math.cos(a) * 8 - 1, b.top - 2 + Math.sin(a) * 2, { '#': '#ffe066' }); }
  if (s.happy) for (let i = 0; i < 2; i++) bmp(c, ICON.heart, b.cx - 6 + i * 8, b.top - 7 - Math.round(((t + i) * 8) % 6), { '#': '#ff6fb5' });
  if (s.music) bmp(c, ICON.note, b.cx + 6, b.top - 6 - Math.round((t * 8) % 5), { '#': '#ffffff' });
  if (o === S?.goal && S.ev.boss && !S.done) { // boss HP
    for (let i = 0; i < S.ev.hp; i++) px(c, b.cx - 10 + i * 7, b.top - 8, 6, 3, i < S.hp ? '#ff4d5e' : '#3a2a3a');
  }
}
function renderScene(c, sc, t, thumb) {
  c.imageSmoothingEnabled = false;
  c.save();
  if (sc.shake > 0) c.translate(Math.round(Math.sin(t * 70) * 2), 0);
  BG[sc.bg](c, t);
  const objs = [...sc.objs].sort((a, b) => (a.L.z || 0) - (b.L.z || 0));
  objs.forEach(o => drawObj(c, o, t));
  // player
  const P = sc.player;
  c.save(); c.globalAlpha = P.alpha; c.translate(Math.round(P.x + P.ox), Math.round(P.y + P.oy)); if (P.spin) c.rotate(P.spin);
  drawChar(c, G.look, { t, pose: P.pose }); c.restore();
  objs.forEach(o => drawOverlays(c, o, t));
  // particles
  for (const p of sc.parts) {
    if (p.bird) { px(c, p.x, p.y, 3, 2, '#8a8f9a'); px(c, p.x + (Math.sin(t * 30 + p.x) > 0 ? -1 : 3), p.y - 1, 1, 1, '#8a8f9a'); }
    else px(c, p.x, p.y, p.s, p.s, p.col);
  }
  if (sc.proj) { const q = sc.proj; for (let i = 0; i < 5; i++) { const k = Math.max(0, q.k - i * 0.05); px(c, q.x0 + (q.x1 - q.x0) * k - 1, q.y0 + (q.y1 - q.y0) * k - 1 - Math.sin(k * Math.PI) * q.arc, 3 - i * 0.4, 3 - i * 0.4, q.col); } }
  c.restore();
  if (thumb) { c.fillStyle = 'rgba(0,0,0,0)'; }
}

// ---------------- play ----------------
let S = null;
const cv = () => $('#cv'), ctx = () => cv().getContext('2d');
function startEvent(ev) {
  S = buildScene(ev);
  S.time = S.max = ev.boss ? BOSS_TIME : TIME;
  S.hp = ev.hp || 1; S.used = new Set(); S.lock = 0; S.done = false; S.sel = 0; S.bossT = 6; S.shake = 0;
  S.need = ev.need || GOALS[ev.g].need;
  const side = ev.side === 'H' ? 'hero' : 'villain';
  $('#s-play').className = 'screen ' + side;
  $('#p-title').textContent = ev.t;
  $('#p-goal').textContent = fill(GOALS[ev.g].v, ev.name);
  $('#stamp').hidden = true;
  say(`<b>${esc(ev.b)}</b> Pick a power below, then click something in the scene. Anything. Experiment!`);
  renderPowerBar();
  if (ev.boss) SFX.boss();
  show('play');
}
function renderPowerBar() {
  $('#pbar').innerHTML = G.powers.map((pi, i) => `<button class="pw ${S.sel === i ? 'on' : ''}" data-pw="${i}"><b>${esc(POWERS[pi].n)}</b><span class="chips">${chips(POWERS[pi])}</span></button>`).join('')
    + `<button class="pw wing ${S.sel === -1 ? 'on' : ''}" data-pw="-1"><b>Wing it</b><span>Random effect, costs 3 seconds</span></button>`;
}
function say(html) { $('#cap').innerHTML = html; }
function canvasPos(e) { const r = cv().getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
function hitTest(p) {
  if (!S) return null;
  const objs = [...S.objs].sort((a, b) => (b.L.z || 0) - (a.L.z || 0) || (a.role === 'goal' ? -1 : 1));
  let best = null, bestA = 1e9;
  for (const o of objs) { const b = box(o); if (p.x >= b.x - 2 && p.x <= b.x + b.w + 2 && p.y >= b.y - 2 && p.y <= b.bot + 2) { const a = b.w * b.h; if (a < bestA) { best = o; bestA = a; } } }
  return best;
}
function onMove(e) {
  if (screen !== 'play' || !S) return;
  const o = hitTest(canvasPos(e)), tip = $('#tip');
  cv().style.cursor = o && !S.lock && !S.done ? 'pointer' : 'default';
  if (o && !S.done) { const r = cv().getBoundingClientRect(), b = box(o); tip.hidden = false; tip.textContent = cap(o.name); tip.style.left = (b.cx / W * r.width) + 'px'; tip.style.top = (b.top / H * r.height) + 'px'; }
  else tip.hidden = true;
}
function onClick(e) {
  if (screen !== 'play' || !S || S.lock || S.done) return;
  const o = hitTest(canvasPos(e)); if (!o) return;
  usePower(S.sel, o);
}
function chooseEffect(pe, o) {
  if (o.role === 'goal') {
    let m = pe.filter(e => S.need.includes(e) && !S.used.has(e));
    if (m.length) return rnd(m);
  } else {
    for (const tr of o.L.tr || []) { if (!tr.g.includes(S.ev.g)) continue; const m = pe.filter(e => tr.fx.includes(e)); if (m.length) return rnd(m); }
  }
  return rnd(pe);
}
function usePower(sel, o) {
  const wing = sel === -1;
  const p = wing ? null : POWERS[G.powers[sel]];
  const eff = wing ? rnd(EFFECT_KEYS) : chooseEffect(p.e, o);
  const act = wing ? rnd(WING) : p.a;
  if (wing) S.time -= 3;
  S.lock = 1; SFX.zap();
  const P = S.player, b = box(o);
  P.pose = 'cast';
  const moves = ['fly', 'fast', 'sneak'].includes(eff);
  S.anim = { t: 0, o, eff, act, wing, pname: wing ? 'Wing it' : p.n, moves, hit: false, tx: Math.max(30, b.x - 14) };
  if (!moves) S.proj = { x0: P.x + 12, y0: P.y - 17, x1: b.cx, y1: b.cy, k: 0, col: EFFECTS[eff].c, arc: eff === 'lift' || eff === 'food' ? 14 : 4 };
}
function burst(x, y, col, n = 14, opt = {}) {
  for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: (Math.random() - 0.5) * (opt.sp || 80), vy: (Math.random() - 0.8) * (opt.sp || 80), g: opt.g ?? 120, life: 0.6 + Math.random() * 0.5, col: Array.isArray(col) ? rnd(col) : col, s: opt.s || (Math.random() < 0.3 ? 2 : 1) });
}
function applyVisual(o, eff) {
  const s = o.st, b = box(o);
  switch (eff) {
    case 'lift': o.tdy = -16; break;
    case 'push': o.dx += 18; o.rot = 0.5; break;
    case 'burn': s.fire = 1; s.char = 1; burst(b.cx, b.top, ['#ff7a1a', '#ffe066'], 16, { g: -60 }); break;
    case 'freeze': s.frozen = 1; burst(b.cx, b.cy, ['#ffffff', '#a8e8ff'], 12); break;
    case 'shock': s.char = 1; o.shake = 0.6; burst(b.cx, b.cy, '#fff04d', 16); S.shake = 0.2; break;
    case 'water': for (let i = 0; i < 20; i++) S.parts.push({ x: b.x + Math.random() * b.w, y: b.top - 10 - Math.random() * 10, vx: 0, vy: 40, g: 200, life: 0.7, col: '#3fa7ff', s: 1 }); s.fire = 0; break;
    case 'grow': o.sc = Math.min(o.sc * 1.5, 2.3); break;
    case 'shrink': o.sc = Math.max(o.sc * 0.5, 0.35); break;
    case 'transform': s.chicken = 1; burst(b.cx, b.cy, ['#ffffff', '#fff3c4'], 18); break;
    case 'stop': s.stopped = 1; break;
    case 'sticky': s.goo = 1; break;
    case 'mind': s.hearts = 1; break;
    case 'scare': s.ex = 1; o.shake = 0.8; break;
    case 'distract': s.qm = 1; break;
    case 'sad': s.cloud = 1; o.pose = 'sad'; break;
    case 'gross': s.stink = 1; break;
    case 'loud': o.shake = 0.6; S.shake = 0.3; s.music = 1; break;
    case 'light': s.dazzle = 1; S.flash = 0.25; break;
    case 'summon': for (let i = 0; i < 6; i++) S.parts.push({ bird: 1, x: b.cx + (Math.random() - 0.5) * 40, y: b.top - 20 - Math.random() * 20, vx: (Math.random() - 0.5) * 60, vy: 0, g: 0, life: 1.6, orbit: o, a: Math.random() * 6 }); break;
    case 'plant': s.vines = 1; break;
    case 'food': s.food = 1; break;
    case 'heal': burst(b.cx, b.cy, ['#8cffc1', '#ffffff'], 14, { g: -40 }); s.char = 0; s.fire = 0; break;
    case 'break': o.rot = -0.35; o.shake = 0.4; burst(b.cx, b.cy, ['#ff4040', '#8a8a8a'], 16); S.shake = 0.25; break;
    case 'see': S.flash = 0.1; break;
    case 'luck': for (let i = 0; i < 10; i++) S.parts.push({ x: b.cx + (Math.random() - 0.5) * 20, y: b.top - 30, vx: 0, vy: 20, g: 140, life: 0.9, col: '#ffd23f', s: 2 }); break;
    case 'weird': s.hue = Math.floor(Math.random() * 360); burst(b.cx, b.cy, ['#ff4fff', '#5cf2ff', '#ffe066', '#7dff7a'], 22); break;
  }
}
function resolve(a) {
  const o = a.o, ev = S.ev, gtype = ev.g, eff = a.eff;
  applyVisual(o, eff);
  const hit = fill(rnd(EFFECTS[eff].hit), o.name);
  const lead = `<b>${esc(a.pname)}:</b> You ${esc(a.act)} ${esc(art(o.name))}. ${a.wing ? 'Somehow, ' + hit.charAt(0).toLowerCase() + hit.slice(1) : hit}`;
  let ok = false, extra = '';
  if (o.role === 'goal') {
    if (ev.boss && S.used.has(eff) && S.need.includes(eff)) extra = ` ${cap(art(o.name))} is immune to that now. Try a different kind of power!`;
    else if (S.need.includes(eff)) {
      if (ev.boss) { S.used.add(eff); S.hp--; ok = S.hp <= 0; if (!ok) { extra = ` <b>Direct hit!</b> ${S.hp} to go.`; SFX.win(); o.shake = 0.6; S.shake = 0.3; } }
      else ok = true;
    } else extra = ' ' + fill(rnd(NOPE_GOAL), o.name);
  } else {
    const tr = (o.L.tr || []).find(t => t.g.includes(gtype) && t.fx.includes(eff));
    if (tr) { ok = !ev.boss; if (ev.boss) { if (!S.used.has('prop:' + o.k)) { S.used.add('prop:' + o.k); S.hp--; ok = S.hp <= 0; extra = ' ' + tr.s + (ok ? '' : ` <b>It hurts ${esc(art(S.goal.name))}!</b> ${S.hp} to go.`); if (!ok) SFX.win(); } else extra = ' You already used that trick.'; } else extra = ' ' + tr.s; }
    else if (o.L.npc && ['burn', 'shock', 'break', 'freeze', 'gross', 'push', 'scare', 'transform', 'sad', 'sticky', 'water'].includes(eff)) {
      if (ev.side === 'H') { G.collateral++; S.time -= 2; extra = ' ' + rnd(OOPS_HERO) + ' (-2s)'; SFX.oops(); }
      else { G.evil++; extra = ' ' + rnd(OOPS_VILLAIN); }
    } else extra = ' ' + fill(rnd(NOPE_PROP), o.name);
  }
  if (ok) win(lead + extra);
  else { say(lead + extra); if (!extra.includes('Direct') && !extra.includes('hurts')) { SFX.nope(); S.time -= 1; } }
}
function finishGoal(type) {
  const g = S.goal, P = S.player;
  if (['rescue', 'deliver'].includes(type)) { g.ty = GY; g.tx = P.x + 24; g.st.happy = 1; }
  else if (type === 'extinguish') { g.alpha = 0.25; burst(g.x, g.y - 10, ['#9a9a9a', '#cfcfcf'], 20, { g: -50 }); }
  else if (type === 'steal') { g.tx = P.x + 8; g.ty = P.y - 10; g.fade = 1; }
  else if (type === 'escape') { P.flee = 1; }
  else if (['calm', 'cheer', 'fix', 'find', 'defuse'].includes(type)) { g.st.happy = 1; g.st.defused = 1; g.st.cloud = 0; g.st.ex = 0; }
  else if (type === 'clean') { g.fade = 1; }
  else { g.rot = g.L.npc || FLIP[g.k] ? -1.4 : g.rot; g.st.dizzy = 1; }
}
function win(text) {
  S.done = true; SFX.win();
  const ev = S.ev, P = S.player;
  finishGoal(ev.g);
  P.pose = 'win';
  burst(W / 2, 30, ['#ffd23f', '#ff4d5e', '#3a86ff', '#7dff7a', '#ff6fd8'], 60, { sp: 220, g: 140, s: 2 });
  say(text + ' <b>' + esc(rnd(GOALS[ev.g].win)) + '</b>');
  if (ev.side === 'H') G.hero++; else G.villain++;
  G.done.add(ev.id);
  let levelUp = false, beatBoss = false;
  if (ev.boss) beatBoss = true;
  else if (!G.endless) { G.lvActs++; if (G.level < 3 && G.lvActs >= NEED[G.level]) levelUp = true; if (G.level === 3 && G.lvActs >= NEED[3]) G.bossReady = true; }
  showStamp(ev.side === 'H' ? (ev.boss ? 'HERO OF THE CITY' : 'HEROIC!') : (ev.boss ? 'SUPREME VILLAIN' : 'VILLAINOUS!'), true, () => {
    if (beatBoss) { G.bossReady = false; G.won = ev.side; showEnd(); }
    else if (levelUp) { G.level++; G.lvActs = 0; G.reroll = 1; openRoll(`LEVEL ${G.level}! A new power awaits`); }
    else goHub();
  });
  updateTop();
}
function lose() {
  S.done = true; G.fails++; SFX.lose();
  const g = S.goal; S.player.pose = 'sad';
  if (['stop', 'catch'].includes(S.ev.g)) g.run = 1;
  say(`<b>Time's up!</b> ${esc(fill(GOALS[S.ev.g].lose, S.ev.name))}`);
  showStamp('FAILED', false, () => goHub());
}
function showStamp(txt, good, next) {
  const st = $('#stamp');
  st.className = good ? 'good' : 'bad';
  st.innerHTML = `<strong>${txt}</strong><button class="btn" id="st-go">${good ? 'Continue' : 'Walk it off'}</button>`;
  setTimeout(() => { st.hidden = false; $('#st-go').onclick = () => { SFX.click(); st.hidden = true; next(); }; }, 700);
}
function update(dt, t) {
  if (!S || screen !== 'play') return;
  const P = S.player;
  if (!S.done && !S.lock) {
    S.time -= dt;
    if (S.ev.boss) { S.bossT -= dt; if (S.bossT <= 0) { S.bossT = 7; S.time -= 2; S.shake = 0.5; P.pose = 'sad'; P.hurt = 0.6; burst(P.x, P.y - 14, '#ff4fff', 18); SFX.oops(); say(`<b>${esc(cap(art(S.goal.name)))}</b> ${S.ev.side === 'H' ? 'fires a beam of mild inconvenience at you!' : 'hits you with a devastating motivational speech!'} (-2s)`); } }
    if (S.time <= 0) { S.time = 0; lose(); }
  }
  if (P.hurt > 0) { P.hurt -= dt; if (P.hurt <= 0 && P.pose === 'sad' && !S.done) P.pose = 'idle'; }
  // action timeline
  const a = S.anim;
  if (a) {
    a.t += dt;
    if (a.moves) { const k = a.t < 0.35 ? a.t / 0.35 : a.t < 0.7 ? 1 : Math.max(0, 1 - (a.t - 0.7) / 0.3); P.ox = (a.tx - P.x) * k; P.oy = a.eff === 'fly' ? -18 * Math.sin(k * Math.PI / 2) : 0; P.alpha = a.eff === 'sneak' ? 1 - 0.7 * k : 1; if (a.eff === 'fast' && Math.random() < 0.6) S.parts.push({ x: P.x + P.ox - 6, y: P.y - 4 - Math.random() * 20, vx: -80, vy: 0, g: 0, life: 0.2, col: '#ffe066', s: 1 }); }
    if (S.proj) S.proj.k = Math.min(1, a.t / 0.35);
    if (!a.hit && a.t >= 0.38) { a.hit = true; S.proj = null; resolve(a); }
    if (a.t >= 1.0) { S.anim = null; S.lock = 0; P.ox = 0; P.oy = 0; P.alpha = 1; if (!S.done) P.pose = 'idle'; }
  }
  // objects
  for (const o of S.objs) {
    o.dy += (o.tdy - o.dy) * Math.min(1, dt * 6);
    if (o.shake > 0) o.shake -= dt;
    if (o.st.ex > 0) o.st.ex -= dt * 0.3;
    if (o.ty != null) { o.y += (o.ty - o.y) * Math.min(1, dt * 4); o.tdy = 0; }
    if (o.tx != null) o.x += (o.tx - o.x) * Math.min(1, dt * 4);
    if (o.fade) { o.alpha = Math.max(0, o.alpha - dt * 1.5); o.sc = Math.max(0.2, o.sc - dt * 0.8); }
    if (o.run) { o.dx += dt * 90; o.rot = 0; }
  }
  if (P.flee) { P.ox -= dt * 160; P.oy = Math.sin(t * 20) * 2; }
  if (S.shake > 0) S.shake -= dt;
  if (S.flash > 0) S.flash -= dt;
  // particles
  for (const p of S.parts) {
    p.life -= dt;
    if (p.orbit) { p.a += dt * 6; const b = box(p.orbit); p.x = b.cx + Math.cos(p.a) * 14; p.y = b.top - 4 + Math.sin(p.a * 1.3) * 6; }
    else { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  }
  S.parts = S.parts.filter(p => p.life > 0);
  // HUD
  const f = Math.max(0, S.time / S.max);
  $('#p-timer i').style.width = (f * 100) + '%';
  $('#p-timer').classList.toggle('low', f < 0.25);
  $('#p-time').textContent = Math.ceil(S.time) + 's';
}
function drawPlay(t) {
  if (!S || screen !== 'play') return;
  const c = ctx();
  renderScene(c, S, t);
  if (S.flash > 0) { c.globalAlpha = Math.min(1, S.flash * 4); c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}

// ---------------- end ----------------
function showEnd() {
  const heroWin = G.won === 'H';
  $('#e-title').textContent = heroWin ? 'The city is saved!' : 'The city is yours!';
  $('#e-sub').textContent = heroWin ? 'Doctor Calamity is in jail, and the city is naming a sandwich after you.' : 'Captain Wholesome is crying in a phone booth. You rule now.';
  const stats = [['Heroic acts', G.hero], ['Villainous acts', G.villain], ['Collateral damage', G.collateral], ['Gratuitous evil', G.evil], ['Failed jobs', G.fails], ['Final reputation', alignTitle()]];
  $('#e-stats').innerHTML = stats.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  $('#e-powers').innerHTML = G.powers.map(i => `<li>${esc(POWERS[i].n)}</li>`).join('');
  show('end');
}

// ---------------- loop ----------------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
  update(dt, t); drawPlay(t); drawPreviews(t);
  requestAnimationFrame(loop);
}

// ---------------- wiring ----------------
function init() {
  newGame();
  makePreview($('#w-prev'), () => G.look, { bg: '#3a2a6a' });
  makePreview($('#h-prev'), () => G.look, { bg: '#3a2a6a' });
  makePreview($('#t-prev'), () => G.look, { bg: '#ff4d5e', pose: 'win' });
  makePreview($('#e-prev'), () => G.look, { bg: '#ffd23f', pose: 'win' });
  $('#go-new').onclick = () => { SFX.click(); newGame(); openWardrobe('roll', 'you'); };
  $('#go-rand').onclick = () => { SFX.click(); G.look = randomLook(); G.look.outfit = 'civ'; store.set('sr-look', G.look); };
  $('#w-tabs').onclick = wardClick; $('#w-rows').onclick = wardClick;
  $('#w-rand').onclick = () => { SFX.click(); const keep = G.look; G.look = randomLook(); G.look.cos = keep.cos; G.look.outfit = keep.outfit; store.set('sr-look', G.look); renderWardrobe(); };
  $('#w-done').onclick = () => { SFX.click(); if (wardNext === 'roll') openRoll('Your first superpower'); else goHub(); };
  $('#r-ok').onclick = acceptPower;
  $('#r-reroll').onclick = () => { if (G.reroll < 1) return; G.reroll--; SFX.click(); spin(); };
  $('#h-ward').onclick = () => { SFX.click(); openWardrobe('hub', G.level >= 2 ? 'cos' : 'you'); };
  $('#h-cards').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { SFX.click(); startEvent(cards[+b.dataset.go]); } };
  $('#h-shuffle').onclick = () => { SFX.click(); goHub(); };
  $('#pbar').onclick = e => { const b = e.target.closest('[data-pw]'); if (!b || !S) return; S.sel = +b.dataset.pw; SFX.click(); renderPowerBar(); };
  $('#p-quit').onclick = () => { if (S && !S.done) { SFX.click(); S.done = true; G.fails++; goHub(); } };
  $('#e-more').onclick = () => { SFX.click(); G.endless = true; goHub(); };
  $('#e-new').onclick = () => { SFX.click(); show('title'); };
  $('#mute').onclick = () => { muted = !muted; $('#mute').textContent = muted ? 'Sound: off' : 'Sound: on'; };
  const c = cv(); c.addEventListener('mousemove', onMove); c.addEventListener('click', onClick); c.addEventListener('mouseleave', () => $('#tip').hidden = true);
  document.addEventListener('keydown', e => { if (screen === 'play' && S && /^[1-4]$/.test(e.key)) { const i = +e.key - 1; S.sel = i < G.powers.length ? i : -1; renderPowerBar(); } });
  $('#t-stats').textContent = `${POWERS.length} random powers · ${EVENTS.filter(e => e.side === 'H' && !e.boss).length} heroic jobs · ${EVENTS.filter(e => e.side === 'V' && !e.boss).length} villainous jobs · 2 bosses`;
  show('title');
  requestAnimationFrame(loop);
}
init();
}
