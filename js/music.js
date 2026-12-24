// The soundtrack: some pieces written for the game (tools/build_music.py), some by Kevin MacLeod (tools/build_licensed.py). Both make assets/music/*.mp3 and js/tracks.js, which says where each one loops.
// Which piece goes with what's on screen is js/game/score.js.
//   DX.music.play(ctx, name, {level, fade})   start (or switch to) a piece, at its place in the mix (1 = full); name null = silence, in `fade` seconds. Safe to call over and over
//                                             at: a function saying where in it to start, for a piece that has to keep time with the screen (seek(p) moves it there later)
//   DX.music.sting(ctx, name)                 a few notes that play once (a fight won, a fight lost); whatever is asked for next waits for them
//   DX.music.ready(ctx, names)                fetch these now, so they start on time later (ctx can be null: before the first tap there isn't one)
//   DX.music.slow(ms)                         everything drags for a moment (the blow that finishes a boss)
//   DX.music.volume(v)                        0..1
window.DX = window.DX || {};
DX.music = (() => {
  const T = DX.tracks, LEVEL = 0.65, LATE = 2.5; // LATE: how long the old piece may hang on while the new one is still on its way, in seconds
  const FIGHTS = ['battle', 'ghost', 'witches', 'boss', 'daemon', 'stitched', 'carnival', 'will', 'full', 'reveal']; // these cut in, from the top; the others fade in, and pick up where they left off
  // what the synth plays instead, for a piece that can't be had
  const SPARE = { city: 'citynight', noir: 'citynight', school: 'calm', under: 'eerie', girl: 'eerie', dread: 'eerie', bar: 'citynight', angel: 'tender', sorrow: 'eerie', detective: 'calm', ilmondo: 'citynight', dawn: 'tender', witches: 'ghost', daemon: 'boss', stitched: 'ghost', carnival: 'boss', will: 'boss', full: 'boss', reveal: 'battle' };
  const KEEP = window.matchMedia && matchMedia('(pointer: coarse)').matches ? 2 : 3; // decoded pieces held in memory at once (about 40 MB each)
  let ctx = null, master = null, vol = 0.8, cur = null, want = null, wantAt = 0, hold = 0, once = null;
  const bytes = {}, bufs = {}, left = {}, bad = {}; // left: where each piece was when it stopped

  const fetched = (n) => (bytes[n] = bytes[n] || fetch(`assets/music/${n}.mp3`).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }).catch((e) => { delete bytes[n]; throw e; }));
  const decoded = (b) => new Promise((yes, no) => { const p = ctx.decodeAudioData(b.slice(0), yes, no); if (p && p.catch) p.catch(no); }); // (older Safari has no promise)
  function load(n) {
    const e = bufs[n]; if (e) { e.used = performance.now(); return e.p; }
    const me = (bufs[n] = { used: performance.now(), buf: null });
    me.p = fetched(n).then(decoded).then((b) => {
      me.buf = b;
      const full = Object.keys(bufs).filter((k) => !T[k].once && bufs[k].buf && k !== want && !(cur && cur.name === k)).sort((x, y) => bufs[x].used - bufs[y].used);
      while (full.length && Object.keys(bufs).filter((k) => !T[k].once && bufs[k].buf).length > KEEP) delete bufs[full.shift()];
    });
    me.p.catch((err) => { delete bufs[n]; bad[n] = performance.now(); if (location.protocol !== 'file:') console.warn(`music: ${n} can't be had (${err && err.message})`); });
    return me.p;
  }
  // where in the file a playing piece has got to
  const spot = (c) => within(c.name, c.from + (ctx.currentTime - c.t0));
  const within = (n, p) => { const t = T[n]; return t.once || p < t.end ? p : t.start + ((p - t.start) % (t.end - t.start)); };
  // the piece playing now, from somewhere else in it
  function seek(p) { if (!cur) return; const { name, level } = cur; stop(0.03); cur = start(name, level, within(name, p), 0.02); }
  function to(g, v, s) { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(v, t + s); }
  function stop(s) { // the piece playing now, out
    if (!cur) return;
    const c = cur; cur = null; left[c.name] = { at: spot(c), t: ctx.currentTime };
    to(c.g, 0, s); c.src.stop(ctx.currentTime + s + 0.05);
  }
  function start(name, level, from, fade) {
    const src = ctx.createBufferSource(), g = ctx.createGain(), t = T[name]; src.buffer = bufs[name].buf;
    if (!t.once) Object.assign(src, { loop: true, loopStart: t.start, loopEnd: t.end });
    g.gain.value = 0; src.connect(g).connect(master); to(g, level, fade); src.start(0, from); src.onended = () => g.disconnect();
    return { name, src, g, level, from, t0: ctx.currentTime };
  }
  function wake(c) { if (ctx) return; ctx = c; master = ctx.createGain(); master.gain.value = vol * LEVEL; master.connect(ctx.destination); }
  const quiet = (s) => { if (once) { to(once.g, 0, s); once.src.stop(ctx.currentTime + s + 0.05); once = null; } hold = 0; };

  function play(c, name, { level = 1, fade = 1.4, at = null } = {}) {
    if (!c) return;
    wake(c); if (!T[name]) name = null;
    if (name !== want) { want = name; wantAt = ctx.currentTime; }
    if (name && bad[name]) { // the spare band, and another try in a minute
      if (performance.now() - bad[name] > 60000) delete bad[name];
      stop(0.8); return DX.synth.play(ctx, SPARE[name] || name);
    }
    if (DX.synth.now()) DX.synth.play(ctx, null);
    if (!name) { quiet(fade); return stop(fade); }
    const fight = FIGHTS.includes(name);
    if (cur && cur.name === name) { if (cur.level !== level) { cur.level = level; to(cur.g, level, 0.8); } return; }
    if (hold > ctx.currentTime && !fight) { load(name).catch(() => {}); return; } // let the last few notes finish
    const b = bufs[name];
    if (!b || !b.buf) { // on its way
      const go = () => { if (want === name && ctx.state === 'running') play(ctx, name, { level, fade, at }); };
      if (!b) load(name).then(go, go);
      if (cur && (fight || ctx.currentTime - wantAt > LATE)) stop(fight ? 0.7 : 1.5);
      return;
    }
    b.used = performance.now(); quiet(0.4);
    const was = left[name], same = !fight && was && ctx.currentTime - was.t < 240 && was.at > 1; // back in the same place soon enough: carry on
    stop(fight ? 0.35 : 1.4);
    cur = start(name, level, at ? within(name, at()) : same ? was.at : 0, fight ? 0.02 : same ? 1.8 : 0.5);
  }
  function sting(c, name) {
    if (!c) return;
    wake(c); stop(0.45); quiet(0.2); want = name; wantAt = ctx.currentTime;
    if (!bufs[name] || !bufs[name].buf) { if (!bad[name]) load(name).catch(() => {}); return; } // too late for this one
    once = start(name, 1, 0, 0.02); hold = ctx.currentTime + T[name].end - 2.6;
  }
  const ready = (c, names) => { if (c) wake(c); names.filter((n) => T[n] && !bad[n]).forEach((n) => (ctx && T[n].once ? load(n) : fetched(n)).catch(() => {})); };
  function slow(ms) {
    if (!cur) return;
    const p = cur.src.playbackRate, t = ctx.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(1, t); p.linearRampToValueAtTime(0.55, t + 0.12); p.setValueAtTime(0.55, t + ms / 1000); p.linearRampToValueAtTime(1, t + ms / 1000 + 0.35);
  }
  function volume(v) { if (v === vol) return; vol = v; if (master) master.gain.setTargetAtTime(v * LEVEL, ctx.currentTime, 0.15); DX.synth.volume(v); }
  return { play, seek, sting, ready, slow, volume, now: () => (cur && cur.name) || DX.synth.now(), at: () => (cur ? spot(cur) : 0), FIGHTS, get stinging() { return !!ctx && hold > ctx.currentTime; } };
})();
