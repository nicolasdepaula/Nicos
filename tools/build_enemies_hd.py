"""Cut an enemy's new, finer sheet (art/enemies/<nn>_<id>.png: a portrait, then standing, hit and defeated
on white cards) into the game's sprites, and their portrait for the dialogue.

These sheets are drawn about three times finer than art/enemy_sheet.png. The sprites are kept at the
sheet's own resolution and drawn smoothly: assets/enemies/hd.js gives each one's .res (sheet pixels per
art pixel), worked out so the figure stands as tall in the game as HEIGHT says (in the old sheet's
pixels, which the game draws at 2.3 per art pixel). The small "hit" burst marks and the floor shadows
are dropped; sprites are mirrored to face left, toward the heroes, like the rest.

    python3 tools/build_enemies_hd.py   -> assets/enemies/{id}.png, {id}_hit.png, {id}_down.png,
                                           {id}_portrait.jpg, and assets/enemies/hd.js
"""
import glob
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from sprite_clean import clean

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "enemies")
ERES = 2.3  # js/art.js: the old sheet's pixels per art pixel
# how tall each one stands in the game, in the old sheet's pixels (their old sprites' heights; the
# boss enforcer, the prologue's big possessed thug: as tall as they are, and twice as wide)
HEIGHT = {"street_thug": 151, "gang_member": 154, "boss_enforcer": 155}
CARDS = [(596, 963), (984, 1350), (1371, 1739)]  # standing, hit, defeated: the white cards' insides
CARD_Y = (293, 825)
PORTRAIT = (44, 242, 553, 818)  # inside the portrait's frame
STATES = ["", "_hit", "_down"]


def figure(c):
    """The one figure on a white card, as RGBA, mirrored to face left."""
    c = c.astype(int)
    lum, sat = c.mean(2), c.max(2) - c.min(2)
    paper = (lum > 165) & (sat < 35)  # the card, and the grey floor shadow
    lab, n = nd.label(paper)
    edge = set(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]).tolist()) - {0}
    bg = np.isin(lab, list(edge))
    for i in range(1, n + 1):  # enclosed pockets of card (between an arm and the body)
        if i in edge:
            continue
        m = lab == i
        if m.sum() >= 12 and sat[m].mean() < 4 and (lum[m] > 245).mean() > 0.5:
            bg |= m
    for _ in range(3):  # pale halo between the card and the outline
        halo = nd.binary_dilation(bg) & ~bg & (lum > 95) & (sat < 30)
        if not halo.any():
            break
        bg |= halo
    fg = ~bg
    lab, n = nd.label(fg)
    sizes = nd.sum(fg, lab, range(1, n + 1))
    big = int(np.argmax(sizes)) + 1  # the figure; the burst marks are small and apart
    sl = nd.find_objects(lab)[big - 1]
    m = lab[sl] == big
    rgba = np.dstack([c[sl], np.where(m, 255, 0)]).astype(np.uint8)
    return clean(np.ascontiguousarray(rgba[:, ::-1]))


def main():
    hd = {}
    for path in sorted(glob.glob(os.path.join(ROOT, "art", "enemies", "*.png"))):
        eid = os.path.splitext(os.path.basename(path))[0].split("_", 1)[1]
        im = Image.open(path).convert("RGB")
        a = np.array(im)
        figs = [figure(a[CARD_Y[0]:CARD_Y[1], x0:x1]) for x0, x1 in CARDS]
        for f, st in zip(figs, STATES):
            Image.fromarray(f).save(os.path.join(OUT, eid + st + ".png"), optimize=True)
        hd[eid] = round(figs[0].shape[0] / (HEIGHT[eid] / ERES), 3)
        por = im.crop(PORTRAIT)
        por.thumbnail((420, 420), Image.LANCZOS)
        por.save(os.path.join(OUT, eid + "_portrait.jpg"), quality=88, optimize=True)
        print(eid, "standing", figs[0].shape[1], "x", figs[0].shape[0], "res", hd[eid])
    with open(os.path.join(OUT, "hd.js"), "w") as f:
        f.write("// enemies drawn from the finer sheets (art/enemies, by tools/build_enemies_hd.py): sheet pixels per art pixel.\n")
        f.write("// Each also has a painted portrait, <id>_portrait.jpg, for when they speak\n")
        f.write("window.PV_ENEMY_HD = " + json.dumps(hd) + ";\n")


if __name__ == "__main__":
    main()
