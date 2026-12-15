"""Shared clean-up for sprites cut from the reference sheets.

- Pockets: pure, flat white areas inside a figure are the sheet's paper showing through a gap
  (between hair strands, an arm and the body, the legs). They become transparent, with the pale
  anti-aliasing around them. White details low on the figure (shoe soles) are kept.
- Only areas of 8+ pixels count (min_pocket): smaller pure whites are highlights, stripes or laces.
  Close-ups pass a higher bar, so eye whites and earring charms stay.
"""
import numpy as np
from scipy import ndimage as nd


def clean(rgba, keep_below=0.9, min_pocket=8):
    a = rgba.copy()
    rgb = a[..., :3].astype(int)
    lum = rgb.mean(2)
    sat = rgb.max(2) - rgb.min(2)
    op = a[..., 3] > 0
    H = a.shape[0]
    lab, n = nd.label(op & (sat < 8) & (lum > 236))
    holes = np.zeros_like(op)
    for i in range(1, n + 1):
        m = lab == i
        if m.sum() < min_pocket:
            continue
        if np.where(m)[0].mean() > keep_below * H:  # soles and the like
            continue
        holes |= m
    for _ in range(2):  # the pale anti-aliasing ring around each hole
        ring = op & ~holes & nd.binary_dilation(holes) & (lum > 185) & (sat < 25)
        if not ring.any():
            break
        holes |= ring
    op &= ~holes
    a[..., 3] = np.where(op, a[..., 3], 0)
    return a
