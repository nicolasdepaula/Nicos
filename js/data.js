// Game data: character options, moves, items, enemies, districts.
window.PV = window.PV || {};
PV.data = (() => {
  // the protagonist is fixed (assets/protagonist); the player picks a name and a reason
  const CHAR = {
    motives: [
      { name: 'Bullied for years', txt: 'You learned how to take a hit.', bonus: { def: 2, maxHp: 10 } },
      { name: 'Family shop robbed', txt: 'Every punch is for your parents.', bonus: { str: 2 } },
      { name: 'Friend got hooked', txt: 'Fast, restless, never sleeping.', bonus: { agi: 2, maxSp: 4 } },
    ],
  };

  // body parts you can aim at (Fear & Hunger style)
  const PARTS = {
    head: { name: 'Head', acc: -25, mult: 1.5, limb: 'head' },
    torso: { name: 'Torso', acc: 10, mult: 1, limb: null },
    arms: { name: 'Arms', acc: -10, mult: 0.85, limb: 'arms' },
    legs: { name: 'Legs', acc: -5, mult: 0.85, limb: 'legs' },
  };

  // pose: the hero's sprite while the move plays (assets/protagonist)
  const MOVES = {
    jab: { pose: 'punch', name: 'Jab', sp: 0, acc: 95, pow: 0.8, lvl: 1, aim: true, txt: 'Quick and reliable.' },
    kick: { pose: 'kick', name: 'Kick', sp: 2, acc: 85, pow: 1.15, limbX: 1.6, lvl: 1, aim: true, txt: 'More reach. Wrecks limbs.' },
    haymaker: { pose: 'punch', name: 'Haymaker', sp: 4, acc: 68, pow: 1.85, stun: 15, lvl: 1, aim: true, txt: 'Everything you have, in one swing.' },
    shove: { pose: 'punch', name: 'Shove', sp: 1, acc: 90, pow: 0.4, knock: 45, lvl: 1, txt: 'Knock them off balance. They may lose their turn.' },
    guard: { name: 'Guard', sp: -3, lvl: 1, self: true, txt: 'Halve damage this round. Catch your breath (+3 SP).' },
    intimidate: { name: 'Intimidate', sp: 2, lvl: 1, txt: 'Make a beaten enemy run. Bosses do not scare.' },
    elbow: { pose: 'punch', name: 'Elbow Strike', sp: 3, acc: 88, pow: 1.3, pierce: true, lvl: 2, aim: true, txt: 'Ignores their defence.' },
    sweep: { pose: 'kick', name: 'Leg Sweep', sp: 4, acc: 80, pow: 0.7, all: true, part: 'legs', limbX: 2, lvl: 3, txt: 'Hits the legs of every enemy.' },
    flurry: { pose: 'punch', name: 'Flurry', sp: 5, acc: 80, pow: 0.6, hits: 3, lvl: 4, aim: true, txt: 'Three fast strikes.' },
    rush: { pose: 'special', name: 'Justice Rush', sp: 9, acc: 92, pow: 2.7, stun: 30, lvl: 6, aim: true, txt: 'Your signature. Rarely misses.' },
  };

  // Aoife, the companion: her own moves, chosen by the player on her turn
  const ALLY = {
    name: 'Aoife',
    base: { maxHp: 34, maxSp: 14, str: 5, def: 2, agi: 8 },
    grow: { maxHp: 6, maxSp: 2, str: 1, def: 1, agi: 1 }, // per level of the hero
  };
  const ALLY_MOVES = {
    snapkick: { pose: 'kick', name: 'Snap Kick', sp: 0, acc: 96, pow: 0.8, limbX: 1.4, aim: true, txt: 'Fast, accurate, hard on the legs.' },
    taunt: { pose: 'item', name: 'Taunt', sp: 1, self: true, txt: 'Enemies go after her instead of you this round.' },
    patch: { pose: 'item', name: 'Patch Up', sp: 3, self: true, heal: 0.3, txt: 'Heals whichever of you is worse off, and stops bleeding.' },
    streak: { pose: 'special', name: 'Blue Streak', sp: 6, acc: 88, pow: 0.75, all: true, txt: 'Her signature. Hits every enemy.' },
  };

  const ITEMS = {
    bandage: { name: 'Bandage', price: 6, txt: 'Heal 20 HP and stop bleeding.', use: { hp: 20, cure: 'bleed' } },
    painkillers: { name: 'Painkillers', price: 15, txt: 'Heal 45 HP.', use: { hp: 45 } },
    energy: { name: 'Energy drink', price: 5, txt: 'Restore 8 SP.', use: { sp: 8 } },
    spray: { name: 'Pepper spray', price: 12, txt: 'Blind one enemy for 3 turns.', battle: true, use: { blind: 3 } },
    firecracker: { name: 'Firecracker', price: 14, txt: '12 damage to every enemy.', battle: true, use: { aoe: 12 } },
  };
  const WEAPONS = {
    fists: { name: 'Bare fists', atk: 0, acc: 0, price: 0 },
    knuckles: { name: 'Brass knuckles', atk: 3, acc: 0, price: 40 },
    bat: { name: 'Baseball bat', atk: 6, acc: -5, price: 90 },
    tonfa: { name: 'Tonfa', atk: 7, acc: 5, def: 2, price: 150 },
    pipe: { name: 'Steel pipe', atk: 10, acc: -8, price: 190 },
  };

  // a: attacks [name, power, accuracy, effect, weight]. Sprites: tools/build_enemies.py
  const E = (name, hp, atk, def, agi, xp, cash, a, extra = {}) => ({ name, hp, atk, def, agi, xp, cash, a, ...extra });
  const ENEMIES = {
    street_thug: E('Street Thug', 22, 5, 1, 4, 8, [3, 10], [['Wild swing', 1, 80], ['Headbutt', 1.3, 65, 'stun', 1]]),
    gang_member: E('Hoodlum', 26, 6, 1, 5, 10, [5, 12], [['Staff smash', 1.2, 75], ['Jab', 0.8, 92]]),
    rioter: E('Rioter', 24, 6, 0, 6, 9, [2, 9], [['Broken bottle', 1.25, 70, 'bleed'], ['Brick toss', 1, 78]]),
    madman: E('Punk', 30, 7, 0, 3, 12, [0, 6], [['Spiked fist', 1.15, 72, 'bleed'], ['Frenzied flailing', 0.6, 85, 'double'], ['Unhinged scream', 0, 100, 'fear', 0.5]]),
    gang_leader: E('The Biker', 75, 8, 3, 6, 50, [40, 60], [['Chain swing', 1.35, 85], ['Call the boys', 0, 100, 'summon:gang_member', 0.6], ['Boot stomp', 1.1, 80, 'stun', 0.6]], { boss: true }),
    club_brawler: E('Club Bouncer', 34, 8, 2, 5, 14, [6, 14], [['Haymaker', 1.4, 70], ['Grapple', 0.8, 85, 'stun']]),
    debt_collector: E('Dealer', 30, 8, 2, 6, 14, [8, 18], [['Knife slash', 1.1, 85, 'bleed'], ['"Pay up."', 0, 90, 'steal', 0.6]]),
    informant: E('Pickpocket', 22, 6, 1, 9, 13, [10, 20], [['Cheap shot', 1, 90], ['Sand in your eyes', 0, 80, 'blind', 0.6]], { coward: true }),
    hacker: E('Hacker', 22, 5, 1, 8, 13, [8, 16], [['Taser', 0.9, 85, 'stun'], ['Doxxed you', 0, 90, 'weaken', 0.6]], { coward: true }),
    yakuza_enforcer: E('Yakuza Lieutenant', 100, 10, 4, 8, 85, [70, 90], [['Tanto slash', 1.2, 90, 'bleed'], ['Iai strike', 2, 60], ['Composure', 0, 100, 'heal', 0.4]], { boss: true }),
    private_security: E('Mercenary', 38, 9, 4, 5, 18, [8, 16], [['Rifle butt', 1.1, 85], ['Flashbang', 0, 80, 'blind', 0.6]]),
    fanatic_cultist: E('Cult Follower', 34, 9, 1, 6, 17, [2, 10], [['Ritual dagger', 1, 85, 'bleed'], ['Chant', 0, 100, 'rage', 0.5]]),
    hitman: E('Triad Enforcer', 36, 11, 3, 7, 22, [15, 30], [['Iron palm', 1, 88], ['Meat cleaver', 1.8, 60, 'bleed']]),
    chemist: E('The Chemist', 115, 10, 3, 6, 110, [90, 120], [['Acid flask', 1.3, 80, 'bleed'], ['Toxic fumes', 0.7, 95, 'weaken'], ['Huffs something', 0, 100, 'heal', 0.4]], { boss: true }),
    corrupt_cop: E('Corrupt Cop', 44, 10, 5, 5, 24, [12, 25], [['Nightstick', 1.2, 85], ['Cuffs', 0.4, 75, 'stun']]),
    assassin: E('Gang Girl', 36, 12, 2, 11, 26, [15, 30], [['Butterfly knife', 0.7, 90, 'double'], ['Box cutter', 1.3, 70, 'bleed']]),
    sniper: E('Sniper Operative', 30, 14, 2, 7, 25, [15, 30], [['Aimed shot', 2, 55, 'bleed'], ['Quick shot', 1, 75]]),
    serial_killer: E('The Slasher', 145, 13, 4, 8, 150, [100, 140], [['Cleaver', 1.5, 80, 'bleed'], ['Giggles', 0, 100, 'fear', 0.5], ['Hack and hack', 0.75, 85, 'double']], { boss: true }),
    executive: E('Executive Fixer', 125, 9, 6, 5, 160, [200, 260], [['Golf club', 1.4, 82], ['Call security', 0, 100, 'summon:private_security', 0.6], ['Lawyer up', 0, 100, 'heal', 0.4]], { boss: true }),
    masked_boss: E('The Kingpin', 230, 15, 6, 9, 400, [300, 400], [['Crushing blow', 1.6, 80, 'stun'], ['Gold-chain lash', 0.8, 95, 'blind'], ['Rally', 0, 100, 'summon:assassin', 0.4], ['Slow stare', 0, 100, 'fear', 0.4]], { boss: true }),
  };

  const DISTRICTS = [
    { id: 'alley', name: 'Back Alleys', scene: 'alley', pool: ['street_thug', 'gang_member', 'rioter', 'madman'], boss: 'gang_leader', lead: 'The thugs all answer to the same guy. He holds court behind the laundromat.' },
    { id: 'neon', name: 'Neon Strip', scene: 'neon', pool: ['club_brawler', 'debt_collector', 'informant', 'hacker'], boss: 'yakuza_enforcer', lead: 'The clubs pay protection to a quiet man with a short sword.' },
    { id: 'docks', name: 'The Docks', scene: 'docks', pool: ['private_security', 'fanatic_cultist', 'hitman', 'madman'], boss: 'chemist', lead: 'The stuff poisoning the city is cooked in container 7.' },
    { id: 'oldtown', name: 'Old Town', scene: 'oldtown', pool: ['corrupt_cop', 'assassin', 'sniper', 'informant'], boss: 'serial_killer', lead: 'People keep vanishing near the old butcher shop. The cops look away.' },
    { id: 'tower', name: 'Spire Tower', scene: 'tower', pool: ['private_security', 'hitman', 'sniper', 'assassin'], boss: 'executive', lead: 'All the money flows up to the 40th floor.', final: 'masked_boss' },
  ];

  const EVENTS = [
    { t: 'You find a wallet in a puddle. No ID, just cash.', cash: [5, 18] },
    { t: 'A shopkeeper waves you over: "You\'re the one, right? Take this."', item: 'bandage', just: 1 },
    { t: 'Someone dropped a can of pepper spray. Finders keepers.', item: 'spray' },
    { t: 'A vending machine is busted open. You take a drink and leave a coin.', item: 'energy' },
    { t: 'An old man thanks you for "cleaning the block". He insists you take his painkillers.', item: 'painkillers', just: 1 },
    { t: 'Kids have spray-painted a crude hooded figure on the wall. Under it: OUR HERO.', just: 2 },
    { t: 'Rain hammers the street. Nothing moves. You catch your breath.', sp: 4 },
    { t: 'A box of leftover fireworks behind a corner store.', item: 'firecracker' },
  ];

  const RANKS = [[0, 'Nobody'], [8, 'Rumour'], [25, 'Street Myth'], [60, 'Urban Legend'], [120, 'The Vigilante']];

  return { CHAR, PARTS, MOVES, ALLY, ALLY_MOVES, ITEMS, WEAPONS, ENEMIES, DISTRICTS, EVENTS, RANKS };
})();
