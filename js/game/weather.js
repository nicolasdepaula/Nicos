// Downtown Exorcist · js/game/weather.js
// The weather over the stage: one wind for everything, rain in every strength (and never the same from one moment to the next),
// lightning you can see in the sky or through a window, drops on the camera, and whatever goes by: cars, birds, clouds.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ---- the wind: 0 (still) to 1 (a gust), the same for the rain, the leaves, the cloth and the smoke. windRun: how far it has blown, for what it carries
let windRun = 0, windLast = 0;
const wind = (t) => { const a = wob(t / 5200), b = wob(t / 1700 + 40); return CALM.matches ? 0.25 : clamp(0.12 + 0.62 * a * a + 0.4 * a * b, 0, 1); };
function windTick(t) { const dt = clamp(t - windLast, 0, 100) / 1000; windLast = t; windRun += dt * wind(t); sky.run += dt * (0.84 + 0.26 * sky.now); }

// ---- how hard it rains: 0 (dry) to 1 (it can't get worse). A picture's own is in RAIN; without one, a drizzle by day (DRIZZLE, stage.js) and
// steady rain on a night outdoors. The story can turn it up or down while you watch: rainTo(0.9, 3000), from 0 to 1; rainTo(null) gives it back.
// Free days: over the skyline, the river and the way home, it's the day's own weather (BY_DAY)
const RAIN = { city: 0.72, walk: 0.62, street: 0.56, fight: 0.6, reach: 0.4, sit: 0.36, ghosts: 0.5, wren_tail: 0.34, nightcity: 0.8, hhouse: 0.92, yard: 0.84, trapdoor: 0.7, leave: 0.6, vellgate: 0.44, kazmeals: 0.34,
  cemetery: 0.8, cemhurt: 1, townhall: 0.68, townhall_turn: 0.7, townhall_walk1: 0.78, townhall_walk2: 0.88, townhall_walk3: 1, sayu_kick: 0.95, sayu_wink: 0.42, world_sky: 0.8, world_rise: 0.95, will_dead: 0.3,
  cityday: 0.2, lantern: 0.2, door: 0.14, farewell: 0.14, avenue: 0.3, busstop: 0.34, aff_kaz: 0.16, burial: 0.16, john_street: 0.4, john_rain1: 0.62, john_rain2: 0.7, john_photo: 0.34, john_smile: 0.2 };
const BY_DAY = { nightcity: { rain: 0.8, cloud: 0.12, sun: 0 }, cityday: { rain: 0.5, cloud: 0.06, sun: 0 }, avenue: { rain: 0.55, cloud: 0.26, sun: 0.2 }, vellgate: { rain: 0.7, cloud: 0.3, sun: 0.24 }, fight: { rain: 0.72, cloud: 0.36, sun: 0.2 }, street: { rain: 0.7, cloud: 0.34, sun: 0.2 } }; // (never quite dry where puddles and rain are painted in)
const freeSky = () => !!(S && S.day) && !view.pour && roaming(); // (story-ch3.js)
function rainTo(level, ms = 3000) { view.rainTo = level == null ? null : { from: sky.lv, to: level, t0: clock(), ms: Math.max(1, ms / OPT.speed) }; }
const sky = { key: null, lv: 0, now: 0, run: 0, drops: [], last: 0 };
function rainBase(key, kind) { // kind: 0 none, 1 drizzle, 2 rain
  const by = freeSky() && BY_DAY[key]; if (by) return by[wx()] ?? 0.4;
  if (!kind) return 0;
  const own = RAIN[key] ?? (kind === 1 ? 0.24 : 0.6); return view.pour ? Math.max(own, 0.5) : own;
}
// what's running down a window: as hard as it's coming down outside. Your own on a free day: the day's weather
const paneRain = (key) => (key === 'home' && freeSky() ? { rain: 1, cloud: 0.25, sun: 0 }[wx()] ?? 1 : 1);
function rainLevel(key, kind, t) { // what it is right now: it swells and slackens by itself, and the wind brings it on
  const r = view.rainTo; let lv = kind || (freeSky() && BY_DAY[key]) ? rainBase(key, kind) : 0;
  if (r && kind) { const a = r.from + (r.to - r.from) * ease01((t - r.t0) / r.ms); lv = a; }
  if (view.scene === 'title') lv = 1;
  sky.lv = lv; if (sky.key !== key) sky.key = key;
  return lv <= 0.01 ? 0 : clamp(lv * (0.74 + 0.42 * wob(t / 6300 + 3)) + 0.12 * lv * wind(t), 0, 1.1);
}

// ---- drawing it: three sheets of streaks, one behind the other (each a square that joins up with itself), leaning with the wind
const SHEETS = [ // how many streaks, how long and wide (in the square's pixels), how strong; size on the stage; how fast it falls (units a second)
  { n: 230, len: [7, 15], w: 1, a: [0.2, 0.5], size: 118, v: 250 }, { n: 74, len: [15, 27], w: 1.3, a: [0.3, 0.75], size: 172, v: 430 }, { n: 17, len: [34, 58], w: 2.6, a: [0.16, 0.4], size: 290, v: 790 }];
const rainTiles = {};
function rainTile(i, col) {
  const key = i + '|' + col; if (rainTiles[key]) return rainTiles[key];
  const c = document.createElement('canvas'), N = 256, y = c.getContext('2d'), L = SHEETS[i]; c.width = c.height = N;
  for (let k = 0; k < L.n; k++) {
    const px = hsh(k * 3 + i * 91) * N, py = hsh(k * 5 + i * 57) * N, len = L.len[0] + (L.len[1] - L.len[0]) * hsh(k + 9), a = L.a[0] + (L.a[1] - L.a[0]) * hsh(k * 7 + 2);
    for (const oy of [0, -N]) { const g = y.createLinearGradient(0, py + oy, 0, py + oy + len); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.7, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},${a * 0.4})`); y.fillStyle = g;
      if (i === 2) { y.globalAlpha = 0.45; y.fillRect(px - L.w, py + oy, L.w * 2, len); y.globalAlpha = 1; } y.fillRect(px - L.w / 2, py + oy, L.w, len); }
  }
  return (rainTiles[key] = c);
}
const COLD_RAIN = '178,200,236', DAY_RAIN = '240,246,255', WARM_RAIN = '255,220,172';
// sheets of it across the picture. lv: how hard; col: what light is on it; film: a cold wet colour over everything, under the rain. All of it is painted small, at
// under two dots a unit, and stretched over the stage in one go: at full size, every sheet would cost a phone as much as the picture itself
const rainCvs = {}; // (one for each size: the stage's and the city map's)
function drawRain(x, W, H, t, lv, col, film) {
  const q = airLevel(), slant = 0.1 + 0.4 * wind(t) * (0.5 + 0.5 * lv), day = col === DAY_RAIN, R = q === 2 ? 1.75 : 1.4, w = Math.round(W * R), h = Math.round(H * R);
  const cv = rainCvs[w + 'x' + h] || (rainCvs[w + 'x' + h] = document.createElement('canvas')); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const y = cv.getContext('2d'); y.setTransform(1, 0, 0, 1, 0, 0); y.globalAlpha = 1; y.clearRect(0, 0, w, h); if (film) { y.fillStyle = film; y.fillRect(0, 0, w, h); }
  soft(y); y.setTransform(R, 0, -slant * R, R, 0, 0);
  const layers = [[0, clamp(0.34 + lv * 0.8, 0, 1)], [1, clamp((lv - 0.08) * 1.7, 0, 1)], [2, clamp((lv - 0.34) * 1.5, 0, 0.85)]];
  layers.forEach(([i, a]) => {
    if (a <= 0.02 || (q < 2 && i === (lv > 0.5 ? 0 : 2))) return; // (on Light: two sheets)
    const L = SHEETS[i], im = rainTile(i, col), T = L.size, off = (sky.run * L.v) % T, side = (i * 37) % T; y.globalAlpha = a * (day ? 0.7 : 0.85);
    for (let py = off - T; py < H; py += T) for (let px = -side; px < W + slant * H; px += T) if (px + T > slant * py) y.drawImage(im, px, py, T, T);
  });
  if (q === 2 && lv > 0.5) { // curtains of it, blown across
    const im = smoke(day ? '225,232,245' : '150,172,215'), cw = H * 1.7, run = (t / 1000) * 120 + windRun * 150;
    y.globalAlpha = (lv - 0.5) * 0.34; [[0, 1], [cw * 0.6, 1.45]].forEach(([o, v]) => { const px = W + cw * 0.6 - ((run * v + o) % (W + cw * 1.7)); y.drawImage(im, px, -H * 0.35, cw, H * 1.7); });
  }
  x.save(); soft(x); x.globalAlpha = 1; x.drawImage(cv, 0, 0, W, H); x.restore();
}
// drops on the camera when it's really coming down: they sit, then run. Round the edges only, never in the middle, where the faces are
let dropPic = null;
function lensDrops(x, W, H, t, lv) {
  const d = sky.drops, dt = clamp(t - sky.last, 0, 60) / 1000; sky.last = t;
  if (lv > 0.6 && d.length < 13 && Math.random() < dt * 5 * (lv - 0.4)) { const side = Math.random() < 0.5; d.push({ x: side ? Math.random() * W * 0.17 : W * (1 - Math.random() * 0.17), y: Math.random() * H * 0.8, r: 1.6 + Math.random() * 3.4, t0: t, hold: 700 + Math.random() * 2600, v: 0 }); }
  if (!d.length) return;
  if (!dropPic) { // clear in the middle, dark along the top, lit along the bottom: a drop shows the world upside down
    dropPic = document.createElement('canvas'); dropPic.width = dropPic.height = 48; const y = dropPic.getContext('2d'); y.beginPath(); y.arc(24, 24, 21, 0, 7); y.clip();
    let g = y.createLinearGradient(0, 2, 0, 46); g.addColorStop(0, 'rgba(6,10,22,0.62)'); g.addColorStop(0.45, 'rgba(60,80,120,0.12)'); g.addColorStop(1, 'rgba(214,230,255,0.6)'); y.fillStyle = g; y.fillRect(0, 0, 48, 48);
    g = y.createRadialGradient(24, 24, 15, 24, 24, 22); g.addColorStop(0, 'rgba(8,12,24,0)'); g.addColorStop(1, 'rgba(8,12,24,0.5)'); y.fillStyle = g; y.fillRect(0, 0, 48, 48);
    y.fillStyle = 'rgba(255,255,255,0.95)'; y.beginPath(); y.ellipse(17, 15, 4.4, 3, -0.6, 0, 7); y.fill();
  }
  x.save(); soft(x);
  sky.drops = d.filter((p) => p.y < H + 12 && t - p.t0 < 9000);
  sky.drops.forEach((p) => {
    const age = t - p.t0, run = age > p.hold; if (run) { p.v += dt * 70; p.v *= 1 - dt * (1 + 2 * wob(t / 300 + p.x)); p.y += p.v * dt * (0.5 + p.r * 0.35); p.x += Math.sin(p.y / 7 + p.r) * dt * 5; }
    const a = Math.min(1, age / 130, (9000 - age) / 900), s = 1 + (run ? Math.min(0.5, p.v / 90) : 0);
    if (run && p.v > 8) { x.globalAlpha = 0.16 * a; x.fillStyle = '#dfe9ff'; x.fillRect(p.x - p.r * 0.35, p.y - p.r * 6, p.r * 0.7, p.r * 5.6); }
    x.globalAlpha = a * 0.9; x.drawImage(dropPic, p.x - p.r, p.y - p.r * s, p.r * 2, p.r * 2 * s);
  });
  x.restore(); x.globalAlpha = 1;
}

// ---- lightning. Where a picture has open sky, SKY says so (shares of the picture: x0, y0, x1, y1, down to the rooftops), and the bolt can be seen; the
// flash itself is the same everywhere (boltAt(), stage.js). Indoors, it comes in at the windows (pane in AIR)
const SKY = { city: [[0.37, 0, 0.63, 0.3], [0.1, 0, 0.27, 0.36]], nightcity: [[0.37, 0, 0.63, 0.3], [0.1, 0, 0.27, 0.36]], street: [[0.53, 0, 0.64, 0.13]], walk: [[0.53, 0, 0.64, 0.13]], reach: [[0.1, 0, 0.3, 0.42]], hhouse: [[0.62, 0, 0.83, 0.32], [0.22, 0, 0.42, 0.16]], leave: [[0.6, 0, 0.72, 0.24]],
  yard: [[0.34, 0, 0.66, 0.24], [0.76, 0, 0.9, 0.12]], vellgate: [[0.5, 0, 0.93, 0.16]], cemetery: [[0.5, 0, 0.78, 0.2]], cemhurt: [[0.28, 0, 0.55, 0.16]], townhall: [[0.6, 0, 0.75, 0.24], [0.02, 0, 0.17, 0.3], [0.86, 0, 0.98, 0.2]], townhall_turn: [[0.64, 0, 0.74, 0.22], [0.04, 0, 0.18, 0.3]],
  world_sky: [[0.52, 0, 0.72, 0.28], [0.8, 0, 0.98, 0.24]], sayu_kick: [[0.36, 0, 0.62, 0.12]], river_dark: [[0.42, 0, 0.72, 0.28], [0.84, 0, 0.98, 0.14]], full_pair: [[0.44, 0, 0.62, 0.22]] };
const DRY_STORM = new Set(['river_dark', 'full_pair']); // no rain, but the sky isn't happy
const bolt = { t0: -1e9, segs: [], key: null };
function newBolt(key) { // a new one, somewhere in the open sky: a crooked line down, and a few that lose their way
  const at = SKY[key]; bolt.t0 = view.bolt; bolt.key = key; bolt.segs = []; if (!at) return;
  const [x0, y0, x1, y1] = pick(at), ar = 1.7, branch = (px, py, to, wide, w) => {
    const n = 9 + Math.round(Math.random() * 4), pts = [[px, py]], dy = (to - py) / n; let drift = (Math.random() - 0.5) * 0.9 * dy;
    for (let i = 1; i <= n; i++) { drift = drift * 0.6 + (Math.random() - 0.5) * wide; const nx = clamp(pts[i - 1][0] + drift / ar, x0, x1); pts.push([nx, py + dy * i]); }
    bolt.segs.push([pts, w]); return pts;
  };
  const main = branch(x0 + (x1 - x0) * (0.25 + 0.5 * Math.random()), y0, y1, (y1 - y0) * 0.13, 1);
  for (let i = 0; i < 3; i++) { const p = main[2 + Math.floor(Math.random() * (main.length - 5))]; branch(p[0], p[1], Math.min(y1, p[1] + (y1 - y0) * (0.22 + 0.3 * Math.random())), (y1 - y0) * 0.13, 0.45); }
}
function drawBolt(x, W, H, t) {
  const bt = t - bolt.t0; if (bt < 0 || bt > 760 || !bolt.segs.length || !airMap) return;
  const a = Math.max(boltAt(bt, 1), 0.5 * clamp(1 - bt / 760, 0, 1)); if (a < 0.02) return;
  x.save(); soft(x); x.globalCompositeOperation = 'lighter'; x.lineJoin = x.lineCap = 'round';
  const top = airAt(...bolt.segs[0][0][0]), low = airAt(...bolt.segs[0][0][bolt.segs[0][0].length - 1]); dab(x, 'puff', '150,175,255', (top[0] + low[0]) / 2, (top[1] + low[1]) / 2, H * 0.62, 0.5 * a);
  bolt.segs.forEach(([pts, w]) => [[7, 0.12, '#7f9cff'], [2.6, 0.34, '#b9ccff'], [0.9, 1, '#ffffff']].forEach(([lw, al, c]) => {
    x.globalAlpha = al * a * (0.55 + 0.45 * w); x.strokeStyle = c; x.lineWidth = lw * w; x.beginPath(); pts.forEach((p, i) => { const [px, py] = airAt(...p); if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.stroke();
  }));
  x.restore(); x.globalAlpha = 1;
}
// the storm's flash coming in at the windows of a room, and falling across it
function windowFlash(x, W, H, t, key) {
  const f = boltAt(t - (view.bolt || -1e9), 1), e = AIR[key]; if (f <= 0.01 || !e || !e.pane || !airMap) return;
  x.save(); soft(x); x.fillStyle = `rgba(170,190,240,${0.12 * f})`; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
  airList(e.pane).forEach(([x0, y0, x1, y1]) => { const [ax, ay] = airAt(x0, y0), [bx, by] = airAt(x1, y1), w = bx - ax, h = by - ay; if (w < 4) return;
    x.globalCompositeOperation = 'color-dodge'; x.globalAlpha = 0.72 * f; x.fillStyle = '#9da1ae'; x.fillRect(ax, ay, w, h); x.globalCompositeOperation = 'lighter'; dab(x, 'puff', '170,195,255', ax + w / 2, ay + h / 2, Math.max(w, h) * 1.3, 0.34 * f);
    const px = ax + w / 2 + (ax + w / 2 < W / 2 ? 1 : -1) * H * 0.42; x.save(); x.translate(px, H * 0.9); x.scale(2.4, 0.7); dab(x, 'puff', '150,175,250', 0, 0, H * 0.3, 0.4 * f); x.restore(); }); // a patch of it on the floor
  x.restore(); x.globalAlpha = 1;
}
// when the next one is due: outdoors in proper rain, under a sky that isn't happy, or beyond a window with a storm outside
function stormTick(key, t, lv, rooms) {
  const near = lv > 0.45 || DRY_STORM.has(key), on = (near || rooms) && !view.hush;
  if (!on) { if (view.nextBolt && view.nextBolt < t + 2500) view.nextBolt = 0; return; }
  if (!view.nextBolt) view.nextBolt = t + 4000 + Math.random() * 8000;
  if (t > view.nextBolt) { view.bolt = t; view.nextBolt = t + (9000 + Math.random() * 15000) * (lv > 0.85 ? 0.7 : 1); setTimeout(() => { sfx('thunder'); soundWord('thunder'); }, (rooms ? 1100 : 450) + Math.random() * 900); }
}

// ---- what goes by, from LIFE (living.js). cars [[y, how bright, x0, x1]]: headlights sweep past, every so often, and what they pass lights up
function drawCars(x, W, H, t, list, key) {
  list.forEach(([fy, a, x0 = -0.15, x1 = 1.15], i) => {
    const T = 15000 + 9000 * hsh(i + key.length), u = t / T + hsh(i * 3 + key.length), c = Math.floor(u), p = ((u - c) * T) / 2900; if (p > 1) return;
    const back = hsh(c * 7 + i) > 0.5, k = back ? 1 - p : p, [px, py] = airAt(x0 + (x1 - x0) * k, fy), s = Math.sin(p * Math.PI), far = (x1 - x0) * airMap.iw * airMap.kx;
    x.globalAlpha = 1; dab(x, 'puff', '255,236,196', px, py, far * 0.13, 0.62 * a * s); dab(x, 'puff', '255,226,170', px + (back ? -1 : 1) * far * 0.12, py, far * 0.2, 0.3 * a * s);
    dab(x, 'dot', '255,246,222', px, py, far * 0.02 + 1.4, 0.8 * a * s); dab(x, 'dot', '255,246,222', px + far * 0.022, py, far * 0.02 + 1.4, 0.8 * a * s);
    x.save(); x.translate(px, py + far * 0.12); x.scale(0.3, 1.5); dab(x, 'puff', '255,220,160', 0, 0, far * 0.1, 0.42 * a * s); x.restore(); // on the wet road
  });
}
// sweep [[y, how bright]]: a car somewhere behind you: its light goes over the walls
function drawSweep(x, W, H, t, list, key) {
  list.forEach(([fy, a], i) => {
    const T = 16000 + 9000 * hsh(i + key.length), u = t / T + hsh(i * 3 + key.length), c = Math.floor(u), p = ((u - c) * T) / 3400; if (p > 1) return;
    const k = hsh(c * 7 + i) > 0.5 ? 1 - p : p, py = airAt(0, fy)[1]; x.save(); x.translate(W * (1.5 * k - 0.25), py); x.scale(1, 0.8); dab(x, 'puff', '255,232,190', 0, 0, H * 0.7, a * Math.sin(p * Math.PI)); x.restore();
  });
}
// traffic [[x0, y0, x1, y1, how many, how long it takes (ms)]]: a long way off, lights following each other along a road or a bridge, white one way and red the other
function drawTraffic(x, t, list) {
  list.forEach(([x0, y0, x1, y1, n, T], r) => { for (let i = 0; i < n; i++) { const red = i % 2, u = (t / (T * (0.85 + 0.3 * hsh(i + r))) + hsh(i * 5 + r)) % 1, k = red ? 1 - u : u, [px, py] = airAt(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); dab(x, 'dot', red ? '255,70,50' : '255,240,205', px, py + (red ? 0.7 : 0), 1.5, 0.95 * Math.min(1, u * 9, (1 - u) * 9)); } });
}
// birds [[x0, y0, x1, y1, how many, size, 'bat']]: a few of them cross a piece of sky every now and then. Bats don't fly straight
function drawBirds(x, t, list) {
  list.forEach(([x0, y0, x1, y1, n, size, bat], r) => {
    const T = bat ? 17000 : 23000, u = t / T + hsh(r + n), c = Math.floor(u), p = ((u - c) * T) / (bat ? 7000 : 13000); if (p > 1.15) return;
    const left = hsh(c * 3 + r) > 0.5, [ax, ay] = airAt(x0, y0), [bx, by] = airAt(x1, y1), w = bx - ax, h = by - ay, up = 0.2 + 0.5 * hsh(c + 9);
    x.save(); x.beginPath(); x.rect(ax, ay, w, h); x.clip(); x.strokeStyle = bat ? '#0a0912' : '#333a50'; x.lineCap = 'round'; x.lineWidth = size * 0.34; x.globalAlpha = bat ? 0.92 : 0.78;
    for (let i = 0; i < n; i++) {
      const q = p - 0.13 * hsh(i * 7 + c) - i * 0.012, k = left ? 1 - q : q, px = ax + k * w + (bat ? Math.sin(t / 310 + i * 9) * 7 : 0), py = ay + h * (up + 0.26 * (hsh(i * 3 + c) - 0.5)) + Math.sin(t / 900 + i) * 1.4 + (bat ? Math.sin(t / 190 + i * 4) * 6 : -k * h * 0.12), f = Math.sin(t / (bat ? 48 : 105) + i * 2.1), s = size * (0.7 + 0.5 * hsh(i + 1));
      if (q < 0 || q > 1) continue; x.beginPath(); x.moveTo(px - s, py - s * 0.7 * f); x.quadraticCurveTo(px - s * 0.4, py - s * 0.34, px, py); x.quadraticCurveTo(px + s * 0.4, py - s * 0.34, px + s, py - s * 0.7 * f); x.stroke();
    }
    x.restore();
  });
}
// clouds: how dark their shadows are, going over the whole picture. dapple [[x0, y0, x1, y1, strength]]: the shade of leaves that won't keep still, on a wall or a path
let shadeCv = null;
function drawShade(x, W, H, t, clouds, dapple) {
  if (clouds) { const im = smoke('16,22,44'), s = W * 1.5, run = t / 1000 * 9 + windRun * 26, px = -((run % s)); x.globalAlpha = clouds; for (let k = px; k < W; k += s) x.drawImage(im, k, -H * 0.9, s, s); }
  if (!shadeCv) { shadeCv = document.createElement('canvas'); shadeCv.width = 160; shadeCv.height = 90; }
  airList(dapple).forEach(([x0, y0, x1, y1, a], i) => { // painted small, faded at its edges, then stretched over the place
    const [ax, ay] = airAt(x0, y0), [bx, by] = airAt(x1, y1), w = bx - ax, h = by - ay, im = smoke('24,14,30'), y = shadeCv.getContext('2d'), kx = 160 / w, ky = 90 / h, s = 58, g = wind(t);
    y.setTransform(kx, 0, 0, ky, 0, 0); y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, w, h);
    [[s, 1, 1], [s * 0.64, -0.7, 0.7]].forEach(([q, v, al]) => { const ox = (Math.sin(t / 2100 + i + q) * (5 + 9 * g) + Math.sin(t / 760 + q) * 2.4 * g) * v, oy = Math.sin(t / 2700 + i * 2 + q) * 4 * v; y.globalAlpha = al; for (let px = ox - q; px < w + q; px += q) for (let py = oy - q; py < h + q; py += q) y.drawImage(im, px, py, q, q); });
    y.globalAlpha = 1; y.globalCompositeOperation = 'destination-in'; [[w, 0, x0 > 0.01, x1 < 0.99], [0, h, y0 > 0.01, y1 < 0.99]].forEach(([gx, gy, lo, hi]) => { const e = y.createLinearGradient(0, 0, gx, gy); e.addColorStop(0, lo ? 'rgba(0,0,0,0)' : '#000'); e.addColorStop(0.2, '#000'); e.addColorStop(0.8, '#000'); e.addColorStop(1, hi ? 'rgba(0,0,0,0)' : '#000'); y.fillStyle = e; y.fillRect(0, 0, w, h); });
    x.globalAlpha = a; x.drawImage(shadeCv, ax, ay, w, h);
  });
  x.globalAlpha = 1;
}

// ---- all of it over the picture and the people. Called by frame() (stage.js) every frame. key: the picture or the fight's backdrop; kind: 0 dry or indoors, 1 drizzle, 2 rain;
// boxed: the picture doesn't fill the stage, and the rain stays inside it
function weatherFront(x, W, H, t, key, kind, boxed) {
  windTick(t);
  const lv = rainLevel(key, kind, t), rooms = !kind && !!(AIR[key] || {}).pane && !!(LIFE[key] || {}).storm && paneRain(key) > 0.9; sky.now = lv;
  stormTick(key, t, lv ? sky.lv : 0, rooms); if (view.bolt > bolt.t0) newBolt(key);
  if (rooms) windowFlash(x, W, H, t, key);
  if (key) airRain(x, W, H, t, key, lv);
  let film = null; const day = kind === 1 || (freeSky() && key === 'cityday'), bt = t - (view.bolt || -1e9);
  if (lv > 0) {
    film = view.pour && day ? 'rgba(70,84,116,0.12)' : !day && !boxed ? `rgba(30,40,80,${0.07 + 0.07 * lv})` : null;
  }
  if ((lv > 0 && !day) || DRY_STORM.has(key)) { if (bt < 900) { const f = Math.max(0, boltAt(bt, CALM.matches ? 0.12 : 0.28)), g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(205,218,255,${f})`); g.addColorStop(1, `rgba(190,204,250,${f * 0.5})`); x.fillStyle = g; x.fillRect(0, 0, W, H); } if (airLevel()) drawBolt(x, W, H, t); }
  if (lv > 0.01) {
    x.save(); if (boxed && airMap) { x.beginPath(); x.rect(airMap.dx, airMap.dy, airMap.dw * ((LIFE[key] || {}).shown || 1), airMap.dh); x.clip(); }
    if (airLevel()) drawRain(x, W, H, t, lv, WARM_LIT.has(key) ? WARM_RAIN : day ? DAY_RAIN : COLD_RAIN, film);
    else { if (film) { x.fillStyle = film; x.fillRect(0, 0, W, H); } x.strokeStyle = '#9fb4d855'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i < 90 * lv; i++) { const p = (t / 620 + hsh(i)) % 1, px = hsh(i * 3) * W * 1.2 - p * 40, py = p * (H + 10) - 5; x.moveTo(px, py); x.lineTo(px + 1.5, py - 6); } x.stroke(); } // Effects off: just the lines
    x.restore();
  }
  if (airLevel() === 2 && !boxed && (lv > 0.6 || sky.drops.length)) { if (!kind || day) sky.drops = []; else lensDrops(x, W, H, t, lv); }
}
const WARM_LIT = new Set(['john_rain1', 'john_rain2', 'john_photo', 'john_smile']); // lamplight on the rain
