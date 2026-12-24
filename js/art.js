// Sprite loading: the characters, enemies, weapons and effects, and the story pictures.
//
// The protagonist's sprites come from his reference sheet at the sheet's own resolution
// (tools/build_protagonist.py). They are finer than the enemies' pixel art, so each carries
// .res, the sheet pixels per art pixel, and the screen draws them smoothly at that density.
DX.art = (() => {
  const D = DX.data, SHEETS = { hero: ['protagonist', window.DX_HERO.sprites], aoife: ['aoife', window.DX_AOIFE.sprites], grenkov: ['grenkov', window.DX_GRENKOV.sprites], isabella: ['isabella', window.DX_ISABELLA.sprites], blanche: ['blanche', window.DX_BLANCHE.sprites], oldman: ['oldman', window.DX_OLDMAN.sprites], kaz: ['kaz', window.DX_KAZ.sprites], purrsec: ['purrsec', window.DX_PURRSEC.sprites], daemon: ['daemon', window.DX_DAEMON.sprites], wren: ['wren', window.DX_WREN.sprites], billy: ['billy', window.DX_BILLY.sprites], winnie: ['winnie', window.DX_WINNIE.sprites], john: ['john', window.DX_JOHN.sprites], grenkov_full: ['grenkov_full', window.DX_GRENKOV_FULL.sprites], blanche_full: ['blanche_full', window.DX_BLANCHE_FULL.sprites] };
  const RES = 2.6; // sheet pixels per pixel of the drawing's own grid
  const img = {}; // every picture by its key. The ones cut from a sheet are cut when asked for, and again if they've been lost: spot()
  const names = [];
  names.push(['fx_aura', 'assets/fx/aura.png'], ['fx_ghost', 'assets/fx/ghost.png'], ['fx_wing', 'assets/fx/wing.png'], ['fx_risen', 'assets/fx/risen.png'], ['nightmare', 'assets/enemies/nightmare.png'], ...['morning', 'afternoon', 'night'].map((t) => ['ic_' + t, `assets/fx/time_${t}.png`]), ...['past_cultist', 'past_pair', 'past_cellar', 'past_ghosts', 'full_pair', 'grenkovfull', 'blanchefull', 'will_dead', 'john_street', 'john_rain1', 'john_rain2', 'john_photo', 'john_smile', 'map_day', 'map_night', 'home', 'room_night', 'room_day', 'room_grey', 'room_empty', 'ch5_flat', 'ch5_witches', 'ch5_training', 'ch5_blanche', 'ch5_isabella', 'aff10_grenkov', 'aff10_isabella', 'aff10_blanche', 'aff10_kaz', 'garden', 'walk', 'reach', 'ghosts', 'sit', 'city', 'street', 'splash', 'splash_kratos', 'splash_metanoia', 'splash_harmonia', 'splash_genesis', 'splash_gnosis', 'splash_apeiron', 'morning', 'fight', 'cityday', 'lantern', 'door', 'parlour', 'lesson', 'site', 'scaffold', 'meet', 'isabella', 'farewell', 'busstop', 'avenue', 'hug', 'blanche', 'clinic', 'nightcity', 'hhouse', 'hinside', 'photo', 'yard', 'trapdoor', 'cellar', 'cellar_dark', 'shed', 'leave', 'missions', 'cereal', 'kaz', 'kazbus', 'purrsec', 'purrshop', 'kazsplash', 'oath_isabella', 'oath_kaz', 'oath_winnie', 'grenkovsplash', 'blanchesplash', 'winniesplash', 'aff_grenkov', 'aff_isabella', 'aff_blanche', 'aff_kaz', 'aff_purrsec', 'aff_wren', 'wren_tail', 'aff_billy', 'aff_winnie', 'aff_john', 'ranks', 'billy_cafe', 'bar', 'barmad', 'barbg', 'jukebox', 'truedaemon', 'aftermath', 'recovery', 'laundry', 'library_gren', 'library', 'vellgate', 'kazmeals', 'vellhall', 'winniesign', 'cemetery', 'tombs', 'cemparty', 'mausoleum', 'revenant', 'cemhurt', 'john_door', 'john_look', 'lantern_wet', 'cassian', 'cassian_hall', 'gryphon', 'drama1', 'drama2', 'toilet_girl', 'stitches', 'toilet', 'johnsplash', 'oath_john', 'ilm_table', 'market', 'market_crowd', 'purr_wave', 'market_show', 'showman', 'stacks', 'stacks_blanche', 'stacks_lady', 'irene', 'burial', 'council', 'park_crowd', 'park_lady', 'grenkov_tells', 'townhall', 'townhall_turn', 'townhall_walk1', 'townhall_walk2', 'townhall_walk3', 'sayu_kick', 'sayu_wink', 'sayusplash', 'oath_sayu', 'world_rise', 'world_sky', 'stuck', 'river', 'river_man', 'river_dark', 'will_face', 'will_down', 'will_eyes'].map((k) => ['art_' + k, 'assets/scenes/' + k + '.jpg']));
  // enemies from the finer sheets (assets/enemies/hd.js, tools/build_enemies_hd.py) also have a painted portrait, and may be
  // a sprite no enemy id has (the prologue's possessed thug: boss_enforcer)
  const HD = window.DX_ENEMY_HD;
  const enemyIds = [...new Set(Object.keys(D.ENEMIES).filter((k) => !D.ENEMIES[k].sprite).concat(Object.keys(HD)))];
  enemyIds.forEach((k) => ['', '_hit', '_down'].forEach((st) => names.push(['enemy_' + k + st, `assets/enemies/${k}${st}.png`])));
  ['will', 'will_two'].forEach((k) => names.push(['enemy_' + k + '_cast', `assets/enemies/${k}_cast.png`])); // how he attacks (combat.js: willMove())
  names.push(['enemy_will_last_portrait', 'assets/enemies/will_last_portrait.jpg']); // his face, at the very end (the speaker 'e:will_last:Will')
  ['_crouch', '_stagger'].forEach((st) => names.push(['enemy_stitched_girl' + st, `assets/enemies/stitched_girl${st}.png`])); // two more poses (combat.js: f.pose)
  const FACELESS = new Set(['feral_hound', 'mantequero', 'eggspawn', 'winged_thrall', 'carnivorous_bloom', 'mad_scholar', 'veiled_bride', 'drowning_spirit', 'railway_wraith', 'office_phantom', 'phone_wraith', 'hospital_patient', 'street_ghost']); // no portrait on their sheets (tools/build_creatures.py)
  Object.keys(HD).filter((k) => !FACELESS.has(k)).forEach((k) => names.push(['enemy_' + k + '_portrait', `assets/enemies/${k}_portrait.jpg`]));
  Object.keys(D.WEAPONS).filter((k) => !D.WEAPONS[k].sprite).forEach((k) => ['', '_swing'].forEach((st) => names.push(['w_' + k + st, `assets/weapons/${k}${st}.png`])));
  // faces come packed, one sheet per folder (tools/pack_faces.py, tools/build_faces.py): a manifest entry
  // [x, y, w, h] is a face's place in assets/<folder>/faces.webp, cut apart once the sheet has loaded
  const packed = (v) => v.length === 4;
  const cuts = []; // [the face's key, its sheet's path, its place]
  Object.entries(SHEETS).forEach(([who, [dir, list]]) => {
    Object.entries(list).forEach(([k, v]) => (packed(v) ? cuts.push([who + '_' + k, `assets/${dir}/faces.webp`, v]) : names.push([who + '_' + k, `assets/${dir}/${k}.png`])));
  });
  // the townsfolk (js/game/townsfolk.js): two painted faces each, all in one sheet, A.face('happy' | 'sad', 'npc_<id>')
  Object.entries(window.DX_NPCS).forEach(([id, list]) => Object.entries(list).forEach(([k, v]) => cuts.push([`npc_${id}_${k}`, 'assets/npcs/faces.jpg', v])));
  // and the people of ten years ago (tools/build_past.py), the same way: A.face('smile' | 'angry' | 'afraid', 'npc_past_man'), and so on
  Object.entries(window.DX_PAST).forEach(([id, list]) => Object.entries(list).forEach(([k, v]) => cuts.push([`npc_${id}_${k}`, 'assets/past/faces.webp', v])));

  // ---------------------------------------------------------------- downloading, and what to do when it goes wrong
  // Phones drop downloads, and throw pictures out when they run short of memory. So: a few files at a time; one that fails is
  // asked for again, a little later each time; a sheet only counts once it can really be drawn; and nothing empty is ever kept.
  // What still hasn't come (late) is asked for as long as it takes, and turns up in the game the moment it's there.
  const TRIES = [0, 400, 1200, 3000, 5000], STALL = 30000; // ms before each try; how long with nothing coming in at all before a try is given up
  const files = {}, got = {}, late = new Set(); // path → the promise of it; the ones that are here; the ones that aren't
  let busy = 0; const queue = [];
  const turn = () => (busy < 10 ? (busy++, Promise.resolve()) : new Promise((go) => queue.push(go)));
  const pass = () => { const go = queue.shift(); if (go) go(); else busy--; };
  const wait = (ms) => new Promise((go) => setTimeout(go, ms));
  const sheety = (src) => /sheet\d*\.webp$|faces\.(webp|jpg)$/.test(src);
  // is there anything to see in it? (a picture that came through broken, or that the phone has no memory to unpack, draws as nothing)
  function visible(im) {
    const c = document.createElement('canvas'), n = 24; c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true });
    try { x.drawImage(im, 0, 0, n, n); } catch (e) { return false; }
    try { return x.getImageData(0, 0, n, n).data.some((v, i) => i % 4 === 3 && v > 0); } catch (e) { return true; } // (a game opened straight from a file isn't allowed to look: take its word)
  }
  // one try at a file: the picture, or null
  let last = 0; // when anything last came in: on a slow line one file may take minutes, and that's all right while others are coming
  function ask(src, n = 0) {
    return new Promise((res) => {
      const im = new Image(), t0 = performance.now(); let over = false;
      const end = (ok) => { if (over) return; over = true; clearInterval(watch); if (ok) last = performance.now(); res(ok ? im : null); };
      const watch = setInterval(() => { if (performance.now() - Math.max(t0, last) > STALL * (n + 1)) { im.onload = im.onerror = null; im.src = ''; end(false); } }, 3000);
      im.onload = () => { if (!im.width) return end(false); if (!sheety(src)) return end(true);
        (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => end(visible(im))); }; // (a sheet is unpacked now, off the main thread, since it's about to be cut up)
      im.onerror = () => end(false); im.src = src;
    });
  }
  function file(src) {
    if (!files[src]) files[src] = turn().then(async () => {
      try {
        const tries = late.has(src) ? 1 : TRIES.length; // (known to be missing: it's being asked for all the time, so don't keep anybody waiting)
        for (let i = 0; i < tries; i++) {
          if (i) await wait(TRIES[i]);
          if (got[src]) return got[src]; // (the late round got there first)
          if (i > 1) await Promise.race([fetch(src, { cache: 'reload' }).then((q) => q.blob()).catch(() => {}), wait(STALL)]); // past a bad copy the browser may have kept (offline, or not allowed: never mind, the picture itself is asked for next)
          const im = await ask(src, i); if (im) return here(src, im);
        }
      } finally { pass(); }
      console.error('[Downtown Exorcist] missing image: ' + src); // a typo in a path, a file not added, or no connection
      late.add(src); delete files[src]; lateRound(); return new Image();
    });
    return files[src];
  }
  function here(src, im) { got[src] = im; const was = late.delete(src); files[src] = Promise.resolve(im); if (was) { forget((k) => places[k] && places[k][0] === src); tryOn(); } return im; }
  // whatever is still missing, asked for again every few seconds, at once when the connection's back, and for as long as it takes
  let rounds = 0, lateT = 0, asking = false;
  function lateRound(now) {
    clearTimeout(lateT); if (!late.size) { rounds = 0; return; }
    lateT = setTimeout(async () => { if (asking) return lateRound(); asking = true; rounds++;
      for (const src of [...late]) { const im = await ask(src); if (im) here(src, im); }
      asking = false; lateRound(); }, now ? 0 : Math.min(30000, 3000 * (rounds + 1)));
  }
  window.addEventListener('online', () => lateRound(true));

  // any picture by its path. Most sprites are packed, a few sheets per folder (tools/pack_sheets.py): DX_ATLAS says
  // which sheet holds a path and where, and the sprite is cut out of it (a canvas). Each sheet loads once.
  const ATLAS = window.DX_ATLAS || {};
  // a picture's address for an <img>: a sprite cut from a sheet is a canvas, so it gets one made (once)
  const urls = new WeakMap();
  const url = (im) => (!im ? '' : im.src || (urls.has(im) ? urls.get(im) : (im.blank ? '' : (urls.set(im, im.toDataURL()), urls.get(im)))));
  const get = (src) => (ATLAS[src] ? file(ATLAS[src][0]).then((sheet) => cut(sheet, ATLAS[src].slice(1))) : file(src));
  // the sprites that come from sheets: where each one is, and the canvas it's been cut to
  const places = {}, made = {}, blanks = {};
  function spot(k, sheet, box) {
    places[k] = [sheet, box];
    Object.defineProperty(img, k, { enumerable: true, configurable: true, get() {
      if (made[k]) return made[k];
      if (got[sheet]) return (made[k] = cut(got[sheet], box));
      return blanks[k] || (blanks[k] = Object.assign(cut(null, box), { blank: true })); // not here yet: nothing to draw, and nobody may keep it
    } });
  }
  const none = new Image(); // a whole picture that hasn't come (the others are the file itself)
  names.forEach(([k, src]) => { if (ATLAS[src]) spot(k, ATLAS[src][0], ATLAS[src].slice(1)); else Object.defineProperty(img, k, { enumerable: true, configurable: true, get: () => got[src] || none }); });
  cuts.forEach(([k, sheet, box]) => spot(k, sheet, box));
  function load(onProgress) {
    const all = [...new Set(names.map(([, src]) => (ATLAS[src] ? ATLAS[src][0] : src)).concat(cuts.map((c) => c[1])))].sort((a, b) => sheety(b) - sheety(a)); // the people first
    let done = 0;
    return Promise.all(all.map((src) => file(src).then(() => { onProgress && onProgress(++done, all.length); })))
      .then(() => { Object.keys(places).forEach((k) => img[k]); }); // (cut now, all of them: not in the middle of a fight)
  }
  function cut(sheet, [x, y, w, h]) { const [c, cx] = canvas(w, h); if (sheet && sheet.width) cx.drawImage(sheet, x, y, w, h, 0, 0, w, h); return c; }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
  // cut these again next time they're asked for: their sheet has just come, or the phone has thrown the old ones out
  const lost = []; // what else to throw away then (heads cut from sprites, painted effects): each file that keeps such a thing adds a line
  function forget(which) { Object.keys(made).concat(Object.keys(sprites), Object.keys(blanks)).forEach((k) => { if (which(k)) { delete made[k]; delete sprites[k]; delete blanks[k]; } }); lost.forEach((fn) => fn()); }
  const renew = () => forget(() => true);
  // Are the sprites still there? A phone short of memory (or a graphics driver starting over) can empty every canvas without a word.
  // One is kept only to be looked at: if it's gone, so are the others. Looked at when the game comes back to the front, and before each fight.
  let canary = null;
  function check() {
    if (!canary) { const [c, x] = canvas(256, 256); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); canary = c; c.addEventListener('contextrestored', () => { canary = null; renew(); }); return true; }
    if (visible(canary)) return true;
    canary = null; renew(); return false;
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { check(); if (late.size) lateRound(true); } });
  // before a fight: are these really there to be seen? One that isn't is cut again
  function ready(ids) {
    check(); const bad = [];
    ids.forEach((id) => { const im = enemy(id); if (im && !im.blank && !visible(im)) bad.push('enemy_' + ((D.ENEMIES[id] && D.ENEMIES[id].sprite) || id)); });
    if (bad.length) forget((k) => bad.some((b) => k.startsWith(b)));
    if (late.size) lateRound(true);
  }

  // ---------------------------------------------------------------- the protagonist and Sayu (her sprites are in assets/aoife)
  // poses: standard, front, side, back, punch, kick, special, item, portrait;
  // combat poses from the battle sheet (drawn a touch denser so they match in height):
  // c_back, c_punch, c_kick, c_special, c_item
  // faces: stern, smile, grin, hurt, shock, happy
  const sprites = {};
  const own = (im) => { if (im.getContext) return im; const [c, x] = canvas(im.width || 1, im.height || 1); if (im.width) x.drawImage(im, 0, 0); return c; }; // a sprite from a sheet is a canvas already
  const CRES = 2.3; // the combat sheet draws the figures ~12% smaller than the reference sheets
  // the hero's oath outfits (assets/outfits/<principle>/, from tools/build_protagonist.py): loaded
  // when first worn. Until one is loaded and worn, 'hero' means his first clothes
  let outfit = null;
  const worn = {}; // outfit → the sheets it's on
  let wanted = null; // the last outfit asked for: an earlier one that loads late doesn't win
  function dress(o) {
    wanted = o = o && window.DX_OUTFITS[o] ? o : null;
    if (!o) { outfit = null; return Promise.resolve(); }
    return hang(o).then(tryOn);
  }
  // an outfit's pictures, without putting it on (a save's face: A.face(mood, 'hero_' + outfit))
  function hang(o) {
    if (!worn[o]) {
      const list = window.DX_OUTFITS[o]; worn[o] = new Set();
      Object.keys(list).forEach((k) => { const [sheet, ...box] = packed(list[k]) ? [`assets/outfits/${o}/faces.webp`, ...list[k]] : ATLAS[`assets/outfits/${o}/${k}.png`]; spot(`hero_${o}_${k}`, sheet, box); worn[o].add(sheet); });
    }
    return Promise.all([...worn[o]].map(file));
  }
  // into the clothes he's meant to have on, once all of them are here (until then he keeps what he's wearing)
  function tryOn() { if (wanted && worn[wanted] && [...worn[wanted]].every((s) => got[s])) outfit = wanted; }
  const heroSheet = () => (outfit ? 'hero_' + outfit : 'hero');
  function hero(pose, who = 'hero') {
    if (who === 'hero') who = heroSheet();
    let k = who + '_' + pose;
    if (!sprites[k]) {
      if (!img[k] && pose.startsWith('face_')) { console.error('[Downtown Exorcist] no such face: ' + k); k = ['calm', 'stern', 'smile'].map((m) => who + '_face_' + m).find((n) => img[n]) || k; } // a line with a mood nobody drew: another of their faces, rather than a talk that stops dead
      const im = img[k] || none;
      const c = own(im);
      c.res = pose.startsWith('c_') && who === 'hero' ? CRES : RES; // his first clothes' combat poses come from the combat sheet; everyone else's share their reference sheet's scale
      if (im.blank || !im.width) return c;
      sprites[k] = c;
    }
    return sprites[k];
  }
  const face = (mood, who = 'hero') => hero('face_' + mood, who);
  const flips = new WeakMap();
  function flip(src) { // mirrored copy
    if (!flips.has(src)) {
      const [c, x] = canvas(src.width, src.height);
      x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0);
      c.res = src.res; flips.set(src, c);
    }
    return flips.get(src);
  }

  // enemies: state '' (standing), '_hit' or '_down'; cut at sheet resolution like the heroes
  const ERES = 2.3;
  const GHOST_RES = { restless_worker: 3.4, wailing_woman: 3.4, hanged_man: 3.4, child_spirit: 4.8 }; // cut at their own sheet's size (tools/build_spirits.py)
  function enemy(id, state = '') {
    id = (D.ENEMIES[id] && D.ENEMIES[id].sprite) || id; // story enemies borrow another's sprite
    const k = 'enemy_' + id + state;
    if (!sprites[k]) {
      const im = img[k]; if (!im) return null;
      const c = own(im);
      c.res = HD[id] || GHOST_RES[id] || ERES; // the finer sheets carry more pixels per art pixel
      if (im.blank) return c; // not here yet (see spot()): asked for again, never kept
      sprites[k] = c;
    }
    return sprites[k];
  }
  // a sprite's silhouette in one flat colour: white for hit flashes, gold for Sayu's blessing
  const flats = { '#fff': new WeakMap(), '#ffd36a': new WeakMap() };
  function flat(src, col) {
    const m = flats[col];
    if (!m.has(src)) { const [c, x] = canvas(src.width, src.height); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); c.res = src.res; m.set(src, c); }
    return m.get(src);
  }
  // an enemy's painted portrait, if their sheet has one (a canvas, drawn smoothly), else null
  function portrait(id) {
    id = (D.ENEMIES[id] && D.ENEMIES[id].sprite) || id;
    const k = 'enemy_' + id + '_portrait', im = img[k];
    if (!im || !im.width) return null;
    if (!sprites[k]) { const [c, x] = canvas(im.width, im.height); x.imageSmoothingEnabled = true; x.drawImage(im, 0, 0); c.res = 2; sprites[k] = c; }
    return sprites[k];
  }
  const white = (src) => flat(src, '#fff');
  const tint = (src) => flat(src, '#ffd36a');

  // the stage's own grid: 384x216 logical units (wider screens add width, stage.js)
  const W = 384, H = 216;

  // weapon icon (menus) and its swing frame (drawn over the target when it lands)
  // (a weapon with .sprite borrows another's pictures: the blessed blades)
  const weapon = (id, swing) => img['w_' + ((D.WEAPONS[id] && D.WEAPONS[id].sprite) || id) + (swing ? '_swing' : '')];
  return { load, get, url, missing: () => late.size, again: () => lateRound(true), ready, renew, lost, hero, face, flip, enemy, portrait, white, tint, weapon, img, W, H, dress, hang, heroSheet };
})();
