// Downtown Exorcist · js/game/rites.js
// The rites: what's left to do once the last thing in a fight is down, a different one for each kind of creature. Five to ten seconds each.
//   seal    daemons            a symbol burns in the air for a moment, then you draw it
//   bell    eidolons           a ring of light closes in, and you toll the bell as it meets the other one
//   pull    possessed people   you drag the eidolon out, and ease off when the person can't take any more
//   stakes  terans             no ceremony: its weak spots open, and you nail each one before it gets up
// The fight's already won: a rite never loses it, it only adds some XP (RITE_XP). Options, Rites: always, bosses only, off.
// rite(kind, options) does one and resolves with { k, grade, score }. allDown() (combat.js) calls it after a fight through riteAfter(); the lessons and
// Blanche's patients call it themselves.
//
// ---- adding pictures for it
//   the things used in a rite   put the file in assets/rites/ and its line in js/art.js: names.push(['rite_stake', 'assets/rites/stake.png']).
//                               RITE_ART says which keys there are. A key without a picture is drawn as plain light, as now
//   a weak daemon or teran      give it a line in D.ENEMIES with kind: 'daemon' or 'teran': it gets its rite after a fight like any other (rite: in its data
//                               picks another one, or null for none; seal: which of the SEALS is its own). The lesson with Mr. Grenkov's drawing is
//                               riteCourse() (story-ch1.js), and Blanche's patients are in patients.js
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

const RITES = {
  seal: { name: 'The seal', of: 'daemon', how: 'Remember the symbol. Then draw it.', tip: 'Drag to draw it, in any order. The fuse round the edge is how long you have.', keys: 'Drag with the mouse, or hold the arrow keys to steer.', col: '255,122,58', hot: '255,228,184' },
  bell: { name: 'The bell', of: 'eidolon', how: 'Toll it as the two rings meet.', tip: 'A ring of light closes in. Tap anywhere the moment it meets the other one.', keys: 'Click, or press Space.', col: '140,200,255', hot: '232,246,255' },
  pull: { name: 'The pull', of: 'possessed', how: 'Drag it out. Ease off when they strain.', tip: 'Take hold and drag, away from the body. When the line turns red, let go until it passes.', keys: 'Drag with the mouse, or hold Space.', col: '255,96,112', hot: '255,226,214' },
  stakes: { name: 'The stakes', of: 'teran', how: 'Hit every weak spot.', tip: 'It won\'t stay down for long. Hit each weak spot while it\'s open.', keys: 'Click them, or press the arrow key that points at each.', col: '255,176,72', hot: '255,240,206' },
};
const RITE_ART = { ring: 'rite_ring', bell: 'rite_bell', stake: 'rite_stake' }; // the seal's own ring; the bell, over the rings; a stake, point down
const RITE_XP = { clean: 0.2, good: 0.1, rough: 0, left: 0 }; // how much more XP the fight is worth
const RITE_SAY = { // what it says at the end: [clean, good, rough]
  seal: ['It holds.', 'Crooked, but it holds.', 'It holds. Barely.'], bell: ['It lets go.', 'It lets go, in the end.', 'It goes. Not gently.'],
  pull: ['Out, and gone.', 'It\'s out.', 'It\'s out. That hurt.'], stakes: ['It stays down.', 'It stays down.', 'It stays down, eventually.'],
};
const riteArt = (k) => { const im = A.img[RITE_ART[k]]; return im && im.width ? im : null; };
const riteTough = () => ({ story: 0, normal: 1, hard: 2 })[(S && S.diff) || 'normal'] ?? 1; // how forgiving they are, with the difficulty

// ---- which one, and when
function riteOf(id) {
  const e = D.ENEMIES[id]; if (!e || e.stitched) return null; if (e.rite !== undefined) return e.rite;
  const kind = D.kindOf(e); return kind === 'teran' ? 'stakes' : kind === 'daemon' ? 'seal' : kind !== 'eidolon' ? null : e.aura || e.human ? 'pull' : 'bell';
}
// the story teaches them one at a time (S.rites.know); anybody further along than the lesson has had it
const RITE_FROM = { bell: 'mission', pull: 'mission', seal: 'return', stakes: 'return' };
const riteKnown = (k) => !!FREE || !!S.rites.know[k] || S.ch > 1 || (S.ch === 1 && STEPS[1].indexOf(S.chStep) > STEPS[1].indexOf(RITE_FROM[k]));
let riteDone = null; // the last fight's rite, { k, grade, score }, or null if there wasn't one: what's said next goes by it
const riteWanted = (boss) => OPT.rites !== 'off' && (OPT.rites !== 'boss' || !!boss);
// the fight's over: who the rite is for (the boss, or else the last one to go down), or null
function riteAfter() {
  const o = B.opt.rite; if (o === false) return null;
  const down = B.foes.filter((f) => f.hp <= 0 && !f.fled), f = down.find((g) => g.boss) || B.lastDown || down[down.length - 1], k = f && !f.fled && riteOf(f.id);
  return k && riteWanted(f.boss || o) && (o || riteKnown(k)) ? f : null;
}
// ...and doing it. The story can put its lesson in front of it (opt.rite.lesson)
async function riteFight(f) {
  const o = B.opt.rite || {}, k = riteOf(f.id), me = B;
  if (o.lesson) { await o.lesson(); vnHide(); if (B !== me) return null; }
  const got = await rite(k, { foe: f, boss: !!f.boss, seal: D.ENEMIES[f.id].seal, ...o });
  if (B !== me) return null;
  riteDone = got; if (o.lesson) { S.rites.know[k] = 1; if (o.then) { await o.then(got); vnHide(); } }
  return B === me ? got : null;
}

// ---- the rite being done (null when there isn't one). Everything in it is measured in the screen's own pixels: x, y, w, h; u, how many there are to one of the stage's units
let RT = null;
const rtNow = () => performance.now();
function rite(k, opt = {}) {
  const R = RITES[k]; if (!R || RT || !S || OPT.rites === 'off') return Promise.resolve({ k, grade: 'left', score: 0 });
  return new Promise((res) => {
    const first = !!opt.lesson || !S.rites.n[k], by = opt.by || (matesUp().length ? AL(matesUp()[0]).name : ''), el = document.createElement('div'); el.className = `rite ${k}`;
    const touch = matchMedia('(pointer:coarse)').matches;
    el.innerHTML = `<canvas></canvas><div class="rt-head${first ? ' wait' : ''}"><b>${R.name}</b><span>${opt.how || R.how}</span></div>${first ? `<div class="rt-card"><b>${R.name}</b><p>${opt.tip || R.tip}</p>${touch ? '' : `<small>${R.keys}</small>`}<i>${touch ? 'Tap' : 'Click, or press Space,'} to begin</i></div>` : ''}<div class="rt-word"></div><button class="rt-skip">${opt.skip || (by && !opt.lesson ? `Leave it to ${esc(by)}` : 'Skip')}</button>`;
    document.body.append(el); document.body.classList.add('riting'); if (document.activeElement) document.activeElement.blur();
    const cv = el.querySelector('canvas');
    RT = { k, R, opt, el, cv, x: cv.getContext('2d'), t0: rtNow(), last: rtNow(), t: 0, phase: 'in', first, short: !opt.lesson && !opt.boss && S.rites.n[k] >= 3, tough: opt.easy ? 0 : riteTough(), bits: [], keys: new Set(), ptr: null, arrows: !touch, res };
    RT.K = RITE_DO[k](RT); rtFit(); RT.K.start();
    el.querySelector('.rt-skip').addEventListener('click', (e) => { e.stopPropagation(); if (RT && RT.phase !== 'out' && !stray(e, RT.t0)) rtLeave(); });
    const spot = (e) => ({ x: e.clientX, y: e.clientY });
    el.addEventListener('pointerdown', (e) => {
      if (!RT || e.target.closest('.rt-skip') || (RT.ptr && RT.ptr.id !== e.pointerId)) return; e.preventDefault(); RT.arrows = e.pointerType !== 'touch' && RT.arrows;
      if (RT.phase === 'wait') { if (rtNow() - RT.t0 > 420) rtBegin(); return; }
      try { el.setPointerCapture(e.pointerId); } catch (x) { /* gone already */ }
      RT.ptr = { id: e.pointerId, ...spot(e) }; if (RT.phase === 'play') RT.K.down(RT.ptr);
    });
    el.addEventListener('pointermove', (e) => { if (!RT || !RT.ptr || RT.ptr.id !== e.pointerId) return; const all = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (all.length ? all : [e]).forEach((q) => { Object.assign(RT.ptr, spot(q)); if (RT.phase === 'play' && RT.K.move) RT.K.move(RT.ptr); }); });
    const up = (e) => { if (!RT || !RT.ptr || RT.ptr.id !== e.pointerId) return; RT.ptr = null; if (RT.phase === 'play' && RT.K.up) RT.K.up(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', (e) => e.preventDefault());
    requestAnimationFrame(rtFrame);
  });
}
// the keys, before anything behind it hears them. Escape leaves it to somebody else
window.addEventListener('keydown', (e) => {
  if (!RT || e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return; if (document.querySelector('.popup')) return;
  if (e.target.closest && e.target.closest('.rt-skip') && ['Enter', ' '].includes(e.key)) return; if (e.key === 'Tab') return;
  e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return;
  if (e.key === 'Escape') { if (RT.phase !== 'out') rtLeave(); return; }
  const k = [' ', 'Enter', 'z', 'Z'].includes(e.key) ? 'go' : { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]; if (!k) return;
  if (RT.phase === 'wait') { if (rtNow() - RT.t0 > 420) rtBegin(); return; }
  RT.keys.add(k); if (RT.phase === 'play' && RT.K.key) RT.K.key(k);
}, true);
window.addEventListener('keyup', (e) => { if (RT) RT.keys.delete([' ', 'Enter', 'z', 'Z'].includes(e.key) ? 'go' : { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]); }, true);
window.addEventListener('blur', () => { if (RT) RT.keys.clear(); });
window.addEventListener('resize', () => { if (RT) rtFit(); });

// how big everything is, and where: the canvas covers the window, and lines up with the stage under it
function rtFit() {
  const r = RT.el.getBoundingClientRect(), s = stage.cv.getBoundingClientRect(), dpr = Math.min([1, 1.5, 2][airLevel()], window.devicePixelRatio || 1); // (coarser where effects are turned down)
  Object.assign(RT, { w: r.width, h: r.height, dpr, u: s.height / A.H, ox: s.left - r.left, oy: s.top - r.top });
  RT.cv.width = Math.round(r.width * dpr); RT.cv.height = Math.round(r.height * dpr);
  const f = RT.opt.foe, m = Math.min(RT.w, RT.h);
  if (f) { const q = foeAt(f), im = A.enemy(f.id, '_down') || A.enemy(f.id); if (im && im.width) { const s1 = scaleOf(im, foeSc(f)); q.w = im.width * s1; q.h = im.height * s1; } RT.at = { x: RT.ox + (q.x + OX) * RT.u, y: RT.oy + (q.foot - Math.min(q.h, 70) * 0.5) * RT.u, w: q.w * RT.u, h: q.h * RT.u, foot: RT.oy + q.foot * RT.u }; }
  else { const [ax, ay, as] = RT.opt.at || [0.5, 0.54, 0.42], s2 = m * as; RT.at = { x: RT.w * ax, y: RT.h * ay, w: s2, h: s2, foot: RT.h * ay + s2 / 2 }; }
  RT.m = m; if (RT.K && RT.K.fit) RT.K.fit();
}
function rtBegin() { if (!RT || RT.phase !== 'wait') return; const c = RT.el.querySelector('.rt-card'); if (c) c.classList.add('off'); RT.el.querySelector('.rt-head').classList.remove('wait'); sfx('blip'); RT.phase = 'play'; RT.t = 0; RT.keys.clear(); if (RT.K.play) RT.K.play(); }
// done: score from 0 to 1. The grade, the word for it, the last of the effects, and back
function rtEnd(score) {
  if (!RT || RT.phase === 'out') return;
  const g = score >= 0.8 ? 'clean' : score >= 0.45 ? 'good' : 'rough', i = ['clean', 'good', 'rough'].indexOf(g);
  Object.assign(RT, { phase: 'out', t: 0, score, grade: g });
  const say = (RT.opt.say || RITE_SAY[RT.k])[i], w = RT.el.querySelector('.rt-word'); w.className = `rt-word on ${g}`; w.innerHTML = `<b>${say}</b>${g === 'clean' ? '<small>Clean</small>' : ''}`;
  S.rites.n[RT.k] = (S.rites.n[RT.k] || 0) + 1; if (g === 'clean') { S.rites.clean[RT.k] = (S.rites.clean[RT.k] || 0) + 1; if (!FREE && Object.keys(RITES).every((k) => S.rites.clean[k] > 0)) ach('rites'); }
  RT.el.querySelector('.rt-skip').remove(); RT.K.end(g);
}
// left to somebody else: it's done, quickly, and there's nothing extra in it
function rtLeave() {
  Object.assign(RT, { phase: 'out', t: 0, score: 0, grade: 'left', quick: true }); const c = RT.el.querySelector('.rt-card'); if (c) c.remove();
  RT.el.querySelector('.rt-skip').remove(); RT.K.end('left');
}
function rtClose() {
  const { el, res, k, grade, score } = RT; RT = null; document.body.classList.remove('riting');
  el.classList.add('off'); setTimeout(() => el.remove(), 380); res({ k, grade, score });
}
function rtFrame(now) { // (should anything go wrong in one, it's over, and the game goes on)
  if (!RT) return;
  try { rtStep(now); } catch (e) { report(`the ${RT ? RT.k : 'rite'} broke: ${e.message}`); if (RT) { RT.grade = RT.grade || 'left'; RT.score = RT.score || 0; if (RT.opt.foe) rtFade(700); rtClose(); } }
}
function rtStep(now) { const d = Math.min(50, Math.max(0, now - RT.last)); RT.last = now; RT.t += d;
  const { x, K } = RT;
  if (RT.phase === 'in' && RT.t > (RT.first ? 250 : 650)) { RT.phase = RT.first ? 'wait' : 'play'; RT.t = 0; if (RT.phase === 'play' && K.play) K.play(); }
  if (RT.phase === 'play') K.tick(d);
  x.setTransform(RT.dpr, 0, 0, RT.dpr, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, RT.w, RT.h);
  x.save(); K.draw(x, now, d); x.restore(); rtBits(x, d);
  if (RT.phase === 'out' && RT.t > (RT.quick ? 700 : K.outMs || 1500)) return rtClose();
  requestAnimationFrame(rtFrame);
}

// ---- drawing with light
// a line of light: a wide faint one, a narrower one and a bright thread
function rtLine(x, pts, col, hot, w, a = 1) {
  if (pts.length < 2 || a <= 0.01) return; const p = new Path2D(); pts.forEach((q, i) => (i && !q.br ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y)));
  x.save(); x.lineCap = x.lineJoin = 'round'; x.globalCompositeOperation = 'lighter';
  [[w * 3.6, col, 0.14], [w * 1.9, col, 0.32], [w, col, 0.8], [w * 0.42, hot, 0.95]].forEach(([lw, c, al]) => { x.lineWidth = lw; x.strokeStyle = `rgba(${c},${al * a})`; x.stroke(p); });
  x.restore();
}
function rtRing(x, cx, cy, r, col, hot, w, a = 1, a0 = 0, a1 = 6.2832) {
  if (r <= 0.5 || a <= 0.01 || a1 <= a0) return; x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'butt';
  [[w * 3.4, col, 0.13], [w * 1.8, col, 0.3], [w, col, 0.75], [w * 0.4, hot, 0.9]].forEach(([lw, c, al]) => { x.lineWidth = lw; x.strokeStyle = `rgba(${c},${al * a})`; x.beginPath(); x.arc(cx, cy, r, a0, a1); x.stroke(); });
  x.restore();
}
// the dark round it: everything but the spot at (cx, cy) steps back
function rtVeil(x, cx, cy, r, a) {
  const g = x.createRadialGradient(cx, cy, r * 0.35, cx, cy, r * 1.6); g.addColorStop(0, `rgba(5,3,12,${a * 0.18})`); g.addColorStop(0.5, `rgba(5,3,12,${a * 0.72})`); g.addColorStop(1, `rgba(5,3,12,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, RT.w, RT.h);
}
// sparks, ash and motes: n of them out of (px, py). v: how fast, up: how much they rise, ms: how long they last
function rtBurst(px, py, n, col, { v = 120, up = 0, ms = 700, r = 5, spread = 0, kind = 'dot' } = {}) {
  const m = Math.round(n * [0.3, 0.6, 1][airLevel()]); if (!RT) return;
  for (let i = 0; i < m; i++) { const an = Math.random() * 6.28, q = v * (0.3 + Math.random() * 0.7); RT.bits.push({ x: px + (Math.random() - 0.5) * spread, y: py + (Math.random() - 0.5) * spread * 0.6, vx: Math.cos(an) * q, vy: Math.sin(an) * q - up, t: 0, ms: ms * (0.6 + Math.random() * 0.7), r: r * (0.6 + Math.random() * 0.8), col, kind }); }
  if (RT.bits.length > 220) RT.bits = RT.bits.slice(-220);
}
function rtBits(x, d) {
  if (!RT.bits.length) return; x.save(); RT.bits = RT.bits.filter((b) => (b.t += d) < b.ms);
  RT.bits.forEach((b) => { const k = b.t / b.ms, s = d / 1000; b.x += b.vx * s; b.y += b.vy * s; b.vx *= 0.97; b.vy *= 0.97; x.globalCompositeOperation = b.kind === 'dot' ? 'lighter' : 'source-over'; dab(x, b.kind, b.col, b.x, b.y, b.r * (b.kind === 'dot' ? 1 - 0.5 * k : 1 + k), (1 - k) * (b.kind === 'dot' ? 1 : 0.5)); });
  x.restore();
}
const rtIn = () => (RT.phase === 'in' ? clamp(RT.t / (RT.first ? 250 : 450), 0, 1) : RT.phase === 'out' ? 1 - ease01((RT.t - (RT.quick ? 100 : (RT.K.outMs || 1500) - 600)) / 600) : 1);
// somebody sitting in front of you (Blanche's patients): their face, behind the rite. shake: how much they're shaking
function rtFace(x, a, shake = 0) {
  const im = RT.opt.face && RT.opt.face(RT.phase === 'out' && RT.grade !== 'rough'); if (!im || !im.width) return null;
  const h = RT.m * 0.62, w = (h * im.width) / im.height, sh = CALM.matches ? 0 : shake * RT.m * 0.012, px = RT.at.x - w / 2 + Math.sin(rtNow() / 23) * sh, py = RT.h * 0.55 - h / 2 + Math.cos(rtNow() / 31) * sh, r = RT.m * 0.03;
  x.save(); x.globalAlpha = a; x.beginPath(); x.roundRect(px, py, w, h, r); x.save(); x.clip(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(im, px, py, w, h); x.restore();
  x.lineWidth = 2; x.strokeStyle = 'rgba(200,190,220,.55)'; x.stroke(); x.restore(); return { x: px, y: py, w, h };
}
// he's on the floor and it hurts: the fallen one jerks (the sprite's own shaking, stage.js)
const rtJerk = (ms) => { const f = RT.opt.foe; if (f && !CALM.matches) f.fx.shake = Math.max(f.fx.shake || 0, clock() + ms); };
const rtFade = (ms) => { const f = RT.opt.foe; if (f && !RT.opt.keep) f.fadeAt = clock() + ms; }; // ...and he's gone in so many ms

// ------------------------------------------------------------------ the seal
// Each symbol is one or two plain shapes, in a circle from -1 to 1 (y down): a triangle, a square, a circle with one of them in it (they touch, so it can all be
// drawn without lifting the hand). A shape is its corners, or a number: a circle that size. lv: 1 (one shape), 2 (two), 3 (two, and more corners)
const shapeOf = (n, r, turn = 0) => Array.from({ length: n + 1 }, (_, i) => { const an = ((i % n) / n + turn) * 6.28318; return [Math.sin(an) * r, -Math.cos(an) * r]; }); // n corners, the first at the top
const SEALS = {
  triangle: { lv: 1, shapes: [shapeOf(3, 0.8)] }, down: { lv: 1, shapes: [shapeOf(3, 0.8, 0.5)] }, square: { lv: 1, shapes: [shapeOf(4, 0.8, 0.125)] }, diamond: { lv: 1, shapes: [shapeOf(4, 0.8)] },
  circle_triangle: { lv: 2, shapes: [0.78, shapeOf(3, 0.78)] }, circle_down: { lv: 2, shapes: [0.78, shapeOf(3, 0.78, 0.5)] }, circle_square: { lv: 2, shapes: [0.78, shapeOf(4, 0.78, 0.125)] }, circle_diamond: { lv: 2, shapes: [0.78, shapeOf(4, 0.78)] },
  square_circle: { lv: 3, shapes: [shapeOf(4, 0.84, 0.125), 0.84 * Math.SQRT1_2] }, square_diamond: { lv: 3, shapes: [shapeOf(4, 0.88, 0.125), shapeOf(4, 0.88 * Math.SQRT1_2)] }, diamond_square: { lv: 3, shapes: [shapeOf(4, 0.86), shapeOf(4, 0.43 * Math.SQRT2, 0.125)] },
};
const sealCorners = (s) => s.shapes.flatMap((q) => (typeof q === 'number' ? [] : q.slice(0, -1)));
// the symbol as a string of points close together (br: where a new shape starts)
function sealLine(s) {
  const out = [], step = 0.045;
  s.shapes.forEach((q) => {
    const P = typeof q === 'number' ? shapeOf(48, q) : q; let br = true;
    for (let i = 0; i < P.length - 1; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step)); for (let j = 0; j < n; j++) { out.push({ x: x0 + ((x1 - x0) * j) / n, y: y0 + ((y1 - y0) * j) / n, br }); br = false; } }
    const e = P[P.length - 1]; out.push({ x: e[0], y: e[1], br: false });
  });
  return out;
}
let lastSeal = '';
function sealFor(opt, short) {
  if (opt.seal && SEALS[opt.seal]) return SEALS[opt.seal];
  const lv = opt.lesson || short ? [1] : opt.boss ? [2, 3] : [1, 2], ids = Object.keys(SEALS).filter((k) => lv.includes(SEALS[k].lv) && k !== lastSeal); lastSeal = pick(ids); return SEALS[lastSeal];
}
function sealRite(rt) {
  const seal = sealFor(rt.opt, rt.short), line = sealLine(seal), corners = sealCorners(seal), { col, hot } = rt.R, len = line.length, tol = [0.22, 0.175, 0.145][rt.tough];
  const see = [1700, 1250, 950][rt.tough] + 260 * seal.lv, trace = 800, limit = (4800 + len * 40) * [1.5, 1, 0.85][rt.tough]; // how long it's there to see (the first of it drawing itself), and how long he has
  const K = { outMs: 1650, line, seal, tol, got: new Uint8Array(len), ink: [], since: -1, pen: null, on: 0, off: 0, hint: -1, lit: corners.map(() => 0) };
  // the mark's nearest point on the line: that's what lights it
  const near = (px, py) => { let b = 0, bd = 9; for (let i = 0; i < len; i++) { const q = Math.hypot(line[i].x - px, line[i].y - py); if (q < bd) { bd = q; b = i; } } return [b, bd]; };
  const spots = corners.map(([a, b]) => near(a, b)[0]);
  K.fit = () => { K.r = RT.m * 0.35; K.cx = clamp(RT.at.x, K.r * 1.3, RT.w - K.r * 1.3 - (RT.h < 540 ? 110 : 0)); K.cy = RT.h * 0.53; };
  K.start = () => {}; const to = (q) => ({ x: K.cx + q.x * K.r, y: K.cy + q.y * K.r }), of = (p) => ({ x: (p.x - K.cx) / K.r, y: (p.y - K.cy) / K.r });
  K.aim = (i) => to(line[i]); K.done = () => K.got.reduce((n, v) => n + v, 0) / len;
  const shown = () => K.since < 0 && RT.t < see;
  const ready = () => { if (K.since < 0) K.since = RT.t; }; // the symbol goes out, and the fuse is lit
  function dot(q, br) { // one more point of his line
    const l = K.ink[K.ink.length - 1], n = br || !l ? 1 : Math.max(1, Math.ceil(Math.hypot(q.x - l.x, q.y - l.y) / 0.035));
    for (let j = 1; j <= n; j++) {
      const p = n === 1 ? q : { x: l.x + ((q.x - l.x) * j) / n, y: l.y + ((q.y - l.y) * j) / n }, bd = near(p.x, p.y)[1], ok = bd < tol;
      K.ink.push({ x: p.x, y: p.y, ok, br: br && j === 1, t: rtNow() }); K[ok ? 'on' : 'off']++;
      for (let i = 0; i < len; i++) if (!K.got[i] && Math.hypot(line[i].x - p.x, line[i].y - p.y) < tol) K.got[i] = 1;
    }
    spots.forEach((i, m) => { if (!K.lit[m] && K.got[i]) { K.lit[m] = rtNow(); sfx('ember'); const s = to(line[i]); rtBurst(s.x, s.y, 8, col, { v: 90, r: 4, ms: 500 }); } });
    if (K.done() > 0.955) finish();
  }
  const finish = () => { const c = K.done(), sure = K.on / Math.max(1, K.on + K.off); rtEnd(c < 0.35 ? c : clamp(c * 1.04, 0, 1) * clamp(sure * 1.18, 0, 1)); };
  K.down = (p) => { if (RT.t < trace && shown()) return; ready(); const q = of(p); K.pen = q; dot(q, true); };
  K.move = (p) => { if (!RT.ptr || !K.pen || K.since < 0) return; const q = of(p); if (Math.hypot(q.x - K.pen.x, q.y - K.pen.y) < 0.012) return; K.pen = q; dot(q, false); };
  K.up = () => { K.pen = null; if (K.done() > 0.86) finish(); };
  K.tick = (d) => {
    if (K.since < 0) { if (RT.t > see) ready(); else if (!RT.keys.size || RT.t < trace) return; else ready(); }
    const left = 1 - (RT.t - K.since) / limit; K.left = left; if (left <= 0) return finish();
    if (K.hint < 0 && RT.t - K.since > limit * 0.45 && K.done() < 0.4) K.hint = RT.t; // stuck: it glimmers once more
    // the arrow keys steer the pen, and it leans towards the line
    const kx = RT.keys.has('right') - RT.keys.has('left'), ky = RT.keys.has('down') - RT.keys.has('up'); if (!kx && !ky) { K.kd = 0; return; }
    if (!K.kp) K.kp = { ...line[0] }; const v = (1.25 * d) / 1000 / Math.hypot(kx, ky); K.kp.x = clamp(K.kp.x + kx * v, -1, 1); K.kp.y = clamp(K.kp.y + ky * v, -1, 1);
    const [i, q] = near(K.kp.x, K.kp.y); if (q < tol * 1.3) { K.kp.x += (line[i].x - K.kp.x) * 0.16; K.kp.y += (line[i].y - K.kp.y) * 0.16; } dot({ ...K.kp }, !K.kd); K.kd = 1;
  };
  K.end = (g) => {
    K.g = g; if (g === 'left') { rtFade(900); return sfx('holy'); }
    sfx(g === 'rough' ? 'ember' : 'holy');
    line.forEach((q, i) => { if (i % 6 === 0) { const s = to(q); rtBurst(s.x, s.y, 2, col, { v: 60, up: 40, r: 4 }); } });
  };
  const lands = () => { const r = K.g === 'rough'; K.landed = true; sfx('boom'); quake(r ? 300 : 620, r ? 5 : 11); rtBurst(RT.at.x, RT.at.y, r ? 24 : 60, col, { v: 330, up: 60, ms: 900, r: 7 }); rtFade(700); };
  K.draw = (x, now) => {
    if (RT.phase === 'out' && !RT.quick && !K.landed && RT.t > 760) lands();
    const a = rtIn(), out = RT.phase === 'out', oa = out ? ease01((RT.t - 480) / 330) : 0; rtVeil(x, K.cx, K.cy, K.r * 1.7, 0.8 * a); rtFace(x, a * 0.55);
    x.save(); // when it's drawn it closes on what it's for
    if (out && !RT.quick) { x.translate(lerp(0, RT.at.x - K.cx, oa), lerp(0, RT.at.y - K.cy, oa)); const s = 1 - 0.86 * oa; x.translate(K.cx, K.cy); x.scale(s, s); if (!CALM.matches) x.rotate(oa * 0.9); x.translate(-K.cx, -K.cy); }
    const al = a * (out ? 1 - ease01((RT.t - 760) / 180) : 1), w = Math.max(2.2, K.r * 0.022), flick = 0.86 + 0.14 * wob(now / 90), im = riteArt('ring'), lit = K.since >= 0 ? clamp(K.left ?? 1, 0, 1) : 1;
    x.globalAlpha = 1; dab(x, 'puff', '120,24,10', K.cx, K.cy, K.r * 1.7, 0.42 * al * flick); x.globalAlpha = 1;
    if (im) { x.globalAlpha = al * 0.9; const s = K.r * 2.6; x.drawImage(im, K.cx - s / 2, K.cy - s / 2, s, s); x.globalAlpha = 1; }
    else { rtRing(x, K.cx, K.cy, K.r * 1.02, col, hot, w * 0.5, 0.5 * al); // the letters round the edge: nobody can read them
      x.save(); x.translate(K.cx, K.cy); if (!CALM.matches) x.rotate(now / 60000); x.strokeStyle = `rgba(${col},${0.62 * al * flick})`; x.lineWidth = Math.max(1.1, w * 0.5); x.lineCap = 'round'; x.beginPath();
      for (let i = 0; i < 36; i++) { x.save(); x.rotate((i / 36) * 6.2832); const q = K.r * 0.042, y0 = -K.r * 1.115; if (hsh(i) > 0.14) { const n = 2 + Math.floor(hsh(i + 40) * 2); for (let j = 0; j < n; j++) { x.moveTo((hsh(i * 7 + j) - 0.5) * 2 * q, y0 + (hsh(i * 5 + j) - 0.5) * 2 * q); x.lineTo((hsh(i * 3 + j + 9) - 0.5) * 2 * q, y0 + (hsh(i * 11 + j) - 0.5) * 2 * q); } } x.restore(); }
      x.stroke(); x.restore(); }
    rtRing(x, K.cx, K.cy, K.r * 1.21, col, hot, w * 0.45, 0.22 * al); // the fuse: what's left of it burns
    if (!out) { const e = -Math.PI / 2 + 6.2832 * lit; rtRing(x, K.cx, K.cy, K.r * 1.21, col, hot, w * 0.95, al * (K.since >= 0 ? 1 : 0.5), -Math.PI / 2, e); if (K.since >= 0) { x.globalCompositeOperation = 'lighter'; dab(x, 'dot', col, K.cx + Math.cos(e) * K.r * 1.21, K.cy + Math.sin(e) * K.r * 1.21, w * (4.6 + 1.6 * wob(now / 60)), al); x.globalCompositeOperation = 'source-over'; } }
    // the symbol itself: it draws itself, burns, and goes out
    let sa = 0, upto = len; if (RT.phase === 'in' || RT.phase === 'wait') sa = 0; else if (K.since < 0) { sa = 1; upto = Math.max(1, Math.ceil(len * clamp(RT.t / trace, 0, 1))); } else if (!out) sa = Math.max(1 - (RT.t - K.since) / 420, 0);
    const P = line.map((q) => ({ ...to(q), br: q.br })), faint = [0.26, 0.1, 0][rt.tough] + (K.hint >= 0 ? 0.55 * Math.sin(clamp((RT.t - K.hint) / 1300, 0, 1) * Math.PI) : 0);
    if (sa > 0) { rtLine(x, P.slice(0, upto), col, hot, w * 1.5, sa * al * flick); if (upto < len) { x.globalCompositeOperation = 'lighter'; dab(x, 'dot', hot, P[upto - 1].x, P[upto - 1].y, w * 7, al); x.globalCompositeOperation = 'source-over'; } }
    if (K.since >= 0 && !out) { rtLine(x, P, col, col, w * 0.9, (rt.opt.lesson ? Math.max(0.18, faint) : faint) * al); if (rt.tough < 2) corners.forEach(([px, py]) => { const s = to({ x: px, y: py }); x.globalCompositeOperation = 'lighter'; dab(x, 'dot', col, s.x, s.y, w * 2.6, 0.6 * al); x.globalCompositeOperation = 'source-over'; }); }
    // his line: what's on it burns, what isn't goes to ash
    if (K.ink.length) {
      if (out && K.g !== 'left') rtLine(x, P, col, hot, w * (1.7 + 0.8 * Math.sin(clamp(RT.t / 420, 0, 1) * Math.PI)), al * (K.g === 'rough' ? 0.6 + 0.4 * wob(now / 40) : 1));
      else { const good = []; let br = true; K.ink.forEach((p) => { if (p.ok) { const s = to(p); s.br = br || p.br; good.push(s); br = false; } else br = true; }); rtLine(x, good, col, hot, w * 1.5, al * flick);
        x.save(); x.strokeStyle = 'rgb(150,140,140)'; x.lineWidth = w * 1.2; x.lineCap = 'round'; for (let i = 1; i < K.ink.length; i++) { const p = K.ink[i], q = K.ink[i - 1]; if (p.ok || p.br) continue; const k = 1 - (now - p.t) / 900; if (k <= 0) continue; const s = to(p), z = to(q), dy = (1 - k) * 10; x.globalAlpha = 0.6 * k * al; x.beginPath(); x.moveTo(z.x, z.y + dy); x.lineTo(s.x, s.y + dy); x.stroke(); } x.restore(); }
    } else if (out && K.g === 'left') rtLine(x, P, col, hot, w * 1.6, al);
    corners.forEach(([cx, cy], i) => { const on = out ? 1 : K.lit[i] ? 1 : sa && (RT.t / trace) * len > spots[i] ? sa : 0; if (on > 0) { const s = to({ x: cx, y: cy }); x.globalCompositeOperation = 'lighter'; dab(x, 'dot', hot, s.x, s.y, w * 4, on * al * flick); x.globalCompositeOperation = 'source-over'; } }); // its corners burn brighter
    if (K.pen || (K.kp && RT.keys.size)) { const s = to(K.kp && !K.pen ? K.kp : K.pen); x.globalCompositeOperation = 'lighter'; dab(x, 'dot', hot, s.x, s.y, w * 6, al); x.globalCompositeOperation = 'source-over'; if (Math.random() < 0.5) rtBurst(s.x, s.y, 1, col, { v: 60, up: -30, r: 3.4, ms: 480 }); }
    else if (K.kp === undefined && RT.arrows && K.since >= 0 && !K.ink.length) { const s = to(line[0]); x.globalCompositeOperation = 'lighter'; dab(x, 'dot', hot, s.x, s.y, w * (5 + 2 * Math.sin(now / 200)), 0.8 * al); x.globalCompositeOperation = 'source-over'; }
    x.restore();
  };
  return K;
}

// ------------------------------------------------------------------ the bell
function bellRite(rt) {
  const { col, hot } = rt.R, n = rt.opt.tolls || (rt.opt.boss ? 4 : rt.short ? 2 : 3), win = [[130, 270], [92, 200], [66, 150]][rt.tough]; // how close to the moment counts as right on it, and as near enough (ms)
  const K = { outMs: 2100, n, i: -1, from: 0, ms: 0, hits: [], rise: 0, lift: 0, wait: 0, rings: [] };
  K.fit = () => { K.r = Math.max(34, RT.m * 0.098); K.cx = clamp(RT.at.x, K.r * 4, RT.w - K.r * 4); K.cy = clamp(RT.at.y - RT.m * 0.04, RT.h * 0.36, RT.h * 0.6); }; K.start = () => {};
  const next = () => { K.i++; K.ms = Math.max(1050, 1750 - 210 * K.i) * [1.15, 1, 0.88][rt.tough]; K.from = RT.t + (K.i ? 330 : 420); K.open = true; };
  K.play = () => next(); K.toMeet = () => (K.open ? K.from + K.ms - RT.t : null); // ms until the rings meet (the tests go by it)
  const score = () => K.hits.reduce((t, h) => t + h, 0) / n;
  function toll(v) { // v: 1 right on it, 0.7 near enough, 0 missed
    K.open = false; K.hits.push(v); K.wait = 520;
    if (v) { sfx('toll'); if (v === 1) sfx('mirror'); K.rings.push({ t: 0, v }); K.lift += 1 / n; rtBurst(K.cx, K.cy, v === 1 ? 34 : 18, col, { v: 150, up: 40, ms: 900, r: 5 }); buzz('up'); } else { sfx('miss'); rtJerk(300); K.dim = 420; }
  }
  const tap = () => { if (!K.open) return; const off = RT.t - (K.from + K.ms); if (off < -K.ms * 0.62) return; const q = Math.abs(off); toll(q <= win[0] ? 1 : q <= win[1] ? 0.7 : 0); };
  K.down = tap; K.key = tap;
  K.tick = (d) => {
    K.dim = Math.max(0, (K.dim || 0) - d); K.rise += (K.lift - K.rise) * Math.min(1, d / 260);
    if (K.open) { if (RT.t > K.from + K.ms + win[1]) toll(0); return; }
    if ((K.wait -= d) <= 0) { if (K.i + 1 >= n) rtEnd(score()); else next(); }
  };
  K.end = (g) => { K.lift = 1; rtFade(g === 'left' ? 700 : 1300); if (g === 'left') return sfx('toll'); sfx(g === 'rough' ? 'whisper' : 'heal'); if (g === 'clean') sfx('holy'); };
  K.draw = (x, now, d) => {
    const a = rtIn(), out = RT.phase === 'out'; if (out) K.rise += (1 - K.rise) * Math.min(1, d / 260); rtVeil(x, K.cx, K.cy, K.r * 4.6, 0.72 * a);
    const f = rt.opt.foe, face = rtFace(x, a), im = f && A.enemy(f.id), go = out ? ease01(RT.t / 1500) : 0, w = Math.max(2, K.r * 0.07);
    // what's left of it gets up out of the body, pale, and a little lighter with every toll, until there's nothing holding it
    if (im && im.width && !f.gentleDown) { const h = foeAt(f).h * RT.u, iw = (h * im.width) / im.height, up = (K.rise * 0.12 + go * 0.5) * RT.m, dim = 1 - 0.6 * Math.min(1, (K.dim || 0) / 420), al = a * dim * (0.16 + 0.4 * K.rise) * (1 - go);
      x.save(); x.imageSmoothingEnabled = true; x.translate(RT.at.x + (CALM.matches ? 0 : Math.sin(now / 900) * 4), RT.at.foot - up); x.globalAlpha = al; x.drawImage(im, -iw / 2, -h, iw, h); x.globalCompositeOperation = 'lighter'; x.globalAlpha = al * 0.7; x.drawImage(im, -iw / 2, -h, iw, h); x.restore();
      if (out && Math.random() < 0.7) rtBurst(RT.at.x, RT.at.foot - h * 0.5 - up, 2, col, { v: 40, up: 90, ms: 1100, r: 4.5, spread: h * 0.7 }); }
    else if (face && out && Math.random() < 0.6) rtBurst(face.x + face.w / 2, face.y, 2, col, { v: 40, up: 90, ms: 1100, r: 4.5, spread: face.w });
    const al = a * (out ? 1 - ease01(RT.t / 500) : 1), bell = riteArt('bell');
    x.globalCompositeOperation = 'lighter'; dab(x, 'puff', col, K.cx, K.cy, K.r * 2.6, 0.2 * al); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    if (bell) { const s = K.r * 1.7, sw = K.rings.length ? Math.sin(now / 130) * 0.3 * Math.max(0, 1 - K.rings[K.rings.length - 1].t / 900) : 0; x.save(); x.translate(K.cx, K.cy - s * 0.5); x.rotate(sw); x.globalAlpha = al; x.imageSmoothingEnabled = true; x.drawImage(bell, -s / 2, 0, s, (s * bell.height) / bell.width); x.restore(); }
    rtRing(x, K.cx, K.cy, K.r, col, hot, w, al * 0.85);
    for (let i = 0; i < n; i++) { const px = K.cx + (i - (n - 1) / 2) * K.r * 0.42, h = K.hits[i], py = K.cy; x.globalAlpha = al * (h ? 1 : 0.55); x.beginPath(); x.arc(px, py, K.r * (h ? 0.12 : 0.09), 0, 6.3); x.fillStyle = h ? `rgb(${hot})` : h === 0 ? '#70404a' : `rgba(${col},.45)`; x.fill(); } x.globalAlpha = 1; // one dot for every toll
    if (K.open && !out && RT.phase === 'play' && RT.t > K.from) { const p = (RT.t - K.from) / K.ms, r = p < 1 ? lerp(K.r * 4.1, K.r, p) : K.r * Math.max(0.5, 1 - (p - 1) * 2.2), near = Math.abs(p - 1) * K.ms < win[1]; rtRing(x, K.cx, K.cy, r, near ? hot : col, hot, w * (near ? 1.35 : 0.9), al * (clamp(p * 5, 0, 1) * (p > 1 ? 1 - (p - 1) * 3 : 1))); }
    K.rings = K.rings.filter((q) => (q.t += d) < 1100); K.rings.forEach((q) => { const k = q.t / 1100, e = 1 - (1 - k) ** 3; [1, 0.72].slice(0, q.v === 1 ? 2 : 1).forEach((m) => rtRing(x, K.cx, K.cy, K.r * (1 + 5.5 * e * m), col, hot, w * (1 - k), a * (1 - k) * 0.8)); });
  };
  return K;
}

// ------------------------------------------------------------------ the pull
// tug: how hard he's pulling (0 to 1); gone: how far out it is; hurt: what it has cost them. Every so often they seize up (fit): that's when to ease off
function pullRite(rt) {
  const { hot } = rt.R, easy = !!rt.opt.easy, full = (rt.short ? 2200 : 3300) * (easy ? 0.9 : 1), fitMs = [700, 900, 1080][rt.tough], tell = [620, 460, 360][rt.tough];
  const K = { outMs: 2000, tug: 0, gone: 0, hurt: 0, sore: 0, fit: 0, next: 1150, dir: { x: -0.45, y: -0.9 }, from: null, beat: 0, idle: 0 };
  K.start = () => { if (rt.opt.foe) sfx('whisper'); };
  const base = () => (rt.opt.face ? { x: RT.at.x + RT.m * 0.02, y: RT.h * 0.55 - RT.m * 0.1 } : { x: RT.at.x, y: RT.at.y }), reach = () => RT.m * 0.2;
  const ghost = () => { const b = base(), k = K.gone * RT.m * 0.34 + K.tug * RT.m * 0.035; return { x: b.x + K.dir.x * k, y: b.y + K.dir.y * k - RT.m * 0.05 }; };
  K.aim = () => ghost(); K.straining = () => K.fit > 0 || K.next < tell; // (the tests pull like somebody careful would)
  K.down = (p) => { K.from = { x: p.x, y: p.y }; K.idle = 0; };
  K.up = () => { K.from = null; };
  K.tick = (d) => {
    let want = 0; const p = RT.ptr;
    if (p && K.from) { const dx = p.x - K.from.x, dy = p.y - K.from.y, q = Math.hypot(dx, dy); want = clamp(q / reach(), 0, 1); if (q > 12) { const m = Math.min(1, d / 160); K.dir.x += (dx / q - K.dir.x) * m; K.dir.y += (Math.min(dy / q, 0.25) - K.dir.y) * m; } } // (never down through the floor)
    if (RT.keys.size) want = 0.92;
    K.tug += (want - K.tug) * Math.min(1, d / (want > K.tug ? 170 : 70)); K.idle = K.tug > 0.1 ? 0 : K.idle + d;
    // the person: every second and a half or so, they seize up
    if (K.fit > 0) { K.fit -= d; if (K.fit <= 0) K.next = 1400 + Math.random() * 850; }
    else { if (K.tug > 0.15 || K.next < tell) K.next -= d; if (K.next <= 0 && K.gone < 0.93) { K.fit = fitMs; sfx('strain'); rtJerk(fitMs); if (navigator.vibrate) buzz('hit'); } }
    const bad = K.fit > 0 && K.tug > 0.32, cost = bad ? ((K.tug * d) / 1000) * [0.5, 0.75, 0.95][rt.tough] * (easy ? 0.4 : 1) : 0;
    K.hurt += cost; K.sore = clamp(K.sore + cost * 1.5 - (bad ? 0 : (d / 1000) * 0.3), 0, 1); if (bad) rtJerk(120);
    K.gone = clamp(K.gone + ((K.tug > 0.12 ? K.tug * (K.fit > 0 ? 0.35 : 1) : -0.12) * d) / full, 0, 1);
    if ((K.beat -= d) <= 0) { K.beat = K.fit > 0 || K.next < tell ? 420 : 950; if (OPT.sound && K.tug > 0.1) sfx('beat'); }
    if (K.gone >= 1) rtEnd(clamp(1 - K.hurt * 0.95, easy ? 0.5 : 0, 1)); else if (RT.t > (easy ? 26000 : 20000)) rtEnd(clamp(K.gone - K.hurt, easy ? 0.5 : 0.1, 0.7)); // (he can't hold on for ever: somebody gives him a hand)
  };
  K.end = (g) => { K.g0 = ghost(); K.tug = 0; sfx(g === 'left' ? 'swish' : 'crit'); rtFade(4200); quake(420, 8); rtBurst(K.g0.x, K.g0.y, 30, '255,90,110', { v: 260, up: 40, r: 6 }); const f = rt.opt.foe; if (f) { f.fx.shake = 0; if (f.loose) { f.loose = false; tearLoose(f); } } else sfx('aura'); };
  K.draw = (x, now) => {
    const a = rtIn(), b = base(), out = RT.phase === 'out', g = out ? K.g0 : ghost(), s = RT.m * 0.4; rtVeil(x, b.x, b.y - RT.m * 0.08, RT.m * 0.72, 0.72 * a);
    const red = clamp((K.next < tell && K.fit <= 0 ? 0.7 + 0.25 * Math.sin(now / 45) : 0) + (K.fit > 0 ? 1 : 0), 0, 1), face = rtFace(x, a, out ? 0 : Math.max(K.fit > 0 ? 1 : 0, K.tug * 0.25)), hx = face ? face.x + face.w / 2 : b.x;
    if (!out) { // what it's still holding on by: threads, from the thing to the person
      for (let i = 0; i < 5; i++) { const p0 = { x: hx + (i - 2) * RT.m * 0.045, y: (face ? face.y + face.h * 0.55 : b.y) + Math.abs(i - 2) * 3 }, p1 = { x: g.x + (i - 2) * RT.m * 0.022, y: g.y + s * 0.18 }, mid = { x: (p0.x + p1.x) / 2 + Math.sin(now / 260 + i * 1.7) * RT.m * 0.02 * (1 - K.tug), y: (p0.y + p1.y) / 2 }, pts = []; for (let j = 0; j <= 10; j++) { const t = j / 10, q = 1 - t; pts.push({ x: q * q * p0.x + 2 * q * t * mid.x + t * t * p1.x, y: q * q * p0.y + 2 * q * t * mid.y + t * t * p1.y }); } rtLine(x, pts, red > 0.5 ? '255,40,50' : '190,60,90', '255,190,190', RT.m * 0.004 * (1 + K.tug), a * (0.35 + 0.5 * K.gone) * (0.8 + 0.2 * Math.sin(now / 90 + i))); }
      const m = A.img.fx_ghost; if (m && m.width) { x.save(); x.imageSmoothingEnabled = true; drawGhost(x, g.x, g.y, s * (0.72 + 0.28 * K.gone), now, a * (0.75 + 0.25 * K.gone)); x.restore(); }
      else drawMiasma(x, g.x, g.y, s * 0.7, s * 0.8, now, a, 10);
    } else if (!rt.opt.foe || rt.opt.face) { const k = ease01(RT.t / 1700); x.save(); x.imageSmoothingEnabled = true; drawGhost(x, g.x + K.dir.x * k * 40, g.y - k * RT.m * 0.7, s * (1 + k * 0.5), now, a * (1 - k)); x.restore(); } // (after a fight, the stage has its own: tearLoose())
    if (out) return;
    // his hand, and how hard he's pulling: gold while it's all right, red when it isn't
    const p = RT.ptr && K.from ? RT.ptr : null, hand = p ? p : RT.keys.size ? { x: g.x + K.dir.x * RT.m * 0.2, y: g.y + K.dir.y * RT.m * 0.2 } : null, tone = red > 0.5 ? '255,48,48' : '255,206,120';
    if (hand) { const pts = []; for (let j = 0; j <= 14; j++) { const t = j / 14, sag = Math.sin(t * Math.PI) * (1 - K.tug) * RT.m * 0.05; pts.push({ x: lerp(g.x, hand.x, t), y: lerp(g.y, hand.y, t) + sag + (K.tug > 0.6 && !CALM.matches ? Math.sin(now / 16 + j) * 1.6 : 0) }); } rtLine(x, pts, tone, hot, RT.m * 0.009, a); x.globalCompositeOperation = 'lighter'; dab(x, 'dot', tone, hand.x, hand.y, RT.m * 0.05, a); x.globalCompositeOperation = 'source-over'; }
    else if (RT.phase !== 'in' && !RT.keys.size) { const k = (now / 1300) % 1, q = ease01(k); x.globalCompositeOperation = 'lighter'; dab(x, 'dot', '255,206,120', g.x + K.dir.x * q * RT.m * 0.2, g.y + K.dir.y * q * RT.m * 0.2, RT.m * 0.045, a * Math.sin(k * Math.PI)); x.globalCompositeOperation = 'source-over'; } // which way
    // how much more they can take: an arc under them that fills up red
    const gr = RT.m * (face ? 0.36 : 0.19), cy = face ? RT.h * 0.55 : b.y, a0 = Math.PI * 0.2, a1 = Math.PI * 0.8; rtRing(x, hx, cy, gr, '120,130,160', '190,200,220', RT.m * 0.008, a * 0.35, a0, a1); if (K.sore > 0.01) rtRing(x, hx, cy, gr, '255,40,48', '255,190,180', RT.m * 0.014, a, a1 - (a1 - a0) * K.sore, a1);
    if (red > 0.3) { x.save(); x.globalAlpha = a * red; x.font = `600 ${Math.round(clamp(RT.m * 0.05, 17, 34))}px Marcellus, Georgia, serif`; x.textAlign = 'center'; x.fillStyle = '#ffb0a6'; x.shadowColor = '#000'; x.shadowBlur = 8; x.fillText('Ease off', hx, Math.min(RT.h - 14, cy + gr + RT.m * 0.055)); x.restore(); }
  };
  return K;
}

// ------------------------------------------------------------------ the stakes
const RT_WAYS = { left: [-1, 0.05], up: [-0.05, -1], right: [1, 0.05], down: [0.05, 0.9] };
function stakesRite(rt) {
  const { col, hot } = rt.R, n = rt.opt.boss ? 7 : rt.short ? 4 : 5, life = [1750, 1300, 1060][rt.tough]; // (round somebody's face, never on it)
  const K = { outMs: 1700, n, made: 0, gap: 500, spots: [], nails: [], hits: 0, last: '', kick: 0 };
  K.start = () => {}; K.fit = () => { const face = !!rt.opt.face, m = RT.m; K.R = m * 0.075; K.cx = RT.at.x; K.cy = face ? RT.h * 0.55 : RT.at.foot - RT.at.h * 0.42; K.rx = face ? m * 0.36 : clamp(RT.at.w * 0.28, m * 0.11, m * 0.3); K.ry = face ? m * 0.32 : clamp(RT.at.h * 0.28, m * 0.08, m * 0.24); [...K.spots, ...K.nails].forEach((s) => place(s)); };
  const place = (s) => { const [wx, wy] = RT_WAYS[s.way], side = Math.abs(wx) > 0.5, out = rt.opt.face ? 0.05 : 0.2; s.x = clamp(K.cx + (wx + s.jx * (side ? out : 0.55)) * K.rx, K.R * 1.6, RT.w - K.R * 1.6); s.y = clamp(K.cy + (wy + s.jy * (side ? 0.55 : out)) * K.ry, K.R * 2.6, RT.h - K.R * 1.5); };
  const open = () => { const free = Object.keys(RT_WAYS).filter((w) => w !== K.last && !K.spots.some((s) => s.way === w)); const s = { way: pick(free), jx: Math.random() * 2 - 1, jy: Math.random() * 2 - 1, t: 0, ms: life * (1 - 0.035 * K.made) }; K.last = s.way; K.made++; place(s); K.spots.push(s); };
  function nail(s) {
    K.spots.splice(K.spots.indexOf(s), 1); K.hits++; K.nails.push({ ...s, t: 0, a: Math.atan2(s.y - K.cy, s.x - K.cx) * 0.25 + (s.jx * 0.25) }); K.kick = 260; sfx('stakein'); buzz('punch'); quake(200, 6); rtJerk(300); rtBurst(s.x, s.y, 20, col, { v: 230, ms: 520, r: 5 }); K.gap = Math.min(K.gap, 170);
  }
  K.down = (p) => { const s = K.spots.map((q) => [Math.hypot(q.x - p.x, q.y - p.y), q]).sort((a, b) => a[0] - b[0])[0]; if (s && s[0] < Math.max(K.R * 1.75, 34)) nail(s[1]); else { sfx('swish'); rtBurst(p.x, p.y, 5, '120,110,110', { v: 70, kind: 'puff', r: 9 }); } };
  K.key = (k) => { const s = K.spots.find((q) => q.way === k) || (k === 'go' ? null : undefined); if (s) nail(s); else if (s === undefined) sfx('swish'); };
  K.tick = (d) => {
    K.kick = Math.max(0, K.kick - d); K.spots.slice().forEach((s) => { if ((s.t += d) > s.ms) { K.spots.splice(K.spots.indexOf(s), 1); sfx('miss'); rtJerk(420); K.lost = 300; } }); K.lost = Math.max(0, (K.lost || 0) - d);
    if ((K.gap -= d) <= 0 && K.made < n && K.spots.length < 2) { open(); K.gap = (life * 0.72 - 40 * K.made) * (K.made >= n - 2 ? 0.55 : 1); if (Math.random() < 0.6) rtJerk(260); }
    if (K.made >= n && !K.spots.length && K.kick <= 0) rtEnd(K.hits / n);
  };
  K.end = (g) => { sfx(g === 'left' ? 'stab' : 'boom'); quake(g === 'left' ? 200 : 700, g === 'left' ? 4 : 13); rtFade(g === 'left' ? 800 : 1500); if (rt.opt.foe && g !== 'left') dust(rt.opt.foe.x, footY(rt.opt.foe), 20); rtBurst(K.cx, K.cy, 40, '60,30,40', { v: 190, up: 30, ms: 1100, r: 26, kind: 'puff', spread: K.rx }); };
  K.draw = (x, now, d) => {
    const a = rtIn(), out = RT.phase === 'out'; rtVeil(x, K.cx, K.cy, RT.m * 0.62, 0.68 * a); const face = rtFace(x, a, out ? 0 : K.kick ? 1 : 0.25);
    if (face && !rt.opt.foe) { x.save(); x.translate(0, 0); drawMiasma(x, K.cx, K.cy + RT.m * 0.05, RT.m * 0.62, RT.m * 0.62, now, a * (out ? 1 - ease01(RT.t / 900) : 0.75), 12); x.restore(); } // whatever is on them: only a darkness, nobody else can see it
    const st = riteArt('stake'), L = RT.m * 0.17;
    K.nails.forEach((s) => { s.t += d; const k = clamp(s.t / 90, 0, 1), y = s.y - (1 - k) * RT.m * 0.35, al = a * (out ? 1 - ease01((RT.t - 700) / 500) : 1); x.save(); x.translate(s.x, y); x.rotate(s.a * 0.6); x.globalAlpha = al;
      if (st) { x.imageSmoothingEnabled = true; const w = (L * st.width) / st.height; x.drawImage(st, -w / 2, -L, w, L); }
      else { const p = new Path2D(); p.moveTo(0, 0); p.lineTo(-L * 0.034, -L * 0.3); p.lineTo(-L * 0.018, -L * 1.05); p.lineTo(L * 0.018, -L * 1.05); p.lineTo(L * 0.034, -L * 0.3); p.closePath(); const g = x.createLinearGradient(0, -L * 1.05, 0, 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.45, `rgba(${col},.8)`); g.addColorStop(1, `rgb(${hot})`);
        x.globalCompositeOperation = 'lighter'; x.strokeStyle = g; x.lineJoin = 'round'; [[0.13, 0.14], [0.06, 0.3]].forEach(([lw, q]) => { x.globalAlpha = al * q; x.lineWidth = L * lw; x.stroke(p); }); x.globalAlpha = al; x.fillStyle = g; x.fill(p); dab(x, 'dot', hot, 0, 0, L * 0.16, al * (0.6 + 0.4 * (1 - clamp(s.t / 500, 0, 1)))); } // a stake of light
      x.restore(); });
    K.spots.forEach((s) => { // a crack of light in its hide, and a ring that closes on it
      const k = s.t / s.ms, pop = ease01(s.t / 140), end = clamp((1 - k) / 0.18, 0, 1), al = a * pop * end, R = K.R, p = 1 + 0.08 * Math.sin(now / 70); x.globalCompositeOperation = 'lighter'; dab(x, 'puff', '255,70,40', s.x, s.y, R * 1.7 * p, 0.7 * al); dab(x, 'dot', hot, s.x, s.y, R * 0.9 * p, al); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      for (let i = 0; i < 3; i++) { const an = hsh(i + s.jx * 9) * 6.28, q = []; for (let j = 0; j < 4; j++) q.push({ x: s.x + Math.cos(an + (hsh(i * 3 + j + s.jy * 5) - 0.5) * 0.8) * R * 0.32 * j, y: s.y + Math.sin(an + (hsh(i * 3 + j + s.jy * 5) - 0.5) * 0.8) * R * 0.32 * j }); rtLine(x, q, col, hot, R * 0.055, al * 0.8); }
      rtRing(x, s.x, s.y, R * lerp(2.1, 0.95, k), k > 0.7 ? '255,70,50' : col, hot, R * 0.09, al);
      if (RT.arrows) { x.save(); x.globalAlpha = al; x.translate(s.x, s.y); x.rotate({ right: 0, down: 1.5708, left: 3.1416, up: -1.5708 }[s.way]); x.beginPath(); x.moveTo(R * 0.4, 0); x.lineTo(-R * 0.22, -R * 0.34); x.lineTo(-R * 0.22, R * 0.34); x.closePath(); x.fillStyle = '#3a1206'; x.fill(); x.restore(); } });
    if (!out) for (let i = 0; i < n; i++) { const px = K.cx + (i - (n - 1) / 2) * K.R * 0.5, py = Math.min(RT.h - 16, K.cy + K.ry + K.R * 2.1); x.globalAlpha = a * (i < K.hits ? 1 : 0.4); x.beginPath(); x.arc(px, py, K.R * 0.13, 0, 6.3); x.fillStyle = i < K.hits ? `rgb(${col})` : '#9a93a8'; x.fill(); } // one dot for every stake
    x.globalAlpha = 1;
  };
  return K;
}
const RITE_DO = { seal: sealRite, bell: bellRite, pull: pullRite, stakes: stakesRite };
