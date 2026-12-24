// Downtown Exorcist · js/game/reveal.js
// Somebody joins the party: the big entrance. Dark, a build-up on the beat, and then the drop: their picture, their name, and what they bring.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// The music for it is the piece 'reveal' (tools/build_licensed.py): eight beats of build-up, the drop, and then it goes round. Everything is timed by where the piece is, not the other way
// round: rvAt() is that place in seconds, and the player starts the piece there (musicTick(), boot.js), so they stay together even if the file arrives late, or never.
const BEAT = 2 / 3, DROP = 8 * BEAT;
const RV = { on: false, t0: 0, from: 0 };
const rvAt = () => RV.from + (performance.now() - RV.t0) / 1000;
const rvStart = (from) => { Object.assign(RV, { on: true, t0: performance.now(), from }); musicTick(); };
const rvEnd = () => { RV.on = false; musicTick(); };
const rvJump = (to) => { Object.assign(RV, { t0: performance.now(), from: to }); DX.music.seek(to); }; // (a tap: straight to the drop, music and all)
// a wait that a tap cuts short: until(when), a place in the piece; skip() jumps to the drop
function rvWaits(drop) {
  let wake = null, quick = false;
  return {
    until: (at) => (quick || at <= rvAt() ? Promise.resolve() : new Promise((r) => { const t = setTimeout(r, (at - rvAt()) * 1000); wake = () => { clearTimeout(t); r(); }; })),
    skip() { if (quick || rvAt() > drop - 0.15) return; quick = true; rvJump(drop); if (wake) wake(); },
    get quick() { return quick; },
  };
}
const rvRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join();

// the light behind and around them. Before the drop everything is pulled in to the middle, faster and faster; at burst() it's thrown out again, and streaks and sparks keep going.
// power: 1, or 2 for a four-star one: more of everything, and lightning on the beat
function rvSky(cv, rgb, power = 1) {
  if (calmMotion()) return { burst() {} };
  const g = cv.getContext('2d'), R = Math.random, t0 = performance.now(); let out = 0, last = t0, bolt = null, beat = -1;
  const lines = Array.from({ length: 46 * power }, () => ({ a: R() * 6.283, d: R(), v: 0.5 + R(), w: 1 + R() * 2 })), bits = [], sparks = Array.from({ length: 26 * power }, () => ({ x: R(), y: R(), v: 0.08 + R() * 0.22, s: 1 + R() * 2.5 }));
  const zig = (W, H) => { const left = R() < 0.5, p = [[left ? 0 : W, H * R() * 0.7]]; while (p.length < 9) { const [x, y] = p[p.length - 1]; p.push([x + (left ? 1 : -1) * W * (0.03 + R() * 0.05), y + (R() - 0.42) * H * 0.2]); } return p; };
  function frame(now) {
    if (!cv.isConnected) return;
    requestAnimationFrame(frame);
    const W = Math.round(innerWidth / 1.5), H = Math.round(innerHeight / 1.5), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } else g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter'; const cx = W * 0.5, cy = H * 0.46, far = Math.hypot(W, H) * 0.55;
    if (!out) {
      const p = Math.min(1, (now - t0) / 1000 / (2 * power + 0.6));
      lines.forEach((l) => {
        l.d -= dt * l.v * (0.35 + p * 1.9); if (l.d < 0.04) { l.d = 1; l.a = R() * 6.283; }
        const c = Math.cos(l.a), s = Math.sin(l.a), r1 = l.d * far, r2 = r1 + far * (0.05 + p * 0.22); g.strokeStyle = `rgba(${R() < 0.2 ? '255,255,255' : rgb},${(1 - l.d) * (0.25 + p * 0.6)})`; g.lineWidth = l.w;
        g.beginPath(); g.moveTo(cx + c * r1, cy + s * r1); g.lineTo(cx + c * r2, cy + s * r2); g.stroke();
      });
      return;
    }
    const t = (now - out) / 1000;
    for (let i = bits.length - 1; i >= 0; i--) { // splinters of light, from the blow
      const b = bits[i]; b.life -= dt; if (b.life <= 0) { bits.splice(i, 1); continue; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - 1.9 * dt; b.vy *= 1 - 1.9 * dt; b.r += b.vr * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = `rgba(${b.white ? '255,255,255' : rgb},${Math.min(1, b.life)})`; g.beginPath(); g.moveTo(b.s * 2.2, 0); g.lineTo(0, b.s * 0.5); g.lineTo(-b.s * 1.4, 0); g.lineTo(0, -b.s * 0.5); g.fill(); g.restore();
    }
    if (t < 1.1) for (let i = 0; i < power + 1; i++) { const q = t * 1.3 - i * 0.16; if (q > 0 && q < 1) { g.strokeStyle = `rgba(${rgb},${1 - q})`; g.lineWidth = 14 * (1 - q) + 1; g.beginPath(); g.arc(cx, cy, q * far * 1.3, 0, 6.283); g.stroke(); } } // the rings
    sparks.forEach((s) => { s.y -= s.v * dt; s.x += s.v * dt * 0.5; if (s.y < 0) { s.y = 1; s.x = R() * 1.2 - 0.2; } g.fillStyle = `rgba(${rgb},${0.75 * Math.min(1, s.y * 3)})`; g.save(); g.translate(s.x * W, s.y * H); g.rotate(-1.1); g.fillRect(0, 0, s.s * 7, s.s * 0.8); g.restore(); });
    if (power > 1) { // lightning, on every other beat
      const n = Math.floor((rvAt() - DROP) / BEAT); if (n !== beat) { beat = n; if (n % 2 === 0) bolt = { p: [zig(W, H), zig(W, H)], t: now }; }
      const k = bolt ? 1 - (now - bolt.t) / 340 : 0;
      if (k > 0) bolt.p.forEach((p) => [[9, `rgba(${rgb},${k * 0.4})`], [2, `rgba(255,255,255,${k})`]].forEach(([w, c]) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }));
    }
  }
  requestAnimationFrame(frame);
  return { burst() { out = performance.now(); const W = innerWidth / 1.5, H = innerHeight / 1.5; for (let i = 0; i < 70 * power; i++) { const a = R() * 6.283, v = (0.3 + R() * 1.5) * W * 0.8; bits.push({ x: W / 2, y: H * 0.46, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: a, vr: (R() - 0.5) * 3, s: 3 + R() * 12, life: 0.7 + R() * 1.5, white: R() < 0.25 }); } } };
}

// how each is announced: the small name under the big one
const RV_NAME = { isabella: ['Isabella', 'de Torquemada'], kaz: ['Kaz', 'Hirano'], winnie: ['Winnie', 'Speyer'], john: ['John', 'Bellarmine'], sayu: ['Sayu', 'Hirano'], grenkov: ['Mr. Grenkov', ''], blanche: ['Blanche', 'Abelard'] };
// people: [{ id, html, kicker }], one after the other. It comes back once the last one has been welcomed
async function welcome(people) {
  menu('', []); tuckNotes();
  const el = document.createElement('div'); el.className = 'popup rv'; document.body.append(el);
  let w = null, close = null; const t0 = performance.now(), press = () => { if (close) close(); else if (w && performance.now() - t0 > 300) w.skip(); };
  const key = (e) => { e.stopPropagation(); if (e.key === 'Tab') return; e.preventDefault(); if (!e.repeat && /^(Enter| |z|x|Escape|Backspace)$/.test(e.key)) press(); };
  el.addEventListener('click', (e) => { if (!close || e.target.closest('.rv-ok')) press(); }); document.addEventListener('keydown', key, true);
  rvStart(DROP - 4 * BEAT);
  for (let i = 0; i < people.length; i++) {
    const { id, html, kicker = 'Joined the party' } = people[i], a = D.ALLIES[id], pr = D.PRINCIPLES[a.pr], [name, more] = RV_NAME[id] || [a.name, ''], next = people[i + 1];
    const drop = i ? Math.ceil(rvAt() / BEAT + 1.4) * BEAT : DROP; w = rvWaits(drop); // (the second one: a couple of beats, and again)
    el.className = 'popup rv'; el.style.setProperty('--c', rvRgb(pr.color));
    el.innerHTML = `<div class="rv-all"><i class="rv-back"></i><b class="rv-word" aria-hidden="true">${pr.name}</b><i class="rv-bars"><i></i><i></i><i></i></i><img class="rv-sign" src="assets/principles/${a.pr}.png" alt=""><canvas class="rv-who" width="1" height="1"></canvas>
      <img class="rv-art" src="assets/scenes/${a.splash}.jpg" alt=""><canvas class="rv-sky" width="1" height="1"></canvas></div>
      <div class="rv-side"><small>${esc(kicker)}</small><h2>${esc(name)}</h2>${more ? `<b class="rv-more">${esc(more)}</b>` : ''}<span class="rv-pr">${prIcon(a.pr)} ${prName(a.pr)} · Level ${lvFor(id)} ${starsOf(id)}</span><p>${html}</p><button class="btn go rv-ok">${next ? 'Next' : `Welcome, ${esc(name)}`}</button></div><i class="rv-flash"></i>`;
    pixelCanvas(el.querySelector('.rv-who'), A.hero('standard', a.sheet), Math.min(400, innerHeight * 0.6));
    const sky = rvSky(el.querySelector('.rv-sky'), rvRgb(pr.color)); sfx('aura');
    for (let n = 4; n > 0; n--) { await w.until(drop - n * BEAT); if (!w.quick && rvAt() < drop - 0.1) { el.classList.add('b' + (5 - n)); sfx('thump'); } } // the beats before
    await w.until(drop);
    el.classList.add('drop'); sky.burst(); sfx('boom'); buzz('crit');
    await new Promise((r) => setTimeout(r, 650));
    await new Promise((r) => { el.classList.add('in'); const ok = el.querySelector('.rv-ok'); ok.focus({ preventScroll: true }); close = () => { close = null; r(); }; });
    sfx('up');
  }
  document.removeEventListener('keydown', key, true); rvEnd(); el.classList.add('out'); await new Promise((r) => setTimeout(r, 220)); el.remove();
}
