#!/usr/bin/env python3
"""Extend outfit figures that the first atlas crop clipped at the cell edge.

art/src/recrop/ holds the same cells from the "crop corrected" atlas, reduced to native size.
Those re-cuts show the whole figure, but they were resampled by a few percent and lost their
pale pixels, so they are not used as they are: each is scaled and lined up on the first crop
(exact pixel agreement), and only what lies outside the first crop's edge is taken from it.

  python3 tools/extend_crops.py      # rewrites the clipped art/src cells in place
"""
import os
import numpy as np
from PIL import Image

SRC = os.path.join(os.path.dirname(__file__), "..", "art", "src")
CLIPPED = ["02_06_Hoodie_F_Hero", "02_16_Leather_F_Hero", "02_26_Delinquent_F_Hero",
           "04_11_Workwear_M_Hero", "04_16_Workwear_F_Hero", "04_21_Vigilante_M_Hero",
           "04_26_Vigilante_F_Hero"]


def load(p):
    a = np.array(Image.open(p).convert("RGBA"))
    a[a[..., 3] == 0] = 0
    return a


def fit(old, new):
    best = None
    Ho, Wo = old.shape[:2]
    for fy in np.arange(0.96, 1.05, 0.005):
        for fx in np.arange(0.96, 1.05, 0.01):
            h, w = round(new.shape[0] * fy), round(new.shape[1] * fx)
            n = np.array(Image.fromarray(new).resize((w, h), Image.NEAREST))
            for dy in range(-8, 9):
                for dx in range(-20, 21):
                    ny0, nx0, oy0, ox0 = max(0, dy), max(0, dx), max(0, -dy), max(0, -dx)
                    hh, ww = min(h - ny0, Ho - oy0), min(w - nx0, Wo - ox0)
                    if hh <= 0 or ww <= 0:
                        continue
                    A = n[ny0:ny0 + hh, nx0:nx0 + ww]; B = old[oy0:oy0 + hh, ox0:ox0 + ww]
                    both = (A[..., 3] > 0) & (B[..., 3] > 0)
                    sc = (both & (np.abs(A.astype(int) - B.astype(int)).sum(2) == 0)).sum() / max(1, both.sum())
                    if best is None or sc > best[0]:
                        best = (sc, n, dy, dx)
    return best


def extend(name):
    old = load(os.path.join(SRC, name + ".png"))
    new = load(os.path.join(SRC, "recrop", name + ".png"))
    sc, n, dy, dx = fit(old, new)
    # canvas holding both; old pixels win inside the old crop's bounds
    oy, ox = max(0, dy), max(0, dx)               # old's origin in the canvas
    ny, nx = oy - dy, ox - dx                     # new's origin
    H = max(oy + old.shape[0], ny + n.shape[0]); W = max(ox + old.shape[1], nx + n.shape[1])
    out = np.zeros((H, W, 4), np.uint8)
    out[ny:ny + n.shape[0], nx:nx + n.shape[1]] = n
    out[oy:oy + old.shape[0], ox:ox + old.shape[1]] = old
    ys, xs = np.where(out[..., 3] > 0)
    out = out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    Image.fromarray(out).save(os.path.join(SRC, name + ".png"))
    print(f"{name}: agreement {sc:.2f}, {old.shape[1]}x{old.shape[0]} -> {out.shape[1]}x{out.shape[0]}")


if __name__ == "__main__":
    for c in CLIPPED:
        extend(c)
