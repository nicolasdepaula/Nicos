// Downtown Exorcist · js/game/boot.js
// Music, phone comforts, and boot: this file loads last, so everything above is defined when it starts the game.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ music (js/music.js)
// which piece goes with what: score.js
function musicTick() {
  if (!actx || actx.state !== 'running') return;
  DX.music.volume(OPT.music);
  const name = OPT.music > 0 ? pickTrack() : null;
  DX.music.play(actx, name, { level: name && !B && !RV.on && FIGHT_TUNES.includes(name) ? 0.5 : 1, fade: view.hush ? 0.2 : 1.4, at: RV.on ? rvAt : null }); // (a fight's tune somewhere quieter: the street fair, the witches' party)
  airSound(); // wind, a fire, dripping water (ambience.js)
  // the rain: what the stage shows, or the weather on the map
  rainSound(!S || view.hush ? 0 : $('.cmap') ? (typeof wx === 'function' && wx() === 'rain' ? 0.45 : 0) : view.wet || 0);
}
setInterval(musicTick, 500);
setInterval(musicAhead, 6000);
// sound can only start from a tap or a key: the first one wakes it up
const wakeAudio = () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state !== 'running') { const r = actx.resume(); if (r && r.catch) r.catch(() => {}); } } catch (e) { /* no audio */ } }; // (an iPhone calls it 'interrupted' after a phone call)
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
// turn-your-phone hint: a phone held upright is always asked to turn sideways
const rot = document.createElement('div');
rot.className = 'rotate';
rot.innerHTML = '<div><div class="ph"></div><p>Turn your phone sideways<br><small>The game is made for landscape.</small></p></div>';
document.body.append(rot);

// ------------------------------------------------------------------ pictures that don't come, and pictures that get lost (js/art.js)
// Some files wouldn't download, though each was asked for several times: say so on the loading screen, keep asking, and go on by
// itself the moment they're all here. Or play without them: they turn up in the game as they arrive
function needPictures() {
  const box = scr.querySelector('.loader'); if (!box) return null;
  box.classList.add('trouble');
  box.insertAdjacentHTML('beforeend', '<div class="nopics"><p>Some of the pictures aren\'t coming through. Check your connection.</p><div><button class="again">Try again</button><button class="without">Play without them</button></div></div>');
  return new Promise((go) => {
    const say = (t) => (box.querySelector('.nopics p').textContent = t), end = () => { clearInterval(watch); go(); };
    const watch = setInterval(() => { if (!A.missing()) end(); }, 300);
    box.querySelector('.again').addEventListener('click', () => { say('Asking for them again…'); A.again(); setTimeout(() => A.missing() && say('Still not coming through. The game keeps asking, and starts when they\'re here.'), 6000); });
    box.querySelector('.without').addEventListener('click', end); box.querySelector('.again').focus();
  });
}
// everything painted once and kept, thrown away: a sheet has only just come, or the phone, short of memory, has emptied its canvases.
// Each is made again the next time it's needed. A new thing kept in a canvas gets its name in here
A.lost.push(() => {
  [brushes, smokes, glows, rainTiles, rainCvs, blurs, loomPics, headPics, headW].forEach((o) => Object.keys(o).forEach((k) => delete o[k])); [heads, busts, stones].forEach((m) => m.clear());
  smokeTile = fogCv = fogAll = paleCv = dropPic = shadeCv = wallArt = auraSoft = auraCv = azureCv = veil = doorFace_ = null; NM.cv = NM.all = snap.cv = dreadFront.cv = sore.cv = null;
  const o = B && stage.ov && stage.ov.querySelector('.order'); if (o) { o._h = null; drawOrder(); }
});

// ------------------------------------------------------------------ boot
requestAnimationFrame(frame); // the render loop
scr.innerHTML = loaderHTML(); spinLoader(scr.querySelector('.loader'));
const t0 = performance.now();
A.load((d, n) => { const p = $('#prog'); if (p) p.textContent = Math.round((d / n) * 100) + '%'; })
  .then(() => (A.missing() ? needPictures() : null))
  .then(() => { if (OPT.music > 0) DX.music.ready(null, ['title']); return sleep(Math.max(0, 2200 - (performance.now() - t0))); })
  .then(title);
