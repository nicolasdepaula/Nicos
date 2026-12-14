// Sprite loading, colour swaps and composition of the hero from the reference-atlas
// layers; procedural pixel backdrops for locations.
//
// Composites are built on a shared fine grid ("HD") so layers drawn at different pixel
// densities line up: portrait = face kit x1; street = outfit figure x3 + face-kit head x1;
// combat = outfit x4 + hair x3 + mask x2. Each composite carries .res, the grid cells per
// pixel of its base art, so the screen can size it like the base art.
PV.art = (() => {
  const D = PV.data, C = D.CHAR, M = window.PV_ART;
  const img = {};
  const names = [];
  const HP = (n) => [n, `assets/hero/${n}.png`];
  Object.keys(D.ENEMIES).forEach((k) => names.push(['enemy_' + k, 'assets/enemies/' + k + '.png']));
  names.push(HP('face_base'));
  'MF'.split('').forEach((g) => { for (let i = 1; i <= 4; i++) names.push(HP(`face_eye${i}_${g}`), HP(`face_mouth${i}_${g}`)); });
  C.hairs.forEach((h) => names.push(HP('hair_' + h.id), HP('chead_' + h.id)));
  C.bodies.forEach((b) => names.push(HP('body_' + b.id)));
  'MF'.split('').forEach((g) => { for (let o = 1; o <= 9; o++) names.push(HP(`street_${g}${o}`), HP(`outfit_${g}${o}`)); });
  for (let o = 1; o <= 9; o++) names.push(HP('combat_' + o));
  C.masks.forEach((m) => { if (m.id) names.push(HP('maskp_' + m.id), HP('maskc_' + m.id), HP('maskicon_' + m.id)); });

  function load(onProgress) {
    let done = 0;
    return Promise.all(names.map(([k, src]) => new Promise((res) => {
      const im = new Image();
      im.onload = im.onerror = () => { img[k] = im; onProgress && onProgress(++done, names.length); res(); };
      im.src = src;
    })));
  }

  // ---------------------------------------------------------------- colour helpers
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const css = (a) => `rgb(${a.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(',')})`;
  const lum = (r, g, b) => r * 0.3 + g * 0.5 + b * 0.2;
  const REF = { skin: hex(M.ref.skin), hair: hex(M.ref.hair), eye: hex(M.ref.eye) };
  const isSkin = (r, g, b) => r > 170 && g > 110 && r - b > 60 && g - b > 25 && g < 225;

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }

  // a tone (luminance ratio f against the reference) of colour t; above 1 it fades to white
  const tone = (t, f) => (f <= 1 ? t.map((v) => v * f) : t.map((v) => v + (255 - v) * Math.min(1, (f - 1) * 0.7)));
  // kind: 'skin' recolours skin only; 'hair' recolours every hair tone (skin bits: skin);
  // 'eye' recolours the iris only
  function tint(src, kind, K) {
    const [c, x] = canvas(src.width, src.height);
    x.drawImage(src, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    const sk = hex(K.skin), hr = hex(K.hair), ey = hex(K.eye);
    const hrL = lum(...REF.hair), eyL = lum(...REF.eye);
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      const flag = p[i + 3];
      const r = p[i], g = p[i + 1], b = p[i + 2], L = lum(r, g, b);
      let out = null;
      // hair layers flag their skin pixels with alpha 254; elsewhere skin is told by colour
      if (kind === 'hair' ? flag === 254 : isSkin(r, g, b)) { if (kind !== 'eye') out = [r * sk[0] / REF.skin[0], g * sk[1] / REF.skin[1], b * sk[2] / REF.skin[2]]; }
      else if (kind === 'hair' && L >= 40) out = tone(hr, L / hrL);
      else if (kind === 'eye' && L >= 40 && L < 200 && r < 200) out = tone(ey, L / eyL);
      if (out) { p[i] = Math.min(255, out[0]); p[i + 1] = Math.min(255, out[1]); p[i + 2] = Math.min(255, out[2]); }
    }
    x.putImageData(d, 0, 0);
    return c;
  }

  const cache = new Map();
  const memo = (key, fn) => { if (!cache.has(key)) { if (cache.size > 300) cache.clear(); cache.set(key, fn()); } return cache.get(key); };
  const look = (L) => {
    const body = C.bodies[L.body] || C.bodies[0], mask = (C.masks[L.mask || 0] || C.masks[0]).id;
    return {
      body, g: body.g, skin: C.skins[L.skin].c, hair: C.hairColors[L.hairColor].c, hairId: C.hairs[L.hair].id, mask,
      hides: M.hidesHair.includes(mask), eye: C.eyeColors[(L.eyeColor || 0) % C.eyeColors.length].c,
      eyes: ((L.eyes || 0) % 4) + 1, mouth: ((L.mouth || 0) % 4) + 1, outfit: (L.outfit % 9) + 1,
    };
  };

  // ---------------------------------------------------------------- portrait (face kit)
  const PP = { l: 18, r: 6, t: 10, b: 4 };
  function head(L) {
    const K = look(L);
    return memo('H' + JSON.stringify(L), () => {
      const F = M.face, [c, x] = canvas(F.w + PP.l + PP.r, F.h + PP.t + PP.b);
      const at = (im, ox, oy) => x.drawImage(im, PP.l + ox, PP.t + oy);
      let skull = tint(img.face_base, 'skin', K);
      if (!K.hides) {
        // above the brows the head is the hairstyle's own outline: the face kit's skull top
        // shows only where the hair covers it
        const o = M.hair[K.hairId], hair = img['hair_' + K.hairId];
        // (only above the hair's top edge, column by column: forehead under a fringe stays)
        const [hk, hx] = canvas(F.w, F.h);
        hx.drawImage(hair, o[0], o[1]);
        const hd = hx.getImageData(0, 0, F.w, F.h).data;
        const [mk, mx] = canvas(F.w, F.h);
        for (let col = 0; col < F.w; col++) {
          let r = 0;
          while (r < F.clipRow && !hd[(r * F.w + col) * 4 + 3]) r++;
          mx.fillRect(col, r === F.clipRow ? 0 : r, 1, F.h);
        }
        const [sk, sx] = canvas(F.w, F.h);
        sx.drawImage(skull, 0, 0);
        sx.globalCompositeOperation = 'destination-in';
        sx.drawImage(mk, 0, 0);
        skull = sk;
      }
      at(skull, 0, 0);
      at(tint(img[`face_eye${K.eyes}_${K.g}`], 'eye', K), 0, 0);
      at(img[`face_mouth${K.mouth}_${K.g}`], 0, 0);
      if (!K.hides) { const o = M.hair[K.hairId]; at(tint(img['hair_' + K.hairId], 'hair', K), o[0], o[1]); }
      if (K.mask) { const o = M.maskp[K.mask]; at(img['maskp_' + K.mask], o[0], o[1]); }
      c.res = 1; c.chin = [PP.l + F.chin[0], PP.t + F.chin[1]];
      return c;
    });
  }
  const portrait = (L) => head(L);

  // ---------------------------------------------------------------- street (front) figure
  function front(L) {
    const K = look(L);
    return memo('F' + JSON.stringify(L), () => {
      const key = K.g + K.outfit, a = M.street[key], R = 3, sx = K.body.sx;
      const body = tint(img['street_' + key], 'skin', K), hd = head(L);
      const bw = Math.round(body.width * R * sx), bh = body.height * R;
      const ax = Math.round(a[0] * R * sx + R / 2), ay = (a[1] + 1) * R;
      const hx = ax - hd.chin[0], hy = ay - hd.chin[1] + 2;
      const left = Math.min(0, hx), top = Math.min(0, hy);
      const W = Math.max(bw, hx + hd.width) - left, H = Math.max(bh, hy + hd.height) - top;
      const [c, x] = canvas(W, H);
      x.drawImage(body, -left, -top, bw, bh);
      x.drawImage(hd, hx - left, hy - top);
      c.res = R;
      return c;
    });
  }

  // ---------------------------------------------------------------- combat (rear) figure
  function back(L) {
    const K = look(L);
    return memo('B' + JSON.stringify(L), () => {
      const o = K.outfit, a = M.combat[o], R = 4, sx = K.body.sx;
      const body = tint(img['combat_' + o], 'skin', K);
      const bw = Math.round(body.width * R * sx), bh = body.height * R;
      const gx = a[0] * R * sx, gy = a[1] * R; // reference head grid, in HD
      const hid = K.hides ? 'M5' : K.hairId, ho = M.chead[hid], hi = tint(img['chead_' + hid], 'hair', K);
      const layers = [[body, 0, 0, bw, bh], [hi, gx + ho[0], gy + ho[1], hi.width * 3, hi.height * 3]];
      if (K.mask) { const mo = M.maskc[K.mask], mi = img['maskc_' + K.mask]; layers.push([mi, gx + mo[0] * sx, gy + mo[1], mi.width * mo[2] * sx, mi.height * mo[2]]); }
      const left = Math.min(0, ...layers.map((l) => l[1])), top = Math.min(0, ...layers.map((l) => l[2]));
      const W = Math.max(...layers.map((l) => l[1] + l[3])) - left, H = Math.max(...layers.map((l) => l[2] + l[4])) - top;
      const [c, x] = canvas(Math.round(W), Math.round(H));
      layers.forEach(([im, lx, ly, w, h]) => x.drawImage(im, Math.round(lx - left), Math.round(ly - top), w, h));
      c.res = R; c.footY = (bh - top) / R; c.bodyX = -left / R; c.bodyW = bw / R;
      return c;
    });
  }

  // creator thumbnails for one eye or mouth layer: the face kit around it, cropped
  function feature(L, kind, i) {
    const K = look({ ...L, mask: 0, [kind]: i });
    return memo(`T${kind}${i}${K.g}${K.skin}${K.eye}`, () => {
      const box = kind === 'eyes' ? [17, 18, 40, 20] : [24, 40, 28, 14];
      const [c, x] = canvas(box[2], box[3]);
      x.drawImage(tint(img.face_base, 'skin', K), -box[0], -box[1]);
      x.drawImage(kind === 'eyes' ? tint(img[`face_eye${K.eyes}_${K.g}`], 'eye', K) : img[`face_mouth${K.mouth}_${K.g}`], -box[0], -box[1]);
      return c.toDataURL();
    });
  }

  function enemy(id) { return img['enemy_' + id]; }
  const whites = new WeakMap();
  function white(src) {
    if (!whites.has(src)) { const [c, x] = canvas(src.width, src.height); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); c.res = src.res; whites.set(src, c); }
    return whites.get(src);
  }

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

  return { load, portrait, feature, front, back, enemy, white, scene, img, W, H };
})();
