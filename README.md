# Pixel Vigilante

A menu-driven pixel-art street-justice RPG. You're a disgruntled teen who takes justice into their own hands.

- **Protagonist**: one fixed hero drawn from his reference sheet (`art/hero/protagonist_sheet.png`): street pose in the hideout, back view in fights with punch / kick / special / item poses for the moves, and a HUD face that reacts (stern in fights, startled when hit, hurt when low, grinning on a win). New game asks only for a name and a reason.
- **Tutorial with Aoife**: from the first night, Aoife coaches you by phone: HUD, patrolling, then three scripted fights in the Back Alleys (moves and aiming, then targets, limbs, items and fleeing). In the third fight she drops in and joins as your companion. You choose her moves too: Snap Kick, Taunt (draws attacks), Patch Up (heals whoever's worse off), Blue Streak (hits everyone). She grows with your level and sits out once knocked down until you sleep. New game has a "Skip the tutorial" option (she joins straight away).
- **Combat**: Fear & Hunger-style, over-the-shoulder. Your hero's back faces the camera, enemies stand in front. Pick a move, then aim at **head / torso / arms / legs**. Breaking limbs concusses, disarms or cripples.
- **Adventure**: hideout → city map → 5 districts (Back Alleys, Neon Strip, The Docks, Old Town, Spire Tower), each with a boss, plus the Kingpin. Enemies come from the enemy sprite sheet (standing, hit and defeated states, mirrored to face you); `python3 tools/build_enemies.py` re-cuts them from `art/enemy_sheet.png`.

## Play
Serve the folder over HTTP (sprites are read into canvases, which `file://` blocks):

```
python3 -m http.server 8000   # then open http://localhost:8000
```

Keys: arrows to move, Enter/Z to choose, Esc/X to go back. Mouse and touch work too.

## Rebuilding the protagonist
```
python3 tools/build_protagonist.py
```
cuts every pose and face out of the reference sheets (the hero's and Aoife's), removes the white grid background, and writes
`assets/protagonist/` and `assets/aoife/`. The sheet isn't on an exact pixel grid, so sprites stay at sheet resolution
and are drawn smoothly.

## Rebuilding the old character-creator sprites (not used for now)
All art comes from the *Super Random Reference* atlas PNGs. `art/src` holds them reduced back
to native pixel size (each atlas PNG is an exact 4x enlargement, so this is lossless), one file
per atlas cell. `tools/build_art.py` cuts the layers apart and lines them up without repainting
anything, then writes the game's `assets/` and `assets/hero/manifest.js` with the anchors:

```
python3 tools/build_art.py
```

Seven street outfits were clipped at the cell edge in the first atlas. `art/src/recrop` holds the
matching cells of the *Crop Corrected* pack, and `tools/extend_crops.py` (already run; rerun only
if `art/src` is replaced) aligns each one to the original crop and copies in just the pixels
outside the old edge (arms, ponytails), so the original pixels stay untouched.

Hairstyles are fitted onto the face kit automatically (cover the skull, keep eyes and brows
clear), and at runtime the face kit's skull is cut away above the hair's edge.

The hero is composited at runtime in faux-pixel "HD": the 64x64 face kit (base, eyes, mouths)
with the hairstyle and mask on top makes the portrait and the head of the street figure, and
the rear combat figure is outfit + hairstyle + mask, each layer at its own pixel density.
