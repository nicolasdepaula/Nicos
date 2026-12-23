// Downtown Exorcist · js/game/skillfx.js
// What each skill looks like in a fight. SKILL_FX has one entry per skill (by its id in js/data.js), each with a look of its own.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// An entry: ms, how long it lasts; lead, how long after it starts the first blow lands (the fight waits for it); sfx, a sound as it starts;
//   back(x, m, c), front(x, m, c): draw it, m ms in, behind the enemies or over everyone;
//   hit [ms, draw]: drawn where a blow lands (once for each blow that does); shake: the screen jolts with the first one;
//   jolt [ms, how hard]: for the ones without a blow: the moment something heavy lands.
// c: a, whoever used it (at(): where they stand); f, the enemies aimed at; us, the whole party; n, the number of the blow; q, how much to draw (0.5 to 1).
// Everything is in the fight's own units: 216 high, the middle of the stage. At speed 2 or more, m runs faster.
const TAU = Math.PI * 2, ez = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); }, ezo = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3), seg = (m, a, b) => clamp((m - a) / (b - a), 0, 1);
const pulse = (m, a, b, c, d) => seg(m, a, b) * (1 - seg(m, c, d)); // 0, up between a and b, down between c and d

// ---- where people are
const FIST_AT = { john: { back: [112, 57], punch: [130, 36], kick: [95, 47], special: [120, 77], item: [96, 60] } };
function fistOf(sh, pose, im) { // the front hand, in the picture's own pixels
  const h = (FIST_AT[sh] || HANDS[sh] || (sh.startsWith('hero_') ? HANDS.outfit : {}))[pose];
  return h ? [h[0], h[1] < 0 ? im.height + h[1] : h[1]] : [im.width * 0.85, im.height * 0.3];
}
const at = (who) => (view.at && view.at[who]) || { x: 90, top: 60, h: 150, w: 80, y: 130, foot: 210, fist: [130, 100] }; // set as they're drawn (stage.js)
function foeAt(e) { const im = A.enemy(e.id), sc = scaleOf(im, foeSc(e)), h = im.height * sc, foot = footY(e); return { x: e.x, foot, h, w: im.width * sc, top: foot - h, y: foot - h * 0.55 }; }

// ---- wings: Sayu's angel's (assets/fx/wing.png: the left one, cut out of her splash art)
const GOLD = '255,206,90';
function wing(x, px, py, size, side, rot, a) { // px, py: where it grows from. side: 1 the left one, -1 the right. rot: up (+) and down
  const im = A.img.fx_wing; if (a <= 0 || !im || !im.width) return;
  x.save(); x.translate(px, py); x.scale(side, 1); x.rotate(rot); x.globalAlpha = Math.min(1, a); x.drawImage(im, -size, -size * 0.56, size, size); x.restore();
}
function feather(x, px, py, rot, r, a) {
  if (a <= 0) return; x.save(); x.translate(px, py); x.rotate(rot); x.globalAlpha = Math.min(1, a); x.fillStyle = '#ffd766'; x.beginPath(); x.moveTo(-r, 0); x.quadraticCurveTo(-r * 0.1, -r * 0.55, r, 0); x.quadraticCurveTo(-r * 0.1, r * 0.5, -r, 0); x.fill(); x.strokeStyle = '#fff8dc'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(-r * 1.2, 0); x.lineTo(r * 0.8, 0); x.stroke(); x.restore();
}
// n of them, thrown outwards from a spot and then drifting down
function feathers(x, px, py, r, m, ms, n, seed) {
  for (let i = 0; i < n; i++) { const u = clamp(m / ms - hsh(i + seed) * 0.12, 0, 1), an = hsh(i + seed + 1) * TAU, d = r * (0.35 + 0.65 * hsh(i + seed + 2)) * ezo(u * 1.5); feather(x, px + Math.cos(an) * d + Math.sin(u * 6 + i) * 4, py + Math.sin(an) * d * 0.8 + u * u * 40, an + u * 3, 4.5 + 4 * hsh(i + seed + 3), Math.min(1, u * 8) * (1 - u)); }
}
// once she's used an oath skill, they stay for the rest of the fight, behind everybody (from frame(), stage.js). view.wings: { who: since when }
function spread(who) { (view.wings = view.wings || {})[who] = clock(); sfx('holy'); castFx('spread', who, alive()); }
function wingsOn(x, t) {
  if (!view.wings) return;
  Object.entries(view.wings).forEach(([who, t0]) => {
    if (!view.at || !view.at[who] || !view.pk[who] || !teamOnStage().includes(who)) return;
    const p = at(who), k = ezo((t - t0) * OPT.speed / 620), up = hpOf(who) > 0 ? 1 : 0, beat = CALM.matches ? 0 : Math.sin(t / 760), fly = fxOf(who).fly ? 0.35 * Math.sin(t / 55) : 0; if (!up) return;
    x.save(); soft(x); add(x); dab(x, 'puff', GOLD, p.x, p.top + p.h * 0.36, p.h * 0.62, (0.34 + 0.05 * beat) * k); add(x, false);
    [1, -1].forEach((s) => wing(x, p.x + s * 3, p.top + p.h * 0.36, p.h * 0.72 * (0.4 + 0.6 * k), s, lerp(-1, 0.06, k) + 0.045 * beat + fly, 0.93 * k));
    if (airLevel()) for (let i = 0; i < 3; i++) { const u = (t / 3400 + hsh(i + 11)) % 1; feather(x, p.x + (hsh(i + Math.floor(t / 3400 + hsh(i + 11))) - 0.5) * p.h * 1.1 + Math.sin(u * 8 + i) * 6, p.top + 20 + u * p.h * 0.8, Math.sin(u * 8 + i) * 0.7, 4.4, Math.sin(u * Math.PI) * 0.8); }
    x.restore(); x.globalAlpha = 1;
  });
}
// Heaven's Punishment, where she is: up: how far off the ground; over: how far across to them (1: standing on their head); null once she's back
const FLY = { up: 520, down: 820, land: 1000, off: 1190, end: 1560 };
function flight(fx, t) {
  const f = fx.fly, m = (t - f.t0) * OPT.speed; if (m >= FLY.end || !B) { fx.fly = null; return null; }
  const out = { x: f.x, top: f.top, over: 0, up: 0, pose: 'special' };
  if (m < FLY.down) out.up = 330 * Math.pow(seg(m, 110, FLY.up), 2);
  else if (m < FLY.off) { out.over = 1; out.pose = 'kick'; out.up = 330 * (1 - Math.pow(seg(m, FLY.down, FLY.land), 2)); }
  else { const k = seg(m, FLY.off, FLY.end); out.over = 1 - ez(k); out.up = 34 * Math.sin(k * Math.PI); out.pose = 'back'; }
  return out;
}

// ---- the shapes they're made of
const oval = (x, col, px, py, rx, ry, w, a) => { if (a <= 0 || rx <= 0 || ry <= 0) return; x.globalAlpha = Math.min(1, a); x.strokeStyle = `rgb(${col})`; x.lineWidth = w; x.beginPath(); x.ellipse(px, py, rx, ry, 0, 0, TAU); x.stroke(); };
const poly = (x, pts, fill, a = 1) => { if (a <= 0) return; x.globalAlpha = Math.min(1, a); x.fillStyle = fill; x.beginPath(); pts.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v))); x.closePath(); x.fill(); };
const dot = (x, col, px, py, r, a) => dab(x, 'dot', col, px, py, r * 2.1, a); // (the brush is mostly glow: this makes r the size it looks)
const add = (x, on = true) => { x.globalCompositeOperation = on ? 'lighter' : 'source-over'; };
// a line of light: thin at both ends, white inside
function streak(x, x0, y0, x1, y1, w, col, a) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * w, ny = (dx / l) * w, mx = x0 + dx * 0.6, my = y0 + dy * 0.6;
  poly(x, [[x0, y0], [mx + nx, my + ny], [x1, y1], [mx - nx, my - ny]], `rgba(${col},0.7)`, a); poly(x, [[x0, y0], [mx + nx * 0.4, my + ny * 0.4], [x1, y1], [mx - nx * 0.4, my - ny * 0.4]], '#fff', a);
}
// a bit of stone, and a wall of it: courses of blocks, no two alike, with gold light in the joints. px: its middle; h: how much of it is out of the ground; lit: how bright the joints
const chip = (px, py, r, an) => [0, 1, 2, 3].map((i) => [px + Math.cos(an + i * 1.57) * r * (i % 2 ? 0.7 : 1), py + Math.sin(an + i * 1.57) * r * (i % 2 ? 1 : 0.75)]);
function wallOf(x, px, foot, w, h, seed, a = 1, lit = 1) {
  if (h <= 1 || a <= 0) return; const bh = 13, rows = Math.ceil(h / bh), top = foot - h; x.save(); x.beginPath(); x.rect(px - w, top - 8, w * 2, h + 8); x.clip();
  x.globalAlpha = Math.min(1, a); x.fillStyle = `rgb(${Math.round(lerp(120, 255, lit))},${Math.round(lerp(96, 206, lit))},${Math.round(lerp(50, 110, lit))})`; x.fillRect(px - w / 2 + 1, top + 2, w - 2, h);
  for (let r = 0; r < rows; r++) { const y = top + r * bh + (r ? 0 : 2 * hsh(seed)), split = 0.32 + 0.36 * hsh(seed + r * 3), out = (hsh(seed + r * 7) - 0.5) * 3;
    [[0, split], [split, 1]].forEach(([u0, u1], i) => { const g = hsh(seed + r * 5 + i * 11), c = [92 + 46 * g, 86 + 42 * g, 76 + 36 * g], x0 = px - w / 2 + u0 * w + out + 0.7, x1 = px - w / 2 + u1 * w + out - 0.7; x.fillStyle = `rgb(${c.map(Math.round)})`; x.fillRect(x0, y + 0.8, x1 - x0, bh - 1.6); x.fillStyle = 'rgba(255,240,205,0.3)'; x.fillRect(x0, y + 0.8, x1 - x0, 1.3); x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(x0, y + bh - 2.6, x1 - x0, 1.8); }); }
  x.restore(); x.globalAlpha = 1;
}
// a cut: a crescent, drawn from a0 round to a1 as k goes from 0 to 1
function crescent(x, px, py, r, a0, a1, k, w, col, a) {
  const e = a0 + (a1 - a0) * ezo(k), n = 14, out = [], inn = [];
  for (let i = 0; i <= n; i++) { const u = i / n, an = a0 + (e - a0) * u, t = Math.sin(u * Math.PI) * w; out.push([px + Math.cos(an) * (r + t * 0.4), py + Math.sin(an) * (r + t * 0.4)]); inn.unshift([px + Math.cos(an) * (r - t), py + Math.sin(an) * (r - t)]); }
  poly(x, out.concat(inn), `rgba(${col},0.9)`, a); poly(x, out.concat(inn.map(([u, v], i) => [lerp(out[n - i][0], u, 0.26), lerp(out[n - i][1], v, 0.26)])), '#fff', a * 0.95);
}
// a burst: n thin rays of light and a soft flash in the middle
function burst(x, px, py, r, n, k, col, a, seed = 0) {
  const o = ezo(k), f = (1 - k) * a;
  dab(x, 'puff', col, px, py, r * (0.5 + 0.6 * o), f * 0.9);
  for (let i = 0; i < n; i++) { const an = (i / n) * TAU + seed + hsh(i + seed) * 0.5, r1 = r * (0.55 + 0.6 * hsh(i + 3 + seed)) * o; streak(x, px + Math.cos(an) * r1 * 0.35, py + Math.sin(an) * r1 * 0.35, px + Math.cos(an) * r1, py + Math.sin(an) * r1, (r / 24) * (1 - k) + 0.4, col, f); }
}
const star = (x, px, py, r, col, a, rot = 0) => { const p = []; for (let i = 0; i < 8; i++) { const an = rot + (i / 8) * TAU, q = i % 2 ? r * 0.28 : r; p.push([px + Math.cos(an) * q, py + Math.sin(an) * q]); } poly(x, p, `rgb(${col})`, a); };
const dark = (x, a, col = '4,2,12') => { if (a > 0) { x.globalAlpha = 1; x.fillStyle = `rgba(${col},${Math.min(1, a)})`; x.fillRect(-OX - 40, -40, SW + 80, A.H + 80); } };
// flames licking up from a spot
function flames(x, px, py, r, h, t, a, n) {
  for (let i = 0; i < n; i++) { const p = (t / (420 + 260 * hsh(i)) + hsh(i + 4)) % 1; dab(x, 'puff', p < 0.35 ? '255,225,130' : p < 0.7 ? '255,140,40' : '220,50,20', px + (hsh(i + 8) - 0.5) * r * 1.4 * (1 - p * 0.6) + Math.sin(p * 7 + i) * r * 0.16, py - p * h, r * (0.62 - 0.4 * p), a * Math.sin(Math.min(1, p * 1.25 + 0.15) * Math.PI)); }
}
// one brick of a wall (Grenkov's), with its light edge
function brick(x, px, py, w, h, i, a) {
  const c = ['#8a4a38', '#9a5540', '#7c4234', '#a4644c', '#86756a'][Math.floor(hsh(i + 2) * 5)];
  x.globalAlpha = a; x.fillStyle = '#1a1014'; x.fillRect(px - 0.7, py - 0.7, w + 1.4, h + 1.4); x.fillStyle = c; x.fillRect(px, py, w, h); x.fillStyle = 'rgba(255,225,180,0.28)'; x.fillRect(px, py, w, 1); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(px, py + h - 1.2, w, 1.2);
}
const WALL = { cols: 4, rows: 9, w: 18, h: 11 };
function brickWall(x, px, foot, up, a) { // up: how many of its rows are up (0 to 1); each brick drops into place
  for (let r = 0; r < WALL.rows; r++) for (let c = 0; c < WALL.cols + (r % 2); c++) {
    const i = r * 5 + c, k = clamp(up * (WALL.rows + 3) - r - hsh(i) * 1.6, 0, 1); if (k <= 0) continue;
    const half = r % 2 && (c === 0 || c === WALL.cols), w = half ? WALL.w / 2 - 0.7 : WALL.w - 1.4, bx = px + (r % 2 ? (c ? c * WALL.w - WALL.w / 2 : 0) : c * WALL.w);
    brick(x, bx, foot - (r + 1) * WALL.h * ezo(k) + (1 - ezo(k)) * 8, w, WALL.h - 1.4, i, a * k);
  }
}
// the round window of coloured glass (Gnosis): twelve petals and a ring of small panes, on lead
const GLASS = ['225,60,70', '60,110,230', '245,190,70', '70,180,120', '170,90,220', '240,130,60'];
function roseWindow(x, px, py, r, rot, a, open = 1) {
  if (a <= 0) return; x.save(); x.translate(px, py); x.rotate(rot); x.scale(open, open); add(x); x.globalAlpha = a;
  const pane = (r0, r1, a0, a1, i) => { x.fillStyle = `rgba(${GLASS[i % 6]},0.75)`; x.beginPath(); x.arc(0, 0, r1, a0, a1); x.arc(0, 0, r0, a1, a0, true); x.closePath(); x.fill(); };
  for (let i = 0; i < 12; i++) { const u = (i / 12) * TAU, g = 0.035; pane(r * 0.24, r * 0.66, u + g, u + TAU / 12 - g, i); pane(r * 0.7, r, u + g + 0.26, u + TAU / 12 - g + 0.26, i + 2); }
  x.fillStyle = 'rgba(255,240,200,0.9)'; x.beginPath(); x.arc(0, 0, r * 0.19, 0, TAU); x.fill();
  add(x, false); x.strokeStyle = 'rgba(20,12,28,0.85)'; x.lineWidth = 1.6; [0.22, 0.68, 1.02].forEach((k) => { x.beginPath(); x.arc(0, 0, r * k, 0, TAU); x.stroke(); });
  x.restore();
}
// a hound made of smoke, jumping to the right (the churchyard grim): its outline, about 2.4 wide, nose at 1.2
const HOUND = [[-1.3, -0.25], [-0.85, -0.28], [-0.35, -0.36], [0.2, -0.42], [0.46, -0.56], [0.52, -0.92], [0.66, -0.7], [0.74, -0.95], [0.84, -0.64], [1.2, -0.46], [1.22, -0.36], [0.94, -0.33], [1.1, -0.18], [0.78, -0.17], [0.62, -0.04], [0.66, 0.1], [1, 0.24], [1.32, 0.3], [1.28, 0.4], [0.9, 0.4], [0.4, 0.2], [0, 0.04], [-0.42, 0.04], [-0.66, 0.26], [-1.05, 0.46], [-1.32, 0.5], [-1.28, 0.4], [-0.98, 0.24], [-0.9, -0.02], [-1.0, -0.12]];
const eye = (x, px, py, w, open, col, a) => { if (open <= 0.02) return; dab(x, 'puff', col, px, py, w * 1.5, a * 0.8); poly(x, [[px - w, py - w * 0.18], [px - w * 0.2, py - w * 0.4 * open], [px + w, py + w * 0.28], [px + w * 0.1, py + w * 0.4 * open]], `rgb(${col})`, a); poly(x, [[px - w * 0.18, py - w * 0.3 * open], [px + w * 0.14, py - w * 0.2 * open], [px + w * 0.12, py + w * 0.32 * open], [px - w * 0.12, py + w * 0.26 * open]], '#fff', a * 0.9); };
// an open eye looking at you (Insanity)
function stare(x, px, py, r, open, a) {
  if (open <= 0.03 || a <= 0) return; x.save(); x.translate(px, py); x.globalAlpha = a; x.beginPath(); x.moveTo(-r, 0); x.quadraticCurveTo(0, -r * open * 1.2, r, 0); x.quadraticCurveTo(0, r * open * 1.2, -r, 0); x.closePath(); x.fillStyle = '#efe6ff'; x.fill(); x.strokeStyle = '#1a0a28'; x.lineWidth = 1.2; x.stroke(); x.clip();
  x.fillStyle = '#8a3fd6'; x.beginPath(); x.arc(0, 0, r * 0.46, 0, TAU); x.fill(); x.fillStyle = '#10041a'; x.beginPath(); x.arc(0, 0, r * 0.2, 0, TAU); x.fill(); x.restore();
}
// the middle of the enemies, and how wide they stand
const crowd = (c) => { const f = c.f.length ? c.f : view.enemies.map(foeAt); const xs = f.map((e) => e.x); return { x: xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 290, w: xs.length ? Math.max(...xs) - Math.min(...xs) + 90 : 120, top: Math.min(...f.map((e) => e.top), 120), foot: Math.max(...f.map((e) => e.foot), 170) }; };
const lerp = (a, b, k) => a + (b - a) * k;

const SKILL_FX = {
  // ================ the hero's oaths
  // Kratos. The grim jumps out of the dark at them, and bites
  hound: { ms: 1000, lead: 470, sfx: 'swish', shake: 6, front(x, m, c) {
    const f = c.f[0], a = c.a, p = ez(m / 470), y0 = a.foot - 62, X = (u) => lerp(a.x + 6, f.x - 20, u), Y = (u) => lerp(y0, f.y + 4, u) - Math.sin(u * Math.PI) * 36, px = X(p), py = Y(p), sc = 47;
    if (m < 620) {
      const al = 1 - seg(m, 470, 620);
      for (let i = 0; i < 18 * c.q; i++) { const u = Math.max(0, p - i * 0.045); dab(x, 'puff', i % 3 ? '14,6,20' : '110,14,26', X(u) - 26 + Math.sin(i * 2 + m / 90) * 7, Y(u) - 4 + Math.cos(i * 3) * 10, 30 - i, al * (i % 3 ? 0.85 : 0.5) * seg(m, 0, 90)); }
      const an = -0.32 + 0.55 * p; x.save(); x.translate(px, py); x.rotate(an); x.scale(sc, sc); poly(x, HOUND, '#0a0610', al * seg(m, 0, 100)); x.globalAlpha = al * 0.85; x.strokeStyle = '#d02a36'; x.lineWidth = 0.028; x.lineJoin = 'round'; x.stroke(); x.restore();
      add(x); const ex = px + (0.86 * Math.cos(an) + 0.53 * Math.sin(an)) * sc, ey = py + (0.86 * Math.sin(an) - 0.53 * Math.cos(an)) * sc; dot(x, '255,40,40', ex, ey, 5, al); streak(x, ex - 34, ey + 8, ex, ey, 2, '255,50,50', al * 0.9); add(x, false);
    }
  }, hit: [460, (x, m, f) => { // the jaws close
    const k = ez(seg(m, 0, 110)), a = 1 - seg(m, 230, 460), g = (1 - k) * 28, w = 36; x.save(); x.translate(f.x, f.y);
    [-1, 1].forEach((s) => { const Yj = (u) => s * (g + 15 - 11 * u * u); x.globalAlpha = a * 0.92; x.fillStyle = '#3a060c'; x.beginPath(); for (let i = -8; i <= 8; i++) x.lineTo((i / 8) * w, Yj(i / 8)); for (let i = 8; i >= -8; i--) x.lineTo((i / 8) * w * 1.08, Yj(i / 8) + s * 8 * (1.1 - (i / 8) ** 2)); x.closePath(); x.fill();
      for (let i = 0; i < 8; i++) { const u = (i - 3.5) / 4.1, h = i === 1 || i === 6 ? 19 : 11, y = Yj(u) + s * 1.5; poly(x, [[u * w - 4.6, y], [u * w + 4.6, y], [u * w * 0.97, y - s * h]], '#fbf4ea', a); } });
    x.restore(); add(x); if (m > 90) burst(x, f.x, f.y, 62, 11, seg(m, 90, 460), '255,40,45', 1, 2); add(x, false);
  }] },
  // two red eyes open in the dark over one of them, and a ring closes round its feet
  omen: { ms: 1450, sfx: 'slowmo', jolt: [420, 4], back(x, m, c) {
    const f = c.f[0], a = pulse(m, 0, 250, 1100, 1450); if (!f) return; const y = Math.max(24, f.top - 6), k = ezo(seg(m, 80, 520)), s = 46 * (0.7 + 0.3 * k);
    dark(x, a * 0.62, '10,0,6'); for (let i = 0; i < 14; i++) dab(x, 'puff', i % 4 ? '8,2,12' : '70,6,18', f.x + Math.cos(i * 0.9 + m / 900) * 48, y + 18 + Math.sin(i * 1.7) * 34, 44, a * 0.6);
    x.save(); x.translate(f.x, y + 14); x.scale(s, s); const HEAD = [[-0.62, -0.2], [-0.98, -1.28], [-0.36, -0.72], [0.36, -0.72], [0.98, -1.28], [0.62, -0.2], [0.74, 0.3], [0.4, 0.86], [0.3, 1.5], [-0.3, 1.5], [-0.4, 0.86], [-0.74, 0.3]]; // the grim's head, looking down at them over their shoulders
    poly(x, HEAD, '#07030b', a * k * 0.95); x.globalAlpha = a * k * 0.85; x.strokeStyle = '#b01c2c'; x.lineWidth = 0.04; x.lineJoin = 'round'; x.beginPath(); [11, 0, 1, 2, 3, 4, 5, 6].forEach((i) => x.lineTo(...HEAD[i])); x.stroke(); x.restore();
  }, front(x, m, c) {
    const f = c.f[0]; if (!f) return; const a = pulse(m, 150, 350, 1100, 1450), o = ez(seg(m, 260, 440)) * (Math.abs(m - 860) < 45 ? 0.15 : 1), y = Math.max(16, f.top - 16);
    add(x); x.save(); x.translate(f.x, y); eye(x, -17, 0, 13, o, '255,40,40', a); x.scale(-1, 1); eye(x, -17, 0, 13, o, '255,40,40', a); x.restore();
    const r = 78 - 36 * ezo(seg(m, 250, 700)); oval(x, '255,50,50', f.x, f.foot, r, r * 0.22, 2.4, a); oval(x, '255,90,70', f.x, f.foot, r * 0.8, r * 0.17, 1, a); dab(x, 'puff', '255,30,40', f.x, f.foot, r, 0.35 * a);
    for (let i = 0; i < 10; i++) { const an = (i / 10) * TAU + m / 900; streak(x, f.x + Math.cos(an) * r, f.foot + Math.sin(an) * r * 0.22, f.x + Math.cos(an) * r * 0.55, f.foot + Math.sin(an) * r * 0.12, 1.4, '255,60,60', a); }
    for (let i = 0; i < 12 * c.q; i++) { const u = (m / 1100 + hsh(i)) % 1; dot(x, '255,60,50', f.x + (hsh(i + 2) - 0.5) * 80, f.foot - u * f.h * 0.8, 1.8, Math.sin(u * Math.PI) * a * 0.8); } add(x, false);
  } },
  // Metanoia. Stone (it stays on him: see stoneOn()): chips and grit fly up as it closes over him
  stone: { ms: 1250, sfx: 'wall', jolt: [560, 7], front(x, m, c) {
    const a = c.a, gs = ['#8f9298', '#6d7076', '#b4b7bc'], bit = (px, py, s, an, i, al) => { x.save(); x.translate(px, py); x.rotate(an); poly(x, [[-s, -s * 0.6], [s * 0.7, -s], [s, s * 0.7], [-s * 0.6, s]], gs[i % 3], al); poly(x, [[-s, -s * 0.6], [s * 0.7, -s], [s * 0.5, -s * 0.6], [-s * 0.7, -s * 0.3]], '#dfe2e8', al * 0.7); x.restore(); };
    for (let i = 0; i < 34 * c.q; i++) { const y = a.foot - (i / 34) * a.h * 0.96, t0 = (i / 34) * 380, k = seg(m, t0, t0 + 190), an = hsh(i) * TAU, d = 74 * (1 - ez(k)); if (k > 0 && k < 1) bit(a.x + (hsh(i + 1) - 0.5) * a.w * 0.7 + Math.cos(an) * d, y + Math.sin(an) * d * 0.6, 3 + 4 * hsh(i + 4), (1 - k) * 5 + i, i, k); } // slabs of it fly in, from the feet up
    const u = m - 540; if (u > 0) for (let i = 0; i < 26 * c.q; i++) { const k = u / (420 + 260 * hsh(i)), an = -Math.PI * (0.05 + 0.9 * hsh(i + 1)), v = 40 + 62 * hsh(i + 2); if (k < 1) bit(a.x + Math.cos(an) * v * ezo(k), a.y + 14 + Math.sin(an) * v * ezo(k) + 74 * k * k, 1.6 + 2.8 * hsh(i + 4), k * 6 + i, i, 1 - k); } // ...and it sets, with a crack
    const y = a.foot - ez(m / 540) * a.h; add(x); dab(x, 'puff', '210,215,225', a.x, y, a.w * 0.62, 0.7 * (1 - seg(m, 480, 640))); const g = seg(m, 540, 1000); oval(x, '225,232,245', a.x, Math.min(210, a.foot - 4), 70 * ezo(g), 14 * ezo(g), 5 * (1 - g) + 0.3, g > 0 ? 1 - g : 0); if (g > 0) burst(x, a.x, a.y + 10, 70, 12, g, '215,225,245', 0.8, 3); add(x, false);
    for (let i = 0; i < 8 * c.q; i++) { const k = seg(m, 540, 1200); dab(x, 'puff', '150,152,160', a.x + (i % 2 ? 1 : -1) * (14 + 62 * ezo(k) * hsh(i + 3)), Math.min(212, a.foot) - 5 - 14 * k * hsh(i), 14 + 16 * k, k > 0 ? 0.55 * (1 - k) : 0); }
  } },
  // rain out of a gargoyle's mouth: a great jet of blessed water
  spout: { ms: 1150, lead: 380, sfx: 'swish', shake: 9, back(x, m, c) { // it's raining harder where it's going
    const f = c.f[0], a = pulse(m, 0, 200, 760, 1150); dark(x, 0.4 * a, '2,8,26'); x.lineWidth = 1; x.strokeStyle = 'rgba(150,200,255,0.75)'; for (let i = 0; i < 30 * c.q; i++) { const u = (m / (230 + 110 * hsh(i)) + hsh(i + 1)) % 1, px = f.x + (hsh(i + 2) - 0.5) * 170, py = -20 + u * (f.foot + 20); x.globalAlpha = a * 0.8; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 4, py + 17); x.stroke(); }
  }, front(x, m, c) {
    const f = c.f[0], [x0, y0] = c.a.fist, r = ezo(seg(m, 170, 380)), a1 = 1 - seg(m, 800, 1040), x1 = lerp(x0, f.x, r), y1 = lerp(y0, f.y, r);
    for (let i = 0; i < 26 * c.q; i++) { const k = seg(m, i * 7, 190 + i * 7), an = i * 2.4, d = (1 - k) * 74; if (k > 0 && k < 1) dot(x, '120,190,255', x0 + Math.cos(an) * d, y0 + Math.sin(an) * d - (1 - k) * 20, 3.2, k); }
    if (m < 420) { add(x); dab(x, 'puff', '90,160,255', x0, y0, 40 * ezo(seg(m, 0, 200)), 0.9 * (1 - seg(m, 300, 420))); add(x, false); }
    if (m > 170 && a1 > 0) { [[23, 'rgba(24,70,170,0.72)'], [15, 'rgba(84,160,250,0.9)'], [7, '#f2fbff']].forEach(([w, col], j) => {
      const up = [], dn = []; for (let i = 0; i <= 24; i++) { const u = i / 24, px = lerp(x0, x1, u), py = lerp(y0, y1, u) - Math.sin(u * Math.PI) * 18, wv = w * (0.3 + 0.85 * u) * (0.35 + 0.65 * a1) + Math.sin(u * 13 - m / 28 + j) * 2.2; up.push([px, py - wv]); dn.unshift([px, py + wv]); } poly(x, up.concat(dn), col, a1); });
      x.strokeStyle = 'rgba(235,248,255,0.85)'; x.lineWidth = 1.2; for (let s = 0; s < 3; s++) { x.globalAlpha = a1 * 0.8; x.beginPath(); for (let i = 0; i <= 18; i++) { const u = i / 18; x.lineTo(lerp(x0, x1, u), lerp(y0, y1, u) - Math.sin(u * Math.PI) * 18 + Math.sin(u * 16 - m / 38 + s * 2.1) * (3 + 11 * u)); } x.stroke(); } // threads of it, twisting
      for (let i = 0; i < 12; i++) { const an = hsh(i + Math.floor(m / 50)) * TAU, d = 15 * hsh(i + 2 + Math.floor(m / 50)); dab(x, 'puff', '235,248,255', x1 + Math.cos(an) * d, y1 + Math.sin(an) * d * 1.3, 25, 0.8 * a1); } }
  }, hit: [780, (x, m, f, c) => { // the splash, with gold in it: it's holy water
    const k0 = ezo(m / 260), a0 = 1 - seg(m, 260, 700); for (let i = 0; i < 11; i++) { const u = (i - 5) / 5, h = (74 - 34 * Math.abs(u)) * k0 * (0.7 + 0.5 * hsh(i)); poly(x, [[f.x + u * 26 - 6, f.foot + 3], [f.x + u * 26 + 6, f.foot + 3], [f.x + u * 58, f.foot - h]], i % 2 ? 'rgba(110,180,255,0.7)' : 'rgba(225,244,255,0.85)', a0); } // a crown of it, off the ground
    for (let i = 0; i < 52 * c.q; i++) { const u = m / 1000, an = -Math.PI * (0.06 + 0.88 * hsh(i)), v = 90 + 180 * hsh(i + 3), gold = i % 3 === 0; dot(x, gold ? '255,210,90' : '150,210,255', f.x + Math.cos(an) * v * u, f.y + Math.sin(an) * v * u + 300 * u * u, gold ? 3.6 : 2.4 + 2.6 * hsh(i + 5), 1 - m / 780); }
    add(x); dab(x, 'puff', '120,190,255', f.x, f.y, 76, 0.7 * (1 - m / 520)); add(x, false);
    oval(x, '190,230,255', f.x, f.y, 10 + 66 * ezo(m / 420), 8 + 50 * ezo(m / 420), 4 * (1 - m / 420) + 0.4, 1 - m / 420); [0, 150].forEach((d) => { const k = seg(m, d, 560 + d); oval(x, '150,210,255', f.x, f.foot, 92 * ezo(k), 19 * ezo(k), 3 * (1 - k) + 0.4, 1 - k); });
  }] },
  // Harmonia. One stroke of a great bell over their heads, and the sound rolls out in rings
  toll: { ms: 1350, lead: 460, sfx: 'swish', shake: 9, front(x, m, c) {
    const g = crowd(c), y = 34, a = pulse(m, 0, 220, 950, 1350), sw = m < 460 ? -0.5 * ez(m / 460) * (1 - seg(m, 330, 460) * 2.2) : 0.6 * Math.exp(-(m - 460) / 420) * Math.cos((m - 460) / 150);
    x.save(); x.translate(g.x, y - 30); x.rotate(sw); add(x); dab(x, 'puff', '255,205,90', 0, 34, 66, a * 0.6); add(x, false); x.globalAlpha = a * 0.92;
    const b = x.createLinearGradient(-26, 0, 26, 0); b.addColorStop(0, '#8a5a18'); b.addColorStop(0.35, '#ffe6a0'); b.addColorStop(0.6, '#e8b040'); b.addColorStop(1, '#7a4a12');
    x.fillStyle = b; x.strokeStyle = '#3a2208'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-6, 4); x.quadraticCurveTo(-19, 8, -20, 32); x.quadraticCurveTo(-21, 48, -31, 56); x.lineTo(31, 56); x.quadraticCurveTo(21, 48, 20, 32); x.quadraticCurveTo(19, 8, 6, 4); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#5a360e'; x.beginPath(); x.arc(-sw * 24, 60, 6, 0, TAU); x.fill(); x.strokeStyle = 'rgba(70,40,10,0.7)'; x.beginPath(); x.moveTo(-24, 47); x.lineTo(24, 47); x.moveTo(-20, 28); x.lineTo(20, 28); x.stroke(); x.restore();
    add(x); for (let i = 0; i < 4; i++) { const k = seg(m, 460 + i * 130, 1050 + i * 130); if (k > 0 && k < 1) oval(x, '255,215,110', g.x, y + 26, 20 + 210 * ezo(k), 10 + 100 * ezo(k), 5 * (1 - k) + 0.6, (1 - k) * 0.95); } add(x, false);
  }, hit: [420, (x, m, f) => { add(x); oval(x, '255,235,170', f.x, f.y, 14 + 26 * ezo(m / 420), 14 + 40 * ezo(m / 420), 2.4, 1 - m / 420); dab(x, 'puff', '255,205,90', f.x, f.y, 44, 0.8 * (1 - m / 420)); add(x, false); }] },
  // the bell that calls everyone home: evening light comes down over the party, and feathers with it
  angelus: { ms: 1700, sfx: 'bell', front(x, m, c) {
    const a = pulse(m, 0, 350, 1150, 1700), shaft = brush('puff', '255,214,120'); add(x);
    c.us.forEach((p, j) => { x.save(); x.translate(p.x + 16, p.foot * 0.42); x.rotate(0.13); x.globalAlpha = a * 0.85; x.drawImage(shaft, -34, -p.foot * 0.72, 68, p.foot * 1.5); x.globalAlpha = a * 0.6; x.drawImage(shaft, -13, -p.foot * 0.75, 26, p.foot * 1.5); x.restore(); const r = 48 * ezo(seg(m, 150 + j * 90, 750 + j * 90)); oval(x, '255,220,120', p.x, Math.min(210, p.foot - 4), r, r * 0.2, 2.2, a); });
    add(x, false); for (let i = 0; i < 20 * c.q; i++) { const p = c.us[i % c.us.length], k = seg(m, 40 + hsh(i) * 600, 1080 + hsh(i) * 600), px = p.x + (hsh(i + 2) - 0.5) * 96 + Math.sin(k * 8 + i) * 10, py = -8 + k * (p.foot - 10); x.save(); x.translate(px, py); x.rotate(Math.sin(k * 8 + i) * 0.8); x.globalAlpha = Math.sin(k * Math.PI); x.fillStyle = i % 3 ? '#fff6dc' : '#ffdf8a'; x.beginPath(); x.ellipse(0, 0, 6.6, 1.9, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(190,140,60,0.8)'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(-6, 0); x.lineTo(6, 0); x.stroke(); x.restore(); }
  } },
  // Genesis. The yew grows up round the party: branches out of the ground, leaf by leaf
  bough: { ms: 1900, sfx: 'creak', back(x, m, c) { // green light coming down through the leaves
    const a = pulse(m, 200, 700, 1350, 1900), xs = c.us.map((p) => p.x), shaft = brush('puff', '150,235,120'); dark(x, 0.3 * a, '2,14,4'); add(x); xs.forEach((px, j) => { x.save(); x.translate(px + 10, 96); x.rotate(0.16); x.globalAlpha = 0.5 * a * (0.8 + 0.2 * Math.sin(m / 190 + j)); x.drawImage(shaft, -26, -130, 52, 260); x.restore(); }); add(x, false);
  }, front(x, m, c) {
    const a = 1 - seg(m, 1450, 1900), xs = c.us.map((p) => p.x), x0 = Math.min(...xs) - 40, x1 = Math.max(...xs) + 66, g = ezo(seg(m, 0, 850));
    const limb = (bx, by, dx, dy, bend, n, s0, big = 1) => { let px = bx, py = by; for (let i = 0; i < n; i++) { const u = (i + 1) / n; if (u > g * 1.05) break; const nx = bx + dx * u + Math.sin(u * 3 + bend) * 8, ny = by + dy * u - Math.sin(u * Math.PI) * bend * 9; x.globalAlpha = a; x.strokeStyle = '#3a2618'; x.lineWidth = (6 * (1 - u) + 1.4) * big; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny;
      for (let j = 0; j < 5; j++) { const k = clamp((g - u) * 5 - j * 0.3, 0, 1), an = s0 + i * 1.3 + j * 1.26 + 0.06 * Math.sin(m / 240 + i), l = 9.5 * k * big; if (l < 1) continue; x.save(); x.translate(nx, ny); x.rotate(an); x.fillStyle = ['#2f6b2c', '#3f8a36', '#24541f', '#5aa648', '#1c4419'][(i + j) % 5]; x.beginPath(); x.ellipse(l, 0, l, l * 0.3, 0, 0, TAU); x.fill(); x.restore(); }
      if (i % 4 === 2) { const k = clamp((g - u) * 5 - 1, 0, 1); x.fillStyle = '#d8202e'; x.beginPath(); x.arc(nx + 3, ny + 5, 2.6 * k, 0, TAU); x.fill(); } } }; // (a berry, here and there)
    limb(x0, 222, 4, -196, 1, 13, 0, 1.1); limb(x0 + 2, 30, x1 - x0 + 6, -8, 1.8, 20, 2, 1.15); limb(x0 + 30, 26, (x1 - x0) * 0.5, 14, -0.8, 10, 4, 0.8); limb(x1 + 4, 224, 6, -118, -1.4, 9, 1); limb(x0 + 8, 217, (x1 - x0) * 0.92, -7, 1.2, 15, 3); // over their heads, up both sides, and along the ground
    for (let i = 0; i < 16 * c.q; i++) { const u = seg(m, 420 + hsh(i) * 620, 1200 + hsh(i) * 690); if (u <= 0 || u >= 1) continue; x.save(); x.translate(lerp(x0, x1, hsh(i + 5)) + Math.sin(u * 8 + i) * 9, 26 + u * 176); x.rotate(u * 6 + i); x.globalAlpha = Math.sin(u * Math.PI) * a; x.fillStyle = i % 3 ? '#5aa648' : '#8fd06a'; x.beginPath(); x.ellipse(0, 0, 5.4, 1.8, 0, 0, TAU); x.fill(); x.restore(); }
    add(x); for (let i = 0; i < 24 * c.q; i++) { const k = (m / 1100 + hsh(i)) % 1; dot(x, '150,240,120', lerp(x0, x1, hsh(i + 1)) + Math.sin(k * 7 + i) * 5, 212 - k * 150, 2.6, Math.sin(k * Math.PI) * a); } c.us.forEach((p, j) => { dab(x, 'puff', '110,220,90', p.x, p.y, 62, 0.42 * Math.sin(seg(m, 200, 1700) * Math.PI)); const r = seg(m, 520 + j * 110, 1200 + j * 110); oval(x, '150,240,120', p.x, Math.min(210, p.foot - 4), 52 * ezo(r), 10 * ezo(r), 3 * (1 - r) + 0.4, r > 0 ? 1 - r : 0); }); add(x, false);
  } },
  // a handful of red berries; where they burst, it's poison
  berries: { ms: 1500, lead: 430, sfx: 'swish', shake: 4, front(x, m, c) {
    const f = c.f[0], [x0, y0] = c.a.fist; for (let i = 0; i < 9; i++) { const k = seg(m, i * 22, 400 + i * 20); if (k <= 0 || k >= 1) continue; const at0 = (u) => [lerp(x0, f.x + (hsh(i) - 0.5) * 34, u), lerp(y0, f.y + (hsh(i + 5) - 0.5) * 50, u) - Math.sin(u * Math.PI) * (38 + 16 * hsh(i + 2))], [px, py] = at0(k), [qx, qy] = at0(Math.max(0, k - 0.14));
      add(x); streak(x, qx, qy, px, py, 3, '255,60,60', 0.6); add(x, false); x.globalAlpha = 1; x.fillStyle = '#4a0610'; x.beginPath(); x.arc(px, py, 5.6, 0, TAU); x.fill(); x.fillStyle = '#d8202e'; x.beginPath(); x.arc(px, py, 4.6, 0, TAU); x.fill(); x.fillStyle = '#ffb0a8'; x.beginPath(); x.arc(px - 1.5, py - 1.6, 1.3, 0, TAU); x.fill(); }
  }, hit: [1070, (x, m, f, c) => {
    add(x); burst(x, f.x, f.y, 70, 12, m / 380, '255,60,70', 0.9, 2); add(x, false);
    for (let i = 0; i < 24 * c.q; i++) { const k = ezo(seg(m, 0, 300)), an = hsh(i) * TAU, r = (18 + 50 * hsh(i + 2)) * k; x.globalAlpha = 1 - seg(m, 260, 600); x.fillStyle = i % 2 ? '#a3121f' : '#e2404a'; x.beginPath(); x.arc(f.x + Math.cos(an) * r, f.y + Math.sin(an) * r + 46 * (m / 700) ** 2, 2.6 + 3.6 * hsh(i + 4), 0, TAU); x.fill(); }
    for (let i = 0; i < 16 * c.q; i++) { const k = seg(m, 60 + i * 28, 680 + i * 26), an = i * 0.7 + m / 420; dab(x, 'puff', i % 3 ? '78,160,50' : '120,50,160', f.x + Math.cos(an) * 34 * (0.5 + k), f.y + 40 - k * 78, 22 + 22 * k, 0.95 * Math.sin(k * Math.PI)); } // the poison winds its way up them
    for (let i = 0; i < 12 * c.q; i++) { const k = seg(m, 160 + i * 42, 760 + i * 30); if (k > 0 && k < 1) { const px = f.x + (hsh(i + 7) - 0.5) * 66 + Math.sin(k * 9 + i) * 3, py = f.y + 40 - k * 84, r = 2.4 + 2.8 * hsh(i); oval(x, '200,250,140', px, py, r, r, 1.1, Math.sin(k * Math.PI)); dot(x, '235,255,200', px - r * 0.3, py - r * 0.3, 0.8, Math.sin(k * Math.PI)); } }
    const g = seg(m, 120, 900); oval(x, '130,210,70', f.x, f.foot, 66 * ezo(g), 13 * ezo(g), 3 * (1 - g) + 0.4, g > 0 ? 1 - g : 0);
  }] },
  // Gnosis. A great round window turns behind them, and its colours fall on every one
  rose: { ms: 1800, sfx: 'mirror', back(x, m, c) {
    const g = crowd(c), a = pulse(m, 0, 350, 1300, 1800); dark(x, a * 0.35); roseWindow(x, g.x, 82, 78, m / 5200, a * 0.95, 0.7 + 0.3 * ezo(m / 500));
  }, front(x, m, c) {
    const g = crowd(c), a = pulse(m, 300, 600, 1300, 1800); add(x); c.f.forEach((f, j) => { for (let i = 0; i < 3; i++) { const col = GLASS[(j * 2 + i) % 6], u = f.x - 22 + i * 22, s = g.x + (i - 1) * 24; const l = x.createLinearGradient(0, 60, 0, f.foot); l.addColorStop(0, `rgba(${col},0)`); l.addColorStop(0.5, `rgba(${col},0.34)`); l.addColorStop(1, `rgba(${col},0.1)`); poly(x, [[s - 7, 60], [s + 7, 60], [u + 13, f.foot + 3], [u - 13, f.foot + 3]], l, a); x.globalAlpha = a * 0.6; x.fillStyle = `rgb(${col})`; x.beginPath(); x.ellipse(u, f.foot + 2, 13, 3.4, 0, 0, TAU); x.fill(); } }); add(x, false);
  } },
  // ...and the window breaks over one of them: four shards, one for each blow
  shatter: { ms: 1300, lead: 330, sfx: 'glass', shake: 5, back(x, m) { dark(x, 0.42 * pulse(m, 0, 180, 700, 1250), '8,4,22'); }, front(x, m, c) {
    const f = c.f[0], y = Math.max(34, f.top - 4), a = pulse(m, 0, 140, 300, 420); if (m > 290) { add(x); burst(x, f.x, y, 110, 18, seg(m, 290, 760), '235,230,255', 1, 4); add(x, false); } roseWindow(x, f.x, y, 40, 0.2, a, 0.6 + 0.4 * ezo(m / 200));
    if (m > 200) for (let i = 0; i < 34 * c.q; i++) { const k = seg(m, 300, 900 + 340 * hsh(i + 8)), an = hsh(i) * TAU, r = 20 + 96 * hsh(i + 3) * ezo(k), s = 3 + 6 * hsh(i + 6); if (m < 300) continue; x.save(); x.translate(f.x + Math.cos(an) * r, y + Math.sin(an) * r * 0.7 + 90 * k * k); x.rotate(k * 6 * (i % 2 ? 1 : -1) + i); poly(x, [[-s, -s * 0.5], [s, 0], [-s * 0.3, s]], `rgba(${GLASS[i % 6]},0.9)`, 1 - k); x.restore(); }
  }, hit: [330, (x, m, f, c) => {
    const col = GLASS[(c.n * 2 + 1) % 6], an = [-2.2, -0.95, -1.7, -1.3][c.n % 4], k = seg(m, 0, 110), d = 62 * (1 - ez(k)) - 8, px = f.x + (c.n % 2 ? 9 : -9) + Math.cos(an) * d, py = f.y + (c.n - 1.5) * 9 + Math.sin(an) * d, ax = Math.cos(an), ay = Math.sin(an);
    add(x); streak(x, px + ax * 46, py + ay * 46, px, py, 2.6, col, 1 - seg(m, 90, 300)); add(x, false); poly(x, [[px - ax * 19, py - ay * 19], [px + ax * 13 - ay * 7, py + ay * 13 + ax * 7], [px + ax * 17 + ay * 6, py + ay * 17 - ax * 6]], `rgba(${col},0.95)`, 1 - seg(m, 160, 330)); poly(x, [[px - ax * 17, py - ay * 17], [px + ax * 13 - ay * 5, py + ay * 13 + ax * 5], [px + ax * 8, py + ay * 8]], 'rgba(255,255,255,0.65)', 1 - seg(m, 160, 330));
    if (m > 100) { add(x); burst(x, px - ax * 14, py - ay * 14, 26, 6, seg(m, 100, 330), col, 1, c.n * 3); add(x, false); }
  }] },
  // Apeiron. Every mile behind one blow: a road of light, footprint by footprint, right up to them
  road: { ms: 1150, lead: 520, sfx: 'swish', shake: 8, back(x, m, c) {
    const f = c.f[0], a = pulse(m, 0, 140, 760, 1150), k = ezo(seg(m, 0, 440)), x0 = -OX - 10, y0 = 196, x1 = lerp(x0, f.x, k), y1 = lerp(y0, f.foot, k); dark(x, a * 0.42, '4,10,36'); add(x);
    const g = x.createLinearGradient(x0, 0, f.x, 0); g.addColorStop(0, 'rgba(40,110,240,0.35)'); g.addColorStop(0.6, 'rgba(80,160,255,0.8)'); g.addColorStop(1, 'rgba(210,235,255,1)'); poly(x, [[x0, y0 - 30], [x0, y0 + 34], [x1 + 4, y1 + 7], [x1, y1 - 5]], g, a); dab(x, 'puff', '120,190,255', x1, y1, 34, a);
    for (let i = 0; i < 26 * c.q; i++) { const u = (hsh(i) + m / (300 + 260 * hsh(i + 2))) % 1, py = 16 + 160 * hsh(i + 4), w = 40 + 80 * hsh(i + 1); x.globalAlpha = a * 0.75 * Math.sin(u * Math.PI); x.fillStyle = '#9cc8ff'; x.fillRect(-OX + u * (SW + w) - w, py, w, 1); }
    for (let i = 0; i < 12; i++) { const u = (i + 1) / 13, on = seg(m, 20 + i * 36, 80 + i * 36); if (on <= 0) continue; const px = lerp(x0, f.x, u), py = lerp(y0, f.foot, u) + (i % 2 ? 1 : -1) * (9 - 6 * u), q = 1.3 - 0.75 * u; x.globalAlpha = a * on; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(px, py, 7 * q, 2.6 * q, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(px - 10 * q, py, 2.8 * q, 2.1 * q, 0, 0, TAU); x.fill(); } add(x, false);
  }, hit: [520, (x, m, f, c) => { add(x); burst(x, f.x, f.y, 92, 16, m / 520, '90,165,255', 1, 1); for (let i = 0; i < 7 * c.q; i++) { const y = f.y + (i - 3) * 9; streak(x, f.x - 120 + 60 * ezo(m / 300), y, f.x + 30 + 40 * ezo(m / 300), y + 1, 1.8, '130,190,255', (1 - m / 340) * 0.9); } add(x, false); }] },
  // a pilgrim's shell opens behind the party, and they start to blur at the edges (mirageOn())
  shell: { ms: 1500, sfx: 'heal', back(x, m, c) {
    const xs = c.us.map((p) => p.x), px = (Math.min(...xs) + Math.max(...xs)) / 2, py = 214, k = ezo(m / 620), a = pulse(m, 0, 250, 1000, 1500), R = 176; add(x); dab(x, 'puff', '120,190,255', px, py - 90, 190, a * 0.5);
    for (let i = 0; i < 9; i++) { const an = -Math.PI / 2 + (i - 4) * 0.29 * k, w = 0.14, tip = R * (1 - 0.03 * Math.abs(i - 4)) * k; const g = x.createRadialGradient(px, py, 8, px, py, R); g.addColorStop(0, 'rgba(255,240,215,0.1)'); g.addColorStop(0.7, `rgba(${i % 2 ? '190,220,255' : '255,214,190'},0.34)`); g.addColorStop(1, 'rgba(255,255,255,0.75)');
      x.globalAlpha = a; x.fillStyle = g; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(an - w) * tip, py + Math.sin(an - w) * tip); x.quadraticCurveTo(px + Math.cos(an) * tip * 1.12, py + Math.sin(an) * tip * 1.12, px + Math.cos(an + w) * tip, py + Math.sin(an + w) * tip); x.closePath(); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.4)'; x.lineWidth = 0.8; x.stroke(); }
    for (let i = 0; i < 14 * c.q; i++) { const u = (m / 1200 + hsh(i)) % 1, an = -Math.PI * hsh(i + 1); star(x, px + Math.cos(an) * R * (0.5 + u * 0.7), py + Math.sin(an) * R * (0.5 + u * 0.7), 6 * Math.sin(u * Math.PI), '235,245,255', a); } add(x, false);
  } },

  // ================ the companions' oaths
  // Isabella: a sword draws itself out of the air in red light...
  blade2: { ms: 1100, jolt: [430, 5], back(x, m) { dark(x, 0.42 * pulse(m, 0, 220, 520, 1050), '26,0,6'); }, front(x, m, c) {
    const a = c.a, px = a.x + a.w * 0.62, py = a.top + a.h * 0.12, f = 1 - seg(m, 560, 1100); add(x);
    for (let i = 0; i < 20; i++) { const an = (i / 20) * TAU + m / 700, k = ez(seg(m, i * 9, 300 + i * 7)), r = 92 * (1 - k); if (k > 0 && k < 1) streak(x, px + Math.cos(an) * (r + 34 * (1 - k)), py + Math.sin(an) * (r + 34 * (1 - k)), px + Math.cos(an) * r, py + Math.sin(an) * r, 2.8, '255,50,60', k); } // red light runs together...
    dab(x, 'puff', '255,40,50', px, py, 58 * ezo(seg(m, 60, 430)), 0.85 * (1 - seg(m, 430, 760)));
    if (m > 400) { const k = seg(m, 400, 860), o = ezo(k); streak(x, px - 62 * o, py + 62 * o, px + 72 * o, py - 72 * o, 7 * (1 - k) + 0.6, '255,70,70', f); streak(x, px - 22 * o, py - 22 * o, px + 22 * o, py + 22 * o, 3.6 * (1 - k) + 0.4, '255,120,100', f); star(x, px, py, 36 * (1 - k), '255,235,225', f, 0.785); // ...and there's a sword in it
      [0, 130].forEach((d) => { const u = ezo(seg(m, 400 + d, 920 + d)); oval(x, d ? '255,170,120' : '255,80,80', px, py, 64 * u, 64 * u, 4 * (1 - u) + 0.4, 1 - u); });
      for (let i = 0; i < 20 * c.q; i++) { const u = seg(m, 400, 820 + 280 * hsh(i)), an = hsh(i + 1) * TAU, d = (26 + 62 * hsh(i + 2)) * ezo(u); dot(x, i % 3 ? '255,70,60' : '255,190,120', px + Math.cos(an) * d, py + Math.sin(an) * d - 20 * u * u, 2.2 + 1.4 * hsh(i + 3), 1 - u); } }
    add(x, false);
  } },
  bladecut: { hit: [380, (x, m, f) => { add(x); crescent(x, f.x - 8, f.y + 4, 44, -2.4, 0.9, m / 150, 15, '255,45,55', 1 - seg(m, 150, 380)); burst(x, f.x + 14, f.y, 34, 7, m / 380, '255,60,60', 0.9, 4); add(x, false); }] }, // ...and its blows, after hers
  // the guarding one: crossed blades of light, and a shield of them
  ward: { ms: 950, front(x, m, c) {
    const a = c.a, px = a.x + a.w * 0.62, py = a.y - 10, k = ezo(m / 320), f = 1 - seg(m, 550, 950), r = 44; add(x); dab(x, 'puff', '255,70,60', px, py, 58, 0.45 * f * k); [-1, 1].forEach((s) => streak(x, px - s * 40 * k, py + 40 * k, px + s * 40 * k, py - 40 * k, 2.6, '255,90,80', f));
    x.globalAlpha = f * k; [1, 0.72].forEach((q, j) => { x.strokeStyle = j ? 'rgba(255,200,140,0.7)' : 'rgba(255,80,80,1)'; x.lineWidth = j ? 1 : 2.4; x.beginPath(); for (let i = 0; i <= 6; i++) { const an = -Math.PI / 2 + (i / 6) * TAU; x.lineTo(px + Math.cos(an) * r * q * k * 0.8, py + Math.sin(an) * r * q * k); } x.stroke(); }); add(x, false);
  } },
  // Kaz: everything he has, in one blue sphere. It drinks the light, goes over, and bursts
  void: { ms: 1750, lead: 880, sfx: 'aura', shake: 15, back(x, m) { dark(x, 0.72 * pulse(m, 0, 420, 960, 1500), '2,4,22'); }, front(x, m, c) {
    const g = crowd(c), a = c.a, x0 = a.x + a.w * 0.5, y0 = a.top + 4, gy = 108, k = ez(seg(m, 600, 880)), px = lerp(x0, g.x, k), py = lerp(y0, gy, k) - Math.sin(k * Math.PI) * 14, r = 27 * ezo(seg(m, 0, 560)) + Math.sin(m / 34) * 0.9;
    if (m < 880) { add(x); for (let i = 0; i < 30 * c.q; i++) { const u = (m / 460 + hsh(i)) % 1, an = hsh(i + 2) * TAU + u * 2.4, d = (1 - u) * 96 + r * 0.8; dot(x, '90,170,255', px + Math.cos(an) * d, py + Math.sin(an) * d * 0.85, 1.4 + 2 * u, u * (1 - seg(m, 600, 880))); } dab(x, 'puff', '40,120,255', px, py, r * 2.5, 0.95); add(x, false);
      const s = x.createRadialGradient(px - r * 0.3, py - r * 0.35, r * 0.05, px, py, r); s.addColorStop(0, '#eaf6ff'); s.addColorStop(0.22, '#7cc0ff'); s.addColorStop(0.6, '#1c55d8'); s.addColorStop(0.86, '#07103c'); s.addColorStop(1, '#8fd0ff'); x.globalAlpha = 1; x.fillStyle = s; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
      add(x); x.strokeStyle = '#cfe8ff'; x.lineWidth = 1; for (let i = 0; i < 3; i++) { x.globalAlpha = 0.8; let an = hsh(i + Math.floor(m / 60)) * TAU, rr = r * 0.9; x.beginPath(); x.moveTo(px + Math.cos(an) * rr, py + Math.sin(an) * rr); for (let j = 0; j < 4; j++) { an += (hsh(i * 7 + j + Math.floor(m / 60)) - 0.5) * 0.9; rr += r * 0.24; x.lineTo(px + Math.cos(an) * rr, py + Math.sin(an) * rr); } x.stroke(); } add(x, false);
    } else { const u = seg(m, 880, 1500), R = 20 + 170 * ezo(u); add(x); dab(x, 'puff', '70,150,255', g.x, gy, R * 1.2, (1 - u) * 1); oval(x, '170,215,255', g.x, gy, R, R * 0.72, 9 * (1 - u) + 0.8, 1 - u); oval(x, '70,130,255', g.x, gy, R * 0.72, R * 0.5, 5 * (1 - u) + 0.6, 1 - u); burst(x, g.x, gy, 130, 18, u, '110,180,255', 1, 5); add(x, false); }
  } },
  // Winnie, Dark Room: a blackout. All that's left of them is their eyes
  darkroom: { ms: 1700, sfx: 'slowmo', back(x, m, c) {
    const k = pulse(m, 40, 120, 1300, 1420), on = m < 330 && Math.floor(m / 55) % 2 ? 0.25 : 1; view.blackout = m < 1500 ? k * on : 0; dark(x, view.blackout, '2,1,6'); // the lights stutter, and go
    const g = crowd(c), x0 = g.x - g.w / 2 - 4, w = g.w + 8; x.globalAlpha = 0.75 * view.blackout * seg(m, 330, 500); x.strokeStyle = 'rgb(120,70,180)'; x.lineWidth = 1; x.strokeRect(x0, 14, w, 150); x.beginPath(); [[x0, 14, -30, -30], [x0 + w, 14, 30, -30], [x0, 164, -44, 60], [x0 + w, 164, 44, 60]].forEach(([u, v, du, dv]) => { x.moveTo(u, v); x.lineTo(u + du, v + dv); }); x.stroke(); // the corners of the room nobody built
  }, front(x, m, c) {
    c.f.forEach((f, j) => { const o = m > 520 + j * 90 && m < 1300 && !(m > 900 + j * 70 && m < 980 + j * 70), w = Math.sin(m / 160 + j) * 3, y = f.top + f.h * 0.16; if (o) [-6.5, 6.5].forEach((d) => { x.globalAlpha = 1; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(f.x + d + w * 0.3, y, 4.6, 5.8, 0, 0, TAU); x.fill(); x.fillStyle = '#000'; x.beginPath(); x.arc(f.x + d + w, y + 0.6, 1.8, 0, TAU); x.fill(); }); });
  } },
  // Soundproof Room: padded walls fold up behind them, and every sound they make goes flat
  soundproof: { ms: 1700, back(x, m, c) {
    const g = crowd(c), k = ezo(seg(m, 0, 420)), a = 1 - seg(m, 1250, 1700), x0 = g.x - g.w / 2 - 16, w = g.w + 32, h = 172 * k, y0 = 184 - h, s = 21; x.save(); x.globalAlpha = a; x.beginPath(); x.rect(x0, y0, w, h); x.clip(); x.fillStyle = '#b9ad97'; x.fillRect(x0, y0, w, h);
    for (let j = 0; j < 10; j++) for (let i = -1; i < w / s + 1; i++) { const px = x0 + i * s + (j % 2 ? s / 2 : 0) + s / 2, py = y0 + j * s * 0.95 + 8; dab(x, 'puff', '255,250,232', px - 2, py - 3, s * 0.62, a * 0.85); x.globalAlpha = a; x.strokeStyle = 'rgba(70,56,44,0.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py - s); x.lineTo(px + s / 2, py - s * 0.05); x.lineTo(px, py + s * 0.9); x.lineTo(px - s / 2, py - s * 0.05); x.closePath(); x.stroke(); x.fillStyle = '#4a3a2e'; x.beginPath(); x.arc(px, py - s, 1.3, 0, TAU); x.fill(); }
    x.restore(); x.globalAlpha = a; x.strokeStyle = '#5a4a3c'; x.lineWidth = 2; x.strokeRect(x0, y0, w, h);
  }, front(x, m, c) { add(x); c.f.forEach((f, j) => { const y = f.top + f.h * 0.24, a = pulse(m, 420, 520, 1250, 1650), q = 1 - seg(m, 600, 980), p = [], w = 34; x.globalAlpha = a; x.strokeStyle = '#e8d8ff'; x.lineWidth = 1.8; x.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 30, v = Math.sin(u * 26 + m / 40 + j) * 13 * Math.sin(u * Math.PI) * q; p.push(v); x.lineTo(f.x - w + u * w * 2, y + v); } x.stroke(); }); add(x, false); } },
  // Insanity: it sees everything at once, and everything looks back
  insanity: { ms: 1600, lead: 620, sfx: 'aura', back(x, m, c) {
    const f = c.f[0], a = pulse(m, 0, 220, 1050, 1600); dark(x, a * 0.6, '16,2,30'); x.save(); x.translate(f.x, f.y); x.rotate(m / 260); x.lineCap = 'round'; for (let s = 0; s < 4; s++) { x.beginPath(); for (let i = 0; i < 34; i++) { const an = i * 0.24 + s * (TAU / 4), r = 3 + i * 3.3; x.lineTo(Math.cos(an) * r, Math.sin(an) * r); } x.globalAlpha = a * 0.85; x.strokeStyle = s % 2 ? '#3fd0c0' : '#b050f0'; x.lineWidth = 5; x.stroke(); } x.restore();
  }, front(x, m, c) {
    const f = c.f[0], a = pulse(m, 60, 260, 1050, 1500), e = c.foe[0], im = e && A.enemy(e.id, m > 620 ? '_hit' : ''); if (im) { const sc = scaleOf(im, foeSc(e)), w = im.width * sc, h = im.height * sc; add(x); [[1, 0], [-1, 2]].forEach(([s, j]) => { x.globalAlpha = a * 0.34; blit(x, im, f.x - w / 2 + s * (5 + 7 * Math.sin(m / 70 + j)), f.foot - h + Math.cos(m / 90 + j) * 5, sc); }); add(x, false); }
    for (let i = 0; i < 9; i++) { const an = (i / 9) * TAU + 0.3, r = 52 + 14 * hsh(i), o = ez(seg(m, 120 + i * 45, 260 + i * 45)) * (1 - seg(m, 1050, 1250)) * (Math.floor(m / 90 + i * 3) % 11 ? 1 : 0.1); stare(x, f.x + Math.cos(an) * r * 1.15, f.y + Math.sin(an) * r * 0.95, 8 + 5 * hsh(i + 3), o, a); }
  }, hit: [500, (x, m, f) => { add(x); burst(x, f.x, f.y, 78, 14, m / 500, '190,90,255', 1, 7); [0, 90].forEach((d) => oval(x, d ? '63,208,192' : '190,90,255', f.x, f.y, 76 * ezo(seg(m, d, 420 + d)), 60 * ezo(seg(m, d, 420 + d)), 3, 1 - seg(m, d, 420 + d))); add(x, false); }] },
  // Grenkov: the street stacks itself up in front of everyone, brick by brick...
  bulwark: { ms: 1600, jolt: [500, 7], front(x, m, c) { const px = Math.max(...c.us.map((p) => p.x + p.w * 0.42)) - 4, mid = px + 34, a = 1 - seg(m, 1250, 1600);
    for (let i = 0; i < 20 * c.q; i++) { const k = seg(m, i * 16, 210 + i * 16), an = -Math.PI * (0.04 + 0.92 * hsh(i)), d = 150 * (1 - ez(k)); if (k > 0 && k < 1) { x.save(); x.translate(mid + (hsh(i + 1) - 0.5) * 50 + Math.cos(an) * d, 206 - i * 4 + Math.sin(an) * d * 0.7); x.rotate((1 - k) * 7 * (i % 2 ? 1 : -1)); brick(x, -8, -5, 16, 9.6, i, k); x.restore(); } } // they come from all over the street
    brickWall(x, px, 214, seg(m, 60, 520), a); const g = seg(m, 500, 960); add(x); oval(x, '255,225,170', mid, 211, 96 * ezo(g), 15 * ezo(g), 4 * (1 - g) + 0.3, g > 0 ? 1 - g : 0); add(x, false);
    for (let i = 0; i < 16 * c.q; i++) { const k = seg(m, i < 6 ? i * 40 : 490, i < 6 ? 460 + i * 40 : 1100), s = i % 2 ? 1 : -1; dab(x, 'puff', '168,148,132', mid + s * (12 + 76 * ezo(k) * hsh(i + 2)), 211 - 16 * k * hsh(i + 4), 12 + 18 * k, 0.6 * Math.sin(k * Math.PI)); } } },
  // ...or goes over on top of them
  ram: { ms: 1500, lead: 560, sfx: 'wall', shake: 14, front(x, m, c) {
    const g = crowd(c), x0 = c.a.x + c.a.w * 0.5, k = seg(m, 220, 560), px = lerp(x0, g.x - 24, k * k), foot = lerp(214, g.foot + 6, k);
    if (m < 560) { brickWall(x, px, foot, seg(m, 0, 240), 1); for (let i = 0; i < 9 * c.q; i++) dab(x, 'puff', '150,130,115', px - 8 * i * k - 4, foot - 3 - 3 * hsh(i), 10 + i, 0.5 * k * (1 - i / 10)); }
    else { const u = (m - 560) / 1000, g0 = seg(m, 560, 980); add(x); burst(x, g.x, foot - 46, 110, 14, g0, '255,220,170', 0.9, 6); [0, 110].forEach((d) => { const k2 = seg(m, 560 + d, 1040 + d); oval(x, '255,225,180', g.x, foot, (g.w * 0.62 + 30) * ezo(k2), 26 * ezo(k2), 5 * (1 - k2) + 0.3, 1 - k2); }); add(x, false); for (let i = 0; i < 30; i++) { const an = -Math.PI * (0.1 + 0.8 * hsh(i)), v = 70 + 150 * hsh(i + 3), bx = px + 26 + (hsh(i + 1) - 0.5) * 50 + Math.cos(an) * v * u + 30 * u, by = Math.min(foot + 4 + 8 * hsh(i + 9), foot - hsh(i + 5) * 90 + Math.sin(an) * v * u + 330 * u * u); x.save(); x.translate(bx, by); x.rotate(u * 9 * (hsh(i) - 0.5)); brick(x, -7, -4.5, 12 + 3 * hsh(i), 9, i, 1 - seg(m, 1150, 1500)); x.restore(); }
      for (let i = 0; i < 12 * c.q; i++) { const q = seg(m, 560, 1300), d = i % 2 ? 1 : -1; dab(x, 'puff', '165,145,130', g.x + d * (10 + g.w * 0.6 * ezo(q) * hsh(i)), foot - 6 - 26 * q * hsh(i + 2), 16 + 20 * q, 0.55 * (1 - q)); } }
  } },
  // Blanche: golden thread, and it sews everyone back together
  mend: { ms: 1500, sfx: 'heal', front(x, m, c) {
    c.us.forEach((p, j) => { const d = j * 130, k = seg(m, d, 620 + d), a = 1 - seg(m, 950 + d, 1400 + d * 0.5), n = 12, y0 = p.y + p.h * 0.16, y1 = p.top + p.h * 0.26; add(x); dab(x, 'puff', '255,205,110', p.x, p.y, 62, 0.6 * Math.sin(seg(m, d, 1400) * Math.PI)); add(x, false);
      const pts = []; for (let i = 0; i <= n * k; i++) pts.push([p.x + (i % 2 ? 9 : -9), lerp(y0, y1, i / n)]); [['#7a4a10', 3.4], ['#ffd870', 1.8]].forEach(([col, w]) => { x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = w; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); pts.forEach(([u, v]) => x.lineTo(u, v)); x.stroke(); });
      if (k > 0 && k < 1 && pts.length) { const [lx, ly] = pts[pts.length - 1]; add(x); streak(x, lx - 13, ly + 13, lx + 13, ly - 13, 1.6, '255,255,255', 1); dot(x, '255,235,170', lx, ly, 5, 1); add(x, false); } // the needle
      for (let i = 0; i < 6 * c.q; i++) { const u = seg(m, 420 + d + i * 70, 1050 + d + i * 70), px = p.x + (hsh(i + j * 9) - 0.5) * 66, py = p.y + 26 - u * 66, s = 5, q = Math.sin(u * Math.PI); x.globalAlpha = q; x.fillStyle = '#1f5a24'; x.fillRect(px - s - 1, py - s * 0.32 - 1, s * 2 + 2, s * 0.64 + 2); x.fillRect(px - s * 0.32 - 1, py - s - 1, s * 0.64 + 2, s * 2 + 2); x.fillStyle = '#a8f590'; x.fillRect(px - s, py - s * 0.32, s * 2, s * 0.64); x.fillRect(px - s * 0.32, py - s, s * 0.64, s * 2); } });
  } },
  // a pane of light, drawn with a finger (it stays: see paneOn())
  mirror: { ms: 1150, back(x, m, c) { dark(x, 0.32 * pulse(m, 0, 260, 620, 1150), '2,10,24'); void c; }, front(x, m, c) { const a = c.a, px = a.x + a.w * 0.62, py = a.y + 20, k = seg(m, 0, 420), f = 1 - seg(m, 640, 1150), full = seg(m, 420, 700); add(x); const pts = [[-15, -46], [17, -38], [17, 34], [-15, 28], [-15, -46]];
    if (m > 420) { for (let i = 0; i < 7; i++) { const an = -0.62 + i * 0.2, l = 130 * ezo(full), w = 7 + 5 * full, ax = Math.cos(an), ay = Math.sin(an); poly(x, [[px + 6, py - 6 + i], [px + 6 + ax * l - ay * w, py + ay * l + ax * w], [px + 6 + ax * l + ay * w, py + ay * l - ax * w]], `rgba(${['255,170,170', '255,215,150', '255,250,170', '170,255,190', '160,225,255', '175,185,255', '225,170,255'][i]},0.55)`, f * (1 - full * 0.45)); } // what falls on it comes back in colours
      poly(x, pts.slice(0, 4).map(([u, v]) => [px + u, py + v]), 'rgba(190,232,255,0.8)', f * (1 - full * 0.6)); oval(x, '200,238,255', px, py, 76 * ezo(full), 76 * ezo(full), 3 * (1 - full) + 0.4, 1 - full); }
    let d = k * 4; x.strokeStyle = '#fff'; x.lineWidth = 2.6; x.lineJoin = 'round'; x.globalAlpha = f; x.beginPath(); x.moveTo(px + pts[0][0], py + pts[0][1]); let hx = px, hy = py; for (let i = 0; i < 4 && d > 0; i++, d--) { const u = Math.min(1, d); hx = px + lerp(pts[i][0], pts[i + 1][0], u); hy = py + lerp(pts[i][1], pts[i + 1][1], u); x.lineTo(hx, hy); } x.stroke();
    for (let i = 0; i < 16 * c.q; i++) { const t0 = hsh(i) * 420, u = seg(m, t0, t0 + 420), n = Math.min(3, Math.floor((t0 / 420) * 4)), q = (t0 / 420) * 4 - n; if (u > 0 && u < 1) dot(x, '215,242,255', px + lerp(pts[n][0], pts[n + 1][0], q) + (hsh(i + 2) - 0.5) * 22 * u, py + lerp(pts[n][1], pts[n + 1][1], q) + 26 * u * u, 1.7, 1 - u); } // sparks off her finger
    if (k < 1) { dot(x, '200,235,255', hx, hy, 12, 1); star(x, hx, hy, 13, '255,255,255', 0.9, m / 200); } else { dab(x, 'puff', '190,235,255', px, py, 84, f * 0.9); star(x, px + 10, py - 28, 24 * f, '255,255,255', f, 0.4); star(x, px - 9, py + 14, 13 * f, '255,255,255', f, 0.1); } add(x, false); } },
  // John: his fists go red hot (and stay that way: fistsOn()), and then one of them lands
  scorch: { ms: 1000, lead: 420, sfx: 'aura', shake: 15, back(x, m) { dark(x, 0.5 * pulse(m, 0, 300, 560, 1000), '26,4,0'); }, front(x, m, c) {
    const [px, py] = c.a.fist, k = seg(m, 0, 380); add(x); for (let i = 0; i < 32 * c.q; i++) { const u = (m / 380 + hsh(i)) % 1, an = hsh(i + 2) * TAU; if (m < 400) dot(x, '255,150,50', px + Math.cos(an) * (1 - u) * 84, py + Math.sin(an) * (1 - u) * 84, 1.8 + 2.4 * u, u); } dab(x, 'puff', '255,70,20', px, py, 50 * k, 0.95 * (1 - seg(m, 420, 700))); dot(x, '255,235,190', px, py, 18 * k, 1 - seg(m, 420, 600));
    const f = c.f[0], g = seg(m, 360, 440); if (f && g > 0) [-9, 0, 9].forEach((o, i) => streak(x, lerp(px, f.x, g * 0.25), lerp(py, f.y, g * 0.25) + o, lerp(px, f.x, g), lerp(py, f.y, g) + o * 0.5, i === 1 ? 8 : 4, '255,140,50', 1 - seg(m, 440, 640))); add(x, false); // straight through the air at them
  }, hit: [1000, (x, m, f, c) => { // the punch goes in white, and comes out as fire
    const a = 1 - seg(m, 560, 1000); add(x); if (m < 80) dark(x, CALM.matches ? 0.12 : 0.42, '255,150,60'); dab(x, 'puff', '255,90,20', f.x, f.y + 10, 104, 0.75 * a); add(x, false); flames(x, f.x, f.foot - f.h * 0.1, 46, 138 * ezo(seg(m, 0, 260)), m, a * 0.85, Math.round(34 * c.q)); add(x); burst(x, f.x, f.y, 104, 16, seg(m, 0, 460), '255,130,40', 1, 9); [0, 100].forEach((d) => { const k = seg(m, d, 440 + d); oval(x, '255,190,90', f.x, f.y, 100 * ezo(k), 74 * ezo(k), 6 * (1 - k) + 0.5, 1 - k); }); const g = seg(m, 60, 760); oval(x, '255,110,30', f.x, f.foot, 92 * ezo(g), 19 * ezo(g), 5 * (1 - g) + 0.4, 1 - g);
    for (let i = 0; i < 30 * c.q; i++) { const u = m / 1000, an = -Math.PI * hsh(i); dot(x, '255,170,70', f.x + Math.cos(an) * (30 + 96 * hsh(i + 2)) * ezo(u) + Math.sin(u * 9 + i) * 4, f.y + Math.sin(an) * 104 * ezo(u) - 12 * u, 2.8 * (1 - u) + 0.6, 1 - u); } add(x, false);
  }] },
  // ================ what the hero picks up along the way: plainer, quicker
  heavy: { shake: 7, hit: [460, (x, m, f) => { add(x); burst(x, f.x, f.y, 84, 12, m / 400, '255,205,110', 1, 1); star(x, f.x, f.y, 40 * ezo(m / 110), '255,245,215', 1 - seg(m, 90, 260), 0.3); add(x, false); x.globalAlpha = 1 - seg(m, 260, 460); x.strokeStyle = '#120a0a'; x.lineWidth = 1.6; const k = ezo(m / 160); for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, d = (i % 3) - 1; x.beginPath(); x.moveTo(f.x + s * 6, f.foot + 2); x.lineTo(f.x + s * 22 * k, f.foot + 2 + d * 4); x.lineTo(f.x + s * (36 + 8 * d) * k, f.foot + 2 + d * 8); x.stroke(); } }] }, // the floor cracks
  shove: { hit: [360, (x, m, f) => { for (let i = 0; i < 3; i++) { const k = seg(m, i * 45, 250 + i * 45), px = f.x - 34 + 62 * ezo(k); x.globalAlpha = (1 - k) * (k > 0 ? 0.9 : 0); x.strokeStyle = '#eef4ff'; x.lineWidth = 3.4 * (1 - k) + 0.6; x.beginPath(); x.ellipse(px, f.y, 9, 26 + 6 * i, 0, -1.25, 1.25); x.stroke(); } }] }, // a push of air
  flurry: { hit: [240, (x, m, f, c) => { const an = [-0.5, 0.35, -0.1, 0.6][c.n % 4], k = ezo(m / 110), dy = [-14, 10, -2, 18][c.n % 4]; add(x); streak(x, f.x - Math.cos(an) * 52, f.y + dy - Math.sin(an) * 52, f.x - Math.cos(an) * 52 + Math.cos(an) * 104 * k, f.y + dy - Math.sin(an) * 52 + Math.sin(an) * 104 * k, 2.6, '255,230,190', 1 - seg(m, 100, 240)); star(x, f.x, f.y + dy, 15 * (1 - m / 240), '255,240,210', 1, an); add(x, false); }] },
  intimidate: { ms: 900, back(x, m, c) { dark(x, 0.35 * pulse(m, 0, 200, 500, 900), '30,0,4'); void c; }, front(x, m, c) { // a wave of it, straight at them; they sweat
    const a = c.a; for (let i = 0; i < 3; i++) { const k = seg(m, i * 110, 480 + i * 110); oval(x, '220,40,40', a.x + 20, a.y - 20, 30 + 190 * ezo(k), 20 + 80 * ezo(k), 3 * (1 - k) + 0.4, k > 0 ? (1 - k) * 0.9 : 0); }
    c.f.forEach((f) => [-1, 1].forEach((s) => { const k = seg(m, 380, 850), px = f.x + s * (14 + 8 * k), py = f.top + 12 + 26 * k * k - 8 * k; x.globalAlpha = Math.sin(k * Math.PI); x.fillStyle = '#a8dcff'; x.beginPath(); x.moveTo(px, py - 6); x.quadraticCurveTo(px + 4, py + 1, px, py + 3); x.quadraticCurveTo(px - 4, py + 1, px, py - 6); x.fill(); })); } },
  sweep: { ms: 650, lead: 120, front(x, m, c) { // low, all the way along the floor
    const g = crowd(c), r = g.w * 0.62, y = Math.min(g.foot - 4, 198 - r * 0.17); x.save(); x.translate(g.x, y); x.scale(1, 0.2); add(x); crescent(x, 0, -20, r, Math.PI * 1.02, -0.06, m / 330, 34, '255,205,130', 1 - seg(m, 330, 650)); add(x, false); x.restore();
    for (let i = 0; i < 16 * c.q; i++) { const u = seg(m, i * 16, 400 + i * 16); dab(x, 'puff', '165,152,142', lerp(g.x - r, g.x + r, i / 16), y + 10 - 18 * u, 10 + 15 * u, 0.8 * Math.sin(u * Math.PI)); } } },
  rush: { ms: 700, lead: 200, sfx: 'swish', shake: 9, front(x, m, c) { // a running blow, in the colours of the oath
    const f = c.f[0], a = c.a, k = ez(m / 220), px = lerp(a.x + 20, f.x, k), py = lerp(a.y, f.y, k), al = 1 - seg(m, 260, 620); add(x); for (let i = -3; i <= 3; i++) streak(x, lerp(a.x - 30, px, 0.15 + 0.05 * Math.abs(i)), py + i * 11 + (a.y - py) * 0.5, px - Math.abs(i) * 9, py + i * 7, 2.2, i % 2 ? c.col : '255,245,225', al); dab(x, 'puff', c.col, px, py, 30, al); add(x, false);
  }, hit: [520, (x, m, f, c) => { add(x); burst(x, f.x, f.y, 88, 15, m / 520, c.col, 1, 3); oval(x, c.col, f.x, f.y, 70 * ezo(m / 400), 56 * ezo(m / 400), 4 * (1 - m / 400) + 0.4, 1 - m / 400); add(x, false); }] },
  twin: { hit: [340, (x, m, f, c) => { const s = c.i % 2 ? -1 : 1; add(x); x.save(); x.translate(f.x, f.y); x.scale(s, 1); crescent(x, -22, 16, 50, -1.9, 0.35, m / 130, 12, c.i % 2 ? '120,190,255' : '255,190,110', 1 - seg(m, 130, 340)); x.restore(); add(x, false); }] }, // one from each side

  // ================ the companions' own tricks
  quiet: { hit: [420, (x, m, f) => { add(x); oval(x, '255,255,255', f.x, f.y, 6 + 40 * ezo(m / 420), 6 + 40 * ezo(m / 420), 1, 1 - m / 420); streak(x, f.x - 46, f.y, f.x + 46, f.y, 1.3 * (1 - m / 420) + 0.2, '255,245,230', 1 - m / 300); add(x, false); }] }, // John: one thin ring. That's it
  shoulder: { shake: 6, hit: [480, (x, m, f, c) => { oval(x, '205,185,160', f.x, f.y, 52 * ezo(m / 360), 52 * ezo(m / 360), 7 * (1 - m / 360) + 0.4, 1 - m / 360); for (let i = 0; i < 12 * c.q; i++) { const k = ezo(m / 480), an = (i / 12) * TAU; dab(x, 'puff', '160,145,130', f.x + Math.cos(an) * 48 * k, f.y + Math.sin(an) * 34 * k, 14 + 12 * k, 0.95 * (1 - m / 480)); } star(x, f.x, f.y, 34 * ezo(m / 110), '255,240,215', 1 - seg(m, 80, 240)); }] },
  scalpel: { hit: [380, (x, m, f) => { const k = ezo(m / 90), a = 1 - seg(m, 170, 380); add(x); streak(x, f.x + 26, f.y - 34, f.x + 26 - 52 * k, f.y - 34 + 68 * k, 1.1, '150,235,255', a); star(x, f.x - 24, f.y + 32, 13 * Math.sin(seg(m, 80, 380) * Math.PI), '230,250,255', a, 0.4); add(x, false); }] },
  onetwo: { hit: [300, (x, m, f, c) => { const s = c.n % 2 ? 1 : -1, px = f.x + s * 13, py = f.y - 12 + (c.n % 2) * 18, k = ezo(m / 140); star(x, px, py, 25 * k, c.n % 2 ? '70,140,240' : '255,170,60', 1 - seg(m, 120, 300), s * 0.25); star(x, px, py, 15 * k, '255,255,255', 1 - seg(m, 120, 300), s * 0.25); }] },
  bonk: { shake: 6, hit: [1100, (x, m, f) => { const y = f.top + 4; if (m < 300) { star(x, f.x, y + 6, 34 * ezo(m / 120), '255,210,70', 1 - seg(m, 140, 300), 0.2); star(x, f.x, y + 6, 20 * ezo(m / 120), '255,255,255', 1 - seg(m, 140, 300), 0.2); } for (let i = 0; i < 5; i++) { const an = m / 170 + (i / 5) * TAU; star(x, f.x + Math.cos(an) * 25, y - 6 + Math.sin(an) * 7, 5.4, '255,220,80', pulse(m, 160, 260, 850, 1100), an); } }] }, // stars round its head
  flash: { hit: [300, (x, m, f, c) => { const s = c.n % 2 ? 1 : -1, k = ezo(m / 70), a = 1 - seg(m, 100, 300); add(x); streak(x, f.x - 92, f.y + s * 26, f.x - 92 + 184 * k, f.y + s * 26 - s * 52 * k, 2, '215,235,255', a); if (m < 60) dab(x, 'puff', '235,245,255', f.x, f.y, 70, 0.8); add(x, false); }] },
  judgement: { ms: 900, lead: 330, sfx: 'swish', shake: 13, back(x, m) { dark(x, 0.45 * pulse(m, 0, 200, 400, 800), '24,4,2'); }, front(x, m, c) { // a sword of light, straight down
    const f = c.f[0], k = seg(m, 170, 330), y = lerp(-150, f.foot - 118, k * k), a = pulse(m, 0, 140, 480, 900), w = 9; add(x); poly(x, [[f.x - 26, -10], [f.x + 26, -10], [f.x + 14, f.foot], [f.x - 14, f.foot]], 'rgba(255,170,90,0.35)', a); add(x, false); poly(x, [[f.x - w, y], [f.x + w, y], [f.x + w * 0.8, y + 98], [f.x, y + 120], [f.x - w * 0.8, y + 98]], '#ffe9c8', a); poly(x, [[f.x - w, y], [f.x, y], [f.x, y + 120], [f.x - w * 0.8, y + 98]], '#f0a070', a); poly(x, [[f.x - 24, y - 5], [f.x + 24, y - 5], [f.x + 20, y + 2], [f.x - 20, y + 2]], '#d8962c', a); poly(x, [[f.x - 3, y - 30], [f.x + 3, y - 30], [f.x + 3, y - 4], [f.x - 3, y - 4]], '#8a2a24', a);
  }, hit: [560, (x, m, f) => { add(x); burst(x, f.x, f.foot - 10, 90, 15, m / 480, '255,150,80', 1, 6); oval(x, '255,200,130', f.x, f.foot, 90 * ezo(m / 480), 20 * ezo(m / 480), 4 * (1 - m / 480) + 0.4, 1 - m / 480); add(x, false); }] },
  snap: { hit: [340, (x, m, f) => { add(x); crescent(x, f.x - 20, f.y + 10, 44, 1.2, -0.9, m / 130, 11, '120,220,255', 1 - seg(m, 130, 340)); add(x, false); }] },
  // ---- Sayu: her angel's wings, and everything gold
  wing: { ms: 1100, front(x, m, c) { const p = c.low || c.a, k = ezo(seg(m, 0, 420)), a = pulse(m, 0, 160, 800, 1100); add(x); dab(x, 'puff', GOLD, p.x + 14, p.y, 62, 0.5 * a); add(x, false); // one wing comes round in front of them, and closes
    wing(x, p.x + 40 - 26 * k, p.top + p.h * 0.34, p.h * (0.7 + 0.25 * k), 1, lerp(1.5, -0.95, k), 0.95 * a); feathers(x, p.x + 10, p.y, 46, m, 1100, 8 * c.q, 3); } },
  wingbreak: { ms: 720, shake: 6, front(x, m, c) { const p = c.low || c.a, px = p.x + p.w * 0.4; wing(x, px, p.top + p.h * 0.34, p.h * 0.95, 1, -0.95 - 0.3 * ezo(m / 300), 1 - seg(m, 160, 500)); add(x); burst(x, px + 14, p.y, 62, 13, m / 520, GOLD, 1, 4); oval(x, '255,240,190', px + 14, p.y, 12 + 40 * ezo(m / 420), 22 + 66 * ezo(m / 420), 4 * (1 - m / 420) + 0.3, 1 - m / 420); add(x, false); feathers(x, px + 10, p.y, 62, m, 720, 14 * c.q, 9); } },
  angel: { ms: 1600, sfx: 'heal', back(x, m) { dark(x, 0.3 * pulse(m, 0, 250, 1000, 1500), '26,14,4'); }, front(x, m, c) { // two wings come down out of the dark, close over whoever it's for, and turn into light
    const p = c.low || c.a, a = pulse(m, 0, 260, 1050, 1600), d = ezo(seg(m, 0, 620)), y = lerp(-70, p.top + p.h * 0.36, d), fade = pulse(m, 0, 200, 760, 1150), shaft = brush('puff', '255,214,110');
    add(x); x.globalAlpha = a * 0.8; x.drawImage(shaft, p.x - 44, -90, 88, p.foot + 120); x.globalAlpha = a * 0.6; x.drawImage(shaft, p.x - 16, -90, 32, p.foot + 120); add(x, false);
    [1, -1].forEach((s) => wing(x, p.x + s * 5, y, p.h * 0.66, s, lerp(0.15, -0.55, ez(seg(m, 420, 900))), fade * 0.9)); add(x); dab(x, 'puff', GOLD, p.x, p.y, 70, 0.55 * pulse(m, 620, 860, 1000, 1600));
    for (let i = 0; i < 16 * c.q; i++) { const k = seg(m, 600 + hsh(i) * 380, 1200 + hsh(i) * 400); if (k > 0 && k < 1) dot(x, '255,236,170', p.x + (hsh(i + 2) - 0.5) * p.w, p.foot - 14 - k * p.h * 0.95, 2.2, Math.sin(k * Math.PI)); } const r = seg(m, 640, 1250); oval(x, GOLD, p.x, Math.min(210, p.foot - 4), 50 * ezo(r), 10 * ezo(r), 3 * (1 - r) + 0.3, 1 - r); add(x, false); feathers(x, p.x, p.top + 30, 60, m, 1600, 12 * c.q, 21); } },
  heaven: { ms: 1750, lead: 1000, sfx: 'swish', shake: 17, back(x, m, c) { const f = c.f[0], a = pulse(m, 60, 420, 1050, 1600); dark(x, 0.62 * a, '14,8,4'); add(x); const w = 46 * ez(seg(m, 480, 900)); poly(x, [[f.x - w * 1.5, -10], [f.x + w * 1.5, -10], [f.x + w, f.foot], [f.x - w, f.foot]], 'rgba(255,206,100,0.42)', a); poly(x, [[f.x - w * 0.6, -10], [f.x + w * 0.6, -10], [f.x + w * 0.4, f.foot], [f.x - w * 0.4, f.foot]], 'rgba(255,244,200,0.4)', a); add(x, false); },
    front(x, m, c) { const p = c.a, f = c.f[0]; add(x); // up in a streak of gold; a circle of light on the ground where she's going to land; and down
      const u = seg(m, 120, 460), ua = 1 - seg(m, 420, 760); if (u > 0) { streak(x, p.x, p.foot, p.x + 6, lerp(p.y, -40, ezo(u)), 10, GOLD, ua); oval(x, GOLD, p.x, Math.min(210, p.foot - 4), 56 * ezo(u), 11 * ezo(u), 4 * (1 - u) + 0.4, ua); }
      const r = seg(m, 420, 980); [1, 0.72].forEach((q, i) => oval(x, i ? '255,250,220' : GOLD, f.x, f.foot - 2, 74 * q * (1.7 - 0.7 * r), 15 * q * (1.7 - 0.7 * r), 2, r * (1 - seg(m, 980, 1080))));
      const d = seg(m, 820, 1000); if (d > 0) { const y = lerp(-80, f.top, d * d); [-13, 0, 13].forEach((o, i) => streak(x, f.x + o, y - 150 + Math.abs(o) * 3, f.x + o * 0.5, y, i === 1 ? 12 : 5, GOLD, 1 - seg(m, 1000, 1160))); } add(x, false); feathers(x, p.x, p.y - 20, 60, m, 900, 10 * c.q, 33); },
    hit: [760, (x, m, f, c) => { add(x); if (m < 90) dark(x, CALM.matches ? 0.15 : 0.5, '255,214,120'); burst(x, f.x, f.top + 18, 104, 18, m / 620, GOLD, 1, 5); [0, 90, 190].forEach((d) => { const k = seg(m, d, 520 + d); oval(x, d ? GOLD : '255,252,230', f.x, f.foot, 120 * ezo(k), 26 * ezo(k), 6 * (1 - k) + 0.4, 1 - k); }); add(x, false);
      x.strokeStyle = '#ffe9a8'; x.lineWidth = 1.6; for (let i = 0; i < 9; i++) { const an = (i / 9) * TAU + 0.3, r1 = (34 + 40 * hsh(i)) * ezo(m / 160), sx = f.x + Math.cos(an) * 12, sy = f.foot + Math.sin(an) * 4; x.globalAlpha = 1 - seg(m, 260, 760); x.beginPath(); x.moveTo(sx, sy); x.lineTo(f.x + Math.cos(an + 0.16) * r1 * 0.6, f.foot + Math.sin(an + 0.16) * r1 * 0.17); x.lineTo(f.x + Math.cos(an) * r1, f.foot + Math.sin(an) * r1 * 0.26); x.stroke(); } feathers(x, f.x, f.top + 24, 96, m, 760, 20 * c.q, 50); }] },
  grace: { ms: 1900, sfx: 'holy', back(x, m) { dark(x, 0.3 * pulse(m, 0, 300, 1300, 1800), '26,14,4'); }, front(x, m, c) { // the great wings open over all of them, and it snows feathers
    const xs = c.us.map((p) => p.x), cx = (Math.min(...xs) + Math.max(...xs)) / 2, k = ezo(seg(m, 80, 700)), a = pulse(m, 60, 420, 1050, 1700); add(x); dab(x, 'puff', GOLD, cx, 34, 96, 0.5 * a); add(x, false);
    [1, -1].forEach((s) => wing(x, cx + s * 6, 46 - 10 * k, 128 * (0.45 + 0.55 * k), s, lerp(-1.1, 0.12, k) + 0.05 * Math.sin(m / 160), 0.85 * a)); add(x);
    c.us.forEach((p, j) => { [0, 260, 520].forEach((d) => { const r = seg(m, 500 + d + j * 70, 1050 + d + j * 70); if (r > 0 && r < 1) oval(x, d ? GOLD : '255,250,220', p.x, lerp(Math.min(210, p.foot - 4), p.top + 20, r), 36 - 8 * r, 8 - 2 * r, 2.4 * (1 - r) + 0.4, Math.sin(r * Math.PI)); }); dab(x, 'puff', GOLD, p.x, p.y, 54, 0.4 * pulse(m, 500, 900, 1300, 1900)); });
    add(x, false); for (let i = 0; i < 26 * c.q; i++) { const u = seg(m, 260 + hsh(i) * 700, 1200 + hsh(i) * 700); if (u > 0 && u < 1) feather(x, cx + (hsh(i + 2) - 0.5) * (Math.max(...xs) - Math.min(...xs) + 130) + Math.sin(u * 7 + i) * 9, 20 + u * 178, Math.sin(u * 7 + i) * 0.8, 6 + 4 * hsh(i + 5), Math.sin(u * Math.PI)); } } },
  // Mr. Grenkov and Blanche, not holding back. His walls are whatever he's touched, lit from the inside; hers is other people's pain, dark red going in and green going out
  rampart: { ms: 1500, front(x, m, c) { const p = c.low || c.a, px = p.x + p.w * 0.42, k = ezo(seg(m, 120, 760)); wallOf(x, px, p.foot, 34, p.h * 0.58 * k, 5, pulse(m, 100, 200, 1150, 1500), 1 - 0.5 * seg(m, 700, 1300));
    for (let i = 0; i < 18 * c.q; i++) { const u = seg(m, 80 + hsh(i) * 420, 620 + hsh(i) * 700), an = -Math.PI * (0.12 + 0.76 * hsh(i + 2)); if (u > 0 && u < 1) poly(x, chip(px + Math.cos(an) * 58 * u, p.foot + Math.sin(an) * 40 * u + 46 * u * u, 2 + 3 * hsh(i + 5), u * 7 + i), i % 3 ? '#8d8577' : '#c9b98c', 1 - u); }
    add(x); oval(x, '255,214,120', px, Math.min(210, p.foot - 2), 62 * ezo(seg(m, 100, 700)), 12 * ezo(seg(m, 100, 700)), 4 * (1 - seg(m, 100, 800)) + 0.3, 1 - seg(m, 300, 900)); add(x, false); } },
  press: { ms: 1750, lead: 900, sfx: 'wall', shake: 18, back(x, m) { dark(x, 0.42 * pulse(m, 0, 300, 1100, 1700), '14,10,4'); }, front(x, m, c) { // up out of the ground on both sides of them; and shut
    const f = c.f[0], up = ezo(seg(m, 60, 480)), shut = Math.pow(seg(m, 620, 900), 3), far = Math.max(58, f.w * 0.5 + 40), gap = lerp(far, Math.max(17, f.w * 0.16), shut), back = 9 * Math.sin(seg(m, 480, 640) * Math.PI), h = f.h * 0.92 * up, a = 1 - seg(m, 1250, 1700), j = m > 60 && m < 480 ? Math.sin(m / 17) * 1.4 : 0;
    [-1, 1].forEach((s) => wallOf(x, f.x + s * (gap + 17 + back) + j, f.foot + 4, 34, h, s > 0 ? 11 : 23, a, 0.55 + 0.45 * shut)); add(x);
    if (shut > 0 && shut < 1) [-1, 1].forEach((s) => { for (let i = 0; i < 4; i++) { const y = f.top + f.h * (0.2 + 0.22 * i); streak(x, f.x + s * (gap + 60), y, f.x + s * (gap + 14), y, 2, '255,220,140', 0.7); } }); add(x, false); },
    hit: [900, (x, m, f, c) => { add(x); if (m < 90) dark(x, CALM.matches ? 0.12 : 0.4, '255,226,150'); burst(x, f.x, f.y, 104, 16, m / 520, '255,214,120', 1, 9); [0, 110].forEach((d) => { const k = seg(m, d, 460 + d); oval(x, d ? '255,214,120' : '255,250,230', f.x, f.foot, 116 * ezo(k), 24 * ezo(k), 6 * (1 - k) + 0.3, 1 - k); }); add(x, false);
      for (let i = 0; i < 26 * c.q; i++) { const u = m / (560 + 340 * hsh(i)), an = hsh(i + 1) * TAU, r = (30 + 80 * hsh(i + 2)) * ezo(u); if (u < 1) poly(x, chip(f.x + Math.cos(an) * r, f.y + Math.sin(an) * r * 0.7 + 70 * u * u, 2.5 + 4.5 * hsh(i + 3), u * 8 + i), i % 3 ? '#8d8577' : '#c9b98c', 1 - u); }
      for (let i = 0; i < 6; i++) dab(x, 'puff', '196,184,160', f.x + (i - 2.5) * 24, f.foot - 8 - 18 * ezo(m / 700), 30 + 22 * ezo(m / 700), 0.4 * (1 - m / 900)); }] },
  tremor: { ms: 1500, front(x, m, c) { const f = c.f[0], k = ezo(seg(m, 100, 620)), a = 1 - seg(m, 900, 1500), p = c.a, go = seg(m, 0, 340); // a crack runs along the ground from his foot to theirs, and opens in a ring
    x.strokeStyle = '#ffdf96'; x.lineCap = 'round'; x.lineWidth = 2.2; x.globalAlpha = a; x.beginPath(); for (let i = 0; i <= 12 * go; i++) { const u = i / 12, y = lerp(p.foot, f.foot, u) - 1 + (hsh(i + 4) - 0.5) * 9; i ? x.lineTo(lerp(p.x + 20, f.x, u), y) : x.moveTo(p.x + 20, p.foot); } x.stroke();
    for (let i = 0; i < 8; i++) { const an = (i / 8) * TAU + 0.2, r = (44 + 30 * hsh(i + 7)) * k; x.lineWidth = 1.8 * a + 0.3; x.beginPath(); x.moveTo(f.x, f.foot); x.lineTo(f.x + Math.cos(an + 0.2) * r * 0.55, f.foot + Math.sin(an + 0.2) * r * 0.16); x.lineTo(f.x + Math.cos(an) * r, f.foot + Math.sin(an) * r * 0.25); x.stroke(); }
    add(x); [0, 180, 360].forEach((d) => { const r = seg(m, 260 + d, 900 + d); oval(x, '255,214,120', f.x, f.foot, 88 * ezo(r), 18 * ezo(r), 4 * (1 - r) + 0.3, r > 0 ? 1 - r : 0); }); add(x, false);
    for (let i = 0; i < 14 * c.q; i++) { const u = seg(m, 260 + hsh(i) * 500, 700 + hsh(i) * 700); if (u > 0 && u < 1) poly(x, chip(f.x + (hsh(i + 2) - 0.5) * f.w * 1.3, f.foot - 34 * hsh(i + 9) * Math.sin(u * Math.PI), 2 + 3 * hsh(i + 5), u * 5 + i), '#9a917f', 1); } } },
  absorb: { ms: 1500, sfx: 'aura', back(x, m) { dark(x, 0.36 * pulse(m, 0, 300, 1000, 1500), '4,16,6'); }, front(x, m, c) { // it comes out of them in ribbons, and goes in at her heart
    const p = c.a, hx = p.x, hy = p.top + p.h * 0.42; add(x); c.from.forEach((s, j) => { const sx = s.x, sy = s.top + s.h * 0.45; dab(x, 'puff', '110,235,120', sx, sy, 46, 0.6 * pulse(m, 500, 800, 1000, 1500)); add(x, false);
      for (let i = 0; i < 7; i++) { const u0 = seg(m, 60 + i * 60, 620 + i * 60), u1 = seg(m, 260 + i * 60, 900 + i * 60); if (u0 <= 0 || u1 >= 1) continue; const lift = -34 - 26 * hsh(i + j * 9) + 60 * (i % 2) * hsh(i), pt = (u) => [lerp(sx, hx, u), lerp(sy, hy, u) + Math.sin(u * Math.PI) * lift];
        [[i % 2 ? '#c2263c' : '#7d1030', 6.4 - 0.4 * i], [i % 2 ? '#ff8a94' : '#e0304c', 2.4 - 0.15 * i]].forEach(([col, w]) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.globalAlpha = 0.92; x.beginPath(); for (let n = 0; n <= 12; n++) { const [qx, qy] = pt(lerp(u1, u0, n / 12)); n ? x.lineTo(qx, qy) : x.moveTo(qx, qy); } x.stroke(); });
        const [ex, ey] = pt(u0); add(x); dot(x, '255,90,110', ex, ey, 4.4, u0 < 1 ? 1 : 0); add(x, false); } add(x); });
    const g = pulse(m, 420, 760, 1050, 1500); dab(x, 'puff', '235,60,80', hx, hy, 42 * g, 0.7 * g); [0, 200].forEach((d) => { const r = seg(m, 480 + d, 980 + d); oval(x, '120,240,130', hx, hy, 50 * (1 - r), 50 * (1 - r), 2.4, Math.sin(r * Math.PI)); }); add(x, false); } },
  giveback: { ms: 1500, sfx: 'aura', shake: 16, back(x, m) { dark(x, 0.5 * pulse(m, 0, 350, 900, 1500), '4,18,6'); }, front(x, m, c) { // it all gathers in her hand; and then it's theirs
    const p = c.a, hx = p.x + p.w * 0.5, hy = p.top + p.h * 0.34, g = pulse(m, 0, 560, 640, 860); add(x); dab(x, 'puff', '110,240,110', hx, hy, 52 * g, 0.9 * g); dot(x, '235,255,225', hx, hy, 9 * g, g);
    for (let i = 0; i < 16; i++) { const u = (m / 420 + hsh(i)) % 1, an = hsh(i + 4) * TAU; if (m < 600) dot(x, i % 3 ? '130,240,120' : '240,80,90', hx + Math.cos(an) * 62 * (1 - u), hy + Math.sin(an) * 62 * (1 - u), 2, u); }
    const on = ezo(seg(m, 600, 780)), off = 1 - seg(m, 860, 1300); if (m > 600) c.to.forEach((f, j) => { for (let i = 0; i < 3; i++) { const b = (i - 1) * 30 * Math.sin(on * Math.PI), tx = lerp(hx, f.x, on), ty = lerp(hy, f.y, on); streak(x, hx, hy, (hx + tx) / 2, (hy + ty) / 2 + b, 5 - i, '110,235,110', off); streak(x, (hx + tx) / 2, (hy + ty) / 2 + b, tx, ty, 6 - i, '110,235,110', off); } }); add(x, false); },
    hit: [820, (x, m, f) => { add(x); burst(x, f.x, f.y, 96, 15, m / 560, '120,240,110', 1, 4); dab(x, 'puff', '110,235,110', f.x, f.y, 74, 0.6 * (1 - m / 700)); add(x, false); // brambles, out of the middle of them
      for (let i = 0; i < 9; i++) { const an = (i / 9) * TAU + 0.4, r = (38 + 34 * hsh(i)) * ezo(m / 240), a = 1 - seg(m, 360, 820), bx = Math.cos(an + 0.5) * r * 0.55, by = Math.sin(an + 0.5) * r * 0.5; x.globalAlpha = a; x.strokeStyle = i % 2 ? '#5fd653' : '#2f8f35'; x.lineWidth = 2.6 * a + 0.3; x.beginPath(); x.moveTo(f.x, f.y); x.quadraticCurveTo(f.x + bx, f.y + by, f.x + Math.cos(an) * r, f.y + Math.sin(an) * r * 0.85); x.stroke(); } }] },
  burden: { ms: 1800, sfx: 'up', back(x, m, c) { dark(x, 0.34 * pulse(m, 0, 260, 760, 1300), '6,10,8'); // something heavy and grey comes up off everybody's shoulders (behind them: never over a face), and breaks up
    c.us.forEach((p, j) => { const o = j * 90, k = seg(m, 60 + o, 900 + o); if (k <= 0 || k >= 1) return; const y = p.top + p.h * 0.22 - 62 * k * k, w = p.w * (0.8 + 0.3 * k), cr = seg(k, 0.55, 1); for (let i = 0; i < 12; i++) dab(x, 'puff', i % 3 ? '92,98,112' : '150,156,172', p.x + (hsh(i + j) - 0.5) * w * (1.4 + 2 * cr), y - 4 + (hsh(i + 4) - 0.5) * 22 - 18 * cr, 26 + 14 * hsh(i) + 12 * cr, 0.95 * Math.min(1, k * 6) * (1 - cr)); });
  }, front(x, m, c) { // ...and there's wind at their heels
    c.us.forEach((p, j) => { const o = j * 90; add(x);
      for (let s = 0; s < 2; s++) { const u = seg(m, 520 + o + s * 170, 1340 + o + s * 170); if (u <= 0 || u >= 1) continue; x.strokeStyle = s ? 'rgb(225,255,190)' : 'rgb(130,240,130)'; x.lineCap = 'round'; for (let i = 0; i < 16; i++) { const v = u * 1.25 - i * 0.02; if (v < 0 || v > 1) continue; const an = v * 13 + s * Math.PI, rx = p.w * 0.62; x.globalAlpha = (1 - i / 16) * Math.sin(u * Math.PI); x.lineWidth = 3.4 * (1 - i / 16) + 0.5; const q = (w) => [p.x + Math.cos(w * 13 + s * Math.PI) * rx, lerp(p.foot - 4, p.top + p.h * 0.3, w) + Math.sin(w * 13 + s * Math.PI) * 6]; if (Math.sin(an) < -0.2) x.globalAlpha *= 0.35; x.beginPath(); x.moveTo(...q(v)); x.lineTo(...q(Math.max(0, v - 0.02))); x.stroke(); } } // the wind winds up round them
      for (let i = 0; i < 6; i++) { const u = seg(m, 700 + o + i * 90, 1160 + o + i * 90); if (u > 0 && u < 1) streak(x, p.x - 54 + 44 * u, p.foot - 8 - i * 12, p.x - 4 + 78 * u, p.foot - 10 - i * 12, 2.4, '170,255,160', Math.sin(u * Math.PI)); }
      dab(x, 'puff', '130,240,130', p.x, p.y, 58, 0.36 * pulse(m, 620 + o, 900 + o, 1150 + o, 1700)); [0, 220].forEach((d) => { const r = seg(m, 620 + o + d, 1160 + o + d); oval(x, '130,240,130', p.x, Math.min(210, p.foot - 4), 54 * ezo(r), 11 * ezo(r), 4 * (1 - r) + 0.3, r > 0 ? 1 - r : 0); }); add(x, false); }); } },
  mark: { ms: 1150, back(x, m, c) { // under whoever calls on their angel: a ring in their principle's colour, with six marks on it, and light coming up out of it
    const p = c.a, fy = Math.min(209, p.foot - 5), a = pulse(m, 0, 160, 620, 1150), k = ezo(seg(m, 0, 380)), R = p.w * 0.62 + 22, r = R * k, sq = 0.2, sp = m / 1500; add(x); dab(x, 'puff', c.col, p.x, fy, r * 1.15, 0.55 * a); dab(x, 'puff', c.col, p.x, p.y + 10, p.h * 0.52, 0.4 * a);
    oval(x, c.col, p.x, fy, r, r * sq, 2.4, a); oval(x, '255,255,255', p.x, fy, r * 0.86, r * 0.86 * sq, 0.9, a * 0.8); const pts = Array.from({ length: 6 }, (_, i) => { const an = (i / 6) * TAU + sp; return [p.x + Math.cos(an) * r * 0.86, fy + Math.sin(an) * r * 0.86 * sq]; });
    x.globalAlpha = a * 0.7; x.strokeStyle = `rgb(${c.col})`; x.lineWidth = 1.1; [0, 1].forEach((s) => { x.beginPath(); [0, 2, 4].forEach((i) => x.lineTo(...pts[i + s])); x.closePath(); x.stroke(); }); pts.forEach(([u, v]) => dot(x, c.col, u, v, 3.2, a));
    for (let i = 0; i < 14 * c.q; i++) { const u = (m / (520 + 300 * hsh(i)) + hsh(i + 1)) % 1, an = hsh(i + 2) * TAU, px = p.x + Math.cos(an) * r * 0.95, py = fy + Math.sin(an) * r * sq; streak(x, px, py - u * p.h * 0.7, px, py - u * p.h * 0.7 - 22, 1.7, c.col, Math.sin(u * Math.PI) * a); } add(x, false);
  } },
  spread: { ms: 1000, front(x, m, c) { const p = c.a; add(x); burst(x, p.x, p.top + p.h * 0.34, 84, 14, m / 620, GOLD, 0.9, 2); add(x, false); feathers(x, p.x, p.top + 40, 96, m, 1000, 18 * c.q, 70); } }, // her wings, the moment they open
  // his (combat.js willMove(); to: where whoever he's aiming at stands)
  willbeam: { ms: 950, lead: 430, front(x, m, c) { willLight(x, m, c); } },
  willbeams: { ms: 1250, lead: 620, shake: 10, front(x, m, c) { willLight(x, m * 0.76, c, 1.5); } },
  risen: { ms: 1900, lead: 800, front(x, m) { // up out of the ground between you and him, over you, and gone
    const im = A.img.fx_risen; if (!im || !im.width) return; const w = 250, h = (w * im.height) / im.width, k = ez(seg(m, 0, 520)), go = ez(seg(m, 760, 1150)), a = 1 - seg(m, 1250, 1850), foot = 212;
    x.save(); x.beginPath(); x.rect(-OX - 40, -40, SW + 80, foot + 40); x.clip(); x.globalAlpha = 0.95 * a; x.drawImage(im, 40 - go * 46, foot - h * k + Math.sin(m / 60) * 1.4, w, h); x.restore();
    for (let i = 0; i < 9; i++) dab(x, 'puff', '205,208,222', 40 - go * 46 + w * hsh(i + 2), foot - 4 - 26 * hsh(i + 5) * k, 26, 0.5 * a * seg(m, 0, 300)); } },
  combo: { shake: 13, hit: [560, (x, m, f, c) => { add(x); burst(x, f.x, f.y, 92, 18, m / 560, c.col, 1, 8); [0, 80].forEach((d) => oval(x, d ? '255,255,255' : c.col, f.x, f.y, 86 * ezo(seg(m, d, 400 + d)), 66 * ezo(seg(m, d, 400 + d)), 4, 1 - seg(m, d, 400 + d))); add(x, false); }] }, // the two of them together
};
// a skill's look, from its name (moves get copied and changed on their way into a fight; the name stays)
const FX_BY_NAME = Object.fromEntries([D.SKILLS, D.ALLY_SKILLS].flatMap((o) => Object.entries(o).filter(([, s]) => !s.passive).map(([id, s]) => [s.name, id])).concat(Object.values(D.OATH_SKILLS).flat().map((s) => [s.name, s.id])));
const fxId = (m) => { const id = FX_BY_NAME[m.name]; return id && SKILL_FX[id] ? id : null; };

// a line of it, from his hand to whoever it's for: it gathers, it goes, and it thins out
function willLight(x, m, c, big = 1) {
  const f = c.f[0], hx = f.x - f.h * 0.34, hy = f.top + f.h * 0.4, g = pulse(m, 0, 330, 620, 900), on = seg(m, 330, 430), off = 1 - seg(m, 560, 900);
  dab(x, 'puff', '110,150,215', hx, hy, 34 * big * g, 0.7 * g); dab(x, 'puff', '255,255,255', hx, hy, 22 * big * g, g);
  for (let i = 0; i < 10; i++) { const u = (m / 330 + hsh(i)) % 1, an = hsh(i + 4) * TAU; if (m < 330) dot(x, '225,238,255', hx + Math.cos(an) * 46 * (1 - u), hy + Math.sin(an) * 46 * (1 - u), 1.6, u); }
  if (!on || !off) return;
  c.to.forEach((p) => { const tx = p.x, ty = p.top + p.h * 0.5, dx = tx - hx, dy = ty - hy, l = Math.hypot(dx, dy) || 1, ex = hx + dx * on * 1.5, ey = hy + dy * on * 1.5, nx = -dy / l, ny = dx / l;
    [[11, '70,105,180', 0.45], [7, '165,200,255', 0.85], [3.6, '255,255,255', 1]].forEach(([r, col, a]) => { const q = r * big * (0.35 + 0.65 * off) * (1 + 0.12 * Math.sin(m / 21)); poly(x, [[hx + nx * q * 0.4, hy + ny * q * 0.4], [ex + nx * q, ey + ny * q], [ex - nx * q, ey - ny * q], [hx - nx * q * 0.4, hy - ny * q * 0.4]], `rgb(${col})`, a * off); });
    if (on === 1) { dab(x, 'puff', '235,244,255', tx, ty, 40 * big, 0.8 * off); burst(x, tx, ty, 34 * big, 9, seg(m, 430, 900), '215,230,255', 1, 5); } });
}
// the ones standing in front of him (combat.js: 'deadwall')
let wallArt = null; // the three in the middle of the picture, fading out at both sides
function deadWall(x, e, t) {
  const im = A.img.fx_risen; if (!im || !im.width) return;
  if (!wallArt) { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(im.width * 0.56); c.height = im.height; g.drawImage(im, -im.width * 0.255, 0); g.globalCompositeOperation = 'destination-in'; const f = g.createLinearGradient(0, 0, c.width, 0); [[0, 0], [0.05, 1], [0.93, 1], [0.985, 0]].forEach(([at, a]) => f.addColorStop(at, `rgba(0,0,0,${a})`)); g.fillStyle = f; g.fillRect(0, 0, c.width, c.height); wallArt = c; }
  const w = 110, h = (w * im.height) / wallArt.width, k = ez((t - e.wallT) * OPT.speed / 700), foot = floorY(e) + 9;
  x.save(); x.beginPath(); x.rect(e.x - w, 0, w * 2, foot); x.clip(); soft(x); x.globalAlpha = 0.95; x.drawImage(wallArt, e.x - w * 0.55, foot - h * k, w, h); x.restore(); x.globalAlpha = 1;
}
// ---- playing them
const fxCtx = (who, foes, more = {}) => { const pr = isMate(who) ? AL(who).pr : S.oath; return { a: at(who), foe: foes, f: foes.map(foeAt), us: ['hero'].concat(matesUp()).filter((u) => !view.solo || u !== 'hero').map(at), col: pr ? prRgb(pr) : '255,215,150', q: airLevel() < 2 ? 0.5 : 1, ...more }; };
// starts a skill's effect, and waits until its first blow should land
async function castFx(id, who, foes, more) {
  const e = id && SKILL_FX[id]; if (!e) return;
  if (e.sfx) sfx(e.sfx);
  if (!airLevel()) return; // (Effects: off)
  if (e.jolt) { const b = B; sleep(e.jolt[0]).then(() => { if (B && B === b) { sfx('thump'); quake(180 + e.jolt[1] * 16, e.jolt[1]); } }); }
  if (e.ms) (view.casts = view.casts || []).push({ e, t0: clock(), ms: e.ms, c: fxCtx(who, foes, more) });
  if (e.lead) await sleep(e.lead);
}
// one blow landing on f. n: which of the skill's blows it is; i: which of the moves in it (Twin Strike)
function hitFx(id, who, f, n = 0, i = 0) {
  const e = id && SKILL_FX[id]; if (!e) return;
  if (e.shake && !n && (!B.shook || clock() - B.shook > 300)) { B.shook = clock(); quake(180 + e.shake * 16, e.shake); }
  if (e.hit && airLevel()) (view.casts = view.casts || []).push({ e, hit: true, t0: clock(), ms: e.hit[0], c: fxCtx(who, [f], { n, i }) });
}
function drawCasts(x, t, back) { // (from frame(), stage.js)
  if (!view.casts || !view.casts.length) return;
  if (back) { view.blackout = 0; view.casts = view.casts.filter((k) => (t - k.t0) * OPT.speed < k.ms); }
  x.save(); soft(x);
  view.casts.forEach((k) => {
    const m = Math.max(0, (t - k.t0) * OPT.speed), fn = k.hit ? !back && k.e.hit[1] : back ? k.e.back : k.e.front; if (!fn) return;
    x.save(); add(x, false);
    try { if (k.hit) fn(x, m, k.c.f[0], k.c); else fn.call(k.e, x, m, k.c); } catch (err) { report('a skill effect: ' + err.message); k.ms = 0; } // (a drawing slip must never stop a fight)
    x.restore();
  });
  x.restore(); x.globalAlpha = 1;
}

// ---- the ones that stay on someone for a few rounds, drawn with them (drawOne(), stage.js). p: where they are; im, px, py, sc: their picture
const stones = new Map();
function stoneOf(im) { // the same picture in grey stone
  if (stones.has(im)) return stones.get(im);
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.res = im.res; const y = c.getContext('2d'); y.drawImage(im, 0, 0);
  const d = y.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { const g = 46 + (p[i] * 0.4 + p[i + 1] * 0.45 + p[i + 2] * 0.15) * 0.72 + (hsh(i) - 0.5) * 20; p[i] = g; p[i + 1] = g * 1.01; p[i + 2] = g * 1.05; }
  y.putImageData(d, 0, 0); stones.set(im, c); return c;
}
function statusUnder(x, who, p, im, px, py, sc, t) {
  const st = B && bst(who); if (!st || !airLevel()) return;
  if (st.mirage > 0) [-1, 1].forEach((s) => { x.globalAlpha = 0.22; blit(x, im, px + s * (9 + 4 * Math.sin(t / 420)), py + Math.cos(t / 520 + s) * 2, sc); }); // the Scallop Shell: which one is real?
  if (st.aegis > 0) { x.save(); soft(x); add(x); dab(x, 'puff', '255,205,90', p.x, p.y, p.h * 0.5, 0.26 + 0.05 * Math.sin(t / 300)); x.restore(); } // the Angelus: still golden
  if (isMate(who) && AL(who).of) { // not holding back any more: his in gold, hers in green, rising (story-last.js)
    const col = prRgb(AL(who).pr); x.save(); soft(x); add(x); dab(x, 'puff', col, p.x, p.y, p.h * 0.62, 0.5 + 0.08 * Math.sin(t / 240));
    for (let i = 0; i < 12; i++) { const k = (t / (900 + 700 * hsh(i)) + hsh(i + 3)) % 1; streak(x, p.x + (hsh(i + 6) - 0.5) * p.w * 1.25, p.foot - k * p.h, p.x + (hsh(i + 6) - 0.5) * p.w * 1.25, p.foot - k * p.h - 16, 1.5, col, 0.9 * Math.sin(k * Math.PI)); }
    x.restore();
  }
  x.globalAlpha = 1;
}
function statusOver(x, who, p, im, px, py, sc, t) {
  const st = B && bst(who); if (!st || !airLevel()) return;
  if (st.stone > 0) { // turned to stone, from the feet up
    if (!st.stoneT) st.stoneT = t; const k = ez((t - st.stoneT) * OPT.speed / 560), g = stoneOf(im); x.save(); x.beginPath(); x.rect(px - 4, py + im.height * sc * (1 - k), im.width * sc + 8, im.height * sc * k + 4); x.clip(); x.globalAlpha = 0.94; x.imageSmoothingEnabled = false; blit(x, g, px, py, sc); x.restore();
  } else if (st.stoneT) st.stoneT = 0;
  x.save(); soft(x);
  if (st.wing > 0) { add(x); dab(x, 'puff', GOLD, p.x + 12, p.y + 22, p.h * 0.36, 0.3); add(x, false); wing(x, p.x + p.w * 0.36, p.top + p.h * 0.42, p.h * 0.62, 1, -0.95 + 0.04 * Math.sin(t / 420), 0.6 + 0.1 * Math.sin(t / 300)); } // Sayu's wing, closed in front of them (below the face)
  if (st.grace > 0) { oval(x, '255,196,60', p.x, p.top - 5 + Math.sin(t / 500), 13, 3.4, 2.4, 0.9); oval(x, '255,240,180', p.x, p.top - 5.4 + Math.sin(t / 500), 13, 3.4, 0.9, 0.95); add(x); oval(x, GOLD, p.x, Math.min(210, p.foot - 4), 30, 6, 1.6, 0.45 + 0.2 * Math.sin(t / 340)); for (let i = 0; i < 4; i++) { const k = (t / 1700 + hsh(i + 6)) % 1; dot(x, '255,232,150', p.x + (hsh(i + 9) - 0.5) * p.w, p.foot - 10 - k * p.h * 0.7, 1.7, Math.sin(k * Math.PI)); } add(x, false); } // Angel's Grace: a ring of light over their heads
  if (st.rampart > 0) wallOf(x, p.x + p.w * 0.42, p.foot + 2, 30, p.h * 0.5 * (CALM.matches ? 1 : 0.99 + 0.01 * Math.sin(t / 400)), 5, 0.96, 0.62 + 0.3 * Math.sin(t / 420)); // Mr. Grenkov's wall, chest high
  if (st.burden > 0) { add(x); for (let i = 0; i < 4; i++) { const u = (t / 620 + hsh(i + 2)) % 1; streak(x, p.x - 34 + 30 * u, p.foot - 6 - i * 9, p.x - 8 + 44 * u, p.foot - 7 - i * 9, 1.3, '160,250,150', 0.75 * Math.sin(u * Math.PI)); } add(x, false); } // lighter on their feet
  if (st.pain > 0 && painOf(who) > 0) { const k = clamp(painOf(who) / (statOf(who, 'maxHp') * 0.6), 0.25, 1); for (let i = 0; i < 4 + 8 * k; i++) { const an = t / (520 + 60 * (i % 3)) + i * 1.9, s = Math.sin(an); dot(x, i % 3 ? '205,40,62' : '120,235,120', p.x + Math.cos(an) * p.w * 0.62, p.y + 24 + s * 7 + (hsh(i) - 0.5) * 34, 1.8 + 1.2 * k, 0.65 + 0.3 * s); } } // what she's carrying, going round her
  if (st.regen > 0) for (let i = 0; i < 5; i++) { const k = (t / 1900 + hsh(i)) % 1; x.save(); x.translate(p.x + (hsh(i + 3) - 0.5) * p.w + Math.sin(k * 6 + i) * 5, p.foot - 20 - k * p.h * 0.7); x.rotate(k * 5 + i); x.globalAlpha = Math.sin(k * Math.PI) * 0.8; x.fillStyle = '#6cc256'; x.beginPath(); x.ellipse(0, 0, 3.8, 1.4, 0, 0, TAU); x.fill(); x.restore(); }
  if (st.mirror > 0) { const mx = p.x + p.w * 0.62, my = p.y + 20, s = ((t / 1900) % 1) * 130 - 50; x.beginPath(); [[-15, -46], [17, -38], [17, 34], [-15, 28]].forEach(([u, v], i) => (i ? x.lineTo(mx + u, my + v) : x.moveTo(mx + u, my + v))); x.closePath(); add(x); // (below the face of whoever stands next to her)
    x.globalAlpha = 0.9; x.strokeStyle = 'rgba(190,235,255,0.8)'; x.lineWidth = 1.2; x.stroke(); x.fillStyle = 'rgba(120,190,255,0.2)'; x.fill(); x.clip(); poly(x, [[mx - 20, my + s], [mx + 20, my + s - 22], [mx + 20, my + s - 10], [mx - 20, my + s + 12]], 'rgba(255,255,255,0.5)', 0.8); }
  x.restore(); x.globalAlpha = 1;
}
// the ground under an enemy, still shaking: cracks, and bits of road hopping (combat.js: 'tremor')
function shakenOn(x, e, w, t) {
  if (!airLevel()) return; const y = floorY(e) + 2; x.save(); x.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const an = (i / 6) * TAU + 0.4, r = w * (0.34 + 0.14 * hsh(i + 7)); x.globalAlpha = 0.7 + 0.25 * Math.sin(t / 130 + i); x.strokeStyle = '#ffd98a'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(e.x + Math.cos(an) * r * 0.35, y + Math.sin(an) * r * 0.08); x.lineTo(e.x + Math.cos(an + 0.16) * r * 0.7, y + Math.sin(an + 0.16) * r * 0.15); x.lineTo(e.x + Math.cos(an) * r, y + Math.sin(an) * r * 0.22); x.stroke(); }
  if (!CALM.matches) for (let i = 0; i < 6; i++) { const u = (t / 340 + hsh(i)) % 1; poly(x, chip(e.x + (hsh(i + 3) - 0.5) * w * 1.05, y - 9 * hsh(i + 5) * Math.sin(u * Math.PI), 1.6 + 1.4 * hsh(i + 1), i + u), '#a2988a', 1); }
  x.restore(); x.globalAlpha = 1;
}
// an enemy sewing itself shut (combat.js knitStart()): rows of white stitches climb round her from the hem up, one more row for every move you make, and stop
// below her face. When she loses count they hang loose
function knitOn(x, e, cx, top, h, t) {
  if (!airLevel()) return;
  const all = 1 + (B ? matesUp().length : 2), stuck = e.st.silent > 0 || e.st.stunned > 0 || e.st.down > 0, k = clamp(1 - e.knit / all, 0, 1), rows = stuck ? 1 : 2 + Math.round(k * 5), run = CALM.matches || stuck ? 0 : t / 900;
  x.save(); soft(x); x.lineCap = 'round';
  for (let r = 0; r < rows; r++) {
    const y = top + h * (0.9 - r * 0.082), rx = h * (0.215 - r * 0.0155), ry = 5.5, a = (stuck ? 0.4 : 0.85) * (r === rows - 1 && !stuck ? 0.55 + 0.45 * Math.sin(t / 160) : 1);
    x.globalAlpha = a; x.strokeStyle = 'rgba(255,255,255,0.9)'; x.shadowColor = '#fff'; x.shadowBlur = airLevel() === 2 ? 4 : 0; x.lineWidth = 0.9; x.beginPath(); x.ellipse(cx, y, rx, ry, 0, 0.12, Math.PI - 0.12); x.stroke();
    for (let i = 0; i < 9; i++) { const an = 0.12 + (((i + run * (r % 2 ? -1 : 1)) / 9 % 1) + 1) % 1 * (Math.PI - 0.24), px = cx + Math.cos(an) * rx, py = y + Math.sin(an) * ry; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px - 1, py - 3.2); x.lineTo(px + 1, py + 3.2 + (stuck ? 4 : 0)); x.stroke(); }
  }
  x.restore(); x.globalAlpha = 1;
}
function fistsOn(x, who, spots, k, t) { // John's: red hot, with fire coming off them
  if (!B || !(bst(who).fists > 0) || !airLevel()) return;
  x.save(); soft(x); add(x);
  spots.forEach(([px, py], i) => { dab(x, 'puff', '255,40,8', px, py, 19 * k, 0.9 + 0.1 * Math.sin(t / 90 + i)); dab(x, 'puff', '255,120,40', px, py, 9 * k, 0.9); flames(x, px, py - 1, 9 * k, 26 * k, t + i * 300, 0.5, 8); });
  x.restore(); x.globalAlpha = 1;
}
