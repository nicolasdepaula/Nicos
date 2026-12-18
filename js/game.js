// Downtown Exorcist: screens, menus, adventure loop and turn-based combat.
{
  const D = PV.data, A = PV.art, C = D.CHAR;
  const $ = (s, el = document) => el.querySelector(s);
  const scr = $('#screen'), hud = $('#hud');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // ------------------------------------------------------------------ options (kept apart from the save)
  const OKEY = 'pixel-vigilante-options';
  const OPT = Object.assign({ sound: true, music: 0.6, haptics: true, text: 1, speed: 1 }, (() => { try { return JSON.parse(localStorage.getItem(OKEY)) || {}; } catch (e) { return {}; } })());
  const saveOpt = () => { try { localStorage.setItem(OKEY, JSON.stringify(OPT)); } catch (e) { /* storage may be blocked */ } };
  // every pause in the game goes through here, so battle speed shortens them all
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms / OPT.speed));
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const KEY = 'pixel-vigilante-v1';
  // save slots: slot 1 keeps the original key (older saves land there), 2 and 3 get their own
  const SLOTS = 3, slotKey = (n) => (n === 1 ? KEY : KEY + '-s' + n);
  let SLOT = (() => { try { return Math.min(SLOTS, Math.max(1, +localStorage.getItem('pv-slot') || 1)); } catch (e) { return 1; } })();
  const setSlot = (n) => { SLOT = n; try { localStorage.setItem('pv-slot', String(n)); } catch (e) { /* ok */ } };

  let S = null; // save state

  // ------------------------------------------------------------------ sound (tiny synth blips)
  let actx = null;
  // a short buzz on phones: a tap, a hit landing on you, a big moment
  const BUZZ = { ring: [180, 90, 180], blip: 6, hit: 18, crit: [30, 40, 50], hurt: [40, 30, 40], up: 20 };
  function buzz(kind) { if (OPT.haptics && navigator.vibrate) try { navigator.vibrate(BUZZ[kind] || 0); } catch (e) { /* not allowed yet */ } }
  function sfx(kind) {
    buzz(kind);
    if (!OPT.sound) return;
    try {
      if (kind === 'thunder') { // a low rumble of filtered noise (only once sound has started)
        if (!actx) return;
        const n = actx.sampleRate * 2.2, buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
        let v = 0; for (let i = 0; i < n; i++) { v = (v + (Math.random() * 2 - 1) * 0.08) * 0.985; d[i] = v; }
        const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), t = actx.currentTime;
        f.type = 'lowpass'; f.frequency.value = 220; src.buffer = buf;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
        src.connect(f).connect(g).connect(actx.destination); src.start(t); return;
      }
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (kind === 'knock') { // knuckles on an old wooden door
        const t = actx.currentTime;
        [0, 0.13].forEach((d) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle';
          o.frequency.setValueAtTime(190, t + d); o.frequency.exponentialRampToValueAtTime(70, t + d + 0.09);
          g.gain.setValueAtTime(0.5, t + d); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.11);
          o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + 0.12); });
        return;
      }
      if (kind === 'hiss' || kind === 'step' || kind === 'keys') { // filtered noise: bus doors, wet footsteps, a keyboard
        const t = actx.currentTime, len = { hiss: 1.1, step: 0.12, keys: 0.03 }[kind];
        const shot = (at, vol, freq, type, dur) => {
          const n = Math.ceil(actx.sampleRate * dur), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
          for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
          const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
          src.buffer = buf; f.type = type; f.frequency.value = freq;
          g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.05, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
          src.connect(f).connect(g).connect(actx.destination); src.start(at); src.stop(at + dur + 0.02);
        };
        if (kind === 'hiss') shot(t, 0.22, 2600, 'highpass', len);
        else if (kind === 'step') [0, 0.42, 0.84, 1.26].forEach((d, i) => shot(t + d, 0.3 - i * 0.04, 700, 'lowpass', len));
        else for (let i = 0; i < 14; i++) shot(t + i * 0.07 + Math.random() * 0.04, 0.08 + Math.random() * 0.05, 3200 + Math.random() * 1800, 'bandpass', len);
        return;
      }
      if (kind === 'chime') { // the little bell over a shop door
        const t = actx.currentTime;
        [[1568, 0], [2093, 0.09], [1760, 0.2], [2349, 0.29]].forEach(([fq, d]) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine';
          o.frequency.setValueAtTime(fq, t + d); g.gain.setValueAtTime(0.06, t + d); g.gain.exponentialRampToValueAtTime(0.0005, t + d + 0.9);
          o.connect(g).connect(actx.destination); o.start(t + d); o.stop(t + d + 0.95); });
        return;
      }
      const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      const set = { ring: ['square', 1320, 0.35, 0.04], blip: ['square', 660, 0.04, 0.05], hit: ['sawtooth', 140, 0.12, 0.12], miss: ['triangle', 320, 0.1, 0.06], crit: ['square', 90, 0.2, 0.16], hurt: ['sawtooth', 90, 0.18, 0.14], up: ['square', 520, 0.3, 0.07] }[kind];
      o.type = set[0]; o.frequency.setValueAtTime(set[1], t);
      o.frequency.exponentialRampToValueAtTime(kind === 'up' ? set[1] * 2 : set[1] * 0.5, t + set[2]);
      g.gain.setValueAtTime(set[3], t); g.gain.exponentialRampToValueAtTime(0.001, t + set[2]);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + set[2]);
    } catch (e) { /* audio is optional */ }
  }

  // ------------------------------------------------------------------ save / stats
  function newState(name, skipTutorial, job) {
    const s = {
      v: 1, name, tut: skipTutorial ? 0 : 1, seen: {}, lvl: 1, xp: 0, cash: 15, night: 1, time: 5, justice: 0, kos: 0,
      base: { maxHp: 38, maxSp: 9, str: 7, def: 4, agi: 6, vit: 2, ins: 2, wil: 2 }, apts: 0,
      items: { bandage: 2, energy: 1 },
      // gear: what each of you wears (ids from WEAPONS / GEAR), and the spare pieces you carry
      eq: { hero: { ...noGear(), torso: 'hoodie', legs: 'jeans', feet: 'sneakers' }, ally: { ...noGear(), torso: 'leather_jacket', feet: 'combat_boots' }, ally2: noGear() },
      inv: {}, skills: {}, pts: 0, known: {}, dex: {}, cdx: {}, play: 0, wins: 0,
      districts: D.DISTRICTS.map(() => ({ prog: 0, cleared: false })), finalDone: false,
    };
    if (job && D.JOBS[job]) { s.job = job; s.base[D.JOBS[job].attr] += 2; } // what he does for a living: +2 to one attribute
    s.hp = s.base.maxHp + 4 * s.base.vit; s.sp = s.base.maxSp + 2 * s.base.wil;
    return s;
  }
  const noGear = () => Object.fromEntries(D.SLOTS.map(([k]) => [k, null]));
  const itemOf = (id) => D.WEAPONS[id] || D.GEAR[id];
  const slotOf = (id) => (D.WEAPONS[id] ? 'weapon' : D.GEAR[id].slot);
  const worn = (who) => Object.values(S.eq[who]).filter(Boolean).map(itemOf);
  // skills: the hero's (S.skills, S.pts) and each companion's own (S.askills[id]; one point per level-up, like the hero's)
  const skillDefs = (who) => (isMate(who) ? D.ALLY_SKILLS : D.SKILLS);
  const learned = (who) => (isMate(who) ? ((S.askills || {})[idOf(who)] || {}) : S.skills);
  const treeOf = (who) => (isMate(who) ? AL(who).tree || [] : Object.keys(D.SKILLS));
  const ptsOf = (who) => (isMate(who) ? Math.max(0, S.lvl - 1 - Object.keys(learned(who)).length) : S.pts);
  function canLearn(id, who = 'hero') {
    const k = skillDefs(who)[id], L = learned(who);
    return !L[id] && S.lvl >= k.lvl && (!k.req || L[k.req]) && (!k.any || k.any.some((x) => L[x]));
  }
  const pending = (who) => !!S && (!isMate(who) || allyIn(who)) && ptsOf(who) > 0 && treeOf(who).some((id) => canLearn(id, who));
  const apPending = (who) => who === 'hero' && !!S && S.apts > 0 && !B;
  const pendingAll = () => !!S && (pending('hero') || MATES.some(pending) || (S.apts > 0 && !B));
  // learned passive skills, whoever's
  const passive = (k, who = 'hero') => Object.keys(learned(who)).reduce((t, id) => t + ((skillDefs(who)[id].passive || {})[k] || 0), 0);
  const bonus = (who, k) => worn(who).reduce((t, g) => t + (g[k] || 0), 0) + passive(k, who);
  // share of a damage type that someone's gear blocks (capped)
  const resOf = (who, type) => Math.min(0.6, worn(who).reduce((t, g) => t + ((g.res || {})[type] || 0), 0));
  // a principle weapon lifts its principle's attribute; an exorcist's oath lifts theirs
  const prBonus = (who, k) => { const w = weaponOf(who), wp = w && D.WEAPONS[w].pr, op = prOfWho(who);
    return (wp && D.PR_ATTR[wp] === k ? D.WEAPON_BONUS : 0) + (op && D.PR_ATTR[op] === k ? D.OATH_BONUS : 0); };
  const derived = (k, get) => (k === 'maxHp' ? 4 * get('vit') : k === 'maxSp' ? 2 * get('wil') : 0);
  const stat = (k) => (S.base[k] || 0) + bonus('hero', k) + prBonus('hero', k) + derived(k, stat);
  // the companions: two slots beside the hero. 'ally' (S.allyId, S.ally, S.eq.ally) and 'ally2'
  // (S.allyId2, S.ally2, S.eq.ally2). They grow with the hero's level; S.ally / S.ally2 hold their
  // current HP / SP while they're in the party (null when the slot is empty)
  const MATES = ['ally', 'ally2'];
  const isMate = (who) => who === 'ally' || who === 'ally2';
  const idOf = (who) => (who === 'ally2' ? S && S.allyId2 : (S && S.allyId) || 'sayu');
  const AL = (who = 'ally') => D.ALLIES[idOf(who) || 'sayu'];
  const aStat = (k, who = 'ally') => (AL(who).base[k] ?? 2) + (AL(who).grow[k] || 0) * (S.lvl - 1) + bonus(who, k) + prBonus(who, k) + derived(k, (j) => aStat(j, who));
  const statOf = (who, k) => (isMate(who) ? aStat(k, who) : stat(k));
  const mate = (who) => (isMate(who) ? S[who] : S); // whoever's HP / SP
  const she = (who) => (AL(who).his === 'his' ? 'he' : 'she'), her = (who) => AL(who).his || 'her';
  const cap = (t) => t[0].toUpperCase() + t.slice(1);
  const healed = (who, v) => Math.round(v * (1 + 0.03 * statOf(who, 'vit'))); // Vitality: +3% a point
  const willMul = (who) => 1 + 0.04 * statOf(who, 'wil'); // Will: oath skills, +4% a point
  const weaponOf = (who) => (S.eq[who] || {}).weapon;
  const allyIn = (who = 'ally') => !!(S && S[who]);
  const allyUp = (who = 'ally') => allyIn(who) && S[who].hp > 0;
  const matesIn = () => MATES.filter((w) => allyIn(w));
  const matesUp = () => MATES.filter((w) => allyUp(w));
  function joinAlly(who = 'ally') { S[who] = { hp: aStat('maxHp', who), sp: aStat('maxSp', who) }; }
  // a different companion takes a slot; the one before keeps their gear for when they're back
  function setAlly(id, gear, who = 'ally') {
    const key = who === 'ally2' ? 'allyId2' : 'allyId', was = who === 'ally2' ? S.allyId2 : S.allyId || 'sayu';
    if (was === id) return;
    S.gear = S.gear || {}; if (was && S.eq[who]) S.gear[was] = S.eq[who];
    S[key] = id; S.eq[who] = S.gear[id] || { ...noGear(), ...gear };
  }
  // the second slot empties (they keep their gear for later)
  function dropAlly2() { if (S.allyId2) { S.gear = S.gear || {}; S.gear[S.allyId2] = S.eq.ally2; } S.ally2 = null; S.allyId2 = null; S.eq.ally2 = noGear(); }
  // everyone back to full
  function fullHeal() { S.hp = stat('maxHp'); S.sp = stat('maxSp'); matesIn().forEach((w) => { S[w].hp = aStat('maxHp', w); S[w].sp = aStat('maxSp', w); }); }
  const xpNext = () => Math.round(25 * S.lvl ** 1.6);
  const rank = () => D.RANKS.filter(([n]) => S.justice >= n).pop()[1];
  function save() { if (FREE) return; codexCheck(); achSync(S); S.saved = Date.now(); try { localStorage.setItem(slotKey(SLOT), JSON.stringify(S)); } catch (e) { /* storage may be blocked */ } }
  function loadSave(n = SLOT) {
    try {
      const s = JSON.parse(localStorage.getItem(slotKey(n)));
      if (!s || s.v !== 1) return null;
      delete s.look; // saves from the character-creator days
      s.seen = s.seen || {};
      // the healing skills are gone (no healing but items and Blanche): a learned one gives its point back
      if (s.skills && s.skills.wind) { delete s.skills.wind; s.pts = (s.pts || 0) + 1; }
      Object.values(s.askills || {}).forEach((a) => delete a.vigil);
      s.dex = s.dex || {}; s.cdx = s.cdx || {}; s.play = s.play || 0; s.wins = s.wins || 0; // saves from before the codex
      if (s.tut > 1) s.tut = 0; // saves from the old phone tutorial
      if (!s.eq) { // saves from before equipment and the skill tree
        s.eq = { hero: noGear(), ally: noGear() }; s.inv = {}; s.skills = {}; s.known = {}; s.pts = Math.max(0, s.lvl - 1);
        const old = { knuckles: 'knuckles', bat: 'club', tonfa: 'club', pipe: 'club' };
        (s.owned || []).forEach((k) => { if (old[k]) s.inv[old[k]] = (s.inv[old[k]] || 0) + 1; });
        delete s.weapon; delete s.owned;
      }
      // the six attributes (saves from before Vitality, Insight and Will): same HP and SP as before
      if (s.base && s.base.vit === undefined) { Object.assign(s.base, { vit: 2, ins: 2, wil: 2 }); s.base.maxHp -= 8; s.base.maxSp -= 4; }
      s.apts = s.apts || 0;
      s.eq.ally2 = s.eq.ally2 || noGear(); // saves from before the second companion slot
      // Kaz carries his Genesis bat (saves from before he had it)
      if (s.metKaz) {
        const kg = s.allyId === 'kaz' ? s.eq.ally : (s.gear = s.gear || {}, s.gear.kaz = s.gear.kaz || noGear());
        if (kg && !kg.weapon && !(s.inv || {}).thorn_bat) kg.weapon = 'thorn_bat';
      }
      return s;
    } catch (e) { return null; }
  }

  // ------------------------------------------------------------------ stage (canvas + render loop)
  let stage = null; // {cv, ctx, ov, view}
  const view = { scene: 'title', hero: null, enemies: [], fx: {}, pose: {} };
  function makeStage(cls = '') {
    const wrap = document.createElement('div');
    wrap.className = 'stage box ' + cls;
    wrap.innerHTML = `<canvas width="${A.W}" height="${A.H}"></canvas><div class="ov"></div>`;
    const cv = wrap.querySelector('canvas'), ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    stage = { wrap, cv, ctx, ov: wrap.querySelector('.ov') };
    cv.addEventListener('click', (e) => stageTap(e));
    return wrap;
  }
  const rain = Array.from({ length: 140 }, () => [Math.random() * A.W * 1.5, Math.random() * A.H, 3 + Math.random() * 3]);
  // The canvas is rendered at the screen's real (device) resolution. Plain sprites are drawn
  // at a whole number of device pixels per art pixel and at integer positions. Hero composites
  // are finer grids (.res cells per art pixel) and are scaled smoothly to the same size.
  let DPU = 1; // device pixels per logical stage unit
  // On a landscape screen wider than 16:9 the stage widens to fill it: SW logical units wide
  // (always 216 tall). Backdrops and artwork cover the whole width; the fight and the people
  // keep to the 384-wide middle, OX units in from the left edge.
  let SW = A.W, OX = 0;
  const q = (sc) => Math.max(1, Math.round(sc * DPU)) / DPU; // snap a sprite scale to whole device pixels
  const scaleOf = (im, sc) => (im.res > 1 ? sc / im.res : q(sc)); // logical units per image pixel
  function blit(x, im, lx, ly, sc) {
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (im.res > 1) {
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(im, Math.round((lx + OX) * DPU), Math.round(ly * DPU), Math.round(im.width * sc * DPU), Math.round(im.height * sc * DPU));
      x.imageSmoothingEnabled = false;
    } else {
      const P = Math.round(sc * DPU);
      x.drawImage(im, Math.round((lx + OX) * DPU), Math.round(ly * DPU), im.width * P, im.height * P);
    }
    x.setTransform(DPU, 0, 0, DPU, OX * DPU, 0);
  }
  function fitCanvas() {
    const cv = stage.cv, r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    SW = r.height ? Math.max(A.W, Math.min(A.W * 1.45, Math.round((A.H * r.width) / r.height))) : A.W;
    OX = (SW - A.W) / 2;
    const w = Math.max(SW, Math.round(r.width * dpr)), h = Math.round((w * A.H) / SW);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; stage.ctx.imageSmoothingEnabled = false; }
    DPU = w / SW;
  }
  // the possession aura: the ring slowly turning and breathing behind someone
  function drawAura(x, cx, cy, size, t, alpha = 1, grow = 0) {
    const im = A.img.fx_aura; if (!im || !im.width) return;
    const s = size * (1 + 0.04 * Math.sin(t / 260) + grow), r = t / 2400;
    x.save(); x.imageSmoothingEnabled = true; x.globalCompositeOperation = 'lighter';
    x.globalAlpha = alpha * (0.75 + 0.2 * Math.sin(t / 330));
    x.translate(cx, cy); x.rotate(r); x.drawImage(im, -s / 2, -s / 2 * (im.height / im.width), s, s * (im.height / im.width));
    x.restore();
  }
  // a daemon's miasma: dark violet and crimson smoke welling up and drifting around (cx, cy)
  function drawMiasma(x, cx, cy, rw, rh, t, alpha = 1, n = 10) {
    x.save(); x.globalCompositeOperation = 'source-over';
    for (let i = 0; i < n; i++) {
      const ph = i * 2.39, life = ((t / 5200 + i / n) % 1), a = Math.sin(life * Math.PI) * alpha;
      const px = cx + Math.sin(t / 1700 + ph) * rw * 0.38 + Math.cos(t / 2600 + ph * 2) * rw * 0.12;
      const py = cy + rh * 0.5 - life * rh, r = rw * (0.22 + 0.12 * Math.sin(t / 900 + ph)) * (0.7 + life * 0.6);
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      const red = i % 3 === 0;
      g.addColorStop(0, red ? `rgba(130,12,50,${0.6 * a})` : `rgba(60,8,85,${0.68 * a})`);
      g.addColorStop(0.5, red ? `rgba(85,0,35,${0.32 * a})` : `rgba(40,0,60,${0.38 * a})`);
      g.addColorStop(1, 'rgba(10,0,15,0)');
      x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
    }
    x.restore();
  }
  // the ghost: swaying, breathing, flickering, with two faint smears trailing below it
  function drawGhost(x, cx, cy, size, t, alpha) {
    const im = A.img.fx_ghost; if (!im || !im.width || alpha <= 0) return;
    const w = size * (im.width / im.height) * (1 + 0.03 * Math.sin(t / 520)), h = size * (1 + 0.04 * Math.sin(t / 610));
    const flick = 0.78 + 0.22 * Math.sin(t / 83) * Math.sin(t / 37 + 1);
    const sway = Math.sin(t / 700) * 6;
    x.save(); x.imageSmoothingEnabled = true;
    [[24, 0.12], [12, 0.22]].forEach(([dy, a]) => { // smears
      x.globalAlpha = alpha * a; x.drawImage(im, cx - w / 2 - sway * 0.6, cy - h / 2 + dy, w, h);
    });
    x.translate(cx + sway, cy); x.rotate(Math.sin(t / 900) * 0.05);
    x.globalAlpha = alpha * 0.8 * flick; x.drawImage(im, -w / 2, -h / 2, w, h);
    x.globalCompositeOperation = 'lighter'; x.globalAlpha = alpha * 0.18 * flick; x.drawImage(im, -w / 2, -h / 2, w, h);
    x.restore();
  }
  // where the right hand is in each combat pose (sprite pixels); a held weapon is drawn there
  const HANDS = {
    hero: { back: [114, 92], punch: [148, 48], kick: [104, 82], special: [140, 82] },
    aoife: { back: [118, 131], punch: [126, 62], kick: [80, 74], special: [125, 88] },
    isabella: {}, // her sabre is drawn into her own sprites (on her hip, or in the swing)
    kaz: { back: [124, 58], punch: [142, 36], kick: [88, 47], special: [134, 72] }, // his bat sits in his right fist
  };
  // small blades sit in the fist: smaller, drawn under the hand so the fingers close over the grip.
  // k: size against a normal weapon; ax, ay: where the grip is in the picture
  const GRIP = { blessed_knife: { k: 0.55, ax: 0.27, ay: 0.73 }, thorn_bat: { k: 0.9, ax: 0.2, ay: 0.82 } };
  const WTILT = { punch: 0.45, special: 0.25 };
  // one story picture, `dt` ms after it was put up
  function drawArt(x, key, dt, W, H) {
    if (key === 'oath') { drawOath(x, W, H, dt); return true; }
    const im = A.img['art_' + key]; if (!im || !im.width) return false;
    const a0 = x.globalAlpha;
    if (SPLASH.has(key)) {
      const e = clamp(dt / 750, 0, 1), out = 1 - Math.pow(1 - e, 3);
      const sc = 1.1 - 0.08 * out + 0.02 * (1 - Math.cos(dt / 2600)) / 2, dx = -26 * (1 - out);
      const sh = Math.min(im.height, (im.width * H) / W), w = W * sc, h = H * sc;
      x.drawImage(im, 0, (im.height - sh) / 2, im.width, sh, (W - w) / 2 + dx, (H - h) / 2, w, h);
      if (dt < 900) { // the light streak
        const k = dt / 900, cx = -W * 0.3 + k * W * 1.6;
        const g = x.createLinearGradient(cx - 60, 0, cx + 60, H * 0.4);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,240,220,${0.35 * (1 - k)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore();
      }
      return true;
    }
    if (key === view.art && view.focus) { // zoomed in on one spot of the picture, easing there
      const f = view.focus, k = clamp((performance.now() - f.t0) / 1400, 0, 1), e = k * k * (3 - 2 * k);
      const z = f.pz + (f.z - f.pz) * e, fx = f.px + (f.x - f.px) * e, fy = f.py + (f.y - f.py) * e;
      const sh = Math.min(im.height, (im.width * H) / W), oy = (im.height - sh) / 2;
      const cx = clamp(fx, 0.5 / z, 1 - 0.5 / z), cy = clamp((fy * im.height - oy) / sh, 0.5 / z, 1 - 0.5 / z);
      const sw = im.width / z, sh2 = sh / z;
      x.drawImage(im, cx * im.width - sw / 2, oy + cy * sh - sh2 / 2, sw, sh2, 0, 0, W, H);
      return true;
    }
    if (key === 'ghosts') { // a strip of four panels, each quarter appearing in turn
      x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
      for (let k = 0; k < 4; k++) {
        const a = clamp((dt - k * 1500) / 700, 0, 1); if (a <= 0) break;
        // each panel covers its quarter, cropped top and bottom if the stage is wide
        const pw = im.width / 4, ph = Math.min(im.height, (pw * H * 4) / W);
        x.globalAlpha = a0 * a; x.drawImage(im, k * pw, (im.height - ph) / 2, pw, ph, (k * W) / 4, 0, W / 4, H);
      }
      x.globalAlpha = a0;
    } else if (WHOLE.has(key)) { // shown whole, on black, however wide or narrow the screen
      const k = Math.min(W / im.width, H / im.height), w = im.width * k, h = im.height * k;
      x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    } else if (im.width / im.height > W / H + 0.05) { // wider than the stage: a slow pan across it
      const sw = (im.height * W) / H, e = clamp(dt / 48000, 0, 1), ease = e * e * (3 - 2 * e);
      x.drawImage(im, (im.width - sw) * ease, 0, sw, im.height, 0, 0, W, H);
    } else if (im.width / im.height < 1.3) { // much narrower than 16:9: shown whole, on black
      const w = (im.width * H) / im.height;
      x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.drawImage(im, (W - w) / 2, 0, w, H);
    } else { // fills the stage: on a wider screen, cropped a little top and bottom
      const sh = Math.min(im.height, (im.width * H) / W);
      x.drawImage(im, 0, (im.height - sh) * (ART_Y[key] ?? 0.5), im.width, sh, 0, 0, W, H);
    }
    return true;
  }
  function frame(t) {
    requestAnimationFrame(frame);
    if (!stage || !document.body.contains(stage.cv)) return;
    fitCanvas();
    const x = stage.ctx, W = SW, H = A.H;
    x.setTransform(DPU, 0, 0, DPU, 0, 0); x.imageSmoothingEnabled = false;
    x.globalAlpha = 1;
    // story artwork fills the picture in place of the scene and the sprites: whatever view.art
    // names (setArt), or at home, the painting of him on the couch. A new picture fades in
    // from the one before it (or from black)
    // while people talk visual-novel style with no picture of their own, the place they're in
    // fills the screen behind them (fading up as the talk starts)
    // Outside a fight, the place is shown that way too, rather than him standing there idle.
    const vnBg = !view.art && (vnEl || !B) && !view.hold && PLACE_ART[view.scene];
    if (vnBg !== view.vnBg) { view.vnBg = vnBg; view.vnBgT0 = t; }
    const artKey = view.art || (view.scene === 'room' ? 'home' : vnBg || null), artIm = artKey && A.img['art_' + artKey];
    const art = artIm && artIm.width ? artIm : null;
    if (art) {
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      const k = view.art && view.artT0 ? clamp((t - view.artT0) / (view.artMs || 450), 0, 1) : vnBg ? clamp((t - view.vnBgT0) / 600, 0, 1) : 1;
      if (k < 1 && vnBg) { drawScene(x, W, H); x.globalAlpha = k; }
      else if (k < 1) {
        if (!(view.artPrev && drawArt(x, view.artPrev, t - view.artPrevT0, W, H))) { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); }
        x.globalAlpha = k;
      }
      drawArt(x, artKey, t - (view.artT0 || t), W, H);
      if (view.miasma && view.art === view.miasma) { // her true form: the miasma pours off the picture
        const k2 = clamp((t - view.artT0) / 2500, 0, 1);
        drawMiasma(x, W * 0.5, H * 0.55, W * 0.9, H * 1.1, t, k2, 14);
        const v = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7);
        v.addColorStop(0, 'rgba(20,0,25,0)'); v.addColorStop(1, `rgba(20,0,25,${(0.55 + 0.1 * Math.sin(t / 700)) * k2})`);
        x.globalAlpha = 1; x.fillStyle = v; x.fillRect(0, 0, W, H);
      }
      x.globalAlpha = 1; x.imageSmoothingEnabled = false;
    } else drawScene(x, W, H);
    if (view.fightMiasma && !art) { // her true form, before the oath: the miasma fills the whole bar
      drawMiasma(x, W * 0.62, H * 0.6, W * 1.1, H * 1.25, t, 0.95, 16);
      const v = x.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, W * 0.7);
      v.addColorStop(0, 'rgba(20,0,25,0)'); v.addColorStop(1, `rgba(20,0,25,${0.6 + 0.1 * Math.sin(t / 700)})`);
      x.fillStyle = v; x.fillRect(0, 0, W, H);
    }
    if (view.fadeOut) { // a picture just taken away fades out over whatever is now behind it
      const f = view.fadeOut, k = (t - f.t0) / 420;
      if (k >= 1 || view.art === f.key) view.fadeOut = null;
      else { x.imageSmoothingEnabled = true; x.globalAlpha = 1 - k * k; x.translate(-W * 0.04 * k, 0); drawArt(x, f.key, t - f.from, W, H); x.setTransform(DPU, 0, 0, DPU, 0, 0); x.globalAlpha = 1; x.imageSmoothingEnabled = false; }
    }
    x.setTransform(DPU, 0, 0, DPU, OX * DPU, 0); // the people and the fight: in the middle
    // enemies
    // bosses stand a step closer (bigger, lower) and are drawn over their guards
    [...(art ? [] : view.enemies)].sort((a, b) => !!a.boss - !!b.boss).forEach((e, i) => {
      // standing, recoiling for a moment after a hit, or down on the ground once beaten
      const state = e.hp <= 0 ? (e.fled ? '' : '_down') : e.fx.hit > t ? '_hit' : '';
      const im = A.enemy(e.id, state); if (!im) return;
      const base = footY(e), fx = e.fx, sc = scaleOf(im, bigFoe(e) ? BOSS_SC : 2), w = im.width * sc, h = im.height * sc;
      let ex = e.x - w / 2, ey = base - h + Math.round(Math.sin(t / 380 + i) * 1.2);
      if (fx.shake > t) ex += Math.sin(t / 20) * 4;
      if (fx.lunge > t) { const k = (fx.lunge - t) / 300; ey += Math.sin(k * Math.PI) * 14; }
      if (e.hp <= 0) { const a = (e.fadeAt - t) / 600; if (a <= 0) return; x.globalAlpha = Math.min(1, a); }
      x.fillStyle = '#0008'; x.beginPath(); x.ellipse(e.x, base + 2, w * 0.35, bigFoe(e) ? 7 : 5, 0, 0, 7); x.fill();
      if (e.aura && e.hp > 0) drawAura(x, e.x, ey + h * 0.45, h * 1.15, t, x.globalAlpha);
      if (e.miasma && e.hp > 0) drawMiasma(x, e.x, ey + h * 0.5, Math.max(w, h * 0.6) * 1.9, h * 1.4, t, x.globalAlpha, 14);
      blit(x, im, ex, ey, sc);
      if (e.miasma && e.hp > 0) drawMiasma(x, e.x, ey + h * 0.75, w * 1.4, h * 0.7, t + 2600, x.globalAlpha * 0.55, 5);
      if (fx.flash > t) { x.globalAlpha = 0.85; blit(x, A.white(im), ex, ey, sc); }
      x.globalAlpha = 1;
      e.box = { x: e.x, y: ey };
    });
    // heroes: both on the left. The one whose turn it is takes the front slot (bigger, further
    // right, drawn on top); the other waits a step behind to the left, out of the swing
    if (!art && view.hero === 'back') {
      const team = teamOnStage(), L0 = teamSlots(team), dt = Math.min(1, (t - (view.ft || t)) / 120);
      view.ft = t; view.pk = view.pk || {};
      team.forEach((w) => { const p = view.pk[w], q = L0[w]; view.pk[w] = p ? { x: p.x + (q.x - p.x) * dt, sc: p.sc + (q.sc - p.sc) * dt, y: p.y + (q.y - p.y) * dt } : { ...q }; });
      const drawOne = (who) => {
        const po = (view.pose || {})[who], fx = fxOf(who), L = view.pk[who], bob = { hero: [420, 0], ally: [390, 1], ally2: [405, 2] }[who];
        const pose = po && po.until > t ? po.name : 'back';
        const im = A.hero('c_' + pose, sheetOf(who)), sc = scaleOf(im, L.sc);
        let px = L.x, py = H - im.height * sc + L.y + Math.round(Math.sin(t / bob[0] + bob[1]) * 1.5);
        if (fx.lunge > t) { const q = Math.sin(((fx.lunge - t) / 320) * Math.PI); px += q * 26; py -= q * 18; }
        if (fx.shake > t) px += Math.sin(t / 18) * 5;
        if (who === 'hero' && B && B.ps.blessed) {
          const cx = px + (im.width * sc) / 2, cy = py + (im.height * sc) * 0.5, r = im.height * sc * (0.62 + Math.sin(t / 300) * 0.04);
          const g = x.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
          g.addColorStop(0, 'rgba(127,208,255,0.32)'); g.addColorStop(1, 'rgba(127,208,255,0)');
          x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
        }
        // the weapon in the right hand (not while using an item); a knife goes under the fist
        const wid = S && S.eq && (S.eq[who] || {}).weapon, hand = HANDS[sheetOf(who)][pose];
        const wi = wid && hand && A.weapon(wid), grip = GRIP[wid];
        const drawWeapon = () => {
          if (!(wi && wi.width)) return;
          const k = (0.36 * L.sc) / 1.95 * (wid === 'knuckles' ? 0.55 : grip ? grip.k : 1), ww = wi.width * k, wh = wi.height * k;
          x.save(); x.imageSmoothingEnabled = true;
          x.translate(px + hand[0] * sc, py + hand[1] * sc); x.rotate(WTILT[pose] || 0);
          // hold it a little above the pommel (icons point up and to the right)
          if (wid === 'knuckles') x.drawImage(wi, -ww / 2, -wh / 2, ww, wh);
          else if (grip) x.drawImage(wi, -ww * grip.ax, -wh * grip.ay, ww, wh);
          else x.drawImage(wi, -ww * 0.2, -wh * 0.82, ww, wh);
          x.restore();
        };
        if (grip) drawWeapon();
        blit(x, im, px, py, sc);
        if (who === 'hero' && B && B.ps.blessed) { x.globalAlpha = 0.16 + Math.sin(t / 300) * 0.06; x.globalCompositeOperation = 'lighter'; blit(x, A.tint(im), px, py, sc); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
        if (fx.flash > t) { x.globalAlpha = 0.7; blit(x, A.white(im), px, py, sc); x.globalAlpha = 1; }
        if (!grip) drawWeapon();
      };
      team.slice().sort((a, b) => view.pk[a].sc - view.pk[b].sc).forEach(drawOne); // the ones behind first
    } else if (view.hero === 'front' && !art) {
      const im = A.hero('standard'), sc = scaleOf(im, 1.45);
      const by = (allyIn() || view.sayu ? ['ally'] : []).concat(allyIn('ally2') ? ['ally2'] : []);
      by.forEach((w, i) => {
        const a = A.hero('standard', sheetOf(w)), as = scaleOf(a, 1.4), axc = view.heroX + (i ? -60 : 64), fy = i ? 196 : 198;
        x.fillStyle = '#0008'; x.beginPath(); x.ellipse(axc, fy, 22, 4, 0, 0, 7); x.fill();
        blit(x, a, axc - (a.width * as) / 2, fy - a.height * as + Math.round(Math.sin(t / (i ? 510 : 470) + 2 + i)), as);
      });
      x.fillStyle = '#0008'; x.beginPath(); x.ellipse(view.heroX, 200, 26, 5, 0, 0, 7); x.fill();
      blit(x, im, view.heroX - (im.width * sc) / 2, 200 - im.height * sc + Math.round(Math.sin(t / 500)), sc);
    }
    // the ghost tearing out of a beaten body: it slips out, then rises slowly, swaying and
    // flickering, trailing smears of itself, while the street darkens around it
    if (!art && view.spirits && view.spirits.length) {
      view.spirits = view.spirits.filter((sp) => t - sp.t0 < sp.dur);
      view.spirits.forEach((sp) => {
        const k = (t - sp.t0) / sp.dur; if (k < 0) return;
        // slips out quickly (first 8%), then drifts up slowly and steadily
        const ease = Math.min(k / 0.08, 1) * 0.25 + k * 0.75, sc = scaleOf(sp.im, BOSS_SC), h = sp.im.height * sc;
        const dim = Math.min(1, k * 5, (1 - k) * 4);
        const g = x.createRadialGradient(sp.x, sp.base - h * 0.6, 20, sp.x, sp.base - h * 0.6, 260);
        g.addColorStop(0, 'rgba(20,8,30,0)'); g.addColorStop(1, `rgba(10,4,18,${0.55 * dim})`);
        x.fillStyle = g; x.fillRect(-OX, 0, W, H);
        drawAura(x, sp.x, sp.base - h * 0.5 - ease * 40, h * (1.05 + k * 0.6), t, Math.max(0, 1 - k * 2.2), k);
        drawGhost(x, sp.x, sp.base - h * 0.42 - ease * 70, 150 * Math.min(1, 0.55 + k * 4), t,
          Math.min(1, k * 6) * Math.min(1, (1 - k) * 3.5));
      });
    }
    // remembering it: the ghost hangs faintly over the scene while they talk about it
    if (view.echo) {
      const e = view.echo, a = Math.min(1, (t - e.t0) / 1500) * (e.out ? Math.max(0, 1 - (t - e.out) / 1200) : 1);
      if (a <= 0 && e.out) view.echo = null;
      else if (art) { // up in the archway, between the two of them (where it sits in the picture)
        const s = W / A.W, cy = (A.H * s - H) / 2;
        drawGhost(x, 172 * s - OX, (64 - (t - e.t0) / 700) * s - cy, 72 * s, t, a * 0.55);
      }
      else drawGhost(x, 300, 92 - (t - e.t0) / 400, 140, t, a * 0.5);
    }
    // weapon swings over whoever got hit: pop in, drift, fade
    if (view.swings && view.swings.length) {
      view.swings = view.swings.filter((sw) => t - sw.t0 < sw.dur);
      x.imageSmoothingEnabled = true;
      view.swings.forEach((sw) => {
        const k = (t - sw.t0) / sw.dur, w = 74 * (0.85 + 0.25 * Math.min(1, k * 3)), h = (w * sw.im.height) / sw.im.width;
        x.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
        x.drawImage(sw.im, sw.x - w / 2 + k * 10, sw.y - h / 2 - k * 6, w, h);
      });
      x.globalAlpha = 1; x.imageSmoothingEnabled = false;
    }
    // a thrown blade: out to the target, spinning, and back to the hand
    if (view.throws && view.throws.length) {
      view.throws = view.throws.filter((th) => t - th.t0 < th.dur);
      x.imageSmoothingEnabled = true;
      view.throws.forEach((th) => {
        const k = (t - th.t0) / th.dur, e = k < 0.5 ? k * 2 : 2 - k * 2, s = e * e * (3 - 2 * e);
        const cx = th.x0 + (th.x1 - th.x0) * s, cy = th.y0 + (th.y1 - th.y0) * s - Math.sin(s * Math.PI) * 18, w = 46, h = (w * th.im.height) / th.im.width;
        x.save(); x.translate(cx, cy); x.rotate(k * Math.PI * 6); x.globalAlpha = 0.25; x.drawImage(th.im, -w / 2, -h / 2 + 6, w, h);
        x.globalAlpha = 1; x.drawImage(th.im, -w / 2, -h / 2, w, h); x.restore();
      });
      x.imageSmoothingEnabled = false;
    }
    // rain
    x.setTransform(DPU, 0, 0, DPU, 0, 0);
    const drizzle = DRIZZLE.has(artKey);
    const outdoors = artKey !== 'home' && !SPLASH.has(artKey) && !INDOOR.has(artKey) && !INDOOR.has(view.scene) && !DRY.has(artKey) && !DRY.has(view.scene) && (view.scene !== 'room' || drizzle);
    if (drizzle) { // daytime: a thin, light drizzle, no storm (view.pour: proper daytime rain)
      x.strokeStyle = view.pour ? '#e6eeff5c' : '#e6eeff40'; x.lineWidth = 0.6; x.beginPath();
      rain.forEach((r, i) => { r[1] += r[2] * (view.pour ? 1 : 0.7); r[0] -= r[2] * 0.12; if (r[1] > H) { r[1] = -5; r[0] = Math.random() * (W + 40); } if (view.pour || i % 3 === 0) { x.moveTo(r[0], r[1]); x.lineTo(r[0] + 0.6, r[1] - 4); } });
      x.stroke();
    } else if (outdoors) {
      // a cold wet film over everything, the rain, and lightning from time to time
      x.fillStyle = 'rgba(30,40,80,0.10)'; x.fillRect(0, 0, W, H);
      if (!view.nextBolt) view.nextBolt = t + 5000 + Math.random() * 9000;
      if (t > view.nextBolt) { view.bolt = t; view.nextBolt = t + 9000 + Math.random() * 16000; setTimeout(() => sfx('thunder'), 500 + Math.random() * 900); }
      const bt = t - (view.bolt || -1e9);
      if (bt < 900) {
        const f = bt < 70 ? 0.42 : bt < 140 ? 0.05 : bt < 240 ? 0.3 : 0.3 * (1 - (bt - 240) / 660);
        x.fillStyle = `rgba(210,222,255,${Math.max(0, f)})`; x.fillRect(0, 0, W, H);
      }
      x.strokeStyle = '#9fb4d855'; x.lineWidth = 1; x.beginPath();
      rain.forEach((r) => { r[1] += r[2]; r[0] -= r[2] * 0.25; if (r[1] > H) { r[1] = -5; r[0] = Math.random() * (W + 40); } x.moveTo(r[0], r[1]); x.lineTo(r[0] + 1.5, r[1] - 6); });
      x.stroke();
    }
    if (view.flash > t) { x.fillStyle = '#c8423c55'; x.fillRect(0, 0, W, H); }
    updateTags();
  }
  // the place itself, drawn to cover the stage however wide it is
  function drawScene(x, W, H) {
    if (FIGHT_ART[view.scene]) { // a painting: drawn smoothly
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      const ok = drawArt(x, FIGHT_ART[view.scene], 0, W, H); x.imageSmoothingEnabled = false;
      if (ok) return;
    }
    const sc = A.scene(view.scene), sh = (A.W * H) / W;
    x.drawImage(sc, 0, (A.H - sh) / 2, A.W, sh, 0, 0, W, H);
  }
  // places with a painting: one to talk (or just linger) in front of, and one to fight in
  const DRIZZLE = new Set(['cityday', 'lantern', 'door', 'farewell', 'busstop', 'avenue']); // daytime pictures: drizzle, not storm
  const INDOOR = new Set(['parlour', 'lesson', 'hug', 'blanche', 'clinic', 'house', 'hinside', 'photo', 'cellar', 'cellar_dark', 'shed', 'cereal', 'missions', 'kaz', 'kazbus', 'purrsec', 'purrshop', 'bar', 'barmad', 'barbg', 'jukebox', 'truedaemon']);
  const WHOLE = new Set(['photo', 'trapdoor']); // pictures shown whole, on black, however wide the screen
  const DRY = new Set(['site', 'scaffold', 'meet']); // the rain has stopped (puddles, sun)
  const SPLASH = new Set(['splash', 'isabella', 'kazsplash']); // splash art behind the gear and skill menus
  const ART_Y = { hug: 0.05, busstop: 0.1 }; // where a cropped picture keeps its view (0 = top, default the middle)
  const PLACE_ART = { hollin: 'leave', alley: 'street', parlour: 'parlour', site: 'site', avenue: 'avenue', clinic: 'clinic', house: 'hinside', yard: 'yard', cellar: 'shed', bar: 'barbg' }, FIGHT_ART = { alley: 'fight', site: 'site', house: 'hinside', yard: 'yard', cellar: 'shed', bar: 'barbg' };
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
    document.body.classList.add('play'); document.body.classList.remove('full');
    scr.innerHTML = '';
    scr.append(makeStage());
    const p = document.createElement('div');
    p.className = 'panel';
    p.innerHTML = '<div class="log box" title="Tap to read more"></div><div class="menu box"></div>';
    p.querySelector('.log').addEventListener('click', (e) => { const l = e.currentTarget; l.classList.toggle('open'); l.scrollTop = l.scrollHeight; });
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
  // menus: a short one is a bar along the bottom of the picture, a long one (gear, skills,
  // shop) a panel down the right side, a story choice a column of full sentences
  function menu(title, items, kind) {
    quitOk = false; // the hubs say so again right after their menu: Save & quit only from a safe spot
    const el = $('.menu');
    el.classList.toggle('list', !kind && (items.length > 7 || items.some((it) => it.head)));
    el.classList.toggle('choice', kind === 'choice');
    el.classList.remove('left');
    el.classList.toggle('empty', !items.length);
    const key = (kind || '') + '|' + title + '|' + el.classList.contains('list');
    if (items.length && (key !== el.dataset.key || el.dataset.was === '0')) { el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); }
    el.dataset.key = key; el.dataset.was = items.length ? '1' : '0';
    el.style.setProperty('--n', items.filter((it) => !it.head).length);
    el.innerHTML = (title ? `<h3>${esc(title)}</h3>` : '') + items.map((it, i) =>
      `<button style="--i:${Math.min(i, 12)}" data-i="${i}" ${it.disabled ? 'disabled' : ''} ${it.back ? 'data-back' : ''}${it.head ? ' class="head"' : ''}>${it.icon ? `<img class="ic" src="${it.icon}" alt="">` : ''}<span>${esc(it.label)}</span>${it.sub !== undefined ? `<small>${esc(it.sub)}</small>` : ''}</button>`).join('') + '<div class="help"></div>';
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
  // the HUD: just the party's bars (tap one for their page), and the menu button
  function drawHud() {
    if (!S) { hud.hidden = true; return; }
    hud.hidden = false; hud.className = '';
    const turn = B && B.turn;
    hud.innerHTML = `<div class="party">${party().map((who) => {
      const hp = hpOf(who), mx = statOf(who, 'maxHp');
      return `<button class="chip${hp <= 0 ? ' down' : hp < mx * 0.35 ? ' low' : ''}${turn === who ? ' turn' : ''}" data-who="${who}" title="${esc(whoName(who))}" aria-label="${esc(whoName(who))}: ${hp} of ${mx} HP">
        <canvas width="1" height="1"></canvas><span class="bars"><span class="hpb" style="--v:${pct(hp, mx)}%"><i></i><b>${hp}</b></span><span class="spb" style="--v:${pct(spNow(who), statOf(who, 'maxSp'))}%"><i></i></span></span></button>`;
    }).join('')}</div>
      <button class="mbtn" aria-label="Menu" title="Menu (M)"><span></span><span></span><span></span>${pendingAll() ? '<i class="badge">!</i>' : ''}</button>`;
    hud.querySelector('.mbtn').onclick = () => (deck ? closeMenu() : openMenu());
    hud.querySelectorAll('.chip').forEach((b) => (b.onclick = () => openMenu('party', b.dataset.who, apPending(b.dataset.who) ? 'status' : pending(b.dataset.who) ? 'skills' : 'status')));
    const cvs = hud.querySelectorAll('canvas');
    pixelCanvas(cvs[0], A.face(heroMood()), 40);
    matesIn().forEach((w, i) => { const fc = AL(w).faces, hp = S[w].hp;
      pixelCanvas(cvs[i + 1], A.face(hp <= 0 || hp < aStat('maxHp', w) * 0.35 ? fc[2] : B ? fc[1] : fc[0], AL(w).sheet), 40); });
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

  // ------------------------------------------------------------------ dialogue
  // lines: [speaker, mood, text]. speaker: 'sayu', 'phone' (Sayu calling), 'hero', 'narr'
  // (no portrait), 'tip', or 'e:<enemy id>[:<name>]' (portrait cut from their sprite's head).
  // Resolves when every line has been read; tap, click, Enter, Z or Space moves on.
  const heads = new Map();
  function enemyHead(id) {
    if (heads.has(id)) return heads.get(id);
    const im = A.enemy(id), w = im.width, h = im.height, d = im.getContext('2d').getImageData(0, 0, w, Math.round(h * 0.14)).data;
    let x0 = w, x1 = 0;
    for (let y = 0; y < Math.round(h * 0.14); y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    const side = Math.round(h * 0.27), cx = (x0 + x1) / 2;
    const c = document.createElement('canvas'); c.width = side; c.height = side; c.res = im.res;
    c.getContext('2d').drawImage(im, Math.round(cx - side / 2), 0, side, side, 0, 0, side, side);
    heads.set(id, c); return c;
  }
  // ---- visual-novel stand-ins: when characters talk with no artwork behind them, each shows
  // up big on their own side (the hero on the left, whoever he's talking to on the right). The
  // speaker is lit and steps forward; the listener dims. Their face changes with their mood,
  // and the mood moves them: a jolt for shock, a shake for hurt, a hop for a grin.
  const busts = new Map();
  function enemyBust(id) { // an enemy's head and shoulders, cut from their sprite
    if (busts.has(id)) return busts.get(id);
    const im = A.enemy(id), h = Math.round(im.height * 0.46);
    const c = document.createElement('canvas'); c.width = im.width; c.height = h; c.res = im.res;
    c.getContext('2d').drawImage(im, 0, 0);
    busts.set(id, c); return c;
  }
  // the man at 9 Lantern Row: his face, cut from the picture of him at the door
  let doorFace_ = null;
  function doorFace() {
    const im = A.img.art_door;
    if (doorFace_ || !im || !im.width) return doorFace_ || A.face('stern', 'hero');
    const side = Math.round(im.height * 0.21), cx = im.width * 0.615, cy = im.height * 0.385;
    const c = document.createElement('canvas'); c.width = c.height = side; c.res = 2;
    c.getContext('2d').drawImage(im, Math.round(cx - side / 2), Math.round(cy - side / 2), side, side, 0, 0, side, side);
    return (doorFace_ = c);
  }
  const isChar = (who) => who === 'hero' || who === 'sayu' || who === 'grenkov' || who === 'isabella' || who === 'blanche' || who === 'oldman' || who === 'kaz' || who === 'purrsec' || who === 'daemon' || who.startsWith('e:');
  function vnPic(who, mood) {
    if (who === 'hero') return A.face(mood || 'stern', 'hero');
    if (who === 'sayu') return A.flip(A.face(mood || 'smile', 'aoife')); // on the right, facing him
    if (who === 'grenkov') return A.flip(A.face(mood || 'stern', 'grenkov'));
    if (who === 'isabella') return A.flip(A.face(mood || 'calm', 'isabella'));
    if (who === 'blanche') return A.flip(A.face(mood || 'smile', 'blanche'));
    if (who === 'oldman') return A.flip(A.face(mood || 'smile', 'oldman'));
    if (who === 'kaz') return A.flip(A.face(mood || 'calm', 'kaz'));
    if (who === 'purrsec') return A.flip(A.face(mood || 'bored', 'purrsec'));
    if (who === 'daemon') return A.flip(A.face(mood || 'calm', 'daemon'));
    return enemyBust(who.split(':')[1]);
  }
  // Blanche's faces are cut from her painted art, so they scale smoothly
  // (her laughing face comes from the hug, Isabella's cheek and all: only while that picture is up)
  let vnEl = null;
  function vnHide() { if (vnEl) { const el = vnEl; vnEl = null; el.classList.add('out'); setTimeout(() => el.remove(), 300); } }
  function vnSay(who, mood) {
    if (!stage) return;
    if (!vnEl || !stage.wrap.contains(vnEl)) {
      vnEl = document.createElement('div'); vnEl.className = 'vn';
      vnEl.innerHTML = '<div class="card l"><canvas width="1" height="1"></canvas></div><div class="card r"><canvas width="1" height="1"></canvas></div>';
      stage.wrap.append(vnEl);
    }
    const cards = { l: vnEl.querySelector('.l'), r: vnEl.querySelector('.r') };
    if (!isChar(who)) { cards.l.classList.remove('speak'); cards.r.classList.remove('speak'); return; } // narration: both listen
    const side = who === 'hero' ? 'l' : 'r', card = cards[side], other = cards[side === 'l' ? 'r' : 'l'];
    const key = who + '|' + mood, h = Math.round(stage.wrap.clientHeight * 0.5);
    if (card.dataset.key !== key || card.dataset.h !== String(h)) {
      const swap = card.dataset.who && card.dataset.who !== who; // someone else steps in on that side
      pixelCanvas(card.querySelector('canvas'), vnPic(who, mood), h);
      card.dataset.key = key; card.dataset.who = who; card.dataset.h = h;
      card.classList.toggle('e', who.startsWith('e:'));
      if (swap) { card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap'); }
    }
    card.classList.add('on', 'speak'); other.classList.remove('speak');
    card.classList.remove('shock', 'hurt', 'hop'); void card.offsetWidth;
    const fx = { shock: 'shock', hurt: 'hurt', grin: 'hop', happy: 'hop', laugh: 'hop' }[mood];
    if (fx) card.classList.add(fx);
  }
  let talking = null;
  function talk(lines) {
    if (!lines || !lines.length || !stage) return Promise.resolve();
    // a big Next button where the thumb already is (the menu); tapping the stage works too
    menu('', [{ label: 'Next', help: 'Tap anywhere on the picture, or here.', on: () => talking && talking() }]);
    return new Promise((done) => {
      const box = document.createElement('div');
      box.className = 'talk';
      box.innerHTML = '<div class="pf"><canvas width="1" height="1"></canvas></div><div class="tx"><h4></h4><p></p></div><i>▼</i><button class="skipall" title="Skip the rest of this talk">Skip ▸▸</button>';
      stage.wrap.append(box);
      document.body.classList.add('talking');
      // stand-ins for this talk: outside fights, or in one when two people have words
      const chars = new Set(lines.map((l) => l[0]).filter(isChar)), vnOk = !B || chars.size >= 2;
      const cv = box.querySelector('canvas'), h = box.querySelector('h4'), p = box.querySelector('p');
      let i = 0, full = '', n = 0, timer = null;
      function show() {
        if (i >= lines.length) { box.remove(); talking = null; document.body.classList.remove('talking'); done(); return; }
        const [who, mood, text, cue] = lines[i], parts = who.split(':');
        if (cue) cue();
        const vn = vnOk && !view.art && (isChar(who) || vnEl);
        if (vn) vnSay(who, mood); else vnHide();
        box.className = 'talk ' + parts[0] + (vn && isChar(who) ? ' staged' : '');
        // whoever speaks shows up in the profile window beside their words
        const PF = 112;
        if (who === 'door') { pixelCanvas(cv, doorFace(), PF); h.textContent = '???'; }
        else if (who === 'grenkov') { pixelCanvas(cv, A.face(mood || 'stern', 'grenkov'), PF); h.textContent = S.metG ? 'Grenkov' : '???'; }
        else if (who === 'blanche' || who === 'bintercom') { pixelCanvas(cv, A.face(mood || 'smile', 'blanche'), PF); h.textContent = who === 'bintercom' ? 'Blanche · intercom' : 'Blanche'; }
        else if (who === 'isaphone' || who === 'isatext') { pixelCanvas(cv, A.face(mood || 'calm', 'isabella'), PF); h.textContent = who === 'isatext' ? 'Isabella · message' : 'Isabella · phone'; }
        else if (who === 'blaphone') { pixelCanvas(cv, A.face(mood || 'smile', 'blanche'), PF); h.textContent = 'Blanche · phone'; }
        else if (who === 'sayu' || who === 'phone' || who === 'memory') { pixelCanvas(cv, A.face(mood || 'smile', 'aoife'), PF); h.textContent = who === 'phone' ? 'Sayu · phone' : who === 'memory' ? 'Sayu · memory' : 'Sayu'; }
        else if (who === 'hero') { pixelCanvas(cv, A.face(mood || 'stern', 'hero'), PF); h.textContent = S.name; }
        else if (who === 'isabella') { pixelCanvas(cv, A.face(mood || 'calm', 'isabella'), PF); h.textContent = 'Isabella'; }
        else if (who === 'oldman') { pixelCanvas(cv, A.face(mood || 'smile', 'oldman'), PF); h.textContent = 'Old man'; }
        else if (who === 'kaz') { pixelCanvas(cv, A.face(mood || 'calm', 'kaz'), PF); h.textContent = 'Kaz'; }
        else if (who === 'purrsec') { pixelCanvas(cv, A.face(mood || 'bored', 'purrsec'), PF); h.textContent = S.metPurr ? 'Purrsec' : '???'; }
        else if (who === 'angel') { if (angelFace) pixelCanvas(cv, angelFace, PF); h.textContent = angelName(view.oathPr || 'kratos'); }
        else if (who === 'daemon') { pixelCanvas(cv, A.face(mood || 'calm', 'daemon'), PF); h.textContent = S.metMvd ? 'Mindless Violence Daemon' : '???'; }
        else if (parts[0] === 'e') { pixelCanvas(cv, enemyHead(parts[1]), PF); h.textContent = parts[2] || D.ENEMIES[parts[1]].name; }
        else h.textContent = who === 'tip' ? 'Tip' : '';
        full = typeof text === 'function' ? text() : text; n = 0; p.textContent = '';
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

  // a story choice: resolves with the index picked
  function choose(title, options) {
    return new Promise((res) => menu(title, options.map((o, i) => ({ label: o, on: () => res(i) })), 'choice'));
  }
  // Sayu's healing light: a soft blue glow washing over the picture
  function glow(ms = 1600) {
    if (!stage) return;
    const el = document.createElement('div'); el.className = 'healglow'; el.style.setProperty('--d', ms / OPT.speed + 'ms');
    stage.wrap.append(el); sfx('up'); setTimeout(() => el.remove(), ms / OPT.speed);
  }

  // ------------------------------------------------------------------ cut-ins (specials, bosses)
  // a slanted band sweeps across the stage: a hero's serious portrait for a special move, or
  // the boss's own sprite when a boss fight starts
  const urls = {};
  const urlOf = (key, src) => (urls[key] = urls[key] || src.toDataURL());
  function cutIn(kind, opt) {
    if (!stage) return Promise.resolve();
    vnHide();
    const el = document.createElement('div');
    el.className = 'cutin ' + kind;
    const dur = kind === 'chapter' ? 2.6 : kind === 'boss' ? 1.5 : 1.05;
    el.style.setProperty('--d', dur / OPT.speed + 's');
    const pic = kind === 'chapter' ? '' : kind === 'boss' ? urlOf('boss_' + opt.id, A.enemy(opt.id)) : urlOf('por_' + sheetOf(opt.who || 'hero'), A.hero('portrait', sheetOf(opt.who || 'hero')));
    el.innerHTML = `<div class="band">${pic ? `<div class="pic" style="background-image:url(${pic})"></div>` : ''}<div class="txt"><small>${esc(opt.sub)}</small><b>${esc(opt.name)}</b></div></div>`;
    stage.wrap.append(el);
    sfx(kind === 'boss' ? 'crit' : 'up');
    return sleep(dur * 1000).then(() => el.remove());
  }

  // ------------------------------------------------------------------ title
  function title() {
    document.body.classList.remove('play'); document.body.classList.add('full');
    S = null; drawHud();
    scr.innerHTML = '';
    const st = makeStage('title');
    st.insertAdjacentHTML('beforeend', `<div class="logo"><h1>Downtown Exorcist</h1><p>Some of the monsters in this city are real.</p></div><div class="menu box"></div>`);
    scr.append(st);
    FREE = null;
    Object.assign(view, { art: pick(TITLE_BG), artT0: 0, scene: 'title', hero: null, enemies: [] });
    titleBg();
    // Continue: the slot played most recently
    const last = lastSave();
    menu('', [
      { label: 'Continue', sub: last ? `${last.s.name} · ${chapterOf(last.s)}` : '', disabled: !last, help: last ? `Slot ${last.n}: ${slotLine(last.s)}` : '', on: async () => { await loading(); setSlot(last.n); S = loadSave(last.n); hub(); } },
      { label: 'Load game', disabled: !last, help: 'Pick one of your save slots.', on: () => slotMenu('load') },
      { label: 'New game', help: 'Start over in a save slot of your choice.', on: () => slotMenu('new') },
      { label: 'Extras', help: 'The gallery, achievements, and free battle.', on: extras },
      { label: 'Options', help: 'Sound, music, vibration, text and battle speed, fullscreen.', on: () => options() },
    ]);
  }
  function extras() {
    const g = galleryAll(), got = g.filter((a) => a.open).length, a = achAll(), done = a.filter((x) => x.done).length;
    menu('Extras', [
      { label: 'Gallery', sub: `${got}/${g.filter((x) => !x.secret || x.open).length}`, help: 'The story\'s pictures, chapter by chapter. A picture unlocks once one of your saves has reached it.', on: gallery },
      { label: 'Achievements', sub: `${done}/${a.length}`, help: 'What you\'ve done, across all your saves. Some are hidden, and some unlock secrets.', on: achievements },
      { label: 'Free battle', help: 'Pick your team and fight random enemies, just for practice. No XP, no money, and nothing is saved.', on: freeBattle },
      { label: 'Back', back: true, help: 'Back to the title screen.', on: title },
    ]);
  }
  // ------------------------------------------------------------------ achievements: kept across every save (localStorage pv-ach)
  // [id, name, how, check (a save, every time it's saved), extra]. hidden: name and how stay ??? until earned.
  // reward: what it unlocks (gallery: a secret picture's key)
  const ACH = [
    ['prologue', 'Some of them are real', 'Finish the prologue.', (s) => s.ch >= 1],
    ['ch1', 'Apprentice', 'Finish Chapter 1.', (s) => s.ch >= 2],
    ['ch2', 'Laid to rest', 'Finish Chapter 2.', (s) => s.ch >= 3],
    ['partners', 'Partners', 'Kaz joins the party.', (s) => !!s.metKaz],
    ['dealer', 'Every good exorcist has one', 'Meet the arms dealer downtown.', (s) => !!s.metPurr],
    ['firstwin', 'First blood', 'Win a fight.', (s) => s.wins >= 1],
    ['kos50', 'Fifty down', 'Beat 50 enemies in one game.', (s) => s.kos >= 50],
    ['strong', 'Strong!', 'Hit an enemy with the principle that beats theirs.'],
    ['void', 'Every last drop', 'Kaz unleashes his Void Burst.'],
    ['sparring', 'Sparring partner', 'Win a free battle.'],
    ['refund', 'No refunds', 'Ask Sayu if you can return your ticket.', null, { hidden: 1 }],
    ['maam', 'Don\'t call me that', 'Call Isabella "ma\'am".', null, { hidden: 1 }],
  ];
  const achGot = () => { try { return JSON.parse(localStorage.getItem('pv-ach')) || {}; } catch (e) { return {}; } };
  function ach(id) {
    const got = achGot(); if (got[id]) return;
    got[id] = Date.now(); try { localStorage.setItem('pv-ach', JSON.stringify(got)); } catch (e) { /* storage blocked */ }
    const a = ACH.find((x) => x[0] === id); if (!a) return;
    achNew.push(a); clearTimeout(achT); achT = setTimeout(achShow, 600);
  }
  // a few at once (an old save catching up) share one toast; a secret always gets its own
  let achNew = [], achT = 0;
  function achShow() {
    const list = achNew; achNew = []; sfx('up');
    const plain = list.filter((a) => !(a[4] && (a[4].hidden || a[4].rewardTxt)));
    if (plain.length > 1) toast(`<b>🏆 ${plain.length} achievements</b><span>${plain.map((a) => esc(a[1])).join(' · ')}</span>`, 6500, achievements);
    list.filter((a) => plain.length < 2 || !plain.includes(a)).forEach((a) => { const ex = a[4] || {};
      toast(`<b>🏆 ${ex.hidden ? 'Secret achievement' : 'Achievement'}</b><span>${esc(a[1])}${ex.rewardTxt ? `. Unlocked: ${esc(ex.rewardTxt)}!` : ''}</span>`, 6500, achievements); });
  }
  function achSync(s) { if (s) ACH.forEach(([id, , , ok]) => { if (ok && ok(s)) ach(id); }); }
  const achAll = () => { const got = achGot(); return ACH.map(([id, name, how, , ex = {}]) => ({ id, name, how, ...ex, done: got[id] })); };
  function achievements() {
    sfx('blip');
    const all = achAll(), done = all.filter((a) => a.done).length;
    const el = document.createElement('div'); el.className = 'gallery achs';
    el.innerHTML = `<div class="ghead"><h2>Achievements</h2><small>${done} of ${all.length}</small><button class="btn gx" aria-label="Close">✕</button></div>
      <div class="gbody"><div class="alist">${all.map((a) => { const show = a.done || !a.hidden; return `<div class="ach${a.done ? ' done' : ''}${a.hidden ? ' secret' : ''}">
        <span class="trophy">${a.done ? '🏆' : a.hidden ? '?' : '🔒'}</span><span class="tx"><b>${esc(show ? a.name : 'Hidden achievement')}</b><small>${esc(show ? a.how : 'Keep playing. Some things are only found by doing them.')}</small>
        ${a.done && a.rewardTxt ? `<em>Unlocked: ${esc(a.rewardTxt)}</em>` : ''}</span>${a.done ? `<i>${new Date(a.done).toLocaleDateString()}</i>` : ''}</div>`; }).join('')}</div></div>`;
    document.body.append(el);
    const close = () => { document.removeEventListener('keydown', key, true); el.classList.add('out'); setTimeout(() => el.remove(), 250); sfx('blip'); };
    const key = (e) => { e.stopPropagation(); if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'x') { e.preventDefault(); close(); } };
    document.addEventListener('keydown', key, true);
    el.querySelector('.gx').addEventListener('click', close);
  }
  // ------------------------------------------------------------------ the gallery: every story picture so far, in order
  const GALLERY = [
    ['Prologue', [['city', 'Raincourt, at night'], ['walk', 'Fifth Street, after midnight'], ['reach', 'A hand up'], ['ghosts', 'Something tears loose'], ['sit', 'On the wet stones, with Sayu'], ['home', 'Home, at last']]],
    ['Chapter 1', [['morning', 'The morning after'], ['cityday', 'Raincourt by day'], ['lantern', 'Lantern Row'], ['door', 'The green door at number 9'], ['parlour', 'Mr. Grenkov\'s parlour'], ['lesson', 'The lesson'], ['site', 'The Chainer Street site'], ['meet', 'Isabella'], ['scaffold', 'On the scaffold'], ['farewell', 'Goodbye, for now']]],
    ['Chapter 2', [['busstop', 'Isabella at the bus stop'], ['avenue', 'The commercial district'], ['hug', 'Blanche'], ['blanche', 'Blanche\'s shop'], ['nightcity', 'That night'], ['hhouse', 'The house on Hollin Road'], ['hinside', 'Inside the house'], ['photo', 'The photograph'], ['yard', 'The backyard'], ['trapdoor', 'The trapdoor'], ['cellar', 'Down the steps'], ['cellar_dark', 'Something breathing'], ['shed', 'The cellar floor'], ['leave', 'Out into the rain']]],
    ['Chapter 3', [['cereal', 'Cereal, and cheap clothes'], ['missions', 'Mr. Grenkov\'s missions'], ['kaz', 'Kaz, and the new teapot'], ['kazbus', 'The bus downtown'], ['purrsec', 'Purrsec'], ['purrshop', 'Purrsec\'s store'], ['bar', 'The Drowned Rat'], ['barmad', 'Every head turns'], ['jukebox', 'By the jukebox'], ['truedaemon', 'Her true form']]],
    ['Splash art', [['splash', 'The apprentice'], ['isabella', 'Isabella De Torquemada'], ['kazsplash', 'Kaz Hirano']]],
    ['Places', [['street', 'The back alleys'], ['fight', 'Where the fights happen'], ['clinic', 'Blanche\'s office'], ['barbg', 'The dive bar']]],
  ];
  // how far a save is, step by step (chapter × 100 + step), and when each picture has surely been seen
  const STEPS = { 1: [null, 'inside', 'offer', 'site', 'foreman', 'mission', 'return'], 2: [null, 'blanche', 'night', 'house', 'spawn', 'yard', 'cellar', 'after'], 3: [null, 'grenkov', 'town', 'partner', 'kaz', 'dealer', 'teran', 'bar', 'daemon', 'daemon2', 'barDone'] };
  const galProg = (s) => (!s || !s.ch ? 0 : s.ch * 100 + Math.max(0, (STEPS[s.ch] || []).indexOf(s.chStep ?? null)));
  const ART_AT = { city: 100, walk: 100, reach: 100, ghosts: 100, sit: 100, street: 100, fight: 100, splash: 100, morning: 101, cityday: 101, lantern: 101, door: 101, parlour: 101, lesson: 103, home: 104, site: 104, scaffold: 104, meet: 105, isabella: 105, farewell: 200,
    busstop: 202, avenue: 202, hug: 202, blanche: 202, clinic: 202, nightcity: 203, hhouse: 203, hinside: 203, yard: 206, trapdoor: 206, photo: 207, cellar: 207, cellar_dark: 207, shed: 207, leave: 300,
    cereal: 301, missions: 302, kaz: 304, kazsplash: 304, kazbus: 305, purrsec: 306, purrshop: 306, bar: 308, barmad: 308, barbg: 308, jukebox: 308, truedaemon: 310 };
  const artSeenSet = () => { try { return JSON.parse(localStorage.getItem('pv-art')) || {}; } catch (e) { return {}; } };
  function artSeen(k) { const m = artSeenSet(); if (m[k]) return; m[k] = 1; try { localStorage.setItem('pv-art', JSON.stringify(m)); } catch (e) { /* storage blocked */ } }
  function galleryAll() {
    const seen = artSeenSet(), far = Math.max(0, ...slotList().filter((x) => x.s).map((x) => galProg(x.s))), got = achGot();
    const secret = Object.fromEntries(ACH.filter((a) => a[4] && a[4].reward).map((a) => [a[4].reward, a[0]]));
    return GALLERY.flatMap(([ch, list]) => list.map(([k, t]) => ({ k, t, ch, secret: !!secret[k], open: secret[k] ? !!got[secret[k]] : !!seen[k] || (k in ART_AT && far >= ART_AT[k] && slotList().some((x) => x.s)) })));
  }
  function gallery() {
    sfx('blip');
    const every = galleryAll().filter((a) => !a.secret || a.open), all = every.filter((a) => a.open);
    const el = document.createElement('div'); el.className = 'gallery';
    const groups = [...new Set(every.map((a) => a.ch))];
    el.innerHTML = `<div class="ghead"><h2>Gallery</h2><small>${all.length} of ${every.length} unlocked</small><button class="btn gx" aria-label="Close">✕</button></div>
      <div class="gbody">${groups.map((ch) => `<h3>${esc(ch)}</h3><div class="ggrid">${every.filter((a) => a.ch === ch).map((a) => a.open
        ? `<button class="gth${a.secret ? ' sec' : ''}" data-i="${all.indexOf(a)}"><img loading="lazy" src="assets/scenes/${a.k}.jpg" alt=""><span>${esc(a.t)}</span></button>`
        : `<button class="gth locked" disabled><b>?</b><span>Locked</span></button>`).join('')}</div>`).join('')}
        ${all.length ? '' : '<p class="note">Nothing yet. Pictures unlock as your saves reach them.</p>'}</div>
      <div class="gview" hidden><img alt=""><div class="gcap"><small></small><b></b><i></i></div><button class="gnav gp" aria-label="Previous">‹</button><button class="gnav gn" aria-label="Next">›</button><button class="btn gx2" aria-label="Back to the gallery">✕</button></div>`;
    document.body.append(el);
    const view_ = el.querySelector('.gview'), img = view_.querySelector('img');
    let cur = -1;
    const show = (i) => {
      cur = (i + all.length) % all.length; const a = all[cur];
      img.src = `assets/scenes/${a.k}.jpg`;
      view_.querySelector('small').textContent = a.ch; view_.querySelector('b').textContent = a.t; view_.querySelector('i').textContent = `${cur + 1} / ${all.length}`;
      view_.hidden = false; view_.classList.remove('in'); void view_.offsetWidth; view_.classList.add('in');
    };
    const back = () => { view_.hidden = true; cur = -1; };
    const close = () => { document.removeEventListener('keydown', key, true); el.classList.add('out'); setTimeout(() => el.remove(), 250); sfx('blip'); };
    const key = (e) => {
      e.stopPropagation();
      if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'x') { e.preventDefault(); if (cur >= 0) back(); else close(); }
      else if (cur >= 0 && e.key === 'ArrowLeft') show(cur - 1);
      else if (cur >= 0 && (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); show(cur + 1); }
    };
    document.addEventListener('keydown', key, true);
    el.querySelectorAll('.gth').forEach((b) => b.addEventListener('click', () => { sfx('blip'); show(+b.dataset.i); }));
    el.querySelector('.gx').addEventListener('click', close);
    view_.querySelector('.gx2').addEventListener('click', (e) => { e.stopPropagation(); back(); });
    view_.querySelector('.gp').addEventListener('click', (e) => { e.stopPropagation(); show(cur - 1); });
    view_.querySelector('.gn').addEventListener('click', (e) => { e.stopPropagation(); show(cur + 1); });
    view_.addEventListener('click', () => view_.classList.toggle('bare')); // tap the picture: hide or show the caption and arrows
    // swipe left and right between pictures
    let sx = null;
    view_.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    view_.addEventListener('pointerup', (e) => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) { view_.classList.remove('bare'); show(cur + (dx < 0 ? 1 : -1)); } });
  }
  // the title's backdrop: a street or a skyline from the game, drifting to another now and then
  const TITLE_BG = ['street', 'city', 'cityday', 'nightcity', 'avenue', 'lantern', 'hhouse', 'fight', 'site'];
  let titleTimer = null;
  function titleBg() {
    clearInterval(titleTimer);
    titleTimer = setInterval(() => {
      if (S || view.scene !== 'title' || !document.body.classList.contains('full')) { clearInterval(titleTimer); return; }
      setArt(pick(TITLE_BG.filter((k) => k !== view.art)), 2400);
    }, 12000);
  }
  const lastSave = () => slotList().filter((x) => x.s).sort((a, b) => (b.s.saved || 0) - (a.s.saved || 0))[0];

  // ------------------------------------------------------------------ loading screens: a tip, and the principles turning
  const TIPS = [
    [`Tap an enemy, or its name, to read your notes on it: what it's weak to, how it fights.`],
    [`Slash can make them bleed. Blunt can daze. Pierce goes through armour, and crits more.`],
    [`Block halves the damage you take that round (more with a high Guard), and gives you 3 SP back.`],
    [`Changing weapons mid-fight takes your whole turn. Pick the right one before you swing.`],
    [`Every level gives you an attribute point to place yourself: ☰ → Party → Status.`],
    [`Each principle has its attribute: Kratos Might, Harmonia Guard, Genesis Vitality, Gnosis Insight, Apeiron Agility, Metanoia Will.`],
    [`When an enemy winds up for something big, it lands next turn. That's a good moment to block.`],
    [`Spirits barely feel fists or ordinary steel. Consecrated weapons and holy water hit them in full.`],
    [`Every eidolon, teran and daemon has a principle. Each principle beats the next two around the ring, and loses to the two before it.`],
    [`The ring of principles: Harmonia, Kratos, Genesis, Gnosis, Apeiron, Metanoia, and back to Harmonia.`],
    [`A weapon's principle goes with its attacks, whoever holds it.`],
    [`Each level gives you and your partner a skill point. Spend them in the ☰ menu, under Party.`],
    [`Everything you learn about people, enemies and the trade goes in the codex, in the ☰ menu.`],
    [`Free battle, on the main menu: pick a team and practise against random enemies. Nothing is saved.`],
    [`Mr. Grenkov doesn't own a phone. The only way to find out about new missions is to visit 9 Lantern Row.`],
    [`Raincourt: a hundred years ago, the workshop of the whole country. These days, mostly rain.`],
    [`Blanche patches you up for free, before a mission and after one.`, (p) => p >= 11],
    [`Kaz's Void Burst spends every last drop of his SP. Save it for when it ends the fight.`, (p) => p >= 20],
    [`Items work half as well again in Kaz's hands, and he heals whichever of you needs it more.`, (p) => p >= 20],
    [`Purrsec sells principle-imbued weapons. Pick one that beats what you're about to fight.`, (p) => p >= 20],
  ];
  function tipFor() {
    const l = lastSave(), p = l ? CX.prog(l.s) : 0;
    return pick(TIPS.filter(([, ok]) => !ok || ok(p)))[0];
  }
  // the six principles in a ring, turning; the one in the middle spins and becomes the next
  function loaderHTML() {
    return `<div class="loader"><div class="wheel">${D.RING.map((p, i) => `<img class="r" style="--a:${i * 60}deg" src="assets/principles/${p}.png" alt="">`).join('')}<img class="mid" src="assets/principles/${D.RING[0]}.png" alt=""></div>
      <div class="tipbox"><small>Tip</small><p>${esc(tipFor())}</p></div><p class="pct">Loading the city… <span id="prog">0%</span></p></div>`;
  }
  function spinLoader(el) {
    let i = 0;
    const mid = el.querySelector('.mid'), rs = el.querySelectorAll('.r');
    const step = () => {
      const p = D.RING[i % 6];
      mid.src = `assets/principles/${p}.png`; el.style.setProperty('--c', D.PRINCIPLES[p].color);
      rs.forEach((r, k) => r.classList.toggle('on', k === i % 6));
      i++;
    };
    step();
    // the swap happens edge-on, halfway through each turn of the spin
    setTimeout(() => { step(); const t = setInterval(() => { if (!document.contains(el)) clearInterval(t); else step(); }, 1400); }, 700);
  }
  // a short loading screen over everything (into a game), with a tip; tap to skip
  function loading(ms = 1700) {
    const el = document.createElement('div'); el.className = 'loadscreen'; el.innerHTML = loaderHTML();
    el.querySelector('.pct').textContent = 'Loading…';
    document.body.append(el); spinLoader(el.querySelector('.loader'));
    return new Promise((done) => {
      let over = false;
      const end = () => { if (over) return; over = true; el.classList.add('out'); setTimeout(() => el.remove(), 400); done(); };
      el.addEventListener('click', end); setTimeout(end, ms);
    });
  }

  // ------------------------------------------------------------------ free battle: your team against random enemies, nothing saved
  // FREE: { base (the save it's built from, or a stand-in), ally (partner id or null), foes }
  let FREE = null;
  const FREE_FOES = { mixed: 'Mixed', street: 'Street', spirits: 'Spirits' };
  const FREE_ALLY = { sayu: { torso: 'leather_jacket', feet: 'combat_boots' }, isabella: { weapon: 'oath_sabre' }, kaz: { weapon: 'thorn_bat', hands: 'combat_gloves' } };
  const FREE_IDS = [null, 'sayu', 'isabella', 'kaz'];
  async function freeBattle() {
    const last = lastSave();
    let base = last && loadSave(last.n);
    if (!base) { // no save yet: a stand-in, a few nights into the job
      base = newState('Marshall', true);
      Object.assign(base, { lvl: 5, base: { maxHp: 74, maxSp: 21, str: 12, def: 8, agi: 10 }, items: { bandage: 3, holy_water: 3, energy: 2, painkillers: 1 } });
      base.eq.hero.weapon = 'blessed_knife';
    }
    base.items = { ...base.items }; ['bandage', 'holy_water', 'energy'].forEach((k) => (base.items[k] = Math.max(3, base.items[k] || 0)));
    FREE = { base: JSON.stringify(base), ally: 'kaz', ally2: 'isabella', foes: 'mixed' };
    await loading(1400);
    freeMenu(`<b>Free battle.</b> ${esc(base.name)} leads, at level ${base.lvl}, with everything ${last ? 'from your latest save' : 'a few nights on the job gets you'}. Pick up to two partners and who to fight. No XP, no money, nothing saved.`);
  }
  // the next companion in the list for a partner slot, skipping whoever has the other one
  const nextFree = (cur, other) => { let i = FREE_IDS.indexOf(cur); do i = (i + 1) % FREE_IDS.length; while (FREE_IDS[i] && FREE_IDS[i] === other); return FREE_IDS[i]; };
  function freeReset() {
    S = JSON.parse(FREE.base); S.tut = 0; if (FREE.seenExposed) S.seen.exposed = 1;
    S.eq.ally2 = S.eq.ally2 || noGear(); S.ally2 = null;
    if (FREE.ally) { setAlly(FREE.ally, FREE_ALLY[FREE.ally]); joinAlly(); } else S.ally = null;
    if (FREE.ally && FREE.ally2) { S.allyId2 = null; setAlly(FREE.ally2, FREE_ALLY[FREE.ally2], 'ally2'); joinAlly('ally2'); }
    S.hp = stat('maxHp'); S.sp = stat('maxSp');
  }
  function freeMenu(msg) {
    if (!$('.log') || !document.body.classList.contains('play')) gameLayout();
    freeReset(); drawHud(); vnHide();
    Object.assign(view, { scene: 'alley', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: false, focus: null });
    if (!view.art || !TITLE_BG.includes(view.art)) setArt(pick(TITLE_BG), 700);
    if (msg) log(msg, true);
    const name = (id) => (id ? D.ALLIES[id].name : 'Nobody');
    menu('Free battle', [
      { label: 'Partner', sub: name(FREE.ally), help: `Who fights beside ${S.name}: Sayu, Isabella, Kaz, or nobody. Tap to change.`,
        on: () => { FREE.ally = nextFree(FREE.ally, FREE.ally2); if (!FREE.ally) FREE.ally2 = null; sfx('blip'); freeMenu(); } },
      { label: 'Second partner', sub: FREE.ally ? name(FREE.ally2) : '—', disabled: !FREE.ally, help: 'A third fighter: anyone not already picked, or nobody. Tap to change.',
        on: () => { FREE.ally2 = nextFree(FREE.ally2, FREE.ally); sfx('blip'); freeMenu(); } },
      { label: 'Enemies', sub: FREE_FOES[FREE.foes], help: 'Street: thugs and worse. Spirits: eidolons (bring consecrated steel, or holy water). Mixed: a bit of both. Tap to change.',
        on: () => { FREE.foes = { mixed: 'street', street: 'spirits', spirits: 'mixed' }[FREE.foes]; sfx('blip'); freeMenu(); } },
      { label: 'Fight!', help: 'One to three random enemies. Everyone is back to full afterwards.', on: freeFight },
      { label: 'Main menu', back: true, help: 'Back to the title.', on: async () => { FREE = null; S = null; title(); } },
    ]);
    quitOk = true;
  }
  function freeFight() {
    const lvl = S.lvl, tier = Math.min(4, Math.max(0, Math.floor((lvl - 1) / 3)));
    const ghosts = lvl >= 6 ? ['restless_worker', 'child_spirit', 'child_spirit', 'restless_worker'] : ['restless_worker', 'child_spirit'];
    const street = D.DISTRICTS[tier].pool;
    let n = pick([1, 2, 2, 3]), ids;
    if (FREE.foes === 'spirits' && lvl >= 5 && Math.random() < 0.2) ids = [pick(['wailing_woman', 'hanged_man'])]; // one of the big ones, alone
    else ids = Array.from({ length: n }, () => pick(FREE.foes === 'street' ? street : FREE.foes === 'spirits' ? ghosts : Math.random() < 0.5 ? street : ghosts));
    const house = ids.some((id) => ['child_spirit', 'wailing_woman', 'hanged_man'].includes(id)), site = ids.includes('restless_worker');
    const scene = house && !site ? 'house' : site && ids.every((id) => D.ENEMIES[id].spirit) ? 'site' : 'alley';
    menu('', []);
    battle(ids, { district: tier, scene, practice: true,
      onWin: () => (ach('sparring'), freeMenu(`<b>You win.</b> Nobody saw it, nobody paid you, and you learned nothing. Again?`)),
      onLose: () => freeMenu(`<em>You go down.</em> It's only practice: everyone's back on their feet. Again?`),
      onFlee: () => freeMenu(`You back off. No shame in it, here. Again?`) });
  }
  // the save slots: what's in each, to load one or to start a new game in it
  const slotList = () => Array.from({ length: SLOTS }, (_, i) => ({ n: i + 1, s: loadSave(i + 1) }));
  const chapterOf = (s) => (!s.ch || s.tut === 1 ? 'Prologue' : `Chapter ${s.ch}`);
  const slotLine = (s) => `${chapterOf(s)} · Lv ${s.lvl} · ${hms(s.play || 0)} played${s.saved ? ` · saved ${new Date(s.saved).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}` : ''}`;
  function slotMenu(mode) {
    const list = slotList().map(({ n, s }) => ({
      label: s ? `${n} · ${s.name}` : `${n} · Empty`, sub: s ? `${chapterOf(s)} · Lv ${s.lvl}` : mode === 'new' ? 'free' : '',
      disabled: mode === 'load' && !s, help: s ? slotLine(s) : 'An empty slot.',
      on: async () => {
        if (mode === 'load') { await loading(); setSlot(n); S = loadSave(n); return hub(); }
        if (s && !(await popup({ kicker: `Slot ${n}`, title: 'Start over here?', body: `This replaces ${s.name}'s game (${slotLine(s)}).`,
          buttons: [{ label: 'Replace it', primary: true, value: true }, { label: 'Keep it', value: false }] }))) return slotMenu(mode);
        setSlot(n); newHero();
      },
    }));
    menu(mode === 'load' ? 'Load game' : 'New game: choose a slot', list.concat([{ label: 'Back', back: true, on: title }]));
  }

  // ------------------------------------------------------------------ new game: name and reason
  function newHero() {
    document.body.classList.remove('play', 'full');
    let name = 'Marshall', job = 'courier';
    scr.innerHTML = `<div class="cc">
      <section class="preview box"><h2>Who are you?</h2>
        <img class="splash" src="assets/scenes/splash.jpg" alt="">
      </section>
      <section class="opts box"></section></div>`;
    const opts = $('.opts');
    function render() {
      const J = D.JOBS[job], an = (k) => D.ATTRS.find((a) => a[0] === k)[1];
      opts.innerHTML = `<div class="row"><label for="nm">Name</label><input id="nm" maxlength="14" value="${esc(name)}"></div>` +
        `<div class="jobq">No family, and no school since the money ran out. What do you do for a living?</div>` +
        `<div class="motives jobs">${Object.entries(D.JOBS).map(([id, j]) => `<button data-job="${id}" class="${id === job ? 'on' : ''}"><b>${esc(j.name)}</b>+2 ${esc(an(j.attr))}</button>`).join('')}</div>` +
        `<p class="jobtxt">${esc(J.txt)} <b>+2 ${esc(an(J.attr))}.</b></p>` +
        `<label class="skip"><input type="checkbox" id="skip"> Skip the prologue</label>` +
        `<div class="actions"><button class="btn" id="back">Back</button><button class="btn go" id="go">Hit the streets</button></div>`;
      const nm = $('#nm'); nm.addEventListener('input', () => (name = nm.value));
      opts.querySelectorAll('[data-job]').forEach((b) => (b.onclick = () => { job = b.dataset.job; sfx('blip'); render(); }));
      $('#go').onclick = () => {
        name = (name || '').trim() || 'Marshall';
        const skip = $('#skip').checked;
        S = newState(name.slice(0, 14), skip, job);
        save(); intro();
      };
      $('#back').onclick = title;
    }
    render();
  }

  // ------------------------------------------------------------------ hub (your room)
  async function intro() {
    gameLayout();
    if (S.tut === 1) return prologue();
    if (!S.ch || S.ch === 1) return chapter1();
    if (S.ch === 2) return chapter2();
    if (S.ch === 3) return chapter3();
    if (WIP) return wip();
    Object.assign(view, { art: null, scene: 'room', hero: 'front', heroX: 196, enemies: [], sayu: false });
    log(`Night 1. Your room smells like instant noodles and bad decisions.`, true);
    log(`<u>Tip:</u> every hit is slash, blunt or pierce. Enemies take some badly: watch for <b>WEAK</b>. Gear, skills and items are in the <b>☰ menu</b>, top right.`);
    menu('', [{ label: 'Pull up the hood', on: hub }]);
  }

  const WIP = true; // the story after the prologue isn't written yet
  function hub(msg) {
    if (S && !FREE) achSync(S);
    vnHide();
    if (S.tut === 1) return intro(); // quit during the prologue: it starts over
    if (!S.ch || S.ch === 1) return chapter1(); // and chapter 1 the same
    if (S.ch === 2) return chapter2();
    if (S.ch === 3) return chapter3();
    if (WIP) return wip(msg);
    if (!$('.log')) gameLayout(); else drawHud();
    Object.assign(view, { art: null, scene: 'room', hero: 'front', heroX: allyIn() ? 170 : 196, enemies: [], sayu: false, spirits: [], echo: null });
    save();
    const early = false;
    if (msg) log(msg);
    else log(`Your room. Night ${S.night}. ${S.time ? 'The city is still awake.' : 'It is almost dawn. Get some sleep.'}`);
    menu('Hideout', [
      { label: 'Patrol', sub: S.time ? `${S.time} actions left` : 'too late', disabled: !S.time, help: 'Head out into the city.', on: cityMap },
      { label: 'Sleep', sub: early ? 'later' : 'next night', disabled: early, help: 'Full HP and SP. The night counter goes up.', on: () => { S.night++; S.time = 5; fullHeal(); hub(`You sleep like a stone. <b>Night ${S.night}</b> begins.`); } },
      { label: 'Corner store', sub: early ? 'later' : '', disabled: early, help: 'Bandages, drinks, and a pawn shop in the back.', on: shop },
    ]);
    quitOk = true;
  }

  // ------------------------------------------------------------------ gear, skills, status
  const sign = (v) => (v > 0 ? '+' : '−') + Math.abs(v);
  const typeTag = (t) => ({ slash: 'slash', blunt: 'blunt', pierce: 'pierce' })[t];
  const iconOf = (id) => (D.WEAPONS[id] && A.weapon(id) ? A.weapon(id).src : null);
  // one-line summary of what a piece does
  // a principle's little icon, beside a name
  const prIcon = (p, cls = '') => (p && D.PRINCIPLES[p] ? `<img class="pri ${cls}" src="assets/principles/${p}.png" alt="${D.PRINCIPLES[p].name}" title="${D.PRINCIPLES[p].name}">` : '');
  const prName = (p) => (p ? D.PRINCIPLES[p].name : '');
  // whose principle an attack carries: an exorcist's own (from the oath); otherwise their weapon's
  const prOfWho = (who) => (isMate(who) ? AL(who).pr || null : (S && S.oath) || null);
  function statLine(id) {
    const it = itemOf(id), out = [];
    if (D.WEAPONS[id]) out.push(`ATK +${it.atk}`, [...new Set(it.hits.map((h) => typeTag(h[0])))].join('/'));
    if (it.pr) out.push(`${prName(it.pr)} (+${D.WEAPON_BONUS} ${D.ATTRS.find((a) => a[2] === it.pr)[1]})`);
    [['def', 'Guard'], ['str', 'Might'], ['vit', 'Vitality'], ['ins', 'Insight'], ['agi', 'Agility'], ['wil', 'Will'], ['maxHp', 'HP'], ['maxSp', 'SP'], ['crit', 'crit'], ['acc', 'acc']].forEach(([k, n]) => { if (it[k]) out.push(`${n} ${sign(it[k])}${k === 'crit' || k === 'acc' ? '%' : ''}`); });
    if (it.kick) out.push(`kicks +${Math.round(it.kick * 100)}%`);
    Object.entries(it.res || {}).forEach(([t, v]) => out.push(`${t} −${Math.round(v * 100)}%`));
    return out.join(' · ');
  }
  const whoName = (who) => (isMate(who) ? AL(who).name : S.name);
  function equip(who, slot, id, quiet = false) {
    const cur = S.eq[who][slot];
    if (cur) S.inv[cur] = (S.inv[cur] || 0) + 1;
    S.eq[who][slot] = id || null;
    if (id) S.inv[id]--;
    S.hp = Math.min(S.hp, stat('maxHp')); S.sp = Math.min(S.sp, stat('maxSp'));
    matesIn().forEach((w) => { S[w].hp = Math.min(S[w].hp, aStat('maxHp', w)); S[w].sp = Math.min(S[w].sp, aStat('maxSp', w)); });
    drawHud(); if (!quiet) save();
  }
  // a window over the game: a short card with a few buttons. Resolves with the chosen value
  function popup({ kicker = '', title, body = '', html = '', foot = '', buttons = [{ label: 'OK', primary: true, value: true }], stamp = null }) {
    return new Promise((done) => {
      const el = document.createElement('div'); el.className = 'popup';
      el.innerHTML = `<div class="card box"><small>${esc(kicker)}</small><h2>${esc(title)}</h2><p>${html || esc(body)}</p>${foot ? `<p class="foot">${esc(foot)}</p>` : ''}
        <div class="acts">${buttons.map((b, i) => `<button class="btn${b.primary ? ' go' : ''}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div></div>`;
      document.body.append(el); sfx('blip');
      const close = async (b) => {
        if (el.dataset.closing) return; el.dataset.closing = '1';
        document.removeEventListener('keydown', key, true);
        if (b && b.primary && stamp) { const st = document.createElement('div'); st.className = 'stamp'; st.textContent = stamp; el.querySelector('.card').append(st); await sleep(650); }
        el.classList.add('out'); await sleep(220); el.remove(); done(b ? b.value : null);
      };
      const key = (e) => {
        e.stopPropagation();
        if (e.key === 'Escape' || e.key === 'x' || e.key === 'Backspace') { e.preventDefault(); close(null); }
        else if (e.key === 'Enter' || e.key === 'z' || e.key === ' ') { e.preventDefault(); const f = document.activeElement.closest && document.activeElement.closest('.popup button'); close(buttons[f ? +f.dataset.i : 0]); }
        else if (e.key.startsWith('Arrow')) { e.preventDefault(); const bs = [...el.querySelectorAll('button')], i = bs.indexOf(document.activeElement); bs[(i + 1) % bs.length].focus(); }
      };
      document.addEventListener('keydown', key, true);
      el.querySelectorAll('button').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); close(buttons[+b.dataset.i]); }));
      el.addEventListener('click', (e) => { if (e.target === el) close(null); });
      setTimeout(() => { const b = el.querySelector('button'); b && b.focus({ preventScroll: true }); }, 30);
    });
  }
  // the corner store: supplies, and a pawn shop in the back that gets better stock as the
  // city opens up (prices up to $80 per cleared district + 80)
  function shop(tab) {
    const cleared = S.districts.filter((d) => d.cleared).length, cap = 80 * (cleared + 1);
    const buy = (id, price, give) => { S.cash -= price; give(); drawHud(); save(); log(`Bought the ${esc((D.ITEMS[id] || itemOf(id)).name)}.`); shop(tab); };
    if (!tab) {
      log('The night clerk doesn\'t look up from their phone. "Pawn stuff is in the back."', true);
      return menu('Corner store', [
        { label: 'Supplies', help: 'Bandages, drinks and things that go bang.', on: () => shop('items') },
        { label: 'Weapons', help: 'The pawn shop in the back.', on: () => shop('weapon') },
        { label: 'Clothes & gear', help: 'Protection, of a sort.', on: () => shop('gear') },
        { label: 'Sell', help: 'The clerk pays half. No questions.', on: () => shop('sell') },
        { label: 'Back', back: true, on: () => hub() },
      ]);
    }
    let list;
    if (tab === 'items') list = Object.entries(D.ITEMS).map(([k, it]) => ({ label: it.name, sub: `$${it.price} · have ${S.items[k] || 0}`, disabled: S.cash < it.price, help: it.txt,
      on: () => buy(k, it.price, () => (S.items[k] = (S.items[k] || 0) + 1)) }));
    else if (tab === 'sell') list = Object.keys(S.inv).filter((k) => S.inv[k] > 0).map((k) => {
      const v = Math.max(3, Math.floor((itemOf(k).price || 140) / 2));
      return { label: itemOf(k).name, sub: `$${v}${S.inv[k] > 1 ? ` · x${S.inv[k]}` : ''}`, icon: iconOf(k), help: statLine(k), on: () => { S.inv[k]--; S.cash += v; drawHud(); save(); log(`Sold the ${esc(itemOf(k).name)} for $${v}.`); shop('sell'); } };
    });
    else {
      const src = tab === 'weapon' ? D.WEAPONS : D.GEAR;
      list = Object.entries(src).filter(([, it]) => it.price > 0 && it.price <= cap).sort((a, b) => a[1].price - b[1].price).map(([k, it]) => ({
        label: it.name, sub: `$${it.price}${S.inv[k] ? ' · have' : ''}`, icon: iconOf(k), disabled: S.cash < it.price,
        help: `${tab === 'gear' ? D.SLOTS.find(([s]) => s === it.slot)[1] + '. ' : ''}${statLine(k)}. ${it.txt}`,
        on: () => buy(k, it.price, () => (S.inv[k] = (S.inv[k] || 0) + 1)) }));
      if (cap < 400) log(`<em>"Better stuff comes in when the streets calm down."</em>`);
    }
    if (!list.length) log(tab === 'sell' ? 'You have nothing spare to sell.' : 'Nothing here right now.');
    menu({ items: 'Supplies', weapon: 'Weapons', gear: 'Clothes & gear', sell: 'Sell' }[tab] + ` · $${S.cash}`, list.concat([{ label: 'Back', back: true, on: () => shop() }]));
  }

  function bag(back, inBattle) {
    const its = Object.entries(S.items).filter(([, n]) => n > 0);
    const list = its.map(([k, n]) => { const it = D.ITEMS[k]; return { label: it.name, sub: `x${n}`, help: it.txt, disabled: it.battle && !inBattle, on: () => inBattle ? inBattle(k) : useItem(k, back) }; });
    if (!list.length) log('Your backpack is empty.');
    menu('Backpack', list.concat([{ label: 'Back', back: true, on: back }]));
  }
  // ------------------------------------------------------------------ city
  async function cityMap() {
    Object.assign(view, { art: 'city', artT0: 0, scene: 'title', hero: null, enemies: [] });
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
    Object.assign(view, { art: null, scene: d.scene, hero: 'front', heroX: 70, enemies: [] });
    drawHud();
    if (arrive) log(`<b>${esc(d.name)}.</b> ${['Rain on cold concrete.', 'Somewhere, a bottle breaks.', 'A siren, far off, going the other way.'][rnd(0, 2)]}`, true);
    const items = [
      { label: 'Search the streets', sub: '1 action', disabled: !S.time, help: 'Look for trouble. Trouble usually finds you first.', on: () => search(i) },
    ];
    if (st.prog >= 4 && !st.cleared) items.push({ label: `Confront ${D.ENEMIES[d.boss].name}`, sub: 'boss', disabled: !S.time, help: d.lead, on: () => bossFight(i, d.boss) });
    if (st.cleared && d.final && !S.finalDone) items.push({ label: 'The 40th floor', sub: 'final', disabled: !S.time, help: 'Someone on the top floor pulls every string in this city.', on: () => bossFight(i, d.final, true) });
    items.push({ label: 'Back to the map', on: cityMap });
    items.push({ label: 'Go home', back: true, on: () => hub() });
    menu(d.name, items); quitOk = true;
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
  // ------------------------------------------------------------------ prologue
  // Walking home, three thugs. Two of them are a warm-up (tips, can't be lost). Then the big one
  // steps in with a red aura, and he can't be beaten: you black out. Sayu heals you, asks what you
  // saw, sends you to Mr. Grenkov. The big one comes back; with her you win, and something
  // tears out of him. She leaves; you go home. S.tut: 1 = prologue to play, 0 = done.
  // show a story artwork over the whole picture (null: back to the scene and sprites)
  // ease the current picture's view to a spot (x, y as fractions of the picture), z times bigger
  function focusArt(x = 0.5, y = 0.5, z = 1) {
    const o = view.focus || { x: 0.5, y: 0.5, z: 1, t0: 0, px: 0.5, py: 0.5, pz: 1 };
    const k = clamp((performance.now() - o.t0) / 1400, 0, 1), e = k * k * (3 - 2 * k);
    view.focus = { x, y, z, t0: performance.now(), px: o.px + (o.x - o.px) * e, py: o.py + (o.y - o.py) * e, pz: o.pz + (o.z - o.pz) * e };
  }
  const setArt = (k, ms = 900) => {
    if (k && S && !FREE) artSeen(k);
    if (k) vnHide();
    Object.assign(view, { artPrev: view.art, artPrevT0: view.artT0, art: k, artT0: performance.now(), artMs: ms / OPT.speed });
  };
  // fades to and from black, slow enough to land: blackIn resolves once the screen is black
  async function blackIn(ms) {
    if (!stage) return null;
    const el = document.createElement('div');
    el.className = 'titlecard gone'; el.style.setProperty('--out', ms / OPT.speed + 'ms');
    stage.wrap.append(el); void el.offsetWidth; el.classList.remove('gone');
    await sleep(ms); return el;
  }
  async function blackOut(el, ms, wait = true) {
    if (!el) return;
    el.style.setProperty('--out', ms / OPT.speed + 'ms'); el.classList.add('gone');
    setTimeout(() => el.remove(), ms / OPT.speed + 50);
    if (wait) await sleep(ms);
  }
  // a chapter card: (fading to) black, the words fading up and away, then (unless keep) the
  // black lifting to reveal whatever is behind it. With keep, resolves with the card still up
  async function titleCard(sub, name, { fadeIn = 0, hold = 2800, out = 4200, keep = false } = {}) {
    const el = fadeIn ? await blackIn(fadeIn) : await blackIn(1);
    if (!el) return null;
    el.innerHTML = `<div><small>${esc(sub)}</small><b>${esc(name)}</b></div>`;
    await sleep(400); el.classList.add('on'); // the words fade up
    await sleep(2200 + hold);
    el.classList.add('off'); // the words fade out first
    await sleep(1500);
    if (keep) return el;
    await blackOut(el, out); return null;
  }
  const P = {
    city: () => [
      ['narr', '', 'Raincourt. Three million people, eleven bridges, and rain that never quite stops. It has fallen here, on and off, for as long as anyone can remember.'],
      ['narr', '', 'A hundred years ago this was the workshop of the whole country. Foundries and cotton mills lined the river Vell, shipyards hammered day and night, and a thousand chimneys smoked into the clouds.'],
      ['narr', '', 'The mills closed, one by one. The money stayed, and moved downtown: glass towers, banks, cranes that never seem to finish anything, and a skyline that changes every spring.'],
      ['narr', '', `But cross the river into the Old Town and the century hasn't quite turned. Gas lamps on iron brackets. Brick terraces, cobbled lanes, the great dome of St. Aldric's over the rooftops. Victorian, and stubborn about it.`],
      ['narr', '', 'It is a good city, mostly. Good pubs, terrible buses, a crime rate the council would rather you did not ask about, and people who look out for their own street.'],
      ['narr', '', 'Most of them stop hearing the rain. Most stop looking up. And most never notice what moves in the dark between the streetlights.'],
    ],
    open: () => [
      ['narr', '', 'Fifth Street, a little after midnight. The rain has stopped pretending to be light. You walk home alone, hood up, head down.', () => setArt('walk', 2200)],
      ['narr', '', S.job && D.JOBS[S.job] ? D.JOBS[S.job].walk : 'Another late shift, done.'],
      ['narr', '', `Nobody waits up for you. Nobody has in years. When the money ran out, you left school, because the rent wasn't going to pay itself and there was nobody else to pay it. You've been working ever since.`],
      ['narr', '', 'Your phone buzzes. 3% battery, and a coupon for a pizza place that closed in March. At least the universe is consistent.'],
      ['hero', 'stern', `Two more blocks. Don't look at anyone. Don't stop. Don't be interesting.`],
      ['narr', '', 'Three shapes peel off the laundromat wall and fall into step around you. One of them is very, very big.', () => setArt(null)],
    ],
    thugs: () => [
      ['e:street_thug:Thug', '', `Evening, sunshine. Nice shoes. Nice jacket. Bet there's a nice phone in there too.`],
    ],
    // what you say to the thugs: it goes the same way whatever you pick
    thugsAsk: () => [
      [`It's on 3%. Honestly, you'd be doing me a favour.`, 'grin', [
        ['e:street_thug:Thug', '', `Ha! A funny guy.`],
        ['e:gang_member:Hoodlum', '', `I love funny guys. They squeal in a different key.`],
      ]],
      [`Look, I don't want any trouble.`, 'stern', [
        ['e:gang_member:Hoodlum', '', `Nobody wants trouble, kid. Trouble wants you.`],
        ['e:street_thug:Thug', '', `...That's deep, man.`],
        ['e:gang_member:Hoodlum', '', `I read.`],
      ]],
      ['(Say nothing. Keep walking.)', '', [
        ['narr', '', 'You make it two whole steps. Then a hand closes on your hood and yanks you back like a dog on a leash.'],
        ['e:street_thug:Thug', '', `Rude. We were talking to you.`],
      ]],
    ],
    thugs2: () => [
      ['e:gang_member:Hoodlum', '', `Empty your pockets. Then we'll see how many teeth you get to keep.`],
      ['narr', '', `The big one doesn't say a word. He steps back into the dark and watches. His eyes catch the streetlight wrong, like a cat's.`],
      ['hero', 'stern', `(Okay. Two of them. Fists up. Like in the videos.)`],
    ],
    tips: {
      1: [['tip', '', 'Tap Punch or Kick, then who to hit. Punch is free and almost never misses. Kick hits harder, but misses more.']],
      2: [['tip', '', 'Getting hurt? Block halves the damage you take this round and gives you 3 SP back.']],
      3: [['tip', '', 'Every hit is blunt, slash or pierce. Bare fists are blunt: they can daze. Some people take certain hits badly. Watch for WEAK.']],
    },
    boss: () => [
      ['narr', '', 'Your knuckles are split and your lip is bleeding, but the two of them are down. For one stupid second, you feel like a hero.'],
      ['narr', '', 'Then the big one steps out of the dark. The air around him bends, like heat over a road. Red. Moving. Breathing.'],
      ['e:possessed', '', 'Not bad. Not bad at all, little man.'],
      ['e:possessed', '', 'Now hold still. This won\'t take long. It never does.'],
      ['hero', 'shock', `What... what is that? Around him...`],
    ],
    bossAsk: () => [
      ['Run!', 'shock', [['narr', '', 'Your legs refuse. Something in his stare nails your feet to the pavement.']]],
      ['...Come on, then.', 'stern', [['e:possessed', '', 'Brave. They always taste better brave.']]],
      ['Can we talk about this?', 'hurt', [['e:possessed', '', 'We are talking. This is me, talking.']]],
    ],
    wake: () => [
      ['narr', '', 'Black. Then cold. Then light: soft and blue, like a gas flame. The pain drains out of you like water down a gutter.'],
      ['sayu', 'smile', `Hey. Hey! There you are. Easy. Don't sit up too fast, you'll redecorate the pavement.`],
      ['hero', 'hurt', `Nngh... am I dead?`],
      ['sayu', 'grin', `Nope. Although you were giving it a really good try.`],
    ],
    wakeAsk: () => [
      ['Who are you?', 'hurt', [['sayu', 'grin', `The girl who just saved your life. You're welcome, by the way. Take your time with the thank-you.`]]],
      ['Are you... an angel?', 'hurt', [['sayu', 'grin', `Me? Ha! No. Definitely not me.`], ['sayu', 'smile', `...That's the concussion talking. Lie still.`]]],
      ['What was that light? What did you do to me?', 'shock', [['sayu', 'smile', `Fixed you. Mostly. Don't ask me how, you wouldn't believe me anyway. You might crave oranges for a week. That's normal. Probably.`]]],
    ],
    wake2: () => [
      ['sayu', 'stern', `But seriously. You should be in a hospital bed for a month. That big guy doesn't hit like a person.`, () => setArt(null)],
      ['sayu', 'stern', `So think hard for me. Those guys. Did you see anything... abnormal?`],
    ],
    shrug: () => [['sayu', 'grin', `Ha! Fair. Bad luck happens. But humour me. The big one. Anything strange about him?`]],
    stars: () => [['sayu', 'happy', `Cute. Everybody sees stars. I'm asking about the big guy. Anything... off about him?`]],
    liar: () => [['sayu', 'stern', `Liar. You flinched when I said "the big one". Your face is terrible at secrets. Try again.`]],
    saw: () => [
      ['sayu', 'shock', `...Wait. You saw it? You actually SAW it?`],
      ['hero', 'stern', `Red. Like smoke, but it moved. Like it was alive. Like it was... looking at me.`],
      ['sayu', 'smile', `Huh. Okay. Okay okay okay. That changes things.`],
      ['sayu', 'grin', `Most people can't see that. They get a bad feeling and cross the street. You got a front-row seat. Lucky you!`],
    ],
    sawAsk: () => [
      ['Is that... good?', 'shock', [['sayu', 'grin', `Depends. Do you enjoy sleeping at night?`]]],
      [`I'd like to return my ticket, please.`, 'hurt', [['sayu', 'happy', `Sorry! No refunds, no exchanges. Store policy.`]], { ach: 'refund' }],
      ['(Stare at her.)', '', [['sayu', 'smile', `Don't look at me like that. I didn't make the rules. I just break them for a living.`]]],
    ],
    saw2: () => [
      ['sayu', 'stern', `Listen. If you can see that, then there's someone you really need to—`],
      ['narr', '', 'Heavy footsteps. Slow. Wet. Coming back up the street.', () => setArt(null)],
      ['sayu', 'stern', `...Oh, you have GOT to be kidding me.`],
    ],
    back: () => [
      ['e:possessed2', '', `Still breathing, kid? Let's fix that.`],
      ['e:possessed2', '', `And you brought a little friend. Good. I was getting hungry.`],
      ['sayu', 'grin', `Little?! Excuse me, I'm medium. Medium at LEAST.`],
      ['sayu', 'stern', `Okay. Up you get. Stand next to me.`],
    ],
    backAsk: () => [
      ['Can you fight?', 'stern', [['sayu', 'grin', `Not the punching kind. I'm the support. You're the punching. It's a great system. Very modern.`]]],
      [`Shouldn't we run?`, 'shock', [['sayu', 'stern', `From that? It'll just follow you home. Better here, where I can see it.`]]],
      [`I can't beat him. I already tried.`, 'hurt', [['sayu', 'smile', `You tried alone. This is a different fight now. Trust me.`]]],
    ],
    // her blessing, before the fight: the same blue light, sinking into him
    bless: () => [
      ['sayu', 'smile', `Hold still. This tickles a little.`, () => glow(2600)],
      ['narr', '', 'Blue light pours off her hands and sinks into your skin. The bruises stop aching. Your fists feel heavy and solid, like they belong to someone else. Someone dangerous.'],
      ['hero', 'shock', `...Whoa.`],
      ['sayu', 'grin', `Right? I'd say "use it wisely", but you're going to use it on his face, so... use it hard.`],
      ['sayu', 'stern', `You hit him. I'll keep you standing. And don't you dare die on me, I literally just fixed you.`],
    ],
    tips2: { 1: [['sayu', 'smile', `Hit him with everything you've got. He hits like a truck, so when he hurts you, I'll put you back together. All the way. Promise.`]] },
    after: () => [
      ['narr', '', 'He drops to his knees. Something tears loose from his back: pale, screaming without a sound. It claws at the air, rises over the rooftops, and then it is gone.', () => setArt('ghosts')],
      ['e:possessed2:The Big One', '', `...Wh-where am I? Why am I wet? My head...`],
      ['sayu', 'smile', `Go home, big guy. Drink some water. Call your mum.`],
      ['narr', '', 'He stares at her, then at you, then stumbles off into the rain without a word.'],
      ['narr', '', 'Your legs finally give out. You slide down the wall and land on the wet stones again. Sayu squats down next to you, grinning like she just won a bet.', () => setArt('sit')],
      ['sayu', 'grin', `Look at you! Still in one piece. Mostly. I'm a genius.`],
      ['hero', 'shock', `What the HELL was that?!`, () => { view.echo = { t0: performance.now() }; }],
    ],
    afterAsk: () => [
      ['Was that a GHOST?', 'shock', [['sayu', 'stern', `Close enough. Something hungry, that was wearing him like a coat. It's gone now. That's what matters tonight.`]]],
      ['Did that thing just... come out of him?', 'shock', [['sayu', 'stern', `Out of him, yes. Out of the city? Sadly, no. There are always more.`]]],
      [`I think I'm going to be sick.`, 'hurt', [['sayu', 'smile', `Not on my boots, please. Over there. Good. Deep breaths. In through the nose.`]]],
    ],
    after2: () => [
      ['sayu', 'stern', `Okay. Where was I, before Mr. Big so rudely interrupted? Right.`],
      ['sayu', 'stern', `There's someone you need to meet. Mr. Grenkov. 9 Lantern Row, in Old Town. Big green door. Ring twice, he's a bit deaf.`],
      ['hero', 'stern', `Grenkov? Who is he? What does he have to do with... that?`],
      ['sayu', 'grin', `Mr. Grenkov will answer your questions. All of them. Probably more than you want. He'll make you tea. You'll regret the tea.`],
    ],
    leave: () => [
      ['sayu', 'stern', `Go and see him. Tell him "Sayu Hirano sent you."`],
      ['sayu', 'grin', `Oh! And tell him I'm sorry I didn't practise this week. He'll say he's not upset. He's upset.`],
      ['sayu', 'happy', `And if Kaz is there too, say hi to Kaz for me!`],
      ['hero', 'stern', `...Who's Kaz?`],
      ['sayu', 'grin', `You'll see.`],
    ],
    leaveAsk: () => [
      ['Will I see you again?', 'smile', [['sayu', 'grin', `Oh, definitely. You're clearly a magnet for trouble. Next time I'll bring snacks.`]]],
      ['Thanks. For... you know. Saving my life.', 'smile', [['sayu', 'happy', `Twice! But who's counting? ...Me. I'm counting.`]]],
      ['Who even ARE you?', 'stern', [['sayu', 'grin', `Sayu Hirano. I literally just said. Were you not listening? Rude.`], ['sayu', 'smile', `...The rest, Grenkov can tell you. Or I will. Some other night.`]]],
    ],
    leave2: () => [
      ['sayu', 'smile', `Get home safe, okay? Lock your door. Maybe both locks.`],
      ['narr', '', `You blink, and she's gone. Just rain, an empty street, and the faint smell of a storm.`, () => { setArt(null); view.sayu = false; }],
    ],
    home: () => [
      ['narr', '', `You don't remember the walk home. Couch. Cold noodles. A can of something with a lightning bolt on it. The rain won't stop drumming on the window.`],
      ['hero', 'stern', `Sayu Hirano. Mr. Grenkov. 9 Lantern Row.`],
      ['narr', '', `You search both names. Nothing. Not a profile, not a photo, not a single post. As if neither of them exists.`],
      ['hero', 'stern', `...Red smoke. Blue light. A girl who heals people with her hands. Great. I've finally lost it.`],
    ],
    // the morning after: on the couch, it all comes back in pieces
    morning: () => [
      ['narr', '', `Sunlight. Actual sunlight, slanting through the window like it got lost on the way to some other city. Somewhere around dawn, the rain gave up.`],
      ['hero', 'hurt', `Nngh... What time is it...`],
      ['narr', '', `Your neck is stiff, your mouth tastes like batteries, and there are no bruises. Not one. You check twice.`],
      ['hero', 'stern', `...So it wasn't a dream.`],
      ['narr', '', `It comes back in pieces. The rain. The red smoke. And a voice, bright and pleased with itself.`],
      ['memory', 'grin', `Nope. Although you were giving it a really good try.`],
      ['memory', 'grin', `Most people can't see that. They get a bad feeling and cross the street. You got a front-row seat. Lucky you!`],
      ['hero', 'stern', `Lucky. Right.`],
      ['memory', 'stern', `Out of him, yes. Out of the city? Sadly, no. There are always more.`],
      ['narr', '', `You look out of the window. Chimneys, domes, a spire. Thousands of people making breakfast. Nobody looking up.`],
      ['hero', 'stern', `...How many more?`],
    ],
    morningAsk: () => [
      ['(Pretend none of it happened.)', '', [
        ['narr', '', `You try. You really do. You make it all the way to the kettle before her voice pops up again.`],
        ['memory', 'happy', `Next time I'll bring snacks.`],
        ['hero', 'grin', `...She's going to show up again whether I like it or not, isn't she.`],
      ]],
      ['(Go over everything she said.)', '', [
        ['memory', 'stern', `There's someone you need to meet. Mr. Grenkov. 9 Lantern Row, in Old Town.`],
        ['memory', 'grin', `Big green door. Ring twice, he's a bit deaf.`],
        ['hero', 'stern', `Green door. Ring twice. Got it.`],
      ]],
      ['(Check your hands.)', '', [
        ['narr', '', `Knuckles split open last night. This morning, smooth skin. Like a rumour of a fight.`],
        ['memory', 'smile', `You might crave oranges for a week. That's normal. Probably.`],
        ['hero', 'shock', `...Why do I want an orange so badly right now.`],
      ]],
    ],
    morning2: () => [
      ['memory', 'grin', `He'll make you tea. You'll regret the tea.`],
      ['memory', 'happy', `And if Kaz is there too, say hi to Kaz for me!`],
      ['hero', 'stern', `Kaz. Grenkov. A girl with glowing hands who thinks she's medium.`],
      ['hero', 'grin', `"Sayu Hirano sent you." ...Yeah. Okay.`],
      ['narr', '', `You drag yourself off the couch, find a jacket that mostly smells clean, and grab your keys. Somewhere in the Old Town there's a big green door, and you have a lot of questions for whoever is behind it.`],
    ],
    // ---- Chapter 1
    day: () => [
      ['narr', '', `Outside, Raincourt has put on its best weather: a thin silver drizzle, a few torn clouds, and behind them something that is very nearly sunshine.`],
      ['narr', '', `By local standards, this is a heatwave. A man on the corner is wearing sunglasses. A woman at the bus stop has taken off her scarf, which is practically a carnival.`],
      ['hero', 'stern', `Old Town. Lantern Row. That's the other side of the Vell...`],
      ['hero', 'grin', `...So, the 14. If it shows up. It never shows up.`],
      ['narr', '', `It shows up. Twenty minutes late, steamed up inside, smelling of wet coats and somebody's egg sandwich. You get the last seat, the one over the wheel.`],
    ],
    dayAsk: () => [
      ['(Look out of the window.)', '', [['narr', '', `Glass towers and cranes slide past, then the long grey back of the river, then brick and chimneys and iron lamp posts. It's like the bus is driving backwards in time.`]]],
      ['(Look up Lantern Row on your phone.)', '', [['narr', '', `A narrow street in the Old Town. Two stars on one review: "Lovely old houses. Strange noises at night. Would not live there." The phone dies right after. Classic.`]]],
      ['(Rehearse what to say.)', '', [['hero', 'stern', `"Hi, a girl with glowing hands sent me, I saw red smoke, please explain." ...Nailed it.`]]],
    ],
    day2: () => [
      ['narr', '', `The driver takes the bridge like he has a personal grudge against it. Three stops later, the Old Town closes around the bus like a hand.`],
    ],
    row: () => [
      ['narr', '', `Lantern Row. Tall stone houses, wet cobbles, a bicycle chained to a lamp post that probably remembers horses. The drizzle softens everything to watercolour.`],
      ['narr', '', `Number 9 is right where she said it would be. Big green door. A brass plate with the number. Flowers in the window box, somehow thriving.`],
      ['hero', 'stern', `Big green door. Ring twice. "He's a bit deaf."`],
      ['narr', '', `You press the bell. Twice. Somewhere deep in the house, absolutely nothing happens.`],
      ['hero', 'stern', `...Okay.`],
      ['narr', '', `You press it again. And again. And once more for luck. It just clicks, like a cheap pen.`],
      ['hero', 'grin', `A deaf man with a broken doorbell. Fantastic. Great system, Sayu.`],
    ],
    rowAsk: () => [
      ['(Knock.)', '', [['hero', 'stern', `Fine. The old-fashioned way.`]]],
      ['(Peer through the window.)', '', [['narr', '', `Dark wood, stacks of books, a lamp left on in the daytime. Nothing moves. You decide to knock before someone calls the police on you.`]]],
      ['(Consider going home.)', '', [['hero', 'stern', `...No. I took the 14 for this. I'm not taking the 14 twice in one day for nothing.`]]],
    ],
    knock: () => [
      ['narr', '', `You knock. Once.`, () => sfx('knock')],
      ['narr', '', `Nothing. You knock again. Twice.`, () => sfx('knock')],
      ['narr', '', `Still nothing. You raise your fist for a third time, and—`],
    ],
    door: () => [
      ['narr', '', `The door swings open before your knuckles land. A man fills the gap: tired eyes, messy fair hair, a coat that has seen a few fights of its own. He keeps the door between you, like a shield.`],
      ['door', '', `...Yes?`],
      ['hero', 'stern', `Hi. Uh. Sorry. I'm looking for Mr. Grenkov?`],
      ['door', '', `Never heard of him.`],
      ['hero', 'shock', `This is 9 Lantern Row, right? Big green door?`],
      ['door', '', `Lots of doors are green. It's a popular colour.`],
    ],
    doorAsk: () => [
      ['Someone told me he lives here.', 'stern', [['door', '', `Someone tells a lot of people a lot of things. Have a nice day.`]]],
      ['(Look past him, into the house.)', '', [['narr', '', `He shifts half a step, and the gap shrinks with him. Behind him: a dark hallway, the smell of old books and very strong tea.`], ['door', '', `Lost something?`]]],
      [`Is there a Kaz here, maybe?`, 'grin', [['narr', '', `His eyes narrow. Just a fraction.`], ['door', '', `Don't know any Kaz. Don't know any anybody.`]]],
    ],
    door2: () => [
      ['narr', '', `He starts to close the door.`],
      ['hero', 'shock', `Wait! Sayu Hirano sent me.`],
      ['narr', '', `The door stops. For the first time, he really looks at you: your face, your hands, the places where last night's bruises should be.`],
      ['door', '', `...Say that again. Quieter.`],
      ['hero', 'stern', `(Sayu Hirano sent me.)`],
      ['narr', '', `He glances up the street, then down it. When he speaks again, it's barely above the drizzle.`],
      ['door', '', `And what would Miss Hirano want with a boy like you?`],
      ['hero', 'stern', `(Last night. Three guys jumped me on Fifth Street. One of them was... wrong. Red smoke all around him, moving. Like it was alive.)`],
      ['door', '', `(You saw the smoke.)`],
      ['hero', 'stern', `(I saw it. It looked at me. Then she showed up, did something with blue light, and it came out of him. Screaming. And then I was... fixed.)`],
      ['narr', '', `He says nothing for a long moment. Rain ticks on the brass number plate.`],
      ['door', '', `(Was she hurt?)`],
      ['hero', 'grin', `(Not a scratch. She said to tell you she's sorry she didn't practise this week.)`],
      ['narr', '', `Something cracks across his face, almost a smile, and it's gone again just as fast.`],
      ['door', '', `...Of course she is.`],
    ],
    doorAsk2: () => [
      ['Are you Mr. Grenkov?', 'stern', [['door', '', `Not on the doorstep. Nothing on the doorstep.`]]],
      [`Is Kaz in? She said to say hi.`, 'grin', [['door', '', `...Kaz will be thrilled. Kaz is always thrilled. Inside.`]]],
      ['(Say nothing.)', '', [['door', '', `Good. You can keep your mouth shut. That's rarer than seeing smoke.`]]],
    ],
    door3: () => [
      ['door', '', `Come in. Wipe your feet. Don't touch anything that hums.`],
      ['door', '', `And you'll have tea. Everyone has tea.`],
      ['hero', 'stern', `(She did warn me about the tea.)`],
      ['narr', '', `He steps aside and opens the door wide enough for you, and not one inch more. It closes behind you with a heavy, final click.`],
    ],
    // ---- Chapter 1, inside: tea, truth, an offer
    in1: () => [
      ['narr', '', `Inside, the house is every bit as dark as it looked from the street. Heavy curtains, candles burning in the middle of the day, a chandelier nobody has dusted since gas lighting was cutting-edge.`],
      ['narr', '', `Books on every surface. A marble bust that looks offended to be here. A skull on a shelf that you decide, firmly, not to ask about.`],
      ['grenkov', 'stern', `Sit. Not that one, the leg's loose. That one.`],
      ['hero', 'stern', `...Thanks.`],
      ['narr', '', `He vanishes through an archway and comes back with two chipped cups and a teapot older than both of you put together.`],
      ['grenkov', 'grin', `Tea.`],
    ],
    teaAsk: () => [
      ['(Take a sip.)', '', [
        ['narr', '', `It's cold. Stone cold. And it tastes of... cinnamon? Pennies? Something that might once have been a flower, or a cough sweet.`],
        ['hero', 'hurt', `...Mm. Lovely.`],
        ['grenkov', 'squint', `Liar. She warned you about the tea.`],
      ]],
      ['(Smell it first.)', '', [
        ['narr', '', `It smells like the inside of a church cupboard. You sip it anyway. It is cold, and it is strange, and it is somehow both at once.`],
        ['hero', 'hurt', `Is it... supposed to be cold?`],
        ['grenkov', 'calm', `It's supposed to be drunk. Temperature is a matter of opinion.`],
      ]],
      [`What's in it?`, 'stern', [
        ['grenkov', 'calm', `Tea. Mostly.`],
        ['narr', '', `You sip. It is cold, and there is definitely something in it that isn't tea. Possibly several somethings.`],
        ['hero', 'hurt', `...Mostly.`],
      ]],
    ],
    in2: () => [
      ['grenkov', 'stern', `Introductions. I am Grenkov. "Mister Grenkov" to strangers. You have drunk my tea, so you are no longer a stranger.`, () => { S.metG = 1; }],
      ['hero', 'shock', `So you ARE him! What was all the "never heard of him" at the door?`],
      ['grenkov', 'squint', `People who knock on that door want something from me, or want me dead. Often both. At my age, one learns to be a poor host on the doorstep.`],
      ['grenkov', 'stern', `Now. Last night. Let me tell you what you saw, and what she is, and what I am.`],
      ['grenkov', 'stern', `Sayu and I are exorcists.`],
      ['hero', 'shock', `Exorcists? Like... priests? Holy water, Latin, heads spinning round?`],
      ['grenkov', 'calm', `No. Fewer robes. More bruises.`],
      ['grenkov', 'stern', `That thing tearing out of your big friend has a name. An eidolon. A spirit, of a sort. Most people never see one. They feel a chill, a bad mood, a sudden urge to cross the street. That's all.`],
      ['grenkov', 'squint', `But you saw it. Colour, shape, smoke. You said it looked at you.`],
      ['hero', 'stern', `It did.`],
      ['grenkov', 'stern', `Then you have the sight. And the ones who can see an eidolon... have what it takes to become exorcists themselves. Not many do. One in a great many.`],
    ],
    sightAsk: () => [
      ['Why me?', 'stern', [['grenkov', 'calm', `Nobody knows. Bloodlines, some say. Bad luck, say others. A brush with death, say the cheerful ones. You had one of those last night, didn't you?`]]],
      ['Is that how Sayu started?', 'stern', [['grenkov', 'grin', `Sayu is the finest healer I've ever trained. And the most annoying. The two facts are related.`], ['grenkov', 'calm', `Her story is hers to tell. Ask her. She will tell you far too much of it.`]]],
      [`So what, I just... fight ghosts now?`, 'shock', [['grenkov', 'squint', `Not yet. Not tonight. Possibly not ever. That part is up to you.`]]],
    ],
    in3: () => [
      ['grenkov', 'calm', `I won't lie to you. The road to becoming a true exorcist is long. It is hard, and it is dangerous. People get hurt. People quit. Some don't get the chance to quit.`],
      ['grenkov', 'grin', `But it's worth it. Every soul you pull back out of the dark, every street that sleeps a little easier... there's nothing else like it. Nothing in the world.`],
      ['grenkov', 'stern', `So. I'll ask you once, and I'll respect the answer either way.`],
    ],
    offerAgain: () => [
      ['grenkov', 'stern', `...So. I'll ask you once more, and I'll respect the answer either way.`],
    ],
    no: () => [
      ['hero', 'stern', `No. I'm sorry. I just... I want my normal life back.`],
      ['grenkov', 'calm', `That's a fine answer. It's the one most sensible people give.`],
      ['grenkov', 'stern', `Go home. Lock your door. And if the smoke ever looks at you again... you know where the green door is.`],
      ['narr', '', `He walks you out. The 14 is late, as usual.`],
    ],
    no2: () => [
      ['narr', '', `That night, back on the couch. Phone in one hand, cold noodles in the other. Normal. Exactly what you asked for.`],
      ['narr', '', `Outside, the rain keeps falling. And somewhere out there between the streetlights, something you can still see turns, slowly, toward your window.`],
    ],
    yes: () => [
      ['hero', 'stern', `Yes. Teach me.`],
      ['grenkov', 'grin', `Good. ...Don't thank me yet.`],
      ['grenkov', 'stern', `First lesson, and the most important one: forget everything you think you know about fighting.`],
      ['grenkov', 'squint', `Thugs in an alley are one thing. They feel pain. They run when they lose. They have mothers who'd like them home for dinner.`],
      ['grenkov', 'stern', `The things we hunt crawled out of hell, or somewhere next door to it. They don't tire. They don't scare. And they don't stop.`],
      ['grenkov', 'stern', `It gets messy. Bloody. Confusing. You'll see things that make no sense, and some of them will try very hard to kill you. Sometimes they manage it.`],
    ],
    warnAsk: () => [
      ['How bloody are we talking?', 'shock', [['grenkov', 'calm', `Bring a change of clothes. Always. Two, on a Friday.`]]],
      [`You're really selling this.`, 'grin', [['grenkov', 'stern', `I am not selling, apprentice. I am warning. The selling is Sayu's job.`]]],
      ['(Swallow hard.)', '', [['grenkov', 'grin', `That's the right reaction. Keep it. Fear keeps you careful.`]]],
    ],
    draw: () => [
      ['grenkov', 'squint', `Here. You'll want to know what you're up against.`],
      ['narr', '', `He digs a pen and a sheet of yellowed paper out of a drawer and starts to draw: hunched over, tongue poking out of the corner of his mouth, sighing and scratching out lines as he goes.`],
      ['grenkov', 'calm', `...There. A visual aid.`],
    ],
    lesson: () => [
      ['narr', '', `He holds up the page with enormous pride. The drawings are... well. A child could have done them. A small child. In the dark. With the wrong hand.`],
      ['hero', 'stern', `...You drew those just now?`],
      ['grenkov', 'grin', `Art is not my gift. Pay attention.`],
      ['grenkov', 'stern', `This one is an eidolon. Like the one you saw last night.`, () => focusArt(0.615, 0.40, 2.6)],
      ['grenkov', 'calm', `Eidolons are the weakest of them. Scraps of spirit, lost things. Most of them aren't even malicious. They drift. They whisper. They cling.`],
      ['grenkov', 'stern', `But they can slip inside a person, and once they're in, they bend you. Anger, hunger, spite: they turn it all up. Destructive tendencies, the old books call it.`],
      ['hero', 'stern', `The big guy.`],
      ['grenkov', 'calm', `The big guy. Until last night, probably just a big guy.`],
      ['grenkov', 'squint', `These are terans.`, () => focusArt(0.71, 0.55, 2.4)],
      ['grenkov', 'stern', `Beasts. Violent, mindless, and always hungry. They feed on human flesh, and some feed on stranger things: fear, grief, memories, joy. A teran can eat your happiness and leave you breathing.`],
      ['grenkov', 'stern', `No thoughts, no plans, no mercy. Just appetite. You don't reason with a teran. You put it down.`],
      ['hero', 'shock', `Does it have... spikes?`],
      ['grenkov', 'grin', `It's a very accurate drawing.`],
      ['grenkov', 'squint', `And this... is a daemon.`, () => focusArt(0.625, 0.72, 2.5)],
      ['grenkov', 'stern', `Don't let the pitchfork fool you. Daemons are clever. Patient. They lie beautifully and plan even better.`],
      ['grenkov', 'stern', `They thrive on chaos and violence. A riot, a war, a family tearing itself apart... to a daemon, that's a banquet. And they're very good at cooking it up themselves.`],
      ['hero', 'stern', `So the cartoon devil is the worst one.`],
      ['grenkov', 'stern', `The cartoon devil is the worst one.`, () => focusArt(0.5, 0.5, 1)],
      ['grenkov', 'calm', `Eidolons. Terans. Daemons. Remember those three words. Your life is going to depend on them.`],
    ],
    // back at the table: not ready, and a job to go and watch
    weak: () => [
      ['narr', '', `He lets the page drop onto the table, next to your untouched tea.`],
      ['grenkov', 'calm', `Now. The bad news.`],
      ['hero', 'stern', `There's worse news than the cartoon devil?`],
      ['grenkov', 'stern', `You. Look at you. One possessed thug threw you around an alley like a wet coat, and Sayu had to scrape you off the pavement.`],
      ['grenkov', 'squint', `Right now you're too weak to even start down this road. And honestly? I don't know if you have what it takes. Nobody does, on the first day.`],
    ],
    weakAsk: () => [
      ['I took a beating and got back up.', 'grin', [['grenkov', 'grin', `You did. It's the only reason we're still talking.`]]],
      ['Then why offer at all?', 'stern', [['grenkov', 'calm', `Because the sight doesn't come to people by accident. And because Sayu doesn't send me strays. Usually.`]]],
      ['(Hold his stare.)', '', [['narr', '', `You hold his stare. He seems to approve of that. A little.`]]],
    ],
    weak2: () => [
      ['grenkov', 'stern', `So before I teach you anything, you watch. You see what this work really looks like, from a safe distance. Relatively safe.`],
      ['grenkov', 'grin', `And you're in luck. One of ours is on a job right around the corner. A simple one.`],
      ['hero', 'stern', `How simple?`],
      ['grenkov', 'calm', `Simple enough for a first look. There's a construction site on Chainer Street, ten minutes' walk from here. Work stopped months ago. The crew swore the place was haunted, and for once, the crew was right.`],
      ['grenkov', 'stern', `Her name is Isabella. Break in, find her, and introduce yourself as Mr. Grenkov's new apprentice.`],
      ['hero', 'shock', `Break in?`],
      ['grenkov', 'squint', `The gate is chained. The fence is not. In my day, apprentices did not need everything explained.`],
    ],
    isaAsk: () => [
      [`What's she like?`, 'stern', [['grenkov', 'squint', `Serious. Capable. Doesn't laugh at my jokes.`], ['hero', 'grin', `So, sensible.`], ['grenkov', 'stern', `Get out of my house.`]]],
      [`Does she know I'm coming?`, 'stern', [['grenkov', 'laugh', `Absolutely not.`], ['grenkov', 'grin', `Tell her I said it'll be good for her too. She'll love that.`]]],
      [`"Apprentice." I like the sound of that.`, 'grin', [['grenkov', 'calm', `Don't get used to it. Apprentices who get eaten don't stay apprentices.`]]],
    ],
    weak3: () => [
      ['grenkov', 'calm', `Off you go. Good luck, apprentice. Try not to get eaten.`],
      ['narr', '', `When you close the green door behind you, he's already pouring himself another cup of that tea.`],
    ],
    // ten minutes on foot: the city, then the site
    walk: () => [
      ['narr', '', `Lantern Row tips you back out into the city. Ten minutes on foot, he said.`],
      ['narr', '', `The drizzle thins as you walk, and somewhere between the old town and the new blocks it gives up altogether. Raincourt blinks up at a pale sky like it forgot what one was.`],
      ['hero', 'stern', `Apprentice. ...I'm an apprentice now. Of what, exactly?`],
      ['narr', '', `Chainer Street. You can see the scaffolding from two blocks away.`],
    ],
    site: () => [
      ['narr', '', `The site sits behind a tall wooden fence covered in faded notices. KEEP OUT. DANGER. HARD HATS MUST BE WORN. Under one of them, someone has scrawled: NOPE.`],
      ['narr', '', `Two boards don't quite meet near the corner. You squeeze through the gap. Technically, you have now broken in.`],
      ['narr', '', `Inside: mud, puddles, pallets of stone blocks nobody came back for. An old building half-restored, wrapped in rusting scaffolds and creeping ivy. It's quiet. Too quiet, for the middle of the day.`],
      ['hero', 'stern', `Hello? ...Isabella? Mr. Grenkov sent me?`],
    ],
    siteAsk: () => [
      ['(Check under the tarps.)', '', [['narr', '', `Under the first tarp: cement bags. Under the second: more cement bags. A rat looks up at you like you're the weird one here.`]]],
      ['(Look into the old building.)', '', [['narr', '', `The archway breathes out cold air. Colder than it has any right to be, on a day like this.`]]],
      ['(Call out again.)', '', [['hero', 'shock', `ISABELLA?`], ['hero', 'stern', `...Great. Yelling a stranger's name in an empty haunted building. That's how every horror movie starts.`]]],
    ],
    site2: () => [
      ['narr', '', `You poke around for a while. Nothing. Nobody.`],
      ['narr', '', `Then, from somewhere above you: metal ringing on metal. A scrape. And a groan, a man's groan, stretched out far too long.`, () => sfx('hit')],
      ['narr', '', `It's coming from the scaffolding. You find a ladder and climb.`],
    ],
    scaffold: () => [
      ['narr', '', `Up on the boards, a girl in a school blazer stands with a sabre in her hand. Facing her, something that used to be a workman lurches out of the archway: pale, torn, trailing smoke.`],
      ['hero', 'shock', `...No. No, no, no. Not again.`],
      ['isabella', 'stern', `Civilian. Get behind me and don't touch anything.`],
      ['hero', 'shock', `I'm not a... Mr. Grenkov sent me! I'm his new apprentice!`],
      ['isabella', 'squint', `...Of course he did.`],
      ['isabella', 'calm', `Fine. Then stand there and watch. Don't blink, apprentice.`],
    ],
    // the lesson fight: she fights, he watches
    tipsA: {
      1: [['isabella', 'calm', `Lesson one. That's an eidolon. Fists go straight through them, and ordinary steel barely scratches them.`],
        ['isabella', 'stern', `So you use the right tools. Holy water first. It burns them.`],
        ['tip', '', `Isabella fights this one alone. Open Items and use the Holy water.`]],
      2: [['isabella', 'calm', `Lesson two. Every trained exorcist has oath skills: techniques that are theirs and nobody else's.`],
        ['isabella', 'stern', `And no, you can't have any. Not one of them, not without striking an oath first.`],
        ['hero', 'stern', `An oath? To who? What kind of oath?`],
        ['isabella', 'stern', `I don't have time for that now. Watch.`],
        ['tip', '', `Open Oath Skills and use Returning Blade. She throws her sabre, and it never misses.`]],
      3: [['tip', '', `The lesson's over. Fight however you like.`]],
    },
    afterA: () => [
      ['narr', '', `The sabre spins back out of the air and slaps into her palm like it never left. The workman comes apart into cold smoke.`],
      ['hero', 'shock', `Did your sword just... come back?`],
      ['isabella', 'calm', `It always comes back.`],
      ['narr', '', `Then the archway breathes out again. Three more shapes shuffle out of the dark, caps pulled low, hands reaching.`],
      ['isabella', 'stern', `...Three of them.`],
      ['isabella', 'stern', `Apprentice. Catch.`],
      ['narr', '', `Something spins through the air at you. You catch it more by luck than skill: a plain-handled knife, its blade etched with tiny letters you can't read.`],
      ['isabella', 'calm', `That one's special. Blessed steel. It cuts what shouldn't be there. Your fists won't do a thing to them.`],
      ['hero', 'stern', `You're handing a knife to a guy you met forty seconds ago?`],
      ['isabella', 'stern', `Lending it. To Grenkov's apprentice. Don't make me regret it.`],
      ['tip', '', `You got the Blessed knife (equipped). Spirits barely feel ordinary hits: only consecrated steel and holy water really hurt them.`],
    ],
    tipsB: {
      1: [['isabella', 'stern', `Stay beside me. Watch their hands. They grab.`],
        ['tip', '', `Now you both fight: you first, then Isabella. Your Oath Skills stay locked: you haven't sworn an oath.`]],
    },
    // and then the one that was holding them here
    foreman: () => [
      ['narr', '', `The last of them sinks into the boards like water into sand. Quiet again. You realise you're breathing very hard.`],
      ['hero', 'stern', `Is that... is that it?`],
      ['isabella', 'squint', `No. Those were the small ones. Something was keeping them here.`],
      ['narr', '', `Down in the yard, a pallet of stone blocks shifts. Then a hand comes over the edge of the platform. A work glove. An orange vest. A yellow hard hat, cracked down the middle.`],
      ['narr', '', `He hauls himself up onto the scaffold. A workman. Or he was, months ago. The thing wearing him now burns red around the edges.`],
      ['isabella', 'stern', `A corpse. One of them found a body to wear.`],
      ['isabella', 'angry', `That makes it much stronger. Don't let it get its hands on you. And when it winds up, block, or get behind me.`],
    ],
    foremanAsk: () => [
      [`He's... dead? He's DEAD?`, 'shock', [['isabella', 'stern', `Very. Focus.`]]],
      ['(Grip the knife.)', '', [['narr', '', `Your hand is shaking. You hold on to the knife anyway.`]]],
    ],
    tipsC: {
      1: [['tip', '', `When the Foreman raises his shovel, the next blow is enormous. Block it, or have Isabella step in with Cover. Holy water hurts him too.`]],
    },
    fallen: () => [
      ['isabella', 'angry', `Get UP. I am not explaining to Grenkov how I lost his apprentice on day one.`],
    ],
    // after: the picture of the two of them on the scaffold
    meet: () => [
      ['narr', '', `The red thing tears loose and thins into nothing. What's left on the boards is just a man in a hard hat, finally still.`],
      ['isabella', 'calm', `...Rest now.`],
      ['narr', '', `She sheathes the sabre. Then she turns and looks at you properly for the first time: arms crossed, eyes narrowed, like someone checking a receipt.`],
      ['isabella', 'stern', `So. Grenkov's new apprentice.`],
      ['hero', 'grin', () => `${S.name}. Hi.`],
      ['isabella', 'stern', `Isabella. How long have you been his apprentice?`],
      ['hero', 'stern', `Since... about an hour ago? It's a long story.`],
      ['isabella', 'calm', `Make it short.`],
      ['narr', '', `So you do. The alley. The big guy with the red aura. The girl with the blue light. The green door, the cold tea, the terrible drawings.`],
    ],
    meetAsk: () => [
      ['(Mention Sayu.)', '', [['hero', 'stern', `Sayu found me. She's the one who sent me to him.`], ['isabella', 'squint', `Sayu. That explains a lot.`], ['hero', 'stern', `Meaning?`], ['isabella', 'calm', `Meaning she likes strays.`]]],
      ['(Mention the drawings.)', '', [['hero', 'grin', `He drew me a teran. With spikes.`], ['isabella', 'calm', `He showed you the spiky one.`], ['hero', 'grin', `He was very proud of it.`], ['isabella', 'smile', `He always is.`]]],
      ['(Keep it brief.)', '', [['hero', 'stern', `Got jumped. Saw a ghost. Met a man with bad tea. Here I am.`], ['isabella', 'calm', `Good. Short and in order. You can be taught, then.`]]],
    ],
    meet2: () => [
      ['isabella', 'calm', `He sent you to watch. To see whether you'd run.`],
      ['hero', 'stern', `I didn't run.`],
      ['isabella', 'stern', `No. You didn't.`],
      ['isabella', 'squint', `You also nearly got your arm bitten off.`],
      ['isabella', 'calm', `Keep the knife for now. We're not finished. The foreman was holding them here, but a few eidolons are still drifting around the site.`],
      ['isabella', 'stern', `Better we clear them out before they find another corpse to wear. One was plenty.`],
      ['hero', 'stern', `We?`],
      ['isabella', 'calm', `You're here, aren't you? Stay close, do as I say, and try not to die. Grenkov would never let me hear the end of it.`],
    ],
    meetAsk2: () => [
      [`Yes, ma'am.`, 'grin', [['isabella', 'squint', `Don't call me ma'am.`]], { ach: 'maam' }],
      [`This is the "simple mission"?`, 'stern', [['isabella', 'calm', `This is the simple mission.`], ['hero', 'stern', `...Great.`]]],
    ],
    // the rest of the site, once all six are gone
    cleared: () => [
      ['narr', '', `The last one fades with a sigh that might have been relief. The cold goes out of the air. Somewhere below, a pigeon lands on a pallet like nothing ever happened here.`],
      ['isabella', 'calm', `That's all of them. The site's clean.`],
      ['hero', 'stern', `So that's the job? Every day?`],
      ['isabella', 'stern', `On a good day.`],
      ['isabella', 'calm', `...You did all right. For someone who's been an apprentice for half a day.`],
      ['hero', 'grin', `"All right." I'll take it.`],
      ['isabella', 'calm', `Things should be fine here now. There's nothing left to climb into the next poor man who falls off a scaffold.`],
      ['isabella', 'stern', `Come on. We're going back to Mr. Grenkov. He'll want to hear it from both of us.`],
    ],
    // back at 9 Lantern Row: what an oath is
    oaths: () => [
      ['narr', '', `The green door opens before you can knock. Grenkov looks the two of you up and down, like he's counting fingers.`],
      ['grenkov', 'squint', `Both of you. All your fingers. Good. Sit. The tea is still warm. More or less.`],
      ['isabella', 'calm', `Six eidolons, and the one that was holding them there. The Chainer Street site is clean.`],
      ['grenkov', 'grin', `Of course it is.`],
      ['grenkov', 'calm', `And you, apprentice? Still want the job?`],
      ['hero', 'stern', `...Isabella said I can't have any oath skills without striking an oath. Then she said she didn't have time to explain.`],
      ['isabella', 'stern', `I didn't.`],
      ['grenkov', 'calm', `An oath is a pact. Sworn with an angel.`],
      ['hero', 'shock', `An ANGEL? Like... an actual angel? Wings, halo, the whole thing?`],
      ['grenkov', 'stern', `Wings are optional. The rest isn't. You bind yourself to one of them, and in return it lends you a sliver of what it is. That's where oath skills come from. Not from practice. From them.`],
      ['grenkov', 'calm', `Every exorcist worth the name is sworn to one. Isabella?`],
      ['isabella', 'calm', `Mine is Yelahiah.`],
      ['isabella', 'calm', `My family has been sworn to Yelahiah for generations. It's tradition.`],
      ['grenkov', 'grin', `"Tradition," she says. As if it were a recipe for soup.`],
      ['grenkov', 'stern', `The De Torquemada are one of the most prestigious families in the exorcist world, boy. Half the old books on these shelves have one of them scribbled in the margins.`],
      ['isabella', 'squint', `Mr. Grenkov.`],
      ['grenkov', 'calm', `I am only saying.`],
      ['hero', 'stern', `So how do I get one? Do I pray? Fill in a form?`],
      ['grenkov', 'calm', `You don't get one. They come to you. And an angel only asks for an oath from someone it already sees as an exorcist.`],
      ['grenkov', 'stern', `Right now you're a boy with a borrowed knife. So we fix that. I'll be sending you on a mission soon. A proper one.`],
      ['hero', 'stern', `How soon is "soon"?`],
      ['grenkov', 'grin', `Soon enough. Go home. Sleep. Eat something that didn't come out of a vending machine.`],
    ],
    // outside, late afternoon: she says goodbye
    farewell: () => [
      ['narr', '', `Outside, the afternoon has gone gold and tired. The drizzle is back, soft enough to ignore. At the door, Isabella stops and looks back over her shoulder.`],
      ['isabella', 'calm', `Apprentice.`],
      ['isabella', 'calm', `Thank you. For your help today. You were more use than I expected.`],
      ['hero', 'grin', `That's... almost a compliment.`],
      ['narr', '', `There's a faint smile on her face. It might even be real.`],
      ['isabella', 'smile', `It will be good not to be the youngest one at that table anymore.`],
      ['narr', '', `Then she's off down Lantern Row, sabre and all, before you can think of anything clever to say.`],
    ],
    // Chapter 2: the phone rings
    call: () => [
      ['narr', '', `Three days later. Sunlight through the window again. You've slept on this couch so often it has a dent shaped like you.`],
      ['narr', '', `Your phone rattles across the coffee table. Unknown number.`, () => ring()],
      ['hero', 'hurt', `Nngh... Hello?`],
      ['isaphone', 'calm', `Apprentice. It's Isabella.`],
      ['hero', 'shock', `Isabella? How did you even get my number?`],
      ['isaphone', 'stern', `Mr. Grenkov gave it to me. We have a mission.`],
      ['hero', 'stern', `Wait. Why are you calling me? Why isn't Mr. Grenkov?`],
      ['isaphone', 'stern', `Mr. Grenkov doesn't own a phone.`],
      ['hero', 'shock', `He doesn't own a PHONE?`],
      ['isaphone', 'calm', `He barely owns anything. A kettle, a lot of books, and that coat. That's about it.`],
      ['hero', 'stern', `...That explains a lot about the house.`],
      ['isaphone', 'calm', `Listen. There's an abandoned house on the other side of the city. People say it's haunted.`],
      ['isaphone', 'stern', `When people say a place is haunted, it usually means eidolons are taking control of it. We're going there, and we're getting rid of them before anything serious happens.`],
      ['hero', 'stern', `Got it. When?`],
      ['isaphone', 'calm', `Tonight. It's easier to break in after dark. No police, no neighbours asking questions.`],
      ['hero', 'grin', `Breaking and entering. Again. I love this job.`],
      ['isaphone', 'stern', `One more thing. Missions tend to take a long time, and you don't want to run out of supplies halfway through one. So first, I'm taking you to see Blanche.`],
      ['hero', 'stern', `Blanche?`],
      ['isaphone', 'calm', `A professional. She's a healing exorcist, and she arranges and sells exorcism items too. If you need it on a mission, Blanche has it.`],
      ['isaphone', 'calm', `I'm sending you the address. Meet me there.`],
      ['narr', '', `The line goes dead. A second later the phone buzzes again: an address, and nothing else. Not even a full stop.`, () => buzz('ring')],
    ],
    // out of the house: rain, the bus to the commercial district
    bus: () => [
      ['narr', '', `By the time you're out of the door, the sunshine has changed its mind. Rain, steady and grey, the whole city shining with it.`],
      ['narr', '', `You catch the bus across the Vell. The old town slides away behind you: stone, chimneys, domes. Ahead, glass towers, the newer city.`],
      ['hero', 'stern', `Commercial district. Never been to a doctor's office there. Never been able to afford one.`],
    ],
    busstop: () => [
      ['narr', '', `The bus hisses to a stop between glass shopfronts and banners. You jump off into the rain, and there she is, leaning against the shelter, hands in her pockets.`],
      ['isabella', 'calm', `Apprentice.`],
      ['hero', 'shock', `Isabella? I thought we were meeting at Blanche's.`],
      ['isabella', 'calm', `This is the closest stop to it. I knew you'd get off here, so I decided to wait here instead.`],
      ['isabella', 'stern', `Besides, you'd have got lost. Everyone does, the first time.`],
      ['hero', 'stern', `I have a phone. With maps.`],
      ['isabella', 'squint', `Mm-hm.`],
      ['hero', 'grin', `...Okay. I would probably have got lost.`],
      ['isabella', 'calm', `Come on. It's a short walk.`],
    ],
    avenue: () => [
      ['narr', '', `You walk down the avenue together. Shop windows glow gold through the rain; a bus slides past, full of tired faces.`],
      ['hero', 'stern', `So. Blanche. What's she like?`],
      ['isabella', 'calm', `She's a healing exorcist. And a doctor. A real one, degree and everything.`],
      ['isabella', 'calm', `So technically, you should call her Dr. Abelard.`],
      ['hero', 'stern', `Technically?`],
      ['isabella', 'stern', `She hates it. Call her Blanche, or she'll spend ten minutes telling you why you shouldn't.`],
      ['hero', 'stern', `A healing exorcist... Sayu healed me, a few days ago. In the alley. There was this blue light, and then nothing hurt anymore.`],
      ['isabella', 'calm', `Then Sayu is, in a way, a healing exorcist as well.`],
      ['hero', 'stern', `"In a way"?`],
      ['isabella', 'stern', `We're here.`],
    ],
    intercom: () => [
      ['narr', '', `A narrow door between two shopfronts. A brass plate, polished to a shine: B. ABELARD, M.D. Isabella presses the intercom.`, () => buzz('blip')],
      ['bintercom', 'calm', `Hello?`],
      ['isabella', 'calm', `It's me.`],
      ['bintercom', 'shock', `ISABELLA?! Oh my goodness! Come up, come up, come up! Second floor, my office! And don't you dare take the stairs slowly!`],
      ['narr', '', `The door buzzes open. Isabella sighs like someone about to walk into bad weather.`],
    ],
    hug: () => [
      ['narr', '', `The office door is barely open before a woman in a white coat crosses the room and wraps Isabella in a hug that lifts her onto her toes.`],
      ['blanche', 'gasp', `Look at you! Are you all right? Are you eating? You're eating, aren't you? You look thin. Is that a bruise? Is that a BRUISE?`],
      ['isabella', 'stern', `Blanche.`],
      ['blanche', 'happy', `Your hair's grown! Oh, I could just squish you.`],
      ['isabella', 'stern', `You are squishing me.`],
      ['blanche', 'calm', `Oh! And who's this? Name?`],
      ['hero', 'stern', () => `Uh... ${S.name}. Mr. Grenkov's new apprentice.`],
      ['blanche', 'smile', () => `${S.name}! Lovely, lovely. Anyway!`],
      ['blanche', 'happy', `Has she told you that her big sister and I are best friends? Since school! I practically lived at their house.`],
      ['blanche', 'smile', `I changed this one's diapers, you know. She used to scream the whole house down whenever anyone tried to put her in a bonnet, and once she—`],
      ['isabella', 'angry', `Blanche. We're here for supplies.`],
      ['blanche', 'stern', `...Supplies. Right. Business. Of course.`],
      ['isabella', 'calm', `We have a mission tonight. An abandoned house: eidolons, by the sound of it. It's a simple one. Bandages and holy water should be enough.`],
    ],
    store: () => [
      ['blanche', 'smile', () => `Then let me show you how things work around here, ${S.name}.`],
      ['blanche', 'calm', `Out front, I'm a doctor. Back here, I keep whatever an exorcist might need: bandages, holy water, the good painkillers. Supplies you pay for, like anywhere else.`],
      ['blanche', 'smile', `The healing, though, is on the house. Before a mission and after one, you come in here and I'll put you right. Full health, no charge.`],
      ['hero', 'shock', `Free? Seriously?`],
      ['blanche', 'happy', `Exorcists who don't come back are terrible for repeat business.`],
      ['tip', '', `Blanche's: buy supplies, and get patched up for free before and after missions.`],
    ],
    bye: () => [
      ['blanche', 'stern', `All set? Good. Be careful tonight, both of you.`],
      ['blanche', 'smile', () => `And ${S.name}, you're welcome here any time. Day or night. Bring her back in one piece, please.`],
      ['hero', 'grin', `I'll do my best.`],
      ['blanche', 'happy', `Isabella, darling, next time you see your sister, give her a kiss from me. A big one. And tell her she owes me a call.`],
      ['isabella', 'stern', `...I'll tell her.`],
      ['blanche', 'stern', `A KISS, Isabella.`],
      ['isabella', 'squint', `Goodbye, Blanche.`],
    ],
    // chapter 2, night: the bus across the city, the house, the rules of a mission
    nightBus: () => [
      ['narr', '', `Night. The last bus west is almost empty. Rain hammers the windows, and the city slides past in smears of gold.`],
      ['narr', '', `Isabella sits by the window with her sabre across her knees, watching the river go by.`],
      ['hero', 'stern', `Can I ask you something?`],
      ['isabella', 'calm', `You're going to anyway.`],
      ['hero', 'stern', `Grenkov said your family's one of the most important in the exorcist world. What makes a family important? A crest? A castle?`],
      ['isabella', 'squint', `...No castle.`],
      ['isabella', 'calm', `The De Torquemada have been exorcists since the medieval age. Parent to child, for longer than anyone has kept records.`],
      ['isabella', 'calm', `Most exorcist families last two or three generations. Then someone dies young, or someone decides they'd rather have a normal life. Ours never stopped.`],
      ['hero', 'stern', `That's a lot of history to carry around.`],
      ['isabella', 'stern', `It comes with heavier things than history. My family keeps two exorcist weapons.`],
      ['hero', 'shock', `Exorcist weapons? Like your sabre?`],
      ['isabella', 'calm', `My sabre is one of them.`],
      ['hero', 'stern', `Isn't it just consecrated? Like the knife you lent me?`],
      ['isabella', 'calm', `Your knife is blessed steel. An exorcist weapon is... more than that. You'll understand when you see one properly at work.`],
      ['hero', 'stern', `And the other one?`],
      ['isabella', 'calm', `With my sister. She's the head of the house now.`],
      ['hero', 'shock', `Your SISTER runs the family? Blanche's best friend?`],
      ['isabella', 'squint', `The same. Don't tell Blanche I said so, but she's... formidable.`],
      ['hero', 'grin', `More formidable than you?`],
      ['isabella', 'calm', `...Much more.`],
      ['narr', '', `The bus rattles over the bridge. On the far bank the lights thin out, and the streets turn narrow, quiet and old.`],
    ],
    houseOut: () => [
      ['narr', '', `A dead-end street at the edge of the city. Most of the houses are dark. One of them is darker.`],
      ['narr', '', `Police tape sags across the fence, heavy with rain. Behind it: two storeys, boarded windows, and a porch light that is somehow still on.`],
      ['hero', 'stern', `Someone left the porch light on.`],
      ['isabella', 'calm', `Nobody has lived here for ninety years. There hasn't been power in that house since before the war.`],
      ['hero', 'shock', `...Great. Love that.`],
      ['hero', 'stern', `And the police tape? Ninety years seems a bit late for a crime scene.`],
      ['isabella', 'calm', `That's new. Teenagers keep breaking in, on dares. A night in the haunted house: an adventure.`],
      ['isabella', 'stern', `The police put the tape up a few weeks ago, to keep them out. It hasn't worked. That's partly why we're here, before one of them finds out what's really inside.`],
      ['isabella', 'stern', `Listen. Before we go in, this is how missions work.`],
      ['isabella', 'stern', `They take time. Hours, sometimes all night. And once we're in, we don't leave until the job is done. Not to rest, not to restock, not because it's late.`],
      ['isabella', 'calm', `A half-cleared house is worse than one nobody touched. Whatever is left gets angry, and it gets smarter.`],
      ['hero', 'stern', `So no running back to Blanche halfway through.`],
      ['isabella', 'calm', `No. That's why we went this morning.`],
      ['isabella', 'stern', `And we don't just walk in swinging. First, we investigate. How many are there, what kind, and why they're here. Eidolons don't gather for no reason. Something holds them.`],
      ['hero', 'grin', `Investigate. Like detectives.`],
      ['isabella', 'squint', `Like detectives with swords.`],
      ['narr', '', `She steps over the tape. After a moment, so do you.`],
    ],
    houseIn: () => [
      ['narr', '', `The door gives with a long groan. Inside, the air is cold and perfectly still. It smells of damp paper and old wood. Somewhere upstairs, a floorboard creaks, and stops.`],
      ['isabella', 'calm', `Normally, this is where partners split up. One takes upstairs, one takes downstairs. Divide and conquer.`],
      ['hero', 'stern', `Okay. Which one do I...`],
      ['isabella', 'stern', `Not tonight. I don't want to see you dead. We stay together.`],
      ['hero', 'grin', `That's almost sweet.`],
      ['isabella', 'stern', `It is practical. I cannot cover two floors at once, and you cannot cover one.`],
      ['tip', '', `Investigate to search the house: you'll turn up clues, supplies, and eidolons. There's no leaving and no resting until the job is done, so keep an eye on your bandages.`],
    ],
    photo: () => [
      ['narr', '', `Face down under the armchair, curled with damp: a photograph.`, () => setArt('photo', 900)],
      ['narr', '', `A man and a woman, a little boy in a sailor collar, a girl with a ribbon in her hair. All four of them laughing under a tree.`],
      ['isabella', 'calm', `The family who lived here.`],
      ['hero', 'stern', `They look happy.`],
      ['isabella', 'stern', `People usually do, in photographs.`],
    ],
    spawn: () => [
      ['isabella', 'stern', `...Something isn't adding up.`],
      ['hero', 'stern', `What do you mean?`],
      ['isabella', 'stern', () => `Count them. How many children have we put to rest tonight?`],
      ['hero', 'stern', () => `${(S.hh && S.hh.kids) || 'A lot'}. More than two, anyway.`],
      ['isabella', 'calm', `The photograph. Two children lived in this house. Two.`],
      ['isabella', 'stern', `So why is it full of children's eidolons?`],
      ['hero', 'shock', `The newspaper clippings...`],
      ['isabella', 'stern', `Eidolons don't come out of nowhere. These keep coming from somewhere, some place in this house they're tied to. We find it.`],
    ],
    // the source: out the back, into the yard
    yard: () => [
      ['narr', '', `The cold has a direction now. It pulls you through the kitchen, past a table still set for four, to the back door. It hangs off one hinge.`],
      ['isabella', 'stern', `Outside. Whatever holds them, it's out there.`],
      ['narr', '', `The backyard. Long grass flattened by the rain, a rusted swing set, a tree with no leaves. One window of the house glows behind you, though there's no one inside to light it.`, () => setArt('yard', 1200)],
      ['hero', 'stern', `...The swings are moving.`],
      ['isabella', 'calm', `The wind.`],
      ['hero', 'stern', `There's no wind.`],
      ['isabella', 'stern', `I know.`],
      ['narr', '', `Three small figures stand by the swings with their backs to you. Then, all together, they turn around.`],
    ],
    trapdoor: () => [
      ['hero', 'stern', `Isabella. Over here.`],
      ['narr', '', `By the fence, half swallowed by grass and moss, there's something that isn't grass or moss: an iron handle, set into the ground.`],
      ['hero', 'stern', `There's a handle. In the dirt. Is that... a trapdoor?`, () => setArt('trapdoor', 1200)],
      ['isabella', 'squint', `A cellar. And not one that's on any plan of this house, I'd bet.`],
      ['hero', 'stern', `Who builds a cellar in the middle of their backyard?`],
      ['isabella', 'stern', `Someone who didn't want anybody to know it was there.`],
      ['narr', '', `The cold coming up through the boards is worse than anything inside the house. Isabella crouches and brushes the moss off the handle.`],
      ['isabella', 'stern', `This is it. This is where they come from.`],
      ['hero', 'stern', `So we just... open it?`],
      ['isabella', 'stern', `We open it. Stay behind me, and keep that knife up.`],
      ['narr', '', `You pull together. The hinges scream. Under the door, stone steps lead down into the dark.`],
    ],
    cellar: () => [
      ['narr', '', `The steps lead down to a low room of stone and old timber. Shelves, crates, a barrel. Water drips somewhere you can't see.`, () => setArt('cellar', 1400)],
      ['hero', 'hurt', `Oh, god. That smell.`],
      ['hero', 'hurt', `What IS that?`],
      ['isabella', 'stern', `Breathe through your mouth. Short breaths.`],
      ['isabella', 'calm', `I can barely see anything past the light. A few stains on the floor. Puddles.`],
      ['narr', '', `Then, from the far end of the room: a gurgle. Wet and slow. And under it, a low, guttural sound, like something trying to breathe through mud.`],
      ['hero', 'shock', `...Tell me you heard that.`],
      ['isabella', 'stern', `I heard it. Slowly.`],
      ['narr', '', `You go further in, one step at a time. Beyond the light, the dark is total.`, () => setArt('cellar_dark', 1600)],
      ['narr', '', `The stains on the floor aren't water. They're blood: some of it old and black, some of it not old at all.`],
      ['narr', '', `Shapes are slumped against the walls. It takes you a moment to understand that they were people once.`],
      ['hero', 'hurt', `Isabella...`],
      ['isabella', 'stern', `I see them. Keep going.`],
      ['narr', '', `A workbench. Jars on a shelf. A shovel and a pitchfork against the wall, crusted dark to the handles.`],
      ['hero', 'stern', `Gardening tools?`],
      ['isabella', 'stern', `I don't think he used them for gardening.`],
      ['hero', 'shock', `And there. In the corner. That pile... is that more of them?`],
      ['isabella', 'shock', `...No.`],
      ['narr', '', `The pile breathes.`],
      ['isabella', 'stern', `That isn't a pile of corpses. That's a teran. A Bloated Mass.`],
      ['hero', 'shock', `A WHAT?`],
      ['isabella', 'stern', `It's born from corpses, several of them, grown together into one. Leave enough of the dead in one place long enough, and something like that crawls out of them.`],
      ['narr', '', `The mass heaves itself upright. Eyes open all over it, far too many, and a mouth splits wide across its middle.`, () => setArt('shed', 1000)],
      ['isabella', 'angry', `And it isn't alone. Weapon up!`],
      ['narr', '', `Two small, cold figures step out from behind it.`],
    ],
    // mid-fight against the Bloated Mass: who noticed first (her blow barely lands, or your knife bites deep)
    principles: (k) => [
      ...(k === 'isa' ? [['isabella', 'shock', `...It barely felt that.`], ['isabella', 'angry', `Of course. It's Metanoia. My principle is weak against it.`]]
        : [['isabella', 'shock', `That knife went in deeper than my sabre does. ...Of course. It's Metanoia.`]]),
      ['hero', 'shock', `Your WHAT is weak against its WHAT?`],
      ['isabella', 'angry', `Grenkov hasn't told you about principles? Unbelievable. That old man and I are going to have words.`],
      ['isabella', 'stern', `Short version, because it's trying to eat us. Every eidolon, teran and daemon has a principle. Six of them. Exorcists get one when they swear their oath.`],
      ['isabella', 'stern', `Each principle is strong against two others and weak against two. Mine is Kratos. This thing is Metanoia, and Metanoia beats Kratos. I hit it softer, and it hits me harder.`],
      ['isabella', 'calm', `But your knife was blessed in Apeiron. Apeiron beats Metanoia.`],
      ['hero', 'shock', `So I'm the one who has to hit it?`],
      ['isabella', 'stern', `You're the one who hits it. I'll keep the little ones off you, and I'll cover you when it rears up. Use your items. Don't you dare die.`],
      ['tip', '', `Principles: each is strong against two and weak against two. A strong hit does 150% damage, a weak one 60%, and the same goes for hits you take. The icon beside a name shows its principle; the full chart is in the Codex (Terms, Principles).`],
    ],
    massDown: () => [
      ['narr', '', `The Bloated Mass shudders, sags, and slumps apart into a heap that doesn't move again. The gurgling stops.`],
      ['narr', '', `You're both on the floor. Neither of you remembers sitting down. Your arms are shaking, your ears are ringing, and every breath tastes like that smell.`],
      ['hero', 'hurt', `...Is it dead?`],
      ['isabella', 'stern', `It's dead.`],
      ['narr', '', `She leans her head back against the stone wall and closes her eyes. Her sabre lies across her knees. Her hands are shaking too.`],
      ['isabella', 'stern', `That. That right there is why exorcists don't live very long.`],
      ['isabella', 'stern', `You walk in expecting a few eidolons, and something like that is waiting in the cellar. Stronger than anything you planned for, out of nowhere. Nobody warns you. Nobody can.`],
      ['hero', 'hurt', `Thanks. Very motivating.`],
      ['isabella', 'calm', `...But listen. Do you feel that?`],
      ['hero', 'stern', `Feel what?`],
      ['isabella', 'calm', `Nothing. The cold is gone. No whispering, no giggling, no footsteps upstairs.`],
      ['isabella', 'calm', `At least now the house seems free of any infernal activity.`],
      ['hero', 'stern', `Then can we please leave?`],
      ['isabella', 'smile', `We can leave.`],
      ['narr', '', `Getting back up the steps takes a lot longer than you'd like to admit.`],
    ],
    // out of the house, into the rain: what it costs, and who's waiting by the gate
    leaveHouse: () => [
      ['narr', '', `Out on the street, the rain hasn't let up. Isabella leans on you more than she will ever admit, and you lean on her about the same.`],
      ['hero', 'hurt', `So. Is it always like that?`],
      ['isabella', 'stern', `Not always. But often enough. You never know what's waiting until you're already inside. Some exorcists go their whole lives without meeting something like that. Some meet one on their first real mission.`],
      ['hero', 'stern', `Lucky me.`],
      ['isabella', 'calm', `That's the job. You get hurt. Sometimes you don't come back out. Anyone who tells you otherwise is selling something.`],
      ['isabella', 'calm', `...You did well tonight. You didn't run. And when it counted, you kept hitting it.`],
      ['hero', 'grin', `Was that a compliment?`],
      ['isabella', 'squint', `Don't get used to it.`],
      ['isabella', 'smile', `We did a good job. Together.`],
      ['hero', 'smile', `We did.`],
      ['isabella', 'calm', `I'll call Blanche. She'll patch us both up tonight. She'll also shout at us, so be ready for that.`],
      ['hero', 'grin', `Worth it.`],
    ],
    oldMan: () => [
      ['narr', '', `You're almost at the corner when a voice calls out behind you, thin and careful.`],
      ['oldman', 'smile', `Excuse me... young people? I'm sorry. I didn't mean to startle you.`],
      ['narr', '', `An old man stands by the gate under a black umbrella, a worn coat buttoned up to his beard.`],
      ['oldman', 'smile', `I come by most nights. I saw your lights moving in the windows, and I thought, more of those children with their dares. But you don't look like you've been on an adventure. You look like you've been through a war.`],
      ['hero', 'stern', `Something like that. You... know this house?`],
      ['oldman', 'smile', `I used to live in it. A long, long time ago.`],
      ['oldman', 'smile', `Then, when I was old, and had saved enough, I bought it.`],
      ['isabella', 'squint', `You own it? Nobody's lived here for ninety years.`],
      ['oldman', 'pray', `No. Nobody lives here. I didn't buy it to live in. I bought it so nobody would tear it down. So that someone would remember the family who lived here.`],
      ['narr', '', `The photograph from under the armchair is still in your jacket, a little damp. You take it out.`],
      ['hero', 'stern', `Then... I think this belongs to you.`],
      ['narr', '', `He takes it in both hands, and holds it close to his face under the streetlight. For a long moment he says nothing at all.`, () => setArt('photo', 900)],
      ['oldman', 'cry', `Oh... Oh, look at us.`, () => setArt(null, 900)],
      ['oldman', 'cry', `That's me, in the sailor collar. And that's my little sister, with her ribbon. And my mother. She was so beautiful.`],
      ['hero', 'stern', `And the man?`],
      ['oldman', 'smile', `...My father.`],
      ['oldman', 'pray', `He was a very cruel man. Crueller than anyone knew, for a very long time.`],
      ['oldman', 'pray', `One night, he killed my mother and my sister. I ran. I was a little boy, and I ran, and I didn't stop running until I was grown.`],
      ['narr', '', `Isabella looks at the house for a long time, and then at the ground.`],
      ['oldman', 'pray', `Decades later, I came back and bought it. So something of them would stay. So they wouldn't just be... gone.`],
      ['isabella', 'calm', `Sir. I'm so sorry. For all of it.`],
      ['isabella', 'calm', `But you should know: whatever was in that house, it's gone now. It's quiet. For the first time in ninety years, it's finally free of any haunting.`],
      ['narr', '', `The old man presses the photograph to his chest and closes his eyes.`],
      ['oldman', 'cry', `Thank you. Thank you both, so much. You don't know what that means. You can't know.`],
      ['oldman', 'smile', `Now go home, the two of you. You look like you need it.`],
      ['narr', '', `You leave him there by the gate, under the streetlight, holding his family.`],
      ['narr', '', `You and Isabella keep walking.`],
    ],
    // Chapter 3: cereal, a message, a call
    cereal: () => [
      ['narr', '', `A week later. Rain against the window, a bowl of cereal in your lap, and your phone in your other hand.`],
      ['narr', '', `You're scrolling through the cheapest clothes on the internet. Hollin Road ate your good hoodie, and what the cellar didn't tear, it bled on.`],
      ['hero', 'stern', `Twelve dollars for a plain T-shirt. Who ARE these people.`],
      ['narr', '', `A message slides down over the shop. Isabella.`, () => buzz('blip')],
      ['isatext', 'calm', `Family business. My sister needs me at home for a while, so I won't be around for missions.`],
      ['isatext', 'stern', `Don't do anything stupid.`],
      ['isatext', 'calm', `...Rest up.`],
      ['hero', 'grin', `"Rest up." From her, that's practically a hug.`],
    ],
    blancheCall: () => [
      ['narr', '', `The phone rings in your hand, and you nearly lose the cereal. Blanche.`, () => ring()],
      ['hero', 'stern', `Hello?`],
      ['blaphone', 'happy', () => `${S.name}! Good morning, sweetheart! How are you feeling? How's the shoulder? Are you sleeping? You're not sleeping on that couch again, are you?`],
      ['hero', 'shock', `How do you know about the couch?`],
      ['blaphone', 'smile', `Isabella. She worries about you, you know. She'd never say it, so I'm saying it for her.`],
      ['blaphone', 'calm', `I mean it, though. That house took a lot out of the two of you. If anything still hurts, anything at all, you come straight to me.`],
      ['narr', '', `Her voice is so warm you can hear the smile in it. Somewhere around "sweetheart", you stopped chewing, and your face has gone hot.`],
      ['hero', 'smile', `I'm... fine. Really. Thanks, Blanche.`],
      ['blaphone', 'happy', `Good! And remember: my door is always open. A quick patch-up, supplies for your missions, a cup of tea. Whatever you need.`],
      ['blaphone', 'calm', `Oh! Speaking of missions. Mr. Grenkov asked me to pass something on, since he still refuses to own a phone.`],
      ['hero', 'stern', `Of course he does.`],
      ['blaphone', 'smile', `He'd like to offer you a few missions. Proper ones, all yours. Go and see him at Lantern Row when you're ready.`],
      ['blaphone', 'stern', `And eat something better than cereal before you go. I can HEAR the cereal.`],
      ['hero', 'shock', `...How?`],
      ['blaphone', 'happy', `Bye, sweetheart!`],
    ],
    // 9 Lantern Row: how missions work
    jobs: () => [
      ['narr', '', `9 Lantern Row. Old books, older tea. Grenkov sits by the cold fireplace as if he never left the chair.`],
      ['grenkov', 'grin', `Apprentice. Blanche found you, then.`],
      ['hero', 'stern', `She called. Apparently you still don't own a phone.`],
      ['grenkov', 'calm', `I own a door. People knock on it. It has worked for a very long time.`],
      ['grenkov', 'stern', `Isabella is with her family, so for a while it's just you. Good. Time you learned to work on your own.`],
      ['grenkov', 'calm', `Here's how it goes. Every so often, I'll have jobs for you. Missions. Eidolons in a stairwell, something nasty in a basement, that sort of thing.`],
      ['grenkov', 'calm', `I choose them for you, so nothing you can't handle if you keep your head. They're how you get stronger, and how you pay for your bandages.`],
      ['hero', 'grin', `Paid missions? Now we're talking.`],
      ['grenkov', 'squint', `Don't get excited. The pay is small, and the eidolons don't care that you're new.`],
      ['grenkov', 'stern', `And since I don't have a phone, there is exactly one way to find out what I've got for you: come here and ask. New jobs turn up from time to time.`],
      ['hero', 'stern', `You could just... get a phone.`],
      ['grenkov', 'stern', `No.`],
      ['grenkov', 'calm', `We'll start easy. Eidolons, mostly. A weak teran or two, later on. The money isn't the point.`],
      ['grenkov', 'stern', `Remember what I told you about oaths. An angel only asks for one from someone it already sees as an exorcist. So you're going to be one, job after job, until they notice.`],
      ['grenkov', 'grin', `Between jobs, go and see Blanche. She'll patch you up. She likes you, for some reason.`],
      ['grenkov', 'calm', `Now. Let's see what I have.`],
      ['tip', '', `Missions: Mr. Grenkov hands them out at 9 Lantern Row, one at a time. Finish one and the cash reward is yours straight away. Drop by for new ones.`],
    ],
    jobsFirst: () => [['grenkov', 'calm', `Start with the first one. The easy ones first, then the less easy ones.`]],
    jobsOrder: () => [['grenkov', 'squint', `Not that one. Not yet. Do them in order, apprentice. I put them in order for a reason.`]],
    jobsOne: () => [['grenkov', 'stern', `One at a time. Finish the one you have first.`]],
    // the third mission: not alone
    partner: () => [
      ['grenkov', 'stern', `That one. Hm.`],
      ['grenkov', 'calm', `That's a teran, apprentice. A weak one, but a teran. You've seen what those can do.`],
      ['hero', 'stern', `The Bloated Mass. Yeah. I remember.`],
      ['grenkov', 'calm', `So you won't go alone. It might be a good idea to take another exorcist with you. You'll learn more watching someone who knows what they're doing than you will learning it the hard way.`],
      ['grenkov', 'grin', `And as it happens, there's one here right now.`],
    ],
    // Kaz: the new teapot, Sayu's brother, and a partner for the third mission
    kazCall: () => [
      ['grenkov', 'shock', `KAZ!`],
      ['narr', '', `Footsteps on the stairs, unhurried. Somewhere in the back of the house, a cup rattles on a saucer.`],
    ],
    kaz: () => [
      ['kaz', 'calm', `You called, Mr. Grenkov? I brought the new teapot. The old one finally cracked. This one has flowers on it... it was the only one they had. Sorry.`],
      ['grenkov', 'squint', `Flowers. Hmph. ...It will do.`],
      ['kaz', 'calm', `Careful. It's still hot.`],
      ['kaz', 'smile', `Oh. Hello. Sorry, I didn't see you there. I'm Kaz.`],
      ['hero', 'stern', () => `${S.name}. Mr. Grenkov's... new apprentice.`],
      ['kaz', 'calm', `So you're the new apprentice. I heard about Hollin Road. That sounded rough. I'm glad you both came back.`],
      ['kaz', 'calm', `I'm an exorcist too. Apeiron, if you're keeping track of principles. Mr. Grenkov has been teaching me for a few years now.`],
      ['grenkov', 'squint', `And still he does not warm the pot first. Years, apprentice. Years.`],
      ['hero', 'grin', `Wait. Kaz. Sayu told me to say hi to you. If you were here.`],
      ['kaz', 'smile', `Mm. That sounds like her. Sayu's my sister.`],
      ['hero', 'shock', `Your SISTER?`],
      ['kaz', 'calm', `My younger sister. Though she's been an exorcist longer than I have. She swore her oath first. She likes to bring that up.`],
      ['hero', 'stern', `That... honestly explains a lot about her.`],
      ['kaz', 'smile', `She's a lot. She's also the best person I know. ...Don't tell her I said that.`],
      ['grenkov', 'calm', `Kaz. The apprentice is taking the teran job. I'd like you to go with him.`],
      ['kaz', 'smile', () => `Sure. I'd be glad to. We'll take it one step at a time, ${S.name}. Partners?`],
      ['hero', 'grin', `Partners.`],
    ],
    // on the bus: Kaz's oath skill, and why he'd rather use items
    kazBus: () => [
      ['narr', '', `The bus heads downtown through the rain. Kaz sits with one ankle on his knee, completely at ease, as if teran jobs were a weekly thing. Maybe they are.`],
      ['hero', 'stern', `So. Apeiron. What's your oath skill? Isabella throws her sabre and it comes back.`],
      ['kaz', 'calm', `Mine's not very elegant. I put everything I have into one blast of dark energy. All of it. Every last drop of SP.`],
      ['kaz', 'calm', `It's strong. Nothing I've hit with it properly has got back up.`],
      ['hero', 'grin', `That sounds amazing.`],
      ['kaz', 'calm', `For a few seconds, yes. Then I'm empty. No skills, barely enough left in me to swing. If whatever I hit is still standing... that's a long afternoon.`],
      ['kaz', 'calm', `So I hardly ever use it. Only when I'm sure it ends things.`],
      ['hero', 'stern', `Then how do you fight the rest of the time?`],
      ['kaz', 'smile', `I got good at the quiet things. Items. Equipment. A bandage at the right moment does more than any oath skill, most days. Holy water too.`],
      ['kaz', 'calm', `Which is why we're not going straight to the job. Before a teran, it's worth having the right gear. I'd like you to meet my arms dealer. She's downtown.`],
      ['hero', 'shock', `You have an ARMS DEALER?`],
      ['kaz', 'smile', `Mm. Most of us do. You'll like her. ...Eventually.`],
      ['tip', '', `Kaz's oath skill, Void Burst, spends all of his SP on one blast that hits every enemy. Then he's spent for the rest of the fight: items and blocking only. Items work better in his hands, and he heals whoever needs it more.`],
    ],
    // a few stops later: her store is right by the bus stop
    kazStop: () => [
      ['narr', '', `Stop after stop, the city outside gets taller and greyer. Office blocks, shuttered arcades, wet neon. Kaz stretches and presses the bell.`],
      ['kaz', 'calm', `This is us. The store's right by the stop, so we won't get too wet.`],
      ['hero', 'stern', `An arms dealer. Next to a bus stop.`],
      ['kaz', 'smile', `It's easier to hide where everyone's already looking. You'll see.`],
    ],
    // in the dark: getting off, the door, the stairs, and the keyboard
    purrIn: () => [
      ['hiss', 'Pssssshhh.'],
      ['step', 'Splash. Splash. Splash.'],
      ['chime', 'Ding-a-ling.'],
      ['step', 'Down a flight of narrow stairs.'],
      ['keys', 'Click-clack. Clack. Click-click-clack.'],
    ],
    purrsec: () => [
      ['narr', '', `A basement behind a phone-repair shop. Shelves of boxes, humming servers, a desk lamp, and a little pixel alien in purple neon. Behind three laptops, a girl in a beanie doesn't look up.`],
      ['kaz', 'smile', `Afternoon. I brought someone.`],
      ['purrsec', 'bored', `Hirano. You're dripping on my floor.`],
      ['kaz', 'calm', `Sorry. It's raining.`],
      ['purrsec', 'glare', `Who's this? You know I don't do walk-ins.`],
      ['kaz', 'calm', () => `${S.name}. Mr. Grenkov's new apprentice. He's with me. We've got a teran job, and he's going in with a borrowed knife.`],
      ['hero', 'stern', `...This is your arms dealer? I was expecting, I don't know. A guy with a scar. A warehouse by the docks.`],
      ['hero', 'stern', `Not a computer geek.`],
      ['purrsec', 'yell', `EXCUSE me?`],
      ['kaz', 'calm', `Don't let the laptops fool you. She's very good. Whatever you need, she finds it on the dark web. Usually before you've finished asking.`],
      ['purrsec', 'grin', `Nobody is quicker than me. And nobody does it with more anonymity. In, out, no trace. I'm a rumour with a delivery address.`],
      ['kaz', 'calm', `It's true. I've been coming here for two years. I still don't know her name.`],
      ['purrsec', 'smile', `And you never will.`],
      ['purrsec', 'calm', `Purrsec. That's all anybody gets.`, () => { S.metPurr = 1; }],
      ['hero', 'stern', `Purrsec. Like... a cat?`],
      ['purrsec', 'glare', `Like none of your business.`],
      ['kaz', 'calm', `She's also the quickest way to get principle-imbued weapons. Consecrated steel, with a principle worked into it. Through the usual channels, you can wait months.`],
      ['purrsec', 'bored', `Three days, usually. Two if you don't haggle.`],
      ['hero', 'stern', `Wait. Is any of this... legal?`],
      ['purrsec', 'bored', `Define "legal".`],
      ['kaz', 'calm', `Not really, no. Consecrated weapons are supposed to go through the orders. Forms in triplicate. A stamp from three different offices. An inspection, a second inspection, and then a waiting list. Most of us never get near one.`],
      ['purrsec', 'bored', `Eighteen months, last time I checked. And they lose the forms. On purpose, I think.`],
      ['purrsec', 'grin', `Which is where I come in. Black-market auctions on the deep web. Sellers with no names, buyers with no questions, and me in the middle.`],
      ['purrsec', 'calm', `It comes in through the docks, in crates marked "kitchen parts". Paid in crypto, through six wallets that don't exist. By the time anyone goes looking, there's nothing left to find.`],
      ['hero', 'shock', `So you're a smuggler. An actual arms smuggler.`],
      ['purrsec', 'glare', `I'm a supplier. Smugglers get caught.`],
      ['kaz', 'smile', `She's never been caught.`],
      ['purrsec', 'bored', `And keep your voice down. The guy upstairs thinks I fix laptops down here.`],
      ['hero', 'stern', `So are you an exorcist too?`],
      ['purrsec', 'laugh', `Me? Pfft. No. Absolutely not.`],
      ['purrsec', 'smile', `I've seen what you people come back looking like. I love my life way too much to be one of you.`],
      ['purrsec', 'bored', `Fine. Browse. Don't touch anything you're not buying.`],
    ],
    // in the store: Kaz's gift first
    purrGift: () => [
      ['kaz', 'smile', `Oh, before we start. Purr, could we get a pair of the combat gloves? Same as mine. I'll pay.`],
      ['purrsec', 'glare', `Don't call me Purr.`],
      ['purrsec', 'bored', `...Here. Size medium. He looks like a medium.`],
      ['kaz', 'calm', () => `For you. A teran isn't something you want to punch bare-handed.`],
      ['hero', 'smile', `Kaz... thanks. Really.`],
      ['kaz', 'smile', `Don't mention it.`],
    ],
    // after: the two of them, and out into the rain
    purrBye: () => [
      ['purrsec', 'think', `How's the bat treating you, Hirano?`],
      ['kaz', 'calm', `Still Genesis. Still growing nails. I pull them out, they grow back. I've stopped asking.`],
      ['purrsec', 'bored', `I told you not to water it.`],
      ['purrsec', 'bored', `Done? Good. You're both still dripping.`],
      ['kaz', 'smile', `Thanks, Purr. See you next month.`],
      ['purrsec', 'glare', `I said don't call me Purr.`],
      ['kaz', 'calm', `I know. Sorry.`],
      ['purrsec', 'sweat', `...And every time, you ignore it. That's the problem with you, Hirano. You're too nice to stay mad at.`],
      ['kaz', 'smile', `I'll take that.`],
      ['purrsec', 'think', `Hm. Hey. The teran.`],
      ['purrsec', 'bored', `Come back in one piece, okay? Dead customers don't pay.`],
      ['kaz', 'calm', `We'll be careful. Promise.`],
      ['purrsec', 'smile', `You too, new guy. Try not to die before your second purchase.`],
      ['hero', 'grin', `I'll do my best.`],
      ['narr', '', `The bell over the door rings behind you, and the clatter of her keyboard starts up again before it's even shut. Outside, the rain hasn't stopped.`],
    ],
    // ---- chapter 3: the Drowned Rat, and the daemon by the jukebox
    barBus: () => [
      ['narr', '', `The night bus is almost empty. Rain hammers the windows so hard the city outside is nothing but smeared neon.`],
      ['kaz', 'calm', `So. The job.`],
      ['kaz', 'calm', `There's a dive bar on the east side. The Drowned Rat. The regulars are the sort of people who start fights for fun. Normally, that's just a Friday.`],
      ['kaz', 'calm', `Lately it's been a lot worse. Three people in hospital this week. A man bit a bouncer. Somebody set the pool table on fire.`],
      ['hero', 'stern', `Sounds like a Friday with extra steps.`],
      ['kaz', 'smile', `That's what I said. But the owner swears they're possessed. Some of the regulars do too.`],
      ['hero', 'stern', `And are they?`],
      ['kaz', 'calm', `Maybe. Mr. Grenkov's note says a weak teran. Some of them feed on anger. A bar like that would be a buffet.`],
      ['kaz', 'calm', `We go in, have a look, and try not to start anything.`],
      ['hero', 'grin', `You do know who you're talking to.`],
      ['kaz', 'smile', `I've known you for about a day. I'm being optimistic.`],
      ['kaz', 'calm', `Oh, and this bus goes past Stillwater Lane before the bar. If you'd like to see Blanche first, now's the time. Once we walk in there, we're in.`],
    ],
    barIn: () => [
      ['narr', '', `The Drowned Rat. Smoke, neon, sticky floors, and a jukebox playing a song nobody picked. Every table is taken.`],
      ['narr', '', `Bikers along the bar. A man with a mohawk arguing with the dartboard. Two women in leather, laughing too loud. A busy night, by the look of it. Nothing more.`],
      ['kaz', 'calm', `...Huh.`],
      ['hero', 'stern', `I don't see anything. No cold, no aura. No smell.`],
      ['kaz', 'calm', `Me neither. Not one of them is possessed. I'd feel it.`],
      ['hero', 'stern', `So the owner made it up?`],
      ['kaz', 'calm', `Or we're early. Let's get a drink and wait. Soft drinks. We're working.`],
    ],
    barTurn: () => [
      ['narr', '', `The jukebox cuts out mid-song.`],
      ['narr', '', `Every head in the bar turns toward you. All at once, like one animal.`],
      ['narr', '', `Then the faces change. Teeth bared. Bottles coming up. Chairs scraping back. Somebody snaps a pool cue over his knee.`],
      ['hero', 'shock', `What did we DO?`],
      ['kaz', 'shock', `Nothing. And there's still nothing in them. No aura at all. They're just... furious.`],
      ['narr', '', `"Get them!" somebody screams. "Don't let them out!"`],
    ],
    barRules: () => [
      ['kaz', 'stern', `${S.name}, listen. Leave the weapon alone.`],
      ['hero', 'shock', `Are you serious? Look at them!`],
      ['kaz', 'calm', `They're people. Strange ones, right now, but people. A consecrated blade, an oath: they're made to tear something out of a body. With nothing inside, all they do is hurt the person. You could kill someone who's done nothing wrong.`],
      ['kaz', 'calm', `It isn't worth it. Fists and feet. Knock them down, don't break them. I'll do the same.`],
      ['tip', '', `Humans: fight bare-handed. Kick always works, and Weapon → Bare hands puts your weapon away for Punch. Weapon attacks and oath skills will be stopped.`],
    ],
    humane: (who, oath) => who !== 'hero' ? [
      ['kaz', 'calm', oath ? `No oath. Not on people. I'll use my feet.` : `...Right. Not the bat. I'd never forgive myself.`],
    ] : [
      ['kaz', 'stern', oath ? pick([`No oath on people. Not even a little.`, `Hey. Not that. It'd go straight through them.`]) : pick([`Hey. No. Not on people. Fists or feet, please.`, `${S.name}. Put that away. Kick him if you have to.`, `Not with that. You'll kill someone.`])],
    ],
    barWave: (k) => [
      [
        ['narr', '', `Three of them go down groaning. Three more shove their way through the crowd, eyes wild.`],
        ['kaz', 'calm', `You okay?`],
        ['hero', 'grin', `Never better. Is it me, or are they getting angrier?`],
        ['kaz', 'calm', `It's not you.`],
      ],
      [
        ['narr', '', `More of them. The last three come out of the back, and they're the biggest yet.`],
        ['hero', 'stern', `How many people fit in this bar?`],
        ['kaz', 'smile', `Last three, I think. Hang in there.`],
      ],
    ][k],
    barWhat: () => [
      ['narr', '', `Quiet. The whole bar is down: groaning, out cold, or curled up under the tables. Glass crunches under your shoes.`],
      ['hero', 'stern', `Okay. What the hell was that?`],
      ['kaz', 'calm', `I don't know.`],
      ['kaz', 'calm', `I checked every one of them while we fought. Nothing inside. Not a trace.`],
      ['hero', 'stern', `Then why did a whole bar want us dead? We walked in. We didn't even get our drinks.`],
      ['kaz', 'calm', `People don't all snap at the same moment. Not like that, and not for nothing.`],
      ['hero', 'stern', `Something in the beer?`],
      ['kaz', 'calm', `Then they'd have gone for each other too. They didn't. Only us.`],
      ['kaz', 'calm', `Something did this to them. I just can't see what.`],
      ['narr', '', `Across the room, the jukebox clicks. A new record drops.`],
      ['narr', '', `Somebody is clapping. Slowly.`],
    ],
    mvdSpeech: () => [
      ['narr', '', `By the jukebox, a woman leans on the glass as if she's been there all night. Leather jacket, a glass of something, not a scratch on her. She looks like someone watching a show she's seen before.`],
      ['daemon', 'calm', `Bravo. Really. Nine for nine, and nobody died. You two are so careful.`],
      ['hero', 'shock', `Who are you?`],
      ['daemon', 'calm', `Hm? Just a girl who likes a good bar fight.`],
      ['daemon', 'calm', `You want to know what got into them. Nothing did. That's the funny part. It's always simple with humans.`],
      ['daemon', 'calm', `Everybody's afraid of something. Find out what, and you can make them do anything you like. Hit their friends. Their family. Strangers. Each other.`],
      ['daemon', 'calm', `Well. That, and the power to make them see things. That helps too, of course.`],
      ['daemon', 'calm', `When you two walked in, they didn't see a couple of boys in wet hoodies. They saw two demons. Horns, claws, teeth. The thing under the bed, walking through the door.`],
      ['daemon', 'calm', `And themselves? Holy warriors. Look at them. Tattoos, broken noses, knuckle-dusters. And deep down, that's what every single one of them wanted to be. Someone brave. Someone good, saving the world from monsters.`],
      ['daemon', 'calm', `Odd, isn't it? Of all the things to want.`],
      ['daemon', 'calm', `They'd have torn you apart, gone home, and slept like heroes.`],
      ['daemon', 'calm', `I don't even get anything out of it. I'm not hungry. It's just that nothing makes my day like a good dose of mindless violence.`],
      ['kaz', 'stern', `...You're not human.`],
      ['daemon', 'calm', `Poor things. They really thought they were fighting demons.`],
      ['daemon', 'calm', `Little did they know the demon was right beside them all along. Buying the next round.`],
      ['narr', '', `She sets the glass down. The air around her bends, like heat over a road in summer.`],
      ['kaz', 'stern', `A daemon. That's why I couldn't feel anything. She's been hiding it.`],
      ['daemon', 'calm', `Call me Mindless Violence. Everyone does, eventually.`, () => { S.metMvd = 1; }],
    ],
    mvdTips: () => [
      ['kaz', 'stern', `She isn't human. The rules are off: use everything you have.`],
      ['kaz', 'calm', `One thing. I can't read her principle. Something is blocking the view. No advantages, for either of us.`],
      ['kaz', 'calm', `This is what my Void Burst is for. Say the word and I'll put everything into it, right now. It should take most of her down in one go. After that, though, I'm done for the night.`],
      ['tip', '', `Kaz's Void Burst (his Oath Skills) will take three quarters of her HP at once. Use it now, or save it: your call.`],
    ],
    mvdHurt: (used) => [
      ['daemon', 'angry', used ? `...Ow. OW.` : `...Ow.`],
      ['daemon', 'angry', `Okay. That's enough. Do you know how long it took me to find a bar this good?`],
      ['hero', 'grin', `Should've picked a nicer one.`],
      ['kaz', 'calm', `It's over. Let these people go, and leave.`],
      ['daemon', 'angry', `Leave? Oh, sweetheart. No.`],
      ['daemon', 'angry', `I didn't want to do this here. It's so ugly.`],
    ],
    mvdTrue: (used) => [
      ['narr', '', `The neon tubes pop, one by one, and go dark. Something cold and heavy spills across the floor, thick as smoke.`],
      ['narr', '', `When your eyes adjust, she isn't standing by the jukebox anymore. Something else is.`],
      ['daemon', 'grin', `Ugh. Look at me. I hate this form. Do you know how hard it is to find a jacket for four arms?`],
      ['daemon', 'grin', `Still. It does make things go so much faster. Let's be quick about it.`],
      ['hero', 'shock', `Kaz. Kaz, what is that?`],
      ['kaz', 'shock', `Her real body. And that miasma... I can barely breathe in it.`],
      ['kaz', 'shock', used ? `I spent everything on the Void Burst. I've got nothing left. I can't even hit her properly.` : `My oath won't come. It's choking on that stuff. I should have used it when I had the chance. I can't really fight her like this.`],
      ['kaz', 'stern', `${S.name}, it's on you. I'll keep you standing as long as I can. Be careful. Please.`],
      ['tip', '', `She's very strong. Kaz can only block and use items. When she winds up, Block.`],
    ],
    barFallen: () => [
      ['kaz', 'shock', `${S.name}! Hey. Stay with me. Up you get.`],
    ],
    // ---- the oath: in the Drowned Rat, when it's all going wrong
    oathDire: () => [
      ['daemon', 'grin', `Look at you two. Is this really it? I was promised exorcists.`],
      ['kaz', 'shock', `${S.name}... go. Get out of here. I'll keep her busy as long as I can.`],
      ['hero', 'stern', `With what? You can barely stand.`],
      ['kaz', 'shock', `You don't have an oath. You can't really hurt her. Please. Just go.`],
      ['hero', 'stern', `No.`],
      ['narr', '', `You step in front of him. Your hands are shaking. You put them up anyway.`],
      ['hero', 'stern', `I haven't had anybody in a long time, Kaz. I'm not leaving the first friend I've made in years on the floor of a bar.`],
      ['daemon', 'grin', `Oh, that's adorable. Brave little human. They always are, right before.`],
      ['narr', '', `She lunges. And the world stops.`],
    ],
    // each angel: where you are, what they say (in the old tongue), the vow. named: their name goes up once they give it
    angel: (pr) => {
      const named = () => { view.angelNamed = 1; };
      return ({
        kratos: [
          ['narr', '', `No bar. No rain. A red sky like the inside of a forge, and in it, standing on a sphere of light, a warrior with wings: sword raised, a shield on his arm. He burns so bright you can barely look at him.`],
          ['angel', '', `Lo, thou that standest unarmed before the devourer, and turnest not thy back. Fear not; for I have beheld thee, and thy going forth.`],
          ['hero', 'shock', `...What?`],
          ['angel', '', `I am Menadel, of the host of Kratos, whose portion is the sword and the strength of the arm.`, named],
          ['angel', '', `Ten thousand times ten thousand have I seen go down unto the battle, and few there be that stand when to stand is folly. Yet thou stoodest.`],
          ['angel', '', `Thine arms were made strong by burdens which none would bear for thee. Wherefore then should that strength be thine alone?`],
          ['angel', '', `Swear unto me, and gird thy loins; and thy strength shall be as my strength, and the hosts of Kratos shall go up before thee.`],
          ['hero', 'stern', `I didn't get half of that. But yes. Whatever you're offering: yes.`],
        ],
        harmonia: [
          ['narr', '', `No bar. No rain. A golden stillness, and a field of slow stars, each exactly where it ought to be. On a rock in the middle of it, a winged knight leans on a sword driven into the stone, eyes closed, shining so brightly the light seems to hum.`],
          ['angel', '', `Peace be unto thee. Be still; for here neither tooth nor claw nor the hour itself shall prevail against thee.`],
          ['hero', 'shock', `Who are you?`],
          ['angel', '', `I am Rehael, of Harmonia, keeper of the measure and of the balance; and my name is as the wall that is not moved.`, named],
          ['angel', '', `Thou didst set thyself betwixt thy brother and the darkness, and wast not moved. Verily I say unto thee, this is the whole of a wall: that it be not moved.`],
          ['angel', '', `Wilt thou bind thyself unto me by an oath, that thou stand not alone in the breach?`],
          ['hero', 'stern', `Yes. I will.`],
        ],
        genesis: [
          ['narr', '', `No bar. No rain. Warm earth, a forest so green it hurts the eyes, and above it a winged man with a sword in one hand and a cup in the other, blazing with green-gold light.`],
          ['angel', '', `Arise, thou that art smitten, and drink not of fear; for behold, the cup is set before thee.`],
          ['hero', 'shock', `Sorry, what cup?`],
          ['angel', '', `I am Ieiazel, of Genesis, by whom the bruised reed is not broken, and the hewn tree putteth forth her branches again.`, named],
          ['angel', '', `Many seasons hast thou been wounded, and there was none to bind thee up; yet thou wast healed of thyself, and didst return unto thy labour.`],
          ['angel', '', `Swear unto me, and thou shalt bind up not thine own wounds only, but the wounds of them that go with thee.`],
          ['hero', 'stern', `Okay. Yes. I swear.`],
        ],
        gnosis: [
          ['narr', '', `No bar. No rain. A violet dark full of eyes that open and close like slow stars. A winged figure stands among them with a sword of fire and a tall staff, a crown of thorns blazing behind his head, too bright to look at.`],
          ['angel', '', `Thou hast seen me. Few there be that see, though their eyes be many.`],
          ['hero', 'shock', `Where am I?`],
          ['angel', '', `In the midst of a moment, and it is narrow. I am Haamiah, of Gnosis, unto whom the hidden thing is uncovered, and the false face is as glass.`, named],
          ['angel', '', `She hath darkened the counsel of the many, and made them to see devils where none were. Yet didst not thou mark somewhat amiss? For thou markest always.`],
          ['angel', '', `Covenant thou with me, and there shall be nothing covered that shall not be revealed unto thee.`],
          ['hero', 'stern', `...I think that's a yes from me.`],
        ],
        apeiron: [
          ['narr', '', `No bar. No rain. No floor. Blue in every direction, forever. A hooded woman with wings rests her cheek on her hand, a great lion lying at her feet beside a broken wheel, and the light pouring off her is blinding.`],
          ['angel', '', `Look not downward, for there is no downward here. Thou art in the midst of the deep, betwixt the one place and the other.`],
          ['hero', 'shock', `Who are you?`],
          ['angel', '', `I am Hahahel, of Apeiron, the boundless, whose dwelling is the way between; and the far country is unto me as the near.`, named],
          ['angel', '', `Thou runnest ever, and art ever late, and the distance is thine adversary. It pleaseth me well.`],
          ['angel', '', `Swear unto me, and the uttermost parts of the earth shall be unto thee as a single step.`],
          ['hero', 'stern', `Yes. Absolutely, yes.`],
        ],
        metanoia: [
          ['narr', '', `No bar. No rain. An ember-coloured sky and a storm of orange butterflies. When they settle, a winged woman hangs in the air where they were, a sword in each hand, her robes turning around her like smoke, too bright to see clearly.`],
          ['angel', '', `Be not afraid. All flesh is as grass, and all things are turned; and so art thou.`],
          ['hero', 'shock', `What's happening to me?`],
          ['angel', '', `I am Aniel, of Metanoia, by whom the one thing is made another, and mourning is turned unto dancing.`, named],
          ['angel', '', `Thou wast bereft of thy kin, and of thy schooling, and of thy rest; and as oft as thou wast changed, so oft didst thou become one that endureth.`],
          ['angel', '', `Swear unto me, and it shall be thou that doest the changing.`],
          ['hero', 'stern', `I swear. Whatever you need.`],
        ],
      })[pr];
    },
    angelVow: (pr) => [
      ['angel', '', `Speak then, and let thy words be sure.`],
      ['hero', 'stern', ({
        kratos: `I'll stand when standing's stupid. I'll fight for whoever's behind me. I swear it.`,
        harmonia: `I'll be the wall. Whatever's coming, it goes through me first. I swear it.`,
        genesis: `Whatever gets broken, I'll help it grow back. I swear it.`,
        gnosis: `Whatever's hiding, I'll find it. Whatever lies, I'll see through it. I swear it.`,
        apeiron: `However far it is, I'll get there in time. I swear it.`,
        metanoia: `Whatever happens to me, I'll turn it into something that helps. I swear it.`,
      })[pr]],
      ['angel', '', ({
        kratos: `It is sworn. Arise, gird thee, and fight.`,
        harmonia: `It is sworn. Return thou, and hold fast the breach.`,
        genesis: `It is sworn. Go thy way; for thy brother hath need of thee.`,
        gnosis: `It is sworn. Open thine eyes.`,
        apeiron: `It is sworn. Go forth, and outrun thyself.`,
        metanoia: `It is sworn. Go, and be thou the turning.`,
      })[pr]],
    ],
    oathAfter: (pr, dpr) => [
      ['narr', '', `The bar comes back all at once: the noise, the stink of spilled beer, her claws an inch from your face. They stop there.`],
      ['narr', '', `Light pours off you, the colour of ${D.PRINCIPLES[pr].name}. The miasma shrinks back from it like smoke from an open door.`],
      ['daemon', 'fury', `An OATH? Now? HERE? Who in their right mind swears to a kid in a dive bar?!`],
      ['kaz', 'shock', `${S.name}... that's an oath. A real one.`],
      ['kaz', 'calm', `And I can see her now. Whatever she was hiding behind, it's gone. She's ${D.PRINCIPLES[dpr].name}. Your ${D.PRINCIPLES[pr].name} beats it.`],
      ['daemon', 'fury', `Shut up. SHUT UP. I'll take it off you with your skin.`],
      ['tip', '', `Your Oath Skills are open: ${D.OATH_SKILLS[pr].map((k) => k.name).join(' and ')}. Her ${D.PRINCIPLES[dpr].name} is weak against your ${D.PRINCIPLES[pr].name}.`],
    ],
    mvdFallen: () => [
      ['daemon', 'grin', `Aw. Done already? Get up. I was just starting to have fun.`],
    ],
    mvdEnd: () => [
      ['narr', '', `She staggers. All four arms go slack. The miasma around her thins, then tears like wet paper.`],
      ['daemon', 'fury', `No. No, no, no. Not to a pair of BOYS. Not in a place like THIS.`],
      ['daemon', 'fury', `You think this is over? They'll do it again tomorrow. And the day after. They don't need me. I just make it... prettier.`],
      ['narr', '', `Her voice comes apart into smoke, and the smoke sinks into the floorboards and is gone.`],
      ['narr', '', `Somewhere behind the bar, someone groans. A biker sits up, holding his head, and stares at the wreckage like he's never seen it before.`],
      ['kaz', 'calm', `...Not a teran, then.`],
      ['hero', 'stern', `Mr. Grenkov's note was off by a lot.`],
      ['kaz', 'calm', `He'll want to hear about this. All of it.`],
      ['kaz', 'smile', `And you swore an oath. In a bar. Mr. Grenkov is going to have a lot of questions.`],
      ['kaz', 'smile', `You did well. Really. Let's get out of here before somebody calls the police.`],
    ],
    houseFallen: () => [
      ['isabella', 'angry', `Get UP. We're not done, and I'm not carrying you out of here.`],
    ],
    homeAsk: () => [
      ['(Try to get some sleep.)', '', [['narr', '', 'You close your eyes. Red smoke is waiting behind them. You open them again. It is going to be a long night.']]],
      ['(Keep scrolling.)', '', [['narr', '', 'You scroll until the screen blurs. Somewhere around four in the morning, the phone slips out of your hand.']]],
      ['(Stare at the ceiling.)', '', [['narr', '', 'There is a crack in the ceiling shaped like a grin. You have never noticed it before. You wish you hadn\'t.']]],
    ],
  };
  // a faux choice: whatever you pick, the story goes on the same way. You say it, they answer
  // it. Options: [label, your mood, their reply]; a label in (brackets) is something you do.
  async function ask(title, opts) {
    const i = await choose(title, opts.map((o) => o[0]));
    const [label, mood, reply, tag = {}] = opts[i];
    if (tag.ach) ach(tag.ach);
    await talk([...(label.startsWith('(') ? [] : [['hero', mood, label]]), ...reply]);
    return i;
  }
  const fakeFoe = (id, x, aura = false) => ({ ...D.ENEMIES[id], id, x, hp: 1, maxHp: 1, st: {}, fx: {}, aura });
  async function prologue() {
    Object.assign(view, { art: null, scene: 'alley', hero: 'front', heroX: 150, enemies: [], sayu: false, spirits: [] });
    log('<b>Prologue: The Messenger.</b> Raincourt, a little after midnight.', true);
    menu('', []);
    // black, the title, then the city slowly fading up behind it, then the street
    setArt('city', 1);
    await titleCard('Prologue', 'The Messenger', { hold: 2600, out: 4500 });
    await talk(P.city());
    await talk(P.open());
    // the three of them, before the fight: two in front, the big one behind (no aura yet)
    Object.assign(view, { hero: 'back', ally: null, ally2: null, front: 'hero', base: 166, fx: {}, pose: {}, pk: {}, swings: [],
      enemies: [{ ...fakeFoe('possessed', 345), boss: false }, fakeFoe('street_thug', 180), fakeFoe('gang_member', 262)] });
    await talk(P.thugs());
    await ask('What do you say?', P.thugsAsk());
    await talk(P.thugs2());
    battle(['street_thug', 'gang_member'], {
      district: 0, story: true, boss: true, protect: true, hpMul: 0.7, tips: P.tips,
      phase2: async () => {
        await sleep(700);
        await talk(P.boss());
        await ask('The big one is coming.', P.bossAsk());
        addFoe('possessed');
        B.foes[B.foes.length - 1].x = 262;
        await cutIn('boss', { id: 'possessed', name: '???', sub: 'Something is wrong with him' });
      },
      onLose: wakeUp, onWin: wakeUp,
    });
  }
  async function wakeUp() {
    menu('', []);
    const dark = await blackIn(2400);
    await sleep(1600);
    Object.assign(view, { scene: 'alley', hero: 'front', heroX: 150, enemies: [], sayu: true, spirits: [] });
    stage.ov.innerHTML = '';
    log('You come to on the wet pavement.', true);
    setArt('reach', 1);
    blackOut(dark, 4200, false);
    glow(4200); S.hp = stat('maxHp'); S.sp = stat('maxSp'); drawHud();
    await talk(P.wake());
    await ask('...', P.wakeAsk());
    await talk(P.wake2());
    for (let tries = 0; ; tries++) {
      const opts = ['One of them had a weird aura around him.', tries ? '...Nothing. I saw nothing.' : `Abnormal? I got mugged. Wrong street, wrong night.`, 'I saw stars. Does that count?'];
      const pickd = await choose('What did you see?', opts);
      if (pickd === 0) { await talk([['hero', 'stern', opts[0]]]); break; }
      await talk([['hero', pickd === 1 ? 'stern' : 'grin', opts[pickd]], ...(pickd === 2 ? P.stars() : tries ? P.liar() : P.shrug())]);
    }
    await talk(P.saw());
    await ask('...', P.sawAsk());
    await talk(P.saw2());
    // he's back
    Object.assign(view, { hero: 'back', sayu: false, enemies: [fakeFoe('possessed2', 262, true)] });
    joinAlly(); view.ally = 'back'; drawHud();
    await talk(P.back());
    await ask('Sayu stands beside you.', P.backAsk());
    await talk(P.bless());
    fightBack();
  }
  function fightBack() {
    if (!allyIn()) joinAlly();
    S.hp = stat('maxHp');
    battle(['possessed2'], {
      district: 0, story: true, boss: true, allyAuto: true, blessed: true, tips: P.tips2, focusHero: true, opener: true,
      onWin: exorcised,
      onLose: async () => {
        glow(1600);
        await talk([['sayu', 'stern', `Up. UP. I did not fix you twice for you to quit on me now. Again!`]]);
        gameLayout(); joinAlly(); fightBack();
      },
    });
    log(`<b>Blessed:</b> Sayu's light runs under your skin. <u>You hit harder and take less damage this fight.</u>`);
  }
  async function exorcised() {
    // the first line plays over the fight, while the thing is still tearing loose
    await talk(P.after().slice(0, 1));
    // let the strip finish: four panels, the last an empty street
    const left = 6400 - (performance.now() - view.artT0); if (left > 0) await sleep(left * OPT.speed);
    S.ally = null; // she's not staying
    Object.assign(view, { art: null, scene: 'alley', hero: 'front', heroX: 150, enemies: [], sayu: true });
    drawHud();
    await talk(P.after().slice(1));
    await ask('...', P.afterAsk());
    await talk(P.after2());
    if (view.echo) view.echo.out = performance.now();
    await talk(P.leave());
    await ask('Before she goes...', P.leaveAsk());
    await talk(P.leave2());
    view.sayu = false;
    const night = await blackIn(2200);
    await sleep(1200);
    Object.assign(view, { art: null, scene: 'room', hero: 'front', heroX: 196 });
    blackOut(night, 3200, false);
    log('Home.', true);
    await talk(P.home());
    await ask('Night falls.', P.homeAsk());
    menu('', []);
    const card = await titleCard('Prologue · The Messenger', 'End', { fadeIn: 2600, hold: 3000, keep: true });
    S.tut = 0; S.night = 2; S.time = 5; S.hp = stat('maxHp'); S.sp = stat('maxSp'); S.ch = 1; save();
    await sleep(1400);
    chapter1(card);
  }

  // ------------------------------------------------------------------ Chapter 1: Bound by an Oath
  // The morning after; the bus across the river; 9 Lantern Row and the man behind the green door.
  // S.ch: 1 = chapter 1 to play, 2 = played (the story stops there for now)
  async function chapter1(under) {
    gameLayout(); vnHide(); menu('', []);
    if (S.chStep === 'site') return walkToSite(under || await blackIn(1500));
    if (S.chStep === 'foreman') {
      Object.assign(view, { art: null, focus: null, scene: 'site', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false });
      blackOut(under || await blackIn(1), 2000, false); await talk(P.foreman().slice(5)); return foremanFight(); }
    if (S.chStep === 'mission') { if (under) blackOut(under, 1500, false); return siteHub(); }
    if (S.chStep === 'return') return backToGrenkov(under || await blackIn(1500));
    if (S.chStep) return chapterInside(under || await blackIn(1500), S.chStep);
    Object.assign(view, { art: null, scene: 'room', hero: 'front', heroX: 196, enemies: [], sayu: false, spirits: [], echo: null });
    if (!under) under = await blackIn(1800);
    const card = await titleCard('Chapter 1', 'Bound by an Oath', { hold: 2600, keep: true });
    if (under) under.remove();
    await sleep(900);
    // he wakes on the couch, and it all comes back
    setArt('morning', 1);
    log('<b>Chapter 1: Bound by an Oath.</b> The morning after.', true);
    await blackOut(card, 4200);
    await talk(P.morning());
    await ask('...', P.morningAsk());
    await talk(P.morning2());
    // out into the city: the day panorama, a light drizzle; the bus over the river
    let dark = await blackIn(2200);
    await sleep(700);
    setArt('cityday', 1); log('Raincourt, mid-morning. A light drizzle.', true);
    blackOut(dark, 3200, false); await sleep(1400);
    await talk(P.day());
    await ask('On the bus...', P.dayAsk());
    await talk(P.day2());
    // Lantern Row
    dark = await blackIn(2000);
    await sleep(600);
    setArt('lantern', 1); log('9 Lantern Row, Old Town.', true);
    blackOut(dark, 3000, false); await sleep(1200);
    await talk(P.row());
    await ask('The bell is dead.', P.rowAsk());
    await talk(P.knock());
    // the third knock never lands: the door opens
    setArt('door', 500);
    await sleep(900);
    await talk(P.door());
    await ask('...', P.doorAsk());
    await talk(P.door2());
    await ask('He lets you in.', P.doorAsk2());
    await talk(P.door3());
    dark = await blackIn(2600);
    S.chStep = 'inside'; save();
    await sleep(900);
    chapterInside(dark, 'inside');
  }
  // inside 9 Lantern Row: cold tea, the truth about last night, and an offer.
  // S.chStep marks where to pick up: 'inside' (just came in) or 'offer' (his question)
  async function chapterInside(dark, from) {
    gameLayout(); vnHide(); menu('', []);
    Object.assign(view, { art: null, focus: null, scene: 'parlour', hero: null, enemies: [], sayu: false, spirits: [], echo: null });
    log('Inside 9 Lantern Row.', true);
    blackOut(dark, 3000, false); await sleep(1300);
    if (from === 'inside') {
      await talk(P.in1());
      await ask('He hands you a cup.', P.teaAsk());
      await talk(P.in2());
      await ask('...', P.sightAsk());
      await talk(P.in3());
      S.chStep = 'offer'; save();
    } else await talk(P.offerAgain());
    const yes = (await choose('Do you want to become an exorcist?', ['Yes. Teach me.', 'No. I just want my normal life back.'])) === 0;
    if (!yes) return normalLife();
    await talk(P.yes());
    await ask('...', P.warnAsk());
    await talk(P.draw());
    // his drawings: the picture, then a closer look at each creature as he explains it
    setArt('lesson', 1200); view.focus = null;
    await sleep(1300);
    await talk(P.lesson());
    // back at the table: he's not ready, so he goes to watch someone who is
    setArt(null, 900); await sleep(300); view.focus = null; await sleep(700);
    await talk(P.weak());
    await ask('...', P.weakAsk());
    await talk(P.weak2());
    await ask('He sips his cold tea.', P.isaAsk());
    await talk(P.weak3());
    S.chStep = 'site'; save();
    walkToSite(await blackIn(2200));
  }
  // "No": he goes home, and that's the end of it. Game over, with the chance to answer again
  async function normalLife() {
    await talk(P.no());
    const dark = await blackIn(2600);
    await sleep(900);
    Object.assign(view, { scene: 'room' }); setArt('home', 1);
    log('Home.', true);
    blackOut(dark, 3600, false); await sleep(1600);
    await talk(P.no2());
    menu('', []);
    const card = await titleCard('Game over', 'A Normal Life', { fadeIn: 3000, hold: 3000, keep: true });
    card.classList.remove('off'); // the words come back and stay while you choose
    menu('The end?', [
      { label: 'Answer again', help: 'Back to his question, at 9 Lantern Row.', on: () => { setArt(null, 1); chapterInside(card, 'offer'); } },
      { label: 'Title screen', on: () => { card.remove(); title(); } },
    ]);
  }

  // ------------------------------------------------------------------ Chapter 1: Chainer Street
  // Grenkov sends him to watch Isabella work: a building site on Chainer Street, haunted by its
  // old crew. S.chStep: 'site' (on his way), 'foreman' (the boss), 'mission' (clearing the rest)
  async function walkToSite(dark) {
    gameLayout(); vnHide(); menu('', []);
    Object.assign(view, { art: null, focus: null, scene: 'site', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false });
    setArt('cityday', 1);
    log('Chainer Street, ten minutes away on foot.', true);
    blackOut(dark, 3000, false); await sleep(1500);
    await talk(P.walk());
    setArt('site', 1400); await sleep(1500);
    await talk(P.site());
    await ask('(Look around.)', P.siteAsk());
    await talk(P.site2());
    setArt('scaffold', 1200); await sleep(1300);
    await talk(P.scaffold());
    setArt(null, 600);
    lessonFight();
  }
  // she fights, he watches: holy water, then her special
  function lessonFight() {
    setAlly('isabella', { weapon: 'oath_sabre' }); joinAlly();
    S.items.holy_water = Math.max(3, S.items.holy_water || 0); drawHud();
    battle(['restless_worker'], { district: 0, scene: 'site', story: true, solo: true, tips: P.tipsA, script: { 1: 'Items', 2: 'Oath Skills' },
      onWin: workers, onLose: () => { gameLayout(); lessonFight(); } });
  }
  async function workers() {
    await sleep(500);
    await talk(P.afterA().slice(0, 7));
    // the knife she throws him: consecrated steel (whatever he held goes in the bag)
    const cur = S.eq.hero.weapon;
    if (cur && cur !== 'blessed_knife') S.inv[cur] = (S.inv[cur] || 0) + 1;
    S.eq.hero.weapon = 'blessed_knife'; sfx('up'); drawHud(); save();
    await talk(P.afterA().slice(7));
    secondWave();
  }
  function secondWave() {
    fullHeal(); drawHud();
    battle(['restless_worker', 'restless_worker', 'restless_worker'], { district: 0, scene: 'site', story: true, tips: P.tipsB,
      onWin: foremanIntro, onLose: () => fallen(secondWave) });
  }
  async function foremanIntro() {
    await sleep(500);
    S.chStep = 'foreman'; save();
    await talk(P.foreman());
    await ask('It lurches toward you.', P.foremanAsk());
    foremanFight();
  }
  // the boss: he winds up for a huge blow (block it, or let Isabella cover you). Losing is possible
  function foremanFight() {
    if (!allyIn()) joinAlly();
    fullHeal(); drawHud();
    battle(['possessed_worker'], { district: 0, scene: 'site', story: true, boss: true, bossSub: 'Boss · Chainer Street', tips: P.tipsC, hold: true,
      onWin: afterForeman, onLose: () => fallen(foremanFight) });
  }
  // down: she shouts, and you get to try again
  async function fallen(retry) {
    menu('', []);
    await talk(P.fallen());
    menu('You fell', [
      { label: 'Try again', help: 'Back on your feet, at full strength, for another go.', on: () => { gameLayout(); retry(); } },
      { label: 'Title screen', help: 'Your progress is saved from just before this fight.', on: () => { save(); title(); } },
    ]);
  }
  async function afterForeman() {
    // the fight stays up a moment: the thing in him tears loose and rises
    await talk(P.meet().slice(0, 2));
    await sleep(1200);
    view.hold = false; view.enemies = [];
    setArt('meet', 1400); await sleep(1500);
    await talk(P.meet().slice(2));
    await ask('...', P.meetAsk());
    await talk(P.meet2());
    await ask('...', P.meetAsk2());
    // she's with you now: her picture, then the site
    setArt('isabella', 900); await sleep(1100);
    await popup({ kicker: 'Party', title: 'Isabella joined the party',
      body: 'She fights beside you, on her own turn, with her own gear. Her oath skills: Returning Blade (she throws her sabre: it never misses) and Cover (she takes the hits meant for you).',
      buttons: [{ label: 'OK', primary: true, value: true }], stamp: 'Joined' });
    setArt('site', 1200); await sleep(600);
    S.chStep = 'mission'; S.mission = 0; save();
    await popup({ kicker: 'New mission', title: 'Clear the Chainer Street site',
      body: `Six eidolons are still drifting around the site. Find them and put them to rest before they find another body to wear.`,
      foot: 'There is no resting on the job: patch yourselves up with items. Gear, skills and items for both of you are in the ☰ menu, top right.' });
    siteHub();
    skillToast();
  }
  // the site, between fights: explore, rest, gear, skills
  const MISSION = 6;
  function siteHub(msg) {
    vnHide();
    if (!$('.log')) gameLayout(); else drawHud();
    if (!allyIn()) joinAlly();
    Object.assign(view, { scene: 'site', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, underArt: null });
    if (view.art !== 'site') setArt('site', 700);
    save();
    const n = S.mission || 0, back = () => siteHub();
    log(msg || `The Chainer Street site. Isabella leans on a scaffold pole, sabre on her shoulder, watching the archway.`, true);
    log(`<b>Mission:</b> put the site's eidolons to rest. <u>${n}/${MISSION}</u>`);
    menu(`Chainer Street site`, [
      { label: 'Explore', sub: `${n}/${MISSION}`, help: 'Search the yard, the scaffolds and the old building. Eidolons, mostly. Sometimes something useful.', on: explore },
    ]);
    quitOk = true;
  }
  async function explore() {
    menu('', []);
    const left = MISSION - (S.mission || 0);
    if (Math.random() < 0.28) { // nothing to fight: something useful, or just the cold
      const finds = [
        [`Behind a stack of blocks: a small glass bottle with a cross scratched into the cap. Isabella nods. "One of mine. Keep it."`, () => (S.items.holy_water = (S.items.holy_water || 0) + 1), 'Holy water'],
        [`A first-aid box in the site office, untouched. Bandages, still sealed.`, () => (S.items.bandage = (S.items.bandage || 0) + 2), '2 Bandages'],
        [`A hi-vis jacket hangs on a nail. In its pocket: a roll of bandages, barely used.`, () => (S.items.bandage = (S.items.bandage || 0) + 1), 'Bandage'],
        [`The site's medic kit, still bolted to the cabin wall. Isabella pries it open with the tip of her sabre.`, () => (S.items.bandage = (S.items.bandage || 0) + 1), 'Bandage'],
        [`Under a pallet, somebody's forgotten wages in a soggy envelope.`, () => { S.cash += rnd(6, 14); }, ''],
        [`A cold draught from a stairwell. Nothing there. Isabella stares into the dark for a long moment anyway.`, () => {}, ''],
      ];
      const [t, give, what] = pick(finds); give(); if (what) sfx('up');
      return siteHub(t + (what ? ` <b>Found: ${what}.</b>` : ''));
    }
    const n = Math.min(left, pick([1, 1, 2, 2, 3]));
    log(pick([`The air turns cold around a stack of pallets. Shapes in caps rise out of the puddles.`, `In the old building's archway, something shuffles out of the dark to meet you.`, `Up on the scaffold, the boards creak under feet that aren't there.`]));
    await sleep(700);
    battle(Array(n).fill('restless_worker'), { district: 0, scene: 'site',
      onWin: () => {
        S.mission = Math.min(MISSION, (S.mission || 0) + n);
        // no resting on the job, so the site is generous with bandages (this part of the game only)
        const aid = Math.random() < 0.4;
        if (aid) S.items.bandage = (S.items.bandage || 0) + 1;
        save();
        if (S.mission >= MISSION) return missionDone();
        siteHub(`${n > 1 ? 'They fade' : 'It fades'} into cold smoke. <b>${S.mission}/${MISSION}</b> laid to rest.` +
          (aid ? ` Where ${n > 1 ? 'they' : 'it'} stood, someone's old first-aid pouch lies in the mud. <b>Found: Bandage.</b>` : ''));
      },
      onLose: () => { S.hp = Math.ceil(stat('maxHp') / 2); S.ally.hp = Math.max(S.ally.hp, Math.ceil(aStat('maxHp') / 2)); siteHub(`<em>You come to behind a pallet. Isabella dragged you there, and she does not look happy about it.</em>`); },
      onFlee: () => siteHub(`You back off down the ladder. Isabella follows you, unimpressed.`),
    });
  }
  async function missionDone() {
    view.hold = false;
    await talk(P.cleared());
    S.chStep = 'return'; save();
    backToGrenkov(await blackIn(2600));
  }
  // the site is clean: back to 9 Lantern Row, then out into the drizzle, and the chapter ends
  async function backToGrenkov(dark) {
    gameLayout(); vnHide(); menu('', []);
    if (!allyIn()) joinAlly();
    fullHeal(); drawHud();
    Object.assign(view, { art: null, focus: null, scene: 'parlour', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false });
    log('9 Lantern Row, late afternoon.', true);
    await sleep(600); blackOut(dark, 2400, false); await sleep(1400);
    await talk(P.oaths());
    vnHide();
    const out = await blackIn(2000);
    Object.assign(view, { scene: 'lantern' }); setArt('farewell', 1);
    log('Lantern Row. A light drizzle.', true);
    await sleep(700); blackOut(out, 2600, false); await sleep(2200);
    await talk(P.farewell());
    menu('', []);
    const card = await titleCard('Chapter 1 · Bound by an Oath', 'End', { fadeIn: 2600, hold: 3000, keep: true });
    S.ch = 2; S.chStep = null; save();
    await sleep(1400);
    chapter2(card);
  }

  // ------------------------------------------------------------------ Chapter 2: Principles
  // A few days on: Isabella calls with a mission (a "haunted" house, tonight), but first, Blanche.
  // S.chStep: null = from the top, 'blanche' = the call is done (the story stops there for now)
  const BLANCHE = '14 Stillwater Lane, in the commercial district';
  function ring() { sfx('ring'); setTimeout(() => sfx('ring'), 260); setTimeout(() => sfx('ring'), 1100); setTimeout(() => sfx('ring'), 1360); }
  async function chapter2(under) {
    gameLayout(); vnHide(); menu('', []);
    if (S.chStep === 'night') return nightMission(under || await blackIn(1500));
    if (S.chStep === 'house') { if (under) blackOut(under, 1500, false); return houseHub(); }
    if (S.chStep === 'spawn' || S.chStep === 'yard') { if (under) blackOut(under, 1500, false); return houseHub(); }
    if (S.chStep === 'cellar') { if (under) blackOut(under, 1500, false); return cellarHub(); }
    if (S.chStep === 'after') return chapter2End(under || await blackIn(1200));
    if (S.chStep === 'blanche') return toBlanche(under || await blackIn(1500));
    fullHeal();
    Object.assign(view, { art: null, focus: null, scene: 'room', hero: 'front', heroX: 196, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: false });
    if (!under) under = await blackIn(1800);
    const card = await titleCard('Chapter 2', 'Principles', { hold: 2600, keep: true });
    if (under) under.remove();
    await sleep(900);
    setArt('morning', 1);
    log('<b>Chapter 2: Principles.</b> A few days later.', true);
    await blackOut(card, 4200);
    await talk(P.call());
    S.chStep = 'blanche'; save();
    await popup({ kicker: 'New lead', title: "Blanche's",
      body: `Meet Isabella at ${BLANCHE}. Blanche is a healing exorcist who arranges and sells exorcism items.`,
      foot: 'Tonight: the haunted house on the other side of the city.' });
    toBlanche(await blackIn(2000));
  }
  // across the river by bus; Isabella at the stop; the walk; Blanche's office and shop
  async function toBlanche(dark) {
    gameLayout(); vnHide(); menu('', []);
    Object.assign(view, { art: null, focus: null, scene: 'avenue', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: true });
    setArt('cityday', 1); log('Raincourt, midday. Rain over the Vell.', true);
    await sleep(600); blackOut(dark, 3000, false); await sleep(1600);
    await talk(P.bus());
    let d = await blackIn(1600);
    setArt('busstop', 1); log('The commercial district.', true);
    await sleep(500); blackOut(d, 2000, false); await sleep(1400);
    await talk(P.busstop());
    setArt(null, 900); await sleep(1000); // the two of them, visual-novel style, down the avenue
    await talk(P.avenue());
    await talk(P.intercom());
    vnHide();
    d = await blackIn(1400);
    Object.assign(view, { scene: 'clinic', pour: false }); setArt('hug', 1); log(`Blanche's office, second floor.`, true);
    await sleep(400); blackOut(d, 1800, false); await sleep(1200);
    await talk(P.hug());
    setArt('blanche', 900); await sleep(1100);
    await talk(P.store());
    await new Promise((res) => blancheShop(res));
    setArt(null, 900); await sleep(1000);
    await talk(P.bye());
    vnHide(); menu('', []);
    S.chStep = 'night'; S.blanche = 1; save();
    const end = await blackIn(2400); // fade to black: that night
    await sleep(800);
    nightMission(end);
  }
  // Blanche's shop: supplies for cash, healing for free. The list sits on the left, clear of her
  const SHOP = ['bandage', 'holy_water', 'painkillers', 'energy'];
  function blancheShop(done) {
    if (view.art !== 'blanche') setArt('blanche', 700);
    const hurt = S.hp < stat('maxHp') || S.sp < stat('maxSp') || matesIn().some((w) => S[w].hp < aStat('maxHp', w) || S[w].sp < aStat('maxSp', w));
    const list = SHOP.map((k) => { const it = D.ITEMS[k]; return { label: it.name, sub: `$${it.price} · have ${S.items[k] || 0}`, disabled: S.cash < it.price, help: it.txt,
      on: () => { S.cash -= it.price; S.items[k] = (S.items[k] || 0) + 1; sfx('up'); save(); log(`Bought: <b>${esc(it.name)}</b>. $${S.cash} left.`); blancheShop(done); } }; });
    list.unshift({ label: 'Get patched up', sub: hurt ? 'free' : 'all good', disabled: !hurt, help: `Blanche puts you right: full HP and SP${allyIn() ? ' for both of you' : ''}. On the house.`,
      on: () => { fullHeal(); glow(1400); sfx('up'); drawHud(); save();
        log(pick([`Blanche's hands glow, warm and white. Every ache you had is simply gone.`, `"Hold still." A soft light, a smell like clean linen, and you feel brand new.`, `Blanche hums while she works. It takes ten seconds. You feel better than you have in years.`])); blancheShop(done); } });
    list.push({ label: 'Done', back: true, help: 'Leave the shop.', on: done });
    menu(`Blanche's · $${S.cash}`, list);
    const el = $('.menu'); el.classList.add('list', 'left');
  }
  // ---- chapter 2, night: across the city by bus, the house on Hollin Road, and the investigation.
  // S.chStep: 'night' = from the bus, 'house' = inside, investigating, 'spawn' = the story stops there.
  // S.hh: what you've done in the house (eidolons put to rest, clues found, the two who show up once)
  const HOUSE_GOAL = 5;
  async function nightMission(dark) {
    gameLayout(); vnHide(); menu('', []);
    if (!allyIn()) joinAlly();
    fullHeal(); drawHud();
    Object.assign(view, { art: null, focus: null, scene: 'house', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: false });
    setArt('nightcity', 1); log('Night. Heavy rain over the Vell.', true);
    await sleep(700); blackOut(dark, 3200, false); await sleep(2200);
    await talk(P.nightBus());
    let d = await blackIn(1800);
    setArt('hhouse', 1); log('Hollin Road, on the far side of the city.', true);
    await sleep(600); blackOut(d, 2200, false); await sleep(1600);
    await talk(P.houseOut());
    d = await blackIn(1400);
    setArt('hinside', 1); log('Inside the house.', true);
    await sleep(500); blackOut(d, 1800, false); await sleep(1400);
    setArt(null, 900); await sleep(900); // the two of them, visual-novel style, in the hall
    await talk(P.houseIn());
    S.chStep = 'house'; S.hh = S.hh || { kills: 0, kids: 0, clues: {} }; save();
    await popup({ kicker: 'Mission', title: 'The house on Hollin Road',
      body: `Investigate the house. Find out how many eidolons are here, what kind, and why.`,
      foot: 'No leaving until the job is done.' });
    houseHub();
  }
  // what turns up when you search: the clues (each once), told in a line or two
  const CLUES = [
    ['calendar', `A calendar on the kitchen wall, brown with age, still on a month ninety years ago. Every Sunday has a small, neat tick beside it. The last Sunday doesn't.`],
    ['bedroom', `Upstairs, a small bedroom with two beds. A sailor-collared shirt folded on one pillow, a hair ribbon on the other. Two children lived here.`],
    ['clippings', `In a desk drawer, a bundle of newspaper clippings: children gone missing, in different years, all over Raincourt. Every one of them circled in red ink. Isabella reads them in silence, then puts them back exactly where they were.`],
    ['notice', `On the hall table, a newspaper ninety years old, gone soft with damp. A short column on page six: the owner of this house, questioned over the missing children, has been found dead. The case is closed.`],
    ['shoe', `Under the stairs, a single child's shoe with a buckle, the old-fashioned kind. Isabella turns it over: there's a name written inside, and it isn't one of the two children in the photograph.`],
    ['cans', `In the front room: crushed energy drink cans, crisp packets, a phone torch someone dropped and never came back for. Recent. "Teenagers," Isabella says. "On a dare."`],
    ['cupboard', `Inside the cupboard under the stairs, the wood is covered in small scratches, low down. Isabella closes the door, and doesn't open it again.`],
    ['photo', null],
  ];
  function houseHub(msg) {
    vnHide();
    if (!$('.log')) gameLayout(); else drawHud();
    if (!allyIn()) joinAlly();
    S.hh = S.hh || { kills: 0, kids: 0, clues: {} };
    const yard = S.chStep === 'yard', src = S.chStep === 'spawn';
    Object.assign(view, { scene: yard ? 'yard' : 'house', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, underArt: null, pour: false });
    if (view.art !== (yard ? 'yard' : 'hinside')) setArt(yard ? 'yard' : 'hinside', 700);
    save();
    const h = S.hh, nc = Object.keys(h.clues).length;
    if (yard || src) {
      log(msg || (yard ? `The backyard. Rain hisses in the long grass. The swings have stopped moving.` : `The hall again. Somewhere in this house is the place the children keep coming from.`), true);
      log(`<b>Mission:</b> ${yard ? 'search the backyard' : 'find where the eidolons come from'}. <u>${h.kills} laid to rest</u>`);
      menu(yard ? 'The backyard' : 'The house on Hollin Road', [
        { label: yard ? 'Investigate' : 'Search for the source', help: yard ? 'Search the yard: the fence, the shed, the long grass.' : 'Follow the cold. Isabella thinks it\'s strongest toward the back of the house.', on: yard ? investigateYard : searchSource },
      ]);
      quitOk = true;
      return;
    }
    log(msg || pick([`The hall of the house on Hollin Road. Rain ticks against the boarded windows. Isabella waits at the foot of the stairs, sabre drawn.`, `The house is quiet again. Too quiet. Isabella nods toward the next room.`]), true);
    log(`<b>Mission:</b> investigate the house. <u>${h.kills} eidolon${h.kills === 1 ? '' : 's'} laid to rest · ${nc}/${CLUES.length} clues</u>`);
    menu('The house on Hollin Road', [
      { label: 'Investigate', sub: `${nc}/${CLUES.length} clues`, help: 'Search the rooms: the kitchen, the stairs, upstairs. Clues, supplies, and eidolons.', on: investigate },
    ]);
    quitOk = true;
  }
  async function investigate() {
    menu('', []);
    const h = S.hh, left = CLUES.filter(([id]) => !h.clues[id]);
    const r = Math.random();
    // the two who show up once: the woman, then the man (after a few searches)
    if (!h.woman && h.kills >= 1 && r < 0.3) return houseFight(['wailing_woman'], 'woman');
    if (!h.man && h.woman && h.kills >= 3 && r < 0.35) return houseFight(['hanged_man'], 'man');
    // the photograph turns up for sure once you've been at it a while
    if (!h.clues.photo && (h.kills >= 3 || Object.keys(h.clues).length >= 4) && r < 0.45) return findPhoto();
    if (r < 0.5) {
      const n = h.kills < 2 ? pick([1, 2, 2]) : pick([2, 2, 3]);
      return houseFight(Array(n).fill('child_spirit'));
    }
    if (!h.machete && h.kills >= 2 && r < 0.58) {
      h.machete = 1; S.inv.machete = (S.inv.machete || 0) + 1; sfx('up');
      return houseHub(`Behind the cellar door, propped against the wall: a machete. The blade is crusted with something dark and long dried. Isabella looks at it, then at you. You take it anyway. <b>Found: ${esc(itemOf('machete').name)}</b> <u>(${esc(statLine('machete'))})</u>. It's ordinary steel: eidolons will barely feel it.`);
    }
    if (r < 0.7) {
      const [t, give, what] = pick([
        [`A bathroom cabinet, rusted shut. Isabella forces it: a roll of bandages, still sealed.`, () => (S.items.bandage = (S.items.bandage || 0) + 1), 'Bandage'],
        [`In a coat on the hall stand, a little tin first-aid kit.`, () => (S.items.bandage = (S.items.bandage || 0) + 1), 'Bandage'],
        [`Kitchen drawers: string, candles, a spoon. Nothing you can use.`, () => {}, ''],
        [`The cold gets suddenly worse by the stairs, then passes. Isabella keeps her eyes on the landing for a long moment.`, () => {}, ''],
      ]);
      give(); if (what) sfx('up');
      return houseHub(t + (what ? ` <b>Found: ${what}.</b>` : ''));
    }
    const words = left.filter(([id]) => id !== 'photo');
    if (!words.length) return h.clues.photo ? houseFight(Array(pick([1, 2])).fill('child_spirit')) : findPhoto();
    const [id, t] = pick(words);
    h.clues[id] = 1; save();
    houseHub(`<b>Clue.</b> ${t}`);
  }
  // after the count doesn't add up: following the cold to the back of the house, then the yard
  async function searchSource() {
    menu('', []);
    const h = S.hh; h.src = (h.src || 0) + 1; save();
    if (h.src >= 3) return toYard();
    if (Math.random() < 0.55) return houseFight(Array(pick([1, 2, 2])).fill('child_spirit'));
    const [t, what] = pick([
      [`The cold is worse in the kitchen. Frost has grown on the inside of the back door, in the shape of small handprints.`, ''],
      [`Isabella stops at the foot of the stairs, listens, and shakes her head. "Not up. Back. Further back."`, ''],
      [`A pantry: empty jars, a dead mouse, and a first-aid tin someone forgot.`, 'Bandage'],
      [`Muddy little footprints cross the kitchen floor toward the back door. Bare feet. They only go one way.`, ''],
    ]);
    if (what) { S.items.bandage = (S.items.bandage || 0) + 1; sfx('up'); }
    houseHub(t + (what ? ` <b>Found: ${what}.</b>` : ''));
  }
  async function toYard() {
    vnHide(); setArt(null, 600); await sleep(600);
    await talk(P.yard());
    houseFight(['child_spirit', 'child_spirit', 'child_spirit'], null, { scene: 'yard', after: () => { S.chStep = 'yard'; save(); houseHub(`The last of them comes apart like breath on a cold window. The swings creak once more, and then they're still.`); } });
  }
  // one more look around the yard: the trapdoor, the cellar and what lives in it
  async function investigateYard() {
    menu('', []);
    await talk(P.trapdoor());
    S.chStep = 'cellar'; save();
    await talk(P.cellar());
    massFight();
  }
  function massFight() {
    Object.assign(view, { scene: 'cellar' });
    houseFight(['child_spirit', 'bloated_mass', 'child_spirit'], 'mass', { scene: 'cellar', boss: true, bossSub: 'Boss · Under Hollin Road', after: async () => {
      S.chStep = 'after'; save();
      chapter2End();
    } });
  }
  async function findPhoto() {
    S.hh.clues.photo = 1; save();
    await talk(P.photo());
    if (!(await houseCheck())) houseHub(`<b>Clue.</b> A photograph of the family who lived here: a mother, a father, a boy and a girl.`);
  }
  // enough laid to rest, and the photograph seen: Isabella starts to wonder
  async function houseCheck() {
    const h = S.hh;
    if (S.chStep !== 'house' || h.kills < HOUSE_GOAL || !h.clues.photo) return false;
    setArt(null, 700); await sleep(800);
    await talk(P.spawn());
    S.chStep = 'spawn'; save();
    houseHub(`Isabella stands in the hall with her eyes half closed, feeling for the cold. "Toward the back," she says.`);
    return true;
  }
  const FIGHT_LINE = {
    child: [`A small shape steps out from behind the dust sheets. Then another.`, `Somewhere upstairs, a child giggles. The temperature drops like a stone.`, `Little footprints of frost cross the floorboards toward you.`],
    woman: `A woman's voice, sobbing, coming from the kitchen. The lamp swings on its own. She drifts through the wall, hair floating around her like she's underwater.`,
    man: `A creak overhead, slow and rhythmic, like a rope taking weight. A man steps down the stairs without touching them.`,
    mass: `The Bloated Mass drags itself out of its corner, and the floor shakes.`,
  };
  async function houseFight(ids, one, extra = {}) {
    const h = S.hh;
    log(one ? FIGHT_LINE[one] : pick(FIGHT_LINE.child));
    await sleep(700);
    // a checkpoint: losing puts you back here (a little patched up), to try the same fight again
    const snap = { hp: S.hp, sp: S.sp, ahp: S.ally.hp, asp: S.ally.sp, items: { ...S.items } };
    const go = () => battle(ids, { district: 0, scene: extra.scene || 'house', story: true, boss: !!extra.boss, bossSub: extra.bossSub,
      onWin: async () => {
        h.kills += ids.length; h.kids = (h.kids || 0) + ids.filter((x) => x === 'child_spirit').length;
        if (one) h[one] = 1;
        save();
        if (extra.after) return extra.after();
        if (await houseCheck()) return;
        houseHub(one === 'woman' ? `The woman's sobbing thins into silence. For a moment she looks at the stairs, then she's gone.` : one === 'man' ? `The man folds into cold smoke and is gone. Upstairs, the creaking stops.`
          : `${ids.length > 1 ? 'They fade' : 'It fades'} into cold smoke. <b>${h.kills}</b> laid to rest so far.`);
      },
      onLose: async () => {
        menu('', []);
        await talk(P.houseFallen());
        menu('You fell', [
          { label: 'Try again', help: 'Back to just before this fight (a little patched up), for another go.', on: () => {
            Object.assign(S, { hp: Math.max(snap.hp, Math.ceil(stat('maxHp') * 0.6)), sp: snap.sp, items: { ...snap.items } });
            S.ally.hp = Math.max(snap.ahp, Math.ceil(aStat('maxHp') * 0.6)); S.ally.sp = snap.asp; drawHud(); gameLayout(); go(); } },
          { label: 'Title screen', help: 'Your progress is saved from just before this fight.', on: () => { save(); title(); } },
        ]);
      },
      onFlee: () => houseHub(`You back out into the hall, and the cold follows you a little way before it gives up. Isabella says nothing. She doesn't have to.`),
    });
    go();
  }
  // the end of chapter 2: wrecked, in the cellar; out into the rain; the old man by the gate
  async function chapter2End(under) {
    gameLayout(); vnHide(); menu('', []);
    // still standing, just: both of them barely
    S.hp = Math.max(S.hp, Math.ceil(stat('maxHp') * 0.12)); S.ally.hp = Math.max(S.ally.hp, Math.ceil(aStat('maxHp') * 0.1)); drawHud();
    Object.assign(view, { focus: null, scene: 'cellar', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: false });
    setArt('cellar', under ? 1 : 1400); log('The cellar under the backyard. Quiet, at last.', true);
    if (under) blackOut(under, 1800, false);
    await sleep(1400);
    await talk(P.massDown());
    let d = await blackIn(2200);
    Object.assign(view, { scene: 'hollin' }); setArt('leave', 1);
    log('Hollin Road. Still raining.', true);
    await sleep(700); blackOut(d, 2600, false); await sleep(2200);
    await talk(P.leaveHouse());
    setArt(null, 1000); await sleep(1000); // her, by the gate: face to face
    await talk(P.oldMan());
    vnHide(); setArt('leave', 1200); await sleep(1800);
    menu('', []);
    const card = await titleCard('Chapter 2 · Principles', 'End', { fadeIn: 2600, hold: 3000, keep: true });
    S.ch = 3; S.chStep = null; fullHeal(); save();
    await sleep(1400);
    chapter3(card);
  }
  // ------------------------------------------------------------------ Chapter 3 (no title yet)
  // A week on: Isabella is away with her family, Blanche calls, and Grenkov starts handing out missions.
  // S.chStep: null = from the top, 'grenkov' = on the way to Lantern Row, 'town' = between missions,
  // 'partner' = picked the third mission (the story stops there for now).
  // S.ms: { done: [mission ids], cur: { id, n (laid to rest), at (on the spot) } | null }
  const MISSIONS = [
    { id: 'm1', name: 'Strays on Chainer Street', place: 'site', where: 'The Chainer Street site', reward: 40, goal: 4, foes: ['restless_worker'], sizes: [1, 1, 2],
      txt: 'A few of the workers have drifted back to the building site. Put them to rest. Four, Grenkov thinks.',
      arrive: `The Chainer Street site. The scaffolds are up again and the new crew has gone home. Then the air goes cold around the pallets, the way it did last time.`,
      idle: [`The Chainer Street site. Wet planks, a cement mixer, and a cold that has nothing to do with the weather.`, `Somewhere up on the scaffold, boards creak under feet that aren't there.`],
      cold: [`Shapes in caps rise out of the puddles.`, `In the old building's archway, something shuffles out of the dark to meet you.`, `A hard hat rolls off a pallet by itself. Then its owner comes looking for it.`] },
    { id: 'm2', name: 'The laundromat alley', place: 'alley', where: 'The back alleys', reward: 60, goal: 5, foes: ['restless_worker', 'child_spirit'], sizes: [1, 2, 2],
      txt: 'The night shift at the laundromat keeps feeling cold hands in the alley out back. Eidolons, five or so.',
      arrive: `The alley behind the laundromat, after dark. The same alley where all of this started. The dryers hum behind the wall, and your breath begins to smoke.`,
      idle: [`The back alleys. Steam from the laundromat vents, rain in the gutters, and somewhere, a giggle that shouldn't be there.`, `The alley again. The streetlight at the end of it flickers every time you look away.`],
      cold: [`Small wet footprints run past you and stop. Something turns around.`, `Behind the bins, someone in work clothes is standing very still, facing the wall.`, `The vents stop steaming all at once. The cold comes down the alley like a tide.`] },
    { id: 'm3', name: 'Something bigger', sub: 'a weak teran',
      txt: `Not just eidolons this time. Grenkov's note says three words: "a weak teran".` },
  ];
  const msOf = (id) => MISSIONS.find((m) => m.id === id);
  const nextJob = () => MISSIONS.find((m) => !S.ms.done.includes(m.id));
  async function chapter3(under) {
    gameLayout(); vnHide(); menu('', []);
    S.ms = S.ms || { done: [], cur: null };
    if (S.chStep === 'barDone') { wip(); if (under) blackOut(under, 1500, false); return; }
    if (S.chStep === 'daemon' || S.chStep === 'daemon2') return daemonHub(under || await blackIn(1500));
    if (S.chStep === 'bar') { barPrep(); if (under) blackOut(under, 1500, false); return; }
    if (S.chStep === 'teran') return barBus(under || await blackIn(1500));
    if (S.chStep === 'dealer') return toPurrsec(under || await blackIn(1500));
    if (S.chStep === 'kaz') { if (!S.metKaz || S.allyId !== 'kaz') { S.metKaz = 1; setAlly('kaz', { weapon: 'thorn_bat' }); joinAlly(); } return kazBus(under || await blackIn(1500)); }
    if (S.chStep === 'partner') { gameLayout(); if (under) blackOut(under, 1500, false); return meetKaz(); }
    if (S.chStep === 'town') { if (S.ms.cur && S.ms.cur.at) jobHub(); else townHub(); if (under) blackOut(under, 1500, false); return; }
    if (S.chStep === 'grenkov') return toGrenkov(under || await blackIn(1500));
    S.ally = null; // Isabella's away
    S.hp = stat('maxHp'); S.sp = stat('maxSp'); drawHud();
    Object.assign(view, { art: null, focus: null, scene: 'room', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: false });
    if (!under) under = await blackIn(1800);
    const card = await titleCard('', 'Chapter 3', { hold: 2600, keep: true });
    if (under) under.remove();
    await sleep(900);
    setArt('cereal', 1);
    log('<b>Chapter 3.</b> A week later.', true);
    await blackOut(card, 4200);
    await talk(P.cereal());
    menu('', []);
    await popup({ kicker: 'Party', title: 'Isabella left the party',
      body: 'Isabella will be busy with her family for a while. Until she\'s back, you\'re on your own.' });
    await talk(P.blancheCall());
    S.chStep = 'grenkov'; save();
    toGrenkov(await blackIn(1800));
  }
  // the city in the rain (on the move again), then Lantern Row, and the missions board
  async function toGrenkov(dark) {
    gameLayout(); vnHide(); menu('', []);
    Object.assign(view, { art: null, focus: null, scene: 'avenue', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: true });
    setArt('cityday', 1); log('Raincourt. Rain over the Vell.', true);
    await sleep(600); blackOut(dark, 2600, false); await sleep(4400);
    const d = await blackIn(1600);
    Object.assign(view, { scene: 'parlour', pour: false }); setArt('parlour', 1); log('9 Lantern Row.', true);
    await sleep(500); blackOut(d, 1800, false); await sleep(1400);
    setArt(null, 900); await sleep(1000); // face to face with him
    await talk(P.jobs());
    S.chStep = 'town'; save();
    setArt('missions', 900); await sleep(1000);
    await talk(P.jobsFirst());
    board(() => leaveGrenkov());
  }
  async function leaveGrenkov() {
    menu('', []);
    const d = await blackIn(1200);
    townHub(); blackOut(d, 1400, false);
  }
  // Grenkov's missions: like Blanche's shop, but jobs. One at a time, in the order he gives them
  function board(done) {
    vnHide();
    Object.assign(view, { scene: 'parlour', hero: null, enemies: [], pour: false });
    if (view.art !== 'missions') setArt('missions', 700);
    const cur = S.ms.cur;
    const list = MISSIONS.map((m) => {
      const fin = S.ms.done.includes(m.id), mine = cur && cur.id === m.id;
      return { label: m.name, sub: fin ? 'done' : mine ? `${cur.n}/${m.goal}` : m.reward ? `$${m.reward}` : m.sub, disabled: fin,
        help: (m.where ? `${m.where}. ` : '') + m.txt + (m.reward ? ` Reward: $${m.reward}.` : '') + (mine ? ' (Taken.)' : ''), on: () => takeJob(m, done) };
    });
    list.push({ label: 'Leave', back: true, help: 'Back out into the rain.', on: done });
    menu(`Missions · $${S.cash}`, list);
    $('.menu').classList.add('list', 'left');
    quitOk = true;
  }
  async function takeJob(m, done) {
    menu('', []);
    const cur = S.ms.cur;
    if (cur && cur.id === m.id) { log(`That one's already yours: <b>${esc(m.name)}</b>, ${cur.n}/${m.goal}.`); return board(done); }
    if (cur) { await talk(P.jobsOne()); return board(done); }
    if (m !== nextJob()) { await talk(P.jobsOrder()); return board(done); }
    if (m.id === 'm3') { // not alone, this time
      await talk(P.partner());
      S.chStep = 'partner'; save();
      return meetKaz();
    }
    S.ms.cur = { id: m.id, n: 0, at: 0 }; sfx('up'); save();
    await popup({ kicker: 'Mission taken', title: m.name, body: m.txt, foot: `${m.where}. Reward: $${m.reward}, as soon as it's done.` });
    board(done);
  }
  // Grenkov calls Kaz in, teapot and all; he joins you
  async function meetKaz() {
    vnHide(); menu('', []);
    Object.assign(view, { scene: 'parlour', hero: null, enemies: [], pour: false });
    if (view.art !== 'missions') setArt('missions', 700);
    await talk(P.kazCall());
    setArt('kaz', 900); await sleep(1100);
    await talk(P.kaz());
    S.metKaz = 1; setAlly('kaz', { weapon: 'thorn_bat' }); joinAlly(); S.chStep = 'kaz'; save(); drawHud();
    menu('', []);
    await popup({ kicker: 'Party', title: 'Kaz joined the party', body: 'Kaz, Apeiron exorcist, Sayu\'s older brother, and a man who can make a bandage go a very long way.' });
    kazBus(await blackIn(1800));
  }
  async function kazBus(dark) {
    gameLayout(); vnHide(); menu('', []);
    if (!allyIn()) joinAlly();
    Object.assign(view, { art: null, focus: null, scene: 'avenue', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: false });
    setArt('kazbus', 1); log('The bus downtown. Rain on the windows.', true);
    await sleep(600); blackOut(dark, 2600, false); await sleep(2000);
    await talk(P.kazBus());
    S.chStep = 'dealer'; save();
    menu('', []);
    const d = await blackIn(1100); await sleep(500); // a while later
    blackOut(d, 1300, false); await sleep(900);
    await talk(P.kazStop());
    toPurrsec(await blackIn(1800));
  }
  // in the dark: off the bus, the door, the stairs, a keyboard; then, slowly, her
  async function toPurrsec(dark) {
    gameLayout(); vnHide(); menu('', []);
    if (!allyIn()) joinAlly();
    if (!dark || !stage.wrap.contains(dark)) dark = await blackIn(1); // a new stage: black again
    Object.assign(view, { art: null, focus: null, scene: 'parlour', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: false });
    setArt('purrsec', 1); focusArt(0.52, 0.42, 1.9); // under the black, close on her
    log('Downtown, next to the bus stop.', true);
    const spots = [[30, 40], [64, 30], [44, 62], [70, 66], [50, 46]];
    for (const [i, [kind, txt]] of P.purrIn().entries()) {
      const w = document.createElement('span'); w.className = 'onom ' + kind; w.textContent = txt;
      w.style.left = spots[i][0] + '%'; w.style.top = spots[i][1] + '%'; w.style.translate = '-50% -50%';
      dark.append(w); sfx(kind);
      await sleep(kind === 'keys' ? 1900 : 1400);
    }
    await sleep(900);
    dark.querySelectorAll('.onom').forEach((w) => w.remove());
    blackOut(dark, 4200, false); await sleep(2600);
    sfx('keys'); focusArt(0.5, 0.5, 1); await sleep(2400);
    view.focus = null;
    await talk(P.purrsec());
    setArt('purrshop', 900); await sleep(1100);
    if (!S.purr) { // Kaz's gift
      await talk(P.purrGift());
      menu('', []);
      S.inv.combat_gloves = (S.inv.combat_gloves || 0) + 1; equip('hero', 'hands', 'combat_gloves');
      if (S.allyId === 'kaz' && !S.eq.ally.hands) { S.inv.combat_gloves = (S.inv.combat_gloves || 0) + 1; equip('ally', 'hands', 'combat_gloves'); }
      S.purr = 1; sfx('up'); save();
      await popup({ kicker: 'A gift from Kaz', title: 'Combat gloves', body: `${statLine('combat_gloves')}. ${D.GEAR.combat_gloves.txt}`, foot: 'Put on. You can swap them from the ☰ menu.' });
    }
    S.purr = 1; save();
    await new Promise((res) => purrShop(res));
    menu('', []);
    setArt('purrsec', 900); await sleep(1100);
    await talk(P.purrBye());
    vnHide(); menu('', []);
    S.chStep = 'teran'; save();
    barBus(await blackIn(1800));
  }
  // ---- chapter 3, night: the bus, one last stop at Blanche's, the Drowned Rat, and the daemon by the jukebox.
  // S.chStep: 'bar' = before the job, 'daemon' = the bar is down and she's waiting, 'daemon2' = her true form, 'barDone' = it's over
  async function barBus(dark) {
    gameLayout(); vnHide(); menu('', []);
    if (!allyIn()) joinAlly();
    Object.assign(view, { art: null, focus: null, scene: 'bar', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: false, miasma: null });
    if (!dark || !stage.wrap.contains(dark)) dark = await blackIn(1);
    setArt('nightcity', 1); log('Night. Heavy rain.', true);
    await sleep(700); blackOut(dark, 3200, false); await sleep(2400);
    await talk(P.barBus());
    S.chStep = 'bar'; save();
    barPrep();
  }
  // before the job: Blanche's, or straight to the bar
  function barPrep(msg) {
    vnHide();
    if (!$('.log')) gameLayout(); else drawHud();
    if (!allyIn()) joinAlly();
    Object.assign(view, { scene: 'bar', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, underArt: null, pour: false, miasma: null });
    if (view.art !== 'nightcity') setArt('nightcity', 700);
    save();
    log(msg || `The night bus, heading east through the rain. Stillwater Lane is on the way.`, true);
    menu('Before the job', [
      { label: "Blanche's", help: 'One last stop: supplies, and free healing. 14 Stillwater Lane.', on: async () => {
        menu('', []); const d = await blackIn(1000);
        Object.assign(view, { scene: 'clinic' }); setArt('blanche', 1);
        log(pick([`Blanche looks up from a stack of files. "${esc(S.name)}! And Kaz! At this hour? Sit, sit. Who's hurt?"`, `"A job tonight? In this rain?" Blanche sighs, and reaches for the bandages anyway.`]), true);
        blackOut(d, 1200, false);
        blancheShop(async () => { menu('', []); const e = await blackIn(1000); barPrep(`Back on the night bus. Next stop: the Drowned Rat.`); blackOut(e, 1200, false); });
      } },
      { label: 'To the bar', sub: 'mission', help: 'The Drowned Rat, a dive bar on the east side. Once you walk in, there\'s no leaving until the job is done.', on: async () => { menu('', []); toBar(await blackIn(1600)); } },
    ]);
    quitOk = true;
  }
  // in: a crowded bar, nobody possessed. Then every head turns
  async function toBar(dark) {
    vnHide(); menu('', []);
    S.hp = Math.max(S.hp, 1);
    Object.assign(view, { scene: 'bar', hero: null, enemies: [], miasma: null });
    setArt('bar', 1); log('The Drowned Rat, on the east side.', true);
    await sleep(600); blackOut(dark, 2200, false); await sleep(1800);
    await talk(P.barIn());
    menu('', []); await sleep(500);
    sfx('knock'); setArt('barmad', 500); await sleep(900);
    await talk(P.barTurn());
    await talk(P.barRules());
    barWave(0);
  }
  // three rounds of three, back to back. Losing puts you back at the start of that round
  const BAR_WAVES = [['street_thug', 'gang_member', 'madman'], ['rioter', 'debt_collector', 'assassin'], ['informant', 'club_brawler', 'hitman']];
  function barWave(k) {
    const snap = { hp: S.hp, sp: S.sp, ahp: S.ally.hp, asp: S.ally.sp, items: { ...S.items } };
    const go = () => battle(BAR_WAVES[k], { district: 0, scene: 'bar', story: true, humane: true, hpMul: 1.3,
      onWin: async () => {
        if (k < BAR_WAVES.length - 1) { // a breath between rounds
          S.hp = Math.min(stat('maxHp'), S.hp + Math.round(stat('maxHp') * 0.2)); if (S.ally.hp > 0) S.ally.hp = Math.min(aStat('maxHp'), S.ally.hp + Math.round(aStat('maxHp') * 0.2)); else S.ally.hp = Math.round(aStat('maxHp') * 0.2);
          drawHud(); log(`You both catch your breath. <b>+20% HP.</b>`);
          await sleep(500); await talk(P.barWave(k)); return barWave(k + 1); }
        barAfter();
      },
      onLose: () => retryMenu(P.barFallen(), snap, go),
    });
    go();
  }
  // a checkpoint menu after losing: back to just before the fight (a little patched up), or the title screen
  async function retryMenu(lines, snap, go) {
    menu('', []);
    await talk(lines);
    menu('You fell', [
      { label: 'Try again', help: 'Back to just before this fight (a little patched up), for another go.', on: () => {
        Object.assign(S, { hp: Math.max(snap.hp, Math.ceil(stat('maxHp') * 0.6)), sp: snap.sp, items: { ...snap.items } });
        S.ally.hp = Math.max(snap.ahp, Math.ceil(aStat('maxHp') * 0.6)); S.ally.sp = snap.asp; drawHud(); gameLayout(); go(); } },
      { label: 'Title screen', help: 'Your progress is saved from just before this fight.', on: () => { save(); title(); } },
    ]);
  }
  // the bar is down. Then, by the jukebox, the one who did it
  async function barAfter() {
    vnHide(); menu('', []);
    Object.assign(view, { scene: 'bar', hero: null, enemies: [] });
    setArt(null, 900); await sleep(1000); // the two of them, visual-novel style, in the wrecked bar
    await talk(P.barWhat());
    menu('', []);
    fullHeal(); drawHud(); // a breather
    setArt('jukebox', 1400); await sleep(1600);
    await talk(P.mvdSpeech());
    S.chStep = 'daemon'; save();
    daemonFight();
  }
  // from a save: she's still by the jukebox
  async function daemonHub(dark) {
    gameLayout(); vnHide(); menu('', []);
    if (!allyIn()) joinAlly();
    Object.assign(view, { art: null, focus: null, scene: 'bar', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: false, miasma: null });
    const two = S.chStep === 'daemon2';
    if (two && !S.oath && !S.oathPr) S.oathPr = oathOf();
    S.hp = stat('maxHp'); S.sp = stat('maxSp'); S.ally.hp = aStat('maxHp'); S.ally.sp = two ? 0 : aStat('maxSp'); drawHud();
    setArt(two ? 'truedaemon' : 'jukebox', 1); if (two) view.miasma = 'truedaemon';
    log(two ? 'The Drowned Rat. The lights are out, and something with four arms is waiting in the dark.' : 'The Drowned Rat, wrecked. By the jukebox, the woman is waiting.', true);
    if (dark) blackOut(dark, 1500, false);
    menu(two ? 'Her true form' : 'By the jukebox', [{ label: 'Face her', sub: 'boss', help: two ? 'The Mindless Violence Daemon, in her true form. Very strong.' : 'The Mindless Violence Daemon.', on: () => { menu('', []); two ? daemonTrueFight(S.mvSpent) : daemonFight(); } }]);
    quitOk = true;
  }
  // phase one: Kaz's Void Burst takes three quarters of her; at a quarter left, she drops the act
  function daemonFight() {
    view.miasma = null;
    const snap = { hp: S.hp, sp: S.sp, ahp: S.ally.hp, asp: S.ally.sp, items: { ...S.items } };
    const go = () => battle(['mv_daemon'], { district: 0, scene: 'bar', story: true, boss: true, bossSub: 'Boss · The Drowned Rat', floor: true, voidPct: 0.75, breakAt: 0.25,
      tips: { 1: P.mvdTips() },
      breakTalk: (st) => P.mvdHurt(st.spent),
      onBreak: (st) => daemonTrue(st.spent),
      onWin: () => daemonTrue(true), // (never: she can't go down before the break)
      onLose: () => retryMenu(P.mvdFallen(), snap, go),
    });
    go();
  }
  // a dark screen, then slowly, what she really is
  async function daemonTrue(spent) {
    vnHide(); menu('', []);
    const d = await blackIn(1600);
    S.chStep = 'daemon2'; S.mvSpent = spent ? 1 : 0; metFoe('mv_daemon').won += 1;
    if (!S.oath && !S.oathPr) S.oathPr = oathOf(); // his strongest attribute, right now, picks the angel
    S.hp = Math.max(S.hp, stat('maxHp')); S.ally.hp = Math.max(S.ally.hp, aStat('maxHp')); S.sp = stat('maxSp'); drawHud(); save(); // a moment, in the dark
    Object.assign(view, { scene: 'bar', hero: null, enemies: [], hold: false });
    view.miasma = 'truedaemon'; setArt('truedaemon', 1);
    log('The Drowned Rat. The lights go out.', true);
    await sleep(1200); blackOut(d, 4000, false); await sleep(3600);
    await talk(P.mvdTrue(spent));
    daemonTrueFight(spent);
  }
  // phase two: she's very strong, and Kaz can't really fight anymore
  function daemonTrueFight() {
    const snap = { hp: S.hp, sp: S.sp, ahp: S.ally.hp, asp: S.ally.sp, items: { ...S.items } };
    const go = () => { view.miasma = null; view.fightMiasma = !S.oath; battle(['mv_true'], { district: 0, scene: 'bar', story: true, boss: true, bossSub: 'Boss · Her true form', allySpent: true,
      oath: !S.oath, floor: !S.oath, protect: !S.oath, foePr: S.oath ? D.BEATS[S.oath][0] : null,
      onWin: barEnd,
      onLose: () => retryMenu(P.mvdFallen(), snap, go),
    }); };
    go();
  }
  // she comes apart; the bar wakes up
  async function barEnd() {
    vnHide(); menu('', []);
    await sleep(700);
    Object.assign(view, { scene: 'bar', hero: null, enemies: [], miasma: null, fightMiasma: false });
    setArt(null, 900); await sleep(1000);
    await talk(P.mvdEnd());
    S.chStep = 'barDone'; S.mvSpent = 0; save();
    const d = await blackIn(1800);
    wip(); blackOut(d, 1800, false);
  }
  // ---- the oath. Which principle answers him: the attribute he has grown most on his own
  // (his job's bonus and the points he put in; not the levels' even growth, gear or weapons).
  // Ties go to his job's attribute, then the usual order
  const START_BASE = { str: 7, def: 4, agi: 6, vit: 2, ins: 2, wil: 2 }, AUTO_GROW = ['str', 'def', 'agi'];
  const pureAttr = (k) => (S.base[k] || 0) - START_BASE[k] - (AUTO_GROW.includes(k) ? S.lvl - 1 : 0);
  function oathOf() {
    const job = S.job && D.JOBS[S.job] && D.JOBS[S.job].attr, order = D.ATTRS.map((a) => a[0]);
    const keys = job ? [job, ...order.filter((k) => k !== job)] : order;
    const best = keys.reduce((b, k) => (pureAttr(k) > pureAttr(b) ? k : b), keys[0]);
    return D.ATTRS.find((a) => a[0] === best)[2];
  }
  // the angel who answers for each principle (art: assets/angels, cut by tools/build_angels.py)
  const ANGELS = { kratos: ['menadel', 'Menadel'], metanoia: ['aniel', 'Aniel'], gnosis: ['haamiah', 'Haamiah'], harmonia: ['rehael', 'Rehael'], genesis: ['ieiazel', 'Ieiazel'], apeiron: ['hahahel', 'Hahahel'] };
  const angelName = (pr) => (view.angelNamed ? ANGELS[pr][1] : '???');
  let angelIm = null, angelFace = null, angelSign = null;
  const loadImg = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  // mid-fight: he steps in front of Kaz, the world stops, and an angel answers
  async function oathScene() {
    const pr = S.oathPr || (S.oathPr = oathOf()), dpr = D.BEATS[pr][0], P1 = D.PRINCIPLES[pr].name;
    menu('', []); B.turn = null; drawHud();
    await talk(P.oathDire()); vnHide(); menu('', []);
    [angelIm, angelFace, angelSign] = await Promise.all([`assets/angels/${ANGELS[pr][0]}.png`, `assets/angels/${ANGELS[pr][0]}_face.png`, `assets/principles/${pr}.png`].map(loadImg));
    view.angelNamed = 0;
    if (!A.img.art_oath) { const c = document.createElement('canvas'); c.width = 16; c.height = 9; A.img.art_oath = c; }
    stage.ov.style.visibility = 'hidden'; const lg = $('.log'); if (lg) lg.style.visibility = 'hidden';
    view.oathPr = pr; sfx('crit'); setArt('oath', 2200); await sleep(2600);
    await talk(P.angel(pr));
    await choose('The oath', ['Swear it']);
    await talk(P.angelVow(pr));
    S.oath = pr; S.hp = stat('maxHp'); S.sp = stat('maxSp'); sfx('up'); glow(1600); drawHud(); save();
    const at = D.ATTRS.find((a) => a[2] === pr), sk = D.OATH_SKILLS[pr];
    menu('', []);
    await popup({ kicker: 'Oath sworn', title: `${P1}`,
      html: `Your strongest attribute, ${at[1]}, called ${ANGELS[pr][1]}, an angel of ${P1}. <b>+${D.OATH_BONUS} ${at[1]}</b> for good, and you're back on your feet: full HP and SP.<br><br><b>Oath Skills</b> (and your skill tree's moves, from now on)<br>${sk.map((k) => `<b>${esc(k.name)}</b> (${k.sp} SP): ${esc(k.txt)}`).join('<br>')}` });
    setArt(null, 1200); view.fightMiasma = false; await sleep(1300);
    stage.ov.style.visibility = ''; if (lg) lg.style.visibility = '';
    B.foes.forEach((f) => { if (f.boss) { f.pr = dpr; f.hidePr = false; f.tag._h = null; } });
    Object.assign(B.opt, { floor: false, protect: false, foePr: dpr });
    drawHud();
    await talk(P.oathAfter(pr, dpr)); vnHide();
  }
  // the angel's scene: no picture yet, so it's painted here. A sky in the principle's colour,
  // turning rays, a winged figure of light, and the principle's sign behind him
  const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  function drawOath(x, W, H, dt) {
    const pr = view.oathPr || 'kratos', [r, g, b] = rgbOf(D.PRINCIPLES[pr].color), t = performance.now();
    const cx = W / 2, cy = H * 0.44, sh = (k) => `${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)}`;
    x.save();
    let gr = x.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, `rgb(${sh(0.12)})`); gr.addColorStop(0.62, `rgb(${sh(0.5)})`); gr.addColorStop(0.66, `rgb(${sh(0.75)})`); gr.addColorStop(1, `rgb(${sh(0.18)})`);
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'lighter';
    // rays
    x.save(); x.translate(cx, cy); x.rotate(t / 14000);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, w = 0.07;
      x.fillStyle = `rgba(${sh(1)},${i % 2 ? 0.07 : 0.13})`;
      x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - w) * W, Math.sin(a - w) * W); x.lineTo(Math.cos(a + w) * W, Math.sin(a + w) * W); x.closePath(); x.fill();
    }
    x.restore();
    // the light behind him
    gr = x.createRadialGradient(cx, cy, 0, cx, cy, H * 0.75);
    gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.18, `rgba(${sh(1)},0.55)`); gr.addColorStop(1, `rgba(${sh(1)},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    // the sign, huge and faint
    if (angelSign && angelSign.width) {
      const s2 = H * 0.86 * (1 + 0.02 * Math.sin(t / 900));
      x.globalAlpha = 0.2 + 0.06 * Math.sin(t / 1300); x.imageSmoothingEnabled = true;
      x.drawImage(angelSign, cx - s2 / 2, cy - s2 / 2, s2, s2); x.globalAlpha = 1;
    }
    // the angel: too bright to really see. Fades up out of the light, drifting a little
    if (angelIm && angelIm.width) {
      const k = clamp((dt - 600) / 1800, 0, 1), fh = H * 1.02, fw = fh * angelIm.width / angelIm.height;
      const ax = cx - fw / 2, ay = H * 0.02 + Math.sin(t / 1400) * H * 0.012;
      x.imageSmoothingEnabled = true; x.globalCompositeOperation = 'source-over';
      x.globalAlpha = k; x.drawImage(angelIm, ax, ay, fw, fh);
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = k * (0.45 + 0.12 * Math.sin(t / 800)); x.drawImage(angelIm, ax, ay, fw, fh);
      x.globalAlpha = 1;
    }
    // motes drifting up
    x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) {
      const k = ((t / 9000 + i * 0.6180339) % 1), px = ((i * 0.3819 + Math.sin(t / 3000 + i) * 0.02) % 1) * W, py = H * (1.05 - k * 1.1);
      x.fillStyle = `rgba(255,255,255,${0.5 * Math.sin(k * Math.PI)})`; x.beginPath(); x.arc(px, py, 1 + (i % 3), 0, 7); x.fill();
    }
    // the world stopping: a white flash fading
    if (dt < 1600) { x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgba(255,255,255,${1 - dt / 1600})`; x.fillRect(0, 0, W, H); }
    x.restore();
  }
  // Purrsec's store: three principle weapons and a little low-tier gear. The list sits on the left
  const PURR_GEAR = ['balaclava', 'track_jacket', 'cargo', 'skate_shoes', 'knee_pads'];
  function purrShop(done) {
    if (view.art !== 'purrshop') setArt('purrshop', 700);
    vnHide();
    const weapons = Object.keys(D.WEAPONS).filter((k) => D.WEAPONS[k].dealer);
    const row = (k, price, head) => {
      const it = itemOf(k), have = (S.inv[k] || 0) + Object.values(S.eq.hero).filter((x) => x === k).length + Object.values(S.eq.ally || {}).filter((x) => x === k).length;
      return { label: it.name, sub: `$${price}${have ? ' · have' : ''}`, icon: iconOf(k), disabled: S.cash < price,
        help: `${head}${statLine(k)}. ${it.txt}`,
        on: async () => {
          S.cash -= price; S.inv[k] = (S.inv[k] || 0) + 1; sfx('up'); drawHud(); save();
          log(`Bought: <b>${esc(it.name)}</b>. $${S.cash} left.`);
          const slot = slotOf(k), cur = S.eq.hero[slot];
          menu('', []);
          const on = await popup({ kicker: 'Bought', title: it.name, body: `${statLine(k)}.${cur ? ` You have the ${itemOf(cur).name} on.` : ''}`,
            buttons: [{ label: 'Put it on', primary: true, value: true }, { label: 'Keep it in the bag', value: false }] });
          if (on) { equip('hero', slot, k); log(`You put on the <b>${esc(it.name)}</b>.`); }
          purrShop(done);
        } };
    };
    const list = [
      { label: 'Weapons', head: true, disabled: true },
      ...weapons.map((k) => row(k, D.WEAPONS[k].dealer, `${prName(D.WEAPONS[k].pr)} weapon. `)),
      { label: 'Gear', head: true, disabled: true },
      ...PURR_GEAR.map((k) => row(k, D.GEAR[k].price, `${D.SLOTS.find(([sl]) => sl === D.GEAR[k].slot)[1]}. `)),
      { label: 'Done', back: true, help: 'Leave the store.', on: done },
    ];
    menu(`Purrsec's · $${S.cash}`, list);
    $('.menu').classList.add('list', 'left');
  }
  // between missions: Raincourt, Lantern Row and Blanche's
  function townHub(msg) {
    vnHide();
    if (!$('.log')) gameLayout(); else drawHud();
    S.ms = S.ms || { done: [], cur: null };
    Object.assign(view, { scene: 'avenue', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, underArt: null, pour: true });
    if (view.art !== 'cityday') setArt('cityday', 700);
    save();
    const cur = S.ms.cur, m = cur && msOf(cur.id);
    log(msg || pick([`Raincourt. The rain hasn't stopped all week.`, `Raincourt. Umbrellas, buses, and the river running high under the bridges.`]), true);
    log(m ? `<b>Mission:</b> ${esc(m.name)}. <u>${cur.n}/${m.goal}</u>` : `<b>No mission.</b> Mr. Grenkov might have something for you.`);
    menu('Raincourt', [
      m ? { label: 'Head out', sub: `${cur.n}/${m.goal}`, help: `${m.name}: ${m.where}. Once you're there, no leaving until the job is done.`, on: goJob } : null,
      { label: 'Mr. Grenkov', help: 'Missions, at 9 Lantern Row. No phone, so the only way to find out what jobs he has is to go and ask.', on: visitGrenkov },
      { label: "Blanche's", help: 'Supplies, and free healing. 14 Stillwater Lane.', on: visitBlanche },
      S.purr ? { label: "Purrsec's", help: 'Principle weapons and gear, downtown, next to the bus stop.', on: visitPurrsec } : null,
    ].filter(Boolean));
    quitOk = true;
  }
  async function visitGrenkov() {
    menu('', []);
    const d = await blackIn(1000);
    Object.assign(view, { scene: 'parlour', pour: false }); setArt('missions', 1);
    log(pick([`Grenkov doesn't look up from his book. "Apprentice. Here for work?"`, `The green door opens before you knock. "Apprentice. Come in, before the rain does."`, `Grenkov waves his cup at you. "Sit. Let's see what I have."`]), true);
    blackOut(d, 1200, false);
    board(() => leaveGrenkov());
  }
  async function visitBlanche() {
    menu('', []);
    const d = await blackIn(1000);
    Object.assign(view, { scene: 'clinic', pour: false }); setArt('blanche', 1);
    log(pick([`Blanche looks up from a stack of files. "${esc(S.name)}! Come in, come in. Sit. Are you hurt? Show me."`, `The office smells of coffee and antiseptic. "There's my favourite apprentice," Blanche says.`, `"Sweetheart! You look tired. Are you eating?"`]), true);
    blackOut(d, 1200, false);
    blancheShop(async () => { menu('', []); const e = await blackIn(1000); townHub(); blackOut(e, 1200, false); });
  }
  async function visitPurrsec() {
    menu('', []);
    const d = await blackIn(1000);
    Object.assign(view, { scene: 'parlour', pour: false }); setArt('purrshop', 1);
    log(pick([`Purrsec doesn't look up. "You again. Browse."`, `The keyboard clatter stops for exactly one second. "Hi. Don't drip on anything."`, `"Hirano's friend. Fine. Be quick."`]), true);
    blackOut(d, 1200, false);
    purrShop(async () => { menu('', []); const e = await blackIn(1000); townHub(); blackOut(e, 1200, false); });
  }
  // on the job: explore until enough of them are laid to rest
  async function goJob() {
    menu('', []);
    const d = await blackIn(1400);
    S.ms.cur.at = 1; save();
    jobHub(msOf(S.ms.cur.id).arrive); blackOut(d, 1600, false);
  }
  function jobHub(msg) {
    vnHide();
    if (!$('.log')) gameLayout(); else drawHud();
    const cur = S.ms.cur, m = msOf(cur.id);
    Object.assign(view, { scene: m.place, hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, underArt: null, pour: false });
    const art = PLACE_ART[m.place]; if (view.art !== art) setArt(art, 700);
    save();
    log(msg || pick(m.idle), true);
    log(`<b>Mission:</b> ${esc(m.name)}. <u>${cur.n}/${m.goal} laid to rest</u>`);
    menu(m.where, [{ label: 'Explore', sub: `${cur.n}/${m.goal}`, help: 'Search the place. Eidolons, mostly. Sometimes something useful.', on: jobExplore }]);
    quitOk = true;
  }
  async function jobExplore() {
    menu('', []);
    const cur = S.ms.cur, m = msOf(cur.id);
    if (Math.random() < 0.25) { // nothing to fight: something useful, or just the cold
      const finds = [
        [`Tucked behind a drainpipe: a small glass bottle with a cross scratched into the cap. Somebody's been here before you.`, () => (S.items.holy_water = (S.items.holy_water || 0) + 1), 'Holy water'],
        [`A first-aid box, forgotten and still sealed.`, () => (S.items.bandage = (S.items.bandage || 0) + 1), 'Bandage'],
        [`A soggy envelope in a puddle, with a few notes still in it. Nobody's coming back for it.`, () => { S.cash += rnd(5, 12); }, ''],
        [`A cold draught from nowhere. Nothing there. You stare into the dark a little longer anyway.`, () => {}, ''],
      ];
      const [t, give, what] = pick(finds); give(); if (what) sfx('up');
      return jobHub(t + (what ? ` <b>Found: ${what}.</b>` : ''));
    }
    const n = Math.min(m.goal - cur.n, pick(m.sizes));
    log(pick(m.cold));
    await sleep(700);
    battle(Array.from({ length: n }, () => pick(m.foes)), { district: 0, scene: m.place,
      onWin: () => {
        cur.n = Math.min(m.goal, cur.n + n); save();
        if (cur.n >= m.goal) return jobDone(m);
        jobHub(`${n > 1 ? 'They fade' : 'It fades'} into cold smoke. <b>${cur.n}/${m.goal}</b> laid to rest.`);
      },
      onLose: () => { S.hp = Math.ceil(stat('maxHp') / 2); S.sp = stat('maxSp'); cur.at = 0; save(); townHub(`<em>You come to on a bench, soaked through, with no idea how you got there. The job is still waiting.</em>`); },
      onFlee: () => jobHub(`You back off and catch your breath. The cold doesn't follow. Not yet.`),
    });
  }
  async function jobDone(m) {
    S.ms.done.push(m.id); S.ms.cur = null; S.cash += m.reward; sfx('up'); save();
    await popup({ kicker: 'Mission complete', title: m.name, body: `The place is quiet again. Mr. Grenkov's reward: $${m.reward}.`, foot: `$${S.cash} in your pocket. He might have something new for you.` });
    const d = await blackIn(1400);
    townHub(`Back in the city. <b>+$${m.reward}</b> from Mr. Grenkov.`); blackOut(d, 1600, false);
  }
  // back in the cellar (from a save): the Bloated Mass is waiting
  function cellarHub() {
    vnHide();
    if (!$('.log')) gameLayout(); else drawHud();
    if (!allyIn()) joinAlly();
    Object.assign(view, { scene: 'cellar', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: false });
    setArt('cellar_dark', 700); save();
    log(`The cellar under the backyard. Blood on the floor, and in the corner, something that breathes.`, true);
    menu('The cellar', [{ label: 'Face it', sub: 'boss', help: 'The Bloated Mass, and the children by its side.', on: () => { menu('', []); setArt('shed', 800); massFight(); } }]);
    quitOk = true;
  }
  // the story stops here for now: you're still in the house
  function houseWip() {
    vnHide();
    if (!$('.log')) gameLayout(); else drawHud();
    Object.assign(view, { scene: 'cellar', hero: null, enemies: [], sayu: false, spirits: [], echo: null, hold: false, solo: false, pour: false });
    setArt('shed', 700);
    save();
    log(`<b>Work in progress.</b> Chapter 2 continues soon, in the cellar under Hollin Road.`, true);
    menu('Work in progress', [
      { label: 'Keep searching', help: 'More of the children, for practice. No XP, no cash, no items. You heal up after.', on: () => {
        battle(Array(pick([1, 2, 3])).fill('child_spirit'), { district: 0, scene: 'cellar', practice: true,
          onWin: () => { fullHeal(); houseWip(); },
          onLose: () => { S.hp = stat('maxHp'); S.ally.hp = aStat('maxHp'); houseWip(); }, onFlee: houseWip });
      } },
    ]);
    quitOk = true;
  }
    const chapter3Wip = () => `<b>Work in progress.</b> Chapter 3 continues soon, after the Drowned Rat. Until then, you can drop in at Blanche's or Purrsec's, or keep your edge sharp in the back streets.`;
    const chapter2Wip = () => S.chStep === 'night' ? `<b>Work in progress.</b> Chapter 2 continues soon: tonight, the haunted house. Until then, you can drop in at Blanche's, or keep your edge sharp in the back streets.` : `<b>Work in progress.</b> Chapter 2 continues soon, at Blanche's (${BLANCHE}). Until then, you and Isabella can keep your edge sharp in the back streets.`;

  // ------------------------------------------------------------------ after the prologue: work in progress
  // the story stops here for now; random fights are just for fun (no XP, no cash, no drops)
  function wip(msg) {
    vnHide();
    if (!$('.log')) gameLayout(); else drawHud();
    Object.assign(view, { art: null, scene: 'room', hero: 'front', heroX: 196, enemies: [], sayu: false, spirits: [], echo: null, pour: false });
    fullHeal(); drawHud(); save();
    log(msg || (S.ch === 2 ? chapter2Wip() : S.ch >= 3 ? chapter3Wip() : null) || `<b>Work in progress.</b> The story picks up at 9 Lantern Row soon. Until then, you can keep your fists sharp in the back streets.`, true);
    menu('Work in progress', [
      { label: 'Random battle', help: 'A random street fight. No XP, no cash, no items: just practice. You heal up after.', on: practice },
      S.blanche ? { label: "Blanche's", help: 'Supplies, and free healing. 14 Stillwater Lane.', on: () => {
        Object.assign(view, { scene: 'clinic', hero: null }); setArt('blanche', 700);
        log(pick([`Blanche looks up from a stack of files. "${S.name}! Come in, come in."`, `The office smells of coffee and antiseptic. Blanche waves you over without looking up.`]), true);
        blancheShop(() => wip()); } } : null,
      S.purr ? { label: "Purrsec's", help: 'Principle weapons and gear, downtown, next to the bus stop.', on: () => {
        Object.assign(view, { scene: 'parlour', hero: null }); setArt('purrshop', 700);
        log(pick([`Purrsec doesn't look up. "You again. Browse."`, `The keyboard clatter stops for exactly one second. "Hi. Don't drip on anything."`, `"Hirano's friend. Fine. Be quick."`]), true);
        purrShop(() => wip()); } } : null,
    ].filter(Boolean));
    quitOk = true;
  }
  function practice() {
    const n = pick([1, 1, 2, 2, 3]), pool = D.DISTRICTS[0].pool;
    battle(Array.from({ length: n }, () => pick(pool)), {
      district: 0, practice: true,
      onWin: () => wip(`<b>You win.</b> Nobody saw it, nobody paid you, and you learned nothing. Still felt good.`),
      onLose: () => wip(`<em>You come to on the pavement, alone this time. No blue light. You limp home.</em>`),
      onFlee: () => wip(`You run, and you don't stop until you're back on the couch. Tactical retreat.`),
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
    Object.assign(view, { art: null, scene: 'title', hero: 'front', heroX: 192, enemies: [] });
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
  const bigFoe = (e) => e.boss && !e.small; // bosses stand bigger, unless they're keeping up appearances
  const footY = (e) => view.base + (bigFoe(e) ? 22 : 0);
  // the party on the left: whoever is acting takes the front slot (bigger, further right, drawn
  // on top); the next to act waits a step behind, the one after that further back
  const teamOnStage = () => (view.solo ? ['ally'] : ['hero'].concat(MATES.filter((w) => view[w] && allyUp(w))));
  const TEAM_SLOTS = {
    1: [{ x: 6, sc: 1.95, y: 34 }],
    2: [{ x: 58, sc: 1.95, y: 34 }, { x: -6, sc: 1.6, y: 12 }],
    3: [{ x: 76, sc: 1.95, y: 34 }, { x: -10, sc: 1.6, y: 12 }, { x: 36, sc: 1.32, y: -10 }],
  };
  function teamSlots(team) {
    const order = ['hero', 'ally', 'ally2'].filter((w) => team.includes(w)), i = Math.max(0, order.indexOf(view.front));
    return Object.fromEntries(order.slice(i).concat(order.slice(0, i)).map((w, k) => [w, TEAM_SLOTS[order.length][k]]));
  }
  const fxOf = (who) => { view.fx = view.fx || {}; return (view.fx[who] = view.fx[who] || {}); };
  // where someone's floating numbers appear: over them, wherever they stand
  const posX = (who) => { const p = view.pk && view.pk[who]; return p ? Math.round(p.x + 26 * p.sc) : 60; };
  const newFoe = (id, x, hpMul = 1) => { const e = D.ENEMIES[id], hp = Math.round(e.hp * hpMul); return { id, ...e, hp, maxHp: hp, x, st: {}, fx: {} }; };
  function battle(ids, opt) {
    const xs = slots()[ids.length];
    B = { opt, round: 0, guard: {}, ps: {}, foes: ids.map((id, k) => newFoe(id, xs[k], opt.hpMul)) };
    nameFoes(); B.foes.forEach((f) => metFoe(f.id));
    B.as = {}; B.as2 = {}; // the companions' status effects
    if (opt.foePr) B.foes.forEach((f) => { if (f.boss) { f.pr = opt.foePr; f.hidePr = false; } });
    if (opt.allySpent) B.as.spent = 999; // Kaz, with nothing left (or choked by her miasma)
    if (opt.blessed) B.ps.blessed = 1; // Sayu's blue light: hits harder, takes less, for the whole fight
    // solo: the companion fights alone while the hero watches (opt.solo)
    Object.assign(view, { art: null, scene: opt.scene || D.DISTRICTS[opt.district].scene, hero: 'back', ally: allyUp() ? 'back' : null, ally2: allyUp('ally2') && !opt.solo ? 'back' : null, solo: !!opt.solo, front: opt.solo ? 'ally' : 'hero', enemies: B.foes, base: 166, fx: {}, pose: {}, pk: {}, swings: [], throws: [] });
    stage.ov.innerHTML = '';
    B.foes.forEach((f) => { f.tag = foeTag(f); stage.ov.append(f.tag); });
    log(`<em>${B.foes.map((f) => esc(f.label)).join(', ')} ${B.foes.length > 1 ? 'block' : 'blocks'} your way.</em>`);
    if (!S.seen.tapFoe) { S.seen.tapFoe = 1; log(`<u>Tip:</u> tap an enemy (or its name) to read your notes on it.`); }
    const boss = B.foes.find((f) => f.boss);
    if (boss) { menu('', []); cutIn('boss', { id: boss.id, name: boss.name, sub: opt.final ? 'Final boss' : opt.bossSub || 'Boss · ' + D.DISTRICTS[opt.district].name }).then(playerTurn); return; }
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
    const used = B.foes.filter((f) => f.hp > 0).map((f) => f.x);
    const x = slots()[3].find((p) => !used.some((u) => Math.abs(u - p) < 50)) ?? slots()[3][2];
    const f = newFoe(id, x); metFoe(id);
    B.foes = B.foes.filter((g) => g.hp > 0 || g.fadeAt > performance.now()); B.foes.push(f); view.enemies = B.foes;
    f.tag = foeTag(f); stage.ov.append(f.tag);
    nameFoes();
    return true;
  }
  // an enemy's tag (name, HP, weak spots): tap it, or the enemy itself, to read their notes.
  // While you're picking a target, a tap picks that one instead
  function foeTag(f) {
    const el = document.createElement('div'); el.className = 'tag';
    el.addEventListener('click', (e) => { e.stopPropagation(); tapFoe(f); });
    return el;
  }
  function tapFoe(f) {
    if (!B || f.hp <= 0) return;
    const pickBtn = [...document.querySelectorAll('.menu button')].find((b) => $('.menu h3') && $('.menu h3').textContent === 'Target' && b.querySelector('span') && b.querySelector('span').textContent === f.label);
    if (pickBtn) return pickBtn.click();
    metFoe(f.id); openMenu('codex', null, 'enemies', f.id);
  }
  // a tap on the stage during a fight: whichever enemy is under it
  function stageTap(e) {
    if (!B || deck || document.querySelector('.popup, .talk')) return;
    const r = stage.cv.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * SW - OX, y = ((e.clientY - r.top) / r.height) * A.H;
    const hitF = alive().find((f) => { const im = A.enemy(f.id), sc = scaleOf(im, bigFoe(f) ? BOSS_SC : 2), w = im.width * sc, h = im.height * sc;
      return Math.abs(x - f.x) < w / 2 && y > footY(f) - h && y < footY(f) + 6; });
    if (hitF) tapFoe(hitF);
  }
  // what you've learned about an enemy's weak spots: shown on their tag once found
  const known = (f) => S.known[f.id] || {};
  function updateTags() {
    if (!B || view.hero !== 'back') return;
    B.foes.forEach((f) => {
      if (!f.tag) return;
      const im = A.enemy(f.id), sc = scaleOf(im, bigFoe(f) ? BOSS_SC : 2);
      let top = Math.max(A.H * 0.16, footY(f) - im.height * sc - 4);
      // keep the tag clear of the battle log box at the top of the screen
      const lg = $('.log'), sr = stage.cv.getBoundingClientRect(), lr = lg && lg.getBoundingClientRect(), tx = sr.left + ((f.x + OX) / SW) * sr.width;
      if (lr && lr.height && sr.height && tx > lr.left - 60 && tx < lr.right + 60) top = Math.max(top, ((lr.bottom - sr.top + (f.tag.offsetHeight || 30) + 4) / sr.height) * A.H);
      f.tag.style.left = ((f.x + OX) / SW) * 100 + '%'; f.tag.style.top = (top / A.H) * 100 + '%';
      const sts = Object.keys(f.st).filter((k) => f.st[k] > 0).join(' ');
      const kn = known(f), weak = Object.keys(kn).filter((t) => kn[t] > 1.05);
      f.tag.className = 'tag' + (f.hp <= 0 ? ' dead' : '') + (B.aim === f ? ' pick' : '');
      const html = `${f.hidePr ? '<span class="pri q" title="Principle hidden">?</span>' : prIcon(f.pr)}${esc(f.label)}${bar(Math.max(0, f.hp), f.maxHp, 'var(--hp)')}<div class="st">${esc(sts)}${weak.length ? ` <span class="wk">weak: ${weak.join('/')}</span>` : ''}</div>`;
      if (f.tag._h !== html) { f.tag.innerHTML = html; f.tag._h = html; }
      if (f.hp <= 0 && f.fadeAt < performance.now()) f.tag.remove();
    });
  }
  function floatAt(xPx, yPx, text, cls) {
    const el = document.createElement('div');
    el.className = 'float ' + cls; el.textContent = text;
    el.style.left = ((xPx + OX) / SW) * 100 + '%'; el.style.top = (yPx / A.H) * 100 + '%';
    stage.ov.append(el); setTimeout(() => el.remove(), 1000);
  }
  const alive = () => B.foes.filter((f) => f.hp > 0);
  const pStatus = () => Object.keys(B.ps).filter((k) => B.ps[k] > 0);

  // ---- moves
  // the attacks someone has right now: their weapon's (one per damage type), else Punch; Kick always
  function attacks(who) {
    const wid = weaponOf(who), w = wid && D.WEAPONS[wid];
    const list = w ? w.hits.map(([type, name, pow, acc]) => ({
      name, type, pow, acc, sp: 0, pose: 'punch', armed: true, wid,
      all: !!(w.sweep && D.SWEEP[name]), sweepMul: D.SWEEP[name] || 1,
      txt: `${D.TYPES[type].name} damage, ${D.TYPES[type].txt}.${w.sweep && D.SWEEP[name] ? ' Hits every enemy.' : ''}`,
    })) : [D.BASIC.punch];
    return list.concat([D.BASIC.kick]);
  }
  // the hero's learned active skills; strikes use the weapon's main damage type
  function mySkills(who = 'hero') {
    if (isMate(who)) return AL(who).skills.concat(Object.keys(learned(who)).filter((id) => !D.ALLY_SKILLS[id].passive)).map((id) => D.ALLY_SKILLS[id])
      .map((k) => (k.throw || k.armed ? { ...k, armed: true, wid: weaponOf(who) } : k));
    const w = weaponOf('hero'), main = w ? D.WEAPONS[w].hits[0][0] : 'blunt';
    return (S.oath ? D.OATH_SKILLS[S.oath].map((k) => ({ ...k, armed: false, wid: null })) : []).concat(Object.keys(S.skills).map((id) => D.SKILLS[id]).filter((k) => !k.passive)
      .map((k) => ({ ...k, type: k.type || main, armed: !k.type && !k.kind, wid: !k.type && !k.kind ? w : null })));
  }
  const skillsLocked = () => !S.oath; // the hero's oath skills: locked until he swears an oath
  const spOf = (who) => mate(who).sp;
  // someone's status effects in this fight
  const bst = (who) => (who === 'ally' ? B.as : who === 'ally2' ? B.as2 : B.ps);

  async function playerTurn() {
    vnHide();
    if (await breakCheck()) return;
    B.round++; B.guard = {}; B.taunt = false; B.aim = null; B.moved = {}; view.front = 'hero';
    drawHud();
    const tip = B.opt.tips && B.opt.tips[B.round];
    if (tip) await talk(tip);
    if (B.opt.oath && !S.oath && (S.hp < stat('maxHp') * 0.55 || matesIn().some((w) => S[w].hp < aStat('maxHp', w) * 0.45) || B.round >= 4)) await oathScene();
    if (B.opt.solo) return allyTurn('ally');
    if (B.ps.stun > 0) { B.ps.stun--; log('<em>You are stunned and can\'t move!</em>'); return heroDone(); }
    turnMenu('hero');
  }
  // the battle menu: attacks first (one tap, then a target), Block, Skills, Items, Flee
  function turnMenu(who) {
    const ally = isMate(who), back = () => turnMenu(who), st = bst(who);
    if (B.turn !== who) { B.turn = who; drawHud(); }
    const sts = Object.keys(st).filter((k) => st[k] > 0 && k !== 'blessed');
    const title = ally ? `${AL(who).name} · ${S[who].hp} HP · ${S[who].sp} SP` : `Round ${B.round}`;
    const spent = ally && st.spent > 0; // Kaz, after his Void Burst: items and blocking only
    const atk = attacks(who).map((m) => ({ label: m.name, sub: spent ? 'spent' : typeTag(m.type), disabled: spent, icon: m.wid ? iconOf(m.wid) : null, help: spent ? 'Nothing left in him. Items and blocking only, for the rest of this fight.' : m.txt,
      on: () => (m.all ? act(m, null, who) : chooseTarget((f) => act(m, f, who), back, m)) }));
    const sk = mySkills(who);
    const items = atk.concat([
      { label: 'Block', sub: '+3 SP', help: D.BASIC.block.txt, on: () => act(D.BASIC.block, null, who) },
    ]);
    // the hero's Oath Skills are locked for now (the story will open it up); a trained
    // exorcist's is open
    const locked = (!ally && skillsLocked()) || spent;
    if (sk.length || !ally) items.push({ label: 'Oath Skills', sub: spent ? 'spent' : locked ? 'locked' : `${spOf(who)} SP`, disabled: locked, help: spent ? 'Spent.' : locked ? 'Locked. No oath, no oath skills.' : 'Moves that cost SP.', on: () => { if (!locked) skillMenu(who); } });
    items.push({ label: 'Items', help: 'Use something from the backpack.', on: () => bag(back, (k) => battleItem(k, who)) });
    const moved = B.moved && B.moved[who], canSwap = Object.keys(S.inv).some((k) => S.inv[k] > 0 && D.WEAPONS[k]) || !!weaponOf(who);
    items.push({ label: 'Weapon', sub: moved ? 'moved' : spent ? 'spent' : canSwap ? undefined : 'none', disabled: !!moved || spent || !canSwap,
      help: moved ? 'Too late: changing weapons takes the whole turn.' : 'Change weapons. It takes the whole turn: no attack, no block, nothing else.', on: () => weaponMenu(who) });
    if (!ally) items.push({ label: 'Flee', disabled: !!B.opt.boss, sub: B.opt.boss ? 'no' : fleeChance() + '%', help: 'Run for it. Dazed or downed enemies can\'t chase.', on: flee });
    // a lesson: this round only one thing can be picked (opt.script[round] = its label)
    const only = B.opt.script && B.opt.script[B.round];
    if (only) items.forEach((it) => { if (it.label !== only) { it.disabled = true; it.sub = 'watch'; } else it.sub = (it.sub ? it.sub + ' · ' : '') + 'this'; });
    menu(title + (sts.length ? ' · ' + sts.join(', ') : ''), items);
  }
  // changing weapons mid-fight: it costs the whole turn
  function weaponMenu(who) {
    const ally = isMate(who), cur = weaponOf(who), ids = Object.keys(S.inv).filter((k) => S.inv[k] > 0 && D.WEAPONS[k]);
    const pick = (id) => {
      if (B.moved[who]) return turnMenu(who);
      B.moved[who] = 1; equip(who, 'weapon', id, true); setPose(who, 'item', 800); sfx('blip');
      const name = ally ? AL(who).name : 'You';
      log(id ? `${name} ${ally ? 'switches' : 'switch'} to the <b>${esc(D.WEAPONS[id].name)}</b>. That takes the whole turn.`
        : `${name} ${ally ? 'puts' : 'put'} the ${esc(D.WEAPONS[cur].name)} away. Bare hands from here. That takes the whole turn.`);
      drawHud(); doneOf(who)();
    };
    const prName = (id) => { const pr = D.WEAPONS[id].pr; return pr ? pr[0].toUpperCase() + pr.slice(1) : 'no principle'; };
    menu(`Weapon · ends ${ally ? her(who) : 'your'} turn`, ids.map((id) => ({ label: D.WEAPONS[id].name, icon: iconOf(id), sub: prName(id), help: `${statLine(id)}. ${D.WEAPONS[id].txt || ''}`, on: () => pick(id) }))
      .concat(cur ? [{ label: 'Bare hands', sub: 'put it away', help: `Put the ${D.WEAPONS[cur].name} away and fight with ${ally ? her(who) : 'your'} fists.`, on: () => pick(null) }] : [])
      .concat([{ label: 'Back', back: true, on: () => turnMenu(who) }]));
  }
  function skillMenu(who) {
    menu(`Oath Skills · ${spOf(who)} SP`, mySkills(who).map((m) => ({
      label: m.name, sub: m.allSp ? `all SP · min ${m.min}` : m.sp ? `${m.sp} SP` : 'free', disabled: m.allSp ? spOf(who) < m.min : m.sp > spOf(who), help: m.txt,
      on: () => (m.self || m.all || m.kind === 'heal' ? act(m, null, who) : chooseTarget((f) => act(m, f, who), () => skillMenu(who), m)),
    })).concat([{ label: 'Back', back: true, on: () => turnMenu(who) }]));
    $('.menu').classList.add('list'); // full names, one per row
  }
  // target list: HP, and how well this kind of hit works on them once you've found out
  function chooseTarget(then, back, m) {
    const fs = alive();
    if (fs.length === 1) return then(fs[0]);
    const eff = (f) => { const v = m && m.type && known(f)[m.type]; return v > 1.05 ? ' · weak!' : v && v < 0.95 ? ' · resists' : ''; };
    menu('Target', fs.map((f) => ({ label: f.label, sub: `${f.hp}/${f.maxHp}${eff(f)}`, hover: () => (B.aim = f), on: () => then(f) })).concat([{ label: 'Back', back: true, on: () => { B.aim = null; back(); } }]));
    B.aim = fs[0];
  }
  const fighter = (who) => ({ who, agi: statOf(who, 'agi'), str: statOf(who, 'str'), acc: bonus(who, 'acc') + statOf(who, 'ins'), crit: bonus(who, 'crit') + statOf(who, 'ins') / 2, kick: bonus(who, 'kick'),
    w: weaponOf(who) ? D.WEAPONS[weaponOf(who)] : null, ps: bst(who) });
  function hitChance(m, f, F) {
    let c = m.acc + F.acc + (F.agi - f.agi) * 2;
    if (F.ps.blind > 0) c -= 30; if (F.ps.fear > 0) c -= 15; if (f.st.stunned > 0 || f.st.down > 0) c += 25;
    return clamp(Math.round(c), 5, 98);
  }
  // an item used in a fight, by the hero or the companion (on themselves)
  function battleItem(k, who = 'hero') {
    const it = D.ITEMS[k], u = it.use, ally = isMate(who), name = ally ? AL(who).name : 'You';
    const kit = ally ? AL(who).kit || 1 : 1, more = (v) => Math.round(v * kit); // Kaz: items work better in his hands
    const holy = (v) => Math.round(more(v) * (1 + 0.05 * statOf(who, 'wil'))); // Will: holy water, +5% a point
    const done = (txt) => { B.moved[who] = 1; setPose(who, 'item', 900); S.items[k]--; log(txt); drawHud(); doneOf(who)(); };
    const reBag = () => bag(() => turnMenu(who), (j) => battleItem(j, who));
    if (u.blind) return chooseTarget((f) => { f.st.blind = u.blind; done(`${name} ${ally ? 'sprays' : 'spray'} <b>${esc(f.label)}</b> in the face. They're blinded!`); }, reBag);
    if (u.holy) return chooseTarget((f) => {
      if (!f.spirit) return done(`${name} ${ally ? 'splashes' : 'splash'} <b>${esc(f.label)}</b>. They're wet now. That's all.`);
      sfx('crit'); damage(f, holy(u.holy), false);
      done(`${name} ${ally ? 'flicks' : 'flick'} holy water at <b>${esc(f.label)}</b>. It hisses and smokes: <b>${holy(u.holy)}</b>.${f.hp <= 0 ? ` <b>${esc(f.label)} goes down.</b>` : ''}`);
    }, reBag);
    if (u.aoe) { alive().forEach((f) => damage(f, more(u.aoe), false)); return done('The firecracker goes off in their faces!'); }
    const low = kit > 1 && u.hp && neediest();
    if (ally && low && low !== who) { // Kaz patches up whoever needs it more
      const h = healed(low, more(u.hp)), me = mate(low); me.hp = Math.min(statOf(low, 'maxHp'), me.hp + h); floatAt(posX(low), 120, '+' + h, 'heal');
      if (u.cure) bst(low)[u.cure] = 0;
      return done(`${name} uses the ${esc(it.name)} on ${low === 'hero' ? 'you' : AL(low).name}, quick and neat. <b>+${h} HP.</b>`);
    }
    if (ally) {
      if (u.hp) { const h = healed(who, more(u.hp)); S[who].hp = Math.min(aStat('maxHp', who), S[who].hp + h); floatAt(posX(who), 120, '+' + h, 'heal'); }
      if (u.sp) S[who].sp = Math.min(aStat('maxSp', who), S[who].sp + more(u.sp));
      if (u.cure) bst(who)[u.cure] = 0;
      return done(`${name} uses the ${esc(it.name)}.`);
    }
    const h = u.hp ? healed('hero', u.hp) : 0;
    if (u.hp) { S.hp = Math.min(stat('maxHp'), S.hp + h); floatAt(posX('hero'), 120, '+' + h, 'heal'); }
    if (u.sp) S.sp = Math.min(stat('maxSp'), S.sp + u.sp);
    if (u.cure) B.ps[u.cure] = 0;
    done(`You use the ${esc(it.name)}.${h ? ` <b>+${h} HP.</b>` : ''}`);
  }
  function fleeChance() {
    const fs = alive().filter((f) => !(f.st.stunned > 0 || f.st.down > 0)); if (!fs.length) return 95;
    const fast = Math.max(...fs.map((f) => f.agi));
    return clamp(45 + (stat('agi') - fast) * 6, 10, 95);
  }
  async function flee() {
    menu('', []);
    if (Math.random() * 100 < fleeChance()) { log('You bolt into an alley and lose them.'); await sleep(600); endBattle('fled'); }
    else { log('<em>You try to run, but they cut you off!</em>'); await sleep(500); heroDone(); }
  }

  function damage(f, amt, crit) {
    amt = Math.max(1, Math.round(amt));
    f.hp -= amt;
    if (B && B.opt.floor && f.boss && !B.broke) f.hp = Math.max(1, f.hp); // she can't go down yet: the story breaks in first
    const now = performance.now();
    f.fx.flash = now + 160; f.fx.shake = now + 260; f.fx.hit = now + 480;
    floatAt(f.x, 70, (crit ? amt + '!' : amt), crit ? 'crit' : 'hurt');
    if (f.hp <= 0) { f.fadeAt = now + 1800; } // lies there a moment, then fades
    if (f.hp <= 0 && f.aura) { // the thing inside him tears loose
      f.aura = false;
      view.spirits = (view.spirits || []).concat([{ im: A.enemy(f.id), x: f.x, base: footY(f), t0: now + 250, dur: 10000 }]);
      sfx('crit');
    }
  }
  // the weapon's swing frame flashes over the target as the hit lands
  function swingAt(wid, f) {
    const im = wid && A.weapon(wid, true); if (!im) return;
    view.swings.push({ im, x: f.x, y: footY(f) - 70 - (bigFoe(f) ? 20 : 0), t0: performance.now(), dur: 380 });
  }
  const setPose = (who, name, ms) => { (view.pose = view.pose || {})[who] = { name, until: performance.now() + ms }; };
  // the standing member with the smallest share of their HP left
  const neediest = () => ['hero'].concat(matesUp()).sort((a, b) => hpOf(a) / statOf(a, 'maxHp') - hpOf(b) / statOf(b, 'maxHp'))[0];

  const FOLLOW_UP = 1.3; // hits on an exposed enemy, by anyone but the one who exposed it
  // one hit of move m from fighter F on t
  async function strike(m, t, F, prefix) {
    if (!m.sure && Math.random() * 100 >= hitChance(m, t, F)) { floatAt(t.x, 80, 'miss', 'miss'); sfx('miss'); log(`${prefix}${m.name} on ${esc(t.label)} — miss.`); return; }
    const type = m.type || 'blunt', hero = F.who === 'hero', raw = !!m.oath; // raw: oath energy, no damage type
    const crit = !!m.critAlways || Math.random() * 100 < 5 + F.agi / 2 + F.crit + (F.w && m.armed ? F.w.crit || 0 : 0) + (type === 'pierce' ? 5 : 0);
    const mul = raw ? 1 : t.res[type] ?? 1;
    let dmg = (F.str + (m.armed && F.w ? F.w.atk : 0)) * m.pow * (m.sweepMul || 1) * (m.kick ? 1 + F.kick : 1) * (0.85 + Math.random() * 0.3) * (crit ? 1.5 : 1);
    dmg *= mul * (1 + passive(type, F.who));
    dmg -= t.def * (raw ? 0.2 : type === 'pierce' ? 0.3 : 0.6);
    if (hero && S.hp < stat('maxHp') * 0.35) dmg *= 1 + passive('last');
    if (F.ps.weaken > 0) dmg *= 0.75;
    if (hero && B.ps.blessed) dmg *= 1.5;
    if (F.ps.fury > 0) dmg *= 1.5; // War Hymn, Transmute
    if (m.oath || m.sp > 0 || m.allSp) dmg *= willMul(F.who); // oath skills: Will
    // a spirit barely feels ordinary hits: only consecrated steel really cuts it
    const dull = t.spirit && !raw && !(m.armed && F.w && F.w.holy);
    if (dull) dmg *= t.spirit;
    // principles: each is strong against two others and weak against two
    const apr = (m.armed && F.w && F.w.pr) || prOfWho(F.who), pm = D.principleMul(apr, t.pr);
    dmg *= pm;
    // a follow-up: someone else's hit beat this one's principle earlier this round, so it's open
    const fol = t.st.exposed > 0 && t.exposedBy !== F.who;
    if (fol) dmg *= FOLLOW_UP;
    if (m.voidPct && t.boss) dmg = t.maxHp * m.voidPct; // the story's big blast: a fixed share of her HP
    if (t.id === 'bloated_mass' && !S.seen.principles && !B.princTalk) {
      if (isMate(F.who) && pm < 1) B.princTalk = 'isa';
      else if (hero && pm > 1) B.princTalk = 'hero';
    }
    sfx(crit ? 'crit' : 'hit');
    if (m.armed && m.wid && !m.throw) swingAt(m.wid, t);
    damage(t, dmg, crit);
    // you learn how they take this kind of hit
    const kn = (S.known[t.id] = S.known[t.id] || {}), fresh = !raw && kn[type] === undefined;
    if (!raw) kn[type] = mul;
    if (Math.random() * 100 < 4 * statOf(F.who, 'ins')) { // Insight: you notice how it'd take another kind of hit
      const more = ['slash', 'blunt', 'pierce'].filter((x) => kn[x] === undefined);
      if (more.length) { const x = pick(more); kn[x] = t.res[x] ?? 1; B.insight = x; }
    }
    let line = `${prefix}${m.name} → ${esc(t.label)}: ${Math.max(1, Math.round(dmg))}${crit ? ' <b>critical!</b>' : '.'}`;
    if (fol) { line += ' <b class="prs">Follow-up!</b>'; if (!B.folSeen) { B.folSeen = true; floatAt(t.x, 28, 'FOLLOW-UP', 'crit'); } }
    if (pm > 1) { line += ` <b class="prs">${prIcon(apr)} ${prName(apr)} beats ${prIcon(t.pr)} ${prName(t.pr)}!</b>`; if (!B.prSeen) { B.prSeen = true; floatAt(t.x, 40, 'STRONG!', 'crit'); } if (!FREE) ach('strong');
      if (t.hp > 0 && !(t.st.exposed > 0)) { t.st.exposed = 1; t.exposedBy = F.who; line += ' <b>Exposed!</b>';
        if (!S.seen.exposed && party().length > 1) { S.seen.exposed = 1; if (FREE) FREE.seenExposed = 1; line += ` <u>Tip:</u> an enemy whose principle was just beaten is <b>exposed</b> until the round ends: everyone else's hits on it do ${Math.round((FOLLOW_UP - 1) * 100)}% more.`; } } }
    else if (pm < 1) { line += ` <em class="prw">${prIcon(apr)} ${prName(apr)} is weak against ${prIcon(t.pr)} ${prName(t.pr)}.</em>`; if (!B.prwSeen) { B.prwSeen = true; floatAt(t.x, 40, 'weak', 'miss'); } }
    if (dull) { line += ` <em>It barely feels it${F.w ? '' : ' (bare hands)'}.</em>`; if (!B.dullSeen) { B.dullSeen = true; floatAt(t.x, 52, 'barely', 'miss'); } }
    else if (mul > 1.05) { line += ` <b>Weak to ${type}!</b>`; if (fresh) floatAt(t.x, 52, 'WEAK!', 'crit'); }
    else if (mul < 0.95) { line += ` <em>Resists ${type}.</em>`; if (fresh) floatAt(t.x, 52, 'resists', 'miss'); }
    if (t.hp > 0) {
      if (m.bleedFx) { t.st.bleed = 3; line += ' Bleeding!'; }
      if (!raw && type === 'slash' && Math.random() * 100 < 30 + passive('bleed', F.who)) { t.st.bleed = 3; line += ' Bleeding!'; }
      const daze = (!raw && type === 'blunt' ? 12 + passive('daze', F.who) + (m.armed && F.w ? F.w.stun || 0 : 0) : 0) + (m.stun || 0);
      if (daze && Math.random() * 100 < daze) { t.st.stunned = Math.max(t.st.stunned || 0, 1); line += ' Dazed!'; }
      if (m.knock && Math.random() * 100 < m.knock) { t.st.down = 1; line += ' Knocked down!'; }
    } else line += ` <b>${esc(t.label)} goes down.</b>`;
    if (B.insight) { line += ` <em>You notice how it would take ${B.insight}: ${kn[B.insight] > 1.05 ? 'badly' : kn[B.insight] < 0.95 ? 'well' : 'normally'}.</em>`; B.insight = null; }
    log(line);
  }

  async function act(m, f, who = 'hero') {
    // against ordinary people: no consecrated weapons, no oaths. Kaz stops you (the turn isn't spent)
    if (B.opt.humane && (m.armed || m.oath || m.sp > 0 || m.allSp)) {
      menu('', []); await talk(P.humane(who, !m.armed)); return turnMenu(who);
    }
    B.moved[who] = 1;
    const ally = isMate(who), F = fighter(who), nm = ally ? AL(who).name : 'You', prefix = ally ? nm + ': ' : '';
    menu('', []); B.turn = null;
    if (m.sp) { const me = mate(who); me.sp = clamp(me.sp - m.sp, 0, statOf(who, 'maxSp')); }
    if (m.allSp) { // everything he has, into one blast: the more SP, the harder it hits
      const me = mate(who), all = me.sp;
      me.sp = 0; if (ally) { bst(who).spent = 999; if (idOf(who) === 'kaz') ach('void'); }
      m = { ...m, pow: m.pow * all, voidPct: B.opt.voidPct };
      log(`${nm} ${ally ? 'pours' : 'pour'} every last drop of SP into it. The air goes dark and cold.`);
    }
    drawHud();
    const done = doneOf(who);
    if (m.kind === 'block') {
      B.guard[who] = true; setPose(who, 'back', 300);
      log(ally ? `${nm} raises ${her(who)} guard.` : 'You raise your guard and breathe.');
      await sleep(300); return done();
    }
    if (m.kind === 'taunt') {
      B.taunt = who; setPose(who, m.pose, 900);
      log(`${nm} whistles at them: "Hey! Over here, handsome." They turn on <b>${she(who) === 'he' ? 'him' : 'her'}</b> this round.`);
      await sleep(450); return done();
    }
    if (m.kind === 'cover') { // Isabella steps in front of the others and braces
      B.taunt = who; B.guard[who] = true; setPose(who, 'back', 900);
      log(`${nm} steps in front of ${matesUp().length > 1 ? 'the rest of you' : 'you'}, blade up. They'll have to go through <b>${she(who) === 'he' ? 'him' : 'her'}</b> this round.`);
      await sleep(450); return done();
    }
    if (m.kind === 'patch') { // Sayu heals whoever is worst off, all the way
      setPose(who, m.pose, 900);
      const low = neediest(), me = mate(low), amt = statOf(low, 'maxHp') - me.hp;
      me.hp += amt; bst(low).bleed = 0; floatAt(posX(low), 120, '+' + amt, 'heal');
      log(`${nm} patches ${low === who ? 'herself' : low === 'hero' ? 'you' : AL(low).name} up. <b>+${amt} HP.</b>`);
      drawHud(); await sleep(450); return done();
    }
    if (m.kind === 'heal') {
      setPose(who, m.pose, 900);
      const me = mate(who), mx = statOf(who, 'maxHp'), amt = healed(who, mx * m.heal * willMul(who));
      me.hp = Math.min(mx, me.hp + amt); bst(who).bleed = 0; floatAt(posX(who), 120, '+' + amt, 'heal');
      log(ally ? `${nm} steadies ${her(who) === 'his' ? 'himself' : 'herself'}. <b>+${amt} HP.</b>` : `You get your second wind. <b>+${amt} HP.</b>`); drawHud(); await sleep(450); return done();
    }
    if (m.kind === 'intimidate') {
      const t = f || alive()[0];
      if (t.boss) { log(`<b>${esc(t.label)}</b> laughs at you.`); await sleep(400); return done(); }
      const c = 10 + (1 - t.hp / t.maxHp) * 60 + (t.coward ? 20 : 0) + S.lvl * 2;
      if (Math.random() * 100 < c) {
        setMood('grin', 1500); log(`You stare <b>${esc(t.label)}</b> down. They run!`); t.hp = 0; t.fled = true; t.fadeAt = performance.now() + 500;
      } else log(`<b>${esc(t.label)}</b> isn't scared.`);
      await sleep(500); return done();
    }
    if (m.pose === 'special') await cutIn(ally ? 'ally' : 'hero', { who, name: m.name, sub: ally ? AL(who).name : S.name });
    if (m.rage) m = { ...m, pow: m.pow + m.rage * (1 - hpOf(who) / statOf(who, 'maxHp')) }; // Turnabout: the more hurt, the harder
    if (m.kind === 'oathbuff') {
      setPose(who, 'special', 900);
      const us = m.both ? ['hero'].concat(matesIn()) : [who];
      us.forEach((u) => {
        const st = bst(u), me = mate(u);
        if (isMate(u) && me.hp <= 0) return;
        Object.assign(st, m.buff || {});
        (m.cleanse || []).forEach((k) => (st[k] = 0));
        if (m.heal) { const mx = statOf(u, 'maxHp'), amt = healed(u, mx * m.heal * willMul(who)); me.hp = Math.min(mx, me.hp + amt); floatAt(posX(u), 120, '+' + amt, 'heal'); }
      });
      glow(1100); log(`${esc(m.say || m.name)}${m.heal ? ' <b>Healed.</b>' : ''}`); drawHud(); await sleep(500); return done();
    }
    // Twin Strike: one hit of every damage type the weapon has (twice with one type)
    let seq = [m];
    if (m.kind === 'twin') {
      const at = attacks(who).filter((a) => !a.kick);
      seq = (at.length > 1 ? at : [at[0], at[0]]).map((a) => ({ ...a, all: false, sweepMul: 1, name: `Twin Strike (${a.name})` }));
    }
    const pose = { name: m.pose || 'punch', until: performance.now() + (m.hits || m.all || seq.length > 1 ? 950 : 650) };
    fxOf(who).lunge = performance.now() + 320; view.pose[who] = pose;
    // thrown: the blade flies out to the target and comes back
    const wi = m.throw && m.wid && A.weapon(m.wid);
    if (wi && wi.width && f) {
      pose.until = performance.now() + 1300;
      view.throws.push({ im: wi, x0: posX(who) + 30, y0: 120, x1: f.x, y1: footY(f) - 60, t0: performance.now(), dur: 1100 });
      await sleep(450);
    }
    await sleep(200);
    const targets = m.all ? alive() : [f];
    for (const t of targets) {
      for (const mv of seq) for (let h = 0; h < (mv.hits || 1); h++) {
        if (t.hp <= 0) break;
        await strike(mv, t, F, prefix);
        await sleep(mv.hits || seq.length > 1 ? 240 : 350);
      }
    }
    done();
  }
  // after the hero's action: Sayu's turn if she's standing, then the enemies
  // everyone down? Either a second wave (opt.phase2, once) or the win
  async function allDown() {
    if (alive().length) return false;
    if (B.opt.phase2 && !B.phase2Done) { B.phase2Done = true; await B.opt.phase2(); return false; }
    await sleep(900); endBattle('win'); return true;
  }
  async function princCheck() {
    if (!B || !B.princTalk || S.seen.principles) return;
    S.seen.principles = 1; save();
    await talk(P.principles(B.princTalk));
    drawHud();
  }
  // a boss at the breaking point (opt.breakAt): the fight stops for the story (opt.onBreak)
  async function breakCheck() {
    if (!B || !B.opt.breakAt || B.broke) return false;
    const f = B.foes.find((g) => g.boss && g.hp > 0 && g.hp <= g.maxHp * B.opt.breakAt);
    if (!f) return false;
    B.broke = true; menu('', []); await sleep(700);
    const opt = B.opt, st = { spent: B.as.spent > 0 };
    if (opt.breakTalk) { await talk(opt.breakTalk(st)); vnHide(); }
    view.enemies = []; view.swings = []; stage.ov.innerHTML = ''; B = null; drawHud();
    opt.onBreak(st);
    return true;
  }
  // the round goes hero, then each standing companion in slot order, then the enemies
  async function nextTurn(after) {
    if (await breakCheck()) return;
    if (await allDown()) return;
    await princCheck();
    const order = B.opt.solo ? ['ally'] : ['hero', 'ally', 'ally2'], up = order.slice(order.indexOf(after) + 1).find((w) => allyUp(w));
    if (up) return allyTurn(up);
    enemyPhase();
  }
  const heroDone = () => nextTurn('hero');
  const doneOf = (who) => () => nextTurn(who);
  // story fights: Sayu acts on her own. She heals you when you're hurt, otherwise she fights
  async function autoSayu() {
    menu('', []);
    await sleep(400);
    // she's a superb healer: when you're hurt, she puts you right back to full
    if (S.hp < stat('maxHp') * 0.5) {
      setPose('ally', 'special', 1100); glow(1300);
      const amt = stat('maxHp') - S.hp;
      S.hp = stat('maxHp'); B.ps.bleed = 0; floatAt(posX('hero'), 120, '+' + amt, 'heal');
      log(pick([`Sayu presses a hand to your back. Cold blue light. <b>Fully healed.</b>`, `"Hold still!" Blue light floods through you. <b>Fully healed.</b>`, `Sayu's light knits you back together. <b>Back to full.</b>`])); drawHud();
      await sleep(800); return nextTurn('ally');
    }
    act(Math.random() < 0.5 ? D.BASIC.punch : D.BASIC.kick, alive()[0], 'ally');
  }
  function allyTurn(who = 'ally') {
    view.front = who;
    drawHud();
    const st = bst(who);
    if (st.stun > 0) { st.stun--; log(`<em>${AL(who).name} is stunned!</em>`); return nextTurn(who); }
    if (B.opt.allyAuto && who === 'ally') return autoSayu();
    turnMenu(who);
  }
  async function enemyPhase() {
    menu('', []);
    await sleep(350);
    for (const f of B.foes.slice()) {
      if (f.hp <= 0) continue;
      if (S.hp <= 0) break;
      if (f.st.down > 0) { f.st.down--; log(`${esc(f.label)} scrambles back up.`); await sleep(350); continue; }
      if (f.st.stunned > 0) { f.st.stunned--; log(`${esc(f.label)} is reeling.`); await sleep(350); continue; }
      if (f.coward && !f.boss && f.hp < f.maxHp * 0.3 && Math.random() < 0.35) {
        log(`${esc(f.label)} panics and runs off!`); f.hp = 0; f.fled = true; f.fadeAt = performance.now() + 500; await sleep(400); continue;
      }
      await foeAttack(f);
      await sleep(250);
    }
    // end of round: bleeding enemies lose a little; statuses wear off
    for (const f of B.foes) {
      if (f.hp > 0 && f.st.bleed > 0) {
        const b = Math.max(2, Math.round(f.maxHp * 0.06)); damage(f, b, false); f.st.bleed--;
        log(`${esc(f.label)} bleeds for ${b}.${f.hp <= 0 ? ` <b>${esc(f.label)} goes down.</b>` : ''}`);
      }
      if (f.st.blind > 0) f.st.blind--;
      f.st.exposed = 0; // the opening closes
    }
    if (B.ps.bleed > 0 && S.hp > 0) { const b = Math.max(2, Math.round(stat('maxHp') * 0.05)); S.hp = Math.max(B.opt.protect && !B.phase2Done ? 1 : 0, S.hp - b); B.ps.bleed--; log(`<em>You bleed for ${b}.</em>`); floatAt(posX('hero'), 120, b, 'hurt'); }
    ['blind', 'weaken', 'fear'].forEach((k) => { if (B.ps[k] > 0) B.ps[k]--; });
    for (const w of matesUp()) { // the companions bleed too
      const st = bst(w); if (!(st.bleed > 0)) continue;
      const b = Math.max(2, Math.round(aStat('maxHp', w) * 0.05)); S[w].hp = Math.max(B.opt.solo ? 1 : 0, S[w].hp - b); st.bleed--;
      log(`<em>${AL(w).name} bleeds for ${b}.</em>${S[w].hp <= 0 ? ` <b>${AL(w).name} goes down!</b>` : ''}`); floatAt(posX(w), 120, b, 'hurt');
    }
    ['fury', 'aegis', 'mirage', 'phase'].forEach((k) => [B.ps, B.as, B.as2].forEach((st) => { if (st[k] > 0) st[k]--; }));
    drawHud();
    if (S.hp <= 0) { await sleep(500); return endBattle('lose'); }
    if (await allDown()) return;
    playerTurn();
  }

  const FOE_HIT = 1.55; // enemies hit hard: this is meant to be a tough game
  // who an enemy goes for: whoever is taunting, the companion fighting alone, the hero when the
  // story says so; otherwise anyone standing. The hero draws a bit more of it
  function foeTarget() {
    const up = matesUp();
    if (!up.length) return 'hero';
    if (B.opt.solo) return 'ally';
    if (B.taunt && allyUp(B.taunt)) return B.taunt;
    if (B.opt.focusHero) return 'hero';
    const w = [['hero', up.length > 1 ? 0.4 : 0.6]].concat(up.map((m) => [m, up.length > 1 ? 0.3 : 0.4]));
    let r = Math.random(); for (const [m, p] of w) { r -= p; if (r <= 0) return m; }
    return 'hero';
  }
  async function foeAttack(f) {
    const tot = f.a.reduce((s, a) => s + (a[4] ?? 1), 0);
    let r = Math.random() * tot, atk = f.a[0];
    for (const a of f.a) { r -= a[4] ?? 1; if (r <= 0) { atk = a; break; } }
    // a story opener: the first blow is his biggest, and it lands
    const opener = B.opt.opener && !B.openerDone; if (opener) { B.openerDone = true; atk = f.a[0]; }
    // a wind-up last turn: the big blow comes now
    if (f.st.charged) { f.st.charged = 0; atk = f.big; }
    const [name, pow, acc, fx = ''] = atk, type = D.ATK_TYPE[name] || 'blunt';
    if (fx === 'charge') {
      f.st.charged = 1;
      log(`${esc(f.label)}: <i>${esc(name)}</i>. <b>Something big is coming next turn.</b> <u>Block, or take cover.</u>`);
      return sleep(500);
    }
    // support moves
    if (fx === 'heal') { const h = Math.round(f.maxHp * 0.15); f.hp = Math.min(f.maxHp, f.hp + h); floatAt(f.x, 70, '+' + h, 'heal'); log(`${esc(f.label)}: <i>${esc(name)}</i>. Recovers ${h}.`); return sleep(400); }
    if (fx.startsWith('summon')) { const id = fx.split(':')[1]; if (addFoe(id)) log(`${esc(f.label)}: <i>${esc(name)}</i>! A ${esc(D.ENEMIES[id].name)} joins in.`); else log(`${esc(f.label)} shouts, but nobody else comes.`); return sleep(500); }
    if (fx === 'rage') { f.st.rage = (f.st.rage || 0) + 3; log(`${esc(f.label)}: <i>${esc(name)}</i>. Their eyes go wild.`); return sleep(400); }
    f.fx.lunge = performance.now() + 300;
    await sleep(180);
    let chance = opener ? 100 : clamp(acc + (f.agi - stat('agi')) * 2 - (f.st.blind > 0 ? 40 : 0), 5, 97);
    if (pow === 0 && B.opt.solo) { log(`${esc(f.label)}: <i>${esc(name)}</i>. ${AL().name} doesn't even blink.`); return; }
    if (pow === 0) {
      if (Math.random() * 100 >= chance) { log(`${esc(f.label)}: <i>${esc(name)}</i> — you shrug it off.`); return; }
      if (fx === 'blind') { B.ps.blind = 2; log(`${esc(f.label)}: <i>${esc(name)}</i>! <em>You can't see!</em>`); }
      if (fx === 'weaken') { B.ps.weaken = 3; log(`${esc(f.label)}: <i>${esc(name)}</i>. <em>You feel weaker.</em>`); }
      if (fx === 'fear') { B.ps.fear = 3; log(`${esc(f.label)}: <i>${esc(name)}</i>. <em>Your hands shake.</em>`); }
      if (fx === 'steal') { const c = Math.min(S.cash, rnd(5, 15)); S.cash -= c; B.stolen = (B.stolen || 0) + c; log(`${esc(f.label)}: <i>${esc(name)}</i> — lifts <em>$${c}</em> from your pocket!`); }
      drawHud(); return;
    }
    const hits = fx === 'double' ? 2 : 1;
    const who = foeTarget(), onAlly = who !== 'hero';
    if (onAlly) chance -= (aStat('agi', who) - stat('agi')) * 2;
    const tps = bst(who), A_ = onAlly && AL(who);
    if (tps.mirage > 0) chance -= 45; // Mirage: which one is real?
    for (let h = 0; h < hits; h++) {
      if (tps.phase > 0) { floatAt(posX(who), 110, 'miss', 'miss'); sfx('miss'); log(`${esc(f.label)}: <i>${esc(name)}</i> — it goes straight through empty air.`); continue; }
      if (Math.random() * 100 >= chance) { floatAt(posX(who), 110, 'miss', 'miss'); sfx('miss'); log(`${esc(f.label)}: <i>${esc(name)}</i> — ${onAlly ? A_.name + ' slips it' : 'you dodge'}.`); continue; }
      let dmg = ((f.atk + (f.st.rage || 0)) * FOE_HIT * pow * (0.85 + Math.random() * 0.3) - statOf(who, 'def') * 0.6) * (1 - resOf(who, type));
      if (B.guard[who]) dmg *= 1 - Math.min(0.7, 0.5 + statOf(who, 'def') / 100); // Guard: stronger blocks
      if (!onAlly && B.ps.blessed) dmg *= 0.75;
      if (tps.aegis > 0) dmg *= 0.4; // Aegis
      const dpm = D.principleMul(f.pr, prOfWho(who)); dmg *= dpm;
      dmg = Math.max(1, Math.round(dmg));
      const now = performance.now();
      let line;
      if (onAlly) {
        const me = S[who], Hs = cap(she(who));
        me.hp = Math.max(B.opt.solo ? 1 : 0, me.hp - dmg); // the lesson can't be lost
        fxOf(who).flash = now + 150; fxOf(who).shake = now + 260;
        line = `${esc(f.label)}: <i>${esc(name)}</i> — <em>${A_.name} takes ${dmg}</em>${B.guard[who] ? ' (blocked)' : ''}.${dpm > 1 ? ` <em class="prw">${prIcon(f.pr)} ${prName(f.pr)} beats ${her(who)} ${prIcon(A_.pr)} ${prName(A_.pr)}.</em>` : dpm < 1 ? ` <b class="prs">${cap(her(who))} ${prIcon(A_.pr)} ${prName(A_.pr)} shrugs off ${prIcon(f.pr)} ${prName(f.pr)}.</b>` : ''}`;
        if (fx === 'bleed' && Math.random() < 0.45 * (1 - Math.min(0.6, statOf(who, 'def') * 0.02))) { tps.bleed = 3; line += ` <em>${Hs}'s bleeding.</em>`; }
        if (fx === 'stun' && Math.random() < 0.3 * (1 - Math.min(0.6, statOf(who, 'wil') * 0.06))) { tps.stun = 1; line += ` <em>${Hs}'s stunned!</em>`; }
        if (me.hp <= 0) line += ` <b>${A_.name} goes down!</b>`;
      } else {
        S.hp = Math.max(B.opt.protect && !B.phase2Done ? 1 : 0, S.hp - dmg); // protected: the warm-up can't be lost
        fxOf('hero').flash = now + 150; fxOf('hero').shake = now + 260; view.flash = now + 120;
        if (S.hp > 0) setMood('shock', 600);
        line = `${esc(f.label)}: <i>${esc(name)}</i> — <em>${dmg} damage</em>${B.guard.hero ? ' (blocked)' : ''}.`;
        if (fx === 'bleed' && Math.random() < 0.45 * (1 - Math.min(0.6, statOf('hero', 'def') * 0.02))) { B.ps.bleed = 3; line += ' <em>You\'re bleeding.</em>'; }
        if (fx === 'stun' && Math.random() < 0.3 * (1 - Math.min(0.6, statOf('hero', 'wil') * 0.06))) { B.ps.stun = 1; line += ' <em>Stunned!</em>'; }
      }
      sfx('hurt'); floatAt(posX(who), 110, dmg, 'hurt');
      log(line); drawHud();
      if (hpOf(who) <= 0) break;
      await sleep(200);
    }
  }

  // loot: tutorial drops, a boss's own thing, and sometimes something from the district
  function loot(opt, beaten) {
    const drops = [];
    beaten.forEach((f) => { if (D.BOSS_LOOT[f.id]) drops.push(D.BOSS_LOOT[f.id]); });
    if (!opt.story && Math.random() < 0.15 + 0.08 * beaten.length) drops.push(pick(D.LOOT[opt.district]));
    drops.forEach((id) => { S.inv[id] = (S.inv[id] || 0) + 1; log(`<b>Found: ${esc(itemOf(id).name)}</b> <u>(${esc(statLine(id))})</u> — equip it from the ☰ menu.`); });
  }
  async function endBattle(res) {
    const opt = B.opt, fs = B.foes;
    // hold: the fight stays on screen after a win (the beaten lie where they fell)
    view.hold = !!opt.hold && res === 'win';
    if (view.hold) fs.forEach((f) => (f.fadeAt = Infinity)); else view.enemies = [];
    view.swings = []; stage.ov.innerHTML = ''; B = null;
    if (res === 'win' && opt.practice) {
      S.kos += fs.filter((f) => !f.fled).length; S.wins++; fs.filter((f) => !f.fled).forEach((f) => (metFoe(f.id).won += 1)); log(`<b>Victory.</b> Practice: no XP, no cash, no drops.`);
      mood = { name: 'happy', until: performance.now() + 2500 }; drawHud(); save(); opt.onWin();
    } else if (res === 'win') {
      const beaten = fs.filter((f) => !f.fled);
      const xp = beaten.reduce((s, f) => s + f.xp, 0) + fs.filter((f) => f.fled).reduce((s, f) => s + Math.round(f.xp / 2), 0);
      const cash = beaten.reduce((s, f) => s + rnd(...f.cash), 0);
      S.cash += cash; S.kos += beaten.length; S.wins++; beaten.forEach((f) => (metFoe(f.id).won += 1)); S.justice += beaten.length + (opt.boss ? 5 : 0);
      log(`<b>Victory.</b> +${xp} XP, +$${cash}.`); mood = { name: 'happy', until: performance.now() + 2500 };
      gainXp(xp);
      loot(opt, beaten);
      drawHud(); save();
      opt.onWin();
    } else if (res === 'fled') {
      drawHud(); opt.onFlee ? opt.onFlee() : district(opt.district);
    } else if (opt.onLose) {
      view.hero = 'front'; log(`<em>Everything goes black.</em>`); drawHud();
      await sleep(1100); opt.onLose();
    } else {
      const lost = Math.floor(S.cash / 2);
      S.cash -= lost; S.night++; S.time = 5; S.hp = Math.ceil(stat('maxHp') / 2); S.sp = stat('maxSp');
      matesIn().forEach((w) => { S[w].hp = Math.ceil(aStat('maxHp', w) / 2); S[w].sp = aStat('maxSp', w); });
      view.hero = 'front'; view.scene = 'room';
      log(`<em>Everything goes black.</em>`);
      await sleep(900);
      hub(`You wake up in your own bed. Someone dragged you home. You're missing <em>$${lost}</em> and a whole day. <b>Night ${S.night}.</b>`);
    }
  }
  function gainXp(n) {
    const lv0 = S.lvl;
    S.xp += n;
    while (S.xp >= xpNext()) {
      S.xp -= xpNext(); S.lvl++; S.pts++;
      const b = S.base; b.maxHp += 8; b.maxSp += 2; b.str += 1; b.def += 1; b.agi += 1;
      S.apts = (S.apts || 0) + 1;
      S.hp = Math.min(stat('maxHp'), S.hp + 12); S.sp = stat('maxSp');
      matesIn().forEach((w) => { S[w].hp = Math.min(aStat('maxHp', w), S[w].hp + (S[w].hp > 0 ? 10 : 0)); S[w].sp = aStat('maxSp', w); });
      sfx('up');
      log(`<b>Level ${S.lvl}!</b> Stronger, tougher, faster. <u>+1 skill point</u>, <u>+1 attribute point</u>.`);
    }
    if (lv0 !== S.lvl) setTimeout(skillToast, 600);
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
  // ------------------------------------------------------------------ the party menu
  // One button, top right, opens it over whatever is going on: the party (tap someone for
  // their status, gear and skills), the backpack, the options. It never touches the game's
  // own menu, so the story waits underneath. Mid-fight it only looks: no gear or skill changes.
  const party = () => ['hero'].concat(matesIn());
  const sheetOf = (who) => (isMate(who) ? AL(who).sheet : 'hero');
  const hpOf = (who) => mate(who).hp;
  const spNow = (who) => mate(who).sp;
  const roleOf = (who) => (isMate(who) ? AL(who).role || 'Companion' : rank());
  const pct = (v, max) => clamp((v / max) * 100, 0, 100);
  const meter = (label, v, max, c) => `<div class="meter"><span>${label}</span><div class="bar" style="--v:${pct(v, max)}%;--c:${c}"><i></i></div><b>${v}<small>/${max}</small></b></div>`;
  let deck = null, quitOk = false;
  const DK = { tab: 'party', who: null, sub: 'status', slot: null, focus: null };
  function openMenu(tab = 'party', who = null, sub = 'status', sel = null) {
    if (!S) tab = 'options';
    if (isMate(who) && !allyIn(who)) who = 'hero';
    Object.assign(DK, { tab, who, sub, slot: null, sel: sel || (tab === DK.tab && tab === 'codex' && sub === DK.sub ? DK.sel : null) });
    if (!deck) {
      deck = document.createElement('div'); deck.className = 'deck';
      deck.prev = document.activeElement;
      deck.addEventListener('click', (e) => { if (e.target === deck) closeMenu(); });
      document.body.append(deck); sfx('blip');
    }
    renderDeck();
  }
  function closeMenu() {
    if (!deck) return;
    clearInterval(spin); if (S && !B) save(); const d = deck; deck = null; d.classList.add('out'); setTimeout(() => d.remove(), 200);
    drawHud(); sfx('blip');
    const p = d.prev && document.contains(d.prev) ? d.prev : $('.menu button:not([disabled])');
    p && p.focus && p.focus({ preventScroll: true });
  }
  const options = () => openMenu('options');
  // Escape / Back: one step out at a time
  function deckBack() {
    if (DK.tab === 'party' && DK.slot) DK.slot = null;
    else if (DK.tab === 'party' && DK.who) DK.who = null;
    else return closeMenu();
    sfx('blip'); renderDeck();
  }
  function renderDeck() {
    if (!deck) return;
    const keep = DK.focus || (document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k);
    DK.focus = null;
    const tabs = S ? [['party', 'Party'], ['items', 'Items'], ['journal', 'Journal'], ['codex', 'Codex'], ['options', 'Options']] : [['options', 'Options']];
    clearInterval(spin);
    deck.innerHTML = `<div class="dk"><header><nav class="tabs">${tabs.map(([k, l]) => `<button data-tab="${k}" data-k="t-${k}" class="${DK.tab === k ? 'on' : ''}">${l}${(k === 'party' && pendingAll()) || (k === 'codex' && unread().length) ? '<i class="dot"></i>' : ''}</button>`).join('')}</nav>
      ${S ? `<span class="cash">$${S.cash}</span>` : ''}<button class="x" data-k="close" aria-label="Close">✕</button></header><section class="body"></section></div>`;
    deck.querySelector('.x').onclick = closeMenu;
    deck.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { sfx('blip'); openMenu(b.dataset.tab); }));
    const body = deck.querySelector('.body');
    if (DK.tab === 'party') (DK.who ? memberView : partyView)(body);
    else if (DK.tab === 'items') itemsView(body);
    else if (DK.tab === 'journal') journalView(body);
    else if (DK.tab === 'codex') codexView(body);
    else optionsView(body);
    const f = (keep && deck.querySelector(`[data-k="${keep}"]:not([disabled])`)) || deck.querySelector('.body button:not([disabled])') || deck.querySelector('.x');
    f && f.focus({ preventScroll: true });
  }
  const on = (root, sel, fn) => root.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => { if (b.disabled) return; DK.focus = b.dataset.k; fn(b); }));

  // the party: a card each
  function partyView(body) {
    body.innerHTML = `<div class="cards${party().length > 2 ? ' three' : ''}">${party().map((who) => `<button class="pcard${hpOf(who) <= 0 ? ' down' : ''}" data-who="${who}" data-k="p-${who}">
        <div class="pic"><canvas width="1" height="1"></canvas></div>
        <div class="info"><h3>${esc(whoName(who))}${prIcon(prOfWho(who))}</h3><small>Lv ${S.lvl} · ${esc(roleOf(who))}</small>
        ${meter('HP', hpOf(who), statOf(who, 'maxHp'), 'var(--hp)')}${meter('SP', spNow(who), statOf(who, 'maxSp'), 'var(--sp)')}
        ${who === 'hero' ? meter('XP', S.xp, xpNext(), 'var(--gold)') : ''}</div>
        ${apPending(who) ? '<i class="flag">Attribute point!</i>' : pending(who) ? '<i class="flag">Skill point!</i>' : ''}</button>`).join('')}</div>
      <p class="hint">Tap someone for their status, gear and skills.</p>`;
    body.querySelectorAll('.pcard').forEach((b) => pixelCanvas(b.querySelector('canvas'), A.hero('portrait', sheetOf(b.dataset.who)), 150));
    on(body, '.pcard', (b) => { sfx('blip'); openMenu('party', b.dataset.who, apPending(b.dataset.who) ? 'status' : pending(b.dataset.who) ? 'skills' : 'status'); });
  }
  // one of you: their picture, and Status / Gear / Skills beside it
  function memberView(body) {
    const who = DK.who, pt = party(), other = pt.length > 1 ? pt[(pt.indexOf(who) + 1) % pt.length] : null;
    const spl = isMate(who) ? AL(who).splash : 'splash', im = spl && A.img['art_' + spl];
    const subs = [['status', 'Status'], ['gear', 'Gear'], ['skills', 'Skills']];
    body.innerHTML = `<div class="mem${im ? '' : ' nosplash'}">
      <div class="art">${im ? `<img src="${im.src}" alt="">` : '<canvas width="1" height="1"></canvas>'}
        <div class="plate"><h2>${esc(whoName(who))}</h2><small>Lv ${S.lvl} · ${esc(roleOf(who))}</small></div></div>
      <div class="side"><nav class="subs"><button class="back" data-k="back" aria-label="Back to the party">‹</button>${subs.map(([k, l]) => `<button data-sub="${k}" data-k="s-${k}" class="${DK.sub === k ? 'on' : ''}">${l}${k === 'skills' && pending(who) ? '<i class="dot"></i>' : ''}</button>`).join('')}
        ${other ? `<button class="swap" data-k="swap" title="Switch to ${esc(whoName(other))}">⇄ <span>${esc(whoName(other))}</span></button>` : ''}</nav>
      <div class="pane"></div></div></div>`;
    if (!im) pixelCanvas(body.querySelector('.art canvas'), A.hero('portrait', sheetOf(who)), 260);
    on(body, '.back', deckBack);
    on(body, '[data-sub]', (b) => { sfx('blip'); DK.sub = b.dataset.sub; DK.slot = null; renderDeck(); });
    on(body, '.swap', () => { sfx('blip'); DK.who = other; DK.slot = null; DK.focus = 'swap'; renderDeck(); });
    const pane = body.querySelector('.pane');
    ({ status: statusPane, gear: gearPane, skills: skillsPane })[DK.sub](pane, who);
  }
  function statusPane(pane, who) {
    const st = (k) => statOf(who, k), w = weaponOf(who);
    const res = ['slash', 'blunt', 'pierce'].map((t) => [t, resOf(who, t)]).filter(([, v]) => v > 0).map(([t, v]) => `${t} ${Math.round(v * 100)}%`).join(', ');
    const sk = mySkills(who), moves = attacks(who).concat([D.BASIC.block], sk);
    const locked = who === 'hero' && skillsLocked();
    pane.innerHTML = `${meter('HP', hpOf(who), st('maxHp'), 'var(--hp)')}${meter('SP', spNow(who), st('maxSp'), 'var(--sp)')}${who === 'hero' ? meter('XP', S.xp, xpNext(), 'var(--gold)') : ''}
      ${who === 'hero' && S.apts > 0 ? `<p class="apts"><b>${S.apts}</b> attribute point${S.apts > 1 ? 's' : ''} to place${B ? ' after the fight' : ': tap + on any attribute'}.</p>` : ''}
      <div class="stats attrs">${D.ATTRS.map(([k, l, pr, txt]) => `<div title="${esc(txt)}" data-ah="${k}"><small>${prIcon(pr)}${l}</small><b>${st(k)}</b>${who === 'hero' && S.apts > 0 && !B ? `<button class="plus" data-attr="${k}" data-k="a-${k}" aria-label="Raise ${l}">+</button>` : ''}<p>${esc(txt)}</p></div>`).join('')}
        <div class="wide"><small>Weapon</small><b>${w ? esc(itemOf(w).name) : 'Bare hands'}</b>${w && D.WEAPONS[w].pr ? `<em>${prIcon(D.WEAPONS[w].pr)} +${D.WEAPON_BONUS} ${attrName(D.PR_ATTR[D.WEAPONS[w].pr])}</em>` : ''}</div>
        ${prOfWho(who) ? `<div class="wide"><small>Oath</small><b>${prIcon(prOfWho(who))} ${prName(prOfWho(who))}</b><em>+${D.OATH_BONUS} ${attrName(D.PR_ATTR[prOfWho(who)])}</em></div>` : ''}</div>
      <p class="note attrhelp">Tap an attribute to see what it does.</p>
      ${res ? `<p class="note">Resists ${res}.</p>` : ''}${who === 'hero' ? `<p class="note">Justice ${S.justice} · ${S.kos} taken down</p>` : ''}
      <h4>Moves</h4><div class="moves">${moves.map((m) => `<div class="mv${locked && sk.includes(m) ? ' off' : ''}"><b>${esc(m.name)}</b><small>${m.allSp ? 'all SP' : m.sp > 0 ? `${m.sp} SP` : m.sp < 0 ? `+${-m.sp} SP` : m.type ? typeTag(m.type) : 'free'}</small>
        <p>${esc(m.txt || `${D.TYPES[m.type].name} damage, ${D.TYPES[m.type].txt}.`)}</p></div>`).join('')}</div>`;
    pane.querySelectorAll('[data-ah]').forEach((el) => (el.onclick = (e) => { if (e.target.closest('.plus')) return;
      const [, l, pr, txt] = D.ATTRS.find((a) => a[0] === el.dataset.ah); pane.querySelector('.attrhelp').innerHTML = `<b>${esc(l)}</b> (${prIcon(pr)} ${prName(pr)}): ${esc(txt)}`; }));
    on(pane, '[data-attr]', (b) => {
      const k = b.dataset.attr; if (!(S.apts > 0) || B) return;
      S.apts--; S.base[k]++; if (k === 'vit') S.hp += 4; if (k === 'wil') S.sp += 2;
      sfx('up'); toast(`<b>+1 ${esc(attrName(k))}</b><span>${esc(D.ATTRS.find((a) => a[0] === k)[3])}</span>`, 2400);
      save(); DK.focus = S.apts > 0 ? 'a-' + k : null; renderDeck();
    });
  }
  const attrName = (k) => (D.ATTRS.find((a) => a[0] === k) || [k, k.toUpperCase()])[1];
  function gearPane(pane, who) {
    if (DK.slot) return gearPick(pane, who);
    const lock = !!B;
    pane.innerHTML = `<div class="rows">${D.SLOTS.map(([slot, label]) => {
      const id = S.eq[who][slot], spare = Object.keys(S.inv).filter((k) => S.inv[k] > 0 && slotOf(k) === slot).length, ic = id && iconOf(id);
      return `<button class="row2" data-slot="${slot}" data-k="g-${slot}" ${lock ? 'disabled' : ''}><span class="ic">${ic ? `<img src="${ic}" alt="">` : ''}</span>
        <span class="tx"><small>${esc(label)}</small><b>${id ? esc(itemOf(id).name) : '—'}</b>${id ? `<em>${esc(statLine(id))}</em>` : ''}</span>${spare ? `<i class="pill new">${spare} spare</i>` : ''}</button>`;
    }).join('')}</div>${lock ? '<p class="note">No changing gear in the middle of a fight. Weapons are the exception: pick Weapon in the battle menu. It takes the whole turn.</p>' : ''}`;
    on(pane, '[data-slot]', (b) => { sfx('blip'); DK.slot = b.dataset.slot; renderDeck(); });
  }
  // what swapping one piece for another would change: +2 DEF, -1 AGI...
  const DIFF = [['atk', 'ATK'], ['str', 'Might'], ['def', 'Guard'], ['vit', 'Vitality'], ['ins', 'Insight'], ['agi', 'Agility'], ['wil', 'Will'], ['maxHp', 'HP'], ['maxSp', 'SP'], ['crit', 'crit %'], ['acc', 'acc %']];
  function diffLine(id, cur) {
    const a = itemOf(id), b = cur ? itemOf(cur) : {};
    const ch = DIFF.map(([k, l]) => [l, (a[k] || 0) - (b[k] || 0)]).filter(([, v]) => v);
    ['slash', 'blunt', 'pierce'].forEach((t) => { const v = Math.round((((a.res || {})[t] || 0) - ((b.res || {})[t] || 0)) * 100); if (v) ch.push([`${t} res %`, v]); });
    if ((a.kick || 0) !== (b.kick || 0)) ch.push(['kick %', Math.round(((a.kick || 0) - (b.kick || 0)) * 100)]);
    return `<span class="diff">${ch.length ? ch.map(([l, v]) => `<i class="${v > 0 ? 'up' : 'dn'}">${v > 0 ? '▲' : '▼'}${Math.abs(v)} ${l}</i>`).join('') : '<i>no change in stats</i>'}</span>`;
  }
  function gearPick(pane, who) {
    const slot = DK.slot, cur = S.eq[who][slot], label = D.SLOTS.find(([k]) => k === slot)[1];
    const ids = Object.keys(S.inv).filter((k) => S.inv[k] > 0 && slotOf(k) === slot);
    const row = (id, act) => { const ic = iconOf(id); return `<button class="row2" data-k="${act}-${id}" data-act="${act}" data-id="${id}"><span class="ic">${ic ? `<img src="${ic}" alt="">` : ''}</span>
      <span class="tx"><small>${act === 'off' ? 'Take off' : 'Equip'}</small><b>${esc(itemOf(id).name)}</b><em>${esc(statLine(id))}</em>${act === 'on' ? `${diffLine(id, cur)}<p>${esc(itemOf(id).txt)}</p>` : ''}</span>${S.inv[id] > 1 && act === 'on' ? `<i class="pill">x${S.inv[id]}</i>` : ''}</button>`; };
    pane.innerHTML = `<h4><button class="mini" data-k="gb" data-act="back">‹ ${esc(label)}</button></h4><div class="rows">${cur ? row(cur, 'off') : ''}${ids.map((id) => row(id, 'on')).join('')}</div>
      ${ids.length ? '' : '<p class="note">Nothing spare for this slot yet. Shops, fights and the streets have more.</p>'}`;
    on(pane, '[data-act]', (b) => {
      if (b.dataset.act === 'on') { equip(who, slot, b.dataset.id); sfx('up'); toast(`${esc(whoName(who))} equips the <b>${esc(itemOf(b.dataset.id).name)}</b>.`, 2200); }
      else if (b.dataset.act === 'off') { equip(who, slot, null); sfx('blip'); }
      else sfx('blip');
      DK.slot = null; DK.focus = 'g-' + slot; renderDeck();
    });
  }
  function skillsPane(pane, who) {
    const L = learned(who), defs = skillDefs(who), pts = ptsOf(who), can = pending(who);
    const tile = (id, sig) => {
      const k = defs[id], have = sig || L[id], open = !have && canLearn(id, who);
      const state = have ? 'have' : open ? (pts && !B ? 'can' : 'open') : 'locked';
      const need = sig ? 'Sworn' : have ? 'Learned' : open ? (pts ? 'Learn' : 'No points') : S.lvl < k.lvl ? `Lv ${k.lvl}` : `Needs ${k.req ? defs[k.req].name : 'a Weapons skill'}`;
      return `<button class="sk ${state}" data-id="${id}" data-k="k-${id}"><b>${esc(k.name)}</b><small>${k.passive ? 'Passive' : k.allSp ? `all SP · min ${k.min}` : `${k.sp} SP`}</small><i>${need}</i></button>`;
    };
    let html = `<div class="pts${can ? ' on' : ''}"><b>${pts}</b><span>skill point${pts === 1 ? '' : 's'}<small>${can ? (B ? 'Spend them after the fight.' : 'Tap a glowing skill to learn it.') : pts ? 'Nothing new to learn at this level.' : 'One more every level.'}</small></span></div>`;
    if (who === 'hero' && skillsLocked()) html += '<p class="note">Your oath skills stay locked until you swear an oath. Passive skills work right away.</p>';
    if (isMate(who)) html += `<h4>Oath skills</h4><div class="sks">${AL(who).skills.map((id) => tile(id, true)).join('')}</div>`;
    let branch = null;
    treeOf(who).forEach((id) => {
      const b = defs[id].branch;
      if (b !== branch) { html += `${branch ? '</div>' : ''}<h4>${esc(b)}</h4><div class="sks">`; branch = b; }
      html += tile(id);
    });
    pane.innerHTML = html + (branch ? '</div>' : '');
    on(pane, '.sk', (b) => skillCard(b.dataset.id, who));
  }
  // a card about one skill: what it does and what it takes, before anything else happens
  async function skillCard(id, who = 'hero') {
    const k = skillDefs(who)[id], sig = isMate(who) && AL(who).skills.includes(id), have = sig || learned(who)[id], pts = ptsOf(who);
    const open = !have && canLearn(id, who), can = open && pts > 0 && !B, defs = skillDefs(who);
    const need = S.lvl < k.lvl ? `reach level ${k.lvl}` : `learn ${k.req ? defs[k.req].name : 'a Weapons skill'} first`;
    const r = await popup({
      kicker: `${whoName(who)} · ${sig ? 'Oath skill' : k.branch} · ${k.passive ? 'Passive' : k.allSp ? 'Active · all SP' : 'Active · ' + k.sp + ' SP'}`, title: k.name, body: k.txt,
      foot: have ? `${isMate(who) ? AL(who).name + ' knows' : 'You know'} this one.` : can ? `Costs 1 skill point. ${pts === 1 ? 'It\'s the only one you have.' : `You have ${pts}.`}` : open && B ? 'Not in the middle of a fight.' : open ? 'No skill points right now. You earn one every level.' : `Locked: ${need}.`,
      buttons: [can ? { label: 'Learn', primary: true, value: 'learn' } : null, { label: can ? 'Not now' : 'Close', value: null }].filter(Boolean),
      stamp: can ? 'Learned!' : null,
    });
    if (r === 'learn') {
      if (isMate(who)) { const a = idOf(who); S.askills = S.askills || {}; (S.askills[a] = S.askills[a] || {})[id] = 1; if (k.passive && k.passive.maxHp) S[who].hp += k.passive.maxHp; }
      else { S.skills[id] = 1; S.pts--; if (k.passive && k.passive.maxHp) S.hp += k.passive.maxHp; }
      sfx('up'); drawHud(); save();
    }
    DK.focus = 'k-' + id; renderDeck();
  }
  // the backpack: the party's bars on top, so you see what an item did
  function itemsView(body) {
    const its = Object.entries(S.items).filter(([, n]) => n > 0);
    const useless = (u, who) => (!u.hp || hpOf(who) >= statOf(who, 'maxHp')) && (!u.sp || spNow(who) >= statOf(who, 'maxSp'));
    body.innerHTML = `<div class="mini-party">${party().map((who) => `<div><b>${esc(whoName(who))}</b>${meter('HP', hpOf(who), statOf(who, 'maxHp'), 'var(--hp)')}${meter('SP', spNow(who), statOf(who, 'maxSp'), 'var(--sp)')}</div>`).join('')}</div>
      <div class="rows">${its.map(([k, n]) => { const it = D.ITEMS[k], ok = !it.battle && !B; return `<div class="row2 item"><span class="tx"><b>${esc(it.name)} <i class="pill">x${n}</i></b><p>${esc(it.txt)}</p></span>
        <span class="use">${ok ? party().map((w) => `<button data-item="${k}" data-who="${w}" data-k="u-${k}-${w}" ${useless(it.use, w) ? 'disabled' : ''}>${party().length > 1 ? esc(whoName(w)) : 'Use'}</button>`).join('') : `<em>${it.battle ? 'In fights' : 'From the fight menu'}</em>`}</span></div>`; }).join('') || '<p class="note">The backpack is empty.</p>'}</div>`;
    on(body, '[data-item]', (b) => useItem(b.dataset.item, b.dataset.who));
  }
  function useItem(k, who = 'hero') {
    const u = D.ITEMS[k].use, me = mate(who);
    S.items[k]--;
    if (u.hp) me.hp = Math.min(statOf(who, 'maxHp'), me.hp + healed(who, u.hp));
    if (u.sp) me.sp = Math.min(statOf(who, 'maxSp'), me.sp + u.sp);
    sfx('up'); drawHud(); save(); renderDeck();
  }
  // ------------------------------------------------------------------ journal and codex
  // what to do next, the chapters so far, and the numbers; then the codex: terms, enemy
  // notes and people, each unlocked when the story gets there (js/codex.js)
  const CX = PV.codex, prog = () => CX.prog(S);
  function metFoe(id) { const d = (S.dex[id] = S.dex[id] || { won: 0 }); return d; }
  const termsOn = () => CX.TERMS.filter((t) => CX.reached(S, t[3]));
  const peopleOn = () => CX.PEOPLE.filter((p) => CX.reached(S, p.at));
  const foesOn = () => Object.keys(CX.ENEMIES).filter((id) => S.dex[id]);
  const cxKeys = () => termsOn().map((t) => 't:' + t[0]).concat(peopleOn().map((p) => 'p:' + p.id), foesOn().map((id) => 'e:' + id));
  const unread = () => cxKeys().filter((k) => !S.cdx[k]);
  // a note when something new is in the codex (not for saves from before it: those start quietly)
  function codexCheck() {
    if (!S || !S.dex) return;
    const keys = cxKeys();
    if (!S.cdxAnn) { S.cdxAnn = {}; keys.forEach((k) => (S.cdxAnn[k] = 1)); return; }
    const fresh = keys.filter((k) => !S.cdxAnn[k] && !k.startsWith('e:'));
    if (!fresh.length) return;
    fresh.forEach((k) => (S.cdxAnn[k] = 1));
    const names = fresh.map((k) => (k.startsWith('t:') ? CX.TERMS.find((t) => 't:' + t[0] === k)[2] : personName(CX.PEOPLE.find((p) => 'p:' + p.id === k))));
    const people = fresh.some((k) => k.startsWith('p:'));
    setTimeout(() => toast(`<b>📖 Codex updated</b><span>${esc(names.slice(0, 4).join(', '))}${names.length > 4 ? ` and ${names.length - 4} more` : ''}</span>`, 4600,
      () => openMenu('codex', null, people && fresh.every((k) => k.startsWith('p:')) ? 'people' : 'terms')), 400);
  }
  const personName = (p) => (p.id === 'hero' ? S.name : p.id === 'sayu' ? 'Sayu' : p.id === 'grenkov' ? 'Mr. Grenkov' : p.id === 'isabella' ? 'Isabella' : p.id === 'kaz' ? 'Kaz' : p.id === 'purrsec' ? 'Purrsec' : 'Blanche');
  const val = (v) => (typeof v === 'function' ? v(S) : v);
  // play time: counted while the game is on screen
  setInterval(() => { if (S && document.visibilityState === 'visible') S.play = (S.play || 0) + 1; }, 1000);
  const hms = (t) => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;

  function objective() {
    const p = prog();
    if (S.ch >= 3) {
      const ms = S.ms || { done: [], cur: null }, m = ms.cur && MISSIONS.find((x) => x.id === ms.cur.id);
      if (S.chStep === 'barDone') return ['To be continued', 'The daemon in the Drowned Rat is gone. Chapter 3 continues soon.'];
      if (S.chStep === 'daemon2') return ['Her true form', 'The daemon in the Drowned Rat dropped her human shape. Put her down.'];
      if (S.chStep === 'daemon') return ['Mindless Violence', 'The woman by the jukebox set the whole bar on you. She\'s a daemon. Put her down.'];
      if (S.chStep === 'bar') return ['The dive bar', 'A dive bar on the east side, where the regulars have been far more violent than usual. Some say they\'re possessed. Drop in at Blanche\'s first if you need to.'];
      if (S.chStep === 'teran') return ['The dive bar', 'Geared up at Purrsec\'s. Next: the job, with Kaz.'];
      if (S.chStep === 'dealer') return ['The arms dealer', 'Kaz is taking you to his arms dealer downtown, before the teran job.'];
      if (S.chStep === 'kaz') return ['Downtown with Kaz', 'On the bus, with Mr. Grenkov\'s other student.'];
      if (S.chStep === 'partner') return ['Not alone', 'Mr. Grenkov wants you to take another exorcist along for the third mission.'];
      if (m) return [m.name, `${m.txt} ${ms.cur.n}/${m.goal} so far. Reward: $${m.reward}.`];
      if (S.chStep === 'town') return ['Visit Mr. Grenkov', 'He has missions for you at 9 Lantern Row. No phone: go and ask.'];
      if (S.chStep === 'grenkov') return ['Go to Lantern Row', 'Mr. Grenkov has missions for you.'];
      return ['Breakfast', 'Cereal, and cheap clothes.'];
    }
    if (S.ch === 2) {
      if (S.chStep === 'after') return ['Get out of there', 'The Bloated Mass is down, and the house is quiet. Time to go.'];
      if (S.chStep === 'cellar') return ['The Bloated Mass', 'A teran made of the dead, in a cellar under the backyard. Put it down.'];
      if (S.chStep === 'yard') return ['The backyard', 'The cold leads out here. Search the yard.'];
      if (S.chStep === 'spawn') return ['Where do they come from?', 'Two children lived in this house, but its eidolons keep coming. Follow the cold, and find the place they\'re tied to.'];
      if (S.chStep === 'house') { const h = S.hh || { kills: 0, clues: {} }; return ['Investigate the house', `How many eidolons, what kind, and why they're here. ${h.kills} laid to rest, ${Object.keys(h.clues).length} clues so far. No leaving until the job is done.`]; }
      if (S.chStep === 'night') return ['Tonight: the haunted house', 'Cross the city with Isabella to the abandoned house on Hollin Road.'];
      if (S.chStep === 'blanche') return ['Meet Isabella at Blanche\'s', '14 Stillwater Lane, in the commercial district. Take the bus.'];
      return ['Answer the phone', 'Someone is calling.'];
    }
    if (S.ch === 1) return [
      ['Find Mr. Grenkov', '9 Lantern Row, in Old Town. Big green door; ring twice. Tell him "Sayu Hirano sent you."'],
      ['Hear Mr. Grenkov out', 'He has a lot to say about what you saw last night.'],
      ['Hear Mr. Grenkov out', 'He has a lot to say about what you saw last night.'],
      ['Chainer Street', 'Find the exorcist working the haunted site and introduce yourself as Mr. Grenkov\'s apprentice.'],
      ['Help Isabella', 'Something is holding the eidolons at the site. Take it down together.'],
      [`Clear the site (${S.mission || 0}/6)`, 'Six eidolons are still drifting around Chainer Street. Explore and put them to rest.'],
      ['Report back', 'Go back to 9 Lantern Row with Isabella.'],
    ][Math.max(0, p - 1 + (S.chStep ? 1 : 0))] || ['Find Mr. Grenkov', '9 Lantern Row, in Old Town.'];
    return ['Get home', 'It\'s a little after midnight, and it\'s raining. Just get home.'];
  }
  const CHAPTERS = [['Prologue', 'The Messenger'], ['Chapter 1', 'Bound by an Oath'], ['Chapter 2', 'Principles'], ['Chapter 3', '· · ·']];
  function journalView(body) {
    const [goal, more] = objective(), ch = S.ch || 0;
    const rec = [['Play time', hms(S.play || 0)], ['Level', S.lvl], ['Fights won', S.wins || 0], ['Taken down', S.kos], ['Rank', rank()], ['Codex', `${termsOn().length}/${CX.TERMS.length} terms · ${foesOn().length} enemies`]];
    body.innerHTML = `<div class="jr">
      <div class="goal"><small>Current objective</small><h3>${esc(goal)}</h3><p>${esc(more)}</p></div>
      <h4>Story</h4><div class="chs">${CHAPTERS.map(([n, t], i) => i > ch ? '' : `<div class="chp${i === ch ? ' now' : ''}"><small>${n}</small><b>${t}</b><i>${i < ch ? 'Complete' : 'In progress'}</i></div>`).join('')}</div>
      <h4>Records</h4><div class="stats recs">${rec.map(([l, v]) => `<div><small>${l}</small><b>${esc(v)}</b></div>`).join('')}</div></div>`;
  }

  let spin = null; // the turning figure in a profile
  function codexView(body) {
    const sub = DK.sub in { terms: 1, enemies: 1, people: 1 } ? DK.sub : 'terms';
    const un = unread();
    const subs = [['terms', 'Terms', 't:'], ['enemies', 'Enemies', 'e:'], ['people', 'People', 'p:']];
    body.innerHTML = `<div class="cx"><nav class="subs">${subs.map(([k, l, pre]) => `<button data-cx="${k}" data-k="c-${k}" class="${sub === k ? 'on' : ''}">${l}${un.some((u) => u.startsWith(pre)) ? '<i class="dot"></i>' : ''}</button>`).join('')}</nav>
      <div class="cxb"><div class="list"></div><div class="detail"></div></div></div>`;
    on(body, '[data-cx]', (b) => { sfx('blip'); DK.sub = b.dataset.cx; DK.sel = null; renderDeck(); });
    const list = body.querySelector('.list'), det = body.querySelector('.detail');
    let items = [];
    if (sub === 'terms') {
      let g = null, html = '';
      termsOn().forEach(([id, group, name]) => {
        if (group !== g) { html += `<h4>${esc(group)}</h4>`; g = group; }
        html += `<button class="row2 ce" data-sel="${id}" data-k="ce-${id}"><span class="tx"><b>${esc(name)}</b></span>${S.cdx['t:' + id] ? '' : '<i class="pill new">new</i>'}</button>`;
      });
      list.innerHTML = html; items = termsOn().map((t) => t[0]);
    } else if (sub === 'enemies') {
      const ids = foesOn();
      list.innerHTML = `<p class="note">${ids.length} recorded</p>` + ids.map((id) => `<button class="row2 ce" data-sel="${id}" data-k="ce-${id}"><span class="ic"><canvas width="1" height="1"></canvas></span><span class="tx"><b>${esc(foeName(id))}${prIcon(D.ENEMIES[id].pr)}</b><small>${esc(CX.ENEMIES[id][0])}</small></span>${S.cdx['e:' + id] ? '' : '<i class="pill new">new</i>'}</button>`).join('');
      list.querySelectorAll('[data-sel]').forEach((b) => pixelCanvas(b.querySelector('canvas'), enemyHead(b.dataset.sel), 34));
      items = ids;
    } else {
      list.innerHTML = peopleOn().map((p) => `<button class="row2 ce" data-sel="${p.id}" data-k="ce-${p.id}"><span class="ic face"><canvas width="1" height="1"></canvas></span><span class="tx"><b>${esc(personName(p))}${prIcon(val(p.pr))}</b><small>${esc(val(p.role))}</small></span>${S.cdx['p:' + p.id] ? '' : '<i class="pill new">new</i>'}</button>`).join('');
      list.querySelectorAll('[data-sel]').forEach((b) => pixelCanvas(b.querySelector('canvas'), A.face(faceOf(b.dataset.sel), sheetFor(b.dataset.sel)), 34));
      items = peopleOn().map((p) => p.id);
    }
    if (!items.includes(DK.sel)) DK.sel = items[0] || null;
    list.querySelectorAll('[data-sel]').forEach((b) => b.classList.toggle('on', b.dataset.sel === DK.sel));
    if (DK.lscroll != null) { list.scrollTop = DK.lscroll; DK.lscroll = null; }
    on(list, '[data-sel]', (b) => { sfx('blip'); DK.sel = b.dataset.sel; DK.lscroll = list.scrollTop; renderDeck(); });
    if (!DK.sel) { det.innerHTML = '<p class="note">Nothing here yet.</p>'; return; }
    const pre = { terms: 't:', enemies: 'e:', people: 'p:' }[sub];
    S.cdx[pre + DK.sel] = 1;
    ({ terms: termCard, enemies: foeCard, people: personCard })[sub](det, DK.sel);
  }
  function termCard(det, id) {
    const [, group, name, , txt] = CX.TERMS.find((t) => t[0] === id);
    det.innerHTML = `<small class="kick">${esc(group)}</small><h2>${esc(name)}</h2><p class="lore">${esc(txt)}</p>${id === 'principles' ? prChart() : ''}`;
  }
  // a principle, and (once Isabella has explained them) what it beats and what beats it
  function prLine(p) {
    if (!S.seen.principles) return `<p class="note prl">${prIcon(p)} <b>${prName(p)}</b></p>`;
    const list = (ps) => ps.map((q) => `${prIcon(q)} ${prName(q)}`).join(', ');
    return `<p class="note prl">${prIcon(p)} <b>${prName(p)}</b> · strong against ${list(D.BEATS[p])} · weak against ${list(D.weakTo(p))}</p>`;
  }
  function prChart() {
    return `<h4>The six principles</h4><div class="prchart">${D.RING.map((p) => `<div class="prc" style="--pc:${D.PRINCIPLES[p].color}">${prIcon(p, 'big')}<div><b>${prName(p)}</b><small>${esc(D.PRINCIPLES[p].txt)}</small>
      <small>Strong against <b>${D.BEATS[p].map(prName).join(', ')}</b> · weak against <b>${D.weakTo(p).map(prName).join(', ')}</b></small></div></div>`).join('')}</div>
      <p class="note">Strong: ${Math.round(D.principleMul('kratos', 'genesis') * 100)}% damage. Weak: ${Math.round(D.principleMul('genesis', 'kratos') * 100)}%. It works both ways: what your principle is weak against hits you harder, too.</p>`;
  }
  const foeName = (id) => CX.NAMES[id] || D.ENEMIES[id].name;
  function foeCard(det, id) {
    const e = D.ENEMIES[id], d = S.dex[id], won = d.won > 0, kn = S.known[id] || {};
    const takes = ['slash', 'blunt', 'pierce'].map((t) => {
      const m = kn[t], v = m === undefined ? '?' : m > 1.05 ? 'Weak' : m < 0.95 ? 'Resists' : 'Normal';
      return `<div class="${v === 'Weak' ? 'wk' : v === 'Resists' ? 'rs' : ''}"><small>${D.TYPES[t].name}</small><b>${v}</b></div>`;
    }).join('');
    const drop = D.BOSS_LOOT[id] && itemOf(D.BOSS_LOOT[id]);
    det.innerHTML = `<div class="foe"><div class="fig${e.aura ? ' aura' : ''}"><canvas width="1" height="1"></canvas></div><div class="fx">
      <small class="kick">${esc(CX.ENEMIES[id][0])}</small><h2>${esc(foeName(id))}${prIcon(e.pr, 'big')}</h2><p class="lore">${esc(CX.ENEMIES[id][1])}</p>
      ${e.pr ? prLine(e.pr) : e.hidePr ? '<p class="note">Principle: <b>unknown</b>. Something blocks the view.</p>' : ''}
      <p class="note">${won ? `Beaten ${d.won} time${d.won > 1 ? 's' : ''}.` : id === 'possessed' ? 'Not beaten. Not that night.' : 'Not beaten yet: win a fight against one to learn more.'}</p></div></div>
      ${won ? `<h4>Stats</h4><div class="stats">${[['HP', e.hp], ['ATK', e.atk], ['DEF', e.def], ['AGI', e.agi], ['XP', e.xp], ['Cash', e.cash[1] ? `$${e.cash[0]}–${e.cash[1]}` : '—']].map(([l, v]) => `<div><small>${l}</small><b>${v}</b></div>`).join('')}</div>` : ''}
      <h4>Takes</h4><div class="stats takes">${takes}</div>
      ${e.spirit ? `<p class="note">A spirit: fists and ordinary weapons do ${Math.round(e.spirit * 100)}% damage. Consecrated steel and holy water do full.</p>` : ''}
      ${won ? `<h4>Moves</h4><div class="moves">${e.a.map(([n]) => `<div class="mv"><b>${esc(n)}</b></div>`).concat(e.big ? [`<div class="mv"><b>${esc(e.big[0])}</b><small>after a wind-up</small></div>`] : []).join('')}</div>
      ${drop ? `<p class="note">Drops: <b>${esc(drop.name)}</b></p>` : ''}` : ''}`;
    pixelCanvas(det.querySelector('.fig canvas'), A.enemy(id), 230);
  }
  const PSHEET = { hero: 'hero', sayu: 'aoife', grenkov: 'grenkov', isabella: 'isabella', blanche: 'blanche', kaz: 'kaz', purrsec: 'purrsec' };
  const sheetFor = (id) => PSHEET[id];
  const faceOf = (id) => ({ hero: 'smile', sayu: 'smile', grenkov: 'grin', isabella: 'calm', blanche: 'smile', kaz: 'grin', purrsec: 'grin' })[id];
  const facesOf = (sheet) => Object.keys(A.img).filter((k) => k.startsWith(sheet + '_face_')).map((k) => k.slice(sheet.length + 6));
  // the figure turning in place: front, three-quarter, side, back, and the mirror of each on the way round
  function turnFrames(sheet) {
    const g = (p) => A.hero(p, sheet);
    return [g('front'), g('standard'), g('side'), g('back'), A.flip(g('side')), A.flip(g('standard'))];
  }
  function personCard(det, id) {
    const p = CX.PEOPLE.find((q) => q.id === id), sh = sheetFor(id), pr = prog();
    const facts = [['Role', val(p.role)], ...p.facts.map(([l, v]) => [l, val(v)]), ['Oath', val(p.oath)]], ppr = val(p.pr);
    det.innerHTML = `<div class="who"><div class="por"><canvas width="1" height="1"></canvas></div>
        <div class="turn"><canvas width="1" height="1"></canvas><div class="spin"><button data-k="sp-l" data-d="-1" aria-label="Turn left">‹</button><button data-k="sp-r" data-d="1" aria-label="Turn right">›</button></div></div></div>
      <h2>${esc(personName(p))}${prIcon(ppr, 'big')}</h2><div class="facts">${facts.map(([l, v]) => `<div><small>${esc(l)}</small><b>${esc(v)}</b></div>`).join('')}${ppr ? `<div><small>Principle</small><b>${prIcon(ppr)} ${prName(ppr)}</b></div>` : id === 'hero' && S.seen.principles ? `<div><small>Principle</small><b>None: no oath yet</b></div>` : ''}</div>
      ${p.bio.filter(([at]) => (typeof at === 'function' ? at(S) : pr >= at)).map(([, t]) => `<p class="lore">${esc(val(t))}</p>`).join('')}
      <h4>Expressions</h4><div class="faces">${facesOf(sh).map(() => '<canvas width="1" height="1"></canvas>').join('')}</div>`;
    const H = window.innerHeight < 520 ? 150 : 210; // short phone screens get a smaller figure
    det.querySelectorAll('.faces canvas').forEach((c, i) => pixelCanvas(c, A.face(facesOf(sh)[i], sh), 64));
    if (!A.img[sh + '_portrait']) { // faces only (Purrsec): one big face, nothing to turn
      pixelCanvas(det.querySelector('.por canvas'), A.face(faceOf(id), sh), Math.round(H * 0.8));
      det.querySelector('.turn').remove(); return;
    }
    pixelCanvas(det.querySelector('.por canvas'), A.hero('portrait', sh), H);
    det.querySelector('.turn').style.height = H + 16 + 'px';
    const fr = turnFrames(sh), cv = det.querySelector('.turn canvas');
    const dpr = window.devicePixelRatio || 1, mh = Math.max(...fr.map((f) => f.height)), mw = Math.max(...fr.map((f) => f.width));
    const k = (H * dpr) / mh;
    cv.width = Math.round(mw * k); cv.height = Math.round(H * dpr); cv.style.width = cv.width / dpr + 'px'; cv.style.height = H + 'px';
    let i = 0, auto = true;
    const draw = () => {
      const f = fr[((i % 6) + 6) % 6], x = cv.getContext('2d');
      x.clearRect(0, 0, cv.width, cv.height); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(f, (cv.width - f.width * k) / 2, cv.height - f.height * k, f.width * k, f.height * k);
    };
    draw();
    spin = setInterval(() => { if (auto && document.contains(cv)) { i++; draw(); } }, 600);
    det.querySelectorAll('.spin button').forEach((b) => b.addEventListener('click', () => { auto = false; i += +b.dataset.d; sfx('blip'); draw(); }));
    cv.addEventListener('click', () => { auto = !auto; });
  }

  // options: sound, speed, fullscreen; and the way out
  const MUSIC = [[0, 'Off'], [0.35, 'Low'], [0.6, 'Medium'], [1, 'High']];
  const SPEEDS = [[1, 'Normal'], [1.5, 'Fast'], [2.5, 'Fastest']], TEXTS = [[1, 'Normal'], [2, 'Fast'], [3, 'Instant']];
  const cyc = (list, v) => list[(list.findIndex(([x]) => x === v) + 1) % list.length][0];
  const optName = (list, v) => (list.find(([x]) => x === v) || list[0])[1];
  const optRows = () => [
    ['sound', 'Sound', OPT.sound ? 'On' : 'Off', () => (OPT.sound = !OPT.sound)],
    ['music', 'Music', optName(MUSIC, OPT.music), () => { OPT.music = cyc(MUSIC, OPT.music); PV.music.volume(OPT.music); musicTick(); }],
    ['haptics', 'Vibration', OPT.haptics ? 'On' : 'Off', () => { OPT.haptics = !OPT.haptics; buzz('up'); }, !navigator.vibrate],
    ['text', 'Text speed', optName(TEXTS, OPT.text), () => (OPT.text = cyc(TEXTS, OPT.text))],
    ['speed', 'Battle speed', optName(SPEEDS, OPT.speed), () => (OPT.speed = cyc(SPEEDS, OPT.speed))],
    ['full', 'Fullscreen', isFull() ? 'On' : 'Off', toggleFull, !canFull()],
  ];
  function optionsView(body) {
    const qok = quitOk && !B;
    body.innerHTML = `<div class="rows">${optRows().filter((r) => !r[4]).map(([k, l, v]) => `<button class="row2 opt" data-opt="${k}" data-k="o-${k}"><span class="tx"><b>${l}</b></span><i class="pill">${v}</i></button>`).join('')}
      ${S ? `<button class="row2 quit" data-k="quit" ${qok ? '' : 'disabled'}><span class="tx"><b>${FREE ? 'Quit' : 'Save & quit'}</b><p>${FREE ? 'Back to the title screen. Free battle saves nothing.' : qok ? `Back to the title screen. Your progress is saved in slot ${SLOT}.` : 'Only from a safe spot, not in the middle of a scene or a fight.'}</p></span></button>` : ''}</div>`;
    on(body, '[data-opt]', async (b) => { const r = optRows().find(([k]) => k === b.dataset.opt); await r[3](); saveOpt(); sfx('blip'); renderDeck(); });
    on(body, '.quit', () => { closeMenu(); if (!FREE) save(); FREE = null; S = null; title(); });
  }
  // a short note sliding down from the top: tap it to open the menu
  function toast(html, ms = 4200, go2 = null) {
    let box = $('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; document.body.append(box); }
    const t = document.createElement('button'); t.className = 'toast'; t.innerHTML = html;
    box.append(t); requestAnimationFrame(() => t.classList.add('on'));
    const go = () => { t.classList.remove('on'); setTimeout(() => t.remove(), 350); };
    t.onclick = () => { go(); if (go2) go2(); else if (S) openMenu('party', null); };
    setTimeout(go, ms);
  }
  const skillToast = () => {
    const who = party().filter(pending).map(whoName);
    if (who.length) toast(`<b>★ Skill point${who.length > 1 ? 's' : ''} to spend</b><span>${esc(who.join(' & '))} can learn something new. Tap here, or ☰ → Party.</span>`, 5600);
  };
  document.addEventListener('fullscreenchange', () => { if (deck && DK.tab === 'options') renderDeck(); });
  // keyboard in the menu: arrows move, Escape steps back, nothing reaches the game behind it.
  // M opens it from anywhere
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('.popup') || e.target.tagName === 'INPUT') return;
    if (!deck) { if ((e.key === 'm' || e.key === 'M') && S && $('#hud .mbtn')) { e.preventDefault(); e.stopImmediatePropagation(); openMenu(); } return; }
    e.stopImmediatePropagation();
    const bs = [...deck.querySelectorAll('button:not([disabled])')], i = bs.indexOf(document.activeElement);
    if (e.key === 'Escape' || e.key === 'x' || e.key === 'Backspace') { e.preventDefault(); deckBack(); }
    else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); closeMenu(); }
    else if (e.key.startsWith('Arrow')) { e.preventDefault(); const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1; bs[(i + d + bs.length) % bs.length].focus(); }
    else if (e.key === 'z' && i >= 0) { e.preventDefault(); bs[i].click(); }
  }, true);

  // ------------------------------------------------------------------ music (js/music.js)
  // what's on screen picks the track: fights (bosses, spirits), the haunted house, the city at night, the day
  const NIGHT_ART = new Set(['street', 'walk', 'reach', 'fight', 'city', 'ghosts', 'sit', 'home', 'splash']);
  const EERIE = new Set(['leave', 'nightcity', 'hhouse', 'hinside', 'photo', 'yard', 'trapdoor', 'cellar', 'cellar_dark', 'shed']);
  function pickTrack() {
    if (!S) return 'title';
    if (B) return B.foes.some((f) => f.boss && f.hp > 0) ? 'boss' : B.foes.some((f) => f.spirit) ? 'ghost' : 'battle';
    if (['house', 'yard', 'cellar'].includes(view.scene) || EERIE.has(view.art)) return 'eerie';
    if (NIGHT_ART.has(view.art) || !S.ch) return 'title';
    return 'calm';
  }
  function musicTick() {
    if (!actx || actx.state !== 'running') return;
    PV.music.volume(OPT.music);
    PV.music.play(actx, OPT.music > 0 ? pickTrack() : null);
  }
  setInterval(musicTick, 500);
  // sound can only start from a tap or a key: the first one wakes it up
  const wakeAudio = () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { /* no audio */ } };
  document.addEventListener('keydown', wakeAudio, { passive: true });

  // ------------------------------------------------------------------ phone comforts
  // keep the screen awake while playing; let go when the tab is hidden
  let lock = null;
  async function wake() { try { if ('wakeLock' in navigator && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => (lock = null)); } } catch (e) { /* not allowed */ } }
  document.addEventListener('pointerdown', () => {
    wake();
    wakeAudio(); // iOS: audio only starts from a touch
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
  scr.innerHTML = loaderHTML(); spinLoader(scr.querySelector('.loader'));
  const t0 = performance.now();
  A.load((d, n) => { const p = $('#prog'); if (p) p.textContent = Math.round((d / n) * 100) + '%'; })
    .then(() => sleep(Math.max(0, 2200 - (performance.now() - t0))))
    .then(title);
}
