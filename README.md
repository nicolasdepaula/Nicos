# Pixel Vigilante

A menu-driven pixel-art street-justice RPG. You're a disgruntled teen who takes justice into their own hands.

- **Character creator**: built from the sprites in *Super Random Character Reference* (bodies M1–M3 / F1–F3, 5 skin tones, 10 hairstyles, 5 hair colours, 8 eyes, 5 eye colours, 8 mouths, 9 outfits). Skin, hair and eye colours are palette swaps of the original art.
- **Combat**: Fear & Hunger-style, over-the-shoulder. Your hero's back faces the camera, enemies stand in front. Pick a move, then aim at **head / torso / arms / legs**. Breaking limbs concusses, disarms or cripples.
- **Adventure**: hideout → city map → 5 districts (Back Alleys, Neon Strip, The Docks, Old Town, Spire Tower), each with a boss, plus the Masked Boss.

## Play
Serve the folder over HTTP (sprites are recoloured on a canvas, which `file://` blocks):

```
python3 -m http.server 8000   # then open http://localhost:8000
```

Keys: arrows to move, Enter/Z to choose, Esc/X to go back. Mouse and touch work too.

## Rebuilding the sprites from the PDF
```
pdfimages -png Super_Random_Character_Reference.pdf p        # p-000.png … p-008.png
python3 tools/extract_hero.py <dir with p-00N.png> assets/hero
python3 tools/extract_enemies.py <dir>/p-008.png assets/enemies
python3 tools/build_combat.py assets/hero                    # fits page-7 hair onto page-8 fight poses
```
