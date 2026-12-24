// Downtown Exorcist · js/game/stage.js
// The stage: the canvas, the render loop (scenes, story pictures, fighters, effects).
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ stage (canvas + render loop)
// a fresh stage for a new place: nobody on it, nothing left over from the scene before.
// extra: anything else to set (art: null drops the story picture, hero: 'front' puts him on stage...)
function clearStage(scene, extra = {}) {
  Object.assign(view, { scene, hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: false, hush: false, still: false, over: false, memory: false, linger: false, dream: null, pale: null, rainTo: null, fair: false, looms: [], azure: 0, live: false, rest: null, faint: null, wings: null, drain: 0 }, extra);
  if (view.dread) dread(0, 900);
}
let stage = null; // {cv, ctx, ov, view}
const view = { scene: 'title', hero: null, enemies: [], fx: {}, pose: {} };
function makeStage(cls = '') {
  const wrap = document.createElement('div');
  wrap.className = 'stage box ' + cls;
  wrap.innerHTML = `<canvas width="${A.W}" height="${A.H}"></canvas><div class="ov"></div>`;
  const cv = wrap.querySelector('canvas'), ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (stage) { // a new screen: what the old one showed fades out over it. If the old one was black (blackIn()), the black comes along, and nothing under it is seen again
    const dark = [...stage.wrap.querySelectorAll('.titlecard:not(.gone)')];
    takeSnap(dark.length ? null : stage.cv); wrap.append(...dark);
    // and a black still lifting carries on lifting from where it was
    for (const el of stage.wrap.querySelectorAll('.titlecard.gone:not(.clear)')) {
      const o = +getComputedStyle(el).opacity; if (!(o > 0.04)) continue;
      const ms = parseFloat(el.style.getPropertyValue('--out')) || 600; el.classList.add('solid'); el.style.opacity = o; wrap.append(el);
      requestAnimationFrame(() => { void el.offsetWidth; el.style.setProperty('--out', ms * o + 'ms'); el.classList.remove('solid'); el.style.opacity = ''; });
    }
  }
  stage = { wrap, cv, ctx, ov: wrap.querySelector('.ov') };
  cv.addEventListener('click', (e) => stageTap(e));
  return wrap;
}
// The canvas is rendered at the screen's real (device) resolution. Plain sprites are drawn
// at a whole number of device pixels per art pixel and at integer positions. Hero composites
// are finer grids (.res cells per art pixel) and are scaled smoothly to the same size.
let DPU = 1; // device pixels per logical stage unit
// On a landscape screen wider than 16:9 the stage widens to fill it: SW logical units wide
// (always 216 tall). Backdrops and artwork cover the whole width; the fight and the people
// keep to the 384-wide middle, OX units in from the left edge.
let SW = A.W, OX = 0;
const q = (sc) => Math.max(1, Math.round(sc * DPU)) / DPU; // snap a sprite scale to whole device pixels
const scaleOf = (im, sc) => (im.res > 1 ? sc / im.res : q(sc)); // logical units per image pixel
function blit(x, im, lx, ly, sc) {
  x.setTransform(1, 0, 0, 1, 0, 0);
  if (im.res > 1) {
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(im, Math.round((lx + OX) * DPU), Math.round(ly * DPU), Math.round(im.width * sc * DPU), Math.round(im.height * sc * DPU));
    x.imageSmoothingEnabled = false;
  } else {
    const P = Math.round(sc * DPU);
    x.drawImage(im, Math.round((lx + OX) * DPU), Math.round(ly * DPU), im.width * P, im.height * P);
  }
  x.setTransform(DPU, 0, 0, DPU, OX * DPU, 0);
}
function fitCanvas() {
  const cv = stage.cv, r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  SW = r.height ? Math.max(A.W, Math.min(A.W * 1.45, Math.round((A.H * r.width) / r.height))) : A.W;
  OX = (SW - A.W) / 2;
  const w = Math.max(SW, Math.round(r.width * dpr * (r.width * dpr > 900 ? airSharp() : 1))), h = Math.round((w * A.H) / SW);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; stage.ctx.imageSmoothingEnabled = false; }
  DPU = w / SW;
}
// the possession aura: a red miasma behind someone. At its heart is the ring, out of focus and wavering; smoke peels off it and rises.
// front: a few thin wisps over their legs, never up at the face
let auraSoft = null; // the ring, shrunk: stretched back up, it's a blur
function auraBlur(im) {
  if (auraSoft) return auraSoft;
  const pad = 6, w = 40, h = Math.round(w * im.height / im.width), c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2;
  const y = c.getContext('2d'); y.imageSmoothingQuality = 'high'; y.globalAlpha = 0.3;
  for (let i = 0; i < 8; i++) y.drawImage(im, pad + Math.cos(i * 0.785) * 1.6, pad + Math.sin(i * 0.785) * 1.6, w, h);
  return (auraSoft = c);
}
let auraCv = null; // the smoke is painted here, small, then stretched: that's most of the blur
function drawAura(x, cx, cy, size, t, alpha = 1, grow = 0, front = false) {
  const im = A.img.fx_aura; if (!im || !im.width || alpha <= 0) return;
  const s = size * (1 + 0.04 * Math.sin(t / 520) + grow), n = front ? 6 : airLevel() < 2 ? 14 : 24, W = 96, H = 120, u = W / (s * 1.7); // u: how small it's painted
  if (!auraCv) { auraCv = document.createElement('canvas'); auraCv.width = W; auraCv.height = H; }
  const y = auraCv.getContext('2d'); y.globalCompositeOperation = 'source-over'; y.globalAlpha = 1; y.clearRect(0, 0, W, H);
  for (let i = 0; i < n; i++) { // puffs, dark and red, swelling as they climb and leaning with the draught
    const life = (t / (front ? 5200 : 4200 + (i % 4) * 900) + hsh(i + (front ? 40 : 0))) % 1, a = Math.sin(life * Math.PI), sway = Math.sin(t / 1300 + i * 2.4) * 0.07 + Math.sin(life * 5 + i) * 0.09 * life;
    const px = W / 2 + ((hsh(i + 7) - 0.5) * (front ? 0.7 : 1.05) * (1 - life * 0.45) + sway) * s * u, py = H * 0.62 + s * u * (front ? 0.46 - life * 0.3 : 0.5 - life * 1.1), r = s * u * (front ? 0.13 + 0.08 * life : 0.15 + 0.15 * life);
    dab(y, 'puff', ['22,2,12', '214,18,34', '128,8,46'][i % 3], px, py, r * (i % 3 ? 1 : 1.2), a * (front ? 0.5 : 0.95));
    if (!front && i % 3) dab(y, 'puff', '214,18,34', px, py, r * 0.8, a * 0.7);
  }
  const tile = smoke('0,0,0'), sc = 0.8; y.globalCompositeOperation = 'destination-out'; // ...with drifting gaps cut into it
  [[t / 95, t / 900, front ? 0.9 : 0.82], [t / 150 + 60, -t / 700, 0.25]].forEach(([up, side, al]) => { y.globalAlpha = al; const q = 128 * sc, x0 = -(((side % q) + q) % q), y0 = -(up % q); for (let i = x0; i < W; i += q) for (let j = y0; j < H; j += q) y.drawImage(tile, i, j, q, q); });
  x.save(); soft(x);
  if (!front) {
    const g = auraBlur(im), k = g.height / g.width; x.save(); x.globalCompositeOperation = 'lighter';
    [[1, 0, 0.6], [-0.7, 1.9, 0.3]].forEach(([v, ph, al], i) => { // the ring, twice, out of step with itself: nothing about it keeps still
      const q = s * (1.1 + i * 0.14) * (1 + 0.05 * Math.sin(t / 610 + ph)); x.save(); x.globalAlpha = alpha * al * (0.8 + 0.2 * Math.sin(t / 470 + ph));
      x.translate(cx + Math.sin(t / 900 + ph) * s * 0.03, cy + Math.cos(t / 1100 + ph) * s * 0.03); x.rotate((t / 3600) * v + ph); x.scale(1 + 0.07 * Math.sin(t / 740 + ph), 1); x.drawImage(g, -q / 2, -q * k / 2, q, q * k); x.restore(); });
    x.restore();
  }
  x.globalAlpha = alpha * (front ? 0.55 : 1); x.drawImage(auraCv, cx - W / 2 / u, cy - H * 0.62 / u, W / u, H / u);
  x.restore();
}
// a daemon's miasma: dark violet and crimson smoke welling up and drifting around (cx, cy)
function drawMiasma(x, cx, cy, rw, rh, t, alpha = 1, n = 10) {
  x.save(); x.globalCompositeOperation = 'source-over';
  for (let i = 0; i < n; i++) {
    const ph = i * 2.39, life = ((t / 5200 + i / n) % 1), a = Math.sin(life * Math.PI) * alpha;
    const px = cx + Math.sin(t / 1700 + ph) * rw * 0.38 + Math.cos(t / 2600 + ph * 2) * rw * 0.12;
    const py = cy + rh * 0.5 - life * rh, r = rw * (0.22 + 0.12 * Math.sin(t / 900 + ph)) * (0.7 + life * 0.6);
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    const red = i % 3 === 0;
    g.addColorStop(0, red ? `rgba(130,12,50,${0.6 * a})` : `rgba(60,8,85,${0.68 * a})`);
    g.addColorStop(0.5, red ? `rgba(85,0,35,${0.32 * a})` : `rgba(40,0,60,${0.38 * a})`);
    g.addColorStop(1, 'rgba(10,0,15,0)');
    x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  x.restore();
}
// the light blue miasma of the last day (view.azure: when it started), like the one in the pictures of it: ribbons of it winding across the whole city, and
// a haze under them. All of it is soft, so it's drawn small and stretched
let azureCv = null;
function blueMiasma(x, W, H, t) {
  const c = azureCv || (azureCv = document.createElement('canvas')), w = Math.ceil(W / 2), h = Math.ceil(H / 2), k = ease01((t - view.azure) / 5000), T = calmMotion() ? 0 : t;
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const y = c.getContext('2d'); y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, w, h); y.globalCompositeOperation = 'lighter'; y.lineCap = y.lineJoin = 'round';
  for (let i = 0; i < 12; i++) dab(y, 'puff', '60,150,215', w * (((i * 0.37 + T / 90000 * (1 + (i % 3))) % 1.3) - 0.15), h * (0.34 + 0.5 * hsh(i + 3)), h * (0.24 + 0.14 * hsh(i)), 0.2);
  y.globalAlpha = 1;
  for (let i = 0; i < 7; i++) { // a ribbon: a wide faint line, a narrower one, and a bright thread
    const x0 = w * (-0.25 + 0.2 * i) + Math.sin(T / 5200 + i * 2.1) * w * 0.05, len = w * (0.42 + 0.2 * hsh(i + 9)), y0 = h * (0.2 + 0.56 * hsh(i * 3 + 1)), path = new Path2D();
    for (let j = 0; j <= 26; j++) { const u = j / 26, py = y0 + h * 0.085 * Math.sin(u * 5.2 + T / 2300 + i * 1.9) + h * 0.035 * Math.sin(u * 11 - T / 1500 + i) - h * 0.1 * u * (i % 2 ? 1 : -1); path[j ? 'lineTo' : 'moveTo'](x0 + len * u, py); }
    const a = 0.75 + 0.25 * Math.sin(T / 1900 + i * 2.6);
    [[h * 0.075, 0.1], [h * 0.04, 0.16], [h * 0.016, 0.34], [h * 0.006, 0.4]].forEach(([lw, al]) => { const g = y.createLinearGradient(x0, 0, x0 + len, 0); g.addColorStop(0, 'rgba(80,190,240,0)'); g.addColorStop(0.3, `rgba(80,190,240,${al * a})`); g.addColorStop(0.7, `rgba(80,190,240,${al * a})`); g.addColorStop(1, 'rgba(80,190,240,0)'); y.strokeStyle = g; y.lineWidth = lw; y.stroke(path); });
  }
  x.save(); soft(x); x.globalAlpha = k; x.globalCompositeOperation = 'screen'; x.drawImage(c, 0, 0, W, H); x.restore();
}
// the thing in his dream (view.dream: light, when the pale blue light came on; foe, when the thing stood up in it;
// flare, its eyes blazing until then). It fills the stage, wavers like something seen through smoke, and the
// smoke hides most of it. The light is drawn apart (nightmareLight), after the red haze
const NM = { w: 150, h: 298, n: 4, sc: 2.05, x: 0.6, y: -30, cv: null, all: null }; // the sheet's frames, their size and place on the stage
const nmIn = (t0, ms, t) => { const k = t0 ? clamp((t - t0) / ms, 0, 1) : 0; return k * k * (3 - 2 * k); };
function smokePuffs(x, W, H, t, n, cx, rw, y0, y1, col, alpha) {
  for (let i = 0; i < n; i++) {
    const ph = i * 2.39, life = (t / (9000 + (i % 4) * 1700) + i / n) % 1, a = Math.sin(life * Math.PI) * alpha;
    const px = cx + Math.sin(ph * 1.7 + t / 4300) * rw + Math.sin(t / 2100 + ph) * 14, py = y1 + (y0 - y1) * life, r = 34 + 22 * Math.sin(ph * 3) + 40 * life;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.55, `rgba(${col},${a * 0.45})`); g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
}
// all of it is soft, so it's drawn small, a pixel per stage unit, and stretched over the stage: that much smoke at full size is slow on a phone
function drawNightmare(x, W, H, t) {
  const c = NM.all || (NM.all = document.createElement('canvas')), w = Math.ceil(W);
  if (c.width !== w || c.height !== H) { c.width = w; c.height = H; }
  const y = c.getContext('2d'); y.globalAlpha = 1; y.fillStyle = '#000'; y.fillRect(0, 0, w, H);
  paintNightmare(y, W, H, t);
  x.imageSmoothingEnabled = true; x.drawImage(c, 0, 0, w, H); x.imageSmoothingEnabled = false;
}
function paintNightmare(x, W, H, t) {
  const d = view.dream, li = nmIn(d.light, 3200, t), k = nmIn(d.foe, 3800, t), im = A.img.nightmare, cx = W * NM.x, see = nmSee(d, t), nr = nmNear(d, t);
  if (li > 0) { // the light it stands in
    const g = x.createRadialGradient(cx, H * 0.42, 0, cx, H * 0.42, H * 1.05), f = li * (0.9 + 0.1 * Math.sin(t / 640));
    g.addColorStop(0, `rgba(120,185,225,${0.5 * f})`); g.addColorStop(0.45, `rgba(60,105,150,${0.26 * f})`); g.addColorStop(1, 'rgba(20,40,70,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    smokePuffs(x, W, H, t, 9, cx, W * 0.36, -20, H + 20, '96,120,150', 0.2 * li);
  }
  if (k > 0 && im && im.width) {
    // two of its frames, one melting into the next, then each row of pixels pushed sideways a little
    const c = NM.cv || (NM.cv = Object.assign(document.createElement('canvas'), { width: NM.w, height: NM.h })), y = c.getContext('2d');
    const p = (t / 900) % NM.n, i = Math.floor(p), mix = p - i;
    y.clearRect(0, 0, NM.w, NM.h);
    for (let r = 0; r < NM.h; r += 2) {
      const dx = Math.sin(t / 520 + r / 13) * (1.2 + (2.6 * r) / NM.h) + Math.sin(t / 310 + r / 5) * 0.6;
      y.globalAlpha = 1; y.drawImage(im, i * NM.w, r, NM.w, 2, dx, r, NM.w, 2);
      y.globalAlpha = mix; y.drawImage(im, ((i + 1) % NM.n) * NM.w, r, NM.w, 2, dx, r, NM.w, 2);
    }
    const sc = NM.sc * nr * (1 + 0.012 * Math.sin(t / 1300)), w = NM.w * sc, h = NM.h * sc, lx = cx - w * 0.547, ly = nmTop(nr, t, k);
    x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.globalAlpha = 0.16 * k; x.drawImage(c, lx - 9 - Math.sin(t / 900) * 5, ly - 5, w * 1.06, h * 1.04); x.drawImage(c, lx + 4 + Math.sin(t / 1100) * 6, ly + 3, w, h); // smears of itself
    x.globalAlpha = (0.56 + 0.26 * see) * k; x.drawImage(c, lx, ly, w, h);
    x.restore();
    smokePuffs(x, W, H, t + 4000, 22, cx, W * 0.27, -10, H + 40, '26,36,56', 0.66 * k * (1 - 0.5 * see)); // dark smoke over it, thinner once he starts to see what it is
    smokePuffs(x, W, H, t * 1.2, 13, cx, W * 0.34, -20, H + 10, '120,165,200', 0.2 * k); // and pale wisps
  }
}
// the smoke thinning (view.dream.clear), and the thing leaning down over him at the end (view.dream.near): how much, and where its top is then
const nmSee = (d, t) => (d.clear ? nmIn(d.clear, 2600, t) : 0);
const nmNear = (d, t) => { const k = d.near ? clamp((t - d.near) / 1500, 0, 1) : 0; return 1 + 0.06 * nmSee(d, t) + 1.5 * k * k * k; };
const nmTop = (nr, t, k) => NM.y + Math.sin(t / 1700) * 3 + (1 - k) * 26 - (nr - 1) * 43 * NM.sc * 0.8; // (43: its eyes, which stay where they are)
// what shines in the dream: a haze of pale blue, and its eyes and mouth burning through the smoke
function nightmareLight(x, W, H, t) {
  const d = view.dream, li = nmIn(d.light, 3200, t), k = nmIn(d.foe, 3800, t), cx = W * NM.x; if (!li) return;
  const glowAt = (px, py, r, a, col = '150,225,255') => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.35, `rgba(${col},${a * 0.35})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };
  const nr = nmNear(d, t), sc = NM.sc * nr * (1 + 0.012 * Math.sin(t / 1300)), ly = nmTop(nr, t, k), fl = d.flare > t ? 1.9 : 1, fk = 0.86 + 0.14 * Math.sin(t / 170) * Math.sin(t / 97);
  x.save(); x.globalCompositeOperation = 'lighter';
  glowAt(cx, H * 0.4, H * 0.95, 0.34 * li * fl, '70,165,225');
  if (k > 0) {
    [-5, 5].forEach((e) => { glowAt(cx + e * sc, ly + 43 * sc, 13 * fl, 0.75 * k * fk); glowAt(cx + e * sc, ly + 43 * sc, 3.4 * fl, k, '225,248,255'); });
    glowAt(cx, ly + 55 * sc, 17 * fl, 0.5 * k * fk);
  }
  x.restore();
}
// the ghost: swaying, breathing, flickering, with two faint smears trailing below it
function drawGhost(x, cx, cy, size, t, alpha) {
  const im = A.img.fx_ghost; if (!im || !im.width || alpha <= 0) return;
  const w = size * (im.width / im.height) * (1 + 0.03 * Math.sin(t / 520)), h = size * (1 + 0.04 * Math.sin(t / 610));
  const flick = 0.78 + 0.22 * Math.sin(t / 83) * Math.sin(t / 37 + 1);
  const sway = Math.sin(t / 700) * 6;
  x.save(); x.imageSmoothingEnabled = true;
  [[24, 0.12], [12, 0.22]].forEach(([dy, a]) => { // smears
    x.globalAlpha = alpha * a; x.drawImage(im, cx - w / 2 - sway * 0.6, cy - h / 2 + dy, w, h);
  });
  x.translate(cx + sway, cy); x.rotate(Math.sin(t / 900) * 0.05);
  x.globalAlpha = alpha * 0.8 * flick; x.drawImage(im, -w / 2, -h / 2, w, h);
  x.globalCompositeOperation = 'lighter'; x.globalAlpha = alpha * 0.18 * flick; x.drawImage(im, -w / 2, -h / 2, w, h);
  x.restore();
}
// where the right hand is in each combat pose (sprite pixels); a held weapon is drawn there
const HANDS = {
  hero: { back: [114, 92], punch: [148, 48], kick: [104, 82], special: [140, 82] },
  aoife: { back: [118, 131], punch: [126, 62], kick: [80, 74], special: [125, 88] },
  isabella: {}, // Colada is drawn into her own sprites (on her hip, or in the swing)
  kaz: { back: [124, 58], punch: [142, 36], kick: [88, 47], special: [134, 72] }, // his bat sits in his right fist
  john: {}, // nothing, ever
  winnie: { back: [122, 105], punch: [127, 35], kick: [90, 47], special: [112, 82] }, // her hammer
  outfit: { back: [123, -130], punch: [127, -185], kick: [84, -165], special: [125, -158] }, // the hero's oath outfits: y from the feet up (the special's swirl changes the top)
};
// how some weapons sit in the fist (every weapon is drawn under the hand): k, size against a normal weapon (small blades
// smaller); ax, ay: where the grip is in the picture (the rest: a little above the pommel, 0.2, 0.82)
const GRIP = { blessed_knife: { k: 0.55, ax: 0.27, ay: 0.73 }, thorn_bat: { k: 0.9, ax: 0.2, ay: 0.82 }, witchbreaker: { k: 0.9, ax: 0.2, ay: 0.8 } };
// knuckles are worn over the fist: drawn on top of the hand, smaller, centred on it
const FIST = new Set(['knuckles', 'gilt_knuckles']);
const WTILT = { punch: 0.45, special: 0.25 };
// Isabella's second Colada while it's out (Second Blade / Guardian Blade): hanging in the air beside her
// in red light, point towards them (attack) or upright in front of her (guard). Hidden while it's off striking
function drawColada(x, who, cx, cy, k, t) {
  if (!B || who === 'hero') return;
  const st = bst(who), atk = st.blade2 > 0, def = st.ward > 0, im = A.weapon('colada');
  if (!(atk || def) || !(im && im.width) || (view.throws || []).some((th) => th.fly && t - th.t0 < th.dur)) return;
  const w = im.width * 0.42 * (k / 1.95), h = (w * im.height) / im.width, bx = cx + (def ? 14 : 4) * k, by = cy + Math.sin(t / 380) * 5;
  const g = x.createRadialGradient(bx, by, 2, bx, by, w * 0.9);
  g.addColorStop(0, 'rgba(255,60,70,0.45)'); g.addColorStop(1, 'rgba(255,40,60,0)');
  x.fillStyle = g; x.fillRect(bx - w, by - w, w * 2, w * 2);
  x.save(); x.imageSmoothingEnabled = true; x.translate(bx, by);
  x.rotate(def ? -Math.PI / 4 + Math.sin(t / 900) * 0.05 : Math.PI / 4 + 0.35 + Math.sin(t / 700) * 0.06); // the picture points up and to the right
  x.shadowColor = 'rgba(255,50,60,0.9)'; x.shadowBlur = 14; x.globalAlpha = 0.92;
  x.drawImage(im, -w / 2, -h / 2, w, h);
  x.restore();
}
// one story picture, `dt` ms after it was put up
function drawArt(x, key, dt, W, H) {
  if (key === 'oath') { drawOath(x, W, H, dt); return true; }
  const im = A.img['art_' + key]; if (!im || !im.width) return false;
  const a0 = x.globalAlpha, push = dt > 0 ? camPush(key, clock()) : 0; // (a fight's backdrop holds still: dt 0)
  if (SPLASH.has(key)) {
    const e = clamp(dt / 750, 0, 1), out = 1 - Math.pow(1 - e, 3);
    const sc = 1.1 - 0.08 * out + 0.02 * (1 - Math.cos(dt / 2600)) / 2, dx = -26 * (1 - out);
    const sh = Math.min(im.height, (im.width * H) / W), w = W * sc, h = H * sc;
    airPut(x, im, 0, 0, im.width, sh, (W - w) / 2 + dx, (H - h) * 0.1, w, h); // kept to the top, where their faces are
    if (dt < 900) { // the light streak
      const k = dt / 900, cx = -W * 0.3 + k * W * 1.6;
      const g = x.createLinearGradient(cx - 60, 0, cx + 60, H * 0.4);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,240,220,${0.35 * (1 - k)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore();
    }
    return true;
  }
  if (key === view.art && view.focus) { // zoomed in on one spot of the picture, easing there
    const f = view.focus, k = clamp((clock() - f.t0) / (f.ms || 1400), 0, 1), e = k * k * (3 - 2 * k);
    const z = f.pz + (f.z - f.pz) * e, fx = f.px + (f.x - f.px) * e, fy = f.py + (f.y - f.py) * e;
    const sh = Math.min(im.height, (im.width * H) / W), oy = (im.height - sh) * (ART_Y[key] ?? 0.5);
    const cx = clamp(fx, 0.5 / z, 1 - 0.5 / z), cy = clamp((fy * im.height - oy) / sh, 0.5 / z, 1 - 0.5 / z);
    const sw = im.width / z, sh2 = sh / z;
    airPut(x, im, cx * im.width - sw / 2, oy + cy * sh - sh2 / 2, sw, sh2, 0, 0, W, H);
    return true;
  }
  if (key === 'ghosts') { // a strip of four panels, each quarter appearing in turn
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    for (let k = 0; k < 4; k++) {
      const a = clamp((dt - k * 1500) / 700, 0, 1); if (a <= 0) break;
      // each panel covers its quarter, cropped top and bottom if the stage is wide
      const pw = im.width / 4, ph = Math.min(im.height, (pw * H * 4) / W);
      x.globalAlpha = a0 * a; x.drawImage(im, k * pw, (im.height - ph) / 2, pw, ph, (k * W) / 4, 0, W / 4, H);
    }
    x.globalAlpha = a0;
  } else if (SQUARE.has(key)) { // square ones: whole, with a dim, blurred copy of themselves either side
    const y = blurOf(key, im), k = W / H, sh = im.width / k; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.save(); x.imageSmoothingEnabled = true; x.globalAlpha = a0 * 0.4; x.drawImage(y, 0, (y.height * (1 - sh / im.height)) / 2, y.width, (y.height * sh) / im.height, 0, 0, W, H); x.restore();
    const w = (im.width * H) / im.height; airPut(x, im, 0, 0, im.width, im.height, (W - w) / 2, 0, w, H);
  } else if (WHOLE.has(key)) { // shown whole, on black, however wide or narrow the screen
    const k = Math.min(W / im.width, H / im.height), w = im.width * k, h = im.height * k;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); airPut(x, im, 0, 0, im.width, im.height, (W - w) / 2, (H - h) / 2, w, h);
  } else if (TILT[key]) { // a tall one: the camera starts at the bottom of it and goes up, and stays there
    const [y0, y1, ms] = TILT[key], sh = Math.min(im.height, (im.width * H) / W), k = calmMotion() ? 1 : ease01((dt * OPT.speed) / ms);
    airPut(x, im, 0, clamp(im.height * (y0 + (y1 - y0) * k) - sh / 2, 0, im.height - sh), im.width, sh, 0, 0, W, H);
  } else if (im.width / im.height > W / H + 0.05) { // wider than the stage: a slow pan across it
    const sw = (im.height * W) / H, e = clamp(dt / 48000, 0, 1), ease = e * e * (3 - 2 * e);
    airPut(x, im, (im.width - sw) * ease, 0, sw, im.height, 0, 0, W, H, push);
  } else if (im.width / im.height < 1.3) { // much narrower than 16:9: shown whole, on black
    const w = (im.width * H) / im.height;
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); airPut(x, im, 0, 0, im.width, im.height, (W - w) / 2, 0, w, H);
  } else if (LIFT[key]) { // what matters is at the very bottom, where the words go: moved up, and the ground carries on underneath (its own reflection, darker)
    const sh = Math.min(im.height, (im.width * H) / W), up = LIFT[key] * H, src = LIFT[key] * sh; airPut(x, im, 0, im.height - sh, im.width, sh, 0, -up, W, H);
    x.save(); x.translate(0, H * 2 - up * 2); x.scale(1, -1); x.drawImage(im, 0, im.height - src, im.width, src, 0, H - up * 2, W, up + 0.5); x.restore(); const g = x.createLinearGradient(0, H - up * 1.25, 0, H); g.addColorStop(0, 'rgba(5,5,9,0)'); g.addColorStop(0.55, 'rgba(5,5,9,0.94)'); g.addColorStop(1, 'rgba(5,5,9,1)'); x.fillStyle = g; x.fillRect(0, H - up * 1.25, W, up * 1.25 + 1);
  } else { // fills the stage: on a wider screen, cropped a little top and bottom
    const sh = Math.min(im.height, (im.width * H) / W);
    airPut(x, im, 0, (im.height - sh) * (ART_Y[key] ?? 0.5), im.width, sh, 0, 0, W, H, push);
  }
  return true;
}
const blurs = {};
function blurOf(key, im) { // tiny, then stretched: that's the blur (made once)
  if (blurs[key]) return blurs[key]; let c = im; for (const n of [96, 24, 12]) { const d = document.createElement('canvas'); d.width = d.height = n; const y = d.getContext('2d'); y.imageSmoothingEnabled = true; y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, n, n); c = d; }
  const e = document.createElement('canvas'); e.width = e.height = 96; const y = e.getContext('2d'); y.imageSmoothingEnabled = true; y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, 96, 96); return (blurs[key] = e);
}
let veil = null; // darkness with a hole in the middle, painted once, small, and stretched
function lastVeil() {
  if (veil) return veil; veil = document.createElement('canvas'); veil.width = veil.height = 128; const y = veil.getContext('2d'), g = y.createRadialGradient(64, 64, 7, 64, 64, 40);
  g.addColorStop(0, 'rgba(4,0,10,0)'); g.addColorStop(1, 'rgba(4,0,10,1)'); y.fillStyle = g; y.fillRect(0, 0, 128, 128); return veil;
}
// Every change of what the stage shows is a crossfade: when the picture, the place or who is on stage
// changes (or a new screen builds a new stage), the last frame is kept and fades out over the new one.
// The very first frame fades in from black.
const snap = { cv: null, t0: -1, ms: 650, key: undefined, armed: true };
function takeSnap(src) {
  if (!src || !src.width) { snap.cv = null; } else {
    const c = snap.cv && snap.cv !== src ? snap.cv : document.createElement('canvas');
    c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); snap.cv = c;
  }
  snap.armed = true; // timed from the next frame drawn
}
function stageKey(artKey) { // what counts as a new shot: another picture, another place, anybody arriving or leaving
  if (artKey) return 'art:' + artKey;
  const who = view.hero === 'back' ? teamOnStage() : view.hero ? ['front', view.sayu && 'sayu'] : [];
  return 'place:' + view.scene + ':' + who.filter(Boolean).join('+') + ':' + view.enemies.map((f) => f.id + Math.round(f.x)).join('+');
}
// the picture behind people talking face to face: the place they're in. Not while a picture is up, or while the people
// are meant to be seen on the stage: a fight, the moment after one (view.rest), or a scene played out there (view.live).
// Mid-fight it's the fight's own backdrop, so only the people change
const talkArt = () => (view.art || view.hold || view.live || (!vnEl && (B || view.rest === view.scene)) ? null : (B && FIGHT_ART[view.scene]) || PLACE_ART[view.scene]);
// Between two pictures the place's own background never shows for a moment. When a picture goes and nothing has taken over yet (nobody
// talking, no fight, nothing to pick), it stays up a little longer: the next picture then comes straight over it. Taken away on purpose,
// with setArt(null, 300 or more), it goes at once, and so it does under black
const kept = { art: null, t0: 0, gone: 0, scene: '' };
const KEEP = 1100;
function keptArt(t, black) {
  if (view.art) { Object.assign(kept, { art: view.art, t0: view.artT0, gone: 0, scene: view.scene }); return null; }
  if (!kept.art) return null;
  if (!kept.gone) kept.gone = t;
  const idle = !vnEl && !B && !view.bared && !black && !view.live && !view.dream && view.hero !== 'back' && !['dark', 'nowhere', 'title', 'room'].includes(view.scene);
  if (!idle || t - kept.gone > KEEP / OPT.speed || $('.menu button') || $('.popup')) { kept.art = null; return null; }
  return kept.art;
}
let underMap = 0, blackAt = -1e9, wasBlack = false; // (wasBlack: the black has just started to lift, blackOut())
function frame(t) {
  requestAnimationFrame(frame); t = gameTime(t); // (the stage's own time: core.js)
  if (!stage || !document.body.contains(stage.cv)) return;
  airClock();
  if ((underMap = $('.cmap', stage.wrap) ? (underMap + 1) % 12 : 0)) return; // the city map is over it: now and then is enough
  const black = wasBlack || !!stage.wrap.querySelector('.titlecard.solid'); wasBlack = false; if (black) blackAt = t;
  const stay = view.kept = keptArt(t, black), vnBg0 = stay || talkArt();
  const key = stageKey(view.art || stay || (view.scene === 'room' ? homeArt() : vnBg0 || null));
  if (key !== snap.key) { // (snap.armed: a new screen has just kept the old one's last frame, and nothing has been drawn on this one yet)
    if (snap.key !== undefined) { if (!snap.armed) takeSnap(stage.cv); snap.ms = (view.art && view.artT0 > t - 100 ? view.artMs : 650 / OPT.speed) || 650; }
    if (t - blackAt < 150) { snap.cv = null; snap.ms = 1; } // under black: a plain cut, so what was there before doesn't come up with the light
    if (view.scene === 'dark') snap.cv = null; // out like a light: nothing of the shot before lingers (waking from the dream)
    snap.key = key;
  }
  if (snap.armed) { snap.armed = false; snap.t0 = t; }
  fitCanvas();
  const x = stage.ctx, W = SW, H = A.H;
  x.setTransform(DPU, 0, 0, DPU, 0, 0); x.imageSmoothingEnabled = false;
  x.globalAlpha = 1;
  // story artwork fills the picture in place of the scene and the sprites: whatever view.art
  // names (setArt), or at home, his room (a new one crossfades in: see snap).
  // While people talk visual-novel style with no picture of their own, the place they're in
  // fills the screen behind them. Outside a fight, the place is shown that way too, rather than him standing there idle.
  const vnBg = vnBg0;
  const artKey = view.art || stay || (view.scene === 'room' ? homeArt() : vnBg || null), artIm = artKey && A.img['art_' + artKey];
  const art = artIm && artIm.width ? artIm : null;
  if (art) {
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    drawArt(x, artKey, t - ((stay ? kept.t0 : view.artT0) || t), W, H);
    if (view.miasma && view.art === view.miasma) { // her true form: the miasma pours off the picture
      const k2 = clamp((t - view.artT0) / 2500, 0, 1);
      drawMiasma(x, W * 0.5, H * 0.55, W * 0.9, H * 1.1, t, k2, 14);
      const v = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7);
      v.addColorStop(0, 'rgba(20,0,25,0)'); v.addColorStop(1, `rgba(20,0,25,${(0.55 + 0.1 * Math.sin(t / 700)) * k2})`);
      x.globalAlpha = 1; x.fillStyle = v; x.fillRect(0, 0, W, H);
    }
    x.globalAlpha = 1; x.imageSmoothingEnabled = false;
  } else drawScene(x, W, H);
  const airKey = art ? artKey : FIGHT_ART[view.scene]; // what's in the air (ambience.js)
  if (airKey) airBack(x, W, H, t, airKey, !art && inFight());
  if (view.azure) blueMiasma(x, W, H, t);
  if (view.looms && view.looms.length) drawLooms(x, W, H, t);
  if (view.pale) paleBack(x, W, H, t);
  if (!art) airPool(x, W, H, t);
  if (view.fightMiasma && !art) { // her true form, before the oath: the miasma fills the whole bar
    drawMiasma(x, W * 0.62, H * 0.6, W * 1.1, H * 1.25, t, 0.95, 16);
    const v = x.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, W * 0.7);
    v.addColorStop(0, 'rgba(20,0,25,0)'); v.addColorStop(1, `rgba(20,0,25,${0.6 + 0.1 * Math.sin(t / 700)})`);
    x.fillStyle = v; x.fillRect(0, 0, W, H);
  }
  if (view.dream && !art) drawNightmare(x, W, H, t);
  x.setTransform(DPU, 0, 0, DPU, OX * DPU, 0); // the people and the fight: in the middle
  drawCasts(x, t, true); // the skills' effects (skillfx.js): what goes behind the enemies
  // enemies
  // bosses stand a step closer (bigger, lower) and are drawn over their guards
  [...(art ? [] : view.enemies)].sort((a, b) => !!a.boss - !!b.boss).forEach((e, i) => {
    // standing, recoiling for a moment after a hit, or down on the ground once beaten
    if (e.fallAt && !e.landed && t >= e.fallAt) { e.landed = true; bossLand(e); }
    const falling = e.fallAt > t ? 1 - (e.fallAt - t) / e.fallMs : 0; // a boss, between the last blow and the floor (combat.js bossFall())
    const state = falling ? '_hit' : e.hp <= 0 ? (e.fled ? '' : '_down') : e.pose || (e.fx.hit > t ? '_hit' : ''); // (pose: how the story has them standing)
    const im = A.enemy(e.id, state); if (!im) return;
    const base = footY(e), fx = e.fx, sc = scaleOf(im, foeSc(e)), w = im.width * sc, h = im.height * sc;
    let ex = e.x - w / 2, ey = base - h + Math.round(Math.sin(t / 380 + i) * 1.2);
    if (fx.shake > t) ex += Math.sin(t / 20) * 4; else if (e.st && e.st.shaken > 0 && e.hp > 0 && !CALM.matches) ex += Math.sin(t / 46) * 1.1; // the ground won't keep still under them
    if (fx.nudge && !e.up && !e.fallAt) { const [dx, dy] = nudged(fx, t); ex += dx; ey += dy; }
    if (fx.lunge > t) { const k = (fx.lunge - t) / 300; const s = Math.sin(k * Math.PI); ey += s * (e.boss ? 20 : 14); if (e.boss) ex -= s * 24; }
    if (view.blackout > 0.5) return; // Winnie's Dark Room: nothing to see (skillfx.js)
    if (e.hp <= 0) { const a = (e.fadeAt - t) / 600; if (a <= 0) return; x.globalAlpha = Math.min(1, a); }
    x.fillStyle = '#0008'; x.beginPath(); x.ellipse(e.x, floorY(e) + 2, w * (base < floorY(e) ? 0.22 : 0.35), bigFoe(e) ? 7 : 5, 0, 0, 7); x.fill();
    if (e.aura && e.hp > 0) drawAura(x, e.x, ey + h * 0.45, h * 1.15, t, x.globalAlpha);
    if (e.miasma && e.hp > 0) drawMiasma(x, e.x, ey + h * 0.5, Math.max(w, h * 0.6) * 1.9, h * 1.4, t, x.globalAlpha, 14);
    const hangs = e.up && (e.hp > 0 || falling); if (hangs) hangFrom(x, e, im, sc, ey, t, falling);
    else if (falling) { x.save(); x.translate(e.x + falling * 12, base); x.rotate(0.2 * falling * falling); x.translate(-e.x, -base); } // reeling back
    airFoe(x, e, e.x, ey, h, w, t, false);
    const up = e.riseT > t ? ez(1 - (e.riseT - t) / 1100) : 1; // getting up again, out of the ground (combat.js raiseDead())
    if (up < 1) { x.save(); x.beginPath(); x.rect(ex - 20, 0, w + 40, base + 3); x.clip(); blit(x, im, ex + Math.sin(t / 30) * 1.5, ey + h * (1 - up), sc); x.restore(); dab(x, 'puff', '235,240,250', e.x, base - 4, w * 0.9, 0.7 * Math.sin(up * Math.PI)); x.globalAlpha = 1; }
    else blit(x, im, ex, ey, sc);
    if (e.wallT && e.hp > 0 && e.st.shield > 0) deadWall(x, e, t); // (skillfx.js)
    airFoe(x, e, e.x, ey, h, w, t, true);
    if (e.st && e.st.shaken > 0 && e.hp > 0) shakenOn(x, e, w, t); // Mr. Grenkov's doing (skillfx.js)
    if (e.st && e.hp > 0 && (e.st.slowed > 0 || e.st.ivy > 0 || e.st.contrite > 0 || e.st.bared > 0)) foeMarks(x, e, w, h, t); // what's got hold of them (skillfx.js)
    if (e.knit != null && e.hp > 0) knitOn(x, e, e.x, ey, h, t); // the Lady, counting (skillfx.js)
    if (e.aura && e.hp > 0) drawAura(x, e.x, ey + h * 0.45, h * 1.15, t, x.globalAlpha, 0, true);
    if (e.miasma && e.hp > 0) drawMiasma(x, e.x, ey + h * 0.75, w * 1.4, h * 0.7, t + 2600, x.globalAlpha * 0.55, 5);
    if (fx.flash > t) { x.globalAlpha = 0.85; blit(x, A.white(im), ex, ey, sc); }
    if (falling || hangs) x.restore();
    x.globalAlpha = 1;
    e.box = { x: e.x, y: ey };
  });
  // heroes: both on the left. The one whose turn it is takes the front slot (bigger, further
  // right, drawn on top); the other waits a step behind to the left, out of the swing
  if (!art && view.hero === 'back') {
    const team = teamOnStage(), L0 = teamSlots(team), dt = Math.min(1, (t - (view.ft || t)) / 120);
    if (B) MATES.forEach((w) => { const p = (view.at || {})[w]; if (p && p.pic && t - p.t < 300 && !team.includes(w) && view[w] && hpOf(w) <= 0) { (view.downs = view.downs || []).push({ pic: p.pic, foot: p.foot, t0: t }); p.pic = null; } }); // a companion who's just gone down
    goneDown(x, t);
    view.ft = t; view.pk = view.pk || {};
    team.forEach((w) => { const p = view.pk[w], q = L0[w]; view.pk[w] = p ? { x: p.x + (q.x - p.x) * dt, sc: p.sc + (q.sc - p.sc) * dt, y: p.y + (q.y - p.y) * dt } : { ...q }; });
    const drawOne = (who) => {
      const po = (view.pose || {})[who], fx = fxOf(who), L = view.pk[who], bob = { hero: [420, 0], ally: [390, 1], ally2: [405, 2] }[who];
      const fl = fx.fly ? flight(fx, t) : null; // Heaven's Punishment: where she is on her way up, and down (skillfx.js)
      const pose = fl ? fl.pose : po && po.until > t ? po.name : 'back';
      const im = A.hero('c_' + pose, sheetOf(who)), sc = scaleOf(im, L.sc * fightTall(sheetOf(who)));
      let px = L.x, py = H - im.height * sc + L.y + Math.round(Math.sin(t / bob[0] + bob[1]) * 1.5);
      if (fx.lunge > t) { const q = Math.sin(((fx.lunge - t) / 320) * Math.PI); px += q * 26; py -= q * 18; }
      if (fx.shake > t) px += Math.sin(t / 18) * 5;
      if (fx.nudge) { const [dx, dy] = nudged(fx, t); px += dx; py += dy; }
      if (fl) { const lx = fl.x - 58 * sc, ly = Math.max(fl.top + 30 - im.height * sc, -im.height * sc * 0.12); px = lerp(px, lx, fl.over); py = lerp(py, ly, fl.over) - fl.up; }
      if (who === 'hero' && B && B.ps.blessed) {
        const cx = px + (im.width * sc) / 2, cy = py + (im.height * sc) * 0.5, r = im.height * sc * (0.62 + Math.sin(t / 300) * 0.04);
        const g = x.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
        g.addColorStop(0, 'rgba(255,206,100,0.32)'); g.addColorStop(1, 'rgba(255,206,100,0)');
        x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      // the weapon in the right hand (not while using an item): drawn under the sprite, so the fist closes over
      // its grip (brass knuckles go on top: they're worn over the fist)
      const sh = sheetOf(who), hands = HANDS[sh] || (sh.startsWith('hero_') ? HANDS.outfit : {}), h0 = hands[pose], hand = h0 && [h0[0], h0[1] < 0 ? im.height + h0[1] : h0[1]];
      const wid = S && S.eq && (S.eq[who] || {}).weapon;
      const wi = wid && hand && A.weapon(wid), grip = GRIP[wid], fist = wid && FIST.has((D.WEAPONS[wid] || {}).sprite || wid);
      const drawWeapon = () => {
        if (!(wi && wi.width)) return;
        const k = (0.36 * L.sc) / 1.95 * (fist ? 0.55 : grip ? grip.k : 1), ww = wi.width * k, wh = wi.height * k;
        x.save(); x.imageSmoothingEnabled = true;
        x.translate(px + hand[0] * sc, py + hand[1] * sc); x.rotate(WTILT[pose] || 0);
        // hold it a little above the pommel (icons point up and to the right)
        if (fist) x.drawImage(wi, -ww / 2, -wh / 2, ww, wh);
        else if (grip) x.drawImage(wi, -ww * grip.ax, -wh * grip.ay, ww, wh);
        else x.drawImage(wi, -ww * 0.2, -wh * 0.82, ww, wh);
        x.restore();
      };
      const fh = fistOf(sh, pose, im), bh = 245 * sc, ft = py + im.height * sc, spot = { x: px + 66 * sc, top: ft - bh, w: 136 * sc, h: bh, y: ft - bh * 0.6, foot: ft, fist: [px + fh[0] * sc, py + fh[1] * sc], pic: [im, px, py, sc], t };
      view.at = view.at || {}; view.at[who] = spot; // where they are, for the skills' effects
      statusUnder(x, who, spot, im, px, py, sc, t);
      if (!fist) drawWeapon();
      blit(x, im, px, py, sc);
      statusOver(x, who, spot, im, px, py, sc, t);
      if (sh === 'john') fistsOn(x, who, [spot.fist].concat(pose === 'back' ? [[px + 12 * sc, py + 108 * sc]] : pose === 'special' ? [[px + 22 * sc, py + 72 * sc]] : []), L.sc / 1.95, t);
      if (who === 'hero' && B && B.ps.blessed) { x.globalAlpha = 0.16 + Math.sin(t / 300) * 0.06; x.globalCompositeOperation = 'lighter'; blit(x, A.tint(im), px, py, sc); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
      if (fx.flash > t) { x.globalAlpha = 0.7; blit(x, A.white(im), px, py, sc); x.globalAlpha = 1; }
      if (fist) drawWeapon();
      drawColada(x, who, px + im.width * sc * 1.05, py + im.height * sc * 0.1, L.sc, t);
    };
    wingsOn(x, t); // Sayu's, behind everybody (skillfx.js)
    team.slice().sort((a, b) => view.pk[a].sc - view.pk[b].sc).forEach(drawOne); // the ones behind first
  } else if (view.hero === 'front' && (!art || view.over)) { // view.over: him standing in front of a painted place
    const im = A.hero('standard'), sc = scaleOf(im, 1.42 * standTall(sheetOf('hero')));
    const by = (allyIn() || view.sayu ? ['ally'] : []).concat(allyIn('ally2') ? ['ally2'] : []);
    by.forEach((w, i) => {
      const a = A.hero('standard', sheetOf(w)), as = scaleOf(a, 1.42 * standTall(sheetOf(w))), axc = view.heroX + (i ? -60 : 64), fy = i ? 196 : 198;
      x.fillStyle = '#0008'; x.beginPath(); x.ellipse(axc, fy, 22, 4, 0, 0, 7); x.fill();
      blit(x, a, axc - (a.width * as) / 2, fy - a.height * as + Math.round(Math.sin(t / (i ? 510 : 470) + 2 + i)), as);
    });
    x.fillStyle = '#0008'; x.beginPath(); x.ellipse(view.heroX, 200, 26, 5, 0, 0, 7); x.fill();
    blit(x, im, view.heroX - (im.width * sc) / 2, 200 - im.height * sc + Math.round(Math.sin(t / 500)), sc);
  }
  // the ghost tearing out of a beaten body: it slips out, then rises slowly, swaying and
  // flickering, trailing smears of itself, while the street darkens around it
  if (!art && view.spirits && view.spirits.length) {
    view.spirits = view.spirits.filter((sp) => t - sp.t0 < sp.dur);
    view.spirits.forEach((sp) => {
      const k = (t - sp.t0) / sp.dur; if (k < 0) return;
      // slips out quickly (first 8%), then drifts up slowly and steadily
      const ease = Math.min(k / 0.08, 1) * 0.25 + k * 0.75, sc = scaleOf(sp.im, BOSS_SC), h = sp.im.height * sc;
      const dim = Math.min(1, k * 5, (1 - k) * 4);
      const g = x.createRadialGradient(sp.x, sp.base - h * 0.6, 20, sp.x, sp.base - h * 0.6, 260);
      g.addColorStop(0, 'rgba(20,8,30,0)'); g.addColorStop(1, `rgba(10,4,18,${0.55 * dim})`);
      x.fillStyle = g; x.fillRect(-OX, 0, W, H);
      drawAura(x, sp.x, sp.base - h * 0.5 - ease * 40, h * (1.05 + k * 0.6), t, Math.max(0, 1 - k * 2.2), k);
      drawGhost(x, sp.x, sp.base - h * 0.42 - ease * 70, 150 * Math.min(1, 0.55 + k * 4), t,
        Math.min(1, k * 6) * Math.min(1, (1 - k) * 3.5));
    });
  }
  // remembering it: the ghost hangs faintly over the scene while they talk about it
  if (view.echo) {
    const e = view.echo, a = Math.min(1, (t - e.t0) / 1500) * (e.out ? Math.max(0, 1 - (t - e.out) / 1200) : 1);
    if (a <= 0 && e.out) view.echo = null;
    else if (art) { // up in the archway, between the two of them (where it sits in the picture)
      const s = W / A.W, cy = (A.H * s - H) / 2;
      drawGhost(x, 172 * s - OX, (64 - (t - e.t0) / 700) * s - cy, 72 * s, t, a * 0.55);
    }
    else drawGhost(x, 300, 92 - (t - e.t0) / 400, 140, t, a * 0.5);
  }
  // weapon swings over whoever got hit: pop in, drift, fade
  if (view.swings && view.swings.length) {
    view.swings = view.swings.filter((sw) => t - sw.t0 < sw.dur);
    x.imageSmoothingEnabled = true;
    view.swings.forEach((sw) => {
      const k = (t - sw.t0) / sw.dur, w = 74 * (0.85 + 0.25 * Math.min(1, k * 3)), h = (w * sw.im.height) / sw.im.width;
      x.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      x.drawImage(sw.im, sw.x - w / 2 + k * 10, sw.y - h / 2 - k * 6, w, h);
    });
    x.globalAlpha = 1; x.imageSmoothingEnabled = false;
  }
  // a thrown blade: out to the target, spinning, and back to the hand
  if (view.throws && view.throws.length) {
    view.throws = view.throws.filter((th) => t - th.t0 < th.dur);
    x.imageSmoothingEnabled = true;
    view.throws.forEach((th) => {
      const k = (t - th.t0) / th.dur, e = k < 0.5 ? k * 2 : 2 - k * 2, s = e * e * (3 - 2 * e);
      const cx = th.x0 + (th.x1 - th.x0) * s, cy = th.y0 + (th.y1 - th.y0) * s - Math.sin(s * Math.PI) * (th.fly ? 6 : 18), w = th.fly ? 62 : 46, h = (w * th.im.height) / th.im.width;
      x.save(); x.translate(cx, cy);
      if (th.fly) { // Isabella's second Colada: no spin, point first at them and back, in red light
        x.rotate(Math.atan2(th.y1 - th.y0, th.x1 - th.x0) + Math.PI / 4); x.shadowColor = 'rgba(255,50,60,0.9)'; x.shadowBlur = 16;
      } else { x.rotate(k * Math.PI * 6); x.globalAlpha = 0.25; x.drawImage(th.im, -w / 2, -h / 2 + 6, w, h); }
      x.globalAlpha = 1; x.drawImage(th.im, -w / 2, -h / 2, w, h); x.restore();
    });
    x.imageSmoothingEnabled = false;
  }
  if (!art) drawCasts(x, t, false);
  drawSparks(x, t);
  if (view.last) { // a boss's last moment: everything but him goes dark
    const L = view.last, k = 1 - slowLeft() / L.ms, a = clamp(k / 0.12, 0, 1) * clamp((1 - k) / 0.25, 0, 1);
    if (k >= 1) view.last = null;
    else { x.save(); soft(x); x.globalAlpha = 0.8 * a; x.drawImage(lastVeil(), L.x - W, L.y - W, W * 2, W * 2); x.restore(); }
  }
  // rain
  x.setTransform(DPU, 0, 0, DPU, 0, 0);
  if (!art && !(view.blackout > 0.5)) airFront(x, W, H, t, airKey);
  if (view.pale) paleFront(x, W, H, t);
  if (view.memory) { // the night he can't remember: a red miasma over everything, slowly churning
    x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = view.dream || view.linger === 'thin' ? 'rgb(222,140,158)' : 'rgb(205,70,80)'; x.fillRect(0, 0, W, H); // (thinner in the dream, for the blue light, and where there's a lot to see: view.linger 'thin')
    x.globalCompositeOperation = 'screen';
    for (let i = 0; i < 4; i++) {
      const cx = W * (0.5 + 0.42 * Math.sin(t / 5200 + i * 1.7)), cy = H * (0.55 + 0.3 * Math.cos(t / 6100 + i * 2.3)), r = W * (0.35 + 0.08 * Math.sin(t / 3000 + i));
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(170,20,40,0.32)'); g.addColorStop(1, 'rgba(170,20,40,0)');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    }
    x.restore();
  }
  if (view.dream && !art) nightmareLight(x, W, H, t); // over the red, or it would drown
  if (view.dread) dreadFront(x, W, H, t);
  soreEdge(x, W, H, t);
  if (view.drain) { const k = 0.85 * ease01((t - view.drain) * OPT.speed / 42000); x.save(); x.globalCompositeOperation = 'saturation'; x.globalAlpha = k; x.fillStyle = '#808080'; x.fillRect(0, 0, W, H); x.restore(); x.fillStyle = `rgba(6,8,14,${0.42 * k})`; x.fillRect(0, 0, W, H); } // the life going out of a picture, slowly
  // the weather (weather.js): 1 a day's drizzle, 2 rain, 0 dry, or a roof over it. The picture decides; the place behind it only when there isn't one (the last place may well have been indoors)
  const here = artKey || view.scene, kind = !airKey && view.scene !== 'title' ? 0 : DRIZZLE.has(artKey) || SQUARE.has(artKey) ? 1 : here === 'home' || here === 'room' || SPLASH.has(here) || INDOOR.has(here) || dry(here) ? 0 : 2;
  weatherFront(x, W, H, t, airKey, kind, WHOLE.has(artKey));
  view.wet = sky.now > 0 ? sky.now : airKey && AIR[airKey] && (AIR[airKey].pane || AIR[airKey].wet) ? -paneRain(airKey) : 0; // for the rain you hear (boot.js): how hard, or minus how hard it is outside the window
  // the flash that starts and ends a memory, indoors as well as out (outdoors the storm's own flash shows it)
  const mt = t - (view.mflash || -1e9);
  if (mt < 900 && kind !== 2) { const f = boltAt(mt, 0.45); x.fillStyle = `rgba(255,236,236,${Math.max(0, f)})`; x.fillRect(0, 0, W, H); }
  if (view.flash > t) { x.fillStyle = `rgba(200,66,60,${0.33 * Math.min(1, (view.flash - t) / 160)})`; x.fillRect(0, 0, W, H); } // hurt: a red wash that fades
  if (view.faint) { const k = clamp((t - view.faint) / (1000 / OPT.speed), 0, 1); x.fillStyle = `rgba(6,0,4,${0.86 * k * k * (3 - 2 * k)})`; x.fillRect(0, 0, W, H); } // beaten: the dark comes up over everything
  const sk = clamp((t - snap.t0) / snap.ms, 0, 1);
  if (sk < 1) { // the shot before, fading out (or black, at the start)
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1 - sk * sk * (3 - 2 * sk);
    if (snap.cv) { x.imageSmoothingEnabled = true; x.drawImage(snap.cv, 0, 0, stage.cv.width, stage.cv.height); x.imageSmoothingEnabled = false; } else { x.fillStyle = '#000'; x.fillRect(0, 0, stage.cv.width, stage.cv.height); }
    x.globalAlpha = 1; x.setTransform(DPU, 0, 0, DPU, 0, 0);
  }
  handheld(t, artKey);
  updateTags();
}
// a companion who's gone down: knees first, then over backwards, and out of the picture
function goneDown(x, t) {
  if (!view.downs) return;
  view.downs = view.downs.filter((d) => (t - d.t0) * OPT.speed < 760);
  view.downs.forEach(({ pic: [im, px, py, sc], foot, t0 }) => {
    const k = clamp((t - t0) * OPT.speed / 760, 0, 1), w = im.width * sc, q = CALM.matches ? 0 : k * k;
    x.save(); x.globalAlpha = 1 - ease01((k - 0.35) / 0.65); x.translate(px + w * 0.4, foot); x.rotate(-0.62 * q); x.translate(-(px + w * 0.4) - 12 * q, -foot + 74 * q); blit(x, im, px, py, sc); x.restore();
  });
  x.globalAlpha = 1;
}
// knocked back, or stepping aside (combat.js nudge()): out fast, and back slowly. fall: from up there down to where they belong
function nudged(fx, t) {
  const n = fx.nudge, k = (t - n.t0) / n.ms; if (k >= 1 || k < 0) { if (k >= 1) fx.nudge = null; return [0, 0]; }
  const s = n.fall ? 1 - k * k : k < 0.22 ? ease01(k / 0.22) : 1 - ease01((k - 0.22) / 0.78); return [n.dx * s, n.dy * s];
}
// a flash of lightning over 900 ms: it comes up fast, dips, and dies away (no hard on and off)
const boltAt = (t, a) => a * Math.max(clamp(t / 60, 0, 1) * (1 - ease01((t - 60) / 170)), 0.7 * ease01((t - 150) / 90) * (1 - ease01((t - 240) / 660)));
// a flash of lightning, and the picture turns red (a memory) or back
function memory(on) { view.bolt = view.mflash = clock(); view.nextBolt = view.bolt + 12000; sfx('thunder'); view.memory = on; }
// the place itself, drawn to cover the stage however wide it is
function drawScene(x, W, H) {
  if (FIGHT_ART[view.scene]) { // a painting: drawn smoothly
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    const ok = drawArt(x, FIGHT_ART[view.scene], 0, W, H); x.imageSmoothingEnabled = false;
    if (ok) return;
  }
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H); // a place with no painting: the people on black
}
// places with a painting: one to talk (or just linger) in front of, and one to fight in
const DRIZZLE = new Set(['john_street', 'cityday', 'lantern', 'door', 'farewell', 'busstop', 'avenue', 'aff_kaz', 'burial']); // daytime pictures: a light rain, not a storm (how hard: RAIN, weather.js)
const INDOOR = new Set(['aff10_grenkov', 'aff10_isabella', 'aff10_blanche', 'aff10_kaz', 'room_night', 'room_day', 'room_grey', 'room_empty', 'past_cultist', 'past_pair', 'past_cellar', 'ilm_table', 'dream', 'dark', 'aff_winnie', 'mausoleum', 'revenant', 'parlour', 'lesson', 'ranks', 'hug', 'blanche', 'clinic', 'house', 'hinside', 'photo', 'cellar', 'cellar_dark', 'shed', 'cereal', 'missions', 'kaz', 'kazbus', 'purrsec', 'purrshop', 'bar', 'barmad', 'barbg', 'jukebox', 'truedaemon', 'aff_grenkov', 'aff_blanche', 'aff_purrsec', 'billy_cafe', 'aff_billy', 'vellhall', 'winniesign', 'library', 'library_gren', 'laundry', 'recovery', 'aftermath', 'morning', 'cassian_hall', 'gryphon', 'drama1', 'drama2', 'toilet_girl', 'stitches', 'toilet', 'oath_john', 'stacks', 'stacks_blanche', 'stacks_lady', 'irene', 'council', 'stuck', 'grenkov_tells', 'oath_sayu', 'sayusplash']);
const SQUARE = new Set(['john_rain1', 'john_rain2', 'john_photo', 'john_smile']); // drawn whole, with a dim blur of themselves either side
const WHOLE = new Set(['photo', 'trapdoor', 'drama1', 'drama2', 'townhall_walk1', 'townhall_walk2', 'townhall_walk3']); // pictures shown whole, on black, however wide the screen
// dry(k): no rain on k. The old cemetery: dry the first night (the moon is out), pouring the second
const dry = (k) => DRY.has(k) && !(k === 'cemetery' && S && S.chStep === 'cem2');
const DRY = new Set(['garden', 'market', 'market_crowd', 'purr_wave', 'market_show', 'showman', 'aff_wren', 'aff_john', 'site', 'scaffold', 'meet', 'aff_isabella', 'map_day', 'map_night', 'cemetery', 'tombs', 'cemparty', 'john_door', 'john_look', 'lantern_wet', 'cassian', 'park_crowd', 'park_lady', 'river', 'river_man', 'river_dark', 'full_pair', 'will_face', 'will_down', 'will_eyes']); // the rain has stopped (puddles, sun; the moon over the old cemetery)
const SPLASH = new Set(['splash', 'splash_kratos', 'splash_metanoia', 'splash_harmonia', 'splash_genesis', 'splash_gnosis', 'splash_apeiron', 'isabella', 'kazsplash', 'grenkovsplash', 'blanchesplash', 'winniesplash', 'johnsplash', 'sayusplash', 'grenkovfull', 'blanchefull']); // splash art behind the gear and skill menus
const TILT = { world_rise: [0.86, 0.17, 9000], will_down: [0.74, 0.3, 7000], will_eyes: [0.5, 0.47, 5000] }; // a tall picture the camera travels up: from where to where (the middle of the shot, as shares of its height), and how long it takes
const LIFT = { will_dead: 0.17 }; // (a share of the stage's height)
const ART_Y = { past_cultist: 0.2, past_pair: 0.08, past_ghosts: 0.14, john_street: 0, full_pair: 0.3, stuck: 0.75, will_face: 0.25, river_dark: 0.75, townhall_turn: 0.1, sayu_kick: 0.15, sayu_wink: 0.12, oath_sayu: 0.1, townhall: 0.6, park_crowd: 0.4, park_lady: 0, grenkov_tells: 0.05, stacks_blanche: 0, stacks_lady: 0.3, irene: 0.12, burial: 0.05, showman: 0, market_crowd: 0.62, purr_wave: 0.1, market_show: 0.6, hug: 0.05, busstop: 0.1, truedaemon: 0, missions: 0, aff_blanche: 0.05, aff_purrsec: 0.05, aff_billy: 0.1, aff_kaz: 0.15, aff_winnie: 0.1, aff_grenkov: 0.1, aff_john: 0, winniesign: 0.05, billy_cafe: 0.1, laundry: 0.05, recovery: 0.2, kazmeals: 0.15, oath_kaz: 0.05, oath_isabella: 0.1, oath_winnie: 0.2, john_look: 0, john_door: 0.7, stitches: 0.04, oath_john: 0.1 }; // where a cropped picture keeps its view (0 = top, default the middle)
const PLACE_ART = { past_cellar: 'past_cellar', townhall: 'townhall', market: 'market', stacks: 'stacks', library: 'library', lantern: 'lantern', river: 'river', hollin: 'leave', alley: 'street', parlour: 'parlour', site: 'site', avenue: 'avenue', clinic: 'clinic', house: 'hinside', yard: 'yard', garden: 'garden', cellar: 'shed', bar: 'barbg', vellhall: 'vellhall', cemetery: 'cemetery', mausoleum: 'mausoleum', lantern_wet: 'lantern_wet', cassian: 'cassian', cassian_hall: 'cassian_hall', gryphon: 'gryphon' }, FIGHT_ART = { townhall: 'townhall', market: 'market', stacks: 'stacks', alley: 'fight', site: 'site', house: 'hinside', yard: 'yard', garden: 'garden', cellar: 'shed', bar: 'barbg', cemetery: 'cemetery', mausoleum: 'mausoleum', toilet: 'toilet', lantern: 'lantern', river: 'river_dark', avenue: 'avenue', vellhall: 'vellhall', vellgate: 'vellgate', gryphon: 'gryphon' };

// somebody on a rope (D.ENEMIES .up: the Acrobat): he swings a little from somewhere above the picture, further when he's winding up, and the rope goes
// on up out of sight, made of more of the one on his sheet. Leaves the canvas turned: the caller puts it back
function hangFrom(x, e, im, sc, ey, t, falling) {
  const wind = e.st && e.st.charged ? 1 : 0; e.swing = (e.swing || 0) + (wind - (e.swing || 0)) * 0.05;
  x.save(); if (!CALM.matches) { x.translate(e.x, -40); x.rotate((Math.sin(t / 900) * (0.012 + 0.07 * e.swing)) * (1 - falling)); x.translate(-e.x, 40); }
  if (falling) return; // it's let go of him
  if (!im.rope) { const d = im.getContext('2d').getImageData(0, 3, im.width, 1).data, on = []; for (let i = 0; i < im.width; i++) if (d[i * 4 + 3] > 200) on.push(i); im.rope = [on[0], on[on.length - 1] - on[0] + 1]; }
  const [rx, rw] = im.rope, h = 18, left = e.x - (im.width * sc) / 2;
  for (let y = ey + sc; y > -40; y -= h * sc) x.drawImage(im, rx, 1, rw, h, left + rx * sc, y - h * sc, rw * sc, h * sc + 0.4);
}

// how tall everyone is. Each sheet was drawn to fill its own frame, so the pictures say nothing about it: this does (1: Kaz).
// John, Grenkov, Blanche, Kaz, the hero, Winnie, Sayu, Isabella, from tallest to shortest
const TALL = { john: 1.07, grenkov: 1.045, grenkov_full: 1.045, blanche: 1.022, blanche_full: 1.022, kaz: 1, hero: 0.978, winnie: 0.952, aoife: 0.94, isabella: 0.925 };
const tallOf = (sh, pose, base) => { const im = A.hero(pose, sh); return im && im.height ? ((TALL[sh] || TALL[sh.startsWith('hero') ? 'hero' : 'kaz']) * base) / im.height : 1; }; // what to scale a sheet by; measured on one pose, used for all of them
const fightTall = (sh) => tallOf(sh, 'c_back', 245), standTall = (sh) => tallOf(sh, 'standard', 265);
// copy a sprite into a canvas `cssH` CSS px tall, sized in CSS to match exactly. Plain art
// gets a whole number of device pixels per art pixel; finer composites (.res) and anything
// drawn smaller than 1:1 are scaled smoothly.
function pixelCanvas(c, src, cssH) {
  const dpr = window.devicePixelRatio || 1;
  let k = (cssH * dpr) / src.height;
  const smooth = src.res > 1 || k < 1;
  if (!smooth) k = Math.max(1, Math.floor(k + 0.2)); // never much past the room given
  c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
  c.style.width = c.width / dpr + 'px'; c.style.height = c.height / dpr + 'px';
  const x = c.getContext('2d'); x.imageSmoothingEnabled = smooth; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
}
