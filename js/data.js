// Game data: character options, moves, items, enemies, districts.
window.DX = window.DX || {};
DX.data = (() => {

  // ---------------------------------------------------------------- damage types
  // slash: can make them bleed. blunt: can daze them. pierce: goes through half their DEF
  // and crits more. Infernal creatures take more or less from each (ENEMIES[..].res); people take
  // them all the same, bar what their gear resists (GEAR[..].res)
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
  // or shot (no swing). price: what it's worth (Purrsec pays 40% of it for one you don't want; none: a keepsake, not for sale).
  const W = (name, atk, hits, extra = {}) => ({ name, atk, hits, price: 0, ...extra });
  const WEAPONS = {
    knuckles: W('Brass knuckles', 3, [['blunt', 'Knuckle punch', 1, 95]], { price: 35, txt: 'Your punch, with metal in it.' }),
    switchblade: W('Switchblade', 3, [['slash', 'Slash', 1, 92], ['pierce', 'Stab', 0.95, 88]], { price: 60, crit: 5, txt: 'Small, quick, nasty. Slash or stab.' }),
    hunting_knife: W('Hunting knife', 5, [['slash', 'Saw cut', 1.05, 90], ['pierce', 'Stab', 1, 88]], { price: 110, txt: 'Serrated edge, solid point.' }),
    dagger: W('Dagger', 5, [['pierce', 'Thrust', 1.05, 92], ['slash', 'Cut', 0.9, 92]], { price: 100, crit: 8, txt: 'Made for finding the gaps.' }),
    club: W('Wooden club', 6, [['blunt', 'Smash', 1, 88]], { price: 45, txt: 'Heavy wood. Honest work.' }),
    nail_bat: W('Nail bat', 9, [['blunt', 'Smash', 1, 86], ['pierce', 'Nail rake', 0.8, 90]], { price: 90, txt: 'A bat someone put a lot of thought into.' }),
    sling: W('Sling', 4, [['blunt', 'Sling stone', 1, 84]], { price: 40, agi: 1, txt: 'A stone at speed. Never runs out of ammo.' }),
    throwing_knife: W('Throwing knives', 5, [['pierce', 'Throw', 1, 90]], { price: 115, agi: 1, crit: 6, txt: 'Balanced to fly straight.' }),
    whip: W('Bullwhip', 6, [['slash', 'Lash', 1, 88]], { price: 120, agi: 1, sweep: true, txt: 'Reaches everyone. Lashes hit all enemies.' }),
    kunai: W('Kunai', 6, [['pierce', 'Stab', 1, 92], ['pierce', 'Throw', 0.9, 95]], { price: 120, crit: 8, txt: 'Stab up close or throw it.' }),
    mace: W('Spiked mace', 15, [['blunt', 'Crush', 1, 82], ['pierce', 'Spike', 0.85, 86]], { price: 190, agi: -1, txt: 'Spikes on a heavy head.' }),
    // exorcists' steel: consecrated, so it cuts spirits (holy)
    blessed_knife: W('Blessed knife', 4, [['slash', 'Slash', 1, 92], ['pierce', 'Stab', 0.95, 88]], { holy: true, pr: 'apeiron', sprite: 'dagger', crit: 5, txt: 'Isabella\'s spare. Consecrated steel, blessed in Apeiron: it cuts what shouldn\'t be there.' }),
    // Isabella's sword, and only hers (ALLIES.isabella.bound). A second one comes when she calls it
    colada: W('Colada', 12, [['slash', 'Slash', 1, 92], ['pierce', 'Thrust', 0.9, 90]], { holy: true, pr: 'kratos', own: 'isabella', txt: 'Isabella\'s. Old, gold-hilted, ringed, and not alone: a second one comes when she calls it. It never leaves her hand.' }),
    sabre: W('Sabre', 12, [['slash', 'Slash', 1, 90]], { price: 240, txt: 'A curved blade for long, clean cuts.' }),
    chain: W('Chain flail', 19, [['blunt', 'Swing', 1, 84]], { price: 200, agi: -1, sweep: true, txt: 'A steel ball on a chain. Swings can hit everyone.' }),
    spear: W('Spear', 12, [['pierce', 'Thrust', 1, 90], ['slash', 'Sweep', 0.75, 86]], { price: 260, sweep: true, txt: 'Reach. Thrust one, or sweep them all.' }),
    bow: W('Hunting bow', 12, [['pierce', 'Shoot', 1.05, 88]], { price: 270, crit: 6, txt: 'Silent and deadly at range.' }),
    axe: W('Battle axe', 17, [['slash', 'Cleave', 1, 80], ['blunt', 'Haft smash', 0.75, 88]], { price: 300, agi: -2, txt: 'Cleave, or ram them with the haft.' }),
    crossbow: W('Crossbow', 15, [['pierce', 'Bolt', 1.1, 90]], { price: 340, agi: -1, crit: 6, txt: 'Slow to load, brutal on impact.' }),
    sledgehammer: W('Sledgehammer', 24, [['blunt', 'Pulverise', 1.1, 76]], { price: 320, agi: -2, stun: 15, txt: 'Slow. Then very fast. Then silence.' }),
    broadsword: W('Broadsword', 14, [['slash', 'Slash', 1, 88], ['pierce', 'Thrust', 0.95, 88]], { price: 400, txt: 'An old blade from a collector\'s wall.' }),
    machete: W('Bloodied machete', 7, [['slash', 'Hack', 1.05, 88]], { price: 60, sprite: 'hunting_knife', txt: 'From the house on Hollin Road. Old blood, dried black on the blade. Ordinary steel: spirits barely feel it.' }),
    // Purrsec's: consecrated, with a principle worked in, off the dark web (dealer: her price; nobody else sells them)
    warded_knuckles: W('Warded knuckles', 5, [['blunt', 'Knuckle punch', 1, 95]], { holy: true, pr: 'harmonia', sprite: 'knuckles', def: 1, dealer: 110, txt: 'Brass, engraved with a Harmonia ward on every knuckle. Consecrated: spirits feel it. Strong against Kratos and Genesis.' }),
    gnosis_kunai: W('Gnosis kunai', 5, [['pierce', 'Stab', 0.97, 92], ['pierce', 'Throw', 0.9, 95]], { holy: true, pr: 'gnosis', sprite: 'kunai', crit: 4, dealer: 170, txt: 'A Gnosis eye etched in the blade: it finds the weak spot for you. Consecrated. Strong against Apeiron and Metanoia, like most eidolons around here.' }),
    metanoia_whip: W('Metanoia lash', 5, [['slash', 'Lash', 0.9, 88]], { holy: true, pr: 'metanoia', sprite: 'whip', agi: 1, sweep: true, dealer: 220, txt: 'A bullwhip braided around a Metanoia charm. Consecrated, and it reaches everyone. Strong against Harmonia and Kratos.' }),
    // Kaz's: a nail bat with a Genesis seal in the grain (he's Apeiron; the bat isn't)
    thorn_bat: W('Thornwood bat', 7, [['blunt', 'Smash', 1, 88], ['pierce', 'Thorn rake', 0.8, 90]], { holy: true, pr: 'genesis', sprite: 'nail_bat', txt: 'Kaz\'s. A nail bat with a Genesis seal burned into the grain. Consecrated. The nails grew there, he swears, and they grow back. Strong against Gnosis and Apeiron.' }),
    // Winnie's warhammer: strong for now, and she can swap it for better (not bound to her)
    witchbreaker: W('Witchbreaker', 12, [['blunt', 'Bonk', 1, 84]], { holy: true, pr: 'gnosis', stun: 15, agi: -1, txt: 'Winnie\'s warhammer. A blackened iron head bound in brass, a brass cross on each face, and a red rag tied under it "for style". Consecrated in Gnosis. Strong against Apeiron and Metanoia.' }),
    // Purrsec's better stock, from chapter 3 (late: only once you're sworn). Dearer, and stronger
    grim_sabre: W('Grim sabre', 12, [['slash', 'Slash', 0.9, 90], ['pierce', 'Thrust', 0.82, 90]], { holy: true, pr: 'kratos', sprite: 'sabre', dealer: 450, late: true, txt: 'A black-hilted sabre with a Kratos seal on the guard. Consecrated. Strong against Genesis and Gnosis.' }),
    yew_bow: W('Yew longbow', 11, [['pierce', 'Shoot', 1.05, 90]], { holy: true, pr: 'genesis', sprite: 'bow', crit: 6, dealer: 340, late: true, txt: 'Churchyard yew, strung with Genesis-blessed gut. Consecrated. Strong against Gnosis and Apeiron.' }),
    bell_mace: W('Bell-iron mace', 14, [['blunt', 'Toll', 1, 88], ['pierce', 'Spike', 0.85, 88]], { holy: true, pr: 'harmonia', sprite: 'mace', def: 1, dealer: 360, late: true, txt: 'Cast from a melted church bell, Harmonia ward and all. It rings when it lands. Consecrated. Strong against Kratos and Genesis.' }),
    pilgrim_spear: W('Pilgrim\'s spear', 9, [['pierce', 'Thrust', 0.94, 90], ['slash', 'Sweep', 0.7, 88]], { holy: true, pr: 'apeiron', sprite: 'spear', sweep: true, dealer: 430, late: true, txt: 'A walking staff with an Apeiron blade on the end. Thrust one, or sweep them all. Consecrated. Strong against Metanoia and Harmonia.' }),
    penitent_chain: W('Penitent\'s flail', 15, [['blunt', 'Swing', 1, 86]], { holy: true, pr: 'metanoia', sprite: 'chain', sweep: true, dealer: 390, late: true, txt: 'A rosary of iron beads on a chain, Metanoia-blessed. Swings can hit everyone. Consecrated. Strong against Harmonia and Kratos.' }),
    glass_crossbow: W('Rose-window crossbow', 15, [['pierce', 'Bolt', 1.05, 90]], { holy: true, pr: 'gnosis', sprite: 'crossbow', crit: 8, agi: -1, dealer: 480, late: true, txt: 'Bolts tipped with coloured church glass, every one a Gnosis eye. Consecrated. Strong against Apeiron and Metanoia.' }),
    // Purrsec's best (tools/build_weapons.py, the second sheet): in stock once the Infant Revenant is down (rev).
    // All consecrated, each in one principle; the description ends with what it's strong against
    ...((N) => ({
      // Harmonia
      gilt_knuckles: N('Gilded knuckles', 20, [['blunt', 'Knuckle punch', 1.05, 96]], 'harmonia', 520, { def: 1, crit: 6 }, 'Brass knuckles chased with gold leaf and a Harmonia ward on the palm bar. Worn over the fist.'),
      bolas: N('Bolas', 21, [['blunt', 'Tangle', 1, 88]], 'harmonia', 560, { agi: 1, stun: 20 }, 'Two iron weights on a plaited cord. Thrown low, they wrap round legs and bring the thing down.'),
      quarterstaff: N('Ash quarterstaff', 22, [['blunt', 'Strike', 1, 92], ['blunt', 'Sweep', 0.7, 88]], 'harmonia', 620, { def: 2, agi: 1, sweep: true }, 'Six feet of brass-capped ash. Strike one, or sweep the floor out from under all of them. Good for guarding, too.'),
      flanged_mace: N('Flanged mace', 27, [['blunt', 'Crush', 1.05, 86], ['pierce', 'Flange', 0.85, 88]], 'harmonia', 960, { def: 2, agi: -1 }, 'A gilt-flanged head on a leather grip, the kind a bishop\'s guard carried. Heavy, and it holds a line.'),
      // Kratos
      saw_cleaver: N('Saw-backed cleaver', 14, [['slash', 'Hack', 1.1, 86]], 'kratos', 720, { crit: 6 }, 'A butcher\'s cleaver with teeth filed into the spine. Ugly work, and it bleeds them.'),
      crusader_sword: N('Crusader\'s longsword', 20, [['slash', 'Slash', 1.1, 90], ['pierce', 'Thrust', 0.95, 90]], 'kratos', 1250, { def: 1 }, 'A cross-hilted longsword with a red cloth knotted under the guard. Older than the city, she says. She might be right.'),
      arbalest: N('Arbalest', 26, [['pierce', 'Heavy bolt', 1.15, 90]], 'kratos', 1120, { crit: 8, agi: -2 }, 'A siege crossbow cut down to carry. Wound by a crank, and every bolt goes through whatever it meets.'),
      chapel_maul: N('Chapel maul', 31, [['blunt', 'Pulverise', 1.15, 84]], 'kratos', 1200, { stun: 20, agi: -2 }, 'A stone-faced warhammer with a cross cut into the head and a red rag on the haft. Slow, then very final.'),
      // Genesis
      slingshot: N('Brass slingshot', 17, [['blunt', 'Shot', 1, 92]], 'genesis', 500, { agi: 2, crit: 4 }, 'A forked brass frame and blessed lead shot. Light, fast, and it never runs dry.'),
      bound_club: N('Iron-bound club', 20, [['blunt', 'Smash', 1.05, 88]], 'genesis', 600, { def: 1, stun: 10 }, 'Blackthorn wrapped in iron bands and wire, with a few thorns left in for luck.'),
      braided_whip: N('Braided whip', 18, [['slash', 'Lash', 1, 90]], 'genesis', 890, { agi: 1, sweep: true }, 'Twelve feet of plaited leather with a red tassel at the grip. Reaches everyone: lashes hit all enemies.'),
      shrine_blade: N('Shrine blade', 15, [['slash', 'Draw cut', 0.94, 92], ['pierce', 'Thrust', 0.83, 92]], 'genesis', 980, { crit: 8, agi: 1 }, 'A straight short sword with a red tassel on the pommel, from a shrine that closed. Quick out of the scabbard.'),
      recurve: N('Recurve bow', 20, [['pierce', 'Shoot', 1.1, 92]], 'genesis', 900, { crit: 8 }, 'Horn and brass, strung tight, with a red cloth on the grip. Flies further and harder than any yew.'),
      // Gnosis
      rondel: N('Gilded rondel', 14, [['pierce', 'Thrust', 0.98, 94], ['slash', 'Cut', 0.84, 92]], 'gnosis', 700, { crit: 10 }, 'A knight\'s dagger with a gilt guard, made for the gap in the armour. It finds the gap in other things, too.'),
      seal_kunai: N('Sealed kunai', 14, [['pierce', 'Stab', 1, 94], ['pierce', 'Throw', 0.95, 96]], 'gnosis', 640, { crit: 10, agi: 1 }, 'A heavier kunai with a seal wound round the grip. Stab up close, or throw it: it comes back to the hand.'),
      shuriken: N('Shuriken', 15, [['pierce', 'Throw', 1, 94], ['pierce', 'Scatter', 0.65, 90]], 'gnosis', 780, { crit: 8, agi: 2, sweep: true }, 'A stack of steel stars, each with a Gnosis eye at its centre. Throw one, or scatter them at everyone.'),
      rapier: N('Rapier', 21, [['pierce', 'Lunge', 1.1, 94]], 'gnosis', 1050, { crit: 12, agi: 1, acc: 4 }, 'A swept brass hilt and a long, thin blade. One point, very precisely placed.'),
      // Apeiron
      kusarigama: N('Kusarigama', 17, [['slash', 'Sickle', 1.05, 90], ['blunt', 'Chain', 0.75, 88]], 'apeiron', 850, { sweep: true }, 'A sickle on a weighted chain. Cut one, or whirl the chain through all of them.'),
      javelin: N('Javelin', 18, [['pierce', 'Throw', 1.1, 90], ['pierce', 'Thrust', 0.95, 90]], 'apeiron', 860, { crit: 6 }, 'A short spear with a red pennant under the head. Throw it, or keep it and stab.'),
      shamshir: N('Shamshir', 17, [['slash', 'Slash', 1.05, 92]], 'apeiron', 1000, { crit: 10, agi: 1 }, 'A deep-curved blade with a jewelled pommel. Made for long cuts from the saddle; works fine on foot.'),
      halberd: N('Halberd', 22, [['slash', 'Cleave', 1.05, 84], ['pierce', 'Sweep', 0.75, 86]], 'apeiron', 1160, { agi: -2, sweep: true }, 'An axe, a spike and a hook on a long haft. Cleave one, or sweep them all back.'),
      // Metanoia
      bowie: N('Bowie knife', 15, [['slash', 'Saw cut', 0.94, 90], ['pierce', 'Stab', 0.9, 90]], 'metanoia', 860, { crit: 4 }, 'A big serrated knife with a brass guard. Saw or stab.'),
      karambit: N('Karambit', 14, [['slash', 'Hook', 1.05, 94]], 'metanoia', 840, { crit: 10, agi: 1 }, 'A claw-curved blade with a ring for the finger. Fast, close, and it doesn\'t let go.'),
      studded_cudgel: N('Studded cudgel', 20, [['blunt', 'Smash', 1.05, 86], ['pierce', 'Stud rake', 0.85, 90]], 'metanoia', 680, { stun: 10 }, 'An oak cudgel studded with iron. Simple, honest, and very hard.'),
      morning_star: N('Morning star', 24, [['blunt', 'Crush', 1.1, 84], ['pierce', 'Spike', 0.9, 86]], 'metanoia', 1080, { agi: -1, stun: 10 }, 'A spiked iron ball on a short haft. It lands like a bell and leaves holes.'),
    }))((name, atk, hits, pr, dealer, extra, txt) => {
      // the ring, in order: each beats the next two
      const NAME = { harmonia: 'Harmonia', kratos: 'Kratos', genesis: 'Genesis', gnosis: 'Gnosis', apeiron: 'Apeiron', metanoia: 'Metanoia' }, ring = Object.keys(NAME), i = ring.indexOf(pr);
      return W(name, atk, hits, { holy: true, pr, dealer, rev: true, ...extra, txt: `${txt} Consecrated in ${NAME[pr]}. Strong against ${NAME[ring[(i + 1) % 6]]} and ${NAME[ring[(i + 2) % 6]]}.` });
    }),
    // the companions' own: not for sale
    grenkov_cane: W('Blackthorn cane', 8, [['blunt', 'Rap', 1, 92]], { holy: true, pr: 'harmonia', sprite: 'club', def: 1, txt: 'Mr. Grenkov\'s walking stick. Older than he is, and blessed more often.' }),
    blanche_scalpel: W('Silver scalpel', 6, [['pierce', 'Incision', 1, 95], ['slash', 'Cut', 0.9, 94]], { holy: true, pr: 'genesis', sprite: 'dagger', crit: 8, txt: 'Blanche\'s. Sterile, sharp, and blessed by a bishop who owed her a favour.' }),
    katana: W('Katana', 16, [['slash', 'Iai cut', 1.05, 92], ['pierce', 'Thrust', 0.9, 92]], { price: 460, crit: 8, txt: 'Somebody\'s grandfather\'s, once. Perfectly balanced.' }),
  };
  // weapon attacks that hit everyone (whip, chain, the spear's sweep)
  const SWEEP = { 'Lash': 0.7, 'Swing': 0.7, 'Sweep': 1, 'Scatter': 1, 'Chain': 1 };

  // equipment, no sprites. def / str / agi / maxHp / maxSp / crit / acc bonuses, res: share of
  // that damage type blocked, kick: bonus to kicks
  const G = (slot, name, price, stats, txt) => ({ slot, name, price, ...stats, txt });
  const GEAR = {
    // head
    beanie: G('head', 'Beanie', 12, { def: 1 }, 'Warm. Hides your face a little.'),
    balaclava: G('head', 'Balaclava', 30, { agi: 1, crit: 4 }, 'Nobody knows who you are.'),
    bike_helmet: G('head', 'Bike helmet', 45, { def: 3, agi: -1, res: { blunt: 0.1 } }, 'Ugly, but your skull stays inside it.'),
    hockey_mask: G('head', 'Hockey mask', 70, { def: 2, maxSp: 3, res: { blunt: 0.1 } }, 'Scary. Some of them hesitate.'),
    gas_mask: G('head', 'Gas mask', 80, { def: 3, maxHp: 14, res: { pierce: 0.1 } }, 'Army surplus. Smells of rubber and bad decisions.'),
    riot_helmet: G('head', 'Riot helmet', 180, { def: 6, agi: -1, res: { blunt: 0.15, pierce: 0.1 } }, 'Police issue. Don\'t ask.'),
    // torso
    hoodie: G('torso', 'Thick hoodie', 15, { def: 1, maxHp: 4 }, 'Thick cotton, deep pockets.'),
    track_jacket: G('torso', 'Track jacket', 45, { def: 1, agi: 1 }, 'Light. Easy to move in.'),
    leather_jacket: G('torso', 'Leather jacket', 75, { def: 4, res: { slash: 0.2 } }, 'Thick hide turns a blade.'),
    padded_vest: G('torso', 'Padded vest', 90, { def: 3, maxHp: 10, agi: -1, res: { blunt: 0.1 } }, 'Soaks up punches.'),
    stab_vest: G('torso', 'Stab vest', 170, { def: 7, res: { slash: 0.3, pierce: 0.15 } }, 'Better safe than sorry.'),
    kevlar: G('torso', 'Kevlar vest', 260, { def: 9, res: { pierce: 0.35, slash: 0.2, blunt: 0.04 } }, 'Ex-security, one careful owner. Stops almost anything sharp.'),
    // legs
    jeans: G('legs', 'Heavy jeans', 15, { def: 1 }, 'Rough denim.'),
    cargo: G('legs', 'Cargo pants', 35, { def: 1, maxSp: 3 }, 'Pockets full of snacks.'),
    track_pants: G('legs', 'Track pants', 75, { agi: 2 }, 'Built for running.'),
    knee_pads: G('legs', 'Knee pads', 60, { def: 3, res: { blunt: 0.08 } }, 'Skater armour.'),
    armoured_trousers: G('legs', 'Armoured trousers', 150, { def: 5, res: { slash: 0.2, blunt: 0.08 } }, 'Motorcycle gear, inserts and all.'),
    // hands
    fingerless: G('hands', 'Fingerless gloves', 18, { str: 1 }, 'Grip and style.'),
    hand_wraps: G('hands', 'Hand wraps', 30, { str: 1, crit: 4 }, 'Boxer tape. Your knuckles thank you.'),
    leather_gloves: G('hands', 'Leather gloves', 55, { str: 1, def: 2, res: { slash: 0.05 } }, 'Tough, quiet.'),
    tactical_gloves: G('hands', 'Tactical gloves', 120, { str: 2, def: 2, acc: 5 }, 'Reinforced knuckles, good grip.'),
    combat_gloves: G('hands', 'Combat gloves', 0, { str: 2, def: 1, acc: 3 }, 'A gift from Kaz, off Purrsec\'s shelf. Padded knuckles, reinforced seams: the same pair he wears.'),
    // Purrsec's warded set (chapter 3 on): consecrated thread in every seam
    warded_hood: G('head', 'Warded hood', 200, { def: 5, maxSp: 5, res: { blunt: 0.07, pierce: 0.1 } }, 'Purrsec\'s: a hood lined with warded thread. Keeps the rain and the whispers out.'),
    warded_coat: G('torso', 'Warded coat', 290, { def: 7, maxHp: 14, res: { slash: 0.2, pierce: 0.15 } }, 'Purrsec\'s: a long coat with ward-stitched panels. Heavy, and worth it.'),
    warded_trousers: G('legs', 'Warded trousers', 210, { def: 5, agi: 1, res: { slash: 0.15, blunt: 0.08 } }, 'Purrsec\'s: reinforced at the knee, warded at the hem.'),
    warded_gloves: G('hands', 'Warded gloves', 230, { str: 4, def: 2, acc: 5 }, 'Purrsec\'s: knuckle plates with a ward under each one.'),
    warded_boots: G('feet', 'Warded boots', 220, { def: 4, agi: 3, kick: 0.3 }, 'Purrsec\'s: light boots, steel toes, a ward pressed into each sole.'),
    // Purrsec's best (rev), once the Infant Revenant is down: the Vigil set, consecrated by a priest who owes her a favour,
    // and the heavy pieces for whoever stands in front
    vigil_cowl: G('head', 'Vigil cowl', 420, { def: 6, wil: 2, maxSp: 4, res: { blunt: 0.08, pierce: 0.15 }, rev: true }, 'Purrsec\'s best: black wool, a ward sewn into the lining for every hour of the night watch.'),
    blessed_sallet: G('head', 'Blessed sallet', 480, { def: 10, agi: -1, res: { blunt: 0.2, pierce: 0.15 }, rev: true }, 'A real steel helmet, five hundred years old, blessed twice. "Don\'t ask where from."'),
    vigil_coat: G('torso', 'Vigil coat', 620, { def: 9, vit: 1, maxHp: 14, res: { slash: 0.25, pierce: 0.2, blunt: 0.06 }, rev: true }, 'Purrsec\'s best: a long coat with consecrated plates sewn between the layers. Light for what it stops.'),
    brigandine: G('torso', 'Brigandine', 720, { def: 13, maxHp: 14, agi: -1, res: { slash: 0.3, pierce: 0.25, blunt: 0.2 }, rev: true }, 'Riveted plates under velvet, a saint\'s relic pressed into every rivet. For whoever stands in front.'),
    vigil_trousers: G('legs', 'Vigil trousers', 470, { def: 5, agi: 2, res: { slash: 0.2, blunt: 0.08 }, rev: true }, 'Purrsec\'s best: warded seams, armoured knees, and they still let you run.'),
    greaves: G('legs', 'Pilgrim greaves', 430, { def: 8, maxHp: 14, res: { blunt: 0.12, slash: 0.1 }, rev: true }, 'Steel shin plates under the trousers. Walked the whole way to somewhere holy once.'),
    vigil_gloves: G('hands', 'Vigil gloves', 440, { str: 5, def: 3, acc: 8, rev: true }, 'Purrsec\'s best: a ward on every knuckle plate and a grip that never slips in the rain.'),
    penance_gauntlets: G('hands', 'Penance gauntlets', 540, { str: 8, def: 4, agi: -1, crit: 8, rev: true }, 'Iron, heavy, and blessed. Every punch is somebody\'s penance.'),
    vigil_boots: G('feet', 'Vigil boots', 440, { def: 4, agi: 4, kick: 0.35, rev: true }, 'Purrsec\'s best: light boots, a ward pressed into each sole. Quick on wet stone.'),
    hobnails: G('feet', 'Hobnailed boots', 420, { def: 7, kick: 0.8, res: { blunt: 0.08 }, rev: true }, 'Iron nails in the soles, blessed one by one. Kicks that crack stone.'),
    old_coat: G('torso', 'The old man\'s coat', 0, { def: 4, maxHp: 12, maxSp: 4, res: { slash: 0.1, pierce: 0.1 } }, 'A gift from the old man of Hollin Road. Heavy wool, patched elbows, cedar and rain. Fits better than it has any right to.'),
    dez_knuckles: G('hands', 'Dez\'s knuckledusters', 0, { str: 3, crit: 6, acc: 3 }, 'Worn smooth by a big man who\'s done with them. Finally on the right side.'),
    hard_hat: G('head', 'Sal\'s hard hat', 0, { def: 3, maxHp: 8, res: { blunt: 0.12 } }, 'From the Chainer Street crew. Nothing falls on you without it.'),
    weighted_gloves: G('hands', 'Weighted gloves', 130, { str: 3, agi: -1, crit: 6 }, 'Sand in the knuckles. Illegal in most rings.'),
    // feet
    sneakers: G('feet', 'Sneakers', 15, { agi: 1 }, 'Quiet on wet concrete.'),
    skate_shoes: G('feet', 'Skate shoes', 45, { agi: 2, crit: 3 }, 'Flat soles, quick feet.'),
    running_shoes: G('feet', 'Running shoes', 70, { agi: 3 }, 'For when the fight goes wrong.'),
    combat_boots: G('feet', 'Combat boots', 80, { def: 4, agi: 1, kick: 0.3 }, 'Kicks hurt a lot more.'),
    steel_toes: G('feet', 'Steel-toe boots', 150, { def: 6, agi: 1, kick: 0.5 }, 'Kicks hurt so much more.'),
  };
  // what everybody turns up in: a torso piece each, theirs alone, that changes nothing. It's on whenever nothing better is (dress(), core.js), so it
  // never goes in the bag and is never sold. The hero's goes with the look he chose with his oath (S.outfit)
  const CLOTHES = { hero: 'own_hoodie', kratos: 'own_kratos', metanoia: 'own_metanoia', harmonia: 'own_harmonia', genesis: 'own_genesis', gnosis: 'own_gnosis', apeiron: 'own_apeiron',
    sayu: 'own_sayu', isabella: 'own_isabella', kaz: 'own_kaz', grenkov: 'own_grenkov', blanche: 'own_blanche', winnie: 'own_winnie', john: 'own_john' };
  const C = (name, txt) => ({ ...G('torso', name, 0, {}, txt), clothes: true });
  Object.assign(GEAR, {
    own_hoodie: C('Old hoodie', 'Your old reliable.'),
    own_kratos: C('Church Grim jacket', 'Heavy at the shoulders, with a pale cross on the back.'),
    own_metanoia: C('Gargoyle hoodie', 'A pattern like folded stone wings runs down the back.'),
    own_harmonia: C('Church Bells jacket', 'A red hood, and a patch shaped like a bell-tower window.'),
    own_genesis: C('Yew Tree vest', 'Worn over a clean shirt, with a sprig of yew at the chest.'),
    own_gnosis: C('Stained Glass coat', 'Long, with panels in deep reds and blues.'),
    own_apeiron: C('Pilgrim\'s hood', 'A hood, a red scarf, and a scallop shell on the strap.'),
    own_sayu: C('Hooded jacket', 'Dark, with a wine-red hood and white stripes on the sleeves.'),
    own_isabella: C('School uniform', 'A red blazer with gold trim, and the tie done up properly.'),
    own_kaz: C('Buckled jacket', 'Dark, hard-wearing, and rolled up to the elbows.'),
    own_grenkov: C('Tattered coat', 'A shirt, a tie, and a coat with more holes in it than it should have.'),
    own_blanche: C('White coat', 'A doctor\'s coat, over a blue blouse. Spotless.'),
    own_winnie: C('Red tank top', 'Easy to swing a hammer in.'),
    own_john: C('Priest\'s coat', 'Long, brown and heavy, over a black shirt and a white collar.'),
  });
  const SLOTS = [['weapon', 'Weapon'], ['head', 'Head'], ['torso', 'Torso'], ['legs', 'Legs'], ['hands', 'Hands'], ['feet', 'Feet']];

  // the hero's moves beyond punch, kick and block: learned on their own as he levels up (lvl), and
  // used from the battle menu's Oath Skills once he has sworn. Strikes use your weapon's main damage type.
  const SKILLS = {
    heavy: { name: 'Heavy Blow', lvl: 1, sp: 5, pow: 1.9, acc: 72, stun: 20, pose: 'punch', txt: 'Everything you have, in one hit. Can daze.' },
    shove: { name: 'Shove', lvl: 1, sp: 1, pow: 0.4, acc: 92, knock: 50, type: 'blunt', pose: 'punch', txt: 'Knock them off balance. They may lose their turn.' },
    flurry: { name: 'Flurry', lvl: 3, sp: 5, pow: 0.55, acc: 84, hits: 3, pose: 'punch', txt: 'Three fast strikes.' },
    intimidate: { name: 'Intimidate', lvl: 3, sp: 2, kind: 'intimidate', txt: 'Send a badly hurt enemy running. Bosses don\'t scare.' },
    sweep: { name: 'Leg Sweep', lvl: 5, sp: 4, pow: 0.7, acc: 82, all: true, knock: 35, type: 'blunt', pose: 'kick', kick: true, txt: 'Kick every enemy\'s legs out. Can knock them down.' },
    rush: { name: 'Reckoning', lvl: 6, sp: 9, pow: 2.2, acc: 92, stun: 30, pose: 'special', txt: 'A running blow with everything behind it, oath included. Rarely misses.' },
    twin: { name: 'Twin Strike', lvl: 6, sp: 5, kind: 'twin', pose: 'punch', txt: 'Hit with every damage type your weapon has, back to back (twice with one type).' },
  };

  // abilities: the books in Mr. Grenkov's library (chapter 3, day 8). One ability point every second
  // level; each point reads a book one rank further, up to 5. Ranks 1 to 4 each add `per` (said in
  // `rank`); rank 5 keeps that and adds the book's special. The numbers live in combat.js and core.js
  // (search for the book's id: ab('slash'), abTop('slash')...). Hero only.
  const AB_GROUPS = ['Weapons', 'Principles', 'The infernal', 'Body and mind', 'Martial arts', 'Fieldcraft'];
  const ABILITIES = {
    slash: { group: 'Weapons', name: 'The Seventy Cuts of Brother Anselm', what: 'Slashing expertise', per: 0.08, rank: (n) => `+${8 * n}% slash damage.`,
      special: 'Wide Slash', spTxt: 'A slash carries through: each one also hits up to two other enemies, for half the damage.',
      txt: 'A monk who kept a sword in his cell, and wrote down every way he ever used it. Margins full of little drawings of people being parted.' },
    pierce: { group: 'Weapons', name: 'A Needle for Every Heart', what: 'Piercing expertise', per: 0.08, rank: (n) => `+${8 * n}% pierce damage.`,
      special: 'Deep Stab', spTxt: 'Pierce hits are critical 15% more often, and their criticals do double damage instead of half again.',
      txt: 'Anatomy, for people who would rather not touch anything for longer than it takes.' },
    blunt: { group: 'Weapons', name: 'Bone and Mortar: Breaking Things for Beginners', what: 'Bludgeoning expertise', per: 0.08, rank: (n) => `+${8 * n}% blunt damage (fists and kicks too).`,
      special: 'Skull Breaker', spTxt: 'Blunt hits daze 25% more often.',
      txt: 'Written by a stonemason. Half of it is about walls. The other half is also about walls, if you squint.' },
    unarmed: { group: 'Weapons', name: 'Ten Thousand Jabs', what: 'Unarmed expertise', per: 0.08, rank: (n) => `+${8 * n}% damage with bare-handed punches and with kicks.`,
      special: 'Jab-Cross', spTxt: 'A bare-handed punch always lands twice: the second blow does 75% of the first.',
      txt: 'Every page is the same drill, numbered. Someone has ticked off all ten thousand in pencil.' },
    angel: { group: 'Principles', name: 'Letters to the Choir Invisible', what: 'Angel affinity', per: 0.06, rank: (n) => `Your oath skills do ${6 * n}% more damage and healing.`,
      special: 'Answered Prayer', spTxt: 'Your oath skills cost 1 SP less (never less than 1).',
      txt: 'Three hundred years of exorcists writing to the angels who swore them. None of the letters were ever posted.' },
    know: { group: 'Principles', name: 'Know Thy Enemy, and Thyself', what: 'Know thy enemy', per: 0.12, rank: (n) => `Principles that beat yours do ${12 * n}% less of their extra damage to you.`,
      special: 'No Soft Spots', spTxt: 'Principles that beat yours do no extra damage to you at all.',
      txt: 'A wheel of six principles on the cover, and a long chapter on your own, wherever you open it.' },
    down: { group: 'Principles', name: 'On the Proper Bullying of Lesser Things', what: 'Punching down', per: 0.08, rank: (n) => `Hits whose principle beats the target's do ${8 * n}% more.`,
      special: 'While They\'re Down', spTxt: 'Every hit whose principle beats the target\'s gives you 2 SP.',
      txt: 'Short, smug, and annoyingly correct. Somebody has written "rude" in the margin, and then, further on, "fair".' },
    ghost: { group: 'The infernal', name: 'Lay the Restless: A Field Guide to Eidolons', what: 'Ghost buster', per: 0.08, kind: 'eidolon', rank: (n) => `+${8 * n}% damage to eidolons (and to whatever is wearing one).`,
      special: 'Salt the Threshold', spTxt: 'Eidolons do 20% less damage to you.',
      txt: 'Pressed flowers between the pages, from every house the author cleared. Some of them are still cold.' },
    beast: { group: 'The infernal', name: 'Teeth and Hide: A Teran Bestiary', what: 'Monster hunter', per: 0.08, kind: 'teran', rank: (n) => `+${8 * n}% damage to terans.`,
      special: 'Hold Your Ground', spTxt: 'Terans do 20% less damage to you.',
      txt: 'Illustrated. You wish it wasn\'t. The binding has teeth marks.' },
    demon: { group: 'The infernal', name: 'The Lesser Key of Mercer Street', what: 'Daemon slayer', per: 0.08, kind: 'daemon', rank: (n) => `+${8 * n}% damage to daemons.`,
      special: 'Deaf to Their Lies', spTxt: 'Daemons do 20% less damage to you.',
      txt: 'Every daemon that ever set up shop in Raincourt, and how each one was shown the door. Several chapters are missing. Torn out, neatly.' },
    witch: { group: 'The infernal', name: 'The Hammer and the Hedge: On Witches', what: 'Witch hunter', per: 0.08, kind: 'witch', seen: 'witches', rank: (n) => `+${8 * n}% damage to witches.`,
      special: 'Bonk to the Head', spTxt: 'Witches do 20% less damage to you, and your hits on them land 10% more often.',
      txt: 'Old, thin, and much handled. Someone has gone through it in red pen, underlining the hitting parts and writing "YES" beside them. The handwriting looks very pleased with itself.' },
    iron: { group: 'Body and mind', name: 'Cast Iron: Exercises for the Body', what: 'Might and Vitality', per: 1, stats: ['str', 'vit'], rank: (n) => `+${n} Might, +${n} Vitality.`,
      special: 'Second Wind', spTxt: 'Once a fight, a blow that would put you down leaves you standing on 1 HP.',
      txt: 'Press-ups, cold baths, and a diet of mostly eggs. The author lived to a hundred and four, and was furious about it.' },
    quick: { group: 'Body and mind', name: 'Quick Hands, Quick Eyes', what: 'Agility and Insight', per: 1, stats: ['agi', 'ins'], rank: (n) => `+${n} Agility, +${n} Insight.`,
      special: 'Saw It Coming', spTxt: 'In every fight, the first blow aimed at you misses.',
      txt: 'Card tricks, pickpocketing and how to catch a falling knife. One of those chapters has been read a lot more than the others.' },
    nights: { group: 'Body and mind', name: 'Long Nights: Endurance for the Working Exorcist', what: 'Will and Guard', per: 1, stats: ['wil', 'def'], rank: (n) => `+${n} Will, +${n} Guard.`,
      special: 'Night Shift', spTxt: '+2 SP at the start of every round of a fight.',
      txt: 'On staying awake, staying calm, and staying alive until the sun comes up. A coffee ring on every page.' },
    hide: { group: 'Martial arts', name: 'Taking a Punch, and Other Lessons', what: 'Thicker skin', per: 0.03, rank: (n) => `You take ${3 * n}% less damage from every blow.`,
      special: 'Hide Like Leather', spTxt: 'Nothing can make you bleed.',
      txt: 'By a retired boxer. The photographs of the author get steadily lumpier towards the back.' },
    reed: { group: 'Martial arts', name: 'The Reed in the Gale', what: 'Better dodging', per: 3, rank: (n) => `Enemies are ${3 * n}% less likely to hit you.`,
      special: 'Riposte', spTxt: 'When you dodge a blow, you hit back: your first attack, at half strength.',
      txt: 'The oak stands and breaks. The reed bends and is fine. The book goes on like this for two hundred pages.' },
    door: { group: 'Martial arts', name: 'The Closed Door', what: 'Better blocking', per: 0.05, rank: (n) => `When you block, you take ${5 * n}% less damage on top.`,
      special: 'Counterweight', spTxt: 'After a round you block, your next attack does 30% more.',
      txt: 'A slim book on guarding yourself. It is mostly diagrams of elbows.' },
    medic: { group: 'Fieldcraft', name: 'Field Medicine in Wet Weather', what: 'Better first aid', per: 0.1, rank: (n) => `Items heal and restore ${10 * n}% more when you use them on yourself.`,
      special: 'Two Pockets', spTxt: 'The first item you use in a fight doesn\'t take your turn.',
      txt: 'Waterproof pages. Someone has bled on it anyway.' },
  };
  // what kind of thing an enemy is, for the books: an eidolon (or someone carrying one), a teran, a daemon or a witch
  const kindOf = (e) => (!e ? null : e.kind || (e.hidePr ? 'daemon' : e.spirit || e.aura ? 'eidolon' : null));

  // the companions (up to two beside you): punch, kick and block like you, plus their own skills.
  // Their stats follow their principle and how they fight: Isabella (Kratos) hits hardest, Kaz (Apeiron) moves first,
  // Winnie (Gnosis) sees the weak spots and swings a heavy hammer slowly, Grenkov (Harmonia) is the wall and moves last,
  // Blanche (Genesis) has the deepest SP and heals best
  // sheet: their sprite folder. faces: the HUD face out of a fight, in one, and when hurt
  const ALLIES = {
    // Sayu: Harmonia. A bit of everything (a shield, a cure, a kick from a great height, a blessing), so that she fits whoever she's with. No weapon:
    // her feet (bare). In the prologue she's level 1 and acts on her own. wings: once she has used an oath skill in a fight, they stay (skillfx.js)
    sayu: { name: 'Sayu', sheet: 'aoife', skills: ['wing', 'angel', 'heaven', 'grace'], faces: ['smile', 'stern', 'hurt'], splash: 'sayusplash', oathArt: 'oath_sayu', role: 'Exorcist · healer', pr: 'harmonia', bare: 'her feet', wings: true,
      tree: ['snap', 'lucky', 'feet', 'glow'],
      base: { maxHp: 26, maxSp: 10, str: 5, def: 4, agi: 9, vit: 3, ins: 4, wil: 4 },
      grow: { maxHp: 7, maxSp: 2.2, str: 2.9, def: 1, agi: 1, ins: 0.5, vit: 0.2, wil: 0.2 } }, // per level of the hero (rounded down)
    // Isabella: Kratos. She can call one sword besides her own, to fight beside her or to guard her: one is all she controls for now (the user's word), so two oath skills and the big one
    isabella: { name: 'Isabella', sheet: 'isabella', skills: ['blade2', 'ward', 'quarter'], faces: ['calm', 'stern', 'angry'], splash: 'isabella', oathArt: 'oath_isabella', role: 'Exorcist', pr: 'kratos', bound: { weapon: 'colada' },
      tree: ['flash', 'edge', 'judgement', 'steel'],
      base: { maxHp: 34, maxSp: 8, str: 8, def: 3, agi: 8, vit: 2, ins: 4, wil: 3 },
      grow: { maxHp: 6, maxSp: 1.2, str: 0.9, def: 0.8, agi: 0.8, ins: 0.4 } },
    // Kaz: one huge oath skill he can barely afford, so he lives on items (kit: items work better in his hands) and on helping everybody else. oathFor: the oath skills his splash art is a picture of (all of them, if it doesn't say)
    kaz: { name: 'Kaz', sheet: 'kaz', skills: ['void', 'after', 'pocket', 'everything'], faces: ['calm', 'grin', 'shock'], splash: 'kazsplash', oathArt: 'oath_kaz', oathFor: ['void'], his: 'his', role: 'Exorcist', pr: 'apeiron', kit: 1.5,
      tree: ['onetwo', 'padded', 'steady'],
      base: { maxHp: 34, maxSp: 8, str: 8, def: 3, agi: 10, vit: 2, ins: 2, wil: 3 },
      grow: { maxHp: 6, maxSp: 1.5, str: 2, def: 0.7, agi: 1.4, ins: 0.3 } },
    // Winnie: Gnosis. A witch hunter with a warhammer: she takes away their senses (sight, voice, sanity)
    winnie: { name: 'Winnie', sheet: 'winnie', splash: 'winniesplash', oathArt: 'oath_winnie', skills: ['insanity', 'darkroom', 'soundproof', 'mrbonk'], faces: ['smile', 'laugh', 'shout'], role: 'Exorcist · witch hunter', pr: 'gnosis',
      tree: ['bonk', 'chains', 'hunter'],
      base: { maxHp: 38, maxSp: 12, str: 9, def: 3, agi: 5, vit: 3, ins: 7, wil: 4 },
      grow: { maxHp: 7, maxSp: 2, str: 2.2, def: 0.8, agi: 0.6, ins: 1 } },
    // Grenkov: Harmonia. He turns whatever is around into a wall: slow, sturdy, the party's shield
    grenkov: { name: 'Grenkov', sheet: 'grenkov', skills: ['ram', 'bulwark', 'behind', 'lantern'], faces: ['calm', 'stern', 'shock'], splash: 'grenkovsplash', his: 'his', role: 'Exorcist (retired, mostly)', pr: 'harmonia',
      tree: ['shoulder', 'plaster', 'keystone'],
      base: { maxHp: 46, maxSp: 10, str: 9, def: 6, agi: 4, vit: 4, ins: 4, wil: 4 },
      grow: { maxHp: 8, maxSp: 2, str: 2.1, def: 1.4, agi: 0.5, vit: 0.3 } },
    // Blanche: Genesis. A doctor: she mends the party, and what is done to her comes back
    blanche: { name: 'Blanche', sheet: 'blanche', skills: ['needle', 'mend', 'mirror', 'shift'], faces: ['smile', 'stern', 'gasp'], splash: 'blanchesplash', role: 'Exorcist, and a doctor', pr: 'genesis',
      tree: ['scalpel', 'bedside', 'triage'],
      base: { maxHp: 30, maxSp: 14, str: 5, def: 3, agi: 6, vit: 5, ins: 5, wil: 5 },
      grow: { maxHp: 5, maxSp: 3, str: 1.2, def: 0.8, agi: 0.8, vit: 0.8, wil: 0.4 } },
    // the same two, not holding back any more (the last fight of act 1: story-last.js wideOpen(); free battle after it). Exorcists of their own, with their own sheets,
    // skills and splash art. of: who they are the rest of the time (bonds and combos are theirs). spBack: the SP that comes back to them every round
    grenkov_full: { name: 'Grenkov', of: 'grenkov', sheet: 'grenkov_full', skills: ['rampart', 'press', 'tremor'], faces: ['stern', 'glare', 'shock'], splash: 'grenkovfull', oathArt: 'grenkovfull', his: 'his', role: 'Exorcist, not holding back', pr: 'harmonia', spBack: 5,
      base: { maxHp: 66, maxSp: 16, str: 18, def: 13, agi: 6, vit: 5, ins: 6, wil: 6 },
      grow: { maxHp: 10, maxSp: 2, str: 2.4, def: 2.3, agi: 0.6, vit: 0.4 },
      own: { base: { maxHp: 54, maxSp: 13, str: 13, def: 8, agi: 5, vit: 5, ins: 5, wil: 5 }, grow: { maxHp: 8.6, maxSp: 2, str: 1.7, def: 1.5, agi: 0.6, vit: 0.35 } } }, // own: once he's yours (four.js), a step above everybody else and no more
    blanche_full: { name: 'Blanche', of: 'blanche', sheet: 'blanche_full', skills: ['absorb', 'giveback', 'burden'], faces: ['calm', 'stern', 'gasp'], splash: 'blanchefull', oathArt: 'blanchefull', role: 'Exorcist, and a doctor, not holding back', pr: 'genesis', spBack: 5,
      base: { maxHp: 110, maxSp: 18, str: 13, def: 9, agi: 8, vit: 7, ins: 6, wil: 6 },
      grow: { maxHp: 14, maxSp: 3, str: 1.8, def: 1.6, agi: 0.9, vit: 0.8, wil: 0.4 },
      own: { base: { maxHp: 96, maxSp: 16, str: 13, def: 8, agi: 7, vit: 6, ins: 6, wil: 6 }, grow: { maxHp: 13, maxSp: 3, str: 2, def: 1.5, agi: 0.9, vit: 0.8, wil: 0.4 } } },
    // John: Metanoia. A priest who fights with his bare hands (bare: he never carries a weapon; what the menu says instead). His fists, once lit, are the weapon
    john: { name: 'John', sheet: 'john', skills: ['scorch', 'contrition', 'offer', 'wrath'], faces: ['calm', 'stern', 'shout'], splash: 'johnsplash', oathArt: 'oath_john', oathFor: ['scorch'], his: 'his', role: 'Exorcist · priest', pr: 'metanoia', bare: 'his fists',
      tree: ['quiet', 'cassock', 'penance'],
      base: { maxHp: 40, maxSp: 12, str: 14, def: 4, agi: 6, vit: 4, ins: 5, wil: 5 },
      grow: { maxHp: 7, maxSp: 2, str: 1.3, def: 1, agi: 0.8, ins: 0.4 } },
  };
  // every exorcist has three oath skills: one attack, and two that help, protect or hold somebody back, by their principle and how they fight; and at level 15
  // (lvl) a fourth, bigger, that goes all in on what they're best at. (Sayu has had four all along, and the two who aren't holding back don't need any more)
  const ALLY_SKILLS = {
    // John's: his fists catch fire. One huge punch now, and until the fire goes out (rounds) his bare hands strike with Metanoia
    scorch: { name: 'Scorching Fists', brief: 'One huge punch that never misses. Burns 3 rounds, and so do his punches.', sp: 6, pow: 1.5, sure: true, oath: true, type: 'blunt', burn: 3, fists: 3, pose: 'special', txt: 'His fists catch fire: one huge punch of Metanoia that never misses and always burns for three rounds. His fists stay lit for three rounds too, and every punch burns.' },
    // ...and what's done to people, turned into something else. contrition: they feel half (back) of whatever they do to any of you, and do less of it (soft);
    // offer: the more hurt you are, the harder you hit (combat.js OFFER)
    contrition: { name: 'Contrition', brief: '3 rounds: it feels half of every blow it lands, and hits 25% less hard.', sp: 4, kind: 'contrite', rounds: 3, back: 0.5, soft: 0.25, pose: 'special', txt: 'One enemy has to look at what it does. For three rounds it feels half of every blow it lands on any of you, and it hits 25% less hard.' },
    offer: { name: 'Offer It Up', brief: 'Party, 3 rounds: +10% damage, up to +60% the more hurt you are. Clears fear.', sp: 5, kind: 'oathbuff', both: true, self: true, buff: { offer: 3 }, cleanse: ['fear', 'weaken'], pose: 'special', say: 'John makes the sign of the cross over all of you. Everything that hurts starts to count for something.', txt: 'Pain turns into strength. For three rounds, everybody hits harder the more hurt they are: 10% harder, and up to 60%. Clears fear and weakness.' },
    wrath: { name: 'Dies Irae', brief: '6 burning punches at one enemy. Never misses. Fists stay lit 3 rounds.', lvl: 15, sp: 11, pow: 0.45, hits: 6, sure: true, oath: true, type: 'blunt', burn: 3, fists: 3, pose: 'special', txt: 'The day of wrath, one punch at a time. Six blows of Metanoia with burning fists on one enemy, and not one of them misses. His fists stay lit for three rounds.' },
    quiet: { branch: 'Hands', name: 'Quiet Blow', lvl: 1, sp: 3, pow: 1.4, acc: 95, stun: 15, type: 'blunt', pose: 'punch', txt: 'One punch, and no wasted movement. Can daze.' },
    cassock: { branch: 'Vows', name: 'Heavy Cassock', lvl: 1, passive: { def: 2, maxHp: 12 }, txt: '+2 Guard, +12 max HP.' },
    penance: { branch: 'Vows', name: 'Penance', lvl: 3, req: 'cassock', passive: { maxSp: 6, crit: 5 }, txt: '+6 max SP, +5% crit.' },
    // Grenkov's: the wall goes up in front of everyone; then he pushes it over onto them
    bulwark: { name: 'Bulwark', brief: 'The whole party blocks this round.', sp: 4, kind: 'wall', self: true, pose: 'back', txt: 'Bricks, railings, a bus shelter: whatever is near becomes a wall. The whole party blocks this round.' },
    ram: { name: 'Battering Wall', brief: 'Hits every enemy, never misses, can knock down.', sp: 8, pow: 1.6, all: true, sure: true, oath: true, knock: 40, type: 'blunt', pose: 'special', txt: 'He raises a wall and shoves it onto them. Hits every enemy, never misses, can knock them down.' },
    behind: { name: 'Stand Behind Me', brief: '2 rounds: blows meant for the others go to him, and do 35% less.', sp: 4, kind: 'behind', rounds: 3, cut: 0.35, self: true, pose: 'back', txt: 'He steps out in front, and he is wider than he looks. For two rounds, every blow meant for one of you goes to him instead, and does 35% less.' },
    lantern: { name: 'Nine, Lantern Row', brief: 'Party, 3 rounds: half damage. Clears fear, blindness, stuns.', lvl: 15, sp: 11, kind: 'oathbuff', both: true, self: true, buff: { house: 3 }, cleanse: ['fear', 'blind', 'stun'], pose: 'special', say: '"Come in. Wipe your feet." Mr. Grenkov puts his own front door up in the middle of the fight, and his own four walls behind it.', txt: 'His own house, brick by brick, around all of you. For three rounds, every blow on anybody in the party does half damage. Clears fear, blindness and stuns.' },
    shoulder: { branch: 'Old School', name: 'Shoulder Charge', lvl: 1, sp: 3, pow: 2.7, acc: 88, knock: 30, type: 'blunt', pose: 'punch', txt: 'Heavier than he looks. Can knock them down.' },
    plaster: { branch: 'Masonry', name: 'Lath and Plaster', lvl: 1, passive: { def: 2, maxHp: 14 }, txt: '+2 Guard, +14 max HP.' },
    keystone: { branch: 'Masonry', name: 'Keystone', lvl: 4, req: 'plaster', passive: { def: 3, maxHp: 10 }, txt: '+3 Guard, +10 max HP.' },
    // (rounds, here: the one it's used in, and three more.) His, not holding back: a wall that stays, a wall on either side of somebody, and the ground itself. (rampart: every blow at them counts as resisted, whoever strikes it: combat.js RAMPART)
    rampart: { name: 'Rampart', brief: '3 rounds: every blow at one of you is resisted.', sp: 4, kind: 'rampart', one: true, self: true, rounds: 4, pose: 'special', txt: 'A wall out of whatever he can touch, in front of one of you or himself. For three rounds, every blow at them is resisted, whatever its principle.' },
    press: { name: 'Between Two Walls', brief: 'Enormous damage to one enemy. Never misses, can daze.', sp: 8, pow: 3.2, sure: true, oath: true, type: 'blunt', stun: 15, pose: 'special', txt: 'Two walls, one on either side of an enemy. And then he closes them. Enormous damage, never misses, can daze.' },
    tremor: { name: 'Unsteady Ground', brief: '3 rounds: one enemy mostly misses.', sp: 3, kind: 'tremor', rounds: 4, pose: 'kick', txt: 'The ground shakes under one enemy, and won\'t stop. For three rounds, its blows are far more likely to miss.' },
    // hers: she takes the hurt out of somebody and into herself (B.pain: how much of it she's carrying), and then it's somebody else's
    absorb: { name: 'Give It to Me', brief: 'Takes the damage out of somebody, and into herself.', sp: 3, kind: 'absorb', cap: 0.35, pose: 'special', txt: 'She takes the damage out of one of you, all of you, or an enemy, and into herself. They\'re healed, and she carries it. She never takes more than she can stand.' },
    giveback: { name: 'All Yours', brief: 'All she\'s carrying: triple on one enemy, or shared out over all.', sp: 4, kind: 'giveback', oath: true, one4: 3, all4: 1.8, pose: 'special', txt: 'Everything she\'s carrying leaves her, and lands on one enemy (three times as hard as it came), or on all of them. Never misses.' },
    burden: { name: 'Sharing the Burden', brief: 'Party, 3 rounds: +10 Agility.', sp: 5, kind: 'oathbuff', both: true, self: true, buff: { burden: 4 }, pose: 'special', say: 'She takes a little of the weight off everybody\'s shoulders. You hadn\'t known how heavy it was. For three rounds, all of you are faster.', txt: 'Everybody is faster for three rounds: +10 Agility. You move sooner, hit more often, and are harder to hit.' },
    // Blanche's: she mends everyone, and a mirror of light turns blows back on whoever threw them
    mend: { name: 'Mend', brief: 'Party: heals 25% of HP. Clears bleeding, stuns and the rest.', sp: 5, kind: 'oathbuff', both: true, heal: 0.25, cleanse: ['bleed', 'stun', 'blind', 'weaken', 'fear'], pose: 'special', say: 'Blanche lays a hand on each of you in turn, and what was wrong is put right.', txt: 'Heals everyone a quarter of their HP and clears bleeding, stuns and the rest.' },
    mirror: { name: 'Mirror', brief: '2 rounds: blows on her are halved, and the rest goes back.', sp: 4, kind: 'mirror', self: true, pose: 'item', txt: 'For two rounds, blows on her are halved and the rest goes back at whoever struck. This round they go after her.' },
    needle: { name: 'This Won\'t Hurt a Bit', brief: 'A heavy blow that never misses. Half of it heals whoever needs it most.', sp: 6, pow: 2.1, drain: 0.5, sure: true, oath: true, pose: 'special', txt: 'It will, but not one of you. A needle of green light as long as a lamp post: a heavy blow of Genesis that never misses. Half of what it takes out of them goes to whoever needs it most.' },
    shift: { name: 'Not on My Shift', brief: 'Gets the fallen up at half HP. 3 rounds: whoever goes down gets back up, once.', lvl: 15, sp: 12, kind: 'shift', self: true, rounds: 3, heal: 0.5, up: 0.35, pose: 'special', txt: 'Nobody dies while she\'s here. Anybody who\'s down gets up again with half their HP. And for three rounds, the first time any of you would go down, you get up again with 35% instead.' },
    scalpel: { branch: 'Surgery', name: 'Scalpel', lvl: 1, sp: 2, pow: 1.3, acc: 96, type: 'pierce', armed: true, pose: 'punch', txt: 'Precise: it finds the gaps.' },
    bedside: { branch: 'Practice', name: 'Bedside Manner', lvl: 1, passive: { def: 1, maxHp: 10 }, txt: '+1 Guard, +10 max HP.' },
    triage: { branch: 'Practice', name: 'Triage', lvl: 3, req: 'bedside', passive: { maxSp: 6, acc: 5 }, txt: '+6 max SP, +5% accuracy.' },
    // Kaz's: every last drop of SP in one blast of dark energy; he's spent for the rest of the fight
    void: { name: 'Void Burst', brief: 'All his SP: hits every enemy, never misses. Then he\'s spent for the fight.', allSp: true, min: 10, all: true, sure: true, oath: true, pow: 0.14, pose: 'special', txt: 'Every last drop of his SP in one blast of dark energy. Hits every enemy, never misses, and spirits feel all of it. After that, he is spent for the rest of the fight: items and blocking only.' },
    // ...and what he does with the rest of the time. after: somebody else moves in his place, straight away (B.again, nextTurn()), and harder (AFTER_YOU); but: not himself.
    // pocket: whoever it's for gets HP if they're hurt (below a share, low), or SP if they aren't
    after: { name: 'After You', brief: 'Somebody else gets another move right now, 25% harder.', sp: 4, kind: 'after', one: true, but: true, self: true, pose: 'item', txt: 'He folds up the distance, and somebody else is there in his place. One of you gets another move, right now, and everything in it hits 25% harder.' },
    pocket: { name: 'Bottomless Pocket', brief: 'One of you: 30% of HP, or 5 SP if not badly hurt. Clears what\'s wrong.', sp: 3, kind: 'pocket', one: true, self: true, heal: 0.3, low: 0.75, give: 5, pose: 'item', txt: 'His pocket goes all the way down. Out of it comes whatever one of you needs: 30% of their HP, or 5 SP if they\'re not badly hurt. Clears bleeding, fear and the rest.' },
    everything: { name: 'One of Everything', brief: 'Party: 35% of HP, all cleared, 4 SP for the others. Then it hits every enemy.', lvl: 15, sp: 10, kind: 'everything', self: true, heal: 0.35, give: 4, pow: 1, pose: 'special', txt: 'He turns the pocket inside out. For all of you: bandages, soup and coffee (35% of HP, everything cleared, and 4 SP for the others). For all of them: holy water, firecrackers, and a chair.' },
    onetwo: { branch: 'Street', name: 'One-Two', lvl: 1, sp: 3, pow: 1.2, acc: 92, hits: 2, type: 'blunt', pose: 'punch', txt: 'Two quick punches.' },
    padded: { branch: 'Kit', name: 'Padded Jacket', lvl: 1, passive: { def: 2, maxHp: 10 }, txt: '+2 Guard, +10 max HP.' },
    steady: { branch: 'Kit', name: 'Steady Hands', lvl: 3, req: 'padded', passive: { acc: 8, crit: 4 }, txt: '+8% accuracy, +4% crit.' },
    // Winnie's: rooms nobody built. In the dark one they can't see (blind: their blows mostly miss); in the
    // soundproof one they can't make a sound (silent: no hexes, chants or calls, only plain blows). Insanity: raw Gnosis
    darkroom: { name: 'Dark Room', brief: 'Every enemy blinded for 3 rounds: most blows miss.', sp: 5, kind: 'room', st: 'blind', rounds: 3, self: true, pose: 'special', say: 'The walls of a room nobody built close in around them, and the lights go out.', txt: 'Every enemy is blinded for three rounds: their blows mostly miss.' },
    soundproof: { name: 'Soundproof Room', brief: 'Every enemy silenced for 3 rounds: plain blows only.', sp: 5, kind: 'room', st: 'silent', rounds: 3, self: true, pose: 'special', say: 'Padded walls fold up around them. They open their mouths, and nothing comes out.', txt: 'Every enemy is silenced for three rounds: no hexes, no chants, no calling for help. Plain blows only.' },
    insanity: { name: 'Insanity', brief: 'A heavy blow at one enemy. Never misses, can daze.', sp: 6, pow: 2.1, sure: true, stun: 25, oath: true, pose: 'special', txt: 'One enemy sees everything at once, and can\'t stop seeing it. A heavy blow of raw Gnosis that never misses, and may leave them dazed.' },
    // Gnosis, and a hammer: it's enough that they can see it
    mrbonk: { name: 'Mr. Bonk', brief: 'Hits every enemy, never misses, often dazes. +30% on witches.', lvl: 15, sp: 11, pow: 1.7, all: true, sure: true, stun: 40, witch: 1.3, oath: true, pose: 'special', txt: 'A hammer the size of a house, over all of their heads. It isn\'t really there. Nobody\'s told them. Hits every enemy, never misses, and often leaves them dazed. Witches get the worst of it.' },
    bonk: { branch: 'Hammer', name: 'Bonk', lvl: 1, sp: 3, pow: 1.35, acc: 82, knock: 35, type: 'blunt', armed: true, pose: 'punch', txt: 'A good bonk on the head. Can knock them down.' },
    chains: { branch: 'Hunter', name: 'Gold Chains', lvl: 1, passive: { def: 2, maxHp: 10 }, txt: '+2 Guard, +10 max HP.' },
    hunter: { branch: 'Hunter', name: 'Witch Hunter', lvl: 3, req: 'chains', passive: { acc: 6, crit: 5 }, txt: '+6% accuracy, +5% crit.' },
    // Isabella's: a second Colada, called out of the air for three rounds. One at a time:
    // calling it in the other mode sends it to that. Attack: it strikes after each of her attacks (pow: of her
    // weapon's). Guard: it takes a share (cut) of every blow aimed at her
    quarter: { name: 'No Quarter', brief: 'One enormous cut. Never misses, and is usually critical.', lvl: 15, sp: 11, pow: 2.5, crit: 35, sure: true, oath: true, type: 'slash', pose: 'special', txt: 'Her sword and the second one become a single blade, too big for anybody to hold. She holds it. A single cut that never misses, and lands as a critical hit far more often than not.' },
    blade2: { name: 'Second Blade', brief: '3 rounds: a second sword strikes after each of her attacks.', sp: 5, kind: 'colada', mode: 'atk', rounds: 3, pow: 0.4, self: true, pose: 'special', txt: 'A second Colada hangs in the air beside her for three rounds. After each of her attacks, it strikes too (less than half as hard). Never misses.' },
    ward: { name: 'Guardian Blade', brief: '3 rounds: turns aside nearly half of every blow at her.', sp: 3, kind: 'colada', mode: 'def', rounds: 3, cut: 0.45, self: true, pose: 'special', txt: 'A second Colada hangs in front of her for three rounds and turns aside nearly half of every blow aimed at her.' },
    // Sayu's: a wing in front of somebody, her light, a long way up and straight back down, and a blessing. one: it's for one of you (chooseMate(), combat.js)
    wing: { name: 'Wing Shield', brief: 'The first blow on one of you does nothing.', sp: 4, kind: 'wing', one: true, self: true, pose: 'special', txt: 'She puts a wing in front of one of you, or herself. The first blow that lands on them before her next turn does nothing at all.' },
    angel: { name: 'Angel Down', brief: 'One of you: heals 42% of HP and clears what\'s wrong.', sp: 5, kind: 'angel', one: true, self: true, heal: 0.42, pose: 'special', txt: 'Her golden light, on one of you or herself: heals about half of their HP, and stops bleeding, fear and the rest.' },
    heaven: { name: 'Heaven\'s Punishment', brief: 'A heavy blow from a great height. Never misses, can daze.', sp: 7, pow: 2.3, sure: true, oath: true, kick: true, fly: true, stun: 20, type: 'blunt', pose: 'special', txt: 'She goes straight up, and comes straight down, on one enemy, feet first. Never misses, and can daze.' },
    grace: { name: 'Angel\'s Grace', brief: 'Party, 3 rounds: +25% Attack and Guard.', sp: 6, kind: 'oathbuff', both: true, self: true, buff: { grace: 3 }, pose: 'special', say: 'Golden feathers come down on all of you, and everything feels lighter. For three rounds you hit 25% harder, and take 25% less.', txt: 'A blessing on the whole party: +25% Attack and +25% Guard for three rounds.' },
    // learned along the way: one point per level of the hero (a companion's own tree)
    flash: { branch: 'Sabre', name: 'Flash Cut', lvl: 1, sp: 5, pow: 0.7, acc: 92, hits: 2, type: 'slash', armed: true, pose: 'punch', txt: 'Two cuts too quick to follow.' },
    edge: { branch: 'Sabre', name: 'Consecrated Edge', lvl: 3, req: 'flash', passive: { slash: 0.2, crit: 5 }, txt: 'Slash damage +20%, +5% crit.' },
    judgement: { branch: 'Sabre', name: 'Judgement', lvl: 5, req: 'edge', sp: 9, pow: 2.2, acc: 95, type: 'slash', armed: true, pose: 'special', txt: 'One stroke, all of her training in it. Rarely misses.' },
    steel: { branch: 'Discipline', name: 'Steel Nerves', lvl: 1, passive: { def: 2, maxHp: 10 }, txt: '+2 Guard, +10 max HP.' },
    snap: { branch: 'Street', name: 'Snap Kick', lvl: 1, sp: 2, pow: 1.15, acc: 88, type: 'blunt', kick: true, stun: 15, pose: 'kick', txt: 'A fast kick to the knee. Can daze.' },
    lucky: { branch: 'Street', name: 'Lucky Break', lvl: 4, req: 'snap', passive: { crit: 8 }, txt: '+8% crit.' },
    feet: { branch: 'Grit', name: 'Light Feet', lvl: 1, passive: { agi: 2, acc: 5 }, txt: '+2 Agility, +5% accuracy.' },
    glow: { branch: 'Grit', name: 'Warm Light', lvl: 3, req: 'feet', passive: { maxHp: 10, def: 1 }, txt: '+10 max HP, +1 Guard.' },
  };

  const ITEMS = {
    bandage: { name: 'Bandage', price: 6, txt: 'Heal 20 HP and stop bleeding.', use: { hp: 20, cure: 'bleed' } },
    painkillers: { name: 'Painkillers', price: 15, txt: 'Heal 45 HP.', use: { hp: 45 } },
    energy: { name: 'Energy drink', price: 7, txt: 'Restore 8 SP.', use: { sp: 8 } },
    spray: { name: 'Pepper spray', price: 12, txt: 'Blind one enemy for 3 turns.', battle: true, use: { blind: 3 } },
    holy_water: { name: 'Holy water', price: 10, txt: '22 damage to a spirit, or to whatever is wearing a body. Does nothing to the living.', battle: true, use: { holy: 22 } },
    firecracker: { name: 'Firecracker', price: 14, txt: '15 damage to every enemy.', battle: true, use: { aoe: 15 } },
    // Blanche's, from chapter 3 (late): stronger, dearer, and holy water blessed in one principle
    salve: { name: 'Blessed salve', price: 40, late: true, txt: 'Heal 90 HP and stop bleeding.', use: { hp: 90, cure: 'bleed' } },
    tonic: { name: 'Vigil tonic', price: 28, late: true, txt: 'Restore 20 SP.', use: { sp: 20 } },
    ...Object.fromEntries([['kratos', 'Kratos'], ['metanoia', 'Metanoia'], ['harmonia', 'Harmonia'], ['genesis', 'Genesis'], ['gnosis', 'Gnosis'], ['apeiron', 'Apeiron']].map(([pr, n]) => ['water_' + pr,
      { name: `${n} water`, price: 34, late: true, txt: `Holy water blessed in ${n}: 40 damage to a spirit, half again against what ${n} beats, much less against what beats it.`, battle: true, use: { holy: 40, pr } }])),
    // Blanche's best, once the Infant Revenant is down (rev): she restocked for what's coming
    mending: { name: 'Mending draught', price: 70, rev: true, txt: 'Heal 150 HP and stop bleeding.', use: { hp: 150, cure: 'bleed' } },
    night_oil: { name: 'Midnight oil', price: 50, rev: true, txt: 'Restore 35 SP.', use: { sp: 35 } },
    cordial: { name: 'Abelard\'s cordial', price: 110, rev: true, txt: 'Blanche\'s own recipe, and she won\'t say what\'s in it. Heal 100 HP and restore 25 SP.', use: { hp: 100, sp: 25 } },
    sal_volatile: { name: 'Sal volatile', price: 26, rev: true, txt: 'Smelling salts. Restore 12 SP and shake off fear.', use: { sp: 12, cure: 'fear' } },
    chrism: { name: 'Chrism', price: 60, rev: true, txt: 'Holy oil, consecrated by a bishop: 90 damage to a spirit, or to whatever is wearing a body.', battle: true, use: { holy: 90 } },
    blessed_salt: { name: 'Blessed salt', price: 50, rev: true, txt: 'A fistful of blessed salt, thrown wide: 45 damage to every enemy.', battle: true, use: { aoe: 45 } },
  };

  // two-person combos (combat.js combo()): the hero and a companion whose heart-5 event is done, once a fight, sp from each.
  // A supernatural strike (the companion's principle) with both their strengths behind it, and something extra
  const COMBO_SP = 8;
  const COMBOS = {
    kaz: { name: 'Grand Slam', all: true, type: 'blunt', pow: 1.5, stun: 60, txt: 'Kaz sets them up, you knock them down: a blow to every enemy, and most of them are left reeling.', say: 'Batter up.' },
    isabella: { name: 'Cross of Colada', type: 'slash', pow: 1.7, hits: 2, txt: 'Two blades at once, crosswise, at one enemy. Opens wounds.', say: 'Together. Now.' },
    grenkov: { name: 'The Old Guard', type: 'blunt', pow: 2.2, guard: true, heal: 0.25, txt: 'A blow to one enemy, then the street folds up around you all: everyone guarded and patched up a little.', say: 'Stand behind me, apprentice. No, beside me.' },
    blanche: { name: 'House Call', type: 'pierce', pow: 2, heal: 0.4, cure: true, txt: 'A blow to one enemy, then Blanche\'s light for everyone: healed, bleeding and fear gone.', say: 'Hold still, darling. This will only sting them.' },
    winnie: { name: 'Witchbreak', all: true, type: 'blunt', pow: 1.2, down: true, witch: 1.25, txt: 'The hammer comes down with you behind it: every enemy hit and knocked flat (not bosses), witches worst of all.', say: 'Bonk them ALL!' },
    john: { name: 'Act of Contrition', type: 'blunt', pow: 2, burn: 3, spread: true, fists: 3, txt: 'You break their guard, John does the rest: one enemy takes both your fists, the fire jumps to every other enemy, and his fists stay lit for three rounds.', say: 'Repent.' },
  };

  // a: attacks [name, power, accuracy, effect, weight]. Sprites: tools/build_enemies.py
  // res: how much of each damage type they take (1 = normal, below 1 = resists, above = weak). People
  // (thugs, possessed bodies, exorcists) take every type the same: only infernal creatures (eidolons,
  // terans, daemons) have a res, bar the possessed man's aura in the prologue
  // also: stock and props (it fights with things that run out: combat.js propsTurn()), healBy (the share of its HP a 'heal' gives back), sleight (once angry it hides its
  // next move), madLog (a line in the log when it gets angry), renew (at this share of its HP it starts to mend itself completely: combat.js knitStart())
  const E = (name, hp, atk, def, agi, xp, cash, a, extra = {}) => ({ name, hp, atk, def, agi, xp, cash, a, res: {}, ...extra });
  const ENEMIES = {
    street_thug: E('Street Thug', 22, 5, 1, 4, 8, [3, 10], [['Wild swing', 1, 80], ['Headbutt', 1.3, 65, 'stun', 1]]),
    gang_member: E('Hoodlum', 26, 6, 1, 5, 10, [5, 12], [['Staff smash', 1.2, 75], ['Jab', 0.8, 92]]),
    rioter: E('Rioter', 24, 6, 0, 6, 9, [2, 9], [['Broken bottle', 1.25, 70, 'bleed'], ['Brick toss', 1, 78]]),
    madman: E('Punk', 30, 7, 0, 3, 12, [0, 6], [['Spiked fist', 1.15, 72, 'bleed'], ['Flailing', 0.6, 85, 'double'], ['Scream', 0, 100, 'fear', 0.5]]),
    gang_leader: E('The Biker', 75, 8, 3, 6, 50, [40, 60], [['Chain swing', 1.35, 85], ['Call the boys', 0, 100, 'summon:gang_member', 0.6], ['Boot stomp', 1.1, 80, 'stun', 0.6]], { boss: true }),
    club_brawler: E('Club Bouncer', 34, 8, 2, 5, 14, [6, 14], [['Haymaker', 1.4, 70], ['Grapple', 0.8, 85, 'stun']]),
    debt_collector: E('Dealer', 30, 8, 2, 6, 14, [8, 18], [['Knife slash', 1.1, 85, 'bleed'], ['"Pay up."', 0, 90, 'steal', 0.6]]),
    informant: E('Pickpocket', 22, 6, 1, 9, 13, [10, 20], [['Cheap shot', 1, 90], ['Sand toss', 0, 80, 'blind', 0.6]], { coward: true }),
    hacker: E('Hacker', 22, 5, 1, 8, 13, [8, 16], [['Taser', 0.9, 85, 'stun'], ['Doxxed you', 0, 90, 'weaken', 0.6]], { coward: true }),
    yakuza_enforcer: E('Yakuza Lieutenant', 100, 10, 4, 8, 85, [70, 90], [['Tanto slash', 1.2, 90, 'bleed'], ['Iai strike', 2, 60], ['Composure', 0, 100, 'heal', 0.4]], { boss: true }),
    private_security: E('Mercenary', 38, 9, 4, 5, 18, [8, 16], [['Rifle butt', 1.1, 85], ['Flashbang', 0, 80, 'blind', 0.6]]),
    fanatic_cultist: E('Cult Follower', 34, 9, 1, 6, 17, [2, 10], [['Ritual dagger', 1, 85, 'bleed'], ['Chant', 0, 100, 'rage', 0.5]]),
    hitman: E('Triad Enforcer', 36, 11, 3, 7, 22, [15, 30], [['Iron palm', 1, 88], ['Meat cleaver', 1.8, 60, 'bleed']]),
    chemist: E('The Chemist', 115, 10, 3, 6, 110, [90, 120], [['Acid flask', 1.3, 80, 'bleed'], ['Toxic fumes', 0.7, 95, 'weaken'], ['Huffs', 0, 100, 'heal', 0.4]], { boss: true }),
    corrupt_cop: E('Corrupt Cop', 44, 10, 5, 5, 24, [12, 25], [['Nightstick', 1.2, 85], ['Cuffs', 0.4, 75, 'stun']]),
    assassin: E('Gang Girl', 36, 12, 2, 11, 26, [15, 30], [['Knife flick', 0.7, 90, 'double'], ['Box cutter', 1.3, 70, 'bleed']]),
    sniper: E('Sniper Operative', 30, 14, 2, 7, 25, [15, 30], [['Aimed shot', 2, 55, 'bleed'], ['Quick shot', 1, 75]]),
    serial_killer: E('The Slasher', 145, 13, 4, 8, 150, [100, 140], [['Cleaver', 1.5, 80, 'bleed'], ['Giggles', 0, 100, 'fear', 0.5], ['Hack and hack', 0.75, 85, 'double']], { boss: true }),
    executive: E('Executive Fixer', 125, 9, 6, 5, 160, [200, 260], [['Golf club', 1.4, 82], ['Call security', 0, 100, 'summon:private_security', 0.6], ['Lawyer up', 0, 100, 'heal', 0.4]], { boss: true }),
    // the prologue: the big thug with the aura. First he can't be hurt; then, with Sayu, he can
    possessed: E('???', 400, 17, 9, 7, 0, [0, 0], [['Crushing grip', 1.5, 92], ['Backhand', 1.25, 96], ['Whispers', 0, 100, 'fear', 0.3]], { boss: true, sprite: 'boss_enforcer', aura: true, res: { slash: 0.15, blunt: 0.15, pierce: 0.15 }, pr: 'kratos' , human: true, size: 1.06 }),
    possessed2: E('The Big One', 115, 12, 2, 5, 30, [25, 35], [['Crushing grip', 1.2, 80], ['Backhand', 0.9, 90], ['Whispers', 0, 100, 'fear', 0.4]], { pr: 'kratos', boss: true, sprite: 'boss_enforcer', aura: true , human: true, size: 1.06 }),
    // Chapter 1, the Chainer Street site. spirit: the share of damage they take from anything
    // that isn't consecrated (fists, ordinary weapons). charge: a wind-up, then this blow next turn
    restless_worker: E('Restless Worker', 30, 7, 1, 5, 14, [0, 0], [['Cold grasp', 1, 88], ['Lunge', 1.3, 72], ['Wail', 0, 90, 'fear', 0.5]], { pr: 'apeiron', spirit: 0.25, res: { blunt: 1.25, pierce: 0.75 } }),
    possessed_worker: E('The Foreman', 175, 14, 3, 5, 70, [20, 30], [['Shovel swing', 1.3, 84, 'stun'], ['Grab and bite', 1, 88, 'bleed'], ['Wind-up', 0, 100, 'charge', 0.8], ['Groan', 0, 100, 'fear', 0.4]], { pr: 'kratos', boss: true, aura: true, spirit: 0.5, big: ['Overhead', 2.7, 97] , human: true }),
    // Chapter 1, the house on Hollin Road: the children (many), a woman and a man (once each)
    child_spirit: E('Child Spirit', 34, 10, 2, 7, 14, [0, 0], [['Cold hands', 1, 90], ['Tug', 0.8, 92, 'stun', 0.6], ['Giggles', 0, 95, 'fear', 0.4]], { pr: 'apeiron', spirit: 0.25, res: { slash: 1.25, pierce: 0.75 } }),
    wailing_woman: E('Wailing Woman', 190, 14, 3, 6, 50, [0, 0], [['Clawing grief', 1.2, 86, 'bleed'], ['Icy tears', 0.9, 90, 'weaken', 0.7], ['Wail', 0, 95, 'fear', 0.5]], { pr: 'apeiron', spirit: 0.25, res: { slash: 1.25, blunt: 0.75 } }),
    hanged_man: E('Hanged Man', 205, 15, 4, 5, 60, [0, 0], [['Heavy swing', 1.3, 82], ['Noose', 1, 86, 'stun', 0.8], ['Rope creak', 0, 100, 'charge', 0.6]], { pr: 'kratos', spirit: 0.25, res: { slash: 1.3, blunt: 0.75 }, big: ['Drop', 2.4, 95] }),
    // the cellar under the backyard: a teran grown out of the dead (and the children's eidolons keep coming out of it)
    bloated_mass: E('Bloated Mass', 250, 14, 5, 3, 160, [0, 0], [['Crushing bulk', 1.3, 84], ['Bile', 0.8, 92, 'weaken', 0.8], ['Gurgling roar', 0, 95, 'fear', 0.5], ['Feeds', 0, 100, 'heal', 0.25], ['Heave', 0, 100, 'charge', 0.6], ['Spawn', 0, 100, 'summon:child_spirit', 0.3]],
      { boss: true, kind: 'teran', size: 1.5, spirit: 0.25, res: { slash: 1.25, blunt: 0.8 }, pr: 'metanoia', big: ['Collapse', 2.4, 95] }),
    // The side missions and free battle (js/game/city.js JOB_PLACES and JOB_MORE; the user's own sheets, tools/build_creatures.py). More eidolons: common, so there are plenty
    street_ghost: E('Street Ghost', 34, 9, 2, 7, 14, [0, 0], [['Cold grasp', 1, 88], ['Shoulder charge', 1.25, 74], ['Empty hood', 0, 90, 'fear', 0.4]], { pr: 'metanoia', spirit: 0.25, res: { blunt: 1.25, slash: 0.75 } }),
    phone_wraith: E('Phone Wraith', 30, 9, 1, 9, 14, [0, 0], [['Cold hands', 1, 90], ['Screen flash', 0, 88, 'blind', 0.6], ['Unread messages', 0.6, 88, 'double', 0.6]], { pr: 'apeiron', spirit: 0.25, res: { pierce: 1.25, blunt: 0.75 } }),
    office_phantom: E('Office Phantom', 36, 9, 3, 5, 14, [0, 0], [['Heavy swing', 1.15, 82], ['Overtime', 0, 92, 'weaken', 0.6], ['Tie round the neck', 0.8, 86, 'stun', 0.5]], { pr: 'gnosis', spirit: 0.25, res: { slash: 1.25, blunt: 0.75 } }),
    drowning_spirit: E('Drowning Spirit', 38, 10, 2, 6, 15, [0, 0], [['Drag under', 1.15, 84], ['Canal water', 0, 90, 'weaken', 0.6], ['Lungful', 0.9, 88, 'stun', 0.5]], { pr: 'genesis', spirit: 0.25, res: { slash: 1.25, blunt: 0.75 } }),
    hospital_patient: E('Hospital Patient', 40, 9, 1, 4, 15, [0, 0], [['The drip stand', 1.2, 80], ['Cold hands', 0.9, 92], ['Night drip', 0, 100, 'heal', 0.4]], { pr: 'genesis', spirit: 0.25, res: { pierce: 1.25, blunt: 0.75 } }),
    mad_scholar: E('Mad Scholar', 36, 11, 2, 5, 16, [0, 0], [['Thrown book', 1.1, 84], ['Reads aloud', 0, 92, 'fear', 0.6], ['Marginalia', 0, 90, 'weaken', 0.5]], { pr: 'gnosis', spirit: 0.25, res: { pierce: 1.25, slash: 0.75 } }),
    veiled_bride: E('Veiled Bride', 165, 14, 3, 7, 50, [0, 0], [['Long nails', 0.75, 90, 'double'], ['Under the veil', 0, 95, 'fear', 0.5], ['Train of the dress', 1, 86, 'stun', 0.6], ['Vows', 0, 100, 'charge', 0.5]], { pr: 'harmonia', spirit: 0.25, res: { slash: 1.25, blunt: 0.75 }, big: ['Till death', 2.3, 95] }),
    railway_wraith: E('Railway Wraith', 185, 14, 4, 4, 52, [0, 0], [['Swings the lantern', 1.2, 86], ['Light in your eyes', 0, 90, 'blind', 0.6], ['Whistle', 0, 100, 'charge', 0.6]], { pr: 'kratos', spirit: 0.25, res: { blunt: 1.25, pierce: 0.75 }, big: ['The last train', 2.5, 95] }),
    // terans: flesh and blood, so ordinary weapons work. No tricks, only appetite. The mantequero is hardly worth the bus fare
    mantequero: E('Mantequero', 17, 6, 0, 8, 8, [1, 6], [['Pinch', 0.7, 82], ['Greasy hands', 0, 80, 'steal', 0.5], ['Whimpers', 0, 60, 'weaken', 0.3]], { kind: 'teran', pr: 'gnosis', coward: true, res: { slash: 1.25, blunt: 1.25, pierce: 1.25 } }),
    feral_hound: E('Feral Hound', 60, 13, 2, 9, 24, [0, 0], [['Bite', 1.1, 88, 'bleed'], ['Pounce', 1.4, 72, 'stun', 0.7], ['Howl', 0, 100, 'rage', 0.35]], { kind: 'teran', wide: 30, pr: 'kratos', res: { pierce: 1.25, blunt: 0.8 } }),
    eggspawn: E('Eggspawn', 66, 12, 4, 4, 26, [0, 0], [['Fangs', 1.15, 86, 'weaken'], ['Web', 0.6, 88, 'stun'], ['Too many legs', 0.65, 86, 'double', 0.7]], { kind: 'teran', wide: 12, pr: 'genesis', res: { blunt: 1.25, slash: 0.8 } }),
    winged_thrall: E('Winged Thrall', 250, 18, 4, 9, 80, [0, 0], [['Maul', 1.25, 86, 'bleed'], ['Wing beat', 0.7, 90, 'all', 0.5], ['Roar', 0, 95, 'fear', 0.5], ['Takes off', 0, 100, 'charge', 0.6]], { kind: 'teran', pr: 'harmonia', res: { pierce: 1.25, slash: 0.8 }, big: ['Comes down', 2.3, 94] }),
    carnivorous_bloom: E('Carnivorous Bloom', 280, 17, 3, 2, 80, [0, 0], [['Snaps shut', 1.35, 84, 'bleed'], ['Pollen', 0, 92, 'blind', 0.5], ['Vines', 0.6, 88, 'all', 0.5], ['Drinks the rain', 0, 100, 'heal', 0.35]], { kind: 'teran', pr: 'apeiron', healSay: 'It turns its petals up to the rain.', res: { slash: 1.3, blunt: 0.8 } }),
    // daemons: rare, and never pushovers. The hound is what the others send ahead
    hellhound: E('Hellhound', 135, 17, 3, 11, 50, [0, 0], [['Bite', 1.15, 88, 'bleed'], ['Hot breath', 0.65, 88, 'all', 0.5], ['Growl', 0, 95, 'fear', 0.4]], { kind: 'daemon', wide: 30, pr: 'kratos', seal: 'triangle', res: { pierce: 1.25, slash: 0.8 } }),
    horned_fiend: E('Horned Fiend', 660, 23, 5, 8, 190, [40, 70], [['Fist', 1.2, 88], ['Gore', 1.45, 78, 'bleed'], ['Laughs at you', 0, 95, 'weaken', 0.5], ['Lowers its head', 0, 100, 'charge', 0.6]], { boss: true, size: 0.92, kind: 'daemon', pr: 'kratos', seal: 'circle_triangle', res: { pierce: 1.25, blunt: 0.8 }, big: ['Charge', 2.5, 95] }),
    infernal_cleric: E('Infernal Cleric', 600, 21, 4, 6, 190, [40, 70], [['Burning hand', 1.15, 88], ['Black litany', 0.65, 92, 'all', 0.6], ['Sermon', 0, 95, 'fear', 0.5], ['Unholy orders', 0, 100, 'heal', 0.35], ['Calls the dog', 0, 100, 'summon:hellhound', 0.3]], { boss: true, size: 0.9, kind: 'daemon', pr: 'metanoia', seal: 'circle_square', healSay: 'It says grace.', res: { blunt: 1.25, slash: 0.8 } }),
    succubus: E('Succubus', 640, 22, 4, 11, 190, [40, 70], [['Tail', 1.1, 90], ['Claws', 0.7, 90, 'double'], ['Sweet nothings', 0, 95, 'weaken', 0.6], ['Drains you', 0, 100, 'heal', 0.4], ['Wings over your eyes', 0, 88, 'blind', 0.4]], { boss: true, kind: 'daemon', pr: 'gnosis', seal: 'circle_down', healSay: 'She yawns.', res: { slash: 1.25, pierce: 0.8 } }),
    brimstone_brute: E('Brimstone Brute', 680, 22, 7, 3, 210, [40, 70], [['Hammer blow', 1.35, 84], ['Heat', 0.65, 95, 'all', 0.6], ['Cracks open', 0, 100, 'rage', 0.4], ['Raises both fists', 0, 100, 'charge', 0.7]], { boss: true, size: 0.84, kind: 'daemon', pr: 'harmonia', seal: 'square_diamond', res: { blunt: 1.25, slash: 0.8 }, big: ['Brimstone', 2.6, 95] }),
    shadow_devil: E('Shadow Devil', 540, 22, 3, 14, 200, [40, 70], [['Long claws', 0.75, 90, 'double'], ['From behind', 1.4, 80, 'bleed'], ['Lights out', 0, 92, 'blind', 0.6], ['Says your name', 0, 95, 'fear', 0.5]], { boss: true, size: 0.88, kind: 'daemon', pr: 'apeiron', seal: 'circle_diamond', haze: 18, res: { slash: 1.25, blunt: 0.8 } }),
    // ordinary people with an eidolon in them, in the same clothes as ever: they've no idea. The rite after the fight is the pull
    possessed_thug: E('Possessed Thug', 56, 11, 2, 5, 22, [4, 12], [['Wild swing', 1.1, 82], ['Grab and bite', 1, 86, 'bleed'], ['Whispers', 0, 95, 'fear', 0.4]], { sprite: 'street_thug', pr: 'kratos', aura: true, spirit: 0.5, human: true }),
    possessed_punk: E('Possessed Punk', 50, 12, 1, 7, 22, [2, 8], [['Spiked fist', 1.15, 80, 'bleed'], ['Flailing', 0.65, 86, 'double'], ['Screams backwards', 0, 95, 'fear', 0.4]], { sprite: 'madman', pr: 'apeiron', aura: true, spirit: 0.5, human: true }),
    possessed_bouncer: E('Possessed Bouncer', 74, 12, 3, 4, 26, [6, 14], [['Haymaker', 1.35, 76], ['Grapple', 0.85, 86, 'stun'], ['Groan', 0, 95, 'weaken', 0.4]], { sprite: 'club_brawler', pr: 'harmonia', aura: true, spirit: 0.5, human: true }),
    possessed_guard: E('Possessed Guard', 66, 12, 4, 5, 25, [6, 14], [['Rifle butt', 1.15, 85], ['Grab and bite', 1, 86, 'bleed'], ['Groan', 0, 95, 'weaken', 0.4]], { sprite: 'private_security', pr: 'gnosis', aura: true, spirit: 0.5, human: true }),
    possessed_officer: E('Possessed Officer', 70, 12, 4, 5, 26, [6, 14], [['Nightstick', 1.2, 85], ['Cuffs', 0.5, 80, 'stun'], ['Reads you your rights', 0, 95, 'fear', 0.4]], { sprite: 'corrupt_cop', pr: 'metanoia', aura: true, spirit: 0.5, human: true }),
    possessed_executive: E('Possessed Executive', 190, 15, 4, 6, 60, [30, 50], [['Golf club', 1.35, 84], ['Handshake', 0.9, 90, 'stun'], ['Quarterly review', 0, 95, 'weaken', 0.5], ['Backswing', 0, 100, 'charge', 0.6]], { sprite: 'executive', pr: 'genesis', aura: true, spirit: 0.5, human: true, big: ['Tee shot', 2.4, 95] }),
    // Chapter 2, the dive bar: a daemon who sets people on each other. Something blocks the view of her principle
    mv_daemon: E('Mindless Violence Daemon', 300, 15, 3, 10, 0, [0, 0], [['Backhand', 1.1, 90], ['Bottle smash', 1.4, 78, 'stun', 0.7], ['Dread whisper', 0, 95, 'fear', 0.6], ['Bored sneer', 0.8, 92, 'weaken', 0.6]], { boss: true, small: true, hidePr: true, res: { pierce: 1.25, blunt: 0.8 } }),
    mv_true: E('Mindless Violence Daemon', 480, 26, 6, 12, 320, [120, 160], [['Raking claws', 1.25, 88, 'bleed'], ['Tail lash', 1.1, 86, 'stun', 0.8], ['Four hands', 0.8, 88, 'double'], ['Worst fear', 0, 100, 'fear', 0.5], ['Bloodlust', 0, 100, 'heal', 0.25], ['Miasma', 0, 100, 'charge', 0.6]],
      { boss: true, hidePr: true, miasma: true, size: 1.08, seal: 'square_diamond', res: { pierce: 1.25, blunt: 0.8 }, big: ['Frenzy', 2.6, 97] }),
    // Chapter 3, the old cemetery: witches. People who took up black magic: no principle of their own, but every
    // one carries a consecrated weapon of some principle (arms: a random one each fight), and it follows the ring
    witch_velvet: E('Velvet Witch', 88, 12, 3, 6, 34, [14, 24], [['Cane-sword', 1.15, 86], ['Hex of rot', 0, 90, 'weaken', 0.6], ['Grave rite', 0, 100, 'heal', 0.4]], { arms: true, kind: 'witch' }),
    witch_lace: E('Lace Witch', 74, 11, 2, 8, 30, [12, 22], [['Hatpin', 1, 92, 'bleed'], ['Doll curse', 0, 90, 'fear', 0.6], ['Lullaby hex', 0, 85, 'blind', 0.5]], { arms: true, kind: 'witch' }),
    witch_leather: E('Leather Witch', 82, 12, 2, 9, 32, [12, 24], [['Chain lash', 0.75, 90, 'double'], ['Grave kiss', 0, 90, 'weaken', 0.5], ['Dark chant', 0, 100, 'rage', 0.5]], { arms: true, kind: 'witch' }),
    witch_goth: E('Goth Witch', 70, 12, 2, 8, 28, [10, 20], [['Athame', 1.1, 88, 'bleed'], ['Grave dust', 0, 85, 'blind', 0.6]], { arms: true, kind: 'witch' }),
    witch_fang: E('Fang Witch', 86, 13, 3, 7, 34, [12, 24], [['Iron stake', 1.2, 84], ['Bone charm', 0, 90, 'fear', 0.5], ['Dark breath', 0, 100, 'charge', 0.5]], { arms: true, kind: 'witch', big: ['Black rite', 2.2, 95] }),
    // chapter 3, the second night in the old cemetery: a child's eidolon, called back when witches opened its tomb.
    // shift: it changes its principle, [to, rounds as itself, rounds as the other] (combat.js shiftPr)
    infant_revenant: E('Infant Revenant', 790, 20, 5, 12, 240, [0, 0], [['Cold hands', 1.2, 90, 'weaken'], ['Clutch & bite', 1.45, 84, 'bleed'], ['Cries', 0, 100, 'fear', 0.5], ['Feeds', 0, 100, 'heal', 0.3], ['Deep breath', 0, 100, 'charge', 0.55]],
      { boss: true, pr: 'metanoia', shift: ['kratos', 2, 2], spirit: 0.25, res: { slash: 1.25, pierce: 0.75 }, big: ['The scream', 2.4, 96] }),
    // chapter 3, the girls' toilet at St. Cassian's. Nobody knows what she is. untouch: every hit lands and does nothing, and no
    // status takes hold (combat.js). She never attacks: the story plays her turns (story-ch3.js)
    stitched_girl: E('???', 100, 0, 0, 1, 0, [0, 0], [['Nothing', 0, 100, 'still']], { hidePr: true, untouch: true, stitched: true, kind: 'unknown' }),
    // the end of act 1 (story-act1.js). stitched: the white light (ambience.js, paleFight())
    // stock: how many he has of each of his props (for a party of three), and what they do. When they're gone he has nothing: combat.js, propsTurn()
    showman: E('The Showman', 430, 35, 6, 12, 260, [0, 0], [['Empty hands', 0.6, 85]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, sleight: true, healBy: 0.25, res: { slash: 1.25, blunt: 0.9 },
        stock: { cup: 6, knife: 5, coin: 5, stick: 5 },
        props: { cup: ['The cup', 0, 100, 'heal'], knife: ['The knife', 1, 90, 'bleed'], coin: ['The burning coin', 0, 100, 'shield'], stick: ['The stick', 1.65, 88, 'stun'] },
        madLog: 'He throws the cloth over the table. <b>You can\'t see what\'s next any more.</b> But he\'s never once changed the order.' }),
    // renew: at a quarter of her HP she counts her stitches, and then she's as good as new, every time: finish her first, or daze or silence her
    lady: E('The Lady', 690, 34, 5, 11, 280, [0, 0], [['Cold fingers', 1, 90], ['Her hair', 0.7, 90, 'double'], ['Holds on', 1.45, 84], ['Shh', 0, 92, 'weaken', 0.5], ['The long look', 0, 92, 'fear', 0.4]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, renew: 0.25, res: { pierce: 1.25, slash: 0.9 }, madLog: 'Her hair lifts off her shoulders, slowly, as if the whole room were under water.' }),
    // no trick at all: he hits. (For a party of two: you and Sayu)
    // days 5 to 20, one a day: simpler, with one trick each. (Their sheets: tools/build_enemies_loop.py)
    vicar: E('The Vicar', 640, 35, 5, 9, 200, [0, 0], [['The golden staff', 1.1, 90], ['The other end of it', 0.85, 92, 'stun'], ['Knocks on the floor', 0, 100, 'heal', 0.8]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, healBy: 0.09, healSay: 'There was nothing to mend.', res: { slash: 1.25, blunt: 0.9 }, madLog: 'The bell starts again. Nobody is pulling the rope.' }),
    pair: E('The Pair', 660, 34, 4, 11, 200, [0, 0], [['Hand in hand', 0.72, 90, 'double', 1.6], ['His turn', 1.2, 86, 'stun'], ['Her turn', 1, 90, 'bleed']],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, res: { slash: 1.25, pierce: 0.9 }, madLog: 'They look at each other, and hold on tighter.' }),
    racer: E('The Racer', 600, 33, 4, 26, 200, [0, 0], [['Boot', 0.9, 92], ['Wheel spin', 0.55, 88, 'double'], ['Revs it', 0, 100, 'charge', 0.8]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, big: ['Full throttle', 2.1, 92], res: { pierce: 1.25, blunt: 0.9 }, madLog: 'She pulls her goggles down.' }),
    tamer: E('The Tamer', 700, 37, 5, 8, 200, [0, 0], [['The lion bites', 1.3, 84, 'bleed'], ['Both paws', 0.65, 88, 'double'], ['It roars', 0, 92, 'fear', 0.5]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, res: { pierce: 1.25, blunt: 0.9 }, madLog: 'He whispers something in its ear.' }),
    hiker: E('The Hiker', 700, 38, 6, 7, 200, [0, 0], [['The crooked stick', 1.1, 90], ['Shines it in your eyes', 0, 94, 'blind', 0.8], ['The rucksack', 1.45, 80, 'stun', 0.7]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, res: { blunt: 1.25, pierce: 0.9 }, madLog: 'The torch gets so bright that you can see the bones in your hand.' }),
    // spin: she never knows what it'll be, either (combat.js spinWheel())
    spinner: E('The Spinner', 720, 37, 4, 12, 200, [0, 0], [['Spins the wheel', 1, 92, 'spin']],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, res: { blunt: 1.25, slash: 0.9 }, madLog: 'She gives it a much harder push.' }),
    // judge: she hits as hard as she's been hit since her last turn (combat.js judged())
    headmistress: E('The Headmistress', 740, 37, 6, 10, 200, [0, 0], [['The golden sword', 0.6, 95, 'judge']],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, res: { pierce: 1.25, slash: 0.9 }, madLog: 'She tuts.' }),
    // up: how far off the ground he hangs (stage.js draws the rest of the rope)
    acrobat: E('The Acrobat', 700, 39, 3, 10, 200, [0, 0], [['Swings back', 0, 100, 'charge', 2], ['A slap in passing', 0.7, 90]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, up: 36, size: 0.92, big: ['The big swing', 1.9, 92], res: { slash: 1.25, blunt: 0.9 }, madLog: 'The rope creaks. He\'s swinging higher, and laughing without any noise.' }),
    constable: E('The Constable', 780, 37, 8, 2, 220, [0, 0], [['Hooves', 1.5, 84, 'stun'], ['The long baton', 1.4, 88], ['Rides you down', 1.75, 76]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, res: { blunt: 1.25, pierce: 0.9 }, madLog: 'The horse stops walking, and starts to trot.' }),
    // mends: this share of his HP, at the end of every round (unless he's silenced)
    sommelier: E('The Sommelier', 680, 39, 5, 11, 210, [0, 0], [['One cup', 1, 90], ['And the other', 0.65, 90, 'double'], ['Throws it in your face', 0, 92, 'blind', 0.5], ['A strong one', 0, 92, 'weaken', 0.5]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, mends: 0.02, res: { slash: 1.25, blunt: 0.9 }, madLog: 'He stops pouring. A single drop falls. He looks at it as if it were your fault.' }),
    landlord: E('The Landlord', 760, 39, 6, 9, 220, [0, 0], [['Both chains', 0.72, 88, 'double'], ['The rings', 1.25, 88], ['One more minute', 0, 94, 'fear', 0.6], ['What\'s the hurry?', 0, 94, 'weaken', 0.6]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, res: { slash: 1.25, pierce: 0.9 }, madLog: 'He laughs so hard that he has to hold on to the wall.' }),
    // all: this blow lands on everybody (combat.js)
    stoker: E('The Stoker', 820, 38, 8, 4, 220, [0, 0], [['It all comes down', 0.8, 88, 'all', 1.4], ['A hand like a door', 1.3, 84, 'stun']],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, res: { blunt: 1.25, slash: 0.9 }, madLog: 'The fire gets brighter. The marks on his arms are getting longer.' }),
    // shine: she heals everybody: you by this share of your HP (healBy), herself by half of it
    swimmer: E('The Swimmer', 640, 39, 4, 12, 220, [0, 0], [['Shines', 0, 100, 'shine', 0.8], ['Splash', 0.6, 88], ['A cold wave', 1.05, 86]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, healBy: 0.1, res: { pierce: 1.25, blunt: 0.9 }, madLog: 'For a second, she looks as if she might cry. All the stars come out.' }),
    // haze: how much harder he is to hit than he looks (unless he's dazed)
    dogwalker: E('The Dog Walker', 660, 39, 4, 13, 220, [0, 0], [['Black dog, white dog', 0.7, 88, 'double', 1.4], ['The end of the chain', 1.15, 88], ['Grins', 0, 92, 'blind', 0.5]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, haze: 22, res: { blunt: 1.25, slash: 0.9 }, madLog: 'Now there are two of him. No, there aren\'t.' }),
    // gentle: he's a child. Nobody hurts him, they tire him out, and the words say so. heat: everybody loses this much of their HP a round, and more each time
    birthday_boy: E('The Birthday Boy', 620, 33, 3, 14, 220, [0, 0], [['Over your foot', 0.85, 88], ['Round and round', 0.5, 90, 'double'], ['The flag, in your eyes', 0, 90, 'blind', 0.4]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, gentle: true, heat: 0.012, res: {}, intro: '<b>He wants to play.</b> Nobody\'s going to hurt him: keep him busy until he\'s worn out. <u>But it\'s getting hotter, so don\'t take all day.</u>', madLog: 'He yawns, and then says he didn\'t. He pedals twice as fast.' }),
    bugler: E('The Bugler', 860, 39, 7, 10, 260, [0, 0], [['The boot', 1.1, 90], ['The flagpole', 1.35, 84, 'stun'], ['Left, right', 0.7, 90, 'double'], ['Takes a deep breath', 0, 100, 'charge', 1.1]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, big: ['One long note', 1.2, 96, 'all'], res: { slash: 1.25, pierce: 0.9 }, madLog: 'All round him, the ground is moving.' }),
    // the man behind them (story-last.js), twice. shown: he has a principle, and you can see it (it beats Mr. Grenkov's, and does nothing to Blanche's).
    // beam: his light, at one of you; beams: at everybody (combat.js, willMove())
    will: E('Will', 560, 34, 6, 12, 300, [0, 0], [['A line of light', 1.05, 90, 'beam', 1.5], ['A needle of it', 0.6, 92, 'beam2'], ['Pulls the light in', 0, 100, 'charge', 0.7]],
      { boss: true, stitched: true, kind: 'unknown', shown: true, pr: 'metanoia', lv: 10, big: ['All the light there is', 1.15, 92, 'beams'], res: { blunt: 1.25, pierce: 0.9 }, madLog: 'The light in his hands stops shaking.' }),
    // raises: when one of the dead beside him is down, he gets them up again (every raiseEvery rounds at most). risen: they come up out of the ground, at everybody. deadwall: they stand in front of him
    will_two: E('Will', 1050, 37, 7, 13, 600, [0, 0], [['A line of light', 1.15, 90, 'beam', 1.4], ['Two of them', 0.7, 90, 'beam2'], ['The ground opens', 0.75, 88, 'risen', 1.2], ['A wall of the dead', 0, 100, 'deadwall', 0.7], ['Pulls the light in', 0, 100, 'charge', 0.6]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, glare: true, raises: ['Get up', 0, 100, 'raise'], raiseEvery: 2, big: ['All the light there is', 1.25, 94, 'beams'], res: { blunt: 1.2, pierce: 0.9 }, madLog: 'Every stitch on him is shining.' }),
    dead_man: E('The dead man', 260, 30, 5, 8, 60, [0, 0], [['Both fists', 1, 88], ['Hangs on to you', 0.85, 88, 'stun']], { stitched: true, corpse: true, kind: 'unknown', hidePr: true, lv: 10, res: { slash: 1.25, blunt: 0.9 } }),
    dead_woman: E('The dead woman', 220, 28, 4, 12, 60, [0, 0], [['Nails', 0.8, 90, 'bleed'], ['Both hands', 0.55, 88, 'double']], { stitched: true, corpse: true, kind: 'unknown', hidePr: true, lv: 10, res: { pierce: 1.25, slash: 0.9 } }),
    patriarch: E('The Patriarch', 1130, 60, 8, 9, 300, [0, 0], [['The axe', 1.15, 88], ['The haft', 0.9, 92, 'stun'], ['The iron fist', 1.05, 90], ['Straight down', 1.6, 80]],
      { boss: true, stitched: true, kind: 'unknown', hidePr: true, lv: 10, big: ['The axe comes down', 2.3, 94], res: { blunt: 1.25, slash: 0.9 }, madLog: 'He takes the axe in both hands. He hadn\'t been, before.' }),
    masked_boss: E('The Kingpin', 230, 15, 6, 9, 400, [300, 400], [['Crushing blow', 1.6, 80, 'stun'], ['Chain lash', 0.8, 95, 'blind'], ['Rally', 0, 100, 'summon:assassin', 0.4], ['Slow stare', 0, 100, 'fear', 0.4]], { boss: true }),
  };
  // what some of them carry (combat.js itemMove): the same bandages, pills, spray and firecrackers you buy. Used once each;
  // whatever's left when they go down is yours
  const CARRY = { street_thug: { bandage: 1 }, gang_member: { painkillers: 1 }, rioter: { firecracker: 1 }, gang_leader: { painkillers: 2 }, club_brawler: { bandage: 1 }, debt_collector: { spray: 1 }, informant: { spray: 1 }, hacker: { spray: 1 }, yakuza_enforcer: { painkillers: 1 }, private_security: { bandage: 1, firecracker: 1 }, fanatic_cultist: { bandage: 1 }, hitman: { painkillers: 1 }, corrupt_cop: { spray: 1, bandage: 1 }, assassin: { painkillers: 1 }, sniper: { bandage: 1 }, executive: { painkillers: 2 }, masked_boss: { painkillers: 2 }, witch_velvet: { salve: 1 }, witch_lace: { spray: 1 }, witch_leather: { firecracker: 1 }, witch_goth: { salve: 1 }, witch_fang: { painkillers: 1 } };
  Object.entries(CARRY).forEach(([id, it]) => (ENEMIES[id].items = it));
  // the difficulty pass: every enemy tougher than its line above says, so a fight takes items and a plan (blocking what's
  // coming, hitting weak spots) and not just the attack button. The prologue's two are left as they are: they teach the game
  const TOUGH = { hp: 1.15, boss: 1.22, witch: 2.05, atk: 1.08 };
  Object.entries(ENEMIES).forEach(([id, e]) => {
    if (['possessed', 'possessed2', 'showman', 'lady', 'patriarch', 'vicar', 'pair', 'racer', 'tamer', 'hiker', 'spinner', 'headmistress', 'acrobat', 'constable', 'sommelier', 'landlord', 'stoker', 'swimmer', 'dogwalker', 'birthday_boy', 'bugler', 'will', 'will_two', 'dead_man', 'dead_woman'].includes(id)) return; // (and the stitched ones were weighed as they are)
    e.hp = Math.round(e.hp * (e.kind === 'witch' ? TOUGH.witch : e.boss ? TOUGH.boss : TOUGH.hp));
    if (e.atk >= 9) e.atk = Math.round(e.atk * TOUGH.atk + (e.kind === 'witch' ? 3 : 0));
  });

  // the level each one is written for. In a fight that scales (battle()'s opt.scale: missions, free roam, free battle, the
  // cemetery) they grow with you from there: GROW, per level past it (hp and xp: a share of what they have; the rest: points)
  const LV = { rioter: 2, madman: 3, gang_leader: 4, club_brawler: 4, debt_collector: 5, informant: 4, hacker: 4, yakuza_enforcer: 7, private_security: 6, fanatic_cultist: 6, hitman: 7, chemist: 8, corrupt_cop: 8, assassin: 8, sniper: 8,
    serial_killer: 10, executive: 10, masked_boss: 13, restless_worker: 2, child_spirit: 4, wailing_woman: 4, hanged_man: 4, possessed_worker: 3, bloated_mass: 5, street_ghost: 4, phone_wraith: 4, office_phantom: 4, drowning_spirit: 4, hospital_patient: 4, mad_scholar: 4, veiled_bride: 4, railway_wraith: 4, mantequero: 6, feral_hound: 6, eggspawn: 6, winged_thrall: 6, carnivorous_bloom: 6,
    hellhound: 8, horned_fiend: 8, infernal_cleric: 8, succubus: 8, brimstone_brute: 8, shadow_devil: 8, possessed_thug: 5, possessed_punk: 5, possessed_bouncer: 5, possessed_guard: 5, possessed_officer: 5, possessed_executive: 5, mv_daemon: 7, mv_true: 7,
    witch_velvet: 8, witch_lace: 8, witch_leather: 8, witch_goth: 8, witch_fang: 8, infant_revenant: 9, showman: 10, lady: 10, patriarch: 10, vicar: 10, pair: 10, racer: 10, tamer: 10, hiker: 10, spinner: 10, headmistress: 10, acrobat: 10, constable: 10, sommelier: 10, landlord: 10, stoker: 10, swimmer: 10, dogwalker: 10, birthday_boy: 10, bugler: 10, will: 10, will_two: 10, dead_man: 10, dead_woman: 10 };
  Object.entries(ENEMIES).forEach(([id, e]) => (e.lv = LV[id] || 1));
  const GROW = { hp: 0.36, xp: 0.12, atk: 2.3, def: 0.6, agi: 1.3 };

  // the damage type of each enemy attack the player takes (everything else is blunt)
  const ATK_TYPE = {
    'Bite': 'pierce', 'Fangs': 'pierce', 'Snaps shut': 'pierce', 'Gore': 'pierce', 'Maul': 'slash', 'Long nails': 'slash', 'Claws': 'slash', 'Long claws': 'slash', 'From behind': 'slash',
    'The knife': 'slash', 'Her hair': 'slash',
    'Knife slash': 'slash', 'Tanto slash': 'slash', 'Iai strike': 'slash', 'Ritual dagger': 'pierce', 'Meat cleaver': 'slash',
    'Knife flick': 'slash', 'Box cutter': 'slash', 'Aimed shot': 'pierce', 'Quick shot': 'pierce', 'Cleaver': 'slash',
    'Hack and hack': 'slash', 'Clawing grief': 'slash', 'Bile': 'pierce', 'Broken bottle': 'slash', 'Spiked fist': 'pierce', 'Acid flask': 'slash', 'Taser': 'pierce', 'Grab and bite': 'pierce',
    'Black dog, white dog': 'pierce', 'Her turn': 'slash', 'The lion bites': 'pierce', 'The golden sword': 'slash',
    'A line of light': 'pierce', 'A needle of it': 'pierce', 'Two of them': 'pierce', 'All the light there is': 'pierce', 'Nails': 'slash',
    'The axe': 'slash', 'Straight down': 'slash', 'Raking claws': 'slash', 'Four hands': 'slash', 'Pounce': 'slash', 'Both paws': 'slash', 'Vines': 'slash', 'Bottle smash': 'slash', 'Wheel spin': 'slash', 'The rings': 'slash',
    'Clutch & bite': 'pierce', 'Too many legs': 'pierce', 'Icy tears': 'pierce', 'Tail': 'pierce', 'Pinch': 'pierce', 'Cold fingers': 'pierce', 'The flagpole': 'pierce', 'Cheap shot': 'pierce',
    'Cane-sword': 'slash', 'Hatpin': 'pierce', 'Athame': 'pierce', 'Iron stake': 'pierce',
  };

  // what can drop after a fight that isn't part of the story, by tier (battle()'s opt.tier)
  const LOOT = [
    ['club', 'knuckles', 'beanie', 'hoodie', 'jeans', 'sneakers', 'fingerless', 'sling'],
    ['hunting_knife', 'nail_bat', 'balaclava', 'track_jacket', 'track_pants', 'hand_wraps', 'skate_shoes', 'throwing_knife'],
    ['dagger', 'whip', 'bike_helmet', 'leather_jacket', 'cargo', 'leather_gloves', 'combat_boots', 'weighted_gloves', 'spear', 'mace'],
    ['kunai', 'sabre', 'hockey_mask', 'gas_mask', 'padded_vest', 'knee_pads', 'running_shoes', 'bow', 'chain', 'broadsword'],
    ['crossbow', 'axe', 'riot_helmet', 'stab_vest', 'kevlar', 'armoured_trousers', 'tactical_gloves', 'steel_toes', 'sledgehammer', 'katana'],
  ];

  // free battle's human enemies, by tier: the street, and the ones in charge of it
  const STREET = [
    ['street_thug', 'gang_member', 'rioter', 'madman'],
    ['club_brawler', 'debt_collector', 'informant', 'hacker'],
    ['private_security', 'fanatic_cultist', 'hitman', 'madman'],
    ['corrupt_cop', 'assassin', 'sniper', 'informant'],
    ['private_security', 'hitman', 'sniper', 'assassin'],
  ];
  const STREET_BOSSES = [['gang_leader'], ['gang_leader', 'yakuza_enforcer'], ['yakuza_enforcer', 'chemist'], ['serial_killer', 'executive'], ['serial_killer', 'executive', 'masked_boss']];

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
  // infernal: an eidolon, teran or daemon, or someone carrying one (the possessed). Their every move
  // is supernatural, and so are oath skills. Supernatural damage is super effective against people with
  // no principle (thugs, you before your oath); against a principle, it follows the ring
  const infernal = (e) => !!(e && (e.spirit || e.aura || e.hidePr || e.shown || e.kind === 'teran' || e.kind === 'daemon'));
  const P_HUMAN = 1.5;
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
  // the oath skills: one attack and two that help, protect or hold somebody back, for each principle (the hero's, once he swears).
  // oathbuff: buff = statuses on whoever it covers (both: the whole party), heal = share of max HP, cleanse = statuses cleared
  // (brief: what a phone's list says under the name, where there's no room for all of txt.)
  // the hero's oath skills: each principle lends him the power of something from a church.
  // Kratos: the church grim. Metanoia: the gargoyle. Harmonia: the bells. Genesis: the churchyard yew.
  // Gnosis: stained glass. Apeiron: the pilgrim. give: SP for everybody else in the party
  const OATH_SKILLS = {
    kratos: [
      { id: 'hound', name: 'Black Hound', brief: 'Hits harder the more hurt they are: up to double.', sp: 6, pow: 1.6, hunt: 1.3, acc: 95, oath: true, pose: 'special', txt: 'The churchyard grim lunges with you. Hits harder the more hurt the target is: up to about double, on one that\'s nearly finished.' },
      { id: 'omen', name: 'Death Omen', brief: '3 rounds, one enemy: weak spots shown, more crits on it, 25% less from it.', sp: 4, kind: 'omen', pose: 'special', txt: 'The grim fixes its eyes on one enemy for 3 rounds. Its principle and weak spots are revealed, the whole party lands critical hits on it far more often, and it\'s afraid: its hits do 25% less.' },
      { id: 'howl', name: 'Howl', brief: 'Party, 3 rounds: +30% damage. Clears fear and weakness.', sp: 5, self: true, kind: 'oathbuff', both: true, buff: { howl: 3 }, cleanse: ['fear', 'weaken'], pose: 'special', say: 'Behind all of you, the grim puts its head back and howls. You feel it in your ribs. You want to howl back.', txt: 'The grim howls, and it gets into everybody\'s blood. For 3 rounds the whole party hits 30% harder. Shakes off fear and weakness.' },
      { id: 'hunt', name: 'The Wild Hunt', brief: 'Hits every enemy, never misses, harder on the hurt ones.', lvl: 15, sp: 12, pow: 2.05, hunt: 0.8, all: true, sure: true, oath: true, pose: 'special', txt: 'Not one grim: every grim there has ever been. They go through every enemy, never miss, and bite harder the more hurt somebody already is.' },
    ],
    metanoia: [
      { id: 'stone', name: 'Stone Skin', brief: 'This round and the next: 65% less damage, and hits give you SP.', sp: 4, self: true, kind: 'stone', pose: 'special', txt: 'You turn to stone for this round and the next, like the gargoyles on the roof. Hits do 65% less, nothing makes you bleed or stuns you, and the pain turns into SP.' },
      { id: 'spout', name: 'Waterspout', brief: 'A heavy blast. Can knock down; spirits take 50% more.', sp: 6, pow: 2.0, acc: 95, knock: 40, holy: 1.5, oath: true, pose: 'special', txt: 'Rain pours through you, the way it pours through a gargoyle\'s mouth, and comes out blessed. A heavy blast at one enemy that can knock it down; spirits take 50% more.' },
      { id: 'runoff', name: 'Runoff', brief: 'Party: heals 18%. What\'s wrong with you goes onto them.', sp: 5, self: true, kind: 'runoff', heal: 0.18, pose: 'special', txt: 'Clean rain washes the whole party down and heals 18% of max HP. Whatever comes off you (bleeding, blindness, fear, weakness) goes down the gutter, and out over every enemy.' },
      { id: 'living', name: 'Living Stone', brief: '3 rounds: 65% less damage, and your own blows are Metanoia, +25%.', lvl: 15, sp: 10, self: true, kind: 'living', rounds: 4, pose: 'special', txt: 'You turn to stone, and this time you don\'t stop moving. For 3 rounds hits on you do 65% less and feed you SP, and your own blows are supernatural and land a quarter harder.' },
    ],
    harmonia: [
      { id: 'toll', name: 'Toll', brief: 'Hits every enemy, never misses, often dazes. Spirits take 50% more.', sp: 6, pow: 1.4, all: true, sure: true, stun: 35, holy: 1.5, oath: true, pose: 'special', txt: 'One deep stroke of a bell nobody can see. Hits every enemy and never misses (you can\'t dodge a sound); often dazes. Spirits take 50% more: bells drive them off.' },
      { id: 'angelus', name: 'Angelus', brief: 'Party, 2 rounds: 60% less damage. Clears fear and the rest.', sp: 5, self: true, kind: 'oathbuff', both: true, buff: { aegis: 2 }, cleanse: ['fear', 'weaken', 'blind', 'stun'], pose: 'special', say: 'The Angelus rings out, and the air goes still and golden around all of you.', txt: 'The bell that calls everyone home. The whole party takes 60% less damage for 2 rounds, and shakes off fear, weakness, blindness and stuns.' },
      { id: 'curfew', name: 'Curfew', brief: '3 rounds: every enemy moves last, misses more, is easier to hit.', sp: 4, all: true, kind: 'curfew', rounds: 3, pose: 'special', txt: 'The bell that sends everybody home. For 3 rounds every enemy is slowed: they move after all of you, miss more often, and are easier to hit.' },
      { id: 'sanctuary', name: 'Sanctuary', brief: 'Party, this round and the next: 75% less damage, and nobody can fall.', lvl: 15, sp: 12, self: true, kind: 'oathbuff', both: true, buff: { sanct: 2 }, cleanse: ['fear', 'weaken', 'blind', 'stun', 'bleed'], pose: 'special', say: 'Church doors close behind all of you, high and heavy. Nothing out there has any say in here.', txt: 'Behind these doors, nobody falls. For this round and the next, the whole party takes 75% less damage, and nobody\'s HP can go below 1. Clears bleeding, fear and the rest.' },
    ],
    genesis: [
      { id: 'bough', name: 'Yew Bough', brief: 'Party: heals 20%, then 10% a round for 3 rounds.', sp: 6, self: true, kind: 'oathbuff', both: true, heal: 0.2, regen: 3, cleanse: ['bleed'], pose: 'special', say: 'Dark green boughs close over all of you, old as the churchyard. The bleeding stops.', txt: 'The thousand-year-old yew shelters the whole party: heals 20% of max HP now, and 10% more at the end of each of the next 3 rounds. Stops bleeding.' },
      { id: 'berries', name: 'Yew Berries', brief: 'Poisons for 4 rounds. Stacks three times.', sp: 5, pow: 0.9, acc: 95, poison: true, oath: true, pose: 'special', txt: 'Everything about the yew is poison. A hit that poisons: it loses HP at the end of every round for 4 rounds. Stacks up to three times.' },
      { id: 'ivy', name: 'Churchyard Ivy', brief: '3 rounds, one enemy: hits 20% less hard, and its HP feeds whoever needs it.', sp: 4, kind: 'ivy', rounds: 3, soft: 0.2, take: 0.022, pose: 'special', txt: 'Ivy climbs one enemy and holds on. For 3 rounds its blows do 20% less, and at the end of each round the ivy drinks some of its HP and gives it to whoever needs it most.' },
      { id: 'yew', name: 'Thousand-Year Yew', brief: 'Party: heals 50%, then 10% a round. Every enemy is poisoned twice over.', lvl: 15, sp: 12, self: true, kind: 'yew', heal: 0.5, regen: 3, poison: 2, pose: 'special', txt: 'The whole tree, all thousand years of it, over all of you. Heals half of everybody\'s HP now, and 10% more at the end of each of the next 3 rounds. Its roots go the other way, and poison every enemy twice over.' },
    ],
    gnosis: [
      { id: 'rose', name: 'Rose Window', brief: '3 rounds, every enemy: weak spots shown, +30% damage, maybe blinded.', sp: 5, all: true, kind: 'window', pose: 'special', txt: 'Light pours through a great round window of coloured glass. For 3 rounds every enemy stands in it: their weak spots are revealed, everyone\'s hits on them do 30% more, and each may be blinded.' },
      { id: 'shatter', name: 'Shatterglass', brief: '4 shards at one enemy. Always critical if it\'s in the light, or exposed.', sp: 6, pow: 0.75, hits: 4, acc: 90, critOpen: true, oath: true, pose: 'special', txt: 'The window breaks over one enemy: four shards. Always critical hits on an enemy that\'s in the light, or that somebody else has just left exposed.' },
      { id: 'candle', name: 'Votive Light', brief: 'Party, 3 rounds: nobody misses, +20% crits. Clears blindness.', sp: 4, self: true, kind: 'oathbuff', both: true, buff: { candle: 3 }, cleanse: ['blind'], pose: 'special', say: 'One after another, small candles light themselves in the dark, one for each of you. You can see everything.', txt: 'A candle for each of you. For 3 rounds nobody in the party misses, and critical hits land 20% more often. Clears blindness.' },
      { id: 'epiphany', name: 'Epiphany', brief: '2 rounds: every hit finds a weak spot. +40%, and one more move.', lvl: 15, sp: 11, all: true, kind: 'epiphany', rounds: 2, pose: 'special', txt: 'For a moment, you see everything. For this round and the next, every hit on every enemy finds a weak spot: it does 40% more, puts them down (bosses keep their feet), and gives whoever landed it one more move.' },
    ],
    apeiron: [
      { id: 'road', name: 'The Long Road', brief: 'Never misses. Harder every round: up to double.', sp: 6, pow: 1.5, road: 0.2, roadMax: 1, sure: true, oath: true, pose: 'special', txt: 'Every mile you\'ve walked behind one blow. Never misses, and hits harder the longer the fight has gone on: up to double, from the sixth round.' },
      { id: 'shell', name: 'Scallop Shell', brief: 'Party, 3 rounds: enemies miss far more often.', sp: 5, self: true, kind: 'oathbuff', both: true, buff: { mirage: 3 }, cleanse: ['fear', 'blind'], pose: 'special', say: 'A pilgrim\'s shell glows at your collar: safe passage, for all of you.', txt: 'The pilgrim\'s badge, and the safe passage it promises. For 3 rounds enemies miss the whole party far more often. Clears fear and blindness.' },
      { id: 'shrine', name: 'Wayside Shrine', brief: 'Party: heals 12%, and 4 SP for the others.', sp: 5, self: true, kind: 'oathbuff', both: true, heal: 0.12, give: 4, pose: 'special', say: 'For a moment there\'s a little stone shrine at the side of the road, with a lamp in it, and a bench. You all sit down. Nobody else noticed you were gone.', txt: 'Somewhere to rest, on a road that hasn\'t got an end. Heals the whole party 12% of max HP, and gives the others 4 SP each.' },
      { id: 'end', name: 'World Without End', brief: 'The whole party moves again, right now, 25% harder. Once a round.', lvl: 15, sp: 9, self: true, kind: 'again', pose: 'special', txt: 'However far this round had to go, it goes a little further. The whole party gets another move, right now, and it lands 25% harder. That means you as well. (On your own, you get two.) Once a round.' },
    ],
  };


  return { COMBOS, COMBO_SP, TYPES, BASIC, WEAPONS, SWEEP, GEAR, CLOTHES, SLOTS, SKILLS, ABILITIES, AB_GROUPS, kindOf, ALLIES, ALLY_SKILLS, ITEMS, ENEMIES, GROW, ATK_TYPE, LOOT, STREET, STREET_BOSSES, PRINCIPLES, RING, BEATS, principleMul, weakTo, infernal, P_HUMAN, ATTRS, PR_ATTR, OATH_BONUS, WEAPON_BONUS, JOBS, OATH_SKILLS };
})();
