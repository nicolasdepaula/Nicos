// ============================================================
//  SUPER RANDOM — world: backgrounds, map hotspots, karma,
//  ambient props, power flavor sprites, effects, global events
// ============================================================
const lerp = (a, b, k) => a + (b - a) * k;
const OL = '#1a1024';
function ol(c, x, y, w, h, fill, line = OL) { px(c, x, y, w, h, line); px(c, x + 1, y + 1, w - 2, h - 2, fill); }
function dith(c, x, y, w, h, a, b) { px(c, x, y, w, h, a); for (let j = 0; j < h; j++) for (let i = ((y + j) % 2); i < w; i += 2) px(c, x + i, y + j, 1, 1, b); }
function line(c, x0, y0, x1, y1, col, w = 1) { const n = Math.max(1, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0); for (let i = 0; i <= n; i++) { const k = i / n; px(c, lerp(x0, x1, k) - (w >> 1), lerp(y0, y1, k) - (w >> 1), w, w, col); } }
function ring(c, x, y, r, col) { const n = Math.max(8, r * 6 | 0); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; px(c, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, 1, 1, col); } }
const hash = n => { n = Math.sin(n * 127.1) * 43758.5453; return n - Math.floor(n); };

// ---------------- backgrounds ----------------
function sky(c, cols, h = GY) { const n = cols.length, bh = h / n; for (let i = 0; i < n; i++) { px(c, 0, Math.floor(i * bh), W, Math.ceil(bh) + 1, cols[i]); if (i) dith(c, 0, Math.floor(i * bh) - 1, W, 2, cols[i - 1], cols[i]); } }
function cloud(c, x, y, s = 1) { const w = Math.round(26 * s); px(c, x + 1, y + 4, w - 2, 6, '#ffffff'); px(c, x + 5, y, Math.round(w * .4), 5, '#ffffff'); px(c, x + Math.round(w * .45), y + 2, Math.round(w * .35), 3, '#ffffff'); px(c, x + 2, y + 9, w - 4, 1, '#cfe2f5'); px(c, x + 3, y + 1, 3, 1, '#ffffff'); }
function clouds(c, t, n = 3) { for (let i = 0; i < n; i++) cloud(c, ((i * 97 + t * 3) % (W + 50)) - 34, 6 + (i * 13) % 26, 0.8 + (i % 2) * 0.4); }
function cityFar(c, col, base = GY - 16) { for (let i = 0; i < 14; i++) { const h = 30 + hash(i + 3) * 50; px(c, i * 20 - 6, base - h, 18, h, col); px(c, i * 20 - 2, base - h - 3, 6, 3, col); } }
function cityNear(c, cols, win, lit, base = GY - 16, awn) {
  for (let i = 0; i < 10; i++) {
    const x = i * 27 - 6, w = 26, h = 34 + Math.floor(hash(i) * 46), col = cols[i % cols.length], y = base - h;
    ol(c, x, y, w, h + 1, col, shade(col, -0.5)); px(c, x - 1, y, w + 2, 2, shade(col, 0.2)); px(c, x - 1, y + 2, w + 2, 1, shade(col, -0.35));
    px(c, x + w - 4, y + 3, 3, h - 3, shade(col, -0.12));
    for (let wy = y + 6; wy < base - 12; wy += 8) for (let wx = x + 4; wx < x + w - 5; wx += 6) {
      const on = hash(wx * 3 + wy) < lit; px(c, wx - 1, wy - 1, 5, 6, shade(col, -0.4)); px(c, wx, wy, 3, 4, on ? win : shade(win, -0.55)); if (on) px(c, wx, wy, 1, 1, '#ffffff');
    }
    if (awn && i % 3 === 1) { for (let s = 0; s < 22; s += 4) px(c, x + 2 + s, base - 12, 4, 4, (s / 4) % 2 ? '#f4f4f4' : awn); px(c, x + 2, base - 8, 22, 1, shade(awn, -0.4)); px(c, x + 4, base - 7, 18, 6, '#9ad0ff'); px(c, x + 5, base - 6, 3, 4, '#d8f0ff'); }
  }
}
function floorTiles(c, a, b, s = 12) { for (let x = 0; x < W; x += s) for (let y = GY; y < H; y += s / 2) px(c, x, y, s, s / 2, ((x / s + (y - GY) / (s / 2)) % 2) ? a : b); px(c, 0, GY, W, 1, shade(a, -0.4)); }
const BG = {
  street(c, t) {
    sky(c, ['#4f9cf0', '#62acf5', '#79bcf8', '#93cbfa', '#b3dcfc']); clouds(c, t);
    cityFar(c, '#9ec3e4'); cityNear(c, ['#e09a68', '#c9735a', '#d8b47a', '#a77aad', '#6f9cc0'], '#ffe9a0', 0.35, GY - 16, '#e23b3b');
    px(c, 0, GY - 16, W, 16, '#c4c4cc'); for (let x = 0; x < W; x += 16) px(c, x, GY - 16, 1, 14, '#aeaeb8'); px(c, 0, GY - 9, W, 1, '#b4b4be');
    px(c, 0, GY - 2, W, 3, '#8c8c98'); px(c, 0, GY - 2, W, 1, '#e0e0e8');
    px(c, 0, GY + 1, W, H - GY, '#3c3c48'); dith(c, 0, GY + 1, W, 2, '#3c3c48', '#2c2c36'); for (let x = 4; x < W; x += 24) px(c, x, GY + 10, 12, 2, '#f5c400');
  },
  night(c, t) {
    sky(c, ['#0c0b26', '#141436', '#1e1e48', '#2a2558']); for (let i = 0; i < 30; i++) px(c, (i * 53) % W, (i * 31) % 60, 1, 1, hash(i) > .5 ? '#ffffff' : '#9a9acc');
    cityFar(c, '#2a2a52'); cityNear(c, ['#3a3456', '#2e3a52', '#453a4e'], '#ffd860', 0.3);
    px(c, 0, GY - 16, W, 16, '#4a3a42'); for (let y = GY - 16; y < GY; y += 4) for (let x = (y % 8 ? 0 : 6); x < W; x += 12) px(c, x, y, 1, 4, '#3a2a32');
    px(c, 0, GY - 2, W, 3, '#2a2228'); px(c, 0, GY + 1, W, H - GY, '#26262e'); dith(c, 0, GY + 1, W, 2, '#26262e', '#1a1a20');
    c.globalAlpha = .12; px(c, 0, 0, W, H, '#3030a0'); c.globalAlpha = 1;
  },
  park(c, t) {
    sky(c, ['#5fb4f5', '#7cc4f8', '#9ad3fa', '#c2e6fc']); clouds(c, t);
    for (let i = 0; i < 6; i++) { const x = i * 50 - 10; px(c, x, 62, 60, 30, '#7ac25a'); px(c, x + 8, 56, 44, 8, '#7ac25a'); px(c, x + 18, 52, 24, 6, '#7ac25a'); }
    for (let i = 0; i < 7; i++) { const x = i * 40 + 4, h = 18 + hash(i) * 8; px(c, x + 5, 80 - 6, 3, 14, '#6b4a2a'); ol(c, x - 2, 80 - h - 6, 18, h, '#3f9a44', '#24602a'); px(c, x + 1, 80 - h - 4, 6, 3, '#58b85a'); }
    px(c, 0, 86, W, GY - 86, '#7fd05a'); for (let i = 0; i < 60; i++) px(c, hash(i) * W, 88 + hash(i + 9) * 34, 1, 2, '#62b444');
    for (let i = 0; i < 18; i++) px(c, hash(i + 40) * W, 90 + hash(i + 70) * 28, 2, 2, ['#ff6fb5', '#ffe066', '#ffffff'][i % 3]);
    for (let x = 0; x < W; x += 10) { px(c, x, 84, 1, 8, '#f4f4f4'); } px(c, 0, 85, W, 1, '#f4f4f4'); px(c, 0, 89, W, 1, '#f4f4f4');
    px(c, 0, GY, W, H - GY, '#dcc28c'); px(c, 0, GY, W, 1, '#b89c66'); for (let i = 0; i < 30; i++) px(c, hash(i + 5) * W, GY + 3 + hash(i + 2) * 16, 2, 1, '#c0a470');
  },
  bank(c) {
    px(c, 0, 0, W, GY, '#ecdfc0'); dith(c, 0, 60, W, 2, '#ecdfc0', '#e0d2b0'); px(c, 0, 62, W, GY - 62, '#e0d2b0');
    px(c, 0, 0, W, 8, '#c8b48a'); px(c, 0, 8, W, 2, '#a8946a');
    for (let x = 10; x < W; x += 50) { ol(c, x - 3, 10, 20, 5, '#f8f0dc', '#b8a47a'); ol(c, x, 15, 14, GY - 22, '#faf4e4', '#b8a47a'); for (let i = 3; i < 12; i += 3) px(c, x + i, 17, 1, GY - 26, '#e8dcc0'); ol(c, x - 3, GY - 8, 20, 6, '#f8f0dc', '#b8a47a'); }
    ol(c, 34, 66, 70, 30, '#8a5a2a', '#4a2a10'); for (let i = 40; i < 100; i += 6) px(c, i, 68, 1, 14, '#c0c8d0'); px(c, 36, 82, 66, 2, '#c09040');
    px(c, 0, GY, W, H - GY, '#2a2a34'); for (let x = 0; x < W; x += 16) for (let y = GY; y < H; y += 8) if ((x / 16 + (y - GY) / 8) % 2 === 0) px(c, x, y, 16, 8, '#f0ece4'); px(c, 60, GY + 4, 140, 14, '#a82a3a'); px(c, 62, GY + 6, 136, 1, '#e0b040'); px(c, 62, GY + 15, 136, 1, '#e0b040');
  },
  kitchen(c) {
    for (let x = 0; x < W; x += 8) for (let y = 0; y < GY - 34; y += 8) { px(c, x, y, 8, 8, (x + y) % 16 ? '#eaf6ff' : '#cde6fb'); px(c, x, y, 8, 1, '#bcd6ec'); }
    for (let x = 40; x < 150; x += 28) ol(c, x, 8, 26, 26, '#c0804a', '#5a3010'), px(c, x + 11, 26, 4, 2, '#e0e0e8');
    ol(c, 160, 10, 54, 32, '#9ad0ff', '#f4f4f4'); px(c, 186, 10, 2, 32, '#f4f4f4'); px(c, 162, 12, 10, 6, '#ffffff'); px(c, 156, 40, 62, 3, '#e8e8f0');
    ol(c, 0, GY - 34, W, 34, '#a06a38', '#4a2a10'); px(c, 0, GY - 34, W, 4, '#d8dce4'); px(c, 0, GY - 30, W, 1, '#9aa0aa');
    for (let x = 46; x < W; x += 36) { ol(c, x, GY - 26, 30, 22, '#8a5a2a', '#4a2a10'); px(c, x + 13, GY - 17, 4, 2, '#e0e0e8'); }
    floorTiles(c, '#d6262e', '#f4f4f4', 12);
  },
  rooftop(c, t) {
    sky(c, ['#5a2a6a', '#9a3a6a', '#e05a5a', '#ff8a5a', '#ffb870', '#ffd890']); px(c, 150, 64, 34, 34, '#ffe9a0'); px(c, 154, 60, 26, 42, '#ffe9a0'); px(c, 146, 68, 42, 26, '#ffe9a0');
    cityFar(c, '#a84a6a', GY - 8); cityNear(c, ['#5a2e52', '#4a2a4a', '#6a3a5a'], '#ffcf70', 0.45, GY - 8);
    ol(c, -2, GY - 8, W + 4, 9, '#9a9aa4', OL); px(c, 0, GY - 7, W, 2, '#c0c0c8'); px(c, 0, GY + 1, W, H - GY, '#5c5c68'); dith(c, 0, GY + 1, W, 3, '#5c5c68', '#4c4c58');
    ol(c, 0, GY - 40, 22, 40, '#8a7a6a', OL); ol(c, 6, GY - 30, 10, 30, '#5a4a3a', OL); px(c, 14, GY - 16, 1, 2, '#ffd23f');
  },
  market(c) {
    px(c, 0, 0, W, GY, '#f6f2e4'); px(c, 0, 0, W, 9, '#2fa24a'); for (let x = 0; x < W; x += 32) px(c, x + 10, 2, 12, 5, '#ffffff');
    const cs = ['#e23b3b', '#f5c400', '#2f7de1', '#ff8a1e', '#2fa24a', '#ff6fb5', '#8f4bd6'];
    for (let s = 0; s < 3; s++) { const y = 18 + s * 26; px(c, 0, y + 19, W, 3, '#9aa3ad'); px(c, 0, y + 19, W, 1, '#c8d0d8'); for (let x = 32; x < W; x += 7) { const h = 9 + (hash(x + s * 9) * 7 | 0), col = cs[(hash(x * 2 + s) * 7) | 0]; ol(c, x, y + 19 - h, 6, h, col, shade(col, -0.45)); px(c, x + 1, y + 21 - h, 4, 2, '#ffffff'); } }
    for (let x = 60; x < W; x += 70) { ol(c, x, 4, 30, 9, '#2f7de1', OL); px(c, x + 6, 7, 18, 2, '#ffffff'); }
    px(c, 0, GY, W, H - GY, '#d4d4cc'); for (let x = 0; x < W; x += 20) px(c, x, GY, 1, H - GY, '#bcbcb4'); px(c, 0, GY, W, 1, '#9a9a94'); for (let i = 0; i < 8; i++) px(c, i * 34 + 8, GY + 8, 10, 1, '#ffffff');
  },
  beach(c, t) {
    sky(c, ['#3fb4f5', '#5cc2f8', '#80d2fa', '#a8e2fc'], 72); clouds(c, t, 2);
    px(c, 0, 96, W, H - 96, '#f2da92'); dith(c, 0, 96, W, 3, '#f2da92', '#e0c47a'); for (let i = 0; i < 40; i++) px(c, hash(i) * W, 100 + hash(i + 3) * 40, 1, 1, '#d0b060');
    px(c, 226, 46, 4, 54, '#8a5a2a'); for (let i = 0; i < 54; i += 4) px(c, 226, 46 + i, 4, 1, '#6a4020');
    for (const [dx, dy, w] of [[-14, -4, 16], [2, -6, 16], [-10, 0, 10], [4, 0, 12]]) ol(c, 228 + dx, 44 + dy, w, 5, '#2fa24a', '#1a6a2a');
    ol(c, 186, 66, 26, 8, '#e23b3b', OL); for (let i = 0; i < 24; i += 6) px(c, 187 + i, 67, 3, 6, '#f4f4f4'); px(c, 198, 74, 1, 26, '#8a8a8a');
    ol(c, 110, 104, 14, 8, '#e0c070', '#a08040'); px(c, 113, 100, 4, 4, '#e0c070'); px(c, 114, 98, 2, 2, '#e23b3b');
  },
  lab(c, t) {
    px(c, 0, 0, W, GY, '#1d4a4f'); for (let x = 0; x < W; x += 32) { px(c, x, 0, 1, GY, '#123438'); for (let y = 6; y < GY; y += 24) px(c, x + 3, y, 1, 1, '#4a8a90'); }
    px(c, 0, 20, W, 2, '#2a6a70'); px(c, 0, 82, W, 3, '#123438');
    for (let i = 0; i < 2; i++) { const x = 150 + i * 50; ol(c, x, 30, 34, 24, '#0a1a1c', '#8a9aa0'); for (let j = 0; j < 30; j++) px(c, x + 2 + j, 40 + Math.round(Math.sin(t * 3 + j * .5 + i) * 6), 1, 1, i ? '#ff6fd8' : '#7fe030'); }
    px(c, 0, GY, W, H - GY, '#3a4a4e'); for (let x = 0; x < W; x += 8) px(c, x, GY, 1, H - GY, '#2a3a3e'); for (let y = GY; y < H; y += 6) px(c, 0, y, W, 1, '#2a3a3e'); px(c, 0, GY, W, 1, '#7a9aa0');
  },
  museum(c) {
    px(c, 0, 0, W, GY, '#8a2a3a'); for (let y = 10; y < GY - 12; y += 8) for (let x = (y % 16 ? 0 : 8); x < W; x += 16) px(c, x + 3, y + 2, 2, 2, '#9a3a4a');
    px(c, 0, 0, W, 8, '#5a1a28'); px(c, 0, 8, W, 2, '#c09040');
    for (const [x, col] of [[18, '#3a6a9a'], [196, '#9a6a3a']]) { ol(c, x, 22, 26, 20, col, '#c09040'); px(c, x + 2, 24, 22, 1, '#e0c070'); px(c, x + 8, 28, 10, 10, shade(col, 0.3)); }
    for (let x = 0; x < W; x += 64) { ol(c, x - 2, 6, 10, GY - 6, '#e4d8bc', '#a8946a'); px(c, x + 2, 8, 1, GY - 10, '#cfc2a4'); }
    px(c, 0, GY - 10, W, 10, '#6a1a2a'); px(c, 0, GY - 10, W, 1, '#c09040');
    px(c, 0, GY, W, H - GY, '#9a6a3a'); for (let x = 0; x < W; x += 12) for (let y = GY; y < H; y += 5) px(c, x + ((y / 5) % 2) * 6, y, 1, 5, '#7a4a20'); px(c, 0, GY, W, 1, '#5a3010');
  },
  party(c, t) {
    px(c, 0, 0, W, GY, '#ff9ac8'); for (let x = 0; x < W; x += 20) px(c, x, 0, 10, GY, '#ffaed6');
    const cs = ['#e23b3b', '#f5c400', '#2f7de1', '#2fa24a', '#8f4bd6'];
    for (let r = 0; r < 2; r++) for (let x = 0; x < W; x += 10) { const y = 6 + r * 10 + Math.round(Math.sin(x / 18 + r) * 3); px(c, x, y, 7, 2, cs[(x / 10 + r) % 5]); px(c, x + 1, y + 2, 5, 2, cs[(x / 10 + r) % 5]); px(c, x + 2, y + 4, 3, 2, cs[(x / 10 + r) % 5]); }
    px(c, 0, GY - 12, W, 12, '#ff86bc'); px(c, 0, GY - 12, W, 1, '#ffffff');
    for (let x = 0; x < W; x += 16) for (let y = GY; y < H; y += 10) px(c, x, y, 16, 10, cs[((x / 16 + (y - GY) / 10 + Math.floor(t * 2)) % 5 + 5) % 5]);
    c.globalAlpha = .55; px(c, 0, GY, W, H - GY, '#3a1a4a'); c.globalAlpha = 1; px(c, 0, GY, W, 1, '#1a0a2a');
  },
  zoo(c, t) {
    sky(c, ['#5fb4f5', '#7cc4f8', '#a6d8fa', '#c8ecfc']); clouds(c, t, 2);
    for (let i = 0; i < 6; i++) { const x = i * 46 + 4; px(c, x + 10, 50, 4, 26, '#6b4a2a'); ol(c, x, 30, 24, 22, '#2f8f3a', '#1a5a24'); px(c, x + 4, 33, 6, 3, '#4fb85a'); }
    px(c, 0, 66, W, GY - 66, '#78c050'); for (let i = 0; i < 40; i++) px(c, hash(i) * W, 100 + hash(i + 2) * 22, 1, 2, '#5aa83a');
    ol(c, 96, 100, 64, 14, '#e8c15a', OL); px(c, 100, 104, 56, 6, '#7a4a20'); px(c, 100, 113, 2, 10, '#6b4a2a'); px(c, 154, 113, 2, 10, '#6b4a2a');
    px(c, 0, GY, W, H - GY, '#dcc28c'); px(c, 0, GY, W, 1, '#b89c66');
  },
  office(c) {
    px(c, 0, 0, W, GY, '#dcdfe4'); px(c, 0, 0, W, 10, '#c8ccd4'); px(c, 0, 10, W, 1, '#a8acb4');
    for (let x = 20; x < W; x += 70) { ol(c, x, 16, 44, 32, '#8ac4f0', '#f4f4f4'); px(c, x + 21, 16, 2, 32, '#f4f4f4'); px(c, x + 2, 34, 18, 14, '#6a8aa8'); px(c, x + 26, 28, 14, 20, '#5a7a98'); }
    ol(c, 96, 52, 18, 22, '#f4f4f4', OL); px(c, 99, 56, 12, 9, '#ff9a3c'); px(c, 100, 68, 10, 2, '#333');
    for (let x = 0; x < W; x += 64) { ol(c, x, 76, 60, 30, '#8a9aac', '#4a5a6c'); px(c, x + 1, 77, 58, 2, '#aabacc'); }
    px(c, 0, GY, W, H - GY, '#5a6a7a'); dith(c, 0, GY, W, H - GY, '#5a6a7a', '#52606e'); px(c, 0, GY, W, 1, '#3a4a5a');
  },
  sewer(c, t) {
    px(c, 0, 0, W, GY, '#2a3a2a'); for (let y = 0; y < GY; y += 8) for (let x = (y % 16 ? 0 : 8); x < W; x += 16) { px(c, x, y, 15, 7, '#344634'); px(c, x, y, 15, 1, '#3e523e'); }
    px(c, 0, 62, W, 3, '#1d2a1d'); for (let i = 0; i < 5; i++) { const x = 20 + i * 52; px(c, x, 0, 6, 62, '#4a5a4a'); px(c, x - 1, 20, 8, 2, '#3a4a3a'); px(c, x + 2, 64 + ((t * 30 + i * 13) % 40), 1, 2, '#6a8a3a'); }
    px(c, 0, GY, W, H - GY, '#4a6a2a'); for (let x = 0; x < W; x += 9) px(c, (x + t * 10) % W, GY + 6 + (x % 4) * 3, 4, 1, '#6a8a3a'); px(c, 0, GY, W, 1, '#2a3a1a');
  },
};

// ---------------- karma ----------------
const KIND = {};
'granny kid stroller cat dog'.split(' ').forEach(k => KIND[k] = 'precious');
'cop chef biz bride clown mayor sci tourist guard mime lifeguard critic teen worker alien singer cow goose gull bird pigeons lion croc ghost robot'.split(' ').forEach(k => KIND[k] = 'innocent');
'thief pirate drc monster raccoon capw kidw'.split(' ').forEach(k => KIND[k] = 'baddie');
'atm vault money gem crown painting trophy scroll'.split(' ').forEach(k => KIND[k] = 'valuable');
const HARM = ['burn', 'shock', 'break', 'freeze', 'push', 'scare', 'transform', 'gross'];
const GOOD = ['heal', 'food'];
const STEALFX = ['sneak', 'fast', 'lift', 'summon', 'shrink'];
const SHAME = {
  heroAwful: ['The crowd gasps. Someone drops their ice cream. Your hero license is revoked on the spot.', 'A child points at you and starts crying. The news calls you "a menace". Fair.'],
  heroTheft: ['You pocket it. A hero... stealing? The city will never trust you again.', 'That is literally a crime. You are the villain now.'],
  heroStrike: ['Not very heroic. (Conscience -1)', 'The bystanders are filming you. (Conscience -1)', 'That will be on the evening news. (Conscience -1)'],
  vilAwful: ['That was... sweet. The Villain Union revokes your membership immediately.', 'You did a nice thing. Your evil cape bursts into flames of shame.'],
  vilStrike: ['Ew. A good deed. (Villain cred -1)', 'Your henchmen saw that. They are disappointed. (Villain cred -1)', 'Careful, someone might call you nice. (Villain cred -1)'],
};

// ---------------- ambient props per location ----------------
const AMBIENT = {
  street: ['pigeons', 'trash', 'lamp', 'bench', 'hydrant', 'banana', 'tourist', 'dog'], night: ['trash', 'lamp', 'raccoon', 'cat', 'manhole'],
  park: ['pigeons', 'bench', 'trash', 'dog', 'kid', 'banana', 'hydrant'], bank: ['guard', 'money', 'tourist', 'biz', 'atm'],
  kitchen: ['pie', 'cake', 'crate', 'chef'], rooftop: ['crate', 'pigeons', 'lamp', 'balloons'], market: ['cart', 'banana', 'granny', 'tourist', 'kid', 'pie'],
  beach: ['crate', 'gull', 'tourist', 'banana'], lab: ['crate', 'computer', 'robot', 'sci'], museum: ['statue', 'guard', 'tourist', 'mime'],
  party: ['balloons', 'cake', 'speaker', 'clown', 'pie'], zoo: ['tourist', 'kid', 'banana', 'crate', 'bird'], office: ['computer', 'crate', 'speaker', 'biz'],
  sewer: ['crate', 'ladder', 'manhole'],
};

// ---------------- map hotspots ----------------
// tricks: fx = effects, g = goal types it solves, s = text ({goal} = target), glob = global event, hit = effect applied to target, deed = 'bad'|'good' karma when it does not solve
const T = (fx, g, s, glob, hit, deed) => ({ fx: fx.split(' '), g: g.split(' '), s, glob, hit, deed });
const SKY = { k: 'sky', n: 'the sky', x: 0, y: 0, w: W, h: 40, tr: [
  T('water', 'extinguish clean ruin annoy', 'You make it rain. Hard.', 'rain', 'water'),
  T('freeze', 'extinguish ruin annoy catch stop', 'A freak blizzard hits. In the middle of summer.', 'snow', 'freeze'),
  T('shock', 'stop catch ruin scare defeat escape', 'A bolt of lightning strikes {goal}!', 'lightning', 'shock'),
  T('summon', 'stop annoy ruin scare catch', 'The sky goes dark with pigeons. They have opinions.', 'pigeons', 'summon'),
  T('weird', 'scare ruin annoy cheer', 'It starts raining frogs. Nobody asks questions.', 'frogs', 'weird'),
  T('burn light grow', 'annoy ruin', "A sudden heatwave melts everyone's ice cream.", 'heat', null, 'bad'),
  T('push fly', 'extinguish escape', 'A huge gust of wind sweeps through.', 'wind', 'push'),
] };
const GROUND = (n = 'the ground') => ({ k: 'ground', n, x: 0, y: GY + 3, w: W, h: H - GY - 3, tr: [
  T('break push grow', 'stop catch escape ruin scare defeat', 'The ground cracks open with a mighty rumble!', 'quake', 'break', 'bad'),
  T('sticky', 'stop catch annoy', 'The whole floor turns into glue.', 'glue', 'sticky'),
  T('plant', 'stop catch escape cheer', 'Vines erupt from the floor everywhere.', 'vines', 'plant'),
  T('water', 'extinguish clean ruin annoy', 'You flood the place ankle-deep.', 'flood', 'water', 'bad'),
  T('freeze', 'stop catch escape annoy', 'The floor turns to ice. Everyone does the splits.', 'ice', 'freeze'),
] });
const MAP = {
  street: [{ k: 'billboard', n: 'the billboard', x: 104, y: 22, w: 40, h: 22, draw(c, t, sc) {
    if (sc.glob.billfall) { const g = sc.goal; ol(c, g.x - 20, GY - 8, 40, 8, '#ffd23f', OL); return; }
    px(c, 122, 44, 2, 12, '#4a4a54'); ol(c, 104, 22, 40, 22, '#ffd23f', OL);
    if (sc.glob.billmsg) { px(c, 108, 30, 22, 4, '#e23b3b'); px(c, 108, 28, 4, 8, '#e23b3b'); px(c, 134, 28, 6, 6, '#1d1d1d'); }
    else { ol(c, 110, 26, 8, 14, '#e23b3b', OL); px(c, 111, 30, 6, 3, '#ffffff'); px(c, 122, 28, 18, 2, '#1d1d1d'); px(c, 122, 32, 14, 2, '#1d1d1d'); px(c, 122, 36, 16, 2, '#e23b3b'); }
  }, tr: [T('break push lift shock burn', 'stop catch ruin defeat scare', 'The billboard comes crashing down. Right on target.', 'billfall', 'break', 'bad'),
    T('mind weird distract see light', 'distract trick calm cheer steal escape annoy', "The billboard now reads: 'LOOK OVER THERE!' Everyone looks.", 'billmsg', 'distract')] }, SKY, GROUND('the road')],
  night: [{ k: 'moon', n: 'the moon', x: 194, y: 6, w: 22, h: 22, draw(c, t, sc) { const r = sc.glob.redmoon; px(c, 196, 9, 16, 16, r ? '#ff4040' : '#f4f0c8'); px(c, 198, 7, 12, 20, r ? '#ff4040' : '#f4f0c8'); px(c, 200, 12, 3, 3, r ? '#c02020' : '#d8d0a0'); px(c, 206, 18, 4, 3, r ? '#c02020' : '#d8d0a0'); if (sc.glob.spot) { const g = sc.goal; c.globalAlpha = .25; for (let y = 26; y < GY; y++) { const k = (y - 26) / (GY - 26); px(c, lerp(204, g.x, k) - 2 - k * 12, y, 4 + k * 24, 1, '#fff6c0'); } c.globalAlpha = 1; } },
    tr: [T('weird mind scare', 'scare annoy ruin trick', 'The moon turns blood red. Somewhere, a werewolf howls.', 'redmoon', 'scare'), T('light see luck', 'find stop catch steal', 'A moonbeam spotlight lands right on target.', 'spot', 'light')] }, SKY, GROUND('the alley')],
  park: [{ k: 'pond', n: 'the duck pond', x: 168, y: 88, w: 76, h: 12, draw(c, t, sc) { const ice = sc.glob.pondice; ol(c, 168, 88, 76, 12, ice ? '#cfefff' : '#3fa7ff', '#2a6a9a'); for (let i = 0; i < 5; i++) px(c, 172 + ((i * 17 + (ice ? 0 : t * 8)) % 66), 91 + (i % 3) * 3, 5, 1, '#ffffff'); if (!ice && !sc.glob.ducks) { px(c, 200, 88, 5, 3, '#ffd23f'); px(c, 204, 86, 2, 2, '#ffd23f'); px(c, 206, 87, 1, 1, '#ff8a1e'); } } ,
    tr: [T('summon mind food', 'stop catch annoy scare ruin', 'An angry gang of ducks storms out of the pond.', 'ducks', 'summon'), T('water push lift break grow', 'extinguish clean ruin annoy', 'The pond leaps out of its banks in a giant splash.', 'wave', 'water', 'bad'), T('freeze', 'cheer calm', 'The pond freezes into an ice rink. Free skating for everyone!', 'pondice', 'freeze', 'good')] }, SKY, GROUND('the path')],
  bank: [{ k: 'chandelier', n: 'the chandelier', x: 112, y: 0, w: 32, h: 20, draw(c, t, sc) {
    if (sc.glob.chandfall) { const g = sc.goal; for (let i = 0; i < 8; i++) px(c, g.x - 14 + i * 4, GY - 3 - (i % 2) * 2, 3, 3, i % 2 ? '#ffe066' : '#c0c8d0'); return; }
    px(c, 127, 0, 2, 6, '#c09040'); ol(c, 114, 6, 28, 5, '#e0b040', '#8a6010'); for (let i = 0; i < 5; i++) { px(c, 116 + i * 6, 11, 2, 5, '#bfefff'); px(c, 116 + i * 6, 3 + (Math.sin(t * 8 + i) > 0 ? 0 : 1), 2, 3, '#ffe9a0'); } if (sc.glob.sparkle) for (let i = 0; i < 6; i++) px(c, 112 + hash(i + Math.floor(t * 6)) * 32, hash(i * 3 + Math.floor(t * 6)) * 24, 1, 1, '#ffffff');
  }, tr: [T('break push shock lift burn', 'stop catch ruin defeat scare', 'The chandelier drops. Bullseye.', 'chandfall', 'break', 'bad'), T('light weird mind', 'calm cheer distract steal trick', 'The chandelier glitters hypnotically. Everyone stares at it.', 'sparkle', 'mind')] },
  { k: 'alarm', n: 'the alarm button', x: 228, y: 64, w: 14, h: 14, draw(c, t, sc) { ol(c, 228, 64, 14, 14, '#c0c8d0', OL); ol(c, 231, 67, 8, 8, sc.glob.alarm && Math.sin(t * 20) > 0 ? '#ffffff' : '#e23b3b', OL); },
    tr: [T('loud break shock push luck fast lift heal see', 'stop catch calm scare annoy', 'The alarm blares! WEE-OO WEE-OO! Everyone panics.', 'alarm', 'scare', 'good')] }, GROUND('the marble floor')],
  kitchen: [{ k: 'oven', n: 'the oven', x: 6, y: GY - 30, w: 34, h: 28, draw(c, t, sc) { const b = sc.glob.scorch; ol(c, 6, GY - 30, 34, 28, b ? '#2a2a2a' : '#c0c8d0', OL); ol(c, 10, GY - 22, 26, 16, b ? '#1a1a1a' : '#3a3a44', OL); px(c, 12, GY - 20, 22, 12, b ? '#3a1a0a' : (sc.glob.souffle ? '#ffd23f' : '#ff8a3c')); for (let i = 0; i < 4; i++) px(c, 10 + i * 7, GY - 28, 4, 3, '#1d1d1d'); },
    tr: [T('burn shock break', 'ruin scare annoy', 'The oven explodes in a fireball of burnt lasagna.', 'boom', 'burn', 'bad'), T('heal food luck weird', 'cheer calm distract', 'The oven produces a perfect souffle. It is glorious.', 'souffle', 'food', 'good')] },
  { k: 'sink', n: 'the sink', x: 174, y: GY - 42, w: 26, h: 10, draw(c, t, sc) { px(c, 184, GY - 44, 2, 8, '#c0c8d0'); px(c, 184, GY - 44, 6, 2, '#c0c8d0'); ol(c, 174, GY - 36, 26, 4, '#e8e8f0', OL); if (sc.glob.flood) for (let i = 0; i < 4; i++) px(c, 189, GY - 42 + ((t * 40 + i * 5) % 14), 1, 2, '#3fa7ff'); },
    tr: [T('water break push lift', 'extinguish clean ruin annoy', 'The sink erupts like a fire hose.', 'flood', 'water', 'bad')] }, GROUND('the floor')],
  rooftop: [{ k: 'tower', n: 'the water tower', x: 226, y: GY - 66, w: 28, h: 58, draw(c, t, sc) { const br = sc.glob.towerbust; px(c, 230, GY - 30, 2, 22, '#4a3a2a'); px(c, 248, GY - 30, 2, 22, '#4a3a2a'); line(c, 231, GY - 30, 249, GY - 10, '#4a3a2a'); if (br) { ol(c, 228, GY - 40, 24, 10, '#7a5a3a', OL); return; } ol(c, 226, GY - 62, 28, 32, '#9a6a3a', OL); for (let y = GY - 58; y < GY - 30; y += 6) px(c, 227, y, 26, 1, '#6a4a2a'); px(c, 224, GY - 66, 32, 4, '#5a3a1a'); px(c, 236, GY - 70, 8, 4, '#5a3a1a'); },
    tr: [T('break push lift shock burn', 'extinguish clean ruin annoy stop catch', 'The water tower bursts. A tidal wave sweeps the roof!', 'wave', 'water', 'bad')] },
  { k: 'ac', n: 'the AC unit', x: 186, y: GY - 24, w: 30, h: 16, draw(c, t, sc) { ol(c, 186, GY - 24, 30, 16, '#a8b0b8', OL); ring(c, 200, GY - 16, 5, '#5a626a'); line(c, 200 + Math.cos(t * 20) * 4, GY - 16 + Math.sin(t * 20) * 3, 200 - Math.cos(t * 20) * 4, GY - 16 - Math.sin(t * 20) * 3, '#5a626a'); },
    tr: [T('freeze push shock', 'extinguish calm catch stop', 'The AC unit blasts arctic air across the roof.', 'snow', 'freeze')] }, SKY, GROUND('the rooftop')],
  market: [{ k: 'pa', n: 'the PA system', x: 232, y: 12, w: 16, h: 12, draw(c, t, sc) { ol(c, 234, 12, 12, 10, '#3a3a44', OL); ring(c, 240, 17, 3, '#8a8a94'); if (sc.glob.stampede) ring(c, 240, 17, 6 + (t * 20) % 6, '#ffffff'); } ,
    tr: [T('loud mind weird distract shock', 'distract calm steal escape trick annoy', "The speakers boom: 'FREE SAMPLES IN AISLE 9!' Everybody runs.", 'stampede', 'distract')] },
  { k: 'freezer', n: 'the freezer', x: 2, y: GY - 44, w: 20, h: 44, draw(c, t, sc) { ol(c, 2, GY - 44, 20, 44, '#e8f4ff', OL); px(c, 4, GY - 42, 16, 18, '#9ad0ff'); px(c, 4, GY - 22, 16, 18, '#9ad0ff'); for (let i = 0; i < 4; i++) px(c, 6 + (i % 2) * 6, GY - 38 + i * 9, 4, 3, ['#ff6fb5', '#ffd23f', '#2fa24a', '#e23b3b'][i]); if (sc.glob.peas) px(c, 4, GY - 42, 16, 38, '#2a3a4a'); },
    tr: [T('break push freeze lift', 'stop catch ruin', 'The freezer door flies open. An avalanche of frozen peas!', 'peas', 'freeze', 'bad'), T('food heal luck', 'calm cheer', 'Free ice pops for everyone!', 'confetti', 'food', 'good')] }, GROUND('the floor')],
  beach: [{ k: 'sea', n: 'the sea', x: 0, y: 70, w: W, h: 24, draw(c, t, sc) { const ice = sc.glob.seaice; px(c, 0, 70, W, 26, ice ? '#cfefff' : '#2f8fd0'); px(c, 0, 70, W, 2, ice ? '#ffffff' : '#5ab0e8'); for (let i = 0; i < 20; i++) px(c, (i * 23 + (ice ? 0 : t * 6)) % W, 74 + (i % 4) * 5, 6, 1, ice ? '#ffffff' : '#9ad0ff'); px(c, 0, 94, W, 3, ice ? '#e0f6ff' : '#f4f4f4'); } ,
    tr: [T('push grow water summon break lift', 'extinguish clean ruin escape annoy stop catch', 'A massive wave rolls in and sweeps the beach!', 'wave', 'water', 'bad'), T('freeze', 'stop catch annoy cheer escape', 'The sea freezes solid. Beach ice skating!', 'seaice', 'freeze')] },
  { k: 'sun', n: 'the sun', x: 24, y: 8, w: 22, h: 22, draw(c, t, sc) { const d = sc.glob.dark, h = sc.glob.heat; const col = d ? '#8a8a6a' : h ? '#ff7a1a' : '#fff07a'; px(c, 28, 12, 14, 14, col); px(c, 26, 14, 18, 10, col); px(c, 30, 10, 10, 18, col); if (!d) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + t; px(c, 35 + Math.cos(a) * 12, 19 + Math.sin(a) * 12, 2, 2, col); } },
    tr: [T('burn light grow', 'annoy ruin scare', 'The sun cranks up to max. Everyone is a lobster now.', 'heat', null, 'bad'), T('freeze shrink sad stop', 'calm annoy ruin', 'The sun dims. Beach day is cancelled.', 'dark')] }, GROUND('the sand')],
  lab: [{ k: 'tubes', n: 'the chemical tubes', x: 10, y: 26, w: 130, h: 50, draw(c, t, sc) { if (sc.glob.gas) { for (let i = 0; i < 4; i++) { px(c, 20 + i * 30, 60, 12, 12, '#3a5a5a'); px(c, 21 + i * 30, 70, 10, 2, i % 2 ? '#7fe030' : '#ff6fd8'); } return; } for (let i = 0; i < 4; i++) { const x = 20 + i * 30; ol(c, x, 30, 12, 42, '#bfe6ff', '#8a9aa0'); px(c, x + 1, 44, 10, 27, i % 2 ? '#7fe030' : '#ff6fd8'); px(c, x + 3 + Math.round(Math.sin(t * 3 + i) * 2), 66 - ((t * 10 + i * 7) % 20), 2, 2, '#ffffff'); ol(c, x - 2, 72, 16, 4, '#6d7680', OL); } },
    tr: [T('break burn shock push', 'ruin scare annoy stop catch', 'The tubes shatter. Purple gas everywhere!', 'gas', 'gross', 'bad')] },
  { k: 'button', n: 'the big red button', x: 232, y: 52, w: 20, h: 20, any: 1, draw(c, t, sc) { ol(c, 232, 60, 20, 14, '#6d7680', OL); ol(c, 236, 52, 12, 9, sc.glob.boom ? '#ffd23f' : '#e23b3b', OL); px(c, 238, 54, 3, 2, '#ff9a9a'); }, tr: [] }, GROUND('the lab floor')],
  museum: [{ k: 'dino', n: 'the T-rex skeleton', x: 66, y: 24, w: 92, h: 72, draw(c, t, sc) {
    if (sc.glob.bones) { for (let i = 0; i < 12; i++) px(c, 70 + i * 7, GY - 14 + (i % 3) * 2, 6, 2, '#f0ead6'); return; }
    const a = sc.glob.dino ? Math.round(Math.sin(t * 6) * 2) : 0, b = '#f0ead6', d = '#c8bfa4';
    ol(c, 104, GY - 12, 24, 4, '#6a5a4a', OL); px(c, 114, 70, 2, 42, '#8a7a6a');
    for (let i = 0; i < 9; i++) px(c, 84 + i * 6, 56 + a, 4, 14, i % 2 ? b : d); px(c, 80, 54 + a, 60, 3, b);
    for (let i = 0; i < 6; i++) px(c, 140 + i * 3, 56 + i * 3 + a, 3, 2, b);
    ol(c, 60, 36 + a * 2, 26, 16, b, '#8a7a6a'); px(c, 64, 46 + a * 2, 18, 2, '#1d1d1d'); for (let i = 0; i < 5; i++) px(c, 64 + i * 4, 48 + a * 2, 1, 2, b); px(c, 76, 40 + a * 2, 3, 3, sc.glob.dino ? '#ff2a2a' : '#1d1d1d');
    px(c, 84, 50 + a, 6, 6, b); px(c, 96, 70, 4, 26, b); px(c, 122, 70, 4, 26, b); px(c, 92, 94, 10, 3, b); px(c, 118, 94, 10, 3, b);
  }, tr: [T('mind weird grow heal summon', 'scare stop catch ruin defeat escape', 'The T-rex skeleton comes to life and ROARS!', 'dino', 'scare'), T('break push', 'ruin stop catch', 'The T-rex collapses onto everything in a pile of bones.', 'bones', 'break', 'bad')] },
  { k: 'lights', n: 'the light switch', x: 4, y: 66, w: 10, h: 14, draw(c, t, sc) { ol(c, 4, 66, 10, 14, '#f4f4f4', OL); px(c, 8, sc.glob.dark ? 74 : 69, 2, 4, '#1d1d1d'); },
    tr: [T('shock break push luck lift fast sneak mind', 'steal escape scare trick', 'The lights go out. Pitch black. Mysterious noises follow.', 'dark')] }, GROUND('the parquet')],
  party: [{ k: 'disco', n: 'the disco ball', x: 118, y: 6, w: 20, h: 24, draw(c, t, sc) { if (sc.glob.ballfall) { ol(c, sc.goal.x - 7, GY - 10, 14, 10, '#c0c8d0', OL); return; } px(c, 127, 0, 1, 12, '#888'); ol(c, 120, 12, 16, 16, '#c0c8d0', OL); for (let i = 0; i < 12; i++) px(c, 122 + (i % 4) * 3, 14 + Math.floor(i / 4) * 4, 2, 2, (i + Math.floor(t * 6)) % 3 ? '#e8eef4' : '#ffffff'); } ,
    tr: [T('light weird mind loud shock luck', 'calm cheer distract steal escape trick annoy', 'The disco ball spins. Everyone HAS to dance.', 'disco', 'mind'), T('break push lift', 'ruin stop scare catch', 'The disco ball crashes down. The party is over.', 'ballfall', 'break', 'bad')] },
  { k: 'pinata', n: 'the piñata', x: 54, y: 20, w: 18, h: 20, draw(c, t, sc) { if (sc.glob.candy) { px(c, 62, 0, 1, 22, '#888'); return; } const s = Math.round(Math.sin(t * 2) * 2); px(c, 62, 0, 1, 22, '#888'); ol(c, 54 + s, 24, 16, 10, '#ff8a1e', OL); ol(c, 64 + s, 18, 8, 8, '#ff8a1e', OL); px(c, 56 + s, 34, 2, 4, '#ff8a1e'); px(c, 66 + s, 34, 2, 4, '#ff8a1e'); for (let i = 0; i < 4; i++) px(c, 56 + s + i * 3, 27, 2, 4, ['#e23b3b', '#2f7de1', '#ffd23f', '#2fa24a'][i]); },
    tr: [T('break push lift burn shock', 'cheer calm distract steal', 'The piñata bursts! Candy rains from above!', 'candy', 'food')] }, GROUND('the dance floor')],
  zoo: [{ k: 'cage', n: 'the animal enclosure', x: 0, y: 62, w: 92, h: 38, draw(c, t, sc) { const open = sc.glob.stampede2; for (let x = 2; x < 90; x += 6) px(c, x, 64 + (open && x > 40 && x < 70 ? 30 : 0), 2, open && x > 40 && x < 70 ? 4 : 34, '#5a5a64'); px(c, 0, 62, 92, 3, '#3a3a44'); px(c, 0, 96, 92, 3, '#3a3a44'); if (!open) { ol(c, 18, 80, 16, 12, '#c4925a', OL); ol(c, 30, 74, 10, 10, '#c4925a', OL); px(c, 36, 77, 1, 1, '#111'); ol(c, 54, 84, 18, 8, '#8a8a8a', OL); } if (sc.glob.zzz) for (let i = 0; i < 3; i++) px(c, 30 + i * 18, 70 - ((t * 10 + i * 6) % 12), 3, 3, '#ffffff'); },
    tr: [T('break lift shock burn push', 'ruin scare escape annoy', 'The enclosure gate bursts open. The animals stampede!', 'stampede2', 'scare', 'bad'), T('heal mind food luck', 'calm catch cheer', 'The animals settle down for a nap. Aww.', 'zzz', 'mind', 'good')] }, SKY, GROUND('the path')],
  office: [{ k: 'sprinkler', n: 'the fire sprinklers', x: 0, y: 0, w: W, h: 12, draw(c, t, sc) { for (let x = 30; x < W; x += 60) { px(c, x, 10, 4, 3, '#c0c8d0'); px(c, x + 1, 13, 2, 1, '#e23b3b'); } } ,
    tr: [T('water burn shock light', 'extinguish clean annoy ruin', 'The fire sprinklers go off. Everyone is soaked.', 'sprinkler', 'water')] },
  { k: 'coffee', n: 'the coffee machine', x: 2, y: GY - 30, w: 16, h: 30, draw(c, t, sc) { const b = sc.glob.scorch; ol(c, 2, GY - 30, 16, 30, b ? '#2a2a2a' : '#3a3a44', OL); px(c, 4, GY - 27, 12, 6, b ? '#1a1a1a' : '#ff8a3c'); ol(c, 6, GY - 12, 8, 7, '#f4f4f4', OL); if (!b) px(c, 8 + Math.round(Math.sin(t * 3)), GY - 16 - ((t * 8) % 4), 1, 2, '#cfcfcf'); },
    tr: [T('fast heal food luck shock', 'calm cheer fix distract', 'The coffee machine spits out espressos for everyone. Productivity skyrockets.', 'coffee', null, 'good'), T('break burn push', 'ruin annoy scare', 'The coffee machine explodes. The office has no coffee now. Anarchy.', 'boom', null, 'bad')] }, GROUND('the carpet')],
  sewer: [{ k: 'pipe', n: 'the big pipe', x: 96, y: 16, w: 38, h: 32, draw(c, t, sc) { ol(c, 96, 16, 38, 32, '#4a5a4a', OL); ol(c, 102, 22, 26, 22, '#111a11', OL); if (sc.glob.sludge) for (let i = 0; i < 6; i++) px(c, 106 + i * 4, 44 + ((t * 40 + i * 7) % 60), 3, 4, '#6a8a2a'); } ,
    tr: [T('break push water lift grow', 'extinguish ruin annoy stop catch clean escape', 'The big pipe bursts. A tsunami of sludge!', 'sludge', 'gross', 'bad')] }, GROUND('the sludge')],
};
const RED_BUTTON = ['boom', 'disco', 'frogs', 'gas', 'snow', 'alarm', 'dark', 'confetti'];

// ---------------- power flavor sprites ----------------
const FLV = {
  pigeon: [['.gg..', 'ggggo', '.gww.'], { g: '#8a8f9a', o: '#ff8a1e', w: '#cfd3da' }], duck: [['.yy.', 'yyyo', 'yyy.'], { y: '#ffd23f', o: '#ff8a1e' }],
  bee: [['.w.w', 'ykyk', '.yky'], { y: '#ffd23f', k: '#1d1d1d', w: '#eaf6ff' }], crab: [['r.r.r', '.rrr.', 'r.r.r'], { r: '#e23b3b' }],
  squirrel: [['bb..', 'b.bb', '.bbb'], { b: '#a0603a' }], owl: [['b.b', 'wbw', 'bbb'], { b: '#8a5a3a', w: '#ffd23f' }], bug: [['k.k', 'gkg', 'kgk'], { g: '#2fa24a', k: '#1d1d1d' }],
  skull: [['www', 'kwk', '.w.'], { w: '#f4f4f4', k: '#1d1d1d' }], sock: [['ww.', 'ww.', 'wwr'], { w: '#f4f4f4', r: '#e23b3b' }], hamster: [['oo.', 'owo', 'ooo'], { o: '#e8b070', w: '#1d1d1d' }],
  toast: [['bbb', 'byb', 'bbb'], { b: '#c08040', y: '#f0d090' }], pizza: [['yyyy', '.yry', '..y.'], { y: '#f0c060', r: '#d6262e' }], bacon: [['rprp', 'prpr'], { r: '#c03030', p: '#f0a0a0' }],
  cheese: [['..yy', '.yoy', 'yyyy'], { y: '#ffd23f', o: '#e0b020' }], noodle: [['y.y.y', '.y.y.'], { y: '#f0d080' }], bread: [['.bbbb', 'bbbbb'], { b: '#d09050' }],
  mayo: [['.w.', 'www', 'www'], { w: '#fffbe0' }], anvil: [['kkkkk', '.kkk.', '.kkk.', 'kkkkk'], { k: '#3a3f45' }], banana: [['y...', '.yyy'], { y: '#ffe066' }],
  snowball: [['.w.', 'www', '.w.'], { w: '#ffffff' }], paper: [['www', 'wkw', 'www'], { w: '#ffffff', k: '#9aa3ad' }], spoon: [['ss', 's.', 's.'], { s: '#c0c8d0' }],
  sandal: [['bbb', 'b.b'], { b: '#8a5a2a' }], cookie: [['yyy', 'yky', 'yyy'], { y: '#e0b060', k: '#5a3a1a' }], chicken: [['.r.', 'www', '.wo'], { r: '#e02020', w: '#ffffff', o: '#ffb21a' }],
  chili: [['..g', 'rr.', 'r..'], { r: '#e02020', g: '#2fa24a' }], icecream: [['pp', 'yy', '.y'], { p: '#ffb3c8', y: '#e8c15a' }], bubble: [['.c.', 'c.c', '.c.'], { c: '#bfefff' }],
  cart: [['ssss', 's..s', '.k.k'], { s: '#c0c8d0', k: '#1d1d1d' }], notes: [['.ww', '.w.', 'ww.'], { w: '#ffffff' }], words: [['wwwww', 'wkwkw', 'wwwww', '.w...'], { w: '#ffffff', k: '#1d1d1d' }],
  clone: [['.s.', 'bbb', 'b.b'], { s: '#f1c27d', b: '#e23b3b' }], glitter: [['p.y', '.c.', 'y.p'], { p: '#ff4fff', y: '#ffe066', c: '#5cf2ff' }], lava: [['.p.', 'pop', '.p.'], { p: '#ff4fff', o: '#ff8a1e' }],
};
const FLAVOR = [[/rubber duck|duck/i, 'duck'], [/pigeon/i, 'pigeon'], [/\bbee/i, 'bee'], [/crab/i, 'crab'], [/squirrel/i, 'squirrel'], [/owl/i, 'owl'], [/bug/i, 'bug'], [/skeleton/i, 'skull'],
  [/sock/i, 'sock'], [/hamster/i, 'hamster'], [/toast/i, 'toast'], [/pizza/i, 'pizza'], [/bacon/i, 'bacon'], [/cheese/i, 'cheese'], [/spaghetti/i, 'noodle'], [/bread/i, 'bread'], [/mayo/i, 'mayo'],
  [/anvil/i, 'anvil'], [/banana/i, 'banana'], [/snowball/i, 'snowball'], [/coupon|paper|bureaucr/i, 'paper'], [/spoon/i, 'spoon'], [/sandal/i, 'sandal'], [/cookie/i, 'cookie'],
  [/glitter|disco/i, 'glitter'], [/chicken/i, 'chicken'], [/spice|ghost pepper/i, 'chili'], [/ice cream/i, 'icecream'], [/bubble/i, 'bubble'], [/shopping cart/i, 'cart'],
  [/music|accordion|lullaby|yodel|elevator/i, 'notes'], [/dad joke|pun |pun$|sarcasm|small talk|monologue|nostalgia|politeness|spoon expertise|cosmic|trailer|robot voice|ventriloq/i, 'words'],
  [/clone|duplication/i, 'clone'], [/lava/i, 'lava']];
function flavorOf(name) { for (const [re, f] of FLAVOR) if (re.test(name)) return f; return null; }
function drawFlv(c, f, x, y, s = 1) { const d = FLV[f]; if (!d) return; const [rows, pal] = d; for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const col = pal[rows[j][i]]; if (col) px(c, x + i * s, y + j * s, s, s, col); } }
const CRITTER = { pigeon: 1, duck: 1, bee: 1, crab: 1, squirrel: 1, owl: 1, bug: 1, skull: 1, sock: 1, hamster: 1, clone: 1, chicken: 1 };

// comic onomatopoeia
const POP = {
  burn: ['FWOOSH!', 'KA-BLAZE!'], freeze: ['KRRSSH!', 'FREEZE!'], shock: ['ZZAP!', 'BZZZT!'], water: ['SPLOOSH!', 'SPLASH!'], push: ['WHAM!', 'FWOMP!'], lift: ['WHOOOM!', 'UPSY!'],
  grow: ['BOING!', 'HUGE!'], shrink: ['SHWOOP!', 'teeny!'], transform: ['BAWK!', 'POOF!'], stop: ['TICK...', 'HALT!'], sticky: ['SPLORT!', 'GLOOP!'], mind: ['~WOOO~', 'OooOoh'],
  scare: ['BOO!', 'EEK!'], distract: ['HEY!', 'LOOK!'], sad: ['*sniff*', 'sigh...'], gross: ['PEE-YEW!', 'BLEH!'], loud: ['BWAAAH!', 'HONK!'], light: ['FLASH!', 'SHINE!'],
  summon: ['FLAP FLAP!', 'SKREE!'], plant: ['SPROUT!', 'VWOOP!'], food: ['NOM!', 'SNACK!'], heal: ['DING!', '*glow*'], break: ['POW!', 'KRAK!', 'SMASH!'], sneak: ['shh...', 'tiptoe'],
  see: ['SCAN!', 'AHA!'], luck: ['JACKPOT!', 'LUCKY!'], weird: ['???', 'WOBBLE!'], fly: ['WHOOSH!'], fast: ['ZOOM!'],
};
const POPF = { pigeon: 'COO COO!', duck: 'QUACK!', bee: 'BZZZZ!', crab: 'SNIP SNIP!', anvil: 'CLANG!', chicken: 'BAWK!', chili: 'SPICY!', sock: 'SLAP!', notes: 'LA LA LA!', words: 'BLAH BLAH!', mayo: 'SPLORCH!', toast: 'TOAST!', squirrel: 'CHITTER!', owl: 'HOO!', skull: 'RATTLE!', glitter: 'SPARKLE!' };

// effect style per tag
const STYLE = { burn: 'fireball', freeze: 'beam', shock: 'bolt', water: 'stream', push: 'wave', loud: 'wave', lift: 'tractor', light: 'beam', see: 'scan', mind: 'spiral', scare: 'ghost', sad: 'cloud', gross: 'gas', summon: 'swarm', plant: 'vines', food: 'throw', luck: 'coins', stop: 'clock', sticky: 'splat', grow: 'pulse', shrink: 'pulse', transform: 'poof', heal: 'sparkle', break: 'punch', distract: 'throw', weird: 'rainbow' };
const GHOSTFACE = ['.wwww.', 'wwwwww', 'wkwwkw', 'wwwwww', 'wwkkww', 'w.ww.w'];
const BURSTBMP = ['...o...', '.o.o.o.', '..ooo..', 'ooo#ooo', '..ooo..', '.o.o.o.', '...o...'];
const FXD = {
  ball(c, f, k) { if (k >= 1) return; for (let i = 5; i >= 0; i--) { const kk = Math.max(0, k - i * .05); const x = lerp(f.x0, f.x1, kk), y = lerp(f.y0, f.y1, kk) - Math.sin(kk * Math.PI) * f.arc; px(c, x - 2 + i * .3, y - 2 + i * .3, 4 - i * .6, 4 - i * .6, f.col); } const x = lerp(f.x0, f.x1, k), y = lerp(f.y0, f.y1, k) - Math.sin(k * Math.PI) * f.arc; px(c, x - 1, y - 1, 2, 2, '#ffffff'); },
  fireball(c, f, k, t) { if (k >= 1) return; const x = lerp(f.x0, f.x1, k), y = lerp(f.y0, f.y1, k) - Math.sin(k * Math.PI) * 6; px(c, x - 4, y - 3, 7, 6, '#e0401a'); px(c, x - 3, y - 4, 6, 8, '#ff7a1a'); px(c, x - 2, y - 2, 4, 4, '#ffb21a'); px(c, x - 1, y - 1, 2, 2, '#fff6a0'); },
  beam(c, f, k, t) { if (k < .12 || k > 1.5) return; const a = Math.min(1, (k - .12) / .26), x1 = lerp(f.x0, f.x1, a), y1 = lerp(f.y0, f.y1, a), w = Math.sin(t * 50) > 0 ? 3 : 4; line(c, f.x0, f.y0, x1, y1, f.col, w); line(c, f.x0, f.y0, x1, y1, '#ffffff', 1); px(c, x1 - 3, y1 - 3, 7, 7, f.col); px(c, x1 - 1, y1 - 1, 3, 3, '#ffffff'); px(c, f.x0 - 2, f.y0 - 2, 5, 5, '#ffffff'); },
  bolt(c, f, k) { if (k < .1 || k > 1.4) return; let x = f.x0, y = f.y0; for (let i = 1; i <= 8; i++) { const nx = lerp(f.x0, f.x1, i / 8) + (i < 8 ? (Math.random() - .5) * 12 : 0), ny = lerp(f.y0, f.y1, i / 8) + (i < 8 ? (Math.random() - .5) * 12 : 0); line(c, x, y, nx, ny, '#fff04d', 2); line(c, x, y, nx, ny, '#ffffff', 1); x = nx; y = ny; } },
  stream(c, f, k, t) { if (k > 1.6) return; for (let i = 0; i < 30; i++) { const kk = ((i / 30) + t * 3) % 1; if (kk > Math.min(1, k * 1.6)) continue; px(c, lerp(f.x0, f.x1, kk), lerp(f.y0, f.y1, kk) - Math.sin(kk * Math.PI) * 18, 2, 2, i % 3 ? '#3fa7ff' : '#d8f0ff'); } },
  wave(c, f, k) { if (k > 1.2) return; for (let i = 0; i < 4; i++) { const kk = Math.min(1, k * 1.3 - i * .12); if (kk < 0) continue; const x = lerp(f.x0, f.x1, kk), y = lerp(f.y0, f.y1, kk), r = 3 + i * 2 + kk * 7; for (let a = -1; a <= 1; a += .12) px(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 1, 2, i % 2 ? '#ffffff' : f.col); } },
  tractor(c, f, k, t) { if (k > 1.8) return; c.globalAlpha = .3 + .15 * Math.sin(t * 25); const n = Math.max(1, Math.abs(f.x1 - f.x0) | 0); for (let i = 0; i < n; i++) { const kk = i / n, w = 2 + kk * 14; px(c, lerp(f.x0, f.x1, kk), lerp(f.y0, f.y1, kk) - w / 2, 1, w, f.col); } c.globalAlpha = 1; for (let i = 0; i < 4; i++) px(c, f.x1 - 6 + i * 4, f.y1 + 6 - ((t * 30 + i * 5) % 20), 1, 2, '#ffffff'); },
  scan(c, f, k, t) { if (k > 1.6) return; line(c, f.x0, f.y0, f.x1, f.y1, '#5cf2ff', 1); for (let j = 0; j < 3; j++) px(c, f.x1 - 10, f.ty + ((t * 50 + j * 9) % Math.max(4, f.th)), 20, 1, '#5cf2ff'); },
  spiral(c, f, k) { if (k > 1.5) return; for (let i = 0; i < 5; i++) { const kk = k * 1.3 - i * .12; if (kk < 0 || kk > 1) continue; ring(c, lerp(f.x0, f.x1, kk), lerp(f.y0, f.y1, kk), 2 + i + kk * 4, i % 2 ? '#ff6fd8' : '#ffffff'); } },
  ghost(c, f, k) { if (k < .25 || k > 1.6) return; const a = Math.min(1, (k - .25) * 3); c.globalAlpha = .3 * a; px(c, 0, 0, W, H, '#120020'); c.globalAlpha = a; drawFlv2(c, GHOSTFACE, { w: '#f4f4f4', k: '#1d1d1d' }, f.x1 - 9, f.ty - 22 + Math.sin(k * 10) * 2, 3); c.globalAlpha = 1; },
  cloud(c, f, k, t) { const kk = Math.min(1, k * 1.2), x = lerp(f.x0, f.x1, kk) - 8, y = lerp(f.y0 - 16, f.ty - 12, kk); px(c, x, y, 16, 4, '#7a8390'); px(c, x + 3, y - 3, 9, 3, '#7a8390'); if (kk >= 1) for (let i = 0; i < 4; i++) px(c, x + 2 + i * 4, y + 5 + ((t * 40 + i * 3) % 10), 1, 2, '#6c8cff'); },
  gas(c, f, k, t) { if (k > 1.8) return; for (let i = 0; i < 9; i++) { const kk = Math.min(1, k * 1.3 - i * .05); if (kk < 0) continue; const r = 2 + kk * 4 + (i % 3); c.globalAlpha = .55; px(c, lerp(f.x0, f.x1, kk) - r + Math.sin(t * 5 + i) * 4, lerp(f.y0, f.y1, kk) - r + Math.cos(t * 4 + i) * 4, r * 2, r * 2, i % 2 ? '#8dbb2a' : '#b0d040'); } c.globalAlpha = 1; },
  swarm(c, f, k, t) { const n = 7; for (let i = 0; i < n; i++) { const kk = Math.min(1, k * 1.4 - i * .06); if (kk < 0) continue; const sx = i % 2 ? -10 : W + 10, sy = 10 + i * 8, a = t * 6 + i; const x = kk < 1 ? lerp(sx, f.x1, kk) : f.x1 + Math.cos(a) * 14, y = kk < 1 ? lerp(sy, f.ty, kk) : f.ty + Math.sin(a * 1.3) * 8; drawFlv(c, f.flv || 'pigeon', x, y); } },
  vines(c, f, k) { if (k < .15) return; const h = Math.min(1, (k - .15) * 2.2) * (f.th + 6); for (let i = 0; i < 4; i++) { const x = f.x1 - 9 + i * 6; for (let y = 0; y < h; y++) { px(c, x + Math.round(Math.sin(y * .35 + i) * 2), f.by - y, 1, 1, '#2fa83a'); if (y % 6 === 3) px(c, x + Math.round(Math.sin(y * .35 + i) * 2) + 1, f.by - y, 2, 1, '#5ade5a'); } } },
  throw(c, f, k, t) { for (let i = 0; i < 3; i++) { const kk = k * 1.25 - i * .12; if (kk < 0 || kk > 1) continue; const x = lerp(f.x0, f.x1, kk), y = lerp(f.y0, f.y1, kk) - Math.sin(kk * Math.PI) * 22; if (f.flv) drawFlv(c, f.flv, x - 2, y - 2); else px(c, x - 1, y - 1, 3, 3, f.col); } },
  coins(c, f, k) { for (let i = 0; i < 10; i++) { const kk = k * 1.4 - i * .06; if (kk < 0 || kk > 1) continue; const x = f.x1 - 12 + (i * 7) % 24, y = lerp(-6, f.ty + f.th * .6, kk); px(c, x, y, 3, 3, '#e0a010'); px(c, x, y, 2, 2, '#ffd23f'); } },
  clock(c, f, k) { if (k < .25 || k > 1.7) return; for (let i = 0; i < 3; i++) ring(c, f.x1, f.y1, ((k - .25) * 30 + i * 6) % 20, '#d0d0d0'); },
  splat(c, f, k) { if (k >= 1) return; const x = lerp(f.x0, f.x1, k), y = lerp(f.y0, f.y1, k) - Math.sin(k * Math.PI) * 14; px(c, x - 3, y - 3, 6, 6, '#a8d020'); px(c, x - 2, y - 2, 4, 4, '#d7ff4a'); },
  pulse(c, f, k) { if (k < .25 || k > 1.4) return; for (let i = 0; i < 3; i++) ring(c, f.x1, f.y1, ((k - .25) * 28 + i * 5) % 18, f.col); },
  poof(c, f, k) { if (k < .32 || k > 1.3) return; const a = 1 - (k - .32), r = (k - .32) * 22; c.globalAlpha = Math.max(0, a); for (let i = 0; i < 10; i++) { const g = i / 10 * Math.PI * 2; px(c, f.x1 + Math.cos(g) * r - 3, f.y1 + Math.sin(g) * r * .7 - 3, 6, 6, i % 2 ? '#ffffff' : '#d8d8e0'); } c.globalAlpha = 1; },
  sparkle(c, f, k) { if (k < .25) return; for (let i = 0; i < 8; i++) { const x = f.x1 - 12 + (i * 7) % 24, y = f.by - (k - .25) * 40 - (i % 3) * 6; px(c, x - 1, y, 3, 1, '#8cffc1'); px(c, x, y - 1, 1, 3, '#8cffc1'); } },
  punch(c, f, k) { if (k < .33 || k > 1.1) return; const s = k < .45 ? 3 : 2; drawFlv2(c, BURSTBMP, { o: '#ffd23f', '#': '#ff4040' }, f.x1 - 3.5 * s, f.y1 - 3.5 * s, s); },
  rainbow(c, f, k) { const a = Math.min(1, k * 1.5), cs = ['#ff4040', '#ff8a1e', '#ffe066', '#3ecf4a', '#3a86ff', '#b44fff']; const n = Math.max(1, Math.abs(f.x1 - f.x0) | 0); for (let i = 0; i < n * a; i++) { const kk = i / n; for (let j = 0; j < 6; j++) px(c, lerp(f.x0, f.x1, kk), lerp(f.y0, f.y1, kk) - Math.sin(kk * Math.PI) * 26 + j, 1, 1, cs[j]); } },
  drop(c, f, k) { if (k > 1) return; drawFlv(c, f.flv || 'anvil', f.x1 - 5, lerp(-24, f.ty - 4, Math.min(1, k * k * 1.2)), 2); },
};
function drawFlv2(c, rows, pal, x, y, s) { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const col = pal[rows[j][i]]; if (col) px(c, x + i * s, y + j * s, s, s, col); } }

// ---------------- global events ----------------
const GL = {
  rain: [8, (c, e, t) => { c.globalAlpha = .2; px(c, 0, 0, W, H, '#203050'); c.globalAlpha = 1; for (let i = 0; i < 70; i++) { const x = (i * 37 + t * 50) % W, y = (i * 53 + t * 240) % H; px(c, x, y, 1, 4, '#9ad0ff'); } }],
  snow: [8, (c, e, t) => { c.globalAlpha = .15; px(c, 0, 0, W, H, '#ffffff'); c.globalAlpha = 1; for (let i = 0; i < 60; i++) px(c, (i * 41 + Math.sin(t + i) * 8) % W, (i * 29 + t * 30) % H, 2, 2, '#ffffff'); }],
  flood: [1e9, (c, e, t) => { const lv = Math.min(1, e / 1.5) * 9; c.globalAlpha = .55; px(c, 0, GY - lv, W, H - GY + lv, '#2f8fd0'); c.globalAlpha = 1; for (let x = 0; x < W; x += 12) px(c, (x + t * 20) % W, GY - lv, 5, 1, '#d8f0ff'); }],
  quake: [1e9, c => { let x = 0, y = GY + 6; for (let i = 0; i < 16; i++) { const nx = x + 16, ny = GY + 4 + hash(i) * 12; line(c, x, y, nx, ny, '#1a1024', 2); x = nx; y = ny; } }],
  lightning: [.7, (c, e, t, sc) => { if (e < .3) { c.globalAlpha = .7 * (1 - e / .3); px(c, 0, 0, W, H, '#ffffff'); c.globalAlpha = 1; } const g = sc.goal; let x = g.x + 20, y = 0; for (let i = 1; i <= 8; i++) { const nx = lerp(g.x + 20, g.x, i / 8) + (i < 8 ? (Math.random() - .5) * 14 : 0), ny = lerp(0, g.y - 10, i / 8); line(c, x, y, nx, ny, '#fff04d', 3); line(c, x, y, nx, ny, '#ffffff', 1); x = nx; y = ny; } }],
  pigeons: [5, (c, e, t) => { for (let i = 0; i < 26; i++) drawFlv(c, 'pigeon', (i * 47 + t * (40 + i % 5 * 10)) % (W + 20) - 10, 6 + (i * 13) % 70 + Math.sin(t * 6 + i) * 2); }],
  frogs: [6, (c, e, t) => { for (let i = 0; i < 24; i++) { const y = Math.min(GY - 3, (i * 31 + e * 120) % 180 - 30); px(c, (i * 43) % W, y, 4, 3, '#3ecf4a'); px(c, (i * 43) % W + 1, y - 1, 1, 1, '#ffffff'); } }],
  heat: [1e9, (c, e, t) => { c.globalAlpha = .16; px(c, 0, 0, W, H, '#ff6a00'); c.globalAlpha = 1; for (let i = 0; i < 6; i++) for (let x = 0; x < W; x += 4) px(c, x, 50 + i * 12 + Math.sin(t * 4 + x * .1 + i) * 2, 2, 1, 'rgba(255,240,200,.35)'); }],
  wind: [1.5, (c, e, t) => { for (let i = 0; i < 30; i++) px(c, ((i * 53) + e * 400) % (W + 40) - 20, (i * 29) % H, 14, 1, '#ffffff'); }],
  glue: [1e9, (c, e, t) => { px(c, 0, GY - 2, W, 5, '#c8f030'); for (let i = 0; i < 12; i++) px(c, i * 22 + 4, GY - 3 - (Math.sin(t * 3 + i) > .5 ? 1 : 0), 4, 2, '#e0ff70'); }],
  vines: [1e9, (c, e, t) => { const h = Math.min(1, e) * 16; for (let x = 6; x < W; x += 14) for (let y = 0; y < h; y++) px(c, x + Math.round(Math.sin(y * .4 + x) * 2), GY - y, 1, 1, y % 5 === 2 ? '#5ade5a' : '#2fa83a'); px(c, 0, GY - 1, W, 2, '#2fa83a'); }],
  ice: [1e9, (c, e, t) => { c.globalAlpha = .5; px(c, 0, GY - 1, W, H - GY + 1, '#cfefff'); c.globalAlpha = 1; for (let i = 0; i < 10; i++) px(c, i * 26 + 4, GY + 4 + (i % 3) * 5, 6, 1, '#ffffff'); }],
  dark: [1e9, (c, e, t, sc) => { c.globalAlpha = Math.min(.62, e * 1.5); px(c, 0, 0, W, H, '#05030f'); c.globalAlpha = 1; }],
  disco: [1e9, (c, e, t) => { const cs = ['#ff4fff', '#5cf2ff', '#ffe066', '#7dff7a']; c.globalAlpha = .12; px(c, 0, 0, W, H, cs[Math.floor(t * 4) % 4]); c.globalAlpha = .35; for (let i = 0; i < 14; i++) px(c, (hash(i) * W + Math.sin(t * 2 + i) * 40 + W) % W, (hash(i + 7) * H + Math.cos(t * 2 + i) * 20 + H) % H, 4, 3, cs[i % 4]); c.globalAlpha = 1; }],
  gas: [7, (c, e, t) => { c.globalAlpha = .22; px(c, 0, 0, W, H, '#8a3aa0'); for (let i = 0; i < 16; i++) px(c, (i * 37 + t * 12) % W, 40 + (i * 17) % 80 + Math.sin(t + i) * 5, 18, 10, i % 2 ? '#b04fd0' : '#7fe030'); c.globalAlpha = 1; }],
  wave: [2.4, (c, e, t, sc) => { const x = e / 2.4 * (W + 80) - 40; c.globalAlpha = .75; px(c, x - W, GY - 30, W, H - GY + 30, '#2f8fd0'); c.globalAlpha = 1; for (let y = GY - 34; y < H; y += 3) px(c, x + Math.sin(y * .3 + t * 10) * 3, y, 4, 2, '#ffffff'); if (e > 2.3 && !sc.glob.flood) sc.glob.flood = { e: 0 }; }],
  sludge: [2.4, (c, e, t, sc) => { const x = e / 2.4 * (W + 80) - 40; c.globalAlpha = .8; px(c, x - W, GY - 26, W, H - GY + 26, '#5a7a2a'); c.globalAlpha = 1; for (let y = GY - 30; y < H; y += 3) px(c, x + Math.sin(y * .3 + t * 10) * 3, y, 4, 2, '#a0c040'); }],
  boom: [1.5, (c, e, t, sc, g) => { const r = e * 50; c.globalAlpha = Math.max(0, 1 - e / 1.5); for (let i = 0; i < 3; i++) ring(c, g.x, g.y, r - i * 6, ['#ffffff', '#ffe066', '#ff7a1a'][i]); if (e < .25) { px(c, 0, 0, W, H, '#fff6c0'); } c.globalAlpha = 1; sc.glob.scorch = sc.glob.scorch || { e: 0 }; }],
  candy: [4, (c, e) => { for (let i = 0; i < 30; i++) { const y = Math.min(GY - 2, (i * 17) % 40 - 40 + e * 90); px(c, 40 + (i * 23) % 200, y, 3, 2, ['#e23b3b', '#2f7de1', '#ffd23f', '#2fa24a', '#ff6fb5'][i % 5]); } }],
  confetti: [3, (c, e, t) => { for (let i = 0; i < 40; i++) px(c, (i * 31 + Math.sin(t * 3 + i) * 6) % W, (i * 17 + e * 70) % H, 2, 2, ['#e23b3b', '#2f7de1', '#ffd23f', '#2fa24a', '#ff6fb5'][i % 5]); }],
  peas: [3, (c, e) => { for (let i = 0; i < 50; i++) px(c, 10 + e * 80 * (hash(i) + .2), GY - 2 - Math.abs(Math.sin(e * 6 + i)) * 12 * (1 - e / 3), 2, 2, '#4fbf3a'); }],
  stampede: [3.5, (c, e) => { for (let i = 0; i < 8; i++) { const x = (e * 110 + i * 30) % (W + 40) - 20; px(c, x, GY - 22 + (i % 2), 6, 14, ['#e23b3b', '#2f7de1', '#ffd23f', '#8f4bd6'][i % 4]); px(c, x + 1, GY - 28 + (i % 2), 5, 6, '#f1c27d'); px(c, x - 4, GY - 4, 6, 3, '#c8c8c0'); } }],
  stampede2: [4, (c, e) => { for (let i = 0; i < 6; i++) { const x = (e * 120 + i * 40) % (W + 40) - 20; px(c, x, GY - 12, 16, 8, ['#c4925a', '#8a8a8a', '#e0a030'][i % 3]); px(c, x + 14, GY - 16, 6, 6, ['#c4925a', '#8a8a8a', '#e0a030'][i % 3]); px(c, x - 6, GY - 4, 8, 3, '#e8d8b0'); } }],
  alarm: [6, (c, e, t) => { if (Math.sin(t * 16) > 0) { c.globalAlpha = .2; px(c, 0, 0, W, H, '#ff2020'); c.globalAlpha = 1; } }],
  sprinkler: [8, (c, e, t) => { for (let x = 30; x < W; x += 60) for (let i = 0; i < 10; i++) px(c, x + Math.sin(i * 2) * 14 * ((t * 2 + i * .1) % 1), 14 + ((t * 140 + i * 13) % (GY - 14)), 1, 3, '#9ad0ff'); }],
  coffee: [3, (c, e) => { for (let i = 0; i < 10; i++) { const x = 10 + e * 70 * (1 + i * .2), y = GY - 30 - Math.sin(e * 3 + i) * 20; px(c, x, y, 4, 4, '#f4f4f4'); px(c, x + 1, y + 1, 2, 2, '#6a3a1a'); } }],
  souffle: [3, (c, e, t) => { for (let i = 0; i < 8; i++) px(c, 14 + (i * 5) % 20, GY - 36 - ((e * 30 + i * 4) % 20), 2, 2, '#ffe066'); }],
  sparkle: [4, () => { }], spot: [1e9, () => { }], redmoon: [1e9, (c) => { c.globalAlpha = .12; px(c, 0, 0, W, H, '#ff0000'); c.globalAlpha = 1; }],
  ducks: [5, (c, e) => { for (let i = 0; i < 8; i++) drawFlv(c, 'duck', 230 - e * 50 - i * 9, GY - 4 - (i % 2), 1); }],
  zzz: [1e9, () => { }], billfall: [1e9, () => { }], billmsg: [1e9, () => { }], chandfall: [1e9, () => { }], pondice: [1e9, () => { }], seaice: [1e9, () => { }], dino: [1e9, () => { }], bones: [1e9, () => { }], ballfall: [1e9, () => { }], scorch: [1e9, () => { }], towerbust: [1e9, () => { }],
};
function drawGlobs(c, sc, t) { for (const k in sc.glob) { const g = sc.glob[k], d = GL[k]; if (!d) continue; if (g.e > d[0]) continue; d[1](c, g.e, t, sc, g); } }
