"""Cut the people of days 5 to 20 (the end of act 1) out of their sheets: art/enemies/loop/<first>-<last>.png, five
or six to a sheet, transparent, one column each: standing, hit, beaten.

Like the finer sheets (build_enemies_hd.py) they keep their own resolution and get a .res in assets/enemies/hd.js.
The orange "hit" marks and the see-through floor shadows are dropped. They're mirrored to face the party, unless
they face it already. There's no portrait on these sheets, so it's a crop of the standing one, on the same dark
backdrop as the others.

    python3 tools/build_enemies_loop.py && python3 tools/pack_sheets.py
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

from build_enemies_hd import BACKDROP, OUT, ROOT
from sprite_clean import clean

# res: sheet pixels per art pixel (smaller: they stand taller). head: the portrait, a box on the sheet. asis: not
# mirrored. text: lettering to turn back round after the mirroring, a box on the sheet, per pose
SHEETS = {
    "05-09": {"rows": [(0, 317), (317, 573), (573, 724)], "res": 4.42, "who": [
        ("vicar", (0, 358), {"head": (118, 0, 232, 114)}),
        ("pair", (358, 822), {"head": (478, 0, 678, 200)}),
        ("racer", (822, 1262), {"head": (990, 0, 1110, 120), "asis": True}),
        ("tamer", (1262, 1742), {"head": (1406, 0, 1530, 124)}),
        ("hiker", (1742, 2172), {"head": (1880, 0, 2024, 144)})]},
    "10-14": {"rows": [(0, 276), (276, 543), (543, 724)], "res": 4.03, "who": [
        ("spinner", (0, 410), {"head": (128, 0, 238, 110)}),
        ("headmistress", (410, 800), {"head": (572, 0, 692, 120)}),
        ("acrobat", (800, 1262), {"head": (1030, 168, 1146, 276)}),
        ("constable", (1262, 1712), {"head": (1412, 0, 1510, 98), "text": {"": (1452, 54, 1488, 74), "_hit": (1426, 330, 1464, 352)}}),
        ("sommelier", (1712, 2172), {"head": (1880, 0, 1996, 116)})]},
    "15-20": {"rows": [(0, 296), (296, 550), (550, 724)], "res": 4.3, "who": [  # (the last sheet has six)
        ("landlord", (0, 395), {"head": (118, 0, 234, 116)}),
        ("stoker", (395, 762), {"head": (478, 0, 604, 126)}),
        ("swimmer", (762, 1030), {"head": (866, 0, 952, 86)}),
        ("dogwalker", (1030, 1474), {"head": (1206, 46, 1322, 162)}),
        ("birthday_boy", (1474, 1784), {"head": (1540, 88, 1660, 208)}),
        ("bugler", (1784, 2172), {"head": (1914, 0, 2034, 120)})]},
}


def cut(c):
    """Everything on a card but the hit marks and the shadow: (the figure as RGBA, where its left edge was)."""
    rgb, a = c[..., :3].astype(int), c[..., 3]
    solid = a > 128
    ys = np.where(solid.any(1))[0]
    low = ys.max() - int((ys.max() - ys.min()) * 0.12)  # the shadow under their feet is see-through; they aren't
    solid[low:] &= a[low:] > 215
    lab, n = nd.label(solid)
    sizes = nd.sum(solid, lab, range(1, n + 1))
    keep = np.zeros_like(solid)
    for i, s in enumerate(sizes, 1):
        m = lab == i
        r, g, b = rgb[m].mean(0)
        if s == sizes.max() or (s >= 14 and not (r > 150 and 80 < g < 190 and b < 70 and s < 900)):
            keep |= m
    ys, xs = np.where(keep)
    sl = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
    out = np.dstack([c[sl][..., :3], np.where(keep[sl], np.where(a[sl] > 190, 255, a[sl]), 0)]).astype(np.uint8)
    return out, xs.min(), ys.min()


def tidy(f):
    """sprite_clean's work, but the white middle of a lamp stays."""
    out = clean(np.ascontiguousarray(f))
    gone = (f[..., 3] == 255) & (out[..., 3] == 0)
    lab, n = nd.label(gone)
    outside = nd.binary_dilation(~nd.binary_fill_holes(out[..., 3] > 0), iterations=2)
    for i in range(1, n + 1):
        m = lab == i
        if not (m & outside).any():
            out[m] = f[m]
    return out


def main():
    path = os.path.join(OUT, "hd.js")
    head, body = open(path).read().split("window.DX_ENEMY_HD = ")
    hd = json.loads(body.rstrip().rstrip(";"))
    for name, sh in SHEETS.items():
        a = np.array(Image.open(os.path.join(ROOT, "art", "enemies", "loop", name + ".png")).convert("RGBA"))
        if name == "10-14":  # one of the hit marks touches the Spinner's wheel; and a line on the floor, under the horse
            yy, xx = np.mgrid[282:324, 224:262]
            a[282:324, 224:262][(xx - 288) ** 2 + (yy - 335) ** 2 > 48 ** 2, 3] = 0
            a[538:543, 1300:1700, 3] = 0
        for eid, (x0, x1), o in sh["who"]:
            for (y0, y1), st in zip(sh["rows"], ["", "_hit", "_down"]):
                f, dx, dy = cut(a[y0:y1, x0:x1])
                box = o.get("text", {}).get(st)
                if box:
                    bx0, by0, bx1, by1 = box[0] - x0 - dx, box[1] - y0 - dy, box[2] - x0 - dx, box[3] - y0 - dy
                    f[by0:by1, bx0:bx1] = f[by0:by1, bx0:bx1][:, ::-1].copy()
                f = tidy(f if o.get("asis") else f[:, ::-1])
                Image.fromarray(f).save(os.path.join(OUT, eid + st + ".png"), optimize=True)
                print(eid + st, f.shape[1], "x", f.shape[0])
            hx0, hy0, hx1, hy1 = o["head"]
            f = cut(a[sh["rows"][0][0]:sh["rows"][0][1], x0:x1])
            whole = Image.new("RGBA", (a.shape[1], a.shape[0]))
            whole.paste(Image.fromarray(f[0]), (int(x0 + f[1]), int(sh["rows"][0][0] + f[2])))
            face = whole.crop((hx0, hy0, hx1, hy1))
            por = Image.new("RGB", face.size, BACKDROP)
            por.paste(face, (0, 0), face)
            por.resize((360, 360), Image.LANCZOS).save(os.path.join(OUT, eid + "_portrait.jpg"), quality=86, optimize=True)
            hd[eid] = o.get("res", sh["res"])
    with open(path, "w") as f:
        f.write(head + "window.DX_ENEMY_HD = " + json.dumps(hd) + ";\n")


if __name__ == "__main__":
    main()
