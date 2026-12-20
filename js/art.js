// Sprite loading for the protagonist and enemies; procedural pixel backdrops for locations.
//
// The protagonist's sprites come from his reference sheet at the sheet's own resolution
// (tools/build_protagonist.py). They are finer than the enemies' pixel art, so each carries
// .res, the sheet pixels per art pixel, and the screen draws them smoothly at that density.
PV.art = (() => {
  const D = PV.data, SHEETS = { hero: ['protagonist', window.PV_HERO.sprites], aoife: ['aoife', window.PV_AOIFE.sprites], grenkov: ['grenkov', window.PV_GRENKOV.sprites], isabella: ['isabella', window.PV_ISABELLA.sprites], blanche: ['blanche', window.PV_BLANCHE.sprites], oldman: ['oldman', window.PV_OLDMAN.sprites], kaz: ['kaz', window.PV_KAZ.sprites], purrsec: ['purrsec', window.PV_PURRSEC.sprites], daemon: ['daemon', window.PV_DAEMON.sprites], wren: ['wren', window.PV_WREN.sprites], billy: ['billy', window.PV_BILLY.sprites] };
  const RES = 2.6; // sheet pixels per pixel of the drawing's own grid
  const img = {};
  const names = [];
  names.push(['fx_aura', 'assets/fx/aura.png'], ['fx_ghost', 'assets/fx/ghost.png'], ...['morning', 'afternoon', 'night'].map((t) => ['ic_' + t, `assets/fx/time_${t}.png`]), ...['map_day', 'map_night', 'home', 'walk', 'reach', 'ghosts', 'sit', 'city', 'street', 'splash', 'splash_kratos', 'splash_metanoia', 'splash_harmonia', 'splash_genesis', 'splash_gnosis', 'splash_apeiron', 'morning', 'fight', 'cityday', 'lantern', 'door', 'parlour', 'lesson', 'site', 'scaffold', 'meet', 'isabella', 'farewell', 'busstop', 'avenue', 'hug', 'blanche', 'clinic', 'nightcity', 'hhouse', 'hinside', 'photo', 'yard', 'trapdoor', 'cellar', 'cellar_dark', 'shed', 'leave', 'missions', 'cereal', 'kaz', 'kazbus', 'purrsec', 'purrshop', 'kazsplash', 'grenkovsplash', 'blanchesplash', 'aff_grenkov', 'aff_isabella', 'aff_blanche', 'aff_kaz', 'aff_purrsec', 'aff_wren', 'wren_tail', 'aff_billy', 'billy_cafe', 'bar', 'barmad', 'barbg', 'jukebox', 'truedaemon', 'aftermath', 'recovery'].map((k) => ['art_' + k, 'assets/scenes/' + k + '.jpg']));
  // enemies from the finer sheets (assets/enemies/hd.js, tools/build_enemies_hd.py) also have a painted portrait, and may be
  // a sprite no enemy id has (the prologue's possessed thug: boss_enforcer)
  const HD = window.PV_ENEMY_HD;
  const enemyIds = [...new Set(Object.keys(D.ENEMIES).filter((k) => !D.ENEMIES[k].sprite).concat(Object.keys(HD)))];
  enemyIds.forEach((k) => ['', '_hit', '_down'].forEach((st) => names.push(['enemy_' + k + st, `assets/enemies/${k}${st}.png`])));
  Object.keys(HD).forEach((k) => names.push(['enemy_' + k + '_portrait', `assets/enemies/${k}_portrait.jpg`]));
  Object.keys(D.WEAPONS).filter((k) => !D.WEAPONS[k].sprite).forEach((k) => ['', '_swing'].forEach((st) => names.push(['w_' + k + st, `assets/weapons/${k}${st}.png`])));
  // faces come packed, one sheet per folder (tools/pack_faces.py, tools/build_faces.py): a manifest entry
  // [x, y, w, h] is a face's place in assets/<folder>/faces.png, cut apart once the sheet has loaded
  const packed = (v) => v.length === 4;
  const cuts = []; // [the face's key, its sheet's key, its place]
  Object.entries(SHEETS).forEach(([who, [dir, list]]) => {
    Object.entries(list).forEach(([k, v]) => (packed(v) ? cuts.push([who + '_' + k, who + '_facesheet', v]) : names.push([who + '_' + k, `assets/${dir}/${k}.png`])));
    if (Object.values(list).some(packed)) names.push([who + '_facesheet', `assets/${dir}/faces.png`]);
  });
  // the townsfolk (js/game/townsfolk.js): two painted faces each, all in one sheet, A.face('happy' | 'sad', 'npc_<id>')
  names.push(['npc_facesheet', 'assets/npcs/faces.jpg']);
  Object.entries(window.PV_NPCS).forEach(([id, list]) => Object.entries(list).forEach(([k, v]) => cuts.push([`npc_${id}_${k}`, 'npc_facesheet', v])));

  // any picture by its path. Most sprites are packed, a few sheets per folder (tools/pack_sheets.py): PV_ATLAS says
  // which sheet holds a path and where, and the sprite is cut out of it (a canvas). Each sheet loads once.
  const ATLAS = window.PV_ATLAS || {}, files = {};
  function file(src) {
    if (!files[src]) files[src] = new Promise((res) => {
      const im = new Image();
      im.onload = im.onerror = (e) => { if (e.type === 'error') console.error('[Downtown Exorcist] missing image: ' + im.src); res(im); }; // a typo in a path, or a file not added
      im.src = src;
    });
    return files[src];
  }
  // a picture's address for an <img>: a sprite cut from a sheet is a canvas, so it gets one made (once)
  const urls = new WeakMap();
  const url = (im) => (!im ? '' : im.src || (urls.has(im) ? urls.get(im) : (urls.set(im, im.toDataURL()), urls.get(im))));
  const get = (src) => (ATLAS[src] ? file(ATLAS[src][0]).then((sheet) => cut(sheet, ATLAS[src].slice(1))) : file(src));
  function load(onProgress) {
    let done = 0;
    return Promise.all(names.map(([k, src]) => get(src).then((im) => { img[k] = im; onProgress && onProgress(++done, names.length); })))
      .then(() => cuts.forEach(([k, sheet, v]) => (img[k] = cut(img[sheet], v))));
  }
  // one sprite out of its sheet (a missing sheet was reported when it failed to load: an empty sprite, then)
  function cut(sheet, [x, y, w, h]) { const [c, cx] = canvas(w, h); if (sheet && sheet.width) cx.drawImage(sheet, x, y, w, h, 0, 0, w, h); return c; }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const cache = new Map();
  const memo = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };

  // ---------------------------------------------------------------- the protagonist and Sayu (her sprites are in assets/aoife)
  // poses: standard, front, side, back, punch, kick, special, item, portrait;
  // combat poses from the battle sheet (drawn a touch denser so they match in height):
  // c_back, c_punch, c_kick, c_special, c_item
  // faces: stern, smile, grin, hurt, shock, happy
  const sprites = {};
  const CRES = 2.3; // the combat sheet draws the figures ~12% smaller than the reference sheets
  // the hero's oath outfits (assets/outfits/<principle>/, from tools/build_protagonist.py): loaded
  // when first worn. Until one is loaded and worn, 'hero' means his first clothes
  let outfit = null;
  const worn = {};
  function dress(o) {
    if (!o || !window.PV_OUTFITS[o]) { outfit = null; return Promise.resolve(); }
    if (worn[o]) { outfit = o; return Promise.resolve(); }
    const list = window.PV_OUTFITS[o], keys = Object.keys(list), faces = keys.filter((k) => packed(list[k]));
    worn[o] = Promise.all(keys.filter((k) => !packed(list[k])).map((k) => get(`assets/outfits/${o}/${k}.png`).then((im) => (img[`hero_${o}_${k}`] = im)))
      .concat(faces.length ? [get(`assets/outfits/${o}/faces.png`).then((sh) => faces.forEach((k) => (img[`hero_${o}_${k}`] = cut(sh, list[k]))))] : []));
    return worn[o].then(() => { outfit = o; });
  }
  const heroSheet = () => (outfit ? 'hero_' + outfit : 'hero');
  function hero(pose, who = 'hero') {
    if (who === 'hero') who = heroSheet();
    const k = who + '_' + pose;
    if (!sprites[k]) {
      const im = img[k];
      const [c, x] = canvas(im.width, im.height);
      x.drawImage(im, 0, 0);
      c.res = pose.startsWith('c_') && who === 'hero' ? CRES : RES; // his first clothes' combat poses come from the combat sheet; everyone else's share their reference sheet's scale
      sprites[k] = c;
    }
    return sprites[k];
  }
  const face = (mood, who = 'hero') => hero('face_' + mood, who);
  const flips = new WeakMap();
  function flip(src) { // mirrored copy
    if (!flips.has(src)) {
      const [c, x] = canvas(src.width, src.height);
      x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0);
      c.res = src.res; flips.set(src, c);
    }
    return flips.get(src);
  }

  // enemies: state '' (standing), '_hit' or '_down'; cut at sheet resolution like the heroes
  const ERES = 2.3;
  function enemy(id, state = '') {
    id = (D.ENEMIES[id] && D.ENEMIES[id].sprite) || id; // story enemies borrow another's sprite
    const k = 'enemy_' + id + state;
    if (!sprites[k]) {
      const im = img[k]; if (!im) return null;
      const [c, x] = canvas(im.width, im.height);
      x.drawImage(im, 0, 0);
      c.res = HD[id] || ERES; // the finer sheets carry more pixels per art pixel
      sprites[k] = c;
    }
    return sprites[k];
  }
  // a sprite's silhouette in one flat colour: white for hit flashes, blue for Sayu's blessing
  const flats = { '#fff': new WeakMap(), '#7fd0ff': new WeakMap() };
  function flat(src, col) {
    const m = flats[col];
    if (!m.has(src)) { const [c, x] = canvas(src.width, src.height); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); c.res = src.res; m.set(src, c); }
    return m.get(src);
  }
  // an enemy's painted portrait, if their sheet has one (a canvas, drawn smoothly), else null
  function portrait(id) {
    id = (D.ENEMIES[id] && D.ENEMIES[id].sprite) || id;
    const k = 'enemy_' + id + '_portrait', im = img[k];
    if (!im || !im.width) return null;
    if (!sprites[k]) { const [c, x] = canvas(im.width, im.height); x.imageSmoothingEnabled = true; x.drawImage(im, 0, 0); c.res = 2; sprites[k] = c; }
    return sprites[k];
  }
  const white = (src) => flat(src, '#fff');
  const tint = (src) => flat(src, '#7fd0ff');

  // ---------------------------------------------------------------- backdrops (384x216)
  const W = 384, H = 216;
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const SCENES = {
    title: { sky: ['#0d0b17', '#1a1430', '#2b1c3d', '#46243f'], glow: '#ff5a5a', wins: ['#f2c46b', '#ff7a59'], ground: '#17121c', seed: 3 },
    alley: { sky: ['#0b0d16', '#141a2a', '#1f2338', '#2c2a3e'], glow: '#f2a65a', wins: ['#f2c46b', '#e0995a'], ground: '#1b1a20', seed: 11, walls: '#3b2a2a' },
    neon: { sky: ['#0b0818', '#1b0f2e', '#2e1442', '#4a1a4f'], glow: '#ff3fa4', wins: ['#3ff0ff', '#ff3fa4', '#c86bff'], ground: '#1a1022', seed: 21, neon: true },
    docks: { sky: ['#070d14', '#0e1a26', '#16283a', '#22384c'], glow: '#7fb6d6', wins: ['#d9e7a0', '#f2c46b'], ground: '#1a1e22', seed: 31, water: true },
    oldtown: { sky: ['#0c0a0a', '#1a1414', '#2a1d1a', '#3a2620'], glow: '#d6823a', wins: ['#f2b25a', '#c46a3a'], ground: '#1d1715', seed: 41, walls: '#4a3428' },
    tower: { sky: ['#060a14', '#0c1630', '#14244a', '#1f3566'], glow: '#7fd0ff', wins: ['#bfe8ff', '#7fd0ff', '#f2f2f2'], ground: '#121722', seed: 51, tall: true },
  };
  function scene(name) {
    return memo('S' + name, () => {
      const [c, x] = canvas(W, H);
      if (name === 'room') return room(c, x);
      const s = SCENES[name] || SCENES.alley, r = rng(s.seed);
      // sky bands
      s.sky.forEach((col, i) => { x.fillStyle = col; x.fillRect(0, (i * 120) / s.sky.length, W, 120 / s.sky.length + 1); });
      for (let i = 0; i < 60; i++) { x.fillStyle = r() < 0.2 ? '#fff' : '#8d8fb0'; x.fillRect(r() * W | 0, r() * 70 | 0, 1, 1); }
      x.fillStyle = '#f1e6c8'; x.beginPath(); x.arc(310, 34, 12, 0, 7); x.fill(); x.fillStyle = s.sky[0]; x.beginPath(); x.arc(315, 30, 11, 0, 7); x.fill();
      // three skyline layers
      [[0.35, 40, 85, 0.5], [0.6, 25, 100, 0.75], [1, 18, 112, 1]].forEach(([shade, minW, base, wl], li) => {
        let px = -10;
        while (px < W) {
          const bw = minW + (r() * 30 | 0), bh = (s.tall ? 40 : 15) + r() * (s.tall ? 110 : 55) * (li === 2 ? 0.8 : 1);
          const top = base - bh;
          x.fillStyle = mix(s.sky[1], '#000000', 0.25 + li * 0.25); x.fillRect(px, top, bw, 140);
          if (r() < 0.3) { x.fillRect(px + bw / 2 - 1, top - 8, 2, 8); }
          for (let wy = top + 4; wy < base + 20; wy += 6) for (let wx = px + 3; wx < px + bw - 3; wx += 5) {
            if (r() < 0.22 * wl) { x.fillStyle = s.wins[r() * s.wins.length | 0]; x.globalAlpha = 0.45 + li * 0.25; x.fillRect(wx, wy, 2, 3); x.globalAlpha = 1; }
          }
          px += bw + (r() * 6 | 0);
        }
      });
      // ground plane with perspective
      const gy = 128;
      x.fillStyle = s.ground; x.fillRect(0, gy, W, H - gy);
      if (s.water) {
        x.fillStyle = '#0c1a28'; x.fillRect(0, gy, W, 26);
        for (let i = 0; i < 90; i++) { x.fillStyle = r() < 0.5 ? s.wins[0] : '#2a4a66'; x.globalAlpha = 0.5; x.fillRect(r() * W | 0, gy + 2 + (r() * 22 | 0), 3 + (r() * 6 | 0), 1); }
        x.globalAlpha = 1; x.fillStyle = '#3a3530'; x.fillRect(0, gy + 26, W, 3);
        crates(x, r, 20, gy + 10); crates(x, r, 300, gy + 12);
        x.fillStyle = '#2a2f36'; x.fillRect(60, 20, 4, 110); x.fillRect(40, 20, 90, 4); x.fillRect(118, 24, 1, 40);
      }
      x.fillStyle = mix(s.ground, '#ffffff', 0.06);
      for (let i = 0; i < 9; i++) { const yy = gy + 4 + i * i * 1.1; x.fillRect(0, yy | 0, W, 1); }
      x.fillStyle = mix(s.ground, '#ffffff', 0.1);
      for (let i = -8; i <= 8; i++) { x.beginPath(); x.moveTo(W / 2 + i * 6, gy); x.lineTo(W / 2 + i * 60, H); x.lineTo(W / 2 + i * 60 + 1, H); x.lineTo(W / 2 + i * 6 + 1, gy); x.fill(); }
      // side walls for narrow streets
      if (s.walls) {
        [[0, 1], [W, -1]].forEach(([ex, d]) => {
          x.fillStyle = s.walls; x.beginPath(); x.moveTo(ex, 0); x.lineTo(ex + d * 70, 20); x.lineTo(ex + d * 70, gy + 6); x.lineTo(ex, H); x.fill();
          x.fillStyle = mix(s.walls, '#000000', 0.35);
          for (let by = 24; by < gy; by += 6) for (let bx = 4 + (by % 12 ? 0 : 6); bx < 66; bx += 12) x.fillRect(ex + d * bx - (d < 0 ? 8 : 0), by + bx * 0.05, 8, 1);
        });
        x.fillStyle = '#2a3a2a'; x.fillRect(300, gy - 2, 46, 26); x.fillStyle = '#1e2a1e'; x.fillRect(298, gy - 6, 50, 5);
      }
      if (s.neon) {
        [[40, 40, '#ff3fa4', 46], [250, 52, '#3ff0ff', 60], [150, 64, '#c86bff', 36]].forEach(([nx, ny, col, nw]) => {
          x.fillStyle = col; x.globalAlpha = 0.18; x.fillRect(nx - 6, ny - 6, nw + 12, 22); x.globalAlpha = 1;
          x.strokeStyle = col; x.lineWidth = 2; x.strokeRect(nx, ny, nw, 10); x.fillRect(nx + 6, ny + 4, nw - 12, 2);
        });
      }
      // street lamp + glow
      [[96, gy - 2], [292, gy - 2]].forEach(([lx, ly], i) => {
        if (s.water && i === 0) return;
        x.fillStyle = '#18161c'; x.fillRect(lx, ly - 80, 3, 80); x.fillRect(lx - 8, ly - 80, 12, 3);
        const g = x.createRadialGradient(lx - 6, ly - 76, 1, lx - 6, ly - 50, 60); g.addColorStop(0, s.glow + 'aa'); g.addColorStop(1, s.glow + '00');
        x.fillStyle = g; x.fillRect(lx - 70, ly - 80, 130, 110);
        x.fillStyle = '#fff3c4'; x.fillRect(lx - 8, ly - 77, 6, 2);
      });
      // vignette
      const v = x.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 240); v.addColorStop(0, '#00000000'); v.addColorStop(1, '#000000aa');
      x.fillStyle = v; x.fillRect(0, 0, W, H);
      return c;
    });
  }
  function crates(x, r, cx, cy) {
    for (let i = 0; i < 4; i++) { const w = 18, h = 12, X = cx + (i % 2) * 20, Y = cy - (i > 1 ? 12 : 0); x.fillStyle = ['#5a3d2a', '#2f4a5a', '#5a2a2a'][i % 3]; x.fillRect(X, Y, w, h); x.fillStyle = '#00000055'; x.fillRect(X, Y + h - 2, w, 2); x.fillRect(X + 8, Y, 1, h); }
  }
  function mix(a, b, t) { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

  function room(c, x) {
    x.fillStyle = '#2a2233'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#332a3e'; for (let i = 0; i < W; i += 16) x.fillRect(i, 0, 8, 150);
    x.fillStyle = '#3d2c26'; x.fillRect(0, 150, W, H - 150);
    x.fillStyle = '#4a362e'; for (let i = 0; i < 6; i++) x.fillRect(0, 154 + i * 11, W, 1);
    // window with city
    x.fillStyle = '#120f1e'; x.fillRect(220, 24, 120, 80);
    const r = rng(7);
    for (let i = 0; i < 10; i++) { const bx = 222 + i * 12, bh = 20 + r() * 40; x.fillStyle = '#1d1830'; x.fillRect(bx, 104 - bh, 11, bh); for (let k = 0; k < 6; k++) if (r() < 0.5) { x.fillStyle = '#f2c46b'; x.fillRect(bx + 2 + (r() * 7 | 0), 104 - bh + 3 + (r() * (bh - 6) | 0), 2, 2); } }
    x.fillStyle = '#5a4436'; x.fillRect(216, 20, 128, 4); x.fillRect(216, 104, 128, 5); x.fillRect(216, 20, 4, 88); x.fillRect(340, 20, 4, 88); x.fillRect(278, 20, 3, 88);
    // posters
    [['#a33', 30, 30], ['#38a', 70, 40], ['#d9a23a', 150, 28]].forEach(([col, px, py]) => { x.fillStyle = col; x.fillRect(px, py, 26, 36); x.fillStyle = '#0006'; x.fillRect(px + 4, py + 6, 18, 2); x.fillRect(px + 6, py + 12, 14, 16); });
    // bed
    x.fillStyle = '#4b3a55'; x.fillRect(10, 126, 130, 34); x.fillStyle = '#6a5878'; x.fillRect(10, 120, 130, 10); x.fillStyle = '#d8d0c4'; x.fillRect(14, 112, 30, 12); x.fillStyle = '#2a1f28'; x.fillRect(10, 160, 4, 10); x.fillRect(136, 160, 4, 10);
    // desk + lamp
    x.fillStyle = '#5a4030'; x.fillRect(260, 128, 110, 8); x.fillRect(264, 136, 6, 32); x.fillRect(360, 136, 6, 32);
    x.fillStyle = '#1a1a1a'; x.fillRect(290, 108, 30, 20); x.fillStyle = '#4bd'; x.fillRect(292, 110, 26, 14);
    const g = x.createRadialGradient(345, 110, 2, 345, 120, 70); g.addColorStop(0, '#ffd27a88'); g.addColorStop(1, '#ffd27a00'); x.fillStyle = g; x.fillRect(270, 50, 114, 130);
    x.fillStyle = '#222'; x.fillRect(343, 104, 3, 24); x.fillStyle = '#d9a23a'; x.fillRect(336, 100, 14, 6);
    return c;
  }

  // weapon icon (menus) and its swing frame (drawn over the target when it lands)
  // (a weapon with .sprite borrows another's pictures: the blessed blades)
  const weapon = (id, swing) => img['w_' + ((D.WEAPONS[id] && D.WEAPONS[id].sprite) || id) + (swing ? '_swing' : '')];
  return { load, get, url, hero, face, flip, enemy, portrait, white, tint, scene, weapon, img, W, H, dress, heroSheet };
})();
