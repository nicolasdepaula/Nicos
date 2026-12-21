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
HEIGHT = {"street_thug": 151, "gang_member": 154, "boss_enforcer": 155,
          "witch_velvet": 156, "witch_lace": 142, "witch_leather": 150, "witch_goth": 146, "witch_fang": 152}
CARDS = [(596, 963), (984, 1350), (1371, 1739)]  # standing, hit, defeated: the white cards' insides
CARD_Y = (293, 825)
PORTRAIT = (44, 242, 553, 818)  # inside the portrait's frame
STATES = ["", "_hit", "_down"]
# sheets laid out differently (the witches, chapter 3): where each part is, (x0, y0, x1, y1). On a sheet
# with no frame round the portrait (cut: True) the portrait is a figure on white too: cut out, and set on
# a dark backdrop like the framed ones
LAYOUT = {
    "witch_velvet": {"cut": True, "portrait": (0, 0, 580, 724), "cards": [(640, 0, 1030, 724), (1060, 0, 1540, 724), (1540, 300, 2172, 724)]},
    "witch_lace": {"cut": True, "portrait": (0, 0, 600, 724), "cards": [(660, 0, 1010, 724), (1100, 0, 1580, 724), (1540, 350, 2172, 724)]},
    "witch_leather": {"cut": True, "portrait": (0, 0, 700, 724), "cards": [(720, 0, 1030, 724), (1100, 0, 1580, 724), (1560, 350, 2172, 724)]},
    "witch_goth": {"portrait": (42, 172, 508, 680), "cards": [(560, 210, 1050, 690), (1100, 210, 1600, 690), (1640, 210, 2130, 690)]},
    "witch_fang": {"portrait": (40, 120, 552, 686), "cards": [(610, 160, 1040, 690), (1080, 160, 1590, 690), (1620, 160, 2140, 690)]},
}
BACKDROP = (58, 42, 44)  # behind a cut-out portrait: the framed portraits' dark sepia


def figure(c, mirror=True):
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
    low = int(fg.shape[0] * 0.9)  # a grey floor shadow under the boots (the boots themselves are dark)
    fg[low:] &= ~((sat[low:] < 14) & (lum[low:] > 105))
    lab, n = nd.label(fg)
    sizes = nd.sum(fg, lab, range(1, n + 1))
    big = int(np.argmax(sizes)) + 1  # the figure; the burst marks are small and apart
    sl = nd.find_objects(lab)[big - 1]
    m = lab[sl] == big
    rgba = np.dstack([c[sl], np.where(m, 255, 0)]).astype(np.uint8)
    return clean(np.ascontiguousarray(rgba[:, ::-1] if mirror else rgba))


def main():
    hd = json.loads(open(os.path.join(OUT, "hd.js")).read().split(" = ", 1)[1].rstrip().rstrip(";")) if os.path.exists(os.path.join(OUT, "hd.js")) else {}
    only = os.environ.get("ONLY")  # ONLY=witch_goth,witch_fang: just these (the rest are already packed)
    for path in sorted(glob.glob(os.path.join(ROOT, "art", "enemies", "*.png"))):
        eid = os.path.splitext(os.path.basename(path))[0].split("_", 1)[1]
        if only and eid not in only.split(","):
            continue
        im = Image.open(path).convert("RGB")
        a = np.array(im)
        lay = LAYOUT.get(eid)
        boxes = lay["cards"] if lay else [(x0, CARD_Y[0], x1, CARD_Y[1]) for x0, x1 in CARDS]
        figs = [figure(a[y0:y1, x0:x1]) for x0, y0, x1, y1 in boxes]
        for f, st in zip(figs, STATES):
            Image.fromarray(f).save(os.path.join(OUT, eid + st + ".png"), optimize=True)
        hd[eid] = round(figs[0].shape[0] / (HEIGHT[eid] / ERES), 3)
        if lay and lay.get("cut"):
            x0, y0, x1, y1 = lay["portrait"]
            f = Image.fromarray(figure(a[y0:y1, x0:x1], mirror=False))
            por = Image.new("RGB", (x1 - x0, y1 - y0), BACKDROP)
            por.paste(f, (0, (y1 - y0) - f.height), f)  # the bust sits on the bottom edge
        else:
            por = im.crop(lay["portrait"] if lay else PORTRAIT)
        por.thumbnail((420, 420), Image.LANCZOS)
        por.save(os.path.join(OUT, eid + "_portrait.jpg"), quality=88, optimize=True)
        print(eid, "standing", figs[0].shape[1], "x", figs[0].shape[0], "res", hd[eid])
    with open(os.path.join(OUT, "hd.js"), "w") as f:
        f.write("// enemies drawn from the finer sheets (art/enemies, by tools/build_enemies_hd.py): sheet pixels per art pixel.\n")
        f.write("// Each also has a painted portrait, <id>_portrait.jpg, for when they speak\n")
        f.write("window.PV_ENEMY_HD = " + json.dumps(hd) + ";\n")


if __name__ == "__main__":
    main()
