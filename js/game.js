// Pixel Vigilante: screens, menus, adventure loop and turn-based combat.
{
  const D = PV.data, A = PV.art, C = D.CHAR;
  const $ = (s, el = document) => el.querySelector(s);
  const scr = $('#screen'), hud = $('#hud');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // ------------------------------------------------------------------ options (kept apart from the save)
  const OKEY = 'pixel-vigilante-options';
  const OPT = Object.assign({ sound: true, haptics: true, text: 1, speed: 1 }, (() => { try { return JSON.parse(localStorage.getItem(OKEY)) || {}; } catch (e) { return {}; } })());
  const saveOpt = () => { try { localStorage.setItem(OKEY, JSON.stringify(OPT)); } catch (e) { /* storage may be blocked */ } };
  // every pause in the game goes through here, so battle speed shortens them all
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms / OPT.speed));
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const KEY = 'pixel-vigilante-v1';

  let S = null; // save state

  // ------------------------------------------------------------------ sound (tiny synth blips)
  let actx = null;
  // a short buzz on phones: a tap, a hit landing on you, a big moment
  const BUZZ = { blip: 6, hit: 18, crit: [30, 40, 50], hurt: [40, 30, 40], up: 20 };
  function buzz(kind) { if (OPT.haptics && navigator.vibrate) try { navigator.vibrate(BUZZ[kind] || 0); } catch (e) { /* not allowed yet */ } }
  function sfx(kind) {
    buzz(kind);
    if (!OPT.sound) return;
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
  function newState(name, motive, skipTutorial) {
    const s = {
      v: 1, name, motive, tut: skipTutorial ? 0 : 1, seen: {}, lvl: 1, xp: 0, cash: 15, night: 1, time: 5, justice: 0, kos: 0,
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
  // Aoife grows with the hero's level; S.ally holds her current HP / SP once she has joined
  const aStat = (k) => D.ALLY.base[k] + D.ALLY.grow[k] * (S.lvl - 1);
  const allyIn = () => !!(S && S.ally);
  const allyUp = () => allyIn() && S.ally.hp > 0;
  function joinAlly() { S.ally = { hp: aStat('maxHp'), sp: aStat('maxSp') }; }
  const xpNext = () => Math.round(25 * S.lvl ** 1.6);
  const rank = () => D.RANKS.filter(([n]) => S.justice >= n).pop()[1];
  const moves = () => Object.entries(D.MOVES).filter(([, m]) => m.lvl <= S.lvl);
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage may be blocked */ } }
  function loadSave() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (!s || s.v !== 1) return null;
      delete s.look; // saves from the character-creator days
      s.seen = s.seen || {};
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
    // bosses stand a step closer (bigger, lower) and are drawn over their guards
    [...view.enemies].sort((a, b) => !!a.boss - !!b.boss).forEach((e, i) => {
      // standing, recoiling for a moment after a hit, or down on the ground once beaten
      const state = e.hp <= 0 ? (e.fled ? '' : '_down') : e.fx.hit > t ? '_hit' : '';
      const im = A.enemy(e.id, state); if (!im) return;
      const base = footY(e), fx = e.fx, sc = scaleOf(im, e.boss ? BOSS_SC : 2), w = im.width * sc, h = im.height * sc;
      let ex = e.x - w / 2, ey = base - h + Math.round(Math.sin(t / 380 + i) * 1.2);
      if (fx.shake > t) ex += Math.sin(t / 20) * 4;
      if (fx.lunge > t) { const k = (fx.lunge - t) / 300; ey += Math.sin(k * Math.PI) * 14; }
      if (e.hp <= 0) { const a = (e.fadeAt - t) / 600; if (a <= 0) return; x.globalAlpha = a; }
      x.fillStyle = '#0008'; x.beginPath(); x.ellipse(e.x, base + 2, w * 0.35, e.boss ? 7 : 5, 0, 0, 7); x.fill();
      blit(x, im, ex, ey, sc);
      if (fx.flash > t) { x.globalAlpha = 0.85; blit(x, A.white(im), ex, ey, sc); }
      x.globalAlpha = 1;
      e.box = { x: e.x, y: ey };
    });
    // heroes: both on the left. The one whose turn it is takes the front slot (bigger, further
    // right, drawn on top); the other waits a step behind to the left, out of the swing
    if (view.hero === 'back') {
      const duo = view.ally && allyUp();
      const want = duo && view.front === 'ally' ? 1 : 0;
      view.fk = view.fk ?? want;
      view.fk += (want - view.fk) * Math.min(1, (t - (view.ft || t)) / 120);
      view.ft = t;
      const slot = (front) => (front ? { x: duo ? 58 : 6, sc: 1.95, y: 34 } : { x: -6, sc: 1.6, y: 12 });
      const lerp = (p, q, k) => ({ x: p.x + (q.x - p.x) * k, sc: p.sc + (q.sc - p.sc) * k, y: p.y + (q.y - p.y) * k });
      const drawOne = (who, k) => { // k: 1 = front slot, 0 = back slot
        const po = who === 'ally' ? view.allyPose : view.heroPose, fx = who === 'ally' ? view.allyFx : view.heroFx;
        const pose = po && po.until > t ? po.name : 'back';
        const im = A.hero('c_' + pose, who === 'ally' ? 'aoife' : 'hero'), L = lerp(slot(false), slot(true), k), sc = scaleOf(im, L.sc);
        let px = L.x, py = H - im.height * sc + L.y + Math.round(Math.sin(t / (who === 'ally' ? 390 : 420) + (who === 'ally' ? 1 : 0)) * 1.5);
        if (fx.lunge > t) { const q = Math.sin(((fx.lunge - t) / 320) * Math.PI); px += q * 26; py -= q * 18; }
        if (fx.shake > t) px += Math.sin(t / 18) * 5;
        blit(x, im, px, py, sc);
        if (fx.flash > t) { x.globalAlpha = 0.7; blit(x, A.white(im), px, py, sc); x.globalAlpha = 1; }
      };
      if (duo) {
        const order = view.fk > 0.5 ? [['hero', 1 - view.fk], ['ally', view.fk]] : [['ally', view.fk], ['hero', 1 - view.fk]];
        order.forEach(([who, k]) => drawOne(who, k));
      } else drawOne('hero', 1);
    } else if (view.hero === 'front') {
      const im = A.hero('standard'), sc = scaleOf(im, 1.45);
      if (allyIn()) {
        const a = A.hero('standard', 'aoife'), as = scaleOf(a, 1.4), axc = view.heroX + 64;
        x.fillStyle = '#0008'; x.beginPath(); x.ellipse(axc, 198, 22, 4, 0, 0, 7); x.fill();
        blit(x, a, axc - (a.width * as) / 2, 198 - a.height * as + Math.round(Math.sin(t / 470 + 2)), as);
      }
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
    document.body.classList.add('play');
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
    if (talking) { if (['Enter', ' ', 'z', 'ArrowDown', 'ArrowRight'].includes(e.key)) { e.preventDefault(); talking(); } return; }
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
      ${allyIn() ? `<div class="ally${S.ally.hp > 0 ? '' : ' down'}"><canvas width="1" height="1"></canvas><div class="bars"><span>HP</span>${bar(S.ally.hp, aStat('maxHp'), 'var(--hp)')}<span>${S.ally.hp}</span>
        <span>SP</span>${bar(S.ally.sp, aStat('maxSp'), 'var(--sp)')}<span>${S.ally.sp}</span></div></div>` : ''}
      <div class="money"><b>$${S.cash}</b><br>${'◆'.repeat(S.time)}${'◇'.repeat(Math.max(0, 5 - S.time))}</div>
      <button class="gear" aria-label="Options" title="Options">⚙</button>`;
    hud.querySelector('.gear').onclick = () => options();
    const cvs = hud.querySelectorAll('canvas');
    pixelCanvas(cvs[0], A.face(heroMood()), 54);
    if (allyIn()) pixelCanvas(cvs[1], A.face(S.ally.hp <= 0 || S.ally.hp < aStat('maxHp') * 0.35 ? 'hurt' : B ? 'stern' : 'smile', 'aoife'), 40);
  }
  // the HUD face: a passing expression (hit, win) or his state
  let mood = null;
  function heroMood() {
    if (mood && mood.until > performance.now()) return mood.name;
    if (S.hp < stat('maxHp') * 0.35) return 'hurt';
    return B ? 'stern' : 'smile';
  }
  function setMood(name, ms) {
    mood = { name, until: performance.now() + ms };
    drawHud();
    setTimeout(() => { if (S) drawHud(); }, ms + 20);
  }

  // ------------------------------------------------------------------ Aoife talks
  // lines: [face, text] or [face, text, 'phone'] (before she meets you, she calls). Resolves
  // when every line has been read; tap, click, Enter, Z or Space moves on.
  let talking = null;
  function talk(lines) {
    if (!lines || !lines.length || !stage) return Promise.resolve();
    // a big Next button where the thumb already is (the menu); tapping the stage works too
    menu('', [{ label: 'Next', help: 'Tap anywhere on the picture, or here.', on: () => talking && talking() }]);
    return new Promise((done) => {
      const box = document.createElement('div');
      box.className = 'talk';
      box.innerHTML = '<canvas width="1" height="1"></canvas><div><h4></h4><p></p></div><i>▼</i><button class="skipall" title="Skip the rest of this talk">Skip ▸▸</button>';
      stage.wrap.append(box);
      const cv = box.querySelector('canvas'), h = box.querySelector('h4'), p = box.querySelector('p');
      let i = 0, full = '', n = 0, timer = null;
      function show() {
        if (i >= lines.length) { box.remove(); talking = null; done(); return; }
        const [mood, text, phone] = lines[i];
        box.classList.toggle('phone', phone === 'phone');
        pixelCanvas(cv, A.face(mood, 'aoife'), 64);
        h.textContent = phone === 'phone' ? 'Aoife · phone' : 'Aoife';
        full = text; n = 0; p.textContent = '';
        if (OPT.text >= 3) { p.textContent = full; return; }
        timer = setInterval(() => { n += 2 * OPT.text; p.textContent = full.slice(0, n); if (n >= full.length) { clearInterval(timer); timer = null; } }, 20);
      }
      function next() {
        if (timer) { clearInterval(timer); timer = null; p.textContent = full; return; }
        i++; sfx('blip'); show();
      }
      box.querySelector('.skipall').addEventListener('click', (e) => { e.stopPropagation(); if (timer) clearInterval(timer); timer = null; i = lines.length; sfx('blip'); show(); });
      // tap anywhere on the stage (not just the box) to move on
      const tapStage = (e) => { if (talking === next && !box.contains(e.target)) next(); };
      stage.wrap.addEventListener('click', tapStage);
      const end = done; done = () => { stage.wrap.removeEventListener('click', tapStage); end(); };
      box.addEventListener('click', next);
      talking = next;
      show();
    });
  }

  // ------------------------------------------------------------------ cut-ins (specials, bosses)
  // a slanted band sweeps across the stage: a hero's serious portrait for a special move, or
  // the boss's own sprite when a boss fight starts
  const urls = {};
  const urlOf = (key, src) => (urls[key] = urls[key] || src.toDataURL());
  function cutIn(kind, opt) {
    if (!stage) return Promise.resolve();
    const el = document.createElement('div');
    el.className = 'cutin ' + kind;
    el.style.setProperty('--d', (kind === 'boss' ? 1.5 : 1.05) / OPT.speed + 's');
    const pic = kind === 'boss' ? urlOf('boss_' + opt.id, A.enemy(opt.id)) : urlOf('por_' + opt.who, A.hero('portrait', opt.who === 'ally' ? 'aoife' : 'hero'));
    el.innerHTML = `<div class="band"><div class="pic" style="background-image:url(${pic})"></div><div class="txt"><small>${esc(opt.sub)}</small><b>${esc(opt.name)}</b></div></div>`;
    stage.wrap.append(el);
    sfx(kind === 'boss' ? 'crit' : 'up');
    return sleep(kind === 'boss' ? 1500 : 1050).then(() => el.remove());
  }

  // ------------------------------------------------------------------ title
  function title() {
    document.body.classList.remove('play');
    S = null; drawHud();
    scr.innerHTML = '';
    const st = makeStage('title');
    st.insertAdjacentHTML('beforeend', `<div class="logo"><h1>PIXEL VIGILANTE</h1><p>The city stopped protecting you. So you stopped waiting.</p></div><div class="menu box"></div>`);
    scr.append(st);
    Object.assign(view, { scene: 'title', hero: null, enemies: [] });
    const saved = loadSave();
    menu('', [
      { label: 'Continue', sub: saved ? `${saved.name} · Lv ${saved.lvl}` : '', disabled: !saved, on: () => { S = saved; hub(); } },
      { label: 'New game', on: newHero },
      { label: 'Options', help: 'Sound, vibration, text and battle speed, fullscreen.', on: () => options() },
    ]);
  }

  // ------------------------------------------------------------------ new game: name and reason
  function newHero() {
    document.body.classList.remove('play');
    let name = 'Kai', motive = 0;
    scr.innerHTML = `<div class="cc">
      <section class="preview box"><h2>Who are you?</h2>
        <div class="figs"><figure><canvas class="portrait"></canvas></figure><figure><canvas class="fr"></canvas></figure></div>
      </section>
      <section class="opts box"></section></div>`;
    const opts = $('.opts');
    function render() {
      opts.innerHTML = `<div class="row"><label for="nm">Name</label><input id="nm" maxlength="14" value="${esc(name)}"></div>` +
        `<div class="row"><label>Why</label><div class="motives">${C.motives.map((m, i) => `<button class="${motive === i ? 'on' : ''}" data-m="${i}"><b>${esc(m.name)}</b>${esc(m.txt)}</button>`).join('')}</div></div>` +
        `<label class="skip"><input type="checkbox" id="skip"> Skip the tutorial (Aoife joins you from the start)</label>` +
        `<div class="actions"><button class="btn" id="back">Back</button><button class="btn go" id="go">Hit the streets</button></div>`;
      opts.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => { motive = +b.dataset.m; sfx('blip'); render(); }));
      const nm = $('#nm'); nm.addEventListener('input', () => (name = nm.value));
      $('#go').onclick = () => {
        name = (name || '').trim() || 'Kai';
        const skip = $('#skip').checked;
        S = newState(name.slice(0, 14), motive, skip);
        if (skip) joinAlly();
        save(); intro();
      };
      $('#back').onclick = title;
    }
    render();
    // portrait and street figure side by side, shrunk together to fit
    const figs = $('.figs'), room = (figs.clientWidth || 400) - 30;
    const items = [['.portrait', A.hero('portrait'), 240], ['.fr', A.hero('standard'), 260]];
    const wide = items.reduce((t, [, src, h]) => t + src.width / src.height * h, 0), f = Math.min(1, room / wide);
    items.forEach(([sel, src, h]) => pixelCanvas($(sel), src, Math.floor(h * f)));
  }

  // ------------------------------------------------------------------ hub (your room)
  async function intro() {
    gameLayout();
    Object.assign(view, { scene: 'room', hero: 'front', heroX: S.ally ? 170 : 196, enemies: [] });
    log(`Night 1. Your room smells like instant noodles and rage.`, true);
    log(`${esc(C.motives[S.motive].name)}. Nobody did anything about it. <b>Tonight, you will.</b>`);
    if (S.tut === 1) {
      log('Your phone buzzes. Unknown number.');
      await talk(TUT.intro());
    } else log(`<u>Tip:</u> in a fight, pick a move, then <b>where</b> to hit. Head hurts most but misses often. Wreck their arms to weaken them, their legs to slow them.`);
    menu('', [{ label: 'Pull up the hood', on: hub }]);
  }

  function hub(msg) {
    if (!$('.log')) gameLayout(); else drawHud();
    Object.assign(view, { scene: 'room', hero: 'front', heroX: allyIn() ? 170 : 196, enemies: [] });
    save();
    const early = S.tut === 1 && S.time > 0; // first night: Patrol only, until the first fight
    if (msg) log(msg);
    else log(`Your room. Night ${S.night}. ${S.time ? 'The city is still awake.' : 'It is almost dawn. Get some sleep.'}`);
    menu('Hideout', [
      { label: 'Patrol', sub: S.time ? `${S.time} actions left` : 'too late', disabled: !S.time, help: 'Head out into the city.', on: cityMap },
      { label: 'Sleep', sub: early ? 'later' : 'next night', disabled: early, help: 'Full HP and SP. The night counter goes up.', on: () => { S.night++; S.time = 5; S.hp = stat('maxHp'); S.sp = stat('maxSp'); if (S.ally) { S.ally.hp = aStat('maxHp'); S.ally.sp = aStat('maxSp'); } hub(`You sleep like a stone. <b>Night ${S.night}</b> begins.`); } },
      { label: 'Corner store', sub: early ? 'later' : '', disabled: early, help: 'Bandages, drinks, and a pawn shop in the back.', on: shop },
      { label: 'Backpack', help: 'Use items, change weapon.', on: () => bag(hub) },
      { label: 'Status & moves', on: status },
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
  async function cityMap() {
    Object.assign(view, { scene: 'title', hero: null, enemies: [] });
    log('Where to tonight?', true);
    if (S.tut && !S.seen.map) { S.seen.map = 1; await talk(TUT.map()); }
    menu('The city', D.DISTRICTS.map((d, i) => {
      const st = S.districts[i], open = i === 0 || (S.districts[i - 1].cleared && !S.tut);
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
    if (arrive && S.tut && !S.seen.alley) { S.seen.alley = 1; talk(TUT.alley()).then(() => district(i)); return; }
    const items = [
      { label: 'Search the streets', sub: '1 action', disabled: !S.time, help: 'Look for trouble. Trouble usually finds you first.', on: () => search(i) },
    ];
    if (st.prog >= 4 && !st.cleared) items.push({ label: `Confront ${D.ENEMIES[d.boss].name}`, sub: 'boss', disabled: !S.time, help: d.lead, on: () => bossFight(i, d.boss) });
    if (st.cleared && d.final && !S.finalDone) items.push({ label: 'The 40th floor', sub: 'final', disabled: !S.time, help: 'Someone on the top floor pulls every string in this city.', on: () => bossFight(i, d.final, true) });
    items.push({ label: 'Backpack', on: () => bag(() => district(i)) });
    items.push({ label: 'Back to the map', on: cityMap });
    items.push({ label: 'Go home', back: true, on: () => hub() });
    menu(d.name, items);
  }

  function spend() { S.time = Math.max(0, S.time - 1); drawHud(); }
  function search(i) {
    const d = D.DISTRICTS[i], st = S.districts[i];
    spend();
    if (S.tut) return tutorialFight(i);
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
  // ------------------------------------------------------------------ tutorial (Aoife)
  // S.tut: 1 = before fight 1, 2 = before fight 2, 3 = before fight 3 (she joins), 0 = done.
  // Lines are functions so they can use the player's name.
  const TUT = {
    intro: () => [
      ['smile', `Hey. Hoodie. Yeah, you. I saw you staring down those creeps on Fifth like you wanted to start something.`, 'phone'],
      ['grin', `Name's Aoife. Don't ask how I got your number. Ask what I can teach you.`, 'phone'],
      ['stern', `This city chews up people who go out alone and clueless. So listen, I'll only explain this once. Okay, maybe twice.`, 'phone'],
      ['smile', `Top of your screen. HP keeps you standing. SP pays for the fancy moves. The diamonds are your night: five actions, and patrolling eats them.`, 'phone'],
      ['grin', `Now hit Patrol. I'll be watching. Try not to make it boring.`, 'phone'],
    ],
    map: () => [
      ['stern', `Back Alleys only, for now. The rest of the city would eat you alive, and I'm not scraping you off a pavement.`, 'phone'],
    ],
    alley: () => [
      ['smile', `This is it. Search the streets. Trouble finds you fast around here.`, 'phone'],
    ],
    tips: {
      1: {
        1: () => [
          ['grin', `One guy, half drunk. Perfect first date.`, 'phone'],
          ['smile', `Choose Fight, then a move. Jab is free and rarely misses. Then pick WHERE to hit him: the torso's the safe bet.`, 'phone'],
        ],
        2: () => [['stern', `Now the head. It hits much harder and can daze him, but it misses more. The % next to each spot is your chance to land it.`, 'phone']],
        3: () => [['smile', `Running low on SP? Guard halves the damage you take and gives you 3 SP back. Breathing is a move too.`, 'phone']],
      },
      2: {
        1: () => [
          ['stern', `Two of them. When there's more than one, you pick who eats the hit first.`, 'phone'],
          ['smile', `Kick costs 2 SP, but it wrecks limbs. Break their legs and they slow down, can't chase you, can't dodge. Break their arms and they hit like kittens.`, 'phone'],
        ],
        2: () => [['stern', `If it goes bad, Items has your bandage. And Flee is always there. No shame in living to fight tomorrow.`, 'phone']],
      },
      3: {
        1: () => [['shock', `Wait, three? They're boxing you in from both ends! ...Ugh. Fine. Hold on. Throw one punch and I'm there.`, 'phone']],
      },
    },
    join: () => [
      ['grin', `Did you miss me? Don't answer that.`],
      ['stern', `And eat this, you look awful.`],
      ['stern', `Turns go you, then me, then them. You call my moves too. I trust you. Mostly.`],
      ['smile', `Snap Kick is free. Taunt pulls them onto me so you can breathe. Patch Up keeps whoever's worse off standing. Blue Streak hits everyone, when I've got the SP.`],
      ['grin', `Your move, partner.`],
    ],
    after: {
      1: () => [
        ['happy', `Not bad, ${S.name}! You didn't even cry.`, 'phone'],
        ['smile', `Fights give XP. Fill the bar and you level up: tougher, stronger, new moves. Cash buys gear at the corner store, it's open to you now.`, 'phone'],
        ['grin', `He dropped a bandage and an energy drink. Grab them. Backpack is where they live, and in a fight they're under Items.`, 'phone'],
        ['stern', `Search again. Around here they travel in pairs.`, 'phone'],
      ],
      2: () => [
        ['grin', `Okay. I'm impressed. A little. Don't let it go to your head.`, 'phone'],
        ['smile', `One more sweep and we call it a night.`, 'phone'],
      ],
      3: () => [
        ['happy', `THAT is how it's done.`],
        ['stern', `These goons all answer to one guy. He holds court behind the laundromat. When you're ready, we go get him. Together.`],
        ['smile', `But go home and sleep first. I'm serious. I'm not carrying you.`],
      ],
    },
  };
  function tutorialFight(i) {
    const T = S.tut, st = S.districts[i];
    const setup = {
      1: [['street_thug'], 'A drunk thug is shoving a kid against a wall. He turns to you.'],
      2: [['street_thug', 'gang_member'], 'Two of them, working a shopkeeper over for "rent".'],
      3: [['street_thug', 'gang_member', 'rioter'], '"Hey, it\'s the hero." They step out from both ends of the alley.'],
    }[T];
    log(setup[1]);
    battle(setup[0], {
      district: i, tut: T, hpMul: T === 1 ? 0.65 : 0.8,
      onWin: async () => {
        st.prog = Math.min(4, st.prog + 1);
        await talk(TUT.after[T]());
        if (T === 1) {
          S.items.bandage = (S.items.bandage || 0) + 1; S.items.energy = (S.items.energy || 0) + 1;
          log('<b>+1 Bandage, +1 Energy drink</b>');
        }
        if (T === 3) { st.prog = 4; log(`<b>Aoife joins you.</b> <u>Lead:</u> ${esc(D.DISTRICTS[i].lead)}`); }
        S.tut = T === 3 ? 0 : T + 1;
        save(); drawHud(); district(i);
      },
    });
  }

  function bossFight(i, boss, final) {
    spend();
    const d = D.DISTRICTS[i];
    const guard = final ? ['assassin', 'assassin'] : [pick(d.pool)];
    log(final ? 'The elevator opens on a dark office. A huge man in a gold chain cracks his knuckles.' : `You find ${esc(D.ENEMIES[boss].name)}. No more running.`);
    battle(final ? [guard[0], boss, guard[1]] : [guard[0], boss], {
      district: i, boss: true, final,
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
    log('The Kingpin hits the floor. Under all that muscle, just a tired old man who thought the city belonged to him.', true);
    log(`By morning, the news calls it a "gang dispute". The kids on your block call it something else.`);
    log(`<b>${esc(S.name)} — ${esc(rank())}.</b> ${S.night} nights. ${S.kos} taken down. Justice ${S.justice}.`);
    menu('The end?', [{ label: 'Keep patrolling', on: () => hub() }, { label: 'Title screen', on: title }]);
  }

  // ------------------------------------------------------------------ combat
  let B = null; // battle state
  // enemies stand right of the heroes; a boss stands a step closer and bigger
  const BOSS_SC = 2.5;
  const slots = () => ({ 1: [262], 2: [205, 300], 3: [178, 262, 345] });
  const footY = (e) => view.base + (e.boss ? 22 : 0);
  // where each hero's floating numbers appear: over whoever is in front, or the one behind
  const posX = (who) => (!(view.ally && allyUp()) ? 60 : view.front === who ? 110 : 40);
  function battle(ids, opt) {
    const xs = slots()[ids.length];
    B = {
      opt, round: 0, guard: false, ps: {},
      foes: ids.map((id, k) => {
        const e = D.ENEMIES[id];
        const hp = Math.round(e.hp * (opt.hpMul || 1));
        return { id, ...e, hp, x: xs[k], maxHp: hp, limbs: { head: Math.ceil(e.hp * 0.35), arms: Math.ceil(e.hp * 0.4), legs: Math.ceil(e.hp * 0.4) }, st: {}, fx: {}, n: k };
      }),
    };
    nameFoes();
    B.as = {}; // Aoife's status effects
    Object.assign(view, { scene: D.DISTRICTS[opt.district].scene, hero: 'back', ally: allyUp() ? 'back' : null, front: 'hero', fk: 0, enemies: B.foes, base: 166, heroFx: {}, allyFx: {} });
    stage.ov.innerHTML = '';
    B.foes.forEach((f) => { f.tag = document.createElement('div'); f.tag.className = 'tag'; stage.ov.append(f.tag); });
    log(`<em>${B.foes.map((f) => esc(f.label)).join(', ')} ${B.foes.length > 1 ? 'block' : 'blocks'} your way.</em>`);
    const boss = B.foes.find((f) => f.boss);
    if (boss) { menu('', []); cutIn('boss', { id: boss.id, name: boss.name, sub: opt.final ? 'Final boss' : 'Boss · ' + D.DISTRICTS[opt.district].name }).then(playerTurn); return; }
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
    const x = slots()[3].find((p) => !used.some((u) => Math.abs(u - p) < 50)) ?? slots()[3][2];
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
      const im = A.enemy(f.id), sc = scaleOf(im, f.boss ? BOSS_SC : 2), top = Math.max(24, footY(f) - im.height * sc - 4);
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

  async function playerTurn() {
    B.round++; B.guard = false; B.taunt = false; B.aim = null; view.front = 'hero';
    drawHud();
    const tip = B.opt.tut && TUT.tips[B.opt.tut] && TUT.tips[B.opt.tut][B.round];
    if (tip && !(B.opt.tut === 3 && S.ally)) await talk(tip());
    if (B.ps.stun > 0) { B.ps.stun--; log('<em>You are stunned and can\'t move!</em>'); return heroDone(); }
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
  // who: 'hero' or 'ally' (Aoife fights bare-handed and has her own statuses)
  const fighter = (who) => (who === 'ally' ? { agi: aStat('agi'), str: aStat('str'), w: { atk: 0, acc: 0 }, ps: B.as } : { agi: stat('agi'), str: stat('str'), w: D.WEAPONS[S.weapon], ps: B.ps });
  function hitChance(m, f, part, who = 'hero') {
    const F = fighter(who);
    let c = m.acc + D.PARTS[part].acc + F.w.acc + (F.agi - f.agi * (f.st.crippled ? 0.5 : 1)) * 2;
    if (F.ps.blind > 0) c -= 30; if (F.ps.fear > 0) c -= 15; if (f.st.crippled) c += 15; if (f.st.stunned > 0 || f.st.down > 0) c += 25;
    return clamp(Math.round(c), 5, 98);
  }
  function choosePart(k, f, who = 'hero') {
    const m = (who === 'ally' ? D.ALLY_MOVES : D.MOVES)[k]; B.aim = f;
    const lim = (p) => { const L = D.PARTS[p].limb; if (!L) return ''; const st = { head: 'concussed', arms: 'disarmed', legs: 'crippled' }[p]; return f.st[st] ? st : `${Math.max(0, f.limbs[L])} left`; };
    menu(`${m.name} → ${f.label}`, Object.entries(D.PARTS).map(([p, P]) => ({
      label: P.name, sub: `${hitChance(m, f, p, who)}%`, help: { head: `Hits ×1.5 and can daze. Break it to knock them senseless. (${lim(p)})`, torso: 'The safest hit.', arms: `Break their arms and they hit much weaker. (${lim(p)})`, legs: `Break their legs: slower, easier to hit, can't flee. (${lim(p)})` }[p],
      on: () => act(k, f, p, who),
    })).concat([{ label: 'Back', back: true, on: who === 'ally' ? allyTurn : chooseMove }]));
  }
  function battleItem(k) {
    const it = D.ITEMS[k], u = it.use;
    const done = (txt) => { view.heroPose = { name: 'item', until: performance.now() + 900 }; S.items[k]--; log(txt); drawHud(); heroDone(); };
    if (u.blind) return chooseTarget((f) => { f.st.blind = u.blind; done(`You spray <b>${esc(f.label)}</b> in the face. They're blinded!`); }, () => bag(playerTurn, battleItem));
    if (u.aoe) { alive().forEach((f) => damage(f, u.aoe, 'torso', false)); return done('The firecracker goes off in their faces!'); }
    if (u.hp) { S.hp = Math.min(stat('maxHp'), S.hp + u.hp); floatAt(posX('hero'), 120, '+' + u.hp, 'heal'); }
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
    else { log('<em>You try to run, but they cut you off!</em>'); await sleep(500); heroDone(); }
  }

  function damage(f, amt, part, crit) {
    amt = Math.max(1, Math.round(amt));
    f.hp -= amt;
    const now = performance.now();
    f.fx.flash = now + 160; f.fx.shake = now + 260; f.fx.hit = now + 480;
    floatAt(f.x, 70, (crit ? amt + '!' : amt), crit ? 'crit' : 'hurt');
    const L = D.PARTS[part].limb;
    let broke = null;
    if (L && f.hp > 0) {
      f.limbs[L] -= amt * (B.limbX || 1);
      const st = { head: 'concussed', arms: 'disarmed', legs: 'crippled' }[L];
      if (f.limbs[L] <= 0 && !f.st[st]) { f.st[st] = L === 'head' ? 2 : 1; broke = st; if (L === 'head') f.st.stunned = 2; }
    }
    if (f.hp <= 0) { f.fadeAt = now + 1800; } // lies there a moment, then fades
    return broke;
  }

  async function act(k, f, part, who = 'hero') {
    const ally = who === 'ally', m = (ally ? D.ALLY_MOVES : D.MOVES)[k], F = fighter(who);
    menu('', []);
    if (ally) S.ally.sp = clamp(S.ally.sp - m.sp, 0, aStat('maxSp')); else S.sp = clamp(S.sp - m.sp, 0, stat('maxSp'));
    drawHud();
    const done = ally ? afterAlly : afterPlayer;
    if (ally && k === 'taunt') {
      B.taunt = true; view.allyPose = { name: m.pose, until: performance.now() + 900 };
      log('Aoife whistles at them: "Hey! Over here, handsome." They turn on <b>her</b> this round.');
      await sleep(450); return done();
    }
    if (ally && k === 'patch') {
      view.allyPose = { name: m.pose, until: performance.now() + 900 };
      const heroLow = S.hp / stat('maxHp') <= S.ally.hp / aStat('maxHp');
      const amt = Math.round((heroLow ? stat('maxHp') : aStat('maxHp')) * m.heal);
      if (heroLow) { S.hp = Math.min(stat('maxHp'), S.hp + amt); B.ps.bleed = 0; floatAt(posX('hero'), 120, '+' + amt, 'heal'); log(`Aoife patches you up. <b>+${amt} HP.</b>`); }
      else { S.ally.hp = Math.min(aStat('maxHp'), S.ally.hp + amt); B.as.bleed = 0; floatAt(posX('ally'), 120, '+' + amt, 'heal'); log(`Aoife patches herself up. <b>+${amt} HP.</b>`); }
      drawHud(); await sleep(450); return done();
    }
    if (k === 'guard') { B.guard = true; log('You raise your guard and breathe.'); return heroDone(); }
    if (k === 'intimidate') {
      const t = f || alive()[0];
      if (t.boss) { log(`<b>${esc(t.label)}</b> laughs at you.`); return heroDone(); }
      const c = 10 + (1 - t.hp / t.maxHp) * 60 + (t.st.disarmed ? 15 : 0) + (t.coward ? 20 : 0) + S.lvl * 2;
      if (Math.random() * 100 < c && !t.st.crippled) {
        setMood('grin', 1500); log(`You stare <b>${esc(t.label)}</b> down. They run!`); t.hp = 0; t.fled = true; t.fadeAt = performance.now() + 500;
        B.loot = (B.loot || 0) + Math.round(t.xp / 2);
      } else log(`<b>${esc(t.label)}</b> isn't scared${t.st.crippled ? ' — they can barely walk anyway' : ''}.`);
      await sleep(500); return afterPlayer();
    }
    if (m.pose === 'special') await cutIn(ally ? 'ally' : 'hero', { who: who, name: m.name, sub: ally ? 'Aoife' : S.name });
    const pose = { name: m.pose || 'punch', until: performance.now() + (m.hits || m.all ? 950 : 650) };
    if (ally) { view.allyFx.lunge = performance.now() + 320; view.allyPose = pose; } else { view.heroFx.lunge = performance.now() + 320; view.heroPose = pose; }
    await sleep(200);
    const w = F.w, who_ = ally ? 'Aoife: ' : '';
    const targets = m.all ? alive() : [f];
    B.limbX = m.limbX || 1;
    for (const t of targets) {
      const p = m.part || part || 'torso';
      for (let h = 0; h < (m.hits || 1); h++) {
        if (t.hp <= 0) break;
        if (Math.random() * 100 >= hitChance(m, t, p, who)) { floatAt(t.x, 80, 'miss', 'miss'); sfx('miss'); log(`${who_}${m.name} on ${esc(t.label)} — miss.`); await sleep(260); continue; }
        const crit = Math.random() * 100 < 5 + F.agi / 2;
        let dmg = (F.str + w.atk) * m.pow * D.PARTS[p].mult * (0.85 + Math.random() * 0.3) * (crit ? 1.5 : 1);
        if (!m.pierce) dmg -= t.def * 0.6;
        if (F.ps.weaken > 0) dmg *= 0.75;
        sfx(crit ? 'crit' : 'hit');
        const broke = damage(t, dmg, p, crit);
        let line = `${who_}${m.name} → ${esc(t.label)}'s ${D.PARTS[p].name.toLowerCase()}: ${Math.max(1, Math.round(dmg))}${crit ? ' <b>critical!</b>' : '.'}`;
        if (broke) line += ` <b>${{ concussed: 'Concussed!', disarmed: 'Their arms give out!', crippled: 'Their legs buckle!' }[broke]}</b>`;
        if (t.hp > 0 && ((p === 'head' && Math.random() < 0.2) || (m.stun && Math.random() * 100 < m.stun))) { t.st.stunned = Math.max(t.st.stunned || 0, 1); line += ' Dazed!'; }
        if (t.hp > 0 && m.knock && Math.random() * 100 < m.knock) { t.st.down = 1; line += ' Knocked down!'; }
        if (t.hp <= 0) line += ` <b>${esc(t.label)} goes down.</b>`;
        log(line);
        await sleep(m.hits ? 220 : 350);
      }
    }
    B.limbX = 1;
    done();
  }
  async function afterPlayer() { return heroDone(); }
  // after the hero's action: Aoife's turn if she's standing, then the enemies
  async function heroDone() {
    if (!alive().length) { await sleep(900); return endBattle('win'); }
    if (B.opt.tut === 3 && !S.ally) await aoifeJoins();
    if (allyUp()) return allyTurn();
    enemyPhase();
  }
  async function afterAlly() {
    if (!alive().length) { await sleep(900); return endBattle('win'); }
    enemyPhase();
  }
  function allyTurn() {
    view.front = 'ally';
    drawHud();
    if (B.as.stun > 0) { B.as.stun--; log('<em>Aoife is stunned!</em>'); return enemyPhase(); }
    menu(`Aoife · ${S.ally.hp} HP · ${S.ally.sp} SP`, Object.entries(D.ALLY_MOVES).map(([k, m]) => ({
      label: m.name, sub: m.sp ? `${m.sp} SP` : 'free', disabled: m.sp > S.ally.sp, help: m.txt,
      on: () => (m.self || m.all ? act(k, null, null, 'ally') : chooseTarget((f) => choosePart(k, f, 'ally'), allyTurn)),
    })));
  }
  async function aoifeJoins() {
    joinAlly();
    view.ally = 'back'; view.front = 'ally'; view.allyPose = { name: 'special', until: performance.now() + 1200 }; view.allyFx = {};
    sfx('up');
    log('<b>Someone drops from the fire escape and lands beside you.</b>');
    await sleep(700);
    const heal = Math.round(stat('maxHp') * 0.3);
    S.hp = Math.min(stat('maxHp'), S.hp + heal); floatAt(posX('hero'), 120, '+' + heal, 'heal');
    drawHud();
    await talk(TUT.join());
    log(`Aoife shoves an energy gel into your hand. <b>+${heal} HP.</b>`);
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
    if (B.ps.bleed > 0 && S.hp > 0) { const b = Math.max(2, Math.round(stat('maxHp') * 0.05)); S.hp -= b; B.ps.bleed--; log(`<em>You bleed for ${b}.</em>`); floatAt(posX('hero'), 120, b, 'hurt'); }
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
    // Aoife: always the target while she taunts, otherwise 40% of the time
    if (allyUp() && (B.taunt || Math.random() < 0.4)) {
      for (let h = 0; h < hits; h++) {
        if (Math.random() * 100 >= chance - (aStat('agi') - stat('agi')) * 2) { floatAt(posX('ally'), 110, 'miss', 'miss'); sfx('miss'); log(`${esc(f.label)}: <i>${esc(name)}</i> — Aoife slips it.`); continue; }
        let dmg = (f.atk + (f.st.rage || 0)) * pow * (0.85 + Math.random() * 0.3) - aStat('def') * 0.6;
        if (f.st.disarmed) dmg *= 0.6;
        dmg = Math.max(1, Math.round(dmg));
        S.ally.hp = Math.max(0, S.ally.hp - dmg);
        const now = performance.now();
        view.allyFx.flash = now + 150; view.allyFx.shake = now + 260;
        sfx('hurt'); floatAt(posX('ally'), 110, dmg, 'hurt');
        let line = `${esc(f.label)}: <i>${esc(name)}</i> — <em>Aoife takes ${dmg}</em>.`;
        if (fx === 'stun' && Math.random() < 0.3) { B.as.stun = 1; line += ' <em>She\'s stunned!</em>'; }
        if (S.ally.hp <= 0) line += ' <b>Aoife goes down!</b>';
        log(line); drawHud();
        if (S.ally.hp <= 0) break;
        await sleep(200);
      }
      return;
    }
    for (let h = 0; h < hits; h++) {
      if (Math.random() * 100 >= chance) { floatAt(posX('hero'), 110, 'miss', 'miss'); sfx('miss'); log(`${esc(f.label)}: <i>${esc(name)}</i> — you dodge.`); continue; }
      let dmg = (f.atk + (f.st.rage || 0)) * pow * (0.85 + Math.random() * 0.3) - stat('def') * 0.6;
      if (f.st.disarmed) dmg *= 0.6;
      if (B.guard) dmg *= 0.5;
      dmg = Math.max(1, Math.round(dmg));
      S.hp = Math.max(B.opt.tut === 1 ? 1 : 0, S.hp - dmg); // the first tutorial fight can't be lost
      const now = performance.now();
      view.heroFx.flash = now + 150; view.heroFx.shake = now + 260; view.flash = now + 120;
      sfx('hurt'); floatAt(posX('hero'), 110, dmg, 'hurt'); if (S.hp > 0) setMood('shock', 600);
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
      log(`<b>Victory.</b> +${xp} XP, +$${cash}.`); mood = { name: 'happy', until: performance.now() + 2500 };
      gainXp(xp);
      drawHud(); save();
      opt.onWin();
    } else if (res === 'fled') {
      drawHud(); district(opt.district);
    } else {
      const lost = Math.floor(S.cash / 2);
      S.cash -= lost; S.night++; S.time = 5; S.hp = Math.ceil(stat('maxHp') / 2); S.sp = stat('maxSp');
      if (S.ally) { S.ally.hp = Math.ceil(aStat('maxHp') / 2); S.ally.sp = aStat('maxSp'); }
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
      if (S.ally) { S.ally.hp = Math.min(aStat('maxHp'), S.ally.hp + (S.ally.hp > 0 ? 10 : 0)); S.ally.sp = aStat('maxSp'); }
      sfx('up');
      log(`<b>Level ${S.lvl}!</b> Stronger, tougher, faster (+1 more ${extra.toUpperCase()}).`);
      Object.values(D.MOVES).filter((m) => m.lvl === S.lvl).forEach((m) => log(`<u>New move:</u> <b>${esc(m.name)}</b> — ${esc(m.txt)}`));
    }
  }

  // ------------------------------------------------------------------ options sheet
  // an overlay over whatever is on screen: it never touches the game's own menu
  const canFull = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  async function toggleFull() {
    try {
      if (isFull()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else {
        const el = document.documentElement;
        await (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' });
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
      }
    } catch (e) { /* the browser said no */ }
  }
  let sheet = null;
  function options() {
    if (sheet) return;
    const prev = document.activeElement;
    sheet = document.createElement('div');
    sheet.className = 'sheet';
    const SPEEDS = [[1, 'Normal'], [1.5, 'Fast'], [2.5, 'Fastest']], TEXTS = [[1, 'Normal'], [2, 'Fast'], [3, 'Instant']];
    const cyc = (list, v) => list[(list.findIndex(([x]) => x === v) + 1) % list.length][0];
    const name = (list, v) => (list.find(([x]) => x === v) || list[0])[1];
    const rows = () => [
      ['sound', 'Sound', OPT.sound ? 'On' : 'Off', () => (OPT.sound = !OPT.sound)],
      ['haptics', 'Vibration', OPT.haptics ? 'On' : 'Off', () => { OPT.haptics = !OPT.haptics; buzz('up'); }, !navigator.vibrate],
      ['text', 'Text speed', name(TEXTS, OPT.text), () => (OPT.text = cyc(TEXTS, OPT.text))],
      ['speed', 'Battle speed', name(SPEEDS, OPT.speed), () => (OPT.speed = cyc(SPEEDS, OPT.speed))],
      ['full', 'Fullscreen', isFull() ? 'On' : 'Off', toggleFull, !canFull()],
    ];
    function render() {
      sheet.innerHTML = `<div class="box"><h3>Options</h3>${rows().filter((r) => !r[4]).map(([k, l, v]) => `<button data-k="${k}"><span>${l}</span><b>${v}</b></button>`).join('')}
        <button data-k="close" class="close"><span>Back to the game</span></button></div>`;
      sheet.querySelectorAll('button').forEach((b) => b.addEventListener('click', async () => {
        if (b.dataset.k === 'close') return close();
        const r = rows().find(([k]) => k === b.dataset.k); await r[3](); saveOpt(); sfx('blip'); render();
        sheet.querySelector(`[data-k="${b.dataset.k}"]`).focus();
      }));
    }
    function close() { sheet.remove(); sheet = null; prev && prev.focus && prev.focus({ preventScroll: true }); }
    sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });
    sheet.close = close;
    render();
    document.body.append(sheet);
    sheet.querySelector('button').focus();
  }
  document.addEventListener('fullscreenchange', () => { if (sheet) { sheet.close(); options(); } });
  // keyboard inside the sheet: arrows move, Escape closes, nothing reaches the game behind it
  document.addEventListener('keydown', (e) => {
    if (!sheet) return;
    e.stopImmediatePropagation();
    const bs = [...sheet.querySelectorAll('button')], i = bs.indexOf(document.activeElement);
    if (e.key === 'Escape' || e.key === 'x') { e.preventDefault(); sheet.close(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].focus(); }
  }, true);

  // ------------------------------------------------------------------ phone comforts
  // keep the screen awake while playing; let go when the tab is hidden
  let lock = null;
  async function wake() { try { if ('wakeLock' in navigator && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => (lock = null)); } } catch (e) { /* not allowed */ } }
  document.addEventListener('pointerdown', () => {
    wake();
    if (actx && actx.state === 'suspended') actx.resume(); // iOS: audio only starts from a touch
  }, { passive: true });
  // the game saves on every hideout visit; also save when the app is put away or closed
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (S && !B) save(); if (actx) actx.suspend(); }
    else { wake(); if (actx) actx.resume(); }
  });
  window.addEventListener('pagehide', () => { if (S && !B) save(); });
  // no long-press menus or picture dragging on the game
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('.stage, #hud, .menu')) e.preventDefault(); });
  // turn-your-phone hint: phones held upright get a nudge (dismissable, remembered)
  const rot = document.createElement('div');
  rot.className = 'rotate';
  rot.innerHTML = '<div><div class="ph"></div><p>Turn your phone sideways<br><small>The game is made for landscape.</small></p><button class="btn">Play upright anyway</button></div>';
  rot.querySelector('button').onclick = () => { try { localStorage.setItem('pv-upright', '1'); } catch (e) { /* ok */ } document.body.classList.add('upright-ok'); };
  try { if (localStorage.getItem('pv-upright')) document.body.classList.add('upright-ok'); } catch (e) { /* ok */ }
  document.body.append(rot);

  // ------------------------------------------------------------------ boot
  A.load((d, n) => { const p = $('#prog'); if (p) p.textContent = Math.round((d / n) * 100) + '%'; }).then(title);
}
