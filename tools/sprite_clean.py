"""Shared clean-up for sprites cut from the reference sheets.

- Pockets: pure, flat white areas inside a figure are the sheet's paper showing through a gap
  (between hair strands, an arm and the body, the legs). They become transparent, with the pale
  anti-aliasing around them. White details low on the figure (shoe soles) are kept.
- Only areas of 8+ pixels count (min_pocket): smaller pure whites are highlights, stripes or laces.
  Close-ups name a box (keep_box) where whites are kept: the eyes.
"""
import numpy as np
from scipy import ndimage as nd


def clean(rgba, keep_below=0.9, min_pocket=8, keep_box=None, earring=True):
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
        ys, xs = np.where(m)
        # close-ups: tiny gaps between the hair strands below the earring go too
        tiny_gap = keep_box and earring and xs.mean() / a.shape[1] < 0.45 and 0.72 < ys.mean() / H < 0.85
        if m.sum() < (2 if tiny_gap else min_pocket):
            continue
        if ys.mean() > keep_below * H:  # soles and the like
            continue
        if keep_box:  # (x0, x1, y0, y1) as fractions: the eyes of a close-up keep their whites
            fx, fy = xs.mean() / a.shape[1], ys.mean() / H
            if keep_box[0] <= fx <= keep_box[1] and keep_box[2] <= fy <= keep_box[3]:
                continue
        holes |= m
    for _ in range(2):  # the pale anti-aliasing ring around each hole
        ring = op & ~holes & nd.binary_dilation(holes) & (lum > 185) & (sat < 25)
        if not ring.any():
            break
        holes |= ring
    op &= ~holes
    if keep_box and earring:  # close-ups (Sayu's): the pale outline a removed gap leaves behind goes too
        new = holes.copy()
        for _ in range(3):
            ring = op & nd.binary_dilation(new) & (lum > 140) & (sat < 30)
            if not ring.any():
                break
            op &= ~ring
            new = ring
        # and any pale edge left in that spot, touching the transparency
        yy, xx = np.mgrid[0:H, 0:a.shape[1]]
        spot = (xx < 0.45 * a.shape[1]) & (yy > 0.72 * H) & (yy < 0.85 * H)
        op &= ~(spot & (lum > 170) & (sat < 30))  # pale slivers of the same gap, cut off by a strand
        for _ in range(3):
            edge = op & spot & ~nd.binary_erosion(op) & (lum > 150) & (sat < 30)
            if not edge.any():
                break
            op &= ~edge
    a[..., 3] = np.where(op, a[..., 3], 0)
    return a
