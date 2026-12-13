// ============================================================
//  SUPER RANDOM — enemies, districts, ranks
// ============================================================
const RANKS = ['Street Vigilante', 'Masked Rookie', 'Neighborhood Hero', 'City Defender', 'Super Hero', 'Champion of the People', 'Living Legend', 'Guardian of the Nation', 'World Protector', 'Savior of Humanity'];
const rankOf = lv => RANKS[Math.min(9, Math.floor((Math.max(1, lv) - 1) / 10))];

const R = a => a[Math.floor(Math.random() * a.length)];
const SKINS = ['#ffe0c8', '#f6c9a0', '#e0a878', '#c08050', '#8f5a36', '#5e3a22'];
const HAIRC = ['#4a3c44', '#6e4538', '#8c5748', '#b97a4e', '#ecc47e', '#cfa577', '#a84a36', '#e0792f', '#eadfc6', '#b8b2ae', '#f4efe6'];
function person(o) {
  const fig = o.fig || R(['masc', 'masc', 'fem']);
  return Object.assign({
    kind: 'human', fig, body: R(['average', 'skinny', 'buff', 'round']), hair: R(fig === 'fem' ? ['loose', 'ponytail', 'bob', 'bun', 'braid', 'halfup', 'swept', 'fringe', 'short'] : ['short', 'spiky', 'bald', 'shaven', 'sidepart', 'wavy', 'tied', 'manbun', 'mohawk', 'afro']),
    hairC: R(HAIRC), eye: R(['#5a3a1a', '#2f7de1', '#2fa24a', '#7d8a93']), skin: R(SKINS), top: R(['tee', 'long', 'hoodie', 'jacket', 'tank']),
    shirt: R(['#3a3a44', '#7a1f3a', '#4f6b3a', '#6b4a2a', '#2a4d8f', '#d6262e']), bottom: 'jeans', pants: R(['#2a4d8f', '#33333d', '#4f4a44']), shoes: R(['#2a2a30', '#f2f2f2', '#6b4a2a']), expr: 'angry',
  }, o);
}
// kind = weakness profile; build = sprite builder; base stats; moves; look()
const FOES = {
  punk: { n: 'Street Punk', kind: 'human', b: [50, 55, 45, 60, 40], mv: ['punch', 'kick', 'taunt'], look: () => person({ hair: 'mohawk', hairC: R(['#37c35b', '#ff6fb5', '#3d7bff']), top: 'jacket', held: 'chain', shirt: '#25252e', pants: '#33333d', body: R(['skinny', 'average']) }) },
  snatcher: { n: 'Purse Snatcher', kind: 'human', b: [45, 50, 40, 75, 40], mv: ['snatch', 'punch', 'sneer'], look: () => person({ hat: 'beanie', hatC: '#25252e', top: 'long', shirt: '#25252e', mask: 'ski', body: 'skinny' }) },
  goon: { n: 'Graffiti Goon', kind: 'human', b: [55, 50, 50, 50, 45], mv: ['spray', 'punch', 'bottle'], look: () => person({ hat: 'cap', hatC: R(['#d6262e', '#2f7de1', '#f5c400']), top: 'hoodie', held: 'spray', heldC: R(['#37c35b', '#ff6fb5', '#3d7bff', '#f5c400']) }) },
  thug: { n: 'Alley Thug', kind: 'human', b: [65, 60, 55, 40, 35], mv: ['bat', 'punch', 'taunt'], look: () => person({ body: R(['buff', 'round']), top: 'tank', shirt: '#f2f2f2', held: 'bat', stache: Math.random() < 0.5 ? 1 : 0, hair: R(['bald', 'short']) }) },
  dock: { n: 'Dock Thug', kind: 'human', b: [70, 65, 60, 45, 40], mv: ['hook', 'punch', 'grog'], look: () => person({ hat: 'beanie', hatC: '#7a1f3a', body: 'buff', top: 'long', shirt: '#2a4d8f', beard: 1, held: 'pipe' }) },
  biker: { n: 'Biker', kind: 'human', b: [65, 70, 55, 65, 40], mv: ['chain', 'kick', 'taunt'], look: () => person({ top: 'jacket', shirt: '#25252e', pants: '#25252e', hair: R(['tied', 'bald', 'shaven']), beard: Math.random() < 0.6 ? 1 : 0, mask: 'shades', held: 'chain' }) },
  smuggler: { n: 'Smuggler', kind: 'human', b: [55, 60, 50, 70, 55], mv: ['knife', 'net', 'sneer'], look: () => person({ hat: 'fedora', hatC: '#4f4a44', top: 'jacket', shirt: '#6b4a2a', held: 'knife', scar: 1 }) },
  slime: { n: 'Sewer Slime', kind: 'blob', build: 'blob', b: [80, 50, 55, 30, 60], mv: ['slime', 'ooze', 'absorb'], look: () => ({ kind: 'blob', c1: R(['#7dd83a', '#a0e040', '#5ac8a0']) }) },
  sentry: { n: 'Robo-Sentry', kind: 'robot', build: 'robot', b: [70, 70, 80, 40, 60], mv: ['laser', 'grind', 'scan'], look: () => ({ kind: 'robot', c1: R(['#b8bcc8', '#8a96a8', '#c8a878']), c2: R(['#f5c400', '#ff8a1e']), eye: '#ff3a3a' }) },
  drone: { n: 'Security Drone', kind: 'drone', build: 'drone', b: [45, 60, 50, 90, 70], mv: ['zap', 'laser', 'scan'], look: () => ({ kind: 'drone', c1: R(['#3a3e4a', '#4a4e5a']), c2: R(['#f5c400', '#d6262e']), eye: R(['#ff3a3a', '#3affb0']) }) },
  ninja: { n: 'Hench-Ninja', kind: 'human', b: [55, 70, 50, 90, 55], mv: ['shuriken', 'kick', 'smoke'], look: () => person({ hat: 'ninja', hatC: '#1d1d26', top: 'long', shirt: '#1d1d26', pants: '#1d1d26', shoes: '#1d1d26', body: R(['skinny', 'average']), held: 'kunai' }) },
  mutant: { n: 'Mutant Brawler', kind: 'tough', b: [95, 85, 70, 40, 40], mv: ['slam', 'roar', 'punch'], look: () => person({ body: 'buff', skin: R(['#8fd16a', '#a080d0', '#80b0a0']), top: 'tank', shirt: '#6b6b6b', hair: 'bald', pants: '#4f4a44' }) },
  ghost: { n: 'Restless Ghost', kind: 'ghost', build: 'ghost', b: [60, 50, 60, 70, 85], mv: ['spook', 'possess', 'wail'], look: () => ({ kind: 'ghost', c1: R(['#d8e4ff', '#e8d8ff', '#d0fff0']), eye: R(['#7fe3ff', '#ff6fd8']) }) },
  dandy: { n: 'Mind-Slave Socialite', kind: 'human', b: [70, 60, 65, 60, 80], mv: ['mirror', 'fan', 'sneer'], look: () => person({ hat: 'top', hatC: '#25252e', top: 'jacket', shirt: '#25252e', under: '#f2f2f2', expr: 'neutral', eye: '#ff6fd8', held: 'cane' }) },
  eliteninja: { n: 'Shadow Ninja', kind: 'human', b: [70, 90, 60, 105, 70], mv: ['shuriken', 'fan', 'smoke', 'kick'], look: () => person({ hat: 'ninja', hatC: '#5a1a2a', top: 'long', shirt: '#2a1a24', pants: '#2a1a24', shoes: '#1d1d26', body: 'average', held: 'katana' }) },
  cyber: { n: 'Cyber Soldier', kind: 'robot', build: 'robot', b: [90, 95, 95, 60, 80], mv: ['missile', 'laser', 'grind', 'repair'], look: () => ({ kind: 'robot', c1: R(['#25252e', '#3a3e4a']), c2: '#3affb0', eye: '#3affb0' }) },
  wraith: { n: 'Void Wraith', kind: 'ghost', build: 'ghost', b: [80, 70, 70, 85, 105], mv: ['void', 'wail', 'possess'], look: () => ({ kind: 'ghost', c1: R(['#8a7ab8', '#6a5a98']), eye: '#ff3a3a' }) },
  megablob: { n: 'Mega Blob', kind: 'blob', build: 'blob', b: [120, 75, 80, 30, 80], mv: ['slime', 'absorb', 'crush'], look: () => ({ kind: 'blob', c1: R(['#d040c0', '#ff8a1e', '#3a86ff']) }) },
  lieutenant: { n: 'Doom Lieutenant', kind: 'human', b: [85, 95, 85, 80, 85], mv: ['crush', 'kick', 'monologue', 'laser'], look: () => person({ outfit: 'costume', cos: { suit: 'armor', c1: '#3a3e4a', c2: '#d6262e', pat: 'none', cape: 'short', capeC: '#7a1f3a', briefs: false, belt: 'champion', emblem: 'skull', gloves: 'long', boots: 'tall', mask: 'helmet', maskC: '#25252e', extra: 'spikes' } }) },
};
// Bosses: fixed teams that guard each district's exit.
const BOSSES = [
  { id: 'b1', n: '"Knuckles" Malone', lv: 12, foe: 'thug', look: () => person({ fig: 'masc', body: 'buff', hair: 'bald', skin: '#e0a878', top: 'tank', shirt: '#d6262e', pants: '#25252e', stache: 1, scar: 1, expr: 'angry' }), b: [95, 80, 70, 55, 45], mv: ['bat', 'punch', 'taunt', 'sneer'], team: ['punk', 'punk'],
    hi: 'So you\'re the new "hero" everyone keeps tweeting about. Cute. Let\'s see how you take a punch.', lo: 'Okay, okay! I give! The Harbor road is all yours. Ugh, my knuckles.' },
  { id: 'b2', n: 'Captain Barnacle', lv: 30, foe: 'dock', look: () => person({ fig: 'masc', body: 'round', hair: 'tied', hairC: '#b8b2ae', beard: 1, hat: 'fedora', hatC: '#1d1d26', top: 'jacket', shirt: '#2a4d8f', under: '#f2f2f2', held: 'hook', expr: 'angry' }), b: [110, 90, 80, 55, 60], mv: ['hook', 'net', 'grog', 'chain'], team: ['dock', 'smuggler'],
    hi: 'Yarr. Nobody leaves this harbor without paying the Barnacle tax. Pay up in bruises!', lo: 'Blast ye! Fine, go poke around the factories. Doctor Sprocket will rust ye good.' },
  { id: 'b3', n: 'Doctor Sprocket', lv: 55, foe: 'sentry', look: () => person({ fig: 'fem', body: 'skinny', hair: 'afro', hairC: '#f2f2f2', top: 'long', shirt: '#f2f2f2', pants: '#3a3a44', mask: 'shades', held: 'wrench', expr: 'happy' }), b: [100, 70, 90, 75, 110], mv: ['zap', 'laser', 'repair', 'missile'], team: ['sentry', 'drone'],
    hi: 'A hero! For my experiments! Hold still, this will only hurt scientifically.', lo: 'Fascinating... You beat my bots with THAT? Go then. Uptown is haunted, by the way. Literally.' },
  { id: 'b4', n: 'Madame Mirage', lv: 78, foe: 'dandy', look: () => person({ fig: 'fem', body: 'average', hair: 'loose', hairC: '#8f5aa8', skin: '#ffe0c8', outfit: 'costume', cos: { suit: 'spandex', c1: '#5b2a8f', c2: '#f5c400', pat: 'chevron', cape: 'long', capeC: '#1d1d26', briefs: false, belt: 'champion', emblem: 'eye', gloves: 'long', boots: 'tall', mask: 'domino', maskC: '#f5c400', extra: 'none' }, expr: 'happy' }), b: [115, 80, 90, 95, 125], mv: ['mirror', 'void', 'fan', 'monologue'], team: ['ghost', 'dandy'],
    hi: 'Darling. Everyone in Uptown already works for me. Soon you will too.', lo: 'Impossible! My mind tricks... Very well. Overlord Null awaits in the Tower. He is much less pleasant than me.' },
  { id: 'b5', n: 'Overlord Null', lv: 100, foe: 'lieutenant', look: () => person({ fig: 'masc', body: 'buff', hair: 'bald', skin: '#c9b8ff', eye: '#ff3a3a', outfit: 'costume', cos: { suit: 'armor', c1: '#25252e', c2: '#ff3a3a', pat: 'bolt', cape: 'tattered', capeC: '#1d1d26', briefs: false, belt: 'champion', emblem: 'skull', gloves: 'long', boots: 'tall', mask: 'none', maskC: '#25252e', extra: 'spikes' }, expr: 'angry' }), b: [150, 120, 110, 95, 130], mv: ['void', 'crush', 'monologue', 'laser'], team: ['cyber', 'wraith'],
    hi: 'Humanity is a rounding error. I am the correction. You are... a person in a costume. Begin.', lo: 'No... NO! The math was perfect! How does a person in a costume...' },
];
const DISTRICTS = [
  { n: 'Old Town', min: 2, max: 12, foes: ['punk', 'snatcher', 'goon', 'thug'], multi: [0.75, 0.22, 0.03], bg: 'oldtown', music: 'town' },
  { n: 'The Harbor', min: 11, max: 30, foes: ['dock', 'biker', 'smuggler', 'slime', 'thug'], multi: [0.6, 0.3, 0.1], bg: 'harbor', music: 'town' },
  { n: 'Factory Row', min: 28, max: 55, foes: ['sentry', 'drone', 'ninja', 'mutant', 'slime'], multi: [0.55, 0.32, 0.13], bg: 'factory', music: 'town' },
  { n: 'Uptown', min: 52, max: 78, foes: ['ghost', 'dandy', 'eliteninja', 'drone', 'mutant'], multi: [0.5, 0.35, 0.15], bg: 'uptown', music: 'town' },
  { n: 'The Tower', min: 75, max: 100, foes: ['cyber', 'wraith', 'megablob', 'lieutenant', 'eliteninja'], multi: [0.45, 0.35, 0.2], bg: 'tower', music: 'town' },
];
const statFrom = (b, lv, hp) => hp ? Math.floor(2 * b * lv / 100) + lv + 10 : Math.floor(2 * b * lv / 100) + 5;
function makeFoe(key, lv, o = {}) {
  const F = FOES[key], b = o.b || F.b, L = o.look ? o.look() : F.look();
  const st = { hp: statFrom(b[0], lv, 1), atk: statFrom(b[1], lv), def: statFrom(b[2], lv), spd: statFrom(b[3], lv), pow: statFrom(b[4], lv) };
  if (o.hpMul) st.hp = Math.round(st.hp * o.hpMul);
  const dm = o.dm || 1;
  return {
    foe: true, key, n: o.n || F.n, lv, kind: F.kind, L, st, hp: st.hp, mv: (o.mv || F.mv).slice(), stage: { atk: 0, def: 0, spd: 0, pow: 0, acc: 0, eva: 0 },
    status: null, vol: {}, boss: !!o.boss, dm, xp: Math.round((14 + lv * 4.6) * (o.boss ? 2.5 : 1)), cash: Math.round((6 + lv * 3) * (o.boss ? 4 : 1)),
  };
}
