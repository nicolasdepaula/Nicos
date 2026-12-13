// ============================================================
//  SUPER RANDOM — the opening: New Raincourt and The Convergence
// ============================================================
// Two pictures with typed text. Rain falls over the parts that are outdoors (the whole city view; only the
// window in the bedroom), lightning flashes now and then with a roll of thunder, and a few lines change the
// scene: the night the clocks stopped turns the sky violet and freezes the rain.
const INTRO = [
  { img: 'img/intro-city.webp', rain: [[0, 0, 1, 1]], pages: [
    { t: 'For most of its history, the city of New Raincourt was just unremarkable. A prosperous industrial metropolis, it was known for its overcrowded streets, declining manufacturing industry and ambitious scientific institutions.' },
    { t: 'That changed on a rainy Monday, 6/5, Year XXXX.' },
    { t: 'At 11:47 p.m., every clock in the city stopped. The stars disappeared, electricity failed, and the sky turned a deep, unnatural violet. Every inhabitant, whether awake or asleep, experienced the same strange sensation: the feeling of being somewhere else, inhabiting a different version of themselves.', fx: 'stop' },
    { t: 'Then, a couple of seconds later, everything returned to normal.' },
    { t: 'Or so it seemed.' },
    { t: "The following morning, a construction worker accidentally lifted a truck. A schoolteacher discovered she could hear people's thoughts. A homeless man found that nobody could remember his face. A little girl began producing flowers from her fingertips." },
    { t: 'Within weeks, many people had manifested extraordinary abilities in a way or another.' },
    { t: 'The event became known as <b>The Convergence</b>.' },
  ] },
  // the bedroom: only the window panes are outdoors
  { img: 'img/intro-room.webp', rain: [[0.477, 0.0, 0.876, 0.425]], pages: [
    { t: 'At exactly 11:47 PM, as you lay beneath the sheets and the city carried on outside your window, an invisible force swept through the room; you felt nothing at first, but something had changed...', fx: 'wave' },
  ] },
];

let IN = null;   // the running intro
function playIntro() {
  return new Promise(res => {
    setMode('intro');
    playMusic(null);
    const box = $('#in-box'), img = $('#in-img'), cv = $('#in-cv'), c = cv.getContext('2d');
    IN = { res, scene: 0, page: 0, typed: 0, full: '', drops: [], frozen: false, flash: 0, wave: -1, nextBolt: performance.now() + 2500, raf: 0, last: performance.now(), shown: false };
    for (let i = 0; i < 140; i++) IN.drops.push(newDrop(true));
    const ambience = rainSound();
    const showScene = (i) => {
      IN.scene = i; IN.page = 0;
      box.classList.add('fade');
      setTimeout(() => {
        img.src = INTRO[i].img;
        box.classList.remove('violet');
        setTimeout(() => { box.classList.remove('fade'); showPage(); }, 120);
      }, i === 0 ? 0 : 700);
    };
    const showPage = () => {
      const p = INTRO[IN.scene].pages[IN.page];
      IN.full = p.t; IN.typed = 0; IN.done = false;
      box.classList.toggle('violet', p.fx === 'stop');
      IN.frozen = p.fx === 'stop'; ambience.mute(IN.frozen);
      if (p.fx === 'stop') { SFX.boss(); IN.nextBolt = Infinity; } else if (IN.nextBolt === Infinity) IN.nextBolt = performance.now() + 3000;
      typeText();
    };
    const plain = () => IN.full.replace(/<[^>]+>/g, '');
    const typeText = () => {
      const n = plain().length, step = { slow: 1, normal: 2, fast: 4 }[SET.text] || 2;
      clearInterval(IN.tick);
      IN.tick = setInterval(() => {
        IN.typed = Math.min(n, IN.typed + step);
        $('#in-text').innerHTML = cutHtml(IN.full, IN.typed);
        if (IN.typed >= n) { clearInterval(IN.tick); finishPage(); }
      }, 30);
    };
    const finishPage = () => {
      IN.done = true; $('#in-text').innerHTML = IN.full; $('#in-more').hidden = false;
      const p = INTRO[IN.scene].pages[IN.page];
      if (p.fx === 'wave' && IN.wave < 0) { IN.wave = performance.now(); SFX.boom(); }
    };
    const next = () => {
      if (!IN) return;
      if (!IN.done) { clearInterval(IN.tick); IN.typed = plain().length; finishPage(); return; }
      SFX.click(); $('#in-more').hidden = true;
      if (IN.page + 1 < INTRO[IN.scene].pages.length) { IN.page++; showPage(); }
      else if (IN.scene + 1 < INTRO.length) showScene(IN.scene + 1);
      else end();
    };
    const end = () => {
      if (!IN) return;
      clearInterval(IN.tick); cancelAnimationFrame(IN.raf); ambience.stop();
      document.removeEventListener('keydown', onKey2); box.onclick = null; $('#in-skip').onclick = null;
      IN = null; res();
    };
    const onKey2 = (e) => {
      if (['z', 'Z', 'Enter', ' '].includes(e.key)) { e.preventDefault(); next(); }
      if (e.key === 'Escape') { e.preventDefault(); end(); }
    };
    document.addEventListener('keydown', onKey2);
    box.onclick = (e) => { if (!e.target.closest('#in-skip')) next(); };
    $('#in-skip').onclick = () => { SFX.click(); end(); };
    $('#in-more').hidden = true;
    showScene(0);
    const frame = (now) => {
      if (!IN) return;
      const dt = Math.min(0.05, (now - IN.last) / 1000); IN.last = now;
      drawIntro(c, cv, now, dt);
      IN.raf = requestAnimationFrame(frame);
    };
    IN.raf = requestAnimationFrame(frame);
  });
}
// keep tags whole while typing: cut the visible text at n characters
function cutHtml(html, n) {
  let out = '', k = 0, open = false;
  for (let i = 0; i < html.length && k < n; i++) {
    if (html[i] === '<') { const j = html.indexOf('>', i), tag = html.slice(i, j + 1); open = tag[1] !== '/'; out += tag; i = j; continue; }
    out += html[i]; k++;
  }
  return out + (open ? '</b>' : '');
}
function newDrop(any) {
  return { x: Math.random() * 1.1 - 0.05, y: any ? Math.random() : -Math.random() * 0.2, v: 0.9 + Math.random() * 0.7, l: 0.025 + Math.random() * 0.035, far: Math.random() < 0.55 };
}
function drawIntro(c, cv, now, dt) {
  const W = cv.width, H = cv.height, sc = INTRO[IN.scene];
  c.clearRect(0, 0, W, H);
  // rain, clipped to the outdoor areas of the picture
  c.save();
  c.beginPath(); for (const [x0, y0, x1, y1] of sc.rain) c.rect(x0 * W, y0 * H, (x1 - x0) * W, (y1 - y0) * H); c.clip();
  for (const d of IN.drops) {
    if (!IN.frozen) { d.y += d.v * dt * (d.far ? 0.8 : 1.2); d.x -= d.v * dt * 0.12; }
    if (d.y > 1.05) Object.assign(d, newDrop(false));
    const x = Math.round(d.x * W), y = Math.round(d.y * H), len = Math.round(d.l * H * (d.far ? 0.7 : 1));
    c.fillStyle = d.far ? 'rgba(170,180,255,0.28)' : 'rgba(200,210,255,0.45)';
    for (let i = 0; i < len; i++) c.fillRect(x + Math.round(i * 0.15), y + i, 1, 1);
  }
  c.restore();
  // lightning: a big flash over everything, twice in quick succession, thunder a moment later
  if (now > IN.nextBolt) {
    IN.flashT = now; IN.nextBolt = now + 7000 + Math.random() * 9000;
    setTimeout(() => SFX.thunder(), 250 + Math.random() * 700);
  }
  if (IN.flashT) {
    const k = (now - IN.flashT) / 1000;
    const a = k < 0.08 ? 0.85 : k < 0.14 ? 0.2 : k < 0.22 ? 0.7 : Math.max(0, 0.7 - (k - 0.22) * 1.6);
    if (a > 0) { c.fillStyle = `rgba(235,235,255,${a})`; c.fillRect(0, 0, W, H); } else IN.flashT = 0;
  }
  // the force sweeping through the bedroom: a violet ring from the window outward
  if (IN.wave > 0) {
    const k = (now - IN.wave) / 1800;
    if (k < 1) {
      const cx = W * 0.68, cy = H * 0.25, r = k * W * 1.2;
      const g = c.createRadialGradient(cx, cy, Math.max(0, r - W * 0.12), cx, cy, r);
      g.addColorStop(0, 'rgba(140,80,255,0)'); g.addColorStop(0.7, `rgba(170,110,255,${0.45 * (1 - k)})`); g.addColorStop(1, 'rgba(140,80,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
  }
}
// a soft rain loop (filtered noise) for the intro; mute() pauses it, stop() ends it
function rainSound() {
  const nop = { mute() { }, stop() { } };
  if (SET.muted || !SET.sfx || !audio()) return nop;
  try {
    const len = AC.sampleRate * 2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.5;
    const g = AC.createGain(); const v = 0.05 * SET.vol; g.gain.value = 0; g.gain.linearRampToValueAtTime(v, AC.currentTime + 1.5);
    src.connect(f); f.connect(g); g.connect(AC.destination); src.start();
    return {
      mute(on) { g.gain.cancelScheduledValues(AC.currentTime); g.gain.linearRampToValueAtTime(on ? 0 : v, AC.currentTime + (on ? 0.15 : 1)); },
      stop() { g.gain.cancelScheduledValues(AC.currentTime); g.gain.linearRampToValueAtTime(0, AC.currentTime + 0.6); setTimeout(() => { try { src.stop(); } catch (e) { } }, 700); },
    };
  } catch (e) { return nop; }
}
