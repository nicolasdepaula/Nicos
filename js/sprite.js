// ============================================================
//  SUPER RANDOM — pixel-art sprites
// ============================================================
// Characters are flat pixel art on a 48 x 72 grid, built from hand-placed shapes:
// head, torso, arms and legs are polygons drawn in a boxer's stance, then cel-shaded
// with 3 flat tones (light from the upper left), crease lines and a dark ink outline.
// Faces, eyes and hair are placed pixel by pixel. Clothing and costumes are rules that
// recolour body parts, plus extra shapes (capes, hats, masks), so every costume piece
// works on every body.

// ---------- colour ----------
function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgb2hex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [h, s, l];
}
function hsl2rgb(h, s, l) {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}
const hueTo = (h, t, amt) => { const d = ((t - h + 540) % 360) - 180; return h + Math.max(-amt, Math.min(amt, d)); };
const shadeHex = (c, d) => { const [h, s, l] = rgb2hsl(...hex2rgb(c)); return rgb2hex(...hsl2rgb(d < 0 ? hueTo(h, 250, -d * 30) : hueTo(h, 55, d * 20), s, l + d)); };
const hash2 = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const INK = [24, 14, 18];
const RAMPS = {};
// 0 ink, 1 dark, 2 shadow, 3 base, 4 light. Shadows lean warm red-brown, lights lean yellow, like hand-picked palettes.
function ramp(base) {
  if (RAMPS[base]) return RAMPS[base];
  const [h, s, l] = rgb2hsl(...hex2rgb(base));
  const grey = s < 0.12, hs = grey ? (l > 0.6 ? 35 : h) : h, ss = grey ? (l > 0.6 ? 0.22 : s) : s;
  const dk = Math.max(0.06, l - Math.max(0.16, l * 0.42)), sh = Math.max(0.09, l - Math.max(0.09, l * 0.2));
  const lt = Math.min(0.97, l + Math.max(0.08, Math.min(0.2, (1 - l) * 0.45)));
  const dark = hsl2rgb(hueTo(hs, 335, 16), Math.min(0.85, ss * (l > 0.55 ? 0.6 : 0.8) + 0.05), dk);
  const r = [
    dark.map((v, i) => v * 0.35 + INK[i] * 0.65),
    dark,
    hsl2rgb(hueTo(hs, 345, 8), Math.min(0.9, ss * (l > 0.55 ? 0.62 : 0.85) + 0.03), sh),
    hex2rgb(base),
    hsl2rgb(hueTo(h, 50, 6), s * 0.95, lt),
  ];
  return (RAMPS[base] = r);
}

// ---------- options ----------
const OPT = {
  fig: ['masc', 'fem'],
  body: ['average', 'skinny', 'buff', 'round', 'tiny'],
  hair: ['messy', 'short', 'spiky', 'mohawk', 'afro', 'long', 'bob', 'bowl', 'ponytail', 'bun', 'quiff', 'bald'],
  hairC: ['#2a2024', '#5b3a1e', '#8a5530', '#e8c15a', '#c4561f', '#9a9a9a', '#f2f2f2', '#ff6fb5', '#3d7bff', '#37c35b', '#8f4bd6'],
  eye: ['#5a3a1a', '#2f7de1', '#2fa24a', '#7d8a93', '#d99a1e', '#d6262e', '#8b3fd9'],
  skin: ['#ffe0c8', '#f6c9a0', '#e0a878', '#c08050', '#8f5a36', '#5e3a22', '#8fd16a', '#8ab4ff'],
  top: ['tee', 'long', 'hoodie', 'jacket', 'tank'],
  shirt: ['#e23b3b', '#2f7de1', '#2fa24a', '#f5c400', '#ff8a1e', '#8f4bd6', '#f2ead8', '#3a3a44', '#ff6fb5', '#1fb5a8'],
  bottom: ['jeans', 'shorts', 'skirt'],
  pants: ['#2a4d8f', '#33333d', '#6b4a2a', '#4f6b3a', '#7a6e72', '#7a1f3a', '#d8c8a0'],
  shoes: ['#f2f2f2', '#2a2a30', '#d6262e', '#7a4a2a', '#2f7de1'],
  civMask: ['none', 'bag', 'ski', 'sock', 'groucho', 'undies', 'bucket', 'shades', 'pumpkin'],
  cosMask: ['domino', 'cowl', 'helmet', 'bandana', 'lucha', 'none', 'bag', 'ski', 'groucho', 'undies', 'bucket', 'shades', 'pumpkin'],
  suit: ['spandex', 'armor', 'tracksuit', 'onesie', 'tactical'],
  pat: ['none', 'sides', 'chevron', 'split', 'bolt'],
  cape: ['none', 'short', 'long', 'tattered'],
  belt: ['utility', 'champion', 'none'],
  emblem: ['bolt', 'star', 'skull', 'heart', 'chili', 'eye', 'fist', 'none'],
  gloves: ['short', 'long', 'none'],
  boots: ['tall', 'short', 'none'],
  extra: ['none', 'scarf', 'spikes', 'pads', 'goggles', 'antenna'],
  costumeC: ['#e23b3b', '#2f7de1', '#2fa24a', '#f5c400', '#ff8a1e', '#8f4bd6', '#f2f2f2', '#25252e', '#ff6fb5', '#1fb5a8', '#7a1f3a', '#b8bcc8'],
};
const LABEL = {
  masc: 'Masculine', fem: 'Feminine', messy: 'Messy', 'hair:long': 'Long', 'hair:short': 'Short', 'cape:long': 'Long', 'cape:short': 'Short',
  bag: 'Paper bag', ski: 'Ski mask', sock: 'Sock', groucho: 'Fake nose', undies: 'Undies on head', bucket: 'Bucket',
  shades: 'Shades', pumpkin: 'Pumpkin', domino: 'Domino', cowl: 'Cowl', helmet: 'Helmet', bandana: 'Bandana', lucha: 'Luchador', none: 'None',
  tee: 'T-shirt', long: 'Long sleeves', hoodie: 'Hoodie', jacket: 'Jacket', tank: 'Tank top', jeans: 'Trousers', shorts: 'Shorts', skirt: 'Skirt',
  sides: 'Side stripes', chevron: 'Chevron', split: 'Two-tone', bolt: 'Lightning', spikes: 'Shoulder spikes', pads: 'Shoulder pads', goggles: 'Goggles', antenna: 'Antenna', scarf: 'Scarf',
  tactical: 'Tactical', tall: 'Tall', short: 'Short',
};
const EMB = {
  bolt: ['..##', '.##.', '####', '.##.', '##..'],
  star: ['..#..', '.###.', '#####', '.#.#.'],
  skull: ['.###.', '#.#.#', '#####', '.#.#.'],
  heart: ['##.##', '#####', '.###.', '..#..'],
  chili: ['...#', '.##.', '###.', '##..'],
  eye: ['.###.', '#.#.#', '.###.'],
  fist: ['.###', '####', '####', '.##.'],
};

// ---------- geometry ----------
// The grid is 48 wide and 72 tall: rows 0-7 are headroom for hats and spikes, feet stand on row 70.
const GW = 48, GH = 72, OY = 8;
// Body shapes for the three-quarter view facing right ('qr') and from behind ('qb').
// Each part: polygon, depth (bigger = nearer), group (no ink line inside a group), and an axis for limbs.
const BODY = {
  qr: {
    T: { p: [[16, 19], [22, 18], [29, 18], [35, 20], [36, 24], [34, 31], [18, 31], [15, 25]], d: 6, g: 'torso' },
    W: { p: [[18, 31], [34, 31], [34, 33], [17, 33]], d: 6, g: 'torso' },
    P: { p: [[16, 33], [35, 33], [36, 38], [15, 38]], d: 5, g: 'torso' },
    N: { p: [[22, 15], [28, 15], [28, 20], [22, 20]], d: 5.5, g: 'neck' },
    H: { p: [[21, 8], [30, 7], [33, 10], [34, 13], [32, 15], [30, 17], [25, 18], [22, 16], [20, 13]], d: 9, g: 'head' },
    L: { p: [[15, 36], [25, 37], [20, 44], [16, 50], [8, 48], [9, 43]], d: 2, g: 'L', a: [20, 37, 12, 48] },
    M: { p: [[8, 47], [16, 49], [13, 57], [5, 57]], d: 2.1, g: 'M', a: [12, 48, 9, 57] },
    O: { p: [[4, 56], [13, 56], [13, 62], [1, 62], [1, 59]], d: 2.2, g: 'O' },
    Q: { p: [[25, 36], [36, 37], [39, 42], [39, 47], [31, 48], [29, 43]], d: 2, g: 'Q', a: [30, 37, 35, 47] },
    R: { p: [[31, 46], [39, 46], [42, 57], [35, 57]], d: 2.1, g: 'R', a: [35, 47, 38, 57] },
    S: { p: [[35, 56], [42, 56], [47, 59], [47, 62], [35, 62]], d: 2.2, g: 'S' },
    D: { p: [[31, 19], [36, 20], [38, 26], [37, 30], [32, 30], [31, 25]], d: 4, g: 'D', a: [34, 20, 35, 30] },
    F: { p: [[32, 28], [37, 31], [41, 26], [37, 22]], d: 7, g: 'F', a: [35, 30, 39, 24] },
    G: { p: [[36, 19], [41, 19], [42, 22], [41, 26], [36, 26], [35, 22]], d: 8, g: 'G' },
    A: { p: [[14, 19], [20, 20], [18, 27], [16, 31], [9, 30], [10, 24]], d: 7, g: 'A', a: [16, 20, 12, 30] },
    B: { p: [[8, 29], [15, 31], [18, 22], [12, 20]], d: 8, g: 'B', a: [12, 30, 15, 21] },
    C: { p: [[11, 14], [18, 13], [20, 16], [19, 21], [12, 21], [10, 17]], d: 12, g: 'C' },
  },
  qb: {
    T: { p: [[13, 20], [22, 18], [30, 18], [37, 21], [37, 26], [34, 33], [17, 33], [14, 27]], d: 6, g: 'torso' },
    W: { p: [[17, 33], [34, 33], [34, 35], [17, 35]], d: 6, g: 'torso' },
    P: { p: [[16, 35], [35, 35], [36, 40], [15, 40]], d: 5, g: 'torso' },
    N: { p: [[22, 15], [29, 15], [29, 20], [22, 20]], d: 6.5, g: 'neck' },
    H: { p: [[19, 8], [28, 6], [32, 9], [32, 14], [30, 17], [22, 18], [19, 15]], d: 9, g: 'head' },
    L: { p: [[15, 38], [25, 39], [21, 46], [16, 52], [8, 50], [10, 44]], d: 2, g: 'L', a: [20, 39, 12, 50] },
    M: { p: [[8, 49], [16, 51], [13, 58], [5, 58]], d: 2.1, g: 'M', a: [12, 50, 9, 58] },
    O: { p: [[3, 57], [13, 57], [13, 62], [1, 62], [1, 60]], d: 2.2, g: 'O' },
    Q: { p: [[25, 39], [36, 39], [39, 45], [38, 50], [31, 50], [29, 45]], d: 2, g: 'Q', a: [31, 39, 35, 50] },
    R: { p: [[31, 48], [38, 48], [41, 57], [34, 57]], d: 2.1, g: 'R', a: [35, 49, 38, 57] },
    S: { p: [[33, 56], [41, 56], [45, 59], [45, 62], [33, 62]], d: 2.2, g: 'S' },
    A: { p: [[11, 21], [18, 21], [16, 28], [14, 32], [7, 31], [8, 25]], d: 7, g: 'A', a: [14, 21, 11, 31] },
    B: { p: [[8, 30], [14, 32], [17, 27], [12, 25]], d: 7.5, g: 'B', a: [11, 31, 15, 26] },
    D: { p: [[33, 21], [38, 22], [41, 28], [40, 32], [35, 31], [34, 26]], d: 7, g: 'D', a: [36, 22, 38, 31] },
    F: { p: [[35, 30], [41, 31], [43, 25], [39, 23]], d: 7.5, g: 'F', a: [38, 31, 41, 24] },
    G: { p: [[38, 17], [43, 17], [45, 20], [44, 24], [39, 24], [37, 21]], d: 8, g: 'G' },
  },
};
// creases drawn in the shadow tone: [part, x0, y0, x1, y1]
const FOLDS = {
  qr: [['T', 24, 21, 26, 25], ['T', 31, 22, 30, 27], ['L', 17, 40, 14, 44], ['L', 13, 45, 11, 47], ['Q', 31, 40, 34, 43], ['Q', 35, 44, 37, 46], ['M', 10, 51, 9, 54], ['R', 36, 50, 37, 53], ['P', 25, 35, 27, 37], ['A', 13, 24, 12, 27], ['D', 34, 24, 35, 27]],
  qb: [['T', 21, 22, 23, 27], ['T', 30, 23, 29, 28], ['L', 18, 42, 14, 46], ['Q', 31, 42, 34, 45], ['M', 10, 52, 9, 55], ['R', 36, 51, 37, 54], ['A', 11, 25, 10, 28], ['D', 37, 25, 38, 28]],
};
// hair shapes per style and view
const HAIR = {
  qr: {
    cap: [[19, 11], [18, 6], [21, 3], [26, 2], [31, 3], [34, 6], [34, 9], [31, 8], [27, 8], [23, 9], [22, 12]],
    messy: [[[19, 12], [17, 8], [15, 5], [18, 4], [18, 1], [22, 2], [24, -1], [27, 1], [31, -1], [32, 2], [36, 2], [35, 6], [36, 9], [33, 9], [32, 7], [30, 9], [28, 7], [26, 10], [24, 8], [23, 11], [22, 14], [20, 15]]],
    spiky: [[[19, 11], [18, 6], [16, 2], [20, 3], [21, -2], [25, 2], [27, -3], [29, 2], [33, -1], [33, 3], [37, 4], [34, 7], [34, 9], [31, 8], [27, 8], [23, 9], [22, 12]]],
    mohawk: [[[22, 4], [23, -2], [27, -3], [31, -1], [32, 4], [28, 4]]],
    afro: [[[16, 13], [14, 8], [14, 3], [18, -1], [24, -3], [31, -2], [36, 1], [38, 6], [37, 10], [34, 8], [29, 7], [24, 8], [22, 12], [20, 15]]],
    bowl: [[[18, 12], [18, 5], [21, 2], [27, 1], [32, 2], [35, 5], [35, 10], [26, 10], [22, 10], [21, 13]]],
    quiff: [[[19, 11], [18, 6], [21, 3], [26, 2], [28, -1], [33, -2], [37, 0], [36, 4], [34, 7], [31, 8], [27, 8], [23, 9], [22, 12]]],
    bob: [[[18, 18], [17, 9], [19, 4], [24, 1], [30, 2], [34, 5], [35, 9], [31, 8], [27, 8], [24, 9], [23, 14], [22, 18]]],
    longFront: [[[19, 14], [17, 8], [19, 3], [24, 1], [30, 2], [34, 5], [35, 9], [31, 8], [27, 8], [24, 9], [23, 13], [22, 16]]],
    longBack: [[[17, 9], [23, 11], [23, 22], [19, 27], [13, 26], [14, 16]]],
    tail: [[[18, 6], [20, 8], [17, 17], [13, 22], [12, 18], [14, 10]]],
    bun: [[[14, 5], [17, 1], [21, 3], [20, 7], [16, 8]]],
  },
  qb: {
    cap: [[18, 15], [17, 9], [18, 4], [22, 1], [28, 1], [32, 4], [33, 9], [31, 11], [30, 15], [23, 16]],
    messy: [[[18, 16], [16, 11], [14, 7], [17, 6], [17, 2], [21, 2], [23, -1], [27, 1], [31, 0], [32, 3], [35, 4], [33, 7], [34, 11], [31, 11], [30, 15], [23, 17]]],
    spiky: [[[18, 15], [16, 10], [14, 5], [18, 5], [18, 0], [22, 2], [25, -3], [28, 1], [32, -1], [32, 4], [36, 5], [33, 9], [31, 11], [30, 15], [23, 16]]],
    mohawk: [[[23, 3], [24, -2], [28, -2], [29, 3], [28, 15], [24, 15]]],
    afro: [[[16, 16], [13, 10], [14, 3], [19, -1], [26, -2], [32, 0], [36, 5], [35, 11], [31, 12], [30, 16], [23, 18]]],
    bowl: [[[17, 15], [17, 6], [20, 2], [27, 1], [32, 3], [34, 8], [33, 12], [30, 13], [30, 15], [23, 16]]],
    quiff: [[[18, 15], [17, 9], [18, 4], [22, 1], [27, 0], [30, -2], [35, 0], [34, 5], [33, 9], [31, 11], [30, 15], [23, 16]]],
    bob: [[[17, 19], [16, 9], [18, 3], [23, 1], [29, 1], [33, 5], [33, 12], [31, 14], [31, 19]]],
    longFront: [[[17, 21], [16, 9], [18, 3], [23, 1], [29, 1], [33, 5], [33, 12], [32, 16], [32, 21], [28, 27], [22, 28]]],
    longBack: [],
    tail: [[[23, 8], [28, 8], [28, 18], [26, 27], [23, 25], [23, 17]]],
    bun: [[[22, -2], [27, -3], [30, 0], [29, 3], [23, 3]]],
  },
};
// strand lines on hair, drawn in the dark tone
const STRANDS = {
  qr: [[20, 4, 23, 9], [25, 1, 27, 6], [30, 2, 32, 6], [18, 7, 20, 12]],
  qb: [[19, 4, 22, 11], [24, 2, 25, 10], [29, 2, 30, 9], [21, 12, 23, 15], [27, 11, 28, 14]],
};

// ---------- raster helpers ----------
function inPoly(p, x, y) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function line(x0, y0, x1, y1, f) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { f(x0, y0); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}

// Body types: limbs get thicker or thinner around their axis, the torso wider, short legs for 'tiny'.
const BUILD = {
  average: { tw: 1, aw: 1, lw: 1 },
  skinny: { tw: 0.88, aw: 0.8, lw: 0.86 },
  buff: { tw: 1.14, aw: 1.35, lw: 1.12 },
  round: { tw: 1.16, aw: 1.08, lw: 1.1, belly: 1 },
  tiny: { tw: 0.94, aw: 0.92, lw: 0.92, short: 1 },
};
function shapeBody(view, L) {
  const src = BODY[view], B = BUILD[L.body] || BUILD.average, fem = L.fig === 'fem', parts = {};
  const T = src.T.p, cx = T.reduce((a, q) => a + q[0], 0) / T.length;
  for (const k in src) {
    const s = src[k]; let p = s.p.map(q => q.slice());
    if (s.a) {
      const [x0, y0, x1, y1] = s.a, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
      const w = 'LMQR'.includes(k) ? B.lw : B.aw;
      p = p.map(([x, y]) => { const d = (x - x0) * nx + (y - y0) * ny; return [x + nx * d * (w - 1), y + ny * d * (w - 1)]; });
    } else if ('TWP'.includes(k)) {
      p = p.map(([x, y]) => {
        let w = B.tw;
        if (fem && k === 'T' && y < 23) w *= 0.9;
        if (fem && k === 'P') w *= 1.08;
        if (B.belly && k !== 'P' && y > 24) w *= 1.08;
        return [cx + (x - cx) * w, y];
      });
    }
    parts[k] = Object.assign({}, s, { p });
  }
  // keep the arms attached when the torso changes width
  const sw = (B.tw - 1) * 9 * (fem ? 0.6 : 1);
  for (const k of ['A', 'B', 'C']) if (parts[k]) parts[k].p = parts[k].p.map(([x, y]) => [x - sw, y]);
  for (const k of ['D', 'F', 'G']) if (parts[k]) parts[k].p = parts[k].p.map(([x, y]) => [x + sw, y]);
  if (B.short) for (const k in parts) parts[k].p = parts[k].p.map(([x, y]) => [x, y < 38 ? y + 5 : 62 - (62 - y) * 0.8]);
  if (fem && view === 'qr' && !B.belly) parts.bust = { p: [[27, 21], [33, 21], [35, 24], [33, 27], [28, 26]], d: 6.2, g: 'torso' };
  if (B.belly && view === 'qr') parts.belly = { p: [[24, 24], [35, 24], [38, 28], [36, 33], [25, 33]], d: 6.2, g: 'torso' };
  return parts;
}

// ---------- the look: palette and clothing rules ----------
function hairHidden(L, cos) {
  const m = cos ? cos.mask : L.mask;
  if (['bag', 'sock', 'pumpkin', 'helmet', 'bucket', 'ski', 'lucha', 'cowl'].includes(m) || (cos && cos.suit === 'onesie')) return true;
  if (['hood', 'ninja'].includes(L.hat)) return true;
  return false;
}
function palette(L, cos) {
  const p = {
    skin: L.skin || '#f6c9a0', hair: L.hairC || '#2a2024', shirt: L.shirt || '#e23b3b', under: L.under || '#f2ead8', pants: L.pants || '#2a4d8f', shoes: L.shoes || '#2a2a30',
    belt: '#4a3226', gold: '#e8b830', white: '#f6f0e4', steel: '#b8bccc', wood: '#9a6a3a', bag: '#c8a06a', ski: L.maskC || '#d6262e', sock: '#f2f2f2', sockS: '#e23b3b',
    pumpkin: '#ff8a1e', stem: '#4f6b3a', glow: '#ffd84a', bucket: '#9aa4b0', glass: '#2a2a3a', fakenose: '#ff9a8a', undies: '#f6f2ea', heart: '#ff6fb5',
    hat: L.hatC || '#33333d', held: L.heldC || '#8a6a4a', visor: '#2a3a5a',
    iris: L.eye || '#5a3a1a', brow: shadeHex(L.hairC || '#2a2024', -0.05),
  };
  if (cos) Object.assign(p, {
    c1: cos.c1, c2: cos.c2, cape: cos.capeC || cos.c2, briefs: cos.briefsC || cos.c2, mask: cos.maskC || '#25252e',
    cbelt: cos.belt === 'champion' ? '#e8b830' : '#6b4a2a', pouch: '#7a5a34', pad: cos.c2, spike: '#d8dce4', goggle: '#7fe3ff', scarf: cos.capeC || cos.c2,
    tact: shadeHex(cos.c1, -0.12),
  });
  return p;
}
// Which colour (palette key) covers this body pixel? t = position along a limb (0 = top), u = offset from the limb's middle line.
function dressRule(L, cos) {
  const top = L.top || 'tee', bot = L.bottom || 'jeans';
  if (!cos) return (k, t, u, x, y) => {
    switch (k) {
      case 'H': case 'N': return 'skin';
      case 'T': case 'bust': case 'belly':
        if (top === 'jacket' && x >= 27 && x <= 29) return 'under';
        if (top === 'tank' && y < 21 && x > 19 && x < 30) return 'skin';
        if (L.vest && (x < 22 || x > 30)) return 'held';
        return 'shirt';
      case 'W': return bot === 'skirt' ? 'pants' : 'belt';
      case 'P': return 'pants';
      case 'A': case 'D': return top === 'tank' ? 'skin' : top === 'tee' && t > 0.55 ? 'skin' : 'shirt';
      case 'B': case 'F': return top === 'tee' || top === 'tank' ? 'skin' : t > 0.82 ? 'skin' : 'shirt';
      case 'C': case 'G': return 'skin';
      case 'L': case 'Q': return bot === 'skirt' ? (t < 0.35 ? 'pants' : 'skin') : bot === 'shorts' && t > 0.62 ? 'skin' : 'pants';
      case 'M': case 'R': return bot === 'jeans' ? 'pants' : 'skin';
      case 'O': case 'S': return 'shoes';
    }
    return 'skin';
  };
  const suit = cos.suit === 'tactical' ? 'tact' : 'c1';
  const pat = (k, t, u, x, y) => {
    const limb = 'ABDFLMQR'.includes(k), torso = ['T', 'W', 'P', 'bust', 'belly'].includes(k);
    if (cos.suit === 'tracksuit' && limb && u > 1.2) return 'white';
    if (cos.suit === 'armor' && limb && Math.abs(t - 0.5) < 0.06) return 'c2';
    switch (cos.pat) {
      case 'sides': if (limb ? u > 1.2 : torso && (x < 19 || x > 32)) return 'c2'; break;
      case 'chevron': if (k === 'T' && Math.abs(y - 19 - Math.abs(x - 26) * 0.55) < 1.6) return 'c2'; break;
      case 'split': if (x < 25) return 'c2'; break;
      case 'bolt': if (k === 'T') { const zz = ((y % 6) + 6) % 6 < 3 ? (y % 3) : 3 - (y % 3); if (Math.abs(x - 23 - zz - (y - 19) * 0.3) < 1) return 'c2'; } break;
    }
    return suit;
  };
  return (k, t, u, x, y) => {
    switch (k) {
      case 'H': return 'skin';
      case 'N': return 'c1';
      case 'W': return cos.belt === 'none' ? suit : 'cbelt';
      case 'P': return cos.briefs ? 'briefs' : pat(k, t, u, x, y);
      case 'C': case 'G': return cos.suit === 'onesie' ? 'c1' : cos.gloves === 'none' ? 'skin' : 'c2';
      case 'B': case 'F': if (cos.gloves === 'long' || (cos.gloves === 'short' && t > 0.6)) return 'c2'; break;
      case 'O': case 'S': return cos.suit === 'onesie' ? 'c1' : cos.boots === 'none' ? 'shoes' : 'c2';
      case 'M': case 'R': if ((cos.boots === 'tall' && t > 0.35) || (cos.boots === 'short' && t > 0.72)) return 'c2'; break;
      case 'L': case 'Q': if (cos.briefs && t < 0.12) return 'briefs'; if (cos.suit === 'tactical' && t > 0.35 && t < 0.62 && u > 0) return 'pouch'; break;
      case 'T': if (cos.suit === 'tactical' && y > 21 && y < 29 && x > 19 && x < 33) return (y & 1) ? 'tact' : 'c1'; if (cos.suit === 'armor' && (y === 25 || y === 28)) return 'c2'; break;
    }
    return pat(k, t, u, x, y);
  };
}

// ---------- build a figure ----------
// Returns the parts to draw: { k, p (polygon), d (depth), g (group), mat(x, y, t, u) }.
function figure(L, view, pose) {
  const cos = L.outfit === 'costume' && L.cos ? L.cos : null;
  const parts = shapeBody(view, L), out = [], dress = dressRule(L, cos);
  const add = (k, p, d, g, mat, extra) => out.push(Object.assign({ k, p, d, g: g || k, mat }, extra || {}));
  // poses move the far arm
  if (pose === 'punch' || pose === 'cast') for (const k of ['F', 'G']) parts[k].p = parts[k].p.map(([x, y]) => [x + 5, y + (k === 'G' ? 2 : 1)]);
  if (pose === 'win') for (const k of ['F', 'G']) parts[k].p = parts[k].p.map(([x, y]) => [x + 1, y - 6]);
  for (const k in parts) { const s = parts[k]; add(k, s.p, s.d, s.g, (x, y, t, u) => dress(k, t, u, x, y), { a: s.a }); }
  const back = view === 'qb', hid = hairHidden(L, cos), m = cos ? cos.mask : (L.mask || 'none');
  if (!cos && L.top === 'hoodie') add('hood', back ? [[17, 17], [31, 17], [32, 24], [18, 25]] : [[14, 16], [22, 16], [22, 21], [15, 22]], back ? 6.6 : 5.2, 'hood', () => 'shirt');
  if (!cos && L.bottom === 'skirt') add('skirt', back ? [[14, 33], [37, 33], [40, 46], [11, 46]] : [[15, 32], [36, 32], [40, 45], [12, 45]], 6.5, 'skirt', () => 'pants');
  if (cos && cos.cape !== 'none') {
    const long = cos.cape !== 'short', jag = cos.cape === 'tattered';
    let p = back ? (long ? [[15, 20], [36, 20], [41, 50], [34, 53], [26, 51], [18, 53], [10, 49]] : [[15, 20], [36, 20], [38, 36], [26, 38], [13, 36]])
      : (long ? [[16, 19], [24, 19], [22, 34], [17, 47], [12, 55], [6, 54], [3, 48], [8, 36], [11, 24]] : [[16, 19], [24, 19], [19, 31], [12, 35], [9, 32], [11, 24]]);
    if (jag) p = p.map(([x, y], i) => [x, y > 40 ? y - (i % 2) * 4 : y]);
    add('cape', p, back ? 6.8 : 0.5, 'cape', () => 'cape');
  }
  // hair
  if (!hid && L.hair !== 'bald') {
    const H = HAIR[view], st = L.hair;
    const polys = st === 'short' || st === 'ponytail' || st === 'bun' || !H[st] ? [H.cap] : st === 'long' ? H.longFront : H[st];
    for (const p of polys) add('hair', p, 10, 'hair', () => 'hair');
    if (st === 'long') for (const p of H.longBack) add('hairB', p, 1, 'hairB', () => 'hair');
    if (st === 'ponytail') for (const p of H.tail) add('hairB', p, back ? 10.5 : 1, 'hairB', () => 'hair');
    if (st === 'bun') for (const p of H.bun) add('hairB', p, back ? 10.5 : 8.5, 'hairB', () => 'hair');
  }
  // hats
  const h = L.hat;
  if (h === 'cap') { add('hat', back ? [[17, 9], [18, 2], [24, 0], [30, 1], [33, 5], [33, 10]] : [[18, 9], [19, 3], [24, 1], [30, 2], [33, 6], [33, 8]], 11, 'hat', () => 'hat'); if (!back) add('brim', [[30, 7], [39, 7], [38, 9], [30, 9]], 11.5, 'brim', () => 'hat'); }
  if (h === 'beanie') add('hat', [[18, 9], [18, 4], [22, 0], [29, 0], [33, 4], [34, 9]], 11, 'hat', () => 'hat');
  if (h === 'fedora') { add('hat', [[20, 5], [21, -1], [31, -1], [32, 5]], 11, 'hat', () => 'hat'); add('brim', [[14, 5], [38, 4], [37, 7], [15, 7]], 11.5, 'brim', () => 'hat'); }
  if (h === 'hard') { add('hat', [[19, 7], [20, 2], [26, 0], [32, 2], [34, 7]], 11, 'hat', () => 'hat'); add('brim', [[17, 7], [37, 6], [37, 8], [17, 9]], 11.5, 'brim', () => 'hat'); }
  if (h === 'top') { add('hat', [[21, 4], [21, -7], [31, -7], [31, 4]], 11, 'hat', () => 'hat'); add('brim', [[16, 4], [36, 3], [36, 6], [16, 6]], 11.5, 'brim', () => 'hat'); }
  if (h === 'hood' || h === 'ninja') add('hat', back ? [[15, 19], [16, 6], [21, 0], [29, 0], [34, 5], [34, 16], [31, 19]] : [[16, 17], [16, 6], [20, 1], [29, 0], [34, 4], [35, 9], [32, 8], [24, 8], [22, 18]], 10.5, 'hat', () => 'hat');
  if (h === 'ninja' && !back) add('hat2', [[23, 14], [34, 13], [33, 16], [29, 18], [24, 17]], 10.6, 'hat', () => 'hat');
  // masks that are shapes
  if (m === 'bag') add('mask', back ? [[17, 1], [33, 1], [34, 18], [17, 18]] : [[18, 1], [35, 1], [35, 19], [18, 19]], 11, 'mask', () => 'bag');
  if (m === 'bucket') add('mask', [[17, 12], [18, 0], [34, 0], [35, 12]], 11, 'mask', () => 'bucket');
  if (m === 'sock') { add('mask', [[18, 17], [18, 4], [22, 0], [30, 0], [34, 4], [34, 17]], 11, 'mask', (x, y) => (y === 6 || y === 7) ? 'sockS' : 'sock'); add('mask2', [[21, 1], [15, -4], [12, -1], [17, 3]], 11, 'mask', () => 'sock'); }
  if (m === 'pumpkin') { add('mask', [[16, 10], [17, 3], [22, 0], [30, 0], [35, 3], [36, 10], [34, 17], [18, 17]], 11, 'mask', () => 'pumpkin'); add('stem', [[25, -3], [27, -3], [27, 1], [25, 1]], 11.2, 'stem', () => 'stem'); }
  if (m === 'helmet') add('mask', [[18, 17], [17, 6], [21, 1], [29, 0], [34, 4], [35, 15]], 11, 'mask', (x, y) => (!back && y >= 9 && y <= 13 && x >= 26) ? 'visor' : 'mask');
  if (m === 'ski' || m === 'lucha' || m === 'cowl') add('mask', back ? [[18, 17], [17, 7], [20, 2], [28, 1], [32, 4], [33, 14], [30, 18]] : [[20, 15], [19, 6], [22, 2], [29, 1], [33, 4], [34, 9], [34, 13], [31, 17], [25, 18], [21, 17]], 9.2, 'head', (x, y) => m === 'ski' ? 'ski' : m === 'lucha' && (x === 25 || x === 26) && y < 9 ? 'c2' : 'mask');
  if (m === 'cowl' || (cos && cos.suit === 'onesie')) {
    const col = m === 'cowl' ? 'mask' : 'c1';
    if (cos && cos.suit === 'onesie' && m !== 'cowl') add('hoodO', back ? [[18, 17], [17, 7], [20, 2], [28, 1], [32, 4], [33, 14], [30, 18]] : [[20, 15], [19, 6], [22, 2], [29, 1], [33, 4], [34, 8], [24, 9], [22, 16]], 9.2, 'head', () => 'c1');
    add('ear', [[20, 4], [20, -4], [24, 2]], 10.8, 'ear1', () => col); add('ear', [[27, 2], [30, -4], [31, 4]], 10.8, 'ear2', () => col);
  }
  if (cos && cos.extra === 'scarf') {
    add('scarf', back ? [[20, 17], [31, 17], [32, 21], [19, 21]] : [[21, 16], [30, 16], [31, 20], [22, 21]], back ? 6.7 : 9.5, 'scarf', () => 'scarf');
    add('scarfT', back ? [[20, 19], [24, 19], [18, 32], [14, 34]] : [[21, 18], [24, 20], [17, 33], [12, 36], [14, 28]], back ? 6.75 : 6.6, 'scarfT', () => 'scarf');
  }
  if (cos && (cos.extra === 'pads' || cos.extra === 'spikes')) {
    for (const [x, d] of back ? [[13, 7.1], [35, 7.1]] : [[13, 7.1], [33, 4.1]]) {
      add('pad', [[x - 4, 21], [x - 1, 17], [x + 4, 18], [x + 5, 22], [x, 24]], d + 0.05, 'pad' + x, () => 'pad');
      if (cos.extra === 'spikes') add('spike', [[x - 2, 18], [x, 12], [x + 2, 18]], d + 0.06, 'spike' + x, () => 'spike');
    }
  }
  if (cos && cos.extra === 'antenna') for (const x of back ? [22, 29] : [24, 30]) { add('ant', [[x, 4], [x + 2, -5], [x + 3, -5], [x + 1, 4]], 9.6, 'ant' + x, () => 'steel'); add('antB', [[x + 1, -8], [x + 4, -8], [x + 4, -5], [x + 1, -5]], 9.7, 'antB' + x, () => 'c2'); }
  if (cos && cos.extra === 'goggles') add('gog', back ? [[17, 6], [33, 6], [33, 8], [17, 8]] : [[19, 5], [34, 6], [34, 9], [19, 8]], 11.2, 'gog', (x) => (!back && ((x >= 25 && x <= 27) || (x >= 30 && x <= 32))) ? 'goggle' : 'belt');
  // held weapons
  if (L.held && !back) {
    const G = parts.G.p, gx = Math.round(Math.max(...G.map(q => q[0]))) - 2, gy = Math.round(Math.min(...G.map(q => q[1])));
    if (L.held === 'bat') add('held', [[gx - 1, gy + 2], [gx + 3, gy - 14], [gx + 6, gy - 13], [gx + 2, gy + 3]], 7.9, 'held', () => 'wood');
    if (L.held === 'pipe') add('held', [[gx, gy + 3], [gx + 2, gy - 12], [gx + 4, gy - 12], [gx + 2, gy + 3]], 7.9, 'held', () => 'steel');
    if (L.held === 'knife') add('held', [[gx + 1, gy + 1], [gx + 5, gy - 5], [gx + 6, gy - 4], [gx + 3, gy + 2]], 8.1, 'held', () => 'steel');
  }
  return { parts: out, cos, m, back };
}

// face details, drawn last as fixed pixels: [x, y, palette key, tone]
function facePixels(L, f) {
  const px = [], put = (x, y, k, t = 3) => px.push([x, y, k, t]);
  const { cos, m, back } = f, ex = L.expr || 'angry';
  const hooded = ['bag', 'sock', 'pumpkin', 'helmet', 'bucket', 'ski', 'lucha', 'cowl'].includes(m) || (cos && cos.suit === 'onesie') || L.hat === 'hood' || L.hat === 'ninja';
  if (back) {
    if (!hooded && !['long', 'bob', 'afro'].includes(L.hair)) { put(31, 11, 'skin', 2); put(31, 12, 'skin', 2); put(32, 12, 'skin', 3); }
    return px;
  }
  const fem = L.fig === 'fem';
  if (!hooded && !['bob', 'long', 'afro'].includes(L.hair)) { put(22, 12, 'skin', 2); put(22, 13, 'skin', 2); put(23, 13, 'skin', 1); }
  if (m === 'bag') { put(26, 10, 'ink'); put(27, 10, 'ink'); put(31, 10, 'ink'); for (const x of [27, 28, 29, 30]) put(x, 15, 'bag', 1); return px; }
  if (m === 'sock') { put(27, 10, 'ink'); put(31, 10, 'ink'); return px; }
  if (m === 'pumpkin') { for (const [x, y] of [[25, 7], [24, 8], [25, 8], [26, 8], [31, 7], [30, 8], [31, 8], [32, 8], [24, 12], [25, 13], [26, 12], [27, 13], [28, 12], [29, 13], [30, 12], [31, 13]]) put(x, y, 'glow', 4); return px; }
  if (m === 'helmet') { put(31, 10, 'white', 4); put(32, 10, 'white', 4); return px; }
  eyes(); mouth();
  if (L.beard) for (let y = 14; y <= 17; y++) for (let x = 23; x <= 32; x++) if ((y >= 15 || x < 26) && !(y === 16 && x >= 28 && x <= 30)) put(x, y, 'hair', y > 15 ? 2 : 3);
  if (L.stache) for (const x of [28, 29, 30, 31]) put(x, 15, 'hair', 1);
  if (L.scar) { put(25, 9, 'skin', 1); put(26, 10, 'skin', 1); put(26, 13, 'skin', 1); put(27, 14, 'skin', 1); }
  if (m === 'domino') {
    for (let x = 24; x <= 34; x++) for (let y = 10; y <= 13; y++) {
      const hole = ((x >= 26 && x <= 28) || (x >= 31 && x <= 32)) && (y === 11 || y === 12);
      if (!hole) put(x, y, 'mask', y === 10 ? 4 : x > 32 ? 2 : 3);
    }
  }
  if (m === 'shades') { for (let x = 25; x <= 34; x++) put(x, 11, 'glass', 1); for (let x = 25; x <= 29; x++) put(x, 12, 'glass', 2); for (const x of [31, 32, 33]) put(x, 12, 'glass', 2); put(26, 11, 'white', 4); put(32, 11, 'white', 4); }
  if (m === 'groucho') { for (const [x, y] of [[25, 10], [26, 10], [27, 10], [28, 10], [29, 11], [29, 12], [25, 13], [26, 13], [27, 13], [28, 13], [24, 11], [24, 12], [30, 11], [31, 10], [32, 10], [33, 11], [33, 12]]) put(x, y, 'ink'); put(34, 12, 'fakenose', 3); put(35, 13, 'fakenose', 3); put(34, 13, 'fakenose', 2); put(34, 14, 'fakenose', 2); for (const x of [28, 29, 30, 31, 32]) put(x, 15, 'hair', 1); }
  if (m === 'bandana') for (let y = 13; y <= 17; y++) for (let x = 23; x <= 34; x++) put(x, y, 'mask', y === 13 ? 4 : x > 31 ? 2 : 3);
  if (m === 'undies') { for (let y = 2; y <= 10; y++) for (let x = 18; x <= 34; x++) if (!(y >= 9 && x >= 25 && x <= 33)) put(x, y, y >= 9 ? 'heart' : 'undies', 3); }
  if (m === 'lucha') for (let x = 24; x <= 33; x++) { put(x, 10, 'c2', 3); put(x, 13, 'c2', 3); }
  return px;

  function eyes() {
    const by = ex === 'angry' ? [10, 10, 11, 11] : ex === 'sad' ? [11, 10, 10, 10] : [10, 10, 10, 10];
    // the eye holes of a full mask stay skin-coloured around the eyes
    if (m === 'ski' || m === 'lucha' || m === 'cowl') for (let x = 25; x <= 33; x++) for (const y of [11, 12, 13]) put(x, y, 'skin', x > 32 ? 2 : 3);
    if (m !== 'ski' && m !== 'lucha' && m !== 'cowl') { [25, 26, 27, 28].forEach((x, i) => put(x, by[i], 'brow', 1)); put(31, ex === 'angry' ? 11 : 10, 'brow', 1); put(32, 10, 'brow', 1); }
    if (ex === 'hurt') { put(26, 12, 'ink'); put(27, 13, 'ink'); put(28, 12, 'ink'); put(31, 12, 'ink'); return; }
    // near eye: dark lash on top, white, iris with a glint
    for (const x of [26, 27, 28]) put(x, 11, 'ink');
    if (fem) { put(25, 11, 'ink'); put(29, 10, 'ink'); }
    put(26, 12, 'white', 4); put(27, 12, 'white', 4); put(28, 12, 'iris', 2); put(27, 13, 'iris', 2); put(28, 13, 'iris', 1); put(26, 13, 'skin', 2);
    // far eye, squeezed by the turn of the head
    put(31, 11, 'ink'); put(32, 11, 'ink'); put(31, 12, 'iris', 2); put(32, 12, 'white', 4);
    if (m !== 'ski' && m !== 'lucha' && m !== 'cowl') { put(33, 13, 'skin', 2); put(32, 14, 'skin', 2); }
  }
  function mouth() {
    if (m === 'bandana') return;
    if (ex === 'happy' || ex === 'win') { put(28, 15, 'skin', 1); put(29, 16, 'skin', 1); put(30, 16, 'skin', 1); put(31, 15, 'skin', 1); }
    else if (ex === 'shout' || ex === 'hurt') { put(29, 15, 'ink'); put(30, 15, 'ink'); put(29, 16, 'ink'); put(30, 16, 'skin', 1); }
    else { put(29, 16, 'skin', 1); put(30, 16, 'skin', 1); if (ex === 'angry') put(31, 15, 'skin', 1); }
  }
}

// ---------- rasteriser ----------
function rasterize(parts, pal, view, face, f) {
  const W = GW, H = GH, N = W * H;
  parts = parts.slice().sort((a, b) => a.d - b.d);
  const own = parts.map(() => new Uint8Array(N)), id = new Int16Array(N).fill(-1), T = new Float32Array(N), U = new Float32Array(N);
  parts.forEach((pt, i) => {
    let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (const [x, y] of pt.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y + OY); y1 = Math.max(y1, y + OY); }
    const ax = pt.a;
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(H - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(W - 1, Math.ceil(x1)); x++) {
      if (!inPoly(pt.p, x + 0.5, y - OY + 0.5)) continue;
      const j = y * W + x; own[i][j] = 1; id[j] = i;
      if (ax) { const dx = ax[2] - ax[0], dy = ax[3] - ax[1], l2 = dx * dx + dy * dy, px = x + 0.5 - ax[0], py = y - OY + 0.5 - ax[1]; T[j] = Math.max(0, Math.min(1, (px * dx + py * dy) / l2)); U[j] = (px * dy - py * dx) / Math.sqrt(l2); }
    }
  });
  // colour and tone for every pixel
  const key = new Array(N).fill(null), tone = new Int8Array(N);
  for (let j = 0; j < N; j++) {
    const i = id[j]; if (i < 0) continue;
    const x = j % W, y = (j / W | 0), pt = parts[i], o = own[i];
    key[j] = pt.mat(x, y - OY, T[j], U[j]);
    let l = 0, r = 0, u = 0;
    while (x - l - 1 >= 0 && o[j - l - 1]) l++;
    while (x + r + 1 < W && o[j + r + 1]) r++;
    while (y - u - 1 >= 0 && o[j - (u + 1) * W]) u++;
    const w = l + r + 1;
    let t = 3;
    if (r < Math.max(1, Math.round(w * 0.34))) t = 2;
    else if ((l === 0 && w >= 3) || (l === 1 && w >= 7) || (u === 0 && w >= 5)) t = 4;
    // a nearer part just above casts a shadow
    for (const k of [1, 2]) { const a = j - k * W; if (y - k >= 0 && id[a] >= 0 && parts[id[a]].d > pt.d && parts[id[a]].g !== pt.g) { t = Math.min(t, 2); break; } }
    tone[j] = t;
  }
  // creases and hair strands
  const darken = (x, y, partK, to) => { const yy = y + OY; if (x < 0 || yy < 0 || x >= W || yy >= H) return; const j = yy * W + x, i = id[j]; if (i < 0 || (partK && parts[i].k !== partK)) return; tone[j] = Math.min(tone[j], to); };
  for (const [k, x0, y0, x1, y1] of FOLDS[view] || []) line(x0, y0, x1, y1, (x, y) => darken(x, y, k, 2));
  if (STRANDS[view] && parts.some(p => p.k === 'hair')) for (const [x0, y0, x1, y1] of STRANDS[view]) line(x0, y0, x1, y1, (x, y) => darken(x, y, 'hair', 1));
  // ink: outline the silhouette, and a line wherever a nearer part overlaps a farther one
  const img = new ImageData(W, H), d = img.data;
  const set = (j, c) => { d[j * 4] = c[0]; d[j * 4 + 1] = c[1]; d[j * 4 + 2] = c[2]; d[j * 4 + 3] = 255; };
  for (let j = 0; j < N; j++) {
    const x = j % W, i = id[j];
    const nb = [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W];
    if (i < 0) { for (const n of nb) if (n >= 0 && n < N && id[n] >= 0) { set(j, INK); break; } continue; }
    const pt = parts[i], R = ramp(pal[key[j]] || '#ff00ff');
    let ink = false;
    for (const n of nb) { if (n < 0 || n >= N || id[n] < 0) continue; const q = parts[id[n]]; if (q.g !== pt.g && q.d > pt.d) { ink = true; break; } }
    set(j, ink ? R[0] : R[tone[j]]);
  }
  // face and other fixed pixels on top
  for (const [x, y, k, t] of face) {
    const yy = y + OY; if (x < 0 || x >= W || yy < 0 || yy >= H) continue;
    const j = yy * W + x; if (id[j] < 0) continue;
    if (k === 'ink') { set(j, INK); continue; }
    set(j, ramp(pal[k] || '#ff00ff')[Math.max(0, Math.min(4, t))]);
  }
  // chest emblem
  if (f && f.cos && f.cos.emblem !== 'none' && view === 'qr' && f.cos.suit !== 'tactical') {
    const g = EMB[f.cos.emblem], R = ramp(f.cos.emblem === 'chili' ? '#ff3a2a' : pal.c2), x0 = 27 - Math.floor(g[0].length / 2), y0 = 22 + OY;
    g.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') { const j = (y0 + r) * W + x0 + c; if (id[j] >= 0 && ['T', 'bust', 'belly'].includes(parts[id[j]].k)) set(j, R[c === row.length - 1 ? 2 : 3]); } }));
  }
  return img;
}
function renderFigure(L, view, pose) {
  const f = figure(L, view, pose);
  return rasterize(f.parts, palette(L, f.cos), view, facePixels(L, f), f);
}

// ---------- non-human figures ----------
function renderCreature(L, ph) {
  const k = L.kind, parts = [], add = (kk, p, dd, mat, a) => parts.push({ k: kk, p, d: dd, g: kk, mat, a });
  const face = [], put = (x, y, c, t = 3) => face.push([x, y, c, t]);
  const bob = Math.round(Math.sin(ph || 0) * 1.5);
  const pal = { c1: L.c1 || '#b8bcc8', c2: L.c2 || '#f5c400', dark: '#3a3e4a', eye: L.eye || '#ff3a3a', white: '#f6f0e4', mouth: '#2a3a10', hole: '#1a1030' };
  if (k === 'robot') {
    const P = BODY.qr;
    for (const kk of ['L', 'M', 'Q', 'R', 'D', 'F', 'A', 'B']) add(kk, P[kk].p, P[kk].d, () => 'dark', P[kk].a);
    for (const kk of ['O', 'S', 'G', 'C']) add(kk, P[kk].p, P[kk].d, () => 'c1');
    add('T', [[14, 19], [36, 19], [37, 30], [33, 33], [18, 33], [14, 30]], 6, (x, y) => (y === 26 ? 'dark' : 'c1'));
    add('P', [[17, 33], [34, 33], [35, 38], [16, 38]], 5, () => 'c2');
    add('N', [[23, 16], [28, 16], [28, 20], [23, 20]], 5.5, () => 'dark');
    add('H', [[19, 4], [34, 4], [35, 16], [19, 17]], 9, () => 'c1');
    add('ant', [[31, 4], [32, -3], [33, -3], [32, 4]], 8.9, () => 'dark');
    add('pad', [[11, 18], [19, 17], [20, 22], [11, 23]], 7.2, () => 'c2'); add('pad2', [[31, 18], [38, 18], [38, 22], [32, 22]], 4.2, () => 'c2');
    for (let x = 23; x <= 34; x++) { put(x, 9, 'dark', 1); put(x, 10, 'dark', 1); }
    for (const x of [27, 28, 29, 31, 32]) put(x, 9, 'eye', 4);
    for (const x of [26, 28, 30, 32]) put(x, 14, 'dark', 1);
    put(32, -4, 'eye', 4); put(33, -4, 'eye', 4);
    for (let x = 23; x <= 27; x++) for (let y = 23; y <= 27; y++) { const r2 = (x - 25) ** 2 + (y - 25) ** 2; if (r2 <= 4) put(x, y, r2 <= 1 ? 'eye' : 'c2', r2 <= 1 ? 4 : 3); }
  } else if (k === 'drone') {
    const y = bob + 4, sp = (Math.floor((ph || 0) * 3) % 2) ? 6 : 3;
    add('body', [[12, 28 + y], [18, 23 + y], [32, 23 + y], [38, 28 + y], [38, 34 + y], [32, 39 + y], [18, 39 + y], [12, 34 + y]], 5, (x, yy) => (yy === 33 + y ? 'c2' : 'c1'));
    add('gun', [[23, 38 + y], [27, 38 + y], [28, 45 + y], [24, 45 + y]], 4, () => 'dark');
    for (const [x0, x1] of [[2, 14], [36, 47]]) {
      add('arm' + x0, [[x0 + 4, 24 + y], [x1 - 4, 24 + y], [x1 - 4, 26 + y], [x0 + 4, 26 + y]], 4.5, () => 'dark');
      add('rot' + x0, [[x0 + 6 - sp, 20 + y], [x0 + 6 + sp, 20 + y], [x0 + 6 + sp, 21 + y], [x0 + 6 - sp, 21 + y]], 6, () => 'white');
      add('hub' + x0, [[x0 + 5, 21 + y], [x0 + 8, 21 + y], [x0 + 8, 24 + y], [x0 + 5, 24 + y]], 5.5, () => 'dark');
    }
    for (let x = 27; x <= 33; x++) for (let yy = 28; yy <= 32; yy++) if ((x - 30) ** 2 / 9 + (yy - 30) ** 2 / 4 <= 1) put(x, yy + y, 'eye', (x - 30) ** 2 + (yy - 30) ** 2 <= 1 ? 4 : 3);
  } else if (k === 'ghost') {
    const y = bob, w = (Math.floor((ph || 0) * 2) % 2) ? 2 : 0;
    add('body', [[12, 20 + y], [16, 9 + y], [24, 5 + y], [32, 8 + y], [37, 18 + y], [38, 40 + y], [35, 46 + y - w], [32, 41 + y], [28, 45 + y + w], [24, 41 + y], [20, 46 + y - w], [16, 41 + y], [12, 45 + y]], 5, () => 'c1');
    add('arm', [[33, 24 + y], [42, 20 + y], [44, 23 + y], [35, 30 + y]], 6, () => 'c1');
    add('arm2', [[14, 26 + y], [6, 30 + y], [7, 33 + y], [15, 31 + y]], 4, () => 'c1');
    for (const [cx, cy] of [[24, 17], [32, 17]]) for (let x = cx - 2; x <= cx + 1; x++) for (let yy = cy - 2; yy <= cy + 2; yy++) put(x, yy + y, 'hole', 1);
    put(24, 16 + y, 'eye', 4); put(32, 16 + y, 'eye', 4);
    for (let x = 26; x <= 31; x++) for (let yy = 24; yy <= 27; yy++) if ((x - 28.5) ** 2 / 6 + (yy - 25.5) ** 2 / 3 <= 1) put(x, yy + y, 'hole', 1);
  } else {
    const s = Math.round(Math.sin(ph || 0) * 1.5);
    add('body', [[4, 62], [5, 52 + s], [10, 44 + s], [18, 39 + s], [28, 38 + s], [38, 42 + s], [44, 50 + s], [46, 62]], 5, () => 'c1');
    add('st1', [[14, 40 + s], [13, 30 + s], [19, 30 + s], [19, 40 + s]], 4.8, () => 'c1'); add('st2', [[28, 39 + s], [29, 31 + s], [34, 31 + s], [34, 40 + s]], 4.8, () => 'c1');
    add('e1', [[12, 26 + s], [20, 26 + s], [21, 32 + s], [11, 32 + s]], 6, () => 'white'); add('e2', [[27, 27 + s], [35, 27 + s], [36, 32 + s], [27, 32 + s]], 6, () => 'white');
    for (const [x, yy] of [[17, 29], [18, 29], [17, 30], [18, 30], [32, 29], [33, 29], [32, 30], [33, 30]]) put(x, yy + s, 'ink');
    for (let x = 16; x <= 34; x++) for (let yy = 49; yy <= 53; yy++) if ((x - 25) ** 2 / 81 + (yy - 50) ** 2 / 9 <= 1) put(x, yy + s, 'mouth', 1);
    for (const [x, yy] of [[10, 52], [38, 56], [22, 58], [30, 45]]) put(x, yy + s, 'c1', 4);
  }
  return rasterize(parts, pal, 'none', face, null);
}

// ---------- cached sprites ----------
const SPRITE_CACHE = new Map();
// Views: 'qr' three-quarter facing right, 'q' facing left (mirrored), 'qb' from behind facing right.
const VIEW_MAP = { qr: 'qr', right: 'qr', front: 'qr', q: 'q', left: 'q', qb: 'qb', back: 'qb' };
function sprite(L, o = {}) {
  const view = VIEW_MAP[o.view] || 'qr', sc = Math.max(1, Math.round(o.scale || 1)), kind = L.kind || 'human';
  const pose = o.pose === 'punch' || o.pose === 'cast' || o.pose === 'win' ? o.pose : 'guard';
  const ph = kind === 'human' ? 0 : Math.round((o.ph || 0) * 100) / 100;
  const key = JSON.stringify([L, view, sc, pose, ph]);
  let s = SPRITE_CACHE.get(key);
  if (s) return s;
  if (SPRITE_CACHE.size > 400) SPRITE_CACHE.clear();
  const img = kind === 'human' ? renderFigure(L, view === 'q' ? 'qr' : view, pose) : renderCreature(L, ph);
  const base = document.createElement('canvas'); base.width = GW; base.height = GH; base.getContext('2d').putImageData(img, 0, 0);
  const cv = document.createElement('canvas'); cv.width = GW * sc; cv.height = GH * sc;
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  if (view === 'q' && kind === 'human' || view === 'q' && kind === 'robot') { c.translate(cv.width, 0); c.scale(-1, 1); }
  else if (view === 'q') { c.translate(cv.width, 0); c.scale(-1, 1); }
  c.drawImage(base, 0, 0, cv.width, cv.height);
  s = { cv, w: cv.width, h: cv.height, ax: (GW / 2) * sc, ay: (62 + OY + 1) * sc };
  SPRITE_CACHE.set(key, s);
  return s;
}
// solid-colour silhouette for hit flashes
const FLASH_CACHE = new WeakMap();
function flashOf(s, col = '#ffffff') {
  const f = FLASH_CACHE.get(s.cv); if (f && f.col === col) return f.cv;
  const cv = document.createElement('canvas'); cv.width = s.w; cv.height = s.h; const c = cv.getContext('2d');
  c.drawImage(s.cv, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = col; c.fillRect(0, 0, s.w, s.h);
  FLASH_CACHE.set(s.cv, { cv, col }); return cv;
}
function drawSprite(c, s, x, y, o = {}) {
  c.save();
  c.imageSmoothingEnabled = false;
  if (o.alpha !== undefined) c.globalAlpha = o.alpha;
  c.drawImage(o.flash ? flashOf(s, o.flash) : s.cv, Math.round(x - s.ax), Math.round(y - s.ay));
  c.restore();
}
