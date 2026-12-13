// Pixel Vigilante: screens, menus, adventure loop and turn-based combat.
{
  const D = PV.data, A = PV.art, C = D.CHAR;
  const $ = (s, el = document) => el.querySelector(s);
  const scr = $('#screen'), hud = $('#hud');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const KEY = 'pixel-vigilante-v1';

  let S = null; // save state

  // ------------------------------------------------------------------ sound (tiny synth blips)
  let actx = null, muted = false;
  function sfx(kind) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      const set = { blip: ['square', 660, 0.04, 0.05], hit: ['sawtooth', 140, 0.12, 0.12], miss: ['triangle', 320, 0.1, 0.06], crit: ['square', 90, 0.2, 0.16], hurt: ['sawtooth', 90, 0.18, 0.14], up: ['square', 520, 0.3, 0.07] }[kind];
      o.type = set[0]; o.frequency.setValueAtTime(set[1], t);
      o.frequency.exponentialRampToValueAtTime(kind === 'up' ? set[1] * 2 : set[1] * 0.5, t + set[2]);
      g.gain.setValueAtTime(set[3], t); g.gain.exponentialRampToValueAtTime(0.001, t + set[2]);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + set[2]);
    } catch (e) { /* audio is optional */ }
  }

  // ------------------------------------------------------------------ save / stats
  function newState(name, look, motive) {
    const s = {
      v: 1, name, look, motive, lvl: 1, xp: 0, cash: 15, night: 1, time: 5, justice: 0, kos: 0,
      base: { maxHp: 40, maxSp: 12, str: 6, def: 3, agi: 5 },
      items: { bandage: 2, energy: 1 }, weapon: 'fists', owned: ['fists'],
      districts: D.DISTRICTS.map(() => ({ prog: 0, cleared: false })), finalDone: false,
    };
    const b = C.motives[motive].bonus;
    Object.keys(b).forEach((k) => (s.base[k] += b[k]));
    s.hp = s.base.maxHp; s.sp = s.base.maxSp;
    return s;
  }
  const stat = (k) => S.base[k] + (k === 'def' ? D.WEAPONS[S.weapon].def || 0 : 0);
  const xpNext = () => Math.round(25 * S.lvl ** 1.6);
  const rank = () => D.RANKS.filter(([n]) => S.justice >= n).pop()[1];
  const moves = () => Object.entries(D.MOVES).filter(([, m]) => m.lvl <= S.lvl);
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage may be blocked */ } }
  function loadSave() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (!s || s.v !== 1) return null;
      // looks saved before the atlas art: 8 eye / mouth styles and 6 eye colours became 4 / 4 / 5
      const L = s.look; L.eyes = (L.eyes || 0) % 4; L.mouth = (L.mouth || 0) % 4; L.eyeColor = Math.min(L.eyeColor || 0, 4); L.mask = L.mask || 0;
      return s;
    } catch (e) { return null; }
  }

  // ------------------------------------------------------------------ stage (canvas + render loop)
  let stage = null; // {cv, ctx, ov, view}
  const view = { scene: 'title', hero: null, enemies: [], heroFx: {} };
  function makeStage(cls = '') {
    const wrap = document.createElement('div');
    wrap.className = 'stage box ' + cls;
    wrap.innerHTML = `<canvas width="${A.W}" height="${A.H}"></canvas><div class="ov"></div>`;
    const cv = wrap.querySelector('canvas'), ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    stage = { wrap, cv, ctx, ov: wrap.querySelector('.ov') };
    return wrap;
  }
  const rain = Array.from({ length: 70 }, () => [Math.random() * A.W, Math.random() * A.H, 3 + Math.random() * 3]);
  // The canvas is rendered at the screen's real (device) resolution. Plain sprites are drawn
  // at a whole number of device pixels per art pixel and at integer positions. Hero composites
  // are finer grids (.res cells per art pixel) and are scaled smoothly to the same size.
  let DPU = 1; // device pixels per logical stage unit
  const q = (sc) => Math.max(1, Math.round(sc * DPU)) / DPU; // snap a sprite scale to whole device pixels
  const scaleOf = (im, sc) => (im.res > 1 ? sc / im.res : q(sc)); // logical units per image pixel
  function blit(x, im, lx, ly, sc) {
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (im.res > 1) {
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(im, Math.round(lx * DPU), Math.round(ly * DPU), Math.round(im.width * sc * DPU), Math.round(im.height * sc * DPU));
      x.imageSmoothingEnabled = false;
    } else {
      const P = Math.round(sc * DPU);
      x.drawImage(im, Math.round(lx * DPU), Math.round(ly * DPU), im.width * P, im.height * P);
    }
    x.setTransform(DPU, 0, 0, DPU, 0, 0);
  }
  function fitCanvas() {
    const cv = stage.cv, r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const w = Math.max(A.W, Math.round(r.width * dpr)), h = Math.round((w * A.H) / A.W);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; stage.ctx.imageSmoothingEnabled = false; }
    DPU = w / A.W;
  }
  function frame(t) {
    requestAnimationFrame(frame);
    if (!stage || !document.body.contains(stage.cv)) return;
    fitCanvas();
    const x = stage.ctx, W = A.W, H = A.H;
    x.setTransform(DPU, 0, 0, DPU, 0, 0); x.imageSmoothingEnabled = false;
    x.globalAlpha = 1;
    x.drawImage(A.scene(view.scene), 0, 0);
    // enemies
    view.enemies.forEach((e, i) => {
      const im = A.enemy(e.id); if (!im) return;
      const fx = e.fx, sc = q(e.boss ? 2.3 : 2), w = im.width * sc, h = im.height * sc;
      let ex = e.x - w / 2, ey = view.base - h + Math.round(Math.sin(t / 380 + i) * 1.2);
      if (fx.shake > t) ex += Math.sin(t / 20) * 4;
      if (fx.lunge > t) { const k = (fx.lunge - t) / 300; ey += Math.sin(k * Math.PI) * 14; }
      if (e.hp <= 0) { const a = (e.fadeAt - t) / 600; if (a <= 0) return; x.globalAlpha = a; }
      x.fillStyle = '#0008'; x.beginPath(); x.ellipse(e.x, view.base + 2, w * 0.35, 5, 0, 0, 7); x.fill();
      blit(x, im, ex, ey, sc);
      if (fx.flash > t) { x.globalAlpha = 0.85; blit(x, A.white(im), ex, ey, sc); }
      x.globalAlpha = 1;
      e.box = { x: e.x, y: ey };
    });
    // hero
    if (view.hero === 'back') {
      const im = A.back(S.look), sc = scaleOf(im, 1.95), fx = view.heroFx, u = sc * im.res;
      let hx = 6 - im.bodyX * u * 0.3, hy = H - im.footY * u + 40 + Math.round(Math.sin(t / 420) * 1.5);
      if (fx.lunge > t) { const k = Math.sin(((fx.lunge - t) / 320) * Math.PI); hx += k * 26; hy -= k * 18; }
      if (fx.shake > t) hx += Math.sin(t / 18) * 5;
      blit(x, im, hx, hy, sc);
      if (fx.flash > t) { x.globalAlpha = 0.7; blit(x, A.white(im), hx, hy, sc); x.globalAlpha = 1; }
    } else if (view.hero === 'front') {
      const im = A.front(S.look), sc = scaleOf(im, 1.45);
      x.fillStyle = '#0008'; x.beginPath(); x.ellipse(view.heroX, 200, 26, 5, 0, 0, 7); x.fill();
      blit(x, im, view.heroX - (im.width * sc) / 2, 200 - im.height * sc + Math.round(Math.sin(t / 500)), sc);
    }
    // rain
    if (view.scene !== 'room') {
      x.strokeStyle = '#9fb4d855'; x.lineWidth = 1; x.beginPath();
      rain.forEach((r) => { r[1] += r[2]; r[0] -= r[2] * 0.25; if (r[1] > H) { r[1] = -5; r[0] = Math.random() * (W + 40); } x.moveTo(r[0], r[1]); x.lineTo(r[0] + 1.5, r[1] - 6); });
      x.stroke();
    }
    if (view.flash > t) { x.fillStyle = '#c8423c55'; x.fillRect(0, 0, W, H); }
    updateTags();
  }
  requestAnimationFrame(frame);

  // copy a sprite into a canvas `cssH` CSS px tall, sized in CSS to match exactly. Plain art
  // gets a whole number of device pixels per art pixel; finer composites (.res) and anything
  // drawn smaller than 1:1 are scaled smoothly.
  function pixelCanvas(c, src, cssH) {
    const dpr = window.devicePixelRatio || 1;
    let k = (cssH * dpr) / src.height;
    const smooth = src.res > 1 || k < 1;
    if (!smooth) k = Math.max(1, Math.floor(k + 0.2)); // never much past the room given
    c.width = Math.round(src.width * k); c.height = Math.round(src.height * k);
    c.style.width = c.width / dpr + 'px'; c.style.height = c.height / dpr + 'px';
    const x = c.getContext('2d'); x.imageSmoothingEnabled = smooth; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
  }

  // ------------------------------------------------------------------ layout helpers
  function gameLayout() {
    scr.innerHTML = '';
    scr.append(makeStage());
    const p = document.createElement('div');
    p.className = 'panel';
    p.innerHTML = '<div class="log box"></div><div class="menu box"></div>';
    scr.append(p);
    drawHud();
  }
  function log(html, clear) {
    const el = $('.log'); if (!el) return;
    if (clear) el.innerHTML = '';
    el.insertAdjacentHTML('beforeend', `<p>${html}</p>`);
    while (el.children.length > 40) el.firstChild.remove();
    el.scrollTop = el.scrollHeight;
  }
  // items: [{label, sub, on, disabled, help, back}]
  function menu(title, items) {
    const el = $('.menu');
    el.innerHTML = (title ? `<h3>${esc(title)}</h3>` : '') + items.map((it, i) =>
      `<button data-i="${i}" ${it.disabled ? 'disabled' : ''} ${it.back ? 'data-back' : ''}><span>${esc(it.label)}</span>${it.sub !== undefined ? `<small>${esc(it.sub)}</small>` : ''}</button>`).join('') + '<div class="help"></div>';
    const help = el.querySelector('.help');
    el.querySelectorAll('button').forEach((b) => {
      const it = items[+b.dataset.i];
      const show = () => { help.textContent = it.help || ''; it.hover && it.hover(); };
      b.addEventListener('focus', show); b.addEventListener('mouseenter', show);
      b.addEventListener('click', () => { if (it.disabled) return; sfx('blip'); it.on(); });
    });
    const first = el.querySelector('button:not([disabled])');
    first && first.focus({ preventScroll: true });
  }
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    const btns = [...document.querySelectorAll('.menu button:not([disabled])')];
    if (!btns.length) return;
    const i = btns.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const n = i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length;
      btns[n].focus();
    } else if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'x') {
      const b = document.querySelector('.menu button[data-back]'); if (b) { e.preventDefault(); b.click(); }
    } else if ((e.key === 'z') && i >= 0) btns[i].click();
  });

  function bar(v, max, c) { return `<div class="bar" style="--v:${clamp((v / max) * 100, 0, 100)}%;--c:${c}"><i></i></div>`; }
  function drawHud() {
    if (!S) { hud.hidden = true; return; }
    hud.hidden = false; hud.className = 'box';
    hud.innerHTML = `<canvas width="1" height="1"></canvas>
      <div class="who"><h2>${esc(S.name)}</h2><span>Lv ${S.lvl} · ${esc(rank())} · Night ${S.night}</span></div>
      <div class="bars"><span>HP</span>${bar(S.hp, stat('maxHp'), 'var(--hp)')}<span>${S.hp}/${stat('maxHp')}</span>
      <span>SP</span>${bar(S.sp, stat('maxSp'), 'var(--sp)')}<span>${S.sp}/${stat('maxSp')}</span>
      <span>XP</span>${bar(S.xp, xpNext(), 'var(--gold)')}<span>${S.xp}/${xpNext()}</span></div>
      <div class="money"><b>$${S.cash}</b><br>${'◆'.repeat(S.time)}${'◇'.repeat(Math.max(0, 5 - S.time))}</div>`;
    pixelCanvas(hud.querySelector('canvas'), A.portrait(S.look), 54);
  }

  // ------------------------------------------------------------------ title
  function title() {
    S = null; drawHud();
    scr.innerHTML = '';
    const st = makeStage('title');
    st.insertAdjacentHTML('beforeend', `<div class="logo"><h1>PIXEL VIGILANTE</h1><p>The city stopped protecting you. So you stopped waiting.</p></div><div class="menu box"></div>`);
    scr.append(st);
    Object.assign(view, { scene: 'title', hero: null, enemies: [] });
    const saved = loadSave();
    menu('', [
      { label: 'Continue', sub: saved ? `${saved.name} · Lv ${saved.lvl}` : '', disabled: !saved, on: () => { S = saved; hub(); } },
      { label: 'New game', on: () => creator() },
      { label: muted ? 'Sound: off' : 'Sound: on', on: () => { muted = !muted; title(); } },
    ]);
  }

  // ------------------------------------------------------------------ character creator
  function creator(edit) {
    let L = edit ? { ...S.look } : { body: 1, skin: 1, hair: 0, hairColor: 1, eyes: 0, eyeColor: 0, mouth: 0, outfit: 0, mask: 0 };
    let name = edit ? S.name : 'Kai', motive = edit ? S.motive : 0;
    scr.innerHTML = `<div class="cc">
      <section class="preview box"><h2>${edit ? 'Mirror' : 'Who are you?'}</h2>
        <div class="figs"><figure><canvas class="portrait"></canvas>Face</figure><figure><canvas class="fr"></canvas>Street</figure><figure><canvas class="bk"></canvas>Fight</figure></div>
        <p style="margin:0;color:var(--dim);font-size:18px" class="sum"></p>
      </section>
      <section class="opts box"></section></div>`;
    const opts = $('.opts');
    const g = () => C.bodies[L.body].g;
    const rows = [
      ['Body', 'body', () => C.bodies.map((b) => [`<img class="tall" src="assets/hero/body_${b.id}.png" alt="">`, `${b.id} ${b.name}`])],
      ['Skin', 'skin', () => C.skins.map((s) => [`<span class="sw" style="background:${s.c}"></span>`, `${s.id} ${s.name}`])],
      ['Hair', 'hair', () => C.hairs.map((h, i) => [`<img class="hair" src="${hairThumb(i)}" alt="">`, `${h.id} ${h.name}`])],
      ['Hair colour', 'hairColor', () => C.hairColors.map((s) => [`<span class="sw" style="background:${s.c}"></span>`, `${s.id} ${s.name}`])],
      ['Eyes', 'eyes', () => C.eyes.map((e, i) => [`<img class="px eye" src="${A.feature(L, 'eyes', i)}" alt="">`, e.name])],
      ['Eye colour', 'eyeColor', () => C.eyeColors.map((s) => [`<span class="sw" style="background:${s.c}"></span>`, `${s.id} ${s.name}`])],
      ['Mouth', 'mouth', () => C.mouths.map((m, i) => [`<img class="px mouth" src="${A.feature(L, 'mouth', i)}" alt="">`, m.name])],
      ['Outfit', 'outfit', () => C.outfits.map((o, i) => [`<img class="tall" src="assets/hero/outfit_${g()}${i + 1}.png" alt="">`, `${i + 1}. ${o}`])],
      ['Mask', 'mask', () => C.masks.map((m) => [m.id ? `<img src="assets/hero/maskicon_${m.id}.png" alt="">` : '<span class="none">—</span>', m.name])],
    ];
    const hairThumb = (i) => A.portrait({ ...L, hair: i, mask: 0 }).toDataURL();
    function render() {
      opts.innerHTML = (edit ? '' : `<div class="row"><label for="nm">Name</label><input id="nm" maxlength="14" value="${esc(name)}"></div>`) +
        rows.map(([lab, key, list]) => `<div class="row"><label>${lab}</label><div class="strip" data-k="${key}">${list().map(([h, t], i) =>
          `<button class="${L[key] === i ? 'on' : ''}" data-v="${i}" title="${esc(t)}" aria-label="${esc(lab + ': ' + t)}">${h}</button>`).join('')}</div></div>`).join('') +
        (edit ? '' : `<div class="row"><label>Why</label><div class="motives">${C.motives.map((m, i) => `<button class="${motive === i ? 'on' : ''}" data-m="${i}"><b>${esc(m.name)}</b>${esc(m.txt)}</button>`).join('')}</div></div>`) +
        `<div class="actions"><button class="btn" id="rnd">Super random</button>${edit ? '<button class="btn" id="cancel">Cancel</button>' : '<button class="btn" id="back">Back</button>'}<button class="btn go" id="go">${edit ? 'Looks right' : 'Hit the streets'}</button></div>`;
      opts.querySelectorAll('.strip').forEach((s) => {
        s.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { L[s.dataset.k] = +b.dataset.v; sfx('blip'); refresh(s.dataset.k, b.dataset.v); }));
        const on = s.querySelector('.on'); on && on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        s.addEventListener('keydown', (e) => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          e.preventDefault();
          const n = s.children.length, k = s.dataset.k;
          L[k] = (L[k] + (e.key === 'ArrowRight' ? 1 : -1) + n) % n; refresh(k, L[k], true);
        });
      });
      opts.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { motive = +b.dataset.m; sfx('blip'); render(); }));
      const nm = $('#nm'); nm && nm.addEventListener('input', () => (name = nm.value));
      $('#rnd').onclick = () => {
        const f = Math.random() < 0.5, r = (n) => Math.floor(Math.random() * n);
        L = { body: (f ? 3 : 0) + r(3), skin: r(5), hair: Math.random() < 0.8 ? (f ? 5 : 0) + r(5) : r(10), hairColor: r(5), eyes: r(4), eyeColor: r(5), mouth: r(4), outfit: r(9), mask: Math.random() < 0.35 ? 1 + r(6) : 0 };
        sfx('up'); render();
      };
      $('#go').onclick = () => {
        if (edit) { S.look = L; save(); hub(); return; }
        name = (name || '').trim() || 'Kai';
        S = newState(name.slice(0, 14), L, motive); save(); intro();
      };
      const bk = $('#back') || $('#cancel'); bk.onclick = () => (edit ? hub() : title());
      draw();
    }
    function refresh(k, v, focus) {
      if (k === 'body') return render(); // outfit thumbnails change with body
      if (k === 'skin' || k === 'eyeColor' || k === 'hairColor') // eye/mouth thumbnails use these colours
        ['eyes', 'mouth'].forEach((f) => opts.querySelectorAll(`.strip[data-k="${f}"] img`).forEach((im, i) => (im.src = A.feature(L, f, i))));
      if (k !== 'outfit' && k !== 'mask' && k !== 'hair') // hair thumbnails show the current face
        opts.querySelectorAll('.strip[data-k="hair"] img').forEach((im, i) => (im.src = hairThumb(i)));
      const s = opts.querySelector(`.strip[data-k="${k}"]`);
      s.querySelectorAll('button').forEach((b) => b.classList.toggle('on', +b.dataset.v === +v));
      const on = s.querySelector('.on'); on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); focus && on.focus();
      draw();
    }
    function draw() {
      // previews at set heights in CSS px (face, street figure, fight pose), shrunk together
      // to fit side by side
      const figs = $('.figs'), room = (figs.clientWidth || 400) - 34; // minus padding, borders, gaps
      const items = [['.portrait', A.portrait(L), 120], ['.fr', A.front(L), 250], ['.bk', A.back(L), 215]];
      const wide = items.reduce((t, [, src, h]) => t + src.width / src.height * h, 0), f = Math.min(1, room / wide);
      items.forEach(([sel, src, h]) => pixelCanvas($(sel), src, Math.floor(h * f)));
      const K = (a, i) => a[i].name;
      $('.sum').textContent = `${C.bodies[L.body].id} ${K(C.bodies, L.body)} · ${K(C.skins, L.skin)} skin · ${K(C.hairColors, L.hairColor)} ${K(C.hairs, L.hair).toLowerCase()} · ${C.outfits[L.outfit]}${L.mask ? ' · ' + C.masks[L.mask].name.toLowerCase() : ''}`;
    }
    render();
  }

  // ------------------------------------------------------------------ hub (your room)
  function intro() {
    gameLayout();
    Object.assign(view, { scene: 'room', hero: 'front', heroX: 196, enemies: [] });
    log(`Night 1. Your room smells like instant noodles and rage.`, true);
    log(`${esc(C.motives[S.motive].name)}. Nobody did anything about it. <b>Tonight, you will.</b>`);
    log(`<u>Tip:</u> in a fight, pick a move, then <b>where</b> to hit. Head hurts most but misses often. Wreck their arms to weaken them, their legs to slow them.`);
    menu('', [{ label: 'Pull up the hood', on: hub }]);
  }

  function hub(msg) {
    if (!$('.log')) gameLayout(); else drawHud();
    Object.assign(view, { scene: 'room', hero: 'front', heroX: 196, enemies: [] });
    save();
    if (msg) log(msg);
    else log(`Your room. Night ${S.night}. ${S.time ? 'The city is still awake.' : 'It is almost dawn. Get some sleep.'}`);
    menu('Hideout', [
      { label: 'Patrol', sub: S.time ? `${S.time} actions left` : 'too late', disabled: !S.time, help: 'Head out into the city.', on: cityMap },
      { label: 'Sleep', sub: 'next night', help: 'Full HP and SP. The night counter goes up.', on: () => { S.night++; S.time = 5; S.hp = stat('maxHp'); S.sp = stat('maxSp'); hub(`You sleep like a stone. <b>Night ${S.night}</b> begins.`); } },
      { label: 'Corner store', help: 'Bandages, drinks, and a pawn shop in the back.', on: shop },
      { label: 'Backpack', help: 'Use items, change weapon.', on: () => bag(hub) },
      { label: 'Status & moves', on: status },
      { label: 'Mirror', help: 'Change your look.', on: () => creator(true) },
      { label: 'Save & quit', on: () => { save(); title(); } },
    ]);
  }

  function status() {
    log(`<b>${esc(S.name)}</b>, Lv ${S.lvl} ${esc(rank())}. STR ${stat('str')} · DEF ${stat('def')} · AGI ${stat('agi')} · Weapon: ${esc(D.WEAPONS[S.weapon].name)}. Justice ${S.justice}, ${S.kos} taken down.`, true);
    const ms = Object.entries(D.MOVES);
    menu('Moves', ms.map(([, m]) => ({
      label: m.name, sub: m.lvl > S.lvl ? `Lv ${m.lvl}` : m.sp > 0 ? `${m.sp} SP` : m.sp < 0 ? `+${-m.sp} SP` : 'free',
      disabled: false, help: m.txt + (m.acc ? ` Accuracy ${m.acc}%.` : ''), on: () => {},
    })).concat([{ label: 'Back', back: true, on: () => hub() }]));
  }

  function shop() {
    log('The night clerk doesn\'t look up from their phone. "Pawn stuff is in the back."', true);
    const list = Object.entries(D.ITEMS).map(([k, it]) => ({ label: it.name, sub: `$${it.price} · have ${S.items[k] || 0}`, disabled: S.cash < it.price, help: it.txt,
      on: () => { S.cash -= it.price; S.items[k] = (S.items[k] || 0) + 1; drawHud(); shop(); log(`Bought ${esc(it.name)}.`); } }));
    const wep = Object.entries(D.WEAPONS).filter(([k]) => k !== 'fists').map(([k, w]) => ({ label: w.name, sub: S.owned.includes(k) ? 'owned' : `$${w.price}`, disabled: S.owned.includes(k) || S.cash < w.price,
      help: `+${w.atk} attack${w.acc ? `, ${w.acc > 0 ? '+' : ''}${w.acc}% accuracy` : ''}${w.def ? `, +${w.def} DEF` : ''}.`,
      on: () => { S.cash -= w.price; S.owned.push(k); S.weapon = k; drawHud(); shop(); log(`You buy the ${esc(w.name)} and keep it within reach.`); } }));
    menu('Corner store', list.concat(wep, [{ label: 'Back', back: true, on: () => hub() }]));
  }

  function bag(back, inBattle) {
    const its = Object.entries(S.items).filter(([, n]) => n > 0);
    const list = its.map(([k, n]) => { const it = D.ITEMS[k]; return { label: it.name, sub: `x${n}`, help: it.txt, disabled: it.battle && !inBattle, on: () => inBattle ? inBattle(k) : useItem(k, back) }; });
    if (!inBattle) S.owned.forEach((k) => list.push({ label: `Wield: ${D.WEAPONS[k].name}`, sub: S.weapon === k ? 'equipped' : '', disabled: S.weapon === k, on: () => { S.weapon = k; drawHud(); bag(back); } }));
    if (!list.length) log('Your backpack is empty.');
    menu('Backpack', list.concat([{ label: 'Back', back: true, on: back }]));
  }
  function useItem(k, back) {
    const u = D.ITEMS[k].use; S.items[k]--;
    if (u.hp) S.hp = Math.min(stat('maxHp'), S.hp + u.hp);
    if (u.sp) S.sp = Math.min(stat('maxSp'), S.sp + u.sp);
    log(`You use the ${esc(D.ITEMS[k].name)}.`); drawHud(); bag(back);
  }

  // ------------------------------------------------------------------ city
  function cityMap() {
    Object.assign(view, { scene: 'title', hero: null, enemies: [] });
    log('Where to tonight?', true);
    menu('The city', D.DISTRICTS.map((d, i) => {
      const st = S.districts[i], open = i === 0 || S.districts[i - 1].cleared;
      return { label: d.name, sub: !open ? 'locked' : st.cleared ? (d.final && !S.finalDone ? 'one more…' : 'cleared') : `${'■'.repeat(st.prog)}${'□'.repeat(4 - st.prog)}`, disabled: !open,
        help: open ? (st.prog >= 4 || st.cleared ? d.lead : 'Patrol to learn who runs this place.') : 'Clear the previous district first.', on: () => district(i, true) };
    }).concat([{ label: 'Go home', back: true, on: () => hub() }]));
  }

  function district(i, arrive) {
    const d = D.DISTRICTS[i], st = S.districts[i];
    if (!$('.log')) gameLayout();
    Object.assign(view, { scene: d.scene, hero: 'front', heroX: 70, enemies: [] });
    drawHud();
    if (arrive) log(`<b>${esc(d.name)}.</b> ${['Rain on cold concrete.', 'Somewhere, a bottle breaks.', 'A siren, far off, going the other way.'][rnd(0, 2)]}`, true);
    const items = [
      { label: 'Search the streets', sub: '1 action', disabled: !S.time, help: 'Look for trouble. Trouble usually finds you first.', on: () => search(i) },
    ];
    if (st.prog >= 4 && !st.cleared) items.push({ label: `Confront ${D.ENEMIES[d.boss].name}`, sub: 'boss', disabled: !S.time, help: d.lead, on: () => bossFight(i, d.boss) });
    if (st.cleared && d.final && !S.finalDone) items.push({ label: 'The 40th floor', sub: 'final', disabled: !S.time, help: 'Someone behind a mask pulls every string in this city.', on: () => bossFight(i, d.final, true) });
    items.push({ label: 'Backpack', on: () => bag(() => district(i)) });
    items.push({ label: 'Back to the map', on: cityMap });
    items.push({ label: 'Go home', back: true, on: () => hub() });
    menu(d.name, items);
  }

  function spend() { S.time = Math.max(0, S.time - 1); drawHud(); }
  function search(i) {
    const d = D.DISTRICTS[i], st = S.districts[i];
    spend();
    const roll = Math.random();
    if (roll < 0.68) {
      const n = clamp(1 + (Math.random() < 0.3 + st.prog * 0.12 + i * 0.05 ? 1 : 0) + (Math.random() < 0.08 + st.prog * 0.05 + i * 0.04 ? 1 : 0), 1, 3);
      const ids = Array.from({ length: n }, () => pick(d.pool));
      log(pick(['Someone steps out of the dark.', 'You hear a scream down the block. You run toward it.', 'A group is shaking down a delivery kid.', '"Hey. You lost?"']));
      battle(ids, { district: i, onWin: () => { if (!st.cleared) st.prog = Math.min(4, st.prog + 1); if (st.prog === 4 && !st.cleared) log(`<u>Lead:</u> ${esc(d.lead)}`); district(i); } });
    } else if (roll < 0.92) {
      const ev = pick(D.EVENTS);
      log(esc(ev.t));
      if (ev.cash) { const c = rnd(...ev.cash); S.cash += c; log(`<b>+$${c}</b>`); }
      if (ev.item) { S.items[ev.item] = (S.items[ev.item] || 0) + 1; log(`<b>+1 ${esc(D.ITEMS[ev.item].name)}</b>`); }
      if (ev.just) { S.justice += ev.just; log(`<b>+${ev.just} justice</b>`); }
      if (ev.sp) S.sp = Math.min(stat('maxSp'), S.sp + ev.sp);
      district(i);
    } else { log('Nothing. Just wet streets and buzzing signs.'); district(i); }
  }
  function bossFight(i, boss, final) {
    spend();
    const d = D.DISTRICTS[i];
    const guard = final ? ['assassin', 'assassin'] : [pick(d.pool)];
    log(final ? 'The elevator opens on a dark office. A figure in a mask turns around, slowly.' : `You find ${esc(D.ENEMIES[boss].name)}. No more running.`);
    battle(final ? [guard[0], boss, guard[1]] : [guard[0], boss], {
      district: i, boss: true,
      onWin: () => {
        if (final) { S.finalDone = true; S.justice += 30; save(); ending(); return; }
        S.districts[i].cleared = true; S.justice += 10;
        const next = D.DISTRICTS[i + 1];
        log(`<b>${esc(d.name)} is safe tonight.</b> ${next ? `Word spreads. ${esc(next.name)} is next.` : ''}`);
        district(i);
      },
    });
  }

  function ending() {
    Object.assign(view, { scene: 'title', hero: 'front', heroX: 192, enemies: [] });
    log('The mask hits the floor. Under it, just a tired old man who thought the city belonged to him.', true);
    log(`By morning, the news calls it a "gang dispute". The kids on your block call it something else.`);
    log(`<b>${esc(S.name)} — ${esc(rank())}.</b> ${S.night} nights. ${S.kos} taken down. Justice ${S.justice}.`);
    menu('The end?', [{ label: 'Keep patrolling', on: () => hub() }, { label: 'Title screen', on: title }]);
  }

  // ------------------------------------------------------------------ combat
  let B = null; // battle state
  function battle(ids, opt) {
    const xs = { 1: [250], 2: [200, 300], 3: [160, 250, 335] }[ids.length];
    B = {
      opt, round: 0, guard: false, ps: {},
      foes: ids.map((id, k) => {
        const e = D.ENEMIES[id];
        return { id, ...e, x: xs[k], maxHp: e.hp, limbs: { head: Math.ceil(e.hp * 0.35), arms: Math.ceil(e.hp * 0.4), legs: Math.ceil(e.hp * 0.4) }, st: {}, fx: {}, n: k };
      }),
    };
    nameFoes();
    Object.assign(view, { scene: D.DISTRICTS[opt.district].scene, hero: 'back', enemies: B.foes, base: 168, heroFx: {} });
    stage.ov.innerHTML = '';
    B.foes.forEach((f) => { f.tag = document.createElement('div'); f.tag.className = 'tag'; stage.ov.append(f.tag); });
    log(`<em>${B.foes.map((f) => esc(f.label)).join(', ')} ${B.foes.length > 1 ? 'block' : 'blocks'} your way.</em>`);
    playerTurn();
  }
  function nameFoes() {
    const count = {};
    B.foes.forEach((f) => { count[f.id] = (count[f.id] || 0) + 1; });
    const seen = {};
    B.foes.forEach((f) => { seen[f.id] = (seen[f.id] || 0) + 1; f.label = count[f.id] > 1 && !f.boss ? `${f.name} ${'ABC'[seen[f.id] - 1]}` : f.name; });
  }
  function addFoe(id) {
    if (B.foes.filter((f) => f.hp > 0).length >= 3) return false;
    const e = D.ENEMIES[id], used = B.foes.filter((f) => f.hp > 0).map((f) => f.x);
    const x = [160, 250, 335].find((p) => !used.some((u) => Math.abs(u - p) < 50)) ?? 330;
    const f = { id, ...e, x, maxHp: e.hp, limbs: { head: Math.ceil(e.hp * 0.35), arms: Math.ceil(e.hp * 0.4), legs: Math.ceil(e.hp * 0.4) }, st: {}, fx: {} };
    B.foes = B.foes.filter((g) => g.hp > 0 || g.fadeAt > performance.now()); B.foes.push(f); view.enemies = B.foes;
    f.tag = document.createElement('div'); f.tag.className = 'tag'; stage.ov.append(f.tag);
    nameFoes();
    return true;
  }
  function updateTags() {
    if (!B || view.hero !== 'back') return;
    B.foes.forEach((f) => {
      if (!f.tag) return;
      const im = A.enemy(f.id), sc = q(f.boss ? 2.3 : 2), top = view.base - im.height * sc - 4;
      f.tag.style.left = (f.x / A.W) * 100 + '%'; f.tag.style.top = (top / A.H) * 100 + '%';
      const sts = Object.keys(f.st).filter((k) => f.st[k] > 0).join(' ');
      f.tag.className = 'tag' + (f.hp <= 0 ? ' dead' : '') + (B.aim === f ? ' pick' : '');
      const html = `${esc(f.label)}${bar(Math.max(0, f.hp), f.maxHp, 'var(--hp)')}<div class="st">${esc(sts)}</div>`;
      if (f.tag._h !== html) { f.tag.innerHTML = html; f.tag._h = html; }
      if (f.hp <= 0 && f.fadeAt < performance.now()) f.tag.remove();
    });
  }
  function floatAt(xPx, yPx, text, cls) {
    const el = document.createElement('div');
    el.className = 'float ' + cls; el.textContent = text;
    el.style.left = (xPx / A.W) * 100 + '%'; el.style.top = (yPx / A.H) * 100 + '%';
    stage.ov.append(el); setTimeout(() => el.remove(), 1000);
  }
  const alive = () => B.foes.filter((f) => f.hp > 0);
  const pStatus = () => Object.keys(B.ps).filter((k) => B.ps[k] > 0);

  function playerTurn() {
    B.round++; B.guard = false; B.aim = null;
    drawHud();
    if (B.ps.stun > 0) { B.ps.stun--; log('<em>You are stunned and can\'t move!</em>'); return enemyPhase(); }
    const sts = pStatus();
    menu(`Round ${B.round}${sts.length ? ' · ' + sts.join(', ') : ''}`, [
      { label: 'Fight', help: 'Choose a move.', on: chooseMove },
      { label: 'Items', help: 'Use something from your backpack.', on: () => bag(playerTurn, (k) => battleItem(k)) },
      { label: 'Flee', disabled: !!B.opt.boss, sub: B.opt.boss ? 'no' : fleeChance() + '%', help: 'Run for it. Crippled enemies can\'t chase.', on: flee },
    ]);
  }
  function chooseMove() {
    menu('Moves', moves().map(([k, m]) => ({
      label: m.name, sub: m.sp > 0 ? `${m.sp} SP` : m.sp < 0 ? `+${-m.sp} SP` : '', disabled: m.sp > S.sp, help: m.txt,
      on: () => {
        if (m.self || m.all) return act(k, null, null);
        chooseTarget((f) => (m.aim ? choosePart(k, f) : act(k, f, 'torso')), chooseMove);
      },
    })).concat([{ label: 'Back', back: true, on: playerTurn }]));
  }
  function chooseTarget(then, back) {
    const fs = alive();
    if (fs.length === 1) return then(fs[0]);
    menu('Target', fs.map((f) => ({ label: f.label, sub: `${f.hp}/${f.maxHp}`, hover: () => (B.aim = f), on: () => then(f) })).concat([{ label: 'Back', back: true, on: () => { B.aim = null; back(); } }]));
    B.aim = fs[0];
  }
  function hitChance(m, f, part) {
    const w = D.WEAPONS[S.weapon];
    let c = m.acc + D.PARTS[part].acc + w.acc + (stat('agi') - f.agi * (f.st.crippled ? 0.5 : 1)) * 2;
    if (B.ps.blind > 0) c -= 30; if (B.ps.fear > 0) c -= 15; if (f.st.crippled) c += 15; if (f.st.stunned > 0 || f.st.down > 0) c += 25;
    return clamp(Math.round(c), 5, 98);
  }
  function choosePart(k, f) {
    const m = D.MOVES[k]; B.aim = f;
    const lim = (p) => { const L = D.PARTS[p].limb; if (!L) return ''; const st = { head: 'concussed', arms: 'disarmed', legs: 'crippled' }[p]; return f.st[st] ? st : `${Math.max(0, f.limbs[L])} left`; };
    menu(`${m.name} → ${f.label}`, Object.entries(D.PARTS).map(([p, P]) => ({
      label: P.name, sub: `${hitChance(m, f, p)}%`, help: { head: `Hits ×1.5 and can daze. Break it to knock them senseless. (${lim(p)})`, torso: 'The safest hit.', arms: `Break their arms and they hit much weaker. (${lim(p)})`, legs: `Break their legs: slower, easier to hit, can't flee. (${lim(p)})` }[p],
      on: () => act(k, f, p),
    })).concat([{ label: 'Back', back: true, on: chooseMove }]));
  }
  function battleItem(k) {
    const it = D.ITEMS[k], u = it.use;
    const done = (txt) => { S.items[k]--; log(txt); drawHud(); enemyPhase(); };
    if (u.blind) return chooseTarget((f) => { f.st.blind = u.blind; done(`You spray <b>${esc(f.label)}</b> in the face. They're blinded!`); }, () => bag(playerTurn, battleItem));
    if (u.aoe) { alive().forEach((f) => damage(f, u.aoe, 'torso', false)); return done('The firecracker goes off in their faces!'); }
    if (u.hp) { S.hp = Math.min(stat('maxHp'), S.hp + u.hp); floatAt(60, 120, '+' + u.hp, 'heal'); }
    if (u.sp) S.sp = Math.min(stat('maxSp'), S.sp + u.sp);
    if (u.cure) B.ps[u.cure] = 0;
    done(`You use the ${esc(it.name)}.`);
  }
  function fleeChance() {
    const fs = alive(); if (!fs.length) return 100;
    const fast = Math.max(...fs.map((f) => (f.st.crippled ? f.agi / 2 : f.agi)));
    return clamp(45 + (stat('agi') - fast) * 6 + (fs.every((f) => f.st.crippled) ? 60 : 0), 10, 95);
  }
  async function flee() {
    menu('', []);
    if (Math.random() * 100 < fleeChance()) { log('You bolt into an alley and lose them.'); await sleep(600); endBattle('fled'); }
    else { log('<em>You try to run, but they cut you off!</em>'); await sleep(500); enemyPhase(); }
  }

  function damage(f, amt, part, crit) {
    amt = Math.max(1, Math.round(amt));
    f.hp -= amt;
    const now = performance.now();
    f.fx.flash = now + 160; f.fx.shake = now + 260;
    floatAt(f.x, 70, (crit ? amt + '!' : amt), crit ? 'crit' : 'hurt');
    const L = D.PARTS[part].limb;
    let broke = null;
    if (L && f.hp > 0) {
      f.limbs[L] -= amt * (B.limbX || 1);
      const st = { head: 'concussed', arms: 'disarmed', legs: 'crippled' }[L];
      if (f.limbs[L] <= 0 && !f.st[st]) { f.st[st] = L === 'head' ? 2 : 1; broke = st; if (L === 'head') f.st.stunned = 2; }
    }
    if (f.hp <= 0) { f.fadeAt = now + 700; }
    return broke;
  }

  async function act(k, f, part) {
    const m = D.MOVES[k];
    menu('', []);
    S.sp = clamp(S.sp - m.sp, 0, stat('maxSp')); drawHud();
    if (k === 'guard') { B.guard = true; log('You raise your guard and breathe.'); return enemyPhase(); }
    if (k === 'intimidate') {
      const t = f || alive()[0];
      if (t.boss) { log(`<b>${esc(t.label)}</b> laughs at you.`); return enemyPhase(); }
      const c = 10 + (1 - t.hp / t.maxHp) * 60 + (t.st.disarmed ? 15 : 0) + (t.coward ? 20 : 0) + S.lvl * 2;
      if (Math.random() * 100 < c && !t.st.crippled) {
        log(`You stare <b>${esc(t.label)}</b> down. They run!`); t.hp = 0; t.fled = true; t.fadeAt = performance.now() + 500;
        B.loot = (B.loot || 0) + Math.round(t.xp / 2);
      } else log(`<b>${esc(t.label)}</b> isn't scared${t.st.crippled ? ' — they can barely walk anyway' : ''}.`);
      await sleep(500); return afterPlayer();
    }
    view.heroFx.lunge = performance.now() + 320;
    await sleep(200);
    const w = D.WEAPONS[S.weapon];
    const targets = m.all ? alive() : [f];
    B.limbX = m.limbX || 1;
    for (const t of targets) {
      const p = m.part || part || 'torso';
      for (let h = 0; h < (m.hits || 1); h++) {
        if (t.hp <= 0) break;
        if (Math.random() * 100 >= hitChance(m, t, p)) { floatAt(t.x, 80, 'miss', 'miss'); sfx('miss'); log(`${m.name} on ${esc(t.label)} — miss.`); await sleep(260); continue; }
        const crit = Math.random() * 100 < 5 + stat('agi') / 2;
        let dmg = (stat('str') + w.atk) * m.pow * D.PARTS[p].mult * (0.85 + Math.random() * 0.3) * (crit ? 1.5 : 1);
        if (!m.pierce) dmg -= t.def * 0.6;
        if (B.ps.weaken > 0) dmg *= 0.75;
        sfx(crit ? 'crit' : 'hit');
        const broke = damage(t, dmg, p, crit);
        let line = `${m.name} → ${esc(t.label)}'s ${D.PARTS[p].name.toLowerCase()}: ${Math.max(1, Math.round(dmg))}${crit ? ' <b>critical!</b>' : '.'}`;
        if (broke) line += ` <b>${{ concussed: 'Concussed!', disarmed: 'Their arms give out!', crippled: 'Their legs buckle!' }[broke]}</b>`;
        if (t.hp > 0 && ((p === 'head' && Math.random() < 0.2) || (m.stun && Math.random() * 100 < m.stun))) { t.st.stunned = Math.max(t.st.stunned || 0, 1); line += ' Dazed!'; }
        if (t.hp > 0 && m.knock && Math.random() * 100 < m.knock) { t.st.down = 1; line += ' Knocked down!'; }
        if (t.hp <= 0) line += ` <b>${esc(t.label)} goes down.</b>`;
        log(line);
        await sleep(m.hits ? 220 : 350);
      }
    }
    B.limbX = 1;
    afterPlayer();
  }
  async function afterPlayer() {
    if (!alive().length) { await sleep(500); return endBattle('win'); }
    enemyPhase();
  }

  async function enemyPhase() {
    menu('', []);
    await sleep(350);
    for (const f of B.foes.slice()) {
      if (f.hp <= 0) continue;
      if (S.hp <= 0) break;
      if (f.st.down > 0) { f.st.down--; log(`${esc(f.label)} scrambles back up.`); await sleep(350); continue; }
      if (f.st.stunned > 0) { f.st.stunned--; log(`${esc(f.label)} is reeling.`); await sleep(350); continue; }
      if (f.coward && !f.boss && f.hp < f.maxHp * 0.3 && !f.st.crippled && Math.random() < 0.35) {
        log(`${esc(f.label)} panics and runs off!`); f.hp = 0; f.fled = true; f.fadeAt = performance.now() + 500; await sleep(400); continue;
      }
      await foeAttack(f);
      await sleep(250);
    }
    // end of round
    for (const f of B.foes) Object.keys(f.st).forEach((k) => { if (k === 'blind' || k === 'rage') f.st[k] = Math.max(0, f.st[k] - (k === 'blind' ? 1 : 0)); });
    if (B.ps.bleed > 0 && S.hp > 0) { const b = Math.max(2, Math.round(stat('maxHp') * 0.05)); S.hp -= b; B.ps.bleed--; log(`<em>You bleed for ${b}.</em>`); floatAt(60, 120, b, 'hurt'); }
    ['blind', 'weaken', 'fear'].forEach((k) => { if (B.ps[k] > 0) B.ps[k]--; });
    drawHud();
    if (S.hp <= 0) { await sleep(500); return endBattle('lose'); }
    if (!alive().length) return endBattle('win');
    playerTurn();
  }

  async function foeAttack(f) {
    const tot = f.a.reduce((s, a) => s + (a[4] ?? 1), 0);
    let r = Math.random() * tot, atk = f.a[0];
    for (const a of f.a) { r -= a[4] ?? 1; if (r <= 0) { atk = a; break; } }
    const [name, pow, acc, fx = ''] = atk;
    // support moves
    if (fx === 'heal') { const h = Math.round(f.maxHp * 0.15); f.hp = Math.min(f.maxHp, f.hp + h); floatAt(f.x, 70, '+' + h, 'heal'); log(`${esc(f.label)}: <i>${esc(name)}</i>. Recovers ${h}.`); return sleep(400); }
    if (fx.startsWith('summon')) { const id = fx.split(':')[1]; if (addFoe(id)) log(`${esc(f.label)}: <i>${esc(name)}</i>! A ${esc(D.ENEMIES[id].name)} joins in.`); else log(`${esc(f.label)} shouts, but nobody else comes.`); return sleep(500); }
    if (fx === 'rage') { f.st.rage = (f.st.rage || 0) + 3; log(`${esc(f.label)}: <i>${esc(name)}</i>. Their eyes go wild.`); return sleep(400); }
    f.fx.lunge = performance.now() + 300;
    await sleep(180);
    let chance = acc + (f.agi * (f.st.crippled ? 0.5 : 1) - stat('agi')) * 2 - (f.st.blind > 0 ? 40 : 0);
    chance = clamp(chance, 5, 97);
    if (pow === 0) {
      if (Math.random() * 100 >= chance) { log(`${esc(f.label)}: <i>${esc(name)}</i> — you shrug it off.`); return; }
      if (fx === 'blind') { B.ps.blind = 2; log(`${esc(f.label)}: <i>${esc(name)}</i>! <em>You can't see!</em>`); }
      if (fx === 'weaken') { B.ps.weaken = 3; log(`${esc(f.label)}: <i>${esc(name)}</i>. <em>You feel weaker.</em>`); }
      if (fx === 'fear') { B.ps.fear = 3; log(`${esc(f.label)}: <i>${esc(name)}</i>. <em>Your hands shake.</em>`); }
      if (fx === 'steal') { const c = Math.min(S.cash, rnd(5, 15)); S.cash -= c; B.stolen = (B.stolen || 0) + c; log(`${esc(f.label)}: <i>${esc(name)}</i> — lifts <em>$${c}</em> from your pocket!`); }
      drawHud(); return;
    }
    const hits = fx === 'double' ? 2 : 1;
    for (let h = 0; h < hits; h++) {
      if (Math.random() * 100 >= chance) { floatAt(60, 110, 'miss', 'miss'); sfx('miss'); log(`${esc(f.label)}: <i>${esc(name)}</i> — you dodge.`); continue; }
      let dmg = (f.atk + (f.st.rage || 0)) * pow * (0.85 + Math.random() * 0.3) - stat('def') * 0.6;
      if (f.st.disarmed) dmg *= 0.6;
      if (B.guard) dmg *= 0.5;
      dmg = Math.max(1, Math.round(dmg));
      S.hp = Math.max(0, S.hp - dmg);
      const now = performance.now();
      view.heroFx.flash = now + 150; view.heroFx.shake = now + 260; view.flash = now + 120;
      sfx('hurt'); floatAt(60, 110, dmg, 'hurt');
      let line = `${esc(f.label)}: <i>${esc(name)}</i> — <em>${dmg} damage</em>${B.guard ? ' (guarded)' : ''}.`;
      if (fx === 'bleed' && Math.random() < 0.45) { B.ps.bleed = 3; line += ' <em>You\'re bleeding.</em>'; }
      if (fx === 'stun' && Math.random() < 0.3) { B.ps.stun = 1; line += ' <em>Stunned!</em>'; }
      log(line); drawHud();
      if (S.hp <= 0) break;
      await sleep(200);
    }
  }

  async function endBattle(res) {
    const opt = B.opt, fs = B.foes;
    view.enemies = []; stage.ov.innerHTML = ''; B = null;
    if (res === 'win') {
      const beaten = fs.filter((f) => !f.fled);
      const xp = beaten.reduce((s, f) => s + f.xp, 0) + fs.filter((f) => f.fled).reduce((s, f) => s + Math.round(f.xp / 2), 0);
      const cash = beaten.reduce((s, f) => s + rnd(...f.cash), 0);
      S.cash += cash; S.kos += beaten.length; S.justice += beaten.length + (opt.boss ? 5 : 0);
      log(`<b>Victory.</b> +${xp} XP, +$${cash}.`);
      gainXp(xp);
      drawHud(); save();
      opt.onWin();
    } else if (res === 'fled') {
      drawHud(); district(opt.district);
    } else {
      const lost = Math.floor(S.cash / 2);
      S.cash -= lost; S.night++; S.time = 5; S.hp = Math.ceil(stat('maxHp') / 2); S.sp = stat('maxSp');
      view.hero = 'front'; view.scene = 'room';
      log(`<em>Everything goes black.</em>`);
      await sleep(900);
      hub(`You wake up in your own bed. Someone dragged you home. You're missing <em>$${lost}</em> and a whole day. <b>Night ${S.night}.</b>`);
    }
  }
  function gainXp(n) {
    S.xp += n;
    while (S.xp >= xpNext()) {
      S.xp -= xpNext(); S.lvl++;
      const b = S.base; b.maxHp += 8; b.maxSp += 2; b.str += 1; b.def += 1; b.agi += 1;
      const extra = pick(['str', 'def', 'agi']); b[extra]++;
      S.hp = Math.min(b.maxHp, S.hp + 12); S.sp = b.maxSp;
      sfx('up');
      log(`<b>Level ${S.lvl}!</b> Stronger, tougher, faster (+1 more ${extra.toUpperCase()}).`);
      Object.values(D.MOVES).filter((m) => m.lvl === S.lvl).forEach((m) => log(`<u>New move:</u> <b>${esc(m.name)}</b> — ${esc(m.txt)}`));
    }
  }

  // ------------------------------------------------------------------ boot
  A.load((d, n) => { const p = $('#prog'); if (p) p.textContent = Math.round((d / n) * 100) + '%'; }).then(title);
}
