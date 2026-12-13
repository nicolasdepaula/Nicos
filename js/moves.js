// ============================================================
//  SUPER RANDOM — moves, statuses, weaknesses
// ============================================================
// A move: { id, n, cat: atk|buff|debuff, tag (effect type), pw, acc, pp, tgt: foe|all|self, fx:[...], d }
// fx entries:
//   { k:'stat', who:'self'|'foe', s:'atk'|'def'|'spd'|'pow'|'acc'|'eva', n, ch }
//   { k:'status', s, ch }      { k:'flinch', ch }    { k:'heal', p }   { k:'drain', p }
//   { k:'recoil', p }          { k:'multi', min, max } { k:'crit' }    { k:'prio' }   { k:'cure' }

// The old starting pools, kept only so that older saves holding these moves still load.
const STARTER = {
  atk: [
    { id: 'haymaker', n: 'Haymaker', cat: 'atk', tag: 'break', pw: 50, acc: 90, pp: 25, tgt: 'foe', anim: 'punch', d: 'A big, wild punch. Hits hard, misses sometimes.' },
    { id: 'flykick', n: 'Flying Kick', cat: 'atk', tag: 'push', pw: 40, acc: 100, pp: 25, tgt: 'foe', anim: 'punch', fx: [{ k: 'crit' }], d: 'Never misses. Good chance of a critical hit.' },
    { id: 'lid', n: 'Trash Can Lid', cat: 'atk', tag: 'break', pw: 35, acc: 100, pp: 20, tgt: 'foe', anim: 'punch', fx: [{ k: 'flinch', ch: 30 }], d: 'BONK. 30% chance the target loses its turn.' },
    { id: 'brick', n: 'Thrown Brick', cat: 'atk', tag: 'break', pw: 65, acc: 80, pp: 15, tgt: 'foe', anim: 'throw', d: 'Heavy and unreliable, like most bricks.' },
  ],
  buff: [
    { id: 'breath', n: 'Deep Breath', cat: 'buff', tag: 'heal', pw: 0, acc: 100, pp: 10, tgt: 'self', anim: 'buff', fx: [{ k: 'heal', p: 0.45 }], d: 'Heal 45% of your max HP.' },
    { id: 'pumpup', n: 'Pump Up', cat: 'buff', tag: 'grow', pw: 0, acc: 100, pp: 15, tgt: 'self', anim: 'buff', fx: [{ k: 'stat', who: 'self', s: 'atk', n: 2 }], d: 'Sharply raises your Attack.' },
    { id: 'energy', n: 'Energy Drink', cat: 'buff', tag: 'fast', pw: 0, acc: 100, pp: 10, tgt: 'self', anim: 'buff', fx: [{ k: 'stat', who: 'self', s: 'spd', n: 2 }, { k: 'heal', p: 0.15 }], d: 'Sharply raises Speed and heals a little. Tastes like batteries.' },
    { id: 'pose', n: 'Heroic Pose', cat: 'buff', tag: 'light', pw: 0, acc: 100, pp: 15, tgt: 'self', anim: 'buff', fx: [{ k: 'stat', who: 'self', s: 'atk', n: 1 }, { k: 'stat', who: 'self', s: 'def', n: 1 }], d: 'Raises Attack and Defense. Wind machine not included.' },
  ],
  debuff: [
    { id: 'sand', n: 'Pocket Sand', cat: 'debuff', tag: 'distract', pw: 0, acc: 100, pp: 20, tgt: 'foe', anim: 'throw', fx: [{ k: 'stat', who: 'foe', s: 'acc', n: -1 }], d: 'Lowers the target\'s accuracy. Sha-sha-sha!' },
    { id: 'trash', n: 'Trash Talk', cat: 'debuff', tag: 'sad', pw: 0, acc: 100, pp: 20, tgt: 'all', anim: 'talk', fx: [{ k: 'stat', who: 'foe', s: 'atk', n: -1 }], d: 'Lowers the Attack of every enemy. Your mom jokes are devastating.' },
    { id: 'banana', n: 'Banana Peel', cat: 'debuff', tag: 'sticky', pw: 0, acc: 95, pp: 20, tgt: 'foe', anim: 'throw', fx: [{ k: 'stat', who: 'foe', s: 'spd', n: -2 }, { k: 'flinch', ch: 20 }], d: 'Sharply lowers Speed. Might make them slip and lose a turn.' },
    { id: 'wedgie', n: 'Wedgie', cat: 'debuff', tag: 'gross', pw: 0, acc: 90, pp: 15, tgt: 'foe', anim: 'punch', fx: [{ k: 'stat', who: 'foe', s: 'def', n: -2 }], d: 'Sharply lowers Defense. Also dignity.' },
  ],
};

// Fighting styles picked at the start: each gives one attack, one self-boost and one dirty trick.
// Every move has an upgrade (up): attacks at level 4, self-boosts at level 6, tricks at level 8.
const STYLES = [
  { id: 'martial', n: 'Martial Artist', d: 'Fast hands, clean technique.', moves: {
    atk: { id: 'jabcross', n: 'Jab + Cross', cat: 'atk', tag: 'push', pw: 24, acc: 100, pp: 25, tgt: 'foe', anim: 'punch', fx: [{ k: 'multi', min: 2, max: 2 }], d: 'A quick one-two. Always hits twice.',
      up: { id: 'jabcross2', n: 'Jab, Cross, Hook', pw: 24, fx: [{ k: 'multi', min: 3, max: 3 }], d: 'The full combination. Always hits three times.' } },
    buff: { id: 'focus', n: 'Focus Breathing', cat: 'buff', tag: 'see', pw: 0, acc: 100, pp: 15, tgt: 'self', anim: 'buff', fx: [{ k: 'stat', who: 'self', s: 'atk', n: 1 }, { k: 'stat', who: 'self', s: 'spd', n: 1 }], d: 'Breathe in, settle down. Raises Attack and Speed.',
      up: { id: 'focus2', n: 'Still Water', fx: [{ k: 'stat', who: 'self', s: 'atk', n: 1 }, { k: 'stat', who: 'self', s: 'spd', n: 1 }, { k: 'heal', p: 0.2 }], d: 'Raises Attack and Speed, and heals a little.' } },
    debuff: { id: 'sweep', n: 'Leg Sweep', cat: 'debuff', tag: 'push', pw: 0, acc: 95, pp: 20, tgt: 'foe', anim: 'punch', fx: [{ k: 'stat', who: 'foe', s: 'spd', n: -2 }], d: 'Knock their feet out. Sharply lowers Speed.',
      up: { id: 'sweep2', n: 'Takedown', fx: [{ k: 'stat', who: 'foe', s: 'spd', n: -2 }, { k: 'flinch', ch: 35 }], d: 'Sharply lowers Speed. They may stay down a turn.' } },
  } },
  { id: 'weapon', n: 'Weapon Fighter', d: 'A trusty blade and a strong stance.', moves: {
    atk: { id: 'slash', n: 'Slash', cat: 'atk', tag: 'break', pw: 55, acc: 95, pp: 20, tgt: 'foe', anim: 'punch', fx: [{ k: 'crit' }], d: 'A clean cut. Good chance of a critical hit.',
      up: { id: 'slash2', n: 'Cross Slash', pw: 72, fx: [{ k: 'crit' }, { k: 'stat', who: 'foe', s: 'def', n: -1, ch: 30 }], d: 'Two cuts in an X. May also lower Defense.' } },
    buff: { id: 'stance', n: 'Battle Stance', cat: 'buff', tag: 'grow', pw: 0, acc: 100, pp: 15, tgt: 'self', anim: 'buff', fx: [{ k: 'stat', who: 'self', s: 'atk', n: 1 }, { k: 'stat', who: 'self', s: 'def', n: 1 }], d: 'Plant your feet. Raises Attack and Defense.',
      up: { id: 'stance2', n: 'Fortress Stance', fx: [{ k: 'stat', who: 'self', s: 'atk', n: 1 }, { k: 'stat', who: 'self', s: 'def', n: 2 }], d: 'Raises Attack and sharply raises Defense.' } },
    debuff: { id: 'disarm', n: 'Disarm', cat: 'debuff', tag: 'break', pw: 0, acc: 90, pp: 15, tgt: 'foe', anim: 'punch', fx: [{ k: 'stat', who: 'foe', s: 'atk', n: -2 }], d: 'Knock their weapon away. Sharply lowers Attack.',
      up: { id: 'disarm2', n: 'Disarm and Shove', fx: [{ k: 'stat', who: 'foe', s: 'atk', n: -2 }, { k: 'stat', who: 'foe', s: 'def', n: -1 }], d: 'Sharply lowers Attack and lowers Defense.' } },
  } },
  { id: 'sharp', n: 'Sharpshooter', d: 'Patience, distance and a perfect aim.', moves: {
    atk: { id: 'shot', n: 'Precise Shot', cat: 'atk', tag: 'see', pw: 45, acc: 100, pp: 20, tgt: 'foe', anim: 'throw', fx: [{ k: 'sure' }, { k: 'crit' }], d: 'Never misses, and often finds a weak spot.',
      up: { id: 'shot2', n: 'Dead-Eye Shot', pw: 62, fx: [{ k: 'sure' }, { k: 'crit' }, { k: 'crit' }], d: 'Never misses, and very often finds a weak spot.' } },
    buff: { id: 'aim', n: 'Steady Aim', cat: 'buff', tag: 'see', pw: 0, acc: 100, pp: 15, tgt: 'self', anim: 'buff', fx: [{ k: 'stat', who: 'self', s: 'acc', n: 1 }, { k: 'stat', who: 'self', s: 'pow', n: 1 }], d: 'Line it up. Raises Accuracy and Power.',
      up: { id: 'aim2', n: 'Eagle Eye', fx: [{ k: 'stat', who: 'self', s: 'acc', n: 1 }, { k: 'stat', who: 'self', s: 'pow', n: 1 }, { k: 'stat', who: 'self', s: 'atk', n: 1 }], d: 'Raises Accuracy, Power and Attack.' } },
    debuff: { id: 'pin', n: 'Suppressing Fire', cat: 'debuff', tag: 'scare', pw: 0, acc: 100, pp: 15, tgt: 'all', anim: 'throw', fx: [{ k: 'stat', who: 'foe', s: 'spd', n: -1 }], d: 'Keep their heads down. Lowers every enemy\'s Speed.',
      up: { id: 'pin2', n: 'Pinning Fire', fx: [{ k: 'stat', who: 'foe', s: 'spd', n: -1 }, { k: 'stat', who: 'foe', s: 'atk', n: -1 }], d: 'Lowers every enemy\'s Speed and Attack.' } },
  } },
  { id: 'dirty', n: 'Dirty Fighter', d: 'Rules are for people who lose.', moves: {
    atk: { id: 'sucker', n: 'Sucker Punch', cat: 'atk', tag: 'sneak', pw: 40, acc: 100, pp: 25, tgt: 'foe', anim: 'punch', fx: [{ k: 'prio' }], d: 'Hit them before they are ready. Always goes first.',
      up: { id: 'sucker2', n: 'Cheap Shot', pw: 58, fx: [{ k: 'prio' }, { k: 'flinch', ch: 25 }], d: 'Always goes first, and may leave them reeling.' } },
    buff: { id: 'possum', n: 'Play Possum', cat: 'buff', tag: 'sneak', pw: 0, acc: 100, pp: 10, tgt: 'self', anim: 'buff', fx: [{ k: 'heal', p: 0.3 }, { k: 'stat', who: 'self', s: 'eva', n: 1 }], d: 'Pretend to be hurt worse than you are. Heals and raises Evasion.',
      up: { id: 'possum2', n: 'Oscar-Worthy Collapse', fx: [{ k: 'heal', p: 0.45 }, { k: 'stat', who: 'self', s: 'eva', n: 1 }], d: 'Heals a lot and raises Evasion.' } },
    debuff: { id: 'dirt', n: 'Pocket Sand', cat: 'debuff', tag: 'distract', pw: 0, acc: 100, pp: 20, tgt: 'foe', anim: 'throw', fx: [{ k: 'stat', who: 'foe', s: 'acc', n: -1 }], d: 'A fistful in the eyes. Lowers Accuracy.',
      up: { id: 'dirt2', n: 'Pocket Gravel', fx: [{ k: 'stat', who: 'foe', s: 'acc', n: -2 }], d: 'It is worse than sand. Sharply lowers Accuracy.' } },
  } },
];
const UPGRADE_LV = { atk: 4, buff: 6, debuff: 8 };
// the upgraded version of a style move: everything from the original, overridden by `up`
const STYLE_MOVES = {};
for (const st of STYLES) for (const k in st.moves) {
  const m = st.moves[k], u = Object.assign({}, m, m.up); delete u.up;
  STYLE_MOVES[m.id] = m; STYLE_MOVES[u.id] = u; m.upId = u.id;
}

// No longer learned (moves are fixed now): kept so that older saves holding these moves still load.
const LEARNSET = {
  13: { id: 'uppercut', n: 'Uppercut', cat: 'atk', tag: 'push', pw: 70, acc: 90, pp: 15, tgt: 'foe', anim: 'punch', fx: [{ k: 'flinch', ch: 10 }], d: 'A rising punch. Might stun.' },
  15: { id: 'combo', n: 'Combo Strike', cat: 'atk', tag: 'break', pw: 22, acc: 95, pp: 15, tgt: 'foe', anim: 'punch', fx: [{ k: 'multi', min: 2, max: 5 }], d: 'Hits 2 to 5 times.' },
  20: { id: 'secondwind', n: 'Second Wind', cat: 'buff', tag: 'heal', pw: 0, acc: 100, pp: 8, tgt: 'self', anim: 'buff', fx: [{ k: 'heal', p: 0.5 }, { k: 'cure' }], d: 'Heal half your HP and shake off status problems.' },
  30: { id: 'glare', n: 'Hero Glare', cat: 'debuff', tag: 'scare', pw: 0, acc: 100, pp: 15, tgt: 'all', anim: 'talk', fx: [{ k: 'stat', who: 'foe', s: 'atk', n: -1 }, { k: 'stat', who: 'foe', s: 'spd', n: -1 }], d: 'Lowers Attack and Speed of every enemy.' },
  38: { id: 'rally', n: 'Rally', cat: 'buff', tag: 'luck', pw: 0, acc: 100, pp: 10, tgt: 'self', anim: 'buff', fx: [{ k: 'stat', who: 'self', s: 'atk', n: 1 }, { k: 'stat', who: 'self', s: 'spd', n: 1 }, { k: 'stat', who: 'self', s: 'pow', n: 1 }], d: 'Raises Attack, Speed and Power.' },
  45: { id: 'radiant', n: 'Radiant Punch', cat: 'atk', tag: 'light', pw: 80, acc: 100, pp: 15, tgt: 'foe', anim: 'punch', fx: [{ k: 'stat', who: 'foe', s: 'acc', n: -1, ch: 30 }], d: 'A punch of pure light. Works on things you can\'t normally punch.' },
  55: { id: 'pound', n: 'Ground Pound', cat: 'atk', tag: 'push', pw: 70, acc: 95, pp: 10, tgt: 'all', anim: 'slam', d: 'Shakes the ground under every enemy.' },
  65: { id: 'ironwill', n: 'Iron Will', cat: 'buff', tag: 'see', pw: 0, acc: 100, pp: 10, tgt: 'self', anim: 'buff', fx: [{ k: 'stat', who: 'self', s: 'def', n: 2 }, { k: 'heal', p: 0.25 }], d: 'Sharply raises Defense and heals a little.' },
  75: { id: 'meteor', n: 'Meteor Fist', cat: 'atk', tag: 'break', pw: 115, acc: 85, pp: 5, tgt: 'foe', anim: 'punch', fx: [{ k: 'recoil', p: 0.15 }], d: 'Enormous damage. Hurts you a bit too.' },
  85: { id: 'expose', n: 'Expose Weakness', cat: 'debuff', tag: 'see', pw: 0, acc: 100, pp: 10, tgt: 'foe', anim: 'talk', fx: [{ k: 'stat', who: 'foe', s: 'def', n: -2 }, { k: 'stat', who: 'foe', s: 'eva', n: -1 }], d: 'Sharply lowers Defense and Evasion.' },
  95: { id: 'justice', n: 'Justice Barrage', cat: 'atk', tag: 'light', pw: 100, acc: 95, pp: 5, tgt: 'all', anim: 'slam', d: 'The big finale. Hits every enemy.' },
};

// ---------- statuses ----------
const STATUS = {
  burn: { n: 'Burned', ab: 'BRN', c: '#ff7a1a' }, frozen: { n: 'Frozen', ab: 'FRZ', c: '#a8e8ff' }, stun: { n: 'Zapped', ab: 'ZAP', c: '#fff04d' },
  poison: { n: 'Nauseous', ab: 'ICK', c: '#8dbb2a' }, chicken: { n: 'Chicken', ab: 'BWK', c: '#fff3c4' },
};
const VOLATILE = { confused: 'Confused', soaked: 'Soaked', rooted: 'Rooted' };

// What each effect tag adds to a damaging move.
const TAGFX = {
  burn: [{ k: 'status', s: 'burn', ch: 30 }], freeze: [{ k: 'status', s: 'frozen', ch: 15 }], shock: [{ k: 'status', s: 'stun', ch: 30 }],
  gross: [{ k: 'status', s: 'poison', ch: 40 }], water: [{ k: 'vol', s: 'soaked', ch: 100 }, { k: 'stat', who: 'foe', s: 'spd', n: -1, ch: 30 }],
  push: [{ k: 'flinch', ch: 25 }], break: [{ k: 'stat', who: 'foe', s: 'def', n: -1, ch: 30 }], lift: [{ k: 'flinch', ch: 35 }],
  stop: [{ k: 'flinch', ch: 45 }], sticky: [{ k: 'stat', who: 'foe', s: 'spd', n: -2, ch: 80 }], mind: [{ k: 'vol', s: 'confused', ch: 35 }],
  scare: [{ k: 'stat', who: 'foe', s: 'atk', n: -1, ch: 50 }, { k: 'flinch', ch: 15 }], distract: [{ k: 'stat', who: 'foe', s: 'acc', n: -1, ch: 50 }],
  sad: [{ k: 'stat', who: 'foe', s: 'atk', n: -1, ch: 40 }, { k: 'stat', who: 'foe', s: 'pow', n: -1, ch: 40 }], light: [{ k: 'stat', who: 'foe', s: 'acc', n: -1, ch: 40 }],
  loud: [{ k: 'flinch', ch: 25 }, { k: 'vol', s: 'confused', ch: 15 }], transform: [{ k: 'status', s: 'chicken', ch: 20 }],
  shrink: [{ k: 'stat', who: 'foe', s: 'atk', n: -2, ch: 40 }], plant: [{ k: 'vol', s: 'rooted', ch: 50 }], summon: [{ k: 'multi', min: 2, max: 4 }],
  see: [{ k: 'crit' }, { k: 'sure' }], luck: [{ k: 'crit' }, { k: 'stat', who: 'self', s: 'eva', n: 1, ch: 20 }], fast: [{ k: 'prio' }],
  fly: [{ k: 'stat', who: 'self', s: 'eva', n: 1, ch: 40 }], sneak: [{ k: 'crit' }, { k: 'crit' }], grow: [{ k: 'stat', who: 'self', s: 'atk', n: 1, ch: 40 }],
  heal: [{ k: 'drain', p: 0.5 }], food: [{ k: 'heal', p: 0.2 }], weird: [{ k: 'weird' }],
};
const SUPPORT_TAGS = ['heal', 'food', 'fast', 'fly', 'sneak', 'see', 'grow', 'luck'];
const CONTROL_TAGS = ['mind', 'scare', 'distract', 'sad', 'sticky', 'shrink', 'transform', 'stop'];
const SUF = {
  burn: 'Scorch', freeze: 'Deep Freeze', shock: 'Overload', water: 'Torrent', push: 'Shockwave', break: 'Crusher', gross: 'Stench Cloud', loud: 'Sonic Boom',
  light: 'Flash', plant: 'Overgrowth', summon: 'Swarm', lift: 'Slam Dunk', stop: 'Time Out', sticky: 'Glue Trap', transform: 'Chickenify', shrink: 'Pocket Size',
  mind: 'Mind Game', scare: 'Nightmare', distract: 'Look Over There', sad: 'Bad News', heal: 'Mend', food: 'Snack Break', fast: 'Blitz', fly: 'Take Off',
  sneak: 'Vanish', see: 'Insight', luck: 'Jackpot', grow: 'Growth Spurt', weird: 'Huh?', fly2: 'Dive',
};
// Support/control version of a tag (used when a power's tag is not a damage type).
function tagSupport(tag, p, id) {
  const S = (fx, d) => ({ id, n: `${p.n}: ${SUF[tag]}`, cat: 'buff', tag, pw: 0, acc: 100, pp: 10, tgt: 'self', anim: 'cast', fx, d });
  const D = (fx, d, acc = 90, tgt = 'foe') => ({ id, n: `${p.n}: ${SUF[tag]}`, cat: 'debuff', tag, pw: 0, acc, pp: 10, tgt, anim: 'cast', fx, d });
  switch (tag) {
    case 'heal': return S([{ k: 'heal', p: 0.55 }, { k: 'cure' }], 'Heal a lot and cure status problems.');
    case 'food': return S([{ k: 'heal', p: 0.35 }, { k: 'stat', who: 'self', s: 'def', n: 1 }], 'Snack time. Heals and raises Defense.');
    case 'fast': return S([{ k: 'stat', who: 'self', s: 'spd', n: 2 }, { k: 'stat', who: 'self', s: 'eva', n: 1 }], 'Sharply raises Speed and Evasion.');
    case 'fly': return S([{ k: 'stat', who: 'self', s: 'eva', n: 2 }], 'Take to the air. Sharply raises Evasion.');
    case 'sneak': return S([{ k: 'stat', who: 'self', s: 'eva', n: 1 }, { k: 'stat', who: 'self', s: 'atk', n: 1 }], 'Vanish, then strike from the shadows. Raises Evasion and Attack.');
    case 'see': return S([{ k: 'stat', who: 'self', s: 'acc', n: 2 }, { k: 'stat', who: 'self', s: 'pow', n: 1 }], 'See everything. Raises Accuracy and Power.');
    case 'grow': return S([{ k: 'stat', who: 'self', s: 'atk', n: 2 }, { k: 'stat', who: 'self', s: 'def', n: 1 }], 'Get bigger. Raises Attack and Defense.');
    case 'luck': return S([{ k: 'lucky' }], 'Spin the wheel. Something good happens. Probably.');
    case 'mind': return D([{ k: 'vol', s: 'confused', ch: 100 }], 'Scramble their brain. Confuses the target.', 85);
    case 'scare': return D([{ k: 'stat', who: 'foe', s: 'atk', n: -2 }], 'Sharply lowers the Attack of every enemy.', 90, 'all');
    case 'distract': return D([{ k: 'stat', who: 'foe', s: 'acc', n: -2 }], 'Sharply lowers the target\'s Accuracy.', 95);
    case 'sad': return D([{ k: 'stat', who: 'foe', s: 'atk', n: -1 }, { k: 'stat', who: 'foe', s: 'pow', n: -1 }, { k: 'stat', who: 'foe', s: 'spd', n: -1 }], 'Lowers Attack, Power and Speed. They need a hug.', 95);
    case 'sticky': return D([{ k: 'stat', who: 'foe', s: 'spd', n: -2 }], 'Glue on the floor. Sharply lowers the Speed of every enemy.', 95, 'all');
    case 'shrink': return D([{ k: 'stat', who: 'foe', s: 'atk', n: -2 }, { k: 'stat', who: 'foe', s: 'def', n: -1 }], 'Shrink them. Lowers Attack and Defense.', 85);
    case 'transform': return D([{ k: 'status', s: 'chicken', ch: 100 }], 'Turns the target into a chicken for a few turns.', 70);
    case 'stop': return D([{ k: 'flinch', ch: 100 }, { k: 'stat', who: 'foe', s: 'spd', n: -1 }], 'Freeze time around the target. It loses its next turn.', 80);
  }
  return null;
}
function atkMove(p, tag, id, n, pw, acc, pp, o = {}) {
  return Object.assign({ id, n, cat: 'atk', tag, pw, acc, pp, tgt: 'foe', anim: 'cast', fx: TAGFX[tag] ? TAGFX[tag].map(f => Object.assign({}, f)) : [], power: p.n }, o);
}
// Every superpower becomes a family of moves, unlocked as you level up.
const POWER_UNLOCKS = [10, 25, 40, 60, 80, 90];
function powerMoves(pi) {
  const p = POWERS[pi], tags = p.e;
  const dmg = tags.filter(t => !SUPPORT_TAGS.includes(t) && !CONTROL_TAGS.includes(t));
  const main = dmg[0] || tags.find(t => ['mind', 'scare', 'sad', 'stop', 'sticky', 'shrink'].includes(t)) || tags[0];
  const list = [];
  const sig = atkMove(p, main, 'p0', p.n, 70, 95, 15, { verb: p.a, sig: 1, d: `Your superpower. You ${p.a} the target.` });
  if (SUPPORT_TAGS.includes(main)) Object.assign(sig, { fx: (TAGFX[main] || []).concat([{ k: 'heal', p: 0.1 }]) });
  list.push(sig);
  const others = tags.filter(t => t !== main);
  for (let i = 0; i < 2; i++) {
    const t = others[i], id = 'p' + (i + 1);
    if (!t) { list.push(i === 0 ? atkMove(p, main, id, `${p.n}: Wave`, 60, 95, 10, { tgt: 'all', d: 'Hits every enemy.' }) : atkMove(p, main, id, `${p.n}: Overcharge`, 95, 85, 8, { fx: (TAGFX[main] || []).concat([{ k: 'recoil', p: 0.12 }]), d: 'Pushes your power too far. Big damage, some recoil.' })); continue; }
    const sup = tagSupport(t, p, id);
    if (sup) { sup.power = p.n; list.push(sup); }
    else list.push(atkMove(p, t, id, `${p.n}: ${SUF[t]}`, 85, 90, 10, { d: `A ${EFFECTS[t].n.toLowerCase()} technique.` }));
  }
  list.push(atkMove(p, main, 'p3', `${p.n}: Overdrive`, 110, 85, 8, { fx: (TAGFX[main] || []).map(f => Object.assign({}, f, f.ch ? { ch: Math.min(100, f.ch + 20) } : {})), d: 'Your power at full blast. Side effects more likely.' }));
  list.push({ id: 'p4', n: `${p.n}: Ascension`, cat: 'buff', tag: main, pw: 0, acc: 100, pp: 5, tgt: 'self', anim: 'cast', power: p.n, fx: ['atk', 'def', 'spd', 'pow'].map(s => ({ k: 'stat', who: 'self', s, n: 1 })).concat([{ k: 'heal', p: 0.3 }]), d: 'Raises every stat and heals.' });
  list.push(atkMove(p, main, 'p5', `${p.n}: ULTIMATE`, 125, 90, 5, { tgt: 'all', d: 'The final form of your power. Hits every enemy.' }));
  list.forEach((m, i) => { m.lvl = POWER_UNLOCKS[i]; m.pid = pi; m.id = `pw${pi}_${i}`; if (!m.verb) m.verb = p.a; });
  return list;
}
function moveById(id) {
  if (STYLE_MOVES[id]) return STYLE_MOVES[id];
  for (const k in STARTER) { const m = STARTER[k].find(m => m.id === id); if (m) return m; }
  for (const l in LEARNSET) if (LEARNSET[l].id === id) return LEARNSET[l];
  if (id.startsWith('pw')) { const [a, i] = id.slice(2).split('_').map(Number); return powerMoves(a)[i]; }
  return ENEMY_MOVES[id];
}

// ---------- enemy moves ----------
const ENEMY_MOVES = {};
[
  ['punch', 'Punch', 'atk', 'break', 40, 100, { anim: 'punch' }], ['kick', 'Kick', 'atk', 'push', 45, 95, { anim: 'punch' }],
  ['bat', 'Bat Swing', 'atk', 'break', 60, 85, { anim: 'punch' }], ['knife', 'Knife Jab', 'atk', 'break', 40, 100, { fx: [{ k: 'crit' }], anim: 'punch' }],
  ['bottle', 'Bottle Toss', 'atk', 'break', 50, 90, { anim: 'throw' }], ['snatch', 'Snatch & Run', 'atk', 'fast', 35, 100, { fx: [{ k: 'prio' }], anim: 'punch' }],
  ['spray', 'Spray Paint', 'debuff', 'distract', 0, 95, { fx: [{ k: 'stat', who: 'foe', s: 'acc', n: -1 }], anim: 'throw' }],
  ['taunt', 'Taunt', 'buff', 'grow', 0, 100, { tgt: 'self', fx: [{ k: 'stat', who: 'self', s: 'atk', n: 1 }], anim: 'buff' }],
  ['sneer', 'Sneer', 'debuff', 'sad', 0, 100, { fx: [{ k: 'stat', who: 'foe', s: 'def', n: -1 }], anim: 'talk' }],
  ['chain', 'Chain Whip', 'atk', 'break', 55, 95, { fx: [{ k: 'stat', who: 'foe', s: 'spd', n: -1, ch: 30 }], anim: 'punch' }],
  ['hook', 'Hook Swipe', 'atk', 'break', 65, 90, { anim: 'punch' }], ['net', 'Fishing Net', 'debuff', 'sticky', 0, 85, { fx: [{ k: 'stat', who: 'foe', s: 'spd', n: -2 }], anim: 'throw' }],
  ['grog', 'Swig of Grog', 'buff', 'food', 0, 100, { tgt: 'self', fx: [{ k: 'heal', p: 0.3 }], anim: 'buff' }],
  ['laser', 'Laser Beam', 'atk', 'light', 70, 90, { anim: 'beam' }], ['zap', 'Taser Zap', 'atk', 'shock', 55, 95, { fx: [{ k: 'status', s: 'stun', ch: 30 }], anim: 'beam' }],
  ['grind', 'Gear Grind', 'atk', 'break', 75, 85, { anim: 'punch' }], ['scan', 'Target Lock', 'buff', 'see', 0, 100, { tgt: 'self', fx: [{ k: 'stat', who: 'self', s: 'acc', n: 2 }, { k: 'stat', who: 'self', s: 'atk', n: 1 }], anim: 'buff' }],
  ['missile', 'Mini Missile', 'atk', 'burn', 80, 85, { fx: [{ k: 'status', s: 'burn', ch: 20 }], anim: 'beam' }],
  ['shuriken', 'Shuriken', 'atk', 'push', 30, 100, { fx: [{ k: 'multi', min: 2, max: 3 }], anim: 'throw' }], ['smoke', 'Smoke Bomb', 'buff', 'sneak', 0, 100, { tgt: 'self', fx: [{ k: 'stat', who: 'self', s: 'eva', n: 1 }], anim: 'buff' }],
  ['slam', 'Mutant Slam', 'atk', 'break', 85, 85, { anim: 'punch' }], ['roar', 'Roar', 'debuff', 'scare', 0, 100, { fx: [{ k: 'stat', who: 'foe', s: 'atk', n: -1 }], anim: 'talk' }],
  ['slime', 'Slime Spit', 'atk', 'gross', 50, 95, { fx: [{ k: 'status', s: 'poison', ch: 40 }], anim: 'throw' }], ['ooze', 'Ooze', 'debuff', 'sticky', 0, 95, { fx: [{ k: 'stat', who: 'foe', s: 'spd', n: -2 }], anim: 'throw' }],
  ['absorb', 'Absorb', 'atk', 'heal', 45, 100, { fx: [{ k: 'drain', p: 0.5 }], anim: 'beam' }],
  ['spook', 'Spook', 'atk', 'scare', 55, 95, { fx: [{ k: 'stat', who: 'foe', s: 'atk', n: -1, ch: 40 }], anim: 'beam' }], ['wail', 'Wail', 'atk', 'loud', 65, 90, { fx: [{ k: 'vol', s: 'confused', ch: 25 }], anim: 'beam' }],
  ['possess', 'Chill Touch', 'atk', 'freeze', 60, 95, { fx: [{ k: 'status', s: 'frozen', ch: 10 }], anim: 'beam' }],
  ['mirror', 'Mirror Trick', 'debuff', 'mind', 0, 85, { fx: [{ k: 'vol', s: 'confused', ch: 100 }], anim: 'talk' }], ['fan', 'Razor Fan', 'atk', 'push', 75, 95, { anim: 'throw' }],
  ['void', 'Void Pulse', 'atk', 'weird', 90, 90, { anim: 'beam' }], ['crush', 'Gravity Crush', 'atk', 'lift', 100, 85, { fx: [{ k: 'flinch', ch: 20 }], anim: 'beam' }],
  ['monologue', 'Villain Monologue', 'buff', 'loud', 0, 100, { tgt: 'self', fx: [{ k: 'stat', who: 'self', s: 'atk', n: 1 }, { k: 'stat', who: 'self', s: 'pow', n: 1 }, { k: 'stat', who: 'self', s: 'def', n: 1 }], anim: 'talk' }],
  ['repair', 'Self Repair', 'buff', 'heal', 0, 100, { tgt: 'self', fx: [{ k: 'heal', p: 0.35 }], anim: 'buff' }],
  ['peck', 'Peck', 'atk', 'push', 15, 100, { anim: 'punch' }],
].forEach(([id, n, cat, tag, pw, acc, o]) => ENEMY_MOVES[id] = Object.assign({ id, n, cat, tag, pw, acc, pp: 99, tgt: cat === 'buff' ? 'self' : 'foe', fx: [] }, o));

// ---------- weaknesses ----------
const KINDS = {
  human: { weak: ['scare', 'gross', 'loud'], resist: [], immune: [] },
  tough: { weak: ['mind', 'freeze'], resist: ['break', 'push'], immune: [] },
  robot: { weak: ['shock', 'water'], resist: ['break', 'push', 'burn', 'gross', 'scare'], immune: ['mind', 'sad'] },
  drone: { weak: ['push', 'shock', 'water', 'loud'], resist: ['break', 'plant'], immune: ['mind', 'sad', 'gross', 'scare'] },
  ghost: { weak: ['light', 'see', 'loud'], resist: ['freeze', 'scare'], immune: ['break', 'push', 'lift'] },
  blob: { weak: ['burn', 'freeze', 'shock'], resist: ['break', 'push', 'water'], immune: ['mind', 'scare', 'sad'] },
};
function effectiveness(tag, kind) {
  const k = KINDS[kind] || { weak: [], resist: [], immune: [] };
  if (k.immune.includes(tag)) return 0;
  if (k.weak.includes(tag)) return 2;
  if (k.resist.includes(tag)) return 0.5;
  return 1;
}
const IMMUNE_LINE = {
  break: '{T} is see-through. Your fist goes right through it.', push: 'There is nothing solid to push.', lift: 'You cannot lift what is not there.',
  mind: '{T} has no mind to mess with.', sad: '{T} has no feelings to hurt.', gross: '{T} has no nose.', scare: '{T} does not do fear.',
};
const stageMul = s => s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
const accMul = s => s >= 0 ? (3 + s) / 3 : 3 / (3 - s);
