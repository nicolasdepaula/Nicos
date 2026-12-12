// ============================================================
//  SUPER RANDOM — deadly mistakes, power combos, interludes
// ============================================================

// ---------- Death: getting it VERY wrong ----------
// A death only happens when the move did NOT solve the job (doing the right thing never kills you).
const D = (fx, s, glob) => ({ fx: fx.split(' '), s, glob });
const DEATH_OBJ = {
  bomb: D('burn break shock loud push grow', 'You hit the bomb. With a bomb-hitting power. It does exactly what bombs do.', 'boom'),
  lion: D('food grow', 'You make the lion bigger and hungrier. You are the closest snack. It eats you, respectfully.', 'stampede'),
  croc: D('food grow', 'The crocodile was not hungry. Now it is. You were standing right there.', 'wave'),
  monster: D('grow food', 'The slime monster is now the size of a bus, and it is peckish. Crunch.', 'sludge'),
  fire: D('grow burn', 'You supersize the fire. The fire supersizes you. Extra crispy.', 'heat'),
  hive: D('break burn loud', '4,000 very angry bees come out. You find out you are allergic.', 'pigeons'),
  slime: D('grow food', 'The slime grows. And grows. It absorbs you. You are slime now. You giggle.', 'sludge'),
  robot: D('shock grow', 'The robot overcharges and goes full doomsday. Its first target: the nearest power source. You.', 'boom'),
  ghost: D('summon heal', 'More ghosts arrive. They invite you to join them. It is not optional.', 'dark'),
  trampoline: D('grow', 'The giant trampoline launches you into orbit. You did not pack air.', 'wind'),
};
const DEATH_MAP = {
  'rooftop:sky': D('shock', 'You call down lightning. On a rooftop. You are the tallest thing up here.', 'lightning'),
  'rooftop:ground': D('break grow', 'You crack the roof. It collapses. You were standing on it.', 'quake'),
  'lab:tubes': D('burn shock break', 'The chemicals mix. The lab explodes. So do your eyebrows, and then the rest of you.', 'boom'),
  'kitchen:oven': D('grow burn', 'The oven reaches the temperature of the sun. You are well done.', 'heat'),
  'sewer:pipe': D('grow break water', 'The big pipe bursts. A tidal wave of sewage. Not how you wanted to go.', 'sludge'),
  'beach:sun': D('grow burn lift', 'You pull the sun a little closer. Bold. Fatal. Very tanned.', 'heat'),
  'beach:sea': D('grow', 'The sea gets bigger. You never learned to swim.', 'wave'),
  'zoo:cage': D('break', 'You break the enclosure. The animals are free and hungry, and you are closest.', 'stampede'),
  'museum:dino': D('heal transform grow', 'The T-rex skeleton comes back to life. It remembers it skipped breakfast. 65 million years ago.', 'dino'),
  'market:freezer': D('freeze', 'You freeze the freezer. And yourself. Someone will find you in 2090.', 'snow'),
  'night:moon': D('lift grow', 'You pull the moon closer. Tides, earthquakes, and one very flat superhuman.', 'quake'),
  'office:coffee': D('grow fast', 'The coffee machine pumps 900 espressos straight into you. Your heart files a complaint and quits.', 'coffee'),
  'bank:chandelier': D('break shock', 'The chandelier falls. Physics picks you as the landing spot.', 'chandfall'),
};
// Dangerous objects are always deadly. Deadly map spots only bite in about a third of jobs (fixed per job).
const mapDeadly = ev => !ev.boss && hash(ev.id + 11) < 0.36 && Object.keys(DEATH_MAP).some(k => k.startsWith(ev.bg + ':'));
function deathFor(o, eff, ev) {
  const r = o.role === 'map' ? (mapDeadly(ev) ? DEATH_MAP[ev.bg + ':' + o.k] : null) : DEATH_OBJ[o.k];
  return r && r.fx.includes(eff) ? r : null;
}
function isDeadly(ev) { return !!(DEATH_OBJ[ev.o] || ev.props.some(k => DEATH_OBJ[k]) || mapDeadly(ev)); }
const DEATH_OUTRO = ['Luckily, comic book deaths never stick.', 'Good news: the writers bring you back next issue.', 'You wake up in a hospital bed. A doctor says "again?"', 'A mysterious clone of you takes your place. Nobody notices.', 'Death sends you back. Paperwork issue.'];

// ---------- Combos: two powers interacting ----------
// Use one power, then a different one within a few seconds. If any tag of the first pairs with any tag
// of the second, they combine. fx: the tags the combo counts as ('wild' = any).
const C = (n, fx, glob, s) => ({ n, fx: fx.split(' '), glob, s });
const COMBOS = {
  'shock+water': C('ELECTRO-PUDDLE', 'shock water stop scare', 'lightning', 'The water crackles with electricity. Everything in it does a little dance.'),
  'burn+freeze': C('STEAM EXPLOSION', 'water push scare break', 'boom', 'Hot meets cold. The result is a deafening cloud of steam.'),
  'burn+water': C('SCALDING GEYSER', 'water push scare', 'gas', 'A geyser of boiling water erupts out of nowhere.'),
  'fly+lift': C('AIR DROP', 'lift push break stop', 'wind', 'You carry it up into the clouds, then let go.'),
  'food+grow': C('GIANT SANDWICH', 'food distract stop', 'peas', 'A sandwich the size of a bus lands on the scene. Everyone forgets what they were doing.'),
  'grow+summon': C('KAIJU PIGEON', 'scare break stop summon', 'quake', 'A pigeon the size of a building appears and coos the city into submission.'),
  'loud+mind': C('HYPNO-KARAOKE', 'mind distract loud sad', 'disco', 'You sing a hypnotic power ballad. Resistance is impossible.'),
  'light+weird': C('DISCO APOCALYPSE', 'distract mind light weird', 'disco', 'Reality becomes a 1978 dance floor.'),
  'grow+plant': C('JUNGLE MODE', 'plant sticky stop grow', 'vines', 'The whole scene becomes a jungle in four seconds.'),
  'gross+loud': C('STINK BOMB', 'gross scare distract', 'gas', 'A stink so loud you can hear it.'),
  'break+fast': C('SONIC PUNCH', 'break push stop', 'boom', 'A punch so fast it arrives before you throw it.'),
  'freeze+water': C('ICE RINK', 'freeze stop sticky', 'ice', 'Everything is now a slippery ice rink.'),
  'light+shock': C('LIGHTNING SHOW', 'shock light scare', 'lightning', 'A thunderstorm with excellent stage lighting.'),
  'burn+food': C('INSTANT BBQ', 'food burn distract', 'heat', 'The smell of grilled food fills the air. Everyone turns around.'),
  'food+heal': C('SOUP OF LOVE', 'heal food mind', 'confetti', 'A warm bowl of soup appears. It heals the body and the soul.'),
  'loud+sad': C('OPERA OF DESPAIR', 'sad loud scare', 'dark', 'A tragic aria. Even the pigeons weep.'),
  'scare+summon': C('HAUNTED HORDE', 'scare summon stop', 'dark', 'A ghostly horde rises behind you, moaning on cue.'),
  'grow+transform': C('GIANT CHICKEN', 'transform scare break', 'quake', 'There is now a giant chicken. It is furious.'),
  'mind+sneak': C('INCEPTION', 'mind sneak distract', 'dark', 'You sneak into their dream and plant an idea. The idea is you.'),
  'luck+weird': C('RANDOM MIRACLE', 'wild', 'sparkle', 'The universe rolls a natural 20.'),
  'transform+weird': C('REALITY GLITCH', 'wild', 'disco', 'Reality crashes and reboots with you as admin.'),
  'fast+stop': C('TIME HEIST', 'stop fast sneak', 'zzz', 'You stop time and do a lot of things very quickly.'),
  'luck+see': C('FORESIGHT', 'see luck distract', 'spot', 'You see exactly how this ends, and nudge it.'),
  'grow+water': C('TSUNAMI', 'water push break', 'wave', 'A small wave becomes a very big wave.'),
  'burn+fly': C('METEOR DIVE', 'burn break push scare', 'boom', 'You dive from the sky on fire, like a very angry meteor.'),
  'break+lift': C('THROW THE CAR', 'break push lift', 'quake', 'You pick up the nearest heavy thing and throw it.'),
  'shrink+sneak': C('ANT HEIST', 'sneak shrink fast', 'sparkle', 'You go ant-sized and slip through the cracks.'),
  'food+mind': C('MIND SNACKS', 'mind food distract', 'candy', 'Snacks that tell you what to think. Delicious obedience.'),
  'sticky+water': C('SLIME FLOOD', 'sticky gross stop', 'sludge', 'A wave of goo floods the area.'),
  'fast+shock': C('HUMAN TASER', 'shock stop fast', 'lightning', 'You run in circles until you are basically a battery.'),
  'freeze+push': C('ICE CANNON', 'freeze push break', 'snow', 'A cannonball of ice, fired with feeling.'),
  'summon+food': C('PICNIC SWARM', 'summon food distract', 'pigeons', 'Every bird in the city is invited to the picnic.'),
  'burn+light': C('SOLAR FLARE', 'burn light scare', 'heat', 'A tiny sun goes off. Sunglasses recommended.'),
  'heal+light': C('HOLY GLOW', 'heal light mind', 'sparkle', 'You glow like a saint. Everyone feels better about everything.'),
  'sad+water': C('TEAR FLOOD', 'sad water push', 'flood', 'Someone cries so hard the street floods.'),
  'distract+sneak': C('MAGIC TRICK', 'distract sneak fast', 'confetti', 'Look over there! ... and it is gone.'),
  'loud+push': C('SONIC BOOM', 'push break loud scare', 'boom', 'A sound so loud it pushes buildings.'),
  'plant+summon': C('ATTACK GARDEN', 'plant summon sticky scare', 'vines', 'Angry garden gnomes and carnivorous plants march in.'),
  'gross+summon': C('RAT PARADE', 'gross summon scare distract', 'stampede2', 'A parade of sewer rats in tiny hats.'),
  'shrink+grow': C('SIZE CHAOS', 'grow shrink weird distract', 'sparkle', 'Everything changes size at random. Including your ego.'),
  'mind+scare': C('NIGHTMARE', 'scare mind sad', 'redmoon', 'You show them their worst nightmare: a group project.'),
  'heal+grow': C('SUPER VITAMINS', 'heal grow luck', 'confetti', 'Vitamins so strong they come with a warning label.'),
};
function comboOf(ea, eb) {
  for (const a of ea) for (const b of eb) { if (a === b) continue; const k = [a, b].sort().join('+'); if (COMBOS[k]) return Object.assign({ k }, COMBOS[k]); }
  return null;
}

// ---------- Interludes: random stuff between missions ----------
// Each choice has outcomes picked at random: [text, effects]. Effects: time+N time-N life+1 life-1 swap power
// hero villain evil reroll act mask cos combo
const INTERLUDES = [
  { t: 'Mysterious Glowing Hot Dog', bg: 'street', o: 'cart', txt: 'A street vendor offers you a hot dog that glows green. "On the house," he whispers.',
    ch: [['Eat it', [['Delicious. Your powers feel... different.', 'swap'], ['You feel incredible! Extra energy for the next job.', 'time+8'], ['It was radioactive. You die. Briefly.', 'life-1']]], ['Politely decline', [['The vendor looks hurt. You feel like a better person.', 'hero'], ['The vendor eats it himself and gains the power of flight. Good for him.', '']]]] },
  { t: 'The Power Bureau Calls', bg: 'office', o: 'computer', txt: 'The Bureau of Superpowers has found an error in your paperwork.',
    ch: [['Fill in Form 27B', [['Approved! You get a spare reroll token.', 'reroll'], ['Your power has been reassigned. Oops.', 'swap']]], ['Ignore the letter', [['They send a second letter. Then a third. You get a late fee: you will be slower next job.', 'time-5'], ['Nothing happens. Bureaucracy wins nothing today.', '']]]] },
  { t: 'Radioactive Spider', bg: 'lab', o: 'sci', txt: 'A glowing spider is crawling up your arm. It looks ambitious.',
    ch: [['Let it bite you', [['You got a brand new power!', 'power'], ['You got a rash. Just a rash.', 'time-4'], ['It was a regular spider. You scream. People film it.', '']]], ['Flick it away', [['The spider lands on a scientist, who becomes a supervillain. Not your problem.', 'villain'], ['Good call. Spiders are for nerds.', '']]]] },
  { t: 'A Kid Wants an Autograph', bg: 'park', o: 'kid', txt: 'A kid in a homemade costume of YOU asks for an autograph.',
    ch: [['Sign it with flair', [['The kid cries tears of joy. You feel heroic.', 'hero time+5']]], ['Sign it "your nightmare"', [['The kid is delighted and slightly scared. Your hero reputation wobbles.', 'villain evil']]], ['Steal his ice cream', [['Pure evil. Delicious, though.', 'villain evil time+3']]]] },
  { t: 'Wardrobe Malfunction', bg: 'street', o: 'tourist', txt: 'Your costume got stuck in a revolving door.',
    ch: [['Improvise a new look', [['You now wear something completely different. Bold choice.', 'cos']]], ['Grab a random mask from a shop', [['Nobody will recognize you now.', 'mask']]]] },
  { t: 'Sidekick Applicant', bg: 'rooftop', o: 'teen', txt: 'A teenager in a cape wants to be your sidekick. His power is "knowing a guy".',
    ch: [['Hire him', [['He knows a guy who knows a shortcut. You complete a job in record time.', 'act'], ['He mostly eats your snacks.', 'time-3']]], ['Tell him to get a real job', [['He becomes a villain out of spite. Great.', 'villain'], ['He becomes an accountant. A hero of a different kind.', 'hero']]]] },
  { t: 'Fortune Teller', bg: 'night', o: 'mime', txt: 'A fortune teller grabs your hand. "I see... two powers, becoming one."',
    ch: [['Listen closely', [['She whispers a combo secret.', 'combo']]], ['Ask for lottery numbers', [['She gives you numbers. They are winning ones. You buy a nicer cape.', 'cos time+4'], ['She charges you double.', '']]]] },
  { t: 'Supervillain Garage Sale', bg: 'street', o: 'crate', txt: 'A retired supervillain is selling his old stuff. Everything must go.',
    ch: [['Buy the doomsday clock', [['It ticks ominously. Your timer feels more generous.', 'time+6']]], ['Buy the mystery box', [['Inside: a brand new superpower!', 'power'], ['Inside: a smaller mystery box. And a bomb. Mostly the bomb.', 'life-1'], ['Inside: a sandwich from 1987.', '']]], ['Report him to the police', [['The police thank you. The villain community does not.', 'hero']]]] },
  { t: 'Hero Union Meeting', bg: 'office', o: 'biz', txt: 'The Hero Union wants you to pay your dues: one heroic deed or 50 bucks.',
    ch: [['Pay with a heroic deed', [['You help someone carry groceries. Counts!', 'hero act']]], ['Refuse to pay', [['The union revokes your dental plan. You feel more villainous.', 'villain']]]] },
  { t: 'Weird Meteor', bg: 'park', o: 'crate', txt: 'A meteor lands in the park. It is humming a pop song.',
    ch: [['Touch it', [['Your powers get scrambled!', 'swap'], ['You get a power boost for the next job.', 'time+7'], ['You get a sunburn on your hand. In a very specific shape.', '']]], ['Lick it', [['Why? WHY? You die. Not even a cool death.', 'life-1'], ['It tastes like strawberries. You feel lucky.', 'reroll']]], ['Walk away', [['Smart. Boring, but smart.', '']]]] },
  { t: 'Free Healthcare Clinic', bg: 'lab', o: 'sci', txt: 'A clinic for super-folks is offering free check-ups today.',
    ch: [['Get a check-up', [['The doctor gives you an extra life. "Don\'t ask how."', 'life+1'], ['"You have... a power. Take two of these."', 'time+4']]], ['Rob the clinic', [['You steal a crate of bandages. What a villain.', 'villain evil'], ['You trip over the bandages. Embarrassing.', 'time-3']]]] },
  { t: 'Rival Shows Up', bg: 'rooftop', o: 'pirate', txt: 'A rival named Captain Mediocre challenges you to a staring contest.',
    ch: [['Accept the challenge', [['You win. He blinks first. Everyone cheers.', 'hero time+4'], ['You lose. You blinked because of a pigeon. Shameful.', 'time-4']]], ['Push him off the roof', [['He lands on a mattress truck. He swears revenge. Delightful.', 'villain evil']]]] },
  { t: 'Cat Stuck in a Tree (Off Duty)', bg: 'park', o: 'cat', txt: 'You are off duty. A cat is stuck in a tree. It stares at you judgmentally.',
    ch: [['Save the cat anyway', [['The cat scratches you and leaves. Still counts as heroic.', 'hero']]], ['Adopt the cat as your evil familiar', [['The cat purrs. It understands you.', 'villain time+3']]], ['Pretend you did not see it', [['The cat will remember this.', '']]]] },
  { t: 'Superhero Gym', bg: 'street', o: 'worker', txt: 'A gym offers you a free trial of "Extreme Superhuman CrossFit".',
    ch: [['Try it', [['You get stronger. Next job will be easier.', 'time+6'], ['You pull a muscle you did not know you had. You died. Of embarrassment, but also literally.', 'life-1']]], ['Skip leg day', [['Classic.', '']]]] },
  { t: 'Interview on the News', bg: 'office', o: 'singer', txt: 'A news reporter shoves a microphone in your face: "Hero or menace?"',
    ch: [['"Hero, obviously."', [['The city loves you!', 'hero']]], ['"Menace. Write it down."', [['The headline: TERROR STRIKES. You frame it.', 'villain']]], ['"I just want a nap."', [['Relatable. Your approval rating goes up anyway.', 'time+3']]]] },
  { t: 'Power Swap Party', bg: 'party', o: 'clown', txt: 'At a party, everyone is swapping powers like trading cards.',
    ch: [['Swap one of yours', [['You traded! Hope you like it.', 'swap']]], ['Keep yours, eat snacks', [['The snacks were great. You feel recharged.', 'time+5']]]] },
  { t: 'Sewer Shortcut', bg: 'sewer', o: 'manhole', txt: 'You take a shortcut through the sewers to save time.',
    ch: [['Follow the glowing arrows', [['They lead to a secret lair. You find a reroll token.', 'reroll'], ['They lead to an alligator. You do not survive the conversation.', 'life-1']]], ['Follow the smell of pizza', [['Pizza party with four suspicious turtles- er, no. Just some rats. Still nice.', 'time+4']]]] },
  { t: 'Lucky Fortune Cookie', bg: 'kitchen', o: 'chef', txt: 'The fortune cookie says: "Your next power will combine."',
    ch: [['Read the back', [['It has a combo secret on it!', 'combo']]], ['Eat the paper', [['You feel wiser. And full.', 'time+3']]]] },
  { t: 'Mirror Universe Portal', bg: 'lab', o: 'alien', txt: 'A portal opens. Your evil (or good) twin steps out.',
    ch: [['Fight your twin', [['You win. You absorb their power!', 'power'], ['Your twin wins and takes your place for a bit. You lose time.', 'time-6']]], ['High-five your twin', [['The high five causes a small explosion. You both die. You get better.', 'life-1'], ['Nothing explodes. A good high five.', 'time+3']]]] },
  { t: 'Retirement Offer', bg: 'beach', o: 'tourist', txt: 'A beach resort offers you early retirement and free piña coladas.',
    ch: [['Take a short vacation', [['You come back refreshed.', 'time+8 life+1']]], ['Never retire!', [['You turn around dramatically. Your cape flaps. Cool.', '']]]] },
  { t: 'Nothing Happens', bg: 'street', o: 'bench', txt: 'You sit on a bench between jobs. For once, absolutely nothing happens.',
    ch: [['Enjoy the peace', [['It was nice. Very nice. Suspiciously nice.', 'time+2']]]] },
];

// ---------- Immunities: good powers that are useless on the wrong target ----------
const NATURE = {};
'car cart atm vault computer speaker piano bomb lamp hydrant trampoline fountain'.split(' ').forEach(k => NATURE[k] = 'machine');
'crate statue painting gem crown trophy money scroll banana bench trash tree balloons kite icecream ladder manhole cake pie'.split(' ').forEach(k => NATURE[k] = 'object');
'cat lion dog raccoon bird goose gull croc cow'.split(' ').forEach(k => NATURE[k] = 'animal');
Object.assign(NATURE, { robot: 'robot', fire: 'fire', ghost: 'ghost', slime: 'blob', monster: 'blob', pigeons: 'swarm', hive: 'swarm' });
const I = (fx, s) => ({ fx: fx.split(' '), s });
const IMMUNE = {
  machine: I('mind sad scare distract food', ['{T} is a machine. It has no mind, no feelings and no memories. It just keeps doing machine things.', '{T} beeps indifferently.', 'You cannot emotionally manipulate {t}. You tried, though, and that is the sad part.']),
  robot: I('food gross sad', ['{T} has no mouth, no nose and no feelings. It processes your attempt as spam.', '{T}: "ERROR. EMOTION NOT FOUND."']),
  object: I('mind sad scare distract food loud', ['{T} is an object. It does not think, feel, hear or care.', '{T} remains an inanimate object. Nothing happens. Obviously.', 'You stare at {t}. It does not stare back.']),
  fire: I('mind scare distract food heal light loud lift summon sticky', ['{T} does not have a brain. It is fire.', '{T} is unimpressed. It is busy being on fire.', 'Fire does not care. Fire only burns.']),
  ghost: I('break push burn freeze sticky lift shock water gross', ['Your attack goes right through {t}. It is a ghost. That is the whole point of ghosts.', '{T} is incorporeal. It laughs a spooky little laugh.']),
  blob: I('mind sad scare distract', ['{T} has no brain to work with. It is mostly goo.', '{T} blorps at you. It does not understand.']),
  animal: I('sad', ['{T} does not understand existential sadness. It is an animal. It is thriving.', '{T} cannot be disappointed. It has never had expectations.']),
  swarm: I('sad mind', ['There are too many tiny brains in {t}. You cannot get through to all of them.', '{T} does not care about your feelings. Not even collectively.']),
};
function immuneLine(o, eff) {
  const n = NATURE[o.k], r = n && IMMUNE[n];
  return r && r.fx.includes(eff) ? rnd(r.s) : null;
}

// ---------- Niche powers: useless except in very specific situations ----------
// Works if: background in bg, OR target key in k, OR target nature in nat. Otherwise it fizzles.
const OUTDOOR = ['street', 'night', 'park', 'rooftop', 'beach', 'zoo'];
const N = (bg, k, nat, fail) => ({ bg: bg ? bg.split(' ') : [], k: k ? k.split(' ') : [], nat: nat ? nat.split(' ') : [], fail });
const ONLY = {
  'Talking to Pigeons': N('street park rooftop night', 'pigeons bird gull', '', 'There are no pigeons around. You coo into the void.'),
  'Squirrel Diplomacy': N('park zoo', '', '', 'No squirrels here. You negotiate with a dust bunny. It declines.'),
  'Crab Summoning': N('beach sewer', '', '', 'You summon crabs. The nearest crab is 40 km away. It sets off walking.'),
  'Duck Army': N('park beach sewer', '', '', 'Your duck army needs water nearby. They are stuck in traffic.'),
  'Wise Owl Summoning': N('night park zoo', '', '', 'Owls are nocturnal and very busy. Your owl sends a polite decline.'),
  'Animal Whispering': N('zoo park', '', 'animal swarm', 'You whisper at a non-animal. It feels awkward for everyone.'),
  'Laser Pointer Finger': N('', '', 'animal', 'The laser dot dances around. Only cats care about the laser dot. There are no cats here.'),
  'Talking to Furniture': N('', '', 'machine object', 'You try to talk to {t} like it is furniture. It is not furniture. You both feel weird.'),
  'Technopathy': N('lab office bank', '', 'machine robot', 'You reach out with your mind for electronics. {T} is not electronic.'),
  "Mechanic's Touch": N('', '', 'machine robot', 'You try to fix {t} with a wrench. {T} is not a machine.'),
  'Plumbing Mastery': N('kitchen sewer office', 'hydrant fountain', '', 'There are no pipes around. You fix an imaginary leak.'),
  'Shopping Cart Command': N('market', 'cart', '', 'There are no shopping carts here. You command an empty parking space.'),
  'Perfect Parallel Parking': N('street night', 'car', '', 'There is nothing to park here. Your talent goes to waste, as usual.'),
  'Telekinesis (Spoons Only)': N('kitchen market party', '', '', 'There are no spoons nearby. Your power is exactly as limited as it sounds.'),
  'Medieval Spoon Expertise': N('kitchen museum', '', '', 'No spoons here, medieval or otherwise.'),
  'Wi-Fi Password Sense': N('office lab bank party', 'computer', '', 'No Wi-Fi here. You feel naked.'),
  'Bread Command': N('kitchen market park', '', '', 'No bread in sight. Your power is fully loafless.'),
  'Cheese Manipulation': N('kitchen market party', '', '', 'There is no cheese nearby. This is your weakness.'),
  'Spice-Level Control': N('kitchen market party', 'cake pie icecream chef critic', '', '{T} has no spice level to control. You check twice.'),
  'Paper Airplane Mastery': N('office bank lab', '', '', 'You need paper for this. There is no paper. You fold a leaf. It falls.'),
  'Moonwalk Speed': N('party street night', '', '', 'The floor here is wrong for moonwalking. You just walk backwards, slowly.'),
  'Plant Control': N(OUTDOOR.join(' '), 'tree', '', 'There are no plants here. Just one sad plastic ficus.'),
  'Flower Power': N(OUTDOOR.join(' '), 'tree', '', 'No flowers indoors. You produce a single sad daisy.'),
  'Weather Control': N(OUTDOOR.join(' '), '', '', 'You are indoors. The weather happens without you.'),
  'Cloud Riding': N(OUTDOOR.join(' '), '', '', 'There are no clouds indoors. You hop onto a vent. It is not the same.'),
  'Wind Control': N(OUTDOOR.join(' '), '', '', 'You summon a mighty wind indoors. It is basically a draft.'),
  'Instant Amnesia': N('', '', 'person animal', '{T} has no memories to erase. It carries on, blissfully.'),
  'Excessive Politeness': N('', '', 'person', 'You apologize profusely to {t}. It is not a person.'),
  'Weaponized Small Talk': N('', '', 'person', 'You ask {t} about the weather. It does not answer. Not a person.'),
  'Pun Mastery': N('', '', 'person', '{T} does not get puns. It does not get anything.'),
  'Dad Joke Generation': N('', '', 'person', '{T} does not laugh. Not because the joke is bad. Because it is {t}.'),
};
const natureOf = o => o.role === 'map' ? 'map' : (NATURE[o.k] || (o.L && o.L.npc ? 'person' : 'object'));
function nicheFail(p, o, bg) {
  const r = ONLY[p.n]; if (!r) return null;
  if (r.bg.includes(bg) || (o.role !== 'map' && r.k.includes(o.k)) || r.nat.includes(natureOf(o))) return null;
  return r.fail;
}
const LOC_NOPE = { sewer: I('fly', ['The sewer ceiling is two meters high. You bonk your head.']) };

// ---------- Ranks ----------
const RANKS = {
  H: ['Concerned Citizen', 'Amateur Vigilante', 'Neighborhood Watch Volunteer', 'Hall Monitor of Justice', 'Part-Time Crimefighter', 'Local Legend', 'Certified Hero (Laminated Card)', 'Sidekick Mentor', 'Guardian of the City', 'LEAGUE OF FAIRNESS MEMBER', 'League of Fairness CHAIRPERSON'],
  V: ['Mildly Rude Person', 'Petty Troublemaker', 'Jaywalker Supreme', 'Shopping Cart Abandoner', 'Henchperson Intern', 'Neighborhood Menace', 'Certified Supervillain', 'Lair Owner (Mortgaged)', 'Evil Mastermind', 'SYNDICATE OF UNFAIRNESS MEMBER', 'Supreme Overlord of Unfairness'],
  N: ['Confused Bystander', 'Morally Flexible Freelancer', 'Chaotic Neutral Contractor', 'Agent of Pure Chaos', 'Walking Plot Twist'],
};
const RANK_AT = [0, 1, 2, 3, 5, 6, 8, 10, 12, 15, 20];
function rankOf(hero, villain) {
  const tot = hero + villain;
  if (tot >= 2 && Math.abs(hero - villain) <= tot * 0.15) return { side: 'N', i: Math.min(4, Math.floor(tot / 4)), n: RANKS.N[Math.min(4, Math.floor(tot / 4))] };
  const side = hero >= villain ? 'H' : 'V', pts = Math.max(hero, villain) - Math.floor(Math.min(hero, villain) / 2);
  let i = 0; while (i + 1 < RANK_AT.length && pts >= RANK_AT[i + 1]) i++;
  return { side, i, n: RANKS[side][i] };
}
function nextRank(hero, villain) {
  const r = rankOf(hero, villain);
  if (r.side === 'N') return 'Pick a side to climb the ranks.';
  if (r.i + 1 >= RANK_AT.length) return 'You are at the very top. Nowhere left to climb.';
  const pts = Math.max(hero, villain) - Math.floor(Math.min(hero, villain) / 2), n = RANK_AT[r.i + 1] - pts;
  return `Next: ${RANKS[r.side][r.i + 1]} (${n} more ${r.side === 'H' ? 'heroic' : 'villainous'} act${n === 1 ? '' : 's'})`;
}

// ---------------- per-job wording ----------------
// Generic goal lines ("Crime: stopped.") don't fit every job: saving a stroller is not an arrest.
const JOB_TXT = {
  'Runaway Stroller': { win: ['The stroller stops. The baby demands to go again.', 'Baby secured. Baby rates the ride five stars.'], lose: 'The stroller rolls off into the sunset. The baby waves goodbye.' },
  'Runaway Ice Cream Truck': { win: ['The truck stops. Free sprinkles for everyone!', 'Brakes restored. The jingle plays on, triumphant.'], lose: 'The ice cream truck vanishes downhill, still playing its song.' },
  'Possessed Shopping Cart': { win: ['The cart is back in the corral, where evil belongs.', 'Cart stopped. Its wobbly wheel sighs in relief.'], lose: 'The cart escapes to the parking lot. It will never be returned.' },
  'Toaster Uprising': { win: ['The toaster powers down. It dreams of bagels.', 'Rebellion unplugged.'], lose: 'The toaster-bot escapes. Breakfast will never be safe again.' },
  'Blob on Main Street': { win: ['The blob jiggles to a halt. Someone fetches a very big jar.', 'Blob contained. Main Street smells like lime.'], lose: 'The blob oozes into the sewers. It will be back. Blobs always are.' },
  'Seagull Thief': { win: ['The gull drops the fries. Justice tastes salty.', 'The seagull flees, fry-less and humiliated.'], lose: 'The gull gets away with every single fry.' },
  'Pie-Throwing Clown': { win: ['Out of pies, the clown honks sadly and gives up.', 'No more pies. The cream-covered crowd cheers.'], lose: 'The clown escapes, honking. Pie season continues.' },
  'Playground Bully': { win: ['The bully gives the swing back and mumbles sorry.', 'Bully behaviour: cancelled. Recess is saved.'], lose: 'The bully keeps the swing. Recess is ruined.' },
  'Cow on the Highway': { win: ['Bessie is safe and back in her field. Moo.', 'Traffic flows again. Bessie is annoyed but fine.'], lose: 'Bessie wanders off down the highway. Cars honk at her all day.' },
  'Parade Balloon Escape': { win: ['The balloon is tied down. The parade marches on!', 'Balloon caught. The kids go wild.'], lose: 'The balloon floats off to space. Astronauts will be confused.' },
  'Grumpy Croc on the Loose': { win: ['Chompers is back in his pond, still grumpy.'], lose: 'Chompers slips into the river. Nobody swims for a month.' },
  'Lion on the Loose': { win: ['Gerald is back in his enclosure, purring.'], lose: 'Gerald strolls into town. He seems happy, at least.' },
  'The Rooftop Goose': { win: ['The goose is caught. It honks one last threat.'], lose: 'The goose escapes. It will remember your face.' },
  'Raccoon Raid': { win: ['The trash panda boss surrenders its sandwich.'], lose: 'The raccoons get away with the whole bin.' },
  'Lost Kid at the Supermarket': { win: ['Found by the cookies, obviously. Reunited with mom!', 'The kid is back with their parents, sticky but happy.'], lose: 'The kid is still lost. Last seen near the cookie aisle.' },
  "Grandpa's Dentures": { win: ['The dog gives them back. Grandpa can smile again. Ew.', 'Dentures recovered. Please wash them first.'], lose: "Grandpa's dentures are gone. He eats soup for a month." },
  'Lost Dog': { win: ['Sir Barksworth is home! Tail wagging at maximum.', 'Good boy located. Very good boy.'], lose: 'Sir Barksworth is still out there, having the time of his life.' },
  'Ring Down the Drain': { win: ['The ring is back on its finger. The wedding is on!', 'Ring rescued. Someone is crying happy tears.'], lose: 'The ring is lost to the fountain forever. Make a wish, I guess.' },
  'Lost Wallet': { win: ['The wallet is back with its owner. Every coupon still inside.', 'Returned! The owner gives you a reward: one stick of gum.'], lose: 'The wallet is never seen again. Neither are its coupons.' },
  'Crossing the Street': { win: ['Granny Edna made it across! She gives you a butterscotch.', 'Safe on the other side. Edna pinches your cheek.'], lose: 'Granny Edna is still waiting at the curb. She will tell everyone at bingo.' },
  'Cat Up a Tree': { win: ['Mr. Whiskers is down! He pretends he had it under control.'], lose: 'Mr. Whiskers stays in the tree. He seems fine with that.' },
  'Kite Emergency': { win: ['Timmy has his kite back! He immediately gets it stuck again.'], lose: "Timmy's kite stays in the tree forever. Timmy writes a sad poem." },
  'Wedding Cake Delivery': { win: ['The cake arrives in one piece! The couple cries.'], lose: 'No cake. The wedding serves crackers.' },
  'Swimmer in Trouble': { win: ['The tourist is safe on the sand, coughing up seaweed.'], lose: 'The lifeguard gets there first. You stood there for some reason.' },
  'Trapped in the Sewer': { win: ['The sewer worker is free! They smell terrible but are very grateful.'], lose: 'The sewer worker is still trapped. They start a new life down there.' },
  'Mime in a Real Box': { win: ['The mime is free! They mime a thank-you. It takes ten minutes.'], lose: 'The mime is still in the box. Nobody can tell the difference.' },
};
const jobWin = ev => (JOB_TXT[ev.t] && JOB_TXT[ev.t].win) || GOALS[ev.g].win;
const jobLose = ev => (JOB_TXT[ev.t] && JOB_TXT[ev.t].lose) || GOALS[ev.g].lose;
// Only actual baddies get knocked flat when stopped; everyone else is stopped gently.
const KNOCKABLE = new Set('thief pirate drc monster robot capw kidw raccoon clown'.split(' '));
// Effects that don't make sense as a "success" on someone you're supposed to protect.
const SOFT_DROP = { precious: ['burn', 'shock', 'break', 'freeze', 'scare', 'transform', 'gross'], innocent: ['burn', 'shock', 'break', 'gross'] };
// Tricks that only make sense on a baddie. Dropping a piano on a stroller is not a rescue.
const BRUTAL = /lands? (right )?on top|right on target|bullseye|lightning|piano falls|whacks|TIMBER|to the face|attack in formation|missile|bees\.|crashing down|collapses|tidal wave|tsunami|avalanche|cracks open|ROARS/i;
const ROUGH_LINES = {
  precious: ['It worked, technically. But {t} was supposed to come out of this in one piece. The crowd is horrified.', 'You stopped {t}. With violence. Someone calls the real heroes.', 'Every phone in the street films the moment you flatten {t}. Your hero license is revoked.'],
  innocent: ["Overkill! {T} is fine, but shaken, and so is everyone watching. That doesn't count. (Conscience -1)", '{T} did not deserve that. The crowd boos. (Conscience -1)'],
};
function tooRough(ev, goal, text) {
  if (ev.boss || ev.side !== 'H' || !BRUTAL.test(text)) return null;
  const k = KIND[goal.k];
  return k === 'precious' ? 'precious' : k === 'innocent' && !KNOCKABLE.has(goal.k) ? 'innocent' : null;
}
