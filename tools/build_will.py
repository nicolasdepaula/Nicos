"""Cut Will Parris, both of him, and the dead he raises, out of their sheets (art/enemies/will/): standing, hit and
beaten, like the other finer sheets (build_enemies_hd.py), and the poses he attacks in.

    stitched_man.png: will (the first half of the fight). stitched_one.png: will_two (the second), and the ones who get
    up out of the ground for him (assets/fx/risen.png, smoke and all). helpers.png: dead_man, dead_woman

The attack poses are drawn half as big on the sheets, so they're enlarged (UP) to match the others.

    python3 tools/build_will.py && python3 tools/pack_sheets.py
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from build_enemies_hd import ERES, OUT, ROOT, alpha, figure, unshadow

ART = os.path.join(ROOT, "art", "enemies", "will")
UP = 2.2  # the risen dead are small on the sheet
# height: how tall they stand, as in build_enemies_hd.py. boxes on the sheet: x0, y0, x1, y1
WHO = {
    "will": {"sheet": "stitched_man", "height": 154, "cast": 0.93, "portrait": (34, 156, 288, 464),
             "": (464, 180, 612, 470), "_hit": (1238, 180, 1414, 470), "_down": (1626, 260, 1784, 445), "_cast": (1145, 575, 1254, 706)},
    "will_two": {"sheet": "stitched_one", "height": 148, "cast": 0.98, "portrait": (34, 156, 300, 460),
                 "": (498, 178, 618, 462), "_hit": (1282, 178, 1512, 462), "_down": (1908, 322, 2160, 456), "_cast": (1048, 552, 1204, 706)},
    "dead_man": {"sheet": "helpers", "height": 150, "": (236, 180, 350, 455), "_hit": (944, 184, 1140, 456), "_down": (1516, 344, 1754, 456), "head": (262, 184, 352, 274)},
    "dead_woman": {"sheet": "helpers", "height": 144, "": (246, 586, 356, 862), "_hit": (954, 594, 1124, 862), "_down": (1508, 756, 1752, 868), "head": (268, 590, 352, 674)},
}
RISEN = (1350, 560, 1712, 706)  # on stitched_one.png: the five of them, up to their knees in smoke
BACKDROP = (40, 34, 36)


def smoke(c):
    """Dark figures in pale smoke on white, with the white taken away: the paler, the more see-through."""
    c = c.astype(float)
    low = c.min(2)
    a = np.clip((250 - low) / 95, 0, 1)
    lab, n = nd.label(a > 0.04)
    sizes = nd.sum(a > 0.04, lab, range(1, n + 1))
    a[~np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 60])] = 0
    solid = nd.binary_opening(nd.binary_fill_holes(nd.binary_closing(low < 105, iterations=2)), iterations=3)
    lab, n = nd.label(solid)
    for i in range(1, n + 1):
        if (lab == i).sum() > 700:
            m = lab == i
            pale, k = nd.label(m & (low > 185))  # card caught between them; a white shirt is inside its own outline
            rim = m & ~nd.binary_erosion(m)
            for j in range(1, k + 1):
                if (rim & (pale == j)).any():
                    m &= pale != j
            a[m] = 1
    w = c.shape[1]
    a *= np.clip(np.minimum(np.arange(w), w - 1 - np.arange(w)) / 14, 0, 1)  # the smoke thins out at both ends
    k = np.maximum(a, 0.05)[..., None]
    rgb = np.clip((c - 255 * (1 - k)) / k, 0, 255)
    return np.dstack([rgb, a * 255]).astype(np.uint8)


def unpaper(f):
    """What's left of the card (and of the pale smoke) in the loops of his hair: nothing else on him is that white."""
    c = f[..., :3].astype(int)
    pale = (f[..., 3] > 0) & (c.mean(2) > 178) & (c.max(2) - c.min(2) < 20)
    pale |= nd.binary_dilation(pale) & (c.mean(2) > 150) & (c.max(2) - c.min(2) < 26)
    f[pale] = 0


def bigger(f, k):
    im = Image.fromarray(f)
    return np.array(im.convert("RGBa").resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert("RGBA"))


def main():
    path = os.path.join(OUT, "hd.js")
    head, body = open(path).read().split("window.DX_ENEMY_HD = ")
    hd = json.loads(body.rstrip().rstrip(";"))
    for eid, w in WHO.items():
        im = Image.open(os.path.join(ART, w["sheet"] + ".png")).convert("RGBA")
        clear = w["sheet"] == "helpers"
        if not clear:
            white = Image.new("RGBA", im.size, (255, 255, 255, 255))
            white.alpha_composite(im)
            im = white
        a = np.array(im)
        for st in ["", "_hit", "_down", "_cast"]:
            if st not in w:
                continue
            x0, y0, x1, y1 = w[st]
            c = a[y0:y1, x0:x1]
            f = alpha(c, floor=40 if st == "_down" else 170) if clear else figure(c[..., :3])
            if not clear:
                unshadow(f)
                unpaper(f)
            if st == "_cast":
                f = bigger(f, w["cast"] * tall / f.shape[0])  # (the casting poses are drawn smaller: as tall as he stands, or a little less)
            Image.fromarray(f).save(os.path.join(OUT, eid + st + ".png"), optimize=True)
            print(eid + st, f.shape[1], "x", f.shape[0])
            if not st:
                tall = f.shape[0]
                hd[eid] = round(f.shape[0] / (w["height"] / ERES), 3)
        if "portrait" in w:
            por = im.convert("RGB").crop(w["portrait"])
            por = por.crop((0, 0, min(por.size), min(por.size)))
        else:
            c = im.crop(w["head"])
            por = Image.new("RGB", c.size, BACKDROP)
            por.paste(c, (0, 0), c)
        por.transpose(Image.FLIP_LEFT_RIGHT).resize((480, 480), Image.LANCZOS).save(os.path.join(OUT, eid + "_portrait.jpg"), quality=88, optimize=True)
    x0, y0, x1, y1 = RISEN
    f = smoke(np.array(Image.open(os.path.join(ART, "stitched_one.png")).convert("RGB"))[y0:y1, x0:x1])
    Image.fromarray(bigger(f[:, ::-1].copy(), UP)).save(os.path.join(ROOT, "assets", "fx", "risen.png"), optimize=True)
    with open(path, "w") as f:
        f.write(head + "window.DX_ENEMY_HD = " + json.dumps(hd) + ";\n")


if __name__ == "__main__":
    main()
