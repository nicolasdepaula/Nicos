# Super Random

A turn-based pixel-art superhero RPG. You make a hero, patrol the city and fight street crime in front-on battles: your hero has their back to the camera and the enemies stand in front of you. At level 10 you get a random superpower out of 204.

Open `index.html` in a browser. There is no build step.

## How it plays
0. **Intro.** A New Game opens with a short story told over two pictures of New Raincourt, with rain over the outdoor parts and the odd lightning flash and thunderclap. Press Enter, Space, Z or click to continue; Skip or Esc jumps straight to the creator.
1. **Create your hero.** Give them an everyday name (the hero name comes later, with the power). Choose a masculine or feminine figure, body type, hair, colours and street clothes, plus a ridiculous civilian mask. Builds follow the body sheet (lean, average or stocky; slim, average or curvy) and change your stats slightly: stocky hits harder and takes more, lean is faster, curvy has more HP and power. Street clothes include tees, button-ups, hoodies (with or without sleeves), jackets, flannels, shearling jackets, crop tops and tanks; trousers, cargo pants, shorts and two skirts; and a shirt tied round the waist.
2. **Pick a fighting style.** Each style gives one attack, one self-boost and one dirty trick:
   - Martial Artist: Jab + Cross, Focus Breathing, Leg Sweep.
   - Weapon Fighter: Slash, Battle Stance, Disarm.
   - Sharpshooter: Precise Shot, Steady Aim, Suppressing Fire.
   - Dirty Fighter: Sucker Punch, Play Possum, Pocket Sand.

   Every style move gets one upgrade: attacks at level 4, self-boosts at level 6, dirty tricks at level 8. Moves cannot be swapped; slot 4 is saved for the superpower.
3. **Pick your next fight.** There is no map: a hub screen shows your hero and the current district, with buttons for everything.
   - The city has 5 districts: Old Town, The Harbor, Factory Row, Uptown and The Tower.
   - **Patrol** starts a random street fight, sometimes against a gang of 2 or 3.
   - Each district has two **rivals**. Beat both to call out the district's **boss**, then beat the boss to open the next district. **Travel** moves you between open districts.
   - **Rest** (free), **Corner store**, **Moves** and **Wardrobe** are one click away.
4. **Battle.** Battles are turn-based:
   - Moves use PP. Turn order follows priority, then Speed.
   - Stat stages go from -6 to +6. Statuses are Burned, Frozen, Zapped, Nauseous and Chicken.
   - Crits, misses, multi-hit moves and recoil all work.
   - Some moves hit every enemy.
   - Weaknesses matter. Robots hate zaps, ghosts shrug off punches but fear light, and blobs ignore pushing.
   - **Flee** gets you out of street fights (faster heroes get away more often). Rivals and bosses will not let you leave.
   - After every won fight, something happens on the way back: a grateful shopkeeper, a dropped wallet, a cat on a fire escape and so on. Most come with a choice.
5. **Level up from 1 to 100.** You climb 10 ranks, from Street Vigilante to Savior of Humanity. You learn new basic moves along the way.
6. **Level 10: superpower.** A slot machine picks one of 204 powers. It gives you a signature move for slot 4, you pick your hero name, and your costume unlocks. Each power has 6 techniques, unlocked at levels 10, 25, 40, 60, 80 and 90; each new one takes over slot 4. The techniques are built from the power's effect tags (burn, freeze, mind, summon...), so every power fights differently.
7. **Costumes.** Pick a suit, pattern (V stripe, chest block, panels and more), colours, cape (including a high collar or a long coat), briefs over tights, belt, chest emblem, gloves, boots, mask and extras. You can switch between costume and street clothes at any time in the wardrobe.
8. **Losing** costs half your cash and sends you back to the hub, healed.

## Controls
- Click or tap the buttons. In battle you can also click an enemy to target it.
- Keyboard: arrows or WASD to pick, Z or Enter to confirm, X or Esc for the menu and to go back, M to mute.

## Code layout
- `js/figdata.js`: six traced templates from the reference sheet: the fighting stance (masculine and feminine builds), the back-view bust used in battle, plus the two bald base heads from the gridded hair sheet (portrait, and the head the fighters wear) that every hair overlay is laid on exactly as drawn. Each pixel stores which body part it belongs to (hair, face, shirt, jacket, sleeve, fist, belt, thigh, shoe, ...) and its shade (ink, dark, shadow, base, light).
- `js/hairdata.js`: seventeen hair overlays from the gridded hair sheet (nine masculine, eight feminine, the feminine ones with their own back views), as layers for the portrait, the fighting stance and the back view. The back views are traced from a separate back-view sheet at one fixed scale per figure, so the bald head underneath keeps its shape; letters in those layers mark the ears. Shading digits only, so any hair colour works. In battle the back view loops three idle frames in which only the crown and the hair ends sway.
- `js/herodata.js` and `js/hero.js`: the player hero, copied from the base-body sheet. Each of the 36 outfit figures (three everyday outfits and three hero suits on each of the six bodies) was cut from the sheet at one fixed scale and stored as its own palette, each colour tagged with the part it belongs to (skin, top, layer underneath, bottoms, shoes, suit colours, fixed details). A chosen colour replaces a part's average and keeps every drawn shade; 'as drawn' keeps the sheet's own. The traced heads and hair from the hair sheets go on top. Views: `fight` (standing, as drawn), `portrait` (head and shoulders), `battle` (over the shoulder from behind, with the punch frames) and `back` (straight from behind, for cutscenes); the back is the figure mirrored with the front's inner layers covered by the outer cloth, and a cape over it for caped suits. Use `heroSprite(look, { view, pose, frame })`. Enemies still use the templates in `sprite.js`.
- `js/sprite.js`: the sprite engine. Every human character is one of those templates, recoloured part by part (skin, hair, shirt, jacket, trousers, costume) with clothing rules, plus extra pieces painted on top with the same shading and ink edges: hair styles (retextured from the traced hair), hats, masks, capes, shoulder pads, and enemy weapons held in the raised fist (bat, pipe, knife, kunai, katana, chain, cane, hook, wrench, spray can). Slimes, ghosts, drones and robots are built from rounded shapes shaded the same way (lit from the upper left, ink round every piece). Body types and the punch pose are edits of the fighter grid. New costume pieces are data: add an option to `OPT` and a branch in `dressRule` or `frontGrid`/`backGrid`/`portraitGrid`.
- `js/powers.js`: the 204 powers and their 29 effect tags.
- `js/moves.js`: the four fighting styles and their upgrades, superpower moves, enemy moves, statuses and type matchups. (The old starter pools and learnset stay only so older saves still load.)
- `js/enemies.js`: ranks, enemy archetypes, bosses and districts.
- `js/battle.js`: battle engine, AI, animations, district backdrops and HUD.
- `js/audio.js`: sound effects (thunder included) and the chiptune music engine.
- `js/intro.js`: the opening story: its text, the rain and lightning overlay and the typewriter text box. The pictures are in `img/`.
- `js/game.js`: state, saving, the hub, menus, creator and wardrobe, and progression.
