// Downtown Exorcist · js/game/score.js
// What the music is for: which piece goes with the picture, the place or the fight on screen (the pieces: tools/build_music.py, and tools/build_licensed.py for Kevin MacLeod's; the player: js/music.js).
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

const FIGHT_TUNES = DX.music.FIGHTS;
const tuned = (o) => Object.fromEntries(Object.entries(o).flatMap(([tune, keys]) => keys.split(' ').map((k) => [k, tune])));
// by picture (assets/scenes). Not here: 'calm'
const ART_TUNE = tuned({
  title: 'city walk reach fight street sit splash splash_kratos splash_metanoia splash_harmonia splash_genesis splash_gnosis splash_apeiron',
  cityday: 'cityday avenue',
  city: 'nightcity townhall townhall_turn sayu_wink vellgate vellhall winniesign purrsec purrshop', // (Purrsec's has none of its own: the city's goes on)
  noir: 'home morning cereal room_day room_grey room_night room_empty kazmeals wren_tail kazbus ch5_flat ch5_witches ch5_training ch5_blanche ch5_isabella',
  bar: 'bar barbg jukebox',
  tender: 'past_pair farewell busstop billy_cafe',
  detective: 'missions library drama1 drama2 council grenkov_tells stuck',
  school: 'cassian cassian_hall gryphon',
  eerie: 'ghosts hhouse hinside yard cemetery market stacks',
  under: 'trapdoor cellar tombs mausoleum',
  girl: 'toilet_girl stitches',
  dread: 'past_ghosts cellar_dark revenant barmad truedaemon cemhurt toilet stacks_blanche stacks_lady park_crowd park_lady townhall_walk1 townhall_walk2 townhall_walk3 sayu_kick river river_man will_face will_down will_eyes world_rise world_sky',
  sorrow: 'photo shed leave aftermath irene burial will_dead john_rain1 john_rain2 john_photo',
  dawn: 'john_smile',
  angel: 'oath',
  carnival: 'market_crowd purr_wave market_show showman',
  witches: 'cemparty past_cultist',
  full: 'full_pair',
});
// by place, when there's no picture over it
const PLACE_TUNE = tuned({
  title: 'title', city: 'alley townhall vellgate vellhall', noir: 'room', bar: 'bar', detective: 'library', school: 'cassian cassian_hall gryphon', dread: 'dream toilet', under: 'cellar mausoleum',
  eerie: 'site house yard cemetery market stacks river', sorrow: 'hollin',
});
// by who's in the fight: any one of them decides. The rest: 'boss' if somebody is one, 'witches', 'ghost' for spirits, 'stitched' for anybody made of several people, and 'battle'
const FOE_TUNE = tuned({
  girl: 'stitched_girl',
  daemon: 'mv_daemon mv_true infant_revenant bloated_mass hellhound horned_fiend infernal_cleric succubus brimstone_brute shadow_devil',
  carnival: 'showman acrobat tamer spinner birthday_boy',
  will: 'will will_two',
});
function fightTune(b) {
  const own = b.foes.map((f) => FOE_TUNE[f.id]).find(Boolean), data = b.foes.map((f) => D.ENEMIES[f.id]);
  if (b.full) return 'full'; // Mr. Grenkov and Blanche, not holding back
  if (own === 'daemon' && b.opt.foePr) return 'boss'; // the angel answered: now it's a fight
  return own || (data.some((e) => e.stitched) ? 'stitched' : data.some((e) => e.boss) ? 'boss' : data.some((e) => e.kind === 'witch') ? 'witches' : b.foes.some((f) => f.spirit) ? 'ghost' : 'battle');
}
function pickTrack() {
  if (RV.on) return 'reveal'; // somebody is joining the party
  if (!S) return 'title';
  if (view.hush || view.still) return null; // a silence the story asks for (still: no music, but you can hear the weather)
  if (view.dream) return 'dread'; // the nightmare
  if (view.scene === 'dark') return null; // and waking from it
  if ($('.ilm')) return 'ilmondo'; // the card table
  const art = view.art, own = ART_TUNE[art], night = S.day && S.day.t === 2;
  if ($('.cmap')) return 'city'; // the city map, at any time of day
  if (B) return own === 'angel' || own === 'full' ? own : fightTune(B); // (a splash over a fight changes nothing, but an angel does)
  if (view.rest && view.quiet) return null; // it's over, and nobody feels like celebrating
  if (view.scene === 'title') return 'title'; // the menus, and a save on its way in
  if (/^aff(10)?_/.test(art || '')) return 'tender'; // time with one of them
  if (S.task && S.task.at && S.task.inv) return 'detective'; // a job that's somebody's puzzle
  if (S.fin && S.fin.open && view.scene === 'room' && /^(home|morning|cereal|room_)/.test(art || '')) return 'detective'; // the same day again, until it's solved
  if (S.chStep === 'gryphon' && S.sch && (!art || own === 'school')) return 'school'; // St. Cassian's, looking for whatever is wrong with it
  if (S.chStep === 'office') return view.scene === 'avenue' ? 'city' : 'sorrow'; // that night, at Blanche's, with the girl on the table
  if (view.scene === 'bar' && S.ch === 2 && !art) return 'dread'; // the jukebox has stopped, and it isn't playing again until she puts something on
  if (S.ch && (view.over || /^splash/.test(art || ''))) return 'cityday'; // out of the door in his new clothes
  if (art) return own || 'calm';
  if (!S.ch) return view.linger ? 'dread' : 'title'; // (ten years ago, in the red)
  return view.scene === 'avenue' ? (night ? 'city' : 'cityday') : PLACE_TUNE[view.scene] || 'calm';
}
// a fight has just started: its piece now, not at the next tick, and what may be needed at the end of it
function fightMusic() {
  if (OPT.music <= 0 || !actx) return;
  musicTick(); DX.music.ready(actx, ['won', 'wonboss', 'lost']);
}
// ...and it's over. Beating somebody the story is sad or frightened about isn't a triumph: no fanfare for them, just the quiet
function overMusic(res, opt, foes) {
  view.quiet = res === 'win' && !!opt.story && !['battle', 'ghost', 'witches', 'boss'].includes(fightTune({ opt: {}, foes }));
  if (OPT.music <= 0 || !actx || view.dream || view.still || view.hush || res === 'fled') return;
  if (res !== 'win') DX.music.sting(actx, 'lost');
  else if (!view.quiet) DX.music.sting(actx, foes.some((f) => f.boss) ? 'wonboss' : 'won');
}
// once somebody has touched the game: the pieces that must not be late, one at a time, while nothing else is going on. What comes up in every chapter first, then this one's
const aheadOf = () => ['battle', 'ghost', 'boss', 'reveal'].concat(!S ? [] : S.ch === 1 ? ['daemon'] : S.ch === 2 ? ['daemon', 'angel'] : S.ch === 3 ? ['witches', 'daemon'] : S.ch >= 4 ? ['stitched', 'carnival'] : [], S && S.fin && S.fin.solved ? ['will', 'full'] : []);
const askedFor = new Set();
function musicAhead() {
  if (OPT.music <= 0 || !actx || B) return;
  const next = aheadOf().find((n) => !askedFor.has(n)); if (next) { askedFor.add(next); DX.music.ready(actx, [next]); }
}
