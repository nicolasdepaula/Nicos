// ============================================================
//  SUPER RANDOM — game logic
// ============================================================
{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const art = n => /^([A-Z]|the |your |a )/.test(n) ? n : 'the ' + n;
const fill = (s, n) => s.replace(/\{T\}/g, cap(art(n))).replace(/\{t\}/g, art(n));
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const VILLAINS = false;          // villain jobs are switched off for now
const NEED = [0, 3, 4, 4];       // acts needed per level (level 3 then unlocks the boss)
const TIME = 35, BOSS_TIME = 50;
const FLIP = { cat: 1, lion: 1, dog: 1, raccoon: 1, bird: 1, goose: 1, gull: 1, croc: 1, cow: 1, pigeons: 1 };

// ---------------- sound ----------------
const SET_DEF = { muted: false, vol: 0.8, sfx: true, music: true, mvol: 0.5, shake: true, flash: true, timer: 'normal', tips: true, big: false };
const SET = Object.assign({}, SET_DEF, (() => { try { return JSON.parse(localStorage.getItem('sr-settings')) || {}; } catch (e) { return {}; } })());
function saveSettings() { try { localStorage.setItem('sr-settings', JSON.stringify(SET)); } catch (e) { } applySettings(); if (typeof MUS !== 'undefined' && MUS.gain) musicBus(); }
let AC = null;
function audio() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { } return AC; }
function tone(f, d, type = 'square', vol = 0.06, slide = 0, delay = 0, music = false) {
  if (SET.muted || (music ? !SET.music : !SET.sfx)) return;
  vol *= SET.vol * (music ? SET.mvol : 1);
  if (vol <= 0) return;
  try {
    if (!audio()) return;
    const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + d);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
    o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + d + 0.02);
  } catch (e) { }
}
const SFX = {
  click: () => tone(660, 0.05),
  zap: () => tone(900, 0.18, 'sawtooth', 0.05, 180),
  nope: () => { tone(220, 0.12, 'square', 0.05); tone(160, 0.2, 'square', 0.05, 0, 0.12); },
  oops: () => tone(500, 0.3, 'triangle', 0.07, 90),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, 'square', 0.05, 0, i * 0.09)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, 0, i * 0.16)),
  tick: () => tone(1200, 0.02, 'square', 0.03),
  lvl: () => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.12, 'square', 0.05, 0, i * 0.07)),
  boss: () => tone(120, 0.5, 'sawtooth', 0.08, 60),
  fx: e => { const i = EFFECT_KEYS.indexOf(e); tone(180 + (i % 10) * 70, 0.2, ['square', 'sawtooth', 'triangle'][i % 3], 0.05, 90 + (i % 7) * 60); },
  boom: () => { tone(90, 0.6, 'sawtooth', 0.1, 30); tone(60, 0.5, 'square', 0.06, 25, 0.05); },
  whoosh: () => tone(300, 0.4, 'triangle', 0.06, 1200),
};
// ---------------- music: a tiny chiptune tracker ----------------
// Melodies are written on an 8th-note grid ('-' holds, '.' rests). Chords drive the bass and arpeggio.
const SONGS = {
  menu: { bpm: 122, swing: 0, drums: 'pop', chords: 'C Am F G C Am F|G C',
    mel: 'E5 G5 C6 - B5 G5 E5 G5 | A5 - G5 E5 C5 E5 A5 G5 | F5 A5 C6 - A5 F5 C6 A5 | G5 - B5 D6 - B5 G5 F5 | E5 G5 C6 - E6 D6 C6 B5 | A5 C6 E6 - D6 C6 A5 G5 | F5 A5 C6 A5 G5 B5 D6 B5 | C6 - G5 E5 C5 - . .' },
  play: { bpm: 144, swing: 0, drums: 'drive', chords: 'Dm Bb C A Dm Bb Gm A',
    mel: 'D5 . F5 A5 . F5 D5 . | D5 . F5 Bb5 - A5 F5 . | E5 . G5 C6 - G5 E5 G5 | A5 - C#6 - E6 - C#6 A5 | D6 - A5 F5 D5 F5 A5 D6 | C6 Bb5 A5 F5 D5 F5 Bb5 - | G5 Bb5 D6 Bb5 G5 A5 Bb5 C6 | C#6 - A5 - E5 - . .' },
  boss: { bpm: 162, swing: 0, drums: 'boss', chords: 'Am Am F E Am Am G E',
    mel: 'A4 A4 C5 A4 E5 A4 D5 C5 | A4 A4 C5 A4 G5 F5 E5 D5 | F5 - E5 - C5 - A4 - | E5 G#5 B5 G#5 E5 - D5 - | A5 - A5 G5 A5 - C6 B5 | A5 G5 E5 C5 A4 - . A4 | G5 - D5 - B4 - G4 - | E5 - G#5 - B5 - E6 -' },
  inter: { bpm: 108, swing: 0.18, drums: 'tiptoe', chords: 'F G Em Am Dm G C C',
    mel: 'A5 . C6 . A5 . F5 G5 | B5 . D6 . B5 . G5 A5 | G5 . B5 . E6 - D6 B5 | C6 - A5 - E5 - . . | F5 A5 D6 A5 F5 A5 D6 E6 | D6 B5 G5 B5 D6 - . . | E6 D6 C6 G5 E5 G5 C6 E6 | C6 - . . G5 . C5 .' },
};
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
const NOTE_I = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midiOf = n => { const m = n.match(/^([A-G])([#b]?)(\d)$/); return m ? 12 * (+m[3] + 1) + NOTE_I[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : null; };
const chordOf = n => { const m = n.match(/^([A-G][#b]?)(m?)$/); const r = midiOf(m[1] + '3'); return [r, r + (m[2] ? 3 : 4), r + 7]; };
function compile(sg) {
  const mel = sg.mel.split('|').map(b => b.trim().split(/\s+/)).flat();
  const chords = sg.chords.split(/\s+/).map(c => c.split('|').map(chordOf));
  return Object.assign({}, sg, { melN: mel, chordN: chords, bars: chords.length });
}
const MUS = { track: null, song: null, step: 0, next: 0, timer: null, gain: null, noise: null, pulse: null };
function musicBus() {
  if (!audio()) return null;
  if (!MUS.gain) {
    MUS.gain = AC.createGain(); MUS.gain.connect(AC.destination);
    const len = AC.sampleRate * 0.5, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; MUS.noise = buf;
    const n = 32, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25); MUS.pulse = AC.createPeriodicWave(re, im);
  }
  MUS.gain.gain.setTargetAtTime(SET.muted || !SET.music ? 0 : SET.vol * SET.mvol * 0.9, AC.currentTime, 0.05);
  return MUS.gain;
}
function voice(t, freq, dur, type, vol, opt = {}) {
  const o = AC.createOscillator(), g = AC.createGain();
  if (type === 'pulse') o.setPeriodicWave(MUS.pulse); else o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (opt.slide) o.frequency.exponentialRampToValueAtTime(opt.slide, t + dur);
  if (opt.vib) { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 6; lg.gain.value = freq * 0.012; l.connect(lg); lg.connect(o.frequency); l.start(t + 0.08); l.stop(t + dur + 0.05); }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.setValueAtTime(vol, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(MUS.gain); o.start(t); o.stop(t + dur + 0.02);
}
function drum(t, kind) {
  if (kind === 'kick') { voice(t, 150, 0.18, 'sine', 0.5, { slide: 40 }); return; }
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = MUS.noise;
  f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 7000 : 1800;
  const d = kind === 'hat' ? 0.04 : 0.14, v = kind === 'hat' ? 0.06 : 0.22;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f); f.connect(g); g.connect(MUS.gain); s.start(t); s.stop(t + d + 0.02);
  if (kind === 'snare') voice(t, 220, 0.08, 'triangle', 0.12, { slide: 120 });
}
const DRUMS = {
  pop: { kick: [0, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
  drive: { kick: [0, 6, 8, 14], snare: [4, 12], hat: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14] },
  boss: { kick: [0, 4, 8, 12, 14], snare: [4, 12, 15], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] },
  tiptoe: { kick: [0, 10], snare: [6, 14], hat: [0, 4, 8, 12] },
};
function scheduleStep(sg, st, t) {
  const bar = Math.floor(st / 16) % sg.bars, s16 = st % 16, ch = sg.chordN[bar], chord = ch.length > 1 && s16 >= 8 ? ch[1] : ch[0];
  const dr = DRUMS[sg.drums];
  if (dr.kick.includes(s16)) drum(t, 'kick'); if (dr.snare.includes(s16)) drum(t, 'snare'); if (dr.hat.includes(s16)) drum(t, 'hat');
  const sixteenth = 60 / sg.bpm / 4;
  // bass: bouncy octaves on 8ths
  if (s16 % 2 === 0) { const r = chord[0] - 12 + ((s16 / 2) % 2 ? 12 : 0) + (sg.drums === 'pop' && s16 % 8 === 4 ? 7 - 12 : 0); voice(t, mf(r), sixteenth * 1.8, 'triangle', 0.2); }
  // arpeggio: quiet 16ths of the chord
  if (sg.drums !== 'boss' || s16 % 2) voice(t, mf(chord[s16 % 3] + 12 + (s16 % 6 > 2 ? 12 : 0)), sixteenth * 0.9, 'pulse', 0.035);
  // melody on the 8th grid
  if (s16 % 2 === 0) {
    const i = (bar * 8 + s16 / 2) % sg.melN.length, tok = sg.melN[i];
    if (tok !== '.' && tok !== '-') {
      let len = 1; while (sg.melN[(i + len) % sg.melN.length] === '-' && len < 8) len++;
      const f = mf(midiOf(tok)); voice(t, f, sixteenth * 2 * len * 0.95, 'square', 0.07, { vib: len > 1 }); voice(t, f * 1.004, sixteenth * 2 * len * 0.95, 'pulse', 0.03);
    }
  }
}
function musicTick() {
  if (!MUS.song || !AC) return;
  const sg = MUS.song, sixteenth = 60 / sg.bpm / 4;
  if (MUS.next < AC.currentTime - 0.2) MUS.next = AC.currentTime + 0.05;
  while (MUS.next < AC.currentTime + 0.12) {
    const sw = MUS.step % 2 ? sixteenth * sg.swing : 0;
    if (!SET.muted && SET.music && !document.hidden) scheduleStep(sg, MUS.step, MUS.next + sw);
    MUS.next += sixteenth; MUS.step++;
  }
}
function playMusic(name) {
  if (MUS.track === name && MUS.timer) { musicBus(); return; }
  MUS.track = name; MUS.song = SONGS[name] ? compile(SONGS[name]) : null; MUS.step = 0;
  if (!musicBus()) return;
  MUS.next = AC.currentTime + 0.08;
  if (!MUS.timer) MUS.timer = setInterval(musicTick, 30);
}
// ---------------- state ----------------
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
function randomLook() {
  return {
    fig: rnd(OPT.fig), body: rnd(OPT.body), hair: rnd(OPT.hair), hairC: rnd(OPT.hairC.slice(0, 6)), eye: rnd(OPT.eye), skin: rnd(OPT.skin.slice(0, 6)),
    shirt: rnd(OPT.shirt), pants: rnd(OPT.pants), mask: 'none', outfit: 'civ', cos: randomCostume(),
  };
}
function randomCostume() {
  const c1 = rnd(OPT.costumeC); let c2 = rnd(OPT.costumeC); if (c2 === c1) c2 = '#f5c400';
  return { suit: 'spandex', c1, c2, cape: rnd(['short', 'long', 'tattered']), capeC: c2, briefs: true, briefsC: c2, belt: 'utility', emblem: rnd(OPT.emblem.slice(0, 6)), mask: 'domino', maskC: c2, extra: 'none' };
}
let G;
function saveGame() {
  if (!G || !G.powers.length) return;
  if (G.lives <= 0) { try { localStorage.removeItem('sr-save'); } catch (e) { } return; }
  store.set('sr-save', Object.assign({}, G, { done: [...G.done], combos: [...G.combos], hints: [...G.hints], lastIt: null, v: 1 }));
}
function loadGame() {
  const d = store.get('sr-save'); if (!d || d.v !== 1 || !d.powers || !d.powers.length || d.lives <= 0) return null;
  d.done = new Set(d.done || []); d.combos = new Set(d.combos || []); d.hints = new Set(d.hints || []); return d;
}
function newGame() {
  const saved = store.get('sr-look');
  G = { look: saved || randomLook(), level: 1, lvActs: 0, hero: 0, villain: 0, powers: [], collateral: 0, evil: 0, fails: 0, done: new Set(), bossReady: false, endless: false, reroll: 1, lives: 3, deaths: 0, combos: new Set(), hints: new Set(), bonusT: 0, inters: 0 };
  if (!G.look.fig) G.look.fig = rnd(OPT.fig);
  G.look.outfit = 'civ';
}

// ---------------- screens ----------------
let screen = '';
function show(id) {
  screen = id;
  $$('.screen').forEach(s => s.hidden = s.id !== 's-' + id);
  $('#top').hidden = id === 'title' || id === 'play';
  document.body.classList.toggle('playing', id === 'play');
  updateTop();
  window.scrollTo(0, 0);
  playMusic(id === 'play' ? (S && S.ev.boss ? 'boss' : 'play') : id === 'inter' ? 'inter' : 'menu');
  if (id === 'play') { requestAnimationFrame(fitStage); maybeRotateHint(); }
  if (id === 'title') refreshTitle();
}
function updateTop() {
  if (!G) return;
  $('#t-level').textContent = 'Level ' + G.level;
  const need = NEED[G.level] || 1;
  $('#t-xp').style.width = (G.bossReady ? 100 : Math.min(100, (G.lvActs / need) * 100)) + '%';
  $('#t-xpl').textContent = G.bossReady ? 'BOSS UNLOCKED' : G.endless ? 'Endless mode' : `${G.lvActs}/${need} acts`;
  const tot = G.hero + G.villain, a = tot ? (G.hero - G.villain) / tot : 0;
  $('#t-align i').style.left = (50 - a * 50) + '%';
  const rk = rankOf(G.hero, G.villain); $('#t-alabel').textContent = rk.n; $('#t-alabel').className = 'rank r' + rk.side;
  const hearts = [0, 1, 2, 3, 4].slice(0, Math.max(3, G.lives)).map(i => `<i class="${i < G.lives ? 'on' : ''}"></i>`).join('');
  $('#t-lives').innerHTML = '<span>Lives</span>' + hearts; $('#p-lives').innerHTML = hearts;
}
function alignTitle() { return rankOf(G.hero, G.villain).n; }

// ---------------- preview canvases ----------------
const previews = [];
function makePreview(cv, getLook, opts = {}) { const c = cv.getContext('2d'); previews.push({ cv, c, getLook, opts }); }
function drawPreviews(t) {
  for (const p of previews) {
    if (!p.cv.offsetParent) continue;
    const c = p.c, w = p.cv.width, h = p.cv.height;
    c.clearRect(0, 0, w, h);
    c.fillStyle = p.opts.bg || '#2b2050'; c.fillRect(0, 0, w, h);
    c.fillStyle = shade(p.opts.bg || '#2b2050', -0.25); c.fillRect(0, h - 5, w, 5);
    const L = p.getLook(); drawSprite(c, A => drawChar(A, L, { t, pose: p.opts.pose || 'idle' }), Math.floor(w / 2), h - 5 + (Math.sin(t * 3) > 0.6 ? -1 : 0));
  }
}

// ---------------- wardrobe ----------------
let wardTab = 'you', wardNext = null;
function openWardrobe(next, tab) { wardNext = next; wardTab = tab || 'you'; renderWardrobe(); show('ward'); }
function renderWardrobe() {
  const L = G.look, locked = G.level < 2;
  $('#w-tabs').innerHTML = [['you', 'Body'], ['civ', 'Civilian clothes'], ['cos', locked ? 'Costume (level 2)' : 'Costume']]
    .map(([k, n]) => `<button class="tab ${wardTab === k ? 'on' : ''}" data-tab="${k}" ${k === 'cos' && locked ? 'disabled' : ''}>${n}</button>`).join('');
  const rows = [];
  const cyc = (label, key, list, obj = L) => rows.push(`<div class="row"><span>${label}</span><div class="cyc"><button data-cyc="${key}" data-d="-1" data-o="${obj === L ? 'L' : 'C'}" aria-label="Previous ${label}">&lt;</button><b>${esc(LABEL[obj[key]] || cap(String(obj[key])))}</b><button data-cyc="${key}" data-d="1" data-o="${obj === L ? 'L' : 'C'}" aria-label="Next ${label}">&gt;</button></div></div>`);
  const sw = (label, key, list, obj = L) => rows.push(`<div class="row"><span>${label}</span><div class="sw">${list.map(c => `<button style="background:${c}" class="${obj[key] === c ? 'on' : ''}" data-sw="${key}" data-c="${c}" data-o="${obj === L ? 'L' : 'C'}" aria-label="${label} ${c}"></button>`).join('')}</div></div>`);
  if (wardTab === 'you') {
    cyc('Figure', 'fig'); cyc('Body type', 'body'); cyc('Hair', 'hair'); sw('Hair colour', 'hairC', OPT.hairC); sw('Eye colour', 'eye', OPT.eye); sw('Skin colour', 'skin', OPT.skin);
  } else if (wardTab === 'civ') {
    sw('Shirt', 'shirt', OPT.shirt); sw('Trousers', 'pants', OPT.pants);
    rows.push(`<div class="row"><span>Disguise</span><div class="cyc"><b>${esc(LABEL[L.mask] || 'None')}</b></div></div>
      <div class="row btns"><button class="btn" data-act="rollmask">Grab a random mask</button><button class="btn ghost" data-act="nomask">Take it off</button></div>`);
  } else {
    const C = L.cos;
    rows.push(`<div class="row"><span>Wear</span><div class="seg"><button class="${L.outfit === 'civ' ? 'on' : ''}" data-act="wearciv">Civilian</button><button class="${L.outfit === 'costume' ? 'on' : ''}" data-act="wearcos">Costume</button></div></div>`);
    cyc('Suit', 'suit', OPT.suit, C); sw('Main colour', 'c1', OPT.costumeC, C); sw('Accent colour', 'c2', OPT.costumeC, C);
    cyc('Cape', 'cape', OPT.cape, C); if (C.cape !== 'none') sw('Cape colour', 'capeC', OPT.costumeC, C);
    rows.push(`<div class="row"><span>Briefs over tights</span><div class="seg"><button class="${C.briefs ? 'on' : ''}" data-act="briefs1">Yes, obviously</button><button class="${!C.briefs ? 'on' : ''}" data-act="briefs0">No</button></div></div>`);
    if (C.briefs) sw('Briefs colour', 'briefsC', OPT.costumeC, C);
    cyc('Belt', 'belt', OPT.belt, C); cyc('Chest emblem', 'emblem', OPT.emblem, C); cyc('Mask', 'mask', OPT.cosMask, C);
    if (['domino', 'cowl', 'helmet', 'bandana', 'lucha'].includes(C.mask)) sw('Mask colour', 'maskC', OPT.costumeC, C);
    cyc('Extra', 'extra', OPT.extra, C);
    rows.push(`<div class="row btns"><button class="btn ghost" data-act="randcos">Randomize costume</button></div>`);
  }
  $('#w-rows').innerHTML = rows.join('');
  $('#w-note').textContent = G.level < 2 ? 'Beginners wear civilian clothes. A costume unlocks at level 2.' : (L.outfit === 'costume' ? 'Looking super.' : 'Your costume is ready in the Costume tab.');
  $('#w-done').textContent = wardNext === 'roll' ? 'Get my superpower' : 'Done';
}
const OPTKEY = { fig: 'fig', body: 'body', hair: 'hair', suit: 'suit', cape: 'cape', belt: 'belt', emblem: 'emblem', mask: 'cosMask', extra: 'extra' };
function wardClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  const L = G.look; SFX.click();
  if (b.dataset.tab) { wardTab = b.dataset.tab; if (wardTab === 'cos' && L.outfit === 'civ') L.outfit = 'costume'; }
  else if (b.dataset.cyc) {
    const obj = b.dataset.o === 'L' ? L : L.cos, k = b.dataset.cyc, list = OPT[OPTKEY[k]];
    obj[k] = list[(list.indexOf(obj[k]) + (+b.dataset.d) + list.length) % list.length];
    if (b.dataset.o === 'C') L.outfit = 'costume';
  } else if (b.dataset.sw) { (b.dataset.o === 'L' ? L : L.cos)[b.dataset.sw] = b.dataset.c; if (b.dataset.o === 'C') L.outfit = 'costume'; }
  else {
    const a = b.dataset.act;
    if (a === 'rollmask') { let m; do m = rnd(OPT.civMask.slice(1)); while (m === L.mask); L.mask = m; }
    if (a === 'nomask') L.mask = 'none';
    if (a === 'wearciv') L.outfit = 'civ';
    if (a === 'wearcos') L.outfit = 'costume';
    if (a === 'briefs1') L.cos.briefs = true;
    if (a === 'briefs0') L.cos.briefs = false;
    if (a === 'randcos') { L.cos = randomCostume(); L.cos.suit = rnd(OPT.suit); L.cos.mask = rnd(OPT.cosMask); L.cos.extra = rnd(OPT.extra); L.cos.belt = rnd(OPT.belt); L.cos.briefs = Math.random() < 0.7; L.outfit = 'costume'; }
  }
  store.set('sr-look', L);
  renderWardrobe();
}

// ---------------- power roll ----------------
let rollTimer = null;
function openRoll(title) {
  $('#r-title').textContent = title;
  $('#r-card').hidden = true; $('#r-btns').hidden = true;
  show('roll'); spin();
}
function spin() {
  const owned = new Set(G.powers);
  let pick; do pick = Math.floor(Math.random() * POWERS.length); while (owned.has(pick));
  const reel = $('#r-reel'); let n = 0, delay = 40;
  clearTimeout(rollTimer);
  $('#r-card').hidden = true; $('#r-btns').hidden = true;
  const step = () => {
    reel.textContent = POWERS[Math.floor(Math.random() * POWERS.length)].n; SFX.tick(); n++;
    delay *= 1.12;
    if (delay < 380) rollTimer = setTimeout(step, delay);
    else { reel.textContent = POWERS[pick].n; G.pending = pick; SFX.lvl(); revealPower(pick); }
  };
  step();
}
function chips(p) { return p.e.map(e => `<i style="--c:${EFFECTS[e].c}">${EFFECTS[e].n}</i>`).join(''); }
function revealPower(i) {
  const p = POWERS[i];
  $('#r-card').innerHTML = `<h3>${esc(p.n)}</h3><p>You can ${esc(p.a)} things.</p><div class="chips">${chips(p)}</div>`;
  $('#r-card').hidden = false; $('#r-btns').hidden = false;
  $('#r-reroll').hidden = G.reroll < 1;
  $('#r-reroll').textContent = `Complain to the Power Bureau (${G.reroll} left)`;
}
function acceptPower() {
  G.powers.push(G.pending); G.pending = null; G.pendingRoll = null; SFX.click(); saveGame();
  if (G.level === 2 && !G.costumeSeen) { G.costumeSeen = true; G.look.outfit = 'costume'; openWardrobe('hub', 'cos'); $('#w-note').textContent = 'Level 2! Time to design a real costume.'; }
  else goHub();
}

// ---------------- hub ----------------
function solvable(ev) {
  const go = { k: ev.o, role: 'goal', L: LIB[ev.o] };
  const fx = new Set(G.powers.filter(i => !nicheFail(POWERS[i], go, ev.bg)).flatMap(i => POWERS[i].e).filter(e => !immuneLine(go, e)));
  const need = needOf(ev);
  if (need.some(e => fx.has(e))) return true;
  return ev.props.some(k => (LIB[k].tr || []).some(t => t.g.includes(ev.g) && t.fx.some(e => fx.has(e))));
}
function powerPairs() {
  const out = [];
  for (let i = 0; i < G.powers.length; i++) for (let j = i + 1; j < G.powers.length; j++) { const a = POWERS[G.powers[i]], b = POWERS[G.powers[j]], c = comboOf(a.e, b.e); if (c) out.push({ a, b, c }); }
  return out;
}
function renderComboList() {
  const pairs = powerPairs();
  $('#h-combos').innerHTML = !pairs.length ? (G.powers.length > 1 ? '<li class="small">None of your powers combine. Yet.</li>' : '<li class="small">Get a second power to unlock combos.</li>')
    : pairs.map(({ a, b, c }) => { const known = G.combos.has(c.k) || G.hints.has(c.k); return `<li><b>${esc(a.n)} + ${esc(b.n)}</b><span class="${known ? 'cmb' : 'small'}">${known ? '= ' + c.n : '= ??? (use one, then the other, fast)'}</span></li>`; }).join('');
}
let cards = [], scenes = [];
function pickEvent(side, exclude) {
  let pool = EVENTS.filter(e => !e.boss && (side === '*' || e.side === side) && !G.done.has(e.id) && !exclude.includes(e.id));
  if (!pool.length) { G.done = new Set(); pool = EVENTS.filter(e => !e.boss && (side === '*' || e.side === side) && !exclude.includes(e.id)); }
  const good = pool.filter(solvable);
  return rnd(good.length && Math.random() < 0.8 ? good : pool);
}
function goHub() {
  if (G.bossReady) cards = EVENTS.filter(e => e.boss && (VILLAINS || e.side === 'H'));
  else if (VILLAINS) { const a = pickEvent('H', []), b = pickEvent('V', [a.id]); cards = [a, b]; if (G.level >= 2) cards.push(pickEvent('*', [a.id, b.id])); }
  else {
    // One job, picked for you. It's remembered in the save so reloading doesn't reroll it.
    const kept = EVENTS[G.nextJob];
    const job = kept && !kept.boss && kept.side === 'H' && !G.done.has(kept.id) ? kept : pickEvent('H', []);
    G.nextJob = job.id; cards = [job];
  }
  $('#h-powers').innerHTML = G.powers.map(i => `<li><b>${esc(POWERS[i].n)}</b><div class="chips">${chips(POWERS[i])}</div></li>`).join('');
  renderComboList();
  { const rk = rankOf(G.hero, G.villain); $('#h-rank').innerHTML = `<b class="rank r${rk.side}">${esc(rk.n)}</b><span class="small">${esc(nextRank(G.hero, G.villain))}</span>`; }
  $('#h-msg').textContent = G.bossReady ? (VILLAINS ? 'The final showdown. Pick your side.' : 'The final showdown.') : VILLAINS ? 'Pick your next job.' : rnd(['The hero hotline is ringing. Your next job:', 'Dispatch has something for you:', 'No time to rest. Your next job:', 'The city needs you. Probably. Your next job:']);
  $('#h-cards').innerHTML = cards.map((e, i) => `<article class="card ${e.side === 'H' ? 'hero' : 'villain'}">
      <canvas width="256" height="144" data-thumb="${i}"></canvas>
      <div><em>${e.boss ? 'BOSS · ' : ''}${e.side === 'H' ? 'Heroic' : 'Villainous'}${isDeadly(e) ? ' <span class="skull">· Deadly</span>' : ''}</em><h3>${esc(e.t)}</h3><p>${esc(e.b)}</p>
      <button class="btn" data-go="${i}">${e.side === 'H' ? (e.boss ? 'Face the villain' : "Let's go!") : 'Do crimes'}</button></div></article>`).join('');
  scenes = cards.map(buildScene);
  G.pendingRoll = null; saveGame();
  $$('#h-cards canvas').forEach(cv => { const i = +cv.dataset.thumb; renderScene(cv.getContext('2d'), scenes[i], 0.5); });
  show('hub');
}

// ---------------- scene ----------------
function mkObj(k, x, name, role) {
  const L = LIB[k];
  return { k, L, x, y: GY + (L.y || 0), name: name || L.n, role, sc: L.sc || 1, st: {}, dx: 0, dy: 0, tdy: 0, rot: 0, shake: 0, alpha: 1 };
}
function buildScene(ev) {
  const objs = [], slots = [96, 212, 128, 240, 62];
  const gx = ev.boss ? 182 : 168;
  const goal = mkObj(ev.o, gx, ev.name, 'goal');
  if (ev.big) goal.big = 1;
  if (ev.hi) goal.y = GY - (ev.o === 'kite' ? 52 : ev.o === 'balloons' ? 30 : 40);
  const props = [...ev.props], pool = (AMBIENT[ev.bg] || []).filter(k => !props.includes(k) && k !== ev.o);
  while (props.length < 5 && pool.length) props.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  let si = 0;
  props.forEach(k => { if (k === 'tree' && ev.hi) objs.push(mkObj(k, gx, null, 'prop')); else if (si < slots.length) objs.push(mkObj(k, slots[si++], null, 'prop')); });
  objs.push(goal);
  const maps = [...(DECOR[ev.bg] || []), ...(MAP[ev.bg] || [])].map(h => ({ role: 'map', h, k: h.k, name: h.n })).sort((a, b) => a.h.w * a.h.h - b.h.w * b.h.h);
  return { ev, objs, goal, maps, bg: ev.bg, glob: {}, parts: [], fx: [], shake: 0, player: { x: 30, y: GY, pose: 'idle', ox: 0, oy: 0, alpha: 1 } };
}
function objFn(o, t) {
  const L = o.L, s = o.st, tt = s.stopped || s.frozen ? 0 : t;
  if (s.chicken) return A => DRAW.chicken(A, tt);
  if (L.npc) return A => drawChar(A, NPC[o.k], { t: tt, pose: o.pose || 'idle' });
  return A => DRAW[L.d || o.k](A, tt, { v: L.v, big: o.big, defused: s.defused });
}
function drawObj(c, o, t) {
  const s = o.st;
  const tint = s.frozen ? 'rgba(140,210,255,.55)' : s.char ? 'rgba(30,15,0,.55)' : s.stopped ? 'rgba(150,150,150,.6)' : s.hue != null ? `hsla(${s.hue},100%,55%,.45)` : null;
  const b = box(o);
  if (!o.L.y && o.alpha > 0.3) { c.globalAlpha = 0.22; px(c, b.cx - b.w * 0.42, GY - 1, b.w * 0.84, 2, '#000'); c.globalAlpha = 1; }
  const sx = o.shake > 0 ? Math.round(Math.sin(t * 60) * 2) : 0;
  drawSprite(c, objFn(o, t), o.x + o.dx + sx, o.y + o.dy, { flip: o.L.npc || FLIP[o.k] || s.chicken, tint, alpha: o.alpha, rot: o.rot, sc: o.sc });
}
function box(o) {
  if (o.role === 'map') { const h = o.h; return { x: h.x, y: h.y, w: h.w, h: h.h, cx: h.x + h.w / 2, cy: h.y + h.h / 2, top: h.y, bot: h.y + h.h }; }
  const w = o.L.w * o.sc, h = o.L.h * o.sc, x = o.x + o.dx, y = o.y + o.dy; return { x: x - w / 2, y: y - h, w, h, cx: x, cy: y - h / 2, top: y - h, bot: y };
}
const ICON = {
  q: ['.##.', '#..#', '..#.', '.#..', '....', '.#..'], ex: ['#.#', '#.#', '#.#', '#.#', '...', '#.#'],
  heart: ['#.#.', '####', '.##.'], clock: ['.###.', '#.#.#', '#.###', '#...#', '.###.'], star: ['.#.', '###', '.#.'], note: ['.##', '.#.', '##.', '##.'],
};
function drawOverlays(c, o, t) {
  const b = box(o), s = o.st;
  if (s.fire) for (let i = 0; i < 5; i++) { const fh = 6 + Math.round(Math.sin(t * 12 + i * 2) * 2 + 2); const x = b.x + i * b.w / 5; px(c, x, b.top - fh + 5, 3, fh, i % 2 ? '#ff7a1a' : '#ffb21a'); px(c, x + 1, b.top - fh / 2 + 4, 1, fh / 2, '#fff6a0'); if (Math.random() < 0.1) S?.parts.push({ x: x + 1, y: b.top, vx: 0, vy: -20, g: -10, life: .6, col: '#5a5a5a', s: 2 }); }
  if (s.frozen) { c.globalAlpha = 0.35; px(c, b.x - 2, b.top - 3, b.w + 4, b.h + 3, '#cfefff'); c.globalAlpha = 1; px(c, b.x - 2, b.top - 3, b.w + 4, 1, '#ffffff'); px(c, b.x - 1, b.top - 2, 1, 5, '#ffffff'); px(c, b.x + 2, b.top - 2, 1, 3, '#ffffff'); }
  if (s.goo) { px(c, b.x - 4, b.bot - 2, b.w + 8, 3, '#a8d020'); px(c, b.x - 2, b.bot - 4, b.w * 0.7, 2, '#d7ff4a'); px(c, b.cx, b.bot - 5 - (Math.sin(t * 3) > 0 ? 1 : 0), 2, 2, '#d7ff4a'); }
  if (s.vines) for (let j = 0; j < b.h; j += 2) { px(c, b.x + ((j * 5) % Math.max(1, b.w)), b.top + j, 3, 1, '#2fa83a'); if (j % 6 === 0) px(c, b.x + ((j * 5 + 2) % Math.max(1, b.w)), b.top + j - 1, 2, 1, '#5ade5a'); }
  if (s.cloud) { const cx = b.cx - 8, cy = b.top - 13; px(c, cx, cy, 16, 4, '#7a8390'); px(c, cx + 3, cy - 3, 9, 3, '#7a8390'); for (let i = 0; i < 4; i++) px(c, cx + 2 + i * 4, cy + 5 + ((t * 30 + i * 3) % 8), 1, 2, '#6c8cff'); }
  if (s.stink) for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) px(c, b.cx - 5 + i * 5 + Math.round(Math.sin(t * 4 + j)), b.top - 3 - j * 2, 1, 2, '#8dbb2a');
  if (s.hearts) bmp(c, ICON.heart, b.cx - 2, b.top - 6 - Math.round((t * 6) % 4), { '#': '#ff6fd8' });
  if (s.stopped) bmp(c, ICON.clock, b.cx - 2, b.top - 8, { '#': '#ffffff' });
  if (s.qm) bmp(c, ICON.q, b.cx - 2, b.top - 9, { '#': '#ffb347' });
  if (s.ex > 0) bmp(c, ICON.ex, b.cx - 1, b.top - 9, { '#': '#ff4d5e' });
  if (s.food) { drawFlv(c, 'pizza', b.x + b.w - 2, b.bot - 3); }
  if (s.dizzy || s.dazzle) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; bmp(c, ICON.star, b.cx + Math.cos(a) * 8 - 1, b.top - 2 + Math.sin(a) * 2, { '#': '#ffe066' }); }
  if (s.happy) for (let i = 0; i < 2; i++) bmp(c, ICON.heart, b.cx - 6 + i * 8, b.top - 7 - Math.round(((t + i) * 8) % 6), { '#': '#ff6fb5' });
  if (s.music) bmp(c, ICON.note, b.cx + 6, b.top - 6 - Math.round((t * 8) % 5), { '#': '#ffffff' });
  if (o === S?.goal && S.ev.boss && !S.done) for (let i = 0; i < S.ev.hp; i++) { px(c, b.cx - 11 + i * 8, b.top - 9, 7, 4, '#1a1024'); px(c, b.cx - 10 + i * 8, b.top - 8, 5, 2, i < S.hp ? '#ff4d5e' : '#3a2a3a'); }
}
function renderScene(c, sc, t) {
  c.imageSmoothingEnabled = false;
  c.save();
  if (sc.shake > 0 && SET.shake) c.translate(Math.round(Math.sin(t * 70) * 2), Math.round(Math.cos(t * 53)));
  BG[sc.bg](c, t);
  drawAmbient(c, sc.bg, t);
  [...sc.maps].sort((a, b) => b.h.w * b.h.h - a.h.w * a.h.h).forEach(m => m.h.draw && m.h.draw(c, t, sc));
  const objs = [...sc.objs].sort((a, b) => (a.L.z || 0) - (b.L.z || 0));
  objs.forEach(o => drawObj(c, o, t));
  const P = sc.player;
  c.globalAlpha = 0.22; px(c, P.x + P.ox - 6, GY - 1, 12, 2, '#000'); c.globalAlpha = 1;
  if (P.dead) {
    const x = P.x + P.ox, k = Math.min(1, P.dead * 2);
    ol(c, x - 7, GY - 15, 14, 15, '#9a9aaa'); ol(c, x - 5, GY - 18, 10, 4, '#9a9aaa'); px(c, x - 4, GY - 16, 8, 1, '#9a9aaa');
    px(c, x - 1, GY - 14, 2, 8, '#5a5a6a'); px(c, x - 3, GY - 12, 6, 2, '#5a5a6a'); px(c, x - 6, GY - 2, 12, 2, '#6a5a3a');
    drawSprite(c, A => drawChar(A, G.look, { t, pose: 'sad' }), x, GY - 6 - Math.min(40, P.dead * 14) + Math.sin(t * 3) * 2, { alpha: 0.55 * k, tint: 'rgba(220,240,255,.6)' });
  } else drawSprite(c, A => drawChar(A, G.look, { t, pose: P.pose }), P.x + P.ox, P.y + P.oy, { alpha: P.alpha, rot: P.spin });
  objs.forEach(o => drawOverlays(c, o, t));
  drawGlobs(c, sc, t);
  for (const f of sc.fx) FXD[f.style] && FXD[f.style](c, f, f.t / 0.38, t);
  for (const p of sc.parts) { if (p.flv) drawFlv(c, p.flv, p.x, p.y); else px(c, p.x, p.y, p.s, p.s, p.col); }
  c.restore();
  drawGrade(c, sc.bg);
  if (sc.flash > 0 && SET.flash) { c.globalAlpha = Math.min(1, sc.flash * 4); c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}

// ---------------- play ----------------
let S = null;
const cv = () => $('#cv'), ctx = () => cv().getContext('2d');
function needOf(ev) {
  const need = ev.need || GOALS[ev.g].need, soft = !ev.boss && ev.side === 'H' && SOFT_DROP[KIND[ev.o]];
  if (!soft) return need;
  const n = need.filter(e => !soft.includes(e)); return n.length >= 3 ? n : need;
}
function startEvent(ev, sc) {
  G.nextJob = null;
  S = sc || buildScene(ev);
  S.time = S.max = Math.round((ev.boss ? BOSS_TIME : TIME) * (SET.timer === 'relaxed' ? 1.5 : 1)) + G.bonusT; G.bonusT = 0; S.clock = 0; S.last = null; S.cready = '';
  S.hp = ev.hp || 1; S.used = new Set(); S.lock = 0; S.done = false; S.sel = 0; S.bossT = 6; S.strikes = 0;
  S.need = needOf(ev);
  const side = ev.side === 'H' ? 'hero' : 'villain';
  $('#s-play').className = 'screen ' + side;
  $('#p-title').textContent = ev.t;
  $('#p-goal').textContent = fill(GOALS[ev.g].v, ev.name);
  $('#stamp').hidden = true; $('#pops').innerHTML = '';
  say(`<b>${esc(ev.b)}</b> Pick a power, then click anything: people, props, even the ${ev.bg === 'street' || ev.bg === 'park' || ev.bg === 'beach' || ev.bg === 'zoo' || ev.bg === 'rooftop' || ev.bg === 'night' ? 'sky or the ground' : 'room itself'}. ${ev.side === 'H' ? 'Heroes do not hurt innocents.' : 'Villains do not do nice things.'}${isDeadly(ev) ? ' <b class="skull">Careful: something here can kill you.</b>' : ''}`);
  updateKarma(); renderPowerBar();
  if (ev.boss) SFX.boss();
  show('play');
}
function updateKarma() {
  const h = S.ev.side === 'H';
  $('#p-karma').innerHTML = `<span>${h ? 'Conscience' : 'Villain cred'}</span>` + [0, 1, 2].map(i => `<i class="${i < 3 - S.strikes ? 'on' : ''}"></i>`).join('');
}
function renderPowerBar() {
  const ready = comboReady();
  $('#pbar').innerHTML = G.powers.map((pi, i) => `<button class="pw ${S.sel === i ? 'on' : ''} ${ready[i] ? 'cready' : ''}" data-pw="${i}"><b><kbd>${i + 1}</kbd>${esc(POWERS[pi].n)}</b><span class="chips">${chips(POWERS[pi])}</span>${ready[i] ? '<u>COMBO READY!</u>' : ''}</button>`).join('')
    + `<button class="pw wing ${S.sel === -1 ? 'on' : ''}" data-pw="-1"><b><kbd>W</kbd>Wing it</b><span>Random effect, costs 3 seconds</span></button>`;
}
const COMBO_WINDOW = 6;
function comboReady() {
  const r = {};
  if (!S || !S.last || S.clock - S.last.t > COMBO_WINDOW) return r;
  G.powers.forEach((pi, i) => { if (i !== S.last.i && comboOf(POWERS[G.powers[S.last.i]].e, POWERS[pi].e)) r[i] = 1; });
  return r;
}
function findCombo(sel) {
  const p = POWERS[G.powers[sel]];
  if (S.last && S.last.i !== sel && S.clock - S.last.t <= COMBO_WINDOW) {
    const q = POWERS[G.powers[S.last.i]], c = comboOf(q.e, p.e);
    if (c) return Object.assign(c, { pa: q.n, pb: p.n });
  }
  if (Math.random() < 0.12) { // spontaneous: your powers get tangled up
    for (let i = 0; i < G.powers.length; i++) { if (i === sel) continue; const q = POWERS[G.powers[i]], c = comboOf(q.e, p.e); if (c) return Object.assign(c, { pa: q.n, pb: p.n, wild: 1 }); }
  }
  return null;
}
function say(html) { $('#cap').innerHTML = html; }
function pop(text, x, y, col) {
  const el = document.createElement('div'); el.className = 'pop'; el.textContent = text;
  el.style.left = (x / W * 100) + '%'; el.style.top = (y / H * 100) + '%'; el.style.setProperty('--c', col); el.style.setProperty('--r', (Math.random() * 16 - 8).toFixed(1) + 'deg');
  $('#pops').appendChild(el); setTimeout(() => el.remove(), 1100);
}
function canvasPos(e) { const r = cv().getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
function hitTest(p) {
  if (!S) return null;
  let best = null, bestA = 1e9;
  for (const o of S.objs) { if (o.alpha < 0.3) continue; const b = box(o); if (p.x >= b.x - 2 && p.x <= b.x + b.w + 2 && p.y >= b.y - 2 && p.y <= b.bot + 2) { const a = b.w * b.h * (o.L.z ? 4 : 1); if (a < bestA) { best = o; bestA = a; } } }
  if (best) return best;
  for (const m of S.maps) { const b = box(m); if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.bot) return m; }
  return null;
}
function onMove(e) {
  if (screen !== 'play' || !S) return;
  const o = hitTest(canvasPos(e)), tip = $('#tip');
  cv().style.cursor = o && !S.lock && !S.done ? 'pointer' : 'default';
  if (o && !S.done && SET.tips) { const r = cv().getBoundingClientRect(), b = box(o), p = canvasPos(e); tip.hidden = false; tip.textContent = cap(o.name); tip.style.left = ((o.role === 'map' ? p.x : b.cx) / W * r.width) + 'px'; tip.style.top = ((o.role === 'map' ? p.y - 4 : b.top) / H * r.height) + 'px'; }
  else tip.hidden = true;
}
function onClick(e) {
  if (screen !== 'play' || !S || S.lock || S.done || paused) return;
  const o = hitTest(canvasPos(e)); if (!o) return;
  usePower(S.sel, o);
}
function chooseEffect(pe, o) {
  if (o.role === 'goal') { const m = pe.filter(e => S.need.includes(e) && !S.used.has(e) && !immuneLine(o, e)); if (m.length) return rnd(m); }
  else {
    const trs = o.role === 'map' ? (o.h.tr || []) : (o.L.tr || []);
    for (const tr of trs) { if (!tr.g.includes(S.ev.g)) continue; const m = pe.filter(e => tr.fx.includes(e)); if (m.length) return rnd(m); }
    if (o.role === 'map') for (const tr of trs) { const m = pe.filter(e => tr.fx.includes(e)); if (m.length) return rnd(m); }
  }
  const ok = o.role === 'map' ? pe : pe.filter(e => !immuneLine(o, e));
  return rnd(ok.length ? ok : pe);
}
function usePower(sel, o) {
  const wing = sel === -1, p = wing ? null : POWERS[G.powers[sel]];
  const combo = wing ? null : findCombo(sel);
  const eff = wing ? rnd(EFFECT_KEYS) : combo ? chooseEffect(combo.fx[0] === 'wild' ? EFFECT_KEYS : combo.fx, o) : chooseEffect(p.e, o);
  S.last = wing || combo ? null : { i: sel, t: S.clock };
  let useless = (!wing && !combo && nicheFail(p, o, S.bg)) || (o.role !== 'map' && immuneLine(o, eff)) || (LOC_NOPE[S.bg] && LOC_NOPE[S.bg].fx.includes(eff) && rnd(LOC_NOPE[S.bg].s)) || null;
  if (useless) useless = fill(useless, o.name);
  const act = wing ? rnd(WING) : p.a, flv = wing ? null : flavorOf(p.n);
  if (wing) S.time -= 3;
  S.lock = 1; SFX.fx(eff);
  const P = S.player, b = box(o);
  P.pose = 'cast';
  const moves = ['fly', 'fast', 'sneak'].includes(eff);
  S.anim = { t: 0, o, eff, act, wing, flv, combo, useless, pname: wing ? 'Wing it' : p.n, moves, hit: false, tx: Math.min(Math.max(30, b.x - 14), 200) };
  if (combo) { const [ka, kb] = combo.k.split('+'); [ka, kb].forEach((k, i) => S.fx.push({ style: STYLE[k] || 'ball', t: -0.05 * i, x0: P.x + 13, y0: P.y - 19 - i * 6, x1: b.cx, y1: b.cy, ty: b.top, th: b.h, by: b.bot, col: EFFECTS[k].c, flv, arc: 10 + i * 8 })); SFX.zap(); }
  if (!moves) {
    let style = STYLE[eff] || 'ball';
    if (flv === 'anvil') style = 'drop';
    else if (flv && CRITTER[flv] && ['summon', 'scare', 'distract', 'gross', 'mind', 'transform'].includes(eff)) style = 'swarm';
    else if (flv && !CRITTER[flv] && !['shock', 'transform', 'stop', 'heal', 'plant', 'luck', 'lift'].includes(eff)) style = 'throw';
    if (p && /laser|eye/i.test(p.n) && ['burn', 'light', 'break'].includes(eff)) style = 'beam';
    const col = p && /laser/i.test(p.n) ? '#ff3030' : EFFECTS[eff].c;
    S.fx.push({ style, t: 0, x0: P.x + 13, y0: P.y - 19, x1: b.cx, y1: b.cy, ty: b.top, th: b.h, by: b.bot, col, flv, arc: eff === 'lift' ? 14 : 4 });
  }
}
function burst(x, y, col, n = 14, opt = {}) {
  for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: (Math.random() - 0.5) * (opt.sp || 80), vy: (Math.random() - 0.8) * (opt.sp || 80), g: opt.g ?? 120, life: 0.6 + Math.random() * 0.5, col: Array.isArray(col) ? rnd(col) : col, s: opt.s || (Math.random() < 0.3 ? 2 : 1), flv: opt.flv });
}
function applyVisual(o, eff, flv) {
  if (!o || o.role === 'map') return;
  const s = o.st, b = box(o);
  switch (eff) {
    case 'lift': o.tdy = -18; burst(b.cx, b.bot, '#b48cff', 10, { g: -60 }); break;
    case 'push': o.dx += 18; o.rot = 0.5; burst(b.cx - 6, b.bot - 2, ['#d8d0c0', '#ffffff'], 12, { g: -20 }); S.shake = .15; break;
    case 'burn': s.fire = 1; s.char = 1; burst(b.cx, b.cy, ['#ff7a1a', '#ffe066', '#e0401a'], 26, { g: -60, sp: 120 }); S.shake = .2; break;
    case 'freeze': s.frozen = 1; burst(b.cx, b.cy, ['#ffffff', '#a8e8ff'], 18, { sp: 100 }); break;
    case 'shock': s.char = 1; o.shake = 0.7; burst(b.cx, b.cy, ['#fff04d', '#ffffff'], 22, { sp: 140 }); S.shake = 0.25; S.flash = .08; break;
    case 'water': for (let i = 0; i < 24; i++) S.parts.push({ x: b.x + Math.random() * b.w, y: b.top - 10 - Math.random() * 10, vx: (Math.random() - .5) * 30, vy: 40, g: 200, life: 0.7, col: rnd(['#3fa7ff', '#d8f0ff']), s: 1 }); s.fire = 0; s.wet = 1; break;
    case 'grow': o.sc = Math.min(o.sc * 1.5, 2.3); S.shake = .15; break;
    case 'shrink': o.sc = Math.max(o.sc * 0.5, 0.35); break;
    case 'transform': s.chicken = 1; burst(b.cx, b.cy, ['#ffffff', '#fff3c4'], 22, { flv: Math.random() < .3 ? 'chicken' : null }); break;
    case 'stop': s.stopped = 1; break;
    case 'sticky': s.goo = 1; burst(b.cx, b.bot - 3, ['#d7ff4a', '#a8d020'], 14); break;
    case 'mind': s.hearts = 1; break;
    case 'scare': s.ex = 1; o.shake = 0.8; break;
    case 'distract': s.qm = 1; break;
    case 'sad': s.cloud = 1; o.pose = 'sad'; break;
    case 'gross': s.stink = 1; burst(b.cx, b.cy, ['#8dbb2a', '#b0d040'], 14, { g: -30 }); break;
    case 'loud': o.shake = 0.6; S.shake = 0.35; s.music = 1; break;
    case 'light': s.dazzle = 1; S.flash = 0.3; break;
    case 'summon': for (let i = 0; i < 6; i++) S.parts.push({ flv: flv && CRITTER[flv] ? flv : 'pigeon', x: b.cx, y: b.top, vx: 0, vy: 0, g: 0, life: 2.2, orbit: o, a: i }); break;
    case 'plant': s.vines = 1; break;
    case 'food': s.food = 1; burst(b.cx, b.top - 10, [], 6, { flv: flv && !CRITTER[flv] ? flv : rnd(['pizza', 'toast', 'cookie', 'bacon']), g: 160 }); break;
    case 'heal': burst(b.cx, b.cy, ['#8cffc1', '#ffffff'], 18, { g: -40 }); s.char = 0; s.fire = 0; s.frozen = 0; break;
    case 'break': o.rot = -0.35; o.shake = 0.5; burst(b.cx, b.cy, ['#ff4040', '#8a8a8a', '#ffffff'], 22, { sp: 140 }); S.shake = 0.3; break;
    case 'see': S.flash = 0.1; break;
    case 'luck': for (let i = 0; i < 12; i++) S.parts.push({ x: b.cx + (Math.random() - 0.5) * 24, y: b.top - 30, vx: (Math.random() - .5) * 20, vy: 20, g: 140, life: 0.9, col: '#ffd23f', s: 2 }); break;
    case 'weird': s.hue = Math.floor(Math.random() * 360); burst(b.cx, b.cy, ['#ff4fff', '#5cf2ff', '#ffe066', '#7dff7a'], 30, { sp: 140 }); break;
  }
}
// ----- karma -----
function strike(txt) {
  S.strikes++; S.time -= 2; SFX.oops(); updateKarma();
  pop(S.ev.side === 'H' ? 'SHAME!' : 'EWW, NICE!', S.player.x + 10, S.player.y - 34, '#ff4d5e');
  if (S.strikes >= 3) { S.pendingFail = txt + ' That was strike three.'; return ''; }
  return ' ' + txt;
}
function disgrace(txt) { S.pendingFail = txt; return ''; }
function roughLine(r) {
  const t = fill(rnd(ROUGH_LINES[r]), S.goal.name);
  if (r === 'precious') return disgrace(t);
  G.collateral++; return strike(t);
}
function karma(o, eff) {
  const kind = KIND[o.k] || 'property', hero = S.ev.side === 'H';
  if (hero) {
    if (HARM.includes(eff) && kind === 'precious') return disgrace(rnd(SHAME.heroAwful));
    if (kind === 'valuable' && STEALFX.includes(eff) && o.role !== 'goal') return disgrace(rnd(SHAME.heroTheft));
    if (HARM.includes(eff) && kind === 'innocent') { G.collateral++; return strike(rnd(SHAME.heroStrike)); }
    if ((eff === 'break' || eff === 'burn') && kind === 'property') { G.collateral++; return strike('Property damage! ' + rnd(SHAME.heroStrike)); }
  } else {
    if (GOOD.includes(eff) && kind === 'precious') return disgrace(rnd(SHAME.vilAwful));
    if (GOOD.includes(eff) && kind === 'innocent') return strike(rnd(SHAME.vilStrike));
    if (eff === 'heal' && kind === 'property') return strike('You fixed it. Civic duty. Gross. ' + rnd(SHAME.vilStrike));
    if (HARM.includes(eff) && (kind === 'innocent' || kind === 'precious')) { G.evil++; return ' ' + rnd(OOPS_VILLAIN); }
  }
  return '';
}
function triggerGlob(name, at) {
  if (!name) return;
  S.glob[name] = { e: 0, x: at.cx, y: at.cy };
  if (name === 'quake' || name === 'boom' || name === 'wave' || name === 'sludge' || name === 'chandfall' || name === 'billfall' || name === 'bones' || name === 'ballfall') S.shake = 0.8;
  if (name === 'boom') SFX.boom(); else SFX.whoosh();
}
function bossHit(key) { // returns true if boss defeated
  if (S.used.has(key)) return null;
  S.used.add(key); S.hp--; S.goal.shake = .6; S.shake = .3;
  return S.hp <= 0;
}
function resolveMap(a) {
  const m = a.o, hs = m.h, ev = S.ev, eff = a.eff, b = box(m), mx = a.mx ?? b.cx, my = a.my ?? b.cy;
  burst(mx, my, EFFECTS[eff].c, 14);
  if (a.combo) comboHit(a);
  const lead = comboLead(a) + `<b>${esc(a.pname)}:</b> You ${esc(a.act)} ${esc(hs.n)}.`;
  if (hs.decor) return resolveDecor(a, lead, b);
  if (hs.any) {
    if (Math.random() < 0.45) { triggerGlob(rnd(['confetti', 'disco', 'frogs', 'snow']), b); applyVisual(S.goal, rnd(S.need)); if (ev.boss) { const d = bossHit('button' + S.hp); if (d) return win(lead + ' The big red button does... something. IT WORKED?!'); return say(lead + ` The big red button zaps ${esc(art(S.goal.name))}! ${S.hp} to go.`); } return win(lead + ' The big red button does... something. And somehow, IT WORKED?!'); }
    triggerGlob(rnd(RED_BUTTON), b); S.time -= 2; SFX.nope();
    return say(lead + ' Nobody knows what the big red button does. Including you. (-2s)');
  }
  const tr = hs.tr.find(t => t.fx.includes(eff) && t.g.includes(ev.g)) || hs.tr.find(t => t.fx.includes(eff));
  const dth = deathFor(m, eff, S.ev);
  if (!tr && dth) return die(lead, dth, m);
  if (!tr) { S.time -= 1; SFX.nope(); return say(lead + ' ' + rnd([`${cap(hs.n)} ${/[^s]s$/.test(hs.n) ? 'are' : 'is'} unimpressed.`, 'Nothing happens. The universe shrugs.', 'You feel slightly silly.']) + ' (-1s)'); }
  triggerGlob(tr.glob, b); if (hs.k === 'tower') S.glob.towerbust = { e: 0 };
  const txt = ' ' + tr.s.replace('{goal}', art(S.goal.name));
  if (tr.hit) applyVisual(S.goal, tr.hit, a.flv);
  if (tr.g.includes(ev.g)) {
    if (ev.boss) { const d = bossHit('map:' + hs.k + tr.glob); if (d === null) return say(lead + txt + ' You already pulled that trick.'); if (!d) { SFX.win(); return say(lead + txt + ` <b>It hurts ${esc(art(S.goal.name))}!</b> ${S.hp} to go.`); } }
    const r = tooRough(ev, S.goal, tr.s);
    if (r) { const ex = roughLine(r); if (S.pendingFail) return failKarma(lead + txt); return say(lead + txt + ex); }
    return win(lead + txt);
  }
  if (dth) return die(lead + txt, dth, m);
  let extra = ' It does not help, though.';
  if (tr.deed === 'bad' && ev.side === 'H') extra = strike('Wrecking the place is not very heroic. (Conscience -1)');
  else if (tr.deed === 'good' && ev.side === 'V') extra = strike('That was a lovely gesture. Disgusting. (Villain cred -1)');
  else if (tr.deed === 'bad') { G.evil++; extra = ' Pointless destruction! You love it. But the job is not done.'; }
  if (S.pendingFail) return failKarma(lead + txt);
  say(lead + txt + extra);
}
function fizzle(a) {
  const o = a.o, b = box(o);
  S.time -= 1; SFX.nope();
  burst(b.cx, b.cy, ['#8a8a9a', '#cfcfdf'], 8, { sp: 40, g: 30 });
  o.st && (o.st.qm = 1);
  setTimeout(() => pop(rnd(['PFFT.', '...nope.', 'meh.', '*crickets*', 'fzzt.']), b.cx, Math.max(16, b.top - 10), '#b8b8c8'), 120);
  const tgt = o.role === 'map' ? o.name : art(o.name);
  say(`${comboLead(a)}<b>${esc(a.pname)}:</b> You ${esc(a.act)} ${esc(tgt)}. <b>${esc(a.useless)}</b> (-1s)`);
}
function resolveDecor(a, lead, b) {
  const hs = a.o.h, ev = S.ev, tr = hs.traps.find(t => t.fx.includes(a.eff));
  if (!tr) { S.time -= 1; SFX.nope(); return say(lead + ' ' + esc(rnd(hs.meh.length ? hs.meh : MEH)) + ' (-1s)'); }
  if (tr.glob) triggerGlob(tr.glob, b);
  const txt = ' ' + esc(tr.s);
  if (tr.kind === 'win') {
    if (!tr.g.includes(ev.g)) return say(lead + txt + ' It does not help with this job, though.');
    if (ev.boss) { const d = bossHit('decor:' + hs.k); if (d === null) return say(lead + ' You already pulled that trick.'); if (!d) { SFX.win(); return say(lead + txt + ` <b>It hurts ${esc(art(S.goal.name))}!</b> ${S.hp} to go.`); } }
    return win(lead + txt);
  }
  if (tr.kind === 'fail') return failMission(lead + txt);
  if (tr.kind === 'strike') { G.collateral++; const ex = strike(tr.s); if (S.pendingFail) return failKarma(lead); return say(lead + esc(ex)); }
  if (tr.kind === 'chaos') { S.time -= 2; SFX.whoosh(); return say(lead + txt + ' (-2s)'); }
  S.time -= 3; SFX.oops(); S.player.pose = 'sad'; S.player.hurt = 0.8; pop(rnd(['OOPS!', 'UGH!', 'WHOOPS!']), S.player.x + 10, S.player.y - 34, '#ffb347');
  say(lead + txt + ' (-3s)');
}
function failMission(text) {
  S.done = true; G.fails++; G.collateral++; SFX.lose(); S.shake = 0.6;
  S.player.pose = 'sad';
  say(text);
  showStamp('MISSION FAILED', false, afterMission);
}
function resolve(a) {
  if (a.useless) return fizzle(a);
  if (a.o.role === 'map') return resolveMap(a);
  const o = a.o, ev = S.ev, gtype = ev.g, eff = a.eff;
  applyVisual(o, eff, a.flv);
  const hit = fill(rnd(EFFECTS[eff].hit), o.name);
  if (a.combo) comboHit(a);
  const lead = comboLead(a) + `<b>${esc(a.pname)}:</b> You ${esc(a.act)} ${esc(art(o.name))}. ${a.wing ? 'Somehow, ' + hit.replace(/^(The|Your|A|It|Everything|Nothing|Something) /, m => m.toLowerCase()) : hit}`;
  let ok = false, extra = '';
  if (o.role === 'goal') {
    if (ev.boss && S.used.has(eff) && S.need.includes(eff)) extra = ` ${cap(art(o.name))} is immune to that now. Try a different kind of power!`;
    else if (S.need.includes(eff) && eff === 'weird' && !a.combo && Math.random() < 0.4) { extra = ' ' + rnd(['Something inexplicable happens. Then it un-happens. Weird is like that.', 'Reality wobbles, considers it, and decides not to.', 'For a second it looked like it might work. It did not.']); }
    else if (S.need.includes(eff)) {
      if (ev.boss) { ok = bossHit(eff); if (!ok && a.combo) ok = !!bossHit('combo:' + a.combo.k); if (!ok) { extra = ` <b>${a.combo ? 'COMBO DAMAGE! Double hit!' : 'Direct hit!'}</b> ${S.hp} to go.`; SFX.win(); } }
      else ok = true;
    } else { const d = deathFor(o, eff, S.ev); if (d) return die(lead, d, o); extra = karma(o, eff) || ' ' + fill(rnd(NOPE_GOAL), o.name); }
  } else {
    const tr = (o.L.tr || []).find(t => t.g.includes(gtype) && t.fx.includes(eff));
    if (tr) {
      applyVisual(S.goal, 'stop');
      if (ev.boss) { const d = bossHit('prop:' + o.k); if (d === null) extra = ' You already used that trick.'; else { ok = d; extra = ' ' + tr.s + (ok ? '' : ` <b>It hurts ${esc(art(S.goal.name))}!</b> ${S.hp} to go.`); if (!ok) SFX.win(); } }
      else { const r = tooRough(ev, S.goal, tr.s); if (r) extra = ' ' + tr.s + ' ' + roughLine(r); else { ok = true; extra = ' ' + tr.s; } }
    } else { const d = deathFor(o, eff, S.ev); if (d) return die(lead, d, o); extra = karma(o, eff) || ' ' + fill(rnd(NOPE_PROP), o.name); }
  }
  if (S.pendingFail) return failKarma(lead);
  if (ok) win(lead + extra);
  else { say(lead + extra); if (!/Direct hit|hurts/.test(extra)) { SFX.nope(); S.time -= 1; } }
}
function finishGoal(type) {
  const g = S.goal, P = S.player;
  g.st.stopped = 0;
  if (['rescue', 'deliver'].includes(type)) { g.ty = GY; g.tx = P.x + 24; g.st.happy = 1; g.tdy = 0; }
  else if (type === 'extinguish') { g.alpha = 0.25; burst(g.x, g.y - 10, ['#9a9a9a', '#cfcfcf'], 24, { g: -50 }); }
  else if (type === 'steal') { g.tx = P.x + 8; g.ty = P.y - 10; g.fade = 1; }
  else if (type === 'escape') { P.flee = 1; }
  else if (['calm', 'cheer', 'fix', 'find', 'defuse'].includes(type)) { g.st.happy = 1; g.st.defused = 1; g.st.cloud = 0; g.st.ex = 0; }
  else if (type === 'clean') { g.fade = 1; }
  else if (KNOCKABLE.has(g.k)) { if (g.L.npc || FLIP[g.k]) g.rot = -1.4; g.st.dizzy = 1; }
  else { g.vx = 0; g.run = 0; g.st.happy = 1; g.st.cloud = 0; }
}
function win(text) {
  S.done = true; SFX.win();
  const ev = S.ev, P = S.player;
  finishGoal(ev.g);
  P.pose = 'win';
  burst(W / 2, 30, ['#ffd23f', '#ff4d5e', '#3a86ff', '#7dff7a', '#ff6fd8'], 70, { sp: 240, g: 140, s: 2 });
  pop(ev.side === 'H' ? (KNOCKABLE.has(ev.o) || ev.g === 'defeat' ? rnd(['GOTCHA!', 'BUSTED!', 'SAVED!']) : rnd(['SAVED!', 'PHEW!', 'NICE!'])) : 'MWAHAHA!', W / 2, 40, '#ffd23f');
  const before = rankOf(G.hero, G.villain);
  const gain = ev.boss ? 3 : 1;
  if (ev.side === 'H') G.hero += gain; else G.villain += gain;
  const after = rankOf(G.hero, G.villain);
  if (after.n !== before.n) { G.promo = after.n; setTimeout(() => pop(after.side === 'N' ? 'NEW TITLE!' : 'PROMOTED!', W / 2, 56, after.side === 'V' ? '#ff4d5e' : after.side === 'H' ? '#3a86ff' : '#ff6fd8'), 500); }
  say(text + ' <b>' + esc(rnd(jobWin(ev))) + '</b>' + (after.n !== before.n ? ` <b class="rank r${after.side}">New rank: ${esc(after.n)}!</b>` : ''));
  G.done.add(ev.id);
  const beatBoss = !!ev.boss;
  if (!beatBoss && !G.endless) G.lvActs++;
  showStamp(ev.side === 'H' ? (ev.boss ? 'HERO OF THE CITY' : 'HEROIC!') : (ev.boss ? 'SUPREME VILLAIN' : 'VILLAINOUS!'), true, () => {
    if (beatBoss) { G.bossReady = false; G.won = ev.side; showEnd(); }
    else afterMission();
  });
  updateTop();
}
function failKarma(lead) {
  const h = S.ev.side === 'H';
  S.done = true; G.fails++; G.disgraced = (G.disgraced || 0) + 1; SFX.lose();
  if (h) G.hero = Math.max(0, G.hero - 1); else G.villain = Math.max(0, G.villain - 1);
  updateTop();
  S.player.pose = 'sad';
  say(`${lead} <b>${esc(S.pendingFail)}</b>`);
  showStamp(h ? 'DISGRACED!' : 'TOO NICE!', false, afterMission);
}
function lose() {
  S.done = true; G.fails++; SFX.lose();
  const g = S.goal; S.player.pose = 'sad';
  if (['stop', 'catch'].includes(S.ev.g)) g.run = 1;
  if (!KNOCKABLE.has(g.k)) g.st.happy = 0;
  say(`<b>Time's up!</b> ${esc(fill(jobLose(S.ev), S.ev.name))}`);
  showStamp('FAILED', false, afterMission);
}
function showStamp(txt, good, next, label) {
  const st = $('#stamp');
  st.className = good ? 'good' : 'bad';
  st.innerHTML = `<strong>${txt}</strong><button class="btn" id="st-go">${label || (good ? 'Continue' : 'Walk it off')}</button>`;
  setTimeout(() => { st.hidden = false; $('#st-go').onclick = () => { SFX.click(); st.hidden = true; next(); }; }, 900);
}
// ----- combos -----
function comboLead(a) { return a.combo ? `<b class="cmb">${a.combo.wild ? 'Your powers get tangled up! ' : ''}COMBO! ${esc(a.combo.pa)} + ${esc(a.combo.pb)} = ${esc(a.combo.n)}!</b> ${esc(a.combo.s)} ` : ''; }
function comboHit(a) {
  const b = box(a.o), c = a.combo;
  triggerGlob(c.glob, b); S.flash = 0.25; S.shake = 0.6;
  burst(b.cx, b.cy, c.k.split('+').map(k => EFFECTS[k].c).concat('#ffffff'), 40, { sp: 200, s: 2 });
  setTimeout(() => pop(c.n + '!', W / 2, 22, '#ffd23f'), 150);
  if (!G.combos.has(c.k)) { G.combos.add(c.k); setTimeout(() => pop('NEW COMBO!', W / 2, 36, '#ff6fd8'), 400); }
  SFX.boom();
}
// ----- death -----
function die(lead, d, o) {
  S.done = true; G.lives--; G.deaths++; G.fails++;
  const P = S.player, b = box(o);
  triggerGlob(d.glob, b); S.shake = 1; S.flash = 0.35; SFX.boom(); setTimeout(SFX.lose, 300);
  burst(P.x, P.y - 12, ['#ffffff', '#ff4d5e', '#1a1024'], 30, { sp: 160 });
  P.pose = 'sad'; P.dead = 0.001; P.anim = null;
  pop('NOOOO!', P.x + 10, P.y - 34, '#ff4d5e');
  const over = G.lives <= 0;
  say(`${lead} ${esc(d.s)} <b class="skull">You died.</b> ${over ? 'And this time, the writers did not bring you back.' : esc(rnd(DEATH_OUTRO)) + ` (${G.lives} ${G.lives === 1 ? 'life' : 'lives'} left)`}`);
  updateTop();
  showStamp('R.I.P.', false, over ? gameOver : afterMission, over ? 'Game over' : 'Respawn');
}
function gameOver() {
  G.won = 'dead'; showEnd();
}
// ----- after a mission: maybe an interlude, then level up or hub -----
function afterMission() {
  const chance = G.lastInter ? 0.2 : 0.45;
  if (Math.random() < chance) { G.lastInter = true; openInterlude(); }
  else { G.lastInter = false; progress(); }
}
function progress() {
  if (G.lives <= 0) return gameOver();
  if (!G.endless && !G.bossReady) {
    if (G.level < 3 && G.lvActs >= NEED[G.level]) { G.level++; G.lvActs = 0; G.reroll = 1; G.pendingRoll = `LEVEL ${G.level}! A new power awaits`; saveGame(); return openRoll(G.pendingRoll); }
    if (G.level === 3 && G.lvActs >= NEED[3]) G.bossReady = true;
  }
  goHub();
}
let IS = null; // interlude scene
function openInterlude() {
  const it = rnd(INTERLUDES.filter(x => x !== G.lastIt)); G.lastIt = it; G.inters++;
  const o = mkObj(it.o, 168, null, 'prop');
  IS = { bg: it.bg, objs: [o], maps: [], glob: {}, parts: [], fx: [], shake: 0, player: { x: 92, y: GY, pose: 'idle', ox: 0, oy: 0, alpha: 1 }, it };
  $('#i-title').textContent = it.t; $('#i-text').textContent = it.txt; $('#i-res').hidden = true; $('#i-res').innerHTML = '';
  $('#i-choices').innerHTML = it.ch.map((c, i) => `<button class="btn" data-ch="${i}">${esc(c[0])}</button>`).join('');
  $('#i-choices').hidden = false;
  show('inter');
}
function chooseInterlude(i) {
  const [txt, fx] = rnd(IS.it.ch[i][1]);
  const notes = applyInterFx(fx || '');
  $('#i-choices').hidden = true;
  const dead = /life-/.test(fx || '');
  IS.player.pose = dead ? 'sad' : /time-|swap/.test(fx || '') ? 'cast' : 'win';
  if (dead) IS.player.dead = 0.001;
  if (/time\+|life\+|power|reroll/.test(fx || '')) burst2(IS, ['#ffd23f', '#7dff7a', '#ffffff']);
  $('#i-res').innerHTML = `<p>${esc(txt)}</p>${notes.length ? `<ul>${notes.map(n => `<li>${n}</li>`).join('')}</ul>` : ''}<button class="btn big" id="i-go">${G.lives <= 0 ? 'Game over' : 'Onward'}</button>`;
  $('#i-res').hidden = false;
  $('#i-go').onclick = () => { SFX.click(); IS = null; progress(); };
  updateTop();
}
function burst2(sc, cols) { for (let i = 0; i < 40; i++) sc.parts.push({ x: sc.player.x, y: sc.player.y - 20, vx: (Math.random() - .5) * 160, vy: -Math.random() * 120, g: 140, life: 1 + Math.random(), col: rnd(cols), s: 2 }); }
function newPowerIndex() { const owned = new Set(G.powers); let k; do k = Math.floor(Math.random() * POWERS.length); while (owned.has(k)); return k; }
function applyInterFx(fx) {
  const notes = [];
  for (const f of fx.split(' ').filter(Boolean)) {
    let m;
    if ((m = f.match(/^time([+-]\d+)$/))) { const n = +m[1]; G.bonusT += n; notes.push(`${n > 0 ? '+' : ''}${n} seconds on your next job`); SFX[n > 0 ? 'win' : 'oops'](); }
    else if (f === 'life+1') { G.lives = Math.min(5, G.lives + 1); notes.push('+1 life'); SFX.lvl(); }
    else if (f === 'life-1') { G.lives--; G.deaths++; notes.push(G.lives > 0 ? `-1 life (${G.lives} left). You got better.` : 'That was your last life.'); SFX.lose(); }
    else if (f === 'swap') { const i = Math.floor(Math.random() * G.powers.length), old = POWERS[G.powers[i]], k = newPowerIndex(); G.powers[i] = k; notes.push(`Lost <b>${esc(old.n)}</b>, got <b>${esc(POWERS[k].n)}</b> (${POWERS[k].e.map(e => EFFECTS[e].n).join(', ')})`); SFX.zap(); }
    else if (f === 'power') { const k = newPowerIndex(); if (G.powers.length < 4) { G.powers.push(k); notes.push(`New power: <b>${esc(POWERS[k].n)}</b> (${POWERS[k].e.map(e => EFFECTS[e].n).join(', ')})`); } else { const i = Math.floor(Math.random() * 4), old = POWERS[G.powers[i]]; G.powers[i] = k; notes.push(`Your hands are full, so <b>${esc(old.n)}</b> became <b>${esc(POWERS[k].n)}</b>`); } SFX.lvl(); }
    else if (f === 'hero') { G.hero++; notes.push('Reputation: more heroic'); }
    else if (f === 'villain') { if (VILLAINS) { G.villain++; notes.push('Reputation: more villainous'); } else { G.hero = Math.max(0, G.hero - 1); notes.push('Your hero reputation takes a hit (-1 toward your rank)'); } }
    else if (f === 'evil') { G.evil++; notes.push('+1 gratuitous evil'); }
    else if (f === 'reroll') { G.reroll++; notes.push('+1 power reroll for your next spin'); }
    else if (f === 'act') { if (!G.endless && !G.bossReady) { G.lvActs++; notes.push('+1 act toward the next level'); } }
    else if (f === 'mask') { G.look.mask = rnd(OPT.civMask.slice(1)); G.look.outfit = 'civ'; store.set('sr-look', G.look); notes.push(`New disguise: ${esc(LABEL[G.look.mask] || G.look.mask)}`); }
    else if (f === 'cos') { if (G.level >= 2) { G.look.cos = randomCostume(); G.look.cos.suit = rnd(OPT.suit); G.look.cos.extra = rnd(OPT.extra); G.look.outfit = 'costume'; } else { G.look.shirt = rnd(OPT.shirt); G.look.pants = rnd(OPT.pants); } store.set('sr-look', G.look); notes.push('New outfit'); }
    else if (f === 'combo') {
      const pairs = powerPairs().filter(p => !G.combos.has(p.c.k) && !G.hints.has(p.c.k));
      if (pairs.length) { const p = rnd(pairs); G.hints.add(p.c.k); notes.push(`Combo secret: use <b>${esc(p.a.n)}</b>, then <b>${esc(p.b.n)}</b> within ${COMBO_WINDOW} seconds = <b>${esc(p.c.n)}</b>`); }
      else { const k = rnd(Object.keys(COMBOS)); notes.push(`Combo secret: any <b>${k.split('+').map(e => EFFECTS[e].n).join('</b> power followed by a <b>')}</b> power makes <b>${esc(COMBOS[k].n)}</b>`); }
    }
  }
  return notes;
}
function update(dt, t) {
  if (paused) return;
  if (IS && screen === 'inter') { tickScene(IS, dt); return; }
  if (!S || screen !== 'play') return;
  const P = S.player;
  S.clock += dt;
  const cr = Object.keys(comboReady()).join();
  if (cr !== S.cready) { S.cready = cr; renderPowerBar(); }
  if (P.dead) P.dead += dt;
  if (!S.done && !S.lock) {
    if (SET.timer !== 'off') S.time -= dt;
    if (S.ev.boss) { S.bossT -= dt; if (S.bossT <= 0) { S.bossT = 7; S.time -= 2; S.shake = 0.5; P.pose = 'sad'; P.hurt = 0.6; burst(P.x, P.y - 14, '#ff4fff', 22); pop('OOF!', P.x, P.y - 30, '#ff4fff'); SFX.oops(); say(`<b>${esc(cap(art(S.goal.name)))}</b> ${S.ev.side === 'H' ? 'fires a beam of mild inconvenience at you!' : 'hits you with a devastating motivational speech!'} (-2s)`); } }
    if (S.time <= 0) { if (SET.timer === 'off') S.time = 0.01; else { S.time = 0; lose(); } }
  }
  if (P.hurt > 0) { P.hurt -= dt; if (P.hurt <= 0 && P.pose === 'sad' && !S.done) P.pose = 'idle'; }
  const a = S.anim;
  if (a) {
    a.t += dt;
    if (a.moves) { const k = a.t < 0.35 ? a.t / 0.35 : a.t < 0.7 ? 1 : Math.max(0, 1 - (a.t - 0.7) / 0.3); P.ox = (a.tx - P.x) * k; P.oy = a.eff === 'fly' ? -18 * Math.sin(k * Math.PI / 2) : 0; P.alpha = a.eff === 'sneak' ? 1 - 0.7 * k : 1; if (Math.random() < 0.7) S.parts.push({ x: P.x + P.ox - 6, y: P.y - 4 - Math.random() * 20, vx: -90, vy: 0, g: 0, life: 0.25, col: a.eff === 'fly' ? '#ffffff' : a.eff === 'fast' ? '#ffe066' : '#8e8eb8', s: 1 }); }
    if (!a.hit && a.t >= 0.38) {
      a.hit = true; const b = box(a.o);
      const word = a.flv && POPF[a.flv] && !['burn', 'freeze', 'shock'].includes(a.eff) ? POPF[a.flv] : rnd(POP[a.eff] || ['?!']);
      pop(word, a.o.role === 'map' ? b.cx : b.cx, a.o.role === 'map' ? Math.max(14, b.cy) : b.top - 4, EFFECTS[a.eff].c);
      resolve(a);
    }
    if (a.t >= 1.0) { S.anim = null; S.lock = 0; P.ox = 0; P.oy = 0; P.alpha = 1; if (!S.done) P.pose = 'idle'; }
  }
  for (const f of S.fx) {
    f.t += dt;
    if (f.style === 'fireball' && f.t < 0.38) { const k = f.t / .38; S.parts.push({ x: lerp(f.x0, f.x1, k), y: lerp(f.y0, f.y1, k) - Math.sin(k * Math.PI) * 6, vx: (Math.random() - .5) * 20, vy: -20, g: -20, life: .35, col: rnd(['#ff7a1a', '#ffb21a', '#5a5a5a']), s: 1 }); }
    if (f.style === 'stream' && f.t > .38 && f.t < .6) S.parts.push({ x: f.x1, y: f.y1, vx: (Math.random() - .5) * 60, vy: -40, g: 200, life: .5, col: '#bfe6ff', s: 1 });
  }
  S.fx = S.fx.filter(f => f.t < 1.1);
  for (const k in S.glob) S.glob[k].e += dt;
  for (const o of S.objs) {
    o.dy += (o.tdy - o.dy) * Math.min(1, dt * 6);
    if (o.shake > 0) o.shake -= dt;
    if (o.st.ex > 0) o.st.ex -= dt * 0.3;
    if (o.ty != null) { o.y += (o.ty - o.y) * Math.min(1, dt * 4); }
    if (o.tx != null) o.x += (o.tx - o.x) * Math.min(1, dt * 4);
    if (o.fade) { o.alpha = Math.max(0, o.alpha - dt * 1.5); o.sc = Math.max(0.2, o.sc - dt * 0.8); }
    if (o.run) { o.dx += dt * 90; o.rot = 0; }
  }
  if (P.flee) { P.ox -= dt * 160; P.oy = Math.sin(t * 20) * 2; }
  if (S.shake > 0) S.shake -= dt;
  if (S.flash > 0) S.flash -= dt;
  for (const p of S.parts) {
    p.life -= dt;
    if (p.orbit) { p.a += dt * 6; const b = box(p.orbit); p.x = b.cx + Math.cos(p.a) * 14 - 2; p.y = b.top - 4 + Math.sin(p.a * 1.3) * 6; }
    else { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > GY + 2 && p.g > 0) { p.y = GY + 2; p.vy *= -0.3; p.vx *= .5; } }
  }
  S.parts = S.parts.filter(p => p.life > 0);
  const f = Math.max(0, S.time / S.max);
  $('#p-timer i').style.width = (f * 100) + '%';
  $('#p-timer').classList.toggle('low', f < 0.25);
  $('#p-time').textContent = SET.timer === 'off' ? 'No timer' : Math.ceil(S.time) + 's';
  if (SET.timer === 'off') $('#p-timer i').style.width = '100%';
}
function tickScene(sc, dt) {
  if (sc.player.dead) sc.player.dead += dt;
  for (const k in sc.glob) sc.glob[k].e += dt;
  for (const p of sc.parts) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > GY + 2 && p.g > 0) { p.y = GY + 2; p.vy *= -0.3; p.vx *= .5; } }
  sc.parts = sc.parts.filter(p => p.life > 0);
}
function drawPlay(t) {
  if (IS && screen === 'inter') { renderScene($('#i-cv').getContext('2d'), IS, t); return; }
  if (!S || screen !== 'play') return;
  renderScene(ctx(), S, t);
}

// ---------------- end ----------------
function showEnd() {
  const heroWin = G.won === 'H', dead = G.won === 'dead';
  $('#e-title').textContent = dead ? 'GAME OVER' : heroWin ? 'The city is saved!' : 'The city is yours!';
  $('#e-sub').textContent = dead ? 'You ran out of lives. The city holds a small, confused funeral. Your mask is displayed in a museum, next to a T-rex.' : heroWin ? 'Doctor Calamity is in jail, and the city is naming a sandwich after you.' : 'Captain Wholesome is crying in a phone booth. You rule now.';
  $('#e-more').hidden = dead; $('#e-note').hidden = dead;
  const stats = [['Heroic acts', G.hero], ...(VILLAINS ? [['Villainous acts', G.villain]] : []), ['Collateral damage', G.collateral], ['Gratuitous evil', G.evil], ['Failed jobs', G.fails], ['Moral failures', G.disgraced || 0], ['Deaths', G.deaths], ['Combos discovered', `${G.combos.size} / ${Object.keys(COMBOS).length}`], ['Weird interludes', G.inters], ['Final rank', alignTitle()]];
  $('#e-stats').innerHTML = stats.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  $('#e-powers').innerHTML = G.powers.map(i => `<li>${esc(POWERS[i].n)}</li>`).join('');
  if (!dead) G.endless = true;
  saveGame();
  show('end');
}

// ---------------- menus, settings, pause ----------------
let paused = false, modalBack = null;
function openModal(title, html, back) {
  $('#m-title').textContent = title; $('#m-body').innerHTML = html; $('#modal').hidden = false; modalBack = back || null;
  paused = screen === 'play';
  const f = $('#m-body button, #m-body input, #m-body select'); if (f) f.focus();
}
function closeModal() { $('#modal').hidden = true; paused = false; const b = modalBack; modalBack = null; if (b) b(); }
function openMenu() {
  const inPlay = screen === 'play' && S && !S.done;
  const items = [['resume', inPlay ? 'Resume' : 'Back to the game'], ['settings', 'Settings'], ['help', 'How to play']];
  if (inPlay) items.push(['giveup', 'Give up this job']);
  if (screen !== 'title') items.push(['quit', 'Save and quit to title']);
  openModal(inPlay ? 'Paused' : 'Menu', `<div class="mlist">${items.map(([k, n]) => `<button class="btn ${k === 'resume' ? '' : 'ghost'}" data-m="${k}">${n}</button>`).join('')}</div><p class="small">Your progress saves automatically after every job.</p>`);
}
function settingsHTML() {
  const chk = (k, label, sub) => `<label class="srow"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" data-s="${k}" ${SET[k] ? 'checked' : ''}></label>`;
  const rng = (k, label) => `<label class="srow"><span>${label}</span><input type="range" min="0" max="100" step="5" data-s="${k}" value="${Math.round(SET[k] * 100)}"></label>`;
  return `<div class="sgrid">
    <h3>Sound</h3>${chk('sfx', 'Sound effects')}${chk('music', 'Music')}${rng('vol', 'Master volume')}${rng('mvol', 'Music volume')}
    <h3>Gameplay</h3><label class="srow"><span>Timer<small>Relaxed gives 50% more time. Off removes it.</small></span><select data-s="timer">${[['normal', 'Normal'], ['relaxed', 'Relaxed'], ['off', 'Off']].map(([v, n]) => `<option value="${v}" ${SET.timer === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    ${chk('tips', 'Show names on hover', 'Turn off for extra guessing')}
    <h3>Display and comfort</h3>${chk('shake', 'Screen shake')}${chk('flash', 'Flashing effects', 'Turn off if bright flashes bother you')}${chk('big', 'Larger text')}
    <div class="btns"><button class="btn ghost" data-m="fullscreen">Toggle fullscreen</button><button class="btn ghost danger" data-m="reset">Delete saved game</button></div>
  </div><div class="btns"><button class="btn" data-m="back">Done</button></div>`;
}
function openSettings(back) { openModal('Settings', settingsHTML(), back); }
function helpHTML() {
  return `<div class="help">
    <p><b>The idea:</b> you get random superpowers and have to save the day with them. Pick a power, then click anything in the scene: people, props, the sky, the floor, a painting...</p>
    <ul>
      <li>Some powers fit a job, some don't. You can't give a car amnesia or set fire to a ghost. Failure is part of the fun.</li>
      <li>Not everything is helpful. Breaking the wrong thing or hurting a bystander costs you a conscience point (3 and you fail). Some things end the mission on the spot.</li>
      <li>Jobs marked <b class="skull">Deadly</b> can kill you if you get them very wrong. You have 3 lives.</li>
      <li>Use two different powers quickly, one after the other, to try a <b class="cmb">combo</b>.</li>
      <li><b>Wing it</b> uses a random effect, for 3 seconds of your time.</li>
      <li>Finish jobs to level up, get new powers, unlock costumes and climb the hero ranks.</li>
    </ul>
    <h3>Controls</h3>
    <table class="keys"><tr><td><kbd>1</kbd>-<kbd>4</kbd></td><td>Pick a power (or a job, or a choice)</td></tr><tr><td><kbd>W</kbd></td><td>Wing it</td></tr><tr><td><kbd>Enter</kbd></td><td>Continue</td></tr><tr><td><kbd>Esc</kbd></td><td>Pause / menu</td></tr><tr><td><kbd>M</kbd></td><td>Mute</td></tr><tr><td><kbd>F</kbd></td><td>Fullscreen</td></tr></table>
  </div><div class="btns"><button class="btn" data-m="back">Got it</button></div>`;
}
function confirmBox(title, text, yes, onYes, back) {
  openModal(title, `<p>${text}</p><div class="btns"><button class="btn danger" data-m="yes">${yes}</button><button class="btn ghost" data-m="back">Cancel</button></div>`, back);
  $('#m-body [data-m="yes"]').onclick = () => { $('#modal').hidden = true; paused = false; modalBack = null; onYes(); };
}
function onModalClick(e) {
  const b = e.target.closest('[data-m]'); if (!b || b.dataset.m === 'yes') return; SFX.click();
  const m = b.dataset.m;
  if (m === 'resume' || m === 'back') return closeModal();
  if (m === 'settings') return openSettings(openMenu);
  if (m === 'help') return openModal('How to play', helpHTML(), screen === 'title' ? null : openMenu);
  if (m === 'giveup') { closeModal(); if (S && !S.done) { S.done = true; G.fails++; say('<b>You give up.</b> Someone else will deal with it. Probably.'); showStamp('GAVE UP', false, afterMission); } return; }
  if (m === 'quit') { closeModal(); if (S && !S.done && screen === 'play') { S.done = true; } saveGame(); S = null; IS = null; show('title'); return; }
  if (m === 'fullscreen') return toggleFullscreen();
  if (m === 'reset') return confirmBox('Delete saved game?', 'This removes your saved progress. Your character look and settings stay.', 'Delete it', () => { try { localStorage.removeItem('sr-save'); } catch (e) { } refreshTitle(); openSettings(); }, openSettings);
}
function onSettingChange(e) {
  const el = e.target.closest('[data-s]'); if (!el) return;
  const k = el.dataset.s;
  SET[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value / 100 : el.value;
  saveSettings();
  if (k === 'music' || k === 'mvol' || k === 'vol') musicBus();
  if (k === 'sfx' || k === 'vol') SFX.click();
}
function applySettings() {
  document.body.classList.toggle('bigtext', !!SET.big);
  const b = $('#mute'); if (b) { b.textContent = SET.muted ? 'MUTED' : 'SND'; b.classList.toggle('off', SET.muted); }
  if (screen === 'play' && S) { $('#p-time').textContent = SET.timer === 'off' ? 'No timer' : Math.ceil(S.time) + 's'; }
}
function toggleFullscreen() {
  const d = document;
  if (!d.fullscreenElement) { const r = d.documentElement.requestFullscreen && d.documentElement.requestFullscreen(); if (r && r.then) r.then(() => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }).catch(() => { }); }
  else if (d.exitFullscreen) d.exitFullscreen();
}
function refreshTitle() {
  const d = loadGame(), b = $('#go-cont');
  b.hidden = !d;
  if (d) $('#go-cont-info').textContent = `Level ${d.level} · ${rankOf(d.hero, d.villain).n} · ${d.powers.length} power${d.powers.length > 1 ? 's' : ''} · ${d.lives} ${d.lives === 1 ? 'life' : 'lives'}`;
}
function continueGame() {
  const d = loadGame(); if (!d) return;
  G = d; const saved = store.get('sr-look'); if (saved) { G.look = Object.assign(G.look || {}, saved); } if (G.look && !G.look.fig) G.look.fig = rnd(OPT.fig);
  if (G.pendingRoll) openRoll(G.pendingRoll); else goHub();
}
function startNewGame() { newGame(); try { localStorage.removeItem('sr-save'); } catch (e) { } openWardrobe('roll', 'you'); }
function fitStage() {
  if (screen !== 'play') return;
  const wrap = $('.stagewrap'), st = $('.stage'); if (!wrap || !st) return;
  const r = wrap.getBoundingClientRect(), narrow = getComputedStyle($('.playmain')).gridTemplateColumns.split(' ').length < 2;
  let w = narrow ? r.width : Math.min(r.width, (r.height - 8) * 16 / 9);
  st.style.width = Math.max(240, Math.floor(w - 8)) + 'px';
}
let rotateSeen = false;
function maybeRotateHint() {
  if (rotateSeen) return;
  if (matchMedia('(orientation: portrait) and (max-width: 820px)').matches) { rotateSeen = true; $('#rotate').hidden = false; }
}
function onKey(e) {
  if (e.target.closest && e.target.closest('input, select, textarea')) { if (e.key === 'Escape') closeModal(); return; }
  const k = e.key;
  if (!$('#modal').hidden) { if (k === 'Escape') { e.preventDefault(); closeModal(); } return; }
  if (!$('#rotate').hidden) { if (k === 'Escape' || k === 'Enter') $('#rotate').hidden = true; return; }
  if (k === 'Escape' || k === 'p' || k === 'P') { if (screen !== 'title') { e.preventDefault(); openMenu(); } return; }
  if (k === 'm' || k === 'M') { SET.muted = !SET.muted; saveSettings(); return; }
  if (k === 'f' || k === 'F') { toggleFullscreen(); return; }
  if (k === 'Enter' || k === ' ') {
    const go = $('#stamp:not([hidden]) #st-go') || (screen === 'inter' && !$('#i-res').hidden && $('#i-go')) || (screen === 'roll' && !$('#r-btns').hidden && $('#r-ok'));
    if (go) { e.preventDefault(); go.click(); }
    return;
  }
  if (screen === 'play' && S && !S.done) {
    if (/^[1-4]$/.test(k)) { const i = +k - 1; S.sel = i < G.powers.length ? i : -1; SFX.click(); renderPowerBar(); }
    else if (k === 'w' || k === 'W' || k === '0') { S.sel = -1; SFX.click(); renderPowerBar(); }
  } else if (screen === 'hub' && /^([1-3]|Enter| )$/.test(k)) { e.preventDefault(); const b = $(`[data-go="${/\d/.test(k) ? +k - 1 : 0}"]`); if (b) b.click(); }
  else if (screen === 'inter' && /^[1-4]$/.test(k) && !$('#i-choices').hidden) { const b = $(`[data-ch="${+k - 1}"]`); if (b) b.click(); }
}

// ---------------- loop ----------------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
  update(dt, t); drawPlay(t); drawPreviews(t);
  requestAnimationFrame(loop);
}

// ---------------- wiring ----------------
function init() {
  newGame();
  makePreview($('#w-prev'), () => G.look, { bg: '#3a2a6a' });
  makePreview($('#h-prev'), () => G.look, { bg: '#3a2a6a' });
  makePreview($('#t-prev'), () => G.look, { bg: '#ff4d5e', pose: 'win' });
  makePreview($('#e-prev'), () => G.look, { bg: '#ffd23f', pose: 'win' });
  $('#go-new').onclick = () => { SFX.click(); if (loadGame()) confirmBox('Start a new game?', 'Your current save will be overwritten. Your character look is kept.', 'Start over', startNewGame); else startNewGame(); };
  $('#go-cont').onclick = () => { SFX.click(); continueGame(); };
  $('#go-set').onclick = () => { SFX.click(); openSettings(); };
  $('#go-help').onclick = () => { SFX.click(); openModal('How to play', helpHTML()); };
  $('#t-set').onclick = () => { SFX.click(); openSettings(); };
  $('#t-menu').onclick = () => { SFX.click(); openMenu(); };
  $('#p-pause').onclick = () => { SFX.click(); openMenu(); };
  $('#m-body').addEventListener('click', onModalClick); $('#m-body').addEventListener('input', onSettingChange); $('#m-body').addEventListener('change', onSettingChange);
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  $('#rot-ok').onclick = () => { $('#rotate').hidden = true; };
  addEventListener('resize', () => requestAnimationFrame(fitStage));
  document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && S && !S.done && $('#modal').hidden) openMenu(); });
  const kick = () => { audio(); playMusic(MUS.track || 'menu'); }; document.addEventListener('pointerdown', kick, { once: true }); document.addEventListener('keydown', kick, { once: true });
  $('#t-align').parentElement.querySelector('#t-align').hidden = !VILLAINS;
  applySettings();
  $('#go-rand').onclick = () => { SFX.click(); G.look = randomLook(); G.look.outfit = 'civ'; store.set('sr-look', G.look); };
  $('#w-tabs').onclick = wardClick; $('#w-rows').onclick = wardClick;
  $('#w-rand').onclick = () => { SFX.click(); const keep = G.look; G.look = randomLook(); G.look.cos = keep.cos; G.look.outfit = keep.outfit; store.set('sr-look', G.look); renderWardrobe(); };
  $('#w-done').onclick = () => { SFX.click(); if (wardNext === 'roll') openRoll('Your first superpower'); else goHub(); };
  $('#r-ok').onclick = acceptPower;
  $('#r-reroll').onclick = () => { if (G.reroll < 1) return; G.reroll--; SFX.click(); spin(); };
  $('#h-ward').onclick = () => { SFX.click(); openWardrobe('hub', G.level >= 2 ? 'cos' : 'you'); };
  $('#h-cards').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { SFX.click(); startEvent(cards[+b.dataset.go], scenes[+b.dataset.go]); } };
  $('#pbar').onclick = e => { const b = e.target.closest('[data-pw]'); if (!b || !S) return; S.sel = +b.dataset.pw; SFX.click(); renderPowerBar(); };
  $('#i-choices').onclick = e => { const b = e.target.closest('[data-ch]'); if (b) { SFX.click(); chooseInterlude(+b.dataset.ch); } };
  $('#e-more').onclick = () => { SFX.click(); G.endless = true; goHub(); };
  $('#e-new').onclick = () => { SFX.click(); show('title'); };
  $('#e-new').textContent = 'Back to title';
  $('#mute').onclick = () => { SET.muted = !SET.muted; saveSettings(); };
  const c = cv(); c.addEventListener('mousemove', onMove); c.addEventListener('click', onClick); c.addEventListener('mouseleave', () => $('#tip').hidden = true);
  document.addEventListener('keydown', onKey);
  $('#t-stats').textContent = `${POWERS.length} random powers · ${EVENTS.filter(e => e.side === 'H' && !e.boss).length} heroic jobs${VILLAINS ? ` · ${EVENTS.filter(e => e.side === 'V' && !e.boss).length} villainous jobs` : ''} · ${Object.keys(COMBOS).length} power combos · ${INTERLUDES.length} weird interludes`;
  show('title');
  requestAnimationFrame(loop);
}
init();
}
