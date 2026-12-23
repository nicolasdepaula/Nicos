// The spare band: small original loops played by a WebAudio synth, with no audio files at all. The real soundtrack is js/music.js;
// this only plays when one of its files can't be had (no connection, the page opened straight from a folder).
// Each track is a loop of bars, one chord a bar, sixteen steps a bar: a pad holding the chord,
// a bass line, an arpeggio or music box, and drums for the fights. Switching tracks crossfades.
//   DX.synth.play(ctx, name)   start (or switch to) a track; name null = silence
//   DX.synth.volume(v)         0..1
window.DX = window.DX || {};
DX.synth = (() => {
  const N = (m) => 440 * 2 ** ((m - 69) / 12);
  // chords as MIDI notes, low to high
  const C = {
    Am: [57, 60, 64], F: [53, 57, 60], C: [48, 55, 60, 64], G: [55, 59, 62], Em: [52, 55, 59], Dm: [50, 53, 57],
    Dm7: [50, 53, 57, 60], Gm7: [55, 58, 62, 65], Bbmaj7: [46, 50, 53, 57], A7: [45, 49, 52, 55], Fmaj7: [53, 57, 60, 64],
    Cmaj7: [48, 52, 55, 59], Bb: [46, 50, 53], Gm: [55, 58, 62], A: [57, 61, 64], E: [52, 56, 59], D: [50, 54, 57], B: [47, 51, 54],
    Am7: [57, 60, 64, 67], Em7: [52, 55, 59, 62], Gmaj7: [55, 59, 62, 66], Dmaj7: [50, 54, 57, 61], Bm7: [47, 50, 54, 57], Ebmaj7: [51, 55, 58, 62], Abmaj7: [44, 48, 51, 55],
    Cm: [48, 51, 55], Ab: [44, 48, 51], Fm: [53, 56, 60], Ddim: [50, 53, 56], Ebaug: [51, 55, 59],
  };
  const TRACKS = {
    // the title and the city at night: slow, rainy, a little lonely
    title: { bpm: 66, bars: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'Em'], pad: 0.05, bass: [0, 8], arp: [0, 3, 6, 10, 12], arpOct: 12, arpVol: 0.05, bell: 0.4 },
    // daytime story scenes: warmer, gently moving
    calm: { bpm: 84, bars: ['Fmaj7', 'Em', 'Dm7', 'Cmaj7', 'Fmaj7', 'Em', 'Dm7', 'G'], pad: 0.04, bass: [0, 6, 10], arp: [0, 2, 4, 6, 8, 10, 12, 14], arpOct: 12, arpVol: 0.04, bell: 0.25 },
    // the haunted house: a drone, and a music box that's slightly wrong
    eerie: { bpm: 52, bars: ['Dm', 'Ddim', 'Dm', 'Ebaug', 'Dm', 'Bb', 'Gm', 'A'], pad: 0.045, bass: [0], arp: [0, 5, 7, 12], arpOct: 24, arpVol: 0.045, bell: 1, detune: 14 },
    // the city map by day: unhurried, a soft beat under it, the kind of thing on in a café
    cityday: { bpm: 88, bars: ['Fmaj7', 'Em7', 'Dm7', 'Cmaj7', 'Fmaj7', 'Em7', 'Am7', 'G'], pad: 0.035, bass: [0, 7, 10], arp: [2, 6, 9, 14], arpOct: 12, arpVol: 0.045, bell: 0.6, kick: [0, 10], hat: [4, 12], drumVol: 0.45 },
    // the city map at night: slower, darker, the rain doing most of the work
    citynight: { bpm: 70, bars: ['Am7', 'Fmaj7', 'Cmaj7', 'Em7', 'Am7', 'Fmaj7', 'Dm7', 'E'], pad: 0.04, bass: [0, 10], arp: [0, 6, 11], arpOct: 12, arpVol: 0.04, bell: 0.85, kick: [0], hat: [8], drumVol: 0.3 },
    // time with one of them: a music box, warm chords
    tender: { bpm: 72, bars: ['Dmaj7', 'Bm7', 'Gmaj7', 'A', 'Dmaj7', 'Bm7', 'Em7', 'A'], pad: 0.04, bass: [0, 8], arp: [0, 3, 6, 8, 11, 14], arpOct: 24, arpVol: 0.035, bell: 1 },
    // fights
    battle: { bpm: 138, bars: ['Em', 'C', 'D', 'B', 'Em', 'C', 'Am', 'B'], pad: 0.025, bass: [0, 2, 4, 6, 8, 10, 12, 14], bassOct: -12, arp: [0, 3, 6, 8, 11, 14], arpOct: 12, arpVol: 0.035, kick: [0, 6, 8], snare: [4, 12], hat: [2, 6, 10, 14] },
    ghost: { bpm: 124, bars: ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'Ebaug', 'A'], pad: 0.03, bass: [0, 3, 6, 8, 11, 14], bassOct: -12, arp: [0, 4, 8, 12], arpOct: 24, arpVol: 0.04, bell: 0.7, kick: [0, 8, 11], snare: [4, 12], hat: [2, 6, 10, 14], detune: 8 },
    boss: { bpm: 150, bars: ['Cm', 'Ab', 'Bb', 'G', 'Cm', 'Ab', 'Fm', 'G'], pad: 0.03, bass: [0, 1, 2, 4, 6, 8, 9, 10, 12, 14], bassOct: -12, arp: [0, 2, 3, 6, 8, 10, 11, 14], arpOct: 12, arpVol: 0.035, kick: [0, 3, 6, 8, 11], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
  };
  let ctx = null, master = null, cur = null, timer = null, vol = 0.8, noise = null;
  function noiseBuf() {
    if (noise) return noise;
    const n = ctx.sampleRate * 0.5, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return (noise = b);
  }
  function tone(out, f, t, dur, type, gain, { attack = 0.01, cutoff = 0, detune = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (detune) o.detune.setValueAtTime(detune, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let n = o;
    if (cutoff) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cutoff; n = o.connect(fl); }
    n.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  function hit(out, t, kind) {
    if (kind === 'kick') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
      g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g).connect(out); o.start(t); o.stop(t + 0.2); return;
    }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), snare = kind === 'snare';
    s.buffer = noiseBuf(); f.type = snare ? 'bandpass' : 'highpass'; f.frequency.value = snare ? 1800 : 7000;
    g.gain.setValueAtTime(snare ? 0.14 : 0.035, t); g.gain.exponentialRampToValueAtTime(0.001, t + (snare ? 0.14 : 0.04));
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + 0.2);
  }
  // one sixteenth step of a track
  function step(tr, k, t) {
    const d = TRACKS[tr.name], sd = 60 / d.bpm / 4, bar = Math.floor(k / 16) % d.bars.length, s = k % 16, ch = C[d.bars[bar]], out = tr.gain;
    if (s === 0) ch.forEach((m, i) => tone(out, N(m), t, sd * 16, 'triangle', d.pad, { attack: sd * 4, cutoff: 1400, detune: (i % 2 ? 1 : -1) * (d.detune || 6) }));
    const hard = d.kick && !d.drumVol; // the fights' driving bass; the quiet tracks keep a round one
    if (d.bass.includes(s)) tone(out, N(ch[0] + (d.bassOct ?? -12)), t, sd * (hard ? 1.6 : 6), hard ? 'sawtooth' : 'sine', hard ? 0.07 : 0.09, { cutoff: hard ? 600 : 0 });
    const ai = d.arp.indexOf(s);
    if (ai >= 0) {
      const m = ch[ai % ch.length] + d.arpOct + (ai >= ch.length ? 12 : 0);
      const bell = d.bell && (d.bell >= 1 || ((k * 7) % 10) / 10 < d.bell);
      tone(out, N(m), t, bell ? sd * 7 : sd * 1.8, bell ? 'sine' : 'square', bell ? d.arpVol * 1.3 : d.arpVol * 0.6, { attack: 0.004, cutoff: bell ? 0 : 2600, detune: d.detune && bell ? d.detune : 0 });
    }
    const drum = [d.kick, d.snare, d.hat].some((a) => a && a.includes(s));
    const dr = drum && d.drumVol ? (() => { const g = ctx.createGain(); g.gain.value = d.drumVol; g.connect(out); setTimeout(() => g.disconnect(), 1500); return g; })() : out; // softer drums for the quiet tracks
    if (d.kick && d.kick.includes(s)) hit(dr, t, 'kick');
    if (d.snare && d.snare.includes(s)) hit(dr, t, 'snare');
    if (d.hat && d.hat.includes(s)) hit(dr, t, 'hat');
  }
  function tick() {
    if (!ctx || !cur) return;
    const sd = 60 / TRACKS[cur.name].bpm / 4;
    while (cur.next < ctx.currentTime + 0.25) { step(cur, cur.k, cur.next); cur.k++; cur.next += sd; }
  }
  function play(c, name) {
    if (!c) return;
    if (!ctx) { ctx = c; master = ctx.createGain(); master.gain.value = vol * 0.9; master.connect(ctx.destination); }
    if ((cur && cur.name) === name) return;
    const t = ctx.currentTime;
    if (cur) { const g = cur.gain; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + 1.2); setTimeout(() => g.disconnect(), 1600); }
    cur = null;
    if (!name || !TRACKS[name]) return;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 1.5); g.connect(master);
    cur = { name, gain: g, k: 0, next: t + 0.1 };
    if (!timer) timer = setInterval(tick, 60);
  }
  function volume(v) { vol = v; if (master) master.gain.setTargetAtTime(v * 0.9, ctx.currentTime, 0.2); }
  const now = () => (cur && cur.name) || null;
  return { play, volume, now, TRACKS };
})();
