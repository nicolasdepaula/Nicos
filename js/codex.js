// The codex: terms, enemy notes and character profiles, unlocked as the story reaches them.
// at: how far the story has to be (see prog() below: 0 prologue, 1-6 chapter 1 up to Chainer Street,
// 10-17 chapter 1 from the phone call on, 20 chapter 2), or a function of the save. Text: plain, short, spoiler-free up to that point.
window.DX = window.DX || {};
DX.codex = (() => {
  // ---------------------------------------------------------------- terms
  // [id, group, name, at, text (or a function of the save)]
  const TERMS = [
    // the world
    ['raincourt', 'The city', 'Raincourt', 0, `Three million people, eleven bridges, and rain that never quite stops. A hundred years ago the mills and shipyards along the river Vell made it the workshop of the whole country. The mills are gone; the money moved downtown, into glass towers and cranes that never seem to finish anything.`],
    ['oldtown', 'The city', 'Old Town', 1, `Across the Vell, where the century hasn't quite turned: gas lamps on iron brackets, brick terraces, cobbled lanes and the great dome of St. Aldric's over the rooftops. Victorian, and stubborn about it.`],
    ['lantern', 'The city', '9 Lantern Row', (S) => !!S.metG, `Mr. Grenkov's house in Old Town. Big green door; ring twice. Whoever answers will tell you he's never heard of Mr. Grenkov. Inside: books, drawings, and tea you will regret.`],
    ['chainer', 'The city', 'Chainer Street site', 3, `A construction site ten minutes' walk from Lantern Row. Work stopped months ago, after the crew swore the place was haunted. For once, the crew was right.`],
    ['commercial', 'The city', 'The commercial district', 11, `The newer side of Raincourt: shop fronts, offices, plane trees along wide avenues, and buses that actually stop there. Blanche keeps her office at 14 Stillwater Lane, second floor.`],
    ['hollin', 'The city', 'The house on Hollin Road', 13, `An abandoned house at the end of a dead-end street on the far side of the city. Nobody has lived there for ninety years, and there's been no power since before the war, yet the porch light is on. The police put tape around it a few weeks ago: teenagers keep breaking in on dares, looking for an adventure.`],
    // the unseen
    ['exorcists', 'The unseen', 'Exorcists', 2, `People who see what moves between the streetlights, and deal with it. "Fewer robes. More bruises," according to Mr. Grenkov. The road to becoming a true one is long, hard and dangerous.`],
    ['sight', 'The unseen', 'The sight', 2, `Most people never see a spirit: they feel a chill, a bad mood, a sudden urge to cross the street. A few see colour, shape and smoke, and the spirit sees them back. Only those with the sight can become exorcists. One in a great many.`],
    ['spirits', 'The unseen', 'Spirits', 3, `Eidolons, terans and daemons: things that crawled out of hell, or somewhere next door to it. They don't tire, they don't scare, and they don't stop. Fists go straight through them, and ordinary steel barely scratches them.`],
    ['eidolons', 'The unseen', 'Eidolons', 3, `The weakest kind of spirit: scraps, lost things. Most aren't even malicious; they drift, whisper and cling. But they can slip inside a person and turn up everything bad in them: anger, hunger, spite. When people say a place is haunted, it usually means eidolons are taking it over.`],
    ['possession', 'The unseen', 'Possession', 3, `A spirit wearing someone "like a coat". The possessed get stronger, angrier, and a red aura burns around them that only the sight can see. Beat them down and the spirit tears loose. The person underneath usually wakes up with a headache and no memory of it.`],
    ['principles', 'The unseen', 'Principles', (S) => !!(S.seen && S.seen.principles), `Every eidolon, teran and daemon has a principle, one of six. An exorcist takes one on with their oath; a blessed weapon can carry one too. Each principle is strong against two others and weak against two, so who fights what matters as much as how hard they hit. A hit whose principle beats the target's leaves it exposed until the round ends: the rest of the party's hits on it do 20% more, so open with whoever has the advantage. Isabella explained it in about thirty seconds, in the middle of a fight, and was furious that Grenkov hadn't.`],
    ['attributes', 'The unseen', 'Attributes', 0, `Six attributes, one for each principle. Might (Kratos): damage. Guard (Harmonia): less damage taken, stronger blocks, less bleeding. Vitality (Genesis): max HP, and more from every heal. Insight (Gnosis): accuracy, crits, and spotting weak points. Agility (Apeiron): hitting, dodging, running. Will (Metanoia): max SP, oath skills, holy water, and shaking off stuns. A principle weapon adds +1 to its attribute; an exorcist's oath adds +2 to theirs. Every level brings one attribute point to place yourself, from ☰ → Party → Status.`],
    ['terans', 'The unseen', 'Terans', 3, `Beasts. Violent, mindless and always hungry. They feed on human flesh, and some on stranger things: fear, grief, memories, joy. A teran can eat your happiness and leave you breathing. You don't reason with a teran. You put it down.`],
    ['daemons', 'The unseen', 'Daemons', 3, `The worst of them. Clever, patient; they lie beautifully and plan even better. Riots, wars, families tearing themselves apart: to a daemon it's a banquet, and they're very good at cooking it up themselves. Don't let the pitchfork fool you.`],
    ['angels', 'The unseen', 'Angels', 10, `Real, apparently. Wings optional. An angel lends a sliver of what it is to the exorcist sworn to it. You don't go looking for one: they come to you, and only to someone they already see as an exorcist.`],
    ['oaths', 'The unseen', 'Oaths', 10, `A pact sworn with an angel. You bind yourself to it, and in return it lends you its power: that's where oath skills come from. Not from practice. Every exorcist worth the name is sworn to one.`],
    ['yelahiah', 'The unseen', 'Yelahiah', 10, `The angel Isabella is sworn to, as the de Torquemada have been for generations. "It's tradition," she says, like it's a family recipe.`],
    ['torquemada', 'The unseen', 'The de Torquemada', 10, `One of the most prestigious families in the exorcist world. Half the old books on Mr. Grenkov's shelves have one of them scribbled in the margins. Isabella would rather you didn't bring it up.`],
    ['exweapons', 'The unseen', 'Exorcist weapons', 13, `More than consecrated steel, according to Isabella: "Steel doesn't come when you call it." The de Torquemada keep two. Isabella carries one, Colada: a sword, and the swords that come when she calls them; the other is with her sister, the head of the house.`],
    ['chapter', 'The unseen', 'The Raincourt exorcists', 20, (S) => `Not many. Mr. Grenkov is the senior exorcist of the city; Blanche is his second, and in charge when he's away. After them come two more, the most experienced of the rest: ${S.seen && S.seen.john ? 'John Bellarmine, third in line and the only priest among them, and Winnie, the witch hunter, fourth' : S.seen && S.seen.winnie ? 'Winnie, the witch hunter, and one you haven\'t met yet' : 'you haven\'t met either of them yet'}. Sayu and Kaz joined together, young; Sayu is a step above both Kaz and Isabella, who came to the city a few years ago and was the newest, until you.`],
    ['ranks', 'The unseen', 'Ranks', (S) => !!(S.seen && S.seen.rank), `Zero to five stars, for exorcists and infernal creatures alike: a way of keeping tabs on who is strongest. No stars: no principle, or no control over it (ordinary people, most witches). One: can hold their own with an oath skill, or something like it (apprentices, some witches, weak creatures). Two: makes good use of them (most exorcists, tricky creatures). Three: clearly in control. Four: a master. Five: a legend. Mr. Grenkov drew a chart. It didn't help.`],
    ['missions', 'The unseen', 'Missions', 13, `They take time: hours, sometimes all night. Once you're in, you don't leave until the job is done: a half-cleared place is worse than an untouched one. First you investigate: how many eidolons, what kind, and why they're there. Something always holds them.`],
    ['consecrated', 'The unseen', 'Consecrated steel', 4, `Blessed blades, like Isabella's Colada and the knife she lent you. They cut what shouldn't be there: spirits take full damage from them, and the possessed too. An oath runs through them as well: an oath skill hits harder with one in your hand, and the better the weapon, the more so. No ordinary shop sells it. Purrsec isn't an ordinary shop.`],
    ['holywater', 'The unseen', 'Holy water', 4, `Does nothing at all to the living, except make them wet. To a spirit, or to whatever is wearing a body, it burns: 22 damage, from the fight menu. Blanche sells it.`],
    ['witches', 'The unseen', 'Witches', (S) => !!(S.seen && S.seen.witches), `Not old women on broomsticks: anyone, of any age, who decided black magic was a good idea. People who call on spirits, make monsters or summon daemons are all witches, to an exorcist. They're only human, with no principle of their own, but they carry consecrated weapons, and those follow the ring like anything else. Some are sorry after a good bonk on the head. Some are too far gone. Winnie Speyer is the best witch hunter in Raincourt, and will tell you so.`],
    ['revenants', 'The unseen', 'Revenants', (S) => !!(S.seen && S.seen.revenant), `Eidolons that come back. Most of the dead stay put; open the wrong tomb with black magic and some don't. A revenant can change its principle in the middle of a fight, back and forth, and it gets stronger every night it's left alone. Caught early, it's a bad night. Caught late, it's a disaster.`],
    ['cassian', 'The unseen', 'St. Cassian\'s College', (S) => !!(S.seen && S.seen.cassian), `A religious school on the far side of the city, with a dome, a fountain and more chandeliers than a school needs. Its corridors are split into quarters, each with its own banner. Isabella studies here. Something in the Gryphon Quarter has been off since the day before John Bellarmine brought you.`],
    // fighting
    ['hpsp', 'Fighting', 'HP and SP', 0, `HP is how much punishment you can take; at 0 you go down. SP is your energy: skills cost it, and Block gets 3 of it back. Bandages and painkillers heal HP, energy drinks restore SP. Blanche heals the whole party for free.`],
    ['turns', 'Fighting', 'Turns', 0, `Everyone in the fight moves once a round, and whoever has the most Agility goes first; the faces along the top show the order. A boss facing three of you moves twice. Under each enemy's name is what it means to do, so read that before you pick an attack, a skill, an item, Block (half damage, and 3 SP back) or Flee. Bosses don't let you flee, and dazed or downed enemies can't chase you.`],
    ['weakhit', 'Fighting', 'Weak spots and All-out attacks', 0, `Hit an ordinary enemy where it's weak (a damage type it can't take, or a principle that beats its own) and it goes Down: it loses its turn, and you get one more move straight away. Put every one of them Down and you can finish with an All-out attack: everyone piles in at once. A boss never goes Down, but it still gives you that extra move, once a round.`],
    ['combos', 'Fighting', 'Combos', (S) => Object.keys(S.affEv || {}).length > 0, `At five hearts, a friend who fights beside you learns to fight with you, not just near you. Once a fight, for 8 SP each, the two of you can pull off a combo together: it's at the bottom of your Oath Skills.`],
    ['types', 'Fighting', 'Damage types', 0, `Every ordinary attack is Slash, Blunt or Pierce. Slash can make them bleed; Blunt can daze them; Pierce goes through armour and crits more. People (thugs, you, other exorcists) take all three the same: only gear changes that, and some pieces resist one type in particular. Eidolons, terans and daemons each take more of some types and less of others. Find out by hitting them: weak spots show up on their tag and in the enemy notes. Mid-fight, tap an enemy to read its notes.`],
    ['supernatural', 'Fighting', 'Supernatural attacks', 0, `Oath skills, and everything an eidolon, teran or daemon does, are supernatural, whether they hit like a fist or like nothing on earth. Against an ordinary person they're super effective (half as much again). Against an infernal creature, or an exorcist, they follow the principles instead: strong against two, weak against two. So until you swear an oath, a spirit's every blow hits you hard. Fists and plain steel carry no principle; consecrated weapons carry their own.`],
    ['status', 'Fighting', 'Status effects', 0, `Bleeding and poison: damage every turn (bandages stop bleeding). Dazed or knocked down: loses a turn, and is easier to hit. Blind: misses a lot. Shaking hands: your aim gets worse. Weakened: you hit softer. Enraged: an enemy hits harder. Silenced: an enemy can't hex, chant or call for help, only swing. Some bosses wind up a huge blow first: Block when you see it coming.`],
    ['levels', 'Fighting', 'Levels and new moves', 0, `Fights give XP. Each level makes you and your companions stronger and gives you an attribute point (☰ → Party → you → Status). New moves come on their own at certain levels: what's coming is listed under each of you, in Status. A glowing ! on the menu means you have a point to spend.`],
    ['abilities', 'Fighting', 'Abilities', (S) => !!(S.seen && S.seen.library), `Passive strengths, learned from the books in Mr. Grenkov's library: one ability point every second level, spent in ☰ → Party → you → Abilities. Each book can be read five times over. The first four ranks add up; the fifth teaches its special. Not to be confused with oath skills: those are lent by an angel, and used in a fight.`],
    ['gear', 'Fighting', 'Gear', 0, `Six slots each: weapon, head, torso, legs, hands, feet. Gear drops from fights and the streets; Purrsec sells it, and buys whatever you're done with for a little cash. Equip it from ☰ → Party → Gear; the list shows what each piece would change.`],
    ['oathskills', 'Fighting', 'Oath skills', 3, `Moves lent by an angel. Your companions have theirs. Yours stay locked until you swear an oath. Every oath is good for three to begin with: one to hurt them, and two to help, protect or get in the way. A fourth comes at level 15, and it's the big one. No oath, no oath skills (and the moves you learn by levelling up sit beside them, locked too).`],
  ];

  // ---------------------------------------------------------------- enemies
  // kind and a note for each; met / beaten come from the save (S.dex)
  const ENEMIES = {
    street_thug: ['Human', `Fifth Street's finest. Swings wild, headbutts when he's losing. Not evil, mostly. Just bored and broke.`],
    gang_member: ['Human', `A hoodlum with a staff and too much confidence.`],
    rioter: ['Human', `Bottle in one hand, brick in the other. Throws both.`],
    madman: ['Human', `Spiked gloves and a scream that rattles your teeth. Flails twice when cornered.`],
    gang_leader: ['Human · boss', `Holds court behind the laundromat, calls the boys when it goes badly, and stamps on whoever is down.`],
    club_brawler: ['Human', `Built like a door and about as easy to move. Grabs you first, then hits you.`],
    debt_collector: ['Human', `Knife in one pocket, your wallet in the other, given half a chance.`],
    informant: ['Human', `Fast hands, faster feet, and sand for your eyes. Runs when it goes badly.`],
    hacker: ['Human', `A taser and your home address. Runs when it goes badly.`],
    yakuza_enforcer: ['Human · boss', `A quiet man with a short sword who collects from the clubs. Patient, deadly with the tanto, and he steadies himself when he's hurt.`],
    private_security: ['Human', `Armour, a rifle stock, and a flashbang for when it goes wrong.`],
    fanatic_cultist: ['Human', `Chants himself into a frenzy, then comes at you with a ritual dagger.`],
    hitman: ['Human', `Iron palms and a meat cleaver, and he swings the cleaver like he means it.`],
    chemist: ['Human · boss', `Cooks the stuff poisoning the city in a shipping container. Acid, fumes, and whatever he's huffing.`],
    corrupt_cop: ['Human', `Badge, nightstick, cuffs. The cuffs are the worst part.`],
    assassin: ['Human', `Butterfly knife, box cutter, no hesitation. Quick.`],
    sniper: ['Human', `Deadly at range, clumsy up close. Get to him before he lines up the shot.`],
    serial_killer: ['Human · boss', `People keep vanishing near the old butcher shop. He giggles. The cleaver finds you.`],
    executive: ['Human · boss', `Forty floors up, with a golf club. Calls security first, then his lawyers.`],
    masked_boss: ['Human · boss', `Gold chains, a slow stare, and every gang in Raincourt on the payroll.`],
    possessed: ['Possessed', `The big man from the alley, with something inside him. Red aura, crushing grip. Nothing you did that night even scratched him.`],
    possessed2: ['Possessed', `The same big man, still wearing his passenger. With Sayu's golden light on you, he could finally be hurt. Afterwards, he had no idea where he was.`],
    restless_worker: ['Eidolon', `A lost thing that drifts around the Chainer Street site in a builder's shape. Cold hands and a wail. Fists go straight through it: use consecrated steel or holy water. A heavy blow breaks it apart; a point mostly passes through.`],
    possessed_worker: ['Possessed · boss', `A site foreman an eidolon got into, and the one holding the others at Chainer Street. The thing in him knows an exorcist when it sees one: it goes for Isabella first. Raises his shovel before his big swing: Block when he does.`],
    child_spirit: ['Eidolon', `A little girl in a frayed dress, clutching a teddy bear. Cold hands, and a giggle somewhere in the dark. The house on Hollin Road is full of them. A blade parts her like smoke; a point slips through.`],
    wailing_woman: ['Eidolon', `A woman sobbing in the kitchen of the house on Hollin Road, hair floating around her as if she were underwater. Her grief cuts. Blows sink into her like water; a blade does better.`],
    bloated_mass: ['Teran · boss', `Several corpses, grown together into one heaving thing, in a cellar under the backyard on Hollin Road. Too many eyes, too many mouths. It heaves itself up before it drops its whole weight on you: Block when it does. Blades bite into it deeper than blunt blows.`],
    mv_daemon: ['Daemon · boss', `A bored woman in a leather jacket, by the jukebox of a dive bar. She makes people see their worst fear in each other, then sits back and watches. Her principle can't be read: something blocks the view. Blows glance off her; a point gets in.`],
    mv_true: ['Daemon · boss', `The same daemon, out of her human shape: four arms, a tail, and a miasma so thick oaths choke on it. Very strong. She winds up before her frenzy: Block when she does. Her principle is still hidden. Her hide shrugs off blows; a point gets in.`],
    witch_velvet: ['Human · witch', `Frock coat, cravat, eyeliner: dressed for a funeral in another century. A sword in his cane, rot in his hexes, and he talks to the dead to patch himself up. Silence him and he's just a man with a stick.`],
    witch_lace: ['Human · witch', `Ribbons, lace and platform boots, and a hatpin she knows exactly where to put. Her curses frighten and blind. She'd pass for any girl in town, which is rather the point.`],
    witch_leather: ['Human · witch', `Leather, fishnets and a chain she swings twice before you see it once. Chants herself into a fury, and her kiss leaves you weak.`],
    witch_goth: ['Human · witch', `Black everything, a ritual knife and a pocket full of grave dirt for your eyes. The youngest-looking of them, and not the least dangerous.`],
    infant_revenant: ['Eidolon · revenant', `A baby's eidolon, called back out of its tomb by somebody else's black magic. Cold hands, a scream that goes through walls, and already the revenant's trick: it changes its principle, then changes it back. Small. Not weak.`],
    stitched_girl: ['Unknown', `She was hiding in the girls' toilet at St. Cassian's: a girl in a long red coat, frightened of everybody, with stitches all over her. No energy John could name. A white light nobody could explain. Every blow landed and none of them did anything, and then she fainted by herself. Not an eidolon. Not a daemon. A teran, John says, because nothing else is left.`],
    showman: ['Unknown', `A man in a red coat and a red hat, doing tricks at a street fair. Purrsec's "cup guy", who had been dead for months, and everybody could see him. White skin, neat dark stitches, the girl's eyes. He fights with whatever is on his table, two things a turn: a cup (it mends him) and a knife, then a coin (while it burns, it takes half of every blow) and a stick (the one to Block). He won't stay down while there's a cup left. His seams don't like a blade: hit them, and something falls off the table. When it's empty, so is he.`],
    lady: ['Unknown', `A woman in a pale blue dress, in a chair in an empty library that had been empty a moment before. Her face was Irene's, a friend of Blanche's who died five years ago. White skin, neat dark stitches, the girl's eyes. At a quarter of her health she counts her stitches under her breath, and when she gets to the end she's as good as new, every single time. Finish her off before she does, or make her lose count: daze her, or silence her. A point finds the seams.`],
    patriarch: ['Unknown', `A huge old man in armour, waiting in the rain behind the pillars of the Town Hall, with an axe as tall as you are. White skin, neat dark stitches, the girl's eyes. No tricks at all: he hits you, and then he hits you again. When the axe goes up over his head, Block, or get Sayu's wing in front of whoever he's looking at. Blows shake him more than blades do. By far the strongest of them so far.`],
    vicar: ['Unknown', `A priest from no church anybody knows, in the old chapel behind the cemetery, with a golden staff as tall as he is. He knocks it on the floor and mends a little. People will kneel for hours to hear him say nothing at all. A blade finds the seams.`],
    pair: ['Unknown', `A man and a woman on Lantern Row, stitched together at the fingers, with one pair of red wings between the two of them. They hit together, one after the other. They looked sorry about it. A blade finds the seams.`],
    racer: ['Unknown', `A young woman in goggles, and a motorbike with nothing inside it. She's very fast. When she revs it, she's coming straight at you next round: Block. A point finds the seams.`],
    tamer: ['Unknown', `A boy in a red scarf, with his hand on the head of a lion, in the garden on Hollin Road. He never hit anybody. He never had to. The lion bites hard, and its roar takes the heart out of you. A point finds the seams.`],
    hiker: ['Unknown', `An old man in a white hood, all by himself in the empty house, with everything he owns on his back. He shines his torch right in your eyes. The rucksack is heavier than it looks. Blows find the seams.`],
    spinner: ['Unknown', `A woman in red and gold, under the station clock, with a golden wheel on the tips of her fingers. You never know what's coming: a tap, a terrible blow, or a bit of luck for one of you. Nor does she. Blows find the seams.`],
    headmistress: ['Unknown', `A stern woman at the end of a school corridor, with one hand on a golden sword. She gives back what she's given: the more you've hurt her since her last turn, the harder she hits. Go easy, or Block. A point finds the seams.`],
    acrobat: ['Unknown', `A man hanging upside down from the scaffolding on Chainer Street, by the feet, delighted. When he swings back, he's going to come down again: Block. A blade finds the seams.`],
    constable: ['Unknown', `A mounted policeman going round and round the old cemetery on a white horse, with nothing but teeth under his visor. He's never in a hurry, and he hits like a train. Blows find the seams.`],
    sommelier: ['Unknown', `A handsome man in a gold and black coat, pouring from one golden cup into the other in the Drowned Rat. He's a little better at the end of every round, unless somebody silences him. So don't take all night. A blade finds the seams.`],
    landlord: ['Unknown', `A huge, cheerful man in a fur coat, in the cellar on Hollin Road, with two people on gold chains. They could have left whenever they liked. He gets into your head: your hands shake, and your blows go soft. A blade finds the seams.`],
    stoker: ['Unknown', `A man as big as a building, holding up somebody who burns and never burns down. When he swings, he swings at all of you. Spread the healing about, and Block when you're low. Blows find the seams.`],
    swimmer: ['Unknown', `A woman in a swimsuit covered in stars, standing in the puddles outside the Vellgate. She heals everybody, herself and you. She barely fights back. It's a very long, very pleasant way to lose: hit her hard, or silence her. A point finds the seams.`],
    dogwalker: ['Unknown', `A round-faced man in a flat cap, with a black dog and a white one, in an alley that's longer at night. He's hard to hit: he isn't quite where you see him. Daze him, and he has to stand still. Blows find the seams.`],
    will: ['Unknown', `Will Parris. He was an exorcist, and then he died in the Confluence, and then somebody sewed him together again. He carries a sack, and shoots lines of white light out of his hands. His principle's Metanoia, so Mr. Grenkov has the worst of it. He always pulls the light in before he lets all of it go: that's when to block.`],
    will_two: ['Unknown', `What was under the coat. The light never stops now, and it's hard to look at. He gets the dead up out of the ground, to throw at you or to stand behind, and as soon as one of the two beside him falls, he puts it back on its feet. When he goes down, they all do.`],
    dead_man: ['Unknown', `Somebody. Several somebodies, probably. He doesn't seem to know you're there until Will does. A blade finds the seams.`],
    dead_woman: ['Unknown', `She fights with her nails. Knocking her over only helps until Will looks round: then she gets up again. Points go in where the stitches are.`],
    birthday_boy: ['Unknown', `A small boy on a tricycle, having the best day of his life. Nobody hurt him. You all played until he fell asleep on the handlebars. It got hotter and hotter while he was awake, so it was a near thing.`],
    bugler: ['Unknown', `A soldier in a red parade coat, playing for the dead in the old cemetery. When he takes a deep breath, the next note hits every one of you: Block, all of you. The last of them, and the strongest since the old man at the Town Hall. A blade finds the seams.`],
    witch_fang: ['Human · witch', `Long coat, fang piercing, an iron stake. When he draws the dark in, something big is coming next turn: Block when he does, or silence him first.`],
    hanged_man: ['Eidolon', `He comes down the stairs without touching them, to the creak of a rope. When the creaking stops, get your guard up: the drop comes next. Cut the rope: blades bite, blows just set him swinging.`],
  };
  // names in the notes where the fight's own name gives nothing away
  const NAMES = { possessed: 'The Big One (possessed)', mv_true: 'Mindless Violence Daemon (true form)' };

  // ---------------------------------------------------------------- people
  // whether they've fought in your party (their gear is kept once they leave it)
  const fought = (S, id) => S.allyId === id || S.allyId2 === id || !!(S.gear || {})[id];
  // sheet: their sprite folder in the art. bio: [[at, text], ...], the parts the story has reached
  const PEOPLE = [
    { id: 'hero', sheet: 'hero', at: 0, role: (S) => (S.oath ? 'Exorcist' : S.ch ? 'Apprentice exorcist' : 'Nobody in particular'), oath: (S) => (S.oath ? DX.data.PRINCIPLES[S.oath].name : 'None, yet'),
      pr: (S) => S.oath || null,
      facts: [['From', 'Raincourt'], ['Work', (S) => (S.job ? DX.data.JOBS[S.job].name : 'Odd jobs')]],
      bio: [
        [0, `No family, and nobody to call. Left school when the money ran out, and has been working ever since.`],
        [0, `Walked home down the wrong street one night, a little after midnight, with 3% battery. Got thrown around an alley by a thug with something inside him, and saw that something look back.`],
        [2, `That's the sight: rare, and not something you can give back. Mr. Grenkov offered to teach him. He said yes.`],
        [6, `Survived his first job at the Chainer Street site with a borrowed knife and a lot of bruises.`],
        [(S) => prog(S) >= 6 && !S.oath, `No angel has come calling yet.`],
        [(S) => !!S.oath, (S) => `In the Drowned Rat, with Kaz down and nothing in his hands, he stepped in front of a daemon anyway. ${{ kratos: 'Menadel', metanoia: 'Aniel', gnosis: 'Haamiah', harmonia: 'Rehael', genesis: 'Ieiazel', apeiron: 'Hahahel' }[S.oath]}, an angel of ${DX.data.PRINCIPLES[S.oath].name}, answered, and he swore his oath on the spot.`],
      ] },
    { id: 'sayu', sheet: 'aoife', at: 1, role: () => 'Exorcist · healer', pr: (S) => (S.seen && S.seen.sayuIn ? 'harmonia' : null), oath: (S) => (S.seen && S.seen.sayuIn ? 'Sworn to Cahetel, "for ages"' : '???'),
      facts: [['Full name', 'Sayu Hirano']],
      bio: [
        [1, `Pulled you off the pavement on the worst night of your life, healed you with a golden light she won't explain, then fought the big man beside you and grinned about it. Sent you to Mr. Grenkov.`],
        [2, `Grenkov's student: "the finest healer I have ever trained. And the most annoying. The two facts are related." Owes him a week of practice. Her story is hers to tell; bring snacks.`],
        [(S) => !!S.metKaz, `Kaz's younger sister. They joined the Raincourt exorcists at the same time, very young, but she swore her oath first and has never let him forget it.`],
        [20, `A once-in-a-generation talent, people say, and a step above both Kaz and Isabella. Mr. Grenkov says so too, when he thinks she can't hear.`],
        [(S) => !!(S.seen && S.seen.sayuIn), `She dropped out of the sky outside the Town Hall and kicked the Patriarch in the head, a second before his axe would have come down on yours. That's twice. She's counting. She says she's been "here and there! Mostly there!", and that's all she says.`],
        [(S) => !!(S.seen && S.seen.sayuIn), `Harmonia, like Mr. Grenkov. She's very close to her angel, Cahetel: once she uses an oath skill, there are golden wings behind her for the rest of the fight. She shields, she heals, she makes everyone stronger, and she jumps on people from a great height. She's in. She decided that herself.`],
      ] },
    { id: 'grenkov', sheet: 'grenkov', at: (S) => !!S.metG, role: () => 'Exorcist · your teacher', pr: 'harmonia', oath: '???',
      facts: [['Full name', 'Grigori Grenkov'], ['Lives at', '9 Lantern Row, Old Town']],
      bio: [
        [0, `Lives behind a big green door in Old Town and tells strangers he's never heard of himself. A little deaf; ring twice. Owns no phone, and barely anything else apart from books, a teapot and a great deal of patience.`],
        [2, `Has trained exorcists for longer than he'll admit, Sayu among them. Draws terribly, with enormous pride. Honest to a fault: "It gets messy. Bloody. Confusing."`],
        [20, `The senior exorcist of Raincourt. Everything goes through him in the end, even when he pretends it doesn't.`],
        [(S) => fought(S, 'grenkov'), `Fighting beside him, you get the feeling he is holding back: every wall he raises is exactly as big as it needs to be, and not one brick more. Whatever his real strength is, he isn't showing it to you. Not yet.`],
        [(S) => !!(S.affEv || {}).grenkov, `Swore, as part of his oath, to own nothing at all: the house, the books, even the coat belong to someone else. Things come to him as gifts. His new teaset, blue cornflowers like his mother's, came from you. Sixty dollars.`],
        [(S) => !!(S.seen && S.seen.full), `Stopped holding back once, on the river road. He makes walls out of anything he can put his hand on: in front of you, or on both sides of somebody else. Four stars, and Blanche says he's a candidate for the fifth. He says that it is only paperwork.`],
      ] },
    { id: 'isabella', sheet: 'isabella', at: (S) => prog(S) >= 4 || S.allyId === 'isabella', role: () => 'Exorcist', pr: 'kratos', oath: (S) => (prog(S) >= 10 ? 'Yelahiah' : '???'),
      facts: [['Full name', (S) => (prog(S) >= 10 ? 'Isabella de Torquemada' : 'Isabella')], ['Weapon', 'Colada, a set of swords']],
      bio: [
        [0, `Serious, precise and in no mood for apprentices. Fights with Colada, an old gold-hilted sword, and a second one of the set that hangs in the air beside her: it strikes after her, or guards her. Lent you her spare knife; she expects it back.`],
        [10, `Sworn to the angel Yelahiah, as her family has been for generations. The de Torquemada are one of the most prestigious names in the exorcist world, which she would rather you didn't mention. Said it would be nice not to be the newbie around here any more.`],
        [12, `Blanche changed her nappies, and will tell anyone who stands still long enough.`],
        [13, `The de Torquemada have been exorcists since the Middle Ages, and keep two exorcist weapons: her Colada, and one with her older sister, the head of the house. Her sister is, in Isabella's words, "formidable. Much more than me."`],
        [20, `The newest of the Raincourt exorcists until you: she came to the city a few years ago.`],
        [(S) => !!(S.affEv || {}).isabella, `Runs when her head gets loud. Her older sister, Maria, taught her; running is the closest she gets to her, most days. She thinks you're slow.`],
        [(S) => !!(S.seen && S.seen.drama), `Studies at St. Cassian's College, where she takes drama as an elective: "It is relatively easy, and it does not take much of my time." You saw her do Hamlet, skull and all. She was very good. Don't tell her that.`],
      ] },
    { id: 'blanche', sheet: 'blanche', at: (S) => !!S.blanche || prog(S) >= 12, role: () => 'Healing exorcist · doctor', pr: 'genesis', oath: '???',
      facts: [['Full name', 'Dr. Blanche Abelard'], ['Office', '14 Stillwater Lane']],
      bio: [
        [0, `A doctor out front and a healing exorcist in the back room, where she sells whatever an exorcist might need. Hates being called Dr. Abelard. Patches you both up for free, before a mission and after one: "Exorcists who don't come back are terrible for repeat business."`],
        [0, `Best friends with Isabella's older sister since school. Spoils Isabella rotten, to Isabella's horror.`],
        [20, `Mr. Grenkov's second-in-command, and the acting senior exorcist of Raincourt when he's away. Nobody argues with her then. Not even him.`],
        [(S) => fought(S, 'blanche'), `In a fight she is calm, quick and a little bored, like a surgeon on her hundredth appendix. You get the feeling she is suppressing her real strength, and that she'd rather you never found out how much of it there is.`],
        [(S) => !!(S.fin && S.fin.seen[2]), `Got through medical school with the help of an older doctor called Irene, who made her soup. Wrote her obituary, five years ago. Has buried her twice.`],
        [(S) => !!(S.affEv || {}).blanche, `Plans every supply order over a slice of lemon tart, a habit from medical school, when a café across the road got her through the thirty-hour shifts. For ten seconds after the first bite, she says nothing at all.`],
        [(S) => !!(S.seen && S.seen.full), `Healing was never the whole of it. She takes the damage out of people and carries it herself, and then she decides who gets it. Four stars. She smiled the entire time.`],
      ] },
    { id: 'kaz', sheet: 'kaz', at: (S) => !!S.metKaz, role: () => 'Exorcist', pr: 'apeiron', oath: '???',
      facts: [['Full name', 'Kaz Hirano'], ['Fights with', 'A Genesis nail bat, and a lot of items']],
      bio: [
        [0, `Mr. Grenkov's other student, and the one who makes his tea. Laid-back, soft-spoken and unfailingly polite; never in a hurry, never raises his voice. Sayu's older brother: they joined the Raincourt exorcists at the same time, very young, though she swore her oath first.`],
        [0, `Void Burst pours every last drop of his SP into one blast of dark energy. It hits like a train, and leaves him with nothing, so he rarely uses it. Most of the time his oath helps somebody else. He'll hand over his own move, or whatever they need, out of a pocket with no bottom. He's also got very good with items and equipment, and he knows an arms dealer downtown.`],
        [(S) => !!S.purr, `Bought you a pair of combat gloves, the same as his, before you'd even asked. Calls his arms dealer "Purr". She hates it. She lets him.`],
        [(S) => !!(S.affEv || {}).kaz, `Loves stand-up comedy, more than he'll admit. Being Sayu's brother is "its own job, on top of the other job", and sometimes he needs to laugh at something that isn't trying to eat him. Why Sayu is so much work, he'll tell you another time.`],
      ] },
    { id: 'purrsec', sheet: 'purrsec', at: (S) => !!S.metPurr, role: () => 'Black-market arms smuggler', oath: 'None. "I love my life too much."',
      facts: [['Full name', '"Purrsec"'], ['Real name', 'Nobody knows'], ['Store', 'Downtown, next to the bus stop']],
      bio: [
        [0, `Runs a basement full of servers and laptops behind a phone-repair shop downtown. It isn't really a store. She's a black-market arms smuggler: she buys consecrated weapons at deep-web auctions, ships them in through the docks in crates marked "kitchen parts", and pays in untraceable crypto. Faster than anyone, and with no trace. Even Kaz, a regular for two years, doesn't know her name.`],
        [0, `The quickest way to get principle-imbued weapons in Raincourt: "Three days, usually. Two if you don't haggle." Sounds annoyed all the time. Mostly isn't. Has a soft spot for Kaz, and for cats.`],
        [(S) => !!(S.fin && S.fin.seen[1]), `Has the sight, and always has. She'd never told anybody, because nobody had ever asked. She says somebody has to check that the holy swords work. Once lent a man forty dollars, over a trick with a coin.`],
        [(S) => !!(S.affEv || {}).purrsec, `Keeps part of her crypto on a flash drive, hidden under the lucky cat on her desk, so well that she lost it herself. You found it. She promised you ten percent. You are still waiting.`],
      ] },
    { id: 'wren', sheet: 'wren', at: (S) => !!(S.seen && S.seen.wren), role: () => 'Reporter, the Raincourt Courier', oath: 'None. Doesn\'t know what one is. Yet.',
      facts: [['Full name', 'Wren Calloway'], ['Works for', 'The Raincourt Courier'], ['Beat', 'City crime (officially)']],
      bio: [
        [0, `A reporter at the Raincourt Courier who noticed what nobody else did: Hollin Road, Chainer Street, the Drowned Rat, the big man in the alley the night of the storm. Different incidents, same stranger nearby. She tailed you for three days behind a travel magazine (upside down) before she said hello.`],
        [0, `Asks a lot of questions. You answer about half of them. She knows you're hiding something, and has decided that's the most interesting thing about you.`],
        [(S) => !!(S.affEv || {}).wren, `Off the record, over coffee: she believes in ghosts, monsters and demons. She thinks half the "ordinary crime" in Raincourt isn't ordinary at all, and she can't prove a word of it. You didn't tell her she's right.`],
      ] },
    { id: 'billy', sheet: 'billy', at: (S) => !!(S.seen && S.seen.billy), role: () => 'Baker at Bready or Not · karateka', oath: 'None. "My oath is to the grind, bro."',
      facts: [['Full name', 'Billy Keane'], ['Works at', 'Bready or Not, in the commercial district'], ['Trains at', 'A dojo downtown']],
      bio: [
        [0, `Bakes croissants the size of shoes at Bready or Not, and gives the first one away to every new face. Picked you as a fighter the moment you walked in: the knuckles, the way you check the corners. "Takes one to know one, bro."`],
        [0, `Trains karate every evening at a dojo downtown, and has a championship coming up. Believes in carbs, kata and you, roughly in that order. Has never once asked what you actually do at night, and never will.`],
        [(S) => !!(S.affEv || {}).billy, `Wears a black belt, frayed from years of tying, and still calls himself an apprentice: "The black belt's just the beginning of the journey, man. Day one." His sensei has trained for forty years and says the same.`],
      ] },
    { id: 'winnie', name: 'Winnie', sheet: 'winnie', at: (S) => !!(S.seen && S.seen.winnie), role: (S) => (S.seen.witches ? 'Exorcist · witch hunter' : 'Exorcist'), pr: (S) => (S.seen.witches ? 'gnosis' : null), oath: '???',
      facts: [['Full name', 'Winnie Speyer'], ['Met', 'The Vellgate, at night'], ['Fights with', (S) => (S.seen.witches ? 'The Witchbreaker, a Gnosis warhammer' : 'A very large hammer')]],
      bio: [
        [0, `An exorcist, and a friend of Mr. Grenkov's, who rang you out of nowhere to take "Grenkov's apprentice" on a mission. She was waiting at the Vellgate behind a cardboard sign that read APPRENTICE! HERE!, in a hall with barely anyone in it.`],
        [0, `Red hair, gold chains, a laugh you can hear from across the concourse, and an odd, happy energy that doesn't switch off. Likes teasing Kaz far more than Kaz likes being teased.`],
        [(S) => !!S.seen.witches, `The best witch hunter in Raincourt, and she'll be the first to tell you. Mr. Grenkov named her hammer the Witchbreaker. She wanted to call it Mr. Bonk. Her oath skills take people's senses away: the lights go out, or the sound does, or worse.`],
        [(S) => !!S.seen.revenant, `She stood between you and the thing in the mausoleum without a joke, for once. The jokes came back on the way to Blanche's.`],
        [(S) => !!(S.affEv || {}).winnie, `Gets invited to every witch party in town, because she looks like she'd be fun at a ritual, and goes back later with the hammer. Why she hates them so much, she'll tell you one day. Maybe.`],
      ] },
    { id: 'john', name: 'John', sheet: 'john', at: (S) => !!(S.seen && S.seen.john), role: () => 'Exorcist · priest', pr: (S) => (S.seen.girl ? 'metanoia' : null), oath: '???',
      facts: [['Full name', 'John Bellarmine'], ['Met', 'Outside 9 Lantern Row'], ['Travels', 'On foot']],
      bio: [
        [0, `A tall priest with an eyepatch, a scar and very few words. He was standing outside Mr. Grenkov's door one morning, asked if you were an exorcist, and told you to follow him. You did.`],
        [(S) => !!S.seen.cassian, `The third most experienced exorcist in Raincourt, after Mr. Grenkov and Blanche, and the only one who is ordained. Hears about trouble from a network of priests who help each other. Admires Winnie's work, and likes working with her. You can't picture it.`],
        [(S) => !!S.seen.drama, `Can normally feel it when something is wrong with a place. At St. Cassian's, he couldn't. Also, he may have made a joke. Nobody is sure.`],
        [(S) => !!S.seen.girl, `Fights with his bare hands. With Scorching Fists, they catch fire, and what they hit burns. His other oath skills turn one thing into another: a creature's own blows back on itself, and wounds into strength. In the girls' toilet at St. Cassian's he threw a punch that would have gone through a wall, and it did nothing. He didn't like that.`],
        [(S) => !!S.seen.johnIn, `Says a mission will sometimes come to nothing, and that you should get used to it. Then he asked your name, and smiled. You're nearly sure.`],
        [(S) => !!(S.affEv || {}).john, `Walks through Old Town in the afternoons and doesn't stop for anybody, but doesn't mind company. The eyepatch covers his bad eye. The eye is "a horrifying curse" he'll bear all his life. He may have meant that literally. He says he can use figurative speech like everyone else, and that's all he says.`],
        [(S) => !!(S.fin && S.fin.last), `Will Parris was his mentor, and the nearest thing to a father he ever had. He carries a photograph of the two of them inside his coat. You told him that Will said hello. He thanked you, and this time you're sure: he smiled.`],
      ] },
  ];

  // how far the story is: 0 prologue, 1-6 chapter 1 up to Chainer Street, 10-17 chapter 1 from
  // the phone call on, 20 chapter 2
  const CH1 = ['inside', 'offer', 'site', 'foreman', 'mission', 'return'], CH1B = ['call', 'blanche', 'night', 'house', 'spawn', 'yard', 'cellar', 'after'];
  function prog(S) {
    if (!S.ch) return 0;
    if (S.ch >= 2) return 20;
    return CH1B.includes(S.chStep) ? 10 + CH1B.indexOf(S.chStep) : 1 + Math.max(0, CH1.indexOf(S.chStep));
  }
  const reached = (S, at) => (typeof at === 'function' ? at(S) : prog(S) >= at);

  return { TERMS, ENEMIES, NAMES, PEOPLE, prog, reached };
})();
