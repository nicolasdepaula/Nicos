// Downtown Exorcist · js/game/ambience.js
// The atmosphere over every picture and every fight: light that flickers where it's painted, fog, dust, steam, embers, leaves,
// rain on the glass and on the ground, things looking back at you out of the dark, and what's in the air during a fight.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// frame() in stage.js calls airBack() once the picture or place is drawn, airFront() once the people are, and airRain() with the rain.
// What each picture gets is in AIR, below; what moves in it, in LIFE (living.js); the weather, in weather.js. How much of it is drawn: Options, Effects
// (OPT.fx: auto, full, light, off). Auto starts at full. On a device that can't keep up it goes down a step (first the picture gets a little less sharp, then
// there's less going on), and after a good while it tries the step above again: one slow moment doesn't cost anyone the rest of the game
const CALM = matchMedia('(prefers-reduced-motion: reduce)');
const AIR_STEPS = [[1, 2], [0.75, 2], [0.75, 1], [0.6, 1]]; // [how sharp, how much]
const airQ = { step: 0, slow: 0, good: 0, last: 0, wait: 900, up: -1e9 }; // wait: how many good frames before trying the step above (twice as many each time that doesn't work out)
const airLevel = () => ({ off: 0, light: 1, full: 2 })[OPT.fx] ?? AIR_STEPS[airQ.step][1];
const airSharp = () => (OPT.fx === 'auto' ? AIR_STEPS[airQ.step][0] : 1);
function airReset() { Object.assign(airQ, { step: 0, slow: 0, good: 0, wait: 900, up: -1e9 }); }
function airClock() { // once a frame
  const r = performance.now(), d = r - airQ.last; airQ.last = r;
  if (OPT.fx !== 'auto' || d <= 0 || d > 220 || document.hidden) return; // (a long gap is something loading, or another tab: it says nothing)
  airQ.slow = clamp(airQ.slow + (d > 42 ? 1 : -2), 0, 70); airQ.good = d < 26 ? airQ.good + 1 : Math.max(0, airQ.good - 3);
  if (airQ.slow >= 70 && airQ.step < AIR_STEPS.length - 1) { if (r - airQ.up < 20000) airQ.wait = Math.min(14400, airQ.wait * 2); airQ.step++; airQ.slow = airQ.good = 0; } // under 24 frames a second for a while
  else if (airQ.step && airQ.good > airQ.wait) { airQ.step--; airQ.up = r; airQ.slow = airQ.good = 0; }
}
const hsh = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }; // the same "random" number every time for the same n
const wob = (t) => { const i = Math.floor(t), f = t - i, a = hsh(i), b = hsh(i + 1); return a + (b - a) * f * f * (3 - 2 * f); }; // ...and a smooth line through them

// ---- where things are: a spot in a picture (fractions of it) to a spot on the stage. airPut() draws every story picture and remembers how
let airMap = null;
function airPut(x, im, sx, sy, sw, sh, dx, dy, dw, dh, push = 0) {
  if (push > 0) { // the camera (living.js)
    const z = 1 + push, w = sw / z, h = sh / z; sx += (sw - w) / 2; sy += (sh - h) * 0.42; sw = w; sh = h;
  }
  airMap = { iw: im.width, ih: im.height, sx, sy, sw, sh, kx: dw / sw, ky: dh / sh, dx, dy, dw, dh };
  x.drawImage(im, sx, sy, sw, sh, dx, dy, dw, dh);
}
const airAt = (fx, fy) => [airMap.dx + (fx * airMap.iw - airMap.sx) * airMap.kx, airMap.dy + (fy * airMap.ih - airMap.sy) * airMap.ky];
// where the camera stays put: the maps (their pins can't move), the flat cards, strips
const STILL = new Set(['map_day', 'map_night', 'missions', 'blanche', 'purrshop', 'ghosts', 'ilm_table', 'photo', 'trapdoor', 'drama1', 'drama2', 'oath']);

// ---- the brushes: soft dots and puffs in any colour, and drifting smoke, each made once
const brushes = {};
function brush(kind, col) {
  const k = kind + col; if (brushes[k]) return brushes[k];
  const s = kind === 'dot' ? 32 : 64, c = document.createElement('canvas'); c.width = c.height = s;
  const y = c.getContext('2d'), g = y.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  if (kind === 'dot') { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.16, `rgba(${col},0.95)`); g.addColorStop(0.42, `rgba(${col},0.28)`); g.addColorStop(1, `rgba(${col},0)`); } // a spark: a bright middle
  else { g.addColorStop(0, `rgba(${col},0.9)`); g.addColorStop(0.35, `rgba(${col},0.5)`); g.addColorStop(0.7, `rgba(${col},0.14)`); g.addColorStop(1, `rgba(${col},0)`); }
  y.fillStyle = g; y.fillRect(0, 0, s, s);
  return (brushes[k] = c);
}
const dab = (x, kind, col, px, py, r, a) => { if (a <= 0.004) return; x.globalAlpha = Math.min(1, a); x.drawImage(brush(kind, col), px - r, py - r, r * 2, r * 2); };
// smoke: a square of cloudy noise that joins up with itself at the edges, tinted
let smokeTile = null; const smokes = {};
function smoke(col) {
  if (smokes[col]) return smokes[col];
  const N = 128;
  if (!smokeTile) {
    const v = new Float32Array(N * N);
    for (let o = 0, f = 4, a = 0.55; o < 4; o++, f *= 2, a *= 0.5) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = (i / N) * f, w = (j / N) * f, i0 = Math.floor(u), j0 = Math.floor(w), s = (z) => z * z * (3 - 2 * z), fu = s(u - i0), fw = s(w - j0), h = (p, r) => hsh((p % f) + (r % f) * 57 + o * 991);
      v[j * N + i] += a * ((h(i0, j0) * (1 - fu) + h(i0 + 1, j0) * fu) * (1 - fw) + (h(i0, j0 + 1) * (1 - fu) + h(i0 + 1, j0 + 1) * fu) * fw);
    }
    smokeTile = document.createElement('canvas'); smokeTile.width = smokeTile.height = N;
    const y = smokeTile.getContext('2d'), d = y.createImageData(N, N);
    for (let i = 0; i < N * N; i++) { const k = clamp((v[i] - 0.4) / 0.36, 0, 1); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = 255 * k * k * (3 - 2 * k); }
    y.putImageData(d, 0, 0);
  }
  const c = document.createElement('canvas'); c.width = c.height = N; const y = c.getContext('2d');
  y.drawImage(smokeTile, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = `rgb(${col})`; y.fillRect(0, 0, N, N);
  return (smokes[col] = c);
}
const soft = (x) => { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'low'; }; // stretching something blurry: the plain way looks the same as the story pictures' and costs a tenth
// banks of fog between two heights (fractions of the stage), rolling sideways: each is two sheets of smoke at different speeds (one, on
// Light). They're all drawn small, then stretched over the stage in one go. y1 of 1 or more: it lies on the ground, thickest at the
// bottom. a: how thick; v: speed (and direction); s: how big its clouds are. edges [[colour, strength, how far in it starts]]: the stage's
// edges closing in, over the fog
let fogCv = null, fogAll = null;
function fog(x, W, H, t, banks, edges = []) {
  const w = Math.ceil(W / 3), h = Math.ceil(H / 3);
  if (!banks.length && !edges.length) return;
  if (!fogCv) { fogCv = document.createElement('canvas'); fogAll = document.createElement('canvas'); }
  [fogCv, fogAll].forEach((c) => { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } });
  const y = fogCv.getContext('2d'), all = fogAll.getContext('2d'); all.clearRect(0, 0, w, h);
  banks.forEach(({ a = 0.3, y0 = 0.5, y1 = 1, col = '150,170,200', v = 1, s = 1 }) => {
    const im = smoke(col), end = h * Math.min(1, y1); y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, w, h);
    [[100, 50, 0.0028, 0.9], [64, 35, -0.0018, 0.6]].slice(0, airLevel()).forEach(([tw, th, sp, al], i) => {
      tw *= s; th *= s; y.globalAlpha = al;
      const ox = (((t * sp * v) % tw) + tw) % tw, oy = h * y0 - th * 0.3 * i + Math.sin(t / 5200 + i * 2) * 2;
      for (let py = oy; py < end; py += th) for (let px = ox - tw; px < w; px += tw) y.drawImage(im, px, py, tw, th);
    });
    const g = y.createLinearGradient(0, h * y0, 0, end); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.8)'); g.addColorStop(1, y1 >= 1 ? '#000' : 'rgba(0,0,0,0)');
    y.globalAlpha = 1; y.globalCompositeOperation = 'destination-in'; y.fillStyle = g; y.fillRect(0, 0, w, h);
    all.globalAlpha = Math.min(0.9, a * 1.7); all.drawImage(fogCv, 0, 0);
  });
  all.globalAlpha = 1;
  edges.forEach(([col, a, inner = 0.34]) => {
    const g = all.createRadialGradient(w / 2, h * 0.47, h * inner, w / 2, h * 0.47, w * 0.66); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${a})`);
    all.fillStyle = g; all.fillRect(0, 0, w, h);
  });
  x.globalAlpha = 1; x.drawImage(fogAll, 0, 0, W, H);
}
// the picture's own lights: a small copy of it with only the brightest parts left, blurred, laid back over it as light. (Multiplying it by
// itself does that without reading its pixels, which a game opened straight from a file isn't allowed to do)
const glows = {};
function glowOf(key, im, hard) {
  if (glows[key]) return glows[key];
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const y = c.getContext('2d'); y.imageSmoothingEnabled = true; y.imageSmoothingQuality = 'high'; return [c, y]; };
  const w = 192, h = Math.round((192 * im.height) / im.width), [c, y] = cv(w, h); y.drawImage(im, 0, 0, w, h);
  for (let i = 0; i < hard; i++) { const [d, z] = cv(w, h); z.drawImage(c, 0, 0); y.globalCompositeOperation = 'multiply'; y.drawImage(d, 0, 0); }
  y.globalCompositeOperation = 'source-over';
  let last = c; [2, 4, 8, 4, 2].forEach((k) => { const [d, z] = cv(Math.ceil(w / k), Math.ceil(h / k)); z.drawImage(last, 0, 0, d.width, d.height); last = d; });
  return (glows[key] = last);
}
// how a light behaves over time: about 1, never above 1.15
const FLICKER = {
  lamp: (t) => 0.95 + 0.05 * Math.sin(t / 900) - 0.05 * wob(t / 160),
  candle: (t) => 0.72 + 0.4 * wob(t / 130) * wob(t / 410 + 9),
  moon: (t) => 0.85 + 0.15 * Math.sin(t / 3600),
  neon: (t) => (hsh(Math.floor(t / 5200)) > 0.6 && (t % 5200) > 4700 && (t % 260) < 120 ? 0.35 : 0.94 + 0.06 * Math.sin(t / 240)),
  bad: (t) => { const c = Math.floor(t / 6100), p = t % 6100; return hsh(c) > 0.35 && ((p > 3000 && p < 3110) || (p > 3420 && p < 3500) || (hsh(c + 0.5) > 0.6 && p > 3900 && p < 4500)) ? 0.12 : 0.94 + 0.06 * wob(t / 120); }, // a dying bulb: it cuts out now and then, never faster than three times a second
  beat: (t) => { const p = (t % 1100) / 1100; return 0.45 + 0.55 * Math.max(0, 1 - Math.abs(p - 0.12) * 9); }, // a heart monitor
  eyes: (t) => 0.75 + 0.25 * Math.sin(t / 620),
};
const flick = (kind, t) => (CALM.matches ? 0.95 : FLICKER[kind || 'lamp'](t));

// ---- what's in the air of each picture. Places are fractions of the picture; colours are 'r,g,b'.
//   glow [strength, FLICKER kind, hardness]: the picture's own lights. dark: how much the room dims when a bad bulb cuts out
//   spots [[x, y, radius in stage units, colour, strength, kind]]: a light of its own     blink [[x, y, radius, colour, period ms]]
//   beams [[x0, y0, x1, y1, dx, dy, colour, strength]]: light through a window: its edge (x0, y0 to x1, y1), swept by (dx, dy)
//   fog (one or a list, see fog())   dust, embers [how many, colour]   leaves [how many, [colours]]   steam [[x, y, height]]
//   water [[x0, y0, x1, y1, how many, colour]]: glints
//   pane [glass(...) or [x, y, x, y, ...]]: the glass of a window with rain running down it, each pane traced round, so nothing falls on the frame, a
//     curtain or anybody's head. Only a window you can see out of: not one that's boarded up, curtained, frosted or too dark to tell.  wet: 1: no such window, but the rain on the roof can be heard
//   ground: how far down the wet ground starts: raindrops land there (when it's raining)
//   peek [[x, y, gap between the eyes, size, colour, period s]]: eyes that open in the dark for a moment
//   ride: the picture is on wheels (handheld(), dread.js)
//   vig: darker edges       snd: what you hear (airSound): wind, fire, drip, drone, birds
const WARM = '255,196,120', SUN = '255,226,170', COLD = '150,190,235', MOON = '165,190,255', AUTUMN = ['#c8662a', '#d98a35', '#a8472a', '#e0a94a'], LEAF = ['#7f9a3c', '#b8a83e', '#c98a35'];
// a pane of glass with upright sides: its left and right, its top at the left and at the right, its bottom at the left and at the right
const glass = (x0, x1, a, b, c, d) => [x0, a, x1, b, x1, d, x0, c];
const AIR = {
  // the city
  city: { glow: [0.5, 'lamp', 2], fog: [{ a: 0.2, y0: 0.42, y1: 0.8, col: '120,135,190', v: 0.6 }, { a: 0.18, y0: -0.1, y1: 0.4, col: '60,70,115', v: 1.4, s: 1.7 }], water: [[0.36, 0.7, 0.86, 0.94, 26, '255,190,110']], blink: [[0.867, 0.18, 5, '255,60,60', 2600], [0.448, 0.2, 4, '255,60,60', 3400], [0.254, 0.25, 4, '255,60,60', 2900]] },
  nightcity: { glow: [0.5, 'lamp', 2], fog: [{ a: 0.24, y0: 0.42, y1: 0.8, col: '115,130,185', v: 0.6 }, { a: 0.2, y0: -0.1, y1: 0.4, col: '60,70,115', v: 1.4, s: 1.7 }], water: [[0.36, 0.7, 0.86, 0.94, 26, '255,190,110']], blink: [[0.867, 0.18, 5, '255,60,60', 2600], [0.448, 0.2, 4, '255,60,60', 3400]], vig: 0.25 },
  cityday: { fog: [{ a: 0.2, y0: 0.35, y1: 0.75, col: '225,235,250', v: 0.5 }], water: [[0.37, 0.67, 0.8, 0.94, 34, '255,255,255']] },
  street: { glow: [0.6, 'lamp', 2], spots: [[0.82, 0.22, 46, '255,180,90', 0.22, 'bad']], fog: { a: 0.3, y0: 0.5, y1: 1, col: '120,140,185', v: 0.8 }, water: [[0.44, 0.72, 0.95, 0.97, 18, '255,190,110']], ground: 0.66, vig: 0.3 },
  walk: { glow: [0.6, 'lamp', 2], fog: { a: 0.3, y0: 0.55, y1: 1, col: '120,140,185', v: 0.8 }, water: [[0.44, 0.72, 0.95, 0.97, 18, '255,190,110']], ground: 0.66, vig: 0.35 },
  fight: { glow: [0.6, 'lamp', 2], spots: [[0.92, 0.13, 46, '255,180,90', 0.24, 'bad']], fog: { a: 0.3, y0: 0.42, y1: 1, col: '120,140,190', v: 0.9 }, water: [[0.1, 0.62, 0.95, 0.97, 22, '255,190,110']], ground: 0.5 },
  wren_tail: { glow: [0.55, 'lamp', 2], fog: { a: 0.26, y0: 0.5, y1: 1, col: '120,140,185' }, water: [[0.05, 0.62, 0.6, 0.95, 14, '255,190,110']], vig: 0.25 },
  reach: { glow: [0.4, 'lamp', 2], spots: [[0.78, 0.13, 50, '255,170,80', 0.22, 'candle'], [0.26, 0.26, 30, MOON, 0.2, 'moon']], embers: [16, '255,214,120'], vig: 0.35 },
  sit: { glow: [0.4, 'lamp', 2], spots: [[0.84, 0.12, 48, '255,170,80', 0.22, 'candle'], [0.575, 0.07, 26, MOON, 0.22, 'moon']], water: [[0.5, 0.62, 0.62, 0.95, 8, '255,180,100'], [0.9, 0.85, 0.97, 0.98, 4, '255,180,100']], fog: { a: 0.16, y0: 0.55, y1: 1, col: '120,140,185' } },
  avenue: { glow: [0.35, 'lamp', 3], leaves: [5, AUTUMN], water: [[0.3, 0.66, 0.85, 0.97, 24, '255,215,160']], ground: 0.66 },
  busstop: { glow: [0.3, 'lamp', 3], leaves: [4, AUTUMN], water: [[0.55, 0.7, 0.98, 0.97, 16, '255,215,160']] },
  vellgate: { glow: [0.45, 'lamp', 2], leaves: [9, AUTUMN], water: [[0.18, 0.74, 0.98, 0.97, 30, '255,195,110']], fog: { a: 0.16, y0: 0.6, y1: 1, col: '150,150,190' }, ground: 0.76 },
  vellhall: { glow: [0.42, 'lamp', 2], dust: [16, WARM] },
  winniesign: { glow: [0.35, 'lamp', 2], dust: [12, WARM] },
  kazmeals: { glow: [0.35, 'lamp', 2], fog: { a: 0.12, y0: 0.6, y1: 1, col: '170,160,190' } },
  map_day: { fog: [{ a: 0.22, y0: -0.4, y1: 1.6, col: '30,45,70', v: 1.5, s: 2.6 }, { a: 0.3, y0: -0.4, y1: 1.6, col: '255,255,255', v: 1.7, s: 2.3 }] },
  map_night: { glow: [0.4, 'lamp', 1], fog: { a: 0.34, y0: -0.4, y1: 1.6, col: '50,62,110', v: 1.4, s: 2.4 }, vig: 0.3 },
  // ten years ago: one cellar three times (candles, and cold light down the stairs), and what was waiting outside
  past_cultist: { glow: [0.5, 'candle', 2], spots: [[0.1, 0.15, 62, '255,165,80', 0.34, 'candle'], [0.272, 0.185, 58, '255,165,80', 0.32, 'candle'], [0.349, 0.238, 34, '255,165,80', 0.26, 'candle']], dust: [14, '255,190,120'], vig: 0.35, snd: ['fire', 'drip'] },
  past_pair: { glow: [0.5, 'candle', 2], spots: [[0.108, 0.16, 62, '255,165,80', 0.34, 'candle'], [0.255, 0.19, 40, '255,165,80', 0.28, 'candle']], dust: [14, '255,190,120'], vig: 0.3, snd: ['fire'] },
  past_cellar: { glow: [0.5, 'candle', 2], spots: [[0.105, 0.16, 66, '255,165,80', 0.34, 'candle'], [0.275, 0.2, 66, '255,165,80', 0.34, 'candle'], [0.365, 0.25, 40, '255,165,80', 0.28, 'candle']], dust: [14, '255,190,120'], fog: { a: 0.16, y0: 0.6, y1: 1, col: '120,70,70', v: 0.6 }, vig: 0.4, snd: ['fire', 'drone'] },
  past_ghosts: { glow: [0.3, 'lamp', 3], spots: [[0.563, 0.32, 44, '255,180,90', 0.3, 'lamp'], [0.777, 0.064, 17, '255,110,40', 0.5, 'eyes'], [0.893, 0.2, 17, '255,90,40', 0.5, 'eyes'], [0.174, 0.168, 14, '255,120,60', 0.42, 'eyes'], [0.866, 0.514, 13, '255,90,40', 0.42, 'eyes']], leaves: [5, AUTUMN], fog: { a: 0.24, y0: 0.35, y1: 0.8, col: '110,120,165', v: 1 }, ground: 0.72, water: [[0.77, 0.72, 0.98, 0.95, 14, '255,190,110']], snd: ['wind', 'drone'] },
  // home
  morning: { beams: [[0.695, -0.05, 0.695, 0.42, -0.62, 0.55, '255,205,130', 0.34], [0.695, 0.08, 0.695, 0.3, -0.5, 0.72, '255,205,130', 0.2]], dust: [34, SUN], snd: ['birds'] },
  home: { spots: [[0.365, 0.44, 62, '90,190,255', 0.3, 'candle']], vig: 0.35,
    pane: [glass(0.696, 0.718, 0, 0, 0.123, 0.114), glass(0.735, 0.8, 0, 0, 0.108, 0.082), glass(0.816, 0.896, 0, 0, 0.071, 0.046), glass(0.906, 0.943, 0, 0, 0.036, 0.022),
      glass(0.696, 0.718, 0.15, 0.143, 0.358, 0.355), glass(0.735, 0.8, 0.136, 0.112, 0.352, 0.342), glass(0.816, 0.896, 0.1, 0.075, 0.336, 0.325), glass(0.906, 0.943, 0.066, 0.056, 0.322, 0.317),
      glass(0.696, 0.718, 0.385, 0.381, 0.44, 0.44), glass(0.735, 0.8, 0.377, 0.366, 0.49, 0.485), glass(0.816, 0.896, 0.362, 0.352, 0.48, 0.471), glass(0.906, 0.932, 0.348, 0.346, 0.47, 0.467)] },
  cereal: { spots: [[0.365, 0.53, 34, '150,190,235', 0.2, 'candle']], dust: [10, '190,200,215'],
    pane: [glass(0.696, 0.718, 0, 0, 0.123, 0.114), glass(0.732, 0.799, 0, 0, 0.108, 0.08), glass(0.813, 0.893, 0, 0, 0.073, 0.045), glass(0.906, 0.95, 0, 0, 0.036, 0.02),
      glass(0.696, 0.718, 0.15, 0.143, 0.357, 0.354), glass(0.732, 0.799, 0.136, 0.112, 0.351, 0.341), glass(0.813, 0.893, 0.1, 0.075, 0.338, 0.326), glass(0.906, 0.95, 0.064, 0.053, 0.321, 0.312),
      glass(0.696, 0.718, 0.385, 0.381, 0.44, 0.44), glass(0.732, 0.799, 0.376, 0.364, 0.488, 0.483), glass(0.813, 0.893, 0.362, 0.351, 0.483, 0.475), glass(0.906, 0.945, 0.346, 0.34, 0.472, 0.467)], steam: [[0.275, 0.82, 26]], vig: 0.25 },
  // the same room with nobody in it (homeArt(), city.js)
  room_day: { snd: ['birds'] },
  room_grey: {
    pane: [glass(0.6908, 0.7117, 0, 0, 0.119, 0.1137), glass(0.7255, 0.7943, 0, 0, 0.1052, 0.0818), glass(0.8092, 0.8906, 0, 0, 0.0755, 0.0457), glass(0.9049, 0.9486, 0, 0, 0.0393, 0.0234),
      glass(0.6908, 0.7117, 0.1456, 0.1403, 0.3507, 0.3496), glass(0.7255, 0.7949, 0.1318, 0.1084, 0.3475, 0.339), glass(0.8092, 0.8917, 0.0999, 0.0733, 0.3348, 0.3231), [0.9049, 0.067, 0.948, 0.0542, 0.9414, 0.3156, 0.9049, 0.3199],
      glass(0.6908, 0.7123, 0.3762, 0.3741, 0.4368, 0.4368), glass(0.7261, 0.7961, 0.3709, 0.3624, 0.4772, 0.475), glass(0.8098, 0.8935, 0.3592, 0.3486, 0.4718, 0.4665), [0.9067, 0.3454, 0.939, 0.3411, 0.9336, 0.4612, 0.9067, 0.4633]] },
  room_night: { vig: 0.3,
    pane: [glass(0.6944, 0.7189, 0, 0, 0.1233, 0.1137), glass(0.7327, 0.8002, 0, 0, 0.1073, 0.0797), glass(0.8158, 0.8947, 0, 0, 0.0733, 0.0425), glass(0.9055, 0.9468, 0, 0, 0.0372, 0.0213),
      glass(0.6944, 0.7189, 0.152, 0.1435, 0.3592, 0.356), glass(0.7327, 0.8008, 0.1371, 0.1126, 0.3518, 0.3411), glass(0.8158, 0.8953, 0.1063, 0.0755, 0.3379, 0.3241), [0.9055, 0.0701, 0.9462, 0.0563, 0.9384, 0.3167, 0.9055, 0.322],
      glass(0.6956, 0.7189, 0.3836, 0.3804, 0.44, 0.44), glass(0.7392, 0.8014, 0.3762, 0.3677, 0.4888, 0.4835), glass(0.8164, 0.8953, 0.3624, 0.3518, 0.4803, 0.474), [0.9061, 0.3475, 0.936, 0.3443, 0.9288, 0.4687, 0.9061, 0.4708]] },
  // 9 Lantern Row
  lantern: { leaves: [8, LEAF], beams: [[0.1, 0, 0.5, 0, 0.4, 0.9, SUN, 0.08]], water: [[0.03, 0.78, 0.5, 0.96, 12, '255,240,210']], ground: 0.86 },
  lantern_wet: { leaves: [8, LEAF], beams: [[0.1, 0, 0.5, 0, 0.4, 0.9, SUN, 0.09]], snd: ['birds'] },
  john_door: { leaves: [6, LEAF], beams: [[0.1, 0, 0.5, 0, 0.4, 0.9, SUN, 0.08]], fog: { a: 0.14, y0: 0.6, y1: 1, col: '200,205,215', v: 0.5 } },
  john_look: { leaves: [6, LEAF], vig: 0.35 },
  door: { leaves: [4, LEAF], beams: [[0, 0, 0.4, 0, 0.4, 1, SUN, 0.09]] },
  farewell: { leaves: [5, AUTUMN], dust: [14, SUN], beams: [[0, 0, 0.35, 0, 0.4, 1, SUN, 0.1]] },
  parlour: { glow: [0.7, 'candle', 1], spots: [[0.482, 0.575, 72, '255,165,80', 0.42, 'candle']], dust: [16, '255,190,120'], fog: { a: 0.1, y0: 0.6, y1: 1, col: '170,140,120', v: 0.4 }, snd: ['fire'] },
  ranks: { glow: [0.5, 'candle', 2], spots: [[0.908, 0.59, 84, '255,165,80', 0.36, 'candle']], dust: [14, '255,190,120'], snd: ['fire'], vig: 0.25 },
  lesson: { glow: [0.5, 'candle', 2], spots: [[0.905, 0.6, 90, '255,165,80', 0.4, 'candle']], dust: [14, '255,190,120'], snd: ['fire'], vig: 0.25 },
  kaz: { glow: [0.55, 'candle', 2], spots: [[0.46, 0.5, 46, '255,165,80', 0.3, 'candle'], [0.125, 0.4, 34, '255,165,80', 0.24, 'candle'], [0.985, 0.55, 40, '255,165,80', 0.26, 'candle']], steam: [[0.655, 0.46, 34]], dust: [10, '255,190,120'], snd: ['fire'] },
  laundry: { glow: [0.4, 'lamp', 2], spots: [[0.98, 0.54, 44, '255,170,80', 0.28, 'candle'], [0.803, 0.42, 26, '255,170,80', 0.22, 'candle']] },
  library: { glow: [0.5, 'candle', 2], beams: [[0.755, 0.17, 0.83, 0.17, -0.2, 0.62, '190,205,255', 0.13]], dust: [36, WARM], snd: ['fire'] },
  library_gren: { glow: [0.45, 'candle', 2], beams: [[0.755, 0.17, 0.83, 0.17, -0.2, 0.62, '190,205,255', 0.12]], dust: [30, WARM], snd: ['fire'] },
  // Chainer Street
  site: { leaves: [6, LEAF], beams: [[0, 0, 0.3, 0, 0.45, 0.95, SUN, 0.1]], dust: [22, SUN], snd: ['wind', 'birds'] },
  meet: { leaves: [7, AUTUMN], beams: [[0, 0, 0.35, 0, 0.45, 0.95, SUN, 0.1]], dust: [16, SUN], snd: ['wind'] },
  scaffold: { leaves: [5, AUTUMN], embers: [14, '255,80,80'], fog: { a: 0.16, y0: 0.55, y1: 1, col: '215,215,205', v: 1.4 }, snd: ['wind'] },
  // Blanche's
  clinic: { glow: [0.18, 'neon', 3], dust: [8, '230,235,245'] },
  hug: { glow: [0.18, 'neon', 3], dust: [12, SUN] },
  recovery: { glow: [0.25, 'lamp', 3], spots: [[0.147, 0.3, 40, '80,255,190', 0.3, 'beat']], dust: [8, '230,235,245'] },
  // Hollin Road
  hhouse: { glow: [0.5, 'lamp', 2], spots: [[0.9, 0.1, 56, '255,170,80', 0.26, 'bad']], fog: { a: 0.36, y0: 0.42, y1: 0.95, col: '100,120,165', v: 0.8 }, water: [[0.45, 0.72, 0.93, 0.97, 18, '255,180,90']], ground: 0.74, blink: [[0.53, 0.28, 12, '140,190,255', 13000]], vig: 0.35, snd: ['wind'] },
  leave: { glow: [0.45, 'lamp', 2], fog: { a: 0.28, y0: 0.42, y1: 0.95, col: '100,120,165', v: 0.7 }, water: [[0.38, 0.75, 0.95, 0.97, 16, '255,180,90']], ground: 0.76, vig: 0.25, snd: ['wind'] },
  hinside: { glow: [0.6, 'bad', 1], dark: 0.5, spots: [[0.545, 0.19, 70, '255,185,105', 0.26, 'bad']], dust: [26, '235,205,160'], fog: { a: 0.22, y0: 0.5, y1: 1, col: '130,125,130', v: 0.5 }, wet: 1, peek: [[0.545, 0.4, 0.011, 1.5, '190,225,255', 16], [0.09, 0.14, 0.01, 1.3, '190,225,255', 23]], vig: 0.4, snd: ['wind', 'creak'] },
  photo: { dust: [22, '255,215,160'], vig: 0.45, snd: ['wind'] },
  garden: { leaves: [5, AUTUMN], fog: { a: 0.14, y0: 0.55, y1: 0.85, col: '150,165,165', v: 0.8 }, ground: 0.72, vig: 0.25, snd: ['wind'] },
  yard: { glow: [0.5, 'candle', 2], spots: [[0.15, 0.22, 60, '255,180,90', 0.26, 'candle']], fog: { a: 0.36, y0: 0.42, y1: 1, col: '110,135,150', v: 1 }, ground: 0.66, water: [[0.33, 0.84, 0.52, 0.95, 6, '220,230,255']], peek: [[0.42, 0.3, 0.01, 1.3, '200,230,255', 19], [0.63, 0.27, 0.009, 1.2, '200,230,255', 27]], vig: 0.35, snd: ['wind', 'creak'] },
  trapdoor: { glow: [0.5, 'candle', 2], spots: [[0.093, 0.32, 46, '255,180,90', 0.26, 'candle']], water: [[0.2, 0.76, 0.38, 0.95, 7, '220,230,255']], snd: ['wind', 'creak'] },
  cellar: { beams: [[0.565, 0.09, 0.63, 0.09, -0.02, 0.55, '140,155,230', 0.26]], dust: [16, '170,180,230'], fog: { a: 0.26, y0: 0.45, y1: 1, col: '80,80,115', v: 0.5 }, water: [[0.57, 0.36, 0.65, 0.68, 6, '190,200,255']], vig: 0.4, snd: ['drip', 'drone'] },
  cellar_dark: { beams: [[0.565, 0.09, 0.63, 0.09, -0.02, 0.5, '120,135,200', 0.1]], fog: { a: 0.2, y0: 0.3, y1: 1, col: '60,55,80', v: 0.6 }, peek: [[0.3, 0.36, 0.013, 1.7, '255,90,60', 7], [0.7, 0.42, 0, 2.2, '255,120,60', 9], [0.52, 0.27, 0.01, 1.3, '255,90,60', 11], [0.62, 0.33, 0, 1.7, '255,150,70', 8], [0.41, 0.42, 0.012, 1.6, '255,80,60', 13], [0.8, 0.3, 0, 1.4, '255,120,60', 10]], vig: 0.5, snd: ['drip', 'drone'] },
  shed: { dust: [12, '200,170,150'], fog: { a: 0.3, y0: 0.4, y1: 1, col: '95,60,70', v: 0.7 }, vig: 0.45, snd: ['drip', 'drone'] },
  // the Drowned Rat
  bar: { glow: [0.4, 'lamp', 2], fog: { a: 0.17, y0: 0, y1: 0.75, col: '220,170,130', v: 0.5 }, steam: [[0.585, 0.93, 60]],
    pane: [glass(0, 0.029, 0, 0, 0.022, 0.037), glass(0.047, 0.09, 0, 0, 0.047, 0.067), glass(0.094, 0.121, 0, 0, 0.071, 0.086), glass(0, 0.029, 0.052, 0.063, 0.2, 0.2), glass(0.047, 0.089, 0.061, 0.079, 0.165, 0.16), [0.094, 0.085, 0.12, 0.096, 0.12, 0.112, 0.108, 0.13, 0.104, 0.155, 0.094, 0.16],
      glass(0.166, 0.197, 0, 0, 0.022, 0.044), glass(0.166, 0.196, 0.039, 0.054, 0.117, 0.13), glass(0.166, 0.192, 0.13, 0.142, 0.19, 0.19), glass(0.201, 0.218, 0, 0, 0.046, 0.055), glass(0.201, 0.218, 0.062, 0.071, 0.128, 0.128), glass(0.223, 0.244, 0, 0, 0.058, 0.071), glass(0.223, 0.24, 0.076, 0.086, 0.13, 0.135), glass(0.25, 0.272, 0, 0, 0.076, 0.088), glass(0.25, 0.272, 0.097, 0.11, 0.156, 0.164)] },
  barmad: { glow: [0.5, 'bad', 2], dark: 0.4, fog: [{ a: 0.4, y0: 0, y1: 0.8, col: '120,40,120', v: 1.2 }, { a: 0.3, y0: 0.5, y1: 1, col: '110,15,45', v: -1.4 }], embers: [14, '255,70,90'], vig: 0.5, snd: ['drone'] },
  barbg: { glow: [0.6, 'bad', 1], dark: 0.35, spots: [[0.345, 0.36, 44, '255,140,60', 0.3, 'neon']], dust: [18, '235,205,150'], fog: { a: 0.2, y0: 0.4, y1: 1, col: '135,115,95', v: 0.5 }, vig: 0.3,
    pane: [glass(0.022, 0.071, 0, 0, 0.143, 0.166), glass(0.079, 0.116, 0, 0.018, 0.17, 0.185), glass(0.022, 0.071, 0.16, 0.181, 0.311, 0.322), glass(0.079, 0.116, 0.186, 0.2, 0.324, 0.33), glass(0.022, 0.071, 0.329, 0.337, 0.388, 0.398), glass(0.079, 0.116, 0.341, 0.346, 0.4, 0.4),
      glass(0.14, 0.161, 0, 0, 0.016, 0.034), glass(0.14, 0.161, 0.046, 0.064, 0.196, 0.207), glass(0.14, 0.161, 0.213, 0.221, 0.332, 0.336), glass(0.14, 0.161, 0.35, 0.353, 0.402, 0.402), glass(0.169, 0.194, 0, 0, 0.042, 0.066), glass(0.169, 0.194, 0.074, 0.094, 0.211, 0.223), glass(0.169, 0.194, 0.226, 0.236, 0.338, 0.342), glass(0.169, 0.194, 0.355, 0.358, 0.402, 0.402),
      glass(0.201, 0.217, 0, 0, 0.074, 0.087), glass(0.201, 0.217, 0.1, 0.113, 0.227, 0.234), glass(0.201, 0.217, 0.24, 0.247, 0.343, 0.346), glass(0.201, 0.217, 0.36, 0.361, 0.402, 0.402)] },
  jukebox: { pane: [glass(0, 0.042, 0, 0, 0.114, 0.134), glass(0.063, 0.121, 0, 0, 0.144, 0.168), glass(0, 0.042, 0.156, 0.174, 0.584, 0.596), glass(0.063, 0.121, 0.186, 0.206, 0.6, 0.611), [0, 0.622, 0.04, 0.631, 0.034, 0.932, 0, 0.932], glass(0.063, 0.121, 0.641, 0.652, 0.938, 0.938)],
    fog: { a: 0.26, y0: 0.4, y1: 1, col: '95,30,85', v: 0.8 }, embers: [8, '200,80,200'], vig: 0.45, snd: ['drone'] },
  truedaemon: { glow: [0.45, 'bad', 2], dark: 0.35, embers: [26, '255,60,90'], snd: ['drone'],
    pane: [glass(0.018, 0.073, 0, 0, 0.142, 0.168), glass(0.079, 0.115, 0, 0.026, 0.172, 0.188), glass(0.018, 0.073, 0.162, 0.186, 0.31, 0.322), glass(0.079, 0.115, 0.191, 0.205, 0.324, 0.33), glass(0.018, 0.073, 0.329, 0.337, 0.418, 0.418), glass(0.079, 0.115, 0.341, 0.346, 0.418, 0.418),
      glass(0.139, 0.162, 0, 0, 0.012, 0.032), glass(0.139, 0.162, 0.048, 0.066, 0.196, 0.207), glass(0.139, 0.162, 0.215, 0.223, 0.336, 0.341), glass(0.139, 0.162, 0.352, 0.355, 0.422, 0.422), glass(0.169, 0.192, 0, 0, 0.042, 0.062), glass(0.169, 0.192, 0.076, 0.092, 0.212, 0.223), glass(0.169, 0.192, 0.229, 0.238, 0.343, 0.347), glass(0.169, 0.192, 0.357, 0.36, 0.422, 0.422),
      glass(0.2, 0.214, 0, 0, 0.072, 0.082), glass(0.2, 0.214, 0.1, 0.11, 0.227, 0.233), glass(0.2, 0.214, 0.243, 0.249, 0.349, 0.352), glass(0.2, 0.214, 0.363, 0.365, 0.422, 0.422)] },
  aftermath: { fog: [{ a: 0.42, y0: 0, y1: 0.8, col: '120,15,30', v: 0.8, s: 1.3 }, { a: 0.3, y0: 0.5, y1: 1, col: '60,5,20', v: -0.6 }], embers: [18, '255,90,70'], vig: 0.4, snd: ['wind'],
    pane: [glass(0.068, 0.119, 0, 0, 0.123, 0.154), [0.126, 0, 0.142, 0, 0.16, 0.022, 0.16, 0.168, 0.126, 0.155], [0.068, 0.142, 0.119, 0.17, 0.119, 0.24, 0.092, 0.255, 0.068, 0.262], [0.126, 0.174, 0.16, 0.183, 0.16, 0.228, 0.14, 0.224, 0.126, 0.232], glass(0.182, 0.205, 0, 0, 0.02, 0.043), glass(0.182, 0.205, 0.046, 0.064, 0.184, 0.194), glass(0.211, 0.246, 0, 0, 0.048, 0.077), glass(0.211, 0.246, 0.07, 0.098, 0.196, 0.21)] },
  // the old cemetery
  cemetery: { glow: [0.5, 'moon', 2], spots: [[0.84, 0.1, 46, MOON, 0.3, 'moon']], fog: [{ a: 0.5, y0: 0.45, y1: 1, col: '115,130,185', v: 0.9 }, { a: 0.2, y0: 0.3, y1: 0.7, col: '90,100,150', v: -0.6 }], embers: [7, '130,220,255'], leaves: [4, AUTUMN], ground: 0.7, peek: [[0.695, 0.42, 0.009, 1.3, '150,215,255', 15]], vig: 0.35, snd: ['wind', 'owl'] },
  tombs: { glow: [0.5, 'moon', 2], spots: [[0.645, 0.055, 40, MOON, 0.3, 'moon']], fog: { a: 0.44, y0: 0.45, y1: 1, col: '115,130,185', v: 0.9 }, embers: [6, '130,220,255'], peek: [[0.23, 0.37, 0.011, 1.5, '150,215,255', 11], [0.895, 0.4, 0.011, 1.5, '150,215,255', 14]], vig: 0.4, snd: ['wind', 'owl'] },
  cemparty: { glow: [0.4, 'moon', 2], fog: { a: 0.32, y0: 0.5, y1: 1, col: '115,130,185', v: 0.7 }, leaves: [4, AUTUMN], vig: 0.25, snd: ['wind', 'owl'] },
  cemhurt: { glow: [0.4, 'moon', 2], fog: { a: 0.36, y0: 0.5, y1: 1, col: '115,130,185', v: 0.7 }, ground: 0.8, vig: 0.35, snd: ['wind'] },
  mausoleum: { fog: [{ a: 0.42, y0: 0.45, y1: 1, col: '105,120,165', v: 0.7 }, { a: 0.18, y0: 0.05, y1: 0.7, col: '90,105,150', v: -0.5 }], dust: [16, '150,190,235'], spots: [[0.515, 0.3, 70, '90,140,220', 0.16, 'eyes']], peek: [[0.21, 0.36, 0.011, 1.4, '140,215,255', 13], [0.8, 0.34, 0.011, 1.4, '140,215,255', 17]], vig: 0.45, snd: ['wind', 'drone'] },
  revenant: { glow: [0.6, 'eyes', 1], spots: [[0.577, 0.35, 20, '120,230,255', 0.6, 'eyes'], [0.64, 0.32, 18, '120,230,255', 0.55, 'eyes'], [0.6, 0.36, 90, '70,170,220', 0.24, 'eyes']], fog: [{ a: 0.4, y0: 0.25, y1: 1, col: '95,150,180', v: 1.3 }, { a: 0.2, y0: 0, y1: 0.6, col: '70,110,150', v: -1 }], embers: [18, '130,225,255'], vig: 0.45, snd: ['drone', 'wind'] },
  // St. Cassian's: sunlight everywhere. While you search the Gryphon Quarter, a chill passes over it now and then
  cassian: { leaves: [12, ['#b79be0', '#9a7fd0', '#cdb4ee', '#d9b545']], beams: [[0, 0, 0.35, 0, 0.45, 0.95, SUN, 0.09]], dust: [12, SUN], snd: ['birds'] },
  cassian_hall: { beams: [[0.08, 0.06, 0.2, 0.52, 0.36, 0.46, SUN, 0.22], [0.31, 0.12, 0.345, 0.46, 0.22, 0.42, SUN, 0.18]], dust: [34, SUN], snd: ['birds'] },
  gryphon: { beams: [[0.07, 0.06, 0.18, 0.56, 0.38, 0.42, SUN, 0.22], [0.34, 0.16, 0.4, 0.5, 0.24, 0.4, SUN, 0.18]], dust: [34, SUN], glow: [0.2, 'candle', 3], chill: true },
  drama1: { dust: [10, SUN] }, drama2: { dust: [10, SUN] },
  // the end of act 1 (story-act1.js)
  market: { glow: [0.3, 'lamp', 3], leaves: [7, AUTUMN], beams: [[0, 0, 0.35, 0, 0.45, 0.95, SUN, 0.07]], snd: ['birds', 'wind'] },
  market_crowd: { glow: [0.3, 'lamp', 3], leaves: [8, AUTUMN], beams: [[0, 0, 0.35, 0, 0.45, 0.95, SUN, 0.07]], snd: ['birds', 'wind'] },
  purr_wave: { glow: [0.3, 'lamp', 3], leaves: [6, AUTUMN], snd: ['birds', 'wind'] },
  market_show: { glow: [0.3, 'lamp', 3], leaves: [6, AUTUMN] },
  showman: { glow: [0.2, 'eyes', 3], leaves: [4, AUTUMN], vig: 0.3 },
  stacks: { glow: [0.35, 'candle', 2], beams: [[0.02, 0.1, 0.1, 0.1, 0.2, 0.72, SUN, 0.12], [0.185, 0.08, 0.232, 0.08, 0.17, 0.62, SUN, 0.11], [0.272, 0.12, 0.3, 0.12, 0.15, 0.46, SUN, 0.09]], dust: [34, SUN], snd: ['creak'] },
  stacks_blanche: { glow: [0.3, 'lamp', 2], beams: [[0.03, 0.02, 0.12, 0.02, 0.22, 0.9, SUN, 0.1], [0.215, 0.04, 0.27, 0.04, 0.12, 0.78, SUN, 0.08]], dust: [22, SUN], snd: ['creak'] },
  stacks_lady: { glow: [0.35, 'candle', 2], beams: [[0.02, 0.1, 0.1, 0.1, 0.2, 0.72, SUN, 0.1], [0.185, 0.08, 0.232, 0.08, 0.17, 0.62, SUN, 0.09]], dust: [26, SUN], vig: 0.35, snd: ['creak'] },
  irene: { glow: [0.2, 'eyes', 3], dust: [10, '200,215,235'], vig: 0.35 },
  park_crowd: { glow: [0.2, 'lamp', 3], leaves: [12, AUTUMN] },
  park_lady: { glow: [0.2, 'lamp', 3], leaves: [10, AUTUMN], vig: 0.3 },
  grenkov_tells: { glow: [0.5, 'candle', 1], spots: [[0.155, 0.2, 90, '255,165,80', 0.34, 'candle']], dust: [14, '255,190,120'], snd: ['fire'] },
  council: { glow: [0.6, 'candle', 1], spots: [[0.53, 0.59, 70, '255,170,85', 0.36, 'candle'], [0.139, 0.44, 48, '255,165,80', 0.28, 'candle'], [0.635, 0.1, 80, '255,175,95', 0.26, 'candle'], [0.965, 0.25, 52, '255,165,80', 0.26, 'candle']], dust: [16, '255,190,120'], snd: ['fire'] },
  burial: { glow: [0.3, 'lamp', 3], leaves: [8, AUTUMN], water: [[0.4, 0.56, 0.95, 0.96, 22, '255,225,170']], ground: 0.62, snd: ['wind'] },
  // the girls' toilet, and who is in it (the white light round her is view.pale, below)
  toilet_girl: { glow: [0.3, 'lamp', 2], beams: [[0.13, 0.02, 0.22, 0.42, 0.42, 0.5, '255,190,110', 0.2]], dust: [20, '255,205,140'], vig: 0.3, snd: ['drip'] },
  stitches: { glow: [0.25, 'eyes', 3], dust: [10, '200,215,235'], vig: 0.3, snd: ['drip', 'drone'] },
  toilet: { glow: [0.5, 'bad', 2], dark: 0.35, dust: [12, '205,210,200'], fog: { a: 0.2, y0: 0.55, y1: 1, col: '130,140,140', v: 0.5 }, vig: 0.4, snd: ['drip', 'drone'] },
  // Purrsec's
  purrsec: { glow: [0.4, 'neon', 2], spots: [[0.86, 0.11, 60, '190,70,255', 0.3, 'neon'], [0.39, 0.07, 46, '255,190,110', 0.2, 'lamp']], steam: [[0.3, 0.71, 34]], blink: [[0.93, 0.37, 4, '80,170,255', 700], [0.96, 0.42, 4, '80,170,255', 1130], [0.93, 0.45, 4, '90,255,170', 1900]], dust: [8, '200,160,255'] },
  aff_purrsec: { glow: [0.35, 'neon', 2], spots: [[0.79, 0.07, 56, '190,70,255', 0.28, 'neon']], steam: [[0.1, 0.67, 34]], dust: [8, '200,160,255'] },
  // time with the others
  kazbus: { ride: 1, pane: [[0.067, 0, 0.178, 0, 0.292, 0.1, 0.25, 0.104, 0.212, 0.11, 0.183, 0.15, 0.175, 0.185, 0.15, 0.2, 0.139, 0.27, 0.139, 0.34, 0.15, 0.385, 0.165, 0.42, 0.158, 0.44, 0.128, 0.485, 0.118, 0.53, 0.096, 0.585, 0.059, 0.61]], glow: [0.2, 'neon', 3] },
  billy_cafe: { glow: [0.25, 'lamp', 3], steam: [[0.425, 0.73, 40]], dust: [14, SUN] },
  aff_billy: { glow: [0.35, 'neon', 2], dust: [18, '235,225,205'] },
  aff_blanche: { glow: [0.25, 'lamp', 3], steam: [[0.235, 0.75, 34]], dust: [18, SUN] },
  aff_wren: { leaves: [5, LEAF], steam: [[0.5, 0.45, 34]], dust: [14, SUN], beams: [[0, 0, 0.35, 0, 0.45, 0.95, SUN, 0.09]], snd: ['birds'] },
  aff_grenkov: { glow: [0.35, 'lamp', 2], dust: [20, WARM] },
  aff_isabella: { leaves: [11, AUTUMN], beams: [[0, 0, 0.45, 0, 0.4, 0.95, SUN, 0.13]], dust: [16, SUN], snd: ['birds'] },
  aff_john: { leaves: [6, AUTUMN], dust: [18, SUN], snd: ['birds'] },
  aff_kaz: { glow: [0.4, 'lamp', 2] },
  // the Town Hall, in the rain
  townhall: { glow: [0.45, 'lamp', 2], spots: [[0.14, 0.43, 34, '255,185,95', 0.2, 'lamp'], [0.955, 0.43, 34, '255,185,95', 0.2, 'bad'], [0.57, 0.175, 22, '255,215,150', 0.16, 'lamp']], water: [[0.1, 0.7, 0.92, 0.97, 30, '255,195,110']], fog: { a: 0.2, y0: 0.58, y1: 1, col: '120,135,180', v: 0.8 }, ground: 0.66, vig: 0.25, snd: ['wind'] },
  townhall_turn: { glow: [0.4, 'lamp', 2], water: [[0.55, 0.76, 0.98, 0.97, 12, '255,195,110']], vig: 0.3, snd: ['wind'] },
  stuck: { glow: [0.5, 'candle', 2], spots: [[0.496, 0.58, 70, '255,170,85', 0.34, 'candle'], [0.137, 0.43, 34, '255,170,85', 0.28, 'candle'], [0.925, 0.7, 60, '255,120,50', 0.2, 'candle']], dust: [16, '255,190,120'], snd: ['fire'] },
  river: { water: [[0.6, 0.72, 0.99, 0.8, 30, '255,255,255']], leaves: [7, LEAF], snd: ['birds', 'wind'] },
  river_man: { water: [[0.6, 0.72, 0.99, 0.8, 30, '255,255,255']], leaves: [5, LEAF], vig: 0.2, snd: ['wind'] },
  river_dark: { fog: [{ a: 0.2, y0: 0.4, y1: 0.75, col: '120,120,150', v: 0.8 }], water: [[0.55, 0.5, 0.98, 0.58, 16, '190,200,225']], snd: ['wind', 'drone'] },
  will_face: { spots: [[0.735, 0.26, 26, '255,200,120', 0.25, 'lamp']], leaves: [4, LEAF], vig: 0.25, snd: ['wind', 'drone'] },
  will_down: { spots: [[0.89, 0.01, 30, '255,200,120', 0.25, 'lamp']], vig: 0.25, snd: ['wind', 'drone'] },
  will_eyes: { spots: [[0.46, 0.452, 15, '150,205,255', 0.55, 'eyes'], [0.736, 0.452, 15, '150,205,255', 0.55, 'eyes']], vig: 0.35, snd: ['wind', 'drone'] },
  full_pair: { embers: [14, '200,255,190'], leaves: [4, LEAF], snd: ['wind'] },
  will_dead: { leaves: [5, LEAF], vig: 0.3, snd: ['wind'] },
  john_street: { glow: [0.3, 'lamp', 3], vig: 0.2 },
  john_rain1: { vig: 0.15 }, john_rain2: { vig: 0.2 }, john_photo: { vig: 0.3 }, john_smile: { vig: 0.12 },
  world_rise: { spots: [[0.493, 0.153, 13, '120,215,255', 0.4, 'eyes'], [0.534, 0.149, 11, '120,215,255', 0.35, 'eyes']], vig: 0.25, snd: ['wind', 'drone'] },
  world_sky: { glow: [0.4, 'lamp', 2], spots: [[0.486, 0.122, 13, '120,215,255', 0.4, 'eyes']], water: [[0.37, 0.82, 0.86, 0.97, 24, '255,190,110']], blink: [[0.932, 0.235, 5, '255,60,60', 2600], [0.836, 0.306, 4, '255,60,60', 3400], [0.187, 0.396, 4, '255,60,60', 3000]], vig: 0.25, snd: ['wind', 'drone'] },
  townhall_walk1: { vig: 0.2, snd: ['wind'] }, townhall_walk2: { vig: 0.2, snd: ['wind'] }, townhall_walk3: { vig: 0.2, snd: ['wind'] },
  sayu_kick: { embers: [20, '255,214,120'], glow: [0.3, 'lamp', 2] },
  sayu_wink: { glow: [0.35, 'lamp', 2], vig: 0.2 },
  aff_winnie: { glow: [0.35, 'candle', 2], spots: [[0.03, 0.35, 60, '255,170,80', 0.3, 'candle']], dust: [10, WARM],
    pane: [glass(0.768, 0.847, 0, 0, 0.034, 0.025), glass(0.857, 0.935, 0, 0, 0.021, 0.013), glass(0.768, 0.847, 0.058, 0.048, 0.172, 0.168), glass(0.857, 0.935, 0.046, 0.037, 0.167, 0.163), [0.786, 0.19, 0.847, 0.186, 0.847, 0.315, 0.804, 0.32, 0.804, 0.262, 0.792, 0.218], [0.857, 0.184, 0.935, 0.181, 0.935, 0.2, 0.895, 0.208, 0.889, 0.24, 0.889, 0.305, 0.857, 0.31]] },
};
// the splash arts: sparks in the colour of the principle
Object.entries({ splash: '150,225,205', splash_kratos: '255,80,80', splash_metanoia: '255,160,70', splash_harmonia: '255,215,110', splash_genesis: '150,235,110', splash_gnosis: '190,100,255', splash_apeiron: '90,170,255', isabella: '255,80,90', kazsplash: '90,190,255', grenkovsplash: '220,235,255', grenkovfull: '255,214,120', blanchefull: '150,235,120', blanchesplash: '150,235,120', johnsplash: '255,160,70', sayusplash: '255,214,110', winniesplash: '200,100,255' })
  .forEach(([k, c]) => (AIR[k] = { embers: [26, c], glow: [0.22, 'eyes', 2] }));

// ---- drawing it
function drawBeam(x, W, H, t, [x0, y0, x1, y1, dx, dy, col, a], i) {
  const [ax, ay] = airAt(x0, y0), [bx, by] = airAt(x1, y1), vx = dx * airMap.iw * airMap.kx, vy = dy * airMap.ih * airMap.ky;
  const k = a * (0.72 + 0.28 * Math.sin(t / 3100 + i * 2) * wob(t / 2600 + i)), g = x.createLinearGradient((ax + bx) / 2, (ay + by) / 2, (ax + bx) / 2 + vx, (ay + by) / 2 + vy);
  g.addColorStop(0, `rgba(${col},${k * 0.42})`); g.addColorStop(0.35, `rgba(${col},${k * 0.3})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.globalAlpha = 1;
  [0, 0.12, 0.26].forEach((q) => { // three, one inside the other: soft edges
    const px = ax + (bx - ax) * q, py = ay + (by - ay) * q, rx = bx - (bx - ax) * q, ry = by - (by - ay) * q, sp = 1.12 - q * 0.4;
    x.beginPath(); x.moveTo(px, py); x.lineTo(rx, ry); x.lineTo(rx + vx * sp, ry + vy * sp); x.lineTo(px + vx, py + vy); x.closePath(); x.fill();
  });
}
// the glass of a picture's windows as one shape, to fill or to clip to, and the box round all of it on the stage: [left, top, width, height]
function glassPath(x, list) {
  let l = 1e9, u = 1e9, r = -1e9, d = -1e9; x.beginPath();
  list.forEach((p) => { for (let i = 0; i < p.length; i += 2) { const [px, py] = airAt(p[i], p[i + 1]); if (i) x.lineTo(px, py); else x.moveTo(px, py); l = Math.min(l, px); r = Math.max(r, px); u = Math.min(u, py); d = Math.max(d, py); } x.closePath(); });
  return [l, u, r - l, d - u];
}
function drawPanes(x, t, list, n) { // rain outside a window, and drops running down the glass
  x.save(); const [ax, ay, w, h] = glassPath(x, list); if (w < 2 || h < 2) return x.restore(); x.clip();
  x.globalAlpha = 1; x.strokeStyle = 'rgba(190,212,245,0.3)'; x.lineWidth = 0.6; x.beginPath();
  for (let i = 0; i < n; i++) { const p = (t / (330 + 160 * hsh(i)) + hsh(i + 40)) % 1.3, px = ax + hsh(i + 80 + Math.floor(t / (330 + 160 * hsh(i)) + hsh(i + 40)) * 0.13) * w * 1.1, py = ay + (p - 0.15) * h; x.moveTo(px, py); x.lineTo(px - 1.6, py + 9); }
  x.stroke();
  for (let i = 0; i < n / 4; i++) { const T = 5200 + 4200 * hsh(i + 7), c = Math.floor(t / T + hsh(i)), p = (t / T + hsh(i)) % 1, q = p + 0.06 * Math.sin(p * 34), px = ax + hsh(c * 3 + i) * w; x.fillStyle = 'rgba(215,230,255,0.42)'; x.fillRect(px, ay + q * h, 0.9, 1.6); x.fillStyle = 'rgba(200,220,255,0.13)'; x.fillRect(px + 0.2, ay + q * h - 12, 0.5, 12); }
  x.restore();
}
function drawPeek(x, t, [fx, fy, gap, size, col, per], i) { // eyes: they open, look, blink, and close again
  const T = per * 1000, p = (t + hsh(i + fx * 100) * T) % T, on = 2600; if (p > on) return;
  let k = Math.min(1, p / 260, (on - p) / 200); if (p > 1500 && p < 1640) k = 0.1;
  const [px, py] = airAt(fx + 0.003 * Math.sin(t / 900), fy), g = gap * airMap.iw * airMap.kx;
  (gap ? [-1, 1] : [0]).forEach((s) => { dab(x, 'puff', col, px + s * g, py, size * 4.5, 0.3 * k); x.save(); x.translate(px + s * g, py); x.scale(1, 0.55 * k + 0.02); dab(x, 'dot', col, 0, 0, size * 1.9, k); x.restore(); });
}
function drawLeaves(x, W, H, t, [n, cols]) {
  for (let i = 0; i < n; i++) {
    const T = 9000 + 7000 * hsh(i + 3), u = t / T + hsh(i), c = Math.floor(u), p = u - c, s = 1.5 + 1.9 * hsh(i + 11);
    const px = W * (hsh(c * 7 + i) * 1.3 - 0.05) - p * W * 0.22 + Math.sin(p * 17 + i) * 9, py = -8 + p * (H + 16), spin = p * 14 + i;
    x.save(); x.translate(px, py); x.rotate(spin); x.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(p * 23 + i))); x.globalAlpha = 0.85; x.fillStyle = cols[i % cols.length];
    x.beginPath(); x.moveTo(-s, 0); x.quadraticCurveTo(0, -s * 0.9, s, 0); x.quadraticCurveTo(0, s * 0.9, -s, 0); x.fill(); x.restore();
  }
}
function drawDust(x, W, H, t, [n, col], k) { // motes hanging in the light
  for (let i = 0; i < n * k; i++) {
    const px = ((hsh(i) + t / (90000 + 60000 * hsh(i + 5)) + 0.02 * Math.sin(t / 2700 + i)) % 1) * W, py = (1 - ((hsh(i + 9) + t / (70000 + 50000 * hsh(i + 2))) % 1)) * H;
    dab(x, 'dot', col, px, py, 1.5 + 1.9 * hsh(i + 21), 0.62 * Math.max(0, Math.sin(t / (1500 + 1400 * hsh(i + 13)) + i * 2.1)));
  }
}
function drawEmbers(x, W, H, t, [n, col], k) { // sparks on their way up
  for (let i = 0; i < n * k; i++) {
    const T = 5200 + 5200 * hsh(i + 31), u = t / T + hsh(i), c = Math.floor(u), p = u - c;
    dab(x, 'dot', col, hsh(c * 5 + i * 1.7) * W + Math.sin(p * 9 + i) * 11, H * (1.04 - p * (0.6 + 0.5 * hsh(i + 4))), 1.5 + 1.7 * hsh(i + 8), Math.sin(p * Math.PI) * (0.6 + 0.4 * wob(t / 140 + i * 7)));
  }
}
function drawSteam(x, t, [fx, fy, h]) {
  const [px, py] = airAt(fx, fy);
  for (let i = 0; i < 7; i++) { const p = (t / 4200 + i / 7) % 1; dab(x, 'puff', '235,232,228', px + Math.sin(p * 5 + t / 1500 + i) * (1 + p * 5), py - p * h, 2.2 + p * 7, 0.2 * Math.sin(p * Math.PI)); }
}
const airList = (v) => (Array.isArray(v) ? v : v ? [v] : []);
// what's behind the people: the lights, the fog, whatever is looking. fight: a fight is on (the dust and sparks wait for airFront)
function airBack(x, W, H, t, key, fight) {
  const q = airLevel(), e = AIR[key] || {}, im = A.img['art_' + key]; if (!q || !(AIR[key] || LIFE[key]) || !airMap || airMap.iw !== im.width || !im.width) return;
  const k = q === 2 ? 1 : 0.5;
  x.save(); soft(x);
  const shown = (LIFE[key] || {}).shown || 1; if (airMap.dw * shown < W - 1 || airMap.dh < H - 1) { x.beginPath(); x.rect(airMap.dx, airMap.dy, airMap.dw * shown, airMap.dh); x.clip(); } // a picture shown whole, on black: nothing drifts over the bars
  lifeBack(x, W, H, t, key, im, k); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; soft(x);
  if (e.dark) { const f = flick('bad', t); if (f < 0.5) { x.globalAlpha = e.dark; x.fillStyle = '#04030a'; x.fillRect(0, 0, W, H); } }
  if (e.chill && S && S.sch) { const c = Math.pow(Math.max(0, Math.sin(t / 5600)), 6); if (c > 0.01) { x.globalCompositeOperation = 'multiply'; x.globalAlpha = c; x.fillStyle = 'rgb(118,138,190)'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; } } // like a cloud going over the sun. There are no clouds
  x.globalCompositeOperation = 'lighter';
  if (e.glow && q === 2) { const [a, kind, hard = 2] = e.glow, g = glowOf(key, im, hard), m = airMap; x.globalAlpha = Math.min(1, a * flick(kind, t)); x.drawImage(g, (m.sx / m.iw) * g.width, (m.sy / m.ih) * g.height, (m.sw / m.iw) * g.width, (m.sh / m.ih) * g.height, m.dx, m.dy, m.dw, m.dh); }
  airList(e.beams).forEach((b, i) => drawBeam(x, W, H, t, b, i));
  airList(e.spots).forEach(([fx, fy, r, col, a, kind]) => { const [px, py] = airAt(fx, fy), f = flick(kind, t + fx * 9000); dab(x, 'puff', col, px, py, r * (0.92 + 0.08 * f), a * f); });
  airList(e.blink).forEach(([fx, fy, r, col, per]) => { const [px, py] = airAt(fx, fy), p = (t % per) / per; dab(x, 'puff', col, px, py, r, 0.9 * Math.max(0, Math.sin(Math.min(1, p * (per > 6000 ? 5 : 2.4)) * Math.PI))); });
  airList(e.water).forEach(([x0, y0, x1, y1, n, col]) => { const [ax, ay] = airAt(x0, y0), [bx, by] = airAt(x1, y1); x.fillStyle = `rgb(${col})`;
    for (let i = 0; i < n * k; i++) { const T = 1500 + 1700 * hsh(i + 2), u = t / T + hsh(i), c = Math.floor(u), d = hsh(c * 3 + i * 9); x.globalAlpha = 0.4 * Math.sin((u - c) * Math.PI); x.fillRect(ax + hsh(c * 11 + i) * (bx - ax), ay + d * (by - ay), 3 + 8 * d, 0.5 + 0.6 * d); } });
  x.globalCompositeOperation = 'source-over';
  if (e.pane && paneRain(key)) drawPanes(x, t, e.pane, 46 * k * paneRain(key));
  fog(x, W, H, t, airList(e.fog), e.vig ? [['2,2,10', e.vig]] : []);
  airList(e.peek).forEach((p, i) => drawPeek(x, t, p, i));
  airList(e.steam).forEach((s) => drawSteam(x, t, s));
  if (!fight) airMotes(x, W, H, t, e, k);
  x.restore();
}
function airMotes(x, W, H, t, e, k) {
  x.globalCompositeOperation = 'lighter';
  if (e.dust) drawDust(x, W, H, t, e.dust, k);
  if (e.embers) drawEmbers(x, W, H, t, e.embers, k);
  x.globalCompositeOperation = 'source-over';
  if (e.leaves) drawLeaves(x, W, H, t, e.leaves);
}
// raindrops landing: little rings on the wet ground. lv: how hard it's raining (weather.js)
function airRain(x, W, H, t, key, lv) {
  const e = AIR[key]; if (lv <= 0.02 || !e || !e.ground || !airLevel()) return;
  const y0 = airAt(0, e.ground)[1], n = (8 + 74 * lv) * (airLevel() / 2); x.lineWidth = 0.5;
  for (let i = 0; i < n; i++) {
    const u = t / 520 + hsh(i), c = Math.floor(u), p = u - c, d = hsh(c * 13 + i * 5), py = y0 + (H - y0) * d, px = hsh(c * 7 + i * 3) * W, s = (0.5 + d) * 3.4;
    x.globalAlpha = 0.34 * (1 - p); x.strokeStyle = '#cfe0ff'; x.beginPath(); x.ellipse(px, py, s * p, s * p * 0.32, 0, 0, 7); x.stroke();
    if (p < 0.25) { x.fillStyle = '#dfeaff'; x.fillRect(px - 0.3, py - 2.4 * d - 0.8, 0.6, 1.8 * d + 0.6); }
  }
  x.globalAlpha = 1;
}

// ---- in a fight. What each place does to the people in it: tint, the colour its light gives them (they'd look pasted on without it);
// pool [colour, strength], a patch of light behind them; front, a thin bank of fog round everyone's feet
const FIGHT_AIR = {
  townhall: { tint: 'rgb(204,210,242)', pool: ['255,190,110', 0.2], front: { a: 0.3, y0: 0.74, y1: 1, col: '125,142,190', v: 1.1 } },
  stacks: { tint: 'rgb(255,226,200)', pool: ['255,190,120', 0.18], front: { a: 0.1, y0: 0.8, y1: 1, col: '190,165,140', v: 0.6 } },
  market: { tint: 'rgb(255,242,226)', pool: ['255,220,165', 0.14], front: { a: 0.12, y0: 0.78, y1: 1, col: '225,215,205', v: 0.9 } },
  alley: { tint: 'rgb(196,206,244)', pool: ['120,150,215', 0.3], front: { a: 0.34, y0: 0.72, y1: 1, col: '130,150,200', v: 1.2 } },
  site: { tint: 'rgb(255,238,216)', pool: ['255,215,150', 0.16], front: { a: 0.16, y0: 0.74, y1: 1, col: '225,205,175', v: 1.4 } },
  house: { tint: 'rgb(240,212,178)', pool: ['255,190,115', 0.24], front: { a: 0.28, y0: 0.72, y1: 1, col: '140,130,130', v: 0.8 } },
  garden: { tint: 'rgb(222,226,220)', pool: ['175,190,170', 0.18], front: { a: 0.18, y0: 0.74, y1: 1, col: '150,165,160', v: 1 } },
  yard: { tint: 'rgb(194,214,214)', pool: ['140,170,170', 0.26], front: { a: 0.4, y0: 0.7, y1: 1, col: '120,145,155', v: 1.2 } },
  cellar: { tint: 'rgb(220,190,206)', pool: ['190,120,120', 0.24], front: { a: 0.4, y0: 0.7, y1: 1, col: '90,62,76', v: 0.9 } },
  bar: { tint: 'rgb(244,218,178)', pool: ['255,200,120', 0.22], front: { a: 0.2, y0: 0.74, y1: 1, col: '140,120,100', v: 0.7 } },
  cemetery: { tint: 'rgb(198,204,250)', pool: ['130,150,235', 0.32], front: { a: 0.5, y0: 0.68, y1: 1, col: '125,142,200', v: 1.2 } },
  mausoleum: { tint: 'rgb(192,204,240)', pool: ['100,140,215', 0.32], front: { a: 0.46, y0: 0.68, y1: 1, col: '110,128,178', v: 1 } },
  lantern: { tint: 'rgb(255,240,220)', pool: ['255,220,165', 0.14], front: { a: 0.14, y0: 0.76, y1: 1, col: '215,205,190', v: 1 } },
  river: { tint: 'rgb(206,206,228)', pool: ['170,185,225', 0.2], front: { a: 0.3, y0: 0.74, y1: 1, col: '135,138,165', v: 1 } },
  avenue: { tint: 'rgb(250,226,226)', pool: ['255,195,140', 0.2], front: { a: 0.2, y0: 0.74, y1: 1, col: '200,175,190', v: 1.1 } },
  vellhall: { tint: 'rgb(255,226,196)', pool: ['255,195,115', 0.22], front: { a: 0.16, y0: 0.76, y1: 1, col: '210,180,150', v: 0.9 } },
  vellgate: { tint: 'rgb(226,214,240)', pool: ['255,190,110', 0.24], front: { a: 0.26, y0: 0.74, y1: 1, col: '150,140,175', v: 1 } },
  gryphon: { tint: 'rgb(255,236,210)', pool: ['255,215,150', 0.16], front: { a: 0.1, y0: 0.8, y1: 1, col: '220,205,180', v: 0.8 } },
  toilet: { tint: 'rgb(222,226,220)', pool: ['190,200,195', 0.14], front: { a: 0.2, y0: 0.76, y1: 1, col: '150,160,158', v: 0.7 } },
};
const inFight = () => !!B && view.hero === 'back' && !view.dream;
function airPool(x, W, H, t) {
  const f = FIGHT_AIR[view.scene]; if (!f || !inFight() || airLevel() < 2) return;
  x.save(); soft(x); x.globalCompositeOperation = 'lighter'; x.translate(W * 0.6, H * 0.52); x.scale(1.5, 1);
  dab(x, 'puff', f.pool[0], 0, 0, H * 0.62, f.pool[1] * (0.92 + 0.08 * Math.sin(t / 1400))); x.restore();
}
// round one enemy, behind it (front false) or before it: cold smoke off the spirits, the boss's own fire, a big blow being gathered
const prRgb = (p) => (p && D.PRINCIPLES[p] ? rgbOf(D.PRINCIPLES[p].color).join(',') : '255,80,70');
function airFoe(x, e, cx, top, h, w, t, front) {
  const q = airLevel(); if (!q || !inFight()) return;
  const a0 = x.globalAlpha, mid = top + h * 0.5, col = e.hidePr ? '255,80,70' : prRgb(e.pr), n = q === 2 ? 1 : 0.5;
  x.save(); soft(x);
  if (e.hp <= 0) { // a spirit goes out like a candle: it comes apart into light, rising
    if (front && e.spirit && !e.fled) { const k = clamp(1 - (e.fadeAt - t) / 1800, 0, 1); x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26 * n; i++) dab(x, 'dot', '170,215,255', cx + (hsh(i) - 0.5) * w * 0.9 + Math.sin(k * 6 + i) * 6, top + h * (0.35 + 0.65 * hsh(i + 5)) - k * (30 + 70 * hsh(i + 9)), 1.6 + 1.8 * hsh(i + 3), Math.sin(k * Math.PI)); }
    x.restore(); return;
  }
  const puffs = (m, c, al, spread, rise) => { for (let i = 0; i < m * n; i++) { const p = (t / (2600 + 900 * hsh(i)) + i / m) % 1; dab(x, 'puff', c, cx + (hsh(i + 2) - 0.5) * w * spread + Math.sin(t / 900 + i * 2) * 5, top + h * (0.95 - p * rise), h * (0.13 + 0.12 * p), al * Math.sin(p * Math.PI) * a0); } };
  if (e.spirit && !e.miasma) { if (!front) { puffs(9, '150,195,240', 0.34, 0.9, 1.1); } else puffs(5, '190,215,245', 0.2, 1, 0.55); }
  if (e.boss || e.mad) {
    if (!front) puffs(10, e.mad ? '190,20,30' : '20,8,26', e.mad ? 0.42 : 0.6, 1.2, 1.2);
    else { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14 * n; i++) { const p = (t / (1700 + 1300 * hsh(i + 4)) + hsh(i)) % 1; dab(x, 'dot', e.mad ? '255,70,50' : col, cx + (hsh(i + 7 + Math.floor(t / (1700 + 1300 * hsh(i + 4)) + hsh(i))) - 0.5) * w * 1.25 + Math.sin(p * 8 + i) * 5, top + h * (1 - p * 1.1), 1.5 + 1.6 * hsh(i + 6), 0.85 * Math.sin(p * Math.PI)); } }
  }
  if (e.st.charged && front) { // winding up: the air pulls in towards it, and glows
    x.globalCompositeOperation = 'lighter'; dab(x, 'puff', '255,120,60', cx, mid, h * (0.5 + 0.06 * Math.sin(t / 110)), 0.42 + 0.14 * Math.sin(t / 110));
    for (let i = 0; i < 22 * n; i++) { const p = (t / 900 + hsh(i)) % 1, an = hsh(i + 3) * 6.28, r = (1 - p) * h * 0.85; dab(x, 'dot', '255,170,90', cx + Math.cos(an + p) * r, mid + Math.sin(an + p) * r * 0.8, 1.3 + 1.4 * p, p); }
  }
  x.restore();
}
// sparks off a blow: where it lands, how many, what colour. They fly out and fall
let hitSparks = [];
function spark(px, py, n, col, big = 1) {
  if (!airLevel()) return; const t0 = clock(), m = Math.round(n * (airLevel() / 2));
  for (let i = 0; i < m; i++) { const an = Math.random() * 6.28, v = (40 + Math.random() * 120) * big; hitSparks.push({ x: px, y: py, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 40, t0, dur: 320 + Math.random() * 380, col, r: (1.4 + Math.random() * 2) * big }); }
  hitSparks.push({ x: px, y: py, vx: 0, vy: 0, t0, dur: 200, col, r: 26 * big, ring: true });
  if (hitSparks.length > 160) hitSparks = hitSparks.slice(-160);
}
// dust knocked up off the floor by something heavy, rolling out to both sides
function dust(px, py, n) {
  if (!airLevel()) return; const t0 = clock(), m = Math.round(n * (airLevel() / 2));
  for (let i = 0; i < m; i++) { const d = i % 2 ? 1 : -1; hitSparks.push({ x: px + d * Math.random() * 26, y: py - Math.random() * 5, vx: d * (25 + Math.random() * 95), vy: -8 - Math.random() * 26, t0, dur: 700 + Math.random() * 700, col: '122,114,116', r: 9 + Math.random() * 13, dust: true }); }
}
const TYPE_RGB = { slash: '225,240,255', blunt: '255,215,150', pierce: '255,245,200' };
function drawSparks(x, t) { // in the fight's own units (the middle of the stage)
  if (!hitSparks.length) return;
  hitSparks = hitSparks.filter((s) => t - s.t0 < s.dur); x.save(); soft(x); x.globalCompositeOperation = 'lighter';
  hitSparks.forEach((s) => { const d = Math.max(0, t - s.t0) / 1000, k = 1 - (d * 1000) / s.dur; if (s.dust) { x.globalCompositeOperation = 'source-over'; dab(x, 'puff', s.col, s.x + s.vx * d * (0.5 + 0.5 * k), s.y + s.vy * d, s.r * (1.9 - k), 0.26 * k); x.globalCompositeOperation = 'lighter'; return; } dab(x, s.ring ? 'puff' : 'dot', s.col, s.x + s.vx * d, s.y + s.vy * d + 190 * d * d, s.ring ? s.r * (1.4 - k * 0.5) : s.r * (0.5 + k * 0.5), s.ring ? 0.75 * k : k); });
  x.restore();
}
// over the people in a fight: the place's light on them, the fog at their feet, what's in the air, and the dread
function airFront(x, W, H, t, key) {
  if (!inFight() || !airLevel()) return;
  const f = FIGHT_AIR[view.scene], e = AIR[key], q = airLevel(), k = q === 2 ? 1 : 0.5;
  x.save(); soft(x); x.globalAlpha = 1;
  if (f) { x.globalCompositeOperation = 'multiply'; x.fillStyle = f.tint; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
  const boss = B.foes.find((g) => g.boss && g.hp > 0), wind = B.foes.some((g) => g.hp > 0 && g.st.charged), hp = S.hp / stat('maxHp'), edges = [];
  if (boss) edges.push([boss.mad ? '70,0,8' : '4,0,12', 0.62 + 0.1 * Math.sin(t / (boss.mad ? 260 : 900))]);
  if (wind) edges.push(['0,0,0', 0.5, 0.2]);
  if (S.hp > 0 && hp < 0.3 && !B.opt.solo) { const p = (t % 1000) / 1000, b = Math.max(0, 1 - p * 5) + 0.7 * Math.max(0, 1 - Math.abs(p - 0.28) * 7); edges.push(['190,8,20', (CALM.matches ? 0.3 : 0.16 + 0.26 * b) * (1.2 - hp), 0.52]); } // nearly down: you can feel your own pulse
  fog(x, W, H, t + 7000, f && q === 2 ? [f.front] : [], edges);
  if (e) airMotes(x, W, H, t, e, k);
  x.restore();
}

// ---- what a place sounds like, under the music: a bed of wind or dread that fades in and out, and small sounds now and then
const airBeds = {}; let airNext = {}, tickTock = false;
function airSound() {
  if (!actx || actx.state !== 'running') return;
  const key = view.art || view.kept || (S && view.scene === 'room' ? homeArt() : PLACE_ART[view.scene]), fight = inFight() && S && S.hp > 0 && S.hp < stat('maxHp') * 0.3;
  const want = !S || view.hush || !OPT.sound || document.querySelector('.cmap') ? [] : view.dream ? ['drone'] : ((AIR[key] || {}).snd || []).concat((LIFE[key] || {}).snd || [], dreadNow() > 0.3 ? ['drone'] : []), vol = 0.4 + OPT.music * 0.6, now = actx.currentTime;
  ['wind', 'drone', 'murmur'].forEach((b) => {
    const on = want.includes(b) ? { wind: 0.16, drone: 0.045, murmur: 0.05 }[b] * vol : 0;
    if (!airBeds[b]) {
      if (!on) return;
      const g = actx.createGain(); g.gain.value = 0; g.connect(actx.destination);
      if (b !== 'drone') { // noise through a filter that wanders up and down: slowly for the wind, quicker and higher for a lot of people talking at once
        const crowd = b === 'murmur';
        const n = actx.sampleRate * 5, buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = 0.94 * v + 0.06 * (Math.random() * 2 - 1); d[i] = v * 5 * Math.min(1, i / 9000, (n - i) / 9000); }
        const s = actx.createBufferSource(), f = actx.createBiquadFilter(), lfo = actx.createOscillator(), lg = actx.createGain();
        s.buffer = buf; s.loop = true; f.type = 'bandpass'; f.frequency.value = crowd ? 560 : 420; f.Q.value = crowd ? 1.6 : 3; lfo.frequency.value = crowd ? 2.3 : 0.09; lg.gain.value = crowd ? 150 : 210; lfo.connect(lg).connect(f.frequency); s.connect(f).connect(g); s.start(); lfo.start();
      } else [41, 43.4, 61.8].forEach((fq, i) => { const o = actx.createOscillator(), og = actx.createGain(); o.type = i === 2 ? 'triangle' : 'sine'; o.frequency.value = fq; og.gain.value = i === 2 ? 0.35 : 1; o.connect(og).connect(g); o.start(); }); // two low notes just out of tune: they throb
      airBeds[b] = { g, v: -1 };
    }
    const bed = airBeds[b]; if (bed.v !== on) { bed.v = on; bed.g.gain.cancelScheduledValues(now); bed.g.gain.setValueAtTime(bed.g.gain.value, now); bed.g.gain.linearRampToValueAtTime(on, now + 2); }
  });
  const every = (k, lo, hi, play) => { if (!airNext[k]) airNext[k] = now + Math.random() * hi * 0.5; if (now >= airNext[k]) { airNext[k] = now + lo + Math.random() * (hi - lo); play(now); soundWord(k); } }; // (and some of them are written into the picture: words.js)
  const steady = (k, every1, play) => { if (!(airNext[k] > now - every1)) airNext[k] = now + 0.1; for (; airNext[k] < now + 0.6; airNext[k] += every1) { play(airNext[k]); soundWord(k); } }; // (a beat that has to be even is laid out a little ahead)
  if (want.includes('fire')) every('fire', 0.1, 0.9, (t) => { for (let i = 0; i < 1 + Math.random() * 3; i++) sNoise(t + Math.random() * 0.4, 0.02 + Math.random() * 0.03, 0.026 * vol, 'bandpass', 1400 + Math.random() * 2600, 900, 2); });
  if (want.includes('drip')) every('drip', 1.6, 5, (t) => [0, 0.21, 0.43].forEach((d, i) => sTone(t + d, 0.07, (0.07 * vol) / (1 + i * 2.2), 'sine', 1500 - i * 40, 720)));
  if (want.includes('creak')) every('creak', 11, 26, (t) => { sTone(t, 0.8, 0.034 * vol, 'sawtooth', 160 + Math.random() * 60, 105); sTone(t + 0.3, 0.6, 0.028 * vol, 'sawtooth', 210, 150); });
  if (want.includes('owl')) every('owl', 13, 30, (t) => [0, 0.5, 0.68].forEach((d, i) => sTone(t + d, i ? 0.16 : 0.34, 0.05 * vol, 'sine', 390, 350)));
  if (want.includes('birds')) every('birds', 1.8, 6.5, (t) => { const f = 2300 + Math.random() * 1500; for (let i = 0; i < 2 + Math.random() * 4; i++) sTone(t + i * 0.13, 0.08, 0.03 * vol, 'sine', f * (1 + 0.1 * Math.random()), f * (i % 2 ? 0.8 : 1.25)); });
  if (want.includes('page')) every('page', 9, 24, (t) => { sNoise(t, 0.22, 0.03 * vol, 'highpass', 1800, 5200, 0.8); sNoise(t + 0.16, 0.1, 0.02 * vol, 'highpass', 4200, 2600, 0.8); });
  if (want.includes('clink')) every('clink', 4, 11, (t) => [0, 0.09].forEach((d, i) => { sTone(t + d, 0.24, 0.016 * vol, 'sine', 3300 + i * 420, 3260 + i * 420); sTone(t + d, 0.1, 0.008 * vol, 'sine', 5200, 5100); }));
  if (want.includes('keys')) every('keys', 2, 7, (t) => { let d = 0; for (let i = 0; i < 4 + Math.random() * 9; i++) { sNoise(t + d, 0.018, 0.045 * vol, 'bandpass', 2300 + Math.random() * 1400, 1500, 2); d += 0.06 + Math.random() * 0.12; } });
  if (want.includes('beep')) steady('beep', 1.05, (t) => sTone(t, 0.09, 0.011 * vol, 'sine', 940));
  if (want.includes('tick')) steady('tick', 1, (t) => { tickTock = !tickTock; sNoise(t, 0.022, 0.05 * vol, 'bandpass', tickTock ? 2600 : 1900, 1500, 5); }); // (an old clock, somewhere in the room)
  if (fight && OPT.sound) every('heart', 0.8, 0.85, (t) => { sTone(t, 0.14, 0.3 * vol, 'sine', 62, 38); sTone(t + 0.27, 0.12, 0.2 * vol, 'sine', 56, 36); });
}

// ---- the light round the girl in the toilet, and round everybody else who is stitched up (js/data.js: stitched): white, and not quite see-through, like milk in water. It covers instead of shining
// ('source-over', nothing else in the game does), it comes in slow uneven blades, and everything loose in the air drifts towards her.
// view.pale: { t0 (it grows from there), out (it dies away from there), at [x, y] (the spot in the picture; in a fight, round her) }.
// paleWhite(from, to, ms) fades a sheet of plain white over everything
// In a fight it comes by itself for anyone stitched up (battle() calls paleFight()) and dies away when they fall. Before one, paleIn(at)
// is the way in: it grows round their face, the camera closes in on it, and everything goes white; the fight comes out of the white
async function paleIn(at = [0.5, 0.3], z = 2.6) {
  vnHide(); menu('', []); view.pale = { t0: clock(), at }; sfx('mirror'); await sleep(2300);
  focusArt(at[0], at[1], z, 2400); sfx('holy'); await sleep(1500);
  paleWhite(0, 1, 1300); await sleep(1500);
}
function paleFight() {
  if (!B.foes.some((f) => f.stitched)) return;
  const white = view.pale && view.pale.white && view.pale.white.to === 1;
  view.pale = { t0: clock() - (white ? 9000 : 0) }; if (white) { view.focus = null; paleWhite(1, 0, 1600); }
}
const paleK = (t) => { const p = view.pale, a = clamp((t - p.t0) / 2200, 0, 1), b = p.out ? clamp(1 - (t - p.out) / 1800, 0, 1) : 1; return a * a * (3 - 2 * a) * b; };
const paleWhite = (from, to, ms) => { if (view.pale) view.pale.white = { from, to, ms: ms / OPT.speed, t0: clock() }; };
let paleCv = null;
function paleAt(W, H) {
  const f = (view.enemies.find((e) => e.stitched && e.boss) || view.enemies.find((e) => e.stitched)) || view.enemies[0]; if (f) { const im = A.enemy(f.id); return [f.x + OX, footY(f) - im.height * scaleOf(im, foeSc(f)) * (f.pose === '_crouch' ? 0.38 : 0.55)]; }
  return airMap && view.pale.at ? airAt(...view.pale.at) : [W / 2, H / 2];
}
function paleVeil(x, W, H, t, a) {
  const w = Math.ceil(W / 3), h = Math.ceil(H / 3), [px, py] = paleAt(W, H), cx = px / 3, cy = py / 3, R = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
  if (!paleCv) paleCv = document.createElement('canvas');
  if (paleCv.width !== w || paleCv.height !== h) { paleCv.width = w; paleCv.height = h; }
  const y = paleCv.getContext('2d'); y.globalCompositeOperation = 'source-over'; y.globalAlpha = 1; y.clearRect(0, 0, w, h);
  const g = y.createRadialGradient(cx, cy, 0, cx, cy, R), b = 0.5 + 0.5 * Math.sin(t / 1300);
  g.addColorStop(0, 'rgba(246,248,250,0.16)'); g.addColorStop(0.14, 'rgba(246,248,250,0.2)'); g.addColorStop(0.3, `rgba(248,249,250,${0.42 + 0.12 * b})`); g.addColorStop(0.62, `rgba(236,240,244,${0.3 + 0.08 * b})`); g.addColorStop(1, 'rgba(225,230,238,0.2)');
  y.fillStyle = g; y.fillRect(0, 0, w, h);
  for (let i = 0; i < 11; i++) { // the blades: each opens, leans and closes in its own time
    const an = (i / 11) * Math.PI * 2 + 0.5 * Math.sin(t / 4300 + i * 2.3), sp = 0.05 + 0.1 * wob(t / 1700 + i * 5), k = wob(t / 1200 + i * 9);
    const l = y.createRadialGradient(cx, cy, R * 0.1, cx, cy, R); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.2, `rgba(255,255,255,${0.42 * k})`); l.addColorStop(1, 'rgba(255,255,255,0)');
    y.fillStyle = l; y.beginPath(); y.moveTo(cx, cy); y.arc(cx, cy, R, an - sp, an + sp); y.closePath(); y.fill();
  }
  y.lineWidth = 3; // rings, closing in on her
  for (let i = 0; i < 3; i++) { const p = 1 - ((t / 5200 + i / 3) % 1); y.globalAlpha = 0.34 * Math.sin(p * Math.PI); y.strokeStyle = '#fff'; y.beginPath(); y.arc(cx, cy, 6 + p * R * 0.8, 0, 7); y.stroke(); }
  if (airLevel() === 2) { y.globalAlpha = 0.4; const im = smoke('255,255,255'), o = (t * 0.003) % 90; for (let py2 = -o; py2 < h; py2 += 90) for (let px2 = -((t * 0.0017) % 120); px2 < w; px2 += 120) y.drawImage(im, px2, py2, 120, 90); }
  x.save(); soft(x); x.globalAlpha = a; x.drawImage(paleCv, 0, 0, W, H); x.restore();
}
function paleBack(x, W, H, t) { // in a fight: behind everyone; and the light goes with them
  if (B && !view.pale.out && view.enemies.length && !B.foes.some((f) => f.stitched && f.hp > 0)) view.pale.out = t;
  if (view.enemies.length) paleVeil(x, W, H, t, paleK(t) * 0.95);
  if (view.enemies.some((e) => e.glare)) { const [px, py] = paleAt(W, H), k = paleK(t); x.save(); soft(x); for (let i = 0; i < 3; i++) dab(x, 'puff', '255,255,255', px, py, H * (0.42 + 0.16 * i) * (1 + 0.05 * Math.sin(t / 310 + i)), 0.36 * k); x.restore(); x.globalAlpha = 1; } // Will, the second time: brighter than any of them
}
function paleFront(x, W, H, t) {
  const k = paleK(t), fight = view.enemies.length > 0, [cx, cy] = paleAt(W, H);
  if (!fight) paleVeil(x, W, H, t, k * (view.focus && view.focus.z > 1 ? 0.62 : 0.9)); // (thinner over her face, close up)
  x.save(); soft(x);
  for (let i = 0; i < (airLevel() === 2 ? 34 : 16); i++) { // flakes, falling towards her from every side
    const T = 5200 + 4200 * hsh(i + 3), u = t / T + hsh(i), c = Math.floor(u), p = u - c, an = hsh(c * 7 + i) * 6.283, r = (1 - p) * W * 0.55 + H * 0.16;
    dab(x, 'puff', '255,255,255', cx + Math.cos(an + p) * r, cy + Math.sin(an + p) * r * 0.62, 1.6 + 2.6 * hsh(i + 9), k * 0.95 * Math.sin(p * Math.PI));
  }
  const s = view.pale.white; if (s) { const q = clamp((t - s.t0) / s.ms, 0, 1); x.globalAlpha = clamp(s.from + (s.to - s.from) * q * q * (3 - 2 * q), 0, 1); x.fillStyle = '#f6f8fa'; x.fillRect(0, 0, W, H); }
  x.restore();
}
