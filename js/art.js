// Sprite loading: the characters, enemies, weapons and effects, and the story pictures.
//
// The protagonist's sprites come from his reference sheet at the sheet's own resolution
// (tools/build_protagonist.py). They are finer than the enemies' pixel art, so each carries
// .res, the sheet pixels per art pixel, and the screen draws them smoothly at that density.
DX.art = (() => {
  const D = DX.data, SHEETS = { hero: ['protagonist', window.DX_HERO.sprites], aoife: ['aoife', window.DX_AOIFE.sprites], grenkov: ['grenkov', window.DX_GRENKOV.sprites], isabella: ['isabella', window.DX_ISABELLA.sprites], blanche: ['blanche', window.DX_BLANCHE.sprites], oldman: ['oldman', window.DX_OLDMAN.sprites], kaz: ['kaz', window.DX_KAZ.sprites], purrsec: ['purrsec', window.DX_PURRSEC.sprites], daemon: ['daemon', window.DX_DAEMON.sprites], wren: ['wren', window.DX_WREN.sprites], billy: ['billy', window.DX_BILLY.sprites], winnie: ['winnie', window.DX_WINNIE.sprites], john: ['john', window.DX_JOHN.sprites], grenkov_full: ['grenkov_full', window.DX_GRENKOV_FULL.sprites], blanche_full: ['blanche_full', window.DX_BLANCHE_FULL.sprites] };
  const RES = 2.6; // sheet pixels per pixel of the drawing's own grid
  const img = {};
  const names = [];
  names.push(['fx_aura', 'assets/fx/aura.png'], ['fx_ghost', 'assets/fx/ghost.png'], ['fx_wing', 'assets/fx/wing.png'], ['fx_risen', 'assets/fx/risen.png'], ['nightmare', 'assets/enemies/nightmare.png'], ...['morning', 'afternoon', 'night'].map((t) => ['ic_' + t, `assets/fx/time_${t}.png`]), ...['full_pair', 'grenkovfull', 'blanchefull', 'will_dead', 'john_street', 'john_rain1', 'john_rain2', 'john_photo', 'john_smile', 'map_day', 'map_night', 'home', 'walk', 'reach', 'ghosts', 'sit', 'city', 'street', 'splash', 'splash_kratos', 'splash_metanoia', 'splash_harmonia', 'splash_genesis', 'splash_gnosis', 'splash_apeiron', 'morning', 'fight', 'cityday', 'lantern', 'door', 'parlour', 'lesson', 'site', 'scaffold', 'meet', 'isabella', 'farewell', 'busstop', 'avenue', 'hug', 'blanche', 'clinic', 'nightcity', 'hhouse', 'hinside', 'photo', 'yard', 'trapdoor', 'cellar', 'cellar_dark', 'shed', 'leave', 'missions', 'cereal', 'kaz', 'kazbus', 'purrsec', 'purrshop', 'kazsplash', 'oath_isabella', 'oath_kaz', 'oath_winnie', 'grenkovsplash', 'blanchesplash', 'winniesplash', 'aff_grenkov', 'aff_isabella', 'aff_blanche', 'aff_kaz', 'aff_purrsec', 'aff_wren', 'wren_tail', 'aff_billy', 'aff_winnie', 'aff_john', 'ranks', 'billy_cafe', 'bar', 'barmad', 'barbg', 'jukebox', 'truedaemon', 'aftermath', 'recovery', 'laundry', 'library_gren', 'library', 'vellgate', 'kazmeals', 'vellhall', 'winniesign', 'cemetery', 'tombs', 'cemparty', 'mausoleum', 'revenant', 'cemhurt', 'john_door', 'john_look', 'lantern_wet', 'cassian', 'cassian_hall', 'gryphon', 'drama1', 'drama2', 'toilet_girl', 'stitches', 'toilet', 'johnsplash', 'oath_john', 'ilm_table', 'market', 'market_crowd', 'purr_wave', 'market_show', 'showman', 'stacks', 'stacks_blanche', 'stacks_lady', 'irene', 'burial', 'council', 'park_crowd', 'park_lady', 'grenkov_tells', 'townhall', 'townhall_turn', 'townhall_walk1', 'townhall_walk2', 'townhall_walk3', 'sayu_kick', 'sayu_wink', 'sayusplash', 'oath_sayu', 'world_rise', 'world_sky', 'stuck', 'river', 'river_man', 'river_dark', 'will_face', 'will_down', 'will_eyes'].map((k) => ['art_' + k, 'assets/scenes/' + k + '.jpg']));
  // enemies from the finer sheets (assets/enemies/hd.js, tools/build_enemies_hd.py) also have a painted portrait, and may be
  // a sprite no enemy id has (the prologue's possessed thug: boss_enforcer)
  const HD = window.DX_ENEMY_HD;
  const enemyIds = [...new Set(Object.keys(D.ENEMIES).filter((k) => !D.ENEMIES[k].sprite).concat(Object.keys(HD)))];
  enemyIds.forEach((k) => ['', '_hit', '_down'].forEach((st) => names.push(['enemy_' + k + st, `assets/enemies/${k}${st}.png`])));
  ['will', 'will_two'].forEach((k) => names.push(['enemy_' + k + '_cast', `assets/enemies/${k}_cast.png`])); // how he attacks (combat.js: willMove())
  names.push(['enemy_will_last_portrait', 'assets/enemies/will_last_portrait.jpg']); // his face, at the very end (the speaker 'e:will_last:Will')
  ['_crouch', '_stagger'].forEach((st) => names.push(['enemy_stitched_girl' + st, `assets/enemies/stitched_girl${st}.png`])); // two more poses (combat.js: f.pose)
  Object.keys(HD).forEach((k) => names.push(['enemy_' + k + '_portrait', `assets/enemies/${k}_portrait.jpg`]));
  Object.keys(D.WEAPONS).filter((k) => !D.WEAPONS[k].sprite).forEach((k) => ['', '_swing'].forEach((st) => names.push(['w_' + k + st, `assets/weapons/${k}${st}.png`])));
  // faces come packed, one sheet per folder (tools/pack_faces.py, tools/build_faces.py): a manifest entry
  // [x, y, w, h] is a face's place in assets/<folder>/faces.png, cut apart once the sheet has loaded
  const packed = (v) => v.length === 4;
  const cuts = []; // [the face's key, its sheet's key, its place]
  Object.entries(SHEETS).forEach(([who, [dir, list]]) => {
    Object.entries(list).forEach(([k, v]) => (packed(v) ? cuts.push([who + '_' + k, who + '_facesheet', v]) : names.push([who + '_' + k, `assets/${dir}/${k}.png`])));
    if (Object.values(list).some(packed)) names.push([who + '_facesheet', `assets/${dir}/faces.png`]);
  });
  // the townsfolk (js/game/townsfolk.js): two painted faces each, all in one sheet, A.face('happy' | 'sad', 'npc_<id>')
  names.push(['npc_facesheet', 'assets/npcs/faces.jpg']);
  Object.entries(window.DX_NPCS).forEach(([id, list]) => Object.entries(list).forEach(([k, v]) => cuts.push([`npc_${id}_${k}`, 'npc_facesheet', v])));

  // any picture by its path. Most sprites are packed, a few sheets per folder (tools/pack_sheets.py): DX_ATLAS says
  // which sheet holds a path and where, and the sprite is cut out of it (a canvas). Each sheet loads once.
  const ATLAS = window.DX_ATLAS || {}, files = {};
  function file(src) {
    if (!files[src]) files[src] = new Promise((res) => {
      const im = new Image();
      im.onload = im.onerror = (e) => { if (e.type === 'error') console.error('[Downtown Exorcist] missing image: ' + im.src); res(im); }; // a typo in a path, or a file not added
      im.src = src;
    });
    return files[src];
  }
  // a picture's address for an <img>: a sprite cut from a sheet is a canvas, so it gets one made (once)
  const urls = new WeakMap();
  const url = (im) => (!im ? '' : im.src || (urls.has(im) ? urls.get(im) : (urls.set(im, im.toDataURL()), urls.get(im))));
  const get = (src) => (ATLAS[src] ? file(ATLAS[src][0]).then((sheet) => cut(sheet, ATLAS[src].slice(1))) : file(src));
  function load(onProgress) {
    let done = 0;
    return Promise.all(names.map(([k, src]) => get(src).then((im) => { img[k] = im; onProgress && onProgress(++done, names.length); })))
      .then(() => cuts.forEach(([k, sheet, v]) => (img[k] = cut(img[sheet], v))));
  }
  // one sprite out of its sheet (a missing sheet was reported when it failed to load: an empty sprite, then)
  function cut(sheet, [x, y, w, h]) { const [c, cx] = canvas(w, h); if (sheet && sheet.width) cx.drawImage(sheet, x, y, w, h, 0, 0, w, h); return c; }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }

  // ---------------------------------------------------------------- the protagonist and Sayu (her sprites are in assets/aoife)
  // poses: standard, front, side, back, punch, kick, special, item, portrait;
  // combat poses from the battle sheet (drawn a touch denser so they match in height):
  // c_back, c_punch, c_kick, c_special, c_item
  // faces: stern, smile, grin, hurt, shock, happy
  const sprites = {};
  const CRES = 2.3; // the combat sheet draws the figures ~12% smaller than the reference sheets
  // the hero's oath outfits (assets/outfits/<principle>/, from tools/build_protagonist.py): loaded
  // when first worn. Until one is loaded and worn, 'hero' means his first clothes
  let outfit = null;
  const worn = {};
  let wanted = null; // the last outfit asked for: an earlier one that loads late doesn't win
  function dress(o) {
    wanted = o = o && window.DX_OUTFITS[o] ? o : null;
    if (!o) { outfit = null; return Promise.resolve(); }
    if (!worn[o]) {
      const list = window.DX_OUTFITS[o], keys = Object.keys(list), faces = keys.filter((k) => packed(list[k]));
      worn[o] = Promise.all(keys.filter((k) => !packed(list[k])).map((k) => get(`assets/outfits/${o}/${k}.png`).then((im) => (img[`hero_${o}_${k}`] = im)))
        .concat(faces.length ? [get(`assets/outfits/${o}/faces.png`).then((sh) => faces.forEach((k) => (img[`hero_${o}_${k}`] = cut(sh, list[k]))))] : []));
    }
    return worn[o].then(() => { if (wanted === o) outfit = o; });
  }
  const heroSheet = () => (outfit ? 'hero_' + outfit : 'hero');
  function hero(pose, who = 'hero') {
    if (who === 'hero') who = heroSheet();
    const k = who + '_' + pose;
    if (!sprites[k]) {
      const im = img[k];
      const [c, x] = canvas(im.width, im.height);
      x.drawImage(im, 0, 0);
      c.res = pose.startsWith('c_') && who === 'hero' ? CRES : RES; // his first clothes' combat poses come from the combat sheet; everyone else's share their reference sheet's scale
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
      const [c, x] = canvas(im.width, im.height);
      x.drawImage(im, 0, 0);
      c.res = HD[id] || GHOST_RES[id] || ERES; // the finer sheets carry more pixels per art pixel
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
  return { load, get, url, hero, face, flip, enemy, portrait, white, tint, weapon, img, W, H, dress, heroSheet };
})();
