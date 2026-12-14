# Pixel Vigilante

A menu-driven pixel-art street-justice RPG. You're a disgruntled teen who takes justice into their own hands.

- **Character creator**: built from the sprites in the *Super Random Reference* atlas (bodies M1–M3 / F1–F3, 5 skin tones, 10 hairstyles, 5 hair colours, 4 eyes, 5 eye colours, 4 mouths, 9 outfits), masks included (hockey mask, bandana, ski mask, half respirator, plague mask, face wrap). Skin, hair and eye colours are palette swaps of the original art. Any hairstyle works with any outfit (the head is swapped in on the full-body and fight views), and the ski mask and hood tuck the hair away.
- **Combat**: Fear & Hunger-style, over-the-shoulder. Your hero's back faces the camera, enemies stand in front. Pick a move, then aim at **head / torso / arms / legs**. Breaking limbs concusses, disarms or cripples.
- **Adventure**: hideout → city map → 5 districts (Back Alleys, Neon Strip, The Docks, Old Town, Spire Tower), each with a boss, plus the Masked Boss.

## Play
Serve the folder over HTTP (sprites are recoloured on a canvas, which `file://` blocks):

```
python3 -m http.server 8000   # then open http://localhost:8000
```

Keys: arrows to move, Enter/Z to choose, Esc/X to go back. Mouse and touch work too.

## Rebuilding the sprites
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
