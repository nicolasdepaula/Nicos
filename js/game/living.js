// Downtown Exorcist · js/game/living.js
// What moves in a picture, where the painting itself shows something that would: rain on wet ground, a river, leaves and cloth in the wind, smoke, flames. And the camera, closing in slowly.
// The game's scripts share one global scope, loaded in order by index.html (see README).
'use strict';

// ---- what moves in each picture. Most have nothing here, on purpose: a room where people are talking stands still. Nothing is made to move just so that something does: no
// breathing, no hair stirring indoors, no lamps swinging, no glitter. Places are fractions of the picture. (Light, fog and dust: AIR, ambience.js. The weather: weather.js)
//   warp [[x0, y0, x1, y1, kind, how far (stage units)]]: that part of the painting itself moves. Nothing at its edges does, so it always joins up with the rest. Kinds:
//     water (a river; wet ground, only while it rains) leaf (foliage outdoors, with the wind) cloth (hangs from the top, outdoors) hair (only when the picture has the wind in it) smoke (curls upwards) flame tape (a wave running along it) swing (to and fro)
//   storm: the weather outside its windows (pane in AIR) can flash     windy: 0, for a place with no wind (indoors)
//   traffic, birds, clouds, dapple: weather.js     shown: how much of a strip has been drawn so far, from the left (the rest is black)
//   rings [[x0, y0, x1, y1, how many]]: drips landing in a puddle     drops [[x, y0, y1, period ms]]: one drip, falling     scan [[x0, y0, x1, y1, colour, period ms]]: the line on a heart monitor
//   spray [[x, y, height, how many]]: a fountain     rush [[x0, y0, x1, y1]]: the world going past a window     shake: the picture lands with a jolt (how hard)
//   say { sound: [x, y] }: where a sound that breaks the silence is written (words.js)     snd: more sounds (as in AIR)
const LIFE = {
  // the city
  city: { say: { thunder: [0.5, 0.18] }, warp: [[0.36, 0.69, 0.8, 0.87, 'water', 1], [0.8, 0.685, 1, 0.76, 'water', 0.8]], traffic: [[0.3, 0.668, 0.92, 0.664, 9, 21000]] },
  nightcity: { say: { thunder: [0.5, 0.18] }, warp: [[0.36, 0.69, 0.8, 0.87, 'water', 1], [0.8, 0.685, 1, 0.76, 'water', 0.8]], traffic: [[0.3, 0.668, 0.92, 0.664, 9, 21000]] },
  cityday: { warp: [[0.37, 0.65, 0.8, 0.87, 'water', 0.9], [0, 0.68, 0.11, 1, 'leaf', 0.9], [0.2, 0.86, 0.35, 1, 'leaf', 0.6]], birds: [[0.12, 0.02, 0.95, 0.3, 9, 2.6]], clouds: 0.3, snd: ['birds'] },
  street: { warp: [[0.5, 0.7, 0.68, 0.98, 'water', 0.7], [0.78, 0.72, 0.9, 1, 'water', 0.7], [0, 0, 0.12, 0.5, 'leaf', 0.6]] },
  walk: { warp: [[0.55, 0.7, 0.68, 0.98, 'water', 0.7], [0.78, 0.72, 0.9, 1, 'water', 0.7], [0, 0, 0.12, 0.5, 'leaf', 0.6]] },
  wren_tail: { warp: [[0, 0.62, 0.62, 1, 'water', 0.7], [0.92, 0.55, 1, 1, 'leaf', 0.8]] },
  avenue: { warp: [[0.4, 0, 0.72, 0.3, 'leaf', 1.3], [0.74, 0.02, 0.9, 0.14, 'leaf', 1], [0.762, 0.08, 0.82, 0.31, 'cloth', 1.4], [0.2, 0.72, 0.98, 1, 'water', 0.7]] },
  busstop: { warp: [[0.6, 0, 0.78, 0.3, 'leaf', 1.2], [0.845, 0.08, 0.9, 0.29, 'cloth', 1.2], [0.6, 0.62, 1, 1, 'water', 0.8]] },
  vellgate: { warp: [[0, 0, 0.32, 0.32, 'leaf', 1.4], [0.1, 0.35, 0.15, 0.6, 'cloth', 1.2], [0.12, 0.76, 1, 1, 'water', 0.8]] },
  kazmeals: { warp: [[0.86, 0.62, 1, 1, 'water', 0.7]] },
  // ten years ago
  past_cultist: { windy: 0, warp: [[0.082, 0.142, 0.118, 0.185, 'flame', 0.9], [0.25, 0.172, 0.292, 0.21, 'flame', 0.9], [0.343, 0.226, 0.354, 0.248, 'flame', 0.8]] },
  past_pair: { windy: 0, warp: [[0.088, 0.148, 0.127, 0.197, 'flame', 0.9], [0.25, 0.178, 0.259, 0.203, 'flame', 0.8]] },
  past_ghosts: { say: { thunder: [0.46, 0.1] }, warp: [[0, 0, 0.3, 0.13, 'leaf', 1.8], [0.77, 0.71, 1, 0.88, 'water', 0.8], [0, 0.12, 0.1, 0.4, 'smoke', 2], [0.14, 0.35, 0.2, 0.52, 'smoke', 1.6]] },
  // home
  home: { storm: 1 }, room_night: { storm: 1 },
  // 9 Lantern Row
  lantern: { warp: [[0, 0, 0.36, 0.16, 'leaf', 1.5], [0, 0.36, 0.11, 0.56, 'leaf', 1], [0.42, 0.54, 0.56, 0.72, 'leaf', 0.8], [0, 0.76, 0.6, 1, 'water', 0.7]] },
  lantern_wet: { warp: [[0, 0, 0.36, 0.16, 'leaf', 1.5], [0, 0.36, 0.11, 0.56, 'leaf', 1], [0.42, 0.54, 0.56, 0.72, 'leaf', 0.8]], dapple: [[0.18, 0, 0.82, 0.86, 0.3]] },
  john_door: { warp: [[0, 0, 0.36, 0.16, 'leaf', 1.5], [0, 0.36, 0.11, 0.56, 'leaf', 1]], dapple: [[0.18, 0, 0.48, 0.86, 0.3], [0.63, 0, 0.84, 0.86, 0.3]] },
  john_look: { warp: [[0, 0, 0.26, 0.36, 'leaf', 1.6]], dapple: [[0.62, 0, 1, 1, 0.28]] },
  door: { warp: [[0, 0.34, 0.14, 0.86, 'leaf', 1.2]] },
  parlour: { windy: 0, warp: [[0.473, 0.545, 0.493, 0.592, 'flame', 0.8]], snd: ['tick'] },
  ranks: { windy: 0, warp: [[0.886, 0.51, 0.934, 0.63, 'flame', 1.5]], snd: ['tick'] },
  lesson: { windy: 0, warp: [[0.886, 0.51, 0.934, 0.63, 'flame', 1.5]], snd: ['tick'] },
  kaz: { windy: 0, warp: [[0.452, 0.485, 0.47, 0.54, 'flame', 0.9], [0.118, 0.375, 0.134, 0.43, 'flame', 0.8], [0.974, 0.53, 0.994, 0.585, 'flame', 0.8], [0.59, 0.3, 0.68, 0.47, 'smoke', 1.8]] },
  laundry: { windy: 0, warp: [[0.965, 0.5, 0.995, 0.58, 'flame', 1], [0.795, 0.41, 0.812, 0.45, 'flame', 0.8]] },
  library: { snd: ['tick', 'page'] },
  library_gren: { snd: ['tick', 'page'] },
  // Chainer Street
  site: { warp: [[0, 0, 0.4, 0.3, 'leaf', 1.7], [0.87, 0.28, 1, 0.58, 'cloth', 2], [0.8, 0.78, 1, 1, 'leaf', 0.9]], clouds: 0.34 },
  meet: { warp: [[0, 0, 0.26, 0.17, 'leaf', 1.6], [0.81, 0.02, 0.94, 0.42, 'cloth', 2]], clouds: 0.22 },
  scaffold: { warp: [[0, 0, 0.26, 0.17, 'leaf', 1.6], [0.81, 0.02, 0.94, 0.42, 'cloth', 2.2], [0.54, 0.22, 0.83, 0.82, 'smoke', 1.5]] },
  // Blanche's
  clinic: { snd: ['tick'] },
  recovery: { windy: 0, scan: [[0.115, 0.222, 0.19, 0.318, '110,255,190', 1900]], snd: ['beep'] },
  // Hollin Road
  hhouse: { say: { thunder: [0.7, 0.18] }, warp: [[0, 0, 0.26, 0.3, 'leaf', 1.8], [0.05, 0.53, 0.84, 0.64, 'tape', 1.2], [0, 0.78, 1, 1, 'water', 0.8], [0, 0.85, 0.14, 1, 'leaf', 1]] },
  leave: { warp: [[0, 0, 0.24, 0.24, 'leaf', 1.8], [0.05, 0.53, 0.59, 0.65, 'tape', 1.2], [0, 0.82, 0.58, 1, 'water', 0.8], [0.88, 0.8, 1, 1, 'water', 0.8]] },
  garden: { warp: [[0.49, 0, 0.86, 0.29, 'leaf', 1.4], [0.29, 0.2, 0.505, 0.6, 'leaf', 1.1]] },
  yard: { warp: [[0.712, 0.24, 0.872, 0.56, 'swing', 1.6], [0.35, 0.02, 0.66, 0.3, 'leaf', 1], [0.3, 0.84, 0.56, 0.98, 'water', 0.9]] },
  trapdoor: { warp: [[0.6, 0.02, 1, 0.42, 'leaf', 0.9], [0.6, 0.6, 1, 0.98, 'leaf', 0.8], [0.18, 0.76, 0.4, 0.96, 'water', 0.8]] },
  cellar: { say: { drip: [0.62, 0.42] }, rings: [[0.56, 0.5, 0.66, 0.66, 1]], drops: [[0.612, 0.1, 0.6, 3400]] },
  cellar_dark: { say: { drip: [0.62, 0.42] }, rings: [[0.56, 0.5, 0.66, 0.66, 1]], drops: [[0.612, 0.1, 0.6, 3400]] },
  shed: { say: { drip: [0.45, 0.35] }, rings: [[0.36, 0.66, 0.48, 0.78, 1]], drops: [[0.42, 0.02, 0.72, 4100]] },
  // the Drowned Rat
  bar: { storm: 1, windy: 0, warp: [[0.55, 0.82, 0.6, 0.96, 'smoke', 1.6]], snd: ['clink'] },
  barmad: { windy: 0, warp: [[0.55, 0.82, 0.6, 0.96, 'smoke', 1.6]] },
  barbg: { storm: 1 }, jukebox: { storm: 1 }, truedaemon: { storm: 1 },
  aftermath: { storm: 1, warp: [[0.4, 0, 0.62, 0.33, 'smoke', 2.2]] },
  // the old cemetery
  cemetery: { warp: [[0.24, 0, 0.8, 0.12, 'leaf', 1.4]], clouds: 0.4 },
  tombs: { warp: [[0.3, 0, 0.62, 0.12, 'leaf', 1.3]], clouds: 0.4 },
  cemparty: { warp: [[0.1, 0, 0.6, 0.1, 'leaf', 1.3]], clouds: 0.3 },
  revenant: { warp: [[0.1, 0.36, 0.56, 0.72, 'smoke', 2.4], [0.3, 0.08, 0.72, 0.36, 'smoke', 2.2], [0.02, 0.62, 0.5, 1, 'smoke', 1.6]] },
  // St. Cassian's
  cassian: { warp: [[0, 0, 0.56, 0.2, 'leaf', 1.6], [0, 0.1, 0.07, 0.42, 'leaf', 1.2], [0.415, 0.32, 0.442, 0.48, 'cloth', 0.9], [0.686, 0.32, 0.712, 0.48, 'cloth', 0.9]], spray: [[0.557, 0.585, 15, 34]], clouds: 0.26, dapple: [[0, 0.72, 1, 1, 0.2]] },
  cassian_hall: { snd: ['murmur'] },
  drama1: { shown: 0.5, snd: ['murmur'] },
  drama2: { snd: ['murmur'] },
  // the end of act 1
  market: { warp: [[0, 0.24, 0.225, 0.36, 'cloth', 1.1], [0.81, 0.2, 1, 0.33, 'cloth', 1.1], [0, 0.02, 0.18, 0.26, 'leaf', 1.4]], clouds: 0.3 },
  market_crowd: { warp: [[0, 0.18, 0.24, 0.32, 'cloth', 1.1], [0.81, 0.14, 1, 0.3, 'cloth', 1.1], [0, 0, 0.16, 0.18, 'leaf', 1.4]], clouds: 0.26, snd: ['murmur'] },
  purr_wave: { warp: [[0, 0.1, 0.23, 0.22, 'cloth', 0.9]], snd: ['murmur'] },
  market_show: { warp: [[0, 0.22, 0.22, 0.36, 'cloth', 1], [0.82, 0.2, 1, 0.34, 'cloth', 1], [0, 0, 0.17, 0.2, 'leaf', 1.3]], clouds: 0.24, snd: ['murmur'] },
  stacks: { windy: 0, warp: [[0.155, 0.22, 0.17, 0.27, 'flame', 0.6], [0.255, 0.23, 0.268, 0.28, 'flame', 0.6]], snd: ['tick', 'page'] },
  stacks_lady: { snd: ['tick'] },
  park_crowd: { warp: [[0.24, 0, 0.47, 0.13, 'leaf', 1.5], [0.58, 0, 0.88, 0.1, 'leaf', 1.3]], dapple: [[0, 0.6, 1, 1, 0.2]], clouds: 0.22 },
  park_lady: { warp: [[0.4, 0, 0.58, 0.2, 'leaf', 1.6]] },
  grenkov_tells: { windy: 0, warp: [[0.137, 0.13, 0.172, 0.22, 'flame', 1.6]], snd: ['tick'] },
  council: { windy: 0, warp: [[0.523, 0.535, 0.54, 0.6, 'flame', 1], [0.132, 0.4, 0.146, 0.45, 'flame', 0.8]], snd: ['tick'] },
  burial: { warp: [[0.375, 0.5, 0.52, 0.86, 'cloth', 1.6], [0.56, 0, 1, 0.14, 'leaf', 1.4], [0, 0.26, 0.09, 0.9, 'leaf', 0.8]] },
  // Purrsec's
  purrsec: { windy: 0, warp: [[0.26, 0.56, 0.33, 0.72, 'smoke', 1.8]], snd: ['keys'] },
  aff_purrsec: { windy: 0, warp: [[0.06, 0.54, 0.13, 0.68, 'smoke', 1.8]] },
  // time with the others
  kazbus: { rush: [[0.06, 0.02, 0.31, 0.12], [0.02, 0.12, 0.155, 0.62]] },
  billy_cafe: { windy: 0, warp: [[0.4, 0.62, 0.45, 0.74, 'smoke', 1.4]] },
  aff_blanche: { windy: 0, warp: [[0.2, 0.62, 0.25, 0.78, 'smoke', 1.2]], snd: ['clink'] },
  aff_wren: { warp: [[0.64, 0, 0.73, 0.36, 'leaf', 1.2]], snd: ['clink'] },
  aff_grenkov: { snd: ['tick', 'clink'] },
  aff_isabella: { warp: [[0, 0, 0.64, 0.12, 'leaf', 1.4], [0.64, 0, 1, 0.12, 'leaf', 1.4]], dapple: [[0.68, 0.42, 1, 1, 0.28]] },
  aff_john: { warp: [[0.03, 0.66, 0.4, 1, 'cloth', 2.4], [0, 0, 0.18, 0.78, 'leaf', 1.2], [0.36, 0.02, 0.47, 0.26, 'hair', 1.2]], dapple: [[0.18, 0, 1, 1, 0.3]] },
  aff_kaz: { warp: [[0, 0, 0.22, 0.26, 'leaf', 1]], snd: ['murmur'] },
  aff_winnie: { storm: 1, windy: 0, warp: [[0.005, 0.28, 0.045, 0.42, 'flame', 1]] },
  // the Town Hall, in the rain
  townhall: { say: { thunder: [0.7, 0.14] }, warp: [[0.35, 0.44, 0.375, 0.58, 'cloth', 0.9], [0.44, 0.44, 0.468, 0.56, 'cloth', 0.9], [0.655, 0.44, 0.685, 0.56, 'cloth', 0.9], [0, 0, 0.12, 0.3, 'leaf', 1.4], [0.9, 0, 1, 0.3, 'leaf', 1.4], [0, 0.82, 0.16, 1, 'leaf', 0.8], [0.08, 0.68, 0.94, 1, 'water', 0.8]] },
  townhall_turn: { warp: [[0.35, 0.44, 0.375, 0.58, 'cloth', 0.9], [0.655, 0.44, 0.685, 0.56, 'cloth', 0.9], [0, 0, 0.12, 0.3, 'leaf', 1.4], [0.9, 0, 1, 0.3, 'leaf', 1.4], [0.36, 0.68, 0.94, 1, 'water', 0.8]] },
  townhall_walk1: { shown: 0.324 },
  townhall_walk2: { shown: 0.663, warp: [[0.48, 0.42, 0.65, 0.76, 'cloth', 1.4]] },
  townhall_walk3: { warp: [[0.48, 0.42, 0.65, 0.76, 'cloth', 1.4], [0.68, 0.3, 0.8, 0.64, 'cloth', 1.6]] },
  sayu_kick: { shake: 1, warp: [[0.16, 0.02, 0.34, 0.2, 'hair', 2.2], [0.86, 0.06, 1, 0.6, 'hair', 2.2], [0.4, 0.62, 0.66, 1, 'cloth', 1.6], [0.8, 0.66, 1, 1, 'cloth', 1.6]] },
  stuck: { windy: 0, warp: [[0.488, 0.53, 0.506, 0.595, 'flame', 1], [0.13, 0.41, 0.146, 0.455, 'flame', 0.8]], snd: ['tick', 'page'] },
  river: { warp: [[0.08, 0, 0.5, 0.26, 'leaf', 1.7], [0.7, 0.69, 1, 0.81, 'water', 1], [0, 0.74, 0.1, 1, 'leaf', 0.8]], birds: [[0.42, 0.02, 1, 0.24, 8, 2.4]], clouds: 0.28, dapple: [[0, 0.7, 0.6, 1, 0.26]] },
  river_man: { warp: [[0.08, 0, 0.5, 0.26, 'leaf', 1.7], [0.7, 0.69, 1, 0.81, 'water', 1], [0, 0.74, 0.1, 1, 'leaf', 0.8]], clouds: 0.4, dapple: [[0, 0.7, 0.6, 1, 0.26]] },
  river_dark: { warp: [[0.12, 0, 0.56, 0.22, 'leaf', 2], [0.6, 0.47, 1, 0.56, 'water', 1]], clouds: 0.5 },
  will_face: { clouds: 0.36 },
  will_down: { clouds: 0.4 },
  will_eyes: { warp: [[0.14, 0.2, 0.44, 0.48, 'smoke', 2.6], [0.76, 0.18, 1, 0.48, 'smoke', 2.6]] },
  full_pair: { warp: [[0.38, 0, 0.56, 0.13, 'leaf', 1.6]], clouds: 0.3 },
  will_dead: { warp: [[0.14, 0, 0.58, 0.18, 'leaf', 1.4], [0.6, 0.46, 1, 0.54, 'water', 0.8]], clouds: 0.3 },
  john_street: { warp: [[0.42, 0, 0.76, 0.32, 'leaf', 1.3], [0.79, 0.07, 0.845, 0.31, 'cloth', 1.3], [0.33, 0.7, 1, 1, 'water', 0.8]] },
  john_rain2: { drops: [[0.505, 0.46, 0.56, 3600]] },
  world_rise: { windy: 1, warp: [[0, 0, 0.7, 0.14, 'smoke', 3], [0.7, 0.04, 1, 0.3, 'smoke', 3], [0, 0.54, 0.3, 0.96, 'smoke', 3], [0.6, 0.52, 1, 0.9, 'smoke', 3], [0.08, 0.6, 0.5, 0.94, 'cloth', 2.4], [0.3, 0.16, 0.44, 0.42, 'hair', 1.8]] },
  world_sky: { windy: 1, warp: [[0.08, 0.14, 0.5, 0.5, 'smoke', 2], [0.52, 0.04, 0.98, 0.42, 'smoke', 2], [0.34, 0.78, 0.86, 0.96, 'water', 0.9]], traffic: [[0.33, 0.752, 0.86, 0.75, 6, 26000]] },
};

// ---- the painting itself, moving. The part that moves is laid over itself a sliver at a time, each sliver bent by a wave that dies away to nothing at the
// edges: in rows pushed sideways (most kinds), or in columns pushed up and down (tape)
const WARP = { // u, v: where in the patch (0 to 1); t: ms; g: the wind here; n: which patch. How far it goes, -1 to 1
  water: (u, v, t, g, n) => (0.35 + 0.65 * v) * (0.62 * Math.sin(v * 46 + u * 5 - t / 330 + n) + 0.38 * Math.sin(v * 83 - u * 9 + t / 230)),
  leaf: (u, v, t, g, n) => (0.3 + 0.9 * g) * (0.7 * Math.sin(t / 1050 + v * 2.6 + u * 3.4 + n * 2) + 0.42 * g * Math.sin(t / 290 + v * 6 + u * 7 + n)) - 0.35 * g,
  cloth: (u, v, t, g, n) => (0.3 + 0.85 * g) * (0.75 * Math.sin(t / 820 - v * 3.6 + n * 2) + 0.35 * Math.sin(t / 370 - v * 6 + u * 3 + n)) - 0.4 * g,
  hair: (u, v, t, g, n) => (0.36 + 0.75 * g) * (0.8 * Math.sin(t / 1250 - v * 3.2 + n * 2) + 0.3 * Math.sin(t / 560 - v * 6 + n)) - 0.3 * g,
  smoke: (u, v, t, g, n) => 0.7 * Math.sin(v * 7 + t / 720 + n * 2 + u * 2) + 0.4 * Math.sin(v * 13 + t / 410 + u * 4 + n),
  flame: (u, v, t, g, n) => (1 - v) * (0.8 * (wob(t / 95 + n * 13) - 0.5) * 2 + 0.5 * Math.sin(v * 5 + t / 85)),
  swing: (u, v, t, g, n) => Math.sin(t / 1150 + n * 1.7) + 0.2 * Math.sin(t / 470 + n),
  tape: (u, v, t, g, n) => (0.3 + g) * (0.7 * Math.sin(u * 22 - t / 260 + n) + 0.4 * Math.sin(u * 37 - t / 170)),
};
const edge0 = (k, a) => ease01(Math.min(1, k / a)) * ease01(Math.min(1, (1 - k) / a)); // 0 at both ends, 1 in between; a: how soon
function warpAll(x, W, H, t, im, list, windy) {
  const m = airMap, q = airLevel(), g = wind(t) * windy; if (!m || !im) return;
  x.save(); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = q === 2 ? 'high' : 'low';
  list.forEach(([x0, y0, x1, y1, kind, amp], n) => {
    const [ax, ay] = airAt(x0, y0), [bx, by] = airAt(x1, y1), w = bx - ax, h = by - ay, f = WARP[kind]; if (w < 1 || h < 1 || bx < 0 || ax > W || by < 0 || ay > H) return;
    if (kind === 'tape') { // columns: the top and the bottom of each stay where they are, what's between is pushed up or down
      const step = Math.max(q === 2 ? 2.4 : 5, w / 90), N = Math.ceil(w / step);
      for (let i = 0; i < N; i++) {
        const u0 = i / N, u = (i + 0.5) / N, px = ax + u0 * w, pw = w / N; if (px + pw < 0 || px > W) continue;
        const d = amp * f(u, 0.5, t, g, n) * edge0(u, 0.1), sx = (x0 + (x1 - x0) * u0) * m.iw, sw = ((x1 - x0) * m.iw) / N, K = 4;
        for (let j = 0; j < K; j++) { const v0 = j / K, v1 = (j + 1) / K, d0 = d * Math.sin(v0 * Math.PI), d1 = d * Math.sin(v1 * Math.PI), sy = (y0 + (y1 - y0) * v0) * m.ih, sh = ((y1 - y0) * m.ih) / K; x.drawImage(im, sx, sy, sw, sh, px, ay + v0 * h + d0, pw + 0.02, h / K + d1 - d0); }
      }
      return;
    }
    const step = kind === 'water' ? (q === 2 ? 1.1 : 2.2) : kind === 'flame' ? 0.8 : q === 2 ? 1.9 : 3.6, N = Math.min(110, Math.ceil(h / step)), K = kind === 'water' ? clamp(Math.round(w / 46), 2, 9) : kind === 'flame' ? 2 : clamp(Math.round(w / 34), 2, 6);
    const pin = kind === 'water' ? (v) => (y1 > 0.97 ? ease01(Math.min(1, v / 0.12)) : edge0(v, 0.12)) : kind === 'cloth' || kind === 'hair' || kind === 'swing' ? (v) => Math.sin(Math.PI * Math.pow(v, 1.45)) : kind === 'flame' ? (v) => ease01(Math.min(1, v / 0.3)) : (v) => Math.sin(Math.PI * v);
    for (let i = 0; i < N; i++) {
      const v0 = i / N, v = (i + 0.5) / N, py = ay + v0 * h, ph = h / N; if (py + ph < 0 || py > H) continue;
      const pv = pin(v) * amp, sy = (y0 + (y1 - y0) * v0) * m.ih, sh = ((y1 - y0) * m.ih) / N; let d0 = x0 <= 0.004 ? pv * f(0, v, t, g, n) : 0; const dl = d0;
      for (let j = 0; j < K; j++) { // from one side to the other, in a few pieces, each stretched a little to meet the next
        const u1 = (j + 1) / K, d1 = j === K - 1 ? (x1 >= 0.996 ? pv * f(1, v, t, g, n) : 0) : pv * f(u1, v, t, g, n) * (K > 2 ? Math.min(1, 0.55 + 1.2 * Math.min(u1, 1 - u1)) : 1), u0 = j / K, lx = ax + u0 * w + d0, rx = ax + u1 * w + d1;
        x.drawImage(im, (x0 + (x1 - x0) * u0) * m.iw, sy, ((x1 - x0) * m.iw) / K, sh, lx, py, Math.max(0.1, rx - lx), ph + 0.02); d0 = d1;
      }
      if (dl > 0) x.drawImage(im, 0, sy, 2, sh, ax, py, dl + 0.1, ph); // the picture's own side: never a gap
    }
  });
  x.restore();
}

// ---- the camera, over a story picture: it closes in, very slowly, for as long as it takes to look at it, and then it's still. A shock makes it start. Not on the maps, the
// shops' cards and the strips (STILL, ambience.js)
const cam = { key: null, t0: 0, start: -1e9 }; // t0: counted from when the picture first came up, not from setArt: talking in front of the same one doesn't start it over
const JUMPY = new Set(['shock', 'gasp', 'yell', 'shout', 'fury']);
function camSpeaks(who, mood) { if (who && JUMPY.has(mood)) cam.start = clock(); } // a line starts (talk(), ui.js)
function camPush(key, t) { // how much closer than the whole picture
  if (cam.key !== key) { cam.key = key; cam.t0 = t; }
  if (STILL.has(key) || CALM.matches || !airLevel()) return 0;
  const k = clamp((t - cam.t0) / 26000, 0, 1), s = t - cam.start;
  return 0.045 * (1 - (1 - k) * (1 - k)) + (s < 1600 ? 0.03 * ease01(s / 90) * Math.exp(-s / 330) : 0);
}

// ---- the rest of it, under the people and the weather
function lifeBack(x, W, H, t, key, im, k) {
  const e = LIFE[key]; if (!e) return;
  if (e.warp && !CALM.matches) warpAll(x, W, H, t, im, e.warp, e.windy ?? 1);
  soft(x);
  if (e.clouds || e.dapple) drawShade(x, W, H, t, e.clouds, k === 1 ? e.dapple : null);
  if (e.birds) drawBirds(x, t, e.birds);
  x.globalCompositeOperation = 'lighter';
  if (e.rush) drawRush(x, t, e.rush);
  if (e.traffic) drawTraffic(x, t, e.traffic);
  airList(e.scan).forEach(([x0, y0, x1, y1, col, ms]) => { const [ax, ay] = airAt(x0, y0), [bx, by] = airAt(x1, y1), p = (t % ms) / ms, px = ax + (bx - ax) * p, tail = (bx - ax) * 0.4; x.save(); x.beginPath(); x.rect(ax, ay, bx - ax, by - ay); x.clip(); const g = x.createLinearGradient(px - tail, 0, px, 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},0.42)`); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(px - tail, ay, tail, by - ay); x.fillStyle = `rgba(${col},0.8)`; x.fillRect(px, ay, 0.7, by - ay); x.restore(); });
  x.globalCompositeOperation = 'source-over';
  airList(e.rings).forEach(([x0, y0, x1, y1, n], j) => { for (let i = 0; i < n; i++) { const T = 2300 + 1900 * hsh(i + j), u = t / T + hsh(i * 5 + j), c = Math.floor(u), p = Math.min(1, (u - c) * 1.6), [px, py] = airAt(x0 + (x1 - x0) * hsh(c * 3 + i), y0 + (y1 - y0) * hsh(c * 5 + i + j)); ripple(x, px, py, 9, p, 0.4); } });
  airList(e.drops).forEach(([fx, y0, y1, ms]) => { const [px, ay] = airAt(fx, y0), [, by] = airAt(fx, y1), p = (t % ms) / ms, f = clamp((p - 0.5) / 0.22, 0, 1), hang = p < 0.5 ? p * 2 : 1; x.globalAlpha = 0.85; x.fillStyle = 'rgba(214,230,255,0.9)'; if (f < 1) { const py = ay + (by - ay) * f * f; x.beginPath(); x.ellipse(px, py, 0.7 * hang, (0.8 + 1.6 * f) * hang, 0, 0, 7); x.fill(); } else if (by - ay > 30) ripple(x, px, by, 8, (p - 0.72) / 0.28, 0.55); });
  if (e.spray) e.spray.forEach(([fx, fy, h, n]) => { const [px, py] = airAt(fx, fy); for (let i = 0; i < n * k; i++) { const p = (t / 1150 + hsh(i)) % 1, d = (hsh(i + 5) - 0.5) * 2; dab(x, 'dot', '235,246,255', px + d * h * 0.85 * p + wind(t) * 4 * p, py - h * 4 * p * (1 - p) * (0.65 + 0.35 * hsh(i + 9)), 0.9, 0.8 * (1 - p * 0.6)); } });
  x.globalAlpha = 1;
}
const ripple = (x, px, py, r, p, a) => { if (p <= 0 || p >= 1) return; x.globalAlpha = a * (1 - p); x.strokeStyle = '#d3e2ff'; x.lineWidth = 0.6; [p, p - 0.28].forEach((q) => { if (q > 0) { x.beginPath(); x.ellipse(px, py, r * q, r * q * 0.32, 0, 0, 7); x.stroke(); } }); };
function drawRush(x, t, list) { // rain, lamps and shopfronts streaking past a bus window
  list.forEach(([x0, y0, x1, y1], r) => {
    const [ax, ay] = airAt(x0, y0), [bx, by] = airAt(x1, y1), w = bx - ax, h = by - ay; x.save(); x.beginPath(); x.rect(ax, ay, w, h); x.clip();
    for (let i = 0; i < 7; i++) { const T = 900 + 1500 * hsh(i + r), u = t / T + hsh(i * 3 + r), c = Math.floor(u), p = u - c, py = ay + h * hsh(c * 7 + i), px = bx + w * 0.4 - p * w * 1.8, a = 0.5 * hsh(c + i * 5); x.save(); x.translate(px, py); x.scale(2.6, 0.5); dab(x, 'puff', i % 3 ? '255,206,140' : '170,200,255', 0, 0, 7 + 8 * hsh(c + i), a); x.restore(); }
    x.restore();
  });
}
