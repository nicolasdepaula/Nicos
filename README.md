# Super Random

A turn-based pixel-art superhero RPG. You make a hero, patrol the city and fight street crime in front-on battles: your hero has their back to the camera and the enemies stand in front of you. At level 10 you get a random superpower out of 204.

Open `index.html` in a browser. There is no build step.

## How it plays
1. **Create your hero.** Choose a masculine or feminine figure, body type, hair, colours and street clothes, plus a ridiculous civilian mask. Body type changes your stats slightly: buff hits harder, skinny is faster, round is tankier.
2. **Pick your starting moves.** Choose one attack, one self buff or heal, and one enemy debuff, each from a pool of 4. Slot 4 stays empty for now.
3. **Patrol the city.**
   - The city has 5 districts: Old Town, The Harbor, Factory Row, Uptown and The Tower.
   - Dark alleys spawn random fights, sometimes against a gang of 2 or 3.
   - Rival "trainer" fighters challenge you when you walk into their line of sight.
   - Each district ends in a boss behind a barricade. Beat the boss to open the next district.
4. **Battle.** Battles are turn-based:
   - Moves use PP. Turn order follows priority, then Speed.
   - Stat stages go from -6 to +6. Statuses are Burned, Frozen, Zapped, Nauseous and Chicken.
   - Crits, misses, multi-hit moves and recoil all work.
   - Some moves hit every enemy.
   - Weaknesses matter. Robots hate zaps, ghosts shrug off punches but fear light, and blobs ignore pushing.
5. **Level up from 1 to 100.** You climb 10 ranks, from Street Vigilante to Savior of Humanity. You learn new basic moves along the way.
6. **Level 10: superpower.** A slot machine picks one of 204 powers. It gives you a signature move for slot 4, and your costume unlocks. Each power has 6 techniques, unlocked at levels 10, 25, 40, 60, 80 and 90. The techniques are built from the power's effect tags (burn, freeze, mind, summon...), so every power fights differently.
7. **Costumes.** Pick a suit, pattern, colours, cape, briefs over tights, belt, chest emblem, gloves, boots, mask and extras. You can switch between costume and street clothes at any time in the wardrobe.
8. **Places in town.**
   - Your hideout: rest, wardrobe, move board, save.
   - Safehouses: rest, and they set where you wake up after a loss.
   - Corner stores: energy bars, burritos, coffee, hot sauce and smoke bombs.

## Controls
- Arrows or WASD to move, Shift to run.
- Z or Enter to talk and confirm. X or Esc for the menu and to go back. M to mute.
- In battle, click or tap the buttons, or click an enemy to target it.
- Phones get a touch pad in landscape. In battle you tap the menu directly.

## Code layout
- `js/sprite.js`: the sprite engine. Characters are built from small 3D primitives (capsules, ellipsoids, boxes and cloth sheets), rendered with a z-buffer into 4 views. A per-pixel material rule decides skin, cloth, masks, hair strands, emblems and so on, and shading uses hue-shifted colour ramps. New costume pieces are data: add an option to `OPT` and a branch in the material rule.
- `js/powers.js`: the 204 powers and their 29 effect tags.
- `js/moves.js`: starter pools, the level-up learnset, superpower moves, enemy moves, statuses and type matchups.
- `js/enemies.js`: ranks, enemy archetypes, bosses and districts.
- `js/map.js`: the procedural city map and tile art.
- `js/battle.js`: battle engine, AI, animations and HUD.
- `js/audio.js`: sound effects and the chiptune music engine.
- `js/game.js`: state, saving, overworld, menus, creator and wardrobe, and progression.
