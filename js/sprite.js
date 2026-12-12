// ============================================================
//  SUPER RANDOM — pixel-art sprites
// ============================================================
// Every human character is the same hand-shaded fighter (figdata.js), traced from pixel art:
// a flat, 3-tone figure with a dark ink outline in a three-quarter boxing stance.
// Looks are made by recolouring its parts (skin, hair, clothes, costume) and painting extra
// pieces on top (hair styles, hats, masks, capes) with the same shading, so every costume
// piece works on every body.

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


function palette(L, cos) {
  const p = {
    skin: L.skin || '#f6c9a0', hair: L.hairC || '#2a2024', shirt: L.shirt || '#e23b3b', under: L.under || '#f2ead8', pants: L.pants || '#2a4d8f', shoes: L.shoes || '#2a2a30',
    belt: '#4a3226', gold: '#e8b830', white: '#f6f0e4', steel: '#b8bccc', wood: '#9a6a3a', bag: '#c8a06a', ski: L.maskC || '#d6262e', sock: '#f2f2f2', sockS: '#e23b3b',
    pumpkin: '#ff8a1e', stem: '#4f6b3a', glow: '#ffd84a', bucket: '#9aa4b0', glass: '#2a2a3a', fakenose: '#ff9a8a', undies: '#f6f2ea', heart: '#ff6fb5',
    hat: L.hatC || '#33333d', brim: L.hatC || '#33333d', held: L.heldC || '#8a6a4a', visor: '#2a3a5a', helmet: (cos && cos.maskC) || '#b8bcc8', nose: '#ff9a8a', scarf: '#a83a3e', goggle: '#4a3226',
    iris: L.eye || '#5a3a1a', brow: shadeHex(L.hairC || '#2a2024', -0.05),
  };
  if (cos) Object.assign(p, {
    c1: cos.c1, c2: cos.c2, cape: cos.capeC || cos.c2, briefs: cos.briefsC || cos.c2, mask: cos.maskC || '#25252e',
    cbelt: cos.belt === 'champion' ? '#e8b830' : '#6b4a2a', pouch: '#7a5a34', pad: cos.c2, spike: '#d8dce4', goggle: '#7fe3ff', scarf: cos.capeC || cos.c2,
    tact: shadeHex(cos.c1, -0.12), steel: '#b8bccc',
  });
  return p;
}

// ---------- the base figure ----------
// FIG (figdata.js) is one hand-shaded fighter, 72 x 87 pixels. Part letters:
//  h hair (the messy style)   H face and scalp   e eye white   i iris   f face ink   N neck
//  T shirt   v vest (shirt panels when there is no vest)   c scarf on the chest   z scarf tail
//  A near sleeve   B near forearm   C near fist   D far sleeve   F far forearm   G far fist   y wristband
//  W belt   u buckle   L M O rear thigh, shin, boot   Q R S front thigh, shin, boot
// Every other look is made from it: parts are recoloured by clothing rules, and extra shapes
// (hair styles, hats, masks, capes) are painted on top with the same 3-tone shading and ink edges.
// The grid adds headroom above the figure for tall hats and spikes.
const GW = 72, GH = 94, OY = 7;
const N_PX = GW * GH;
const SKULL = [[30, 7], [33, 4], [38, 3], [43, 4], [46, 7], [47, 11], [46, 14], [44, 16], [44, 19], [41, 21], [38, 22], [34, 21], [31, 19], [30, 14]];
const HEADP = [[29, 12], [30, 6], [33, 3], [38, 2], [43, 3], [47, 6], [48, 11], [47, 15], [45, 17], [45, 20], [42, 22], [38, 23], [33, 22], [30, 19]];
const HEAD_PARTS = 'hHeifN';
const FAR_ARM = 'DFGy';
const HAIRS = {
  short: [[30, 15], [29, 9], [31, 4], [36, 1], [42, 1], [46, 4], [48, 8], [47, 12], [43, 11], [38, 11], [35, 12], [33, 13], [32, 15]],
  spiky: [[30, 15], [28, 9], [25, 5], [30, 4], [30, -1], [34, 2], [36, -3], [39, 1], [42, -3], [44, 2], [49, 0], [47, 5], [51, 8], [47, 12], [43, 11], [38, 11], [35, 12], [33, 13], [32, 15]],
  mohawk: [[35, 6], [34, -3], [39, -5], [45, -2], [46, 6], [40, 4]],
  afro: [[27, 20], [25, 13], [25, 5], [29, 0], [36, -3], [44, -2], [50, 2], [52, 8], [51, 13], [47, 12], [42, 11], [37, 12], [34, 14], [33, 20], [30, 22]],
  bowl: [[29, 16], [29, 7], [32, 3], [38, 1], [44, 2], [48, 6], [48, 13], [40, 12], [36, 13], [34, 17], [31, 17]],
  quiff: [[30, 15], [29, 9], [31, 4], [36, 2], [40, 0], [44, -3], [50, -2], [51, 2], [48, 6], [48, 9], [47, 12], [43, 11], [38, 11], [35, 12], [33, 13], [32, 15]],
  bob: [[28, 24], [28, 10], [30, 4], [36, 1], [43, 1], [47, 5], [48, 11], [44, 11], [39, 11], [35, 12], [34, 17], [33, 24]],
  long: [[29, 17], [28, 10], [30, 4], [36, 1], [43, 1], [47, 5], [48, 11], [44, 11], [39, 11], [35, 12], [34, 15], [32, 17]],
};
HAIRS.ponytail = HAIRS.bun = HAIRS.short;
const HAIR_BACK = {
  long: [[29, 10], [34, 12], [35, 22], [34, 30], [30, 36], [24, 35], [24, 24], [26, 14]],
  ponytail: [[32, 6], [28, 10], [26, 20], [23, 31], [18, 32], [18, 24], [22, 14], [26, 6]],
  bun: [[26, 8], [26, 3], [30, 0], [34, 2], [33, 7], [29, 9]],
};

function newGrid() { return { P: new Array(N_PX).fill(''), T: new Int8Array(N_PX), O: new Int16Array(N_PX) }; }
const jOf = (x, y) => (x < 0 || x >= GW || y + OY < 0 || y + OY >= GH) ? -1 : (y + OY) * GW + x;
function baseGrid() {
  const S = newGrid();
  for (let y = 0; y < FIG.h; y++) for (let x = 0; x < FIG.w; x++) {
    const ch = FIG.part[y][x]; if (ch === '.') continue;
    const j = jOf(x, y); S.P[j] = ch; S.T[j] = +FIG.tone[y][x];
  }
  return S;
}
// Paint a shape onto the grid. o.behind: only empty pixels. o.over: the parts it may cover ('' = empty).
// o.skip(x, y): leave a pixel alone. o.tone(x, y, inside): its shade, else flat 3-tone shading from the upper left.
// Edges that touch other filled pixels get an ink line, so the shape reads as its own piece.
let PAINT_ID = 1, PAINT_OFF = [0, 0];
function paint(S, poly, part, o = {}) {
  if (PAINT_OFF[0] || PAINT_OFF[1]) poly = poly.map(([x, y]) => [x + PAINT_OFF[0], y + PAINT_OFF[1]]);
  const id = PAINT_ID++, px = [];
  let x0 = 99, x1 = -99, y0 = 99, y1 = -99;
  for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const inside = new Set();
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
    if (!inPoly(poly, x + 0.5, y + 0.5)) continue;
    const j = jOf(x, y); if (j < 0) continue;
    if (o.behind && S.P[j]) continue;
    if (o.over && !o.over.includes(S.P[j] === '' ? '_' : S.P[j])) continue;
    if (o.skip && o.skip(x, y)) continue;
    inside.add(j); px.push([x, y, j]);
  }
  const has = (x, y) => { const j = jOf(x, y); return j >= 0 && inside.has(j); };
  for (const [x, y, j] of px) {
    let t;
    if (o.tone) t = o.tone(x, y, has);
    if (t === undefined) {
      t = 3;
      if (!has(x, y - 1) || !has(x - 1, y)) t = 4;
      if (!has(x + 1, y) || !has(x + 2, y) || !has(x, y + 1)) t = 2;
    }
    S.P[j] = part; S.T[j] = t; S.O[j] = id;
  }
  if (o.ink !== false) for (const [x, y, j] of px) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = jOf(x + dx, y + dy);
      if (n >= 0 && S.P[n] && S.O[n] !== id && !inside.has(n)) { S.T[j] = 0; break; }
    }
  }
  return inside;
}
// stamp pixels: rows of characters, '.' = leave alone, digits = shade, 'k' = ink
function stamp(S, x0, y0, rows, part, o = {}) {
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === '.') return;
    const j = jOf(x0 + c, y0 + r); if (j < 0) return;
    if (o.onlyFilled && !S.P[j]) return;
    S.P[j] = ch === 'k' ? (o.inkPart || part) : part; S.T[j] = ch === 'k' ? 0 : +ch;
  }));
}
function shiftRows(S, from, to, dy) { // move rows [from, to] (figure coords) by dy; the rows they leave become empty
  const R = newGrid();
  for (let j = 0; j < N_PX; j++) {
    const y = Math.floor(j / GW) - OY, x = j % GW;
    let sy = y;
    if (y >= from + dy && y <= to + dy) sy = y - dy; else if (y >= from && y < from + dy) continue;
    const s = jOf(x, sy); if (s < 0) continue;
    R.P[j] = S.P[s]; R.T[j] = S.T[s]; R.O[j] = S.O[s];
  }
  return R;
}

function hairHidden(L, cos) {
  const m = cos ? cos.mask : L.mask;
  if (['bag', 'sock', 'pumpkin', 'helmet', 'bucket', 'ski', 'lucha', 'cowl'].includes(m) || (cos && cos.suit === 'onesie')) return true;
  if (['hood', 'ninja'].includes(L.hat)) return true;
  return false;
}

// Change the shade of the pixels along a line (only on the given parts, and never over ink).
function stroke(S, pts, t, parts) {
  if (PAINT_OFF[0] || PAINT_OFF[1]) pts = pts.map(([x, y]) => [x + PAINT_OFF[0], y + PAINT_OFF[1]]);
  for (let i = 0; i + 1 < pts.length; i++) line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], (x, y) => {
    const j = jOf(x, y);
    if (j >= 0 && S.P[j] && (!parts || parts.includes(S.P[j])) && S.T[j] > 0) S.T[j] = t;
  });
}
// Hair texture: strand lines fan out from the crown and split the hair into clumps;
// the side of each clump facing the light gets a highlight.
function hairDetail(S, set, cx, cy, o = {}) {
  if (!set || !set.size) return;
  const has = (x, y) => { const j = jOf(x, y); return j >= 0 && set.has(j); };
  const n = o.n || 9, a0 = o.a0 ?? 0.1, a1 = o.a1 ?? Math.PI - 0.1;
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * (i + 0.5) / n, dx = Math.cos(a), dy = Math.sin(a);
    let len = 0;
    while (len < 40 && has(Math.round(cx + dx * (len + 1)), Math.round(cy + dy * (len + 1)))) len++;
    const s = Math.max(2, Math.round(len * (0.25 + (i % 3) * 0.15)));
    for (let r = s; r < len; r++) {
      const x = Math.round(cx + dx * r), y = Math.round(cy + dy * r), j = jOf(x, y);
      if (j < 0 || !set.has(j) || S.T[j] === 0) continue;
      S.T[j] = Math.min(S.T[j], r >= len - 2 ? 1 : 2);
      const hx = Math.round(x - dy), hy = Math.round(y + dx), h = jOf(hx, hy);
      if (h >= 0 && set.has(h) && S.T[h] === 3 && r < len - 2 && (o.lit ? o.lit(hx, hy) : hx < cx + 4)) S.T[h] = 4;
    }
  }
}
// Shading for big cloth areas: a lit rim on the upper left, a wide shadow band on the right.
const clothTone = (w = 3) => (x, y, has) => {
  if (!has(x - 1, y) || !has(x, y - 1)) return 4;
  for (let i = 1; i <= w; i++) if (!has(x + i, y)) return i === 1 ? 1 : 2;
  if (!has(x, y + 1)) return 2;
  return 3;
};

// ---------- body types (shared by both views) ----------
function bodyType(S, body, back) {
  if (body === 'tiny') S = shiftRows(S, -OY, 53, 6);
  if (body === 'buff' || body === 'round') {
    const grow = body === 'buff' ? 'ABCDFGyT' : 'T';
    const R = { P: S.P.slice(), T: S.T.slice(), O: S.O.slice() };
    for (let j = 0; j < N_PX; j++) {
      if (S.P[j]) continue;
      const x = j % GW, y = Math.floor(j / GW) - OY;
      if (body === 'round' && (y < 26 || y > 44)) continue;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const n = jOf(x + dx, y + dy);
        if (n >= 0 && S.P[n] && grow.includes(S.P[n])) { R.P[j] = S.P[n]; R.T[j] = dx < 0 ? 2 : dy > 0 ? 4 : 3; break; }
      }
    }
    S = R;
  }
  if (body === 'round' && !back) paint(S, [[34, 31], [44, 29], [49, 34], [50, 41], [46, 46], [34, 46]], 'T', { over: 'Tvc_W' });
  if (body === 'skinny') {
    const R = { P: S.P.slice(), T: S.T.slice(), O: S.O.slice() };
    for (let j = 0; j < N_PX; j++) {
      if (!S.P[j] || !'ABDFLMQR'.includes(S.P[j])) continue;
      const x = j % GW, y = Math.floor(j / GW) - OY;
      const l = jOf(x - 1, y), r = jOf(x + 1, y);
      if (l >= 0 && !S.P[l] && x % 2 === 0) R.P[j] = '';
      else if (r >= 0 && !S.P[r] && y % 2 === 0) R.P[j] = '';
    }
    S = R;
  }
  return S;
}

// ---------- seen from behind ----------
// The battle view: the hero's back, fists up beside the head, looking toward the enemies at the upper right.
// We see the back of the head (and the right ear and cheek, as the head turns right), the shoulder blades and spine.
const HEADB = [[31, 9], [32, 4], [36, 1], [41, 1], [46, 3], [48, 7], [48, 12], [47, 17], [44, 20], [39, 21], [34, 20], [31, 16]];
const HAIRS_B = {
  messy: [[29, 13], [30, 7], [28, 3], [32, 2], [33, -1], [37, 0], [40, -3], [43, 0], [47, -1], [47, 3], [51, 4], [49, 8], [50, 11], [47, 11], [46, 16], [44, 19], [43, 17], [41, 21], [39, 18], [37, 22], [35, 18], [33, 21], [32, 17], [30, 18]],
  short: [[30, 15], [30, 6], [33, 2], [38, 0], [43, 1], [47, 4], [48, 9], [46, 11], [46, 15], [44, 18], [40, 19], [35, 19], [32, 17]],
  spiky: [[29, 14], [28, 8], [25, 5], [30, 4], [29, -1], [34, 1], [36, -4], [39, 0], [42, -4], [44, 1], [49, -1], [48, 4], [52, 6], [48, 10], [46, 11], [46, 15], [44, 18], [40, 19], [35, 19], [32, 17]],
  mohawk: [[36, 2], [35, -4], [39, -6], [43, -4], [43, 2], [42, 17], [37, 17]],
  afro: [[27, 16], [25, 9], [27, 2], [32, -3], [39, -4], [46, -3], [51, 1], [53, 8], [51, 11], [48, 11], [47, 17], [44, 21], [36, 22], [31, 21]],
  bowl: [[29, 16], [30, 6], [33, 2], [39, 0], [45, 2], [48, 6], [49, 10], [47, 11], [47, 16], [34, 16], [31, 17]],
  quiff: [[30, 15], [30, 6], [33, 2], [37, 1], [41, -2], [47, -2], [50, 1], [48, 5], [48, 9], [46, 11], [46, 15], [44, 18], [40, 19], [35, 19], [32, 17]],
  bob: [[29, 23], [29, 8], [32, 2], [39, 0], [45, 2], [48, 7], [49, 10], [47, 11], [47, 17], [49, 23], [39, 24]],
  long: [[29, 9], [32, 2], [39, 0], [45, 2], [48, 7], [49, 10], [47, 11], [47, 17], [49, 24], [48, 33], [43, 36], [35, 36], [30, 33], [29, 22]],
};
HAIRS_B.ponytail = HAIRS_B.bun = HAIRS_B.short;
const TORSO_BK = [[28, 21], [36, 19], [44, 19], [48, 22], [49, 30], [47, 41], [45, 46], [24, 46], [22, 38], [23, 30], [25, 25]];
const TORSO_B = [[25, 25], [31, 22], [35, 20], [43, 20], [47, 22], [53, 25], [55, 29], [53, 34], [50, 38], [49, 44], [28, 44], [27, 38], [24, 34], [22, 29]];

// punch: the far arm reaches forward
function punchArm(S) {
  const each = f => { for (let j = 0; j < N_PX; j++) if (S.P[j]) f(j, j % GW, Math.floor(j / GW) - OY); };
  const R = newGrid(), k = 6, ax = 47;
  each((j, x, y) => { if (!(FAR_ARM.includes(S.P[j]) && x >= ax)) { R.P[j] = S.P[j]; R.T[j] = S.T[j]; } });
  each((j, x, y) => {
    if (!(FAR_ARM.includes(S.P[j]) && x >= ax)) return;
    const n = jOf(x + k, y - 2); if (n >= 0) { R.P[n] = S.P[j]; R.T[n] = S.T[j]; }
    if (x === ax) for (let i = 1; i < k; i++) { const g = jOf(x + i, y - Math.round(i * 2 / k)); if (g >= 0 && !R.P[g]) { R.P[g] = S.P[j]; R.T[g] = S.T[j]; } }
  });
  return R;
}
function backGrid(L, cos, pose) {
  // The back view keeps the front figure's outline (seen from behind, the same stance shows the same
  // silhouette, mirrored, so this is the same fighter in a mirrored stance) and repaints what is inside it:
  // hair over the whole head, an ear and a sliver of cheek, the nape, the back of the shirt, the belt.
  let S = baseGrid();
  if (pose === 'punch' || pose === 'cast') S = punchArm(S);
  const m = cos ? cos.mask : (L.mask || 'none'), top = L.top || 'tee';
  const scarf = cos && cos.extra === 'scarf';
  const vest = cos ? cos.suit === 'tactical' || cos.suit === 'armor' : top === 'jacket';
  const hid = hairHidden(L, cos), style = hid ? 'none' : (L.hair || 'messy');
  const at = (x, y) => { const j = jOf(x, y); return j < 0 ? '' : S.P[j]; };
  const set = (x, y, p, t) => { const j = jOf(x, y); if (j >= 0) { S.P[j] = p; if (t !== undefined) S.T[j] = t; } };
  const figAt = (x, y) => (y >= 0 && y < FIG.h && x >= 0 && x < FIG.w) ? FIG.part[y][x] : '.';
  const figT = (x, y) => +FIG.tone[y][x];
  const cloth = vest ? 'v' : 'T';
  // 1. sort every pixel into head, neck, back, or leave it (arms, legs)
  const headPx = [], neck = [], back = [];
  for (let j = 0; j < N_PX; j++) {
    const p = S.P[j]; if (!p) continue;
    const x = j % GW, y = Math.floor(j / GW) - OY;
    if (p === 'u') { S.P[j] = 'W'; S.T[j] = 2; continue; }
    if ('hHeif'.includes(p) && y <= 19) headPx.push(j);
    else if ('hHeifN'.includes(p) || ((p === 'c' || p === 'T' || p === 'v') && y <= 22 && x >= 31 && x <= 42)) { if (y <= 22) neck.push(j); else back.push(j); }
    else if ('Tvc'.includes(p) || ('ABC'.includes(p) && inPoly(TORSO_BK, x + 0.5, y + 0.5))) back.push(j);
  }
  if (!scarf) for (let j = 0; j < N_PX; j++) if (S.P[j] === 'z') { S.P[j] = ''; S.T[j] = 0; }
  // 2. the back of the shirt: one piece of cloth, lit from the upper left, with shoulder blades and a spine
  const inBack = new Set(back);
  const hasB = (x, y) => { const j = jOf(x, y); return j >= 0 && inBack.has(j); };
  const tone3 = clothTone(3);
  for (const j of back) { const x = j % GW, y = Math.floor(j / GW) - OY; S.P[j] = cloth; S.T[j] = tone3(x, y, hasB); }
  for (const j of back) {   // an ink line where the back covers the far arm
    const x = j % GW, y = Math.floor(j / GW) - OY;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => 'ABC'.includes(at(x + dx, y + dy)) && at(x + dx, y + dy))) S.T[j] = 0;
  }
  stroke(S, [[36, 25], [36, 31], [37, 37], [37, 44]], 2, cloth); stroke(S, [[35, 28], [35, 33]], 4, cloth);
  stroke(S, [[27, 26], [29, 30], [30, 35]], 2, cloth); stroke(S, [[28, 25], [29, 27]], 4, cloth);
  stroke(S, [[45, 25], [43, 29], [42, 34]], 2, cloth);
  stroke(S, [[26, 40], [29, 44]], 2, cloth); stroke(S, [[45, 39], [42, 44]], 2, cloth);
  if (vest && !cos) stroke(S, [[37, 23], [37, 44]], 1, 'v');
  if (!cos && top === 'tank') for (const j of back) { const x = j % GW, y = Math.floor(j / GW) - OY; if (y < 27 && (x < 31 || x > 42)) S.P[j] = 'N'; }
  // belt from behind: loops instead of a buckle
  for (const x of [29, 40]) stroke(S, [[x, 42], [x, 45]], 1, 'W');
  // the fists show their backs: no finger creases, just a lit top and one knuckle ridge
  for (const part of ['C', 'G']) {
    const fs = new Set(); for (let j = 0; j < N_PX; j++) if (S.P[j] === part) fs.add(j);
    const hasF = (x, y) => { const j = jOf(x, y); return j >= 0 && fs.has(j); };
    for (const j of fs) {
      const x = j % GW, y = Math.floor(j / GW) - OY;
      S.T[j] = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const p = at(x + dx, y + dy); return p && p !== part && !fs.has(jOf(x + dx, y + dy)) && p !== 'y'; }) ? 0
        : !hasF(x, y - 1) || !hasF(x - 1, y) ? 4 : !hasF(x + 1, y) || !hasF(x, y + 1) ? 2 : 3;
    }
  }
  // 3. the nape of the neck, in the shadow of the hair, and the collar
  for (const j of neck) { const x = j % GW, y = Math.floor(j / GW) - OY; if (y >= 21 && (x < 33 || x > 40) && !(top === 'tank' && !cos)) { S.P[j] = cloth; S.T[j] = y === 21 ? 4 : 3; } else { S.P[j] = 'N'; S.T[j] = y <= 20 || x >= 39 ? 2 : 3; } }
  for (const j of neck) { const x = j % GW, y = Math.floor(j / GW) - OY; if (at(x, y + 1) === cloth) { const n = jOf(x, y + 1); S.T[n] = 4; } }
  // 4. the head: the reference's own hair clumps carried down over the back of the head
  if (style === 'messy') {
    // the reference's tufts keep the outline; inside, one mass of hair lit from the upper left, with strands
    const hs = new Set(headPx), hasH = (x, y) => { const j = jOf(x, y); return j >= 0 && hs.has(j); };
    for (const j of headPx) {
      const x = j % GW, y = Math.floor(j / GW) - OY;
      S.P[j] = 'h';
      S.T[j] = (!hasH(x - 1, y) || !hasH(x, y - 1)) && x < 41 && y < 12 ? 4 : !hasH(x + 1, y) || !hasH(x, y + 1) ? 1 : y >= 16 || x >= 44 ? 2 : 3;
    }
    hairDetail(S, hs, 37, 2, { n: 13, a0: 0.25, a1: Math.PI - 0.25, lit: (x, y) => x < 40 && y < 13 });
    // the hair ends in points over the nape
    for (const [x, y] of [[32, 19], [34, 20], [37, 20], [40, 20]]) set(x, y, 'h', 1);
  } else {
    // other styles start from the bare skull
    for (const j of headPx) { S.P[j] = ''; S.T[j] = 0; }
    paint(S, SKULL, 'H', { over: '_N', ink: false, tone: (x, y) => y < 6 || x < 32 ? 4 : x > 43 ? 2 : 3 });
  }
  // 5. the right ear and the edge of the cheek: the head is turned toward the enemy
  const earCheek = () => {
    const edge = y => { for (let x = 52; x > 30; x--) if ('hH'.includes(at(x, y)) && at(x, y)) return x; return -1; };
    const r = edge(13);
    if (r < 0) return;
    // the ear sits just inside the right edge, with hair in shadow in front of it
    stamp(S, r - 3, 11, ['.43', '432', '432', '32.', '2..'], 'H');
    for (let y = 11; y <= 15; y++) { const j = jOf(r - 4 + (y > 13 ? 1 : 0), y); if (j >= 0 && S.P[j] === 'h') S.T[j] = 1; }
    // and the jaw shows below it
    for (let y = 16; y <= 19; y++) { const e = edge(y); if (e > 0) for (let x = e - (y >= 18 ? 2 : 1); x <= e; x++) set(x, y, 'H', x === e ? 2 : 3); }
  };
  if (!hid) earCheek();
  // 6. a cape hangs over the back, behind the near arm
  if (cos && cos.cape !== 'none') {
    const long = cos.cape !== 'short';
    let p = long ? [[27, 21], [46, 20], [50, 40], [54, 70], [48, 73], [42, 71], [36, 74], [30, 71], [24, 74], [17, 70], [22, 40]] : [[27, 21], [46, 20], [49, 33], [43, 38], [35, 36], [27, 38], [22, 33]];
    if (cos.cape === 'tattered') p = p.map(([x, y], i) => [x, y > 40 ? y - (i % 2) * 6 : y]);
    paint(S, p, 'cape', { over: 'TvWLQMROSABz_', tone: clothTone(3) });
    const bot = long ? 70 : 34;
    for (const [x0, x1] of [[30, 26], [37, 36], [43, 46]]) stroke(S, [[x0, 26], [x1, bot]], 2, 'cape');
    for (const [x0, x1] of [[32, 29], [39, 40]]) stroke(S, [[x0, 29], [x1, bot - 4]], 4, 'cape');
  }
  if (!cos && top === 'hoodie') { paint(S, [[29, 21], [45, 20], [46, 27], [41, 31], [32, 31], [28, 26]], 'hood', { over: 'TNv' }); stroke(S, [[32, 22], [42, 22]], 1, 'hood'); stroke(S, [[33, 27], [40, 27]], 2, 'hood'); }
  if (scarf) {
    for (const j of neck) { const y = Math.floor(j / GW) - OY; if (y >= 19) S.P[j] = 'c'; }
    paint(S, [[30, 20], [45, 19], [46, 25], [29, 25]], 'c', { over: 'NTvc_' });
    stroke(S, [[32, 22], [44, 22]], 2, 'c');
  }
  // hair styles, hats and masks are drawn for a head slightly higher and to the right: shift them onto this one
  PAINT_OFF = [-1, 2];
  // hair
  const crown = [39, 4];
  if (style === 'mohawk' || style === 'bald' || style === 'none') stroke(S, [[33, 5], [36, 3]], 4, 'H');
  if (HAIRS_B[style] && style !== 'messy') {
    const hs = paint(S, HAIRS_B[style], 'h2', { over: 'HNcz_TvhoodCGAD', tone: clothTone(2), });
    hairDetail(S, hs, crown[0], crown[1], { n: style === 'mohawk' ? 4 : 11, a0: style === 'mohawk' ? 1.2 : 0.15, a1: style === 'mohawk' ? 1.9 : Math.PI - 0.15 });
  }
  if (style === 'ponytail') { const t = paint(S, [[36, 8], [41, 8], [42, 16], [41, 29], [38, 34], [36, 28], [35, 16]], 'h2', { tone: clothTone(2) }); paint(S, [[36, 15], [41, 15], [41, 17], [36, 17]], 'hat'); hairDetail(S, t, 38, 9, { n: 3, a0: 1.4, a1: 1.75 }); }
  if (style === 'bun') { const t = paint(S, [[35, -3], [39, -5], [43, -3], [43, 1], [36, 2]], 'h2'); hairDetail(S, t, 39, -4, { n: 4 }); }
  if (style !== 'messy' && !hid && !['afro', 'bob', 'long'].includes(style)) { PAINT_OFF = [0, 0]; earCheek(); PAINT_OFF = [-1, 2]; }
  // hats
  const h = L.hat, HB = (p, part = 'hat', o) => paint(S, p, part, o);
  if (h === 'cap') { HB([[30, 10], [31, 3], [35, 0], [42, 0], [47, 3], [48, 10]]); HB([[47, 7], [53, 7], [53, 10], [47, 10]], 'brim'); stroke(S, [[36, 9], [41, 9]], 1, 'hat'); stroke(S, [[39, 0], [39, 8]], 2, 'hat'); }
  if (h === 'beanie') { HB([[30, 11], [30, 4], [34, 0], [43, -1], [47, 3], [48, 11]]); for (let x = 31; x < 48; x += 2) stroke(S, [[x, 9], [x, 11]], 2, 'hat'); }
  if (h === 'fedora') { HB([[32, 5], [33, -4], [45, -4], [46, 5]]); HB([[25, 6], [53, 5], [52, 9], [26, 9]], 'brim'); stroke(S, [[33, 3], [45, 3]], 1, 'hat'); }
  if (h === 'hard') { HB([[30, 8], [31, 2], [38, -2], [45, 1], [47, 8]]); HB([[27, 8], [52, 7], [52, 10], [27, 11]], 'brim'); stroke(S, [[38, -1], [38, 7]], 4, 'hat'); }
  if (h === 'top') { HB([[33, 4], [33, -7], [45, -7], [45, 4]]); HB([[27, 4], [51, 3], [51, 7], [27, 7]], 'brim'); stroke(S, [[34, 1], [44, 1]], 1, 'hat'); }
  if (h === 'hood' || h === 'ninja') { HB([[29, 23], [28, 8], [32, 1], [39, -1], [46, 1], [50, 7], [50, 18], [46, 24]]); stroke(S, [[39, 0], [38, 22]], 2, 'hat'); }
  if (h === 'ninja') { HB([[37, 13], [41, 13], [44, 25], [41, 26], [39, 17], [36, 26], [33, 25]]); }
  // masks
  const head = 'HhNh2hat';
  const HEADM = HEADB.map(([x, y]) => [x + (x < 39 ? -1 : 1), y + (y < 10 ? -1 : 1)]);
  if (m === 'ski' || m === 'lucha' || m === 'cowl' || (cos && cos.suit === 'onesie')) {
    const part = cos ? (cos.suit === 'onesie' && m !== 'cowl' ? 'c1' : 'mask') : 'ski';
    paint(S, HEADM, part, { over: head + '_' });
    paint(S, [[46, 9], [49, 9], [50, 12], [49, 15], [47, 16], [46, 14]], part, { tone: (x) => x === 46 ? 2 : 3 });
    if (m === 'lucha') for (let y = 4; y <= 17; y += 3) { stroke(S, [[37, y], [41, y + 2]], 0, 'mask'); stroke(S, [[41, y], [37, y + 2]], 0, 'mask'); }
    if (m === 'cowl' || (cos && cos.suit === 'onesie')) { paint(S, [[32, 5], [31, -4], [36, 3]], part); paint(S, [[42, 3], [46, -4], [47, 5]], part); }
    if (m === 'ski') stroke(S, [[31, 18], [47, 18]], 2, part);
  }
  if (m === 'domino') { paint(S, [[30, 11], [48, 10], [48, 12], [30, 13]], 'mask', { over: head }); paint(S, [[30, 11], [26, 14], [27, 16], [31, 13]], 'mask'); }
  if (m === 'bandana') { paint(S, [[30, 16], [48, 15], [48, 18], [30, 19]], 'mask', { over: head }); paint(S, [[33, 18], [37, 18], [36, 26], [32, 25]], 'mask'); }
  if (m === 'shades') stroke(S, [[47, 11], [49, 11]], 1, 'H');
  if (m === 'bag') { paint(S, [[29, 1], [49, 1], [49, 24], [29, 24]], 'bag', { over: head + '_' }); stroke(S, [[33, 1], [32, 23]], 2, 'bag'); stroke(S, [[45, 1], [46, 23]], 2, 'bag'); stroke(S, [[29, 20], [49, 20]], 2, 'bag'); }
  if (m === 'bucket') { paint(S, [[28, 16], [29, 0], [48, 0], [49, 16]], 'bucket', { over: head + '_' }); stroke(S, [[29, 4], [48, 4]], 2, 'bucket'); stroke(S, [[28, 14], [49, 14]], 4, 'bucket'); }
  if (m === 'pumpkin') { paint(S, [[27, 14], [28, 6], [32, 1], [44, 1], [49, 6], [50, 14], [47, 22], [30, 22]], 'pumpkin', { over: head + '_' }); for (const x of [33, 38, 44]) stroke(S, [[x, 2], [x + (x - 38) * 0.2, 21]], 2, 'pumpkin'); paint(S, [[37, 2], [40, 2], [40, -3], [37, -3]], 'stem'); }
  if (m === 'helmet') { paint(S, [[30, 22], [29, 9], [32, 3], [39, 1], [46, 3], [49, 8], [49, 20], [45, 22]], 'helmet', { over: head + '_' }); stroke(S, [[38, 2], [38, 21]], 4, 'helmet'); stroke(S, [[40, 2], [40, 21]], 2, 'helmet'); }
  if (m === 'sock') { paint(S, HEADM, 'sock', { over: head + '_' }); paint(S, [[33, 4], [27, -2], [24, 1], [31, 6]], 'sock'); for (let j = 0; j < N_PX; j++) { const y = Math.floor(j / GW) - OY; if (S.P[j] === 'sock' && (y === 8 || y === 9)) S.P[j] = 'sockS'; } }
  if (m === 'undies') paint(S, [[29, 11], [30, 4], [34, 1], [42, 1], [47, 4], [48, 11], [44, 9], [40, 8], [34, 9]], 'undies', { over: head });
  // costume extras
  PAINT_OFF = [0, 0];
  if (cos && (cos.extra === 'pads' || cos.extra === 'spikes')) {
    for (const p of [[[25, 25], [27, 20], [33, 20], [34, 24], [29, 27]], [[42, 24], [44, 19], [50, 20], [52, 24], [47, 26]]]) {
      paint(S, p, 'pad', { over: 'TvcADN_cape' });
      if (cos.extra === 'spikes') { const cx = Math.round(p[2][0] - 2); paint(S, [[cx - 2, p[2][1] + 1], [cx, p[2][1] - 6], [cx + 2, p[2][1] + 1]], 'spike', { behind: true }); }
    }
  }
  PAINT_OFF = [-1, 2];
  if (cos && cos.extra === 'antenna') for (const x of [35, 42]) { paint(S, [[x, 4], [x + 1, -3], [x + 2, -3], [x + 1, 4]], 'steel'); paint(S, [[x, -6], [x + 3, -6], [x + 3, -3], [x, -3]], 'c2'); }
  if (cos && cos.extra === 'goggles') paint(S, [[30, 8], [48, 7], [48, 10], [30, 11]], 'goggle', { over: head + 'h2hat' });
  PAINT_OFF = [0, 0];
  if (L.held) {
    const punch = pose === 'punch' || pose === 'cast', gx = punch ? 61 : 55, gy = punch ? 20 : 22;
    if (L.held === 'bat') paint(S, [[gx - 1, gy + 2], [gx + 2, gy - 15], [gx + 6, gy - 14], [gx + 3, gy + 3]], 'wood', { over: '_' });
    if (L.held === 'pipe') paint(S, [[gx, gy + 2], [gx + 2, gy - 13], [gx + 4, gy - 13], [gx + 2, gy + 2]], 'steel', { over: '_' });
    if (L.held === 'knife') paint(S, [[gx + 1, gy + 1], [gx + 5, gy - 6], [gx + 6, gy - 5], [gx + 3, gy + 2]], 'steel', { over: '_' });
  }
  PAINT_OFF = [0, 0];
  return { S, scarf, vest };
}

// Build the part grid for a look: base figure, pose, clothing layers, hair, body type, then shapes on top.
function figureGrid(L, view, pose) {
  const cos = L.outfit === 'costume' && L.cos ? L.cos : null, back = view === 'qb';
  const m = cos ? cos.mask : (L.mask || 'none'), top = L.top || 'tee', bot = L.bottom || 'jeans';
  if (back) { const r = backGrid(L, cos, pose); return { S: bodyType(r.S, L.body || 'average', true), cos, back, scarf: r.scarf, vest: r.vest }; }
  let S = baseGrid();
  const each = f => { for (let j = 0; j < N_PX; j++) if (S.P[j]) f(j, j % GW, Math.floor(j / GW) - OY); };
  if (pose === 'punch' || pose === 'cast') S = punchArm(S);
  // scarf and vest are layers of the base figure; without them their pixels turn into the shirt
  const scarf = cos && cos.extra === 'scarf';
  const vest = cos ? cos.suit === 'tactical' || cos.suit === 'armor' : top === 'jacket';
  each((j) => {
    const p = S.P[j], t = S.T[j];
    if (p === 'z' && !scarf) { S.P[j] = ''; S.T[j] = 0; }
    else if (p === 'c' && !scarf) { S.P[j] = 'T'; S.T[j] = t >= 3 ? t : 2; }
    else if (p === 'v' && !vest) { S.P[j] = 'T'; S.T[j] = t >= 3 ? 3 : 2; }
  });
  // hair: the base figure wears the messy style; any other style starts from a bare scalp
  const hid = hairHidden(L, cos), style = hid ? 'none' : (L.hair || 'messy');
  if (style !== 'messy' || back) {
    each((j, x, y) => {
      if (S.P[j] !== 'h') return;
      if (inPoly(SKULL, x + 0.5, y + 0.5)) { S.P[j] = 'H'; S.T[j] = x < 33 || y < 7 ? 4 : x > 44 ? 2 : 3; }
      else if (!(back && style === 'messy')) { S.P[j] = ''; S.T[j] = 0; }
    });
  }
  if (back) {
    // seen from behind: the face turns away, the back of the head shows hair (or scalp)
    const bald = style === 'bald' || style === 'none' || style === 'mohawk';
    paint(S, HEADP, bald ? 'H' : 'h', { over: 'hHeifN', ink: false, skip: (x, y) => (x <= 32 && y >= 14 && y <= 18) || y > 21 });
    // the back of the shirt: plain cloth, no collar or buckle
    paint(S, [[21, 17], [49, 17], [49, 42], [21, 42]], vest ? 'v' : 'T', { over: 'Tcvu' });
    for (let j = 0; j < N_PX; j++) if (S.P[j] === 'u') S.P[j] = 'W';
  }
  S = bodyType(S, L.body || 'average', false);
  // shapes behind the body
  if (cos && cos.cape !== 'none' && !back) {
    const long = cos.cape !== 'short';
    let p = long ? [[25, 22], [33, 21], [30, 34], [24, 52], [17, 70], [6, 73], [4, 64], [11, 44], [17, 30]] : [[25, 22], [33, 21], [28, 35], [19, 45], [12, 43], [16, 30]];
    if (cos.cape === 'tattered') p = p.map(([x, y], i) => [x, y > 40 ? y - (i % 2) * 5 : y]);
    paint(S, p, 'cape', { behind: true, tone: clothTone(2) });
    if (long) { stroke(S, [[22, 30], [14, 66]], 2, 'cape'); stroke(S, [[26, 32], [20, 62]], 4, 'cape'); stroke(S, [[18, 40], [9, 68]], 2, 'cape'); }
    else stroke(S, [[22, 30], [17, 40]], 2, 'cape');
  }
  if (!hid && HAIR_BACK[style] && !back) hairDetail(S, paint(S, HAIR_BACK[style], 'h2', { behind: true, tone: clothTone(2) }), 30, 8, { n: 4, a0: 1.6, a1: 2.3 });
  if (!cos && top === 'hoodie') paint(S, back ? [[30, 18], [44, 18], [45, 25], [31, 27]] : [[26, 22], [29, 15], [33, 17], [34, 24], [29, 27]], 'hood', back ? { over: 'TNhHc' } : { behind: true });
  // shapes on the body
  if (!cos && bot === 'skirt') paint(S, [[26, 45], [47, 45], [53, 59], [21, 59]], 'skirt', { over: 'LQMRWuz_' });
  if (cos && cos.cape !== 'none' && back) {
    const long = cos.cape !== 'short';
    let p = long ? [[25, 21], [45, 21], [50, 40], [54, 68], [44, 72], [36, 69], [26, 72], [16, 68], [20, 40]] : [[25, 21], [45, 21], [48, 34], [36, 38], [22, 34]];
    if (cos.cape === 'tattered') p = p.map(([x, y], i) => [x, y > 40 ? y - (i % 2) * 5 : y]);
    paint(S, p, 'cape', { over: 'TvcWuLQMRhHN_z' });
  }
  if (!hid && HAIRS[style] && style !== 'messy') {
    const hs = paint(S, HAIRS[style], 'h2', { over: 'hHN_', tone: clothTone(2), skip: (x, y) => y >= 14 && x >= 35 && x <= 44 && y <= 21 });
    hairDetail(S, hs, 33, 2, { n: style === 'mohawk' ? 4 : 10, a0: style === 'mohawk' ? -1.2 : -0.35, a1: style === 'mohawk' ? 0.6 : 2.3 });
  }
  if (!hid && style === 'bun' && back) paint(S, HAIR_BACK.bun, 'h2', { strands: true });
  // hats
  const h = L.hat, H2 = (p, part = 'hat', o) => paint(S, p, part, o);
  if (h === 'cap') { H2([[29, 10], [29, 4], [33, 1], [42, 0], [47, 4], [48, 9]]); H2([[45, 7], [56, 7], [55, 10], [45, 10]], 'brim'); stroke(S, [[38, 0], [40, 8]], 2, 'hat'); stroke(S, [[33, 3], [35, 2]], 4, 'hat'); }
  if (h === 'beanie') { H2([[29, 11], [29, 4], [33, 0], [42, -1], [47, 3], [48, 11]]); for (let x = 30; x < 48; x += 2) stroke(S, [[x, 9], [x, 11]], 2, 'hat'); }
  if (h === 'fedora') { H2([[32, 5], [33, -4], [45, -4], [46, 5]]); H2([[25, 5], [53, 4], [52, 8], [26, 8]], 'brim'); stroke(S, [[33, 3], [45, 3]], 1, 'hat'); stroke(S, [[39, -4], [39, 0]], 2, 'hat'); }
  if (h === 'hard') { H2([[30, 8], [31, 2], [38, -2], [45, 1], [47, 8]]); H2([[27, 8], [52, 7], [52, 10], [27, 11]], 'brim'); }
  if (h === 'top') { H2([[33, 4], [33, -7], [45, -7], [45, 4]]); H2([[27, 4], [51, 3], [51, 7], [27, 7]], 'brim'); stroke(S, [[34, 1], [44, 1]], 1, 'hat'); stroke(S, [[35, -6], [35, 0]], 4, 'hat'); }
  if (h === 'hood' || h === 'ninja') H2(back ? HEADP.map(([x, y]) => [x + (x < 38 ? -1 : 1), y - 1]) : [[28, 23], [28, 8], [32, 2], [39, 0], [46, 3], [48, 9], [47, 13], [44, 12], [36, 12], [34, 15], [34, 23]]);
  if (h === 'ninja' && !back) H2([[34, 18], [48, 17], [47, 21], [42, 23], [35, 23]], 'hat', { over: 'HfhNe_' });
  // masks
  const head = 'hHeifN_h2';
  const eyeHole = (x, y) => (y === 16 || y === 17) && ((x >= 37 && x <= 38) || (x >= 41 && x <= 42));
  if (m === 'ski' || m === 'lucha' || m === 'cowl') {
    const p = m === 'cowl' ? [[29, 18], [29, 6], [33, 3], [38, 2], [43, 3], [47, 6], [48, 11], [47, 15], [46, 18]] : HEADP;
    paint(S, p, cos ? 'mask' : 'ski', { over: head + 'hat', ink: false, skip: (x, y) => !back && y >= 15 && y <= 18 && x >= 35 && x <= 43 });
    if (m === 'cowl' || (cos && cos.suit === 'onesie')) { paint(S, [[31, 6], [31, -3], [35, 4]], 'mask'); paint(S, [[38, 3], [42, -3], [43, 5]], 'mask'); }
  }
  if (cos && cos.suit === 'onesie' && m !== 'cowl') {
    paint(S, back ? HEADP : [[29, 20], [29, 6], [33, 3], [38, 2], [43, 3], [47, 6], [48, 11], [36, 12], [34, 15], [34, 20]], 'c1', { over: head, ink: false });
    paint(S, [[31, 6], [31, -3], [35, 4]], 'c1'); paint(S, [[38, 3], [42, -3], [43, 5]], 'c1');
  }
  if (m === 'bag') paint(S, [[29, 1], [48, 1], [48, 24], [29, 24]], 'bag', { over: head + 'hat_' });
  if (m === 'bucket') paint(S, [[28, 16], [29, 0], [48, 0], [49, 16]], 'bucket', { over: head + 'hat_' });
  if (m === 'pumpkin') { paint(S, [[27, 14], [28, 6], [32, 1], [44, 1], [49, 6], [50, 14], [47, 22], [30, 22]], 'pumpkin', { over: head + 'hat_' }); paint(S, [[37, 2], [40, 2], [40, -3], [37, -3]], 'stem'); }
  if (m === 'helmet') paint(S, [[30, 22], [29, 9], [32, 3], [39, 1], [46, 3], [49, 8], [49, 20], [45, 22]], 'helmet', { over: head + 'hat_' });
  if (m === 'sock') { paint(S, HEADP, 'sock', { over: head + 'hat_' }); paint(S, [[33, 4], [27, -2], [24, 1], [31, 6]], 'sock'); }
  if (m === 'undies') paint(S, [[29, 11], [30, 4], [34, 1], [42, 1], [47, 4], [48, 11], [44, 9], [40, 8], [34, 9]], 'undies', { over: head });
  if (!back) {
    if (m === 'domino') paint(S, [[34, 15], [45, 15], [45, 19], [34, 19]], 'mask', { over: head, skip: eyeHole, ink: false });
    if (m === 'bandana') paint(S, [[33, 18], [46, 17], [46, 23], [41, 24], [33, 23]], 'mask', { over: head + '_' });
    if (m === 'shades') paint(S, [[35, 16], [45, 16], [45, 18], [35, 18]], 'glass', { over: head, ink: false, tone: (x, y) => (x === 36 || x === 42) && y === 16 ? 4 : 1 });
    if (m === 'groucho') {
      stamp(S, 35, 15, ['kkkk.kkkk', 'k..k.k..k', 'kkkk.kkkk'], 'f', { onlyFilled: true });
      paint(S, [[43, 17], [47, 18], [47, 20], [43, 20]], 'nose');
      paint(S, [[38, 20], [45, 20], [45, 22], [38, 22]], 'h2', { over: head });
    }
  }
  // costume extras
  if (cos && (cos.extra === 'pads' || cos.extra === 'spikes')) {
    const pads = back ? [[[20, 22], [24, 18], [31, 19], [31, 25], [24, 27]], [[40, 22], [45, 18], [51, 20], [52, 26], [44, 26]]] : [[[41, 23], [45, 19], [51, 20], [52, 25], [46, 27]]];
    for (const p of pads) {
      paint(S, p, 'pad', { over: 'TvcDAN_' });
      if (cos.extra === 'spikes') { const cx = Math.round(p[1][0] + 1); paint(S, [[cx - 2, p[1][1] + 1], [cx, p[1][1] - 6], [cx + 2, p[1][1] + 1]], 'spike', { behind: true }); }
    }
  }
  if (cos && cos.extra === 'antenna') for (const x of [35, 42]) { paint(S, [[x, 4], [x + 1, -3], [x + 2, -3], [x + 1, 4]], 'steel'); paint(S, [[x, -6], [x + 3, -6], [x + 3, -3], [x, -3]], 'c2'); }
  if (cos && cos.extra === 'goggles') paint(S, [[29, 8], [48, 8], [48, 11], [29, 11]], 'goggle', { over: head + 'h2hat', tone: (x) => (!back && ((x >= 37 && x <= 40) || (x >= 43 && x <= 46))) ? 4 : 1 });
  // held things
  if (L.held && !back) {
    const gx = pose === 'punch' || pose === 'cast' ? 61 : 55, gy = pose === 'punch' || pose === 'cast' ? 22 : 24;
    if (L.held === 'bat') paint(S, [[gx - 2, gy + 3], [gx + 3, gy - 16], [gx + 7, gy - 15], [gx + 2, gy + 4]], 'wood', { over: '_' });
    if (L.held === 'pipe') paint(S, [[gx, gy + 4], [gx + 2, gy - 14], [gx + 4, gy - 14], [gx + 2, gy + 4]], 'steel', { over: '_' });
    if (L.held === 'knife') paint(S, [[gx + 2, gy + 1], [gx + 7, gy - 6], [gx + 8, gy - 5], [gx + 4, gy + 2]], 'steel', { over: '_' });
  }
  // face details
  if (!back) {
    const face = (x, y) => { const j = jOf(x, y); return j >= 0 && (S.P[j] === 'H' || S.P[j] === 'f' || S.P[j] === 'e' || S.P[j] === 'i'); };
    const put = (x, y, p, t) => { if (face(x, y)) { const j = jOf(x, y); S.P[j] = p; S.T[j] = t; } };
    if (L.fig === 'fem') { put(36, 16, 'f', 0); put(40, 15, 'f', 0); put(43, 16, 'f', 0); }
    if (L.beard) for (let y = 18; y <= 22; y++) for (let x = 33; x <= 44; x++) if (y >= 19 || x < 36) put(x, y, 'h2', y >= 21 ? 2 : 3);
    if (L.stache) for (const x of [39, 40, 41, 42]) put(x, 20, 'h2', 1);
    if (L.scar) { put(38, 14, 'H', 1); put(39, 15, 'H', 1); put(39, 18, 'H', 1); put(40, 19, 'H', 1); }
    if (m === 'bag') { put(37, 12, 'f', 0); for (const [x, y] of [[37, 12], [38, 12], [43, 12], [37, 19], [38, 19], [39, 19], [40, 19], [41, 19]]) { const j = jOf(x, y); if (j >= 0 && S.P[j] === 'bag') S.T[j] = y === 19 ? 1 : 0; } }
    const onMask = (x, y, part, t) => { const j = jOf(x, y); if (j >= 0 && S.P[j] === part) S.T[j] = t; };
    if (m === 'sock') { for (const x of [31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46]) { const j = jOf(x, 8); if (j >= 0 && S.P[j] === 'sock') S.P[j] = 'sockS'; } onMask(38, 15, 'sock', 0); onMask(43, 15, 'sock', 0); }
    if (m === 'pumpkin') for (const [x, y] of [[36, 11], [35, 12], [36, 12], [37, 12], [43, 11], [42, 12], [43, 12], [44, 12], [34, 17], [35, 18], [36, 17], [37, 18], [38, 17], [39, 18], [40, 17], [41, 18], [42, 17], [43, 18], [44, 17]]) { const j = jOf(x, y); if (j >= 0 && S.P[j] === 'pumpkin') { S.P[j] = 'glow'; S.T[j] = 4; } }
    if (m === 'helmet') for (let y = 13; y <= 17; y++) for (let x = 38; x <= 48; x++) { const j = jOf(x, y); if (j >= 0 && S.P[j] === 'helmet') { S.P[j] = 'visor'; S.T[j] = y === 13 ? 4 : x > 46 ? 1 : 2; } }
    if (m === 'lucha') for (let x = 33; x <= 46; x++) for (const y of [14, 19]) { const j = jOf(x, y); if (j >= 0 && S.P[j] === 'mask') S.P[j] = 'c2'; }
  }
  return { S, cos, back, scarf, vest };
}

// Which colour (palette key) each part wears.
function dressRule(L, cos, F) {
  const top = L.top || 'tee', bot = L.bottom || 'jeans';
  if (!cos) return (p, x, y) => {
    switch (p) {
      case 'H': case 'N': case 'C': case 'G': return 'skin';
      case 'e': return 'white';
      case 'i': return 'iris';
      case 'h': case 'h2': return 'hair';
      case 'T': return top === 'jacket' ? 'under' : top === 'tank' && y < 25 && x > 30 && x < 44 ? 'skin' : 'shirt';
      case 'v': case 'hood': return 'shirt';
      case 'A': case 'D': return top === 'tank' ? 'skin' : 'shirt';
      case 'B': case 'F': return top === 'long' || top === 'hoodie' || top === 'jacket' ? 'shirt' : 'skin';
      case 'y': return top === 'long' || top === 'hoodie' || top === 'jacket' ? 'shirt' : 'belt';
      case 'W': return 'belt';
      case 'u': return 'gold';
      case 'L': case 'Q': return bot === 'jeans' || bot === 'shorts' || y < 52 ? 'pants' : 'skin';
      case 'M': case 'R': return bot === 'jeans' ? 'pants' : 'skin';
      case 'O': case 'S': return 'shoes';
      case 'skirt': return 'pants';
      case 'c': case 'z': return 'scarf';
    }
    return p;
  };
  const suit = cos.suit === 'tactical' ? 'tact' : 'c1';
  const pat = (p, x, y) => {
    if (cos.suit === 'tracksuit' && 'LMQR'.includes(p) && F.edge(x, y, p)) return 'white';
    if (cos.suit === 'armor' && (p === 'T') && y % 5 === 0) return 'c2';
    switch (cos.pat) {
      case 'sides': if ('Tv'.includes(p) && (x < 28 || x > 44)) return 'c2'; if ('LMQR'.includes(p) && F.edge(x, y, p)) return 'c2'; break;
      case 'chevron': if (p === 'T' && Math.abs(y - 23 - Math.abs(x - 37) * 0.6) < 1.3) return 'c2'; break;
      case 'split': if (x < 37) return 'c2'; break;
      case 'bolt': if (p === 'T') { const zz = Math.abs(((y + 40) % 6) - 3); if (Math.abs(x - 34 - zz - (y - 22) * 0.3) < 1) return 'c2'; } break;
    }
    return suit;
  };
  return (p, x, y) => {
    switch (p) {
      case 'H': return 'skin';
      case 'e': return 'white';
      case 'i': return 'iris';
      case 'h': case 'h2': return 'hair';
      case 'N': return cos.suit === 'tank' ? 'skin' : suit;
      case 'v': return cos.suit === 'tactical' ? 'pouch' : cos.suit === 'armor' ? 'c2' : pat('T', x, y);
      case 'c': case 'z': return 'scarf';
      case 'W': return cos.belt === 'none' ? suit : 'cbelt';
      case 'u': return cos.belt === 'champion' ? 'gold' : cos.belt === 'none' ? suit : 'steel';
      case 'C': case 'G': return cos.suit === 'onesie' ? 'c1' : cos.gloves === 'none' ? 'skin' : 'c2';
      case 'y': return cos.gloves === 'none' ? suit : 'c2';
      case 'B': case 'F': if (cos.gloves === 'long' || (cos.gloves === 'short' && (p === 'B' ? y <= 28 : y <= 36))) return 'c2'; break;
      case 'O': case 'S': return cos.suit === 'onesie' ? 'c1' : cos.boots === 'none' ? 'shoes' : 'c2';
      case 'M': case 'R': if (cos.boots === 'tall' && y >= (p === 'M' ? 61 : 62)) return 'c2'; break;
      case 'L': case 'Q': if (cos.briefs && y <= 51) return 'briefs'; break;
    }
    if ('TADBFLMQR'.includes(p)) return pat(p, x, y);
    return p;
  };
}

function renderFigure(L, view, pose) {
  const { S, cos, back } = figureGrid(L, view, pose);
  const pal = palette(L, cos);
  const same = (x, y, p) => { const j = jOf(x, y); return j >= 0 && S.P[j] === p; };
  const F = { edge: (x, y, p) => !same(x + 1, y, p) || !same(x + 2, y, p) };
  const dress = dressRule(L, cos, F);
  const img = new ImageData(GW, GH), d = img.data;
  const set = (j, c) => { d[j * 4] = c[0]; d[j * 4 + 1] = c[1]; d[j * 4 + 2] = c[2]; d[j * 4 + 3] = 255; };
  for (let j = 0; j < N_PX; j++) {
    const p = S.P[j], x = j % GW, y = Math.floor(j / GW) - OY;
    if (!p) {
      for (const n of [x > 0 ? j - 1 : -1, x < GW - 1 ? j + 1 : -1, j - GW, j + GW]) if (n >= 0 && n < N_PX && S.P[n]) { set(j, INK); break; }
      continue;
    }
    const t = S.T[j];
    if (t === 0 || p === 'f') { set(j, INK); continue; }
    const key = dress(p, x, y);
    set(j, ramp(pal[key] || '#ff00ff')[t]);
  }
  // chest emblem
  if (cos && cos.emblem !== 'none' && !back && cos.suit !== 'tactical') {
    const g = EMB[cos.emblem], R = ramp(cos.emblem === 'chili' ? '#ff3a2a' : pal.c2), x0 = 36 - Math.floor(g[0].length / 2), y0 = 29;
    g.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '#') return; const j = jOf(x0 + c, y0 + r); if (j >= 0 && S.P[j] === 'T' && S.T[j] > 0) set(j, R[c === row.length - 1 ? 2 : 3]); }));
  }
  return img;
}

// ---------- non-human figures ----------
// the robot reuses an older, simpler body
const ROBOT = {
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
};

function rasterize(parts, pal, face) {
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
  return img;
}

function renderCreature(L, ph) {
  const k = L.kind, parts = [], add = (kk, p, dd, mat, a) => parts.push({ k: kk, p, d: dd, g: kk, mat, a });
  const face = [], put = (x, y, c, t = 3) => face.push([x, y, c, t]);
  const bob = Math.round(Math.sin(ph || 0) * 1.5);
  const pal = { c1: L.c1 || '#b8bcc8', c2: L.c2 || '#f5c400', dark: '#3a3e4a', eye: L.eye || '#ff3a3a', white: '#f6f0e4', mouth: '#2a3a10', hole: '#1a1030', heart: '#ff6f8a' };
  if (k === 'robot') {
    const P = ROBOT;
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
  } else {
    const s = Math.round(Math.sin(ph || 0) * 1.5);
    add('body', [[4, 62], [5, 52 + s], [10, 44 + s], [18, 39 + s], [28, 38 + s], [38, 42 + s], [44, 50 + s], [46, 62]], 5, () => 'c1');
    add('st1', [[14, 40 + s], [13, 30 + s], [19, 30 + s], [19, 40 + s]], 4.8, () => 'c1'); add('st2', [[28, 39 + s], [29, 31 + s], [34, 31 + s], [34, 40 + s]], 4.8, () => 'c1');
    add('e1', [[12, 26 + s], [20, 26 + s], [21, 32 + s], [11, 32 + s]], 6, () => 'white'); add('e2', [[27, 27 + s], [35, 27 + s], [36, 32 + s], [27, 32 + s]], 6, () => 'white');
    for (const [x, yy] of [[17, 29], [18, 29], [17, 30], [18, 30], [32, 29], [33, 29], [32, 30], [33, 30]]) put(x, yy + s, 'ink');
    for (let x = 16; x <= 34; x++) for (let yy = 49; yy <= 53; yy++) if ((x - 25) ** 2 / 81 + (yy - 50) ** 2 / 9 <= 1) put(x, yy + s, 'mouth', 1);
    for (const [x, yy] of [[10, 52], [38, 56], [22, 58], [30, 45]]) put(x, yy + s, 'c1', 4);
  }
  // creatures are drawn on the old, smaller grid: scale them up to stand beside the people
  const K = 1.3, tx = x => 36 + (x - 24) * K, ty = y => 85 + (y - 62) * K;
  for (const p of parts) { p.p = p.p.map(([x, y]) => [tx(x), ty(y)]); if (p.a) p.a = [tx(p.a[0]), ty(p.a[1]), tx(p.a[2]), ty(p.a[3])]; }
  const big = [];
  for (const [x, y, c, t] of face) for (let yy = Math.floor(ty(y)); yy < Math.floor(ty(y + 1)); yy++) for (let xx = Math.floor(tx(x)); xx < Math.floor(tx(x + 1)); xx++) big.push([xx, yy, c, t]);
  // fine detail, drawn at full resolution after scaling
  const D = (x, y, c, t) => big.push([Math.round(x), Math.round(y), c, t]);
  const ln = (x0, y0, x1, y1, c, t) => line(Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), (x, y) => D(x, y, c, t));
  const ob = Math.round(bob * K);
  if (k === 'robot') {
    for (const [x, y] of [[25, 31], [51, 31], [25, 45], [51, 45], [31, 11], [48, 11], [31, 23], [48, 23]]) { D(x, y, 'white', 4); D(x + 1, y + 1, 'dark', 1); }
    ln(25, 38, 51, 38, 'dark', 1); ln(38, 30, 38, 37, 'dark', 1); ln(26, 39, 50, 39, 'c1', 4);
    for (const y of [17, 19, 21]) ln(31, y, 34, y, 'dark', 1);
    ln(39, 13, 44, 13, 'white', 4);
    for (const x of [27, 30, 33]) ln(x, 41, x, 44, 'dark', 2);
    ln(24, 48, 52, 48, 'c2', 4); ln(24, 52, 52, 52, 'c2', 2);
  } else if (k === 'ghost') {
    ln(28, 30 + ob, 26, 52 + ob, 'c1', 2); ln(47, 34 + ob, 49, 56 + ob, 'c1', 2); ln(37, 44 + ob, 36, 58 + ob, 'c1', 2);
    ln(26, 20 + ob, 30, 16 + ob, 'white', 4); ln(25, 23 + ob, 26, 21 + ob, 'white', 4);
    D(35, 25 + ob, 'eye', 4); D(46, 25 + ob, 'eye', 4); D(36, 25 + ob, 'white', 4); D(47, 25 + ob, 'white', 4);
    ln(31, 31 + ob, 33, 31 + ob, 'c1', 2); ln(49, 31 + ob, 51, 31 + ob, 'c1', 2);
    for (let yy = -4; yy <= 4; yy++) for (let xx = -3; xx <= 3; xx++) { const d = xx * xx / 9 + yy * yy / 16; if (d <= 1.15) D(42 + xx, 38 + ob + yy, d > 0.6 ? 'ink' : 'hole', 1); }
  } else if (k === 'drone') {
    const y0 = ob;
    ln(22, 46 + y0, 52, 46 + y0, 'dark', 1); ln(26, 42 + y0, 30, 42 + y0, 'white', 4);
    for (const x of [24, 50]) { D(x, 50 + y0, 'eye', 4); }
    for (let a = 0; a < 12; a++) { const r = 5; D(43 + Math.round(Math.cos(a / 12 * 6.283) * r), 47 + y0 + Math.round(Math.sin(a / 12 * 6.283) * r * 0.7), 'dark', 1); }
    D(42, 46 + y0, 'white', 4);
  } else if (k === 'blob') {
    const sy = Math.round(Math.sin(ph || 0) * 1.5 * K);
    for (const [cx, cy] of [[22, 75], [53, 78], [47, 63], [16, 81], [58, 70]]) { D(cx, cy + sy, 'c1', 4); D(cx + 1, cy + sy, 'c1', 4); D(cx, cy + 1 + sy, 'c1', 4); D(cx + 1, cy + 1 + sy, 'c1', 2); }
    ln(20, 66 + sy, 26, 60 + sy, 'white', 4); ln(18, 69 + sy, 18, 68 + sy, 'white', 4);
    for (const x of [30, 34, 39, 43]) { D(x, 68 + sy, 'white', 4); D(x, 69 + sy, 'white', 3); }
    ln(33, 71 + sy, 41, 71 + sy, 'heart', 2);
    for (const [x, y] of [[26, 41], [46, 41]]) { D(x, y + sy, 'white', 4); }
  }
  return rasterize(parts, pal, big);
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
  if (view === 'q') { c.translate(cv.width, 0); c.scale(-1, 1); }
  c.drawImage(base, 0, 0, cv.width, cv.height);
  s = { cv, w: cv.width, h: cv.height, ax: 36 * sc, ay: (85 + OY + 1) * sc };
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
