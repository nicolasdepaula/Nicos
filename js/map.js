// ============================================================
//  SUPER RANDOM — the city map
// ============================================================
// Tiles: '#' building  '.' pavement  '=' road  '"' danger zone (random fights)  'g' grass  '~' water  'p' pier
// 'T' tree  'b' bench  'l' lamp  'x' crate  'o' barrel  'c' parked car  'h' hydrant  'n' sign  'F' fountain  'X' police barricade
// 'H' hideout door  'S' shop door  'C' safehouse door
const TS = 16, MAP_W = 100, MAP_H = 24;
const SOLID = new Set(['#', '~', 'T', 'b', 'l', 'x', 'o', 'c', 'h', 'n', 'F', 'X', 'H', 'S', 'C']);
const MAP = (() => {
  const g = Array.from({ length: MAP_H }, () => Array(MAP_W).fill('#'));
  const fill = (x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = ch; };
  const set = (x, y, ch) => { g[y][x] = ch; };
  fill(0, 10, 99, 10, '.'); fill(0, 11, 99, 12, '='); fill(0, 13, 99, 13, '.');
  for (let d = 0; d < 5; d++) {
    const o = d * 20;
    fill(o + 1, 3, o + 5, 9, '"');
    fill(o + 8, 4, o + 15, 9, '.');
    fill(o + 17, 4, o + 18, 9, '"');
    fill(o + 2, 14, o + 8, 19, 'g');
    fill(o + 11, 14, o + 17, 21, '"');
    set(o + 7, 9, d ? 'C' : 'H'); set(o + 16, 9, 'S');
    set(o + 9, 13, 'n'); set(o + 4, 10, 'l'); set(o + 13, 13, 'l');
    if (d < 4) fill(o + 19, 10, o + 19, 13, 'X');
    // plaza details
    set(o + 9, 5, 'T'); set(o + 14, 5, 'T'); set(o + 11, 7, 'b'); set(o + 12, 7, 'b');
    if (d === 0) { set(o + 3, 15, 'T'); set(o + 7, 15, 'T'); set(o + 3, 18, 'T'); set(o + 6, 17, 'F'); set(o + 5, 15, 'b'); set(o + 2, 5, 'o'); set(o + 5, 7, 'x'); set(o + 14, 17, 'x'); set(o + 16, 19, 'o'); set(o + 1, 13, 'h'); }
    if (d === 1) { fill(o + 0, 17, o + 19, 22, '~'); fill(o + 2, 14, o + 8, 16, '.'); fill(o + 5, 17, o + 6, 21, 'p'); fill(o + 14, 17, o + 15, 20, 'p'); fill(o + 11, 14, o + 17, 16, '"'); set(o + 3, 14, 'x'); set(o + 3, 15, 'x'); set(o + 8, 14, 'o'); set(o + 2, 4, 'x'); set(o + 12, 16, 'x'); }
    if (d === 2) { fill(o + 2, 14, o + 8, 19, '.'); set(o + 3, 15, 'o'); set(o + 4, 15, 'o'); set(o + 7, 17, 'x'); set(o + 7, 18, 'x'); set(o + 3, 18, 'c'); set(o + 4, 18, 'c'); set(o + 3, 6, 'o'); set(o + 13, 18, 'x'); set(o + 15, 15, 'o'); }
    if (d === 3) { set(o + 2, 14, 'T'); set(o + 8, 14, 'T'); set(o + 2, 19, 'T'); set(o + 8, 19, 'T'); set(o + 5, 16, 'F'); set(o + 12, 15, 'T'); set(o + 16, 20, 'T'); set(o + 3, 4, 'T'); }
    if (d === 4) { fill(o + 2, 14, o + 8, 19, '.'); set(o + 5, 16, 'F'); set(o + 2, 14, 'l'); set(o + 8, 14, 'l'); set(o + 13, 19, 'x'); }
    set(o + 14, 13, 'c'); set(o + 15, 13, 'c');
  }
  return g.map(r => r.join(''));
})();
const tileAt = (x, y) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) ? '#' : MAP[y][x];
const districtAt = x => Math.max(0, Math.min(4, Math.floor(x / 20)));

const DSTYLE = [
  { wall: '#b5523b', wall2: '#8e3d2e', roof: '#6a3a3a', roof2: '#7e4a44', win: '#ffd27a', pave: '#c9c0b0', pave2: '#b4aa98', road: '#4a4852', grass: '#5fae4a', grass2: '#4e9840', danger: '#4a3a4a', danger2: '#3a2c3c', tint: 'rgba(255,170,90,0.07)' },
  { wall: '#5f8494', wall2: '#466674', roof: '#3e4c5e', roof2: '#4a5a6e', win: '#ffe6a0', pave: '#b8a382', pave2: '#a08a68', road: '#45444e', grass: '#5a9a50', grass2: '#4a8a44', danger: '#3a3f44', danger2: '#2c3236', tint: 'rgba(255,120,80,0.12)' },
  { wall: '#8c867a', wall2: '#6c675e', roof: '#55524c', roof2: '#625e57', win: '#c8f0ff', pave: '#9a948a', pave2: '#88827a', road: '#3e3d44', grass: '#6a7a50', grass2: '#5a6a44', danger: '#3a3634', danger2: '#2a2624', tint: 'rgba(120,160,90,0.1)' },
  { wall: '#e6d8bc', wall2: '#c4b294', roof: '#5a4a72', roof2: '#6a5a84', win: '#ffe9a8', pave: '#d8d0c8', pave2: '#c4bab0', road: '#3a3848', grass: '#3f8a55', grass2: '#337848', danger: '#2c3a34', danger2: '#20302a', tint: 'rgba(40,40,120,0.22)' },
  { wall: '#33507e', wall2: '#243a60', roof: '#1e2a46', roof2: '#26365a', win: '#7ff0ff', pave: '#6e6e8e', pave2: '#5e5e7c', road: '#2a283a', grass: '#3a6a5a', grass2: '#2e5a4c', danger: '#2a1a3a', danger2: '#1e1230', tint: 'rgba(60,20,120,0.26)' },
];

// ---------- pre-rendered map ----------
let MAP_CV = null;
function px(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
function renderMap() {
  const cv = document.createElement('canvas'); cv.width = MAP_W * TS; cv.height = MAP_H * TS;
  const c = cv.getContext('2d');
  const isB = (x, y) => { const t = tileAt(x, y); return t === '#' || t === 'H' || t === 'S' || t === 'C'; };
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const t = MAP[y][x], S = DSTYLE[districtAt(x)], X = x * TS, Y = y * TS, r = hash2(x, y);
    // ground under everything
    const nb = [tileAt(x - 1, y), tileAt(x + 1, y), tileAt(x, y - 1), tileAt(x, y + 1)];
    const under = '"gp~=.'.includes(t) ? t : t === 'X' ? (y === 11 || y === 12 ? '=' : '.') : nb.includes('g') ? 'g' : nb.includes('"') && !nb.includes('.') ? '"' : '.';
    groundTile(c, under, X, Y, x, y, S, r);
    if (isB(x, y)) buildingTile(c, t, X, Y, x, y, S, r, isB);
  }
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) { const t = MAP[y][x]; if (!SOLID.has(t) || t === '#' || t === 'X' || t === '~' || 'HSC'.includes(t)) continue; objectTile(c, t, x * TS, y * TS, x, y, DSTYLE[districtAt(x)], hash2(x, y)); }
  MAP_CV = cv;
}
function groundTile(c, t, X, Y, x, y, S, r) {
  if (t === '=') {
    px(c, X, Y, TS, TS, S.road);
    for (let i = 0; i < 6; i++) px(c, X + Math.floor(hash2(x * 7 + i, y) * 16), Y + Math.floor(hash2(x, y * 5 + i) * 16), 1, 1, shadeHex(S.road, hash2(i, x) < 0.5 ? 0.04 : -0.04));
    if (y === 11) { px(c, X, Y, TS, 1, '#2a2830'); if (x % 3 !== 2) px(c, X + 2, Y + 15, 10, 2, '#e8c040'); }
    if (y === 12) px(c, X, Y + 15, TS, 1, '#2a2830');
    if (x % 20 === 10) for (let i = 0; i < 4; i++) px(c, X + 2, Y + 1 + i * 4, 12, 2, '#d8d8d8');
  } else if (t === 'g') {
    px(c, X, Y, TS, TS, S.grass);
    for (let i = 0; i < 7; i++) { const gx = X + Math.floor(hash2(x * 3 + i, y * 7) * 15), gy = Y + Math.floor(hash2(x * 5, y * 3 + i) * 14); px(c, gx, gy, 1, 2, S.grass2); px(c, gx + 1, gy - 1, 1, 1, shadeHex(S.grass, 0.08)); }
    if (r < 0.15) { px(c, X + 6, Y + 6, 2, 2, '#ffe066'); px(c, X + 7, Y + 5, 1, 1, '#fff'); }
  } else if (t === '"') {
    px(c, X, Y, TS, TS, S.danger);
    for (let i = 0; i < 8; i++) px(c, X + Math.floor(hash2(x * 11 + i, y * 3) * 16), Y + Math.floor(hash2(x * 2, y * 13 + i) * 16), 2, 1, S.danger2);
    if (r < 0.25) { px(c, X + 3, Y + 9, 6, 3, '#2a3a5a'); px(c, X + 4, Y + 9, 3, 1, '#5a7aa0'); }
    else if (r < 0.42) { px(c, X + 9, Y + 4, 4, 3, '#d8d0c0'); px(c, X + 9, Y + 6, 4, 1, '#a89880'); }
    else if (r < 0.55) { px(c, X + 4, Y + 5, 5, 5, '#2a2a30'); px(c, X + 5, Y + 5, 3, 1, '#4a4a54'); px(c, X + 6, Y + 3, 1, 2, '#2a2a30'); }
    else if (r < 0.62) { for (let i = 0; i < 3; i++) px(c, X + 3 + i * 4, Y + 12 - i, 1, 3, '#5a8a3a'); }
    if (tileAt(x, y - 1) === '#') { px(c, X, Y, TS, 3, 'rgba(0,0,0,0.3)'); }
  } else if (t === '~') {
    px(c, X, Y, TS, TS, '#2a5e9e');
    if (tileAt(x, y - 1) !== '~') { px(c, X, Y, TS, 3, '#6a5a44'); px(c, X, Y + 3, TS, 1, '#c8e8ff'); }
  } else if (t === 'p') {
    px(c, X, Y, TS, TS, '#2a5e9e'); px(c, X + 1, Y, 14, TS, '#9a7448');
    for (let i = 0; i < 4; i++) px(c, X + 1, Y + i * 4 + 3, 14, 1, '#6a4a2a');
    px(c, X + 1, Y, 1, TS, '#bf9460');
  } else {
    px(c, X, Y, TS, TS, S.pave);
    px(c, X, Y + 15, TS, 1, S.pave2); px(c, X + 15, Y, 1, TS, S.pave2);
    if (r < 0.2) px(c, X + 4 + Math.floor(r * 30), Y + 7, 3, 1, S.pave2);
    if (y === 10) px(c, X, Y + 14, TS, 2, '#8a8478');
    if (y === 13) { px(c, X, Y, TS, 2, '#8a8478'); px(c, X, Y + 2, TS, 1, shadeHex(S.pave, 0.08)); }
  }
}
function buildingTile(c, t, X, Y, x, y, S, r, isB) {
  const facade = !isB(x, y + 1) || !isB(x, y + 2);
  const bottom = !isB(x, y + 1);
  if (!facade) {
    px(c, X, Y, TS, TS, S.roof);
    if (((x * 7 + y * 3) % 5) === 0) { px(c, X + 4, Y + 4, 7, 6, S.roof2); px(c, X + 4, Y + 4, 7, 1, shadeHex(S.roof2, 0.12)); px(c, X + 5, Y + 10, 6, 1, shadeHex(S.roof, -0.1)); }
    if (hash2(x, y * 3) < 0.08) { px(c, X + 9, Y + 2, 3, 6, '#7a7a84'); px(c, X + 9, Y + 2, 3, 1, '#9a9aa4'); }
    if (!isB(x, y - 1)) px(c, X, Y, TS, 2, shadeHex(S.roof, 0.14));
    if (!isB(x - 1, y)) px(c, X, Y, 2, TS, shadeHex(S.roof, 0.1));
    if (!isB(x + 1, y)) px(c, X + 14, Y, 2, TS, shadeHex(S.roof, -0.14));
    if (isB(x, y + 1) && !isB(x, y + 2)) px(c, X, Y + 14, TS, 2, shadeHex(S.roof, 0.18));
    return;
  }
  px(c, X, Y, TS, TS, S.wall);
  for (let i = 0; i < 4; i++) px(c, X, Y + i * 4 + 3, TS, 1, S.wall2);
  if (!isB(x - 1, y)) px(c, X, Y, 1, TS, shadeHex(S.wall, 0.1));
  if (!isB(x + 1, y)) px(c, X + 15, Y, 1, TS, shadeHex(S.wall, -0.15));
  if (t === 'H' || t === 'S' || t === 'C') {
    const col = t === 'H' ? '#5a3a8a' : t === 'S' ? '#2f8a4a' : '#d6262e';
    px(c, X + 3, Y + 3, 10, 13, '#2a1a24'); px(c, X + 4, Y + 4, 8, 12, col); px(c, X + 4, Y + 4, 8, 1, shadeHex(col, 0.2)); px(c, X + 10, Y + 10, 1, 1, '#ffe066');
    px(c, X + 1, Y, 14, 3, t === 'H' ? '#25252e' : '#f4f4f4');
    if (t === 'C') { px(c, X + 7, Y, 2, 3, '#d6262e'); px(c, X + 6, Y + 1, 4, 1, '#d6262e'); }
    if (t === 'S') { px(c, X + 3, Y + 1, 10, 1, '#2f8a4a'); }
    if (t === 'H') { px(c, X + 6, Y + 1, 4, 1, '#f5c400'); }
    return;
  }
  if (bottom) {
    if (r < 0.3) { px(c, X + 4, Y + 4, 8, 12, '#3a2a24'); px(c, X + 5, Y + 5, 6, 11, shadeHex(S.wall2, -0.2)); }
    else { px(c, X + 3, Y + 4, 10, 8, '#2a2a34'); px(c, X + 4, Y + 5, 8, 6, r < 0.65 ? S.win : '#3a4a6a'); px(c, X + 4, Y + 5, 8, 1, '#fff8'); px(c, X + 2, Y + 12, 12, 1, shadeHex(S.wall, 0.15)); }
    if (r > 0.9) { px(c, X + 1, Y + 1, 14, 2, R(['#d6262e', '#2f7de1', '#2fa24a']) || '#d6262e'); }
  } else {
    for (const wx of [2, 9]) { px(c, X + wx, Y + 4, 5, 7, '#2a2a34'); px(c, X + wx + 1, Y + 5, 3, 5, hash2(x * 3 + wx, y) < 0.55 ? S.win : '#3a4a6a'); px(c, X + wx + 1, Y + 5, 3, 1, '#ffffff88'); }
  }
}
function objectTile(c, t, X, Y, x, y, S, r) {
  const sh = (w) => px(c, X + 8 - w / 2, Y + 13, w, 3, 'rgba(0,0,0,0.25)');
  switch (t) {
    case 'T': sh(14); px(c, X + 7, Y + 8, 3, 7, '#6a4a2a'); ell(c, X + 8, Y + 6, 7, 6, '#3e8a3a'); ell(c, X + 7, Y + 5, 5, 4, '#4ea84a'); ell(c, X + 6, Y + 4, 2, 2, '#6cc860'); break;
    case 'b': sh(14); px(c, X + 1, Y + 7, 14, 3, '#8a5a34'); px(c, X + 1, Y + 7, 14, 1, '#aa7448'); px(c, X + 1, Y + 4, 14, 2, '#8a5a34'); px(c, X + 2, Y + 10, 1, 4, '#3a3a40'); px(c, X + 13, Y + 10, 1, 4, '#3a3a40'); break;
    case 'l': sh(6); px(c, X + 7, Y - 8, 2, 22, '#3a3a44'); px(c, X + 5, Y - 10, 6, 3, '#3a3a44'); px(c, X + 6, Y - 8, 4, 1, '#fff2b0'); px(c, X + 6, Y + 13, 4, 2, '#2a2a30'); break;
    case 'x': sh(14); px(c, X + 2, Y + 2, 12, 12, '#a07040'); px(c, X + 2, Y + 2, 12, 1, '#c89058'); px(c, X + 2, Y + 7, 12, 1, '#7a5030'); px(c, X + 2, Y + 2, 1, 12, '#7a5030'); px(c, X + 13, Y + 2, 1, 12, '#6a4428'); px(c, X + 4, Y + 4, 8, 1, '#7a5030'); break;
    case 'o': sh(10); px(c, X + 3, Y + 3, 10, 12, '#3a6a9a'); px(c, X + 3, Y + 3, 10, 2, '#5a8aba'); px(c, X + 3, Y + 7, 10, 1, '#2a4a6a'); px(c, X + 3, Y + 11, 10, 1, '#2a4a6a'); px(c, X + 4, Y + 5, 2, 8, '#6a9aca'); break;
    case 'c': {
      const left = tileAt(x - 1, y) !== 'c';
      if (left) { sh(0); px(c, X + 1, Y + 13, 30, 3, 'rgba(0,0,0,0.25)'); const col = R(['#d6262e', '#2f7de1', '#f5c400', '#f2f2f2']) || '#d6262e'; px(c, X + 1, Y + 4, 30, 9, col); px(c, X + 7, Y + 1, 16, 5, shadeHex(col, -0.1)); px(c, X + 9, Y + 2, 5, 3, '#9ad0ff'); px(c, X + 16, Y + 2, 5, 3, '#9ad0ff'); px(c, X + 1, Y + 4, 30, 1, shadeHex(col, 0.15)); px(c, X + 4, Y + 11, 5, 4, '#1d1d24'); px(c, X + 22, Y + 11, 5, 4, '#1d1d24'); px(c, X + 1, Y + 7, 2, 2, '#ffe066'); px(c, X + 29, Y + 7, 2, 2, '#d6262e'); }
      break;
    }
    case 'h': sh(8); px(c, X + 5, Y + 5, 6, 10, '#d6262e'); px(c, X + 4, Y + 8, 8, 2, '#d6262e'); px(c, X + 5, Y + 4, 6, 2, '#ff5a5a'); px(c, X + 6, Y + 5, 1, 9, '#ff7a7a'); break;
    case 'n': sh(8); px(c, X + 7, Y + 6, 2, 9, '#5a4a3a'); px(c, X + 1, Y + 1, 14, 7, '#2f6a3a'); px(c, X + 2, Y + 2, 12, 5, '#3f8a4a'); px(c, X + 3, Y + 4, 10, 1, '#e8f0e0'); break;
    case 'F': sh(16); ell(c, X + 8, Y + 9, 8, 5, '#9a9aa8'); ell(c, X + 8, Y + 9, 6, 3, '#4a8ad0'); px(c, X + 7, Y + 2, 2, 7, '#b8b8c4'); px(c, X + 7, Y + 1, 2, 1, '#9ad0ff'); break;
    case 'X': for (let i = 0; i < 2; i++) { px(c, X + 1, Y + 3 + i * 6, 14, 3, '#f5c400'); for (let k = 0; k < 4; k++) px(c, X + 2 + k * 4, Y + 3 + i * 6, 2, 3, '#1d1d24'); } px(c, X + 2, Y + 3, 1, 12, '#6a6a74'); px(c, X + 13, Y + 3, 1, 12, '#6a6a74'); break;
  }
}
function ell(c, cx, cy, rx, ry, col) { c.fillStyle = col; for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); c.fillRect(cx - w, cy + y, w * 2, 1); } }
// animated bits drawn over the pre-rendered map
function drawMapLive(c, cx, cy, t) {
  const x0 = Math.floor(cx / TS), y0 = Math.floor(cy / TS);
  for (let y = y0; y <= y0 + 12; y++) for (let x = x0; x <= x0 + 21; x++) {
    const ti = tileAt(x, y), X = x * TS - cx, Y = y * TS - cy;
    if (ti === '~') for (let i = 0; i < 2; i++) { const o = Math.floor((t * 6 + x * 5 + y * 3 + i * 8) % 16); px(c, X + o, Y + 5 + i * 6, 4, 1, 'rgba(200,232,255,0.55)'); }
    if (ti === 'F') { const o = Math.floor(t * 8) % 3; px(c, X + 6 - o, Y + 2 + o, 1, 1, '#c8e8ff'); px(c, X + 9 + o, Y + 2 + o, 1, 1, '#c8e8ff'); }
    if (ti === 'l' && districtAt(x) >= 1) { c.fillStyle = 'rgba(255,230,150,0.12)'; c.beginPath(); c.ellipse(X + 8, Y + 10, 14, 8, 0, 0, 7); c.fill(); }
  }
}
