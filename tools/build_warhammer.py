"""Cut Winnie's warhammer, the Witchbreaker, out of its sheet (art/weapons/witchbreaker_sheet.png).

The sheet is transparent: three rows of the hammer, the top one big. We take the top row's first
piece (at rest: the icon, and what she holds) and its second (mid-swing, with the trail), scaled
to sit with the other weapons.

    python3 tools/build_warhammer.py   -> assets/weapons/witchbreaker.png, witchbreaker_swing.png
Then run pack_sheets.py.
"""
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main():
    im = Image.open(os.path.join(ROOT, "art", "weapons", "witchbreaker_sheet.png")).convert("RGBA")
    a = np.array(im)
    al = a[..., 3] > 24
    # the top row: down to the first empty line of the sheet
    rows = np.where(al.sum(1) == 0)[0]
    y1 = next(y for y in rows if y > 60)
    band = al[:y1]
    lab, n = nd.label(nd.binary_dilation(band, iterations=6))
    pieces = sorted(nd.find_objects(lab), key=lambda s: s[1].start)
    pieces = [s for s in pieces if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 20000]
    out = os.path.join(ROOT, "assets", "weapons")
    for name, s, h in (("witchbreaker", pieces[0], 148), ("witchbreaker_swing", pieces[1], 150)):
        m = (lab[s] == lab[s][band[s]].max()) | band[s]
        c = a[: y1][s].copy()
        c[..., 3] = np.where(m, c[..., 3], 0)
        ys, xs = np.where(c[..., 3] > 0)
        c = Image.fromarray(c[ys.min(): ys.max() + 1, xs.min(): xs.max() + 1])
        c = c.resize((round(c.width * h / c.height), h), Image.LANCZOS)
        c.save(os.path.join(out, name + ".png"))
        print(name, c.size)


if __name__ == "__main__":
    main()
