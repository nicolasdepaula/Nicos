// ============================================================
//  SUPER RANDOM — sprite engine
// ============================================================
// Characters are built from simple 3D shapes (capsules, ellipsoids, boxes, cloth sheets).
// Every pixel is lit with a hue-shifted colour ramp and outlined, so sprites look hand-shaded
// at any size and from any side (front in battle, back for your hero, four ways on the map).
// Clothing is not painted: it is a set of rules that answer "what covers this point of the
// body?". A costume is therefore just data, which makes new costumes cheap to add.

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
const RAMPS = {};
// 0 outline, 1 deep shadow, 2 shadow, 3 base, 4 light, 5 highlight. Shadows drift to violet, lights to warm yellow.
function ramp(base) {
  if (RAMPS[base]) return RAMPS[base];
  const [h, s, l] = rgb2hsl(...hex2rgb(base)), sat = s < 0.08 ? s : s;
  const mk = (hh, ss, ll) => rgb2hex(...hsl2rgb(hh, ss, ll));
  const r = [
    mk(hueTo(h, 255, 30), Math.min(1, sat * 0.8 + 0.22), Math.max(0.05, Math.min(l * 0.3, 0.16))),
    mk(hueTo(h, 300, 14), Math.min(0.6, sat * 0.62 + 0.04), Math.max(l * 0.5, l - 0.26, 0.07)),
    mk(hueTo(h, 330, 7), Math.min(0.7, sat * 0.78), Math.max(l * 0.74, l - 0.13, 0.1)),
    base,
    mk(hueTo(h, 55, 8), sat * 0.96, Math.min(0.95, l + 0.1 + (1 - l) * 0.05)),
    mk(hueTo(h, 55, 16), sat * 0.8, Math.min(0.98, l + 0.22 + (1 - l) * 0.1)),
  ];
  return (RAMPS[base] = r.map(hex2rgb));
}
const shadeHex = (c, d) => { const [h, s, l] = rgb2hsl(...hex2rgb(c)); return rgb2hex(...hsl2rgb(d < 0 ? hueTo(h, 250, -d * 30) : hueTo(h, 55, d * 20), s, l + d)); };

// ---------- light & materials ----------
const LIGHT = (() => { const v = [-0.7, -0.55, 0.5], l = Math.hypot(...v); return v.map(x => x / l); })();
// thresholds for each material: how lit a pixel must be to reach ramp level 1..5
const MATK = {
  cloth: [-0.12, 0.26, 0.7, 9], skin: [-0.1, 0.3, 0.74, 9], hair: [-0.1, 0.3, 0.72, 0.94],
  shiny: [-0.15, 0.2, 0.58, 0.88], metal: [-0.05, 0.3, 0.64, 0.86], glass: [0.1, 0.5, 0.8, 0.9],
};
function levelOf(kind, l) { const t = MATK[kind] || MATK.cloth; return l < t[0] ? 1 : l < t[1] ? 2 : l < t[2] ? 3 : l < t[3] ? 4 : 5; }

// ---------- rasteriser ----------
const FOLD_PARTS = new Set(['thigh', 'shin', 'uarm', 'farm', 'waist', 'pelvis', 'skirt', 'cape', 'chest', 'scarf']);
const INK = [22, 12, 18];
const PART_GROUP = { delt: 'torso', neck: 'torso', chest: 'torso', waist: 'torso', belly: 'torso', bust: 'torso', pelvis: 'torso', head: 'head', nose: 'head', hair: 'hair', tie: 'hair' };
const hash2 = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function renderModel(model, o) {
  const S = o.scale || 1, yaw = o.yaw || 0, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const W = o.w, H = o.h, OX = o.ox, OY = o.oy, N = W * H;
  const zb = new Float32Array(N).fill(-1e9), pid = new Int16Array(N).fill(-1), lv = new Int8Array(N), mi = new Int16Array(N).fill(-1);
  const mats = [], matIx = {};
  const pal = model.pal;
  const matOf = key => {
    if (matIx[key] !== undefined) return matIx[key];
    const p = pal[key] || pal.skin; matIx[key] = mats.length; mats.push({ r: ramp(p.c), k: p.k || 'cloth', flat: p.flat, glow: p.glow }); return matIx[key];
  };
  const toView = p => [(p[0] * cs + p[2] * sn) * S + OX, p[1] * S + OY, (-p[0] * sn + p[2] * cs) * S];
  const toModel = (x, y, z) => { const X = (x - OX) / S, Z = z / S; return [X * cs - Z * sn, (y - OY) / S, X * sn + Z * cs]; };
  const nModel = (nx, ny, nz) => [nx * cs - nz * sn, ny, nx * sn + nz * cs];
  const rule = model.rule;
  let pi = 0;
  const put = (x, y, z, nx, ny, nz, prim, info) => {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = y * W + x;
    if (z <= zb[i]) return;
    const [X, Y, Z] = toModel(x + 0.5, y + 0.5, z);
    const r = rule(prim.part, X, Y, Z, info, prim);
    if (r == null) return;
    const key = typeof r === 'string' ? r : r[0], d = typeof r === 'string' ? 0 : r[1];
    const m = matOf(key), M = mats[m];
    let l;
    if (M.flat) l = M.flat;
    else if (M.glow) l = 4 + (nz > 0.7 ? 1 : 0);
    else {
      let li = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
      if (M.k === 'metal') li += (ny > 0.35 ? 0.25 : 0) - (Math.abs(nx) > 0.75 ? 0.1 : 0);
      l = levelOf(M.k, li);
    }
    if (M.k === 'cloth' && !M.flat && FOLD_PARTS.has(prim.part) && l >= 2) {
      // fold creases: short diagonal streaks of shadow, like hand-drawn cloth
      const f = prim.t === 'cap' ? Math.sin(info.t * 10.5 + info.u * 3.2 + pi * 1.7) : Math.sin((info.v || 0) * 7 + (info.u || 0) * 3.4 + pi * 2.3);
      if (f > 0.8) l -= 1;
    }
    l = Math.max(1, Math.min(5, l + d));
    zb[i] = z; pid[i] = pi; lv[i] = l; mi[i] = m;
  };
  for (const prim of model.prims) {
    pi++;
    if (prim.yawOnly && !prim.yawOnly(yaw)) continue;
    if (prim.t === 'cap') {
      const A = toView(prim.a), B = toView(prim.b), ra = prim.ra * S, rb = prim.rb * S;
      const x0 = Math.floor(Math.min(A[0] - ra, B[0] - rb)), x1 = Math.ceil(Math.max(A[0] + ra, B[0] + rb));
      const y0 = Math.floor(Math.min(A[1] - ra, B[1] - rb)), y1 = Math.ceil(Math.max(A[1] + ra, B[1] + rb));
      const dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        let t = L2 < 1e-6 ? (A[2] > B[2] ? 0 : 1) : ((px - A[0]) * dx + (py - A[1]) * dy) / L2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const cx = A[0] + dx * t, cy = A[1] + dy * t, r = ra + (rb - ra) * t;
        const ex = px - cx, ey = py - cy, d2 = ex * ex + ey * ey;
        if (d2 > r * r) continue;
        const nz = Math.sqrt(r * r - d2);
        put(x, y, A[2] + (B[2] - A[2]) * t + nz, ex / r, ey / r, nz / r, prim, { t, u: ex / r });
      }
    } else if (prim.t === 'ell') {
      const C = toView(prim.c), [rx0, ry0, rz0] = prim.r;
      const rx = Math.sqrt((rx0 * cs) ** 2 + (rz0 * sn) ** 2) * S, ry = ry0 * S, rz = Math.sqrt((rx0 * sn) ** 2 + (rz0 * cs) ** 2) * S;
      for (let y = Math.floor(C[1] - ry); y <= Math.ceil(C[1] + ry); y++) for (let x = Math.floor(C[0] - rx); x <= Math.ceil(C[0] + rx); x++) {
        const u = (x + 0.5 - C[0]) / rx, v = (y + 0.5 - C[1]) / ry, q = u * u + v * v;
        if (q > 1) continue;
        const w = Math.sqrt(1 - q), nx = u / rx, ny = v / ry, nz = w / rz, nl = Math.hypot(nx, ny, nz);
        put(x, y, C[2] + w * rz, nx / nl, ny / nl, nz / nl, prim, { u, v, w });
      }
    } else if (prim.t === 'box') {
      const C = toView(prim.c), [hx0, hy0, hz0] = prim.h, [rr0, rry] = prim.rr || [1, 1];
      const hx = (Math.abs(hx0 * cs) + Math.abs(hz0 * sn)) * S, hy = hy0 * S, hz = (Math.abs(hx0 * sn) + Math.abs(hz0 * cs)) * S;
      const rx = Math.min(rr0 * S, hx), ry = Math.min(rry * S, hy);
      for (let y = Math.floor(C[1] - hy); y <= Math.ceil(C[1] + hy); y++) for (let x = Math.floor(C[0] - hx); x <= Math.ceil(C[0] + hx); x++) {
        const px = x + 0.5 - C[0], py = y + 0.5 - C[1];
        const qx = Math.abs(px) - (hx - rx), qy = Math.abs(py) - (hy - ry);
        const ex = qx > 0 ? qx / rx : 0, ey = qy > 0 ? qy / ry : 0;
        if (ex * ex + ey * ey > 1) continue;
        const nx = Math.sign(px) * ex, ny = Math.sign(py) * ey, nz = Math.sqrt(Math.max(0, 1 - ex * ex - ey * ey));
        put(x, y, C[2] + hz * (0.6 + 0.4 * nz), nx, ny, nz, prim, { u: px / hx, v: py / hy });
      }
    } else if (prim.t === 'sheet') {
      const TL = toView(prim.tl), TR = toView(prim.tr), BL = toView(prim.bl), BR = toView(prim.br);
      const y0 = Math.floor(Math.min(TL[1], TR[1])), y1 = Math.ceil(Math.max(BL[1], BR[1])) + 2;
      for (let y = y0; y <= y1; y++) {
        const v = (y + 0.5 - y0) / Math.max(1, (y1 - 2 - y0));
        let lx = TL[0] + (BL[0] - TL[0]) * v, rx = TR[0] + (BR[0] - TR[0]) * v;
        const lz = TL[2] + (BL[2] - TL[2]) * v, rz = TR[2] + (BR[2] - TR[2]) * v;
        let flip = lx > rx; if (flip) [lx, rx] = [rx, lx];
        if (rx - lx < 3) { const m = (lx + rx) / 2; lx = m - 1.5 - v * 2; rx = m + 1.5 + v * 2; }
        const sway = prim.sway ? Math.sin(v * 3 + (prim.ph || 0)) * prim.sway * v * S : 0;
        for (let x = Math.floor(lx + sway); x <= Math.ceil(rx + sway); x++) {
          let u = (x + 0.5 - lx - sway) / (rx - lx); if (u < 0 || u > 1) continue;
          if (flip) u = 1 - u;
          const bottom = 1 - (prim.jag ? (hash2(Math.floor(u * 9), 7) * 0.12 + 0.02) : 0) - Math.abs(Math.sin(u * Math.PI * (prim.folds || 3))) * 0.025;
          if (v > bottom) continue;
          const f = Math.sin(u * Math.PI * 2 * (prim.folds || 3)), nx = f * 0.55, nz = Math.sqrt(1 - nx * nx);
          put(x, y, lz + (rz - lz) * u + f * 0.8 * S, nx, -0.1, nz, prim, { u, v });
        }
      }
    }
  }
  // parts of the same body region (chest + pecs, head + nose...) get no ink line between them
  const pgr = [0], grpIx = {};
  for (const prim of model.prims) { const g = PART_GROUP[prim.part] || prim.part + (prim.t === 'cap' && /arm|thigh|shin/.test(prim.part) ? pgr.length : ''); pgr.push(grpIx[g] ?? (grpIx[g] = pgr.length)); }
  // tidy clusters: a lone pixel whose neighbours all agree on another shade takes that shade
  const lv2 = lv.slice();
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x; if (mi[i] < 0) continue;
    const n = [i - 1, i + 1, i - W, i + W];
    if (n.some(j => mi[j] !== mi[i] || pid[j] !== pid[i])) continue;
    const a = lv[n[0]], same = n.filter(j => lv[j] === a).length;
    if (lv[i] !== a && same >= 3) lv2[i] = a;
    else if (lv[i] !== lv[n[1]] && n.filter(j => lv[j] === lv[n[1]]).length >= 3) lv2[i] = lv[n[1]];
  }
  // shade + outline: a dark ink line around the figure and where parts overlap
  const img = new ImageData(W, H), d = img.data, T = 2.2 * S;
  const inkOf = c => [c[0] * 0.3 + INK[0] * 0.7, c[1] * 0.3 + INK[1] * 0.7, c[2] * 0.3 + INK[2] * 0.7];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, o4 = i * 4;
    if (mi[i] < 0) {
      let best = -1, bz = -1e9;
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + ax, Y = y + ay; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const j = Y * W + X; if (mi[j] >= 0 && zb[j] > bz) { bz = zb[j]; best = j; }
      }
      if (best >= 0) { const c = inkOf(mats[mi[best]].r[0]); d[o4] = c[0]; d[o4 + 1] = c[1]; d[o4 + 2] = c[2]; d[o4 + 3] = 255; }
      continue;
    }
    const M = mats[mi[i]];
    let l = lv2[i], ink = false;
    if (!M.flat && !M.glow) for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + ax, Y = y + ay; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const j = Y * W + X;
      if (mi[j] >= 0 && pgr[pid[j]] !== pgr[pid[i]] && zb[j] - zb[i] > T) { ink = true; break; }
    }
    if (!ink && !M.flat && !M.glow) for (const [ax, ay] of [[2, 0], [-2, 0], [0, -2], [3, 0], [-3, 0], [0, -3], [2, -2], [-2, -2]]) {
      // occlusion: a part right in front of this pixel casts a soft shadow on it
      const X = x + ax, Y = y + ay; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const j = Y * W + X;
      if (mi[j] >= 0 && pgr[pid[j]] !== pgr[pid[i]] && zb[j] - zb[i] > T * 1.4) { l = Math.max(1, Math.min(l, 3) - 1); break; }
    }
    const c = ink ? inkOf(M.r[1]) : M.r[l]; d[o4] = c[0]; d[o4 + 1] = c[1]; d[o4 + 2] = c[2]; d[o4 + 3] = 255;
  }
  return img;
}

// ---------- options ----------
const OPT = {
  fig: ['masc', 'fem'],
  body: ['average', 'skinny', 'buff', 'round', 'tiny'],
  hair: ['messy', 'short', 'spiky', 'mohawk', 'afro', 'long', 'bob', 'bowl', 'ponytail', 'bun', 'quiff', 'bald'],
  hairC: ['#2a2024', '#5b3a1e', '#a0622d', '#e8c15a', '#c4561f', '#9a9a9a', '#f2f2f2', '#ff6fb5', '#3d7bff', '#37c35b', '#8f4bd6'],
  eye: ['#5a3a1a', '#2f7de1', '#2fa24a', '#7d8a93', '#d99a1e', '#d6262e', '#8b3fd9'],
  skin: ['#ffe0c8', '#f6c9a0', '#e0a878', '#c08050', '#8f5a36', '#5e3a22', '#8fd16a', '#8ab4ff'],
  top: ['tee', 'long', 'hoodie', 'jacket', 'tank'],
  shirt: ['#e23b3b', '#2f7de1', '#2fa24a', '#f5c400', '#ff8a1e', '#8f4bd6', '#f2f2f2', '#3a3a44', '#ff6fb5', '#1fb5a8'],
  bottom: ['jeans', 'shorts', 'skirt'],
  pants: ['#2a4d8f', '#33333d', '#6b4a2a', '#4f6b3a', '#8a8a8a', '#7a1f3a', '#d8c8a0'],
  shoes: ['#f2f2f2', '#2a2a30', '#d6262e', '#6b4a2a', '#2f7de1'],
  civMask: ['none', 'bag', 'ski', 'sock', 'groucho', 'undies', 'bucket', 'shades', 'pumpkin'],
  cosMask: ['domino', 'cowl', 'helmet', 'bandana', 'lucha', 'none', 'bag', 'ski', 'groucho', 'undies', 'bucket', 'shades', 'pumpkin'],
  suit: ['spandex', 'armor', 'tracksuit', 'onesie', 'tactical'],
  pat: ['none', 'sides', 'chevron', 'split', 'bolt'],
  cape: ['none', 'short', 'long', 'tattered'],
  belt: ['utility', 'champion', 'none'],
  emblem: ['bolt', 'star', 'skull', 'heart', 'chili', 'eye', 'fist', 'none'],
  gloves: ['short', 'long', 'none'],
  boots: ['tall', 'short', 'none'],
  extra: ['none', 'spikes', 'pads', 'goggles', 'antenna', 'scarf'],
  costumeC: ['#e23b3b', '#2f7de1', '#2fa24a', '#f5c400', '#ff8a1e', '#8f4bd6', '#f2f2f2', '#25252e', '#ff6fb5', '#1fb5a8', '#7a1f3a', '#b8bcc8'],
};
const LABEL = {
  masc: 'Masculine', fem: 'Feminine', messy: 'Messy', 'hair:long': 'Long', 'hair:short': 'Short', 'cape:long': 'Long', 'cape:short': 'Short', bag: 'Paper bag', ski: 'Ski mask', sock: 'Sock', groucho: 'Fake nose', undies: 'Undies on head', bucket: 'Bucket',
  shades: 'Shades', pumpkin: 'Pumpkin', domino: 'Domino', cowl: 'Cowl', helmet: 'Helmet', bandana: 'Bandana', lucha: 'Luchador', none: 'None',
  tee: 'T-shirt', long: 'Long sleeves', hoodie: 'Hoodie', jacket: 'Jacket', tank: 'Tank top', jeans: 'Trousers', shorts: 'Shorts', skirt: 'Skirt',
  sides: 'Side stripes', chevron: 'Chevron', split: 'Two-tone', bolt: 'Lightning', spikes: 'Shoulder spikes', pads: 'Shoulder pads', goggles: 'Goggles', antenna: 'Antenna', scarf: 'Scarf',
  tactical: 'Tactical', tall: 'Tall', short: 'Short',
};
const EMB = {
  bolt: ['...##', '..##.', '.####', '..##.', '.##..', '##...'],
  star: ['..#..', '..#..', '#####', '.###.', '.#.#.', '#...#'],
  skull: ['.###.', '#####', '#.#.#', '#####', '.#.#.'],
  heart: ['##.##', '#####', '#####', '.###.', '..#..'],
  chili: ['....#', '...#.', '.###.', '####.', '###..', '##...'],
  eye: ['.###.', '#...#', '#.#.#', '#...#', '.###.'],
  fist: ['.###.', '#####', '#####', '####.', '.###.'],
};

// ---------- builds ----------
const BUILD = {
  average: { sw: 11.5, ch: 10, wa: 8.4, hip: 8.6, limb: 1, h: 1 },
  skinny: { sw: 10, ch: 8.6, wa: 7, hip: 7.6, limb: 0.86, h: 1.03 },
  buff: { sw: 14, ch: 12.6, wa: 9.6, hip: 9.2, limb: 1.25, h: 1.03 },
  round: { sw: 11.6, ch: 10.6, wa: 11.4, hip: 10.8, limb: 1.12, h: 0.97, belly: 1 },
  tiny: { sw: 9.8, ch: 8.8, wa: 7.6, hip: 7.8, limb: 0.94, h: 0.84 },
};
const LM_STD = { ankle: -4, knee: -19, hip: -34, waist: -44, chest: -53, shoulder: -60, neck: -64, head: -75, hs: 1.22 };
const LM_CHIBI = { ankle: -2.4, knee: -9.5, hip: -17, waist: -22, chest: -27, shoulder: -30.5, neck: -32.5, head: -44.5, hs: 1.32 };

// pose: joint offsets. ph = animation phase.
function joints(L, B, LM, pose, ph, lefty) {
  const sw = B.sw + (L.fig === 'masc' ? 0.8 : L.fig === 'fem' ? -0.8 : 0), lf = B.limb;
  const hipX = B.hip * 0.52, j = {};
  const vy = y => y * B.h; // vertical stretch for build height
  j.lf = lf; j.sw = sw; j.hipX = hipX;
  let lz = [0, 0], az = [0, 0], lift = [0, 0];
  const stance = pose === 'guard' || pose === 'punch' || pose === 'hurt' || pose === 'cast';
  const drop = stance ? 3.2 * B.h : 0; j.drop = drop;
  if (pose === 'walk') { const s = Math.sin(ph); lz = [s * 5, -s * 5]; az = [-s * 5, s * 5]; lift = [Math.max(0, -s) * 1.6, Math.max(0, s) * 1.6]; }
  // a boxer's stance: left foot forward, right foot back, knees bent, weight low
  j.leg = [-1, 1].map((sd, i) => stance ? {
    hip: [sd * hipX, vy(LM.hip) + drop, sd * -0.8],
    knee: (sd < 0) !== !!lefty ? [sd * (hipX + 6), vy(LM.knee) + drop * 0.5, 7] : [sd * (hipX + 6.5), vy(LM.knee) + drop * 0.5, -2],
    ankle: (sd < 0) !== !!lefty ? [sd * (hipX + 8), vy(LM.ankle), 6] : [sd * (hipX + 10), vy(LM.ankle), -7],
  } : {
    hip: [sd * hipX, vy(LM.hip), 0],
    knee: [sd * hipX, vy(LM.knee) - lift[i], 0.8 + lz[i] * 0.6],
    ankle: [sd * hipX * 0.92, vy(LM.ankle) - lift[i] * 0.8, lz[i]],
  });
  j.arm = [-1, 1].map((sd, i) => {
    const sh = [sd * sw, vy(LM.shoulder) + 1.2, 0];
    const len = (vy(LM.hip) - vy(LM.shoulder)) * 0.5;
    let el = [sd * (sw + 1.6), sh[1] + len * 0.95, -0.8 + az[i] * 0.5], wr = [sd * (sw + 2.2), sh[1] + len * 1.85, 0.8 + az[i]];
    if (pose === 'guard' || pose === 'cast') {
      // lead fist out front at chin height, rear fist tucked by the cheek
      if ((sd < 0) !== !!lefty) { el = [sd * (sw + 2.2), sh[1] + len * 1.05, 7]; wr = [sd * (sw - 0.4), sh[1] + len * 0.05, 12]; }
      else { el = [sd * (sw + 2.6), sh[1] + len * 1.0, 3.5]; wr = [sd * (sw - 0.6), sh[1] + len * 0.12, 8]; }
    }
    if (pose === 'hurt') { el = [sd * (sw + 2.4), sh[1] + len * 0.95, 3]; wr = [sd * (sw - 1), sh[1] + len * 0.25, 9]; }
    if (pose === 'punch' && sd > 0) { el = [sw - 0.5, sh[1] + len * 0.2, 9]; wr = [sw - 4, sh[1] + len * 0.1, 19]; }
    if (pose === 'punch' && sd < 0) { el = [-(sw + 1.4), sh[1] + len * 0.9, 3]; wr = [-(sw - 2.6), sh[1] + len * 0.1, 8]; }
    if (pose === 'cast' && sd > 0) { el = [sw + 3, sh[1] + len * 0.4, 6]; wr = [sw + 1, sh[1] + len * 0.3, 15]; }
    if (pose === 'win') { el = [sd * (sw + 3), sh[1] - len * 0.8, 0]; wr = [sd * (sw + 3.5), sh[1] - len * 1.7, 1]; }
    return { sh, el, wr };
  });
  return j;
}

function headPrims(L, hc, hs, P, kind) {
  // hc = head centre [x,y,z], hs = head scale
  const at = (x, y, z) => [hc[0] + x * hs, hc[1] + y * hs, hc[2] + z * hs];
  const fem = L.fig === 'fem';
  P.push({ t: 'ell', c: at(0, 0, 0), r: [7.4 * hs, 8.6 * hs, 7.8 * hs], part: 'head' });
  P.push({ t: 'ell', c: at(0, 4.4, 0.9), r: [(fem ? 5.3 : 6.2) * hs, 4.6 * hs, 6.4 * hs], part: 'head' });
  if (!L.noNose) P.push({ t: 'ell', c: at(0, 1.6, 7.4), r: [1.05 * hs, 1.6 * hs, 1.4 * hs], part: 'nose' });
  P.push({ t: 'ell', c: at(-7.2, 0.6, -0.4), r: [1.3 * hs, 2.1 * hs, 1.5 * hs], part: 'ear' });
  P.push({ t: 'ell', c: at(7.2, 0.6, -0.4), r: [1.3 * hs, 2.1 * hs, 1.5 * hs], part: 'ear' });
  const hair = L.hairHidden ? 'bald' : L.hair;
  const cap = (grow = 0.75) => P.push({ t: 'ell', c: at(0, -0.6, -0.3), r: [(7.4 + grow) * hs, (8.6 + grow) * hs, (7.8 + grow) * hs], part: 'hair', style: hair });
  if (hair !== 'bald' && hair !== 'afro') cap();
  if (hair === 'afro') P.push({ t: 'ell', c: at(0, -3.4, -1), r: [11.2 * hs, 10.6 * hs, 10.6 * hs], part: 'hair', style: 'afro' });
  if (hair === 'messy') {
    // big tousled hair with a fringe that falls over the forehead
    for (const [x, y, z, dx, dy, dz, r] of [[0, -8, 2, 1, -4, 2, 3.4], [-4.5, -7, 1, -3.5, -3, 0, 3], [4.5, -7, 1, 3.5, -3.5, -1, 3], [-2, -7.5, -4, -2, -3.5, -4, 3.2], [3, -6.5, -5, 3, -2, -4, 3], [0, -4, -7, 0, 0, -3.5, 3.4],
      [-7.4, -3, 0, -1.6, 3, -1, 2.4], [7.4, -3, 0, 1.6, 2.6, -1, 2.4], [-3.6, -6, 6, -1.2, 3.2, 1.4, 2.2], [0.6, -6.4, 6.4, 1.2, 3, 1.6, 2.2], [4, -6, 5.6, 1.4, 2.6, 1, 2]])
      P.push({ t: 'cap', a: at(x, y, z), b: at(x + dx, y + dy, z + dz), ra: r * hs, rb: 0.7 * hs, part: 'hair', style: 'messy' });
  }
  if (hair === 'spiky') for (const [x, y, z, dx, dy, dz] of [[0, -8, 1, 0, -5, 1.5], [-4, -7, 0, -3, -4, 0], [4, -7, 0, 3, -4, 0], [-2.5, -7, 4, -1.5, -4.5, 3], [2.5, -7, 4, 1.5, -4.5, 3], [0, -6, -5, 0, -4, -4], [-5, -4, -4, -4, -2, -3], [5, -4, -4, 4, -2, -3]])
    P.push({ t: 'cap', a: at(x, y, z), b: at(x + dx, y + dy, z + dz), ra: 2.6 * hs, rb: 0.5 * hs, part: 'hair', style: 'spiky' });
  if (hair === 'mohawk') for (let i = 0; i < 5; i++) { const z = 5 - i * 3, y = -8.6 + Math.abs(i - 1.5) * 0.4; P.push({ t: 'cap', a: at(0, y + 1, z), b: at(0, y - 4.5, z - 1.2), ra: 1.6 * hs, rb: 0.6 * hs, part: 'hair', style: 'mohawk' }); }
  if (hair === 'quiff') P.push({ t: 'ell', c: at(0.6, -8.6, 3.6), r: [5.4 * hs, 3.4 * hs, 4.8 * hs], part: 'hair', style: 'quiff' });
  if (hair === 'long') {
    P.push({ t: 'ell', c: at(0, 6, -3.8), r: [8.4 * hs, 12 * hs, 4.8 * hs], part: 'hair', style: 'longback' });
    P.push({ t: 'cap', a: at(-7, -2, 2.4), b: at(-7.6, 12, 0.8), ra: 2.3 * hs, rb: 1.6 * hs, part: 'hair', style: 'lock' });
    P.push({ t: 'cap', a: at(7, -2, 2.4), b: at(7.6, 12, 0.8), ra: 2.3 * hs, rb: 1.6 * hs, part: 'hair', style: 'lock' });
  }
  if (hair === 'bob') P.push({ t: 'ell', c: at(0, 1, -0.6), r: [9 * hs, 8.4 * hs, 8.8 * hs], part: 'hair', style: 'bobside' });
  if (hair === 'ponytail' || hair === 'bun') P.push({ t: 'ell', c: at(0, -3.2, -7.8), r: [1.6 * hs, 1.6 * hs, 1.6 * hs], part: 'tie' });
  if (hair === 'ponytail') P.push({ t: 'cap', a: at(0, -2.6, -8.6), b: at(0, 9, -11), ra: 2.8 * hs, rb: 1.2 * hs, part: 'hair', style: 'tail' });
  if (hair === 'bun') P.push({ t: 'ell', c: at(0, -9, -5.4), r: [3.8 * hs, 3.6 * hs, 3.8 * hs], part: 'hair', style: 'bun' });
  return at;
}

// Builds the full model for a look. Returns { prims, pal, rule }.
function buildHuman(L, o = {}) {
  const pose = o.pose || 'idle', ph = o.ph || 0, LM = o.chibi ? LM_CHIBI : LM_STD;
  const B = BUILD[L.body] || BUILD.average, fem = L.fig === 'fem', masc = L.fig === 'masc';
  const cos = L.outfit === 'costume' && L.cos ? L.cos : null;
  const J = joints(L, B, LM, pose, ph, o.view === 'qr'), lf = J.lf, hs = LM.hs * (L.body === 'tiny' ? 1.06 : 1);
  const vy = y => y * B.h, cf = o.chibi ? 0.86 : 1;
  const P = [];
  const ch = B.ch * cf, wa = (B.wa + (fem ? -1 : 0.3)) * cf, hip = (B.hip + (fem ? 1.3 : -0.3)) * cf;
  const bob = pose === 'walk' ? -Math.abs(Math.sin(ph)) * 0.8 : J.drop;
  // legs
  for (const g of J.leg) {
    P.push({ t: 'cap', a: g.hip, b: g.knee, ra: 5.8 * lf * cf, rb: 4.6 * lf * cf, part: 'thigh' });
    P.push({ t: 'cap', a: g.knee, b: g.ankle, ra: 4.6 * lf * cf, rb: 3.6 * lf * cf, part: 'shin' });
    P.push({ t: 'ell', c: [g.ankle[0], -2.2 * (o.chibi ? 0.8 : 1), g.ankle[2] + 2.2], r: [3.4 * lf * cf, 2.6, 5 * cf], part: 'foot' });
  }
  const T = (y) => vy(y) + bob;
  // torso
  P.push({ t: 'ell', c: [0, T(LM.hip) - 1.5, 0], r: [hip, 5.8 * cf, 5.6 * cf], part: 'pelvis' });
  P.push({ t: 'ell', c: [0, T(LM.waist), 0], r: [wa, 7 * cf * B.h, 5.4 * cf], part: 'waist' });
  P.push({ t: 'ell', c: [0, T(LM.chest), 0], r: [ch, 8.6 * cf * B.h, 6.4 * cf], part: 'chest' });
  if (B.belly) P.push({ t: 'ell', c: [0, T(LM.waist) + 1, 2.4], r: [B.wa * cf * 0.95, 8 * cf, 6.6 * cf], part: 'belly' });
  if (fem && !B.belly) for (const s of [-1, 1]) P.push({ t: 'ell', c: [s * 3.1 * cf, T(LM.chest) + 1.8, 3.6 * cf], r: [3.3 * cf, 3 * cf, 3 * cf], part: 'bust' });
  if (masc && !B.belly && !o.chibi) for (const s of [-1, 1]) P.push({ t: 'ell', c: [s * 3.6, T(LM.chest) - 0.6, 2.6], r: [3.8 * lf, 2.8, 3.2], part: 'chest' });
  for (const s of [-1, 1]) P.push({ t: 'ell', c: [s * (J.sw - 1.8), T(LM.shoulder) + 2.2, 0], r: [4.8 * lf * cf, 4.2 * lf * cf, 4.6 * lf * cf], part: 'delt' });
  P.push({ t: 'cap', a: [0, T(LM.shoulder), 0], b: [0, T(LM.neck) - 1, 0.3], ra: 2.7 * cf * (masc ? 1.12 : 1), rb: 2.5 * cf, part: 'neck' });
  // arms
  for (const a of J.arm) {
    const sh = [a.sh[0], a.sh[1] + bob, a.sh[2]], el = [a.el[0], a.el[1] + bob, a.el[2]], wr = [a.wr[0], a.wr[1] + bob, a.wr[2]];
    P.push({ t: 'cap', a: sh, b: el, ra: 4.3 * lf * cf, rb: 3.7 * lf * cf, part: 'uarm' });
    P.push({ t: 'cap', a: el, b: wr, ra: 3.8 * lf * cf, rb: 3 * lf * cf, part: 'farm' });
    const hd = [wr[0] + (wr[0] - el[0]) * 0.25, wr[1] + (wr[1] - el[1]) * 0.25, wr[2] + (wr[2] - el[2]) * 0.25];
    P.push({ t: 'ell', c: hd, r: [3.5 * cf, 3.6 * cf, 3.4 * cf], part: 'hand' });
  }
  const hc = [0, T(LM.head) + (pose === 'hurt' ? 1 : 0), pose === 'hurt' ? -1.5 : 0];
  // cape behind
  if (cos && cos.cape && cos.cape !== 'none') {
    const top = T(LM.shoulder) + 1, len = cos.cape === 'short' ? (vy(LM.waist) - vy(LM.shoulder)) * 1.6 : (0 - vy(LM.shoulder)) * 0.9;
    P.push({ t: 'sheet', tl: [-J.sw + 1, top, -5.4 * cf], tr: [J.sw - 1, top, -5.4 * cf], bl: [-J.sw - 5, top + len, -9 * cf - (pose === 'walk' ? 3 : 0)], br: [J.sw + 5, top + len, -9 * cf - (pose === 'walk' ? 3 : 0)], part: 'cape', folds: 3, jag: cos.cape === 'tattered', sway: o.sway || 0, ph });
  }
  // skirt
  if (!cos && L.bottom === 'skirt') P.push({ t: 'cap', a: [0, T(LM.hip) - 3.5, 0.2], b: [0, T(LM.hip) + 6 * cf, 0.6], ra: hip * 0.95, rb: hip + 3.4 * cf, part: 'skirt' });
  // clothing extras
  if (!cos && L.top === 'hoodie') P.push({ t: 'ell', c: [0, T(LM.neck) + 2.6, -4.6 * cf], r: [6.4 * cf, 3.6 * cf, 3.4 * cf], part: 'hood' });
  if (cos) {
    if (cos.belt === 'utility') for (const x of [-5, -2.2, 2.2, 5]) P.push({ t: 'box', c: [x * cf * wa / 7.2, T(LM.hip) - 3.4, 4.6 * cf], h: [1.2 * cf, 1.4 * cf, 1.2], rr: [0.6, 0.6], part: 'pouch' });
    if (cos.belt === 'champion') P.push({ t: 'box', c: [0, T(LM.hip) - 3.6, 5.2 * cf], h: [2.8 * cf, 2.2 * cf, 1], rr: [1.2, 1.2], part: 'buckle' });
    if (cos.extra === 'pads' || cos.extra === 'spikes') for (const s of [-1, 1]) {
      P.push({ t: 'ell', c: [s * (J.sw - 0.6), T(LM.shoulder) + 0.6, 0], r: [5 * lf * cf, 3.2 * cf, 4.8 * cf], part: 'pad' });
      if (cos.extra === 'spikes') for (const z of [-2.4, 0, 2.4]) P.push({ t: 'cap', a: [s * (J.sw), T(LM.shoulder) - 1.6, z], b: [s * (J.sw + 1.4), T(LM.shoulder) - 6, z], ra: 1.2, rb: 0.2, part: 'spike' });
    }
    if (cos.extra === 'scarf') { P.push({ t: 'cap', a: [-3, T(LM.neck) + 1.4, 1], b: [3, T(LM.neck) + 1.4, 1], ra: 2.6 * cf, rb: 2.6 * cf, part: 'scarf' }); P.push({ t: 'sheet', tl: [1, T(LM.neck) + 2, -3], tr: [3.4, T(LM.neck) + 2, -3], bl: [3, T(LM.chest) + 6, -6.5], br: [6, T(LM.chest) + 6, -6.5], part: 'scarf', folds: 1 }); }
  }
  if (L.held === 'bat') { const w = J.arm[1].wr; P.push({ t: 'cap', a: [w[0] + 1, w[1] + 2, w[2] + 0.5], b: [w[0] + 5, w[1] - 14, w[2] - 2], ra: 0.9, rb: 1.7, part: 'held' }); }
  if (L.held === 'pipe') { const w = J.arm[1].wr; P.push({ t: 'cap', a: [w[0], w[1] + 3, w[2] + 1], b: [w[0] + 3, w[1] - 13, w[2] - 1], ra: 1, rb: 1, part: 'held' }); }
  if (L.held === 'knife') { const w = J.arm[1].wr; P.push({ t: 'cap', a: [w[0], w[1] - 1, w[2] + 2], b: [w[0] + 0.5, w[1] - 6, w[2] + 3], ra: 0.8, rb: 0.2, part: 'held' }); }
  // head
  const at = headPrims(Object.assign({}, L, { hairHidden: hairHidden(L, cos) }), hc, hs, P);
  headGear(L, cos, at, hs, P);
  const pal = palette(L, cos);
  return { prims: P, pal, rule: humanRule(L, cos, { LM, B, J, hc, hs, vy, T, wa, hip, ch, fem, masc, cf, o }) };
}
function hairHidden(L, cos) {
  const m = cos ? cos.mask : L.mask;
  if (['bag', 'sock', 'pumpkin', 'helmet', 'bucket', 'ski', 'lucha', 'cowl'].includes(m) || (cos && cos.suit === 'onesie')) return true;
  if (['hood', 'ninja', 'beanie'].includes(L.hat)) return !(L.hair === 'long' || L.hair === 'ponytail');
  return false;
}
function headGear(L, cos, at, hs, P) {
  const m = cos ? cos.mask : (L.mask || 'none');
  if (m === 'bag') P.push({ t: 'box', c: at(0, -1, 0), h: [9.4 * hs, 11.2 * hs, 9 * hs], rr: [2.2, 1.2], part: 'bag' });
  if (m === 'bucket') { P.push({ t: 'box', c: at(0, -3, 0), h: [9 * hs, 10 * hs, 9 * hs], rr: [9, 1], part: 'bucket' }); P.push({ t: 'cap', a: at(-9, 3, 0), b: at(9, 3, 0), ra: 0.5, rb: 0.5, part: 'bucketH' }); }
  if (m === 'sock') { P.push({ t: 'cap', a: at(0, 5, 0), b: at(0, -9, 0), ra: 9 * hs, rb: 8.6 * hs, part: 'sock' }); P.push({ t: 'cap', a: at(0, -14, -2), b: at(0, -17, -9), ra: 6 * hs, rb: 5.6 * hs, part: 'sock' }); }
  if (m === 'pumpkin') { P.push({ t: 'ell', c: at(0, -1, 0), r: [11 * hs, 9.6 * hs, 10.4 * hs], part: 'pumpkin' }); P.push({ t: 'cap', a: at(0, -10, 0), b: at(1, -13, -1), ra: 1.2, rb: 1, part: 'stem' }); }
  if (m === 'helmet') { P.push({ t: 'ell', c: at(0, -0.6, 0), r: [8.8 * hs, 10 * hs, 9.2 * hs], part: 'helmet' }); }
  if (m === 'groucho') P.push({ t: 'ell', c: at(0, 1.2, 8.2), r: [2 * hs, 2.2 * hs, 2 * hs], part: 'fakenose' });
  if (m === 'cowl' || (cos && cos.suit === 'onesie' && m !== 'helmet')) for (const s of [-1, 1]) P.push({ t: 'cap', a: at(s * 5, -6, 0), b: at(s * 6.6, -12.5, -0.5), ra: 1.9 * hs, rb: 0.3, part: m === 'cowl' ? 'cowlear' : 'onesieear' });
  if (cos && cos.extra === 'goggles') P.push({ t: 'cap', a: at(-7.6, -5, 1), b: at(7.6, -5, 1), ra: 1.2, rb: 1.2, part: 'gogband' }), [-1, 1].forEach(s => P.push({ t: 'ell', c: at(s * 3.4, -5.2, 7), r: [2.6, 2.1, 1.4], part: 'goggle' }));
  if (cos && cos.extra === 'antenna') [-1, 1].forEach(s => { P.push({ t: 'cap', a: at(s * 2.6, -8, 0), b: at(s * 5, -16, -1), ra: 0.5, rb: 0.5, part: 'antenna' }); P.push({ t: 'ell', c: at(s * 5, -16.6, -1), r: [1.4, 1.4, 1.4], part: 'antball' }); });
  // enemy hats
  const h = L.hat;
  if (h === 'cap') { P.push({ t: 'ell', c: at(0, -4.6, -0.2), r: [8.2 * hs, 5.4 * hs, 8.4 * hs], part: 'hat', cut: -4 }); P.push({ t: 'ell', c: at(0, -5.2, 7), r: [5.4 * hs, 0.9 * hs, 4.2 * hs], part: 'brim' }); }
  if (h === 'beanie') P.push({ t: 'ell', c: at(0, -4.4, -0.2), r: [8.3 * hs, 6.2 * hs, 8.5 * hs], part: 'hat', cut: -3.2 });
  if (h === 'fedora') { P.push({ t: 'box', c: at(0, -9.6, 0), h: [6.8 * hs, 3.6 * hs, 6.8 * hs], rr: [6, 1.4], part: 'hat' }); P.push({ t: 'ell', c: at(0, -6.6, 0), r: [11 * hs, 1.1 * hs, 11 * hs], part: 'brim' }); }
  if (h === 'hood' || h === 'ninja') P.push({ t: 'ell', c: at(0, -0.4, -0.8), r: [8.8 * hs, 10 * hs, 9 * hs], part: h === 'ninja' ? 'ninja' : 'hoodup' });
  if (h === 'hard') { P.push({ t: 'ell', c: at(0, -5, 0), r: [8.6 * hs, 5.6 * hs, 8.8 * hs], part: 'hat', cut: -3.6 }); P.push({ t: 'ell', c: at(0, -4, 1.4), r: [10 * hs, 0.8, 10.4 * hs], part: 'brim' }); }
  if (h === 'top') { P.push({ t: 'box', c: at(0, -13, 0), h: [6 * hs, 6.4 * hs, 6 * hs], rr: [6, 0.6], part: 'hat' }); P.push({ t: 'ell', c: at(0, -6.8, 0), r: [10 * hs, 1, 10 * hs], part: 'brim' }); }
}
function palette(L, cos) {
  const p = {
    skin: { c: L.skin || '#f6c9a0', k: 'skin' }, hair: { c: L.hairC || '#2a2024', k: 'hair' }, brow: { c: shadeHex(L.hairC || '#2a2024', -0.12), flat: 3 },
    eyeW: { c: '#f4f1ff', flat: 3 }, iris: { c: L.eye || '#5a3a1a', flat: 3 }, irisL: { c: shadeHex(L.eye || '#5a3a1a', 0.18), flat: 3 }, pupil: { c: '#141018', flat: 3 },
    lid: { c: '#2a1a24', flat: 3 }, mouth: { c: '#7a2a32', flat: 3 }, lip: { c: '#c8405a', flat: 3 }, blush: { c: shadeHex(L.skin || '#f6c9a0', -0.08), k: 'skin' }, glint: { c: '#ffffff', flat: 3 },
    shirt: { c: L.shirt || '#e23b3b' }, shirt2: { c: shadeHex(L.shirt || '#e23b3b', -0.14) }, under: { c: L.under || '#f2f2f2' }, pants: { c: L.pants || '#2a4d8f' },
    shoes: { c: L.shoes || '#2a2a30', k: 'shiny' }, sole: { c: '#e8e4d8' }, belt: { c: '#3a2a22', k: 'shiny' }, gold: { c: '#f0c030', k: 'metal' }, white: { c: '#f4f4f4', flat: 3 },
    tie: { c: '#e23b3b', k: 'shiny' }, held: { c: L.heldC || '#8a6a4a', k: 'shiny' }, steel: { c: '#c8ccd8', k: 'metal' },
    bag: { c: '#c8a06a' }, bagD: { c: '#6a4a2a', flat: 2 }, ski: { c: L.maskC || '#d6262e' }, sock: { c: '#f2f2f2' }, sockS: { c: '#e23b3b' }, pumpkin: { c: '#ff8a1e', k: 'shiny' }, stem: { c: '#4f6b3a' },
    glow: { c: '#ffd84a', glow: 1 }, hole: { c: '#1a1018', flat: 3 }, bucket: { c: '#9aa4b0', k: 'metal' }, frame: { c: '#1d1a20', k: 'shiny' }, fakenose: { c: '#ff9a8a', k: 'skin' },
    stache: { c: '#2a1a14', k: 'hair' }, undies: { c: '#f6f2ea' }, band: { c: '#2f7de1' }, heart: { c: '#ff6fb5', flat: 3 }, shades: { c: '#15131c', k: 'glass' },
    hat: { c: L.hatC || '#33333d' }, hat2: { c: shadeHex(L.hatC || '#33333d', -0.1) }, beard: { c: L.hairC || '#2a2024', k: 'hair' },
    visor: { c: '#1a2a44', k: 'glass' }, lens: { c: '#eaf6ff', flat: 4 }, scar: { c: shadeHex(L.skin || '#f6c9a0', -0.2), flat: 3 },
  };
  if (cos) {
    const m = cos.suit === 'armor' ? 'metal' : cos.suit === 'spandex' || cos.suit === 'onesie' ? 'shiny' : 'cloth';
    Object.assign(p, {
      c1: { c: cos.c1, k: m }, c2: { c: cos.c2, k: m === 'metal' ? 'metal' : 'shiny' }, c1d: { c: shadeHex(cos.c1, -0.12), k: m }, cape: { c: cos.capeC, k: 'cloth' }, capeIn: { c: shadeHex(cos.capeC, -0.18), k: 'cloth' },
      briefs: { c: cos.briefsC, k: 'shiny' }, mask: { c: cos.maskC, k: 'shiny' }, emb: { c: cos.emblem === 'chili' ? '#ff2a2a' : cos.c2, flat: 4 }, embBg: { c: shadeHex(cos.c1, 0.12), k: m },
      cbelt: { c: cos.belt === 'champion' ? '#f0c030' : '#6b4a2a', k: cos.belt === 'champion' ? 'metal' : 'shiny' }, pouch: { c: '#7a5a34', k: 'cloth' }, pad: { c: cos.c2, k: 'metal' }, spike: { c: '#d8dce4', k: 'metal' },
      visor: { c: '#1a2a44', k: 'glass' }, goggle: { c: '#7fe3ff', k: 'glass' }, gogband: { c: '#3a2a22' }, antenna: { c: '#c8ccd8', k: 'metal' }, antball: { c: cos.c2, k: 'shiny' }, scarf: { c: cos.capeC || cos.c2 },
      tact: { c: shadeHex(cos.c1, -0.2), k: 'cloth' },
    });
  }
  return p;
}

// What covers this point of the body?
function humanRule(L, cos, K) {
  const { LM, J, hc, hs, vy, T, fem, masc, cf } = K;
  const m = cos ? cos.mask : (L.mask || 'none');
  const expr = L.expr || 'neutral';
  const suitCovers = cos && cos.suit !== 'tracksuit' ? true : false;
  const waistY = T(LM.hip) - 3.6, chestY = T(LM.chest);
  const face = (X, Y, Z) => {
    // head-local coordinates in standard head units
    const x = (X - hc[0]) / hs, y = (Y - hc[1]) / hs, z = (Z - hc[2]) / hs, ax = Math.abs(x);
    return { x, y, z, ax };
  };
  const eyes = (f, lens) => {
    const { x, y, z, ax } = f;
    if (z < 3.2) return null;
    const ex = ax - 3.1, ey = y + 0.6;
    if (expr === 'hurt') { if (Math.abs(ey) < 0.5 && Math.abs(ex) < 1.6) return 'lid'; return null; }
    const inEye = (ex / 1.45) ** 2 + (ey / 1.9) ** 2 <= 1;
    if (!lens && ey > -2.05 && ey < -1.15 && ex > -1.3 && ex < 1.9 && Math.abs(ex) / 1.6 + (ey + 1.6) ** 2 < 1.4) return 'lid';
    if (lens) return inEye || ((ex / 1.8) ** 2 + (ey / 1.6) ** 2 <= 1) ? 'lens' : null;
    if (inEye) {
      if (ey < -1.05) return 'lid';
      const ix = ex + (x > 0 ? 0.15 : -0.15) * 0, iy = ey - 0.15;
      if ((ix / 1.1) ** 2 + (iy / 1.45) ** 2 <= 1) {
        if (Math.abs(ix + 0.35) < 0.4 && Math.abs(iy + 0.55) < 0.4) return 'glint';
        if ((ix / 0.45) ** 2 + (iy / 0.6) ** 2 <= 1) return 'pupil';
        return iy > 0.3 ? 'irisL' : 'iris';
      }
      return 'eyeW';
    }
    if (fem && ey > -2.1 && ey < -1.3 && ex > 0.6 && ex < 2.2) return 'lid';
    // brows
    let by = -3.3 - (expr === 'angry' ? (2.4 - ax) * 0.45 : 0) + (expr === 'sad' ? (2.4 - ax) * -0.35 : 0);
    if (ax > 1.2 && ax < 4.8 && y > by - (masc ? 1 : 0.7) && y < by) return 'brow';
    return null;
  };
  const mouth = f => {
    const { x, y, z, ax } = f;
    if (z < 3.5) return null;
    const my = 4.9;
    if (expr === 'happy' || expr === 'win') { const cy = my - 0.1 * x * x; if (ax < 2 && y > cy - 0.3 && y < cy + 0.55 + (2 - ax) * 0.35) return ax < 1.4 && y > cy + 0.1 ? 'white' : 'mouth'; return null; }
    if (expr === 'hurt' || expr === 'shout') { if ((x / 1.4) ** 2 + ((y - my - 0.3) / 1.1) ** 2 <= 1) return 'mouth'; return null; }
    const cy = my + (expr === 'angry' || expr === 'sad' ? 0.12 * x * x - 0.2 : 0);
    if (ax < (fem ? 1.9 : 1.7) && y > cy - 0.4 && y < cy + 0.45) return fem ? 'lip' : 'mouth';
    if (fem && ax < 1.2 && y >= cy + 0.45 && y < cy + 0.9) return 'lip';
    return null;
  };
  const headRule = (part, X, Y, Z) => {
    const f = face(X, Y, Z), { x, y, z, ax } = f;
    if (part === 'ear') { if (['ski', 'lucha', 'cowl', 'helmet', 'sock', 'bag', 'bucket', 'pumpkin'].includes(m) || (cos && cos.suit === 'onesie') || L.hat === 'hood' || L.hat === 'ninja') return null; return ['skin', 0]; }
    if (part === 'nose') { if (m === 'ski' || m === 'lucha') return 'ski'; if (m === 'cowl' && y < 2.6) return 'mask'; return 'skin'; }
    // masks painted onto the head
    if (m === 'ski' || m === 'lucha') {
      const e = eyes(f); if (e && e !== 'brow') return e;
      if (z > 3 && (Math.abs(ax - 3.1) / 2.3) ** 2 + ((y + 0.6) / 2.3) ** 2 <= 1) return m === 'lucha' ? ['emb', 0] : 'skin';
      if (z > 3 && (x / 2.4) ** 2 + ((y - 5) / 1.5) ** 2 <= 1) return mouth(f) || 'skin';
      if (m === 'lucha' && z > 0 && ax < 1.2 && y < -2) return 'emb';
      return ['ski', (Math.floor(y * 1.4) & 1) ? 0 : -1 * (z < 0 ? 0 : 0)];
    }
    if (m === 'cowl' || (cos && cos.suit === 'onesie' && m !== 'helmet' && y < 2.4)) {
      if (y < 2.4 || z < 1.5) { const e = m === 'cowl' ? eyes(f, true) : eyes(f); if (e && e !== 'brow') return e; return m === 'cowl' ? 'mask' : 'c1'; }
    }
    if (m === 'bandana' && y > 1.8 && z > -1) return ['mask', (Math.floor(x * 1.2 + y) & 1) ? 0 : -1];
    const e = eyes(f, m === 'domino');
    if (m === 'domino' && z > 1 && y > -3 && y < 1.6 && ax < 7.4 - Math.max(0, y) * 0.6) return e === 'lens' ? 'lens' : 'mask';
    if (m === 'shades' && z > 2 && y > -2.4 && y < 1.1 && ax < 6.4 && !(ax < 0.7 && y > 0.2)) return ['shades', y < -1.6 ? 1 : 0];
    if (m === 'groucho') { if (z > 2 && ((Math.abs(ax - 3.1) / 2.2) ** 2 + ((y + 0.6) / 2) ** 2 > 0.65 && (Math.abs(ax - 3.1) / 2.2) ** 2 + ((y + 0.6) / 2) ** 2 <= 1)) return 'frame'; if (z > 2 && ax < 3.4 && y > 3.1 && y < 4.3) return 'stache'; if (z > 2 && ax > 1 && ax < 4.6 && y > -4.4 && y < -3) return 'stache'; }
    if (m === 'undies' && y < 1.6) {
      const hole = (Math.abs(ax - 3.4) / 2.4) ** 2 + ((y + 0.4) / 2.2) ** 2 <= 1 && z > 2;
      if (!hole) return y > 0.6 ? 'band' : ((Math.floor(x * 0.8 + 20) + Math.floor(y * 0.8 + 20)) % 5 === 0 && z > 0 ? 'heart' : 'undies');
    }
    if (e) return e;
    const mo = mouth(f); if (mo) return mo;
    if (L.beard && z > 0 && y > 2.4 && (y > 3.3 || ax > 4) && !(ax < 1.9 && y > 4.3 && y < 5.4)) return 'beard';
    if (L.stache && z > 3 && ax < 2.6 && y > 3.3 && y < 4.4) return 'beard';
    if (L.scar && z > 3 && Math.abs(x - 3.6 + (y + 1) * 0.3) < 0.35 && y > -3 && y < 2) return 'scar';
    if (fem && z > 3 && (Math.abs(ax - 4.2) / 1.2) ** 2 + ((y - 2.2) / 0.6) ** 2 <= 1) return 'blush';
    if (L.hair === 'mohawk' && !hairHidden(L, cos) && y < -2 && ax > 1.8 && z < 6) return ['hair', -1];
    if (cos && suitCovers && m === 'cowl') return 'mask';
    return 'skin';
  };
  const hairRule = (prim, X, Y, Z) => {
    const f = face(X, Y, Z), { x, y, z, ax } = f;
    const st = prim.style;
    const th = Math.atan2(x, z), front = Math.max(0, Math.cos(th));
    if (st === 'short' || st === 'spiky' || st === 'quiff' || (st === 'messy' && prim.t === 'ell')) { const line = -0.6 + (1 - front) * 4.4 - front * 2.6 - (ax < 3 ? 0 : 0.6); if (y > line + (front < 0.3 ? 2.8 : 0)) return null; }
    if (st === 'ponytail' || st === 'bun') { const line = -2.8 + (1 - front) * 3; if (y > line + (front < 0.25 ? 3.4 : 0)) return null; }
    if (st === 'mohawk') { if (ax > 1.8 || y > -3) return null; }
    if (st === 'long') { const line = -2.8 + (1 - front) * 2.6 - (ax < 2.6 ? 0.8 : 0); if (y > line + (front < 0.4 ? 9 : 0)) return null; }
    if (st === 'bob') { const line = -2.6 + (1 - front) * 2; if (y > line + (front < 0.5 ? 9 : 0)) return null; }
    if (st === 'bobside') { if (z > 3.6 && ax < 6.4) return null; if (y < -3) return null; if (y > 5.6) return null; }
    if (st === 'bowl') { if (y > -1.4 + (front < 0.3 ? 2 : 0)) return null; }
    if (st === 'longback') { if (z > -0.5) return null; }
    if (st === 'afro') { if (z > 3.4 && y > -3.6) return null; if (y > 4 && z > -2) return null; }
    const strand = hash2(Math.floor(th * 9 + 40), Math.floor(y * 0.45 + 40)) < 0.3 ? -1 : 0;
    return ['hair', strand];
  };
  return (part, X, Y, Z, info, prim) => {
    switch (part) {
      case 'head': case 'nose': case 'ear': return headRule(part, X, Y, Z);
      case 'hair': return hairRule(prim, X, Y, Z);
      case 'tie': return L.hairHidden ? null : 'tie';
      case 'neck':
        if (cos && (suitCovers || cos.mask === 'cowl')) return cos.suit === 'tactical' ? 'tact' : 'c1';
        if (m === 'ski' || m === 'sock' || m === 'lucha') return 'ski';
        if (!cos && L.top === 'hoodie' && Y > T(LM.neck) + 1.4) return 'shirt';
        return ['skin', Y < T(LM.neck) + 1 ? -1 : 0];
      case 'chest': case 'waist': case 'belly': case 'bust': case 'delt': case 'pelvis': return torsoRule(part, X, Y, Z, info);
      case 'uarm': case 'farm': case 'hand': return armRule(part, X, Y, Z, info);
      case 'thigh': case 'shin': case 'foot': return legRule(part, X, Y, Z, info);
      case 'skirt': return Y > T(LM.hip) + 7.6 * cf ? null : ['pants', Math.sin(Math.atan2(X, Z) * 6) > 0.6 ? -1 : 0];
      case 'hood': return 'shirt2';
      case 'cape': return Z > -6 * cf && Math.abs(X) < J.sw - 1 && Y < T(LM.shoulder) + 3 ? 'capeIn' : 'cape';
      case 'pouch': return 'pouch'; case 'buckle': return ['gold', 0]; case 'pad': return 'pad'; case 'spike': return 'spike'; case 'scarf': return 'scarf';
      case 'held': return L.held === 'knife' ? 'steel' : 'held';
      case 'bag': { const f = face(X, Y, Z); if (f.z > 4 && (Math.abs(f.ax - 3.3) / 1.4) ** 2 + ((f.y + 0.6) / 1.3) ** 2 <= 1) return 'hole'; if (f.z > 4 && f.ax < 2.6 && Math.abs(f.y - 4.6) < 0.5) return 'bagD'; return ['bag', (Math.floor(f.x * 0.5 + f.y * 0.25) % 3 === 0) ? -1 : 0]; }
      case 'bucket': { const f = face(X, Y, Z); return ['bucket', f.y > 4 ? -1 : Math.floor(f.y) % 4 === 0 ? 1 : 0]; }
      case 'bucketH': return 'steel';
      case 'sock': { const f = face(X, Y, Z); if (f.z > 4 && (Math.abs(f.ax - 3.2) / 1.3) ** 2 + ((f.y + 0.6) / 1.2) ** 2 <= 1) return 'hole'; return Math.floor(f.y) % 7 === 0 || Math.floor(f.y) % 7 === 1 ? 'sockS' : 'sock'; }
      case 'pumpkin': { const f = face(X, Y, Z); if (f.z > 4) { const tri = (cx, cy) => f.y > cy - 1.4 && f.y < cy + 1 && Math.abs(f.x - cx) < (f.y - cy + 1.4) * 0.7; if (tri(-3.6, 0) || tri(3.6, 0) || (Math.abs(f.y - 4.6) < 0.9 && f.ax < 5 && Math.floor(f.x + 20) % 3 !== 0)) return 'glow'; } return ['pumpkin', Math.cos(Math.atan2(f.x, f.z) * 5) > 0.75 ? -1 : 0]; }
      case 'stem': return 'stem';
      case 'helmet': { const f = face(X, Y, Z); if (f.z > 3 && f.y > -3.4 && f.y < 2.4) return ['visor', 0]; if (f.z > 0 && f.ax < 1.1 && f.y < -3.4) return 'c2'; return 'mask'; }
      case 'fakenose': return 'fakenose';
      case 'cowlear': return 'mask'; case 'onesieear': return 'c1';
      case 'goggle': return 'goggle'; case 'gogband': return 'gogband'; case 'antenna': return 'antenna'; case 'antball': return 'antball';
      case 'hat': { const f = face(X, Y, Z); if (prim.cut !== undefined && f.y > prim.cut + (f.z < 0 ? 2 : 0)) return null; return ['hat', L.hat === 'beanie' && f.y > prim.cut - 1.2 ? -1 : 0]; }
      case 'brim': return 'hat2';
      case 'hoodup': { const f = face(X, Y, Z); if (f.z > 2.5 && f.y > -4.6 && f.ax < 6.4) return null; return ['hat', f.z > 1.5 ? -1 : 0]; }
      case 'ninja': { const f = face(X, Y, Z); if (f.z > 3 && f.y > -2.8 && f.y < 1.4 && f.ax < 6) return null; return 'hat'; }
    }
    return 'skin';
  };
  function torsoRule(part, X, Y, Z, info) {
    const ax = Math.abs(X);
    if (cos) {
      if (cos.belt !== 'none' && Y > waistY - 1.4 && Y < waistY + 1.4 && part !== 'delt') return 'cbelt';
      if (cos.briefs && part === 'pelvis' && Y > waistY) return 'briefs';
      if (cos.emblem !== 'none' && Z > 2 && (part === 'chest' || part === 'bust')) {
        const g = EMB[cos.emblem], gw = g[0].length, gh = g.length, sc = 1.25 * cf;
        const cx = Math.floor((X / sc) + gw / 2), cy = Math.floor((Y - chestY + 0.5) / sc + gh / 2);
        if (cx >= 0 && cy >= 0 && cx < gw && cy < gh && g[cy][cx] === '#') return 'emb';
        if (cos.suit === 'spandex' && ((X / sc) ** 2 / ((gw / 2 + 1.2) ** 2) + ((Y - chestY + 0.5) / sc) ** 2 / ((gh / 2 + 1.2) ** 2)) <= 1) return 'embBg';
      }
      return suitPattern(part, X, Y, Z, 'torso');
    }
    // civilian
    if (part === 'pelvis' && Y > waistY - 1) { if (L.bottom === 'skirt') return 'pants'; if (Y < waistY + 0.6) return ax < 1 && Z > 2 ? 'gold' : 'belt'; return 'pants'; }
    if (part === 'delt' && L.top === 'tank') return 'skin';
    if (L.top === 'tank' && part === 'chest' && Y < T(LM.chest) - 4 && ax > 3.6 && Z > -1) return ['skin', 0];
    if (L.top === 'jacket' && Z > 2 && ax < 2.4 + (Y - T(LM.shoulder)) * 0.06 && part !== 'delt') return 'under';
    if (L.top === 'jacket' && Z > 2 && Math.abs(ax - 2.4 - (Y - T(LM.shoulder)) * 0.06) < 0.6) return ['shirt', -1];
    if (L.top === 'hoodie') { if (Z > 2 && ax < 4.6 && Y > T(LM.waist) && Y < T(LM.waist) + 5) return ['shirt', Math.abs(ax - 4) < 0.6 || Y < T(LM.waist) + 0.7 ? -1 : 0]; if (Z > 3 && Math.abs(ax - 1.6) < 0.4 && Y < T(LM.chest) - 2 && Y > T(LM.chest) - 8) return 'white'; if (Y > waistY - 3) return 'shirt2'; }
    if (!cos && L.top !== 'jacket' && L.top !== 'hoodie' && Z > 3 && ax < 2.2 && Y < T(LM.shoulder) + 2.6) return ax < 1.6 - (Y - T(LM.shoulder)) * 0.25 ? 'skin' : ['shirt', -1];
    if (L.vest && Z > 0) return 'held';
    return ['shirt', L.top === 'tee' && Y > waistY - 2 ? 0 : 0];
  }
  function suitPattern(part, X, Y, Z, where, side) {
    const s = cos.suit, ax = Math.abs(X);
    let base = s === 'tactical' ? 'tact' : 'c1';
    if (s === 'armor' && (where === 'torso')) { if (Math.abs(Y - T(LM.waist) + 3) < 0.45 || Math.abs(Y - T(LM.waist) + 7.5) < 0.45 || (Z > 2 && ax < 0.45 && Y > T(LM.chest))) return ['c1', -2]; }
    if (s === 'tactical' && where === 'torso' && Z > 1 && part !== 'delt' && Y > T(LM.chest) - 6 && Y < waistY - 2) return ['c1', ((Math.floor(Y) & 3) === 0) ? -1 : 0];
    if (s === 'tracksuit') { if (where === 'torso' && Z > 3 && ax < 0.5) return 'white'; if (side === 'outer') return 'c2'; }
    if (s === 'onesie' && where === 'torso' && Z > 2.5 && (X / 4.4) ** 2 + ((Y - T(LM.waist)) / 6.5) ** 2 <= 1) return 'c2';
    switch (cos.pat) {
      case 'sides': if (where === 'torso' ? ax > K.wa * 0.72 && part !== 'delt' : side === 'outer') return 'c2'; break;
      case 'chevron': if (where === 'torso' && Z > 0 && Math.abs(Y - (T(LM.shoulder) + 2.4 + ax * 0.9)) < 1.4) return 'c2'; break;
      case 'split': if (X < 0) return 'c2'; break;
      case 'bolt': if (where === 'torso' && Z > 0) { const t = Y - T(LM.shoulder); const zx = ((t % 6) + 6) % 6 < 3 ? t % 3 : 3 - (t % 3); if (Math.abs(X - (zx * 1.2 - 2) - (t * 0.2)) < 1.1) return 'c2'; } break;
    }
    return base;
  }
  function armRule(part, X, Y, Z, info) {
    const side = Math.sign(X) * info.u > 0.35 ? 'outer' : 'inner';
    if (cos) {
      const s = cos.suit;
      if (part === 'hand') return s === 'onesie' ? 'c1' : cos.gloves !== 'none' ? 'c2' : 'skin';
      if (part === 'farm' && cos.gloves === 'long' && info.t > 0.25) return info.t < 0.36 ? ['c2', -1] : 'c2';
      if (part === 'farm' && cos.gloves === 'short' && info.t > 0.72) return info.t < 0.8 ? ['c2', -1] : 'c2';
      return suitPattern(part, X, Y, Z, 'arm', side);
    }
    if (part === 'hand') return 'skin';
    const t = L.top;
    if (t === 'tank') return 'skin';
    if (t === 'tee' && (part === 'farm' || info.t > 0.6)) return 'skin';
    if (t === 'tee' && info.t > 0.48) return ['shirt', -1];
    if ((t === 'long' || t === 'hoodie' || t === 'jacket') && part === 'farm' && info.t > 0.86) return ['shirt', -1];
    return t === 'hoodie' ? 'shirt' : 'shirt';
  }
  function legRule(part, X, Y, Z, info) {
    const side = Math.sign(X) * info.u > 0.3 ? 'outer' : 'inner';
    if (cos) {
      if (part === 'foot') return cos.suit === 'onesie' ? 'c1' : cos.boots !== 'none' ? (Y > -0.8 ? ['c2', -1] : 'c2') : (Y > -0.8 ? 'sole' : 'shoes');
      if (part === 'shin' && cos.boots === 'tall' && info.t > 0.12) return info.t < 0.22 ? ['c2', 1] : 'c2';
      if (part === 'shin' && cos.boots === 'short' && info.t > 0.62) return info.t < 0.7 ? ['c2', 1] : 'c2';
      if (part === 'thigh' && cos.briefs && info.t < 0.14 && Z > -3) return 'briefs';
      if (cos.suit === 'tactical' && part === 'thigh' && side === 'outer' && info.t > 0.3 && info.t < 0.6) return 'pouch';
      return suitPattern(part, X, Y, Z, 'leg', side);
    }
    if (part === 'foot') return Y > -0.9 ? 'sole' : 'shoes';
    if (L.bottom === 'shorts' && (part === 'shin' || info.t > 0.62)) return 'skin';
    if (L.bottom === 'skirt') return 'skin';
    if (part === 'shin' && info.t > 0.88) return ['pants', -1];
    return ['pants', side === 'inner' && part === 'thigh' && info.t < 0.25 ? -1 : 0];
  }
}

// ---------- non-human builds ----------
function buildRobot(L, o = {}) {
  const P = [], pose = o.pose || 'guard';
  const B = Object.assign({}, BUILD.buff), J = joints({ fig: 'masc' }, B, LM_STD, pose, o.ph || 0);
  for (const g of J.leg) { P.push({ t: 'cap', a: g.hip, b: g.knee, ra: 3.6, rb: 3, part: 'limb' }); P.push({ t: 'box', c: [g.knee[0], (g.knee[1] + g.ankle[1]) / 2, g.knee[2] * 0.5], h: [4, 8, 4.4], rr: [1.6, 1.6], part: 'plate' }); P.push({ t: 'box', c: [g.ankle[0], -2, 2], h: [3.6, 2, 5.4], rr: [1, 1], part: 'plate' }); P.push({ t: 'ell', c: g.knee, r: [3, 3, 3], part: 'joint' }); }
  P.push({ t: 'box', c: [0, -39, 0], h: [8, 4, 5], rr: [2, 2], part: 'plate' });
  P.push({ t: 'cap', a: [0, -48, 0], b: [0, -42, 0], ra: 4, rb: 4, part: 'limb' });
  P.push({ t: 'box', c: [0, -56, 0], h: [12, 8, 6.4], rr: [3, 3], part: 'chestR' });
  for (const a of J.arm) { P.push({ t: 'ell', c: a.sh, r: [5, 4.6, 5], part: 'plate' }); P.push({ t: 'cap', a: a.sh, b: a.el, ra: 2.6, rb: 2.4, part: 'limb' }); P.push({ t: 'cap', a: a.el, b: a.wr, ra: 3.6, rb: 3.2, part: 'plate' }); P.push({ t: 'ell', c: a.el, r: [2.6, 2.6, 2.6], part: 'joint' }); P.push({ t: 'box', c: [a.wr[0], a.wr[1] + 2, a.wr[2]], h: [3, 2.8, 3], rr: [1.2, 1.2], part: 'joint' }); }
  P.push({ t: 'cap', a: [0, -64, 0], b: [0, -68, 0], ra: 2.4, rb: 2.4, part: 'limb' });
  P.push({ t: 'box', c: [0, -75, 0], h: [7.4, 6.6, 7], rr: [2.4, 2.4], part: 'headR' });
  P.push({ t: 'cap', a: [5, -81, 0], b: [6, -88, 0], ra: 0.6, rb: 0.6, part: 'limb' }); P.push({ t: 'ell', c: [6, -88.6, 0], r: [1.3, 1.3, 1.3], part: 'eyeR' });
  const pal = { plate: { c: L.c1 || '#b8bcc8', k: 'metal' }, chestR: { c: L.c1 || '#b8bcc8', k: 'metal' }, limb: { c: '#4a4e5a', k: 'metal' }, joint: { c: '#6a6e7a', k: 'metal' }, headR: { c: L.c1 || '#b8bcc8', k: 'metal' }, eyeR: { c: L.eye || '#ff3a3a', glow: 1 }, dark: { c: '#1a1c22', flat: 3 }, acc: { c: L.c2 || '#f5c400', k: 'shiny' } };
  return {
    prims: P, pal, rule: (part, X, Y, Z) => {
      if (part === 'headR') { if (Z > 5 && Y > -77.5 && Y < -73.5 && Math.abs(X) < 5.6) return Math.abs(X - (Math.sin((o.ph || 0) * 2) * 3)) < 1.6 ? 'eyeR' : 'dark'; if (Z > 5 && Y > -71 && Y < -69.6 && Math.abs(X) < 3.6) return Math.floor(X + 9) % 2 ? 'dark' : 'joint'; return 'headR'; }
      if (part === 'chestR') { if (Z > 4 && (X / 3.4) ** 2 + ((Y + 56) / 3.4) ** 2 <= 1) return (X / 2) ** 2 + ((Y + 56) / 2) ** 2 <= 1 ? 'eyeR' : 'acc'; if (Math.abs(Y + 50) < 0.5) return ['chestR', -2]; return Math.abs(X) > 9 ? ['chestR', 0] : 'chestR'; }
      if (part === 'plate' && Math.abs(Y + 39) < 4 && Z > 3 && Math.abs(X) < 6) return Math.floor(X + 20) % 3 === 0 ? 'acc' : 'plate';
      return part;
    }
  };
}
function buildDrone(L, o = {}) {
  const P = [], ph = o.ph || 0, hy = -46 + Math.sin(ph * 3) * 2;
  P.push({ t: 'ell', c: [0, hy, 0], r: [10, 7, 10], part: 'body' });
  P.push({ t: 'ell', c: [0, hy + 5, 0], r: [6, 4, 6], part: 'under' });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    P.push({ t: 'cap', a: [x * 6, hy - 2, z * 6], b: [x * 15, hy - 5, z * 12], ra: 1.4, rb: 1.2, part: 'arm' });
    P.push({ t: 'ell', c: [x * 15, hy - 6.4, z * 12], r: [8, 0.8, 8], part: 'rotor' });
    P.push({ t: 'ell', c: [x * 15, hy - 5.2, z * 12], r: [2, 2, 2], part: 'arm' });
  }
  P.push({ t: 'cap', a: [0, hy + 8, 0], b: [0, hy + 14, 3], ra: 1.5, rb: 1.2, part: 'gun' });
  const pal = { body: { c: L.c1 || '#3a3e4a', k: 'metal' }, under: { c: '#22242c', k: 'metal' }, arm: { c: '#6a6e7a', k: 'metal' }, rotor: { c: '#c8ccd8', k: 'glass' }, eye: { c: L.eye || '#ff3a3a', glow: 1 }, gun: { c: '#22242c', k: 'metal' }, stripe: { c: L.c2 || '#f5c400', k: 'shiny' } };
  return { prims: P, pal, rule: (part, X, Y, Z) => {
    if (part === 'body') { if (Z > 6 && (X / 3) ** 2 + ((Y - hy) / 2.6) ** 2 <= 1) return 'eye'; if (Math.abs(Y - hy - 2) < 0.8) return 'stripe'; return 'body'; }
    if (part === 'rotor') return (Math.floor(Math.atan2(Z, X) * 2 + ph * 20) & 1) ? null : 'rotor';
    return part;
  } };
}
function buildGhost(L, o = {}) {
  const P = [], ph = o.ph || 0, y0 = -44 + Math.sin(ph * 2) * 2;
  P.push({ t: 'ell', c: [0, y0 - 12, 0], r: [11, 13, 9], part: 'body' });
  P.push({ t: 'sheet', tl: [-11, y0 - 12, 0], tr: [11, y0 - 12, 0], bl: [-13, y0 + 18, 1], br: [13, y0 + 18, 1], part: 'tail', folds: 4, jag: true, sway: 2, ph });
  for (const s of [-1, 1]) P.push({ t: 'cap', a: [s * 9, y0 - 6, 1], b: [s * 16, y0 + 2 + Math.sin(ph * 3 + s) * 3, 4], ra: 3, rb: 1.6, part: 'body' });
  const pal = { body: { c: L.c1 || '#d8e4ff', k: 'shiny' }, tail: { c: L.c1 || '#d8e4ff', k: 'cloth' }, hole: { c: '#1a1030', flat: 3 }, glowE: { c: L.eye || '#7fe3ff', glow: 1 } };
  return { prims: P, pal, rule: (part, X, Y, Z) => {
    if (part === 'body' && Z > 4) { const ex = Math.abs(X) - 4, ey = Y - (y0 - 14); if ((ex / 2.2) ** 2 + (ey / 3.2) ** 2 <= 1) return (ex / 0.9) ** 2 + ((ey + 0.6) / 1.2) ** 2 <= 1 ? 'glowE' : 'hole'; if ((X / 3) ** 2 + ((Y - y0 + 5) / 2.2) ** 2 <= 1) return 'hole'; }
    return part;
  } };
}
function buildBlob(L, o = {}) {
  const P = [], ph = o.ph || 0, sq = Math.sin(ph * 2.4) * 1.4;
  P.push({ t: 'ell', c: [0, -14 + sq * 0.5, 0], r: [17 + sq, 14 - sq, 14], part: 'body' });
  P.push({ t: 'ell', c: [-6, -28 + sq, 3], r: [6, 6, 6], part: 'body' }); P.push({ t: 'ell', c: [7, -26 + sq, 2], r: [5, 5, 5], part: 'body' });
  for (const [x, y, r] of [[-6, -29, 3], [7, -27, 2.4]]) P.push({ t: 'ell', c: [x, y + sq, 7.5], r: [r, r, r * 0.6], part: 'eyeB' });
  const pal = { body: { c: L.c1 || '#7dd83a', k: 'shiny' }, eyeB: { c: '#ffffff', k: 'shiny' }, pupil: { c: '#141018', flat: 3 }, mouth: { c: '#2a3a10', flat: 3 } };
  return { prims: P, pal, rule: (part, X, Y, Z) => {
    if (part === 'eyeB') { const cx = X < 0 ? -5.4 : 7.6; if ((X - cx) ** 2 + (Y - (X < 0 ? -28.4 : -26.4) - sq) ** 2 < 1.6) return 'pupil'; return 'eyeB'; }
    if (part === 'body' && Z > 8 && Y > -16 + sq && Y < -11 + sq && Math.abs(X) < 7 - (Y + 14 - sq) * 0.6) return 'mouth';
    if (part === 'body' && hash2(Math.floor(X * 0.5 + 40), Math.floor(Y * 0.5 + 40)) < 0.05) return ['body', 1];
    return part;
  } };
}
const BUILDERS = { human: buildHuman, robot: buildRobot, drone: buildDrone, ghost: buildGhost, blob: buildBlob };

// ---------- cached sprites ----------
const SPRITE_CACHE = new Map();
function spriteKey(L, o) { return JSON.stringify([L, o.view, o.scale, o.pose, o.ph, o.chibi, o.sway]); }
// 'q' = three-quarter view facing left (enemies), 'qb' = three-quarter from behind facing right (your hero), 'qr' = three-quarter facing right
const VIEW_YAW = { front: 0, back: Math.PI, left: -Math.PI / 2, right: Math.PI / 2, q: -0.6, qr: 0.6, qb: Math.PI - 0.62 };
// view: 'front' | 'back' | 'left' | 'right'
function sprite(L, o = {}) {
  const key = spriteKey(L, o);
  let s = SPRITE_CACHE.get(key);
  if (s) return s;
  if (SPRITE_CACHE.size > 600) SPRITE_CACHE.clear();
  const sc = o.scale || 1, kind = L.kind || 'human';
  const model = BUILDERS[kind](L, o);
  const yaw = VIEW_YAW[o.view || 'front'];
  const w = Math.ceil(84 * sc) + 4, h = Math.ceil(((o.chibi ? 66 : 108)) * sc) + 4;
  const img = renderModel(model, { scale: sc, yaw, w, h, ox: w / 2, oy: h - 3 });
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(img, 0, 0);
  s = { cv, w, h, ax: w / 2, ay: h - 3 };
  SPRITE_CACHE.set(key, s);
  return s;
}
// white silhouette for hit flashes
const FLASH_CACHE = new WeakMap();
function flashOf(s, col = '#ffffff') {
  let f = FLASH_CACHE.get(s.cv); if (f && f.col === col) return f.cv;
  const cv = document.createElement('canvas'); cv.width = s.w; cv.height = s.h; const c = cv.getContext('2d');
  c.drawImage(s.cv, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = col; c.fillRect(0, 0, s.w, s.h);
  FLASH_CACHE.set(s.cv, { cv, col }); return cv;
}
function drawSprite(c, s, x, y, o = {}) {
  c.save();
  if (o.alpha !== undefined) c.globalAlpha = o.alpha;
  const img = o.flash ? flashOf(s, o.flash) : s.cv;
  if (o.flip) { c.translate(Math.round(x), Math.round(y)); c.scale(-1, 1); c.drawImage(img, -s.ax, -s.ay); }
  else c.drawImage(img, Math.round(x - s.ax), Math.round(y - s.ay));
  c.restore();
}
