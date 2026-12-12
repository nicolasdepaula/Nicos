# Super Random

A silly pixel-art game: you get a random superpower and use it to be a hero or a villain in short, timed point-and-click scenes. Open `index.html` in a browser; there is no build step.

## How it plays
1. Make your character (body type, hair, hair colour, eye colour, skin colour). You start in civilian clothes and can grab a random funny mask.
2. Spin for a random superpower (204 of them).
3. Pick a job from the hub: heroic or villainous.
4. In the scene, pick a power, then click anything. Every object reacts to every power. Some solve the job directly, some through props (banana peels, hydrants, pianos), and some just cause chaos.
5. Level 1 → 3 acts → Level 2 (new power, costume editor unlocks) → 4 acts → Level 3 (new power) → 4 acts → boss fight → ending, then endless mode.

## How the combinations work
Nothing is written per combination. Instead:
- Each **power** has 1 to 3 **effect tags** out of 29 (`burn`, `freeze`, `mind`, `summon`, `sad`...) plus an action phrase ("crank up the spice level of").
- Each **job** has a **goal type** (`stop`, `rescue`, `steal`, `ruin`...) that accepts a set of tags. A job can override that set.
- **Props** carry **tricks**: "these tags on me solve these goal types".
- Text is built from: action phrase + effect reaction + goal outcome. Visuals come from the effect (fire, ice, chicken, rain cloud, vines...).

## Files
| File | What's in it |
|---|---|
| `js/data.js` | Effect tags, goal types, flavour text, the 204 powers |
| `js/events.js` | 51 heroic jobs, 51 villainous jobs, 2 bosses (one line each) |
| `js/art.js` | Procedural pixel art: character drawer, NPCs, objects with prop tricks, 14 backgrounds |
| `js/game.js` | Game logic, scenes, wardrobe, power roulette, UI |
| `css/style.css` | Styling |

To add a power, add one line to `POWERS` in `js/data.js`. To add a job, add one line to `EVENTS` in `js/events.js`.
