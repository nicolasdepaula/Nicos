"""Cut Colada, Isabella's sword, out of the scaffold picture (art/scenes/scaffold.png) for its icons.

In that picture a second Colada hangs in the air beside her, with no hand on it: that one is lifted
out with OpenCV's GrabCut (a rough outline of the sword, a few strokes that are surely sword), then
the picture showing through its ring is taken back out. It is turned to point up and to the right
like the other weapon icons. The game also draws it as the second sword floating beside her in fights.

    python3 tools/build_colada.py   -> assets/weapons/colada.png, colada_swing.png
    (then python3 tools/pack_sheets.py packs them into assets/weapons/sheet.png)

Needs opencv-python-headless besides Pillow, NumPy and SciPy.
"""
import os

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOX = (540, 290, 960, 500)  # around the floating sword, in the picture's pixels (1672 x 941)
# a rough outline: the blade, the hilt and its ring, the tassel
OUTLINE = [(560, 325), (600, 305), (650, 310), (690, 355), (940, 465), (935, 478), (690, 395), (660, 400), (650, 460), (615, 460), (612, 400), (575, 390), (558, 350)]
# surely sword: down the blade, along the grip, down the tassel's cord (points, line width)
SURE = [([(690, 372), (920, 468)], 3), ([(572, 338), (650, 362)], 5), ([(628, 400), (628, 440)], 3)]
RING = (625, 355, 33, 36)  # the ring guard: centre and radii, for the picture seen through it
TILT = 22  # the blade points this many degrees below level in the picture


def main():
    src = np.array(Image.open(os.path.join(ROOT, "art", "scenes", "scaffold.png")).convert("RGB"))
    x0, y0, x1, y1 = BOX
    a = src[y0:y1, x0:x1].copy()
    h, w = a.shape[:2]
    shift = lambda pts: [(x - x0, y - y0) for x, y in pts]
    m = Image.fromarray(np.full((h, w), cv2.GC_BGD, np.uint8))
    d = ImageDraw.Draw(m)
    d.polygon(shift(OUTLINE), fill=cv2.GC_PR_FGD)
    for pts, wd in SURE:
        d.line(shift(pts), fill=cv2.GC_FGD, width=wd)
    m = np.array(m)
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(cv2.cvtColor(a, cv2.COLOR_RGB2BGR), m, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
    keep = (m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)
    # the light inside the ring is the picture behind it: pinkish (blue about as strong as green), unlike the gold
    ar = a.astype(int)
    r, g, b = ar[..., 0], ar[..., 1], ar[..., 2]
    yy, xx = np.mgrid[0:h, 0:w]
    cx, cy, rx, ry = RING
    ring = ((xx + x0 - cx) / rx) ** 2 + ((yy + y0 - cy) / ry) ** 2 < 1
    keep &= ~(ring & (r > 140) & (b > g * 0.85) & (r > g * 1.25))
    keep = nd.binary_opening(keep, iterations=1)
    lab, n = nd.label(keep)
    sizes = nd.sum(keep, lab, range(1, n + 1))
    keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 60])
    im = Image.fromarray(np.dstack([a, keep.astype(np.uint8) * 255]), "RGBA")
    im = im.crop(im.getbbox())
    out = os.path.join(ROOT, "assets", "weapons")
    for name, turn, size in (("colada", 45 + TILT, 156), ("colada_swing", 15 + TILT, 160)):
        t = im.rotate(turn, resample=Image.BICUBIC, expand=True)
        t = t.crop(t.getbbox())
        k = size / max(t.size)
        t = t.resize((max(1, round(t.width * k)), max(1, round(t.height * k))), Image.LANCZOS)
        t.save(os.path.join(out, name + ".png"))
        print(name, t.size)


if __name__ == "__main__":
    main()
