// Downtown Exorcist · js/game/dread.js
// Fear: what happens to the picture, the sound and the words when something shouldn't be there.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// dread(k, ms): how frightening it is right now, from 0 (not at all) to 1, easing there over ms. While it's up:
//   the dark closes in from the edges, a little further with every heartbeat, and the colour drains out;
//   outside a fight, the camera creeps forward;
//   you hear the heartbeat (quicker the worse it gets) over a low drone;
//   from half way up, his own words shake (css .talk.fear).
// clearStage() and the end of a fight let it go by themselves; a fight holds it down (dreadFront), so nobody's face is lost.
// loom(id, opt): somebody standing in the picture, in the dark: an enemy's own sprite, first as a shape with hardly any light
// on it, then (unloom({ lit: true }) or lit: true) as they are. opt: at [x, y] (their feet, as shares of the stage), h (how tall, a
// share of the stage's height), ms (how long they take to show), dark (0-1: how much of them the dark hides), breathe
// unloom(): gone again. shudder(): the lights go for a blink, and the picture jolts.
const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease01 = (k) => { const c = clamp(k, 0, 1); return c * c * (3 - 2 * c); };
const dreadAt = (t) => { const d = view.dread; return d ? d.from + (d.to - d.from) * ease01((t - d.t0) / d.ms) : 0; };
const dreadNow = () => dreadAt(clock());
function dread(k, ms = 2600) {
  const from = dreadNow(), t0 = clock();
  view.dread = { from, to: k, t0, ms: Math.max(1, ms / OPT.speed), beat: (view.dread || {}).beat || t0 };
  creep();
}
// the camera, creeping closer (not in a fight), and a touch closer still while it's in somebody's hands, so the picture's edges stay out of sight
function creep() {
  if (!stage) return;
  const d = view.dread, k = d && !B && !calmMotion() ? d.to : 0, by = hand.on ? 0.02 : 0;
  [[stage.cv, 1 + 0.075 * k + by], [stage.ov, 1 + (B ? by : 0)]].forEach(([el, s]) => { el.style.transition = `scale ${k ? 9000 : 900}ms ${k ? 'cubic-bezier(.2,.6,.4,1)' : 'ease-in-out'}`; el.style.scale = String(s); });
}
// a camera in somebody's hands: it never quite keeps still while a boss is angry, or winding up for something big, nor (outside a fight) while he's frightened.
// ride (in AIR, ambience.js): on a bus, it's the road. Called every frame (stage.js); key: the picture that's up
const hand = { k: 0, ride: 0, on: false, last: 0, cv: null };
function handheld(t, key) {
  const dt = clamp(t - hand.last, 0, 100), still = CALM.matches || !airLevel(), boss = !still && inFight() && B.foes.find((f) => f.boss && f.hp > 0); hand.last = t;
  const want = still ? 0 : boss ? (boss.st.charged ? 0.9 : boss.mad ? 0.55 : 0) : B ? 0 : dreadNow() * 0.75, road = still || B ? 0 : (AIR[key] || {}).ride || 0;
  hand.k += (want - hand.k) * Math.min(1, dt / 700); hand.ride += (road - hand.ride) * Math.min(1, dt / 700);
  const on = hand.k > 0.03 || hand.ride > 0.03, els = [stage.cv, stage.ov];
  if (on !== hand.on || stage.cv !== hand.cv) { hand.on = on; hand.cv = stage.cv; creep(); if (!on) els.forEach((el) => { el.style.translate = ''; el.style.rotate = ''; }); }
  if (!on) return;
  const w = (ms, n) => (wob(t / ms + n) - 0.5) * 2, u = stage.cv.clientWidth / 1280, q = (t % 5300) / 5300, bump = q < 0.09 ? Math.sin(q * 70) * (1 - q / 0.09) : 0; // (a hole in the road, now and then)
  const px = 5 * hand.k * w(760, 0), py = 3.4 * hand.k * w(640, 50) + hand.ride * (1.1 * w(75, 9) + 3.2 * bump);
  els.forEach((el) => { el.style.translate = `${(px * u).toFixed(2)}px ${(py * u).toFixed(2)}px`; el.style.rotate = `${(0.16 * hand.k * w(1050, 90)).toFixed(3)}deg`; });
}
const beatMs = (k) => 1250 - 640 * k; // one heartbeat to the next
function heartbeat(k) { // (a fight at death's door has its own: airSound())
  if (!actx || actx.state !== 'running' || !OPT.sound) return;
  const t = actx.currentTime, v = 0.4 + OPT.music * 0.6; sTone(t, 0.15, 0.36 * k * v, 'sine', 58, 34); sTone(t + 0.26, 0.13, 0.24 * k * v, 'sine', 52, 32);
}
function dreadFront(x, W, H, t) {
  const d = view.dread; let k = dreadAt(t);
  if (k <= 0.004) { if (d.to === 0 && t - d.t0 > d.ms) { view.dread = null; } return; }
  if (t - d.beat > beatMs(k)) { d.beat = t; if (!B && k > 0.25) heartbeat(k); }
  if (B) k *= 0.55;
  const p = (t - d.beat) / 1000, hb = Math.max(0, 1 - p * 5) + 0.6 * Math.max(0, 1 - Math.abs(p - 0.26) * 8); // the two knocks of it
  const w = 96, h = 54, c = dreadFront.cv || (dreadFront.cv = Object.assign(document.createElement('canvas'), { width: w, height: h })), y = c.getContext('2d');
  y.globalCompositeOperation = 'source-over'; y.globalAlpha = 1; y.clearRect(0, 0, w, h);
  y.fillStyle = `rgba(10,14,26,${0.26 * k})`; y.fillRect(0, 0, w, h); // the colour, draining
  const r = w * (0.66 - 0.2 * k - 0.035 * hb * k), g = y.createRadialGradient(w / 2, h * 0.46, r * 0.34, w / 2, h * 0.46, r);
  g.addColorStop(0, 'rgba(2,1,6,0)'); g.addColorStop(0.55, `rgba(2,1,6,${0.42 * k})`); g.addColorStop(1, `rgba(2,1,6,${0.94 * k})`);
  y.fillStyle = g; y.fillRect(0, 0, w, h);
  if (airLevel()) for (let i = 0; i < 14; i++) { // and feeling its way in from the sides, like fingers
    const a = (i / 14) * Math.PI * 2 + 0.35 * Math.sin(t / 3900 + i * 2.1), reach = 0.62 - 0.2 * k * (0.5 + 0.5 * Math.sin(t / 2300 + i * 1.7)) - 0.03 * hb;
    dab(y, 'puff', '2,1,6', w / 2 + Math.cos(a) * w * reach, h / 2 + Math.sin(a) * h * (reach + 0.08), 15 + 6 * Math.sin(i * 3.1), 0.75 * k);
  }
  y.globalAlpha = 1;
  x.save(); soft(x); x.globalAlpha = 1; x.drawImage(c, 0, 0, W, H); x.restore();
  const bl = t - (view.blink || -1e9); if (bl < 260) { x.fillStyle = `rgba(0,0,0,${bl < 110 ? 1 : 1 - (bl - 110) / 150})`; x.fillRect(0, 0, W, H); } // shudder()
}
// a fight, and there isn't much left of him: red at the edges of the screen, in time with the heartbeat you hear by then (airSound(), ambience.js)
const sore = { k: 0, last: 0, cv: null };
function soreEdge(x, W, H, t) {
  const top = S ? stat('maxHp') * 0.3 : 1, want = inFight() && S && S.hp > 0 && S.hp < top && airLevel() ? 1 - 0.45 * (S.hp / top) : 0;
  sore.k += (want - sore.k) * Math.min(1, clamp(t - sore.last, 0, 100) / 450); sore.last = t; if (sore.k < 0.01) return;
  if (!sore.cv) { const c = sore.cv = Object.assign(document.createElement('canvas'), { width: 96, height: 54 }), y = c.getContext('2d'); y.translate(48, 27); y.scale(1, 0.6); const g = y.createRadialGradient(0, 0, 30, 0, 0, 58); g.addColorStop(0, 'rgba(150,6,20,0)'); g.addColorStop(0.55, 'rgba(150,6,20,0.38)'); g.addColorStop(1, 'rgba(90,0,12,0.95)'); y.fillStyle = g; y.fillRect(-60, -60, 120, 120); }
  const p = (t % 940) / 940, hb = CALM.matches ? 0.4 : Math.max(0, 1 - p * 4) + 0.6 * Math.max(0, 1 - Math.abs(p - 0.28) * 7);
  x.save(); soft(x); x.globalAlpha = sore.k * (0.32 + 0.26 * hb); x.drawImage(sore.cv, 0, 0, W, H); x.restore(); x.globalAlpha = 1;
}
function shudder(ms = 600, amp = 8) {
  if (!calmMotion()) view.blink = clock();
  if (!view.dread) dread(0.4, 300);
  sfx('sting'); quake(ms, amp);
}
// ---- somebody in the dark
function loom(id, { at = [0.6, 0.86], h = 0.6, ms = 2600, dark = 0.9, breathe = 0.02, lit = false, flip = false } = {}) {
  if (!A.enemy(id)) return report(`no enemy called "${id}" to stand in the dark`);
  view.looms = (view.looms || []).concat({ id, at, h, ms: ms / OPT.speed, dark, breathe, flip, t0: clock(), lit: lit ? clock() : 0 });
}
function unloom({ lit = false, ms = 900 } = {}) { (view.looms || []).forEach((l) => { if (lit) { l.lit = l.lit || clock(); l.litMs = ms / OPT.speed; } else if (!l.out) { l.out = clock(); l.outMs = ms / OPT.speed; } }); }
const loomPics = {};
function loomPic(id) { // the shape alone, nearly black, with a breath of cold blue in it
  if (loomPics[id]) return loomPics[id];
  const im = A.enemy(id), c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }), y = c.getContext('2d');
  y.drawImage(im, 0, 0); y.globalCompositeOperation = 'source-atop'; y.fillStyle = 'rgba(7,9,17,0.93)'; y.fillRect(0, 0, c.width, c.height);
  return (loomPics[id] = c);
}
function drawLooms(x, W, H, t) {
  view.looms = view.looms.filter((l) => !(l.out && t - l.out > l.outMs));
  view.looms.forEach((l, i) => {
    const im = A.enemy(l.id), k = ease01((t - l.t0) / l.ms) * (l.out ? 1 - ease01((t - l.out) / l.outMs) : 1), lit = l.lit ? ease01((t - l.lit) / (l.litMs || 900)) : 0; if (!im || k <= 0) return;
    const h = l.h * H * (1 + l.breathe * Math.sin(t / 620 + i)) * (1 + 0.04 * lit), w = (l.h * H * im.width * (1 - l.breathe * 0.5 * Math.sin(t / 620 + i)) * (1 + 0.04 * lit)) / im.height;
    const px = l.at[0] * W - w / 2 + Math.sin(t / 1900 + i * 2) * 0.8, py = l.at[1] * H - h;
    x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.globalAlpha = 1; dab(x, 'puff', '2,2,8', l.at[0] * W, l.at[1] * H - h * 0.45, h * 0.75, 0.55 * k); // the dark they brought with them
    if (l.flip) { x.translate(2 * l.at[0] * W, 0); x.scale(-1, 1); }
    x.globalAlpha = k * (1 - lit); if (lit < 1) x.drawImage(loomPic(l.id), px, py, w, h);
    x.globalAlpha = k * Math.max(lit * 0.94, 1 - l.dark); x.drawImage(im, px, py, w, h);
    x.restore();
  });
}
// ---- what he says once he has hit it, and it didn't matter: for battle()'s after(). lines: { round: [...] } (each said once,
// even if the fight is started over). Extra: any other after() the fight has
const shaken = (lines, more) => async (id, n) => {
  if (id === 'hero' && lines[n] && B && B.foes.some((f) => f.hp > 0)) { const l = lines[n]; delete lines[n]; await sleep(380); view.live = true; await talk(l); view.live = false; } // (said on the stage: no portraits, the creature stays in sight)
  if (more) await more(id, n);
};
