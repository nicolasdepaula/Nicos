// ============================================================
//  SUPER RANDOM — the hero
// ============================================================
// The player hero, copied from the base-body sheet: every outfit is the sheet's own figure (js/herodata.js),
// recoloured part by part, with the traced heads and hair from the hair sheets on top.
// Views: 'fight'    standing, as drawn on the sheet (creator, hub)
//        'portrait' head and shoulders (the hero card)
//        'battle'   over the shoulder from behind, with the punch frames
//        'back'     straight from behind, the back of the head in full (cutscenes)

const HFIG_ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&*+-/:;<=>?@^_|~(){}[],';
const HERO_OUTFITS = {
  M1: { c: ['Hoodie & cargos', 'Shirt & chinos', 'Jacket & jeans'], h: ['Vee suit', 'Red panel suit', 'White coat'] },
  M2: { c: ['Field jacket', 'Flannel & jeans', 'Sweater & trousers'], h: ['Armoured suit', 'Combat suit', 'Caped suit'] },
  M3: { c: ['Tee & cargos', 'Shearling & jeans', 'Hoodie & shorts'], h: ['Gold armour', 'Tactical armour', 'Caped tunic'] },
  F1: { c: ['Hoodie & cargos', 'Blouse & trousers', 'Crop top & cargos'], h: ['Vee suit', 'Red panel suit', 'White coat'] },
  F2: { c: ['Field jacket', 'Sweater & long skirt', 'Flannel & shorts'], h: ['Armoured suit', 'Combat suit', 'Caped suit'] },
  F3: { c: ['Tee & cargos', 'Blouse & trousers', 'Hoodie & shorts'], h: ['Gold vee suit', 'Tactical armour', 'Caped suit'] },
};
// figures whose cape hangs behind them, so their back view is covered by it
const HERO_CAPED = { M2h3: 1, M3h3: 1, F2h3: 1, F3h3: 1 };

function heroRow(L) {
  const b = L.body || 'average';
  if (L.fig === 'fem') return b === 'lean' || b === 'skinny' ? 'F1' : b === 'curvy' || b === 'stocky' || b === 'buff' || b === 'round' ? 'F3' : 'F2';
  return b === 'lean' || b === 'skinny' ? 'M1' : b === 'stocky' || b === 'buff' || b === 'round' || b === 'curvy' ? 'M3' : 'M2';
}
const heroFit = (n) => Math.min(3, Math.max(1, +n || 1));
function heroFigName(L) {
  const cos = L.outfit === 'costume' && L.cos;
  return heroRow(L) + (cos ? 'h' + heroFit(cos.fit) : 'c' + heroFit(L.fit));
}
function heroOutfitLabel(L, costume) {
  const r = HERO_OUTFITS[heroRow(L)];
  return costume ? r.h[heroFit(L.cos && L.cos.fit) - 1] : r.c[heroFit(L.fit) - 1];
}

// ---------- colour helpers (Lab, so a new colour keeps the drawn shading) ----------
function rgb2lab([r, g, b]) {
  const f = (c) => { c /= 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92; };
  const R = f(r), G2 = f(g), B = f(b);
  let x = (R * 0.4124 + G2 * 0.3576 + B * 0.1805) / 0.95047, y = R * 0.2126 + G2 * 0.7152 + B * 0.0722, z = (R * 0.0193 + G2 * 0.1192 + B * 0.9505) / 1.08883;
  const h = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  x = h(x); y = h(y); z = h(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
function lab2rgb([L, a, b]) {
  let y = (L + 16) / 116, x = a / 500 + y, z = y - b / 200;
  const h = (t) => t * t * t > 0.008856 ? t * t * t : (t - 16 / 116) / 7.787;
  x = h(x) * 0.95047; y = h(y); z = h(z) * 1.08883;
  const g = (c) => { c = c > 0.0031308 ? 1.055 * Math.pow(c, 1 / 2.4) - 0.055 : 12.92 * c; return Math.max(0, Math.min(255, Math.round(c * 255))); };
  return [g(x * 3.2406 - y * 1.5372 - z * 0.4986), g(-x * 0.9689 + y * 1.8758 + z * 0.0415), g(x * 0.0557 - y * 0.204 + z * 1.057)];
}

// ---------- decoding ----------
const HFIG_CACHE = {};
function heroFig(name) {
  if (HFIG_CACHE[name]) return HFIG_CACHE[name];
  const F = HERO_FIGS[name], idx = new Int16Array(F.w * F.h).fill(-1);
  let j = 0;
  const s = F.px;
  for (let i = 0; i < s.length;) {
    const ch = s[i++]; let n = 0;
    while (i < s.length && s[i] >= '0' && s[i] <= '9') n = n * 10 + (s.charCodeAt(i++) - 48);
    n = n || 1;
    const v = ch === '.' ? -1 : HFIG_ALPHA.indexOf(ch);
    for (let k = 0; k < n; k++) idx[j++] = v;
  }
  // drop the specks left from the sheet's own hair: anything not joined to the figure
  const seen = new Uint8Array(F.w * F.h);
  for (let j0 = 0; j0 < idx.length; j0++) {
    if (idx[j0] < 0 || seen[j0]) continue;
    const st = [j0], part = []; seen[j0] = 1;
    while (st.length) {
      const j = st.pop(), x = j % F.w, y = (j - x) / F.w; part.push(j);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= F.w || Y >= F.h) continue;
        const n = Y * F.w + X; if (!seen[n] && idx[n] >= 0) { seen[n] = 1; st.push(n); }
      }
    }
    if (part.length < 30) for (const j of part) idx[j] = -1;
  }
  const pal = F.pal.map(hex2rgb), count = new Array(pal.length).fill(0);
  for (const v of idx) if (v >= 0) count[v]++;
  // each role's average colour, which a chosen colour replaces
  const mean = {};
  pal.forEach((c, i) => {
    const r = F.role[i], m = mean[r] || (mean[r] = { L: 0, a: 0, b: 0, n: 0 }), lab = rgb2lab(c);
    m.L += lab[0] * count[i]; m.a += lab[1] * count[i]; m.b += lab[2] * count[i]; m.n += count[i];
  });
  for (const r in mean) { const m = mean[r]; if (m.n) { m.L /= m.n; m.a /= m.n; m.b /= m.n; } }
  return (HFIG_CACHE[name] = { name, w: F.w, h: F.h, neck: F.neck, waist: F.waist, fx: F.fx, pal, lab: pal.map(rgb2lab), role: F.role, idx, mean, count });
}
// the colour each role is drawn in (null keeps the sheet's own)
function heroRoleColours(L) {
  const cos = L.outfit === 'costume' && L.cos;
  const ok = (c) => c && c !== 'orig' ? c : null;
  return {
    s: L.skin || null,
    t: cos ? null : ok(L.shirt), u: cos ? null : ok(L.under), p: cos ? null : ok(L.pants), f: cos ? null : ok(L.shoes),
    a: cos ? ok(cos.c1) : null, b: cos ? ok(cos.c2) : null, c: cos ? ok(cos.c3) : null,
  };
}
// whether an outfit has a part of this role
const heroFigHas = (L, role) => { const m = heroFig(heroFigName(L)).mean[role]; return !!(m && m.n > 20); };
// a role's own colour on the sheet, for the creator's first swatch
function heroRoleHex(L, role) {
  const fig = heroFig(heroFigName(L)), m = fig.mean[role];
  if (!m || !m.n) return null;
  return '#' + lab2rgb([m.L, m.a, m.b]).map(v => v.toString(16).padStart(2, '0')).join('');
}
function heroPalette(fig, L) {
  const want = heroRoleColours(L), out = [], tgt = {};
  for (const r in want) if (want[r] && fig.mean[r] && fig.mean[r].n) tgt[r] = rgb2lab(hex2rgb(want[r]));
  fig.pal.forEach((c, i) => {
    const r = fig.role[i];
    if (r === 'k') { out.push(INK.slice()); return; }
    const T = tgt[r]; if (!T) { out.push(c); return; }
    const m = fig.mean[r], e = rgb2lab(c);
    // keep how far each drawn tone sits from the part's average, so the shading survives the new colour
    const span = T[0] > 80 ? 0.8 : T[0] < 25 ? 0.75 : 1;
    out.push(lab2rgb([Math.max(3, Math.min(99, T[0] + (e[0] - m.L) * span)), T[1] + (e[1] - m.a) * 0.4, T[2] + (e[2] - m.b) * 0.4]));
  });
  return out;
}

// ---------- pixel maps ----------
// a map is { w, h, idx } of palette indices (-1 empty)
const mapNew = (w, h) => ({ w, h, idx: new Int16Array(w * h).fill(-1) });
function mapCopy(fig, pad) {
  const M = mapNew(fig.w + pad[0] + pad[2], fig.h + pad[1] + pad[3]);
  for (let y = 0; y < fig.h; y++) for (let x = 0; x < fig.w; x++) M.idx[(y + pad[1]) * M.w + x + pad[0]] = fig.idx[y * fig.w + x];
  return M;
}
const mAt = (M, x, y) => x < 0 || y < 0 || x >= M.w || y >= M.h ? -1 : M.idx[y * M.w + x];
const mSet = (M, x, y, v) => { if (x >= 0 && y >= 0 && x < M.w && y < M.h) M.idx[y * M.w + x] = v; };
const inkIndex = (fig) => fig.role.indexOf('k');
// close every open edge with ink
function mapOutline(M, fig) {
  const K = inkIndex(fig), add = [];
  for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) {
    const v = M.idx[y * M.w + x]; if (v < 0 || v === K) continue;
    if (mAt(M, x - 1, y) < 0 || mAt(M, x + 1, y) < 0 || mAt(M, x, y - 1) < 0 || mAt(M, x, y + 1) < 0) add.push(y * M.w + x);
  }
  for (const j of add) M.idx[j] = K;
}

// ---------- views ----------
const HERO_FIST = {};
function headInto(img, hd, hx, hy) {
  const d = img.data, hdd = hd.img.data, W = img.width, H = img.height;
  const dx = Math.round(hx - hd.cx), dy = Math.round(hy - hd.chin);
  for (let y = 0; y < hd.img.height; y++) for (let x = 0; x < hd.img.width; x++) {
    const i = (y * hd.img.width + x) * 4; if (!hdd[i + 3]) continue;
    const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    const j = (Y * W + X) * 4; d[j] = hdd[i]; d[j + 1] = hdd[i + 1]; d[j + 2] = hdd[i + 2]; d[j + 3] = 255;
  }
}
function paintMap(M, pal) {
  const img = new ImageData(M.w, M.h), d = img.data;
  for (let j = 0; j < M.w * M.h; j++) {
    const v = M.idx[j]; if (v < 0) continue;
    const c = pal[v]; d[j * 4] = c[0]; d[j * 4 + 1] = c[1]; d[j * 4 + 2] = c[2]; d[j * 4 + 3] = 255;
  }
  return img;
}
function outlineImage(img) {
  const d = img.data, W = img.width, H = img.height, add = [];
  const on = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const j = (y * W + x) * 4; return d[j + 3] && !(d[j] === INK[0] && d[j + 1] === INK[1] && d[j + 2] === INK[2]); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = y * W + x; if (d[j * 4 + 3]) continue;
    if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) add.push(j);
  }
  for (const j of add) { d[j * 4] = INK[0]; d[j * 4 + 1] = INK[1]; d[j * 4 + 2] = INK[2]; d[j * 4 + 3] = 255; }
}
// a costume's chest emblem
function heroEmblem(img, L, x, y) {
  const cos = L.outfit === 'costume' && L.cos; if (!cos || !cos.emblem || cos.emblem === 'none' || !EMB[cos.emblem]) return;
  const g = EMB[cos.emblem], Rm = ramp(cos.emblem === 'chili' ? '#ff3a2a' : cos.c2 && cos.c2 !== 'orig' ? cos.c2 : '#f5c400'), d = img.data;
  const ex = Math.round(x - g[0].length / 2), ey = Math.round(y - g.length / 2);
  g.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch !== '#') return; const X = ex + c, Y = ey + r; if (X < 0 || Y < 0 || X >= img.width || Y >= img.height) return;
    const j = (Y * img.width + X) * 4; if (!d[j + 3]) return;
    const col = Rm[c === row.length - 1 ? 2 : 3]; d[j] = col[0]; d[j + 1] = col[1]; d[j + 2] = col[2];
  }));
}

// the front: the sheet figure as drawn, with the chosen head
function heroFront(L) {
  const fig = heroFig(heroFigName(L)), pad = [6, 8, 6, 1];
  const M = mapCopy(fig, pad);
  const img = paintMap(M, heroPalette(fig, L));
  headInto(img, headLayer(L, 'fight'), pad[0] + fig.fx + 0.5, pad[1] + fig.neck + 1);
  heroEmblem(img, L, pad[0] + fig.fx + 0.5, pad[1] + fig.neck + Math.round(fig.h * 0.12));
  outlineImage(img);
  return { img, fig, ox: pad[0], oy: pad[1] };
}

// the back: the figure mirrored, with the front's inner layers and details covered by the outer colour
function heroBackMap(L) {
  const fig = heroFig(heroFigName(L)), k = 0.86;
  const w = Math.round(fig.w * k), h = Math.round(fig.h * k), pad = [5, 4, 5, 1];
  const M = mapNew(w + pad[0] + pad[2], h + pad[1] + pad[3]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = fig.w - 1 - Math.min(fig.w - 1, Math.floor((x + 0.5) / k)), sy = Math.min(fig.h - 1, Math.floor((y + 0.5) / k));
    M.idx[(y + pad[1]) * M.w + x + pad[0]] = fig.idx[sy * fig.w + sx];
  }
  const ox = pad[0], oy = pad[1], neck = Math.round(fig.neck * k), waist = Math.round(fig.waist * k), cx = ox + (fig.w - fig.fx) * k;
  const cos = L.outfit === 'costume' && L.cos, K = inkIndex(fig), lab = fig.lab;
  // the commonest colour in a box, skipping ink and skin
  const commonest = (x0, y0, x1, y1) => {
    const n = {}; let best = -1, bn = 0;
    for (let y = Math.round(y0); y <= y1; y++) for (let x = Math.round(x0); x <= x1; x++) {
      const v = mAt(M, x, y); if (v < 0 || v === K || fig.role[v] === 's') continue;
      n[v] = (n[v] || 0) + 1; if (n[v] > bn) { bn = n[v]; best = v; }
    }
    return best;
  };
  // every drawn tone of the same cloth as one colour, darkest first
  const family = (v) => {
    if (v < 0) return [];
    const list = [];
    for (let i = 0; i < fig.pal.length; i++) if (fig.role[i] !== 'k' && fig.count[i] > 2 && Math.hypot(lab[i][1] - lab[v][1], lab[i][2] - lab[v][2]) < 11 && Math.abs(lab[i][0] - lab[v][0]) < 17) list.push(i);
    return list.sort((a, b) => lab[a][0] - lab[b][0]);
  };
  const nearest = (list, v) => { let b = list[0], bd = 1e9; for (const i of list) { const d = Math.abs(lab[i][0] - lab[v][0]); if (d < bd) { bd = d; b = i; } } return b; };
  // the back of the top is the colour at the shoulders: whatever shows down the front (a shirt under an open
  // jacket, a zip, buttons, a print) is covered by it
  const top = oy + neck + 1, bottom = oy + waist + 1, outer = (() => {
    // the cloth that covers most of the torso (the jacket, not the shirt under it)
    const area = {};
    for (let y = top + 2; y <= bottom; y++) for (let x = 0; x < M.w; x++) { const v = mAt(M, x, y); if (v >= 0 && v !== K && fig.role[v] !== 's') area[v] = (area[v] || 0) + 1; }
    let best = [], bn = 0;
    for (const v in area) { const f = family(+v), n = f.reduce((t, i) => t + (area[i] || 0), 0); if (n > bn) { bn = n; best = f; } }
    return best;
  })();
  // a covered pixel takes the outer cloth's commonest tone, a step darker or lighter where it was shaded or lit
  const mainAt = outer.length ? outer.indexOf(outer.reduce((b, i) => fig.count[i] > fig.count[b] ? i : b, outer[0])) : 0;
  const cover = (v) => { const m = fig.mean[fig.role[v]], d = m ? lab[v][0] - m.L : 0; return outer[Math.max(0, Math.min(outer.length - 1, mainAt + (d < -12 ? -1 : d > 12 ? 1 : 0)))]; };
  if (outer.length) for (let y = top; y <= bottom; y++) for (let x = 0; x < M.w; x++) {
    const v = mAt(M, x, y); if (v < 0) continue;
    // the layer underneath only shows at the front; elsewhere only the middle of the back is covered
    if (Math.abs(x - cx) > w * 0.3 && fig.role[v] !== 'u') continue;
    if (v === K) { if (y > top + 2 && mAt(M, x - 1, y) >= 0 && mAt(M, x + 1, y) >= 0 && mAt(M, x, y - 1) >= 0 && mAt(M, x, y + 1) >= 0) mSet(M, x, y, outer[Math.min(1, outer.length - 1)]); continue; }
    if (outer.includes(v)) continue;
    if (fig.role[v] === 's' && fig.name === 'F1c3' && y > top + (bottom - top) * 0.5) continue; // the bare midriff under the crop top
    mSet(M, x, y, cover(v));
  }
  // a cape hangs over the whole back, in the colour it shows at the sides
  if (cos && HERO_CAPED[fig.name]) {
    const edgeN = {}; let ev = -1, en = 0;
    for (let y = oy + Math.round(h * 0.55); y < oy + Math.round(h * 0.85); y++) {
      let l = -1, r = -1; for (let x = 0; x < M.w; x++) if (mAt(M, x, y) >= 0) { if (l < 0) l = x; r = x; }
      for (const x of [l + 1, l + 2, r - 1, r - 2]) { const v = mAt(M, x, y); if (v >= 0 && v !== K) { edgeN[v] = (edgeN[v] || 0) + 1; if (edgeN[v] > en) { en = edgeN[v]; ev = v; } } }
    }
    const cape = family(ev);
    if (cape.length) {
      const c0 = oy + neck + 1, c1 = oy + Math.round(h * 0.9);
      for (let y = c0; y < c1; y++) {
        const t = (y - c0) / (c1 - c0), half = w * (0.38 + 0.12 * t);
        for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) {
          if (mAt(M, x, y) < 0 && y < oy + waist) continue;
          if (mAt(M, x, y) >= 0 && fig.role[mAt(M, x, y)] === 's' && y < c0 + 2) continue;
          // lit from the upper left, with two soft folds
          const u = (x - cx) / half, fold = Math.cos(u * 5.2 + 0.6);
          const tone = u > 0.7 ? 0 : fold < -0.55 ? 1 : u < -0.3 && fold > 0.4 ? 3 : 2;
          mSet(M, x, y, cape[Math.round(tone / 3 * (cape.length - 1))]);
        }
      }
    }
  }
  mapOutline(M, fig);
  return { M, fig, ox, oy, w, h, neck, cx };
}
function heroBackView(L, frame, battle) {
  const B = heroBackMap(L);
  const img = paintMap(B.M, heroPalette(B.fig, L));
  headInto(img, headLayer(L, battle ? 'battle' : 'back', frame), B.cx, B.oy + B.neck + 1);
  outlineImage(img);
  return Object.assign(B, { img });
}

// the over-the-shoulder battle view: the back, cropped at the hips, with the punching arm drawn on top
const BATTLE_FRAME = { W: 62, H: 54 };
function heroBattle(L, pose, frame) {
  const B = heroBackView(L, frame, true), { W, H } = BATTLE_FRAME;
  const out = new ImageData(W, H), d = out.data, s = B.img.data;
  const lean = pose === 'wind' ? [-2, 2] : pose === 'strike' ? [3, -1] : pose === 'hurt' ? [-3, 1] : pose === 'recover' ? [1, 0] : [0, 0];
  const dx = Math.round(21 - B.cx) + lean[0], dy = Math.round(12 - B.oy - B.neck + 12) + lean[1];
  for (let y = 0; y < B.img.height; y++) for (let x = 0; x < B.img.width; x++) {
    const i = (y * B.img.width + x) * 4; if (!s[i + 3]) continue;
    const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    const j = (Y * W + X) * 4; d[j] = s[i]; d[j + 1] = s[i + 1]; d[j + 2] = s[i + 2]; d[j + 3] = 255;
  }
  // the near shoulder and the fist it throws
  const pal = heroPalette(B.fig, L), fig = B.fig;
  const shX = Math.round(B.cx + B.w * 0.3) + dx, shY = B.oy + B.neck + 7 + dy;
  const sample = (x, y) => { x = Math.max(0, Math.min(W - 1, x)); y = Math.max(0, Math.min(H - 1, y)); const j = (y * W + x) * 4; return d[j + 3] && !(d[j] === INK[0] && d[j + 1] === INK[1] && d[j + 2] === INK[2]) ? [d[j], d[j + 1], d[j + 2]] : null; };
  const sleeve = sample(shX + 2, shY + 3) || sample(shX, shY + 4) || [120, 120, 140];
  let si = -1; for (let i = 0; i < fig.role.length; i++) if (fig.role[i] === 's' && (si < 0 || fig.count[i] > fig.count[si])) si = i;
  const skinC = si >= 0 ? pal[si] : hex2rgb(L.skin || '#f6c9a0');
  const fistAt = pose === 'strike' ? [shX + 17, shY - 15] : pose === 'wind' ? [shX - 1, shY + 6] : [shX + 2, shY - 4];
  if (pose === 'strike' || pose === 'wind') {
    const tone = (c, f) => c.map(v => Math.max(0, Math.min(255, Math.round(v * f))));
    const disc = (x, y, r, c) => { for (let yy = Math.floor(y - r); yy <= y + r; yy++) for (let xx = Math.floor(x - r); xx <= x + r; xx++) if ((xx - x) ** 2 + (yy - y) ** 2 <= r * r && xx >= 0 && yy >= 0 && xx < W && yy < H) { const j = (yy * W + xx) * 4; d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255; } };
    const [fx, fy] = fistAt, n = 14;
    for (let i = 0; i <= n; i++) { const t = i / n; disc(shX + (fx - shX) * t, shY + (fy - shY) * t, 3.2, tone(sleeve, 0.82)); disc(shX + (fx - shX) * t - 0.6, shY + (fy - shY) * t - 0.8, 2, sleeve); }
    disc(fx, fy, 3.6, tone(skinC, 0.85)); disc(fx - 0.6, fy - 0.8, 2.6, skinC);
  }
  outlineImage(out);
  HERO_FIST[pose] = [fistAt[0], fistAt[1]];
  return { img: out, anchor: [21, H] };
}

function heroPortrait(L) {
  const fig = heroFig(heroFigName(L)), W = 44, H = 40, chinY = 29;
  const img = new ImageData(W, H), d = img.data, pal = heroPalette(fig, L);
  // the shoulders under the chin
  const sx = Math.round(fig.fx - W / 2 + 0.5), sy = fig.neck + 1 - chinY;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const fy = y + sy, fx = x + sx; if (fy < fig.neck || fy >= fig.h || fx < 0 || fx >= fig.w) continue;
    const v = fig.idx[fy * fig.w + fx]; if (v < 0) continue;
    const c = pal[v], j = (y * W + x) * 4;
    d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255;
  }
  headInto(img, headLayer(L, 'portrait'), W / 2 + 0.5, chinY + 1);
  return { img, anchor: [0, 0] };
}

const HERO_VIEW_OF = { qr: 'fight', q: 'fight', fight: 'fight', portrait: 'portrait', qb: 'battle', battle: 'battle', back: 'back' };
function heroImage(L, view, pose, frame) {
  if (view === 'battle') return heroBattle(L, pose, frame);
  if (view === 'portrait') return heroPortrait(L);
  if (view === 'back') { const B = heroBackView(L, 0, false); return { img: B.img, anchor: [Math.round(B.cx), B.img.height] }; }
  const F = heroFront(L);
  return { img: F.img, anchor: [Math.round(F.ox + F.fig.fx), F.img.height - 1] };
}
function heroSprite(L, o = {}) {
  const view = HERO_VIEW_OF[o.view] || 'fight', sc = Math.max(1, Math.round(o.scale || 1));
  const pose = view === 'battle' ? (['wind', 'strike', 'recover', 'hurt'].includes(o.pose) ? o.pose : 'guard') : 'guard', fr = view === 'battle' ? (o.frame || 0) : 0;
  const key = JSON.stringify(['hero2', L, view, sc, pose, fr]);
  let s = SPRITE_CACHE.get(key); if (s) return s;
  if (SPRITE_CACHE.size > 400) SPRITE_CACHE.clear();
  const { img, anchor } = heroImage(L, view, pose, fr);
  const base = document.createElement('canvas'); base.width = img.width; base.height = img.height; base.getContext('2d').putImageData(img, 0, 0);
  const cv = document.createElement('canvas'); cv.width = img.width * sc; cv.height = img.height * sc;
  const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(base, 0, 0, cv.width, cv.height);
  s = { cv, w: cv.width, h: cv.height, ax: anchor[0] * sc, ay: anchor[1] * sc };
  SPRITE_CACHE.set(key, s);
  return s;
}
