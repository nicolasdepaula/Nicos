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
const mixHex = (a, b, f) => { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(...A.map((v, i) => v + (B[i] - v) * f)); };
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
  fit: [1, 2, 3],
  body: ['average', 'lean', 'stocky', 'curvy'],
  hair: ['messy', 'short', 'spiky', 'wavy', 'sidepart', 'tied', 'manbun', 'shaven', 'shaggy', 'ponytail', 'bun', 'loose', 'bob', 'braid', 'halfup', 'swept', 'fringe', 'afro', 'mohawk', 'bald'],
  hairC: ['#4a3c44', '#6e4538', '#8c5748', '#b97a4e', '#ecc47e', '#cfa577', '#a84a36', '#e0792f', '#eadfc6', '#b8b2ae', '#f4efe6', '#4f7cc4', '#7f9a4e', '#8f5aa8', '#f093a8'],
  eye: ['#5a3a1a', '#2f7de1', '#2fa24a', '#7d8a93', '#d99a1e', '#d6262e', '#8b3fd9'],
  skin: ['#ffe0c8', '#f6c9a0', '#e0a878', '#c08050', '#8f5a36', '#5e3a22', '#8fd16a', '#8ab4ff'],
  top: ['tee', 'long', 'button', 'hoodie', 'vest', 'jacket', 'flannel', 'shearling', 'crop', 'tank'],
  shirt: ['#e23b3b', '#2f7de1', '#2fa24a', '#f5c400', '#ff8a1e', '#8f4bd6', '#f2ead8', '#3a3a44', '#ff6fb5', '#1fb5a8'],
  bottom: ['jeans', 'cargo', 'shorts', 'skirt', 'longskirt'],
  tie: ['none', 'plaid'],
  pants: ['#2a4d8f', '#33333d', '#6b4a2a', '#4f6b3a', '#7a6e72', '#7a1f3a', '#d8c8a0'],
  shoes: ['#f2f2f2', '#2a2a30', '#d6262e', '#7a4a2a', '#2f7de1'],
  civMask: ['none', 'bag', 'ski', 'sock', 'groucho', 'undies', 'bucket', 'shades', 'pumpkin'],
  cosMask: ['domino', 'cowl', 'helmet', 'bandana', 'lucha', 'none', 'bag', 'ski', 'groucho', 'undies', 'bucket', 'shades', 'pumpkin'],
  suit: ['spandex', 'armor', 'tracksuit', 'onesie', 'tactical'],
  pat: ['none', 'vee', 'chest', 'panels', 'sides', 'chevron', 'split', 'bolt'],
  cape: ['none', 'short', 'long', 'collar', 'tattered', 'coat'],
  belt: ['utility', 'champion', 'none'],
  emblem: ['bolt', 'star', 'skull', 'heart', 'chili', 'eye', 'fist', 'none'],
  gloves: ['short', 'long', 'none'],
  boots: ['tall', 'short', 'none'],
  extra: ['none', 'scarf', 'spikes', 'pads', 'goggles', 'antenna'],
  costumeC: ['#e23b3b', '#2f7de1', '#2fa24a', '#f5c400', '#ff8a1e', '#8f4bd6', '#f2f2f2', '#25252e', '#ff6fb5', '#1fb5a8', '#7a1f3a', '#b8bcc8'],
};
const BODIES = { masc: ['average', 'lean', 'stocky'], fem: ['average', 'lean', 'curvy'] };
const bodyLabel = (L) => L.fig === 'fem' && (L.body === 'lean' || L.body === 'skinny') ? 'Slim' : null;
const LABEL = {
  masc: 'Masculine', fem: 'Feminine', messy: 'Messy', 'hair:short': 'Short', wavy: 'Wavy', sidepart: 'Side part', tied: 'Long (tied)', manbun: 'Man bun', shaven: 'Shaven',
  ponytail: 'Ponytail', bun: 'Bun', loose: 'Loose', bob: 'Short bob', braid: 'Braid', halfup: 'Half-up', swept: 'Swept', fringe: 'Fringe', shaggy: 'Shaggy', 'cape:long': 'Long', 'cape:short': 'Short',
  bag: 'Paper bag', ski: 'Ski mask', sock: 'Sock', groucho: 'Fake nose', undies: 'Undies on head', bucket: 'Bucket',
  shades: 'Shades', pumpkin: 'Pumpkin', domino: 'Domino', cowl: 'Cowl', helmet: 'Helmet', bandana: 'Bandana', lucha: 'Luchador', none: 'None',
  tee: 'T-shirt', long: 'Long sleeves', hoodie: 'Hoodie', jacket: 'Jacket', tank: 'Tank top', jeans: 'Trousers', shorts: 'Shorts', skirt: 'Skirt',
  sides: 'Side stripes', chevron: 'Chevron', split: 'Two-tone', bolt: 'Lightning', spikes: 'Shoulder spikes', pads: 'Shoulder pads', goggles: 'Goggles', antenna: 'Antenna', scarf: 'Scarf',
  tactical: 'Tactical', tall: 'Tall', short: 'Short',
  average: 'Average', lean: 'Lean', stocky: 'Stocky', curvy: 'Curvy', skinny: 'Lean', buff: 'Stocky', round: 'Stocky',
  button: 'Button-up', vest: 'Sleeveless hoodie', flannel: 'Flannel', shearling: 'Shearling jacket', crop: 'Crop top',
  cargo: 'Cargo pants', longskirt: 'Long skirt', plaid: 'Plaid shirt', 'tie:none': 'None',
  vee: 'V stripe', chest: 'Chest block', panels: 'Panels', collar: 'High collar', coat: 'Long coat',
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
    plaid: shadeHex(L.shirt || '#e23b3b', -0.38), tie: L.tieC || '#a8343a', tieD: shadeHex(L.tieC || '#a8343a', -0.4), fleece: '#efe4cc',
    iris: L.eye || '#5a3a1a', brow: shadeHex(L.hairC || '#2a2024', -0.05), brass: '#c8a060', sole: '#efe6d6', stub: mixHex(L.skin || '#f6c9a0', L.hairC || '#2a2024', 0.55), pouch: '#7a5a34', under: L.under || '#efe4cc',
    grip: '#3a2a30', cane: '#2a2630', can: L.heldC || '#d8dce4', cap: '#e23b3b',
  };
  if (cos) Object.assign(p, {
    c1: cos.c1, c2: cos.c2, cape: cos.capeC || cos.c2, briefs: cos.briefsC || cos.c2, mask: cos.maskC || '#25252e',
    cbelt: cos.belt === 'champion' ? '#e8b830' : '#6b4a2a', pouch: '#7a5a34', pad: cos.c2, spike: '#d8dce4', goggle: '#7fe3ff', scarf: cos.capeC || cos.c2,
    tact: shadeHex(cos.c1, -0.12), steel: '#b8bccc',
  });
  return p;
}

// ---------- people ----------
// TPL (figdata.js) holds hand-shaded templates traced from the reference sheet:
//  fm, ff  the fighting stance, three-quarter view facing right (masculine, feminine build)
//  bm, bf  the battle view: head and shoulders seen from behind, the head turned toward the enemy
//  pm, pf  portraits
// Part letters:
//  h hair   H face, scalp, ear   e eye white   i iris   f face ink   N neck and chest skin
//  T shirt   v jacket   d hood   A near sleeve   D far sleeve   B near forearm   C near fist   F far forearm   G far fist
//  W belt   u buckle   p pouch   L M rear thigh and shin   Q R front thigh and shin   K ankle   O S shoes   o soles
// Every look is made from them: parts are recoloured by clothing rules, hair is swapped between templates,
// and extra shapes (hair styles, hats, masks, capes) are painted on top with the same shading and ink edges.
// Those shapes are written in the coordinates of an older, smaller figure; XF maps them onto each template.
let GW = 72, GH = 116, OY = 0, N_PX = GW * GH;
function useGrid(w, h, oy = 0) { GW = w; GH = h; OY = oy; N_PX = w * h; }
const jOf = (x, y) => (x < 0 || x >= GW || y + OY < 0 || y + OY >= GH) ? -1 : (y + OY) * GW + x;
// META: where each template sits in its grid (at), how old head and body coordinates map onto it
// (hxf, bxf: [scale x, scale y, offset x, offset y], template coordinates), and a few landmarks.
const META = {
  fm: { legs: { rear: [[22, 57], [15, 71], [12, 87]], front: [[36, 57], [43, 72], [50, 89]], r: [7.0, 4.8, 5.5, 3.2], shorts: 0.85 }, grid: [72, 116], at: [5, 8], hxf: [1.18, 1.15, -12.6, 1.5], bxf: [1.22, 1.22, -15, 0], cx: 31, chestY: 38, knee: 71, eyes: [[36, 18], [42, 18]], mouth: [35, 25], chin: 28, farX: 41,
    face: [[23, 14], [41, 13], [42, 24], [38, 29], [30, 29], [25, 26]], other: 'ff', hairD: [3, 1] },
  ff: { legs: { rear: [[18, 55], [11, 69], [7, 82]], front: [[28, 55], [35, 70], [41, 85]], r: [6.7, 4.2, 4.9, 2.8], shorts: 0.55 }, grid: [72, 116], at: [11, 14], hxf: [1.1, 1.09, -15, 3.2], bxf: [1.0, 1.08, -11, 5.3], cx: 26, chestY: 38, knee: 69, eyes: [[30, 19], [36, 19]], mouth: [30, 26], chin: 28, farX: 33,
    face: [[21, 15], [37, 14], [38, 24], [34, 28], [26, 28], [22, 25]], other: 'fm', hairD: [-3, -1] },
  bm: { grid: [42, 54], at: [6, 9], hxf: [1.235, 1.05, -32.06, -0.15], other: 'bf', hairD: [-1, 1], ear: [[20, 15], [23, 15], [23, 24], [20, 24]], cx: 15 },
  bf: { grid: [42, 54], at: [6, 9], hxf: [1.235, 1.05, -31.06, -1.15], other: 'bm', hairD: [1, -1], ear: [[20, 14], [24, 14], [24, 23], [20, 23]], cx: 16 },
  // portraits: bald base faces traced from the hair sheet; every hair style is laid on them as drawn
  pm: { grid: [44, 40], at: [0, 1], hxf: [1.21, 1.19, -22.1, 2.6], eyes: [[28, 19], [34, 19]], mouth: [27, 27], chin: 30, other: 'pf',
    face: [[18, 15], [36, 15], [36, 24], [31, 30], [22, 30], [18, 26]] },
  pf: { grid: [44, 40], at: [0, 1], hxf: [1.21, 1.19, -22.1, 2.6], eyes: [[27, 19], [34, 19]], mouth: [27, 27], chin: 30, other: 'pm',
    face: [[19, 15], [36, 15], [36, 24], [30, 30], [23, 30], [20, 26]] },
};
let XF = null;   // [sx, sy, bx, by] grid coordinates = old coordinates * scale + offset
const xfP = ([x, y]) => XF ? [XF[2] + XF[0] * x, XF[3] + XF[1] * y] : [x, y];
const xfInv = (x, y) => XF ? [(x - XF[2]) / XF[0], (y - XF[3]) / XF[1]] : [x, y];
const xfOf = (k, which) => { const M = META[k], f = M[which]; return [f[0], f[1], f[2] + M.at[0], f[3] + M.at[1]]; };
const HEAD_PARTS = 'hHeifN';

function newGrid() { return { P: new Array(N_PX).fill(''), T: new Int8Array(N_PX), O: new Int16Array(N_PX) }; }
function tplGrid(key) {
  const t = TPL[key], [ax, ay] = META[key].at, S = newGrid();
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
    const ch = t.part[y][x]; if (ch === '.') continue;
    const j = jOf(x + ax, y + ay); if (j >= 0) { S.P[j] = ch; S.T[j] = +t.tone[y][x]; }
  }
  if (key[0] === 'f') cleanTpl(S, key);
  return S;
}
// Tidy the traced stances: the feminine hip pouch hung beside the thigh like a stray box, and lone pixels
// of one clothing part inside another (skin dots on a shirt, shirt dots on a jacket) turn into specks once recoloured.
function cleanTpl(S, key) {
  if (key === 'ff') eachPx(S, (j) => { if (S.P[j] === 'p') { S.P[j] = ''; S.T[j] = 0; } });
  for (let pass = 0; pass < 2; pass++) eachPx(S, (j, x, y) => {
    const p = S.P[j]; if (!'TvNWd'.includes(p) || !p) return;
    const n = [jOf(x + 1, y), jOf(x - 1, y), jOf(x, y + 1), jOf(x, y - 1)].map(q => q < 0 ? '' : S.P[q]);
    const c = {}; for (const q of n) if (q && q !== p && 'TvW'.includes(q)) c[q] = (c[q] || 0) + 1;
    const best = Object.keys(c).sort((a, b) => c[b] - c[a])[0];
    if (best && c[best] >= 3 && !n.includes(p)) S.P[j] = best;
  });
}
// Paint a shape onto the grid. o.behind: only empty pixels. o.over: the parts it may cover ('' = empty).
// o.skip(x, y): leave a pixel alone (old coordinates). o.tone(x, y, inside, ox, oy): its shade, else flat 3-tone
// shading from the upper left. Edges that touch other filled pixels get an ink line, so the shape reads as its own piece.
let PAINT_ID = 1;
function paint(S, poly, part, o = {}) {
  poly = poly.map(xfP);
  const id = PAINT_ID++, px = [];
  let x0 = 999, x1 = -999, y0 = 999, y1 = -999;
  for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const inside = new Set();
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
    if (!inPoly(poly, x + 0.5, y + 0.5)) continue;
    const j = jOf(x, y); if (j < 0) continue;
    if (o.behind && S.P[j]) continue;
    if (o.over && !o.over.includes(S.P[j] === '' ? '_' : S.P[j])) continue;
    if (o.skip) { const [lx, ly] = xfInv(x + 0.5, y + 0.5); if (o.skip(lx, ly, x, y)) continue; }
    inside.add(j); px.push([x, y, j]);
  }
  const has = (x, y) => { const j = jOf(x, y); return j >= 0 && inside.has(j); };
  for (const [x, y, j] of px) {
    let t;
    if (o.tone) { const [lx, ly] = xfInv(x + 0.5, y + 0.5); t = o.tone(x, y, has, lx, ly); }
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
  [x0, y0] = xfP([x0, y0]).map(Math.round);
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch === '.') return;
    const j = jOf(x0 + c, y0 + r); if (j < 0) return;
    if (o.onlyFilled && !S.P[j]) return;
    if (o.over && !o.over.includes(S.P[j] === '' ? '_' : S.P[j])) return;
    S.P[j] = ch === 'k' ? (o.inkPart || part) : part; S.T[j] = ch === 'k' ? 0 : +ch;
  }));
}
function shiftRows(S, from, to, dy) { // move grid rows [from, to] down by dy; the rows they leave become empty
  const R = newGrid();
  for (let j = 0; j < N_PX; j++) {
    const y = Math.floor(j / GW), x = j % GW;
    let sy = y;
    if (y >= from + dy && y <= to + dy) sy = y - dy; else if (y >= from && y < from + dy) continue;
    const s = sy * GW + x; if (sy < 0 || sy >= GH) continue;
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
  pts = pts.map(xfP).map(p => p.map(Math.round));
  for (let i = 0; i + 1 < pts.length; i++) line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], (x, y) => {
    const j = jOf(x, y);
    if (j >= 0 && S.P[j] && (!parts || parts.includes(S.P[j])) && S.T[j] > 0) S.T[j] = t;
  });
}
// Hair texture: strand lines fan out from the crown and split the hair into clumps;
// the side of each clump facing the light gets a highlight. (cx, cy in old coordinates.)
function hairDetail(S, set, cx, cy, o = {}) {
  if (!set || !set.size) return;
  [cx, cy] = xfP([cx, cy]);
  const has = (x, y) => { const j = jOf(x, y); return j >= 0 && set.has(j); };
  const n = o.n || 9, a0 = o.a0 ?? 0.1, a1 = o.a1 ?? Math.PI - 0.1;
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * (i + 0.5) / n, dx = Math.cos(a), dy = Math.sin(a);
    let len = 0;
    while (len < 50 && has(Math.round(cx + dx * (len + 1)), Math.round(cy + dy * (len + 1)))) len++;
    const s = Math.max(2, Math.round(len * (0.25 + (i % 3) * 0.15)));
    for (let r = s; r < len; r++) {
      const x = Math.round(cx + dx * r), y = Math.round(cy + dy * r), j = jOf(x, y);
      if (j < 0 || !set.has(j) || S.T[j] === 0) continue;
      S.T[j] = Math.min(S.T[j], r >= len - 2 ? 1 : 2);
      const hx = Math.round(x - dy), hy = Math.round(y + dx), h = jOf(hx, hy);
      if (h >= 0 && set.has(h) && S.T[h] === 3 && r < len - 2 && hx < cx + 4) S.T[h] = 4;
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
const eachPx = (S, f) => { for (let j = 0; j < N_PX; j++) if (S.P[j]) f(j, j % GW, Math.floor(j / GW) - OY); };
// Parts in `from` become `to`. Ink lines that only separated them turn into a fold (shade 2).
function mergeParts(S, from, to) {
  eachPx(S, (j) => { if (from.includes(S.P[j])) S.P[j] = to; });
  const all = new Set(to + from);
  eachPx(S, (j, x, y) => {
    if (S.P[j] !== to || S.T[j] !== 0) return;
    let ok = true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = jOf(x + dx, y + dy); if (n < 0 || !all.has(S.P[n])) { ok = false; break; } }
    if (ok) S.T[j] = 2;
  });
}
// Hair: strip the template's own hair (the bare head is filled in as scalp), or bring in the other template's.
function stripHair(S, k, skull) {
  eachPx(S, (j) => { if (S.P[j] === 'h') { S.P[j] = ''; S.T[j] = 0; } });
  const M = META[k];
  if (M.face) { XF = null; paint(S, M.face.map(([x, y]) => [x + M.at[0], y + M.at[1]]), 'H', { over: '_', ink: false, tone: (x, y, has) => (!has(x + 1, y) ? 2 : 3) }); }
  XF = xfOf(k, 'hxf');
  if (skull) paint(S, skull, 'H', { over: '_', ink: false, tone: (x, y, has, lx, ly) => ly < 7 || lx < 33 ? 4 : lx > 45 ? 2 : 3 });
  despeckle(S);
}
function addHair(S, k, from, over) {
  const t = TPL[from], [ax, ay] = META[k].at, [dx, dy] = META[k].hairD;
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
    if (t.part[y][x] !== 'h') continue;
    const j = jOf(x + ax + dx, y + ay + dy); if (j < 0) continue;
    if (!over.includes(S.P[j] === '' ? '_' : S.P[j])) continue;
    S.P[j] = 'h'; S.T[j] = +t.tone[y][x];
  }
  despeckle(S);
}
// The texture of the traced messy hair, placed on template k: grid index -> shade.
function hairTex(k) {
  if (HEAD[k] && HEAD[k].base) {   // portraits: the traced messy hair layer
    const g = HAIRTPL.messy.p, [ax, ay] = META[k].at, tex = new Map(); let sx = 0, sy = 0;
    g.rows.forEach((row, r) => [...row].forEach((c, i) => { if (c === '.') return; const x = g.x + i + ax, y = g.y + r + ay, j = jOf(x, y); if (j < 0) return; tex.set(j, +c); sx += x; sy += y; }));
    tex.cx = sx / tex.size; tex.cy = sy / tex.size; return tex;
  }
  const src = k[1] === 'f' || k[1] === 'b' || k[1] === 'p' ? (k[0] === 'p' ? 'pm' : k[0] === 'b' ? 'bm' : 'fm') : k;
  const t = TPL[src], [ax, ay] = META[k].at, [dx, dy] = src === k ? [0, 0] : META[k].hairD, tex = new Map();
  let sx = 0, sy = 0;
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
    if (t.part[y][x] !== 'h') continue;
    const j = jOf(x + ax + dx, y + ay + dy); if (j < 0) continue;
    tex.set(j, +t.tone[y][x]); sx += x + ax + dx; sy += y + ay + dy;
  }
  tex.cx = sx / tex.size; tex.cy = sy / tex.size;
  return tex;
}
// Shade painted hair like the traced hair: each pixel takes the shade found at the same place in the texture,
// or, outside it, at the point pulled toward the middle of the head until it lands inside.
function texHair(S, set, k) {
  if (!set || !set.size) return;
  const tex = hairTex(k);
  let ty = 0; for (const j of tex.keys()) ty = Math.max(ty, Math.floor(j / GW));
  const has = (x, y) => set.has(jOf(x, y));
  for (const j of set) {
    if (S.T[j] === 0) continue;
    const x = j % GW, y = Math.floor(j / GW);
    let t = tex.get(j);
    // hair that hangs below the head falls in strands: a lit edge on the left, a shadow on the right
    if (t === undefined && y > ty - 2) {
      t = !has(x - 1, y) ? 4 : !has(x + 1, y) || !has(x + 2, y) ? 2 : (x * 5 + (y >> 2)) % 7 === 0 ? 1 : (x * 3) % 5 === 1 ? 4 : 3;
      if (!has(x, y + 1)) t = Math.min(t, 2);
      S.T[j] = t; continue;
    }
    for (let f = 0.92; t === undefined && f > 0.2; f -= 0.06) t = tex.get(jOf(Math.round(tex.cx + (x - tex.cx) * f), Math.round(tex.cy + (y - tex.cy) * f)));
    if (t !== undefined) S.T[j] = t === 0 ? 1 : t;
  }
}
function brows(S, k) {
  const M = META[k], [ax, ay] = M.at;
  for (const [ex, ey] of M.eyes) for (let dx = -1; dx <= 1; dx++) {
    const j = jOf(ex + dx + ax, ey - 2 + ay);
    if (j >= 0 && S.P[j] === 'H') { S.P[j] = 'brow'; S.T[j] = 2; }
  }
}

// ---------- hair styles built on each template's head ----------
// HEAD: the skull of each template as an ellipse (template coordinates), the visible ear,
// the temple (where the face starts, in skull units u, toward the face) and the chin.
const HEAD = {
  fm: { cx: 32.8, cy: 14.6, rx: 11.2, ry: 10.8, ear: [25.5, 19.5], uL: 0.1, uT: -0.3, chin: 28, base: 'hm', layer: 'fm' },
  ff: { cx: 27.4, cy: 15.9, rx: 10.5, ry: 10, ear: [20.5, 20.5], uL: 0.1, uT: -0.3, chin: 28, base: 'hf', layer: 'ff' },
  pm: { cx: 24.5, cy: 16, rx: 11.5, ry: 11, ear: [17, 21], uL: 0.1, uT: -0.3, chin: 30, base: true, layer: 'p' },
  pf: { cx: 24.5, cy: 16, rx: 11.5, ry: 11, ear: [17, 21], uL: 0.1, uT: -0.3, chin: 30, base: true, layer: 'p' },
  bm: { cx: 15, cy: 13.5, rx: 9.5, ry: 10, ear: [21.5, 18.5], back: true, chin: 25 },
  bf: { cx: 15.5, cy: 13.5, rx: 9.5, ry: 10, ear: [21.5, 19], back: true, chin: 25 },
};
// How far each style reaches. R: outer radius (skull = 1). fr: the fringe line over the forehead, sd: the line
// between ear and temple, bk: the line at the back of the neck (all as v, skull units downward). drop: hair below the head.
const HAIR_ALIAS = { long: 'loose', bowl: 'short', quiff: 'sidepart', twinbraids: 'braid', updo: 'bun' };
const hairOf = (L) => HAIR_ALIAS[L.hair] || L.hair || 'messy';
const HSTYLE = {
  mohawk: { R: 1.0, fr: -9, sd: -9, bk: -9, mohawk: true },
  afro: { R: 1.5, fr: -0.3, sd: 0.3, bk: 0.85, bumpy: true, oy: -0.18 },
  bald: { R: 0 },
};
// Strip the template's own hair, put back a bare head (scalp, face sides, ear), then the chosen style.
function styleHair(S, k, style, hairOnly) {
  const M = META[k], G = HEAD[k], [ax, ay] = M.at, back = !!G.back;
  const cx = G.cx + ax, cy = G.cy + ay, rx = G.rx, ry = G.ry;
  if (G.base && !hairOnly) {   // the portrait templates are already bald faces: lay the style on as drawn
    if (typeof HAIRTPL !== 'undefined' && HAIRTPL[style] && HAIRTPL[style][G.layer]) tracedHair(S, k, style);
    else if (HSTYLE[style] && HSTYLE[style].R) styleHair(S, k, style, true);
    return;
  }
  const UV = (x, y) => [(x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry];
  const x0 = Math.floor(cx - rx * 1.8), x1 = Math.ceil(cx + rx * 1.8), y0 = Math.floor(cy - ry * 1.9), y1 = Math.ceil(cy + ry * 3);
  const box = (f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const j = jOf(x, y); if (j >= 0) f(j, x, y); } };
  const ear = new Set();
  if (!hairOnly) bareHead();
  function bareHead() {
  const was = new Set();
  eachPx(S, (j) => { if (S.P[j] === 'h') { S.P[j] = ''; S.T[j] = 0; was.add(j); } });
  // bare head: the skull and the cheeks under it are skin, lit from the face side (from the upper left seen from behind)
  // the face's own shading carries up each column onto the bare forehead
  const colT = {};
  eachPx(S, (j, x) => { if (S.P[j] === 'H' && S.T[j] >= 2) { const c = colT[x] || (colT[x] = [0, 0, 0, 0, 0]); c[S.T[j]]++; } });
  const colTone = (x) => { const c = colT[x]; if (!c) return 0; let b = 2; for (let t = 3; t <= 4; t++) if (c[t] >= c[b]) b = t; return b; };
  const skin = (x, u, v) => back ? (v < -0.6 && u < 0.3 ? 4 : u > 0.62 ? 2 : 3) : (v < -0.7 && u > -0.4 ? 4 : u > G.uL ? 4 : u < (G.ear[0] - G.cx) / rx - 0.1 ? 2 : 3);
  if (M.face) { XF = null; paint(S, M.face.map(([x, y]) => [x + ax, y + ay]), 'H', { over: '_', ink: false, tone: (x, y, has) => (!has(x + 1, y) ? 2 : skin(x, ...UV(x, y))) }); }
  // from behind, traced hair shapes the whole head: only the nape is bare skin
  const traced = typeof HAIRTPL !== 'undefined' && HAIRTPL[style] && HAIRTPL[style][k];
  box((j, x, y) => {
    const [u, v] = UV(x, y);
    if (u * u + v * v > 1 || S.P[j] || (traced && (back ? v < 0.55 || Math.abs(u) > 0.6 : v < -0.45))) return;
    S.P[j] = 'H'; S.T[j] = skin(x, u, v);
  });
  // ink that only edged the old hair, now inside the skin, becomes skin too
  box((j, x, y) => {
    if (!(S.P[j] === 'H' || S.P[j] === 'f') || S.T[j] > 1 || y > G.chin + ay - 3) return;
    if (![[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dy]) => was.has(jOf(x + dx, y + dy)))) return;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = jOf(x + dx, y + dy); if (n < 0 || S.P[n] !== 'H') return; }
    S.P[j] = 'H'; S.T[j] = skin(x, ...UV(x, y)) || 3;
  });
  // the ear
  const [ex, ey] = [G.ear[0] + ax, G.ear[1] + ay];
  box((j, x, y) => {
    const dx = (x + 0.5 - ex) / 1.7, dy = (y + 0.5 - ey) / 2.6;
    if (dx * dx + dy * dy > 1) return;
    if (S.P[j] && !'H'.includes(S.P[j])) return;
    ear.add(j); S.P[j] = 'H';
    S.T[j] = Math.abs(dx) < 0.45 && Math.abs(dy) < 0.6 ? 2 : (back ? dx > 0.3 : dx < -0.3) ? 2 : 3;
  });
  if (!back) brows(S, k);
  despeckle(S);
  }
  if (!hairOnly && typeof HAIRTPL !== 'undefined' && HAIRTPL[style] && HAIRTPL[style][k]) { tracedHair(S, k, style); despeckle(S); return; }
  const st = HSTYLE[style]; if (!st || !st.R) return;
  // which pixels are hair
  const uE = back ? 0 : (G.ear[0] - G.cx) / rx, set = new Set();
  const dropY = cy + ry * (st.drop || 0);
  const onHead = (x, y) => {
    let [u, v] = UV(x, y); v -= st.oy || 0;
    const a = Math.atan2(v, u), r = Math.hypot(u, v);
    let R = st.R;
    if (st.bumpy) R += 0.07 * Math.sin(a * 9) + 0.04 * Math.sin(a * 14 + 1);
    if (st.spikes && v < 0.25) { const t = ((a + Math.PI) * st.spikes / Math.PI) % 1; R += 0.42 * (1 - Math.abs(t * 2 - 1)) * Math.min(1, (0.25 - v) * 1.4); }
    if (st.mohawk) {
      if (back) return Math.abs(u) < 0.27 && v < 0.5 && r < 1.1 + Math.max(0, -v) * 0.22;
      return v < -0.25 && u > -0.95 && u < 0.6 && r > 0.72 && r < 1.0 + 0.5 * Math.max(0, -v - 0.25) * (1 - Math.abs(u - 0.05));
    }
    if (st.quiff && Math.hypot((u - (back ? 0 : 0.5)) / 0.55, (v + 1.0) / 0.42) < 1) return true;
    if (st.bun && Math.hypot(u - (back ? 0 : -0.35), v + 1.08) < 0.4) return true;
    if (r > R) {
      // hair that hangs below the head: behind the ear down to `drop`, rounded at the bottom
      if (!st.drop || v < 0) return false;
      const w = back ? 1.08 : 1.05, uu = back ? Math.abs(u) : -u;
      if (y + 0.5 > dropY || uu > w + (st.long ? 0.1 : 0) || (!back && u > uE + 0.15)) return false;
      if (y + 0.5 > dropY - 2 && uu > w - 0.15) return false;
      return true;
    }
    if (back) return v < st.bk - (Math.floor((u + 2) * 6) % 2) * 0.1 || !!st.drop;
    if (u > G.uT) return v < st.fr + (st.flat ? 0 : 0.18 * (u - G.uT));
    if (u > uE - 0.2) return v < st.sd;
    return v < st.bk;
  };
  const allowed = back ? '_HNTvd' : '_HN';
  box((j, x, y) => {
    if (!onHead(x, y)) return;
    const p = S.P[j];
    if (!allowed.includes(p === '' ? '_' : p) && !(p === 'brow' && st.flat)) return;
    // below the chin, front views: only behind the body
    if (!back && y > G.chin + ay && p) return;
    if (ear.has(j) && !st.cheek && !st.bumpy) return;
    set.add(j); S.P[j] = 'h2'; S.T[j] = 3;
  });
  // ink where the hair meets the face or the background
  for (const j of set) {
    const x = j % GW, y = Math.floor(j / GW);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = (x + dx >= 0 && x + dx < GW && y + dy >= 0 && y + dy < GH) ? (y + dy) * GW + x + dx : -1;
      if (n >= 0 && S.P[n] && !set.has(n)) { S.T[j] = st.mohawk && back && S.P[n] === 'H' ? 1 : 0; break; }
    }
  }
  if (back && st.bumpy) curlHair(S, set, cx, cy, rx, ry);
  else if (back) shadeHair(S, set, cx - rx * 0.1, cy - ry * 0.8, cx, cy, ry); else texHair(S, set, k);
  despeckle(S);
}
// Tight curls: the hair is split into little round clumps, each lit on its upper left and shaded on its lower right,
// and the whole mass gets darker toward the bottom and the right.
function curlHair(S, set, cx, cy, rx, ry) {
  for (const j of set) {
    if (S.T[j] === 0) continue;
    const x = j % GW, y = Math.floor(j / GW) - OY, u = (x - cx) / rx, v = (y - cy) / ry, lit = -(u * 0.6 + v * 0.8);
    const n = hash2(x >> 1, (y + (x >> 1)) >> 1) * 0.7 + hash2(x, y) * 0.3;   // lumpy 2-pixel curls
    let t = 3;
    if (lit > 0.35 && n > 0.62) t = 4;
    else if (lit < -0.25 && n < 0.55) t = 2;
    else if (n < 0.14) t = 2;
    if (lit < -0.75 && n < 0.3) t = 1;
    S.T[j] = t;
  }
}
// Hair traced from the hair sheet (hairdata.js), already fitted to template k. Hair may cover the face's sides and
// the scalp, never the eyes; below the chin it lies on the neck and clothes, never on the arms.
// Its outer ink edge is left to the outline, so only ink lines inside the hair or along the face are kept.
function tracedHair(S, k, style) {
  const M = META[k], [ax, ay] = M.at, back = k[0] === 'b', por = !!HEAD[k].base;
  const g = HAIRTPL[style][por ? HEAD[k].layer : k];
  const part = style === 'shaven' ? 'stub' : 'h2', chinY = HEAD[k].chin + ay;
  const ok = (p, y) => {
    if (por && y > chinY + 1 && k[0] === 'f') return '_NTvd'.includes(p);
    if (por) return !'eiABCDFGy'.includes(p);   // drawn on this very face: it goes where the sheet put it
    if (back) return '_HNTvdfbrow'.includes(p);
    if (y > chinY) return '_NTvd'.includes(p);
    return '_HNfbrow'.includes(p);
  };
  const at = (x, y) => { const r = g.rows[y - g.y]; return r && x >= g.x && x - g.x < r.length ? r[x - g.x] : '.'; };
  const placed = new Set();
  for (const pass of [1, 0]) g.rows.forEach((row, r) => [...row].forEach((c, i) => {
    if (c === '.' || (c === '0') !== (pass === 0)) return;
    const x = g.x + i, y = g.y + r, sw = c < 'a' && HAIR_SWAY ? HAIR_SWAY(y) : 0, j = jOf(x + ax + sw, y + ay); if (j < 0) return;
    const p = S.P[j];
    if (!ok(p === '' ? '_' : p, y + ay)) return;
    if (pass === 0) {
      // ink lines inside the hair or along the face stay; on the outer edge the outline draws it
      let hair = 0, open = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const q = at(x + dx, y + dy), n = jOf(x + ax + sw + dx, y + ay + dy);
        if (q > '0') hair++;
        if (q === '.' && (n < 0 || !S.P[n])) open = true;
      }
      if (hair === 0 || (!p && open)) return;
    }
    if (c >= 'a') {   // ears traced from the back-view sheet: skin, only on the bare head or neck
      if (!'_HN'.includes(p || '_')) return;
      S.P[j] = 'H'; S.T[j] = c.charCodeAt(0) - 95; return;
    }
    S.P[j] = part; S.T[j] = +c; placed.add(j);
  }));
  return placed;
}
// Hair seen from behind: clumps fan out from the crown and fall down the back. Each clump has a lit edge
// on the left and a dark parting on the right; the lower half of the head is in shadow, the tips darker still.
function shadeHair(S, set, kx, ky, cx, cy, ry) {
  const has = (x, y) => set.has(jOf(x, y));
  for (const j of set) {
    if (S.T[j] === 0) continue;
    const x = j % GW, y = Math.floor(j / GW) - OY, dx = x + 0.5 - kx, dy = y + 0.5 - ky, d = Math.hypot(dx, dy);
    if (d < 1.6) { S.T[j] = 2; continue; }
    // below the head the strands hang straight; above, they follow the angle from the crown
    const below = y + 0.5 > cy + ry * 0.9;
    const a = below ? (x + 0.5 - cx) / 4.5 : Math.atan2(dy, dx) * 4.5 / Math.PI;
    const w = a + 0.12 * Math.sin(d * 0.5), f = w - Math.floor(w);
    let t = f < 0.2 ? 4 : f > 0.86 ? 1 : 3;
    const lo = (y + 0.5 - cy) / ry;
    if (lo > 0.25 && t > 2) t--;              // the lower head turns away from the light
    if (lo > 0.6 && t === 4) t = 3;
    if (dx > ry * 0.55 && t > 2) t--;        // the right side is in shadow
    if (!has(x, y + 1) || !has(x, y + 2)) t = Math.min(t, 2);
    if (!has(x, y - 1) && t > 2 && dx < ry * 0.3) t = 4;   // a lit rim along the top
    S.T[j] = t;
  }
}

// ---------- body types ----------
// Builds from the body sheet: lean (slim), average, stocky, curvy. Older saves may hold skinny, buff, round or tiny.
// The traced figure is reshaped: parts grow or shrink sideways, row ranges found from the figure itself.
function growX(S, parts, rows, n, side = 0) {
  for (let pass = 0; pass < n; pass++) {
    const R = { P: S.P.slice(), T: S.T.slice(), O: S.O.slice() };
    for (let j = 0; j < N_PX; j++) {
      if (S.P[j]) continue;
      const x = j % GW, y = Math.floor(j / GW) - OY;
      if (rows && !rows(y)) continue;
      for (const dx of side > 0 ? [-1] : side < 0 ? [1] : [-1, 1]) {
        const n2 = jOf(x + dx, y);
        if (n2 >= 0 && S.P[n2] && parts.includes(S.P[n2])) { R.P[j] = S.P[n2]; R.T[j] = S.T[n2] === 0 ? (dx < 0 ? 2 : 3) : dx < 0 ? Math.min(S.T[n2], 2) : S.T[n2]; break; }
      }
    }
    S = R;
  }
  return S;
}
function shrinkX(S, parts, rows, every = 1) {
  const R = { P: S.P.slice(), T: S.T.slice(), O: S.O.slice() };
  for (let j = 0; j < N_PX; j++) {
    if (!S.P[j] || !parts.includes(S.P[j])) continue;
    const x = j % GW, y = Math.floor(j / GW) - OY;
    if ((rows && !rows(y)) || y % every) continue;
    const l = jOf(x - 1, y), r = jOf(x + 1, y);
    if ((l >= 0 && !S.P[l]) || (r >= 0 && !S.P[r])) R.P[j] = '';
  }
  return R;
}
function bodyRows(S) {
  let w0 = 999, l0 = 999, c0 = 999;
  eachPx(S, (j, x, y) => { const p = S.P[j]; if (p === 'W' && y < w0) w0 = y; if ((p === 'L' || p === 'Q') && y < l0) l0 = y; if ('TvdAD'.includes(p) && y < c0) c0 = y; });
  return { waist: w0, hip: l0, chest: c0 };
}
// Stretch the body sideways about its centre line, by a factor that can change from row to row.
// The head (and the neck above the shoulders) stays as it is.
function scaleBody(S, cx, f, R0) {
  const head = (j, y) => 'hHeifh2brow'.includes(S.P[j]) || (S.P[j] === 'N' && y < R0.chest);
  const R = newGrid();
  eachPx(S, (j, x, y) => { if (head(j, y)) { R.P[j] = S.P[j]; R.T[j] = S.T[j]; R.O[j] = S.O[j]; } });
  for (let y = -OY; y < GH - OY; y++) {
    const k = f(y);
    for (let x = 0; x < GW; x++) {
      const j = jOf(x, y); if (j < 0 || R.P[j]) continue;
      const s2 = jOf(Math.round(cx + (x - cx) / k), y);
      if (s2 < 0 || !S.P[s2] || head(s2, y)) continue;
      R.P[j] = S.P[s2]; R.T[j] = S.T[s2]; R.O[j] = S.O[s2];
    }
  }
  return R;
}
const lerpRows = (pts) => (y) => {   // piecewise linear over [[y, value], ...]
  if (y <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [y0, a] = pts[i - 1], [y1, b] = pts[i]; return a + (b - a) * (y - y0) / (y1 - y0); }
  return pts[pts.length - 1][1];
};
function bodyType(S, body, k) {
  const M = META[k];
  body = { skinny: 'lean', buff: 'stocky' }[body] || body;
  if (body === 'tiny') S = shiftRows(S, 0, Math.round(xfP([0, 53])[1]), 7);
  const R0 = bodyRows(S), cx = (M.cx || 31) + M.at[0];
  if (body === 'stocky') {
    // broad shoulders and chest, thick limbs; the stance widens a little less at the feet
    S = scaleBody(S, cx, lerpRows([[R0.chest, 1.2], [R0.hip, 1.16], [R0.hip + 30, 1.08]]), R0);
    S = growX(S, 'ABCDFGy', null, 1);
    S = growX(S, 'LQMR', y => y >= R0.hip, 1);
  }
  if (body === 'round') {
    S = growX(S, 'Tv', y => y >= R0.chest && y <= R0.hip, 2);
    if (M.bxf) paint(S, [[34, 31], [44, 29], [49, 34], [50, 41], [46, 46], [34, 46]], 'T', { over: 'Tv_W' });
  }
  if (body === 'curvy') {
    // a narrow waist, full hips and thighs
    S = scaleBody(S, cx, lerpRows([[R0.chest + 6, 1], [R0.chest + 11, 1.05], [R0.waist - 4, 0.9], [R0.waist + 1, 1.0], [R0.hip + 3, 1.16], [R0.hip + 12, 1.12], [R0.hip + 26, 1.03]]), R0);
    S = growX(S, 'LQ', y => y >= R0.hip - 1 && y <= R0.hip + 10, 1);
  }
  if (body === 'lean') {
    // narrow shoulders and a slim waist, thin limbs
    S = scaleBody(S, cx, lerpRows([[R0.chest, 0.9], [R0.waist, 0.86], [R0.hip + 30, 0.94]]), R0);
    S = shrinkX(S, 'ABDFLMQR', null, 1);
  }
  return S;
}

// Bare legs for shorts and skirts: the traced legs are baggy trousers, so they are erased and real legs drawn in
// their place, thigh, knee, calf and ankle, from each stance's skeleton (META.legs). Rear leg: L thigh, M shin;
// front leg: Q thigh, R shin. The shoes stay and the ankles run into them.
function bareLegs(S, k) {
  const M = META[k], G = M.legs, [ax, ay] = M.at;
  eachPx(S, (j) => { if ('LMQRK'.includes(S.P[j])) { S.P[j] = ''; S.T[j] = 0; } });
  const shoe = (j) => !!S.P[j] && 'OSo'.includes(S.P[j]);
  const legSet = (pts, thigh, shin) => {
    const [h, kn, an] = pts.map(([x, y]) => [x + ax, y + ay]);
    const calf = [kn[0] + (an[0] - kn[0]) * 0.35, kn[1] + (an[1] - kn[1]) * 0.35];
    const segs = [[h, kn, G.r[0], G.r[1], thigh], [kn, calf, G.r[1], G.r[2], shin], [calf, an, G.r[2], G.r[3], shin]];
    const out = new Map();
    for (let y = Math.floor(h[1] - 6); y <= an[1] + 3; y++) for (let x = Math.floor(Math.min(h[0], an[0]) - 9); x <= Math.max(h[0], an[0]) + 9; x++) {
      let best = 1e9, part = null;
      for (const [a, b, r0, r1, pp] of segs) {
        const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x + 0.5 - a[0]) * dx + (y + 0.5 - a[1]) * dy) / (dx * dx + dy * dy)));
        const d = Math.hypot(x + 0.5 - a[0] - dx * t, y + 0.5 - a[1] - dy * t) - (r0 + (r1 - r0) * t);
        if (d < best) { best = d; part = pp; }
      }
      if (best > 0 || y < h[1] - 2) continue;
      const j = jOf(x, y); if (j < 0) continue;
      out.set(j, part);
    }
    return { set: out, knee: kn };
  };
  const front = legSet(G.front, 'Q', 'R'), rear = legSet(G.rear, 'L', 'M');
  for (const leg of [front, rear]) for (const [j, part] of leg.set) if (!S.P[j]) { S.P[j] = part; S.T[j] = 3; }
}
// Shade the bare legs once the build has stretched them: lit on the outer left edge, shadow on the right,
// and the far leg darker, with an ink line, where the near leg crosses in front of it.
function shadeLegs(S) {
  const near = (j) => j >= 0 && 'QR'.includes(S.P[j]) && S.P[j];
  const T = new Int8Array(S.T);
  eachPx(S, (j, x, y) => {
    const p = S.P[j]; if (!p || !'LMQR'.includes(p)) return;
    const front = p === 'Q' || p === 'R', mine = (n) => n >= 0 && S.P[n] && (front ? 'QR' : 'LM').includes(S.P[n]);
    let dl = 0, dr = 0; while (dl < 12 && mine(jOf(x - dl - 1, y))) dl++; while (dr < 12 && mine(jOf(x + dr + 1, y))) dr++;
    let t = dl === 0 ? 4 : dr <= 1 ? 2 : 3;
    if (!front) { if (near(jOf(x + 1, y)) || near(jOf(x, y - 1)) || near(jOf(x - 1, y))) t = 1; else if (dr <= 2) t = Math.min(t, 2); }
    T[j] = t;
  });
  S.T.set(T);
}
// Shorts: the thighs from the hips down to the hem become cloth, a little wider than the leg, with a rolled cuff.
function shortsOn(S, k) {
  const M = META[k], G = M.legs, [ax, ay] = M.at, R = bodyRows(S);
  const hemOf = (pts) => Math.round(pts[0][1] + ay + (pts[1][1] - pts[0][1]) * G.shorts);
  const legs = [['L', hemOf(G.rear), -1], ['Q', hemOf(G.front), 1]];
  const cloth = new Map();
  for (const [p, hem, side] of legs) {
    eachPx(S, (j, x, y) => { if (S.P[j] === p && y <= hem) cloth.set(j, p); });
    // a little looser than the leg on its outer side
    const add = [];
    for (const [j, pp] of cloth) { if (pp !== p) continue; const x = j % GW, y = Math.floor(j / GW) - OY; if (y < R.hip + 2) continue; const n = jOf(x + side, y); if (n >= 0 && !S.P[n]) add.push(n); }
    for (const n of add) cloth.set(n, p);
  }
  // the crotch between the two legs
  const hipY = R.hip;
  for (let y = hipY; y <= hipY + 3; y++) {
    let x0 = 999, x1 = -1;
    eachPx(S, (j, x, yy) => { if (yy === y && (S.P[j] === 'L' || cloth.get(j) === 'L')) x1 = Math.max(x1, x); if (yy === y && (S.P[j] === 'Q' || cloth.get(j) === 'Q')) x0 = Math.min(x0, x); });
    if (x1 >= 0 && x0 < 999 && x0 - x1 < 8) for (let x = x1 + 1; x < x0; x++) { const n = jOf(x, y); if (n >= 0 && !S.P[n]) cloth.set(n, 'Q'); }
  }
  const legOf = new Map(cloth);
  for (const [j] of cloth) S.P[j] = 'shorts';
  for (const [j, leg] of legOf) {
    const x = j % GW, y = Math.floor(j / GW) - OY, hem = leg === 'L' ? legs[0][1] : legs[1][1];
    const same = (xx, yy) => { const n = jOf(xx, yy); return n >= 0 && S.P[n] === 'shorts' && legOf.get(n) === leg; };
    let dl = 0, dr = 0; while (dl < 12 && same(x - dl - 1, y)) dl++; while (dr < 12 && same(x + dr + 1, y)) dr++;
    let t = dl === 0 ? 4 : dr <= 1 ? 2 : 3;
    if (y === hem) t = 4; else if (y === hem - 1) t = 2;   // rolled cuff
    if (leg === 'L' && [[1, 0], [0, -1]].some(([dx, dy]) => { const n = jOf(x + dx, y + dy); return n >= 0 && legOf.get(n) === 'Q'; }) && y > hipY + 2) t = 0;
    S.T[j] = t;
  }
  // the skin right under the hem sits in its shadow
  eachPx(S, (j, x, y) => { if ('LMQR'.includes(S.P[j]) && S.T[j] > 2) { const n = jOf(x, y - 1); if (n >= 0 && S.P[n] === 'shorts') S.T[j] = 2; } });
}
// Skirts: an A-line from the waistband to the hem, built on the finished body so every build gets its own fit.
function skirtOn(S, k, long) {
  const M = META[k], G = M.legs, [ax, ay] = M.at, R = bodyRows(S);
  const top = R.waist, kneeY = Math.round((G.rear[1][1] + G.front[1][1]) / 2) + ay;
  const hem = long ? Math.round((G.rear[2][1] + G.front[2][1]) / 2) + ay - 6 : kneeY - 4;
  const ext = (y, parts) => { let x0 = 999, x1 = -1; for (let x = 0; x < GW; x++) { const j = jOf(x, y); if (j >= 0 && S.P[j] && parts.includes(S.P[j])) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } } return [x0, x1]; };
  const [w0, w1] = ext(top + 1, 'WuvT'), [h0, h1] = ext(Math.min(hem, kneeY - 2), 'LMQR');
  const flare = long ? 7 : 3;
  const poly = [[w0, top], [w1 + 1, top], [h1 + 1 + flare, hem + 1], [h0 - flare, hem + 1]];
  paint(S, poly, 'skirt', { over: 'LMQRWupK_', tone: (x, y, has) => (!has(x, y + 1) ? 2 : !has(x - 1, y) ? 4 : !has(x + 1, y) || !has(x + 2, y) ? 2 : 3) });
  // pleats fan out from the waistband
  const n = long ? 5 : 4;
  for (let i = 1; i < n; i++) {
    const f = i / n, xt = w0 + (w1 - w0) * f, xb = h0 - flare + (h1 + 1 + flare - h0 + flare) * f;
    stroke(S, [[xt, top + 3], [xb, hem - 1]], 2, 'skirt');
    stroke(S, [[xt - 1, top + 4], [xb - 1, hem - 1]], 4, 'skirt');
  }
  // the legs just under the hem are in its shadow
  eachPx(S, (j, x, y) => { if ('LMQR'.includes(S.P[j]) && S.T[j] > 2) { const a = jOf(x, y - 1), b = jOf(x, y - 2); if ((a >= 0 && S.P[a] === 'skirt') || (b >= 0 && S.P[b] === 'skirt')) S.T[j] = 2; } });
}
// reshade the thighs: lit on the left, shadow on the right, no traced cargo pockets
function smoothThighs(S, R) {
  const is = (x, y, p) => { const m = jOf(x, y); return m >= 0 && S.P[m] === p; };
  eachPx(S, (j, x, y) => {
    const p = S.P[j]; if (!'LQ'.includes(p) || y < R.hip + 1 || y > R.hip + 13) return;
    const inner = is(x - 1, y, p) && is(x + 1, y, p) && is(x, y - 1, p) && is(x, y + 1, p);
    if (S.T[j] === 0 && !inner) return;
    let dl = 0, dr = 0; while (is(x - dl - 1, y, p)) dl++; while (is(x + dr + 1, y, p)) dr++;
    S.T[j] = dl <= 1 ? 4 : dr <= 2 ? 2 : 3;
  });
}
// Front-view clothing details that sit on the finished body shape (grid coordinates).
function civDetails(S, L, k) {
  const M = META[k], top = L.top || 'tee', bot = L.bottom || 'jeans', cx = M.cx + M.at[0], R = bodyRows(S);
  const near = (x, y, parts, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const n = jOf(x + dx, y + dy); if (n >= 0 && parts.includes(S.P[n])) return true; } return false; };
  if (top === 'crop') eachPx(S, (j, x, y) => { if ('Tv'.includes(S.P[j]) && y >= R.waist - 5 && y < R.waist) { S.P[j] = 'N'; if (S.T[j] > 0) S.T[j] = Math.max(2, S.T[j]); } });
  if (top === 'button') {
    eachPx(S, (j, x, y) => { if (S.P[j] === 'T' && S.T[j] > 0 && y < R.chest + 7 && near(x, y, 'N', 1)) S.T[j] = 4; });
    for (let y = R.chest + 5; y < R.waist; y++) { const j = jOf(cx, y); if (j >= 0 && S.P[j] === 'T' && S.T[j] > 0) S.T[j] = (y - R.chest) % 3 === 0 ? 4 : 2; }
  }
  // rolled sleeves: a light cuff where the sleeve meets the forearm (fleece on the shearling jacket)
  if (['button', 'flannel', 'shearling', 'jacket'].includes(top)) {
    const cuff = [];
    eachPx(S, (j, x, y) => { if ('AD'.includes(S.P[j]) && S.T[j] > 0 && near(x, y, 'BF', 2)) cuff.push(j); });
    for (const j of cuff) { if (top === 'shearling') S.P[j] = 'fleece'; else S.T[j] = 4; }
  }
  // the traced legs are cargo pants: plain trousers lose the pocket seams on the thighs
  if (bot === 'jeans') smoothThighs(S, R);
  if (false) for (const [p, out] of [['Q', 1], ['L', -1]]) {
    let x0 = 999, x1 = -1; const y0 = R.hip + 4, y1 = R.hip + 11;
    eachPx(S, (j, x, y) => { if (S.P[j] === p && y >= y0 && y <= y1) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } });
    if (x1 < 0) continue;
    const px = out > 0 ? x1 - 6 : x0 + 1;
    paint(S, [[px, y0], [px + 6, y0], [px + 6, y1], [px, y1]], p, { over: p });
    stroke(S, [[px + 1, y0 + 1], [px + 5, y0 + 1]], 4, p);
  }
}

// ---------- the fighting stance ----------
const HEADP = [[29, 12], [30, 6], [33, 3], [38, 2], [43, 3], [47, 6], [48, 11], [47, 15], [45, 17], [45, 20], [42, 22], [38, 23], [33, 22], [30, 19]];
// The fighting stance wears the head from the hair sheet (TPL.hm, TPL.hf): the template's own head comes off
// down to the chin, and the bald sheet head goes on in its place; hair styles are then laid on it as drawn.
function sheetHead(S, k) {
  const G = HEAD[k], M = META[k], [ax, ay] = M.at, t = TPL[G.base], cut = Math.round(G.chin) + 1 + ay;
  eachPx(S, (j, x, y) => { const p = S.P[j]; if (p === 'h' || ('Heif'.includes(p) && y <= cut) || (p === 'N' && y <= cut - 2)) { S.P[j] = ''; S.T[j] = 0; } });
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
    const ch = t.part[y][x]; if (ch === '.') continue;
    const j = jOf(x + ax, y + ay); if (j < 0) continue;
    if (S.P[j] && !'NdvT'.includes(S.P[j])) continue;
    S.P[j] = ch; S.T[j] = +t.tone[y][x];
  }
}
// the far arm punches: shift it forward and up, and fill the gap at the shoulder
function punchArm(S, k) {
  const M = META[k], ax = M.farX + M.at[0], kx = 7, ky = -2, arm = 'DFG';
  const R = newGrid();
  eachPx(S, (j, x) => { if (!(arm.includes(S.P[j]) && x >= ax)) { R.P[j] = S.P[j]; R.T[j] = S.T[j]; } });
  eachPx(S, (j, x, y) => {
    if (!(arm.includes(S.P[j]) && x >= ax)) return;
    const n = jOf(x + kx, y + ky); if (n >= 0) { R.P[n] = S.P[j]; R.T[n] = S.T[j]; }
    if (x === ax) for (let i = 1; i < kx; i++) { const g = jOf(x + i, y + Math.round(i * ky / kx)); if (g >= 0 && !R.P[g]) { R.P[g] = S.P[j]; R.T[g] = S.T[j]; } }
  });
  return R;
}
// lone pixels at the edge of the silhouette (left over from tracing) are dropped
function despeckle(S) {
  for (let pass = 0; pass < 2; pass++) eachPx(S, (j, x, y) => {
    let filled = 0, same = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = jOf(x + dx, y + dy); if (n >= 0 && S.P[n]) { filled++; if (S.P[n] === S.P[j]) same++; } }
    if (filled <= 1 || (filled <= 2 && same === 0)) { S.P[j] = ''; S.T[j] = 0; }
  });
}
// cloth layers shared by every view: which top is worn decides which template layers stay apart
function dressLayers(S, L, cos, k) {
  const top = L.top || 'tee', M = META[k];
  const suit = cos && cos.suit !== 'tactical' && cos.suit !== 'armor';
  // the traced shirt is lighter cloth than the jacket: one shade down when it joins the same garment
  if (suit || (!cos && ['tee', 'long', 'tank', 'button', 'crop'].includes(top))) { eachPx(S, (j) => { if (S.P[j] === 'T' && S.T[j] > 2) S.T[j]--; }); mergeParts(S, 'vd', 'T'); }
  else if (cos) mergeParts(S, 'd', 'v');
  // a costume covers the chest: skin below the chin becomes suit
  if (cos && M.chin !== undefined && cos.suit !== 'tank') eachPx(S, (j, x, y) => { if (S.P[j] === 'N' && y > M.chin + M.at[1] + 2) S.P[j] = suit ? 'T' : 'v'; });
}
function frontGrid(L, cos, pose) {
  const k = L.fig === 'fem' ? 'ff' : 'fm', M = META[k];
  useGrid(M.grid[0], M.grid[1]);
  let S = tplGrid(k);
  despeckle(S);
  const HX = xfOf(k, 'hxf'), BX = xfOf(k, 'bxf');
  const m = cos ? cos.mask : (L.mask || 'none'), bot = L.bottom || 'jeans';
  if (pose === 'punch' || pose === 'cast') S = punchArm(S, k);
  dressLayers(S, L, cos, k);
  const bare = !cos && ['shorts', 'skirt', 'longskirt'].includes(bot);
  if (bare) bareLegs(S, k);
  if (cos && cos.gloves === 'short') {   // short gloves: a cuff over the wrist
    eachPx(S, (j, x, y) => {
      if (S.P[j] !== 'B' && S.P[j] !== 'F') return;
      const f = S.P[j] === 'B' ? 'C' : 'G';
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const n = jOf(x + dx, y + dy); if (n >= 0 && S.P[n] === f) { S.P[j] = 'y'; return; } }
    });
  }
  // hair: each template wears its own style; others start from a bare scalp
  const hid = hairHidden(L, cos), style = hid ? 'none' : hairOf(L);
  sheetHead(S, k);
  styleHair(S, k, style);
  S = bodyType(S, L.body || 'average', k);
  if (!cos) civDetails(S, L, k);
  else if (!['tactical', 'armor'].includes(cos.suit)) smoothThighs(S, bodyRows(S));
  if (bare) shadeLegs(S);
  if (bare && bot === 'shorts') shortsOn(S, k);
  // shapes behind the body
  XF = BX;
  if (cos && cos.cape === 'collar') { XF = HX; paint(S, [[25, 26], [23, 13], [27, 7], [31, 13], [33, 24]], 'cape', { behind: true, tone: clothTone(2) }); XF = BX; }
  if (cos && cos.cape !== 'none' && cos.cape !== 'coat') {
    const long = cos.cape !== 'short';
    let p = long ? [[25, 22], [33, 21], [30, 34], [24, 52], [17, 70], [6, 73], [4, 64], [11, 44], [17, 30]] : [[25, 22], [33, 21], [28, 35], [19, 45], [12, 43], [16, 30]];
    if (cos.cape === 'tattered') p = p.map(([x, y], i) => [x, y > 40 ? y - (i % 2) * 5 : y]);
    paint(S, p, 'cape', { behind: true, tone: clothTone(2) });
    if (long) { stroke(S, [[22, 30], [14, 66]], 2, 'cape'); stroke(S, [[26, 32], [20, 62]], 4, 'cape'); stroke(S, [[18, 40], [9, 68]], 2, 'cape'); }
    else stroke(S, [[22, 30], [17, 40]], 2, 'cape');
  }
  XF = HX;
  // shapes on the body
  XF = BX;
  if (bare && bot !== 'shorts') { XF = null; skirtOn(S, k, bot === 'longskirt'); XF = BX; }
  if (!cos && L.tie === 'plaid') {   // a shirt tied round the waist: the band, the knotted sleeves, the back hanging down
    paint(S, [[20, 45], [29, 45], [27, 59], [17, 58]], 'tie', { behind: true });
    paint(S, [[25, 43], [48, 43], [48, 46.5], [25, 46.5]], 'tie', { over: 'WupvTLQN_skirt' });
    paint(S, [[32, 45], [37, 45], [38, 54], [34, 55], [31, 52]], 'tie', { over: 'WupvTLQN_skirt' });
  }
  if (cos && cos.cape === 'coat') {   // a long open coat: the sides of the torso, the sleeves, and tails to the knee
    XF = null;
    const cx = M.cx + M.at[0], R0 = bodyRows(S);
    eachPx(S, (j, x, y) => { if (('AD'.includes(S.P[j]) || ('Tv'.includes(S.P[j]) && Math.abs(x - cx) > 5)) && y > R0.chest - 1 && S.T[j] > 0) S.P[j] = 'cape'; });
    XF = BX;
    paint(S, [[20, 40], [27, 40], [26, 64], [13, 63]], 'cape', { over: 'LQMRKWup_' });
    paint(S, [[43, 40], [50, 39], [57, 61], [46, 63]], 'cape', { over: 'LQMRKWup_' });
    stroke(S, [[23, 44], [19, 62]], 2, 'cape'); stroke(S, [[47, 44], [51, 61]], 4, 'cape');
  }
  if (cos && cos.extra === 'scarf') {
    XF = HX; paint(S, [[30, 21], [44, 20], [46, 25], [41, 27], [33, 27], [29, 24]], 'scarf', { over: 'NTvdh_' });
    XF = BX; paint(S, [[25, 25], [30, 25], [26, 38], [20, 40], [18, 37]], 'scarf', { behind: true });
  }
  XF = HX;
  // hats
  const h = L.hat, H2 = (p, part = 'hat', o) => paint(S, p, part, o);
  if (h === 'cap') { H2([[29, 10], [29, 4], [33, 1], [42, 0], [47, 4], [48, 9]]); H2([[45, 7], [56, 7], [55, 10], [45, 10]], 'brim'); stroke(S, [[38, 0], [40, 8]], 2, 'hat'); stroke(S, [[33, 3], [35, 2]], 4, 'hat'); }
  if (h === 'beanie') { H2([[29, 11], [29, 4], [33, 0], [42, -1], [47, 3], [48, 11]]); for (let x = 30; x < 48; x += 2) stroke(S, [[x, 9], [x, 11]], 2, 'hat'); }
  if (h === 'fedora') { H2([[32, 5], [33, -4], [45, -4], [46, 5]]); H2([[25, 5], [53, 4], [52, 8], [26, 8]], 'brim'); stroke(S, [[33, 3], [45, 3]], 1, 'hat'); stroke(S, [[39, -4], [39, 0]], 2, 'hat'); }
  if (h === 'hard') { H2([[30, 8], [31, 2], [38, -2], [45, 1], [47, 8]]); H2([[27, 8], [52, 7], [52, 10], [27, 11]], 'brim'); }
  if (h === 'top') { H2([[33, 4], [33, -7], [45, -7], [45, 4]]); H2([[27, 4], [51, 3], [51, 7], [27, 7]], 'brim'); stroke(S, [[34, 1], [44, 1]], 1, 'hat'); stroke(S, [[35, -6], [35, 0]], 4, 'hat'); }
  if (h === 'hood' || h === 'ninja') H2([[27, 24], [27, 8], [31, 1], [39, -1], [47, 2], [49, 9], [48, 13], [44, 12], [36, 12], [34, 15], [34, 24]], 'hat', { over: 'hHNTvd_h2' });
  if (h === 'ninja') H2([[34, 18], [49, 17], [48, 22], [42, 24], [35, 24]], 'hat', { over: 'HfhNei_' });
  // masks
  const head = 'hHeifN_h2brow';
  if (m === 'ski' || m === 'lucha' || m === 'cowl') {
    const p = m === 'cowl' ? [[28, 18], [28, 6], [32, 2], [38, 1], [44, 2], [48, 6], [49, 11], [48, 15], [47, 18]] : HEADP.map(([x, y]) => [x + (x < 38 ? -1 : 1), y + (y < 12 ? -1 : 0)]);
    const part = cos ? 'mask' : 'ski';
    paint(S, p, part, { over: head + 'hat', ink: false });
    eyeHoles(S, k, part, m === 'cowl' ? 'eyes' : 'eyes');
    if (m === 'cowl') { paint(S, [[31, 6], [31, -3], [35, 4]], part); paint(S, [[38, 3], [42, -3], [43, 5]], part); }
    if (m === 'lucha') { paint(S, [[33, 13], [47, 12], [47, 14], [33, 15]], 'c2', { over: 'mask', ink: false }); paint(S, [[38, 4], [40, 4], [40, 11], [38, 11]], 'c2', { over: 'mask', ink: false }); }
  }
  if (cos && cos.suit === 'onesie' && m !== 'cowl') {
    paint(S, [[28, 21], [28, 6], [32, 2], [38, 1], [44, 2], [48, 6], [49, 11], [36, 12], [34, 15], [34, 21]], 'c1', { over: head, ink: false });
    paint(S, [[31, 6], [31, -3], [35, 4]], 'c1'); paint(S, [[38, 3], [42, -3], [43, 5]], 'c1');
  }
  if (m === 'bag') { paint(S, [[28, 0], [49, 0], [49, 25], [28, 25]], 'bag', { over: head + 'hat_' }); faceOn(S, k, 'bag', 'holes'); stroke(S, [[28, 3], [49, 3]], 2, 'bag'); }
  if (m === 'bucket') { paint(S, [[27, 16], [28, -1], [49, -1], [50, 16]], 'bucket', { over: head + 'hat_' }); stroke(S, [[28, 3], [49, 3]], 2, 'bucket'); stroke(S, [[27, 14], [50, 14]], 4, 'bucket'); }
  if (m === 'pumpkin') { paint(S, [[26, 14], [27, 5], [32, 0], [44, 0], [50, 5], [51, 14], [47, 23], [30, 23]], 'pumpkin', { over: head + 'hat_' }); for (const x of [32, 44]) stroke(S, [[x, 1], [x, 22]], 2, 'pumpkin'); paint(S, [[37, 1], [40, 1], [40, -4], [37, -4]], 'stem'); faceOn(S, k, 'pumpkin', 'jack'); }
  if (m === 'helmet') { paint(S, [[29, 23], [28, 9], [31, 2], [39, 0], [47, 2], [50, 8], [50, 21], [45, 23]], 'helmet', { over: head + 'hat_' }); faceOn(S, k, 'helmet', 'visor'); }
  if (m === 'sock') { paint(S, HEADP.map(([x, y]) => [x + (x < 38 ? -1 : 1), y + (y < 12 ? -1 : 0)]), 'sock', { over: head + 'hat_' }); paint(S, [[33, 4], [27, -2], [24, 1], [31, 6]], 'sock'); paint(S, [[27, 7], [50, 7], [50, 9], [27, 9]], 'sockS', { over: 'sock', ink: false }); faceOn(S, k, 'sock', 'dots'); }
  if (m === 'undies') paint(S, [[28, 11], [29, 3], [34, 0], [42, 0], [48, 3], [49, 11], [44, 9], [40, 8], [34, 9]], 'undies', { over: head });
  if (m === 'domino') faceOn(S, k, 'mask', 'domino');
  if (m === 'bandana') faceOn(S, k, 'mask', 'bandana');
  if (m === 'shades') faceOn(S, k, 'glass', 'shades');
  if (m === 'groucho') faceOn(S, k, 'nose', 'groucho');
  // costume extras
  XF = BX;
  if (cos && (cos.extra === 'pads' || cos.extra === 'spikes')) {
    for (const p of [[[41, 23], [45, 19], [51, 20], [52, 25], [46, 27]], [[20, 24], [23, 20], [29, 21], [29, 26], [23, 27]]]) {
      paint(S, p, 'pad', { over: 'TvdDAN_' });
      if (cos.extra === 'spikes') { const cx = Math.round(p[1][0] + 1); paint(S, [[cx - 2, p[1][1] + 1], [cx, p[1][1] - 6], [cx + 2, p[1][1] + 1]], 'spike', { behind: true }); }
    }
  }
  XF = HX;
  if (cos && cos.extra === 'antenna') for (const x of [35, 42]) { paint(S, [[x, 4], [x + 1, -3], [x + 2, -3], [x + 1, 4]], 'steel'); paint(S, [[x, -6], [x + 3, -6], [x + 3, -3], [x, -3]], 'c2'); }
  if (cos && cos.extra === 'goggles') { paint(S, [[28, 8], [49, 8], [49, 11], [28, 11]], 'goggle', { over: head + 'h2hat', tone: () => 1 }); for (const [x0, x1] of [[34, 38], [40, 45]]) paint(S, [[x0, 8], [x1, 8], [x1, 11], [x0, 11]], 'goggleL', { over: 'goggle', ink: false, tone: (x, y, has) => (!has(x - 1, y) || !has(x, y - 1) ? 4 : 3) }); }
  // held things, in the far fist
  XF = null;
  if (L.held) heldThing(S, L.held);
  // face details
  faceDetails(S, L, k);
  XF = null;
  return { S, cos, k };
}
// A weapon in the far (raised) fist, painted behind the fist so the hand closes over the grip.
// rod: a straight piece from (x0, y0) to (x1, y1), w0 wide at the start and w1 at the end.
function rod(S, x0, y0, x1, y1, w0, w1, part, o = {}) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const poly = [[x0 + nx * w0 / 2, y0 + ny * w0 / 2], [x1 + nx * w1 / 2, y1 + ny * w1 / 2], [x1 - nx * w1 / 2, y1 - ny * w1 / 2], [x0 - nx * w0 / 2, y0 - ny * w0 / 2]];
  paint(S, poly, part, Object.assign({ behind: true }, o));
}
function heldThing(S, what) {
  let gx = -1, gy = 999;   // the top of the far fist
  eachPx(S, (j, x, y) => { if (S.P[j] === 'G' && (y < gy || (y === gy && x > gx))) { gx = x; gy = y; } });
  if (gx < 0) return;
  const fx = gx - 2, fy = gy + 4;   // where the grip runs through the fist
  const edge = (x, y, has) => (!has(x - 1, y) || !has(x, y - 1) ? 4 : !has(x + 1, y) || !has(x, y + 1) ? 2 : 3);
  switch (what) {
    case 'bat':
      rod(S, fx - 1, fy + 9, fx, fy + 7, 4, 4, 'wood');
      rod(S, fx, fy + 8, fx + 10, fy - 19, 2.6, 5.2, 'wood');
      break;
    case 'pipe':
      rod(S, fx, fy + 9, fx + 6, fy - 21, 3, 3, 'steel');
      rod(S, fx + 4.6, fy - 14, fx + 5.2, fy - 17, 5, 5, 'steel', { behind: false, over: 'steel_', tone: () => 2 });
      break;
    case 'knife':
      rod(S, fx, fy + 4, fx + 3, fy - 3, 2.6, 2.6, 'grip');
      rod(S, fx + 0.8, fy - 4.4, fx + 5.4, fy - 2.2, 2, 2, 'brass');
      rod(S, fx + 3.2, fy - 3.4, fx + 9, fy - 15, 3.2, 0.8, 'steel', { tone: edge });
      break;
    case 'kunai':
      rod(S, fx + 1, fy + 3, fx + 3, fy - 3, 2.2, 2.2, 'grip');
      rod(S, fx + 3, fy - 3, fx + 7, fy - 13, 3.6, 0.6, 'steel', { tone: edge });
      break;
    case 'katana':
      rod(S, fx - 1, fy + 6, fx + 3, fy - 4, 2.4, 2.4, 'grip');
      rod(S, fx + 0.6, fy - 5.6, fx + 5.4, fy - 3, 2, 2, 'gold');
      rod(S, fx + 3, fy - 4, fx + 13, fy - 31, 2.6, 1.4, 'steel', { tone: edge });
      break;
    case 'cane':
      rod(S, fx - 2, fy + 9, fx + 6, fy - 19, 2, 2, 'cane');
      rod(S, fx + 5.5, fy - 18, fx + 7, fy - 22, 4, 4, 'gold');
      break;
    case 'hook':
      rod(S, fx, fy + 5, fx + 3, fy - 3, 3.2, 3.2, 'wood');
      for (const [a, b] of [[[fx + 3, fy - 3], [fx + 5, fy - 12]], [[fx + 5, fy - 12], [fx + 8, fy - 15]], [[fx + 8, fy - 15], [fx + 11, fy - 13]], [[fx + 11, fy - 13], [fx + 11, fy - 9]]]) rod(S, a[0], a[1], b[0], b[1], 2.2, 2.2, 'steel');
      break;
    case 'wrench':
      rod(S, fx, fy + 7, fx + 6, fy - 15, 3, 3, 'steel');
      rod(S, fx + 3, fy - 16, fx + 9, fy - 14, 4, 4, 'steel');
      rod(S, fx + 3.4, fy - 17, fx + 3, fy - 22, 2.4, 2.4, 'steel');
      rod(S, fx + 8.6, fy - 15.5, fx + 9.4, fy - 20, 2.4, 2.4, 'steel');
      break;
    case 'spray':
      paint(S, [[fx - 2, fy - 9], [fx + 4, fy - 9], [fx + 4, fy + 2], [fx - 2, fy + 2]], 'can', { behind: true });
      paint(S, [[fx - 1, fy - 12], [fx + 3, fy - 12], [fx + 3, fy - 9], [fx - 1, fy - 9]], 'cap', { behind: true });
      break;
    case 'chain': {
      // links swing down from the fist
      let px = fx + 1, py = fy + 5;
      for (let i = 0; i < 7; i++) {
        const t = (i + 1) / 7, nx = fx + 1 + t * 11, ny = fy + 5 + Math.sin(t * 2.6) * 13;
        rod(S, px, py, nx, ny, i % 2 ? 1.6 : 2.8, i % 2 ? 1.6 : 2.8, 'steel');
        px = nx; py = ny;
      }
      break;
    }
  }
}
// Things drawn on the face, placed from the template's own eye, mouth and chin positions (template coordinates).
function faceOn(S, k, part, what) {
  const M = META[k], [ax, ay] = M.at, save = XF; XF = null;
  const [[e0x, e0y], [e1x, e1y]] = M.eyes.map(([x, y]) => [x + ax, y + ay]);
  const ey = Math.round((e0y + e1y) / 2), [mx, my] = [M.mouth[0] + ax, M.mouth[1] + ay], chin = M.chin + ay;
  const R = (x0, y0, x1, y1, p, o) => paint(S, [[x0, y0], [x1 + 1, y0], [x1 + 1, y1 + 1], [x0, y1 + 1]], p || part, o);
  const set = (x, y, p, t) => { const j = jOf(x, y); if (j >= 0 && S.P[j]) { S.P[j] = p; S.T[j] = t; } };
  if (what === 'eyes') for (const [x, y] of [[e0x, e0y], [e1x, e1y]]) { set(x - 1, y, 'e', 4); set(x, y, 'i', 2); set(x + 1, y, 'e', 3); set(x - 1, y + 1, part, 0); set(x, y + 1, part, 0); }
  if (what === 'domino') { R(e0x - 4, ey - 2, e1x + 3, ey + 2, part, { over: 'Hfh2brow', ink: false, tone: (x, y, has) => (!has(x, y - 1) ? 4 : !has(x, y + 1) ? 2 : 3) }); }
  if (what === 'bandana') { R(e0x - 6, ey + 4, e1x + 4, chin + 1, part, { over: 'HfNh2', tone: clothTone(2) }); paint(S, [[e0x - 8, ey + 5], [e0x - 4, ey + 5], [e0x - 5, chin + 6], [e0x - 9, chin + 5]], part, { behind: true }); }
  if (what === 'shades') { R(e0x - 3, ey - 1, e1x + 2, ey + 1, 'glass', { over: 'Hefih2brow', ink: false, tone: (x, y) => (y === ey - 1 && (x === e0x - 1 || x === e1x)) ? 4 : 1 }); }
  if (what === 'groucho') {
    for (const ex of [e0x, e1x]) { R(ex - 2, ey - 1, ex + 1, ey - 1, 'f', { over: 'Hefih2brow', ink: false, tone: () => 0 }); R(ex - 2, ey + 1, ex + 1, ey + 1, 'f', { over: 'Hefih2brow', ink: false, tone: () => 0 }); set(ex - 2, ey, 'f', 0); set(ex + 1, ey, 'f', 0); }
    R(e1x + 1, ey + 2, e1x + 4, ey + 4, 'nose'); R(mx - 3, my - 1, mx + 2, my, 'h2', { over: 'Hf', tone: () => 1 });
  }
  if (what === 'holes') { for (const ex of [e0x, e1x]) { set(ex, ey, 'bag', 0); set(ex + 1, ey, 'bag', 0); } for (let x = mx - 3; x <= mx + 1; x++) set(x, my, 'bag', 1); }
  if (what === 'jack') {
    for (const ex of [e0x, e1x]) { set(ex - 1, ey, 'glow', 4); set(ex, ey, 'glow', 4); set(ex + 1, ey, 'glow', 4); set(ex, ey - 1, 'glow', 4); }
    for (let x = mx - 5; x <= mx + 3; x++) { set(x, my, 'glow', 4); if (x % 2) set(x, my + 1, 'glow', 4); }
  }
  if (what === 'visor') R(e0x - 3, ey - 3, e1x + 5, ey + 3, 'visor', { over: 'helmet', ink: false, tone: (x, y, has) => (!has(x, y - 1) ? 4 : !has(x + 1, y) ? 1 : 2) });
  if (what === 'dots') for (const ex of [e0x, e1x]) set(ex, ey, 'sock', 0);
  XF = save;
}
function eyeHoles(S, k, part) { faceOn(S, k, part, 'eyes'); }
function faceDetails(S, L, k) {
  const M = META[k]; if (!M.eyes) return;
  const [ax, ay] = M.at, save = XF; XF = null;
  const isFace = (x, y) => { const j = jOf(x, y); return j >= 0 && 'Hf'.includes(S.P[j]) && S.P[j] !== ''; };
  const put = (x, y, p, t) => { if (isFace(x, y)) { const j = jOf(x, y); S.P[j] = p; S.T[j] = t; } };
  const [mx, my] = [M.mouth[0] + ax, M.mouth[1] + ay], chin = M.chin + ay, ey = Math.round((M.eyes[0][1] + M.eyes[1][1]) / 2) + ay;
  const x0 = M.eyes[0][0] + ax - 6, x1 = M.eyes[1][0] + ax + 4;
  if (L.beard) for (let y = my - 2; y <= chin + 1; y++) for (let x = x0; x <= x1; x++) if (y >= my || x < x0 + 4) put(x, y, 'h2', y >= chin ? 2 : 3);
  if (L.stache) for (let x = mx - 3; x <= mx + 1; x++) put(x, my - 1, 'h2', 1);
  if (L.scar) { const sx = M.eyes[1][0] + ax; for (let i = -2; i <= 3; i++) put(sx + (i > 0 ? 1 : 0), ey + i, 'H', 1); }
  XF = save;
}

// ---------- the battle view: head and shoulders from behind ----------
// The back of the head in old back-view coordinates (the head spans about x 31-48, y 1-21), for masks.
const HEADB = [[31, 9], [32, 4], [36, 1], [41, 1], [46, 3], [48, 7], [48, 12], [47, 17], [44, 20], [39, 21], [34, 20], [31, 16]];
// The combat back view breathes in three frames: the hair above the crown and the ends below the jaw
// swing one pixel to one side, then the other (template rows; the head itself never moves or changes).
let HAIR_SWAY = null;
function backGrid(L, cos, pose, frame = 0) {
  const k = L.fig === 'fem' ? 'bf' : 'bm', M = META[k];
  // room on the right for the punching arm (the sprite stays anchored on the bust)
  useGrid(M.grid[0] + BACK_REACH, M.grid[1]);
  const S = tplGrid(k), HX = xfOf(k, 'hxf'), [ax, ay] = M.at;
  const m = cos ? cos.mask : (L.mask || 'none'), top = L.top || 'tee';
  const hood = []; eachPx(S, (j) => { if (S.P[j] === 'd') hood.push(j); });
  dressLayers(S, L, cos, k);
  if (!cos ? !['hoodie', 'vest', 'jacket', 'flannel', 'shearling'].includes(top) : !['armor', 'tactical'].includes(cos.suit)) flattenHood(S, hood);
  if (!cos && top === 'tank') eachPx(S, (j, x, y) => { const dx = Math.abs(x - (M.cx + ax)); if (S.P[j] === 'T' && y < ay + 34 && (dx > 7 || (dx < 4 && y < ay + 31))) { S.P[j] = 'N'; if (S.T[j] > 0) S.T[j] = Math.max(2, S.T[j]); } });
  const hid = hairHidden(L, cos), style = hid ? 'none' : hairOf(L);
  const own = k === 'bm' ? 'messy' : 'ponytail';
  // old back-view shapes were drawn for a head one pixel left and two down of HEADB (HEADS below)
  const XB = HX; XF = XB;
  const HEADS = HEADB.map(([x, y]) => [x - 1, y + 2]);
  if (style !== own || (HAIRTPL[style] && HAIRTPL[style][k])) {
    const d = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    HAIR_SWAY = d ? (y) => (y < 3 || y > 24 ? d : 0) : null;
    styleHair(S, k, style);
    HAIR_SWAY = null;
    XF = XB;
  }
  XF = XB;
  // a cape hangs from the shoulders, with the suit's collar at the neck
  if (cos && cos.cape === 'collar') { XF = null; for (const p of [[[ax + 23, ay + 26], [ax + 22, ay + 13], [ax + 26, ay + 16], [ax + 27, ay + 26]], [[ax + 3, ay + 26], [ax + 4, ay + 14], [ax + 8, ay + 17], [ax + 8, ay + 26]]]) paint(S, p, 'cape', { behind: true, tone: clothTone(2) }); XF = XB; }
  if (cos && cos.cape !== 'none') {
    XF = null;
    paint(S, [[ax - 1, ay + 30], [ax + 4, ay + 27], [ax + 26, ay + 27], [ax + 32, ay + 31], [ax + 33, ay + 45], [ax - 2, ay + 45]], 'cape', { over: 'Tvd', tone: clothTone(3) });
    for (const [x0, x1] of [[9, 7], [16, 16], [23, 25]]) stroke(S, [[ax + x0, ay + 31], [ax + x1, ay + 44]], 2, 'cape');
    for (const [x0, x1] of [[11, 10], [18, 19]]) stroke(S, [[ax + x0, ay + 32], [ax + x1, ay + 44]], 4, 'cape');
    XF = XB;
  }
  if (cos && cos.extra === 'scarf') { XF = null; paint(S, [[ax + 7, ay + 25], [ax + 24, ay + 24], [ax + 25, ay + 29], [ax + 6, ay + 30]], 'scarf', { over: 'NTvdhH_cape' }); paint(S, [[ax + 8, ay + 28], [ax + 13, ay + 28], [ax + 11, ay + 40], [ax + 6, ay + 39]], 'scarf', { over: 'Tvdcape' }); XF = XB; }
  // hats
  const h = L.hat, HB = (p, part = 'hat', o) => paint(S, p, part, o);
  if (h === 'cap') { HB([[30, 10], [31, 3], [35, 0], [42, 0], [47, 3], [48, 10]]); HB([[47, 7], [53, 7], [53, 10], [47, 10]], 'brim'); stroke(S, [[36, 9], [41, 9]], 1, 'hat'); stroke(S, [[39, 0], [39, 8]], 2, 'hat'); }
  if (h === 'beanie') { HB([[30, 11], [30, 4], [34, 0], [43, -1], [47, 3], [48, 11]]); for (let x = 31; x < 48; x += 2) stroke(S, [[x, 9], [x, 11]], 2, 'hat'); }
  if (h === 'fedora') { HB([[32, 5], [33, -4], [45, -4], [46, 5]]); HB([[25, 6], [53, 5], [52, 9], [26, 9]], 'brim'); stroke(S, [[33, 3], [45, 3]], 1, 'hat'); }
  if (h === 'hard') { HB([[30, 8], [31, 2], [38, -2], [45, 1], [47, 8]]); HB([[27, 8], [52, 7], [52, 10], [27, 11]], 'brim'); stroke(S, [[38, -1], [38, 7]], 4, 'hat'); }
  if (h === 'top') { HB([[33, 4], [33, -7], [45, -7], [45, 4]]); HB([[27, 4], [51, 3], [51, 7], [27, 7]], 'brim'); stroke(S, [[34, 1], [44, 1]], 1, 'hat'); }
  if (h === 'hood' || h === 'ninja') { HB([[28, 24], [27, 8], [31, 0], [39, -2], [47, 0], [51, 7], [51, 18], [47, 25]], 'hat', { over: 'hHN_vdT' }); stroke(S, [[39, -1], [38, 23]], 2, 'hat'); }
  // masks
  const head = 'HhNh2hat';
  const HEADM = HEADS.map(([x, y]) => [x + (x < 38 ? -1 : 1), y + (y < 11 ? -1 : 1)]);
  if (m === 'ski' || m === 'lucha' || m === 'cowl' || (cos && cos.suit === 'onesie')) {
    const part = cos ? (cos.suit === 'onesie' && m !== 'cowl' ? 'c1' : 'mask') : 'ski';
    paint(S, HEADM, part, { over: head + '_' });
    if (m === 'lucha') for (let y = 4; y <= 17; y += 3) { stroke(S, [[37, y], [41, y + 2]], 0, 'mask'); stroke(S, [[41, y], [37, y + 2]], 0, 'mask'); }
    if (m === 'cowl' || (cos && cos.suit === 'onesie')) { paint(S, [[32, 5], [31, -4], [36, 3]], part); paint(S, [[42, 3], [46, -4], [47, 5]], part); }
    if (m === 'ski') stroke(S, [[31, 18], [47, 18]], 2, part);
  }
  if (m === 'domino') { paint(S, [[30, 11], [48, 10], [48, 12], [30, 13]], 'mask', { over: head }); paint(S, [[30, 11], [26, 14], [27, 16], [31, 13]], 'mask'); }
  if (m === 'bandana') { paint(S, [[30, 16], [48, 15], [48, 18], [30, 19]], 'mask', { over: head }); paint(S, [[33, 18], [37, 18], [36, 26], [32, 25]], 'mask'); }
  if (m === 'shades') stroke(S, [[45, 11], [49, 11]], 1, 'H');
  if (m === 'bag') { paint(S, [[29, 1], [49, 1], [49, 24], [29, 24]], 'bag', { over: head + '_' }); stroke(S, [[33, 1], [32, 23]], 2, 'bag'); stroke(S, [[45, 1], [46, 23]], 2, 'bag'); stroke(S, [[29, 20], [49, 20]], 2, 'bag'); }
  if (m === 'bucket') { paint(S, [[28, 16], [29, 0], [48, 0], [49, 16]], 'bucket', { over: head + '_' }); stroke(S, [[29, 4], [48, 4]], 2, 'bucket'); stroke(S, [[28, 14], [49, 14]], 4, 'bucket'); }
  if (m === 'pumpkin') { paint(S, [[27, 14], [28, 6], [32, 1], [44, 1], [49, 6], [50, 14], [47, 22], [30, 22]], 'pumpkin', { over: head + '_' }); for (const x of [33, 38, 44]) stroke(S, [[x, 2], [x + (x - 38) * 0.2, 21]], 2, 'pumpkin'); paint(S, [[37, 2], [40, 2], [40, -3], [37, -3]], 'stem'); }
  if (m === 'helmet') { paint(S, [[30, 22], [29, 9], [32, 3], [39, 1], [46, 3], [49, 8], [49, 20], [45, 22]], 'helmet', { over: head + '_' }); stroke(S, [[38, 2], [38, 21]], 4, 'helmet'); stroke(S, [[40, 2], [40, 21]], 2, 'helmet'); }
  if (m === 'sock') { paint(S, HEADM, 'sock', { over: head + '_' }); paint(S, [[33, 4], [27, -2], [24, 1], [31, 6]], 'sock'); paint(S, [[28, 8], [50, 8], [50, 10], [28, 10]], 'sockS', { over: 'sock', ink: false }); }
  if (m === 'undies') paint(S, [[29, 11], [30, 4], [34, 1], [42, 1], [47, 4], [48, 11], [44, 9], [40, 8], [34, 9]], 'undies', { over: head });
  if (cos && cos.extra === 'antenna') for (const x of [35, 42]) { paint(S, [[x, 4], [x + 1, -3], [x + 2, -3], [x + 1, 4]], 'steel'); paint(S, [[x, -6], [x + 3, -6], [x + 3, -3], [x, -3]], 'c2'); }
  if (cos && cos.extra === 'goggles') paint(S, [[30, 8], [48, 7], [48, 10], [30, 11]], 'goggle', { over: head + 'h2hat', tone: () => 1 });
  XF = null;
  if (cos && (cos.extra === 'pads' || cos.extra === 'spikes')) {
    for (const [px, py, s] of [[ax + 1, ay + 29, -1], [ax + 27, ay + 29, 1]]) {
      paint(S, [[px - 5, py + 4], [px - 4, py - 1], [px + 1, py - 3], [px + 5, py - 1], [px + 6, py + 4]], 'pad', { over: 'TvdN_cape' });
      if (cos.extra === 'spikes') paint(S, [[px - 2, py - 2], [px + s * 2, py - 9], [px + 2, py - 2]], 'spike', { behind: true });
    }
  }
  if (BACK_ARM[pose]) backArm(S, BACK_ARM[pose]);
  return { S, cos, k };
}
// A shirt seen from behind has no hood: each former hood pixel takes the shade of the cloth below it,
// so the body's folds simply carry on up to the collar. The outline stays.
function flattenHood(S, hood) {
  // a plain back: lit along the left edge, shaded along the right edge and under the collar, flat in between
  const cloth = (j) => j >= 0 && 'Tvd'.includes(S.P[j]);
  eachPx(S, (j, x, y) => {
    if (!cloth(j) || S.T[j] === 0) return;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const n = jOf(x + dx, y + dy); return n < 0 || !S.P[n]; })) return;
    let dl = 0, dr = 0;
    while (dl < 60 && cloth(jOf(x - dl - 1, y))) dl++;
    while (dr < 60 && cloth(jOf(x + dr + 1, y))) dr++;
    const f = dl / (dl + dr);
    let t = f < 0.14 || dl <= 1 ? 4 : f > 0.9 ? 1 : f > 0.68 ? 2 : 3;
    const up = jOf(x, y - 1), up2 = jOf(x, y - 2);
    if ((up >= 0 && S.P[up] && !cloth(up)) || (up2 >= 0 && S.P[up2] && !cloth(up2))) t = 2;   // shadow under the hair and neck
    S.T[j] = t;
  });
}
// The battle back view throws a punch in three frames: wind-up (fist cocked by the shoulder),
// strike (arm thrown out toward the enemy, up and to the right) and recover. Grid coordinates.
const BACK_REACH = 20;
const BACK_ARM = {
  wind: { sh: [32, 43], el: [37, 55], fi: [41, 41], face: 'up' },
  strike: { sh: [31, 41], el: [43, 36], fi: [55, 30], face: 'right' },
  recover: { sh: [32, 44], el: [38, 56], fi: [43, 44], face: 'up' },
};
const BACK_FIST = (p) => !p ? null : typeof HERO_FIST !== 'undefined' && HERO_FIST[p] ? [HERO_FIST[p][0] - BACK_ANCHOR_X, HERO_FIST[p][1] - META.bm.grid[1]] : [(BACK_ARM[p].fi[0] - BACK_ANCHOR_X), BACK_ARM[p].fi[1] - META.bm.grid[1]];
const BACK_ANCHOR_X = 21;
function limb(S, a, b, w, part) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2;
  return paint(S, [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], part);
}
function backArm(S, A) {
  const { sh, el, fi } = A, [fx, fy] = fi;
  limb(S, sh, el, 8, 'D');
  // the forearm stops short of the fist's centre so the fist stays a clean round shape
  const k = 4 / Math.hypot(fi[0] - el[0], fi[1] - el[1]);
  limb(S, el, [fi[0] + (el[0] - fi[0]) * k, fi[1] + (el[1] - fi[1]) * k], 6, 'B');
  paint(S, [[fx - 4, fy - 5], [fx + 3, fy - 5], [fx + 5, fy - 3], [fx + 5, fy + 3], [fx + 3, fy + 5], [fx - 4, fy + 5], [fx - 5, fy + 3], [fx - 5, fy - 3]], 'G');
  if (A.face === 'right') {   // curled fingers face the enemy, thumb wraps underneath
    for (const y of [fy - 2, fy, fy + 2]) stroke(S, [[fx + 2, y], [fx + 4, y]], 2, 'G');
    stroke(S, [[fx - 3, fy + 3], [fx + 1, fy + 3]], 2, 'G');
  } else {                    // knuckles on top, thumb across the front
    for (const x of [fx - 2, fx, fx + 2]) stroke(S, [[x, fy - 4], [x, fy - 2]], 2, 'G');
    stroke(S, [[fx - 3, fy + 1], [fx + 2, fy + 1]], 2, 'G');
  }
}

// ---------- portraits ----------
function portraitGrid(L, cos) {
  const k = L.fig === 'fem' ? 'pf' : 'pm', M = META[k];
  useGrid(M.grid[0], M.grid[1]);
  const S = tplGrid(k), HX = xfOf(k, 'hxf');
  const m = cos ? cos.mask : (L.mask || 'none');
  dressLayers(S, L, cos, k);
  const hid = hairHidden(L, cos), style = hid ? 'none' : hairOf(L);
  styleHair(S, k, style);
  XF = HX;
  if (cos && cos.cape !== 'none') { XF = null; eachPx(S, (j) => { if (S.P[j] === 'v') S.P[j] = 'cape'; }); XF = HX; }
  if (cos && cos.extra === 'scarf') paint(S, [[29, 21], [46, 20], [48, 26], [28, 27]], 'scarf', { over: 'NTvdhcape' });
  const h = L.hat, H2 = (p, part = 'hat', o) => paint(S, p, part, o);
  if (h === 'cap') { H2([[29, 10], [29, 4], [33, 1], [42, 0], [47, 4], [48, 9]]); H2([[45, 7], [56, 7], [55, 10], [45, 10]], 'brim'); stroke(S, [[38, 0], [40, 8]], 2, 'hat'); }
  if (h === 'beanie') { H2([[29, 11], [29, 4], [33, 0], [42, -1], [47, 3], [48, 11]]); for (let x = 30; x < 48; x += 2) stroke(S, [[x, 9], [x, 11]], 2, 'hat'); }
  if (h === 'fedora') { H2([[32, 5], [33, -4], [45, -4], [46, 5]]); H2([[24, 5], [54, 4], [53, 8], [25, 8]], 'brim'); stroke(S, [[33, 3], [45, 3]], 1, 'hat'); }
  if (h === 'hard') { H2([[30, 8], [31, 2], [38, -2], [45, 1], [47, 8]]); H2([[27, 8], [52, 7], [52, 10], [27, 11]], 'brim'); }
  if (h === 'top') { H2([[33, 4], [33, -7], [45, -7], [45, 4]]); H2([[27, 4], [51, 3], [51, 7], [27, 7]], 'brim'); stroke(S, [[34, 1], [44, 1]], 1, 'hat'); }
  if (h === 'hood' || h === 'ninja') H2([[26, 30], [26, 8], [31, 0], [39, -2], [47, 1], [50, 9], [49, 13], [44, 12], [36, 12], [34, 16], [34, 30]], 'hat', { over: 'hHNTvd_h2' });
  if (h === 'ninja') H2([[34, 18], [50, 17], [49, 23], [42, 26], [35, 26]], 'hat', { over: 'HfhNei_' });
  const head = 'hHeifN_h2brow';
  if (m === 'ski' || m === 'lucha' || m === 'cowl') {
    const part = cos ? 'mask' : 'ski';
    paint(S, m === 'cowl' ? [[27, 18], [27, 5], [32, 1], [38, 0], [44, 1], [49, 5], [50, 11], [49, 15], [48, 18]] : HEADP.map(([x, y]) => [x + (x < 38 ? -2 : 2), y + (y < 12 ? -1 : 1)]), part, { over: head + 'hat', ink: false });
    faceOn(S, k, part, 'eyes');
    if (m === 'cowl') { paint(S, [[31, 6], [31, -3], [35, 4]], part); paint(S, [[38, 3], [42, -3], [43, 5]], part); }
    if (m === 'lucha') { paint(S, [[33, 13], [48, 12], [48, 14], [33, 15]], 'c2', { over: 'mask', ink: false }); }
  }
  if (cos && cos.suit === 'onesie' && m !== 'cowl') { paint(S, [[27, 22], [27, 6], [32, 1], [38, 0], [44, 1], [49, 6], [50, 11], [36, 12], [34, 15], [34, 22]], 'c1', { over: head, ink: false }); paint(S, [[31, 6], [31, -3], [35, 4]], 'c1'); paint(S, [[38, 3], [42, -3], [43, 5]], 'c1'); }
  if (m === 'bag') { paint(S, [[27, -1], [50, -1], [50, 26], [27, 26]], 'bag', { over: head + 'hat_' }); faceOn(S, k, 'bag', 'holes'); }
  if (m === 'bucket') { paint(S, [[26, 16], [27, -2], [50, -2], [51, 16]], 'bucket', { over: head + 'hat_' }); stroke(S, [[27, 3], [50, 3]], 2, 'bucket'); }
  if (m === 'pumpkin') { paint(S, [[25, 14], [26, 4], [32, -1], [44, -1], [51, 4], [52, 14], [48, 24], [29, 24]], 'pumpkin', { over: head + 'hat_' }); faceOn(S, k, 'pumpkin', 'jack'); }
  if (m === 'helmet') { paint(S, [[28, 24], [27, 8], [31, 1], [39, -1], [48, 1], [51, 8], [51, 22], [46, 24]], 'helmet', { over: head + 'hat_' }); faceOn(S, k, 'helmet', 'visor'); }
  if (m === 'sock') { paint(S, HEADP.map(([x, y]) => [x + (x < 38 ? -2 : 2), y + (y < 12 ? -1 : 1)]), 'sock', { over: head + 'hat_' }); paint(S, [[27, 7], [51, 7], [51, 9], [27, 9]], 'sockS', { over: 'sock', ink: false }); faceOn(S, k, 'sock', 'dots'); }
  if (m === 'undies') paint(S, [[27, 11], [28, 3], [34, -1], [42, -1], [49, 3], [50, 11], [44, 9], [40, 8], [34, 9]], 'undies', { over: head });
  if (m === 'domino') faceOn(S, k, 'mask', 'domino');
  if (m === 'bandana') faceOn(S, k, 'mask', 'bandana');
  if (m === 'shades') faceOn(S, k, 'glass', 'shades');
  if (m === 'groucho') faceOn(S, k, 'nose', 'groucho');
  if (cos && cos.extra === 'goggles') paint(S, [[27, 8], [50, 8], [50, 11], [27, 11]], 'goggle', { over: head + 'h2hat', tone: () => 1 });
  if (cos && cos.extra === 'antenna') for (const x of [35, 42]) { paint(S, [[x, 4], [x + 1, -3], [x + 2, -3], [x + 1, 4]], 'steel'); paint(S, [[x, -6], [x + 3, -6], [x + 3, -3], [x, -3]], 'c2'); }
  faceDetails(S, L, k);
  XF = null;
  return { S, cos, k };
}

// Which colour (palette key) each part wears.
function dressRule(L, cos, k, F) {
  const top = L.top || 'tee', bot = L.bottom || 'jeans', M = META[k], [ax, ay] = M.at;
  const knee = M.knee !== undefined ? M.knee + ay : 999;
  const plaid = (x, y) => (x % 5 === 0 || y % 5 === 0 ? 'plaid' : 'shirt');
  if (!cos) return (p, x, y) => {
    switch (p) {
      case 'H': case 'N': case 'C': case 'G': case 'K': return 'skin';
      case 'e': return 'white';
      case 'i': return 'iris';
      case 'h': case 'h2': return 'hair';
      case 'T': return top === 'jacket' || top === 'flannel' || top === 'shearling' ? 'under' : 'shirt';
      case 'v': case 'd': case 'hood': return top === 'flannel' ? plaid(x, y) : top === 'shearling' && p === 'd' ? 'fleece' : 'shirt';
      case 'A': case 'D': return top === 'tank' || top === 'vest' ? 'skin' : top === 'flannel' ? plaid(x, y) : 'shirt';
      case 'B': case 'F': case 'y': return top === 'long' ? 'shirt' : 'skin';
      case 'tie': return x % 4 === 0 || y % 4 === 0 ? 'tieD' : 'tie';
      case 'W': return 'belt';
      case 'u': return 'brass';
      case 'p': return 'pouch';
      case 'L': case 'Q': case 'M': case 'R': return bot === 'jeans' || bot === 'cargo' ? 'pants' : 'skin';
      case 'shorts': return 'pants';
      case 'O': case 'S': return 'shoes';
      case 'o': return 'sole';
      case 'skirt': return 'pants';
      case 'goggleL': return 'goggle';
    }
    return p;
  };
  const suit = cos.suit === 'tactical' ? 'tact' : 'c1';
  const cx = (M.cx || 31) + ax, cy = (M.chestY || 38) + ay;
  const pat = (p, x, y) => {
    if (cos.suit === 'tracksuit' && 'LMQR'.includes(p) && F.edge(x, y, p)) return 'white';
    if (cos.suit === 'armor' && p === 'T' && y % 6 === 0) return 'c2';
    switch (cos.pat) {
      case 'vee': if ('Tv'.includes(p)) { const dx = Math.abs(x - cx); if (dx < 12 && Math.abs(y - (cy - 9) - (11 - dx) * 0.9) < 1.6) return 'c2'; } break;
      case 'chest': if ('TvAD'.includes(p) && y < cy + 3) return 'c2'; break;
      case 'panels': if ('ADMR'.includes(p) || (p === 'T' && Math.abs(x - cx) > 8)) return 'c2'; break;
      case 'sides': if ('Tv'.includes(p) && Math.abs(x - cx) > 9) return 'c2'; if ('LMQR'.includes(p) && F.edge(x, y, p)) return 'c2'; break;
      case 'chevron': if (p === 'T' && Math.abs(y - cy + 6 - Math.abs(x - cx) * 0.6) < 1.5) return 'c2'; break;
      case 'split': if (x < cx) return 'c2'; break;
      case 'bolt': if (p === 'T') { const zz = Math.abs(((y + 40) % 8) - 4); if (Math.abs(x - cx + 3 - zz - (y - cy) * 0.3) < 1.2) return 'c2'; } break;
    }
    return suit;
  };
  return (p, x, y) => {
    switch (p) {
      case 'H': return 'skin';
      case 'e': return 'white';
      case 'i': return 'iris';
      case 'h': case 'h2': return 'hair';
      case 'N': return 'skin';
      case 'v': case 'd': return cos.suit === 'tactical' ? 'pouch' : cos.suit === 'armor' ? 'c2' : pat('T', x, y);
      case 'W': return cos.belt === 'none' ? suit : 'cbelt';
      case 'u': return cos.belt === 'champion' ? 'gold' : cos.belt === 'none' ? suit : 'steel';
      case 'p': return cos.belt === 'utility' ? 'pouch' : suit;
      case 'C': case 'G': return cos.suit === 'onesie' ? 'c1' : cos.gloves === 'none' ? 'skin' : 'c2';
      case 'y': return 'c2';
      case 'B': case 'F': if (cos.gloves === 'long') return 'c2'; break;
      case 'O': case 'S': return cos.suit === 'onesie' ? 'c1' : cos.boots === 'none' ? 'shoes' : 'c2';
      case 'o': return cos.boots === 'none' ? 'sole' : cos.suit === 'onesie' ? 'c1' : 'c2';
      case 'K': return cos.boots === 'none' ? suit : 'c2';
      case 'M': case 'R': if (cos.boots === 'tall' && y >= knee + 5) return 'c2'; break;
      case 'L': case 'Q': if (cos.briefs && y <= xfOf(k, 'bxf')[3] + 52 * xfOf(k, 'bxf')[1]) return 'briefs'; break;
      case 'goggleL': return 'goggle';
    }
    if ('TADBFLMQR'.includes(p)) return pat(p, x, y);
    return p;
  };
}

function renderFigure(L, view, pose, frame) {
  const cos = L.outfit === 'costume' && L.cos ? L.cos : null;
  const r = view === 'qb' ? backGrid(L, cos, pose, frame) : view === 'portrait' ? portraitGrid(L, cos) : frontGrid(L, cos, pose);
  const { S, k } = r, M = META[k];
  const pal = palette(L, cos);
  const img = gridImage(S, k, L, cos), set = (j, c) => { const d = img.data; d[j * 4] = c[0]; d[j * 4 + 1] = c[1]; d[j * 4 + 2] = c[2]; d[j * 4 + 3] = 255; };
  // chest emblem (the stance only)
  if (cos && cos.emblem !== 'none' && view !== 'qb' && view !== 'portrait' && cos.suit !== 'tactical') {
    const g = EMB[cos.emblem], R = ramp(cos.emblem === 'chili' ? '#ff3a2a' : pal.c2), x0 = M.cx + M.at[0] - Math.floor(g[0].length / 2) + 1, y0 = M.chestY + M.at[1] - 3;
    g.forEach((row, r2) => [...row].forEach((ch, c) => { if (ch !== '#') return; const j = jOf(x0 + c, y0 + r2); if (j >= 0 && S.P[j] === 'T' && S.T[j] > 0) set(j, R[c === row.length - 1 ? 2 : 3]); }));
  }
  return img;
}
// A part grid coloured with a look's palettes, with the ink outline around it.
function gridImage(S, k, L, cos) {
  const pal = palette(L, cos);
  const same = (x, y, p) => { const j = jOf(x, y); return j >= 0 && S.P[j] === p; };
  const F = { edge: (x, y, p) => !same(x + 1, y, p) || !same(x + 2, y, p) };
  const dress = dressRule(L, cos, k, F);
  const img = new ImageData(GW, GH), d = img.data;
  const set = (j, c) => { d[j * 4] = c[0]; d[j * 4 + 1] = c[1]; d[j * 4 + 2] = c[2]; d[j * 4 + 3] = 255; };
  for (let j = 0; j < N_PX; j++) {
    const p = S.P[j], x = j % GW, y = Math.floor(j / GW);
    if (!p) {
      for (const n of [x > 0 ? j - 1 : -1, x < GW - 1 ? j + 1 : -1, j - GW, j + GW]) if (n >= 0 && n < N_PX && S.P[n]) { set(j, INK); break; }
      continue;
    }
    const t = S.T[j];
    if (t === 0 || p === 'f') { set(j, INK); continue; }
    const key = p === 'stub' ? 'stub' : dress(p, x, y);
    set(j, ramp(pal[key] || '#ff00ff')[t]);
  }
  return img;
}
// The hero's head: the traced head, hair, hat and mask for a view, everything below them taken away.
// which: 'fight' (three-quarter, from the stance), 'portrait', 'battle' or 'back' (from behind).
const HEAD_KEEP = new Set(['h', 'H', 'e', 'i', 'f', 'h2', 'stub', 'brow', 'hat', 'brim', 'mask', 'ski', 'bag', 'sock', 'sockS', 'bucket', 'pumpkin', 'stem', 'glass', 'fakenose', 'undies', 'helmet', 'visor', 'goggle', 'nose', 'glow', 'heart']);
const HEAD_DROP = new Set(['T', 'v', 'd', 'N', 'A', 'B', 'C', 'D', 'F', 'G', 'y', 'W', 'u', 'p', 'L', 'M', 'Q', 'R', 'K', 'O', 'S', 'o', 'cape', 'scarf', 'pad', 'spike', 'held', 'skirt', 'shorts', 'pouch', 'tie', 'tieD', 'plaid', 'fleece', 'cbelt', 'tact']);
function headLayer(L0, which, frame) {
  // an outfit colour left 'as drawn' is the sheet's own; the head only needs some real colour for it
  const asDrawn = (v, role, dflt) => v && v !== 'orig' ? v : (typeof heroRoleHex === 'function' && heroRoleHex(L0, role)) || dflt;
  const L = Object.assign({}, L0, { shirt: asDrawn(L0.shirt, 't', '#e23b3b'), under: asDrawn(L0.under, 'u', '#efe4cc'), pants: asDrawn(L0.pants, 'p', '#2a4d8f'), shoes: asDrawn(L0.shoes, 'f', '#2a2a30') });
  if (L0.cos) { const c = L0.cos, c1 = asDrawn(c.c1, 'a', '#25252e'), c2 = asDrawn(c.c2, 'b', '#f5c400'); L.cos = Object.assign({}, c, { c1, c2, c3: asDrawn(c.c3, 'c', c2), capeC: asDrawn(c.capeC, 'c', c2), briefsC: asDrawn(c.briefsC, 'b', c2), maskC: asDrawn(c.maskC, 'b', c2) }); }
  const cos = L.outfit === 'costume' && L.cos ? L.cos : null;
  const r = which === 'fight' ? frontGrid(L, cos, 'guard') : which === 'portrait' ? portraitGrid(L, cos) : backGrid(L, cos, 'guard', which === 'battle' ? frame || 0 : 0);
  const { S, k } = r, M = META[k], G = HEAD[k], chin = G.chin + M.at[1];
  const gone = [];
  eachPx(S, (j, x, y) => {
    const p = S.P[j]; if (!p) return;
    if (HEAD_KEEP.has(p) || (y <= chin && !HEAD_DROP.has(p))) return;
    if ('ABCDFGy'.includes(p)) gone.push(j);
    S.P[j] = ''; S.T[j] = 0;
  });
  // where the old fists covered the hair, let the hair beside them close over the gap
  for (let pass = 0; pass < 4; pass++) for (const j of gone) {
    if (S.P[j]) continue;
    const x = j % GW, y = Math.floor(j / GW) - OY;
    const hairAt = (dx, dy) => { const n = jOf(x + dx, y + dy); return n >= 0 && S.P[n] === 'h2' ? n : -1; };
    const l = [1, 2, 3].map(d => hairAt(-d, 0)).find(n => n >= 0), rr = [1, 2, 3].map(d => hairAt(d, 0)).find(n => n >= 0);
    const u = [1, 2].map(d => hairAt(0, -d)).find(n => n >= 0), dn = [1, 2].map(d => hairAt(0, d)).find(n => n >= 0);
    const src = (l !== undefined && rr !== undefined) ? l : (u !== undefined && dn !== undefined) ? u : undefined;
    if (src !== undefined) { S.P[j] = 'h2'; S.T[j] = Math.max(1, Math.min(3, S.T[src])); }
  }
  const img = gridImage(S, k, L, cos), own = new Uint8Array(GW * GH);
  for (let j = 0; j < N_PX; j++) if (S.P[j]) own[j] = 1;
  return { img, own, cx: G.cx + M.at[0], cy: G.cy + M.at[1], chin: chin, k };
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

// Creatures are built from rounded shapes (signed distances: negative inside), shaded like the people:
// lit from the upper left, a light rim on the lit edge, shadow on the far side, ink around every piece.
const sdE = (cx, cy, rx, ry) => (x, y) => (Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry);
const sdC = (ax, ay, bx, by, r) => (x, y) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - dx * t, y - ay - dy * t) - r; };
const sdR = (x0, y0, x1, y1, r = 0) => (x, y) => { const hx = (x1 - x0) / 2 - r, hy = (y1 - y0) / 2 - r, qx = Math.abs(x - (x0 + x1) / 2) - hx, qy = Math.abs(y - (y0 + y1) / 2) - hy; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
const sdU = (...fs) => (x, y) => { let d = 1e9; for (const f of fs) d = Math.min(d, f(x, y)); return d; };
const sdS = (k, ...fs) => (x, y) => { let d = fs[0](x, y); for (let i = 1; i < fs.length; i++) { const b = fs[i](x, y), h = Math.max(k - Math.abs(d - b), 0) / k; d = Math.min(d, b) - h * h * k / 4; } return d; };
function sdfImage(shapes, pal, dots, W = 72, H = 94) {
  const N = W * H, id = new Int16Array(N).fill(-1), tone = new Int8Array(N);
  shapes.forEach((s, i) => { s.i = i; if (s.z === undefined) s.z = i; });
  for (let j = 0; j < N; j++) {
    const x = j % W + 0.5, y = (j / W | 0) + 0.5; let best = -1;
    for (const s of shapes) if ((best < 0 || s.z >= shapes[best].z) && s.f(x, y) <= 0) best = s.i;
    id[j] = best;
  }
  for (let j = 0; j < N; j++) {
    const i = id[j]; if (i < 0) continue;
    const s = shapes[i], x = j % W + 0.5, y = (j / W | 0) + 0.5;
    if (s.tone !== undefined) { tone[j] = typeof s.tone === 'function' ? s.tone(x, y) : s.tone; continue; }
    const d = s.f(x, y), gx = s.f(x + 0.6, y) - s.f(x - 0.6, y), gy = s.f(x, y + 0.6) - s.f(x, y - 0.6), gl = Math.hypot(gx, gy) || 1;
    const face = -(gx * 0.6 + gy * 0.8) / gl, ins = -d;
    let t = 3;
    if (ins < 1.7 && face > 0.3) t = 4;
    else if (face < -0.2 && ins < (s.sh || 3.2)) t = ins < 1.3 && gy / gl > 0.55 ? 1 : 2;
    if (s.hi && Math.hypot(x - s.hi[0], y - s.hi[1]) < s.hi[2]) t = 4;
    for (const k of [1, 2]) { const a = j - k * W; if (a >= 0 && id[a] >= 0 && shapes[id[a]].z > s.z && shapes[id[a]].g !== s.g && !shapes[id[a]].soft) { t = Math.min(t, 2); break; } }
    if (s.mat) { const m = s.mat(x, y, t); if (m) { if (m.t !== undefined) t = m.t; } }
    tone[j] = t;
  }
  const img = new ImageData(W, H), dd = img.data;
  const set = (j, c) => { dd[j * 4] = c[0]; dd[j * 4 + 1] = c[1]; dd[j * 4 + 2] = c[2]; dd[j * 4 + 3] = 255; };
  for (let j = 0; j < N; j++) {
    const x = j % W, i = id[j], nb = [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W].filter(n => n >= 0 && n < N);
    if (i < 0) { if (nb.some(n => id[n] >= 0)) set(j, INK); continue; }
    const s = shapes[i];
    if (!s.noInk && nb.some(n => id[n] >= 0 && shapes[id[n]].z > s.z && shapes[id[n]].g !== s.g && !shapes[id[n]].soft)) { set(j, INK); continue; }
    let key = s.key; if (s.mat) { const m = s.mat(x + 0.5, (j / W | 0) + 0.5, tone[j]); if (m && m.key) key = m.key; }
    set(j, ramp(pal[key] || '#ff00ff')[tone[j]]);
  }
  for (const [x, y, key, t] of dots) { const xx = Math.round(x), yy = Math.round(y); if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; set(yy * W + xx, key === 'ink' ? INK : ramp(pal[key] || '#ff00ff')[t]); }
  return img;
}
function renderCreature(L, ph) {
  useGrid(72, 94, 0);
  const k = L.kind, sh = [], dots = [], add = (key, f, o = {}) => sh.push(Object.assign({ key, f }, o));
  const dot = (x, y, key, t = 3) => dots.push([x, y, key, t]);
  const pal = { c1: L.c1 || '#b8bcc8', c2: L.c2 || '#f5c400', dark: shadeHex(L.c1 || '#b8bcc8', -0.32), metal: '#4a4e5c', eye: L.eye || '#ff3a3a', white: '#f6f0e4', mouth: '#3a1020', hole: '#1a1030', tongue: '#ff6f8a', rotor: '#dfe6f0' };
  const s1 = Math.sin(ph || 0), fr = Math.round((ph || 0) / (Math.PI / 3)) % 6;
  if (k === 'blob') {
    // a slime dome that squashes and stretches, eyes on stalks, a wide grin
    const sq = 1 + s1 * 0.05, top = 50 - s1 * 2.5;
    const body = sdS(9, sdE(36, 80, 28 * sq, 15 / sq), sdE(36, top + 16, 19 * sq, 17 / sq), sdC(14, 91, 58, 91, 3));
    add('c1', (x, y) => y > 93 ? 1 : body(x, y), { z: 2, g: 'b', hi: [24, top + 8, 2.2], sh: 5,
      mat: (x, y) => ([[29, 79], [47, 84], [21, 86], [52, 73]].some(([cx, cy]) => Math.hypot(x - cx, y - cy) < 1.3) ? { t: 4 } : null) });
    for (const [bx, tx] of [[28, 24], [44, 48]]) {
      const ty = top - 10 + (bx < 36 ? s1 : -s1) * 1.5;
      add('c1', sdC(bx, top + 6, tx, ty + 4, 2.6), { z: 1, g: 'st' + bx });
      add('white', sdE(tx, ty, 5, 5), { z: 3, g: 'e' + bx });
      dot(tx + 1, ty, 'ink'); dot(tx + 2, ty, 'ink'); dot(tx + 1, ty + 1, 'ink'); dot(tx + 2, ty + 1, 'ink'); dot(tx, ty - 2, 'white', 4);
    }
    add('mouth', sdE(38, top + 22, 9, 3.6 + s1 * 0.8), { z: 3, g: 'm', tone: 1 });
    add('tongue', sdE(40, top + 24.5 + s1 * 0.5, 4, 1.6), { z: 4, g: 'm', tone: 3, noInk: true });
    for (const x of [32, 36, 40, 44]) dot(x, top + 19.5, 'white', 4);
  } else if (k === 'ghost') {
    // a sheet-like spirit that floats and trails off in a wavy hem, arms reaching forward
    const y0 = 34 + s1 * 2.5, w = ph || 0;
    const body = sdS(8, sdE(36, y0 + 4, 15, 16), sdC(36, y0 + 8, 34, y0 + 30, 13.5));
    const hem = (x, y) => { const d = body(x, y), cut = y - (y0 + 40 + Math.sin(x * 0.55 + w * 2) * 3); return Math.max(d, cut); };
    add('c1', hem, { z: 2, g: 'b', hi: [28, y0 - 4, 2.5], sh: 4,
      mat: (x, y, t) => (t === 3 && Math.abs(((x - 36) * 0.35 + Math.sin(y * 0.3)) % 6) < 0.5 && y > y0 + 16 ? { t: 2 } : null) });
    add('c1', sdC(44, y0 + 20, 56, y0 + 16 + s1 * 2, 3.2), { z: 3, g: 'a1' });
    add('c1', sdC(26, y0 + 16, 18, y0 + 22 - s1 * 2, 3), { z: 1, g: 'a2' });
    add('hole', sdE(35.5, y0 + 2, 1.9, 3), { z: 4, g: 'f', tone: 1, noInk: true });
    add('hole', sdE(44.5, y0 + 2, 1.9, 3), { z: 4, g: 'f', tone: 1, noInk: true });
    add('hole', sdE(40.5, y0 + 10, 2, 2.6 + s1 * 0.5), { z: 4, g: 'f', tone: 1, noInk: true });
    dot(35, y0 + 1, 'eye', 4); dot(44, y0 + 1, 'eye', 4);
  } else if (k === 'drone') {
    // a hovering security drone: a rounded hull, a glowing lens, two rotors and a gun underneath
    const y = 40 + s1 * 2.5, sp = fr % 2 ? 9 : 5;
    add('c1', sdS(4, sdE(36, y + 6, 17, 8), sdE(34, y, 10, 7)), { z: 2, g: 'h', hi: [28, y - 3, 1.6],
      mat: (xx, yy) => (Math.abs(yy - (y + 8)) < 0.8 && Math.abs(xx - 36) < 16 ? { key: 'c2', t: 3 } : null) });
    for (const [hx, ex] of [[24, 11], [48, 61]]) {
      add('metal', sdC(hx, y + 2, ex, y - 4, 1.8), { z: 1, g: 'arm' + hx });
      add('metal', sdE(ex, y - 5, 4, 2.6), { z: 1.5, g: 'pod' + hx });
      add('rotor', sdR(ex - sp, y - 10, ex + sp, y - 8.6), { z: 1.6, g: 'r' + hx, tone: 4 });
      add('metal', sdR(ex - 0.6, y - 9, ex + 0.6, y - 6.5), { z: 1.7, g: 'r' + hx, tone: 2, noInk: true });
    }
    add('metal', sdE(46, y + 5, 5.5, 5.5), { z: 3, g: 'l' });
    add('eye', sdE(46.5, y + 5, 3.2, 3.2), { z: 4, g: 'l', tone: (xx, yy) => Math.hypot(xx - 46.5, yy - (y + 5)) < 1.5 ? 4 : 3, noInk: true });
    dot(45, y + 3, 'white', 4);
    add('metal', sdC(34, y + 13, 41, y + 19, 2), { z: 1.8, g: 'gun' });
    dot(42, y + 20, 'eye', 4);
  } else {
    // robots: a chunky walker with a blaster for a forearm
    const bob = fr % 2 ? 1 : 0, st = (fr >> 1) % 2;
    add('metal', sdR(24, 70, 33, 89, 2), { z: 1, g: 'l1' });
    add('metal', sdR(39, 70, 48, 89, 2), { z: 1.2, g: 'l2' });
    add('c1', sdR(21, 86 - st, 35, 94, 2), { z: 1.3, g: 'f1' });
    add('c1', sdR(37, 86, 52, 94, 2), { z: 1.4, g: 'f2' });
    add('metal', sdR(25, 63 + bob, 47, 73 + bob, 3), { z: 2, g: 'hip' });
    add('metal', sdC(16, 46 + bob, 15, 62 + bob, 3.6), { z: 2.5, g: 'ba' });
    add('c1', sdE(15, 64 + bob, 4.2, 4), { z: 2.6, g: 'bh' });
    add('c1', sdE(20, 44 + bob, 6.5, 6), { z: 2.8, g: 'bs' });
    add('c1', sdR(20, 39 + bob, 52, 67 + bob, 6), { z: 3, g: 't', hi: [25, 44 + bob, 1.8],
      mat: (xx, yy) => (Math.abs(yy - (62 + bob)) < 0.7 ? { key: 'c2', t: 3 } : null) });
    add('metal', sdR(30, 47 + bob, 44, 59 + bob, 3), { z: 3.5, g: 'cp' });
    add('eye', sdE(37, 53 + bob, 3, 3), { z: 3.6, g: 'cp', tone: (xx, yy) => Math.hypot(xx - 37, yy - 53 - bob) < 1.4 ? 4 : 3, noInk: true });
    add('metal', sdR(32, 34 + bob, 41, 42 + bob, 1), { z: 2.9, g: 'n' });
    add('c1', sdR(25, 19 + bob, 49, 38 + bob, 5), { z: 4, g: 'hd', hi: [30, 23 + bob, 1.5] });
    add('metal', sdR(33, 26 + bob, 50, 32 + bob, 2), { z: 4.5, g: 'vis' });
    add('metal', sdC(29, 20 + bob, 28, 11 + bob, 0.9), { z: 0.5, g: 'ant' });
    dot(28, 10 + bob, 'eye', 4); dot(28, 9 + bob, 'eye', 3);
    for (let x = 40; x <= 48; x++) dot(x, 29 + bob, 'eye', x === 44 || x === 45 ? 4 : 3);
    add('c1', sdE(51, 44 + bob, 6.5, 6), { z: 5, g: 'fs', hi: [48, 41 + bob, 1.2] });
    add('metal', sdC(53, 48 + bob, 55, 55 + bob, 3.6), { z: 4.8, g: 'fa' });
    add('c1', sdR(49, 53 + bob, 66, 62 + bob, 2.5), { z: 5.2, g: 'gun', hi: [52, 55 + bob, 1] });
    add('metal', sdR(64, 55 + bob, 71, 60 + bob, 1), { z: 5.1, g: 'bar' });
    add('c2', sdR(54, 56 + bob, 61, 58 + bob), { z: 5.3, g: 'gun', tone: 3, noInk: true });
    for (const [x, y] of [[24, 49], [48, 49], [24, 60], [29, 23], [45, 35]]) dot(x, y + bob, 'white', 4);
  }
  return sdfImage(sh, pal, dots);
}

// ---------- cached sprites ----------
const SPRITE_CACHE = new Map();
// Views: 'qr' three-quarter facing right, 'q' facing left (mirrored), 'qb' head and shoulders from behind, 'portrait'.
const VIEW_MAP = { qr: 'qr', right: 'qr', front: 'qr', q: 'q', left: 'q', qb: 'qb', back: 'qb', portrait: 'portrait' };
function sprite(L, o = {}) {
  const view = VIEW_MAP[o.view] || 'qr', sc = Math.max(1, Math.round(o.scale || 1)), kind = L.kind || 'human';
  let pose = ['punch', 'cast', 'win', 'wind', 'strike', 'recover'].includes(o.pose) ? o.pose : 'guard';
  if (VIEW_MAP[o.view] !== 'qb' && BACK_ARM[pose]) pose = pose === 'strike' ? 'punch' : 'guard';
  const ph = kind === 'human' ? 0 : Math.round((o.ph || 0) * 100) / 100;
  const fr = view === 'qb' && kind === 'human' ? (o.frame || 0) : 0;
  const key = JSON.stringify([L, view, sc, pose, ph, fr]);
  let s = SPRITE_CACHE.get(key);
  if (s) return s;
  if (SPRITE_CACHE.size > 400) SPRITE_CACHE.clear();
  const img = kind === 'human' ? renderFigure(L, view === 'q' ? 'qr' : view, pose, fr) : renderCreature(L, ph);
  const W = img.width, H = img.height;
  const base = document.createElement('canvas'); base.width = W; base.height = H; base.getContext('2d').putImageData(img, 0, 0);
  const cv = document.createElement('canvas'); cv.width = W * sc; cv.height = H * sc;
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  if (view === 'q') { c.translate(cv.width, 0); c.scale(-1, 1); }
  c.drawImage(base, 0, 0, cv.width, cv.height);
  // anchors: the feet for the stance and for creatures, the bottom middle for the back view, the corner for portraits
  const [ax, ay] = kind !== 'human' ? [36, 93] : view === 'qb' ? [BACK_ANCHOR_X, H] : view === 'portrait' ? [0, 0] : [36, 112];
  s = { cv, w: cv.width, h: cv.height, ax: ax * sc, ay: ay * sc };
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
