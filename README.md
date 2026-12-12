# Super Random

A silly pixel-art game: you get a random superpower and use it to be a hero or a villain in short, timed point-and-click scenes. Open `index.html` in a browser; there is no build step.

## How it plays
1. Make your character (masculine or feminine figure, body type, hair, hair colour, eye colour, skin colour). You start in civilian clothes and can grab a random funny mask.
2. Spin for a random superpower (204 of them).
3. The hub hands you one random job. No rerolls: you get what the city throws at you.
4. In the scene, pick a power, then click anything: people, props, or the map itself (the sky, the floor, the pond, the oven, the big red button...). Every target reacts to every power. Some solve the job directly, some through props and map tricks (banana peels, hydrants, a lightning storm, a flooded floor), and some just cause chaos.
5. Mind your conscience. A hero who zaps innocents gets a strike (3 strikes = fail), and one who hurts a granny, a kid or a pet is **DISGRACED** on the spot. A villain who heals, feeds or cheers people up loses villain cred, and being nice to a granny or a kitten means **TOO NICE!**: mission failed.
6. **Combos:** use one power, then a different one within 6 seconds. If their effects pair up (water + zap, fire + ice, grow + food...), they combine into something bigger, like ELECTRO-PUDDLE, STEAM EXPLOSION or GIANT SANDWICH. Sometimes your powers tangle up on their own. A combo deals double damage to a boss.
7. **Death:** some jobs are marked Deadly. Get them VERY wrong (set the bomb on fire, feed the lion while standing next to it, call lightning on a rooftop) and you die. You have 3 lives; lose them all and it is game over.
8. **Interludes:** between jobs, random stuff can happen: a glowing hot dog, a radioactive spider, a power-swap party, a fortune teller who spills a combo secret. Your choices can give or take lives, swap powers, give a time bonus and more.
9. **Wrong tool for the job:** powers fail on the wrong target, and failure is part of the joke. You cannot amnesia a car, set fire to a ghost or emotionally hurt a crocodile. About 30 niche powers only work in very specific places (Talking to Pigeons needs pigeons, Plant Control needs to be outdoors, Telekinesis (Spoons Only) needs spoons).
10. **Ranks:** climb from Concerned Citizen and Amateur Vigilante all the way to LEAGUE OF FAIRNESS MEMBER, or from Mildly Rude Person to SYNDICATE OF UNFAIRNESS MEMBER. Being too balanced makes you an Agent of Pure Chaos. Moral failures cost you rank.
11. **Busy scenes:** every place is full of moving details and things to click (traffic lights, balconies, paintings, the DJ booth, the DO NOT TOUCH lever...). Most of them cause trouble: a conscience strike, lost time, scene-wide chaos, or a failed mission. A few can help.
12. Level 1 → 3 acts → Level 2 (new power, costume editor unlocks) → 4 acts → Level 3 (new power) → 4 acts → boss fight → ending, then endless mode.

## Quality of life
- Autosave after every job, with Continue on the title screen. Starting a new game asks before overwriting.
- Settings: sound effects, music, volumes, timer (normal, relaxed, off), hover labels, screen shake, flashing effects, larger text, fullscreen, delete save.
- Pause menu (Esc). Keys: 1-4 powers, W wing it, Enter continue, M mute, F fullscreen.
- Landscape layout: the scene and the power panel fit the screen side by side. Phones get a hint to turn sideways.
- Chiptune soundtrack with drums, bass, arpeggios and a melody: separate tracks for the menu, jobs, the boss fight and interludes.
- Job-specific wording: stopping a runaway stroller is a rescue, not an arrest. Only real baddies get knocked flat, and dropping a piano on something you are meant to protect counts against you.
- Villain jobs are switched off for now (`VILLAINS` flag in `js/game.js`).

## How the combinations work
Nothing is written per combination. Instead:
- Each **power** has 1 to 3 **effect tags** out of 29 (`burn`, `freeze`, `mind`, `summon`, `sad`...) plus an action phrase ("crank up the spice level of").
- Each **job** has a **goal type** (`stop`, `rescue`, `steal`, `ruin`...) that accepts a set of tags. A job can override that set.
- **Props** carry **tricks**: "these tags on me solve these goal types".
- Text is built from: action phrase + effect reaction + goal outcome. Visuals come from the effect (fire, ice, chicken, rain cloud, vines...).
- Each effect has an **FX style** (beam, fireball, swarm, spiral, tractor beam...), and powers named after a thing (pigeons, toast, anvils, bees, mayo...) throw or summon that thing.
- **Map hotspots** carry tricks too, and many trigger **global events** that change the whole scene (rain, flood, quake, disco, stampede, pigeon storm...).
- Every target has a **kind** (precious, innocent, baddie, valuable, property) and every effect is harmful, kind or neither. Karma comes from those two.

## Files
| File | What's in it |
|---|---|
| `js/data.js` | Effect tags, goal types, flavour text, the 204 powers |
| `js/events.js` | 51 heroic jobs, 51 villainous jobs, 2 bosses (one line each) |
| `js/art.js` | Procedural pixel art: outlined sprite renderer, character drawer, NPCs, objects with prop tricks |
| `js/world.js` | 14 backgrounds, map hotspots, global events, karma kinds, power FX styles and flavour sprites |
| `js/extra.js` | Deadly mistakes, 42 power combos, 21 interludes, target immunities, niche powers, ranks |
| `js/decor.js` | Clickable scene details (mostly traps), ambient animation, lighting |
| `js/game.js` | Game logic, scenes, wardrobe, power roulette, UI |
| `css/style.css` | Styling |

To add a power, add one line to `POWERS` in `js/data.js`. To add a job, add one line to `EVENTS` in `js/events.js`.
