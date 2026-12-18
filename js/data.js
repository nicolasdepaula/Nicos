// Game data: character options, moves, items, enemies, districts.
window.PV = window.PV || {};
PV.data = (() => {
  // the protagonist is fixed (assets/protagonist); the player only picks his name
  const CHAR = {};

  // ---------------------------------------------------------------- damage types
  // slash: can make them bleed. blunt: can daze them. pierce: goes through half their DEF
  // and crits more. Enemies take more or less from each (ENEMIES[..].res).
  const TYPES = {
    slash: { name: 'Slash', txt: 'can cause bleeding' },
    blunt: { name: 'Blunt', txt: 'can daze' },
    pierce: { name: 'Pierce', txt: 'goes through armour, crits more' },
  };

  // every fighter, armed or not: Kick and Block. Bare hands also Punch; a weapon replaces
  // Punch with its own attacks (one per damage type it deals).
  // pose: the sprite while the move plays (combat sheet)
  const BASIC = {
    punch: { name: 'Punch', type: 'blunt', pow: 0.9, acc: 95, pose: 'punch', txt: 'Fast, free and reliable.' },
    kick: { name: 'Kick', type: 'blunt', pow: 1.25, acc: 82, pose: 'kick', kick: true, txt: 'Hits harder, misses more. Boots make it hurt.' },
    block: { name: 'Block', kind: 'block', self: true, sp: -3, txt: 'Take half the damage this round, or less with a good Guard, and catch your breath (+3 SP).' },
  };

  // weapons (sprites: assets/weapons, cut by tools/build_weapons.py).
  // atk: added to STR. hits: [type, attack name, power, accuracy]. ranged weapons are thrown
  // or shot (no swing). price 0 = can't be bought: found or dropped only.
  const W = (name, atk, hits, extra = {}) => ({ name, atk, hits, price: 0, ...extra });
  const WEAPONS = {
    knuckles: W('Brass knuckles', 3, [['blunt', 'Knuckle punch', 1, 95]], { price: 35, txt: 'Your punch, with metal in it.' }),
    switchblade: W('Switchblade', 3, [['slash', 'Slash', 1, 92], ['pierce', 'Stab', 0.95, 88]], { price: 45, crit: 5, txt: 'Small, quick, nasty. Slash or stab.' }),
    hunting_knife: W('Hunting knife', 5, [['slash', 'Saw cut', 1.05, 90], ['pierce', 'Stab', 1, 88]], { price: 85, txt: 'Serrated edge, solid point.' }),
    dagger: W('Dagger', 5, [['pierce', 'Thrust', 1.05, 92], ['slash', 'Cut', 0.9, 92]], { crit: 8, txt: 'Made for finding the gaps.' }),
    club: W('Wooden club', 5, [['blunt', 'Smash', 1, 88]], { price: 40, txt: 'Heavy wood. Honest work.' }),
    nail_bat: W('Nail bat', 7, [['blunt', 'Smash', 1, 86], ['pierce', 'Nail rake', 0.8, 90]], { price: 110, txt: 'A bat someone put a lot of thought into.' }),
    sling: W('Sling', 4, [['blunt', 'Sling stone', 1, 84]], { price: 50, agi: 1, txt: 'A stone at speed. Never runs out of ammo.' }),
    throwing_knife: W('Throwing knives', 5, [['pierce', 'Throw', 1, 90]], { price: 95, agi: 1, crit: 6, txt: 'Balanced to fly straight.' }),
    whip: W('Bullwhip', 6, [['slash', 'Lash', 1, 88]], { price: 120, agi: 1, sweep: true, txt: 'Reaches everyone. Lashes hit all enemies.' }),
    kunai: W('Kunai', 6, [['pierce', 'Stab', 1, 92], ['pierce', 'Throw', 0.9, 95]], { crit: 8, txt: 'Stab up close or throw it.' }),
    mace: W('Spiked mace', 9, [['blunt', 'Crush', 1, 82], ['pierce', 'Spike', 0.85, 86]], { price: 210, agi: -1, txt: 'Spikes on a heavy head.' }),
    // exorcists' steel: consecrated, so it cuts spirits (holy). Not sold anywhere
    blessed_knife: W('Blessed knife', 4, [['slash', 'Slash', 1, 92], ['pierce', 'Stab', 0.95, 88]], { holy: true, pr: 'apeiron', sprite: 'dagger', crit: 5, txt: 'Isabella\'s spare. Consecrated steel, blessed in Apeiron: it cuts what shouldn\'t be there.' }),
    oath_sabre: W('Consecrated sabre', 9, [['slash', 'Slash', 1, 92], ['pierce', 'Thrust', 0.9, 90]], { holy: true, pr: 'kratos', sprite: 'sabre', txt: 'Isabella\'s. Old, gold-hilted, and it always comes back to her.' }),
    sabre: W('Sabre', 9, [['slash', 'Slash', 1, 90]], { price: 230, txt: 'A curved blade for long, clean cuts.' }),
    chain: W('Chain flail', 9, [['blunt', 'Swing', 1, 84]], { agi: -1, sweep: true, txt: 'A steel ball on a chain. Swings can hit everyone.' }),
    spear: W('Spear', 10, [['pierce', 'Thrust', 1, 90], ['slash', 'Sweep', 0.75, 86]], { price: 260, sweep: true, txt: 'Reach. Thrust one, or sweep them all.' }),
    bow: W('Hunting bow', 10, [['pierce', 'Shoot', 1.05, 88]], { price: 280, crit: 6, txt: 'Silent and deadly at range.' }),
    axe: W('Battle axe', 13, [['slash', 'Cleave', 1, 80], ['blunt', 'Haft smash', 0.75, 88]], { agi: -2, txt: 'Cleave, or ram them with the haft.' }),
    crossbow: W('Crossbow', 13, [['pierce', 'Bolt', 1.1, 90]], { agi: -1, crit: 6, txt: 'Slow to load, brutal on impact.' }),
    sledgehammer: W('Sledgehammer', 15, [['blunt', 'Pulverise', 1.1, 76]], { agi: -2, stun: 15, txt: 'Slow. Then very fast. Then silence.' }),
    broadsword: W('Broadsword', 14, [['slash', 'Slash', 1, 88], ['pierce', 'Thrust', 0.95, 88]], { txt: 'An old blade from a collector\'s wall.' }),
    machete: W('Bloodied machete', 7, [['slash', 'Hack', 1.05, 88]], { sprite: 'hunting_knife', txt: 'From the house on Hollin Road. Old blood, dried black on the blade. Ordinary steel: spirits barely feel it.' }),
    // Purrsec's: consecrated, with a principle worked in, off the dark web (dealer: her price; nobody else sells them)
    warded_knuckles: W('Warded knuckles', 5, [['blunt', 'Knuckle punch', 1, 95]], { holy: true, pr: 'harmonia', sprite: 'knuckles', def: 1, dealer: 110, txt: 'Brass, engraved with a Harmonia ward on every knuckle. Consecrated: spirits feel it. Strong against Kratos and Genesis.' }),
    gnosis_kunai: W('Gnosis kunai', 6, [['pierce', 'Stab', 1, 92], ['pierce', 'Throw', 0.9, 95]], { holy: true, pr: 'gnosis', sprite: 'kunai', crit: 8, dealer: 140, txt: 'A Gnosis eye etched in the blade: it finds the weak spot for you. Consecrated. Strong against Apeiron and Metanoia, like most eidolons around here.' }),
    metanoia_whip: W('Metanoia lash', 6, [['slash', 'Lash', 1, 88]], { holy: true, pr: 'metanoia', sprite: 'whip', agi: 1, sweep: true, dealer: 170, txt: 'A bullwhip braided around a Metanoia charm. Consecrated, and it reaches everyone. Strong against Harmonia and Kratos.' }),
    // Kaz's: a nail bat with a Genesis seal in the grain (he's Apeiron; the bat isn't)
    thorn_bat: W('Thornwood bat', 7, [['blunt', 'Smash', 1, 88], ['pierce', 'Thorn rake', 0.8, 90]], { holy: true, pr: 'genesis', sprite: 'nail_bat', txt: 'Kaz\'s. A nail bat with a Genesis seal burned into the grain. Consecrated. The nails grew there, he swears, and they grow back. Strong against Gnosis and Apeiron.' }),
    katana: W('Katana', 16, [['slash', 'Iai cut', 1.05, 92], ['pierce', 'Thrust', 0.9, 92]], { crit: 8, txt: 'The Lieutenant\'s blade. Perfectly balanced.' }),
  };
  // weapon attacks that hit everyone (whip, chain, the spear's sweep)
  const SWEEP = { 'Lash': 0.7, 'Swing': 0.7, 'Sweep': 1 };

  // equipment, no sprites. def / str / agi / maxHp / maxSp / crit / acc bonuses, res: share of
  // that damage type blocked, kick: bonus to kicks
  const G = (slot, name, price, stats, txt) => ({ slot, name, price, ...stats, txt });
  const GEAR = {
    // head
    beanie: G('head', 'Beanie', 12, { def: 1 }, 'Warm. Hides your face a little.'),
    balaclava: G('head', 'Balaclava', 30, { agi: 1, crit: 4 }, 'Nobody knows who you are.'),
    bike_helmet: G('head', 'Bike helmet', 45, { def: 3, agi: -1, res: { blunt: 0.15 } }, 'Ugly, but your skull stays inside it.'),
    hockey_mask: G('head', 'Hockey mask', 70, { def: 2, maxSp: 3, res: { blunt: 0.1 } }, 'Scary. Some of them hesitate.'),
    gas_mask: G('head', 'Gas mask', 0, { def: 2, maxHp: 10, res: { pierce: 0.1 } }, 'Off the Chemist. Smells like his lab.'),
    riot_helmet: G('head', 'Riot helmet', 160, { def: 5, agi: -2, res: { blunt: 0.2, pierce: 0.1 } }, 'Police issue. Don\'t ask.'),
    // torso
    hoodie: G('torso', 'Thick hoodie', 15, { def: 1, maxHp: 4 }, 'Your old reliable.'),
    track_jacket: G('torso', 'Track jacket', 40, { def: 1, agi: 2 }, 'Light. Easy to move in.'),
    leather_jacket: G('torso', 'Leather jacket', 75, { def: 3, res: { slash: 0.15 } }, 'Thick hide turns a blade.'),
    padded_vest: G('torso', 'Padded vest', 90, { def: 3, maxHp: 10, agi: -1, res: { blunt: 0.15 } }, 'Soaks up punches.'),
    stab_vest: G('torso', 'Stab vest', 170, { def: 4, agi: -1, res: { slash: 0.3, pierce: 0.15 } }, 'Better safe than sorry.'),
    kevlar: G('torso', 'Kevlar vest', 0, { def: 6, agi: -2, res: { pierce: 0.35, slash: 0.1 } }, 'Off the Fixer\'s security. Stops almost anything sharp.'),
    // legs
    jeans: G('legs', 'Heavy jeans', 15, { def: 1 }, 'Rough denim.'),
    cargo: G('legs', 'Cargo pants', 35, { def: 1, maxSp: 2 }, 'Pockets full of snacks.'),
    track_pants: G('legs', 'Track pants', 40, { agi: 2 }, 'Built for running.'),
    knee_pads: G('legs', 'Knee pads', 60, { def: 2, res: { blunt: 0.1 } }, 'Skater armour.'),
    armoured_trousers: G('legs', 'Armoured trousers', 150, { def: 4, agi: -1, res: { slash: 0.15 } }, 'Motorcycle gear, inserts and all.'),
    // hands
    fingerless: G('hands', 'Fingerless gloves', 18, { str: 1 }, 'Grip and style.'),
    hand_wraps: G('hands', 'Hand wraps', 30, { str: 1, crit: 4 }, 'Boxer tape. Your knuckles thank you.'),
    leather_gloves: G('hands', 'Leather gloves', 55, { str: 1, def: 1, res: { slash: 0.05 } }, 'Tough, quiet.'),
    tactical_gloves: G('hands', 'Tactical gloves', 120, { str: 2, def: 1, acc: 5 }, 'Reinforced knuckles, good grip.'),
    combat_gloves: G('hands', 'Combat gloves', 0, { str: 2, def: 1, acc: 3 }, 'A gift from Kaz, off Purrsec\'s shelf. Padded knuckles, reinforced seams: the same pair he wears.'),
    weighted_gloves: G('hands', 'Weighted gloves', 140, { str: 3, agi: -1 }, 'Sand in the knuckles. Illegal in most rings.'),
    // feet
    sneakers: G('feet', 'Sneakers', 15, { agi: 1 }, 'Quiet on wet concrete.'),
    skate_shoes: G('feet', 'Skate shoes', 45, { agi: 2, crit: 3 }, 'Flat soles, quick feet.'),
    running_shoes: G('feet', 'Running shoes', 70, { agi: 3 }, 'For when the fight goes wrong.'),
    combat_boots: G('feet', 'Combat boots', 80, { def: 2, kick: 0.25 }, 'Kicks hurt a lot more.'),
    steel_toes: G('feet', 'Steel-toe boots', 150, { def: 3, agi: -1, kick: 0.5 }, 'Kicks hurt so much more.'),
  };
  const SLOTS = [['weapon', 'Weapon'], ['head', 'Head'], ['torso', 'Torso'], ['legs', 'Legs'], ['hands', 'Hands'], ['feet', 'Feet']];

  // skills: active ones are moves in battle (under Skills), passive ones change your numbers.
  // Learned with skill points (1 per level). tier n needs the one before it in its branch and
  // a level; a branch with "any" needs any one of those.
  // Strikes use your weapon's main damage type (blunt bare-handed).
  const SKILLS = {
    heavy: { branch: 'Brawler', name: 'Heavy Blow', lvl: 1, sp: 4, pow: 1.9, acc: 72, stun: 20, pose: 'punch', txt: 'Everything you have, in one hit. Can daze.' },
    flurry: { branch: 'Brawler', name: 'Flurry', lvl: 3, req: 'heavy', sp: 5, pow: 0.55, acc: 84, hits: 3, pose: 'punch', txt: 'Three fast strikes.' },
    rush: { branch: 'Brawler', name: 'Justice Rush', lvl: 6, req: 'flurry', sp: 9, pow: 2.7, acc: 92, stun: 30, pose: 'special', txt: 'Your signature. Rarely misses.' },
    shove: { branch: 'Street Smarts', name: 'Shove', lvl: 1, sp: 1, pow: 0.4, acc: 92, knock: 50, type: 'blunt', pose: 'punch', txt: 'Knock them off balance. They may lose their turn.' },
    intimidate: { branch: 'Street Smarts', name: 'Intimidate', lvl: 3, req: 'shove', sp: 2, kind: 'intimidate', txt: 'Make a beaten enemy run. Bosses don\'t scare.' },
    sweep: { branch: 'Street Smarts', name: 'Leg Sweep', lvl: 5, req: 'intimidate', sp: 4, pow: 0.7, acc: 82, all: true, knock: 35, type: 'blunt', pose: 'kick', kick: true, txt: 'Kick every enemy\'s legs out. Can knock them down.' },
    blades: { branch: 'Weapons', name: 'Blade Training', lvl: 1, passive: { slash: 0.2, bleed: 15 }, txt: 'Slash damage +20%, bleeds more often.' },
    heavyhand: { branch: 'Weapons', name: 'Heavy Hands', lvl: 1, passive: { blunt: 0.2, daze: 10 }, txt: 'Blunt damage +20% (fists too), dazes more often.' },
    sharp: { branch: 'Weapons', name: 'Sharp Eye', lvl: 1, passive: { pierce: 0.2, crit: 5 }, txt: 'Pierce damage +20%, +5% crit.' },
    master: { branch: 'Weapons', name: 'Weapon Master', lvl: 4, any: ['blades', 'heavyhand', 'sharp'], passive: { acc: 10 }, txt: 'Every attack +10% accuracy.' },
    twin: { branch: 'Weapons', name: 'Twin Strike', lvl: 6, req: 'master', sp: 5, kind: 'twin', pose: 'punch', txt: 'Hit with every damage type your weapon has, back to back (twice with one type).' },
    skin: { branch: 'Survival', name: 'Thick Skin', lvl: 1, passive: { def: 2, maxHp: 12 }, txt: '+2 Guard, +12 max HP.' },
    last: { branch: 'Survival', name: 'Last Stand', lvl: 5, req: 'skin', passive: { last: 0.35 }, txt: 'Below 35% HP you hit 35% harder.' },
  };

  // the companions (up to two beside you): punch, kick and block like you, plus their own skills.
  // sheet: their sprite folder. faces: the HUD face out of a fight, in one, and when hurt
  const ALLIES = {
    sayu: { name: 'Sayu', sheet: 'aoife', skills: ['taunt', 'patch', 'streak'], faces: ['smile', 'stern', 'hurt'], role: 'Streetwise friend',
      tree: ['snap', 'lucky', 'feet', 'glow'],
      base: { maxHp: 22, maxSp: 6, str: 5, def: 2, agi: 8, vit: 3, ins: 3, wil: 4 },
      grow: { maxHp: 6, maxSp: 2, str: 1, def: 1, agi: 1 } }, // per level of the hero
    isabella: { name: 'Isabella', sheet: 'isabella', skills: ['blade', 'cover'], faces: ['calm', 'stern', 'angry'], splash: 'isabella', role: 'Exorcist', pr: 'kratos',
      tree: ['flash', 'edge', 'judgement', 'steel'],
      base: { maxHp: 36, maxSp: 10, str: 8, def: 3, agi: 9, vit: 2, ins: 3, wil: 3 },
      grow: { maxHp: 6, maxSp: 2, str: 1, def: 1, agi: 1 } },
    // Kaz: one huge oath skill he can barely afford, so he lives on items (kit: items work better in his hands)
    kaz: { name: 'Kaz', sheet: 'kaz', skills: ['void'], faces: ['calm', 'grin', 'shock'], splash: 'kazsplash', his: 'his', role: 'Exorcist', pr: 'apeiron', kit: 1.5,
      tree: ['onetwo', 'padded', 'steady'],
      base: { maxHp: 32, maxSp: 10, str: 7, def: 3, agi: 8, vit: 2, ins: 3, wil: 4 },
      grow: { maxHp: 6, maxSp: 2, str: 1, def: 1, agi: 1 } },
  };
  const ALLY_SKILLS = {
    // Kaz's: every last drop of SP in one blast of dark energy; he's spent for the rest of the fight
    void: { name: 'Void Burst', allSp: true, min: 10, all: true, sure: true, oath: true, pow: 0.14, pose: 'special', txt: 'Every last drop of his SP in one blast of dark energy. Hits every enemy, never misses, and spirits feel all of it. After that, he is spent for the rest of the fight: items and blocking only.' },
    onetwo: { branch: 'Street', name: 'One-Two', lvl: 1, sp: 3, pow: 0.6, acc: 92, hits: 2, type: 'blunt', pose: 'punch', txt: 'Two quick punches.' },
    padded: { branch: 'Kit', name: 'Padded Jacket', lvl: 1, passive: { def: 2, maxHp: 10 }, txt: '+2 Guard, +10 max HP.' },
    steady: { branch: 'Kit', name: 'Steady Hands', lvl: 3, req: 'padded', passive: { acc: 8, crit: 4 }, txt: '+8% accuracy, +4% crit.' },
    // Isabella's: she throws her sabre and it comes back (sure: never misses)
    blade: { name: 'Returning Blade', sp: 4, pow: 1.5, sure: true, throw: true, type: 'slash', pose: 'special', txt: 'She throws her sabre. It never misses, and it always comes back to her hand.' },
    cover: { name: 'Cover', sp: 2, kind: 'cover', self: true, pose: 'back', txt: 'She steps in front of you: enemies go after her this round, and she blocks.' },
    taunt: { name: 'Taunt', sp: 1, kind: 'taunt', self: true, pose: 'item', txt: 'Enemies go after her instead of you this round.' },
    patch: { name: 'Patch Up', sp: 3, kind: 'patch', self: true, heal: 1, pose: 'item', txt: 'Heals whichever of you is worse off back to full, and stops bleeding.' },
    // learned along the way: one point per level of the hero (a companion's own tree)
    flash: { branch: 'Sabre', name: 'Flash Cut', lvl: 1, sp: 5, pow: 0.7, acc: 92, hits: 2, type: 'slash', armed: true, pose: 'punch', txt: 'Two cuts too quick to follow.' },
    edge: { branch: 'Sabre', name: 'Consecrated Edge', lvl: 3, req: 'flash', passive: { slash: 0.2, crit: 5 }, txt: 'Slash damage +20%, +5% crit.' },
    judgement: { branch: 'Sabre', name: 'Judgement', lvl: 5, req: 'edge', sp: 9, pow: 2.6, acc: 95, type: 'slash', armed: true, pose: 'special', txt: 'One stroke, all of her training in it. Rarely misses.' },
    steel: { branch: 'Discipline', name: 'Steel Nerves', lvl: 1, passive: { def: 2, maxHp: 10 }, txt: '+2 Guard, +10 max HP.' },
    snap: { branch: 'Street', name: 'Snap Kick', lvl: 1, sp: 2, pow: 1.15, acc: 88, type: 'blunt', kick: true, stun: 15, pose: 'kick', txt: 'A fast kick to the knee. Can daze.' },
    lucky: { branch: 'Street', name: 'Lucky Break', lvl: 4, req: 'snap', passive: { crit: 8 }, txt: '+8% crit.' },
    feet: { branch: 'Grit', name: 'Light Feet', lvl: 1, passive: { agi: 2, acc: 5 }, txt: '+2 Agility, +5% accuracy.' },
    glow: { branch: 'Grit', name: 'Warm Light', lvl: 3, req: 'feet', passive: { maxHp: 10, def: 1 }, txt: '+10 max HP, +1 Guard.' },
    streak: { name: 'Blue Streak', sp: 6, pow: 0.75, acc: 88, all: true, type: 'blunt', pose: 'special', txt: 'Her signature. Hits every enemy.' },
  };

  const ITEMS = {
    bandage: { name: 'Bandage', price: 6, txt: 'Heal 20 HP and stop bleeding.', use: { hp: 20, cure: 'bleed' } },
    painkillers: { name: 'Painkillers', price: 15, txt: 'Heal 45 HP.', use: { hp: 45 } },
    energy: { name: 'Energy drink', price: 5, txt: 'Restore 8 SP.', use: { sp: 8 } },
    spray: { name: 'Pepper spray', price: 12, txt: 'Blind one enemy for 3 turns.', battle: true, use: { blind: 3 } },
    holy_water: { name: 'Holy water', price: 10, txt: '22 damage to a spirit, or to whatever is wearing a body. Does nothing to the living.', battle: true, use: { holy: 22 } },
    firecracker: { name: 'Firecracker', price: 14, txt: '12 damage to every enemy.', battle: true, use: { aoe: 12 } },
  };

  // a: attacks [name, power, accuracy, effect, weight]. Sprites: tools/build_enemies.py
  // res: how much of each damage type they take (1 = normal, below 1 = resists, above = weak)
  const E = (name, hp, atk, def, agi, xp, cash, a, extra = {}) => ({ name, hp, atk, def, agi, xp, cash, a, res: {}, ...extra });
  const ENEMIES = {
    street_thug: E('Street Thug', 22, 5, 1, 4, 8, [3, 10], [['Wild swing', 1, 80], ['Headbutt', 1.3, 65, 'stun', 1]]),
    gang_member: E('Hoodlum', 26, 6, 1, 5, 10, [5, 12], [['Staff smash', 1.2, 75], ['Jab', 0.8, 92]], { res: { slash: 1.25 } }),
    rioter: E('Rioter', 24, 6, 0, 6, 9, [2, 9], [['Broken bottle', 1.25, 70, 'bleed'], ['Brick toss', 1, 78]], { res: { blunt: 1.25, pierce: 0.85 } }),
    madman: E('Punk', 30, 7, 0, 3, 12, [0, 6], [['Spiked fist', 1.15, 72, 'bleed'], ['Frenzied flailing', 0.6, 85, 'double'], ['Unhinged scream', 0, 100, 'fear', 0.5]], { res: { slash: 0.75, blunt: 1.2 } }),
    gang_leader: E('The Biker', 75, 8, 3, 6, 50, [40, 60], [['Chain swing', 1.35, 85], ['Call the boys', 0, 100, 'summon:gang_member', 0.6], ['Boot stomp', 1.1, 80, 'stun', 0.6]], { boss: true, res: { slash: 0.7, blunt: 1.25 } }),
    club_brawler: E('Club Bouncer', 34, 8, 2, 5, 14, [6, 14], [['Haymaker', 1.4, 70], ['Grapple', 0.8, 85, 'stun']], { res: { blunt: 0.7, slash: 1.25 } }),
    debt_collector: E('Dealer', 30, 8, 2, 6, 14, [8, 18], [['Knife slash', 1.1, 85, 'bleed'], ['"Pay up."', 0, 90, 'steal', 0.6]], { res: { pierce: 1.2 } }),
    informant: E('Pickpocket', 22, 6, 1, 9, 13, [10, 20], [['Cheap shot', 1, 90], ['Sand in your eyes', 0, 80, 'blind', 0.6]], { coward: true }, { res: { pierce: 1.3, blunt: 0.85 } }),
    hacker: E('Hacker', 22, 5, 1, 8, 13, [8, 16], [['Taser', 0.9, 85, 'stun'], ['Doxxed you', 0, 90, 'weaken', 0.6]], { coward: true }, { res: { blunt: 1.3 } }),
    yakuza_enforcer: E('Yakuza Lieutenant', 100, 10, 4, 8, 85, [70, 90], [['Tanto slash', 1.2, 90, 'bleed'], ['Iai strike', 2, 60], ['Composure', 0, 100, 'heal', 0.4]], { boss: true, res: { slash: 0.7, pierce: 1.3 } }),
    private_security: E('Mercenary', 38, 9, 4, 5, 18, [8, 16], [['Rifle butt', 1.1, 85], ['Flashbang', 0, 80, 'blind', 0.6]], { res: { slash: 0.6, pierce: 0.8, blunt: 1.3 } }),
    fanatic_cultist: E('Cult Follower', 34, 9, 1, 6, 17, [2, 10], [['Ritual dagger', 1, 85, 'bleed'], ['Chant', 0, 100, 'rage', 0.5]], { res: { blunt: 1.3, pierce: 0.85 } }),
    hitman: E('Triad Enforcer', 36, 11, 3, 7, 22, [15, 30], [['Iron palm', 1, 88], ['Meat cleaver', 1.8, 60, 'bleed']], { res: { blunt: 0.8, slash: 1.2 } }),
    chemist: E('The Chemist', 115, 10, 3, 6, 110, [90, 120], [['Acid flask', 1.3, 80, 'bleed'], ['Toxic fumes', 0.7, 95, 'weaken'], ['Huffs something', 0, 100, 'heal', 0.4]], { boss: true, res: { slash: 1.3, blunt: 0.8 } }),
    corrupt_cop: E('Corrupt Cop', 44, 10, 5, 5, 24, [12, 25], [['Nightstick', 1.2, 85], ['Cuffs', 0.4, 75, 'stun']], { res: { pierce: 0.6, blunt: 1.25 } }),
    assassin: E('Gang Girl', 36, 12, 2, 11, 26, [15, 30], [['Butterfly knife', 0.7, 90, 'double'], ['Box cutter', 1.3, 70, 'bleed']], { res: { blunt: 1.25, slash: 0.85 } }),
    sniper: E('Sniper Operative', 30, 14, 2, 7, 25, [15, 30], [['Aimed shot', 2, 55, 'bleed'], ['Quick shot', 1, 75]], { res: { slash: 1.3, pierce: 0.8 } }),
    serial_killer: E('The Slasher', 145, 13, 4, 8, 150, [100, 140], [['Cleaver', 1.5, 80, 'bleed'], ['Giggles', 0, 100, 'fear', 0.5], ['Hack and hack', 0.75, 85, 'double']], { boss: true, res: { slash: 0.75, pierce: 1.3 } }),
    executive: E('Executive Fixer', 125, 9, 6, 5, 160, [200, 260], [['Golf club', 1.4, 82], ['Call security', 0, 100, 'summon:private_security', 0.6], ['Lawyer up', 0, 100, 'heal', 0.4]], { boss: true, res: { slash: 1.3, blunt: 0.85 } }),
    // the prologue: the big thug with the aura. First he can't be hurt; then, with Sayu, he can
    possessed: E('???', 400, 17, 9, 7, 0, [0, 0], [['Crushing grip', 1.5, 92], ['Backhand', 1.25, 96], ['Something whispers', 0, 100, 'fear', 0.3]], { boss: true, sprite: 'masked_boss', aura: true, res: { slash: 0.15, blunt: 0.15, pierce: 0.15 }, pr: 'kratos' }),
    possessed2: E('The Big One', 115, 12, 2, 5, 30, [25, 35], [['Crushing grip', 1.2, 80], ['Backhand', 0.9, 90], ['Something whispers', 0, 100, 'fear', 0.4]], { pr: 'kratos', boss: true, sprite: 'masked_boss', aura: true }),
    // Chapter 1, the Chainer Street site. spirit: the share of damage they take from anything
    // that isn't consecrated (fists, ordinary weapons). charge: a wind-up, then this blow next turn
    restless_worker: E('Restless Worker', 30, 7, 1, 5, 14, [0, 0], [['Cold grasp', 1, 88], ['Lunge', 1.3, 72], ['Wail', 0, 90, 'fear', 0.5]], { pr: 'apeiron', spirit: 0.25 }),
    possessed_worker: E('The Foreman', 175, 13, 3, 5, 70, [20, 30], [['Shovel swing', 1.3, 84, 'stun'], ['Grab and bite', 1, 88, 'bleed'], ['Raises the shovel', 0, 100, 'charge', 0.8], ['Dead man\'s groan', 0, 100, 'fear', 0.4]], { pr: 'kratos', boss: true, aura: true, spirit: 0.5, big: ['Overhead smash', 2.7, 97] }),
    // Chapter 2, the house on Hollin Road: the children (many), a woman and a man (once each)
    child_spirit: E('Child Spirit', 34, 10, 2, 7, 14, [0, 0], [['Cold little hands', 1, 90], ['Pulls your sleeve', 0.8, 92, 'stun', 0.6], ['Giggles in the dark', 0, 95, 'fear', 0.4]], { pr: 'apeiron', spirit: 0.25 }),
    wailing_woman: E('Wailing Woman', 110, 13, 3, 6, 50, [0, 0], [['Clawing grief', 1.2, 86, 'bleed'], ['Tears like ice', 0.9, 90, 'weaken', 0.7], ['Wail', 0, 95, 'fear', 0.5]], { pr: 'apeiron', spirit: 0.25 }),
    hanged_man: E('Hanged Man', 120, 14, 4, 5, 60, [0, 0], [['Heavy swing', 1.3, 82], ['Noose', 1, 86, 'stun', 0.8], ['The rope creaks', 0, 100, 'charge', 0.6]], { pr: 'kratos', spirit: 0.25, big: ['Drop', 2.4, 95] }),
    // the cellar under the backyard: a teran grown out of the dead (and the children's eidolons keep coming out of it)
    bloated_mass: E('Bloated Mass', 200, 14, 5, 3, 160, [0, 0], [['Crushing bulk', 1.3, 84], ['Bile', 0.8, 92, 'weaken', 0.8], ['Gurgling roar', 0, 95, 'fear', 0.5], ['Feeds', 0, 100, 'heal', 0.25], ['Heaves itself up', 0, 100, 'charge', 0.6], ['Something small crawls out of it', 0, 100, 'summon:child_spirit', 0.3]],
      { boss: true, spirit: 0.25, res: { slash: 1.25, blunt: 0.8 }, pr: 'metanoia', big: ['Collapse', 2.4, 95] }),
    // Chapter 3, the dive bar: a daemon who sets people on each other. Something blocks the view of her principle
    mv_daemon: E('Mindless Violence Daemon', 170, 12, 3, 9, 0, [0, 0], [['Backhand', 1.1, 90], ['Bottle to the head', 1.4, 78, 'stun', 0.7], ['Whispers what you fear', 0, 95, 'fear', 0.6], ['Bored sneer', 0.8, 92, 'weaken', 0.6]], { boss: true, small: true, hidePr: true }),
    mv_true: E('Mindless Violence Daemon', 260, 16, 6, 11, 320, [120, 160], [['Raking claws', 1.25, 88, 'bleed'], ['Tail lash', 1.1, 86, 'stun', 0.8], ['Four hands at once', 0.8, 88, 'double'], ['Screams your worst fear', 0, 100, 'fear', 0.5], ['Drinks in the violence', 0, 100, 'heal', 0.25], ['Her miasma swells', 0, 100, 'charge', 0.6]],
      { boss: true, hidePr: true, miasma: true, res: { slash: 0.9, blunt: 0.9, pierce: 0.9 }, big: ['Mindless frenzy', 2.6, 97] }),
    masked_boss: E('The Kingpin', 230, 15, 6, 9, 400, [300, 400], [['Crushing blow', 1.6, 80, 'stun'], ['Gold-chain lash', 0.8, 95, 'blind'], ['Rally', 0, 100, 'summon:assassin', 0.4], ['Slow stare', 0, 100, 'fear', 0.4]], { boss: true, res: { blunt: 0.7, slash: 0.85, pierce: 1.3 } }),
  };

  // the damage type of each enemy attack the player takes (everything else is blunt)
  const ATK_TYPE = {
    'Knife slash': 'slash', 'Tanto slash': 'slash', 'Iai strike': 'slash', 'Ritual dagger': 'pierce', 'Meat cleaver': 'slash',
    'Butterfly knife': 'slash', 'Box cutter': 'slash', 'Aimed shot': 'pierce', 'Quick shot': 'pierce', 'Cleaver': 'slash',
    'Hack and hack': 'slash', 'Clawing grief': 'slash', 'Bile': 'pierce', 'Broken bottle': 'slash', 'Spiked fist': 'pierce', 'Acid flask': 'slash', 'Taser': 'pierce', 'Grab and bite': 'pierce',
  };

  // what can drop after a fight, by district (bosses drop their own thing)
  const LOOT = [
    ['club', 'knuckles', 'beanie', 'hoodie', 'jeans', 'sneakers', 'fingerless', 'sling'],
    ['hunting_knife', 'nail_bat', 'balaclava', 'track_jacket', 'track_pants', 'hand_wraps', 'skate_shoes', 'throwing_knife'],
    ['dagger', 'whip', 'bike_helmet', 'leather_jacket', 'cargo', 'leather_gloves', 'combat_boots', 'spear', 'mace'],
    ['kunai', 'sabre', 'hockey_mask', 'padded_vest', 'knee_pads', 'running_shoes', 'bow', 'broadsword'],
    ['crossbow', 'axe', 'riot_helmet', 'stab_vest', 'armoured_trousers', 'tactical_gloves', 'steel_toes', 'sledgehammer'],
  ];
  const BOSS_LOOT = { gang_leader: 'chain', yakuza_enforcer: 'katana', chemist: 'gas_mask', serial_killer: 'axe', executive: 'kevlar' };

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

  // ---- principles: every eidolon, teran and daemon has one, and an exorcist gets one with their oath.
  // A ring where each beats the next two: Harmonia > Kratos > Genesis > Gnosis > Apeiron > Metanoia >
  // Harmonia. So each is strong against two, weak against two, and even with the one opposite (and itself).
  const PRINCIPLES = {
    genesis: { name: 'Genesis', color: '#4caf3a', sign: 'tree', txt: 'Growth and life: mostly healing and strengthening.' },
    gnosis: { name: 'Gnosis', color: '#9b5ad6', sign: 'eye', txt: 'Sight and knowing: illusions, and seeing strengths and weaknesses.' },
    kratos: { name: 'Kratos', color: '#e0403a', sign: 'sword', txt: 'Strength and war: mostly attacks, and the arts of battle.' },
    metanoia: { name: 'Metanoia', color: '#f08a24', sign: 'butterfly', txt: 'Change: turning one thing into another.' },
    harmonia: { name: 'Harmonia', color: '#f2c230', sign: 'star', txt: 'Order and balance: protection, and strengthening.' },
    apeiron: { name: 'Apeiron', color: '#2f7fd8', sign: 'ring', txt: 'The boundless: crossing distance, and the space between places.' },
  };
  const RING = ['harmonia', 'kratos', 'genesis', 'gnosis', 'apeiron', 'metanoia'];
  const BEATS = Object.fromEntries(RING.map((p, i) => [p, [RING[(i + 1) % 6], RING[(i + 2) % 6]]]));
  const P_STRONG = 1.5, P_WEAK = 0.6;
  // the six attributes, one per principle. str / def / agi keep their old keys in saves
  const ATTRS = [
    ['str', 'Might', 'kratos', 'Damage on every physical hit.'],
    ['def', 'Guard', 'harmonia', 'Less damage taken, stronger blocks, and a chance to shrug off bleeding.'],
    ['vit', 'Vitality', 'genesis', '+4 max HP a point, and more HP back from every heal you receive.'],
    ['ins', 'Insight', 'gnosis', 'Accuracy and crits, and a chance to learn an enemy\'s weak spots with every hit.'],
    ['agi', 'Agility', 'apeiron', 'Landing hits, dodging them, and getting away.'],
    ['wil', 'Will', 'metanoia', '+2 max SP a point, stronger oath skills and holy water, and a chance to shake off stuns.'],
  ];
  const PR_ATTR = Object.fromEntries(ATTRS.map(([k, , pr]) => [pr, k]));
  const OATH_BONUS = 2, WEAPON_BONUS = 1; // an exorcist's principle, and a principle weapon's
  // how hard an attack of principle a lands on something of principle d
  const principleMul = (a, d) => (!a || !d ? 1 : BEATS[a].includes(d) ? P_STRONG : BEATS[d].includes(a) ? P_WEAK : 1);
  const weakTo = (p) => RING.filter((q) => BEATS[q].includes(p));

  // what he does for a living (picked when the game starts): +2 to one attribute
  const JOBS = {
    docks: { name: 'Dock loader', attr: 'str', txt: 'Night shifts hauling crates off the barges on the Vell. Paid by the container, not by the hour.',
      walk: 'Another night shift at the docks: twelve hours of crates, diesel and river fog. Your shoulders feel like they belong to somebody else.' },
    watch: { name: 'Night watchman', attr: 'def', txt: 'Security at a multi-storey car park. A torch, a radio, and eight hours of standing your ground in the cold.',
      walk: 'Another shift watching the car park on Harrow Street. Eight hours of empty levels, flickering lights, and a radio nobody answers.' },
    diner: { name: 'Line cook', attr: 'vit', txt: 'Doubles on the grill of a 24-hour diner. Burns, cuts, grease, and no sitting down. Ever.',
      walk: 'Another double at the all-night diner on Mercer Street. You smell like the fryer, and your feet have stopped complaining. That\'s worse.' },
    repair: { name: 'Repair tech', attr: 'ins', txt: 'Fixing phones and laptops behind the counter of a pawn shop. Tiny screws, and noticing what everyone else misses.',
      walk: 'Another late one at the pawn shop\'s repair counter. Six cracked screens and a laptop somebody poured soup into. You can still see tiny screws when you blink.' },
    courier: { name: 'Bike courier', attr: 'agi', txt: 'Takeaway deliveries through the rain on a second-hand bike. Fast, or no tip.',
      walk: 'Another night of deliveries through the rain. Somebody stole your bike outside the last drop-off, so it\'s the long way home, on foot. Three stars from a man who got his noodles in eleven minutes.' },
    care: { name: 'Care home aide', attr: 'wil', txt: 'Night shifts at a care home for the elderly. Patience, and staying calm when nobody else can.',
      walk: 'Another night shift at the Oakfield care home. Mrs. Pell asked for her husband again. You told her he\'s on his way. You always do.' },
  };
  // the oath skills: one attack and one support move for each principle (the hero's, once he swears).
  // oathbuff: buff = statuses on whoever it covers (both: the whole party), heal = share of max HP, cleanse = statuses cleared
  const OATH_SKILLS = {
    kratos: [
      { id: 'verdict', name: 'Iron Verdict', sp: 6, pow: 2.4, acc: 95, oath: true, pose: 'special', txt: 'One blow with the weight of a war behind it.' },
      { id: 'hymn', name: 'War Hymn', sp: 5, self: true, kind: 'oathbuff', both: true, buff: { fury: 3 }, pose: 'special', say: 'A war hymn rings out of nowhere. Your blood runs hot.', txt: 'The whole party hits 50% harder for 3 rounds.' },
    ],
    harmonia: [
      { id: 'star', name: 'Judgement Star', sp: 6, pow: 2.0, sure: true, stun: 45, oath: true, pose: 'special', txt: 'A falling star of perfect order. Never misses, often dazes.' },
      { id: 'aegis', name: 'Aegis', sp: 5, self: true, kind: 'oathbuff', both: true, buff: { aegis: 3 }, pose: 'special', say: 'A golden shield folds out of the air over all of you.', txt: 'A shield of light over the whole party: 60% less damage for 3 rounds.' },
    ],
    genesis: [
      { id: 'thorns', name: 'Thornburst', sp: 6, pow: 1.9, acc: 95, bleedFx: true, oath: true, pose: 'special', txt: 'Thorns burst up through the floor. Always makes them bleed.' },
      { id: 'bloom', name: 'Bloom', sp: 6, self: true, kind: 'oathbuff', both: true, heal: 0.45, cleanse: ['bleed'], pose: 'special', say: 'Green light blooms around all of you, warm as spring.', txt: 'Heals the whole party by 45% of max HP and stops bleeding.' },
    ],
    gnosis: [
      { id: 'lance', name: 'Truth Lance', sp: 6, pow: 1.6, sure: true, critAlways: true, oath: true, pose: 'special', txt: 'You see exactly where it hurts. Never misses, always a critical hit.' },
      { id: 'mirage', name: 'Mirage', sp: 5, self: true, kind: 'oathbuff', both: true, buff: { mirage: 3 }, pose: 'special', say: 'Three of you. Three of everyone. Which ones are real?', txt: 'Illusions of the whole party: enemies miss far more often for 3 rounds.' },
    ],
    apeiron: [
      { id: 'blink', name: 'Blink Strike', sp: 6, pow: 0.85, hits: 3, sure: true, oath: true, pose: 'special', txt: 'Three hits from three places at once. Never misses.' },
      { id: 'between', name: 'Step Between', sp: 5, self: true, kind: 'oathbuff', both: true, buff: { phase: 1 }, pose: 'special', say: 'You all slip into the space between places.', txt: 'The whole party slips out of reach: nothing touches any of you this round.' },
    ],
    metanoia: [
      { id: 'turn', name: 'Turnabout', sp: 6, pow: 1.4, rage: 2.2, acc: 95, oath: true, pose: 'special', txt: 'Turns your wounds into force: the more hurt you are, the harder it hits (up to about triple).' },
      { id: 'transmute', name: 'Transmute', sp: 5, self: true, kind: 'oathbuff', both: true, heal: 0.25, cleanse: ['bleed', 'fear', 'weaken', 'blind', 'stun'], buff: { fury: 2 }, pose: 'special', say: 'Pain turns into something else: heat, and nerve.', txt: 'Pain into strength: heals the whole party 25%, clears every bad status, and everyone hits 50% harder for 2 rounds.' },
    ],
  };

  const RANKS = [[0, 'Nobody'], [8, 'Rumour'], [25, 'Street Myth'], [60, 'Urban Legend'], [120, 'The Vigilante']];

  return { CHAR, TYPES, BASIC, WEAPONS, SWEEP, GEAR, SLOTS, SKILLS, ALLIES, ALLY_SKILLS, ITEMS, ENEMIES, ATK_TYPE, LOOT, BOSS_LOOT, DISTRICTS, EVENTS, RANKS, PRINCIPLES, RING, BEATS, principleMul, weakTo, ATTRS, PR_ATTR, OATH_BONUS, WEAPON_BONUS, JOBS, OATH_SKILLS };
})();
