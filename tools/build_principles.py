"""Cut the six principle icons out of art/principles.png.

The emblems (tree, eye, sword, butterfly, star, ring) are drawn in the source as faint outlines,
barely lighter than the disc. This finds those outlines (a high-pass of the brightness), draws
them back thick in light ink (the shapes they close tinted lighter), with a dark halo, so the
emblem reads even at icon size. The disc keeps its own colour and texture; its rim is redrawn.

    python3 tools/build_principles.py   -> assets/principles/{id}.png (128x128)
"""
import os

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# id: centre of the disc in the sheet
ICONS = {"genesis": (302, 268), "gnosis": (768, 268), "kratos": (1231, 268),
         "metanoia": (302, 751), "harmonia": (768, 751), "apeiron": (1231, 751)}
R, SIZE = 218, 128


def main():
    sheet = Image.open(os.path.join(ROOT, "art", "principles.png")).convert("RGB")
    os.makedirs(os.path.join(ROOT, "assets", "principles"), exist_ok=True)
    yy, xx = np.mgrid[-R:R, -R:R] + 0.5
    d = np.sqrt(xx ** 2 + yy ** 2)
    ang = np.abs(((np.arctan2(yy, xx) + np.pi / 4) % (np.pi / 2)) - np.pi / 4)  # 0 on the axes
    for pid, (X, Y) in ICONS.items():
        c = np.array(sheet.crop((X - R, Y - R, X + R, Y + R))).astype(float)
        L = c.mean(2)
        D = L - nd.gaussian_filter(L, 5)
        inner = d < 176  # inside the rim's inner ring
        D = D / D[inner].std()
        lines = (D > 1.6) & inner
        lab, n = nd.label(nd.binary_dilation(lines, iterations=2))
        sizes = nd.sum(lines, lab, range(1, n + 1))
        # keep the emblem: real shapes (not specks), and not bits of the rim's inner ring
        rad = nd.mean(d, lab, range(1, n + 1))
        lines = np.isin(lab, [i + 1 for i, (s, m) in enumerate(zip(sizes, rad)) if s > 40 and m < 150]) & lines
        strokes = nd.binary_dilation(lines, iterations=4)  # the outlines, drawn thick
        fill = nd.binary_fill_holes(nd.binary_closing(lines, iterations=7)) & ~strokes  # what they close
        fill = nd.binary_opening(fill, iterations=3)
        shape = strokes | fill
        edge = nd.binary_dilation(shape, iterations=5) & ~shape  # a dark halo around the emblem
        base = np.median(c[inner], axis=0)
        # the disc: its colour, a touch deeper toward the edge
        out = c * 0.55 + base * 0.45
        out *= (1.05 - 0.25 * np.clip(d / 196, 0, 1) ** 2)[..., None]
        ink = np.clip(base * 0.35 + 255 * 0.72, 0, 255)  # a pale tint of the disc's own colour
        dark = base * 0.38
        out = np.where(edge[..., None], out * 0.55 + dark * 0.45, out)
        out = np.where(fill[..., None], ink * 0.55 + base * 0.45, out)
        out = np.where(strokes[..., None], ink, out)
        # the rim: a bright ring and a thin dark one inside it
        rim = (d > 186) & (d < 196)
        out = np.where(rim[..., None], np.clip(base * 0.5 + 255 * 0.5, 0, 255), out)
        out = np.where(((d > 180) & (d <= 186))[..., None], dark, out)
        edgecut = 194 + 20 * np.clip(1 - ang / 0.12, 0, 1)  # the disc and its four little points
        alpha = np.clip((edgecut - d) / 4, 0, 1)
        img = Image.fromarray(np.dstack([np.clip(out, 0, 255), alpha * 255]).astype(np.uint8), "RGBA")
        img = img.convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS).convert("RGBA")
        img.save(os.path.join(ROOT, "assets", "principles", pid + ".png"))
        print(pid, int(shape.sum()))


if __name__ == "__main__":
    main()
