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
  fx: e => { const i = EFFECT_KEYS.indexOf(e); tone(180 + (i % 10) * 70, 0.2, ['square', 'sawtooth', 'triangle'][i % 3], 0.05, 90 + (i % 7) * 60); },
  boom: () => { tone(90, 0.6, 'sawtooth', 0.1, 30); tone(60, 0.5, 'square', 0.06, 25, 0.05); },
  whoosh: () => tone(300, 0.4, 'triangle', 0.06, 1200),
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
    const L = p.getLook(); drawSprite(c, A => drawChar(A, L, { t, pose: p.opts.pose || 'idle' }), Math.floor(w / 2), h - 5 + (Math.sin(t * 3) > 0.6 ? -1 : 0));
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
let cards = [], scenes = [];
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
  scenes = cards.map(buildScene);
  $$('#h-cards canvas').forEach(cv => { const i = +cv.dataset.thumb; renderScene(cv.getContext('2d'), scenes[i], 0.5); });
  show('hub');
}

// ---------------- scene ----------------
function mkObj(k, x, name, role) {
  const L = LIB[k];
  return { k, L, x, y: GY + (L.y || 0), name: name || L.n, role, sc: L.sc || 1, st: {}, dx: 0, dy: 0, tdy: 0, rot: 0, shake: 0, alpha: 1 };
}
function buildScene(ev) {
  const objs = [], slots = [96, 212, 128, 240, 62];
  const gx = ev.boss ? 182 : 168;
  const goal = mkObj(ev.o, gx, ev.name, 'goal');
  if (ev.big) goal.big = 1;
  if (ev.hi) goal.y = GY - (ev.o === 'kite' ? 52 : ev.o === 'balloons' ? 30 : 40);
  const props = [...ev.props], pool = (AMBIENT[ev.bg] || []).filter(k => !props.includes(k) && k !== ev.o);
  while (props.length < 5 && pool.length) props.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  let si = 0;
  props.forEach(k => { if (k === 'tree' && ev.hi) objs.push(mkObj(k, gx, null, 'prop')); else if (si < slots.length) objs.push(mkObj(k, slots[si++], null, 'prop')); });
  objs.push(goal);
  const maps = (MAP[ev.bg] || []).map(h => ({ role: 'map', h, k: h.k, name: h.n }));
  return { ev, objs, goal, maps, bg: ev.bg, glob: {}, parts: [], fx: [], shake: 0, player: { x: 30, y: GY, pose: 'idle', ox: 0, oy: 0, alpha: 1 } };
}
function objFn(o, t) {
  const L = o.L, s = o.st, tt = s.stopped || s.frozen ? 0 : t;
  if (s.chicken) return A => DRAW.chicken(A, tt);
  if (L.npc) return A => drawChar(A, NPC[o.k], { t: tt, pose: o.pose || 'idle' });
  return A => DRAW[L.d || o.k](A, tt, { v: L.v, big: o.big, defused: s.defused });
}
function drawObj(c, o, t) {
  const s = o.st;
  const tint = s.frozen ? 'rgba(140,210,255,.55)' : s.char ? 'rgba(30,15,0,.55)' : s.stopped ? 'rgba(150,150,150,.6)' : s.hue != null ? `hsla(${s.hue},100%,55%,.45)` : null;
  const b = box(o);
  if (!o.L.y && o.alpha > 0.3) { c.globalAlpha = 0.22; px(c, b.cx - b.w * 0.42, GY - 1, b.w * 0.84, 2, '#000'); c.globalAlpha = 1; }
  const sx = o.shake > 0 ? Math.round(Math.sin(t * 60) * 2) : 0;
  drawSprite(c, objFn(o, t), o.x + o.dx + sx, o.y + o.dy, { flip: o.L.npc || FLIP[o.k] || s.chicken, tint, alpha: o.alpha, rot: o.rot, sc: o.sc });
}
function box(o) {
  if (o.role === 'map') { const h = o.h; return { x: h.x, y: h.y, w: h.w, h: h.h, cx: h.x + h.w / 2, cy: h.y + h.h / 2, top: h.y, bot: h.y + h.h }; }
  const w = o.L.w * o.sc, h = o.L.h * o.sc, x = o.x + o.dx, y = o.y + o.dy; return { x: x - w / 2, y: y - h, w, h, cx: x, cy: y - h / 2, top: y - h, bot: y };
}
const ICON = {
  q: ['.##.', '#..#', '..#.', '.#..', '....', '.#..'], ex: ['#.#', '#.#', '#.#', '#.#', '...', '#.#'],
  heart: ['#.#.', '####', '.##.'], clock: ['.###.', '#.#.#', '#.###', '#...#', '.###.'], star: ['.#.', '###', '.#.'], note: ['.##', '.#.', '##.', '##.'],
};
function drawOverlays(c, o, t) {
  const b = box(o), s = o.st;
  if (s.fire) for (let i = 0; i < 5; i++) { const fh = 6 + Math.round(Math.sin(t * 12 + i * 2) * 2 + 2); const x = b.x + i * b.w / 5; px(c, x, b.top - fh + 5, 3, fh, i % 2 ? '#ff7a1a' : '#ffb21a'); px(c, x + 1, b.top - fh / 2 + 4, 1, fh / 2, '#fff6a0'); if (Math.random() < 0.1) S?.parts.push({ x: x + 1, y: b.top, vx: 0, vy: -20, g: -10, life: .6, col: '#5a5a5a', s: 2 }); }
  if (s.frozen) { c.globalAlpha = 0.35; px(c, b.x - 2, b.top - 3, b.w + 4, b.h + 3, '#cfefff'); c.globalAlpha = 1; px(c, b.x - 2, b.top - 3, b.w + 4, 1, '#ffffff'); px(c, b.x - 1, b.top - 2, 1, 5, '#ffffff'); px(c, b.x + 2, b.top - 2, 1, 3, '#ffffff'); }
  if (s.goo) { px(c, b.x - 4, b.bot - 2, b.w + 8, 3, '#a8d020'); px(c, b.x - 2, b.bot - 4, b.w * 0.7, 2, '#d7ff4a'); px(c, b.cx, b.bot - 5 - (Math.sin(t * 3) > 0 ? 1 : 0), 2, 2, '#d7ff4a'); }
  if (s.vines) for (let j = 0; j < b.h; j += 2) { px(c, b.x + ((j * 5) % Math.max(1, b.w)), b.top + j, 3, 1, '#2fa83a'); if (j % 6 === 0) px(c, b.x + ((j * 5 + 2) % Math.max(1, b.w)), b.top + j - 1, 2, 1, '#5ade5a'); }
  if (s.cloud) { const cx = b.cx - 8, cy = b.top - 13; px(c, cx, cy, 16, 4, '#7a8390'); px(c, cx + 3, cy - 3, 9, 3, '#7a8390'); for (let i = 0; i < 4; i++) px(c, cx + 2 + i * 4, cy + 5 + ((t * 30 + i * 3) % 8), 1, 2, '#6c8cff'); }
  if (s.stink) for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) px(c, b.cx - 5 + i * 5 + Math.round(Math.sin(t * 4 + j)), b.top - 3 - j * 2, 1, 2, '#8dbb2a');
  if (s.hearts) bmp(c, ICON.heart, b.cx - 2, b.top - 6 - Math.round((t * 6) % 4), { '#': '#ff6fd8' });
  if (s.stopped) bmp(c, ICON.clock, b.cx - 2, b.top - 8, { '#': '#ffffff' });
  if (s.qm) bmp(c, ICON.q, b.cx - 2, b.top - 9, { '#': '#ffb347' });
  if (s.ex > 0) bmp(c, ICON.ex, b.cx - 1, b.top - 9, { '#': '#ff4d5e' });
  if (s.food) { drawFlv(c, 'pizza', b.x + b.w - 2, b.bot - 3); }
  if (s.dizzy || s.dazzle) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; bmp(c, ICON.star, b.cx + Math.cos(a) * 8 - 1, b.top - 2 + Math.sin(a) * 2, { '#': '#ffe066' }); }
  if (s.happy) for (let i = 0; i < 2; i++) bmp(c, ICON.heart, b.cx - 6 + i * 8, b.top - 7 - Math.round(((t + i) * 8) % 6), { '#': '#ff6fb5' });
  if (s.music) bmp(c, ICON.note, b.cx + 6, b.top - 6 - Math.round((t * 8) % 5), { '#': '#ffffff' });
  if (o === S?.goal && S.ev.boss && !S.done) for (let i = 0; i < S.ev.hp; i++) { px(c, b.cx - 11 + i * 8, b.top - 9, 7, 4, '#1a1024'); px(c, b.cx - 10 + i * 8, b.top - 8, 5, 2, i < S.hp ? '#ff4d5e' : '#3a2a3a'); }
}
function renderScene(c, sc, t) {
  c.imageSmoothingEnabled = false;
  c.save();
  if (sc.shake > 0) c.translate(Math.round(Math.sin(t * 70) * 2), Math.round(Math.cos(t * 53)));
  BG[sc.bg](c, t);
  sc.maps.forEach(m => m.h.draw && m.h.draw(c, t, sc));
  const objs = [...sc.objs].sort((a, b) => (a.L.z || 0) - (b.L.z || 0));
  objs.forEach(o => drawObj(c, o, t));
  const P = sc.player;
  c.globalAlpha = 0.22; px(c, P.x + P.ox - 6, GY - 1, 12, 2, '#000'); c.globalAlpha = 1;
  drawSprite(c, A => drawChar(A, G.look, { t, pose: P.pose }), P.x + P.ox, P.y + P.oy, { alpha: P.alpha, rot: P.spin });
  objs.forEach(o => drawOverlays(c, o, t));
  drawGlobs(c, sc, t);
  for (const f of sc.fx) FXD[f.style] && FXD[f.style](c, f, f.t / 0.38, t);
  for (const p of sc.parts) { if (p.flv) drawFlv(c, p.flv, p.x, p.y); else px(c, p.x, p.y, p.s, p.s, p.col); }
  c.restore();
  if (sc.flash > 0) { c.globalAlpha = Math.min(1, sc.flash * 4); c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}

// ---------------- play ----------------
let S = null;
const cv = () => $('#cv'), ctx = () => cv().getContext('2d');
function startEvent(ev, sc) {
  S = sc || buildScene(ev);
  S.time = S.max = ev.boss ? BOSS_TIME : TIME;
  S.hp = ev.hp || 1; S.used = new Set(); S.lock = 0; S.done = false; S.sel = 0; S.bossT = 6; S.strikes = 0;
  S.need = ev.need || GOALS[ev.g].need;
  const side = ev.side === 'H' ? 'hero' : 'villain';
  $('#s-play').className = 'screen ' + side;
  $('#p-title').textContent = ev.t;
  $('#p-goal').textContent = fill(GOALS[ev.g].v, ev.name);
  $('#stamp').hidden = true; $('#pops').innerHTML = '';
  say(`<b>${esc(ev.b)}</b> Pick a power, then click anything: people, props, even the ${ev.bg === 'street' || ev.bg === 'park' || ev.bg === 'beach' || ev.bg === 'zoo' || ev.bg === 'rooftop' || ev.bg === 'night' ? 'sky or the ground' : 'room itself'}. ${ev.side === 'H' ? 'Heroes do not hurt innocents.' : 'Villains do not do nice things.'}`);
  updateKarma(); renderPowerBar();
  if (ev.boss) SFX.boss();
  show('play');
}
function updateKarma() {
  const h = S.ev.side === 'H';
  $('#p-karma').innerHTML = `<span>${h ? 'Conscience' : 'Villain cred'}</span>` + [0, 1, 2].map(i => `<i class="${i < 3 - S.strikes ? 'on' : ''}"></i>`).join('');
}
function renderPowerBar() {
  $('#pbar').innerHTML = G.powers.map((pi, i) => `<button class="pw ${S.sel === i ? 'on' : ''}" data-pw="${i}"><b>${esc(POWERS[pi].n)}</b><span class="chips">${chips(POWERS[pi])}</span></button>`).join('')
    + `<button class="pw wing ${S.sel === -1 ? 'on' : ''}" data-pw="-1"><b>Wing it</b><span>Random effect, costs 3 seconds</span></button>`;
}
function say(html) { $('#cap').innerHTML = html; }
function pop(text, x, y, col) {
  const el = document.createElement('div'); el.className = 'pop'; el.textContent = text;
  el.style.left = (x / W * 100) + '%'; el.style.top = (y / H * 100) + '%'; el.style.setProperty('--c', col); el.style.setProperty('--r', (Math.random() * 16 - 8).toFixed(1) + 'deg');
  $('#pops').appendChild(el); setTimeout(() => el.remove(), 1100);
}
function canvasPos(e) { const r = cv().getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
function hitTest(p) {
  if (!S) return null;
  let best = null, bestA = 1e9;
  for (const o of S.objs) { if (o.alpha < 0.3) continue; const b = box(o); if (p.x >= b.x - 2 && p.x <= b.x + b.w + 2 && p.y >= b.y - 2 && p.y <= b.bot + 2) { const a = b.w * b.h * (o.L.z ? 4 : 1); if (a < bestA) { best = o; bestA = a; } } }
  if (best) return best;
  for (const m of S.maps) { const b = box(m); if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.bot) return m; }
  return null;
}
function onMove(e) {
  if (screen !== 'play' || !S) return;
  const o = hitTest(canvasPos(e)), tip = $('#tip');
  cv().style.cursor = o && !S.lock && !S.done ? 'pointer' : 'default';
  if (o && !S.done) { const r = cv().getBoundingClientRect(), b = box(o), p = canvasPos(e); tip.hidden = false; tip.textContent = cap(o.name); tip.style.left = ((o.role === 'map' ? p.x : b.cx) / W * r.width) + 'px'; tip.style.top = ((o.role === 'map' ? p.y - 4 : b.top) / H * r.height) + 'px'; }
  else tip.hidden = true;
}
function onClick(e) {
  if (screen !== 'play' || !S || S.lock || S.done) return;
  const o = hitTest(canvasPos(e)); if (!o) return;
  usePower(S.sel, o);
}
function chooseEffect(pe, o) {
  if (o.role === 'goal') { const m = pe.filter(e => S.need.includes(e) && !S.used.has(e)); if (m.length) return rnd(m); }
  else {
    const trs = o.role === 'map' ? o.h.tr : (o.L.tr || []);
    for (const tr of trs) { if (!tr.g.includes(S.ev.g)) continue; const m = pe.filter(e => tr.fx.includes(e)); if (m.length) return rnd(m); }
    if (o.role === 'map') for (const tr of trs) { const m = pe.filter(e => tr.fx.includes(e)); if (m.length) return rnd(m); }
  }
  return rnd(pe);
}
function usePower(sel, o) {
  const wing = sel === -1, p = wing ? null : POWERS[G.powers[sel]];
  const eff = wing ? rnd(EFFECT_KEYS) : chooseEffect(p.e, o);
  const act = wing ? rnd(WING) : p.a, flv = wing ? null : flavorOf(p.n);
  if (wing) S.time -= 3;
  S.lock = 1; SFX.fx(eff);
  const P = S.player, b = box(o);
  P.pose = 'cast';
  const moves = ['fly', 'fast', 'sneak'].includes(eff);
  S.anim = { t: 0, o, eff, act, wing, flv, pname: wing ? 'Wing it' : p.n, moves, hit: false, tx: Math.min(Math.max(30, b.x - 14), 200) };
  if (!moves) {
    let style = STYLE[eff] || 'ball';
    if (flv === 'anvil') style = 'drop';
    else if (flv && CRITTER[flv] && ['summon', 'scare', 'distract', 'gross', 'mind', 'transform'].includes(eff)) style = 'swarm';
    else if (flv && !CRITTER[flv] && !['shock', 'transform', 'stop', 'heal', 'plant', 'luck', 'lift'].includes(eff)) style = 'throw';
    if (p && /laser|eye/i.test(p.n) && ['burn', 'light', 'break'].includes(eff)) style = 'beam';
    const col = p && /laser/i.test(p.n) ? '#ff3030' : EFFECTS[eff].c;
    S.fx.push({ style, t: 0, x0: P.x + 13, y0: P.y - 19, x1: b.cx, y1: b.cy, ty: b.top, th: b.h, by: b.bot, col, flv, arc: eff === 'lift' ? 14 : 4 });
  }
}
function burst(x, y, col, n = 14, opt = {}) {
  for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: (Math.random() - 0.5) * (opt.sp || 80), vy: (Math.random() - 0.8) * (opt.sp || 80), g: opt.g ?? 120, life: 0.6 + Math.random() * 0.5, col: Array.isArray(col) ? rnd(col) : col, s: opt.s || (Math.random() < 0.3 ? 2 : 1), flv: opt.flv });
}
function applyVisual(o, eff, flv) {
  if (!o || o.role === 'map') return;
  const s = o.st, b = box(o);
  switch (eff) {
    case 'lift': o.tdy = -18; burst(b.cx, b.bot, '#b48cff', 10, { g: -60 }); break;
    case 'push': o.dx += 18; o.rot = 0.5; burst(b.cx - 6, b.bot - 2, ['#d8d0c0', '#ffffff'], 12, { g: -20 }); S.shake = .15; break;
    case 'burn': s.fire = 1; s.char = 1; burst(b.cx, b.cy, ['#ff7a1a', '#ffe066', '#e0401a'], 26, { g: -60, sp: 120 }); S.shake = .2; break;
    case 'freeze': s.frozen = 1; burst(b.cx, b.cy, ['#ffffff', '#a8e8ff'], 18, { sp: 100 }); break;
    case 'shock': s.char = 1; o.shake = 0.7; burst(b.cx, b.cy, ['#fff04d', '#ffffff'], 22, { sp: 140 }); S.shake = 0.25; S.flash = .08; break;
    case 'water': for (let i = 0; i < 24; i++) S.parts.push({ x: b.x + Math.random() * b.w, y: b.top - 10 - Math.random() * 10, vx: (Math.random() - .5) * 30, vy: 40, g: 200, life: 0.7, col: rnd(['#3fa7ff', '#d8f0ff']), s: 1 }); s.fire = 0; s.wet = 1; break;
    case 'grow': o.sc = Math.min(o.sc * 1.5, 2.3); S.shake = .15; break;
    case 'shrink': o.sc = Math.max(o.sc * 0.5, 0.35); break;
    case 'transform': s.chicken = 1; burst(b.cx, b.cy, ['#ffffff', '#fff3c4'], 22, { flv: Math.random() < .3 ? 'chicken' : null }); break;
    case 'stop': s.stopped = 1; break;
    case 'sticky': s.goo = 1; burst(b.cx, b.bot - 3, ['#d7ff4a', '#a8d020'], 14); break;
    case 'mind': s.hearts = 1; break;
    case 'scare': s.ex = 1; o.shake = 0.8; break;
    case 'distract': s.qm = 1; break;
    case 'sad': s.cloud = 1; o.pose = 'sad'; break;
    case 'gross': s.stink = 1; burst(b.cx, b.cy, ['#8dbb2a', '#b0d040'], 14, { g: -30 }); break;
    case 'loud': o.shake = 0.6; S.shake = 0.35; s.music = 1; break;
    case 'light': s.dazzle = 1; S.flash = 0.3; break;
    case 'summon': for (let i = 0; i < 6; i++) S.parts.push({ flv: flv && CRITTER[flv] ? flv : 'pigeon', x: b.cx, y: b.top, vx: 0, vy: 0, g: 0, life: 2.2, orbit: o, a: i }); break;
    case 'plant': s.vines = 1; break;
    case 'food': s.food = 1; burst(b.cx, b.top - 10, [], 6, { flv: flv && !CRITTER[flv] ? flv : rnd(['pizza', 'toast', 'cookie', 'bacon']), g: 160 }); break;
    case 'heal': burst(b.cx, b.cy, ['#8cffc1', '#ffffff'], 18, { g: -40 }); s.char = 0; s.fire = 0; s.frozen = 0; break;
    case 'break': o.rot = -0.35; o.shake = 0.5; burst(b.cx, b.cy, ['#ff4040', '#8a8a8a', '#ffffff'], 22, { sp: 140 }); S.shake = 0.3; break;
    case 'see': S.flash = 0.1; break;
    case 'luck': for (let i = 0; i < 12; i++) S.parts.push({ x: b.cx + (Math.random() - 0.5) * 24, y: b.top - 30, vx: (Math.random() - .5) * 20, vy: 20, g: 140, life: 0.9, col: '#ffd23f', s: 2 }); break;
    case 'weird': s.hue = Math.floor(Math.random() * 360); burst(b.cx, b.cy, ['#ff4fff', '#5cf2ff', '#ffe066', '#7dff7a'], 30, { sp: 140 }); break;
  }
}
// ----- karma -----
function strike(txt) {
  S.strikes++; S.time -= 2; SFX.oops(); updateKarma();
  pop(S.ev.side === 'H' ? 'SHAME!' : 'EWW, NICE!', S.player.x + 10, S.player.y - 34, '#ff4d5e');
  if (S.strikes >= 3) { S.pendingFail = txt + ' That was strike three.'; return ''; }
  return ' ' + txt;
}
function disgrace(txt) { S.pendingFail = txt; return ''; }
function karma(o, eff) {
  const kind = KIND[o.k] || 'property', hero = S.ev.side === 'H';
  if (hero) {
    if (HARM.includes(eff) && kind === 'precious') return disgrace(rnd(SHAME.heroAwful));
    if (kind === 'valuable' && STEALFX.includes(eff) && o.role !== 'goal') return disgrace(rnd(SHAME.heroTheft));
    if (HARM.includes(eff) && kind === 'innocent') { G.collateral++; return strike(rnd(SHAME.heroStrike)); }
    if ((eff === 'break' || eff === 'burn') && kind === 'property') { G.collateral++; return strike('Property damage! ' + rnd(SHAME.heroStrike)); }
  } else {
    if (GOOD.includes(eff) && kind === 'precious') return disgrace(rnd(SHAME.vilAwful));
    if (GOOD.includes(eff) && kind === 'innocent') return strike(rnd(SHAME.vilStrike));
    if (eff === 'heal' && kind === 'property') return strike('You fixed it. Civic duty. Gross. ' + rnd(SHAME.vilStrike));
    if (HARM.includes(eff) && (kind === 'innocent' || kind === 'precious')) { G.evil++; return ' ' + rnd(OOPS_VILLAIN); }
  }
  return '';
}
function triggerGlob(name, at) {
  if (!name) return;
  S.glob[name] = { e: 0, x: at.cx, y: at.cy };
  if (name === 'quake' || name === 'boom' || name === 'wave' || name === 'sludge' || name === 'chandfall' || name === 'billfall' || name === 'bones' || name === 'ballfall') S.shake = 0.8;
  if (name === 'boom') SFX.boom(); else SFX.whoosh();
}
function bossHit(key) { // returns true if boss defeated
  if (S.used.has(key)) return null;
  S.used.add(key); S.hp--; S.goal.shake = .6; S.shake = .3;
  return S.hp <= 0;
}
function resolveMap(a) {
  const m = a.o, hs = m.h, ev = S.ev, eff = a.eff, b = box(m), mx = a.mx ?? b.cx, my = a.my ?? b.cy;
  burst(mx, my, EFFECTS[eff].c, 14);
  const lead = `<b>${esc(a.pname)}:</b> You ${esc(a.act)} ${esc(hs.n)}.`;
  if (hs.any) {
    if (Math.random() < 0.45) { triggerGlob(rnd(['confetti', 'disco', 'frogs', 'snow']), b); applyVisual(S.goal, rnd(S.need)); if (ev.boss) { const d = bossHit('button' + S.hp); if (d) return win(lead + ' The big red button does... something. IT WORKED?!'); return say(lead + ` The big red button zaps ${esc(art(S.goal.name))}! ${S.hp} to go.`); } return win(lead + ' The big red button does... something. And somehow, IT WORKED?!'); }
    triggerGlob(rnd(RED_BUTTON), b); S.time -= 2; SFX.nope();
    return say(lead + ' Nobody knows what the big red button does. Including you. (-2s)');
  }
  const tr = hs.tr.find(t => t.fx.includes(eff) && t.g.includes(ev.g)) || hs.tr.find(t => t.fx.includes(eff));
  if (!tr) { S.time -= 1; SFX.nope(); return say(lead + ' ' + rnd([`${cap(hs.n)} ${/[^s]s$/.test(hs.n) ? 'are' : 'is'} unimpressed.`, 'Nothing happens. The universe shrugs.', 'You feel slightly silly.']) + ' (-1s)'); }
  triggerGlob(tr.glob, b); if (hs.k === 'tower') S.glob.towerbust = { e: 0 };
  const txt = ' ' + tr.s.replace('{goal}', art(S.goal.name));
  if (tr.hit) applyVisual(S.goal, tr.hit, a.flv);
  if (tr.g.includes(ev.g)) {
    if (ev.boss) { const d = bossHit('map:' + hs.k + tr.glob); if (d === null) return say(lead + txt + ' You already pulled that trick.'); if (!d) { SFX.win(); return say(lead + txt + ` <b>It hurts ${esc(art(S.goal.name))}!</b> ${S.hp} to go.`); } }
    return win(lead + txt);
  }
  let extra = ' It does not help, though.';
  if (tr.deed === 'bad' && ev.side === 'H') extra = strike('Wrecking the place is not very heroic. (Conscience -1)');
  else if (tr.deed === 'good' && ev.side === 'V') extra = strike('That was a lovely gesture. Disgusting. (Villain cred -1)');
  else if (tr.deed === 'bad') { G.evil++; extra = ' Pointless destruction! You love it. But the job is not done.'; }
  if (S.pendingFail) return failKarma(lead + txt);
  say(lead + txt + extra);
}
function resolve(a) {
  if (a.o.role === 'map') return resolveMap(a);
  const o = a.o, ev = S.ev, gtype = ev.g, eff = a.eff;
  applyVisual(o, eff, a.flv);
  const hit = fill(rnd(EFFECTS[eff].hit), o.name);
  const lead = `<b>${esc(a.pname)}:</b> You ${esc(a.act)} ${esc(art(o.name))}. ${a.wing ? 'Somehow, ' + hit.replace(/^(The|Your|A|It|Everything|Nothing|Something) /, m => m.toLowerCase()) : hit}`;
  let ok = false, extra = '';
  if (o.role === 'goal') {
    if (ev.boss && S.used.has(eff) && S.need.includes(eff)) extra = ` ${cap(art(o.name))} is immune to that now. Try a different kind of power!`;
    else if (S.need.includes(eff)) {
      if (ev.boss) { ok = bossHit(eff); if (!ok) { extra = ` <b>Direct hit!</b> ${S.hp} to go.`; SFX.win(); } }
      else ok = true;
    } else extra = karma(o, eff) || ' ' + fill(rnd(NOPE_GOAL), o.name);
  } else {
    const tr = (o.L.tr || []).find(t => t.g.includes(gtype) && t.fx.includes(eff));
    if (tr) {
      applyVisual(S.goal, 'stop');
      if (ev.boss) { const d = bossHit('prop:' + o.k); if (d === null) extra = ' You already used that trick.'; else { ok = d; extra = ' ' + tr.s + (ok ? '' : ` <b>It hurts ${esc(art(S.goal.name))}!</b> ${S.hp} to go.`); if (!ok) SFX.win(); } }
      else { ok = true; extra = ' ' + tr.s; }
    } else extra = karma(o, eff) || ' ' + fill(rnd(NOPE_PROP), o.name);
  }
  if (S.pendingFail) return failKarma(lead);
  if (ok) win(lead + extra);
  else { say(lead + extra); if (!/Direct hit|hurts/.test(extra)) { SFX.nope(); S.time -= 1; } }
}
function finishGoal(type) {
  const g = S.goal, P = S.player;
  g.st.stopped = 0;
  if (['rescue', 'deliver'].includes(type)) { g.ty = GY; g.tx = P.x + 24; g.st.happy = 1; g.tdy = 0; }
  else if (type === 'extinguish') { g.alpha = 0.25; burst(g.x, g.y - 10, ['#9a9a9a', '#cfcfcf'], 24, { g: -50 }); }
  else if (type === 'steal') { g.tx = P.x + 8; g.ty = P.y - 10; g.fade = 1; }
  else if (type === 'escape') { P.flee = 1; }
  else if (['calm', 'cheer', 'fix', 'find', 'defuse'].includes(type)) { g.st.happy = 1; g.st.defused = 1; g.st.cloud = 0; g.st.ex = 0; }
  else if (type === 'clean') { g.fade = 1; }
  else { if (g.L.npc || FLIP[g.k]) g.rot = -1.4; g.st.dizzy = 1; }
}
function win(text) {
  S.done = true; SFX.win();
  const ev = S.ev, P = S.player;
  finishGoal(ev.g);
  P.pose = 'win';
  burst(W / 2, 30, ['#ffd23f', '#ff4d5e', '#3a86ff', '#7dff7a', '#ff6fd8'], 70, { sp: 240, g: 140, s: 2 });
  pop(ev.side === 'H' ? 'SAVED!' : 'MWAHAHA!', W / 2, 40, '#ffd23f');
  say(text + ' <b>' + esc(rnd(GOALS[ev.g].win)) + '</b>');
  if (ev.side === 'H') G.hero++; else G.villain++;
  G.done.add(ev.id);
  let levelUp = false;
  const beatBoss = !!ev.boss;
  if (!beatBoss && !G.endless) { G.lvActs++; if (G.level < 3 && G.lvActs >= NEED[G.level]) levelUp = true; if (G.level === 3 && G.lvActs >= NEED[3]) G.bossReady = true; }
  showStamp(ev.side === 'H' ? (ev.boss ? 'HERO OF THE CITY' : 'HEROIC!') : (ev.boss ? 'SUPREME VILLAIN' : 'VILLAINOUS!'), true, () => {
    if (beatBoss) { G.bossReady = false; G.won = ev.side; showEnd(); }
    else if (levelUp) { G.level++; G.lvActs = 0; G.reroll = 1; openRoll(`LEVEL ${G.level}! A new power awaits`); }
    else goHub();
  });
  updateTop();
}
function failKarma(lead) {
  const h = S.ev.side === 'H';
  S.done = true; G.fails++; G.disgraced = (G.disgraced || 0) + 1; SFX.lose();
  S.player.pose = 'sad';
  say(`${lead} <b>${esc(S.pendingFail)}</b>`);
  showStamp(h ? 'DISGRACED!' : 'TOO NICE!', false, () => goHub());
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
  setTimeout(() => { st.hidden = false; $('#st-go').onclick = () => { SFX.click(); st.hidden = true; next(); }; }, 900);
}
function update(dt, t) {
  if (!S || screen !== 'play') return;
  const P = S.player;
  if (!S.done && !S.lock) {
    S.time -= dt;
    if (S.ev.boss) { S.bossT -= dt; if (S.bossT <= 0) { S.bossT = 7; S.time -= 2; S.shake = 0.5; P.pose = 'sad'; P.hurt = 0.6; burst(P.x, P.y - 14, '#ff4fff', 22); pop('OOF!', P.x, P.y - 30, '#ff4fff'); SFX.oops(); say(`<b>${esc(cap(art(S.goal.name)))}</b> ${S.ev.side === 'H' ? 'fires a beam of mild inconvenience at you!' : 'hits you with a devastating motivational speech!'} (-2s)`); } }
    if (S.time <= 0) { S.time = 0; lose(); }
  }
  if (P.hurt > 0) { P.hurt -= dt; if (P.hurt <= 0 && P.pose === 'sad' && !S.done) P.pose = 'idle'; }
  const a = S.anim;
  if (a) {
    a.t += dt;
    if (a.moves) { const k = a.t < 0.35 ? a.t / 0.35 : a.t < 0.7 ? 1 : Math.max(0, 1 - (a.t - 0.7) / 0.3); P.ox = (a.tx - P.x) * k; P.oy = a.eff === 'fly' ? -18 * Math.sin(k * Math.PI / 2) : 0; P.alpha = a.eff === 'sneak' ? 1 - 0.7 * k : 1; if (Math.random() < 0.7) S.parts.push({ x: P.x + P.ox - 6, y: P.y - 4 - Math.random() * 20, vx: -90, vy: 0, g: 0, life: 0.25, col: a.eff === 'fly' ? '#ffffff' : a.eff === 'fast' ? '#ffe066' : '#8e8eb8', s: 1 }); }
    if (!a.hit && a.t >= 0.38) {
      a.hit = true; const b = box(a.o);
      const word = a.flv && POPF[a.flv] && !['burn', 'freeze', 'shock'].includes(a.eff) ? POPF[a.flv] : rnd(POP[a.eff] || ['?!']);
      pop(word, a.o.role === 'map' ? b.cx : b.cx, a.o.role === 'map' ? Math.max(14, b.cy) : b.top - 4, EFFECTS[a.eff].c);
      resolve(a);
    }
    if (a.t >= 1.0) { S.anim = null; S.lock = 0; P.ox = 0; P.oy = 0; P.alpha = 1; if (!S.done) P.pose = 'idle'; }
  }
  for (const f of S.fx) {
    f.t += dt;
    if (f.style === 'fireball' && f.t < 0.38) { const k = f.t / .38; S.parts.push({ x: lerp(f.x0, f.x1, k), y: lerp(f.y0, f.y1, k) - Math.sin(k * Math.PI) * 6, vx: (Math.random() - .5) * 20, vy: -20, g: -20, life: .35, col: rnd(['#ff7a1a', '#ffb21a', '#5a5a5a']), s: 1 }); }
    if (f.style === 'stream' && f.t > .38 && f.t < .6) S.parts.push({ x: f.x1, y: f.y1, vx: (Math.random() - .5) * 60, vy: -40, g: 200, life: .5, col: '#bfe6ff', s: 1 });
  }
  S.fx = S.fx.filter(f => f.t < 1.1);
  for (const k in S.glob) S.glob[k].e += dt;
  for (const o of S.objs) {
    o.dy += (o.tdy - o.dy) * Math.min(1, dt * 6);
    if (o.shake > 0) o.shake -= dt;
    if (o.st.ex > 0) o.st.ex -= dt * 0.3;
    if (o.ty != null) { o.y += (o.ty - o.y) * Math.min(1, dt * 4); }
    if (o.tx != null) o.x += (o.tx - o.x) * Math.min(1, dt * 4);
    if (o.fade) { o.alpha = Math.max(0, o.alpha - dt * 1.5); o.sc = Math.max(0.2, o.sc - dt * 0.8); }
    if (o.run) { o.dx += dt * 90; o.rot = 0; }
  }
  if (P.flee) { P.ox -= dt * 160; P.oy = Math.sin(t * 20) * 2; }
  if (S.shake > 0) S.shake -= dt;
  if (S.flash > 0) S.flash -= dt;
  for (const p of S.parts) {
    p.life -= dt;
    if (p.orbit) { p.a += dt * 6; const b = box(p.orbit); p.x = b.cx + Math.cos(p.a) * 14 - 2; p.y = b.top - 4 + Math.sin(p.a * 1.3) * 6; }
    else { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > GY + 2 && p.g > 0) { p.y = GY + 2; p.vy *= -0.3; p.vx *= .5; } }
  }
  S.parts = S.parts.filter(p => p.life > 0);
  const f = Math.max(0, S.time / S.max);
  $('#p-timer i').style.width = (f * 100) + '%';
  $('#p-timer').classList.toggle('low', f < 0.25);
  $('#p-time').textContent = Math.ceil(S.time) + 's';
}
function drawPlay(t) {
  if (!S || screen !== 'play') return;
  renderScene(ctx(), S, t);
}

// ---------------- end ----------------
function showEnd() {
  const heroWin = G.won === 'H';
  $('#e-title').textContent = heroWin ? 'The city is saved!' : 'The city is yours!';
  $('#e-sub').textContent = heroWin ? 'Doctor Calamity is in jail, and the city is naming a sandwich after you.' : 'Captain Wholesome is crying in a phone booth. You rule now.';
  const stats = [['Heroic acts', G.hero], ['Villainous acts', G.villain], ['Collateral damage', G.collateral], ['Gratuitous evil', G.evil], ['Failed jobs', G.fails], ['Moral failures', G.disgraced || 0], ['Final reputation', alignTitle()]];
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
  $('#h-cards').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { SFX.click(); startEvent(cards[+b.dataset.go], scenes[+b.dataset.go]); } };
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
