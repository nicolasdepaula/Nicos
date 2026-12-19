// Downtown Exorcist · js/game/boot.js
// Music, phone comforts, and boot: this file loads last, so everything above is defined when it starts the game.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ music (js/music.js)
// what's on screen picks the track: fights (bosses, spirits), the haunted house, the city at night, the day
const NIGHT_ART = new Set(['street', 'walk', 'reach', 'fight', 'city', 'ghosts', 'sit', 'home', 'splash', 'splash_kratos', 'splash_metanoia', 'splash_harmonia', 'splash_genesis', 'splash_gnosis', 'splash_apeiron']);
const EERIE = new Set(['leave', 'nightcity', 'hhouse', 'hinside', 'photo', 'yard', 'trapdoor', 'cellar', 'cellar_dark', 'shed']);
function pickTrack() {
  if (!S) return 'title';
  if (view.hush) return null; // a silence the story asks for
  if ($('.cmap')) return S.day && S.day.t === 2 ? 'citynight' : 'cityday'; // the city map
  if (/^aff_/.test(view.art || '')) return 'tender'; // time with one of them
  if (B) return B.foes.some((f) => f.boss && f.hp > 0) ? 'boss' : B.foes.some((f) => f.spirit) ? 'ghost' : 'battle';
  if (['house', 'yard', 'cellar'].includes(view.scene) || EERIE.has(view.art)) return 'eerie';
  if (NIGHT_ART.has(view.art) || !S.ch) return 'title';
  return 'calm';
}
function musicTick() {
  if (!actx || actx.state !== 'running') return;
  PV.music.volume(OPT.music);
  PV.music.play(actx, OPT.music > 0 ? pickTrack() : null);
  // the rain: what the stage shows, or the weather on the map
  rainSound(!S || view.hush ? 0 : $('.cmap') ? (typeof wx === 'function' && wx() === 'rain' ? 1 : 0) : view.wet || 0);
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
rot.querySelector('button').onclick = () => { try { localStorage.setItem(STORE.upright, '1'); } catch (e) { /* ok */ } document.body.classList.add('upright-ok'); };
try { if (localStorage.getItem(STORE.upright)) document.body.classList.add('upright-ok'); } catch (e) { /* ok */ }
document.body.append(rot);


// ------------------------------------------------------------------ boot
requestAnimationFrame(frame); // the render loop
scr.innerHTML = loaderHTML(); spinLoader(scr.querySelector('.loader'));
const t0 = performance.now();
A.load((d, n) => { const p = $('#prog'); if (p) p.textContent = Math.round((d / n) * 100) + '%'; })
  .then(() => sleep(Math.max(0, 2200 - (performance.now() - t0))))
  .then(title);
