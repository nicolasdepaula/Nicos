// Downtown Exorcist · js/game/boot.js
// Music, phone comforts, and boot: this file loads last, so everything above is defined when it starts the game.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ------------------------------------------------------------------ music (js/music.js)
// what's on screen picks the track: fights (bosses, spirits), the haunted house, the city at night, the day
const NIGHT_ART = new Set(['street', 'walk', 'reach', 'fight', 'city', 'ghosts', 'sit', 'home', 'splash', 'splash_kratos', 'splash_metanoia', 'splash_harmonia', 'splash_genesis', 'splash_gnosis', 'splash_apeiron']);
const EERIE = new Set(['leave', 'nightcity', 'hhouse', 'hinside', 'photo', 'yard', 'trapdoor', 'cellar', 'cellar_dark', 'shed', 'cemetery', 'tombs', 'mausoleum', 'revenant', 'cemparty', 'cemhurt', 'barmad', 'jukebox', 'truedaemon', 'aftermath', 'toilet_girl', 'stitches', 'world_rise', 'world_sky', 'river_man', 'will_face', 'will_down', 'will_eyes']);
const STATION = new Set(['townhall', 'townhall_turn', 'sayu_wink', 'vellgate', 'vellhall', 'winniesign', 'kazmeals', 'wren_tail', 'bar', 'kazbus']); // out at night, but nothing's wrong (yet)
function pickTrack() {
  if (!S) return 'title';
  if (view.hush || view.still) return null; // a silence the story asks for (still: no music, but you can hear the weather)
  if (view.dream) return 'eerie'; // the nightmare
  if (view.scene === 'dark') return null; // and waking from it
  if ($('.cmap')) return S.day && S.day.t === 2 ? 'citynight' : 'cityday'; // the city map
  if (/^aff_/.test(view.art || '')) return 'tender'; // time with one of them
  if (view.scene === 'toilet') return 'eerie'; // whatever she is, it isn't a battle
  if (B) return B.foes.some((f) => f.boss && f.hp > 0) ? 'boss' : B.foes.some((f) => f.spirit) ? 'ghost' : 'battle';
  if (['house', 'yard', 'cellar', 'cemetery', 'mausoleum'].includes(view.scene) || EERIE.has(view.art)) return 'eerie';
  if (S.chStep === 'gryphon' && S.sch) return 'eerie'; // St. Cassian's, looking for whatever is wrong with it
  if (STATION.has(view.art)) return 'citynight';
  if (NIGHT_ART.has(view.art) || !S.ch) return 'title';
  return 'calm';
}
function musicTick() {
  if (!actx || actx.state !== 'running') return;
  DX.music.volume(OPT.music);
  DX.music.play(actx, OPT.music > 0 ? pickTrack() : null);
  airSound(); // wind, a fire, dripping water (ambience.js)
  // the rain: what the stage shows, or the weather on the map
  rainSound(!S || view.hush ? 0 : $('.cmap') ? (typeof wx === 'function' && wx() === 'rain' ? 1 : 0) : view.wet || 0);
}
setInterval(musicTick, 500);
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

// ------------------------------------------------------------------ boot
requestAnimationFrame(frame); // the render loop
scr.innerHTML = loaderHTML(); spinLoader(scr.querySelector('.loader'));
const t0 = performance.now();
A.load((d, n) => { const p = $('#prog'); if (p) p.textContent = Math.round((d / n) * 100) + '%'; })
  .then(() => sleep(Math.max(0, 2200 - (performance.now() - t0))))
  .then(title);
