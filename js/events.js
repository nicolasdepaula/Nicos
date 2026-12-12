// ============================================================
//  SUPER RANDOM — events
//  side | title | background | goal type | goal object | name | props | briefing | extras
//  extras: hi (goal is up high), big (big fire), need=... (custom tags), hp=N (boss), side
// ============================================================
const EVENTS = `H|Purse Snatcher!|street|stop|thief|purse snatcher|granny banana hydrant|A purse snatcher grabbed Granny Edna's handbag and is getting away!|
H|Cat Up a Tree|park|rescue|cat|Mr. Whiskers|tree ladder dog|Mr. Whiskers is stuck up a tree, judging everyone below.|hi
H|The Bakery Is on Fire|street|extinguish|fire|bakery fire|hydrant chef cake|The bakery is on fire! The croissants are TOO flaky!|big
H|Runaway Stroller|street|stop|stroller|runaway stroller|biz car banana|A stroller is rolling toward traffic! The baby seems to be enjoying it.|need=stop lift fast sticky plant fly luck mind
H|Bank Heist in Progress|bank|stop|thief|bank robber|guard vault money|A bank robber is making a run for it with a sack of cash.|
H|Lost Kid at the Supermarket|market|find|kid|lost kid|tourist icecream cart|A small child vanished somewhere between aisle 4 and the cookies.|
H|Kite Emergency|park|rescue|kite|Timmy's kite|tree kid bench|Timmy's kite is stuck in a tree. Timmy is inconsolable.|hi
H|Grumpy Croc on the Loose|zoo|catch|croc|Chompers the crocodile|tourist banana kid|Chompers escaped the reptile house and is heading for the snack bar.|
H|Wedding Cake Delivery|party|deliver|cake|wedding cake|bride chef piano|The wedding cake must reach the table. It is five tiers of pure anxiety.|
H|Haunted Office|office|calm|ghost|office ghost|biz computer speaker|A ghost is haunting the 3rd floor and stealing everyone's staplers.|
H|Bomb at the Museum|museum|defuse|bomb|suspicious ticking box|statue guard painting|Somebody left a ticking box next to a priceless statue.|
H|Toddler Meltdown|market|calm|kid|screaming toddler|icecream granny cart|A toddler was told 'no' and is now screaming at the frequency of a jet engine.|
H|Mic Failure|street|fix|speaker|the Mayor's microphone|mayor tourist cop|The Mayor's microphone died mid-speech. Democracy depends on you.|need=heal shock see luck fast weird
H|Pigeon Riot|park|calm|pigeons|pigeon gang|bench granny trash|The pigeons have unionized and are demanding better bread.|
H|Cow on the Highway|street|catch|cow|Bessie the cow|car cop banana|Bessie the cow escaped and is causing a traffic jam of honking proportions.|
H|Swimmer in Trouble|beach|rescue|tourist|drowning tourist|lifeguard crate icecream|A tourist swam too far out. The lifeguard is asleep.|
H|Toxic Slime Spill|lab|clean|slime|toxic slime|sci computer crate|A beaker of toxic slime spilled. It is growing. It is giggling.|
H|Vandalized Statue|park|clean|statue|graffiti-covered statue|mime trash hydrant|Someone drew a mustache on the city's founder. In permanent marker.|
H|Toaster Uprising|lab|stop|robot|angry toaster-bot|sci computer speaker|A robot toaster gained sentience and wants revenge for all the burnt bread.|
H|Lost Alien|street|calm|alien|confused alien|tourist cop car|An alien is lost and panicking. It keeps asking for 'Kevin'.|
H|Grandpa's Dentures|park|find|dog|dentures (inside a dog)|granny bench tree|Grandpa's dentures were last seen going into a dog.|
H|Runaway Ice Cream Truck|street|stop|icecream|runaway ice cream truck|kid hydrant banana|The ice cream truck has no driver. It is still playing its little song.|
H|Trapped in the Sewer|sewer|rescue|worker|trapped sewer worker|manhole croc ladder|A sewer worker is trapped down here with a crocodile named Gary.|
H|The Saddest Clown|party|cheer|clown|deeply sad clown|cake balloons speaker|The birthday clown is having an existential crisis.|
H|Mime in a Real Box|street|rescue|mime|trapped mime|tourist cop bench|A mime got stuck in an invisible box. It turned out to be real.|need=break lift burn shock push fast luck sneak heal
H|Bees vs Picnic|park|calm|hive|furious beehive|granny cake bench|Furious bees are ruining the senior citizens' picnic.|
H|The Rooftop Goose|rooftop|catch|goose|evil goose|crate lamp worker|An evil goose has taken over the rooftop. It honks with malice.|
H|Possessed Printer|office|fix|computer|printer from beyond|biz crate speaker|The office printer is possessed. It only prints the word 'DOOM'.|need=heal shock see luck break freeze weird
H|Ring Down the Drain|party|find|fountain|wedding ring (in the fountain)|bride biz cake|The groom dropped the wedding ring into the fountain. He is sweating.|
H|Melting Ice Swan|party|fix|statue|melting ice sculpture|chef piano speaker|The ice swan is melting before the toast!|need=freeze stop luck weird heal
H|Parade Balloon Escape|street|catch|balloons|giant parade balloon|mayor kid lamp|The giant parade balloon broke loose and is drifting off.|hi need=lift fly sticky stop plant summon grow shrink
H|Supermarket Stampede|market|calm|tourist|crowd of panicking shoppers|cart icecream speaker|Someone yelled 'free samples' and now it is chaos.|
H|Lion on the Loose|zoo|catch|lion|Gerald the lion|tourist kid crate|Gerald the lion escaped. He just wants a hug, but that is still a problem.|
H|Seagull Thief|beach|stop|gull|french-fry-stealing seagull|tourist icecream crate|A seagull is stealing fries with military precision.|
H|Crossing the Street|street|deliver|granny|Granny Edna|car cop lamp|Granny Edna needs to cross a very busy street. She is in no hurry.|
H|Ghost in the Museum|museum|calm|ghost|Sir Spooksalot|painting statue guard|A 400-year-old ghost is upset about the new modern art wing.|
H|Lost Dog|park|find|dog|Sir Barksworth|kid bench tree|Sir Barksworth ran away. He is hiding in plain sight.|
H|Pie-Throwing Clown|party|stop|clown|pie-throwing clown|cake bride pie|A rogue clown is throwing pies at wedding guests. Nobody is safe.|
H|Blob on Main Street|street|stop|monster|slime monster|car cop lamp|A slime monster is oozing down Main Street, eating parked cars.|
H|Modern Pirate|beach|stop|pirate|modern pirate|crate lifeguard gull|A pirate is stealing beach towels. Arr, and also, why.|
H|Science Fair Volcano|lab|extinguish|fire|baking-soda volcano (somehow real lava)|kid sci computer|A science fair volcano erupted with actual lava. First place, though.|
H|Possessed Shopping Cart|market|stop|cart|possessed shopping cart|granny icecream banana|A shopping cart is rolling around on its own, ramming old ladies.|
H|Lost Wallet|street|deliver|money|lost wallet|biz trash pigeons|You found a lost wallet. Return it before you are tempted.|
H|Raccoon Raid|night|catch|raccoon|trash panda boss|trash dog lamp|A raccoon crime boss is raiding the alley garbage.|
H|Rooftop BBQ Inferno|rooftop|extinguish|fire|BBQ inferno|chef crate lamp|Someone used rocket fuel to light the BBQ.|
H|Mugging in the Alley|night|stop|thief|mugger|tourist trash lamp|A mugger is cornering a tourist in a dark alley.|
H|Harsh Food Critic|kitchen|cheer|critic|grumpy food critic|chef cake pie|The critic hates everything. The restaurant's future depends on one smile.|
H|Grease Fire|kitchen|extinguish|fire|grease fire|chef cake crate|The kitchen is on fire. The chef is fighting it with olive oil.|
H|Escaped Convict|beach|stop|thief|escaped convict|lifeguard banana crate|An escaped convict is blending in at the beach. Badly. He is in stripes.|
H|Playground Bully|park|stop|teen|playground bully|kid bench icecream|A bully is stealing lunch money at the playground.|need=mind sad scare stop transform distract shrink sticky
H|Opera Singer Lost Her Voice|party|fix|singer|opera singer's voice|speaker piano critic|The opera singer lost her voice right before the big aria.|need=heal mind luck food weird
V|Candy from a Baby|park|steal|stroller|baby's lollipop|granny cop bench|The ultimate villain move. A baby. A lollipop. You.|
V|Rob the Bank|bank|steal|vault|bank vault|guard atm money|The vault is full of money. Allegedly.|
V|Wreck the Wedding|party|ruin|cake|wedding cake|bride piano chef|Someone did not invite you to this wedding. Time for revenge.|
V|The Star of Snorbania|museum|steal|gem|the Star of Snorbania|guard statue painting|The world's biggest diamond. Lightly guarded. Suspiciously so.|
V|Catnap the Mayor's Cat|street|steal|cat|Sir Fluffington|mayor cop tree|Steal the Mayor's beloved cat for ransom.|
V|Terrorize the Playground|park|scare|kid|group of innocent children|icecream bench clown|Make the children cry. Classic villain stuff.|
V|Escape the Cops|street|escape|cop|Officer Doughnut|car banana manhole|Officer Doughnut is onto you. Time to run.|
V|Sugar, Meet Salt|kitchen|trick|chef|head chef|cake crate pie|Swap the sugar for salt. The dessert competition will never recover.|
V|Rig the Pie Contest|party|trick|critic|pie judge|pie cake chef|Rig the pie contest so your terrible pie wins.|
V|Ruin Beach Day|beach|ruin|tourist|crowd of sunbathers|icecream crate lifeguard|People are having fun at the beach. Unacceptable.|
V|Steal the Mona Lizard|museum|steal|painting|the Mona Lizard|guard statue mime|The world's most famous lizard portrait. Its smile is smug.|
V|Hack City Hall|office|trick|computer|the City Hall mainframe|biz crate speaker|Hack City Hall and rename every street after yourself.|
V|Free the Zoo|zoo|ruin|crate|reptile house cage|guard tourist lion|Unleash the animals. Chaos is the point.|need=break burn shock lift push mind sticky weird luck
V|Grandma's Pension|street|trick|granny|Granny Edna|atm cop dog|Trick Granny Edna out of her pension. She is tougher than she looks.|
V|Sabotage the Speech|street|annoy|mayor|Mayor Puddingham|speaker tourist pigeons|The Mayor is giving a speech. Make it unforgettable for all the wrong reasons.|
V|Picnic Panic|park|annoy|tourist|tourist picnic|pigeons trash bench|A peaceful picnic. Not on your watch.|
V|Rob the Ice Cream Truck|street|steal|icecream|ice cream truck|kid cop hydrant|All of the ice cream. All of it. Yours.|
V|Deface the Founder|park|ruin|statue|the Founder's statue|cop bench pigeons|Give the city's founder a makeover. A bad one.|
V|The Crown Jewels|museum|steal|crown|the Royal Crown|guard statue painting|The Royal Crown is on display. You would look great in it.|
V|Wreck the Science Fair|lab|ruin|robot|prize-winning robot|kid sci computer|A child built a better robot than you. This cannot stand.|
V|Pickpocket Paradise|market|steal|tourist|rich tourist's wallet|cop cart icecream|A tourist with a bulging wallet. Easy pickings.|
V|Hijack the Parade|street|steal|balloons|giant parade balloon|mayor kid cop|Steal the parade's giant balloon. Use it as your new lair.|hi
V|Spook the Night Guard|museum|scare|guard|night guard|statue painting mime|The night guard is alone. The museum is dark. Perfect.|
V|Lunch Money Heist|park|steal|kid|nerd's lunch money|teen bench icecream|A child has $3.50 for lunch. You have no shame.|
V|Short-Circuit the Reactor|lab|ruin|computer|power plant reactor|sci crate fountain|Shut down the city's power. Everyone's phones will die. Mwahaha.|
V|Rob the ATM|street|steal|atm|the ATM|cop lamp trash|An ATM. Unattended. Full of money. Probably.|
V|Pop the Party|party|ruin|balloons|birthday balloons|kid cake clown|It is a child's birthday party. Pop every balloon.|
V|The Golden Spatula|kitchen|steal|trophy|the Golden Spatula trophy|chef critic cake|The cooking contest trophy. Solid gold. Probably.|
V|Bees at the Picnic|park|scare|granny|grannies' picnic|hive cake bench|Unleash chaos on the senior citizens' picnic.|
V|Rooftop Getaway|rooftop|escape|cop|the SWAT team (one guy)|crate balloons lamp|You are cornered on the roof. Find a way out.|
V|The Secret Recipe|kitchen|steal|scroll|secret recipe|chef crate pie|The secret recipe for the city's best meatballs. It will be yours.|
V|Make the Mime Talk|street|trick|mime|mime|tourist cop bench|Make the mime break character. The ultimate humiliation.|need=mind transform sneak distract luck weird sad see scare loud
V|Cow Rustling|street|steal|cow|award-winning cow|cop car hydrant|Bessie won 'Best Cow' three years running. Now she is yours.|
V|Frame the Cop|street|trick|cop|Officer Doughnut|thief car hydrant|Frame Officer Doughnut for your crimes. He will never see it coming.|
V|Toilet Paper Monopoly|market|steal|cart|the last pack of toilet paper|granny cop icecream|There is one pack of toilet paper left in the city. Seize it.|
V|Ruin the Recital|party|ruin|piano|grand piano recital|critic speaker chef|A piano recital. Elegant. Refined. Ruinable.|
V|Steal the Limo|street|steal|car|the Mayor's limo|mayor cop hydrant|The Mayor's limo. Leather seats. Mini fridge. Yours.|
V|Annoy the Lifeguard|beach|annoy|lifeguard|lifeguard Chad|tourist crate icecream|Lifeguard Chad thinks he is so cool. Prove him wrong.|
V|Brainwash the News|office|trick|biz|the TV news anchor|speaker computer crate|Make the news anchor announce that you are 'actually great'.|
V|Halloween Heist|night|steal|kid|trick-or-treater's candy|trash lamp dog|A child with a full bag of Halloween candy. Nobody will know.|
V|Steal the Statue|park|steal|statue|the Statue of Mild Liberty|cop bench tree|It is big, heavy and very much bolted down.|
V|Lab Rat Swap|lab|trick|sci|Dr. Goodfellow|computer crate kid|Swap the lab rats with crocodiles. Science will never be the same.|
V|Rent Is Due|sewer|trick|croc|your landlord (a crocodile)|manhole crate ladder|Your sewer lair's rent is due. Your landlord is a crocodile. Do not pay.|
V|Goose-Napping|park|steal|goose|prize-winning goose|granny bench cop|The prize goose. Mean. Loud. Priceless.|
V|Cut the Line|market|trick|biz|checkout line|cart granny icecream|The checkout line is 40 people long. Not for you.|
V|Embarrass the Sidekick|rooftop|annoy|kidw|Kid Wholesome|crate balloons lamp|Captain Wholesome's sidekick is patrolling alone. Humiliate him.|
V|Doomsday Device Malfunction|lab|fix|bomb|your doomsday device|sci computer crate|Your doomsday device will not turn on. Have you tried turning it off and on again?|need=heal shock see luck fast weird
V|Pizza Raid|kitchen|steal|pie|the last pizza|chef critic crate|The last pizza at the pizzeria. You will NOT share.|
V|Fake Shark Attack|beach|scare|tourist|crowd of beachgoers|crate lifeguard icecream|Convince the beach there is a shark. You are the shark now.|
V|Rush Hour Chaos|street|annoy|biz|morning commute|car lamp hydrant|Make everyone late for work. Pure evil.|
V|Hypnotize the Mayor|office|trick|mayor|Mayor Puddingham|speaker computer guard|Make the Mayor declare a 'National You Day'.|
B|Doctor Calamity Attacks!|rooftop|defeat|drc|Doctor Calamity|crate lamp balloons|The supervillain Doctor Calamity wants to turn the city into one giant parking lot!|hp=3 side=H
B|Captain Wholesome Arrives|street|defeat|capw|Captain Wholesome|kid car hydrant|The city's greatest hero has come to stop you. His teeth are blinding.|hp=3 side=V`
  .split('\n').map((l, i) => {
    const [s, t, bg, g, o, name, props, b, ex = ''] = l.split('|');
    const e = { id: i, side: s, t, bg, g, o, name, props: props.split(' '), b, boss: s === 'B' };
    let rest = ex;
    const ni = rest.indexOf('need=');
    if (ni >= 0) { e.need = rest.slice(ni + 5).trim().split(' '); rest = rest.slice(0, ni); }
    rest.split(' ').filter(Boolean).forEach(x => {
      if (x === 'hi') e.hi = 1; else if (x === 'big') e.big = 1;
      else if (x.startsWith('hp=')) e.hp = +x.slice(3);
      else if (x.startsWith('side=')) e.side = x.slice(5);
    });
    return e;
  });
