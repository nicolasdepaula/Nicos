// ============================================================
//  SUPER RANDOM — settings, sound effects, chiptune music
// ============================================================
// ---------------- sound ----------------
const SET_DEF = { muted: false, vol: 0.8, sfx: true, music: true, mvol: 0.5, shake: true, text: 'normal' };
const SET = Object.assign({}, SET_DEF, (() => { try { return JSON.parse(localStorage.getItem('sr2-settings')) || {}; } catch (e) { return {}; } })());
function saveSettings() { try { localStorage.setItem('sr2-settings', JSON.stringify(SET)); } catch (e) { } if (typeof applySettings === 'function') applySettings(); if (typeof MUS !== 'undefined' && MUS.gain) musicBus(); }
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
  fx: e => { const i = Math.max(0, EFFECT_KEYS.indexOf(e)); tone(180 + (i % 10) * 70, 0.2, ['square', 'sawtooth', 'triangle'][i % 3], 0.05, 90 + (i % 7) * 60); },
  hit: () => { tone(160, 0.12, 'square', 0.08, 60); tone(90, 0.1, 'sawtooth', 0.05, 40, 0.02); },
  crit: () => { tone(300, 0.08, 'square', 0.08, 120); tone(140, 0.2, 'sawtooth', 0.07, 50, 0.05); },
  heal: () => [523, 659, 784].forEach((f, i) => tone(f, 0.12, 'triangle', 0.06, 0, i * 0.06)),
  up: () => [392, 494, 587].forEach((f, i) => tone(f, 0.08, 'square', 0.04, 0, i * 0.05)),
  down: () => [587, 494, 392].forEach((f, i) => tone(f, 0.08, 'square', 0.04, 0, i * 0.05)),
  step: () => tone(90, 0.03, 'triangle', 0.02),
  bump: () => tone(110, 0.06, 'square', 0.04),
  enc: () => { [880, 660, 880, 660, 1046].forEach((f, i) => tone(f, 0.07, 'square', 0.05, 0, i * 0.06)); },
  faint: () => tone(400, 0.6, 'triangle', 0.08, 60),
  coin: () => { tone(988, 0.06, 'square', 0.04); tone(1318, 0.18, 'square', 0.04, 0, 0.06); },
  fanfare: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i === 5 ? 0.5 : 0.12, 'square', 0.05, 0, i * 0.11)),
  boom: () => { tone(90, 0.6, 'sawtooth', 0.1, 30); tone(60, 0.5, 'square', 0.06, 25, 0.05); },
  whoosh: () => tone(300, 0.4, 'triangle', 0.06, 1200),
  // thunder: a crack, then low noise rumbling away
  thunder: () => {
    if (SET.muted || !SET.sfx || !audio()) return;
    try {
      const len = Math.floor(AC.sampleRate * 3.2), buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
      let b = 0;
      for (let i = 0; i < len; i++) { b = b * 0.985 + (Math.random() * 2 - 1) * 0.15; d[i] = b * (1 + 0.6 * Math.sin(i / AC.sampleRate * 7)); }
      const src = AC.createBufferSource(); src.buffer = buf;
      const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(900, AC.currentTime); f.frequency.exponentialRampToValueAtTime(120, AC.currentTime + 2.5);
      const g = AC.createGain(), v = 0.9 * SET.vol, t = AC.currentTime;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.04); g.gain.exponentialRampToValueAtTime(v * 0.5, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.1);
      src.connect(f); f.connect(g); g.connect(AC.destination); src.start(t);
    } catch (e) { }
  },
};
// ---------------- music: a tiny chiptune tracker ----------------
// Melodies are written on an 8th-note grid ('-' holds, '.' rests). Chords drive the bass and arpeggio.
const SONGS = {
  title: { bpm: 132, swing: 0, drums: 'drive', chords: 'C G Am F C G F G',
    mel: 'G4 - C5 - E5 - G5 - | F5 - E5 - D5 - . G4 | A4 - C5 - E5 - A5 - | G5 - F5 - E5 - D5 - | C5 E5 G5 C6 - B5 A5 G5 | D5 G5 B5 D6 - C6 B5 A5 | A5 - G5 F5 E5 - F5 - | G5 - - - G5 A5 B5 .' },
  town: { bpm: 122, swing: 0, drums: 'pop', chords: 'C Am F G C Am F|G C',
    mel: 'E5 G5 C6 - B5 G5 E5 G5 | A5 - G5 E5 C5 E5 A5 G5 | F5 A5 C6 - A5 F5 C6 A5 | G5 - B5 D6 - B5 G5 F5 | E5 G5 C6 - E6 D6 C6 B5 | A5 C6 E6 - D6 C6 A5 G5 | F5 A5 C6 A5 G5 B5 D6 B5 | C6 - G5 E5 C5 - . .' },
  battle: { bpm: 144, swing: 0, drums: 'drive', chords: 'Dm Bb C A Dm Bb Gm A',
    mel: 'D5 . F5 A5 . F5 D5 . | D5 . F5 Bb5 - A5 F5 . | E5 . G5 C6 - G5 E5 G5 | A5 - C#6 - E6 - C#6 A5 | D6 - A5 F5 D5 F5 A5 D6 | C6 Bb5 A5 F5 D5 F5 Bb5 - | G5 Bb5 D6 Bb5 G5 A5 Bb5 C6 | C#6 - A5 - E5 - . .' },
  boss: { bpm: 162, swing: 0, drums: 'boss', chords: 'Am Am F E Am Am G E',
    mel: 'A4 A4 C5 A4 E5 A4 D5 C5 | A4 A4 C5 A4 G5 F5 E5 D5 | F5 - E5 - C5 - A4 - | E5 G#5 B5 G#5 E5 - D5 - | A5 - A5 G5 A5 - C6 B5 | A5 G5 E5 C5 A4 - . A4 | G5 - D5 - B4 - G4 - | E5 - G#5 - B5 - E6 -' },
  hideout: { bpm: 108, swing: 0.18, drums: 'tiptoe', chords: 'F G Em Am Dm G C C',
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
