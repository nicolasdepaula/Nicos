// Downtown Exorcist · js/game/core.js
// Core: shared helpers, options, sound, the save and everyone's stats (the hero and the companions).
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

const D = DX.data, A = DX.art;
const $ = (s, el = document) => el.querySelector(s);
const scr = $('#screen'), hud = $('#hud');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// ------------------------------------------------------------------ what the game keeps in the browser
// localStorage keys, all under one prefix. Each save slot also keeps its previous save as <key>-bak
const STORE = {
  save: (n) => 'downtown-exorcist-save-' + n, // slots 1 to SLOTS, each with a -bak and, late in the story, a -night (story-act1.js)
  slot: 'downtown-exorcist-slot', // the slot in use
  options: 'downtown-exorcist-options',
  achievements: 'downtown-exorcist-achievements', // kept across every save
  gallery: 'downtown-exorcist-gallery', // the story pictures seen, across every save
  upright: 'downtown-exorcist-upright', // retired ("play upright anyway"): cleared at boot
};
try { localStorage.removeItem(STORE.upright); } catch (e) { /* storage may be blocked */ }
// ------------------------------------------------------------------ options (kept apart from the save)
const OPT = Object.assign({ sound: true, music: 0.6, haptics: true, text: 1, speed: 1, fx: 'auto', rites: 'on' }, (() => { try { return JSON.parse(localStorage.getItem(STORE.options)) || {}; } catch (e) { return {}; } })());
const saveOpt = () => { try { localStorage.setItem(STORE.options, JSON.stringify(OPT)); } catch (e) { /* storage may be blocked */ } };
// every pause in the game goes through here, so battle speed shortens them all
const sleep = (ms) => new Promise((r) => setTimeout(() => (slowLeft() > 0 ? setTimeout(r, slowLeft() + 1) : r()), ms / OPT.speed)); // (nothing moves on during slow motion)
// the stage's clock. Everything drawn or timed on the stage (poses, sparks, flashes, what's in the air) reads clock(), not
// performance.now(), so slowMo() can slow all of it down at once: rate times as fast for ms, easing back up to speed at the end
const slow = { t0: 0, ms: 0, rate: 1, lag: 0 };
const slowArea = (u) => slow.rate * u + (u > 0.7 ? ((1 - slow.rate) * (u - 0.7) * (u - 0.7)) / 0.6 : 0); // how much of the slowed time has gone by, u of the way through
function gameTime(r) { // real time to the stage's
  if (slow.ms) {
    const u = (r - slow.t0) / slow.ms;
    if (u >= 1) { slow.lag += slow.ms * (1 - slowArea(1)); slow.ms = 0; } else if (u > 0) return slow.t0 + slow.ms * slowArea(u) - slow.lag;
  }
  return r - slow.lag;
}
const clock = () => gameTime(performance.now());
const slowLeft = () => (slow.ms ? Math.max(0, slow.t0 + slow.ms - performance.now()) : 0);
function slowMo(ms, rate) {
  const r = performance.now(), g = gameTime(r);
  Object.assign(slow, { lag: r - g, t0: r, ms, rate });
}
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// what the end of act 1 plugs into the free days (story-act1.js). wake(): what's said on waking up; morning(): after that, true if
// it takes the day over; night(), away(): what happens at home before he sleeps, who's busy; shut(): no city map; only(): the only pins open; pins(): more of them; map(el): anything else on it;
// go(key): true if that pin is its own; goal(): the journal's
const NEXT = {};
const SLOTS = 12, slotKey = STORE.save; // (SLOT is 'wip' in some of the tests: a save of their own, which earns no achievements)
let SLOT = (() => { try { return Math.min(SLOTS, Math.max(1, +localStorage.getItem(STORE.slot) || 1)); } catch (e) { return 1; } })();
const setSlot = (n) => { SLOT = n; try { localStorage.setItem(STORE.slot, String(n)); } catch (e) { /* ok */ } };

let S = null; // save state

// ------------------------------------------------------------------ safeguards
// report(msg): a bug the game can live with (a missing picture, an unreadable save). It goes to the
// console as an error, once (the tests fail on those), and the game carries on.
const reported = new Set();
const report = (msg) => { if (!reported.has(msg)) { reported.add(msg); console.error('[Downtown Exorcist] ' + msg); } }; // each one once
// An error nobody caught: the player gets a note and a way out (reload, then Continue), instead of a
// screen that silently stops answering
let crashAt = -1e9;
function crashed(err) {
  if (performance.now() - crashAt < 8000 || typeof toast !== 'function') return;
  crashAt = performance.now();
  const msg = String((err && err.message) || err || 'unknown error').slice(0, 140);
  try { toast(`<b>⚠ Something went wrong</b><span>${esc(msg)}. Tap here to reload, then Continue from your last save.</span>`, 10000, () => location.reload()); } catch (e) { /* no toasts yet */ }
}
window.addEventListener('error', (e) => crashed(e.error || e.message));
window.addEventListener('unhandledrejection', (e) => crashed(e.reason));

// ------------------------------------------------------------------ sound (tiny synth blips)
let actx = null;
// a short buzz on phones: a tap, a hit landing on you, a big moment
const BUZZ = { ring: [180, 90, 180], blip: 6, hit: 18, slash: 18, stab: 16, punch: 18, kick: 22, holy: 20, wall: [30, 20, 30], thud: 30, boom: [70, 30, 120], crit: [30, 40, 50], hurt: [40, 30, 40], up: 20 };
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
    // the fight: a sound for each kind of blow (sabre, blade, fist, boot, oath), a swish for a miss,
    // stone for a wall, glass for a mirror, a soft rise for healing
    if (FIGHT_SFX[kind]) { FIGHT_SFX[kind](actx.currentTime); return; }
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

// the pieces the fight sounds are built from: filtered noise swept between two frequencies, and a swept tone
function sNoise(at, dur, vol, type, f0, f1 = f0, q = 1) {
  const n = Math.ceil(actx.sampleRate * dur), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  src.buffer = buf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + dur);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.02, dur / 5)); g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
  src.connect(f).connect(g).connect(actx.destination); src.start(at); src.stop(at + dur + 0.02);
}
function sTone(at, dur, vol, type, f0, f1 = f0) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
  o.connect(g).connect(actx.destination); o.start(at); o.stop(at + dur + 0.02);
}
const FIGHT_SFX = {
  slash: (t) => { sNoise(t, 0.16, 0.35, 'bandpass', 5200, 900, 2.5); sTone(t + 0.03, 0.35, 0.05, 'sine', 2950, 2900); sTone(t + 0.03, 0.3, 0.03, 'sine', 4410, 4400); sNoise(t + 0.09, 0.1, 0.25, 'lowpass', 900); },
  stab: (t) => { sNoise(t, 0.07, 0.3, 'highpass', 3000, 1500); sTone(t + 0.04, 0.12, 0.25, 'triangle', 220, 90); },
  punch: (t) => { sTone(t, 0.14, 0.45, 'sine', 140, 48); sNoise(t, 0.06, 0.3, 'lowpass', 1400, 400); },
  kick: (t) => { sNoise(t, 0.12, 0.18, 'bandpass', 1500, 400, 1.2); sTone(t + 0.05, 0.2, 0.55, 'sine', 120, 38); sNoise(t + 0.05, 0.08, 0.35, 'lowpass', 900, 300); },
  holy: (t) => { sNoise(t, 0.4, 0.18, 'bandpass', 600, 4000, 3); [1046, 1318, 1568, 2093].forEach((f, i) => sTone(t + 0.05 + i * 0.04, 0.6, 0.05, 'sine', f, f * 1.01)); sTone(t + 0.1, 0.25, 0.35, 'sine', 160, 60); },
  swish: (t) => sNoise(t, 0.22, 0.2, 'bandpass', 900, 3500, 1.5),
  wall: (t) => { sNoise(t, 0.55, 0.45, 'lowpass', 500, 90); sTone(t, 0.5, 0.4, 'sine', 70, 35); [0.12, 0.25, 0.33].forEach((d) => sNoise(t + d, 0.08, 0.2, 'bandpass', 1200, 700, 2)); },
  mirror: (t) => { [1760, 2637, 3520, 2217].forEach((f, i) => sTone(t + i * 0.06, 0.9, 0.05, 'sine', f, f)); sNoise(t, 0.5, 0.08, 'highpass', 6000, 9000); },
  heal: (t) => [523, 659, 784, 1046].forEach((f, i) => sTone(t + i * 0.07, 0.5, 0.06, 'sine', f, f * 1.003)),
  // and the story's: doors, glass, a kettle, a monitor, whatever is breathing in the dark
  creak: (t) => { for (let i = 0; i < 16; i++) sNoise(t + i * 0.055 + Math.random() * 0.015, 0.05, 0.1 + 0.05 * Math.random(), 'bandpass', 420 + i * 26 + Math.random() * 90, 380 + i * 24, 14); sTone(t + 0.95, 0.12, 0.2, 'sine', 95, 50); },
  slam: (t) => { sTone(t, 0.3, 0.6, 'sine', 110, 34); sNoise(t, 0.16, 0.5, 'lowpass', 1100, 160); sNoise(t + 0.14, 0.05, 0.12, 'bandpass', 2400, 1800, 4); },
  buzzer: (t) => { sTone(t, 0.7, 0.05, 'square', 118, 117); sTone(t, 0.7, 0.04, 'sawtooth', 236, 234); sNoise(t + 0.72, 0.04, 0.25, 'bandpass', 1900, 1400, 3); },
  glass: (t) => { [0, 0.07, 0.19, 0.24, 0.4].forEach((d) => { sNoise(t + d, 0.09, 0.16, 'highpass', 5200, 7800); sTone(t + d, 0.14, 0.025, 'sine', 2600 + Math.random() * 2600, 2400); }); },
  clap: (t) => [0, 0.75, 1.5, 2.25].forEach((d) => { sNoise(t + d, 0.07, 0.4, 'bandpass', 1500, 900, 1.4); sNoise(t + d + 0.02, 0.2, 0.06, 'bandpass', 1100, 600, 1); }),
  chink: (t) => [0, 0.13, 0.22].forEach((d, i) => { sTone(t + d, 0.22 - i * 0.05, 0.05 - i * 0.012, 'triangle', 3100 - i * 260, 2900 - i * 260); sNoise(t + d, 0.03, 0.12, 'highpass', 4200, 6000); }), // something small and metal on the cobbles
  pop: (t) => [0, 0.32, 0.55, 1.05].forEach((d) => { sNoise(t + d, 0.06, 0.4, 'highpass', 2600, 900); sTone(t + d, 0.16, 0.05, 'sawtooth', 120, 60); }),
  beep: (t) => [0, 1.05, 2.1].forEach((d) => sTone(t + d, 0.16, 0.05, 'sine', 988, 988)),
  kettle: (t) => { sTone(t, 1.6, 0.035, 'sine', 1500, 2350); sTone(t + 0.1, 1.5, 0.02, 'sine', 1520, 2390); sNoise(t, 1.6, 0.05, 'highpass', 3000, 5200); },
  drip: (t) => [0, 0.9, 1.5].forEach((d) => { sTone(t + d, 0.09, 0.12, 'sine', 700, 1700); sTone(t + d + 0.1, 0.16, 0.03, 'sine', 1300, 1700); }),
  thump: (t) => [0, 0.27, 0.54, 0.81, 1.08].forEach((d) => { sTone(t + d, 0.18, 0.55, 'sine', 90, 36); sNoise(t + d, 0.05, 0.12, 'lowpass', 500, 200); }),
  bell: (t) => [0, 1.5].forEach((d) => [[196, 0.16], [392, 0.09], [470, 0.06], [588, 0.05], [784, 0.03]].forEach(([f, v]) => sTone(t + d, 2.6, v, 'sine', f, f * 0.999))),
  thud: (t) => { sTone(t, 0.26, 0.5, 'sine', 96, 34); sNoise(t, 0.12, 0.28, 'lowpass', 700, 160); }, // a boss's blow
  boom: (t) => { sTone(t, 0.8, 0.75, 'sine', 88, 24); sNoise(t, 0.6, 0.55, 'lowpass', 900, 70); sNoise(t + 0.1, 0.35, 0.12, 'bandpass', 1500, 500, 1.5); }, // ...his biggest, or him hitting the ground
  slowmo: (t) => { sTone(t, 2, 0.32, 'sine', 130, 30); sTone(t, 2, 0.05, 'sawtooth', 98, 40); sNoise(t, 1.9, 0.16, 'lowpass', 1600, 120); },
  toll: (t) => [[294, 0.13], [588, 0.08], [705, 0.05], [882, 0.04], [1176, 0.03]].forEach(([f, v]) => sTone(t, 2.1, v, 'sine', f, f * 0.999)), // the rites (rites.js): one toll of the bell,
  ember: (t) => { sNoise(t, 0.14, 0.12, 'bandpass', 3800, 1600, 2); sTone(t, 0.3, 0.04, 'sine', 880, 1320); }, // ...a mark catching fire,
  strain: (t) => { sTone(t, 0.6, 0.13, 'sawtooth', 92, 128); sNoise(t, 0.5, 0.12, 'bandpass', 420, 760, 4); }, // ...somebody at the end of what they can take,
  beat: (t) => { sTone(t, 0.12, 0.34, 'sine', 62, 40); sTone(t + 0.16, 0.12, 0.22, 'sine', 56, 38); }, // ...their heart,
  stakein: (t) => { sTone(t, 0.12, 0.45, 'triangle', 210, 70); sNoise(t, 0.05, 0.35, 'highpass', 2400, 1200); sTone(t + 0.02, 0.22, 0.4, 'sine', 90, 36); }, // ...and a stake
  aura: (t) => { sTone(t, 1.2, 0.5, 'sine', 36, 74); sTone(t + 0.15, 1.1, 0.12, 'sawtooth', 58, 43); sNoise(t, 1.3, 0.3, 'lowpass', 140, 620); },
  sting: (t) => { [1244, 1318, 1397, 1864].forEach((f, i) => sTone(t + i * 0.012, 1.3, 0.035, 'sawtooth', f, f * (i % 2 ? 1.03 : 0.96))); sTone(t, 0.7, 0.55, 'sine', 70, 28); sNoise(t, 0.25, 0.2, 'bandpass', 3200, 900, 2); }, // something you didn't want to see
  whisper: (t) => { for (let i = 0; i < 9; i++) sNoise(t + i * 0.16 + Math.random() * 0.06, 0.1 + Math.random() * 0.1, 0.05 + 0.04 * Math.random(), 'bandpass', 1500 + Math.random() * 2600, 1200 + Math.random() * 2200, 7); },
  breath: (t) => { sNoise(t, 1.5, 0.13, 'bandpass', 260, 620, 2.2); sNoise(t + 1.7, 1.9, 0.15, 'bandpass', 560, 180, 2.2); sTone(t + 1.7, 1.7, 0.05, 'sawtooth', 52, 38); }, // something big, breathing
  giggle: (t) => [0, 0.13, 0.25, 0.36, 0.5, 0.62].forEach((d, i) => { const f = 880 + 130 * ((i * 2) % 3); sTone(t + d, 0.1, 0.045, 'triangle', f, f * 1.22); sTone(t + d + 0.34, 0.12, 0.014, 'triangle', f, f * 1.2); }),
  sob: (t) => [0, 0.42, 0.78, 1.5].forEach((d, i) => { sTone(t + d, i === 3 ? 0.9 : 0.3, 0.05, 'triangle', 520 - i * 25, 380 - i * 20); sNoise(t + d, 0.25, 0.03, 'bandpass', 900, 600, 4); }),
  cry: (t) => [0, 0.95, 1.9].forEach((d) => { sTone(t + d, 0.7, 0.04, 'sawtooth', 430, 560); sTone(t + d + 0.02, 0.7, 0.03, 'triangle', 860, 1090); }), // a baby, a long way off
  rope: (t) => [0, 1.25, 2.5].forEach((d) => { for (let i = 0; i < 9; i++) sNoise(t + d + i * 0.06, 0.05, 0.1, 'bandpass', 300 + i * 16, 280 + i * 14, 16); }),
  scream: (t) => { [[620, 1480], [660, 1390], [930, 1980]].forEach(([a, b], i) => { sTone(t + i * 0.02, 0.5, 0.05, 'sawtooth', a, b); sTone(t + 0.45, 1.1, 0.09, 'sawtooth', b, a * 0.7); }); sNoise(t, 1.5, 0.22, 'bandpass', 1300, 2600, 2.5); },
};
// the picture jolts for a moment: a blow, a slammed door, something big arriving. amp: how far, in pixels on a 1280-wide stage
function quake(ms = 500, amp = 7) {
  const cv = stage && stage.cv; if (!cv || !cv.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const n = Math.max(4, Math.round(ms / 55)), px = amp * clamp(cv.clientWidth / 1280, 0.6, 1.4), k = (i) => 1 - i / n;
  const shake = Array.from({ length: n + 1 }, (_, i) => ({ transform: `scale(${(1 + (0.006 + amp * 0.0021) * Math.min(1, k(i) * 1.6)).toFixed(4)}) translate(${(i === n ? 0 : (i % 2 ? 1 : -1) * k(i) * px).toFixed(1)}px, ${(((i % 3) - 1) * k(i) * px * 0.6).toFixed(1)}px)` })); // (a touch bigger while it shakes, so no edge shows)
  [cv, stage.ov].forEach((el) => el.animate(shake, { duration: ms, easing: 'linear' })); // the names and numbers over it move along
}
// the camera closes in on a spot of the stage (fx, fy: shares of it), holds, and lets go
function stageZoom(fx, fy, z, ms) {
  if (!stage || !stage.cv.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  [stage.cv, stage.ov].forEach((el) => { const s = +el.style.scale || 1; z = Math.max(z, s); // (where the camera already is: handheld())
    el.style.transformOrigin = `${(fx * 100).toFixed(1)}% ${(fy * 100).toFixed(1)}%`;
    el.animate([{ scale: s, easing: 'cubic-bezier(.1,.8,.3,1)' }, { scale: Math.max(s, z * 0.97), offset: 0.25, easing: 'linear' }, { scale: z, offset: 0.76, easing: 'cubic-bezier(.4,0,.2,1)' }, { scale: s }], { duration: ms }).onfinish = () => (el.style.transformOrigin = ''); });
}

// ------------------------------------------------------------------ the rain, heard: a loop of noise that swells and fades with what's on screen
// level: 0 none, 1 a downpour, anything in between; under 0, the same outside a window
let rainAmb = null;
function rainSound(level) {
  if (!actx || actx.state !== 'running') return;
  const out = Math.round(clamp(Math.abs(level), 0, 1) * 25) / 25, want = OPT.sound && out ? (level < 0 ? 0.085 * out : 0.05 + 0.2 * out) * (0.5 + OPT.music * 0.6) : 0;
  if (!rainAmb) {
    if (!want) return;
    const n = actx.sampleRate * 4, buf = actx.createBuffer(2, n, actx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let b = 0;
      for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = b * 3 + w * 0.25 + (Math.random() < 0.0009 ? (Math.random() - 0.5) * 1.6 : 0); } } // a hiss, a rumble, and drops
    const src = actx.createBufferSource(), lo = actx.createBiquadFilter(), hi = actx.createBiquadFilter(), g = actx.createGain();
    src.buffer = buf; src.loop = true; lo.type = 'lowpass'; lo.frequency.value = 2600; hi.type = 'highpass'; hi.frequency.value = 140; g.gain.value = 0;
    src.connect(hi).connect(lo).connect(g).connect(actx.destination); src.start();
    rainAmb = { g, lo, lvl: -1 };
  }
  if (rainAmb.lvl === want) return;
  rainAmb.lvl = want;
  const t = actx.currentTime; rainAmb.g.gain.cancelScheduledValues(t); rainAmb.g.gain.setValueAtTime(rainAmb.g.gain.value, t); rainAmb.g.gain.linearRampToValueAtTime(want, t + 1.5);
  rainAmb.lo.frequency.setTargetAtTime(level < 0 ? 620 : 1300 + 2300 * out, t, 0.5);
}

// ------------------------------------------------------------------ save / stats
const SAVE_V = 3;
// how hard the fights are, chosen at New game and changeable in Options (S.diff). hp: enemy HP; hit: enemy damage;
// enrage: the share of HP at which a boss gets angry (0: never)
const DIFFS = {
  story: { name: 'Story', hp: 0.6, hit: 0.55, enrage: 0, txt: 'For the story. Fights are a lot easier, and bosses never get enraged.' },
  normal: { name: 'Normal', hp: 1, hit: 1, enrage: 0.5, txt: 'The game as it\'s meant to be: hard. You will need items and a plan.' },
  hard: { name: 'Hard', hp: 1.2, hit: 1.2, enrage: 0.6, txt: 'For the stubborn. Enemies are tougher, hit harder, and bosses lose their temper sooner.' },
};
const diff = () => DIFFS[(S && S.diff) || 'normal'] || DIFFS.normal;
function newState(name, skipTutorial, job, dif = 'normal') {
  const s = {
    v: SAVE_V, name, diff: dif, ilm: null, outfit: null, tut: skipTutorial ? 0 : 1, seen: {}, day: null, task: null, cem: null, sch: null, fin: null, r2: 0, aff: {}, hang: {}, affEv: {}, cured: {}, oldDay: 0, folk: {}, lvl: 1, xp: 0, cash: 25, kos: 0,
    base: { maxHp: 42, maxSp: 9, str: 7, def: 5, agi: 6, vit: 2, ins: 2, wil: 2 }, apts: 0,
    items: { bandage: 2, energy: 1 },
    // gear: what each of you wears (ids from WEAPONS / GEAR), and the spare pieces you carry
    eq: { hero: { ...noGear(), torso: D.CLOTHES.hero, legs: 'jeans', feet: 'sneakers' }, ally: { ...noGear(), torso: D.CLOTHES.sayu, feet: 'combat_boots' }, ally2: noGear() },
    sore: {}, cast: {}, inv: {}, abil: {}, known: {}, dex: {}, cdx: {}, play: 0, wins: 0, rites: noRites(), // sore: how whoever's left the party was when they did (applyParty())
  };
  if (job && D.JOBS[job]) { s.job = job; s.base[D.JOBS[job].attr] += 2; } // what he does for a living: +2 to one attribute
  s.hp = s.base.maxHp + 4 * s.base.vit; s.sp = s.base.maxSp + 2 * s.base.wil;
  return s;
}
const noRites = () => ({ know: {}, n: {}, clean: {} }); // the rites (rites.js): which ones he's been taught, and how many of each he's done, and done cleanly
const noGear = () => Object.fromEntries(D.SLOTS.map(([k]) => [k, null]));
// everybody's own clothes (D.CLOTHES): what's on their torso whenever nothing else is. id: 'hero', or a companion's. dress() puts them on, or changes the hero's when his look has changed
const clothesOf = (id, s = S) => D.CLOTHES[id === 'hero' ? s.outfit || 'hero' : realOf(id)];
const dress = (id, eq, s = S) => { if (eq && (!eq.torso || (D.GEAR[eq.torso] || {}).clothes)) eq.torso = clothesOf(id, s) || null; return eq; };
const itemOf = (id) => D.WEAPONS[id] || D.GEAR[id];
const slotOf = (id) => (D.WEAPONS[id] ? 'weapon' : D.GEAR[id].slot);
const worn = (who) => Object.values(S.eq[who]).filter(Boolean).map(itemOf);
// moves past the basics: the hero's (D.SKILLS) and each companion's own (AL(who).tree, in D.ALLY_SKILLS),
// all learned on their own as they level up
const skillDefs = (who) => (isMate(who) ? D.ALLY_SKILLS : D.SKILLS);
const treeOf = (who) => (isMate(who) ? AL(who).tree || (eased(who) ? D.ALLIES[AL(who).of].tree : []) : Object.keys(D.SKILLS));
const learned = (who) => Object.fromEntries(treeOf(who).filter((id) => lvOf(who) >= (skillDefs(who)[id].lvl || 1)).map((id) => [id, 1]));
// the oath skills somebody can use: the fourth one comes at level 15 (lvl)
const oathReady = (k, lvl) => !k.lvl || (!!S && (lvl ?? S.lvl) >= k.lvl); // (lvl: theirs, for a companion)
const listOf = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0] || ''); // this, that and the other
const oathsOf = (who) => (isMate(who) ? AL(who).skills.map((id) => D.ALLY_SKILLS[id]) : S && S.oath ? D.OATH_SKILLS[S.oath] : []);
// the companions' learned passive moves (+2 Guard and the like)
const passive = (k, who = 'hero') => Object.keys(learned(who)).reduce((t, id) => t + ((skillDefs(who)[id].passive || {})[k] || 0), 0);
// abilities (D.ABILITIES): the books in Grenkov's library, the hero's only. S.abil: { book id: rank 1 to 5 }.
// They open in the library (S.seen.library); from then on, one ability point every second level
const abOpen = () => !!(S && S.seen && S.seen.library);
const abLv = (id) => (S && S.abil && S.abil[id]) || 0;
const ab = (id) => Math.min(4, abLv(id)) * D.ABILITIES[id].per; // ranks 1 to 4: the book's bonus
const abTop = (id) => abLv(id) >= 5; // rank 5: its special
const abSpent = () => Object.values((S && S.abil) || {}).reduce((t, n) => t + n, 0);
const abPts = () => (abOpen() ? Math.max(0, Math.floor(S.lvl / 2) - abSpent()) : 0);
// a book that only shows once you know what it's about (k.seen: an S.seen key; the witches' book)
const bookOut = (id) => { const k = D.ABILITIES[id]; return !k.seen || !!(S && S.seen && S.seen[k.seen]); };
const abStat = (k) => Object.keys(D.ABILITIES).reduce((t, id) => t + ((D.ABILITIES[id].stats || []).includes(k) ? ab(id) : 0), 0);
// the hero has an ability point to spend (and a book left to read further)
const pending = (who) => who === 'hero' && !!S && !FREE && abPts() > 0 && Object.keys(D.ABILITIES).some((id) => bookOut(id) && abLv(id) < 5);
const apPending = (who) => who === 'hero' && !!S && S.apts > 0 && !B;
const pendingAll = () => !!S && (pending('hero') || (S.apts > 0 && !B));
const bonus = (who, k) => worn(who).reduce((t, g) => t + (g[k] || 0), 0) + passive(k, who);
// share of a damage type that someone's gear blocks (capped)
const resOf = (who, type) => Math.min(0.6, worn(who).reduce((t, g) => t + ((g.res || {})[type] || 0), 0));
// a principle weapon lifts its principle's attribute; an exorcist's oath lifts theirs
const prBonus = (who, k) => { const w = weaponOf(who), wp = w && D.WEAPONS[w].pr, op = prOfWho(who);
  return (wp && D.PR_ATTR[wp] === k ? D.WEAPON_BONUS : 0) + (op && D.PR_ATTR[op] === k ? D.OATH_BONUS : 0); };
const derived = (k, get) => (k === 'maxHp' ? 4 * get('vit') : k === 'maxSp' ? 2 * get('wil') : 0);
const lighter = (who) => (B && bst(who) && bst(who).burden > 0 ? 10 : 0); // Sharing the Burden: Blanche has some of the weight
const stat = (k) => (S.base[k] || 0) + (k === 'agi' ? lighter('hero') : 0) + bonus('hero', k) + prBonus('hero', k) + abStat(k) + derived(k, stat);
// the companions: two slots beside the hero. 'ally' (S.allyId, S.ally, S.eq.ally) and 'ally2'
// (S.allyId2, S.ally2, S.eq.ally2). They grow with their own level (S.cast); S.ally / S.ally2 hold their
// current HP / SP while they're in the party (null when the slot is empty)
const MATES = ['ally', 'ally2'];
const isMate = (who) => who === 'ally' || who === 'ally2';
// a companion's own gear that never comes off (Isabella's Colada): its id, or null
const boundOf = (who, slot) => (isMate(who) && ((AL(who) || {}).bound || {})[slot]) || null;
const bareHands = (who) => isMate(who) && !!(AL(who) || {}).bare; // John: no weapon, ever
const idOf = (who) => (who === 'ally2' ? S && S.allyId2 : (S && S.allyId) || 'sayu');
const AL = (who = 'ally') => D.ALLIES[idOf(who) || 'sayu'];
// levels: S.lvl is the hero's, S.cast[id] = { lvl, xp } everybody else's. Until the party is yours to pick (rosterOpen(), city.js), and until somebody's first XP after joining, they're
// at the hero's level. Whoever fights beside him gets the same XP he does; whoever doesn't gets BENCH_XP of it, so nobody falls far behind (gainXp(), combat.js)
const BENCH_XP = 0.75;
const lvFor = (id) => (S && S.cast && S.cast[id] ? S.cast[id].lvl : S ? S.lvl : 1);
const lvOf = (who) => (isMate(who) ? lvFor(idOf(who)) : S.lvl);
const castFor = (id, lvl, xp = 0) => ((S.cast = S.cast || {})[id] = S.cast[id] || { lvl, xp });
const realOf = (id) => (D.ALLIES[id] || {}).of || id; // who somebody is when they are holding back (four.js): their gear, wounds and bonds are the same person's
const oneEach = (ids) => ids.filter((id, i) => ids.findIndex((o) => realOf(o) === realOf(id)) === i); // never two of the same person
const eased = (who) => !!(AL(who).own && S.seen && S.seen.four); // not holding back, but not in the last fight either: their everyday numbers
const aStat = (k, who = 'ally') => ((eased(who) ? AL(who).own : AL(who)).base[k] ?? 2) + (k === 'agi' ? lighter(who) : 0) + Math.floor(((eased(who) ? AL(who).own : AL(who)).grow[k] || 0) * (lvOf(who) - 1)) + bonus(who, k) + prBonus(who, k) + derived(k, (j) => aStat(j, who));
const realId = (who) => AL(who).of || idOf(who); // who they are, whether or not they're holding back (D.ALLIES: of)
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
  S.gear = S.gear || {}; if (was && S.eq[who]) S.gear[realOf(was)] = S.eq[who];
  S[key] = id; S.eq[who] = S.gear[realOf(id)] || { ...noGear(), ...gear };
  Object.assign(S.eq[who], (D.ALLIES[id] || {}).bound || {}); // what's theirs alone (Colada) is always in hand
  dress(id, S.eq[who]);
}
// the second slot empties (they keep their gear for later)
function dropAlly2() { if (S.allyId2) { S.gear = S.gear || {}; S.gear[realOf(S.allyId2)] = S.eq.ally2; } S.ally2 = null; S.allyId2 = null; S.eq.ally2 = noGear(); }
// everyone back to full
function fullHeal() { S.sore = {}; S.hp = stat('maxHp'); S.sp = stat('maxSp'); matesIn().forEach((w) => { S[w].hp = aStat('maxHp', w); S[w].sp = aStat('maxSp', w); }); }
// after a defeat: everyone back on their feet, with half their HP at least, and their SP
function comeTo() {
  S.hp = Math.max(S.hp, Math.ceil(stat('maxHp') / 2)); S.sp = stat('maxSp');
  matesIn().forEach((w) => { S[w].hp = Math.max(S[w].hp, Math.ceil(aStat('maxHp', w) / 2)); S[w].sp = aStat('maxSp', w); });
}
const xpNext = (lvl = S.lvl) => Math.round(25 * lvl ** 1.6);
// The save: one per slot. Each save first copies the one before it to <key>-bak, and a save that
// can't be read falls back to that copy. Saving never throws (storage can be full or blocked)
let saveWarned = false;
function save() {
  if (FREE || !S) return;
  codexCheck(); achSync(S); S.saved = Date.now();
  const k = slotKey(SLOT);
  try {
    const prev = localStorage.getItem(k);
    if (prev) localStorage.setItem(k + '-bak', prev);
    localStorage.setItem(k, JSON.stringify(S));
  } catch (e) {
    if (!saveWarned) { saveWarned = true; toast(`<b>⚠ Couldn't save</b><span>The browser's storage is full or blocked: progress may not be kept.</span>`, 7000); }
  }
}
function loadSave(n = SLOT) {
  const k = slotKey(n), raw = (() => { try { return localStorage.getItem(k); } catch (e) { return null; } })();
  if (!raw) return null; // an empty slot
  const s = readSave(k);
  if (s) return s;
  report(`the save in slot ${n} couldn't be read; loading the one before it`);
  return readSave(k + '-bak');
}
// a save from storage: null if it's missing or unreadable. SAVE_V is the save's format: when its
// shape changes, either bring older saves up to date here (a line per change) or raise SAVE_V
// (older saves then stop loading)
const readSave = (key) => { try { return saveFrom(localStorage.getItem(key)); } catch (e) { return null; } };
function saveFrom(raw) { // the same for the text of one, wherever it comes from (a backup: saves.js)
  try {
    const s = JSON.parse(raw);
    if (s && s.v === 2) { s.v = 3; if (s.ch === 2) { s.ch = 1; s.chStep = s.chStep || 'call'; } else if (s.ch >= 3) s.ch -= 1; } // chapters 1 and 2 became one
    if (s && s.ch === 2 && s.chStep === 'end') { s.ch = 3; s.chStep = null; } // chapter 2's last step became chapter 3's start
    if (s && s.ch === 3 && s.chStep === 'roam4') { s.ch = 4; s.chStep = null; } // the free days after chapter 3 became chapter 4
    if (s) { s.aff = s.aff || {}; s.hang = s.hang || {}; s.affEv = s.affEv || {}; s.folk = s.folk || {}; s.cured = s.cured || {}; } // chapter 3's days: affection with each colleague, the last scene with each, and the affection events seen
    if (!s || s.v !== SAVE_V || !s.base || !s.eq) return null;
    if (s.known) Object.keys(s.known).forEach((id) => { if (D.ENEMIES[id] && !D.infernal(D.ENEMIES[id])) delete s.known[id]; }); // people take every damage type the same now: forget what older saves noted
    delete s.justice; // the old street rank, gone
    // Isabella's 'Consecrated sabre' became Colada, hers alone: back in her hand, out of the backpack
    const reSabre = (eq) => { if (eq && eq.weapon === 'oath_sabre') eq.weapon = 'colada'; };
    Object.values(s.eq).forEach(reSabre); Object.values(s.gear || {}).forEach(reSabre);
    if (s.gear && s.gear.isabella) s.gear.isabella.weapon = 'colada';
    ['ally', 'ally2'].forEach((w) => { if (s[w === 'ally' ? 'allyId' : 'allyId2'] === 'isabella' && s.eq[w]) { if (s.eq[w].weapon && s.eq[w].weapon !== 'colada') s.inv[s.eq[w].weapon] = (s.inv[s.eq[w].weapon] || 0) + 1; s.eq[w].weapon = 'colada'; } });
    delete s.inv.oath_sabre; delete s.inv.colada;
    if (!DIFFS[s.diff]) s.diff = 'normal'; // older saves: the game as it was
    if (s.cem === undefined) s.cem = null; // chapter 3, the old cemetery: what's left to find (story-ch3.js)
    s.sch = s.sch || null; // St. Cassian's College (story-ch3.js)
    s.cast = s.cast || {}; // everybody's own level (older saves: they all start from his)
    s.rites = Object.assign(noRites(), s.rites); // the rites (rites.js: riteKnown() goes by how far along he is, for saves from before them)
    s.fin = s.fin || null; // the end of act 1
    if (s.fin && s.seen && (s.fin.n > 4 || (s.fin.seen || {})[4])) s.seen.sayuIn = 1; // (saves from before Sayu joined in on the fourth day)
    s.r2 = s.r2 || (s.chStep === 'roam2' ? 14 : 0); // the first free day after the revenant: day 14, unless noted
    s.abil = s.abil || {}; delete s.skills; delete s.pts; delete s.askills; // skill points gave way to abilities (moves now come with levels)
    dress('hero', s.eq.hero, s); dress(s.allyId || 'sayu', s.eq.ally, s); if (s.allyId2) dress(s.allyId2, s.eq.ally2, s); Object.entries(s.gear || {}).forEach(([id, eq]) => dress(id, eq, s)); // everybody's own clothes (older saves: nothing on)
    return s;
  } catch (e) { return null; }
}
