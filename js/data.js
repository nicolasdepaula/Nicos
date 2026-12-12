// ============================================================
//  SUPER RANDOM — data: effects (tags), goals, 200 powers
// ============================================================
// Every power is a mix of ~30 effect tags. Every event goal
// accepts a set of tags. That is how 200 powers x 100 events
// work without writing 20,000 combinations by hand.

const EFFECTS = {
  lift:     { n: 'Lift',     c: '#b48cff', hit: ['{T} floats helplessly into the air.', '{T} gets hoisted up like a trophy.'] },
  push:     { n: 'Force',    c: '#9ad0ff', hit: ['{T} gets launched into next week.', '{T} is shoved several meters. Rudely.'] },
  fly:      { n: 'Flight',   c: '#7fe3ff', hit: ['You swoop around {t} at alarming speed.', 'You do three loops around {t}, for style.'] },
  fast:     { n: 'Speed',    c: '#ffe066', hit: ['Everything around {t} happens in 0.2 seconds.', '{T} is left spinning in your slipstream.'] },
  burn:     { n: 'Fire',     c: '#ff7a1a', hit: ['{T} bursts into flames.', '{T} is now medium-rare.', '{T} smells like a barbecue.'] },
  freeze:   { n: 'Ice',      c: '#a8e8ff', hit: ['{T} is frozen solid.', '{T} is now a popsicle.'] },
  shock:    { n: 'Zap',      c: '#fff04d', hit: ['{T} gets zapped. Hair: vertical.', '{T} lights up like a holiday display.'] },
  water:    { n: 'Water',    c: '#3fa7ff', hit: ['{T} is drenched.', '{T} is now 80% water. More than usual.'] },
  grow:     { n: 'Grow',     c: '#7dff7a', hit: ['{T} grows to triple size. Uh oh.', '{T} is suddenly enormous.'] },
  shrink:   { n: 'Shrink',   c: '#ff9ad5', hit: ['{T} shrinks to pocket size.', '{T} is now adorably tiny.'] },
  transform:{ n: 'Morph',    c: '#fff3c4', hit: ['{T} turns into a chicken.', '{T} is a chicken now. Bawk.'] },
  stop:     { n: 'Halt',     c: '#d0d0d0', hit: ['{T} freezes in place, mid-blink.', '{T} is stuck in time.'] },
  sticky:   { n: 'Sticky',   c: '#d7ff4a', hit: ['{T} is stuck in goo.', '{T} is glued to the ground.'] },
  mind:     { n: 'Mind',     c: '#ff6fd8', hit: ['{T} gets a dreamy look.', '{T} now considers you a close personal friend.'] },
  scare:    { n: 'Fear',     c: '#8a5cff', hit: ['{T} screams like a kettle.', '{T} is absolutely terrified.'] },
  distract: { n: 'Distract', c: '#ffb347', hit: ['{T} is completely distracted.', '{T} forgets what they were doing.'] },
  sad:      { n: 'Sad',      c: '#6c8cff', hit: ['{T} is suddenly very, very sad.', '{T} questions all of their life choices.'] },
  gross:    { n: 'Gross',    c: '#8dbb2a', hit: ['{T} is engulfed in a horrible smell.', '{T} gags dramatically.'] },
  loud:     { n: 'Loud',     c: '#ff5c5c', hit: ["{T}'s eardrums file a complaint.", '{T} is temporarily deafened.'] },
  light:    { n: 'Light',    c: '#ffffff', hit: ['{T} is blinded by the light.', '{T} sees spots.'] },
  summon:   { n: 'Summon',   c: '#c9a27a', hit: ['A swarm of pigeons engulfs {t}.', 'Animals descend on {t} from nowhere.'] },
  plant:    { n: 'Plant',    c: '#3ecf4a', hit: ['Vines wrap around {t}.', '{T} is now 40% shrubbery.'] },
  food:     { n: 'Food',     c: '#ffcf6e', hit: ['{T} is showered in snacks.', 'A sandwich appears in front of {t}.'] },
  heal:     { n: 'Heal',     c: '#8cffc1', hit: ['{T} feels great. Glowing, even.', '{T} is fully healed. Was not even hurt.'] },
  break:    { n: 'Smash',    c: '#ff4040', hit: ['{T} gets smashed.', '{T} crumples dramatically.'] },
  sneak:    { n: 'Sneak',    c: '#8e8eb8', hit: ['You sneak right up to {t}. Nobody notices.', 'You stand invisibly next to {t}. Awkward.'] },
  see:      { n: 'Sense',    c: '#5cf2ff', hit: ['You see right through {t}. Literally.', "You learn all of {t}'s secrets."] },
  luck:     { n: 'Luck',     c: '#55e07a', hit: ['Something incredibly convenient happens to {t}.', 'Against all odds, a coin lands on {t}. It helps?'] },
  weird:    { n: 'Weird',    c: '#ff4fff', hit: ['{T} briefly becomes a disco.', 'Something inexplicable happens to {t}.'] },
};
const EFFECT_KEYS = Object.keys(EFFECTS);

// Goal types: which effect tags solve them, plus flavor lines.
const GOALS = {
  // hero
  stop:      { v: 'Stop {t}!',        need: 'stop freeze sticky shrink transform scare mind lift shock sad plant push summon gross', win: ['Crime: stopped.', 'Justice served, lukewarm.', 'The cops arrive just in time to take the credit.'], lose: '{T} got away. They will write a blog about it.' },
  catch:     { v: 'Catch {t}!',       need: 'stop sticky mind food summon fast lift shrink plant freeze', win: ['Captured! Nobody got bitten. Mostly.', 'Back where it belongs.'], lose: '{T} escaped into the wild. Godspeed.' },
  rescue:    { v: 'Rescue {t}!',      need: 'fly lift grow plant fast summon food mind luck', win: ['Saved! Somebody take a photo!', 'Rescued! The crowd claps politely.'], lose: 'Nobody rescued {t}. The local news is brutal about it.' },
  extinguish:{ v: 'Put out {t}!',     need: 'water freeze push stop sad weird', win: ["Fire's out! The fire department looks nervous about their jobs.", 'Extinguished. It smells like toast.'], lose: '{T} won. Everything is charcoal now.' },
  fix:       { v: 'Fix {t}!',         need: 'heal fast see luck shock weird', win: ['Fixed! Probably. Do not touch it.', 'It works! Nobody knows why.'], lose: '{T} is still broken. You blame the manual.' },
  calm:      { v: 'Calm down {t}!',   need: 'mind food heal distract weird light luck plant', win: ['Peace returns. Someone starts a slow clap.', 'Calm restored. Namaste.'], lose: '{T} is still losing it. So are you.' },
  cheer:     { v: 'Cheer up {t}!',    need: 'weird light food transform plant summon heal luck distract grow', win: ['A smile! Your heart grows three sizes.', 'Joy achieved. That is a hero thing.'], lose: '{T} is still sad. Now you are too.' },
  find:      { v: 'Find {t}!',        need: 'see summon fly fast mind luck food', win: ['Found it! Somehow!', 'Located. Detective skills: questionable but effective.'], lose: '{T} stays lost. Forever, probably.' },
  clean:     { v: 'Clean up {t}!',    need: 'water push fast shrink summon burn', win: ['Squeaky clean.', 'Spotless! The janitor weeps with gratitude.'], lose: '{T} remains disgusting. The city sighs.' },
  deliver:   { v: 'Get {t} to safety!', need: 'fly fast lift shrink sneak push luck', win: ['Delivered! Five stars.', 'Special delivery! No tip, though.'], lose: '{T} never arrived. One star.' },
  defuse:    { v: 'Defuse {t}!',      need: 'freeze stop see lift fly water luck shrink', win: ['Defused! The ticking stops. So does your heart, briefly.', 'Disarmed. Everyone exhales.'], lose: 'KABOOM. Everyone is fine but very sooty.' },
  // villain
  steal:     { v: 'Steal {t}!',       need: 'sneak fast lift mind distract fly shrink stop summon see luck transform', win: ['Yoink! It is yours now.', 'Stolen! Crime does pay, apparently.'], lose: 'You leave empty-handed. Embarrassing.' },
  ruin:      { v: 'Ruin {t}!',        need: 'break burn gross loud sad water summon plant grow freeze weird food sticky', win: ['Ruined! Mwahahaha.', 'Absolutely destroyed. Chef\'s kiss.'], lose: '{T} survived. Everyone had a lovely time. Ugh.' },
  scare:     { v: 'Scare {t}!',       need: 'scare loud gross transform grow summon weird burn light sneak', win: ['They will need therapy. Excellent.', 'Screams echo. Music to your ears.'], lose: '{T} was not scared. They laughed. At you.' },
  escape:    { v: 'Escape from {t}!', need: 'fly fast sneak stop push distract transform plant sticky freeze light', win: ['You got away! Catch you never.', 'Escaped! They will never find you. You left a trail.'], lose: 'Caught! You spend the night in a very clean cell.' },
  trick:     { v: 'Trick {t}!',       need: 'mind transform sneak distract luck weird sad see', win: ['Fooled! They will figure it out in three to five business days.', 'Bamboozled.'], lose: '{T} saw right through you. Rookie.' },
  annoy:     { v: 'Annoy {t}!',       need: 'loud gross sad distract sticky water weird food summon', win: ['Maximum annoyance reached.', 'They are furious. You are thriving.'], lose: '{T} is weirdly unbothered. You are the annoyed one.' },
  // bosses
  defeat:    { v: 'Defeat {t}! (3 hits, a different power effect each time)', need: 'break shock burn freeze lift push shrink transform stop gross sad scare loud mind sticky plant summon water light weird', win: ['VICTORY! The city will name a sandwich after you.'], lose: '{T} wins this round. Dramatic music plays.' },
};
for (const k in GOALS) GOALS[k].need = GOALS[k].need.split(' ');
const HERO_GOALS = ['stop', 'catch', 'rescue', 'extinguish', 'fix', 'calm', 'cheer', 'find', 'clean', 'deliver', 'defuse'];

const NOPE_GOAL = ['It did not help. At all.', '{T} seems unbothered.', 'That was not it, chief.', 'Somewhere, a narrator sighs.', 'Bold. Useless, but bold.'];
const NOPE_PROP = ['{T} did not need that.', 'Fun, but pointless.', 'Interesting choice. Wrong, but interesting.', 'Nothing useful happens.'];
const OOPS_HERO = ['That was an innocent bystander. Collateral damage +1.', 'The bystander will be sending you an invoice.', 'A news crew caught that on camera. Great.'];
const OOPS_VILLAIN = ['Deliciously evil. Also irrelevant.', 'Evil points for style! But the job is not done.', 'Unnecessary cruelty. You love to see it.'];
const WING = ['flail wildly at', 'throw your shoe at', "yell 'HEY!' at", 'wave your arms at', 'attempt a cartwheel toward', 'throw a pebble at', 'make a weird noise at', 'point dramatically at'];

// ---------- 200 POWERS: name | effect tags | "You ___ the target" ----------
const POWERS = `Flight|fly lift push|swoop down on
Super Strength|lift break push|body-slam
Super Speed|fast stop distract|run 400 laps around
Invisibility|sneak scare distract|sneak up invisibly on
Telekinesis|lift push stop|levitate
Pyrokinesis|burn scare light|hurl a fireball at
Cryokinesis|freeze stop|blast a freeze ray at
Electrokinesis|shock light break|zap
Hydrokinesis|water push|hose down
Laser Eyes|burn light break|fire eye-lasers at
X-Ray Vision|see luck|x-ray
Telepathy|mind see|read the mind of
Mind Control|mind stop|hypnotize
Shapeshifting|transform sneak distract|shapeshift into a perfect copy of
Healing Touch|heal mind|lay healing hands on
Time Stop|stop fast|freeze time around
Teleportation|fast sneak fly|teleport right next to
Giant Growth|grow break scare|grow 50 feet tall and loom over
Shrink Ray Fingers|shrink|point a shrink ray at
Self-Duplication|distract lift fast|send twelve clones of yourself at
Stretchy Limbs|lift stop sticky|stretch your arms around
Force Fields|stop push|trap in a force bubble
Sonic Scream|loud break scare|scream at
Animal Whispering|summon mind|call every animal in the area to
Plant Control|plant sticky|grow vines around
Weather Control|water shock push|summon a tiny storm over
Magnetism|lift push|magnetically yank
Precognition|see luck|predict every move of
Super Luck|luck|get absurdly lucky near
Wall Crawling|fly sneak|crawl along the walls toward
Silly String Wrists|sticky distract|spray silly string at
Phasing|sneak|phase straight through
Darkness Control|scare sneak|smother in darkness
Light Beams|light heal|blast radiant light at
Earthbending|break lift stop|raise a rock wall under
Wind Control|push fly|blow a gale at
Regeneration|heal distract|heroically take a hit for
Sound Waves|loud distract|blast a sound wave at
Gravity Control|lift stop push|flip gravity for
Super Breath|push freeze|huff and puff at
Energy Blasts|break push light|fire an energy blast at
Utility Gadgets|lift sticky luck|throw a random gadget at
Kung Fu Mastery|break push stop|karate-chop
Illusions|distract scare transform|cast a spooky illusion around
Skeleton Summoning|summon scare|raise a skeleton crew around
Toxic Touch|gross stop|poke with a toxic finger
Acid Spit|break gross|spit acid at
Explosive Palms|break burn loud|detonate a mini-explosion near
Retractable Claws|break scare|slash at
Portal Making|fast sneak push|open a portal under
Empathy|mind heal sad|deeply empathize with
Super Hearing|see|eavesdrop on
Metal Skin|break stop|headbutt
Rubber Body|push distract|bounce off
Smoke Form|sneak gross|envelop in smoke
Vampire Charm|mind scare|seductively stare at
Werewolf Form|scare transform loud|howl menacingly at
Bug Swarm|summon gross scare|unleash a bug swarm on
Technopathy|shock mind|hack
Acrobatics|fast distract|do a triple backflip over
Spice-Level Control|burn scare food|crank up the spice level of
The Power to Disappoint Others|sad stop|deeply disappoint
Talking to Pigeons|summon distract|dispatch a pigeon squadron at
Infinite Mayonnaise|sticky gross food|drown in mayonnaise
Chicken-ification|transform|point a chicken finger at
Thunderous Sneeze|loud push gross|sneeze violently at
Dad Joke Generation|sad distract|tell a dad joke to
Summon Exactly One Bee|summon scare|summon exactly one bee at
Perfect Parallel Parking|luck fast|parallel-park flawlessly beside
Grandma's Kitchen Aroma|food heal mind|waft the smell of grandma's soup at
Elevator Music Aura|distract sad stop|play elevator music at
Glitter Bombs|light distract weird|glitter-bomb
Banana Peel Generation|push stop|drop a banana peel under
Open Any Jar|break lift luck|aggressively unscrew
Unbroken Eye Contact|scare mind|make unbroken eye contact with
Bureaucracy Manipulation|stop sad|bury in paperwork
Wi-Fi Password Sense|see luck|guess the Wi-Fi password of
Interpretive Dance|distract weird|perform an interpretive dance for
Only Invisible When Nobody Looks|sneak|tiptoe toward
Mild Telekinesis|push distract|gently nudge
Crab Summoning|summon scare|unleash a bucket of crabs on
Contagious Yawning|stop mind|yawn contagiously at
Turning Into a Couch|transform distract|become a very comfy couch near
Cheese Manipulation|food sticky|fondue
Fart Propulsion|fly gross push|rocket-fart past
Bubble Wrap Skin|push loud|pop your bubble wrap skin at
Infinite Pockets|lift luck distract|pull a toaster from your pocket and throw it at
Weaponized Small Talk|stop sad distract|make small talk with
Ghost Pepper Breath|burn gross|exhale volcanic breath at
Spontaneous Musical Numbers|distract loud mind|burst into song at
Sock Puppet Army|summon distract|send a sock puppet army at
Excessive Politeness|mind sad|apologize sincerely to
Bad Luck Aura|break weird|stand ominously near
Gravy Body|sticky gross water|ooze gravy over
Shopping Cart Command|push fast|stampede shopping carts at
Toast Launching|food push|launch toast at
Spaghetti Arms|sticky lift|lasso with spaghetti arms
Cuteness Overload|mind heal|do puppy eyes at
Hamster Transformation|shrink sneak transform|turn into a hamster and nibble
Pun Mastery|sad distract|fire a pun at
Disco Aura|light distract weird|start a disco around
Instant Amnesia|mind distract|erase the short-term memory of
Snack Summoning|food summon|summon snacks for
Turbo Knitting|sticky stop|knit a cozy sweater around
Groovy Vibes|light weird|radiate groovy vibes at
Teleport Exactly One Meter|fast sneak|teleport exactly one meter toward
Infinite Glue|sticky stop|glue
Rubber Duck Rain|summon distract water|rain rubber ducks on
Talking to Furniture|see mind|interrogate the furniture about
Super Smell|see|sniff out
Bread Command|food lift|command an army of baguettes at
Extreme Tallness|grow lift|reach way up and grab
Emotional Support Aura|heal mind|give a long, warm hug to
Jelly-fication|transform food|jelly-fy
Ice Cream Hands|freeze food|scoop ice cream onto
Aggressive Napping|stop luck|nap aggressively next to
Volume Knob Control|loud stop|turn the volume all the way up on
Accidental Teleportation|push weird|accidentally teleport
Instant Mustaches|plant distract weird|grow a magnificent mustache on
Shockwave Hiccups|loud push|hiccup a shockwave at
Prehensile Hair|lift sticky|grab with your prehensile hair
Selfie Flash|light distract|flash a selfie at
Duck Army|summon loud|release the ducks on
Slapstick Physics|push break luck|trip over
Movie Trailer Voice|loud scare|narrate dramatically at
Living Tattoos|summon scare|unleash your tattoos on
Plumbing Mastery|water heal|plumb
Mechanic's Touch|heal shock|tinker with
Crystal Prison|freeze stop break|encase in crystal
Sandstorm Body|push gross sneak|sandblast
Cloud Riding|fly water|ride a raincloud over
Permanent Sugar Rush|fast loud|sugar-rush past
Paper Airplane Mastery|fly distract|launch paper airplanes at
Bowling Ball Body|push break|roll like a bowling ball into
Grandma Strength|lift food heal|pinch the cheeks of
Laser Pointer Finger|distract light summon|wiggle a laser dot at
Bees in Your Hair|summon scare|shake your bee-filled hair at
Chef's Kiss|food heal|chef's-kiss
Thunder Clap|loud push break|clap thunderously at
Graffiti Vision|weird distract|graffiti a mustache on
Flower Power|plant heal|bloom flowers all over
Mirror Body|light distract|reflect sunlight at
Ventriloquism|distract mind|throw your voice behind
Coffee Overdrive|fast loud|zip jitterily around
Moonwalk Speed|fast distract|moonwalk circles around
Hypnotic Accordion|mind loud|play hypnotic accordion at
Cursed Fortune Cookies|luck sad|hand a cursed fortune cookie to
Weaponized Allergies|gross loud|sneeze pollen at
Telekinesis (Spoons Only)|lift distract|send floating spoons at
Lightning Hair|shock|headbang lightning at
Snow Globe Bubble|freeze stop|seal inside a snow globe
Wet Sock Slap|gross push|slap with a wet sock
Personal Rain Cloud|water sad|rain on
Squirrel Diplomacy|summon mind|negotiate with squirrels about
Giant Bubble Blowing|fly stop|trap in a giant bubble
Giant Hands|lift break|grab with giant hands
Weaponized Nostalgia|sad mind|hit with weaponized childhood memories
Pizza Teleportation|food fast|teleport a pizza onto
Ninja Smoke Bombs|sneak distract|smoke-bomb
Pocket Black Hole|lift break weird|vacuum up
Mime Walls|stop distract|mime an invisible box around
Shy Invisibility|sneak sad|blush invisibly at
Rocket Boots|fly fast burn|rocket-boot past
Inflation|grow weird|inflate
Origami Folding|shrink transform|fold like origami
Lullaby Voice|stop mind heal|sing a lullaby to
Boomerang Sandals|push luck|boomerang a sandal at
Human Tornado|push fly break|spin like a tornado into
Electric Handshake|shock|shake hands with
Ghost Possession|mind sneak scare|possess
Lucky Socks|luck|wiggle your lucky toes at
Paralyzing Monologue|stop sad|monologue at
Bacon Summoning|food summon|summon sizzling bacon near
Slow-Motion Field|stop|slow down
Trampoline Legs|fly push|bounce over
Void Hamster|summon weird|release the void hamster on
Robot Voice|mind loud|beep-boop commands at
Mood Lighting|light mind|set the mood lighting around
Infinite Bubblegum|sticky|bubblegum-trap
Snowball Fists|freeze push|pelt with snowballs
Medieval Spoon Expertise|see distract|lecture about medieval spoons to
Sarcasm Ray|sad|sarcastically compliment
Lasso of Mild Truth|mind stop|lasso
Dragon Burps|burn loud gross|burp fire at
Earthquake Stomp|break push|stomp the ground near
Chocolate Touch|transform food|turn to chocolate
Grumpy Clone|distract lift|send your grumpy clone at
Mud Slinging|sticky gross|mud-splatter
Firework Fingers|light loud burn|fire fireworks at
Cartoon Anvils|break stop|drop an anvil on
Wise Owl Summoning|summon see|send a wise owl to
Hyper Hair Growth|plant sticky|tangle up in your hair
Tickle Rays|distract stop|tickle
Supreme Sass|sad scare|side-eye
Balloon Animal Mastery|distract transform fly|twist a balloon animal for
Leaf Blower Mouth|push|leaf-blow
Useless Cosmic Awareness|see weird|explain the universe to
Unlimited Coupons|luck distract|throw coupons at
Sock Combustion|burn|ignite the socks of
Magic Mop|water heal|mop around
Gaze of Mild Inconvenience|stop sad|mildly inconvenience
Weaponized Yodeling|loud scare|yodel at
Pigeon Transformation|transform fly|turn into a pigeon and peck
Lava Lamp Body|burn light weird|ooze lava-lamp goo at`
  .split('\n').map(l => { const [n, e, a] = l.split('|'); return { n, e: e.split(' '), a }; });
