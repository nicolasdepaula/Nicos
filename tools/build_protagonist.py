"""Cut the protagonist's and Aoife's sprites out of their reference sheets (art/hero/).

The sheet is drawn in a pixel style but not on an exact pixel grid, so the sprites are kept at
the sheet's resolution and drawn smoothly by the game ("faux pixel"). Each cut removes the
white grid background by flooding it in from the edges of the box, then peels off the pale
anti-aliased halo the background leaves around the dark outline.

    python3 tools/build_protagonist.py      -> assets/protagonist/, assets/aoife/ + manifest.js
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from sprite_clean import clean

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# name: (x0, y0, x1, y1, open_bottom) in sheet pixels. open_bottom: the art is cut off by its
# frame at the bottom (busts), so the bottom edge is not flooded.
HERO_BOXES = {
    "standard": (322, 160, 434, 430, False),
    "front": (475, 160, 586, 430, False),
    "side": (632, 160, 706, 429, False),
    "back": (746, 160, 852, 429, False),
    "punch": (877, 182, 1025, 429, False),
    "kick": (1041, 182, 1190, 427, False),
    "special": (1205, 182, 1381, 429, False),
    "item": (1392, 182, 1521, 429, False),
    "portrait": (14, 70, 276, 430, True),
}
# face close-ups, left to right: stern, soft smile, cocky grin, hurt (gritted teeth), shocked, wink
FACES = ["stern", "smile", "grin", "hurt", "shock", "happy"]
HERO_FACE_X = [(26, 166), (174, 310), (318, 455), (463, 599), (607, 754), (768, 903)]
# Sayu's sheet (art/hero/sayu_sheet.png): same idea, and its back-view combat poses are on the
# same row, so it needs no separate combat sheet. "combat (back)" is her fighting idle.
SAYU_BOXES = {
    "standard": (330, 158, 431, 438, False),
    "front": (457, 158, 556, 438, False),
    "side": (590, 158, 660, 438, False),
    "back": (706, 158, 797, 438, False),
    "c_punch": (819, 158, 965, 438, False),
    "c_kick": (976, 158, 1091, 438, False),
    "c_special": (1103, 158, 1254, 438, False),
    "c_item": (1259, 158, 1378, 438, False),
    "c_back": (1388, 158, 1530, 438, False),
    "portrait": (12, 66, 282, 432, True),
}
SAYU_FACE_X = [(20, 164), (174, 311), (317, 456), (462, 603), (608, 758), (763, 907)]
# combat sheet (art/hero/combat_sheet.png): back-view battle poses for the protagonist.
# Saved as c_<pose>; the game draws these in fights.
COMBAT_POSES = ["back", "punch", "kick", "special", "item"]
COMBAT_X = [(266, 505), (517, 761), (773, 1018), (1029, 1274), (1285, 1525)]
COMBAT_Y = {"protagonist": (101, 362)}  # Sayu's come from her own sheet
CHARS = [
    ("protagonist_sheet.png", "protagonist", "PV_HERO", HERO_BOXES, HERO_FACE_X, (860, 1000)),
    ("sayu_sheet.png", "aoife", "PV_AOIFE", SAYU_BOXES, SAYU_FACE_X, (860, 1004)),
]


def cut(a, x0, y0, x1, y1, open_bottom, close_up=False):
    c = a[y0:y1, x0:x1].astype(int)
    lum = c.mean(2)
    sat = c.max(2) - c.min(2)
    paper = (lum > 150) & (sat < 30)
    lab, _ = nd.label(paper)
    edges = [lab[0], lab[:, 0], lab[:, -1]] + ([] if open_bottom else [lab[-1]])
    seeds = set(np.concatenate(edges).tolist()) - {0}
    bg = np.isin(lab, list(seeds))
    # halo: pale greys left between the paper and the outline
    for _ in range(3):
        halo = nd.binary_dilation(bg) & ~bg & (lum > 95) & (sat < 30)
        if not halo.any():
            break
        bg |= halo
    # anything left floating (grid specks, frame corners) smaller than a few pixels
    fg = ~bg
    lab, n = nd.label(fg)
    if n:
        sizes = nd.sum(fg, lab, range(1, n + 1))
        for i, s in enumerate(sizes, 1):
            ys, xs = np.where(lab == i)
            thin = min(np.ptp(ys), np.ptp(xs)) <= 2  # a panel border caught at the edge of the box
            if s < 40 or thin:
                fg[lab == i] = False
    rgba = clean(np.dstack([c, np.where(fg, 255, 0)]).astype(np.uint8), *((0.75, 30) if close_up else ()))
    fg = rgba[..., 3] > 0
    ys, xs = np.where(fg)
    return rgba[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1], (int(xs.min()), int(ys.min()))


def main():
    for sheet, folder, var, boxes, face_x, face_y in CHARS:
        a = np.array(Image.open(os.path.join(ROOT, "art", "hero", sheet)).convert("RGB"))
        out = os.path.join(ROOT, "assets", folder)
        os.makedirs(out, exist_ok=True)
        man = {"sprites": {}}
        for name, (x0, y0, x1, y1, ob) in boxes.items():
            img, _ = cut(a, x0, y0, x1, y1, ob, folder == "aoife" and name == "portrait")
            Image.fromarray(img).save(os.path.join(out, name + ".png"))
            man["sprites"][name] = [img.shape[1], img.shape[0]]
        for name, (x0, x1) in zip(FACES, face_x):
            img, _ = cut(a, x0, face_y[0], x1, face_y[1], True, folder == "aoife")
            Image.fromarray(img).save(os.path.join(out, "face_" + name + ".png"))
            man["sprites"]["face_" + name] = [img.shape[1], img.shape[0]]
        cs = np.array(Image.open(os.path.join(ROOT, "art", "hero", "combat_sheet.png")).convert("RGB"))
        y0, y1 = COMBAT_Y.get(folder, (0, 0))
        for name, (x0, x1) in (zip(COMBAT_POSES, COMBAT_X) if folder in COMBAT_Y else []):
            img, _ = cut(cs, x0, y0, x1, y1, False)
            Image.fromarray(img).save(os.path.join(out, "c_" + name + ".png"))
            man["sprites"]["c_" + name] = [img.shape[1], img.shape[0]]
        with open(os.path.join(out, "manifest.js"), "w") as f:
            f.write(f"// generated by tools/build_protagonist.py\nwindow.{var} = " + json.dumps(man) + ";\n")
        print("ok", folder, len(man["sprites"]), "sprites")


if __name__ == "__main__":
    main()
